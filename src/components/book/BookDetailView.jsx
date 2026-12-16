import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Feather, MessageCircle, MoreHorizontal, RefreshCw, Share2, Timer, Trash2 } from 'lucide-react';
import BookCover from '../ui/BookCover';
import Button from '../ui/Button';
import ConfirmDialog from '../ui/ConfirmDialog';
import StarRating from '../ui/StarRating';
import Tabs from '../ui/Tabs';
import { useToast } from '../ui/ToastProvider';
import AboutBook from './AboutBook';
import Explore from './Explore';
import NotesJournal from './NotesJournal';
import QuickLog from './QuickLog';
import ReadingLog from './ReadingLog';
import ReadingTimer from './ReadingTimer';
import ShareCard from './ShareCard';
import { useCover } from '../../hooks/useCover';
import { refreshCover } from '../../lib/covers';
import { logPage } from '../../lib/progress';
import { datesForStatus, filledMessage, formatReadingDate, readingDays } from '../../lib/readingDates';
import { isDue } from '../../lib/reflections';
import { STATUS_OPTIONS } from '../../lib/status';
import { loadTimer } from '../../lib/timer';

const TABS = [['reading', 'Reading'], ['notes', 'Notes'], ['explore', 'Explore'], ['about', 'About']];
// Open on what's most useful for where the reader is with this book.
const FIRST_TAB = { want_to_read: 'about', reading: 'reading', read: 'notes', dnf: 'notes' };

/**
 * One book: it stands on a ledge beside its title and the one thing to do next
 * (start it, log a page, or rate it), with everything else in four tabs.
 */
export default function BookDetailView({ book, books = [], onUpdate, onPersistCover, onBack, onDelete, onReflect, onOpenBook, onAsk }) {
  const toast = useToast();
  const coverUrl = useCover(book, onPersistCover);
  const [tab, setTab] = useState(FIRST_TAB[book.status] || 'reading');
  // Tabs stay as they were left, so a half-written note survives a look elsewhere.
  const [visited, setVisited] = useState([tab]);
  const [confirming, setConfirming] = useState(false);
  const [sharing, setSharing] = useState(false);

  const open = (id) => {
    setTab(id);
    setVisited((v) => (v.includes(id) ? v : [...v, id]));
  };

  // Moving to Reading or Finished fills in an empty start or finish date with
  // today, never overwriting one the reader set, and says so.
  const setStatus = async (status) => {
    const { updates, filled } = datesForStatus(book, status);
    const changes = { status, ...updates };
    if (status === 'read') changes.currentPage = book.totalPages;
    if ((await onUpdate(changes)) !== false && filled.length) toast.success(filledMessage(filled));
  };

  const panels = {
    reading: <ReadingLog book={book} onUpdate={onUpdate} />,
    notes: <NotesJournal book={book} onUpdate={onUpdate} onReflect={onReflect} />,
    explore: <Explore book={book} onUpdate={onUpdate} />,
    about: <AboutBook book={book} books={books} onUpdate={onUpdate} onOpenBook={onOpenBook} onPersistCover={onPersistCover} />,
  };

  return (
    <div className="animate-in fade-in duration-300 mb-10">
      <div className="flex justify-between items-center -mt-1 mb-4">
        <button onClick={onBack} className="inline-flex items-center gap-2 py-2 font-semibold text-stone-600 hover:text-ink">
          <ArrowLeft size={17} /> Back
        </button>
        <Menu book={book} onUpdate={onUpdate} onDelete={() => setConfirming(true)} />
      </div>

      <header className="bn-stand">
        <div className="bn-book [grid-area:cover] self-end relative w-28 h-[168px] sm:w-36 sm:h-[216px] md:w-52 md:h-[312px]">
          <BookCover book={{ ...book, coverUrl }} rounded="rounded-[3px]" className="w-full h-full" titleClass="text-base p-2" priority="high" />
        </div>
        <div className="[grid-area:title] self-end min-w-0 pb-4 md:pb-0 md:pt-2">
          <h1 className={`font-display font-semibold leading-[1.1] tracking-tight text-ink text-balance break-words ${book.title.length > 45 ? 'text-xl sm:text-3xl' : 'text-[1.7rem] sm:text-4xl'}`}>{book.title}</h1>
          <p className="mt-1.5 text-stone-600 sm:text-lg">{book.author}</p>
          <label className="sr-only" htmlFor="book-status">Reading status</label>
          <select
            id="book-status"
            value={book.status}
            onChange={(e) => setStatus(e.target.value)}
            className="mt-3 max-w-full bg-surface border border-stone-300 rounded-full pl-3.5 pr-2 py-2 text-sm font-semibold text-ink"
          >
            {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        <div className="bn-ledge [grid-area:ledge] -mx-4 sm:mx-0" aria-hidden="true" />
        <div className="[grid-area:now] min-w-0 pt-5 md:pt-0 md:pb-6 md:self-end">
          <Now book={book} onUpdate={onUpdate} setStatus={setStatus} onAsk={() => onAsk(book)} onShare={() => setSharing(true)} onReflect={onReflect} />
        </div>
      </header>

      <Tabs label="About this book" tabs={TABS} value={tab} onChange={open} className="mt-8 mb-8" />
      {TABS.filter(([id]) => visited.includes(id)).map(([id, label]) => (
        <div key={id} role="tabpanel" aria-label={label} hidden={tab !== id}>{panels[id]}</div>
      ))}

      <ConfirmDialog
        open={confirming}
        danger
        title="Delete this book?"
        message={`“${book.title}” and everything you’ve written about it will be permanently removed from this device.`}
        confirmLabel="Delete"
        onCancel={() => setConfirming(false)}
        onConfirm={() => { setConfirming(false); onDelete(book._id); }}
      />
      {sharing && <ShareCard kind="book" book={{ ...book, coverUrl }} onClose={() => setSharing(false)} />}
    </div>
  );
}

/** What to do next with this book. */
function Now({ book, onUpdate, setStatus, onAsk, onShare, onReflect }) {
  const talk = <Button type="button" variant="soft" onClick={onAsk} className="py-2.5"><MessageCircle size={16} /> Talk about it</Button>;

  if (book.status === 'reading') return <Reading book={book} onUpdate={onUpdate} talk={talk} />;
  if (book.status === 'want_to_read') {
    return (
      <>
        <p className="text-stone-600">{book.totalPages} pages, waiting for you.</p>
        <div className="flex flex-wrap gap-2 mt-3">
          <Button onClick={() => setStatus('reading')} className="py-2.5">Start reading</Button>
          {talk}
        </div>
      </>
    );
  }

  const days = readingDays(book.startedAt, book.finishedAt);
  return (
    <>
      <p className="text-stone-600">
        {book.status === 'dnf'
          ? `You set it aside on page ${book.currentPage || 0} of ${book.totalPages}.`
          : book.finishedAt
            ? `Finished ${formatReadingDate(book.finishedAt)}${days ? `, in ${days} day${days === 1 ? '' : 's'}` : ''}.`
            : `All ${book.totalPages} pages, finished.`}
      </p>
      <Rating key={book.rating ?? 'none'} book={book} onUpdate={onUpdate} />
      <div className="flex flex-wrap gap-2 mt-4">
        {book.status === 'dnf' && <Button onClick={() => setStatus('reading')} className="py-2.5">Pick it up again</Button>}
        {isDue(book) && <Button onClick={onReflect} className="py-2.5"><Feather size={16} /> Reflect</Button>}
        {talk}
        {book.status === 'read' && <Button variant="soft" onClick={onShare} className="py-2.5"><Share2 size={16} /> Share</Button>}
      </div>
    </>
  );
}

/** Stars for a quick rating, and a number for an exact one. */
function Rating({ book, onUpdate }) {
  const [value, setValue] = useState(book.rating ? String(book.rating) : '');
  const save = () => {
    const n = value.trim() === '' ? null : Math.round(Number(value) * 100) / 100;
    if (n !== null && !(n >= 0 && n <= 5)) { setValue(book.rating ? String(book.rating) : ''); return; }
    if (n !== (book.rating ?? null)) onUpdate({ rating: n });
  };
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-2">
      <StarRating value={book.rating || 0} size={32} onChange={(n) => onUpdate({ rating: n })} />
      <input
        type="number"
        inputMode="decimal"
        step="0.01"
        min="0"
        max="5"
        aria-label="Rating out of 5"
        placeholder="0 to 5"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
        className="w-20 bg-surface border border-stone-300 rounded-xl px-2 py-2 text-center text-ink tabular-nums placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-brand-400"
      />
    </div>
  );
}

/** Logging a page or timing a sitting. The timer sits outside the form so its buttons can't submit it. */
function Reading({ book, onUpdate, talk }) {
  const toast = useToast();
  const [timing, setTiming] = useState(false);
  const timer = loadTimer(book._id);
  const log = async (minutes, page) => {
    const { updates, filled } = logPage(book, page ?? book.currentPage ?? 0, { minutes });
    const ok = await onUpdate(updates);
    if (ok !== false) toast.success(filled.length ? filledMessage(filled) : `Saved ${minutes} minute${minutes === 1 ? '' : 's'} of reading.`);
    return ok;
  };
  return (
    <>
      <QuickLog book={book} onUpdate={onUpdate} bar={false}>
        <Button type="button" variant="soft" onClick={() => setTiming(true)} className="py-2.5">
          <Timer size={16} /> {timer.startedAt ? 'Timer’s running' : timer.banked ? 'Back to timer' : 'Timer'}
        </Button>
        {talk}
      </QuickLog>
      {timing && <ReadingTimer book={book} onClose={() => setTiming(false)} onLog={log} />}
    </>
  );
}

function Menu({ book, onUpdate, onDelete }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc); };
  }, [open]);

  const newCover = async () => {
    setOpen(false);
    setBusy(true);
    try {
      const { coverUrl } = await refreshCover(book.title, book.author);
      if (!coverUrl) toast.error('No cover found for this title.');
      else if ((await onUpdate({ coverUrl })) !== false) toast.success('Cover updated.');
    } catch {
      toast.error('Couldn’t look for a cover just now.');
    } finally {
      setBusy(false);
    }
  };
  const item = 'w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold hover:bg-stone-100';
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(!open)} aria-label="More options" aria-expanded={open} className="p-2.5 -mr-2.5 rounded-full text-stone-600 hover:text-ink">
        <MoreHorizontal size={20} />
      </button>
      {open && (
        <div className="absolute right-0 mt-1 w-52 bg-surface border border-stone-200 rounded-2xl shadow-xl p-1.5 z-50">
          <button onClick={newCover} disabled={busy} className={`${item} text-stone-700`}><RefreshCw size={16} /> Find a new cover</button>
          <button onClick={() => { setOpen(false); onDelete(); }} className={`${item} text-status-dnf`}><Trash2 size={16} /> Delete book</button>
        </div>
      )}
    </div>
  );
}
