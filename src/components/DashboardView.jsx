import React from 'react';
import {
  Home,
  Users,
  AlertTriangle,
  Flame,
  Plus,
  FileSpreadsheet,
  Sparkles,
  ArrowRight,
  Database,
  Compass,
} from 'lucide-react';
import { formatNumber, saoBadgeClass } from '../api';

export default function DashboardView({
  stats,
  loading,
  onNavigate,
  onFilterBySao,
  onQuickAddHousehold,
  onQuickAddBuddhist,
  onQuickAddCauSieu,
}) {
  if (loading || !stats) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-32 rounded-2xl bg-white border border-[#E8DFD1]" />
        ))}
      </div>
    );
  }

  const maxStarCount = Math.max(1, ...stats.saoBreakdown.map((s) => s.count));

  return (
    <div className="space-y-6">
      {/* Welcome Banner + Quick Actions */}
      <div className="bg-gradient-to-r from-[#7B1E14] via-[#8E2519] to-[#6B1A11] rounded-2xl p-6 text-white shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-[#F2D18F] font-medium">
            Chùa Chơn Giác · Năm {stats.year} ({stats.yearCanChi})
          </p>
          <h3 className="font-serif-vn text-2xl font-bold mt-1">
            Hệ thống quản lý Phật tử Cúng Sao · Cầu An · Cầu Siêu
          </h3>
        </div>
        <div className="flex flex-wrap gap-2.5 shrink-0">
          <button
            onClick={onQuickAddBuddhist}
            className="px-4 py-2.5 rounded-xl bg-[#E8B857] hover:bg-[#DBA740] text-[#2B1712] font-semibold text-sm flex items-center gap-2 shadow-sm transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Thêm Phật tử
          </button>
          <button
            onClick={onQuickAddHousehold}
            className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-medium text-sm flex items-center gap-2 border border-white/20 transition cursor-pointer"
          >
            <Home className="w-4 h-4" />
            Thêm Hộ mới
          </button>
          <button
            onClick={onQuickAddCauSieu}
            className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-medium text-sm flex items-center gap-2 border border-white/20 transition cursor-pointer"
          >
            <Flame className="w-4 h-4" />
            Thêm Cầu Siêu
          </button>
          <button
            onClick={() => onNavigate('tu_vi')}
            className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-medium text-sm flex items-center gap-2 border border-white/20 transition cursor-pointer"
          >
            <Compass className="w-4 h-4" />
            Tra Tử Vi
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          onClick={() => onNavigate('households')}
          className="text-left bg-white rounded-2xl p-5 border border-[#E8DFD1] hover:border-[#C89436] shadow-xs transition group cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#725F4E]">Tổng Hộ Gia Đình</span>
            <div className="w-10 h-10 rounded-xl bg-[#FDF3E3] text-[#A86F1B] flex items-center justify-center">
              <Home className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-bold text-[#2A1F1A] mt-3">{formatNumber(stats.totalHouseholds)}</p>
          <p className="text-xs text-[#8D7A67] mt-2 flex items-center gap-1 group-hover:text-[#8C2318]">
            Xem danh sách hộ & in sớ <ArrowRight className="w-3.5 h-3.5" />
          </p>
        </button>

        <button
          onClick={() => onNavigate('buddhists')}
          className="text-left bg-white rounded-2xl p-5 border border-[#E8DFD1] hover:border-[#C89436] shadow-xs transition group cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#725F4E]">Tổng Phật Tử</span>
            <div className="w-10 h-10 rounded-xl bg-[#FBECEB] text-[#8C2318] flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-bold text-[#2A1F1A] mt-3">{formatNumber(stats.totalBuddhists)}</p>
          <p className="text-xs text-[#8D7A67] mt-2">
            Cúng sao: <strong className="text-[#4A3B32]">{formatNumber(stats.totalCungSao)}</strong> · Cầu an:{' '}
            <strong className="text-[#4A3B32]">{formatNumber(stats.totalCauAn)}</strong>
          </p>
        </button>

        <button
          onClick={() => onFilterBySao('', 'bad')}
          className="text-left bg-white rounded-2xl p-5 border border-[#E8DFD1] hover:border-red-300 shadow-xs transition group cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#725F4E]">Sao Hạn Nặng ({stats.year})</span>
            <div className="w-10 h-10 rounded-xl bg-red-50 text-red-700 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-bold text-red-700 mt-3">{formatNumber(stats.badStarCount)}</p>
          <p className="text-xs text-[#8D7A67] mt-2">
            La Hầu · Kế Đô · Thái Bạch (Cúng căn: {formatNumber(stats.cungCanCount)})
          </p>
        </button>

        <button
          onClick={() => onNavigate('cau_sieu')}
          className="text-left bg-white rounded-2xl p-5 border border-[#E8DFD1] hover:border-[#C89436] shadow-xs transition group cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#725F4E]">Hồ Sơ Cầu Siêu</span>
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center">
              <Flame className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-bold text-[#2A1F1A] mt-3">{formatNumber(stats.totalCauSieu)}</p>
          <p className="text-xs text-[#8D7A67] mt-2 flex items-center gap-1 group-hover:text-[#8C2318]">
            Năm {stats.year}: {formatNumber(stats.totalCauSieuYear)} hương linh <ArrowRight className="w-3.5 h-3.5" />
          </p>
        </button>
      </div>

      {/* Star Distribution + Import Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Star Breakdown */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-[#E8DFD1] p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h4 className="font-bold text-[#2A1F1A] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#C48B28]" />
                Thống kê Cửu Diệu Sao năm {stats.year} ({stats.yearCanChi})
              </h4>
              <p className="text-xs text-[#857260] mt-0.5">
                Nhấn vào từng sao để lọc nhanh danh sách Phật tử cần cúng sao giải hạn
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {stats.saoBreakdown.map((item) => {
              const pct = Math.round((item.count / maxStarCount) * 100);
              const barColor =
                item.level === 'bad'
                  ? 'bg-red-500'
                  : item.level === 'good'
                  ? 'bg-emerald-500'
                  : item.level === 'cungcan'
                  ? 'bg-purple-500'
                  : item.level === 'medium'
                  ? 'bg-amber-500'
                  : 'bg-stone-400';

              return (
                <button
                  key={item.sao}
                  onClick={() => onFilterBySao(item.sao, '')}
                  className="w-full text-left group hover:bg-[#FAF6EE] p-2 -mx-2 rounded-xl transition cursor-pointer"
                >
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${saoBadgeClass(
                        item.level
                      )}`}
                    >
                      {item.sao}
                    </span>
                    <span className="font-semibold text-[#2A1F1A] group-hover:text-[#8C2318]">
                      {formatNumber(item.count)} Phật tử
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#F2ECE1] overflow-hidden">
                    <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Source MDB History + Shortcuts */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-[#E8DFD1] p-6 shadow-xs">
            <h4 className="font-bold text-[#2A1F1A] flex items-center gap-2 mb-3">
              <Database className="w-4 h-4 text-[#8C2318]" />
              Dữ liệu đã nhập từ Access
            </h4>
            <div className="space-y-3">
              {stats.importLogs.slice(0, 5).map((log) => (
                <div
                  key={log.id}
                  className="p-3 rounded-xl bg-[#FAF7F2] border border-[#EFE6D8] text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#2A1F1A] truncate" title={log.filename}>
                      {log.filename}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#F0E2CA] text-[#7B4F12] font-semibold shrink-0">
                      {log.source_year}
                    </span>
                  </div>
                  <p className="text-[#786554]">
                    Đọc {formatNumber(log.total_rows)} dòng · +{formatNumber(log.households_added)} hộ · +
                    {formatNumber(log.buddhists_added)} Phật tử mới
                  </p>
                </div>
              ))}
            </div>
            <button
              onClick={() => onNavigate('import_export')}
              className="w-full mt-4 py-2.5 rounded-xl border border-[#DFD1BC] hover:bg-[#FAF4EA] text-sm font-medium text-[#5C4534] flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Nhập thêm file .MDB / Xuất Excel
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-[#E8DFD1] p-6 shadow-xs">
            <h4 className="font-bold text-[#2A1F1A] mb-3">Tỷ lệ Nam / Nữ</h4>
            <div className="grid grid-cols-2 gap-3">
              {stats.genderBreakdown.map((g) => (
                <div key={g.gender} className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#EFE6D8] text-center">
                  <p className="text-xs text-[#7E6B5A]">{g.gender}</p>
                  <p className="text-xl font-bold text-[#2A1F1A] mt-1">{formatNumber(g.count)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
