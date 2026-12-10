// Shared product page: ?p=panel|battery|hub|lamp|plug (&from=<concept folder> adds a way back).
import { start, PRODUCTS, bySlug, img, orderHref, tile, href, ART } from '../../shared/g3/g3.js';

const q = new URLSearchParams(location.search);
const p = bySlug[q.get('p')] || PRODUCTS[0];
document.title = `${p.name} · Joule`;
const $ = (s) => document.querySelector(s);
const set = (k, v) => document.querySelectorAll(`[data-f="${k}"]`).forEach((e) => { if (e.tagName === 'IMG') { e.src = v; e.alt = p.name; } else if (e.tagName === 'A') e.href = v; else e.textContent = v; });
set('family', p.family); set('name', p.name); set('line', p.line); set('order', orderHref(p)); set('img', img(p.img));
const scene = { panel: 'terrace', battery: 'interior', hub: 'interior', lamp: 'interior', plug: 'terrace' }[p.slug];
set('scene', `${ART}${scene}.webp`);
$('[data-specs]').innerHTML = p.specs.map(([b, s]) => `<div><b>${b}</b><span>${s}</span></div>`).join('');
const others = { panel: ['battery', 'plug', 'hub'], battery: ['panel', 'hub'], hub: ['panel', 'battery', 'plug'], lamp: ['hub', 'battery'], plug: ['hub', 'panel'] }[p.slug];
$('[data-with]').innerHTML = others.map((s) => tile(bySlug[s])).join('');
$('[data-compare]').innerHTML = PRODUCTS.map((x) => `<a class="pp-col ${x === p ? 'is-here' : ''}" href="${href(x.slug)}"><img src="${img(x.img, true)}" alt="" loading="lazy"><b>${x.name}</b><small>${x.short}</small>${x.specs.map(([b, s]) => `<div class="row">${b}<span>${s}</span></div>`).join('')}</a>`).join('');
const from = q.get('from');
if (from && /^[0-9a-z-]+$/.test(from)) { const b = $('[data-back]'); b.hidden = false; b.href = `../${from}/`; }
await start({ handoff: false });
