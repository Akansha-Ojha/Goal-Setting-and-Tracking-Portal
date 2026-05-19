import { useState, useEffect } from 'react';
import { api } from '../../utils/api';

export default function ManagerDashboard() {
  const [data, setData] = useState(null);
  useEffect(() => { api.get('/goals/team').then(setData).catch(() => {}); }, []);

  if (!data) return <div className="page-body"><div className="empty-state"><p>Loading...</p></div></div>;

  const { teamData, cycle } = data;
  const approved = teamData.filter(e => e.sheet?.status === 'approved').length;
  const submitted = teamData.filter(e => e.sheet?.status === 'submitted').length;
  const pending = teamData.filter(e => !e.sheet || e.sheet.status === 'draft').length;

  return (
    <>
      <div className="page-header"><div><div className="page-title">Manager Dashboard</div><div className="page-subtitle">{cycle?.name}</div></div></div>
      <div className="page-body animate-in">
        <div className="stats-grid">
          <div className="stat-card blue"><div className="stat-label">Team Members</div><div className="stat-value">{teamData.length}</div></div>
          <div className="stat-card amber"><div className="stat-label">Pending Review</div><div className="stat-value">{submitted}</div></div>
          <div className="stat-card green"><div className="stat-label">Approved</div><div className="stat-value">{approved}</div></div>
          <div className="stat-card red"><div className="stat-label">Not Submitted</div><div className="stat-value">{pending}</div></div>
        </div>
        <div className="card">
          <div className="card-header"><span className="card-title">Team Overview</span></div>
          <div className="table-container">
            <table>
              <thead><tr><th>Employee</th><th>Department</th><th>Status</th><th>Goals</th><th>Weightage</th></tr></thead>
              <tbody>
                {teamData.map(e => (
                  <tr key={e.id}>
                    <td><strong>{e.name}</strong><div style={{fontSize:12,color:'var(--text-muted)'}}>{e.email}</div></td>
                    <td>{e.department}</td>
                    <td><span className={`badge badge-${e.sheet?.status || 'draft'}`}>{e.sheet?.status || 'not created'}</span></td>
                    <td>{e.goalCount}</td>
                    <td><strong>{e.totalWeightage}%</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
