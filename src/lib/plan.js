/**
 * The reading plan: unread books on a shelf for each month, in order. A book's
 * place is its `tbrMonth` ('YYYY-MM', or '' for someday) and `tbrRank`.
 */
import { sortBooks } from './sortBooks';
import { readingDaysMap } from './stats';
import { todayKey } from './readingDates';

const keyOf = (d) => todayKey(d).slice(0, 7);
const ahead = (now, n) => keyOf(new Date(now.getFullYear(), now.getMonth() + n, 1));

export function monthName(key, now = new Date()) {
  if (key === 'past') return 'Left over from earlier';
  if (!key) return 'Someday';
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: 'long', ...(y === now.getFullYear() ? {} : { year: 'numeric' }) });
}

/**
 * The shelves to show: anything left over from months gone by, the next three
 * months, later months with a book in them, then everything without a month.
 */
export function planShelves(books, now = new Date()) {
  const unread = sortBooks(books.filter((b) => b.status === 'want_to_read'), 'tbr');
  const current = keyOf(now);
  const shelfOf = (b) => (b.tbrMonth && b.tbrMonth < current ? 'past' : b.tbrMonth || '');
  const used = unread.map(shelfOf).filter((k) => k && k !== 'past');
  const months = [...new Set([0, 1, 2].map((n) => ahead(now, n)).concat(used))].sort();
  return [...(unread.some((b) => shelfOf(b) === 'past') ? ['past'] : []), ...months, ''].map((key) => {
    const list = unread.filter((b) => shelfOf(b) === key);
    return { key, label: monthName(key, now), books: list, pages: list.reduce((n, b) => n + (b.totalPages || 0), 0) };
  });
}

/** Months a book can be moved to: this one and the next five, then someday. */
export const monthsToChoose = (now = new Date()) => [0, 1, 2, 3, 4, 5].map((n) => ahead(now, n)).concat('');

/**
 * What to save to put a book on a shelf at `index` (the end if left out):
 * [{ id, tbrMonth, tbrRank }], only for the books whose place changes.
 */
export function moveInPlan(books, id, key, index, now = new Date()) {
  const shelf = planShelves(books, now).find((s) => s.key === key)?.books || [];
  const order = shelf.filter((b) => b._id !== id);
  const book = books.find((b) => b._id === id);
  if (!book || key === 'past') return [];
  order.splice(index ?? order.length, 0, book);
  return order
    .map((b, rank) => ({ id: b._id, tbrMonth: key, tbrRank: rank, was: b }))
    .filter(({ was, tbrMonth, tbrRank }) => (was.tbrMonth || '') !== tbrMonth || was.tbrRank !== tbrRank)
    .map(({ id: changed, tbrMonth, tbrRank }) => ({ id: changed, tbrMonth, tbrRank }));
}

/** Pages logged in a usual month, from the last 90 days; null without enough to go on. */
export function usualMonth(books, now = new Date()) {
  const since = todayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 89));
  const days = [...readingDaysMap(books)].filter(([key]) => key >= since && key <= todayKey(now));
  const pages = days.reduce((n, [, d]) => n + d.pages, 0);
  return days.length >= 5 && pages > 0 ? Math.max(10, Math.round(pages / 30) * 10) : null;
}
