// 09 · Pure Joule
// Brand handoff: the large jewel and wordmark of the opening frame glide into the navigation bar
// as the visitor scrolls, and become the small logo. Then a single image opens to full width.
import { boot, ticker, prefs } from '../../shared/g2/boot.js';
import { clamp } from '../../shared/g2/core.js';
import { mountDemo, mountFooter } from '../../shared/g2/demo.js';

mountDemo(document.querySelector('[data-demo]'), { img: 'art2/home-day.webp', depth: 'art2/home-day-depth.webp' });
mountFooter(document.body);
await boot({ nav: { logo: 'manual' }, spy: { startAfter: '.hero' } });

const head = document.querySelector('.g2-head');
const brand = document.querySelector('.hero-brand');
const wrap = brand.querySelector('.hero-jewel-wrap');
const word = brand.querySelector('.hero-word');
const line = document.querySelector('.hero-line');
const cue = document.querySelector('.hero-cue');
const navJewel = head.querySelector('.g2-logo .j-lockup-jewel');
const navWord = head.querySelector('.g2-logo .j-word');

// Visible jewel bounds inside each image (transparent padding differs between the two files).
const BIG = { x0: 196 / 1219, y0: 164 / 1025, x1: 1008 / 1219, y1: 921 / 1025 };
const SMALL = { x0: 31 / 192, y0: 41 / 192, x1: 159 / 192, y1: 160 / 192 };
let M = null;
function measure() {
  wrap.style.transform = word.style.transform = 'none';
  const a = wrap.getBoundingClientRect(), b = word.getBoundingClientRect();
  const n = navJewel.getBoundingClientRect(), w = navWord.getBoundingClientRect();
  const bigW = a.width * (BIG.x1 - BIG.x0), smallW = n.width * (SMALL.x1 - SMALL.x0);
  const sj = smallW / bigW;
  M = {
    j: { s: sj, tx: n.left + n.width * SMALL.x0 - (a.left + a.width * BIG.x0 * sj), ty: n.top + n.height * SMALL.y0 - (a.top + a.height * BIG.y0 * sj) },
    w: { s: w.width / b.width, tx: w.left - b.left, ty: w.top - b.top },
  };
}
const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

if (prefs.reduced) {
  brand.style.position = 'absolute';
  head.classList.add('show-logo');
} else {
  measure();
  addEventListener('resize', () => requestAnimationFrame(measure));
  let last = -1;
  ticker.add(() => {
    const p = clamp(scrollY / (innerHeight * 0.62));
    if (p === last) return; last = p;
    const e = easeIO(p);
    const f = (o) => `translate(${o.tx * e}px, ${o.ty * e}px) scale(${Math.pow(o.s, e)})`;
    wrap.style.transform = f(M.j); word.style.transform = f(M.w);
    brand.classList.toggle('is-moving', p > 0);
    wrap.querySelector('.hero-jewel').style.animationPlayState = p > 0.01 ? 'paused' : 'running';
    wrap.querySelector('.hero-glow').style.opacity = 1 - p * 2;
    line.style.opacity = cue.style.opacity = 1 - clamp(p * 2.2);
    const docked = p >= 1;
    brand.style.visibility = docked ? 'hidden' : 'visible';
    head.classList.toggle('show-logo', docked);
  }, 2);
}

// The opening image grows from an inset rounded frame to the full window while pinned.
const sec = document.querySelector('.opening'), media = sec.querySelector('.opening-media');
media.setAttribute('data-live-radius', '');
ticker.add(() => {
  const r = sec.getBoundingClientRect();
  if (r.bottom < 0 || r.top > innerHeight) return;
  const q = clamp(-r.top / Math.max(1, r.height - innerHeight));
  const enter = clamp(1 - r.top / innerHeight);         // 0 → 1 as the section arrives
  const g = easeIO(clamp(q / 0.55));
  const inset = (1 - g) * (innerWidth > 900 ? 16 : 5) * (0.6 + 0.4 * enter);
  media.style.setProperty('--inset', inset + 'vw');
  media.style.setProperty('--inset-y', (1 - g) * 14 + 'vh');
  media.style.setProperty('--rad', (1 - g) * 40 + 'px');
  sec.style.setProperty('--copy', clamp((q - 0.45) / 0.25).toFixed(3));
}, 3);
