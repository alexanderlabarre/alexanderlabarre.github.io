// Optional UI sounds, synthesized with Web Audio. Off by default; nothing plays until the visitor
// turns sound on in settings. No audio files are loaded.
import { prefs } from './core.js';

let ctx = null, master = null;
function ac() {
  if (!prefs.sound) return null;
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = 0.32; master.connect(ctx.destination); }
    catch { return null; }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
// Every sound goes to `out` (default: the master bus). All sources are mono into one gain chain, so
// they play centred in both ears.
function tone({ f = 880, f2 = f, dur = 0.08, type = 'sine', gain = 0.12, delay = 0, attack = 0.006, out }) {
  const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(out || master); o.start(t); o.stop(t + dur + 0.02);
}
// Filtered noise. `bp` gives a band-pass (centre f → f2 sweep) instead of a high-pass.
function noise({ dur = 0.05, gain = 0.05, hp = 2400, bp = 0, bp2 = bp, q = 1.2, delay = 0, attack = 0, out }) {
  const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const b = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = c.createBufferSource(); s.buffer = b;
  const f = c.createBiquadFilter();
  if (bp) { f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(bp, t); f.frequency.exponentialRampToValueAtTime(bp2, t + dur); }
  else { f.type = 'highpass'; f.frequency.value = hp; }
  const g = c.createGain();
  g.gain.setValueAtTime(attack ? 0.0001 : gain, t);
  if (attack) g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(out || master); s.start(t); s.stop(t + dur + 0.02);
}

// Hover sounds get their own short-lived bus. A new hover fades the previous bus out in 40 ms, so
// fast repeated hovering never piles sounds on top of each other.
let bus = null;
function hoverBus() {
  const c = ac(); if (!c) return null;
  if (bus) { const old = bus; old.gain.setTargetAtTime(0.0001, c.currentTime, 0.012); setTimeout(() => old.disconnect(), 300); }
  bus = c.createGain(); bus.gain.value = 2; bus.connect(master);
  return bus;
}
// Three camera focus variations: soft, short, mostly low-mid "lens motor" texture plus a gentle
// confirm tick. Original syntheses, not samples.
const FOCUS = [
  // 1 · a short muted motor sweep, then one soft tick
  (out) => {
    noise({ dur: 0.11, gain: 0.05, bp: 900, bp2: 1700, q: 3, attack: 0.03, out });
    tone({ f: 2300, f2: 2100, dur: 0.035, gain: 0.018, delay: 0.1, out });
  },
  // 2 · a "tk-tk" confirm, like a lens locking focus
  (out) => {
    noise({ dur: 0.07, gain: 0.035, bp: 1300, bp2: 1000, q: 2.5, attack: 0.02, out });
    tone({ f: 1900, f2: 1750, dur: 0.028, gain: 0.016, delay: 0.06, out });
    tone({ f: 2050, f2: 1900, dur: 0.028, gain: 0.013, delay: 0.115, out });
  },
  // 3 · a slightly longer zoom-servo glide with a low body
  (out) => {
    tone({ f: 150, f2: 210, dur: 0.15, type: 'triangle', gain: 0.02, attack: 0.03, out });
    noise({ dur: 0.15, gain: 0.04, bp: 700, bp2: 1400, q: 4, attack: 0.04, out });
    tone({ f: 2500, f2: 2300, dur: 0.03, gain: 0.014, delay: 0.14, out });
  },
];
// A soft, rounded "pop": a quick upward pitch blip, slightly varied each time (an original take on
// the familiar game item-pickup pop).
function pop(out, delay) {
  const k = 0.92 + Math.random() * 0.16;
  tone({ f: 380 * k, f2: 980 * k, dur: 0.075, gain: 0.05, attack: 0.004, delay, out });
  tone({ f: 760 * k, f2: 1900 * k, dur: 0.05, gain: 0.012, attack: 0.004, delay, out });
}
let lastFocusIdx = -1;
export const sound = {
  tick() { tone({ f: 1400, f2: 1100, dur: 0.035, gain: 0.05 }); },
  open() { tone({ f: 520, f2: 780, dur: 0.12, gain: 0.07 }); },
  close() { tone({ f: 700, f2: 460, dur: 0.1, gain: 0.06 }); },
  // Image hover: one of three focus sounds at random (never the same twice in a row) plus a pop.
  focus() {
    const out = hoverBus(); if (!out) return;
    let i = Math.floor(Math.random() * FOCUS.length);
    if (i === lastFocusIdx) i = (i + 1) % FOCUS.length;
    lastFocusIdx = i;
    FOCUS[i](out);
    pop(out, 0.035);
  },
  chime() { [660, 880, 1320].forEach((f, i) => tone({ f, dur: 0.5, gain: 0.05, delay: i * 0.09 })); },
  on() { tone({ f: 660, f2: 990, dur: 0.14, gain: 0.08 }); },
};
