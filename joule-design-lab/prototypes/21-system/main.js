// 21 · System: the Hub at the centre; energy visibly flows along the links. Hover a product to trace it.
import { start, bySlug, PRODUCTS, tile, href, orderHref, img, ticker, clamp, pointer, prefs } from '../../shared/g3/g3.js';
document.querySelectorAll('[data-tiles]').forEach((el) => { el.innerHTML = el.dataset.tiles.split(' ').map((s) => tile(bySlug[s])).join(''); });
document.querySelectorAll('[data-href]').forEach((a) => { a.href = href(a.dataset.href); });
document.querySelectorAll('[data-order]').forEach((a) => { a.href = orderHref(bySlug[a.dataset.order]); });
const orbit = document.querySelector('[data-orbit]');
new IntersectionObserver(([e]) => { if (e.isIntersecting) orbit.classList.add('is-in'); }, { threshold: 0.3 }).observe(orbit);
orbit.querySelectorAll('[data-node]').forEach((n) => {
  n.addEventListener('pointerenter', () => { const k = n.dataset.node; orbit.classList.add('is-focus'); orbit.querySelectorAll('.flows path').forEach((p) => p.classList.toggle('is-on', k === 'hub' || p.dataset.from === k)); });
  n.addEventListener('pointerleave', () => orbit.classList.remove('is-focus'));
});
await start({ demo: { img: 'art3/terrace.webp' } });
