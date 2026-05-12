const express = require('express');
const router  = express.Router();
const db      = require('../db');
const { requireRole, requireAdmin } = require('../middleware/roleAuth');

// Ambil daftar aset
router.get('/', requireRole('admin', 'technician'), async (req, res) => {
  try {
    const [rows] = await db.execute(
      'SELECT id, name, category, type, unit_price, quantity, total_value FROM assets ORDER BY id'
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Ambil aset berdasarkan ID
router.get('/:id', requireRole('admin', 'technician'), async (req, res) => {
  try {
    const [rows] = await db.execute(
      'SELECT id, name, category, type, unit_price, quantity, total_value FROM assets WHERE id = ?',
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Asset not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Buat aset baru
router.post('/', requireAdmin, async (req, res) => {
  const { name, category, type, unit_price, quantity } = req.body;
  if (!name) return res.status(400).json({ error: 'name is required' });
  try {
    const [result] = await db.execute(
      'INSERT INTO assets (name, category, type, unit_price, quantity) VALUES (?, ?, ?, ?, ?)',
      [name, category || '', type || 'Tangible', unit_price || 0, quantity || 1]
    );
    const [rows] = await db.execute(
      'SELECT id, name, category, type, unit_price, quantity, total_value FROM assets WHERE id = ?',
      [result.insertId]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Perbarui aset berdasarkan ID
router.put('/:id', requireAdmin, async (req, res) => {
  const { name, category, type, unit_price, quantity } = req.body;
  try {
    await db.execute(
      `UPDATE assets SET
         name       = COALESCE(?, name),
         category   = COALESCE(?, category),
         type       = COALESCE(?, type),
         unit_price = COALESCE(?, unit_price),
         quantity   = COALESCE(?, quantity)
       WHERE id = ?`,
      [name, category, type, unit_price, quantity, req.params.id]
    );
    const [rows] = await db.execute(
      'SELECT id, name, category, type, unit_price, quantity, total_value FROM assets WHERE id = ?',
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Asset not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Hapus aset berdasarkan ID
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const [result] = await db.execute('DELETE FROM assets WHERE id = ?', [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ error: 'Asset not found' });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
