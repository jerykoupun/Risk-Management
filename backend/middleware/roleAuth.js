const db = require('../db');
const { verifyToken } = require('../utils/token');

function extractBearerToken(req) {
  const auth = req.headers.authorization || '';
  const [scheme, token] = auth.split(' ');
  if (!scheme || !token || scheme.toLowerCase() !== 'bearer') return null;
  return token.trim();
}

function requireAuth(req, res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) return res.status(401).json({ error: 'Unauthorized: missing bearer token' });
    const payload = verifyToken(token);
    req.user = {
      id: payload.sub,
      name: payload.name,
      email: payload.email,
      role: payload.role,
    };
    next();
  } catch {
    res.status(401).json({ error: 'Unauthorized: invalid token' });
  }
}

function requireRole(...allowedRoles) {
  const normalizedAllowed = allowedRoles.map((r) => String(r).toLowerCase());
  return (req, res, next) => {
    requireAuth(req, res, () => {
      const role = String(req.user?.role || '').toLowerCase();
      if (!normalizedAllowed.includes(role)) {
        return res.status(403).json({ error: 'Forbidden: insufficient role' });
      }
      next();
    });
  };
}

const requireAdmin = requireRole('admin');

function technicianOwnsMaintenanceRow(row, reqUser) {
  const userId = Number(reqUser?.id);
  const userName = String(reqUser?.name || '').trim();
  const uid = row.assigned_to_user_id != null ? Number(row.assigned_to_user_id) : null;
  if (uid != null && !Number.isNaN(uid) && uid === userId) return true;
  const assignedTo = String(row.assigned_to || '').trim();
  return Boolean(assignedTo && userName && assignedTo === userName);
}

function requireAdminOrAssignedTechnician(options = {}) {
  const {
    enforceTechnicianCompletionPayload = false,
    allowTechnicianStatusPatch = false,
  } = options;

  return async (req, res, next) => {
    requireAuth(req, res, async () => {
      const role = String(req.user?.role || '').toLowerCase();
      if (role === 'admin') return next();
      if (role !== 'technician') {
        return res.status(403).json({ error: 'Forbidden: insufficient role' });
      }

      const userName = String(req.user?.name || '').trim();
      if (!userName) {
        return res.status(403).json({ error: 'Forbidden: missing technician identity' });
      }

      try {
        const [rows] = await db.execute(
          'SELECT id, assigned_to, assigned_to_user_id FROM maintenance_schedules WHERE id = ?',
          [req.params.id]
        );
        if (!rows.length) return res.status(404).json({ error: 'Not found' });

        if (!technicianOwnsMaintenanceRow(rows[0], req.user)) {
          return res.status(403).json({ error: 'Forbidden: task is not assigned to this technician' });
        }

        if (enforceTechnicianCompletionPayload) {
          const body = req.body || {};
          const allowedKeys = new Set(['status', 'completion_date', 'completion_notes']);
          const receivedKeys = Object.keys(body);
          const invalidKey = receivedKeys.find((k) => !allowedKeys.has(k));
          if (invalidKey) {
            return res.status(403).json({ error: 'Forbidden: technician cannot edit schedule fields' });
          }
          if (String(body.status || '') !== 'Completed') {
            return res.status(403).json({ error: 'Forbidden: technician can only set status to Completed' });
          }
        }

        if (allowTechnicianStatusPatch) {
          const nextStatus = String((req.body || {}).status || '');
          if (nextStatus !== 'Completed') {
            return res.status(403).json({ error: 'Forbidden: technician can only set status to Completed' });
          }
        }

        next();
      } catch (err) {
        res.status(500).json({ error: err.message });
      }
    });
  };
}

/** Upload / lihat bukti: admin atau teknisi yang ditugaskan (user id atau nama legacy). */
function requireMaintenanceAssigneeOrAdmin() {
  return async (req, res, next) => {
    requireAuth(req, res, async () => {
      const role = String(req.user?.role || '').toLowerCase();
      if (role === 'admin') return next();
      if (role !== 'technician') {
        return res.status(403).json({ error: 'Forbidden: insufficient role' });
      }
      const userName = String(req.user?.name || '').trim();
      if (!userName) {
        return res.status(403).json({ error: 'Forbidden: missing technician identity' });
      }
      try {
        const [rows] = await db.execute(
          'SELECT assigned_to, assigned_to_user_id FROM maintenance_schedules WHERE id = ?',
          [req.params.id]
        );
        if (!rows.length) return res.status(404).json({ error: 'Not found' });
        if (!technicianOwnsMaintenanceRow(rows[0], req.user)) {
          return res.status(403).json({ error: 'Forbidden: task is not assigned to this technician' });
        }
        next();
      } catch (err) {
        res.status(500).json({ error: err.message });
      }
    });
  };
}

module.exports = {
  requireAuth,
  requireRole,
  requireAdmin,
  requireAdminOrAssignedTechnician,
  requireMaintenanceAssigneeOrAdmin,
};
