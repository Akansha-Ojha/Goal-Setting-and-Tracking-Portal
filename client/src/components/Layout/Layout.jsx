import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const navItems = {
  employee: [
    { section: 'Goals', links: [
      { to: '/employee/dashboard', icon: '📊', label: 'Dashboard' },
      { to: '/employee/goals', icon: '🎯', label: 'My Goal Sheet' },
      { to: '/employee/quarterly', icon: '📈', label: 'Quarterly Updates' },
    ]},
  ],
  manager: [
    { section: 'Team', links: [
      { to: '/manager/dashboard', icon: '📊', label: 'Dashboard' },
      { to: '/manager/team-goals', icon: '👥', label: 'Team Goals' },
      { to: '/manager/checkins', icon: '✅', label: 'Check-ins' },
    ]},
  ],
  admin: [
    { section: 'Administration', links: [
      { to: '/admin/dashboard', icon: '📊', label: 'Dashboard' },
      { to: '/admin/cycles', icon: '🔄', label: 'Cycle Management' },
      { to: '/admin/shared-goals', icon: '🔗', label: 'Shared Goals' },
      { to: '/admin/audit', icon: '📋', label: 'Audit Trail' },
      { to: '/admin/reports', icon: '📄', label: 'Reports' },
      { to: '/admin/escalations', icon: '⚠️', label: 'Escalations' },
    ]},
  ],
};

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const items = navItems[user?.role] || [];

  const handleLogout = () => { logout(); navigate('/'); };

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">G</div>
          <span className="sidebar-title">GoalTrack</span>
        </div>
        <nav className="sidebar-nav">
          {items.map(section => (
            <div key={section.section} className="sidebar-section">
              <div className="sidebar-section-title">{section.section}</div>
              {section.links.map(link => (
                <NavLink key={link.to} to={link.to} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                  <span className="icon">{link.icon}</span>
                  {link.label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="user-info">
            <div className="user-avatar">{user?.name?.charAt(0)}</div>
            <div className="user-details">
              <div className="user-name">{user?.name}</div>
              <div className="user-role">{user?.role} • {user?.department}</div>
            </div>
          </div>
          <button id="logout-btn" className="btn btn-ghost btn-sm" style={{ width: '100%', justifyContent: 'center', marginTop: 12 }} onClick={handleLogout}>
            Logout
          </button>
        </div>
      </aside>
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
