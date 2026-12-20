/**
 * Everything the reader has written, gathered from their books. Pure.
 *
 * An entry is { kind: 'thought' | 'reflection' | 'quote', book, item, index, date },
 * where `item` is the saved object itself and `index` its place in the book's list.
 */
import { toDateKey } from './readingDates';

const time = (d) => Date.parse(d) || 0; // 0: no usable date

/** Thoughts, reflections and dated quotes, newest first. */
export function diaryEntries(books) {
  const out = [];
  for (const book of books) {
    (book.journalEntries || []).forEach((item, index) => item.text && out.push({ kind: 'thought', book, item, index, date: item.date }));
    (book.reflection?.answers || []).forEach((item, index) => item.text && out.push({ kind: 'reflection', book, item, index, date: item.date }));
    // Quotes saved before they were dated are only in the quote collection.
    (book.quotes || []).forEach((item, index) => item.text && item.date && out.push({ kind: 'quote', book, item, index, date: item.date }));
  }
  return out.sort((a, b) => time(b.date) - time(a.date));
}

/**
 * 'hand' or 'typed'. Thoughts from before there was a choice are in the reader's
 * hand; a quote from then is '', printed like the book it's from.
 */
export const writtenBy = ({ kind, item }) => item.how || (kind === 'quote' ? '' : 'hand');

/** Entries as months of days: [{ key, label, days: [{ key, weekday, day, entries }] }]. */
export function byDay(entries) {
  const months = [];
  for (const entry of entries) {
    const dated = time(entry.date) > 0;
    const when = new Date(entry.date);
    const dayKey = dated ? toDateKey(when) : 'undated';
    const monthKey = dayKey.slice(0, 7);
    let month = months.at(-1);
    if (month?.key !== monthKey) {
      month = { key: monthKey, label: dated ? when.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : 'No date', days: [] };
      months.push(month);
    }
    let day = month.days.at(-1);
    if (day?.key !== dayKey) {
      day = { key: dayKey, weekday: dated ? when.toLocaleDateString(undefined, { weekday: 'short' }) : '', day: dated ? when.getDate() : '', entries: [] };
      month.days.push(day);
    }
    day.entries.push(entry);
  }
  return months;
}

/** Books with quotes, the most recently changed first, each with its quotes in page order. */
export function quoteCollection(books) {
  return books
    .map((book) => ({
      book,
      quotes: (book.quotes || [])
        .map((item, index) => ({ kind: 'quote', book, item, index, date: item.date }))
        .filter((q) => q.item.text)
        .sort((a, b) => (a.item.page || 0) - (b.item.page || 0)),
    }))
    .filter((g) => g.quotes.length)
    .sort((a, b) => time(b.book.updatedAt) - time(a.book.updatedAt));
}

export function allTags(books) {
  return [...new Set(books.flatMap((b) => (b.quotes || []).flatMap((q) => q.tags || [])))].sort((a, b) => a.localeCompare(b));
}

/** Does an entry contain every word searched for, in its text, notes, tags or book? */
export function matches({ book, item }, query) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const text = [item.text, item.note, item.prompt, ...(item.tags || []).map((t) => `#${t}`), ...(item.followUps || []).map((f) => f.text), book.title, book.author]
    .filter(Boolean).join(' ').toLowerCase();
  return words.every((w) => text.includes(w));
}

/** A key that stays with an entry when others around it are added or removed. */
export const entryKey = ({ kind, book, item, index }) =>
  `${book._id}|${kind}|${kind === 'reflection' ? index : item.date || `${item.page}|${item.text}`}`;

/** The book a reader most likely wants to write about: the one they're reading. */
export function bookInHand(books) {
  const rank = { reading: 0, read: 1, dnf: 2, want_to_read: 3 };
  return [...books].sort((a, b) => rank[a.status] - rank[b.status] || time(b.updatedAt) - time(a.updatedAt))[0] || null;
}
