/**
 * Migrasi ringan saat awal berjalan / setup — menambah kolom & tabel tanpa menghapus data.
 */
const path = require('path');
const fs = require('fs');

async function runMigrations(db) {
  try {
    const [cols] = await db.execute(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'maintenance_schedules' AND COLUMN_NAME = 'assigned_to_user_id'`
    );
    if (!cols.length) {
      await db.execute(
        `ALTER TABLE maintenance_schedules ADD COLUMN assigned_to_user_id INT NULL AFTER assigned_to`
      );
      await db.execute(
        `ALTER TABLE maintenance_schedules ADD CONSTRAINT fk_ms_assigned_user FOREIGN KEY (assigned_to_user_id) REFERENCES users(id) ON DELETE SET NULL`
      );
    }
  } catch (e) {
    console.warn('[migrate] maintenance_schedules.assigned_to_user_id:', e.message);
  }

  try {
    await db.execute(`
      CREATE TABLE IF NOT EXISTS maintenance_evidence (
        id                        INT AUTO_INCREMENT PRIMARY KEY,
        maintenance_schedule_id INT NOT NULL,
        uploaded_by_user_id       INT NULL,
        stored_filename           VARCHAR(255) NOT NULL,
        original_filename         VARCHAR(255) NOT NULL DEFAULT '',
        mime_type                 VARCHAR(150) NOT NULL DEFAULT '',
        file_size                 INT NOT NULL DEFAULT 0,
        created_at                TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_ms_ev_schedule (maintenance_schedule_id),
        CONSTRAINT fk_ms_ev_schedule FOREIGN KEY (maintenance_schedule_id) REFERENCES maintenance_schedules(id) ON DELETE CASCADE,
        CONSTRAINT fk_ms_ev_user FOREIGN KEY (uploaded_by_user_id) REFERENCES users(id) ON DELETE SET NULL
      )
    `);
  } catch (e) {
    console.warn('[migrate] maintenance_evidence:', e.message);
  }

  try {
    await db.execute(`
      UPDATE maintenance_schedules ms
      INNER JOIN users u ON u.name = ms.assigned_to AND u.role = 'technician'
      SET ms.assigned_to_user_id = u.id
      WHERE ms.assigned_to_user_id IS NULL AND ms.assigned_to IS NOT NULL AND ms.assigned_to != ''
    `);
  } catch {
    /* abaikan */
  }

  const dir = path.join(__dirname, 'uploads', 'maintenance');
  fs.mkdirSync(dir, { recursive: true });
}

module.exports = { runMigrations };
