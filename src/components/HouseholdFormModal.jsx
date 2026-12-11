import React, { useState, useEffect } from 'react';
import { X, AlertCircle, AlertTriangle, CheckCircle2, Users, MapPin, ArrowRight, Search } from 'lucide-react';
import { api } from '../api';
import { useToast } from './ToastProvider';

export default function HouseholdFormModal({ household, onClose, onSaved, onSelectExisting }) {
  const toast = useToast();
  const isEdit = Boolean(household);
  const [form, setForm] = useState({
    address: household?.address || '',
    head_name: household?.head_name || '',
    phone: household?.phone || '',
    notes: household?.notes || '',
    register_cung_sao: household ? Boolean(household.register_cung_sao) : true,
    register_cau_an: household ? Boolean(household.register_cau_an) : true,
    register_cau_sieu: household ? Boolean(household.register_cau_sieu) : false,
  });

  // Live duplicate check dropdown state
  const [matches, setMatches] = useState([]);
  const [hasExactMatch, setHasExactMatch] = useState(false);
  const [checkingDup, setCheckingDup] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(true);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [conflictInfo, setConflictInfo] = useState(null); // { existingId, existingAddress, canForce }

  useEffect(() => {
    const addr = form.address.trim();
    const head = form.head_name.trim();
    const phone = form.phone.trim();

    if (addr.length < 2 && head.length < 2 && phone.replace(/\D+/g, '').length < 4) {
      setMatches([]);
      setHasExactMatch(false);
      return;
    }

    let cancelled = false;
    setCheckingDup(true);
    const timer = setTimeout(async () => {
      try {
        const res = await api.checkHouseholdDuplicate({
          address: addr,
          head_name: head,
          phone,
          excludeId: household?.id,
        });
        if (!cancelled) {
          setMatches(res.matches || []);
          setHasExactMatch(Boolean(res.hasExactMatch));
          setDropdownOpen(true);
        }
      } catch (_) {
        if (!cancelled) {
          setMatches([]);
          setHasExactMatch(false);
        }
      } finally {
        if (!cancelled) setCheckingDup(false);
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [form.address, form.head_name, form.phone, household?.id]);

  async function submitHousehold(force = false) {
    setError('');
    setConflictInfo(null);
    setSaving(true);
    try {
      const payload = force ? { ...form, force: true } : form;
      const res = isEdit
        ? await api.updateHousehold(household.id, payload)
        : await api.createHousehold(payload);
      toast.success(isEdit ? 'Đã cập nhật thông tin hộ gia đình.' : `Đã thêm hộ gia đình "${res.household.address}".`);
      onSaved(res.household);
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
      if (err.status === 409 && err.data?.existingId) {
        setConflictInfo({
          existingId: err.data.existingId,
          existingAddress: err.data.existingAddress,
          canForce: Boolean(err.data.canForce),
        });
      }
    } finally {
      setSaving(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    submitHousehold(false);
  }

  function matchBadgeStyle(type) {
    if (type === 'exact') return 'bg-red-100 text-red-700 border-red-200';
    if (type === 'house_number' || type === 'phone') return 'bg-amber-100 text-amber-800 border-amber-200';
    return 'bg-[#F4EBE0] text-[#6B5035] border-[#E3D3BE]';
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50 backdrop-blur-[2px]">
      <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-[#E5D7C3] w-full max-w-xl max-h-[94vh] sm:max-h-[92vh] overflow-y-auto">
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-[#FAF5EC] border-b border-[#E8DFD1] flex items-start justify-between gap-3 sticky top-0 z-10">
          <div className="min-w-0">
            <h3 className="font-bold text-base sm:text-lg text-[#2A1F1A]">
              {isEdit ? 'Chỉnh sửa Hộ Gia Đình' : 'Thêm Hộ Gia Đình Mới'}
            </h3>
            {!isEdit && (
              <p className="text-xs text-[#7E6B5A] mt-0.5">
                Tự động sổ danh sách gia đình đã có khi gõ địa chỉ hoặc số nhà
              </p>
            )}
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-black/5 text-[#6D5B4B] shrink-0 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm space-y-2.5">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
              {conflictInfo && (
                <div className="flex flex-wrap items-center gap-2 pl-6">
                  {onSelectExisting && (
                    <button
                      type="button"
                      onClick={() => onSelectExisting(conflictInfo.existingId)}
                      className="px-3 py-1.5 rounded-lg bg-[#8C2318] hover:bg-[#731B12] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      Mở hộ gia đình đã có
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {conflictInfo.canForce && (
                    <button
                      type="button"
                      onClick={() => submitHousehold(true)}
                      className="px-3 py-1.5 rounded-lg border border-red-300 bg-white hover:bg-red-50 text-red-700 text-xs font-medium cursor-pointer"
                    >
                      Vẫn tạo hộ mới riêng biệt
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Address input + Live Duplicate Dropdown */}
          <div className="relative">
            <div className="flex items-center justify-between mb-1">
              <label className="block text-sm font-medium text-[#4A3B32]">
                Địa chỉ số nhà <span className="text-red-600">*</span>
              </label>
              {checkingDup && (
                <span className="text-[11px] text-[#8D7A67] flex items-center gap-1">
                  <Search className="w-3 h-3 animate-pulse" />
                  Đang kiểm tra trùng...
                </span>
              )}
              {!checkingDup && form.address.trim().length >= 3 && matches.length === 0 && (
                <span className="text-[11px] text-emerald-700 font-medium flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Chưa có hộ nào trùng địa chỉ này
                </span>
              )}
            </div>

            <input
              type="text"
              required
              value={form.address}
              onFocus={() => setDropdownOpen(true)}
              onChange={(e) => {
                setForm({ ...form, address: e.target.value });
                setConflictInfo(null);
              }}
              placeholder="Gõ số nhà, tên đường, ấp... (VD: 1006/13A Ấp 5 Phú Xuân)"
              className={`w-full px-3.5 py-2.5 rounded-xl border focus:outline-none focus:ring-2 transition ${
                hasExactMatch
                  ? 'border-red-400 bg-red-50/30 focus:ring-red-200 focus:border-red-500'
                  : matches.length > 0
                  ? 'border-amber-400 bg-amber-50/20 focus:ring-amber-200 focus:border-amber-500'
                  : 'border-[#DDD0BC] focus:ring-[#8C2318]/25 focus:border-[#8C2318]'
              }`}
            />

            {/* Dropdown Menu Sổ Xuống showing matching existing households */}
            {dropdownOpen && matches.length > 0 && (
              <div className="mt-1.5 rounded-xl border border-[#DFC9A6] bg-[#FFFDF9] shadow-lg overflow-hidden">
                <div
                  className={`px-3.5 py-2 border-b flex items-center justify-between text-xs font-semibold ${
                    hasExactMatch
                      ? 'bg-red-50 border-red-200 text-red-800'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    {hasExactMatch
                      ? `Đã có hộ gia đình trùng địa chỉ này! (${matches.length} kết quả)`
                      : `Tìm thấy ${matches.length} hộ có số nhà / địa chỉ tương tự đã có trong sổ:`}
                  </span>
                  <button
                    type="button"
                    onClick={() => setDropdownOpen(false)}
                    className="text-[11px] underline opacity-80 hover:opacity-100 cursor-pointer"
                  >
                    Thu gọn
                  </button>
                </div>

                <div className="max-h-56 overflow-y-auto divide-y divide-[#F2E9DB]">
                  {matches.map((m) => (
                    <div
                      key={m.id}
                      onClick={() => onSelectExisting && onSelectExisting(m.id)}
                      className={`px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-start justify-between gap-2 sm:gap-3 transition ${
                        onSelectExisting ? 'hover:bg-[#FAF2E3] cursor-pointer' : ''
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${matchBadgeStyle(
                              m.match_type
                            )}`}
                          >
                            {m.match_label}
                          </span>
                          <span className="text-xs font-bold text-[#2A1F1A] flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-[#A86F1B] shrink-0" />
                            {m.address}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#6E5B49] mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                          <span>
                            Gia chủ: <strong className="text-[#3B2E26]">{m.head_name || '—'}</strong>
                          </span>
                          {m.phone && <span>SĐT: {m.phone}</span>}
                          <span className="inline-flex items-center gap-1 text-[#8C2318] font-medium">
                            <Users className="w-3 h-3" />
                            {m.member_count} Phật tử
                          </span>
                        </div>
                        {m.sample_members?.length > 0 && (
                          <p className="text-[11px] text-[#8E7B68] mt-0.5 truncate">
                            Thành viên: {m.sample_members.join(', ')}
                            {m.member_count > m.sample_members.length ? '...' : ''}
                          </p>
                        )}
                      </div>
                      {onSelectExisting && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectExisting(m.id);
                          }}
                          className="shrink-0 px-2.5 py-1.5 rounded-lg bg-[#8C2318] hover:bg-[#731B12] text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer self-center"
                        >
                          Mở hộ này
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <div className="px-3.5 py-1.5 bg-[#FAF5EC] border-t border-[#EFE6D8] text-[11px] text-[#7E6B5A]">
                  Nếu gia đình đã có trong danh sách trên, bấm <strong>“Mở hộ này”</strong> để xem/thêm thành viên mà không cần tạo mới.
                </div>
              </div>
            )}

            {!dropdownOpen && matches.length > 0 && (
              <button
                type="button"
                onClick={() => setDropdownOpen(true)}
                className="mt-1.5 text-xs font-medium text-amber-800 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                Hiện lại {matches.length} hộ gia đình gần giống đã có
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#4A3B32] mb-1">Gia chủ / Người đại diện</label>
              <input
                type="text"
                value={form.head_name}
                onChange={(e) => setForm({ ...form, head_name: e.target.value })}
                placeholder="Họ tên tín chủ"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD0BC] focus:outline-none focus:ring-2 focus:ring-[#8C2318]/25 focus:border-[#8C2318]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#4A3B32] mb-1">Số điện thoại liên hệ</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="VD: 0909 123 456"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD0BC] focus:outline-none focus:ring-2 focus:ring-[#8C2318]/25 focus:border-[#8C2318]"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#4A3B32] mb-2">Đăng ký lễ</label>
            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2 text-sm text-[#3B2E26] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.register_cung_sao}
                  onChange={(e) => setForm({ ...form, register_cung_sao: e.target.checked })}
                  className="w-4 h-4 accent-[#8C2318]"
                />
                Cúng Sao Giải Hạn
              </label>
              <label className="flex items-center gap-2 text-sm text-[#3B2E26] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.register_cau_an}
                  onChange={(e) => setForm({ ...form, register_cau_an: e.target.checked })}
                  className="w-4 h-4 accent-[#8C2318]"
                />
                Cầu An
              </label>
              <label className="flex items-center gap-2 text-sm text-[#3B2E26] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.register_cau_sieu}
                  onChange={(e) => setForm({ ...form, register_cau_sieu: e.target.checked })}
                  className="w-4 h-4 accent-[#8C2318]"
                />
                Cầu Siêu
              </label>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#4A3B32] mb-1">Ghi chú</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Ghi chú thêm của nhà chùa (cúng dường, gửi sớ...)"
              className="w-full px-3.5 py-2 rounded-xl border border-[#DDD0BC] focus:outline-none focus:ring-2 focus:ring-[#8C2318]/25 focus:border-[#8C2318]"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[#DDD0BC] hover:bg-[#FAF5EC] text-sm font-medium text-[#5C4938] cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-[#8C2318] hover:bg-[#731B12] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
            >
              {saving ? 'Đang lưu...' : isEdit ? 'Lưu thay đổi' : 'Tạo hộ gia đình mới'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
