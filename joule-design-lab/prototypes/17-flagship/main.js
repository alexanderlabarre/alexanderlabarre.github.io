// 17 · Flagship: Joule's brand hands off to the nav; the flagship product owns the first screen.
import { start, bySlug, tile, href, orderHref } from '../../shared/g3/g3.js';

document.querySelectorAll('[data-tiles]').forEach((el) => { el.innerHTML = el.dataset.tiles.split(' ').map((s) => tile(bySlug[s])).join(''); });
document.querySelectorAll('[data-href]').forEach((a) => { a.href = href(a.dataset.href); });
document.querySelectorAll('[data-order]').forEach((a) => { a.href = orderHref(bySlug[a.dataset.order]); });
await start({ demo: { img: 'art3/terrace.webp' } });
