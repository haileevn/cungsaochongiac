import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatNumber } from '../api';

export default function Pagination({ page, totalPages, total, limit, onPageChange }) {
  if (total === 0) return null;
  const from = (page - 1) * limit + 1;
  const to = Math.min(total, page * limit);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-[#EFE6D8] bg-[#FCF9F4] text-sm">
      <p className="text-[#6F5C4B]">
        Hiển thị <span className="font-semibold text-[#2A1F1A]">{formatNumber(from)}–{formatNumber(to)}</span> trên tổng số{' '}
        <span className="font-semibold text-[#2A1F1A]">{formatNumber(total)}</span> mục
      </p>
      <div className="flex items-center gap-1.5">
        <button
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="px-3 py-1.5 rounded-lg border border-[#E2D5C1] bg-white hover:bg-[#FAF4EA] disabled:opacity-40 flex items-center gap-1 text-[#4A3B32] cursor-pointer disabled:cursor-not-allowed"
        >
          <ChevronLeft className="w-4 h-4" />
          Trước
        </button>
        <span className="px-3 py-1.5 text-xs font-semibold text-[#5C4938]">
          Trang {page} / {totalPages}
        </span>
        <button
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="px-3 py-1.5 rounded-lg border border-[#E2D5C1] bg-white hover:bg-[#FAF4EA] disabled:opacity-40 flex items-center gap-1 text-[#4A3B32] cursor-pointer disabled:cursor-not-allowed"
        >
          Sau
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
