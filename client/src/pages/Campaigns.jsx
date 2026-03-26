import { useState, useEffect } from 'react';

export default function Campaigns() {
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Modal & Selection state
  const [showModal, setShowModal] = useState(false);
  const [leads, setLeads] = useState([]);
  const [selectedLeads, setSelectedLeads] = useState(new Set());
  const [formData, setFormData] = useState({ name: '', template: '', tone: 'formal' });

  // Drill-down Details state
  const [selectedCampaignId, setSelectedCampaignId] = useState(null);
  const [campaignDetails, setCampaignDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  useEffect(() => {
    fetchCampaigns();
  }, []);

  const fetchCampaigns = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(import.meta.env.VITE_API_URL + '/api/campaigns', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to load campaigns');
      const data = await res.json();
      setCampaigns(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = async () => {
    setShowModal(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(import.meta.env.VITE_API_URL + '/api/leads', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setLeads(data);
      }
    } catch (err) {
      console.error('Failed to load leads for selection', err);
    }
  };

  const toggleLead = (id) => {
    const nextIds = new Set(selectedLeads);
    if (nextIds.has(id)) {
      nextIds.delete(id);
    } else {
      nextIds.add(id);
    }
    setSelectedLeads(nextIds);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(import.meta.env.VITE_API_URL + '/api/campaigns', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({ 
          name: formData.name, 
          template: formData.template,
          tone: formData.tone,
          leadIds: Array.from(selectedLeads)
        })
      });
      
      if (!res.ok) throw new Error('Failed to create campaign');
      
      setShowModal(false);
      setFormData({ name: '', template: '', tone: 'formal' });
      setSelectedLeads(new Set());
      fetchCampaigns();
    } catch (err) {
      setError(err.message);
    }
  };

  const viewCampaignDetails = async (id) => {
    setSelectedCampaignId(id);
    setDetailsLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/campaigns/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to fetch details');
      const data = await res.json();
      setCampaignDetails(data);
    } catch (err) {
      console.error(err);
    } finally {
      setDetailsLoading(false);
    }
  };

  const simulateReply = async (leadId) => {
    const message = prompt("Enter a mock reply message from this lead:");
    if (!message) return;
    
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/campaigns/${selectedCampaignId}/reply`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({ leadId, message })
      });
      if (!res.ok) throw new Error('Webhook failed');
      
      // Refresh the drilldown view
      viewCampaignDetails(selectedCampaignId);
    } catch (err) {
      alert(err.message);
    }
  };

  // Safe wrapper for displaying aggregate UI components
  const renderAggregates = (camp) => {
    return (
      <div style={{ marginTop: '20px', display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
        <div>
          <p className="stat-value" style={{ fontSize: '1.5rem', margin: 0 }}>{camp.pending_count || 0}</p>
          <span className="trend neutral" style={{ fontSize: '0.75rem' }}>Queued</span>
        </div>
        <div>
          <p className="stat-value" style={{ fontSize: '1.5rem', margin: 0, color: 'var(--success)' }}>{camp.sent_count || 0}</p>
          <span className="trend positive" style={{ fontSize: '0.75rem' }}>Sent</span>
        </div>
        <div>
          <p className="stat-value" style={{ fontSize: '1.5rem', margin: 0, color: 'var(--error)' }}>{camp.failed_count || 0}</p>
          <span className="trend" style={{ fontSize: '0.75rem', color: 'var(--error)' }}>Failed</span>
        </div>
      </div>
    );
  };

  return (
    <div className="fade-in">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1>Active Campaigns</h1>
          <p className="text-secondary">Manage your AI email flows and outreach sequences.</p>
        </div>
        <button className="primary-btn" style={{ width: 'auto', marginTop: 0 }} onClick={openCreateModal}>
          + New Campaign
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="stats-grid margin-top">
        {loading ? (
          <p>Loading campaigns...</p>
        ) : campaigns.length === 0 ? (
          <div className="glass" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px' }}>
            <p className="text-secondary">No campaigns found. Start reaching out to your leads!</p>
          </div>
        ) : (
          campaigns.map(camp => (
            <div key={camp.id} className="stat-card glass" style={{ padding: '30px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <h3 style={{ color: 'var(--text-primary)', fontSize: '1.2rem', marginBottom: '8px' }}>{camp.name}</h3>
                  <p className="text-secondary" style={{ fontSize: '0.85rem' }}>Created: {new Date(camp.created_at).toLocaleDateString()}</p>
                </div>
                <button 
                  className="secondary-btn" 
                  style={{ width: 'auto', padding: '6px 12px', fontSize: '0.8rem' }}
                  onClick={() => viewCampaignDetails(camp.id)}
                >
                  View Leads
                </button>
              </div>
              
              {renderAggregates(camp)}
            </div>
          ))
        )}
      </div>

      {/* Campaign Drilldown Overlay */}
      {selectedCampaignId && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 900, padding: '40px' }}>
          <div className="glass" style={{ width: '100%', maxWidth: '900px', maxHeight: '90vh', overflowY: 'auto', animation: 'fadeIn 0.2s ease', position: 'relative' }}>
            <button 
              onClick={() => setSelectedCampaignId(null)} 
              style={{ position: 'absolute', top: '20px', right: '20px', background: 'transparent', border: 'none', color: 'white', fontSize: '1.5rem', cursor: 'pointer' }}
            >
              ×
            </button>
            
            {detailsLoading ? (
              <p style={{ padding: '40px' }}>Loading campaign pipeline...</p>
            ) : campaignDetails ? (
              <div>
                <h2>{campaignDetails.name} <span style={{ fontSize: '1rem', color: 'var(--text-secondary)' }}>Pipeline Overview</span></h2>
                <div style={{ background: 'rgba(0,0,0,0.2)', padding: '16px', borderRadius: '8px', marginTop: '16px', marginBottom: '24px' }}>
                  <p className="text-secondary" style={{ fontSize: '0.9rem', marginBottom: '8px' }}>AI Master Template (Tone: {campaignDetails.tone})</p>
                  <p style={{ fontStyle: 'italic', opacity: 0.8 }}>"{campaignDetails.template}"</p>
                </div>

                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ background: 'rgba(255,255,255,0.05)' }}>
                        <th style={{ padding: '12px' }}>Lead</th>
                        <th style={{ padding: '12px' }}>Company</th>
                        <th style={{ padding: '12px' }}>Status</th>
                        <th style={{ padding: '12px' }}>Responses</th>
                      </tr>
                    </thead>
                    <tbody>
                      {campaignDetails.leads?.length === 0 ? (
                        <tr>
                          <td colSpan="4" style={{ padding: '20px', textAlign: 'center' }}>No leads attached to this sequence.</td>
                        </tr>
                      ) : (
                        campaignDetails.leads?.map(lead => (
                          <tr key={lead.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                            <td style={{ padding: '16px 12px' }}>
                              {lead.name}
                              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{lead.email}</div>
                            </td>
                            <td style={{ padding: '16px 12px' }}>{lead.company}</td>
                            <td style={{ padding: '16px 12px' }}>
                              <span style={{ 
                                padding: '4px 8px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 'bold',
                                background: lead.status === 'sent' ? 'rgba(34, 197, 94, 0.2)' : 
                                            lead.status === 'failed' ? 'rgba(239, 68, 68, 0.2)' : 
                                            lead.status === 'responded' ? 'rgba(59, 130, 246, 0.3)' : 'rgba(255,255,255,0.1)',
                                color: lead.status === 'sent' ? '#4ade80' : 
                                       lead.status === 'failed' ? '#f87171' : 
                                       lead.status === 'responded' ? '#60a5fa' : 'white'
                              }}>
                                {lead.status.toUpperCase()}
                              </span>
                            </td>
                            <td style={{ padding: '16px 12px' }}>
                              {lead.status === 'responded' ? (
                                <div style={{ background: 'rgba(59, 130, 246, 0.1)', padding: '10px', borderRadius: '6px', borderLeft: '3px solid #3b82f6', fontSize: '0.85rem' }}>
                                  "{lead.response_message}"
                                </div>
                              ) : lead.status === 'sent' ? (
                                <button className="secondary-btn" style={{ padding: '6px 10px', fontSize: '0.75rem', width: 'auto' }} onClick={() => simulateReply(lead.id)}>
                                  Trigger Mock Reply
                                </button>
                              ) : (
                                <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>Awaiting Execution...</span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* Modern Creation Wizard Overlay */}
      {showModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: '40px' }}>
          <div className="glass" style={{ width: '100%', maxWidth: '700px', maxHeight: '90vh', overflowY: 'auto', animation: 'slideUp 0.3s ease' }}>
            <h2>Create New Campaign</h2>
            <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              
              <div>
                <label className="text-secondary" style={{ display: 'block', marginBottom: '8px' }}>Campaign Name</label>
                <input 
                  type="text" 
                  className="auth-input" 
                  placeholder="e.g. Q4 SaaS Prospecting" 
                  required 
                  value={formData.name} 
                  onChange={e => setFormData({...formData, name: e.target.value})} 
                />
              </div>

              <div>
                <label className="text-secondary" style={{ display: 'block', marginBottom: '8px' }}>Email Tone</label>
                <select 
                  className="auth-input" 
                  value={formData.tone} 
                  onChange={e => setFormData({...formData, tone: e.target.value})}
                  style={{ width: '100%' }}
                >
                  <option value="formal">👔 Formal & Professional</option>
                  <option value="casual">👋 Casual & Friendly</option>
                  <option value="sales">🚀 Direct Sales Pitch</option>
                  <option value="humorous">😄 Humorous & Witty</option>
                </select>
              </div>

              <div>
                <label className="text-secondary" style={{ display: 'block', marginBottom: '8px' }}>AI Prompt Template</label>
                <textarea 
                  className="auth-input" 
                  style={{ minHeight: '120px', resize: 'vertical' }} 
                  placeholder="Write an introductory email for [Lead Name] from [Company]..." 
                  required 
                  value={formData.template} 
                  onChange={e => setFormData({...formData, template: e.target.value})} 
                />
              </div>

              <div>
                <label className="text-secondary" style={{ display: 'block', marginBottom: '8px' }}>Select Target Leads ({selectedLeads.size} selected)</label>
                <div style={{ background: 'rgba(0,0,0,0.2)', border: '1px solid var(--glass-border)', borderRadius: '8px', maxHeight: '200px', overflowY: 'auto' }}>
                  {leads.length === 0 ? (
                    <p style={{ padding: '16px', color: 'rgba(255,255,255,0.5)' }}>No leads found in your database. Add some first!</p>
                  ) : (
                    leads.map(lead => (
                      <div key={lead.id} style={{ display: 'flex', alignItems: 'center', padding: '12px 16px', borderBottom: '1px solid rgba(255,255,255,0.05)', cursor: 'pointer' }} onClick={() => toggleLead(lead.id)}>
                        <input 
                          type="checkbox" 
                          checked={selectedLeads.has(lead.id)} 
                          onChange={() => toggleLead(lead.id)} 
                          onClick={(e) => e.stopPropagation()}
                          style={{ marginRight: '16px', cursor: 'pointer' }} 
                        />
                        <div>
                          <strong style={{ color: 'white'}}>{lead.name || 'Unknown'}</strong> <span style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.85rem' }}>({lead.email}) - {lead.company}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '16px', marginTop: '16px', justifyContent: 'flex-end' }}>
                <button type="button" className="secondary-btn" style={{ width: 'auto' }} onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="primary-btn" style={{ width: 'auto', marginTop: 0 }}>Launch Campaign</button>
              </div>

            </form>
          </div>
        </div>
      )}
    </div>
  );
}
