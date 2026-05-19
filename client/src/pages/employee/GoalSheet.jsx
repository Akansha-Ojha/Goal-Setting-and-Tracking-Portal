import { useState, useEffect } from 'react';
import { api } from '../../utils/api';
import { useToast } from '../../context/ToastContext';

const THRUST_AREAS = ['Revenue Growth', 'Operational Excellence', 'Customer Satisfaction', 'Innovation', 'Safety', 'People Development', 'Cost Optimization', 'Quality'];
const UOM_TYPES = [
  { value: 'numeric_min', label: 'Numeric (Higher is Better)' },
  { value: 'numeric_max', label: 'Numeric (Lower is Better)' },
  { value: 'percentage_min', label: '% (Higher is Better)' },
  { value: 'percentage_max', label: '% (Lower is Better)' },
  { value: 'timeline', label: 'Timeline (Date-based)' },
  { value: 'zero', label: 'Zero-based (0 = Success)' },
];

export default function GoalSheet() {
  const [data, setData] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [editGoal, setEditGoal] = useState(null);
  const [form, setForm] = useState({ thrust_area: '', title: '', description: '', uom_type: 'numeric_min', target_value: '', weightage: 10 });
  const { addToast } = useToast();

  const load = () => api.get('/goals/sheet').then(setData).catch(() => {});
  useEffect(() => { load(); }, []);

  if (!data) return <div className="page-body"><div className="empty-state"><p>Loading...</p></div></div>;

  const { sheet, goals } = data;
  const totalWeightage = goals.reduce((s, g) => s + g.weightage, 0);
  const isEditable = !sheet.locked && (sheet.status === 'draft' || sheet.status === 'returned');

  const openAdd = () => {
    if (goals.length >= 8) return addToast('Maximum 8 goals allowed', 'error');
    setEditGoal(null);
    setForm({ thrust_area: THRUST_AREAS[0], title: '', description: '', uom_type: 'numeric_min', target_value: '', weightage: 10 });
    setShowModal(true);
  };

  const openEdit = (g) => {
    if (g.is_readonly) return addToast('Shared goal: only weightage can be edited', 'info');
    setEditGoal(g);
    setForm({ thrust_area: g.thrust_area, title: g.title, description: g.description || '', uom_type: g.uom_type, target_value: g.target_value, weightage: g.weightage });
    setShowModal(true);
  };

  const save = async () => {
    if (!form.title || !form.target_value) return addToast('Title and Target are required', 'error');
    if (form.weightage < 10) return addToast('Minimum weightage is 10%', 'error');
    try {
      if (editGoal) {
        await api.put(`/goals/${editGoal.id}`, form);
        addToast('Goal updated', 'success');
      } else {
        await api.post('/goals', { ...form, goal_sheet_id: sheet.id });
        addToast('Goal added', 'success');
      }
      setShowModal(false);
      load();
    } catch (e) { addToast(e.message, 'error'); }
  };

  const remove = async (id) => {
    if (!confirm('Delete this goal?')) return;
    try { await api.delete(`/goals/${id}`); addToast('Goal deleted', 'success'); load(); }
    catch (e) { addToast(e.message, 'error'); }
  };

  const submit = async () => {
    if (totalWeightage !== 100) return addToast(`Total weightage is ${totalWeightage}%. Must equal 100%`, 'error');
    try { await api.post('/goals/submit', { goal_sheet_id: sheet.id }); addToast('Goal sheet submitted for approval!', 'success'); load(); }
    catch (e) { addToast(e.message, 'error'); }
  };

  const wPct = Math.min(totalWeightage, 100);
  const wColor = totalWeightage === 100 ? 'var(--success)' : totalWeightage > 100 ? 'var(--danger)' : 'var(--accent)';

  return (
    <>
      <div className="page-header">
        <div><div className="page-title">My Goal Sheet</div><div className="page-subtitle">{sheet.status === 'returned' && sheet.return_comment ? `⚠️ Returned: ${sheet.return_comment}` : `Status: ${sheet.status}`}</div></div>
        <div style={{display:'flex',gap:8}}>
          {isEditable && <button id="add-goal-btn" className="btn btn-primary" onClick={openAdd}>+ Add Goal</button>}
          {isEditable && totalWeightage === 100 && goals.length > 0 && <button id="submit-sheet-btn" className="btn btn-success" onClick={submit}>Submit for Approval</button>}
        </div>
      </div>
      <div className="page-body animate-in">
        <div className="weightage-bar">
          <span style={{fontSize:13,color:'var(--text-secondary)',minWidth:80}}>Weightage</span>
          <div className="weightage-track"><div className="weightage-fill" style={{width:`${wPct}%`, background:wColor}}></div></div>
          <span className={`weightage-label ${totalWeightage === 100 ? 'valid' : 'invalid'}`}>{totalWeightage}%</span>
          <span style={{fontSize:12,color:'var(--text-muted)'}}>Goals: {goals.length}/8</span>
        </div>

        {goals.length > 0 ? (
          <div className="card">
            <div className="table-container">
              <table>
                <thead><tr><th>Goal</th><th>Thrust Area</th><th>UoM</th><th>Target</th><th>Weight</th><th>Type</th>{isEditable && <th>Actions</th>}</tr></thead>
                <tbody>
                  {goals.map(g => (
                    <tr key={g.id}>
                      <td><strong>{g.title}</strong>{g.description && <div style={{fontSize:12,color:'var(--text-muted)',marginTop:2}}>{g.description.substring(0,60)}</div>}</td>
                      <td>{g.thrust_area}</td>
                      <td><span className="badge badge-draft">{g.uom_type.replace(/_/g,' ')}</span></td>
                      <td>{g.target_value}</td>
                      <td><strong>{g.weightage}%</strong></td>
                      <td>{g.is_shared ? <span className="badge badge-submitted">Shared</span> : <span className="badge badge-draft">Personal</span>}</td>
                      {isEditable && (
                        <td>
                          <div style={{display:'flex',gap:6}}>
                            <button className="btn btn-ghost btn-sm" onClick={() => openEdit(g)}>✏️</button>
                            {!g.is_readonly && <button className="btn btn-ghost btn-sm" onClick={() => remove(g.id)}>🗑️</button>}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="card"><div className="empty-state"><div className="icon">🎯</div><h3>Start Building Your Goal Sheet</h3><p>Click "Add Goal" to create your first goal</p></div></div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">{editGoal ? 'Edit Goal' : 'Add New Goal'}</span>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Thrust Area</label>
                <select className="form-select" value={form.thrust_area} onChange={e => setForm({...form, thrust_area: e.target.value})} disabled={editGoal?.is_readonly}>
                  {THRUST_AREAS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Goal Title</label>
                <input className="form-input" placeholder="e.g., Increase Q1 Revenue" value={form.title} onChange={e => setForm({...form, title: e.target.value})} disabled={editGoal?.is_readonly} />
              </div>
              <div className="form-group">
                <label className="form-label">Description (optional)</label>
                <textarea className="form-textarea" placeholder="Describe the goal..." value={form.description} onChange={e => setForm({...form, description: e.target.value})} disabled={editGoal?.is_readonly} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Unit of Measurement</label>
                  <select className="form-select" value={form.uom_type} onChange={e => setForm({...form, uom_type: e.target.value})} disabled={editGoal?.is_readonly}>
                    {UOM_TYPES.map(u => <option key={u.value} value={u.value}>{u.label}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Target</label>
                  <input className="form-input" type={form.uom_type === 'timeline' ? 'date' : 'number'} placeholder="e.g., 500000" value={form.target_value} onChange={e => setForm({...form, target_value: e.target.value})} disabled={editGoal?.is_readonly} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Weightage (%)</label>
                <input className="form-input" type="number" min="10" max="100" step="5" value={form.weightage} onChange={e => setForm({...form, weightage: parseInt(e.target.value) || 0})} />
                <div style={{fontSize:12,color:'var(--text-muted)',marginTop:4}}>Min: 10% | Available: {100 - totalWeightage + (editGoal?.weightage || 0)}%</div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={save}>{editGoal ? 'Update' : 'Add Goal'}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
