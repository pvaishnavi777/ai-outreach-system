import { useState, useEffect, useRef } from 'react';

export default function Leads() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', company: '' });
  const [editingId, setEditingId] = useState(null);
  
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchLeads();
  }, []);

  const fetchLeads = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(import.meta.env.VITE_API_URL + '/api/leads', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to fetch leads');
      const data = await res.json();
      setLeads(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveLead = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    const method = editingId ? 'PUT' : 'POST';
    const url = editingId 
      ? `${import.meta.env.VITE_API_URL}/api/leads/${editingId}`
      : `${import.meta.env.VITE_API_URL}/api/leads`;

    try {
      const res = await fetch(url, {
        method,
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify(formData)
      });
      if (!res.ok) throw new Error('Failed to save lead');
      
      closeModal();
      fetchLeads();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this lead?')) return;
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/leads/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to delete lead');
      fetchLeads();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    const token = localStorage.getItem('token');
    try {
      const res = await fetch(import.meta.env.VITE_API_URL + '/api/leads/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      if (!res.ok) throw new Error('Failed to upload CSV');
      
      fileInputRef.current.value = '';
      fetchLeads();
    } catch (err) {
      setError(err.message);
    }
  };

  const openEditModal = (lead) => {
    setEditingId(lead.id);
    setFormData({ name: lead.name, email: lead.email, company: lead.company });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
    setFormData({ name: '', email: '', company: '' });
  };

  const triggerFileInput = () => {
    fileInputRef.current.click();
  };

  return (
    <div className="fade-in">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1>Leads Management</h1>
          <p className="text-secondary">View and organize all your prospect data.</p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <input 
            type="file" 
            accept=".csv" 
            ref={fileInputRef} 
            onChange={handleFileUpload} 
            style={{ display: 'none' }} 
          />
          <button className="secondary-btn" onClick={triggerFileInput}>
            📄 Import CSV
          </button>
          <button className="primary-btn" style={{ marginTop: 0 }} onClick={() => setShowModal(true)}>
            + Add Lead
          </button>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="glass margin-top" style={{ padding: '0', overflow: 'hidden' }}>
        {loading ? (
          <p style={{ padding: '24px' }}>Loading leads...</p>
        ) : leads.length === 0 ? (
          <p className="text-secondary" style={{ textAlign: 'center', padding: '40px' }}>No leads found. Add one or import a CSV!</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="leads-table" style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--glass-border)', background: 'rgba(0,0,0,0.2)' }}>
                  <th style={{ padding: '16px 24px' }}>Name</th>
                  <th style={{ padding: '16px 24px' }}>Email</th>
                  <th style={{ padding: '16px 24px' }}>Company</th>
                  <th style={{ padding: '16px 24px' }}>Added</th>
                  <th style={{ padding: '16px 24px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {leads.map(lead => (
                  <tr key={lead.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <td style={{ padding: '16px 24px' }}>{lead.name}</td>
                    <td style={{ padding: '16px 24px' }}>{lead.email}</td>
                    <td style={{ padding: '16px 24px' }}>{lead.company}</td>
                    <td style={{ padding: '16px 24px' }}>{new Date(lead.created_at).toLocaleDateString()}</td>
                    <td style={{ padding: '16px 24px', display: 'flex', gap: '8px' }}>
                      <button onClick={() => openEditModal(lead)} style={{ padding: '6px 10px', fontSize: '0.8rem', width: 'auto' }} className="secondary-btn">Edit</button>
                      <button onClick={() => handleDelete(lead.id)} style={{ padding: '6px 10px', fontSize: '0.8rem', width: 'auto', background: 'rgba(239, 68, 68, 0.2)', color: '#fca5a5' }} className="secondary-btn">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Overlay */}
      {showModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right:0, bottom:0, background: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
          <div className="glass" style={{ width: '90%', maxWidth: '400px', animation: 'fadeIn 0.2s ease-out' }}>
            <h2 style={{ marginBottom: '16px' }}>{editingId ? 'Edit Lead' : 'Add Lead'}</h2>
            <form onSubmit={handleSaveLead} className="auth-form">
              <input type="text" placeholder="Full Name" className="auth-input" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required />
              <input type="email" placeholder="Email Address" className="auth-input" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} required />
              <input type="text" placeholder="Company" className="auth-input" value={formData.company} onChange={e => setFormData({...formData, company: e.target.value})} />
              <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
                <button type="button" className="secondary-btn" onClick={closeModal}>Cancel</button>
                <button type="submit" className="primary-btn" style={{ marginTop: 0 }}>Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
