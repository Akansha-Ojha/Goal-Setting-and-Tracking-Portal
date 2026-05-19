import { useState, useEffect } from 'react';
import { api } from '../../utils/api';
import { useToast } from '../../context/ToastContext';

const QUARTERS = ['Q1','Q2','Q3','Q4'];

export default function CheckIns() {
  const [quarter, setQuarter] = useState('Q1');
  const [data, setData] = useState(null);
  const [selected, setSelected] = useState(null);
  const [comment, setComment] = useState('');
  const { addToast } = useToast();

  const load = () => api.get(`/checkins/team/${quarter}`).then(setData).catch(() => {});
  useEffect(() => { load(); }, [quarter]);

  const submitComment = async (sheetId) => {
    if (!comment.trim()) return addToast('Comment is required', 'error');
    try { await api.post('/checkins/comment', { goal_sheet_id: sheetId, quarter, comment }); addToast('Check-in completed', 'success'); setSelected(null); setComment(''); load(); }
    catch (e) { addToast(e.message, 'error'); }
  };

  const getColor = (s) => s >= 80 ? 'green' : s >= 50 ? 'amber' : 'red';

  return (
    <>
      <div className="page-header"><div><div className="page-title">Quarterly Check-ins</div><div className="page-subtitle">Review team achievements and provide feedback</div></div></div>
      <div className="page-body animate-in">
        <div className="tabs" style={{maxWidth:400,marginBottom:24}}>
          {QUARTERS.map(q => <button key={q} className={`tab ${quarter === q ? 'active' : ''}`} onClick={() => { setQuarter(q); setSelected(null); }}>{q}</button>)}
        </div>

        {!data?.teamData?.length ? (
          <div className="card"><div className="empty-state"><div className="icon">✅</div><h3>No Team Data</h3></div></div>
        ) : !selected ? (
          <div className="card">
            <div className="card-header"><span className="card-title">Team - {quarter} Check-in Status</span></div>
            <div className="table-container">
              <table><thead><tr><th>Employee</th><th>Score</th><th>Progress</th><th>Check-in</th><th>Action</th></tr></thead>
                <tbody>{data.teamData.filter(e => e.sheet?.status === 'approved').map(e => (
                  <tr key={e.id}>
                    <td><strong>{e.name}</strong><div style={{fontSize:12,color:'var(--text-muted)'}}>{e.department}</div></td>
                    <td><strong>{e.totalWeightedScore}%</strong></td>
                    <td><div className="progress-bar" style={{width:100}}><div className={`progress-fill ${getColor(e.totalWeightedScore)}`} style={{width:`${e.totalWeightedScore}%`}}></div></div></td>
                    <td>{e.checkIn ? <span className="badge badge-approved">Done</span> : <span className="badge badge-draft">Pending</span>}</td>
                    <td><button className="btn btn-primary btn-sm" onClick={() => { setSelected(e); setComment(e.checkIn?.comment || ''); }}>Review</button></td>
                  </tr>
                ))}</tbody></table>
            </div>
          </div>
        ) : (
          <>
            <div style={{display:'flex',gap:12,alignItems:'center',marginBottom:20}}>
              <button className="btn btn-ghost" onClick={() => setSelected(null)}>← Back</button>
              <strong>{selected.name}</strong>
              <span style={{color:'var(--text-muted)'}}>{selected.department}</span>
              <div style={{flex:1}}/>
              <div className="stat-card blue" style={{padding:'8px 16px',margin:0}}><span className="stat-label">Weighted Score</span><span className="stat-value" style={{fontSize:20,marginTop:0,marginLeft:8}}>{selected.totalWeightedScore}%</span></div>
            </div>

            <div className="card mb-24">
              <div className="card-header"><span className="card-title">Planned vs Actual - {quarter}</span></div>
              <div className="table-container">
                <table><thead><tr><th>Goal</th><th>Target</th><th>Actual</th><th>Status</th><th>Score</th><th>Weighted</th></tr></thead>
                  <tbody>{selected.goals.map(g => (
                    <tr key={g.id}>
                      <td><strong>{g.title}</strong><div style={{fontSize:11,color:'var(--text-muted)'}}>{g.thrust_area} • {g.weightage}%</div></td>
                      <td>{g.target_value}</td>
                      <td>{g.update?.actual_value || '-'}</td>
                      <td><span className={`badge badge-${g.update?.status || 'not_started'}`}>{(g.update?.status || 'not_started').replace(/_/g,' ')}</span></td>
                      <td><div style={{display:'flex',alignItems:'center',gap:6}}><div className="progress-bar" style={{width:50}}><div className={`progress-fill ${getColor(g.score)}`} style={{width:`${g.score}%`}}></div></div>{g.score}%</div></td>
                      <td><strong>{g.weightedScore}%</strong></td>
                    </tr>
                  ))}</tbody></table>
              </div>
            </div>

            <div className="card">
              <div className="card-header"><span className="card-title">Check-in Comment</span></div>
              <div className="card-body">
                <textarea className="form-textarea" rows={4} value={comment} onChange={e => setComment(e.target.value)} placeholder="Document the discussion, feedback, and action items..." />
                <div style={{marginTop:12,display:'flex',justifyContent:'flex-end'}}>
                  <button className="btn btn-success" onClick={() => submitComment(selected.sheet.id)}>
                    {selected.checkIn ? 'Update Check-in' : 'Complete Check-in'}
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}
