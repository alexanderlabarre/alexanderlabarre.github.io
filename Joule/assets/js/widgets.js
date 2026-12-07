// Smaller interactive pieces: reveals, the word-by-word statement, the
// ecosystem carousel, the joule scale, cursor spotlights, magnetic buttons,
// copy-to-clipboard and the live sunlight counter.
import { prefs } from './prefs.js';
import { sound } from './sound.js';

/* ---------- Scroll reveals ---------- */
export function initReveals() {
  const els = document.querySelectorAll('[data-reveal]');
  if (prefs.reducedMotion || !('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('is-in'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  els.forEach((el) => io.observe(el));
}

/* ---------- Statement: words light up as you scroll ---------- */
export function initStatement() {
  const p = document.querySelector('[data-words]');
  if (!p) return;
  const highlight = new Set(['closer:', 'home,', 'care,', 'waste.']);
  const words = p.textContent.trim().split(/\s+/);
  p.textContent = '';
  const spans = words.map((w, i) => {
    const s = document.createElement('span');
    s.className = 'w' + (highlight.has(w) ? ' hl' : '');
    s.textContent = w;
    p.append(s, i < words.length - 1 ? ' ' : '');
    return s;
  });
  let visible = false;
  let lastCount = -1;
  function update() {
    if (!visible) return;
    const r = p.getBoundingClientRect();
    // Progress from when the paragraph's top hits 85% of the viewport until its bottom hits 60%
    const start = innerHeight * 0.85;
    const end = innerHeight * 0.6;
    const prog = Math.min(1, Math.max(0, (start - r.top) / (start - end + r.height)));
    const count = Math.round(prog * spans.length);
    if (count === lastCount) return;
    lastCount = count;
    spans.forEach((s, i) => s.classList.toggle('on', i < count));
  }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; update(); }).observe(p);
  let ticking = false;
  addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { update(); ticking = false; });
  }, { passive: true });
}

/* ---------- Ecosystem carousel ---------- */
export function initCarousel(root) {
  if (!root) return;
  const track = root.querySelector('[data-track]');
  const cards = [...track.children];
  const dots = root.querySelector('[data-dots]');
  const prev = root.querySelector('[data-prev]');
  const next = root.querySelector('[data-next]');

  cards.forEach((c, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-label', `Card ${i + 1}: ${c.querySelector('h3').textContent}`);
    b.addEventListener('click', () => go(i));
    dots.appendChild(b);
  });
  const dotBtns = [...dots.children];

  let index = 0;
  const step = () => cards[1].offsetLeft - cards[0].offsetLeft;
  function go(i) {
    i = Math.max(0, Math.min(cards.length - 1, i));
    track.scrollTo({ left: cards[i].offsetLeft - cards[0].offsetLeft, behavior: prefs.reducedMotion ? 'auto' : 'smooth' });
  }
  function sync() {
    const i = Math.round(track.scrollLeft / step());
    const maxed = track.scrollLeft >= track.scrollWidth - track.clientWidth - 4;
    index = maxed ? cards.length - 1 : Math.max(0, Math.min(cards.length - 1, i));
    dotBtns.forEach((d, k) => d.setAttribute('aria-selected', String(k === index)));
    prev.disabled = track.scrollLeft < 4;
    next.disabled = maxed;
  }
  let raf = 0;
  track.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; sync(); }); }, { passive: true });
  prev.addEventListener('click', () => { go(index - 1); sound.click(); });
  next.addEventListener('click', () => { go(index + 1); sound.click(); });
  track.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(index + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(index - 1); }
  });

  // Mouse drag with release momentum, then snap
  let down = false, moved = false, startX = 0, startLeft = 0, lastX = 0, lastT = 0, vel = 0;
  track.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    down = true; moved = false;
    startX = lastX = e.clientX; startLeft = track.scrollLeft; lastT = performance.now(); vel = 0;
  });
  addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - startX;
    if (!moved && Math.abs(dx) > 4) { moved = true; track.classList.add('is-dragging'); track.setPointerCapture?.(e.pointerId); }
    if (!moved) return;
    track.scrollLeft = startLeft - dx;
    const now = performance.now();
    vel = (e.clientX - lastX) / Math.max(1, now - lastT);
    lastX = e.clientX; lastT = now;
  });
  addEventListener('pointerup', () => {
    if (!down) return;
    down = false;
    if (!moved) return;
    track.classList.remove('is-dragging');
    const projected = track.scrollLeft - vel * 220;
    go(Math.round(projected / step()));
  });
  track.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);

  // Only animate illustrations of cards that are on screen
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => en.target.classList.toggle('is-visible', en.isIntersecting));
  }, { threshold: 0.2 });
  cards.forEach((c) => io.observe(c));

  sync();
  addEventListener('resize', sync);
}

/* ---------- How much is a joule? ---------- */
const SCALE = [
  { j: 1, desc: 'Lifting a small apple one metre.', sub: 'About 100 grams, raised against Earth’s gravity.' },
  { j: 1000, desc: 'Midday sunlight on one square metre, every second.', sub: 'Roughly 1,000 watts per square metre in full sun at sea level.' },
  { j: 54000, desc: 'Charging a typical smartphone from empty.', sub: 'About 15 watt-hours.' },
  { j: 335000, desc: 'Bringing a litre of water from room temperature to a boil.', sub: '4,186 J per kilogram per degree, across 80 °C.' },
  { j: 3.6e6, desc: 'One kilowatt-hour. A 10 W LED bulb for 100 hours.', sub: 'The unit on your electricity bill.' },
  { j: 1.04e8, desc: 'An average U.S. home for one day.', sub: 'About 29 kWh, based on U.S. EIA residential averages.' },
];
function formatJ(j) {
  if (j >= 1e6) return { n: (j / 1e6).toLocaleString(undefined, { maximumFractionDigits: 1 }), u: 'MJ' };
  if (j >= 1e3) return { n: (j / 1e3).toLocaleString(undefined, { maximumFractionDigits: 1 }), u: 'kJ' };
  return { n: j.toLocaleString(undefined, { maximumFractionDigits: 0 }), u: 'J' };
}
export function initScale(root) {
  if (!root) return;
  const input = root.querySelector('[data-scale-input]');
  const num = root.querySelector('[data-scale-num]');
  const unit = root.querySelector('[data-scale-unit]');
  const desc = root.querySelector('[data-scale-desc]');
  const sub = root.querySelector('[data-scale-sub]');
  const ticks = root.querySelector('[data-scale-ticks]');
  input.max = String(SCALE.length - 1);

  SCALE.forEach((s, i) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    const f = formatJ(s.j);
    b.textContent = `${f.n} ${f.u}`;
    b.addEventListener('click', () => { input.value = String(i); show(i); });
    li.appendChild(b);
    ticks.appendChild(li);
  });
  const tickBtns = [...ticks.querySelectorAll('button')];

  let shown = 1;
  let anim = 0;
  function show(i) {
    const s = SCALE[i];
    tickBtns.forEach((b, k) => b.setAttribute('aria-current', String(k === i)));
    input.style.setProperty('--fill', `${(i / (SCALE.length - 1)) * 100}%`);
    desc.textContent = s.desc;
    sub.textContent = s.sub;
    sound.chime(i);
    // Count in log space so each order of magnitude takes equal time
    cancelAnimationFrame(anim);
    const from = Math.log10(shown), to = Math.log10(s.j);
    const t0 = performance.now();
    const dur = prefs.reducedMotion ? 0 : 700;
    const tick = (now) => {
      const p = dur ? Math.min(1, (now - t0) / dur) : 1;
      const e = 1 - Math.pow(1 - p, 4);
      shown = Math.pow(10, from + (to - from) * e);
      const f = formatJ(p === 1 ? s.j : shown);
      num.textContent = f.n;
      unit.textContent = f.u;
      if (p < 1) anim = requestAnimationFrame(tick);
    };
    anim = requestAnimationFrame(tick);
  }
  input.addEventListener('input', () => show(parseInt(input.value, 10)));
  show(0);
}

/* ---------- Cursor spotlight on cards ---------- */
export function initSpotlights() {
  if (!matchMedia('(pointer: fine)').matches) return;
  let pending = null;
  document.addEventListener('pointermove', (e) => {
    const card = e.target.closest?.('[data-spot]');
    if (!card) return;
    if (!pending) requestAnimationFrame(() => {
      const { card: c, x, y } = pending;
      const r = c.getBoundingClientRect();
      c.style.setProperty('--mx', `${x - r.left}px`);
      c.style.setProperty('--my', `${y - r.top}px`);
      pending = null;
    });
    pending = { card, x: e.clientX, y: e.clientY };
  }, { passive: true });
}

/* ---------- Magnetic buttons ---------- */
export function initMagnetic() {
  if (!matchMedia('(pointer: fine)').matches) return;
  document.querySelectorAll('[data-magnetic]').forEach((el) => {
    const strength = el.classList.contains('contact-email') ? 0.12 : 0.25;
    el.addEventListener('pointermove', (e) => {
      if (prefs.reducedMotion) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${((e.clientX - r.left - r.width / 2) * strength).toFixed(1)}px`);
      el.style.setProperty('--my', `${((e.clientY - r.top - r.height / 2) * strength).toFixed(1)}px`);
    });
    el.addEventListener('pointerleave', () => { el.style.setProperty('--mx', '0px'); el.style.setProperty('--my', '0px'); });
  });
}

/* ---------- Copy email ---------- */
export function initCopy() {
  const toast = document.querySelector('[data-toast]');
  let timer = 0;
  const show = (msg) => {
    toast.textContent = msg;
    toast.classList.add('is-on');
    clearTimeout(timer);
    timer = setTimeout(() => toast.classList.remove('is-on'), 2200);
  };
  document.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(b.dataset.copy);
      show('Email address copied');
      sound.chime(4);
    } catch {
      show(b.dataset.copy);
    }
  }));
}

/* ---------- Live sunlight counter ---------- */
export function initSunCounter() {
  const out = document.querySelector('[data-sun-j]');
  const year = document.querySelector('[data-year]');
  if (year) year.textContent = String(new Date().getFullYear());
  if (!out) return;
  const t0 = performance.now();
  const update = () => {
    const j = ((performance.now() - t0) / 1000) * 1000; // ~1 kW/m² midday sun
    const f = formatJ(j);
    out.textContent = `${f.n} ${f.u}`;
  };
  let visible = false;
  let id = 0;
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    clearInterval(id);
    if (visible) { update(); id = setInterval(update, 250); }
  }).observe(out);
}
