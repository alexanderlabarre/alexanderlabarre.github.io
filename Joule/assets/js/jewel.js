// The hero jewel: tilts toward the cursor, catches a moving specular
// highlight, and can be "charged" by clicking. A small reward for curiosity.
import { prefs } from './prefs.js';
import { sound } from './sound.js';

export function initJewel(hero, field) {
  const jewel = hero.querySelector('[data-jewel]');
  const tilt = hero.querySelector('[data-jewel-tilt]');
  const spec = hero.querySelector('[data-spec]');
  const ring = hero.querySelector('[data-jewel-ring]');
  const meter = hero.querySelector('[data-jewel-meter]');
  const stage = hero.querySelector('[data-jewel-stage]');
  if (!jewel) return;

  const fine = matchMedia('(pointer: fine)').matches;
  const s = { rx: 0, ry: 0, trx: 0, try: 0, sx: 700, sy: 420, tsx: 700, tsy: 420, lift: 0, tlift: 0 };
  let raf = 0;
  let last = 0;
  let visible = true;

  function frame(now) {
    const dt = Math.min(50, now - last || 16.7);
    last = now;
    const k = 1 - Math.exp(-dt / 140);
    s.rx += (s.trx - s.rx) * k;
    s.ry += (s.try - s.ry) * k;
    s.sx += (s.tsx - s.sx) * k;
    s.sy += (s.tsy - s.sy) * k;
    s.lift += (s.tlift - s.lift) * (1 - Math.exp(-dt / 220));
    // Fade the jewel back as the hero scrolls away (Apple-like depth)
    const scale = 1 - s.lift * 0.12;
    tilt.style.transform = `translate3d(0, ${(-s.lift * 60).toFixed(2)}px, 0) rotateX(${s.rx.toFixed(3)}deg) rotateY(${s.ry.toFixed(3)}deg) scale(${scale.toFixed(4)})`;
    spec.setAttribute('cx', s.sx.toFixed(1));
    spec.setAttribute('cy', s.sy.toFixed(1));
    const settled = Math.abs(s.trx - s.rx) < 0.01 && Math.abs(s.try - s.ry) < 0.01 &&
      Math.abs(s.tsx - s.sx) < 0.5 && Math.abs(s.tsy - s.sy) < 0.5 && Math.abs(s.tlift - s.lift) < 0.001;
    raf = settled ? 0 : requestAnimationFrame(frame);
  }
  const kick = () => { if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(frame); } };

  if (fine) {
    hero.addEventListener('pointermove', (e) => {
      if (prefs.reducedMotion) return;
      const r = stage.getBoundingClientRect();
      const nx = (e.clientX - (r.left + r.width / 2)) / innerWidth;   // -0.5..0.5
      const ny = (e.clientY - (r.top + r.height / 2)) / innerHeight;
      s.try = nx * 28;
      s.trx = -ny * 22;
      // highlight follows the cursor across the jewel surface (SVG units)
      s.tsx = 780 + nx * 900;
      s.tsy = 520 + ny * 800;
      kick();
    }, { passive: true });
    hero.addEventListener('pointerleave', () => {
      s.trx = 0; s.try = 0; s.tsx = 700; s.tsy = 420; kick();
    });
  }

  // Scroll-linked lift
  addEventListener('scroll', () => {
    if (prefs.reducedMotion) return;
    const p = Math.min(1, Math.max(0, scrollY / (hero.offsetHeight * 0.8)));
    s.tlift = p;
    kick();
  }, { passive: true });

  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    hero.querySelector('.jewel-float').style.animationPlayState = visible ? 'running' : 'paused';
    if (visible) kick();
  }).observe(hero);

  // Charging
  let charge = 0;
  let resetTimer = 0;
  const MAX = 5;
  jewel.addEventListener('click', () => {
    charge = Math.min(MAX, charge + 1);
    sound.chime(charge + 1);
    field.setCharge(0.25 + charge * 0.15);

    if (!prefs.reducedMotion) {
      const i = document.createElement('i');
      ring.appendChild(i);
      i.addEventListener('animationend', () => i.remove());
      const j = document.createElement('span');
      j.className = 'jewel-float-j';
      j.textContent = '+1 J';
      stage.appendChild(j);
      j.addEventListener('animationend', () => j.remove());
    }

    meter.textContent = charge < MAX ? `${charge} J stored · ${'●'.repeat(charge)}${'○'.repeat(MAX - charge)}` : 'Fully charged. Energy, refined.';
    meter.classList.add('is-on');
    jewel.classList.toggle('is-charged', charge >= 3);
    if (charge === MAX) {
      jewel.classList.remove('is-sweep');
      void jewel.offsetWidth;
      jewel.classList.add('is-sweep');
      setTimeout(() => { sound.chime(6); }, 180);
      setTimeout(() => { sound.chime(7); }, 360);
    }
    clearTimeout(resetTimer);
    resetTimer = setTimeout(() => {
      charge = 0;
      meter.classList.remove('is-on');
      jewel.classList.remove('is-charged', 'is-sweep');
    }, 6000);
  });
}
