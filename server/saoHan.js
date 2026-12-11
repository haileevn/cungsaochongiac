// Can Chi, Cửu Diệu Sao, Bát Hạn, Tam Tai, Cúng Căn, Cầu Thọ calculator
// Matches the exact conventions of Chùa Chơn Giác's SaoHan table

const CAN = ['Canh', 'Tân', 'Nhâm', 'Quý', 'Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ'];
const CHI = ['Thân', 'Dậu', 'Tuất', 'Hợi', 'Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi'];

// Southern Vietnam dialect uses "Mẹo" in Chùa Chơn Giác's Access files, standard uses "Mão"
function getCanChi(year) {
  if (!year || !Number.isFinite(year)) return '';
  const can = CAN[((year % 10) + 10) % 10];
  const chi = CHI[((year % 12) + 12) % 12];
  return `${can} ${chi}`;
}

// 9 Stars (Cửu Diệu) for age >= 10 (tuổi mụ)
// Age mod 9: 1..9 (0 -> 9)
const SAO_NAM = {
  1: { sao: 'La Hầu', thangKy: '1,7', level: 'bad' },
  2: { sao: 'Thổ Tú', thangKy: '4,8', level: 'medium' },
  3: { sao: 'Thủy Diệu', thangKy: '4,8', level: 'medium' },
  4: { sao: 'Thái Bạch', thangKy: '5,6', level: 'bad' },
  5: { sao: 'Thái Dương', thangKy: 'Tốt', level: 'good' },
  6: { sao: 'Vân Hớn', thangKy: '2,8', level: 'medium' },
  7: { sao: 'Kế Đô', thangKy: '3,9', level: 'bad' },
  8: { sao: 'Thái Âm', thangKy: '9,11', level: 'good' },
  9: { sao: 'Mộc Đức', thangKy: 'Tốt', level: 'good' },
};

const SAO_NU = {
  1: { sao: 'Kế Đô', thangKy: '3,9', level: 'bad' },
  2: { sao: 'Vân Hớn', thangKy: '2,8', level: 'medium' },
  3: { sao: 'Mộc Đức', thangKy: 'Tốt', level: 'good' },
  4: { sao: 'Thái Âm', thangKy: '9,11', level: 'good' },
  5: { sao: 'Thổ Tú', thangKy: '4,8', level: 'medium' },
  6: { sao: 'La Hầu', thangKy: '1,7', level: 'bad' },
  7: { sao: 'Thái Dương', thangKy: 'Tốt', level: 'good' },
  8: { sao: 'Thái Bạch', thangKy: '5,6', level: 'bad' },
  9: { sao: 'Thủy Diệu', thangKy: '4,8', level: 'medium' },
};

// 8 Hạn (Bát Hạn) cycle from age 10..99
const HAN_LIST_NAM = ['Huỳnh Tuyền', 'Tam Kheo', 'Ngũ Mộ', 'Thiên Tinh', 'Toán Tận', 'Thiên La', 'Địa Võng', 'Diêm Vương'];
const HAN_LIST_NU = ['Toán Tận', 'Thiên Tinh', 'Ngũ Mộ', 'Tam Kheo', 'Huỳnh Tuyền', 'Diêm Vương', 'Địa Võng', 'Thiên La'];

// Compute Hạn using traditional tens+units rule (e.g. 10->idx0, 11->idx1, ..., 18->idx0, 19->idx0, 20->idx1...)
function getHan(age, gender) {
  if (age < 10) return 'Không Có';
  const tens = Math.floor(age / 10);
  const ones = age % 10;
  // Standard Vietnamese Bát Hạn table (tens starts at 10->0, 20->1, ..., 90->0; ones adds 1 each)
  const idx = ((tens - 1) + ones) % 8;
  return gender === 'Nữ' ? HAN_LIST_NU[idx] : HAN_LIST_NAM[idx];
}

// Tam Tai check:
// Thân - Tý - Thìn -> Tam Tai in Dần, Mão, Thìn
// Dần - Ngọ - Tuất -> Tam Tai in Thân, Dậu, Tuất
// Tỵ - Dậu - Sửu -> Tam Tai in Hợi, Tý, Sửu
// Hợi - Mão - Mùi -> Tam Tai in Tỵ, Ngọ, Mùi
const TAM_TAI_GROUPS = [
  { birth: ['Thân', 'Tý', 'Thìn'], years: ['Dần', 'Mão', 'Thìn'] },
  { birth: ['Dần', 'Ngọ', 'Tuất'], years: ['Thân', 'Dậu', 'Tuất'] },
  { birth: ['Tỵ', 'Dậu', 'Sửu'], years: ['Hợi', 'Tý', 'Sửu'] },
  { birth: ['Hợi', 'Mão', 'Mùi'], years: ['Tỵ', 'Ngọ', 'Mùi'] },
];

function isTamTai(birthYear, targetYear) {
  const birthChi = CHI[((birthYear % 12) + 12) % 12];
  const targetChi = CHI[((targetYear % 12) + 12) % 12];
  return TAM_TAI_GROUPS.some(g => g.birth.includes(birthChi) && g.years.includes(targetChi));
}

function computeSaoHanForAge(targetYear, age, gender) {
  const birthYear = targetYear - age + 1;
  const canChi = getCanChi(birthYear);

  // Chùa Chơn Giác convention: ages 3, 6, 9 are Cúng Căn (and age 12 adds "(Cúng Căn)")
  if (age === 3 || age === 6 || age === 9) {
    return {
      year: targetYear,
      age,
      gender,
      can_chi: canChi,
      sao: 'Cúng Căn',
      han: 'Tại Chùa',
      thang_ky: 'Cúng Căn tại chùa',
    };
  }
  if (age < 10) {
    return {
      year: targetYear,
      age,
      gender,
      can_chi: canChi,
      sao: 'Không Có',
      han: 'Không Có',
      thang_ky: 'Không Có',
    };
  }

  let mod = age % 9;
  if (mod === 0) mod = 9;
  const info = gender === 'Nữ' ? SAO_NU[mod] : SAO_NAM[mod];
  const han = getHan(age, gender);
  const notes = [];
  if (age === 12) notes.push('Cúng Căn');
  if (isTamTai(birthYear, targetYear)) notes.push('Tam Tai');
  if (age >= 70) notes.push('Cầu Thọ');

  const thangKy = notes.length > 0 ? `${info.thangKy}(${notes.join(', ')})` : info.thangKy;

  return {
    year: targetYear,
    age,
    gender,
    can_chi: canChi,
    sao: info.sao,
    han,
    thang_ky: thangKy,
  };
}

function classifySaoSeverity(sao) {
  const s = (sao || '').toLowerCase();
  if (s.includes('la hầu') || s.includes('kế đô') || s.includes('thái bạch')) return 'bad';
  if (s.includes('thái dương') || s.includes('thái âm') || s.includes('mộc đức')) return 'good';
  if (s.includes('cúng căn')) return 'cungcan';
  if (s.includes('không có') || !s) return 'none';
  return 'medium';
}

function generateSaoHanTableForYear(year) {
  const rows = [];
  for (let age = 1; age <= 105; age++) {
    rows.push(computeSaoHanForAge(year, age, 'Nam'));
    rows.push(computeSaoHanForAge(year, age, 'Nữ'));
  }
  return rows;
}

module.exports = {
  getCanChi,
  computeSaoHanForAge,
  classifySaoSeverity,
  generateSaoHanTableForYear,
  isTamTai,
};
