// Joule Generation 2 · curved media layer
//
// Every <figure data-media> is drawn by ONE shared WebGL2 canvas as a 48×48 subdivided mesh laid
// exactly over the figure's box. When the page is still, the mesh is flat and pixel-aligned with the
// layout, so the figure looks like an ordinary rounded rectangle.
//
// Scroll curvature (concave cylindrical carousel): the viewer stands INSIDE a drum whose axis is
// horizontal. Its radius shrinks as scroll speed rises: R = H / (1.7·c), c = |v| / 1800. Each vertex
// is wrapped onto the drum's inner surface (θ = dy / R, y' = R·sinθ, z = −R·(1 − cosθ)) and
// projected with a real perspective divide, so rows above and below the middle come toward the
// viewer and widen. Each sheet also bows inward: its centre recedes, its top and bottom come forward.
// The curvature value is a spring, so when scrolling stops the sheets settle back to perfectly flat
// rounded rectangles.
//
// Also: elastic reveal (the leading edge stretches in, then settles with overshoot), internal image
// parallax (the picture drifts inside its frame, the frame stays put), cursor depth (pixels shift by
// a pre-rendered depth map, like moving your head at a window) and a camera-like focus pull on hover.
//
// Attributes: data-media (required) · data-depth="x-depth.webp" · data-depth-amount="0.02"
//             data-parallax="0.06" · data-no-reveal · data-flat (no curvature) · data-focus="off"
// Falls back to the plain <img> when WebGL2 is missing, reduced motion is on, or anything fails.
import { ticker, scroll, pointer, prefs, spring, clamp } from './core.js';
import { sound } from './sound.js';

const VERT = `#version 300 es
in vec2 aPos;
uniform vec4 uRect; uniform vec2 uView; uniform float uCurve; uniform float uReveal;
out vec2 vUv; out vec2 vLocal;
void main() {
  vec2 size = uRect.zw;
  vec2 local = aPos * size;
  // Elastic reveal: rises, the lower edge lags (stretch), scale settles from 0.9.
  float r = uReveal;
  float lag = 1.0 - r;
  vec2 c0 = size * vec2(0.5, 0.0);
  vec2 p = c0 + (local - c0) * vec2(mix(0.9, 1.0, r), mix(0.86, 1.0, r) + lag * 0.22 * aPos.y);
  p.y += lag * 140.0;
  vec2 px = uRect.xy + p;
  vec2 d = px - uView * 0.5;
  // Concave drum: the viewer is INSIDE a cylinder with a horizontal axis. Rows above and below
  // the middle of the screen come toward the viewer (z < 0, larger), the middle recedes.
  float c = abs(uCurve);
  float R = uView.y / max(c * 1.7, 1e-4);
  float th = d.y / R;
  float y = R * sin(th);
  float z = -R * (1.0 - cos(th));
  // Each sheet also bows: its centre curves away, its top and bottom edges toward the viewer.
  float ly = aPos.y * 2.0 - 1.0;
  float spanY = min(1.0, size.y / (0.55 * uView.y));
  z += c * 0.16 * uView.y * spanY * (0.4 - ly * ly);
  float D = max(uView.x, uView.y) * 1.15;
  float s = D / (D + z);
  vec2 q = vec2(d.x * s, y * s);
  vec2 o = q + uView * 0.5;
  gl_Position = vec4(o.x / uView.x * 2.0 - 1.0, 1.0 - o.y / uView.y * 2.0, 0.0, 1.0);
  vUv = aPos; vLocal = local;
}`;

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uTex; uniform sampler2D uDepth;
uniform float uHasDepth, uBlur, uRadius, uZoom, uImgAspect, uOpacity, uDepthAmt, uPar;
uniform vec4 uRect; uniform vec2 uMouse; uniform vec2 uShake;
in vec2 vUv; in vec2 vLocal;
out vec4 outColor;
float sdRound(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
void main() {
  vec2 size = uRect.zw;
  float ra = size.x / size.y;
  vec2 uv = vUv;
  if (ra > uImgAspect) uv.y = (uv.y - 0.5) * (uImgAspect / ra) + 0.5; else uv.x = (uv.x - 0.5) * (ra / uImgAspect) + 0.5;
  uv = (uv - 0.5) / uZoom + 0.5;
  uv.y += uPar;
  uv += uShake;
  if (uHasDepth > 0.5) {
    float dep = texture(uDepth, uv).r;
    uv -= uMouse * (dep - 0.45) * uDepthAmt;
  } else {
    uv -= uMouse * 0.006;
  }
  vec4 col;
  if (uBlur > 0.003) {
    float lod = uBlur * 3.2;
    col = textureLod(uTex, uv, lod) * 0.2;
    float rad = uBlur * 0.012;
    for (int i = 0; i < 8; i++) {
      float a = float(i) * 0.785398 + 0.39;
      col += textureLod(uTex, uv + vec2(cos(a), sin(a) * ra) * rad, lod) * 0.1;
    }
  } else col = texture(uTex, uv);
  float dist = sdRound(vLocal - size * 0.5, size * 0.5, uRadius);
  float mask = 1.0 - smoothstep(-0.75, 0.75, dist);
  outColor = col * mask * uOpacity;
}`;

const items = [];
let gl, prog, vao, canvas, U = {}, dpr = 1, running = false, indexCount = 0;
let lastY = -1, lastW = 0, lastH = 0, idle = 0, layoutDirty = true;
// Any change in page size (fonts, late images, pinned layouts) forces a redraw even without scrolling.
new ResizeObserver(() => { layoutDirty = true; }).observe(document.documentElement);

function compile(type, src) {
  const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}
function buildMesh(n = 48) {
  const pos = [], idx = [];
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) pos.push(i / n, j / n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'aPos'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  indexCount = idx.length;
}
function texture(img) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const an = gl.getExtension('EXT_texture_filter_anisotropic');
  if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  return t;
}
const loadImage = (src) => new Promise((res, rej) => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = rej; i.src = src; });

async function add(fig) {
  const img = fig.querySelector('img');
  if (!img) return;
  if (!img.complete || !img.naturalWidth) await new Promise((r) => { img.addEventListener('load', r, { once: true }); img.addEventListener('error', r, { once: true }); });
  if (!img.naturalWidth || !running) return;
  try {
    const [im, dm] = await Promise.all([loadImage(img.currentSrc || img.src), fig.dataset.depth ? loadImage(fig.dataset.depth).catch(() => null) : null]);
    if (!running) return;
    const instant = fig.hasAttribute('data-no-reveal');
    const it = {
      fig, tex: texture(im), depth: dm ? texture(dm) : null, aspect: im.naturalWidth / im.naturalHeight,
      flat: fig.hasAttribute('data-flat'), depthAmt: +(fig.dataset.depthAmount || 0.02), par: +(fig.dataset.parallax ?? 0.05),
      rev: { x: instant ? 1 : 0, v: 0 }, revealed: instant, c: { x: 0, v: 0 }, blur: { x: 0, v: 0 }, m: { x: 0, y: 0 },
      visible: true, lastFocus: 0, shakeT: -1e9, inside: false, radius: 0, liveRadius: fig.hasAttribute('data-live-radius'),
    };
    it.radius = parseFloat(getComputedStyle(fig).borderTopLeftRadius) || 0;
    items.push(it);
    fig.classList.add('is-gl');
    io.observe(fig);
    // Hover: a lens adjusting itself. The picture inside the frame gives a tiny shake, loses focus and
    // sharpens, with a soft focus sound and item pop. Every new entry triggers it (no cooldown);
    // staying inside never retriggers it. The frame itself does not move.
    if (fig.dataset.focus !== 'off') {
      fig.addEventListener('pointerenter', (e) => {
        if (e.pointerType !== 'mouse' || it.inside || !it.revealed) return;
        it.inside = true;
        const now = performance.now();
        it.lastFocus = now; it.shakeT = now; it.shakeA = Math.random() * 6.283;
        it.blur.x = 0.62; it.blur.v = 0; idle = 0;
        sound.focus();
      });
      fig.addEventListener('pointerleave', () => { it.inside = false; });
    }
    idle = 0;
  } catch (e) { /* plain image stays */ }
}

const io = new IntersectionObserver((entries) => {
  for (const e of entries) {
    const it = items.find((i) => i.fig === e.target); if (!it) continue;
    it.visible = e.isIntersecting;
    if (e.isIntersecting && !it.revealed && e.intersectionRatio >= 0.08) { it.revealed = true; idle = 0; }
  }
}, { rootMargin: '30% 0px 30% 0px', threshold: [0, 0.08, 0.2] });

function resize() {
  dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round(innerWidth * dpr); canvas.height = Math.round(innerHeight * dpr);
  gl.viewport(0, 0, canvas.width, canvas.height);
  for (const it of items) it.radius = parseFloat(getComputedStyle(it.fig).borderTopLeftRadius) || 0;
  idle = 0;
}

export const media = { curve: 0, items, get active() { return running; } };

function draw(now, dt) {
  if (!running) return;
  if (canvas.width !== Math.round(innerWidth * dpr) || canvas.height !== Math.round(innerHeight * dpr)) resize();
  // window.__g2Curve lets the test bench hold a curvature value for inspection.
  // Softened: a dead zone, so gentle scrolling stays flat, then a slower ramp and a lower ceiling.
  const sv = Math.abs(scroll.v);
  const target = window.__g2Curve ?? (prefs.reduced ? 0 : Math.sign(scroll.v) * clamp((sv - 350) / 2600, 0, 0.8));
  let moving = false;
  for (const it of items) {
    spring(it.rev, it.revealed ? 1 : 0, dt, 110, 12);
    spring(it.c, it.flat ? 0 : target, dt, 140, 15);
    spring(it.blur, 0, dt, 170, 26);
    if (now - it.shakeT < 420) moving = true;
    if (Math.abs(it.rev.v) > 1e-3 || Math.abs(it.rev.x - (it.revealed ? 1 : 0)) > 1e-3 || Math.abs(it.c.x) > 1e-4 || Math.abs(it.c.v) > 1e-3 || it.blur.x > 1e-3) moving = true;
  }
  media.curve = items.length ? items[0].c.x : 0;
  const pointerRecent = now - pointer.moved < 1600;
  if (!moving && !pointerRecent && !layoutDirty && scrollY === lastY && innerWidth === lastW && innerHeight === lastH) { if (++idle > 3) return; }
  else idle = 0;
  lastY = scrollY; lastW = innerWidth; lastH = innerHeight; layoutDirty = false;

  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.useProgram(prog); gl.bindVertexArray(vao);
  gl.uniform2f(U.uView, innerWidth, innerHeight);
  for (const it of items) {
    if (!it.visible) continue;
    const r = it.fig.getBoundingClientRect();
    if (r.bottom < -innerHeight * 0.4 || r.top > innerHeight * 1.4 || r.width === 0) continue;
    const near = pointer.px >= r.left - 80 && pointer.px <= r.right + 80 && pointer.py >= r.top - 80 && pointer.py <= r.bottom + 80;
    const tx = near ? clamp(((pointer.px - r.left) / r.width) * 2 - 1, -1, 1) : 0;
    const ty = near ? clamp(((pointer.py - r.top) / r.height) * 2 - 1, -1, 1) : 0;
    const k = 1 - Math.exp(-dt / 240);
    it.m.x += (tx - it.m.x) * k; it.m.y += (ty - it.m.y) * k;
    if (it.liveRadius) it.radius = parseFloat(getComputedStyle(it.fig).borderTopLeftRadius) || 0;
    const centre = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
    gl.uniform4f(U.uRect, r.left, r.top, r.width, r.height);
    gl.uniform1f(U.uCurve, it.c.x);
    gl.uniform1f(U.uReveal, it.rev.x);
    gl.uniform1f(U.uRadius, it.radius);
    gl.uniform1f(U.uZoom, 1 + Math.abs(it.par) * 1.4 + (1 - Math.min(1, it.rev.x)) * 0.16);
    gl.uniform1f(U.uPar, prefs.reduced ? 0 : -centre * it.par);
    gl.uniform1f(U.uImgAspect, it.aspect);
    gl.uniform1f(U.uOpacity, clamp(it.rev.x * 1.8));
    gl.uniform1f(U.uBlur, Math.max(0, it.blur.x));
    gl.uniform1f(U.uDepthAmt, it.depthAmt);
    gl.uniform2f(U.uMouse, it.m.x, it.m.y);
    // Damped shake of the image content: ~0.35% of the frame, gone within 0.4 s.
    const st = now - it.shakeT;
    if (st < 420 && !prefs.reduced) {
      const amp = 0.0035 * Math.exp(-st / 95), w = st / 1000 * 2 * Math.PI * 17;
      gl.uniform2f(U.uShake, amp * Math.sin(w + it.shakeA), amp * 0.7 * Math.sin(w * 1.31 + it.shakeA * 2));
    } else gl.uniform2f(U.uShake, 0, 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, it.tex); gl.uniform1i(U.uTex, 0);
    gl.uniform1f(U.uHasDepth, it.depth ? 1 : 0);
    if (it.depth) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, it.depth); gl.uniform1i(U.uDepth, 1); }
    gl.drawElements(gl.TRIANGLES, indexCount, gl.UNSIGNED_SHORT, 0);
  }
}

function teardown() {
  running = false;
  document.documentElement.classList.remove('has-gl');
  for (const it of items) it.fig.classList.remove('is-gl');
  canvas?.remove();
}

export function initMedia() {
  const figs = [...document.querySelectorAll('[data-media]')];
  if (!figs.length || prefs.reduced) return;
  canvas = document.createElement('canvas');
  canvas.className = 'g2-gl'; canvas.setAttribute('aria-hidden', 'true');
  gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true });
  if (!gl) return;
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  } catch (e) { console.warn('Curved media off:', e); return; }
  for (const n of ['uRect', 'uView', 'uCurve', 'uReveal', 'uTex', 'uDepth', 'uHasDepth', 'uBlur', 'uRadius', 'uZoom', 'uImgAspect', 'uOpacity', 'uMouse', 'uDepthAmt', 'uPar', 'uShake']) U[n] = gl.getUniformLocation(prog, n);
  buildMesh();
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  document.body.appendChild(canvas);
  document.documentElement.classList.add('has-gl');
  running = true;
  resize(); addEventListener('resize', resize);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); teardown(); });
  prefs.on((k) => { if (k === 'motion' && prefs.reduced) teardown(); });
  ticker.add(draw, 10);
  figs.forEach(add);
}
