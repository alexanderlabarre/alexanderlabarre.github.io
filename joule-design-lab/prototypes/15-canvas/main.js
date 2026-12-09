// 15 · Living Canvas
// Full-window scenes with a strong depth-map parallax that follows the cursor (or the device's
// tilt on phones, when permitted). Each next scene starts as a small window in the middle of the
// screen and opens to fill it as you scroll; its note card arrives once the window is open.
import { boot, ticker, prefs, pointer } from '../../shared/g2/boot.js';
import { clamp } from '../../shared/g2/core.js';
import { mountDemo, mountFooter } from '../../shared/g2/demo.js';

mountDemo(document.querySelector('[data-demo]'), { img: 'art2/home-golden.webp', depth: 'art2/home-golden-depth.webp' });
mountFooter(document.body);
await boot({ nav: { logo: 'after-hero', tone: 'dark' }, spy: { startAfter: '.scene.first' } });

const ease = (t) => 1 - Math.pow(1 - t, 3);
const scenes = [...document.querySelectorAll('.scene')];
const first = scenes[0], over = first.querySelector('.brand-over');
const mobile = () => innerWidth < 900;

ticker.add(() => {
  const h = innerHeight;
  // Opening scene: brand fades upward as you leave.
  const r0 = first.getBoundingClientRect();
  over.style.setProperty('--fade', clamp(1 + r0.top / (h * 0.45)).toFixed(3));
  for (const s of scenes.slice(1)) {
    const r = s.getBoundingClientRect(); if (r.bottom < 0 || r.top > h) continue;
    // 0 when the scene's pin reaches the top of the window, 1 one window-height later.
    const raw = -r.top / h, p = clamp(raw), e = prefs.reduced ? 1 : ease(p);
    const win = s.querySelector('.win'), note = s.querySelector('.note');
    const ix = mobile() ? 8 : 30, iy = mobile() ? 22 : 26;
    // The window grows from a small frame as the scene arrives (r.top from h → 0).
    const arrive = clamp(1 - r.top / h);
    const g = r.top > 0 ? ease(arrive) * 0.25 : 0.25 + e * 0.75;
    win.style.setProperty('--ix', ((1 - g) * ix).toFixed(2) + 'vw');
    win.style.setProperty('--iy', ((1 - g) * iy).toFixed(2) + 'vh');
    win.style.setProperty('--wr', ((1 - g) * 48).toFixed(1) + 'px');
    // In after the window opens; out before the next scene's window rises over this one.
    note.style.setProperty('--note', Math.min(clamp((raw - 0.55) / 0.3), s === scenes.at(-1) ? 1 : clamp((1.25 - raw) / 0.2)).toFixed(3));
  }
}, 2);

// Phones: device tilt drives the parallax when available (iOS asks on first tap).
if (matchMedia('(pointer: coarse)').matches && 'DeviceOrientationEvent' in window) {
  const on = (e) => { if (e.gamma == null) return; pointer.px = innerWidth * (0.5 + 0.5 * clamp(e.gamma / 25, -1, 1)); pointer.py = innerHeight * (0.5 + 0.5 * clamp((e.beta - 45) / 25, -1, 1)); pointer.moved = performance.now(); };
  const ask = () => { DeviceOrientationEvent.requestPermission?.().then((s) => s === 'granted' && addEventListener('deviceorientation', on)).catch(() => {}); };
  if (typeof DeviceOrientationEvent.requestPermission === 'function') addEventListener('click', ask, { once: true });
  else addEventListener('deviceorientation', on);
}
