/**
 * Finding the reader's next book: what the AI is told, and checking what it says.
 *
 * Privacy: this decides what leaves the device for a search. That's the request,
 * and titles, authors and ratings from the shelf. Never notes, quotes or thoughts.
 */
import { searchBooks } from './bookSearch';
import { SUGGEST_FORMAT } from './aiBooks';
import { GENRE_OPTIONS, normalizeGenre } from './genres';
import { coreTitle, isSameBook, normalizeTitle } from './recommendations';

const named = (b) => `"${b.title}" by ${b.author}${b.rating ? ` (${b.rating}/5)` : ''}`;
const byRating = (a, b) => (b.rating || 0) - (a.rating || 0);

/** Books that say something about the reader's taste. */
export function taste(books) {
  return {
    loved: books.filter((b) => b.rating >= 4).sort(byRating).slice(0, 25),
    disliked: books.filter((b) => b.status === 'dnf' || (b.rating > 0 && b.rating <= 2)).slice(0, 12),
    waiting: books.filter((b) => b.status === 'want_to_read').slice(0, 60),
  };
}

const LENGTHS = { short: 'They want something short: under 300 pages.', long: 'They want something long: over 500 pages.' };

export function nextReadPrompt({ query, length = 'any', genre = 'any', books, avoid = [], count, seed }) {
  const { loved, disliked, waiting } = taste(books);
  const list = (items) => items.map(named).join('; ');
  return [
    `A reader is looking for their next book. Their request: """${query}"""`,
    LENGTHS[length],
    genre !== 'any' && `Keep to this genre: ${genre}.`,
    loved.length && `Books they loved: ${list(loved)}.`,
    disliked.length && `Books they gave up on or rated low: ${list(disliked)}.`,
    waiting.length && `Unread books already on their shelf: ${list(waiting)}.`,
    waiting.length && 'If one or two of those unread books clearly suit the request, start with a line for each, exactly like this, and otherwise leave these lines out:\nAlready have: <exact title> | <why it suits the request, max 16 words>',
    `Then recommend ${count} real, published books that suit the request. The request comes first; use their taste to choose between good fits. Vary the authors. Leave out any book you aren't sure exists. (Variety seed ${seed}.)`,
    avoid.length && `Do not recommend any of these: ${avoid.map((t) => `"${t}"`).join(', ')}.`,
    SUGGEST_FORMAT,
  ].filter(Boolean).join('\n\n');
}

/** The unread books on the shelf the AI pointed out, with its reason. Others are ignored. */
export function alreadyWaiting(raw, books) {
  const out = [];
  for (const [, title, why] of String(raw || '').matchAll(/^\W*Already have\W*:\W*(.+?)\W*\|\s*(.+)$/gim)) {
    const book = books.find((b) => b.status === 'want_to_read' && normalizeTitle(b.title) === normalizeTitle(title));
    if (book && !out.some((x) => x.book === book)) out.push({ book, why: why.trim() });
  }
  return out.slice(0, 2);
}

/**
 * Look a suggestion up in the catalog. Returns it with the catalog's cover, page
 * count and genre, or null if there's no such book or it isn't the length asked
 * for. If the catalog can't be reached it's kept, marked `unchecked`.
 */
export async function checkSuggestion(idea, { length = 'any', search = searchBooks } = {}) {
  let found;
  try {
    found = (await search(`${coreTitle(idea.title)} ${idea.author}`)).find((f) => isSameBook(f, idea));
  } catch {
    return { ...idea, totalPages: 0, coverUrl: '', genre: knownGenre(idea.genre), unchecked: true };
  }
  if (!found) return null;
  const pages = found.totalPages;
  if (pages && ((length === 'short' && pages > 350) || (length === 'long' && pages < 400))) return null;
  return { ...idea, title: found.title, author: found.author, totalPages: pages, coverUrl: found.coverUrl, genre: found.genre || knownGenre(idea.genre) };
}

function knownGenre(raw) {
  const g = GENRE_OPTIONS.includes(raw) ? raw : normalizeGenre(raw);
  return GENRE_OPTIONS.includes(g) ? g : 'Other';
}

/** Ways to start, from what the reader loved and a few moods. */
export function openers(books) {
  const loved = books.filter((b) => b.rating >= 4 && b.status === 'read').sort(byRating).slice(0, 3);
  return [
    ...loved.map((b) => ({ label: `Something like ${b.title}`, query: `Something like "${b.title}" by ${b.author}` })),
    ...['Cozy and comforting', 'A twisty thriller', 'Beautiful writing', 'Short and gripping', 'An underrated gem', 'Something to make me cry'].map((m) => ({ label: m, query: m })),
    { label: 'Surprise me', query: loved.length ? 'Surprise me with something outside what I usually read, that I might still love' : 'Surprise me with something wonderful' },
  ];
}

/** "Not for me", remembered. The oldest are let go so the list can't grow forever. */
export const addNotForMe = (list = [], { title, author }) => [...list.filter((x) => !isSameBook(x, { title, author })), { title, author }].slice(-200);
