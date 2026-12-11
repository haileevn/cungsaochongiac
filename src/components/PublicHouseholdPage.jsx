import React, { useState, useEffect } from 'react';
import { Sparkles, MapPin, Users, Flame, Send, CheckCircle2, ChevronDown, ChevronUp, AlertCircle } from 'lucide-react';
import { api, saoBadgeClass } from '../api';

export default function PublicHouseholdPage({ token }) {
  const [year, setYear] = useState(2026);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedId, setExpandedId] = useState(null);

  // Update request form
  const [reqForm, setReqForm] = useState({
    requester_name: '',
    requester_phone: '',
    request_type: 'Thêm thành viên mới (bé mới sinh / người thân)',
    message: '',
  });
  const [sending, setSending] = useState(false);
  const [sentMsg, setSentMsg] = useState('');
  const [reqErr, setReqErr] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    api
      .getPublicHousehold(token, year)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Không tìm thấy hồ sơ.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token, year]);

  async function handleSendRequest(e) {
    e.preventDefault();
    setReqErr('');
    setSentMsg('');
    setSending(true);
    try {
      const res = await api.submitPublicQrRequest(token, reqForm);
      setSentMsg(res.message);
      setReqForm({
        requester_name: '',
        requester_phone: '',
        request_type: 'Thêm thành viên mới (bé mới sinh / người thân)',
        message: '',
      });
    } catch (err) {
      setReqErr(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#2A1F1A] pb-12">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#7B1E14] via-[#8E2519] to-[#6B1A11] text-white px-4 py-7 text-center shadow-sm">
        <div className="max-w-3xl mx-auto">
          <p className="text-[11px] uppercase tracking-[0.25em] text-[#F2D18F] font-semibold">
            Cổng Tra Cứu Phật Tử Trực Tuyến
          </p>
          <h1 className="font-serif-vn text-2xl sm:text-3xl font-bold mt-1">CHÙA CHƠN GIÁC</h1>
          <p className="text-xs sm:text-sm text-[#F4E3C3] mt-1">
            Tra cứu Sao Hạn · Cầu An · Cầu Siêu · Tử Vi Gia Đình
          </p>
          <div className="mt-4 inline-flex items-center gap-2 bg-black/20 border border-white/20 rounded-xl px-3 py-1.5 text-xs">
            <span>Năm xem:</span>
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="bg-transparent font-bold text-[#F6D68E] focus:outline-none cursor-pointer"
            >
              <option value={2027} className="text-black">2027 (Đinh Mùi)</option>
              <option value={2026} className="text-black">2026 (Bính Ngọ)</option>
              <option value={2025} className="text-black">2025 (Ất Tỵ)</option>
            </select>
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 mt-6 space-y-5">
        {loading ? (
          <div className="bg-white rounded-2xl border border-[#E8DFD1] p-10 text-center text-[#857260] text-sm">
            Đang tải hồ sơ gia đình...
          </div>
        ) : error ? (
          <div className="bg-white rounded-2xl border border-red-200 p-8 text-center space-y-2">
            <AlertCircle className="w-8 h-8 text-red-600 mx-auto" />
            <p className="font-bold text-red-800">{error}</p>
            <p className="text-xs text-[#7E6B5A]">Vui lòng liên hệ Văn phòng Chùa Chơn Giác để kiểm tra lại mã QR.</p>
          </div>
        ) : (
          <>
            {/* Family Banner */}
            <div className="bg-white rounded-2xl border border-[#E5D7C3] p-4 sm:p-5 shadow-xs space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#8C2318] uppercase flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    Hồ sơ gia đình · Năm {data.year} ({data.yearCanChi})
                  </p>
                  <h2 className="font-serif-vn text-lg font-bold text-[#2A1F1A] mt-1">{data.household.address}</h2>
                  {data.household.head_name && (
                    <p className="text-xs text-[#6E5B49] mt-0.5">
                      Gia chủ: <strong>{data.household.head_name}</strong>
                    </p>
                  )}
                </div>
                {data.yearStatus && (
                  <div className="flex flex-wrap gap-1 justify-end">
                    {Boolean(data.yearStatus.paid) && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold">
                        Đã công đức {year}
                      </span>
                    )}
                    {Boolean(data.yearStatus.so_delivered) && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-semibold">
                        Đã nhận sớ
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Members Sao Han & Mini Tu Vi */}
            <div className="bg-white rounded-2xl border border-[#E5D7C3] overflow-hidden shadow-xs">
              <div className="px-4 sm:px-5 py-3.5 bg-[#FAF5EC] border-b border-[#EFE6D8] flex flex-wrap items-center justify-between gap-1.5">
                <h3 className="font-bold text-sm text-[#2A1F1A] flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#8C2318]" />
                  Danh sách thành viên & Sao Hạn năm {data.year} ({data.members.length} vị)
                </h3>
                <span className="text-[11px] text-[#857260]">Nhấn vào từng vị để xem chi tiết cúng sao</span>
              </div>

              <div className="divide-y divide-[#F2EAE0]">
                {data.members.map((m) => {
                  const open = expandedId === m.id;
                  return (
                    <div key={m.id} className="p-4">
                      <button
                        type="button"
                        onClick={() => setExpandedId(open ? null : m.id)}
                        className="w-full text-left flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-sm text-[#2A1F1A]">
                            {m.full_name}{' '}
                            <span className="font-normal text-xs text-[#7E6B5A]">
                              ({m.gender} · {m.age} tuổi · {m.can_chi})
                            </span>
                          </p>
                          <p className="text-xs text-[#6E5B49] mt-0.5">
                            Mệnh {m.nap_am} · Hạn: <strong>{m.han}</strong> · Tháng kỵ: {m.thang_ky}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${saoBadgeClass(m.sao_level)}`}>
                            {m.sao}
                          </span>
                          {open ? <ChevronUp className="w-4 h-4 text-[#8E7B68]" /> : <ChevronDown className="w-4 h-4 text-[#8E7B68]" />}
                        </div>
                      </button>

                      {open && (
                        <div className="mt-3 p-3.5 rounded-xl bg-[#FCF9F4] border border-[#EFE6D8] text-xs space-y-2 text-[#4A3B32]">
                          <p>
                            <strong className="text-[#8C2318]">Thái Tuế & Tam Tai:</strong> {m.thai_tue} · {m.tam_tai}
                          </p>
                          <p>
                            <strong>Ý nghĩa Sao {m.sao}:</strong> {m.sao_meaning}
                          </p>
                          <p>
                            <strong>Hướng dẫn dâng sao:</strong> {m.sao_ritual}
                          </p>
                          <p>
                            <strong>Lưu ý Hạn {m.han}:</strong> {m.han_meaning}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Cau Sieu if any */}
            {data.cauSieu.length > 0 && (
              <div className="bg-white rounded-2xl border border-[#E5D7C3] overflow-hidden shadow-xs">
                <div className="px-5 py-3.5 bg-[#FAF5EC] border-b border-[#EFE6D8]">
                  <h3 className="font-bold text-sm text-[#2A1F1A] flex items-center gap-2">
                    <Flame className="w-4 h-4 text-purple-700" />
                    Danh sách Hương Linh Cầu Siêu ({data.cauSieu.length})
                  </h3>
                </div>
                <div className="divide-y divide-[#F2EAE0] text-sm">
                  {data.cauSieu.map((cs) => (
                    <div key={cs.id} className="px-4 sm:px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-[#2A1F1A]">{cs.deceased_name}</p>
                        <p className="text-xs text-[#7E6B5A]">
                          {[cs.dharma_name && `PD: ${cs.dharma_name}`, cs.relation, cs.death_date_lunar && `Ngày mất: ${cs.death_date_lunar}`]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      </div>
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                        {cs.ritual_occasion} ({cs.ritual_year})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Buddhist Update Request Form */}
            <div className="bg-white rounded-2xl border border-[#E5D7C3] p-5 shadow-xs">
              <h3 className="font-bold text-sm text-[#2A1F1A] flex items-center gap-2 mb-1">
                <Sparkles className="w-4 h-4 text-[#C48B28]" />
                Gửi yêu cầu cập nhật thông tin đến Văn phòng Chùa
              </h3>
              <p className="text-xs text-[#7E6B5A] mb-4">
                Gia đình có thêm bé mới sinh, đổi số điện thoại, sửa năm sinh hay đăng ký thêm Cầu Siêu? Hãy gửi thông tin bên dưới để thư ký chùa duyệt cập nhật.
              </p>

              {sentMsg && (
                <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{sentMsg}</span>
                </div>
              )}
              {reqErr && (
                <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{reqErr}</span>
                </div>
              )}

              <form onSubmit={handleSendRequest} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={reqForm.requester_name}
                    onChange={(e) => setReqForm({ ...reqForm, requester_name: e.target.value })}
                    placeholder="Họ tên người gửi *"
                    className="px-3.5 py-2 rounded-xl border border-[#DDD0BC] text-sm"
                  />
                  <input
                    type="text"
                    value={reqForm.requester_phone}
                    onChange={(e) => setReqForm({ ...reqForm, requester_phone: e.target.value })}
                    placeholder="Số điện thoại / Zalo liên hệ"
                    className="px-3.5 py-2 rounded-xl border border-[#DDD0BC] text-sm"
                  />
                </div>
                <select
                  value={reqForm.request_type}
                  onChange={(e) => setReqForm({ ...reqForm, request_type: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DDD0BC] bg-white text-sm"
                >
                  <option>Thêm thành viên mới (bé mới sinh / người thân)</option>
                  <option>Sửa họ tên / năm sinh / pháp danh</option>
                  <option>Cập nhật số điện thoại / địa chỉ</option>
                  <option>Đăng ký thêm Cầu Siêu / Hương Linh</option>
                  <option>Yêu cầu khác</option>
                </select>
                <textarea
                  rows={3}
                  required
                  value={reqForm.message}
                  onChange={(e) => setReqForm({ ...reqForm, message: e.target.value })}
                  placeholder="Ghi rõ họ tên, năm sinh, giới tính hoặc nội dung cần chỉnh sửa..."
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DDD0BC] text-sm"
                />
                <button
                  type="submit"
                  disabled={sending}
                  className="px-5 py-2.5 rounded-xl bg-[#8C2318] hover:bg-[#731B12] disabled:opacity-50 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  {sending ? 'Đang gửi...' : 'Gửi đến Văn phòng Chùa'}
                </button>
              </form>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
