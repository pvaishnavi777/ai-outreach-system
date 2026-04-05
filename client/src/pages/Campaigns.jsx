import { useState, useEffect } from 'react';

export default function Campaigns() {
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [leads, setLeads] = useState([]);
  const [selectedLeads, setSelectedLeads] = useState(new Set());
  const [formData, setFormData] = useState({
    name: '',
    template: '',
    tone: 'formal'
  });

  useEffect(() => {
    fetchCampaigns();
  }, []);

  const fetchCampaigns = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/campaigns', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to load campaigns');
      const data = await res.json();
      setCampaigns(data);
    } catch (err) {
      setError(err.message || 'Failed to load campaigns');
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = async () => {
    setShowModal(true);
    setFormData({ name: '', template: '', tone: 'formal' });
    setSelectedLeads(new Set());
    setError('');

    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/leads', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setLeads(data);
      }
    } catch (err) {
      console.error('Failed to load leads', err);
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
    if (!formData.name.trim()) {
      setError('Campaign name is required');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/campaigns', {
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
      fetchCampaigns();
      setError('');
    } catch (err) {
      setError(err.message || 'Failed to create campaign');
    }
  };

  return (
    <div className="fade-in">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1>Active Campaigns</h1>
          <p className="text-secondary">Manage your AI email flows and outreach sequences.</p>
        </div>
        <button className="primary-btn" onClick={openCreateModal}>
          + New Campaign
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}

      {/* Campaigns List */}
      <div className="stats-grid margin-top">
        {loading ? (
          <p>Loading campaigns...</p>
        ) : campaigns.length === 0 ? (
          <div className="glass" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '60px 20px' }}>
            <p className="text-secondary">No campaigns found. Start reaching out to your leads!</p>
          </div>
        ) : (
          campaigns.map((camp) => (
            <div key={camp.id} className="stat-card glass" style={{ padding: '30px' }}>
              <h3>{camp.name}</h3>
              <p className="text-secondary">
                Created: {new Date(camp.created_at).toLocaleDateString()}
              </p>
            </div>
          ))
        )}
      </div>

      {/* ==================== PERFECTLY CENTERED MODAL ==================== */}
      {showModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.65)',   // Soft dark overlay
          backdropFilter: 'blur(14px)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 3000,
          padding: '20px'
        }}>
          <div
            className="glass"
            style={{
              width: '100%',
              maxWidth: '720px',
              maxHeight: '90vh',
              overflowY: 'auto',
              borderRadius: '20px',
              boxShadow: '0 30px 90px rgba(0, 0, 0, 0.7)',
              backgroundColor: '#1e2937',
              border: '1px solid rgba(148, 163, 184, 0.25)',
            }}
          >
            <div style={{ padding: '40px' }}>

              {/* Header */}
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '30px'
              }}>
                <h2 style={{ margin: 0, color: '#f8fafc', fontSize: '28px' }}>
                  Create New Campaign
                </h2>
                <button
                  onClick={() => setShowModal(false)}
                  style={{
                    background: 'none',
                    border: 'none',
                    fontSize: '40px',
                    color: '#94a3b8',
                    cursor: 'pointer',
                    lineHeight: 1
                  }}
                >
                  ×
                </button>
              </div>

              <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

                {/* Campaign Name */}
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', color: '#cbd5e1', fontWeight: '500' }}>
                    Campaign Name
                  </label>
                  <input
                    type="text"
                    className="auth-input"
                    placeholder="e.g. Q4 SaaS Prospecting"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    style={{
                      backgroundColor: '#334155',
                      color: '#ffffff',
                      border: '1px solid #475569',
                      padding: '14px 16px',
                      fontSize: '16px'
                    }}
                  />
                </div>

                {/* Email Tone */}
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', color: '#cbd5e1', fontWeight: '500' }}>
                    Email Tone
                  </label>
                  <select
                    className="auth-input"
                    value={formData.tone}
                    onChange={(e) => setFormData({ ...formData, tone: e.target.value })}
                    style={{
                      width: '100%',
                      backgroundColor: '#334155',
                      color: '#ffffff',
                      border: '1px solid #475569',
                      padding: '14px 16px',
                      fontSize: '16px'
                    }}
                  >
                    <option value="formal">👔 Formal & Professional</option>
                    <option value="casual">👋 Casual & Friendly</option>
                    <option value="sales">🚀 Direct Sales Pitch</option>
                    <option value="humorous">😄 Humorous & Witty</option>
                  </select>
                </div>

                {/* AI Prompt Template */}
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', color: '#cbd5e1', fontWeight: '500' }}>
                    AI Prompt Template
                  </label>
                  <textarea
                    className="auth-input"
                    style={{
                      minHeight: '130px',
                      resize: 'vertical',
                      backgroundColor: '#334155',
                      color: '#ffffff',
                      border: '1px solid #475569',
                      fontSize: '16px'
                    }}
                    placeholder="Write a personalized outreach email for [Lead Name] at [Company]..."
                    required
                    value={formData.template}
                    onChange={(e) => setFormData({ ...formData, template: e.target.value })}
                  />
                </div>

                {/* Leads Selection */}
                <div>
                  <label style={{ display: 'block', marginBottom: '12px', color: '#cbd5e1', fontWeight: '500' }}>
                    Select Target Leads ({selectedLeads.size} selected)
                  </label>
                  <div style={{
                    backgroundColor: '#334155',
                    border: '1px solid #475569',
                    borderRadius: '12px',
                    maxHeight: '240px',
                    overflowY: 'auto',
                    padding: '12px'
                  }}>
                    {leads.length === 0 ? (
                      <p style={{
                        padding: '60px 20px',
                        textAlign: 'center',
                        color: '#94a3b8',
                        fontSize: '15px'
                      }}>
                        No leads found. Please add some leads first!
                      </p>
                    ) : (
                      leads.map((lead) => (
                        <div
                          key={lead.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            padding: '14px 16px',
                            borderBottom: '1px solid #475569',
                            cursor: 'pointer',
                            borderRadius: '8px'
                          }}
                          onClick={() => toggleLead(lead.id)}
                        >
                          <input
                            type="checkbox"
                            checked={selectedLeads.has(lead.id)}
                            onChange={() => toggleLead(lead.id)}
                            onClick={(e) => e.stopPropagation()}
                            style={{ marginRight: '16px', accentColor: '#6366f1' }}
                          />
                          <div>
                            <strong style={{ color: '#e2e8f0' }}>{lead.name || 'Unknown'}</strong>
                            <div style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
                              {lead.email} • {lead.company}
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Action Buttons */}
                <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '8px' }}>
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => setShowModal(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="primary-btn">
                    Launch Campaign
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}