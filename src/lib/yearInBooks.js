/** A reading year, gathered for the "Year in Books" story. Pure. */
import { readingStats, readingDaysMap, streaks, finishedYears } from './stats';
import { finishedOn } from './readingDates';

const most = (values) => {
  const counts = new Map();
  values.filter(Boolean).forEach((v) => counts.set(v, (counts.get(v) || 0) + 1));
  return [...counts].sort((a, b) => b[1] - a[1])[0] || null;
};

/** How tall a book pile is: the paper plus the covers. */
export const pileCm = (pages, books) => Math.round(pages * 0.0065 + books * 0.4);

const HEIGHTS = [[10, 'a coffee mug'], [25, 'a sitting cat'], [45, 'the seat of an armchair'], [75, 'a kitchen table'], [110, 'the back of an armchair'], [200, 'a doorway']];
/** Something around the house about as tall as the pile. */
export function asTallAs(cm) {
  if (cm < 6) return '';
  if (cm > 230) return 'taller than a doorway';
  const [height, thing] = HEIGHTS.reduce((best, h) => (Math.abs(h[0] - cm) < Math.abs(best[0] - cm) ? h : best));
  return `${cm > height * 1.12 ? 'a bit taller than' : cm < height * 0.88 ? 'a bit shorter than' : 'about as tall as'} ${thing}`;
}

/** Years with something to tell, newest first. */
export const yearsToTell = (books, now) => finishedYears(books, now).filter((y) => readingStats(books, y, now).finished.length > 0);

export function yearInBooks(books, year, now = new Date()) {
  const stats = readingStats(books, year, now);
  const finished = [...stats.finished].reverse(); // in the order they were read
  const peak = Math.max(0, ...stats.timeline.map((m) => m.books.length));
  const peaks = stats.timeline.filter((m) => m.books.length === peak);

  // Only this year's days, so a run is the one from this year and not today's.
  const days = new Map([...readingDaysMap(books)].filter(([key]) => key.startsWith(`${year}-`)));
  const inYear = (d) => Date.parse(d) > 0 && new Date(d).getFullYear() === year;

  // A line saved this year, or failing that one from a book finished this year.
  const quotes = books.flatMap((book) => (book.quotes || []).filter((q) => q.text).map((q) => ({ ...q, book })));
  const saved = quotes.filter((q) => inYear(q.date));
  const pool = saved.length ? saved : quotes.filter((q) => !q.date && finished.includes(q.book));
  const short = pool.filter((q) => q.text.length <= 280);
  const line = [...(short.length ? short : pool)].sort((a, b) => Boolean(b.note) - Boolean(a.note) || (b.book.rating || 0) - (a.book.rating || 0))[0] || null;

  const loved = finished.filter((b) => b.rating >= 4).sort((a, b) => b.rating - a.rating || finishedOn(b) - finishedOn(a));
  const favorites = loved.slice(0, 3);
  const genre = stats.genres.find((g) => g.label !== 'Other' && g.label !== 'Unknown' && g.label !== 'Everything else') || null;
  const mood = most(finished.flatMap((b) => b.moods || []));
  return {
    year,
    finished,
    pages: stats.pages,
    hours: stats.hours,
    cm: pileCm(stats.pages, finished.length),
    months: stats.timeline,
    busiest: peak > 1 && peaks.length === 1 ? peaks[0] : null,
    loved,
    favorites,
    // How many share the lowest rating shown or better; more than three is a tie.
    tied: favorites.length ? loved.filter((b) => b.rating >= favorites.at(-1).rating).length : 0,
    // Only when one book clearly came first.
    favorite: loved.length && loved[0].rating > (loved[1]?.rating || 0) ? loved[0] : null,
    genre: genre && genre.books.length > 1 ? genre : null,
    mood: mood && mood[1] > 1 ? { label: mood[0], count: mood[1] } : null,
    author: stats.authors[0] || null,
    line,
    days,
    longestRun: streaks(days, now).longest,
  };
}

/** What to say to the companion to start talking about the year. */
export const yearQuestion = ({ year, finished }) => {
  const titles = finished.slice(-25).map((b) => `${b.title}${b.rating ? ` (${b.rating}/5)` : ''}`).join(', ');
  return `Here is what I finished in ${year}: ${titles}. What do you notice about my reading year?`;
};
