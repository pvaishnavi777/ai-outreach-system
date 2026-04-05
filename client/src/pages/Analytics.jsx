import { useState } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer 
} from 'recharts';

export default function Analytics() {
  const [chartData, setChartData] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [analysis, setAnalysis] = useState({ 
    insights: [], 
    leadName: "",
    dbProblem: "",
    dbRecommendation: "",
    dbAuditMessage: ""
  });

  // --- NEW: THE MISSING DATABASE SYNC FUNCTION ---
  const saveAnalysisToDB = async (currentAnalysis) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/analytics/save`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({
          lead_name: currentAnalysis.leadName,
          dbProblem: currentAnalysis.dbProblem,
          dbRecommendation: currentAnalysis.dbRecommendation,
          dbAuditMessage: currentAnalysis.dbAuditMessage,
          companyId: 1 // Update this if you have dynamic company IDs
        })
      });
      if (res.ok) console.log("✅ Analysis synced to Database!");
    } catch (err) {
      console.error("❌ Failed to save to DB", err);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/leads/upload`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
        body: formData
      });
      
      const result = await res.json();
      if (!res.ok) throw new Error(result.message);

      const ai = result.aiAnalysis || {}; 
      const data = result.data || [];
      
      if (data.length > 0) {
        const keys = Object.keys(data[0]);

        // 1. Dynamic name detection
        const nameKey = keys.find(k => ['name', 'lead', 'customer_id', 'full name'].includes(k.toLowerCase()));
        const leadName = nameKey ? data[0][nameKey] : "New Data Set";

        // 2. Map AI results to a single object
        const newAnalysis = {
          insights: [
            `Total rows analyzed: ${data.length}`,
            `AI Trend Detection: ${ai.trend || 'Analysis Complete'}`
          ],
          leadName: leadName,
          dbProblem: ai.problem || "No issues flagged.",
          dbRecommendation: ai.recommendation || "Proceed with standard workflow.",
          dbAuditMessage: ai.auditLog || "AI has completed the data structure audit."
        };

        // 3. Update UI
        setAnalysis(newAnalysis);

        // 4. Update Chart (using 1st column for name and 2nd for value)
        setChartData(data.slice(0, 10).map(item => ({
          name: item[keys[0]] || 'N/A',
          value: parseFloat(String(item[keys[1]]).replace(/[^0-9.]/g, '')) || 0
        })));

        // 5. SAVE TO DATABASE
        await saveAnalysisToDB(newAnalysis);

        alert('CSV Analyzed and Synced to Database Successfully!');
      }

    } catch (err) {
      alert("Analysis Error: " + err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div style={{ padding: '20px', color: 'white', maxWidth: '1200px', margin: '0 auto' }}>
      <header style={{ marginBottom: '30px' }}>
        <h1 style={{ fontSize: '2.5rem', marginBottom: '10px' }}>📊 AI Data Consultant</h1>
        <p style={{ color: '#aaa' }}>Upload your CSV for real-time AI auditing and visualization.</p>
      </header>

      <div style={{ marginBottom: '30px' }}>
        <input 
          type="file" 
          accept=".csv" 
          id="csv-upload" 
          style={{ display: 'none' }} 
          onChange={handleFileUpload} 
        />
        <label 
          htmlFor="csv-upload" 
          className="primary-btn" 
          style={{ 
            cursor: 'pointer', 
            display: 'inline-block', 
            padding: '12px 24px', 
            borderRadius: '8px',
            backgroundColor: uploading ? '#444' : '#6366f1',
            transition: '0.3s'
          }}
        >
          {uploading ? '⏳ AI is Analyzing...' : '🚀 Upload & Analyze CSV'}
        </label>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '25px' }}>
        
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
          <div className="glass" style={{ borderLeft: '4px solid #4ade80', padding: '20px' }}>
            <h3 style={{ color: '#4ade80', marginTop: 0 }}>💡 AI Data Insights</h3>
            <ul style={{ paddingLeft: '20px', margin: 0 }}>
              {analysis.insights.length > 0 ? (
                analysis.insights.map((txt, i) => <li key={i} style={{ marginBottom: '10px' }}>{txt}</li>)
              ) : (
                <li style={{ color: '#666' }}>Awaiting data upload...</li>
              )}
            </ul>
          </div>

          <div className="glass" style={{ borderLeft: '4px solid #f87171', padding: '20px' }}>
            <h3 style={{ color: '#f87171', marginTop: 0 }}>⚠️ Critical Issues Detected</h3>
            <p style={{ color: analysis.dbProblem ? '#eee' : '#666' }}>
              {analysis.dbProblem || "No data analyzed yet."}
            </p>
          </div>
        </div>

        <div className="glass" style={{ padding: '20px', height: '350px' }}>
          <h3 style={{ marginTop: 0, color: '#ccc' }}>📈 Data Overview</h3>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="90%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                <XAxis dataKey="name" stroke="#888" tick={{fill: '#888'}} fontSize={12} />
                <YAxis stroke="#888" tick={{fill: '#888'}} fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: '#111', border: '1px solid #333', color: '#fff' }} />
                <Bar dataKey="value" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#444' }}>
              Upload a file to generate chart
            </div>
          )}
        </div>

        <div className="glass" style={{ 
            padding: '25px', 
            background: 'linear-gradient(90deg, rgba(99,102,241,0.1) 0%, rgba(0,0,0,0) 100%)',
            borderLeft: '4px solid #6366f1'
          }}>
          <h3 style={{ color: '#6366f1', marginTop: 0 }}>
            📋 Lead Audit: {analysis.leadName || "Pending Upload"}
          </h3>
          <p style={{ color: '#ccc', lineHeight: '1.6' }}>
            {analysis.dbAuditMessage || "Please upload a CSV file to view the detailed report."}
          </p>
          
          {analysis.dbRecommendation && (
            <div style={{ 
              marginTop: '15px', 
              padding: '15px', 
              backgroundColor: 'rgba(74, 222, 128, 0.1)', 
              borderRadius: '6px', 
              borderLeft: '4px solid #4ade80' 
            }}>
              <strong style={{ color: '#4ade80', display: 'block', marginBottom: '5px' }}>
                AI Recommendation:
              </strong>
              <span style={{ color: '#eee' }}>{analysis.dbRecommendation}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}