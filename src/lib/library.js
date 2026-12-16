/**
 * The reader's library, kept entirely on their device in IndexedDB. Nothing
 * here talks to a server, and nobody but the reader can see it.
 *
 * Every function rejects if the browser refuses to save, so the app can say so
 * instead of losing a change silently.
 */
import { newId } from './bookShape';
import { isSameTitle } from './recommendations';
import { mergeLibraries } from './libraryFile';

const DB_NAME = 'booknook-library';
const BOOKS = 'books';
const META = 'meta'; // 'profile', 'chat', 'lastBackupAt', 'beforeImport'

// Looking up a cover isn't the reader changing a book, so it doesn't count as
// a newer version when two devices are merged.
const COSMETIC = new Set(['coverUrl', 'spineColor']);

let opening = null;
function open() {
  opening ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(BOOKS, { keyPath: '_id' });
      req.result.createObjectStore(META);
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => { db.close(); opening = null; };
      db.onclose = () => { opening = null; };
      resolve(db);
    };
    req.onerror = () => reject(req.error);
  }).catch((err) => {
    opening = null;
    throw err;
  });
  return opening;
}

const ask = (req) =>
  new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

/** Run `work` in one transaction; resolves only once it is safely saved. */
async function transact(mode, work) {
  const db = await open();
  const tx = db.transaction([BOOKS, META], mode);
  const saved = new Promise((resolve, reject) => {
    tx.oncomplete = resolve;
    tx.onabort = () => reject(tx.error || new Error('Saving was cancelled.'));
  });
  saved.catch(() => {}); // reported below
  try {
    const result = await work(tx.objectStore(BOOKS), tx.objectStore(META));
    await saved;
    if (mode === 'readwrite') channel?.postMessage('changed');
    return result;
  } catch (err) {
    try { tx.abort(); } catch { /* already finished */ }
    if (err?.name === 'QuotaExceededError') {
      throw new Error('This device is out of storage, so that wasn’t saved.', { cause: err });
    }
    throw err;
  }
}

const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(DB_NAME);
/** Call `fn` when another tab changes the library. Returns an unsubscribe function. */
export function onOtherTabChange(fn) {
  if (!channel) return () => {};
  channel.addEventListener('message', fn);
  return () => channel.removeEventListener('message', fn);
}

const newestFirst = (books) => books.sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0));

export const library = {
  all: () => transact('readonly', async (books) => newestFirst(await ask(books.getAll()))),

  create: (input) =>
    transact('readwrite', async (books) => {
      const title = String(input.title || '').trim();
      const author = String(input.author || '').trim();
      if (!title || !author) throw new Error('A book needs a title and an author.');
      const twin = (await ask(books.getAll())).some((b) => isSameTitle(b, { title, author }));
      if (twin) throw Object.assign(new Error('You already have this book in your library.'), { code: 'duplicate' });
      const now = new Date().toISOString();
      const book = {
        genre: 'Fiction',
        status: 'want_to_read',
        totalPages: 300,
        currentPage: 0,
        moods: [],
        sessions: [],
        journalEntries: [],
        quotes: [],
        ...input,
        title,
        author,
        _id: newId(),
        createdAt: now,
        updatedAt: now,
      };
      await ask(books.add(book));
      return book;
    }),

  // Reads the saved copy inside the transaction, so quick edits (or edits in
  // another tab) build on each other instead of overwriting.
  update: (id, changes) =>
    transact('readwrite', async (books) => {
      const current = await ask(books.get(id));
      if (!current) throw new Error('That book is no longer in your library.');
      const cosmetic = Object.keys(changes).every((k) => COSMETIC.has(k));
      const next = { ...current, ...changes, _id: id, updatedAt: cosmetic ? current.updatedAt : new Date().toISOString() };
      await ask(books.put(next));
      return next;
    }),

  remove: (id) => transact('readwrite', (books) => ask(books.delete(id))),

  profile: () => transact('readonly', async (_, meta) => (await ask(meta.get('profile'))) || null),
  saveProfile: (changes) =>
    transact('readwrite', async (_, meta) => {
      const next = { ...((await ask(meta.get('profile'))) || {}), ...changes };
      next.shelfDecor = (next.shelfDecor || []).map((d) => (d._id ? d : { ...d, _id: newId() }));
      await ask(meta.put(next, 'profile'));
      return next;
    }),

  /** The companion chat: { messages, bookId }. Kept on this device like everything else. */
  chat: () => transact('readonly', async (_, meta) => (await ask(meta.get('chat'))) || { messages: [], bookId: null }),
  saveChat: (chat) => transact('readwrite', (_, meta) => ask(meta.put(chat, 'chat'))),

  lastBackupAt: () => transact('readonly', async (_, meta) => (await ask(meta.get('lastBackupAt'))) || null),
  markBackedUp: () => transact('readwrite', (_, meta) => ask(meta.put(new Date().toISOString(), 'lastBackupAt'))),

  /** Merge a library file in, remembering the books as they were for undoImport. */
  importBooks: (incoming) =>
    transact('readwrite', async (books, meta) => {
      const before = await ask(books.getAll());
      const { writes, added, updated } = mergeLibraries(before, incoming);
      if (writes.length) await ask(meta.put(before, 'beforeImport'));
      for (const b of writes) await ask(books.put(b));
      return { added, updated };
    }),
  undoImport: () =>
    transact('readwrite', async (books, meta) => {
      const before = await ask(meta.get('beforeImport'));
      if (!before) return;
      await ask(books.clear());
      for (const b of before) await ask(books.put(b));
      await ask(meta.delete('beforeImport'));
    }),

  /**
   * Erase everything BookNook keeps on this device: the library and profile, and
   * what's saved beside them, such as the covers list (which names the books),
   * timers and settings.
   */
  eraseAll: async () => {
    await transact('readwrite', async (books, meta) => {
      await ask(books.clear());
      await ask(meta.clear());
    });
    const beside = globalThis.localStorage;
    if (beside) Object.keys(beside).filter((key) => /^booknook[._]/.test(key)).forEach((key) => beside.removeItem(key));
  },
};

// --- Moving over from the old guest mode, which used localStorage ---
const OLD_BOOKS = 'booknook_guest_books';
const OLD_PROFILE = 'booknook_guest_profile';

/** Bring over anything guest mode saved. The old copy goes only after the new one is safe. */
export async function adoptOldGuestLibrary() {
  const read = (key) => {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch {
      return null;
    }
  };
  const oldBooks = read(OLD_BOOKS);
  const oldProfile = read(OLD_PROFILE);
  if (Array.isArray(oldBooks) && oldBooks.length) {
    await transact('readwrite', async (books) => {
      const have = new Set(await ask(books.getAllKeys()));
      for (const b of oldBooks) if (b?._id && b.title && !have.has(b._id)) await ask(books.put(b));
    });
  }
  if (oldProfile && !(await library.profile())) {
    await library.saveProfile({ ...oldProfile, started: true });
  }
  [OLD_BOOKS, OLD_PROFILE, 'booknook_guest', 'booknook_token'].forEach((k) => localStorage.removeItem(k));
}

/** Ask the browser not to clear the library when the device runs low on space. */
export async function protectStorage() {
  try {
    return (await navigator.storage?.persist?.()) === true;
  } catch {
    return false;
  }
}
