import { describe, it, expect } from 'vitest';
import { asTallAs, yearInBooks, yearQuestion, yearsToTell } from './yearInBooks';
import { shelveCovers } from './shareCard';

const now = new Date(2026, 11, 16);
const s = (y, m, d) => ({ date: new Date(y, m - 1, d, 22).toISOString(), pagesRead: 20, minutes: 30 });
const book = (title, finishedAt, more = {}) => ({ _id: title, title, author: 'A', status: 'read', totalPages: 300, genre: 'Fantasy', finishedAt, ...more });
const books = [
  book('Late', '2026-09-20', { rating: 4, moods: ['Cozy'], sessions: [s(2026, 12, 14), s(2026, 12, 15), s(2026, 12, 16)] }),
  book('Early', '2026-01-05', { rating: 5, moods: ['Cozy'], genre: 'Other' }),
  book('Mid', '2026-09-02', { rating: 3, quotes: [{ text: 'Undated line' }] }),
  book('Old', '2024-05-05', { sessions: [s(2024, 5, 1), s(2024, 5, 2)], quotes: [{ text: 'From before', date: '2024-05-05T12:00:00Z' }] }),
  book('No date', null),
];

describe('year in books', () => {
  it('tells the year in the order it was read', () => {
    const y = yearInBooks(books, 2026, now);
    expect(y.finished.map((b) => b.title)).toEqual(['Early', 'Mid', 'Late']);
    expect(y.favorites.map((b) => b.title)).toEqual(['Early', 'Late']);
    expect(y.busiest.books).toHaveLength(2);
    expect(y.genre).toMatchObject({ label: 'Fantasy' });
    expect(y.mood).toEqual({ label: 'Cozy', count: 2 });
  });
  it('only names a favorite when one book clearly is', () => {
    expect(yearInBooks(books, 2026, now).favorite.title).toBe('Early');
    const tie = [1, 2, 3, 4].map((d) => book(`T${d}`, `2026-02-0${d}`, { rating: 5 }));
    expect(yearInBooks(tie, 2026, now)).toMatchObject({ favorite: null, tied: 4 });
  });
  it('uses that year’s reading days, not today’s streak', () => {
    expect(yearInBooks(books, 2024, now)).toMatchObject({ longestRun: 2, hours: 1 });
    expect(yearInBooks(books, 2026, now).days.size).toBe(3);
  });
  it('picks a line from the right year', () => {
    expect(yearInBooks(books, 2026, now).line.text).toBe('Undated line');
    expect(yearInBooks(books, 2024, now).line.text).toBe('From before');
  });
  it('only offers years with finished books', () => {
    expect(yearsToTell(books, now)).toEqual([2026, 2024]);
    expect(yearsToTell([], now)).toEqual([]);
  });
  it('doesn’t claim a busiest month when there’s a tie or only one book', () => {
    expect(yearInBooks([books[1]], 2026, now).busiest).toBe(null);
    expect(yearInBooks([books[0], books[1]], 2026, now).busiest).toBe(null);
  });
  it('compares the pile to something nearby', () => {
    expect(asTallAs(3)).toBe('');
    expect(asTallAs(64)).toBe('a bit shorter than a kitchen table');
    expect(asTallAs(59)).toBe('a bit taller than the seat of an armchair');
    expect(asTallAs(74)).toBe('about as tall as a kitchen table');
    expect(asTallAs(400)).toBe('taller than a doorway');
  });
  it('starts a conversation with the titles', () => {
    expect(yearQuestion(yearInBooks(books, 2026, now))).toContain('Early (5/5), Mid (3/5), Late (4/5)');
  });
});

describe('the year’s picture', () => {
  it('fits any number of books on its shelves', () => {
    for (const n of [1, 2, 5, 12, 21, 40]) {
      const { rows, perRow, h } = shelveCovers(n, 900, 800);
      expect(rows * perRow).toBeGreaterThanOrEqual(n);
      expect(rows * (h + 62)).toBeLessThanOrEqual(801);
      expect(perRow * h * (2 / 3) + (perRow - 1) * 18).toBeLessThanOrEqual(901);
      expect(h).toBeGreaterThan(60);
    }
  });
});
