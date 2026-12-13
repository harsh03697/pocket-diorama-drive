// Bazaar Quarter: shophouses along the three lanes, a market hall, and stall rows under lights.
import * as THREE from 'three/webgpu';
import { PI } from './centre-parts.js';
import { fits, reserve, frontage } from './lots.js';
import { parkVehicle } from '../vehicles/models.js';
import { rng } from '../core/rng.js';

const WALL = ['#eeb08a', '#f1d28c', '#a9d0c0', '#e8978a', '#b9c6e4', '#f3e2c4', '#d9a6b8', '#c8d89c'];
const ROOF = ['#8c3b35', '#3f6f7a', '#a9603a', '#55596a', '#2f5187'];
const GOODS = [['#e8702f', '#f0a53a'], ['#d9473d', '#a83248'], ['#7aa843', '#4f8a46'], ['#e8c23f', '#d9a02a'], ['#8a4aa8', '#5d3f7a'], ['#c98d5c', '#efe0bd']];

export function buildBazaar(K) {
  const { B, ctx, box, cyl, cone, ball, facade, sign, side, awning, solid } = K;
  const r = rng(77);
  let shopNo = 3, tallNo = 0, clothNo = 0;
  const open = (x, z, w, d, ry = 0, gap = 2.6) => fits(ctx, x, z, w, d, ry, { roadGap: gap, taken: false });

  K.pave(5, -277, 140, -156, ['#c9a982', '#bf9c78', '#d0b490']);

  const lantern = (x, y, z, s = 1) => {
    box('#3a2a20', [0.02, 0.3, 0.02], [x, y + 0.4 * s, z]);
    ball('#ff7a45', 0.24 * s, [x, y, z], { mat: 'lantern', scale: [1, 1.2, 1], detail: 1 });
    box('#3a2a20', [0.2 * s, 0.07, 0.2 * s], [x, y + 0.3 * s, z]);
    box('#e8b23f', [0.14 * s, 0.1, 0.14 * s], [x, y - 0.31 * s, z]);
  };
  // a sagging line of bulbs (or bunting) between two points
  function string(a, b, sag = 0.7, flags = false) {
    const len = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(2, Math.round(len / 0.9));
    const at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * PI) * sag, a[2] + (b[2] - a[2]) * t];
    const pts = [0, 0.25, 0.5, 0.75, 1].map((t) => new THREE.Vector3(...at(t)));
    B.tube('matte', '#2b2a2e', pts, 0.02, { segs: 8, sides: 3, ao: false, solid: false });
    const ry = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
    for (let i = 1; i < n; i++) {
      const [x, y, z] = at(i / n);
      if (flags) cone(r.pick(['#d9473d', '#f0b429', '#2f8fa8', '#4f8a5b', '#f4efe0']), 0.22, 0.42, [x, y - 0.24, z], { seg: 3, rz: PI, ry, ao: false });
      else box(r.pick(['#fff0c0', '#ffd27a', '#ffe9b0']), [0.13, 0.17, 0.13], [x, y - 0.1, z], { mat: 'bulb', ao: false });
    }
  }
  const pole = (x, z, h = 4.6) => {
    B.cyl('wood', '#7a5436', 0.09, 0.12, h, [x, h / 2, z], { seg: 7 });
    ball('#c9a24a', 0.14, [x, h + 0.1, z]);
  };

  // ---- shophouse: open shop below, shuttered floors above, tiled or terraced roof ----
  function shophouse(x, z, ry, w, d, floors) {
    const tint = r.pick(WALL), roofC = r.pick(ROOF), G = 3.4, F = 2.9, h = (floors - 1) * F, top = G + h;
    B.push(x, 0, z, ry);
    for (let i = 0; i < 4; i++) side(i, w, d, (fw, zf) => {
      const bays = Math.max(2, Math.round(fw / 2.4));
      facade('bazaar', tint, fw, h, [0, G + h / 2, zf], bays, floors - 1, (r() * 8) | 0, (r() * 8) | 0);
      // every side has a ground floor: the front is the brightest, the rest are tinted like the wall
      facade('shop', i === 0 ? '#f1e2cc' : tint, fw, G - 0.4, [0, (G - 0.4) / 2, zf], Math.max(2, Math.round(fw / 3.4)), 1, (r() * 8) | 0);
      box(tint, [fw, 0.4, 0.12], [0, G - 0.2, zf - 0.06]);
      box('#e9dcc2', [fw + 0.25, 0.3, 0.32], [0, G - 0.2, zf]);
    });
    for (const a of [-1, 1]) for (const b of [-1, 1]) box('#efe4cc', [0.34, top, 0.34], [a * (w / 2 - 0.06), top / 2, b * (d / 2 - 0.06)]);
    const zf = d / 2;
    awning(0, G - 0.35, zf, w - 0.5, clothNo++, 1.15);
    sign('shop' + (shopNo++ % 16), Math.min(3.4, w - 1.6), 0.6, [0, G + 0.22, zf + 0.2]);
    // goods spilling out under the awning
    for (const k of [-1, 1]) {
      const g = r.pick(GOODS), bx = k * (w / 2 - 1);
      box('#a9783f', [1.3, 0.55, 0.6], [bx, 0.4, zf + 0.42], { mat: 'wood', rx: 0.14 });
      for (let i = 0; i < 8; i++) ball(g[i & 1], 0.16, [bx - 0.45 + (i % 4) * 0.3, 0.76 - (i > 3 ? 0.07 : 0), zf + 0.3 + (i > 3 ? 0.26 : 0)]);
    }
    if (floors > 2 && r() < 0.7) { // timber gallery
      const y = G + F - 0.05;
      box('#8a5c38', [w - 0.4, 0.14, 0.85], [0, y, zf + 0.42], { mat: 'wood' });
      box('#8a5c38', [w - 0.4, 0.09, 0.09], [0, y + 0.85, zf + 0.8]);
      for (let k = -w / 2 + 0.3; k <= w / 2 - 0.25; k += 0.5) box('#8a5c38', [0.07, 0.8, 0.07], [k, y + 0.45, zf + 0.8]);
      if (r() < 0.6) for (let k = 0; k < 5; k++) box(r.pick(['#d9584a', '#4a76a8', '#f4efe0', '#e8b23f']), [0.55, 0.75, 0.04], [-w / 2 + 1 + k * 0.8, y + 0.5, zf + 0.87]);
      else K.planter(-w / 4, y + 0.05, zf + 0.45, 0.8);
    }
    // hanging signboard and lanterns
    const sx = (r() < 0.5 ? -1 : 1) * (w / 2 - 0.35), tall = 'tall' + (tallNo++ % 8);
    box('#3a2a20', [0.08, 0.08, 1.1], [sx, G + 2.55, zf + 0.55]);
    box('#3a2a20', [0.1, 2, 0.66], [sx, G + 1.5, zf + 0.68]);
    for (const s of [-1, 1]) sign(tall, 0.6, 1.9, [sx + s * 0.056, G + 1.5, zf + 0.68], { ry: (s * PI) / 2 });
    for (const k of [-0.28, 0.12]) lantern(k * w, G - 0.95, zf + 1.05);
    // roof
    if (r() < 0.65) {
      B.gable('rooftile', roofC, d + 0.9, 1.9, w + 0.3, [0, top, 0], { ry: PI / 2, solid: false });
      box('#e9dcc2', [w + 0.4, 0.2, 0.24], [0, top + 1.9, 0]);
      box('#8a5c38', [w + 0.35, 0.16, 0.2], [0, top + 0.02, zf + 0.42]);
    } else {
      box('#e9dcc2', [w + 0.3, 0.25, d + 0.3], [0, top + 0.05, 0]);
      for (const s of [-1, 1]) { box(tint, [w, 0.55, 0.25], [0, top + 0.4, s * (d / 2 - 0.05)]); box(tint, [0.25, 0.55, d - 0.3], [s * (w / 2 - 0.05), top + 0.4, 0]); }
      box(tint, [w * 0.45, 0.6, 0.27], [0, top + 0.95, d / 2 - 0.05]);
      if (r() < 0.5) K.tank(-w / 4, top + 0.15, -d / 4, 0.6); else K.acBox(-w / 4, top + 0.15, -d / 4);
      K.planter(w / 4, top + 0.15, 0, 1);
      cyl('#6d4a30', 0.05, 0.05, 1.8, [w / 4, top + 1, -d / 4], { seg: 5 });
      cone(r.pick(['#d9584a', '#e8b23f', '#3f8f9c']), 1.1, 0.5, [w / 4, top + 2, -d / 4], { seg: 8 });
    }
    B.pop();
    solid(x, z, w, d, top + 1, ry);
    ctx.blob(x, z, w * 1.4, d * 1.4, ry);
    const fx = Math.sin(ry), fz = Math.cos(ry);
    ctx.pool(x + fx * (d / 2 + 0.9), z + fz * (d / 2 + 0.9), 3.2);
  }

  // ---- market stall: counter, posts, striped roof and a heap of goods ----
  function stall(x, z, ry) {
    const kind = (r() * 4) | 0, g = r.pick(GOODS), cloth = clothNo++;
    B.push(x, 0, z, ry);
    B.box('wood', r.pick(['#b98a52', '#a9743f', '#c59a66']), [2.5, 0.75, 1], [0, 0.52, 0.25], { r: 0 });
    box('#6d4a28', [2.6, 0.08, 1.1], [0, 0.92, 0.25]);
    for (const a of [-1.3, 1.3]) for (const [b, h] of [[0.85, 2.35], [-0.85, 2.8]]) box('#7a5436', [0.09, h, 0.09], [a, h / 2, b]);
    // cloth roof: two slopes meeting on a ridge
    const tag = 'awn' + (cloth % 6);
    sign(tag, 3, 1.15, [0, 2.93, -0.45], { mat: 'ct_cloth', rx: -PI / 2 - 0.3 });
    sign(tag, 3, 1.3, [0, 2.73, 0.6], { mat: 'ct_cloth', rx: -PI / 2 + 0.45 });
    sign(tag, 3, 0.28, [0, 2.32, 1.19], { mat: 'ct_cloth' });
    if (kind === 0) { // fruit pyramids
      for (let k = -1; k <= 1; k++) for (let i = 0; i < 6; i++) ball(g[(i + k) & 1], 0.17, [k * 0.8 + [-0.17, 0.17, -0.17, 0.17, 0, 0][i], 1.1 + (i > 3 ? 0.22 : 0), 0.25 + [-0.16, -0.16, 0.16, 0.16, 0, 0.02][i]]);
    } else if (kind === 1) { // spice sacks
      for (let k = -1; k <= 1; k++) for (const b of [0.02, 0.48]) {
        const c = r.pick(['#d9a02a', '#b8452c', '#8a9a3c', '#a86a34', '#e8d8b0']);
        cyl('#d8c49a', 0.22, 0.26, 0.26, [k * 0.75, 1.08, b], { seg: 8 });
        cone(c, 0.2, 0.26, [k * 0.75, 1.32, b], { seg: 8 });
      }
    } else if (kind === 2) { // bolts of cloth
      for (let k = 0; k < 7; k++) box(r.pick(['#c9473d', '#2f7f9c', '#d99a2b', '#7a5a9c', '#4f8a5b', '#e8ddc4']), [0.28, 0.2 + r() * 0.2, 0.85], [-1.02 + k * 0.34, 1.12, 0.25]);
      for (let k = 0; k < 5; k++) box(r.pick(['#c9473d', '#2f7f9c', '#f0b429', '#d98aa8']), [0.42, 0.8, 0.04], [-0.95 + k * 0.47, 1.85, -0.82]);
    } else { // pots and baskets
      for (let k = 0; k < 8; k++) {
        const px = -0.95 + (k % 4) * 0.62, pz = k > 3 ? 0.55 : 0.05;
        cyl(r.pick(['#b5673f', '#3f7f7a', '#e0d2b4', '#4a6a8f']), 0.11, 0.17, 0.32, [px, 1.12, pz], { seg: 7 });
        ball('#8a5a3a', 0.1, [px, 1.33, pz]);
      }
    }
    for (const a of [-0.85, 0.85]) { // baskets in front
      cyl('#b98e5c', 0.34, 0.26, 0.34, [a, 0.25, 1.05], { seg: 9 });
      for (let i = 0; i < 4; i++) ball(g[i & 1], 0.14, [a - 0.14 + (i % 2) * 0.28, 0.46, 0.92 + (i >> 1) * 0.26]);
    }
    box('#fff0c8', [0.16, 0.22, 0.16], [0, 2.25, 0.55], { mat: 'bulb' });
    lantern(-1.3, 2.05, 1.05, 0.8);
    B.pop();
    ctx.blob(x, z, 4.2, 3.2, ry);
    ctx.pool(x + Math.sin(ry) * 1.2, z + Math.cos(ry) * 1.2, 2.3);
    ctx.clear(x, z, 1.8);
  }

  // ---- market hall ----
  function hall(x, z) {
    const W = 30, D = 17, H = 5.6;
    reserve(ctx, x, z, W + 2, D + 2);
    B.push(x, 0, z);
    B.box('paving', '#c9b9a0', [W + 1.5, 0.14, D + 1.5], [0, 0.07, 0], { r: 0, solid: false });
    const col = (a, b) => {
      B.box('brick', '#b5563c', [0.8, H, 0.8], [a, H / 2, b], { r: 0 });
      box('#efe4cc', [1.05, 0.35, 1.05], [a, 0.3, b]); box('#efe4cc', [1.05, 0.3, 1.05], [a, H - 0.2, b]);
    };
    for (let a = -W / 2; a <= W / 2 + 0.1; a += 5) for (const b of [-D / 2, D / 2]) col(a, b);
    for (const a of [-W / 2, W / 2]) col(a, 0);
    // spandrels make each bay read as an arch
    for (const b of [-D / 2, D / 2]) {
      box('#e9c9a0', [W + 0.6, 0.9, 0.7], [0, H + 0.4, b]);
      for (let a = -W / 2; a < W / 2 - 0.1; a += 5) for (const [o, rz] of [[1.1, 0.5], [3.9, -0.5]]) box('#e9c9a0', [1.8, 0.35, 0.5], [a + o, H - 0.55, b], { rz });
    }
    for (const a of [-W / 2, W / 2]) box('#e9c9a0', [0.7, 0.9, D], [a, H + 0.4, 0]);
    // two-tier roof with a lit clerestory
    B.gable('rooftile', '#3f6f7a', D + 2, 3.4, W + 1.4, [0, H + 0.85, 0], { ry: PI / 2, solid: false });
    for (let i = 0; i < 4; i += 2) side(i, 22, 5.4, (fw, zf) => facade('bazaar', '#f3e2c4', fw, 1.9, [0, H + 3.8, zf], 8, 1, i, 2));
    for (const a of [-11, 11]) box('#f3e2c4', [0.2, 1.9, 5.4], [a, H + 3.8, 0]);
    B.gable('rooftile', '#8c3b35', 7, 1.9, 23.4, [0, H + 4.7, 0], { ry: PI / 2, solid: false });
    box('#efe4cc', [23.6, 0.25, 0.3], [0, H + 6.6, 0]);
    for (const a of [-9, 0, 9]) { cyl('#c9a24a', 0.06, 0.06, 1.3, [a, H + 7.2, 0], { seg: 5 }); cone('#d9473d', 0.3, 0.8, [a + 0.4, H + 7.6, 0], { seg: 3, rz: -PI / 2 }); }
    // name boards on both long sides
    for (const i of [0, 2]) side(i, W, D, (fw, zf) => {
      box('#5a3520', [11.4, 2.3, 0.3], [0, H + 1.4, zf + 0.75]);
      sign('market', 11, 2.06, [0, H + 1.4, zf + 0.92]);
      for (let a = -fw / 2 + 2.5; a < fw / 2; a += 5) lantern(a, H - 1.35, zf + 0.15, 1.3);
    });
    B.pop();
    for (const a of [-9.5, -3.2, 3.2, 9.5]) for (const [b, ry] of [[-4.2, PI], [4.2, 0]]) stall(x + a, z + b, ry);
    for (const b of [-1.2, 1.2]) string([x - W / 2, 4.6, z + b], [x + W / 2, 4.6, z + b], 0.5);
    ctx.blob(x, z, W * 1.25, D * 1.4);
    ctx.pool(x, z, 8); ctx.pool(x - 10, z, 6); ctx.pool(x + 10, z, 6);
    ctx.lamp(x - 7, 3.8, z, '#ffc27a', 55); ctx.lamp(x + 7, 3.8, z, '#ffc27a', 55);
    solid(x, z - D / 2, W, 0.8, H + 4); solid(x, z + D / 2, W, 0.8, H + 4);
  }

  // ---- layout ----
  const HX = 52, HZ = -184;
  hall(HX, HZ);

  // street-facing shophouses (frontage reserves them, so stalls fill around)
  const street = { w: 6.6, d: 7.4, gap: 0.5, setback: 3.1, inside: 'bazaar' };
  const lots = [
    ...frontage(ctx, 'bazaar', { ...street, sides: [-1] }),
    ...frontage(ctx, 'bazaar', { ...street, sides: [1] }),
    ...frontage(ctx, 'yard-n', { ...street, setback: 2.8, sides: [-1] }),
    ...frontage(ctx, 'yard-n', { ...street, setback: 2.8, sides: [1] }),
    ...frontage(ctx, 'north', { ...street, sides: [-1, 1] }),
  ];
  for (const l of lots) shophouse(l.x, l.z, l.ry, l.w, l.d, 2 + ((r() * r() * 3) | 0));

  // the southern row backs the square and faces north into the market
  for (let x = 14; x < 122; x += 7.3) {
    if (Math.abs(x - HX) < 4) continue; // gateway
    const z = -165.5;
    if (!open(x, z, 6.6, 7.4) || !ctx.isClear(x, z, 2)) continue;
    reserve(ctx, x, z, 6.6, 7.4);
    shophouse(x, z, PI, 6.6, 7.4, 2 + ((r() * 2.4) | 0));
  }

  // timber gateway into the square from the south
  for (const a of [-3.4, 3.4]) { B.box('matte', '#a8362c', [0.6, 5.6, 0.6], [HX + a, 2.8, -163], { r: 0.08 }); ctx.blob(HX + a, -163, 1.6, 1.6); }
  box('#a8362c', [9, 0.55, 0.7], [HX, 5.3, -163]); box('#a8362c', [8, 0.3, 0.5], [HX, 4.4, -163]);
  B.gable('rooftile', '#3f6f7a', 1.8, 0.9, 10, [HX, 5.55, -163], { ry: PI / 2, solid: false });
  for (const s of [-1, 1]) sign('market', 5.2, 0.98, [HX, 4.85, -163 + s * 0.38], { ry: s > 0 ? 0 : PI });
  for (const a of [-2, 0, 2]) lantern(HX + a, 3.7, -163, 1.1);

  // a loading bay with two vehicles at the east end of the square
  for (const [type, x, z, a] of [['pickup', 112, -196, PI * 0.5], ['camper', 118, -184, PI * 0.45]]) if (open(x, z, 7, 7) && ctx.isClear(x, z, 1)) parkVehicle(B, ctx, type, x, z, a);

  // stall rows: paired back to back with walking aisles between
  const rows = [];
  for (let z = -206; z < -171; z += 7.4) rows.push([z, 12, 122]);
  rows.push([-231, 10, 124], [-236, 10, 124], [-262, 10, 124], [-268, 10, 124]);
  rows.forEach(([z, x0, x1], n) => {
    for (let x = x0; x < x1; x += 3.7) {
      const ry = n % 2 ? PI : 0;
      if (!open(x, z, 3.2, 3, 0, 2.8) || !ctx.isClear(x, z, 1.5) || r() < 0.1) continue;
      stall(x + r.range(-0.15, 0.15), z + r.range(-0.25, 0.25), ry + r.range(-0.07, 0.07));
    }
  });

  // string lights and bunting across the aisles
  for (let x = 16; x <= 118; x += 12.5) {
    let prev = null;
    for (let z = -205; z <= -171; z += 11) {
      if (Math.abs(x - HX) < 18 && Math.abs(z - HZ) < 12) { prev = null; continue; }
      if (!open(x, z, 0.6, 0.6, 0, 1.6)) { prev = null; continue; }
      pole(x, z);
      if (prev !== null) string([x, 4.5, prev], [x, 4.5, z], 0.6, ((x / 12.5) & 1) === 1);
      const nx = x + 12.5;
      if (nx <= 118 && open(nx, z, 0.6, 0.6, 0, 1.6) && !(Math.abs(nx - HX) < 18 && Math.abs(z - HZ) < 12) && !(Math.abs(x - HX) < 18 && Math.abs(z - HZ) < 12)) string([x, 4.55, z], [nx, 4.55, z], 0.9);
      prev = z;
    }
  }
  // lanterns strung over the lanes, high enough for the tallest vehicle
  const overLane = (x, z0, z1) => {
    pole(x, z0, 6); pole(x, z1, 6);
    string([x, 5.9, z0], [x, 5.9, z1], 0.35);
    for (const t of [0.22, 0.4, 0.6, 0.78]) lantern(x, 5.3 - Math.sin(t * PI) * 0.35, z0 + (z1 - z0) * t, 0.9);
  };
  for (const x of [24, 52, 80, 106]) if (open(x, -255, 0.4, 0.4, 0, 0.9) && open(x, -241.5, 0.4, 0.4, 0, 0.9)) overLane(x, -253.6, -242.4);

  // leftover ground: crates, barrels and sacks
  for (let i = 0, n = 0; i < 700 && n < 110; i++) {
    const x = r.range(10, 124), z = r.range(-272, -162);
    if (!open(x, z, 1.6, 1.6, 0, 2.6) || !ctx.isClear(x, z, 1)) continue;
    n++; ctx.clear(x, z, 0.9);
    const kind = (r() * 3) | 0;
    if (kind === 0) {
      B.box('wood', '#a9783f', [0.85, 0.65, 0.85], [x, 0.4, z], { r: 0, ry: r() * 3 });
      if (r() < 0.6) box('#c59a66', [0.65, 0.5, 0.65], [x + 0.1, 0.97, z], { mat: 'wood', ry: r() * 3 });
    } else if (kind === 1) {
      B.cyl('wood', '#8a5c36', 0.38, 0.38, 0.95, [x, 0.55, z], { seg: 9 });
      for (const y of [0.3, 0.8]) cyl('#4a4440', 0.4, 0.4, 0.07, [x, y, z], { seg: 9 });
    } else {
      for (let k = 0; k < 3; k++) ball(r.pick(['#d8c49a', '#c9b084']), 0.42, [x + Math.cos(k * 2.1) * 0.45, 0.36, z + Math.sin(k * 2.1) * 0.45], { scale: [1, 0.9, 1], detail: 1, ao: true });
    }
  }
}
