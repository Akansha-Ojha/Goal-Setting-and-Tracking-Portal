import { useState, useEffect } from 'react';
import { api } from '../../utils/api';
import { useToast } from '../../context/ToastContext';

const QUARTERS = ['Q1', 'Q2', 'Q3', 'Q4'];

export default function QuarterlyUpdate() {
  const [quarter, setQuarter] = useState('Q1');
  const [data, setData] = useState(null);
  const { addToast } = useToast();

  const load = () => api.get(`/checkins/my-updates/${quarter}`).then(setData).catch(() => {});
  useEffect(() => { load(); }, [quarter]);

  const update = async (goalId, field, value) => {
    const goal = data.goals.find(g => g.id === goalId);
    const actual = field === 'actual_value' ? value : (goal.update?.actual_value || '');
    const status = field === 'status' ? value : (goal.update?.status || 'not_started');
    try {
      await api.post('/checkins/update', { goal_id: goalId, quarter, actual_value: actual, status });
      addToast('Updated', 'success');
      load();
    } catch (e) { addToast(e.message, 'error'); }
  };

  const getScoreColor = (score) => score >= 80 ? 'green' : score >= 50 ? 'amber' : 'red';

  return (
    <>
      <div className="page-header">
        <div><div className="page-title">Quarterly Achievement Update</div><div className="page-subtitle">Log your actual achievements against planned targets</div></div>
      </div>
      <div className="page-body animate-in">
        <div className="tabs" style={{maxWidth:400}}>
          {QUARTERS.map(q => (
            <button key={q} className={`tab ${quarter === q ? 'active' : ''}`} onClick={() => setQuarter(q)}>{q}</button>
          ))}
        </div>

        {!data || !data.goals?.length ? (
          <div className="card"><div className="empty-state"><div className="icon">📈</div><h3>No Approved Goals</h3><p>Your goal sheet must be approved before you can log achievements</p></div></div>
        ) : (
          <>
            <div className="stats-grid" style={{gridTemplateColumns:'repeat(2,1fr)'}}>
              <div className="stat-card blue"><div className="stat-label">Weighted Score ({quarter})</div><div className="stat-value">{data.totalWeightedScore}%</div></div>
              <div className="stat-card green"><div className="stat-label">Goals Updated</div><div className="stat-value">{data.goals.filter(g => g.update?.actual_value).length}/{data.goals.length}</div></div>
            </div>

            <div className="card">
              <div className="table-container">
                <table>
                  <thead><tr><th>Goal</th><th>Target</th><th>Actual</th><th>Status</th><th>Score</th><th>Weighted</th></tr></thead>
                  <tbody>
                    {data.goals.map(g => (
                      <tr key={g.id}>
                        <td><strong>{g.title}</strong><div style={{fontSize:11,color:'var(--text-muted)'}}>{g.uom_type.replace(/_/g,' ')} • {g.weightage}%</div></td>
                        <td>{g.target_value}</td>
                        <td>
                          <input className="form-input" type={g.uom_type === 'timeline' ? 'date' : 'number'}
                            style={{width:120, padding:'6px 10px', fontSize:13}}
                            value={g.update?.actual_value || ''}
                            onChange={e => update(g.id, 'actual_value', e.target.value)}
                          />
                        </td>
                        <td>
                          <select className="form-select" style={{width:130, padding:'6px 10px', fontSize:13}}
                            value={g.update?.status || 'not_started'}
                            onChange={e => update(g.id, 'status', e.target.value)}>
                            <option value="not_started">Not Started</option>
                            <option value="on_track">On Track</option>
                            <option value="completed">Completed</option>
                          </select>
                        </td>
                        <td>
                          <div style={{display:'flex',alignItems:'center',gap:8}}>
                            <div className="progress-bar" style={{width:60}}><div className={`progress-fill ${getScoreColor(g.score)}`} style={{width:`${g.score}%`}}></div></div>
                            <span style={{fontSize:13,fontWeight:600}}>{g.score}%</span>
                          </div>
                        </td>
                        <td><strong>{g.weightedScore}%</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}
