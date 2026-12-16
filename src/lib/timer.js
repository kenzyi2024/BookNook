/**
 * Reading timers, one per book. They're kept as clock times rather than counted
 * up, so a timer stays right while the phone is locked or the app is closed.
 */
const KEY = 'booknook_timers';

function read() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
}

/** { banked: ms from earlier stretches, startedAt: when this stretch began, or null } */
export const loadTimer = (bookId) => read()[bookId] || { banked: 0, startedAt: null };

export function saveTimer(bookId, timer) {
  const all = read();
  if (timer && (timer.banked || timer.startedAt)) all[bookId] = timer;
  else delete all[bookId];
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* it still runs while this page is open */
  }
}

export const elapsed = (t, now = Date.now()) => t.banked + (t.startedAt ? Math.max(0, now - t.startedAt) : 0);
export const start = (t, now = Date.now()) => (t.startedAt ? t : { ...t, startedAt: now });
export const pause = (t, now = Date.now()) => ({ banked: elapsed(t, now), startedAt: null });
