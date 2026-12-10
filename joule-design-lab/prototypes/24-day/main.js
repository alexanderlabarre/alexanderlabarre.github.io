// 24 · A Day: chapters from morning to night. As you scroll, the page colour moves through the day.
import { start, bySlug, PRODUCTS, tile, href, orderHref, img, ticker, clamp, pointer, prefs } from '../../shared/g3/g3.js';
document.querySelectorAll('[data-tiles]').forEach((el) => { el.innerHTML = el.dataset.tiles.split(' ').map((s) => tile(bySlug[s])).join(''); });
document.querySelectorAll('[data-href]').forEach((a) => { a.href = href(a.dataset.href); });
document.querySelectorAll('[data-order]').forEach((a) => { a.href = orderHref(bySlug[a.dataset.order]); });
const secs = [...document.querySelectorAll('[data-sky]')];
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const cols = secs.map((s) => hex(s.dataset.sky));
ticker.add(() => {
  const mid = innerHeight * 0.55;
  let i = 0; for (let k = 0; k < secs.length; k++) if (secs[k].getBoundingClientRect().top < mid) i = k;
  const j = Math.min(secs.length - 1, i + 1);
  const r0 = secs[i].getBoundingClientRect(), r1 = secs[j].getBoundingClientRect();
  const t = j > i ? clamp((mid - r0.top) / Math.max(1, r1.top - r0.top)) : 0;
  const c = cols[i].map((v, n) => Math.round(v + (cols[j][n] - v) * t));
  document.body.style.setProperty('--sky', `rgb(${c.join(',')})`);
}, 4);
await start({ demo: { img: 'art3/terrace.webp' } });
