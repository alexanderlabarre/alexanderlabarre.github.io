// Joule Generation 2 · shared core
// One requestAnimationFrame loop, saved preferences, pointer tracking and "ice" scrolling.
//
// ICE SCROLLING
// A mouse-wheel notch moves a target position. The page glides toward the target with an
// exponential ease of time constant TAU, computed from real frame time so it feels the same at
// 60, 120 or 240 Hz. The live Joule site uses TAU = 122 ms; 140 ms here leaves about 15% more
// residual glide after the wheel stops. (Lenis, which nothing.tech uses, defaults to lerp 0.1 per
// 60 Hz frame, about 158 ms.)
//   · Response is immediate: the first frame after a notch already moves 1 - e^(-dt/TAU) of the way.
//   · Reversing direction re-bases the target on the current position, so turning is instant.
//   · Only discrete mouse-wheel input is smoothed. Trackpads already have native momentum; adding
//     ours on top compounds it, so trackpad-like input (fractional or small, high-frequency deltas)
//     is left native. Touch, keyboard, scrollbar, find-in-page and inner scroll areas stay native.
//   · Reduced motion turns smoothing off.

const PREF_KEY = 'joule.g2.prefs';
const mq = matchMedia('(prefers-reduced-motion: reduce)');
const listeners = new Set();
const stored = (() => { try { return JSON.parse(localStorage.getItem(PREF_KEY) || '{}'); } catch { return {}; } })();

export const prefs = {
  theme: stored.theme || 'light',     // light by default
  sound: stored.sound === true,       // off by default
  motion: stored.motion || 'auto',    // auto | reduce
  get reduced() { return this.motion === 'reduce' || (this.motion === 'auto' && mq.matches); },
  set(k, v) {
    this[k] = v;
    try { localStorage.setItem(PREF_KEY, JSON.stringify({ theme: this.theme, sound: this.sound, motion: this.motion })); } catch {}
    apply(); listeners.forEach((f) => f(k, v));
  },
  on(f) { listeners.add(f); return () => listeners.delete(f); },
};
const html = document.documentElement;
function apply() {
  html.dataset.theme = prefs.theme;
  html.classList.toggle('reduce-motion', prefs.reduced);
}
apply();
mq.addEventListener?.('change', () => { apply(); listeners.forEach((f) => f('motion', prefs.motion)); });

/* ---------- ticker ---------- */
const tasks = [];
let last = performance.now();
export const ticker = {
  add(fn, order = 0) {
    tasks.push({ fn, order }); tasks.sort((a, b) => a.order - b.order);
    return () => { const i = tasks.findIndex((t) => t.fn === fn); if (i >= 0) tasks.splice(i, 1); };
  },
};

/* ---------- scroll ---------- */
export const TAU = 140;
export const scroll = {
  y: scrollY, v: 0, max: 0, smooth: false, locked: false,
  target: scrollY, current: scrollY, gliding: false, tween: null, lastWrite: -1,
  input: 'none', // last input kind: wheel | trackpad | other (exposed for testing)
  to(dest, { offset = 0, immediate = false } = {}) {
    let y = typeof dest === 'number' ? dest : dest.getBoundingClientRect().top + scrollY;
    y = Math.max(0, Math.min(this.max, y - offset));
    if (immediate || prefs.reduced) { this.gliding = false; this.tween = null; scrollTo(0, y); this.sync(); return; }
    const from = scrollY, dist = Math.abs(y - from);
    this.gliding = false;
    this.tween = { from, to: y, t0: performance.now(), dur: Math.min(1500, 560 + Math.sqrt(dist) * 10) };
  },
  sync() { this.current = this.target = scrollY; },
  lock(on) { this.locked = on; html.classList.toggle('is-locked', on); if (on) { this.gliding = false; this.tween = null; } },
};
function measure() { scroll.max = Math.max(0, html.scrollHeight - innerHeight); }
measure();
addEventListener('resize', measure);
new ResizeObserver(measure).observe(document.body || html);

function canScrollInside(el, dy) {
  while (el instanceof Element && el !== document.body && el !== html) {
    if (el.hasAttribute('data-native-scroll')) return true;
    const s = getComputedStyle(el);
    if (/(auto|scroll)/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 1) {
      if (dy > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1) return true;
      if (dy < 0 && el.scrollTop > 0) return true;
    }
    el = el.parentElement;
  }
  return false;
}

function enableSmooth() { scroll.smooth = !prefs.reduced; }
enableSmooth();
prefs.on((k) => { if (k === 'motion') enableSmooth(); });

// Mouse wheels report whole notches: deltaMode 1 (lines, Firefox) or wheelDelta in multiples of 120.
// Trackpads report many small or fractional deltas. Once a trackpad is seen, stay native briefly.
let trackpadUntil = 0;
function isMouseWheel(e) {
  if (e.deltaMode === 1 || e.deltaMode === 2) return true;
  const wd = e.wheelDeltaY;
  // Real wheels report wheelDelta in multiples of 120; synthetic events report 0, so fall back to
  // "a large whole-number delta".
  const notch = wd ? Math.abs(wd) % 120 === 0 : Math.abs(e.deltaY) >= 50;
  const now = performance.now();
  if (!notch || Math.abs(e.deltaY) < 24) { trackpadUntil = now + 400; return false; }
  return now > trackpadUntil;
}

addEventListener('wheel', (e) => {
  if (scroll.locked) { if (!canScrollInside(e.target, e.deltaY)) e.preventDefault(); return; }
  if (!scroll.smooth || e.ctrlKey || e.defaultPrevented) return;
  if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  if (canScrollInside(e.target, e.deltaY)) return;
  if (!isMouseWheel(e)) { scroll.input = 'trackpad'; if (scroll.gliding) { scroll.gliding = false; scroll.sync(); } return; }
  scroll.input = 'wheel';
  e.preventDefault();
  let d = e.deltaY;
  if (e.deltaMode === 1) d *= 33; else if (e.deltaMode === 2) d *= innerHeight * 0.9;
  if (!scroll.gliding && !scroll.tween) scroll.sync();
  scroll.tween = null;
  const travelling = scroll.target - scroll.current;
  if (Math.sign(d) !== Math.sign(travelling) && Math.abs(travelling) > 0.5) scroll.target = scroll.current;
  scroll.target = Math.max(0, Math.min(scroll.max, scroll.target + d));
  scroll.gliding = true;
}, { passive: false });

addEventListener('scroll', () => {
  if ((scroll.gliding || scroll.tween) && Math.abs(scrollY - scroll.lastWrite) > 3) { scroll.gliding = false; scroll.tween = null; }
  if (!scroll.gliding && !scroll.tween) scroll.sync();
}, { passive: true });
for (const ev of ['pointerdown', 'keydown', 'touchstart']) addEventListener(ev, (e) => {
  if (ev === 'keydown' && !['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)) return;
  if (ev === 'pointerdown' && (e.button !== 0 || e.target.closest?.('a,button,input,select,textarea,label'))) return;
  scroll.gliding = false; scroll.tween = null; scroll.sync();
}, { passive: true });

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/* ---------- pointer ---------- */
export const pointer = { x: 0, y: 0, sx: 0, sy: 0, px: -9999, py: -9999, moved: 0, fine: matchMedia('(pointer: fine)').matches };
addEventListener('pointermove', (e) => {
  pointer.px = e.clientX; pointer.py = e.clientY; pointer.moved = performance.now();
  pointer.x = (e.clientX / innerWidth) * 2 - 1; pointer.y = (e.clientY / innerHeight) * 2 - 1;
}, { passive: true });
document.addEventListener('pointerleave', () => { pointer.x = 0; pointer.y = 0; pointer.px = pointer.py = -9999; });

/* ---------- frame ---------- */
function frame(now) {
  const dt = Math.min(64, Math.max(0.1, now - last)); last = now;
  if (scroll.tween) {
    const tw = scroll.tween, p = Math.min(1, (now - tw.t0) / tw.dur);
    scroll.current = tw.from + (tw.to - tw.from) * ease(p);
    scrollTo(0, scroll.current); scroll.lastWrite = scrollY;
    if (p >= 1) { scroll.tween = null; scroll.sync(); }
  } else if (scroll.gliding) {
    const k = 1 - Math.exp(-dt / TAU);
    scroll.current += (scroll.target - scroll.current) * k;
    if (Math.abs(scroll.target - scroll.current) < 0.35) { scroll.current = scroll.target; scroll.gliding = false; }
    scrollTo(0, scroll.current); scroll.lastWrite = scrollY;
  }
  const y = scrollY;
  const raw = ((y - scroll.y) / dt) * 1000;
  scroll.v += (raw - scroll.v) * (1 - Math.exp(-dt / 60));
  if (Math.abs(scroll.v) < 1) scroll.v = 0;
  scroll.y = y;
  const k = 1 - Math.exp(-dt / 160);
  pointer.sx += (pointer.x - pointer.sx) * k; pointer.sy += (pointer.y - pointer.sy) * k;
  for (const t of tasks) t.fn(now, dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// In-page links glide with the same system and move focus.
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href*="#"]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
  const url = new URL(a.href, location.href);
  if (url.pathname !== location.pathname || !url.hash) return;
  const el = url.hash === '#top' ? document.body : document.getElementById(decodeURIComponent(url.hash.slice(1)));
  if (!el) return;
  e.preventDefault();
  scroll.to(url.hash === '#top' ? 0 : el, { offset: 0 });
  history.replaceState(null, '', url.hash);
  const f = el === document.body ? document.querySelector('main') : el;
  if (f && !f.hasAttribute('tabindex')) f.setAttribute('tabindex', '-1');
  f?.focus({ preventScroll: true });
});

/* ---------- helpers ---------- */
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
// Spring step, frame-rate independent enough for UI (sub-stepped).
export function spring(s, target, dt, k = 170, c = 16) {
  let h = Math.min(dt, 48) / 1000;
  const n = Math.ceil(h / 0.008); h /= n;
  for (let i = 0; i < n; i++) { const a = -k * (s.x - target) - c * s.v; s.v += a * h; s.x += s.v * h; }
}
// Section progress: 0 when its top reaches the viewport bottom … 1 when its bottom reaches the top.
export function progressOf(el, start = 1, end = 0) {
  const r = el.getBoundingClientRect(), h = innerHeight;
  return clamp((h * start - r.top) / (r.height + h * (start - end)));
}
