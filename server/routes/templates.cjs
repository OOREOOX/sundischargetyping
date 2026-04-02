const express = require('express');
const db = require('../db.cjs');
const { authenticateToken, requireRole } = require('../middleware/auth.cjs');

const router = express.Router();

// List all templates
router.get('/', authenticateToken, (req, res) => {
  try {
    const templates = db.prepare(
      'SELECT t.*, u.full_name as created_by_name FROM templates t LEFT JOIN users u ON t.created_by = u.id ORDER BY t.created_at DESC'
    ).all();
    res.json(templates);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create template (all authenticated users)
router.post('/', authenticateToken, (req, res) => {
  try {
    const { name, data } = req.body;
    
    if (!name || !data) {
      return res.status(400).json({ error: 'Template name and data are required' });
    }

    const result = db.prepare(
      'INSERT INTO templates (name, data, created_by) VALUES (?, ?, ?)'
    ).run(name, JSON.stringify(data), req.user.id);

    res.status(201).json({ id: result.lastInsertRowid, message: 'Template created' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete template (admin only)
router.delete('/:id', authenticateToken, requireRole('admin'), (req, res) => {
  try {
    const result = db.prepare('DELETE FROM templates WHERE id = ?').run(req.params.id);
    
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Template not found' });
    }

    res.json({ message: 'Template deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
