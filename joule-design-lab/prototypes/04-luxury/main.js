import { reveal, onScroll, progressOf, loop, onVisible, reducedMotion, finePointer, clamp, copyEmail } from '../../shared/js/kit.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = reducedMotion();

reveal('[data-fade]', { threshold: 0.2 });
reveal('.label', { threshold: 0.3 }); // observe the wrapper: a clip-path on the target itself hides it from IntersectionObserver

/* Menu: split panel */
const menu = $('[data-menu]'), btn = $('[data-menu-btn]');
function setMenu(open) {
  menu.classList.toggle('is-open', open);
  menu.inert = !open;
  btn.setAttribute('aria-expanded', String(open));
  $('[data-menu-label]').textContent = open ? 'Close' : 'Menu';
  document.body.classList.toggle('menu-open', open);
  if (open) setTimeout(() => menu.querySelector('a')?.focus({ preventScroll: true }), 400);
}
btn.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
$$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('is-open')) { setMenu(false); btn.focus(); } });

/* Hero jewel: turns slowly toward the pointer, sinks a little as you scroll */
const jewel = $('[data-jewel]');
if (!RM && finePointer()) {
  addEventListener('pointermove', (e) => {
    const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
    jewel.style.setProperty('--ry', `${(nx * 16).toFixed(2)}deg`);
    jewel.style.setProperty('--rx', `${(-ny * 10).toFixed(2)}deg`);
  }, { passive: true });
}

/* Light section parallax */
const light = $('.light'), lightImg = $('[data-parallax]');
if (!RM) onScroll(() => {
  const p = progressOf(light);
  lightImg.style.setProperty('--py', `${((p - 0.5) * -180).toFixed(1)}px`);
  jewel.style.setProperty('--y', `${Math.min(scrollY * 0.12, 120).toFixed(1)}px`);
});

/* Concept object: drag to rotate with inertia, arrow keys, idle drift */
const stage = $('[data-obj-stage]'), obj = $('[data-obj]'), shadow = $('.obj-shadow'), sheen = $('.sheen');
stage.dataset.finish = 'porcelain';
const rot = { x: -8, y: -28, vx: 0, vy: 0 };
let dragging = false, lastX = 0, lastY = 0, idle = 0;
function apply() {
  obj.style.setProperty('--ox', `${rot.x.toFixed(2)}deg`);
  obj.style.setProperty('--oy', `${rot.y.toFixed(2)}deg`);
  const yr = ((rot.y % 360) + 360) % 360;
  sheen.style.setProperty('--sx', `${(Math.sin(yr * Math.PI / 180) * 40).toFixed(1)}%`);
  shadow.style.setProperty('--shw', (0.7 + Math.abs(Math.cos(yr * Math.PI / 180)) * 0.5).toFixed(3));
}
let objVisible = false;
const spin = loop((dt) => {
  if (!dragging) {
    rot.y += rot.vy * dt / 16; rot.x += rot.vx * dt / 16;
    rot.vy *= 0.94; rot.vx *= 0.9;
    rot.x += (-8 - rot.x) * 0.04;
    idle += dt;
    if (!RM && idle > 2500) rot.y += 0.06 * dt / 16; // slow drift when left alone
  }
  rot.x = clamp(rot.x, -40, 30);
  apply();
  return RM ? Math.abs(rot.vy) > 0.01 || dragging : true;
}, () => objVisible);
onVisible(stage, (v) => { objVisible = v; spin.kick(); });

stage.addEventListener('pointerdown', (e) => { dragging = true; idle = 0; lastX = e.clientX; lastY = e.clientY; stage.setPointerCapture(e.pointerId); spin.kick(); });
stage.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  const dx = e.clientX - lastX, dy = e.clientY - lastY;
  lastX = e.clientX; lastY = e.clientY;
  rot.y += dx * 0.45; rot.x -= dy * 0.25;
  rot.vy = dx * 0.45; rot.vx = -dy * 0.25;
});
const end = () => { dragging = false; idle = 0; spin.kick(); };
stage.addEventListener('pointerup', end);
stage.addEventListener('pointercancel', end);
stage.addEventListener('keydown', (e) => {
  const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
  if (!k) return;
  e.preventDefault(); idle = 0;
  rot.vy += k[0] * 4; rot.vx += k[1] * 2;
  spin.kick();
});
$$('input[name="finish"]').forEach((r) => r.addEventListener('change', () => { stage.dataset.finish = r.value; rot.vy += 6; idle = 0; spin.kick(); }));
apply();

/* Intent columns */
const cols = $$('.col');
cols.forEach((c) => {
  const open = () => cols.forEach((o) => { o.classList.toggle('is-open', o === c); o.setAttribute('aria-expanded', String(o === c)); });
  c.addEventListener('click', open);
  if (finePointer()) c.addEventListener('mouseenter', open);
});

$('[data-copy]').addEventListener('click', (e) => copyEmail(e.currentTarget, 'Copied'));
