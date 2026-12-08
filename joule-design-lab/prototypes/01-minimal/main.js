import { reveal, onScroll, progressOf, reducedMotion, copyEmail, clamp } from '../../shared/js/kit.js';

reveal();

// Hero: the jewel settles from slightly larger to resting size as you scroll
const tile = document.querySelector('[data-hero-tile]');
// Statement: lines darken one after another as it crosses the middle of the screen
const lines = [...document.querySelectorAll('[data-lines] span')];
const stmt = document.querySelector('[data-lines]');

onScroll(() => {
  if (!reducedMotion()) {
    const p = clamp(scrollY / (innerHeight * 0.9));
    tile.style.setProperty('--s', (1.14 - p * 0.14).toFixed(4));
  }
  const q = progressOf(stmt, 0.85, 0.35);
  const n = reducedMotion() ? lines.length : Math.round(q * (lines.length + 0.6));
  lines.forEach((l, i) => l.classList.toggle('on', i < n));
});

// Mobile menu
const burger = document.querySelector('[data-burger]');
const sheet = document.querySelector('[data-sheet]');
const setOpen = (on) => {
  burger.setAttribute('aria-expanded', String(on));
  sheet.classList.toggle('is-open', on);
  sheet.inert = !on;
};
burger.addEventListener('click', () => setOpen(burger.getAttribute('aria-expanded') !== 'true'));
sheet.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });

document.querySelector('[data-copy]').addEventListener('click', (e) => copyEmail(e.currentTarget));
