// Navigation: sliding hover pill, full-width mega menu with height morphing,
// blur scrim, mobile sheet, settings popover, and smooth anchor links.
import { prefs } from './prefs.js';
import { sound } from './sound.js';
import { smooth } from './smooth-scroll.js';

const PREVIEWS = {
  generate: {
    title: 'Generation · Current focus',
    body: 'Accessible, small-scale solar that a household can own.',
    art: `<svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid meet"><circle cx="300" cy="70" r="60" fill="#F2B65A" opacity=".18"/><circle cx="300" cy="70" r="28" fill="#F2B65A"/><g transform="translate(60 150) skewX(-18)"><rect width="200" height="70" rx="10" fill="#123B48"/><path d="M66 0v70M133 0v70M0 35h200" stroke="#62AEB3" stroke-width="1.5" opacity=".7"/></g></svg>`,
  },
  store: {
    title: 'Storage · Exploring',
    body: 'Keeping the afternoon sun for the evening.',
    art: `<svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid meet"><rect x="160" y="40" width="80" height="160" rx="24" fill="none" stroke="currentColor" stroke-opacity=".35" stroke-width="3"/><rect x="170" y="90" width="60" height="100" rx="16" fill="#307C82"/><rect x="186" y="26" width="28" height="10" rx="4" fill="currentColor" opacity=".35"/></svg>`,
  },
  distribute: {
    title: 'Distribution · Long-term',
    body: 'Homes sharing energy with each other and the grid.',
    art: `<svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid meet"><path d="M80 170C150 90 250 90 320 170" fill="none" stroke="#62AEB3" stroke-width="4" stroke-dasharray="2 16" stroke-linecap="round"/><path d="M60 190v-28l26-20 26 20v28zM290 190v-28l26-20 26 20v28z" fill="currentColor" fill-opacity=".1" stroke="currentColor" stroke-opacity=".4" stroke-width="2.5" stroke-linejoin="round"/></svg>`,
  },
  consume: {
    title: 'Consumption · Long-term',
    body: 'Lighting, appliances, and control that waste less.',
    art: `<svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid meet"><circle cx="200" cy="100" r="64" fill="#F2B65A" opacity=".16"/><path d="M200 52a46 46 0 0 0-27 83c5 4 9 11 9 18v6h36v-6c0-7 4-14 9-18a46 46 0 0 0-27-83z" fill="#F2B65A" fill-opacity=".35" stroke="currentColor" stroke-opacity=".45" stroke-width="2.5"/></svg>`,
  },
};

export function initNav() {
  const nav = document.querySelector('[data-nav]');
  const links = nav.querySelector('.nav-links');
  const pill = nav.querySelector('.nav-pill');
  const mega = nav.querySelector('[data-mega]');
  const scrim = document.querySelector('[data-scrim]');
  const triggers = [...nav.querySelectorAll('[data-menu]')];
  const panels = new Map([...nav.querySelectorAll('[data-panel]')].map((p) => [p.dataset.panel, p]));

  /* ---- Sliding hover pill ---- */
  let pillVisible = false;
  function movePill(el) {
    if (!el) { pill.style.opacity = '0'; pillVisible = false; return; }
    const r = el.getBoundingClientRect();
    const pr = links.getBoundingClientRect();
    const x = r.left - pr.left;
    if (!pillVisible) {
      // appear in place, no slide-in from 0
      pill.style.transition = 'none';
      pill.style.transform = `translateX(${x}px)`;
      pill.style.width = `${r.width}px`;
      pill.getBoundingClientRect();
      pill.style.transition = '';
    }
    pill.style.transform = `translateX(${x}px)`;
    pill.style.width = `${r.width}px`;
    pill.style.opacity = '1';
    pillVisible = true;
  }
  links.querySelectorAll('.nav-link').forEach((el) => {
    el.addEventListener('pointerenter', () => { movePill(el); sound.tick(); });
    el.addEventListener('focus', () => movePill(el));
  });
  links.addEventListener('pointerleave', () => { if (!openMenu) movePill(null); });

  /* ---- Mega menu ---- */
  let openMenu = null;
  let openTimer = 0;
  let closeTimer = 0;

  function setHeight(panel) {
    const h = panel ? panel.offsetHeight : 0;
    nav.style.setProperty('--mega-h', `${h}px`);
  }

  function open(name) {
    clearTimeout(closeTimer);
    if (openMenu === name) return;
    const panel = panels.get(name);
    if (!panel) return;
    panels.forEach((p) => p.classList.toggle('is-active', p === panel));
    triggers.forEach((t) => t.setAttribute('aria-expanded', String(t.dataset.menu === name)));
    if (!openMenu) sound.whoosh();
    openMenu = name;
    nav.classList.add('is-open');
    mega.setAttribute('aria-hidden', 'false');
    scrim.classList.add('is-on');
    setHeight(panel);
    movePill(triggers.find((t) => t.dataset.menu === name));
  }

  function close() {
    clearTimeout(openTimer);
    if (!openMenu) return;
    openMenu = null;
    triggers.forEach((t) => t.setAttribute('aria-expanded', 'false'));
    nav.classList.remove('is-open');
    mega.setAttribute('aria-hidden', 'true');
    scrim.classList.remove('is-on');
    setHeight(null);
    panels.forEach((p) => p.classList.remove('is-active'));
    movePill(null);
  }

  triggers.forEach((t) => {
    t.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      clearTimeout(openTimer);
      // instant when switching categories, tiny intent delay on first open
      openTimer = setTimeout(() => open(t.dataset.menu), openMenu ? 0 : 70);
    });
    t.addEventListener('pointerleave', () => clearTimeout(openTimer));
    t.addEventListener('click', () => {
      if (openMenu === t.dataset.menu) close();
      else { open(t.dataset.menu); sound.click(); }
    });
  });

  nav.querySelectorAll('[data-nav-plain]').forEach((a) => a.addEventListener('pointerenter', () => {
    if (openMenu) closeTimer = setTimeout(close, 120);
  }));

  nav.addEventListener('pointerleave', (e) => {
    if (e.pointerType !== 'mouse') return;
    closeTimer = setTimeout(close, 180);
  });
  nav.addEventListener('pointerenter', () => clearTimeout(closeTimer));
  scrim.addEventListener('click', close);
  mega.addEventListener('click', (e) => { if (e.target.closest('a')) close(); });

  // Preview card reacts to the hovered ecosystem item
  const pv = {
    art: nav.querySelector('[data-preview-art]'),
    title: nav.querySelector('[data-preview-title]'),
    body: nav.querySelector('[data-preview-body]'),
  };
  const defaultPreview = { title: pv.title.textContent, body: pv.body.textContent, art: '' };
  function showPreview(key) {
    const d = PREVIEWS[key] || defaultPreview;
    pv.art.style.opacity = '0';
    requestAnimationFrame(() => {
      pv.art.innerHTML = d.art;
      pv.title.textContent = d.title;
      pv.body.textContent = d.body;
      pv.art.style.transition = 'opacity .35s';
      pv.art.style.opacity = '1';
    });
  }
  nav.querySelectorAll('[data-preview]').forEach((item) => {
    item.addEventListener('pointerenter', () => showPreview(item.dataset.preview));
    item.addEventListener('focus', () => showPreview(item.dataset.preview));
  });
  nav.querySelector('.mega-list')?.addEventListener('pointerleave', () => showPreview(null));
  showPreview('generate');

  /* ---- Hide on scroll down, show on scroll up ---- */
  let lastY = scrollY;
  let ticking = false;
  addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = scrollY;
      nav.classList.toggle('is-scrolled', y > 8);
      if (!openMenu && !settingsOpen && !mobileOpen) {
        if (y > lastY + 6 && y > 400) nav.classList.add('is-hidden');
        else if (y < lastY - 6) nav.classList.remove('is-hidden');
      }
      lastY = y;
      ticking = false;
    });
  }, { passive: true });

  /* ---- Mobile menu ---- */
  const burger = nav.querySelector('[data-burger]');
  const sheet = document.querySelector('[data-mobile-menu]');
  let mobileOpen = false;
  function setMobile(on) {
    mobileOpen = on;
    burger.setAttribute('aria-expanded', String(on));
    burger.setAttribute('aria-label', on ? 'Close menu' : 'Open menu');
    sheet.classList.toggle('is-open', on);
    sheet.setAttribute('aria-hidden', String(!on));
    document.documentElement.classList.toggle('lock-scroll', on);
    document.body.style.overflow = on ? 'hidden' : '';
    sheet.querySelectorAll('a').forEach((a, i) => { a.style.transitionDelay = on ? `${60 + i * 30}ms` : '0ms'; });
  }
  burger.addEventListener('click', () => setMobile(!mobileOpen));
  sheet.addEventListener('click', (e) => { if (e.target.closest('a')) setMobile(false); });

  /* ---- Settings popover ---- */
  const toggle = nav.querySelector('[data-settings-toggle]');
  const panel = document.querySelector('[data-settings]');
  let settingsOpen = false;
  function setSettings(on) {
    settingsOpen = on;
    toggle.setAttribute('aria-expanded', String(on));
    panel.classList.toggle('is-open', on);
    panel.setAttribute('aria-hidden', String(!on));
    if (on) { close(); panel.querySelector('button')?.focus({ preventScroll: true }); }
  }
  toggle.addEventListener('click', () => { setSettings(!settingsOpen); sound.click(); });
  document.addEventListener('pointerdown', (e) => {
    if (settingsOpen && !panel.contains(e.target) && !toggle.contains(e.target)) setSettings(false);
  });

  function syncSettings() {
    panel.querySelectorAll('[data-pref]').forEach((b) => {
      b.setAttribute('aria-checked', String(prefs.get(b.dataset.pref) === b.dataset.value));
    });
    panel.querySelectorAll('[data-pref-toggle]').forEach((b) => {
      b.setAttribute('aria-checked', String(!!prefs.get(b.dataset.prefToggle)));
    });
  }
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pref]');
    if (b) {
      if (b.dataset.pref === 'theme') switchTheme(b.dataset.value, b);
      else prefs.set(b.dataset.pref, b.dataset.value);
      sound.click();
    }
    const t = e.target.closest('[data-pref-toggle]');
    if (t) {
      const v = !prefs.get(t.dataset.prefToggle);
      prefs.set(t.dataset.prefToggle, v);
      if (t.dataset.prefToggle === 'sound' && v) sound.hello();
    }
    syncSettings();
  });
  prefs.on(syncSettings);
  syncSettings();

  /* ---- Escape closes everything ---- */
  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (openMenu) { close(); triggers[0]?.focus(); }
    if (settingsOpen) { setSettings(false); toggle.focus(); }
    if (mobileOpen) { setMobile(false); burger.focus(); }
  });

  /* ---- Smooth anchor links ---- */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href').slice(1);
    const el = id ? document.getElementById(id) : null;
    if (!el) return;
    e.preventDefault();
    close();
    nav.classList.remove('is-hidden');
    smooth.toElement(el, id === 'top' ? 0 : 72);
    history.replaceState(null, '', `#${id}`);
  });
}

/* Theme switch with a circular reveal from the button (View Transitions API),
   falling back to a gentle colour crossfade. */
function switchTheme(value, origin) {
  if (prefs.get('theme') === value) return;
  const root = document.documentElement;
  if (!document.startViewTransition || prefs.reducedMotion) {
    root.classList.add('theme-fade');
    prefs.set('theme', value);
    setTimeout(() => root.classList.remove('theme-fade'), 500);
    return;
  }
  const r = origin.getBoundingClientRect();
  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const vt = document.startViewTransition(() => prefs.set('theme', value));
  vt.ready.then(() => {
    root.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      { duration: 700, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' },
    );
  }).catch(() => {});
}
