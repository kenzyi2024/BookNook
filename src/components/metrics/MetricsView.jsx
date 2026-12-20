import { useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import YearInBooks from './YearInBooks';
import Milestones from './Milestones';
import ReadingCalendar from './ReadingCalendar';
import Bouquet from './Bouquet';
import Growing from './Growing';
import Meadow from './Meadow';
import GenreFlowers from './GenreFlowers';
import Seeds from './Seeds';
import { Columns, Rows } from './charts';
import PageHeader from '../ui/PageHeader';
import Section from '../ui/Section';
import Button from '../ui/Button';
import { readingStats, finishedYears } from '../../lib/stats';
import { pileCm } from '../../lib/yearInBooks';
import { sortBooks } from '../../lib/sortBooks';

const num = (n) => n.toLocaleString();

/** The reader's year as a garden: a flower for every book, and seeds for the ones to come. */
export default function MetricsView({ books, onOpen, onAsk, onUpdateBook }) {
  const [now] = useState(() => new Date());
  const years = useMemo(() => finishedYears(books, now), [books, now]);
  // Start on the latest year with something in it, so January isn't blank.
  const [year, setYear] = useState(() => years.find((y) => readingStats(books, y, now).finished.length) ?? years[0]);
  const [telling, setTelling] = useState(false);
  const s = useMemo(() => readingStats(books, year, now), [books, year, now]);

  const reading = useMemo(() => books.filter((b) => b.status === 'reading').sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1)), [books]);
  const waiting = useMemo(() => sortBooks(books.filter((b) => b.status === 'want_to_read'), 'tbr'), [books]);

  const n = s.finished.length;
  const cm = pileCm(s.pages, n);
  const when = year === 'all' ? 'so far' : year === now.getFullYear() ? 'this year' : `in ${year}`;

  return (
    <div className="animate-in fade-in duration-500 mb-10">
      {telling && <YearInBooks books={books} year={year} onOpen={onOpen} onAsk={onAsk} onClose={() => setTelling(false)} />}
      <PageHeader
        title={year === 'all' ? 'All your years' : year === now.getFullYear() ? 'Your year' : `Your ${year}`}
        action={
          <>
            <label htmlFor="stats-year" className="sr-only">Year</label>
            <select
              id="stats-year"
              value={year}
              onChange={(e) => setYear(e.target.value === 'all' ? 'all' : Number(e.target.value))}
              className="bg-transparent border-b-[1.5px] border-ink rounded-none pl-1 pr-2 py-2 font-semibold text-ink"
            >
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
              <option value="all">All time</option>
            </select>
            {s.finished.length > s.undated && <Button variant="soft" className="py-2.5" onClick={() => setTelling(true)}><Sparkles size={16} /> Year in Books</Button>}
          </>
        }
      />

      <p className="text-2xl sm:text-3xl leading-snug text-pretty max-w-3xl">
        {n > 0 ? (
          <>
            You’ve finished <b className="bn-typed font-normal text-[0.95em] text-brand-700">{n} book{n === 1 ? '' : 's'}</b> {when}. That’s{' '}
            <b className="bn-typed font-normal text-[0.95em] text-brand-700">{num(s.pages)} pages</b>, a pile about <b className="bn-typed font-normal text-[0.95em] text-brand-700">{cm} cm</b> tall
            {s.hours > 0 && <>, and <b className="bn-typed font-normal text-[0.95em] text-brand-700">{num(s.hours)} hours</b> of logged reading</>}.
          </>
        ) : (
          <>No finished books {when} yet. The first one will start the story here.</>
        )}
      </p>
      {n > 0 && <Bouquet key={year} books={s.finished} onOpen={onOpen} />}

      <div className="space-y-14 mt-8">
        {reading.length > 0 && (
          <Section title="Growing now" lead="The flower opens as you reach the last page.">
            <Growing books={reading} onOpen={onOpen} />
          </Section>
        )}
        {n > 0 && (
          <Section title={year === 'all' ? 'Year by year' : 'Month by month'} lead={year === 'all' ? undefined : 'Longer books grow taller.'}>
            {year === 'all' ? <Columns data={s.timeline} onOpen={onOpen} /> : <Meadow key={year} timeline={s.timeline} onOpen={onOpen} />}
            {s.undated > 0 && (
              <p className="mt-3 text-sm text-stone-600">
                {s.undated === 1 ? 'One more book has' : `${s.undated} more books have`} no finish date, so {s.undated === 1 ? 'it isn’t' : 'they aren’t'} here.
              </p>
            )}
          </Section>
        )}
        {n > 0 && (
          <Section title="What you reach for" lead="The flowers each kind of book grows into.">
            <GenreFlowers key={year} genres={s.genres} onOpen={onOpen} />
          </Section>
        )}
        <Section title="Seeds for later" lead={waiting.length ? 'Plant one when you’re ready to start it.' : undefined}>
          <Seeds books={waiting} onUpdateBook={onUpdateBook} onOpen={onOpen} onAsk={onAsk} />
        </Section>
        {s.averageRating !== null && (
          <Section title="How you rate" lead={`${s.averageRating.toFixed(1)} stars on average.`}>
            <Rows key={year} data={s.ratings} onOpen={onOpen} />
          </Section>
        )}
        {s.authors.length > 0 && (
          <Section title="Authors you came back to">
            <Rows key={year} data={s.authors} onOpen={onOpen} />
          </Section>
        )}
        <Section title="Reading days">
          <ReadingCalendar books={books} />
        </Section>
        <Milestones books={books} />
      </div>
      <p className="mt-14 text-sm italic text-stone-600">Flower pictures from the Cleveland Museum of Art, open access (CC0).</p>
    </div>
  );
}
