import React, { useState, useEffect, useCallback } from 'react';
import { Search, Plus, Users, Flame, MapPin, Phone, Eye, Pencil, Trash2, Copy, Printer, QrCode } from 'lucide-react';
import { api, formatNumber } from '../api';
import Pagination from './Pagination';
import HouseholdFormModal from './HouseholdFormModal';
import HouseholdDetailModal from './HouseholdDetailModal';
import DuplicateHouseholdsModal from './DuplicateHouseholdsModal';
import BatchPrintModal from './BatchPrintModal';
import QrCodeModal from './QrCodeModal';
import { useToast } from './ToastProvider';

export default function HouseholdsView({ selectedYear, initialDetailId, refreshKey, onDataChanged }) {
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [ritual, setRitual] = useState('all');
  const [source, setSource] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ items: [], total: 0, totalPages: 1, limit: 25 });
  const [loading, setLoading] = useState(true);
  const [dupCount, setDupCount] = useState(0);

  const [formModal, setFormModal] = useState(null); // null | { mode: 'add' } | { mode: 'edit', item }
  const [detailId, setDetailId] = useState(initialDetailId?.id || null);
  const [showDuplicates, setShowDuplicates] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [batchPrintOpen, setBatchPrintOpen] = useState(false);
  const [qrHouseholdId, setQrHouseholdId] = useState(null);

  useEffect(() => {
    if (initialDetailId?.id) {
      setDetailId(initialDetailId.id);
    }
  }, [initialDetailId]);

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
      const res = await api.listHouseholds({
        q: debouncedQuery,
        ritual,
        source,
        year: selectedYear,
        page,
        limit: 25,
      });
      setResult(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, ritual, source, selectedYear, page]);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  useEffect(() => {
    api
      .listDuplicateHouseholds({ mode: 'address' })
      .then((res) => setDupCount(res.counts?.address || 0))
      .catch(() => {});
  }, [refreshKey]);

  async function handleDelete(item) {
    if (
      !window.confirm(
        `Xóa hộ gia đình "${item.address}" (${item.member_count} Phật tử)? Thao tác không thể hoàn tác.`
      )
    ) {
      return;
    }
    try {
      await api.deleteHousehold(item.id);
      toast.success(`Đã xóa hộ gia đình "${item.address}".`);
      load();
      onDataChanged?.();
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white rounded-2xl border border-[#E8DFD1] p-4 shadow-xs flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
        <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#9B8572] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm địa chỉ, tên gia chủ, tên thành viên, SĐT..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#DDD0BC] bg-[#FDFBF8] text-sm focus:outline-none focus:ring-2 focus:ring-[#8C2318]/25 focus:border-[#8C2318]"
            />
          </div>

          <select
            value={ritual}
            onChange={(e) => {
              setRitual(e.target.value);
              setPage(1);
            }}
            className="px-3.5 py-2 rounded-xl border border-[#DDD0BC] bg-white text-sm text-[#4A3B32] focus:outline-none focus:border-[#8C2318]"
          >
            <option value="all">Tất cả loại lễ</option>
            <option value="cung_sao">Đăng ký Cúng Sao</option>
            <option value="cau_an">Đăng ký Cầu An</option>
            <option value="cau_sieu">Có Cầu Siêu</option>
          </select>

          <select
            value={source}
            onChange={(e) => {
              setSource(e.target.value);
              setPage(1);
            }}
            className="px-3.5 py-2 rounded-xl border border-[#DDD0BC] bg-white text-sm text-[#4A3B32] focus:outline-none focus:border-[#8C2318]"
          >
            <option value="">Tất cả nguồn file</option>
            <option value="2026 (Chính)">Access 2026 (Chính)</option>
            <option value="2026 (Bản 2)">Access 2026 (Bản 2)</option>
            <option value="2025">Access 2025</option>
            <option value="Nhập mới">Nhập mới trên web</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {selectedIds.length > 0 && (
            <button
              onClick={() => setBatchPrintOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-[#C48B28] hover:bg-[#AE781E] text-white text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              In Sớ đã chọn ({selectedIds.length})
            </button>
          )}
          <button
            onClick={() => setShowDuplicates(true)}
            className="px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Copy className="w-4 h-4" />
            Lọc trùng địa chỉ / số nhà
            {dupCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-[#8C2318] text-white text-[11px] font-bold">
                {dupCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setFormModal({ mode: 'add' })}
            className="px-4 py-2 rounded-xl bg-[#8C2318] hover:bg-[#731B12] text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Thêm Hộ Gia Đình
          </button>
        </div>
      </div>

      {/* List Container */}
      <div className="bg-white rounded-2xl border border-[#E8DFD1] shadow-xs overflow-hidden">
        <div className="px-4 py-3 border-b border-[#EFE6D8] flex flex-wrap items-center justify-between gap-2 text-xs text-[#7E6B5A]">
          <span>
            Tìm thấy <strong className="text-[#2A1F1A]">{formatNumber(result.total)}</strong> hộ gia đình
            <span className="hidden sm:inline"> (nhấn vào hộ để xem từng Phật tử, tra Sao Hạn & In Sớ)</span>
          </span>
          {/* Mobile Select-All toggle */}
          {result.items.length > 0 && (
            <label className="md:hidden inline-flex items-center gap-1.5 font-semibold text-[#5C4938] cursor-pointer">
              <input
                type="checkbox"
                checked={result.items.every((item) => selectedIds.includes(item.id))}
                onChange={(e) => {
                  if (e.target.checked) {
                    setSelectedIds((prev) => [...new Set([...prev, ...result.items.map((x) => x.id)])]);
                  } else {
                    const pageIds = new Set(result.items.map((x) => x.id));
                    setSelectedIds((prev) => prev.filter((id) => !pageIds.has(id)));
                  }
                }}
                className="w-4 h-4 accent-[#8C2318]"
              />
              Chọn cả trang
            </label>
          )}
        </div>

        {/* Mobile Card View (Zero Horizontal Scroll!) */}
        <div className="md:hidden divide-y divide-[#EFE6D8]">
          {loading ? (
            <div className="px-4 py-10 text-center text-sm text-[#857260]">
              Đang tải danh sách hộ gia đình...
            </div>
          ) : result.items.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-[#857260]">
              Không tìm thấy hộ gia đình nào phù hợp.
            </div>
          ) : (
            result.items.map((h) => (
              <div
                key={h.id}
                onClick={() => setDetailId(h.id)}
                className="p-3.5 hover:bg-[#FCF8F0] active:bg-[#FAF4E8] transition space-y-2.5 cursor-pointer"
              >
                {/* Row 1: Checkbox + Address + Member count */}
                <div className="flex items-start gap-2.5">
                  <div className="pt-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(h.id)}
                      onChange={(e) => {
                        if (e.target.checked) setSelectedIds((prev) => [...prev, h.id]);
                        else setSelectedIds((prev) => prev.filter((id) => id !== h.id));
                      }}
                      className="w-4 h-4 accent-[#8C2318] cursor-pointer"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-bold text-sm text-[#2A1F1A] leading-snug break-words flex items-start gap-1.5">
                        <MapPin className="w-4 h-4 text-[#A86F1B] mt-0.5 shrink-0" />
                        <span>{h.address}</span>
                      </p>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FAF2E3] text-[#7D4F11] text-xs font-bold">
                          <Users className="w-3 h-3" />
                          {h.member_count}
                        </span>
                        {h.cau_sieu_count > 0 && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 text-xs font-bold">
                            <Flame className="w-3 h-3" />
                            {h.cau_sieu_count}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Row 2: Head name, Phone, Source */}
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6E5B49]">
                      <span>
                        Gia chủ: <strong className="text-[#3B2E26]">{h.head_name || '—'}</strong>
                      </span>
                      {h.phone && (
                        <a
                          href={`tel:${h.phone}`}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 text-[#8C2318] font-medium"
                        >
                          <Phone className="w-3 h-3" />
                          {h.phone}
                        </a>
                      )}
                      {h.source_files && (
                        <span className="text-[11px] text-[#8E7B68]">Nguồn: {h.source_files}</span>
                      )}
                    </div>

                    {h.notes && <p className="text-xs text-[#8D7A67] mt-1 line-clamp-2">{h.notes}</p>}

                    {/* Row 3: Ritual & Year Status Badges */}
                    <div className="mt-2 flex flex-wrap gap-1">
                      {Boolean(h.register_cung_sao) && (
                        <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-medium">
                          Cúng Sao
                        </span>
                      )}
                      {Boolean(h.register_cau_an) && (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-medium">
                          Cầu An
                        </span>
                      )}
                      {(Boolean(h.register_cau_sieu) || h.cau_sieu_count > 0) && (
                        <span className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200 text-[11px] font-medium">
                          Cầu Siêu
                        </span>
                      )}
                      {Boolean(h.year_paid) && (
                        <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200 text-[11px] font-semibold">
                          ✓ Đã công đức
                        </span>
                      )}
                      {Boolean(h.year_so_printed) && (
                        <span className="px-2 py-0.5 rounded-md bg-sky-50 text-sky-800 border border-sky-200 text-[11px] font-semibold">
                          ✓ Đã in sớ
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Row 4: Action Buttons */}
                <div
                  className="pt-2 border-t border-[#F4ECE0] flex items-center justify-between gap-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    onClick={() => setDetailId(h.id)}
                    className="flex-1 py-1.5 px-3 rounded-lg bg-[#FAF2E3] hover:bg-[#F3E5CA] text-[#8C2318] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Xem chi tiết & In Sớ
                  </button>
                  <button
                    onClick={() => setQrHouseholdId(h.id)}
                    className="p-2 rounded-lg border border-amber-200 bg-amber-50 text-[#A86F1B] cursor-pointer"
                    title="Mã QR"
                  >
                    <QrCode className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setFormModal({ mode: 'edit', item: h })}
                    className="p-2 rounded-lg border border-[#E5D7C3] bg-white text-[#5C4938] cursor-pointer"
                    title="Sửa hộ"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(h)}
                    className="p-2 rounded-lg border border-red-200 bg-red-50/50 text-red-600 cursor-pointer"
                    title="Xóa hộ"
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
                <th className="px-3 py-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={
                      result.items.length > 0 && result.items.every((item) => selectedIds.includes(item.id))
                    }
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedIds((prev) => [...new Set([...prev, ...result.items.map((x) => x.id)])]);
                      } else {
                        const pageIds = new Set(result.items.map((x) => x.id));
                        setSelectedIds((prev) => prev.filter((id) => !pageIds.has(id)));
                      }
                    }}
                    className="w-4 h-4 accent-[#8C2318] cursor-pointer"
                    title="Chọn tất cả hộ trên trang này để in sớ hàng loạt"
                  />
                </th>
                <th className="px-4 py-3">Địa chỉ hộ gia đình</th>
                <th className="px-4 py-3">Gia chủ & SĐT</th>
                <th className="px-4 py-3 text-center">Thành viên</th>
                <th className="px-4 py-3">Lễ & Trạng thái ({selectedYear})</th>
                <th className="px-4 py-3">Nguồn dữ liệu</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2EAE0]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-[#857260]">
                    Đang tải danh sách hộ gia đình...
                  </td>
                </tr>
              ) : result.items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-[#857260]">
                    Không tìm thấy hộ gia đình nào phù hợp.
                  </td>
                </tr>
              ) : (
                result.items.map((h) => (
                  <tr
                    key={h.id}
                    onClick={() => setDetailId(h.id)}
                    className="hover:bg-[#FCF8F0] transition cursor-pointer"
                  >
                    <td className="px-3 py-3 text-center" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(h.id)}
                        onChange={(e) => {
                          if (e.target.checked) setSelectedIds((prev) => [...prev, h.id]);
                          else setSelectedIds((prev) => prev.filter((id) => id !== h.id));
                        }}
                        className="w-4 h-4 accent-[#8C2318] cursor-pointer"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-start gap-2">
                        <MapPin className="w-4 h-4 text-[#A86F1B] mt-0.5 shrink-0" />
                        <div>
                          <p className="font-semibold text-[#2A1F1A]">{h.address}</p>
                          {h.notes && <p className="text-xs text-[#8D7A67] mt-0.5 line-clamp-1">{h.notes}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#3B2E26]">{h.head_name || '—'}</p>
                      {h.phone && (
                        <p className="text-xs text-[#7E6B5A] flex items-center gap-1 mt-0.5">
                          <Phone className="w-3 h-3" />
                          {h.phone}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="inline-flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FAF2E3] text-[#7D4F11] text-xs font-semibold">
                          <Users className="w-3 h-3" />
                          {h.member_count}
                        </span>
                        {h.cau_sieu_count > 0 && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 text-xs font-semibold">
                            <Flame className="w-3 h-3" />
                            {h.cau_sieu_count}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {Boolean(h.register_cung_sao) && (
                          <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-medium">
                            Cúng Sao
                          </span>
                        )}
                        {Boolean(h.register_cau_an) && (
                          <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-medium">
                            Cầu An
                          </span>
                        )}
                        {(Boolean(h.register_cau_sieu) || h.cau_sieu_count > 0) && (
                          <span className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200 text-[11px] font-medium">
                            Cầu Siêu
                          </span>
                        )}
                        {Boolean(h.year_paid) && (
                          <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200 text-[11px] font-semibold">
                            ✓ Đã công đức
                          </span>
                        )}
                        {Boolean(h.year_so_printed) && (
                          <span className="px-2 py-0.5 rounded-md bg-sky-50 text-sky-800 border border-sky-200 text-[11px] font-semibold">
                            ✓ Đã in sớ
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#7A6856]">{h.source_files || '—'}</td>
                    <td
                      className="px-4 py-3 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        onClick={() => setQrHouseholdId(h.id)}
                        className="p-1.5 rounded-lg hover:bg-[#FAF2E3] text-[#A86F1B] cursor-pointer"
                        title="Mã QR tra cứu cho Phật tử"
                      >
                        <QrCode className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDetailId(h.id)}
                        className="p-1.5 rounded-lg hover:bg-[#F3E9D8] text-[#8C2318] cursor-pointer ml-1"
                        title="Xem chi tiết & In Sớ"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setFormModal({ mode: 'edit', item: h })}
                        className="p-1.5 rounded-lg hover:bg-[#F3E9D8] text-[#5C4938] cursor-pointer ml-1"
                        title="Sửa hộ"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(h)}
                        className="p-1.5 rounded-lg hover:bg-red-50 text-red-600 cursor-pointer ml-1"
                        title="Xóa hộ"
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
        <HouseholdFormModal
          household={formModal.mode === 'edit' ? formModal.item : null}
          onClose={() => setFormModal(null)}
          onSelectExisting={(existingId) => {
            setFormModal(null);
            setDetailId(existingId);
          }}
          onSaved={(saved) => {
            setFormModal(null);
            load();
            onDataChanged?.();
            if (formModal.mode === 'add' && saved?.id) {
              setDetailId(saved.id);
            }
          }}
        />
      )}

      {showDuplicates && (
        <DuplicateHouseholdsModal
          selectedYear={selectedYear}
          onClose={() => setShowDuplicates(false)}
          onOpenHousehold={(id) => setDetailId(id)}
          onMerged={() => {
            load();
            onDataChanged?.();
          }}
        />
      )}

      {detailId && (
        <HouseholdDetailModal
          householdId={detailId}
          selectedYear={selectedYear}
          onClose={() => setDetailId(null)}
          onChanged={() => {
            load();
            onDataChanged?.();
          }}
        />
      )}

      {batchPrintOpen && selectedIds.length > 0 && (
        <BatchPrintModal
          mode="households"
          householdIds={selectedIds}
          year={selectedYear}
          onClose={() => setBatchPrintOpen(false)}
          onPrinted={() => {
            setSelectedIds([]);
            load();
            onDataChanged?.();
          }}
        />
      )}

      {qrHouseholdId && <QrCodeModal householdId={qrHouseholdId} onClose={() => setQrHouseholdId(null)} />}
    </div>
  );
}
