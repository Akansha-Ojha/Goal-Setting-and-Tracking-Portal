import { useState, useEffect } from 'react';
import { api } from '../../utils/api';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  useEffect(() => { api.get('/admin/dashboard-stats').then(setStats).catch(() => {}); }, []);

  if (!stats) return <div className="page-body"><div className="empty-state"><p>Loading...</p></div></div>;

  return (
    <>
      <div className="page-header"><div><div className="page-title">Admin Dashboard</div><div className="page-subtitle">{stats.cycle?.name || 'No Active Cycle'}</div></div></div>
      <div className="page-body animate-in">
        <div className="stats-grid">
          <div className="stat-card blue"><div className="stat-label">Total Employees</div><div className="stat-value">{stats.totalEmployees}</div></div>
          <div className="stat-card green"><div className="stat-label">Goals Approved</div><div className="stat-value">{stats.sheetsApproved}</div></div>
          <div className="stat-card amber"><div className="stat-label">Pending Review</div><div className="stat-value">{stats.sheetsSubmitted}</div></div>
          <div className="stat-card red"><div className="stat-label">Not Submitted</div><div className="stat-value">{stats.sheetsDraft + (stats.totalEmployees - stats.sheetsApproved - stats.sheetsSubmitted - stats.sheetsDraft)}</div></div>
        </div>

        <div className="grid-2 mb-24">
          <div className="card">
            <div className="card-header"><span className="card-title">Check-in Completion</span></div>
            <div className="card-body">
              {stats.checkInStats && Object.entries(stats.checkInStats).map(([q, d]) => (
                <div key={q} style={{display:'flex',alignItems:'center',gap:12,marginBottom:12}}>
                  <span style={{fontWeight:600,width:30}}>{q}</span>
                  <div className="progress-bar" style={{flex:1}}><div className={`progress-fill ${d.completed > 0 ? 'green' : 'red'}`} style={{width:`${d.total > 0 ? (d.completed/d.total*100) : 0}%`}}></div></div>
                  <span style={{fontSize:13,color:'var(--text-secondary)',minWidth:50}}>{d.completed}/{d.total}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="card">
            <div className="card-header"><span className="card-title">Department Breakdown</span></div>
            <div className="card-body">
              {stats.deptStats?.map(d => (
                <div key={d.department} style={{display:'flex',alignItems:'center',gap:12,marginBottom:12}}>
                  <span style={{fontWeight:500,flex:1}}>{d.department}</span>
                  <div className="progress-bar" style={{width:100}}><div className={`progress-fill blue`} style={{width:`${d.employees > 0 ? (d.approved/d.employees*100) : 0}%`}}></div></div>
                  <span style={{fontSize:13,color:'var(--text-secondary)',minWidth:60}}>{d.approved}/{d.employees}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
