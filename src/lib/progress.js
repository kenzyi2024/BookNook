import { datesForStatus } from './readingDates';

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

/** Everything that changes when the reader says "I'm on page N" today. */
export function logPage(book, page, now = new Date()) {
  const at = Math.min(pages(book), Math.max(0, Math.round(page)));
  const read = Math.max(0, at - (book.currentPage || 0));
  const session = {
    date: now.toISOString(),
    endPage: at,
    pagesRead: read,
    percent: Math.round((read / pages(book)) * 1000) / 10,
    minutes: 0,
    format: 'page',
  };
  const { updates, filled } = statusForPage(book, at, now);
  return { updates: { currentPage: at, sessions: [...(book.sessions || []), session], ...updates }, filled };
}
