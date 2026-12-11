import React, { useState, useEffect, useCallback } from 'react';
import { Search, Plus, Pencil, Trash2, Download, Printer, Flame } from 'lucide-react';
import { api, formatNumber } from '../api';
import Pagination from './Pagination';
import CauSieuFormModal from './CauSieuFormModal';
import PrintSoModal from './PrintSoModal';
import { useToast } from './ToastProvider';

export default function CauSieuView({ selectedYear, yearCanChi, refreshKey, onDataChanged }) {
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [occasion, setOccasion] = useState('');
  const [filterYear, setFilterYear] = useState('');
  const [page, setPage] = useState(1);

  const [result, setResult] = useState({ items: [], total: 0, totalPages: 1, limit: 30 });
  const [loading, setLoading] = useState(true);
  const [formModal, setFormModal] = useState(null);
  const [printRecord, setPrintRecord] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQuery(query);
      setPage(1);
    }, 250);
    return () => clearTimeout(t);
  }, [query]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.listCauSieu({
        q: debouncedQuery,
        occasion,
        year: filterYear,
        page,
        limit: 30,
      });
      setResult(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, occasion, filterYear, page]);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  async function handleDelete(item) {
    if (!window.confirm(`Xóa hồ sơ Cầu Siêu của Hương Linh "${item.deceased_name}"?`)) return;
    try {
      await api.deleteCauSieu(item.id);
      toast.success(`Đã xóa hồ sơ Cầu Siêu "${item.deceased_name}".`);
      load();
      onDataChanged?.();
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-[#E8DFD1] p-4 shadow-xs flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
        <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#9B8572] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm tên Hương Linh, pháp danh, tín chủ, địa chỉ..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#DDD0BC] bg-[#FDFBF8] text-sm focus:outline-none focus:ring-2 focus:ring-[#8C2318]/25 focus:border-[#8C2318]"
            />
          </div>

          <select
            value={occasion}
            onChange={(e) => {
              setOccasion(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl border border-[#DDD0BC] bg-white text-sm text-[#4A3B32]"
          >
            <option value="">Tất cả dịp lễ</option>
            <option value="Đầu năm">Đầu năm</option>
            <option value="Vu Lan (Rằm tháng 7)">Vu Lan (Rằm tháng 7)</option>
            <option value="Rằm / Mùng Một">Rằm / Mùng Một</option>
            <option value="Tuần thất / Chung thất">Tuần thất / Chung thất</option>
            <option value="Lễ Giỗ">Lễ Giỗ</option>
            <option value="Cửu Huyền Thất Tổ">Cửu Huyền Thất Tổ</option>
          </select>

          <select
            value={filterYear}
            onChange={(e) => {
              setFilterYear(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl border border-[#DDD0BC] bg-white text-sm text-[#4A3B32]"
          >
            <option value="">Tất cả các năm</option>
            <option value="2027">Năm 2027</option>
            <option value="2026">Năm 2026</option>
            <option value="2025">Năm 2025</option>
          </select>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <a
            href={`/api/export/csv?type=cau_sieu&year=${selectedYear}`}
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
            Thêm Hồ Sơ Cầu Siêu
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#E8DFD1] shadow-xs overflow-hidden">
        <div className="px-4 py-3 border-b border-[#EFE6D8] text-xs text-[#7E6B5A]">
          Tổng số hồ sơ Cầu Siêu: <strong className="text-[#2A1F1A]">{formatNumber(result.total)}</strong> Hương Linh
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden divide-y divide-[#EFE6D8]">
          {loading ? (
            <div className="px-4 py-10 text-center text-sm text-[#857260]">
              Đang tải danh sách Cầu Siêu...
            </div>
          ) : result.items.length === 0 ? (
            <div className="px-4 py-12 text-center">
              <div className="mx-auto w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mb-3">
                <Flame className="w-6 h-6" />
              </div>
              <p className="font-semibold text-[#3B2E26]">Chưa có hồ sơ Cầu Siêu nào</p>
              <p className="text-xs text-[#857260] mt-1">
                Bấm <strong>“Thêm Hồ Sơ Cầu Siêu”</strong> để ghi sổ Hương Linh.
              </p>
            </div>
          ) : (
            result.items.map((cs) => (
              <div key={cs.id} className="p-3.5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-[#2A1F1A] break-words">{cs.deceased_name}</p>
                    <p className="text-xs text-[#857260] mt-0.5">
                      {[cs.dharma_name && `PD: ${cs.dharma_name}`, cs.gender, cs.relation]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-purple-50 text-purple-700 border border-purple-200 shrink-0">
                    {cs.ritual_occasion} · {cs.ritual_year}
                  </span>
                </div>
                <div className="text-xs text-[#4A3B32] flex flex-wrap gap-x-3 gap-y-1 bg-[#FAF6EE] rounded-lg px-2.5 py-2">
                  <span>
                    Sinh–Mất: <strong>{cs.birth_year || '?'} – {cs.death_year || '?'}</strong>
                  </span>
                  {cs.age_at_death && <span>Hưởng thọ: <strong>{cs.age_at_death} tuổi</strong></span>}
                  {cs.death_date_lunar && <span>Ngày mất ÂL: <strong>{cs.death_date_lunar}</strong></span>}
                </div>
                <div className="text-xs text-[#6E5B49]">
                  <p>
                    Tín chủ: <strong className="text-[#3B2E26]">{cs.petitioner_name || cs.household_head || '—'}</strong>
                  </p>
                  <p className="break-words">{cs.address || cs.household_address || '—'}</p>
                </div>
                <div className="pt-2 border-t border-[#F4ECE0] flex justify-end gap-1.5">
                  <button
                    onClick={() => setPrintRecord(cs)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#FAF2E3] text-[#8C2318] text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    In Sớ
                  </button>
                  <button
                    onClick={() => setFormModal({ mode: 'edit', item: cs })}
                    className="px-2.5 py-1.5 rounded-lg border border-[#E2D5C1] bg-white text-[#5C4938] text-xs font-medium flex items-center gap-1 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Sửa
                  </button>
                  <button
                    onClick={() => handleDelete(cs)}
                    className="p-1.5 rounded-lg border border-red-200 bg-red-50/50 text-red-600 cursor-pointer"
                    title="Xóa"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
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
                <th className="px-4 py-3">Họ Tên Hương Linh</th>
                <th className="px-3 py-3">Sinh – Mất / Hưởng thọ</th>
                <th className="px-3 py-3">Ngày mất ÂL</th>
                <th className="px-4 py-3">Tín chủ & Địa chỉ</th>
                <th className="px-3 py-3">Dịp lễ</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2EAE0]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-[#857260]">
                    Đang tải danh sách Cầu Siêu...
                  </td>
                </tr>
              ) : result.items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-14 text-center">
                    <div className="mx-auto w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mb-3">
                      <Flame className="w-6 h-6" />
                    </div>
                    <p className="font-semibold text-[#3B2E26]">Chưa có hồ sơ Cầu Siêu nào</p>
                    <p className="text-xs text-[#857260] mt-1 max-w-md mx-auto">
                      Các file Access gốc chủ yếu lưu danh sách Cúng Sao / Cầu An. Bạn có thể bấm <strong>“Thêm Hồ Sơ Cầu Siêu”</strong> tại đây hoặc thêm trực tiếp trong từng Hộ Gia Đình.
                    </p>
                  </td>
                </tr>
              ) : (
                result.items.map((cs) => (
                  <tr key={cs.id} className="hover:bg-[#FCF8F0] transition">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#2A1F1A]">{cs.deceased_name}</p>
                      <p className="text-xs text-[#857260]">
                        {[cs.dharma_name && `PD: ${cs.dharma_name}`, cs.gender, cs.relation]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </td>
                    <td className="px-3 py-3 text-xs text-[#4A3B32]">
                      <div>
                        {cs.birth_year || '?'} – {cs.death_year || '?'}
                      </div>
                      {cs.age_at_death && (
                        <div className="text-[#857260]">Hưởng thọ {cs.age_at_death} tuổi</div>
                      )}
                    </td>
                    <td className="px-3 py-3 text-xs font-medium text-[#5C4938]">
                      {cs.death_date_lunar || '—'}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-xs font-semibold text-[#3B2E26]">{cs.petitioner_name || cs.household_head || '—'}</p>
                      <p className="text-xs text-[#857260] line-clamp-1">{cs.address || cs.household_address || '—'}</p>
                    </td>
                    <td className="px-3 py-3">
                      <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-50 text-purple-700 border border-purple-200">
                        {cs.ritual_occasion} · {cs.ritual_year}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        onClick={() => setPrintRecord(cs)}
                        className="p-1.5 rounded-lg hover:bg-[#F3E9D8] text-[#8C2318] cursor-pointer"
                        title="In Sớ Cầu Siêu"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setFormModal({ mode: 'edit', item: cs })}
                        className="p-1.5 rounded-lg hover:bg-[#F3E9D8] text-[#5C4938] cursor-pointer ml-1"
                        title="Sửa"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(cs)}
                        className="p-1.5 rounded-lg hover:bg-red-50 text-red-600 cursor-pointer ml-1"
                        title="Xóa"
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
          page={result.page || page}
          totalPages={result.totalPages}
          total={result.total}
          limit={result.limit}
          onPageChange={setPage}
        />
      </div>

      {formModal && (
        <CauSieuFormModal
          record={formModal.mode === 'edit' ? formModal.item : null}
          selectedYear={selectedYear}
          onClose={() => setFormModal(null)}
          onSaved={() => {
            setFormModal(null);
            load();
            onDataChanged?.();
          }}
        />
      )}

      {printRecord && (
        <PrintSoModal
          mode="cau_sieu"
          year={printRecord.ritual_year || selectedYear}
          yearCanChi={yearCanChi}
          household={{
            address: printRecord.address || printRecord.household_address || '',
            head_name: printRecord.petitioner_name || printRecord.household_head || '',
          }}
          members={[]}
          cauSieu={[printRecord]}
          onClose={() => setPrintRecord(null)}
        />
      )}
    </div>
  );
}
