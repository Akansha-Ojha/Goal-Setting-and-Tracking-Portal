const express = require('express');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { computeScore, computeWeightedScore } = require('../utils/scoring');
const XLSX = require('xlsx');

module.exports = function(db) {
  const router = express.Router();
  router.use(authenticateToken);

  // GET /api/reports/achievement - Achievement report data
  router.get('/achievement', requireRole('manager', 'admin'), (req, res) => {
    const cycle = db.prepare('SELECT * FROM cycles WHERE is_active = 1').get();
    if (!cycle) return res.json([]);

    const sheets = db.prepare(`
      SELECT gs.*, u.name, u.email, u.department FROM goal_sheets gs
      JOIN users u ON gs.employee_id = u.id WHERE gs.cycle_id = ? AND gs.status = 'approved'
    `).all(cycle.id);

    const report = sheets.map(sheet => {
      const goals = db.prepare('SELECT * FROM goals WHERE goal_sheet_id = ?').all(sheet.id);
      const goalsData = goals.map(g => {
        const updates = {};
        for (const q of ['Q1','Q2','Q3','Q4']) {
          const u = db.prepare('SELECT * FROM quarterly_updates WHERE goal_id = ? AND quarter = ?').get(g.id, q);
          updates[q] = u ? { actual: u.actual_value, status: u.status, score: computeScore(g.uom_type, g.target_value, u.actual_value) } : null;
        }
        return { title: g.title, thrust_area: g.thrust_area, uom_type: g.uom_type, target: g.target_value, weightage: g.weightage, quarters: updates };
      });
      return { name: sheet.name, email: sheet.email, department: sheet.department, goals: goalsData };
    });
    res.json(report);
  });

  // GET /api/reports/export - Export as Excel
  router.get('/export', requireRole('manager', 'admin'), (req, res) => {
    const cycle = db.prepare('SELECT * FROM cycles WHERE is_active = 1').get();
    if (!cycle) return res.status(400).json({ error: 'No active cycle' });

    const sheets = db.prepare("SELECT gs.*, u.name, u.email, u.department FROM goal_sheets gs JOIN users u ON gs.employee_id = u.id WHERE gs.cycle_id = ? AND gs.status = 'approved'").all(cycle.id);

    const rows = [];
    for (const sheet of sheets) {
      const goals = db.prepare('SELECT * FROM goals WHERE goal_sheet_id = ?').all(sheet.id);
      for (const g of goals) {
        const row = { Employee: sheet.name, Department: sheet.department, 'Thrust Area': g.thrust_area, Goal: g.title, UoM: g.uom_type, Target: g.target_value, Weightage: g.weightage + '%' };
        for (const q of ['Q1','Q2','Q3','Q4']) {
          const u = db.prepare('SELECT * FROM quarterly_updates WHERE goal_id = ? AND quarter = ?').get(g.id, q);
          row[`${q} Actual`] = u ? u.actual_value : '-';
          row[`${q} Status`] = u ? u.status : '-';
          row[`${q} Score`] = u ? computeScore(g.uom_type, g.target_value, u.actual_value) + '%' : '-';
        }
        rows.push(row);
      }
    }

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, 'Achievement Report');
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=achievement_report_${cycle.name}.xlsx`);
    res.send(buffer);
  });

  // GET /api/reports/completion - Completion dashboard data
  router.get('/completion', requireRole('manager', 'admin'), (req, res) => {
    const cycle = db.prepare('SELECT * FROM cycles WHERE is_active = 1').get();
    if (!cycle) return res.json({});

    const employees = db.prepare("SELECT u.id, u.name, u.department, u.manager_id FROM users u WHERE u.role = 'employee'").all();
    const data = employees.map(emp => {
      const sheet = db.prepare('SELECT * FROM goal_sheets WHERE employee_id = ? AND cycle_id = ?').get(emp.id, cycle.id);
      const quarters = {};
      if (sheet) {
        for (const q of ['Q1','Q2','Q3','Q4']) {
          const updates = db.prepare('SELECT COUNT(*) as c FROM quarterly_updates WHERE goal_id IN (SELECT id FROM goals WHERE goal_sheet_id = ?) AND quarter = ?').get(sheet.id, q).c;
          const totalGoals = db.prepare('SELECT COUNT(*) as c FROM goals WHERE goal_sheet_id = ?').get(sheet.id).c;
          const checkIn = db.prepare('SELECT * FROM check_ins WHERE goal_sheet_id = ? AND quarter = ?').get(sheet.id, q);
          quarters[q] = { updatesLogged: updates, totalGoals, checkInDone: !!checkIn };
        }
      }
      return { ...emp, sheetStatus: sheet ? sheet.status : 'not_created', quarters };
    });
    res.json({ data, cycle });
  });

  // GET /api/reports/analytics - Analytics data for charts
  router.get('/analytics', requireRole('manager', 'admin'), (req, res) => {
    const cycle = db.prepare('SELECT * FROM cycles WHERE is_active = 1').get();
    if (!cycle) return res.json({});

    // QoQ scores
    const sheets = db.prepare("SELECT gs.*, u.name, u.department FROM goal_sheets gs JOIN users u ON gs.employee_id = u.id WHERE gs.cycle_id = ? AND gs.status = 'approved'").all(cycle.id);
    const qoqData = [];
    for (const q of ['Q1','Q2','Q3','Q4']) {
      let totalScore = 0, count = 0;
      for (const sheet of sheets) {
        const goals = db.prepare('SELECT * FROM goals WHERE goal_sheet_id = ?').all(sheet.id);
        let sheetScore = 0;
        for (const g of goals) {
          const u = db.prepare('SELECT * FROM quarterly_updates WHERE goal_id = ? AND quarter = ?').get(g.id, q);
          if (u) sheetScore += computeWeightedScore(g.uom_type, g.target_value, u.actual_value, g.weightage);
        }
        if (goals.length > 0) { totalScore += sheetScore; count++; }
      }
      qoqData.push({ quarter: q, avgScore: count > 0 ? Math.round(totalScore / count) : 0, employeeCount: count });
    }

    // Goal distribution by thrust area
    const thrustAreas = db.prepare("SELECT thrust_area, COUNT(*) as count FROM goals WHERE goal_sheet_id IN (SELECT id FROM goal_sheets WHERE cycle_id = ?) GROUP BY thrust_area").all(cycle.id);

    // UoM distribution
    const uomDist = db.prepare("SELECT uom_type, COUNT(*) as count FROM goals WHERE goal_sheet_id IN (SELECT id FROM goal_sheets WHERE cycle_id = ?) GROUP BY uom_type").all(cycle.id);

    res.json({ qoqData, thrustAreas, uomDist });
  });

  return router;
};
