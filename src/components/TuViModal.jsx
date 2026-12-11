import React, { useState, useEffect } from 'react';
import { X, Sparkles, Clock } from 'lucide-react';
import { api } from '../api';
import { useToast } from './ToastProvider';
import TuViPanel from './TuViPanel';

const HOURS = [
  { value: '', label: 'Không lập lá số' },
  { value: '0', label: 'Tý (23h–01h)' },
  { value: '1', label: 'Sửu (01h–03h)' },
  { value: '2', label: 'Dần (03h–05h)' },
  { value: '3', label: 'Mão (05h–07h)' },
  { value: '4', label: 'Thìn (07h–09h)' },
  { value: '5', label: 'Tỵ (09h–11h)' },
  { value: '6', label: 'Ngọ (11h–13h)' },
  { value: '7', label: 'Mùi (13h–15h)' },
  { value: '8', label: 'Thân (15h–17h)' },
  { value: '9', label: 'Dậu (17h–19h)' },
  { value: '10', label: 'Tuất (19h–21h)' },
  { value: '11', label: 'Hợi (21h–23h)' },
];

export default function TuViModal({ buddhist, selectedYear, onClose }) {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lunarDay, setLunarDay] = useState('');
  const [lunarMonth, setLunarMonth] = useState('');
  const [hourBranch, setHourBranch] = useState('');

  async function load(withChart = false) {
    setLoading(true);
    try {
      const params = {
        buddhist_id: buddhist.id,
        year: selectedYear,
      };
      if (withChart && lunarDay && lunarMonth && hourBranch !== '') {
        params.lunar_day = lunarDay;
        params.lunar_month = lunarMonth;
        params.hour_branch = hourBranch;
      }
      const res = await api.getTuVi(params);
      setData(res);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buddhist.id, selectedYear]);

  function handleBuildChart(e) {
    e.preventDefault();
    if (!lunarDay || !lunarMonth || hourBranch === '') {
      toast.warning('Vui lòng nhập đủ Ngày ÂL, Tháng ÂL và Giờ sinh để lập Lá Số 12 Cung.');
      return;
    }
    load(true);
    toast.success('Đã lập Lá Số Tử Vi 12 Cung!');
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-5 bg-black/55 backdrop-blur-[2px]">
      <div className="bg-[#FAF7F2] rounded-t-2xl sm:rounded-2xl shadow-2xl border border-[#E5D7C3] w-full max-w-5xl max-h-[94vh] sm:max-h-[92vh] flex flex-col overflow-hidden">
        <div className="no-print px-4 sm:px-6 py-3 bg-white border-b border-[#E8DFD1] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles className="w-4 h-4 text-[#C48B28] shrink-0" />
              <h3 className="font-bold text-sm sm:text-base text-[#2A1F1A] truncate">
                Xem Tử Vi Chuẩn — {buddhist.full_name}
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-black/5 text-[#6D5B4B] shrink-0 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Inline optional Lunar Date/Hour bar to expand 12-Palace Chart */}
          <form onSubmit={handleBuildChart} className="flex flex-wrap items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#8D7A67] hidden sm:inline shrink-0" />
            <input
              type="number"
              min={1}
              max={30}
              value={lunarDay}
              onChange={(e) => setLunarDay(e.target.value)}
              placeholder="Ngày ÂL"
              className="w-20 px-2 py-1.5 rounded-lg border border-[#DDD0BC] text-xs text-center bg-white"
            />
            <input
              type="number"
              min={1}
              max={12}
              value={lunarMonth}
              onChange={(e) => setLunarMonth(e.target.value)}
              placeholder="Tháng ÂL"
              className="w-20 px-2 py-1.5 rounded-lg border border-[#DDD0BC] text-xs text-center bg-white"
            />
            <select
              value={hourBranch}
              onChange={(e) => setHourBranch(e.target.value)}
              className="px-2 py-1.5 rounded-lg border border-[#DDD0BC] text-xs bg-white flex-1 sm:flex-none min-w-[130px]"
            >
              {HOURS.map((h) => (
                <option key={h.value} value={h.value}>
                  {h.label}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="px-3 py-1.5 rounded-lg bg-[#C48B28] hover:bg-[#AE781E] text-white text-xs font-semibold cursor-pointer"
            >
              Lập Lá Số 12 Cung
            </button>
          </form>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {loading ? (
            <div className="py-12 text-center text-[#857260] text-sm">Đang luận giải Tử Vi...</div>
          ) : (
            <TuViPanel data={data} />
          )}
        </div>
      </div>
    </div>
  );
}
