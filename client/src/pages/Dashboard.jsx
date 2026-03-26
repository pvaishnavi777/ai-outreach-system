import { useEffect, useState } from 'react';

export default function Dashboard() {
  const [data, setData] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    fetch(import.meta.env.VITE_API_URL + '/api/protected', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => {
        if (!res.ok) throw new Error('Unauthorized');
        return res.json();
      })
      .then(data => setData(data))
      .catch(console.error);
  }, []);

  return (
    <div className="dashboard-page fade-in">
      <div className="page-header">
        <h1>Dashboard Overview</h1>
        <p className="text-secondary">Welcome back to your AI Outreach portal.</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card glass">
          <h3>Total Leads</h3>
          <p className="stat-value">1,284</p>
          <span className="trend positive">+12% this week</span>
        </div>
        <div className="stat-card glass">
          <h3>Active Campaigns</h3>
          <p className="stat-value">4</p>
          <span className="trend neutral">Same as last week</span>
        </div>
        <div className="stat-card glass">
          <h3>Conversion Rate</h3>
          <p className="stat-value">8.4%</p>
          <span className="trend positive">+2.1% this week</span>
        </div>
      </div>

      <div className="content-area glass margin-top">
        <h2>Recent Activity</h2>
        {data ? (
          <p className="success-text">Authenticated securely as: {data.user?.email}</p>
        ) : (
          <p className="text-secondary">Loading secure data...</p>
        )}
        <div className="placeholder-chart">
           <div className="chart-bar" style={{height: '60%'}}></div>
           <div className="chart-bar" style={{height: '80%'}}></div>
           <div className="chart-bar" style={{height: '40%'}}></div>
           <div className="chart-bar" style={{height: '100%'}}></div>
           <div className="chart-bar" style={{height: '70%'}}></div>
        </div>
      </div>
    </div>
  );
}
