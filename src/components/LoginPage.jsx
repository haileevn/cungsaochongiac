import React, { useState } from 'react';
import { Lock, User, Eye, EyeOff, AlertCircle, Sparkles } from 'lucide-react';
import { api } from '../api';
import { useToast } from './ToastProvider';

export default function LoginPage({ onLogin }) {
  const toast = useToast();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.login(username.trim(), password);
      onLogin(res.user);
    } catch (err) {
      const msg = err.message || 'Đăng nhập thất bại.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-[#FBF6EE] via-[#F5EBD9] to-[#EFE0C7]">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-xl border border-[#E5D7C3] overflow-hidden">
          {/* Dignified Temple Header */}
          <div className="bg-gradient-to-r from-[#7B1E14] via-[#8F2418] to-[#7B1E14] px-8 py-8 text-center text-[#FDF8EE] relative">
            <div className="mx-auto w-16 h-16 rounded-full bg-[#C89436]/20 border border-[#E5BE6F]/50 flex items-center justify-center mb-4">
              <Sparkles className="w-8 h-8 text-[#F2CE82]" />
            </div>
            <p className="text-xs uppercase tracking-[0.22em] text-[#F0D194] font-medium mb-1">
              Hệ Thống Quản Lý Nội Bộ
            </p>
            <h1 className="font-serif-vn text-2xl font-bold tracking-wide text-white">
              CHÙA CHƠN GIÁC
            </h1>
            <p className="text-sm text-[#F4E3C3] mt-1.5">
              Quản lý Phật tử · Cúng Sao · Cầu An · Cầu Siêu
            </p>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="p-8 space-y-5">
            {error && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-[#4A3B32] mb-1.5">
                Tên đăng nhập
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#9B8572] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Nhập tên đăng nhập (vd: admin)"
                  autoComplete="username"
                  required
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#DDD0BC] bg-[#FDFBF8] text-[#2A1F1A] placeholder-[#A89683] focus:outline-none focus:ring-2 focus:ring-[#8F2418]/25 focus:border-[#8F2418] transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#4A3B32] mb-1.5">
                Mật khẩu
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#9B8572] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu"
                  autoComplete="current-password"
                  required
                  className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-[#DDD0BC] bg-[#FDFBF8] text-[#2A1F1A] placeholder-[#A89683] focus:outline-none focus:ring-2 focus:ring-[#8F2418]/25 focus:border-[#8F2418] transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8C7662] hover:text-[#4A3B32] p-1"
                  title={showPw ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-[#8C2318] hover:bg-[#731B12] active:scale-[0.99] disabled:opacity-60 text-white font-semibold shadow-sm transition cursor-pointer"
            >
              {loading ? 'Đang xác thực...' : 'Đăng nhập vào hệ thống'}
            </button>

            <div className="pt-3 border-t border-[#EFE6D8] text-xs text-[#7E6B5A] text-center">
              <p>Khu vực dành riêng cho Ban Quản Trị & Thư Ký Chùa Chơn Giác.</p>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
