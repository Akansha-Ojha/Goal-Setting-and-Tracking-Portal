import { useState, useEffect } from 'react';
import { api } from '../../utils/api';

export default function EmployeeDashboard() {
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get('/goals/sheet').then(setData).catch(() => {});
  }, []);

  if (!data) return <div className="page-body"><div className="empty-state"><p>Loading...</p></div></div>;

  const { sheet, goals, cycle } = data;
  const totalWeightage = goals.reduce((s, g) => s + g.weightage, 0);

  return (
    <>
      <div className="page-header">
        <div><div className="page-title">My Dashboard</div><div className="page-subtitle">{cycle?.name || 'No Active Cycle'}</div></div>
        <span className={`badge badge-${sheet?.status}`}>{sheet?.status?.replace('_', ' ')}</span>
      </div>
      <div className="page-body animate-in">
        <div className="stats-grid">
          <div className="stat-card blue"><div className="stat-label">Goals Created</div><div className="stat-value">{goals.length}</div><div className="stat-sub">Maximum 8 allowed</div></div>
          <div className="stat-card green"><div className="stat-label">Total Weightage</div><div className="stat-value">{totalWeightage}%</div><div className="stat-sub">{totalWeightage === 100 ? '✓ Valid' : `Need ${100 - totalWeightage}% more`}</div></div>
          <div className="stat-card amber"><div className="stat-label">Sheet Status</div><div className="stat-value" style={{fontSize:20, textTransform:'capitalize'}}>{sheet?.status}</div><div className="stat-sub">{sheet?.locked ? '🔒 Locked' : '🔓 Editable'}</div></div>
          <div className="stat-card purple"><div className="stat-label">Cycle Period</div><div className="stat-value" style={{fontSize:16}}>{cycle?.goal_setting_start}</div><div className="stat-sub">to {cycle?.q4_end}</div></div>
        </div>

        {goals.length > 0 && (
          <div className="card">
            <div className="card-header"><span className="card-title">My Goals Overview</span></div>
            <div className="table-container">
              <table>
                <thead><tr><th>Goal</th><th>Thrust Area</th><th>UoM</th><th>Target</th><th>Weight</th><th>Type</th></tr></thead>
                <tbody>
                  {goals.map(g => (
                    <tr key={g.id}>
                      <td><strong>{g.title}</strong>{g.description && <div style={{fontSize:12,color:'var(--text-muted)',marginTop:2}}>{g.description}</div>}</td>
                      <td>{g.thrust_area}</td>
                      <td><span className="badge badge-draft">{g.uom_type.replace('_', ' ')}</span></td>
                      <td>{g.target_value}</td>
                      <td><strong>{g.weightage}%</strong></td>
                      <td>{g.is_shared ? <span className="badge badge-submitted">Shared</span> : <span className="badge badge-draft">Personal</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {goals.length === 0 && (
          <div className="card"><div className="empty-state"><div className="icon">🎯</div><h3>No Goals Yet</h3><p>Go to "My Goal Sheet" to start creating your goals</p></div></div>
        )}
      </div>
    </>
  );
}
