const express = require('express');
const router  = express.Router();
const db      = require('../db');
const { requireRole, requireAdmin } = require('../middleware/roleAuth');

router.get('/', requireRole('admin', 'technician'), async (_req, res) => {
  try {
    const [rows] = await db.execute(
      'SELECT id, name, type, cost, effectiveness, status FROM controls ORDER BY id'
    );
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/', requireAdmin, async (req, res) => {
  const { name, type, cost, effectiveness, status } = req.body;
  if (!name) return res.status(400).json({ error: 'name is required' });
  try {
    const [result] = await db.execute(
      'INSERT INTO controls (name, type, cost, effectiveness, status) VALUES (?, ?, ?, ?, ?)',
      [name, type || 'Preventive', cost || 0, effectiveness || 1, status || 'Active']
    );
    const [rows] = await db.execute(
      'SELECT id, name, type, cost, effectiveness, status FROM controls WHERE id = ?',
      [result.insertId]
    );
    res.status(201).json(rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/:id', requireAdmin, async (req, res) => {
  const { name, type, cost, effectiveness, status } = req.body;
  try {
    await db.execute(
      `UPDATE controls SET
         name          = COALESCE(?, name),
         type          = COALESCE(?, type),
         cost          = COALESCE(?, cost),
         effectiveness = COALESCE(?, effectiveness),
         status        = COALESCE(?, status)
       WHERE id = ?`,
      [name, type, cost, effectiveness, status, req.params.id]
    );
    const [rows] = await db.execute(
      'SELECT id, name, type, cost, effectiveness, status FROM controls WHERE id = ?',
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Not found' });
    res.json(rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const [result] = await db.execute('DELETE FROM controls WHERE id = ?', [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ error: 'Not found' });
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
