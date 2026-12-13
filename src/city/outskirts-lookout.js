// Lookout Hill: viewing deck with telescopes, radio mast, summit cafe, a small shrine, rocks and benches.
import * as THREE from 'three/webgpu';
import * as K from '../props/kit.js';
import { rng } from '../core/rng.js';
import { HILL, height, roadInfo } from '../world/layout.js';
import { pitched, pyramid, strut, offRoad, tree } from './outskirts-common.js';

const PI = Math.PI;
// The hill is bumpy away from the road, so everything stands on the visible ground (height), and the
// big structures add their own colliders because wheels follow the smoother surface().
const collide = (ctx, x, z, w, d, ry, top) => ctx.solids.add({ x, z, hw: w / 2, hd: d / 2, c: Math.cos(ry), s: -Math.sin(ry), top });
// highest and lowest ground under a footprint
function span(x, z, w, d, ry = 0) {
  const c = Math.cos(ry), s = Math.sin(ry);
  let lo = 1e9, hi = -1e9;
  for (let i = -1; i <= 1; i += 0.125) for (let j = -1; j <= 1; j += 0.125) {
    const lx = (i * w) / 2, lz = (j * d) / 2, h = height(x + lx * c + lz * s, z - lx * s + lz * c);
    lo = Math.min(lo, h); hi = Math.max(hi, h);
  }
  return [lo, hi];
}

function telescope(B, x, z, ry) {
  B.push(x, 0, z, ry);
  B.cyl('matte', '#3f4248', 0.09, 0.14, 1.15, [0, 0.58, 0], { seg: 8 });
  B.cyl('matte', '#2f5f8a', 0.17, 0.22, 0.95, [0, 1.3, 0.1], { rx: PI / 2 - 0.12, seg: 10 });
  B.cyl('matte', '#e3b23c', 0.235, 0.235, 0.1, [0, 1.36, 0.56], { rx: PI / 2 - 0.12, seg: 10, solid: false });
  B.cyl('matte', '#24262a', 0.09, 0.09, 0.22, [0, 1.22, -0.45], { rx: PI / 2 - 0.12, seg: 8, solid: false });
  B.pop();
}

function deck(B, ctx, sign, x, z, ry) {
  const W = 13, D = 8.5, [lo, hi] = span(x, z, W, D, ry), y = hi + 0.12;
  B.push(x, y, z, ry);
  B.box('brick', '#9a8a78', [W - 0.8, y - lo + 0.6, D - 0.8], [0, -(y - lo + 0.6) / 2, 0]);
  B.box('wood', '#8a6440', [W, 0.22, D], [0, -0.02, 0]);
  for (let k = -W / 2 + 0.3; k < W / 2; k += 0.62) B.box('wood', '#b98a58', [0.54, 0.07, D - 0.1], [k + 0.02, 0.12, 0], { r: 0, ao: false, solid: false });
  // railing on the three sides that face the view
  const rail = (ax, az, bx, bz) => {
    const len = Math.hypot(bx - ax, bz - az), n = Math.ceil(len / 1.3), a = Math.atan2(-(bz - az), bx - ax);
    for (let i = 0; i <= n; i++) B.box('matte', '#3f4248', [0.11, 1.15, 0.11], [ax + ((bx - ax) * i) / n, 0.68, az + ((bz - az) * i) / n]);
    B.box('wood', '#c79b5e', [len + 0.2, 0.13, 0.22], [(ax + bx) / 2, 1.3, (az + bz) / 2], { ry: a, ao: false });
    B.box('matte', '#8b9298', [len, 0.05, 0.05], [(ax + bx) / 2, 0.72, (az + bz) / 2], { ry: a, ao: false });
  };
  const hw = W / 2 - 0.15, hd = D / 2 - 0.15;
  rail(-hw, -hd + 2, -hw, hd); rail(-hw, hd, hw, hd); rail(hw, hd, hw, -hd + 2);
  telescope(B, -3.6, hd - 0.75, 0); telescope(B, 0.4, hd - 0.75, 0); telescope(B, 4.2, hd - 0.75, 0.3);
  K.bench(B, -3, -0.5, 0); K.bench(B, 3, -0.5, 0);
  // map table and sign
  B.box('matte', '#77706a', [0.3, 0.9, 0.3], [0, 0.55, 0.2]);
  B.box('matte', '#e8dfc8', [1.5, 0.08, 0.9], [0, 1.02, 0.2], { rx: 0.25 });
  for (const s of [-1.9, 1.9]) B.box('wood', '#7a5436', [0.18, 2.6, 0.18], [s, 1.3, -hd]);
  B.box('wood', '#7a5436', [4.1, 1.15, 0.12], [0, 2.4, -hd], { ao: false });
  sign(B, 'view', 3.8, [0, 2.4, -hd - 0.08], { ry: PI });
  sign(B, 'view', 3.8, [0, 2.4, -hd + 0.08]);
  for (const s of [-1, 1]) {
    B.box('matte', '#3f4248', [0.12, 2.3, 0.12], [s * hw, 1.2, -hd + 0.6]);
    B.box('bulb', '#fff0c8', [0.3, 0.36, 0.3], [s * hw, 2.5, -hd + 0.6], { ao: false, solid: false });
  }
  const mid = B.world(0, 0, 0), back = B.world(0, 0, -D / 2);
  B.pop();
  ctx.pool(mid.x, mid.z, 5.5, y + 0.22);
  ctx.lamp(back.x, y + 2.8, back.z, '#ffc877', 34);
  collide(ctx, x, z, W, D, ry, y + 1.3);
  ctx.clear(x, z, 8);
}

function mast(B, ctx, scene, x, z) {
  const y = height(x, z), H = 24, a = 2, b = 0.45;
  B.push(x, y, z);
  B.box('matte', '#8b8176', [5.2, 1.2, 5.2], [0, -0.3, 0]);
  const at = (h) => a + (b - a) * (h / H);
  const n = 8;
  for (let i = 0; i < n; i++) {
    const y0 = (i * H) / n, y1 = ((i + 1) * H) / n, p = at(y0), q = at(y1), col = i % 2 ? '#f4f1ea' : '#cc3b30';
    for (let k = 0; k < 4; k++) {
      B.push(0, 0, 0, (k * PI) / 2);
      strut(B, col, [p, y0, p], [q, y1, q], 0.17, { solid: i === 0 });
      strut(B, col, [-p, y0, p], [q, y1, q], 0.07); strut(B, col, [-q, y1, q], [q, y1, q], 0.08);
      B.pop();
    }
  }
  for (const [h, ry] of [[15, 0.6], [18, 2.6], [20.5, -1.4]]) {
    const off = at(h) + 0.35;
    B.cyl('matte', '#e8e6de', 0.75, 0.55, 0.28, [Math.sin(ry) * off, h, Math.cos(ry) * off], { rx: PI / 2, ry, seg: 14, ao: false, solid: false });
  }
  B.cyl('matte', '#5d656d', 0.07, 0.07, 3, [0, H + 1.5, 0], { ao: false, solid: false });
  // equipment hut
  B.box('matte', '#d8d2c4', [2.4, 2, 1.8], [3.9, 0.8, 0], { r: 0.1 });
  B.box('matte', '#55596a', [2.7, 0.2, 2.1], [3.9, 1.9, 0]);
  B.box('matte', '#4f6b4a', [0.8, 1.4, 0.08], [3.9, 0.7, 0.93]);
  strut(B, '#24262b', [2.7, 1.6, 0], [1.2, 6, 0], 0.07);
  B.pop();
  for (const s of [-1, 1]) for (const t of [-1, 1]) ctx.solids.add({ x: x + s * 1.9, z: z + t * 1.9, r: 0.3, top: y + 4 });
  ctx.clear(x, z, 4.5);
  // blinking aviation lamps (own material so nothing else blinks)
  const mat = new THREE.MeshStandardMaterial({ color: '#ff5a48', emissive: new THREE.Color('#ff2a1a'), emissiveIntensity: 0.2, roughness: 0.6 });
  const geo = new THREE.IcosahedronGeometry(0.34, 1);
  for (const [dx, dy] of [[0, H + 3.2], [at(12) + 0.1, 12]]) { const m = new THREE.Mesh(geo, mat); m.position.set(x + dx, y + dy, z + (dx ? at(12) + 0.1 : 0)); scene.add(m); }
  return (t, night) => { mat.emissiveIntensity = t % 1.6 < 0.55 ? 1.5 + 3 * night : 0.08; };
}

function cafe(B, ctx, sign, x, z, ry) {
  const W = 8.4, D = 6, [lo, hi] = span(x, z, W + 1, D + 3, ry), y = hi + 0.08;
  B.push(x, y, z, ry);
  B.box('brick', '#9a8a78', [W + 1, y - lo + 0.5, D + 3], [0, -(y - lo + 0.5) / 2, 0.8]);
  B.box('paving', '#bdb6a8', [W + 1.1, 0.12, D + 3.1], [0, 0, 0.8], { r: 0 });
  B.push(0, 0, -0.6);
  B.box('wood', '#c98d5c', [W, 3, D - 1.2], [0, 1.5, 0], { r: 0.1 });
  pitched(B, { y: 3, span: D, rise: 2, len: W + 0.2, ry: PI / 2, wall: '#e8d2ac', roof: '#3f6a52', over: 0.6 });
  const zf = (D - 1.2) / 2;
  K.windowUnit(B, -1.1, 1.75, zf, 3.6, 1.6, { rect: 'shopBack', frame: '#5a3a2a' });
  K.door(B, 2.7, zf, { color: '#a8453a' });
  for (let k = 0; k < 9; k++) B.box('matte', k % 2 ? '#f3ead8' : '#c9473d', [0.55, 0.09, 1.1], [-3.3 + k * 0.55, 2.82, zf + 0.5], { rx: 0.35, r: 0 });
  B.box('wood', '#8a5a3a', [4.6, 0.12, 0.45], [-1.1, 0.9, zf + 0.25]);
  for (const s of [-1, 1]) { B.push(0, 0, 0, (s * PI) / 2); K.windowUnit(B, 0, 1.8, W / 2, 1.4, 1.2); B.pop(); }
  B.box('brick', '#a85a42', [0.6, 1.5, 0.6], [2.6, 4.7, -0.9]);
  sign(B, 'cafe', 4, [-0.6, 3.6, zf + 1.15]);
  B.box('matte', '#3f2a1c', [4.15, 1.1, 0.08], [-0.6, 3.6, zf + 1.09], { ao: false });
  B.pop();
  for (const [tx, c] of [[-2.7, '#e3b23c'], [0.9, '#3b7f9c']]) {
    B.cyl('matte', '#5d656d', 0.07, 0.07, 2.3, [tx, 1.15, 3.1], { seg: 6 });
    B.cone('matte', c, 1.35, 0.6, [tx, 2.55, 3.1], { seg: 10 });
    B.cyl('wood', '#b98a52', 0.6, 0.6, 0.09, [tx, 0.8, 3.1], { seg: 12 });
    for (const s of [-0.95, 0.95]) B.box('wood', '#8a5a3a', [0.45, 0.45, 0.45], [tx + s, 0.3, 3.1]);
  }
  K.plant(B, 4.3, 0, 2.6, 1.1); K.plant(B, -4.3, 0, 2.6, 0.9, '#d8cdb8');
  const front = B.world(0, 0, 2.6);
  B.pop();
  ctx.pool(front.x, front.z, 4.6, y + 0.14);
  ctx.lamp(front.x, y + 2.6, front.z, '#ffb45a', 40);
  const c = Math.cos(ry), sn = Math.sin(ry);
  collide(ctx, x - 0.6 * sn, z - 0.6 * c, W, D - 1.2, ry, y + 3);
  ctx.clear(x, z, 7);
}

function shrine(B, ctx, x, z, ry) {
  const [lo, hi] = span(x, z, 5, 7, ry), y = hi + 0.06;
  B.push(x, y, z, ry);
  B.box('paving', '#a8a296', [4.6, y - lo + 0.4, 5.4], [0, -(y - lo + 0.4) / 2 + 0.04, -0.4]);
  B.box('wood', '#8a5a3a', [2.2, 1.6, 1.6], [0, 0.95, -1.6]);
  for (const s of [-0.55, 0.55]) B.box('matte', '#e8dfc8', [0.8, 1.1, 0.05], [s, 0.9, -0.78]);
  pyramid(B, '#3a4660', 3.4, 1.3, 2.8, [0, 1.75, -1.6]);
  B.ball('matte', '#e3b23c', 0.18, [0, 3.15, -1.6], { ao: false });
  // red gate
  for (const s of [-1.6, 1.6]) B.cyl('matte', '#cc3b30', 0.16, 0.2, 3, [s, 1.5, 2.6], { seg: 9 });
  B.box('matte', '#cc3b30', [4.4, 0.26, 0.34], [0, 3.1, 2.6], { ao: false });
  B.box('matte', '#24262a', [4.7, 0.16, 0.4], [0, 3.32, 2.6], { ao: false });
  B.box('matte', '#cc3b30', [3.5, 0.18, 0.2], [0, 2.5, 2.6], { ao: false });
  for (const s of [-1.7, 1.7]) {
    B.box('matte', '#9a968a', [0.3, 0.9, 0.3], [s, 0.45, 0.6]);
    B.box('bulb', '#ffe0a8', [0.34, 0.34, 0.34], [s, 1.06, 0.6], { ao: false, solid: false });
    pyramid(B, '#9a968a', 0.7, 0.3, 0.7, [s, 1.24, 0.6], 'matte');
  }
  const mid = B.world(0, 0, 0.6);
  B.pop();
  ctx.pool(mid.x, mid.z, 3, y + 0.14);
  collide(ctx, x - 1.6 * Math.sin(ry), z - 1.6 * Math.cos(ry), 2.2, 1.6, ry, y + 2);
  ctx.clear(x, z, 4);
}

export function buildLookout({ B, ctx, scene }, sign) {
  const r = rng(804);
  // deck on the south-west shoulder, looking back across the valley to town
  deck(B, ctx, sign, 209.5, -202, -PI / 4);
  const blink = mast(B, ctx, scene, 207, -229);
  cafe(B, ctx, sign, 231, -196.5, -PI * 0.72);
  shrine(B, ctx, 228, -234, -PI * 0.2);

  // stepping stones from the end of the road to the deck
  for (let k = 0.12; k < 0.9; k += 0.09) {
    const x = 224 + (212.5 - 224) * k, z = -212 + (-206 + 212) * k;
    if (roadInfo(x, z).d > 3.8) B.box('paving', '#c9c1b0', [1, 0.14, 0.8], [x, height(x, z) + 0.05, z], { r: 0.03, ry: 0.5, solid: false, ao: false });
  }

  // benches facing outwards, on level footings
  for (const [x, z] of [[197, -215], [216, -194], [204, -187], [240, -205], [213, -246], [256, -226]]) {
    if (!offRoad(x, z, 2.4, 1.4, 0, 1.2) || !ctx.isClear(x, z, 1)) continue;
    const y = height(x, z), ry = Math.atan2(x - HILL.x, z - HILL.z);
    B.push(x, y, z, ry);
    K.bench(B, 0, 0, 0);
    B.pop();
    ctx.clear(x, z, 1.8);
  }
  // rock outcrops, shrubs and a few wind-bent pines over the slopes
  let rocks = 0;
  for (let i = 0; i < 1400 && rocks < 55; i++) {
    const a = r() * PI * 2, R = Math.sqrt(r()) * 62, x = HILL.x + Math.cos(a) * R, z = HILL.z + Math.sin(a) * R;
    const s = r.range(0.6, 1.7);
    if (!offRoad(x, z, s * 3, s * 3, 0, 1.4) || !ctx.isClear(x, z, s)) continue;
    const y = height(x, z), col = r.pick(['#9a8a78', '#b09a80', '#8b8176', '#a8866a']);
    B.ball('matte', col, s, [x, y + s * 0.15, z], { detail: 0, scale: [1.2, 0.7, 1], ry: r() * 6, solid: false });
    if (r() < 0.6) B.ball('matte', col, s * 0.55, [x + s * 0.9, y + s * 0.05, z + s * 0.4], { detail: 0, scale: [1, 0.8, 1], ry: r() * 6, solid: false });
    ctx.solids.add({ x, z, r: s * 0.95, top: y + s });
    ctx.clear(x, z, s * 1.4); rocks++;
  }
  for (let i = 0, n = 0; i < 1800 && n < 240; i++) {
    const a = r() * PI * 2, R = Math.sqrt(r()) * 60, x = HILL.x + Math.cos(a) * R, z = HILL.z + Math.sin(a) * R;
    if (!offRoad(x, z, 1.6, 1.6, 0, 0.8) || !ctx.isClear(x, z, 0.4)) continue;
    const y = height(x, z);
    n++;
    if (n % 3) B.ball('matte', r.pick(['#5c8a42', '#7a9440', '#4d8040']), r.range(0.3, 0.75), [x, y + 0.2, z], { detail: 0, scale: [1, 0.7, 1], ao: false, solid: false });
    else {
      const c = r.pick(['#f4f1e4', '#f2c230', '#c77bc4']);
      for (let k = 0; k < 5; k++) { const fx = x + r.range(-0.8, 0.8), fz = z + r.range(-0.8, 0.8); B.ball('matte', c, 0.1, [fx, height(fx, fz) + 0.24, fz], { detail: 0, ao: false, solid: false }); }
    }
  }
  for (const [x, z] of [[240, -188], [222, -186], [198, -240], [212, -238], [243, -229], [200, -222]]) {
    if (offRoad(x, z, 2, 2, 0, 1.5) && ctx.isClear(x, z, 1)) tree(B, ctx, x, z, r.range(0.9, 1.2), '#4a8550', null, height(x, z));
  }
  // keep forest off the slope the deck looks down
  for (let k = 14; k <= 56; k += 7) ctx.clear(209.5 - k * 0.707, -202 + k * 0.707, 4 + k * 0.16);
  return blink;
}
