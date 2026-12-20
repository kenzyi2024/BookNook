import { useState } from 'react';
import { ChevronDown, Headphones, Trash2 } from 'lucide-react';
import { fmtShortDate, hmsToSeconds, secondsToHms } from '../../lib/format';
import { useToast } from '../ui/ToastProvider';
import { useUndo, insertAt } from '../../hooks/useUndo';
import { logPage } from '../../lib/progress';
import { filledMessage } from '../../lib/readingDates';
import Section from '../ui/Section';
import Chip from '../ui/Chip';
import Button from '../ui/Button';
import BookMap from './BookMap';
import ReadingDates from './ReadingDates';

const MODES = [
  ['page', 'Page'],
  ['pages', 'Pages read'],
  ['percent', 'Percent'],
  ['audio', 'Audiobook'],
];
const input = 'w-full bg-surface border border-stone-300 rounded-xl px-3 py-2.5 text-ink placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-brand-400';
const FEW = 6;

/** The Reading tab: where you are in the book, when you read it, and each sitting. */
export default function ReadingLog({ book, onUpdate }) {
  const remove = useUndo(book, onUpdate);
  const [all, setAll] = useState(false);
  const sessions = (book.sessions || [])
    .map((s, index) => ({ s, index }))
    .sort((a, b) => new Date(b.s.date) - new Date(a.s.date));
  const minutes = sessions.reduce((sum, { s }) => sum + (s.minutes || 0), 0);
  const time = minutes >= 60 ? `${Math.round(minutes / 6) / 10} hours` : `${minutes} minutes`;

  return (
    <div className="space-y-12 max-w-3xl">
      <Section title={book.status === 'read' ? 'The whole book' : 'Where you are'}>
        <BookMap book={book} />
        {book.status !== 'read' && <OtherWays book={book} onUpdate={onUpdate} />}
      </Section>

      <ReadingDates book={book} onUpdate={onUpdate} />

      <Section
        title="Sittings"
        lead={sessions.length ? `${sessions.length} so far${minutes ? `, ${time} in all` : ''}.` : 'Each time you log a page or use the timer, it’s kept here.'}
      >
        {sessions.length > 0 && (
          <ul>
            {sessions.slice(0, all ? undefined : FEW).map(({ s, index }) => (
              <li key={`${s.date}-${index}`} className="flex items-center gap-3 border-b border-stone-300/70 tabular-nums">
                <span className="w-16 shrink-0 text-stone-600">{fmtShortDate(s.date)}</span>
                <span className="flex-1 min-w-0 text-ink">
                  {s.format === 'audio' && <Headphones size={14} className="inline -mt-0.5 mr-1.5 text-stone-500" aria-label="Audiobook" />}
                  {s.pagesRead > 0 ? `${s.pagesRead} page${s.pagesRead === 1 ? '' : 's'}${s.endPage > 0 ? `, to ${s.endPage}` : ''}` : s.endPage > 0 ? `Stayed on page ${s.endPage}` : 'A sitting'}
                  {s.minutes ? <span className="text-stone-600">, {s.minutes} min</span> : null}
                </span>
                <button
                  onClick={() => remove('Sitting removed.', { sessions: book.sessions.filter((x) => x !== s) }, (b) => ({ sessions: insertAt(b.sessions, index, s) }))}
                  aria-label={`Remove the sitting on ${fmtShortDate(s.date)}`}
                  className="shrink-0 w-11 h-11 -mr-2.5 grid place-items-center text-stone-500 hover:text-status-dnf"
                >
                  <Trash2 size={15} />
                </button>
              </li>
            ))}
          </ul>
        )}
        {sessions.length > FEW && (
          <Button variant="ghost" size="sm" className="mt-3 -ml-3" onClick={() => setAll(!all)}>
            {all ? 'Show fewer' : `Show all ${sessions.length}`}
          </Button>
        )}
      </Section>
    </div>
  );
}

/** Logging by pages, percent or audiobook time, with minutes. */
function OtherWays({ book, onUpdate }) {
  const toast = useToast();
  const total = book.totalPages || 1;
  const [open, setOpen] = useState(Boolean(book.isAudio));
  const [mode, setMode] = useState(book.isAudio ? 'audio' : 'pages');
  const [value, setValue] = useState('');
  const [minutes, setMinutes] = useState('');
  const [length, setLength] = useState(book.audioDurationSec ? secondsToHms(book.audioDurationSec) : '');
  const [count, setCount] = useState(true);

  const n = parseFloat(value);
  const page = {
    page: n,
    pages: (book.currentPage || 0) + n,
    percent: (n / 100) * total,
    audio: value.trim() && hmsToSeconds(length) ? (hmsToSeconds(value) / hmsToSeconds(length)) * total : NaN,
  }[mode];
  const ready = Number.isFinite(page) && page >= 0;

  const save = async (e) => {
    e.preventDefault();
    if (!ready) return;
    const { updates, filled } = logPage(book, page, { minutes: Math.max(0, parseInt(minutes, 10) || 0), format: mode, count });
    if (mode === 'audio') Object.assign(updates, { isAudio: true, audioDurationSec: hmsToSeconds(length) });
    if ((await onUpdate(updates)) === false) return;
    toast.success(filled.length ? filledMessage(filled) : `Saved. You’re on page ${updates.currentPage}.`);
    setValue('');
    setMinutes('');
  };

  return (
    <div className="mt-5">
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="inline-flex items-center gap-1.5 py-2 font-semibold text-brand-700">
        Log it another way <ChevronDown size={16} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <form onSubmit={save} className="mt-2 max-w-lg space-y-4">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Log by">
            {MODES.map(([id, label]) => (
              <Chip key={id} type="button" active={mode === id} aria-pressed={mode === id} onClick={() => { setMode(id); setValue(''); }}>{label}</Chip>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            {mode === 'audio' && (
              <label className="text-sm text-stone-600">
                Full length
                <input value={length} onChange={(e) => setLength(e.target.value)} placeholder="10:30:00" className={`${input} mt-1`} />
              </label>
            )}
            <label className="text-sm text-stone-600">
              {{ page: 'Page you’re on', pages: 'Pages you read', percent: 'Percent done', audio: 'You’re at' }[mode]}
              {mode === 'audio' ? (
                <input value={value} onChange={(e) => setValue(e.target.value)} placeholder="3:15:00" className={`${input} mt-1`} />
              ) : (
                <input type="number" inputMode="decimal" min="0" step="any" value={value} onChange={(e) => setValue(e.target.value)} className={`${input} mt-1`} />
              )}
            </label>
            <label className="text-sm text-stone-600">
              Minutes (optional)
              <input type="number" inputMode="numeric" min="0" value={minutes} onChange={(e) => setMinutes(e.target.value)} className={`${input} mt-1`} />
            </label>
          </div>
          <label className="flex items-start gap-2.5 text-stone-700">
            <input type="checkbox" checked={!count} onChange={(e) => setCount(!e.target.checked)} className="mt-1 w-4 h-4 accent-brand-500" />
            I read this before today, so just move my bookmark
          </label>
          <Button type="submit" disabled={!ready}>Save</Button>
        </form>
      )}
    </div>
  );
}
