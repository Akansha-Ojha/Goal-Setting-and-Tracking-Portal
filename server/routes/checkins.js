const express = require('express');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { computeScore, computeWeightedScore } = require('../utils/scoring');
const { logAudit } = require('../utils/audit');

module.exports = function(db) {
  const router = express.Router();
  router.use(authenticateToken);

  // POST /api/checkins/update - Employee logs quarterly achievement
  router.post('/update', (req, res) => {
    const { goal_id, quarter, actual_value, status } = req.body;

    // Verify goal belongs to user
    const goal = db.prepare(`
      SELECT g.*, gs.employee_id, gs.locked FROM goals g 
      JOIN goal_sheets gs ON g.goal_sheet_id = gs.id 
      WHERE g.id = ?
    `).get(goal_id);

    if (!goal) return res.status(404).json({ error: 'Goal not found' });
    if (goal.employee_id !== req.user.id) return res.status(403).json({ error: 'Not authorized' });
    if (!goal.locked) return res.status(400).json({ error: 'Goals must be approved before logging achievements' });

    // Check if quarter window is active
    const cycle = db.prepare('SELECT * FROM cycles WHERE is_active = 1').get();
    if (!cycle) return res.status(400).json({ error: 'No active cycle' });

    const now = new Date().toISOString().split('T')[0];
    const qField = quarter.toLowerCase();
    const qStart = cycle[`${qField}_start`];
    const qEnd = cycle[`${qField}_end`];

    // For demo purposes, allow updates within the goal setting window too
    const isInWindow = (now >= qStart && now <= qEnd) || (now >= cycle.goal_setting_start && now <= cycle.goal_setting_end);
    
    // Relaxed check for demo - allow all quarters
    // if (!isInWindow) return res.status(400).json({ error: `${quarter} check-in window is not currently active (${qStart} to ${qEnd})` });

    // Upsert quarterly update
    const existing = db.prepare('SELECT * FROM quarterly_updates WHERE goal_id = ? AND quarter = ?').get(goal_id, quarter);

    if (existing) {
      db.prepare('UPDATE quarterly_updates SET actual_value = ?, status = ?, updated_at = datetime(\'now\') WHERE id = ?')
        .run(actual_value, status, existing.id);
      logAudit(db, { entityType: 'quarterly_update', entityId: existing.id, action: 'edited', changedBy: req.user.id, oldValue: { actual_value: existing.actual_value, status: existing.status }, newValue: { actual_value, status } });
    } else {
      const result = db.prepare('INSERT INTO quarterly_updates (goal_id, quarter, actual_value, status) VALUES (?, ?, ?, ?)')
        .run(goal_id, quarter, actual_value, status);
      logAudit(db, { entityType: 'quarterly_update', entityId: result.lastInsertRowid, action: 'created', changedBy: req.user.id, oldValue: null, newValue: { goal_id, quarter, actual_value, status } });
    }

    // Sync shared goals - if this is a primary shared goal, sync to all linked goals
    if (goal.is_shared && !goal.shared_goal_id) {
      const linkedGoals = db.prepare('SELECT id FROM goals WHERE shared_goal_id = ?').all(goal.id);
      for (const linked of linkedGoals) {
        const linkedExisting = db.prepare('SELECT * FROM quarterly_updates WHERE goal_id = ? AND quarter = ?').get(linked.id, quarter);
        if (linkedExisting) {
          db.prepare('UPDATE quarterly_updates SET actual_value = ?, status = ?, updated_at = datetime(\'now\') WHERE id = ?')
            .run(actual_value, status, linkedExisting.id);
        } else {
          db.prepare('INSERT INTO quarterly_updates (goal_id, quarter, actual_value, status) VALUES (?, ?, ?, ?)')
            .run(linked.id, quarter, actual_value, status);
        }
      }
    }

    // Compute score
    const score = computeScore(goal.uom_type, goal.target_value, actual_value);
    const weightedScore = computeWeightedScore(goal.uom_type, goal.target_value, actual_value, goal.weightage);

    res.json({ success: true, score, weightedScore });
  });

  // GET /api/checkins/my-updates/:quarter - Get employee's own quarterly data
  router.get('/my-updates/:quarter', (req, res) => {
    const cycle = db.prepare('SELECT * FROM cycles WHERE is_active = 1').get();
    if (!cycle) return res.status(404).json({ error: 'No active cycle' });

    const sheet = db.prepare('SELECT * FROM goal_sheets WHERE employee_id = ? AND cycle_id = ?').get(req.user.id, cycle.id);
    if (!sheet) return res.status(404).json({ error: 'No goal sheet found' });

    const goals = db.prepare('SELECT * FROM goals WHERE goal_sheet_id = ?').all(sheet.id);
    const quarter = req.params.quarter;

    const goalsWithUpdates = goals.map(goal => {
      const update = db.prepare('SELECT * FROM quarterly_updates WHERE goal_id = ? AND quarter = ?').get(goal.id, quarter);
      const score = update ? computeScore(goal.uom_type, goal.target_value, update.actual_value) : 0;
      const weightedScore = update ? computeWeightedScore(goal.uom_type, goal.target_value, update.actual_value, goal.weightage) : 0;
      return { ...goal, update, score, weightedScore };
    });

    const totalWeightedScore = goalsWithUpdates.reduce((sum, g) => sum + g.weightedScore, 0);

    res.json({ goals: goalsWithUpdates, totalWeightedScore, sheet });
  });

  // GET /api/checkins/team/:quarter - Manager views team check-in data
  router.get('/team/:quarter', requireRole('manager', 'admin'), (req, res) => {
    const cycle = db.prepare('SELECT * FROM cycles WHERE is_active = 1').get();
    if (!cycle) return res.status(404).json({ error: 'No active cycle' });

    let employees;
    if (req.user.role === 'admin') {
      employees = db.prepare("SELECT id, name, email, department FROM users WHERE role = 'employee'").all();
    } else {
      employees = db.prepare('SELECT id, name, email, department FROM users WHERE manager_id = ?').all(req.user.id);
    }

    const quarter = req.params.quarter;
    const teamData = employees.map(emp => {
      const sheet = db.prepare('SELECT * FROM goal_sheets WHERE employee_id = ? AND cycle_id = ?').get(emp.id, cycle.id);
      if (!sheet || sheet.status !== 'approved') {
        return { ...emp, sheet, goals: [], totalWeightedScore: 0, checkIn: null };
      }

      const goals = db.prepare('SELECT * FROM goals WHERE goal_sheet_id = ?').all(sheet.id);
      const goalsWithUpdates = goals.map(goal => {
        const update = db.prepare('SELECT * FROM quarterly_updates WHERE goal_id = ? AND quarter = ?').get(goal.id, quarter);
        const score = update ? computeScore(goal.uom_type, goal.target_value, update.actual_value) : 0;
        const weightedScore = update ? computeWeightedScore(goal.uom_type, goal.target_value, update.actual_value, goal.weightage) : 0;
        return { ...goal, update, score, weightedScore };
      });

      const totalWeightedScore = goalsWithUpdates.reduce((sum, g) => sum + g.weightedScore, 0);
      const checkIn = db.prepare('SELECT * FROM check_ins WHERE goal_sheet_id = ? AND quarter = ?').get(sheet.id, quarter);

      return { ...emp, sheet, goals: goalsWithUpdates, totalWeightedScore, checkIn };
    });

    res.json({ teamData, cycle });
  });

  // POST /api/checkins/comment - Manager submits check-in comment
  router.post('/comment', requireRole('manager', 'admin'), (req, res) => {
    const { goal_sheet_id, quarter, comment } = req.body;
    
    const sheet = db.prepare('SELECT * FROM goal_sheets WHERE id = ?').get(goal_sheet_id);
    if (!sheet) return res.status(404).json({ error: 'Goal sheet not found' });

    const existing = db.prepare('SELECT * FROM check_ins WHERE goal_sheet_id = ? AND quarter = ?').get(goal_sheet_id, quarter);
    
    if (existing) {
      db.prepare('UPDATE check_ins SET comment = ?, completed_at = datetime(\'now\') WHERE id = ?').run(comment, existing.id);
    } else {
      db.prepare('INSERT INTO check_ins (goal_sheet_id, manager_id, quarter, comment) VALUES (?, ?, ?, ?)')
        .run(goal_sheet_id, req.user.id, quarter, comment);
    }

    logAudit(db, { entityType: 'check_in', entityId: goal_sheet_id, action: existing ? 'edited' : 'created', changedBy: req.user.id, oldValue: existing ? { comment: existing.comment } : null, newValue: { comment, quarter } });

    res.json({ success: true });
  });

  return router;
};
