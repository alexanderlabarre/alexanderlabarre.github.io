// 12 · One Joule
// A single packet of energy rests in the right-hand margin. When a section's object
// ([data-power]) passes the middle of the window, the packet leaves the margin, arcs over to
// it and "powers" it (the object lights up), then returns as the section scrolls on.
// It only ever targets objects, never text; its resting lane is the empty right gutter.
import { boot, ticker, prefs, sound } from '../../shared/g2/boot.js';
import { clamp, lerp, spring } from '../../shared/g2/core.js';
import { mountDemo, mountFooter } from '../../shared/g2/demo.js';

mountDemo(document.querySelector('[data-demo]'), { img: 'art2/home-dusk.webp', depth: 'art2/home-dusk-depth.webp', alt: 'Concept render of a home at dusk with panels on its roof' });
mountFooter(document.body);
await boot({ nav: { logo: 'after-hero' }, spy: { startAfter: '.hero' } });

const cv = document.querySelector('.trail'), g = cv.getContext('2d');
const targets = [...document.querySelectorAll('[data-power]')];
let dpr = 1, W = 0, H = 0;
function resize() { dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; }
resize(); addEventListener('resize', resize);

const lane = () => (W < 900 ? W - 14 : W - Math.max(26, Math.min(64, W * 0.035)));
const P = { x: { v: 0, x: lane() }, y: { v: 0, x: H * 0.5 } };
const trail = [];
let active = null, last = 0;

ticker.add((now, dt) => {
  // Find the object closest to the centre band of the window.
  let best = null, bw = 0;
  for (const el of targets) {
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > H) continue;
    const cy = r.top + r.height / 2, w = clamp(1 - Math.abs(cy - H * 0.5) / (H * 0.24));
    if (w > bw) { bw = w; best = { el, r }; }
  }
  // Target point: the object's centre when engaged, the margin lane otherwise.
  let tx = lane(), ty = H * 0.5 + Math.sin(now / 1400) * 10;
  const engage = best && bw > 0.35 ? clamp((bw - 0.35) / 0.4) : 0;
  if (best) {
    const r = best.r, el = best.el;
    const fx = el.dataset.power === 'lamp' ? r.left + r.width * 0.5 : r.left + r.width / 2;
    const fy = el.dataset.power === 'lamp' ? r.top + r.height * 0.43 : r.top + r.height / 2;
    tx = lerp(tx, fx, engage); ty = lerp(ty, fy, engage);
  }
  if (prefs.reduced) { P.x.x = tx; P.y.x = ty; } else { spring(P.x, tx, dt, 60, 13); spring(P.y, ty, dt, 60, 13); }
  // Power state
  const on = best && engage > 0.92 ? best.el : null;
  if (on !== active) {
    if (on) { on.classList.add('is-powered'); if (now - last > 600) sound.tick(); last = now; }
    active = on;
  }
  // Draw: soft comet trail + packet with a white core.
  trail.unshift([P.x.x, P.y.x]); if (trail.length > 22) trail.pop();
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  if (!prefs.reduced) for (let i = trail.length - 1; i > 0; i--) {
    const a = 1 - i / trail.length;
    g.strokeStyle = `rgba(255,197,106,${(a * 0.5).toFixed(3)})`; g.lineWidth = 6 * a + 0.5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(trail[i][0], trail[i][1]); g.lineTo(trail[i - 1][0], trail[i - 1][1]); g.stroke();
  }
  const x = P.x.x, y = P.y.x, pulse = 1 + Math.sin(now / 420) * 0.12;
  const halo = g.createRadialGradient(x, y, 0, x, y, 28 * pulse);
  halo.addColorStop(0, 'rgba(255,214,140,.75)'); halo.addColorStop(0.35, 'rgba(255,190,100,.22)'); halo.addColorStop(1, 'rgba(255,190,100,0)');
  g.fillStyle = halo; g.beginPath(); g.arc(x, y, 28 * pulse, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#FFFDF6'; g.beginPath(); g.arc(x, y, 3.6, 0, Math.PI * 2); g.fill();
}, 2);
