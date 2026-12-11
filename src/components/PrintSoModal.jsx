import React, { useState, useEffect } from 'react';
import { X, Printer } from 'lucide-react';
import { api } from '../api';

export default function PrintSoModal({ mode, year, yearCanChi, household, members, cauSieu, onClose }) {
  const isCauSieu = mode === 'cau_sieu';
  const [qrDataUrl, setQrDataUrl] = useState('');

  useEffect(() => {
    if (household?.id) {
      api
        .getHouseholdQr(household.id)
        .then((res) => setQrDataUrl(res.qrDataUrl || ''))
        .catch(() => {});
    }
  }, [household?.id]);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-[2px]">
      <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-[#E5D7C3] w-full max-w-4xl max-h-[94vh] sm:max-h-[92vh] flex flex-col overflow-hidden">
        {/* Controls (hidden during print) */}
        <div className="no-print px-4 sm:px-6 py-3 bg-[#FAF5EC] border-b border-[#E8DFD1] flex items-center justify-between gap-2">
          <h3 className="font-bold text-sm sm:text-base text-[#2A1F1A] truncate min-w-0">
            {isCauSieu ? 'In Sớ Cầu Siêu · Tiến Linh' : 'In Sớ Cúng Sao · Cầu An'}
          </h3>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => window.print()}
              className="px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl bg-[#8C2318] hover:bg-[#731B12] text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              In Sớ
            </button>
            <button
              onClick={onClose}
              className="p-1.5 sm:p-2 rounded-lg hover:bg-black/5 text-[#6D5B4B] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-6 bg-[#EDE6DA]">
          <div
            id="print-so-area"
            className="bg-white mx-auto max-w-[210mm] p-4 sm:p-10 shadow-md border-2 border-double border-[#8C2318] text-[#1F1510]"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 sm:gap-4 border-b border-[#C48B28] pb-4 mb-5">
              <div className="w-20 shrink-0 hidden sm:block" />
              <div className="text-center flex-1 min-w-0">
                <p className="text-[10px] sm:text-xs uppercase tracking-[0.2em] sm:tracking-[0.25em] text-[#7B1E14] font-semibold">
                  Giáo Hội Phật Giáo Việt Nam
                </p>
                <h1 className="font-serif-vn text-xl sm:text-2xl font-bold text-[#7B1E14] mt-1 tracking-wide">
                  CHÙA CHƠN GIÁC
                </h1>
                <h2 className="font-serif-vn text-sm sm:text-lg font-bold mt-1.5 uppercase">
                  {isCauSieu
                    ? `SỚ CẦU SIÊU · CHẨN TẾ HƯƠNG LINH NĂM ${year}`
                    : `SỚ CẦU AN · DÂNG SAO GIẢI HẠN ĐẦU NĂM ${year}`}
                </h2>
                {yearCanChi && (
                  <p className="text-xs sm:text-sm italic text-[#5B4535] mt-0.5">Tuế thứ {yearCanChi} niên</p>
                )}
              </div>
              {qrDataUrl && (
                <div className="w-14 sm:w-20 shrink-0 text-center">
                  <img src={qrDataUrl} alt="Mã QR tra cứu" className="w-14 h-14 sm:w-20 sm:h-20 border border-[#DFD1BC] rounded" />
                  <p className="text-[8px] sm:text-[9px] text-[#7E6B5A] mt-0.5">Quét QR</p>
                </div>
              )}
            </div>

            {/* Household Info */}
            <div className="mb-5 text-sm space-y-1.5">
              <p>
                <span className="font-semibold">Tín chủ / Gia chủ:</span>{' '}
                {household?.head_name || members?.[0]?.full_name || '...........................................'}
              </p>
              <p>
                <span className="font-semibold">Địa chỉ cư ngụ:</span>{' '}
                {household?.address || '................................................................'}
              </p>
              {household?.phone && (
                <p>
                  <span className="font-semibold">Điện thoại liên hệ:</span> {household.phone}
                </p>
              )}
              <p className="italic text-xs text-[#4A3B32] pt-1">
                {isCauSieu
                  ? 'Hiệp toàn gia quyến chí thành thiết lễ cầu siêu, hồi hướng công đức cho các Hương Linh được siêu sanh Tịnh Độ:'
                  : 'Hiệp toàn gia quyến chí thành đảnh lễ Tam Bảo, cầu nguyện Quốc Thới Dân An, gia đạo bình an, tiêu tai giải hạn cho các thành viên:'}
              </p>
            </div>

            {/* Table */}
            <div className="overflow-x-auto print:overflow-visible">
            {isCauSieu ? (
              <table className="w-full text-sm border-collapse border border-[#8C6D4F]">
                <thead>
                  <tr className="bg-[#FAF4E8]">
                    <th className="border border-[#8C6D4F] px-2.5 py-2 text-center w-10">STT</th>
                    <th className="border border-[#8C6D4F] px-3 py-2 text-left">Họ & Tên Hương Linh</th>
                    <th className="border border-[#8C6D4F] px-2.5 py-2 text-left">Pháp Danh</th>
                    <th className="border border-[#8C6D4F] px-2.5 py-2 text-center">Quan Hệ</th>
                    <th className="border border-[#8C6D4F] px-2.5 py-2 text-center">Ngày Mất ÂL</th>
                    <th className="border border-[#8C6D4F] px-2.5 py-2 text-center">Hưởng Thọ</th>
                  </tr>
                </thead>
                <tbody>
                  {(cauSieu || []).map((cs, i) => (
                    <tr key={cs.id || i}>
                      <td className="border border-[#8C6D4F] px-2.5 py-2 text-center">{i + 1}</td>
                      <td className="border border-[#8C6D4F] px-3 py-2 font-semibold">{cs.deceased_name}</td>
                      <td className="border border-[#8C6D4F] px-2.5 py-2">{cs.dharma_name || '—'}</td>
                      <td className="border border-[#8C6D4F] px-2.5 py-2 text-center">{cs.relation || '—'}</td>
                      <td className="border border-[#8C6D4F] px-2.5 py-2 text-center">
                        {cs.death_date_lunar || (cs.death_year ? `Năm ${cs.death_year}` : '—')}
                      </td>
                      <td className="border border-[#8C6D4F] px-2.5 py-2 text-center">
                        {cs.age_at_death ? `${cs.age_at_death} tuổi` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="w-full text-xs sm:text-sm border-collapse border border-[#8C6D4F]">
                <thead>
                  <tr className="bg-[#FAF4E8]">
                    <th className="border border-[#8C6D4F] px-2 py-2 text-center w-9">STT</th>
                    <th className="border border-[#8C6D4F] px-2.5 py-2 text-left">Họ & Tên</th>
                    <th className="border border-[#8C6D4F] px-2 py-2 text-center">Giới</th>
                    <th className="border border-[#8C6D4F] px-2 py-2 text-center">Tuổi</th>
                    <th className="border border-[#8C6D4F] px-2 py-2 text-left">Sanh Năm</th>
                    <th className="border border-[#8C6D4F] px-2 py-2 text-left">Sao</th>
                    <th className="border border-[#8C6D4F] px-2 py-2 text-left">Hạn</th>
                    <th className="border border-[#8C6D4F] px-2 py-2 text-left">Tháng Kỵ</th>
                  </tr>
                </thead>
                <tbody>
                  {(members || []).map((m, i) => (
                    <tr key={m.id || i}>
                      <td className="border border-[#8C6D4F] px-2 py-1.5 text-center">{i + 1}</td>
                      <td className="border border-[#8C6D4F] px-2.5 py-1.5 font-semibold">
                        {m.full_name}
                        {m.dharma_name ? ` (${m.dharma_name})` : ''}
                      </td>
                      <td className="border border-[#8C6D4F] px-2 py-1.5 text-center">{m.gender}</td>
                      <td className="border border-[#8C6D4F] px-2 py-1.5 text-center font-bold">{m.age}</td>
                      <td className="border border-[#8C6D4F] px-2 py-1.5">{m.can_chi}</td>
                      <td className="border border-[#8C6D4F] px-2 py-1.5 font-medium">{m.sao}</td>
                      <td className="border border-[#8C6D4F] px-2 py-1.5">{m.han}</td>
                      <td className="border border-[#8C6D4F] px-2 py-1.5">{m.thang_ky}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            </div>

            {/* Footer */}
            <div className="mt-8 flex justify-between items-end text-xs text-[#4A3B32]">
              <div>
                <p className="italic">Nam Mô Dược Sư Lưu Ly Quang Vương Phật</p>
                <p className="italic mt-0.5">Nam Mô A Di Đà Phật</p>
              </div>
              <div className="text-center">
                <p className="font-semibold">Chùa Chơn Giác</p>
                <p className="text-[11px] text-[#7E6B5A] mt-0.5">Văn phòng tiếp nhận Phật tử</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
