const QRCode = require('qrcode');
const { db, generateQrToken, logAudit } = require('./db');
const { stripAccents, cleanSpaces } = require('./vni');
const { getCanChi } = require('./saoHan');
const { computeFullTuVi } = require('./tuvi');
const { getMonthCalendar, getUpcomingEvents, solarToLunar } = require('./lunar');
const { listBackups, createBackup, getSafeBackupPath, deleteBackup } = require('./backup');
const { rebuildHouseholdSearchText } = require('./importer');
const { safeCsvCell, createRateLimiter } = require('./security');

const publicQrLookupLimiter = createRateLimiter({
  windowMs: 5 * 60 * 1000,
  max: 60,
  message: 'Bạn tra cứu quá nhanh. Vui lòng thử lại sau ít phút.',
});

const publicQrSubmitLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Bạn đã gửi quá nhiều yêu cầu cập nhật. Vui lòng thử lại sau 15 phút.',
});

function getBaseUrl(req) {
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
  const host = req.headers['x-forwarded-host'] || req.get('host') || 'localhost:3005';
  return `${proto}://${host}`;
}

function ensureHouseholdQrToken(householdId) {
  const row = db.prepare('SELECT qr_token FROM households WHERE id = ?').get(householdId);
  if (!row) return null;
  if (row.qr_token) return row.qr_token;
  const tok = generateQrToken();
  db.prepare('UPDATE households SET qr_token = ? WHERE id = ?').run(tok, householdId);
  return tok;
}

function generateReceiptNo(year) {
  const prefix = `CG-${year}-`;
  const last = db
    .prepare('SELECT receipt_no FROM donations WHERE receipt_no LIKE ? ORDER BY id DESC LIMIT 1')
    .get(`${prefix}%`);
  let seq = 1;
  if (last && last.receipt_no) {
    const tail = parseInt(last.receipt_no.slice(prefix.length), 10);
    if (Number.isFinite(tail)) seq = tail + 1;
  }
  return `${prefix}${String(seq).padStart(4, '0')}`;
}

function csvEscape(val) {
  const s = val === null || val === undefined ? '' : String(val);
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function registerExtraRoutes(app, { requireAuth, requireAdmin, getSaoHanMap, enrichBuddhist }) {
  // =========================================================================
  // FEATURE 1: BATCH PRINT SỚ & SỚ TỔNG HỢP THEO SAO
  // =========================================================================
  app.post('/api/print/batch-households', requireAuth, async (req, res) => {
    const year = Number(req.body?.year) || 2026;
    const ids = Array.isArray(req.body?.householdIds)
      ? [...new Set(req.body.householdIds.map(Number).filter(Boolean))].slice(0, 100)
      : [];
    const markPrinted = Boolean(req.body?.markPrinted);

    if (ids.length === 0) {
      return res.status(400).json({ error: 'Vui lòng chọn ít nhất 1 hộ gia đình để in sớ.' });
    }

    const saoMap = getSaoHanMap(year);
    const baseUrl = getBaseUrl(req);
    const sheets = [];

    for (const id of ids) {
      const hh = db.prepare('SELECT * FROM households WHERE id = ? AND deleted_at IS NULL').get(id);
      if (!hh) continue;
      const token = ensureHouseholdQrToken(id);
      const qrUrl = `${baseUrl}/tra-cuu/${token}`;
      const qrDataUrl = await QRCode.toDataURL(qrUrl, { width: 120, margin: 1 });

      const membersRaw = db
        .prepare('SELECT * FROM buddhists WHERE household_id = ? AND deleted_at IS NULL ORDER BY birth_year ASC, id ASC')
        .all(id);
      const members = membersRaw.map((m) => enrichBuddhist(m, year, saoMap));
      const cauSieu = db
        .prepare('SELECT * FROM cau_sieu_records WHERE household_id = ? AND deleted_at IS NULL ORDER BY ritual_year DESC, id DESC')
        .all(id);

      sheets.push({ household: { ...hh, qr_token: token }, members, cauSieu, qrUrl, qrDataUrl });

      if (markPrinted) {
        db.prepare(`
          INSERT INTO household_year_status (household_id, year, registered, so_printed, updated_by)
          VALUES (?, ?, 1, 1, ?)
          ON CONFLICT(household_id, year) DO UPDATE SET
            so_printed = 1, updated_by = excluded.updated_by, updated_at = datetime('now', 'localtime')
        `).run(id, year, req.user.username);
      }
    }

    logAudit(req.user, 'print', 'household', null, `Chuẩn bị in hàng loạt ${sheets.length} lá sớ năm ${year}`);
    res.json({ year, yearCanChi: getCanChi(year), sheets });
  });

  app.get('/api/print/by-sao', requireAuth, (req, res) => {
    const year = Number(req.query.year) || 2026;
    const sao = cleanSpaces(req.query.sao || '');
    const severity = cleanSpaces(req.query.severity || '');
    const limit = Math.min(2000, Math.max(50, Number(req.query.limit) || 500));

    const saoMap = getSaoHanMap(year);
    const where = ['b.deleted_at IS NULL', 'h.deleted_at IS NULL', 'b.register_cung_sao = 1'];
    const params = [year, year];

    if (sao) {
      where.push('sr.sao = ?');
      params.push(sao);
    } else if (severity === 'bad') {
      where.push("(sr.sao LIKE '%La Hầu%' OR sr.sao LIKE '%Kế Đô%' OR sr.sao LIKE '%Thái Bạch%')");
    } else if (severity === 'cungcan') {
      where.push("(sr.sao LIKE '%Cúng Căn%' OR sr.thang_ky LIKE '%Cúng Căn%')");
    } else if (severity === 'cautho') {
      where.push("sr.thang_ky LIKE '%Cầu Thọ%'");
    }

    const rows = db
      .prepare(`
        SELECT b.*, h.address, h.head_name, h.phone as household_phone
        FROM buddhists b
        JOIN households h ON h.id = b.household_id
        LEFT JOIN sao_han_rules sr ON sr.year = ? AND sr.age = (? - b.birth_year + 1) AND sr.gender = b.gender
        WHERE ${where.join(' AND ')}
        ORDER BY h.address ASC, b.birth_year ASC
        LIMIT ?
      `)
      .all(...params, limit);

    res.json({
      year,
      yearCanChi: getCanChi(year),
      sao: sao || severity || 'Tất cả',
      total: rows.length,
      items: rows.map((r) => enrichBuddhist(r, year, saoMap)),
    });
  });

  // =========================================================================
  // FEATURE 2: SỔ CÔNG ĐỨC · PHIẾU THU · TRẠNG THÁI CÚNG LỄ THEO NĂM
  // =========================================================================
  app.put('/api/households/:id/year-status', requireAuth, (req, res) => {
    const householdId = Number(req.params.id);
    const year = Number(req.body?.year) || 2026;
    const hh = db.prepare('SELECT id, address FROM households WHERE id = ? AND deleted_at IS NULL').get(householdId);
    if (!hh) return res.status(404).json({ error: 'Không tìm thấy hộ gia đình.' });

    const existing = db
      .prepare('SELECT * FROM household_year_status WHERE household_id = ? AND year = ?')
      .get(householdId, year);

    const registered = req.body?.registered !== undefined ? (req.body.registered ? 1 : 0) : (existing?.registered ?? 0);
    const paid = req.body?.paid !== undefined ? (req.body.paid ? 1 : 0) : (existing?.paid ?? 0);
    const so_printed = req.body?.so_printed !== undefined ? (req.body.so_printed ? 1 : 0) : (existing?.so_printed ?? 0);
    const so_delivered = req.body?.so_delivered !== undefined ? (req.body.so_delivered ? 1 : 0) : (existing?.so_delivered ?? 0);

    db.prepare(`
      INSERT INTO household_year_status (household_id, year, registered, paid, so_printed, so_delivered, updated_by)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(household_id, year) DO UPDATE SET
        registered = excluded.registered,
        paid = excluded.paid,
        so_printed = excluded.so_printed,
        so_delivered = excluded.so_delivered,
        updated_by = excluded.updated_by,
        updated_at = datetime('now', 'localtime')
    `).run(householdId, year, registered, paid, so_printed, so_delivered, req.user.username);

    logAudit(req.user, 'update', 'household', householdId, `Cập nhật trạng thái cúng lễ năm ${year} của hộ "${hh.address}"`);
    const status = db
      .prepare('SELECT * FROM household_year_status WHERE household_id = ? AND year = ?')
      .get(householdId, year);
    res.json({ status });
  });

  app.get('/api/donations', requireAuth, (req, res) => {
    const year = req.query.year ? Number(req.query.year) : null;
    const q = stripAccents(req.query.q || '');
    const ritualType = cleanSpaces(req.query.ritual_type || '');
    const paymentMethod = cleanSpaces(req.query.payment_method || '');
    const householdId = req.query.household_id ? Number(req.query.household_id) : null;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(10, Number(req.query.limit) || 30));
    const offset = (page - 1) * limit;

    const where = [];
    const params = [];
    if (year) {
      where.push('d.ritual_year = ?');
      params.push(year);
    }
    if (ritualType) {
      where.push('d.ritual_type = ?');
      params.push(ritualType);
    }
    if (paymentMethod) {
      where.push('d.payment_method = ?');
      params.push(paymentMethod);
    }
    if (householdId) {
      where.push('d.household_id = ?');
      params.push(householdId);
    }
    if (q) {
      for (const tok of q.split(' ').filter(Boolean)) {
        where.push('d.search_text LIKE ?');
        params.push(`%${tok}%`);
      }
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const summary = db
      .prepare(`
        SELECT
          COUNT(*) as total_count,
          COALESCE(SUM(d.amount), 0) as total_amount,
          COALESCE(SUM(CASE WHEN d.payment_method = 'Tiền mặt' THEN d.amount ELSE 0 END), 0) as cash_amount,
          COALESCE(SUM(CASE WHEN d.payment_method = 'Chuyển khoản' THEN d.amount ELSE 0 END), 0) as bank_amount
        FROM donations d ${whereSql}
      `)
      .get(...params);

    const byType = db
      .prepare(`
        SELECT d.ritual_type, COUNT(*) as count, COALESCE(SUM(d.amount), 0) as amount
        FROM donations d ${whereSql}
        GROUP BY d.ritual_type
        ORDER BY amount DESC
      `)
      .all(...params);

    const items = db
      .prepare(`
        SELECT d.*, h.address as hh_address
        FROM donations d
        LEFT JOIN households h ON h.id = d.household_id
        ${whereSql}
        ORDER BY d.id DESC
        LIMIT ? OFFSET ?
      `)
      .all(...params, limit, offset);

    res.json({
      total: summary.total_count,
      summary,
      byType,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(summary.total_count / limit)),
      items,
    });
  });

  app.post('/api/donations', requireAuth, (req, res) => {
    const donorName = cleanSpaces(req.body?.donor_name || '');
    if (!donorName) return res.status(400).json({ error: 'Vui lòng nhập tên thí chủ / Phật tử công đức.' });

    const householdId = req.body?.household_id ? Number(req.body.household_id) : null;
    let address = cleanSpaces(req.body?.address || '');
    let phone = cleanSpaces(req.body?.phone || '');
    if (householdId) {
      const hh = db.prepare('SELECT address, phone FROM households WHERE id = ?').get(householdId);
      if (hh) {
        if (!address) address = hh.address;
        if (!phone) phone = hh.phone || '';
      }
    }

    const ritualYear = Number(req.body?.ritual_year) || 2026;
    const ritualType = cleanSpaces(req.body?.ritual_type || 'Cúng Sao - Cầu An');
    const amount = Math.max(0, Math.round(Number(req.body?.amount) || 0));
    const paymentMethod = req.body?.payment_method === 'Chuyển khoản' ? 'Chuyển khoản' : 'Tiền mặt';
    const status = cleanSpaces(req.body?.status || 'Đã công đức');
    const notes = cleanSpaces(req.body?.notes || '');
    const receiptNo = generateReceiptNo(ritualYear);
    const searchText = stripAccents(`${receiptNo} ${donorName} ${address} ${phone} ${ritualType} ${notes}`);

    const info = db
      .prepare(`
        INSERT INTO donations (
          receipt_no, household_id, donor_name, address, phone,
          ritual_year, ritual_type, amount, payment_method, status,
          received_by, notes, search_text
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        receiptNo, householdId, donorName, address, phone,
        ritualYear, ritualType, amount, paymentMethod, status,
        req.user.full_name, notes, searchText
      );

    if (householdId) {
      db.prepare(`
        INSERT INTO household_year_status (household_id, year, registered, paid, updated_by)
        VALUES (?, ?, 1, 1, ?)
        ON CONFLICT(household_id, year) DO UPDATE SET
          registered = 1, paid = 1, updated_by = excluded.updated_by, updated_at = datetime('now', 'localtime')
      `).run(householdId, ritualYear, req.user.username);
    }

    const created = db.prepare('SELECT * FROM donations WHERE id = ?').get(Number(info.lastInsertRowid));
    logAudit(
      req.user,
      'create',
      'donation',
      created.id,
      `Lập phiếu công đức ${receiptNo} — ${donorName} (${amount.toLocaleString('vi-VN')}đ · ${ritualType})`
    );
    res.status(201).json({ donation: created });
  });

  app.put('/api/donations/:id', requireAuth, (req, res) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM donations WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Không tìm thấy phiếu công đức.' });

    const donorName = cleanSpaces(req.body?.donor_name ?? existing.donor_name);
    const address = cleanSpaces(req.body?.address ?? existing.address);
    const phone = cleanSpaces(req.body?.phone ?? existing.phone);
    const ritualYear = Number(req.body?.ritual_year) || existing.ritual_year;
    const ritualType = cleanSpaces(req.body?.ritual_type ?? existing.ritual_type);
    const amount = req.body?.amount !== undefined ? Math.max(0, Math.round(Number(req.body.amount) || 0)) : existing.amount;
    const paymentMethod = req.body?.payment_method === 'Chuyển khoản' ? 'Chuyển khoản' : (req.body?.payment_method || existing.payment_method);
    const status = cleanSpaces(req.body?.status ?? existing.status);
    const notes = cleanSpaces(req.body?.notes ?? existing.notes);
    const searchText = stripAccents(`${existing.receipt_no} ${donorName} ${address} ${phone} ${ritualType} ${notes}`);

    db.prepare(`
      UPDATE donations SET
        donor_name = ?, address = ?, phone = ?, ritual_year = ?, ritual_type = ?,
        amount = ?, payment_method = ?, status = ?, notes = ?, search_text = ?,
        updated_at = datetime('now', 'localtime')
      WHERE id = ?
    `).run(donorName, address, phone, ritualYear, ritualType, amount, paymentMethod, status, notes, searchText, id);

    logAudit(req.user, 'update', 'donation', id, `Sửa phiếu công đức ${existing.receipt_no} (${donorName})`);
    res.json({ donation: db.prepare('SELECT * FROM donations WHERE id = ?').get(id) });
  });

  app.delete('/api/donations/:id', requireAuth, (req, res) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT receipt_no, donor_name FROM donations WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Không tìm thấy phiếu công đức.' });
    db.prepare('DELETE FROM donations WHERE id = ?').run(id);
    logAudit(req.user, 'delete', 'donation', id, `Xóa phiếu công đức ${existing.receipt_no} (${existing.donor_name})`);
    res.json({ ok: true });
  });

  app.get('/api/donations/export', requireAuth, (req, res) => {
    const year = req.query.year ? Number(req.query.year) : null;
    const rows = year
      ? db.prepare('SELECT * FROM donations WHERE ritual_year = ? ORDER BY id DESC').all(year)
      : db.prepare('SELECT * FROM donations ORDER BY id DESC').all();
    const header = ['STT', 'Số Phiếu', 'Thí Chủ', 'Địa Chỉ', 'Điện Thoại', 'Năm Lễ', 'Loại Lễ', 'Số Tiền (VNĐ)', 'Hình Thức', 'Trạng Thái', 'Người Thu', 'Ngày Lập', 'Ghi Chú'];
    const lines = [header.map(safeCsvCell).join(',')];
    rows.forEach((r, i) => {
      lines.push([
        i + 1, r.receipt_no, r.donor_name, r.address, r.phone, r.ritual_year, r.ritual_type,
        r.amount, r.payment_method, r.status, r.received_by, r.created_at, r.notes
      ].map(safeCsvCell).join(','));
    });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="so-cong-duc-${year || 'tat-ca'}.csv"`);
    res.send('\uFEFF' + lines.join('\r\n'));
  });

  // =========================================================================
  // FEATURE 3: QR CODE & PUBLIC READ-ONLY HOUSEHOLD LOOKUP + UPDATE REQUESTS
  // =========================================================================
  app.get('/api/households/:id/qr', requireAuth, async (req, res) => {
    const id = Number(req.params.id);
    const hh = db.prepare('SELECT id, address, head_name, qr_token FROM households WHERE id = ? AND deleted_at IS NULL').get(id);
    if (!hh) return res.status(404).json({ error: 'Không tìm thấy hộ gia đình.' });

    const token = ensureHouseholdQrToken(id);
    const url = `${getBaseUrl(req)}/tra-cuu/${token}`;
    const qrDataUrl = await QRCode.toDataURL(url, {
      width: 240,
      margin: 2,
      color: { dark: '#2A1F1A', light: '#FFFFFF' },
    });

    res.json({ token, url, qrDataUrl, address: hh.address, head_name: hh.head_name });
  });

  // PUBLIC (No login) read-only family portal by unguessable qr_token
  app.get('/api/public/household/:token', publicQrLookupLimiter, (req, res) => {
    const token = cleanSpaces(req.params.token || '');
    const year = Number(req.query.year) || 2026;
    if (!token || token.length < 8) return res.status(404).json({ error: 'Mã tra cứu không hợp lệ.' });

    const hh = db
      .prepare('SELECT id, address, head_name, register_cung_sao, register_cau_an, register_cau_sieu FROM households WHERE qr_token = ? AND deleted_at IS NULL')
      .get(token);
    if (!hh) return res.status(404).json({ error: 'Không tìm thấy hồ sơ gia đình với mã QR này.' });

    const saoMap = getSaoHanMap(year);
    const membersRaw = db
      .prepare('SELECT id, full_name, dharma_name, gender, birth_year, relation, register_cung_sao, register_cau_an FROM buddhists WHERE household_id = ? AND deleted_at IS NULL ORDER BY birth_year ASC')
      .all(hh.id);

    const members = membersRaw.map((m) => {
      const enriched = enrichBuddhist(m, year, saoMap);
      const tuVi = computeFullTuVi({
        fullName: m.full_name,
        gender: m.gender,
        birthYear: m.birth_year,
        targetYear: year,
        customSaoRule: saoMap.get(`${enriched.age}:${m.gender}`),
      });
      return {
        ...enriched,
        nap_am: tuVi.napAm.name,
        nap_am_element: tuVi.napAm.element,
        sao_ritual: tuVi.saoHan.saoRitual,
        sao_meaning: tuVi.saoHan.saoMeaning,
        han_meaning: tuVi.saoHan.hanMeaning,
        thai_tue: tuVi.thaiTue.status,
        tam_tai: tuVi.tamTai.status,
      };
    });

    const cauSieu = db
      .prepare('SELECT id, deceased_name, dharma_name, death_date_lunar, relation, ritual_year, ritual_occasion FROM cau_sieu_records WHERE household_id = ? AND deleted_at IS NULL ORDER BY ritual_year DESC')
      .all(hh.id);

    const yearStatus = db
      .prepare('SELECT registered, paid, so_printed, so_delivered FROM household_year_status WHERE household_id = ? AND year = ?')
      .get(hh.id, year);

    res.json({
      temple: 'Chùa Chơn Giác',
      year,
      yearCanChi: getCanChi(year),
      household: {
        address: hh.address,
        head_name: hh.head_name,
        register_cung_sao: hh.register_cung_sao,
        register_cau_an: hh.register_cau_an,
        register_cau_sieu: hh.register_cau_sieu,
      },
      yearStatus: yearStatus || null,
      members,
      cauSieu,
    });
  });

  // PUBLIC (No login) Buddhist submits update request via QR page
  app.post('/api/public/household/:token/request', publicQrSubmitLimiter, (req, res) => {
    const token = cleanSpaces(req.params.token || '');
    const hh = db.prepare('SELECT id, address FROM households WHERE qr_token = ? AND deleted_at IS NULL').get(token);
    if (!hh) return res.status(404).json({ error: 'Không tìm thấy hồ sơ gia đình.' });

    const requesterName = cleanSpaces(req.body?.requester_name || '');
    const requesterPhone = cleanSpaces(req.body?.requester_phone || '');
    const requestType = cleanSpaces(req.body?.request_type || 'Cập nhật thông tin');
    const message = cleanSpaces(req.body?.message || '');

    if (!requesterName || !message) {
      return res.status(400).json({ error: 'Vui lòng nhập họ tên người gửi và nội dung cần cập nhật.' });
    }
    if (message.length > 1500) {
      return res.status(400).json({ error: 'Nội dung quá dài (tối đa 1500 ký tự).' });
    }

    const info = db
      .prepare(`
        INSERT INTO qr_update_requests (household_id, requester_name, requester_phone, request_type, message)
        VALUES (?, ?, ?, ?, ?)
      `)
      .run(hh.id, requesterName, requesterPhone, requestType, message);

    res.status(201).json({
      ok: true,
      id: Number(info.lastInsertRowid),
      message: 'Đã gửi yêu cầu cập nhật đến Văn phòng Chùa Chơn Giác. Quý Thầy / Thư ký sẽ sớm duyệt!',
    });
  });

  app.get('/api/qr-requests', requireAuth, (req, res) => {
    const status = cleanSpaces(req.query.status || '');
    const whereSql = status ? 'WHERE r.status = ?' : '';
    const params = status ? [status] : [];
    const items = db
      .prepare(`
        SELECT r.*, h.address, h.head_name
        FROM qr_update_requests r
        JOIN households h ON h.id = r.household_id
        ${whereSql}
        ORDER BY CASE WHEN r.status = 'pending' THEN 0 ELSE 1 END, r.id DESC
        LIMIT 200
      `)
      .all(...params);
    const pendingCount = db.prepare("SELECT COUNT(*) as c FROM qr_update_requests WHERE status = 'pending'").get().c;
    res.json({ pendingCount, items });
  });

  app.put('/api/qr-requests/:id', requireAuth, (req, res) => {
    const id = Number(req.params.id);
    const status = ['approved', 'rejected', 'pending'].includes(req.body?.status) ? req.body.status : null;
    if (!status) return res.status(400).json({ error: 'Trạng thái không hợp lệ.' });
    const row = db.prepare('SELECT * FROM qr_update_requests WHERE id = ?').get(id);
    if (!row) return res.status(404).json({ error: 'Không tìm thấy yêu cầu.' });

    db.prepare(`
      UPDATE qr_update_requests
      SET status = ?, reviewed_by = ?, reviewed_at = datetime('now', 'localtime')
      WHERE id = ?
    `).run(status, req.user.full_name, id);

    logAudit(req.user, 'approve', 'household', row.household_id, `Cập nhật yêu cầu QR #${id} (${row.requester_name}) -> ${status}`);
    res.json({ ok: true });
  });

  // =========================================================================
  // FEATURE 4: LỊCH ÂM DƯƠNG & NHẮC LỊCH CÚNG GIỖ / CÚNG SAO / CÚNG CĂN
  // =========================================================================
  app.get('/api/lunar/month', requireAuth, (req, res) => {
    const now = new Date();
    const year = Number(req.query.year) || now.getFullYear();
    const month = Math.min(12, Math.max(1, Number(req.query.month) || now.getMonth() + 1));

    const cauSieuRows = db
      .prepare("SELECT id, deceased_name, dharma_name, petitioner_name, address, death_date_lunar FROM cau_sieu_records WHERE deleted_at IS NULL AND death_date_lunar != ''")
      .all();

    const cal = getMonthCalendar(year, month, cauSieuRows);
    const todayLunar = solarToLunar(now.getDate(), now.getMonth() + 1, now.getFullYear());
    res.json({ ...cal, todayLunar });
  });

  app.get('/api/lunar/upcoming', requireAuth, (req, res) => {
    const days = Math.min(90, Math.max(7, Number(req.query.days) || 40));
    const cauSieuRows = db
      .prepare("SELECT id, deceased_name, dharma_name, petitioner_name, address, death_date_lunar FROM cau_sieu_records WHERE deleted_at IS NULL AND death_date_lunar != ''")
      .all();
    const events = getUpcomingEvents(cauSieuRows, days, new Date());
    res.json({ days, events });
  });

  // =========================================================================
  // FEATURE 6: QUY Y TAM BẢO & LỄ MỪNG THỌ / CẦU THỌ
  // =========================================================================
  app.get('/api/longevity', requireAuth, (req, res) => {
    const year = Number(req.query.year) || 2026;
    const milestone = cleanSpaces(req.query.milestone || 'exact'); // 'exact' (70,75,80,85,90,95,100+) | 'all70' | '70'|'75'|'80'|'85'|'90'|'95'|'100'
    const q = stripAccents(req.query.q || '');

    const saoMap = getSaoHanMap(year);
    const where = ['b.deleted_at IS NULL', 'h.deleted_at IS NULL', '(? - b.birth_year + 1) >= 70'];
    const params = [year];

    if (milestone === 'exact') {
      where.push('((? - b.birth_year + 1) IN (70, 75, 80, 85, 90, 95) OR (? - b.birth_year + 1) >= 100)');
      params.push(year, year);
    } else if (['70', '75', '80', '85', '90', '95'].includes(milestone)) {
      where.push('(? - b.birth_year + 1) = ?');
      params.push(year, Number(milestone));
    } else if (milestone === '100') {
      where.push('(? - b.birth_year + 1) >= 100');
      params.push(year);
    }

    if (q) {
      for (const tok of q.split(' ').filter(Boolean)) {
        where.push('b.search_text LIKE ?');
        params.push(`%${tok}%`);
      }
    }

    const rows = db
      .prepare(`
        SELECT b.*, h.address, h.phone as household_phone, h.head_name as household_head
        FROM buddhists b
        JOIN households h ON h.id = b.household_id
        WHERE ${where.join(' AND ')}
        ORDER BY b.birth_year ASC, h.address ASC
        LIMIT 1000
      `)
      .all(...params);

    // Milestone summary counts for this year
    const milestoneCounts = db
      .prepare(`
        SELECT (? - b.birth_year + 1) as age, COUNT(*) as count
        FROM buddhists b
        JOIN households h ON h.id = b.household_id
        WHERE b.deleted_at IS NULL AND h.deleted_at IS NULL AND (? - b.birth_year + 1) >= 70
        GROUP BY age
      `)
      .all(year, year);

    const summary = { total70Plus: 0, m70: 0, m75: 0, m80: 0, m85: 0, m90: 0, m95: 0, m100Plus: 0 };
    for (const r of milestoneCounts) {
      summary.total70Plus += r.count;
      if (r.age === 70) summary.m70 += r.count;
      else if (r.age === 75) summary.m75 += r.count;
      else if (r.age === 80) summary.m80 += r.count;
      else if (r.age === 85) summary.m85 += r.count;
      else if (r.age === 90) summary.m90 += r.count;
      else if (r.age === 95) summary.m95 += r.count;
      else if (r.age >= 100) summary.m100Plus += r.count;
    }

    res.json({
      year,
      yearCanChi: getCanChi(year),
      summary,
      total: rows.length,
      items: rows.map((r) => enrichBuddhist(r, year, saoMap)),
    });
  });

  app.get('/api/quy-y', requireAuth, (req, res) => {
    const q = stripAccents(req.query.q || '');
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(10, Number(req.query.limit) || 30));
    const offset = (page - 1) * limit;

    const where = ["b.deleted_at IS NULL", "h.deleted_at IS NULL", "(b.dharma_name != '' OR b.quy_y_date != '')"];
    const params = [];
    if (q) {
      for (const tok of q.split(' ').filter(Boolean)) {
        where.push('b.search_text LIKE ?');
        params.push(`%${tok}%`);
      }
    }
    const whereSql = `WHERE ${where.join(' AND ')}`;
    const total = db
      .prepare(`SELECT COUNT(*) as c FROM buddhists b JOIN households h ON h.id = b.household_id ${whereSql}`)
      .get(...params).c;

    const items = db
      .prepare(`
        SELECT b.*, h.address, h.phone as household_phone, h.head_name as household_head
        FROM buddhists b
        JOIN households h ON h.id = b.household_id
        ${whereSql}
        ORDER BY b.updated_at DESC, b.id DESC
        LIMIT ? OFFSET ?
      `)
      .all(...params, limit, offset);

    res.json({ total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)), items });
  });

  app.post('/api/quy-y', requireAuth, (req, res) => {
    const dharmaName = cleanSpaces(req.body?.dharma_name || '');
    const quyYDate = cleanSpaces(req.body?.quy_y_date || '');
    const quyYMaster = cleanSpaces(req.body?.quy_y_master || '');
    const quyYTemple = cleanSpaces(req.body?.quy_y_temple || 'Chùa Chơn Giác');
    const notes = cleanSpaces(req.body?.notes || '');

    if (!dharmaName && !quyYDate) {
      return res.status(400).json({ error: 'Vui lòng nhập Pháp danh hoặc Ngày Quy Y.' });
    }

    // Mode 1: Existing Buddhist
    if (req.body?.buddhist_id) {
      const id = Number(req.body.buddhist_id);
      const b = db
        .prepare('SELECT b.*, h.address, h.phone FROM buddhists b JOIN households h ON h.id = b.household_id WHERE b.id = ? AND b.deleted_at IS NULL')
        .get(id);
      if (!b) return res.status(404).json({ error: 'Không tìm thấy Phật tử.' });

      const finalNotes = notes !== '' ? notes : b.notes || '';
      const searchText = stripAccents(
        `${b.full_name} ${dharmaName} ${b.address} ${b.phone || ''} ${b.birth_year} ${b.gender} ${finalNotes} ${quyYMaster} ${quyYTemple} ${quyYDate}`
      );
      db.prepare(`
        UPDATE buddhists
        SET dharma_name = ?, quy_y_date = ?, quy_y_master = ?, quy_y_temple = ?, notes = ?,
            search_text = ?, updated_at = datetime('now', 'localtime')
        WHERE id = ?
      `).run(dharmaName, quyYDate, quyYMaster, quyYTemple, finalNotes, searchText, id);

      rebuildHouseholdSearchText(b.household_id);
      logAudit(req.user, 'create', 'buddhist', id, `Ghi nhận Quy Y Tam Bảo cho "${b.full_name}" (PD: ${dharmaName || '—'})`);
      const updated = db
        .prepare('SELECT b.*, h.address, h.phone as household_phone FROM buddhists b JOIN households h ON h.id = b.household_id WHERE b.id = ?')
        .get(id);
      return res.status(201).json({ ok: true, buddhist: updated });
    }

    // Mode 2: Brand new Buddhist + Quy Y
    const fullName = cleanSpaces(req.body?.full_name || '');
    if (!fullName) return res.status(400).json({ error: 'Vui lòng nhập họ tên Phật tử.' });
    const gender = req.body?.gender === 'Nữ' ? 'Nữ' : 'Nam';
    const birthYear = Number(req.body?.birth_year);
    if (!Number.isFinite(birthYear) || birthYear < 1900 || birthYear > 2050) {
      return res.status(400).json({ error: 'Năm sinh không hợp lệ (1900 - 2050).' });
    }
    const address = cleanSpaces(req.body?.address || '') || 'Chưa có địa chỉ';
    const phone = cleanSpaces(req.body?.phone || '');
    const addressKey = stripAccents(address);

    let householdId;
    const existingHh = db.prepare('SELECT id, address, phone FROM households WHERE address_key = ? AND deleted_at IS NULL').get(addressKey);
    if (existingHh) {
      householdId = existingHh.id;
    } else {
      db.prepare("UPDATE households SET address_key = address_key || '::del::' || id WHERE address_key = ? AND deleted_at IS NOT NULL").run(addressKey);
      const hhInfo = db
        .prepare(`
          INSERT INTO households (address, address_key, head_name, phone, source_files, search_text, qr_token)
          VALUES (?, ?, ?, ?, 'Quy Y', ?, ?)
        `)
        .run(address, addressKey, fullName, phone, stripAccents(`${address} ${fullName} ${phone}`), generateQrToken());
      householdId = Number(hhInfo.lastInsertRowid);
    }

    const nameKey = stripAccents(fullName);
    const searchText = stripAccents(
      `${fullName} ${dharmaName} ${address} ${phone} ${birthYear} ${gender} ${notes} ${quyYMaster} ${quyYTemple} ${quyYDate}`
    );
    const info = db
      .prepare(`
        INSERT INTO buddhists (
          household_id, full_name, name_key, dharma_name, gender, birth_year,
          register_cung_sao, register_cau_an, quy_y_date, quy_y_master, quy_y_temple,
          notes, source_files, search_text
        ) VALUES (?, ?, ?, ?, ?, ?, 1, 1, ?, ?, ?, ?, 'Quy Y', ?)
      `)
      .run(householdId, fullName, nameKey, dharmaName, gender, birthYear, quyYDate, quyYMaster, quyYTemple, notes, searchText);

    const newId = Number(info.lastInsertRowid);
    rebuildHouseholdSearchText(householdId);
    logAudit(req.user, 'create', 'buddhist', newId, `Thêm mới Phật tử Quy Y "${fullName}" (PD: ${dharmaName || '—'})`);
    const created = db
      .prepare('SELECT b.*, h.address, h.phone as household_phone FROM buddhists b JOIN households h ON h.id = b.household_id WHERE b.id = ?')
      .get(newId);
    res.status(201).json({ ok: true, buddhist: created });
  });

  app.put('/api/quy-y/:buddhistId', requireAuth, (req, res) => {
    const id = Number(req.params.buddhistId);
    const b = db
      .prepare('SELECT b.*, h.address, h.phone FROM buddhists b JOIN households h ON h.id = b.household_id WHERE b.id = ? AND b.deleted_at IS NULL')
      .get(id);
    if (!b) return res.status(404).json({ error: 'Không tìm thấy Phật tử.' });

    const fullName = cleanSpaces(req.body?.full_name ?? b.full_name);
    if (!fullName) return res.status(400).json({ error: 'Họ tên không được để trống.' });
    const gender = req.body?.gender ? (req.body.gender === 'Nữ' ? 'Nữ' : 'Nam') : b.gender;
    const birthYear = req.body?.birth_year ? Number(req.body.birth_year) : b.birth_year;
    if (!Number.isFinite(birthYear) || birthYear < 1900 || birthYear > 2050) {
      return res.status(400).json({ error: 'Năm sinh không hợp lệ.' });
    }
    const dharmaName = cleanSpaces(req.body?.dharma_name ?? b.dharma_name);
    const quyYDate = cleanSpaces(req.body?.quy_y_date ?? b.quy_y_date);
    const quyYMaster = cleanSpaces(req.body?.quy_y_master ?? b.quy_y_master);
    const quyYTemple = cleanSpaces(req.body?.quy_y_temple ?? (b.quy_y_temple || 'Chùa Chơn Giác'));
    const notes = cleanSpaces(req.body?.notes ?? b.notes ?? '');
    const nameKey = stripAccents(fullName);
    const searchText = stripAccents(
      `${fullName} ${dharmaName} ${b.address} ${b.phone || ''} ${birthYear} ${gender} ${notes} ${quyYMaster} ${quyYTemple} ${quyYDate}`
    );

    db.prepare(`
      UPDATE buddhists
      SET full_name = ?, name_key = ?, gender = ?, birth_year = ?,
          dharma_name = ?, quy_y_date = ?, quy_y_master = ?, quy_y_temple = ?, notes = ?,
          search_text = ?, updated_at = datetime('now', 'localtime')
      WHERE id = ?
    `).run(fullName, nameKey, gender, birthYear, dharmaName, quyYDate, quyYMaster, quyYTemple, notes, searchText, id);

    rebuildHouseholdSearchText(b.household_id);
    logAudit(req.user, 'update', 'buddhist', id, `Cập nhật Quy Y Tam Bảo cho Phật tử "${fullName}" (Pháp danh: ${dharmaName || '—'})`);
    res.json({
      ok: true,
      buddhist: db
        .prepare('SELECT b.*, h.address, h.phone as household_phone FROM buddhists b JOIN households h ON h.id = b.household_id WHERE b.id = ?')
        .get(id),
    });
  });

  // Remove Quy Y info (clears Quy Y fields while preserving the Buddhist in their household!)
  app.delete('/api/quy-y/:buddhistId', requireAuth, (req, res) => {
    const id = Number(req.params.buddhistId);
    const b = db
      .prepare('SELECT b.*, h.address, h.phone FROM buddhists b JOIN households h ON h.id = b.household_id WHERE b.id = ? AND b.deleted_at IS NULL')
      .get(id);
    if (!b) return res.status(404).json({ error: 'Không tìm thấy hồ sơ Quy Y.' });

    const searchText = stripAccents(`${b.full_name} ${b.address} ${b.phone || ''} ${b.birth_year} ${b.gender} ${b.notes || ''}`);
    db.prepare(`
      UPDATE buddhists
      SET dharma_name = '', quy_y_date = '', quy_y_master = '', quy_y_temple = '',
          search_text = ?, updated_at = datetime('now', 'localtime')
      WHERE id = ?
    `).run(searchText, id);

    rebuildHouseholdSearchText(b.household_id);
    logAudit(req.user, 'delete', 'buddhist', id, `Gỡ thông tin Quy Y Tam Bảo của Phật tử "${b.full_name}" (PD cũ: ${b.dharma_name || '—'})`);
    res.json({ ok: true });
  });

  app.get('/api/quy-y/export', requireAuth, (req, res) => {
    const rows = db
      .prepare(`
        SELECT b.*, h.address, h.phone as household_phone
        FROM buddhists b
        JOIN households h ON h.id = b.household_id
        WHERE b.deleted_at IS NULL AND h.deleted_at IS NULL AND (b.dharma_name != '' OR b.quy_y_date != '')
        ORDER BY b.updated_at DESC, b.id DESC
      `)
      .all();
    const header = ['STT', 'Họ & Tên', 'Pháp Danh', 'Giới Tính', 'Năm Sinh', 'Ngày Quy Y', 'Thầy Bổn Sư', 'Chùa Quy Y', 'Địa Chỉ', 'Điện Thoại', 'Ghi Chú'];
    const lines = [header.map(safeCsvCell).join(',')];
    rows.forEach((r, i) => {
      lines.push([
        i + 1, r.full_name, r.dharma_name, r.gender, r.birth_year, r.quy_y_date,
        r.quy_y_master, r.quy_y_temple || 'Chùa Chơn Giác', r.address, r.household_phone || '', r.notes || ''
      ].map(safeCsvCell).join(','));
    });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="so-quy-y-tam-bao.csv"');
    res.send('\uFEFF' + lines.join('\r\n'));
  });

  // =========================================================================
  // FEATURE 7: SAO LƯU & TẢI BACKUP SQLITE (ADMIN ONLY)
  // =========================================================================
  app.get('/api/backups', requireAuth, requireAdmin, (req, res) => {
    res.json({ backups: listBackups() });
  });

  app.post('/api/backups', requireAuth, requireAdmin, (req, res) => {
    try {
      const created = createBackup('manual', req.user);
      res.status(201).json({ ok: true, backup: created });
    } catch (err) {
      res.status(500).json({ error: 'Không thể tạo bản sao lưu dữ liệu.' });
    }
  });

  app.get('/api/backups/download/:filename', requireAuth, requireAdmin, (req, res) => {
    const full = getSafeBackupPath(req.params.filename);
    if (!full) return res.status(404).json({ error: 'Không tìm thấy file sao lưu.' });
    logAudit(req.user, 'backup', 'system', null, `Tải xuống bản sao lưu: ${req.params.filename}`);
    res.download(full);
  });

  app.delete('/api/backups/:filename', requireAuth, requireAdmin, (req, res) => {
    const ok = deleteBackup(req.params.filename, req.user);
    if (!ok) return res.status(404).json({ error: 'Không tìm thấy file sao lưu.' });
    res.json({ ok: true });
  });

  // =========================================================================
  // FEATURE 8: NHẬT KÝ CHỈNH SỬA (AUDIT LOG) & THÙNG RÁC KHÔI PHỤC
  // =========================================================================
  app.get('/api/audit-logs', requireAuth, (req, res) => {
    const q = stripAccents(req.query.q || '');
    const action = cleanSpaces(req.query.action || '');
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(15, Number(req.query.limit) || 30));
    const offset = (page - 1) * limit;

    const where = [];
    const params = [];
    if (action) {
      where.push('action = ?');
      params.push(action);
    }
    if (q) {
      where.push('(lower(summary) LIKE ? OR lower(username) LIKE ? OR lower(full_name) LIKE ?)');
      params.push(`%${q}%`, `%${q}%`, `%${q}%`);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const total = db.prepare(`SELECT COUNT(*) as c FROM audit_logs ${whereSql}`).get(...params).c;
    const items = db
      .prepare(`SELECT * FROM audit_logs ${whereSql} ORDER BY id DESC LIMIT ? OFFSET ?`)
      .all(...params, limit, offset);

    res.json({ total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)), items });
  });

  app.get('/api/trash', requireAuth, (req, res) => {
    const households = db
      .prepare(`
        SELECT h.*, (SELECT COUNT(*) FROM buddhists b WHERE b.household_id = h.id) as member_count
        FROM households h
        WHERE h.deleted_at IS NOT NULL
        ORDER BY h.deleted_at DESC
        LIMIT 100
      `)
      .all();

    const buddhists = db
      .prepare(`
        SELECT b.*, h.address, h.deleted_at as hh_deleted_at
        FROM buddhists b
        JOIN households h ON h.id = b.household_id
        WHERE b.deleted_at IS NOT NULL AND h.deleted_at IS NULL
        ORDER BY b.deleted_at DESC
        LIMIT 150
      `)
      .all();

    const cauSieu = db
      .prepare(`
        SELECT cs.*, h.address as hh_address
        FROM cau_sieu_records cs
        LEFT JOIN households h ON h.id = cs.household_id
        WHERE cs.deleted_at IS NOT NULL
        ORDER BY cs.deleted_at DESC
        LIMIT 150
      `)
      .all();

    res.json({
      total: households.length + buddhists.length + cauSieu.length,
      households,
      buddhists,
      cauSieu,
    });
  });

  app.post('/api/trash/restore', requireAuth, (req, res) => {
    const type = req.body?.type;
    const id = Number(req.body?.id);
    if (!id) return res.status(400).json({ error: 'Thiếu mã mục cần khôi phục.' });

    if (type === 'household') {
      const hh = db.prepare('SELECT id, address FROM households WHERE id = ? AND deleted_at IS NOT NULL').get(id);
      if (!hh) return res.status(404).json({ error: 'Không tìm thấy hộ gia đình trong thùng rác.' });
      db.prepare('UPDATE households SET deleted_at = NULL WHERE id = ?').run(id);
      db.prepare('UPDATE buddhists SET deleted_at = NULL WHERE household_id = ?').run(id);
      rebuildHouseholdSearchText(id);
      logAudit(req.user, 'restore', 'household', id, `Khôi phục hộ gia đình "${hh.address}" từ thùng rác`);
      return res.json({ ok: true });
    }

    if (type === 'buddhist') {
      const b = db.prepare('SELECT id, full_name, household_id FROM buddhists WHERE id = ? AND deleted_at IS NOT NULL').get(id);
      if (!b) return res.status(404).json({ error: 'Không tìm thấy Phật tử trong thùng rác.' });
      db.prepare('UPDATE buddhists SET deleted_at = NULL WHERE id = ?').run(id);
      rebuildHouseholdSearchText(b.household_id);
      logAudit(req.user, 'restore', 'buddhist', id, `Khôi phục Phật tử "${b.full_name}" từ thùng rác`);
      return res.json({ ok: true });
    }

    if (type === 'cau_sieu') {
      const cs = db.prepare('SELECT id, deceased_name, household_id FROM cau_sieu_records WHERE id = ? AND deleted_at IS NOT NULL').get(id);
      if (!cs) return res.status(404).json({ error: 'Không tìm thấy hồ sơ Cầu Siêu trong thùng rác.' });
      db.prepare('UPDATE cau_sieu_records SET deleted_at = NULL WHERE id = ?').run(id);
      if (cs.household_id) rebuildHouseholdSearchText(cs.household_id);
      logAudit(req.user, 'restore', 'cau_sieu', id, `Khôi phục hồ sơ Cầu Siêu "${cs.deceased_name}" từ thùng rác`);
      return res.json({ ok: true });
    }

    res.status(400).json({ error: 'Loại dữ liệu không hợp lệ.' });
  });

  app.delete('/api/trash/purge', requireAuth, requireAdmin, (req, res) => {
    const type = req.body?.type || req.query.type;
    const id = Number(req.body?.id || req.query.id);
    if (!id) return res.status(400).json({ error: 'Thiếu mã mục cần xóa vĩnh viễn.' });

    if (type === 'household') {
      const hh = db.prepare('SELECT address FROM households WHERE id = ? AND deleted_at IS NOT NULL').get(id);
      if (!hh) return res.status(404).json({ error: 'Không tìm thấy hộ gia đình trong thùng rác.' });
      db.prepare('DELETE FROM households WHERE id = ?').run(id);
      logAudit(req.user, 'purge', 'household', id, `Xóa vĩnh viễn hộ gia đình "${hh.address}"`);
      return res.json({ ok: true });
    }
    if (type === 'buddhist') {
      const b = db.prepare('SELECT full_name FROM buddhists WHERE id = ? AND deleted_at IS NOT NULL').get(id);
      if (!b) return res.status(404).json({ error: 'Không tìm thấy Phật tử trong thùng rác.' });
      db.prepare('DELETE FROM buddhists WHERE id = ?').run(id);
      logAudit(req.user, 'purge', 'buddhist', id, `Xóa vĩnh viễn Phật tử "${b.full_name}"`);
      return res.json({ ok: true });
    }
    if (type === 'cau_sieu') {
      const cs = db.prepare('SELECT deceased_name FROM cau_sieu_records WHERE id = ? AND deleted_at IS NOT NULL').get(id);
      if (!cs) return res.status(404).json({ error: 'Không tìm thấy hồ sơ Cầu Siêu trong thùng rác.' });
      db.prepare('DELETE FROM cau_sieu_records WHERE id = ?').run(id);
      logAudit(req.user, 'purge', 'cau_sieu', id, `Xóa vĩnh viễn hồ sơ Cầu Siêu "${cs.deceased_name}"`);
      return res.json({ ok: true });
    }
    res.status(400).json({ error: 'Loại dữ liệu không hợp lệ.' });
  });
}

module.exports = {
  registerExtraRoutes,
  ensureHouseholdQrToken,
};
