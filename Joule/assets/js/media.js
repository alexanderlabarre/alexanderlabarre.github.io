// WebGL media layer. Each <figure data-media> is drawn by one shared, fixed WebGL2 canvas as a
// subdivided mesh that sits exactly over the figure's box. That lets images:
//   · bend with scroll velocity: real curvature (rows lead or lag, edges recede in perspective),
//     driven by a spring so they settle back with a little give;
//   · shift in depth with the cursor, using a pre-rendered depth map (near pixels move more);
//   · pull focus on hover: a brief blur that snaps sharp;
//   · reveal elastically: scale and slide in with an overshooting spring.
// Bending only applies to figures marked data-bend. If WebGL2 is unavailable, reduced motion is on,
// or anything fails, the ordinary <img> elements simply stay visible.
import { ticker, scroll, pointer } from './core.js';
import { prefs } from './prefs.js';
import { sound } from './sound.js';

const VERT = `#version 300 es
in vec2 aPos;
uniform vec4 uRect; uniform vec2 uView; uniform float uBend; uniform float uReveal;
out vec2 vUv; out vec2 vLocal;
void main() {
  vec2 local = aPos * uRect.zw;
  float r = uReveal;
  vec2 c = uRect.zw * vec2(0.5, 0.7);
  vec2 p = c + (local - c) * mix(0.9, 1.0, r);
  p.y += (1.0 - r) * 90.0;
  vec2 px = uRect.xy + p;
  vec2 ndc = vec2(px.x / uView.x * 2.0 - 1.0, 1.0 - px.y / uView.y * 2.0);
  float b = uBend;
  // Rows bow: the middle of each row leads or trails the edges, like a sheet on a turning drum.
  // Measured across the image itself, so every image bows symmetrically about its own centre.
  float lx = aPos.x * 2.0 - 1.0;
  float span = min(1.0, uRect.z / (0.55 * uView.x));
  ndc.y += b * 0.10 * span * (1.0 - lx * lx);
  // Perspective: the edges and the rows far from the viewport centre recede, so the sheet reads as
  // curved, not skewed.
  float z = abs(b) * (0.38 * ndc.y * ndc.y + 0.16 * span * lx * lx);
  gl_Position = vec4(ndc, 0.0, 1.0 + z);
  vUv = aPos; vLocal = local;
}`;

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uTex; uniform sampler2D uDepth;
uniform float uHasDepth, uBlur, uRadius, uZoom, uImgAspect, uOpacity, uDepthAmt;
uniform vec4 uRect; uniform vec2 uMouse;
in vec2 vUv; in vec2 vLocal;
out vec4 outColor;
float sdRound(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
void main() {
  vec2 size = uRect.zw;
  float ra = size.x / size.y;
  vec2 uv = vUv;
  if (ra > uImgAspect) uv.y = (uv.y - 0.5) * (uImgAspect / ra) + 0.5; else uv.x = (uv.x - 0.5) * (ra / uImgAspect) + 0.5;
  uv = (uv - 0.5) / uZoom + 0.5;
  if (uHasDepth > 0.5) {
    float d = texture(uDepth, uv).r;
    uv -= uMouse * (d - 0.4) * uDepthAmt;
  }
  vec4 col;
  if (uBlur > 0.002) {
    col = texture(uTex, uv, uBlur * 2.5) * 0.2;
    float rad = uBlur * 0.014;
    for (int i = 0; i < 8; i++) {
      float a = float(i) * 0.785398 + 0.39;
      col += texture(uTex, uv + vec2(cos(a), sin(a) * ra) * rad, uBlur * 2.5) * 0.1;
    }
  } else col = texture(uTex, uv);
  float dist = sdRound(vLocal - size * 0.5, size * 0.5, uRadius);
  float mask = 1.0 - smoothstep(-1.0, 0.5, dist);
  outColor = col * mask * uOpacity;
}`;

const items = [];
let gl, prog, vao, canvas, U = {}, dpr = 1, running = false, indexCount = 0;

function compile(type, src) {
  const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}

function buildMesh(n = 40) {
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

function loadImage(src) {
  return new Promise((res, rej) => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = rej; i.src = src; });
}

// Critically-damped-ish spring step.
function spring(s, target, dt, k = 170, c = 15) {
  const h = Math.min(dt, 32) / 1000;
  const a = -k * (s.x - target) - c * s.v;
  s.v += a * h; s.x += s.v * h;
}

async function add(fig) {
  const img = fig.querySelector('img');
  if (!img) return;
  if (!img.complete) await new Promise((r) => img.addEventListener('load', r, { once: true }));
  const src = img.currentSrc || img.src;
  let tex, depth = null;
  try {
    const [im, dm] = await Promise.all([loadImage(src), fig.dataset.depth ? loadImage(fig.dataset.depth).catch(() => null) : null]);
    tex = texture(im); if (dm) depth = texture(dm);
    const it = {
      fig, img, tex, depth, aspect: im.naturalWidth / im.naturalHeight,
      bend: !!fig.hasAttribute('data-bend'), depthAmt: +(fig.dataset.depthAmount || 0.022),
      rev: { x: fig.hasAttribute('data-no-reveal') ? 1 : 0, v: 0 }, revealed: fig.hasAttribute('data-no-reveal'),
      b: { x: 0, v: 0 }, blur: { x: 0, v: 0 }, m: { x: 0, y: 0 }, visible: true, rect: null, lastFocus: 0,
    };
    items.push(it);
    fig.classList.add('is-gl');
    io.observe(fig);
    fig.addEventListener('pointerenter', () => {
      const now = performance.now();
      if (now - it.lastFocus < 900) return;
      it.lastFocus = now;
      it.blur.x = 1; it.blur.v = 0;  // out of focus …
      sound.focus();                // … and the optional focus sound
    });
  } catch (e) { /* leave the plain image */ }
}

const io = new IntersectionObserver((entries) => {
  for (const e of entries) {
    const it = items.find((i) => i.fig === e.target); if (!it) continue;
    it.visible = e.isIntersecting;
    if (e.isIntersecting && !it.revealed && e.intersectionRatio > 0.12) it.revealed = true;
  }
}, { rootMargin: '25% 0px', threshold: [0, 0.12, 0.3] });

function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = innerWidth, h = innerHeight;
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  gl.viewport(0, 0, canvas.width, canvas.height);
}

function draw(now, dt) {
  if (!running) return;
  if (canvas.width !== Math.round(innerWidth * dpr) || canvas.height !== Math.round(innerHeight * dpr)) resize();
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  const vb = Math.max(-1, Math.min(1, scroll.v / 2600));
  gl.useProgram(prog); gl.bindVertexArray(vao);
  gl.uniform2f(U.uView, innerWidth, innerHeight);
  for (const it of items) {
    spring(it.rev, it.revealed ? 1 : 0, dt, 120, 13);
    spring(it.b, it.bend ? vb : 0, dt, 150, 13);
    spring(it.blur, 0, dt, 260, 26);
    if (!it.visible) continue;
    const r = it.fig.getBoundingClientRect();
    if (r.bottom < -200 || r.top > innerHeight + 200 || r.width === 0) continue;
    // Cursor relative to this figure, eased; it fades out as the cursor leaves the area.
    const inside = pointer.px >= r.left - 120 && pointer.px <= r.right + 120 && pointer.py >= r.top - 120 && pointer.py <= r.bottom + 120;
    const tx = inside ? Math.max(-1, Math.min(1, ((pointer.px - r.left) / r.width) * 2 - 1)) : 0;
    const ty = inside ? Math.max(-1, Math.min(1, ((pointer.py - r.top) / r.height) * 2 - 1)) : 0;
    const k = 1 - Math.exp(-dt / 220);
    it.m.x += (tx - it.m.x) * k; it.m.y += (ty - it.m.y) * k;
    const rad = parseFloat(getComputedStyle(it.fig).borderTopLeftRadius) || 0;
    gl.uniform4f(U.uRect, r.left, r.top, r.width, r.height);
    gl.uniform1f(U.uBend, it.b.x);
    gl.uniform1f(U.uReveal, it.rev.x);
    gl.uniform1f(U.uRadius, rad);
    gl.uniform1f(U.uZoom, 1.035 + (1 - Math.min(1, it.rev.x)) * 0.14);
    gl.uniform1f(U.uImgAspect, it.aspect);
    gl.uniform1f(U.uOpacity, Math.min(1, Math.max(0, it.rev.x * 1.6)));
    gl.uniform1f(U.uBlur, Math.max(0, it.blur.x));
    gl.uniform1f(U.uDepthAmt, it.depthAmt);
    gl.uniform2f(U.uMouse, it.m.x, it.m.y);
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
  canvas.className = 'gl-layer'; canvas.setAttribute('aria-hidden', 'true');
  gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true });
  if (!gl) return;
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  } catch (e) { console.warn('Media layer off:', e); return; }
  for (const n of ['uRect', 'uView', 'uBend', 'uReveal', 'uTex', 'uDepth', 'uHasDepth', 'uBlur', 'uRadius', 'uZoom', 'uImgAspect', 'uOpacity', 'uMouse', 'uDepthAmt']) U[n] = gl.getUniformLocation(prog, n);
  buildMesh();
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  document.body.appendChild(canvas);
  document.documentElement.classList.add('has-gl');
  resize(); addEventListener('resize', resize);
  running = true;
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); teardown(); });
  prefs.on((k) => { if (k === 'motion' && prefs.reduced) teardown(); });
  ticker.add(draw, 10);
  figs.forEach(add);
}
