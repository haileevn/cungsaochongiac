import React, { useState, useEffect, useCallback } from 'react';
import {
  Search,
  Plus,
  Printer,
  Pencil,
  Trash2,
  Download,
  Coins,
  Banknote,
  CreditCard,
  Receipt,
  X,
} from 'lucide-react';
import { api, formatNumber } from '../api';
import Pagination from './Pagination';
import { useToast } from './ToastProvider';

const RITUAL_TYPES = [
  'Cúng Sao - Cầu An',
  'Cầu Siêu - Hương Linh',
  'Lễ Cúng Căn',
  'Lễ Cầu Thọ / Mừng Thọ',
  'Cúng Dường Tam Bảo',
  'Phóng Sanh / Từ Thiện',
  'Khác',
];

function formatVnd(n) {
  const num = Number(n || 0);
  if (num === 0) return 'Tùy hỷ';
  return `${num.toLocaleString('vi-VN')} đ`;
}

export function DonationFormModal({ donation, defaultHousehold, selectedYear, onClose, onSaved }) {
  const toast = useToast();
  const isEdit = Boolean(donation);
  const [form, setForm] = useState({
    donor_name: donation?.donor_name || defaultHousehold?.head_name || '',
    household_id: donation?.household_id || defaultHousehold?.id || '',
    address: donation?.address || defaultHousehold?.address || '',
    phone: donation?.phone || defaultHousehold?.phone || '',
    ritual_year: String(donation?.ritual_year || selectedYear),
    ritual_type: donation?.ritual_type || 'Cúng Sao - Cầu An',
    amount: donation?.amount !== undefined ? String(donation.amount) : '',
    payment_method: donation?.payment_method || 'Tiền mặt',
    status: donation?.status || 'Đã công đức',
    notes: donation?.notes || '',
  });
  const [suggestions, setSuggestions] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (defaultHousehold || form.household_id || !form.address || form.address.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    const t = setTimeout(async () => {
      try {
        const res = await api.checkHouseholdDuplicate({ address: form.address.trim() });
        setSuggestions(res.matches || []);
      } catch (_) {}
    }, 220);
    return () => clearTimeout(t);
  }, [form.address, form.household_id, defaultHousehold]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        household_id: form.household_id ? Number(form.household_id) : null,
        ritual_year: Number(form.ritual_year) || selectedYear,
        amount: form.amount ? Number(form.amount) : 0,
      };
      const res = isEdit
        ? await api.updateDonation(donation.id, payload)
        : await api.createDonation(payload);
      toast.success(
        isEdit
          ? `Đã cập nhật phiếu ${res.donation.receipt_no}.`
          : `Đã lập phiếu công đức ${res.donation.receipt_no} cho ${res.donation.donor_name}.`
      );
      onSaved(res.donation);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/55 backdrop-blur-[2px]">
      <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-[#E5D7C3] w-full max-w-lg max-h-[94vh] sm:max-h-[92vh] overflow-y-auto">
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-[#FAF5EC] border-b border-[#E8DFD1] flex items-center justify-between gap-2 sticky top-0 z-10">
          <h3 className="font-bold text-sm sm:text-base text-[#2A1F1A] truncate">
            {isEdit ? `Sửa Phiếu (${donation.receipt_no})` : 'Ghi Nhận Công Đức / Lập Phiếu'}
          </h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-black/5 text-[#6D5B4B] shrink-0 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-[#4A3B32] mb-1">
                Tên Thí chủ / Phật tử <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                value={form.donor_name}
                onChange={(e) => setForm({ ...form, donor_name: e.target.value })}
                placeholder="Họ tên thí chủ..."
                className="w-full px-3.5 py-2 rounded-xl border border-[#DDD0BC] text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#4A3B32] mb-1">Điện thoại</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="Số điện thoại..."
                className="w-full px-3.5 py-2 rounded-xl border border-[#DDD0BC] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#4A3B32] mb-1">Địa chỉ hộ gia đình</label>
            <input
              type="text"
              value={form.address}
              disabled={Boolean(defaultHousehold)}
              onChange={(e) => setForm({ ...form, address: e.target.value, household_id: '' })}
              placeholder="Gõ số nhà để liên kết hộ gia đình đã có..."
              className="w-full px-3.5 py-2 rounded-xl border border-[#DDD0BC] text-sm disabled:bg-[#F5EFE6]"
            />
            {suggestions.length > 0 && (
              <div className="mt-1 bg-white border border-[#DFC9A6] rounded-xl shadow-lg max-h-36 overflow-y-auto divide-y divide-[#F3ECE0]">
                {suggestions.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => {
                      setForm({
                        ...form,
                        household_id: h.id,
                        address: h.address,
                        donor_name: form.donor_name || h.head_name || '',
                        phone: form.phone || h.phone || '',
                      });
                      setSuggestions([]);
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-[#4A3B32] mb-1">Mục đích công đức / Dịp lễ</label>
              <select
                value={form.ritual_type}
                onChange={(e) => setForm({ ...form, ritual_type: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#DDD0BC] bg-white text-sm"
              >
                {RITUAL_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#4A3B32] mb-1">Năm lễ</label>
              <input
                type="number"
                value={form.ritual_year}
                onChange={(e) => setForm({ ...form, ritual_year: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-[#DDD0BC] text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-[#4A3B32] mb-1">
                Số tiền (VNĐ) <span className="text-xs text-[#857260]">(0 = Tùy hỷ)</span>
              </label>
              <input
                type="number"
                min={0}
                step={10000}
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                placeholder="VD: 200000"
                className="w-full px-3.5 py-2 rounded-xl border border-[#DDD0BC] text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#4A3B32] mb-1">Hình thức</label>
              <select
                value={form.payment_method}
                onChange={(e) => setForm({ ...form, payment_method: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#DDD0BC] bg-white text-sm"
              >
                <option value="Tiền mặt">Tiền mặt</option>
                <option value="Chuyển khoản">Chuyển khoản</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#4A3B32] mb-1">Ghi chú</label>
            <input
              type="text"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Ghi chú thêm (vd: cúng dầu đèn, đã trao sớ...)"
              className="w-full px-3.5 py-2 rounded-xl border border-[#DDD0BC] text-sm"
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
              {saving ? 'Đang lưu...' : isEdit ? 'Cập nhật phiếu' : 'Lưu & Cấp Phiếu'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function PrintReceiptModal({ donation, onClose }) {
  if (!donation) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-[2px]">
      <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-[#E5D7C3] w-full max-w-2xl max-h-[94vh] overflow-y-auto">
        <div className="no-print px-4 sm:px-6 py-3 bg-[#FAF5EC] border-b border-[#E8DFD1] flex items-center justify-between gap-2 sticky top-0 z-10">
          <h3 className="font-bold text-sm sm:text-base text-[#2A1F1A] truncate">Phiếu Công Đức — {donation.receipt_no}</h3>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => window.print()}
              className="px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl bg-[#8C2318] hover:bg-[#731B12] text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              In Phiếu
            </button>
            <button onClick={onClose} className="p-1.5 sm:p-2 rounded-lg hover:bg-black/5 text-[#6D5B4B] cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-3 sm:p-6 bg-[#EDE6DA]">
          <div
            id="print-so-area"
            className="bg-white mx-auto p-5 sm:p-8 shadow-md border-2 border-double border-[#8C2318] text-[#1F1510]"
          >
            <div className="text-center border-b border-[#C48B28] pb-3 mb-5">
              <p className="text-[11px] uppercase tracking-[0.25em] text-[#7B1E14] font-semibold">
                Giáo Hội Phật Giáo Việt Nam · Chùa Chơn Giác
              </p>
              <h1 className="font-serif-vn text-2xl font-bold text-[#7B1E14] mt-1">
                PHIẾU GHI NHẬN CÔNG ĐỨC
              </h1>
              <p className="text-xs text-[#6B5440] mt-1">
                Số phiếu: <strong>{donation.receipt_no}</strong> · Ngày lập: {donation.created_at}
              </p>
            </div>

            <div className="space-y-2.5 text-sm">
              <p>
                <strong>Kính ghi công đức Thí chủ:</strong> {donation.donor_name}
              </p>
              {donation.address && (
                <p>
                  <strong>Địa chỉ gia đình:</strong> {donation.address}
                </p>
              )}
              <p>
                <strong>Nội dung phát tâm:</strong> {donation.ritual_type} (Năm {donation.ritual_year})
              </p>
              <p>
                <strong>Tịnh tài công đức:</strong>{' '}
                <span className="text-lg font-bold text-[#8C2318]">{formatVnd(donation.amount)}</span>{' '}
                <span className="text-xs text-[#6B5440]">({donation.payment_method})</span>
              </p>
              {donation.notes && (
                <p>
                  <strong>Ghi chú:</strong> {donation.notes}
                </p>
              )}
            </div>

            <div className="mt-6 pt-4 border-t border-[#EFE6D8] flex justify-between items-end text-xs">
              <div className="max-w-xs italic text-[#5C4938]">
                Nguyện đem công đức này hồi hướng cho toàn gia quyến thân tâm thường an lạc, sở nguyện tùy tâm. Nam Mô A Di Đà Phật!
              </div>
              <div className="text-center">
                <p className="font-bold">Đại diện Văn phòng Chùa</p>
                <p className="mt-8 font-semibold text-[#4A3B32]">{donation.received_by || 'Chùa Chơn Giác'}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DonationsView({ selectedYear, refreshKey, onDataChanged }) {
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [ritualType, setRitualType] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({
    items: [],
    total: 0,
    totalPages: 1,
    limit: 30,
    summary: { total_count: 0, total_amount: 0, cash_amount: 0, bank_amount: 0 },
    byType: [],
  });
  const [loading, setLoading] = useState(true);
  const [formModal, setFormModal] = useState(null);
  const [printItem, setPrintItem] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQuery(query);
      setPage(1);
    }, 220);
    return () => clearTimeout(t);
  }, [query]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.listDonations({
        year: selectedYear,
        q: debouncedQuery,
        ritual_type: ritualType,
        payment_method: paymentMethod,
        page,
        limit: 30,
      });
      setResult(res);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [selectedYear, debouncedQuery, ritualType, paymentMethod, page, toast]);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  async function handleDelete(item) {
    if (!window.confirm(`Xóa phiếu công đức ${item.receipt_no} của "${item.donor_name}"?`)) return;
    try {
      await api.deleteDonation(item.id);
      toast.success(`Đã xóa phiếu ${item.receipt_no}.`);
      load();
      onDataChanged?.();
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div className="space-y-5">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-[#E8DFD1] p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs text-[#7E6B5A]">
            <span>Tổng Công Đức ({selectedYear})</span>
            <Coins className="w-4 h-4 text-[#C48B28]" />
          </div>
          <p className="text-2xl font-bold text-[#8C2318] mt-2">
            {formatNumber(result.summary.total_amount)} đ
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E8DFD1] p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs text-[#7E6B5A]">
            <span>Số Phiếu Đã Lập</span>
            <Receipt className="w-4 h-4 text-[#8C2318]" />
          </div>
          <p className="text-2xl font-bold text-[#2A1F1A] mt-2">{formatNumber(result.summary.total_count)} phiếu</p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E8DFD1] p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs text-[#7E6B5A]">
            <span>Tiền Mặt</span>
            <Banknote className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="text-2xl font-bold text-emerald-700 mt-2">
            {formatNumber(result.summary.cash_amount)} đ
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E8DFD1] p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs text-[#7E6B5A]">
            <span>Chuyển Khoản</span>
            <CreditCard className="w-4 h-4 text-sky-700" />
          </div>
          <p className="text-2xl font-bold text-sky-700 mt-2">
            {formatNumber(result.summary.bank_amount)} đ
          </p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white rounded-2xl border border-[#E8DFD1] p-4 shadow-xs flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-[#9B8572] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm số phiếu, thí chủ, địa chỉ..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#DDD0BC] bg-[#FDFBF8] text-sm"
            />
          </div>

          <select
            value={ritualType}
            onChange={(e) => {
              setRitualType(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl border border-[#DDD0BC] bg-white text-xs font-medium"
          >
            <option value="">Tất cả mục đích lễ</option>
            {RITUAL_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={paymentMethod}
            onChange={(e) => {
              setPaymentMethod(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl border border-[#DDD0BC] bg-white text-xs font-medium"
          >
            <option value="">Tiền mặt & Chuyển khoản</option>
            <option value="Tiền mặt">Tiền mặt</option>
            <option value="Chuyển khoản">Chuyển khoản</option>
          </select>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <a
            href={`/api/donations/export?year=${selectedYear}`}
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
            Lập Phiếu Công Đức
          </button>
        </div>
      </div>

      {/* List Container */}
      <div className="bg-white rounded-2xl border border-[#E8DFD1] shadow-xs overflow-hidden">
        {/* Mobile Card View */}
        <div className="md:hidden divide-y divide-[#EFE6D8]">
          {loading ? (
            <div className="px-4 py-10 text-center text-sm text-[#857260]">Đang tải sổ công đức...</div>
          ) : result.items.length === 0 ? (
            <div className="px-4 py-12 text-center text-sm text-[#857260]">
              Chưa có phiếu công đức nào trong năm {selectedYear}.
            </div>
          ) : (
            result.items.map((d) => (
              <div key={d.id} className="p-3.5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-mono text-xs font-bold text-[#8C2318]">{d.receipt_no}</span>
                    <p className="font-bold text-sm text-[#2A1F1A] mt-0.5 break-words">{d.donor_name}</p>
                    <p className="text-xs text-[#857260] break-words">{d.address || d.hh_address || '—'}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold text-sm text-[#8C2318] whitespace-nowrap">{formatVnd(d.amount)}</p>
                    <p className="text-[11px] text-[#7E6B5A]">{d.payment_method}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#7E6B5A]">
                  <span className="px-2 py-0.5 rounded-md bg-[#FAF2E3] text-[#7B4F12] font-medium">
                    {d.ritual_type}
                  </span>
                  <span className="text-[11px]">{d.created_at}</span>
                </div>
                <div className="pt-2 border-t border-[#F4ECE0] flex justify-end gap-1.5">
                  <button
                    onClick={() => setPrintItem(d)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#FAF2E3] text-[#8C2318] text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    In Phiếu
                  </button>
                  <button
                    onClick={() => setFormModal({ mode: 'edit', item: d })}
                    className="px-2.5 py-1.5 rounded-lg border border-[#E2D5C1] bg-white text-[#5C4938] text-xs font-medium flex items-center gap-1 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Sửa
                  </button>
                  <button
                    onClick={() => handleDelete(d)}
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
                <th className="px-4 py-3">Số Phiếu</th>
                <th className="px-4 py-3">Thí Chủ & Địa Chỉ</th>
                <th className="px-3 py-3">Mục Đích Lễ</th>
                <th className="px-3 py-3 text-right">Số Tiền</th>
                <th className="px-3 py-3">Hình Thức</th>
                <th className="px-3 py-3">Ngày & Người Thu</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2EAE0]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-[#857260]">
                    Đang tải sổ công đức...
                  </td>
                </tr>
              ) : result.items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-[#857260]">
                    Chưa có phiếu công đức nào trong năm {selectedYear}. Nhấn <strong>“Lập Phiếu Công Đức”</strong> để ghi nhận.
                  </td>
                </tr>
              ) : (
                result.items.map((d) => (
                  <tr key={d.id} className="hover:bg-[#FCF8F0]">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-[#8C2318]">{d.receipt_no}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#2A1F1A]">{d.donor_name}</p>
                      <p className="text-xs text-[#857260] line-clamp-1">{d.address || d.hh_address || '—'}</p>
                    </td>
                    <td className="px-3 py-3 text-xs">
                      <span className="px-2 py-0.5 rounded-md bg-[#FAF2E3] text-[#7B4F12] font-medium">
                        {d.ritual_type}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right font-bold text-[#2A1F1A] whitespace-nowrap">
                      {formatVnd(d.amount)}
                    </td>
                    <td className="px-3 py-3 text-xs text-[#5C4938]">{d.payment_method}</td>
                    <td className="px-3 py-3 text-xs text-[#7E6B5A]">
                      <div>{d.created_at}</div>
                      <div className="text-[11px]">{d.received_by}</div>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        onClick={() => setPrintItem(d)}
                        className="p-1.5 rounded-lg hover:bg-[#F3E9D8] text-[#8C2318] cursor-pointer"
                        title="In phiếu công đức"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setFormModal({ mode: 'edit', item: d })}
                        className="p-1.5 rounded-lg hover:bg-[#F3E9D8] text-[#5C4938] ml-1 cursor-pointer"
                        title="Sửa"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(d)}
                        className="p-1.5 rounded-lg hover:bg-red-50 text-red-600 ml-1 cursor-pointer"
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
        <DonationFormModal
          donation={formModal.mode === 'edit' ? formModal.item : null}
          selectedYear={selectedYear}
          onClose={() => setFormModal(null)}
          onSaved={(saved) => {
            setFormModal(null);
            load();
            onDataChanged?.();
            if (formModal.mode === 'add') setPrintItem(saved);
          }}
        />
      )}

      {printItem && <PrintReceiptModal donation={printItem} onClose={() => setPrintItem(null)} />}
    </div>
  );
}
