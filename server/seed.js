const fs = require('fs');
const path = require('path');
const { db } = require('./db');
const { importMdbBuffer, ensureSaoHanYear } = require('./importer');

const RAW_DIR = path.join(__dirname, '..', 'data', 'raw');

// Import order: oldest -> secondary 2026 -> primary 2026 (so primary 2026 wins on any 1-year age diff)
const FILES_TO_IMPORT = [
  { file: 'SAOGOC2025ChonGiacV2.MDB', year: 2025, tag: '2025' },
  { file: 'SAOGOC2026ChonGiac_1.MDB_2', year: 2026, tag: '2026 (Bản 2)' },
  { file: 'SAOGOC2026ChonGiac_1.MDB', year: 2026, tag: '2026 (Chính)' },
];

function runSeed() {
  const existing = db.prepare('SELECT COUNT(*) as c FROM buddhists').get().c;
  if (existing > 0 && !process.argv.includes('--force')) {
    console.log(`Database already has ${existing} buddhists. Pass --force to re-import.`);
    return;
  }

  if (process.argv.includes('--force')) {
    console.log('Clearing existing buddhists, households, sao_han_rules, import_logs...');
    db.exec('DELETE FROM buddhists; DELETE FROM households; DELETE FROM sao_han_rules; DELETE FROM import_logs;');
  }

  for (const item of FILES_TO_IMPORT) {
    const fullPath = path.join(RAW_DIR, item.file);
    if (!fs.existsSync(fullPath)) {
      console.warn(`File not found: ${fullPath}`);
      continue;
    }
    console.log(`Importing ${item.file} (Year ${item.year})...`);
    const buf = fs.readFileSync(fullPath);
    const res = importMdbBuffer(buf, item.file, {
      sourceYear: item.year,
      sourceTag: item.tag,
      importedBy: 'initial-seed',
    });
    console.log('  Result:', JSON.stringify(res));
  }

  // Also pre-generate SaoHan table for 2027 (Đinh Mùi) so users can preview next year immediately
  ensureSaoHanYear(2027);

  const hhCount = db.prepare('SELECT COUNT(*) as c FROM households').get().c;
  const bCount = db.prepare('SELECT COUNT(*) as c FROM buddhists').get().c;
  const shCount = db.prepare('SELECT COUNT(*) as c FROM sao_han_rules').get().c;
  console.log(`\nDONE! Total households: ${hhCount}, total buddhists: ${bCount}, sao_han_rules: ${shCount}`);
}

runSeed();
