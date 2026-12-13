// Riverside Quay: harbour houses, fish market, warehouses, piers, moored boats, cranes and a lighthouse.
import * as THREE from 'three/webgpu';
import * as K from '../props/kit.js';
import { Builder } from '../core/builder.js';
import { rng } from '../core/rng.js';
import { RIVER, height, roadInfo } from '../world/layout.js';
import { frontage, reserve, road } from './lots.js';
import { pitched, pyramid, strut, barrel, cargo, offRoad, tree, UP } from './outskirts-common.js';

const PI = Math.PI;
const bankTop = (x) => RIVER.z(x) + RIVER.half + RIVER.bank;
const flow = (x) => -Math.atan(13 * 0.011 * Math.cos(x * 0.011 + 0.6)); // yaw that lines local x up with the river

function lighthouse(B, ctx, scene, x, z) {
  B.push(x, 0, z);
  B.cyl('matte', '#9a968a', 3.6, 4.1, 0.9, [0, 0.45, 0], { seg: 16 });
  let y = 0.9, r0 = 2.7;
  for (let i = 0; i < 6; i++) {
    const r1 = r0 - 0.22;
    B.cyl('matte', i % 2 ? '#cc3b30' : '#f4f1ea', r1, r0, 2.4, [0, y + 1.2, 0], { seg: 16, ao: i < 1 });
    y += 2.4; r0 = r1;
  }
  K.door(B, 0, 2.55, { color: '#3d5a70' });
  for (const [h, a] of [[5, 0], [9.6, 2.2], [13.8, -1.8]]) { B.push(0, 0, 0, a); K.windowUnit(B, 0, h, 2.55 - h * 0.075, 0.5, 0.8, { mullion: false }); B.pop(); }
  B.cyl('matte', '#3f4248', 2.3, 2.1, 0.3, [0, y + 0.15, 0], { seg: 16 });
  for (let i = 0; i < 14; i++) { const t = (i / 14) * PI * 2; B.box('matte', '#3f4248', [0.09, 0.9, 0.09], [Math.cos(t) * 2.15, y + 0.75, Math.sin(t) * 2.15], { solid: false }); }
  B.cyl('matte', '#3f4248', 2.2, 2.2, 0.08, [0, y + 1.2, 0], { seg: 16, scale: [1, 0.4, 1] });
  B.cyl('glass', '#ffffff', 1.3, 1.3, 1.9, [0, y + 1.25, 0], { seg: 12, ao: false });
  B.cyl('bulb', '#fff2c8', 0.55, 0.55, 1.1, [0, y + 1.2, 0], { seg: 10, ao: false });
  for (let i = 0; i < 6; i++) { const t = (i / 6) * PI * 2; B.box('matte', '#3f4248', [0.1, 1.9, 0.1], [Math.cos(t) * 1.3, y + 1.25, Math.sin(t) * 1.3], { solid: false }); }
  B.cone('matte', '#cc3b30', 1.75, 1.3, [0, y + 2.85, 0], { seg: 12, ao: false });
  B.ball('matte', '#3f4248', 0.26, [0, y + 3.6, 0], { ao: false });
  B.pop();
  ctx.blob(x, z, 11, 11); ctx.clear(x, z, 5);
  ctx.pool(x, z + 3.5, 3.5);
  // turning beam, night only
  const mat = new THREE.MeshBasicMaterial({ color: '#ffe6ad', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  const cone = new THREE.ConeGeometry(2.6, 34, 14, 1, true).rotateZ(PI / 2).translate(17, 0, 0);
  const beam = new THREE.Group();
  beam.add(new THREE.Mesh(cone, mat), new THREE.Mesh(cone.clone().rotateY(PI), mat));
  beam.position.set(x, y + 1.2, z);
  scene.add(beam);
  return (t, night) => { beam.visible = night > 0.05; mat.opacity = 0.11 * night; beam.rotation.y = t * 0.9; };
}

function pier(B, ctx, x, { len = 14, w = 4.2, head = 9 } = {}) {
  const z0 = bankTop(x) + 1.8, z1 = z0 - len, wood = '#a87c50';
  B.box('wood', '#8a6440', [w + 0.2, 0.14, len], [x, 0.1, (z0 + z1) / 2], { r: 0, solid: false });
  for (let z = z1 + 0.3; z < z0; z += 0.62) B.box('wood', wood, [w, 0.08, 0.5], [x, 0.21, z], { r: 0, ao: false, solid: false });
  B.box('wood', '#8a6440', [head, 0.14, 3.2], [x, 0.14, z1 - 1.4], { solid: false });
  for (let k = -head / 2 + 0.35; k < head / 2; k += 0.62) B.box('wood', wood, [0.5, 0.08, 3.2], [x + k, 0.245, z1 - 1.4], { r: 0, ao: false, solid: false });
  const post = (px, pz, top = 0.85) => {
    B.cyl('wood', '#6d4a30', 0.2, 0.24, top + 5.8, [px, (top - 5.8) / 2, pz], { seg: 7, ao: false, solid: false });
    B.cyl('matte', '#e8dfc8', 0.23, 0.23, 0.12, [px, top - 0.14, pz], { seg: 7, ao: false, solid: false });
  };
  for (let z = z1; z <= z0 - 3; z += 3.2) for (const s of [-1, 1]) post(x + (s * w) / 2, z);
  for (const s of [-1, 1]) { post(x + (s * head) / 2, z1 - 2.8, 1.1); post(x + (s * head) / 2, z1, 0.85); }
  // rope rail down one side
  for (let z = z1; z < z0 - 3.5; z += 3.2) B.tube('matte', '#d9c9a0', [UP(x - w / 2, 0.75, z), UP(x - w / 2, 0.5, z + 1.6), UP(x - w / 2, 0.75, z + 3.2)], 0.035, { segs: 6, sides: 3, ao: false, solid: false });
  // steps down to a floating pontoon beside the head
  const px = x + head / 2 + 1.5, pz = z1 - 1.4;
  for (let i = 0; i < 10; i++) B.box('wood', '#8a6440', [1.3, 0.12, 0.55], [px - 0.2, -0.05 - i * 0.34, pz + 4.6 - i * 0.48], { r: 0, ao: false, solid: false });
  B.box('wood', '#b98a58', [2.6, 0.4, 3], [px - 0.2, RIVER.water + 0.12, pz - 0.2], { ao: false, solid: false });
  barrel(B, x - head / 2 + 0.7, z1 - 2, '#3f6f8a', 0.25);
  K.crate(B, x - head / 2 + 1.8, 0.25, z1 - 1.9, 0.4);
  // lamp at the end
  B.box('matte', '#3f4248', [0.12, 2.6, 0.12], [x + head / 2 - 0.5, 1.5, z1 - 2.5], { solid: false });
  B.box('bulb', '#fff0c8', [0.34, 0.42, 0.34], [x + head / 2 - 0.5, 2.95, z1 - 2.5], { ao: false, solid: false });
  pyramid(B, '#3f4248', 0.6, 0.3, 0.6, [x + head / 2 - 0.5, 3.16, z1 - 2.5], 'matte');
  ctx.pool(x + head / 2 - 1, z1 - 1.6, 3.4, 0.3);
  ctx.lamp(x + head / 2 - 0.5, 2.8, z1 - 2.3, '#ffc877', 30);
  ctx.clear(x, z0 - 1, 3.4);
  return { x, z1 };
}

// Boats are separate little meshes so they can bob.
function boat(lib, scene, x, z, ry, hull, kind, r) {
  const B = new Builder(lib, { cell: 0, ao: false });
  const L = kind === 'trawler' ? 8 : kind === 'sail' ? 6.4 : 4.2, W = L * 0.34;
  const deck = (k, y) => [[-L / 2 * k, -W / 2 * k], [L * 0.22 * k, -W / 2 * k], [L / 2 * k, 0], [L * 0.22 * k, W / 2 * k], [-L / 2 * k, W / 2 * k]].map(([a, b]) => [a, -b]);
  const slab = (color, k, y0, h) => {
    const s = new THREE.Shape(); deck(k).forEach(([a, b], i) => (i ? s.lineTo(a, b) : s.moveTo(a, b))); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-PI / 2);
    B.geo('matte', color, g.index ? g.toNonIndexed() : g, { at: [0, y0, 0] });
  };
  slab('#3a3f45', 0.88, -0.35, 0.4);
  slab(hull, 1, 0.02, 0.62);
  slab('#f4f1ea', 1.04, 0.62, 0.12);
  slab('#b98a58', 0.9, 0.7, 0.07);
  if (kind === 'trawler') {
    B.box('matte', '#f4f1ea', [2.4, 1.5, 1.9], [-1.4, 1.5, 0], { r: 0.14 });
    B.box('matte', hull, [2.8, 0.18, 2.2], [-1.4, 2.32, 0], { r: 0.06 });
    for (const s of [-1, 1]) B.box('interior', '#cfd6da', [1.6, 0.55, 0.05], [-1.3, 1.8, s * 0.97]);
    B.box('interior', '#cfd6da', [0.05, 0.55, 1.4], [-0.18, 1.8, 0]);
    B.cyl('matte', '#3a3f45', 0.22, 0.26, 1, [-2.2, 2.85, 0]);
    B.cyl('matte', '#d9d4c8', 0.07, 0.09, 3.4, [1.4, 2.4, 0]);
    strut(B, '#d9d4c8', [1.4, 3.6, 0], [3.6, 1.7, 0], 0.07);
    B.ball('matte', '#7f8f6a', 0.6, [2.2, 1, 0.3], { scale: [1, 0.55, 1] });
  } else if (kind === 'sail') {
    B.box('matte', '#f4f1ea', [1.8, 0.55, 1.3], [-0.8, 1.02, 0], { r: 0.12 });
    B.cyl('wood', '#b98a52', 0.07, 0.1, 6.4, [0.5, 3.9, 0], { seg: 7 });
    B.box('wood', '#b98a52', [2.8, 0.1, 0.1], [-0.9, 1.9, 0]);
    B.box('matte', r.pick(['#f4efe0', '#e8695c', '#e3b23c']), [2.6, 0.34, 0.3], [-0.9, 2.15, 0], { r: 0.14 });
    strut(B, '#4a4d52', [0.5, 7, 0], [3.1, 0.8, 0], 0.03);
    strut(B, '#4a4d52', [0.5, 7, 0], [-3, 0.8, 0], 0.03);
    B.box('matte', hull, [0.7, 0.35, 0.03], [0.15, 6.9, 0]);
  } else {
    for (const k of [-0.9, 0.3]) B.box('wood', '#c79b5e', [0.4, 0.1, W * 0.86], [k, 0.9, 0]);
    B.box('matte', '#3a3f45', [0.34, 0.6, 0.4], [-L / 2 - 0.1, 0.8, 0], { r: 0.08 });
    strut(B, '#b98a52', [-0.6, 0.98, -0.9], [1.4, 0.98, 0.5], 0.09);
  }
  for (const s of [-1, 1]) B.ball('matte', '#e8695c', 0.22, [-0.4, 0.42, s * (W / 2 + 0.12)], { detail: 0 });
  const g = B.build();
  g.position.set(x, RIVER.water, z); g.rotation.y = ry;
  scene.add(g);
  const phase = r() * 6;
  return (t) => { g.position.y = RIVER.water + Math.sin(t * 1.3 + phase) * 0.07; g.rotation.x = Math.sin(t * 0.9 + phase) * 0.03; };
}

// tall, narrow and painted; front faces +z (the road)
function harbourHouse(B, ctx, sign, lot, r, i) {
  const w = lot.w - 0.5, d = lot.d - 0.6, floors = 2 + (i % 3 === 1 ? 1 : 0) + (r() < 0.25 ? 1 : 0), H = floors * 2.6 + 0.4;
  const wall = ['#d9705c', '#3f8a9c', '#e3b23c', '#8fae78', '#e8e2d4', '#c77b8a', '#5b77a8', '#d9a06a'][i % 8];
  const roof = r.pick(['#3a4660', '#8c3b35', '#55596a', '#6d4a3a']);
  B.push(lot.x, 0, lot.z, lot.ry);
  B.box('matte', '#8b8176', [w + 0.2, 0.5, d + 0.2], [0, 0.25, 0]);
  B.box(i % 2 ? 'siding' : 'matte', wall, [w, H, d], [0, H / 2 + 0.2, 0], { r: 0.08 });
  if (i % 3 === 2) pitched(B, { y: H + 0.2, span: d, rise: 2.4, len: w, ry: PI / 2, wall, roof });
  else pitched(B, { y: H + 0.2, span: w, rise: 2.6, len: d, wall, roof });
  const zf = d / 2, shop = i % 2 === 0;
  K.door(B, -w / 2 + 1.2, zf, { color: r.pick(['#7a4a32', '#2f4a5a', '#f1ede2']) });
  if (shop) {
    K.windowUnit(B, 1, 1.6, zf, w - 3.4, 1.6, { rect: 'shopBack' });
    const c = r.pick(['#c9473d', '#3b7f9c', '#4f8a5b']), n = Math.floor((w - 2.4) / 0.55);
    for (let k = 0; k < n; k++) B.box('matte', k % 2 ? '#f3ead8' : c, [0.55, 0.1, 1.1], [1 - (n * 0.55) / 2 + 0.27 + k * 0.55, 2.75, zf + 0.5], { rx: 0.35, r: 0 });
  } else K.windowUnit(B, 1.3, 1.6, zf, 1.6, 1.3);
  for (let f = 1; f < floors; f++) {
    const y = f * 2.6 + 1.9;
    for (const x of [-w / 4, w / 4]) { K.windowUnit(B, x, y, zf, 1.1, 1.35); B.push(0, 0, 0, PI); K.windowUnit(B, x, y, zf, 1.1, 1.2); B.pop(); }
  }
  B.push(0, 0, 0, PI); K.door(B, w / 4, zf, { color: '#3d5a70' }); K.windowUnit(B, -w / 4, 1.7, zf, 1.2, 1.2); B.pop();
  if (i % 3 !== 2) K.windowUnit(B, 0, H + 1.25, zf + 0.02, 0.8, 0.8, { sill: false });
  for (const s of [-1, 1]) { B.push(0, 0, 0, (s * PI) / 2); K.windowUnit(B, 0, H - 1.4, w / 2, 1, 1.1); B.pop(); }
  if (i === 2) { sign(B, 'bait', 3.6, [0.6, 3.35, zf + 0.14]); }
  if (r() < 0.6) K.plant(B, w / 2 - 0.5, 0.1, zf + 0.6, 0.9);
  const lamp = B.world(-w / 2 + 2.15, 2.4, zf + 0.12), step = B.world(0, 0, zf + 1.3), rear = B.world(r.range(-2, 2), 0, -zf - 1.6);
  B.pop();
  B.box('bulb', '#fff0c8', [0.18, 0.28, 0.18], [lamp.x, lamp.y, lamp.z], { ao: false, solid: false });
  ctx.pool(step.x, step.z, 2.6);
  ctx.blob(lot.x, lot.z, w * 1.5, d * 1.5, lot.ry);
  if (height(rear.x, rear.z) < 0.1 && rear.z > bankTop(rear.x) + 1.5 && r() < 0.8) cargo(B, rear.x, rear.z, r);
}

function fishMarket(B, ctx, sign, x, z, r) {
  const W = 26, D = 8.4;
  reserve(ctx, x, z, W + 2, D + 1);
  B.push(x, 0, z);
  B.box('paving', '#b6b0a2', [W + 1.5, 0.12, D + 1], [0, 0.07, 0], { r: 0 });
  for (let i = -3; i <= 3; i++) for (const s of [-1, 1]) B.box('wood', '#5f7f8a', [0.26, 3.4, 0.26], [i * (W / 6.4), 1.7, (s * D) / 2 - s * 0.3]);
  pitched(B, { y: 3.5, span: D + 0.6, rise: 2.2, len: W, ry: PI / 2, wall: '#e8e2d4', roof: '#3f7f8a', mat: 'corrug', over: 0.6 });
  B.box('matte', '#e8e2d4', [W, 0.35, 0.2], [0, 3.4, D / 2 - 0.3], { ao: false });
  B.box('matte', '#e8e2d4', [W, 0.35, 0.2], [0, 3.4, -D / 2 + 0.3], { ao: false });
  for (let k = -W / 2; k < W / 2; k += 0.9) B.box('matte', Math.round(k / 0.9) % 2 ? '#f3ead8' : '#c9473d', [0.9, 0.55, 0.06], [k + 0.45, 3.05, D / 2 - 0.15], { r: 0, ao: false, solid: false });
  sign(B, 'market', 7, [0, 4.55, D / 2 + 0.75]);
  B.box('matte', '#1f4e79', [7.2, 1.9, 0.14], [0, 4.55, D / 2 + 0.66], { ao: false });
  for (let i = -2; i <= 2; i++) {
    const sx = i * 4.8, sz = i % 2 ? -0.8 : 1.1;
    B.box('wood', '#b98a58', [3, 0.85, 1.4], [sx, 0.55, sz]);
    B.box('matte', '#dfeef2', [2.8, 0.14, 1.25], [sx, 1.06, sz], { rx: 0.08, ao: false });
    for (let k = 0; k < 14; k++) {
      const fx = sx - 1.15 + (k % 7) * 0.38, fz = sz - 0.28 + Math.floor(k / 7) * 0.52;
      const c = r.pick(['#8fa6b8', '#d98a72', '#b8c4c9', '#c95f4a', '#6f8a9a']);
      B.ball('matte', c, 0.13, [fx, 1.18, fz], { detail: 0, scale: [0.8, 0.6, 1.9], ao: false, solid: false });
      B.box('matte', c, [0.18, 0.04, 0.1], [fx, 1.18, fz - 0.28], { r: 0, ao: false, solid: false });
    }
    B.box('bulb', '#fff0c8', [0.22, 0.16, 0.22], [sx, 3.05, sz], { ao: false, solid: false });
    B.box('matte', '#3f4248', [0.04, 1.6, 0.04], [sx, 3.9, sz], { solid: false });
  }
  for (let i = 0; i < 7; i++) K.crate(B, r.range(-W / 2 + 1, W / 2 - 1), 0.1, r.range(-D / 2 + 0.8, -D / 2 + 1.6), r(), r.pick(['#7f9aa8', '#a9783f', '#c9ced2']));
  B.pop();
  ctx.blob(x, z, W * 1.3, D * 1.6);
  for (const k of [-8, 0, 8]) ctx.pool(x + k, z + 2, 4.5, 0.24);
  ctx.lamp(x - 6, 2.8, z + 1, '#ffd9a0', 34); ctx.lamp(x + 6, 2.8, z + 1, '#ffd9a0', 34);
}

function warehouse(B, ctx, sign, lot, r, i) {
  const w = lot.w - 1, d = lot.d - 0.8, H = 5.6;
  const kind = i % 3;
  const wall = kind === 0 ? r.pick(['#b5563c', '#a5604a']) : kind === 1 ? r.pick(['#8fa8a4', '#c9b27a']) : '#d8cbb4';
  const roof = r.pick(['#55596a', '#8c3b35', '#3f6a72', '#6a6e74']);
  B.push(lot.x, 0, lot.z, lot.ry);
  B.box('matte', '#8b8176', [w + 0.3, 0.6, d + 0.3], [0, 0.3, 0]);
  B.box(kind === 1 ? 'corrug' : 'brick', wall, [w, H, d], [0, H / 2 + 0.2, 0], { r: 0.06 });
  const zf = d / 2;
  if (kind === 1) { // barrel roof
    B.cyl('corrug', roof, d / 2 + 0.25, d / 2 + 0.25, w + 0.5, [0, H + 0.2, 0], { rz: PI / 2, seg: 18, scale: [0.5, 1, 1], ao: false });
  } else pitched(B, { y: H + 0.2, span: d, rise: 2.6, len: w, ry: PI / 2, wall, roof, mat: kind === 2 ? 'corrug' : 'rooftile' });
  for (const x of [-w / 4, w / 4]) {
    B.box('matte', '#3f4248', [3.6, 3.7, 0.12], [x, 1.95, zf + 0.04]);
    for (const s of [-1, 1]) B.box('wood', kind === 2 ? '#3f6f5a' : '#8a5a3a', [1.6, 3.4, 0.14], [x + s * 0.83, 1.85, zf + 0.1]);
    for (const s of [-1, 1]) strut(B, '#c9a878', [x + s * 0.12, 0.3, zf + 0.2], [x + s * 1.55, 3.4, zf + 0.2], 0.1);
    B.box('matte', '#d9d4c8', [3.9, 0.22, 0.4], [x, 3.95, zf + 0.12]);
    B.box('bulb', '#fff0c8', [0.3, 0.2, 0.22], [x, 4.3, zf + 0.2], { ao: false, solid: false });
  }
  for (let x = -w / 2 + 1.4; x <= w / 2 - 1.3; x += 2.5) if (i % 2 || Math.abs(x) > 3.2) K.windowUnit(B, x, 4.95, zf, 1.1, 0.75, { sill: false, mullion: true });
  B.push(0, 0, 0, PI); for (let x = -w / 2 + 2; x <= w / 2 - 1.5; x += 3.6) K.windowUnit(B, x, 3.6, zf, 1.3, 1); B.pop();
  for (const s of [-1, 1]) { B.push(0, 0, 0, (s * PI) / 2); K.windowUnit(B, -2, 3.8, w / 2, 1.2, 1.2); K.windowUnit(B, 2, 3.8, w / 2, 1.2, 1.2); B.pop(); }
  if (i % 2 === 0) { sign(B, 'harbour', 4.6, [0, 4.75, zf + 0.16]); B.box('matte', '#5a3520', [4.75, 1.3, 0.1], [0, 4.75, zf + 0.09], { ao: false }); }
  // hoist beam on a gable end
  B.box('matte', '#4a4d52', [1.8, 0.24, 0.24], [w / 2 + 0.8, H - 0.3, 0]);
  B.box('matte', '#24262b', [0.05, 2.2, 0.05], [w / 2 + 1.55, H - 1.4, 0], { solid: false });
  K.crate(B, w / 2 + 1.55, H - 3.1, 0, 0.4);
  const yard = [B.world(-w / 2 + 0.9, 0, zf + 1), B.world(w / 2 - 1.4, 0, zf + 1.1), B.world(0, 0, zf + 0.9)];
  const front = [B.world(-w / 4, 0, zf + 2), B.world(w / 4, 0, zf + 2)];
  B.pop();
  for (const p of yard) if (r() < 0.75) cargo(B, p.x, p.z, r);
  for (const p of front) ctx.pool(p.x, p.z, 3.2);
  ctx.blob(lot.x, lot.z, w * 1.35, d * 1.45, lot.ry);
}

function crane(B, ctx, x, z, color) {
  reserve(ctx, x, z, 4.4, 4.4);
  B.push(x, 0, z);
  B.box('matte', '#8b8176', [4, 0.7, 4], [0, 0.35, 0]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) strut(B, color, [sx * 1.5, 0.6, sz * 1.5], [sx * 0.9, 6, sz * 0.9], 0.3, { solid: true });
  for (let k = 0; k < 4; k++) { B.push(0, 0, 0, (k * PI) / 2); strut(B, color, [-1.4, 1.2, 1.4], [1.05, 4.8, 1.05], 0.12); strut(B, color, [-0.95, 6, 0.95], [0.95, 6, 0.95], 0.2); B.pop(); }
  B.cyl('matte', '#4a4d52', 1.2, 1.2, 0.4, [0, 6.2, 0], { seg: 14 });
  B.box('matte', color, [2.2, 1.9, 2.6], [0, 7.35, 0.4], { r: 0.2 });
  for (const sx of [-1, 1]) B.box('interior', '#cfd6da', [0.05, 0.8, 1.2], [sx * 1.11, 7.6, -0.1]);
  B.box('interior', '#cfd6da', [1.6, 0.8, 0.05], [0, 7.6, -0.91]);
  B.box('matte', '#4a4d52', [1.8, 1.2, 1.2], [0, 7.2, 2.2], { r: 0.1 });
  // jib out over the river (-z)
  for (const sx of [-0.45, 0.45]) strut(B, color, [sx, 8, -0.8], [sx * 0.4, 13.4, -10], 0.22);
  for (let k = 0; k < 7; k++) {
    const t0 = k / 7, t1 = (k + 1) / 7, p = (t, s) => [s * (0.45 - 0.27 * t), 8 + 5.4 * t, -0.8 - 9.2 * t];
    strut(B, color, p(t0, k % 2 ? 1 : -1), p(t1, k % 2 ? -1 : 1), 0.08);
  }
  strut(B, '#24262b', [0, 9.8, 1], [0, 13.4, -10], 0.05);
  strut(B, color, [0, 8.2, 0.6], [0, 9.9, 1], 0.2);
  B.box('matte', '#24262b', [0.05, 9.2, 0.05], [0, 8.8, -10], { solid: false });
  B.box('matte', '#e3b23c', [0.5, 0.5, 0.4], [0, 4.1, -10], { solid: false });
  K.crate(B, 0, 3.2, -10, 0.3);
  B.box('amber', '#ff9a20', [0.25, 0.25, 0.25], [0, 13.6, -10], { ao: false, solid: false });
  B.pop();
  ctx.blob(x, z, 8, 8);
}

export function buildQuay({ B, ctx, lib, scene }, sign) {
  const r = rng(802), updates = [];
  updates.push(lighthouse(B, ctx, scene, -193, bankTop(-193) + 6));
  fishMarket(B, ctx, sign, -96, 243.6, r);
  crane(B, ctx, -126, bankTop(-126) + 4.6, '#e3a92b');
  crane(B, ctx, -163, bankTop(-163) + 6.5, '#c9473d');

  const piers = [[-175, { len: 13 }], [-72, { len: 15, head: 10 }], [-20, { len: 13, head: 8 }], [28, { len: 12, head: 7 }]].map(([x, o]) => pier(B, ctx, x, o));

  // moored boats: beside each pontoon, plus a few along the bank
  const hulls = ['#c9473d', '#2f6b8a', '#e3b23c', '#3f7a52', '#f1ede2', '#6a5a9a'];
  const moor = (x, off, kind, k) => updates.push(boat(lib, scene, x, RIVER.z(x) + off, flow(x) + (k % 2 ? PI : 0), hulls[k % hulls.length], kind, r));
  moor(piers[0].x + 11, 8.2, 'sail', 1); moor(piers[0].x - 9, 10.5, 'dinghy', 2);
  moor(piers[1].x + 12, 7, 'trawler', 0); moor(piers[1].x - 9.5, 10, 'sail', 4);
  moor(piers[2].x + 9.5, 9.5, 'dinghy', 3); moor(piers[2].x - 7.5, 11, 'dinghy', 5);
  moor(piers[3].x + 10, 9, 'trawler', 1);
  moor(-118, 11.6, 'sail', 5); moor(-101, 11.8, 'dinghy', 0); moor(52, 10, 'dinghy', 2);

  // cobbled edge, bollards, mooring rings and coiled rope along the south bank
  for (let x = -236; x <= 72; x += 3) {
    const e = bankTop(x), ry = flow(x);
    const free = (z) => height(x, z) < 0.12 && offRoad(x, z, 3, 1, 0, 0.6);
    for (let k = 0; k < 2; k++) {
      const z = e + 0.7 + k * 1.4;
      if (free(z)) B.box('paving', k ? '#bdb6a8' : '#a8a296', [3.1, 0.1, 1.4], [x, 0.06, z], { ry, r: 0, solid: false });
    }
    const z = e + 0.35;
    if (!free(z) || !free(z + 0.3) || piers.some((p) => Math.abs(p.x - x) < 4) || Math.abs(x + 45) < 8) continue;
    if (x % 6 === 0) {
      B.cyl('matte', '#3a3f45', 0.17, 0.22, 0.6, [x, 0.4, z], { seg: 8 });
      B.cyl('matte', '#e3b23c', 0.25, 0.25, 0.14, [x, 0.75, z], { seg: 8, solid: false });
      if (r() < 0.25) B.geo('matte', '#c9b27a', ROPE, { at: [x + 0.8, 0.18, z + 0.3], rx: PI / 2, solid: false });
    }
  }
  // quayside clutter, nets and lamps-in-waiting
  for (let x = -228; x <= 68; x += 9.5) {
    const z = bankTop(x) + 4;
    if (height(x, z) > 0.1 || !ctx.isClear(x, z, 2) || !offRoad(x, z, 3.4, 2, 0, 1.2) || piers.some((p) => Math.abs(p.x - x) < 4.5)) continue;
    ctx.clear(x, z, 1.6);
    if (r() < 0.55) cargo(B, x, z, r);
    else if (r() < 0.5) { // net drying rack
      for (const s of [-1.3, 1.3]) B.box('wood', '#7a5436', [0.12, 1.7, 0.12], [x + s, 0.85, z]);
      B.box('wood', '#7a5436', [2.8, 0.1, 0.1], [x, 1.68, z]);
      for (let k = -1.2; k <= 1.2; k += 0.2) strut(B, '#5f7a6a', [x + k, 1.65, z], [x + k * 0.8, 0.5, z + 0.35], 0.03);
      for (let k = 0; k < 6; k++) B.ball('matte', '#e8695c', 0.12, [x - 1.1 + k * 0.44, 0.55, z + 0.35], { detail: 0, ao: false, solid: false });
    } else { K.bench(B, x, z, PI); }
  }

  // warehouses south of the road, harbour houses to the north-west
  // (no `inside` here: their centres sit just north of the district rectangle, on ground that is still flat)
  frontage(ctx, 'quay', { w: 9, d: 8.6, gap: 0.5, setback: 2.6, sides: [-1], from: 8, to: 108 })
    .filter((l) => height(l.x, l.z) < 0.25)
    .forEach((lot, i) => harbourHouse(B, ctx, sign, lot, r, i));
  const big = [
    ...frontage(ctx, 'quay', { w: 17, d: 11.5, gap: 4, setback: 3, sides: [1], inside: 'quay', from: 6 }),
    ...frontage(ctx, 'quay', { w: 11, d: 8, gap: 2, setback: 2.6, sides: [1], inside: 'quay', from: 6 }),
  ];
  big.forEach((lot, i) => warehouse(B, ctx, sign, lot, r, i));
  // trees and cargo between buildings on the landward side
  for (let i = 0, n = 0; i < 700 && n < 45; i++) {
    const x = r.range(-236, 70), z = r.range(256, 279);
    const info = roadInfo(x, z);
    if (!ctx.isClear(x, z, 1.8) || (info.path && info.d < info.path.width / 2 + 2.6)) continue;
    ctx.clear(x, z, 2); n++;
    if (r() < 0.6) cargo(B, x, z, r); else tree(B, ctx, x, z, r.range(0.8, 1.1), r.pick(['#5d9a45', '#c89a2e', '#4a8550']));
  }
  return (t, night) => { for (const u of updates) u(t, night); };
}
const ROPE = new THREE.TorusGeometry(0.34, 0.1, 5, 12).toNonIndexed();
