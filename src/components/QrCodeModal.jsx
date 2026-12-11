import React, { useState, useEffect } from 'react';
import { X, QrCode, Copy, ExternalLink, Download } from 'lucide-react';
import { api } from '../api';
import { useToast } from './ToastProvider';

export default function QrCodeModal({ householdId, onClose }) {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getHouseholdQr(householdId)
      .then((res) => setData(res))
      .catch((err) => {
        toast.error(err.message);
        onClose();
      })
      .finally(() => setLoading(false));
  }, [householdId, onClose, toast]);

  async function copyLink() {
    if (!data?.url) return;
    try {
      await navigator.clipboard.writeText(data.url);
      toast.success('Đã sao chép đường link tra cứu QR của gia đình!');
    } catch (_) {
      toast.error('Không thể tự sao chép link.');
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/55 backdrop-blur-[2px]">
      <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-[#E5D7C3] w-full max-w-md max-h-[94vh] overflow-y-auto">
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-[#FAF5EC] border-b border-[#E8DFD1] flex items-center justify-between gap-2">
          <h3 className="font-bold text-base text-[#2A1F1A] flex items-center gap-2">
            <QrCode className="w-4 h-4 text-[#8C2318]" />
            Mã QR Tra Cứu Phật Tử
          </h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-black/5 text-[#6D5B4B] shrink-0 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 text-center space-y-4">
          {loading || !data ? (
            <p className="text-sm text-[#857260] py-8">Đang tạo mã QR...</p>
          ) : (
            <>
              <div>
                <p className="font-bold text-sm text-[#2A1F1A]">{data.address}</p>
                {data.head_name && <p className="text-xs text-[#7E6B5A] mt-0.5">Gia chủ: {data.head_name}</p>}
              </div>

              <div className="inline-block p-3 bg-white rounded-2xl border-2 border-[#E5D5BC] shadow-xs">
                <img src={data.qrDataUrl} alt="Mã QR Hộ Gia Đình" className="w-52 h-52 mx-auto" />
              </div>

              <p className="text-xs text-[#6E5B49]">
                Phật tử quét mã này để xem danh sách Sao Hạn, Tử Vi năm nay của gia đình và gửi yêu cầu cập nhật (không cần đăng nhập).
              </p>

              <div className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#EFE6D8] text-xs font-mono text-[#5C4938] break-all">
                {data.url}
              </div>

              <div className="flex flex-wrap justify-center gap-2">
                <button
                  onClick={copyLink}
                  className="px-3.5 py-2 rounded-xl bg-[#8C2318] hover:bg-[#731B12] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy Link
                </button>
                <a
                  href={data.qrDataUrl}
                  download={`qr-ho-${householdId}.png`}
                  className="px-3.5 py-2 rounded-xl border border-[#DDD0BC] hover:bg-[#FAF5EC] text-[#4A3B32] text-xs font-semibold flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  Tải ảnh QR
                </a>
                <a
                  href={data.url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 py-2 rounded-xl border border-[#DDD0BC] hover:bg-[#FAF5EC] text-[#4A3B32] text-xs font-semibold flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Mở thử
                </a>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
