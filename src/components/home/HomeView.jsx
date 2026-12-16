import { useMemo, useState } from 'react';
import { ArrowRight, Feather, X, Plus, Send } from 'lucide-react';
import NookScene from './NookScene';
import { timeOfDay } from '../../lib/format';
import BookButton from '../ui/BookButton';
import Button from '../ui/Button';
import { useProfile } from '../../context/ProfileContext';
import { useToast } from '../ui/ToastProvider';
import { readingDaysMap, readingStats, streaks, lastWeek } from '../../lib/stats';
import { logPage } from '../../lib/progress';
import { filledMessage } from '../../lib/readingDates';

const HELLO = { morning: 'Good morning', day: 'Good afternoon', evening: 'Good evening', night: 'Still up' };
const byRecent = (a, b) => (a.updatedAt < b.updatedAt ? 1 : -1);

/** The first screen: the reader's nook, the book in hand, and their week. */
export default function HomeView({ books, dueCount, onReflect, onHideReflect, onOpen, onUpdateBook, onPersistCover, onAdd, onLoadSample, onTab, onAsk }) {
  const { profile } = useProfile();
  const [now] = useState(() => new Date());
  const time = timeOfDay(now.getHours());
  const stats = useMemo(() => readingStats(books, now.getFullYear(), now), [books, now]);
  const days = useMemo(() => readingDaysMap(books), [books]);
  const reading = books.filter((b) => b.status === 'reading').sort(byRecent);
  const waiting = books.filter((b) => b.status === 'want_to_read').sort((a, b) => (a.tbrRank ?? 1e9) - (b.tbrRank ?? 1e9)).slice(0, 4);
  const [pickedId, setPickedId] = useState(null);
  const current = reading.find((b) => b._id === pickedId) || reading[0];
  const [question, setQuestion] = useState('');

  // One saved quote a day, the same one all day.
  const quote = useMemo(() => {
    const all = books.flatMap((book) => (book.quotes || []).filter((q) => q.text).map((q) => ({ ...q, book })));
    return all.length ? all[Math.floor(now.getTime() / 86400000) % all.length] : null;
  }, [books, now]);

  const n = stats.finished.length;
  return (
    <div className="animate-in fade-in duration-500 mb-10">
      <h1 className="font-display font-semibold text-3xl sm:text-4xl text-ink tracking-tight mb-4">
        {HELLO[time]}{profile.name ? `, ${profile.name}` : ''}
      </h1>
      <NookScene finished={stats.finished} time={time} />
      <p className="mt-3 text-stone-600">
        {n > 0 ? (
          <>
            {n} book{n === 1 ? '' : 's'} in this year’s pile.{' '}
            <button onClick={() => onTab('metrics')} className="font-semibold text-brand-700 underline underline-offset-4 decoration-brand-200 hover:decoration-brand-500">See your year</button>
          </>
        ) : (
          'Every book you finish this year joins the pile by the armchair.'
        )}
      </p>

      {books.length === 0 ? (
        <section className="mt-10 max-w-xl">
          <h2 className="font-display font-semibold text-2xl text-ink">What are you reading?</h2>
          <p className="text-stone-600 mt-2">Add the book on your nightstand, or look around with a shelf of sample books first.</p>
          <div className="flex flex-wrap gap-3 mt-5">
            <Button size="lg" onClick={onAdd}><Plus size={18} /> Add a book</Button>
            <Button size="lg" variant="secondary" onClick={onLoadSample}>Show me samples</Button>
          </div>
        </section>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="space-y-12 min-w-0">
            {current ? (
              <section aria-labelledby="in-hand">
                <h2 id="in-hand" className="font-display font-semibold text-xl text-ink mb-4">On the armrest</h2>
                <div className="flex gap-5 sm:gap-7">
                  <BookButton book={current} onOpen={onOpen} onPersistCover={onPersistCover} className="w-28 h-[168px] sm:w-36 sm:h-[216px]" titleClass="text-sm" priority="high" />
                  <div className="min-w-0 flex-1 flex flex-col">
                    <button onClick={() => onOpen(current)} className="text-left font-display font-semibold text-2xl leading-tight text-ink hover:text-brand-700">{current.title}</button>
                    <p className="text-stone-600 mt-1">{current.author}</p>
                    <QuickLog key={`${current._id}-${current.currentPage}`} book={current} onUpdateBook={onUpdateBook} />
                  </div>
                </div>
                {reading.length > 1 && (
                  <div className="flex flex-wrap items-center gap-2 mt-5">
                    <span className="text-sm text-stone-500 mr-1">Also reading</span>
                    {reading.filter((b) => b !== current).map((b) => (
                      <button key={b._id} onClick={() => setPickedId(b._id)} className="max-w-full truncate text-sm font-medium text-stone-700 border border-stone-300 rounded-full px-3.5 py-2 hover:border-brand-400">
                        {b.title}
                      </button>
                    ))}
                  </div>
                )}
              </section>
            ) : waiting.length > 0 ? (
              <section aria-labelledby="pick-next">
                <h2 id="pick-next" className="font-display font-semibold text-xl text-ink">Pick your next one</h2>
                <p className="text-stone-600 mt-1 mb-4">These are waiting on your shelf.</p>
                <div className="flex gap-4 overflow-x-auto no-scrollbar py-1">
                  {waiting.map((b) => <BookButton key={b._id} book={b} onOpen={onOpen} onPersistCover={onPersistCover} className="w-24 h-36" titleClass="text-xs" />)}
                </div>
              </section>
            ) : (
              <section>
                <h2 className="font-display font-semibold text-xl text-ink">Nothing in hand right now</h2>
                <p className="text-stone-600 mt-1 mb-4">Want some ideas for what to read next?</p>
                <Button variant="soft" onClick={() => onAsk(null, 'find')}>Find a book</Button>
              </section>
            )}

            {quote && (
              <figure className="border-t border-stone-300/70 pt-8">
                <blockquote className="font-display text-2xl sm:text-[1.75rem] leading-snug text-ink text-pretty line-clamp-6">“{quote.text}”</blockquote>
                <figcaption className="mt-3 text-stone-600">
                  You saved this from{' '}
                  <button onClick={() => onOpen(quote.book)} className="font-semibold text-brand-700 hover:underline underline-offset-4">{quote.book.title}</button>
                </figcaption>
              </figure>
            )}
          </div>

          <div className="space-y-10 min-w-0">
            <Week days={days} now={now} />
            <section aria-labelledby="ask-home">
              <h2 id="ask-home" className="font-display font-semibold text-xl text-ink mb-3">Talk it over</h2>
              <form
                onSubmit={(e) => { e.preventDefault(); if (question.trim()) onAsk(current || null, 'talk', question.trim()); }}
                className="flex items-center gap-2 rounded-2xl bg-surface border border-stone-300 pl-4 pr-1.5 py-1.5 focus-within:border-brand-500"
              >
                <input
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  aria-label={current ? `Ask about ${current.title}` : 'Ask your reading companion'}
                  placeholder={current ? `Ask about ${current.title.length > 24 ? 'this book' : current.title}` : 'What’s on your mind?'}
                  className="flex-1 min-w-0 bg-transparent py-2 text-ink placeholder:text-stone-500 focus:outline-none"
                />
                <button type="submit" disabled={!question.trim()} aria-label="Ask" className="shrink-0 w-10 h-10 rounded-xl bg-brand-500 text-white grid place-items-center disabled:opacity-40">
                  <Send size={17} />
                </button>
              </form>
            </section>
            {dueCount > 0 && (
              <section className="flex items-start gap-3 border-t border-stone-300/70 pt-6">
                <Feather size={20} className="text-brand-500 mt-0.5 shrink-0" />
                <div className="flex-1">
                  <p className="text-ink">{dueCount === 1 ? 'One finished book is' : `${dueCount} finished books are`} ready for a second thought.</p>
                  <button onClick={onReflect} className="mt-1 inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline underline-offset-4">Reflect for a minute <ArrowRight size={15} /></button>
                </div>
                <button onClick={onHideReflect} aria-label="Hide reflection reminders" className="p-2 -m-1 text-stone-500 hover:text-ink"><X size={17} /></button>
              </section>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function QuickLog({ book, onUpdateBook }) {
  const toast = useToast();
  const total = book.totalPages || 1;
  const [page, setPage] = useState('');
  const pct = Math.min(100, Math.round(((book.currentPage || 0) / total) * 100));
  const save = async (e) => {
    e.preventDefault();
    const n = parseInt(page, 10);
    if (!Number.isFinite(n) || n < 0) return;
    const { updates, filled } = logPage(book, n);
    const ok = await onUpdateBook(book._id, updates);
    if (ok === false) return;
    if (updates.status === 'read') toast.success(`You finished ${book.title}! It’s on the pile.`, 6000);
    else toast.success(filled.length ? filledMessage(filled) : `Saved. You’re on page ${updates.currentPage}.`);
  };
  return (
    <div className="mt-auto pt-4">
      <div className="h-2 rounded-full bg-brand-100 overflow-hidden" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`Progress in ${book.title}`}>
        <div className="h-full rounded-full bg-brand-500" style={{ width: `${pct}%` }} />
      </div>
      <p className="text-sm text-stone-600 mt-2 tabular-nums">Page {book.currentPage || 0} of {total}</p>
      <form onSubmit={save} className="flex items-center gap-2 mt-3">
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
        <Button type="submit" pill={false} disabled={page === ''}>I’m here</Button>
      </form>
    </div>
  );
}

function Week({ days, now }) {
  const week = lastWeek(days, now);
  const { current } = streaks(days, now);
  return (
    <section aria-labelledby="week">
      <h2 id="week" className="font-display font-semibold text-xl text-ink">Your week</h2>
      <p className="text-stone-600 mt-1 mb-4">
        {current > 1 ? `${current} days in a row.` : current === 1 ? 'You’ve got a page in. Nice.' : 'A page counts. Whenever you’re ready.'}
      </p>
      <ol className="grid grid-cols-7 gap-1.5">
        {week.map((d) => {
          const read = d.titles.size > 0;
          return (
            <li key={d.key} className="text-center">
              <span className={`mx-auto w-9 h-9 rounded-full grid place-items-center text-sm tabular-nums ${read ? 'bg-brand-500 text-white font-semibold' : 'border border-stone-300 text-stone-600'} ${d.today ? 'outline-2 outline-offset-2 outline-brand-300' : ''}`}>
                {d.date.getDate()}
              </span>
              <span className="block text-xs text-stone-600 mt-1.5">{d.date.toLocaleDateString(undefined, { weekday: 'short' })}</span>
              <span className="sr-only">{read ? `, read ${d.pages} pages` : ', no reading logged'}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
