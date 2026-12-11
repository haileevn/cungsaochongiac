const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');

const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(__dirname, '..', 'data');
const DB_PATH = path.join(DATA_DIR, 'chuachongiac.db');
const BACKUP_DIR = path.join(DATA_DIR, 'backups');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(BACKUP_DIR, { recursive: true });

let db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function generateQrToken() {
  return crypto.randomBytes(8).toString('hex');
}

function ensureColumn(table, column, definition) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all();
  if (!cols.some(c => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'staff',
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      last_login_at TEXT
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS households (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      address TEXT NOT NULL,
      address_key TEXT UNIQUE NOT NULL,
      head_name TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      register_cung_sao INTEGER NOT NULL DEFAULT 1,
      register_cau_an INTEGER NOT NULL DEFAULT 1,
      register_cau_sieu INTEGER NOT NULL DEFAULT 0,
      source_files TEXT DEFAULT '',
      search_text TEXT DEFAULT '',
      qr_token TEXT,
      deleted_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS buddhists (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      household_id INTEGER NOT NULL REFERENCES households(id) ON DELETE CASCADE,
      full_name TEXT NOT NULL,
      name_key TEXT NOT NULL,
      dharma_name TEXT DEFAULT '',
      gender TEXT NOT NULL DEFAULT 'Nam',
      birth_year INTEGER NOT NULL,
      relation TEXT DEFAULT '',
      register_cung_sao INTEGER NOT NULL DEFAULT 1,
      register_cau_an INTEGER NOT NULL DEFAULT 1,
      quy_y_date TEXT DEFAULT '',
      quy_y_master TEXT DEFAULT '',
      quy_y_temple TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      source_files TEXT DEFAULT '',
      search_text TEXT DEFAULT '',
      deleted_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS cau_sieu_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      household_id INTEGER REFERENCES households(id) ON DELETE SET NULL,
      deceased_name TEXT NOT NULL,
      dharma_name TEXT DEFAULT '',
      gender TEXT NOT NULL DEFAULT 'Nam',
      birth_year INTEGER,
      death_year INTEGER,
      death_date_lunar TEXT DEFAULT '',
      age_at_death INTEGER,
      relation TEXT DEFAULT '',
      petitioner_name TEXT DEFAULT '',
      address TEXT DEFAULT '',
      ritual_year INTEGER NOT NULL DEFAULT 2026,
      ritual_occasion TEXT DEFAULT 'Đầu năm',
      notes TEXT DEFAULT '',
      search_text TEXT DEFAULT '',
      deleted_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS sao_han_rules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      year INTEGER NOT NULL,
      age INTEGER NOT NULL,
      gender TEXT NOT NULL,
      can_chi TEXT NOT NULL,
      sao TEXT NOT NULL,
      han TEXT NOT NULL,
      thang_ky TEXT NOT NULL,
      UNIQUE(year, age, gender)
    );

    CREATE TABLE IF NOT EXISTS import_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT NOT NULL,
      source_year INTEGER NOT NULL,
      total_rows INTEGER NOT NULL DEFAULT 0,
      households_added INTEGER NOT NULL DEFAULT 0,
      buddhists_added INTEGER NOT NULL DEFAULT 0,
      buddhists_updated INTEGER NOT NULL DEFAULT 0,
      imported_by TEXT DEFAULT 'system',
      imported_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS donations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      receipt_no TEXT UNIQUE NOT NULL,
      household_id INTEGER REFERENCES households(id) ON DELETE SET NULL,
      donor_name TEXT NOT NULL,
      address TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      ritual_year INTEGER NOT NULL DEFAULT 2026,
      ritual_type TEXT NOT NULL DEFAULT 'Cúng Sao - Cầu An',
      amount INTEGER NOT NULL DEFAULT 0,
      payment_method TEXT NOT NULL DEFAULT 'Tiền mặt',
      status TEXT NOT NULL DEFAULT 'Đã công đức',
      received_by TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      search_text TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS household_year_status (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      household_id INTEGER NOT NULL REFERENCES households(id) ON DELETE CASCADE,
      year INTEGER NOT NULL,
      registered INTEGER NOT NULL DEFAULT 0,
      paid INTEGER NOT NULL DEFAULT 0,
      so_printed INTEGER NOT NULL DEFAULT 0,
      so_delivered INTEGER NOT NULL DEFAULT 0,
      updated_by TEXT DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      UNIQUE(household_id, year)
    );

    CREATE TABLE IF NOT EXISTS qr_update_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      household_id INTEGER NOT NULL REFERENCES households(id) ON DELETE CASCADE,
      requester_name TEXT NOT NULL,
      requester_phone TEXT DEFAULT '',
      request_type TEXT NOT NULL DEFAULT 'Cập nhật thông tin',
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      reviewed_by TEXT DEFAULT '',
      reviewed_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL DEFAULT 'system',
      full_name TEXT NOT NULL DEFAULT 'Hệ thống',
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id INTEGER,
      summary TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );
  `);

  // Safe migrations for existing databases created before this upgrade
  ensureColumn('households', 'qr_token', 'TEXT');
  ensureColumn('households', 'deleted_at', 'TEXT');
  ensureColumn('buddhists', 'quy_y_date', "TEXT DEFAULT ''");
  ensureColumn('buddhists', 'quy_y_master', "TEXT DEFAULT ''");
  ensureColumn('buddhists', 'quy_y_temple', "TEXT DEFAULT ''");
  ensureColumn('buddhists', 'deleted_at', 'TEXT');
  ensureColumn('cau_sieu_records', 'deleted_at', 'TEXT');

  // Indexes
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_households_search ON households(search_text);
    CREATE INDEX IF NOT EXISTS idx_households_deleted ON households(deleted_at);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_households_qr_token ON households(qr_token) WHERE qr_token IS NOT NULL;
    CREATE INDEX IF NOT EXISTS idx_buddhists_household ON buddhists(household_id);
    CREATE INDEX IF NOT EXISTS idx_buddhists_search ON buddhists(search_text);
    CREATE INDEX IF NOT EXISTS idx_buddhists_deleted ON buddhists(deleted_at);
    CREATE INDEX IF NOT EXISTS idx_buddhists_birth_gender ON buddhists(birth_year, gender);
    CREATE INDEX IF NOT EXISTS idx_buddhists_dedup ON buddhists(household_id, name_key, gender, birth_year);
    CREATE INDEX IF NOT EXISTS idx_causieu_household ON cau_sieu_records(household_id);
    CREATE INDEX IF NOT EXISTS idx_causieu_search ON cau_sieu_records(search_text);
    CREATE INDEX IF NOT EXISTS idx_causieu_deleted ON cau_sieu_records(deleted_at);
    CREATE INDEX IF NOT EXISTS idx_causieu_year ON cau_sieu_records(ritual_year);
    CREATE INDEX IF NOT EXISTS idx_saohan_lookup ON sao_han_rules(year, age, gender);
    CREATE INDEX IF NOT EXISTS idx_donations_year ON donations(ritual_year);
    CREATE INDEX IF NOT EXISTS idx_donations_household ON donations(household_id);
    CREATE INDEX IF NOT EXISTS idx_donations_search ON donations(search_text);
    CREATE INDEX IF NOT EXISTS idx_hys_lookup ON household_year_status(household_id, year);
    CREATE INDEX IF NOT EXISTS idx_qr_req_status ON qr_update_requests(status);
    CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at DESC);
  `);

  // Backfill unique qr_token for all existing households missing one
  const missingQr = db.prepare('SELECT id FROM households WHERE qr_token IS NULL OR qr_token = \'\'').all();
  if (missingQr.length > 0) {
    const upd = db.prepare('UPDATE households SET qr_token = ? WHERE id = ?');
    db.exec('BEGIN TRANSACTION');
    try {
      for (const row of missingQr) {
        upd.run(generateQrToken(), row.id);
      }
      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
  }

  // Seed initial admin account ONLY if database has zero users.
  // Uses ADMIN_USERNAME / ADMIN_PASSWORD env vars; if unset, generates a strong random password once.
  const userCount = db.prepare('SELECT COUNT(*) as c FROM users').get().c;
  if (userCount === 0) {
    const adminUser = (process.env.ADMIN_USERNAME || 'admin').trim().toLowerCase();
    const adminFullName = (process.env.ADMIN_FULL_NAME || 'Quản Trị Chùa Chơn Giác').trim();
    const envPass = process.env.ADMIN_PASSWORD;
    const initialPass = envPass && envPass.length >= 8
      ? envPass
      : crypto.randomBytes(12).toString('base64url');

    db.prepare(
      `INSERT INTO users (username, password_hash, full_name, role) VALUES (?, ?, ?, ?)`
    ).run(adminUser, hashPassword(initialPass), adminFullName, 'admin');

    if (!envPass) {
      console.log('================================================================');
      console.log('[SECURITY] Initial Admin Account Created (database was empty):');
      console.log(`  Username: ${adminUser}`);
      console.log(`  Password: ${initialPass}`);
      console.log('  (Please log in and change this password immediately!)');
      console.log('================================================================');
    } else {
      console.log(`[SECURITY] Initial Admin Account "${adminUser}" seeded from environment.`);
    }
  }
}

function logAudit(user, action, entityType, entityId, summary) {
  try {
    db.prepare(`
      INSERT INTO audit_logs (username, full_name, action, entity_type, entity_id, summary)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      user?.username || 'system',
      user?.full_name || 'Hệ thống',
      action,
      entityType,
      entityId ?? null,
      String(summary || '')
    );
  } catch (_) {}
}

initSchema();

module.exports = {
  db,
  DB_PATH,
  BACKUP_DIR,
  hashPassword,
  verifyPassword,
  generateQrToken,
  logAudit,
};
