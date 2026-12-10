// Joule Generation 3 · product-site layer
// Built on the Generation 2 foundation (ice scrolling, curved media, nav, scrollspy, sound). Adds:
//   · PRODUCTS: one catalogue every concept and the product pages read from
//   · start(): boots a page with the lineup in the Products menu
//   · handoff: the hero's large jewel + wordmark glide into the navigation bar as you scroll
//     (the behaviour from 09 Pure Joule, generalised for any hero layout)
//   · [data-tilt]: product cut-outs lean toward the cursor, then drift gently when idle
//   · [data-tt]: a pre-rendered turntable that turns slowly in view and follows the cursor
//   · [data-float="0.08"]: soft scroll parallax
import { boot, ticker, prefs, pointer, scroll } from '../g2/boot.js';
import { NAV, SHARED } from '../g2/nav.js';
import { clamp } from '../g2/core.js';
import { mountDemo, mountFooter } from '../g2/demo.js';

export const ART = SHARED + 'art3/';
const HERE = new URL('./', import.meta.url);
export const PAGE = new URL('../../prototypes/products/', HERE).href;

export const PRODUCTS = [
  { slug: 'panel', name: 'Joule Panel', family: 'Solar', line: 'Solar you can simply plug in.', short: 'Plug-in solar',
    specs: [['400 W', 'peak output'], ['All-black', 'glass and frame'], ['1 plug', 'into any outdoor outlet']], img: 'panel', tint: '#E7ECEC' },
  { slug: 'battery', name: 'Joule Battery', family: 'Storage', line: 'Keep the sun for later.', short: 'Home battery',
    specs: [['2 kWh', 'usable storage'], ['Wall or floor', 'mounting'], ['Silent', 'no fans']], img: 'battery', tint: '#EEECE7' },
  { slug: 'hub', name: 'Joule Hub', family: 'Control', line: 'Energy goes where it’s needed.', short: 'Energy hub',
    specs: [['Live', 'flow at a glance'], ['3 sources', 'panel, battery, grid'], ['App', 'and on the dial']], img: 'hub', tint: '#E6EEEF' },
  { slug: 'lamp', name: 'Joule Lamp', family: 'Light', line: 'Daylight, saved for evening.', short: 'Rechargeable lamp',
    specs: [['40 h', 'on a charge'], ['USB-C', 'or the Hub'], ['Dimmable', 'warm white']], img: 'lamp', tint: '#E3EDEC' },
  { slug: 'plug', name: 'Joule Plug', family: 'Control', line: 'Make any outlet smarter.', short: 'Smart plug',
    specs: [['Schedules', 'run on sunshine'], ['Per device', 'energy use'], ['Hub', 'ready']], img: 'plug', tint: '#ECEDEA' },
];
export const bySlug = Object.fromEntries(PRODUCTS.map((p) => [p.slug, p]));
const concept = location.pathname.split('/').filter(Boolean).slice(-2, -1)[0] || '';
export const href = (slug) => `${PAGE}?p=${slug}${concept && concept !== 'products' ? `&from=${concept}` : ''}`;
export const img = (name, sm = false) => `${ART}${name}${sm ? '-sm' : ''}.webp`;
export const orderHref = (p) => `mailto:connect.joule@gmail.com?subject=${encodeURIComponent((p ? p.name : 'Joule') + ' order')}`;
export const ICON = { arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6"/></svg>' };

export const FOOT = 'A design concept for Joule’s product website. Product names, specifications and images are illustrative; images are computer-generated renders.';

function setNav() {
  NAV.products = {
    label: 'Products',
    intro: 'The Joule lineup.',
    cards: PRODUCTS.map((p) => ({ t: p.name, s: p.family, img: `art3/${p.img}-sm.webp`, href: href(p.slug) })),
  };
}

export async function start({ handoff = true, tone = 'auto', spy = {}, ready = [], demo = null, footer = true } = {}) {
  document.documentElement.classList.add('g3');
  setNav();
  if (demo) mountDemo(document.querySelector(demo.el || '[data-demo]'), { img: demo.img || 'art3/terrace.webp', depth: '', alt: demo.alt || 'Render of the Joule Panel on a sunny terrace', link: true });
  if (footer) mountFooter(document.querySelector('main')?.parentElement || document.body, { text: FOOT });
  await boot({ nav: { logo: handoff ? 'manual' : 'always', tone }, spy: { startAfter: '[data-hero]', ...spy }, ready });
  if (handoff) initHandoff();
  initTilt(); initTurntables(); initFloat();
}

/* ---------------------------------------------------------------- handoff */
// Visible jewel bounds inside each image (the two files have different transparent padding).
const BIG = { x0: 196 / 1219, y0: 164 / 1025, x1: 1008 / 1219, y1: 921 / 1025 };
const SMALL = { x0: 31 / 192, y0: 41 / 192, x1: 159 / 192, y1: 160 / 192 };
const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function initHandoff() {
  const head = document.querySelector('.g2-head');
  const brand = document.querySelector('.g3-brand');
  if (!brand) { head.classList.add('show-logo'); return; }
  const J = brand.querySelector('.g3-jw'), W = brand.querySelector('.g3-ww');
  const nJ = head.querySelector('.g2-logo .j-lockup-jewel'), nW = head.querySelector('.g2-logo .j-word');
  if (prefs.reduced || !J || !W) {
    // No travel: the nav logo simply appears once the hero lockup has scrolled away.
    const io = new IntersectionObserver(([e]) => head.classList.toggle('show-logo', !e.isIntersecting), { rootMargin: '-60px 0px 0px 0px' });
    io.observe(brand); return;
  }
  let M = null;
  function measure() {
    J.style.transform = W.style.transform = 'none';
    const sy = scrollY;
    const a = J.getBoundingClientRect(), b = W.getBoundingClientRect();
    // The hidden nav logo sits 8px higher (it slides down when shown): measure its resting place.
    const off = head.classList.contains('show-logo') ? 0 : 8;
    const n0 = nJ.getBoundingClientRect(), w0 = nW.getBoundingClientRect();
    const n = { left: n0.left, top: n0.top + off, width: n0.width, height: n0.height }, w = { left: w0.left, top: w0.top + off, width: w0.width };
    const sj = (n.width * (SMALL.x1 - SMALL.x0)) / (a.width * (BIG.x1 - BIG.x0));
    M = {
      j: { s: sj, x: a.left, y: a.top + sy, tx: n.left + n.width * SMALL.x0 - a.width * BIG.x0 * sj, ty: n.top + n.height * SMALL.y0 - a.height * BIG.y0 * sj },
      w: { s: w.width / b.width, x: b.left, y: b.top + sy, tx: w.left, ty: w.top },
      // Dock over exactly the scroll distance the jewel must rise, so the lockup always moves ahead
      // of the content below it and never crosses the headline.
      R: Math.max(120, a.top + sy - (n.top + n.height * SMALL.y0 - a.height * BIG.y0 * sj)),
    };
    last = -1;
  }
  let last = -1;
  measure();
  addEventListener('resize', () => requestAnimationFrame(measure));
  document.fonts?.ready.then(() => requestAnimationFrame(measure));
  // The lockup's on-screen position is interpolated from where it started to the nav slot; the
  // translate cancels the page's own scroll so the glide is smooth and never leaves the screen.
  const place = (el, o, e) => {
    const y = o.y + (o.ty - o.y) * e;
    el.style.transform = `translate(${(o.tx - o.x) * e}px, ${y - (o.y - scrollY)}px) scale(${Math.pow(o.s, e)})`;
  };
  ticker.add(() => {
    const p = clamp(scrollY / M.R);
    if (p === last) return;
    last = p;
    const e = 1 - Math.pow(1 - p, 2.2);   // ease-out: always at or ahead of the scroll
    place(J, M.j, e); place(W, M.w, e);
    brand.classList.toggle('is-moving', p > 0);
    brand.style.setProperty('--hand', p.toFixed(3));
    const docked = p >= 1;
    J.style.visibility = W.style.visibility = docked ? 'hidden' : 'visible';
    head.classList.toggle('show-logo', docked);
  }, 2);
}

/* ---------------------------------------------------------------- tilt */
function initTilt() {
  const els = [...document.querySelectorAll('[data-tilt]')];
  if (!els.length) return;
  const st = els.map((el) => ({ el, x: 0, y: 0, amp: +(el.dataset.tilt || 7), seed: Math.random() * 10, vis: true }));
  const io = new IntersectionObserver((es) => es.forEach((e) => { const s = st.find((q) => q.el === e.target); if (s) s.vis = e.isIntersecting; }));
  st.forEach((s) => io.observe(s.el));
  ticker.add((now, dt) => {
    if (prefs.reduced) return;
    const k = 1 - Math.exp(-dt / 220);
    for (const s of st) {
      if (!s.vis) continue;
      const r = s.el.getBoundingClientRect();
      const near = pointer.fine && now - pointer.moved < 2500 && pointer.px > r.left - 200 && pointer.px < r.right + 200 && pointer.py > r.top - 200 && pointer.py < r.bottom + 200;
      const t = now / 1000 + s.seed;
      const tx = near ? clamp(((pointer.px - r.left) / r.width) * 2 - 1, -1.3, 1.3) : Math.sin(t * 0.5) * 0.35;
      const ty = near ? clamp(((pointer.py - r.top) / r.height) * 2 - 1, -1.3, 1.3) : Math.cos(t * 0.4) * 0.25;
      s.x += (tx - s.x) * k; s.y += (ty - s.y) * k;
      s.el.style.transform = `perspective(1400px) rotateY(${(s.x * s.amp).toFixed(2)}deg) rotateX(${(-s.y * s.amp * 0.6).toFixed(2)}deg) translate3d(${(s.x * 6).toFixed(1)}px, ${(s.y * 4).toFixed(1)}px, 0)`;
    }
  }, 6);
}

/* ---------------------------------------------------------------- turntable */
function initTurntables() {
  for (const el of document.querySelectorAll('[data-tt]')) {
    const cols = 6, rows = 4, n = 24;
    el.style.backgroundImage = `url("${ART}${el.dataset.tt}-tt.webp")`;
    el.style.backgroundSize = `${cols * 100}% ${rows * 100}%`;
    let f = 0, vis = false, hover = false, target = 0;
    new IntersectionObserver(([e]) => { vis = e.isIntersecting; }).observe(el);
    const host = el.closest('[data-tt-host]') || el;
    host.addEventListener('pointermove', (e) => { const r = host.getBoundingClientRect(); hover = true; target = clamp((e.clientX - r.left) / r.width) * (n - 1); });
    host.addEventListener('pointerleave', () => { hover = false; });
    const show = (i) => { const c = i % cols, r = Math.floor(i / cols); el.style.backgroundPosition = `${(c / (cols - 1)) * 100}% ${(r / (rows - 1)) * 100}%`; };
    show(0);
    ticker.add((now, dt) => {
      if (!vis) return;
      if (hover) f += (target - f) * (1 - Math.exp(-dt / 90));
      else if (!prefs.reduced) f = (f + dt * 0.006) % n;      // one turn every ~4 s
      show(((Math.round(f) % n) + n) % n);
    }, 7);
  }
}

/* ---------------------------------------------------------------- float */
function initFloat() {
  const els = [...document.querySelectorAll('[data-float]')].map((el) => ({ el, k: +el.dataset.float || 0.08 }));
  if (!els.length || prefs.reduced) return;
  ticker.add(() => {
    const h = innerHeight;
    for (const o of els) {
      const r = o.el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > h + 200) continue;
      const c = (r.top + r.height / 2 - h / 2) / h;
      o.el.style.translate = `0 ${(-c * o.k * 100).toFixed(2)}px`;
    }
  }, 6);
}

/* ---------------------------------------------------------------- markup helpers */
export const brandMarkup = (cls = '') => `<div class="g3-brand ${cls}" aria-hidden="true">
  <span class="g3-jw"><img class="g3-jewel" src="${SHARED}brand/joule-jewel.webp" alt="" width="1219" height="1025"></span>
  <span class="g3-ww"><span class="j-word g3-word"></span></span></div>`;

export function tile(p, { cls = '', sm = true, cta = true } = {}) {
  return `<article class="g3-tile ${cls}" style="--tint:${p.tint}">
    <a class="g3-tile-link" href="${href(p.slug)}" aria-label="${p.name}"></a>
    <div class="g3-tile-copy"><span class="g3-fam">${p.family}</span><h3>${p.name}</h3><p>${p.line}</p>
    ${cta ? `<div class="g3-ctas"><a class="g3-btn sm" href="${href(p.slug)}">Learn more</a><a class="g3-btn sm ghost" href="${orderHref(p)}">Order</a></div>` : ''}</div>
    <div class="g3-tile-art"><img src="${img(p.img, sm)}" alt="${p.name}" loading="lazy" data-tilt="6"></div>
  </article>`;
}

export { ticker, prefs, pointer, scroll, clamp };
