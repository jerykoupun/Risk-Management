const express = require('express');
const router  = express.Router();
const db      = require('../db');
const { requireRole } = require('../middleware/roleAuth');

// GET /api/audit-logs?limit=100
router.get('/', requireRole('admin', 'technician'), async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit || '200'), 500);
  try {
    const [rows] = await db.execute(
      'SELECT id, user, action, timestamp FROM audit_logs ORDER BY timestamp DESC LIMIT ?',
      [limit]
    );
    res.json(rows.map(r => ({ ...r, timestamp: r.timestamp instanceof Date ? r.timestamp.toISOString() : r.timestamp })));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/audit-logs
router.post('/', requireRole('admin', 'technician'), async (req, res) => {
  const { action } = req.body;
  const actor = req.user?.name;
  if (!actor || !action) return res.status(400).json({ error: 'action is required' });
  try {
    const [result] = await db.execute('INSERT INTO audit_logs (user, action) VALUES (?, ?)', [actor, action]);
    res.status(201).json({ id: result.insertId, user: actor, action, timestamp: new Date().toISOString() });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
