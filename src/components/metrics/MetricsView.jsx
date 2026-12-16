import { useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import WrappedView from './WrappedView';
import Achievements from './Achievements';
import ReadingCalendar from './ReadingCalendar';
import { Columns, Rows } from './charts';
import PageHeader from '../ui/PageHeader';
import Section from '../ui/Section';
import Button from '../ui/Button';
import { readingStats, finishedYears, readingDaysMap, streaks } from '../../lib/stats';

const num = (n) => n.toLocaleString();

/** The reader's year, told in a sentence and then in charts you can open. */
export default function MetricsView({ books, onOpen }) {
  const [now] = useState(() => new Date());
  const years = useMemo(() => finishedYears(books, now), [books, now]);
  // Start on the latest year with something in it, so January isn't blank.
  const [year, setYear] = useState(() => years.find((y) => readingStats(books, y, now).finished.length) ?? years[0]);
  const [showWrapped, setShowWrapped] = useState(false);
  const s = useMemo(() => readingStats(books, year, now), [books, year, now]);
  const lifetime = useMemo(() => {
    const reading = books.filter((b) => b.status === 'reading').reduce((n, b) => n + (b.currentPage || 0), 0);
    return { pages: readingStats(books, 'all', now).pages + reading, streak: streaks(readingDaysMap(books), now).current };
  }, [books, now]);

  const n = s.finished.length;
  const pileCm = Math.round(s.pages * 0.0065 + n * 0.4); // paper plus covers
  const when = year === 'all' ? 'so far' : year === now.getFullYear() ? 'this year' : `in ${year}`;

  return (
    <div className="animate-in fade-in duration-500 mb-10">
      {showWrapped && <WrappedView books={books} onClose={() => setShowWrapped(false)} />}
      <PageHeader
        title="Your reading"
        action={
          <>
            <label htmlFor="stats-year" className="sr-only">Year</label>
            <select
              id="stats-year"
              value={year}
              onChange={(e) => setYear(e.target.value === 'all' ? 'all' : Number(e.target.value))}
              className="bg-surface border border-stone-300 rounded-full px-4 py-2 font-semibold text-ink"
            >
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
              <option value="all">All time</option>
            </select>
            {n > 0 && <Button variant="soft" onClick={() => setShowWrapped(true)}><Sparkles size={16} /> Year in Books</Button>}
          </>
        }
      />

      <p className="font-display text-2xl sm:text-3xl leading-snug text-ink text-pretty max-w-3xl mb-12">
        {n > 0 ? (
          <>
            You’ve finished <b className="text-brand-700">{n} book{n === 1 ? '' : 's'}</b> {when}. That’s{' '}
            <b className="text-brand-700">{num(s.pages)} pages</b>, a pile about <b className="text-brand-700">{pileCm} cm</b> tall
            {s.hours > 0 && <>, and <b className="text-brand-700">{num(s.hours)} hours</b> of logged reading</>}.
          </>
        ) : (
          <>No finished books {when} yet. The first one will start the story here.</>
        )}
      </p>

      <div className="space-y-14">
        {n > 0 && (
          <Section title={year === 'all' ? 'Books finished each year' : 'Books finished each month'}>
            <Columns key={year} data={s.timeline} onOpen={onOpen} />
            {s.undated > 0 && (
              <p className="mt-3 text-sm text-stone-600">
                {s.undated === 1 ? 'One more book has' : `${s.undated} more books have`} no finish date, so {s.undated === 1 ? 'it isn’t' : 'they aren’t'} in this chart.
              </p>
            )}
          </Section>
        )}
        {n > 0 && (
          <div className="grid grid-cols-1 gap-14 lg:grid-cols-2">
            <Section title="What you reach for">
              <Rows key={year} data={s.genres} onOpen={onOpen} />
            </Section>
            {s.averageRating !== null && (
              <Section title="How you rate">
                <p className="text-stone-600 -mt-2 mb-4">{s.averageRating.toFixed(1)} stars on average.</p>
                <Rows key={year} data={s.ratings} onOpen={onOpen} />
              </Section>
            )}
          </div>
        )}
        {s.authors.length > 0 && (
          <Section title="Authors you came back to">
            <Rows key={year} data={s.authors} onOpen={onOpen} />
          </Section>
        )}
        <Section title="Reading days">
          <ReadingCalendar books={books} />
        </Section>
        <Achievements books={books} streak={lifetime.streak} totalPagesRead={lifetime.pages} />
      </div>
    </div>
  );
}
