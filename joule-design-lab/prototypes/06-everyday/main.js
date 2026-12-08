import { simulateDay, solarAt, clamp, lerp, onScroll, loop, reducedMotion, fmtTime, copyEmail } from '../../shared/js/kit.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = reducedMotion();
const DAY = simulateDay({ soc0: 0.55, step: 0.25 });

/* ---------------- Illustrated house ---------------- */
const SKY = [ // hour, top, bottom
  [0, '#13222B', '#24394A'], [5.4, '#2B3F55', '#6B6A7A'], [6.6, '#F0C9A8', '#FBE6CF'], [9, '#BFDCE0', '#F2EEE4'],
  [15.5, '#B5D6DC', '#EFEDE2'], [18, '#F2B98A', '#F7DCC2'], [19.4, '#5B5C7A', '#D8A58C'], [20.8, '#1C2D39', '#34495A'], [24, '#13222B', '#24394A'],
];
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };
function skyAt(h) {
  for (let i = 0; i < SKY.length - 1; i++) {
    const [h0, t0, b0] = SKY[i], [h1, t1, b1] = SKY[i + 1];
    if (h >= h0 && h <= h1) { const t = (h - h0) / (h1 - h0); return [mix(t0, t1, t), mix(b0, b1, t)]; }
  }
  return [SKY[0][1], SKY[0][2]];
}
const night = (h) => clamp(Math.max(1 - (h - 5.2) / 1.6, (h - 18.6) / 1.8, 0));

let uid = 0;
function houseSVG(label) {
  const id = `h${uid++}`;
  const stars = Array.from({ length: 22 }, (_, i) => `<circle cx="${(i * 97) % 500}" cy="${12 + ((i * 53) % 150)}" r="${i % 3 ? 1 : 1.6}"/>`).join('');
  return `<svg viewBox="0 0 500 400" role="img" aria-label="${label}">
  <defs>
    <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" data-sky-top/><stop offset="1" data-sky-bot/></linearGradient>
    <radialGradient id="${id}g"><stop offset="0" stop-color="#FFD58A" stop-opacity=".55"/><stop offset="1" stop-color="#FFD58A" stop-opacity="0"/></radialGradient>
    <radialGradient id="${id}sun"><stop offset="0" stop-color="#FFE7B0"/><stop offset=".45" stop-color="#F7C46C"/><stop offset="1" stop-color="#F7C46C" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="500" height="400" fill="url(#${id}s)"/>
  <g fill="#FBF8F3" data-stars>${stars}</g>
  <circle r="46" fill="url(#${id}sun)" data-sun/>
  <g data-moon><circle r="13" fill="#F4EFE6"/><circle r="13" cx="6" cy="-4" fill="#1C2D39" data-moon-cut/></g>
  <g fill="#FFFFFF" opacity=".75" data-clouds><g class="cloud"><ellipse cx="60" cy="70" rx="38" ry="12"/><ellipse cx="80" cy="62" rx="24" ry="14"/></g><g class="cloud c2"><ellipse cx="0" cy="120" rx="30" ry="9"/><ellipse cx="16" cy="113" rx="18" ry="11"/></g></g>
  <path d="M0 318 C120 300 260 312 500 296 V400 H0z" fill="#C9C7A6"/>
  <path d="M0 340 C160 330 330 344 500 330 V400 H0z" fill="#B7B38F"/>
  <rect x="62" y="252" width="10" height="70" rx="3" fill="#7A6250"/>
  <circle cx="67" cy="236" r="36" fill="#8FA88F"/><circle cx="48" cy="254" r="22" fill="#7F9C80"/><circle cx="88" cy="252" r="24" fill="#86A386"/>
  <rect x="150" y="188" width="226" height="140" fill="#FBF8F3"/>
  <rect x="150" y="318" width="226" height="10" fill="#E9DDCB"/>
  <rect x="320" y="106" width="20" height="40" fill="#9A8371"/>
  <path d="M132 196 L176 118 L350 118 L394 196 Z" fill="#8A7464"/>
  <g data-panels>
    <path d="M186 128 L232 128 L222 150 L174 150 Z" fill="#123B48"/><path d="M238 128 L284 128 L278 150 L228 150 Z" fill="#123B48"/><path d="M290 128 L336 128 L334 150 L284 150 Z" fill="#123B48"/>
    <path d="M172 154 L220 154 L210 178 L158 178 Z" fill="#123B48"/><path d="M226 154 L276 154 L270 178 L216 178 Z" fill="#123B48"/><path d="M282 154 L334 154 L332 178 L276 178 Z" fill="#123B48"/>
    <path d="M186 128 L336 128 L332 178 L158 178 Z" fill="#62AEB3" opacity="0" data-panel-glow style="mix-blend-mode:screen"/>
  </g>
  <rect x="150" y="188" width="226" height="140" fill="#0D1A22" opacity="0" data-dusk/>
  <rect x="0" y="290" width="500" height="110" fill="#0D1A22" opacity="0" data-dusk/>
  <rect x="40" y="200" width="70" height="125" fill="#0D1A22" opacity="0" data-dusk/>
  <g data-glows opacity="0"><circle cx="210" cy="232" r="60" fill="url(#${id}g)"/><circle cx="210" cy="292" r="70" fill="url(#${id}g)"/></g>
  <rect x="180" y="208" width="58" height="46" rx="4" class="h-win" data-win="0"/>
  <rect x="288" y="208" width="58" height="46" rx="4" class="h-win" data-win="1"/>
  <rect x="180" y="268" width="66" height="50" rx="4" class="h-win" data-win="2"/>
  <path d="M209 208v46M180 231h58M317 208v46M288 231h58M213 268v50M180 293h66" stroke="#FBF8F3" stroke-width="3"/>
  <rect x="290" y="262" width="40" height="66" rx="3" fill="#123B48"/><circle cx="321" cy="296" r="2.5" fill="#F2B661"/>
  <g transform="translate(392 268)"><rect width="34" height="54" rx="6" fill="#E9DDCB" stroke="#B7A894"/><g data-batt>${[0, 1, 2, 3].map((i) => `<rect x="9" y="${40 - i * 10}" width="16" height="6" rx="1.5"/>`).join('')}</g></g>
  </svg>`;
}

function paintHouse(el, h) {
  const [top, bot] = skyAt(h);
  el.querySelector('[data-sky-top]').setAttribute('stop-color', top);
  el.querySelector('[data-sky-bot]').setAttribute('stop-color', bot);
  const n = night(h);
  el.querySelector('[data-stars]').setAttribute('opacity', (n * 0.9).toFixed(2));
  // sun travels 6:00 → 19:30 along an arc
  const day = (h - 6) / 13.5;
  const sun = el.querySelector('[data-sun]');
  sun.setAttribute('opacity', day > -0.02 && day < 1.02 ? (1 - n * 0.8).toFixed(2) : 0);
  sun.setAttribute('cx', (30 + day * 440).toFixed(1));
  sun.setAttribute('cy', (300 - Math.sin(Math.PI * clamp(day, 0, 1)) * 230).toFixed(1));
  const moon = el.querySelector('[data-moon]');
  moon.setAttribute('transform', `translate(${420 - n * 20} ${70 + (1 - n) * 40})`);
  moon.setAttribute('opacity', n.toFixed(2));
  el.querySelector('[data-moon-cut]').setAttribute('fill', top);
  el.querySelector('[data-clouds]').setAttribute('opacity', (0.75 - n * 0.6).toFixed(2));
  el.querySelectorAll('[data-dusk]').forEach((r) => r.setAttribute('opacity', (n * 0.5).toFixed(2)));
  el.querySelector('[data-panel-glow]').setAttribute('opacity', (solarAt(h) / 5 * 0.45).toFixed(2));
  // windows: lit when it's dark and someone's home
  const home = h < 8.2 || h > 17.5;
  const lit = [home && n > 0.15 && h < 23.6, home && n > 0.15 && h < 22.4, home && n > 0.1 && h < 22.8];
  el.querySelectorAll('[data-win]').forEach((w, i) => w.setAttribute('fill', lit[i] ? '#FFD58A' : mix('#CFE0E2', '#2A3D48', n)));
  el.querySelector('[data-glows]').setAttribute('opacity', (lit.some(Boolean) ? n : 0).toFixed(2));
  const s = DAY[Math.round(clamp(h, 0, 24) / 0.25)];
  el.querySelectorAll('[data-batt] rect').forEach((r, i) => r.setAttribute('fill', s.soc > i * 0.25 + 0.05 ? '#307C82' : '#D8CCBA'));
}

const houses = $$('[data-house]').map((el) => {
  el.innerHTML = houseSVG(el.dataset.houseLabel);
  const h = +el.dataset.house;
  paintHouse(el, h);
  return { el, h, target: h, live: el.hasAttribute('data-house-live') };
});
if (RM) $$('.cloud').forEach((c) => c.style.animation = 'none');

/* ---------------- Day story ---------------- */
const live = houses.find((x) => x.live);
const clock = $('[data-day-clock]');
const steps = $$('.step');
let dayVisible = false;
const anim = loop((dt) => {
  const d = live.target - live.h;
  if (Math.abs(d) < 0.01) { live.h = live.target; paint(); return false; }
  live.h += d * (RM ? 1 : 1 - Math.pow(0.0025, dt / 1000));
  paint();
}, () => dayVisible);
function paint() { paintHouse(live.el, live.h); clock.textContent = fmtTime(live.h); }
const io = new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) return;
  steps.forEach((s) => s.classList.toggle('is-on', s === e.target));
  live.target = +e.target.dataset.hour;
  anim.kick();
}), { rootMargin: '-45% 0px -45% 0px' });
steps.forEach((s) => io.observe(s));
new IntersectionObserver(([e]) => { dayVisible = e.isIntersecting; anim.kick(); }).observe($('.day'));
steps[0].classList.add('is-on');
paint();

/* ---------------- Estimate ---------------- */
const ROOF = { balcony: 0.8, town: 4, house: 8 };
const PRICE = 0.15;
const bill = $('[data-bill]');
function estimate() {
  const home = $('input[name="home"]:checked').value;
  const yieldPerKw = +$('input[name="sun"]:checked').value;
  const use = (+bill.value / PRICE) * 12;
  const size = Math.min(ROOF[home], use / yieldPerKw);
  const made = size * yieldPerKw;
  const cover = clamp(made / use);
  $('[data-bill-out]').textContent = `$${bill.value}`;
  $('[data-size]').textContent = `${size < 1 ? size.toFixed(1) : size.toFixed(1)} kW`;
  $('[data-made]').textContent = `${Math.round(made / 10) * 10 > 0 ? (Math.round(made / 10) * 10).toLocaleString() : 0} kWh`;
  $('[data-use]').textContent = `${(Math.round(use / 10) * 10).toLocaleString()} kWh`;
  $('[data-cover]').textContent = `${Math.round(cover * 100)}%`;
  $('[data-pie-val]').style.strokeDasharray = `${(cover * 100).toFixed(1)} 100`;
}
$$('input[name="home"], input[name="sun"]').forEach((i) => i.addEventListener('change', estimate));
bill.addEventListener('input', estimate);
estimate();

/* ---------------- Dock ---------------- */
const dock = $('[data-dock]'), ind = $('[data-dock-ind]');
const links = $$('[data-dock-link]');
const secs = $$('[data-sec]');
let current = '';
function setActive(id) {
  if (id === current) return;
  current = id;
  links.forEach((a) => a.classList.toggle('is-on', a.dataset.dockLink === id));
  requestAnimationFrame(placeInd);
}
function placeInd() {
  const a = links.find((l) => l.classList.contains('is-on'));
  if (!a) { ind.style.width = '0px'; return; }
  ind.style.width = `${a.offsetWidth}px`;
  ind.style.transform = `translateX(${a.offsetLeft}px)`;
}
onScroll(() => {
  const mid = innerHeight * 0.4;
  let id = secs[0].id;
  for (const s of secs) if (s.getBoundingClientRect().top <= mid) id = s.id;
  if (secs.at(-1).getBoundingClientRect().bottom < mid) id = '';
  setActive(id);
});
addEventListener('resize', placeInd);
document.fonts?.ready.then(placeInd);

$('[data-copy]').addEventListener('click', (e) => copyEmail(e.currentTarget, 'Copied'));
