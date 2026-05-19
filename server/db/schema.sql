-- Users table
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('employee', 'manager', 'admin')),
  department TEXT NOT NULL,
  manager_id INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (manager_id) REFERENCES users(id)
);

-- Performance cycles
CREATE TABLE IF NOT EXISTS cycles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  goal_setting_start DATE NOT NULL,
  goal_setting_end DATE NOT NULL,
  q1_start DATE NOT NULL,
  q1_end DATE NOT NULL,
  q2_start DATE NOT NULL,
  q2_end DATE NOT NULL,
  q3_start DATE NOT NULL,
  q3_end DATE NOT NULL,
  q4_start DATE NOT NULL,
  q4_end DATE NOT NULL,
  is_active BOOLEAN DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Goal sheets (one per employee per cycle)
CREATE TABLE IF NOT EXISTS goal_sheets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  employee_id INTEGER NOT NULL,
  cycle_id INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft', 'submitted', 'approved', 'returned')),
  return_comment TEXT,
  submitted_at DATETIME,
  approved_at DATETIME,
  locked BOOLEAN DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (employee_id) REFERENCES users(id),
  FOREIGN KEY (cycle_id) REFERENCES cycles(id),
  UNIQUE(employee_id, cycle_id)
);

-- Individual goals within a goal sheet
CREATE TABLE IF NOT EXISTS goals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  goal_sheet_id INTEGER NOT NULL,
  thrust_area TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  uom_type TEXT NOT NULL CHECK(uom_type IN ('numeric_min', 'numeric_max', 'percentage_min', 'percentage_max', 'timeline', 'zero')),
  target_value TEXT NOT NULL,
  weightage INTEGER NOT NULL CHECK(weightage >= 10),
  is_shared BOOLEAN DEFAULT 0,
  shared_goal_id INTEGER,
  is_readonly BOOLEAN DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (goal_sheet_id) REFERENCES goal_sheets(id),
  FOREIGN KEY (shared_goal_id) REFERENCES goals(id)
);

-- Quarterly achievement updates
CREATE TABLE IF NOT EXISTS quarterly_updates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  goal_id INTEGER NOT NULL,
  quarter TEXT NOT NULL CHECK(quarter IN ('Q1', 'Q2', 'Q3', 'Q4')),
  actual_value TEXT,
  status TEXT NOT NULL DEFAULT 'not_started' CHECK(status IN ('not_started', 'on_track', 'completed')),
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (goal_id) REFERENCES goals(id),
  UNIQUE(goal_id, quarter)
);

-- Manager check-ins
CREATE TABLE IF NOT EXISTS check_ins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  goal_sheet_id INTEGER NOT NULL,
  manager_id INTEGER NOT NULL,
  quarter TEXT NOT NULL CHECK(quarter IN ('Q1', 'Q2', 'Q3', 'Q4')),
  comment TEXT NOT NULL,
  completed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (goal_sheet_id) REFERENCES goal_sheets(id),
  FOREIGN KEY (manager_id) REFERENCES users(id),
  UNIQUE(goal_sheet_id, quarter)
);

-- Audit trail
CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entity_type TEXT NOT NULL,
  entity_id INTEGER NOT NULL,
  action TEXT NOT NULL,
  changed_by INTEGER NOT NULL,
  old_value TEXT,
  new_value TEXT,
  timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (changed_by) REFERENCES users(id)
);

-- Shared goals master
CREATE TABLE IF NOT EXISTS shared_goals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  description TEXT,
  thrust_area TEXT NOT NULL,
  uom_type TEXT NOT NULL,
  target_value TEXT NOT NULL,
  department TEXT NOT NULL,
  created_by INTEGER NOT NULL,
  cycle_id INTEGER NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id),
  FOREIGN KEY (cycle_id) REFERENCES cycles(id)
);

-- Escalation rules
CREATE TABLE IF NOT EXISTS escalation_rules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  rule_type TEXT NOT NULL CHECK(rule_type IN ('goal_submission', 'goal_approval', 'checkin_completion')),
  days_threshold INTEGER NOT NULL DEFAULT 7,
  is_active BOOLEAN DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Escalation log
CREATE TABLE IF NOT EXISTS escalation_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  rule_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  escalation_level TEXT NOT NULL DEFAULT 'employee',
  status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open', 'resolved')),
  resolved_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (rule_id) REFERENCES escalation_rules(id),
  FOREIGN KEY (user_id) REFERENCES users(id)
);
