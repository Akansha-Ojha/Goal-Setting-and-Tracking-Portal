const express = require('express');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { logAudit } = require('../utils/audit');

module.exports = function(db) {
  const router = express.Router();
  router.use(authenticateToken);

  // GET /api/goals/sheet - Get current user's goal sheet for active cycle
  router.get('/sheet', (req, res) => {
    const cycle = db.prepare('SELECT * FROM cycles WHERE is_active = 1').get();
    if (!cycle) return res.status(404).json({ error: 'No active cycle found' });

    let sheet = db.prepare('SELECT * FROM goal_sheets WHERE employee_id = ? AND cycle_id = ?').get(req.user.id, cycle.id);
    
    if (!sheet) {
      // Auto-create draft sheet
      const result = db.prepare('INSERT INTO goal_sheets (employee_id, cycle_id, status) VALUES (?, ?, ?)').run(req.user.id, cycle.id, 'draft');
      sheet = db.prepare('SELECT * FROM goal_sheets WHERE id = ?').get(result.lastInsertRowid);
    }

    const goals = db.prepare('SELECT * FROM goals WHERE goal_sheet_id = ? ORDER BY created_at ASC').all(sheet.id);
    res.json({ sheet, goals, cycle });
  });

  // GET /api/goals/sheet/:employeeId - Get specific employee's goal sheet (manager/admin)
  router.get('/sheet/:employeeId', requireRole('manager', 'admin'), (req, res) => {
    const cycle = db.prepare('SELECT * FROM cycles WHERE is_active = 1').get();
    if (!cycle) return res.status(404).json({ error: 'No active cycle found' });

    const sheet = db.prepare('SELECT * FROM goal_sheets WHERE employee_id = ? AND cycle_id = ?').get(req.params.employeeId, cycle.id);
    if (!sheet) return res.status(404).json({ error: 'Goal sheet not found' });

    const goals = db.prepare('SELECT * FROM goals WHERE goal_sheet_id = ? ORDER BY created_at ASC').all(sheet.id);
    const employee = db.prepare('SELECT id, name, email, department FROM users WHERE id = ?').get(req.params.employeeId);
    res.json({ sheet, goals, cycle, employee });
  });

  // POST /api/goals - Create a new goal
  router.post('/', (req, res) => {
    const { goal_sheet_id, thrust_area, title, description, uom_type, target_value, weightage } = req.body;

    // Verify sheet belongs to user and is editable
    const sheet = db.prepare('SELECT * FROM goal_sheets WHERE id = ? AND employee_id = ?').get(goal_sheet_id, req.user.id);
    if (!sheet) return res.status(404).json({ error: 'Goal sheet not found' });
    if (sheet.locked) return res.status(400).json({ error: 'Goal sheet is locked' });
    if (sheet.status === 'submitted') return res.status(400).json({ error: 'Goal sheet is submitted for review' });

    // Check max 8 goals
    const goalCount = db.prepare('SELECT COUNT(*) as count FROM goals WHERE goal_sheet_id = ?').get(goal_sheet_id);
    if (goalCount.count >= 8) return res.status(400).json({ error: 'Maximum 8 goals allowed per sheet' });

    // Validate weightage >= 10
    if (weightage < 10) return res.status(400).json({ error: 'Minimum weightage per goal is 10%' });

    // Check total weightage won't exceed 100
    const totalWeightage = db.prepare('SELECT COALESCE(SUM(weightage), 0) as total FROM goals WHERE goal_sheet_id = ?').get(goal_sheet_id);
    if (totalWeightage.total + weightage > 100) {
      return res.status(400).json({ error: `Total weightage would be ${totalWeightage.total + weightage}%. Must not exceed 100%` });
    }

    const result = db.prepare(`
      INSERT INTO goals (goal_sheet_id, thrust_area, title, description, uom_type, target_value, weightage)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(goal_sheet_id, thrust_area, title, description, uom_type, target_value, weightage);

    const goal = db.prepare('SELECT * FROM goals WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(goal);
  });

  // PUT /api/goals/:id - Update a goal
  router.put('/:id', (req, res) => {
    const goal = db.prepare('SELECT g.*, gs.employee_id, gs.locked, gs.status FROM goals g JOIN goal_sheets gs ON g.goal_sheet_id = gs.id WHERE g.id = ?').get(req.params.id);
    if (!goal) return res.status(404).json({ error: 'Goal not found' });

    const isOwner = goal.employee_id === req.user.id;
    const isManager = req.user.role === 'manager' || req.user.role === 'admin';

    if (!isOwner && !isManager) return res.status(403).json({ error: 'Not authorized' });
    if (goal.locked && !isManager) return res.status(400).json({ error: 'Goal sheet is locked' });

    // If it's a shared goal and user is employee, only allow weightage change
    if (goal.is_readonly && isOwner && !isManager) {
      const { weightage } = req.body;
      if (weightage < 10) return res.status(400).json({ error: 'Minimum weightage is 10%' });
      
      const oldGoal = { ...goal };
      db.prepare('UPDATE goals SET weightage = ? WHERE id = ?').run(weightage, req.params.id);
      
      logAudit(db, { entityType: 'goal', entityId: req.params.id, action: 'edited', changedBy: req.user.id, oldValue: { weightage: oldGoal.weightage }, newValue: { weightage } });
      
      const updated = db.prepare('SELECT * FROM goals WHERE id = ?').get(req.params.id);
      return res.json(updated);
    }

    const { thrust_area, title, description, uom_type, target_value, weightage } = req.body;
    if (weightage < 10) return res.status(400).json({ error: 'Minimum weightage is 10%' });

    // Check total weightage
    const otherWeightage = db.prepare('SELECT COALESCE(SUM(weightage), 0) as total FROM goals WHERE goal_sheet_id = ? AND id != ?').get(goal.goal_sheet_id, req.params.id);
    if (otherWeightage.total + weightage > 100) {
      return res.status(400).json({ error: `Total weightage would be ${otherWeightage.total + weightage}%. Must not exceed 100%` });
    }

    const oldGoal = { thrust_area: goal.thrust_area, title: goal.title, target_value: goal.target_value, weightage: goal.weightage };

    db.prepare(`
      UPDATE goals SET thrust_area = ?, title = ?, description = ?, uom_type = ?, target_value = ?, weightage = ?
      WHERE id = ?
    `).run(thrust_area || goal.thrust_area, title || goal.title, description !== undefined ? description : goal.description, uom_type || goal.uom_type, target_value || goal.target_value, weightage || goal.weightage, req.params.id);

    logAudit(db, { entityType: 'goal', entityId: req.params.id, action: 'edited', changedBy: req.user.id, oldValue: oldGoal, newValue: { thrust_area, title, target_value, weightage } });

    const updated = db.prepare('SELECT * FROM goals WHERE id = ?').get(req.params.id);
    res.json(updated);
  });

  // DELETE /api/goals/:id
  router.delete('/:id', (req, res) => {
    const goal = db.prepare('SELECT g.*, gs.employee_id, gs.locked FROM goals g JOIN goal_sheets gs ON g.goal_sheet_id = gs.id WHERE g.id = ?').get(req.params.id);
    if (!goal) return res.status(404).json({ error: 'Goal not found' });
    if (goal.employee_id !== req.user.id) return res.status(403).json({ error: 'Not authorized' });
    if (goal.locked) return res.status(400).json({ error: 'Goal sheet is locked' });

    db.prepare('DELETE FROM goals WHERE id = ?').run(req.params.id);
    logAudit(db, { entityType: 'goal', entityId: req.params.id, action: 'deleted', changedBy: req.user.id, oldValue: goal, newValue: null });
    res.json({ success: true });
  });

  // POST /api/goals/submit - Submit goal sheet for approval
  router.post('/submit', (req, res) => {
    const { goal_sheet_id } = req.body;
    const sheet = db.prepare('SELECT * FROM goal_sheets WHERE id = ? AND employee_id = ?').get(goal_sheet_id, req.user.id);
    if (!sheet) return res.status(404).json({ error: 'Goal sheet not found' });
    if (sheet.status !== 'draft' && sheet.status !== 'returned') {
      return res.status(400).json({ error: 'Goal sheet cannot be submitted in current status' });
    }

    // Validate total weightage = 100
    const totalWeightage = db.prepare('SELECT COALESCE(SUM(weightage), 0) as total FROM goals WHERE goal_sheet_id = ?').get(goal_sheet_id);
    if (totalWeightage.total !== 100) {
      return res.status(400).json({ error: `Total weightage is ${totalWeightage.total}%. Must equal 100%` });
    }

    // Check at least 1 goal
    const goalCount = db.prepare('SELECT COUNT(*) as count FROM goals WHERE goal_sheet_id = ?').get(goal_sheet_id);
    if (goalCount.count === 0) {
      return res.status(400).json({ error: 'At least one goal is required' });
    }

    db.prepare("UPDATE goal_sheets SET status = 'submitted', submitted_at = datetime('now') WHERE id = ?").run(goal_sheet_id);
    logAudit(db, { entityType: 'goal_sheet', entityId: goal_sheet_id, action: 'submitted', changedBy: req.user.id, oldValue: { status: sheet.status }, newValue: { status: 'submitted' } });

    res.json({ success: true, message: 'Goal sheet submitted for approval' });
  });

  // POST /api/goals/approve - Manager approves goal sheet
  router.post('/approve', requireRole('manager', 'admin'), (req, res) => {
    const { goal_sheet_id } = req.body;
    const sheet = db.prepare('SELECT * FROM goal_sheets WHERE id = ?').get(goal_sheet_id);
    if (!sheet) return res.status(404).json({ error: 'Goal sheet not found' });
    if (sheet.status !== 'submitted') return res.status(400).json({ error: 'Only submitted sheets can be approved' });

    // Validate weightage = 100
    const totalWeightage = db.prepare('SELECT COALESCE(SUM(weightage), 0) as total FROM goals WHERE goal_sheet_id = ?').get(goal_sheet_id);
    if (totalWeightage.total !== 100) {
      return res.status(400).json({ error: `Total weightage is ${totalWeightage.total}%. Must equal 100% before approval` });
    }

    db.prepare("UPDATE goal_sheets SET status = 'approved', approved_at = datetime('now'), locked = 1 WHERE id = ?").run(goal_sheet_id);
    logAudit(db, { entityType: 'goal_sheet', entityId: goal_sheet_id, action: 'approved', changedBy: req.user.id, oldValue: { status: 'submitted' }, newValue: { status: 'approved', locked: true } });

    res.json({ success: true, message: 'Goal sheet approved and locked' });
  });

  // POST /api/goals/return - Manager returns goal sheet for rework
  router.post('/return', requireRole('manager', 'admin'), (req, res) => {
    const { goal_sheet_id, comment } = req.body;
    const sheet = db.prepare('SELECT * FROM goal_sheets WHERE id = ?').get(goal_sheet_id);
    if (!sheet) return res.status(404).json({ error: 'Goal sheet not found' });
    if (sheet.status !== 'submitted') return res.status(400).json({ error: 'Only submitted sheets can be returned' });

    db.prepare("UPDATE goal_sheets SET status = 'returned', return_comment = ? WHERE id = ?").run(comment || '', goal_sheet_id);
    logAudit(db, { entityType: 'goal_sheet', entityId: goal_sheet_id, action: 'returned', changedBy: req.user.id, oldValue: { status: 'submitted' }, newValue: { status: 'returned', comment } });

    res.json({ success: true, message: 'Goal sheet returned for rework' });
  });

  // GET /api/goals/team - Get team goal sheets (for manager)
  router.get('/team', requireRole('manager', 'admin'), (req, res) => {
    const cycle = db.prepare('SELECT * FROM cycles WHERE is_active = 1').get();
    if (!cycle) return res.status(404).json({ error: 'No active cycle found' });

    let employees;
    if (req.user.role === 'admin') {
      employees = db.prepare("SELECT id, name, email, department FROM users WHERE role = 'employee'").all();
    } else {
      employees = db.prepare('SELECT id, name, email, department FROM users WHERE manager_id = ?').all(req.user.id);
    }

    const teamData = employees.map(emp => {
      const sheet = db.prepare('SELECT * FROM goal_sheets WHERE employee_id = ? AND cycle_id = ?').get(emp.id, cycle.id);
      const goalCount = sheet ? db.prepare('SELECT COUNT(*) as count FROM goals WHERE goal_sheet_id = ?').get(sheet.id).count : 0;
      const totalWeightage = sheet ? db.prepare('SELECT COALESCE(SUM(weightage), 0) as total FROM goals WHERE goal_sheet_id = ?').get(sheet.id).total : 0;
      return { ...emp, sheet, goalCount, totalWeightage };
    });

    res.json({ teamData, cycle });
  });

  return router;
};
