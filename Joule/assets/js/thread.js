// The Daylight Thread: a fine line that draws itself down the page as you scroll, carrying a single
// glowing joule. Where it passes a small LED node, that LED lights for about a second, which is what
// one joule can actually do (a 1 W LED for 1 s). Meanwhile --day moves from 0 (morning) to 1
// (evening), which the stylesheet uses to warm the page and move the sun.
import { ticker, scroll } from './core.js';
import { prefs } from './prefs.js';

export function initThread() {
  const host = document.querySelector('[data-thread]');
  const html = document.documentElement;
  // Day progress runs on every page that has the sky.
  ticker.add(() => {
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    html.style.setProperty('--day', (scroll.y / max).toFixed(4));
  }, 2);
  if (!host) return;

  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.classList.add('thread'); svg.setAttribute('aria-hidden', 'true');
  const base = document.createElementNS(NS, 'path'); base.classList.add('thread-base');
  const line = document.createElementNS(NS, 'path'); line.classList.add('thread-line');
  const glow = document.createElementNS(NS, 'circle'); glow.classList.add('thread-glow'); glow.setAttribute('r', '14');
  const dot = document.createElementNS(NS, 'circle'); dot.classList.add('thread-dot'); dot.setAttribute('r', '3.5');
  svg.append(base, line, glow, dot);
  host.prepend(svg);

  let nodes = [], L = 0, samples = [], drawn = 0, ready = false;

  function build() {
    const hr = host.getBoundingClientRect();
    const W = host.offsetWidth, H = host.offsetHeight;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('width', W); svg.setAttribute('height', H);
    const els = [...host.querySelectorAll('[data-node]')].filter((n) => n.offsetParent);
    const pts = els.map((n) => {
      const r = n.getBoundingClientRect();
      return { x: r.left - hr.left + r.width / 2, y: r.top - hr.top + r.height / 2, el: n };
    }).sort((a, b) => a.y - b.y);
    if (pts.length < 2) return;
    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], dy = b.y - a.y;
      d += ` C ${a.x} ${a.y + dy * 0.5}, ${b.x} ${b.y - dy * 0.5}, ${b.x} ${b.y}`;
    }
    base.setAttribute('d', d); line.setAttribute('d', d);
    L = line.getTotalLength();
    line.style.strokeDasharray = `${L} ${L}`;
    samples = [];
    const N = 600;
    for (let i = 0; i <= N; i++) { const l = (L * i) / N; samples.push({ l, y: line.getPointAtLength(l).y }); }
    const prev = new Map(nodes.map((n) => [n.el, n.lit]));
    nodes = pts.map((p) => ({ el: p.el, l: lengthAtY(p.y), lit: prev.get(p.el) || false }));
    ready = true;
  }
  const rebuild = () => requestAnimationFrame(build);
  addEventListener('resize', rebuild);
  new ResizeObserver(rebuild).observe(host);
  addEventListener('load', rebuild);
  document.fonts?.ready.then(rebuild);
  build();

  function lengthAtY(y) {
    let lo = 0, hi = samples.length - 1;
    if (y <= samples[0].y) return 0;
    if (y >= samples[hi].y) return L;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (samples[m].y < y) lo = m; else hi = m; }
    const a = samples[lo], b = samples[hi];
    return a.l + ((y - a.y) / Math.max(1e-6, b.y - a.y)) * (b.l - a.l);
  }

  ticker.add((t, dt) => {
    if (!ready || !samples.length) return;
    const hostTop = host.getBoundingClientRect().top + scroll.y;
    const tipY = scroll.y + innerHeight * 0.62 - hostTop;
    const target = lengthAtY(tipY);
    if (prefs.reduced) drawn = target; else drawn += (target - drawn) * (1 - Math.exp(-dt / 160));
    line.style.strokeDashoffset = String(L - drawn);
    const p = line.getPointAtLength(Math.max(0, drawn));
    dot.setAttribute('cx', p.x); dot.setAttribute('cy', p.y);
    glow.setAttribute('cx', p.x); glow.setAttribute('cy', p.y);
    svg.classList.toggle('is-moving', Math.abs(target - drawn) > 2);
    for (const n of nodes) {
      const passed = drawn >= n.l - 2;
      if (passed && !n.lit) {
        n.lit = true; n.el.classList.add('is-lit');
        setTimeout(() => n.el.classList.remove('is-lit'), 1000);
        n.el.classList.add('is-spent');
      } else if (!passed && n.lit) { n.lit = false; n.el.classList.remove('is-spent'); }
    }
  }, 6);
}
