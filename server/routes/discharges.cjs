const express = require('express');
const db = require('../db.cjs');
const { authenticateToken, requireRole } = require('../middleware/auth.cjs');

const router = express.Router();

// List all discharges (with search)
router.get('/', authenticateToken, (req, res) => {
  try {
    const { search, status } = req.query;
    let query = 'SELECT d.*, u.full_name as created_by_name FROM discharges d LEFT JOIN users u ON d.created_by = u.id';
    const conditions = [];
    const params = [];

    if (search) {
      conditions.push('(d.patient_name LIKE ? OR d.patient_code LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }

    if (status) {
      conditions.push('d.status = ?');
      params.push(status);
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    query += ' ORDER BY d.updated_at DESC';

    const discharges = db.prepare(query).all(...params);
    res.json(discharges);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single discharge
router.get('/:id', authenticateToken, (req, res) => {
  try {
    const discharge = db.prepare(
      'SELECT d.*, u.full_name as created_by_name FROM discharges d LEFT JOIN users u ON d.created_by = u.id WHERE d.id = ?'
    ).get(req.params.id);

    if (!discharge) {
      return res.status(404).json({ error: 'Discharge record not found' });
    }

    res.json(discharge);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create new discharge
router.post('/', authenticateToken, (req, res) => {
  try {
    const {
      patient_code, patient_name, age, sex, address, phone,
      admission_date, admission_time, discharge_date, discharge_time,
      bed_number, consultant_name, ot_date, final_diagnosis,
      history, investigation, condition_at_discharge, treatment,
      advice, medicines, follow_up, review_text, status,
      rmo_signature, rmo_signature_name, consultant_signature, consultant_signature_name
    } = req.body;

    if (!patient_name) {
      return res.status(400).json({ error: 'Patient name is required' });
    }

    const result = db.prepare(`
      INSERT INTO discharges (
        patient_code, patient_name, age, sex, address, phone,
        admission_date, admission_time, discharge_date, discharge_time,
        bed_number, consultant_name, ot_date, final_diagnosis,
        history, investigation, condition_at_discharge, treatment,
        advice, medicines, follow_up, review_text, status, created_by,
        rmo_signature, rmo_signature_name, consultant_signature, consultant_signature_name
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      patient_code || '', patient_name, age || '', sex || '', address || '', phone || '',
      admission_date || '', admission_time || '', discharge_date || '', discharge_time || '',
      bed_number || '', consultant_name || '', ot_date || '', final_diagnosis || '',
      history || '', investigation || '', condition_at_discharge || '', treatment || '',
      JSON.stringify(advice || []), JSON.stringify(medicines || []),
      follow_up || '', review_text || 'Review After 7 Days at OPD/ ER SOS.',
      status || 'draft', req.user.id,
      rmo_signature || null, rmo_signature_name || null,
      consultant_signature || null, consultant_signature_name || null
    );

    res.status(201).json({ id: result.lastInsertRowid, message: 'Discharge record created' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update discharge
router.put('/:id', authenticateToken, (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM discharges WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Discharge record not found' });
    }

    // Staff can only edit their own drafts
    if (req.user.role === 'staff' && existing.created_by !== req.user.id) {
      return res.status(403).json({ error: 'You can only edit your own records' });
    }

    const {
      patient_code, patient_name, age, sex, address, phone,
      admission_date, admission_time, discharge_date, discharge_time,
      bed_number, consultant_name, ot_date, final_diagnosis,
      history, investigation, condition_at_discharge, treatment,
      advice, medicines, follow_up, review_text, status,
      rmo_signature, rmo_signature_name, consultant_signature, consultant_signature_name
    } = req.body;

    db.prepare(`
      UPDATE discharges SET
        patient_code = ?, patient_name = ?, age = ?, sex = ?, address = ?, phone = ?,
        admission_date = ?, admission_time = ?, discharge_date = ?, discharge_time = ?,
        bed_number = ?, consultant_name = ?, ot_date = ?, final_diagnosis = ?,
        history = ?, investigation = ?, condition_at_discharge = ?, treatment = ?,
        advice = ?, medicines = ?, follow_up = ?, review_text = ?, status = ?,
        rmo_signature = ?, rmo_signature_name = ?, consultant_signature = ?, consultant_signature_name = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      patient_code || '', patient_name, age || '', sex || '', address || '', phone || '',
      admission_date || '', admission_time || '', discharge_date || '', discharge_time || '',
      bed_number || '', consultant_name || '', ot_date || '', final_diagnosis || '',
      history || '', investigation || '', condition_at_discharge || '', treatment || '',
      JSON.stringify(advice || []), JSON.stringify(medicines || []),
      follow_up || '', review_text || 'Review After 7 Days at OPD/ ER SOS.',
      status || 'draft',
      rmo_signature || null, rmo_signature_name || null,
      consultant_signature || null, consultant_signature_name || null,
      req.params.id
    );

    res.json({ message: 'Discharge record updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete discharge (admin/doctor only)
router.delete('/:id', authenticateToken, requireRole('admin', 'doctor'), (req, res) => {
  try {
    const result = db.prepare('DELETE FROM discharges WHERE id = ?').run(req.params.id);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Discharge record not found' });
    }

    res.json({ message: 'Discharge record deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
