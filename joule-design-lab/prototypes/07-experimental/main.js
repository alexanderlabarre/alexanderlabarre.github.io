import { solarAt, clamp, onScroll, reducedMotion, copyEmail } from '../../shared/js/kit.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = reducedMotion();
const journey = $('[data-journey]'), track = $('[data-track]');
const panels = $$('.panel');
const AT = panels.map((p) => +p.dataset.at);
const H0 = 5, H1 = 24;
const vertQ = matchMedia('(max-width: 760px), (max-height: 460px)');
let vertical = vertQ.matches;

/* ---------- layout ---------- */
let W = 0, range = 0, top0 = 0, starts = [], sizes = [];
function layout() {
  vertical = vertQ.matches;
  if (vertical) {
    journey.style.height = '';
    track.style.transform = '';
    starts = panels.map((p) => p.offsetTop + journey.offsetTop);
    sizes = panels.map((p) => p.offsetHeight);
  } else {
    W = track.scrollWidth;
    journey.style.height = `${W - innerWidth + innerHeight}px`;
    starts = panels.map((p) => p.offsetLeft);
    sizes = panels.map((p) => p.offsetWidth);
  }
  top0 = journey.offsetTop;
  range = vertical ? document.documentElement.scrollHeight - innerHeight : journey.offsetHeight - innerHeight;
  update();
}
const view = () => (vertical ? innerHeight : innerWidth);
/** Content coordinate (px along the journey) at the centre of the screen. */
function centre() {
  if (vertical) return scrollY + innerHeight / 2;
  return clamp((scrollY - top0) / range) * (W - innerWidth) + innerWidth / 2;
}
// Each panel's centre is pinned to its hour; between centres the hour is interpolated.
const mid = (i) => starts[i] + sizes[i] / 2;
function hourAt(c) {
  if (c <= mid(0)) return AT[0];
  for (let i = 0; i < panels.length - 1; i++) {
    if (c < mid(i + 1)) return AT[i] + ((c - mid(i)) / (mid(i + 1) - mid(i))) * (AT[i + 1] - AT[i]);
  }
  return AT.at(-1);
}
function scrollForHour(h) {
  h = clamp(h, AT[0], AT.at(-1));
  let c = mid(panels.length - 1);
  for (let i = 0; i < panels.length - 1; i++) {
    if (h <= AT[i + 1]) { c = mid(i) + ((h - AT[i]) / (AT[i + 1] - AT[i])) * (mid(i + 1) - mid(i)); break; }
  }
  if (vertical) return c - innerHeight / 2;
  return top0 + ((c - innerWidth / 2) / (W - innerWidth)) * range;
}

/* ---------- colour through the day ---------- */
const SKY = [[5, '#123B48', '#EDF4F4', '#62AEB3'], [7, '#EDF4F4', '#0D1315', '#307C82'], [12, '#F7FAFA', '#0D1315', '#307C82'], [15, '#62AEB3', '#0D1315', '#EDF4F4'], [18, '#307C82', '#EDF4F4', '#0D1315'], [21, '#123B48', '#EDF4F4', '#62AEB3'], [24, '#0D1315', '#EDF4F4', '#62AEB3']];
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };
function colours(h) {
  for (let i = 0; i < SKY.length - 1; i++) {
    const [h0, ...a] = SKY[i], [h1, ...b] = SKY[i + 1];
    if (h <= h1) {
      const t = clamp((h - h0) / (h1 - h0));
      const k = t < 0.5 ? 0 : 1; // text flips at the midpoint so contrast never sits in between
      return [mix(a[0], b[0], t), k ? b[1] : a[1], mix(a[2], b[2], t)];
    }
  }
  return SKY.at(-1).slice(1);
}

/* ---------- panel effects ---------- */
const bars = $('[data-bars]');
const BAR_H = [];
for (let h = 5; h <= 24; h += 0.5) BAR_H.push(h);
bars.innerHTML = BAR_H.map((h) => `<i style="--h:${Math.max(1.5, (solarAt(h) / 5) * 100).toFixed(1)}"></i>`).join('');
const barEls = $$('i', bars);
const lights = $('[data-lights]');
lights.innerHTML = '<i></i>'.repeat(48);
const lightEls = $$('i', lights);
const order = lightEls.map((_, i) => i).sort((a, b) => ((a * 37) % 48) - ((b * 37) % 48));
const local = (i) => { const c = centre(); return clamp((c - starts[i] + view() / 2) / (sizes[i] + view() * 0.2)); };
const iPeak = panels.findIndex((p) => p.classList.contains('p-peak'));
const iStore = panels.findIndex((p) => p.classList.contains('p-store'));
const iUse = panels.findIndex((p) => p.classList.contains('p-use'));
const iMission = panels.findIndex((p) => p.classList.contains('p-mission'));

/* ---------- dial ---------- */
const dial = $('[data-dial]'), knob = $('[data-knob]'), arcOn = $('[data-arc]'), timeEl = $('[data-dial-time]');
$('[data-ticks]').innerHTML = [6, 9, 12, 15, 18, 21, 24].map((h) => {
  const a = Math.PI * (1 - (h - H0) / (H1 - H0));
  const x1 = 150 + 122 * Math.cos(a), y1 = 150 - 122 * Math.sin(a), x2 = 150 + 138 * Math.cos(a), y2 = 150 - 138 * Math.sin(a);
  const tx = 150 + 104 * Math.cos(a), ty = 150 - 104 * Math.sin(a) + 3;
  return `<line class="tick" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/><text x="${tx}" y="${ty}" text-anchor="middle" data-jump="${h}">${String(h % 24).padStart(2, '0')}</text>`;
}).join('');
$$('[data-jump]').forEach((t) => t.addEventListener('click', () => scrollTo({ top: scrollForHour(+t.dataset.jump - 0.01), behavior: RM ? 'auto' : 'smooth' })));
const fmt = (h) => { const hh = Math.floor(h) % 24, mm = Math.floor((h % 1) * 60); return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`; };
function placeKnob(h) {
  const t = (h - H0) / (H1 - H0), a = Math.PI * (1 - t), s = dial.clientWidth / 300;
  knob.style.transform = `translate(${(150 + 130 * Math.cos(a)) * s}px, ${(150 - 130 * Math.sin(a)) * s}px)`;
  arcOn.style.strokeDasharray = `${(t * 100).toFixed(2)} 100`;
  timeEl.textContent = fmt(h);
  knob.setAttribute('aria-valuenow', h.toFixed(1));
  knob.setAttribute('aria-valuetext', fmt(h));
}
let dragging = false;
function fromPointer(e) {
  const r = dial.getBoundingClientRect(), s = r.width / 300;
  const x = e.clientX - (r.left + 150 * s), y = (r.top + 150 * s) - e.clientY;
  const a = clamp(Math.atan2(Math.max(y, 0), x), 0, Math.PI);
  const h = H0 + (1 - a / Math.PI) * (H1 - H0);
  scrollTo({ top: scrollForHour(h), behavior: 'instant' });
}
knob.addEventListener('pointerdown', (e) => { dragging = true; knob.classList.add('drag'); knob.setPointerCapture(e.pointerId); e.preventDefault(); });
knob.addEventListener('pointermove', (e) => { if (dragging) fromPointer(e); });
const endDrag = () => { dragging = false; knob.classList.remove('drag'); };
knob.addEventListener('pointerup', endDrag); knob.addEventListener('pointercancel', endDrag);
knob.addEventListener('keydown', (e) => {
  const cur = hourAt(centre());
  const k = { ArrowRight: 0.5, ArrowUp: 0.5, ArrowLeft: -0.5, ArrowDown: -0.5, PageUp: 3, PageDown: -3 }[e.key];
  if (k) { e.preventDefault(); scrollTo({ top: scrollForHour(cur + k), behavior: 'instant' }); }
  if (e.key === 'Home') { e.preventDefault(); scrollTo({ top: 0, behavior: 'instant' }); }
  if (e.key === 'End') { e.preventDefault(); scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }); }
});

/* ---------- frame ---------- */
const pct = $('[data-pct]'), root = document.documentElement;
function update() {
  const c = centre();
  if (!vertical) track.style.transform = `translate3d(${(-(c - innerWidth / 2)).toFixed(1)}px,0,0)`;
  const h = hourAt(c);
  const [bg, fg, acc] = colours(h);
  root.style.setProperty('--bg', bg); root.style.setProperty('--fg', fg); root.style.setProperty('--acc', acc);
  placeKnob(h);
  pct.textContent = String(Math.round(((h - H0) / (H1 - H0)) * 100)).padStart(3, '0');
  // mission words drift apart
  $('.stack').style.setProperty('--shift', `${((local(iMission) - 0.5) * (vertical ? 0 : 6)).toFixed(2)}vw`);
  // midday bars rise, the current half-hour lights up
  const peakOn = local(iPeak) > 0.08;
  bars.style.setProperty('--grow', peakOn || RM ? 1 : 0);
  const ni = Math.round((h - 5) / 0.5);
  barEls.forEach((b, i) => b.classList.toggle('now', i === ni));
  // battery fills as you pass
  $('[data-cell]').style.setProperty('--fill', clamp(local(iStore) * 1.25).toFixed(3));
  // lights switch on through the evening
  const n = Math.round(clamp(local(iUse) * 1.3) * lightEls.length);
  order.forEach((idx, k) => lightEls[idx].classList.toggle('on', k < n));
}
onScroll(update);
addEventListener('resize', layout);
vertQ.addEventListener('change', layout);
document.fonts?.ready.then(layout);
layout();

$('[data-copy]').addEventListener('click', (e) => copyEmail(e.currentTarget));
$('[data-again]').addEventListener('click', () => scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' }));
