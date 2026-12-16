/**
 * Book search.
 *
 * Open Library comes first: it needs no key and has no shared daily quota, it
 * matches half-typed titles, and it knows a book's editions. Google Books is
 * the backup for anything Open Library doesn't have or when it can't be reached.
 *
 * Every result is { id, work, title, author, totalPages, coverUrl, genre, year },
 * with 0 or '' for anything the catalog doesn't know.
 */
import { GENRE_OPTIONS, normalizeGenre } from './genres';
import { isSameTitle, normalizeTitle } from './recommendations';

const OPEN_LIBRARY = 'https://openlibrary.org';
const coverById = (id) => (id > 0 ? `https://covers.openlibrary.org/b/id/${id}-M.jpg` : '');
const UNKNOWN_AUTHOR = 'Unknown Author';

/**
 * What to ask Open Library for. The last word is looked up both as it is and as
 * the start of a longer word, so a title is found while it's being typed. It
 * needs both: "towers*" alone misses "The Two Towers", which is indexed under
 * "tower". Numbers are left alone, because "1984*" ranks badly.
 */
export function toQuery(text) {
  const isbn = text.replace(/[\s-]/g, '').toUpperCase();
  if (/^(\d{13}|\d{9}[\dX])$/.test(isbn)) return `isbn:${isbn}`;
  // Punctuation and capitalized AND/OR/NOT would be read as search commands.
  const words = text.toLowerCase().replace(/[:"()[\]{}^~?*!/\\+&|]/g, ' ').replace(/(^|\s)-+/g, ' ').trim().replace(/\s+/g, ' ');
  return words.replace(/(?<=^|\s)\p{L}{3,}$/u, '($& OR $&*)');
}

const FICTION = new Set(['Fantasy', 'Science Fiction', 'Mystery & Thriller', 'Romance', 'Historical', 'Horror', 'Young Adult', "Children's", 'Comics & Graphic Novels', 'Poetry']);

/**
 * The genre a book's catalog subjects point to, or '' if none do.
 *
 * Subjects pile up from every library that ever filed the book, so a novel needs
 * more than a stray mention to be filed as something narrower than Fiction:
 * Beloved has 12 "fiction" subjects and 2 about crime. Classics also collect
 * "juvenile fiction" from their school editions, so that has to be nearly as
 * common as "fiction" itself.
 */
export function genreOf(subjects = []) {
  const votes = new Map();
  for (const s of subjects) {
    const g = normalizeGenre(s);
    if (GENRE_OPTIONS.includes(g) && g !== 'Other') votes.set(g, (votes.get(g) || 0) + 1);
  }
  const fiction = votes.get('Fiction') || 0;
  votes.delete('Fiction');
  const ranked = [...votes]
    .filter(([g, n]) => !fiction || (FICTION.has(g) && n >= fiction * (g === "Children's" ? 0.6 : 0.25)))
    .sort((x, y) => y[1] - x[1]);
  return ranked[0]?.[0] || (fiction ? 'Fiction' : '');
}

/** One entry per book, filling gaps (a cover, a page count) from its duplicates. */
export function mergeSameBooks(results) {
  const kept = [];
  for (const r of results) {
    const twin = kept.find((k) => isSameTitle(k, r));
    if (!twin) kept.push({ ...r });
    else for (const k of ['work', 'coverUrl', 'totalPages', 'genre', 'year']) twin[k] ||= r[k];
  }
  return kept;
}

/**
 * The exact title, then titles that begin with or contain what was typed, then the
 * rest in the catalog's own order (which favors famous books over exact ones).
 */
export function closestFirst(results, text) {
  const typed = normalizeTitle(text);
  const rank = ({ title }) => {
    const t = normalizeTitle(title);
    return !typed ? 3 : t === typed ? 0 : t.startsWith(typed) ? 1 : ` ${t}`.includes(` ${typed}`) ? 2 : 3;
  };
  return [...results].sort((a, b) => rank(a) - rank(b));
}

async function getJson(url, signal) {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Search answered ${res.status}`);
  return res.json();
}

async function searchOpenLibrary(query, signal) {
  const params = new URLSearchParams({ q: toQuery(query), limit: '24', fields: 'key,title,author_name,number_of_pages_median,cover_i,subject,first_publish_year' });
  const { docs = [] } = await getJson(`${OPEN_LIBRARY}/search.json?${params}`, signal);
  return docs.filter((d) => d.title).map((d) => ({
    id: d.key,
    work: d.key,
    title: d.title,
    author: d.author_name?.slice(0, 3).join(', ') || UNKNOWN_AUTHOR,
    totalPages: d.number_of_pages_median || 0,
    coverUrl: coverById(d.cover_i),
    genre: genreOf(d.subject),
    year: d.first_publish_year || 0,
  }));
}

async function searchGoogle(query, signal) {
  const q = toQuery(query);
  const params = new URLSearchParams({ printType: 'books', maxResults: '20', q: q.startsWith('isbn:') ? q : query });
  const data = await getJson(`https://www.googleapis.com/books/v1/volumes?${params}`, signal);
  return (data.items || []).map(({ id, volumeInfo: v = {} }) => v.title && {
    id,
    work: '',
    title: v.title,
    author: v.authors?.slice(0, 3).join(', ') || UNKNOWN_AUTHOR,
    totalPages: v.pageCount || 0,
    // Google's cover links come back as http with a page-curl drawn on.
    coverUrl: (v.imageLinks?.thumbnail || v.imageLinks?.smallThumbnail || '').replace(/^http:/, 'https:').replace('&edge=curl', ''),
    genre: genreOf(v.categories),
    year: parseInt(v.publishedDate, 10) || 0,
  }).filter(Boolean);
}

/**
 * Search by title, author or ISBN. Throws only when neither catalog can be
 * reached, so a real outage never looks like "no such book".
 */
export async function searchBooks(query, { signal } = {}) {
  const text = (query || '').trim();
  if (text.length < 3) return [];
  let failed = null;
  for (const search of [searchOpenLibrary, searchGoogle]) {
    try {
      const found = closestFirst(mergeSameBooks(await search(text, signal)), text);
      if (found.length) return found;
    } catch (err) {
      if (signal?.aborted) throw err;
      failed ??= { search, err };
    }
  }
  if (failed?.search === searchOpenLibrary) throw new Error('Book search can’t be reached right now.', { cause: failed.err });
  return [];
}

const LANGUAGES = { en: 'eng', es: 'spa', fr: 'fre', de: 'ger', it: 'ita', pt: 'por', nl: 'dut', ar: 'ara', tr: 'tur', ru: 'rus', ja: 'jpn', zh: 'chi', ko: 'kor', pl: 'pol', sv: 'swe', hi: 'hin' };

/** A book's editions that have a cover, the reader's language first. */
export async function findEditions(work, language = globalThis.navigator?.language || 'en') {
  const { entries = [] } = await getJson(`${OPEN_LIBRARY}${work}/editions.json?limit=300`);
  const mine = `/languages/${LANGUAGES[language.slice(0, 2)] || 'eng'}`;
  const rank = (e) => (e.languages?.some((l) => l.key === mine) ? 0 : e.languages?.length ? 2 : 1);
  return entries
    .filter((e) => e.covers?.[0] > 0)
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, 40)
    .map((e) => ({
      id: e.key,
      coverUrl: coverById(e.covers[0]),
      totalPages: e.number_of_pages || 0,
      label: [e.publishers?.[0], /\d{4}/.exec(e.publish_date || '')?.[0]].filter(Boolean).join(', '),
    }));
}
