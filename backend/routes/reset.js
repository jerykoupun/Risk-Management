/**
 * POST /api/reset
 * Hapus semua data dan jalankan ulang seed (khusus admin via token auth)
 */
const express = require('express');
const router  = express.Router();
const db      = require('../db');
const { requireAdmin } = require('../middleware/roleAuth');

router.post('/', requireAdmin, async (req, res) => {
  try {
    // Urutan penting: pivot dulu, lalu entitas
    await db.execute('DELETE FROM audit_logs');
    await db.execute('DELETE FROM maintenance_evidence');
    await db.execute('DELETE FROM maintenance_schedules');
    await db.execute('DELETE FROM threat_controls');
    await db.execute('DELETE FROM vulnerability_threats');
    await db.execute('DELETE FROM asset_vulnerabilities');
    await db.execute('DELETE FROM controls');
    await db.execute('DELETE FROM threats');
    await db.execute('DELETE FROM vulnerabilities');
    await db.execute('DELETE FROM assets');

    // Atur ulang AUTO_INCREMENT
    for (const t of ['assets','vulnerabilities','threats','controls','maintenance_evidence','maintenance_schedules','audit_logs']) {
      await db.execute(`ALTER TABLE \`${t}\` AUTO_INCREMENT = 1`);
    }

    res.json({ success: true, message: 'Semua data telah dihapus. Jalankan node setup.js untuk mengisi ulang.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
