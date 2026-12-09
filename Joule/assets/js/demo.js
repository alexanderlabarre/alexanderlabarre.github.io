// The 10-second solar demo. Everything is preset; one button runs a transparent, illustrative
// estimate (the formula and every input are shown on the page):
//   annual kWh = panel kW × specific yield × angle factor × system factor
//              = 0.4 × 1,400 × 0.78 × 0.86 ≈ 376 kWh
// Savings assume every kWh replaces grid electricity at $0.15/kWh. Results are rounded so they do
// not suggest more precision than the model has.
import { countUp } from './reveal.js';
import { prefs } from './prefs.js';
import { sound } from './sound.js';

const MODEL = { kw: 0.4, yield: 1400, angle: 0.78, system: 0.86, price: 0.15 };

export function initDemo() {
  const root = document.querySelector('[data-demo]');
  if (!root) return;
  const btn = root.querySelector('[data-demo-run]');
  const result = root.querySelector('[data-demo-result]');
  const stage = root.querySelector('[data-demo-stage]');
  const sun = root.querySelector('[data-demo-sun]');
  const arc = root.querySelector('[data-demo-arc]');
  const kwhEl = root.querySelector('[data-kwh]'), gjEl = root.querySelector('[data-gj]'), usdEl = root.querySelector('[data-usd]');
  const kwh = MODEL.kw * MODEL.yield * MODEL.angle * MODEL.system;       // 376.6
  const kwhR = Math.round(kwh / 10) * 10;                                  // 380
  const joules = kwh * 3.6e6;                                              // 1.36e9
  const usd = Math.round((kwh * MODEL.price) / 5) * 5;                     // 55
  let busy = false;

  const arcLen = arc ? arc.getTotalLength() : 0;
  function placeSun(p) {
    if (!arc) return;
    const pt = arc.getPointAtLength(arcLen * p);
    // The arc's SVG spans the stage's top 2–44%; convert viewBox units to stage percentages.
    sun.style.left = `${pt.x / 10}%`;
    sun.style.top = `${2 + (pt.y / 300) * 42}%`;
    // Light on the panel follows the sun's height: zero at the horizon, full at midday.
    stage.style.setProperty('--sun', Math.sin(Math.PI * p).toFixed(3));
  }
  placeSun(0.18);

  btn.addEventListener('click', async () => {
    if (busy) return;
    busy = true;
    sound.click();
    root.classList.add('is-running');
    root.classList.remove('is-done');
    btn.setAttribute('aria-busy', 'true');
    btn.querySelector('.label').textContent = 'Following the sun…';
    result.hidden = false;
    kwhEl.textContent = '0'; gjEl.textContent = '0'; usdEl.textContent = '0';
    const dur = prefs.reduced ? 0 : 1700;
    await new Promise((res) => {
      if (!dur) { placeSun(0.5); return res(); }
      const t0 = performance.now();
      const step = (now) => {
        const p = Math.min(1, (now - t0) / dur);
        const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        placeSun(0.04 + e * 0.92);
        btn.style.setProperty('--prog', p.toFixed(3));
        if (p < 1) requestAnimationFrame(step); else res();
      };
      requestAnimationFrame(step);
    });
    root.classList.remove('is-running');
    root.classList.add('is-done');
    btn.querySelector('.label').textContent = 'Calculate again';
    btn.removeAttribute('aria-busy');
    btn.style.setProperty('--prog', 0);
    sound.chime(2);
    await Promise.all([
      countUp(kwhEl, kwhR, { dur: 900 }),
      countUp(gjEl, joules / 1e9, { dur: 1000, decimals: 2 }),
      countUp(usdEl, usd, { dur: 1100 }),
    ]);
    if (!prefs.reduced) placeSun(0.5);
    busy = false;
  });
}

export { MODEL };
