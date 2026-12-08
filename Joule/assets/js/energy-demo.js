// Interactive home energy model. A deliberately simple, clearly labelled
// illustration of how solar, a battery, household loads and the grid
// balance each other through a day. Not a simulation of any Joule product.
//
// The scene is a small isometric diorama built here in code (so every part
// can react): a house with concept panels, a concept battery, a heat pump,
// an EV on a charger and a grid pole. Materials are lit by time of day,
// shadows follow the sun, and energy moves along conduits with a direction
// marker on each active path.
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

// Sky through the day, per theme: [hour, top, bottom]
const SKY = {
  light: [[0, '#1d3340', '#3c5866'], [5.5, '#46637a', '#e7c3a8'], [7.5, '#b6dbe2', '#f3efe4'], [12, '#cfe8ec', '#f4f9f9'], [17, '#c2dde2', '#f6e9d6'], [19, '#7c8ba3', '#efc0a0'], [20.5, '#2d4152', '#5d6f7c'], [24, '#1d3340', '#3c5866']],
  dark:  [[0, '#08111a', '#13222b'], [5.5, '#1c2b3b', '#4a3e3c'], [7.5, '#22404b', '#33505a'], [12, '#264a55', '#36606a'], [17, '#24434f', '#4d4a46'], [19, '#232c42', '#5f4539'], [20.5, '#0f1a24', '#1d2b34'], [24, '#08111a', '#13222b']],
};

// Material palettes: [day, night] per theme
const MAT = {
  light: {
    'f-top': ['#F7FAFA', '#5A6C75'], 'f-left': ['#E2EBEC', '#46565E'], 'f-right': ['#C3D3D5', '#37454C'],
    'g-top': ['#E1EBEA', '#3C4E57'], 'g-left': ['#C2D3D4', '#2F3E45'], 'g-right': ['#A9BEC0', '#26333A'],
    'pave': ['#D2DFDF', '#34454D'],
    'roof': ['#3A5761', '#22343B'], 'roof-side': ['#2A424A', '#18262B'],
    'win': ['#A9CBD3', '#2C3D47'], 'door': ['#7F9BA1', '#33434A'],
    'shrub': ['#5E9C8F', '#2C4A44'], 'shrub-hi': ['#86BFB1', '#3B5E57'],
    'pole': ['#6E8389', '#8DA0A6'], 'track': ['rgba(13,19,21,.10)', 'rgba(237,244,244,.10)'],
    'car-t': ['#4B9AA0', '#2A5559'], 'car-l': ['#307C82', '#1F4A4E'], 'car-r': ['#24646A', '#173A3E'],
    'glass': ['#1C3A44', '#0F1F25'], 'batt-t': ['#FFFFFF', '#6A7D85'], 'batt-l': ['#EEF4F4', '#55666E'], 'batt-r': ['#D3E0E1', '#43535A'],
    'cloud': ['rgba(255,255,255,.95)', 'rgba(120,140,150,.7)'],
  },
  dark: {
    'f-top': ['#3A535B', '#1F2E34'], 'f-left': ['#2C4148', '#172328'], 'f-right': ['#22343A', '#111B1F'],
    'g-top': ['#203238', '#121D21'], 'g-left': ['#18262B', '#0D1619'], 'g-right': ['#121E22', '#0A1215'],
    'pave': ['#2A3E45', '#18252A'],
    'roof': ['#14262C', '#0E1A1F'], 'roof-side': ['#0E1C21', '#091317'],
    'win': ['#5D8792', '#1B2A31'], 'door': ['#4C656B', '#24343A'],
    'shrub': ['#3E7166', '#1F3833'], 'shrub-hi': ['#5A9184', '#2B4A43'],
    'pole': ['#7D9298', '#8A9DA3'], 'track': ['rgba(237,244,244,.10)', 'rgba(237,244,244,.08)'],
    'car-t': ['#4B9AA0', '#2A5559'], 'car-l': ['#307C82', '#1F4A4E'], 'car-r': ['#24646A', '#173A3E'],
    'glass': ['#0F2329', '#0A161A'], 'batt-t': ['#C9D8DA', '#5A6C73'], 'batt-l': ['#AFC2C5', '#46575E'], 'batt-r': ['#93A9AD', '#384850'],
    'cloud': ['rgba(160,185,192,.85)', 'rgba(90,110,120,.7)'],
  },
};

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mixHex = (a, b, k) => {
  if (a.startsWith('rgba')) return k < 0.5 ? a : b;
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

/* ---------- Isometric drawing helpers ---------- */
const NS = 'http://www.w3.org/2000/svg';
const P = (x, y, z = 0) => [500 + (x - y) * 0.866, 400 + (x + y) * 0.5 - z];
const fmt = (p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
const pts = (list) => list.map((p) => fmt(P(...p))).join(' ');
function node(parent, tag, attrs = {}) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  parent && parent.appendChild(n);
  return n;
}
const poly = (parent, cls, list) => node(parent, 'polygon', { class: cls, points: pts(list) });
function box(parent, b, cls = ['f-top', 'f-left', 'f-right']) {
  const { x0, x1, y0, y1, z0 = 0, z1 } = b;
  const g = node(parent, 'g');
  poly(g, cls[1], [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]]);
  poly(g, cls[2], [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]]);
  poly(g, cls[0], [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]);
  return g;
}
const pathD = (list) => 'M' + list.map((p) => fmt(P(...p))).join('L');
// An ellipse lying on a vertical face: 'y' faces (constant y) or 'x' faces.
function faceMatrix(face, c, r) {
  const [sx, sy] = P(...c);
  return face === 'y'
    ? `matrix(${0.866 * r} ${0.5 * r} 0 ${r} ${sx.toFixed(1)} ${sy.toFixed(1)})`
    : `matrix(${0.866 * r} ${-0.5 * r} 0 ${r} ${sx.toFixed(1)} ${sy.toFixed(1)})`;
}
// Convex hull (monotone chain) for shadows
function hull(points) {
  const p = points.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (const q of p.reverse()) { while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}

// House geometry
const H = { x0: -190, x1: -30, y0: -170, y1: -30, wall: 110, ridgeY: -100, ridgeZ: 180 };
const roofZ = (y) => H.ridgeZ - Math.abs(y - H.ridgeY) * ((H.ridgeZ - H.wall) / (H.y1 - H.ridgeY));

// Things that cast shadows: box footprints and heights
const CASTERS = [
  { x0: H.x0, x1: H.x1, y0: H.y0, y1: H.y1, h: 150 },
  { x0: 40, x1: 80, y0: -140, y1: -105, h: 105 },     // battery
  { x0: -150, x1: -110, y0: -12, y1: 24, h: 40 },     // heat pump
  { x0: 60, x1: 170, y0: 12, y1: 72, h: 44 },         // car
  { x0: 14, x1: 26, y0: 54, y1: 66, h: 44 },          // charger
  { x0: 177, x1: 183, y0: -183, y1: -177, h: 200 },   // pole
];

// Energy paths (world coordinates). Drawn in the direction of "positive" flow.
const ROUTES = {
  solar:   [[-70, -68, roofZ(-68) + 2], [-30, -68, roofZ(-68) + 2], [-30, -68, 62]],
  battery: [[-30, -84, 44], [34, -84, 44], [34, -84, 64], [34, -112, 64]],
  ev:      [[-30, -70, 30], [-30, -70, 4], [20, -70, 4], [20, 54, 4], [20, 60, 30], [60, 46, 22]],
  heat:    [[-30, -56, 30], [-30, -56, 4], [-30, 8, 4], [-104, 8, 4]],
};

const BACK_SHRUBS = [[-208, -120, 16], [-200, -190, 12], [120, -205, 12]];
const FRONT_SHRUBS = [[-185, 40, 13], [195, -110, 12], [205, 150, 15], [-60, 200, 11]];
function shrubs(parent, list) {
  list.forEach(([x, y, r]) => {
    const [sx, sy] = P(x, y, r * 0.9);
    const [gx, gy] = P(x, y, 0);
    node(parent, 'ellipse', { class: 'shadow', cx: gx.toFixed(1), cy: gy.toFixed(1), rx: r * 1.1, ry: r * 0.5, opacity: 0.12 });
    node(parent, 'circle', { class: 'shrub', cx: sx.toFixed(1), cy: sy.toFixed(1), r });
    node(parent, 'circle', { class: 'shrub-hi', cx: (sx - r * 0.3).toFixed(1), cy: (sy - r * 0.35).toFixed(1), r: r * 0.45 });
  });
}

function buildScene(svg) {
  svg.textContent = '';
  const defs = node(svg, 'defs');
  defs.innerHTML = `
    <linearGradient id="sheen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9ED3D7" stop-opacity=".35"/><stop offset=".5" stop-color="#9ED3D7" stop-opacity="0"/><stop offset="1" stop-color="#9ED3D7" stop-opacity=".12"/></linearGradient>
    <radialGradient id="sunglow"><stop offset="0" stop-color="#F7C978" stop-opacity=".55"/><stop offset="1" stop-color="#F7C978" stop-opacity="0"/></radialGradient>
    <radialGradient id="winglow"><stop offset="0" stop-color="#FFD58A" stop-opacity=".5"/><stop offset="1" stop-color="#FFD58A" stop-opacity="0"/></radialGradient>
    <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6"/></filter>`;
  const R = {};

  /* Sky */
  const sky = node(svg, 'g');
  R.stars = node(sky, 'g', { class: 'fade' });
  for (let i = 0; i < 46; i++) {
    node(R.stars, 'circle', {
      class: 'star', cx: ((Math.sin(i * 91.7) * 0.5 + 0.5) * 980).toFixed(1), cy: ((Math.sin(i * 47.3) * 0.5 + 0.5) * 260).toFixed(1),
      r: i % 3 === 0 ? 1.6 : 1, opacity: (0.35 + (i % 5) / 10).toFixed(2),
    });
  }
  R.sun = node(sky, 'g', { class: 'fade' });
  node(R.sun, 'circle', { r: 70, fill: 'url(#sunglow)' });
  node(R.sun, 'circle', { class: 'sun', r: 26 });
  R.moon = node(sky, 'g', { class: 'fade' });
  node(R.moon, 'circle', { class: 'moon', r: 18 });
  node(R.moon, 'circle', { r: 16, cx: 8, cy: -5, fill: 'var(--moon-cut)' });
  R.clouds = node(sky, 'g', { class: 'clouds' });
  [[230, 120, 1], [640, 80, 0.8], [820, 170, 0.65]].forEach(([x, y, s]) => {
    const c = node(R.clouds, 'g', { transform: `translate(${x} ${y}) scale(${s})` });
    node(c, 'path', { class: 'cloud', d: 'M-70 18h140a26 26 0 0 0-12-48 38 38 0 0 0-72-10 30 30 0 0 0-56 18 22 22 0 0 0 0 40z' });
  });

  /* Platform */
  const plat = node(svg, 'g');
  box(plat, { x0: -220, x1: 220, y0: -220, y1: 220, z0: -24, z1: 0 }, ['g-top', 'g-left', 'g-right']);
  poly(plat, 'pave', [[30, 0, 0], [205, 0, 0], [205, 92, 0], [30, 92, 0]]);          // driveway
  poly(plat, 'pave', [[-118, -30, 0], [-104, -30, 0], [-104, 205, 0], [-118, 205, 0]]); // path to door

  /* Shadows */
  R.shadows = node(svg, 'g', { class: 'shadows', filter: 'url(#soft)' });
  R.shadowEls = CASTERS.map(() => node(R.shadows, 'polygon', { class: 'shadow' }));

  /* Ground conduits + flows (drawn under the objects they run into) */
  const ground = node(svg, 'g');
  R.flows = {};
  const makeFlow = (parent, key, d, cls) => {
    node(parent, 'path', { class: 'track', d });
    const glow = node(parent, 'path', { class: `flow-glow ${cls}`, d });
    const path = node(parent, 'path', { class: `flow ${cls}`, d });
    const marker = node(parent, 'g', { class: `flow-mark m-${cls}` });
    node(marker, 'circle', { r: 9 });
    node(marker, 'path', { d: 'M-3 -4.5 2.5 0-3 4.5' });
    R.flows[key] = { path, glow, marker, offset: 0, len: 0, d };
  };
  makeFlow(ground, 'ev', pathD(ROUTES.ev), 'c-load');
  makeFlow(ground, 'heat', pathD(ROUTES.heat), 'c-load');

  shrubs(svg, BACK_SHRUBS); // behind the house

  /* House */
  const house = node(svg, 'g');
  const { x0, x1, y0, y1, wall, ridgeY, ridgeZ } = H;
  poly(house, 'roof-side', [[x0 - 6, ridgeY, ridgeZ + 2], [x1 + 6, ridgeY, ridgeZ + 2], [x1 + 6, y0 - 8, wall - 6], [x0 - 6, y0 - 8, wall - 6]]); // back slope
  poly(house, 'f-left', [[x0, y1, 0], [x1, y1, 0], [x1, y1, wall], [x0, y1, wall]]);
  poly(house, 'f-right', [[x1, y0, 0], [x1, y1, 0], [x1, y1, wall], [x1, ridgeY, ridgeZ], [x1, y0, wall]]);
  // plinth line
  poly(house, 'f-right plinth', [[x1, y0, 0], [x1, y1, 0], [x1, y1, 8], [x1, y0, 8]]);
  poly(house, 'f-left plinth', [[x0, y1, 0], [x1, y1, 0], [x1, y1, 8], [x0, y1, 8]]);
  // windows + door (left face y = y1)
  R.windows = [];
  const winY = (xa, xb, za, zb) => {
    const w = poly(house, 'window', [[xa, y1, za], [xb, y1, za], [xb, y1, zb], [xa, y1, zb]]);
    node(house, 'path', { class: 'mullion', d: pathD([[(xa + xb) / 2, y1, za], [(xa + xb) / 2, y1, zb]]) });
    R.windows.push(w);
  };
  winY(-178, -146, 46, 84);
  winY(-82, -50, 46, 84);
  poly(house, 'door', [[-124, y1, 0], [-98, y1, 0], [-98, y1, 72], [-124, y1, 72]]);
  // window on right face (x = x1)
  const wr = poly(house, 'window', [[x1, -160, 46], [x1, -128, 46], [x1, -128, 84], [x1, -160, 84]]);
  R.windows.push(wr);
  // electrical panel (where every path meets)
  poly(house, 'hub', [[x1, -92, 28], [x1, -48, 28], [x1, -48, 64], [x1, -92, 64]]);
  node(house, 'circle', { class: 'hub-core', cx: P(x1, -70, 46)[0].toFixed(1), cy: P(x1, -70, 46)[1].toFixed(1), r: 4 });
  // front roof slope + fascia
  poly(house, 'roof', [[x0 - 6, ridgeY, ridgeZ + 2], [x1 + 6, ridgeY, ridgeZ + 2], [x1 + 6, y1 + 8, wall - 6], [x0 - 6, y1 + 8, wall - 6]]);
  poly(house, 'roof-side', [[x0 - 6, y1 + 8, wall - 6], [x1 + 6, y1 + 8, wall - 6], [x1 + 6, y1 + 8, wall - 12], [x0 - 6, y1 + 8, wall - 12]]);
  poly(house, 'roof-side', [[x1 + 6, y1 + 8, wall - 6], [x1 + 6, ridgeY, ridgeZ + 2], [x1 + 6, ridgeY, ridgeZ - 4], [x1 + 6, y1 + 8, wall - 12]]);
  poly(house, 'roof-side', [[x1 + 6, ridgeY, ridgeZ + 2], [x1 + 6, y0 - 8, wall - 6], [x1 + 6, y0 - 8, wall - 12], [x1 + 6, ridgeY, ridgeZ - 4]]);
  // concept solar panels on the front slope (2 rows × 4)
  const panels = node(house, 'g', { class: 'panels' });
  const rows = [[-94, -71], [-67, -44]];
  for (const [ya, yb] of rows) {
    for (let i = 0; i < 4; i++) {
      const xa = -176 + i * 31, xb = xa + 28;
      const q = [[xa, ya, roofZ(ya) + 3], [xb, ya, roofZ(ya) + 3], [xb, yb, roofZ(yb) + 3], [xa, yb, roofZ(yb) + 3]];
      poly(panels, 'panel', q);
      const ym = (ya + yb) / 2;
      node(panels, 'path', { class: 'panel-line', d: pathD([[xa, ym, roofZ(ym) + 3], [xb, ym, roofZ(ym) + 3]]) + 'M' + fmt(P((xa + xb) / 2, ya, roofZ(ya) + 3)) + 'L' + fmt(P((xa + xb) / 2, yb, roofZ(yb) + 3)) });
      poly(panels, 'panel-sheen', q);
    }
  }
  R.panelGlow = poly(panels, 'panel-glow', [[-176, -94, roofZ(-94) + 3], [-55, -94, roofZ(-94) + 3], [-55, -44, roofZ(-44) + 3], [-176, -44, roofZ(-44) + 3]]);
  // window light spill
  R.spill = node(house, 'g', { class: 'spill fade' });
  [[-162, 0], [-66, 0]].forEach(([x]) => {
    const [sx, sy] = P(x, -6, 0);
    node(R.spill, 'ellipse', { cx: sx.toFixed(1), cy: sy.toFixed(1), rx: 46, ry: 18, fill: 'url(#winglow)' });
  });

  /* Battery conduit runs along the wall, in front of the house, behind the battery */
  makeFlow(node(svg, 'g'), 'battery', pathD(ROUTES.battery), 'c-batt');

  /* Battery (concept) */
  R.battery = node(svg, 'g', { class: 'battery' });
  box(R.battery, { x0: 38, x1: 82, y0: -142, y1: -103, z1: 4 }, ['f-top', 'f-left', 'f-right']); // plinth
  box(R.battery, { x0: 40, x1: 80, y0: -140, y1: -105, z0: 4, z1: 105 }, ['batt-t', 'batt-l', 'batt-r']);
  R.leds = [];
  for (let i = 0; i < 5; i++) {
    const za = 22 + i * 15, zb = za + 10;
    poly(R.battery, 'led-bg', [[55, -105, za], [65, -105, za], [65, -105, zb], [55, -105, zb]]);
    R.leds.push(poly(R.battery, 'led', [[55, -105, za], [65, -105, za], [65, -105, zb], [55, -105, zb]]));
  }

  /* Grid pole + wire */
  R.grid = node(svg, 'g', { class: 'gridpole' });
  node(R.grid, 'path', { class: 'pole', d: pathD([[180, -180, 0], [180, -180, 200]]) });
  node(R.grid, 'path', { class: 'pole', d: pathD([[160, -160, 188], [200, -200, 188]]) });
  const a = P(160, -160, 188), b = P(H.x1, -122, 132);
  const c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 34];
  const wireD = `M${fmt(a)}Q${fmt(c)} ${fmt(b)}`;
  node(R.grid, 'path', { class: 'wire', d: wireD });
  node(R.grid, 'path', { class: 'wire', d: `M${fmt(P(200, -200, 188))}Q${fmt([P(200, -200, 188)[0] + 60, P(200, -200, 188)[1] + 30])} ${fmt([1000, P(200, -200, 188)[1] + 20])}` });
  R.outageX = node(svg, 'g', { class: 'outage-x fade', transform: `translate(${fmt(P(180, -180, 150))})` });
  node(R.outageX, 'circle', { r: 13 });
  node(R.outageX, 'path', { d: 'M-4.5 -4.5 4.5 4.5M4.5 -4.5-4.5 4.5' });

  /* Heat pump */
  R.heat = node(svg, 'g', { class: 'device' });
  box(R.heat, { x0: -150, x1: -110, y0: -12, y1: 24, z1: 40 });
  node(R.heat, 'ellipse', { class: 'grill', rx: 1, ry: 1, transform: faceMatrix('y', [-132, 24, 21], 14) });
  const fan = node(node(R.heat, 'g', { transform: faceMatrix('y', [-132, 24, 21], 14) }), 'g', { class: 'fan' });
  for (let i = 0; i < 3; i++) node(fan, 'path', { class: 'blade', d: 'M0 0C.2-.5.7-.9 0-.92-.5-.6-.3-.2 0 0z', transform: `rotate(${i * 120})` });
  R.fan = fan;
  [[-118, 24, 30]].forEach((p) => node(R.heat, 'path', { class: 'vent', d: pathD([[-120, 24, 34], [-114, 24, 34]]) }));

  /* EV charger + car */
  R.ev = node(svg, 'g', { class: 'device' });
  box(R.ev, { x0: 14, x1: 26, y0: 54, y1: 66, z1: 44 });
  poly(R.ev, 'charger-screen', [[16, 66, 30], [24, 66, 30], [24, 66, 38], [16, 66, 38]]);
  const car = node(R.ev, 'g', { class: 'car' });
  box(car, { x0: 60, x1: 170, y0: 12, y1: 72, z0: 8, z1: 30 }, ['car-t', 'car-l', 'car-r']);
  box(car, { x0: 84, x1: 142, y0: 17, y1: 67, z0: 30, z1: 50 }, ['car-t', 'glass', 'glass']);
  [[80, 72, 11], [150, 72, 11]].forEach((p) => {
    node(car, 'ellipse', { class: 'wheel', rx: 1, ry: 1, transform: faceMatrix('y', p, 11) });
    node(car, 'ellipse', { class: 'hubcap', rx: 1, ry: 1, transform: faceMatrix('y', p, 4.5) });
  });
  poly(car, 'lamp', [[170, 18, 20], [170, 28, 20], [170, 28, 25], [170, 18, 25]]);
  poly(car, 'lamp', [[170, 56, 20], [170, 66, 20], [170, 66, 25], [170, 56, 25]]);
  R.carLight = node(car, 'circle', { class: 'charge-dot fade', cx: P(113, 42, 51)[0].toFixed(1), cy: P(113, 42, 51)[1].toFixed(1), r: 4 });

  /* Shrubs in front of everything else */
  shrubs(svg, FRONT_SHRUBS);

  /* Overhead flows: solar down the gable, grid along the wire */
  const top = node(svg, 'g');
  makeFlow(top, 'solar', pathD(ROUTES.solar), 'c-solar');
  makeFlow(top, 'grid', wireD, 'c-grid');
  top.querySelectorAll('.track')[1].remove(); // the wire is its own track

  /* Labels */
  const tags = node(svg, 'g');
  const tag = (anchor, name, sub) => {
    const g = node(tags, 'g', { class: 'tag' });
    const [ax, ay] = P(...anchor);
    g.dataset.at = `translate(${ax.toFixed(1)} ${ay.toFixed(1)})`;
    g.setAttribute('transform', g.dataset.at);
    const rect = node(g, 'rect', { rx: 11 });
    const t1 = node(g, 'text', { 'text-anchor': 'middle' });
    const t2 = node(g, 'text', { class: 'tag-sub', 'text-anchor': 'middle' });
    const o = { g, rect, t1, t2, key: '' };
    setTag(o, name, sub);
    return o;
  };
  R.tags = {
    solar: tag([-176, -60, 178], 'Solar', 'CONCEPT'),
    battery: tag([60, -122, 150], 'Battery', 'CONCEPT'),
    grid: tag([130, -190, 236], 'Grid', ''),
    heat: tag([-130, 6, 84], 'Heat pump', ''),
    ev: tag([222, -12, 34], 'EV charging', ''),
  };
  R.tagDefaults = { heat: 'Heat pump', ev: 'EV charging', grid: 'Grid' };
  return R;
}

function setTag(o, name, sub = '', warn = false) {
  const key = `${name}|${sub}|${warn}`;
  if (o.key === key) return;
  o.key = key;
  o.t1.textContent = name;
  o.t2.textContent = sub;
  const w = Math.max(name.length * 7.9, sub.length * 7.4) + 24;
  const h = sub ? 38 : 24;
  o.rect.setAttribute('x', (-w / 2).toFixed(1));
  o.rect.setAttribute('y', String(-h));
  o.rect.setAttribute('width', w.toFixed(1));
  o.rect.setAttribute('height', String(h));
  o.rect.setAttribute('rx', sub ? '12' : '12');
  o.t1.setAttribute('y', sub ? String(-h + 16) : '-7.5');
  o.t2.setAttribute('y', String(-8));
  o.g.classList.toggle('warn', warn);
}

export function initEnergyDemo(root) {
  if (!root) return;
  const $ = (s) => root.querySelector(s);
  const svg = $('[data-scene]');
  const stage = root.querySelector('.demo-stage');
  const R = buildScene(svg);
  const el = {
    banner: $('[data-scene-banner]'),
    rSolar: $('[data-r-solar]'), rHome: $('[data-r-home]'), rBatt: $('[data-r-batt]'), rBattSub: $('[data-r-batt-sub]'),
    rGrid: $('[data-r-grid]'), rGridSub: $('[data-r-grid-sub]'),
    time: $('[data-time]'), timeOut: $('[data-time-out]'), play: $('[data-play]'),
    caption: $('[data-caption]'), gridState: $('[data-grid-state]'),
    cloudBtn: $('[data-cloud]'), outageBtn: $('[data-outage-toggle]'),
    loadEls: [...root.querySelectorAll('[data-load]')],
  };
  Object.values(R.flows).forEach((f) => { f.len = f.path.getTotalLength(); });
  // Keep labels legible when the scene is drawn small (phones)
  new ResizeObserver(() => {
    const k = Math.min(2, Math.max(1, 620 / (svg.clientWidth || 620)));
    Object.values(R.tags).forEach((o) => o.g.setAttribute('transform', `${o.g.dataset.at} scale(${k.toFixed(3)})`));
  }).observe(svg);

  const st = {
    t: 13, cloud: false, outage: false, soc: 0.6,
    loads: { lights: false, fridge: true, heat: false, ev: false },
    playing: false,
    flow: { solar: 0, battery: 0, grid: 0, ev: 0, heat: 0 },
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
    const dark = st.outage && shed && avail <= 0.01 && solar < 0.05;
    return { solar, load, batt, grid, shed, day, dark };
  }

  function caption(m) {
    const night = m.day < 0.02;
    if (st.outage) {
      if (m.dark) return 'Grid is down and the battery is empty. Only sunrise will bring power back.';
      if (m.shed) return 'Grid is down. The battery can’t carry everything, so heavy loads like EV charging and heating pause to keep essentials running.';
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

  let matKey = '';
  let lastT = -1, lastCloud = null;
  let lastCaption = '';
  let shedKey = '';
  function render(m) {
    const theme = prefs.get('theme');
    const dl = Math.min(1, Math.max(0, m.day * 2.4 + (st.t > 5.5 && st.t < 20 ? 0.12 : 0)));
    const key = `${theme}|${dl.toFixed(2)}|${st.cloud}`;
    if (key !== matKey) {
      matKey = key;
      const night = 1 - dl * (st.cloud ? 0.85 : 1);
      for (const [name, [d, n]] of Object.entries(MAT[theme])) svg.style.setProperty(`--${name}`, mixHex(d, n, night));
      const [top, bot] = skyAt(st.t, theme);
      const cTop = st.cloud ? mixHex(top.startsWith('#') ? top : '#000000', '#8a9aa3', 0) : top;
      stage.style.setProperty('--scene-sky', `linear-gradient(180deg, ${cTop}, ${bot})`);
      svg.style.setProperty('--moon-cut', top);
      svg.style.setProperty('--tag-bg', theme === 'dark' ? '#EDF4F4' : '#0D1315');
      svg.style.setProperty('--tag-ink', theme === 'dark' ? '#0D1315' : '#EDF4F4');
      svg.style.setProperty('--tag-sub', theme === 'dark' ? '#307C82' : '#62AEB3');
    }

    if (st.t !== lastT || st.cloud !== lastCloud) {
      lastT = st.t; lastCloud = st.cloud;
      // Sun & moon arcs
      const sunP = (st.t - 6) / 13;
      const sx = 90 + sunP * 820;
      const sy = 300 - Math.sin(Math.PI * Math.min(1, Math.max(0, sunP))) * 230;
      R.sun.setAttribute('transform', `translate(${sx.toFixed(1)} ${sy.toFixed(1)})`);
      R.sun.style.opacity = sunP > -0.02 && sunP < 1.02 ? (st.cloud ? '0.55' : '1') : '0';
      const mt = st.t < 12 ? st.t + 24 : st.t;
      const moonP = (mt - 19) / 10;
      R.moon.setAttribute('transform', `translate(${(110 + moonP * 780).toFixed(1)} ${(280 - Math.sin(Math.PI * Math.min(1, Math.max(0, moonP))) * 200).toFixed(1)})`);
      R.moon.style.opacity = moonP > 0 && moonP < 1 ? '1' : '0';
      R.stars.style.opacity = String(Math.max(0, 1 - m.day * 4) * (st.cloud ? 0.3 : 1));

      // Shadows follow the sun; they fade at night and under cloud
      const p = Math.min(1, Math.max(0, sunP));
      const elev = Math.max(0.18, Math.sin(Math.PI * p));
      const len = Math.min(1.3, 0.32 / elev);
      const s = 1 - 2 * p; // +1 morning (sun left → shadows right), -1 evening
      const dx = (s * 0.75 + 0.45) * len, dy = (-s * 0.75 + 0.45) * len;
      CASTERS.forEach((cst, i) => {
        const base = [[cst.x0, cst.y0], [cst.x1, cst.y0], [cst.x1, cst.y1], [cst.x0, cst.y1]];
        const all = base.flatMap(([x, y]) => [P(x, y, 0), P(x + dx * cst.h, y + dy * cst.h, 0)]);
        R.shadowEls[i].setAttribute('points', hull(all).map(fmt).join(' '));
      });
      R.shadows.style.opacity = String((m.day > 0.02 ? 0.16 : 0.05) * (st.cloud ? 0.4 : 1));
    }

    R.clouds.classList.toggle('is-off', !st.cloud);
    R.panelGlow.style.opacity = String(Math.min(1, m.solar / SYSTEM.pvPeak) * 0.5);

    // Lights: windows glow when lights are on and the home has power
    const lit = st.loads.lights && !m.dark;
    R.windows.forEach((w) => w.classList.toggle('lit', lit));
    R.spill.style.opacity = lit && m.day < 0.3 ? '1' : '0';

    // Battery LEDs show charge; the active segment breathes while charging/supplying
    const segs = Math.ceil(st.soc * 5 - 0.001);
    R.leds.forEach((l, i) => {
      l.classList.toggle('on', i < segs);
      l.classList.toggle('low', segs <= 1);
      l.classList.toggle('pulse', i === segs - 1 && Math.abs(m.batt) > 0.05);
    });
    R.battery.classList.toggle('is-charging', m.batt > 0.05);
    R.battery.classList.toggle('is-supplying', m.batt < -0.05);

    // Loads
    const heatOn = st.loads.heat, evOn = st.loads.ev;
    const heatPaused = heatOn && m.shed, evPaused = evOn && m.shed;
    R.fan.classList.toggle('spin', heatOn && !heatPaused && !m.dark);
    R.heat.classList.toggle('is-paused', heatPaused);
    R.heat.classList.toggle('is-off', !heatOn);
    R.ev.classList.toggle('is-paused', evPaused);
    R.ev.classList.toggle('is-off', !evOn);
    R.carLight.style.opacity = evOn && !evPaused ? '1' : '0';
    setTag(R.tags.heat, heatPaused ? 'Heat pump · Paused' : 'Heat pump', '', heatPaused);
    setTag(R.tags.ev, evPaused ? 'EV · Paused' : evOn ? 'EV charging' : 'EV · Idle', '', evPaused);
    setTag(R.tags.grid, st.outage ? 'Grid · Outage' : 'Grid', '', st.outage);
    R.grid.classList.toggle('is-down', st.outage);
    R.outageX.style.opacity = st.outage ? '1' : '0';
    svg.classList.toggle('is-outage', st.outage);
    svg.classList.toggle('is-dark', m.dark);

    const banner = !st.outage ? '' : m.dark ? 'Grid outage · No power until sunrise' : m.shed ? 'Grid outage · Heavy loads paused' : m.batt < -0.05 ? 'Grid outage · Running on battery' : 'Grid outage · Running on solar';
    if (banner) el.banner.textContent = banner;
    el.banner.classList.toggle('is-on', !!banner);

    st.flow.solar = m.solar;
    st.flow.battery = m.batt;                       // + toward battery
    st.flow.grid = m.grid;                          // + toward home (import)
    st.flow.ev = evOn && !evPaused && !m.dark ? LOADS.ev : 0;
    st.flow.heat = heatOn && !heatPaused && !m.dark ? LOADS.heat : 0;

    el.rSolar.textContent = fmtKW(m.solar);
    el.rHome.textContent = fmtKW(m.load);
    el.rBatt.textContent = `${Math.round(st.soc * 100)}%`;
    el.rBattSub.textContent = m.batt > 0.05 ? `Charging ${fmtKW(m.batt)}` : m.batt < -0.05 ? `Supplying ${fmtKW(m.batt)}` : 'Idle';
    if (st.outage) { el.rGrid.textContent = 'Offline'; el.rGridSub.textContent = 'Outage'; }
    else {
      el.rGrid.textContent = fmtKW(m.grid);
      el.rGridSub.textContent = m.grid > 0.05 ? 'Importing' : m.grid < -0.05 ? 'Exporting' : 'Idle';
    }
    root.querySelector('.r-grid').classList.toggle('is-warn', st.outage);
    el.timeOut.textContent = fmtTime(st.t);
    el.time.value = st.t;
    el.time.style.setProperty('--fill', `${(st.t / 24) * 100}%`);
    el.time.setAttribute('aria-valuetext', fmtTime(st.t));
    el.gridState.textContent = st.outage ? 'Outage' : 'Connected';
    const sk = `${m.shed}|${Object.values(st.loads).join()}`;
    if (sk !== shedKey) {
      shedKey = sk;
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

  // Position each path's direction marker at its midpoint, pointing along the flow.
  function placeMarker(f, sign) {
    const at = f.len * 0.55;
    const p1 = f.path.getPointAtLength(Math.max(0, at - 2));
    const p2 = f.path.getPointAtLength(Math.min(f.len, at + 2));
    let ang = Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180 / Math.PI;
    if (sign < 0) ang += 180;
    const p = f.path.getPointAtLength(at);
    f.marker.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${ang.toFixed(1)})`);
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
    for (const [k, f] of Object.entries(R.flows)) {
      const v = st.flow[k];
      const mag = Math.abs(v);
      const on = mag > 0.05;
      const w = 3 + Math.min(6, mag * 1.0);
      f.path.style.opacity = on ? '1' : '0';
      f.glow.style.opacity = on ? '0.28' : '0';
      f.path.style.strokeWidth = w.toFixed(2);
      f.glow.style.strokeWidth = (w * 3).toFixed(2);
      f.marker.style.opacity = on ? '1' : '0';
      const sign = Math.sign(v) || 1;
      if (on && f.sign !== sign) { f.sign = sign; placeMarker(f, sign); }
      if (!reduced && on) {
        f.offset -= sign * (26 + mag * 12) * dt;
        f.path.style.strokeDashoffset = f.offset.toFixed(2);
      }
    }
    raf = visible && !document.hidden ? requestAnimationFrame(frame) : 0;
  }
  const kick = () => { if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(frame); } };

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }, { rootMargin: '100px' }).observe(root);
  document.addEventListener('visibilitychange', kick);
  prefs.on(() => { matKey = ''; render(compute()); kick(); });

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

  const loadBtns = el.loadEls;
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
