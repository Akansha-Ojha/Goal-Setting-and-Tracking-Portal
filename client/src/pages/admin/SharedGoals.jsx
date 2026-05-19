import { useState, useEffect } from 'react';
import { api } from '../../utils/api';
import { useToast } from '../../context/ToastContext';

export default function SharedGoals() {
  const [goals, setGoals] = useState([]);
  const [users, setUsers] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', thrust_area: 'Revenue Growth', uom_type: 'numeric_min', target_value: '', department: '', employee_ids: [] });
  const { addToast } = useToast();

  useEffect(() => { api.get('/admin/shared-goals').then(setGoals).catch(() => {}); api.get('/admin/users').then(setUsers).catch(() => {}); }, []);

  const employees = users.filter(u => u.role === 'employee');
  const departments = [...new Set(employees.map(e => e.department))];
  const filteredEmps = form.department ? employees.filter(e => e.department === form.department) : employees;

  const toggleEmp = (id) => {
    setForm(f => ({ ...f, employee_ids: f.employee_ids.includes(id) ? f.employee_ids.filter(x => x !== id) : [...f.employee_ids, id] }));
  };

  const create = async () => {
    if (!form.title || !form.target_value || !form.employee_ids.length) return addToast('Fill all fields and select employees', 'error');
    try { await api.post('/admin/shared-goals', form); addToast('Shared goal pushed!', 'success'); setShowModal(false); api.get('/admin/shared-goals').then(setGoals); }
    catch (e) { addToast(e.message, 'error'); }
  };

  return (
    <>
      <div className="page-header"><div><div className="page-title">Shared Goals</div><div className="page-subtitle">Push departmental KPIs to employees</div></div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Push Shared Goal</button></div>
      <div className="page-body animate-in">
        {goals.length > 0 ? (
          <div className="card"><div className="table-container">
            <table><thead><tr><th>Goal</th><th>Thrust Area</th><th>UoM</th><th>Target</th><th>Department</th><th>Created By</th></tr></thead>
              <tbody>{goals.map(g => (<tr key={g.id}><td><strong>{g.title}</strong><div style={{fontSize:12,color:'var(--text-muted)'}}>{g.description}</div></td><td>{g.thrust_area}</td><td>{g.uom_type}</td><td>{g.target_value}</td><td>{g.department}</td><td>{g.created_by_name}</td></tr>))}</tbody>
            </table>
          </div></div>
        ) : <div className="card"><div className="empty-state"><div className="icon">🔗</div><h3>No Shared Goals</h3><p>Push a departmental KPI to get started</p></div></div>}

        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal" style={{maxWidth:560}} onClick={e => e.stopPropagation()}>
              <div className="modal-header"><span className="modal-title">Push Shared Goal</span><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
              <div className="modal-body">
                <div className="form-group"><label className="form-label">Goal Title</label><input className="form-input" value={form.title} onChange={e => setForm({...form,title:e.target.value})} /></div>
                <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description} onChange={e => setForm({...form,description:e.target.value})} /></div>
                <div className="form-row">
                  <div className="form-group"><label className="form-label">Thrust Area</label>
                    <select className="form-select" value={form.thrust_area} onChange={e => setForm({...form,thrust_area:e.target.value})}>
                      {['Revenue Growth','Operational Excellence','Customer Satisfaction','Innovation','Safety','People Development'].map(t => <option key={t}>{t}</option>)}
                    </select></div>
                  <div className="form-group"><label className="form-label">UoM Type</label>
                    <select className="form-select" value={form.uom_type} onChange={e => setForm({...form,uom_type:e.target.value})}>
                      <option value="numeric_min">Numeric (Higher=Better)</option><option value="numeric_max">Numeric (Lower=Better)</option>
                      <option value="percentage_min">% (Higher=Better)</option><option value="zero">Zero-based</option>
                    </select></div>
                </div>
                <div className="form-row">
                  <div className="form-group"><label className="form-label">Target</label><input className="form-input" value={form.target_value} onChange={e => setForm({...form,target_value:e.target.value})} /></div>
                  <div className="form-group"><label className="form-label">Department</label>
                    <select className="form-select" value={form.department} onChange={e => setForm({...form,department:e.target.value,employee_ids:[]})}>
                      <option value="">All</option>{departments.map(d => <option key={d}>{d}</option>)}
                    </select></div>
                </div>
                <div className="form-group"><label className="form-label">Select Employees ({form.employee_ids.length} selected)</label>
                  <div style={{maxHeight:150,overflowY:'auto',border:'1px solid var(--border)',borderRadius:'var(--radius-sm)',padding:8}}>
                    {filteredEmps.map(e => (
                      <label key={e.id} style={{display:'flex',gap:8,padding:'6px 8px',cursor:'pointer',fontSize:13}}>
                        <input type="checkbox" checked={form.employee_ids.includes(e.id)} onChange={() => toggleEmp(e.id)} />
                        {e.name} <span style={{color:'var(--text-muted)'}}>({e.department})</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
              <div className="modal-footer"><button className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={create}>Push Goal</button></div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
