// Joule art studio: builds and renders the website's artwork with three.js.
// URL: ?scene=house&time=morning&w=2400&h=1350&ss=2&save=name
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const Q = new URLSearchParams(location.search);
const SCENE = Q.get('scene') || 'house';
const TIME = Q.get('time') || 'morning';
const OW = +(Q.get('w') || 1600), OH = +(Q.get('h') || 1000), SS = +(Q.get('ss') || 1);
const SAVE = Q.get('save');
if (Q.get('noshadow')) window.NOSHADOW = 1;
const log = (t) => { document.getElementById('log').textContent = t; };

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true });
renderer.setPixelRatio(1);
renderer.setSize(OW * SS, OH * SS, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = ['house','balcony'].includes(SCENE) ? THREE.VSMShadowMap : THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;

/* ---------------- helpers ---------------- */
const C = (h) => new THREE.Color(h);
function mat(color, o = {}) { return new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...o }); }
function physical(color, o = {}) { return new THREE.MeshPhysicalMaterial({ color, roughness: 0.4, ...o }); }
function add(mesh, parent = scene) { mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh; }
function rbox(w, h, d, m, r = 0.04, seg = 3) { return new THREE.Mesh(new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2, h / 2, d / 2) * 0.999), m); }
function box(w, h, d, m) { return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); }
function at(o, x, y, z) { o.position.set(x, y, z); return o; }
function canvasTex(w, h, draw, repeat = [1, 1]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 8;
  return t;
}
function rand(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const R = rand(7);

/* ---------------- textures ---------------- */
const timberTex = canvasTex(512, 512, (g, w, h) => {
  const r = rand(3);
  for (let x = 0; x < w; x += 32) {
    const l = 52 + r() * 10;
    g.fillStyle = `hsl(28, 38%, ${l}%)`; g.fillRect(x, 0, 32, h);
    for (let k = 0; k < 14; k++) { g.fillStyle = `hsla(26, 40%, ${l - 8}%, .25)`; g.fillRect(x + r() * 30, 0, 1 + r() * 2, h); }
    g.fillStyle = 'rgba(60,35,20,.55)'; g.fillRect(x + 30, 0, 2, h);
  }
}, [3, 1]);
const grassTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#A3B98E'; g.fillRect(0, 0, w, h);
  const r = rand(11);
  for (let i = 0; i < 9000; i++) { g.fillStyle = `hsla(${85 + r() * 20}, ${18 + r() * 12}%, ${52 + r() * 14}%, .35)`; g.fillRect(r() * w, r() * h, 2, 2); }
}, [6, 6]);
const cellTex = canvasTex(1024, 640, (g, w, h) => {
  g.fillStyle = '#16212C'; g.fillRect(0, 0, w, h);
  const cols = 10, rows = 6, cw = w / cols, ch = h / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const gr = g.createLinearGradient(i * cw, j * ch, (i + 1) * cw, (j + 1) * ch);
    gr.addColorStop(0, '#1E3346'); gr.addColorStop(1, '#122030');
    g.fillStyle = gr; g.fillRect(i * cw + 3, j * ch + 3, cw - 6, ch - 6);
    g.fillStyle = 'rgba(160,190,210,.18)';
    for (let b = 1; b < 4; b++) g.fillRect(i * cw + 3, j * ch + b * ch / 4, cw - 6, 1.5);
  }
});
const renderTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#F2EEE7'; g.fillRect(0, 0, w, h);
  const r = rand(5);
  for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(120,100,80,${r() * 0.05})`; g.fillRect(r() * w, r() * h, 2, 2); }
}, [3, 3]);
const deckTex = canvasTex(512, 512, (g, w, h) => {
  const r = rand(9);
  for (let y = 0; y < h; y += 26) { g.fillStyle = `hsl(30, 35%, ${60 + r() * 8}%)`; g.fillRect(0, y, w, 26); g.fillStyle = 'rgba(70,45,25,.45)'; g.fillRect(0, y + 24, w, 2); }
}, [2, 2]);

/* ---------------- materials ---------------- */
const M = {
  stone: mat('#E6E0D5', { roughness: 0.95 }),
  stoneDark: mat('#D3CBBE'),
  grass: mat('#E2E8D6', { map: grassTex, roughness: 1 }),
  wall: mat('#ffffff', { map: renderTex, roughness: 0.92 }),
  timber: mat('#ffffff', { map: timberTex, roughness: 0.8 }),
  roof: mat('#3B4346', { roughness: 0.55, metalness: 0.25 }),
  frame: mat('#2A3033', { roughness: 0.5, metalness: 0.3 }),
  glass: physical('#5E7A82', { roughness: 0.04, metalness: 0.1, envMapIntensity: 1.6, clearcoat: 1 }),
  railGlass: physical('#CFE3E5', { roughness: 0.02, transmission: 0.9, thickness: 0.05, transparent: true, opacity: 0.55, envMapIntensity: 1.2 }),
  interior: mat('#2D373B', { roughness: 1 }),
  deck: mat('#ffffff', { map: deckTex, roughness: 0.8 }),
  path: mat('#D8D1C4', { roughness: 0.95 }),
  alu: physical('#C9CED0', { metalness: 0.8, roughness: 0.3 }),
  cells: physical('#ffffff', { map: cellTex, roughness: 0.18, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 }),
  white: physical('#F4F5F2', { roughness: 0.35, clearcoat: 0.5 }),
  aqua: mat('#62AEB3', { emissive: C('#62AEB3'), emissiveIntensity: 1.2 }),
  leaf: [mat('#8FAE7E'), mat('#7FA171'), mat('#9DB78A'), mat('#86A878')],
  trunk: mat('#7A5B45'),
  pot: mat('#C9876A', { roughness: 0.8 }),
  cushion: mat('#E9E2D6'),
  dark: mat('#33393C', { roughness: 0.6 }),
  warmLight: mat('#FFD7A0', { emissive: C('#FFC27A'), emissiveIntensity: 0 }),
};

/* ---------------- reusable pieces ---------------- */
function windowUnit(w, h, { depth = 0.18, interiorLit = false, mullions = 1, transoms = 0 } = {}) {
  const g = new THREE.Group();
  const t = 0.07;
  add(at(box(w, t, depth, M.frame), 0, h / 2 - t / 2, 0), g);
  add(at(box(w, t, depth, M.frame), 0, -h / 2 + t / 2, 0), g);
  add(at(box(t, h, depth, M.frame), w / 2 - t / 2, 0, 0), g);
  add(at(box(t, h, depth, M.frame), -w / 2 + t / 2, 0, 0), g);
  for (let i = 1; i <= mullions; i++) add(at(box(0.05, h, depth * 0.8, M.frame), -w / 2 + (w * i) / (mullions + 1), 0, 0), g);
  for (let i = 1; i <= transoms; i++) add(at(box(w, 0.05, depth * 0.8, M.frame), 0, -h / 2 + (h * i) / (transoms + 1), 0), g);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w - t, h - t), M.glass);
  glass.position.z = 0.0; glass.receiveShadow = true; g.add(glass);
  const inner = new THREE.Mesh(new THREE.PlaneGeometry(w - t, h - t), interiorLit ? M.warmLight : M.interior);
  inner.position.z = -0.35; g.add(inner);
  g.userData.inner = inner; g.userData.glass = glass;
  return g;
}

function solarPanel(w = 1.13, h = 1.72) {
  const g = new THREE.Group();
  add(rbox(w, h, 0.04, M.alu, 0.015, 2), g);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.05, h - 0.05), M.cells);
  face.position.z = 0.0205; face.receiveShadow = true; g.add(face);
  return g;
}

function tree(x, z, s = 1, seed = 1) {
  const g = new THREE.Group();
  const r = rand(seed * 101);
  const th = 1.6 * s;
  add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.09 * s, 0.14 * s, th, 10), M.trunk), 0, th / 2, 0), g);
  const n = 7;
  for (let i = 0; i < n; i++) {
    const rad = (0.75 + r() * 0.5) * s;
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(rad, 4), M.leaf[Math.floor(r() * 4)]);
    const a = r() * Math.PI * 2, d = r() * 0.7 * s;
    m.position.set(Math.cos(a) * d, th + 0.5 * s + r() * 1.3 * s, Math.sin(a) * d);
    m.scale.y = 0.92;
    add(m, g);
  }
  g.position.set(x, 0, z);
  return g;
}

function shrub(x, z, s = 1, seed = 2) {
  const g = new THREE.Group(); const r = rand(seed * 37);
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry((0.32 + r() * 0.2) * s, 3), M.leaf[Math.floor(r() * 4)]);
    m.position.set((r() - 0.5) * 0.6 * s, (0.28 + r() * 0.15) * s, (r() - 0.5) * 0.6 * s); add(m, g);
  }
  g.position.set(x, 0, z); return g;
}

function plantPot(x, y, z, s = 1, seed = 3) {
  const g = new THREE.Group();
  add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.22 * s, 0.17 * s, 0.4 * s, 20), M.pot), 0, 0.2 * s, 0), g);
  const r = rand(seed);
  for (let i = 0; i < 5; i++) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry((0.18 + r() * 0.1) * s, 3), M.leaf[i % 4]);
    m.position.set((r() - 0.5) * 0.3 * s, (0.55 + r() * 0.35) * s, (r() - 0.5) * 0.3 * s); add(m, g);
  }
  g.position.set(x, y, z); return g;
}

function lounger(x, y, z, rot = 0) {
  const g = new THREE.Group();
  add(at(rbox(0.7, 0.12, 1.8, M.cushion, 0.05), 0, 0.32, 0), g);
  const back = add(at(rbox(0.7, 0.1, 0.75, M.cushion, 0.05), 0, 0.6, -0.78), g); back.rotation.x = -0.9;
  for (const [a, b] of [[-0.3, 0.8], [0.3, 0.8], [-0.3, -0.75], [0.3, -0.75]]) add(at(box(0.05, 0.26, 0.05, M.dark), a, 0.13, b), g);
  g.position.set(x, y, z); g.rotation.y = rot; return g;
}

function battery(w = 0.62, h = 1.0, d = 0.2) {
  const g = new THREE.Group();
  add(rbox(w, h, d, M.white, 0.06, 4), g);
  add(at(rbox(0.04, h * 0.55, 0.02, M.aqua, 0.01), w * 0.28, 0.05, d / 2 + 0.002), g);
  return g;
}

function bollard(x, z) {
  const g = new THREE.Group();
  add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.6, 14), M.dark), 0, 0.3, 0), g);
  const cap = add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.08, 14), M.warmLight), 0, 0.56, 0), g);
  g.position.set(x, 0, z); g.userData.cap = cap; return g;
}

/* ---------------- scenes ---------------- */
const lights = { lamps: [], windows: [] };

function buildHouse() {
  const root = new THREE.Group(); scene.add(root);
  // plinth
  add(at(rbox(26, 1.0, 18, M.stone, 0.45, 6), 0, -0.5, 0), root);
  add(at(rbox(25.2, 0.1, 17.2, M.grass, 0.4, 4), 0, 0.02, 0), root);

  // main volume (gable faces +z)
  const W = 7.6, D = 7.2, H = 5.4, RH = 2.6;
  const shape = new THREE.Shape([new THREE.Vector2(-W / 2, 0), new THREE.Vector2(W / 2, 0), new THREE.Vector2(W / 2, H), new THREE.Vector2(0, H + RH), new THREE.Vector2(-W / 2, H)]);
  const mainG = new THREE.ExtrudeGeometry(shape, { depth: D, bevelEnabled: false });
  mainG.translate(0, 0, -D / 2);
  const main = add(new THREE.Mesh(mainG, M.wall), root);
  main.position.set(-3.2, 0.07, -1.2);
  // roof planes with overhang
  const pitch = Math.atan2(RH, W / 2), slope = Math.hypot(W / 2, RH) + 0.55;
  for (const s of [-1, 1]) {
    const roof = new THREE.Group();
    add(at(box(slope, 0.18, D + 0.9, M.roof), 0, 0, 0), roof);
    for (let k = -D / 2; k <= D / 2 + 0.01; k += 0.45) add(at(box(slope, 0.05, 0.04, M.roof), 0, 0.11, k), roof);
    roof.rotation.z = s * -pitch;
    roof.position.set(main.position.x + s * (W / 4 + 0.12), 0.07 + H + RH / 2 + 0.05, main.position.z);
    root.add(roof);
  }
  // windows on gable front
  const fz = main.position.z + D / 2 + 0.02;
  const big = windowUnit(3.4, 2.5, { mullions: 2 }); big.position.set(main.position.x - 1.3, 1.4, fz); root.add(big);
  const up = windowUnit(2.2, 1.7, { mullions: 1 }); up.position.set(main.position.x, 4.1, fz); root.add(up);
  const gab = windowUnit(1.0, 0.9); gab.position.set(main.position.x, 6.3, fz); root.add(gab);
  const door = add(at(rbox(1.1, 2.3, 0.12, M.timber, 0.02), main.position.x + 2.3, 1.22, fz), root);
  add(at(box(0.04, 0.5, 0.06, M.alu), main.position.x + 1.95, 1.2, fz + 0.08), root);
  lights.windows.push(big, up, gab);
  // side windows (+x face)
  const sx = main.position.x + W / 2 + 0.02;
  const side = windowUnit(1.6, 1.6); side.rotation.y = Math.PI / 2; side.position.set(sx, 4.0, main.position.z - 1.2); root.add(side);
  lights.windows.push(side);

  // annex with roof terrace (timber clad)
  const AW = 5.6, AH = 3.3, AD = 6.6;
  const ax = main.position.x + W / 2 + AW / 2, az = main.position.z + 0.3;
  add(at(box(AW, AH, AD, M.timber), ax, 0.07 + AH / 2, az), root);
  add(at(box(AW + 0.15, 0.22, AD + 0.15, M.wall), ax, 0.07 + AH + 0.11, az), root);
  const slide = windowUnit(3.6, 2.4, { mullions: 1 }); slide.position.set(ax - 0.5, 1.3, az + AD / 2 + 0.02); root.add(slide);
  lights.windows.push(slide);
  // battery next to the sliding door
  const bat = battery(); bat.position.set(ax + 1.95, 1.25, az + AD / 2 + 0.11); root.add(bat);
  // terrace deck + glass railing + two plug-in panels
  const ty = 0.07 + AH + 0.22;
  add(at(box(AW - 0.3, 0.06, AD - 0.3, M.deck), ax, ty + 0.03, az), root);
  const railZ = az + AD / 2 - 0.12;
  add(at(box(AW - 0.2, 0.05, 0.06, M.frame), ax, ty + 1.05, railZ), root);
  add(at(box(AW - 0.2, 1.0, 0.02, M.railGlass), ax, ty + 0.55, railZ), root);
  add(at(box(0.06, 1.0, AD - 0.2, M.railGlass), ax + AW / 2 - 0.12, ty + 0.55, az), root);
  for (const px of [-1.3, 0.05]) {
    const p = solarPanel(1.13, 1.72); p.rotation.set(-Math.PI / 2 + 0.95, 0, 0);
    p.position.set(ax + px + 0.6, ty + 0.62, railZ + 0.3); root.add(p);
  }
  root.add(plantPot(ax + 2.2, ty + 0.06, az - 1.2, 1.2, 4));
  root.add(lounger(ax - 1.6, ty + 0.06, az - 1.4, 0.2));

  // patio + pergola left of the main house
  const px0 = main.position.x - W / 2 - 2.2, pz0 = main.position.z + 1.0;
  add(at(box(4.0, 0.12, 5.0, M.deck), px0, 0.13, pz0), root);
  for (const [a, b] of [[-1.8, -2.3], [1.8, -2.3], [-1.8, 2.3], [1.8, 2.3]]) add(at(box(0.14, 2.8, 0.14, M.timber), px0 + a, 1.5, pz0 + b), root);
  add(at(box(3.9, 0.16, 0.16, M.timber), px0, 2.95, pz0 - 2.3), root); add(at(box(3.9, 0.16, 0.16, M.timber), px0, 2.95, pz0 + 2.3), root);
  for (let k = -1.8; k <= 1.81; k += 0.3) add(at(box(0.07, 0.14, 4.9, M.timber), px0 + k, 3.1, pz0), root);
  root.add(lounger(px0 - 0.6, 0.19, pz0 + 0.2, 0.1));
  root.add(lounger(px0 + 0.7, 0.19, pz0 + 0.3, -0.1));

  // path of stepping stones from door to front edge
  for (let i = 0; i < 6; i++) add(at(rbox(1.1, 0.08, 0.6, M.path, 0.04), main.position.x + 2.3 + Math.sin(i * 0.7) * 0.25, 0.09, fz + 0.9 + i * 0.95), root);

  // planting
  root.add(tree(-10.2, -5.5, 1.35, 1));
  root.add(tree(9.8, -6.0, 1.1, 2));
  root.add(tree(10.6, 5.4, 0.85, 3));
  root.add(shrub(-6.2, 4.8, 1.2, 1), shrub(-7.4, 6.3, 0.9, 2), shrub(5.6, 5.8, 1, 3), shrub(-1.0, 3.4, 0.8, 4), shrub(3.6, 3.9, 0.9, 5));
  for (const [x, z] of [[-1.5, 6.8], [1.2, 6.8], [7.5, 4.6]]) { const b = bollard(x, z); root.add(b); lights.lamps.push(b.userData.cap); }
  return { target: new THREE.Vector3(0.4, 2.6, 0.2) };
}

function buildBalcony() {
  const root = new THREE.Group(); scene.add(root);
  // apartment facade section
  add(at(box(16, 12, 0.6, M.wall), 0, 3, -2.0), root);
  // balcony slab and soffit
  add(at(rbox(6.4, 0.28, 2.6, M.stone, 0.05), 0, 0.0, -0.4), root);
  add(at(box(6.4, 0.28, 2.6, M.stone), 0, 3.3, -0.4), root);
  // side walls of the loggia
  add(at(box(0.3, 3.3, 2.6, M.wall), -3.05, 1.65, -0.4), root);
  add(at(box(0.3, 3.3, 2.6, M.wall), 3.05, 1.65, -0.4), root);
  // sliding door
  const door = windowUnit(3.6, 2.6, { mullions: 1 }); door.position.set(-0.6, 1.45, -1.68); root.add(door);
  lights.windows.push(door);
  // timber cladding panel beside the door
  add(at(box(1.6, 3.0, 0.06, M.timber), 2.05, 1.6, -1.66), root);
  // railing: metal posts and top rail
  add(at(box(6.0, 0.06, 0.08, M.frame), 0, 1.15, 0.82), root);
  for (let x = -2.9; x <= 2.91; x += 0.12) add(at(box(0.025, 1.0, 0.025, M.frame), x, 0.62, 0.82), root);
  // plug-in panel hung on the railing, tilted out toward the sun
  const p = solarPanel(1.13, 1.72); p.rotation.set(-0.38, 0, Math.PI / 2); p.position.set(-0.3, 0.72, 1.06); root.add(p);
  // micro-inverter and cable to the outdoor socket
  const inv = add(at(rbox(0.32, 0.22, 0.08, M.alu, 0.02), 1.05, 0.55, 0.74), root);
  const socket = add(at(rbox(0.16, 0.16, 0.05, M.white, 0.02), 2.6, 0.55, -1.62), root);
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(1.2, 0.5, 0.72), new THREE.Vector3(1.6, 0.18, 0.4), new THREE.Vector3(2.4, 0.17, -0.8), new THREE.Vector3(2.6, 0.45, -1.58)]);
  add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.018, 8), M.dark), root);
  // furniture and plants
  const chair = new THREE.Group();
  add(at(rbox(0.6, 0.06, 0.55, M.timber, 0.02), 0, 0.48, 0), chair);
  const back = add(at(rbox(0.6, 0.5, 0.05, M.timber, 0.02), 0, 0.8, -0.28), chair); back.rotation.x = -0.12;
  for (const [a, b] of [[-0.26, 0.22], [0.26, 0.22], [-0.26, -0.24], [0.26, -0.24]]) add(at(box(0.04, 0.48, 0.04, M.dark), a, 0.24, b), chair);
  chair.position.set(1.7, 0.14, -0.6); chair.rotation.y = -0.5; root.add(chair);
  add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 24), M.white), 1.0, 0.82, -0.3), root);
  add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.66, 10), M.dark), 1.0, 0.47, -0.3), root);
  add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.09, 16), M.cushion), 1.05, 0.88, -0.25), root);
  root.add(plantPot(-2.5, 0.14, -0.9, 1.6, 8));
  root.add(plantPot(2.6, 0.14, 0.4, 1.0, 9));
  // neighbouring balconies hint

  add(at(rbox(6.4, 0.28, 2.6, M.stone, 0.05), 7.4, 0.0, -0.4), root);
  add(at(box(6.0, 0.06, 0.08, M.frame), 7.4, 1.15, 0.82), root);
  for (let x = 4.5; x <= 10.3; x += 0.12) add(at(box(0.025, 1.0, 0.025, M.frame), x, 0.62, 0.82), root);
  const d2 = windowUnit(3.6, 2.6, { mullions: 1 }); d2.position.set(7.0, 1.45, -1.68); root.add(d2); lights.windows.push(d2);
  return { target: new THREE.Vector3(0.2, 1.2, -0.2) };
}

function studioSweep(color = '#ECEFEE') {
  const g = new THREE.PlaneGeometry(40, 30, 1, 120);
  const pos = g.attributes.position;
  const r = 4, q = r * Math.PI / 2;
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getY(i) + 15; // 0..30
    let y, z;
    if (u < 10) { y = 0; z = 8 - u; }
    else if (u < 10 + q) { const a = (u - 10) / r; y = r - Math.cos(a) * r; z = -2 - Math.sin(a) * r; }
    else { y = r + (u - 10 - q); z = -2 - r; }
    pos.setY(i, y); pos.setZ(i, z);
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat(color, { roughness: 1 }));
  m.receiveShadow = true; scene.add(m);
}

function buildProduct(kind) {
  studioSweep(Q.get('bg') || '#EEF1F0');
  const root = new THREE.Group(); scene.add(root);
  if (kind === 'kit') {
    const p = solarPanel(1.13, 1.72); p.rotation.set(-0.42, -0.35, 0); p.position.set(-0.35, 0.86, 0); root.add(p);
    const leg = add(at(box(0.05, 1.0, 0.05, M.alu), -0.35, 0.5, -0.45), root); leg.rotation.x = 0.55;
    add(at(rbox(0.42, 0.28, 0.1, M.alu, 0.03), 0.75, 0.14, 0.45), root);
    for (let i = 0; i < 6; i++) add(at(box(0.36, 0.012, 0.02, M.alu), 0.75, 0.05 + i * 0.04, 0.51), root);
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0.6, 0.1, 0.45), new THREE.Vector3(0.2, 0.02, 0.7), new THREE.Vector3(0.9, 0.02, 1.0), new THREE.Vector3(1.4, 0.02, 0.7), new THREE.Vector3(1.2, 0.05, 0.3)]);
    add(new THREE.Mesh(new THREE.TubeGeometry(curve, 60, 0.016, 8), M.dark), root);
    add(at(rbox(0.09, 0.12, 0.06, M.white, 0.02), 1.2, 0.08, 0.28), root);
    return { target: new THREE.Vector3(0.2, 0.7, 0.2), dist: 7.2 };
  }
  if (kind === 'battery') {
    const b = battery(0.7, 1.25, 0.28); b.position.set(0, 0.7, 0); root.add(b);
    add(at(rbox(0.72, 0.05, 0.3, M.dark, 0.02), 0, 0.04, 0), root);
    root.add(plantPot(0.85, 0, 0.25, 1.3, 12));
    return { target: new THREE.Vector3(0.2, 0.7, 0), dist: 6.0 };
  }
  if (kind === 'hub') {
    // wall section with a small energy display
    add(at(box(5, 4, 0.1, M.wall), 0, 2.0, -0.4), root);
    const hub = add(at(rbox(0.42, 0.42, 0.06, M.white, 0.08, 5), 0, 1.45, -0.32), root);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.012, 12, 64, Math.PI * 1.4), M.aqua);
    ring.position.set(0, 1.45, -0.285); ring.rotation.z = -0.4; root.add(ring);
    add(at(new THREE.Mesh(new THREE.CircleGeometry(0.11, 48), mat('#1A2226', { roughness: 0.2 })), 0, 1.45, -0.286), root);
    add(at(rbox(1.1, 0.05, 0.25, M.timber, 0.02), 0.2, 0.95, -0.22), root);
    root.add(plantPot(0.5, 0.97, -0.25, 0.6, 14));
    return { target: new THREE.Vector3(0, 1.3, -0.3), dist: 4.4 };
  }
  if (kind === 'lamp') {
    add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.04, 40), M.dark), 0, 0.02, 0), root);
    const arc = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.03, 0), new THREE.Vector3(0.05, 0.9, 0), new THREE.Vector3(0.35, 1.45, 0), new THREE.Vector3(0.75, 1.35, 0)]);
    add(new THREE.Mesh(new THREE.TubeGeometry(arc, 60, 0.02, 10), M.dark), root);
    const shade = add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.26, 0.16, 48, 1, true), physical('#F4F1EA', { side: THREE.DoubleSide, roughness: 0.5 })), 0.78, 1.25, 0), root);
    const bulb = add(at(new THREE.Mesh(new THREE.CircleGeometry(0.24, 40), M.warmLight), 0.78, 1.17, 0), root); bulb.rotation.x = Math.PI / 2;
    lights.lamps.push(bulb);
    const pl = new THREE.PointLight('#FFC88A', 0, 4, 1.5); pl.position.set(0.78, 1.05, 0); scene.add(pl); lights.point = pl;
    add(at(rbox(0.9, 0.05, 0.6, M.timber, 0.02), 0.95, 0.55, 0.1), root);
    for (const [a, b] of [[0.6, -0.1], [1.3, -0.1], [0.6, 0.3], [1.3, 0.3]]) add(at(box(0.04, 0.53, 0.04, M.dark), a, 0.26, b), root);
    add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.09, 16), M.cushion), 1.1, 0.62, 0.15), root);
    return { target: new THREE.Vector3(0.5, 0.8, 0), dist: 5.6 };
  }
}

/* ---------------- lighting presets ---------------- */
const TIMES = {
  morning: { el: 24, az: -115, sun: '#FFE7CF', si: 4.4, sky: '#CFE2EA', gnd: '#E9DAC4', hi: 0.75, bg: ['#E3EEF1', '#F6EFE5'], lit: 0, exp: 1.05 },
  noon: { el: 60, az: -70, sun: '#FFF7EE', si: 4.6, sky: '#CFE3EC', gnd: '#E7E0D2', hi: 0.8, bg: ['#DCEBF0', '#F2F4F1'], lit: 0, exp: 1.0 },
  afternoon: { el: 32, az: 100, sun: '#FFE6C6', si: 4.4, sky: '#D2E2E8', gnd: '#EBDDC8', hi: 0.75, bg: ['#E2ECEE', '#F7EEE2'], lit: 0, exp: 1.02 },
  evening: { el: 10, az: 115, sun: '#FF9C5A', si: 2.6, sky: '#C9B2B3', gnd: '#8A7468', hi: 0.75, bg: ['#E7B392', '#F4D9C2'], lit: 1, exp: 1.08 },
  night: { el: 30, az: -30, sun: '#9DB5DA', si: 0.35, sky: '#2D405A', gnd: '#141C24', hi: 0.35, bg: ['#142231', '#22384B'], lit: 1.2, exp: 1.1 },
  studio: { el: 48, az: -35, sun: '#FFF4E6', si: 3.2, sky: '#EEF2F2', gnd: '#E6E1D8', hi: 1.35, bg: ['#EEF1F0', '#EEF1F0'], lit: 0, exp: 1.0 },
};

function setupLights(t, target) {
  const T = TIMES[t];
  renderer.toneMappingExposure = T.exp;
  const hemi = new THREE.HemisphereLight(T.sky, T.gnd, T.hi); scene.add(hemi);
  const sun = new THREE.DirectionalLight(T.sun, T.si);
  const el = THREE.MathUtils.degToRad(T.el), az = THREE.MathUtils.degToRad(T.az);
  const dist = 40;
  sun.position.set(target.x + Math.sin(az) * Math.cos(el) * dist, target.y + Math.sin(el) * dist, target.z + Math.cos(az) * Math.cos(el) * dist);
  sun.target.position.copy(target);
  sun.castShadow = !window.NOSHADOW;
  const s = SCENE === 'house' ? 16 : 6;
  Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 90 });
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.radius = SCENE === 'house' ? 5 : 9; sun.shadow.blurSamples = 24; sun.shadow.bias = -0.0004;
  scene.add(sun, sun.target);
  if (SCENE !== 'house' && SCENE !== 'balcony') { const fill = new THREE.DirectionalLight('#DCE9F0', 0.9); fill.position.set(6, 3, 8); scene.add(fill); }
  // lit windows and lamps
  M.warmLight.emissiveIntensity = T.lit * 2.2;
  if (T.lit) for (const w of lights.windows) w.userData.glass.material = M.warmLight;
  scene.environmentIntensity = { night: 0.1, evening: 0.3 }[t] ?? 0.55;
  if (lights.point) lights.point.intensity = Q.get('on') ? 2.5 : 0;
  if (Q.get('on')) M.warmLight.emissiveIntensity = 1.4;
  M.aqua.emissiveIntensity = t === 'night' || t === 'evening' ? 2.2 : 1.1;
  // background
  scene.background = canvasTex(4, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, T.bg[0]); gr.addColorStop(1, T.bg[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  scene.background.wrapS = scene.background.wrapT = THREE.ClampToEdgeWrapping;
  if (Q.get('alpha') !== '0' && SCENE === 'house' && !T.lit) scene.background = null;
  return T;
}

/* ---------------- camera ---------------- */
let built;
if (SCENE === 'house') built = buildHouse();
else if (SCENE === 'balcony') built = buildBalcony();
else built = buildProduct(SCENE);

const cam = new THREE.PerspectiveCamera(+(Q.get('fov') || (SCENE === 'house' ? 20 : 22)), OW / OH, 0.5, 200);
const yaw = THREE.MathUtils.degToRad(+(Q.get('yaw') ?? (SCENE === 'house' ? 28 : SCENE === 'balcony' ? 24 : 18)));
const pitchA = THREE.MathUtils.degToRad(+(Q.get('pitch') ?? (SCENE === 'house' ? 24 : SCENE === 'balcony' ? 12 : 14)));
const dist = +(Q.get('dist') || built.dist || (SCENE === 'house' ? 62 : 15));
const tgt = built.target.clone();
if (Q.get('ty')) tgt.y = +Q.get('ty');
if (Q.get('tx')) tgt.x = +Q.get('tx');
if (Q.get('tz')) tgt.z = +Q.get('tz');
cam.position.set(tgt.x + Math.sin(yaw) * Math.cos(pitchA) * dist, tgt.y + Math.sin(pitchA) * dist, tgt.z + Math.cos(yaw) * Math.cos(pitchA) * dist);
cam.lookAt(tgt);
if (SCENE === 'house' || SCENE === 'balcony') { cam.near = Math.max(0.1, dist - (SCENE === 'house' ? 22 : 6)); cam.far = dist + (SCENE === 'house' ? 26 : 10); } else { cam.near = 0.5; cam.far = 80; } cam.updateProjectionMatrix();

const T = setupLights(SCENE === 'house' || SCENE === 'balcony' ? TIME : (Q.get('time') || 'studio'), tgt);

/* ---------------- render ---------------- */
const composer = new EffectComposer(renderer);
composer.setPixelRatio(1); composer.setSize(OW * SS, OH * SS);
composer.addPass(new RenderPass(scene, cam));
const gtao = new GTAOPass(scene, cam, OW * SS, OH * SS);
gtao.updateGtaoMaterial({ radius: SCENE === 'house' ? 0.9 : 0.35, distanceExponent: 1.5, thickness: 1, scale: 1.0, samples: 16 });
gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
gtao.blendIntensity = 0.85;
if (!Q.get('noao') && (SCENE === 'house' || SCENE === 'balcony')) composer.addPass(gtao);
if (T.lit) composer.addPass(new UnrealBloomPass(new THREE.Vector2(OW * SS, OH * SS), 0.2, 0.5, 0.92));
composer.addPass(new OutputPass());

async function post(name, dataUrl) { await fetch(`/save/${name}`, { method: 'POST', body: dataUrl }); }

async function go() {
  log('rendering…');
  await new Promise((r) => setTimeout(r, 300));
  composer.render();
  if (SAVE) {
    await post(`${SAVE}.png`, renderer.domElement.toDataURL('image/png'));
    // depth pass: near = white, far/background = black
    const bg = scene.background; scene.background = C('#000');
    const R = SCENE === 'house' && !Q.get('tx') ? 18 : dist * 0.45;
    scene.overrideMaterial = new THREE.ShaderMaterial({
      uniforms: { n: { value: dist - R }, f: { value: dist + R } },
      vertexShader: 'varying float vz; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); vz = -mv.z; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform float n, f; varying float vz; void main(){ float d = clamp((f - vz) / (f - n), 0., 1.); gl_FragColor = vec4(vec3(d), 1.); }',
    });
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.render(scene, cam);
    await post(`${SAVE}-depth.png`, renderer.domElement.toDataURL('image/png'));
    scene.overrideMaterial = null; scene.background = bg; renderer.toneMapping = THREE.NeutralToneMapping;
    composer.render();
    log(`saved ${SAVE}`); document.title = 'done';
  } else { log(`${SCENE} · ${TIME}`); document.title = 'done'; }
}
go();
