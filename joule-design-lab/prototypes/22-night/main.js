// 22 · Night Studio: a soft light follows the cursor across the dark hero; tiles glow where you point.
import { start, bySlug, PRODUCTS, tile, href, orderHref, img, ticker, clamp, pointer, prefs } from '../../shared/g3/g3.js';
document.querySelectorAll('[data-tiles]').forEach((el) => { el.innerHTML = el.dataset.tiles.split(' ').map((s) => tile(bySlug[s])).join(''); });
document.querySelectorAll('[data-href]').forEach((a) => { a.href = href(a.dataset.href); });
document.querySelectorAll('[data-order]').forEach((a) => { a.href = orderHref(bySlug[a.dataset.order]); });
const hero = document.querySelector('.hero'), light = document.querySelector('.hero-light');
let lx = 0.7, ly = 0.4;
ticker.add((now, dt) => {
  const r = hero.getBoundingClientRect(); if (r.bottom < 0) return;
  const live = pointer.fine && now - pointer.moved < 4000;
  const tx = live ? pointer.px / innerWidth : 0.7 + Math.sin(now / 3000) * 0.06;
  const ty = live ? (pointer.py - r.top) / r.height : 0.4 + Math.cos(now / 3600) * 0.05;
  const k = 1 - Math.exp(-dt / 260); lx += (tx - lx) * k; ly += (ty - ly) * k;
  light.style.setProperty('--lx', (lx * 100).toFixed(2) + '%'); light.style.setProperty('--ly', (ly * 100).toFixed(2) + '%');
});
document.querySelectorAll('.g3-tile').forEach((t) => t.addEventListener('pointermove', (e) => { const r = t.getBoundingClientRect(); t.style.setProperty('--tx', e.clientX - r.left + 'px'); t.style.setProperty('--ty', e.clientY - r.top + 'px'); }));
await start({ tone: 'dark' });
