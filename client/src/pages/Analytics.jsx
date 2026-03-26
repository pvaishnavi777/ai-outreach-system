import { useState, useEffect } from 'react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer 
} from 'recharts';

export default function Analytics() {
  const [summary, setSummary] = useState(null);
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [analysis, setAnalysis] = useState({ problems: [], insights: [] });
  const [aiReport, setAiReport] = useState('');
  const [generatingReport, setGeneratingReport] = useState(false);
  const [outreachMessage, setOutreachMessage] = useState('');
  const [generatingOutreach, setGeneratingOutreach] = useState(false);

  useEffect(() => {
    fetchAnalytics();
    fetchPerformanceAnalysis();
  }, []);

  const fetchAnalytics = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };
      
      const [summaryRes, chartRes] = await Promise.all([
        fetch(import.meta.env.VITE_API_URL + '/api/analytics/summary', { headers }),
        fetch(import.meta.env.VITE_API_URL + '/api/analytics/chart', { headers })
      ]);

      if (!summaryRes.ok || !chartRes.ok) throw new Error('Failed to load analytics data.');

      const summaryData = await summaryRes.json();
      const chartDetails = await chartRes.json();

      setSummary(summaryData);
      
      if (chartDetails.length === 0) {
        setChartData([{ name: 'No Data Yet', campaigns: 0, outreach: 0 }]);
      } else {
        setChartData(chartDetails);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchPerformanceAnalysis = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };
      const res = await fetch(import.meta.env.VITE_API_URL + '/api/performance/analysis', { headers });
      if (res.ok) {
        const data = await res.json();
        setAnalysis(data);
      }
    } catch (err) {
      console.error("Failed to load algorithmic analysis", err);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(import.meta.env.VITE_API_URL + '/api/performance/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      if (!res.ok) throw new Error('Upload securely failed');
      
      alert('Performance Data Imported Successfully!');
      fetchAnalytics();
      fetchPerformanceAnalysis();
    } catch (err) {
      alert(err.message);
    } finally {
      setUploading(false);
    }
  };

  const generateAiReport = async () => {
    setGeneratingReport(true);
    setError('');
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(import.meta.env.VITE_API_URL + '/api/ai/business-insights', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        // We pass the global visual chart arrays alongside the mathematical heuristic strings
        body: JSON.stringify({ data: chartData, problems: analysis.problems })
      });
      if (!res.ok) throw new Error('Failed to generate algorithmic AI report');
      const payload = await res.json();
      setAiReport(payload.response);
    } catch (err) {
      alert(err.message);
    } finally {
      setGeneratingReport(false);
    }
  };

  const generateOutreachMessage = async () => {
    setGeneratingOutreach(true);
    setError('');
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(import.meta.env.VITE_API_URL + '/api/ai/outreach-from-insights', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({ insights: aiReport })
      });
      if (!res.ok) throw new Error('Failed to render outreach algorithmic AI payload');
      const payload = await res.json();
      setOutreachMessage(payload.message);
    } catch (err) {
      alert(err.message);
    } finally {
      setGeneratingOutreach(false);
    }
  };

  return (
    <div className="fade-in">
      <div className="page-header">
        <h1>Analytics Overview</h1>
        <p className="text-secondary">Track the performance and velocity of your AI outreach.</p>
        
        <div style={{ marginTop: '20px', display: 'flex', gap: '10px' }}>
          <input 
            type="file" 
            accept=".csv" 
            id="csv-performance" 
            style={{ display: 'none' }} 
            onChange={handleFileUpload} 
          />
          <label htmlFor="csv-performance" className="secondary-btn" style={{ cursor: 'pointer', display: 'inline-block' }}>
            {uploading ? 'Processing Database...' : 'Upload Performance CSV'}
          </label>
        </div>
      </div>

      {error ? (
        <div className="error-message">{error}</div>
      ) : loading ? (
        <p>Loading analytics mapping...</p>
      ) : (
        <>
          <div className="stats-grid margin-top" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
            
            <div className="stat-card glass">
              <h3 className="text-secondary">Emails Sent</h3>
              <p className="stat-value">{summary?.emails_sent}</p>
              <span className="trend positive">Lifetime Successful AI Deliveries</span>
            </div>

            <div className="stat-card glass">
              <h3 className="text-secondary">Total Leads</h3>
              <p className="stat-value">{summary?.total_leads}</p>
              <span className="trend neutral">Imported Prospects</span>
            </div>

            <div className="stat-card glass">
              <h3 className="text-secondary">Active Campaigns</h3>
              <p className="stat-value">{summary?.total_campaigns}</p>
              <span className="trend positive">Sequences Created</span>
            </div>

            <div className="stat-card glass">
              <h3 className="text-secondary">Emails Failed</h3>
              <p className="stat-value" style={{ color: summary?.emails_failed > 0 ? 'var(--error)' : 'white' }}>
                {summary?.emails_failed}
              </p>
              <span className="trend" style={{ color: 'var(--error)' }}>Bounces or Errors</span>
            </div>

          </div>

          <div className="glass margin-top" style={{ padding: '30px' }}>
            <h2 style={{ marginBottom: '24px' }}>7-Day AI Outreach Velocity</h2>
            <div style={{ width: '100%', height: '400px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorOutreach" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--primary-color)" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="var(--primary-color)" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorCampaigns" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ec4899" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#ec4899" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="name" stroke="rgba(255,255,255,0.5)" />
                  <YAxis stroke="rgba(255,255,255,0.5)" allowDecimals={false} />
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'rgba(0,0,0,0.8)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                    itemStyle={{ color: 'white' }}
                  />
                  <Area type="monotone" dataKey="outreach" name="Leads Contacted" stroke="var(--primary-color)" fillOpacity={1} fill="url(#colorOutreach)" />
                  <Area type="monotone" dataKey="campaigns" name="Campaigns Launched" stroke="#ec4899" fillOpacity={1} fill="url(#colorCampaigns)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div style={{ marginTop: '30px' }} className="glass">
            <div style={{ padding: '30px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
                  <span style={{ fontSize: '1.2rem' }}>🤖</span> Local AI Consultant
                </h3>
                <button 
                  onClick={generateAiReport} 
                  disabled={generatingReport || (analysis.problems.length === 0 && chartData.length === 0)}
                  className="primary-btn"
                  style={{ margin: 0 }}
                >
                  {generatingReport ? 'Analyzing Metrics...' : 'Generate Algorithm Report'}
                </button>
              </div>
              
              {aiReport ? (
                <div style={{ background: 'rgba(255,255,255,0.05)', padding: '20px', borderRadius: '8px', whiteSpace: 'pre-wrap', lineHeight: '1.6', fontSize: '0.95rem' }}>
                  {aiReport}
                  <div style={{ marginTop: '20px', display: 'flex', gap: '10px' }}>
                    <button 
                      onClick={generateOutreachMessage} 
                      disabled={generatingOutreach}
                      className="primary-btn"
                    >
                      {generatingOutreach ? 'Optimizing Template...' : 'Draft SDR Outreach via Insights'}
                    </button>
                  </div>
                  
                  {outreachMessage && (
                    <div style={{ marginTop: '20px', background: 'rgba(14, 165, 233, 0.05)', borderLeft: '4px solid #0ea5e9', padding: '20px', borderRadius: '8px' }}>
                      <h4 style={{ marginBottom: '12px', color: '#0ea5e9', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '1.2rem' }}>📧</span> Generated SDR Template:
                      </h4>
                      <div style={{ whiteSpace: 'pre-wrap', fontSize: '0.95rem' }}>{outreachMessage}</div>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-secondary" style={{ margin: 0 }}>Click "Generate Algorithm Report" to structurally pass your pipeline metrics exclusively into the local Mistral LLM resolving high-level tactical diagnostics natively.</p>
              )}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px', marginTop: '30px' }}>
            <div className="glass" style={{ padding: '30px', borderLeft: '4px solid var(--success)' }}>
              <h3 style={{ marginBottom: '16px', color: 'var(--success)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '1.2rem' }}>💡</span> Algorithmic Insights
              </h3>
              {analysis.insights.length === 0 ? (
                <p className="text-secondary">No positive insights detected yet.</p>
              ) : (
                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {analysis.insights.map((insight, idx) => (
                    <li key={idx} style={{ background: 'rgba(34, 197, 94, 0.05)', padding: '12px', borderRadius: '8px', fontSize: '0.95rem' }}>
                      {insight}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="glass" style={{ padding: '30px', borderLeft: '4px solid var(--error)' }}>
              <h3 style={{ marginBottom: '16px', color: 'var(--error)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '1.2rem' }}>⚠️</span> Critical Problems
              </h3>
              {analysis.problems.length === 0 ? (
                <p className="text-secondary" style={{ color: 'var(--success)' }}>No mathematical problems detected. Strategy looks clear!</p>
              ) : (
                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {analysis.problems.map((problem, idx) => (
                    <li key={idx} style={{ background: 'rgba(239, 68, 68, 0.05)', padding: '12px', borderRadius: '8px', fontSize: '0.95rem' }}>
                      {problem}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
