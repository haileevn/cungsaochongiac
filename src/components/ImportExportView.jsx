import React, { useState, useEffect, useCallback } from 'react';
import { Upload, Download, CheckCircle2, AlertCircle, Database, FileSpreadsheet } from 'lucide-react';
import { api, formatNumber } from '../api';
import { useToast } from './ToastProvider';

export default function ImportExportView({ selectedYear, onImported }) {
  const toast = useToast();
  const [file, setFile] = useState(null);
  const [sourceYear, setSourceYear] = useState(String(selectedYear));
  const [sourceTag, setSourceTag] = useState('');
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [logs, setLogs] = useState([]);

  const loadLogs = useCallback(async () => {
    try {
      const res = await api.getImportLogs();
      setLogs(res.logs || []);
    } catch (_) {}
  }, []);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  async function handleImport(e) {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    setError('');
    setResult(null);
    try {
      const res = await api.importMdb(file, sourceYear ? Number(sourceYear) : undefined, sourceTag || file.name);
      setResult(res.result);
      toast.success(
        `Đã nhập "${res.result.filename}" (+${formatNumber(res.result.householdsAdded)} hộ, +${formatNumber(res.result.buddhistsAdded)} Phật tử mới).`,
        { title: 'Nhập Access thành công', duration: 5000 }
      );
      setFile(null);
      setSourceTag('');
      loadLogs();
      onImported?.();
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Import MDB */}
        <div className="bg-white rounded-2xl border border-[#E8DFD1] p-6 shadow-xs">
          <div className="flex items-center gap-2.5 mb-2">
            <div className="w-10 h-10 rounded-xl bg-[#FBECEB] text-[#8C2318] flex items-center justify-center">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-[#2A1F1A]">Nhập thêm file Access (.MDB)</h3>
              <p className="text-xs text-[#857260]">
                Tự động chuyển font VNI-Windows sang Unicode chuẩn & chống trùng lặp
              </p>
            </div>
          </div>

          <form onSubmit={handleImport} className="mt-4 space-y-4">
            {error && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {result && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
                <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
                <div>
                  <p className="font-semibold">Nhập file “{result.filename}” thành công (Năm {result.sourceYear})!</p>
                  <p className="text-xs mt-1">
                    Đã đọc {formatNumber(result.totalRows)} dòng · Thêm {formatNumber(result.householdsAdded)} hộ mới · Thêm{' '}
                    {formatNumber(result.buddhistsAdded)} Phật tử mới · Cập nhật {formatNumber(result.buddhistsUpdated)} Phật tử trùng khớp.
                  </p>
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-[#4A3B32] mb-1.5">Chọn file Microsoft Access (.MDB)</label>
              <input
                type="file"
                accept=".mdb,.MDB,.mdb_2,*"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                required
                className="w-full text-sm text-[#4A3B32] file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-[#FAF2E3] file:text-[#8C2318] hover:file:bg-[#F3E5CA] border border-[#DDD0BC] rounded-xl p-1.5 cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-[#4A3B32] mb-1">Năm của file Access</label>
                <input
                  type="number"
                  value={sourceYear}
                  onChange={(e) => setSourceYear(e.target.value)}
                  placeholder="Để trống để tự nhận diện"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DDD0BC] text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#4A3B32] mb-1">Nhãn nguồn (tùy chọn)</label>
                <input
                  type="text"
                  value={sourceTag}
                  onChange={(e) => setSourceTag(e.target.value)}
                  placeholder="VD: 2027 (Bổ sung)"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DDD0BC] text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={!file || uploading}
              className="w-full py-2.5 rounded-xl bg-[#8C2318] hover:bg-[#731B12] disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              {uploading ? 'Đang giải mã & nhập dữ liệu...' : 'Tải lên và gộp vào cơ sở dữ liệu'}
            </button>
          </form>
        </div>

        {/* Export CSV / Excel */}
        <div className="bg-white rounded-2xl border border-[#E8DFD1] p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 mb-2">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-[#2A1F1A]">Xuất danh sách ra Excel (CSV UTF-8)</h3>
                <p className="text-xs text-[#857260]">
                  Chuẩn UTF-8 có BOM — mở trực tiếp bằng Microsoft Excel không bị lỗi font tiếng Việt
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-3">
              <a
                href={`/api/export/csv?type=buddhists&year=${selectedYear}`}
                className="flex items-center justify-between p-4 rounded-xl border border-[#E5D7C3] hover:border-[#8C2318] hover:bg-[#FCF8F0] transition"
              >
                <div>
                  <p className="font-semibold text-sm text-[#2A1F1A]">
                    Danh sách Phật tử & Sao Hạn năm {selectedYear}
                  </p>
                  <p className="text-xs text-[#857260] mt-0.5">
                    Đầy đủ Địa chỉ, Họ tên, Tuổi, Sanh năm, Sao, Hạn, Tháng kỵ
                  </p>
                </div>
                <Download className="w-5 h-5 text-[#8C2318] shrink-0" />
              </a>

              <a
                href={`/api/export/csv?type=households&year=${selectedYear}`}
                className="flex items-center justify-between p-4 rounded-xl border border-[#E5D7C3] hover:border-[#8C2318] hover:bg-[#FCF8F0] transition"
              >
                <div>
                  <p className="font-semibold text-sm text-[#2A1F1A]">Danh sách Hộ Gia Đình</p>
                  <p className="text-xs text-[#857260] mt-0.5">
                    Tổng hợp theo địa chỉ, gia chủ, SĐT, số thành viên & loại lễ đăng ký
                  </p>
                </div>
                <Download className="w-5 h-5 text-[#8C2318] shrink-0" />
              </a>

              <a
                href={`/api/export/csv?type=cau_sieu&year=${selectedYear}`}
                className="flex items-center justify-between p-4 rounded-xl border border-[#E5D7C3] hover:border-[#8C2318] hover:bg-[#FCF8F0] transition"
              >
                <div>
                  <p className="font-semibold text-sm text-[#2A1F1A]">Danh sách Cầu Siêu · Hương Linh</p>
                  <p className="text-xs text-[#857260] mt-0.5">
                    Họ tên Hương Linh, Pháp danh, Ngày mất ÂL, Tín chủ & Dịp lễ
                  </p>
                </div>
                <Download className="w-5 h-5 text-[#8C2318] shrink-0" />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Import History */}
      <div className="bg-white rounded-2xl border border-[#E8DFD1] shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#EFE6D8] flex items-center gap-2">
          <Database className="w-4 h-4 text-[#8C2318]" />
          <h4 className="font-bold text-sm text-[#2A1F1A]">Lịch sử nhập dữ liệu Access (.MDB)</h4>
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden divide-y divide-[#EFE6D8]">
          {logs.map((l) => (
            <div key={l.id} className="p-3.5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold text-sm text-[#2A1F1A] break-all">{l.filename}</p>
                <span className="px-2 py-0.5 rounded bg-[#FAF2E3] text-[#8C2318] text-xs font-bold shrink-0">
                  {l.source_year}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs bg-[#FAF6EE] rounded-lg px-2.5 py-2">
                <div>
                  <span className="text-[#8E7B68]">Tổng dòng: </span>
                  <strong className="text-[#2A1F1A]">{formatNumber(l.total_rows)}</strong>
                </div>
                <div>
                  <span className="text-[#8E7B68]">Hộ mới: </span>
                  <strong className="text-emerald-700">+{formatNumber(l.households_added)}</strong>
                </div>
                <div>
                  <span className="text-[#8E7B68]">Phật tử mới: </span>
                  <strong className="text-emerald-700">+{formatNumber(l.buddhists_added)}</strong>
                </div>
                <div>
                  <span className="text-[#8E7B68]">Gộp/Cập nhật: </span>
                  <strong className="text-[#5C4938]">{formatNumber(l.buddhists_updated)}</strong>
                </div>
              </div>
              <p className="text-[11px] text-[#857260]">
                Người nhập: <strong>{l.imported_by}</strong> · {l.imported_at}
              </p>
            </div>
          ))}
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#FAF5EC] text-[#5E4B3B] text-xs uppercase border-b border-[#EFE6D8]">
              <tr>
                <th className="px-4 py-2.5">Tên file</th>
                <th className="px-3 py-2.5 text-center">Năm</th>
                <th className="px-3 py-2.5 text-right">Tổng dòng</th>
                <th className="px-3 py-2.5 text-right">Hộ mới</th>
                <th className="px-3 py-2.5 text-right">Phật tử mới</th>
                <th className="px-3 py-2.5 text-right">Gộp/Cập nhật</th>
                <th className="px-3 py-2.5">Người nhập</th>
                <th className="px-4 py-2.5">Thời gian</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2EAE0]">
              {logs.map((l) => (
                <tr key={l.id} className="hover:bg-[#FCF8F0]">
                  <td className="px-4 py-2.5 font-medium text-[#2A1F1A]">{l.filename}</td>
                  <td className="px-3 py-2.5 text-center font-semibold text-[#8C2318]">{l.source_year}</td>
                  <td className="px-3 py-2.5 text-right">{formatNumber(l.total_rows)}</td>
                  <td className="px-3 py-2.5 text-right text-emerald-700 font-medium">+{formatNumber(l.households_added)}</td>
                  <td className="px-3 py-2.5 text-right text-emerald-700 font-medium">+{formatNumber(l.buddhists_added)}</td>
                  <td className="px-3 py-2.5 text-right text-[#7E6B5A]">{formatNumber(l.buddhists_updated)}</td>
                  <td className="px-3 py-2.5 text-xs text-[#6B5847]">{l.imported_by}</td>
                  <td className="px-4 py-2.5 text-xs text-[#857260]">{l.imported_at}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
