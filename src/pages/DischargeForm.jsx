import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';
import { MEDICINES_LIST, DRUG_TYPES, ROUTES, FREQUENCIES, MEAL_OPTIONS, DURATION_OPTIONS } from '../utils/medicines';

const emptyMedicine = () => ({
  type: 'TAB',
  drug_name: '',
  strength: '',
  time: '',
  route: 'PER ORAL',
  frequency: 'TWICE DAILY',
  meal: 'AFTER FOOD',
  duration: '5 DAYS',
});

const DEFAULT_FOLLOW_UP = `• Continue treatment under regular supervision of Physician/Surgeon of choice.
• Consult your house physician or Emergency Department of SUN Hospital or any other hospital if any medical problems arises.
• Remain alert to any Drug Reaction - if any Itching/rash/suffocation/any other distress appears after taking any of the above medicine, put the MEDICINE on HOLD and consult your physician/local immediately.`;

export default function DischargeForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isEdit = id && id !== 'new';

  // Form state
  const [form, setForm] = useState({
    patient_code: '',
    patient_name: '',
    age: '',
    sex: 'M',
    address: '',
    phone: '',
    admission_date: '',
    admission_time: '',
    discharge_date: '',
    discharge_time: '',
    bed_number: '',
    consultant_name: '',
    ot_date: '',
    final_diagnosis: '',
    history: '',
    investigation: '',
    condition_at_discharge: '',
    treatment: '',
    follow_up: DEFAULT_FOLLOW_UP,
    review_text: 'Review After 7 Days at OPD/ ER SOS.',
  });

  const [advice, setAdvice] = useState(['']);
  const [medicines, setMedicines] = useState([emptyMedicine()]);
  const [templates, setTemplates] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [signatures, setSignatures] = useState([]);
  const [saving, setSaving] = useState(false);
  const [loadingData, setLoadingData] = useState(false);

  // Selected signatures for PDF
  const [selectedRmoSig, setSelectedRmoSig] = useState('');
  const [selectedConsultantSig, setSelectedConsultantSig] = useState('');

  // Medicine autocomplete state
  const [activeAutoIdx, setActiveAutoIdx] = useState(-1);
  const [autoSuggestions, setAutoSuggestions] = useState([]);
  const [highlightedIdx, setHighlightedIdx] = useState(-1);

  // Template save modal
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [templateName, setTemplateName] = useState('');

  useEffect(() => {
    loadDoctors();
    loadTemplates();
    loadSignatures();
    if (isEdit) {
      loadDischarge();
    }
  }, [id]);

  const loadDoctors = async () => {
    try {
      const data = await api.getDoctors();
      setDoctors(data);
    } catch (err) {
      console.error('Failed to load doctors', err);
    }
  };

  const loadTemplates = async () => {
    try {
      const data = await api.getTemplates();
      setTemplates(data);
    } catch (err) {
      console.error('Failed to load templates', err);
    }
  };

  const loadSignatures = async () => {
    try {
      const data = await api.getSignatures();
      setSignatures(data);
    } catch (err) {
      console.error('Failed to load signatures', err);
    }
  };

  const loadDischarge = async () => {
    try {
      setLoadingData(true);
      const data = await api.getDischarge(id);
      setForm({
        patient_code: data.patient_code || '',
        patient_name: data.patient_name || '',
        age: data.age || '',
        sex: data.sex || 'M',
        address: data.address || '',
        phone: data.phone || '',
        admission_date: data.admission_date || '',
        admission_time: data.admission_time || '',
        discharge_date: data.discharge_date || '',
        discharge_time: data.discharge_time || '',
        bed_number: data.bed_number || '',
        consultant_name: data.consultant_name || '',
        ot_date: data.ot_date || '',
        final_diagnosis: data.final_diagnosis || '',
        history: data.history || '',
        investigation: data.investigation || '',
        condition_at_discharge: data.condition_at_discharge || '',
        treatment: data.treatment || '',
        follow_up: data.follow_up || DEFAULT_FOLLOW_UP,
        review_text: data.review_text || 'Review After 7 Days at OPD/ ER SOS.',
      });

      const parsedAdvice = data.advice ? JSON.parse(data.advice) : [''];
      setAdvice(parsedAdvice.length > 0 ? parsedAdvice : ['']);

      const parsedMeds = data.medicines ? JSON.parse(data.medicines) : [emptyMedicine()];
      setMedicines(parsedMeds.length > 0 ? parsedMeds : [emptyMedicine()]);
    } catch (err) {
      alert('Failed to load discharge record');
      navigate('/');
    } finally {
      setLoadingData(false);
    }
  };

  const handleChange = (field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  // Advice handlers
  const handleAdviceChange = (idx, value) => {
    const newAdvice = [...advice];
    newAdvice[idx] = value;
    setAdvice(newAdvice);
  };

  const addAdvice = () => setAdvice([...advice, '']);

  const removeAdvice = (idx) => {
    if (advice.length <= 1) return;
    setAdvice(advice.filter((_, i) => i !== idx));
  };

  // Medicine handlers
  const handleMedicineChange = (idx, field, value) => {
    const newMeds = [...medicines];
    newMeds[idx] = { ...newMeds[idx], [field]: value };
    setMedicines(newMeds);

    if (field === 'drug_name' && value.length > 0) {
      const filtered = MEDICINES_LIST.filter(m =>
        m.toLowerCase().includes(value.toLowerCase())
      ).slice(0, 8);
      setAutoSuggestions(filtered);
      setActiveAutoIdx(idx);
      setHighlightedIdx(-1);
    } else if (field === 'drug_name') {
      setAutoSuggestions([]);
      setActiveAutoIdx(-1);
    }
  };

  const selectSuggestion = (idx, drug) => {
    const newMeds = [...medicines];
    newMeds[idx] = { ...newMeds[idx], drug_name: drug };
    setMedicines(newMeds);
    setAutoSuggestions([]);
    setActiveAutoIdx(-1);
  };

  const addMedicine = () => setMedicines([...medicines, emptyMedicine()]);

  const removeMedicine = (idx) => {
    if (medicines.length <= 1) return;
    setMedicines(medicines.filter((_, i) => i !== idx));
  };

  // Template loading
  const loadTemplate = (templateId) => {
    if (!templateId) return;
    const template = templates.find(t => t.id === parseInt(templateId));
    if (!template) return;

    const data = JSON.parse(template.data);
    if (data.form) {
      setForm(prev => ({ ...prev, ...data.form }));
    }
    if (data.advice) setAdvice(data.advice);
    if (data.medicines) setMedicines(data.medicines);
  };

  // Save as template
  const handleSaveAsTemplate = async () => {
    setTemplateName('');
    setShowTemplateModal(true);
  };

  const confirmSaveTemplate = async () => {
    if (!templateName.trim()) {
      alert('Please enter a template name');
      return;
    }
    try {
      await api.createTemplate(templateName.trim(), { form, advice, medicines });
      alert('Template saved successfully!');
      setShowTemplateModal(false);
      setTemplateName('');
      loadTemplates();
    } catch (err) {
      alert('Failed to save template: ' + err.message);
    }
  };

  // Save discharge
  const handleSave = async (status = 'draft') => {
    if (!form.patient_name.trim()) {
      alert('Patient name is required');
      return;
    }

    setSaving(true);
    try {
      const rmoSig = signatures.find(s => s.id === parseInt(selectedRmoSig));
      const consultantSig = signatures.find(s => s.id === parseInt(selectedConsultantSig));

      const payload = {
        ...form,
        advice: advice.filter(a => a.trim()),
        medicines,
        status,
        rmo_signature: rmoSig ? rmoSig.image_data : null,
        rmo_signature_name: rmoSig ? rmoSig.label : null,
        consultant_signature: consultantSig ? consultantSig.image_data : null,
        consultant_signature_name: consultantSig ? consultantSig.label : null,
      };

      if (isEdit) {
        await api.updateDischarge(id, payload);
      } else {
        const result = await api.createDischarge(payload);
        if (status === 'completed') {
          navigate(`/discharge/${result.id}/preview`);
          return;
        }
      }

      alert(status === 'draft' ? 'Saved as draft!' : 'Discharge saved successfully!');
      
      if (status === 'completed' && isEdit) {
        navigate(`/discharge/${id}/preview`);
      } else if (!isEdit) {
        navigate('/');
      }
    } catch (err) {
      alert('Failed to save: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loadingData) {
    return (
      <>
        <div className="page-header">
          <div><h1>Loading...</h1></div>
        </div>
        <div className="page-body">
          <div className="loading-spinner"><div className="spinner"></div></div>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>{isEdit ? 'Edit Discharge Summary' : 'New Discharge Summary'}</h1>
          <p>Fill in all sections to generate the discharge summary</p>
        </div>
        <div className="page-header-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/')}>
            ← Back
          </button>
        </div>
      </div>

      <div className="page-body">
        {/* Template selector */}
        {templates.length > 0 && (
          <div className="template-selector">
            <label>📋 Load Template:</label>
            <select onChange={(e) => loadTemplate(e.target.value)} id="template-select">
              <option value="">Select a template...</option>
              {templates.map(t => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>
        )}

        {/* SECTION 1: Patient Details */}
        <div className="form-section animate-fade-in">
          <div className="form-section-header">
            <div className="section-icon">👤</div>
            <h3>Section 1: Patient Details</h3>
          </div>
          <div className="form-section-body">
            <div className="form-grid">
              <div className="form-group">
                <label>Patient Code</label>
                <input
                  type="text"
                  value={form.patient_code}
                  onChange={(e) => handleChange('patient_code', e.target.value)}
                  placeholder="e.g. 10661"
                  id="patient-code"
                />
              </div>
              <div className="form-group">
                <label>Patient Name *</label>
                <input
                  type="text"
                  value={form.patient_name}
                  onChange={(e) => handleChange('patient_name', e.target.value)}
                  placeholder="Full name of patient"
                  id="patient-name"
                  required
                />
              </div>
              <div className="form-group">
                <label>Age</label>
                <input
                  type="text"
                  value={form.age}
                  onChange={(e) => handleChange('age', e.target.value)}
                  placeholder="e.g. 11 YRS"
                  id="patient-age"
                />
              </div>
              <div className="form-group">
                <label>Sex</label>
                <select
                  value={form.sex}
                  onChange={(e) => handleChange('sex', e.target.value)}
                  id="patient-sex"
                >
                  <option value="M">Male</option>
                  <option value="F">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="form-group full-width">
                <label>Address</label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => handleChange('address', e.target.value)}
                  placeholder="Full address"
                  id="patient-address"
                />
              </div>
              <div className="form-group">
                <label>Phone</label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => handleChange('phone', e.target.value)}
                  placeholder="Phone number"
                  id="patient-phone"
                />
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 2: Admission Info */}
        <div className="form-section animate-fade-in" style={{ animationDelay: '0.05s' }}>
          <div className="form-section-header">
            <div className="section-icon">🏨</div>
            <h3>Section 2: Admission Information</h3>
          </div>
          <div className="form-section-body">
            <div className="form-grid">
              <div className="form-group">
                <label>Admission Date</label>
                <input
                  type="date"
                  value={form.admission_date}
                  onChange={(e) => handleChange('admission_date', e.target.value)}
                  id="admission-date"
                />
              </div>
              <div className="form-group">
                <label>Admission Time</label>
                <input
                  type="time"
                  value={form.admission_time}
                  onChange={(e) => handleChange('admission_time', e.target.value)}
                  id="admission-time"
                />
              </div>
              <div className="form-group">
                <label>Discharge Date</label>
                <input
                  type="date"
                  value={form.discharge_date}
                  onChange={(e) => handleChange('discharge_date', e.target.value)}
                  id="discharge-date"
                />
              </div>
              <div className="form-group">
                <label>Discharge Time</label>
                <input
                  type="time"
                  value={form.discharge_time}
                  onChange={(e) => handleChange('discharge_time', e.target.value)}
                  id="discharge-time"
                />
              </div>
              <div className="form-group">
                <label>Bed Number</label>
                <input
                  type="text"
                  value={form.bed_number}
                  onChange={(e) => handleChange('bed_number', e.target.value)}
                  placeholder="e.g. GYN-320"
                  id="bed-number"
                />
              </div>
              <div className="form-group">
                <label>OT Date</label>
                <input
                  type="date"
                  value={form.ot_date}
                  onChange={(e) => handleChange('ot_date', e.target.value)}
                  id="ot-date"
                />
              </div>
              <div className="form-group">
                <label>Consultant Name</label>
                <input
                  type="text"
                  value={form.consultant_name}
                  onChange={(e) => handleChange('consultant_name', e.target.value)}
                  placeholder="e.g. DR. SUDIPTA GHOSH"
                  list="doctors-list"
                  id="consultant-name"
                />
                <datalist id="doctors-list">
                  {doctors.map(d => (
                    <option key={d.id} value={d.full_name} />
                  ))}
                </datalist>
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 3: Diagnosis */}
        <div className="form-section animate-fade-in" style={{ animationDelay: '0.1s' }}>
          <div className="form-section-header">
            <div className="section-icon">🔬</div>
            <h3>Section 3: Final Diagnosis</h3>
          </div>
          <div className="form-section-body">
            <div className="form-group full-width">
              <label>Final Diagnosis</label>
              <textarea
                value={form.final_diagnosis}
                onChange={(e) => handleChange('final_diagnosis', e.target.value)}
                placeholder="Enter final diagnosis..."
                rows={3}
                id="final-diagnosis"
              />
            </div>
          </div>
        </div>

        {/* SECTION 4: Clinical Summary */}
        <div className="form-section animate-fade-in" style={{ animationDelay: '0.15s' }}>
          <div className="form-section-header">
            <div className="section-icon">📋</div>
            <h3>Section 4: Clinical Summary</h3>
          </div>
          <div className="form-section-body">
            <div className="form-group" style={{ marginBottom: '20px' }}>
              <label>History</label>
              <textarea
                value={form.history}
                onChange={(e) => handleChange('history', e.target.value)}
                placeholder="Patient history..."
                rows={3}
                id="history"
              />
            </div>
            <div className="form-group" style={{ marginBottom: '20px' }}>
              <label>Investigation</label>
              <textarea
                value={form.investigation}
                onChange={(e) => handleChange('investigation', e.target.value)}
                placeholder="Investigation details..."
                rows={3}
                id="investigation"
              />
            </div>
            <div className="form-group">
              <label>Condition at Discharge</label>
              <textarea
                value={form.condition_at_discharge}
                onChange={(e) => handleChange('condition_at_discharge', e.target.value)}
                placeholder="e.g. PATIENT IS HEMODYNAMICALLY STABLE."
                rows={2}
                id="condition-at-discharge"
              />
            </div>
          </div>
        </div>

        {/* SECTION 5: Treatment */}
        <div className="form-section animate-fade-in" style={{ animationDelay: '0.2s' }}>
          <div className="form-section-header">
            <div className="section-icon">💊</div>
            <h3>Section 5: Treatment / Procedure</h3>
          </div>
          <div className="form-section-body">
            <div className="form-group full-width">
              <label>Procedure / Operation Details</label>
              <textarea
                value={form.treatment}
                onChange={(e) => handleChange('treatment', e.target.value)}
                placeholder="Describe the procedure or operation performed..."
                rows={4}
                id="treatment"
              />
            </div>
          </div>
        </div>

        {/* SECTION 6: Advice */}
        <div className="form-section animate-fade-in" style={{ animationDelay: '0.25s' }}>
          <div className="form-section-header">
            <div className="section-icon">📌</div>
            <h3>Section 6: Advice on Discharge</h3>
          </div>
          <div className="form-section-body">
            <div className="dynamic-list">
              {advice.map((item, idx) => (
                <div key={idx} className="dynamic-list-item">
                  <span style={{ color: 'var(--neutral-400)', fontWeight: 600, fontSize: '0.875rem', minWidth: '20px' }}>
                    •
                  </span>
                  <input
                    type="text"
                    value={item}
                    onChange={(e) => handleAdviceChange(idx, e.target.value)}
                    placeholder={`Advice point ${idx + 1}`}
                    id={`advice-${idx}`}
                  />
                  {advice.length > 1 && (
                    <button className="remove-btn" onClick={() => removeAdvice(idx)} title="Remove">
                      ✕
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                className="add-item-btn"
                onClick={addAdvice}
                id="add-advice-btn"
              >
                <span>➕</span> Add Advice Point
              </button>
            </div>
          </div>
        </div>

        {/* SECTION 7: Medicines Table */}
        <div className="form-section animate-fade-in" style={{ animationDelay: '0.3s' }}>
          <div className="form-section-header">
            <div className="section-icon">💉</div>
            <h3>Section 7: Medicines</h3>
          </div>
          <div className="form-section-body">
            <div className="medicine-table-wrapper">
              <table className="medicine-table">
                <thead>
                  <tr>
                    <th style={{ width: '80px' }}>Type</th>
                    <th style={{ width: '180px' }}>Drug Name</th>
                    <th style={{ width: '90px' }}>Strength</th>
                    <th style={{ width: '90px' }}>Time</th>
                    <th style={{ width: '100px' }}>Route</th>
                    <th style={{ width: '120px' }}>Frequency</th>
                    <th style={{ width: '110px' }}>With Meal</th>
                    <th style={{ width: '100px' }}>Duration</th>
                    <th style={{ width: '40px' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {medicines.map((med, idx) => (
                    <tr key={idx}>
                      <td>
                        <select
                          value={med.type}
                          onChange={(e) => handleMedicineChange(idx, 'type', e.target.value)}
                        >
                          {DRUG_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                        </select>
                      </td>
                      <td>
                        <div className="autocomplete-wrapper">
                          <input
                            type="text"
                            value={med.drug_name}
                            onChange={(e) => handleMedicineChange(idx, 'drug_name', e.target.value)}
                            onBlur={() => setTimeout(() => setActiveAutoIdx(-1), 200)}
                            placeholder="Drug name"
                          />
                          {activeAutoIdx === idx && autoSuggestions.length > 0 && (
                            <div className="autocomplete-dropdown">
                              {autoSuggestions.map((s, si) => (
                                <div
                                  key={si}
                                  className={`autocomplete-option ${si === highlightedIdx ? 'highlighted' : ''}`}
                                  onMouseDown={() => selectSuggestion(idx, s)}
                                >
                                  {s}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </td>
                      <td>
                        <input
                          type="text"
                          value={med.strength}
                          onChange={(e) => handleMedicineChange(idx, 'strength', e.target.value)}
                          placeholder="e.g. 250"
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          value={med.time}
                          onChange={(e) => handleMedicineChange(idx, 'time', e.target.value)}
                          placeholder="e.g. 10 AM"
                        />
                      </td>
                      <td>
                        <select
                          value={med.route}
                          onChange={(e) => handleMedicineChange(idx, 'route', e.target.value)}
                        >
                          {ROUTES.map(r => <option key={r} value={r}>{r}</option>)}
                        </select>
                      </td>
                      <td>
                        <select
                          value={med.frequency}
                          onChange={(e) => handleMedicineChange(idx, 'frequency', e.target.value)}
                        >
                          {FREQUENCIES.map(f => <option key={f} value={f}>{f}</option>)}
                        </select>
                      </td>
                      <td>
                        <select
                          value={med.meal}
                          onChange={(e) => handleMedicineChange(idx, 'meal', e.target.value)}
                        >
                          {MEAL_OPTIONS.map(m => <option key={m} value={m}>{m}</option>)}
                        </select>
                      </td>
                      <td>
                        <select
                          value={med.duration}
                          onChange={(e) => handleMedicineChange(idx, 'duration', e.target.value)}
                        >
                          {DURATION_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}
                        </select>
                      </td>
                      <td>
                        {medicines.length > 1 && (
                          <button className="remove-btn" onClick={() => removeMedicine(idx)} title="Remove">
                            ✕
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button
              type="button"
              className="add-item-btn"
              onClick={addMedicine}
              style={{ marginTop: '16px' }}
              id="add-medicine-btn"
            >
              <span>➕</span> Add Medicine Row
            </button>
          </div>
        </div>

        {/* SECTION 8: Follow-up */}
        <div className="form-section animate-fade-in" style={{ animationDelay: '0.35s' }}>
          <div className="form-section-header">
            <div className="section-icon">📅</div>
            <h3>Section 8: Follow-up Instructions</h3>
          </div>
          <div className="form-section-body">
            <div className="form-group" style={{ marginBottom: '20px' }}>
              <label>Review Text (displayed in blue on PDF)</label>
              <input
                type="text"
                value={form.review_text}
                onChange={(e) => handleChange('review_text', e.target.value)}
                placeholder="e.g. Review After 7 Days at OPD/ ER SOS."
                id="review-text"
              />
            </div>
            <div className="form-group">
              <label>Follow-up Instructions</label>
              <textarea
                value={form.follow_up}
                onChange={(e) => handleChange('follow_up', e.target.value)}
                placeholder="Enter follow-up instructions..."
                rows={6}
                id="follow-up"
              />
            </div>

            {/* Digital Signatures */}
            <div style={{ marginTop: 24, padding: '16px', background: 'var(--primary-50)', borderRadius: 8, border: '1px solid var(--primary-100)' }}>
              <div style={{ fontWeight: 600, fontSize: '0.9375rem', marginBottom: 16, color: 'var(--primary-700)' }}>
                ✍️ Digital Signatures (will appear on PDF)
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label>RMO Signature</label>
                  <select
                    value={selectedRmoSig}
                    onChange={e => setSelectedRmoSig(e.target.value)}
                    id="rmo-sig-select"
                  >
                    <option value="">— No signature —</option>
                    {signatures.filter(s => s.role_type === 'rmo').map(s => (
                      <option key={s.id} value={s.id}>{s.label}</option>
                    ))}
                  </select>
                  {selectedRmoSig && signatures.find(s => s.id === parseInt(selectedRmoSig)) && (
                    <img
                      src={signatures.find(s => s.id === parseInt(selectedRmoSig)).image_data}
                      alt="RMO signature preview"
                      style={{ marginTop: 8, height: 50, border: '1px solid var(--neutral-200)', borderRadius: 4, background: 'white', padding: 4 }}
                    />
                  )}
                  {signatures.filter(s => s.role_type === 'rmo').length === 0 && (
                    <span style={{ fontSize: '0.75rem', color: 'var(--neutral-400)' }}>
                      No RMO signatures saved. <a href="/admin/signatures" target="_blank">Add one →</a>
                    </span>
                  )}
                </div>

                <div className="form-group">
                  <label>MO/Consultant Signature</label>
                  <select
                    value={selectedConsultantSig}
                    onChange={e => setSelectedConsultantSig(e.target.value)}
                    id="consultant-sig-select"
                  >
                    <option value="">— No signature —</option>
                    {signatures.filter(s => s.role_type === 'consultant').map(s => (
                      <option key={s.id} value={s.id}>{s.label}</option>
                    ))}
                  </select>
                  {selectedConsultantSig && signatures.find(s => s.id === parseInt(selectedConsultantSig)) && (
                    <img
                      src={signatures.find(s => s.id === parseInt(selectedConsultantSig)).image_data}
                      alt="Consultant signature preview"
                      style={{ marginTop: 8, height: 50, border: '1px solid var(--neutral-200)', borderRadius: 4, background: 'white', padding: 4 }}
                    />
                  )}
                  {signatures.filter(s => s.role_type === 'consultant').length === 0 && (
                    <span style={{ fontSize: '0.75rem', color: 'var(--neutral-400)' }}>
                      No consultant signatures saved. <a href="/admin/signatures" target="_blank">Add one →</a>
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="form-actions-bar">
          <button
            className="btn btn-secondary"
            onClick={handleSaveAsTemplate}
            id="save-template-btn"
          >
            📋 Save as Template
          </button>
          <button
            className="btn btn-warning"
            onClick={() => handleSave('draft')}
            disabled={saving}
            id="save-draft-btn"
          >
            {saving ? 'Saving...' : '📝 Save as Draft'}
          </button>
          <button
            className="btn btn-success btn-lg"
            onClick={() => handleSave('completed')}
            disabled={saving}
            id="save-complete-btn"
          >
            {saving ? 'Saving...' : '✅ Save & Preview'}
          </button>
        </div>
      </div>

      {/* Template Save Modal */}
      {showTemplateModal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowTemplateModal(false)}>
          <div className="modal-content">
            <div className="modal-header">
              <h2>Save as Template</h2>
              <button className="modal-close" onClick={() => setShowTemplateModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Template Name</label>
                <input
                  type="text"
                  value={templateName}
                  onChange={(e) => setTemplateName(e.target.value)}
                  placeholder="Enter a name for this template"
                  autoFocus
                  onKeyDown={(e) => e.key === 'Enter' && confirmSaveTemplate()}
                  id="template-name-input"
                />
              </div>
              <p style={{ fontSize: '0.8125rem', color: 'var(--neutral-500)', marginTop: '8px' }}>
                This will save the current form data as a reusable template.
              </p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowTemplateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={confirmSaveTemplate} id="confirm-save-template">
                💾 Save Template
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
