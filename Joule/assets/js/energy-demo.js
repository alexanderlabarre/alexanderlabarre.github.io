// Interactive home energy model. A deliberately simple, clearly labelled
// illustration of how solar, a battery, household loads and the grid
// balance each other through a day. Not a simulation of any Joule product.
import { prefs } from './prefs.js';
import { sound } from './sound.js';

const SYSTEM = { pvPeak: 5, battKWh: 13.5, battKW: 5, base: 0.3 };
const LOADS = { lights: 0.3, fridge: 0.15, heat: 2.0, ev: 7.2 };
const ESSENTIAL = new Set(['lights', 'fridge']);

const PRESETS = {
  noon:    { t: 12.5, cloud: false, outage: false, soc: 0.55, loads: { fridge: true } },
  evening: { t: 19.5, cloud: false, outage: false, soc: 0.85, loads: { fridge: true, lights: true, heat: true } },
  cloudy:  { t: 11,   cloud: true,  outage: false, soc: 0.4,  loads: { fridge: true, heat: true } },
  outage:  { t: 20.5, cloud: false, outage: true,  soc: 0.7,  loads: { fridge: true, lights: true, heat: true, ev: true } },
};

// Sky colours through the day, per theme: [hour, top, bottom]
const SKY = {
  light: [[0, '#1d3340', '#3c5866'], [5.5, '#46637a', '#e7c3a8'], [7.5, '#a9d3dc', '#f3efe4'], [12, '#bfe2e7', '#f4f9f9'], [17, '#b4d4db', '#f6e9d6'], [19, '#6f7f99', '#efb994'], [20.5, '#2d4152', '#5d6f7c'], [24, '#1d3340', '#3c5866']],
  dark:  [[0, '#08111a', '#13222b'], [5.5, '#1c2b3b', '#4a3e3c'], [7.5, '#2a4a57', '#3c5560'], [12, '#2f5662', '#3f6670'], [17, '#2c4b58', '#55504a'], [19, '#262f45', '#6a4a3e'], [20.5, '#0f1a24', '#1d2b34'], [24, '#08111a', '#13222b']],
};

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mixHex = (a, b, k) => {
  const A = hex(a), B = hex(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`;
};
function skyAt(t, theme) {
  const keys = SKY[theme];
  for (let i = 0; i < keys.length - 1; i++) {
    const [h0, t0, b0] = keys[i];
    const [h1, t1, b1] = keys[i + 1];
    if (t >= h0 && t <= h1) {
      const k = (t - h0) / (h1 - h0);
      return [mixHex(t0, t1, k), mixHex(b0, b1, k)];
    }
  }
  return [keys[0][1], keys[0][2]];
}

const fmtKW = (v) => `${Math.abs(v) < 0.05 ? '0.0' : Math.abs(v).toFixed(1)} kW`;
function fmtTime(t) {
  const h = Math.floor(t) % 24;
  const m = Math.floor((t - Math.floor(t)) * 60);
  const ap = h >= 12 ? 'PM' : 'AM';
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${ap}`;
}

export function initEnergyDemo(root) {
  if (!root) return;
  const $ = (s) => root.querySelector(s);
  const el = {
    skyTop: $('[data-sky-top]'), skyBot: $('[data-sky-bot]'),
    sun: $('[data-sun]'), moon: $('[data-moon]'), stars: $('[data-stars]'), clouds: $('[data-clouds]'),
    windows: [...root.querySelectorAll('.d-window')],
    batt: $('[data-batt-level]'), grid: $('[data-grid-node]'), outage: $('[data-outage]'),
    flows: { solar: $('[data-flow="solar"]'), battery: $('[data-flow="battery"]'), grid: $('[data-flow="grid"]') },
    rSolar: $('[data-r-solar]'), rHome: $('[data-r-home]'), rBatt: $('[data-r-batt]'), rBattSub: $('[data-r-batt-sub]'),
    rGrid: $('[data-r-grid]'), rGridSub: $('[data-r-grid-sub]'),
    time: $('[data-time]'), timeOut: $('[data-time-out]'), play: $('[data-play]'),
    caption: $('[data-caption]'), gridState: $('[data-grid-state]'),
    cloudBtn: $('[data-cloud]'), outageBtn: $('[data-outage-toggle]'),
    loadEls: [...root.querySelectorAll('[data-load]')],
  };

  // Stars (static, cheap)
  const ns = 'http://www.w3.org/2000/svg';
  for (let i = 0; i < 40; i++) {
    const c = document.createElementNS(ns, 'circle');
    c.setAttribute('cx', (Math.sin(i * 91.7) * 0.5 + 0.5) * 960);
    c.setAttribute('cy', (Math.sin(i * 47.3) * 0.5 + 0.5) * 300);
    c.setAttribute('r', (i % 3 === 0 ? 1.6 : 1));
    c.setAttribute('opacity', (0.4 + (i % 5) / 10).toFixed(2));
    el.stars.appendChild(c);
  }

  const st = {
    t: 13, cloud: false, outage: false, soc: 0.6,
    loads: { lights: false, fridge: true, heat: false, ev: false },
    playing: false,
    flow: { solar: 0, battery: 0, grid: 0 },        // signed kW for animation
    offset: { solar: 0, battery: 0, grid: 0 },
    shed: false,
  };

  function compute() {
    const day = Math.max(0, Math.sin(Math.PI * (st.t - 6.5) / 13));
    const solar = SYSTEM.pvPeak * Math.pow(day, 1.25) * (st.cloud ? 0.3 : 1);
    let load = SYSTEM.base;
    let shed = false;
    for (const [k, on] of Object.entries(st.loads)) if (on) load += LOADS[k];

    let net = solar - load;
    let batt = 0;  // + charging, - discharging
    let grid = 0;  // + importing, - exporting
    const room = (1 - st.soc) * SYSTEM.battKWh;
    const avail = st.soc * SYSTEM.battKWh;

    if (net >= 0) {
      batt = Math.min(net, SYSTEM.battKW, room > 0.01 ? SYSTEM.battKW : 0);
      grid = st.outage ? 0 : -(net - batt);
    } else {
      const need = -net;
      const d = Math.min(need, SYSTEM.battKW, avail > 0.01 ? SYSTEM.battKW : 0);
      batt = -d;
      grid = st.outage ? 0 : need - d;
      if (st.outage && need - d > 0.01) {
        // Shed non-essential loads during an outage
        shed = true;
        load = SYSTEM.base + Object.entries(st.loads).filter(([k, on]) => on && ESSENTIAL.has(k)).reduce((a, [k]) => a + LOADS[k], 0);
        net = solar - load;
        batt = net >= 0 ? Math.min(net, SYSTEM.battKW) : -Math.min(-net, SYSTEM.battKW, avail > 0.01 ? SYSTEM.battKW : 0);
      }
    }
    return { solar, load, batt, grid, shed, day };
  }

  function caption(m) {
    const night = m.day < 0.02;
    if (st.outage) {
      if (m.shed && st.soc < 0.02 && m.solar < 0.05) return 'Grid is down and the battery is empty. Only sunrise will bring power back.';
      if (m.shed) return 'Grid is down. The battery can’t carry everything, so heavy loads like EV charging pause to keep essentials running.';
      if (m.batt < 0) return 'Grid is down, but the lights stay on. The battery is powering the home on its own.';
      return 'Grid is down. Solar is running the home directly and topping up the battery.';
    }
    if (m.solar > m.load && m.batt > 0.05 && m.grid < -0.05) return 'The sun covers the whole home, fills the battery, and sends the extra to the grid.';
    if (m.solar > m.load && m.batt > 0.05) return 'The sun covers the whole home and the surplus charges the battery for tonight.';
    if (m.solar > m.load && m.grid < -0.05) return 'Battery full. Surplus solar flows out to the grid for neighbours to use.';
    if (m.solar > 0.05 && m.batt < 0) return 'Solar is helping, but demand is higher. The battery fills the gap.';
    if (night && m.batt < 0 && m.grid > 0.05) return 'Demand is beyond what the battery can deliver at once, so the grid makes up the difference.';
    if (night && m.batt < 0) return 'After sunset, the battery runs the home on stored daytime sunlight.';
    if (m.grid > 0.05 && st.soc < 0.02) return 'The battery is empty, so the home draws from the grid until the sun returns.';
    if (m.grid > 0.05) return 'The home is drawing from the grid.';
    return 'The system is balanced.';
  }

  let lastCaption = '';
  function render(m) {
    const theme = prefs.get('theme');
    const [top, bot] = skyAt(st.t, theme);
    el.skyTop.setAttribute('stop-color', top);
    el.skyBot.setAttribute('stop-color', bot);

    // Sun & moon arcs
    const sunP = (st.t - 6) / 13;
    const sx = 60 + sunP * 840;
    const sy = 440 - Math.sin(Math.PI * Math.min(1, Math.max(0, sunP))) * 340;
    el.sun.setAttribute('transform', `translate(${sx.toFixed(1)} ${sy.toFixed(1)})`);
    el.sun.style.opacity = sunP > -0.02 && sunP < 1.02 ? '1' : '0';
    const mt = st.t < 12 ? st.t + 24 : st.t; // moon from 19:00 to 05:00 (+24)
    const moonP = (mt - 19) / 10;
    el.moon.setAttribute('transform', `translate(${(80 + moonP * 800).toFixed(1)} ${(380 - Math.sin(Math.PI * Math.min(1, Math.max(0, moonP))) * 280).toFixed(1)})`);
    el.moon.style.opacity = moonP > 0 && moonP < 1 ? '1' : '0';
    el.stars.style.opacity = String(Math.max(0, 1 - m.day * 4));

    el.clouds.classList.toggle('is-off', !st.cloud);
    el.windows.forEach((w) => w.classList.toggle('is-lit', st.loads.lights && !(m.shed && st.soc < 0.02 && m.solar < 0.05)));
    el.grid.classList.toggle('is-down', st.outage);
    el.outage.classList.toggle('is-on', st.outage);

    // Battery fill (98px tall area starting at y=344)
    const hFill = 98 * st.soc;
    el.batt.setAttribute('y', (344 + 98 - hFill).toFixed(1));
    el.batt.setAttribute('height', hFill.toFixed(1));

    st.flow.solar = m.solar;
    st.flow.battery = m.batt;    // + toward battery
    st.flow.grid = -m.grid;      // + toward grid (export)

    el.rSolar.textContent = fmtKW(m.solar);
    el.rHome.textContent = fmtKW(m.load);
    el.rBatt.textContent = `${Math.round(st.soc * 100)}%`;
    el.rBattSub.textContent = m.batt > 0.05 ? `Charging ${fmtKW(m.batt)}` : m.batt < -0.05 ? `Supplying ${fmtKW(m.batt)}` : 'Idle';
    if (st.outage) { el.rGrid.textContent = 'Offline'; el.rGridSub.textContent = 'Outage'; }
    else {
      el.rGrid.textContent = fmtKW(m.grid);
      el.rGridSub.textContent = m.grid > 0.05 ? 'Importing' : m.grid < -0.05 ? 'Exporting' : 'Idle';
    }
    el.timeOut.textContent = fmtTime(st.t);
    el.time.value = st.t;
    el.time.style.setProperty('--fill', `${(st.t / 24) * 100}%`);
    el.gridState.textContent = st.outage ? 'Outage' : 'Connected';
    const shedKey = `${m.shed}|${Object.values(st.loads).join()}`;
    if (shedKey !== st.shed) {
      st.shed = shedKey;
      el.loadEls.forEach((b) => {
        const paused = m.shed && st.loads[b.dataset.load] && !ESSENTIAL.has(b.dataset.load);
        b.classList.toggle('is-shed', paused);
        const small = b.querySelector('small');
        small.dataset.kw ??= small.textContent;
        small.textContent = paused ? 'Paused' : small.dataset.kw;
      });
    }

    const c = caption(m);
    if (c !== lastCaption) { el.caption.textContent = c; lastCaption = c; }
  }

  // Animation loop: flows always move while visible; time advances while playing.
  let raf = 0, last = 0, visible = false;
  function frame(now) {
    const dt = Math.min(50, now - last || 16.7) / 1000;
    last = now;
    if (st.playing) {
      const hours = dt * 0.75; // ~32 s per simulated day
      const m0 = compute();
      st.soc = Math.min(1, Math.max(0, st.soc + (m0.batt * hours) / SYSTEM.battKWh));
      st.t = (st.t + hours) % 24;
    }
    const m = compute();
    render(m);
    const reduced = prefs.reducedMotion;
    for (const k of ['solar', 'battery', 'grid']) {
      const v = st.flow[k];
      const path = el.flows[k];
      const mag = Math.abs(v);
      path.style.opacity = mag > 0.05 ? '1' : '0';
      path.style.strokeWidth = String(3 + Math.min(7, mag * 1.1));
      if (!reduced) {
        st.offset[k] -= Math.sign(v) * (24 + mag * 14) * dt;
        path.style.strokeDashoffset = st.offset[k].toFixed(2);
      }
    }
    raf = visible && !document.hidden ? requestAnimationFrame(frame) : 0;
  }
  const kick = () => { if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(frame); } };

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }, { rootMargin: '100px' }).observe(root);
  document.addEventListener('visibilitychange', kick);
  prefs.on(() => { render(compute()); kick(); });

  // Grid→home path is drawn home→grid, battery path home→battery; solar panel→home.
  // Positive offsets move dashes along the path direction (see sign above).

  /* ---- Controls ---- */
  function setPlaying(on) {
    st.playing = on;
    el.play.classList.toggle('is-playing', on);
    el.play.setAttribute('aria-label', on ? 'Pause' : 'Play the day');
    kick();
  }
  el.play.addEventListener('click', () => { setPlaying(!st.playing); sound.toggle(st.playing); });
  el.time.addEventListener('input', () => { st.t = parseFloat(el.time.value); clearPreset(); render(compute()); kick(); });
  el.time.addEventListener('pointerdown', () => setPlaying(false));

  const loadBtns = [...root.querySelectorAll('[data-load]')];
  loadBtns.forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.load;
    st.loads[k] = !st.loads[k];
    b.setAttribute('aria-pressed', String(st.loads[k]));
    sound.toggle(st.loads[k]);
    clearPreset();
    render(compute()); kick();
  }));
  el.cloudBtn.addEventListener('click', () => {
    st.cloud = !st.cloud;
    el.cloudBtn.setAttribute('aria-pressed', String(st.cloud));
    sound.toggle(st.cloud); clearPreset(); render(compute()); kick();
  });
  el.outageBtn.addEventListener('click', () => {
    st.outage = !st.outage;
    el.outageBtn.setAttribute('aria-pressed', String(st.outage));
    sound.toggle(!st.outage); clearPreset(); render(compute()); kick();
  });

  const presetBtns = [...root.querySelectorAll('[data-preset]')];
  function clearPreset() { presetBtns.forEach((b) => b.setAttribute('aria-checked', 'false')); }
  function applyPreset(name) {
    const p = PRESETS[name];
    st.t = p.t; st.cloud = p.cloud; st.outage = p.outage; st.soc = p.soc;
    for (const k of Object.keys(st.loads)) st.loads[k] = !!p.loads[k];
    loadBtns.forEach((b) => b.setAttribute('aria-pressed', String(st.loads[b.dataset.load])));
    el.cloudBtn.setAttribute('aria-pressed', String(st.cloud));
    el.outageBtn.setAttribute('aria-pressed', String(st.outage));
    presetBtns.forEach((b) => b.setAttribute('aria-checked', String(b.dataset.preset === name)));
    render(compute()); kick();
  }
  presetBtns.forEach((b) => b.addEventListener('click', () => { applyPreset(b.dataset.preset); sound.click(); }));

  applyPreset('noon');
}
