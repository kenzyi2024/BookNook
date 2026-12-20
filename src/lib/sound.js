/**
 * The one background sound in the app, and the view outside the nook's window.
 * The player in the bar, the nook and the reading timer all use it, so there's
 * never more than one sound playing. The view stays when the sound is muted.
 */
import { useSyncExternalStore } from 'react';
import { AMBIANCES, createAmbiance } from './ambiance';

const VOLUME_KEY = 'booknook_ambient_vol';
const VIEW_KEY = 'booknook_window';
const MUTED_KEY = 'booknook_window_muted';

/** What can be seen from the nook. All but the hills come with a sound. */
export const VIEWS = ['hills', 'rain', 'ocean', 'fire', 'cafe', 'forest'];

const saved = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
const save = (key, value) => { try { localStorage.setItem(key, value); } catch { /* just for now */ } };

function savedVolume() {
  try {
    const v = parseFloat(localStorage.getItem(VOLUME_KEY));
    return Number.isFinite(v) ? v : 0.5;
  } catch {
    return 0.5;
  }
}

let state = {
  current: null,
  volume: savedVolume(),
  minutes: 0, // 0 plays on
  view: VIEWS.includes(saved(VIEW_KEY)) ? saved(VIEW_KEY) : 'hills',
  muted: saved(MUTED_KEY) === '1',
};
let engine = null;
let timer = null;
const listeners = new Set();
const set = (patch) => {
  state = { ...state, ...patch };
  listeners.forEach((fn) => fn());
};

function stopAfter(minutes) {
  clearTimeout(timer);
  if (minutes && state.current) timer = setTimeout(() => sound.stop(), minutes * 60000);
}

/** The name on the phone's lock screen, with its stop button. */
function tellThePhone(id) {
  if (!('mediaSession' in navigator)) return;
  const title = AMBIANCES.find((a) => a.id === id)?.label;
  navigator.mediaSession.metadata = title && typeof MediaMetadata !== 'undefined' ? new MediaMetadata({ title, artist: 'BookNook' }) : null;
  navigator.mediaSession.setActionHandler('pause', id ? () => sound.stop() : null);
}

export const sound = {
  play(id) {
    engine ??= createAmbiance();
    engine.setVolume(state.volume);
    engine.play(id);
    set({ current: id });
    if (VIEWS.includes(id)) sound.setView(id);
    stopAfter(state.minutes);
    tellThePhone(id);
  },
  stop() {
    clearTimeout(timer);
    engine?.stop();
    set({ current: null });
    tellThePhone(null);
  },
  toggle: (id) => (state.current === id ? sound.stop() : sound.play(id)),
  setVolume(volume) {
    engine?.setVolume(volume);
    set({ volume });
    try { localStorage.setItem(VOLUME_KEY, String(volume)); } catch { /* just for now */ }
  },
  setView(view) {
    save(VIEW_KEY, view);
    set({ view });
  },
  /** Look out on somewhere else, hearing it too unless the window is muted. */
  lookAt(view) {
    if (view === 'hills' || state.muted) sound.stop();
    if (view !== 'hills' && !state.muted) sound.play(view);
    sound.setView(view);
  },
  /** Mute the window, or hear what's outside it. */
  toggleMute() {
    const muted = state.current !== null;
    save(MUTED_KEY, muted ? '1' : '0');
    set({ muted });
    if (muted) sound.stop();
    else if (state.view !== 'hills') sound.play(state.view);
  },
  /** Stop by itself after this many minutes from now; 0 plays on. */
  setMinutes(minutes) {
    set({ minutes });
    stopAfter(minutes);
  },
};

export const useSound = () =>
  useSyncExternalStore((fn) => { listeners.add(fn); return () => listeners.delete(fn); }, () => state);

/** iPhones leave volume to their own buttons and ignore what a website sets. */
export const canSetVolume = () => {
  if (typeof Audio === 'undefined') return false;
  const probe = new Audio();
  probe.volume = 0.5;
  return probe.volume === 0.5;
};
