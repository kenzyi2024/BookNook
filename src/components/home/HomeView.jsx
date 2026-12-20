import { useMemo, useState } from 'react';
import { ArrowRight, Feather, X, Plus, Send } from 'lucide-react';
import NookScene from './NookScene';
import Window from './Window';
import HomeTimer from './HomeTimer';
import { timeOfDay } from '../../lib/format';
import BookButton from '../ui/BookButton';
import { sortBooks } from '../../lib/sortBooks';
import QuickLog from '../book/QuickLog';
import Button from '../ui/Button';
import { useProfile } from '../../context/ProfileContext';
import { readingDaysMap, readingStats, streaks, lastWeek } from '../../lib/stats';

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
  const waiting = sortBooks(books.filter((b) => b.status === 'want_to_read'), 'tbr').slice(0, 4);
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
      <h1 className="bn-title mb-3">
        {HELLO[time]}{profile.name ? `, ${profile.name}` : ''}
      </h1>
      <NookScene finished={stats.finished} time={time} onOpen={onOpen} />
      <Window />
      <p className="mt-3">
        {n > 0 ? (
          <>
            {n} book{n === 1 ? '' : 's'} in this year’s pile.{' '}
            <button onClick={() => onTab('metrics')} className="min-h-11 underline underline-offset-4 decoration-1">See your year</button>
          </>
        ) : (
          'Every book you finish this year joins the pile by the armchair.'
        )}
      </p>

      {books.length === 0 ? (
        <section className="mt-10 max-w-xl">
          <h2 className="text-2xl">What are you reading?</h2>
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
                <h2 id="in-hand" className="text-2xl mb-4">On the armrest</h2>
                <div className="flex gap-5 sm:gap-7">
                  <BookButton book={current} onOpen={onOpen} onPersistCover={onPersistCover} className="w-28 h-[168px] sm:w-36 sm:h-[216px]" titleClass="text-sm" priority="high" />
                  <div className="min-w-0 flex-1 flex flex-col">
                    <button onClick={() => onOpen(current)} className="min-h-11 text-left text-2xl leading-tight hover:underline underline-offset-4 decoration-1">{current.title}</button>
                    <p className="text-stone-600 mt-1">{current.author}</p>
                    <div className="mt-auto pt-4">
                      <QuickLog key={current._id} book={current} onUpdate={(updates) => onUpdateBook(current._id, updates)} />
                    </div>
                  </div>
                </div>
                {reading.length > 1 && (
                  <div className="flex flex-wrap items-center gap-x-4 mt-4">
                    <span className="text-stone-600">Also reading</span>
                    {reading.filter((b) => b !== current).map((b) => (
                      <button key={b._id} onClick={() => setPickedId(b._id)} className="max-w-full truncate min-h-11 italic underline underline-offset-4 decoration-1">
                        {b.title}
                      </button>
                    ))}
                  </div>
                )}
              </section>
            ) : waiting.length > 0 ? (
              <section aria-labelledby="pick-next">
                <h2 id="pick-next" className="text-2xl">Pick your next one</h2>
                <p className="text-stone-600 mt-1 mb-4">These are waiting on your shelf.</p>
                <div className="flex gap-4 overflow-x-auto no-scrollbar py-1">
                  {waiting.map((b) => <BookButton key={b._id} book={b} onOpen={onOpen} onPersistCover={onPersistCover} className="w-24 h-36" titleClass="text-xs" />)}
                </div>
              </section>
            ) : (
              <section>
                <h2 className="text-2xl">Nothing in hand right now</h2>
                <p className="text-stone-600 mt-1 mb-4">Want some ideas for what to read next?</p>
                <Button variant="soft" onClick={() => onAsk(null, 'find')}>Find a book</Button>
              </section>
            )}

            {quote && (
              <figure className="border-t border-stone-300/70 pt-8">
                <blockquote className="bn-hand !text-[2.25rem] md:!text-[2.8rem] !leading-[1.22] !text-heading text-balance line-clamp-6">{quote.text}</blockquote>
                <figcaption className="mt-3 text-stone-600">
                  You saved this from{' '}
                  <button onClick={() => onOpen(quote.book)} className="min-h-11 text-left underline underline-offset-4 decoration-1">{quote.book.title}</button>
                </figcaption>
              </figure>
            )}
          </div>

          <div className="space-y-10 min-w-0">
            <Week days={days} now={now} />
            <section aria-labelledby="ask-home">
              <h2 id="ask-home" className="text-2xl mb-3">Talk it over</h2>
              <form
                onSubmit={(e) => { e.preventDefault(); if (question.trim()) onAsk(current || null, 'talk', question.trim()); }}
                className="flex items-center border-b-2 border-ink focus-within:border-brand-500"
              >
                <input
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  aria-label={current ? `Ask about ${current.title}` : 'Ask your reading companion'}
                  placeholder={current ? `Ask about ${current.title.length > 24 ? 'this book' : current.title}` : 'What’s on your mind?'}
                  className="flex-1 min-w-0 bg-transparent py-2 text-ink placeholder:text-stone-500 focus:outline-none"
                />
                <button type="submit" disabled={!question.trim()} aria-label="Ask" className="shrink-0 w-12 h-12 grid place-items-center disabled:opacity-50">
                  <Send size={20} />
                </button>
              </form>
            </section>
            {current && <HomeTimer key={current._id} book={current} onUpdate={(updates) => onUpdateBook(current._id, updates)} />}
            {dueCount > 0 && (
              <section className="flex items-start gap-3 border-t border-stone-300/70 pt-6">
                <Feather size={20} className="text-brand-700 mt-0.5 shrink-0" />
                <div className="flex-1">
                  <p className="text-ink">{dueCount === 1 ? 'One finished book is' : `${dueCount} finished books are`} ready for a second thought.</p>
                  <button onClick={onReflect} className="inline-flex items-center gap-1 min-h-11 underline underline-offset-4 decoration-1">Reflect for a minute <ArrowRight size={15} /></button>
                </div>
                <button onClick={onHideReflect} aria-label="Hide reflection reminders" className="shrink-0 w-11 h-11 -my-2 grid place-items-center text-stone-600 hover:text-ink"><X size={17} /></button>
              </section>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Week({ days, now }) {
  const week = lastWeek(days, now);
  const { current } = streaks(days, now);
  return (
    <section aria-labelledby="week">
      <h2 id="week" className="text-2xl">Your week</h2>
      <p className="text-stone-600 mt-1 mb-4">
        {current > 1 ? `${current} days in a row.` : current === 1 ? 'You’ve got a page in. Nice.' : 'A page counts. Whenever you’re ready.'}
      </p>
      <ol className="grid grid-cols-7 gap-1">
        {week.map((d, i) => {
          const read = d.titles.size > 0;
          return (
            <li key={d.key} className="text-center text-sm">
              <span
                style={{ rotate: `${((i * 41) % 17) - 8}deg` }}
                className={`bn-typed mx-auto w-full max-w-13 aspect-square rounded-full grid place-items-center text-xl border-2 border-current text-brand-700 [filter:url(#bn-stamp)] ${read ? '' : 'border-dashed opacity-60'}`}
              >
                {d.date.getDate()}
              </span>
              <span className={`block mt-1 ${d.today ? 'underline underline-offset-4' : ''}`}>{d.date.toLocaleDateString(undefined, { weekday: 'short' })}</span>
              <span className="sr-only">{read ? `, read ${d.pages} pages` : ', no reading logged'}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
