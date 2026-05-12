-- ============================================================
--  Siladen Resort Engineering Risk Dashboard — Skema Database
--  Jalankan: mysql -u root -p < schema.sql
-- ============================================================

CREATE DATABASE IF NOT EXISTS siladen_risk_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE siladen_risk_db;

-- ── Pengguna (Autentikasi) ───────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(255) NOT NULL,
  email         VARCHAR(255) NOT NULL UNIQUE,
  role          ENUM('admin','technician') NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  is_active     TINYINT(1) NOT NULL DEFAULT 1,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ── Aset ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS assets (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(255)                        NOT NULL,
  category    VARCHAR(100)                        NOT NULL DEFAULT '',
  type        ENUM('Tangible','Intangible')        NOT NULL DEFAULT 'Tangible',
  unit_price  DECIMAL(18,2)                       NOT NULL DEFAULT 0,
  quantity    INT                                 NOT NULL DEFAULT 1,
  total_value DECIMAL(18,2) AS (unit_price * quantity) STORED,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ── Kerentanan ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS vulnerabilities (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(255) NOT NULL,
  description TEXT         NOT NULL DEFAULT '',
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ── Ancaman ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS threats (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(255) NOT NULL,
  description TEXT         NOT NULL DEFAULT '',
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ── Kontrol ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS controls (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(255)                        NOT NULL,
  type          ENUM('Preventive','Detective')       NOT NULL DEFAULT 'Preventive',
  cost          DECIMAL(18,2)                       NOT NULL DEFAULT 0,
  effectiveness TINYINT                             NOT NULL DEFAULT 1 COMMENT '1=Rendah, 2=Sedang, 3=Tinggi',
  status        ENUM('Active','Pending','Inactive')  NOT NULL DEFAULT 'Active',
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ── Pivot: Aset ↔ Kerentanan ─────────────────────────────────
CREATE TABLE IF NOT EXISTS asset_vulnerabilities (
  asset_id         INT NOT NULL,
  vulnerability_id INT NOT NULL,
  impact_scale     TINYINT NOT NULL DEFAULT 0 COMMENT '0=Tidak Relevan, 1=Rendah, 2=Sedang, 3=Tinggi',
  PRIMARY KEY (asset_id, vulnerability_id),
  FOREIGN KEY (asset_id)         REFERENCES assets(id)          ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (vulnerability_id) REFERENCES vulnerabilities(id)  ON DELETE CASCADE ON UPDATE CASCADE
);

-- ── Pivot: Kerentanan ↔ Ancaman ──────────────────────────────
CREATE TABLE IF NOT EXISTS vulnerability_threats (
  vulnerability_id INT NOT NULL,
  threat_id        INT NOT NULL,
  likelihood_scale TINYINT NOT NULL DEFAULT 0 COMMENT '0=Tidak Relevan, 1=Rendah, 2=Sedang, 3=Tinggi',
  PRIMARY KEY (vulnerability_id, threat_id),
  FOREIGN KEY (vulnerability_id) REFERENCES vulnerabilities(id) ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (threat_id)        REFERENCES threats(id)         ON DELETE CASCADE ON UPDATE CASCADE
);

-- ── Pivot: Ancaman ↔ Kontrol ─────────────────────────────────
CREATE TABLE IF NOT EXISTS threat_controls (
  threat_id        INT NOT NULL,
  control_id       INT NOT NULL,
  mitigation_scale TINYINT DEFAULT 0 COMMENT '0=Tidak Relevan, 1=Rendah, 2=Sedang, 3=Tinggi',
  PRIMARY KEY (threat_id, control_id),
  FOREIGN KEY (threat_id)  REFERENCES threats(id)  ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (control_id) REFERENCES controls(id) ON DELETE CASCADE ON UPDATE CASCADE
);

-- ── Jadwal Pemeliharaan ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS maintenance_schedules (
  id                    INT AUTO_INCREMENT PRIMARY KEY,
  asset_id              INT,
  scheduled_date        DATE                                    NOT NULL,
  status                ENUM('Pending','Completed','Overdue')   NOT NULL DEFAULT 'Pending',
  notes                 TEXT                                    NOT NULL DEFAULT '',
  priority              ENUM('Low','Medium','High')             NOT NULL DEFAULT 'Medium',
  assigned_to           VARCHAR(255)                                     DEFAULT NULL,
  assigned_to_user_id   INT                                              DEFAULT NULL,
  completion_date       DATE                                             DEFAULT NULL,
  completion_notes      TEXT                                             DEFAULT NULL,
  created_at            TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at            TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE SET NULL ON UPDATE CASCADE,
  FOREIGN KEY (assigned_to_user_id) REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE
);

-- ── Bukti Pemeliharaan (foto bukti) ──────────────────────────
CREATE TABLE IF NOT EXISTS maintenance_evidence (
  id                        INT AUTO_INCREMENT PRIMARY KEY,
  maintenance_schedule_id   INT NOT NULL,
  uploaded_by_user_id       INT NULL,
  stored_filename           VARCHAR(255) NOT NULL,
  original_filename         VARCHAR(255) NOT NULL DEFAULT '',
  mime_type                 VARCHAR(150) NOT NULL DEFAULT '',
  file_size                 INT NOT NULL DEFAULT 0,
  created_at                TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_ms_ev_schedule (maintenance_schedule_id),
  FOREIGN KEY (maintenance_schedule_id) REFERENCES maintenance_schedules(id) ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (uploaded_by_user_id) REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE
);

-- ── Log Audit ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS audit_logs (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  user       VARCHAR(255) NOT NULL,
  action     TEXT         NOT NULL,
  timestamp  TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_timestamp (timestamp)
);
