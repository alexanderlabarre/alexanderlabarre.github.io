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
function tone({ f = 880, f2 = f, dur = 0.08, type = 'sine', gain = 0.12, delay = 0 }) {
  const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}
function noise({ dur = 0.05, gain = 0.05, hp = 2400, delay = 0 }) {
  const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const b = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = c.createBufferSource(); s.buffer = b;
  const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp;
  const g = c.createGain(); g.gain.value = gain;
  s.connect(f); f.connect(g); g.connect(master); s.start(t);
}
let lastFocus = 0;
export const sound = {
  tick() { tone({ f: 1400, f2: 1100, dur: 0.035, gain: 0.05 }); },
  open() { tone({ f: 520, f2: 780, dur: 0.12, gain: 0.07 }); },
  close() { tone({ f: 700, f2: 460, dur: 0.1, gain: 0.06 }); },
  // A soft lens-motor whirr then a click, like a camera finding focus.
  focus() {
    const now = performance.now(); if (now - lastFocus < 600) return; lastFocus = now;
    tone({ f: 180, f2: 240, dur: 0.09, type: 'triangle', gain: 0.025 });
    noise({ dur: 0.03, gain: 0.03, hp: 3800, delay: 0.1 });
    tone({ f: 2200, f2: 1800, dur: 0.02, gain: 0.03, delay: 0.1 });
  },
  chime() { [660, 880, 1320].forEach((f, i) => tone({ f, dur: 0.5, gain: 0.05, delay: i * 0.09 })); },
  on() { tone({ f: 660, f2: 990, dur: 0.14, gain: 0.08 }); },
};
