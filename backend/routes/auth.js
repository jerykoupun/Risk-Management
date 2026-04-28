const express = require('express');
const router = express.Router();
const db = require('../db');
const { verifyPassword } = require('../utils/password');
const { issueToken } = require('../utils/token');
const { requireRole } = require('../middleware/roleAuth');

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'email and password are required' });
  }

  try {
    const [rows] = await db.execute(
      'SELECT id, name, email, role, password_hash, is_active FROM users WHERE email = ? LIMIT 1',
      [String(email).toLowerCase()]
    );
    if (!rows.length) return res.status(401).json({ error: 'Invalid credentials' });

    const user = rows[0];
    if (!user.is_active) return res.status(403).json({ error: 'Account is inactive' });

    const ok = verifyPassword(String(password), user.password_hash);
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' });

    const publicUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    };

    const token = issueToken(publicUser);
    res.json({ token, user: publicUser });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/me', requireRole('admin', 'technician'), async (req, res) => {
  res.json({
    user: {
      id: req.user.id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
    },
  });
});

module.exports = router;
