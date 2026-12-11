import React, { useState, useEffect, useCallback } from 'react';
import { Award, BookHeart, Search, Printer, Pencil, X, Plus } from 'lucide-react';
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
              <h2 className="font-serif-vn text-3xl font-bold text-[#9C6514] mt-4 tracking-wide">
                CHỨNG NHẬN QUY Y TAM BẢO
              </h2>
              <p className="text-xs italic text-[#6E5B49] mt-1">
                Nam Mô Bổn Sư Thích Ca Mâu Ni Phật
              </p>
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
              <div className="grid grid-cols-2 gap-3 text-xs pt-2">
                <p>
                  <strong>Ngày Quy Y:</strong> {buddhist.quy_y_date || '..........................'}
                </p>
                <p>
                  <strong>Thầy Bổn Sư:</strong> {buddhist.quy_y_master || '..........................'}
                </p>
              </div>
            </div>

            <div className="pt-6 flex justify-between items-end text-xs">
              <p className="italic text-[#6E5B49]">Nguyện tinh tấn tu học, lợi lạc tự thân và gia đình.</p>
              <div className="text-center">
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

function QuyYEditModal({ buddhist, onClose, onSaved }) {
  const toast = useToast();
  const [selected, setSelected] = useState(buddhist || null);
  const [searchQ, setSearchQ] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [form, setForm] = useState({
    dharma_name: buddhist?.dharma_name || '',
    quy_y_date: buddhist?.quy_y_date || '',
    quy_y_master: buddhist?.quy_y_master || '',
    quy_y_temple: buddhist?.quy_y_temple || 'Chùa Chơn Giác',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (selected || searchQ.trim().length < 2) {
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
  }, [searchQ, selected]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!selected) {
      toast.warning('Vui lòng chọn Phật tử cần ghi nhận Quy Y.');
      return;
    }
    setSaving(true);
    try {
      const res = await api.updateQuyY(selected.id, form);
      toast.success(`Đã lưu thông tin Quy Y Tam Bảo cho "${selected.full_name}".`);
      onSaved(res.buddhist);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/55 backdrop-blur-[2px]">
      <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-[#E5D7C3] w-full max-w-lg max-h-[94vh] overflow-y-auto">
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-[#FAF5EC] border-b border-[#E8DFD1] flex items-center justify-between gap-2 sticky top-0 z-10">
          <h3 className="font-bold text-sm sm:text-base text-[#2A1F1A] truncate">Ghi Nhận / Cập Nhật Quy Y Tam Bảo</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-black/5 text-[#6D5B4B] shrink-0 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
          {selected ? (
            <div className="p-3 rounded-xl bg-[#FAF5EC] border border-[#E8DFD1] flex items-center justify-between gap-2 text-sm">
              <div>
                <p className="font-bold text-[#2A1F1A]">
                  {selected.full_name} ({selected.gender} · SN {selected.birth_year})
                </p>
                <p className="text-xs text-[#7E6B5A]">{selected.address}</p>
              </div>
              {!buddhist && (
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="text-xs text-[#8C2318] underline cursor-pointer"
                >
                  Đổi người
                </button>
              )}
            </div>
          ) : (
            <div>
              <label className="block text-sm font-medium text-[#4A3B32] mb-1">Tìm Phật tử trong sổ *</label>
              <input
                type="text"
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder="Gõ họ tên hoặc địa chỉ Phật tử..."
                className="w-full px-3.5 py-2 rounded-xl border border-[#DDD0BC] text-sm"
              />
              {suggestions.length > 0 && (
                <div className="mt-1 bg-white border border-[#DFC9A6] rounded-xl shadow-lg max-h-48 overflow-y-auto divide-y divide-[#F3ECE0]">
                  {suggestions.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        setSelected(b);
                        setForm({
                          dharma_name: b.dharma_name || '',
                          quy_y_date: b.quy_y_date || '',
                          quy_y_master: b.quy_y_master || '',
                          quy_y_temple: b.quy_y_temple || 'Chùa Chơn Giác',
                        });
                        setSuggestions([]);
                      }}
                      className="w-full text-left px-3 py-2 text-xs hover:bg-[#FAF5EC] cursor-pointer"
                    >
                      <p className="font-semibold text-[#2A1F1A]">
                        {b.full_name} (SN {b.birth_year})
                      </p>
                      <p className="text-[#857260]">{b.address}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-[#4A3B32] mb-1">Pháp danh *</label>
              <input
                type="text"
                required
                value={form.dharma_name}
                onChange={(e) => setForm({ ...form, dharma_name: e.target.value })}
                placeholder="VD: Diệu Tâm, Thiện Quang..."
                className="w-full px-3.5 py-2 rounded-xl border border-[#DDD0BC] text-sm"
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

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[#DDD0BC] text-sm font-medium text-[#5C4938] cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-[#8C2318] hover:bg-[#731B12] text-white text-sm font-semibold cursor-pointer"
            >
              {saving ? 'Đang lưu...' : 'Lưu Quy Y'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function QuyYChucThoView({ selectedYear }) {
  const toast = useToast();
  const [subTab, setSubTab] = useState('longevity'); // 'longevity' | 'quy_y'

  // Longevity state
  const [milestone, setMilestone] = useState('exact');
  const [lonQ, setLonQ] = useState('');
  const [lonData, setLonData] = useState({ summary: {}, items: [], total: 0 });
  const [lonLoading, setLonLoading] = useState(true);

  // Quy Y state
  const [qyQ, setQyQ] = useState('');
  const [qyPage, setQyPage] = useState(1);
  const [qyData, setQyData] = useState({ items: [], total: 0, totalPages: 1, limit: 30 });
  const [qyLoading, setQyLoading] = useState(true);
  const [qyEditTarget, setQyEditTarget] = useState(null);
  const [qyPrintTarget, setQyPrintTarget] = useState(null);

  const loadLongevity = useCallback(async () => {
    setLonLoading(true);
    try {
      const res = await api.getLongevity({ year: selectedYear, milestone, q: lonQ });
      setLonData(res);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLonLoading(false);
    }
  }, [selectedYear, milestone, lonQ, toast]);

  const loadQuyY = useCallback(async () => {
    setQyLoading(true);
    try {
      const res = await api.listQuyY({ q: qyQ, page: qyPage, limit: 30 });
      setQyData(res);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setQyLoading(false);
    }
  }, [qyQ, qyPage, toast]);

  useEffect(() => {
    if (subTab === 'longevity') loadLongevity();
    else loadQuyY();
  }, [subTab, loadLongevity, loadQuyY]);

  const s = lonData.summary || {};

  return (
    <div className="space-y-5">
      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setSubTab('longevity')}
          className={`px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 cursor-pointer transition ${
            subTab === 'longevity'
              ? 'bg-[#8C2318] text-white shadow-xs'
              : 'bg-white border border-[#E5D7C3] text-[#5C4938] hover:bg-[#FAF4EA]'
          }`}
        >
          <Award className="w-4 h-4" />
          Danh Sách Mừng Thọ · Cầu Thọ ({selectedYear})
        </button>
        <button
          onClick={() => setSubTab('quy_y')}
          className={`px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 cursor-pointer transition ${
            subTab === 'quy_y'
              ? 'bg-[#8C2318] text-white shadow-xs'
              : 'bg-white border border-[#E5D7C3] text-[#5C4938] hover:bg-[#FAF4EA]'
          }`}
        >
          <BookHeart className="w-4 h-4" />
          Sổ Quy Y Tam Bảo & In Chứng Nhận
        </button>
      </div>

      {subTab === 'longevity' ? (
        <div className="space-y-4">
          {/* Milestone KPI chips */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
            {[
              { id: '70', label: 'Thất Tuần (70)', val: s.m70 },
              { id: '75', label: '75 Tuổi', val: s.m75 },
              { id: '80', label: 'Bát Tuần (80)', val: s.m80 },
              { id: '85', label: '85 Tuổi', val: s.m85 },
              { id: '90', label: 'Cửu Tuần (90)', val: s.m90 },
              { id: '95', label: '95 Tuổi', val: s.m95 },
              { id: '100', label: 'Bách Tuế (100+)', val: s.m100Plus },
            ].map((m) => (
              <button
                key={m.id}
                onClick={() => setMilestone(milestone === m.id ? 'exact' : m.id)}
                className={`p-3 rounded-xl border text-center transition cursor-pointer ${
                  milestone === m.id
                    ? 'bg-[#8C2318] text-white border-[#8C2318]'
                    : 'bg-white border-[#E8DFD1] hover:border-[#C48B28]'
                }`}
              >
                <p className={`text-[11px] font-medium ${milestone === m.id ? 'text-[#F5D693]' : 'text-[#7E6B5A]'}`}>
                  {m.label}
                </p>
                <p className="text-xl font-bold mt-0.5">{formatNumber(m.val)}</p>
              </button>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-[#E8DFD1] p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <Search className="w-4 h-4 text-[#9B8572] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={lonQ}
                  onChange={(e) => setLonQ(e.target.value)}
                  placeholder="Tìm cụ ông / cụ bà, địa chỉ..."
                  className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#DDD0BC] text-sm"
                />
              </div>
              <select
                value={milestone}
                onChange={(e) => setMilestone(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[#DDD0BC] bg-white text-xs font-semibold"
              >
                <option value="exact">Các tuổi tròn Mừng Thọ (70, 75, 80, 85, 90, 95, 100+)</option>
                <option value="all70">Tất cả các cụ từ 70 tuổi trở lên ({formatNumber(s.total70Plus)} vị)</option>
                <option value="70">Đúng 70 tuổi</option>
                <option value="75">Đúng 75 tuổi</option>
                <option value="80">Đúng 80 tuổi</option>
                <option value="85">Đúng 85 tuổi</option>
                <option value="90">Đúng 90 tuổi</option>
                <option value="95">Đúng 95 tuổi</option>
                <option value="100">Từ 100 tuổi trở lên</option>
              </select>
            </div>
            <button
              onClick={() => window.print()}
              className="px-4 py-2 rounded-xl bg-[#8C2318] hover:bg-[#731B12] text-white text-sm font-semibold flex items-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              In Danh Sách Mừng Thọ
            </button>
          </div>

          <div id="print-so-area" className="bg-white rounded-2xl border border-[#E8DFD1] shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 bg-[#FAF5EC] border-b border-[#EFE6D8] flex items-center justify-between">
              <h4 className="font-serif-vn font-bold text-sm text-[#7B1E14]">
                DANH SÁCH CHÚC THỌ · CẦU THỌ NĂM {selectedYear} ({lonData.yearCanChi}) — {formatNumber(lonData.total)} cụ
              </h4>
            </div>
            {/* Mobile Card View for Longevity (hidden when printing so A4 table prints cleanly) */}
            <div className="md:hidden print:hidden divide-y divide-[#EFE6D8]">
              {lonLoading ? (
                <div className="px-4 py-10 text-center text-sm text-[#857260]">Đang tải danh sách mừng thọ...</div>
              ) : lonData.items.length === 0 ? (
                <div className="px-4 py-10 text-center text-sm text-[#857260]">
                  Không có Phật tử nào trong nhóm tuổi này.
                </div>
              ) : (
                lonData.items.map((b, i) => (
                  <div key={b.id} className="p-3.5 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-[#2A1F1A] break-words">
                          <span className="text-[#9E8B78] font-normal mr-1">{i + 1}.</span>
                          {b.full_name}
                        </p>
                        {b.dharma_name && <p className="text-xs text-[#857260]">PD: {b.dharma_name}</p>}
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold text-xs shrink-0">
                        {b.age} tuổi
                      </span>
                    </div>
                    <p className="text-xs text-[#6E5B49]">
                      {b.gender} · SN {b.birth_year} ({b.can_chi})
                    </p>
                    <p className="text-xs text-[#5C4938] break-words">{b.address}</p>
                  </div>
                ))
              )}
            </div>

            {/* Desktop & Print Table View */}
            <div className="hidden md:block print:block overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#FCF9F4] text-[#5E4B3B] text-xs uppercase border-b border-[#EFE6D8]">
                  <tr>
                    <th className="px-3 py-2.5 text-center w-12">STT</th>
                    <th className="px-4 py-2.5">Họ & Tên Cụ Ông / Cụ Bà</th>
                    <th className="px-3 py-2.5 text-center">Giới</th>
                    <th className="px-3 py-2.5 text-center">Năm Sinh</th>
                    <th className="px-3 py-2.5 text-center">Tuổi ({selectedYear})</th>
                    <th className="px-3 py-2.5">Sanh Năm</th>
                    <th className="px-4 py-2.5">Địa Chỉ Gia Đình</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2EAE0]">
                  {lonLoading ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-[#857260]">
                        Đang tải danh sách mừng thọ...
                      </td>
                    </tr>
                  ) : lonData.items.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-[#857260]">
                        Không có Phật tử nào trong nhóm tuổi này.
                      </td>
                    </tr>
                  ) : (
                    lonData.items.map((b, i) => (
                      <tr key={b.id} className="hover:bg-[#FCF8F0]">
                        <td className="px-3 py-2.5 text-center text-[#8E7B68]">{i + 1}</td>
                        <td className="px-4 py-2.5 font-semibold text-[#2A1F1A]">
                          {b.full_name}
                          {b.dharma_name && <span className="text-xs font-normal text-[#857260]"> (PD: {b.dharma_name})</span>}
                        </td>
                        <td className="px-3 py-2.5 text-center text-xs">{b.gender}</td>
                        <td className="px-3 py-2.5 text-center text-xs">{b.birth_year}</td>
                        <td className="px-3 py-2.5 text-center">
                          <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold text-xs">
                            {b.age} tuổi
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-xs">{b.can_chi}</td>
                        <td className="px-4 py-2.5 text-xs text-[#5C4938]">{b.address}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-[#E8DFD1] p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[200px] max-w-md">
              <Search className="w-4 h-4 text-[#9B8572] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={qyQ}
                onChange={(e) => {
                  setQyQ(e.target.value);
                  setQyPage(1);
                }}
                placeholder="Tìm Phật tử, Pháp danh, Thầy Bổn Sư..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#DDD0BC] text-sm"
              />
            </div>
            <button
              onClick={() => setQyEditTarget({ isNew: true })}
              className="px-4 py-2 rounded-xl bg-[#8C2318] hover:bg-[#731B12] text-white text-sm font-semibold flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Ghi Nhận Quy Y Mới
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-[#E8DFD1] shadow-xs overflow-hidden">
            {/* Mobile Card View for Quy Y */}
            <div className="md:hidden divide-y divide-[#EFE6D8]">
              {qyLoading ? (
                <div className="px-4 py-10 text-center text-sm text-[#857260]">Đang tải sổ Quy Y...</div>
              ) : qyData.items.length === 0 ? (
                <div className="px-4 py-12 text-center text-sm text-[#857260]">
                  Chưa có Phật tử nào ghi nhận Pháp danh / Quy Y. Bấm <strong>“Ghi Nhận Quy Y Mới”</strong> để thêm.
                </div>
              ) : (
                qyData.items.map((b) => (
                  <div key={b.id} className="p-3.5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-[#2A1F1A] break-words">{b.full_name}</p>
                        <p className="text-xs text-[#857260]">
                          {b.gender} · SN {b.birth_year}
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
                        <span className="text-[#8E7B68]">Bổn Sư / Chùa: </span>
                        <strong>{b.quy_y_master || '—'}</strong> · {b.quy_y_temple || 'Chùa Chơn Giác'}
                      </p>
                    </div>
                    <p className="text-xs text-[#5C4938] break-words">{b.address}</p>
                    <div className="pt-2 border-t border-[#F4ECE0] flex justify-end gap-1.5">
                      <button
                        onClick={() => setQyPrintTarget(b)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#FAF2E3] text-[#8C2318] text-xs font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        In Chứng Nhận
                      </button>
                      <button
                        onClick={() => setQyEditTarget({ item: b })}
                        className="px-2.5 py-1.5 rounded-lg border border-[#E2D5C1] bg-white text-[#5C4938] text-xs font-medium flex items-center gap-1 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Sửa
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Desktop Table View for Quy Y */}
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
                  {qyLoading ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-[#857260]">
                        Đang tải sổ Quy Y...
                      </td>
                    </tr>
                  ) : qyData.items.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-12 text-center text-[#857260]">
                        Chưa có Phật tử nào ghi nhận Pháp danh / Quy Y. Bấm <strong>“Ghi Nhận Quy Y Mới”</strong> để chọn Phật tử và cấp Chứng Nhận Quy Y.
                      </td>
                    </tr>
                  ) : (
                    qyData.items.map((b) => (
                      <tr key={b.id} className="hover:bg-[#FCF8F0]">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#2A1F1A]">{b.full_name}</p>
                          <p className="text-xs text-[#857260]">
                            {b.gender} · SN {b.birth_year}
                          </p>
                        </td>
                        <td className="px-3 py-3 font-bold text-[#8C2318]">{b.dharma_name || '—'}</td>
                        <td className="px-3 py-3 text-xs">{b.quy_y_date || '—'}</td>
                        <td className="px-3 py-3 text-xs">
                          <div>{b.quy_y_master || '—'}</div>
                          <div className="text-[#857260]">{b.quy_y_temple || 'Chùa Chơn Giác'}</div>
                        </td>
                        <td className="px-4 py-3 text-xs text-[#5C4938]">{b.address}</td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <button
                            onClick={() => setQyPrintTarget(b)}
                            className="p-1.5 rounded-lg hover:bg-[#F3E9D8] text-[#8C2318] cursor-pointer"
                            title="In Chứng Nhận Quy Y"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setQyEditTarget({ item: b })}
                            className="p-1.5 rounded-lg hover:bg-[#F3E9D8] text-[#5C4938] ml-1 cursor-pointer"
                            title="Cập nhật"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <Pagination
              page={qyData.page || qyPage}
              totalPages={qyData.totalPages}
              total={qyData.total}
              limit={qyData.limit}
              onPageChange={setQyPage}
            />
          </div>
        </div>
      )}

      {qyEditTarget && (
        <QuyYEditModal
          buddhist={qyEditTarget.item || null}
          onClose={() => setQyEditTarget(null)}
          onSaved={() => {
            setQyEditTarget(null);
            loadQuyY();
          }}
        />
      )}

      {qyPrintTarget && <PrintQuyYModal buddhist={qyPrintTarget} onClose={() => setQyPrintTarget(null)} />}
    </div>
  );
}
