import { describe, it, expect } from 'vitest';
import { milestones, stillToCome } from './milestones';
import { addWarning, parseWarnings, CW_CATEGORIES } from './contentWarnings';
import { pictureName, questionForCard, wrapText } from './shareCard';

describe('milestones', () => {
  const day = (d) => ({ date: new Date(2026, 9, d, 12).toISOString(), pagesRead: 5 });
  const books = [
    { title: 'A', status: 'read', totalPages: 650, genre: 'Fantasy', rating: 4, sessions: [1, 2, 3, 4, 5, 6, 7, 8].map(day), quotes: [{}, {}] },
    { title: 'B', status: 'reading', totalPages: 300, currentPage: 50, genre: 'Other' },
    { title: 'C', status: 'want_to_read', totalPages: 900, genre: 'Romance' },
  ];
  const by = Object.fromEntries(milestones(books).map((m) => [m.id, m]));
  it('keeps a streak milestone after the streak has ended', () => {
    expect(by.streak7).toMatchObject({ have: 8, reached: true });
  });
  it('counts only what has been read', () => {
    expect(by.marathon.have).toBe(700);
    expect(by.chunky.reached).toBe(true);
    expect(by.eclectic.have).toBe(1);
  });
  it('lists the nearest first', () => {
    const coming = stillToCome(milestones(books));
    expect(coming.every((m) => !m.reached)).toBe(true);
    expect(coming[0].id).toBe('streak30');
    expect(milestones([]).every((m) => m.have === 0 && !m.reached)).toBe(true);
  });
});

describe('content warnings', () => {
  it('adds each warning once, whatever its spelling', () => {
    const list = addWarning([], { name: 'violence', level: 'minor' });
    expect(list).toEqual([{ name: 'Violence', level: 'minor' }]);
    expect(addWarning(list, { name: 'VIOLENCE', level: 'graphic' })).toBe(list);
    expect(parseWarnings('Name: violence\nLevel: graphic').reduce(addWarning, [])).toEqual([{ name: 'Violence', level: 'graphic' }]);
    expect(new Set(CW_CATEGORIES).size).toBe(34);
  });
});

describe('share picture', () => {
  const measure = (s) => [...s].length * 10;
  it('wraps words, and breaks what has no spaces', () => {
    expect(wrapText(measure, 'one two three', 80)).toEqual(['one two', 'three']);
    expect(wrapText(measure, 'ノルウェイの森', 40)).toEqual(['ノルウェ', 'イの森']);
    expect(wrapText(measure, 'a\n\nb', 80)).toEqual(['a', '', 'b']);
  });
  it('names the file in any alphabet', () => {
    expect(pictureName({ title: 'The Hobbit, or There' }, 'quote')).toBe('the-hobbit-or-there-quote.png');
    expect(pictureName({ title: 'موسم الهجرة' }, 'book')).toBe('موسم-الهجرة.png');
  });
  it('keeps the quote a question is about, not its introduction', () => {
    expect(questionForCard('You saved this line:\n\n“Fear”\n\nWhy?')).toBe('“Fear”\nWhy?');
    expect(questionForCard('In one sentence?')).toBe('In one sentence?');
  });
});
