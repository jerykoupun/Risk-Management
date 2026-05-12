const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     parseInt(process.env.DB_PORT || '3306'),
  user:     process.env.DB_USER     || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME     || 'siladen_risk_db',
  waitForConnections: true,
  connectionLimit:    10,
  queueLimit:         0,
  charset:            'utf8mb4',
});

// Uji koneksi saat awal berjalan
pool.getConnection()
  .then((conn) => {
    console.log('✅ MySQL connected:', process.env.DB_NAME || 'siladen_risk_db');
    conn.release();
  })
  .catch((err) => {
    console.error('❌ MySQL connection failed:', err.message);
    console.error('   → Pastikan MySQL berjalan dan .env sudah dikonfigurasi');
    process.exit(1);
  });

module.exports = pool;
