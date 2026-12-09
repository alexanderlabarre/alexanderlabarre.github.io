// Optional interface sound, synthesized with Web Audio. Off by default.
import { prefs } from './prefs.js';

let ctx = null, master = null, last = 0;

function ensure() {
  if (!prefs.get('sound')) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.45; master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone({ f = 880, type = 'sine', dur = 0.1, gain = 0.04, attack = 0.003, glide = 0, at = 0 }) {
  const c = ensure(); if (!c) return;
  const t = c.currentTime + at;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (glide) o.frequency.exponentialRampToValueAtTime(f * glide, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.02);
}

// A short burst of filtered noise: the mechanical part of a shutter or focus motor.
function noise({ dur = 0.03, gain = 0.05, freq = 3000, at = 0 }) {
  const c = ensure(); if (!c) return;
  const t = c.currentTime + at;
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  const s = c.createBufferSource(); s.buffer = buf;
  const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = 1.2;
  const g = c.createGain(); g.gain.value = gain;
  s.connect(bp).connect(g).connect(master); s.start(t);
}

export const sound = {
  tick() { const n = performance.now(); if (n - last < 50) return; last = n; tone({ f: 2400, type: 'triangle', dur: 0.025, gain: 0.014 }); },
  click() { tone({ f: 640, type: 'triangle', dur: 0.07, gain: 0.035, glide: 1.4 }); },
  open() { tone({ f: 520, dur: 0.16, gain: 0.025, glide: 1.3 }); },
  close() { tone({ f: 680, dur: 0.14, gain: 0.02, glide: 0.75 }); },
  // Camera focus: two quiet motor ticks then a soft confirm.
  focus() { noise({ dur: 0.018, gain: 0.05, freq: 4200 }); noise({ dur: 0.018, gain: 0.04, freq: 3600, at: 0.05 }); tone({ f: 1760, dur: 0.06, gain: 0.012, at: 0.1 }); },
  chime(step = 0) { const s = [523.25, 659.25, 783.99, 1046.5, 1318.5][Math.min(step, 4)]; tone({ f: s, dur: 0.8, gain: 0.04 }); tone({ f: s * 2, dur: 0.4, gain: 0.012 }); },
  hello() { ensure(); this.chime(1); setTimeout(() => this.chime(3), 110); },
};
