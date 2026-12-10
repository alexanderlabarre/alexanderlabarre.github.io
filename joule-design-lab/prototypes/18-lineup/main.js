// 18 · Lineup: the whole family stands on one shelf in the first screen; each object links to its page.
import { start, bySlug, PRODUCTS, tile, href, orderHref, img, ticker, clamp, pointer, prefs } from '../../shared/g3/g3.js';
document.querySelectorAll('[data-tiles]').forEach((el) => { el.innerHTML = el.dataset.tiles.split(' ').map((s) => tile(bySlug[s])).join(''); });
document.querySelectorAll('[data-href]').forEach((a) => { a.href = href(a.dataset.href); });
document.querySelectorAll('[data-order]').forEach((a) => { a.href = orderHref(bySlug[a.dataset.order]); });
document.querySelectorAll('[data-specs]').forEach((el) => { el.innerHTML = bySlug[el.dataset.specs].specs.map(([b, s]) => `<div><b>${b}</b><span>${s}</span></div>`).join(''); });
await start();
