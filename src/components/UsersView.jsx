import React, { useState, useEffect, useCallback } from 'react';
import { KeyRound, UserPlus, Trash2, Shield, CheckCircle2, AlertCircle, Lock, Unlock } from 'lucide-react';
import { api } from '../api';
import { useToast } from './ToastProvider';

export default function UsersView({ currentUser }) {
  const toast = useToast();
  const isAdmin = currentUser?.role === 'admin';

  // Change own password
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwMsg, setPwMsg] = useState({ type: '', text: '' });
  const [pwSaving, setPwSaving] = useState(false);

  // Admin user management
  const [users, setUsers] = useState([]);
  const [newUser, setNewUser] = useState({ username: '', full_name: '', password: '', role: 'staff' });
  const [userError, setUserError] = useState('');
  const [creating, setCreating] = useState(false);

  const loadUsers = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const res = await api.listUsers();
      setUsers(res.users || []);
    } catch (_) {}
  }, [isAdmin]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  async function handleChangePassword(e) {
    e.preventDefault();
    setPwMsg({ type: '', text: '' });
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      const msg = 'Mật khẩu nhập lại không khớp.';
      setPwMsg({ type: 'error', text: msg });
      toast.warning(msg);
      return;
    }
    setPwSaving(true);
    try {
      await api.changePassword(pwForm.currentPassword, pwForm.newPassword);
      setPwMsg({ type: 'success', text: 'Đổi mật khẩu thành công!' });
      toast.success('Đổi mật khẩu thành công!');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setPwMsg({ type: 'error', text: err.message });
      toast.error(err.message);
    } finally {
      setPwSaving(false);
    }
  }

  async function handleCreateUser(e) {
    e.preventDefault();
    setUserError('');
    setCreating(true);
    try {
      await api.createUser(newUser);
      toast.success(`Đã tạo tài khoản @${newUser.username} thành công.`);
      setNewUser({ username: '', full_name: '', password: '', role: 'staff' });
      loadUsers();
    } catch (err) {
      setUserError(err.message);
      toast.error(err.message);
    } finally {
      setCreating(false);
    }
  }

  async function toggleActive(u) {
    try {
      await api.updateUser(u.id, { is_active: !u.is_active });
      toast.info(u.is_active ? `Đã khóa tài khoản @${u.username}.` : `Đã mở khóa tài khoản @${u.username}.`);
      loadUsers();
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function handleDeleteUser(u) {
    if (!window.confirm(`Xóa tài khoản "${u.username}" (${u.full_name})?`)) return;
    try {
      await api.deleteUser(u.id);
      toast.success(`Đã xóa tài khoản @${u.username}.`);
      loadUsers();
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Change own password */}
        <div className="bg-white rounded-2xl border border-[#E8DFD1] p-6 shadow-xs">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-10 h-10 rounded-xl bg-[#FAF2E3] text-[#A86F1B] flex items-center justify-center">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-[#2A1F1A]">Đổi mật khẩu cá nhân</h3>
              <p className="text-xs text-[#857260]">
                Đang đăng nhập: <strong>{currentUser.full_name}</strong> (@{currentUser.username})
              </p>
            </div>
          </div>

          <form onSubmit={handleChangePassword} className="space-y-3.5">
            {pwMsg.text && (
              <div
                className={`flex items-center gap-2 p-3 rounded-xl text-sm border ${
                  pwMsg.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-red-50 border-red-200 text-red-700'
                }`}
              >
                {pwMsg.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                <span>{pwMsg.text}</span>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-[#4A3B32] mb-1">Mật khẩu hiện tại</label>
              <input
                type="password"
                required
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-[#DDD0BC] text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#4A3B32] mb-1">Mật khẩu mới (ít nhất 8 ký tự)</label>
              <input
                type="password"
                required
                minLength={8}
                value={pwForm.newPassword}
                onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-[#DDD0BC] text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#4A3B32] mb-1">Nhập lại mật khẩu mới</label>
              <input
                type="password"
                required
                minLength={8}
                value={pwForm.confirmPassword}
                onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-[#DDD0BC] text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={pwSaving}
              className="px-5 py-2.5 rounded-xl bg-[#8C2318] hover:bg-[#731B12] text-white text-sm font-semibold cursor-pointer"
            >
              {pwSaving ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
            </button>
          </form>
        </div>

        {/* Create new staff user (Admin only) */}
        {isAdmin && (
          <div className="bg-white rounded-2xl border border-[#E8DFD1] p-6 shadow-xs">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-10 h-10 rounded-xl bg-[#FBECEB] text-[#8C2318] flex items-center justify-center">
                <UserPlus className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-[#2A1F1A]">Tạo tài khoản Thư Ký / Quản Trị</h3>
                <p className="text-xs text-[#857260]">Cấp tài khoản đăng nhập cho quý thầy / thư ký chùa</p>
              </div>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-3.5">
              {userError && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{userError}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[#4A3B32] mb-1">Tên đăng nhập</label>
                  <input
                    type="text"
                    required
                    value={newUser.username}
                    onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
                    placeholder="vd: thuky2"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DDD0BC] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#4A3B32] mb-1">Vai trò</label>
                  <select
                    value={newUser.role}
                    onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDD0BC] bg-white text-sm"
                  >
                    <option value="staff">Thư ký</option>
                    <option value="admin">Quản trị viên</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#4A3B32] mb-1">Họ tên hiển thị</label>
                <input
                  type="text"
                  required
                  value={newUser.full_name}
                  onChange={(e) => setNewUser({ ...newUser, full_name: e.target.value })}
                  placeholder="VD: Thầy Minh An / Cô Diệu Hạnh"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DDD0BC] text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#4A3B32] mb-1">Mật khẩu ban đầu</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newUser.password}
                  onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                  placeholder="Ít nhất 8 ký tự"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DDD0BC] text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={creating}
                className="px-5 py-2.5 rounded-xl bg-[#8C2318] hover:bg-[#731B12] text-white text-sm font-semibold cursor-pointer"
              >
                {creating ? 'Đang tạo...' : 'Tạo tài khoản'}
              </button>
            </form>
          </div>
        )}
      </div>

      {/* User List (Admin only) */}
      {isAdmin && (
        <div className="bg-white rounded-2xl border border-[#E8DFD1] shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#EFE6D8] flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#8C2318]" />
            <h4 className="font-bold text-sm text-[#2A1F1A]">Danh sách tài khoản hệ thống ({users.length})</h4>
          </div>

          {/* Mobile Card View for Users */}
          <div className="md:hidden divide-y divide-[#EFE6D8]">
            {users.map((u) => (
              <div key={u.id} className="p-3.5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-[#2A1F1A] break-words">{u.full_name}</p>
                    <p className="text-xs text-[#7E6B5A]">@{u.username}</p>
                  </div>
                  <div className="flex flex-wrap gap-1 justify-end shrink-0">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        u.role === 'admin'
                          ? 'bg-[#FBECEB] text-[#8C2318]'
                          : 'bg-[#F4EFE6] text-[#5C4938]'
                      }`}
                    >
                      {u.role === 'admin' ? 'Quản trị' : 'Thư ký'}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                        u.is_active
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-stone-200 text-stone-600'
                      }`}
                    >
                      {u.is_active ? 'Hoạt động' : 'Đã khóa'}
                    </span>
                  </div>
                </div>
                <p className="text-xs text-[#857260]">
                  Đăng nhập gần nhất: {u.last_login_at || 'Chưa đăng nhập'}
                </p>
                {u.id !== currentUser.id && (
                  <div className="pt-2 border-t border-[#F4ECE0] flex justify-end gap-2">
                    <button
                      onClick={() => toggleActive(u)}
                      className="px-3 py-1.5 rounded-lg border border-[#E2D5C1] bg-white text-[#5C4938] text-xs font-medium flex items-center gap-1 cursor-pointer"
                    >
                      {u.is_active ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                      {u.is_active ? 'Khóa' : 'Mở khóa'}
                    </button>
                    <button
                      onClick={() => handleDeleteUser(u)}
                      className="px-3 py-1.5 rounded-lg border border-red-200 bg-red-50/50 text-red-600 text-xs font-medium flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Xóa
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Desktop Table View for Users */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#FAF5EC] text-[#5E4B3B] text-xs uppercase border-b border-[#EFE6D8]">
                <tr>
                  <th className="px-4 py-2.5">Tên đăng nhập</th>
                  <th className="px-4 py-2.5">Họ tên</th>
                  <th className="px-3 py-2.5">Vai trò</th>
                  <th className="px-3 py-2.5">Trạng thái</th>
                  <th className="px-3 py-2.5">Đăng nhập gần nhất</th>
                  <th className="px-4 py-2.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EAE0]">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-[#FCF8F0]">
                    <td className="px-4 py-2.5 font-semibold text-[#2A1F1A]">@{u.username}</td>
                    <td className="px-4 py-2.5">{u.full_name}</td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                          u.role === 'admin'
                            ? 'bg-[#FBECEB] text-[#8C2318]'
                            : 'bg-[#F4EFE6] text-[#5C4938]'
                        }`}
                      >
                        {u.role === 'admin' ? 'Quản trị' : 'Thư ký'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          u.is_active
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-stone-200 text-stone-600'
                        }`}
                      >
                        {u.is_active ? 'Đang hoạt động' : 'Đã khóa'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-[#857260]">{u.last_login_at || 'Chưa đăng nhập'}</td>
                    <td className="px-4 py-2.5 text-right whitespace-nowrap">
                      {u.id !== currentUser.id && (
                        <>
                          <button
                            onClick={() => toggleActive(u)}
                            className="p-1.5 rounded-lg hover:bg-[#F3E9D8] text-[#5C4938] cursor-pointer"
                            title={u.is_active ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
                          >
                            {u.is_active ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                          </button>
                          <button
                            onClick={() => handleDeleteUser(u)}
                            className="p-1.5 rounded-lg hover:bg-red-50 text-red-600 ml-1 cursor-pointer"
                            title="Xóa tài khoản"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
