// 16 · Creative Freedom — "Be the sun"
// The opening frame is a WebGL2 shader of a solar panel seen up close: all-black cells with fine
// silver fingers and busbars under glass. The cursor (or finger) is the sun. Its reflection glints
// on the glass, nearby cells brighten, and current pulses flow down the busbars of lit cells,
// faster where the light is stronger. The meter is illustrative: a 400 W panel scaled by the sine
// of the "sun height" (cursor height on screen), integrated over time since the page opened.
import { boot, ticker, prefs, pointer } from '../../shared/g2/boot.js';
import { clamp, lerp } from '../../shared/g2/core.js';
import { mountDemo, mountFooter } from '../../shared/g2/demo.js';

mountDemo(document.querySelector('[data-demo]'), { img: 'art2/home-day.webp', depth: 'art2/home-day-depth.webp' });
mountFooter(document.body);
await boot({ nav: { logo: 'after-hero', tone: 'dark' }, spy: { startAfter: '.glass' } });

const hero = document.querySelector('.glass'), cv = hero.querySelector('.pv');
const meterN = hero.querySelector('.meter-n');
const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });

const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
const FS = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform vec2 uSun; uniform float uT; uniform float uS; uniform float uH;
out vec4 o;
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
void main(){
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  float cs = 104. * uS;                         // cell size in device pixels
  vec2 g = px / cs + vec2(.37, .21); vec2 id = floor(g); vec2 f = fract(g);
  vec2 q = abs(f - .5);
  float gap = .028;
  float cell = step(max(q.x, q.y), .5 - gap) * step(q.x + q.y, .86);     // chamfered square
  vec2 cc = (id + .5 - vec2(.37, .21)) * cs;                              // cell centre (px)
  // light from the sun, held a little above the glass
  vec3 L = vec3(uSun - px, uH); float d2 = dot(L, L); vec3 Ln = L * inversesqrt(d2);
  float Ec = 1. / (1. + dot(uSun - cc, uSun - cc) / (uH * uH * 2.2));      // cell irradiance 0..1
  float E = Ln.z / (1. + d2 / (uH * uH * 3.));
  // cell surface: near-black with faint per-cell tone and grain
  vec3 base = mix(vec3(.018, .028, .036), vec3(.03, .045, .06), h21(id)) * (.9 + .2 * noise(px * .35));
  float fing = smoothstep(.9, 1., 1. - abs(fract(f.y * 30.) - .5) * 2.) * .5;   // fine fingers
  float bus = 0.;
  for (int k = 1; k <= 4; k++) bus = max(bus, 1. - smoothstep(.0035, .0075, abs(f.x - float(k) / 5.)));
  vec3 silver = vec3(.55, .6, .64);
  vec3 col = base + silver * (fing * .05 + bus * .22);
  col *= cell; col += (1. - cell) * vec3(.008, .011, .014);
  // current pulses run down the busbars, speed and brightness follow irradiance
  float flow = 0.;
  if (cell > .5 && bus > .1) {
    float ph = fract(f.y * 1.6 - uT * (.35 + 1.6 * Ec) + h21(id + 3.1));
    flow = smoothstep(.75, .98, ph) * (1. - smoothstep(.98, 1., ph)) * bus * Ec;
  }
  vec3 warm = vec3(1., .86, .66);
  vec3 aqua = vec3(.38, .78, .8);
  col *= .55 + 3.2 * E * warm;
  col += aqua * flow * 2.2;
  col += aqua * Ec * .05 * cell * smoothstep(.3, .5, max(q.x, q.y));       // edge tint on lit cells
  // glass: broad sheen + sharp glint of the sun's reflection + faint sky gradient
  vec3 N = normalize(vec3((noise(px * .02) - .5) * .02, (noise(px * .02 + 7.) - .5) * .02, 1.));
  vec3 H = normalize(Ln + vec3(0, 0, 1));
  float sp = pow(max(dot(N, H), 0.), 60.) * .35 + pow(max(dot(N, H), 0.), 1400.) * 4.;
  col += warm * sp;
  float r = length(uSun - px) / uS;
  col += warm * (exp(-r * r / 90.) * 1.6 + exp(-r / 70.) * .22);           // the sun itself
  col += vec3(.05, .07, .08) * (1. - px.y / uRes.y) * .5;
  col = 1. - exp(-col * 1.25);                                             // soft tone map
  col = pow(col, vec3(1. / 1.1));
  o = vec4(col, 1.);
}`;

function sh(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
let ok = !!gl, U = {};
if (ok) {
  try {
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    for (const n of ['uRes', 'uSun', 'uT', 'uS', 'uH']) U[n] = gl.getUniformLocation(pr, n);
  } catch (e) { console.warn('pv shader', e); ok = false; }
}
if (!ok) hero.style.background = 'radial-gradient(60% 60% at 50% 40%, #1A2A33, #060A0D)';

// Adaptive resolution: drop the render scale if frames get slow.
let scale = Math.min(1.5, devicePixelRatio || 1), slow = 0;
function resize() { const r = hero.getBoundingClientRect(); cv.width = Math.round(r.width * scale); cv.height = Math.round(r.height * scale); }
resize(); addEventListener('resize', resize);

let visible = true;
new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(hero);

// The sun follows the pointer; without one it drifts on a slow, wide loop.
const sun = { x: innerWidth * 0.7, y: innerHeight * 0.3 };
let joules = 0, lastPointer = -1e9;
hero.addEventListener('pointermove', () => { lastPointer = performance.now(); });
hero.addEventListener('pointerdown', () => { lastPointer = performance.now(); });

ticker.add((now, dt) => {
  const r = hero.getBoundingClientRect();
  const W = r.width, H = r.height;
  const live = now - lastPointer < 4000 && pointer.py >= r.top && pointer.py <= r.bottom;
  const auto = [W * (0.5 + 0.34 * Math.sin(now / 5200)), H * (0.42 + 0.26 * Math.sin(now / 3700 + 1))];
  const tx = live ? pointer.px - r.left : auto[0], ty = live ? pointer.py - r.top : auto[1];
  const k = prefs.reduced ? 1 : 1 - Math.exp(-dt / 70);
  sun.x = lerp(sun.x, tx, k); sun.y = lerp(sun.y, ty, k);
  // illustrative meter: 400 W × sin(sun height), integrated while the page is open
  const elev = clamp(1 - sun.y / H);
  joules += 400 * Math.sin(elev * Math.PI / 2) * (dt / 1000);
  meterN.textContent = Math.round(joules).toLocaleString('en-US');
  if (!ok || !visible) return;
  if (dt > 26) { if (++slow > 30 && scale > 0.6) { scale *= 0.8; resize(); slow = 0; } } else slow = Math.max(0, slow - 1);
  gl.viewport(0, 0, cv.width, cv.height);
  gl.uniform2f(U.uRes, cv.width, cv.height);
  gl.uniform2f(U.uSun, sun.x * scale, sun.y * scale);
  gl.uniform1f(U.uT, prefs.reduced ? 0 : now / 1000);
  gl.uniform1f(U.uS, scale * Math.max(0.7, Math.min(1.2, W / 1440)));
  gl.uniform1f(U.uH, 230 * scale);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}, 2);
