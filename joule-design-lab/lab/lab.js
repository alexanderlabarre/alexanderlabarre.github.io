// Joule Design Lab: gallery, preview with device sizes, full screen,
// favorites, aspect ratings and notes. Everything persists in localStorage.
import { PROTOTYPES, ASPECTS } from './prototypes.js';

const KEY = 'jouleDesignLab.v1';
const DEVICES = { desktop: null, tablet: [834, 1112], mobile: [390, 844] };
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------- State ---------- */
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { favorites: {}, ratings: {}, notes: {}, ui: {}, ...s };
  } catch { return { favorites: {}, ratings: {}, notes: {}, ui: {} }; }
}
const state = load();
const ui = Object.assign({ view: 'gallery', current: PROTOTYPES[0].id, device: 'desktop', drawer: true }, state.ui);
function save() { state.ui = ui; try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { toast('Could not save: storage is full or blocked'); } }

const byId = (id) => PROTOTYPES.find((p) => p.id === id) || PROTOTYPES[0];
const urlOf = (p) => `prototypes/${p.id}/index.html`;
const avg = (id) => {
  const r = state.ratings[id] || {};
  const v = Object.values(r).filter(Boolean);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0;
};

/* ---------- Toast ---------- */
let toastT = 0;
function toast(msg) {
  const t = $('[data-toast]');
  t.textContent = msg; t.classList.add('is-on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('is-on'), 1800);
}

/* ---------- Views ---------- */
function setView(v) {
  ui.view = v;
  document.body.dataset.view = v;
  $$('[data-view-btn]').forEach((b) => b.setAttribute('aria-current', String(b.dataset.viewBtn === v)));
  if (v === 'preview') { loadFrame(); layoutFrame(); }
  else { exitFs(); }
  if (v === 'gallery') renderGallery();
  if (v === 'compare') renderCompare();
  save();
}
$$('[data-view-btn]').forEach((b) => b.addEventListener('click', () => setView(b.dataset.viewBtn)));

/* ---------- Gallery ---------- */
function renderGallery() {
  const list = $('[data-cards]');
  list.textContent = '';
  for (const p of PROTOTYPES) {
    const li = document.createElement('li');
    li.className = 'card';
    const a = avg(p.id), notes = (state.notes[p.id] || []).length;
    li.innerHTML = `
      <button type="button" class="fav" aria-pressed="${!!state.favorites[p.id]}" aria-label="Favorite ${p.name}">${state.favorites[p.id] ? '★' : '☆'}</button>
      <button type="button" class="card-art" style="background:${p.swatch};color:${p.ink}" aria-label="Preview ${p.name}">
        <span class="card-num">${String(p.n).padStart(2, '0')}</span>
        <img class="thumb" src="lab/thumbs/${p.id}.jpg" alt="" loading="lazy" onerror="this.remove()">
      </button>
      <div class="card-body">
        <div class="card-title"><h2>${p.n}. ${p.name}</h2><span class="insp">${p.inspiration}</span></div>
        <p>${p.summary}</p>
        <div class="chips">${p.keywords.map((k) => `<span>${k}</span>`).join('')}</div>
      </div>
      <div class="card-foot"><span>${a ? `★ ${a.toFixed(1)} average` : 'Not rated yet'}</span><span>${notes} note${notes === 1 ? '' : 's'}</span></div>`;
    li.querySelector('.card-art').addEventListener('click', () => { ui.current = p.id; setView('preview'); });
    li.querySelector('.fav').addEventListener('click', (e) => { toggleFav(p.id); renderGallery(); });
    list.appendChild(li);
  }
}

/* ---------- Preview ---------- */
const frame = $('[data-frame]');
const wrap = $('[data-frame-wrap]');
const stage = $('[data-stage]');
let loadedSrc = '';

function loadFrame(force = false) {
  const p = byId(ui.current);
  const src = urlOf(p);
  if (force || loadedSrc !== src) { frame.src = src + (force ? `?r=${Date.now()}` : ''); loadedSrc = src; }
  $('[data-newtab]').href = src;
  $('[data-fs-name]').textContent = `${p.n}. ${p.name}`;
  renderRail();
  renderEval();
}

function layoutFrame() {
  const dev = DEVICES[ui.device];
  const sw = stage.clientWidth, sh = stage.clientHeight;
  let w, h, s = 1;
  if (!dev) { w = sw; h = sh; }
  else {
    [w, h] = dev;
    const pad = 32;
    s = Math.min(1, (sw - pad) / w, (sh - pad - 18) / h);
  }
  wrap.style.width = `${w}px`;
  wrap.style.height = `${h}px`;
  wrap.style.transform = `translate(-50%, -50%) scale(${s})`;
  $('[data-stage-label]').textContent = dev ? `${w} × ${h}${s < 1 ? ` · shown at ${Math.round(s * 100)}%` : ''}` : '';
}
new ResizeObserver(layoutFrame).observe(stage);

function setDevice(d) {
  ui.device = d;
  document.body.dataset.device = d;
  $$('[data-device]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.device === d)));
  layoutFrame(); save();
}
$$('[data-device]').forEach((b) => b.addEventListener('click', () => setDevice(b.dataset.device)));

function go(delta) {
  const i = PROTOTYPES.findIndex((p) => p.id === ui.current);
  ui.current = PROTOTYPES[(i + delta + PROTOTYPES.length) % PROTOTYPES.length].id;
  save();
  if (ui.view !== 'preview') setView('preview'); else loadFrame();
}
$('[data-prev]').addEventListener('click', () => go(-1));
$('[data-next]').addEventListener('click', () => go(1));
$('[data-reload]').addEventListener('click', () => loadFrame(true));

function renderRail() {
  const rail = $('[data-rail]');
  rail.textContent = '';
  for (const p of PROTOTYPES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-current', String(p.id === ui.current));
    const a = avg(p.id);
    b.innerHTML = `<span class="rn">${String(p.n).padStart(2, '0')}</span><span class="rt">${p.name}<small>${p.inspiration}</small></span><span class="rs">${state.favorites[p.id] ? '★' : ''}${a ? ` ${a.toFixed(1)}` : ''}</span>`;
    b.title = p.name;
    b.addEventListener('click', () => { ui.current = p.id; save(); loadFrame(); });
    rail.appendChild(b);
  }
}

/* ---------- Full screen ---------- */
const handle = $('[data-fs-handle]');
let hideT = 0;
function showHandle() {
  handle.classList.remove('is-hidden');
  clearTimeout(hideT);
  hideT = setTimeout(() => handle.classList.add('is-hidden'), 2200);
}
function enterFs() {
  if (ui.view !== 'preview') setView('preview');
  document.body.classList.add('fs');
  document.documentElement.requestFullscreen?.().catch(() => {});
  layoutFrame(); showHandle();
  $('[data-fullscreen]').setAttribute('aria-pressed', 'true');
}
function exitFs() {
  if (!document.body.classList.contains('fs')) return;
  document.body.classList.remove('fs');
  if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  layoutFrame();
  $('[data-fullscreen]').setAttribute('aria-pressed', 'false');
}
$('[data-fullscreen]').addEventListener('click', () => (document.body.classList.contains('fs') ? exitFs() : enterFs()));
$('[data-fs-exit]').addEventListener('click', exitFs);
$('[data-fs-prev]').addEventListener('click', () => { go(-1); showHandle(); });
$('[data-fs-next]').addEventListener('click', () => { go(1); showHandle(); });
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) exitFs(); });
// The iframe swallows mouse moves, so the handle wakes when the pointer reaches the top-left corner of the Lab layer.
addEventListener('mousemove', (e) => { if (e.clientY < 70 && e.clientX < 360) showHandle(); });
handle.addEventListener('mouseenter', () => { clearTimeout(hideT); handle.classList.remove('is-hidden'); });
handle.addEventListener('mouseleave', showHandle);
// A thin invisible hot zone above the iframe so the handle can always be summoned
const hot = document.createElement('div');
hot.style.cssText = 'position:fixed;left:0;top:0;width:320px;height:14px;z-index:49;display:none';
document.body.appendChild(hot);
hot.addEventListener('mouseenter', showHandle);
new MutationObserver(() => { hot.style.display = document.body.classList.contains('fs') ? 'block' : 'none'; }).observe(document.body, { attributes: true, attributeFilter: ['class'] });

/* ---------- Evaluation ---------- */
function toggleFav(id) {
  state.favorites[id] = !state.favorites[id];
  if (!state.favorites[id]) delete state.favorites[id];
  save();
  toast(state.favorites[id] ? 'Added to favorites' : 'Removed from favorites');
  if (ui.view === 'preview') { renderEval(); renderRail(); }
}
$('[data-fav]').addEventListener('click', () => toggleFav(ui.current));

let noteKind = 'like';
function renderEval() {
  const p = byId(ui.current);
  $('[data-ev-kicker]').textContent = `Prototype ${p.n} · ${p.inspiration}`;
  $('[data-ev-title]').textContent = p.name;
  const fav = $('[data-fav]');
  fav.setAttribute('aria-pressed', String(!!state.favorites[p.id]));
  fav.textContent = state.favorites[p.id] ? '★' : '☆';

  const box = $('[data-ratings]');
  box.textContent = '';
  const r = state.ratings[p.id] || {};
  for (const [key, label] of [['overall', 'Overall'], ...ASPECTS]) {
    const row = document.createElement('div');
    row.className = 'rating';
    row.innerHTML = `<span>${label}</span><div class="stars" role="radiogroup" aria-label="${label}"></div>`;
    const stars = row.querySelector('.stars');
    for (let i = 1; i <= 5; i++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(r[key] === i));
      b.setAttribute('aria-label', `${i} of 5`);
      b.textContent = '★';
      b.classList.toggle('on', (r[key] || 0) >= i);
      b.addEventListener('mouseenter', () => [...stars.children].forEach((s, k) => s.classList.toggle('h', k < i)));
      b.addEventListener('click', () => {
        state.ratings[p.id] ??= {};
        state.ratings[p.id][key] = state.ratings[p.id][key] === i ? 0 : i; // click again to clear
        save(); renderEval(); renderRail();
      });
      stars.appendChild(b);
    }
    stars.addEventListener('mouseleave', () => [...stars.children].forEach((s) => s.classList.remove('h')));
    box.appendChild(row);
  }

  const sel = $('[data-note-aspect]');
  if (!sel.options.length) {
    sel.innerHTML = `<option value="">General</option>${ASPECTS.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}`;
  }
  const list = $('[data-notes]');
  list.textContent = '';
  (state.notes[p.id] || []).slice().reverse().forEach((n) => list.appendChild(noteEl(p.id, n)));
}

function noteEl(id, n) {
  const li = document.createElement('li');
  li.className = `note ${n.kind}`;
  const aspect = ASPECTS.find(([k]) => k === n.aspect)?.[1] || 'General';
  const when = new Date(n.at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  li.innerHTML = `<small>${n.kind[0].toUpperCase() + n.kind.slice(1)} · ${aspect} · ${when}</small><p></p><button type="button" class="del" aria-label="Delete note">×</button>`;
  li.querySelector('p').textContent = n.text;
  li.querySelector('.del').addEventListener('click', () => {
    state.notes[id] = (state.notes[id] || []).filter((x) => x.at !== n.at);
    save(); renderEval(); if (ui.view === 'compare') renderCompare();
  });
  return li;
}

$$('[data-kind]').forEach((b) => b.addEventListener('click', () => {
  noteKind = b.dataset.kind;
  $$('[data-kind]').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
}));
$('[data-note-form]').addEventListener('submit', (e) => {
  e.preventDefault();
  const ta = $('[data-note-text]');
  const text = ta.value.trim();
  if (!text) { ta.focus(); return; }
  (state.notes[ui.current] ??= []).push({ kind: noteKind, aspect: $('[data-note-aspect]').value, text, at: Date.now() });
  ta.value = '';
  save(); renderEval(); toast('Note saved');
});
$('[data-note-text]').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) $('[data-note-form]').requestSubmit();
});

function setDrawer(on) {
  ui.drawer = on;
  document.body.classList.toggle('drawer-off', !on);
  $('[data-drawer-toggle]').setAttribute('aria-pressed', String(on));
  layoutFrame(); save();
}
$('[data-drawer-toggle]').addEventListener('click', () => setDrawer(!ui.drawer));

/* ---------- Compare ---------- */
function renderCompare() {
  const t = $('[data-compare-table]');
  const cols = [['overall', 'Overall'], ...ASPECTS];
  const shade = (v) => (v ? `background:rgba(48,124,130,${0.08 + v * 0.1});color:${v >= 4 ? '#fff' : 'inherit'}` : '');
  t.innerHTML = `<thead><tr><th>Prototype</th><th>★</th>${cols.map(([, l]) => `<th>${l}</th>`).join('')}<th>Avg</th><th>Notes</th></tr></thead><tbody>${
    PROTOTYPES.map((p) => {
      const r = state.ratings[p.id] || {};
      const a = avg(p.id);
      return `<tr><td><button type="button" data-open="${p.id}">${p.n}. ${p.name}</button></td><td>${state.favorites[p.id] ? '★' : ''}</td>${
        cols.map(([k]) => `<td><span class="cell" style="${shade(r[k])}">${r[k] || '·'}</span></td>`).join('')
      }<td><strong>${a ? a.toFixed(1) : '·'}</strong></td><td>${(state.notes[p.id] || []).length}</td></tr>`;
    }).join('')
  }</tbody>`;
  $$('[data-open]', t).forEach((b) => b.addEventListener('click', () => { ui.current = b.dataset.open; setView('preview'); }));

  const all = $('[data-all-notes]');
  all.textContent = '';
  for (const p of PROTOTYPES) {
    const sec = document.createElement('section');
    sec.innerHTML = `<h3>${p.n}. ${p.name}</h3>`;
    const notes = state.notes[p.id] || [];
    if (!notes.length) sec.insertAdjacentHTML('beforeend', '<p class="empty">No notes yet.</p>');
    else {
      const ol = document.createElement('ol');
      ol.className = 'notes';
      notes.forEach((n) => ol.appendChild(noteEl(p.id, n)));
      sec.appendChild(ol);
    }
    all.appendChild(sec);
  }
}

/* ---------- Export / import ---------- */
$('[data-export]').addEventListener('click', () => {
  const data = { exported: new Date().toISOString(), prototypes: PROTOTYPES.map(({ id, name }) => ({ id, name })), favorites: state.favorites, ratings: state.ratings, notes: state.notes };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  a.download = `joule-design-lab-notes-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});
$('[data-import]').addEventListener('change', async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    Object.assign(state.favorites, d.favorites || {});
    for (const [id, r] of Object.entries(d.ratings || {})) state.ratings[id] = { ...(state.ratings[id] || {}), ...r };
    for (const [id, list] of Object.entries(d.notes || {})) {
      const have = new Set((state.notes[id] || []).map((n) => n.at));
      state.notes[id] = [...(state.notes[id] || []), ...list.filter((n) => !have.has(n.at))];
    }
    save(); renderGallery(); toast('Notes imported');
  } catch { toast('That file could not be read'); }
  e.target.value = '';
});

/* ---------- Keyboard ---------- */
addEventListener('keydown', (e) => {
  if (e.target.closest('textarea, input, select')) return;
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'ArrowRight') go(1);
  else if (e.key === 'ArrowLeft') go(-1);
  else if (e.key === 'Escape') exitFs();
  else if (ui.view !== 'preview') return;
  else if (e.key === 'f' || e.key === 'F') document.body.classList.contains('fs') ? exitFs() : enterFs();
  else if (e.key === '1') setDevice('desktop');
  else if (e.key === '2') setDevice('tablet');
  else if (e.key === '3') setDevice('mobile');
  else if (e.key === 'e' || e.key === 'E') setDrawer(!ui.drawer);
  else if (e.key === 's' || e.key === 'S') toggleFav(ui.current);
  else if (e.key === 'r' || e.key === 'R') loadFrame(true);
});
// Keys pressed while the prototype has focus: let Esc still leave full screen
frame.addEventListener('load', () => {
  try {
    frame.contentWindow.addEventListener('keydown', (e) => { if (e.key === 'Escape') exitFs(); });
  } catch { /* cross-origin: ignore */ }
});

/* ---------- Boot ---------- */
setDevice(ui.device);
setDrawer(ui.drawer !== false);
setView(ui.view);
