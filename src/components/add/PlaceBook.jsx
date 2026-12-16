import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Loader2 } from 'lucide-react';
import Button from '../ui/Button';
import BookCover from '../ui/BookCover';
import StarRating from '../ui/StarRating';
import { findEditions } from '../../lib/bookSearch';
import { GENRE_OPTIONS } from '../../lib/genres';
import { fileToDataUrl } from '../../lib/image';
import { newBook, placeProblem, GUESSED_PAGES } from '../../lib/newBook';
import { todayKey } from '../../lib/readingDates';
import { isSameTitle } from '../../lib/recommendations';
import { SPINE_COLORS, randomSpine } from '../../lib/status';

const SHELVES = [
  ['want_to_read', 'Want to read'],
  ['reading', 'Reading now'],
  ['read', 'Finished'],
  ['dnf', 'Set aside'],
];

const box = 'bg-surface border border-stone-300 rounded-xl px-3 py-2.5 text-base text-ink placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-brand-400';
const colorName = (c) => c.replace(/^bg-|-\d+$/g, '');

/** The chosen book standing on a ledge, and where it goes on the reader's shelf. */
export default function PlaceBook({ start, books, onBack, onPlace, onOpenBook }) {
  const [today] = useState(() => todayKey());
  const [form, setForm] = useState(() => ({
    title: start.title || '',
    author: start.author || '',
    genre: start.genre || (start.byHand ? 'Fiction' : 'Other'), // the catalog doesn't always know
    pages: start.totalPages ? String(start.totalPages) : '',
    coverUrl: start.coverUrl || '',
    coverColor: start.coverColor || randomSpine(),
    status: 'want_to_read',
    page: '',
    startedAt: today,
    finishedAt: '',
    rating: 0,
  }));
  const [editing, setEditing] = useState(Boolean(start.byHand));
  const [choosingCover, setChoosingCover] = useState(false);
  const [problem, setProblem] = useState('');
  const [saving, setSaving] = useState(false);
  const heading = useRef(null);
  useEffect(() => { if (!start.byHand) heading.current?.focus(); }, [start.byHand]);

  const set = (patch) => { setProblem(''); setForm((f) => ({ ...f, ...patch })); };
  const field = (key) => ({ value: form[key], onChange: (e) => set({ [key]: e.target.value }) });
  const mine = form.title.trim() && form.author.trim() ? books.find((b) => isSameTitle(b, form)) : null;
  const { status } = form;

  const submit = async (e) => {
    e.preventDefault();
    const wrong = placeProblem(form, today);
    setProblem(wrong);
    if (wrong || mine) return;
    setSaving(true);
    try {
      await onPlace(newBook(form));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="h-full flex flex-col">
      <div className="flex-1 overflow-y-auto overscroll-contain px-5 sm:px-8 pt-3 sm:pt-5 pb-8">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-2 h-11 pr-3 font-semibold text-stone-600 hover:text-ink">
          <ArrowLeft size={17} /> Back
        </button>

        <div className="flex items-end gap-5 mt-2">
          <div className="bn-book relative shrink-0 w-28 h-[168px] sm:w-36 sm:h-[216px]">
            <BookCover book={form} rounded="rounded-[3px]" className="w-full h-full" titleClass="text-base p-2" priority="high" />
          </div>
          <div className="min-w-0 pb-4">
            <h2 ref={heading} tabIndex={-1} className={`font-display font-semibold leading-[1.1] tracking-tight text-balance break-words outline-none ${form.title.length > 45 ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-4xl'}`}>
              {form.title.trim() || 'A new book'}
            </h2>
            {form.author && <p className="mt-1.5 text-stone-600 sm:text-lg">{form.author}</p>}
          </div>
        </div>
        <div className="bn-ledge -mx-5 sm:mx-0" aria-hidden="true" />
        <div className="flex flex-wrap gap-x-5 mt-2 text-sm">
          <Reveal open={choosingCover} onClick={() => setChoosingCover((o) => !o)}>Change the cover</Reveal>
          {!start.byHand && <Reveal open={editing} onClick={() => setEditing((o) => !o)}>Fix the details</Reveal>}
        </div>

        {choosingCover && (
          <CoverChoice
            work={start.work}
            value={form.coverUrl}
            onPick={(coverUrl, pages) => set({ coverUrl, ...(pages ? { pages: String(pages) } : {}) })}
          />
        )}

        {editing && (
          <div className="grid sm:grid-cols-2 gap-4 mt-4">
            <Field label="Title"><input autoFocus={start.byHand} autoComplete="off" className={`${box} w-full`} {...field('title')} /></Field>
            <Field label="Author"><input autoComplete="off" className={`${box} w-full`} {...field('author')} /></Field>
            <Field label="Genre">
              <select className={`${box} w-full`} {...field('genre')}>{GENRE_OPTIONS.map((g) => <option key={g}>{g}</option>)}</select>
            </Field>
            <fieldset>
              <legend className="text-sm font-semibold text-ink mb-1.5">Spine color</legend>
              <div className="flex flex-wrap gap-1">
                {SPINE_COLORS.map((c) => (
                  <label key={c} className="p-1.5 cursor-pointer">
                    <input type="radio" name="spine" className="peer sr-only" checked={form.coverColor === c} onChange={() => set({ coverColor: c })} aria-label={colorName(c)} />
                    <span className={`block w-5 h-9 rounded-[3px] ${c} peer-checked:ring-2 ring-offset-2 ring-offset-paper ring-ink peer-focus-visible:outline-2 outline-brand-500 outline-offset-4`} />
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
        )}

        <fieldset className="mt-7">
          <legend className="font-display font-semibold text-xl mb-3">Where does it go?</legend>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {SHELVES.map(([id, label]) => (
              <label key={id} className="cursor-pointer">
                <input type="radio" name="shelf" className="peer sr-only" checked={status === id} onChange={() => set({ status: id })} />
                <span className="flex items-center justify-center min-h-12 px-3 rounded-xl border border-stone-300 bg-surface font-semibold text-stone-700 peer-checked:bg-brand-500 peer-checked:border-brand-500 peer-checked:text-white peer-focus-visible:outline-2 outline-brand-500 outline-offset-2">
                  {label}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex flex-wrap gap-x-5 gap-y-5 mt-6">
          {(status === 'reading' || status === 'dnf') && (
            <Field label={status === 'reading' ? 'You’re on page' : 'You stopped on page'}>
              <input type="number" inputMode="numeric" min="0" placeholder="0" className={`${box} w-28 tabular-nums`} {...field('page')} />
            </Field>
          )}
          {status === 'reading' && (
            <Field label="Started on"><input type="date" max={today} className={box} {...field('startedAt')} /></Field>
          )}
          {status === 'read' && (
            <Field label="Finished on" hint="Leave it empty if you don’t remember.">
              <span className="flex items-center gap-2">
                <input type="date" max={today} className={box} {...field('finishedAt')} />
                {form.finishedAt !== today && <Button type="button" variant="ghost" className="py-2.5" onClick={() => set({ finishedAt: today })}>Today</Button>}
              </span>
            </Field>
          )}
          {(status === 'read' || status === 'dnf') && (
            <div>
              <p className="text-sm font-semibold text-ink mb-2.5">Your rating{form.rating ? `: ${form.rating}` : ''}</p>
              <StarRating value={form.rating} size={30} onChange={(rating) => set({ rating })} />
            </div>
          )}
          <Field label="Pages in the book" hint={form.pages ? '' : `Not sure? Leave it empty and we’ll use ${GUESSED_PAGES} until you change it.`}>
            <input type="number" inputMode="numeric" min="1" className={`${box} w-28 tabular-nums`} {...field('pages')} />
          </Field>
        </div>
      </div>

      <div className="border-t border-stone-300/70 px-5 sm:px-8 pt-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
        <div role="status">
          {mine && <p className="mb-2 text-ink">This one is already on your shelf.</p>}
          {problem && <p className="mb-2 text-status-dnf">{problem}</p>}
        </div>
        {mine ? (
          <Button type="button" size="lg" className="w-full sm:w-auto" onClick={() => onOpenBook(mine)}>Open its page</Button>
        ) : (
          <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={saving}>
            {saving && <Loader2 size={18} className="animate-spin" />} Put it on my shelf
          </Button>
        )}
      </div>
    </form>
  );
}

function Reveal({ open, ...props }) {
  return <button type="button" aria-expanded={open} className="py-2.5 font-semibold text-brand-700 hover:underline underline-offset-4" {...props} />;
}

function Field({ label, hint, children }) {
  return (
    <label className="block min-w-0">
      <span className="block text-sm font-semibold text-ink mb-1.5">{label}</span>
      {children}
      {hint && <span className="block mt-1.5 text-sm text-stone-600 max-w-60">{hint}</span>}
    </label>
  );
}

/** The covers this book has been printed with, or the reader's own photo of it. */
function CoverChoice({ work, value, onPick }) {
  const [editions, setEditions] = useState(work ? null : []);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!work) return undefined;
    let alive = true;
    findEditions(work).then(
      (list) => alive && setEditions(list),
      () => { if (alive) { setEditions([]); setError('The other covers can’t be reached right now.'); } }
    );
    return () => { alive = false; };
  }, [work]);

  const usePhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setError('');
      onPick(await fileToDataUrl(file, 600));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="mt-2">
      {editions === null && <p role="status" className="flex items-center gap-2 text-stone-600 py-3"><Loader2 size={16} className="animate-spin" /> Finding its other covers</p>}
      {editions?.length > 0 && (
        <>
          <p className="text-stone-600 mb-3">Pick the one you have. Its page count comes with it.</p>
          <div className="-mx-5 sm:mx-0 px-5 sm:px-1 py-2 flex items-start gap-4 overflow-x-auto">
            {editions.map((ed) => (
              <button key={ed.id} type="button" onClick={() => onPick(ed.coverUrl, ed.totalPages)} aria-pressed={value === ed.coverUrl} className="shrink-0 w-20 text-left">
                <span className={`bn-book relative block w-20 h-[7.5rem] ${value === ed.coverUrl ? 'outline-2 outline-offset-3 outline-brand-500' : ''}`}>
                  <BookCover book={{ ...ed, title: ed.label || 'Edition' }} rounded="rounded-[3px]" className="w-full h-full" />
                </span>
                <span className="mt-2 text-xs leading-snug text-stone-600 line-clamp-2">{ed.label}</span>
                {ed.totalPages > 0 && <span className="block text-xs text-stone-600 tabular-nums">{ed.totalPages} pages</span>}
              </button>
            ))}
          </div>
        </>
      )}
      {error && <p role="alert" className="text-status-dnf py-2">{error}</p>}
      <label className="inline-flex items-center min-h-11 mt-2 px-4 rounded-full border border-brand-200 bg-brand-50 text-brand-700 text-sm font-semibold cursor-pointer hover:bg-brand-100 focus-within:outline-2 outline-brand-500 outline-offset-2">
        Use my own photo
        <input type="file" accept="image/*" className="sr-only" onChange={usePhoto} />
      </label>
    </div>
  );
}
