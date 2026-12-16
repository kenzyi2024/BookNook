import { describe, it, expect, vi, afterEach } from 'vitest';
import { moveInPlan, monthName, monthsToChoose, planShelves, usualMonth } from './plan';
import { addDecor, moveDecor, placeOf } from './decor';
import { sortBooks } from './sortBooks';

const now = new Date(2026, 11, 16);
const b = (id, tbrMonth = '', tbrRank = null, more = {}) => ({ _id: id, title: id, author: 'A', status: 'want_to_read', totalPages: 100, tbrMonth, tbrRank, createdAt: '2026-01-01', ...more });
const ids = (shelf) => shelf.books.map((x) => x._id);
const apply = (books, updates) => books.map((x) => ({ ...x, ...(updates.find((u) => u.id === x._id) || {}) }));

describe('the reading plan', () => {
  const books = [b('a', '2026-12', 1), b('c', '2026-12', 0), b('old', '2026-10', 0), b('far', '2027-06', 0), b('free'), b('read', '2026-12', 2, { status: 'read' })];
  it('shows three months, anything left over, later months in use, and someday', () => {
    const shelves = planShelves(books, now);
    expect(shelves.map((s) => s.key)).toEqual(['past', '2026-12', '2027-01', '2027-02', '2027-06', '']);
    expect(ids(shelves[1])).toEqual(['c', 'a']);
    expect(shelves[1].pages).toBe(200);
    expect(monthName('2027-01', now)).toContain('2027');
    expect(monthsToChoose(now)).toHaveLength(7);
  });
  it('moves a book between months and within one, saving only what changed', () => {
    const moved = moveInPlan(books, 'free', '2026-12', 1, now);
    expect(moved).toEqual([{ id: 'free', tbrMonth: '2026-12', tbrRank: 1 }, { id: 'a', tbrMonth: '2026-12', tbrRank: 2 }]);
    expect(ids(planShelves(apply(books, moved), now)[1])).toEqual(['c', 'free', 'a']);
    expect(moveInPlan(books, 'c', '2026-12', 0, now)).toEqual([]);
    expect(moveInPlan(books, 'old', '', undefined, now).find((u) => u.id === 'old').tbrMonth).toBe('');
  });
  it('orders by month before rank, so this month comes before later ones', () => {
    expect(sortBooks(books.filter((x) => x.status === 'want_to_read'), 'tbr').map((x) => x._id)).toEqual(['old', 'c', 'a', 'far', 'free']);
  });
  it('knows a usual month only when there is enough logged', () => {
    const s = (d) => ({ date: new Date(2026, 11, d, 12).toISOString(), pagesRead: 90 });
    expect(usualMonth([{ ...books[0], sessions: [1, 2, 3, 4, 5].map(s) }], now)).toBe(150);
    expect(usualMonth([{ ...books[0], sessions: [1, 2].map(s) }], now)).toBe(null);
  });
});

describe('decorations', () => {
  it('land where they can be seen and stay on the shelf', () => {
    const list = addDecor([], { type: 'plant', variant: 'candle' }, 30);
    expect(list[0].position).toBe(2);
    expect(list[0]._id).toBeTruthy();
    expect(moveDecor(list, list[0]._id, 99, 30)[0].position).toBe(30);
    expect(placeOf({ position: 30 }, 4)).toBe(4);
  });
});

describe('background sound', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); vi.resetModules(); });
  it('only ever plays one sound, starts it at once, and can stop by itself', async () => {
    vi.useFakeTimers();
    const made = [];
    vi.stubGlobal('Audio', class { constructor(url) { this.url = url; this.volume = 1; this.paused = true; made.push(this); } play() { this.paused = false; return Promise.resolve(); } pause() { this.paused = true; } });
    vi.stubGlobal('navigator', { onLine: true });
    const { sound } = await import('./sound');
    sound.play('rain');
    expect(made[0].paused).toBe(false);
    sound.play('ocean');
    expect(made.filter((a) => !a.paused).map((a) => a.url)).toEqual(['/sounds/ocean.mp3']);
    sound.setMinutes(30);
    vi.advanceTimersByTime(30 * 60000 + 1);
    expect(made.every((a) => a.paused)).toBe(true);
  });
});
