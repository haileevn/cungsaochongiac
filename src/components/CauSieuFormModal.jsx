import React, { useState, useEffect } from 'react';
import { X, AlertCircle } from 'lucide-react';
import { api } from '../api';
import { useToast } from './ToastProvider';

const OCCASIONS = ['Đầu năm', 'Vu Lan (Rằm tháng 7)', 'Rằm / Mùng Một', 'Tuần thất / Chung thất', 'Lễ Giỗ', 'Cửu Huyền Thất Tổ', 'Khác'];

export default function CauSieuFormModal({ record, defaultHousehold, selectedYear, onClose, onSaved }) {
  const toast = useToast();
  const isEdit = Boolean(record);
  const [form, setForm] = useState({
    deceased_name: record?.deceased_name || '',
    dharma_name: record?.dharma_name || '',
    gender: record?.gender || 'Nam',
    birth_year: record?.birth_year ? String(record.birth_year) : '',
    death_year: record?.death_year ? String(record.death_year) : '',
    death_date_lunar: record?.death_date_lunar || '',
    age_at_death: record?.age_at_death ? String(record.age_at_death) : '',
    relation: record?.relation || '',
    petitioner_name: record?.petitioner_name || defaultHousehold?.head_name || '',
    household_id: record?.household_id || defaultHousehold?.id || '',
    address: record?.address || defaultHousehold?.address || '',
    ritual_year: String(record?.ritual_year || selectedYear),
    ritual_occasion: record?.ritual_occasion || 'Đầu năm',
    notes: record?.notes || '',
  });
  const [suggestions, setSuggestions] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (defaultHousehold) return;
    if (!form.address || form.address.trim().length < 2 || form.household_id) {
      setSuggestions([]);
      return;
    }
    const t = setTimeout(async () => {
      try {
        const res = await api.listHouseholds({ q: form.address.trim(), limit: 5, year: selectedYear });
        setSuggestions(res.items || []);
      } catch (_) {}
    }, 250);
    return () => clearTimeout(t);
  }, [form.address, form.household_id, defaultHousehold, selectedYear]);

  function updateYearFields(field, val) {
    setForm((prev) => {
      const next = { ...prev, [field]: val };
      const by = parseInt(next.birth_year, 10);
      const dy = parseInt(next.death_year, 10);
      if (Number.isFinite(by) && Number.isFinite(dy) && dy >= by && !prev.age_at_death) {
        next.age_at_death = String(dy - by + 1);
      }
      return next;
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        ...form,
        household_id: form.household_id ? Number(form.household_id) : null,
        birth_year: form.birth_year ? Number(form.birth_year) : null,
        death_year: form.death_year ? Number(form.death_year) : null,
        age_at_death: form.age_at_death ? Number(form.age_at_death) : null,
        ritual_year: Number(form.ritual_year) || selectedYear,
      };
      const res = isEdit
        ? await api.updateCauSieu(record.id, payload)
        : await api.createCauSieu(payload);
      toast.success(isEdit ? 'Đã cập nhật hồ sơ Cầu Siêu.' : `Đã thêm hồ sơ Cầu Siêu "${res.record.deceased_name}".`);
      onSaved(res.record);
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50 backdrop-blur-[2px]">
      <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-[#E5D7C3] w-full max-w-2xl max-h-[94vh] sm:max-h-[92vh] overflow-y-auto">
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-[#FAF5EC] border-b border-[#E8DFD1] flex items-center justify-between gap-2 sticky top-0 z-10">
          <h3 className="font-bold text-base sm:text-lg text-[#2A1F1A] truncate">
            {isEdit ? 'Cập nhật hồ sơ Cầu Siêu' : 'Thêm Hồ Sơ Cầu Siêu · Hương Linh'}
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#4A3B32] mb-1">
                Họ & Tên Hương Linh <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                value={form.deceased_name}
                onChange={(e) => setForm({ ...form, deceased_name: e.target.value })}
                placeholder="VD: Nguyễn Văn A (hoặc Cửu Huyền Thất Tổ)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD0BC] focus:outline-none focus:ring-2 focus:ring-[#8C2318]/25 focus:border-[#8C2318]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#4A3B32] mb-1">Pháp danh Hương Linh</label>
              <input
                type="text"
                value={form.dharma_name}
                onChange={(e) => setForm({ ...form, dharma_name: e.target.value })}
                placeholder="VD: Thiện Tâm, Diệu Hoa..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD0BC] focus:outline-none focus:ring-2 focus:ring-[#8C2318]/25 focus:border-[#8C2318]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-sm font-medium text-[#4A3B32] mb-1">Giới tính</label>
              <select
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-[#DDD0BC] bg-white"
              >
                <option value="Nam">Nam</option>
                <option value="Nữ">Nữ</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#4A3B32] mb-1">Năm sinh</label>
              <input
                type="number"
                value={form.birth_year}
                onChange={(e) => updateYearFields('birth_year', e.target.value)}
                placeholder="VD: 1940"
                className="w-full px-3 py-2.5 rounded-xl border border-[#DDD0BC]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#4A3B32] mb-1">Năm mất</label>
              <input
                type="number"
                value={form.death_year}
                onChange={(e) => updateYearFields('death_year', e.target.value)}
                placeholder="VD: 2024"
                className="w-full px-3 py-2.5 rounded-xl border border-[#DDD0BC]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#4A3B32] mb-1">Hưởng thọ</label>
              <input
                type="number"
                value={form.age_at_death}
                onChange={(e) => setForm({ ...form, age_at_death: e.target.value })}
                placeholder="Số tuổi"
                className="w-full px-3 py-2.5 rounded-xl border border-[#DDD0BC]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium text-[#4A3B32] mb-1">Ngày mất (Âm lịch)</label>
              <input
                type="text"
                value={form.death_date_lunar}
                onChange={(e) => setForm({ ...form, death_date_lunar: e.target.value })}
                placeholder="VD: 15/07/AL"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD0BC]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#4A3B32] mb-1">Quan hệ với tín chủ</label>
              <input
                type="text"
                value={form.relation}
                onChange={(e) => setForm({ ...form, relation: e.target.value })}
                placeholder="Cha / Mẹ / Ông Nội / Bà Ngoại..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD0BC]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#4A3B32] mb-1">Dịp lễ Cầu Siêu</label>
              <select
                value={form.ritual_occasion}
                onChange={(e) => setForm({ ...form, ritual_occasion: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-[#DDD0BC] bg-white"
              >
                {OCCASIONS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-[#4A3B32] mb-1">Tín chủ / Người đứng sớ</label>
              <input
                type="text"
                value={form.petitioner_name}
                onChange={(e) => setForm({ ...form, petitioner_name: e.target.value })}
                placeholder="Họ tên Phật tử đăng ký cầu siêu"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD0BC]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#4A3B32] mb-1">Năm lễ</label>
              <input
                type="number"
                value={form.ritual_year}
                onChange={(e) => setForm({ ...form, ritual_year: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD0BC]"
              />
            </div>
          </div>

          {/* Address / Link to Household */}
          <div>
            <label className="block text-sm font-medium text-[#4A3B32] mb-1">
              Địa chỉ gia đình {defaultHousehold ? '(đã liên kết hộ)' : '(gõ để liên kết hộ có sẵn hoặc nhập mới)'}
            </label>
            <input
              type="text"
              value={form.address}
              disabled={Boolean(defaultHousehold)}
              onChange={(e) => setForm({ ...form, address: e.target.value, household_id: '' })}
              placeholder="Địa chỉ gia đình tín chủ..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD0BC] disabled:bg-[#F6F1E9]"
            />
            {suggestions.length > 0 && (
              <div className="mt-1 bg-white border border-[#E2D4BF] rounded-xl shadow-lg max-h-36 overflow-y-auto divide-y divide-[#F3ECE0]">
                {suggestions.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => {
                      setForm({
                        ...form,
                        household_id: h.id,
                        address: h.address,
                        petitioner_name: form.petitioner_name || h.head_name || '',
                      });
                      setSuggestions([]);
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs hover:bg-[#FAF5EC] cursor-pointer"
                  >
                    <p className="font-semibold text-[#2A1F1A]">{h.address}</p>
                    <p className="text-[#857260]">Gia chủ: {h.head_name || '—'}</p>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-[#4A3B32] mb-1">Ghi chú</label>
            <input
              type="text"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Nơi an táng, gửi tro cốt tại chùa, ghi chú khác..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD0BC]"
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
              {saving ? 'Đang lưu...' : isEdit ? 'Lưu thay đổi' : 'Lưu hồ sơ Cầu Siêu'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
