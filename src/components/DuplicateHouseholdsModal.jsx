import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  Search,
  Copy,
  GitMerge,
  Eye,
  Users,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { api } from '../api';
import { useToast } from './ToastProvider';

export default function DuplicateHouseholdsModal({ selectedYear, onClose, onOpenHousehold, onMerged }) {
  const toast = useToast();
  const [mode, setMode] = useState('address'); // 'address' | 'house_number' | 'head_name'
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [data, setData] = useState({ counts: { address: 0, house_number: 0, head_name: 0 }, groups: [], totalGroups: 0 });
  const [loading, setLoading] = useState(true);

  // Per-group chosen target household ID + selected source IDs to merge
  const [selectedTargets, setSelectedTargets] = useState({});
  const [selectedMembersToMerge, setSelectedMembersToMerge] = useState({});
  const [mergingKey, setMergingKey] = useState(null);
  const [banner, setBanner] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query), 200);
    return () => clearTimeout(t);
  }, [query]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.listDuplicateHouseholds({ mode, q: debouncedQuery });
      setData(res);
      // Pre-select first household (largest member count) as default target, and others checked for merge
      const targets = {};
      const checks = {};
      for (const g of res.groups || []) {
        if (g.households.length >= 2) {
          targets[g.key] = g.households[0].id;
          checks[g.key] = g.households.slice(1).map((h) => h.id);
        }
      }
      setSelectedTargets(targets);
      setSelectedMembersToMerge(checks);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [mode, debouncedQuery, toast]);

  useEffect(() => {
    load();
  }, [load]);

  function handleSelectTarget(group, targetId) {
    setSelectedTargets((prev) => ({ ...prev, [group.key]: targetId }));
    setSelectedMembersToMerge((prev) => ({
      ...prev,
      [group.key]: group.households.filter((h) => h.id !== targetId).map((h) => h.id),
    }));
  }

  function toggleSource(groupKey, hhId) {
    setSelectedMembersToMerge((prev) => {
      const cur = new Set(prev[groupKey] || []);
      if (cur.has(hhId)) cur.delete(hhId);
      else cur.add(hhId);
      return { ...prev, [groupKey]: [...cur] };
    });
  }

  async function handleMergeGroup(group) {
    const targetId = selectedTargets[group.key];
    const sourceIds = (selectedMembersToMerge[group.key] || []).filter((id) => id !== targetId);
    if (!targetId || sourceIds.length === 0) {
      toast.warning('Vui lòng chọn ít nhất 1 hộ trùng để gộp vào hộ chính.');
      return;
    }

    const targetHh = group.households.find((h) => h.id === targetId);
    const ok = window.confirm(
      `Gộp ${sourceIds.length} hộ trùng vào hộ chính:\n"${targetHh?.address}"?\n\n` +
        `• Toàn bộ Phật tử & Cầu Siêu của các hộ được chọn sẽ chuyển về hộ chính.\n` +
        `• Các Phật tử trùng tên & năm sinh sẽ tự động gộp lại (không mất dữ liệu).`
    );
    if (!ok) return;

    setMergingKey(group.key);
    setBanner('');
    try {
      const res = await api.mergeHouseholds(targetId, sourceIds);
      const msg = `Đã gộp ${res.mergedCount} hộ trùng vào "${targetHh?.address}" (+${res.membersMoved} Phật tử chuyển sang, gộp ${res.membersDeduped} thành viên trùng${
        res.cauSieuMoved ? `, +${res.cauSieuMoved} Cầu Siêu` : ''
      }).`;
      setBanner(msg);
      toast.success(msg, { title: 'Gộp hộ thành công', duration: 5000 });
      await load();
      onMerged?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setMergingKey(null);
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center p-0 sm:p-5 bg-black/50 backdrop-blur-[2px]">
      <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-[#E5D7C3] w-full max-w-5xl max-h-[94vh] sm:max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-gradient-to-r from-[#FAF4E8] to-[#FDFBF7] border-b border-[#E8DFD1] flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] sm:text-xs font-semibold text-[#8C2318] uppercase tracking-wider">
              <Copy className="w-3.5 h-3.5 shrink-0" />
              Kiểm tra & Gộp dữ liệu trùng lặp
            </div>
            <h3 className="font-serif-vn text-lg sm:text-xl font-bold text-[#2A1F1A] mt-0.5">
              Lọc Trùng Gia Đình · Địa Chỉ · Số Nhà
            </h3>
            <p className="text-xs text-[#7E6B5A] mt-1">
              Phát hiện các hộ gia đình bị nhập nhiều lần và gộp an toàn về 1 hộ chính.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-black/5 text-[#6D5B4B] shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Tabs & Search */}
        <div className="px-4 sm:px-6 py-3 bg-[#FCF9F4] border-b border-[#EFE6D8] flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => setMode('address')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                mode === 'address'
                  ? 'bg-[#8C2318] text-white shadow-xs'
                  : 'bg-white border border-[#E2D5C1] text-[#5C4938] hover:bg-[#FAF4EA]'
              }`}
            >
              Trùng địa chỉ chuẩn hóa
              <span
                className={`px-1.5 py-0.5 rounded-full text-[11px] ${
                  mode === 'address' ? 'bg-white/20 text-white' : 'bg-red-50 text-red-700'
                }`}
              >
                {data.counts.address}
              </span>
            </button>

            <button
              onClick={() => setMode('house_number')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                mode === 'house_number'
                  ? 'bg-[#8C2318] text-white shadow-xs'
                  : 'bg-white border border-[#E2D5C1] text-[#5C4938] hover:bg-[#FAF4EA]'
              }`}
            >
              Trùng số nhà
              <span
                className={`px-1.5 py-0.5 rounded-full text-[11px] ${
                  mode === 'house_number' ? 'bg-white/20 text-white' : 'bg-amber-50 text-amber-800'
                }`}
              >
                {data.counts.house_number}
              </span>
            </button>

            <button
              onClick={() => setMode('head_name')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                mode === 'head_name'
                  ? 'bg-[#8C2318] text-white shadow-xs'
                  : 'bg-white border border-[#E2D5C1] text-[#5C4938] hover:bg-[#FAF4EA]'
              }`}
            >
              Trùng gia chủ / SĐT
              <span
                className={`px-1.5 py-0.5 rounded-full text-[11px] ${
                  mode === 'head_name' ? 'bg-white/20 text-white' : 'bg-[#F4EBE0] text-[#6B5035]'
                }`}
              >
                {data.counts.head_name}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-[#9B8572] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Lọc số nhà, địa chỉ, tên..."
                className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-[#DDD0BC] bg-white text-xs focus:outline-none focus:border-[#8C2318]"
              />
            </div>
            <button
              onClick={load}
              title="Quét lại"
              className="p-2 rounded-xl border border-[#DDD0BC] bg-white hover:bg-[#FAF5EC] text-[#5C4938] cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Success Banner */}
        {banner && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {banner}
            </span>
            <button onClick={() => setBanner('')} className="text-emerald-700 hover:underline cursor-pointer">
              Đóng
            </button>
          </div>
        )}

        {/* Duplicate Groups List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {loading ? (
            <div className="py-12 text-center text-[#857260] text-sm">Đang quét danh sách hộ gia đình trùng lặp...</div>
          ) : data.groups.length === 0 ? (
            <div className="py-14 text-center">
              <div className="mx-auto w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <p className="font-semibold text-[#2A1F1A]">Không tìm thấy nhóm hộ gia đình trùng lặp nào!</p>
              <p className="text-xs text-[#857260] mt-1">
                Dữ liệu ở chế độ lọc hiện tại đã sạch trùng.
              </p>
            </div>
          ) : (
            data.groups.map((group) => {
              const targetId = selectedTargets[group.key] || group.households[0]?.id;
              const checkedSources = new Set(selectedMembersToMerge[group.key] || []);
              const selectedSourceCount = [...checkedSources].filter((id) => id !== targetId).length;
              const isMerging = mergingKey === group.key;

              return (
                <div
                  key={group.key}
                  className="rounded-2xl border border-[#E5D7C3] bg-white overflow-hidden shadow-xs"
                >
                  {/* Group Header */}
                  <div className="px-4 py-3 bg-[#FAF5EC] border-b border-[#EFE6D8] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-xs font-bold">
                        {group.count} hộ
                      </span>
                      <span className="font-bold text-sm text-[#2A1F1A]">{group.label}</span>
                      {group.overlapCount > 0 && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200 text-[11px] font-semibold">
                          <AlertTriangle className="w-3 h-3" />
                          Trùng {group.overlapCount} thành viên
                        </span>
                      )}
                    </div>

                    <button
                      disabled={isMerging || selectedSourceCount === 0}
                      onClick={() => handleMergeGroup(group)}
                      className="px-3.5 py-1.5 rounded-xl bg-[#8C2318] hover:bg-[#731B12] disabled:opacity-45 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <GitMerge className="w-3.5 h-3.5" />
                      {isMerging
                        ? 'Đang gộp...'
                        : `Gộp ${selectedSourceCount} hộ vào hộ chính`}
                    </button>
                  </div>

                  {/* Households inside Group */}
                  <div className="divide-y divide-[#F3ECE0]">
                    {group.households.map((h) => {
                      const isTarget = h.id === targetId;
                      const isCheckedSource = !isTarget && checkedSources.has(h.id);
                      return (
                        <div
                          key={h.id}
                          className={`px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                            isTarget ? 'bg-emerald-50/40' : isCheckedSource ? 'bg-amber-50/30' : ''
                          }`}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-3 min-w-0 flex-1">
                            {/* Radio + Checkbox row */}
                            <div className="flex items-center gap-3 shrink-0 pt-0.5">
                              <label className="flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer">
                                <input
                                  type="radio"
                                  name={`target-${group.key}`}
                                  checked={isTarget}
                                  onChange={() => handleSelectTarget(group, h.id)}
                                  className="accent-emerald-700"
                                />
                                <span className={isTarget ? 'text-emerald-800' : 'text-[#8D7A67]'}>
                                  {isTarget ? 'Hộ chính' : 'Giữ hộ này'}
                                </span>
                              </label>
                              {!isTarget && (
                                <label className="flex items-center gap-1 text-[11px] text-[#7A592A] shrink-0 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={isCheckedSource}
                                    onChange={() => toggleSource(group.key, h.id)}
                                    className="accent-[#8C2318]"
                                  />
                                  Gộp
                                </label>
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-semibold text-[#2A1F1A] flex items-center gap-1.5">
                                <MapPin className="w-3.5 h-3.5 text-[#A86F1B] shrink-0" />
                                <span className="break-words">{h.address}</span>
                              </p>
                              <div className="text-xs text-[#6E5B49] mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                                <span>
                                  Gia chủ: <strong>{h.head_name || '—'}</strong>
                                </span>
                                {h.phone && <span>SĐT: {h.phone}</span>}
                                <span className="inline-flex items-center gap-1 font-semibold text-[#8C2318]">
                                  <Users className="w-3.5 h-3.5" />
                                  {h.member_count} Phật tử
                                </span>
                                {h.source_files && (
                                  <span className="text-[11px] text-[#8D7A67]">Nguồn: {h.source_files}</span>
                                )}
                              </div>
                              {h.sample_members?.length > 0 && (
                                <p className="text-[11px] text-[#8E7B68] mt-0.5 truncate">
                                  Thành viên: {h.sample_members.join(', ')}
                                  {h.member_count > h.sample_members.length ? '...' : ''}
                                </p>
                              )}
                            </div>
                          </div>

                          <button
                            onClick={() => onOpenHousehold(h.id)}
                            className="px-3 py-1.5 rounded-lg border border-[#DFD1BC] bg-white hover:bg-[#FAF4EA] text-xs font-medium text-[#5C4938] flex items-center gap-1.5 shrink-0 self-start sm:self-center cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Xem chi tiết
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
