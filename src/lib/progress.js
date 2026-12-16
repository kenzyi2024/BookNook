import { datesForStatus, todayKey } from './readingDates';

const pages = (book) => book.totalPages || 1;

/**
 * Reaching a page moves the book along: the last page finishes it, and
 * starting an unread one marks it Reading. Empty start/finish dates are filled
 * with today; dates the reader set are never overwritten. `filled` lists which
 * dates were set, so the app can say so.
 */
export function statusForPage(book, page, now = new Date()) {
  let status = null;
  if (page >= pages(book) && book.status !== 'read') status = 'read';
  else if (page > 0 && page < pages(book) && book.status === 'want_to_read') status = 'reading';
  if (!status) return { updates: {}, filled: [] };
  const { updates, filled } = datesForStatus(book, status, now);
  // Logging pages on an unread book means reading started, even if it's
  // finished in the same sitting.
  if (status === 'read' && book.status === 'want_to_read') {
    const started = datesForStatus(book, 'reading', now);
    return { updates: { status, ...started.updates, ...updates }, filled: [...started.filled, ...filled] };
  }
  return { updates: { status, ...updates }, filled };
}

/**
 * Everything that changes when the reader says "I'm on page N".
 *
 * Moving forward records a sitting. Going back is a correction, so it records
 * nothing (unless time was spent), and `count: false` moves the page without
 * calling it today's reading, for a book that was already underway.
 */
export function logPage(book, page, { minutes = 0, format = 'page', count = true, now = new Date() } = {}) {
  const at = Math.min(pages(book), Math.max(0, Math.round(page)));
  const read = Math.max(0, at - (book.currentPage || 0));
  const { updates, filled } = statusForPage(book, at, now);
  const changes = { currentPage: at, ...updates };
  if (count && (read > 0 || minutes > 0)) {
    const session = {
      date: now.toISOString(),
      endPage: at,
      pagesRead: read,
      percent: Math.round((read / pages(book)) * 1000) / 10,
      minutes,
      format,
    };
    changes.sessions = [...(book.sessions || []), session];
  }
  return { updates: changes, filled };
}

/**
 * The reader's usual pages per day of reading this book (from their last ten
 * such days) and how many more of those days are left, or null before there's
 * enough to go on.
 */
export function pace(book) {
  const perDay = new Map();
  (book.sessions || []).forEach((s) => {
    if (s.pagesRead > 0) perDay.set(todayKey(new Date(s.date)), (perDay.get(todayKey(new Date(s.date))) || 0) + s.pagesRead);
  });
  const left = pages(book) - (book.currentPage || 0);
  if (perDay.size < 2 || left <= 0) return null;
  const recent = [...perDay].sort(([a], [b]) => (a < b ? 1 : -1)).slice(0, 10).map(([, n]) => n);
  const usual = Math.round(recent.reduce((a, b) => a + b, 0) / recent.length);
  return usual > 0 ? { perDay: usual, daysLeft: Math.ceil(left / usual) } : null;
}

/**
 * Where things are in the book, as percentages of its length: how far the
 * reader is, where each sitting ended, and pins for quotes and motif sightings
 * (ones close together share a pin, so each stays big enough to tap).
 */
export function bookMap(book, gap = 9) {
  const total = pages(book);
  const pct = (page) => Math.min(100, Math.max(0, (page / total) * 100));
  const at = pct(book.currentPage || 0);
  const stops = [...new Set((book.sessions || []).filter((s) => s.pagesRead > 0).map((s) => pct(s.endPage)))].filter((p) => p > 0 && p < at);
  const found = [
    ...(book.quotes || []).filter((q) => q.text).map((q) => ({ page: q.page, text: q.text, kind: 'quote' })),
    ...(book.motifs || []).flatMap((m) => (m.sightings || []).map((s) => ({ page: s.page, text: s.note ? `${m.name}: ${s.note}` : m.name, kind: 'motif' }))),
  ]
    .filter((x) => x.page > 0)
    .sort((a, b) => a.page - b.page);
  const pins = [];
  found.forEach((x) => {
    const last = pins.at(-1);
    if (last && pct(x.page) - last.at < gap) last.items.push(x);
    else pins.push({ at: pct(x.page), items: [x] });
  });
  return { at, stops, pins };
}
