import { describe, it, expect } from 'vitest';
import { diaryEntries, byDay, quoteCollection, matches, bookInHand } from './journal';
import { threadMaterial, enoughForThreads, threadsPrompt, parseThreads, liveThreads } from './threads';
import { answerReflection, questionFor } from './reflections';
import { journalToMarkdown } from './exportMd';
import { cleanBook } from './bookShape';
import { mergeLibraries } from './libraryFile';

const at = (d, h = 12) => new Date(2026, 11, d, h).toISOString();
const dune = {
  _id: 'd', title: 'Dune', author: 'Frank Herbert', status: 'reading', updatedAt: at(3), createdAt: at(1),
  journalEntries: [{ date: at(2), text: 'Power is a trap' }, { date: at(10), text: 'Water is everything' }],
  quotes: [{ page: 90, text: 'Second line' }, { page: 8, text: 'Fear is the mind-killer', tags: ['fear'], date: at(10, 20) }],
};
const circe = { _id: 'c', title: 'Circe', author: 'Madeline Miller', status: 'read', updatedAt: at(9), createdAt: at(1), journalEntries: [{ date: at(9), text: 'She chooses exile' }], quotes: [{ page: 3, text: 'A golden cage' }] };
const books = [dune, circe];

describe('journal', () => {
  it('puts everything dated in order, newest first', () => {
    expect(diaryEntries(books).map((e) => e.item.text)).toEqual(['Fear is the mind-killer', 'Water is everything', 'She chooses exile', 'Power is a trap']);
    const [month] = byDay(diaryEntries(books));
    expect(month.days.map((d) => [d.day, d.entries.length])).toEqual([[10, 2], [9, 1], [2, 1]]);
  });
  it('keeps entries without a usable date, at the end', () => {
    const months = byDay(diaryEntries([{ ...circe, journalEntries: [{ date: new Date(0).toISOString(), text: 'old' }, ...circe.journalEntries] }]));
    expect(months.at(-1)).toMatchObject({ label: 'No date' });
  });
  it('collects quotes by book in page order', () => {
    const groups = quoteCollection(books);
    expect(groups.map((g) => g.book.title)).toEqual(['Circe', 'Dune']);
    expect(groups[1].quotes.map((q) => [q.item.page, q.index])).toEqual([[8, 1], [90, 0]]);
  });
  it('searches text, tags and books, needing every word', () => {
    const find = (q) => diaryEntries(books).filter((e) => matches(e, q)).map((e) => e.item.text);
    expect(find('herbert water')).toEqual(['Water is everything']);
    expect(find('#fear')).toEqual(['Fear is the mind-killer']);
    expect(find('herbert exile')).toEqual([]);
  });
  it('offers the book being read to write about', () => {
    expect(bookInHand(books).title).toBe('Dune');
    expect(bookInHand([])).toBe(null);
  });
});

describe('reflections', () => {
  it('keep the question they answered, even when the notes it came from change', () => {
    const answered = answerReflection(dune, 'Still true').answers[0];
    const later = cleanBook({ ...dune, quotes: [], reflection: { answers: [answered] } });
    expect(questionFor(later, later.reflection.answers[0])).toContain('Second line');
  });
});

describe('moving between devices', () => {
  it('replaces an edited entry instead of keeping both versions', () => {
    const phone = { ...dune, updatedAt: at(12), journalEntries: [{ date: at(2), text: 'Power is a trap, edited' }, dune.journalEntries[1]], quotes: [dune.quotes[0], { ...dune.quotes[1], text: 'Fear is the little-death' }] };
    const [merged] = mergeLibraries([dune], [phone]).writes;
    expect(merged.journalEntries.map((e) => e.text)).toEqual(['Power is a trap, edited', 'Water is everything']);
    expect(merged.quotes.map((q) => q.text)).toEqual(['Second line', 'Fear is the little-death']);
  });
});

describe('threads', () => {
  const material = threadMaterial(books);
  it('reads thoughts and quotes from every book', () => {
    expect(material).toHaveLength(6);
    expect(enoughForThreads(material)).toBe(true);
    expect(enoughForThreads(threadMaterial([dune]))).toBe(false);
    expect(threadsPrompt(material)).toContain('1. (their thought, "Dune") Water is everything');
  });
  it('stays within what the AI accepts', () => {
    const big = books.map((b) => ({ ...b, journalEntries: Array.from({ length: 300 }, (_, i) => ({ date: at(1 + (i % 28)), text: `${i} ${'x'.repeat(900)}` })) }));
    expect(threadsPrompt(threadMaterial(big)).length).toBeLessThan(30000);
  });
  it('drops threads that point at nothing real', () => {
    const raw = '**Thread:** Cages and power\nAbout: You notice cages.\nEntries: 1, 3, 99, 3\n---\nThread: Vague\nAbout: Nothing.\nEntries: 42, 43\n---\nnonsense';
    const threads = parseThreads(raw, material);
    expect(threads).toHaveLength(1);
    expect(threads[0]).toMatchObject({ name: 'Cages and power', about: 'You notice cages.' });
    expect(threads[0].refs).toHaveLength(2);
  });
  it('lets go of entries the reader has since deleted', () => {
    const t = [{ name: 'T', about: '', refs: [{ bookId: 'd', kind: 'thought', text: 'Power is a trap' }, { bookId: 'c', kind: 'quote', text: 'A golden cage' }] }];
    expect(liveThreads(t, books)[0].entries).toHaveLength(2);
    expect(liveThreads(t, [{ ...dune, journalEntries: [] }, circe])).toHaveLength(0);
  });
});

describe('saving a copy', () => {
  it('includes thoughts and answers, not only quotes', () => {
    const md = journalToMarkdown([{ ...dune, notes: 'Keep going', reflection: answerReflection(dune, 'Still true') }]);
    for (const part of ['## Dune — Frank Herbert', '> Fear is the mind-killer', 'p.8 · #fear', 'Power is a trap', 'Still true', 'Keep going']) expect(md).toContain(part);
  });
});
