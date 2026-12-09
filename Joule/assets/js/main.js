// Boot. Every module is optional: a page only gets the parts its markup asks for.
import './prefs.js';
import { ticker } from './core.js';
import { initNav } from './nav.js';
import { initReveal } from './reveal.js';
import { initSpy } from './spy.js';
import { initThread } from './thread.js';
import { initMedia } from './media.js';
import { initDemo } from './demo.js';
import { initConverters } from './convert.js';
import { prefs } from './prefs.js';
import { sound } from './sound.js';

initNav();
initReveal();
initSpy();
initThread();
initDemo();
initConverters();
initAccordion();
initCopy();
initLoader().then(() => initMedia());

// Horizontal accordion: the open panel widens; others shrink to tall rounded strips.
function initAccordion() {
  for (const acc of document.querySelectorAll('[data-accordion]')) {
    const items = [...acc.querySelectorAll('[data-acc-item]')];
    const set = (i) => items.forEach((it, j) => {
      const on = i === j;
      it.classList.toggle('is-open', on);
      it.querySelector('[data-acc-btn]').setAttribute('aria-expanded', String(on));
    });
    let timer = 0;
    items.forEach((it, i) => {
      const b = it.querySelector('[data-acc-btn]');
      b.addEventListener('click', () => { set(i); sound.tick(); });
      it.addEventListener('pointerenter', (e) => {
        if (e.pointerType !== 'mouse') return;
        clearTimeout(timer); timer = setTimeout(() => { if (!it.classList.contains('is-open')) { set(i); sound.tick(); } }, 140);
      });
      it.addEventListener('pointerleave', () => clearTimeout(timer));
      b.addEventListener('keydown', (e) => {
        const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        const n = (i + d + items.length) % items.length;
        set(n); items[n].querySelector('[data-acc-btn]').focus();
      });
    });
  }
}

function initCopy() {
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-copy]'); if (!b) return;
    const text = b.dataset.copy;
    try { await navigator.clipboard.writeText(text); } catch {
      const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove();
    }
    const label = b.querySelector('.label') || b;
    const old = label.textContent;
    label.textContent = 'Copied'; b.classList.add('is-copied'); sound.click();
    setTimeout(() => { label.textContent = old; b.classList.remove('is-copied'); }, 1600);
  });
}

// Loader: shown once per visit. It waits only for what the first screen needs (fonts and the
// hero image), never for a fixed time, and gives up waiting after 1.6 s.
function initLoader() {
  const el = document.querySelector('[data-loader]');
  const html = document.documentElement;
  const done = () => { html.classList.add('is-ready'); };
  if (!el || html.classList.contains('seen')) { el?.remove(); done(); return Promise.resolve(); }
  try { sessionStorage.setItem('joule.seen', '1'); } catch { /* ignore */ }
  const n = el.querySelector('[data-loader-n]');
  const ring = el.querySelector('[data-loader-ring]');
  let shown = 0, target = 0.15;
  const stop = ticker.add((t, dt) => {
    shown += (target - shown) * (1 - Math.exp(-dt / 90));
    if (n) n.textContent = shown.toFixed(2);
    if (ring) ring.style.strokeDashoffset = String(100 - shown * 100);
  });
  const hero = document.querySelector('[data-hero-img]');
  const waits = [document.fonts?.ready, hero && (hero.complete ? Promise.resolve() : new Promise((r) => { hero.addEventListener('load', r, { once: true }); hero.addEventListener('error', r, { once: true }); }))].filter(Boolean);
  let got = 0;
  waits.forEach((p) => p.then(() => { got++; target = 0.15 + (0.85 * got) / waits.length; }));
  const ready = Promise.race([Promise.all(waits), new Promise((r) => setTimeout(r, 1600))]);
  return ready.then(() => new Promise((res) => {
    target = 1;
    setTimeout(() => {
      stop(); if (n) n.textContent = '1.00'; if (ring) ring.style.strokeDashoffset = '0';
      el.classList.add('is-out'); done(); res();
      setTimeout(() => el.remove(), prefs.reduced ? 0 : 1100);
    }, prefs.reduced ? 0 : 260);
  }));
}
