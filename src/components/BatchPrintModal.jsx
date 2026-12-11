import React, { useState, useEffect } from 'react';
import { X, Printer } from 'lucide-react';
import { api } from '../api';
import { useToast } from './ToastProvider';

// Supports two modes:
// 1. mode='households' with householdIds: multi-page A4 Sớ (one household per page, with QR code!)
// 2. mode='by_sao' with sao/severity: consolidated Sớ Tổng Hợp theo Sao for reciting in the Main Hall
export default function BatchPrintModal({ mode = 'households', householdIds = [], sao = '', severity = '', year, onClose, onPrinted }) {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const res =
          mode === 'by_sao'
            ? await api.printBySao({ year, sao, severity, limit: 1000 })
            : await api.printBatchHouseholds(householdIds, year, true);
        if (!cancelled) {
          setData(res);
          if (mode === 'households') onPrinted?.();
        }
      } catch (err) {
        if (!cancelled) {
          toast.error(err.message);
          onClose();
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [mode, householdIds, sao, severity, year, onClose, onPrinted, toast]);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-5 bg-black/60 backdrop-blur-[2px]">
      <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-[#E5D7C3] w-full max-w-5xl max-h-[94vh] sm:max-h-[92vh] flex flex-col overflow-hidden">
        <div className="no-print px-4 sm:px-6 py-3 bg-[#FAF5EC] border-b border-[#E8DFD1] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-bold text-sm sm:text-base text-[#2A1F1A] truncate">
              {mode === 'by_sao'
                ? `In Sớ Tổng Hợp — ${sao || (severity === 'bad' ? 'Sao Hạn Nặng' : severity === 'cungcan' ? 'Cúng Căn' : 'Cầu Thọ')} (${year})`
                : `In Sớ Hàng Loạt (${data?.sheets?.length || householdIds.length} hộ · ${year})`}
            </h3>
            <p className="text-[11px] sm:text-xs text-[#7E6B5A] truncate">
              {mode === 'by_sao'
                ? `Tổng cộng ${data?.total || 0} Phật tử — bảng đọc sớ trên chánh điện`
                : 'Mỗi hộ tự tách 1 trang A4 kèm mã QR tra cứu'}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              disabled={loading}
              onClick={() => window.print()}
              className="px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl bg-[#8C2318] hover:bg-[#731B12] disabled:opacity-50 text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              In tất cả
            </button>
            <button onClick={onClose} className="p-1.5 sm:p-2 rounded-lg hover:bg-black/5 text-[#6D5B4B] cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 sm:p-5 bg-[#EAE2D5]">
          {loading || !data ? (
            <div className="py-16 text-center text-[#7A6856] text-sm">Đang chuẩn bị bản in sớ...</div>
          ) : mode === 'by_sao' ? (
            <div
              id="print-so-area"
              className="bg-white mx-auto max-w-[210mm] p-8 shadow-md border-2 border-double border-[#8C2318] text-[#1F1510]"
            >
              <div className="text-center border-b border-[#C48B28] pb-3 mb-4">
                <p className="text-xs uppercase tracking-[0.25em] text-[#7B1E14] font-semibold">
                  Giáo Hội Phật Giáo Việt Nam · Chùa Chơn Giác
                </p>
                <h1 className="font-serif-vn text-xl font-bold text-[#7B1E14] mt-1 uppercase">
                  DANH SÁCH ĐỌC SỚ DÂNG SAO GIẢI HẠN NĂM {data.year} ({data.yearCanChi})
                </h1>
                <p className="text-sm font-semibold text-[#4A3B32] mt-1">
                  Nhóm: {sao || (severity === 'bad' ? 'Sao Hạn Nặng (La Hầu · Kế Đô · Thái Bạch)' : severity === 'cungcan' ? 'Lễ Cúng Căn' : 'Lễ Cầu Thọ')} — Tổng số: {data.total} Phật tử
                </p>
              </div>

              <table className="w-full text-xs border-collapse border border-[#8C6D4F]">
                <thead>
                  <tr className="bg-[#FAF4E8]">
                    <th className="border border-[#8C6D4F] px-2 py-1.5 text-center w-9">STT</th>
                    <th className="border border-[#8C6D4F] px-2 py-1.5 text-left">Họ & Tên</th>
                    <th className="border border-[#8C6D4F] px-1.5 py-1.5 text-center">Giới</th>
                    <th className="border border-[#8C6D4F] px-1.5 py-1.5 text-center">Tuổi</th>
                    <th className="border border-[#8C6D4F] px-2 py-1.5 text-left">Sao</th>
                    <th className="border border-[#8C6D4F] px-2 py-1.5 text-left">Hạn</th>
                    <th className="border border-[#8C6D4F] px-2 py-1.5 text-left">Địa chỉ gia đình</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((m, i) => (
                    <tr key={m.id}>
                      <td className="border border-[#8C6D4F] px-2 py-1 text-center">{i + 1}</td>
                      <td className="border border-[#8C6D4F] px-2 py-1 font-semibold">{m.full_name}</td>
                      <td className="border border-[#8C6D4F] px-1.5 py-1 text-center">{m.gender}</td>
                      <td className="border border-[#8C6D4F] px-1.5 py-1 text-center font-bold">{m.age}</td>
                      <td className="border border-[#8C6D4F] px-2 py-1">{m.sao}</td>
                      <td className="border border-[#8C6D4F] px-2 py-1">{m.han}</td>
                      <td className="border border-[#8C6D4F] px-2 py-1">{m.address}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div id="print-so-area" className="space-y-6">
              {data.sheets.map((sheet) => (
                <div
                  key={sheet.household.id}
                  className="print-page-break bg-white mx-auto max-w-[210mm] p-8 shadow-md border-2 border-double border-[#8C2318] text-[#1F1510]"
                >
                  <div className="flex items-start justify-between gap-3 border-b border-[#C48B28] pb-3 mb-4">
                    <div className="w-20 shrink-0 hidden sm:block" />
                    <div className="text-center flex-1 min-w-0">
                      <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-[#7B1E14] font-semibold">
                        Giáo Hội Phật Giáo Việt Nam
                      </p>
                      <h1 className="font-serif-vn text-xl sm:text-2xl font-bold text-[#7B1E14] mt-0.5">CHÙA CHƠN GIÁC</h1>
                      <h2 className="font-serif-vn text-sm sm:text-base font-bold mt-1 uppercase">
                        SỚ CẦU AN · DÂNG SAO GIẢI HẠN NĂM {data.year}
                      </h2>
                      <p className="text-xs italic text-[#5B4535]">Tuế thứ {data.yearCanChi} niên</p>
                    </div>
                    {sheet.qrDataUrl && (
                      <div className="w-14 sm:w-20 shrink-0 text-center">
                        <img src={sheet.qrDataUrl} alt="QR" className="w-14 h-14 sm:w-20 sm:h-20 border border-[#DFD1BC] rounded" />
                        <p className="text-[8px] text-[#7E6B5A] mt-0.5">Quét QR</p>
                      </div>
                    )}
                  </div>

                  <div className="mb-4 text-xs sm:text-sm space-y-1">
                    <p>
                      <strong>Tín chủ / Gia chủ:</strong> {sheet.household.head_name || sheet.members[0]?.full_name || '—'}
                    </p>
                    <p>
                      <strong>Địa chỉ cư ngụ:</strong> {sheet.household.address}
                    </p>
                    {sheet.household.phone && (
                      <p>
                        <strong>Điện thoại:</strong> {sheet.household.phone}
                      </p>
                    )}
                  </div>

                  <table className="w-full text-xs border-collapse border border-[#8C6D4F]">
                    <thead>
                      <tr className="bg-[#FAF4E8]">
                        <th className="border border-[#8C6D4F] px-2 py-1.5 text-center w-8">STT</th>
                        <th className="border border-[#8C6D4F] px-2 py-1.5 text-left">Họ & Tên</th>
                        <th className="border border-[#8C6D4F] px-1.5 py-1.5 text-center">Giới</th>
                        <th className="border border-[#8C6D4F] px-1.5 py-1.5 text-center">Tuổi</th>
                        <th className="border border-[#8C6D4F] px-2 py-1.5 text-left">Sanh Năm</th>
                        <th className="border border-[#8C6D4F] px-2 py-1.5 text-left">Sao</th>
                        <th className="border border-[#8C6D4F] px-2 py-1.5 text-left">Hạn</th>
                        <th className="border border-[#8C6D4F] px-2 py-1.5 text-left">Tháng Kỵ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sheet.members.map((m, i) => (
                        <tr key={m.id}>
                          <td className="border border-[#8C6D4F] px-2 py-1 text-center">{i + 1}</td>
                          <td className="border border-[#8C6D4F] px-2 py-1 font-semibold">
                            {m.full_name}
                            {m.dharma_name ? ` (${m.dharma_name})` : ''}
                          </td>
                          <td className="border border-[#8C6D4F] px-1.5 py-1 text-center">{m.gender}</td>
                          <td className="border border-[#8C6D4F] px-1.5 py-1 text-center font-bold">{m.age}</td>
                          <td className="border border-[#8C6D4F] px-2 py-1">{m.can_chi}</td>
                          <td className="border border-[#8C6D4F] px-2 py-1 font-medium">{m.sao}</td>
                          <td className="border border-[#8C6D4F] px-2 py-1">{m.han}</td>
                          <td className="border border-[#8C6D4F] px-2 py-1">{m.thang_ky}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <div className="mt-6 flex justify-between items-end text-xs text-[#4A3B32]">
                    <p className="italic">Nam Mô Dược Sư Lưu Ly Quang Vương Phật</p>
                    <p className="font-semibold">Chùa Chơn Giác</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
