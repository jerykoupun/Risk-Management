/**
 * Siladen Resort Engineering Risk Dashboard — Backend API
 * ────────────────────────────────────────────────────────
 * Cara menjalankan:
 *   1. cd backend
 *   2. cp .env.example .env  →  isi password MySQL Anda
 *   3. npm install
 *   4. node setup.js          →  buat database + tabel + data awal
 *   5. npm run dev             →  server berjalan di http://localhost:3001
 */
require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const db = require('./db');
const { runMigrations } = require('./migrate');

const app = express();
const PORT = process.env.PORT || 3001;

const maintenanceUploadStatic = path.join(__dirname, 'uploads', 'maintenance');

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors({
  origin: [
    process.env.FRONTEND_URL || 'http://localhost:5173',
    'http://localhost:3000',
    'http://127.0.0.1:5173',
  ],
  methods: ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Admin-Key'],
}));
app.use(express.json());
app.use('/uploads/maintenance', express.static(maintenanceUploadStatic));

// ─── Pencatat Permintaan (dev) ────────────────────────────────────────────────
if (process.env.NODE_ENV !== 'production') {
  app.use((req, _res, next) => {
    console.log(`${new Date().toTimeString().slice(0,8)}  ${req.method.padEnd(6)} ${req.path}`);
    next();
  });
}

// ─── Rute ─────────────────────────────────────────────────────────────────────
app.use('/api/auth',             require('./routes/auth'));
app.use('/api/users',           require('./routes/users'));
app.use('/api/assets',           require('./routes/assets'));
app.use('/api/vulnerabilities',  require('./routes/vulnerabilities'));
app.use('/api/threats',          require('./routes/threats'));
app.use('/api/controls',         require('./routes/controls'));
app.use('/api/mappings',         require('./routes/mappings'));
app.use('/api/maintenance',      require('./routes/maintenance'));
app.use('/api/audit-logs',       require('./routes/audit'));
app.use('/api/reset',            require('./routes/reset'));

// ─── Pemeriksaan Kesehatan ────────────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'Siladen Risk Dashboard API',
    timestamp: new Date().toISOString(),
  });
});

// ─── 404 ──────────────────────────────────────────────────────────────────────
app.use((_req, res) => res.status(404).json({ error: 'Endpoint not found' }));

// ─── Penangan Kesalahan ───────────────────────────────────────────────────────
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

// ─── Mulai ────────────────────────────────────────────────────────────────────
(async () => {
  try {
    const conn = await db.getConnection();
    await runMigrations(conn);
    conn.release();
  } catch (e) {
    console.error('⚠️  Migrasi DB:', e.message);
  }
  app.listen(PORT, () => {
    console.log('');
    console.log('🏝️  Siladen Resort Risk Dashboard — Backend API');
    console.log(`   Running at: http://localhost:${PORT}`);
    console.log(`   Frontend:   ${process.env.FRONTEND_URL || 'http://localhost:5173'}`);
    console.log('');
  });
})();
