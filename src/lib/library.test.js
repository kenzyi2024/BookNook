import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { library, adoptOldGuestLibrary } from './library';
import { libraryToJson, parseLibrary, mergeLibraries } from './libraryFile';

beforeEach(() => library.eraseAll());
afterEach(() => vi.unstubAllGlobals());
const dune = { title: 'Dune', author: 'Frank Herbert', totalPages: 600 };

describe('the on-device library', () => {
  it('saves a book with sensible defaults', async () => {
    const b = await library.create(dune);
    expect(b).toMatchObject({ status: 'want_to_read', currentPage: 0, totalPages: 600 });
    expect(await library.all()).toEqual([b]);
  });
  it('refuses the same book twice, but allows a shared title by another author', async () => {
    await library.create(dune);
    await expect(library.create({ title: ' DUNE ', author: 'Herbert, Frank' })).rejects.toMatchObject({ code: 'duplicate' });
    await library.create({ title: 'Dune', author: 'Somebody Else' });
    expect(await library.all()).toHaveLength(2);
  });
  it('keeps both of two edits made at the same moment', async () => {
    const { _id } = await library.create(dune);
    await Promise.all([library.update(_id, { rating: 5 }), library.update(_id, { notes: 'spice' })]);
    expect((await library.all())[0]).toMatchObject({ rating: 5, notes: 'spice' });
  });
  it('leaves nothing about the reader behind when erased', async () => {
    const saved = { 'booknook.covers.v3': '{"dune|frank herbert":{}}', booknook_timers: '{}', booknook_dark: '1', 'another-site-thing': 'x' };
    vi.stubGlobal('localStorage', Object.defineProperty(saved, 'removeItem', { value: (k) => { delete saved[k]; } }));
    await library.create(dune);
    await library.saveProfile({ name: 'Reader' });
    await library.eraseAll();
    expect(await library.all()).toEqual([]);
    expect(await library.profile()).toBe(null);
    expect(Object.keys(saved)).toEqual(['another-site-thing']);
  });
  it('does not treat a cover lookup as the reader changing the book', async () => {
    const b = await library.create({ ...dune });
    expect((await library.update(b._id, { coverUrl: 'https://x/y.jpg' })).updatedAt).toBe(b.updatedAt);
  });
  it('reports an edit to a book that is gone', async () => {
    await expect(library.update('nope', { rating: 1 })).rejects.toThrow(/no longer/);
  });
});

describe('chats with the companion', () => {
  const chat = (id, at, text = 'hi') => ({ id, bookId: null, title: '', at, messages: [{ role: 'user', text }] });
  it('keeps every chat, the latest first, and replaces one that goes on', async () => {
    await library.saveChat(chat('a', '2026-01-01'));
    await library.saveChat(chat('b', '2026-01-02'));
    await library.saveChat(chat('a', '2026-01-03', 'again'));
    const saved = await library.chats();
    expect(saved.map((c) => c.id)).toEqual(['a', 'b']);
    expect(saved[0].messages[0].text).toBe('again');
    expect((await library.deleteChat('a')).map((c) => c.id)).toEqual(['b']);
  });
  it('brings over the one chat older versions kept, once', async () => {
    const meta = async (work) => {
      await library.all(); // makes sure the database is there
      const db = await new Promise((done) => { const r = indexedDB.open('booknook-library', 1); r.onsuccess = () => done(r.result); });
      const store = db.transaction('meta', 'readwrite').objectStore('meta');
      const result = await new Promise((done) => { const r = work(store); r.onsuccess = () => done(r.result); });
      db.close();
      return result;
    };
    await meta((s) => s.put({ messages: [{ role: 'user', text: 'old' }], bookId: 'x' }, 'chat'));
    const [only] = await library.chats();
    expect(only).toMatchObject({ bookId: 'x', messages: [{ text: 'old' }] });
    expect(await meta((s) => s.get('chat'))).toBeUndefined();
    await library.deleteChat(only.id);
    expect(await library.chats()).toEqual([]);
  });
});

describe('moving a library between devices', () => {
  const at = (d) => `2026-0${d}-01T00:00:00.000Z`;
  const base = { _id: 'a', ...dune, createdAt: at(1), updatedAt: at(1), sessions: [], quotes: [], journalEntries: [] };

  it('round-trips every book through a file', async () => {
    await library.create({ ...dune, notes: 'spice', quotes: [{ page: 8, text: 'Fear is the mind-killer', note: '', tags: [], color: '' }] });
    const before = await library.all();
    const { books, profile } = parseLibrary(libraryToJson(before, { name: 'Kenzy' }));
    expect(profile.name).toBe('Kenzy');
    await library.eraseAll();
    expect(await library.importBooks(books)).toEqual({ added: 1, updated: 0 });
    expect((await library.all())[0]).toMatchObject(before[0]);
    expect(await library.importBooks(books)).toEqual({ added: 0, updated: 0 }); // again changes nothing
  });
  it('lets the newest version win but keeps sessions, journal and quotes from both', () => {
    const phone = { ...base, updatedAt: at(3), rating: 5, sessions: [{ date: at(3), endPage: 50 }], quotes: [{ page: 1, text: 'p' }] };
    const laptop = { ...base, updatedAt: at(2), rating: 2, sessions: [{ date: at(2), endPage: 20 }], journalEntries: [{ date: at(2), text: 'j' }] };
    for (const [mine, theirs] of [[phone, laptop], [laptop, phone]]) {
      const { writes: [m] } = mergeLibraries([mine], [theirs]);
      expect(m.rating).toBe(5);
      expect(m.sessions).toHaveLength(2);
      expect(m.quotes).toHaveLength(1);
      expect(m.journalEntries).toHaveLength(1);
    }
  });
  it('recognises the same book added separately on each device', () => {
    const { writes, added, updated } = mergeLibraries([base], [{ ...base, _id: 'z', updatedAt: at(5), rating: 4 }]);
    expect([added, updated]).toEqual([0, 1]);
    expect(writes[0]).toMatchObject({ _id: 'a', rating: 4 });
  });
  it('never removes books, and can be undone', async () => {
    await library.create(dune);
    const before = await library.all();
    await library.importBooks(parseLibrary(libraryToJson([{ title: 'Emma', author: 'Jane Austen' }])).books);
    expect(await library.all()).toHaveLength(2);
    await library.undoImport();
    expect(await library.all()).toEqual(before);
  });
  it('refuses other files and survives a damaged one', () => {
    for (const bad of ['nope', '[]', '{"books":[]}', 'null']) expect(() => parseLibrary(bad)).toThrow(/isn’t a BookNook library/);
    const { books } = parseLibrary(JSON.stringify({
      format: 'booknook-library', version: 1,
      books: [null, 5, { title: '' }, { title: 'Odd', author: 7, quotes: 'x', status: 'eaten', totalPages: 'many', sessions: [null, { date: 'bad' }], coverUrl: 'javascript:alert(1)' }],
    }));
    expect(books).toHaveLength(1);
    expect(books[0]).toMatchObject({ author: 'Unknown Author', quotes: [], status: 'want_to_read', totalPages: 300, coverUrl: '' });
    expect(books[0].sessions).toHaveLength(1);
  });
});

describe('moving over from guest mode', () => {
  it('brings old books across and then removes the old copy', async () => {
    const data = { booknook_guest_books: JSON.stringify([{ _id: 'local-1', ...dune, createdAt: 'x' }]), booknook_guest_profile: '{"name":"K"}', booknook_token: 't' };
    vi.stubGlobal('localStorage', { getItem: (k) => data[k] ?? null, removeItem: (k) => { delete data[k]; } });
    await adoptOldGuestLibrary();
    expect((await library.all())[0]._id).toBe('local-1');
    expect(await library.profile()).toMatchObject({ name: 'K', started: true });
    expect(data).toEqual({});
  });
});
