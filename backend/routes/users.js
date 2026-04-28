const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireAdmin } = require('../middleware/roleAuth');

// Daftar teknisi untuk dropdown penugasan (hanya admin)
router.get('/technicians', requireAdmin, async (_req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT id, name, email FROM users WHERE role = 'technician' AND is_active = 1 ORDER BY name`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
