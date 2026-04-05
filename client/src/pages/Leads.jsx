import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

export default function Leads() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', company: '' });
  const [editingId, setEditingId] = useState(null);

  const fileInputRef = useRef(null);

  // Load leads on component mount
  useEffect(() => {
    fetchLeads();
  }, []);

  const fetchLeads = async () => {
    const token = localStorage.getItem('token');

    if (!token) {
      setError("Please login again. No token found.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError('');

      const res = await fetch(import.meta.env.VITE_API_URL + '/api/leads', {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (res.status === 401) {
        localStorage.removeItem('token');
        navigate('/login');
        return;
      }

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Failed to fetch leads');
      }

      setLeads(data);
    } catch (err) {
      console.error("Fetch leads error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const token = localStorage.getItem('token');
    if (!token) {
      setError("Please login again. No token found.");
      return;
    }

    const formDataUpload = new FormData();
    formDataUpload.append('file', file);

    setError('');
    setLoading(true);

    try {
      const res = await fetch(import.meta.env.VITE_API_URL + '/api/leads/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formDataUpload
      });

      if (res.status === 401) {
        localStorage.removeItem('token');
        navigate('/login');
        return;
      }

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Failed to upload CSV');
      }

      fileInputRef.current.value = '';
      alert("CSV Imported successfully!");
      await fetchLeads(); // Refresh the list
    } catch (err) {
      console.error("CSV upload error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
    setFormData({ name: '', email: '', company: '' });
    setError('');
  };

  const handleSaveLead = async (e) => {
    e.preventDefault();

    const token = localStorage.getItem('token');
    if (!token) {
      setError("Please login again. No token found.");
      return;
    }

    setError('');
    setLoading(true);

    try {
      const res = await fetch(import.meta.env.VITE_API_URL + '/api/leads', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      if (res.status === 401) {
        localStorage.removeItem('token');
        navigate('/login');
        return;
      }

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Failed to save lead');
      }

      alert("Lead added successfully!");
      closeModal();
      await fetchLeads(); // Refresh the list
    } catch (err) {
      console.error("Save lead error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this lead?")) return;

    const token = localStorage.getItem('token');
    if (!token) {
      setError("Authentication failed. Please login again.");
      return;
    }

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/leads/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.status === 401) {
        localStorage.removeItem('token');
        navigate('/login');
        return;
      }

      if (res.ok) {
        fetchLeads();
      } else {
        const data = await res.json();
        setError(data.message || "Failed to delete lead");
      }
    } catch (err) {
      console.error("Delete failed", err);
      setError("Failed to delete lead");
    }
  };

  return (
    <div className="fade-in" style={{ padding: '20px', color: 'white' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2>Leads Management</h2>
        <div style={{ display: 'flex', gap: '10px' }}>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            style={{ display: 'none' }}
            accept=".csv"
          />
          <button
            className="secondary-btn"
            onClick={() => fileInputRef.current.click()}
            disabled={loading}
          >
            📥 Import CSV
          </button>
          <button
            className="primary-btn"
            onClick={() => setShowModal(true)}
            disabled={loading}
          >
            Add Lead +
          </button>
        </div>
      </div>

      {error && (
        <div style={{
          color: '#f87171',
          background: 'rgba(248, 113, 113, 0.1)',
          padding: '12px',
          borderRadius: '6px',
          marginBottom: '20px',
          border: '1px solid #f87171'
        }}>
          {error}
        </div>
      )}

      <div className="glass" style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid #333', color: '#888' }}>
              <th style={{ padding: '12px' }}>Name / ID</th>
              <th style={{ padding: '12px' }}>Email</th>
              <th style={{ padding: '12px' }}>Company/Purpose</th>
              <th style={{ padding: '12px' }}>Status</th>
              <th style={{ padding: '12px' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading && leads.length === 0 ? (
              <tr>
                <td colSpan="5" style={{ textAlign: 'center', padding: '40px' }}>
                  Loading leads...
                </td>
              </tr>
            ) : leads.length > 0 ? (
              leads.map((lead) => (
                <tr key={lead.id || lead.customer_id} style={{ borderBottom: '1px solid #222' }}>
                  <td style={{ padding: '12px' }}>{lead.name || `ID: ${lead.customer_id}`}</td>
                  <td style={{ padding: '12px' }}>{lead.email || 'N/A'}</td>
                  <td style={{ padding: '12px' }}>{lead.company || lead.loan_purpose || 'N/A'}</td>
                  <td style={{ padding: '12px' }}>
                    <span style={{
                      padding: '4px 8px',
                      borderRadius: '4px',
                      background: '#1e293b',
                      fontSize: '12px'
                    }}>
                      {lead.status || 'New'}
                    </span>
                  </td>
                  <td style={{ padding: '12px' }}>
                    <button
                      onClick={() => handleDelete(lead.id)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#f87171',
                        cursor: 'pointer',
                        fontSize: '14px'
                      }}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="5" style={{ textAlign: 'center', padding: '40px', color: '#666' }}>
                  No leads found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Add New Lead Modal */}
      {showModal && (
        <div className="modal-overlay" style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.8)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div className="glass" style={{ padding: '30px', width: '420px', borderRadius: '8px' }}>
            <h3>Add New Lead</h3>

            <form onSubmit={handleSaveLead}>
              <input
                type="text"
                placeholder="Full Name"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                style={{ width: '100%', marginBottom: '12px', padding: '10px', background: '#111', color: 'white', border: '1px solid #333', borderRadius: '4px' }}
              />
              <input
                type="email"
                placeholder="Email Address"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                style={{ width: '100%', marginBottom: '12px', padding: '10px', background: '#111', color: 'white', border: '1px solid #333', borderRadius: '4px' }}
              />
              <input
                type="text"
                placeholder="Company / Purpose"
                value={formData.company}
                onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                style={{ width: '100%', marginBottom: '20px', padding: '10px', background: '#111', color: 'white', border: '1px solid #333', borderRadius: '4px' }}
              />

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={closeModal}
                  style={{
                    padding: '10px 20px',
                    background: '#333',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="primary-btn"
                  disabled={loading}
                >
                  {loading ? 'Saving...' : 'Save Lead'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
