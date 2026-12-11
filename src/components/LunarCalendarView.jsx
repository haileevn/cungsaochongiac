import React, { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight, Calendar, Bell, Flame, Sparkles, Moon } from 'lucide-react';
import { api } from '../api';
import { useToast } from './ToastProvider';

const WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

function eventBadgeStyle(type) {
  switch (type) {
    case 'holiday':
      return 'bg-[#FBECEB] text-[#8C2318] border-red-200';
    case 'gio':
      return 'bg-purple-50 text-purple-800 border-purple-200';
    case 'sao':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    default:
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
  }
}

export default function LunarCalendarView() {
  const toast = useToast();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [cal, setCal] = useState(null);
  const [upcoming, setUpcoming] = useState([]);
  const [selectedDay, setSelectedDay] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadMonth = useCallback(async () => {
    setLoading(true);
    try {
      const [mRes, uRes] = await Promise.all([api.getLunarMonth(year, month), api.getLunarUpcoming(45)]);
      setCal(mRes);
      setUpcoming(uRes.events || []);
      // Auto-select today if in current month, otherwise day 1
      const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const match = mRes.days.find((d) => d.dateStr === todayStr) || mRes.days[0];
      setSelectedDay(match || null);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [year, month, toast]);

  useEffect(() => {
    loadMonth();
  }, [loadMonth]);

  function changeMonth(delta) {
    let m = month + delta;
    let y = year;
    if (m < 1) {
      m = 12;
      y -= 1;
    } else if (m > 12) {
      m = 1;
      y += 1;
    }
    setYear(y);
    setMonth(m);
  }

  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  return (
    <div className="space-y-5">
      {/* Today Lunar Banner */}
      {cal?.todayLunar && (
        <div className="bg-gradient-to-r from-[#7B1E14] via-[#8E2519] to-[#6B1A11] rounded-2xl p-5 text-white shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-[#F2D18F] font-semibold flex items-center gap-1.5">
              <Moon className="w-3.5 h-3.5" />
              Hôm nay · Lịch Âm Dương Chùa Chơn Giác
            </p>
            <h3 className="font-serif-vn text-xl font-bold mt-1">
              Dương lịch: {String(cal.todayLunar.solarDay).padStart(2, '0')}/
              {String(cal.todayLunar.solarMonth).padStart(2, '0')}/{cal.todayLunar.solarYear} · Âm lịch:{' '}
              {String(cal.todayLunar.lunarDay).padStart(2, '0')}/
              {String(cal.todayLunar.lunarMonth).padStart(2, '0')}
              {cal.todayLunar.lunarLeap ? ' (Nhuận)' : ''} năm {cal.todayLunar.yearCanChi}
            </h3>
            <p className="text-xs text-[#F3E2C5] mt-1">Ngày {cal.todayLunar.dayCanChi}</p>
          </div>
          <button
            onClick={() => {
              setYear(now.getFullYear());
              setMonth(now.getMonth() + 1);
            }}
            className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-semibold cursor-pointer self-start sm:self-center"
          >
            Về tháng hiện tại
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Monthly Calendar Grid */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-[#E8DFD1] p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-base text-[#2A1F1A] flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#8C2318]" />
              Tháng {month} / {year}
            </h4>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => changeMonth(-1)}
                className="p-2 rounded-xl border border-[#E2D5C1] hover:bg-[#FAF5EC] text-[#5C4938] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => changeMonth(1)}
                className="p-2 rounded-xl border border-[#E2D5C1] hover:bg-[#FAF5EC] text-[#5C4938] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Legend */}
          <div className="flex flex-wrap gap-3 text-[11px] text-[#6E5B49]">
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#8C2318]" /> Đại lễ Phật giáo
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-purple-600" /> Ngày Giỗ Hương Linh
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Ngày Dâng Sao
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" /> Rằm / Mùng Một
            </span>
          </div>

          {loading || !cal ? (
            <div className="py-12 text-center text-sm text-[#857260]">Đang tính lịch âm dương...</div>
          ) : (
            <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
              {WEEKDAYS.map((w, i) => (
                <div
                  key={w}
                  className={`text-center text-[11px] sm:text-xs font-bold py-1.5 ${i === 0 ? 'text-[#8C2318]' : 'text-[#6E5B49]'}`}
                >
                  {w}
                </div>
              ))}

              {Array.from({ length: cal.firstWeekday }).map((_, i) => (
                <div key={`empty-${i}`} className="min-h-[56px] sm:min-h-[76px] rounded-xl bg-[#FAF7F2]/50" />
              ))}

              {cal.days.map((d) => {
                const isToday = d.dateStr === todayStr;
                const isSelected = selectedDay?.dateStr === d.dateStr;
                const isSpecialLunar = d.lunarDay === 1 || d.lunarDay === 15;
                const hasHoliday = d.events.some((e) => e.type === 'holiday');
                const hasGio = d.events.some((e) => e.type === 'gio');
                const hasSao = d.events.some((e) => e.type === 'sao');

                return (
                  <button
                    key={d.dateStr}
                    type="button"
                    onClick={() => setSelectedDay(d)}
                    className={`min-h-[56px] sm:min-h-[76px] p-1 sm:p-2 rounded-lg sm:rounded-xl border text-left flex flex-col justify-between transition cursor-pointer ${
                      isSelected
                        ? 'border-[#8C2318] ring-2 ring-[#8C2318]/20 bg-[#FFFDF9]'
                        : isToday
                        ? 'border-[#C48B28] bg-[#FAF4E8]'
                        : 'border-[#EFE6D8] hover:border-[#D5C3A9] bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <span
                        className={`text-sm font-bold ${
                          isToday ? 'text-[#8C2318]' : 'text-[#2A1F1A]'
                        }`}
                      >
                        {d.solarDay}
                      </span>
                      <span
                        className={`text-[10px] font-semibold ${
                          isSpecialLunar ? 'text-[#8C2318]' : 'text-[#8D7A67]'
                        }`}
                      >
                        {d.lunarDay === 1 ? `1/${d.lunarMonth}` : d.lunarDay}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1 mt-1">
                      {hasHoliday && <span className="w-2 h-2 rounded-full bg-[#8C2318]" title="Đại lễ" />}
                      {hasGio && <span className="w-2 h-2 rounded-full bg-purple-600" title="Ngày Giỗ" />}
                      {hasSao && <span className="w-2 h-2 rounded-full bg-amber-500" title="Ngày Cúng Sao" />}
                      {isSpecialLunar && !hasHoliday && (
                        <span className="w-2 h-2 rounded-full bg-emerald-600" title="Rằm / Mùng Một" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Selected Day Detail */}
          {selectedDay && (
            <div className="p-4 rounded-xl bg-[#FAF6EE] border border-[#E8DFD1] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold text-sm text-[#2A1F1A]">
                  Ngày {selectedDay.solarDay}/{selectedDay.solarMonth}/{selectedDay.solarYear} (DL) —{' '}
                  <span className="text-[#8C2318]">
                    {selectedDay.lunarDay}/{selectedDay.lunarMonth}
                    {selectedDay.lunarLeap ? ' Nhuận' : ''} ÂL
                  </span>
                </p>
                <span className="text-xs text-[#6E5B49]">
                  Ngày {selectedDay.dayCanChi} · Năm {selectedDay.yearCanChi}
                </span>
              </div>
              {selectedDay.events.length === 0 ? (
                <p className="text-xs text-[#857260]">Không có sự kiện lễ hay ngày giỗ đặc biệt trong ngày này.</p>
              ) : (
                <div className="space-y-1.5">
                  {selectedDay.events.map((ev, idx) => (
                    <div
                      key={idx}
                      className={`px-3 py-2 rounded-xl border text-xs font-medium ${eventBadgeStyle(ev.type)}`}
                    >
                      <p className="font-semibold">{ev.title}</p>
                      {ev.detail && (
                        <p className="text-[11px] opacity-85 mt-0.5">
                          Tín chủ: {ev.detail.petitioner_name || '—'} · Địa chỉ: {ev.detail.address || '—'}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Upcoming Reminders (Next 45 Days) */}
        <div className="bg-white rounded-2xl border border-[#E8DFD1] p-5 shadow-xs flex flex-col max-h-[680px]">
          <h4 className="font-bold text-sm text-[#2A1F1A] flex items-center gap-2 mb-3">
            <Bell className="w-4 h-4 text-[#C48B28]" />
            Nhắc Lịch Lễ & Ngày Giỗ (45 ngày tới)
          </h4>
          <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
            {upcoming.length === 0 ? (
              <p className="text-xs text-[#857260] text-center py-8">Không có sự kiện sắp tới.</p>
            ) : (
              upcoming.map((ev, idx) => (
                <div
                  key={idx}
                  className={`p-3 rounded-xl border text-xs space-y-1 ${eventBadgeStyle(ev.type)}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold flex items-center gap-1">
                      {ev.type === 'gio' ? (
                        <Flame className="w-3.5 h-3.5" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                      )}
                      {ev.solarLabel}
                    </span>
                    <span className="text-[11px] font-semibold opacity-85">
                      {ev.offset === 0 ? 'Hôm nay' : `Còn ${ev.offset} ngày`}
                    </span>
                  </div>
                  <p className="font-semibold">{ev.title}</p>
                  <p className="text-[11px] opacity-80">
                    {ev.lunarLabel}
                    {ev.subtitle ? ` · ${ev.subtitle}` : ''}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
