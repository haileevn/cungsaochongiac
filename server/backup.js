const fs = require('fs');
const path = require('path');
const { db, DB_PATH, BACKUP_DIR, logAudit } = require('./db');

const MAX_BACKUPS = 30;

function formatStamp(d = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}-${pad(d.getMinutes())}-${pad(d.getSeconds())}`;
}

function formatDateOnly(d = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function listBackups() {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  return fs
    .readdirSync(BACKUP_DIR)
    .filter((f) => f.endsWith('.db'))
    .map((filename) => {
      const fullPath = path.join(BACKUP_DIR, filename);
      const st = fs.statSync(fullPath);
      return {
        filename,
        size: st.size,
        createdAt: st.mtime.toISOString(),
        isAuto: filename.startsWith('auto-'),
      };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function pruneOldAutoBackups() {
  const autos = listBackups().filter((b) => b.isAuto);
  if (autos.length <= MAX_BACKUPS) return;
  for (const old of autos.slice(MAX_BACKUPS)) {
    try {
      fs.unlinkSync(path.join(BACKUP_DIR, old.filename));
    } catch (_) {}
  }
}

function createBackup(prefix = 'manual', user = null) {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const filename =
    prefix === 'auto'
      ? `auto-chuachongiac-${formatDateOnly()}.db`
      : `manual-chuachongiac-${formatStamp()}.db`;
  const targetPath = path.join(BACKUP_DIR, filename);

  // Remove if an auto backup for today already exists (when replacing) or skip
  if (fs.existsSync(targetPath)) {
    fs.unlinkSync(targetPath);
  }

  // Safe consistent snapshot via SQLite VACUUM INTO (works cleanly even in WAL mode!)
  const escaped = targetPath.replace(/'/g, "''");
  db.exec(`VACUUM INTO '${escaped}'`);

  pruneOldAutoBackups();

  const st = fs.statSync(targetPath);
  if (user) {
    logAudit(user, 'backup', 'system', null, `Tạo bản sao lưu dữ liệu: ${filename}`);
  }
  return { filename, size: st.size, createdAt: st.mtime.toISOString(), isAuto: prefix === 'auto' };
}

function ensureDailyAutoBackup() {
  try {
    const todayName = `auto-chuachongiac-${formatDateOnly()}.db`;
    const fullPath = path.join(BACKUP_DIR, todayName);
    if (!fs.existsSync(fullPath)) {
      createBackup('auto', null);
      console.log(`[Backup] Auto daily snapshot created: ${todayName}`);
    }
  } catch (err) {
    console.warn('[Backup] Daily auto backup warning:', err.message);
  }
}

function getSafeBackupPath(filename) {
  const base = path.basename(String(filename || ''));
  if (!/^(auto|manual)-chuachongiac-[0-9_-]+\.db$/.test(base)) {
    return null;
  }
  const full = path.join(BACKUP_DIR, base);
  return fs.existsSync(full) ? full : null;
}

function deleteBackup(filename, user) {
  const full = getSafeBackupPath(filename);
  if (!full) return false;
  fs.unlinkSync(full);
  logAudit(user, 'delete', 'system', null, `Xóa bản sao lưu cũ: ${path.basename(full)}`);
  return true;
}

module.exports = {
  listBackups,
  createBackup,
  ensureDailyAutoBackup,
  getSafeBackupPath,
  deleteBackup,
  DB_PATH,
};
