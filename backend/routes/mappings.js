const express = require('express');
const router  = express.Router();
const db      = require('../db');
const { requireRole, requireAdmin } = require('../middleware/roleAuth');

// ─── Asset ↔ Vulnerability ────────────────────────────────────────────────────

router.get('/asset-vulnerabilities', requireRole('admin', 'technician'), async (_req, res) => {
  try {
    const [rows] = await db.execute(
      'SELECT asset_id, vulnerability_id, impact_scale FROM asset_vulnerabilities'
    );
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/asset-vulnerabilities', requireAdmin, async (req, res) => {
  const { asset_id, vulnerability_id, impact_scale = 1 } = req.body;
  try {
    await db.execute(
      `INSERT INTO asset_vulnerabilities (asset_id, vulnerability_id, impact_scale)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE impact_scale = VALUES(impact_scale)`,
      [asset_id, vulnerability_id, impact_scale]
    );
    res.json({ asset_id, vulnerability_id, impact_scale });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/asset-vulnerabilities/:assetId/:vulnId', requireAdmin, async (req, res) => {
  try {
    await db.execute(
      'DELETE FROM asset_vulnerabilities WHERE asset_id = ? AND vulnerability_id = ?',
      [req.params.assetId, req.params.vulnId]
    );
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ─── Vulnerability ↔ Threat ───────────────────────────────────────────────────

router.get('/vulnerability-threats', requireRole('admin', 'technician'), async (_req, res) => {
  try {
    const [rows] = await db.execute(
      'SELECT vulnerability_id, threat_id, likelihood_scale FROM vulnerability_threats'
    );
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/vulnerability-threats', requireAdmin, async (req, res) => {
  const { vulnerability_id, threat_id, likelihood_scale = 1 } = req.body;
  try {
    await db.execute(
      `INSERT INTO vulnerability_threats (vulnerability_id, threat_id, likelihood_scale)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE likelihood_scale = VALUES(likelihood_scale)`,
      [vulnerability_id, threat_id, likelihood_scale]
    );
    res.json({ vulnerability_id, threat_id, likelihood_scale });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/vulnerability-threats/:vulnId/:threatId', requireAdmin, async (req, res) => {
  try {
    await db.execute(
      'DELETE FROM vulnerability_threats WHERE vulnerability_id = ? AND threat_id = ?',
      [req.params.vulnId, req.params.threatId]
    );
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ─── Threat ↔ Control ─────────────────────────────────────────────────────────

router.get('/threat-controls', requireRole('admin', 'technician'), async (_req, res) => {
  try {
    const [rows] = await db.execute(
      'SELECT threat_id, control_id, mitigation_scale FROM threat_controls'
    );
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/threat-controls', requireAdmin, async (req, res) => {
  const { threat_id, control_id, mitigation_scale = 1 } = req.body;
  try {
    await db.execute(
      `INSERT INTO threat_controls (threat_id, control_id, mitigation_scale)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE mitigation_scale = VALUES(mitigation_scale)`,
      [threat_id, control_id, mitigation_scale]
    );
    res.json({ threat_id, control_id, mitigation_scale });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/threat-controls/:threatId/:controlId', requireAdmin, async (req, res) => {
  try {
    await db.execute(
      'DELETE FROM threat_controls WHERE threat_id = ? AND control_id = ?',
      [req.params.threatId, req.params.controlId]
    );
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
