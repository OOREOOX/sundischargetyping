const express = require('express');
const db = require('../db.cjs');
const { authenticateToken } = require('../middleware/auth.cjs');

const router = express.Router();

// List all signatures
router.get('/', authenticateToken, (req, res) => {
  try {
    const sigs = db.prepare(
      'SELECT s.*, u.full_name as created_by_name FROM signatures s LEFT JOIN users u ON s.created_by = u.id ORDER BY s.role_type, s.label'
    ).all();
    res.json(sigs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create signature
router.post('/', authenticateToken, (req, res) => {
  try {
    const { label, role_type, image_data } = req.body;
    if (!label || !role_type || !image_data) {
      return res.status(400).json({ error: 'label, role_type and image_data are required' });
    }
    const result = db.prepare(
      'INSERT INTO signatures (label, role_type, image_data, created_by) VALUES (?, ?, ?, ?)'
    ).run(label, role_type, image_data, req.user.id);
    res.status(201).json({ id: result.lastInsertRowid, message: 'Signature saved' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete signature
router.delete('/:id', authenticateToken, (req, res) => {
  try {
    const result = db.prepare('DELETE FROM signatures WHERE id = ?').run(req.params.id);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Signature not found' });
    }
    res.json({ message: 'Signature deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
