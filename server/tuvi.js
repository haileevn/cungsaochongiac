// Standard Vietnamese Tử Vi Engine:
// 1. Lục Thập Hoa Giáp (60 Can Chi & 30 Nạp Âm Ngũ Hành)
// 2. Cung Phi Bát Trạch (Nam / Nữ), Đông/Tây Tứ Mệnh, hướng tốt & màu hợp
// 3. Vận Hạn theo năm: Cửu Diệu (+ nghi thức dâng sao), Bát Hạn (+ bài thơ cổ truyền),
//    Tam Tai, Kim Lâu, Hoang Ốc, Thái Tuế (Trực/Xung/Hình/Hại/Phá), Ngũ Hành năm xem
// 4. Lập Lá Số Tử Vi Đẩu Số 12 Cung chuẩn (Cung Mệnh, Cung Thân, Ngũ Hành Cục,
//    14 Chính Tinh vòng Tử Vi & Thiên Phủ, Tả Hữu, Xương Khúc, Lộc Tồn, Kình Đà, Tràng Sinh, Đại Vận)

const { computeSaoHanForAge, classifySaoSeverity, getCanChi } = require('./saoHan');

// Standard 10 Heavenly Stems (index 0 = Giáp ... 9 = Quý)
const STEMS = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
// Standard 12 Earthly Branches (index 0 = Tý ... 11 = Hợi)
const BRANCHES = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
const BRANCH_HOURS = [
  'Tý (23h–01h)', 'Sửu (01h–03h)', 'Dần (03h–05h)', 'Mão (05h–07h)',
  'Thìn (07h–09h)', 'Tỵ (09h–11h)', 'Ngọ (11h–13h)', 'Mùi (13h–15h)',
  'Thân (15h–17h)', 'Dậu (17h–19h)', 'Tuất (19h–21h)', 'Hợi (21h–23h)',
];

function getStemIdx(year) {
  return (((year - 4) % 10) + 10) % 10;
}
function getBranchIdx(year) {
  return (((year - 4) % 12) + 12) % 12;
}
function getSexagenaryIdx(year) {
  return (((year - 4) % 60) + 60) % 60;
}

// 30 Nạp Âm pairs covering all 60 Hoa Giáp (pairIdx = Math.floor(sexagenaryIdx / 2))
const NAP_AM_30 = [
  { name: 'Hải Trung Kim', element: 'Kim', desc: 'Vàng trong biển — nội lực sâu sắc, kín đáo, bền bỉ.' },
  { name: 'Lư Trung Hỏa', element: 'Hỏa', desc: 'Lửa trong lò — nhiệt huyết, kiên định, càng tôi luyện càng sáng.' },
  { name: 'Đại Lâm Mộc', element: 'Mộc', desc: 'Cây rừng lớn — ngay thẳng, bao dung, che chở người xung quanh.' },
  { name: 'Lộ Bàng Thổ', element: 'Thổ', desc: 'Đất ven đường — vững chãi, nguyên tắc, giàu trách nhiệm.' },
  { name: 'Kiếm Phong Kim', element: 'Kim', desc: 'Vàng mũi kiếm — sắc bén, quyết đoán, có chí tiến thủ.' },
  { name: 'Sơn Đầu Hỏa', element: 'Hỏa', desc: 'Lửa trên núi — quang minh, ấm áp, dễ lan tỏa năng lượng.' },
  { name: 'Giản Hạ Thủy', element: 'Thủy', desc: 'Nước khe suối — tinh tế, ôn hòa, linh hoạt và sâu lắng.' },
  { name: 'Thành Đầu Thổ', element: 'Thổ', desc: 'Đất đầu thành — kiên cố, trung hậu, giữ chữ tín.' },
  { name: 'Bạch Lạp Kim', element: 'Kim', desc: 'Vàng chân đèn — thanh cao, tinh khiết, cần môi trường tốt để tỏa sáng.' },
  { name: 'Dương Liễu Mộc', element: 'Mộc', desc: 'Gỗ cây dương liễu — mềm dẻo, khéo léo, dễ thích nghi.' },
  { name: 'Tuyền Trung Thủy', element: 'Thủy', desc: 'Nước trong suối — trong sáng, thông tuệ, giàu lòng từ ái.' },
  { name: 'Ốc Thượng Thổ', element: 'Thổ', desc: 'Đất nóc nhà — bảo bọc gia đình, coi trọng kỷ cương và nền nếp.' },
  { name: 'Tích Lịch Hỏa', element: 'Hỏa', desc: 'Lửa sấm sét — mạnh mẽ, nhanh nhạy, hành động dứt khoát.' },
  { name: 'Tùng Bách Mộc', element: 'Mộc', desc: 'Gỗ tùng bách — hiên ngang, bền gan vượt qua nghịch cảnh.' },
  { name: 'Trường Lưu Thủy', element: 'Thủy', desc: 'Nước chảy dài — tầm nhìn xa, bền bỉ, càng lớn tuổi càng vững.' },
  { name: 'Sa Trung Kim', element: 'Kim', desc: 'Vàng trong cát — tài năng ẩn giấu, càng rèn giũa càng quý.' },
  { name: 'Sơn Hạ Hỏa', element: 'Hỏa', desc: 'Lửa dưới núi — ấm áp, sống tình cảm, chăm lo gia đạo.' },
  { name: 'Bình Địa Mộc', element: 'Mộc', desc: 'Cây đồng bằng — hòa nhã, dễ gần, cuộc sống hài hòa.' },
  { name: 'Bích Thượng Thổ', element: 'Thổ', desc: 'Đất trên vách — cẩn trọng, chu đáo, đáng tin cậy.' },
  { name: 'Kim Bạch Kim', element: 'Kim', desc: 'Vàng pha bạc — tinh anh, sáng suốt, ưa sự rõ ràng.' },
  { name: 'Phú Đăng Hỏa', element: 'Hỏa', desc: 'Lửa đèn to — soi sáng, hiền lương, có duyên với đạo lý.' },
  { name: 'Thiên Hà Thủy', element: 'Thủy', desc: 'Nước trên trời — rộng lượng, thanh cao, hay giúp đời.' },
  { name: 'Đại Trạch Thổ', element: 'Thổ', desc: 'Đất nền nhà — rộng rãi, phóng khoáng, vững vàng.' },
  { name: 'Thoa Xuyến Kim', element: 'Kim', desc: 'Vàng trang sức — thanh lịch, khéo léo, trọng danh dự.' },
  { name: 'Tang Đố Mộc', element: 'Mộc', desc: 'Gỗ cây dâu — cần cù, chịu khó, biết tích lũy bền lâu.' },
  { name: 'Đại Khê Thủy', element: 'Thủy', desc: 'Nước khe lớn — mạnh mẽ, ham học hỏi, nhiều sáng kiến.' },
  { name: 'Sa Trung Thổ', element: 'Thổ', desc: 'Đất pha cát — linh hoạt, ôn nhu nhưng có chính kiến.' },
  { name: 'Thiên Thượng Hỏa', element: 'Hỏa', desc: 'Lửa trên trời — rực rỡ, chính trực, tấm lòng rộng mở.' },
  { name: 'Thạch Lựu Mộc', element: 'Mộc', desc: 'Gỗ cây thạch lựu — kiên cường, bền bỉ, vượt khó tốt.' },
  { name: 'Đại Hải Thủy', element: 'Thủy', desc: 'Nước biển lớn — bao la, độ lượng, khí chất lớn.' },
];

function getNapAm(year) {
  const idx = getSexagenaryIdx(year);
  return NAP_AM_30[Math.floor(idx / 2)];
}

// Five Elements interactions
const SINH = { Kim: 'Thủy', Thủy: 'Mộc', Mộc: 'Hỏa', Hỏa: 'Thổ', Thổ: 'Kim' };
const KHAC = { Kim: 'Mộc', Mộc: 'Thổ', Thổ: 'Thủy', Thủy: 'Hỏa', Hỏa: 'Kim' };

function compareElements(myElem, yearElem) {
  if (myElem === yearElem) {
    return { status: 'Bình hòa (Tỷ hòa)', level: 'good', note: `Cùng hành ${myElem}, vận khí ổn định, dễ thuận hòa.` };
  }
  if (SINH[yearElem] === myElem) {
    return { status: 'Tương sinh (Rất tốt)', level: 'good', note: `Năm hành ${yearElem} sinh bản mệnh ${myElem}, được quý nhân trợ lực.` };
  }
  if (SINH[myElem] === yearElem) {
    return { status: 'Sinh xuất (Khá)', level: 'medium', note: `Bản mệnh ${myElem} sinh xuất cho năm ${yearElem}, tốn công sức nhưng có thành quả.` };
  }
  if (KHAC[myElem] === yearElem) {
    return { status: 'Khắc xuất (Trung bình)', level: 'medium', note: `Bản mệnh ${myElem} chế khắc hành ${yearElem}, cần kiên trì vượt thử thách.` };
  }
  return { status: 'Tương khắc (Cần cẩn trọng)', level: 'bad', note: `Năm hành ${yearElem} khắc bản mệnh ${myElem}, nên giữ tâm tĩnh, cầu an giải hạn.` };
}

const ELEMENT_COLORS = {
  Kim: { hop: 'Trắng, Bạc, Xám, Vàng, Nâu đất', ky: 'Đỏ, Hồng, Cam, Tím' },
  Mộc: { hop: 'Xanh lá, Đen, Xanh nước biển', ky: 'Trắng, Bạc, Xám ánh kim' },
  Thủy: { hop: 'Đen, Xanh dương, Trắng, Bạc', ky: 'Vàng đất, Nâu, Đỏ' },
  Hỏa: { hop: 'Đỏ, Hồng, Tím, Xanh lá', ky: 'Đen, Xanh nước biển' },
  Thổ: { hop: 'Vàng, Nâu đất, Đỏ, Hồng, Tím', ky: 'Xanh lá cây' },
};

// Cung Phi Bát Trạch chuẩn (tính theo tổng các chữ số năm sinh chia 9)
const CUNG_PHI_INFO = {
  1: { cung: 'Khảm', hanh: 'Thủy', nhom: 'Đông Tứ Mệnh', huongTot: 'Đông Nam (Sinh Khí), Đông (Thiên Y), Nam (Diên Niên), Bắc (Phục Vị)' },
  2: { cung: 'Khôn', hanh: 'Thổ', nhom: 'Tây Tứ Mệnh', huongTot: 'Đông Bắc (Sinh Khí), Tây (Thiên Y), Tây Bắc (Diên Niên), Tây Nam (Phục Vị)' },
  3: { cung: 'Chấn', hanh: 'Mộc', nhom: 'Đông Tứ Mệnh', huongTot: 'Nam (Sinh Khí), Bắc (Thiên Y), Đông Nam (Diên Niên), Đông (Phục Vị)' },
  4: { cung: 'Tốn', hanh: 'Mộc', nhom: 'Đông Tứ Mệnh', huongTot: 'Bắc (Sinh Khí), Nam (Thiên Y), Đông (Diên Niên), Đông Nam (Phục Vị)' },
  6: { cung: 'Càn', hanh: 'Kim', nhom: 'Tây Tứ Mệnh', huongTot: 'Tây (Sinh Khí), Đông Bắc (Thiên Y), Tây Nam (Diên Niên), Tây Bắc (Phục Vị)' },
  7: { cung: 'Đoài', hanh: 'Kim', nhom: 'Tây Tứ Mệnh', huongTot: 'Tây Bắc (Sinh Khí), Tây Nam (Thiên Y), Đông Bắc (Diên Niên), Tây (Phục Vị)' },
  8: { cung: 'Cấn', hanh: 'Thổ', nhom: 'Tây Tứ Mệnh', huongTot: 'Tây Nam (Sinh Khí), Tây Bắc (Thiên Y), Tây (Diên Niên), Đông Bắc (Phục Vị)' },
  9: { cung: 'Ly', hanh: 'Hỏa', nhom: 'Đông Tứ Mệnh', huongTot: 'Đông (Sinh Khí), Đông Nam (Thiên Y), Bắc (Diên Niên), Nam (Phục Vị)' },
};

function getCungPhi(birthYear, gender) {
  let sum = String(birthYear).split('').reduce((acc, ch) => acc + Number(ch), 0);
  while (sum > 9) {
    sum = String(sum).split('').reduce((acc, ch) => acc + Number(ch), 0);
  }
  let code;
  if (gender === 'Nữ') {
    code = (sum + 5) % 9;
    if (code === 0) code = 9;
    if (code === 5) code = 8; // Nữ 5 -> Cấn
  } else {
    code = 11 - sum;
    while (code > 9) code -= 9;
    if (code === 0) code = 9;
    if (code === 5) code = 2; // Nam 5 -> Khôn
  }
  return CUNG_PHI_INFO[code] || CUNG_PHI_INFO[1];
}

// Thái Tuế analysis between birth branch and target year branch
const LUC_HAI = [[0, 7], [1, 6], [2, 5], [3, 4], [8, 11], [9, 10]];
const TUONG_PHA = [[0, 9], [1, 4], [2, 11], [3, 6], [5, 8], [7, 10]];
const TUONG_HINH = [[0, 3], [2, 5], [5, 8], [8, 2], [1, 10], [10, 7], [7, 1]];

function analyzeThaiTue(birthBranch, yearBranch) {
  const alerts = [];
  if (birthBranch === yearBranch) {
    alerts.push({ type: 'Trực Thái Tuế (Năm tuổi)', level: 'bad', desc: 'Năm bản mệnh trùng địa chi năm xem, dễ có biến động, nên giữ tâm bình an và cẩn trọng quyết định lớn.' });
  }
  if ((birthBranch + 6) % 12 === yearBranch) {
    alerts.push({ type: 'Xung Thái Tuế (Lục Xung)', level: 'bad', desc: 'Địa chi xung khắc với năm xem, dễ thay đổi công việc/di chuyển, nên dĩ hòa vi quý.' });
  }
  if (LUC_HAI.some(([a, b]) => (a === birthBranch && b === yearBranch) || (b === birthBranch && a === yearBranch))) {
    alerts.push({ type: 'Hại Thái Tuế', level: 'medium', desc: 'Đề phòng tiểu nhân thị phi, giữ lời ăn tiếng nói ôn hòa.' });
  }
  if (TUONG_HINH.some(([a, b]) => (a === birthBranch && b === yearBranch) || (b === birthBranch && a === yearBranch))) {
    alerts.push({ type: 'Hình Thái Tuế', level: 'medium', desc: 'Cẩn trọng giấy tờ pháp lý, sức khỏe và va chạm giao thông.' });
  }
  if (TUONG_PHA.some(([a, b]) => (a === birthBranch && b === yearBranch) || (b === birthBranch && a === yearBranch))) {
    alerts.push({ type: 'Phá Thái Tuế', level: 'medium', desc: 'Tránh đầu tư mạo hiểm, giữ gìn hòa khí trong gia đình.' });
  }

  // Positive check: Tam Hợp / Lục Hợp
  const tamHop = (birthBranch % 4) === (yearBranch % 4) && birthBranch !== yearBranch;
  const lucHopPairs = [[0, 1], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7]];
  const lucHop = lucHopPairs.some(([a, b]) => (a === birthBranch && b === yearBranch) || (b === birthBranch && a === yearBranch));

  if (alerts.length === 0) {
    if (tamHop || lucHop) {
      return {
        isPham: false,
        status: lucHop ? 'Lục Hợp Thái Tuế (Rất tốt)' : 'Tam Hợp Thái Tuế (Tốt)',
        level: 'good',
        details: ['Không phạm Thái Tuế — địa chi hợp năm xem, dễ gặp thuận lợi, quý nhân phù trợ.'],
      };
    }
    return {
      isPham: false,
      status: 'Không phạm Thái Tuế',
      level: 'good',
      details: ['Địa chi bình hòa với lưu niên, mọi việc tiến hành ổn định.'],
    };
  }
  return {
    isPham: true,
    status: alerts.map(a => a.type).join(' · '),
    level: alerts.some(a => a.level === 'bad') ? 'bad' : 'medium',
    details: alerts.map(a => `${a.type}: ${a.desc}`),
  };
}

// Tam Tai detailed (năm 1 / năm 2 / năm 3)
const TAM_TAI_DETAIL = [
  { birth: [8, 0, 4], years: [2, 3, 4] },   // Thân-Tý-Thìn -> Dần, Mão, Thìn
  { birth: [2, 6, 10], years: [8, 9, 10] }, // Dần-Ngọ-Tuất -> Thân, Dậu, Tuất
  { birth: [5, 9, 1], years: [11, 0, 1] },  // Tỵ-Dậu-Sửu -> Hợi, Tý, Sửu
  { birth: [11, 3, 7], years: [5, 6, 7] },  // Hợi-Mão-Mùi -> Tỵ, Ngọ, Mùi
];

function analyzeTamTai(birthBranch, yearBranch) {
  const grp = TAM_TAI_DETAIL.find(g => g.birth.includes(birthBranch));
  if (!grp) return { isPham: false, status: 'Không phạm Tam Tai', level: 'good', desc: 'Không gặp hạn Tam Tai trong năm này.' };
  const idx = grp.years.indexOf(yearBranch);
  if (idx === -1) {
    return { isPham: false, status: 'Không phạm Tam Tai', level: 'good', desc: 'Không gặp hạn Tam Tai trong năm này.' };
  }
  const labels = [
    { name: 'Phạm Tam Tai — Năm đầu (Nhập hạn)', desc: 'Không nên khởi sự việc quá lớn, giữ vững công việc hiện tại, hành thiện tích đức.' },
    { name: 'Phạm Tam Tai — Năm giữa (Chính hạn)', desc: 'Năm giữa Tam Tai cần đặc biệt cẩn trọng sức khỏe, tài chính, tránh tranh chấp và nên lễ Phật cầu an.' },
    { name: 'Phạm Tam Tai — Năm cuối (Xuất hạn)', desc: 'Hạn đang dần nhẹ bớt, không nên kết thúc vội việc quan trọng, giữ tâm an lạc.' },
  ];
  return {
    isPham: true,
    yearIndex: idx + 1,
    status: labels[idx].name,
    level: idx === 1 ? 'bad' : 'medium',
    desc: labels[idx].desc,
  };
}

// Kim Lâu chuẩn (tuổi mụ % 9 -> 1 Thân, 3 Thê, 6 Tử, 8 Súc)
function analyzeKimLau(age) {
  const r = age % 9;
  const map = {
    1: { status: 'Phạm Kim Lâu Thân', desc: 'Kỵ cho bản thân khi làm nhà, cưới hỏi hoặc khởi sự lớn.' },
    3: { status: 'Phạm Kim Lâu Thê', desc: 'Kỵ cho người phối ngẫu khi xây cất, cưới hỏi; nên mượn tuổi hoặc chọn ngày lành.' },
    6: { status: 'Phạm Kim Lâu Tử', desc: 'Kỵ cho con cái khi làm nhà đại sự.' },
    8: { status: 'Phạm Kim Lâu Súc', desc: 'Kỵ về chăn nuôi, tài sản kinh doanh khi xây dựng.' },
  };
  if (map[r]) return { isPham: true, level: 'medium', ...map[r] };
  return { isPham: false, level: 'good', status: 'Không phạm Kim Lâu', desc: 'Tuổi không phạm Kim Lâu, thuận lợi cho hỷ sự và dựng xây.' };
}

// Hoang Ốc chuẩn (6 cung: Nhất Cát, Nhị Nghi, Tam Địa Sát, Tứ Tấn Tài, Ngũ Thọ Tử, Lục Hoang Ốc)
const HOANG_OC_6 = [
  { name: 'Nhất Cát', isPham: false, level: 'good', desc: 'Rất tốt — làm nhà an cư, mọi việc hanh thông.' },
  { name: 'Nhị Nghi', isPham: false, level: 'good', desc: 'Tốt — gia đạo hưng vượng, giàu có sinh tài.' },
  { name: 'Tam Địa Sát', isPham: true, level: 'bad', desc: 'Xấu — phạm Địa Sát, dễ ảnh hưởng sức khỏe gia chủ.' },
  { name: 'Tứ Tấn Tài', isPham: false, level: 'good', desc: 'Tốt — phúc lộc dồi dào, tiến tài tấn lộc.' },
  { name: 'Ngũ Thọ Tử', isPham: true, level: 'bad', desc: 'Xấu — phạm Thọ Tử, kỵ xây cất, dễ bất hòa.' },
  { name: 'Lục Hoang Ốc', isPham: true, level: 'bad', desc: 'Xấu — phạm Hoang Ốc, khó thành đạt khi xây nhà mới.' },
];

function analyzeHoangOc(age) {
  // Standard formula: 10->0(Nhất Cát), 20->1(Nhị Nghi), ..., 70->0, plus units digit
  const tens = Math.floor(age / 10);
  const ones = age % 10;
  const base = tens > 0 ? ((tens - 1) % 6) : 0;
  const idx = (base + ones) % 6;
  return HOANG_OC_6[idx];
}

// Chi tiết Cửu Diệu Sao + Nghi thức dâng sao giải hạn truyền thống
const SAO_DETAILS = {
  'La Hầu': {
    nature: 'Hung tinh (Hành Kim)',
    meaning: 'Chủ về khẩu thiệt, thị phi, tranh chấp, hao tài hoặc bệnh vùng tai mắt; kỵ nhất tháng 1 và tháng 7 âm lịch.',
    ritual: 'Cúng vào ngày mùng 8 Âm lịch hàng tháng (hoặc đầu năm tại chùa), lúc 21h–23h, thắp 9 ngọn đèn/nến, bài vị giấy vàng ghi “Thiên Cung Thần Thủ La Hầu Tinh Quân”, quay mặt hướng chính Bắc.',
  },
  'Kế Đô': {
    nature: 'Hung tinh (Hành Thổ)',
    meaning: 'Dễ buồn phiền, bất an nội tâm, hao tài hoặc thị phi trong nhà; kỵ nhất tháng 3 và tháng 9 âm lịch. Nữ giới có thai gặp Kế Đô lại thường hóa lành.',
    ritual: 'Cúng vào ngày 18 Âm lịch hàng tháng (hoặc đầu năm tại chùa), lúc 13h–15h, thắp 21 ngọn đèn/nến, bài vị giấy vàng ghi “Thiên Vĩ Cung Phân Kế Đô Tinh Quân”, quay mặt hướng chính Tây.',
  },
  'Thái Bạch': {
    nature: 'Hung tinh (Hành Kim)',
    meaning: 'Chủ về hao tán tiền bạc, cẩn trọng ký kết, cho vay mượn và sức khỏe nội tạng; kỵ nhất tháng 2, 5, 8 (hoặc 5, 6 theo lịch chùa).',
    ritual: 'Cúng vào ngày 15 (Rằm) Âm lịch hàng tháng, lúc 18h–20h, thắp 8 ngọn đèn/nến, bài vị giấy trắng ghi “Tây Phương Canh Tân Kim Đức Thái Bạch Tinh Quân”, quay mặt hướng chính Tây.',
  },
  'Thổ Tú': {
    nature: 'Trung tinh (Hành Thổ)',
    meaning: 'Dễ gặp trở ngại nhỏ, xuất hành kém thuận, tâm hay lo nghĩ; kỵ tháng 4 và tháng 8 âm lịch.',
    ritual: 'Cúng vào ngày 19 Âm lịch hàng tháng, lúc 19h–21h, thắp 5 ngọn đèn/nến, bài vị giấy vàng ghi “Trung Ương Mậu Kỷ Thổ Đức Tinh Quân”, quay mặt hướng chính Tây.',
  },
  'Thủy Diệu': {
    nature: 'Trung tinh (Hành Thủy)',
    meaning: 'Tài lộc khá tốt nhưng cần đề phòng sông nước, lời ăn tiếng nói và thị phi; kỵ tháng 4 và tháng 8 âm lịch.',
    ritual: 'Cúng vào ngày 21 Âm lịch hàng tháng, lúc 19h–21h, thắp 7 ngọn đèn/nến, bài vị giấy đen ghi “Bắc Phương Nhâm Quý Thủy Đức Tinh Quân”, quay mặt hướng chính Bắc.',
  },
  'Vân Hớn': {
    nature: 'Trung tinh (Hành Hỏa)',
    meaning: 'Công việc ở mức trung bình, cần giữ lời nói ôn hòa, tránh nóng nảy và cẩn trọng giấy tờ; kỵ tháng 2 và tháng 8 âm lịch.',
    ritual: 'Cúng vào ngày 29 Âm lịch hàng tháng, lúc 21h–23h, thắp 15 ngọn đèn/nến, bài vị giấy đỏ ghi “Nam Phương Bính Đinh Hỏa Đức Tinh Quân”, quay mặt hướng chính Nam.',
  },
  'Thái Dương': {
    nature: 'Cát tinh (Hành Hỏa)',
    meaning: 'Phúc tinh rất tốt — công danh rạng rỡ, tài lộc hanh thông, đặc biệt tốt vào tháng 6 và tháng 10 âm lịch.',
    ritual: 'Lễ nghinh sao vào ngày 27 Âm lịch, thắp 12 ngọn đèn/nến, bài vị giấy vàng ghi “Nhật Cung Thái Dương Thiên Tử Tinh Quân”, quay mặt hướng chính Đông.',
  },
  'Thái Âm': {
    nature: 'Cát tinh (Hành Thủy)',
    meaning: 'Phúc tinh chủ về điền sản, hỷ sự, danh lợi và gia đạo êm ấm; tốt nhất tháng 9, đề phòng tháng 11 âm lịch.',
    ritual: 'Lễ nghinh sao vào ngày 26 Âm lịch, thắp 7 ngọn đèn/nến, bài vị giấy vàng ghi “Nguyệt Cung Thái Âm Hoàng Hậu Tinh Quân”, quay mặt hướng chính Tây.',
  },
  'Mộc Đức': {
    nature: 'Cát tinh (Hành Mộc)',
    meaning: 'Phúc tinh chủ về hôn nhân, hòa hợp, công danh an ổn và quý nhân giúp đỡ; tốt nhất tháng 10 và tháng 12 âm lịch.',
    ritual: 'Lễ nghinh sao vào ngày 25 Âm lịch, thắp 20 ngọn đèn/nến, bài vị giấy xanh ghi “Đông Phương Giáp Ất Mộc Đức Tinh Quân”, quay mặt hướng chính Đông.',
  },
  'Cúng Căn': {
    nature: 'Lễ Cúng Căn (3, 6, 9, 12 tuổi)',
    meaning: 'Theo truyền thống nhà chùa, các bé ở tuổi 3, 6, 9, 12 thực hiện lễ Cúng Căn (cúng Mụ / Đức Ông) để cầu bình an, hay ăn chóng lớn, sáng dạ.',
    ritual: 'Đăng ký lễ Cúng Căn trực tiếp tại Chùa Chơn Giác theo ngày thông báo hàng năm của nhà chùa.',
  },
};

const HAN_DETAILS = {
  'Huỳnh Tuyền': 'Chú trọng giữ gìn sức khỏe, tránh làm việc quá sức, hạn chế đi đường sông nước và tránh bảo lãnh tài chính.',
  'Tam Kheo': 'Đề phòng đau nhức tay chân, mỏi mắt, xương khớp; giữ tâm bình hòa, tránh nơi đông người chen lấn.',
  'Ngũ Mộ': 'Cẩn trọng tiền bạc, mua bán rõ nguồn gốc, tránh tin người thái quá hoặc mang nhiều tài sản khi đi xa.',
  'Thiên Tinh': 'Chú ý ăn uống vệ sinh (phòng ngộ độc/tiêu hóa), giữ lời nói chuẩn mực tránh hiểu lầm, giấy tờ minh bạch.',
  'Toán Tận': 'Hạn hao tài bất ngờ — hạn chế hùn hạp mạo hiểm, giữ gìn sức khỏe và cẩn thận khi di chuyển.',
  'Thiên La': 'Chủ về tâm lý dễ lo âu, mất ngủ hoặc hiểu lầm trong gia đạo; nên tu tập thiền định, tụng kinh cho tâm an.',
  'Địa Võng': 'Tránh đi lại ban đêm nơi vắng vẻ, không nên cho vay mượn thiếu ràng buộc, giữ hòa khí gia đình.',
  'Diêm Vương': 'Đề phòng bệnh tật kéo dài (đặc biệt phụ nữ thai sản cần thăm khám định kỳ); nếu khỏe mạnh lại dễ gặp tài lộc.',
};

function findBestSaoDetail(saoName) {
  const s = (saoName || '').toLowerCase();
  for (const [k, v] of Object.entries(SAO_DETAILS)) {
    if (s.includes(k.toLowerCase())) return v;
  }
  return {
    nature: 'Bình hòa',
    meaning: 'Tuổi còn nhỏ chưa khởi hạn Cửu Diệu, chủ yếu cầu bình an, mạnh khỏe dưới sự che chở của gia đình và Tam Bảo.',
    ritual: 'Cầu an đầu năm tại chùa, tích phước phóng sanh.',
  };
}

function findBestHanDetail(hanName) {
  const h = (hanName || '').toLowerCase();
  for (const [k, v] of Object.entries(HAN_DETAILS)) {
    if (h.includes(k.toLowerCase())) return v;
  }
  return 'Không có niên hạn đặc biệt trong năm này.';
}

// =========================================================================
// LAYER B: LÁ SỐ TỬ VI ĐẨU SỐ 12 CUNG CHUẨN TRUYỀN THỐNG
// =========================================================================

// Ngũ Hành Cục table by (StemIdx % 5) and Palace Branch group
// Groups: [Tý/Sửu]=0, [Dần/Mão]=1, [Thìn/Tỵ]=2, [Ngọ/Mùi]=3, [Thân/Dậu]=4, [Tuất/Hợi]=5
// Standard Lục Thập Hoa Giáp Cục lookup (2=Thủy, 3=Mộc, 4=Kim, 5=Thổ, 6=Hỏa)
const CUC_TABLE = [
  // Giáp/Kỷ (0,5): Dần=Bính Dần(Hỏa6), Thìn=Mậu Thìn(Mộc3), Ngọ=Canh Ngọ(Thổ5), Thân=Nhâm Thân(Kim4), Tuất=Giáp Tuất(Hỏa6), Tý=Giáp Tý(Kim4)? Wait: let's compute directly via Ngũ Hổ Độn!
];

// Exact Ngũ Hổ Độn (Five Tigers Escape): stem of Dần palace (branch 2) from year stem
// Giáp/Kỷ -> Bính(2); Ất/Canh -> Mậu(4); Bính/Tân -> Canh(6); Đinh/Nhâm -> Nhâm(8); Mậu/Quý -> Giáp(0)
function getPalaceStemIdx(yearStemIdx, palaceBranchIdx) {
  const danStem = ((yearStemIdx % 5) * 2 + 2) % 10;
  // Note: Tý(0) & Sửu(1) share the same stem cycle starting from Dần(2) -> Tý is +10, Sửu is +11?
  // In standard Tử Vi Đẩu Số: Tý(0) gets danStem, Sửu(1) gets danStem+1, Dần(2) gets danStem, Mão(3) gets danStem+1, ...
  // Wait! Yes: Can tháng Giêng (Dần) = danStem, tháng 11 (Tý) = danStem + 10 = danStem, tháng 12 (Sửu) = danStem + 11 = danStem + 1!
  const offset = (palaceBranchIdx - 2 + 12) % 12;
  return (danStem + offset) % 10;
}

const ELEMENT_TO_CUC = {
  'Thủy': { num: 2, name: 'Thủy Nhị Cục', element: 'Thủy' },
  'Mộc': { num: 3, name: 'Mộc Tam Cục', element: 'Mộc' },
  'Kim': { num: 4, name: 'Kim Tứ Cục', element: 'Kim' },
  'Thổ': { num: 5, name: 'Thổ Ngũ Cục', element: 'Thổ' },
  'Hỏa': { num: 6, name: 'Hỏa Lục Cục', element: 'Hỏa' },
};

function getCuc(yearStemIdx, menhBranchIdx) {
  const pStem = getPalaceStemIdx(yearStemIdx, menhBranchIdx);
  // Find sexagenary index for (pStem, menhBranchIdx)
  let sexIdx = 0;
  for (let i = 0; i < 60; i++) {
    if (i % 10 === pStem && i % 12 === menhBranchIdx) {
      sexIdx = i;
      break;
    }
  }
  const napAm = NAP_AM_30[Math.floor(sexIdx / 2)];
  return {
    ...ELEMENT_TO_CUC[napAm.element],
    menhCanChi: `${STEMS[pStem]} ${BRANCHES[menhBranchIdx]}`,
  };
}

// Standard Tử Vi star placement algorithm (from Cục 2..6 and lunarDay 1..30)
function getTuViBranchIdx(cucNum, lunarDay) {
  // Standard formula: find smallest x >= 0 such that (lunarDay + x) % cucNum === 0
  // Let q = (lunarDay + x) / cucNum.
  // If x === 0: branch = (2 + q - 1) % 12 (starting from Dần = 2)
  // If x is even: branch = (2 + q - 1 + x) % 12
  // If x is odd: branch = (2 + q - 1 - x + 120) % 12
  const rem = lunarDay % cucNum;
  const x = rem === 0 ? 0 : (cucNum - rem);
  const q = (lunarDay + x) / cucNum;
  let pos = 2 + (q - 1);
  if (x > 0) {
    pos = x % 2 === 0 ? pos + x : pos - x;
  }
  return ((pos % 12) + 12) % 12;
}

const PALACE_NAMES = [
  'Mệnh', 'Phụ Mẫu', 'Phúc Đức', 'Điền Trạch', 'Quan Lộc', 'Nô Bộc',
  'Thiên Di', 'Tật Ách', 'Tài Bạch', 'Tử Tức', 'Phu Thê', 'Huynh Đệ',
];

const TRANG_SINH_12 = [
  'Tràng Sinh', 'Mộc Dục', 'Quan Đới', 'Lâm Quan', 'Đế Vượng', 'Suy',
  'Bệnh', 'Tử', 'Mộ', 'Tuyệt', 'Thai', 'Dưỡng',
];

// Lộc Tồn branch by Year StemIdx (Giáp->Dần, Ất->Mão, Bính/Mậu->Tỵ, Đinh/Kỷ->Ngọ, Canh->Thân, Tân->Dậu, Nhâm->Hợi, Quý->Tý)
const LOC_TON_BY_STEM = [2, 3, 5, 6, 5, 6, 8, 9, 11, 0];

function buildTuViChart({ fullName, gender, birthYear, lunarMonth, lunarDay, hourBranchIdx, targetYear }) {
  const yearStemIdx = getStemIdx(birthYear);
  const yearBranchIdx = getBranchIdx(birthYear);
  const isYangYear = yearStemIdx % 2 === 0;
  const isMale = gender !== 'Nữ';
  const isClockwise = (isYangYear && isMale) || (!isYangYear && !isMale);

  const month = Math.min(12, Math.max(1, Number(lunarMonth) || 1));
  const day = Math.min(30, Math.max(1, Number(lunarDay) || 1));
  const hour = ((Number(hourBranchIdx) || 0) % 12 + 12) % 12;

  // An Mệnh & Thân:
  // Mệnh: Khởi Dần (2), thuận đến tháng sinh (+ month - 1), nghịch đến giờ sinh (- hour)
  const menhBranch = ((2 + (month - 1) - hour) % 12 + 12) % 12;
  // Thân: Khởi Dần (2), thuận đến tháng sinh (+ month - 1), thuận đến giờ sinh (+ hour)
  const thanBranch = ((2 + (month - 1) + hour) % 12 + 12) % 12;

  const cuc = getCuc(yearStemIdx, menhBranch);
  const napAm = getNapAm(birthYear);

  // Initialize 12 palaces indexed by Earthly Branch 0..11 (Tý..Hợi)
  const palaces = Array.from({ length: 12 }, (_, bIdx) => {
    const pStem = getPalaceStemIdx(yearStemIdx, bIdx);
    const palaceOffset = ((bIdx - menhBranch) % 12 + 12) % 12;
    const palaceName = PALACE_NAMES[palaceOffset];
    // Đại vận starts from Mệnh, clockwise if Dương Nam / Âm Nữ, counter-clockwise otherwise
    const step = isClockwise
      ? ((bIdx - menhBranch) % 12 + 12) % 12
      : ((menhBranch - bIdx) % 12 + 12) % 12;
    const daiVan = cuc.num + step * 10;

    return {
      branchIdx: bIdx,
      branch: BRANCHES[bIdx],
      canChi: `${STEMS[pStem]} ${BRANCHES[bIdx]}`,
      name: palaceName,
      isMenh: bIdx === menhBranch,
      isThan: bIdx === thanBranch,
      daiVan,
      majorStars: [],
      minorStars: [],
      trangSinh: '',
    };
  });

  const addMajor = (bIdx, star, nature) => {
    palaces[((bIdx % 12) + 12) % 12].majorStars.push({ name: star, nature });
  };
  const addMinor = (bIdx, star, good) => {
    palaces[((bIdx % 12) + 12) % 12].minorStars.push({ name: star, good });
  };

  // 14 Chính Tinh:
  // Vòng Tử Vi (counter-clockwise):
  const tuVi = getTuViBranchIdx(cuc.num, day);
  addMajor(tuVi, 'Tử Vi', 'Thổ');
  addMajor(tuVi - 1, 'Thiên Cơ', 'Mộc');
  addMajor(tuVi - 3, 'Thái Dương', 'Hỏa');
  addMajor(tuVi - 4, 'Vũ Khúc', 'Kim');
  addMajor(tuVi - 5, 'Thiên Đồng', 'Thủy');
  addMajor(tuVi - 8, 'Liêm Trinh', 'Hỏa');

  // Vòng Thiên Phủ (symmetric across Dần(2)-Thân(8) axis: thienPhu = (4 - tuVi + 12) % 12, then clockwise):
  const thienPhu = ((4 - tuVi) % 12 + 12) % 12;
  addMajor(thienPhu, 'Thiên Phủ', 'Thổ');
  addMajor(thienPhu + 1, 'Thái Âm', 'Thủy');
  addMajor(thienPhu + 2, 'Tham Lang', 'Thủy');
  addMajor(thienPhu + 3, 'Cự Môn', 'Thủy');
  addMajor(thienPhu + 4, 'Thiên Tướng', 'Thủy');
  addMajor(thienPhu + 5, 'Thiên Lương', 'Mộc');
  addMajor(thienPhu + 6, 'Thất Sát', 'Kim');
  addMajor(thienPhu + 10, 'Phá Quân', 'Thủy');

  // Phụ tinh quan trọng chuẩn:
  // Tả Phù (khởi Thìn=4 thuận tháng), Hữu Bật (khởi Tuất=10 nghịch tháng)
  addMinor(4 + (month - 1), 'Tả Phù', true);
  addMinor(10 - (month - 1), 'Hữu Bật', true);
  // Văn Xương (khởi Tuất=10 nghịch giờ), Văn Khúc (khởi Thìn=4 thuận giờ)
  addMinor(10 - hour, 'Văn Xương', true);
  addMinor(4 + hour, 'Văn Khúc', true);
  // Lộc Tồn, Kình Dương (+1), Đà La (-1)
  const locTon = LOC_TON_BY_STEM[yearStemIdx];
  addMinor(locTon, 'Lộc Tồn', true);
  addMinor(locTon + 1, 'Kình Dương', false);
  addMinor(locTon - 1, 'Đà La', false);
  // Địa Không (khởi Hợi=11 nghịch giờ), Địa Kiếp (khởi Hợi=11 thuận giờ)
  addMinor(11 - hour, 'Địa Không', false);
  addMinor(11 + hour, 'Địa Kiếp', false);
  // Thiên Mã (Dần Ngọ Tuất->Thân, Thân Tý Thìn->Dần, Tỵ Dậu Sửu->Hợi, Hợi Mão Mùi->Tỵ)
  const thienMaMap = [2, 11, 8, 5, 2, 11, 8, 5, 2, 11, 8, 5];
  addMinor(thienMaMap[yearBranchIdx], 'Thiên Mã', true);
  // Hồng Loan (khởi Mão=3 nghịch năm chi), Thiên Hỷ (đối cung Hồng Loan)
  const hongLoan = ((3 - yearBranchIdx) % 12 + 12) % 12;
  addMinor(hongLoan, 'Hồng Loan', true);
  addMinor(hongLoan + 6, 'Thiên Hỷ', true);

  // Vòng Tràng Sinh theo Cục: Thủy(2)/Thổ(5)->Thân(8), Mộc(3)->Hợi(11), Kim(4)->Tỵ(5), Hỏa(6)->Dần(2)
  const tsStartMap = { 2: 8, 5: 8, 3: 11, 4: 5, 6: 2 };
  const tsStart = tsStartMap[cuc.num];
  for (let i = 0; i < 12; i++) {
    const idx = isClockwise ? (tsStart + i) % 12 : ((tsStart - i) % 12 + 12) % 12;
    palaces[idx].trangSinh = TRANG_SINH_12[i];
  }

  // Âm Dương thuận/nghịch & Cục vs Mệnh relation
  const amDuongLy = isYangYear === (menhBranch % 2 === 0) ? 'Âm Dương Thuận Lý' : 'Âm Dương Nghịch Lý';
  const cucRelation = compareElements(napAm.element, cuc.element);
  const menhPalace = palaces[menhBranch];
  const thanPalace = palaces[thanBranch];

  return {
    fullName: fullName || 'Phật Tử',
    gender: isMale ? 'Nam' : 'Nữ',
    amDuong: `${isYangYear ? 'Dương' : 'Âm'} ${isMale ? 'Nam' : 'Nữ'}`,
    amDuongLy,
    birthYear,
    birthCanChi: getCanChi(birthYear),
    lunarMonth: month,
    lunarDay: day,
    hourLabel: BRANCH_HOURS[hour],
    napAm,
    cuc,
    cucRelation,
    menhPalaceName: `${menhPalace.canChi}`,
    thanPalaceName: `Thân cư ${thanPalace.name} (${thanPalace.canChi})`,
    menhMajorStars: menhPalace.majorStars.map(s => s.name),
    targetYear,
    targetAge: targetYear - birthYear + 1,
    palaces,
  };
}

function computeFullTuVi({ fullName, gender, birthYear, targetYear, customSaoRule, lunarMonth, lunarDay, hourBranchIdx }) {
  const bYear = Number(birthYear);
  const tYear = Number(targetYear) || 2026;
  const g = gender === 'Nữ' ? 'Nữ' : 'Nam';
  const age = Math.max(1, tYear - bYear + 1);

  const birthBranch = getBranchIdx(bYear);
  const yearBranch = getBranchIdx(tYear);
  const napAm = getNapAm(bYear);
  const yearNapAm = getNapAm(tYear);
  const elementCompare = compareElements(napAm.element, yearNapAm.element);
  const cungPhi = getCungPhi(bYear, g);
  const colors = ELEMENT_COLORS[napAm.element];

  const saoRule = customSaoRule || computeSaoHanForAge(tYear, age, g);
  const saoLevel = classifySaoSeverity(saoRule.sao);
  const saoDetail = findBestSaoDetail(saoRule.sao);
  const hanDetail = findBestHanDetail(saoRule.han);

  const thaiTue = analyzeThaiTue(birthBranch, yearBranch);
  const tamTai = analyzeTamTai(birthBranch, yearBranch);
  const kimLau = analyzeKimLau(age);
  const hoangOc = analyzeHoangOc(age);

  // Overall score / advice
  let riskPoints = 0;
  if (saoLevel === 'bad') riskPoints += 2;
  else if (saoLevel === 'medium') riskPoints += 1;
  if (thaiTue.level === 'bad') riskPoints += 2;
  else if (thaiTue.level === 'medium') riskPoints += 1;
  if (tamTai.level === 'bad') riskPoints += 2;
  else if (tamTai.level === 'medium') riskPoints += 1;
  if (elementCompare.level === 'bad') riskPoints += 1;

  let overallLevel = 'good';
  let overallLabel = 'Vận Khí Hanh Thông · Bình An';
  if (riskPoints >= 4) {
    overallLevel = 'bad';
    overallLabel = 'Nhiều Thử Thách · Nên Dâng Sao Cầu An';
  } else if (riskPoints >= 2) {
    overallLevel = 'medium';
    overallLabel = 'Vận Khí Trung Bình · Giữ Tâm An Tịnh';
  }

  // Synthesize 4 life aspects
  const aspects = {
    congDanh:
      saoLevel === 'good' && !thaiTue.isPham
        ? 'Công việc và sự nghiệp thuận chiều, dễ gặp người nâng đỡ, thích hợp mở rộng dự định mới.'
        : thaiTue.isPham || saoLevel === 'bad'
        ? 'Công việc có thử thách và áp lực nhất định; nên đi từng bước chắc chắn, tránh tranh cãi và thận trọng khi ký kết.'
        : 'Công việc duy trì ổn định, cần kiên trì và tập trung hoàn thiện nền tảng hiện có.',
    taiLoc:
      (saoRule.sao || '').includes('Thái Bạch') || (saoRule.han || '').includes('Toán Tận') || (saoRule.han || '').includes('Ngũ Mộ')
        ? 'Cần quản lý chi tiêu chặt chẽ, tránh đầu tư mạo hiểm hoặc cho vay thiếu đảm bảo để ngừa hao tài.'
        : saoLevel === 'good'
        ? 'Tài lộc tương đối sáng, có nguồn thu ổn định; biết tích lũy và bố thí sẽ càng thêm phước báu.'
        : 'Tài chính ở mức cân bằng, thu chi vừa đủ, ưu tiên tích lũy an toàn.',
    giaDao:
      (saoRule.sao || '').includes('Kế Đô') || (saoRule.han || '').includes('Thiên La') || (saoRule.han || '').includes('Địa Võng')
        ? 'Nên lắng nghe, chia sẻ nhẹ nhàng với người thân để tránh hiểu lầm, giữ không khí gia đình đầm ấm.'
        : 'Gia đạo hài hòa, bình an; thuận lợi vun đắp tình cảm người thân và hiếu kính ông bà cha mẹ.',
    sucKhoe:
      (saoRule.han || '').includes('Huỳnh Tuyền') || (saoRule.han || '').includes('Diêm Vương') || (saoRule.han || '').includes('Tam Kheo')
        ? `Chú ý chăm sóc sức khỏe định kỳ (${hanDetail}). Sinh hoạt điều độ, nghỉ ngơi hợp lý.`
        : 'Sức khỏe nhìn chung ổn định; nên giữ nếp ăn ngủ điều độ, rèn luyện thể chất và giữ tinh thần lạc quan.',
  };

  const buddhistGuidance =
    riskPoints >= 2
      ? 'Theo tinh thần Phật giáo, “đức năng thắng số” — ngoài việc dâng sao cầu an đầu năm tại Chùa Chơn Giác, Phật tử nên trì tụng Kinh Dược Sư hoặc Phổ Môn, giữ ngũ giới, ăn chay ngày rằm/mùng một, phóng sanh và hành thiện giúp người để chuyển hóa vận hạn thành bình an.'
      : 'Năm nay vận khí khá thuận lành — Phật tử nên tiếp tục nuôi dưỡng tâm từ bi, thường xuyên lễ Phật cầu an cho gia đạo, làm việc phước thiện để tăng trưởng công đức dài lâu.';

  let chart = null;
  if (lunarMonth && lunarDay && hourBranchIdx !== undefined && hourBranchIdx !== null && hourBranchIdx !== '') {
    chart = buildTuViChart({
      fullName,
      gender: g,
      birthYear: bYear,
      lunarMonth,
      lunarDay,
      hourBranchIdx,
      targetYear: tYear,
    });
  }

  return {
    person: {
      fullName: fullName || '',
      gender: g,
      birthYear: bYear,
      birthCanChi: getCanChi(bYear),
      age,
      amDuong: `${getStemIdx(bYear) % 2 === 0 ? 'Dương' : 'Âm'} ${g}`,
    },
    target: {
      year: tYear,
      canChi: getCanChi(tYear),
      napAm: yearNapAm,
    },
    napAm,
    elementCompare,
    cungPhi,
    colors,
    saoHan: {
      sao: saoRule.sao,
      han: saoRule.han,
      thangKy: saoRule.thang_ky,
      saoLevel,
      saoNature: saoDetail.nature,
      saoMeaning: saoDetail.meaning,
      saoRitual: saoDetail.ritual,
      hanMeaning: hanDetail,
    },
    thaiTue,
    tamTai,
    kimLau,
    hoangOc,
    overall: {
      level: overallLevel,
      label: overallLabel,
    },
    aspects,
    buddhistGuidance,
    chart,
  };
}

module.exports = {
  computeFullTuVi,
  buildTuViChart,
  getNapAm,
  getCungPhi,
  BRANCH_HOURS,
};
