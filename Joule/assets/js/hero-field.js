// A soft, cursor-responsive light field behind the hero jewel.
// Raw WebGL (no library): one full-screen triangle, a small fragment shader,
// rendered at reduced resolution and upscaled by the compositor. It pauses
// when off-screen or in a background tab and lowers its own resolution if
// frames run long. Falls back to a CSS gradient when WebGL is unavailable.
import { prefs } from './prefs.js';

const VERT = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;

const FRAG = `
precision mediump float;
uniform vec2 r; uniform float t; uniform vec2 m; uniform float th; uniform float c;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
void main(){
  vec2 p=(gl_FragCoord.xy-.5*r)/r.y;
  vec2 mp=(m-.5)*vec2(r.x/r.y,1.);
  vec2 q=vec2(fbm(p*1.5+vec2(0.,t*.05)),fbm(p*1.5+vec2(4.2,-t*.04)));
  float f=fbm(p*1.15+q*1.6+mp*.25+t*.015);
  vec2 cp=p-vec2(0.,.12);
  float core=exp(-dot(cp,cp)*2.6);
  vec2 dm=p-mp*.9;
  float follow=exp(-dot(dm,dm)*5.);
  float glow=core*(.45+.75*f)+follow*.32*f+c*core*.5;
  vec3 aqua=vec3(.384,.682,.702), sig=vec3(.188,.486,.51), deep=vec3(.071,.231,.282);
  vec3 tint=mix(aqua,sig,smoothstep(.3,.8,f));
  vec3 bgL=vec3(.965,.976,.976), bgD=vec3(.055,.086,.098);
  vec3 L=mix(bgL,tint,clamp(glow*.38,0.,.6));
  L+=vec3(1.)*core*.06*(1.-f);
  vec3 D=bgD+tint*glow*.38+deep*f*core*.5;
  vec3 col=mix(L,D,th);
  col+=(h(gl_FragCoord.xy+fract(t))-.5)/200.;
  gl_FragColor=vec4(col,1.);
}`;

export function initHeroField(canvas, hero) {
  if (!canvas) return { setCharge() {} };
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'low-power', preserveDrawingBuffer: false });
  if (!gl) { canvas.remove(); return { setCharge() {} }; }

  const sh = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  let prog;
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link');
  } catch (err) {
    console.warn('[joule] light field disabled:', err.message);
    canvas.remove();
    return { setCharge() {} };
  }
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = {};
  ['r', 't', 'm', 'th', 'c'].forEach((k) => { U[k] = gl.getUniformLocation(prog, k); });

  // Resolution scale: starts at half CSS resolution; adapts to frame cost.
  let scale = Math.min(0.5, 900 / Math.max(innerWidth, 1));
  let w = 0, h = 0;
  function resize() {
    const rect = canvas.getBoundingClientRect();
    w = Math.max(2, Math.round(rect.width * scale));
    h = Math.max(2, Math.round(rect.height * scale));
    canvas.width = w; canvas.height = h;
    gl.viewport(0, 0, w, h);
  }
  resize();
  const ro = new ResizeObserver(() => { resize(); if (!running) draw(performance.now()); });
  ro.observe(canvas);

  const mouse = { x: 0.5, y: 0.55, tx: 0.5, ty: 0.55 };
  hero.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect();
    mouse.tx = (e.clientX - r.left) / r.width;
    mouse.ty = 1 - (e.clientY - r.top) / r.height;
  }, { passive: true });

  let theme = prefs.get('theme') === 'dark' ? 1 : 0;
  let themeTarget = theme;
  let charge = 0, chargeTarget = 0;
  let t0 = performance.now();
  let last = t0;
  let running = false;
  let raf = 0;
  let visible = true;
  let slow = 0, samples = 0;

  function draw(now) {
    const dt = Math.min(50, now - last);
    last = now;
    const k = 1 - Math.exp(-dt / 220);
    mouse.x += (mouse.tx - mouse.x) * k;
    mouse.y += (mouse.ty - mouse.y) * k;
    theme += (themeTarget - theme) * (1 - Math.exp(-dt / 160));
    charge += (chargeTarget - charge) * (1 - Math.exp(-dt / 400));
    chargeTarget *= Math.exp(-dt / 2500);
    gl.uniform2f(U.r, w, h);
    gl.uniform1f(U.t, (now - t0) / 1000);
    gl.uniform2f(U.m, mouse.x, mouse.y);
    gl.uniform1f(U.th, theme);
    gl.uniform1f(U.c, charge);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // Adaptive quality: if frames are consistently long, render fewer pixels.
  // Very long gaps (>120 ms) mean the tab was throttled or busy elsewhere, not
  // that the shader is too expensive, so they're ignored. Downgrades last for
  // this visit only and never overwrite the user's saved preference.
  let degraded = false;
  function loop(now) {
    draw(now);
    const gap = loop.prev ? now - loop.prev : 0;
    loop.prev = now;
    if (gap > 0 && gap < 120 && document.visibilityState === 'visible') {
      samples++;
      if (gap > 24) slow++;
      if (samples === 120) {
        if (slow > 70) {
          if (scale > 0.26) { scale *= 0.7; resize(); }
          else { degraded = true; stop(); canvas.classList.remove('is-ready'); return; }
        }
        samples = 0; slow = 0;
      }
    }
    raf = requestAnimationFrame(loop);
  }

  function start() {
    if (running || prefs.lowEffects || degraded) return;
    running = true;
    last = performance.now();
    loop.prev = 0;
    raf = requestAnimationFrame(loop);
  }
  function stop() { running = false; cancelAnimationFrame(raf); }
  function sync() {
    const motionOk = !prefs.reducedMotion;
    if (visible && !document.hidden && motionOk && !prefs.lowEffects) start();
    else { stop(); if (!prefs.lowEffects) draw(performance.now()); }
  }

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }, { threshold: 0 }).observe(hero);
  document.addEventListener('visibilitychange', sync);
  prefs.on((key, v) => {
    if (key === 'theme') {
      themeTarget = v === 'dark' ? 1 : 0;
      if (!running) { theme = themeTarget; draw(performance.now()); }
    }
    sync();
  });

  draw(performance.now());
  requestAnimationFrame(() => canvas.classList.add('is-ready'));
  sync();

  return {
    setCharge(v) { chargeTarget = Math.max(chargeTarget, v); if (!running) start(); },
  };
}
