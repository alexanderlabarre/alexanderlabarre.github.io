// Joule Generation 2 · boot
// Starts the shared systems for a prototype page: loader, navigation, scrollspy, reveals and the
// curved media layer. Each prototype calls boot() and then adds its own artwork and motion.
import { prefs, ticker, scroll, pointer } from './core.js';
import { mountNav } from './nav.js';
import { initSpy } from './spy.js';
import { initMedia } from './media.js';
import { sound } from './sound.js';

// Reveals. Elements marked data-reveal rise in with an elastic spring when they enter the
// viewport. Text is triggered early (when its top passes 94% of the viewport) and its opacity is
// complete within ~0.3 s, so nothing has to be scrolled past before it can be read.
function initReveals() {
  const els = [...document.querySelectorAll('[data-reveal]')];
  for (const el of els) {
    if (el.dataset.reveal === 'words' && !el.dataset.split) {
      el.dataset.split = '1';
      const walk = (node) => {
        for (const n of [...node.childNodes]) {
          if (n.nodeType === 3) {
            const frag = document.createDocumentFragment();
            n.textContent.split(/(\s+)/).forEach((w) => {
              if (!w) return;
              if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(w)); return; }
              const s = document.createElement('span'); s.className = 'w'; s.innerHTML = `<span>${w}</span>`; frag.appendChild(s);
            });
            n.replaceWith(frag);
          } else if (n.nodeType === 1 && !n.classList.contains('w')) walk(n);
        }
      };
      walk(el);
      [...el.querySelectorAll('.w > span')].forEach((s, i) => s.style.setProperty('--i', i));
    }
    if (el.hasAttribute('data-stagger')) [...el.children].forEach((c, i) => c.style.setProperty('--i', i));
  }
  if (prefs.reduced) { els.forEach((e) => e.classList.add('is-in')); return; }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0 });
  els.forEach((e) => io.observe(e));
}

function finishLoader() {
  const l = document.querySelector('.g2-loader');
  const html = document.documentElement;
  if (!l) { html.classList.remove('is-loading'); html.classList.add('is-ready'); return; }
  l.classList.add('is-out');
  html.classList.remove('is-loading'); html.classList.add('is-ready');
  setTimeout(() => l.remove(), 900);
}

export async function boot({ nav = {}, spy = {}, media = true, ready = [] } = {}) {
  mountNav(nav);
  initReveals();
  if (spy !== false) initSpy(spy);
  // The loader leaves as soon as the hero's own images are decoded (never later than 1.4 s).
  const heroImgs = [...document.querySelectorAll('[data-hero] img')].slice(0, 3);
  const waits = [...heroImgs.map((i) => i.decode?.().catch(() => {})), ...ready, document.fonts?.ready];
  await Promise.race([Promise.all(waits), new Promise((r) => setTimeout(r, 1400))]);
  finishLoader();
  if (media) requestAnimationFrame(() => initMedia());
  // Small sound for primary buttons when sound is on.
  document.addEventListener('click', (e) => { if (e.target.closest('.g2-btn, [data-tick]')) sound.tick(); });
}

export { prefs, ticker, scroll, pointer, sound };
