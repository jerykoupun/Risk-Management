const express = require('express');
const router  = express.Router();
const db      = require('../db');
const { requireRole, requireAdmin } = require('../middleware/roleAuth');

router.get('/', requireRole('admin', 'technician'), async (_req, res) => {
  try {
    const [rows] = await db.execute('SELECT id, name, description FROM vulnerabilities ORDER BY id');
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/', requireAdmin, async (req, res) => {
  const { name, description } = req.body;
  if (!name) return res.status(400).json({ error: 'name is required' });
  try {
    const [result] = await db.execute(
      'INSERT INTO vulnerabilities (name, description) VALUES (?, ?)',
      [name, description || '']
    );
    const [rows] = await db.execute('SELECT id, name, description FROM vulnerabilities WHERE id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/:id', requireAdmin, async (req, res) => {
  const { name, description } = req.body;
  try {
    await db.execute(
      'UPDATE vulnerabilities SET name = COALESCE(?, name), description = COALESCE(?, description) WHERE id = ?',
      [name, description, req.params.id]
    );
    const [rows] = await db.execute('SELECT id, name, description FROM vulnerabilities WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Not found' });
    res.json(rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const [result] = await db.execute('DELETE FROM vulnerabilities WHERE id = ?', [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ error: 'Not found' });
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
