import { useState } from 'react';
import Button from '../ui/Button';
import { useToast } from '../ui/ToastProvider';
import { logPage } from '../../lib/progress';
import { filledMessage } from '../../lib/readingDates';

/** "I'm on page N": the one thing a reader does most. `children` sit beside the button. */
export default function QuickLog({ book, onUpdate, bar = true, children }) {
  const toast = useToast();
  const total = book.totalPages || 1;
  const [page, setPage] = useState('');
  const pct = Math.min(100, Math.round(((book.currentPage || 0) / total) * 100));

  const save = async (e) => {
    e.preventDefault();
    const n = parseInt(page, 10);
    if (!Number.isFinite(n) || n < 0) return;
    const { updates, filled } = logPage(book, n);
    if ((await onUpdate(updates)) === false) return;
    setPage('');
    if (updates.status === 'read') toast.success(`You finished ${book.title}! It’s on the pile.`, 6000);
    else toast.success(filled.length ? filledMessage(filled) : `Saved. You’re on page ${updates.currentPage}.`);
  };

  return (
    <div>
      {bar && (
        <div className="h-2 rounded-full bg-brand-100 overflow-hidden mb-2" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`Progress in ${book.title}`}>
          <div className="h-full rounded-full bg-brand-500" style={{ width: `${pct}%` }} />
        </div>
      )}
      <p className="text-sm text-stone-600 tabular-nums">Page {book.currentPage || 0} of {total}{bar ? '' : `, ${pct}% of the way`}</p>
      <form onSubmit={save} className="flex flex-wrap items-center gap-2 mt-3">
        <label htmlFor={`page-${book._id}`} className="sr-only">What page are you on now?</label>
        <input
          id={`page-${book._id}`}
          type="number"
          inputMode="numeric"
          min="0"
          max={total}
          value={page}
          onChange={(e) => setPage(e.target.value)}
          placeholder="Page"
          className="w-20 bg-surface border border-stone-300 rounded-xl px-3 py-2.5 text-ink tabular-nums placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-brand-400"
        />
        <Button type="submit" pill={false} className="py-2.5" disabled={page === ''}>I’m here</Button>
        {children}
      </form>
    </div>
  );
}
