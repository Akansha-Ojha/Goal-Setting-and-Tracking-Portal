import { useState, useEffect } from 'react';
import { api } from '../../utils/api';
import { useToast } from '../../context/ToastContext';

export default function CycleManagement() {
  const [cycles, setCycles] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', goal_setting_start: '', goal_setting_end: '', q1_start: '', q1_end: '', q2_start: '', q2_end: '', q3_start: '', q3_end: '', q4_start: '', q4_end: '' });
  const { addToast } = useToast();

  const load = () => api.get('/admin/cycles').then(setCycles).catch(() => {});
  useEffect(() => { load(); }, []);

  const create = async () => {
    try { await api.post('/admin/cycles', form); addToast('Cycle created', 'success'); setShowModal(false); load(); }
    catch (e) { addToast(e.message, 'error'); }
  };

  const activate = async (id) => {
    try { await api.put(`/admin/cycles/${id}/activate`); addToast('Cycle activated', 'success'); load(); }
    catch (e) { addToast(e.message, 'error'); }
  };

  return (
    <>
      <div className="page-header"><div><div className="page-title">Cycle Management</div><div className="page-subtitle">Configure performance review cycles</div></div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ New Cycle</button></div>
      <div className="page-body animate-in">
        <div className="card">
          <div className="table-container">
            <table><thead><tr><th>Cycle</th><th>Goal Setting</th><th>Q1</th><th>Q2</th><th>Q3</th><th>Q4</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>{cycles.map(c => (
                <tr key={c.id}>
                  <td><strong>{c.name}</strong></td>
                  <td style={{fontSize:12}}>{c.goal_setting_start}<br/>to {c.goal_setting_end}</td>
                  <td style={{fontSize:12}}>{c.q1_start} – {c.q1_end}</td>
                  <td style={{fontSize:12}}>{c.q2_start} – {c.q2_end}</td>
                  <td style={{fontSize:12}}>{c.q3_start} – {c.q3_end}</td>
                  <td style={{fontSize:12}}>{c.q4_start} – {c.q4_end}</td>
                  <td>{c.is_active ? <span className="badge badge-approved">Active</span> : <span className="badge badge-draft">Inactive</span>}</td>
                  <td>{!c.is_active && <button className="btn btn-ghost btn-sm" onClick={() => activate(c.id)}>Activate</button>}</td>
                </tr>
              ))}</tbody></table>
          </div>
        </div>

        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal" style={{maxWidth:640}} onClick={e => e.stopPropagation()}>
              <div className="modal-header"><span className="modal-title">Create New Cycle</span><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
              <div className="modal-body">
                <div className="form-group"><label className="form-label">Cycle Name</label><input className="form-input" placeholder="e.g. FY 2027-28" value={form.name} onChange={e => setForm({...form,name:e.target.value})} /></div>
                {[['Goal Setting','goal_setting'],['Q1','q1'],['Q2','q2'],['Q3','q3'],['Q4','q4']].map(([label,key]) => (
                  <div className="form-row" key={key} style={{marginBottom:12}}>
                    <div className="form-group" style={{marginBottom:0}}><label className="form-label">{label} Start</label><input type="date" className="form-input" value={form[`${key}_start`]} onChange={e => setForm({...form,[`${key}_start`]:e.target.value})} /></div>
                    <div className="form-group" style={{marginBottom:0}}><label className="form-label">{label} End</label><input type="date" className="form-input" value={form[`${key}_end`]} onChange={e => setForm({...form,[`${key}_end`]:e.target.value})} /></div>
                  </div>
                ))}
              </div>
              <div className="modal-footer"><button className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={create}>Create Cycle</button></div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
