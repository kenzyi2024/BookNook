import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { canKeep, keepCover, savedCover, openSavedCovers, forgetCoversExcept, forgetAllCovers, _resetCoverStore } from './coverStore';

const OL = 'https://covers.openlibrary.org/b/id/1-M.jpg';
const OL2 = 'https://covers.openlibrary.org/b/id/2-M.jpg';
const GOOGLE = 'https://books.google.com/books/content?id=x&img=1';
const picture = () => new Blob([new Uint8Array(4096)], { type: 'image/jpeg' });
const settle = () => new Promise((r) => setTimeout(r, 20));

beforeEach(async () => {
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, blob: async () => picture() })));
  await forgetAllCovers();
  _resetCoverStore();
});
afterEach(() => vi.unstubAllGlobals());

describe('covers saved on the device', () => {
  it('saves Open Library covers but not Google ones, which cannot be read', () => {
    expect(canKeep(OL)).toBe(true);
    expect(canKeep(GOOGLE)).toBe(false);
    expect(canKeep('http://example.com/a.jpg')).toBe(false);
    expect(canKeep('')).toBe(false);
  });

  it('saves a cover once and has it ready after the app reopens', async () => {
    keepCover(OL);
    keepCover(OL);
    await settle();
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(savedCover(OL)).toMatch(/^blob:/);

    _resetCoverStore(); // as if the app was closed
    expect(savedCover(OL)).toBe('');
    await openSavedCovers();
    expect(savedCover(OL)).toMatch(/^blob:/);
  });

  it("doesn't keep Open Library's one-pixel 'no cover' picture", async () => {
    fetch.mockResolvedValueOnce({ ok: true, blob: async () => new Blob([new Uint8Array(43)], { type: 'image/gif' }) });
    keepCover(OL);
    await settle();
    expect(savedCover(OL)).toBe('');
  });

  it('stops asking a site that refuses to share its pictures', async () => {
    fetch.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    keepCover(OL);
    await settle();
    expect(canKeep(OL2)).toBe(false);
  });

  it('removes covers no book uses any more', async () => {
    keepCover(OL);
    keepCover(OL2);
    await settle();
    await forgetCoversExcept([OL]);
    _resetCoverStore();
    await openSavedCovers();
    expect(savedCover(OL)).toMatch(/^blob:/);
    expect(savedCover(OL2)).toBe('');
  });
});
