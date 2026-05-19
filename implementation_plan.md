# Goal Setting & Tracking Portal — Implementation Plan

## Overview

Build a full-featured, web-based Goal Setting & Tracking Portal supporting three roles (Employee, Manager, Admin/HR) with goal lifecycle management, quarterly check-ins, shared goals, audit trails, and reporting dashboards.

---

## Technology Stack

| Layer | Choice | Rationale |
|-------|--------|-----------|
| **Frontend** | React (Vite) | Fast dev experience, component-based, rich ecosystem |
| **Styling** | Vanilla CSS with CSS variables | Premium dark-mode design, full control, no framework overhead |
| **Backend** | Node.js + Express | Lightweight, fast, same language as frontend |
| **Database** | SQLite (via `better-sqlite3`) | Zero-config, file-based, portable — perfect for demo/hackathon |
| **Auth** | JWT-based with role switching | Simple, supports 3-role demo with pre-seeded credentials |
| **Export** | `xlsx` npm package | CSV/Excel export for reports |
| **Hosting** | Local dev server (Vite + Express) | Easy demo, can be deployed to any cloud later |

> [!NOTE]
> SQLite keeps things simple and cost-effective (no external DB server). For production, this can be swapped to PostgreSQL with minimal changes.

---

## Architecture

```mermaid
graph TB
    subgraph Frontend ["Frontend (React + Vite, port 5173)"]
        A[Login Page] --> B[Employee Dashboard]
        A --> C[Manager Dashboard]
        A --> D[Admin Dashboard]
        B --> B1[Goal Sheet Creator]
        B --> B2[Quarterly Update Form]
        C --> C1[Team Goals Review]
        C --> C2[Check-in Module]
        D --> D1[Cycle Management]
        D --> D2[Audit Logs]
        D --> D3[Reports & Export]
    end

    subgraph Backend ["Backend (Express API, port 3001)"]
        E[Auth Middleware] --> F[Goal Routes]
        E --> G[Check-in Routes]
        E --> H[Admin Routes]
        E --> I[Report Routes]
    end

    subgraph DB ["SQLite Database"]
        J[(users)]
        K[(goals)]
        L[(goal_sheets)]
        M[(check_ins)]
        N[(audit_logs)]
        O[(shared_goals)]
        P[(cycles)]
    end

    Frontend -->|REST API| Backend
    Backend --> DB
```

### Project Structure (GitHub-Ready)

```
atomberg/
├── README.md                    # Badges, screenshots, setup guide, demo credentials
├── .gitignore                   # node_modules, .env, *.db excluded
├── .env.example                 # Required env vars (JWT_SECRET, PORT, etc.)
├── package.json                 # Root workspace — runs both client & server
├── docs/
│   ├── architecture-diagram.png # Submission deliverable (architecture overview)
│   └── api-reference.md         # REST API endpoint documentation
├── client/                      # React frontend (Vite)
│   ├── package.json
│   ├── vite.config.js
│   ├── index.html
│   └── src/
│       ├── components/          # Reusable UI components
│       │   ├── Layout/          # Sidebar, Header, PageWrapper
│       │   ├── GoalSheet/       # GoalForm, GoalCard, GoalTable
│       │   ├── CheckIn/         # QuarterlyForm, ProgressBar
│       │   ├── Dashboard/       # StatsCards, Charts, Heatmaps
│       │   └── Common/          # Button, Modal, Toast, Badge
│       ├── pages/
│       │   ├── Login.jsx
│       │   ├── employee/        # GoalSheet, QuarterlyUpdate
│       │   ├── manager/         # TeamGoals, CheckIn, Review
│       │   └── admin/           # CycleConfig, AuditLog, Reports
│       ├── context/             # AuthContext, ThemeContext
│       ├── hooks/               # useAuth, useGoals, useCheckIn
│       ├── utils/               # api.js, validators.js, scoring.js
│       ├── App.jsx
│       ├── index.css            # Design system & global styles
│       └── main.jsx
└── server/                      # Express backend
    ├── package.json
    ├── db/
    │   ├── schema.sql           # Table definitions
    │   └── seed.sql             # Demo data (users, goals, etc.)
    ├── middleware/
    │   └── auth.js              # JWT verification + role guard
    ├── routes/
    │   ├── auth.js              # Login, token refresh
    │   ├── goals.js             # CRUD, submit, approve, reject
    │   ├── checkins.js          # Quarterly updates, manager comments
    │   ├── admin.js             # Cycles, unlock, shared goals
    │   └── reports.js           # Export, dashboards, audit
    ├── utils/
    │   ├── scoring.js           # Progress score computation
    │   └── audit.js             # Audit trail logger
    └── index.js                 # Express app entry
```

---

## Database Schema

### Core Tables

**users**
| Column | Type | Notes |
|--------|------|-------|
| id | INTEGER PK | Auto-increment |
| name | TEXT | Full name |
| email | TEXT UNIQUE | Login identifier |
| password_hash | TEXT | bcrypt hashed |
| role | TEXT | `employee`, `manager`, `admin` |
| department | TEXT | e.g., "Engineering", "Sales" |
| manager_id | INTEGER FK | References users.id (NULL for top-level) |

**cycles**
| Column | Type | Notes |
|--------|------|-------|
| id | INTEGER PK | |
| name | TEXT | e.g., "FY 2026-27" |
| goal_setting_start | DATE | May 1 |
| q1_start / q1_end | DATE | July window |
| q2_start / q2_end | DATE | October window |
| q3_start / q3_end | DATE | January window |
| q4_start / q4_end | DATE | March/April window |
| is_active | BOOLEAN | Only one active cycle |

**goal_sheets**
| Column | Type | Notes |
|--------|------|-------|
| id | INTEGER PK | |
| employee_id | INTEGER FK | |
| cycle_id | INTEGER FK | |
| status | TEXT | `draft`, `submitted`, `approved`, `returned` |
| submitted_at | DATETIME | |
| approved_at | DATETIME | |
| locked | BOOLEAN | True after approval |

**goals**
| Column | Type | Notes |
|--------|------|-------|
| id | INTEGER PK | |
| goal_sheet_id | INTEGER FK | |
| thrust_area | TEXT | Category/department KRA |
| title | TEXT | Goal name |
| description | TEXT | Detailed description |
| uom_type | TEXT | `numeric_min`, `numeric_max`, `percentage_min`, `percentage_max`, `timeline`, `zero` |
| target_value | TEXT | Numeric target or deadline date |
| weightage | INTEGER | 10–100, all goals must sum to 100 |
| is_shared | BOOLEAN | |
| shared_goal_id | INTEGER FK | Links to parent shared goal |
| is_readonly | BOOLEAN | True for shared goal recipients (title/target locked) |
| created_at | DATETIME | |

**quarterly_updates**
| Column | Type | Notes |
|--------|------|-------|
| id | INTEGER PK | |
| goal_id | INTEGER FK | |
| quarter | TEXT | `Q1`, `Q2`, `Q3`, `Q4` |
| actual_value | TEXT | Achievement value |
| status | TEXT | `not_started`, `on_track`, `completed` |
| updated_at | DATETIME | |

**check_ins**
| Column | Type | Notes |
|--------|------|-------|
| id | INTEGER PK | |
| goal_sheet_id | INTEGER FK | |
| manager_id | INTEGER FK | |
| quarter | TEXT | |
| comment | TEXT | Structured manager feedback |
| completed_at | DATETIME | |

**audit_logs**
| Column | Type | Notes |
|--------|------|-------|
| id | INTEGER PK | |
| entity_type | TEXT | `goal`, `goal_sheet`, `check_in` |
| entity_id | INTEGER | |
| action | TEXT | `created`, `edited`, `approved`, `unlocked` |
| changed_by | INTEGER FK | user id |
| old_value | TEXT | JSON snapshot |
| new_value | TEXT | JSON snapshot |
| timestamp | DATETIME | |

---

## Feature Breakdown

### Phase 1 — Goal Creation & Approval

#### 1.1 Employee: Goal Sheet Creator
- Multi-step form: select thrust area → enter title/description → pick UoM → set target → assign weightage
- **Live validation bar** showing total weightage (must = 100%), goal count (max 8), min weightage (10%)
- Save as draft / Submit for approval
- View locked goals after approval (read-only)

#### 1.2 Manager: Goal Review & Approval
- Team dashboard listing all submitted goal sheets with status badges
- Click into any employee's sheet → view all goals in an editable table
- **Inline editing**: modify targets, weightage directly in the table
- Actions: **Approve** (locks the sheet) or **Return for Rework** (with comment)
- Validation re-checked on manager edits

#### 1.3 Shared Goals
- Admin/Manager can create a shared goal (departmental KPI)
- Push to multiple employees → auto-creates linked goals on their sheets
- Recipients see title & target as **read-only**, can only adjust weightage
- When primary owner updates achievement → syncs to all linked sheets

### Phase 2 — Achievement Tracking & Check-ins

#### 2.1 Employee: Quarterly Update
- Only available during active quarterly window (enforced by cycle dates)
- For each goal: enter actual achievement value + select status
- Progress score auto-computed per UoM type:
  - **Min (Numeric/%)**: `Achievement ÷ Target` (capped at 100%)
  - **Max (Numeric/%)**: `Target ÷ Achievement` (capped at 100%)
  - **Timeline**: Completion date vs. deadline comparison
  - **Zero**: If actual = 0 → 100%, else 0%

#### 2.2 Manager: Check-in Module
- View each team member's Planned vs. Actual in a comparison table
- Visual progress bars with color coding (red/amber/green)
- Add structured check-in comment per employee per quarter
- Mark check-in as complete

#### 2.3 Check-in Schedule Enforcement
| Period | Window Opens | Action |
|--------|-------------|--------|
| Goal Setting | May 1 | Goal Creation & Approval |
| Q1 | July | Progress Update |
| Q2 | October | Progress Update |
| Q3 | January | Progress Update |
| Q4 / Annual | March/April | Final Achievement Capture |

### Admin Features

#### 3.1 Cycle Management
- Create/edit performance cycles with configurable dates
- Activate/deactivate cycles

#### 3.2 Goal Unlock
- Override locked goals for exception handling
- All unlocks logged in audit trail

#### 3.3 Audit Log Viewer
- Filterable table: by user, date range, action type, entity
- Shows who changed what and when, with before/after values

#### 3.4 Reports & Dashboards
- **Achievement Report**: Exportable table (CSV/Excel) — all employees, planned vs. actual
- **Completion Dashboard**: Real-time cards showing check-in completion rates
- **Org Overview**: Department-level goal completion heatmap

---

## Bonus Features (Will Implement)

### Analytics Module
- QoQ goal achievement trend charts (line/bar charts using Chart.js)
- Completion rate heatmap across departments
- Goal distribution breakdown by thrust area, UoM type, status
- Manager effectiveness dashboard — check-in completion comparison

### Escalation Module
- Configurable rules: N days for goal submission, approval, check-in
- Auto-status indicators (overdue badges on dashboards)
- Escalation log visible to Admin

> [!IMPORTANT]
> **Not implementing** Microsoft Entra ID or Teams integration — these require Azure tenant access and external service dependencies that aren't suitable for a standalone demo. The role-switching login approach provides equivalent demo capability.

---

## UI/UX Design

### Design System
- **Theme**: Dark mode with glassmorphism panels, gradient accents
- **Colors**: Deep navy (#0a0e27) base, electric blue (#3b82f6) primary, emerald (#10b981) success, amber (#f59e0b) warning, rose (#ef4444) danger
- **Typography**: Inter (Google Fonts) — clean, modern, professional
- **Animations**: Smooth page transitions, hover effects, progress bar animations, toast notifications
- **Layout**: Collapsible sidebar + top header + main content area

### Key UI Components
- **StatsCards**: Animated counters with gradient borders
- **GoalTable**: Sortable, editable inline cells with validation highlights
- **ProgressRing**: Circular SVG progress indicator per goal
- **StatusBadge**: Color-coded pills (Draft, Submitted, Approved, Returned)
- **WeightageBar**: Live bar showing total weightage allocation
- **Heatmap**: CSS grid-based completion visualization
- **Toast**: Slide-in notifications for success/error/info

---

## Demo Credentials (Pre-seeded)

| Role | Email | Password |
|------|-------|----------|
| Employee | employee@atomberg.com | employee123 |
| Manager | manager@atomberg.com | manager123 |
| Admin/HR | admin@atomberg.com | admin123 |

Additional seeded data: 2 departments, 6 employees, 2 managers, sample goals in various states, and a pre-configured FY cycle.

---

## User Review Required

> [!IMPORTANT]
> **Technology choice**: I'm proposing React + Vite (frontend) + Express + SQLite (backend). This is lightweight, zero-cost, and demo-friendly. If you prefer Next.js, PostgreSQL, or a different stack, let me know.

> [!IMPORTANT]
> **Bonus features scope**: Planning to implement the **Analytics Module** and **Escalation Module** (rule-based alerts). Skipping Azure AD and Teams integration since they need external tenant access. Is this acceptable?

> [!IMPORTANT]
> **Hosting**: The plan is to run locally with `npm run dev`. If you need cloud deployment (Vercel, Railway, etc.), please specify.

## Open Questions

1. **Thrust Areas**: Should these be predefined by Admin (e.g., "Revenue Growth", "Operational Excellence", "Customer Satisfaction") or free-text entry by employees?
2. **Quarterly windows**: The spec says windows "open" but doesn't specify close dates. Should I set reasonable defaults (e.g., each window open for 2 weeks)?
3. **Shared goals sync**: When the primary owner updates achievement, should it auto-overwrite all linked goals or notify recipients to confirm?

---

## Verification Plan

### Automated Tests
- API endpoint tests for all CRUD operations using sample requests
- Validation rule tests: weightage = 100%, max 8 goals, min 10% per goal
- Scoring formula tests for each UoM type
- Role-based access control tests

### Browser Testing
- Complete user journey for each role:
  - **Employee**: Login → Create goals → Submit → Update quarterly actuals
  - **Manager**: Login → Review goals → Approve/Return → Conduct check-in
  - **Admin**: Login → Configure cycle → View audit logs → Export reports
- Validate all validation rules trigger correctly in the UI
- Test shared goal flow end-to-end
- Verify export downloads correctly formatted Excel/CSV

### Manual Verification
- Visual review of all pages for premium design quality
- Responsive layout check
- Edge case testing (empty states, boundary values)
