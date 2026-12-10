// Joule Generation 2 · "Calculate energy" demo
// A preset home with one panel already in place. One button. A short animation, then an
// illustrative yearly estimate shown in kWh, joules and dollars, with the formula beside it.
//
// Model (transparent, illustrative — not a quote):
//   0.4 kW panel × 1,400 peak-sun hours/yr × 0.78 system losses × 0.86 orientation ≈ 376 kWh/yr
//   376 kWh × 3.6 MJ/kWh ≈ 1.35 billion joules · at $0.15/kWh ≈ $56 a year
import { SITE, SHARED } from './nav.js';
import { prefs } from './core.js';
import { sound } from './sound.js';

const KW = 0.4, SUN = 1400, LOSS = 0.78, ORIENT = 0.86, PRICE = 0.15;
const KWH = KW * SUN * LOSS * ORIENT;            // ≈ 375.7
const JOULES = KWH * 3.6e6;                       // ≈ 1.35e9
const DOLLARS = KWH * PRICE;                      // ≈ 56

export function mountDemo(el, { img = 'art2/home-day.webp', depth = 'art2/home-day-depth.webp', alt = 'Concept render of a modern home with solar panels on its roof', link = true } = {}) {
  el.classList.add('g2-demo');
  el.innerHTML = `
    <figure class="media g2-demo-media" data-media ${depth ? `data-depth="${SHARED}${depth}"` : ''} data-parallax="0.03">
      <img src="${SHARED}${img}" alt="${alt}" loading="lazy">
      <svg class="g2-demo-sky over" viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true">
        <path class="g2-demo-arc" d="M6 54 Q50 -8 94 54"/>
      </svg>
      <span class="g2-demo-sun over" aria-hidden="true"></span>
      <figcaption class="concept">Concept render</figcaption>
    </figure>
    <div class="g2-demo-panel">
      <button type="button" class="g2-btn g2-demo-go">Calculate energy</button>
      <div class="g2-demo-out" aria-live="polite">
        <div><span class="g2-demo-num" data-k="kwh">—</span><small>kWh a year</small></div>
        <div><span class="g2-demo-num" data-k="j">—</span><small>joules a year</small></div>
        <div><span class="g2-demo-num" data-k="usd">—</span><small>saved a year, about</small></div>
      </div>
      <p class="g2-demo-note">Illustrative estimate for one 400 W panel: 0.4 kW × 1,400 sun-hours × 0.78 losses × 0.86 orientation ≈ 376 kWh, at $0.15 per kWh. Real results depend on location, shading and tariff.</p>
      ${link ? `<a class="g2-link g2-demo-link" href="${SITE}tools/#estimator" target="_blank" rel="noopener">Try the full estimator (preview)<svg viewBox="0 0 24 24"><path d="M5 12h13M13 6l6 6-6 6"/></svg></a>` : ''}
    </div>`;
  const btn = el.querySelector('.g2-demo-go'), sun = el.querySelector('.g2-demo-sun'), arc = el.querySelector('.g2-demo-arc');
  const nums = Object.fromEntries([...el.querySelectorAll('[data-k]')].map((n) => [n.dataset.k, n]));
  const fmt = {
    kwh: (v) => Math.round(v).toLocaleString('en-US'),
    j: (v) => (v / 1e9).toFixed(2) + ' billion',
    usd: (v) => '$' + Math.round(v),
  };
  let running = false;
  btn.addEventListener('click', () => {
    if (running) return; running = true;
    el.classList.remove('is-done'); el.classList.add('is-running');
    btn.textContent = 'Calculating…'; sound.tick();
    const dur = prefs.reduced ? 1 : 2600, t0 = performance.now(), len = arc.getTotalLength();
    // The stroke is non-scaling, so its dashes are measured on screen: measure the arc in pixels.
    const box = el.querySelector('.g2-demo-sky').getBoundingClientRect();
    let px = 0, prev = null;
    for (let i = 0; i <= 64; i++) {
      const q = arc.getPointAtLength((len * i) / 64), cur = { x: (q.x / 100) * box.width, y: (q.y / 60) * box.height };
      if (prev) px += Math.hypot(cur.x - prev.x, cur.y - prev.y);
      prev = cur;
    }
    px = Math.ceil(px) + 2;
    arc.style.strokeDasharray = `${px} ${px * 2}`;
    const ease = (t) => 1 - Math.pow(1 - t, 3);
    (function step(now) {
      const t = Math.min(1, (now - t0) / dur), e = ease(t);
      const p = arc.getPointAtLength(len * t);
      sun.style.left = p.x + '%'; sun.style.top = (p.y / 60) * 100 + '%';
      arc.style.strokeDashoffset = px * (1 - t);
      nums.kwh.textContent = fmt.kwh(KWH * e); nums.j.textContent = fmt.j(JOULES * e); nums.usd.textContent = fmt.usd(DOLLARS * e);
      if (t < 1) requestAnimationFrame(step);
      else { running = false; el.classList.remove('is-running'); el.classList.add('is-done'); btn.textContent = 'Calculate again'; sound.chime(); }
    })(t0);
  });
}

// Shared footer: large lockup, real destinations, contact, an honest note.
export function mountFooter(parent = document.body, { note = '', text = '' } = {}) {
  const f = document.createElement('footer');
  f.className = 'g2-foot';
  f.innerHTML = `
    <div class="g2-foot-top">
      <span class="j-lockup"><img class="j-lockup-jewel" src="${SHARED}brand/joule-jewel-192.png" alt="" width="192" height="192"><span class="j-word" aria-label="Joule"></span></span>
      <nav aria-label="Footer">
        <a href="${SITE}products/" target="_blank" rel="noopener">Products</a>
        <a href="${SITE}tools/" target="_blank" rel="noopener">Tools</a>
        <a href="${SITE}company/" target="_blank" rel="noopener">Company</a>
        <a href="mailto:connect.joule@gmail.com">connect.joule@gmail.com</a>
      </nav>
    </div>
    <small>${text || 'Joule is an early-stage energy technology company. Products shown are concepts in development and are not for sale. Images are computer-generated concept renders, not photographs of real products or installations.'}${note ? ' ' + note : ''}</small>`;
  parent.appendChild(f);
  return f;
}
