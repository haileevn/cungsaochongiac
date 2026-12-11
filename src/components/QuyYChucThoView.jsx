import React, { useState, useEffect, useCallback } from 'react';
import {
  BookHeart,
  Search,
  Printer,
  Pencil,
  Trash2,
  Eye,
  X,
  Plus,
  Download,
  UserPlus,
  UserCheck,
  MapPin,
  Phone,
  Calendar,
} from 'lucide-react';
import { api, formatNumber } from '../api';
import Pagination from './Pagination';
import { useToast } from './ToastProvider';

function PrintQuyYModal({ buddhist, onClose }) {
  if (!buddhist) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-[2px]">
      <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-[#E5D7C3] w-full max-w-3xl max-h-[94vh] overflow-y-auto">
        <div className="no-print px-4 sm:px-6 py-3 bg-[#FAF5EC] border-b border-[#E8DFD1] flex items-center justify-between gap-2 sticky top-0 z-10">
          <h3 className="font-bold text-sm sm:text-base text-[#2A1F1A] truncate">Chứng Nhận Quy Y Tam Bảo</h3>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => window.print()}
              className="px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl bg-[#8C2318] hover:bg-[#731B12] text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              In Chứng Nhận
            </button>
            <button onClick={onClose} className="p-1.5 sm:p-2 rounded-lg hover:bg-black/5 text-[#6D5B4B] cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-3 sm:p-6 bg-[#EDE6DA]">
          <div
            id="print-so-area"
            className="bg-[#FFFDF8] mx-auto p-5 sm:p-10 shadow-md border-4 border-double border-[#B87C22] text-[#2A1F1A] text-center space-y-5"
          >
            <div>
              <p className="text-xs uppercase tracking-[0.28em] text-[#7B1E14] font-semibold">
                Giáo Hội Phật Giáo Việt Nam
              </p>
              <h1 className="font-serif-vn text-2xl font-bold text-[#7B1E14] mt-1">
                {buddhist.quy_y_temple || 'CHÙA CHƠN GIÁC'}
              </h1>
              <h2 className="font-serif-vn text-2xl sm:text-3xl font-bold text-[#9C6514] mt-4 tracking-wide">
                CHỨNG NHẬN QUY Y TAM BẢO
              </h2>
              <p className="text-xs italic text-[#6E5B49] mt-1">Nam Mô Bổn Sư Thích Ca Mâu Ni Phật</p>
            </div>

            <div className="max-w-lg mx-auto text-left text-sm space-y-2.5 pt-2">
              <p>
                Chứng nhận thiện nam / tín nữ: <strong className="text-base uppercase">{buddhist.full_name}</strong>
              </p>
              <p>
                Sinh năm: <strong>{buddhist.birth_year}</strong> · Giới tính: <strong>{buddhist.gender}</strong>
              </p>
              <p>
                Địa chỉ cư ngụ: <strong>{buddhist.address}</strong>
              </p>
              <p>
                Đã phát tâm Quy Y Phật · Quy Y Pháp · Quy Y Tăng và thọ trì Ngũ Giới tại{' '}
                <strong>{buddhist.quy_y_temple || 'Chùa Chơn Giác'}</strong>
              </p>
              <p className="text-center py-3 my-2 rounded-xl bg-[#FAF2E3] border border-[#E5CFA6]">
                <span className="text-xs uppercase tracking-widest text-[#7B4F12] block">Được ban Pháp Danh</span>
                <strong className="font-serif-vn text-2xl text-[#8C2318]">
                  {buddhist.dharma_name || '................................'}
                </strong>
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-2">
                <p>
                  <strong>Ngày Quy Y:</strong> {buddhist.quy_y_date || '..........................'}
                </p>
                <p>
                  <strong>Thầy Bổn Sư:</strong> {buddhist.quy_y_master || '..........................'}
                </p>
              </div>
            </div>

            <div className="pt-6 flex justify-between items-end text-xs">
              <p className="italic text-[#6E5B49] text-left">Nguyện tinh tấn tu học, lợi lạc tự thân và gia đình.</p>
              <div className="text-center shrink-0">
                <p className="font-bold">Bổn Sư Truyền Giới</p>
                <p className="mt-10 font-semibold">{buddhist.quy_y_master || 'Trụ Trì Chùa Chơn Giác'}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function QuyYDetailModal({ buddhist, selectedYear, onClose, onEdit, onDelete, onPrint }) {
  if (!buddhist) return null;
  const age = selectedYear - Number(buddhist.birth_year) + 1;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/55 backdrop-blur-[2px]">
      <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-[#E5D7C3] w-full max-w-lg max-h-[94vh] overflow-y-auto">
        <div className="px-4 sm:px-6 py-4 bg-gradient-to-r from-[#FAF4E8] to-[#FDFBF7] border-b border-[#E8DFD1] flex items-start justify-between gap-3 sticky top-0 z-10">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-[#8C2318] uppercase tracking-wider flex items-center gap-1.5">
              <BookHeart className="w-3.5 h-3.5 shrink-0" />
              Hồ Sơ Quy Y Tam Bảo
            </p>
            <h3 className="font-serif-vn text-xl font-bold text-[#2A1F1A] mt-0.5 break-words">
              {buddhist.full_name}
            </h3>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-black/5 text-[#6D5B4B] shrink-0 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-4">
          {/* Pháp Danh Highlight */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-[#FAF2E3] to-[#FDF9F1] border border-[#E5CFA6] text-center">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#7B4F12] font-semibold">Pháp Danh</p>
            <p className="font-serif-vn text-2xl font-bold text-[#8C2318] mt-1">
              {buddhist.dharma_name || 'Chưa ghi Pháp danh'}
            </p>
          </div>

          {/* Info Grid */}
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="p-3 rounded-xl bg-[#FCF9F4] border border-[#EFE6D8]">
              <p className="text-[11px] text-[#8E7B68]">Giới tính</p>
              <p className="font-semibold text-[#2A1F1A] mt-0.5">{buddhist.gender}</p>
            </div>
            <div className="p-3 rounded-xl bg-[#FCF9F4] border border-[#EFE6D8]">
              <p className="text-[11px] text-[#8E7B68]">Năm sinh / Tuổi ({selectedYear})</p>
              <p className="font-semibold text-[#2A1F1A] mt-0.5">
                {buddhist.birth_year} ({age} tuổi)
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#FCF9F4] border border-[#EFE6D8]">
              <p className="text-[11px] text-[#8E7B68] flex items-center gap-1">
                <Calendar className="w-3 h-3" /> Ngày Quy Y
              </p>
              <p className="font-semibold text-[#2A1F1A] mt-0.5">{buddhist.quy_y_date || '—'}</p>
            </div>
            <div className="p-3 rounded-xl bg-[#FCF9F4] border border-[#EFE6D8]">
              <p className="text-[11px] text-[#8E7B68]">Thầy Bổn Sư</p>
              <p className="font-semibold text-[#2A1F1A] mt-0.5">{buddhist.quy_y_master || '—'}</p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#FCF9F4] border border-[#EFE6D8] space-y-2 text-xs text-[#4A3B32]">
            <p>
              <span className="text-[#8E7B68]">Chùa Quy Y: </span>
              <strong>{buddhist.quy_y_temple || 'Chùa Chơn Giác'}</strong>
            </p>
            <p className="flex items-start gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#A86F1B] mt-0.5 shrink-0" />
              <span className="break-words">{buddhist.address || '—'}</span>
            </p>
            {buddhist.household_phone && (
              <p className="flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-[#A86F1B] shrink-0" />
                <a href={`tel:${buddhist.household_phone}`} className="text-[#8C2318] font-medium">
                  {buddhist.household_phone}
                </a>
              </p>
            )}
            {buddhist.notes && (
              <p className="pt-1 border-t border-[#EFE6D8]">
                <span className="text-[#8E7B68]">Ghi chú: </span>
                {buddhist.notes}
              </p>
            )}
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center gap-2 pt-2">
            <button
              onClick={() => onPrint(buddhist)}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#8C2318] hover:bg-[#731B12] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              In Chứng Nhận
            </button>
            <button
              onClick={() => onEdit(buddhist)}
              className="py-2.5 px-3.5 rounded-xl border border-[#DDD0BC] hover:bg-[#FAF5EC] text-[#4A3B32] text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Pencil className="w-4 h-4" />
              Sửa
            </button>
            <button
              onClick={() => onDelete(buddhist)}
              className="py-2.5 px-3.5 rounded-xl border border-red-200 bg-red-50/60 hover:bg-red-100 text-red-700 text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              Xóa
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function QuyYFormModal({ buddhist, onClose, onSaved }) {
  const toast = useToast();
  const isEdit = Boolean(buddhist);
  const [entryMode, setEntryMode] = useState(isEdit ? 'edit' : 'existing'); // 'existing' | 'new' | 'edit'
  const [selected, setSelected] = useState(buddhist || null);
  const [searchQ, setSearchQ] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [addrSuggestions, setAddrSuggestions] = useState([]);

  const [form, setForm] = useState({
    full_name: buddhist?.full_name || '',
    gender: buddhist?.gender || 'Nam',
    birth_year: buddhist?.birth_year ? String(buddhist.birth_year) : '',
    address: buddhist?.address || '',
    phone: buddhist?.household_phone || '',
    dharma_name: buddhist?.dharma_name || '',
    quy_y_date: buddhist?.quy_y_date || '',
    quy_y_master: buddhist?.quy_y_master || '',
    quy_y_temple: buddhist?.quy_y_temple || 'Chùa Chơn Giác',
    notes: buddhist?.notes || '',
  });
  const [saving, setSaving] = useState(false);

  // Search existing Buddhists
  useEffect(() => {
    if (entryMode !== 'existing' || selected || searchQ.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    const t = setTimeout(async () => {
      try {
        const res = await api.listBuddhists({ q: searchQ.trim(), limit: 8, year: 2026 });
        setSuggestions(res.items || []);
      } catch (_) {}
    }, 220);
    return () => clearTimeout(t);
  }, [searchQ, selected, entryMode]);

  // Suggest existing household when creating a brand-new Quy Y Buddhist
  useEffect(() => {
    if (entryMode !== 'new' || form.address.trim().length < 2) {
      setAddrSuggestions([]);
      return;
    }
    const t = setTimeout(async () => {
      try {
        const res = await api.checkHouseholdDuplicate({ address: form.address.trim() });
        setAddrSuggestions((res.matches || []).slice(0, 5));
      } catch (_) {}
    }, 220);
    return () => clearTimeout(t);
  }, [form.address, entryMode]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (entryMode === 'existing' && !selected) {
      toast.warning('Vui lòng chọn Phật tử trong sổ hoặc chuyển sang mục "Nhập mới hoàn toàn".');
      return;
    }
    setSaving(true);
    try {
      let res;
      if (isEdit) {
        res = await api.updateQuyY(buddhist.id, {
          full_name: form.full_name,
          gender: form.gender,
          birth_year: Number(form.birth_year),
          dharma_name: form.dharma_name,
          quy_y_date: form.quy_y_date,
          quy_y_master: form.quy_y_master,
          quy_y_temple: form.quy_y_temple,
          notes: form.notes,
        });
        toast.success(`Đã cập nhật hồ sơ Quy Y cho "${form.full_name}".`);
      } else if (entryMode === 'existing') {
        res = await api.createQuyY({
          buddhist_id: selected.id,
          dharma_name: form.dharma_name,
          quy_y_date: form.quy_y_date,
          quy_y_master: form.quy_y_master,
          quy_y_temple: form.quy_y_temple,
          notes: form.notes,
        });
        toast.success(`Đã ghi nhận Quy Y Tam Bảo cho "${selected.full_name}".`);
      } else {
        res = await api.createQuyY({
          full_name: form.full_name,
          gender: form.gender,
          birth_year: Number(form.birth_year),
          address: form.address,
          phone: form.phone,
          dharma_name: form.dharma_name,
          quy_y_date: form.quy_y_date,
          quy_y_master: form.quy_y_master,
          quy_y_temple: form.quy_y_temple,
          notes: form.notes,
        });
        toast.success(`Đã thêm Phật tử Quy Y mới "${form.full_name}".`);
      }
      onSaved(res.buddhist);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/55 backdrop-blur-[2px]">
      <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-[#E5D7C3] w-full max-w-xl max-h-[94vh] overflow-y-auto">
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-[#FAF5EC] border-b border-[#E8DFD1] flex items-center justify-between gap-2 sticky top-0 z-10">
          <h3 className="font-bold text-sm sm:text-base text-[#2A1F1A] truncate">
            {isEdit ? `Sửa Hồ Sơ Quy Y — ${buddhist.full_name}` : 'Ghi Nhận Quy Y Tam Bảo Mới'}
          </h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-black/5 text-[#6D5B4B] shrink-0 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
          {/* Mode Switcher when Adding */}
          {!isEdit && (
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#FAF5EC] border border-[#E8DFD1]">
              <button
                type="button"
                onClick={() => setEntryMode('existing')}
                className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                  entryMode === 'existing'
                    ? 'bg-[#8C2318] text-white shadow-xs'
                    : 'text-[#5C4938] hover:bg-white/60'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                Chọn từ sổ Phật tử
              </button>
              <button
                type="button"
                onClick={() => setEntryMode('new')}
                className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                  entryMode === 'new'
                    ? 'bg-[#8C2318] text-white shadow-xs'
                    : 'text-[#5C4938] hover:bg-white/60'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                Nhập mới hoàn toàn
              </button>
            </div>
          )}

          {/* Mode: Pick Existing Buddhist */}
          {entryMode === 'existing' && (
            selected ? (
              <div className="p-3 rounded-xl bg-[#FAF5EC] border border-[#E8DFD1] flex items-center justify-between gap-2 text-sm">
                <div className="min-w-0">
                  <p className="font-bold text-[#2A1F1A] break-words">
                    {selected.full_name} ({selected.gender} · SN {selected.birth_year})
                  </p>
                  <p className="text-xs text-[#7E6B5A] break-words">{selected.address}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="text-xs text-[#8C2318] font-semibold underline shrink-0 cursor-pointer"
                >
                  Đổi người
                </button>
              </div>
            ) : (
              <div>
                <label className="block text-sm font-medium text-[#4A3B32] mb-1">
                  Tìm Phật tử trong sổ <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  value={searchQ}
                  onChange={(e) => setSearchQ(e.target.value)}
                  placeholder="Gõ họ tên hoặc địa chỉ Phật tử..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DDD0BC] text-sm"
                />
                {suggestions.length > 0 && (
                  <div className="mt-1 bg-white border border-[#DFC9A6] rounded-xl shadow-lg max-h-48 overflow-y-auto divide-y divide-[#F3ECE0]">
                    {suggestions.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => {
                          setSelected(b);
                          setForm((prev) => ({
                            ...prev,
                            dharma_name: b.dharma_name || prev.dharma_name,
                            quy_y_date: b.quy_y_date || prev.quy_y_date,
                            quy_y_master: b.quy_y_master || prev.quy_y_master,
                            quy_y_temple: b.quy_y_temple || prev.quy_y_temple || 'Chùa Chơn Giác',
                            notes: b.notes || prev.notes,
                          }));
                          setSuggestions([]);
                        }}
                        className="w-full text-left px-3 py-2 text-xs hover:bg-[#FAF5EC] cursor-pointer"
                      >
                        <p className="font-semibold text-[#2A1F1A]">
                          {b.full_name} ({b.gender} · SN {b.birth_year})
                        </p>
                        <p className="text-[#857260]">{b.address}</p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )
          )}

          {/* Mode: New Buddhist OR Edit basic identity */}
          {(entryMode === 'new' || isEdit) && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-[#4A3B32] mb-1">
                    Họ & Tên Phật tử <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.full_name}
                    onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                    placeholder="VD: Nguyễn Thị Hoa"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DDD0BC] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#4A3B32] mb-1">Giới tính</label>
                  <select
                    value={form.gender}
                    onChange={(e) => setForm({ ...form, gender: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDD0BC] bg-white text-sm"
                  >
                    <option value="Nam">Nam</option>
                    <option value="Nữ">Nữ</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[#4A3B32] mb-1">
                    Năm sinh <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min={1900}
                    max={2040}
                    value={form.birth_year}
                    onChange={(e) => setForm({ ...form, birth_year: e.target.value })}
                    placeholder="VD: 1985"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DDD0BC] text-sm"
                  />
                </div>
                {entryMode === 'new' && (
                  <div>
                    <label className="block text-sm font-medium text-[#4A3B32] mb-1">Số điện thoại</label>
                    <input
                      type="text"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="VD: 0909 123 456"
                      className="w-full px-3.5 py-2 rounded-xl border border-[#DDD0BC] text-sm"
                    />
                  </div>
                )}
              </div>

              {entryMode === 'new' && (
                <div>
                  <label className="block text-sm font-medium text-[#4A3B32] mb-1">Địa chỉ cư ngụ</label>
                  <input
                    type="text"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="Nhập địa chỉ (tự gợi ý hộ gia đình đã có)..."
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DDD0BC] text-sm"
                  />
                  {addrSuggestions.length > 0 && (
                    <div className="mt-1 bg-white border border-[#DFC9A6] rounded-xl shadow-lg max-h-36 overflow-y-auto divide-y divide-[#F3ECE0]">
                      {addrSuggestions.map((h) => (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => {
                            setForm({ ...form, address: h.address, phone: form.phone || h.phone || '' });
                            setAddrSuggestions([]);
                          }}
                          className="w-full text-left px-3 py-2 text-xs hover:bg-[#FAF5EC] cursor-pointer"
                        >
                          <p className="font-semibold text-[#2A1F1A]">{h.address}</p>
                          <p className="text-[#857260]">Gia chủ: {h.head_name || '—'}</p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* Quy Y Specific Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-[#4A3B32] mb-1">
                Pháp danh <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                value={form.dharma_name}
                onChange={(e) => setForm({ ...form, dharma_name: e.target.value })}
                placeholder="VD: Diệu Tâm, Thiện Quang..."
                className="w-full px-3.5 py-2 rounded-xl border border-[#DDD0BC] text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#4A3B32] mb-1">Ngày Quy Y</label>
              <input
                type="text"
                value={form.quy_y_date}
                onChange={(e) => setForm({ ...form, quy_y_date: e.target.value })}
                placeholder="VD: 15/07/2026 (Rằm Vu Lan)"
                className="w-full px-3.5 py-2 rounded-xl border border-[#DDD0BC] text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-[#4A3B32] mb-1">Thầy Bổn Sư</label>
              <input
                type="text"
                value={form.quy_y_master}
                onChange={(e) => setForm({ ...form, quy_y_master: e.target.value })}
                placeholder="VD: Thượng tọa Thích..."
                className="w-full px-3.5 py-2 rounded-xl border border-[#DDD0BC] text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#4A3B32] mb-1">Chùa Quy Y</label>
              <input
                type="text"
                value={form.quy_y_temple}
                onChange={(e) => setForm({ ...form, quy_y_temple: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-[#DDD0BC] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#4A3B32] mb-1">Ghi chú</label>
            <input
              type="text"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Ghi chú thêm (khóa lễ Quy Y, số điệp quy y...)"
              className="w-full px-3.5 py-2 rounded-xl border border-[#DDD0BC] text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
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
              {saving ? 'Đang lưu...' : isEdit ? 'Lưu thay đổi' : 'Lưu hồ sơ Quy Y'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function QuyYChucThoView({ selectedYear }) {
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], total: 0, totalPages: 1, limit: 30 });
  const [loading, setLoading] = useState(true);

  const [detailTarget, setDetailTarget] = useState(null);
  const [formModal, setFormModal] = useState(null); // null | { mode: 'add' } | { mode: 'edit', item }
  const [printTarget, setPrintTarget] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQ(query);
      setPage(1);
    }, 220);
    return () => clearTimeout(t);
  }, [query]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.listQuyY({ q: debouncedQ, page, limit: 30 });
      setData(res);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [debouncedQ, page, toast]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleDelete(item) {
    const ok = window.confirm(
      `Gỡ thông tin Quy Y Tam Bảo (Pháp danh "${item.dharma_name || '—'}") của Phật tử "${item.full_name}"?\n\n(Phật tử vẫn được giữ nguyên trong danh sách Cúng Sao / Cầu An của hộ gia đình.)`
    );
    if (!ok) return;
    try {
      await api.deleteQuyY(item.id);
      toast.success(`Đã xóa hồ sơ Quy Y của "${item.full_name}".`);
      if (detailTarget?.id === item.id) setDetailTarget(null);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white rounded-2xl border border-[#E8DFD1] p-4 shadow-xs flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#9B8572] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm họ tên, Pháp danh, Thầy Bổn Sư, ngày Quy Y..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#DDD0BC] bg-[#FDFBF8] text-sm focus:outline-none focus:ring-2 focus:ring-[#8C2318]/25 focus:border-[#8C2318]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href="/api/quy-y/export"
            className="px-3.5 py-2 rounded-xl border border-[#DDD0BC] hover:bg-[#FAF5EC] text-[#5C4938] text-sm font-medium flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            Xuất Excel
          </a>
          <button
            onClick={() => setFormModal({ mode: 'add' })}
            className="px-4 py-2 rounded-xl bg-[#8C2318] hover:bg-[#731B12] text-white text-sm font-semibold flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Ghi Nhận Quy Y Mới
          </button>
        </div>
      </div>

      {/* Main List */}
      <div className="bg-white rounded-2xl border border-[#E8DFD1] shadow-xs overflow-hidden">
        <div className="px-4 py-3 border-b border-[#EFE6D8] flex items-center justify-between text-xs text-[#7E6B5A]">
          <span className="flex items-center gap-1.5">
            <BookHeart className="w-4 h-4 text-[#8C2318]" />
            Sổ Quy Y Tam Bảo: <strong className="text-[#2A1F1A]">{formatNumber(data.total)}</strong> Phật tử đã Quy Y
          </span>
        </div>

        {/* Mobile Card View (Zero Horizontal Scroll) */}
        <div className="md:hidden divide-y divide-[#EFE6D8]">
          {loading ? (
            <div className="px-4 py-10 text-center text-sm text-[#857260]">Đang tải sổ Quy Y...</div>
          ) : data.items.length === 0 ? (
            <div className="px-4 py-12 text-center">
              <div className="mx-auto w-12 h-12 rounded-2xl bg-[#FAF2E3] text-[#8C2318] flex items-center justify-center mb-3">
                <BookHeart className="w-6 h-6" />
              </div>
              <p className="font-semibold text-[#3B2E26]">Chưa có hồ sơ Quy Y Tam Bảo nào</p>
              <p className="text-xs text-[#857260] mt-1">
                Bấm <strong>“Ghi Nhận Quy Y Mới”</strong> để chọn Phật tử hoặc thêm mới và in Chứng Nhận Quy Y.
              </p>
            </div>
          ) : (
            data.items.map((b) => (
              <div
                key={b.id}
                onClick={() => setDetailTarget(b)}
                className="p-3.5 space-y-2 hover:bg-[#FCF8F0] cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-[#2A1F1A] break-words">{b.full_name}</p>
                    <p className="text-xs text-[#857260]">
                      {b.gender} · SN {b.birth_year} ({selectedYear - Number(b.birth_year) + 1} tuổi)
                    </p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#FAF2E3] text-[#8C2318] font-bold text-xs shrink-0">
                    {b.dharma_name || '—'}
                  </span>
                </div>

                <div className="text-xs text-[#4A3B32] bg-[#FAF6EE] rounded-lg px-2.5 py-2 space-y-1">
                  <p>
                    <span className="text-[#8E7B68]">Ngày Quy Y: </span>
                    <strong>{b.quy_y_date || '—'}</strong>
                  </p>
                  <p>
                    <span className="text-[#8E7B68]">Thầy Bổn Sư: </span>
                    <strong>{b.quy_y_master || '—'}</strong> · {b.quy_y_temple || 'Chùa Chơn Giác'}
                  </p>
                </div>

                <p className="text-xs text-[#5C4938] break-words">{b.address}</p>

                <div
                  className="pt-2 border-t border-[#F4ECE0] flex items-center justify-between gap-1.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    onClick={() => setDetailTarget(b)}
                    className="flex-1 py-1.5 px-2.5 rounded-lg bg-[#FAF2E3] text-[#8C2318] text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Xem chi tiết
                  </button>
                  <button
                    onClick={() => setPrintTarget(b)}
                    className="p-2 rounded-lg border border-amber-200 bg-amber-50 text-[#A86F1B] cursor-pointer"
                    title="In Chứng Nhận Quy Y"
                  >
                    <Printer className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setFormModal({ mode: 'edit', item: b })}
                    className="p-2 rounded-lg border border-[#E2D5C1] bg-white text-[#5C4938] cursor-pointer"
                    title="Sửa"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(b)}
                    className="p-2 rounded-lg border border-red-200 bg-red-50/50 text-red-600 cursor-pointer"
                    title="Xóa khỏi sổ Quy Y"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#FAF5EC] text-[#5E4B3B] text-xs uppercase border-b border-[#EFE6D8]">
              <tr>
                <th className="px-4 py-3">Phật Tử</th>
                <th className="px-3 py-3">Pháp Danh</th>
                <th className="px-3 py-3">Ngày Quy Y</th>
                <th className="px-3 py-3">Thầy Bổn Sư / Chùa</th>
                <th className="px-4 py-3">Địa Chỉ</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2EAE0]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-[#857260]">
                    Đang tải sổ Quy Y...
                  </td>
                </tr>
              ) : data.items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-14 text-center">
                    <div className="mx-auto w-12 h-12 rounded-2xl bg-[#FAF2E3] text-[#8C2318] flex items-center justify-center mb-3">
                      <BookHeart className="w-6 h-6" />
                    </div>
                    <p className="font-semibold text-[#3B2E26]">Chưa có hồ sơ Quy Y Tam Bảo nào</p>
                    <p className="text-xs text-[#857260] mt-1">
                      Bấm <strong>“Ghi Nhận Quy Y Mới”</strong> để chọn Phật tử có sẵn hoặc thêm mới hoàn toàn.
                    </p>
                  </td>
                </tr>
              ) : (
                data.items.map((b) => (
                  <tr
                    key={b.id}
                    onClick={() => setDetailTarget(b)}
                    className="hover:bg-[#FCF8F0] transition cursor-pointer"
                  >
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#2A1F1A]">{b.full_name}</p>
                      <p className="text-xs text-[#857260]">
                        {b.gender} · SN {b.birth_year} ({selectedYear - Number(b.birth_year) + 1} tuổi)
                      </p>
                    </td>
                    <td className="px-3 py-3 font-bold text-[#8C2318]">{b.dharma_name || '—'}</td>
                    <td className="px-3 py-3 text-xs">{b.quy_y_date || '—'}</td>
                    <td className="px-3 py-3 text-xs">
                      <div className="font-medium text-[#3B2E26]">{b.quy_y_master || '—'}</div>
                      <div className="text-[#857260]">{b.quy_y_temple || 'Chùa Chơn Giác'}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#5C4938] max-w-[260px] truncate">{b.address}</td>
                    <td
                      className="px-4 py-3 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        onClick={() => setDetailTarget(b)}
                        className="p-1.5 rounded-lg hover:bg-[#F3E9D8] text-[#8C2318] cursor-pointer"
                        title="Xem chi tiết"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setPrintTarget(b)}
                        className="p-1.5 rounded-lg hover:bg-[#FAF2E3] text-[#A86F1B] ml-1 cursor-pointer"
                        title="In Chứng Nhận Quy Y"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setFormModal({ mode: 'edit', item: b })}
                        className="p-1.5 rounded-lg hover:bg-[#F3E9D8] text-[#5C4938] ml-1 cursor-pointer"
                        title="Sửa"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(b)}
                        className="p-1.5 rounded-lg hover:bg-red-50 text-red-600 ml-1 cursor-pointer"
                        title="Xóa khỏi sổ Quy Y"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          page={data.page || page}
          totalPages={data.totalPages}
          total={data.total}
          limit={data.limit}
          onPageChange={setPage}
        />
      </div>

      {/* Modals */}
      {detailTarget && (
        <QuyYDetailModal
          buddhist={detailTarget}
          selectedYear={selectedYear}
          onClose={() => setDetailTarget(null)}
          onPrint={(b) => setPrintTarget(b)}
          onEdit={(b) => {
            setDetailTarget(null);
            setFormModal({ mode: 'edit', item: b });
          }}
          onDelete={(b) => handleDelete(b)}
        />
      )}

      {formModal && (
        <QuyYFormModal
          buddhist={formModal.mode === 'edit' ? formModal.item : null}
          onClose={() => setFormModal(null)}
          onSaved={(saved) => {
            setFormModal(null);
            load();
            if (formModal.mode === 'edit' && saved) setDetailTarget(saved);
          }}
        />
      )}

      {printTarget && <PrintQuyYModal buddhist={printTarget} onClose={() => setPrintTarget(null)} />}
    </div>
  );
}
