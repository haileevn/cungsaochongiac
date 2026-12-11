// Vietnamese Astronomical Lunar Calendar (UTC+7) — Ho Ngoc Duc standard algorithm
// Accurate for 1900–2100 + Buddhist Holidays + Monthly Cúng Sao Cửu Diệu dates + Giỗ parser

const PI = Math.PI;
const STEMS = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
const BRANCHES = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];

function INT(d) {
  return Math.floor(d);
}

function jdFromDate(dd, mm, yy) {
  const a = INT((14 - mm) / 12);
  const y = yy + 4800 - a;
  const m = mm + 12 * a - 3;
  let jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - INT(y / 100) + INT(y / 400) - 32045;
  if (jd < 2299161) {
    jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - 32083;
  }
  return jd;
}

function getNewMoonDay(k, timeZone) {
  const T = k / 1236.85;
  const T2 = T * T;
  const T3 = T2 * T;
  const dr = PI / 180;
  let Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
  Jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
  const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
  const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
  const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
  let C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
  C1 -= 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr);
  C1 -= 0.0004 * Math.sin(dr * 3 * Mpr);
  C1 += 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
  C1 -= 0.0074 * Math.sin(dr * (M - Mpr)) + 0.0004 * Math.sin(dr * (2 * F + M));
  C1 -= 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr));
  C1 += 0.0010 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
  let deltat;
  if (T < -11) {
    deltat = 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3;
  } else {
    deltat = -0.000278 + 0.000265 * T + 0.000262 * T2;
  }
  const JdNew = Jd1 + C1 - deltat;
  return INT(JdNew + 0.5 + timeZone / 24);
}

function getSunLongitude(jdn, timeZone) {
  const T = (jdn - 2451545.5 - timeZone / 24) / 36525;
  const T2 = T * T;
  const dr = PI / 180;
  const M = 357.52910 + 35999.05030 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
  const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
  let DL = (1.914600 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
  DL += (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.000290 * Math.sin(dr * 3 * M);
  let L = (L0 + DL) * dr;
  L -= PI * 2 * INT(L / (PI * 2));
  return INT((L / PI) * 6);
}

function getLunarMonth11(yy, timeZone) {
  const off = jdFromDate(31, 12, yy) - 2415021;
  const k = INT(off / 29.530588853);
  let nm = getNewMoonDay(k, timeZone);
  const sunLong = getSunLongitude(nm, timeZone);
  if (sunLong >= 9) {
    nm = getNewMoonDay(k - 1, timeZone);
  }
  return nm;
}

function getLeapMonthOffset(a11, timeZone) {
  const k = INT((a11 - 2415021.076998695) / 29.530588853 + 0.5);
  let last = 0;
  let i = 1;
  let arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
  do {
    last = arc;
    i++;
    arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
  } while (arc !== last && i < 14);
  return i - 1;
}

function solarToLunar(dd, mm, yy, timeZone = 7) {
  const dayNumber = jdFromDate(dd, mm, yy);
  const k = INT((dayNumber - 2415021.076998695) / 29.530588853);
  let monthStart = getNewMoonDay(k + 1, timeZone);
  if (monthStart > dayNumber) {
    monthStart = getNewMoonDay(k, timeZone);
  }
  let a11 = getLunarMonth11(yy, timeZone);
  let b11 = a11;
  let lunarYear;
  if (a11 >= monthStart) {
    lunarYear = yy;
    a11 = getLunarMonth11(yy - 1, timeZone);
  } else {
    lunarYear = yy + 1;
    b11 = getLunarMonth11(yy + 1, timeZone);
  }
  const lunarDay = dayNumber - monthStart + 1;
  const diff = INT((monthStart - a11) / 29);
  let lunarLeap = false;
  let lunarMonth = diff + 11;
  if (b11 - a11 > 365) {
    const leapMonthDiff = getLeapMonthOffset(a11, timeZone);
    if (diff >= leapMonthDiff) {
      lunarMonth = diff + 10;
      if (diff === leapMonthDiff) lunarLeap = true;
    }
  }
  if (lunarMonth > 12) lunarMonth -= 12;
  if (lunarMonth >= 11 && diff < 4) lunarYear -= 1;

  const dayCanChi = `${STEMS[(dayNumber + 9) % 10]} ${BRANCHES[(dayNumber + 1) % 12]}`;
  const yearCanChi = `${STEMS[((lunarYear - 4) % 10 + 10) % 10]} ${BRANCHES[((lunarYear - 4) % 12 + 12) % 12]}`;

  return {
    solarDay: dd,
    solarMonth: mm,
    solarYear: yy,
    lunarDay,
    lunarMonth,
    lunarYear,
    lunarLeap,
    dayCanChi,
    yearCanChi,
  };
}

// Monthly Cúng Sao Cửu Diệu dates (by lunar day)
const MONTHLY_SAO_DAYS = {
  8: 'Cúng Sao La Hầu (21h–23h, 9 đèn)',
  15: 'Cúng Sao Thái Bạch (18h–20h, 8 đèn)',
  18: 'Cúng Sao Kế Đô (13h–15h, 21 đèn)',
  19: 'Cúng Sao Thổ Tú (19h–21h, 5 đèn)',
  21: 'Cúng Sao Thủy Diệu (19h–21h, 7 đèn)',
  25: 'Nghinh Sao Mộc Đức (20 đèn)',
  26: 'Nghinh Sao Thái Âm (7 đèn)',
  27: 'Nghinh Sao Thái Dương (12 đèn)',
  29: 'Cúng Sao Vân Hớn (21h–23h, 15 đèn)',
};

// Major Buddhist & Temple Holidays (key = "day/month")
const BUDDHIST_HOLIDAYS = {
  '1/1': 'Tết Nguyên Đán · Lễ Cầu An Đầu Năm',
  '8/1': 'Lễ Dược Sư · Dâng Sao Giải Hạn (La Hầu)',
  '15/1': 'Rằm Tháng Giêng (Thượng Nguyên) · Đại Lễ Cầu An',
  '18/2': 'Lễ Cúng Căn Tại Chùa (trẻ 3, 6, 9, 12 tuổi)',
  '19/2': 'Vía Đức Bồ Tát Quán Thế Âm Đản Sanh',
  '15/4': 'Đại Lễ Phật Đản (Vesak)',
  '19/6': 'Vía Đức Bồ Tát Quán Thế Âm Thành Đạo',
  '15/7': 'Đại Lễ Vu Lan Báo Hiếu · Cầu Siêu Chẩn Tế',
  '30/7': 'Vía Đức Bồ Tát Địa Tạng Vương',
  '15/8': 'Rằm Tháng Tám (Trung Thu)',
  '19/9': 'Vía Đức Bồ Tát Quán Thế Âm Xuất Gia',
  '15/10': 'Rằm Tháng Mười (Hạ Nguyên)',
  '17/11': 'Vía Đức Phật A Di Đà',
  '8/12': 'Lễ Phật Thành Đạo',
  '15/12': 'Lễ Tạ Pháp · Tất Niên Cuối Năm',
};

// Parse strings like "15/07/AL", "15/7", "mùng 8 tháng 3" -> { day, month } | null
function parseLunarDayMonth(str) {
  if (!str) return null;
  const s = String(str).trim();
  const m = s.match(/(\d{1,2})\s*[\/\-]\s*(\d{1,2})/);
  if (m) {
    const day = Number(m[1]);
    const month = Number(m[2]);
    if (day >= 1 && day <= 30 && month >= 1 && month <= 12) {
      return { day, month };
    }
  }
  return null;
}

function getMonthCalendar(solarYear, solarMonth, cauSieuRecords = []) {
  const daysInMonth = new Date(solarYear, solarMonth, 0).getDate();
  const firstWeekday = new Date(solarYear, solarMonth - 1, 1).getDay(); // 0=Sun..6=Sat

  // Index Cầu Siêu death dates by "day/month"
  const gioMap = new Map();
  for (const cs of cauSieuRecords) {
    const dm = parseLunarDayMonth(cs.death_date_lunar);
    if (!dm) continue;
    const key = `${dm.day}/${dm.month}`;
    if (!gioMap.has(key)) gioMap.set(key, []);
    gioMap.get(key).push({
      id: cs.id,
      deceased_name: cs.deceased_name,
      dharma_name: cs.dharma_name,
      petitioner_name: cs.petitioner_name,
      address: cs.address,
      death_date_lunar: cs.death_date_lunar,
    });
  }

  const days = [];
  for (let d = 1; d <= daysInMonth; d++) {
    const lunar = solarToLunar(d, solarMonth, solarYear);
    const key = `${lunar.lunarDay}/${lunar.lunarMonth}`;
    const events = [];

    if (BUDDHIST_HOLIDAYS[key] && !lunar.lunarLeap) {
      events.push({ type: 'holiday', title: BUDDHIST_HOLIDAYS[key] });
    }
    if (lunar.lunarDay === 1 && key !== '1/1') {
      events.push({ type: 'trai', title: 'Mùng Một · Ngày ăn chay niệm Phật' });
    } else if (lunar.lunarDay === 15 && !BUDDHIST_HOLIDAYS[key]) {
      events.push({ type: 'trai', title: 'Ngày Rằm · Lễ Sám Hối & Cầu An' });
    }
    if (MONTHLY_SAO_DAYS[lunar.lunarDay]) {
      events.push({ type: 'sao', title: MONTHLY_SAO_DAYS[lunar.lunarDay] });
    }
    const gios = gioMap.get(key) || [];
    for (const g of gios) {
      events.push({
        type: 'gio',
        title: `Ngày Giỗ: ${g.deceased_name}${g.dharma_name ? ` (${g.dharma_name})` : ''}`,
        detail: g,
      });
    }

    days.push({
      dateStr: `${solarYear}-${String(solarMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      ...lunar,
      events,
    });
  }

  return {
    solarYear,
    solarMonth,
    firstWeekday,
    daysInMonth,
    days,
  };
}

function getUpcomingEvents(cauSieuRecords = [], horizonDays = 35, startDate = new Date()) {
  const gioMap = new Map();
  for (const cs of cauSieuRecords) {
    const dm = parseLunarDayMonth(cs.death_date_lunar);
    if (!dm) continue;
    const key = `${dm.day}/${dm.month}`;
    if (!gioMap.has(key)) gioMap.set(key, []);
    gioMap.get(key).push(cs);
  }

  const upcoming = [];
  const base = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());

  for (let offset = 0; offset <= horizonDays; offset++) {
    const cur = new Date(base.getTime() + offset * 86400000);
    const dd = cur.getDate();
    const mm = cur.getMonth() + 1;
    const yy = cur.getFullYear();
    const lunar = solarToLunar(dd, mm, yy);
    const key = `${lunar.lunarDay}/${lunar.lunarMonth}`;
    const solarLabel = `${String(dd).padStart(2, '0')}/${String(mm).padStart(2, '0')}/${yy}`;
    const lunarLabel = `${String(lunar.lunarDay).padStart(2, '0')}/${String(lunar.lunarMonth).padStart(2, '0')}${lunar.lunarLeap ? ' (Nhuận)' : ''} ÂL`;

    if (BUDDHIST_HOLIDAYS[key] && !lunar.lunarLeap) {
      upcoming.push({ offset, solarLabel, lunarLabel, type: 'holiday', title: BUDDHIST_HOLIDAYS[key] });
    } else if (lunar.lunarDay === 1 || lunar.lunarDay === 15) {
      upcoming.push({
        offset,
        solarLabel,
        lunarLabel,
        type: 'trai',
        title: lunar.lunarDay === 1 ? 'Mùng Một Âm lịch' : 'Ngày Rằm Âm lịch',
      });
    }

    if ([8, 15, 18].includes(lunar.lunarDay)) {
      upcoming.push({ offset, solarLabel, lunarLabel, type: 'sao', title: MONTHLY_SAO_DAYS[lunar.lunarDay] });
    }

    const gios = gioMap.get(key) || [];
    for (const g of gios) {
      upcoming.push({
        offset,
        solarLabel,
        lunarLabel,
        type: 'gio',
        title: `Ngày Giỗ Hương Linh: ${g.deceased_name}`,
        subtitle: [g.dharma_name && `PD: ${g.dharma_name}`, g.petitioner_name && `Tín chủ: ${g.petitioner_name}`]
          .filter(Boolean)
          .join(' · '),
        recordId: g.id,
      });
    }
  }
  return upcoming;
}

module.exports = {
  solarToLunar,
  getMonthCalendar,
  getUpcomingEvents,
  parseLunarDayMonth,
  MONTHLY_SAO_DAYS,
  BUDDHIST_HOLIDAYS,
};
