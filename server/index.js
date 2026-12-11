const express = require('express');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');
const { db, hashPassword, verifyPassword, generateQrToken, logAudit } = require('./db');
const { stripAccents, cleanSpaces, normalizeGender, canonicalAddressKey, extractHouseNumber } = require('./vni');
const { computeSaoHanForAge, classifySaoSeverity, getCanChi } = require('./saoHan');
const { computeFullTuVi } = require('./tuvi');
const { importMdbBuffer, rebuildHouseholdSearchText, ensureSaoHanYear } = require('./importer');
const { registerExtraRoutes, ensureHouseholdQrToken } = require('./routesExtras');
const { ensureDailyAutoBackup } = require('./backup');
const {
  hashSessionToken,
  isSecureRequest,
  securityHeaders,
  createRateLimiter,
  csrfGuard,
  safeCsvCell,
  validateMdbBuffer,
} = require('./security');

const app = express();
const PORT = Number(process.env.PORT) || 3005;
const COOKIE_NAME = 'cg_session';
const SESSION_DAYS = 7;

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(securityHeaders);
app.use(express.json({ limit: '2mb' }));

const apiGeneralLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 400,
  message: 'Hệ thống đang nhận quá nhiều yêu cầu. Vui lòng thử lại sau giây lát.',
});

const loginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Quá nhiều lần đăng nhập sai. Vui lòng chờ 15 phút rồi thử lại.',
});

app.use('/api', apiGeneralLimiter);
app.use('/api', csrfGuard);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 },
});

// --- Cookie & Auth Helpers ---
function parseCookies(req) {
  const header = req.headers.cookie || '';
  const cookies = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    cookies[k] = decodeURIComponent(v);
  }
  return cookies;
}

function buildCookieHeader(req, tokenValue, maxAgeSec) {
  const parts = [
    `${COOKIE_NAME}=${tokenValue}`,
    'HttpOnly',
    'Path=/',
    'SameSite=Lax',
    `Max-Age=${maxAgeSec}`,
  ];
  if (isSecureRequest(req)) parts.push('Secure');
  return parts.join('; ');
}

function getSessionUser(req) {
  const cookies = parseCookies(req);
  const rawToken = cookies[COOKIE_NAME];
  if (!rawToken) return null;
  const tokenHash = hashSessionToken(rawToken);
  const row = db.prepare(`
    SELECT u.id, u.username, u.full_name, u.role, u.is_active, s.expires_at
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token = ?
  `).get(tokenHash);
  if (!row || !row.is_active) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(tokenHash);
    return null;
  }
  return { id: row.id, username: row.username, full_name: row.full_name, role: row.role, tokenHash };
}

function requireAuth(req, res, next) {
  const user = getSessionUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Vui lòng đăng nhập để tiếp tục.' });
  }
  req.user = user;
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Chỉ quản trị viên mới có quyền thực hiện thao tác này.' });
  }
  next();
}

// --- Sao Han Lookup Cache per request/year ---
function getSaoHanMap(year) {
  ensureSaoHanYear(year);
  const rows = db.prepare('SELECT age, gender, can_chi, sao, han, thang_ky FROM sao_han_rules WHERE year = ?').all(year);
  const map = new Map();
  for (const r of rows) {
    map.set(`${r.age}:${r.gender}`, r);
  }
  return map;
}

function enrichBuddhist(row, year, saoMap) {
  const age = year - Number(row.birth_year) + 1;
  let rule = saoMap.get(`${age}:${row.gender}`);
  if (!rule) {
    rule = computeSaoHanForAge(year, Math.max(1, age), row.gender);
  }
  return {
    ...row,
    age,
    can_chi: rule.can_chi || getCanChi(row.birth_year),
    sao: rule.sao,
    han: rule.han,
    thang_ky: rule.thang_ky,
    sao_level: classifySaoSeverity(rule.sao),
  };
}

// --- Health Check ---
app.get('/api/health', (req, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

// --- Auth Endpoints ---
app.post('/api/auth/login', loginLimiter, (req, res) => {
  const username = cleanSpaces(req.body?.username || '').toLowerCase();
  const password = String(req.body?.password || '');

  if (!username || !password) {
    return res.status(400).json({ error: 'Vui lòng nhập tên đăng nhập và mật khẩu.' });
  }

  const user = db.prepare('SELECT * FROM users WHERE lower(username) = ?').get(username);
  if (!user || !user.is_active || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: 'Tên đăng nhập hoặc mật khẩu không đúng.' });
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000).toISOString();

  db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)').run(tokenHash, user.id, expiresAt);
  db.prepare("UPDATE users SET last_login_at = datetime('now', 'localtime') WHERE id = ?").run(user.id);
  logAudit(user, 'login', 'user', user.id, `Đăng nhập hệ thống (@${user.username})`);

  res.setHeader('Set-Cookie', buildCookieHeader(req, rawToken, SESSION_DAYS * 86400));
  res.json({
    user: {
      id: user.id,
      username: user.username,
      full_name: user.full_name,
      role: user.role,
    },
  });
});

app.post('/api/auth/logout', (req, res) => {
  const cookies = parseCookies(req);
  if (cookies[COOKIE_NAME]) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(hashSessionToken(cookies[COOKIE_NAME]));
  }
  res.setHeader('Set-Cookie', buildCookieHeader(req, '', 0));
  res.json({ ok: true });
});

app.get('/api/auth/me', (req, res) => {
  const user = getSessionUser(req);
  if (!user) return res.status(401).json({ error: 'Chưa đăng nhập.' });
  res.json({
    user: {
      id: user.id,
      username: user.username,
      full_name: user.full_name,
      role: user.role,
    },
  });
});

app.post('/api/auth/change-password', requireAuth, (req, res) => {
  const currentPassword = String(req.body?.currentPassword || '');
  const newPassword = String(req.body?.newPassword || '');
  if (newPassword.length < 8) {
    return res.status(400).json({ error: 'Mật khẩu mới phải có ít nhất 8 ký tự.' });
  }
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (!verifyPassword(currentPassword, user.password_hash)) {
    return res.status(400).json({ error: 'Mật khẩu hiện tại không đúng.' });
  }
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(newPassword), req.user.id);
  // Invalidate all other active sessions for this user
  db.prepare('DELETE FROM sessions WHERE user_id = ? AND token != ?').run(req.user.id, req.user.tokenHash);
  logAudit(req.user, 'update', 'user', req.user.id, 'Đổi mật khẩu tài khoản cá nhân');
  res.json({ ok: true, message: 'Đổi mật khẩu thành công.' });
});

// --- User Management (Admin only) ---
app.get('/api/users', requireAuth, requireAdmin, (req, res) => {
  const rows = db.prepare(
    'SELECT id, username, full_name, role, is_active, created_at, last_login_at FROM users ORDER BY id ASC'
  ).all();
  res.json({ users: rows });
});

app.post('/api/users', requireAuth, requireAdmin, (req, res) => {
  const username = cleanSpaces(req.body?.username || '').toLowerCase();
  const fullName = cleanSpaces(req.body?.full_name || '');
  const password = String(req.body?.password || '');
  const role = req.body?.role === 'admin' ? 'admin' : 'staff';

  if (!username || !/^[a-z0-9._-]{3,32}$/.test(username)) {
    return res.status(400).json({ error: 'Tên đăng nhập từ 3-32 ký tự (chữ thường, số, ., _, -).' });
  }
  if (!fullName) return res.status(400).json({ error: 'Vui lòng nhập họ tên.' });
  if (password.length < 8) return res.status(400).json({ error: 'Mật khẩu phải có ít nhất 8 ký tự.' });

  const exists = db.prepare('SELECT id FROM users WHERE lower(username) = ?').get(username);
  if (exists) return res.status(409).json({ error: 'Tên đăng nhập đã tồn tại.' });

  const info = db.prepare(
    'INSERT INTO users (username, password_hash, full_name, role) VALUES (?, ?, ?, ?)'
  ).run(username, hashPassword(password), fullName, role);

  res.status(201).json({ id: Number(info.lastInsertRowid), username, full_name: fullName, role });
});

app.put('/api/users/:id', requireAuth, requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Không tìm thấy tài khoản.' });

  const fullName = cleanSpaces(req.body?.full_name ?? existing.full_name);
  const role = req.body?.role === 'admin' ? 'admin' : 'staff';
  const isActive = req.body?.is_active !== undefined ? (req.body.is_active ? 1 : 0) : existing.is_active;

  if (id === req.user.id && !isActive) {
    return res.status(400).json({ error: 'Không thể tự khóa tài khoản đang đăng nhập.' });
  }

  db.prepare('UPDATE users SET full_name = ?, role = ?, is_active = ? WHERE id = ?').run(fullName, role, isActive, id);
  if (req.body?.password && String(req.body.password).length >= 8) {
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(String(req.body.password)), id);
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(id);
  }
  if (!isActive) {
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(id);
  }
  logAudit(req.user, 'update', 'user', id, `Cập nhật tài khoản @${existing.username} (active=${isActive})`);
  res.json({ ok: true });
});

app.delete('/api/users/:id', requireAuth, requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  if (id === req.user.id) {
    return res.status(400).json({ error: 'Không thể tự xóa tài khoản đang đăng nhập.' });
  }
  db.prepare('DELETE FROM users WHERE id = ?').run(id);
  res.json({ ok: true });
});

// --- Stats / Dashboard ---
app.get('/api/stats', requireAuth, (req, res) => {
  const year = Number(req.query.year) || 2026;
  const saoMap = getSaoHanMap(year);

  const totalHouseholds = db.prepare('SELECT COUNT(*) as c FROM households WHERE deleted_at IS NULL').get().c;
  const totalBuddhists = db.prepare('SELECT COUNT(*) as c FROM buddhists b JOIN households h ON h.id = b.household_id WHERE b.deleted_at IS NULL AND h.deleted_at IS NULL').get().c;
  const totalCungSao = db.prepare('SELECT COUNT(*) as c FROM buddhists b JOIN households h ON h.id = b.household_id WHERE b.deleted_at IS NULL AND h.deleted_at IS NULL AND b.register_cung_sao = 1').get().c;
  const totalCauAn = db.prepare('SELECT COUNT(*) as c FROM buddhists b JOIN households h ON h.id = b.household_id WHERE b.deleted_at IS NULL AND h.deleted_at IS NULL AND b.register_cau_an = 1').get().c;
  const totalCauSieu = db.prepare('SELECT COUNT(*) as c FROM cau_sieu_records WHERE deleted_at IS NULL').get().c;
  const totalCauSieuYear = db.prepare('SELECT COUNT(*) as c FROM cau_sieu_records WHERE deleted_at IS NULL AND ritual_year = ?').get(year).c;
  const pendingQrRequests = db.prepare("SELECT COUNT(*) as c FROM qr_update_requests WHERE status = 'pending'").get().c;
  const totalDonationsYear = db.prepare('SELECT COALESCE(SUM(amount), 0) as s FROM donations WHERE ritual_year = ?').get(year).s;
  const trashCount =
    db.prepare('SELECT COUNT(*) as c FROM households WHERE deleted_at IS NOT NULL').get().c +
    db.prepare('SELECT COUNT(*) as c FROM buddhists b JOIN households h ON h.id = b.household_id WHERE b.deleted_at IS NOT NULL AND h.deleted_at IS NULL').get().c +
    db.prepare('SELECT COUNT(*) as c FROM cau_sieu_records WHERE deleted_at IS NOT NULL').get().c;

  const genderRows = db.prepare('SELECT b.gender, COUNT(*) as count FROM buddhists b JOIN households h ON h.id = b.household_id WHERE b.deleted_at IS NULL AND h.deleted_at IS NULL GROUP BY b.gender').all();

  // Compute star distribution for the selected year
  const ageGenderCounts = db.prepare(
    'SELECT b.birth_year, b.gender, COUNT(*) as count FROM buddhists b JOIN households h ON h.id = b.household_id WHERE b.deleted_at IS NULL AND h.deleted_at IS NULL AND b.register_cung_sao = 1 GROUP BY b.birth_year, b.gender'
  ).all();

  const saoBreakdownMap = new Map();
  let badStarCount = 0;
  let cungCanCount = 0;

  for (const row of ageGenderCounts) {
    const age = year - Number(row.birth_year) + 1;
    const rule = saoMap.get(`${age}:${row.gender}`) || computeSaoHanForAge(year, Math.max(1, age), row.gender);
    const saoName = rule.sao || 'Không Có';
    const level = classifySaoSeverity(saoName);
    if (level === 'bad') badStarCount += row.count;
    if (level === 'cungcan') cungCanCount += row.count;
    const prev = saoBreakdownMap.get(saoName) || { sao: saoName, level, count: 0 };
    prev.count += row.count;
    saoBreakdownMap.set(saoName, prev);
  }

  const saoBreakdown = [...saoBreakdownMap.values()].sort((a, b) => b.count - a.count);
  const availableYears = db.prepare('SELECT DISTINCT year FROM sao_han_rules ORDER BY year DESC').all().map(r => r.year);
  const importLogs = db.prepare('SELECT * FROM import_logs ORDER BY id DESC LIMIT 10').all();

  res.json({
    year,
    yearCanChi: getCanChi(year),
    totalHouseholds,
    totalBuddhists,
    totalCungSao,
    totalCauAn,
    totalCauSieu,
    totalCauSieuYear,
    badStarCount,
    cungCanCount,
    pendingQrRequests,
    totalDonationsYear,
    trashCount,
    genderBreakdown: genderRows,
    saoBreakdown,
    availableYears,
    importLogs,
  });
});

// --- Households API ---
app.get('/api/households', requireAuth, (req, res) => {
  const year = Number(req.query.year) || 2026;
  const q = stripAccents(req.query.q || '');
  const ritual = req.query.ritual || 'all';
  const source = cleanSpaces(req.query.source || '');
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(10, Number(req.query.limit) || 25));
  const offset = (page - 1) * limit;

  const where = ['h.deleted_at IS NULL'];
  const params = [];

  if (q) {
    const tokens = q.split(' ').filter(Boolean);
    for (const t of tokens) {
      where.push('h.search_text LIKE ?');
      params.push(`%${t}%`);
    }
  }
  if (ritual === 'cung_sao') where.push('h.register_cung_sao = 1');
  else if (ritual === 'cau_an') where.push('h.register_cau_an = 1');
  else if (ritual === 'cau_sieu') {
    where.push('(h.register_cau_sieu = 1 OR EXISTS (SELECT 1 FROM cau_sieu_records cs WHERE cs.household_id = h.id AND cs.deleted_at IS NULL))');
  }
  if (source) {
    where.push('h.source_files LIKE ?');
    params.push(`%${source}%`);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const total = db.prepare(`SELECT COUNT(*) as c FROM households h ${whereSql}`).get(...params).c;
  const rows = db.prepare(`
    SELECT
      h.*,
      (SELECT COUNT(*) FROM buddhists b WHERE b.household_id = h.id AND b.deleted_at IS NULL) as member_count,
      (SELECT COUNT(*) FROM cau_sieu_records cs WHERE cs.household_id = h.id AND cs.deleted_at IS NULL) as cau_sieu_count,
      COALESCE(hys.registered, 0) as year_registered,
      COALESCE(hys.paid, 0) as year_paid,
      COALESCE(hys.so_printed, 0) as year_so_printed,
      COALESCE(hys.so_delivered, 0) as year_so_delivered
    FROM households h
    LEFT JOIN household_year_status hys ON hys.household_id = h.id AND hys.year = ?
    ${whereSql}
    ORDER BY h.updated_at DESC, h.id DESC
    LIMIT ? OFFSET ?
  `).all(year, ...params, limit, offset);

  res.json({
    year,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    items: rows,
  });
});

// Helper: compute duplicate household groups across 3 modes
function computeDuplicateGroups() {
  const households = db.prepare(`
    SELECT
      h.id, h.address, h.address_key, h.head_name, h.phone, h.notes,
      h.source_files, h.register_cung_sao, h.register_cau_an, h.register_cau_sieu,
      (SELECT COUNT(*) FROM buddhists b WHERE b.household_id = h.id AND b.deleted_at IS NULL) as member_count,
      (SELECT COUNT(*) FROM cau_sieu_records cs WHERE cs.household_id = h.id AND cs.deleted_at IS NULL) as cau_sieu_count
    FROM households h
    WHERE h.deleted_at IS NULL
    ORDER BY h.address ASC
  `).all();

  // Fetch sample member names per household in one fast pass
  const allMembers = db.prepare('SELECT household_id, full_name, name_key FROM buddhists WHERE deleted_at IS NULL ORDER BY id ASC').all();
  const membersByHh = new Map();
  const nameKeysByHh = new Map();
  for (const m of allMembers) {
    if (!membersByHh.has(m.household_id)) {
      membersByHh.set(m.household_id, []);
      nameKeysByHh.set(m.household_id, new Set());
    }
    const list = membersByHh.get(m.household_id);
    if (list.length < 5) list.push(m.full_name);
    nameKeysByHh.get(m.household_id).add(m.name_key);
  }

  const enriched = households.map(h => ({
    ...h,
    canon_key: canonicalAddressKey(h.address),
    house_number: extractHouseNumber(h.address),
    head_key: stripAccents(h.head_name || ''),
    phone_key: (h.phone || '').replace(/\D+/g, ''),
    sample_members: membersByHh.get(h.id) || [],
  }));

  function buildGroups(map, keyLabelFn) {
    const groups = [];
    for (const [key, items] of map.entries()) {
      if (items.length < 2) continue;
      // Count overlapping member names across the group
      const seen = new Set();
      let overlapCount = 0;
      for (const h of items) {
        const set = nameKeysByHh.get(h.id) || new Set();
        for (const nk of set) {
          if (seen.has(nk)) overlapCount++;
          else seen.add(nk);
        }
      }
      // Sort items in group: largest member_count first (recommended target to keep)
      items.sort((a, b) => b.member_count - a.member_count || a.id - b.id);
      groups.push({
        key,
        label: keyLabelFn(key, items),
        count: items.length,
        overlapCount,
        households: items.map(({ canon_key, head_key, phone_key, ...rest }) => rest),
      });
    }
    groups.sort((a, b) => b.overlapCount - a.overlapCount || b.count - a.count || a.label.localeCompare(b.label, 'vi'));
    return groups;
  }

  // Mode 1: Canonical address (same normalized street address)
  const byAddress = new Map();
  for (const h of enriched) {
    if (!h.canon_key) continue;
    if (!byAddress.has(h.canon_key)) byAddress.set(h.canon_key, []);
    byAddress.get(h.canon_key).push(h);
  }

  // Mode 2: Same leading house number (at least 2 chars or with slash, e.g. "1040/61", "14/4", "222")
  // To avoid noisy single-digit numbers across different districts, require slash OR >= 3 digits OR shared area word
  const byHouseNum = new Map();
  for (const h of enriched) {
    const hn = h.house_number;
    if (!hn) continue;
    const isSpecific = hn.includes('/') || /\d{3,}/.test(hn);
    if (!isSpecific) continue;
    if (!byHouseNum.has(hn)) byHouseNum.set(hn, []);
    byHouseNum.get(hn).push(h);
  }

  // Mode 3: Same Head Name (full name >= 2 words) or Same Phone (>= 8 digits)
  const byHeadOrPhone = new Map();
  for (const h of enriched) {
    if (h.phone_key.length >= 8) {
      const k = `phone:${h.phone_key}`;
      if (!byHeadOrPhone.has(k)) byHeadOrPhone.set(k, []);
      byHeadOrPhone.get(k).push(h);
    }
    if (h.head_key && h.head_key.split(' ').length >= 2) {
      const k = `head:${h.head_key}`;
      if (!byHeadOrPhone.has(k)) byHeadOrPhone.set(k, []);
      byHeadOrPhone.get(k).push(h);
    }
  }

  return {
    address: buildGroups(byAddress, (_, items) => items[0].address),
    house_number: buildGroups(byHouseNum, (k) => `Số nhà ${k.toUpperCase()}`),
    head_name: buildGroups(byHeadOrPhone, (k, items) =>
      k.startsWith('phone:') ? `SĐT ${items[0].phone}` : `Gia chủ: ${items[0].head_name}`
    ),
  };
}

// Real-time duplicate check / dropdown suggestions when typing a new household address
app.get('/api/households/check-duplicate', requireAuth, (req, res) => {
  const address = cleanSpaces(req.query.address || '');
  const headName = cleanSpaces(req.query.head_name || '');
  const phone = cleanSpaces(req.query.phone || '');
  const excludeId = req.query.excludeId ? Number(req.query.excludeId) : null;

  const addrCanon = canonicalAddressKey(address);
  const addrStrip = stripAccents(address);
  const houseNum = extractHouseNumber(address);
  const headStrip = stripAccents(headName);
  const phoneDigits = phone.replace(/\D+/g, '');

  if (addrStrip.length < 2 && headStrip.length < 2 && phoneDigits.length < 4) {
    return res.json({ matches: [], hasExactMatch: false });
  }

  const all = db.prepare(`
    SELECT
      h.id, h.address, h.address_key, h.head_name, h.phone, h.source_files,
      (SELECT COUNT(*) FROM buddhists b WHERE b.household_id = h.id AND b.deleted_at IS NULL) as member_count,
      (SELECT COUNT(*) FROM cau_sieu_records cs WHERE cs.household_id = h.id AND cs.deleted_at IS NULL) as cau_sieu_count
    FROM households h
    WHERE h.deleted_at IS NULL
  `).all();

  const addrTokens = addrCanon.split(' ').filter(t => t.length >= 2);
  const scored = [];

  for (const h of all) {
    if (excludeId && h.id === excludeId) continue;
    const hCanon = canonicalAddressKey(h.address);
    const hNum = extractHouseNumber(h.address);
    const hHead = stripAccents(h.head_name || '');
    const hPhone = (h.phone || '').replace(/\D+/g, '');

    let score = 0;
    let matchType = '';
    let matchLabel = '';

    // 1. Exact or canonical address match
    if (addrCanon && hCanon === addrCanon) {
      score = 100;
      matchType = 'exact';
      matchLabel = 'Trùng khớp địa chỉ';
    } else if (houseNum && hNum === houseNum && (houseNum.includes('/') || /\d{2,}/.test(houseNum))) {
      // Same house number! Boost higher if street/area tokens also overlap
      let tokenOverlap = 0;
      for (const tok of addrTokens) {
        if (tok !== houseNum && hCanon.includes(tok)) tokenOverlap++;
      }
      score = 80 + Math.min(15, tokenOverlap * 5);
      matchType = 'house_number';
      matchLabel = `Trùng số nhà ${houseNum.toUpperCase()}`;
    } else if (addrStrip.length >= 3 && (h.address_key.includes(addrStrip) || hCanon.includes(addrCanon))) {
      score = 70;
      matchType = 'similar_address';
      matchLabel = 'Địa chỉ tương tự';
    } else if (addrTokens.length >= 2) {
      let matchedTokens = 0;
      for (const tok of addrTokens) {
        if (hCanon.includes(tok)) matchedTokens++;
      }
      const ratio = matchedTokens / addrTokens.length;
      if (ratio >= 0.75 && matchedTokens >= 2) {
        score = Math.round(50 + ratio * 20);
        matchType = 'similar_address';
        matchLabel = 'Địa chỉ gần giống';
      }
    }

    // Check phone match
    if (phoneDigits.length >= 6 && hPhone && hPhone.includes(phoneDigits)) {
      if (score < 90) {
        score = 90;
        matchType = 'phone';
        matchLabel = 'Trùng số điện thoại';
      }
    }

    // Check head name match
    if (headStrip.length >= 3 && hHead && hHead.includes(headStrip)) {
      if (score < 65) {
        score = 65;
        matchType = 'head_name';
        matchLabel = 'Trùng tên gia chủ';
      }
    }

    if (score > 0) {
      scored.push({
        id: h.id,
        address: h.address,
        head_name: h.head_name,
        phone: h.phone,
        source_files: h.source_files,
        member_count: h.member_count,
        cau_sieu_count: h.cau_sieu_count,
        score,
        match_type: matchType,
        match_label: matchLabel,
      });
    }
  }

  scored.sort((a, b) => b.score - a.score || b.member_count - a.member_count);
  const top = scored.slice(0, 10);

  // Attach first 4 member names for each match
  const memberStmt = db.prepare('SELECT full_name FROM buddhists WHERE household_id = ? ORDER BY id ASC LIMIT 4');
  for (const item of top) {
    item.sample_members = memberStmt.all(item.id).map(m => m.full_name);
  }

  res.json({
    matches: top,
    hasExactMatch: top.some(m => m.match_type === 'exact'),
  });
});

// List duplicate household groups (address / house_number / head_name)
app.get('/api/households/duplicates', requireAuth, (req, res) => {
  const mode = ['address', 'house_number', 'head_name'].includes(req.query.mode) ? req.query.mode : 'address';
  const q = stripAccents(req.query.q || '');
  const allModes = computeDuplicateGroups();

  let groups = allModes[mode];
  if (q) {
    const tokens = q.split(' ').filter(Boolean);
    groups = groups.filter(g => {
      const hay = stripAccents(
        `${g.label} ${g.households.map(h => `${h.address} ${h.head_name} ${h.phone} ${h.sample_members.join(' ')}`).join(' ')}`
      );
      return tokens.every(t => hay.includes(t));
    });
  }

  res.json({
    mode,
    counts: {
      address: allModes.address.length,
      house_number: allModes.house_number.length,
      head_name: allModes.head_name.length,
    },
    totalGroups: groups.length,
    groups,
  });
});

// Safely merge one or more duplicate households into a chosen target household
app.post('/api/households/merge', requireAuth, (req, res) => {
  const targetId = Number(req.body?.targetId);
  const sourceIds = Array.isArray(req.body?.sourceIds)
    ? [...new Set(req.body.sourceIds.map(Number).filter(id => id && id !== targetId))]
    : [];

  if (!targetId || sourceIds.length === 0) {
    return res.status(400).json({ error: 'Vui lòng chọn hộ chính và ít nhất 1 hộ trùng để gộp.' });
  }

  const target = db.prepare('SELECT * FROM households WHERE id = ?').get(targetId);
  if (!target) return res.status(404).json({ error: 'Không tìm thấy hộ gia đình chính.' });

  let membersMoved = 0;
  let membersDeduped = 0;
  let cauSieuMoved = 0;

  db.exec('BEGIN TRANSACTION');
  try {
    let phone = target.phone || '';
    let headName = target.head_name || '';
    let notes = target.notes || '';
    let regSao = target.register_cung_sao;
    let regAn = target.register_cau_an;
    let regSieu = target.register_cau_sieu;
    const sourcesSet = new Set(
      String(target.source_files || '').split(',').map(s => s.trim()).filter(Boolean)
    );

    const existingTargetMembers = db.prepare('SELECT * FROM buddhists WHERE household_id = ?').all(targetId);

    for (const srcId of sourceIds) {
      const src = db.prepare('SELECT * FROM households WHERE id = ?').get(srcId);
      if (!src) continue;

      if (!phone && src.phone) phone = src.phone;
      if (!headName && src.head_name) headName = src.head_name;
      if (src.notes && !notes.includes(src.notes)) {
        notes = notes ? `${notes} | ${src.notes}` : src.notes;
      }
      if (src.register_cung_sao) regSao = 1;
      if (src.register_cau_an) regAn = 1;
      if (src.register_cau_sieu) regSieu = 1;
      for (const tag of String(src.source_files || '').split(',').map(s => s.trim()).filter(Boolean)) {
        sourcesSet.add(tag);
      }

      // Move buddhists, deduplicating members already present in targetId
      const srcMembers = db.prepare('SELECT * FROM buddhists WHERE household_id = ?').all(srcId);
      for (const m of srcMembers) {
        const dup = existingTargetMembers.find(
          tm => tm.name_key === m.name_key && tm.gender === m.gender && Math.abs(tm.birth_year - m.birth_year) <= 1
        );
        if (dup) {
          // Merge optional metadata into existing member, then remove duplicate
          const mergedDharma = dup.dharma_name || m.dharma_name || '';
          const mergedRel = dup.relation || m.relation || '';
          const mergedNotes = dup.notes || m.notes || '';
          const mTags = new Set(
            `${dup.source_files || ''},${m.source_files || ''}`.split(',').map(s => s.trim()).filter(Boolean)
          );
          db.prepare(`
            UPDATE buddhists SET
              dharma_name = ?, relation = ?, notes = ?,
              register_cung_sao = MAX(register_cung_sao, ?),
              register_cau_an = MAX(register_cau_an, ?),
              source_files = ?,
              updated_at = datetime('now', 'localtime')
            WHERE id = ?
          `).run(mergedDharma, mergedRel, mergedNotes, m.register_cung_sao, m.register_cau_an, [...mTags].join(', '), dup.id);
          db.prepare('DELETE FROM buddhists WHERE id = ?').run(m.id);
          membersDeduped++;
        } else {
          const newSearch = stripAccents(
            `${m.full_name} ${m.dharma_name || ''} ${target.address} ${phone} ${m.birth_year} ${m.gender} ${m.notes || ''}`
          );
          db.prepare(`
            UPDATE buddhists SET
              household_id = ?, search_text = ?, updated_at = datetime('now', 'localtime')
            WHERE id = ?
          `).run(targetId, newSearch, m.id);
          existingTargetMembers.push({ ...m, household_id: targetId });
          membersMoved++;
        }
      }

      // Move Cầu Siêu records
      const csInfo = db.prepare(`
        UPDATE cau_sieu_records SET
          household_id = ?,
          address = CASE WHEN address = '' THEN ? ELSE address END,
          updated_at = datetime('now', 'localtime')
        WHERE household_id = ?
      `).run(targetId, target.address, srcId);
      cauSieuMoved += Number(csInfo.changes || 0);

      // Delete merged duplicate household
      db.prepare('DELETE FROM households WHERE id = ?').run(srcId);
    }

    db.prepare(`
      UPDATE households SET
        head_name = ?, phone = ?, notes = ?,
        register_cung_sao = ?, register_cau_an = ?, register_cau_sieu = ?,
        source_files = ?, updated_at = datetime('now', 'localtime')
      WHERE id = ?
    `).run(headName, phone, notes, regSao, regAn, regSieu, [...sourcesSet].join(', '), targetId);

    rebuildHouseholdSearchText(targetId);
    db.exec('COMMIT');
    logAudit(
      req.user,
      'merge',
      'household',
      targetId,
      `Gộp ${sourceIds.length} hộ trùng vào "${target.address}" (+${membersMoved} thành viên, gộp ${membersDeduped} trùng)`
    );
  } catch (err) {
    db.exec('ROLLBACK');
    return res.status(500).json({ error: `Lỗi khi gộp hộ gia đình: ${err.message}` });
  }

  res.json({
    ok: true,
    targetId,
    mergedCount: sourceIds.length,
    membersMoved,
    membersDeduped,
    cauSieuMoved,
  });
});

app.get('/api/households/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const year = Number(req.query.year) || 2026;
  const household = db.prepare('SELECT * FROM households WHERE id = ? AND deleted_at IS NULL').get(id);
  if (!household) return res.status(404).json({ error: 'Không tìm thấy hộ gia đình.' });

  household.qr_token = ensureHouseholdQrToken(id);
  const saoMap = getSaoHanMap(year);
  const membersRaw = db.prepare(
    'SELECT * FROM buddhists WHERE household_id = ? AND deleted_at IS NULL ORDER BY birth_year ASC, id ASC'
  ).all(id);
  const members = membersRaw.map(m => enrichBuddhist(m, year, saoMap));
  const cauSieu = db.prepare(
    'SELECT * FROM cau_sieu_records WHERE household_id = ? AND deleted_at IS NULL ORDER BY ritual_year DESC, id DESC'
  ).all(id);
  const yearStatus = db.prepare(
    'SELECT * FROM household_year_status WHERE household_id = ? AND year = ?'
  ).get(id, year) || { registered: 0, paid: 0, so_printed: 0, so_delivered: 0 };
  const donations = db.prepare(
    'SELECT * FROM donations WHERE household_id = ? ORDER BY id DESC LIMIT 20'
  ).all(id);

  res.json({
    year,
    yearCanChi: getCanChi(year),
    household,
    yearStatus,
    donations,
    members,
    cauSieu,
  });
});

app.post('/api/households', requireAuth, (req, res) => {
  const address = cleanSpaces(req.body?.address || '');
  if (!address) return res.status(400).json({ error: 'Vui lòng nhập địa chỉ hộ gia đình.' });

  const addressKey = stripAccents(address);
  const existing = db.prepare('SELECT id, address FROM households WHERE address_key = ? AND deleted_at IS NULL').get(addressKey);
  if (existing) {
    return res.status(409).json({
      error: `Địa chỉ hộ gia đình "${existing.address}" đã tồn tại trong hệ thống.`,
      existingId: existing.id,
      existingAddress: existing.address,
    });
  }

  // Also prevent accidental near-duplicate (same canonical address) unless force=true
  if (!req.body?.force) {
    const canon = canonicalAddressKey(address);
    if (canon) {
      const allHh = db.prepare('SELECT id, address FROM households WHERE deleted_at IS NULL').all();
      const canonMatch = allHh.find(h => canonicalAddressKey(h.address) === canon);
      if (canonMatch) {
        return res.status(409).json({
          error: `Địa chỉ gần trùng với hộ đã có: "${canonMatch.address}". Bạn nên mở hộ đã có thay vì tạo mới.`,
          existingId: canonMatch.id,
          existingAddress: canonMatch.address,
          canForce: true,
        });
      }
    }
  }

  const headName = cleanSpaces(req.body?.head_name || '');
  const phone = cleanSpaces(req.body?.phone || '');
  const notes = cleanSpaces(req.body?.notes || '');
  const regSao = req.body?.register_cung_sao === false ? 0 : 1;
  const regAn = req.body?.register_cau_an === false ? 0 : 1;
  const regSieu = req.body?.register_cau_sieu ? 1 : 0;

  db.prepare("UPDATE households SET address_key = address_key || '::del::' || id WHERE address_key = ? AND deleted_at IS NOT NULL").run(addressKey);

  const info = db.prepare(`
    INSERT INTO households (
      address, address_key, head_name, phone, notes,
      register_cung_sao, register_cau_an, register_cau_sieu, source_files, search_text, qr_token
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Nhập mới', ?, ?)
  `).run(address, addressKey, headName, phone, notes, regSao, regAn, regSieu, stripAccents(`${address} ${headName} ${phone} ${notes}`), generateQrToken());

  const newId = Number(info.lastInsertRowid);
  rebuildHouseholdSearchText(newId);
  logAudit(req.user, 'create', 'household', newId, `Thêm hộ gia đình mới: "${address}"`);
  const created = db.prepare('SELECT * FROM households WHERE id = ?').get(newId);
  res.status(201).json({ household: created });
});

app.put('/api/households/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM households WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Không tìm thấy hộ gia đình.' });

  const address = cleanSpaces(req.body?.address ?? existing.address);
  if (!address) return res.status(400).json({ error: 'Địa chỉ không được để trống.' });
  const addressKey = stripAccents(address);

  const dup = db.prepare('SELECT id FROM households WHERE address_key = ? AND id != ?').get(addressKey, id);
  if (dup) return res.status(409).json({ error: 'Địa chỉ này đã thuộc về một hộ gia đình khác.' });

  const headName = cleanSpaces(req.body?.head_name ?? existing.head_name);
  const phone = cleanSpaces(req.body?.phone ?? existing.phone);
  const notes = cleanSpaces(req.body?.notes ?? existing.notes);
  const regSao = req.body?.register_cung_sao !== undefined ? (req.body.register_cung_sao ? 1 : 0) : existing.register_cung_sao;
  const regAn = req.body?.register_cau_an !== undefined ? (req.body.register_cau_an ? 1 : 0) : existing.register_cau_an;
  const regSieu = req.body?.register_cau_sieu !== undefined ? (req.body.register_cau_sieu ? 1 : 0) : existing.register_cau_sieu;

  db.prepare(`
    UPDATE households SET
      address = ?, address_key = ?, head_name = ?, phone = ?, notes = ?,
      register_cung_sao = ?, register_cau_an = ?, register_cau_sieu = ?,
      updated_at = datetime('now', 'localtime')
    WHERE id = ?
  `).run(address, addressKey, headName, phone, notes, regSao, regAn, regSieu, id);

  // Also refresh buddhist search_text for members in this household since address changed
  const members = db.prepare('SELECT id, full_name, dharma_name, birth_year, gender, notes FROM buddhists WHERE household_id = ?').all(id);
  const updB = db.prepare('UPDATE buddhists SET search_text = ? WHERE id = ?');
  for (const m of members) {
    updB.run(stripAccents(`${m.full_name} ${m.dharma_name || ''} ${address} ${phone} ${m.birth_year} ${m.gender} ${m.notes || ''}`), m.id);
  }
  rebuildHouseholdSearchText(id);
  logAudit(req.user, 'update', 'household', id, `Cập nhật hộ gia đình "${address}"`);

  res.json({ household: db.prepare('SELECT * FROM households WHERE id = ?').get(id) });
});

app.delete('/api/households/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT id, address FROM households WHERE id = ? AND deleted_at IS NULL').get(id);
  if (!existing) return res.status(404).json({ error: 'Không tìm thấy hộ gia đình.' });
  db.prepare("UPDATE households SET deleted_at = datetime('now', 'localtime') WHERE id = ?").run(id);
  db.prepare("UPDATE buddhists SET deleted_at = datetime('now', 'localtime') WHERE household_id = ? AND deleted_at IS NULL").run(id);
  logAudit(req.user, 'delete', 'household', id, `Chuyển hộ gia đình "${existing.address}" vào thùng rác`);
  res.json({ ok: true });
});

// --- Buddhists API (Cúng Sao / Cầu An) ---
app.get('/api/buddhists', requireAuth, (req, res) => {
  const year = Number(req.query.year) || 2026;
  const q = stripAccents(req.query.q || '');
  const gender = req.query.gender || '';
  const saoFilter = cleanSpaces(req.query.sao || '');
  const severity = req.query.severity || '';
  const ritual = req.query.ritual || 'all';
  const householdId = req.query.household_id ? Number(req.query.household_id) : null;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(200, Math.max(10, Number(req.query.limit) || 30));
  const offset = (page - 1) * limit;

  const saoMap = getSaoHanMap(year);

  const where = ['b.deleted_at IS NULL', 'h.deleted_at IS NULL'];
  const params = [];

  if (q) {
    const tokens = q.split(' ').filter(Boolean);
    for (const t of tokens) {
      where.push('b.search_text LIKE ?');
      params.push(`%${t}%`);
    }
  }
  if (gender === 'Nam' || gender === 'Nữ') {
    where.push('b.gender = ?');
    params.push(gender);
  }
  if (householdId) {
    where.push('b.household_id = ?');
    params.push(householdId);
  }
  if (ritual === 'cung_sao') where.push('b.register_cung_sao = 1');
  else if (ritual === 'cau_an') where.push('b.register_cau_an = 1');

  // SQL join with sao_han_rules for exact star/severity filtering & fast pagination!
  let saoJoin = `LEFT JOIN sao_han_rules sr ON sr.year = ? AND sr.age = (? - b.birth_year + 1) AND sr.gender = b.gender`;
  const joinParams = [year, year];

  if (saoFilter) {
    where.push('sr.sao = ?');
    params.push(saoFilter);
  }
  if (severity === 'bad') {
    where.push("(sr.sao LIKE '%La Hầu%' OR sr.sao LIKE '%Kế Đô%' OR sr.sao LIKE '%Thái Bạch%')");
  } else if (severity === 'good') {
    where.push("(sr.sao LIKE '%Thái Dương%' OR sr.sao LIKE '%Thái Âm%' OR sr.sao LIKE '%Mộc Đức%')");
  } else if (severity === 'cungcan') {
    where.push("(sr.sao LIKE '%Cúng Căn%' OR sr.thang_ky LIKE '%Cúng Căn%')");
  } else if (severity === 'tamtai') {
    where.push("sr.thang_ky LIKE '%Tam Tai%'");
  } else if (severity === 'cautho') {
    where.push("sr.thang_ky LIKE '%Cầu Thọ%'");
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const allParams = [...joinParams, ...params];

  const total = db.prepare(`
    SELECT COUNT(*) as c
    FROM buddhists b
    JOIN households h ON h.id = b.household_id
    ${saoJoin}
    ${whereSql}
  `).get(...allParams).c;

  const rows = db.prepare(`
    SELECT
      b.*,
      h.address,
      h.phone as household_phone,
      h.head_name as household_head
    FROM buddhists b
    JOIN households h ON h.id = b.household_id
    ${saoJoin}
    ${whereSql}
    ORDER BY b.updated_at DESC, b.id DESC
    LIMIT ? OFFSET ?
  `).all(...allParams, limit, offset);

  const items = rows.map(r => enrichBuddhist(r, year, saoMap));

  res.json({
    year,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    items,
  });
});

app.post('/api/buddhists', requireAuth, (req, res) => {
  const fullName = cleanSpaces(req.body?.full_name || '');
  if (!fullName) return res.status(400).json({ error: 'Vui lòng nhập họ tên Phật tử.' });

  const gender = normalizeGender(req.body?.gender || 'Nam');
  const yearRef = Number(req.body?.year) || 2026;
  let birthYear = Number(req.body?.birth_year);
  if (!birthYear && req.body?.age) {
    birthYear = yearRef - Number(req.body.age) + 1;
  }
  if (!Number.isFinite(birthYear) || birthYear < 1900 || birthYear > 2050) {
    return res.status(400).json({ error: 'Năm sinh hoặc tuổi không hợp lệ (1900 - 2050).' });
  }

  let householdId = req.body?.household_id ? Number(req.body.household_id) : null;
  let address = cleanSpaces(req.body?.address || '');
  let phone = cleanSpaces(req.body?.phone || '');

  if (!householdId) {
    if (!address) return res.status(400).json({ error: 'Vui lòng chọn hộ gia đình hoặc nhập địa chỉ.' });
    const addressKey = stripAccents(address);
    const existingHh = db.prepare('SELECT id, address, phone FROM households WHERE address_key = ? AND deleted_at IS NULL').get(addressKey);
    if (existingHh) {
      householdId = existingHh.id;
      address = existingHh.address;
      phone = existingHh.phone || phone;
    } else {
      db.prepare("UPDATE households SET address_key = address_key || '::del::' || id WHERE address_key = ? AND deleted_at IS NOT NULL").run(addressKey);
      const hhInfo = db.prepare(`
        INSERT INTO households (address, address_key, head_name, phone, source_files, search_text, qr_token)
        VALUES (?, ?, ?, ?, 'Nhập mới', ?, ?)
      `).run(address, addressKey, fullName, phone, stripAccents(`${address} ${fullName} ${phone}`), generateQrToken());
      householdId = Number(hhInfo.lastInsertRowid);
    }
  } else {
    const hh = db.prepare('SELECT id, address, phone FROM households WHERE id = ? AND deleted_at IS NULL').get(householdId);
    if (!hh) return res.status(404).json({ error: 'Không tìm thấy hộ gia đình.' });
    address = hh.address;
    phone = hh.phone || '';
  }

  const dharmaName = cleanSpaces(req.body?.dharma_name || '');
  const relation = cleanSpaces(req.body?.relation || '');
  const notes = cleanSpaces(req.body?.notes || '');
  const quyYDate = cleanSpaces(req.body?.quy_y_date || '');
  const quyYMaster = cleanSpaces(req.body?.quy_y_master || '');
  const quyYTemple = cleanSpaces(req.body?.quy_y_temple || '');
  const regSao = req.body?.register_cung_sao === false ? 0 : 1;
  const regAn = req.body?.register_cau_an === false ? 0 : 1;
  const nameKey = stripAccents(fullName);
  const searchText = stripAccents(`${fullName} ${dharmaName} ${address} ${phone} ${birthYear} ${gender} ${notes} ${quyYMaster}`);

  const info = db.prepare(`
    INSERT INTO buddhists (
      household_id, full_name, name_key, dharma_name, gender, birth_year,
      relation, register_cung_sao, register_cau_an, quy_y_date, quy_y_master, quy_y_temple,
      notes, source_files, search_text
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Nhập mới', ?)
  `).run(householdId, fullName, nameKey, dharmaName, gender, birthYear, relation, regSao, regAn, quyYDate, quyYMaster, quyYTemple, notes, searchText);

  const newBId = Number(info.lastInsertRowid);
  rebuildHouseholdSearchText(householdId);
  db.prepare("UPDATE households SET updated_at = datetime('now', 'localtime') WHERE id = ?").run(householdId);
  logAudit(req.user, 'create', 'buddhist', newBId, `Thêm Phật tử "${fullName}" (SN ${birthYear}) vào "${address}"`);

  const created = db.prepare(`
    SELECT b.*, h.address, h.phone as household_phone
    FROM buddhists b JOIN households h ON h.id = b.household_id
    WHERE b.id = ?
  `).get(newBId);
  const saoMap = getSaoHanMap(yearRef);

  res.status(201).json({ buddhist: enrichBuddhist(created, yearRef, saoMap) });
});

app.put('/api/buddhists/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM buddhists WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Không tìm thấy Phật tử.' });

  const yearRef = Number(req.body?.year) || 2026;
  const fullName = cleanSpaces(req.body?.full_name ?? existing.full_name);
  if (!fullName) return res.status(400).json({ error: 'Họ tên không được để trống.' });

  const gender = req.body?.gender ? normalizeGender(req.body.gender) : existing.gender;
  let birthYear = existing.birth_year;
  if (req.body?.birth_year !== undefined && req.body?.birth_year !== '') {
    birthYear = Number(req.body.birth_year);
  } else if (req.body?.age !== undefined && req.body?.age !== '') {
    birthYear = yearRef - Number(req.body.age) + 1;
  }
  if (!Number.isFinite(birthYear) || birthYear < 1900 || birthYear > 2050) {
    return res.status(400).json({ error: 'Năm sinh không hợp lệ.' });
  }

  let householdId = req.body?.household_id ? Number(req.body.household_id) : existing.household_id;
  const hh = db.prepare('SELECT id, address, phone FROM households WHERE id = ?').get(householdId);
  if (!hh) return res.status(404).json({ error: 'Không tìm thấy hộ gia đình.' });

  const dharmaName = cleanSpaces(req.body?.dharma_name ?? existing.dharma_name);
  const relation = cleanSpaces(req.body?.relation ?? existing.relation);
  const notes = cleanSpaces(req.body?.notes ?? existing.notes);
  const quyYDate = cleanSpaces(req.body?.quy_y_date ?? existing.quy_y_date ?? '');
  const quyYMaster = cleanSpaces(req.body?.quy_y_master ?? existing.quy_y_master ?? '');
  const quyYTemple = cleanSpaces(req.body?.quy_y_temple ?? existing.quy_y_temple ?? '');
  const regSao = req.body?.register_cung_sao !== undefined ? (req.body.register_cung_sao ? 1 : 0) : existing.register_cung_sao;
  const regAn = req.body?.register_cau_an !== undefined ? (req.body.register_cau_an ? 1 : 0) : existing.register_cau_an;
  const nameKey = stripAccents(fullName);
  const searchText = stripAccents(`${fullName} ${dharmaName} ${hh.address} ${hh.phone || ''} ${birthYear} ${gender} ${notes} ${quyYMaster}`);

  db.prepare(`
    UPDATE buddhists SET
      household_id = ?, full_name = ?, name_key = ?, dharma_name = ?,
      gender = ?, birth_year = ?, relation = ?,
      register_cung_sao = ?, register_cau_an = ?,
      quy_y_date = ?, quy_y_master = ?, quy_y_temple = ?,
      notes = ?, search_text = ?, updated_at = datetime('now', 'localtime')
    WHERE id = ?
  `).run(householdId, fullName, nameKey, dharmaName, gender, birthYear, relation, regSao, regAn, quyYDate, quyYMaster, quyYTemple, notes, searchText, id);

  rebuildHouseholdSearchText(householdId);
  if (householdId !== existing.household_id) {
    rebuildHouseholdSearchText(existing.household_id);
  }
  logAudit(req.user, 'update', 'buddhist', id, `Cập nhật Phật tử "${fullName}" (SN ${birthYear})`);

  const updated = db.prepare(`
    SELECT b.*, h.address, h.phone as household_phone
    FROM buddhists b JOIN households h ON h.id = b.household_id
    WHERE b.id = ?
  `).get(id);
  const saoMap = getSaoHanMap(yearRef);

  res.json({ buddhist: enrichBuddhist(updated, yearRef, saoMap) });
});

app.delete('/api/buddhists/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT household_id, full_name FROM buddhists WHERE id = ? AND deleted_at IS NULL').get(id);
  if (!existing) return res.status(404).json({ error: 'Không tìm thấy Phật tử.' });
  db.prepare("UPDATE buddhists SET deleted_at = datetime('now', 'localtime') WHERE id = ?").run(id);
  rebuildHouseholdSearchText(existing.household_id);
  logAudit(req.user, 'delete', 'buddhist', id, `Chuyển Phật tử "${existing.full_name}" vào thùng rác`);
  res.json({ ok: true });
});

// --- Cầu Siêu (Hương Linh) API ---
app.get('/api/cau-sieu', requireAuth, (req, res) => {
  const q = stripAccents(req.query.q || '');
  const year = req.query.year ? Number(req.query.year) : null;
  const occasion = cleanSpaces(req.query.occasion || '');
  const householdId = req.query.household_id ? Number(req.query.household_id) : null;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(200, Math.max(10, Number(req.query.limit) || 30));
  const offset = (page - 1) * limit;

  const where = ['cs.deleted_at IS NULL'];
  const params = [];

  if (q) {
    for (const t of q.split(' ').filter(Boolean)) {
      where.push('cs.search_text LIKE ?');
      params.push(`%${t}%`);
    }
  }
  if (year) {
    where.push('cs.ritual_year = ?');
    params.push(year);
  }
  if (occasion) {
    where.push('cs.ritual_occasion = ?');
    params.push(occasion);
  }
  if (householdId) {
    where.push('cs.household_id = ?');
    params.push(householdId);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const total = db.prepare(`SELECT COUNT(*) as c FROM cau_sieu_records cs ${whereSql}`).get(...params).c;
  const items = db.prepare(`
    SELECT cs.*, h.address as household_address, h.head_name as household_head
    FROM cau_sieu_records cs
    LEFT JOIN households h ON h.id = cs.household_id
    ${whereSql}
    ORDER BY cs.updated_at DESC, cs.id DESC
    LIMIT ? OFFSET ?
  `).all(...params, limit, offset);

  res.json({
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    items,
  });
});

app.post('/api/cau-sieu', requireAuth, (req, res) => {
  const deceasedName = cleanSpaces(req.body?.deceased_name || '');
  if (!deceasedName) return res.status(400).json({ error: 'Vui lòng nhập họ tên Hương Linh.' });

  const householdId = req.body?.household_id ? Number(req.body.household_id) : null;
  let address = cleanSpaces(req.body?.address || '');
  let petitionerName = cleanSpaces(req.body?.petitioner_name || '');

  if (householdId) {
    const hh = db.prepare('SELECT id, address, head_name FROM households WHERE id = ?').get(householdId);
    if (hh) {
      if (!address) address = hh.address;
      if (!petitionerName) petitionerName = hh.head_name;
    }
  }

  const dharmaName = cleanSpaces(req.body?.dharma_name || '');
  const gender = normalizeGender(req.body?.gender || 'Nam');
  const birthYear = req.body?.birth_year ? Number(req.body.birth_year) : null;
  const deathYear = req.body?.death_year ? Number(req.body.death_year) : null;
  const deathDateLunar = cleanSpaces(req.body?.death_date_lunar || '');
  let ageAtDeath = req.body?.age_at_death ? Number(req.body.age_at_death) : null;
  if (!ageAtDeath && birthYear && deathYear && deathYear >= birthYear) {
    ageAtDeath = deathYear - birthYear + 1;
  }
  const relation = cleanSpaces(req.body?.relation || '');
  const ritualYear = Number(req.body?.ritual_year) || 2026;
  const ritualOccasion = cleanSpaces(req.body?.ritual_occasion || 'Đầu năm');
  const notes = cleanSpaces(req.body?.notes || '');
  const searchText = stripAccents(
    `${deceasedName} ${dharmaName} ${petitionerName} ${address} ${relation} ${ritualOccasion} ${notes}`
  );

  const info = db.prepare(`
    INSERT INTO cau_sieu_records (
      household_id, deceased_name, dharma_name, gender, birth_year, death_year,
      death_date_lunar, age_at_death, relation, petitioner_name, address,
      ritual_year, ritual_occasion, notes, search_text
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    householdId, deceasedName, dharmaName, gender, birthYear, deathYear,
    deathDateLunar, ageAtDeath, relation, petitionerName, address,
    ritualYear, ritualOccasion, notes, searchText
  );

  if (householdId) {
    db.prepare('UPDATE households SET register_cau_sieu = 1, updated_at = datetime(\'now\', \'localtime\') WHERE id = ?').run(householdId);
    rebuildHouseholdSearchText(householdId);
  }

  const created = db.prepare('SELECT * FROM cau_sieu_records WHERE id = ?').get(Number(info.lastInsertRowid));
  logAudit(req.user, 'create', 'cau_sieu', created.id, `Thêm hồ sơ Cầu Siêu Hương Linh "${deceasedName}"`);
  res.status(201).json({ record: created });
});

app.put('/api/cau-sieu/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM cau_sieu_records WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Không tìm thấy hồ sơ Cầu Siêu.' });

  const deceasedName = cleanSpaces(req.body?.deceased_name ?? existing.deceased_name);
  if (!deceasedName) return res.status(400).json({ error: 'Họ tên Hương Linh không được để trống.' });

  const householdId = req.body?.household_id !== undefined
    ? (req.body.household_id ? Number(req.body.household_id) : null)
    : existing.household_id;
  const dharmaName = cleanSpaces(req.body?.dharma_name ?? existing.dharma_name);
  const gender = req.body?.gender ? normalizeGender(req.body.gender) : existing.gender;
  const birthYear = req.body?.birth_year !== undefined ? (req.body.birth_year ? Number(req.body.birth_year) : null) : existing.birth_year;
  const deathYear = req.body?.death_year !== undefined ? (req.body.death_year ? Number(req.body.death_year) : null) : existing.death_year;
  const deathDateLunar = cleanSpaces(req.body?.death_date_lunar ?? existing.death_date_lunar);
  const ageAtDeath = req.body?.age_at_death !== undefined ? (req.body.age_at_death ? Number(req.body.age_at_death) : null) : existing.age_at_death;
  const relation = cleanSpaces(req.body?.relation ?? existing.relation);
  const petitionerName = cleanSpaces(req.body?.petitioner_name ?? existing.petitioner_name);
  const address = cleanSpaces(req.body?.address ?? existing.address);
  const ritualYear = Number(req.body?.ritual_year) || existing.ritual_year;
  const ritualOccasion = cleanSpaces(req.body?.ritual_occasion ?? existing.ritual_occasion);
  const notes = cleanSpaces(req.body?.notes ?? existing.notes);
  const searchText = stripAccents(
    `${deceasedName} ${dharmaName} ${petitionerName} ${address} ${relation} ${ritualOccasion} ${notes}`
  );

  db.prepare(`
    UPDATE cau_sieu_records SET
      household_id = ?, deceased_name = ?, dharma_name = ?, gender = ?,
      birth_year = ?, death_year = ?, death_date_lunar = ?, age_at_death = ?,
      relation = ?, petitioner_name = ?, address = ?,
      ritual_year = ?, ritual_occasion = ?, notes = ?, search_text = ?,
      updated_at = datetime('now', 'localtime')
    WHERE id = ?
  `).run(
    householdId, deceasedName, dharmaName, gender,
    birthYear, deathYear, deathDateLunar, ageAtDeath,
    relation, petitionerName, address,
    ritualYear, ritualOccasion, notes, searchText, id
  );

  if (householdId) rebuildHouseholdSearchText(householdId);
  if (existing.household_id && existing.household_id !== householdId) {
    rebuildHouseholdSearchText(existing.household_id);
  }

  logAudit(req.user, 'update', 'cau_sieu', id, `Cập nhật hồ sơ Cầu Siêu "${deceasedName}"`);
  res.json({ record: db.prepare('SELECT * FROM cau_sieu_records WHERE id = ?').get(id) });
});

app.delete('/api/cau-sieu/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT household_id, deceased_name FROM cau_sieu_records WHERE id = ? AND deleted_at IS NULL').get(id);
  if (!existing) return res.status(404).json({ error: 'Không tìm thấy hồ sơ Cầu Siêu.' });
  db.prepare("UPDATE cau_sieu_records SET deleted_at = datetime('now', 'localtime') WHERE id = ?").run(id);
  if (existing.household_id) rebuildHouseholdSearchText(existing.household_id);
  logAudit(req.user, 'delete', 'cau_sieu', id, `Chuyển hồ sơ Cầu Siêu "${existing.deceased_name}" vào thùng rác`);
  res.json({ ok: true });
});

// --- Sao Han Rules API ---
app.get('/api/sao-han', requireAuth, (req, res) => {
  const year = Number(req.query.year) || 2026;
  ensureSaoHanYear(year);
  const rows = db.prepare(
    'SELECT * FROM sao_han_rules WHERE year = ? ORDER BY age ASC, gender ASC'
  ).all(year);
  const years = db.prepare('SELECT DISTINCT year FROM sao_han_rules ORDER BY year DESC').all().map(r => r.year);
  res.json({
    year,
    yearCanChi: getCanChi(year),
    availableYears: years,
    rules: rows.map(r => ({ ...r, sao_level: classifySaoSeverity(r.sao) })),
  });
});

app.post('/api/sao-han/generate', requireAuth, (req, res) => {
  const year = Number(req.body?.year);
  if (!Number.isFinite(year) || year < 2000 || year > 2100) {
    return res.status(400).json({ error: 'Năm không hợp lệ (2000 - 2100).' });
  }
  const count = ensureSaoHanYear(year);
  res.json({ ok: true, year, yearCanChi: getCanChi(year), count });
});

app.put('/api/sao-han/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM sao_han_rules WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Không tìm thấy dòng Sao Hạn.' });

  const canChi = cleanSpaces(req.body?.can_chi ?? existing.can_chi);
  const sao = cleanSpaces(req.body?.sao ?? existing.sao);
  const han = cleanSpaces(req.body?.han ?? existing.han);
  const thangKy = cleanSpaces(req.body?.thang_ky ?? existing.thang_ky);

  db.prepare('UPDATE sao_han_rules SET can_chi = ?, sao = ?, han = ?, thang_ky = ? WHERE id = ?')
    .run(canChi, sao, han, thangKy, id);

  const updated = db.prepare('SELECT * FROM sao_han_rules WHERE id = ?').get(id);
  res.json({ rule: { ...updated, sao_level: classifySaoSeverity(updated.sao) } });
});

// --- Tử Vi & Lá Số 12 Cung API ---
app.get('/api/tuvi', requireAuth, (req, res) => {
  const year = Number(req.query.year) || 2026;
  let fullName = cleanSpaces(req.query.full_name || '');
  let gender = normalizeGender(req.query.gender || 'Nam');
  let birthYear = Number(req.query.birth_year);
  let householdAddress = '';
  let dharmaName = '';

  if (req.query.buddhist_id) {
    const b = db.prepare(`
      SELECT b.*, h.address
      FROM buddhists b
      JOIN households h ON h.id = b.household_id
      WHERE b.id = ?
    `).get(Number(req.query.buddhist_id));
    if (!b) return res.status(404).json({ error: 'Không tìm thấy Phật tử.' });
    fullName = b.full_name;
    gender = b.gender;
    birthYear = b.birth_year;
    householdAddress = b.address;
    dharmaName = b.dharma_name || '';
  }

  if (!Number.isFinite(birthYear) || birthYear < 1900 || birthYear > 2050) {
    return res.status(400).json({ error: 'Năm sinh không hợp lệ (1900 - 2050).' });
  }

  const age = Math.max(1, year - birthYear + 1);
  const saoMap = getSaoHanMap(year);
  const customSaoRule = saoMap.get(`${age}:${gender}`);

  const lunarMonth = req.query.lunar_month ? Number(req.query.lunar_month) : undefined;
  const lunarDay = req.query.lunar_day ? Number(req.query.lunar_day) : undefined;
  const hourBranchIdx =
    req.query.hour_branch !== undefined && req.query.hour_branch !== ''
      ? Number(req.query.hour_branch)
      : undefined;

  const result = computeFullTuVi({
    fullName,
    gender,
    birthYear,
    targetYear: year,
    customSaoRule,
    lunarMonth,
    lunarDay,
    hourBranchIdx,
  });

  res.json({
    ...result,
    dharmaName,
    householdAddress,
  });
});

// --- Import MDB & Export CSV ---
app.post('/api/import/mdb', requireAuth, requireAdmin, upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Vui lòng chọn file Access (.MDB).' });
  if (!validateMdbBuffer(req.file.buffer)) {
    return res.status(400).json({ error: 'File tải lên không đúng định dạng Microsoft Access (.MDB).' });
  }
  const sourceYear = req.body?.sourceYear ? Number(req.body.sourceYear) : undefined;
  const sourceTag = cleanSpaces(req.body?.sourceTag || req.file.originalname);

  try {
    const result = importMdbBuffer(req.file.buffer, req.file.originalname, {
      sourceYear,
      sourceTag,
      importedBy: req.user.username,
    });
    logAudit(req.user, 'import', 'system', null, `Nhập file Access "${req.file.originalname}" (+${result.householdsAdded} hộ, +${result.buddhistsAdded} Phật tử)`);
    res.json({ ok: true, result });
  } catch (err) {
    res.status(400).json({ error: 'Không thể đọc nội dung file Access. Vui lòng kiểm tra lại file.' });
  }
});

app.get('/api/import/logs', requireAuth, (req, res) => {
  const logs = db.prepare('SELECT * FROM import_logs ORDER BY id DESC LIMIT 50').all();
  res.json({ logs });
});

function csvEscape(val) {
  return safeCsvCell(val);
}

app.get('/api/export/csv', requireAuth, (req, res) => {
  const type = req.query.type || 'buddhists';
  const year = Number(req.query.year) || 2026;
  const BOM = '\uFEFF';

  if (type === 'cau_sieu') {
    const rows = db.prepare(`
      SELECT cs.*, h.address as hh_address
      FROM cau_sieu_records cs
      LEFT JOIN households h ON h.id = cs.household_id
      WHERE cs.deleted_at IS NULL
      ORDER BY cs.ritual_year DESC, cs.id DESC
    `).all();
    const header = ['STT', 'Họ Tên Hương Linh', 'Pháp Danh', 'Giới Tính', 'Năm Sinh', 'Năm Mất', 'Ngày Mất ÂL', 'Hưởng Thọ', 'Quan Hệ', 'Tín Chủ', 'Địa Chỉ', 'Năm Lễ', 'Dịp Lễ', 'Ghi Chú'];
    const lines = [header.map(csvEscape).join(',')];
    rows.forEach((r, i) => {
      lines.push([
        i + 1, r.deceased_name, r.dharma_name, r.gender, r.birth_year || '', r.death_year || '',
        r.death_date_lunar, r.age_at_death || '', r.relation, r.petitioner_name,
        r.address || r.hh_address || '', r.ritual_year, r.ritual_occasion, r.notes
      ].map(csvEscape).join(','));
    });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="cau-sieu-${year}.csv"`);
    return res.send(BOM + lines.join('\r\n'));
  }

  if (type === 'households') {
    const rows = db.prepare(`
      SELECT h.*, (SELECT COUNT(*) FROM buddhists b WHERE b.household_id = h.id AND b.deleted_at IS NULL) as member_count,
             (SELECT COUNT(*) FROM cau_sieu_records cs WHERE cs.household_id = h.id AND cs.deleted_at IS NULL) as cau_sieu_count
      FROM households h WHERE h.deleted_at IS NULL ORDER BY h.address ASC
    `).all();
    const header = ['STT', 'Địa Chỉ', 'Gia Chủ', 'Điện Thoại', 'Số Phật Tử', 'Số Hương Linh', 'Cúng Sao', 'Cầu An', 'Cầu Siêu', 'Nguồn File', 'Ghi Chú'];
    const lines = [header.map(csvEscape).join(',')];
    rows.forEach((r, i) => {
      lines.push([
        i + 1, r.address, r.head_name, r.phone, r.member_count, r.cau_sieu_count,
        r.register_cung_sao ? 'Có' : 'Không', r.register_cau_an ? 'Có' : 'Không',
        r.register_cau_sieu ? 'Có' : 'Không', r.source_files, r.notes
      ].map(csvEscape).join(','));
    });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="ho-gia-dinh-${year}.csv"`);
    return res.send(BOM + lines.join('\r\n'));
  }

  // Default: buddhists with Sao Han for selected year
  const saoMap = getSaoHanMap(year);
  const rows = db.prepare(`
    SELECT b.*, h.address, h.phone as household_phone
    FROM buddhists b JOIN households h ON h.id = b.household_id
    WHERE b.deleted_at IS NULL AND h.deleted_at IS NULL
    ORDER BY h.address ASC, b.birth_year ASC
  `).all();
  const header = ['STT', 'Địa Chỉ', 'Điện Thoại', 'Họ & Tên', 'Pháp Danh', 'Giới Tính', 'Năm Sinh', `Tuổi (${year})`, 'Sanh Năm', 'Sao', 'Hạn', 'Tháng Kỵ', 'Cúng Sao', 'Cầu An', 'Nguồn'];
  const lines = [header.map(csvEscape).join(',')];
  rows.forEach((raw, i) => {
    const r = enrichBuddhist(raw, year, saoMap);
    lines.push([
      i + 1, r.address, r.household_phone || '', r.full_name, r.dharma_name || '', r.gender,
      r.birth_year, r.age, r.can_chi, r.sao, r.han, r.thang_ky,
      r.register_cung_sao ? 'Có' : 'Không', r.register_cau_an ? 'Có' : 'Không', r.source_files || ''
    ].map(csvEscape).join(','));
  });
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="danh-sach-phat-tu-sao-han-${year}.csv"`);
  res.send(BOM + lines.join('\r\n'));
});

// --- Mount Extra Feature Routes (Batch Print, Donations, QR, Lunar, Quy Y, Backups, Audit, Trash) ---
registerExtraRoutes(app, { requireAuth, requireAdmin, getSaoHanMap, enrichBuddhist });

// --- Daily Automatic Backup & Expired Session Pruning ---
ensureDailyAutoBackup();
setInterval(() => ensureDailyAutoBackup(), 12 * 60 * 60 * 1000);
setInterval(() => {
  try {
    db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(new Date().toISOString());
  } catch (_) {}
}, 60 * 60 * 1000).unref?.();

// --- Serve Built Frontend (dist/) ---
const DIST_DIR = path.join(__dirname, '..', 'dist');
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('/{*splat}', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

// --- Safe Error Handler (no stack trace leaks) ---
app.use((err, req, res, _next) => {
  if (err && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: 'File tải lên vượt quá dung lượng cho phép (tối đa 50MB).' });
  }
  console.error('[Server Error]', err?.message || err);
  res.status(500).json({ error: 'Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.' });
});

app.listen(PORT, () => {
  console.log(`Chùa Chơn Giác Web App listening on http://localhost:${PORT}`);
});
