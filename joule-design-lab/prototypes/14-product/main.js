// 14 · Product First
// The kit stays pinned while the design is explained: the image slowly pushes in and four
// callouts draw in one at a time. They describe concept design intent only (no specifications).
import { boot, ticker, prefs } from '../../shared/g2/boot.js';
import { clamp } from '../../shared/g2/core.js';
import { mountDemo, mountFooter } from '../../shared/g2/demo.js';

mountDemo(document.querySelector('[data-demo]'), { img: 'art2/balcony.webp', depth: 'art2/balcony-depth.webp', alt: 'Concept render of a plug-in panel on a balcony' });
mountFooter(document.body);
await boot({ nav: { logo: 'after-hero' }, spy: { startAfter: '.stage' } });

const sec = document.querySelector('.anatomy'), img = sec.querySelector('.anatomy-media > img');
const calls = [...sec.querySelectorAll('.calls li')];
ticker.add(() => {
  const r = sec.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
  const p = clamp(-r.top / Math.max(1, r.height - innerHeight));
  if (!prefs.reduced) img.style.setProperty('--zoom', (1 + p * 0.06).toFixed(4));
  calls.forEach((c, i) => c.classList.toggle('is-on', p > 0.15 + i * 0.3));
}, 2);
