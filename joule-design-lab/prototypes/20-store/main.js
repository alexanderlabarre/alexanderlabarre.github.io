// 20 · Store: a shop-like homepage. Family filters, cards (the lamp card turns), bundles.
import { start, bySlug, PRODUCTS, tile, href, orderHref, img, ticker, clamp, pointer, prefs } from '../../shared/g3/g3.js';
document.querySelectorAll('[data-tiles]').forEach((el) => { el.innerHTML = el.dataset.tiles.split(' ').map((s) => tile(bySlug[s])).join(''); });
document.querySelectorAll('[data-href]').forEach((a) => { a.href = href(a.dataset.href); });
document.querySelectorAll('[data-order]').forEach((a) => { a.href = orderHref(bySlug[a.dataset.order]); });
const grid = document.querySelector('[data-grid]');
grid.innerHTML = PRODUCTS.map((p) => `<a class="card" href="${href(p.slug)}" data-fam="${p.family}" style="--tint:${p.tint}" ${p.slug === 'lamp' ? 'data-tt-host' : ''}>
  <span class="card-art">${p.slug === 'lamp' ? '<span class="g3-tt" data-tt="lamp" role="img" aria-label="Joule Lamp, turning"></span>' : `<img src="${img(p.img, true)}" alt="${p.name}" loading="lazy">`}</span>
  <span class="g3-fam">${p.family}</span><b>${p.name}</b><p>${p.line}</p><span class="g3-more">Learn more <svg viewBox="0 0 24 24"><path d="M5 12h13M13 6l6 6-6 6"/></svg></span></a>`).join('');
const cats = [...document.querySelectorAll('.cats button')];
cats.forEach((b) => b.addEventListener('click', () => {
  cats.forEach((c) => c.classList.toggle('is-on', c === b));
  const k = b.dataset.cat;
  grid.querySelectorAll('.card').forEach((c) => {
    const on = k === 'all' || c.dataset.fam === k;
    c.classList.toggle('is-out', !on);
    if (on && !prefs.reduced) c.animate([{ opacity: 0, transform: 'translateY(14px) scale(.98)' }, { opacity: 1, transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' });
  });
}));
await start({ handoff: false });
