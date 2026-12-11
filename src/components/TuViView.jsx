import React, { useState, useEffect } from 'react';
import { Search, Sparkles, User, Calendar, Clock } from 'lucide-react';
import { api } from '../api';
import { useToast } from './ToastProvider';
import TuViPanel from './TuViPanel';

const HOURS = [
  { value: '', label: 'Không chọn (chỉ xem Tử Vi năm)' },
  { value: '0', label: 'Giờ Tý (23h – 01h)' },
  { value: '1', label: 'Giờ Sửu (01h – 03h)' },
  { value: '2', label: 'Giờ Dần (03h – 05h)' },
  { value: '3', label: 'Giờ Mão (05h – 07h)' },
  { value: '4', label: 'Giờ Thìn (07h – 09h)' },
  { value: '5', label: 'Giờ Tỵ (09h – 11h)' },
  { value: '6', label: 'Giờ Ngọ (11h – 13h)' },
  { value: '7', label: 'Giờ Mùi (13h – 15h)' },
  { value: '8', label: 'Giờ Thân (15h – 17h)' },
  { value: '9', label: 'Giờ Dậu (17h – 19h)' },
  { value: '10', label: 'Giờ Tuất (19h – 21h)' },
  { value: '11', label: 'Giờ Hợi (21h – 23h)' },
];

export default function TuViView({ selectedYear, initialBuddhist }) {
  const toast = useToast();

  // Search buddhist from DB
  const [searchQ, setSearchQ] = useState('');
  const [suggestions, setSuggestions] = useState([]);

  const [form, setForm] = useState({
    full_name: initialBuddhist?.full_name || 'Nguyễn Thanh Phương',
    gender: initialBuddhist?.gender || 'Nam',
    birth_year: String(initialBuddhist?.birth_year || 1972),
    year: String(selectedYear),
    lunar_month: '',
    lunar_day: '',
    hour_branch: '',
    buddhist_id: initialBuddhist?.id || '',
  });

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  // Sync selectedYear when top bar changes
  useEffect(() => {
    setForm((prev) => ({ ...prev, year: String(selectedYear) }));
  }, [selectedYear]);

  // Sync initialBuddhist if navigated from Buddhist list
  useEffect(() => {
    if (initialBuddhist) {
      setForm({
        full_name: initialBuddhist.full_name || '',
        gender: initialBuddhist.gender || 'Nam',
        birth_year: String(initialBuddhist.birth_year || 1990),
        year: String(selectedYear),
        lunar_month: '',
        lunar_day: '',
        hour_branch: '',
        buddhist_id: initialBuddhist.id || '',
      });
    }
  }, [initialBuddhist, selectedYear]);

  // Search existing Buddhists dropdown
  useEffect(() => {
    if (!searchQ.trim() || searchQ.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    const t = setTimeout(async () => {
      try {
        const res = await api.listBuddhists({ q: searchQ.trim(), year: selectedYear, limit: 8 });
        setSuggestions(res.items || []);
      } catch (_) {}
    }, 220);
    return () => clearTimeout(t);
  }, [searchQ, selectedYear]);

  async function fetchTuVi(paramsObj) {
    setLoading(true);
    try {
      const payload = {
        full_name: paramsObj.full_name,
        gender: paramsObj.gender,
        birth_year: paramsObj.birth_year,
        year: paramsObj.year || selectedYear,
      };
      if (paramsObj.buddhist_id) payload.buddhist_id = paramsObj.buddhist_id;
      if (paramsObj.lunar_month && paramsObj.lunar_day && paramsObj.hour_branch !== '') {
        payload.lunar_month = paramsObj.lunar_month;
        payload.lunar_day = paramsObj.lunar_day;
        payload.hour_branch = paramsObj.hour_branch;
      }
      const res = await api.getTuVi(payload);
      setResult(res);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }

  // Auto-load initial TuVi
  useEffect(() => {
    if (form.birth_year) {
      fetchTuVi(form);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialBuddhist, selectedYear]);

  function handleSubmit(e) {
    e.preventDefault();
    const hasSomeChartField = Boolean(form.lunar_month || form.lunar_day || form.hour_branch !== '');
    const hasAllChartFields = Boolean(form.lunar_month && form.lunar_day && form.hour_branch !== '');
    if (hasSomeChartField && !hasAllChartFields) {
      toast.warning('Để lập Lá Số 12 Cung, vui lòng chọn đủ Ngày ÂL, Tháng ÂL và Giờ sinh.');
      return;
    }
    fetchTuVi(form);
  }

  function pickBuddhist(b) {
    const next = {
      ...form,
      full_name: b.full_name,
      gender: b.gender,
      birth_year: String(b.birth_year),
      buddhist_id: b.id,
    };
    setForm(next);
    setSearchQ('');
    setSuggestions([]);
    fetchTuVi(next);
    toast.info(`Đã tải hồ sơ Tử Vi của Phật tử ${b.full_name}`);
  }

  return (
    <div className="space-y-5">
      {/* Control & Lookup Form */}
      <div className="bg-white rounded-2xl border border-[#E8DFD1] p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h3 className="font-bold text-base text-[#2A1F1A] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#C48B28]" />
              Tra Cứu Tử Vi · Vận Hạn & Lập Lá Số 12 Cung
            </h3>
            <p className="text-xs text-[#7E6B5A] mt-0.5">
              Chọn nhanh Phật tử từ danh sách chùa hoặc nhập thông tin bên dưới. Nhập thêm Ngày/Tháng ÂL và Giờ sinh để an đủ 12 cung Tử Vi Đẩu Số.
            </p>
          </div>

          {/* Quick Pick Buddhist from DB */}
          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-[#9B8572] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              placeholder="Chọn nhanh Phật tử trong sổ..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#DDD0BC] bg-[#FDFBF8] text-sm focus:outline-none focus:ring-2 focus:ring-[#8C2318]/25 focus:border-[#8C2318]"
            />
            {suggestions.length > 0 && (
              <div className="absolute right-0 left-0 mt-1 z-30 bg-white rounded-xl border border-[#DFC9A6] shadow-xl max-h-64 overflow-y-auto divide-y divide-[#F3ECE0]">
                {suggestions.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => pickBuddhist(b)}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-[#FAF4E8] transition cursor-pointer"
                  >
                    <p className="text-xs font-bold text-[#2A1F1A]">
                      {b.full_name} <span className="font-normal text-[#7E6B5A]">({b.gender} · SN {b.birth_year})</span>
                    </p>
                    <p className="text-[11px] text-[#857260] truncate">{b.address}</p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3 items-end">
          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-[#5C4938] mb-1">
              <User className="w-3 h-3 inline mr-1" />
              Họ & Tên
            </label>
            <input
              type="text"
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value, buddhist_id: '' })}
              placeholder="Nhập họ tên..."
              className="w-full px-3 py-2 rounded-xl border border-[#DDD0BC] text-sm focus:outline-none focus:border-[#8C2318]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5C4938] mb-1">Giới tính</label>
            <select
              value={form.gender}
              onChange={(e) => setForm({ ...form, gender: e.target.value, buddhist_id: '' })}
              className="w-full px-3 py-2 rounded-xl border border-[#DDD0BC] bg-white text-sm"
            >
              <option value="Nam">Nam</option>
              <option value="Nữ">Nữ</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5C4938] mb-1">Năm sinh (ÂL/DL)</label>
            <input
              type="number"
              required
              min={1910}
              max={2035}
              value={form.birth_year}
              onChange={(e) => setForm({ ...form, birth_year: e.target.value, buddhist_id: '' })}
              className="w-full px-3 py-2 rounded-xl border border-[#DDD0BC] text-sm font-semibold"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5C4938] mb-1">
              <Calendar className="w-3 h-3 inline mr-1" />
              Ngày / Tháng ÂL (Lá số)
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              <input
                type="number"
                min={1}
                max={30}
                value={form.lunar_day}
                onChange={(e) => setForm({ ...form, lunar_day: e.target.value })}
                placeholder="Ngày"
                className="w-full px-2 py-2 rounded-xl border border-[#DDD0BC] text-sm text-center"
              />
              <input
                type="number"
                min={1}
                max={12}
                value={form.lunar_month}
                onChange={(e) => setForm({ ...form, lunar_month: e.target.value })}
                placeholder="Tháng"
                className="w-full px-2 py-2 rounded-xl border border-[#DDD0BC] text-sm text-center"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5C4938] mb-1">
              <Clock className="w-3 h-3 inline mr-1" />
              Giờ sinh (Lá số)
            </label>
            <select
              value={form.hour_branch}
              onChange={(e) => setForm({ ...form, hour_branch: e.target.value })}
              className="w-full px-2.5 py-2 rounded-xl border border-[#DDD0BC] bg-white text-xs"
            >
              {HOURS.map((h) => (
                <option key={h.value} value={h.value}>
                  {h.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2 px-4 rounded-xl bg-[#8C2318] hover:bg-[#731B12] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
            >
              {loading ? 'Đang tính...' : 'Xem Tử Vi'}
            </button>
          </div>
        </form>
      </div>

      {/* Results */}
      {loading && !result ? (
        <div className="py-12 text-center text-[#857260] text-sm">Đang luận giải Tử Vi chuẩn...</div>
      ) : (
        <TuViPanel data={result} />
      )}
    </div>
  );
}
