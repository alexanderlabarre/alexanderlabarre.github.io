// Navigation: sliding hover pill, full-width mega menu with height morphing,
// blur scrim, mobile sheet, settings popover, and smooth anchor links.
import { prefs } from './prefs.js';
import { sound } from './sound.js';
import { smooth } from './smooth-scroll.js';

const PREVIEWS = {
  generate: { title: 'Generation · Researching', body: 'Accessible, small-scale solar that a household can own.' },
  store: { title: 'Storage · Exploring', body: 'Keeping the afternoon sun for the evening.' },
  distribute: { title: 'Distribution · Long-term', body: 'Homes sharing energy with each other and the grid.' },
  consume: { title: 'Consumption · Long-term', body: 'Lighting, appliances and control that waste less.' },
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

  /* ---- Mega menu ----
     Only the active panel is reachable: the others (and the whole mega when
     closed) are `inert`, so they can't be focused or read out. A click that
     lands right after a hover already opened the same menu keeps it open,
     so "hover Mission, click Mission" never closes what you just opened. */
  let openMenu = null;
  let openTimer = 0;
  let closeTimer = 0;
  let hoverOpened = { name: null, t: 0 };
  const order = triggers.map((t) => t.dataset.menu);
  const trig = (name) => triggers.find((t) => t.dataset.menu === name);

  function setHeight(panel) {
    nav.style.setProperty('--mega-h', `${panel ? panel.offsetHeight : 0}px`);
  }

  function open(name, how = 'click') {
    clearTimeout(closeTimer);
    clearTimeout(openTimer);
    const panel = panels.get(name);
    if (!panel) return;
    if (how === 'hover') hoverOpened = { name, t: performance.now() };
    if (openMenu === name) return;
    const from = order.indexOf(openMenu);
    const to = order.indexOf(name);
    panels.forEach((p, key) => {
      const on = key === name;
      // Incoming panel slides in from the side you moved toward; the outgoing one leaves the other way.
      if (from >= 0) p.style.setProperty('--dir', on ? String(Math.sign(to - from)) : String(-Math.sign(to - from)));
      else p.style.setProperty('--dir', '0');
      p.classList.toggle('is-active', on);
      p.inert = !on;
    });
    triggers.forEach((t) => t.setAttribute('aria-expanded', String(t.dataset.menu === name)));
    if (!openMenu) sound.whoosh();
    openMenu = name;
    mega.inert = false;
    nav.classList.add('is-open');
    scrim.classList.add('is-on');
    setHeight(panel);
    movePill(trig(name));
  }

  function close({ restoreFocus = false } = {}) {
    clearTimeout(openTimer);
    clearTimeout(closeTimer);
    if (!openMenu) return;
    const was = openMenu;
    openMenu = null;
    triggers.forEach((t) => t.setAttribute('aria-expanded', 'false'));
    nav.classList.remove('is-open');
    scrim.classList.remove('is-on');
    setHeight(null);
    panels.forEach((p) => { p.classList.remove('is-active'); p.inert = true; });
    mega.inert = true;
    movePill(null);
    if (restoreFocus) trig(was)?.focus();
  }

  const firstLink = (name) => panels.get(name)?.querySelector('a');

  triggers.forEach((t) => {
    const name = t.dataset.menu;
    t.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      clearTimeout(openTimer);
      // instant when switching categories, tiny intent delay on first open
      openTimer = setTimeout(() => open(name, 'hover'), openMenu ? 0 : 70);
    });
    t.addEventListener('pointerleave', () => clearTimeout(openTimer));
    t.addEventListener('click', () => {
      const justHovered = hoverOpened.name === name && performance.now() - hoverOpened.t < 600;
      if (openMenu === name && !justHovered) close();
      else { open(name); sound.click(); }
    });
    t.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || (e.key === 'Tab' && !e.shiftKey && openMenu === name)) {
        e.preventDefault();
        open(name);
        // wait a frame so the panel is no longer inert / hidden
        requestAnimationFrame(() => firstLink(name)?.focus());
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const all = [...links.querySelectorAll('.nav-link')];
        const i = all.indexOf(t) + (e.key === 'ArrowRight' ? 1 : -1);
        const next = all[(i + all.length) % all.length];
        e.preventDefault();
        next.focus();
        if (openMenu && next.dataset.menu) open(next.dataset.menu);
        else if (openMenu) close();
      }
    });
  });

  // Keyboard inside a panel: Shift+Tab from the first item returns to its trigger;
  // Tab past the last item continues to the next top-level link.
  panels.forEach((p, name) => {
    p.addEventListener('keydown', (e) => {
      const focusables = [...p.querySelectorAll('a, button')];
      const i = focusables.indexOf(document.activeElement);
      if (e.key === 'Tab' && e.shiftKey && i === 0) { e.preventDefault(); trig(name).focus(); }
      else if (e.key === 'Tab' && !e.shiftKey && i === focusables.length - 1) {
        e.preventDefault();
        const all = [...links.querySelectorAll('.nav-link')];
        const next = all[all.indexOf(trig(name)) + 1];
        close();
        (next || toggle).focus();
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const j = Math.max(0, Math.min(focusables.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)));
        focusables[j].focus();
      }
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
  scrim.addEventListener('click', () => close());
  mega.addEventListener('click', (e) => { if (e.target.closest('a')) close(); });
  // Outside press / focus leaving the header closes it
  document.addEventListener('pointerdown', (e) => { if (openMenu && !nav.contains(e.target)) close(); });
  nav.addEventListener('focusout', (e) => {
    if (openMenu && e.relatedTarget && !nav.contains(e.relatedTarget)) close();
  });

  // Preview card reacts to the hovered ecosystem item
  const pv = {
    art: nav.querySelector('[data-preview-art]'),
    title: nav.querySelector('[data-preview-title]'),
    body: nav.querySelector('[data-preview-body]'),
  };
  let pvKey = 'generate';
  function showPreview(key) {
    key = PREVIEWS[key] ? key : 'generate';
    if (key === pvKey) return;
    pvKey = key;
    const d = PREVIEWS[key];
    pv.art.style.opacity = '0';
    pv.art.style.transform = 'translateY(6px) scale(.98)';
    setTimeout(() => {
      if (pvKey !== key) return;
      pv.art.src = `assets/art/${key}.svg`;
      pv.title.textContent = d.title;
      pv.body.textContent = d.body;
      pv.art.style.opacity = '1';
      pv.art.style.transform = '';
    }, 140);
  }
  nav.querySelectorAll('[data-preview]').forEach((item) => {
    item.addEventListener('pointerenter', () => showPreview(item.dataset.preview));
    item.addEventListener('focus', () => showPreview(item.dataset.preview));
  });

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
    sheet.inert = !on;
    document.querySelector('main').inert = on;
    document.querySelector('footer').inert = on;
    document.documentElement.classList.toggle('lock-scroll', on);
    document.body.style.overflow = on ? 'hidden' : '';
    sheet.querySelectorAll('a').forEach((a, i) => { a.style.transitionDelay = on ? `${60 + i * 30}ms` : '0ms'; });
  }
  burger.addEventListener('click', () => {
    setMobile(!mobileOpen);
    if (mobileOpen) setTimeout(() => sheet.querySelector('a')?.focus({ preventScroll: true }), 80);
  });
  sheet.addEventListener('click', (e) => { if (e.target.closest('a')) setMobile(false); });

  /* ---- Settings popover ---- */
  const toggle = nav.querySelector('[data-settings-toggle]');
  const panel = document.querySelector('[data-settings]');
  let settingsOpen = false;
  function setSettings(on) {
    settingsOpen = on;
    toggle.setAttribute('aria-expanded', String(on));
    panel.classList.toggle('is-open', on);
    panel.inert = !on;
    if (on) {
      close();
      setTimeout(() => (panel.querySelector('[aria-checked="true"]') || panel.querySelector('button'))?.focus({ preventScroll: true }), 60);
    }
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
    if (openMenu) close({ restoreFocus: true });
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
