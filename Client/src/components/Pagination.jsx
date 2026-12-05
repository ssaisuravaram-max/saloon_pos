import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ page, pages, total, onChange }) {
  if (!total) return null;
  return (
    <div className="flex items-center justify-between border-t border-mauve/50 px-4 py-3 text-sm text-navy/70">
      <span>{total} total</span>
      <div className="flex items-center gap-2">
        <button className="btn btn-secondary px-2" aria-label="Previous page" disabled={page <= 1} onClick={() => onChange(page - 1)}>
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span>
          Page {page} of {pages}
        </span>
        <button className="btn btn-secondary px-2" aria-label="Next page" disabled={page >= pages} onClick={() => onChange(page + 1)}>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
