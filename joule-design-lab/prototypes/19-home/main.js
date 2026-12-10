// 19 · Warm Home: the hero is a room; pulsing points name the products in it and link to them.
import { start, bySlug, PRODUCTS, tile, href, orderHref, img, ticker, clamp, pointer, prefs } from '../../shared/g3/g3.js';
document.querySelectorAll('[data-tiles]').forEach((el) => { el.innerHTML = el.dataset.tiles.split(' ').map((s) => tile(bySlug[s])).join(''); });
document.querySelectorAll('[data-href]').forEach((a) => { a.href = href(a.dataset.href); });
document.querySelectorAll('[data-order]').forEach((a) => { a.href = orderHref(bySlug[a.dataset.order]); });
// Name each product briefly once the room has settled, so the points read as products.
const spots = [...document.querySelectorAll('.g3-spot')];
setTimeout(() => spots.forEach((s, i) => setTimeout(() => { s.classList.add('is-hint'); setTimeout(() => s.classList.remove('is-hint'), 1800); }, i * 350)), 1600);
await start({ handoff: false });
