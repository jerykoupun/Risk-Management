const express = require('express');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');
const router = express.Router();
const db = require('../db');
const {
  requireRole,
  requireAdmin,
  requireAdminOrAssignedTechnician,
  requireMaintenanceAssigneeOrAdmin,
} = require('../middleware/roleAuth');

const COLS =
  'id, asset_id, scheduled_date, status, notes, priority, assigned_to, assigned_to_user_id, completion_date, completion_notes';

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads', 'maintenance');

function ensureUploadDir() {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    ensureUploadDir();
    cb(null, UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase().slice(0, 10);
    cb(null, `${req.params.id}-${crypto.randomUUID()}${ext || ''}`);
  },
});

const uploadEvidence = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024, files: 10 },
  fileFilter: (_req, file, cb) => {
    if (/^image\//i.test(file.mimetype)) return cb(null, true);
    cb(new Error('Hanya file gambar (image/*) yang diperbolehkan'));
  },
});

async function resolveAssignee(assigned_to_user_id, assigned_to) {
  const raw = assigned_to_user_id;
  const uid =
    raw != null && raw !== ''
      ? parseInt(String(raw), 10)
      : null;
  if (uid != null && !Number.isNaN(uid)) {
    const [rows] = await db.execute(
      'SELECT id, name FROM users WHERE id = ? AND role = ? LIMIT 1',
      [uid, 'technician']
    );
    if (!rows.length) {
      const fallback =
        assigned_to != null && String(assigned_to).trim() !== '' ? String(assigned_to).trim() : null;
      return { uid: null, name: fallback };
    }
    return { uid: rows[0].id, name: rows[0].name };
  }
  const nameOnly =
    assigned_to != null && String(assigned_to).trim() !== '' ? String(assigned_to).trim() : null;
  return { uid: null, name: nameOnly };
}

function evidencePublicUrl(storedFilename) {
  return `/uploads/maintenance/${encodeURIComponent(storedFilename)}`;
}

function mapEvidenceRow(row) {
  return {
    id: row.id,
    maintenance_schedule_id: row.maintenance_schedule_id,
    uploaded_by_user_id: row.uploaded_by_user_id != null ? Number(row.uploaded_by_user_id) : null,
    uploaded_by_name: row.uploaded_by_name || null,
    stored_filename: row.stored_filename,
    original_filename: row.original_filename,
    mime_type: row.mime_type,
    file_size: Number(row.file_size) || 0,
    created_at: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
    url: evidencePublicUrl(row.stored_filename),
  };
}

// ─── Bukti (bukti foto) ───────────────────────────────────────────────────────

router.get('/:id/evidence', requireMaintenanceAssigneeOrAdmin(), async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT e.id, e.maintenance_schedule_id, e.uploaded_by_user_id, e.stored_filename,
              e.original_filename, e.mime_type, e.file_size, e.created_at, u.name AS uploaded_by_name
       FROM maintenance_evidence e
       LEFT JOIN users u ON u.id = e.uploaded_by_user_id
       WHERE e.maintenance_schedule_id = ?
       ORDER BY e.created_at DESC`,
      [req.params.id]
    );
    res.json(rows.map(mapEvidenceRow));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post(
  '/:id/evidence',
  requireMaintenanceAssigneeOrAdmin(),
  (req, res, next) => {
    uploadEvidence.array('files', 10)(req, res, (err) => {
      if (err) return res.status(400).json({ error: err.message || 'Upload gagal' });
      next();
    });
  },
  async (req, res) => {
    const files = req.files || [];
    if (!files.length) return res.status(400).json({ error: 'Tidak ada file (field: files)' });
    const uid = req.user?.id != null ? Number(req.user.id) : null;
    const out = [];
    try {
      for (const f of files) {
        const [result] = await db.execute(
          `INSERT INTO maintenance_evidence
           (maintenance_schedule_id, uploaded_by_user_id, stored_filename, original_filename, mime_type, file_size)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [
            req.params.id,
            Number.isFinite(uid) ? uid : null,
            f.filename,
            String(f.originalname || '').slice(0, 250),
            f.mimetype || 'application/octet-stream',
            f.size || 0,
          ]
        );
        const [rows] = await db.execute(
          `SELECT e.id, e.maintenance_schedule_id, e.uploaded_by_user_id, e.stored_filename,
                  e.original_filename, e.mime_type, e.file_size, e.created_at, u.name AS uploaded_by_name
           FROM maintenance_evidence e
           LEFT JOIN users u ON u.id = e.uploaded_by_user_id
           WHERE e.id = ?`,
          [result.insertId]
        );
        if (rows[0]) out.push(mapEvidenceRow(rows[0]));
      }
      res.status(201).json(out);
    } catch (err) {
      for (const f of files) {
        try {
          fs.unlinkSync(path.join(UPLOAD_DIR, f.filename));
        } catch {
          /* */
        }
      }
      res.status(500).json({ error: err.message });
    }
  }
);

router.delete('/:id/evidence/:evidenceId', requireAdmin, async (req, res) => {
  try {
    const [rows] = await db.execute(
      'SELECT stored_filename FROM maintenance_evidence WHERE id = ? AND maintenance_schedule_id = ?',
      [req.params.evidenceId, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Not found' });
    const fn = rows[0].stored_filename;
    await db.execute('DELETE FROM maintenance_evidence WHERE id = ?', [req.params.evidenceId]);
    try {
      fs.unlinkSync(path.join(UPLOAD_DIR, fn));
    } catch {
      /* */
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Jadwal ───────────────────────────────────────────────────────────────────

router.get('/', requireRole('admin', 'technician'), async (_req, res) => {
  try {
    await db.execute(
      `UPDATE maintenance_schedules
       SET status = 'Overdue'
       WHERE status = 'Pending' AND scheduled_date < CURDATE()`
    );
    const [rows] = await db.execute(`SELECT ${COLS} FROM maintenance_schedules ORDER BY scheduled_date`);
    res.json(rows.map(normalizeRow));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', requireAdmin, async (req, res) => {
  const { asset_id, scheduled_date, status, notes, priority, assigned_to, assigned_to_user_id } = req.body;
  if (!scheduled_date) return res.status(400).json({ error: 'scheduled_date is required' });
  try {
    const { uid, name } = await resolveAssignee(assigned_to_user_id, assigned_to);
    const [result] = await db.execute(
      `INSERT INTO maintenance_schedules
       (asset_id, scheduled_date, status, notes, priority, assigned_to, assigned_to_user_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        asset_id || null,
        scheduled_date,
        status || 'Pending',
        notes || '',
        priority || 'Medium',
        name,
        uid,
      ]
    );
    const [rows] = await db.execute(`SELECT ${COLS} FROM maintenance_schedules WHERE id = ?`, [result.insertId]);
    res.status(201).json(normalizeRow(rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put(
  '/:id',
  requireAdminOrAssignedTechnician({ enforceTechnicianCompletionPayload: true }),
  async (req, res) => {
    const {
      asset_id,
      scheduled_date,
      status,
      notes,
      priority,
      assigned_to,
      assigned_to_user_id,
      completion_date,
      completion_notes,
    } = req.body;
    const n = (v) => (v === undefined ? null : v);
    try {
      let assignPair = null;
      if (assigned_to_user_id !== undefined || assigned_to !== undefined) {
        assignPair = await resolveAssignee(
          assigned_to_user_id !== undefined ? assigned_to_user_id : null,
          assigned_to !== undefined ? assigned_to : null
        );
      }
      await db.execute(
        `UPDATE maintenance_schedules SET
         asset_id              = COALESCE(?, asset_id),
         scheduled_date        = COALESCE(?, scheduled_date),
         status                = COALESCE(?, status),
         notes                 = COALESCE(?, notes),
         priority              = COALESCE(?, priority),
         assigned_to           = COALESCE(?, assigned_to),
         assigned_to_user_id   = COALESCE(?, assigned_to_user_id),
         completion_date       = COALESCE(?, completion_date),
         completion_notes      = COALESCE(?, completion_notes)
       WHERE id = ?`,
        [
          n(asset_id),
          n(scheduled_date),
          n(status),
          n(notes),
          n(priority),
          assignPair ? n(assignPair.name) : n(assigned_to),
          assignPair ? n(assignPair.uid) : n(assigned_to_user_id),
          n(completion_date),
          n(completion_notes),
          req.params.id,
        ]
      );
      const [rows] = await db.execute(`SELECT ${COLS} FROM maintenance_schedules WHERE id = ?`, [req.params.id]);
      if (!rows.length) return res.status(404).json({ error: 'Not found' });
      res.json(normalizeRow(rows[0]));
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

router.patch(
  '/:id/status',
  requireAdminOrAssignedTechnician({ allowTechnicianStatusPatch: true }),
  async (req, res) => {
    const { status } = req.body;
    if (!status) return res.status(400).json({ error: 'status is required' });
    try {
      await db.execute('UPDATE maintenance_schedules SET status = ? WHERE id = ?', [status, req.params.id]);
      const [rows] = await db.execute(`SELECT ${COLS} FROM maintenance_schedules WHERE id = ?`, [req.params.id]);
      if (!rows.length) return res.status(404).json({ error: 'Not found' });
      res.json(normalizeRow(rows[0]));
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const [ev] = await db.execute(
      'SELECT stored_filename FROM maintenance_evidence WHERE maintenance_schedule_id = ?',
      [req.params.id]
    );
    const [result] = await db.execute('DELETE FROM maintenance_schedules WHERE id = ?', [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ error: 'Not found' });
    for (const row of ev) {
      try {
        fs.unlinkSync(path.join(UPLOAD_DIR, row.stored_filename));
      } catch {
        /* */
      }
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

function dateToYMD(v) {
  if (v == null || v === '') return v;
  if (typeof v === 'string') {
    const m = String(v).match(/^(\d{4}-\d{2}-\d{2})/);
    return m ? m[1] : v;
  }
  if (v instanceof Date) {
    const y = v.getFullYear();
    const mo = String(v.getMonth() + 1).padStart(2, '0');
    const da = String(v.getDate()).padStart(2, '0');
    return `${y}-${mo}-${da}`;
  }
  return v;
}

function normalizeRow(row) {
  if (!row) return row;
  const out = { ...row };
  out.scheduled_date = dateToYMD(out.scheduled_date);
  out.completion_date =
    out.completion_date != null && out.completion_date !== '' ? dateToYMD(out.completion_date) : out.completion_date;
  if (out.assigned_to_user_id != null && out.assigned_to_user_id !== '') {
    out.assigned_to_user_id = Number(out.assigned_to_user_id);
  } else {
    out.assigned_to_user_id = null;
  }
  return out;
}

module.exports = router;
