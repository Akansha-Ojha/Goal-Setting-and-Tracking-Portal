import { useState, useEffect } from 'react';
import { api } from '../../utils/api';
import { useToast } from '../../context/ToastContext';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, ArcElement, PointElement, LineElement, Title, Tooltip, Legend } from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, PointElement, LineElement, Title, Tooltip, Legend);

const chartOpts = { responsive: true, plugins: { legend: { labels: { color: '#94a3b8' } } }, scales: { x: { ticks: { color: '#64748b' }, grid: { color: 'rgba(255,255,255,0.05)' } }, y: { ticks: { color: '#64748b' }, grid: { color: 'rgba(255,255,255,0.05)' } } } };

export default function Reports() {
  const [report, setReport] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [tab, setTab] = useState('report');
  const { addToast } = useToast();

  useEffect(() => {
    api.get('/reports/achievement').then(setReport).catch(() => {});
    api.get('/reports/analytics').then(setAnalytics).catch(() => {});
  }, []);

  const exportReport = async () => {
    try {
      const res = await fetch('/api/reports/export', { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = 'achievement_report.xlsx'; a.click();
      addToast('Report downloaded!', 'success');
    } catch (e) { addToast('Export failed', 'error'); }
  };

  return (
    <>
      <div className="page-header"><div><div className="page-title">Reports & Analytics</div></div>
        <button className="btn btn-primary" onClick={exportReport}>📥 Export Excel</button></div>
      <div className="page-body animate-in">
        <div className="tabs" style={{maxWidth:300,marginBottom:24}}>
          <button className={`tab ${tab==='report'?'active':''}`} onClick={() => setTab('report')}>Report</button>
          <button className={`tab ${tab==='analytics'?'active':''}`} onClick={() => setTab('analytics')}>Analytics</button>
        </div>

        {tab === 'report' && (
          <div className="card">
            <div className="card-header"><span className="card-title">Achievement Report</span></div>
            <div className="table-container">
              <table><thead><tr><th>Employee</th><th>Goal</th><th>Target</th><th>Q1</th><th>Q2</th><th>Q3</th><th>Q4</th></tr></thead>
                <tbody>{report.flatMap((emp, i) => emp.goals.map((g, j) => (
                  <tr key={`${i}-${j}`}>
                    {j === 0 && <td rowSpan={emp.goals.length}><strong>{emp.name}</strong><div style={{fontSize:12,color:'var(--text-muted)'}}>{emp.department}</div></td>}
                    <td><strong>{g.title}</strong><div style={{fontSize:11,color:'var(--text-muted)'}}>{g.weightage}%</div></td>
                    <td>{g.target}</td>
                    {['Q1','Q2','Q3','Q4'].map(q => <td key={q}>{g.quarters[q] ? <><div>{g.quarters[q].actual || '-'}</div><div style={{fontSize:11,color: g.quarters[q].score >= 80 ? 'var(--success)' : g.quarters[q].score >= 50 ? 'var(--warning)' : 'var(--danger)'}}>{g.quarters[q].score}%</div></> : '-'}</td>)}
                  </tr>
                )))}</tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'analytics' && analytics && (
          <div className="grid-2">
            <div className="card"><div className="card-header"><span className="card-title">QoQ Achievement Trend</span></div>
              <div className="card-body">
                <Line data={{ labels: analytics.qoqData?.map(d => d.quarter) || [], datasets: [{ label: 'Avg Score %', data: analytics.qoqData?.map(d => d.avgScore) || [], borderColor: '#3b82f6', backgroundColor: 'rgba(59,130,246,0.2)', fill: true, tension: 0.4 }] }} options={chartOpts} />
              </div>
            </div>
            <div className="card"><div className="card-header"><span className="card-title">Goals by Thrust Area</span></div>
              <div className="card-body">
                <Doughnut data={{ labels: analytics.thrustAreas?.map(t => t.thrust_area) || [], datasets: [{ data: analytics.thrustAreas?.map(t => t.count) || [], backgroundColor: ['#3b82f6','#10b981','#f59e0b','#ef4444','#8b5cf6','#06b6d4','#ec4899','#6366f1'] }] }} options={{ responsive: true, plugins: { legend: { labels: { color: '#94a3b8' }, position: 'bottom' } } }} />
              </div>
            </div>
            <div className="card"><div className="card-header"><span className="card-title">UoM Distribution</span></div>
              <div className="card-body">
                <Bar data={{ labels: analytics.uomDist?.map(u => u.uom_type.replace(/_/g,' ')) || [], datasets: [{ label: 'Count', data: analytics.uomDist?.map(u => u.count) || [], backgroundColor: ['#3b82f6','#10b981','#f59e0b','#ef4444','#8b5cf6','#06b6d4'] }] }} options={chartOpts} />
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
