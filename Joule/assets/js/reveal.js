// Elastic reveals. [data-reveal] blocks rise in on a spring curve; [data-split] headings are split
// into words that rise quickly, one after another, from behind a mask.
import { prefs } from './prefs.js';

function split(el) {
  if (el.dataset.splitDone) return;
  el.dataset.splitDone = '1';
  const label = el.textContent.replace(/\s+/g, ' ').trim();
  let i = 0;
  const walk = (node) => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === 3) {
        const parts = child.textContent.split(/(\s+)/);
        const frag = document.createDocumentFragment();
        for (const part of parts) {
          if (!part) continue;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); continue; }
          const w = document.createElement('span'); w.className = 'w'; w.setAttribute('aria-hidden', 'true');
          const inner = document.createElement('span'); inner.textContent = part; inner.style.setProperty('--i', i++);
          w.appendChild(inner); frag.appendChild(w);
        }
        child.replaceWith(frag);
      } else if (child.nodeType === 1 && !child.classList.contains('sr-only')) walk(child);
    }
  };
  walk(el);
  const sr = document.createElement('span'); sr.className = 'sr-only'; sr.textContent = label;
  el.prepend(sr);
}

export function initReveal() {
  const els = [...document.querySelectorAll('[data-reveal], [data-split]')];
  document.querySelectorAll('[data-split]').forEach(split);
  if (prefs.reduced || !('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('is-in')); return; }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  els.forEach((e) => io.observe(e));
}

// Counts a number up when it is first shown. Uses the element's data-to, data-decimals.
export function countUp(el, to, { dur = 1100, decimals = 0, format } = {}) {
  const fmt = format || ((v) => v.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }));
  if (prefs.reduced) { el.textContent = fmt(to); return Promise.resolve(); }
  return new Promise((res) => {
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - p, 4);
      el.textContent = fmt(to * e);
      if (p < 1) requestAnimationFrame(step); else res();
    };
    requestAnimationFrame(step);
  });
}
