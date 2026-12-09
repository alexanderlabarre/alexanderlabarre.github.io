// 13 · Warm Minimalism
// Arched windows with slow internal parallax, and a pinned horizontal walk through the rooms.
import { boot, ticker, prefs } from '../../shared/g2/boot.js';
import { clamp } from '../../shared/g2/core.js';
import { mountDemo, mountFooter } from '../../shared/g2/demo.js';

mountDemo(document.querySelector('[data-demo]'), { img: 'art2/home-day.webp', depth: 'art2/home-day-depth.webp' });
mountFooter(document.body);
await boot({ nav: { logo: 'after-hero' }, spy: { startAfter: '.hero' } });

// Parallax inside each arch: the photo drifts slower than the frame.
const arches = [...document.querySelectorAll('.arch')];
// Horizontal rooms: section height = horizontal distance + one screen.
const rooms = document.querySelector('.rooms'), track = rooms.querySelector('.rooms-track');
function size() { rooms.style.setProperty('--rooms-h', (track.scrollWidth - innerWidth + innerHeight) + 'px'); }
size(); addEventListener('resize', size); addEventListener('load', size);

ticker.add(() => {
  for (const a of arches) {
    const r = a.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) continue;
    const p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
    a.style.setProperty('--ay', prefs.reduced ? '0px' : (-6 - p * 8).toFixed(2) + '%');
  }
  const r = rooms.getBoundingClientRect();
  if (r.bottom > 0 && r.top < innerHeight) {
    const p = clamp(-r.top / Math.max(1, r.height - innerHeight));
    track.style.transform = `translate3d(${(-p * (track.scrollWidth - innerWidth)).toFixed(1)}px,0,0)`;
  }
}, 2);
