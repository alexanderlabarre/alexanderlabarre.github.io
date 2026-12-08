import { simulateDay, LOADS, SYSTEM, fmtKW, fmtTime, clamp, loop, onVisible, reducedMotion, copyEmail } from '../../shared/js/kit.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = reducedMotion();
const STEP = 0.05;
const OUT_FROM = 17, OUT_TO = 22;
const DAY_SECONDS = 26; // one modelled day per 26 s of playback

const state = { t: 12, playing: !RM, cloud: false, outage: false, data: [] };

/* ---------- model ---------- */
function rebuild() {
  // Run two days so the battery starts the shown day from a realistic overnight level.
  const opts = { cloud: state.cloud, step: STEP, outageFrom: state.outage ? OUT_FROM : -1, outageTo: state.outage ? OUT_TO : -1 };
  const warm = simulateDay({ ...opts, soc0: 0.5, outageFrom: -1, outageTo: -1 });
  state.data = simulateDay({ ...opts, soc0: warm[warm.length - 1].soc });
  drawChart();
}
function sampleAt(t) {
  const d = state.data;
  const f = clamp(t / STEP, 0, d.length - 1);
  const i = Math.floor(f), j = Math.min(d.length - 1, i + 1), k = f - i;
  const a = d[i], b = d[j];
  const m = (key) => a[key] + (b[key] - a[key]) * k;
  return { t, solar: m('solar'), load: m('load'), batt: m('batt'), grid: m('grid'), soc: m('soc'), unserved: m('unserved') };
}
const phase = (t) => t < 5 ? 'Night' : t < 9 ? 'Morning' : t < 14 ? 'Midday' : t < 17.5 ? 'Afternoon' : t < 21.5 ? 'Evening' : 'Night';

/* ---------- live map ---------- */
const flows = Object.fromEntries($$('[data-flow]').map((p) => [p.dataset.flow, { el: p, off: 0, len: p.getTotalLength() }]));
const V = Object.fromEntries($$('[data-v]').map((e) => [e.dataset.v, e]));
const R = Object.fromEntries($$('[data-r]').map((e) => [e.dataset.r, e]));
const socRing = $('[data-soc-ring]'), socTxt = $('[data-soc]');
const sunGlow = $('[data-sun-glow]'), gridNode = $('[data-grid-node]');
const clockEl = $('[data-clock]'), phaseEl = $('[data-phase]');
let cur = null;

function setFlow(name, kw, dir) {
  const f = flows[name];
  const on = Math.abs(kw) > 0.05;
  f.el.style.opacity = on ? 1 : 0;
  f.el.style.strokeWidth = 3 + Math.min(Math.abs(kw), 7) * 0.9;
  f.speed = on ? (24 + Math.abs(kw) * 26) * dir : 0;
}
function renderMap() {
  const s = cur;
  clockEl.textContent = fmtTime(s.t);
  phaseEl.textContent = state.outage && s.t >= OUT_FROM && s.t < OUT_TO ? 'Grid outage' : phase(s.t);
  setFlow('sun', s.solar, 1);
  setFlow('batt', s.batt, s.batt < 0 ? 1 : -1);
  setFlow('grid', s.grid, s.grid > 0 ? 1 : -1);
  V.sun.textContent = fmtKW(s.solar);
  V.home.textContent = fmtKW(s.load);
  V.batt.textContent = Math.abs(s.batt) < 0.05 ? (s.soc > 0.99 ? 'full' : 'idle') : `${s.batt > 0 ? 'charging' : 'supplying'} ${fmtKW(s.batt)}`;
  const out = state.outage && s.t >= OUT_FROM && s.t < OUT_TO;
  V.grid.textContent = out ? 'offline' : Math.abs(s.grid) < 0.05 ? 'idle' : `${s.grid > 0 ? 'supplying' : 'receiving'} ${fmtKW(s.grid)}`;
  gridNode.classList.toggle('is-off', out);
  R.sun.textContent = fmtKW(s.solar);
  R.home.textContent = fmtKW(s.load);
  R.batt.textContent = `${s.batt > 0.05 ? '+' : s.batt < -0.05 ? '−' : ''}${fmtKW(s.batt)}`;
  R.grid.textContent = out ? 'Offline' : `${s.grid > 0.05 ? '+' : s.grid < -0.05 ? '−' : ''}${fmtKW(s.grid)}`;
  socRing.style.strokeDasharray = `${(s.soc * 100).toFixed(1)} 100`;
  socTxt.textContent = `${Math.round(s.soc * 100)}%`;
  sunGlow.style.opacity = (0.15 + s.solar / SYSTEM.pvPeak * 0.85).toFixed(2);
}

/* ---------- chart ---------- */
const W = 960, H = 320, KW_MAX = 6;
const x = (t) => (t / 24) * W;
const yk = (kw) => H - (kw / KW_MAX) * (H - 16);
const ys = (soc) => H - soc * (H - 16);
const chart = $('[data-chart]'), cursorLine = $('[data-cursor]'), band = $('[data-band]'), scrub = $('[data-scrub]');
$('[data-gridlines]').innerHTML = [0, 6, 12, 18, 24].map((h) => `<line x1="${x(h)}" x2="${x(h)}" y1="0" y2="${H}"/>`).join('') + `<line x1="0" x2="${W}" y1="${H}" y2="${H}"/>`;
const pathOf = (key, fy) => state.data.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)} ${fy(p[key]).toFixed(1)}`).join('');

function drawChart() {
  const sun = pathOf('solar', yk);
  $('[data-l-sun]').setAttribute('d', sun);
  $('[data-a-sun]').setAttribute('d', `${sun}L${W} ${H}L0 ${H}Z`);
  $('[data-l-home]').setAttribute('d', pathOf('load', yk));
  $('[data-l-soc]').setAttribute('d', pathOf('soc', ys));
  band.setAttribute('x', x(OUT_FROM));
  band.setAttribute('width', state.outage ? x(OUT_TO) - x(OUT_FROM) : 0);
  // daily stats
  let made = 0, used = 0, imp = 0, exp = 0;
  for (const p of state.data.slice(0, -1)) {
    made += p.solar * STEP; used += p.load * STEP;
    if (p.grid > 0) imp += p.grid * STEP; else exp -= p.grid * STEP;
  }
  $('[data-s="made"]').textContent = `${made.toFixed(1)} kWh`;
  $('[data-s="used"]').textContent = `${used.toFixed(1)} kWh`;
  $('[data-s="self"]').textContent = `${Math.round(clamp(1 - imp / used) * 100)}%`;
  $('[data-s="export"]').textContent = `${exp.toFixed(1)} kWh`;
  state.made = made;
}
function setTime(t, fromUser = false) {
  state.t = ((t % 24) + 24) % 24;
  cur = sampleAt(state.t);
  cursorLine.setAttribute('x1', x(state.t));
  cursorLine.setAttribute('x2', x(state.t));
  if (!fromUser) scrub.value = state.t.toFixed(2);
  renderMap();
}

let dragging = false;
const tFromEvent = (e) => { const r = chart.getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width) * 24; };
chart.addEventListener('pointerdown', (e) => { dragging = true; chart.setPointerCapture(e.pointerId); setPlaying(false); setTime(tFromEvent(e)); $('[data-scrub-hint]').textContent = fmtTime(state.t); });
chart.addEventListener('pointermove', (e) => { if (!dragging) return; setTime(tFromEvent(e)); $('[data-scrub-hint]').textContent = fmtTime(state.t); });
chart.addEventListener('pointerup', () => { dragging = false; });
scrub.addEventListener('input', () => { setPlaying(false); setTime(+scrub.value, true); });

/* ---------- controls ---------- */
const playBtn = $('[data-play]');
function setPlaying(v) {
  state.playing = v;
  playBtn.setAttribute('aria-pressed', String(v));
  $('[data-play-label]').textContent = v ? 'Pause' : 'Play day';
  anim.kick();
}
playBtn.addEventListener('click', () => setPlaying(!state.playing));
$('[data-cloud]').addEventListener('change', (e) => { state.cloud = e.target.checked; rebuild(); setTime(state.t); updateBackup(); });
$('[data-outage]').addEventListener('change', (e) => {
  state.outage = e.target.checked; rebuild();
  if (state.outage && (state.t < OUT_FROM - 1 || state.t > OUT_TO)) setTime(OUT_FROM - 0.5); else setTime(state.t);
});

/* ---------- animation loop ---------- */
let mapVisible = true;
const anim = loop((dt) => {
  if (state.playing) setTime(state.t + (dt / 1000) * (24 / DAY_SECONDS));
  if (!RM) for (const f of Object.values(flows)) { if (!f.speed) continue; f.off -= f.speed * dt / 1000; f.el.style.strokeDashoffset = f.off.toFixed(1); }
}, () => mapVisible && (!RM || state.playing));
onVisible($('.map-card'), (v) => { mapVisible = v; anim.kick(); });
onVisible(chart, (v) => { if (v) anim.kick(); });

/* ---------- backup estimator ---------- */
const gauge = $('[data-gauge]');
function updateBackup() {
  const keys = $$('[data-load]').filter((c) => c.checked).map((c) => c.dataset.load);
  const kw = keys.reduce((a, k) => a + LOADS[k], 0);
  const hoursEl = $('[data-hours]'), sub = $('[data-hours-sub]'), note = $('[data-backup-note]');
  if (!kw) { hoursEl.textContent = '—'; sub.textContent = 'choose something'; note.textContent = 'Pick at least one thing to keep running.'; gauge.style.strokeDasharray = '0 100'; return; }
  const h = SYSTEM.battKWh / kw;
  hoursEl.textContent = h >= 1 ? `${h < 10 ? h.toFixed(1) : Math.round(h)} h` : `${Math.round(h * 60)} min`;
  sub.textContent = 'from a full battery';
  gauge.style.strokeDasharray = `${clamp(h / 48) * 100} 100`;
  const sunny = $('[data-backup-sun]').checked;
  const daily = kw * 24, made = simulateDay({ cloud: state.cloud }).reduce((a, p) => a + p.solar * 0.25, 0);
  if (!sunny) note.textContent = 'With no sun at all, this is how long stored energy alone would last in the model.';
  else if (made >= daily * 1.1) note.textContent = `On a ${state.cloud ? 'cloudy' : 'sunny'} day the modelled panels make about ${made.toFixed(0)} kWh, more than these use (${daily.toFixed(0)} kWh), so they could keep going day after day.`;
  else note.textContent = `Daytime solar (about ${made.toFixed(0)} kWh) would stretch this, but these use ${daily.toFixed(0)} kWh a day, so the battery would eventually run out.`;
}
$$('[data-load], [data-backup-sun]').forEach((c) => c.addEventListener('change', updateBackup));

/* ---------- system tabs ---------- */
const tabs = $$('[role="tab"]');
function selectTab(tab, focus) {
  tabs.forEach((t) => { const on = t === tab; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; $(`#${t.getAttribute('aria-controls')}`).hidden = !on; });
  if (focus) tab.focus();
}
tabs.forEach((t, i) => {
  t.addEventListener('click', () => selectTab(t));
  t.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (d) { e.preventDefault(); selectTab(tabs[(i + d + tabs.length) % tabs.length], true); }
  });
});

/* ---------- rail highlight ---------- */
const navLinks = Object.fromEntries($$('[data-nav]').map((a) => [a.dataset.nav, a]));
const io = new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) return;
  Object.values(navLinks).forEach((a) => a.classList.remove('is-on'));
  const a = navLinks[e.target.id];
  if (a) {
    a.classList.add('is-on');
    const nav = a.parentElement; // horizontal on phones: keep the active link in view without scrolling the page
    if (nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: a.offsetLeft - nav.offsetLeft - 16, behavior: 'smooth' });
  }
}), { rootMargin: '-45% 0px -50% 0px' });
$$('[data-sec]').forEach((s) => io.observe(s));

$('[data-copy]').addEventListener('click', (e) => copyEmail(e.currentTarget));

/* ---------- start ---------- */
rebuild();
setTime(RM ? 12 : 7.5);
setPlaying(state.playing);
updateBackup();
