const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, 'goals.db');

// Remove old DB if exists
if (fs.existsSync(DB_PATH)) {
  fs.unlinkSync(DB_PATH);
}

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Run schema
const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
db.exec(schema);

// Hash passwords
const hash = (pw) => bcrypt.hashSync(pw, 10);

// Insert users
const insertUser = db.prepare(
  'INSERT INTO users (name, email, password_hash, role, department, manager_id) VALUES (?, ?, ?, ?, ?, ?)'
);

// Admin
insertUser.run('Priya Sharma', 'admin@atomberg.com', hash('admin123'), 'admin', 'Human Resources', null);

// Managers
insertUser.run('Rajesh Kumar', 'manager@atomberg.com', hash('manager123'), 'manager', 'Engineering', null);
insertUser.run('Sneha Patel', 'manager2@atomberg.com', hash('manager123'), 'manager', 'Sales', null);

// Employees under Rajesh (id=2)
insertUser.run('Amit Verma', 'employee@atomberg.com', hash('employee123'), 'employee', 'Engineering', 2);
insertUser.run('Neha Gupta', 'neha@atomberg.com', hash('employee123'), 'employee', 'Engineering', 2);
insertUser.run('Rohit Singh', 'rohit@atomberg.com', hash('employee123'), 'employee', 'Engineering', 2);

// Employees under Sneha (id=3)
insertUser.run('Kavita Joshi', 'kavita@atomberg.com', hash('employee123'), 'employee', 'Sales', 3);
insertUser.run('Arjun Mehta', 'arjun@atomberg.com', hash('employee123'), 'employee', 'Sales', 3);

// Insert active cycle
const insertCycle = db.prepare(`
  INSERT INTO cycles (name, goal_setting_start, goal_setting_end, q1_start, q1_end, q2_start, q2_end, q3_start, q3_end, q4_start, q4_end, is_active)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

insertCycle.run(
  'FY 2026-27',
  '2026-05-01', '2026-06-30',
  '2026-07-01', '2026-07-31',
  '2026-10-01', '2026-10-31',
  '2027-01-01', '2027-01-31',
  '2027-03-01', '2027-04-30',
  1
);

// Insert escalation rules
const insertRule = db.prepare(
  'INSERT INTO escalation_rules (rule_type, days_threshold, is_active) VALUES (?, ?, ?)'
);
insertRule.run('goal_submission', 14, 1);
insertRule.run('goal_approval', 7, 1);
insertRule.run('checkin_completion', 10, 1);

// Insert sample goal sheets & goals for demo
const insertSheet = db.prepare(
  'INSERT INTO goal_sheets (employee_id, cycle_id, status, submitted_at, approved_at, locked) VALUES (?, ?, ?, ?, ?, ?)'
);

// Amit has approved goals
insertSheet.run(4, 1, 'approved', '2026-05-10', '2026-05-12', 1);

const insertGoal = db.prepare(`
  INSERT INTO goals (goal_sheet_id, thrust_area, title, description, uom_type, target_value, weightage, is_shared, is_readonly)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

insertGoal.run(1, 'Revenue Growth', 'Increase Q1 Sales Revenue', 'Achieve 20% increase in product sales revenue for Q1', 'numeric_min', '500000', 30, 0, 0);
insertGoal.run(1, 'Operational Excellence', 'Reduce Production Defects', 'Bring production defect rate below target', 'numeric_max', '5', 20, 0, 0);
insertGoal.run(1, 'Customer Satisfaction', 'Improve NPS Score', 'Achieve target NPS score through customer initiatives', 'percentage_min', '85', 25, 0, 0);
insertGoal.run(1, 'Innovation', 'Launch New Product Feature', 'Complete development and launch of the smart control feature', 'timeline', '2026-09-30', 15, 0, 0);
insertGoal.run(1, 'Safety', 'Zero Safety Incidents', 'Maintain zero workplace safety incidents', 'zero', '0', 10, 0, 0);

// Neha has submitted (pending approval)
insertSheet.run(5, 1, 'submitted', '2026-05-14', null, 0);

insertGoal.run(2, 'Revenue Growth', 'Expand Market Reach', 'Enter 3 new regional markets', 'numeric_min', '3', 25, 0, 0);
insertGoal.run(2, 'Operational Excellence', 'Optimize Supply Chain', 'Reduce supply chain costs by target percentage', 'percentage_min', '15', 25, 0, 0);
insertGoal.run(2, 'Customer Satisfaction', 'Reduce Support Tickets', 'Lower average monthly support tickets', 'numeric_max', '50', 25, 0, 0);
insertGoal.run(2, 'Innovation', 'File Patents', 'File patent applications for new innovations', 'numeric_min', '2', 25, 0, 0);

// Rohit has a draft
insertSheet.run(6, 1, 'draft', null, null, 0);

// Add some quarterly updates for Amit's goals
const insertUpdate = db.prepare(
  'INSERT INTO quarterly_updates (goal_id, quarter, actual_value, status) VALUES (?, ?, ?, ?)'
);
insertUpdate.run(1, 'Q1', '320000', 'on_track');
insertUpdate.run(2, 'Q1', '3', 'on_track');
insertUpdate.run(3, 'Q1', '78', 'on_track');
insertUpdate.run(4, 'Q1', null, 'not_started');
insertUpdate.run(5, 'Q1', '0', 'completed');

console.log('Database initialized and seeded successfully!');
console.log('Users created:');
console.log('  admin@atomberg.com / admin123 (Admin)');
console.log('  manager@atomberg.com / manager123 (Manager - Engineering)');
console.log('  manager2@atomberg.com / manager123 (Manager - Sales)');
console.log('  employee@atomberg.com / employee123 (Employee - Amit)');
console.log('  neha@atomberg.com / employee123 (Employee - Neha)');
console.log('  rohit@atomberg.com / employee123 (Employee - Rohit)');
console.log('  kavita@atomberg.com / employee123 (Employee - Kavita)');
console.log('  arjun@atomberg.com / employee123 (Employee - Arjun)');

db.close();
