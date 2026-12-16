import { describe, it, expect } from 'vitest';
import { logPage, pace, bookMap } from './progress';
import { elapsed, start, pause } from './timer';
import { readingStats, readingDaysMap, streaks, lastWeek, finishedYears } from './stats';
import { companionPrompt, starters } from './companion';

const now = new Date(2026, 5, 15, 21, 30); // June 15 2026, evening
const at = (daysAgo, h = 21) => new Date(2026, 5, 15 - daysAgo, h).toISOString();

describe('logging a page', () => {
  it('records the session and moves the page', () => {
    const { updates, filled } = logPage({ status: 'reading', startedAt: '2026-06-01', currentPage: 40, totalPages: 200, sessions: [] }, 60, { now });
    expect(updates.currentPage).toBe(60);
    expect(updates.sessions[0]).toMatchObject({ pagesRead: 20, endPage: 60, percent: 10 });
    expect(updates.status).toBeUndefined();
    expect(filled).toEqual([]);
  });
  it('starts an unread book, finishes at the last page, and clamps beyond it', () => {
    expect(logPage({ status: 'want_to_read', totalPages: 200 }, 10, { now }).updates).toMatchObject({ status: 'reading', startedAt: '2026-06-15' });
    expect(logPage({ status: 'want_to_read', totalPages: 200 }, 999, { now }).updates).toMatchObject({
      currentPage: 200, status: 'read', startedAt: '2026-06-15', finishedAt: '2026-06-15',
    });
    expect(logPage({ status: 'reading', startedAt: '2026-06-01', finishedAt: '2025-01-01', totalPages: 200 }, 200, { now }).updates.finishedAt).toBeUndefined();
  });
  it('treats going back as a correction, not as reading', () => {
    const b = { status: 'reading', currentPage: 120, totalPages: 200, sessions: [] };
    expect(logPage(b, 100, { now }).updates).toEqual({ currentPage: 100 });
    expect(logPage(b, 120, { now, minutes: 15 }).updates.sessions[0]).toMatchObject({ pagesRead: 0, minutes: 15 });
  });
  it('can place the bookmark without counting it as today\'s reading', () => {
    const { updates } = logPage({ status: 'want_to_read', totalPages: 300 }, 150, { now, count: false });
    expect(updates).toMatchObject({ currentPage: 150, status: 'reading' });
    expect(updates.sessions).toBeUndefined();
  });
});

describe('pace and the map of a book', () => {
  const book = {
    currentPage: 100, totalPages: 200,
    sessions: [{ date: at(3), endPage: 30, pagesRead: 30 }, { date: at(1), endPage: 60, pagesRead: 30 }, { date: at(1, 22), endPage: 100, pagesRead: 40 }],
    quotes: [{ page: 20, text: 'a' }, { page: 30, text: 'b' }, { page: 0, text: 'no page' }, { page: 900, text: 'other edition' }],
    motifs: [{ name: 'Water', sightings: [{ page: 90, note: 'rain' }] }],
  };
  it('estimates from days of reading, and only with enough of them', () => {
    expect(pace(book)).toEqual({ perDay: 50, daysLeft: 2 });
    expect(pace({ ...book, sessions: book.sessions.slice(0, 1) })).toBeNull();
    expect(pace({ ...book, currentPage: 200 })).toBeNull();
  });
  it('groups nearby pins and keeps everything on the page', () => {
    const m = bookMap(book);
    expect([m.at, m.stops]).toEqual([50, [15, 30]]);
    expect(m.pins.map((p) => [p.at, p.items.length])).toEqual([[10, 2], [45, 1], [100, 1]]);
    expect(m.pins[1].items[0].text).toBe('Water: rain');
  });
});

describe('the reading timer', () => {
  it('counts time that passed while the phone was locked, across pauses', () => {
    let t = start({ banked: 0, startedAt: null }, 1000);
    expect(elapsed(t, 601000)).toBe(600000);
    t = pause(t, 601000);
    expect(elapsed(t, 9e9)).toBe(600000);
    expect(elapsed(start(t, 2000000), 2060000)).toBe(660000);
  });
});

describe('stats', () => {
  const books = [
    { title: 'A', author: 'X', status: 'read', finishedAt: '2026-01-01', totalPages: 100, rating: 4.5, genre: 'Fantasy', sessions: [{ date: at(0), pagesRead: 5, minutes: 60 }, { date: at(1), pagesRead: 5 }] },
    { title: 'B', author: 'X', status: 'read', finishedAt: '2026-06-02', totalPages: 300, rating: 5, genre: 'Fantasy', sessions: [{ date: at(3), pagesRead: 5 }] },
    { title: 'C', author: 'Y', status: 'read', finishedAt: '2024-12-31', totalPages: 200, genre: 'Horror' },
    { title: 'D', author: 'Z', status: 'reading', currentPage: 10, totalPages: 200 },
  ];
  it('groups a year by month and keeps the books', () => {
    const s = readingStats(books, 2026, now);
    expect(s.finished.map((b) => b.title)).toEqual(['B', 'A']);
    expect([s.pages, s.hours, s.averageRating]).toEqual([400, 1, 4.75]);
    expect(s.timeline[0].books[0].title).toBe('A');
    expect(s.timeline).toHaveLength(12);
    expect(s.genres).toEqual([{ label: 'Fantasy', books: expect.arrayContaining([books[0], books[1]]) }]);
    expect(s.ratings.map((r) => r.books.length)).toEqual([1, 1, 0, 0, 0]);
    expect(s.authors.map((a) => a.label)).toEqual(['X']);
  });
  it('shows every year, including empty ones, for all time', () => {
    expect(finishedYears(books, now)).toEqual([2026, 2024]);
    expect(readingStats(books, 'all', now).timeline.map((t) => [t.label, t.books.length])).toEqual([['2024', 1], ['2025', 0], ['2026', 2]]);
  });
  it('counts evening reading on the local day, and keeps a streak alive until tomorrow', () => {
    const days = readingDaysMap(books);
    expect([...days.keys()].sort()).toEqual(['2026-06-12', '2026-06-14', '2026-06-15']);
    expect(streaks(days, now)).toEqual({ current: 2, longest: 2 });
    expect(streaks(days, new Date(2026, 5, 16, 8)).current).toBe(2);
    expect(streaks(days, new Date(2026, 5, 17, 8)).current).toBe(0);
    expect(lastWeek(days, now).map((d) => d.pages > 0)).toEqual([false, false, false, true, false, true, true]);
  });
});

describe('the companion', () => {
  const reading = { title: 'Piranesi', author: 'Susanna Clarke', status: 'reading', currentPage: 50, totalPages: 250, notes: 'SECRET-NOTE', quotes: [{ text: 'a quote' }] };
  const other = { title: 'Dune', author: 'Frank Herbert', status: 'read', rating: 5, notes: 'OTHER-NOTE' };
  const messages = [{ role: 'user', text: 'hello' }];
  it('never sends notes unless that book is being discussed', () => {
    const p = companionPrompt({ books: [reading, other], messages });
    expect(p).toContain('"Dune" by Frank Herbert (finished, rated 5/5)');
    expect(p).not.toMatch(/SECRET-NOTE|OTHER-NOTE|a quote/);
    const q = companionPrompt({ books: [reading, other], book: reading, messages });
    expect(q).toContain('SECRET-NOTE');
    expect(q).not.toContain('OTHER-NOTE');
  });
  it('protects an unfinished book from spoilers', () => {
    expect(companionPrompt({ books: [reading], book: reading, messages })).toMatch(/page 50 of 250 and have NOT finished/);
    expect(companionPrompt({ books: [other], book: other, messages })).toMatch(/may discuss the whole book/);
  });
  it('stays within what the AI function accepts for a huge library and long chat', () => {
    const big = Array.from({ length: 900 }, (_, i) => ({ title: `${'T'.repeat(200)}${i}`, author: 'A'.repeat(200), status: 'read' }));
    const huge = { ...reading, notes: 'n'.repeat(20000), quotes: Array(50).fill({ text: 'q'.repeat(5000), note: 'x'.repeat(5000) }), journalEntries: Array(50).fill({ text: 'j'.repeat(5000) }) };
    const chat = Array(40).fill({ role: 'user', text: 'm'.repeat(9000) });
    expect(companionPrompt({ books: big, book: huge, messages: chat }).length).toBeLessThan(30000);
  });
  it('offers openers that fit', () => {
    expect(starters([], reading)[0]).toBe('Catch me up to page 50');
    expect(starters([], null)).toHaveLength(1);
  });
});
