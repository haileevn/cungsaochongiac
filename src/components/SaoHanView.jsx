import React, { useState, useEffect, useCallback } from 'react';
import { Sparkles, Plus, Check, X, Pencil, Search } from 'lucide-react';
import { api, saoBadgeClass } from '../api';
import { useToast } from './ToastProvider';

export default function SaoHanView({ selectedYear, onYearCreated }) {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [genderFilter, setGenderFilter] = useState('');
  const [searchAge, setSearchAge] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [newYearInput, setNewYearInput] = useState(String(selectedYear + 1));
  const [creatingYear, setCreatingYear] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getSaoHan(selectedYear);
      setData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [selectedYear]);

  useEffect(() => {
    load();
  }, [load]);

  function startEdit(rule) {
    setEditingId(rule.id);
    setEditForm({
      can_chi: rule.can_chi,
      sao: rule.sao,
      han: rule.han,
      thang_ky: rule.thang_ky,
    });
  }

  async function saveEdit(id) {
    try {
      await api.updateSaoHanRule(id, editForm);
      setEditingId(null);
      toast.success('Đã cập nhật quy tắc Sao Hạn.');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function handleGenerateYear(e) {
    e.preventDefault();
    const y = Number(newYearInput);
    if (!y || y < 2000 || y > 2100) {
      toast.warning('Vui lòng nhập năm hợp lệ (2000 – 2100).');
      return;
    }
    setCreatingYear(true);
    try {
      const res = await api.generateSaoHanYear(y);
      toast.success(`Đã tạo bảng Sao Hạn năm ${res.year} (${res.yearCanChi}) với ${res.count} dòng.`);
      onYearCreated?.(y);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCreatingYear(false);
    }
  }

  const filteredRules = (data?.rules || []).filter((r) => {
    if (genderFilter && r.gender !== genderFilter) return false;
    if (searchAge.trim()) {
      const q = searchAge.trim().toLowerCase();
      const matchAge = String(r.age) === q || String(selectedYear - r.age + 1) === q;
      const matchText =
        r.can_chi.toLowerCase().includes(q) ||
        r.sao.toLowerCase().includes(q) ||
        r.han.toLowerCase().includes(q) ||
        r.thang_ky.toLowerCase().includes(q);
      if (!matchAge && !matchText) return false;
    }
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-[#E8DFD1] p-4 shadow-xs flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-[#9B8572] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchAge}
              onChange={(e) => setSearchAge(e.target.value)}
              placeholder="Tra theo tuổi, năm sinh, can chi, sao..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#DDD0BC] bg-[#FDFBF8] text-sm focus:outline-none focus:border-[#8C2318]"
            />
          </div>

          <select
            value={genderFilter}
            onChange={(e) => setGenderFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#DDD0BC] bg-white text-sm text-[#4A3B32]"
          >
            <option value="">Nam & Nữ</option>
            <option value="Nam">Chỉ xem Nam</option>
            <option value="Nữ">Chỉ xem Nữ</option>
          </select>
        </div>

        <form onSubmit={handleGenerateYear} className="flex items-center gap-2 shrink-0">
          <span className="text-xs text-[#7A6856] hidden sm:inline">Tạo bảng năm mới:</span>
          <input
            type="number"
            min={2020}
            max={2050}
            value={newYearInput}
            onChange={(e) => setNewYearInput(e.target.value)}
            className="w-24 px-3 py-2 rounded-xl border border-[#DDD0BC] text-sm font-semibold text-center"
          />
          <button
            type="submit"
            disabled={creatingYear}
            className="px-3.5 py-2 rounded-xl bg-[#8C2318] hover:bg-[#731B12] text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Tạo năm
          </button>
        </form>
      </div>

      <div className="bg-white rounded-2xl border border-[#E8DFD1] shadow-xs overflow-hidden">
        <div className="px-4 py-3 border-b border-[#EFE6D8] flex items-center justify-between text-xs text-[#7E6B5A]">
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-[#C48B28]" />
            Bảng tra Sao – Hạn – Tháng Kỵ năm{' '}
            <strong className="text-[#8C2318]">
              {selectedYear} {data?.yearCanChi ? `(${data.yearCanChi})` : ''}
            </strong>{' '}
            · {filteredRules.length} dòng (nhấn biểu tượng bút để chỉnh sửa ngày Cúng Căn, ghi chú)
          </span>
        </div>

        {/* Mobile Card View for Sao Hạn (with inline edit!) */}
        <div className="md:hidden divide-y divide-[#EFE6D8]">
          {loading ? (
            <div className="px-4 py-10 text-center text-sm text-[#857260]">Đang tải bảng Sao Hạn...</div>
          ) : (
            filteredRules.map((r) => {
              const isEditing = editingId === r.id;
              const birthYear = selectedYear - r.age + 1;
              return (
                <div key={r.id} className="p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-[#2A1F1A]">
                        Tuổi {r.age} · {r.gender}{' '}
                        <span className="font-normal text-xs text-[#7E6B5A]">(SN {birthYear})</span>
                      </p>
                      {!isEditing && <p className="text-xs text-[#5B493A] mt-0.5">Sanh năm: {r.can_chi}</p>}
                    </div>
                    {!isEditing && (
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border shrink-0 ${saoBadgeClass(
                          r.sao_level
                        )}`}
                      >
                        {r.sao}
                      </span>
                    )}
                  </div>

                  {isEditing ? (
                    <div className="space-y-2 bg-[#FAF6EE] p-3 rounded-xl border border-[#E5D5BC]">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] text-[#7E6B5A] mb-0.5">Sanh Năm</label>
                          <input
                            value={editForm.can_chi}
                            onChange={(e) => setEditForm({ ...editForm, can_chi: e.target.value })}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[#C89436] bg-white text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-[#7E6B5A] mb-0.5">Sao Chiếu Mệnh</label>
                          <input
                            value={editForm.sao}
                            onChange={(e) => setEditForm({ ...editForm, sao: e.target.value })}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[#C89436] bg-white text-xs"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] text-[#7E6B5A] mb-0.5">Hạn</label>
                          <input
                            value={editForm.han}
                            onChange={(e) => setEditForm({ ...editForm, han: e.target.value })}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[#C89436] bg-white text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-[#7E6B5A] mb-0.5">Tháng Kỵ / Ghi Chú</label>
                          <input
                            value={editForm.thang_ky}
                            onChange={(e) => setEditForm({ ...editForm, thang_ky: e.target.value })}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[#C89436] bg-white text-xs"
                          />
                        </div>
                      </div>
                      <div className="flex justify-end gap-1.5 pt-1">
                        <button
                          onClick={() => setEditingId(null)}
                          className="px-3 py-1.5 rounded-lg bg-stone-200 text-stone-700 text-xs font-medium cursor-pointer"
                        >
                          Hủy
                        </button>
                        <button
                          onClick={() => saveEdit(r.id)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Lưu
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2 text-xs bg-[#FAF6EE] rounded-lg px-2.5 py-2">
                      <div className="space-y-0.5 min-w-0">
                        <p>
                          <span className="text-[#8E7B68]">Hạn: </span>
                          <strong className="text-[#3B2E26]">{r.han}</strong>
                        </p>
                        <p className="break-words">
                          <span className="text-[#8E7B68]">Tháng kỵ: </span>
                          <strong className="text-[#3B2E26]">{r.thang_ky}</strong>
                        </p>
                      </div>
                      <button
                        onClick={() => startEdit(r)}
                        className="px-2.5 py-1.5 rounded-lg border border-[#E2D5C1] bg-white text-[#5C4938] text-xs font-medium flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Sửa
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Desktop Table View for Sao Hạn */}
        <div className="hidden md:block overflow-x-auto max-h-[68vh] overflow-y-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#FAF5EC] text-[#5E4B3B] text-xs uppercase border-b border-[#EFE6D8] sticky top-0 z-10">
              <tr>
                <th className="px-3 py-3 text-center">Tuổi ÂL</th>
                <th className="px-3 py-3 text-center">Năm sinh</th>
                <th className="px-3 py-3">Sanh Năm</th>
                <th className="px-3 py-3 text-center">Giới</th>
                <th className="px-3 py-3">Sao Chiếu Mệnh</th>
                <th className="px-3 py-3">Hạn</th>
                <th className="px-3 py-3">Tháng Kỵ / Ghi Chú</th>
                <th className="px-4 py-3 text-right">Sửa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2EAE0]">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-[#857260]">
                    Đang tải bảng Sao Hạn...
                  </td>
                </tr>
              ) : (
                filteredRules.map((r) => {
                  const isEditing = editingId === r.id;
                  const birthYear = selectedYear - r.age + 1;
                  return (
                    <tr key={r.id} className="hover:bg-[#FCF8F0]">
                      <td className="px-3 py-2 text-center font-bold text-[#2A1F1A]">{r.age}</td>
                      <td className="px-3 py-2 text-center text-xs text-[#6B5847]">{birthYear}</td>
                      <td className="px-3 py-2 text-xs">
                        {isEditing ? (
                          <input
                            value={editForm.can_chi}
                            onChange={(e) => setEditForm({ ...editForm, can_chi: e.target.value })}
                            className="w-28 px-2 py-1 rounded border border-[#C89436] text-xs"
                          />
                        ) : (
                          r.can_chi
                        )}
                      </td>
                      <td className="px-3 py-2 text-center text-xs">{r.gender}</td>
                      <td className="px-3 py-2">
                        {isEditing ? (
                          <input
                            value={editForm.sao}
                            onChange={(e) => setEditForm({ ...editForm, sao: e.target.value })}
                            className="w-32 px-2 py-1 rounded border border-[#C89436] text-xs"
                          />
                        ) : (
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border ${saoBadgeClass(
                              r.sao_level
                            )}`}
                          >
                            {r.sao}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-xs">
                        {isEditing ? (
                          <input
                            value={editForm.han}
                            onChange={(e) => setEditForm({ ...editForm, han: e.target.value })}
                            className="w-32 px-2 py-1 rounded border border-[#C89436] text-xs"
                          />
                        ) : (
                          r.han
                        )}
                      </td>
                      <td className="px-3 py-2 text-xs text-[#6E5B49]">
                        {isEditing ? (
                          <input
                            value={editForm.thang_ky}
                            onChange={(e) => setEditForm({ ...editForm, thang_ky: e.target.value })}
                            className="w-44 px-2 py-1 rounded border border-[#C89436] text-xs"
                          />
                        ) : (
                          r.thang_ky
                        )}
                      </td>
                      <td className="px-4 py-2 text-right whitespace-nowrap">
                        {isEditing ? (
                          <>
                            <button
                              onClick={() => saveEdit(r.id)}
                              className="p-1.5 rounded-lg bg-emerald-600 text-white cursor-pointer"
                              title="Lưu"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setEditingId(null)}
                              className="p-1.5 rounded-lg bg-stone-200 text-stone-700 ml-1 cursor-pointer"
                              title="Hủy"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() => startEdit(r)}
                            className="p-1.5 rounded-lg hover:bg-[#F3E9D8] text-[#5C4938] cursor-pointer"
                            title="Sửa dòng này"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
