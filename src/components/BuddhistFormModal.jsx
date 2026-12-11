import React, { useState, useEffect } from 'react';
import { X, AlertCircle } from 'lucide-react';
import { api } from '../api';
import { useToast } from './ToastProvider';

export default function BuddhistFormModal({ buddhist, defaultHousehold, selectedYear, onClose, onSaved }) {
  const toast = useToast();
  const isEdit = Boolean(buddhist);
  const initialBirthYear = buddhist?.birth_year || selectedYear - 30 + 1;

  const [form, setForm] = useState({
    full_name: buddhist?.full_name || '',
    dharma_name: buddhist?.dharma_name || '',
    gender: buddhist?.gender || 'Nam',
    birth_year: String(initialBirthYear),
    age: String(selectedYear - initialBirthYear + 1),
    relation: buddhist?.relation || '',
    household_id: buddhist?.household_id || defaultHousehold?.id || '',
    address: buddhist?.address || defaultHousehold?.address || '',
    phone: buddhist?.household_phone || defaultHousehold?.phone || '',
    register_cung_sao: buddhist ? Boolean(buddhist.register_cung_sao) : true,
    register_cau_an: buddhist ? Boolean(buddhist.register_cau_an) : true,
    notes: buddhist?.notes || '',
  });
  const [householdSuggestions, setHouseholdSuggestions] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (defaultHousehold || isEdit) return;
    if (!form.address || form.address.trim().length < 2) {
      setHouseholdSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await api.checkHouseholdDuplicate({ address: form.address.trim() });
        setHouseholdSuggestions(res.matches || []);
      } catch (_) {}
    }, 220);
    return () => clearTimeout(timer);
  }, [form.address, defaultHousehold, isEdit, selectedYear]);

  function handleBirthYearChange(val) {
    const n = parseInt(val, 10);
    setForm((prev) => ({
      ...prev,
      birth_year: val,
      age: Number.isFinite(n) && n >= 1900 && n <= selectedYear ? String(selectedYear - n + 1) : prev.age,
    }));
  }

  function handleAgeChange(val) {
    const n = parseInt(val, 10);
    setForm((prev) => ({
      ...prev,
      age: val,
      birth_year: Number.isFinite(n) && n >= 1 && n <= 130 ? String(selectedYear - n + 1) : prev.birth_year,
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        full_name: form.full_name,
        dharma_name: form.dharma_name,
        gender: form.gender,
        birth_year: Number(form.birth_year),
        relation: form.relation,
        register_cung_sao: form.register_cung_sao,
        register_cau_an: form.register_cau_an,
        notes: form.notes,
        year: selectedYear,
      };
      if (form.household_id) {
        payload.household_id = Number(form.household_id);
      } else {
        payload.address = form.address;
        payload.phone = form.phone;
      }

      const res = isEdit
        ? await api.updateBuddhist(buddhist.id, payload)
        : await api.createBuddhist(payload);
      toast.success(isEdit ? `Đã cập nhật Phật tử "${res.buddhist.full_name}".` : `Đã thêm Phật tử "${res.buddhist.full_name}".`);
      onSaved(res.buddhist);
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50 backdrop-blur-[2px]">
      <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-[#E5D7C3] w-full max-w-xl max-h-[94vh] sm:max-h-[92vh] overflow-y-auto">
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-[#FAF5EC] border-b border-[#E8DFD1] flex items-center justify-between gap-2 sticky top-0 z-10">
          <h3 className="font-bold text-base sm:text-lg text-[#2A1F1A] truncate">
            {isEdit ? 'Cập nhật thông tin Phật Tử' : 'Thêm Phật Tử Mới'}
          </h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-black/5 text-[#6D5B4B] shrink-0 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Household Address */}
          {defaultHousehold ? (
            <div className="p-3 rounded-xl bg-[#FAF5EC] border border-[#E8DFD1] text-sm">
              <span className="text-[#7E6B5A]">Thuộc hộ gia đình: </span>
              <strong className="text-[#2A1F1A]">{defaultHousehold.address}</strong>
            </div>
          ) : !isEdit ? (
            <div className="relative">
              <label className="block text-sm font-medium text-[#4A3B32] mb-1">
                Địa chỉ hộ gia đình <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value, household_id: '' })}
                placeholder="Nhập địa chỉ mới hoặc gõ để chọn hộ đã có..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD0BC] focus:outline-none focus:ring-2 focus:ring-[#8C2318]/25 focus:border-[#8C2318]"
              />
              {form.household_id && (
                <p className="text-xs text-emerald-700 mt-1">Đã chọn hộ gia đình hiện có trong hệ thống.</p>
              )}
              {!form.household_id && householdSuggestions.length > 0 && (
                <div className="mt-1.5 bg-white border border-[#DFC9A6] rounded-xl shadow-lg max-h-48 overflow-y-auto divide-y divide-[#F3ECE0]">
                  <div className="px-3 py-1.5 bg-amber-50 text-[11px] font-semibold text-amber-900">
                    Gia đình đã có trong sổ — nhấn để chọn (không tạo trùng hộ):
                  </div>
                  {householdSuggestions.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => {
                        setForm({ ...form, household_id: h.id, address: h.address, phone: h.phone || '' });
                        setHouseholdSuggestions([]);
                      }}
                      className="w-full text-left px-3.5 py-2 text-xs hover:bg-[#FAF5EC] cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {h.match_label && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-semibold">
                            {h.match_label}
                          </span>
                        )}
                        <span className="font-semibold text-[#2A1F1A]">{h.address}</span>
                      </div>
                      <p className="text-[#857260] mt-0.5">
                        Gia chủ: {h.head_name || '—'} · {h.member_count} thành viên
                        {h.sample_members?.length ? ` (${h.sample_members.slice(0, 3).join(', ')})` : ''}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-[#FAF5EC] border border-[#E8DFD1] text-sm">
              <span className="text-[#7E6B5A]">Địa chỉ hộ: </span>
              <strong className="text-[#2A1F1A]">{form.address}</strong>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#4A3B32] mb-1">
                Họ & Tên Phật tử <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                placeholder="VD: Nguyễn Thanh Phương"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD0BC] focus:outline-none focus:ring-2 focus:ring-[#8C2318]/25 focus:border-[#8C2318]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#4A3B32] mb-1">Pháp danh (nếu có)</label>
              <input
                type="text"
                value={form.dharma_name}
                onChange={(e) => setForm({ ...form, dharma_name: e.target.value })}
                placeholder="VD: Diệu Tâm, Minh Quang..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD0BC] focus:outline-none focus:ring-2 focus:ring-[#8C2318]/25 focus:border-[#8C2318]"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            <div>
              <label className="block text-xs sm:text-sm font-medium text-[#4A3B32] mb-1">Giới tính</label>
              <select
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
                className="w-full px-2.5 sm:px-3 py-2.5 rounded-xl border border-[#DDD0BC] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#8C2318]/25 focus:border-[#8C2318]"
              >
                <option value="Nam">Nam</option>
                <option value="Nữ">Nữ</option>
              </select>
            </div>
            <div>
              <label className="block text-xs sm:text-sm font-medium text-[#4A3B32] mb-1 truncate">
                Tuổi ({selectedYear})
              </label>
              <input
                type="number"
                min={1}
                max={120}
                value={form.age}
                onChange={(e) => handleAgeChange(e.target.value)}
                className="w-full px-2.5 sm:px-3 py-2.5 rounded-xl border border-[#DDD0BC] text-sm focus:outline-none focus:ring-2 focus:ring-[#8C2318]/25 focus:border-[#8C2318]"
              />
            </div>
            <div>
              <label className="block text-xs sm:text-sm font-medium text-[#4A3B32] mb-1 truncate">
                Năm sinh <span className="text-red-600">*</span>
              </label>
              <input
                type="number"
                required
                min={1900}
                max={2040}
                value={form.birth_year}
                onChange={(e) => handleBirthYearChange(e.target.value)}
                className="w-full px-2.5 sm:px-3 py-2.5 rounded-xl border border-[#DDD0BC] text-sm focus:outline-none focus:ring-2 focus:ring-[#8C2318]/25 focus:border-[#8C2318]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#4A3B32] mb-1">Quan hệ với gia chủ</label>
              <input
                type="text"
                value={form.relation}
                onChange={(e) => setForm({ ...form, relation: e.target.value })}
                placeholder="Gia chủ / Vợ / Chồng / Con / Cháu..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD0BC] focus:outline-none focus:ring-2 focus:ring-[#8C2318]/25 focus:border-[#8C2318]"
              />
            </div>
            <div className="flex flex-col justify-center">
              <label className="block text-sm font-medium text-[#4A3B32] mb-2">Đăng ký lễ</label>
              <div className="flex items-center gap-5">
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.register_cung_sao}
                    onChange={(e) => setForm({ ...form, register_cung_sao: e.target.checked })}
                    className="w-4 h-4 accent-[#8C2318]"
                  />
                  Cúng Sao
                </label>
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.register_cau_an}
                    onChange={(e) => setForm({ ...form, register_cau_an: e.target.checked })}
                    className="w-4 h-4 accent-[#8C2318]"
                  />
                  Cầu An
                </label>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#4A3B32] mb-1">Ghi chú</label>
            <input
              type="text"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Ghi chú riêng cho Phật tử..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD0BC] focus:outline-none focus:ring-2 focus:ring-[#8C2318]/25 focus:border-[#8C2318]"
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
              {saving ? 'Đang lưu...' : isEdit ? 'Lưu thay đổi' : 'Thêm Phật tử'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
