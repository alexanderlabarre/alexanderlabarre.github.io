// Momentum scrolling: wheel input is eased toward a target with a
// frame-rate–independent exponential, so it feels identical at 60, 120 or 240 Hz.
// Touch, keyboard and scrollbar dragging stay native.
import { prefs } from './prefs.js';

const TAU = 105; // ms time constant; lower = snappier
const listeners = new Set();

let target = window.scrollY;
let current = window.scrollY;
let raf = 0;
let last = 0;

const maxScroll = () => document.documentElement.scrollHeight - innerHeight;
const enabled = () => !prefs.reducedMotion && matchMedia('(pointer: fine)').matches;

function frame(now) {
  const dt = Math.min(48, now - last || 16.7);
  last = now;
  const k = 1 - Math.exp(-dt / TAU);
  current += (target - current) * k;
  if (Math.abs(target - current) < 0.4) current = target;
  window.scrollTo(0, current);
  listeners.forEach((fn) => fn(current));
  raf = current === target ? 0 : requestAnimationFrame(frame);
}

function start() {
  if (raf) return;
  last = performance.now();
  raf = requestAnimationFrame(frame);
}

function scrollableParent(el) {
  for (; el instanceof Element && el !== document.body; el = el.parentElement) {
    if (el.closest('[data-native-scroll]')) return true;
    const s = getComputedStyle(el);
    if (/(auto|scroll)/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 1) return true;
  }
  return false;
}

function onWheel(e) {
  if (!enabled() || e.ctrlKey || e.defaultPrevented) return;
  // Horizontal gestures (carousels) and inner scroll areas stay native.
  if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  if (scrollableParent(e.target)) return;
  if (document.documentElement.classList.contains('lock-scroll')) return;
  e.preventDefault();
  let dy = e.deltaY;
  if (e.deltaMode === 1) dy *= 40;
  else if (e.deltaMode === 2) dy *= innerHeight;
  if (!raf) target = current = window.scrollY; // resync after native scrolling
  target = Math.max(0, Math.min(maxScroll(), target + dy));
  start();
}

addEventListener('wheel', onWheel, { passive: false });
addEventListener('scroll', () => {
  if (!raf) { target = current = window.scrollY; }
}, { passive: true });

export const smooth = {
  to(y) {
    y = Math.max(0, Math.min(maxScroll(), y));
    if (prefs.reducedMotion) { window.scrollTo(0, y); return; }
    current = window.scrollY;
    target = y;
    start();
  },
  toElement(el, offset = 0) {
    const y = el.getBoundingClientRect().top + window.scrollY - offset;
    this.to(y);
  },
  onFrame(fn) { listeners.add(fn); },
  stop() { cancelAnimationFrame(raf); raf = 0; target = current = window.scrollY; },
};
