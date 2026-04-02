import { useState, useEffect } from 'react';
import { api } from '../utils/api';

export default function Templates() {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchTemplates = async () => {
    try {
      setLoading(true);
      const data = await api.getTemplates();
      setTemplates(data);
    } catch (err) {
      console.error('Failed to fetch templates', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this template?')) return;
    try {
      await api.deleteTemplate(id);
      fetchTemplates();
    } catch (err) {
      alert('Failed to delete template: ' + err.message);
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Templates</h1>
          <p>Manage predefined discharge summary templates</p>
        </div>
      </div>

      <div className="page-body">
        <div className="card animate-fade-in">
          <div className="card-header">
            <h2>Saved Templates</h2>
            <span style={{ fontSize: '0.875rem', color: 'var(--neutral-500)' }}>
              {templates.length} template{templates.length !== 1 ? 's' : ''}
            </span>
          </div>

          <div className="table-container">
            {loading ? (
              <div className="loading-spinner"><div className="spinner"></div></div>
            ) : templates.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">📋</div>
                <h3>No Templates</h3>
                <p>Create templates from the discharge form by clicking "Save as Template".</p>
              </div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Template Name</th>
                    <th>Created By</th>
                    <th>Created At</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {templates.map(t => (
                    <tr key={t.id}>
                      <td><strong>{t.name}</strong></td>
                      <td>{t.created_by_name || 'Unknown'}</td>
                      <td>{new Date(t.created_at).toLocaleDateString()}</td>
                      <td>
                        <button
                          className="btn btn-sm btn-danger"
                          onClick={() => handleDelete(t.id)}
                          title="Delete template"
                        >
                          🗑️ Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <div style={{
          marginTop: '24px',
          padding: '20px',
          background: 'var(--primary-50)',
          borderRadius: 'var(--border-radius-sm)',
          border: '1px solid var(--primary-100)',
          fontSize: '0.875rem',
          color: 'var(--primary-700)',
        }}>
          <strong>💡 How to create templates:</strong> When filling out a discharge form, click the
          "📋 Save as Template" button at the bottom. The current form data will be saved as a
          reusable template that can be loaded for future patients.
        </div>
      </div>
    </>
  );
}
