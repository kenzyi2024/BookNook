import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import Sheet from '../ui/Sheet';
import Button from '../ui/Button';
import PictureMaker from '../ui/PictureMaker';
import BookButton from '../ui/BookButton';
import BookCover from '../ui/BookCover';
import StarRating from '../ui/StarRating';
import NookScene from '../home/NookScene';
import { asTallAs, yearInBooks, yearQuestion, yearsToTell } from '../../lib/yearInBooks';
import { finishedOn, todayKey } from '../../lib/readingDates';
import { highlight } from '../../lib/highlights';
import { useCover } from '../../hooks/useCover';
import { loadCover, loadImage } from '../../lib/coverImage';
import { loadFonts, MOST_COVERS } from '../../lib/shareCard';
import logoUrl from '../../assets/logo.svg';

const num = (n) => n.toLocaleString();
const count = (n, one) => `${num(n)} ${one}${n === 1 ? '' : 's'}`;
const monthOf = (book) => finishedOn(book).toLocaleDateString(undefined, { month: 'long' });

/**
 * The reader's year as a short story, a page at a time and at their own pace:
 * buttons, arrow keys or a swipe. Pages with nothing to say are left out.
 */
export default function YearInBooks({ books, year: startYear, onOpen, onAsk, onClose }) {
  const [now] = useState(() => new Date());
  const years = useMemo(() => yearsToTell(books, now), [books, now]);
  const [year, setYear] = useState(years.includes(startYear) ? startYear : years[0]);
  const [at, setAt] = useState(0);
  const y = useMemo(() => yearInBooks(books, year, now), [books, year, now]);

  const pages = [
    ['cover', <Cover key="cover" y={y} years={years} onYear={setYear} />],
    ['pile', <Pile key="pile" y={y} />],
    y.finished.length > 2 && ['months', <Months key="months" y={y} />],
    y.favorites.length > 0 && ['favorites', <Favorites key="favorites" y={y} onOpen={onOpen} />],
    (y.genre || y.mood || y.author) && ['taste', <Taste key="taste" y={y} onOpen={onOpen} />],
    y.line && ['line', <Line key="line" y={y} />],
    y.days.size > 0 && ['days', <Days key="days" y={y} now={now} />],
    ['picture', <Picture key="picture" y={y} onAsk={onAsk} />],
  ].filter(Boolean);
  const last = pages.length - 1;
  const [id, page] = pages[Math.min(at, last)];
  const go = (step) => setAt((i) => Math.max(0, Math.min(last, i + step)));

  // Arrow keys, unless they're being used by a control.
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest('input, select, textarea, [role=slider]')) return;
      if (e.key === 'ArrowRight') setAt((i) => Math.min(last, i + 1));
      if (e.key === 'ArrowLeft') setAt((i) => Math.max(0, i - 1));
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [last]);

  const touch = useRef(null);
  const swipe = {
    onTouchStart: (e) => { touch.current = e.touches.length === 1 && !e.target.closest('.overflow-x-auto') ? [e.touches[0].clientX, e.touches[0].clientY] : null; },
    onTouchEnd: (e) => {
      if (!touch.current) return;
      const dx = e.changedTouches[0].clientX - touch.current[0];
      const dy = e.changedTouches[0].clientY - touch.current[1];
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 2) go(dx < 0 ? 1 : -1);
    },
  };

  return (
    <Sheet
      label={`Your ${year} in books`}
      onClose={onClose}
      page={id}
      className="sm:max-w-4xl"
      footer={
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="lg" disabled={at === 0} onClick={() => go(-1)} className="px-3"><ArrowLeft size={18} /> Back</Button>
          <div className="flex-1 flex items-center gap-1" role="img" aria-label={`Page ${at + 1} of ${pages.length}`}>
            {pages.map(([p], i) => <span key={p} className={`h-1 flex-1 rounded-full ${i <= at ? 'bg-brand-500' : 'bg-stone-300'}`} />)}
          </div>
          {at < last
            ? <Button size="lg" onClick={() => go(1)}>Next <ArrowRight size={18} /></Button>
            : <Button size="lg" variant="soft" onClick={onClose}>Done</Button>}
        </div>
      }
    >
      <div className="min-h-full flex flex-col animate-in fade-in" aria-live="polite" {...swipe}>{page}</div>
    </Sheet>
  );
}

function Title({ children, text }) {
  return (
    <div className="pr-12 mb-7">
      <h2 className="font-display font-semibold text-3xl sm:text-4xl leading-[1.12] tracking-tight text-ink text-balance">{children}</h2>
      {text && <p className="mt-3 text-lg text-stone-700 max-w-prose text-pretty">{text}</p>}
    </div>
  );
}

function Cover({ y, years, onYear }) {
  const [first, latest] = [y.finished[0], y.finished.at(-1)];
  return (
    <>
      <Title
        text={y.finished.length === 1
          ? `One book, finished in ${monthOf(first)}.`
          : `${count(y.finished.length, 'book')}, from “${first.title}” in ${monthOf(first)} to “${latest.title}” in ${monthOf(latest)}.`}
      >
        Your {y.year} in books
      </Title>
      <div className="my-auto"><NookScene finished={y.finished} time="evening" /></div>
      {years.length > 1 && (
        <label className="mt-5 flex items-center gap-2 text-stone-700">
          Tell me about
          <select value={y.year} onChange={(e) => onYear(Number(e.target.value))} className="bg-transparent border-b-[1.5px] border-ink rounded-none pl-1 pr-2 py-2 font-semibold text-ink">
            {years.map((v) => <option key={v}>{v}</option>)}
          </select>
        </label>
      )}
    </>
  );
}

// The darker spine shades, so the titles on them can be read.
const SPINES = ['var(--spine-3)', 'var(--spine-4)', 'var(--spine-5)'];

/** Every book of the year in one pile, the first one read at the bottom. */
function Pile({ y }) {
  const height = asTallAs(y.cm);
  const longest = y.finished.reduce((a, b) => (b.totalPages > a.totalPages ? b : a));
  return (
    <div className="flex-1 grid gap-x-12 gap-y-2 sm:grid-cols-2">
      <div>
        <Title text={y.finished.length === 1 ? `That’s a book about ${y.cm} cm thick.` : `Stacked up, they’re about ${y.cm} cm${height ? `, ${height}` : ''}.`}>
          {count(y.finished.length, 'book')}, {count(y.pages, 'page')}
        </Title>
        {y.finished.length > 1 && <p className="-mt-3 mb-7 text-stone-700 max-w-prose">The thickest one is “{longest.title}”, with {num(longest.totalPages)} pages.</p>}
      </div>
      <div className="self-end">
        <ol className="flex flex-col-reverse items-center">
          {y.finished.map((b, i) => {
            const seed = [...b.title].reduce((h, ch) => (h * 31 + ch.codePointAt(0)) >>> 0, 7);
            return (
              <li
                key={b._id}
                className="bn-shelve flex items-center px-4 rounded-[2px] text-white shadow-sm border-b border-black/25"
                style={{
                  width: `${72 + (seed % 22)}%`,
                  height: Math.max(22, Math.min(42, b.totalPages / 16)),
                  marginLeft: `${((seed >> 5) % 9) - 4}%`,
                  backgroundColor: SPINES[seed % 3],
                  animationDelay: `${Math.min(i * 45, 1200)}ms`,
                }}
              >
                <span className="truncate font-display font-semibold text-sm leading-none pb-px">{b.title}</span>
              </li>
            );
          })}
        </ol>
        <div className="bn-ledge" aria-hidden="true" />
      </div>
    </div>
  );
}

/** A cover for every book, stacked over the month it was finished in. */
function Months({ y }) {
  const most = Math.max(...y.months.map((m) => m.books.length));
  return (
    <>
      <Title
        text={y.busiest
          ? `${y.busiest.full.split(' ')[0]} was the big one, with ${count(y.busiest.books.length, 'book')} finished.`
          : 'Each cover stands over the month you finished it.'}
      >
        How the year went
      </Title>
      <div className="my-auto">
      <ol className="grid grid-cols-12 items-end gap-x-1 sm:gap-x-3 sm:px-3">
        {y.months.map((m) => (
          <li key={m.key} className="min-w-0 flex flex-col-reverse gap-1">
            <span className="sr-only">{m.full}: {m.books.length ? m.books.map((b) => b.title).join(', ') : 'nothing finished'}</span>
            {m.books.map((b) => <MiniCover key={b._id} book={b} most={most} />)}
          </li>
        ))}
      </ol>
      <div className="bn-ledge" aria-hidden="true" />
      <div className="grid grid-cols-12 gap-x-1 sm:gap-x-3 sm:px-3 mt-2 text-center text-sm text-stone-600" aria-hidden="true">
        {y.months.map((m) => <span key={m.key} className={m === y.busiest ? 'font-semibold text-ink' : ''}>{m.label}</span>)}
      </div>
      </div>
    </>
  );
}

function MiniCover({ book, most }) {
  const coverUrl = useCover(book);
  return (
    <span aria-hidden="true" className="block">
      <BookCover book={{ ...book, coverUrl }} rounded="rounded-[2px]" className="w-full aspect-[2/3] shadow-sm" style={{ maxHeight: `${20 / most}rem` }} showTitle={false} priority="high" />
    </span>
  );
}

function Favorites({ y, onOpen }) {
  const n = y.favorites.length;
  const lowest = y.favorites.at(-1).rating;
  const text = y.tied > n
    ? `The latest ${n} of ${y.tied} books you gave ${lowest} stars${lowest < 5 ? ' or more' : ''}.`
    : n === 1 ? 'You gave this one your highest rating.' : 'These got your highest ratings.';
  return (
    <>
      <Title text={text}>{n === 1 ? 'The one you loved most' : 'The ones you loved most'}</Title>
      <ul className="my-auto bn-labeled-shelf justify-center gap-x-5 sm:gap-x-10 px-3 sm:px-8" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 11.5rem))` }}>
        <li className="bn-ledge -mx-3 sm:-mx-8" role="presentation" aria-hidden="true" />
        {y.favorites.map((b, i) => (
          <li key={b._id} className="bn-on-shelf min-w-0" style={{ gridColumn: i + 1 }}>
            <BookButton book={b} onOpen={onOpen} className="w-full aspect-[2/3] self-end" titleClass="text-sm" priority="high" />
            <span />
            <span className="block pt-3">
              <span className="block font-display font-semibold leading-snug text-ink">{b.title}</span>
              <span className="block mt-1.5"><StarRating value={b.rating} size={15} /></span>
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

function Taste({ y, onOpen }) {
  const total = y.finished.length;
  return (
    <>
      <Title>What you reached for</Title>
      <div className="my-auto space-y-9">
        {y.genre && (
          <div>
            <p className="text-lg text-ink max-w-prose">Mostly <b className="font-display font-semibold text-2xl text-brand-700">{y.genre.label}</b>, {y.genre.books.length} of your {total}.</p>
            <Strip books={y.genre.books} onOpen={onOpen} />
          </div>
        )}
        {y.author && (
          <div>
            <p className="text-lg text-ink max-w-prose">You came back to <b className="font-display font-semibold text-2xl text-brand-700">{y.author.label}</b> for {y.author.books.length} of them.</p>
            <Strip books={y.author.books} onOpen={onOpen} />
          </div>
        )}
        {y.mood && <p className="text-lg text-ink max-w-prose">And the word you used most for how they felt was <b className="font-display font-semibold text-2xl text-brand-700">{y.mood.label.toLowerCase()}</b>.</p>}
      </div>
    </>
  );
}

function Strip({ books, onOpen }) {
  return (
    <div className="mt-3">
      <div className="flex items-end gap-3 px-3 pt-2 overflow-x-auto no-scrollbar">
        {books.map((b) => <BookButton key={b._id} book={b} onOpen={onOpen} className="w-[4.5rem] h-[6.75rem]" titleClass="text-[10px]" />)}
      </div>
      <div className="bn-ledge" aria-hidden="true" />
    </div>
  );
}

function Line({ y }) {
  const { line } = y;
  return (
    <>
      <Title>A line you kept</Title>
      <figure className="my-auto">
        <blockquote className={`bn-page !pt-8 !pb-10 sm:!pl-20 font-display text-ink ${line.text.length > 160 ? 'text-xl' : 'text-2xl sm:text-3xl'}`} style={{ '--line': '3rem' }}>
          <span className="box-decoration-clone px-1.5 py-1 rounded-[2px] text-[#33281f]" style={{ backgroundColor: highlight(line.color).bg }}>{line.text}</span>
        </blockquote>
        <figcaption className="mt-5 text-lg text-stone-700">
          From <b className="font-semibold text-ink">{line.book.title}</b> by {line.book.author}.
          {line.note && <span className="block mt-1">You wrote: {line.note}</span>}
        </figcaption>
      </figure>
    </>
  );
}

// One color, light to dark, the same steps as the calendar in Stats.
const shade = (pages) => (pages < 20 ? 'bg-brand-200' : pages < 50 ? 'bg-brand-400' : 'bg-brand-700');

/** Every day of the year, one row a month, darker for more pages. */
function Days({ y, now }) {
  const today = todayKey(now);
  return (
    <>
      <Title
        text={[
          y.hours > 0 ? `That’s ${count(y.hours, 'hour')} with a book.` : '',
          y.longestRun > 1 ? `Your longest run was ${y.longestRun} days in a row.` : '',
        ].filter(Boolean).join(' ')}
      >
        You read on {count(y.days.size, 'day')}
      </Title>
      <div className="my-auto">
      <div className="space-y-[3px] sm:space-y-1 max-w-2xl" role="img" aria-label={`A grid of the year’s days. Reading was logged on ${y.days.size} of them.`}>
        {y.months.map((m, i) => (
          <div key={m.key} className="grid grid-cols-[1.25rem_repeat(31,minmax(0,1fr))] gap-[3px] sm:gap-1 items-center">
            <span className="text-xs text-stone-600">{m.label}</span>
            {Array.from({ length: new Date(y.year, i + 1, 0).getDate() }, (_, d) => {
              const key = todayKey(new Date(y.year, i, d + 1, 12));
              const day = y.days.get(key);
              return <span key={key} title={day ? `${key}: ${count(day.pages, 'page')}` : undefined} className={`aspect-square rounded-[2px] sm:rounded ${day ? shade(day.pages) : key > today ? 'border border-stone-300/60' : 'bg-stone-300/45'}`} />;
            })}
          </div>
        ))}
      </div>
      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-4 text-sm text-stone-600">
        {[[10, 'under 20 pages'], [30, '20 to 49'], [60, '50 or more']].map(([p, label]) => (
          <span key={p} className="inline-flex items-center gap-1.5"><span className={`w-3 h-3 rounded-[2px] ${shade(p)}`} /> {label}</span>
        ))}
      </p>
      </div>
    </>
  );
}

function Picture({ y, onAsk }) {
  const [images, setImages] = useState(null);
  const [start] = useState(y); // drawn as it was when this page opened
  const [favorite, setFavorite] = useState(y.favorite?.title || '');
  const choices = start.loved.length ? start.loved : start.finished;
  useEffect(() => {
    let alive = true;
    const skip = Math.max(0, start.finished.length - MOST_COVERS);
    Promise.all([
      Promise.all(start.finished.map((b, i) => (i < skip ? null : loadCover(b, { large: start.finished.length <= 8 })))),
      loadImage(logoUrl),
      loadFonts(`My ${start.year} in books ${choices.map((b) => b.title).join('')}`),
    ]).then(([covers, logo]) => alive && setImages({ covers, logo }));
    return () => { alive = false; };
  }, [start, choices]);
  const card = useMemo(() => images && { kind: 'year', year: start, ...images, favorite }, [images, start, favorite]);

  return (
    <>
      <div className="pr-12 mb-5">
        <h2 className="font-display font-semibold text-2xl sm:text-3xl leading-tight">A picture of your year</h2>
        {!card && <p role="status" className="mt-1 text-stone-600">Putting your books on the shelf…</p>}
      </div>
      <PictureMaker card={card} name={`my-${y.year}-in-books.png`} label={`A picture of the ${count(y.finished.length, 'book')} you finished in ${y.year}, standing on shelves`}>
        <label className="block">
          <span className="block text-sm font-semibold text-ink mb-1.5">Your favorite</span>
          <select value={favorite} onChange={(e) => setFavorite(e.target.value)} className="w-full truncate bg-transparent border-b-[1.5px] border-ink rounded-none pl-1 pr-2 py-2.5 text-sm font-semibold text-ink">
            <option value="">Don’t show one</option>
            {choices.map((b) => <option key={b._id}>{b.title}</option>)}
          </select>
        </label>
      </PictureMaker>
      <button type="button" onClick={() => onAsk(null, 'talk', yearQuestion(y))} className="self-start mt-5 py-2.5 font-semibold text-brand-700 hover:underline underline-offset-4">Talk about my year with the Companion</button>
    </>
  );
}
