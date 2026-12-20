/**
 * The little sounds of writing, made in the browser: a nib on paper, the keys,
 * bell and carriage of a typewriter, a page turning, and the cat. The reader can
 * turn the writing ones off; the choice is remembered on this device.
 */
import { useSyncExternalStore } from 'react';

const KEY = 'booknook_writing_sounds';
let on = true;
try { on = localStorage.getItem(KEY) !== '0'; } catch { /* on, then */ }
const listeners = new Set();

export const writingSounds = {
  get on() { return on; },
  toggle() {
    on = !on;
    try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* just for now */ }
    listeners.forEach((fn) => fn());
  },
};
export const useWritingSounds = () =>
  useSyncExternalStore((fn) => { listeners.add(fn); return () => listeners.delete(fn); }, () => on);

let ctx = null;
let noise = null;
function audio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx ??= new AC();
  if (ctx.state === 'suspended') ctx.resume();
  if (!noise) {
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  return ctx;
}
/** Play something, unless sounds are off or the browser can't. */
const play = (fn, always = false) => () => {
  if (!on && !always) return;
  try { if (audio()) fn(ctx.currentTime); } catch { /* silence is fine */ }
};

/** A burst of filtered noise from `from` to `to` hertz. */
function burst(at, length, from, to, q, gain, attack = 0.004) {
  const source = ctx.createBufferSource();
  const band = ctx.createBiquadFilter();
  const level = ctx.createGain();
  source.buffer = noise;
  band.type = 'bandpass';
  band.Q.value = q;
  band.frequency.setValueAtTime(from, at);
  band.frequency.linearRampToValueAtTime(to, at + length);
  level.gain.setValueAtTime(0, at);
  level.gain.linearRampToValueAtTime(gain, at + attack);
  level.gain.exponentialRampToValueAtTime(0.0004, at + length);
  source.connect(band).connect(level).connect(ctx.destination);
  source.start(at, Math.random() * 0.7);
  source.stop(at + length + 0.02);
}
function tone(at, length, frequency, gain, to = frequency) {
  const osc = ctx.createOscillator();
  const level = ctx.createGain();
  osc.frequency.setValueAtTime(frequency, at);
  osc.frequency.exponentialRampToValueAtTime(to, at + length);
  level.gain.setValueAtTime(gain, at);
  level.gain.exponentialRampToValueAtTime(0.0002, at + length);
  osc.connect(level).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + length);
}

const strike = (deep) => (t) => {
  const j = 0.92 + Math.random() * 0.16; // no two strikes are quite the same
  burst(t, 0.028, 2700 * j, 1700 * j, 1.4, deep ? 0.35 : 0.55);
  burst(t + 0.004, 0.06, 620 * j, 380 * j, 2.2, deep ? 0.6 : 0.4);
  tone(t, 0.07, (deep ? 120 : 175) * j, 0.22, 70);
  burst(t + 0.075 + Math.random() * 0.02, 0.018, 3600 * j, 3000 * j, 2, 0.12);
};
export const key = play(strike(false));
export const spaceBar = play(strike(true));
export const bell = play((t) => [[2350, 0.1, 1], [4720, 0.035, 0.6], [7050, 0.015, 0.35]].forEach(([f, g, l]) => tone(t, l, f, g)));
export const carriage = play((t) => { for (let i = 0; i < 9; i++) burst(t + i * 0.028, 0.016, 1900, 1500, 3, 0.2); });

/** A nib on paper: two or three short strokes for every letter. */
let busyUntil = 0;
export const scratch = play((now) => {
  let t = Math.max(now, Math.min(busyUntil, now + 0.12));
  const strokes = 2 + (Math.random() > 0.6 ? 1 : 0);
  for (let i = 0; i < strokes; i++) {
    const length = 0.045 + Math.random() * 0.06;
    const f = 2300 + Math.random() * 1900;
    burst(t, length, f, f * (i % 2 ? 1.35 : 0.72), 0.9, 0.13 + Math.random() * 0.08, length * 0.35);
    burst(t, length, 900, 700, 0.8, 0.045, length * 0.4);
    t += length * 0.8;
  }
  busyUntil = t;
});
export const dot = play((t) => burst(t, 0.022, 1700, 1200, 1.5, 0.16));
export const pageTurn = play((t) => {
  burst(t, 0.38, 700, 3400, 0.6, 0.13, 0.2);
  burst(t + 0.3, 0.22, 2600, 900, 0.7, 0.09, 0.03);
});
export const seedDrop = play((t) => burst(t, 0.02, 2600, 2080, 1.2, 0.05));

export const purr = play((t) => {
  const osc = ctx.createOscillator();
  const flutter = ctx.createOscillator();
  const depth = ctx.createGain();
  const level = ctx.createGain();
  const soft = ctx.createBiquadFilter();
  osc.type = 'sawtooth';
  osc.frequency.value = 52;
  soft.type = 'lowpass';
  soft.frequency.value = 320;
  flutter.frequency.value = 23;
  depth.gain.value = 0.05;
  [[0, 0], [0.4, 0.07], [1.4, 0.03], [1.8, 0.07], [3, 0]].forEach(([after, g], i) => (i ? level.gain.linearRampToValueAtTime(g, t + after) : level.gain.setValueAtTime(g, t)));
  flutter.connect(depth).connect(level.gain);
  osc.connect(soft).connect(level).connect(ctx.destination);
  [osc, flutter].forEach((o) => { o.start(t); o.stop(t + 3); });
}, true);
