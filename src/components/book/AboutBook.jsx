import { useState } from 'react';
import { GENRE_OPTIONS, normalizeGenre } from '../../lib/genres';
import { MOODS } from '../../lib/moods';
import Section from '../ui/Section';
import Chip from '../ui/Chip';
import BookSummary from './BookSummary';
import SeriesPanel from './SeriesPanel';
import ContentWarnings from './ContentWarnings';

const field = 'block mt-1 bg-surface border border-stone-300 rounded-xl px-3 py-2.5 text-ink focus:outline-none focus:ring-2 focus:ring-brand-400';

/** The About tab: what the book is, how it feels, and its details. */
export default function AboutBook({ book, books, onUpdate, onOpenBook, onPersistCover }) {
  const moods = book.moods || [];
  const known = [book.genre, normalizeGenre(book.genre)].find((g) => GENRE_OPTIONS.includes(g)) || 'Fiction';
  return (
    <div className="space-y-12 max-w-3xl">
      <BookSummary book={book} onUpdate={onUpdate} />
      <Section title="How it feels">
        <div className="flex flex-wrap gap-2">
          {MOODS.map((mood) => {
            const on = moods.includes(mood);
            return (
              <Chip key={mood} active={on} aria-pressed={on} className="py-2" onClick={() => onUpdate({ moods: on ? moods.filter((m) => m !== mood) : [...moods, mood] })}>
                {mood}
              </Chip>
            );
          })}
        </div>
      </Section>
      <SeriesPanel book={book} books={books} onUpdate={onUpdate} onOpenBook={onOpenBook} onPersistCover={onPersistCover} />
      <ContentWarnings book={book} onUpdate={onUpdate} />
      <Section title="Details">
        <div className="flex flex-wrap gap-4">
          <label className="text-sm text-stone-600">
            Genre
            <select value={known} onChange={(e) => onUpdate({ genre: e.target.value })} className={field}>
              {GENRE_OPTIONS.map((g) => <option key={g}>{g}</option>)}
            </select>
          </label>
          <PageCount key={book.totalPages} book={book} onUpdate={onUpdate} />
        </div>
      </Section>
    </div>
  );
}

/** Editions differ, so the page count can be corrected; progress stays within it. */
function PageCount({ book, onUpdate }) {
  const [value, setValue] = useState(String(book.totalPages || ''));
  const save = () => {
    const n = Math.round(Number(value));
    if (!(n >= 1 && n <= 100000)) { setValue(String(book.totalPages || '')); return; }
    if (n === book.totalPages) return;
    const changes = { totalPages: n };
    if (book.status === 'read') changes.currentPage = n;
    else if (book.currentPage > n) changes.currentPage = n;
    onUpdate(changes);
  };
  return (
    <label className="text-sm text-stone-600">
      Pages in your edition
      <input
        type="number"
        inputMode="numeric"
        min="1"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
        className={`${field} w-32`}
      />
    </label>
  );
}
