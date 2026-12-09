// One requestAnimationFrame loop for the whole site, plus the inertial scroll.
//
// Scroll model ("ice"): wheel input moves a target; the page position glides toward it with an
// exponential ease whose time constant is TAU. TAU is 122 ms, 16% longer than the previous
// site's 105 ms, which gives roughly 15% more residual glide. The ease is computed from real frame
// time, so it behaves the same at 60, 120 or 144 Hz. Reversing the wheel re-bases the target on the
// current position, so a turn is immediate instead of first unwinding the old glide.
//
// Only wheel input is smoothed. Touch, keyboard, scrollbar dragging, find-in-page and scrollable
// inner areas all stay native. Velocity is measured from the real scroll position each frame, so
// effects driven by it work the same for native touch scrolling.
import { prefs } from './prefs.js';

const tasks = [];
let last = performance.now();

export const ticker = {
  add(fn, order = 0) { tasks.push({ fn, order }); tasks.sort((a, b) => a.order - b.order); return () => { const i = tasks.findIndex((t) => t.fn === fn); if (i >= 0) tasks.splice(i, 1); }; },
};

const TAU = 122; // ms
const html = document.documentElement;

export const scroll = {
  y: window.scrollY,     // real position this frame
  v: 0,                  // smoothed velocity, px per second
  vRaw: 0,
  max: 0,
  locked: false,
  smooth: false,         // whether wheel smoothing is active
  target: window.scrollY,
  current: window.scrollY,
  gliding: false,
  tween: null,
  lastWrite: -1,
  to(dest, { offset = 0, immediate = false } = {}) {
    let y = typeof dest === 'number' ? dest : dest.getBoundingClientRect().top + window.scrollY;
    y = Math.max(0, Math.min(this.max, y - offset));
    if (immediate || prefs.reduced) { this.gliding = false; this.tween = null; window.scrollTo(0, y); this.sync(); return; }
    const from = window.scrollY, dist = Math.abs(y - from);
    const dur = Math.min(1400, 520 + Math.sqrt(dist) * 9);
    this.gliding = false;
    this.tween = { from, to: y, t0: performance.now(), dur };
  },
  sync() { this.current = this.target = window.scrollY; },
  lock(on) { this.locked = on; html.classList.toggle('is-locked', on); if (on) { this.gliding = false; this.tween = null; } },
};

function measure() { scroll.max = Math.max(0, html.scrollHeight - window.innerHeight); }
measure();
addEventListener('resize', measure);
new ResizeObserver(measure).observe(document.body);

function canScrollInside(el, dy) {
  while (el instanceof Element && el !== document.body && el !== html) {
    if (el.hasAttribute?.('data-native-scroll')) return true;
    const s = getComputedStyle(el);
    if (/(auto|scroll)/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 1) {
      if (dy > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1) return true;
      if (dy < 0 && el.scrollTop > 0) return true;
    }
    el = el.parentElement;
  }
  return false;
}

function enableSmooth() { scroll.smooth = !prefs.reduced && matchMedia('(hover: hover) and (pointer: fine)').matches; }
enableSmooth();
prefs.on((k) => { if (k === 'motion') enableSmooth(); });

addEventListener('wheel', (e) => {
  if (scroll.locked) { if (!canScrollInside(e.target, e.deltaY)) e.preventDefault(); return; }
  if (!scroll.smooth || e.ctrlKey || e.defaultPrevented) return;
  if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; // horizontal gestures stay native
  if (canScrollInside(e.target, e.deltaY)) return;
  e.preventDefault();
  let d = e.deltaY;
  if (e.deltaMode === 1) d *= 16; else if (e.deltaMode === 2) d *= window.innerHeight * 0.9;
  if (!scroll.gliding && !scroll.tween) scroll.sync();
  scroll.tween = null;
  const travelling = scroll.target - scroll.current;
  // Reversal: start the new direction from where the page is now.
  if (Math.sign(d) !== Math.sign(travelling) && Math.abs(travelling) > 0.5) scroll.target = scroll.current;
  scroll.target = Math.max(0, Math.min(scroll.max, scroll.target + d));
  scroll.gliding = true;
}, { passive: false });

// Any scroll we did not cause (keyboard, scrollbar, touch, find-in-page) cancels the glide.
addEventListener('scroll', () => {
  if ((scroll.gliding || scroll.tween) && Math.abs(window.scrollY - scroll.lastWrite) > 3) { scroll.gliding = false; scroll.tween = null; }
  if (!scroll.gliding && !scroll.tween) scroll.sync();
}, { passive: true });
for (const ev of ['pointerdown', 'keydown', 'touchstart']) addEventListener(ev, (e) => {
  if (ev === 'keydown' && !['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)) return;
  if (ev === 'pointerdown' && e.pointerType === 'mouse' && e.button !== 0) return;
  scroll.gliding = false; scroll.tween = null; scroll.sync();
}, { passive: true });

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function frame(now) {
  const dt = Math.min(64, now - last); last = now;
  if (scroll.tween) {
    const tw = scroll.tween, p = Math.min(1, (now - tw.t0) / tw.dur);
    scroll.current = tw.from + (tw.to - tw.from) * ease(p);
    window.scrollTo(0, scroll.current); scroll.lastWrite = window.scrollY;
    if (p >= 1) { scroll.tween = null; scroll.sync(); }
  } else if (scroll.gliding) {
    const k = 1 - Math.exp(-dt / TAU);
    scroll.current += (scroll.target - scroll.current) * k;
    if (Math.abs(scroll.target - scroll.current) < 0.4) { scroll.current = scroll.target; scroll.gliding = false; }
    window.scrollTo(0, scroll.current); scroll.lastWrite = window.scrollY;
  }
  const y = window.scrollY;
  const raw = dt > 0 ? ((y - scroll.y) / dt) * 1000 : 0;
  scroll.vRaw = raw;
  scroll.v += (raw - scroll.v) * (1 - Math.exp(-dt / 70));
  if (Math.abs(scroll.v) < 0.5) scroll.v = 0;
  scroll.y = y;
  for (const t of tasks) t.fn(now, dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// In-page links glide with the same system and still move keyboard focus.
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href*="#"]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
  const url = new URL(a.href, location.href);
  if (url.pathname !== location.pathname || !url.hash) return;
  const el = url.hash === '#top' ? document.body : document.getElementById(decodeURIComponent(url.hash.slice(1)));
  if (!el) return;
  e.preventDefault();
  scroll.to(url.hash === '#top' ? 0 : el, { offset: 64 });
  history.pushState(null, '', url.hash);
  const focusable = el === document.body ? document.querySelector('main') : el;
  if (!focusable.hasAttribute('tabindex')) focusable.setAttribute('tabindex', '-1');
  focusable.focus({ preventScroll: true });
});

// Pointer, normalized to -1..1 around the viewport centre and eased.
export const pointer = { x: 0, y: 0, sx: 0, sy: 0, px: -1, py: -1, fine: matchMedia('(pointer: fine)').matches };
addEventListener('pointermove', (e) => {
  pointer.px = e.clientX; pointer.py = e.clientY;
  pointer.x = (e.clientX / innerWidth) * 2 - 1; pointer.y = (e.clientY / innerHeight) * 2 - 1;
}, { passive: true });
ticker.add((t, dt) => { const k = 1 - Math.exp(-dt / 140); pointer.sx += (pointer.x - pointer.sx) * k; pointer.sy += (pointer.y - pointer.sy) * k; }, -10);
