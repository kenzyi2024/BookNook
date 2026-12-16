/**
 * The library file: how a reader backs up their books or moves them between
 * their phone and laptop. Plain JSON with every book, note, quote and date.
 *
 * Reading a file in merges it with the books already on the device:
 *  - books only in the file are added
 *  - for a book on both sides, the most recently changed version wins, and
 *    reading sessions, journal entries and quotes from both are kept
 *  - nothing is ever removed
 */
import { cleanBook } from './bookShape';
import { normalizeTitle, authorsCompatible } from './recommendations';

const FORMAT = 'booknook-library';
const VERSION = 1;

export const libraryToJson = (books, profile = {}, now = new Date()) =>
  JSON.stringify({ format: FORMAT, version: VERSION, exportedAt: now.toISOString(), profile, books }, null, 2);

/** Read a library file into `{ books, profile }`. Throws a readable error when it isn't one. */
export function parseLibrary(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('That file isn’t a BookNook library.');
  }
  if (data?.format !== FORMAT || !Array.isArray(data.books)) throw new Error('That file isn’t a BookNook library.');
  if (data.version > VERSION) throw new Error('That file was made by a newer version of BookNook. Please update first.');
  const p = data.profile && typeof data.profile === 'object' ? data.profile : {};
  const str = (v) => (typeof v === 'string' ? v : '');
  return {
    books: data.books.map(cleanBook).filter(Boolean),
    profile: {
      name: str(p.name),
      theme: str(p.theme),
      profilePicture: str(p.profilePicture).startsWith('data:image/') ? p.profilePicture : '',
      shelfDecor: Array.isArray(p.shelfDecor) ? p.shelfDecor.filter((d) => d && typeof d === 'object') : [],
    },
  };
}

// What makes two list items "the same" when both devices have them. The moment
// something was written identifies it, so an entry edited on one device replaces
// the other's copy. Undated ones can only be told apart by what they say.
const written = (x, otherwise) => (Date.parse(x.date) > 0 ? x.date : otherwise);
const LIST_KEYS = {
  sessions: (s) => `${s.date}|${s.endPage}`,
  journalEntries: (e) => written(e, e.text),
  quotes: (q) => written(q, `${q.page}|${q.text}`),
};

function mergeBook(mine, theirs) {
  const theirsIsNewer = Date.parse(theirs.updatedAt) > Date.parse(mine.updatedAt);
  const [newer, older] = theirsIsNewer ? [theirs, mine] : [mine, theirs];
  const merged = { ...newer, _id: mine._id, createdAt: mine.createdAt };
  for (const [field, keyOf] of Object.entries(LIST_KEYS)) {
    const kept = newer[field] || [];
    const have = new Set(kept.map(keyOf));
    merged[field] = [...kept, ...(older[field] || []).filter((x) => !have.has(keyOf(x)))];
  }
  return merged;
}

const stable = (b) => JSON.stringify(Object.entries(b).sort(([x], [y]) => (x < y ? -1 : 1)));

/**
 * Work out what reading in `incoming` would change. Pure: returns the books to
 * write plus counts, and leaves saving to the caller.
 */
export function mergeLibraries(current, incoming) {
  const byId = new Map(current.map((b) => [b._id, b]));
  const byTitle = new Map();
  const index = (b) => {
    const key = normalizeTitle(b.title);
    byTitle.set(key, [...(byTitle.get(key) || []).filter((x) => x !== b._id), b._id]);
  };
  current.forEach(index);

  const writes = new Map();
  const added = new Set();
  const updated = new Set();
  for (const theirs of incoming) {
    const twin = (byTitle.get(normalizeTitle(theirs.title)) || []).find((id) =>
      authorsCompatible(byId.get(id).author, theirs.author)
    );
    const mine = byId.get(theirs._id) || byId.get(twin);
    const next = mine ? mergeBook(mine, theirs) : theirs;
    if (mine && stable(cleanBook(mine)) === stable(cleanBook(next))) continue;
    if (!mine) added.add(next._id);
    else if (!added.has(next._id)) updated.add(next._id);
    byId.set(next._id, next);
    index(next);
    writes.set(next._id, next);
  }
  return { writes: [...writes.values()], added: added.size, updated: updated.size };
}

const fileName = () => `booknook-library-${new Date().toISOString().slice(0, 10)}.json`;

function download(json) {
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName();
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/** Can this device hand files to its share sheet (AirDrop, Messages, Files…)? */
export function canShareFiles() {
  try {
    return navigator.canShare?.({ files: [new File(['{}'], 'x.json', { type: 'application/json' })] }) === true;
  } catch {
    return false;
  }
}

/**
 * Save or send the library. Uses the share sheet when asked to and available,
 * otherwise downloads the file. Returns false if the reader cancelled.
 */
export async function exportLibrary(books, profile, { share = false } = {}) {
  const json = libraryToJson(books, profile);
  if (!share || !canShareFiles()) {
    download(json);
    return true;
  }
  try {
    await navigator.share({ files: [new File([json], fileName(), { type: 'application/json' })] });
    return true;
  } catch (err) {
    if (err.name === 'AbortError') return false;
    download(json);
    return true;
  }
}
