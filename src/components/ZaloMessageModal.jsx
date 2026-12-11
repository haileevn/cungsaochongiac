import React, { useState, useEffect, useMemo } from 'react';
import { X, Copy, Check, MessageSquareText } from 'lucide-react';
import { api } from '../api';
import { useToast } from './ToastProvider';

export default function ZaloMessageModal({ household, members, cauSieu, year, yearCanChi, onClose }) {
  const toast = useToast();
  const [template, setTemplate] = useState('sao_han'); // 'sao_han' | 'cung_can' | 'cau_sieu'
  const [qrUrl, setQrUrl] = useState('');
  const [customText, setCustomText] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (household?.id) {
      api
        .getHouseholdQr(household.id)
        .then((res) => setQrUrl(res.url || ''))
        .catch(() => {});
    }
  }, [household?.id]);

  const generated = useMemo(() => {
    const head = household?.head_name || members?.[0]?.full_name || 'Quý Phật tử';
    const addr = household?.address || '';

    if (template === 'cung_can') {
      const cungCanList = (members || []).filter(
        (m) => (m.sao || '').includes('Cúng Căn') || (m.thang_ky || '').includes('Cúng Căn')
      );
      const cauThoList = (members || []).filter((m) => m.age >= 70);
      const lines = [
        `Nam Mô A Di Đà Phật! 🙏`,
        `Chùa Chơn Giác kính thông báo đến gia đình Phật tử ${head}`,
        `Địa chỉ: ${addr}`,
        ``,
      ];
      if (cungCanList.length > 0) {
        lines.push(`🌸 LỄ CÚNG CĂN NĂM ${year} (${yearCanChi || ''}):`);
        cungCanList.forEach((m) => {
          lines.push(`• ${m.full_name} (${m.age} tuổi — ${m.can_chi}): ${m.thang_ky}`);
        });
        lines.push('');
      }
      if (cauThoList.length > 0) {
        lines.push(`🌼 LỄ CẦU THỌ / MỪNG THỌ NĂM ${year}:`);
        cauThoList.forEach((m) => {
          lines.push(`• Cụ ${m.full_name} (${m.age} tuổi — ${m.can_chi})`);
        });
        lines.push('');
      }
      if (cungCanList.length === 0 && cauThoList.length === 0) {
        lines.push(`Năm ${year} gia đình hiện chưa có thành viên đến tuổi Cúng Căn (3, 6, 9, 12 tuổi) hay Cầu Thọ (từ 70 tuổi).`);
      }
      lines.push(`Kính chúc toàn gia quyến thân tâm thường an lạc, vạn sự cát tường! 🙏`);
      if (qrUrl) lines.push(`🔗 Xem chi tiết gia đình: ${qrUrl}`);
      return lines.join('\n');
    }

    if (template === 'cau_sieu') {
      const lines = [
        `Nam Mô A Di Đà Phật! 🙏`,
        `Chùa Chơn Giác kính thông báo danh sách Cầu Siêu · Hương Linh của gia đình tín chủ ${head}`,
        `Địa chỉ: ${addr}`,
        ``,
      ];
      if (cauSieu && cauSieu.length > 0) {
        cauSieu.forEach((cs, i) => {
          lines.push(
            `${i + 1}. Hương linh ${cs.deceased_name}${cs.dharma_name ? ` (PD: ${cs.dharma_name})` : ''}${
              cs.death_date_lunar ? ` — Ngày mất: ${cs.death_date_lunar}` : ''
            } [${cs.ritual_occasion} ${cs.ritual_year}]`
          );
        });
      } else {
        lines.push('(Gia đình hiện chưa đăng ký Hương Linh Cầu Siêu trong sổ.)');
      }
      lines.push('');
      lines.push(`Nguyện cầu Tam Bảo gia hộ các Hương Linh siêu sanh Tịnh Độ, gia quyến bình an! 🙏`);
      if (qrUrl) lines.push(`🔗 Trang gia đình: ${qrUrl}`);
      return lines.join('\n');
    }

    // Default: Thông báo Sao Hạn & Cầu An đầu năm
    const badStars = (members || []).filter((m) => m.sao_level === 'bad');
    const lines = [
      `Nam Mô Dược Sư Lưu Ly Quang Vương Phật! 🙏`,
      `Chùa Chơn Giác kính gửi bảng Sao Hạn & Cầu An năm ${year} (${yearCanChi || ''}) đến gia đình Phật tử ${head}`,
      `📍 Địa chỉ: ${addr}`,
      ``,
      `📋 DANH SÁCH THÀNH VIÊN (${(members || []).length} vị):`,
    ];
    (members || []).forEach((m, i) => {
      const warn = m.sao_level === 'bad' ? ' ⚠️' : '';
      lines.push(
        `${i + 1}. ${m.full_name} (${m.gender}, ${m.age} tuổi - ${m.can_chi}): Sao ${m.sao}${warn} · Hạn ${m.han} · Kỵ: ${m.thang_ky}`
      );
    });
    if (badStars.length > 0) {
      lines.push('');
      lines.push(
        `🔔 Lưu ý: Gia đình có ${badStars.length} vị gặp Sao hạn nặng (${badStars
          .map((b) => `${b.full_name} - ${b.sao}`)
          .join(', ')}), hoan hỷ về chùa dự lễ dâng sao cầu an đầu năm.`
      );
    }
    lines.push('');
    if (qrUrl) lines.push(`🔗 Quét/mở link xem Tử Vi & cập nhật thông tin: ${qrUrl}`);
    lines.push(`Kính chúc gia đình năm mới ${year} thân tâm an lạc, vạn sự cát tường! 🪷`);
    return lines.join('\n');
  }, [template, household, members, cauSieu, year, yearCanChi, qrUrl]);

  useEffect(() => {
    setCustomText(generated);
  }, [generated]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(customText);
      setCopied(true);
      toast.success('Đã sao chép tin nhắn! Bạn có thể dán gửi Zalo / SMS ngay.');
      setTimeout(() => setCopied(false), 2500);
    } catch (_) {
      toast.error('Trình duyệt không cho phép tự sao chép, vui lòng bôi đen và nhấn Ctrl/Cmd+C.');
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/55 backdrop-blur-[2px]">
      <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-[#E5D7C3] w-full max-w-2xl max-h-[94vh] overflow-y-auto">
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-[#FAF5EC] border-b border-[#E8DFD1] flex items-center justify-between gap-2 sticky top-0 z-10">
          <h3 className="font-bold text-sm sm:text-base text-[#2A1F1A] flex items-center gap-2 truncate">
            <MessageSquareText className="w-4 h-4 text-[#8C2318] shrink-0" />
            Soạn Tin Nhắn Zalo / SMS
          </h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-black/5 text-[#6D5B4B] shrink-0 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setTemplate('sao_han')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                template === 'sao_han'
                  ? 'bg-[#8C2318] text-white'
                  : 'bg-[#FAF5EC] text-[#5C4938] border border-[#E5D7C3]'
              }`}
            >
              Thông báo Sao Hạn đầu năm
            </button>
            <button
              onClick={() => setTemplate('cung_can')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                template === 'cung_can'
                  ? 'bg-[#8C2318] text-white'
                  : 'bg-[#FAF5EC] text-[#5C4938] border border-[#E5D7C3]'
              }`}
            >
              Nhắc lễ Cúng Căn / Cầu Thọ
            </button>
            <button
              onClick={() => setTemplate('cau_sieu')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                template === 'cau_sieu'
                  ? 'bg-[#8C2318] text-white'
                  : 'bg-[#FAF5EC] text-[#5C4938] border border-[#E5D7C3]'
              }`}
            >
              Thông báo Cầu Siêu / Giỗ
            </button>
          </div>

          <textarea
            rows={13}
            value={customText}
            onChange={(e) => setCustomText(e.target.value)}
            className="w-full p-4 rounded-xl border border-[#DDD0BC] bg-[#FDFBF8] text-sm text-[#2A1F1A] font-sans leading-relaxed focus:outline-none focus:border-[#8C2318]"
          />

          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-[#857260]">Bạn có thể chỉnh sửa trực tiếp nội dung trước khi copy gửi Zalo.</p>
            <button
              onClick={handleCopy}
              className="px-5 py-2.5 rounded-xl bg-[#8C2318] hover:bg-[#731B12] text-white text-sm font-semibold flex items-center gap-2 cursor-pointer shrink-0"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Đã copy!' : 'Copy gửi Zalo'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
