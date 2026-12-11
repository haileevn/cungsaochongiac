const fs = require('fs');
const path = require('path');
const MDBReader = require('mdb-reader').default;
const { db, generateQrToken } = require('./db');
const {
  vniToUnicode,
  stripAccents,
  cleanSpaces,
  titleCaseVietnameseName,
  normalizeAddress,
  normalizeGender,
} = require('./vni');
const { getCanChi, generateSaoHanTableForYear } = require('./saoHan');

function detectYearFromMdb(reader, filename) {
  // Try filename first if it clearly has 202x
  const m = String(filename || '').match(/(20[1-4][0-9])/);
  if (m) return parseInt(m[1], 10);

  // Fallback: check SaoHan table Tuoi = 1 Can Chi
  try {
    const tables = reader.getTableNames();
    if (tables.includes('SaoHan')) {
      const rows = reader.getTable('SaoHan').getData();
      const age1 = rows.find(r => Number(r.Tuoi) === 1);
      if (age1 && age1.SanhNam) {
        const cc = stripAccents(vniToUnicode(age1.SanhNam));
        for (let y = 2020; y <= 2035; y++) {
          if (stripAccents(getCanChi(y)) === cc) return y;
        }
      }
    }
  } catch (_) {}

  return new Date().getFullYear();
}

function mergeSourceTag(existing, tag) {
  const parts = new Set(
    String(existing || '')
      .split(',')
      .map(s => s.trim())
      .filter(Boolean)
  );
  if (tag) parts.add(tag);
  return [...parts].join(', ');
}

function rebuildHouseholdSearchText(householdId) {
  const hh = db.prepare('SELECT id, address, head_name, phone, notes FROM households WHERE id = ?').get(householdId);
  if (!hh) return;
  const members = db.prepare('SELECT full_name, dharma_name FROM buddhists WHERE household_id = ? AND deleted_at IS NULL').all(householdId);
  const deceased = db.prepare('SELECT deceased_name, dharma_name FROM cau_sieu_records WHERE household_id = ? AND deleted_at IS NULL').all(householdId);
  const parts = [
    hh.address,
    hh.head_name,
    hh.phone,
    hh.notes,
    ...members.map(m => `${m.full_name} ${m.dharma_name || ''}`),
    ...deceased.map(d => `${d.deceased_name} ${d.dharma_name || ''}`),
  ];
  const searchText = stripAccents(parts.join(' '));
  db.prepare('UPDATE households SET search_text = ? WHERE id = ?').run(searchText, householdId);
}

function importMdbBuffer(buffer, filename, options = {}) {
  const reader = new MDBReader(buffer);
  const tables = reader.getTableNames();
  const sourceYear = Number(options.sourceYear) || detectYearFromMdb(reader, filename);
  const importedBy = options.importedBy || 'system';
  const sourceTag = options.sourceTag || path.basename(filename);

  let saoHanImported = 0;
  let totalRows = 0;
  let householdsAdded = 0;
  let buddhistsAdded = 0;
  let buddhistsUpdated = 0;

  const upsertSaoHan = db.prepare(`
    INSERT INTO sao_han_rules (year, age, gender, can_chi, sao, han, thang_ky)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(year, age, gender) DO UPDATE SET
      can_chi = excluded.can_chi,
      sao = excluded.sao,
      han = excluded.han,
      thang_ky = excluded.thang_ky
  `);

  const findHousehold = db.prepare('SELECT id, head_name, source_files FROM households WHERE address_key = ? AND deleted_at IS NULL');
  const insertHousehold = db.prepare(`
    INSERT INTO households (address, address_key, head_name, source_files, search_text, qr_token)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const updateHouseholdSource = db.prepare(`
    UPDATE households SET source_files = ?, updated_at = datetime('now', 'localtime') WHERE id = ?
  `);

  const findBuddhistExact = db.prepare(`
    SELECT id, birth_year, source_files FROM buddhists
    WHERE household_id = ? AND name_key = ? AND gender = ?
  `);
  const insertBuddhist = db.prepare(`
    INSERT INTO buddhists (
      household_id, full_name, name_key, gender, birth_year,
      register_cung_sao, register_cau_an, source_files, search_text
    ) VALUES (?, ?, ?, ?, ?, 1, 1, ?, ?)
  `);
  const updateBuddhist = db.prepare(`
    UPDATE buddhists SET
      full_name = ?,
      birth_year = ?,
      source_files = ?,
      search_text = ?,
      updated_at = datetime('now', 'localtime')
    WHERE id = ?
  `);

  const touchedHouseholdIds = new Set();

  db.exec('BEGIN TRANSACTION');
  try {
    // 1. Import SaoHan table if present
    if (tables.includes('SaoHan')) {
      const saoRows = reader.getTable('SaoHan').getData();
      for (const r of saoRows) {
        const age = Number(r.Tuoi);
        if (!age || age < 1 || age > 120) continue;
        const gender = normalizeGender(r.GioiTinh);
        const canChi = cleanSpaces(vniToUnicode(r.SanhNam || getCanChi(sourceYear - age + 1)));
        const sao = cleanSpaces(vniToUnicode(r.Sao || 'Không Có'));
        const han = cleanSpaces(vniToUnicode(r.Han || 'Không Có'));
        const thangKy = cleanSpaces(vniToUnicode(r['Thang Ky'] || r.ThangKy || 'Không Có'));
        upsertSaoHan.run(sourceYear, age, gender, canChi, sao, han, thangKy);
        saoHanImported++;
      }
    }

    // 2. Import Ten table if present
    if (tables.includes('Ten')) {
      const tenRows = reader.getTable('Ten').getData();
      totalRows = tenRows.length;

      for (const r of tenRows) {
        const rawName = vniToUnicode(r.Ten || '');
        const fullName = titleCaseVietnameseName(rawName);
        if (!fullName) continue;

        const rawAddr = vniToUnicode(r.Diachi || '');
        const address = normalizeAddress(rawAddr) || 'Chưa có địa chỉ';
        const addressKey = stripAccents(address);
        const nameKey = stripAccents(fullName);
        const gender = normalizeGender(r.GioiTinh);

        let age = Number(r.Tuoi);
        if (!Number.isFinite(age) || age < 1 || age > 130) age = 1;
        const birthYear = sourceYear - age + 1;

        // Find or create household
        let hh = findHousehold.get(addressKey);
        let householdId;
        if (!hh) {
          const info = insertHousehold.run(
            address,
            addressKey,
            fullName,
            sourceTag,
            stripAccents(`${address} ${fullName}`),
            generateQrToken()
          );
          householdId = Number(info.lastInsertRowid);
          householdsAdded++;
        } else {
          householdId = hh.id;
          const merged = mergeSourceTag(hh.source_files, sourceTag);
          if (merged !== hh.source_files) {
            updateHouseholdSource.run(merged, householdId);
          }
        }
        touchedHouseholdIds.add(householdId);

        // Deduplicate buddhist within household (same name_key + gender, birth_year within +-1)
        const existingMatches = findBuddhistExact.all(householdId, nameKey, gender);
        const matched = existingMatches.find(m => Math.abs(m.birth_year - birthYear) <= 1);
        const searchText = stripAccents(`${fullName} ${address} ${birthYear} ${gender}`);

        if (!matched) {
          insertBuddhist.run(
            householdId,
            fullName,
            nameKey,
            gender,
            birthYear,
            sourceTag,
            searchText
          );
          buddhistsAdded++;
        } else {
          const mergedTag = mergeSourceTag(matched.source_files, sourceTag);
          // Prefer birthYear from the newer/later imported file
          updateBuddhist.run(fullName, birthYear, mergedTag, searchText, matched.id);
          buddhistsUpdated++;
        }
      }
    }

    // 3. Rebuild search_text for all touched households so searching by member name works instantly
    for (const hhId of touchedHouseholdIds) {
      rebuildHouseholdSearchText(hhId);
    }

    // 4. Record import log
    db.prepare(`
      INSERT INTO import_logs (
        filename, source_year, total_rows, households_added,
        buddhists_added, buddhists_updated, imported_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(filename, sourceYear, totalRows, householdsAdded, buddhistsAdded, buddhistsUpdated, importedBy);

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return {
    filename,
    sourceYear,
    saoHanImported,
    totalRows,
    householdsAdded,
    buddhistsAdded,
    buddhistsUpdated,
  };
}

function ensureSaoHanYear(year) {
  const count = db.prepare('SELECT COUNT(*) as c FROM sao_han_rules WHERE year = ?').get(year).c;
  if (count > 0) return count;
  const rows = generateSaoHanTableForYear(year);
  const stmt = db.prepare(`
    INSERT OR IGNORE INTO sao_han_rules (year, age, gender, can_chi, sao, han, thang_ky)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  db.exec('BEGIN TRANSACTION');
  try {
    for (const r of rows) {
      stmt.run(r.year, r.age, r.gender, r.can_chi, r.sao, r.han, r.thang_ky);
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  return rows.length;
}

module.exports = {
  importMdbBuffer,
  rebuildHouseholdSearchText,
  ensureSaoHanYear,
  detectYearFromMdb,
};
