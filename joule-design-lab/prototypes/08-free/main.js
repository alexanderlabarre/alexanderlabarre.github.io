import { clamp, loop, onScroll, onVisible, progressOf, reducedMotion, copyEmail } from '../../shared/js/kit.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = reducedMotion();
const main = $('[data-main]');

/* Sun rays */
$('[data-rays]').innerHTML = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * Math.PI * 2, r1 = 60, r2 = i % 2 ? 78 : 92;
  return `<line x1="${100 + r1 * Math.cos(a)}" y1="${100 + r1 * Math.sin(a)}" x2="${100 + r2 * Math.cos(a)}" y2="${100 + r2 * Math.sin(a)}"/>`;
}).join('');

/* ---------------- The line ---------------- */
const svg = $('[data-line]'), bg = $('[data-line-bg]'), on = $('[data-line-on]'), tip = $('[data-tip]');
const anchors = $$('[data-anchor]');
const stations = $$('[data-station]');
const links = $$('[data-st]');
let total = 0, samples = [], anchorY = [], drawn = 0, target = 0;

function build() {
  const mr = main.getBoundingClientRect();
  const pts = anchors.map((a) => { const r = a.getBoundingClientRect(); return [r.left - mr.left, r.top - mr.top]; });
  svg.setAttribute('width', main.clientWidth);
  svg.setAttribute('height', main.scrollHeight);
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], dy = y1 - y0;
    // a loose S between stations; on narrow screens a gentle sway instead
    const sway = innerWidth < 820 ? (i % 2 ? 60 : -60) : 0;
    d += ` C${x0 + sway} ${y0 + dy * 0.55} ${x1 - sway} ${y1 - dy * 0.55} ${x1} ${y1}`;
  }
  bg.setAttribute('d', d); on.setAttribute('d', d);
  total = on.getTotalLength();
  on.style.strokeDasharray = `${total} ${total}`;
  samples = [];
  const N = 800;
  for (let k = 0; k <= N; k++) { const l = (total * k) / N; samples.push([l, on.getPointAtLength(l).y]); }
  anchorY = pts.map((p) => p[1]);
  update(); drawn = target; render();
}
function lenForY(y) {
  let lo = 0, hi = samples.length - 1;
  if (y <= samples[0][1]) return 0;
  if (y >= samples[hi][1]) return total;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (samples[m][1] < y) lo = m; else hi = m; }
  const [l0, y0] = samples[lo], [l1, y1] = samples[hi];
  return l0 + (l1 - l0) * ((y - y0) / (y1 - y0 || 1));
}
function update() {
  const mainTop = main.getBoundingClientRect().top + scrollY;
  target = lenForY(scrollY + innerHeight * 0.58 - mainTop);
  lineLoop.kick();
}
function render() {
  on.style.strokeDashoffset = (total - drawn).toFixed(1);
  const p = on.getPointAtLength(drawn);
  tip.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
  // stations reached
  let active = -1;
  anchorY.forEach((y, i) => { if (p.y >= y - 4) active = i; });
  links.forEach((a, i) => { a.classList.toggle('is-on', i === active - 1); a.classList.toggle('is-done', i < active - 1); });
}
const lineLoop = loop(() => {
  const d = target - drawn;
  drawn = Math.abs(d) < 0.5 || RM ? target : drawn + d * 0.12;
  render();
  return drawn !== target;
});
onScroll(update);
let rt = 0;
addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(build, 120); });
addEventListener('load', build);
document.fonts?.ready.then(build);
build();

/* ---------------- Light travelled since load ---------------- */
const t0 = performance.now();
const C = 299792.458; // km/s
const d1 = $('[data-dist]'), d2 = $('[data-dist2]');
setInterval(() => {
  const km = Math.round(((performance.now() - t0) / 1000) * C);
  d1.textContent = km.toLocaleString();
  d2.textContent = `${km.toLocaleString()} km`;
}, RM ? 1000 : 90);

/* ---------------- Panel: five joules ---------------- */
const fiveMsg = $('#panel .small');
const MSG = { electricity: 'This one becomes electricity. It’s our joule.', heat: 'This one warms the panel and is lost as heat.', reflected: 'This one bounces off the glass.' };
$$('[data-five] .j').forEach((b) => b.addEventListener('click', () => {
  b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
  fiveMsg.textContent = MSG[b.textContent.trim()];
}));

/* ---------------- Wire ---------------- */
const wire = $('[data-wire]'), el = $('[data-electrons]');
const E = Array.from({ length: 34 }, (_, i) => ({ x: (i / 34) * 100 + Math.random() * 2, ph: Math.random() * 6.28 }));
el.innerHTML = E.map(() => '<i></i>').join('');
const dots = $$('i', el);
let mode = 'energy', wireVis = false;
wire.classList.add('show-energy');
const wireLoop = loop((dt, now) => {
  E.forEach((e, i) => {
    if (mode === 'electrons') e.x = (e.x + dt * 0.0012) % 100; // an exaggerated, still very slow drift
    const jig = Math.sin(now / 90 + e.ph) * 1.6;
    dots[i].style.transform = `translate(${jig.toFixed(1)}px, ${(Math.cos(now / 110 + e.ph) * 5).toFixed(1)}px)`;
    dots[i].style.left = `${e.x.toFixed(2)}%`;
  });
}, () => wireVis && !RM);
E.forEach((e, i) => { dots[i].style.left = `${e.x}%`; });
onVisible(wire, (v) => { wireVis = v; wireLoop.kick(); });
$$('[data-show]').forEach((b) => b.addEventListener('click', () => {
  mode = b.dataset.show;
  $$('[data-show]').forEach((o) => o.setAttribute('aria-checked', String(o === b)));
  wire.classList.toggle('show-energy', mode === 'energy');
}));

/* ---------------- Battery fills as you pass ---------------- */
const batt = $('[data-batt]'), pct = $('[data-batt-pct]'), battSec = $('#battery');
onScroll(() => {
  const f = clamp(progressOf(battSec, 0.9, 0.3) * 1.15);
  batt.style.setProperty('--fill', f.toFixed(3));
  pct.textContent = `${Math.round(f * 100)}%`;
});

/* ---------------- Lamp ---------------- */
const lamp = $('[data-lamp]'), used = $('[data-used]');
let lampOn = false, joules = 0, last = 0, lampRaf = 0;
function tickLamp(now) {
  joules += ((now - last) / 1000) * 10; last = now;
  used.textContent = joules < 100 ? joules.toFixed(1) : Math.round(joules).toLocaleString();
  if (lampOn) lampRaf = requestAnimationFrame(tickLamp);
}
lamp.addEventListener('click', () => {
  lampOn = !lampOn;
  lamp.setAttribute('aria-pressed', String(lampOn));
  lamp.setAttribute('aria-label', lampOn ? 'Switch the lamp off' : 'Switch the lamp on');
  if (lampOn) { last = performance.now(); lampRaf = requestAnimationFrame(tickLamp); } else cancelAnimationFrame(lampRaf);
});

$('[data-copy]').addEventListener('click', (e) => copyEmail(e.currentTarget));
