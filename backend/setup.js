/**
 * setup.js — Buat database, tabel, dan isi data awal (seed)
 * Jalankan sekali: node setup.js
 */
const mysql = require('mysql2/promise');
require('dotenv').config();
const { hashPassword } = require('./utils/password');
const { runMigrations } = require('./migrate');

const DB_NAME = process.env.DB_NAME || 'siladen_risk_db';

async function run() {
  // Connect tanpa database dulu (untuk membuat database)
  const conn = await mysql.createConnection({
    host:     process.env.DB_HOST     || 'localhost',
    port:     parseInt(process.env.DB_PORT || '3306'),
    user:     process.env.DB_USER     || 'root',
    password: process.env.DB_PASSWORD || '',
    charset:  'utf8mb4',
  });

  console.log('🔧 Membuat database...');
  await conn.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await conn.query(`USE \`${DB_NAME}\``);

  // ── Buat Tabel ────────────────────────────────────────────────────────────
  console.log('📋 Membuat tabel...');

  await conn.query(`
    CREATE TABLE IF NOT EXISTS users (
      id            INT AUTO_INCREMENT PRIMARY KEY,
      name          VARCHAR(255) NOT NULL,
      email         VARCHAR(255) NOT NULL UNIQUE,
      role          ENUM('admin','technician') NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      is_active     TINYINT(1) NOT NULL DEFAULT 1,
      created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  await conn.query(`
    CREATE TABLE IF NOT EXISTS assets (
      id          INT AUTO_INCREMENT PRIMARY KEY,
      name        VARCHAR(255) NOT NULL,
      category    VARCHAR(100) NOT NULL DEFAULT '',
      type        ENUM('Tangible','Intangible') NOT NULL DEFAULT 'Tangible',
      unit_price  DECIMAL(18,2) NOT NULL DEFAULT 0,
      quantity    INT NOT NULL DEFAULT 1,
      total_value DECIMAL(18,2) AS (unit_price * quantity) STORED,
      created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  await conn.query(`
    CREATE TABLE IF NOT EXISTS vulnerabilities (
      id          INT AUTO_INCREMENT PRIMARY KEY,
      name        VARCHAR(255) NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  await conn.query(`
    CREATE TABLE IF NOT EXISTS threats (
      id          INT AUTO_INCREMENT PRIMARY KEY,
      name        VARCHAR(255) NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  await conn.query(`
    CREATE TABLE IF NOT EXISTS controls (
      id            INT AUTO_INCREMENT PRIMARY KEY,
      name          VARCHAR(255) NOT NULL,
      type          ENUM('Preventive','Detective') NOT NULL DEFAULT 'Preventive',
      cost          DECIMAL(18,2) NOT NULL DEFAULT 0,
      effectiveness TINYINT NOT NULL DEFAULT 1,
      status        ENUM('Active','Pending','Inactive') NOT NULL DEFAULT 'Active',
      created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  await conn.query(`
    CREATE TABLE IF NOT EXISTS asset_vulnerabilities (
      asset_id         INT NOT NULL,
      vulnerability_id INT NOT NULL,
      impact_scale     TINYINT NOT NULL DEFAULT 0,
      PRIMARY KEY (asset_id, vulnerability_id),
      FOREIGN KEY (asset_id)         REFERENCES assets(id)         ON DELETE CASCADE,
      FOREIGN KEY (vulnerability_id) REFERENCES vulnerabilities(id) ON DELETE CASCADE
    )
  `);

  await conn.query(`
    CREATE TABLE IF NOT EXISTS vulnerability_threats (
      vulnerability_id INT NOT NULL,
      threat_id        INT NOT NULL,
      likelihood_scale TINYINT NOT NULL DEFAULT 0,
      PRIMARY KEY (vulnerability_id, threat_id),
      FOREIGN KEY (vulnerability_id) REFERENCES vulnerabilities(id) ON DELETE CASCADE,
      FOREIGN KEY (threat_id)        REFERENCES threats(id)         ON DELETE CASCADE
    )
  `);

  await conn.query(`
    CREATE TABLE IF NOT EXISTS threat_controls (
      threat_id        INT NOT NULL,
      control_id       INT NOT NULL,
      mitigation_scale TINYINT DEFAULT 0,
      PRIMARY KEY (threat_id, control_id),
      FOREIGN KEY (threat_id)  REFERENCES threats(id)  ON DELETE CASCADE,
      FOREIGN KEY (control_id) REFERENCES controls(id) ON DELETE CASCADE
    )
  `);

  await conn.query(`
    CREATE TABLE IF NOT EXISTS maintenance_schedules (
      id                    INT AUTO_INCREMENT PRIMARY KEY,
      asset_id              INT,
      scheduled_date        DATE NOT NULL,
      status                ENUM('Pending','Completed','Overdue') NOT NULL DEFAULT 'Pending',
      notes                 TEXT NOT NULL DEFAULT '',
      priority              ENUM('Low','Medium','High') NOT NULL DEFAULT 'Medium',
      assigned_to           VARCHAR(255) DEFAULT NULL,
      assigned_to_user_id   INT NULL,
      completion_date       DATE DEFAULT NULL,
      completion_notes      TEXT DEFAULT NULL,
      created_at            TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at            TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE SET NULL,
      FOREIGN KEY (assigned_to_user_id) REFERENCES users(id) ON DELETE SET NULL
    )
  `);

  await conn.query(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id        INT AUTO_INCREMENT PRIMARY KEY,
      user      VARCHAR(255) NOT NULL,
      action    TEXT NOT NULL,
      timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_timestamp (timestamp)
    )
  `);

  // ── Seed Users (selalu upsert) ───────────────────────────────────────────
  const defaultAdminPassword = process.env.ADMIN_PASSWORD || 'password';
  const defaultTechPassword  = process.env.TECH_PASSWORD  || 'password';
  const users = [
    [
      process.env.ADMIN_NAME || 'John Anderson',
      String(process.env.ADMIN_EMAIL || 'admin@siladen.com').toLowerCase(),
      'admin',
      hashPassword(defaultAdminPassword),
    ],
    [
      process.env.TECH_NAME || 'Mike Johnson',
      String(process.env.TECH_EMAIL || 'tech@siladen.com').toLowerCase(),
      'technician',
      hashPassword(defaultTechPassword),
    ],
  ];
  for (const user of users) {
    await conn.execute(
      `INSERT INTO users (name, email, role, password_hash)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         name = VALUES(name),
         role = VALUES(role),
         password_hash = VALUES(password_hash),
         is_active = 1`,
      user
    );
  }

  const [[techRow]] = await conn.execute(
    `SELECT id FROM users WHERE email = ? LIMIT 1`,
    [String(process.env.TECH_EMAIL || 'tech@siladen.com').toLowerCase()]
  );
  const techUserId = techRow?.id ?? null;

  await runMigrations(conn);

  // ── Cek apakah data sudah ada ─────────────────────────────────────────────
  const [rows] = await conn.execute('SELECT COUNT(*) AS cnt FROM assets');
  if (rows[0].cnt > 0) {
    console.log('ℹ️  Data sudah ada, seed dilewati. Gunakan --force untuk reset.');
    await conn.end();
    return;
  }

  // ── Seed Assets ───────────────────────────────────────────────────────────
  console.log('🌱 Mengisi data awal (seed)...');

  const assets = [
    ['AC Unit - Lobby',            'AC Units',   'Tangible',   5000000, 1],
    ['AC Unit - Room 101',         'AC Units',   'Tangible',   5000000, 1],
    ['AC Unit - Room 102',         'AC Units',   'Tangible',   5000000, 1],
    ['AC Unit - Room 103',         'AC Units',   'Tangible',   5000000, 1],
    ['AC Unit - Room 104',         'AC Units',   'Tangible',   5000000, 1],
    ['AC Unit - Room 105',         'AC Units',   'Tangible',   5000000, 1],
    ['AC Unit - Conference Room',  'AC Units',   'Tangible',   5000000, 1],
    ['AC Unit - Restaurant',       'AC Units',   'Tangible',   5000000, 1],
    ['Industrial Refrigerator',    'Kitchen',    'Tangible',  50000000, 1],
    ['Commercial Oven',            'Kitchen',    'Tangible',  30000000, 1],
    ['Dishwasher Industrial',      'Kitchen',    'Tangible',  25000000, 1],
    ['Food Processor',             'Kitchen',    'Tangible',  15000000, 2],
    ['Deep Fryer',                 'Kitchen',    'Tangible',  12000000, 2],
    ['Grill Station',              'Kitchen',    'Tangible',  20000000, 1],
    ['Kitchen Ventilation System', 'Kitchen',    'Tangible',  35000000, 1],
    ['Prep Tables Stainless',      'Kitchen',    'Tangible',   8000000, 3],
    ['Freezer Walk-in',            'Kitchen',    'Tangible',  45000000, 1],
    ['Desktop Computer - Reception','Computer',  'Tangible',  10000000, 1],
    ['Desktop Computer - Admin',   'Computer',   'Tangible',  10000000, 1],
    ['Generator Backup 50kVA',     'Electrical', 'Tangible',  75000000, 1],
    ['Transaction Revenue',        'Revenue',    'Tangible', 105000000, 1],
    ['Data (Liability)',            'Data',       'Tangible', 500000000, 1],
    ['Reputasi',                   'Brand',      'Intangible',100000000, 1],
    ['Kenyamanan Tamu',            'Experience', 'Intangible', 50000000, 1],
    ['Data Pemeliharaan',          'Data',       'Intangible', 20000000, 1],
    ['Human Capital',              'Personnel',  'Intangible',150000000, 1],
  ];
  for (const a of assets) {
    await conn.execute(
      'INSERT INTO assets (name, category, type, unit_price, quantity) VALUES (?, ?, ?, ?, ?)',
      a
    );
  }

  // ── Seed Vulnerabilities ──────────────────────────────────────────────────
  const vulns = [
    ['Aging Components',          'Components nearing end of useful life'],
    ['Lack of Regular Maintenance','Insufficient preventive maintenance schedule'],
    ['Electrical Overload Risk',  'Circuit capacity near maximum load'],
    ['Physical Security Gap',     'Inadequate access control or monitoring'],
    ['Environmental Exposure',    'Exposure to humidity, salt air, or temperature extremes'],
    ['No Backup System',          'Single point of failure without redundancy'],
  ];
  for (const v of vulns) {
    await conn.execute('INSERT INTO vulnerabilities (name, description) VALUES (?, ?)', v);
  }

  // ── Seed Threats ──────────────────────────────────────────────────────────
  const threats = [
    ['Hardware Failure', 'Mechanical or electrical component breakdown'],
    ['Short Circuit',    'Electrical fault causing system damage'],
    ['Theft',            'Unauthorized removal of assets'],
    ['Power Surge',      'Voltage spike damaging electronics'],
    ['Fire Hazard',      'Risk of fire from overheating or electrical fault'],
    ['Corrosion Damage', 'Material degradation from environmental factors'],
  ];
  for (const t of threats) {
    await conn.execute('INSERT INTO threats (name, description) VALUES (?, ?)', t);
  }

  // ── Seed Controls ─────────────────────────────────────────────────────────
  const controls = [
    ['Preventive Maintenance (3-Monthly)', 'Preventive', 15000000, 3, 'Active'],
    ['Asset Insurance Policy',             'Preventive', 25000000, 2, 'Active'],
    ['Data Backup System',                 'Preventive',  8000000, 3, 'Active'],
    ['CCTV Monitoring',                    'Detective',  20000000, 2, 'Active'],
    ['Fire Suppression System',            'Preventive', 50000000, 3, 'Active'],
    ['Voltage Stabilizer/UPS',             'Preventive', 30000000, 3, 'Active'],
    ['Access Control System',              'Detective',  15000000, 2, 'Active'],
    ['Environmental Monitoring',           'Detective',  10000000, 2, 'Pending'],
  ];
  for (const c of controls) {
    await conn.execute(
      'INSERT INTO controls (name, type, cost, effectiveness, status) VALUES (?, ?, ?, ?, ?)',
      c
    );
  }

  // ── Seed Pivot: Asset-Vulnerability ──────────────────────────────────────
  const av = [
    [1,1,2],[2,1,2],[3,1,2],[4,1,2],
    [1,2,3],[5,2,3],[6,2,3],
    [9,5,3],[10,5,3],[11,5,2],
    [10,3,3],[13,3,2],
    [18,6,3],[19,6,3],
    [18,4,2],[19,4,2],
    [20,1,3],
  ];
  for (const [a,v,i] of av) {
    await conn.execute(
      'INSERT INTO asset_vulnerabilities (asset_id, vulnerability_id, impact_scale) VALUES (?, ?, ?)',
      [a, v, i]
    );
  }

  // ── Seed Pivot: Vulnerability-Threat ─────────────────────────────────────
  const vt = [
    [1,1,3],[2,1,3],[3,2,2],[3,5,2],
    [4,3,2],[5,6,2],[5,1,2],[6,4,2],
  ];
  for (const [v,t,l] of vt) {
    await conn.execute(
      'INSERT INTO vulnerability_threats (vulnerability_id, threat_id, likelihood_scale) VALUES (?, ?, ?)',
      [v, t, l]
    );
  }

  // ── Seed Pivot: Threat-Control ────────────────────────────────────────────
  const tc = [
    [1,1,3],[1,2,3],[2,6,3],[2,5,2],
    [3,4,3],[3,7,2],[4,6,3],[4,3,3],
    [5,5,3],[6,8,2],
  ];
  for (const [t,c,m] of tc) {
    await conn.execute(
      'INSERT INTO threat_controls (threat_id, control_id, mitigation_scale) VALUES (?, ?, ?)',
      [t, c, m]
    );
  }

  // ── Seed Maintenance ──────────────────────────────────────────────────────
  const maint = [
    [1,  '2026-04-20','Pending',  'Medium','Mike Johnson','Quarterly AC filter cleaning and coolant check'],
    [2,  '2026-04-22','Pending',  'Low',   'Mike Johnson','Quarterly AC maintenance – Room 101'],
    [9,  '2026-04-18','Overdue',  'High',  'Mike Johnson','Refrigerator compressor inspection'],
    [10, '2026-04-25','Pending',  'Medium','Mike Johnson','Oven heating element check'],
    [20, '2026-04-16','Overdue',  'High',  'Mike Johnson','Generator oil change and load test'],
    [18, '2026-05-01','Pending',  'Low',   'Mike Johnson','Computer hardware diagnostics and cleaning'],
  ];
  for (const [aid, sd, st, pr, at, nt] of maint) {
    await conn.execute(
      'INSERT INTO maintenance_schedules (asset_id, scheduled_date, status, priority, assigned_to, assigned_to_user_id, notes) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [aid, sd, st, pr, at, techUserId, nt]
    );
  }

  console.log('✅ Setup selesai! Database dan data awal sudah siap.');
  await conn.end();
}

run().catch((err) => {
  console.error('❌ Setup gagal:', err.message);
  process.exit(1);
});
