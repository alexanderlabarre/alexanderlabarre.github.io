// Lusion-style image warping.
//
// Every <img data-warp> is redrawn on one fixed, full-screen WebGL canvas,
// aligned to its DOM position each frame (the DOM image is hidden once its
// texture is ready, but keeps the layout). Images then:
//   • bend like a sheet when the page scrolls fast (scroll velocity),
//   • bulge away from the cursor when it's near,
//   • ripple through a liquid trail left by the pointer,
//   • split slightly into RGB at speed.
// The hero jewel additionally tilts in 3D toward the cursor, floats, and
// ripples when clicked.
//
// Rendering stops completely when nothing is moving. Disabled for reduced
// motion and low effects; the plain images remain as the fallback.
import { prefs } from './prefs.js';
import { smooth } from './smooth-scroll.js';

const VS = `
attribute vec2 aUv;
uniform vec4 uRect;
uniform vec2 uRes;
uniform float uBend;
uniform vec2 uMouse;
uniform float uHover;
uniform vec2 uTilt;
varying vec2 vUv;
varying vec2 vScreen;
void main(){
  vUv = aUv;
  vec2 c = (aUv - 0.5) * uRect.zw;
  float cx = cos(uTilt.x), sx = sin(uTilt.x), cy = cos(uTilt.y), sy = sin(uTilt.y);
  vec3 p = vec3(c, 0.0);
  p = vec3(p.x * cy, p.y, -p.x * sy);
  p = vec3(p.x, p.y * cx - p.z * sx, p.y * sx + p.z * cx);
  float persp = 1400.0 / (1400.0 - p.z);
  vec2 pos = uRect.xy + uRect.zw * 0.5 + p.xy * persp;
  pos.y += sin(aUv.x * 3.14159265) * uBend;
  pos.x += sin(aUv.y * 3.14159265) * uBend * 0.15;
  vec2 d = pos - uMouse;
  float r = max(uRect.z, uRect.w) * 0.5;
  float f = exp(-dot(d, d) / (r * r)) * uHover;
  pos += (d / (length(d) + 1.0)) * f * 20.0;
  vScreen = pos / uRes;
  vec2 clip = vScreen * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
}`;

const FS = `
precision mediump float;
uniform sampler2D uTex;
uniform sampler2D uTrail;
uniform float uShift;
uniform float uTrailAmt;
uniform vec3 uRipple;
uniform float uGlow;
varying vec2 vUv;
varying vec2 vScreen;
void main(){
  vec3 tr = texture2D(uTrail, vScreen).rgb;
  vec2 flow = (tr.rg - 0.5) * 2.0 * tr.b * uTrailAmt;
  vec2 uv = vUv - flow * 0.07;
  float ring = 0.0;
  if (uRipple.z > 0.0 && uRipple.z < 1.0) {
    vec2 rd = vUv - uRipple.xy;
    float dist = length(rd);
    float rad = uRipple.z * 0.9;
    ring = exp(-pow((dist - rad) * 12.0, 2.0)) * (1.0 - uRipple.z);
    uv -= (rd / (dist + 0.001)) * ring * 0.035;
  }
  float s = uShift + length(flow) * 0.012;
  vec4 cr = texture2D(uTex, uv + vec2(s, 0.0));
  vec4 cg = texture2D(uTex, uv);
  vec4 cb = texture2D(uTex, uv - vec2(s, 0.0));
  vec4 col = vec4(cr.r, cg.g, cb.b, (cr.a + cg.a + cb.a) / 3.0);
  float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
  col *= inside;
  col.rgb += vec3(0.55, 0.95, 0.95) * col.a * (ring * 0.55 + uGlow * 0.12);
  gl_FragColor = col;
}`;

const SEG = 28; // plane subdivisions (smooth bends)
const TRAIL_W = 128;

export function createWarp() {
  const canvas = document.querySelector('[data-warp-layer]');
  const api = { ripple() {}, setGlow() {}, active: false };
  if (!canvas) return api;

  let gl = null, prog = null, U = {}, quad = null, trailTex = null, idxCount = 0;
  const items = [];
  let running = false, raf = 0, last = 0, lastY = scrollY, vel = 0, dpr = 1;
  const mouse = { x: -9999, y: -9999, px: 0, py: 0, t: 0, inside: false };
  let trailEnergy = 0;
  let renderedAt = -1;

  // ---- Trail: a tiny 2D canvas of pointer motion (RG = direction, B = strength) ----
  const trail = document.createElement('canvas');
  const tctx = trail.getContext('2d');
  function sizeTrail() {
    trail.width = TRAIL_W;
    trail.height = Math.max(32, Math.round(TRAIL_W * innerHeight / Math.max(1, innerWidth)));
    tctx.fillStyle = 'rgb(128,128,0)';
    tctx.fillRect(0, 0, trail.width, trail.height);
  }

  function init() {
    if (gl) return true;
    gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, powerPreference: 'high-performance' });
    if (!gl) return false;
    const sh = (t, s) => {
      const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
      return o;
    };
    try {
      prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link failed');
    } catch (e) {
      console.warn('[joule] warp disabled:', e.message);
      gl = null; return false;
    }
    gl.useProgram(prog);
    ['uRect', 'uRes', 'uBend', 'uMouse', 'uHover', 'uTilt', 'uTex', 'uTrail', 'uShift', 'uTrailAmt', 'uRipple', 'uGlow']
      .forEach((k) => { U[k] = gl.getUniformLocation(prog, k); });

    // Subdivided unit plane
    const verts = [];
    for (let y = 0; y <= SEG; y++) for (let x = 0; x <= SEG; x++) verts.push(x / SEG, y / SEG);
    const idx = [];
    for (let y = 0; y < SEG; y++) for (let x = 0; x < SEG; x++) {
      const i = y * (SEG + 1) + x;
      idx.push(i, i + 1, i + SEG + 1, i + 1, i + SEG + 2, i + SEG + 1);
    }
    idxCount = idx.length;
    quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
    const ib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'aUv');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

    trailTex = makeTex();
    sizeTrail();
    upload(trailTex, trail);

    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); teardown(true); }, false);
    return true;
  }

  function makeTex() {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  function upload(tex, src) {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  }

  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(innerWidth * dpr);
    canvas.height = Math.round(innerHeight * dpr);
    if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
    sizeTrail();
    items.forEach((it) => { it.needsRaster = true; });
    kick();
  }

  // Rasterize an image at roughly its on-screen resolution (crisp, cheap).
  function raster(it) {
    const r = it.el.getBoundingClientRect();
    if (r.width < 2) return;
    const w = Math.min(2048, Math.round(r.width * dpr * 1.25));
    const h = Math.max(2, Math.round(w * (it.el.naturalHeight / it.el.naturalWidth || r.height / r.width)));
    if (it.texW && Math.abs(w - it.texW) / it.texW < 0.3) { it.needsRaster = false; return; }
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(it.el, 0, 0, w, h);
    if (!it.tex) it.tex = makeTex();
    upload(it.tex, c);
    it.texW = w;
    it.needsRaster = false;
  }

  function register(el) {
    const it = { el, tex: null, texW: 0, hover: 0, ready: false, needsRaster: true, hero: el.dataset.warp === 'hero',
      tilt: { x: 0, y: 0, tx: 0, ty: 0 }, ripple: { x: .5, y: .5, t: 0, start: -1 }, glow: 0, glowT: 0, visible: true };
    items.push(it);
    const done = () => {
      if (!gl || disabled) return;
      raster(it);
      if (!it.tex) return;
      it.ready = true;
      el.classList.add('warp-hidden');
      kick();
    };
    if (el.complete && el.naturalWidth) done();
    else el.addEventListener('load', done, { once: true });
  }

  // ---- Input ----
  function onMove(e) {
    const now = performance.now();
    const dt = Math.max(1, now - mouse.t);
    const vx = (e.clientX - mouse.x) / dt;
    const vy = (e.clientY - mouse.y) / dt;
    const first = mouse.x < -9000;
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.t = now;
    if (!first && e.pointerType === 'mouse') {
      const speed = Math.min(1, Math.hypot(vx, vy) * 0.6);
      const tx = (mouse.x / innerWidth) * trail.width;
      const ty = (mouse.y / innerHeight) * trail.height;
      const rad = trail.width * 0.09;
      const g = tctx.createRadialGradient(tx, ty, 0, tx, ty, rad);
      const r = Math.round(128 + Math.max(-1, Math.min(1, vx * 0.5)) * 127);
      const gg = Math.round(128 + Math.max(-1, Math.min(1, vy * 0.5)) * 127);
      g.addColorStop(0, `rgba(${r},${gg},${Math.round(255 * speed)},${0.35 + speed * 0.5})`);
      g.addColorStop(1, `rgba(${r},${gg},0,0)`);
      tctx.fillStyle = g;
      tctx.fillRect(tx - rad, ty - rad, rad * 2, rad * 2);
      trailEnergy = Math.min(1, trailEnergy + speed * 0.6 + 0.05);
    }
    kick();
  }

  // ---- Frame ----
  function frame(now) {
    raf = 0;
    if (!gl || disabled) return;
    if (renderedAt === now) { if (running) loop(); return; }
    renderedAt = now;
    const dt = Math.min(50, now - last || 16.7);
    last = now;

    // Scroll velocity (px per ms), smoothed
    const y = scrollY;
    const v = (y - lastY) / dt;
    lastY = y;
    vel += (v - vel) * (1 - Math.exp(-dt / 70));
    if (Math.abs(vel) < 0.0005) vel = 0;
    const bend = Math.max(-70, Math.min(70, vel * 18));
    const shift = Math.min(0.012, Math.abs(vel) * 0.004);

    // Fade the trail toward neutral, frame-rate independent
    if (trailEnergy > 0.002) {
      const a = 1 - Math.pow(0.9, dt / 16.7);
      tctx.fillStyle = `rgba(128,128,0,${a.toFixed(4)})`;
      tctx.fillRect(0, 0, trail.width, trail.height);
      trailEnergy *= Math.pow(0.92, dt / 16.7);
      gl.activeTexture(gl.TEXTURE1);
      upload(trailTex, trail);
      gl.activeTexture(gl.TEXTURE0);
    }

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(U.uRes, innerWidth, innerHeight);
    gl.uniform1f(U.uBend, bend);
    gl.uniform2f(U.uMouse, mouse.x, mouse.y);
    gl.uniform1f(U.uShift, shift);
    gl.uniform1f(U.uTrailAmt, trailEnergy > 0.002 ? 1 : 0);
    gl.uniform1i(U.uTex, 0);
    gl.uniform1i(U.uTrail, 1);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, trailTex);
    gl.activeTexture(gl.TEXTURE0);

    let busy = Math.abs(vel) > 0 || trailEnergy > 0.002;
    const t = now / 1000;

    for (const it of items) {
      if (!it.ready) continue;
      const r = it.el.getBoundingClientRect();
      if (r.bottom < -100 || r.top > innerHeight + 100 || r.right < -100 || r.left > innerWidth + 100 || r.width < 1) continue;
      if (it.needsRaster) raster(it);

      // Hover: ease toward 1 when the cursor is near this image
      const near = mouse.x > r.left - 60 && mouse.x < r.right + 60 && mouse.y > r.top - 60 && mouse.y < r.bottom + 60;
      const target = near ? 1 : 0;
      it.hover += (target - it.hover) * (1 - Math.exp(-dt / 180));
      if (Math.abs(target - it.hover) > 0.002) busy = true;

      let x = r.left, yy = r.top, tiltX = 0, tiltY = 0;
      if (it.hero) {
        const k = 1 - Math.exp(-dt / 160);
        it.tilt.x += (it.tilt.tx - it.tilt.x) * k;
        it.tilt.y += (it.tilt.ty - it.tilt.y) * k;
        tiltX = it.tilt.x; tiltY = it.tilt.y;
        yy += Math.sin(t * 0.9) * 7;       // gentle float
        x += Math.cos(t * 0.6) * 3;
        busy = true;                        // the float runs while the hero is on screen
        it.glow += (it.glowT - it.glow) * (1 - Math.exp(-dt / 300));
        it.glowT *= Math.exp(-dt / 2200);
      }
      let rp = 0;
      if (it.ripple.start >= 0) {
        rp = (now - it.ripple.start) / 1100;
        if (rp >= 1) { it.ripple.start = -1; rp = 0; } else busy = true;
      }

      gl.bindTexture(gl.TEXTURE_2D, it.tex);
      gl.uniform4f(U.uRect, x, yy, r.width, r.height);
      gl.uniform1f(U.uHover, it.hover);
      gl.uniform2f(U.uTilt, tiltX, tiltY);
      gl.uniform3f(U.uRipple, it.ripple.x, it.ripple.y, rp);
      gl.uniform1f(U.uGlow, it.glow || 0);
      gl.drawElements(gl.TRIANGLES, idxCount, gl.UNSIGNED_SHORT, 0);
    }

    running = busy;
    if (running) loop();
  }
  function loop() { if (!raf) raf = requestAnimationFrame(frame); }
  function kick() { if (gl && !disabled && !raf) { if (!running) last = performance.now(); raf = requestAnimationFrame(frame); } }

  // Render in the same frame as momentum scrolling so images never lag the page.
  smooth.onFrame(() => { if (gl && !disabled) { cancelAnimationFrame(raf); raf = 0; frame(performance.now()); } });

  function setHeroTilt(nx, ny) {
    const hero = items.find((i) => i.hero);
    if (!hero) return;
    hero.tilt.ty = nx * 0.55;
    hero.tilt.tx = -ny * 0.45;
    kick();
  }

  // Turning effects off keeps the GL context (re-enabling then just resumes).
  let disabled = false;
  function teardown(lost = false) {
    disabled = true;
    cancelAnimationFrame(raf); raf = 0; running = false;
    items.forEach((it) => it.el.classList.remove('warp-hidden'));
    if (gl && !lost) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
    if (lost) { gl = null; items.forEach((it) => { it.ready = false; it.tex = null; it.texW = 0; }); }
    api.active = false;
  }

  function start() {
    if (prefs.reducedMotion || prefs.lowEffects) return;
    if (!init()) return;
    disabled = false;
    api.active = true;
    resize();
    if (!items.length) document.querySelectorAll('img[data-warp]').forEach(register);
    else items.forEach((it) => {
      if (it.el.complete && it.el.naturalWidth) {
        if (!it.tex) { it.texW = 0; raster(it); }
        if (it.tex) { it.ready = true; it.el.classList.add('warp-hidden'); }
      }
    });
    kick();
  }

  addEventListener('resize', () => { if (gl) resize(); });
  addEventListener('pointermove', onMove, { passive: true });
  addEventListener('scroll', kick, { passive: true });
  document.addEventListener('scroll', kick, { passive: true, capture: true }); // carousels
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
  prefs.on((key) => {
    if (key !== 'motion' && key !== 'effects') return;
    if (prefs.reducedMotion || prefs.lowEffects) teardown();
    else start();
  });

  start();

  Object.assign(api, {
    setHeroTilt,
    ripple(x, y) {
      const hero = items.find((i) => i.hero);
      if (!hero) return;
      hero.ripple.x = x; hero.ripple.y = y; hero.ripple.start = performance.now();
      kick();
    },
    setGlow(v) {
      const hero = items.find((i) => i.hero);
      if (hero) { hero.glowT = Math.max(hero.glowT, v); kick(); }
    },
  });
  return api;
}
