// Hero scene: depth parallax for the orbit chips, the jewel's 3D tilt
// (rendered by the warp layer), and click-to-charge with a liquid ripple.
// A quiet "Tap the jewel" cue appears if nobody has found it after a moment.
import { prefs } from './prefs.js';
import { sound } from './sound.js';

export function initHero(warp) {
  const hero = document.querySelector('[data-hero]');
  const scene = hero?.querySelector('[data-hero-scene]');
  const jewel = hero?.querySelector('[data-jewel]');
  if (!scene || !jewel) return;
  const hint = scene.querySelector('[data-jewel-hint]');
  const meter = scene.querySelector('[data-jewel-meter]');
  const img = jewel.querySelector('img');
  const fine = matchMedia('(pointer: fine)').matches;

  /* ---- Parallax + tilt ---- */
  let raf = 0, px = 0, py = 0;
  if (fine) {
    hero.addEventListener('pointermove', (e) => {
      if (prefs.reducedMotion) return;
      const r = scene.getBoundingClientRect();
      px = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width * 0.75)));
      py = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height * 0.75)));
      if (!raf) raf = requestAnimationFrame(() => {
        raf = 0;
        scene.style.setProperty('--px', px.toFixed(3));
        scene.style.setProperty('--py', py.toFixed(3));
        warp.setHeroTilt?.(px, py);
      });
    }, { passive: true });
    hero.addEventListener('pointerleave', () => {
      scene.style.setProperty('--px', '0');
      scene.style.setProperty('--py', '0');
      warp.setHeroTilt?.(0, 0);
    });
  }

  /* ---- Discovery cue ---- */
  let found = false;
  try { found = sessionStorage.getItem('joule.jewel') === '1'; } catch { /* ignore */ }
  const hintTimer = found ? 0 : setTimeout(() => hint.classList.add('is-on'), 2600);

  /* ---- Charging ---- */
  const MAX = 5;
  let charge = 0, resetTimer = 0;
  jewel.addEventListener('click', (e) => {
    clearTimeout(hintTimer);
    hint.classList.remove('is-on');
    try { sessionStorage.setItem('joule.jewel', '1'); } catch { /* ignore */ }

    charge = Math.min(MAX, charge + 1);
    sound.chime(charge + 1);

    // Ripple from the click point (keyboard: from the centre)
    const r = img.getBoundingClientRect();
    const u = e.detail ? (e.clientX - r.left) / r.width : 0.5;
    const v = e.detail ? (e.clientY - r.top) / r.height : 0.5;
    warp.ripple?.(Math.min(1, Math.max(0, u)), Math.min(1, Math.max(0, v)));
    warp.setGlow?.(charge / MAX);

    if (!warp.active && !prefs.reducedMotion) {
      jewel.classList.remove('is-bump');
      void jewel.offsetWidth;
      jewel.classList.add('is-bump');
    }
    if (!prefs.reducedMotion) {
      const pop = document.createElement('span');
      pop.className = 'jewel-pop';
      pop.textContent = '+1 J';
      const sr = scene.getBoundingClientRect();
      pop.style.left = `${(e.detail ? e.clientX : r.left + r.width / 2) - sr.left}px`;
      pop.style.top = `${(e.detail ? e.clientY : r.top + r.height / 3) - sr.top}px`;
      scene.appendChild(pop);
      pop.addEventListener('animationend', () => pop.remove());
    }

    meter.textContent = charge < MAX
      ? `${charge} J stored  ${'●'.repeat(charge)}${'○'.repeat(MAX - charge)}`
      : 'Fully charged. Energy, refined.';
    meter.classList.add('is-on');
    jewel.classList.toggle('is-charged', charge >= MAX);
    if (charge === MAX) {
      setTimeout(() => sound.chime(6), 160);
      setTimeout(() => sound.chime(7), 320);
      setTimeout(() => warp.ripple?.(0.5, 0.5), 250);
    }
    clearTimeout(resetTimer);
    resetTimer = setTimeout(() => {
      charge = 0;
      meter.classList.remove('is-on');
      jewel.classList.remove('is-charged');
    }, 6000);
  });
}
