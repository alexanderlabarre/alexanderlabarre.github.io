// 10 · Solar Journey
// The sky is a fixed canvas behind the page. Scroll position is the time of day: the sun rises out
// from behind the Joule lockup, crosses the right-hand side of the window (where no text lives),
// leaving a faint long-exposure trail, and sets as the page reaches the footer. The sky colour,
// the text tone and the direction of every card's shadow follow the sun.
import { boot, ticker, prefs, scroll } from '../../shared/g2/boot.js';
import { clamp, lerp } from '../../shared/g2/core.js';
import { mountDemo, mountFooter } from '../../shared/g2/demo.js';

mountDemo(document.querySelector('[data-demo]'), { img: 'art2/home-golden.webp', depth: 'art2/home-golden-depth.webp' });
mountFooter(document.querySelector('main').parentNode);
await boot({ nav: { logo: 'after-hero' }, spy: { startAfter: '.hero' } });

const cv = document.querySelector('.sky'), g = cv.getContext('2d');
const html = document.documentElement;
const night = document.querySelector('.night');
const shades = [...document.querySelectorAll('.shade')];

// Sky colours through the day [t, top, bottom]
const LIGHT = [
  [0.00, '#DCE8EE', '#F6F0E6'], [0.18, '#CFE3EE', '#F6F8F7'], [0.42, '#C4DEEC', '#F8FAFA'],
  [0.60, '#E8D9C6', '#FAEDDB'], [0.74, '#7C7E9C', '#F2B58A'], [0.84, '#22304C', '#5D5A78'], [1.00, '#0A1323', '#152239'],
];
const DARK = [
  [0.00, '#0E1A27', '#1C2632'], [0.42, '#132637', '#1E3242'], [0.60, '#2A2834', '#4A3834'],
  [0.74, '#1D2440', '#5A3B36'], [1.00, '#060C17', '#0D1726'],
];
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
function sample(stops, t) {
  let i = 0; while (i < stops.length - 2 && t > stops[i + 1][0]) i++;
  const [t0, a0, b0] = stops[i], [t1, a1, b1] = stops[i + 1];
  const k = clamp((t - t0) / (t1 - t0)); const s = k * k * (3 - 2 * k);
  const mix = (x, y) => hex(x).map((v, j) => Math.round(lerp(v, hex(y)[j], s)));
  return [mix(a0, a1), mix(b0, b1)];
}
const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const lum = (c) => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;

// The sun's path in viewport fractions. Desktop: the right-hand column. Narrow screens: it moves
// across the frosted header band so it never sits behind body text.
function sunAt(t, W, H) {
  if (W < 900) {
    const x = lerp(0.88, 0.14, t), y = 0.075 - 0.03 * Math.sin(Math.PI * t) + (t > 0.9 ? (t - 0.9) * 0.6 : 0);
    return [x * W, y * H, 13];
  }
  const up = Math.sin(Math.PI * Math.min(1, t / 0.92));
  let y = 0.70 - 0.56 * up; if (t > 0.92) y = 0.70 + ((t - 0.92) / 0.08) * 0.42;
  const x = 0.80 + 0.07 * Math.sin(Math.PI * t * 0.9) - 0.1 * t;
  return [x * W, y * H, 34 + 22 * (1 - up)];
}
// Sun colour: white-gold high in the sky, orange and larger near the horizon.
function sunColor(t) {
  const low = clamp((t - 0.55) / 0.35);
  return [255, Math.round(lerp(246, 150, low)), Math.round(lerp(220, 80, low))];
}

let dpr = 1, W = 0, H = 0, lastKey = '';
function resize() { dpr = Math.min(1.5, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; lastKey = ''; }
resize(); addEventListener('resize', resize);
prefs.on(() => { lastKey = ''; });

function draw(now) {
  const t = clamp(scrollY / Math.max(1, scroll.max));
  const key = `${t.toFixed(4)}|${W}|${H}|${prefs.theme}|${Math.floor(now / 50)}`;
  if (key === lastKey) return; lastKey = key;
  const [top, bot] = sample(prefs.theme === 'dark' ? DARK : LIGHT, t);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, rgb(top)); sky.addColorStop(1, rgb(bot));
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  html.style.background = rgb(bot);
  const mid = top.map((v, i) => (v + bot[i]) / 2);
  html.classList.toggle('sky-dark', prefs.theme === 'dark' || lum(mid) < 0.42);

  const [sx, sy, sr] = sunAt(t, W, H), sc = sunColor(t);
  const visible = sy < H + sr * 2;
  // Long-exposure trail: the whole arc, faint; the travelled part, brighter.
  if (W >= 900 && !prefs.reduced) {
    g.lineCap = 'round';
    g.beginPath(); for (let k = 0; k <= 120; k++) { const [x, y] = sunAt(k / 120, W, H); k ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.strokeStyle = rgb(sc, html.classList.contains('sky-dark') ? 0.14 : 0.22); g.lineWidth = 1; g.setLineDash([2, 7]); g.stroke(); g.setLineDash([]);
    g.beginPath(); const n = Math.max(2, Math.round(t * 160)); for (let k = 0; k <= n; k++) { const [x, y] = sunAt((k / n) * t, W, H); k ? g.lineTo(x, y) : g.moveTo(x, y); }
    const tr = g.createLinearGradient(...sunAt(0, W, H).slice(0, 2), sx, sy); tr.addColorStop(0, rgb(sc, 0)); tr.addColorStop(1, rgb(sc, 0.75));
    g.strokeStyle = tr; g.lineWidth = 2; g.shadowColor = rgb(sc, 0.8); g.shadowBlur = 10; g.stroke(); g.shadowBlur = 0;
  }
  if (visible) {
    // atmosphere glow
    const glow = g.createRadialGradient(sx, sy, 0, sx, sy, sr * 9);
    glow.addColorStop(0, rgb(sc, 0.55)); glow.addColorStop(0.25, rgb(sc, 0.18)); glow.addColorStop(1, rgb(sc, 0));
    g.fillStyle = glow; g.fillRect(sx - sr * 9, sy - sr * 9, sr * 18, sr * 18);
    // slow, soft rays
    if (!prefs.reduced) {
      g.save(); g.translate(sx, sy); g.rotate(now / 60000);
      for (let k = 0; k < 14; k++) {
        g.rotate((Math.PI * 2) / 14);
        const len = sr * (3.2 + 0.6 * Math.sin(now / 1800 + k * 1.7));
        const ray = g.createLinearGradient(0, 0, len, 0); ray.addColorStop(0, rgb(sc, 0.16)); ray.addColorStop(1, rgb(sc, 0));
        g.fillStyle = ray; g.beginPath(); g.moveTo(0, -sr * 0.12); g.lineTo(len, 0); g.lineTo(0, sr * 0.12); g.fill();
      }
      g.restore();
    }
    // disc with a white-hot core
    const disc = g.createRadialGradient(sx, sy, 0, sx, sy, sr);
    disc.addColorStop(0, '#FFFFFF'); disc.addColorStop(0.55, rgb(sc)); disc.addColorStop(0.92, rgb(sc, 0.9)); disc.addColorStop(1, rgb(sc, 0));
    g.fillStyle = disc; g.beginPath(); g.arc(sx, sy, sr, 0, Math.PI * 2); g.fill();
  }

  // Shadows fall away from the sun: longer and softer as it gets lower, gone at night.
  const elev = clamp(1 - sy / H);
  const strength = visible ? clamp(1 - Math.max(0, t - 0.7) / 0.2) : 0;
  for (const el of shades) {
    const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > H) continue;
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = cx - sx, dy = cy - sy; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    const L = 16 + 46 * (1 - elev);
    el.style.setProperty('--sx', (dx * L).toFixed(1) + 'px');
    el.style.setProperty('--sy', (dy * L * 0.8 + 10).toFixed(1) + 'px');
    el.style.setProperty('--sb', (40 + L * 1.2).toFixed(0) + 'px');
    el.style.setProperty('--sc', `rgba(${Math.round(lerp(60, 90, t))},${Math.round(lerp(60, 45, t))},${Math.round(lerp(50, 30, t))},${(0.22 * strength).toFixed(3)})`);
  }
  night.style.setProperty('--stars', clamp((t - 0.82) / 0.12).toFixed(3));
}
ticker.add(draw, 1);
