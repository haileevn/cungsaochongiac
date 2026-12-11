import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  Plus,
  Pencil,
  Trash2,
  Printer,
  Phone,
  MapPin,
  Users,
  Flame,
  UserCheck,
  Compass,
  QrCode,
  MessageSquareText,
  Coins,
} from 'lucide-react';
import { api, saoBadgeClass } from '../api';
import HouseholdFormModal from './HouseholdFormModal';
import BuddhistFormModal from './BuddhistFormModal';
import CauSieuFormModal from './CauSieuFormModal';
import PrintSoModal from './PrintSoModal';
import TuViModal from './TuViModal';
import QrCodeModal from './QrCodeModal';
import ZaloMessageModal from './ZaloMessageModal';
import { DonationFormModal } from './DonationsView';
import { useToast } from './ToastProvider';

export default function HouseholdDetailModal({ householdId, selectedYear, onClose, onChanged }) {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [subTab, setSubTab] = useState('members');
  const [editHousehold, setEditHousehold] = useState(false);
  const [buddhistModal, setBuddhistModal] = useState(null); // null | { mode: 'add' } | { mode: 'edit', item }
  const [cauSieuModal, setCauSieuModal] = useState(null); // null | { mode: 'add' } | { mode: 'edit', item }
  const [printMode, setPrintMode] = useState(null); // null | 'cau_an' | 'cau_sieu'
  const [tuViTarget, setTuViTarget] = useState(null);
  const [showQr, setShowQr] = useState(false);
  const [showZalo, setShowZalo] = useState(false);
  const [showDonation, setShowDonation] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getHousehold(householdId, selectedYear);
      setData(res);
    } catch (err) {
      toast.error(err.message);
      onClose();
    } finally {
      setLoading(false);
    }
  }, [householdId, selectedYear, onClose, toast]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleDeleteBuddhist(b) {
    if (!window.confirm(`Xóa Phật tử "${b.full_name}" khỏi hộ gia đình này?`)) return;
    try {
      await api.deleteBuddhist(b.id);
      toast.success(`Đã xóa Phật tử "${b.full_name}".`);
      await load();
      onChanged?.();
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function handleDeleteCauSieu(cs) {
    if (!window.confirm(`Xóa hồ sơ Cầu Siêu của Hương Linh "${cs.deceased_name}"?`)) return;
    try {
      await api.deleteCauSieu(cs.id);
      toast.success(`Đã xóa hồ sơ Cầu Siêu "${cs.deceased_name}".`);
      await load();
      onChanged?.();
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function toggleYearStatus(field) {
    if (!data) return;
    const cur = data.yearStatus || {};
    const nextVal = !cur[field];
    try {
      const res = await api.updateHouseholdYearStatus(householdId, {
        year: selectedYear,
        [field]: nextVal,
      });
      setData((prev) => ({ ...prev, yearStatus: res.status }));
      toast.success('Đã cập nhật trạng thái cúng lễ của hộ.');
      onChanged?.();
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function handleDeleteHousehold() {
    if (
      !window.confirm(
        `Bạn có chắc muốn XÓA HỘ GIA ĐÌNH "${data.household.address}" cùng toàn bộ ${data.members.length} thành viên? Thao tác này không thể hoàn tác.`
      )
    ) {
      return;
    }
    try {
      await api.deleteHousehold(householdId);
      toast.success(`Đã xóa hộ gia đình "${data.household.address}".`);
      onChanged?.();
      onClose();
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center p-0 sm:p-5 bg-black/50 backdrop-blur-[2px]">
      <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-[#E5D7C3] w-full max-w-5xl max-h-[94vh] sm:max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header — stacked cleanly on mobile so address NEVER gets squished */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-gradient-to-r from-[#FAF4E8] to-[#FDFBF7] border-b border-[#E8DFD1] space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-[#8C2318] uppercase tracking-wider">
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  Hồ Sơ Hộ Gia Đình · Năm {selectedYear} {data?.yearCanChi ? `(${data.yearCanChi})` : ''}
                </span>
              </div>
              <h3 className="font-serif-vn text-lg sm:text-xl font-bold text-[#2A1F1A] mt-1 break-words leading-snug">
                {loading ? 'Đang tải...' : data.household.address}
              </h3>
              {!loading && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6E5B49] mt-1.5">
                  {data.household.head_name && (
                    <span className="flex items-center gap-1">
                      <UserCheck className="w-3.5 h-3.5 text-[#A86F1B] shrink-0" />
                      Gia chủ: <strong>{data.household.head_name}</strong>
                    </span>
                  )}
                  {data.household.phone && (
                    <span className="flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-[#A86F1B] shrink-0" />
                      {data.household.phone}
                    </span>
                  )}
                  {data.household.source_files && (
                    <span className="px-2 py-0.5 rounded bg-[#EFE6D7] text-[#6B543E] text-[11px]">
                      Nguồn: {data.household.source_files}
                    </span>
                  )}
                </div>
              )}
            </div>
            <button
              onClick={onClose}
              className="p-2 -mr-1 rounded-lg hover:bg-black/5 text-[#6D5B4B] cursor-pointer shrink-0"
              aria-label="Đóng"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Action Toolbar — full-width wrap on mobile, crisp inline row on desktop */}
          {!loading && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <button
                onClick={() => setPrintMode('cau_an')}
                className="px-3 py-1.5 rounded-lg bg-[#8C2318] hover:bg-[#731B12] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                In Sớ
              </button>
              <button
                onClick={() => setShowZalo(true)}
                className="px-2.5 py-1.5 rounded-lg border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                title="Soạn mẫu tin nhắn gửi Zalo"
              >
                <MessageSquareText className="w-3.5 h-3.5" />
                Zalo
              </button>
              <button
                onClick={() => setShowQr(true)}
                className="px-2.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                title="Xem & tải Mã QR gia đình"
              >
                <QrCode className="w-3.5 h-3.5" />
                QR
              </button>
              <button
                onClick={() => setShowDonation(true)}
                className="px-2.5 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                title="Ghi nhận công đức / lập phiếu thu"
              >
                <Coins className="w-3.5 h-3.5" />
                Công Đức
              </button>
              <div className="flex items-center gap-1.5 ml-auto">
                <button
                  onClick={() => setEditHousehold(true)}
                  className="p-1.5 sm:p-2 rounded-lg border border-[#DFD1BC] bg-white hover:bg-[#FAF5EC] text-[#5C4938] cursor-pointer"
                  title="Sửa thông tin hộ"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  onClick={handleDeleteHousehold}
                  className="p-1.5 sm:p-2 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-red-600 cursor-pointer"
                  title="Xóa hộ gia đình"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Yearly Ceremony Status Quick-Toggle Bar */}
        {!loading && data && (
          <div className="px-4 sm:px-6 py-2 bg-[#FFFDF9] border-b border-[#EFE6D8] flex flex-wrap items-center gap-1.5 sm:gap-2 text-xs">
            <span className="font-semibold text-[#6E5B49] w-full sm:w-auto">Trạng thái năm {selectedYear}:</span>
            {[
              { key: 'registered', label: 'Đã đăng ký' },
              { key: 'paid', label: 'Đã công đức' },
              { key: 'so_printed', label: 'Đã in sớ' },
              { key: 'so_delivered', label: 'Đã trao sớ' },
            ].map((st) => {
              const active = Boolean(data.yearStatus?.[st.key]);
              return (
                <button
                  key={st.key}
                  type="button"
                  onClick={() => toggleYearStatus(st.key)}
                  className={`px-2.5 py-1 rounded-full font-semibold border transition cursor-pointer ${
                    active
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                      : 'bg-white text-[#8D7A67] border-[#E2D5C1] hover:bg-[#FAF5EC]'
                  }`}
                >
                  {active ? '✓ ' : '+ '}
                  {st.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Sub-tabs */}
        {!loading && (
          <div className="px-4 sm:px-6 pt-2.5 border-b border-[#EFE6D8] flex flex-wrap items-center justify-between gap-2 bg-[#FCF9F4]">
            <div className="flex gap-1 overflow-x-auto max-w-full">
              <button
                onClick={() => setSubTab('members')}
                className={`px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold border-b-2 flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer ${
                  subTab === 'members'
                    ? 'border-[#8C2318] text-[#8C2318]'
                    : 'border-transparent text-[#786554] hover:text-[#2A1F1A]'
                }`}
              >
                <Users className="w-4 h-4 shrink-0" />
                Phật Tử ({data.members.length})
              </button>
              <button
                onClick={() => setSubTab('cau_sieu')}
                className={`px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold border-b-2 flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer ${
                  subTab === 'cau_sieu'
                    ? 'border-[#8C2318] text-[#8C2318]'
                    : 'border-transparent text-[#786554] hover:text-[#2A1F1A]'
                }`}
              >
                <Flame className="w-4 h-4 shrink-0" />
                Cầu Siêu ({data.cauSieu.length})
              </button>
            </div>

            <div className="pb-2 flex items-center gap-2">
              {subTab === 'members' ? (
                <button
                  onClick={() => setBuddhistModal({ mode: 'add' })}
                  className="px-3 py-1.5 rounded-lg bg-[#C48B28] hover:bg-[#AE781E] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Thêm thành viên
                </button>
              ) : (
                <>
                  {data.cauSieu.length > 0 && (
                    <button
                      onClick={() => setPrintMode('cau_sieu')}
                      className="px-3 py-1.5 rounded-lg border border-[#D8C6AB] bg-white hover:bg-[#FAF4EA] text-[#5C4938] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      In Sớ Cầu Siêu
                    </button>
                  )}
                  <button
                    onClick={() => setCauSieuModal({ mode: 'add' })}
                    className="px-3 py-1.5 rounded-lg bg-[#8C2318] hover:bg-[#731B12] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Thêm Hương Linh
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-6">
          {loading ? (
            <div className="py-12 text-center text-[#857260]">Đang tải danh sách thành viên...</div>
          ) : subTab === 'members' ? (
            data.members.length === 0 ? (
              <div className="py-12 text-center text-[#857260]">
                Hộ gia đình chưa có Phật tử nào. Nhấn <strong>“Thêm thành viên”</strong> để thêm mới.
              </div>
            ) : (
              <>
                {/* Mobile Card View for Household Members */}
                <div className="md:hidden space-y-2.5">
                  {data.members.map((m, idx) => (
                    <div
                      key={m.id}
                      className="p-3.5 rounded-xl border border-[#EFE6D8] bg-[#FFFDF9] space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-bold text-sm text-[#2A1F1A] break-words">
                            <span className="text-[#9E8B78] font-normal mr-1">{idx + 1}.</span>
                            {m.full_name}
                          </p>
                          <p className="text-xs text-[#7E6B5A] mt-0.5">
                            {m.gender} · SN {m.birth_year} · <strong className="text-[#2A1F1A]">{m.age} tuổi</strong> ({m.can_chi})
                          </p>
                          {(m.dharma_name || m.relation) && (
                            <p className="text-[11px] text-[#857260] mt-0.5">
                              {[m.dharma_name && `PD: ${m.dharma_name}`, m.relation].filter(Boolean).join(' · ')}
                            </p>
                          )}
                        </div>
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold border shrink-0 ${saoBadgeClass(
                            m.sao_level
                          )}`}
                        >
                          {m.sao}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs bg-[#FAF6EE] rounded-lg px-2.5 py-2">
                        <div>
                          <span className="text-[#8E7B68]">Hạn: </span>
                          <strong className="text-[#3B2E26]">{m.han}</strong>
                        </div>
                        <div>
                          <span className="text-[#8E7B68]">Tháng kỵ: </span>
                          <strong className="text-[#3B2E26]">{m.thang_ky}</strong>
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-1.5 pt-1">
                        <button
                          onClick={() => setTuViTarget(m)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#FAF2E3] text-[#A86F1B] text-xs font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <Compass className="w-3.5 h-3.5" />
                          Tử Vi
                        </button>
                        <button
                          onClick={() => setBuddhistModal({ mode: 'edit', item: m })}
                          className="px-2.5 py-1.5 rounded-lg border border-[#E2D5C1] bg-white text-[#5C4938] text-xs font-medium flex items-center gap-1 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Sửa
                        </button>
                        <button
                          onClick={() => handleDeleteBuddhist(m)}
                          className="p-1.5 rounded-lg border border-red-200 bg-red-50/50 text-red-600 cursor-pointer"
                          title="Xóa"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Table View for Household Members */}
                <div className="hidden md:block overflow-x-auto border border-[#EFE6D8] rounded-xl">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#FAF5EC] text-[#5E4B3B] text-xs uppercase">
                    <tr>
                      <th className="px-3 py-2.5">#</th>
                      <th className="px-3 py-2.5">Họ & Tên</th>
                      <th className="px-3 py-2.5 text-center">Giới</th>
                      <th className="px-3 py-2.5 text-center">Năm sinh</th>
                      <th className="px-3 py-2.5 text-center">Tuổi ({selectedYear})</th>
                      <th className="px-3 py-2.5">Sanh Năm</th>
                      <th className="px-3 py-2.5">Sao</th>
                      <th className="px-3 py-2.5">Hạn</th>
                      <th className="px-3 py-2.5">Tháng Kỵ</th>
                      <th className="px-3 py-2.5 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2EAE0]">
                    {data.members.map((m, idx) => (
                      <tr key={m.id} className="hover:bg-[#FCF9F4]">
                        <td className="px-3 py-2.5 text-[#8E7B68]">{idx + 1}</td>
                        <td className="px-3 py-2.5">
                          <div className="font-semibold text-[#2A1F1A]">{m.full_name}</div>
                          {(m.dharma_name || m.relation) && (
                            <div className="text-xs text-[#857260]">
                              {[m.dharma_name && `PD: ${m.dharma_name}`, m.relation].filter(Boolean).join(' · ')}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-center text-xs">{m.gender}</td>
                        <td className="px-3 py-2.5 text-center text-xs text-[#6B5847]">{m.birth_year}</td>
                        <td className="px-3 py-2.5 text-center font-bold text-[#2A1F1A]">{m.age}</td>
                        <td className="px-3 py-2.5 text-xs text-[#5B493A]">{m.can_chi}</td>
                        <td className="px-3 py-2.5">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold border ${saoBadgeClass(
                              m.sao_level
                            )}`}
                          >
                            {m.sao}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-xs text-[#4A3B32]">{m.han}</td>
                        <td className="px-3 py-2.5 text-xs text-[#6E5B49]">{m.thang_ky}</td>
                        <td className="px-3 py-2.5 text-right whitespace-nowrap">
                          <button
                            onClick={() => setTuViTarget(m)}
                            className="p-1.5 rounded-lg hover:bg-[#FAF2E3] text-[#A86F1B] cursor-pointer"
                            title="Xem Tử Vi & Lá Số 12 Cung"
                          >
                            <Compass className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setBuddhistModal({ mode: 'edit', item: m })}
                            className="p-1.5 rounded-lg hover:bg-[#F4ECE0] text-[#5C4938] cursor-pointer ml-1"
                            title="Sửa"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteBuddhist(m)}
                            className="p-1.5 rounded-lg hover:bg-red-50 text-red-600 cursor-pointer ml-1"
                            title="Xóa"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              </>
            )
          ) : data.cauSieu.length === 0 ? (
            <div className="py-12 text-center text-[#857260]">
              Hộ gia đình này chưa đăng ký Hương Linh Cầu Siêu. Nhấn <strong>“Thêm Hương Linh”</strong> để ghi sổ Cầu Siêu.
            </div>
          ) : (
            <>
              {/* Mobile Card View for Household Cầu Siêu */}
              <div className="md:hidden space-y-2.5">
                {data.cauSieu.map((cs, idx) => (
                  <div key={cs.id} className="p-3.5 rounded-xl border border-[#EFE6D8] bg-[#FFFDF9] space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-[#2A1F1A]">
                          <span className="text-[#9E8B78] font-normal mr-1">{idx + 1}.</span>
                          {cs.deceased_name}
                        </p>
                        {cs.dharma_name && <p className="text-xs text-[#857260]">Pháp danh: {cs.dharma_name}</p>}
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 text-[11px] font-medium shrink-0">
                        {cs.ritual_occasion} ({cs.ritual_year})
                      </span>
                    </div>
                    <div className="text-xs text-[#5C4938] flex flex-wrap gap-x-3 gap-y-1">
                      {cs.relation && <span>Quan hệ: <strong>{cs.relation}</strong></span>}
                      <span>Sinh–Mất: {cs.birth_year || '?'} – {cs.death_year || '?'}</span>
                      {cs.death_date_lunar && <span>Ngày mất: <strong>{cs.death_date_lunar}</strong></span>}
                      {cs.age_at_death && <span>Hưởng thọ: <strong>{cs.age_at_death} tuổi</strong></span>}
                    </div>
                    <div className="flex justify-end gap-1.5 pt-1">
                      <button
                        onClick={() => setCauSieuModal({ mode: 'edit', item: cs })}
                        className="px-2.5 py-1.5 rounded-lg border border-[#E2D5C1] bg-white text-[#5C4938] text-xs font-medium flex items-center gap-1 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Sửa
                      </button>
                      <button
                        onClick={() => handleDeleteCauSieu(cs)}
                        className="p-1.5 rounded-lg border border-red-200 bg-red-50/50 text-red-600 cursor-pointer"
                        title="Xóa"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table View for Household Cầu Siêu */}
              <div className="hidden md:block overflow-x-auto border border-[#EFE6D8] rounded-xl">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#FAF5EC] text-[#5E4B3B] text-xs uppercase">
                  <tr>
                    <th className="px-3 py-2.5">#</th>
                    <th className="px-3 py-2.5">Hương Linh</th>
                    <th className="px-3 py-2.5">Quan hệ</th>
                    <th className="px-3 py-2.5">Sinh – Mất</th>
                    <th className="px-3 py-2.5">Ngày mất ÂL</th>
                    <th className="px-3 py-2.5">Hưởng thọ</th>
                    <th className="px-3 py-2.5">Dịp lễ</th>
                    <th className="px-3 py-2.5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2EAE0]">
                  {data.cauSieu.map((cs, idx) => (
                    <tr key={cs.id} className="hover:bg-[#FCF9F4]">
                      <td className="px-3 py-2.5 text-[#8E7B68]">{idx + 1}</td>
                      <td className="px-3 py-2.5">
                        <div className="font-semibold text-[#2A1F1A]">{cs.deceased_name}</div>
                        {cs.dharma_name && <div className="text-xs text-[#857260]">Pháp danh: {cs.dharma_name}</div>}
                      </td>
                      <td className="px-3 py-2.5 text-xs">{cs.relation || '—'}</td>
                      <td className="px-3 py-2.5 text-xs">
                        {cs.birth_year || '?'} – {cs.death_year || '?'}
                      </td>
                      <td className="px-3 py-2.5 text-xs">{cs.death_date_lunar || '—'}</td>
                      <td className="px-3 py-2.5 text-xs font-semibold">{cs.age_at_death ? `${cs.age_at_death} tuổi` : '—'}</td>
                      <td className="px-3 py-2.5 text-xs">
                        <span className="px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 font-medium">
                          {cs.ritual_occasion} ({cs.ritual_year})
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right whitespace-nowrap">
                        <button
                          onClick={() => setCauSieuModal({ mode: 'edit', item: cs })}
                          className="p-1.5 rounded-lg hover:bg-[#F4ECE0] text-[#5C4938] cursor-pointer"
                          title="Sửa"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteCauSieu(cs)}
                          className="p-1.5 rounded-lg hover:bg-red-50 text-red-600 cursor-pointer ml-1"
                          title="Xóa"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}

          {!loading && data.household.notes && (
            <div className="mt-4 p-3.5 rounded-xl bg-[#FAF7F2] border border-[#EFE6D8] text-xs text-[#6B5847]">
              <strong>Ghi chú hộ:</strong> {data.household.notes}
            </div>
          )}
        </div>
      </div>

      {/* Nested Modals */}
      {editHousehold && data && (
        <HouseholdFormModal
          household={data.household}
          onClose={() => setEditHousehold(false)}
          onSaved={() => {
            setEditHousehold(false);
            load();
            onChanged?.();
          }}
        />
      )}

      {buddhistModal && data && (
        <BuddhistFormModal
          buddhist={buddhistModal.mode === 'edit' ? buddhistModal.item : null}
          defaultHousehold={data.household}
          selectedYear={selectedYear}
          onClose={() => setBuddhistModal(null)}
          onSaved={() => {
            setBuddhistModal(null);
            load();
            onChanged?.();
          }}
        />
      )}

      {cauSieuModal && data && (
        <CauSieuFormModal
          record={cauSieuModal.mode === 'edit' ? cauSieuModal.item : null}
          defaultHousehold={data.household}
          selectedYear={selectedYear}
          onClose={() => setCauSieuModal(null)}
          onSaved={() => {
            setCauSieuModal(null);
            load();
            onChanged?.();
          }}
        />
      )}

      {printMode && data && (
        <PrintSoModal
          mode={printMode}
          year={selectedYear}
          yearCanChi={data.yearCanChi}
          household={data.household}
          members={data.members}
          cauSieu={data.cauSieu}
          onClose={() => setPrintMode(null)}
        />
      )}

      {tuViTarget && (
        <TuViModal
          buddhist={tuViTarget}
          selectedYear={selectedYear}
          onClose={() => setTuViTarget(null)}
        />
      )}

      {showQr && <QrCodeModal householdId={householdId} onClose={() => setShowQr(false)} />}

      {showZalo && data && (
        <ZaloMessageModal
          household={data.household}
          members={data.members}
          cauSieu={data.cauSieu}
          year={selectedYear}
          yearCanChi={data.yearCanChi}
          onClose={() => setShowZalo(false)}
        />
      )}

      {showDonation && data && (
        <DonationFormModal
          defaultHousehold={data.household}
          selectedYear={selectedYear}
          onClose={() => setShowDonation(false)}
          onSaved={() => {
            setShowDonation(false);
            load();
            onChanged?.();
          }}
        />
      )}
    </div>
  );
}
