import React, { useState, useEffect, useCallback } from 'react';
import {
  HardDrive,
  Download,
  Trash2,
  RotateCcw,
  History,
  Inbox,
  Check,
  X,
  Plus,
  Search,
  Eye,
} from 'lucide-react';
import { api } from '../api';
import Pagination from './Pagination';
import { useToast } from './ToastProvider';

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const ACTION_LABELS = {
  create: { label: 'Thêm mới', cls: 'bg-emerald-50 text-emerald-700' },
  update: { label: 'Cập nhật', cls: 'bg-sky-50 text-sky-700' },
  delete: { label: 'Xóa tạm', cls: 'bg-amber-50 text-amber-800' },
  restore: { label: 'Khôi phục', cls: 'bg-emerald-50 text-emerald-800' },
  purge: { label: 'Xóa hẳn', cls: 'bg-red-50 text-red-700' },
  merge: { label: 'Gộp hộ', cls: 'bg-purple-50 text-purple-700' },
  import: { label: 'Nhập MDB', cls: 'bg-indigo-50 text-indigo-700' },
  backup: { label: 'Sao lưu', cls: 'bg-teal-50 text-teal-700' },
  print: { label: 'In sớ', cls: 'bg-amber-50 text-amber-800' },
  approve: { label: 'Duyệt QR', cls: 'bg-emerald-50 text-emerald-700' },
  login: { label: 'Đăng nhập', cls: 'bg-stone-100 text-stone-700' },
};

export default function SystemAdminView({ currentUser, onOpenHousehold, onDataChanged }) {
  const toast = useToast();
  const isAdmin = currentUser?.role === 'admin';
  const [subTab, setSubTab] = useState('qr_requests'); // 'qr_requests' | 'trash' | 'audit' | 'backups'

  // QR Requests
  const [qrReqs, setQrReqs] = useState({ pendingCount: 0, items: [] });

  // Trash
  const [trash, setTrash] = useState({ total: 0, households: [], buddhists: [], cauSieu: [] });

  // Audit
  const [auditQ, setAuditQ] = useState('');
  const [auditAction, setAuditAction] = useState('');
  const [auditPage, setAuditPage] = useState(1);
  const [audit, setAudit] = useState({ items: [], total: 0, totalPages: 1, limit: 30 });

  // Backups
  const [backups, setBackups] = useState([]);
  const [creatingBackup, setCreatingBackup] = useState(false);

  const loadQrRequests = useCallback(async () => {
    try {
      const res = await api.listQrRequests();
      setQrReqs(res);
    } catch (err) {
      toast.error(err.message);
    }
  }, [toast]);

  const loadTrash = useCallback(async () => {
    try {
      const res = await api.listTrash();
      setTrash(res);
    } catch (err) {
      toast.error(err.message);
    }
  }, [toast]);

  const loadAudit = useCallback(async () => {
    try {
      const res = await api.listAuditLogs({ q: auditQ, action: auditAction, page: auditPage, limit: 30 });
      setAudit(res);
    } catch (err) {
      toast.error(err.message);
    }
  }, [auditQ, auditAction, auditPage, toast]);

  const loadBackups = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const res = await api.listBackups();
      setBackups(res.backups || []);
    } catch (err) {
      toast.error(err.message);
    }
  }, [isAdmin, toast]);

  useEffect(() => {
    loadQrRequests();
    loadTrash();
    loadBackups();
  }, [loadQrRequests, loadTrash, loadBackups]);

  useEffect(() => {
    if (subTab === 'audit') loadAudit();
  }, [subTab, loadAudit]);

  async function handleQrDecision(id, status) {
    try {
      await api.updateQrRequest(id, status);
      toast.success(status === 'approved' ? 'Đã đánh dấu đã duyệt yêu cầu.' : 'Đã từ chối yêu cầu.');
      loadQrRequests();
      onDataChanged?.();
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function handleRestore(type, id, label) {
    try {
      await api.restoreTrash(type, id);
      toast.success(`Đã khôi phục "${label}" từ thùng rác!`);
      loadTrash();
      onDataChanged?.();
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function handlePurge(type, id, label) {
    if (!window.confirm(`XÓA VĨNH VIỄN "${label}"? Thao tác này không thể khôi phục!`)) return;
    try {
      await api.purgeTrash(type, id);
      toast.info(`Đã xóa vĩnh viễn "${label}".`);
      loadTrash();
      onDataChanged?.();
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function handleCreateBackup() {
    setCreatingBackup(true);
    try {
      const res = await api.createBackup();
      toast.success(`Đã tạo bản sao lưu mới: ${res.backup.filename}`);
      loadBackups();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCreatingBackup(false);
    }
  }

  async function handleDeleteBackup(filename) {
    if (!window.confirm(`Xóa file sao lưu "${filename}"?`)) return;
    try {
      await api.deleteBackup(filename);
      toast.info(`Đã xóa bản sao lưu ${filename}.`);
      loadBackups();
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div className="space-y-5">
      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setSubTab('qr_requests')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer ${
            subTab === 'qr_requests'
              ? 'bg-[#8C2318] text-white'
              : 'bg-white border border-[#E5D7C3] text-[#5C4938] hover:bg-[#FAF4EA]'
          }`}
        >
          <Inbox className="w-4 h-4" />
          Yêu cầu từ Mã QR
          {qrReqs.pendingCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-[#2A1F1A] text-[10px] font-bold">
              {qrReqs.pendingCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setSubTab('trash')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer ${
            subTab === 'trash'
              ? 'bg-[#8C2318] text-white'
              : 'bg-white border border-[#E5D7C3] text-[#5C4938] hover:bg-[#FAF4EA]'
          }`}
        >
          <Trash2 className="w-4 h-4" />
          Thùng Rác Khôi Phục ({trash.total})
        </button>

        <button
          onClick={() => setSubTab('audit')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer ${
            subTab === 'audit'
              ? 'bg-[#8C2318] text-white'
              : 'bg-white border border-[#E5D7C3] text-[#5C4938] hover:bg-[#FAF4EA]'
          }`}
        >
          <History className="w-4 h-4" />
          Nhật Ký Chỉnh Sửa (Audit Log)
        </button>

        {isAdmin && (
          <button
            onClick={() => setSubTab('backups')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer ${
              subTab === 'backups'
                ? 'bg-[#8C2318] text-white'
                : 'bg-white border border-[#E5D7C3] text-[#5C4938] hover:bg-[#FAF4EA]'
            }`}
          >
            <HardDrive className="w-4 h-4" />
            Sao Lưu Dữ Liệu ({backups.length})
          </button>
        )}
      </div>

      {/* TAB 1: QR UPDATE REQUESTS */}
      {subTab === 'qr_requests' && (
        <div className="bg-white rounded-2xl border border-[#E8DFD1] shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 bg-[#FAF5EC] border-b border-[#EFE6D8] text-xs text-[#6E5B49]">
            Các yêu cầu cập nhật thành viên / SĐT do Phật tử gửi từ trang quét mã QR gia đình.
          </div>
          {qrReqs.items.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#857260]">Chưa có yêu cầu cập nhật nào từ mã QR.</div>
          ) : (
            <div className="divide-y divide-[#F2EAE0]">
              {qrReqs.items.map((r) => (
                <div key={r.id} className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          r.status === 'pending'
                            ? 'bg-amber-100 text-amber-900'
                            : r.status === 'approved'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-stone-100 text-stone-600'
                        }`}
                      >
                        {r.status === 'pending' ? 'Chờ duyệt' : r.status === 'approved' ? 'Đã xử lý' : 'Từ chối'}
                      </span>
                      <span className="text-xs font-bold text-[#8C2318]">{r.request_type}</span>
                      <span className="text-[11px] text-[#8E7B68]">{r.created_at}</span>
                    </div>
                    <p className="text-sm font-semibold text-[#2A1F1A]">
                      Hộ: {r.address}{' '}
                      <span className="font-normal text-xs text-[#7E6B5A]">
                        (Người gửi: {r.requester_name} {r.requester_phone ? `· ${r.requester_phone}` : ''})
                      </span>
                    </p>
                    <p className="text-sm text-[#4A3B32] bg-[#FAF7F2] p-2.5 rounded-xl border border-[#EFE6D8]">
                      {r.message}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => onOpenHousehold?.(r.household_id)}
                      className="px-3 py-1.5 rounded-lg border border-[#DDD0BC] hover:bg-[#FAF5EC] text-xs font-medium text-[#5C4938] flex items-center gap-1 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Mở hộ
                    </button>
                    {r.status === 'pending' && (
                      <>
                        <button
                          onClick={() => handleQrDecision(r.id, 'approved')}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Đã cập nhật
                        </button>
                        <button
                          onClick={() => handleQrDecision(r.id, 'rejected')}
                          className="px-2.5 py-1.5 rounded-lg bg-stone-200 hover:bg-stone-300 text-stone-700 text-xs font-semibold cursor-pointer"
                          title="Từ chối"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: TRASH / RESTORE */}
      {subTab === 'trash' && (
        <div className="space-y-4">
          {trash.total === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E8DFD1] py-14 text-center text-sm text-[#857260]">
              Thùng rác đang trống. Khi bạn xóa nhầm Hộ Gia Đình, Phật Tử hay hồ sơ Cầu Siêu, dữ liệu sẽ nằm ở đây để khôi phục lại an toàn.
            </div>
          ) : (
            <>
              {trash.households.length > 0 && (
                <div className="bg-white rounded-2xl border border-[#E8DFD1] overflow-hidden">
                  <div className="px-4 py-3 bg-[#FAF5EC] border-b border-[#EFE6D8] font-bold text-xs text-[#5C4938] uppercase">
                    Hộ Gia Đình đã xóa ({trash.households.length})
                  </div>
                  <div className="divide-y divide-[#F2EAE0]">
                    {trash.households.map((h) => (
                      <div key={h.id} className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-[#2A1F1A] break-words">{h.address}</p>
                          <p className="text-xs text-[#857260]">
                            Gia chủ: {h.head_name || '—'} · {h.member_count} thành viên · Xóa lúc: {h.deleted_at}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => handleRestore('household', h.id, h.address)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Khôi phục
                          </button>
                          <button
                            onClick={() => handlePurge('household', h.id, h.address)}
                            className="px-2.5 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 text-xs font-medium cursor-pointer"
                          >
                            Xóa hẳn
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {trash.buddhists.length > 0 && (
                <div className="bg-white rounded-2xl border border-[#E8DFD1] overflow-hidden">
                  <div className="px-4 py-3 bg-[#FAF5EC] border-b border-[#EFE6D8] font-bold text-xs text-[#5C4938] uppercase">
                    Phật Tử đã xóa ({trash.buddhists.length})
                  </div>
                  <div className="divide-y divide-[#F2EAE0]">
                    {trash.buddhists.map((b) => (
                      <div key={b.id} className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-[#2A1F1A]">
                            {b.full_name} ({b.gender} · SN {b.birth_year})
                          </p>
                          <p className="text-xs text-[#857260]">
                            Hộ: {b.address} · Xóa lúc: {b.deleted_at}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => handleRestore('buddhist', b.id, b.full_name)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Khôi phục
                          </button>
                          <button
                            onClick={() => handlePurge('buddhist', b.id, b.full_name)}
                            className="px-2.5 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 text-xs font-medium cursor-pointer"
                          >
                            Xóa hẳn
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {trash.cauSieu.length > 0 && (
                <div className="bg-white rounded-2xl border border-[#E8DFD1] overflow-hidden">
                  <div className="px-4 py-3 bg-[#FAF5EC] border-b border-[#EFE6D8] font-bold text-xs text-[#5C4938] uppercase">
                    Hồ sơ Cầu Siêu đã xóa ({trash.cauSieu.length})
                  </div>
                  <div className="divide-y divide-[#F2EAE0]">
                    {trash.cauSieu.map((cs) => (
                      <div key={cs.id} className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-[#2A1F1A]">{cs.deceased_name}</p>
                          <p className="text-xs text-[#857260]">
                            Tín chủ: {cs.petitioner_name || '—'} · Xóa lúc: {cs.deleted_at}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => handleRestore('cau_sieu', cs.id, cs.deceased_name)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Khôi phục
                          </button>
                          <button
                            onClick={() => handlePurge('cau_sieu', cs.id, cs.deceased_name)}
                            className="px-2.5 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 text-xs font-medium cursor-pointer"
                          >
                            Xóa hẳn
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* TAB 3: AUDIT LOG */}
      {subTab === 'audit' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-[#E8DFD1] p-4 shadow-xs flex flex-wrap gap-2.5 items-center">
            <div className="relative flex-1 min-w-[200px] max-w-md">
              <Search className="w-4 h-4 text-[#9B8572] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={auditQ}
                onChange={(e) => {
                  setAuditQ(e.target.value);
                  setAuditPage(1);
                }}
                placeholder="Tìm theo nội dung, người thao tác..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#DDD0BC] text-sm"
              />
            </div>
            <select
              value={auditAction}
              onChange={(e) => {
                setAuditAction(e.target.value);
                setAuditPage(1);
              }}
              className="px-3 py-2 rounded-xl border border-[#DDD0BC] bg-white text-xs font-medium"
            >
              <option value="">Tất cả thao tác</option>
              <option value="create">Thêm mới</option>
              <option value="update">Cập nhật</option>
              <option value="delete">Xóa tạm</option>
              <option value="restore">Khôi phục</option>
              <option value="merge">Gộp hộ trùng</option>
              <option value="backup">Sao lưu</option>
              <option value="login">Đăng nhập</option>
            </select>
          </div>

          <div className="bg-white rounded-2xl border border-[#E8DFD1] shadow-xs overflow-hidden">
            {/* Mobile Card View for Audit Log */}
            <div className="md:hidden divide-y divide-[#EFE6D8]">
              {audit.items.map((a) => {
                const badge = ACTION_LABELS[a.action] || { label: a.action, cls: 'bg-stone-100 text-stone-700' };
                return (
                  <div key={a.id} className="p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${badge.cls}`}>
                        {badge.label}
                      </span>
                      <span className="text-[11px] text-[#857260]">{a.created_at}</span>
                    </div>
                    <p className="text-xs font-semibold text-[#2A1F1A]">
                      {a.full_name} <span className="font-normal text-[#8E7B68]">(@{a.username})</span>
                    </p>
                    <p className="text-xs text-[#4A3B32] break-words leading-relaxed">{a.summary}</p>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table View for Audit Log */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#FAF5EC] text-[#5E4B3B] text-xs uppercase border-b border-[#EFE6D8]">
                  <tr>
                    <th className="px-4 py-3">Thời gian</th>
                    <th className="px-3 py-3">Tài khoản</th>
                    <th className="px-3 py-3">Thao tác</th>
                    <th className="px-4 py-3">Chi tiết</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2EAE0]">
                  {audit.items.map((a) => {
                    const badge = ACTION_LABELS[a.action] || { label: a.action, cls: 'bg-stone-100 text-stone-700' };
                    return (
                      <tr key={a.id} className="hover:bg-[#FCF8F0]">
                        <td className="px-4 py-2.5 text-xs text-[#7E6B5A] whitespace-nowrap">{a.created_at}</td>
                        <td className="px-3 py-2.5 text-xs font-semibold text-[#2A1F1A] whitespace-nowrap">
                          {a.full_name} <span className="font-normal text-[#8E7B68]">(@{a.username})</span>
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${badge.cls}`}>
                            {badge.label}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-xs text-[#4A3B32]">{a.summary}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination
              page={audit.page || auditPage}
              totalPages={audit.totalPages}
              total={audit.total}
              limit={audit.limit}
              onPageChange={setAuditPage}
            />
          </div>
        </div>
      )}

      {/* TAB 4: BACKUPS */}
      {subTab === 'backups' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-[#E8DFD1] p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h4 className="font-bold text-sm text-[#2A1F1A]">Sao Lưu Tự Động & Thủ Công (SQLite)</h4>
              <p className="text-xs text-[#7E6B5A] mt-0.5">
                Hệ thống tự động tạo 1 bản sao lưu sạch mỗi ngày vào thư mục <code>data/backups/</code> (lưu giữ 30 ngày gần nhất). Bạn có thể tạo bản sao lưu ngay và tải về máy/USB.
              </p>
            </div>
            <button
              onClick={handleCreateBackup}
              disabled={creatingBackup}
              className="px-4 py-2.5 rounded-xl bg-[#8C2318] hover:bg-[#731B12] disabled:opacity-50 text-white text-sm font-semibold flex items-center gap-2 shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {creatingBackup ? 'Đang sao lưu...' : 'Tạo bản sao lưu ngay'}
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-[#E8DFD1] shadow-xs overflow-hidden">
            {/* Mobile Card View for Backups */}
            <div className="md:hidden divide-y divide-[#EFE6D8]">
              {backups.map((b) => (
                <div key={b.filename} className="p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-mono text-xs font-bold text-[#2A1F1A] break-all">{b.filename}</p>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${
                        b.isAuto ? 'bg-sky-50 text-sky-700' : 'bg-amber-50 text-amber-800'
                      }`}
                    >
                      {b.isAuto ? 'Tự động' : 'Thủ công'}
                    </span>
                  </div>
                  <p className="text-xs text-[#7E6B5A]">
                    Dung lượng: <strong>{formatBytes(b.size)}</strong> · {new Date(b.createdAt).toLocaleString('vi-VN')}
                  </p>
                  <div className="pt-1.5 border-t border-[#F4ECE0] flex items-center justify-end gap-2">
                    <a
                      href={`/api/backups/download/${encodeURIComponent(b.filename)}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FAF2E3] hover:bg-[#F3E5CA] text-[#8C2318] text-xs font-semibold"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Tải về
                    </a>
                    {currentUser?.role === 'admin' && (
                      <button
                        onClick={() => handleDeleteBackup(b.filename)}
                        className="p-1.5 rounded-lg border border-red-200 bg-red-50/50 text-red-600 cursor-pointer"
                        title="Xóa bản sao lưu"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table View for Backups */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#FAF5EC] text-[#5E4B3B] text-xs uppercase border-b border-[#EFE6D8]">
                  <tr>
                    <th className="px-4 py-3">Tên file sao lưu</th>
                    <th className="px-3 py-3">Loại</th>
                    <th className="px-3 py-3 text-right">Dung lượng</th>
                    <th className="px-3 py-3">Thời gian tạo</th>
                    <th className="px-4 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2EAE0]">
                  {backups.map((b) => (
                    <tr key={b.filename} className="hover:bg-[#FCF8F0]">
                      <td className="px-4 py-2.5 font-mono text-xs font-semibold text-[#2A1F1A]">{b.filename}</td>
                      <td className="px-3 py-2.5">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            b.isAuto ? 'bg-sky-50 text-sky-700' : 'bg-amber-50 text-amber-800'
                          }`}
                        >
                          {b.isAuto ? 'Tự động hàng ngày' : 'Thủ công'}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right text-xs text-[#5C4938]">{formatBytes(b.size)}</td>
                      <td className="px-3 py-2.5 text-xs text-[#7E6B5A]">
                        {new Date(b.createdAt).toLocaleString('vi-VN')}
                      </td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap">
                        <a
                          href={`/api/backups/download/${encodeURIComponent(b.filename)}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FAF2E3] hover:bg-[#F3E5CA] text-[#8C2318] text-xs font-semibold"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Tải về
                        </a>
                        {currentUser?.role === 'admin' && (
                          <button
                            onClick={() => handleDeleteBackup(b.filename)}
                            className="p-1.5 rounded-lg hover:bg-red-50 text-red-600 ml-1 cursor-pointer"
                            title="Xóa bản sao lưu"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
