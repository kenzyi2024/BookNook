/**
 * The one background sound in the app. The player in the bar and the reading
 * timer both use it, so there's never more than one playing.
 */
import { useSyncExternalStore } from 'react';
import { AMBIANCES, createAmbiance } from './ambiance';

const VOLUME_KEY = 'booknook_ambient_vol';

function savedVolume() {
  try {
    const v = parseFloat(localStorage.getItem(VOLUME_KEY));
    return Number.isFinite(v) ? v : 0.5;
  } catch {
    return 0.5;
  }
}

let state = { current: null, volume: savedVolume(), minutes: 0 }; // minutes: 0 plays on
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
