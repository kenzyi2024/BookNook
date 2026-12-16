import { describe, it, expect } from 'vitest';
import { toQuery, genreOf, mergeSameBooks, closestFirst } from './bookSearch';
import { isSameTitle, normalizeTitle } from './recommendations';
import { newBook, placeProblem } from './newBook';
import { readingStats } from './stats';

describe('book search', () => {
  it('finds a book while its title is still being typed', () => {
    expect(toQuery('Song of Achil')).toBe('song of (achil OR achil*)');
    expect(toQuery('what if?')).toBe('what if');
    expect(toQuery('Dune: part (two)')).toBe('dune part (two OR two*)');
    expect(toQuery('love AND war')).toBe('love and (war OR war*)');
  });
  it('leaves numbers alone and recognizes an ISBN', () => {
    expect(toQuery('1984')).toBe('1984');
    expect(toQuery('Catch-22')).toBe('catch-22');
    expect(toQuery('978-0-441-17271-9')).toBe('isbn:9780441172719');
    expect(toQuery('0-8044-2957-X')).toBe('isbn:080442957X');
  });
  it('picks a genre from messy subjects', () => {
    expect(genreOf(['Dune (Imaginary place)', 'Fiction', 'Fiction, science fiction, general', 'Science fiction'])).toBe('Science Fiction');
    expect(genreOf(['African American History', 'History', 'Fiction', 'Reading Level-Grade 9'])).toBe('Fiction');
    expect(genreOf(['Civilization', 'Human beings', 'World history', 'History'])).toBe('History');
    expect(genreOf([...Array(12).fill('Fiction'), 'Murder mystery', 'Crime'])).toBe('Fiction');
    expect(genreOf([...Array(13).fill('Fiction'), ...Array(7).fill('Juvenile literature')])).toBe('Fiction');
    expect(genreOf([])).toBe('');
  });
  it('puts titles that match what was typed first', () => {
    const t = (text, ...titles) => closestFirst(titles.map((title) => ({ title })), text).map((r) => r.title);
    expect(t('the two tow', 'A Tale of Two Cities', 'LOTR: The Two Towers', 'The Two Towers')).toEqual(['The Two Towers', 'LOTR: The Two Towers', 'A Tale of Two Cities']);
    expect(t('sapiens', 'Homo Sapiens', 'Sapiens sapiens', 'Sapiens')).toEqual(['Sapiens', 'Sapiens sapiens', 'Homo Sapiens']);
    expect(t('toni morrison', 'Beloved', 'Sula')).toEqual(['Beloved', 'Sula']);
  });
  it('shows one book once, but never hides a different one', () => {
    const r = mergeSameBooks([
      { title: 'The Two Towers', author: 'J.R.R. Tolkien', coverUrl: '', totalPages: 0 },
      { title: 'The Two Towers [1/2]', author: 'J. R. R. Tolkien', coverUrl: 'https://c/1.jpg', totalPages: 358 },
      { title: 'The Two Towers', author: 'Matt Forbeck', coverUrl: '', totalPages: 128 },
      { title: 'The Lord of the Rings: The Return of the King', author: 'J.R.R. Tolkien', coverUrl: '', totalPages: 1 },
      { title: 'The Lord of the Rings: The Two Towers', author: 'J.R.R. Tolkien', coverUrl: '', totalPages: 1 },
    ]);
    expect(r).toHaveLength(4);
    expect(r[0]).toMatchObject({ title: 'The Two Towers', coverUrl: 'https://c/1.jpg', totalPages: 358 });
  });
});

describe('same book check', () => {
  it('tells titles in other alphabets apart', () => {
    expect(normalizeTitle('ノルウェイの森')).not.toBe('');
    expect(isSameTitle({ title: 'موسم الهجرة إلى الشمال', author: 'الطيب صالح' }, { title: 'أولاد حارتنا', author: 'نجيب محفوظ' })).toBe(false);
    expect(isSameTitle({ title: 'أولاد حارتنا', author: 'نجيب محفوظ' }, { title: 'أولاد حارتنا', author: 'نجيب محفوظ' })).toBe(true);
    expect(isSameTitle({ title: 'Cien años de soledad', author: 'X' }, { title: 'Cien Anos de Soledad', author: 'X' })).toBe(true);
  });
});

describe('a new book', () => {
  const base = { title: ' Dune ', author: 'Frank Herbert', genre: 'Science Fiction', pages: '412', page: '', startedAt: '2026-12-01', finishedAt: '', rating: 0, coverUrl: '', coverColor: 'bg-red-800' };
  it('keeps only what fits the shelf it goes on', () => {
    expect(newBook({ ...base, status: 'want_to_read', page: '50', rating: 4 })).toMatchObject({ title: 'Dune', currentPage: 0, rating: null, startedAt: null, finishedAt: null });
    expect(newBook({ ...base, status: 'reading', page: '50' })).toMatchObject({ currentPage: 50, startedAt: '2026-12-01', finishedAt: null });
    expect(newBook({ ...base, status: 'read', finishedAt: '2019-06-01', rating: 4.5 })).toMatchObject({ currentPage: 412, finishedAt: '2019-06-01', rating: 4.5, startedAt: null });
    expect(newBook({ ...base, status: 'dnf', page: '90' })).toMatchObject({ currentPage: 90, finishedAt: null });
  });
  it('explains what is wrong before saving', () => {
    const today = '2026-12-16';
    expect(placeProblem({ ...base, status: 'reading', page: '500' }, today)).toMatch(/412/);
    expect(placeProblem({ ...base, status: 'read', finishedAt: '2027-01-01' }, today)).toMatch(/future/);
    expect(placeProblem({ ...base, title: ' ', status: 'read' }, today)).toMatch(/title/);
    expect(placeProblem({ ...base, pages: '', status: 'reading', page: '290' }, today)).toBe('');
    expect(placeProblem({ ...base, pages: '', status: 'reading', page: '350' }, today)).toMatch(/how many pages/i);
    expect(placeProblem({ ...base, status: 'want_to_read' }, today)).toBe('');
  });
});

describe('a finished book with no date', () => {
  it('counts toward all time, not the year it was last edited', () => {
    const b = { title: 'Old', author: 'A', status: 'read', updatedAt: '2026-12-16T12:00:00Z', totalPages: 100, genre: 'Fiction' };
    const now = new Date(2026, 11, 16);
    expect(readingStats([b], 2026, now).finished).toHaveLength(0);
    const all = readingStats([b], 'all', now);
    expect(all.finished).toHaveLength(1);
    expect(all.undated).toBe(1);
  });
});
