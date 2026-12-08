// Prototype 2: a living particle field. One fixed WebGL canvas holds a few
// thousand points. They form the Joule jewel, then re-form into a sun, a
// battery, a house and a ring as you scroll. The cursor pushes them aside;
// holding the charge button spins them up. The loop sleeps when still.
import { reveal, reducedMotion, finePointer, createSound } from '../../shared/js/kit.js';

const sound = createSound();
const reduce = reducedMotion();

/* ---------- Text splitting ---------- */
document.querySelectorAll('[data-split]').forEach((el) => {
  const words = el.textContent.trim().split(/\s+/);
  el.setAttribute('aria-label', el.textContent.trim());
  el.innerHTML = words.map((w, i) => `<span class="w" aria-hidden="true"><span style="--i:${i}">${w}</span></span>`).join(' ');
  el.setAttribute('data-reveal-split', '');
});
reveal('[data-reveal]');
reveal('[data-split]', { threshold: 0.4 });

/* ---------- Loader ---------- */
const loader = document.querySelector('[data-loader]');
const jewelImg = new Image();
jewelImg.src = '../../shared/brand/joule-jewel.png';
const ready = Promise.all([
  jewelImg.decode().catch(() => {}),
  document.fonts?.ready || Promise.resolve(),
]);
if (reduce) { loader.remove(); document.body.classList.add('ready'); }
else {
  const n = loader.querySelector('[data-loader-n]');
  const t0 = performance.now();
  let done = false;
  ready.then(() => { done = true; });
  const tick = (now) => {
    const p = Math.min(done ? 1 : 0.9, (now - t0) / 700);
    n.textContent = String(Math.round(p * 100)).padStart(2, '0');
    if (p < 1) requestAnimationFrame(tick);
    else { loader.classList.add('done'); document.body.classList.add('ready'); setTimeout(() => loader.remove(), 1100); }
  };
  requestAnimationFrame(tick);
}

/* ---------- Cursor ---------- */
const cursor = document.querySelector('[data-cursor]');
const dot = cursor.querySelector('.c-dot');
const ring = cursor.querySelector('.c-ring');
const label = cursor.querySelector('[data-cursor-label]');
const mouse = { x: innerWidth / 2, y: innerHeight / 2, rx: innerWidth / 2, ry: innerHeight / 2, active: false, t: 0 };
if (finePointer()) {
  let craf = 0;
  const follow = () => {
    mouse.rx += (mouse.x - mouse.rx) * 0.2;
    mouse.ry += (mouse.y - mouse.ry) * 0.2;
    ring.style.transform = `translate(${mouse.rx}px, ${mouse.ry}px)`;
    craf = Math.abs(mouse.x - mouse.rx) + Math.abs(mouse.y - mouse.ry) > 0.3 ? requestAnimationFrame(follow) : 0;
  };
  addEventListener('pointermove', (e) => {
    mouse.x = e.clientX; mouse.y = e.clientY;
    dot.style.transform = `translate(${mouse.x}px, ${mouse.y}px)`;
    if (!craf) craf = requestAnimationFrame(follow);
  }, { passive: true });
  document.addEventListener('pointerover', (e) => {
    const h = e.target.closest('[data-hover], a, button');
    cursor.classList.toggle('is-hover', !!h);
    label.textContent = h?.dataset.hover || (h ? 'Open' : '');
    if (h && sound.on) sound.tone(1800, 0.05, 0.015, 'triangle');
  });
}

/* ---------- Menu + sound ---------- */
const menuBtn = document.querySelector('[data-menu-btn]');
const menu = document.querySelector('[data-menu]');
const setMenu = (on) => {
  menuBtn.setAttribute('aria-expanded', String(on));
  menuBtn.textContent = on ? 'Close' : 'Menu';
  menu.classList.toggle('is-open', on);
  menu.inert = !on;
  if (on) setTimeout(() => menu.querySelector('a').focus({ preventScroll: true }), 300);
  if (sound.on) sound.tone(on ? 440 : 330, 0.4, 0.03);
};
menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') { setMenu(false); menuBtn.focus(); } });

const soundBtn = document.querySelector('[data-sound]');
soundBtn.addEventListener('click', () => {
  sound.set(!sound.on);
  soundBtn.setAttribute('aria-pressed', String(sound.on));
  soundBtn.querySelector('[data-sound-label]').textContent = sound.on ? 'Sound on' : 'Sound off';
});

/* ---------- Tilt cards & letters ---------- */
if (finePointer() && !reduce) {
  document.querySelectorAll('[data-tilt]').forEach((c) => {
    c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.style.setProperty('--ry', `${(x - 0.5) * 10}deg`);
      c.style.setProperty('--rx', `${(0.5 - y) * 10}deg`);
      c.style.setProperty('--mx', `${x * 100}%`);
      c.style.setProperty('--my', `${y * 100}%`);
    });
    c.addEventListener('pointerleave', () => { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
  });
  const mail = document.querySelector('[data-letters]');
  const text = mail.textContent;
  mail.setAttribute('aria-label', text);
  mail.innerHTML = [...text].map((ch) => `<span class="l" aria-hidden="true">${ch}</span>`).join('');
  const letters = [...mail.children];
  mail.addEventListener('pointermove', (e) => {
    for (const l of letters) {
      const r = l.getBoundingClientRect();
      const d = Math.abs(e.clientX - (r.left + r.width / 2));
      const k = Math.max(0, 1 - d / 140);
      l.style.transform = `translateY(${(-k * k * 0.18).toFixed(3)}em)`;
    }
  });
  mail.addEventListener('pointerleave', () => letters.forEach((l) => { l.style.transform = ''; }));
}

/* ---------- Tone + shape follow the section in the middle of the screen ---------- */
let shapeIndex = 0;
const sections = [...document.querySelectorAll('[data-shape]')];
const io = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    document.documentElement.dataset.tone = e.target.dataset.tone || 'light';
    const s = +e.target.dataset.shape;
    if (s !== shapeIndex) { shapeIndex = s; field?.setShape(s); if (sound.on) sound.tone(330 + s * 110, 0.6, 0.02); }
  }
}, { rootMargin: '-48% 0px -48% 0px' });
sections.forEach((s) => io.observe(s));

/* ---------- Hold to charge ---------- */
const hold = document.querySelector('[data-hold]');
const holdJ = hold.querySelector('[data-hold-j]');
const holdRing = hold.querySelector('[data-hold-ring]');
const holdMsg = document.querySelector('[data-hold-msg]');
let charging = false, energy = 0, joules = 0, holdRaf = 0, lastHold = 0, toneT = 0;
function holdFrame(now) {
  const dt = Math.min(50, now - lastHold) / 1000; lastHold = now;
  if (charging) { energy = Math.min(1, energy + dt / 3); joules += dt * (0.5 + energy * 2.5); }
  else energy = Math.max(0, energy - dt * 1.5);
  holdJ.textContent = joules.toFixed(1);
  holdRing.style.strokeDasharray = `${(energy * 100).toFixed(1)} 100`;
  field?.setEnergy(energy);
  if (charging && sound.on && now - toneT > 140) { toneT = now; sound.tone(220 + energy * 660, 0.18, 0.02, 'sawtooth'); }
  holdRaf = charging || energy > 0 ? requestAnimationFrame(holdFrame) : 0;
}
const startHold = (e) => {
  e.preventDefault();
  charging = true; hold.classList.add('is-down'); holdMsg.textContent = 'Charging…';
  if (!holdRaf) { lastHold = performance.now(); holdRaf = requestAnimationFrame(holdFrame); }
};
const endHold = () => {
  if (!charging) return;
  charging = false; hold.classList.remove('is-down');
  field?.burst(energy);
  const apples = Math.max(1, Math.round(joules));
  holdMsg.textContent = `Released ${joules.toFixed(1)} J. That's roughly enough to lift ${apples} apple${apples === 1 ? '' : 's'} one metre.`;
  if (sound.on) { sound.tone(523, 0.6, 0.04); setTimeout(() => sound.tone(784, 0.7, 0.03), 80); }
  joules = 0;
};
hold.addEventListener('pointerdown', startHold);
addEventListener('pointerup', endHold);
addEventListener('pointercancel', endHold);
hold.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) startHold(e); });
hold.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') endHold(); });

/* ---------- Particle field ---------- */
const field = reduce ? null : createField(document.querySelector('[data-field]'));

function createField(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const small = innerWidth < 820;
  let N = small ? 3200 : 6500;
  const STRIDE = 6; // x, y, r, g, b, size
  const data = new Float32Array(N * STRIDE);
  const vel = new Float32Array(N * 2);
  const seed = new Float32Array(N);
  const stiff = new Float32Array(N);
  for (let i = 0; i < N; i++) { seed[i] = Math.random() * 6.283; stiff[i] = 0.012 + Math.random() * 0.03; }

  const vs = `attribute vec2 p; attribute vec3 c; attribute float s; uniform vec2 res; uniform float dpr; varying vec3 vc;
    void main(){ vec2 q = p / res * 2.0 - 1.0; gl_Position = vec4(q.x, -q.y, 0.0, 1.0); gl_PointSize = s * dpr; vc = c; }`;
  const fs = `precision mediump float; varying vec3 vc; uniform float alpha;
    void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.32, d) * alpha; gl_FragColor = vec4(vc * a, a); }`;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog); gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
  const attr = (name, size, off) => { const l = gl.getAttribLocation(prog, name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, STRIDE * 4, off * 4); };
  attr('p', 2, 0); attr('c', 3, 2); attr('s', 1, 5);
  const uRes = gl.getUniformLocation(prog, 'res'), uDpr = gl.getUniformLocation(prog, 'dpr'), uAlpha = gl.getUniformLocation(prog, 'alpha');
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let W = 0, H = 0, dpr = 1;
  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uRes, W, H); gl.uniform1f(uDpr, dpr);
    kick();
  }

  /* Shapes: drawn once on a 2D canvas and sampled into N points each */
  const SZ = 320;
  const off = document.createElement('canvas'); off.width = off.height = SZ;
  const cx = off.getContext('2d', { willReadFrequently: true });
  const aquaA = [0.62, 0.85, 0.86], aquaB = [0.19, 0.49, 0.51];
  function sample(draw, useImageColor = false) {
    cx.clearRect(0, 0, SZ, SZ);
    cx.save(); draw(cx); cx.restore();
    const img = cx.getImageData(0, 0, SZ, SZ).data;
    const pts = [];
    for (let y = 0; y < SZ; y += 2) for (let x = 0; x < SZ; x += 2) {
      const k = (y * SZ + x) * 4;
      if (img[k + 3] > 110) pts.push(k);
    }
    if (!pts.length) pts.push(((SZ / 2) * SZ + SZ / 2) * 4); // image not decoded yet
    const out = new Float32Array(N * 5);
    for (let i = 0; i < N; i++) {
      const k = pts[(Math.random() * pts.length) | 0];
      const px = (k / 4) % SZ, py = Math.floor(k / 4 / SZ);
      out[i * 5] = (px + Math.random() * 2) / SZ - 0.5;
      out[i * 5 + 1] = (py + Math.random() * 2) / SZ - 0.5;
      let col;
      if (useImageColor) col = [img[k] / 255, img[k + 1] / 255, img[k + 2] / 255];
      else { const t = py / SZ; col = aquaA.map((a, j) => a + (aquaB[j] - a) * t); }
      out[i * 5 + 2] = col[0]; out[i * 5 + 3] = col[1]; out[i * 5 + 4] = col[2];
    }
    return out;
  }
  const S = (c) => { c.fillStyle = '#000'; c.strokeStyle = '#000'; c.lineCap = 'round'; c.lineJoin = 'round'; };
  const shapes = [
    sample((c) => { const w = SZ * 0.96, h = w * jewelImg.height / jewelImg.width || w * 0.84; c.drawImage(jewelImg, (SZ - w) / 2, (SZ - h) / 2, w, h); }, true),
    sample((c) => { S(c); c.beginPath(); c.arc(160, 160, 62, 0, 7); c.fill(); c.lineWidth = 12; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; c.beginPath(); c.moveTo(160 + Math.cos(a) * 88, 160 + Math.sin(a) * 88); c.lineTo(160 + Math.cos(a) * 128, 160 + Math.sin(a) * 128); c.stroke(); } }),
    sample((c) => { S(c); c.lineWidth = 14; c.beginPath(); c.roundRect(100, 50, 120, 236, 22); c.stroke(); c.fillRect(138, 26, 44, 20); for (let i = 0; i < 3; i++) c.fillRect(120, 222 - i * 58, 80, 42); }),
    sample((c) => { S(c); c.lineWidth = 13; c.beginPath(); c.moveTo(48, 150); c.lineTo(160, 58); c.lineTo(272, 150); c.moveTo(74, 132); c.lineTo(74, 282); c.lineTo(246, 282); c.lineTo(246, 132); c.stroke(); c.strokeRect(140, 206, 40, 76); c.fillRect(92, 160, 44, 36); c.fillRect(184, 160, 44, 36); c.beginPath(); c.moveTo(178, 92); c.lineTo(236, 140); c.lineTo(252, 126); c.lineTo(194, 78); c.closePath(); c.fill(); }),
    sample((c) => { S(c); c.lineWidth = 10; c.beginPath(); c.arc(160, 160, 120, 0, 7); c.stroke(); c.lineWidth = 4; c.beginPath(); c.arc(160, 160, 80, 0, 7); c.stroke(); }),
  ];
  let target = shapes[0];

  function layout(k) {
    if (W < 820) return { cx: W / 2, cy: H * (k === 0 ? 0.34 : 0.32), s: Math.min(W * 0.92, H * 0.5) };
    if (k === 0) return { cx: W * 0.68, cy: H * 0.4, s: Math.min(W * 0.52, H * 0.86) };
    return { cx: W * 0.7, cy: H * 0.5, s: Math.min(W * 0.42, H * 0.8) };
  }

  // Start scattered so the first frame flows into the jewel
  for (let i = 0; i < N; i++) {
    data[i * STRIDE] = Math.random() * innerWidth;
    data[i * STRIDE + 1] = innerHeight + Math.random() * 200;
    data[i * STRIDE + 2] = data[i * STRIDE + 3] = data[i * STRIDE + 4] = 0.5;
    data[i * STRIDE + 5] = (small ? 1.8 : 1.6) + Math.random() * 1.6;
  }

  let turb = 0.6, energy = 0, raf = 0, last = 0, lastScroll = scrollY, frames = 0, slow = 0, drawN = N, idle = 0;
  addEventListener('pointermove', () => { mouse.active = true; mouse.t = performance.now(); kick(); }, { passive: true });
  document.addEventListener('pointerleave', () => { mouse.active = false; });
  addEventListener('scroll', kick, { passive: true });

  function frame(now) {
    raf = 0;
    const dt = Math.min(40, now - last || 16.7); last = now;
    const f = dt / 16.7;
    // Adaptive quality: if frames run long early on, draw fewer points
    if (frames < 120) { frames++; if (dt > 24) slow++; if (frames === 120 && slow > 40) drawN = Math.floor(N * 0.55); }
    const L = layout(shapeIndex);
    const sv = (scrollY - lastScroll); lastScroll = scrollY;
    const mx = mouse.x, my = mouse.y, R = W < 820 ? 70 : 120, R2 = R * R;
    const mouseOn = mouse.active && now - mouse.t < 1500;
    const t = now * 0.001;
    let motion = 0;
    for (let i = 0; i < drawN; i++) {
      const o = i * STRIDE, o5 = i * 5;
      const x = data[o], y = data[o + 1];
      const tx = L.cx + target[o5] * L.s, ty = L.cy + target[o5 + 1] * L.s;
      let ax = (tx - x) * stiff[i], ay = (ty - y) * stiff[i];
      if (turb > 0.01) { ax += turb * Math.sin(y * 0.011 + t * 1.3 + seed[i]); ay += turb * Math.cos(x * 0.011 + t * 1.1 + seed[i]); }
      if (energy > 0.01) {
        const dx = x - L.cx, dy = y - L.cy;
        ax += -dy * 0.004 * energy + Math.sin(t * 9 + seed[i]) * energy * 0.8;
        ay += dx * 0.004 * energy + Math.cos(t * 9 + seed[i]) * energy * 0.8;
      }
      if (mouseOn) {
        const dx = x - mx, dy = y - my, d2 = dx * dx + dy * dy;
        if (d2 < R2 && d2 > 0.01) { const d = Math.sqrt(d2), k = (1 - d / R) * 2.6; ax += dx / d * k; ay += dy / d * k; }
      }
      ay -= sv * 0.012;
      let vx = (vel[i * 2] + ax * f) * Math.pow(0.86, f), vy = (vel[i * 2 + 1] + ay * f) * Math.pow(0.86, f);
      vel[i * 2] = vx; vel[i * 2 + 1] = vy;
      data[o] = x + vx * f; data[o + 1] = y + vy * f;
      motion += Math.abs(vx) + Math.abs(vy);
      // colour eases toward the shape's colour
      data[o + 2] += (target[o5 + 2] - data[o + 2]) * 0.05;
      data[o + 3] += (target[o5 + 3] - data[o + 3]) * 0.05;
      data[o + 4] += (target[o5 + 4] - data[o + 4]) * 0.05;
    }
    turb *= Math.pow(0.985, f);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(uAlpha, document.documentElement.dataset.tone === 'dark' ? 0.95 : 0.85);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data.subarray(0, drawN * STRIDE));
    gl.drawArrays(gl.POINTS, 0, drawN);
    // Sleep when everything has settled
    idle = motion / drawN < 0.02 && !mouseOn && energy < 0.01 ? idle + 1 : 0;
    if (idle < 20 && !document.hidden) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  document.addEventListener('visibilitychange', kick);
  addEventListener('resize', resize);
  ready.then(() => { shapes[0] = sample((c) => { const w = SZ * 0.96, h = w * jewelImg.height / jewelImg.width; c.drawImage(jewelImg, (SZ - w) / 2, (SZ - h) / 2, w, h); }, true); if (shapeIndex === 0) target = shapes[0]; resize(); });
  resize();

  return {
    setShape(k) { target = shapes[k] || shapes[0]; turb = Math.max(turb, 0.9); kick(); },
    setEnergy(e) { energy = e; if (e > 0) kick(); },
    burst(e) {
      const L = layout(shapeIndex);
      for (let i = 0; i < drawN; i++) {
        const dx = data[i * STRIDE] - L.cx, dy = data[i * STRIDE + 1] - L.cy, d = Math.hypot(dx, dy) || 1;
        vel[i * 2] += dx / d * e * 22 * (0.5 + Math.random()); vel[i * 2 + 1] += dy / d * e * 22 * (0.5 + Math.random());
      }
      turb = Math.max(turb, e * 1.4); kick();
    },
  };
}
