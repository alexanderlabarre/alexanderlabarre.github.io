// 11 · Energy in Motion
// One continuous translucent aqua ribbon. It leaves the jewel, then flows down the page through
// route points ([data-rib]) placed only in gutters and between sections, behind all content.
// The band twists along its length (front and back faces shade differently), drifts slowly,
// responds to scroll velocity, and carries a bright pulse that travels along it.
import { boot, ticker, prefs, scroll, pointer } from '../../shared/g2/boot.js';
import { clamp, lerp } from '../../shared/g2/core.js';
import { mountDemo, mountFooter } from '../../shared/g2/demo.js';

mountDemo(document.querySelector('[data-demo]'), { img: 'art2/kit-hero.webp', depth: 'art2/kit-hero-depth.webp', alt: 'Concept render of an all-black plug-in panel with a small inverter' });
mountFooter(document.body);
await boot({ nav: { logo: 'after-hero' }, spy: { startAfter: '.hero' } });

const cv = document.querySelector('.ribbon'), g = cv.getContext('2d');
let dpr = 1, W = 0, H = 0, pts = [];

// Route points in document coordinates, ordered by data-rib.
function route() {
  const els = [...document.querySelectorAll('[data-rib]')].sort((a, b) => a.dataset.rib - b.dataset.rib);
  pts = els.map((el) => { const r = el.getBoundingClientRect(); return [r.left, r.top + scrollY]; });
}
function resize() { dpr = Math.min(1.75, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; route(); }
resize(); addEventListener('resize', resize);
new ResizeObserver(route).observe(document.body);

// Catmull-Rom through the route, sampled evenly.
function spline(n) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const seg = Math.max(8, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / n));
    for (let k = 0; k < seg; k++) {
      const t = k / seg, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

let bend = 0, lastKey = '';
function draw(now, dt) {
  if (pts.length < 2) return;
  bend = lerp(bend, clamp(scroll.v / 2500, -1, 1), 1 - Math.exp(-dt / 180));
  const moving = !prefs.reduced;
  const key = `${scrollY}|${W}|${prefs.theme}|${moving ? Math.floor(now / 16) : 0}`;
  if (key === lastKey) return; lastKey = key;
  const dark = prefs.theme === 'dark';
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  const P = spline(10), N = P.length, wBase = Math.min(64, W * 0.05);
  const time = moving ? now / 1000 : 0;
  // Offset each sample sideways a little: a slow drift plus a lag that follows scroll velocity.
  const Q = new Array(N), nx = new Array(N), ny = new Array(N);
  for (let i = 0; i < N; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(N - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    nx[i] = -ty; ny[i] = tx;
    const drift = moving ? Math.sin(i * 0.035 + time * 0.6) * 10 : 0;
    const y = P[i][1] - scrollY;
    const lag = bend * 26 * Math.sin(clamp(y / H) * Math.PI);
    let px = P[i][0] + nx[i] * drift, py = y + ny[i] * drift - lag;
    // A gentle pull toward the cursor when it is close (passive interaction).
    { const dx = pointer.px - px, dy = pointer.py - py, d = Math.hypot(dx, dy); if (d > 1 && d < 180) { const k = (1 - d / 180) ** 2 * 18; px += (dx / d) * k; py += (dy / d) * k; } }
    Q[i] = [px, py];
  }
  // Draw the band as quads, skipping what is offscreen. Twist sets the visible width and face.
  const pulse = ((time * 0.11) % 1) * N;
  for (let i = 0; i < N - 1; i++) {
    const y0 = Q[i][1], y1 = Q[i + 1][1];
    if ((y0 < -120 && y1 < -120) || (y0 > H + 120 && y1 > H + 120)) continue;
    const tw0 = Math.cos(i * 0.022 + time * 0.5), tw1 = Math.cos((i + 1) * 0.022 + time * 0.5);
    const taper = Math.min(1, i / 40, (N - 1 - i) / 30);
    const w0 = wBase * (0.12 + 0.88 * Math.abs(tw0)) * taper, w1 = wBase * (0.12 + 0.88 * Math.abs(tw1)) * taper;
    const front = tw0 > 0;
    const glow = Math.exp(-(((i - pulse) / 26) ** 2));
    const shade = 0.55 + 0.45 * Math.abs(tw0);
    const [r, gr, bl] = front ? [98, 174, 179] : [48, 124, 130];
    const alpha = (dark ? 0.55 : 0.42) * shade + glow * 0.4;
    g.fillStyle = `rgba(${Math.round(lerp(r, 236, glow * 0.7))},${Math.round(lerp(gr, 248, glow * 0.7))},${Math.round(lerp(bl, 248, glow * 0.7))},${alpha.toFixed(3)})`;
    g.beginPath();
    g.moveTo(Q[i][0] + nx[i] * w0 / 2, y0 + ny[i] * w0 / 2);
    g.lineTo(Q[i + 1][0] + nx[i + 1] * w1 / 2, y1 + ny[i + 1] * w1 / 2);
    g.lineTo(Q[i + 1][0] - nx[i + 1] * w1 / 2, y1 - ny[i + 1] * w1 / 2);
    g.lineTo(Q[i][0] - nx[i] * w0 / 2, y0 - ny[i] * w0 / 2);
    g.closePath(); g.fill();
  }
  // A thin bright edge line rides one side of the band, giving it a glassy rim.
  g.beginPath(); let started = false;
  for (let i = 0; i < N; i++) {
    const y = Q[i][1]; if (y < -120 || y > H + 120) { started = false; continue; }
    const tw = Math.cos(i * 0.022 + time * 0.5), w = wBase * (0.12 + 0.88 * Math.abs(tw)) * Math.min(1, i / 40, (N - 1 - i) / 30);
    const x = Q[i][0] + nx[i] * w / 2, yy = y + ny[i] * w / 2;
    started ? g.lineTo(x, yy) : g.moveTo(x, yy); started = true;
  }
  g.strokeStyle = dark ? 'rgba(200,240,240,.5)' : 'rgba(255,255,255,.85)'; g.lineWidth = 1.2; g.stroke();
}
ticker.add(draw, 1);
