// Single-pass VNI-Windows to Unicode converter + Vietnamese text normalization utilities

const UNI_ONLY_RE = /[\u0102\u0103\u0110\u0111\u0128\u0129\u0168\u0169\u01A0\u01A1\u01AF\u01B0\u1EA0-\u1EF9]/;
const VNI_ONLY_RE = /[ñÑöÖæÆîÎøØûÛïÏëËüÜäÄåÅ]|(?:[aAeEoOuUyY][ùøûõïÙØÛÕÏ])|(?:[aAeEoO][âáàåãäÂÁÀÅÃÄ])|(?:[aA][êéèúüëÊÉÈÚÜË])|(?:[ôÔöÖ][ùøûõïÙØÛÕÏ])/;

// Build all 2-char VNI-Windows pairs (including mixed-case typos like HaØ, Aù)
const BASE_VNI_PAIRS = [
  // a
  ['a', 'ù', 'á'], ['a', 'ø', 'à'], ['a', 'û', 'ả'], ['a', 'õ', 'ã'], ['a', 'ï', 'ạ'],
  ['a', 'â', 'â'], ['a', 'á', 'ấ'], ['a', 'à', 'ầ'], ['a', 'å', 'ẩ'], ['a', 'ã', 'ẫ'], ['a', 'ä', 'ậ'],
  ['a', 'ê', 'ă'], ['a', 'é', 'ắ'], ['a', 'è', 'ằ'], ['a', 'ú', 'ẳ'], ['a', 'ü', 'ẵ'], ['a', 'ë', 'ặ'],
  // e
  ['e', 'ù', 'é'], ['e', 'ø', 'è'], ['e', 'û', 'ẻ'], ['e', 'õ', 'ẽ'], ['e', 'ï', 'ẹ'],
  ['e', 'â', 'ê'], ['e', 'á', 'ế'], ['e', 'à', 'ề'], ['e', 'å', 'ể'], ['e', 'ã', 'ễ'], ['e', 'ä', 'ệ'],
  // o
  ['o', 'ù', 'ó'], ['o', 'ø', 'ò'], ['o', 'û', 'ỏ'], ['o', 'õ', 'õ'], ['o', 'ï', 'ọ'],
  ['o', 'â', 'ô'], ['o', 'á', 'ố'], ['o', 'à', 'ồ'], ['o', 'å', 'ổ'], ['o', 'ã', 'ỗ'], ['o', 'ä', 'ộ'],
  // o-horn (VNI ô -> ơ)
  ['ô', 'ù', 'ớ'], ['ô', 'ø', 'ờ'], ['ô', 'û', 'ở'], ['ô', 'õ', 'ỡ'], ['ô', 'ï', 'ợ'],
  ['ơ', 'ù', 'ớ'], ['ơ', 'ø', 'ờ'], ['ơ', 'û', 'ở'], ['ơ', 'õ', 'ỡ'], ['ơ', 'ï', 'ợ'],
  // u
  ['u', 'ù', 'ú'], ['u', 'ø', 'ù'], ['u', 'û', 'ủ'], ['u', 'õ', 'ũ'], ['u', 'ï', 'ụ'],
  // u-horn (VNI ö -> ư)
  ['ö', 'ù', 'ứ'], ['ö', 'ø', 'ừ'], ['ö', 'û', 'ử'], ['ö', 'õ', 'ữ'], ['ö', 'ï', 'ự'],
  ['ư', 'ù', 'ứ'], ['ư', 'ø', 'ừ'], ['ư', 'û', 'ử'], ['ư', 'õ', 'ữ'], ['ư', 'ï', 'ự'],
  // y
  ['y', 'ù', 'ý'], ['y', 'ø', 'ỳ'], ['y', 'û', 'ỷ'], ['y', 'õ', 'ỹ'], ['y', 'ï', 'ỵ'],
];

const VNI_PAIR_MAP = new Map();
for (const [b, m, res] of BASE_VNI_PAIRS) {
  const B = b.toUpperCase();
  const M = m.toUpperCase();
  const RES = res.toLocaleUpperCase('vi-VN');
  VNI_PAIR_MAP.set(b + m, res);
  VNI_PAIR_MAP.set(b + M, res);
  VNI_PAIR_MAP.set(B + M, RES);
  VNI_PAIR_MAP.set(B + m, RES);
}

// Single-pass regex matching every 2-char VNI pair
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const VNI_PAIR_RE = new RegExp(
  [...VNI_PAIR_MAP.keys()].map(escapeRe).join('|'),
  'g'
);

const VNI_UNAMBIGUOUS_SINGLE = {
  'ñ': 'đ', 'Ñ': 'Đ',
  'ö': 'ư', 'Ö': 'Ư',
  'æ': 'ỉ', 'Æ': 'Ỉ',
  'î': 'ỵ', 'Î': 'Ỵ',
};

const UNICODE_O_WORDS = new Set([
  'hòa', 'hóa', 'phó', 'ngó', 'có', 'đó', 'bó', 'chó', 'lò', 'đò', 'cò', 'ngò', 'mò', 'bò', 'vò', 'sò', 'tóc', 'ngọc', 'sói', 'gó', 'nó', 'xóm',
  'tô', 'ngô', 'cô', 'đô', 'vô', 'ô', 'đông', 'công', 'thông', 'tôn', 'môn', 'bôn', 'khôi', 'đôi', 'sông', 'bông', 'lông', 'hôn', 'ôn', 'côn', 'nông', 'không', 'trông', 'chông', 'rông', 'mông', 'hông', 'tông', 'phông', 'lôi', 'bôi', 'trôi', 'xôi', 'nôi', 'môi', 'dôi', 'thôi', 'ngôi', 'côi', 'phôi'
]);

const VNI_AMBIG_WORDS = new Set([
  'thò', 'trònh', 'ñònh', 'đònh', 'thònh', 'vònh', 'tònh', 'lòch', 'nghò', 'chò', 'nhò', 'trò', 'dò', 'kò', 'bònh', 'kònh', 'mònh', 'nònh', 'sònh', 'vò',
  'nghóa', 'vónh', 'tónh', 'lónh', 'vó', 'só', 'dó', 'dóa', 'rónh', 'hó', 'kó', 'mó', 'tó', 'cóa',
  'sôn', 'chôn', 'nhôn', 'chôi', 'lô', 'thôm', 'hôn', 'đôn', 'ñôn', 'côm', 'bôm', 'mô', 'tô', 'lôn', 'trôn', 'phôn', 'dôn', 'kô', 'nô'
]);

function convertAmbiguousCharsToVni(word) {
  return word
    .replace(/ò/g, 'ị').replace(/Ò/g, 'Ị')
    .replace(/ó/g, 'ĩ').replace(/Ó/g, 'Ĩ')
    .replace(/ô/g, 'ơ').replace(/Ô/g, 'Ơ');
}

function convertWordWithVniMarkers(word) {
  // Single-pass 2-char VNI replacement using sentinels for newly-created Unicode ô/ó/ò
  const SENT = {
    'ô': '\uE001', 'Ô': '\uE002',
    'ó': '\uE003', 'Ó': '\uE004',
    'ò': '\uE005', 'Ò': '\uE006',
  };

  let out = word.replace(VNI_PAIR_RE, (match) => {
    const rep = VNI_PAIR_MAP.get(match);
    return SENT[rep] || rep;
  });

  // Single-char VNI codes
  let mapped = '';
  for (const ch of out) {
    mapped += VNI_UNAMBIGUOUS_SINGLE[ch] || ch;
  }
  out = convertAmbiguousCharsToVni(mapped);

  // Restore sentinels
  out = out
    .replace(/\uE001/g, 'ô').replace(/\uE002/g, 'Ô')
    .replace(/\uE003/g, 'ó').replace(/\uE004/g, 'Ó')
    .replace(/\uE005/g, 'ò').replace(/\uE006/g, 'Ò');

  // Remove any stray leftover VNI dead-key diacritics caused by double-typing in legacy Access
  out = out.replace(/[øØûÛïÏëËüÜäÄåÅ]/g, '');
  return out;
}

function convertWord(word, stringHasVni, stringHasUni) {
  if (!word || !/[^\x00-\x7F]/.test(word)) return word;

  const hasUni = UNI_ONLY_RE.test(word);
  const hasVni = VNI_ONLY_RE.test(word);

  if (hasUni && !hasVni) {
    if (/[òÒ]nh$/i.test(word)) {
      return word.replace(/ò/g, 'ị').replace(/Ò/g, 'Ị');
    }
    return word;
  }

  if (hasVni) {
    return convertWordWithVniMarkers(word);
  }

  const low = word.toLowerCase();
  if (/[òóô]/.test(low)) {
    if (/(?:[òó]nh|òch|nghóa|vónh|tónh|lónh|thò|trònh|sôn|chôn|chôi|nhôn)/i.test(word)) {
      return convertAmbiguousCharsToVni(word);
    }
    if (UNICODE_O_WORDS.has(low) && !stringHasVni) {
      return word;
    }
    if (VNI_AMBIG_WORDS.has(low)) {
      if ((low === 'tô' || low === 'hôn' || low === 'lô' || low === 'mô' || low === 'nô') && stringHasUni && !stringHasVni) {
        return word;
      }
      if (low === 'tô' && !stringHasVni) return word;
      return convertAmbiguousCharsToVni(word);
    }
    if (stringHasVni && !stringHasUni) {
      return convertAmbiguousCharsToVni(word);
    }
  }

  return word;
}

function vniToUnicode(input) {
  if (input === null || input === undefined) return '';
  const nfc = String(input).normalize('NFC');
  if (!/[^\x00-\x7F]/.test(nfc)) return nfc;

  const stringHasVni = VNI_ONLY_RE.test(nfc);
  const stringHasUni = UNI_ONLY_RE.test(nfc);

  const tokens = nfc.split(/([\s,./()\-:;]+)/);
  return tokens
    .map((tok, idx) => (idx % 2 === 1 ? tok : convertWord(tok, stringHasVni, stringHasUni)))
    .join('');
}

function stripAccents(str) {
  if (!str) return '';
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanSpaces(str) {
  if (!str) return '';
  return String(str).replace(/\s+/g, ' ').trim();
}

function titleCaseVietnameseName(str) {
  const cleaned = cleanSpaces(str);
  if (!cleaned) return '';
  return cleaned
    .split(' ')
    .map(word => {
      if (!word) return word;
      const m = word.match(/^([^a-zA-ZÀ-ỹ]*)([a-zA-ZÀ-ỹ])(.*)$/u);
      if (!m) return word;
      return m[1] + m[2].toLocaleUpperCase('vi-VN') + m[3].toLocaleLowerCase('vi-VN');
    })
    .join(' ');
}

function normalizeAddress(str) {
  const cleaned = cleanSpaces(str);
  if (!cleaned) return '';
  const letters = cleaned.replace(/[^a-zA-ZÀ-ỹ]/gu, '');
  const isAllUpper = letters.length > 4 && letters === letters.toLocaleUpperCase('vi-VN');
  const isAllLower = letters.length > 4 && letters === letters.toLocaleLowerCase('vi-VN');
  if (!isAllUpper && !isAllLower) return cleaned;

  const keepUpper = new Set([
    'TP.HCM', 'TPHCM', 'HCM', 'KP', 'KP1', 'KP2', 'KP3', 'KP4', 'KP5', 'KP6', 'KP7', 'KP8', 'KP9',
    'Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6', 'Q7', 'Q8', 'Q9', 'Q10', 'Q11', 'Q12',
    'P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8', 'P9', 'P10', 'P11', 'P12', 'P13', 'P14', 'P15', 'P16',
    'Q.1', 'Q.2', 'Q.3', 'Q.4', 'Q.5', 'Q.6', 'Q.7', 'Q.8', 'Q.9', 'Q.10', 'Q.11', 'Q.12',
    'P.1', 'P.2', 'P.3', 'P.4', 'P.5', 'P.6', 'P.7', 'P.8', 'P.9', 'P.10', 'P.11', 'P.12', 'P.13', 'P.14', 'P.15',
    'VN', 'USA', 'US', 'CC', 'KDC', 'KCN', 'SN'
  ]);

  return cleaned
    .split(' ')
    .map(w => {
      const up = w.toLocaleUpperCase('vi-VN');
      if (keepUpper.has(up)) return up;
      if (/^[A-Z]\.?[0-9]+$/i.test(w)) return up;
      const m = w.match(/^([^a-zA-ZÀ-ỹ]*)([a-zA-ZÀ-ỹ])(.*)$/u);
      if (!m) return w;
      return m[1] + m[2].toLocaleUpperCase('vi-VN') + m[3].toLocaleLowerCase('vi-VN');
    })
    .join(' ');
}

function normalizeGender(raw) {
  const converted = stripAccents(vniToUnicode(raw || ''));
  if (converted.startsWith('nu')) return 'Nữ';
  return 'Nam';
}

// Canonical address key for catching near-duplicate Vietnamese street addresses:
// e.g. "1040/ 61 ấp 5 Phú Xuân Nhà Bè." == "1040/61 Ấp 5 Xã Phú Xuân Nhà Bè TP.HCM"
// Preserves "/" between numbers so "1/6" does NOT collide with "16"!
function canonicalAddressKey(str) {
  let s = stripAccents(str || '');
  if (!s) return '';
  // Remove decorative punctuation like *, trailing dots, commas
  s = s.replace(/[*.,;:()\[\]"']+/g, ' ');
  // Normalize spaces around slashes: "1040 / 61" -> "1040/61"
  s = s.replace(/\s*\/\s*/g, '/');
  // Join single letter suffix right after a house number: "14/6 C" -> "14/6c", "1006/13 A" -> "1006/13a"
  s = s.replace(/(\d)\s+([a-z])(?=\s|$)/g, '$1$2');
  // Expand common Chùa Chơn Giác abbreviations
  s = s.replace(/\bpxnb\b/g, 'phu xuan nha be');
  s = s.replace(/\btt\b/g, 'thi tran');
  s = s.replace(/\bhtp\b/g, 'huynh tan phat');
  s = s.replace(/\bnvt\b/g, 'nguyen van tao');
  // Remove optional admin words that people frequently omit or add
  s = s.replace(/\b(so nha|sn|duong|phuong|quan|xa|huyen|thi tran|tp\s*hcm|tphcm|tp|hcm|ho chi minh)\b/g, ' ');
  s = s.replace(/\b([pq])\s+(\d+)\b/g, '$1$2');
  s = s.replace(/\bkp\s*(\d+)\b/g, 'kp$1');
  s = s.replace(/\bap\s*(\d+)\b/g, 'ap$1');
  s = s.replace(/\s+/g, ' ').trim();
  return s;
}

// Extract the leading house number (e.g. "1040/61", "14/6c", "222", "96/3") from a Vietnamese address
function extractHouseNumber(str) {
  let s = stripAccents(str || '');
  if (!s) return '';
  s = s.replace(/\s*\/\s*/g, '/');
  s = s.replace(/(\d)\s+([a-z])(?=\s|$)/g, '$1$2');
  // Match leading house number (possibly preceded by "so", "sn", "so nha", "hem xxx sn")
  const mSn = s.match(/\b(?:sn|so nha|so)\s+([a-z]?\d+(?:\/[a-z0-9]+)*[a-z]?)\b/);
  if (mSn) return mSn[1];
  const mLead = s.match(/^([a-z]?\d+(?:\/[a-z0-9]+)*[a-z]?)(?:\s|,|$)/);
  if (mLead) return mLead[1];
  return '';
}

module.exports = {
  vniToUnicode,
  stripAccents,
  cleanSpaces,
  titleCaseVietnameseName,
  normalizeAddress,
  normalizeGender,
  canonicalAddressKey,
  extractHouseNumber,
};
