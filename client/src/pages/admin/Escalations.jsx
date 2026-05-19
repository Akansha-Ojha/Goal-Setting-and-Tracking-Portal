import { useState, useEffect } from 'react';
import { api } from '../../utils/api';

export default function Escalations() {
  const [escalations, setEscalations] = useState([]);
  useEffect(() => { api.get('/admin/escalations').then(setEscalations).catch(() => {}); }, []);

  const labels = { goal_submission: 'Goal Not Submitted', goal_approval: 'Approval Pending', checkin_completion: 'Check-in Overdue' };

  return (
    <>
      <div className="page-header"><div><div className="page-title">Escalations</div><div className="page-subtitle">Overdue items requiring attention</div></div></div>
      <div className="page-body animate-in">
        {escalations.length > 0 ? (
          <div className="card">
            <div className="table-container">
              <table><thead><tr><th>Employee</th><th>Department</th><th>Issue</th><th>Days Overdue</th><th>Level</th></tr></thead>
                <tbody>{escalations.map((e, i) => (
                  <tr key={i}><td><strong>{e.name}</strong><div style={{fontSize:12,color:'var(--text-muted)'}}>{e.email}</div></td>
                    <td>{e.department}</td>
                    <td>{labels[e.rule_type] || e.rule_type}</td>
                    <td><strong>{e.days_overdue}</strong> days</td>
                    <td><span className={`badge badge-${e.level}`}>{e.level}</span></td></tr>
                ))}</tbody></table>
            </div>
          </div>
        ) : (
          <div className="card"><div className="empty-state"><div className="icon">✅</div><h3>No Escalations</h3><p>All items are within their SLA windows</p></div></div>
        )}
      </div>
    </>
  );
}
