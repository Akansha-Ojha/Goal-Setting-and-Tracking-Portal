import { useState, useEffect } from 'react';
import { api } from '../../utils/api';
import { useToast } from '../../context/ToastContext';

const UOM_LABELS = { numeric_min:'Numeric ↑', numeric_max:'Numeric ↓', percentage_min:'% ↑', percentage_max:'% ↓', timeline:'Timeline', zero:'Zero' };

export default function TeamGoals() {
  const [team, setTeam] = useState([]);
  const [selected, setSelected] = useState(null);
  const [goals, setGoals] = useState([]);
  const [sheet, setSheet] = useState(null);
  const [employee, setEmployee] = useState(null);
  const [returnComment, setReturnComment] = useState('');
  const [showReturn, setShowReturn] = useState(false);
  const { addToast } = useToast();

  useEffect(() => { api.get('/goals/team').then(d => setTeam(d.teamData)).catch(() => {}); }, []);

  const selectEmployee = async (empId) => {
    try {
      const d = await api.get(`/goals/sheet/${empId}`);
      setSelected(empId);
      setGoals(d.goals);
      setSheet(d.sheet);
      setEmployee(d.employee);
    } catch (e) { addToast(e.message, 'error'); }
  };

  const editGoal = async (goalId, field, value) => {
    const goal = goals.find(g => g.id === goalId);
    try {
      await api.put(`/goals/${goalId}`, { ...goal, [field]: field === 'weightage' ? parseInt(value) : value });
      addToast('Goal updated', 'success');
      selectEmployee(selected);
    } catch (e) { addToast(e.message, 'error'); }
  };

  const approve = async () => {
    const totalW = goals.reduce((s,g) => s + g.weightage, 0);
    if (totalW !== 100) return addToast(`Weightage is ${totalW}%, must be 100%`, 'error');
    try { await api.post('/goals/approve', { goal_sheet_id: sheet.id }); addToast('Goal sheet approved!', 'success'); selectEmployee(selected); api.get('/goals/team').then(d => setTeam(d.teamData)); }
    catch (e) { addToast(e.message, 'error'); }
  };

  const returnSheet = async () => {
    try { await api.post('/goals/return', { goal_sheet_id: sheet.id, comment: returnComment }); addToast('Sheet returned for rework', 'success'); setShowReturn(false); selectEmployee(selected); api.get('/goals/team').then(d => setTeam(d.teamData)); }
    catch (e) { addToast(e.message, 'error'); }
  };

  const submitted = team.filter(e => e.sheet?.status === 'submitted');

  return (
    <>
      <div className="page-header"><div><div className="page-title">Team Goals Review</div><div className="page-subtitle">Review and approve submitted goal sheets</div></div></div>
      <div className="page-body animate-in">
        {!selected ? (
          <>
            {submitted.length > 0 && (
              <div className="card mb-24">
                <div className="card-header"><span className="card-title">⏳ Pending Approval ({submitted.length})</span></div>
                <div className="table-container">
                  <table><thead><tr><th>Employee</th><th>Department</th><th>Goals</th><th>Weightage</th><th>Submitted</th><th>Action</th></tr></thead>
                    <tbody>{submitted.map(e => (
                      <tr key={e.id}><td><strong>{e.name}</strong></td><td>{e.department}</td><td>{e.goalCount}</td><td>{e.totalWeightage}%</td><td>{e.sheet?.submitted_at?.split('T')[0]}</td>
                        <td><button className="btn btn-primary btn-sm" onClick={() => selectEmployee(e.id)}>Review</button></td></tr>
                    ))}</tbody></table>
                </div>
              </div>
            )}
            <div className="card">
              <div className="card-header"><span className="card-title">All Team Members</span></div>
              <div className="table-container">
                <table><thead><tr><th>Employee</th><th>Status</th><th>Goals</th><th>Action</th></tr></thead>
                  <tbody>{team.map(e => (
                    <tr key={e.id}><td><strong>{e.name}</strong><div style={{fontSize:12,color:'var(--text-muted)'}}>{e.email}</div></td>
                      <td><span className={`badge badge-${e.sheet?.status || 'draft'}`}>{e.sheet?.status || 'No sheet'}</span></td>
                      <td>{e.goalCount}</td>
                      <td>{e.sheet && <button className="btn btn-ghost btn-sm" onClick={() => selectEmployee(e.id)}>View</button>}</td></tr>
                  ))}</tbody></table>
              </div>
            </div>
          </>
        ) : (
          <>
            <div style={{display:'flex',gap:12,alignItems:'center',marginBottom:20}}>
              <button className="btn btn-ghost" onClick={() => setSelected(null)}>← Back</button>
              <div><strong>{employee?.name}</strong><span style={{color:'var(--text-muted)',marginLeft:8}}>{employee?.department}</span></div>
              <span className={`badge badge-${sheet?.status}`}>{sheet?.status}</span>
              <div style={{flex:1}}/>
              {sheet?.status === 'submitted' && <>
                <button className="btn btn-success" onClick={approve}>✓ Approve</button>
                <button className="btn btn-danger" onClick={() => setShowReturn(true)}>↩ Return</button>
              </>}
            </div>
            <div className="card">
              <div className="table-container">
                <table><thead><tr><th>Goal</th><th>Thrust Area</th><th>UoM</th><th>Target</th><th>Weightage</th></tr></thead>
                  <tbody>{goals.map(g => (
                    <tr key={g.id}>
                      <td>{sheet?.status === 'submitted' ? <input className="form-input" style={{padding:'6px 10px',fontSize:13}} value={g.title} onChange={e => editGoal(g.id,'title',e.target.value)} /> : <strong>{g.title}</strong>}</td>
                      <td>{g.thrust_area}</td>
                      <td>{UOM_LABELS[g.uom_type]}</td>
                      <td>{sheet?.status === 'submitted' ? <input className="form-input" style={{width:100,padding:'6px 10px',fontSize:13}} value={g.target_value} onChange={e => editGoal(g.id,'target_value',e.target.value)} /> : g.target_value}</td>
                      <td>{sheet?.status === 'submitted' ? <input className="form-input" type="number" style={{width:70,padding:'6px 10px',fontSize:13}} value={g.weightage} onChange={e => editGoal(g.id,'weightage',e.target.value)} /> : <strong>{g.weightage}%</strong>}</td>
                    </tr>
                  ))}</tbody></table>
              </div>
              <div style={{padding:16,borderTop:'1px solid var(--border)',display:'flex',justifyContent:'flex-end'}}>
                <strong>Total Weightage: {goals.reduce((s,g) => s+g.weightage, 0)}%</strong>
              </div>
            </div>
          </>
        )}

        {showReturn && (
          <div className="modal-overlay" onClick={() => setShowReturn(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header"><span className="modal-title">Return for Rework</span><button className="modal-close" onClick={() => setShowReturn(false)}>×</button></div>
              <div className="modal-body">
                <div className="form-group"><label className="form-label">Comment (reason for return)</label>
                  <textarea className="form-textarea" value={returnComment} onChange={e => setReturnComment(e.target.value)} placeholder="Explain what needs to be revised..." /></div>
              </div>
              <div className="modal-footer"><button className="btn btn-ghost" onClick={() => setShowReturn(false)}>Cancel</button><button className="btn btn-danger" onClick={returnSheet}>Return Sheet</button></div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
