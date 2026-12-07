// Optional, synthesized UI sound. Off by default; no audio files to download.
import { prefs } from './prefs.js';

let ctx = null;
let master = null;
let lastTick = 0;

function ensure() {
  if (!prefs.get('sound')) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function voice({ freq = 880, type = 'sine', dur = 0.12, gain = 0.05, attack = 0.004, glide = 0 }) {
  const c = ensure();
  if (!c) return;
  const t = c.currentTime;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (glide) o.frequency.exponentialRampToValueAtTime(freq * glide, t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

// Pentatonic so any sequence sounds pleasant.
const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];

export const sound = {
  tick() {
    const now = performance.now();
    if (now - lastTick < 60) return; // never machine-gun
    lastTick = now;
    voice({ freq: 2200, dur: 0.03, gain: 0.018, type: 'triangle' });
  },
  click() { voice({ freq: 660, dur: 0.08, gain: 0.04, type: 'triangle', glide: 1.5 }); },
  toggle(on) { voice({ freq: on ? 880 : 587, dur: 0.14, gain: 0.04, glide: on ? 1.25 : 0.8 }); },
  chime(step = 0) {
    const f = SCALE[Math.min(step, SCALE.length - 1)];
    voice({ freq: f, dur: 0.9, gain: 0.05 });
    voice({ freq: f * 2, dur: 0.5, gain: 0.015 });
  },
  whoosh() { voice({ freq: 220, dur: 0.35, gain: 0.025, type: 'sine', glide: 2.2, attack: 0.08 }); },
  // Called when the user turns sound on, so they hear that it works.
  hello() { ensure(); this.chime(2); setTimeout(() => this.chime(4), 110); },
};
