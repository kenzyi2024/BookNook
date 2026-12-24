/**
 * Cover pictures kept on the device.
 *
 * Open Library covers pass through three hops (one of them unzips the picture
 * from an archive), so each takes about a second, every time. Once a cover has
 * loaded, its picture is saved in IndexedDB and shown from there afterwards:
 * instantly, and without a connection.
 *
 * `openSavedCovers()` runs before the app's first paint, so saved covers are
 * ready the moment a shelf appears. `keepCover(url)` saves one in the
 * background. Google doesn't let other sites read its cover pictures, so those
 * can't be saved; the browser keeps them for a day instead (see warmCovers).
 */

const DB_NAME = 'booknook-covers';
const STORE = 'covers';
const MAX_CONCURRENT = 4;
// Hosts whose pictures can be shown but not read, so saving them only fails.
const UNREADABLE = /(^|\.)(books\.google\.[a-z.]+|googleusercontent\.com)$/;

const local = new Map(); // remote url -> blob: url
const pending = new Set();
const skipHosts = new Set();
const queue = [];
let active = 0;
let dbPromise = null;

function db() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') { reject(new Error('No IndexedDB')); return; }
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    dbPromise.catch(() => {});
  }
  return dbPromise;
}

const hostOf = (url) => { try { return new URL(url).hostname; } catch { return ''; } };

/** True if this cover's picture can be saved on the device. */
export function canKeep(url) {
  if (!/^https:\/\//.test(url || '')) return false;
  const host = hostOf(url);
  return Boolean(host) && !UNREADABLE.test(host) && !skipHosts.has(host);
}

/** The saved picture for a cover, ready to show, or '' if it isn't saved. */
export const savedCover = (url) => (url && local.get(url)) || '';

function remember(url, blob) {
  if (local.has(url)) return;
  local.set(url, URL.createObjectURL(blob));
}

/**
 * Reads every saved cover into memory. Resolves after at most `wait` ms so a
 * slow disk can't hold up the app; covers still arriving show as they come.
 */
export function openSavedCovers({ wait = 500 } = {}) {
  const read = db().then((d) => new Promise((resolve) => {
    const tx = d.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).openCursor();
    req.onsuccess = () => {
      const cur = req.result;
      if (!cur) return;
      if (cur.value instanceof Blob) remember(cur.key, cur.value);
      cur.continue();
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
    tx.onabort = () => resolve();
  })).catch(() => {});
  return Promise.race([read, new Promise((r) => setTimeout(r, wait))]);
}

async function save(url) {
  try {
    const res = await fetch(url, { mode: 'cors', credentials: 'omit' });
    if (!res.ok) return;
    const blob = await res.blob();
    // Open Library answers a missing cover with a 1-pixel picture; don't keep those.
    if (!blob.type.startsWith('image/') || blob.size < 1024) return;
    const d = await db();
    await new Promise((resolve, reject) => {
      const tx = d.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(blob, url);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
    remember(url, blob);
  } catch (err) {
    // A host that won't share its pictures fails every time: stop asking it.
    if (err instanceof TypeError) skipHosts.add(hostOf(url));
  }
}

function pump() {
  while (active < MAX_CONCURRENT && queue.length) {
    const url = queue.shift();
    active += 1;
    save(url).finally(() => {
      active -= 1;
      pending.delete(url);
      pump();
    });
  }
}

/** Saves a cover's picture on the device, in the background. Safe to call often. */
export function keepCover(url) {
  if (!canKeep(url) || local.has(url) || pending.has(url)) return;
  pending.add(url);
  queue.push(url);
  pump();
}

/** Removes saved covers that no book uses any more. */
export async function forgetCoversExcept(urls) {
  const keep = new Set(urls);
  const gone = [...local.keys()].filter((u) => !keep.has(u));
  if (!gone.length) return;
  try {
    const d = await db();
    const tx = d.transaction(STORE, 'readwrite');
    for (const u of gone) tx.objectStore(STORE).delete(u);
    await new Promise((resolve) => { tx.oncomplete = resolve; tx.onerror = resolve; tx.onabort = resolve; });
  } catch { /* nothing saved, nothing to remove */ }
  for (const u of gone) {
    URL.revokeObjectURL(local.get(u));
    local.delete(u);
  }
}

/** Removes every saved cover (part of erasing everything on this device). */
export async function forgetAllCovers() {
  try {
    const d = await db();
    const tx = d.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).clear();
    await new Promise((resolve) => { tx.oncomplete = resolve; tx.onerror = resolve; tx.onabort = resolve; });
  } catch { /* nothing saved */ }
  for (const u of local.values()) URL.revokeObjectURL(u);
  local.clear();
}

/** Test hook. */
export function _resetCoverStore() {
  local.clear();
  pending.clear();
  skipHosts.clear();
  queue.length = 0;
  active = 0;
  dbPromise = null;
}
