import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';

export default function Dashboard() {
  const [discharges, setDischarges] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const { user, canDelete } = useAuth();
  const navigate = useNavigate();

  const fetchDischarges = async () => {
    try {
      setLoading(true);
      const data = await api.getDischarges(search, statusFilter);
      setDischarges(data);
    } catch (err) {
      console.error('Failed to fetch discharges:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDischarges();
  }, [statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchDischarges();
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this discharge record?')) return;
    try {
      await api.deleteDischarge(id);
      fetchDischarges();
    } catch (err) {
      alert('Failed to delete: ' + err.message);
    }
  };

  const totalRecords = discharges.length;
  const completedRecords = discharges.filter(d => d.status === 'completed').length;
  const draftRecords = discharges.filter(d => d.status === 'draft').length;

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p>Welcome back, {user?.full_name}</p>
        </div>
        <div className="page-header-actions">
          <button
            className="btn btn-primary btn-lg"
            onClick={() => navigate('/discharge/new')}
            id="new-discharge-btn"
          >
            <span>➕</span> Create New Discharge
          </button>
        </div>
      </div>

      <div className="page-body">
        {/* Stats */}
        <div className="stats-grid animate-fade-in">
          <div className="stat-card">
            <div className="stat-icon blue">📄</div>
            <div className="stat-info">
              <h3>{totalRecords}</h3>
              <p>Total Records</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon green">✅</div>
            <div className="stat-info">
              <h3>{completedRecords}</h3>
              <p>Completed</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon amber">📝</div>
            <div className="stat-info">
              <h3>{draftRecords}</h3>
              <p>Drafts</p>
            </div>
          </div>
        </div>

        {/* Search & Filter */}
        <div className="card animate-fade-in" style={{ animationDelay: '0.1s' }}>
          <div className="card-header">
            <h2>Patient Records</h2>
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                style={{
                  padding: '8px 14px',
                  border: '2px solid var(--border-light)',
                  borderRadius: 'var(--border-radius-xs)',
                  fontSize: '0.875rem',
                  fontFamily: 'inherit',
                  background: 'white',
                  outline: 'none',
                }}
                id="status-filter"
              >
                <option value="">All Status</option>
                <option value="completed">Completed</option>
                <option value="draft">Drafts</option>
              </select>
            </div>
          </div>

          <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--border-light)' }}>
            <div className="search-container" style={{ maxWidth: '100%' }}>
              <span className="search-icon">🔍</span>
              <input
                type="text"
                placeholder="Search by patient name or code..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                id="search-input"
              />
            </div>
          </div>

          <div className="table-container">
            {loading ? (
              <div className="loading-spinner">
                <div className="spinner"></div>
              </div>
            ) : discharges.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">📋</div>
                <h3>No Records Found</h3>
                <p>
                  {search
                    ? 'No patients match your search criteria. Try a different search term.'
                    : 'Get started by creating your first discharge summary.'
                  }
                </p>
              </div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Patient Code</th>
                    <th>Patient Name</th>
                    <th>Age/Sex</th>
                    <th>Consultant</th>
                    <th>Admission</th>
                    <th>Discharge</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {discharges.map((d) => (
                    <tr key={d.id}>
                      <td><strong>{d.patient_code || '—'}</strong></td>
                      <td>{d.patient_name}</td>
                      <td>{d.age ? `${d.age} / ${d.sex}` : '—'}</td>
                      <td>{d.consultant_name || '—'}</td>
                      <td>{d.admission_date || '—'}</td>
                      <td>{d.discharge_date || '—'}</td>
                      <td>
                        <span className={`badge badge-${d.status}`}>
                          {d.status}
                        </span>
                      </td>
                      <td>
                        <div className="actions-cell">
                          <button
                            className="btn btn-sm btn-secondary"
                            onClick={() => navigate(`/discharge/${d.id}/edit`)}
                            title="Edit"
                          >
                            ✏️
                          </button>
                          <button
                            className="btn btn-sm btn-primary"
                            onClick={() => navigate(`/discharge/${d.id}/preview`)}
                            title="Preview & PDF"
                          >
                            👁️
                          </button>
                          {canDelete() && (
                            <button
                              className="btn btn-sm btn-danger"
                              onClick={() => handleDelete(d.id)}
                              title="Delete"
                            >
                              🗑️
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
