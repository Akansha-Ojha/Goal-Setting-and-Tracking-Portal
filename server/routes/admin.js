const express = require('express');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { logAudit } = require('../utils/audit');

module.exports = function(db) {
  const router = express.Router();
  router.use(authenticateToken);
  router.use(requireRole('admin', 'manager'));

  router.get('/cycles', (req, res) => {
    res.json(db.prepare('SELECT * FROM cycles ORDER BY created_at DESC').all());
  });

  router.post('/cycles', requireRole('admin'), (req, res) => {
    const { name, goal_setting_start, goal_setting_end, q1_start, q1_end, q2_start, q2_end, q3_start, q3_end, q4_start, q4_end } = req.body;
    const result = db.prepare('INSERT INTO cycles (name, goal_setting_start, goal_setting_end, q1_start, q1_end, q2_start, q2_end, q3_start, q3_end, q4_start, q4_end, is_active) VALUES (?,?,?,?,?,?,?,?,?,?,?,0)')
      .run(name, goal_setting_start, goal_setting_end, q1_start, q1_end, q2_start, q2_end, q3_start, q3_end, q4_start, q4_end);
    res.status(201).json(db.prepare('SELECT * FROM cycles WHERE id = ?').get(result.lastInsertRowid));
  });

  router.put('/cycles/:id/activate', requireRole('admin'), (req, res) => {
    db.prepare('UPDATE cycles SET is_active = 0').run();
    db.prepare('UPDATE cycles SET is_active = 1 WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  });

  router.post('/unlock', requireRole('admin'), (req, res) => {
    const { goal_sheet_id } = req.body;
    const sheet = db.prepare('SELECT * FROM goal_sheets WHERE id = ?').get(goal_sheet_id);
    if (!sheet) return res.status(404).json({ error: 'Goal sheet not found' });
    db.prepare('UPDATE goal_sheets SET locked = 0 WHERE id = ?').run(goal_sheet_id);
    logAudit(db, { entityType: 'goal_sheet', entityId: goal_sheet_id, action: 'unlocked', changedBy: req.user.id, oldValue: { locked: true }, newValue: { locked: false } });
    res.json({ success: true });
  });

  router.get('/audit-logs', (req, res) => {
    const { entity_type, user_id, limit = 100 } = req.query;
    let query = 'SELECT al.*, u.name as changed_by_name FROM audit_logs al JOIN users u ON al.changed_by = u.id WHERE 1=1';
    const params = [];
    if (entity_type) { query += ' AND al.entity_type = ?'; params.push(entity_type); }
    if (user_id) { query += ' AND al.changed_by = ?'; params.push(user_id); }
    query += ' ORDER BY al.timestamp DESC LIMIT ?';
    params.push(parseInt(limit));
    res.json(db.prepare(query).all(...params));
  });

  router.get('/users', (req, res) => {
    res.json(db.prepare('SELECT id, name, email, role, department, manager_id FROM users ORDER BY role, name').all());
  });

  router.post('/shared-goals', (req, res) => {
    const { title, description, thrust_area, uom_type, target_value, department, employee_ids } = req.body;
    const cycle = db.prepare('SELECT * FROM cycles WHERE is_active = 1').get();
    if (!cycle) return res.status(400).json({ error: 'No active cycle' });

    const result = db.prepare('INSERT INTO shared_goals (title, description, thrust_area, uom_type, target_value, department, created_by, cycle_id) VALUES (?,?,?,?,?,?,?,?)')
      .run(title, description, thrust_area, uom_type, target_value, department, req.user.id, cycle.id);
    const sharedGoalId = result.lastInsertRowid;

    for (const empId of employee_ids) {
      let sheet = db.prepare('SELECT * FROM goal_sheets WHERE employee_id = ? AND cycle_id = ?').get(empId, cycle.id);
      if (!sheet) {
        const sr = db.prepare("INSERT INTO goal_sheets (employee_id, cycle_id, status) VALUES (?, ?, 'draft')").run(empId, cycle.id);
        sheet = db.prepare('SELECT * FROM goal_sheets WHERE id = ?').get(sr.lastInsertRowid);
      }
      const gc = db.prepare('SELECT COUNT(*) as count FROM goals WHERE goal_sheet_id = ?').get(sheet.id);
      if (gc.count < 8) {
        db.prepare('INSERT INTO goals (goal_sheet_id, thrust_area, title, description, uom_type, target_value, weightage, is_shared, shared_goal_id, is_readonly) VALUES (?,?,?,?,?,?,?,1,?,1)')
          .run(sheet.id, thrust_area, title, description, uom_type, target_value, 10, sharedGoalId);
      }
    }
    logAudit(db, { entityType: 'shared_goal', entityId: sharedGoalId, action: 'created', changedBy: req.user.id, oldValue: null, newValue: { title, employee_ids } });
    res.status(201).json({ success: true, sharedGoalId });
  });

  router.get('/shared-goals', (req, res) => {
    res.json(db.prepare('SELECT sg.*, u.name as created_by_name FROM shared_goals sg JOIN users u ON sg.created_by = u.id ORDER BY sg.created_at DESC').all());
  });

  router.get('/dashboard-stats', (req, res) => {
    const cycle = db.prepare('SELECT * FROM cycles WHERE is_active = 1').get();
    if (!cycle) return res.json({ totalEmployees: 0 });

    const totalEmployees = db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'employee'").get().c;
    const sheetsApproved = db.prepare("SELECT COUNT(*) as c FROM goal_sheets WHERE cycle_id = ? AND status = 'approved'").get(cycle.id).c;
    const sheetsSubmitted = db.prepare("SELECT COUNT(*) as c FROM goal_sheets WHERE cycle_id = ? AND status = 'submitted'").get(cycle.id).c;
    const sheetsDraft = db.prepare("SELECT COUNT(*) as c FROM goal_sheets WHERE cycle_id = ? AND status = 'draft'").get(cycle.id).c;
    const sheetsReturned = db.prepare("SELECT COUNT(*) as c FROM goal_sheets WHERE cycle_id = ? AND status = 'returned'").get(cycle.id).c;

    const checkInStats = {};
    for (const q of ['Q1','Q2','Q3','Q4']) {
      checkInStats[q] = { completed: db.prepare('SELECT COUNT(*) as c FROM check_ins WHERE quarter = ? AND goal_sheet_id IN (SELECT id FROM goal_sheets WHERE cycle_id = ?)').get(q, cycle.id).c, total: sheetsApproved };
    }

    const departments = db.prepare("SELECT DISTINCT department FROM users WHERE role = 'employee'").all();
    const deptStats = departments.map(d => ({
      department: d.department,
      employees: db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'employee' AND department = ?").get(d.department).c,
      approved: db.prepare("SELECT COUNT(*) as c FROM goal_sheets gs JOIN users u ON gs.employee_id = u.id WHERE gs.cycle_id = ? AND gs.status = 'approved' AND u.department = ?").get(cycle.id, d.department).c
    }));

    res.json({ totalEmployees, sheetsSubmitted, sheetsApproved, sheetsDraft, sheetsReturned, checkInStats, deptStats, cycle });
  });

  router.get('/escalations', (req, res) => {
    const cycle = db.prepare('SELECT * FROM cycles WHERE is_active = 1').get();
    if (!cycle) return res.json([]);
    const rules = db.prepare('SELECT * FROM escalation_rules WHERE is_active = 1').all();
    const escalations = [];
    const now = new Date();

    for (const rule of rules) {
      if (rule.rule_type === 'goal_submission') {
        const days = Math.floor((now - new Date(cycle.goal_setting_start)) / 86400000);
        if (days > rule.days_threshold) {
          db.prepare("SELECT id,name,email,department FROM users WHERE role='employee' AND id NOT IN (SELECT employee_id FROM goal_sheets WHERE cycle_id=? AND status IN ('submitted','approved'))").all(cycle.id)
            .forEach(u => escalations.push({ ...u, rule_type: rule.rule_type, days_overdue: days - rule.days_threshold, level: 'warning' }));
        }
      }
      if (rule.rule_type === 'goal_approval') {
        db.prepare("SELECT gs.*,u.name,u.email,u.department FROM goal_sheets gs JOIN users u ON gs.employee_id=u.id WHERE gs.cycle_id=? AND gs.status='submitted'").all(cycle.id)
          .forEach(gs => {
            const d = Math.floor((now - new Date(gs.submitted_at)) / 86400000);
            if (d > rule.days_threshold) escalations.push({ id: gs.employee_id, name: gs.name, email: gs.email, department: gs.department, rule_type: rule.rule_type, days_overdue: d - rule.days_threshold, level: d > rule.days_threshold * 2 ? 'critical' : 'warning' });
          });
      }
    }
    res.json(escalations);
  });

  return router;
};
