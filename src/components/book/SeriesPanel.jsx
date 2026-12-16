import { useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { useApi } from '../../hooks/useApi';
import { useToast } from '../ui/ToastProvider';
import Section from '../ui/Section';
import Button from '../ui/Button';
import BookButton from '../ui/BookButton';

const field = 'bg-surface border border-stone-300 rounded-xl px-3 py-2.5 text-ink placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-brand-400';
const place = (b) => b.seriesIndex ?? 999;

/** The series a book belongs to, with the others on the shelf in reading order. */
export default function SeriesPanel({ book, books, onUpdate, onOpenBook, onPersistCover }) {
  const api = useApi();
  const toast = useToast();
  const [draft, setDraft] = useState(null); // { name, number } while editing
  const [busy, setBusy] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    const number = parseFloat(draft.number);
    const ok = await onUpdate({ series: draft.name.trim(), seriesIndex: draft.name.trim() && Number.isFinite(number) ? number : null });
    if (ok !== false) setDraft(null);
  };

  const find = async () => {
    setBusy(true);
    try {
      const text = await api.generateAI(
        `Is the book "${book.title}" by ${book.author} part of a book series? If yes, reply EXACTLY:\nSeries: <series name>\nNumber: <book number as a digit>\n` +
        'If it is a standalone book, reply with just: none'
      );
      if (/^\s*none[.!]?\s*$/i.test(text.trim())) { toast.success('This looks like a standalone book.'); return; }
      const name = (text.match(/Series\s*:\s*(.+)/i)?.[1] || '').replace(/\*+/g, '').trim();
      if (!name) { toast.error('Couldn’t tell whether this is part of a series.'); return; }
      setDraft({ name, number: text.match(/Number\s*:\s*([\d.]+)/i)?.[1] || '' }); // theirs to check before saving
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const series = (book.series || '').toLowerCase();
  const together = series ? books.filter((b) => (b.series || '').toLowerCase() === series).sort((a, b) => place(a) - place(b) || a.title.localeCompare(b.title)) : [];

  return (
    <Section title="Series">
      {draft ? (
        <form onSubmit={save} className="flex flex-wrap gap-2 max-w-lg">
          <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} maxLength={300} aria-label="Series name" placeholder="Series name" className={`${field} flex-1 min-w-40`} />
          <input type="number" step="any" value={draft.number} onChange={(e) => setDraft({ ...draft, number: e.target.value })} aria-label="Number in the series" placeholder="No." className={`${field} w-20`} />
          <Button type="submit" pill={false}>Save</Button>
          <Button type="button" variant="ghost" pill={false} onClick={() => setDraft(null)}>Cancel</Button>
        </form>
      ) : (
        <>
          <p className="text-stone-700">
            {book.series ? <><span className="font-semibold text-ink">{book.series}</span>{book.seriesIndex != null && `, book ${book.seriesIndex}`}</> : 'Not part of a series, as far as your shelf knows.'}
          </p>
          {together.length > 1 && (
            <ol className="flex gap-4 overflow-x-auto no-scrollbar pt-3 pb-3">
              {together.map((b) => (
                <li key={b._id} className="w-16 shrink-0" aria-current={b._id === book._id || undefined}>
                  <BookButton book={b} onOpen={(x) => x._id !== book._id && onOpenBook(x)} onPersistCover={onPersistCover} className={`w-16 h-24 ${b._id === book._id ? 'outline-2 outline-offset-3 outline-brand-500' : ''}`} titleClass="text-[11px]" />
                  <span className="block text-center text-sm text-stone-600 mt-2 tabular-nums">{b.seriesIndex ?? ''}</span>
                </li>
              ))}
            </ol>
          )}
          <div className="flex flex-wrap gap-2 mt-3 -ml-3">
            <Button variant="ghost" size="sm" onClick={() => setDraft({ name: book.series || '', number: book.seriesIndex ?? '' })}>{book.series ? 'Change' : 'Add it to one'}</Button>
            {!book.series && (
              <Button variant="ghost" size="sm" onClick={find} disabled={busy}>
                {busy ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />} Look it up
              </Button>
            )}
          </div>
        </>
      )}
    </Section>
  );
}
