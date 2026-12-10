// Joule Generation 2 · primary navigation
// A top bar whose categories expand into a blurred mega panel (Apple / Tesla style). The panel's
// height glides between categories; the page behind blurs. On small screens the menu icon morphs
// into an X and opens a full sheet with accordion groups whose + rotates 45° into ×.
// Destinations are real pages of the current Joule site, so no link points at something invented.
import { prefs, scroll } from './core.js';
import { sound } from './sound.js';

const SHARED = new URL('../', import.meta.url).href;
const SITE = 'https://alexanderlabarre.github.io/Joule/';
const EMAIL = 'connect.joule@gmail.com';

export const NAV = {
  products: {
    label: 'Products',
    intro: 'What Joule is building. Nothing here is on sale yet.',
    cards: [
      { t: 'Plug-in solar kit', s: 'In development', img: 'art2/kit-hero-sm.webp', href: SITE + 'products/' },
      { t: 'Home battery', s: 'Planned', img: 'art2/battery-sm.webp', href: SITE + 'products/' },
      { t: 'Energy at home', s: 'Exploring', img: 'art2/home-dusk-sm.webp', href: SITE + 'products/' },
    ],
  },
  tools: {
    label: 'Tools',
    intro: 'Free tools for understanding your energy.',
    links: [
      { t: 'Solar estimator', s: 'Preview', href: SITE + 'tools/#estimator' },
      { t: 'Joule converter', s: 'Live', href: SITE + 'tools/#converter' },
      { t: 'One Joule, a short story', s: 'Live', href: SITE + 'one-joule/' },
    ],
  },
  company: {
    label: 'Company',
    intro: 'A new energy technology company.',
    links: [
      { t: 'About Joule', href: SITE + 'company/' },
      { t: 'Progress', href: SITE + 'company/#progress' },
      { t: 'Contact', href: 'mailto:' + EMAIL },
    ],
  },
};

const ico = {
  sun: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6"/></svg>',
};

function lockup(cls = '') {
  return `<span class="j-lockup ${cls}"><img class="j-lockup-jewel" src="${SHARED}brand/joule-jewel-192.png" alt="" width="192" height="192"><span class="j-word" aria-hidden="true"></span></span>`;
}
export { lockup, SHARED, SITE, EMAIL };

export function mountNav({ logo = 'always', tone = 'auto' } = {}) {
  const head = document.createElement('header');
  head.className = 'g2-head';
  head.dataset.logo = logo;
  head.dataset.tone = tone;
  const cats = Object.entries(NAV);
  head.innerHTML = `
    <div class="g2-bar">
      <a class="g2-logo" href="#top" aria-label="Joule, back to top">${lockup()}</a>
      <nav class="g2-menu" aria-label="Primary">
        ${cats.map(([k, c]) => `<button type="button" class="g2-cat" data-cat="${k}" aria-expanded="false" aria-controls="g2-p-${k}">${c.label}</button>`).join('')}
        <a class="g2-cat" href="mailto:${EMAIL}">Contact</a>
      </nav>
      <div class="g2-actions">
        <button type="button" class="g2-icon" data-settings aria-expanded="false" aria-label="Display and sound settings">${ico.sun}</button>
        <button type="button" class="g2-burger" data-burger aria-expanded="false" aria-label="Open menu"><span></span><span></span></button>
      </div>
    </div>
    <div class="g2-mega" data-mega>
      ${cats.map(([k, c]) => `
        <div class="g2-panel" id="g2-p-${k}" data-panel="${k}" role="region" aria-label="${c.label}">
          <p class="g2-panel-intro">${c.intro}</p>
          ${c.cards ? `<div class="g2-cards">${c.cards.map((x) => `
            <a class="g2-card" href="${x.href}" ${x.href.startsWith('http') ? 'target="_blank" rel="noopener"' : ''}>
              <span class="g2-card-img"><img src="${SHARED}${x.img}" alt="" loading="lazy"></span>
              <span class="g2-card-t">${x.t}</span><span class="g2-chip">${x.s}</span>
            </a>`).join('')}</div>` : ''}
          ${c.links ? `<ul class="g2-links">${c.links.map((x) => `<li><a href="${x.href}" ${x.href.startsWith('http') ? 'target="_blank" rel="noopener"' : ''}>${x.t}${x.s ? `<span class="g2-chip">${x.s}</span>` : ''}</a></li>`).join('')}</ul>` : ''}
        </div>`).join('')}
    </div>
    <div class="g2-settings" data-settings-pop role="dialog" aria-label="Settings" hidden>
      <div class="g2-set"><span>Appearance</span><div class="g2-seg" data-pref="theme"><button type="button" data-v="light">Light</button><button type="button" data-v="dark">Dark</button></div></div>
      <div class="g2-set"><span>Sound</span><div class="g2-seg" data-pref="sound"><button type="button" data-v="false">Off</button><button type="button" data-v="true">On</button></div></div>
      <div class="g2-set"><span>Motion</span><div class="g2-seg" data-pref="motion"><button type="button" data-v="auto">Full</button><button type="button" data-v="reduce">Reduced</button></div></div>
    </div>
    <div class="g2-sheet" data-sheet hidden>
      <div class="g2-sheet-in">
        ${cats.map(([k, c]) => `
          <div class="g2-acc">
            <button type="button" class="g2-acc-btn" aria-expanded="false">${c.label}<i class="g2-plus" aria-hidden="true"></i></button>
            <div class="g2-acc-body"><div>
              ${(c.cards || c.links).map((x) => `<a href="${x.href}" ${x.href.startsWith('http') ? 'target="_blank" rel="noopener"' : ''}>${x.t}${x.s ? `<span class="g2-chip">${x.s}</span>` : ''}</a>`).join('')}
            </div></div>
          </div>`).join('')}
        <a class="g2-sheet-mail" href="mailto:${EMAIL}">${EMAIL}</a>
      </div>
    </div>`;
  document.body.prepend(head);
  const scrim = document.createElement('div');
  scrim.className = 'g2-scrim'; scrim.setAttribute('aria-hidden', 'true');
  head.after(scrim);

  const mega = head.querySelector('[data-mega]');
  const btns = [...head.querySelectorAll('.g2-cat[data-cat]')];
  let open = null, closeT = 0, openT = 0;
  function show(k) {
    clearTimeout(closeT);
    if (open === k) return;
    const was = open; open = k;
    btns.forEach((b) => b.setAttribute('aria-expanded', String(b.dataset.cat === k)));
    head.querySelectorAll('[data-panel]').forEach((p) => {
      p.classList.toggle('is-on', p.dataset.panel === k);
      p.classList.toggle('from-left', was && btns.findIndex((b) => b.dataset.cat === k) > btns.findIndex((b) => b.dataset.cat === was));
    });
    const panel = head.querySelector(`[data-panel="${k}"]`);
    head.style.setProperty('--mega-h', panel.offsetHeight + 'px');
    head.classList.add('mega-open'); document.documentElement.classList.add('g2-mega-open');
    if (!was) sound.open();
  }
  function hide() {
    if (!open) return;
    open = null;
    btns.forEach((b) => b.setAttribute('aria-expanded', 'false'));
    head.style.setProperty('--mega-h', '0px');
    head.classList.remove('mega-open'); document.documentElement.classList.remove('g2-mega-open');
    head.querySelectorAll('[data-panel]').forEach((p) => p.classList.remove('is-on'));
  }
  btns.forEach((b) => {
    b.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'mouse') return; clearTimeout(openT); openT = setTimeout(() => show(b.dataset.cat), open ? 0 : 70); });
    b.addEventListener('pointerleave', () => clearTimeout(openT));
    b.addEventListener('click', () => (open === b.dataset.cat ? hide() : show(b.dataset.cat)));
  });
  head.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') closeT = setTimeout(hide, 200); });
  head.addEventListener('pointerenter', () => clearTimeout(closeT));
  head.querySelector('.g2-menu a').addEventListener('pointerenter', () => { closeT = setTimeout(hide, 120); });
  head.querySelector('.g2-logo').addEventListener('pointerenter', () => { closeT = setTimeout(hide, 120); });
  scrim.addEventListener('click', () => { hide(); closeSheet(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { hide(); closeSettings(); closeSheet(); } });
  head.addEventListener('focusout', () => setTimeout(() => { if (!head.contains(document.activeElement)) { hide(); } }, 0));

  // Settings
  const setBtn = head.querySelector('[data-settings]'), pop = head.querySelector('[data-settings-pop]');
  function syncSettings() {
    pop.querySelectorAll('[data-pref]').forEach((seg) => {
      const k = seg.dataset.pref, v = String(prefs[k]);
      seg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
    });
  }
  function closeSettings() { pop.hidden = true; setBtn.setAttribute('aria-expanded', 'false'); }
  setBtn.addEventListener('click', (e) => { e.stopPropagation(); hide(); pop.hidden = !pop.hidden; setBtn.setAttribute('aria-expanded', String(!pop.hidden)); syncSettings(); });
  pop.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-v]'); if (!b) return;
    const k = b.parentElement.dataset.pref; let v = b.dataset.v;
    if (k === 'sound') v = v === 'true';
    prefs.set(k, v); syncSettings();
    if (k === 'sound' && v) sound.on(); else sound.tick();
  });
  document.addEventListener('click', (e) => { if (!pop.hidden && !pop.contains(e.target) && e.target !== setBtn) closeSettings(); });

  // Mobile sheet
  const burger = head.querySelector('[data-burger]'), sheet = head.querySelector('[data-sheet]');
  function openSheet() {
    sheet.hidden = false; requestAnimationFrame(() => head.classList.add('sheet-open'));
    burger.setAttribute('aria-expanded', 'true'); burger.setAttribute('aria-label', 'Close menu');
    scroll.lock(true); sound.open();
  }
  function closeSheet() {
    if (!head.classList.contains('sheet-open')) return;
    head.classList.remove('sheet-open');
    burger.setAttribute('aria-expanded', 'false'); burger.setAttribute('aria-label', 'Open menu');
    scroll.lock(false); sound.close();
    setTimeout(() => { if (!head.classList.contains('sheet-open')) sheet.hidden = true; }, 420);
  }
  burger.addEventListener('click', () => (head.classList.contains('sheet-open') ? closeSheet() : openSheet()));
  head.querySelectorAll('.g2-acc-btn').forEach((b) => b.addEventListener('click', () => {
    const on = b.getAttribute('aria-expanded') !== 'true';
    b.setAttribute('aria-expanded', String(on)); b.parentElement.classList.toggle('is-open', on); sound.tick();
  }));

  // Bar state: transparent at the very top, frosted once scrolled; the small logo can wait until the
  // hero's large lockup has scrolled away (logo: 'after-hero').
  const hero = document.querySelector('[data-hero]');
  function onScroll() {
    head.classList.toggle('is-scrolled', scrollY > 8);
    if (logo === 'after-hero' && hero) head.classList.toggle('show-logo', hero.getBoundingClientRect().bottom < 90);
  }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  return head;
}
