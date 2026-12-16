/** Reading statistics. Pure: every group keeps its books, so a chart can show them. */
import { finishedOn, todayKey } from './readingDates';
import { normalizeGenre } from './genres';

const DAY = 86400000;
const count = (list) => list.length;

/** Years with finished books, newest first, always including this year. */
export function finishedYears(books, now = new Date()) {
  const years = new Set([now.getFullYear()]);
  books.forEach((b) => { if (b.status === 'read' && finishedOn(b)) years.add(finishedOn(b).getFullYear()); });
  return [...years].sort((a, b) => b - a);
}

/** Days with a reading session: 'YYYY-MM-DD' (local) → { pages, minutes, titles }. */
export function readingDaysMap(books) {
  const days = new Map();
  books.forEach((b) => (b.sessions || []).forEach((s) => {
    const when = new Date(s.date);
    if (Number.isNaN(when.getTime())) return;
    const key = todayKey(when);
    const day = days.get(key) || { pages: 0, minutes: 0, titles: new Set() };
    day.pages += s.pagesRead || 0;
    day.minutes += s.minutes || 0;
    day.titles.add(b.title);
    days.set(key, day);
  }));
  return days;
}

/** Current streak (today, or still alive from yesterday) and the longest ever. */
export function streaks(days, now = new Date()) {
  const noon = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
  const back = (d, n) => { const x = noon(d); x.setDate(x.getDate() - n); return x; };
  let i = days.has(todayKey(now)) ? 0 : 1;
  let current = 0;
  while (days.has(todayKey(back(now, i)))) { current += 1; i += 1; }
  let longest = 0;
  let run = 0;
  let prev = null;
  [...days.keys()].sort().forEach((k) => {
    const [y, m, d] = k.split('-').map(Number);
    const t = Date.UTC(y, m - 1, d);
    run = prev !== null && t - prev === DAY ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = t;
  });
  return { current, longest };
}

const groupBy = (books, keyOf) => {
  const groups = new Map();
  books.forEach((b) => { const k = keyOf(b); if (k) groups.set(k, [...(groups.get(k) || []), b]); });
  return [...groups].map(([label, list]) => ({ label, books: list }));
};
const biggestFirst = (groups) => groups.sort((a, b) => count(b.books) - count(a.books) || a.label.localeCompare(b.label));

/** Stats for one year, or for everything when `year` is 'all'. */
export function readingStats(books, year, now = new Date()) {
  const inRange = (d) => d && (year === 'all' || d.getFullYear() === year);
  const finished = books
    .filter((b) => b.status === 'read' && (year === 'all' || inRange(finishedOn(b))))
    .sort((a, b) => (finishedOn(b) || 0) - (finishedOn(a) || 0));

  let timeline;
  if (year === 'all') {
    const years = finishedYears(books, now);
    timeline = [];
    for (let y = years.at(-1); y <= years[0]; y++) {
      timeline.push({ key: String(y), label: String(y), full: String(y), books: finished.filter((b) => finishedOn(b)?.getFullYear() === y) });
    }
  } else {
    timeline = Array.from({ length: 12 }, (_, m) => {
      const first = new Date(year, m, 1);
      return {
        key: `${year}-${m}`,
        label: first.toLocaleDateString(undefined, { month: 'narrow' }),
        full: first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }),
        books: finished.filter((b) => finishedOn(b).getMonth() === m),
      };
    });
  }

  const genres = biggestFirst(groupBy(finished, (b) => normalizeGenre(b.genre)));
  if (genres.length > 7) {
    genres.push({ label: 'Everything else', books: genres.splice(6).flatMap((g) => g.books) });
  }
  const rated = finished.filter((b) => b.rating > 0);
  const minutes = books.reduce(
    (sum, b) => sum + (b.sessions || []).reduce((s, x) => s + (inRange(new Date(x.date)) ? x.minutes || 0 : 0), 0),
    0
  );
  return {
    finished,
    undated: finished.filter((b) => !finishedOn(b)).length,
    pages: finished.reduce((s, b) => s + (b.totalPages || 0), 0),
    hours: Math.round(minutes / 60),
    averageRating: rated.length ? rated.reduce((s, b) => s + b.rating, 0) / rated.length : null,
    timeline,
    genres,
    // Half stars count toward the star they've passed: 4.5 is "4 stars and up".
    ratings: [5, 4, 3, 2, 1].map((n) => ({
      label: `${n} star${n === 1 ? '' : 's'}`,
      books: rated.filter((b) => Math.max(1, Math.floor(b.rating)) === n),
    })),
    authors: biggestFirst(groupBy(finished, (b) => (b.author || '').split(',')[0].trim())).filter((a) => count(a.books) > 1).slice(0, 6),
  };
}

/** The last seven days, oldest first, for the week strip. */
export function lastWeek(days, now = new Date()) {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (6 - i), 12);
    return { key: todayKey(d), date: d, today: i === 6, ...(days.get(todayKey(d)) || { pages: 0, minutes: 0, titles: new Set() }) };
  });
}
