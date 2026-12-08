import { clamp, onScroll, reducedMotion, copyEmail } from '../../shared/js/kit.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const O = (k) => $(`[data-o="${k}"]`);
const IN = (k) => $(`[data-in="${k}"]`);
const RM = reducedMotion();
const D2R = Math.PI / 180, R2D = 180 / Math.PI;
const LAT = 33.75, LON = -84.39;
const SVGNS = 'http://www.w3.org/2000/svg';

/* Range inputs show their filled portion */
function fill(r) { r.style.setProperty('--fill', `${((r.value - r.min) / (r.max - r.min)) * 100}%`); }
$$('input[type="range"]').forEach((r) => { fill(r); r.addEventListener('input', () => fill(r)); });
const setRange = (r, v) => { r.value = v; fill(r); };

/* ------------------------------------------------------------------
   §1 Solar position (NOAA general solar position approximations)
   ------------------------------------------------------------------ */
function declEq(doy, hour = 12) {
  const g = (2 * Math.PI / 365) * (doy - 1 + (hour - 12) / 24);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  return { dec, eq };
}
/** Position for solar time `h` (hours) on day-of-year `doy`. Angles in degrees; az from north. */
function sunPos(doy, h) {
  const { dec } = declEq(doy, h);
  const phi = LAT * D2R, ha = (h - 12) * 15 * D2R;
  const sinAlt = Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(ha);
  const alt = Math.asin(clamp(sinAlt, -1, 1)) * R2D;
  const az = (Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi)) * R2D + 180 + 360) % 360;
  return { alt, az, dec };
}
const airMass = (alt) => alt <= 0 ? Infinity : 1 / (Math.sin(alt * D2R) + 0.50572 * Math.pow(alt + 6.07995, -1.6364));
const dni = (alt) => alt <= 0 ? 0 : 1361 * Math.pow(0.7, Math.pow(airMass(alt), 0.678));
const ghi = (alt) => alt <= 0 ? 0 : dni(alt) * Math.sin(alt * D2R) * 1.1;
function dayLength(doy) {
  const { dec } = declEq(doy);
  const c = -Math.tan(LAT * D2R) * Math.tan(dec);
  return (2 * Math.acos(clamp(c, -1, 1)) * R2D) / 15;
}
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function fmtDoy(doy) { const d = new Date(Date.UTC(2026, 0, doy)); return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`; }
const fmtHM = (h) => { const hh = Math.floor(h), mm = Math.round((h - hh) * 60); return `${String(hh + (mm === 60 ? 1 : 0)).padStart(2, '0')}:${String(mm % 60).padStart(2, '0')}`; };
function nowSolar() {
  const d = new Date();
  const start = Date.UTC(d.getUTCFullYear(), 0, 0);
  const doy = Math.floor((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - start) / 864e5);
  const utcH = d.getUTCHours() + d.getUTCMinutes() / 60;
  const { eq } = declEq(doy, utcH);
  const h = (((utcH * 60 + eq + 4 * LON) / 60) % 24 + 24) % 24;
  return { doy, h };
}

// Sky plot geometry
const SX = (az) => 20 + ((az - 50) / 260) * 600;
const SY = (alt) => 300 - (alt / 90) * 276;
(() => {
  const g = $('[data-sky-grid]');
  let s = '';
  for (const a of [30, 60, 90]) s += `<line x1="20" x2="620" y1="${SY(a)}" y2="${SY(a)}"/><text x="24" y="${SY(a) - 4}">${a}°</text>`;
  for (const z of [90, 135, 180, 225, 270]) s += `<line x1="${SX(z)}" x2="${SX(z)}" y1="${SY(90)}" y2="300"/>`;
  g.innerHTML = s;
  const t = $$('.sky .ax');
  t[0].setAttribute('x', SX(90)); t[0].setAttribute('text-anchor', 'middle');
  t[1].setAttribute('x', SX(180));
  t[2].setAttribute('x', SX(270)); t[2].setAttribute('text-anchor', 'middle');
})();
function pathFor(doy) {
  let d = '', pen = false;
  for (let h = 3; h <= 21; h += 0.1) {
    const p = sunPos(doy, h);
    if (p.alt < 0) { pen = false; continue; }
    d += `${pen ? 'L' : 'M'}${SX(p.az).toFixed(1)} ${SY(p.alt).toFixed(1)}`;
    pen = true;
  }
  return d;
}
$('[data-path-sum]').setAttribute('d', pathFor(172));
$('[data-path-win]').setAttribute('d', pathFor(355));

const sun = { doy: 172, h: 12 };
let lastDoy = -1;
function renderSun() {
  if (sun.doy !== lastDoy) { $('[data-path-day]').setAttribute('d', pathFor(sun.doy)); lastDoy = sun.doy; O('len').textContent = fmtHM(dayLength(sun.doy)).replace(':', ' h ') + ' min'; }
  const p = sunPos(sun.doy, sun.h);
  const dot = $('[data-sun-dot]');
  const up = p.alt > 0;
  dot.style.opacity = up ? 1 : 0.25;
  const y = SY(Math.max(p.alt, -4));
  dot.setAttribute('transform', `translate(${SX(clamp(p.az, 50, 310)).toFixed(1)} ${y.toFixed(1)})`);
  const drop = $('[data-sun-drop]'); drop.setAttribute('y2', Math.max(0, 300 - y).toFixed(1));
  O('alt').textContent = `${p.alt.toFixed(1)}°`;
  O('az').textContent = `${p.az.toFixed(1)}°`;
  O('am').textContent = up ? airMass(p.alt).toFixed(2) : '—';
  O('ghi').textContent = up ? `${Math.round(ghi(p.alt))} W/m²` : 'Below horizon';
  O('date').textContent = fmtDoy(sun.doy);
  O('time').textContent = fmtHM(sun.h);
}
IN('doy').addEventListener('input', (e) => { sun.doy = +e.target.value; renderSun(); });
IN('hour').addEventListener('input', (e) => { stopSweep(); sun.h = +e.target.value; renderSun(); });
function goNow() {
  const n = nowSolar();
  sun.doy = n.doy; sun.h = clamp(n.h, 4, 20);
  setRange(IN('doy'), sun.doy); setRange(IN('hour'), sun.h); renderSun();
}
$('[data-now-btn]').addEventListener('click', () => { stopSweep(); goNow(); });
let sweepRaf = 0;
const sweepBtn = $('[data-sweep]');
function stopSweep() { cancelAnimationFrame(sweepRaf); sweepRaf = 0; sweepBtn.setAttribute('aria-pressed', 'false'); }
sweepBtn.addEventListener('click', () => {
  if (sweepRaf) return stopSweep();
  sweepBtn.setAttribute('aria-pressed', 'true');
  if (sun.h >= 19.9) sun.h = 4;
  let last = performance.now();
  const step = (now) => {
    sun.h += ((now - last) / 1000) * (16 / (RM ? 1.5 : 7)); last = now;
    if (sun.h >= 20) { sun.h = 20; stopSweep(); }
    setRange(IN('hour'), sun.h); renderSun();
    if (sweepRaf) sweepRaf = requestAnimationFrame(step);
  };
  sweepRaf = requestAnimationFrame(step);
});
goNow();

// Live solar time in the bar
const nowEl = $('[data-now]');
const tickNow = () => { const n = nowSolar(); nowEl.textContent = `Atlanta, solar time ${fmtHM(n.h)}`; };
tickNow(); setInterval(tickNow, 30000);

/* ------------------------------------------------------------------
   §2 I–V curve (single-diode approximation, series/shunt resistance ignored)
   ------------------------------------------------------------------ */
const MOD = { Ns: 72, isc: 10.2, voc: 49.0, a: 0.0005, b: -0.0029, n: 1.3 };
const IVX = (v) => 50 + (v / 55) * 550, IVY = (i) => 340 - (i / 12) * 320, PVY = (p) => 340 - (p / 480) * 320;
(() => {
  let s = '';
  for (let v = 0; v <= 55; v += 10) s += `<line x1="${IVX(v)}" x2="${IVX(v)}" y1="20" y2="340"/><text x="${IVX(v)}" y="356" text-anchor="middle">${v}</text>`;
  for (let i = 0; i <= 12; i += 3) s += `<line x1="50" x2="600" y1="${IVY(i)}" y2="${IVY(i)}"/><text x="42" y="${IVY(i) + 4}" text-anchor="end">${i}</text><text x="608" y="${IVY(i) + 4}" class="pw" style="fill:#307C82">${Math.round(i * 40)}</text>`;
  $('[data-iv-grid]').innerHTML = s;
})();
const cell = { g: 1000, tc: 25 };
function renderIV() {
  const { g, tc } = cell;
  const vt = 8.617e-5 * (tc + 273.15);
  const nvt = MOD.n * vt * MOD.Ns;
  const isc = MOD.isc * (g / 1000) * (1 + MOD.a * (tc - 25));
  const voc = Math.max(0, MOD.voc * (1 + MOD.b * (tc - 25)) + nvt * Math.log(g / 1000));
  let iv = '', pv = '', best = { p: 0, v: 0, i: 0 };
  const N = 140;
  for (let k = 0; k <= N; k++) {
    const v = (voc * k) / N;
    const i = Math.max(0, isc * (1 - Math.exp((v - voc) / nvt)));
    const p = v * i;
    if (p > best.p) best = { p, v, i };
    iv += `${k ? 'L' : 'M'}${IVX(v).toFixed(1)} ${IVY(i).toFixed(1)}`;
    pv += `${k ? 'L' : 'M'}${IVX(v).toFixed(1)} ${PVY(p).toFixed(1)}`;
  }
  $('[data-iv-line]').setAttribute('d', iv);
  $('[data-pv-line]').setAttribute('d', pv);
  $('[data-pv-area]').setAttribute('d', `${pv}L${IVX(voc)} 340L50 340Z`);
  const mx = IVX(best.v), my = IVY(best.i);
  $('[data-mpp]').querySelector('circle').setAttribute('cx', mx);
  $('[data-mpp]').querySelector('circle').setAttribute('cy', my);
  const mv = $('[data-mpp-v]'), mh = $('[data-mpp-h]');
  mv.setAttribute('x1', mx); mv.setAttribute('x2', mx); mv.setAttribute('y1', my); mv.setAttribute('y2', 340);
  mh.setAttribute('x1', 50); mh.setAttribute('x2', mx); mh.setAttribute('y1', my); mh.setAttribute('y2', my);
  O('pmp').textContent = `${best.p.toFixed(0)} W`;
  O('vmp').textContent = `${best.v.toFixed(1)} V`;
  O('imp').textContent = `${best.i.toFixed(2)} A`;
  O('voc').textContent = `${voc.toFixed(1)} V`;
  O('ff').textContent = (best.p / (voc * isc || 1)).toFixed(3);
  O('g').textContent = `${g} W/m²`;
  O('tc').textContent = `${tc} °C`;
}
IN('g').addEventListener('input', (e) => { cell.g = +e.target.value; renderIV(); });
IN('tc').addEventListener('input', (e) => { cell.tc = +e.target.value; renderIV(); });
const PRESETS = { stc: [1000, 25], summer: [950, 65], winter: [900, -5] };
$$('[data-preset]').forEach((b) => b.addEventListener('click', () => {
  const [g, t] = PRESETS[b.dataset.preset];
  // ease toward the preset so the curve visibly moves
  const g0 = cell.g, t0 = cell.tc, t1 = performance.now(), dur = RM ? 0 : 600;
  const step = (now) => {
    const k = dur ? clamp((now - t1) / dur) : 1, e = 1 - Math.pow(1 - k, 3);
    cell.g = Math.round(g0 + (g - g0) * e); cell.tc = Math.round(t0 + (t - t0) * e);
    setRange(IN('g'), cell.g); setRange(IN('tc'), cell.tc); renderIV();
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}));
renderIV();

/* ------------------------------------------------------------------
   §3 Tilt and direction: annual yield map
   ------------------------------------------------------------------ */
const SAMPLES = [];
for (let doy = 1; doy <= 365; doy += 6) for (let h = 4.25; h < 20; h += 0.5) {
  const p = sunPos(doy, h);
  if (p.alt > 0) SAMPLES.push({ alt: p.alt * D2R, az: p.az * D2R, dni: dni(p.alt), ghi: ghi(p.alt) });
}
const DAY_W = 6, HR_W = 0.5, PR = 0.56;
function annualYield(tilt, paz) {
  const t = tilt * D2R, pz = paz * D2R, ct = Math.cos(t), st = Math.sin(t);
  let sum = 0;
  for (const s of SAMPLES) {
    const cosi = Math.sin(s.alt) * ct + Math.cos(s.alt) * st * Math.cos(s.az - pz);
    const beam = s.dni * Math.max(0, cosi);
    const diffuse = 0.1 * s.dni * (1 + ct) / 2;
    const ground = 0.2 * s.ghi * (1 - ct) / 2;
    sum += beam + diffuse + ground;
  }
  return (sum * DAY_W * HR_W) / 1000 * PR; // kWh per kW of panels per year
}
const GX = 19, GY = 13; // azimuth 90..270 step 10, tilt 90..0 step 7.5
const grid = [];
let gmax = 0, best = null;
for (let y = 0; y < GY; y++) for (let x = 0; x < GX; x++) {
  const tilt = 90 - y * 7.5, az = 90 + x * 10, v = annualYield(tilt, az);
  grid.push(v);
  if (v > gmax) { gmax = v; best = { tilt, az }; }
}
// fine search for the optimum
for (let t = 20; t <= 40; t += 1) { const v = annualYield(t, 180); if (v > gmax) { gmax = v; best = { tilt: t, az: 180 }; } }

const heat = $('[data-heat]');
(() => {
  const small = document.createElement('canvas'); small.width = GX; small.height = GY;
  const sc = small.getContext('2d'), img = sc.createImageData(GX, GY);
  const lo = [248, 250, 250], mid = [98, 174, 179], hi = [18, 59, 72];
  grid.forEach((v, i) => {
    const k = clamp((v / gmax - 0.45) / 0.55);
    const [a, b, t] = k < 0.6 ? [lo, mid, k / 0.6] : [mid, hi, (k - 0.6) / 0.4];
    img.data.set([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, 255], i * 4);
  });
  sc.putImageData(img, 0, 0);
  const ctx = heat.getContext('2d');
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(small, 0, 0, heat.width, heat.height);
  // contour-like ticks at 90/95% of best
  ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.font = '10px "IBM Plex Mono", monospace';
  ctx.fillText(`best ≈ ${best.tilt}° S`, 8, heat.height - 8);
})();

const tiltState = { tilt: 30, paz: 180 };
const compass = (a) => ['E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W'][Math.round((a - 90) / 22.5)];
function renderTilt() {
  const { tilt, paz } = tiltState;
  const v = annualYield(tilt, paz);
  O('tilt').textContent = `${tilt}°`; O('tilt2').textContent = `${tilt}°`;
  O('face').textContent = `${compass(paz)} · ${paz}°`; O('az2').textContent = `${paz}°`;
  O('rel').textContent = `${((v / gmax) * 100).toFixed(1)} %`;
  O('yield').textContent = `${Math.round(v).toLocaleString()} kWh/kW·yr`;
  const cross = $('[data-cross]');
  const r = heat.getBoundingClientRect(), pr = heat.parentElement.getBoundingClientRect();
  cross.style.left = `${r.left - pr.left + ((paz - 90) / 180) * r.width}px`;
  cross.style.top = `${r.top - pr.top + (1 - tilt / 90) * r.height}px`;
  $('[data-panel]').setAttribute('transform', `rotate(${-tilt})`);
  const a = tilt * D2R, R = 46;
  $('[data-tilt-arc]').setAttribute('d', `M${120 + R} 130 A${R} ${R} 0 0 0 ${(120 + R * Math.cos(a)).toFixed(1)} ${(130 - R * Math.sin(a)).toFixed(1)}`);
  $('[data-tilt-t]').textContent = `${tilt}°`;
}
IN('tilt').addEventListener('input', (e) => { tiltState.tilt = +e.target.value; renderTilt(); });
IN('paz').addEventListener('input', (e) => { tiltState.paz = +e.target.value; renderTilt(); });
let heatDrag = false;
function fromHeat(e) {
  const r = heat.getBoundingClientRect();
  tiltState.paz = Math.round(90 + clamp((e.clientX - r.left) / r.width) * 180);
  tiltState.tilt = Math.round(90 - clamp((e.clientY - r.top) / r.height) * 90);
  setRange(IN('tilt'), tiltState.tilt); setRange(IN('paz'), tiltState.paz); renderTilt();
}
heat.addEventListener('pointerdown', (e) => { heatDrag = true; heat.setPointerCapture(e.pointerId); fromHeat(e); });
heat.addEventListener('pointermove', (e) => { if (heatDrag) fromHeat(e); });
heat.addEventListener('pointerup', () => { heatDrag = false; });
addEventListener('resize', renderTilt);
renderTilt();

/* ------------------------------------------------------------------
   §4 Units
   ------------------------------------------------------------------ */
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const sci = (x) => { if (!x) return '0'; const e = Math.floor(Math.log10(x)); return `${(x / 10 ** e).toFixed(2)} × 10${String(e).split('').map((c) => SUP[c]).join('')}`; };
const nice = (x) => x >= 100 ? Math.round(x).toLocaleString() : x >= 10 ? x.toFixed(1) : x >= 0.1 ? x.toFixed(2) : x.toFixed(3);
const EQUIV = [
  ['Hours of a 10 W LED bulb', (k) => k * 100, 'h'],
  ['Phone charges (≈15 Wh)', (k) => (k * 1000) / 15, '×'],
  ['Litres of water boiled', (k) => k / 0.11, 'L'],
  ['Kilometres in an electric car', (k) => k / 0.17, 'km'],
  ['Apples lifted one metre', (k) => k * 3.6e6, ''],
];
const kwhIn = $('[data-kwh]'), kwhLog = $('[data-kwh-log]');
function renderUnits(kwh) {
  $('[data-joules]').textContent = `= ${sci(kwh * 3.6e6)} J`;
  $('[data-equiv]').innerHTML = EQUIV.map(([label, f, u]) => {
    const v = f(kwh);
    const txt = v >= 1e6 ? sci(v) : nice(v);
    return `<li><span>${label}</span><strong>${txt}${u ? ` ${u}` : ''}</strong></li>`;
  }).join('');
}
kwhIn.addEventListener('input', () => { const k = Math.max(0, +kwhIn.value || 0); if (k > 0) setRange(kwhLog, clamp(Math.log10(k), -3, 3)); renderUnits(k); });
kwhLog.addEventListener('input', () => { const k = 10 ** +kwhLog.value; kwhIn.value = k >= 100 ? Math.round(k) : k >= 1 ? k.toFixed(2) : k.toPrecision(2); renderUnits(+kwhIn.value); });
renderUnits(1);

/* ------------------------------------------------------------------
   Contents: active section + per-section progress
   ------------------------------------------------------------------ */
const toc = $('[data-toc]'), tocBtn = $('[data-toc-btn]');
const links = $$('a', toc), secs = $$('[data-sec]');
onScroll(() => {
  const mid = innerHeight * 0.3;
  let active = 0;
  secs.forEach((s, i) => {
    const r = s.getBoundingClientRect();
    const p = clamp((mid - r.top) / r.height);
    links[i].querySelector('b').style.setProperty('--p', p.toFixed(3));
    if (r.top <= mid) active = i;
  });
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) active = secs.length - 1;
  links.forEach((a, i) => a.classList.toggle('is-on', i === active));
  $('[data-toc-current]').textContent = `${links[active].querySelector('span').textContent} ${links[active].childNodes[1].textContent}`;
});
function setToc(open) { toc.classList.toggle('is-open', open); tocBtn.setAttribute('aria-expanded', String(open)); }
tocBtn.addEventListener('click', () => setToc(!toc.classList.contains('is-open')));
links.forEach((a) => a.addEventListener('click', () => setToc(false)));
addEventListener('keydown', (e) => { if (e.key === 'Escape') setToc(false); });

$('[data-copy]').addEventListener('click', (e) => copyEmail(e.currentTarget));
