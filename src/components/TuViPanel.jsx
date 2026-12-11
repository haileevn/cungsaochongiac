import React from 'react';
import {
  Sparkles,
  Compass,
  ShieldAlert,
  Heart,
  Briefcase,
  Coins,
  Activity,
  Printer,
  Calendar,
  BookOpen,
} from 'lucide-react';
import { saoBadgeClass } from '../api';

// Standard 4x4 grid mapping of the 12 Earthly Branch palaces around the central Thiên Bàn:
// Row 0: Tỵ(5), Ngọ(6), Mùi(7), Thân(8)
// Row 1: Thìn(4), [CENTER 2x2], Dậu(9)
// Row 2: Mão(3), [CENTER 2x2], Tuất(10)
// Row 3: Dần(2), Sửu(1), Tý(0), Hợi(11)
const GRID_BRANCH_POS = [
  { branchIdx: 5, row: 1, col: 1 },
  { branchIdx: 6, row: 1, col: 2 },
  { branchIdx: 7, row: 1, col: 3 },
  { branchIdx: 8, row: 1, col: 4 },
  { branchIdx: 4, row: 2, col: 1 },
  { branchIdx: 9, row: 2, col: 4 },
  { branchIdx: 3, row: 3, col: 1 },
  { branchIdx: 10, row: 3, col: 4 },
  { branchIdx: 2, row: 4, col: 1 },
  { branchIdx: 1, row: 4, col: 2 },
  { branchIdx: 0, row: 4, col: 3 },
  { branchIdx: 11, row: 4, col: 4 },
];

function statusPill(level) {
  if (level === 'bad') return 'bg-red-50 text-red-700 border-red-200';
  if (level === 'medium') return 'bg-amber-50 text-amber-800 border-amber-200';
  return 'bg-emerald-50 text-emerald-700 border-emerald-200';
}

function elementColor(elem) {
  switch (elem) {
    case 'Kim':
      return 'text-amber-700 bg-amber-50 border-amber-200';
    case 'Mộc':
      return 'text-emerald-700 bg-emerald-50 border-emerald-200';
    case 'Thủy':
      return 'text-sky-700 bg-sky-50 border-sky-200';
    case 'Hỏa':
      return 'text-red-700 bg-red-50 border-red-200';
    case 'Thổ':
      return 'text-yellow-800 bg-yellow-50 border-yellow-300';
    default:
      return 'text-stone-700 bg-stone-50 border-stone-200';
  }
}

export default function TuViPanel({ data, showPrintButton = true }) {
  if (!data) return null;

  const { person, target, napAm, elementCompare, cungPhi, colors, saoHan, thaiTue, tamTai, kimLau, hoangOc, overall, aspects, buddhistGuidance, chart } = data;

  return (
    <div id="print-so-area" className="space-y-5">
      {/* Header Summary Card */}
      <div className="bg-gradient-to-r from-[#7B1E14] via-[#8E2519] to-[#6B1A11] rounded-2xl p-5 sm:p-6 text-white shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#F2D18F] font-semibold">
              Tử Vi Chuẩn Truyền Thống · Năm {target.year} ({target.canChi})
            </p>
            <h3 className="font-serif-vn text-2xl font-bold mt-1">
              {person.fullName || 'Đương số'}{' '}
              <span className="text-base font-normal text-[#F4DEC0]">
                ({person.gender} · {person.birthCanChi} {person.birthYear} · {person.age} tuổi ÂL)
              </span>
            </h3>
            {data.dharmaName && (
              <p className="text-xs text-[#F2D18F] mt-1">Pháp danh: {data.dharmaName}</p>
            )}
            {data.householdAddress && (
              <p className="text-xs text-[#F4E3C3] mt-0.5">Địa chỉ: {data.householdAddress}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                overall.level === 'bad'
                  ? 'bg-red-100 text-red-900 border-red-300'
                  : overall.level === 'medium'
                  ? 'bg-amber-100 text-amber-900 border-amber-300'
                  : 'bg-emerald-100 text-emerald-900 border-emerald-300'
              }`}
            >
              {overall.label}
            </span>
            {showPrintButton && (
              <button
                onClick={() => window.print()}
                className="no-print px-3.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                In Tử Vi
              </button>
            )}
          </div>
        </div>

        {/* Core Identity Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
          <div className="bg-black/20 rounded-xl p-3 border border-white/10">
            <p className="text-[11px] text-[#E9CE9D]">Bản Mệnh (Nạp Âm)</p>
            <p className="font-bold text-sm mt-0.5">{napAm.name}</p>
            <p className="text-[11px] text-[#F4DEC0]">Hành {napAm.element} · {person.amDuong}</p>
          </div>
          <div className="bg-black/20 rounded-xl p-3 border border-white/10">
            <p className="text-[11px] text-[#E9CE9D]">Cung Phi Bát Trạch</p>
            <p className="font-bold text-sm mt-0.5">Cung {cungPhi.cung} ({cungPhi.hanh})</p>
            <p className="text-[11px] text-[#F4DEC0]">{cungPhi.nhom}</p>
          </div>
          <div className="bg-black/20 rounded-xl p-3 border border-white/10">
            <p className="text-[11px] text-[#E9CE9D]">Sao Chiếu Mệnh {target.year}</p>
            <p className="font-bold text-sm mt-0.5">{saoHan.sao}</p>
            <p className="text-[11px] text-[#F4DEC0]">Hạn: {saoHan.han}</p>
          </div>
          <div className="bg-black/20 rounded-xl p-3 border border-white/10">
            <p className="text-[11px] text-[#E9CE9D]">Ngũ Hành Năm {target.year}</p>
            <p className="font-bold text-sm mt-0.5">{target.napAm.name}</p>
            <p className="text-[11px] text-[#F4DEC0]">{elementCompare.status}</p>
          </div>
        </div>
      </div>

      {/* 12-Palace Tử Vi Đẩu Số Chart (when Lunar Month/Day/Hour provided) */}
      {chart && (
        <div className="bg-white rounded-2xl border border-[#E5D7C3] p-4 sm:p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h4 className="font-serif-vn font-bold text-base text-[#7B1E14] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#C48B28]" />
                Lá Số Tử Vi Đẩu Số 12 Cung — Chuẩn Cổ Truyền
              </h4>
              <p className="text-xs text-[#7E6B5A] mt-0.5">
                Ngày {chart.lunarDay}/{chart.lunarMonth} ÂL năm {chart.birthCanChi} ({chart.birthYear}) · Giờ {chart.hourLabel}
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-[#FAF2E3] border border-[#E5D0AA] text-xs font-bold text-[#7B4F12]">
              {chart.cuc.name} · {chart.amDuongLy}
            </span>
          </div>

          {/* Mobile 12-Palace Card View (Zero Horizontal Scroll on Phone!) */}
          <div className="md:hidden print:hidden space-y-3">
            {/* Thiên Bàn Card on top */}
            <div className="bg-gradient-to-b from-[#FFFBF3] to-[#FAF1E0] rounded-xl border-2 border-double border-[#C48B28] p-4 text-center space-y-1.5">
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#8C2318] font-bold">
                Chùa Chơn Giác · Thiên Bàn Tử Vi
              </p>
              <h5 className="font-serif-vn text-base font-bold text-[#2A1F1A]">{chart.fullName}</h5>
              <div className="text-xs text-[#4A3B32] space-y-0.5">
                <p>
                  <strong>Năm sinh:</strong> {chart.birthCanChi} ({chart.birthYear}) · {chart.amDuong}
                </p>
                <p>
                  <strong>Âm lịch:</strong> {chart.lunarDay}/{chart.lunarMonth} · <strong>Giờ:</strong> {chart.hourLabel}
                </p>
                <p>
                  <strong>Bản Mệnh:</strong> <span className="font-bold text-[#8C2318]">{chart.napAm.name}</span> ·{' '}
                  <strong>{chart.cuc.name}</strong>
                </p>
                <p>
                  <strong>An Mệnh:</strong> {chart.menhPalaceName} · <strong>{chart.thanPalaceName}</strong>
                </p>
              </div>
            </div>

            {/* 12 Palaces ordered starting from Mệnh */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {[...chart.palaces]
                .sort((a, b) => (a.isMenh ? -1 : b.isMenh ? 1 : a.daiVan - b.daiVan))
                .map((p) => (
                  <div
                    key={p.branchIdx}
                    className={`bg-white p-3 rounded-xl border space-y-1.5 ${
                      p.isMenh
                        ? 'border-[#8C2318] ring-2 ring-[#8C2318]/20 bg-[#FFFDF9]'
                        : p.isThan
                        ? 'border-[#C48B28] bg-[#FFFDF7]'
                        : 'border-[#EFE6D8]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-[#F3ECE0] pb-1">
                      <span className="text-xs font-semibold text-[#8E7B68]">{p.canChi}</span>
                      <span
                        className={`text-xs font-bold uppercase ${
                          p.isMenh ? 'text-[#8C2318]' : 'text-[#2A1F1A]'
                        }`}
                      >
                        {p.name}
                        {p.isThan && !p.isMenh ? ' · THÂN' : p.isThan && p.isMenh ? ' (THÂN)' : ''}
                      </span>
                      <span className="text-[11px] font-bold text-[#A86F1B]">ĐV {p.daiVan}</span>
                    </div>
                    <div className="space-y-0.5">
                      {p.majorStars.length === 0 ? (
                        <p className="text-xs italic text-[#B3A28E]">(Vô Chính Diệu)</p>
                      ) : (
                        p.majorStars.map((st, idx) => (
                          <p key={idx} className="text-xs font-bold text-[#8C2318]">
                            ★ {st.name}{' '}
                            <span className="text-[11px] font-normal text-[#8D7A67]">({st.nature})</span>
                          </p>
                        ))
                      )}
                    </div>
                    {p.minorStars.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {p.minorStars.map((ms, idx) => (
                          <span
                            key={idx}
                            className={`text-[11px] px-1.5 py-0.5 rounded font-medium ${
                              ms.good ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700'
                            }`}
                          >
                            {ms.name}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="pt-1 border-t border-[#F6F0E6] flex items-center justify-between text-[11px] text-[#7E6B5A]">
                      <span>{p.trangSinh}</span>
                      <span>Đại vận {p.daiVan}–{p.daiVan + 9}</span>
                    </div>
                  </div>
                ))}
            </div>
          </div>

          {/* Traditional 4x4 Palace Grid (Desktop & Print) */}
          <div className="hidden md:block print:block overflow-x-auto">
            <div className="min-w-[740px] grid grid-cols-4 grid-rows-4 gap-1.5 bg-[#E6D9C5] p-1.5 rounded-xl border border-[#C9B393]">
              {/* 12 Palaces */}
              {GRID_BRANCH_POS.map(({ branchIdx, row, col }) => {
                const p = chart.palaces[branchIdx];
                return (
                  <div
                    key={branchIdx}
                    style={{ gridRow: row, gridColumn: col }}
                    className={`bg-white p-2.5 rounded-lg flex flex-col justify-between min-h-[152px] border ${
                      p.isMenh
                        ? 'border-[#8C2318] ring-2 ring-[#8C2318]/20 bg-[#FFFDF9]'
                        : p.isThan
                        ? 'border-[#C48B28] bg-[#FFFDF7]'
                        : 'border-[#EFE6D8]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 border-b border-[#F3ECE0] pb-1 mb-1.5">
                        <span className="text-[10px] font-semibold text-[#8E7B68]">{p.canChi}</span>
                        <span
                          className={`text-[11px] font-bold uppercase ${
                            p.isMenh ? 'text-[#8C2318]' : 'text-[#2A1F1A]'
                          }`}
                        >
                          {p.name}
                          {p.isThan && !p.isMenh ? ' · THÂN' : p.isThan && p.isMenh ? ' (THÂN)' : ''}
                        </span>
                        <span className="text-[10px] font-bold text-[#A86F1B]">{p.daiVan}</span>
                      </div>

                      {/* Major Stars */}
                      <div className="space-y-0.5 mb-1.5">
                        {p.majorStars.length === 0 ? (
                          <p className="text-[11px] italic text-[#B3A28E]">(Vô Chính Diệu)</p>
                        ) : (
                          p.majorStars.map((st, idx) => (
                            <p key={idx} className="text-xs font-bold text-[#8C2318] leading-tight">
                              ★ {st.name}{' '}
                              <span className="text-[10px] font-normal text-[#8D7A67]">({st.nature})</span>
                            </p>
                          ))
                        )}
                      </div>

                      {/* Minor Stars */}
                      {p.minorStars.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {p.minorStars.map((ms, idx) => (
                            <span
                              key={idx}
                              className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                                ms.good
                                  ? 'bg-emerald-50 text-emerald-800'
                                  : 'bg-red-50 text-red-700'
                              }`}
                            >
                              {ms.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="pt-1.5 mt-1 border-t border-[#F6F0E6] flex items-center justify-between text-[10px] text-[#7E6B5A]">
                      <span>{p.trangSinh}</span>
                      <span>Đại vận {p.daiVan}–{p.daiVan + 9}</span>
                    </div>
                  </div>
                );
              })}

              {/* Center Thiên Bàn (2x2) */}
              <div
                style={{ gridRow: '2 / span 2', gridColumn: '2 / span 2' }}
                className="bg-gradient-to-b from-[#FFFBF3] to-[#FAF1E0] rounded-lg border-2 border-double border-[#C48B28] p-4 flex flex-col justify-center text-center space-y-2"
              >
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#8C2318] font-bold">
                  Chùa Chơn Giác · Thiên Bàn Tử Vi
                </p>
                <h5 className="font-serif-vn text-lg font-bold text-[#2A1F1A]">{chart.fullName}</h5>
                <div className="text-xs text-[#4A3B32] space-y-1">
                  <p>
                    <strong>Năm sinh:</strong> {chart.birthCanChi} ({chart.birthYear}) · {chart.amDuong}
                  </p>
                  <p>
                    <strong>Ngày/Tháng ÂL:</strong> {chart.lunarDay}/{chart.lunarMonth} · <strong>Giờ:</strong> {chart.hourLabel}
                  </p>
                  <p>
                    <strong>Bản Mệnh:</strong>{' '}
                    <span className="font-bold text-[#8C2318]">{chart.napAm.name}</span>
                  </p>
                  <p>
                    <strong>Cục:</strong> {chart.cuc.name} ({chart.cucRelation.status})
                  </p>
                  <p>
                    <strong>An Mệnh tại:</strong> {chart.menhPalaceName} · <strong>{chart.thanPalaceName}</strong>
                  </p>
                  <p>
                    <strong>Chính tinh Thủ Mệnh:</strong>{' '}
                    {chart.menhMajorStars.length > 0 ? chart.menhMajorStars.join(', ') : 'Vô Chính Diệu'}
                  </p>
                  <p className="pt-1 text-[11px] text-[#7B4F12] font-semibold">
                    Năm xem: {chart.targetYear} ({target.canChi}) — {chart.targetAge} tuổi ÂL
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5 Major Yearly Limits Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Cửu Diệu & Nghi thức */}
        <div className="bg-white rounded-2xl border border-[#E8DFD1] p-5 shadow-xs space-y-2.5 md:col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-bold text-sm text-[#2A1F1A] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#C48B28]" />
              Sao Chiếu Mệnh {target.year}
            </h4>
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${saoBadgeClass(saoHan.saoLevel)}`}>
              {saoHan.sao}
            </span>
          </div>
          <p className="text-xs font-semibold text-[#7A6856]">
            {saoHan.saoNature} · Tháng kỵ: <span className="text-[#8C2318]">{saoHan.thangKy}</span>
          </p>
          <p className="text-xs text-[#4A3B32] leading-relaxed">{saoHan.saoMeaning}</p>
          <div className="p-3 rounded-xl bg-[#FAF5EC] border border-[#EFE3CE] text-xs text-[#5B4535] leading-relaxed">
            <strong className="text-[#8C2318]">Nghi thức dâng sao: </strong>
            {saoHan.saoRitual}
          </div>
        </div>

        {/* Niên Hạn & Thái Tuế */}
        <div className="bg-white rounded-2xl border border-[#E8DFD1] p-5 shadow-xs space-y-3">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <h4 className="font-bold text-sm text-[#2A1F1A] flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-[#8C2318]" />
                Niên Hạn (Bát Hạn)
              </h4>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#F4EBE0] text-[#5C4534]">
                {saoHan.han}
              </span>
            </div>
            <p className="text-xs text-[#4A3B32] leading-relaxed">{saoHan.hanMeaning}</p>
          </div>

          <div className="pt-3 border-t border-[#F2EAE0]">
            <div className="flex items-center justify-between gap-2 mb-1">
              <h4 className="font-bold text-sm text-[#2A1F1A] flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-[#8C2318]" />
                Thái Tuế {target.year}
              </h4>
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${statusPill(thaiTue.level)}`}>
                {thaiTue.isPham ? 'Phạm Thái Tuế' : 'Hòa hợp'}
              </span>
            </div>
            <p className="text-xs font-semibold text-[#5C4938] mb-1">{thaiTue.status}</p>
            <ul className="text-xs text-[#4A3B32] space-y-1 leading-relaxed">
              {thaiTue.details.map((d, i) => (
                <li key={i}>• {d}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Tam Tai, Kim Lâu, Hoang Ốc */}
        <div className="bg-white rounded-2xl border border-[#E8DFD1] p-5 shadow-xs space-y-3">
          <h4 className="font-bold text-sm text-[#2A1F1A]">Tam Tai · Kim Lâu · Hoang Ốc</h4>

          <div className="p-2.5 rounded-xl bg-[#FCF9F4] border border-[#EFE6D8] space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#2A1F1A]">Tam Tai</span>
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${statusPill(tamTai.level)}`}>
                {tamTai.isPham ? 'Phạm' : 'Không phạm'}
              </span>
            </div>
            <p className="text-[11px] font-medium text-[#5C4938]">{tamTai.status}</p>
            <p className="text-[11px] text-[#6E5B49]">{tamTai.desc}</p>
          </div>

          <div className="p-2.5 rounded-xl bg-[#FCF9F4] border border-[#EFE6D8] space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#2A1F1A]">Kim Lâu</span>
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${statusPill(kimLau.level)}`}>
                {kimLau.isPham ? kimLau.status : 'Không phạm'}
              </span>
            </div>
            <p className="text-[11px] text-[#6E5B49]">{kimLau.desc}</p>
          </div>

          <div className="p-2.5 rounded-xl bg-[#FCF9F4] border border-[#EFE6D8] space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#2A1F1A]">Hoang Ốc</span>
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${statusPill(hoangOc.level)}`}>
                {hoangOc.name}
              </span>
            </div>
            <p className="text-[11px] text-[#6E5B49]">{hoangOc.desc}</p>
          </div>
        </div>
      </div>

      {/* Bản Mệnh Phong Thủy & 4 Phương Diện Luận Giải */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Bản Mệnh & Phong Thủy */}
        <div className="bg-white rounded-2xl border border-[#E8DFD1] p-5 shadow-xs space-y-3">
          <h4 className="font-bold text-sm text-[#2A1F1A] flex items-center gap-1.5">
            <Compass className="w-4 h-4 text-[#C48B28]" />
            Bản Mệnh & Phong Thủy Bát Trạch
          </h4>
          <div className={`p-3 rounded-xl border text-xs ${elementColor(napAm.element)}`}>
            <p className="font-bold">{napAm.name} (Hành {napAm.element})</p>
            <p className="mt-1 opacity-90">{napAm.desc}</p>
          </div>
          <div className="text-xs space-y-1.5 text-[#4A3B32]">
            <p>
              <strong>Ngũ hành năm {target.year}:</strong> {elementCompare.note}
            </p>
            <p>
              <strong>Màu hợp mệnh:</strong> {colors.hop}
            </p>
            <p>
              <strong>Màu nên hạn chế:</strong> {colors.ky}
            </p>
            <p>
              <strong>Hướng tốt ({cungPhi.cung} · {cungPhi.nhom}):</strong> {cungPhi.huongTot}
            </p>
          </div>
        </div>

        {/* 4 Phương Diện Luận Giải */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-[#E8DFD1] p-5 shadow-xs space-y-4">
          <h4 className="font-bold text-sm text-[#2A1F1A]">Luận Giải Tổng Quan Năm {target.year} ({target.canChi})</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-[#FCF9F4] border border-[#EFE6D8]">
              <p className="text-xs font-bold text-[#8C2318] flex items-center gap-1.5 mb-1">
                <Briefcase className="w-3.5 h-3.5" />
                Công Danh · Sự Nghiệp
              </p>
              <p className="text-xs text-[#4A3B32] leading-relaxed">{aspects.congDanh}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-[#FCF9F4] border border-[#EFE6D8]">
              <p className="text-xs font-bold text-[#A86F1B] flex items-center gap-1.5 mb-1">
                <Coins className="w-3.5 h-3.5" />
                Tài Lộc · Tiền Bạc
              </p>
              <p className="text-xs text-[#4A3B32] leading-relaxed">{aspects.taiLoc}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-[#FCF9F4] border border-[#EFE6D8]">
              <p className="text-xs font-bold text-emerald-700 flex items-center gap-1.5 mb-1">
                <Heart className="w-3.5 h-3.5" />
                Gia Đạo · Tình Cảm
              </p>
              <p className="text-xs text-[#4A3B32] leading-relaxed">{aspects.giaDao}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-[#FCF9F4] border border-[#EFE6D8]">
              <p className="text-xs font-bold text-sky-700 flex items-center gap-1.5 mb-1">
                <Activity className="w-3.5 h-3.5" />
                Sức Khỏe · Bình An
              </p>
              <p className="text-xs text-[#4A3B32] leading-relaxed">{aspects.sucKhoe}</p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-gradient-to-r from-[#FAF3E4] to-[#FDF9F1] border border-[#E5D3B3] text-xs text-[#4E3924] leading-relaxed flex items-start gap-2.5">
            <BookOpen className="w-4 h-4 text-[#8C2318] shrink-0 mt-0.5" />
            <div>
              <strong className="text-[#8C2318]">Lời khuyên tu tập & chuyển hóa theo tinh thần Phật giáo: </strong>
              {buddhistGuidance}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
