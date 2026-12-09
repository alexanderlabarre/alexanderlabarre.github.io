// Top navigation: mega menu (desktop), full-screen menu (mobile), settings popover.
import { scroll } from './core.js';
import { prefs } from './prefs.js';
import { sound } from './sound.js';

export function initNav() {
  const head = document.querySelector('[data-head]');
  if (!head) return;
  const html = document.documentElement;
  const wrap = head.querySelector('[data-mega-wrap]');
  const inner = head.querySelector('[data-mega-inner]');
  const btns = [...head.querySelectorAll('[data-mega]')];
  const panels = [...head.querySelectorAll('[data-panel]')];
  const menuBtn = head.querySelector('[data-menu-btn]');
  const scrim = document.querySelector('[data-scrim]');
  const mobileQ = matchMedia('(max-width: 899px)');
  let current = null, closeTimer = 0, openTimer = 0;

  const panelFor = (name) => panels.find((p) => p.dataset.panel === name);

  function setHeight(panel) {
    head.style.setProperty('--mega-h', panel ? `${panel.offsetHeight}px` : '0px');
  }

  function open(name, { focus = false } = {}) {
    if (mobileQ.matches) return;
    clearTimeout(closeTimer);
    const panel = panelFor(name);
    if (!panel) return;
    const was = current;
    current = name;
    for (const p of panels) {
      const on = p === panel;
      p.hidden = false;
      p.classList.toggle('is-active', on);
      p.setAttribute('aria-hidden', on ? 'false' : 'true');
      p.inert = !on;
      if (on && was && was !== name) {
        const dir = btns.findIndex((b) => b.dataset.mega === name) > btns.findIndex((b) => b.dataset.mega === was) ? 1 : -1;
        p.style.setProperty('--from', `${dir * 24}px`);
      } else if (on) p.style.setProperty('--from', '0px');
    }
    for (const b of btns) b.setAttribute('aria-expanded', b.dataset.mega === name ? 'true' : 'false');
    setHeight(panel);
    head.classList.add('is-open');
    html.classList.add('mega-open');
    if (!was) sound.open();
    if (focus) panel.querySelector('a, button')?.focus();
  }

  function close({ returnFocus = false } = {}) {
    if (!current) return;
    const btn = btns.find((b) => b.dataset.mega === current);
    current = null;
    for (const b of btns) b.setAttribute('aria-expanded', 'false');
    for (const p of panels) { p.classList.remove('is-active'); p.inert = true; p.setAttribute('aria-hidden', 'true'); }
    setHeight(null);
    head.classList.remove('is-open');
    html.classList.remove('mega-open');
    sound.close();
    if (returnFocus) btn?.focus();
  }

  for (const b of btns) {
    const name = b.dataset.mega;
    b.addEventListener('click', () => (current === name ? close() : open(name)));
    b.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      clearTimeout(openTimer);
      openTimer = setTimeout(() => open(name), current ? 0 : 90);
    });
    b.addEventListener('pointerleave', () => clearTimeout(openTimer));
    b.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); open(name, { focus: true }); }
    });
  }
  head.addEventListener('pointerleave', (e) => {
    if (e.pointerType !== 'mouse' || !current) return;
    closeTimer = setTimeout(() => close(), 260);
  });
  head.addEventListener('pointerenter', () => clearTimeout(closeTimer));
  scrim?.addEventListener('click', () => { close(); closeMobile(); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (current) close({ returnFocus: true });
    if (html.classList.contains('menu-open')) { closeMobile(); menuBtn.focus(); }
    closeSettings(true);
  });
  // Leaving the menu with Tab closes it.
  head.addEventListener('focusout', (e) => {
    if (current && !head.contains(e.relatedTarget)) close();
  });
  // Arrow keys move between links inside an open panel.
  inner.addEventListener('keydown', (e) => {
    if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return;
    const panel = e.target.closest('[data-panel]'); if (!panel) return;
    const links = [...panel.querySelectorAll('a')];
    const i = links.indexOf(e.target); if (i < 0) return;
    e.preventDefault();
    links[(i + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length].focus();
  });
  panels.forEach((p) => { p.inert = true; p.setAttribute('aria-hidden', 'true'); });
  addEventListener('resize', () => { if (current) setHeight(panelFor(current)); });

  // Mobile menu: one sheet containing every category.
  function openMobile() {
    html.classList.add('menu-open');
    menuBtn.setAttribute('aria-expanded', 'true');
    menuBtn.setAttribute('aria-label', 'Close menu');
    panels.forEach((p) => { p.hidden = false; p.inert = false; p.setAttribute('aria-hidden', 'false'); });
    scroll.lock(true);
    sound.open();
  }
  function closeMobile() {
    if (!html.classList.contains('menu-open')) return;
    html.classList.remove('menu-open');
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.setAttribute('aria-label', 'Open menu');
    panels.forEach((p) => { p.inert = true; p.setAttribute('aria-hidden', 'true'); });
    scroll.lock(false);
    sound.close();
  }
  menuBtn?.addEventListener('click', () => (html.classList.contains('menu-open') ? closeMobile() : openMobile()));
  mobileQ.addEventListener('change', () => { close(); closeMobile(); });
  // Following a link closes the menus.
  head.addEventListener('click', (e) => { if (e.target.closest('[data-panel] a, .btn-contact')) { close(); closeMobile(); } });

  // Header state on scroll.
  const onScroll = () => head.classList.toggle('is-scrolled', window.scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // Settings popover.
  const setBtn = head.querySelector('[data-settings-btn]');
  const setPanel = document.getElementById('settings');
  function closeSettings(returnFocus) {
    if (!setPanel || setPanel.hidden) return;
    setPanel.hidden = true; setBtn.setAttribute('aria-expanded', 'false');
    if (returnFocus) setBtn.focus();
  }
  setBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    const show = setPanel.hidden;
    setPanel.hidden = !show; setBtn.setAttribute('aria-expanded', String(show));
    if (show) { close(); setPanel.querySelector('button')?.focus(); }
  });
  document.addEventListener('click', (e) => { if (setPanel && !setPanel.hidden && !setPanel.contains(e.target) && !setBtn.contains(e.target)) closeSettings(); });
  function sync() {
    for (const b of document.querySelectorAll('[data-pref]')) {
      b.setAttribute('aria-pressed', String(String(prefs.get(b.dataset.pref)) === b.dataset.value));
    }
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pref]'); if (!b) return;
    const k = b.dataset.pref; let v = b.dataset.value;
    if (k === 'sound') v = v === 'true';
    prefs.set(k, v); sync();
    if (k === 'sound' && v) sound.hello(); else sound.click();
  });
  prefs.on(sync); sync();
}
