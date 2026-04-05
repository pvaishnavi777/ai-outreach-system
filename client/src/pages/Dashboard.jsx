import { useEffect, useState } from 'react';

export default function Dashboard() {
  const [data, setData] = useState(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) return;

        // Fetch User Info
        const userRes = await fetch(`${import.meta.env.VITE_API_URL}/api/protected`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const userData = await userRes.json();

        // Fetch Analytics Summary (Includes Leads & Campaigns)
        const analyticsRes = await fetch(`${import.meta.env.VITE_API_URL}/api/analytics/summary`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        let analyticsData = { total_leads: 0, total_campaigns: 0 };
        if (analyticsRes.ok) {
          analyticsData = await analyticsRes.json();
        }

        setData({
          user: userData.user,
          totalLeads: analyticsData.total_leads || 0,
          totalCampaigns: analyticsData.total_campaigns || 0
        });
      } catch (error) {
        console.error("Dashboard Error:", error);
      }
    };

    fetchDashboardData();
  }, []);

  return (
    <div className="dashboard-page fade-in">
      <div className="page-header">
        <h1>Dashboard Overview</h1>
        <p className="text-secondary">Welcome back to your AI Outreach portal.</p>
      </div>

      <div className="stats-grid">
        {/* Card 1: Total Leads */}
        <div className="stat-card glass">
          <h3>Total Leads</h3>
          <p className="stat-value">{data ? data.totalLeads.toLocaleString() : "0"}</p>
          <span className="trend positive">+12% this week</span>
        </div>

        {/* Card 2: Active Campaigns */}
        <div className="stat-card glass">
          <h3>Active Campaigns</h3>
          <p className="stat-value">{data ? data.totalCampaigns.toLocaleString() : "0"}</p>
          <span className="trend neutral">Based on your activity</span>
        </div>

        {/* Card 3: Conversion Rate */}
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

        {/* The Bar Chart Visual */}
        <div className="placeholder-chart">
          <div className="chart-bar" style={{ height: '60%' }}></div>
          <div className="chart-bar" style={{ height: '80%' }}></div>
          <div className="chart-bar" style={{ height: '40%' }}></div>
          <div className="chart-bar" style={{ height: '100%' }}></div>
          <div className="chart-bar" style={{ height: '70%' }}></div>
        </div>
      </div>
    </div>
  );
}