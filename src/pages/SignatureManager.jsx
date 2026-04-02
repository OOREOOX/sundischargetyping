import { useState, useEffect, useRef } from 'react';
import { api } from '../utils/api';

const ROLE_LABELS = {
  rmo: 'RMO Signature',
  consultant: 'MO/Consultant Signature',
};

export default function SignatureManager() {
  const [signatures, setSignatures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showPad, setShowPad] = useState(false);
  const [label, setLabel] = useState('');
  const [roleType, setRoleType] = useState('rmo');
  const [mode, setMode] = useState('draw'); // 'draw' or 'upload'
  const [isDrawing, setIsDrawing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadPreview, setUploadPreview] = useState(null);
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);

  const fetchSignatures = async () => {
    try {
      setLoading(true);
      const data = await api.getSignatures();
      setSignatures(data);
    } catch (err) {
      console.error('Failed to fetch signatures', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchSignatures(); }, []);

  /* ========== Canvas Drawing ========== */
  const getPos = (e, canvas) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    if (e.touches) {
      return {
        x: (e.touches[0].clientX - rect.left) * scaleX,
        y: (e.touches[0].clientY - rect.top) * scaleY,
      };
    }
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const startDraw = (e) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const pos = getPos(e, canvas);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
    setIsDrawing(true);
  };

  const draw = (e) => {
    e.preventDefault();
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const pos = getPos(e, canvas);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
  };

  const stopDraw = (e) => { e.preventDefault(); setIsDrawing(false); };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
  };

  /* ========== Image Upload ========== */
  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file (PNG, JPG, etc.)');
      return;
    }
    const reader = new FileReader();
    reader.onload = (evt) => setUploadPreview(evt.target.result);
    reader.readAsDataURL(file);
  };

  /* ========== Open / Close ========== */
  const openPad = () => {
    setLabel('');
    setRoleType('rmo');
    setMode('draw');
    setUploadPreview(null);
    setShowPad(true);
    setTimeout(() => {
      if (canvasRef.current) {
        canvasRef.current.getContext('2d').clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      }
    }, 100);
  };

  /* ========== Save ========== */
  const handleSave = async () => {
    if (!label.trim()) { alert('Please enter a name/label for the signature'); return; }

    let imageDataURL = null;

    if (mode === 'draw') {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const hasContent = imgData.data.some((v, i) => i % 4 === 3 && v > 0);
      if (!hasContent) { alert('Please draw a signature first'); return; }
      imageDataURL = canvas.toDataURL('image/png');
    } else {
      if (!uploadPreview) { alert('Please select an image to upload'); return; }
      imageDataURL = uploadPreview;
    }

    setSaving(true);
    try {
      await api.createSignature(label.trim(), roleType, imageDataURL);
      setShowPad(false);
      fetchSignatures();
    } catch (err) {
      alert('Failed to save signature: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this signature?')) return;
    try {
      await api.deleteSignature(id);
      fetchSignatures();
    } catch (err) {
      alert('Failed to delete: ' + err.message);
    }
  };

  const grouped = {
    rmo: signatures.filter(s => s.role_type === 'rmo'),
    consultant: signatures.filter(s => s.role_type === 'consultant'),
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Digital Signatures</h1>
          <p>Draw or upload signatures for use on discharge summaries</p>
        </div>
        <div className="page-header-actions">
          <button className="btn btn-primary" onClick={openPad} id="add-signature-btn">
            ✏️ Add New Signature
          </button>
        </div>
      </div>

      <div className="page-body">
        {['rmo', 'consultant'].map(roleKey => (
          <div className="card animate-fade-in" key={roleKey} style={{ marginBottom: 24 }}>
            <div className="card-header">
              <h2>{ROLE_LABELS[roleKey]}</h2>
              <span style={{ fontSize: '0.875rem', color: 'var(--neutral-500)' }}>
                {grouped[roleKey].length} saved
              </span>
            </div>

            {loading ? (
              <div className="loading-spinner"><div className="spinner"></div></div>
            ) : grouped[roleKey].length === 0 ? (
              <div className="empty-state" style={{ padding: '24px' }}>
                <div className="empty-icon">✍️</div>
                <p>No {ROLE_LABELS[roleKey].toLowerCase()} saved yet</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, padding: '16px' }}>
                {grouped[roleKey].map(sig => (
                  <div key={sig.id} style={{
                    border: '2px solid var(--primary-200)',
                    borderRadius: 10,
                    padding: 14,
                    background: 'white',
                    minWidth: 220,
                    textAlign: 'center',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                  }}>
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--primary-700)', marginBottom: 8 }}>
                      {sig.label}
                    </div>
                    <img
                      src={sig.image_data}
                      alt={sig.label}
                      style={{
                        width: 210, height: 75, objectFit: 'contain',
                        background: '#f0f4ff', border: '1px solid var(--neutral-200)',
                        borderRadius: 6, display: 'block', margin: '0 auto 10px',
                      }}
                    />
                    <div style={{ fontSize: '0.7rem', color: 'var(--neutral-400)', marginBottom: 10 }}>
                      By {sig.created_by_name} · {new Date(sig.created_at).toLocaleDateString()}
                    </div>
                    <button className="btn btn-sm btn-danger" onClick={() => handleDelete(sig.id)}>
                      🗑️ Delete
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}

        <div style={{
          padding: '14px 18px', background: 'var(--primary-50)', borderRadius: 8,
          border: '1px solid var(--primary-100)', fontSize: '0.875rem', color: 'var(--primary-700)',
        }}>
          <strong>💡 How to use:</strong> Add signatures here. When creating a discharge summary, go to
          <strong> Section 8 (Follow-up)</strong> and select RMO/Consultant signatures from the dropdowns —
          they will appear on the printed PDF automatically.
        </div>
      </div>

      {/* ===================== SIGNATURE MODAL ===================== */}
      {showPad && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowPad(false)}>
          <div className="modal-content" style={{ maxWidth: 580 }}>
            <div className="modal-header">
              <h2>Add Signature</h2>
              <button className="modal-close" onClick={() => setShowPad(false)}>✕</button>
            </div>

            <div className="modal-body">
              {/* Name + Role */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 16 }}>
                <div className="form-group">
                  <label>Name / Label</label>
                  <input
                    type="text"
                    value={label}
                    onChange={e => setLabel(e.target.value)}
                    placeholder="e.g. Dr. Sudipta Ghosh"
                    autoFocus
                    id="sig-label"
                  />
                </div>
                <div className="form-group">
                  <label>Signature Role</label>
                  <select value={roleType} onChange={e => setRoleType(e.target.value)} id="sig-role">
                    <option value="rmo">RMO Signature (Left)</option>
                    <option value="consultant">MO/Consultant Signature (Right)</option>
                  </select>
                </div>
              </div>

              {/* Mode Toggle */}
              <div style={{ display: 'flex', gap: 0, marginBottom: 14, borderRadius: 8, overflow: 'hidden', border: '1.5px solid var(--primary-200)' }}>
                <button
                  onClick={() => { setMode('draw'); setUploadPreview(null); }}
                  style={{
                    flex: 1, padding: '9px 0', border: 'none', cursor: 'pointer',
                    background: mode === 'draw' ? 'var(--primary-600)' : 'white',
                    color: mode === 'draw' ? 'white' : 'var(--primary-700)',
                    fontWeight: 600, fontSize: '0.875rem', transition: 'all 0.2s',
                  }}
                >
                  ✏️ Draw Signature
                </button>
                <button
                  onClick={() => setMode('upload')}
                  style={{
                    flex: 1, padding: '9px 0', border: 'none', cursor: 'pointer',
                    background: mode === 'upload' ? 'var(--primary-600)' : 'white',
                    color: mode === 'upload' ? 'white' : 'var(--primary-700)',
                    fontWeight: 600, fontSize: '0.875rem', transition: 'all 0.2s',
                    borderLeft: '1.5px solid var(--primary-200)',
                  }}
                >
                  📁 Upload Image
                </button>
              </div>

              {/* DRAW MODE */}
              {mode === 'draw' && (
                <div style={{ position: 'relative' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--neutral-500)', marginBottom: 6 }}>
                    Draw your signature in the box below:
                  </div>
                  <canvas
                    ref={canvasRef}
                    width={520}
                    height={150}
                    style={{
                      border: '2px dashed var(--primary-300)', borderRadius: 8,
                      cursor: 'crosshair', background: '#fafbff',
                      width: '100%', touchAction: 'none', display: 'block',
                    }}
                    onMouseDown={startDraw}
                    onMouseMove={draw}
                    onMouseUp={stopDraw}
                    onMouseLeave={stopDraw}
                    onTouchStart={startDraw}
                    onTouchMove={draw}
                    onTouchEnd={stopDraw}
                  />
                  <button
                    onClick={clearCanvas}
                    style={{
                      position: 'absolute', top: 32, right: 8,
                      background: 'rgba(255,255,255,0.92)', border: '1px solid var(--neutral-300)',
                      borderRadius: 6, padding: '4px 12px', fontSize: '0.75rem', cursor: 'pointer',
                    }}
                  >
                    🗑 Clear
                  </button>
                </div>
              )}

              {/* UPLOAD MODE */}
              {mode === 'upload' && (
                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={handleFileSelect}
                    id="sig-file-input"
                  />
                  {!uploadPreview ? (
                    <div
                      onClick={() => fileInputRef.current.click()}
                      style={{
                        border: '2px dashed var(--primary-300)', borderRadius: 10,
                        padding: '36px 20px', textAlign: 'center', cursor: 'pointer',
                        background: '#f7f9ff', transition: 'background 0.2s',
                      }}
                      onMouseOver={e => e.currentTarget.style.background = '#eef1ff'}
                      onMouseOut={e => e.currentTarget.style.background = '#f7f9ff'}
                    >
                      <div style={{ fontSize: 36, marginBottom: 10 }}>🖼️</div>
                      <div style={{ fontWeight: 600, color: 'var(--primary-700)', marginBottom: 4 }}>
                        Click to upload signature image
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--neutral-500)' }}>
                        PNG, JPG, GIF · Transparent backgrounds work best
                      </div>
                    </div>
                  ) : (
                    <div style={{ textAlign: 'center' }}>
                      <img
                        src={uploadPreview}
                        alt="Preview"
                        style={{
                          maxWidth: '100%', maxHeight: 140, objectFit: 'contain',
                          border: '1px solid var(--neutral-200)', borderRadius: 8,
                          background: '#f0f4ff', padding: 8, display: 'block', margin: '0 auto 12px',
                        }}
                      />
                      <button
                        onClick={() => { setUploadPreview(null); if (fileInputRef.current) fileInputRef.current.value = ''; }}
                        style={{
                          background: 'transparent', border: '1px solid var(--neutral-300)',
                          borderRadius: 6, padding: '5px 14px', fontSize: '0.8rem', cursor: 'pointer',
                        }}
                      >
                        ✕ Remove &amp; choose another
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowPad(false)}>Cancel</button>
              <button
                className="btn btn-primary"
                onClick={handleSave}
                disabled={saving}
                id="save-sig-btn"
              >
                {saving ? 'Saving...' : '💾 Save Signature'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
