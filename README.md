# GoalTrack Pro — Goal Setting & Tracking Portal

<div align="center">

![Node.js](https://img.shields.io/badge/Node.js-18+-339933?logo=node.js&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-3-003B57?logo=sqlite&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-blue)

**A full-featured, web-based Goal Setting & Tracking Portal for employee performance management.**

[Quick Start](#-quick-start) · [Demo Credentials](#-demo-credentials) · [Features](#-features) · [Architecture](#️-architecture) · [API Reference](#-api-reference)

</div>

---

## 📸 Screenshots

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/login.png" width="400"/><br/><b>Login Page</b></td>
    <td align="center"><img src="docs/screenshots/employee-dashboard.png" width="400"/><br/><b>Employee Dashboard</b></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/employee-goals.png" width="400"/><br/><b>Goal Sheet Creator</b></td>
    <td align="center"><img src="docs/screenshots/employee-quarterly.png" width="400"/><br/><b>Quarterly Updates</b></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/manager-dashboard.png" width="400"/><br/><b>Manager Dashboard</b></td>
    <td align="center"><img src="docs/screenshots/manager-team-goals.png" width="400"/><br/><b>Team Goals Review</b></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/admin-dashboard.png" width="400"/><br/><b>Admin Dashboard</b></td>
    <td align="center"><img src="docs/screenshots/admin-reports.png" width="400"/><br/><b>Reports & Analytics</b></td>
  </tr>
  <tr>
    <td align="center" colspan="2"><img src="docs/screenshots/admin-escalations.png" width="400"/><br/><b>Escalations Dashboard</b></td>
  </tr>
</table>

---

## 🎯 Overview

GoalTrack Pro is an in-house performance management portal that supports the full lifecycle of employee goals — from creation and alignment to quarterly check-ins and performance visibility. Built for three distinct user roles: **Employee**, **Manager (L1)**, and **Admin/HR**.

---

## ✨ Features

### Phase 1 — Goal Creation & Approval
- ✅ Employee-facing goal sheet with multi-goal entry
- ✅ Thrust Area selection + Goal Title / Description
- ✅ UoM types: Numeric (↑/↓), Percentage (↑/↓), Timeline, Zero-based
- ✅ Target & Weightage per goal with live validation bar
- ✅ **Validation rules enforced**: Weightage = 100%, min 10% per goal, max 8 goals
- ✅ Manager (L1) inline editing of targets & weightage
- ✅ Approve (locks sheet) or Return for Rework (with comment)
- ✅ Shared Goals — Admin/Manager push KPIs to multiple employees
- ✅ Shared goal recipients: read-only title/target, editable weightage only
- ✅ Achievement sync across all linked shared goal sheets

### Phase 2 — Achievement Tracking & Quarterly Check-ins
- ✅ Quarterly update interface with actual vs. planned entry
- ✅ Status per goal: Not Started / On Track / Completed
- ✅ System-computed progress scores for all UoM types
- ✅ Manager check-in module: Planned vs. Actual comparison table
- ✅ Structured check-in comment per employee per quarter
- ✅ Quarterly window schedule enforcement (Q1–Q4)

### Reporting & Governance
- ✅ **Achievement Report** — Exportable Excel (.xlsx) with Planned vs. Actual
- ✅ **Completion Dashboard** — Real-time check-in status per employee
- ✅ **Audit Trail** — Logs all changes (who, what, when) with before/after values

### Bonus Features
- ✅ **Analytics Module** — QoQ trend charts, thrust area doughnut, UoM bar charts
- ✅ **Escalation Module** — Auto-detects overdue goal submissions & approvals with severity levels

---

## 👥 User Roles & Capabilities

| Role | Responsibilities | System Capabilities |
|------|-----------------|---------------------|
| **Employee** | Draft goals; enter quarterly achievement; update progress status | Create & edit goals pre-submission; view locked goals; input actuals |
| **Manager (L1)** | Review & approve goals; conduct quarterly check-ins; log feedback | Team dashboard; inline editing during approval; comment/feedback logs |
| **Admin / HR** | Configure cycles; manage org hierarchy; oversee completion rates | Cycle management; exception handling; audit logs; goal unlock capability |

---

## 🏗️ Architecture

<div align="center">
  <img src="docs/architecture-diagram.png" width="600" alt="Architecture Diagram"/>
</div>

```
┌─────────────────────┐          ┌─────────────────────┐
│   React Frontend    │──REST──▶ │   Express Backend    │
│   (Vite, Port 5173) │   API   │   (Port 3001)        │
│                     │◀────────│                      │
│  • Role-based UI    │         │  • JWT Auth           │
│  • Chart.js         │         │  • REST API           │
│  • Dark Theme       │         │  • Score Engine       │
└─────────────────────┘         └──────────┬───────────┘
                                           │
                                ┌──────────▼───────────┐
                                │    SQLite Database    │
                                │    (goals.db)         │
                                │                       │
                                │  • Users, Cycles      │
                                │  • Goals, Updates     │
                                │  • Check-ins, Audit   │
                                └───────────────────────┘
```

---

## 🚀 Quick Start

### Prerequisites
- **Node.js 18+** and **npm** installed

### Setup

```bash
# 1. Clone the repository
git clone <repo-url>
cd atomberg

# 2. Install all dependencies (root + client + server)
npm run install:all

# 3. Initialize database with schema and demo data
npm run db:init

# 4. Start both frontend and backend
npm run dev
```

The portal will be available at: **http://localhost:5173**  
Backend API runs at: **http://localhost:3001**

### Environment Variables

Copy `.env.example` to `.env` (pre-configured defaults work out of the box):

```env
JWT_SECRET=your_jwt_secret_here
PORT=3001
DB_PATH=./db/goals.db
```

---

## 🔐 Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| **Employee** | `employee@atomberg.com` | `employee123` |
| **Manager** | `manager@atomberg.com` | `manager123` |
| **Admin/HR** | `admin@atomberg.com` | `admin123` |

> 💡 Quick login buttons are available on the login page for instant demo access.

### Additional Demo Users

| Name | Email | Role | Department | Reports To |
|------|-------|------|------------|------------|
| Amit Verma | employee@atomberg.com | Employee | Engineering | Rajesh Kumar |
| Neha Gupta | neha@atomberg.com | Employee | Engineering | Rajesh Kumar |
| Rohit Singh | rohit@atomberg.com | Employee | Engineering | Rajesh Kumar |
| Kavita Joshi | kavita@atomberg.com | Employee | Sales | Sneha Patel |
| Arjun Mehta | arjun@atomberg.com | Employee | Sales | Sneha Patel |
| Rajesh Kumar | manager@atomberg.com | Manager | Engineering | — |
| Sneha Patel | manager2@atomberg.com | Manager | Sales | — |
| Priya Sharma | admin@atomberg.com | Admin | Human Resources | — |

---

## 📁 Project Structure

```
atomberg/
├── README.md                        # This file
├── .gitignore                       # node_modules, .env, *.db excluded
├── .env.example                     # Required environment variables
├── package.json                     # Root workspace — runs client + server
│
├── docs/
│   ├── architecture-diagram.png     # Architecture diagram (submission deliverable)
│   └── screenshots/                 # UI screenshots for README
│
├── client/                          # React + Vite frontend
│   ├── package.json
│   ├── vite.config.js               # Dev server + API proxy config
│   ├── index.html                   # SEO meta tags
│   └── src/
│       ├── App.jsx                  # Route definitions + role guards
│       ├── main.jsx                 # React entry point
│       ├── index.css                # Full design system (dark glassmorphism)
│       ├── context/
│       │   ├── AuthContext.jsx      # JWT auth state management
│       │   └── ToastContext.jsx     # Toast notification system
│       ├── utils/
│       │   └── api.js              # REST API client with auto-auth
│       ├── components/
│       │   └── Layout/Layout.jsx   # Sidebar + role-based navigation
│       └── pages/
│           ├── Login.jsx            # Login + quick-access demo buttons
│           ├── employee/
│           │   ├── Dashboard.jsx    # Goals overview + stats
│           │   ├── GoalSheet.jsx    # Goal CRUD + validation + submit
│           │   └── QuarterlyUpdate.jsx  # Achievement logging + scores
│           ├── manager/
│           │   ├── Dashboard.jsx    # Team overview + status
│           │   ├── TeamGoals.jsx    # Review + inline edit + approve/return
│           │   └── CheckIns.jsx     # Planned vs actual + comments
│           └── admin/
│               ├── Dashboard.jsx    # Org stats + department breakdown
│               ├── CycleManagement.jsx  # Create/activate review cycles
│               ├── SharedGoals.jsx  # Push departmental KPIs
│               ├── AuditLog.jsx     # Change history viewer
│               ├── Reports.jsx      # Achievement table + charts + export
│               └── Escalations.jsx  # Overdue item tracking
│
└── server/                          # Express REST API
    ├── package.json
    ├── index.js                     # Express entry + route registration
    ├── db/
    │   ├── schema.sql               # 9 table definitions
    │   ├── init.js                  # DB creation + demo data seeding
    │   └── goals.db                 # SQLite database (auto-generated)
    ├── middleware/
    │   └── auth.js                  # JWT verification + role guard
    ├── routes/
    │   ├── auth.js                  # POST /login, GET /me
    │   ├── goals.js                 # Goal CRUD, submit, approve, return
    │   ├── checkins.js              # Quarterly updates, manager comments
    │   ├── admin.js                 # Cycles, unlock, shared goals, escalations
    │   └── reports.js               # Achievement data, Excel export, analytics
    └── utils/
        ├── scoring.js               # Progress score engine (all UoM types)
        └── audit.js                 # Audit trail logger
```

---

## 🧮 Score Computation

The system auto-computes progress scores based on UoM type:

| UoM Type | Description | Formula | Example |
|----------|-------------|---------|---------|
| **Min (Numeric / %)** | Higher is better (e.g., Sales Revenue) | `Achievement ÷ Target` | 400K / 500K = **80%** |
| **Max (Numeric / %)** | Lower is better (e.g., TAT, Cost) | `Target ÷ Achievement` | 5 / 3 = **100%** |
| **Timeline** | Date-based completion | Completion date vs. Deadline | On time = **100%**, -5%/day late |
| **Zero** | Zero = Success (e.g., Safety Incidents) | If 0 → 100%, else 0% | 0 incidents = **100%** |

**Weighted Score** = `(Individual Score × Goal Weightage) / 100`

---

## 📊 Check-in Schedule

| Period | Window Opens | Action |
|--------|-------------|--------|
| **Phase 1 — Goal Setting** | May 1 | Goal Creation, Submission & Approval |
| **Q1 Check-in** | July | Progress Update — Planned vs. Actual |
| **Q2 Check-in** | October | Progress Update — Planned vs. Actual |
| **Q3 Check-in** | January | Progress Update — Planned vs. Actual |
| **Q4 / Annual** | March / April | Final Achievement Capture |

---

## 🔌 API Reference

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login` | Login with email/password, returns JWT |
| GET | `/api/auth/me` | Get current user info |

### Goals
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/goals/sheet` | Get current user's goal sheet | Employee |
| GET | `/api/goals/sheet/:empId` | Get specific employee's sheet | Manager/Admin |
| POST | `/api/goals` | Create a new goal | Employee |
| PUT | `/api/goals/:id` | Update a goal | Employee/Manager |
| DELETE | `/api/goals/:id` | Delete a goal | Employee |
| POST | `/api/goals/submit` | Submit sheet for approval | Employee |
| POST | `/api/goals/approve` | Approve a goal sheet | Manager |
| POST | `/api/goals/return` | Return sheet for rework | Manager |
| GET | `/api/goals/team` | Get team goal sheets | Manager/Admin |

### Check-ins
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/checkins/update` | Log quarterly achievement | Employee |
| GET | `/api/checkins/my-updates/:quarter` | Get own quarterly data | Employee |
| GET | `/api/checkins/team/:quarter` | Get team check-in data | Manager/Admin |
| POST | `/api/checkins/comment` | Submit check-in comment | Manager |

### Admin
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/admin/cycles` | List all cycles | Manager/Admin |
| POST | `/api/admin/cycles` | Create a new cycle | Admin |
| PUT | `/api/admin/cycles/:id/activate` | Activate a cycle | Admin |
| POST | `/api/admin/unlock` | Unlock a goal sheet | Admin |
| GET | `/api/admin/audit-logs` | View audit trail | Manager/Admin |
| GET | `/api/admin/users` | List all users | Manager/Admin |
| POST | `/api/admin/shared-goals` | Push shared goal | Manager/Admin |
| GET | `/api/admin/shared-goals` | List shared goals | Manager/Admin |
| GET | `/api/admin/dashboard-stats` | Org-level statistics | Manager/Admin |
| GET | `/api/admin/escalations` | View overdue items | Manager/Admin |

### Reports
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/reports/achievement` | Achievement report data | Manager/Admin |
| GET | `/api/reports/export` | Download Excel report | Manager/Admin |
| GET | `/api/reports/completion` | Completion dashboard data | Manager/Admin |
| GET | `/api/reports/analytics` | Analytics chart data | Manager/Admin |

---

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Frontend | React 19 + Vite | Component-based UI with fast HMR |
| Routing | React Router v7 | Role-based page navigation |
| Charts | Chart.js + react-chartjs-2 | Analytics visualizations |
| Styling | Vanilla CSS | Dark glassmorphism theme, custom design system |
| Backend | Node.js + Express 4 | REST API server |
| Database | SQLite (better-sqlite3) | Zero-config, file-based, portable |
| Auth | JWT (jsonwebtoken + bcryptjs) | Stateless token authentication |
| Export | xlsx (SheetJS) | Excel report generation |
| Dev | Concurrently | Run client + server simultaneously |

---

## 🏗️ Design Decisions

- **SQLite** chosen for zero-config portability — no external DB server needed. Can swap to PostgreSQL for production with minimal route changes.
- **JWT auth** keeps the backend stateless — no session store required.
- **Monorepo structure** (`client/` + `server/`) with a root `package.json` for single-command setup.
- **Dark glassmorphism UI** with CSS variables for theming — premium look without CSS framework overhead.
- **Role-based routing** enforced both client-side (React Router guards) and server-side (middleware).

---

## 📄 License

MIT
