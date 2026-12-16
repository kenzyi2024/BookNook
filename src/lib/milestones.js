/** Reading milestones and how close the reader is to each. Pure. Once reached, always reached. */
import { normalizeGenre } from './genres';
import { readingDaysMap, streaks } from './stats';

const sum = (list, of) => list.reduce((n, x) => n + of(x), 0);

export function milestones(books) {
  const finished = books.filter((b) => b.status === 'read');
  const opened = books.filter((b) => b.status !== 'want_to_read');
  const pages = sum(opened, (b) => (b.status === 'read' ? b.totalPages : b.currentPage) || 0);
  // The longest run ever, so a milestone isn't taken back when a run ends.
  const run = streaks(readingDaysMap(books)).longest;
  const genres = new Set(opened.filter((b) => b.status !== 'dnf').map((b) => normalizeGenre(b.genre)).filter((g) => g !== 'Other' && g !== 'Unknown')).size;
  const rated = books.filter((b) => b.rating > 0).length;
  const quotes = sum(books, (b) => (b.quotes || []).length);
  const longest = Math.max(0, ...finished.map((b) => b.totalPages || 0));

  return [
    ['first', 'First Page', 'Finish a book', finished.length, 1, 'book'],
    ['bookworm', 'Bookworm', 'Finish 10 books', finished.length, 10, 'book'],
    ['voracious', 'Voracious', 'Finish 25 books', finished.length, 25, 'book'],
    ['marathon', 'Marathoner', 'Read 10,000 pages', pages, 10000, 'page'],
    ['streak7', 'On Fire', 'Read 7 days in a row', run, 7, 'day'],
    ['streak30', 'Devoted', 'Read 30 days in a row', run, 30, 'day'],
    ['eclectic', 'Eclectic', 'Read 5 genres', genres, 5, 'genre'],
    ['critic', 'Critic', 'Rate 10 books', rated, 10, 'book'],
    ['collector', 'Collector', 'Save 25 quotes', quotes, 25, 'quote'],
    ['chunky', 'Doorstopper', 'Finish a book of 600 pages', longest, 600, 'page'],
  ].map(([id, name, goal, have, need, unit]) => ({ id, name, goal, have, need, unit, reached: have >= need }));
}

/** The ones still to come, nearest first. */
export const stillToCome = (list) => list.filter((m) => !m.reached).sort((a, b) => b.have / b.need - a.have / a.need);
