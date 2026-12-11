import React, { useState, useEffect, useCallback } from 'react';
import { Search, Plus, Pencil, Trash2, Home, Download, FilterX, Compass, Printer } from 'lucide-react';
import { api, formatNumber, saoBadgeClass } from '../api';
import Pagination from './Pagination';
import BuddhistFormModal from './BuddhistFormModal';
import HouseholdDetailModal from './HouseholdDetailModal';
import TuViModal from './TuViModal';
import BatchPrintModal from './BatchPrintModal';
import { useToast } from './ToastProvider';

const SAO_OPTIONS = [
  'La Hầu',
  'Kế Đô',
  'Thái Bạch',
  'Thổ Tú',
  'Thủy Diệu',
  'Vân Hớn',
  'Thái Dương',
  'Thái Âm',
  'Mộc Đức',
  'Cúng Căn',
  'Không Có',
];

export default function BuddhistsView({
  selectedYear,
  initialFilter,
  refreshKey,
  onDataChanged,
}) {
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [gender, setGender] = useState('');
  const [sao, setSao] = useState(initialFilter?.sao || '');
  const [severity, setSeverity] = useState(initialFilter?.severity || '');
  const [ritual, setRitual] = useState('all');
  const [page, setPage] = useState(1);

  const [result, setResult] = useState({ items: [], total: 0, totalPages: 1, limit: 30 });
  const [loading, setLoading] = useState(true);
  const [formModal, setFormModal] = useState(null);
  const [householdDetailId, setHouseholdDetailId] = useState(null);
  const [tuViTarget, setTuViTarget] = useState(null);
  const [printBySaoOpen, setPrintBySaoOpen] = useState(false);

  useEffect(() => {
    if (initialFilter) {
      setSao(initialFilter.sao || '');
      setSeverity(initialFilter.severity || '');
      setPage(1);
    }
  }, [initialFilter]);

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
      const res = await api.listBuddhists({
        q: debouncedQuery,
        gender,
        sao,
        severity,
        ritual,
        year: selectedYear,
        page,
        limit: 30,
      });
      setResult(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, gender, sao, severity, ritual, selectedYear, page]);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  async function handleDelete(item) {
    if (!window.confirm(`Bạn có chắc muốn xóa Phật tử "${item.full_name}"?`)) return;
    try {
      await api.deleteBuddhist(item.id);
      toast.success(`Đã xóa Phật tử "${item.full_name}".`);
      load();
      onDataChanged?.();
    } catch (err) {
      toast.error(err.message);
    }
  }

  const hasFilters = Boolean(query || gender || sao || severity || ritual !== 'all');

  function clearFilters() {
    setQuery('');
    setDebouncedQuery('');
    setGender('');
    setSao('');
    setSeverity('');
    setRitual('all');
    setPage(1);
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white rounded-2xl border border-[#E8DFD1] p-4 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row gap-2.5 lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#9B8572] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm họ tên, pháp danh, địa chỉ, năm sinh (có/không dấu)..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#DDD0BC] bg-[#FDFBF8] text-sm focus:outline-none focus:ring-2 focus:ring-[#8C2318]/25 focus:border-[#8C2318]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setPrintBySaoOpen(true)}
              className="px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
              title="In danh sách tổng hợp đọc sớ theo bộ lọc Sao hiện tại"
            >
              <Printer className="w-4 h-4" />
              In Sớ theo Sao
            </button>
            <a
              href={`/api/export/csv?type=buddhists&year=${selectedYear}`}
              className="px-3.5 py-2 rounded-xl border border-[#DDD0BC] hover:bg-[#FAF5EC] text-[#5C4938] text-sm font-medium flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              Xuất Excel ({selectedYear})
            </a>
            <button
              onClick={() => setFormModal({ mode: 'add' })}
              className="px-4 py-2 rounded-xl bg-[#8C2318] hover:bg-[#731B12] text-white text-sm font-semibold flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Thêm Phật Tử
            </button>
          </div>
        </div>

        {/* Filter Row */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={sao}
            onChange={(e) => {
              setSao(e.target.value);
              setPage(1);
            }}
            className="px-3 py-1.5 rounded-xl border border-[#DDD0BC] bg-white text-xs font-medium text-[#4A3B32]"
          >
            <option value="">Tất cả các Sao</option>
            {SAO_OPTIONS.map((s) => (
              <option key={s} value={s}>
                Sao {s}
              </option>
            ))}
          </select>

          <select
            value={severity}
            onChange={(e) => {
              setSeverity(e.target.value);
              setPage(1);
            }}
            className="px-3 py-1.5 rounded-xl border border-[#DDD0BC] bg-white text-xs font-medium text-[#4A3B32]"
          >
            <option value="">Nhóm đặc biệt (tất cả)</option>
            <option value="bad">Sao Hạn Nặng (La Hầu, Kế Đô, Thái Bạch)</option>
            <option value="good">Sao Tốt (Thái Dương, Thái Âm, Mộc Đức)</option>
            <option value="cungcan">Cúng Căn (3, 6, 9, 12 tuổi)</option>
            <option value="tamtai">Phạm Tam Tai</option>
            <option value="cautho">Cầu Thọ (từ 70 tuổi)</option>
          </select>

          <select
            value={gender}
            onChange={(e) => {
              setGender(e.target.value);
              setPage(1);
            }}
            className="px-3 py-1.5 rounded-xl border border-[#DDD0BC] bg-white text-xs font-medium text-[#4A3B32]"
          >
            <option value="">Nam & Nữ</option>
            <option value="Nam">Nam</option>
            <option value="Nữ">Nữ</option>
          </select>

          <select
            value={ritual}
            onChange={(e) => {
              setRitual(e.target.value);
              setPage(1);
            }}
            className="px-3 py-1.5 rounded-xl border border-[#DDD0BC] bg-white text-xs font-medium text-[#4A3B32]"
          >
            <option value="all">Tất cả lễ</option>
            <option value="cung_sao">Đăng ký Cúng Sao</option>
            <option value="cau_an">Đăng ký Cầu An</option>
          </select>

          {hasFilters && (
            <button
              onClick={clearFilters}
              className="px-3 py-1.5 rounded-xl bg-[#F4EBE0] hover:bg-[#EBDCC9] text-xs font-medium text-[#6B4F35] flex items-center gap-1 cursor-pointer"
            >
              <FilterX className="w-3.5 h-3.5" />
              Xóa bộ lọc
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-[#E8DFD1] shadow-xs overflow-hidden">
        <div className="px-4 py-3 border-b border-[#EFE6D8] text-xs text-[#7E6B5A]">
          Tổng số phù hợp: <strong className="text-[#2A1F1A]">{formatNumber(result.total)}</strong> Phật tử · Đang tính Sao Hạn cho năm{' '}
          <strong className="text-[#8C2318]">{selectedYear}</strong>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#FAF5EC] text-[#5E4B3B] text-xs uppercase border-b border-[#EFE6D8]">
              <tr>
                <th className="px-4 py-3">Họ & Tên</th>
                <th className="px-4 py-3">Địa chỉ hộ</th>
                <th className="px-3 py-3 text-center">Giới</th>
                <th className="px-3 py-3 text-center">Tuổi ({selectedYear})</th>
                <th className="px-3 py-3">Sanh Năm</th>
                <th className="px-3 py-3">Sao</th>
                <th className="px-3 py-3">Hạn</th>
                <th className="px-3 py-3">Tháng Kỵ</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2EAE0]">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-[#857260]">
                    Đang tải danh sách Phật tử...
                  </td>
                </tr>
              ) : result.items.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-[#857260]">
                    Không có Phật tử nào khớp với bộ lọc hiện tại.
                  </td>
                </tr>
              ) : (
                result.items.map((b) => (
                  <tr key={b.id} className="hover:bg-[#FCF8F0] transition">
                    <td className="px-4 py-2.5">
                      <p className="font-semibold text-[#2A1F1A]">{b.full_name}</p>
                      <div className="flex items-center gap-1.5 text-[11px] text-[#857260]">
                        <span>SN {b.birth_year}</span>
                        {b.dharma_name && <span>· PD: {b.dharma_name}</span>}
                        {b.relation && <span>· {b.relation}</span>}
                      </div>
                    </td>
                    <td className="px-4 py-2.5 max-w-[260px]">
                      <button
                        onClick={() => setHouseholdDetailId(b.household_id)}
                        className="text-left text-xs text-[#6B4E35] hover:text-[#8C2318] hover:underline flex items-start gap-1 cursor-pointer"
                        title="Mở chi tiết hộ gia đình & In Sớ"
                      >
                        <Home className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[#B08344]" />
                        <span className="line-clamp-2">{b.address}</span>
                      </button>
                    </td>
                    <td className="px-3 py-2.5 text-center text-xs">{b.gender}</td>
                    <td className="px-3 py-2.5 text-center font-bold text-[#2A1F1A]">{b.age}</td>
                    <td className="px-3 py-2.5 text-xs text-[#5B493A] whitespace-nowrap">{b.can_chi}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border ${saoBadgeClass(
                          b.sao_level
                        )}`}
                      >
                        {b.sao}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-[#4A3B32] whitespace-nowrap">{b.han}</td>
                    <td className="px-3 py-2.5 text-xs text-[#6E5B49]">{b.thang_ky}</td>
                    <td className="px-4 py-2.5 text-right whitespace-nowrap">
                      <button
                        onClick={() => setTuViTarget(b)}
                        className="p-1.5 rounded-lg hover:bg-[#FAF2E3] text-[#A86F1B] cursor-pointer"
                        title="Xem Tử Vi & Lá Số 12 Cung"
                      >
                        <Compass className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setFormModal({ mode: 'edit', item: b })}
                        className="p-1.5 rounded-lg hover:bg-[#F3E9D8] text-[#5C4938] cursor-pointer ml-1"
                        title="Sửa thông tin"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(b)}
                        className="p-1.5 rounded-lg hover:bg-red-50 text-red-600 cursor-pointer ml-1"
                        title="Xóa Phật tử"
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
        <BuddhistFormModal
          buddhist={formModal.mode === 'edit' ? formModal.item : null}
          selectedYear={selectedYear}
          onClose={() => setFormModal(null)}
          onSaved={() => {
            setFormModal(null);
            load();
            onDataChanged?.();
          }}
        />
      )}

      {householdDetailId && (
        <HouseholdDetailModal
          householdId={householdDetailId}
          selectedYear={selectedYear}
          onClose={() => setHouseholdDetailId(null)}
          onChanged={() => {
            load();
            onDataChanged?.();
          }}
        />
      )}

      {tuViTarget && (
        <TuViModal
          buddhist={tuViTarget}
          selectedYear={selectedYear}
          onClose={() => setTuViTarget(null)}
        />
      )}

      {printBySaoOpen && (
        <BatchPrintModal
          mode="by_sao"
          sao={sao}
          severity={severity || (!sao ? 'bad' : '')}
          year={selectedYear}
          onClose={() => setPrintBySaoOpen(false)}
        />
      )}
    </div>
  );
}
