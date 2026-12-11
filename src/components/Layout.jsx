import React, { useState } from 'react';
import {
  LayoutDashboard,
  Home,
  Users,
  Flame,
  Sparkles,
  FileSpreadsheet,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  Calendar,
  Compass,
  Coins,
  Moon,
  BookHeart,
  HardDrive,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Tổng quan', icon: LayoutDashboard },
  { id: 'households', label: 'Hộ Gia Đình', icon: Home },
  { id: 'buddhists', label: 'Phật Tử · Cúng Sao & Cầu An', icon: Users },
  { id: 'cau_sieu', label: 'Cầu Siêu · Hương Linh', icon: Flame },
  { id: 'donations', label: 'Công Đức & Phiếu Thu', icon: Coins },
  { id: 'tu_vi', label: 'Tử Vi & Lá Số 12 Cung', icon: Compass },
  { id: 'lunar', label: 'Lịch Âm & Nhắc Lễ', icon: Moon },
  { id: 'quy_y', label: 'Quy Y Tam Bảo', icon: BookHeart },
  { id: 'sao_han', label: 'Bảng Tra Sao Hạn', icon: Sparkles },
  { id: 'import_export', label: 'Nhập Access / Xuất Excel', icon: FileSpreadsheet },
  { id: 'system_admin', label: 'Sao Lưu · Nhật Ký · QR', icon: HardDrive },
  { id: 'users', label: 'Tài Khoản & Bảo Mật', icon: ShieldCheck },
];

export default function Layout({
  user,
  activeTab,
  onTabChange,
  selectedYear,
  availableYears,
  yearCanChi,
  pendingQrRequests = 0,
  onYearChange,
  onLogout,
  children,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const years = availableYears && availableYears.length > 0 ? availableYears : [2027, 2026, 2025];

  return (
    <div className="min-h-screen flex bg-[#FAF7F2] overflow-x-clip">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-68 max-w-[85vw] bg-[#2B1712] text-[#F4EAE0] flex flex-col transition-transform duration-200 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#C89436] to-[#8C2318] flex items-center justify-center shadow-inner shrink-0">
              <Sparkles className="w-5 h-5 text-[#FFF7E6]" />
            </div>
            <div>
              <h1 className="font-serif-vn font-bold text-base tracking-wide text-[#FDF7EC] leading-tight">
                CHÙA CHƠN GIÁC
              </h1>
              <p className="text-[11px] text-[#D7BEA0] mt-0.5">Quản lý Phật tử</p>
            </div>
          </div>
          <button
            className="lg:hidden p-1 text-[#D7BEA0] hover:text-white"
            onClick={() => setMobileOpen(false)}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onTabChange(item.id);
                  setMobileOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                  active
                    ? 'bg-[#8C2318] text-white shadow-sm'
                    : 'text-[#DFCBB5] hover:bg-white/8 hover:text-white'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#F6D68E]' : 'text-[#BDA389]'}`} />
                <span className="truncate flex-1 text-left">{item.label}</span>
                {item.id === 'system_admin' && pendingQrRequests > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-[#E8B857] text-[#2B1712] text-[10px] font-bold">
                    {pendingQrRequests}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Logged-in User Footer */}
        <div className="p-4 border-t border-white/10 bg-black/15">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">{user.full_name}</p>
              <p className="text-xs text-[#C7B097] truncate">
                @{user.username} · {user.role === 'admin' ? 'Quản trị' : 'Thư ký'}
              </p>
            </div>
            <button
              onClick={onLogout}
              title="Đăng xuất"
              className="p-2 rounded-lg text-[#DFCBB5] hover:bg-white/10 hover:text-white transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-[#E8DFD1] px-3 sm:px-4 lg:px-7 py-2.5 sm:py-3 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-[#E5D7C3] text-[#5B4535] hover:bg-[#FAF5EC] shrink-0"
              aria-label="Mở menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-[#2A1F1A] truncate">
                {NAV_ITEMS.find((n) => n.id === activeTab)?.label || 'Quản lý'}
              </h2>
            </div>
          </div>

          {/* Year Selector */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1.5 sm:gap-2 bg-[#FAF4E8] border border-[#E5D5B9] rounded-xl px-2.5 sm:px-3 py-1.5">
              <Calendar className="w-4 h-4 text-[#8C2318] shrink-0" />
              <span className="text-xs font-medium text-[#6B5440] hidden sm:inline">Năm tính Sao Hạn:</span>
              <select
                value={selectedYear}
                onChange={(e) => onYearChange(Number(e.target.value))}
                className="bg-transparent text-sm font-bold text-[#8C2318] focus:outline-none cursor-pointer"
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
              {yearCanChi && (
                <span className="text-xs font-medium text-[#9A6B22] bg-[#F3E4C4] px-2 py-0.5 rounded-md hidden md:inline">
                  {yearCanChi}
                </span>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-3 sm:p-4 lg:p-7 max-w-[1440px] w-full mx-auto min-w-0">{children}</main>
      </div>
    </div>
  );
}
