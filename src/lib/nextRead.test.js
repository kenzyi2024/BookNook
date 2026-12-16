import { describe, it, expect } from 'vitest';
import { addNotForMe, alreadyWaiting, checkSuggestion, nextReadPrompt, openers } from './nextRead';
import { fetchRecommendations, titlesToAvoid } from './recommendations';

const books = [
  { title: 'Dune', author: 'Frank Herbert', status: 'read', rating: 5, notes: 'SECRET NOTE', quotes: [{ text: 'SECRET QUOTE' }] },
  { title: 'Ulysses', author: 'James Joyce', status: 'dnf' },
  { title: 'Emma', author: 'Jane Austen', status: 'read', rating: 2 },
  { title: 'Piranesi', author: 'Susanna Clarke', status: 'want_to_read' },
];
const ask = (more) => nextReadPrompt({ query: 'a quiet mystery', books, count: 6, seed: 'x', ...more });

describe('asking for a next book', () => {
  it('tells the AI what the reader loved and gave up on, but never their notes', () => {
    const p = ask();
    expect(p).toContain('Books they loved: "Dune" by Frank Herbert (5/5)');
    expect(p).toMatch(/gave up on or rated low: "Ulysses".*"Emma"/);
    expect(p).toContain('"Piranesi"');
    expect(p).not.toContain('SECRET');
  });
  it('always fits in one request', () => {
    const many = Array.from({ length: 3000 }, (_, i) => ({ title: `A fairly ordinary book title number ${i}`, author: 'Some Author Name', status: ['read', 'want_to_read', 'dnf'][i % 3], rating: 5 }));
    expect(ask({ books: many, avoid: titlesToAvoid(many) }).length).toBeLessThan(28000);
  });
  it('offers openers only from books that were loved', () => {
    expect(openers(books)[0].label).toBe('Something like Dune');
    expect(openers(books).filter((o) => o.label.startsWith('Something like'))).toHaveLength(1);
  });
});

describe('books already waiting', () => {
  it('only counts unread books that really are on the shelf', () => {
    const raw = 'Already have: Piranesi | A quiet, strange house\n**Already have:** Dune | you read it\nAlready have: Made Up | nope\nTitle: X';
    expect(alreadyWaiting(raw, books).map((x) => [x.book.title, x.why])).toEqual([['Piranesi', 'A quiet, strange house']]);
  });
});

describe('checking a suggestion', () => {
  const idea = { title: 'The Thursday Murder Club', author: 'Richard Osman', totalPages: 999, genre: 'cozy crime', blurb: 'why' };
  const search = async () => [{ title: 'The Thursday Murder Club', author: 'Richard Osman', totalPages: 382, coverUrl: 'https://c/1.jpg', genre: '' }];
  it('takes the facts from the catalog, not the AI', async () => {
    expect(await checkSuggestion(idea, { search })).toMatchObject({ totalPages: 382, coverUrl: 'https://c/1.jpg', genre: 'Mystery & Thriller', blurb: 'why' });
  });
  it('drops books that don’t exist or are the wrong length', async () => {
    expect(await checkSuggestion({ ...idea, title: 'Invented' }, { search })).toBe(null);
    expect(await checkSuggestion(idea, { search, length: 'short' })).toBe(null);
    expect(await checkSuggestion(idea, { search, length: 'long' })).toBe(null);
  });
  it('keeps it, marked, when the catalog can’t be reached', async () => {
    expect(await checkSuggestion(idea, { search: async () => { throw new Error('down'); } })).toMatchObject({ unchecked: true, totalPages: 0 });
  });
  it('asks again when checking leaves too few', async () => {
    const answers = ['Title: Real One\nAuthor: A\n---\nTitle: Invented\nAuthor: B', 'Title: Real Two\nAuthor: C'];
    const got = await fetchRecommendations({ generate: async () => answers.shift(), buildPrompt: () => '', want: 2, check: async (i) => (i.title === 'Invented' ? null : i) });
    expect(got.map((g) => g.title)).toEqual(['Real One', 'Real Two']);
  });
});

it('remembers what isn’t for the reader, once each', () => {
  const list = addNotForMe(addNotForMe([], books[0]), { title: 'DUNE', author: 'Herbert, Frank' });
  expect(list).toEqual([{ title: 'DUNE', author: 'Herbert, Frank' }]);
});
