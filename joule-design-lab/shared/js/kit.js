// Small shared toolkit for the prototypes. Each prototype styles things its
// own way; this only holds behaviour that would otherwise be copied 8 times.

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const finePointer = () => matchMedia('(pointer: fine)').matches;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Adds `.is-in` to elements matching `selector` once they scroll into view. */
export function reveal(selector = '[data-reveal]', { once = true, margin = '0px 0px -10% 0px', threshold = 0.15 } = {}) {
  const els = [...document.querySelectorAll(selector)];
  if (reducedMotion() || !('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('is-in')); return; }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) { e.target.classList.add('is-in'); if (once) io.unobserve(e.target); }
      else if (!once) e.target.classList.remove('is-in');
    }
  }, { rootMargin: margin, threshold });
  els.forEach((e) => io.observe(e));
}

/** Calls fn(visible) when an element enters/leaves the viewport. Use it to pause loops. */
export function onVisible(el, fn, margin = '100px') {
  const io = new IntersectionObserver(([e]) => fn(e.isIntersecting), { rootMargin: margin });
  io.observe(el);
  return () => io.disconnect();
}

/** A rAF loop that only runs while `isActive()` is true; call .kick() to wake it. */
export function loop(step, isActive = () => true) {
  let raf = 0, last = 0;
  const frame = (now) => {
    const dt = Math.min(50, now - last || 16.7);
    last = now;
    const keep = step(dt, now) !== false;
    raf = keep && isActive() && !document.hidden ? requestAnimationFrame(frame) : 0;
  };
  const kick = () => { if (!raf && isActive() && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  document.addEventListener('visibilitychange', kick);
  return { kick, stop() { cancelAnimationFrame(raf); raf = 0; } };
}

/** Scroll progress (0..1) of an element through the viewport, for scroll-linked effects. */
export function progressOf(el, start = 1, end = 0) {
  const r = el.getBoundingClientRect();
  const h = innerHeight;
  // 0 when el top is at start*h, 1 when el bottom reaches end*h
  return clamp((start * h - r.top) / (start * h - end * h + r.height));
}

/** Runs fn on scroll/resize at most once per frame. */
export function onScroll(fn) {
  let ticking = false;
  const run = () => { ticking = false; fn(); };
  const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(run); } };
  addEventListener('scroll', req, { passive: true });
  addEventListener('resize', req);
  req();
  return req;
}

/** Copy the public address with a fallback. */
export async function copyEmail(btn, label = 'Copied') {
  const email = 'connect.joule@gmail.com';
  try { await navigator.clipboard.writeText(email); } catch { /* clipboard blocked: the mailto link still works */ }
  if (btn) { const old = btn.textContent; btn.textContent = label; setTimeout(() => { btn.textContent = old; }, 1600); }
}

/* ---------------------------------------------------------------
   Illustrative home energy model (shared by prototypes that need it).
   Not a Joule product; clearly labelled wherever it is shown.
   --------------------------------------------------------------- */
export const SYSTEM = { pvPeak: 5, battKWh: 13.5, battKW: 5, base: 0.3 };
export const LOADS = { lights: 0.3, fridge: 0.15, heat: 2.0, ev: 7.2 };

export function solarAt(t, cloud = false) {
  const day = Math.max(0, Math.sin(Math.PI * (t - 6.5) / 13));
  return SYSTEM.pvPeak * Math.pow(day, 1.25) * (cloud ? 0.3 : 1);
}

/** Typical household demand through the day (kW), a smooth illustrative curve. */
export function demandAt(t) {
  const morning = 0.9 * Math.exp(-((t - 7.5) ** 2) / 1.6);
  const evening = 1.8 * Math.exp(-((t - 19) ** 2) / 3.2);
  return SYSTEM.base + 0.25 + morning + evening;
}

/** One step of the balance: returns flows in kW. batt + = charging, grid + = importing. */
export function balance({ solar, load, soc, outage = false }) {
  let batt = 0, grid = 0, unserved = 0;
  const net = solar - load;
  if (net >= 0) {
    batt = soc < 0.999 ? Math.min(net, SYSTEM.battKW) : 0;
    grid = outage ? 0 : -(net - batt);
  } else {
    const d = soc > 0.001 ? Math.min(-net, SYSTEM.battKW) : 0;
    batt = -d;
    grid = outage ? 0 : -net - d;
    if (outage) unserved = -net - d;
  }
  return { solar, load, batt, grid, unserved };
}

/** Simulates a whole day at `step` hours, returning samples for charts. */
export function simulateDay({ soc0 = 0.4, cloud = false, step = 0.25, outageFrom = -1, outageTo = -1 } = {}) {
  const out = [];
  let soc = soc0;
  for (let t = 0; t <= 24 + 1e-9; t += step) {
    const outage = t >= outageFrom && t < outageTo;
    const b = balance({ solar: solarAt(t, cloud), load: demandAt(t), soc, outage });
    out.push({ t, soc, ...b });
    soc = clamp(soc + (b.batt * step) / SYSTEM.battKWh);
  }
  return out;
}

export const fmtKW = (v) => `${Math.abs(v) < 0.05 ? '0.0' : Math.abs(v).toFixed(1)} kW`;
export function fmtTime(t) {
  const h = Math.floor(t) % 24;
  const m = Math.floor((t - Math.floor(t)) * 60);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}

/* Optional synthesized sound, always off until the visitor turns it on. */
export function createSound() {
  let ctx = null, on = false;
  const ensure = () => {
    if (!on) return null;
    if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; ctx = new AC(); }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  };
  const tone = (freq, dur = 0.25, gain = 0.04, type = 'sine') => {
    const c = ensure(); if (!c) return;
    const t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
  };
  return {
    get on() { return on; },
    set(v) { on = v; if (v) { tone(660, 0.3); setTimeout(() => tone(990, 0.4), 90); } },
    tone,
  };
}
