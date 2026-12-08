// Typewriter reveal for [data-type] text.
//
// Every character is wrapped up front and kept in the layout (just invisible),
// so typing never reflows the page. Characters are revealed in order with a
// caret riding the last one. Words are wrapped in nowrap spans so a word never
// breaks mid-type. Screen readers get the whole sentence at once via a
// visually hidden copy; the animated copy is aria-hidden.
//
// Speed is capped by total duration so long paragraphs are readable promptly
// (headings ≤ ~0.7 s, paragraphs ≤ ~0.9 s). Text in the same section types in
// a quick overlapping cascade. Reduced motion shows text instantly.
import { prefs } from './prefs.js';

const items = [];

function split(el) {
  const full = el.textContent.replace(/\s+/g, ' ').trim();
  const vis = document.createElement('span');
  vis.setAttribute('aria-hidden', 'true');
  while (el.firstChild) vis.appendChild(el.firstChild);
  const chars = [];
  const walk = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
          const w = document.createElement('span');
          w.className = 'tw';
          for (const ch of part) {
            const c = document.createElement('span');
            c.className = 'tc';
            c.textContent = ch;
            w.appendChild(c);
            chars.push(c);
          }
          frag.appendChild(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    });
  };
  walk(vis);
  const sr = document.createElement('span');
  sr.className = 'sr-only';
  sr.textContent = full;
  el.append(sr, vis);
  return chars;
}

function finish(it) {
  it.chars.forEach((c) => c.classList.add('on'));
  it.chars.forEach((c) => c.classList.remove('tip'));
  it.el.classList.add('typed-done');
  it.done = true;
  cancelAnimationFrame(it.raf);
}

function play(it, delay = 0) {
  if (it.started) return;
  it.started = true;
  if (prefs.reducedMotion) { finish(it); return; }
  const n = it.chars.length;
  const heading = /^H[1-3]$/.test(it.el.tagName) || it.el.classList.contains('statement');
  const per = it.el.dataset.type === 'hero' ? 55 : heading ? Math.min(30, 750 / n) : Math.min(12, 950 / n);
  let shown = 0;
  const t0 = performance.now() + delay;
  const step = (now) => {
    const k = Math.min(n, Math.floor((now - t0) / per) + 1);
    if (k > shown) {
      for (let i = shown; i < k; i++) it.chars[i].classList.add('on');
      it.chars[shown - 1]?.classList.remove('tip');
      it.chars[k - 1].classList.add('tip');
      shown = k;
    }
    if (shown >= n) { it.el.classList.add('typed-done'); it.done = true; return; }
    it.raf = requestAnimationFrame(step);
  };
  it.raf = requestAnimationFrame(step);
  return per * n;
}

export function initTypewriter() {
  document.querySelectorAll('[data-type]').forEach((el) => {
    items.push({ el, chars: split(el), started: false, done: false, raf: 0 });
  });
  if (prefs.reducedMotion || !('IntersectionObserver' in window)) {
    items.forEach((it) => { it.started = true; finish(it); });
    return;
  }

  // Elements in the same section cascade: each starts shortly after the previous.
  const cursor = new WeakMap();
  const io = new IntersectionObserver((entries) => {
    const now = performance.now();
    entries
      .filter((e) => e.isIntersecting || e.boundingClientRect.bottom < 0)
      .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left)
      .forEach((e) => {
        const it = items.find((x) => x.el === e.target);
        io.unobserve(e.target);
        if (!it) return;
        if (!e.isIntersecting) { it.started = true; finish(it); return; } // already scrolled past
        const group = it.el.closest('section, header, footer') || document.body;
        const at = Math.max(now, cursor.get(group) || 0);
        const dur = play(it, at - now) || 0;
        cursor.set(group, at + Math.min(dur * 0.5, 360) + 60);
      });
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0.01 });
  items.forEach((it) => io.observe(it.el));

  prefs.on((key) => {
    if (key === 'motion' && prefs.reducedMotion) items.forEach((it) => { it.started = true; finish(it); });
  });
}
