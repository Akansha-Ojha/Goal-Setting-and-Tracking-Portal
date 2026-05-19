import { useState, useEffect } from 'react';
import { api } from '../../utils/api';

export default function AuditLog() {
  const [logs, setLogs] = useState([]);
  const [filter, setFilter] = useState({ entity_type: '', limit: 50 });

  const load = () => {
    const params = new URLSearchParams();
    if (filter.entity_type) params.set('entity_type', filter.entity_type);
    params.set('limit', filter.limit);
    api.get(`/admin/audit-logs?${params}`).then(setLogs).catch(() => {});
  };
  useEffect(() => { load(); }, [filter]);

  return (
    <>
      <div className="page-header"><div><div className="page-title">Audit Trail</div><div className="page-subtitle">Track all changes to goals and sheets</div></div></div>
      <div className="page-body animate-in">
        <div style={{display:'flex',gap:12,marginBottom:20}}>
          <select className="form-select" style={{width:200}} value={filter.entity_type} onChange={e => setFilter({...filter, entity_type: e.target.value})}>
            <option value="">All Types</option>
            <option value="goal">Goal</option>
            <option value="goal_sheet">Goal Sheet</option>
            <option value="check_in">Check-in</option>
            <option value="quarterly_update">Quarterly Update</option>
            <option value="shared_goal">Shared Goal</option>
          </select>
          <select className="form-select" style={{width:120}} value={filter.limit} onChange={e => setFilter({...filter, limit: e.target.value})}>
            <option value="25">25 rows</option><option value="50">50 rows</option><option value="100">100 rows</option>
          </select>
        </div>
        <div className="card">
          <div className="table-container">
            <table><thead><tr><th>Timestamp</th><th>User</th><th>Action</th><th>Entity</th><th>Changes</th></tr></thead>
              <tbody>{logs.length > 0 ? logs.map(l => (
                <tr key={l.id}>
                  <td style={{fontSize:12,whiteSpace:'nowrap'}}>{new Date(l.timestamp).toLocaleString()}</td>
                  <td><strong>{l.changed_by_name}</strong></td>
                  <td><span className={`badge ${l.action === 'approved' ? 'badge-approved' : l.action === 'returned' ? 'badge-returned' : l.action === 'unlocked' ? 'badge-warning' : 'badge-submitted'}`}>{l.action}</span></td>
                  <td>{l.entity_type} #{l.entity_id}</td>
                  <td style={{fontSize:12,maxWidth:300,overflow:'hidden',textOverflow:'ellipsis'}}>
                    {l.old_value && <div style={{color:'var(--danger)'}}>- {l.old_value.substring(0,80)}</div>}
                    {l.new_value && <div style={{color:'var(--success)'}}>+ {l.new_value.substring(0,80)}</div>}
                  </td>
                </tr>
              )) : <tr><td colSpan={5}><div className="empty-state"><p>No audit logs found</p></div></td></tr>}</tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
