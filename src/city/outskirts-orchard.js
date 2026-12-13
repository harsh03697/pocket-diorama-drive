// Orchard Suburbs: detached houses and gardens, a fruit orchard, a playground park and the water tower.
import * as THREE from 'three/webgpu';
import * as K from '../props/kit.js';
import { rng } from '../core/rng.js';
import { roadInfo } from '../world/layout.js';
import { frontage, reserve } from './lots.js';
import { pitched, pyramid, tree, hedge, flowers, strut } from './outskirts-common.js';

const PI = Math.PI;
const WALLS = ['#efe6d4', '#e7c9a9', '#cfe0dc', '#f1d9c5', '#d8d0e4', '#f3e3a8', '#c9d8e6', '#e6b9a8', '#c4d8b4', '#f4f1ea'];
const ROOFS = ['#2f5187', '#8c3b35', '#3f7f7a', '#b36a37', '#55596a', '#6d4a68', '#4f6b45', '#a8453a'];
const DOORS = ['#7a4a32', '#3d5a70', '#a8453a', '#4f6b4a', '#d99a2b', '#f1ede2'];
const CARS = ['#c9473d', '#3b7f9c', '#e3b23c', '#5f8f5a', '#e8e4da', '#7a5a9c'];

function win(B, x, y, z, w = 1.3, h = 1.2, o) { K.windowUnit(B, x, y, z, w, h, o); }
// windows on the two sides and the back of a w x d block
function shell(B, w, d, y) {
  for (const s of [-1, 1]) { B.push(0, 0, 0, (s * PI) / 2); win(B, 0, y, w / 2, 1.2, 1.1); B.pop(); }
  B.push(0, 0, 0, PI); win(B, -w / 4, y, d / 2, 1.1, 1.1); win(B, w / 4, y, d / 2, 1.1, 1.1); B.pop();
}
function body(B, w, h, d, color, mat = 'matte') {
  B.box('matte', '#8b8176', [w + 0.2, 0.4, d + 0.2], [0, 0.2, 0]);
  B.box(mat, color, [w, h, d], [0, h / 2 + 0.2, 0], { r: 0.09 });
}
function chimney(B, x, y, z) {
  B.box('brick', '#a85a42', [0.6, 1.7, 0.6], [x, y, z]);
  B.box('matte', '#4a4745', [0.76, 0.16, 0.76], [x, y + 0.9, z]);
}

// four silhouettes; local origin is the centre of the house, front is +z
const STYLES = [
  function gabled(B, r, wall, roof, door) {
    body(B, 7, 5.4, 5.8, wall, 'siding');
    pitched(B, { y: 5.6, span: 5.8, rise: 2.1, len: 7, ry: PI / 2, wall, roof });
    chimney(B, 2.2, 7.2, -1.1);
    win(B, -1.8, 4.2, 2.9); win(B, 1.8, 4.2, 2.9); win(B, 1.6, 1.8, 2.9, 2, 1.3);
    K.door(B, -1.8, 2.9, { color: door });
    for (const x of [-3, -0.6]) B.box('matte', '#f1ede2', [0.16, 2.7, 0.16], [x, 1.35, 4.2]);
    B.box('rooftile', roof, [3.2, 0.14, 1.8], [-1.8, 2.85, 3.7], { rx: 0.22 });
    B.box('wood', '#b98b5e', [3, 0.22, 1.5], [-1.8, 0.11, 3.65]);
    shell(B, 7, 5.8, 1.8);
  },
  function cottage(B, r, wall, roof, door) {
    body(B, 7.4, 3.2, 5.4, wall, 'matte');
    pitched(B, { y: 3.4, span: 5.4, rise: 2.6, len: 7.4, ry: PI / 2, wall, roof });
    B.push(1.7, 0, 2.7);
    body(B, 3.4, 3.2, 2, wall, 'brick');
    pitched(B, { y: 3.4, z: -0.6, span: 3.4, rise: 1.7, len: 3.2, wall, roof });
    win(B, 0, 1.8, 1, 1.9, 1.3);
    B.box('wood', '#8a5a3a', [2.2, 0.3, 0.4], [0, 0.85, 1.2]);
    for (let i = -2; i <= 2; i++) B.ball('matte', i % 2 ? '#e8695c' : '#f2c230', 0.16, [i * 0.4, 1.1, 1.22], { detail: 0, ao: false, solid: false });
    B.pop();
    K.door(B, -2.3, 2.7, { color: door });
    B.box('matte', wall, [1.5, 1.1, 1.2], [-1.9, 4.5, 1.6]);
    pitched(B, { x: -1.9, y: 5.05, z: 1.6, span: 1.5, rise: 0.7, len: 1.2, wall, roof, over: 0.2 });
    win(B, -1.9, 4.55, 2.2, 0.8, 0.7, { sill: false });
    chimney(B, -3, 5.5, -0.8);
    shell(B, 7.4, 5.4, 1.8);
  },
  function modern(B, r, wall, roof, door) {
    body(B, 7.4, 2.9, 5.8, '#f4f1ea');
    B.box('matte', wall, [4.6, 2.7, 4.8], [-1.2, 4.45, -0.3], { r: 0.1 });
    B.box('matte', '#4a4d52', [4.9, 0.18, 5.1], [-1.2, 5.85, -0.3]);
    B.box('matte', '#4a4d52', [2.8, 0.14, 5.9], [2.4, 3.15, 0]);
    B.box('wood', '#b9854e', [2.2, 2.7, 0.14], [2.4, 1.55, 2.93]);
    win(B, -1.6, 1.6, 2.9, 3, 2, { frame: '#3b3d42' });
    win(B, -1.2, 4.5, 2.1, 3.2, 1.5, { frame: '#3b3d42', sill: false });
    K.door(B, 2.4, 3, { color: door });
    for (let x = 1.2; x <= 3.6; x += 0.6) B.box('matte', '#8b9298', [0.06, 0.8, 0.06], [x, 3.6, 2.85], { solid: false });
    B.box('matte', '#8b9298', [2.6, 0.07, 0.07], [2.4, 4.02, 2.85]);
    K.plant(B, 3, 3.2, -1.5, 1.2);
    for (let i = 0; i < 2; i++) B.box('matte', '#33476a', [1.6, 0.08, 1.2], [-2.2 + i * 1.8, 6.15, -0.4], { rx: 0.3 });
    shell(B, 7.4, 5.8, 1.6);
  },
  function bungalow(B, r, wall, roof, door) {
    body(B, 7.6, 3.2, 6, wall, 'siding');
    pyramid(B, roof, 9, 2.7, 7.6, [0, 3.35, 0]);
    B.box('matte', '#e8e2d4', [8.8, 0.14, 7.4], [0, 3.36, 0]);
    win(B, -2.3, 1.85, 3, 1.5, 1.3); win(B, 2.3, 1.85, 3, 1.5, 1.3);
    K.door(B, 0, 3, { color: door });
    for (const s of [-2.3, 2.3]) for (const k of [-0.95, 0.95]) B.box('matte', roof, [0.3, 1.35, 0.1], [s + k, 1.85, 3.06]);
    chimney(B, 1.8, 5, -1.2);
    shell(B, 7.6, 6, 1.8);
  },
];

function carPart(B, color) {
  B.box('matte', color, [1.7, 0.62, 3.2], [0, 0.68, 0], { r: 0.22 });
  B.box('matte', color, [1.55, 0.55, 1.7], [0, 1.22, -0.2], { r: 0.2 });
  B.box('matte', '#2c3d49', [1.58, 0.32, 1.45], [0, 1.24, -0.2], { r: 0.06 });
  for (const x of [-0.82, 0.82]) for (const z of [-1.05, 1.05]) B.cyl('matte', '#24262a', 0.34, 0.34, 0.24, [x, 0.34, z], { rz: PI / 2, seg: 10 });
  for (const x of [-0.55, 0.55]) { B.box('head', '#fff6dc', [0.3, 0.16, 0.06], [x, 0.74, 1.6], { ao: false }); B.box('tail', '#d6352b', [0.26, 0.16, 0.06], [x, 0.74, -1.6], { ao: false }); }
}

function home(B, ctx, lot, r, n) {
  const d = lot.d, hz = -d / 2 + 4.2, front = d / 2 - 0.2;
  const flip = r() < 0.5 ? -1 : 1; // driveway side
  const wall = r.pick(WALLS), roof = r.pick(ROOFS), door = r.pick(DOORS);
  B.push(lot.x, 0, lot.z, lot.ry);
  // lawn and driveway
  B.box('matte', r.pick(['#789a45', '#6f9440', '#86a04c']), [12.6, 0.05, d - 0.3], [0, 0.03, 0], { r: 0, ao: false });
  B.box('paving', '#b9b2a4', [2.9, 0.09, front - hz + 2.4], [flip * 4.4, 0.05, (front + hz - 2.4) / 2], { r: 0 });
  B.push(-flip * 1.55, 0, hz);
  STYLES[n % STYLES.length](B, r, wall, roof, door);
  B.pop();
  // garage, or a car port, or just a parked car
  const garage = n % 3 !== 2;
  if (garage) {
    B.push(flip * 4.4, 0, hz - 0.5);
    B.box('matte', wall, [2.9, 2.6, 4], [0, 1.3, 0], { r: 0.08 });
    pitched(B, { y: 2.6, span: 2.9, rise: 0.9, len: 4, wall, roof, over: 0.2 });
    B.box('matte', '#e9e6dc', [2.3, 2, 0.1], [0, 1.05, 2.02]);
    for (let i = 1; i < 5; i++) B.box('matte', '#b7b3a8', [2.3, 0.05, 0.04], [0, 0.1 + i * 0.4, 2.08], { solid: false });
    B.pop();
  }
  if (r() < 0.6 && front - (hz + 1.6) > 3.4) { B.push(flip * 4.4, 0, Math.min(front - 1.9, hz + 3.6)); carPart(B, r.pick(CARS)); B.pop(); }
  // path, fence with a gate gap, side hedges
  const doorX = -flip * 1.55 + [-1.8, -2.3, 2.4, 0][n % 4];
  for (let z = hz + 3.9; z < front; z += 0.8) B.box('paving', '#c9c1b0', [1.1, 0.07, 0.6], [doorX, 0.07, z], { r: 0 });
  const fc = r.pick(['#f1ede2', '#e8dfc8', '#c9a878', '#b98a5a']);
  const run = (a, b) => { if (b - a > 0.9) K.fence(B, [[a, front], [b, front]], fc); };
  const gaps = [[doorX - 0.75, doorX + 0.75], [flip * 4.4 - 1.6, flip * 4.4 + 1.6]].sort((a, b) => a[0] - b[0]);
  run(-6.2, gaps[0][0]); run(gaps[0][1], gaps[1][0]); run(gaps[1][1], 6.2);
  const side = -flip * 6.25;
  if (r() < 0.5) hedge(B, side, -d / 2 + 0.4, side, front - 0.4, r.pick(['#4f7d3c', '#5c8a42', '#3d6436']), 0.85);
  else K.fence(B, [[side, -d / 2 + 0.3], [side, front]], fc);
  K.fence(B, [[-6.25, -d / 2 + 0.2], [6.25, -d / 2 + 0.2]], '#b98a5a');
  K.mailbox(B, flip * 2.55, front - 0.35, r.pick(CARS));
  // garden dressing
  flowers(B, doorX - 1.5, front - 0.8, 6, 0.6, r);
  flowers(B, doorX + 1.5, front - 0.8, 5, 0.5, r);
  if (r() < 0.7) K.plant(B, doorX + 0.9, 0.05, hz + 3.9, 0.85);
  // back garden corner: shed, vegetable beds or washing line
  const back = -d / 2 + 1.4, pick = r();
  if (pick < 0.45) {
    B.push(flip * 4.6, 0, back);
    B.box('wood', r.pick(['#a9783f', '#8f6a4a', '#7f8f6a']), [2.3, 1.9, 1.8], [0, 0.95, 0]);
    pitched(B, { y: 1.9, span: 2.3, rise: 0.7, len: 1.8, ry: 0, wall: '#8a6a48', roof: '#55596a', over: 0.18 });
    B.box('matte', '#6d4a2c', [0.8, 1.4, 0.08], [0, 0.7, 0.93]);
    B.pop();
  } else if (pick < 0.75) {
    for (let k = 0; k < 2; k++) {
      B.box('matte', '#6d4a30', [3, 0.22, 0.6], [flip * 4.2, 0.14, back + k * 0.9]);
      for (let i = 0; i < 7; i++) B.ball('matte', k ? '#7fae48' : '#4d8040', 0.19, [flip * 4.2 - 1.25 + i * 0.42, 0.36, back + k * 0.9], { detail: 0, ao: false, solid: false });
    }
  } else {
    for (const x of [2.8, 5.8]) B.box('matte', '#7a6a58', [0.1, 2, 0.1], [flip * x, 1, back]);
    B.box('matte', '#d8d3c4', [3, 0.03, 0.03], [flip * 4.3, 1.95, back], { solid: false });
    for (let i = 0; i < 4; i++) B.box('matte', r.pick(['#f4f1e4', '#7fa8e0', '#e8a09a', '#f2d27a']), [0.5, 0.75, 0.04], [flip * (3.2 + i * 0.72), 1.55, back], { solid: false });
  }
  const step = B.world(doorX, 0, hz + 3.8), lamp = B.world(doorX + 0.95, 2.3, hz + [3, 3.8, 3.1, 3.1][n % 4]);
  const tp = B.world(-flip * 4.9, 0, -d / 2 + 1.8);
  B.pop();
  B.box('bulb', '#fff0c8', [0.18, 0.28, 0.18], [lamp.x, lamp.y, lamp.z], { ao: false, solid: false });
  ctx.pool(step.x, step.z, 2.4);
  ctx.blob(lot.x, lot.z, 12, d * 0.9, lot.ry);
  if (r() < 0.75) tree(B, ctx, tp.x, tp.z, r.range(0.75, 1.05), r.pick(['#5d9a45', '#7aa843', '#4a8550', '#d98a2b']), r() < 0.4 ? '#d9483b' : null);
}

function waterTower(B, ctx, sign, x, z) {
  B.push(x, 0, z);
  const H = 13, a = 3.4, b = 2.4;
  const leg = '#7f8a93';
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    B.box('matte', '#8b8176', [1, 0.6, 1], [sx * a, 0.3, sz * a]);
    strut(B, leg, [sx * a, 0.4, sz * a], [sx * b, H, sz * b], 0.34, { solid: false });
    ctx.solids.add({ x: x + sx * a, z: z + sz * a, r: 0.55, top: H });
  }
  const at = (y) => a + (b - a) * (y / H);
  for (const [y0, y1] of [[0.6, 4.6], [4.6, 8.8], [8.8, H]]) {
    const p = at(y0), q = at(y1);
    for (let k = 0; k < 4; k++) {
      B.push(0, 0, 0, (k * PI) / 2);
      strut(B, leg, [-p, y0, p], [q, y1, q], 0.1); strut(B, leg, [p, y0, p], [-q, y1, q], 0.1); strut(B, leg, [-q, y1, q], [q, y1, q], 0.16);
      B.pop();
    }
  }
  B.cyl('matte', '#5d656d', 0.45, 0.45, H, [0, H / 2, 0], { seg: 10 });
  B.cyl('matte', '#6d7276', 4.3, 4.3, 0.25, [0, H + 0.1, 0], { seg: 20 });
  B.cyl('matte', '#dfe6e4', 3.7, 3.7, 4.2, [0, H + 2.3, 0], { seg: 20, ao: false });
  for (const y of [0.5, 2.3, 4.1]) B.cyl('matte', '#3f7f7a', 3.76, 3.76, 0.22, [0, H + y, 0], { seg: 20, ao: false });
  B.cone('matte', '#a8453a', 4.2, 2.2, [0, H + 5.5, 0], { seg: 20, ao: false });
  B.ball('matte', '#e3b23c', 0.32, [0, H + 6.75, 0], { ao: false });
  for (let i = 0; i < 20; i++) {
    const t = (i / 20) * PI * 2;
    B.box('matte', '#5d656d', [0.08, 0.9, 0.08], [Math.cos(t) * 4.2, H + 0.65, Math.sin(t) * 4.2], { solid: false });
    B.box('matte', '#5d656d', [1.34, 0.07, 0.07], [Math.cos(t + PI / 20) * 4.17, H + 1.1, Math.sin(t + PI / 20) * 4.17], { ry: -(t + PI / 20) + PI / 2, ao: false });
  }
  for (let k = 0; k < 4; k++) sign(B, 'plum', 4.6, [Math.sin((k * PI) / 2) * 3.82, H + 2.4, Math.cos((k * PI) / 2) * 3.82], { ry: (k * PI) / 2 });
  for (const s of [-0.3, 0.3]) B.box('matte', '#4a4d52', [0.07, H, 0.07], [s, H / 2, a + 0.1], { solid: false });
  for (let y = 0.5; y < H; y += 0.45) B.box('matte', '#4a4d52', [0.6, 0.05, 0.05], [0, y, a + 0.1], { solid: false });
  B.pop();
  ctx.blob(x, z, 12, 12);
}

function orchard(B, ctx, sign, r) {
  // fruit rows in the field between the ring road and the west block's houses
  const fruit = ['#d9483b', '#f2a02a', '#8a3f7a', '#e8c23a'];
  let row = 0;
  for (let x = -259; x <= -238; x += 6.6, row++) for (let z = 82; z <= 138; z += 6) {
    if (Math.hypot(x + 250, z - 106) < 9) continue;
    tree(B, ctx, x + r.range(-0.4, 0.4), z + r.range(-0.4, 0.4), r.range(0.85, 1.05), r.pick(['#5d9a45', '#6f9c42', '#4f8a40']), fruit[row % 4]);
    if (r() < 0.18) K.crate(B, x + 1.6, 0, z + r.range(-1, 1), r(), '#c79b5e');
  }
  for (let x = -255.7; x < -240; x += 6.6) B.box('matte', '#9a7a4e', [1.4, 0.04, 60], [x, 0.03, 110], { r: 0, ao: false });
  K.fence(B, [[-263, 79], [-263, 141], [-235.6, 141], [-235.6, 115]], '#b98a5a');
  K.fence(B, [[-235.6, 105], [-235.6, 79], [-263, 79]], '#b98a5a');
  // a picker's ladder and an apple cart
  B.push(-240.5, 0, 112, 0.6);
  for (const s of [-0.35, 0.35]) strut(B, '#b98a52', [s, 0, 0.7], [s * 0.4, 2.6, 0], 0.1);
  for (let y = 0.4; y < 2.4; y += 0.4) B.box('wood', '#b98a52', [0.7 - y * 0.15, 0.07, 0.1], [0, y, 0.7 - y * 0.27], { solid: false });
  B.pop();
  B.push(-237.8, 0, 97, -0.3);
  B.box('wood', '#a9783f', [1.6, 0.5, 2.2], [0, 0.75, 0]);
  for (const s of [-0.95, 0.95]) B.cyl('wood', '#6d4a28', 0.55, 0.55, 0.14, [s, 0.55, 0.3], { rz: PI / 2, seg: 12 });
  for (let i = 0; i < 34; i++) B.ball('matte', r.pick(fruit.slice(0, 2)), 0.17, [r.range(-0.62, 0.62), 1.05 + r() * 0.22, r.range(-0.9, 0.9)], { detail: 0, ao: false, solid: false });
  B.pop();
  B.box('wood', '#8a6648', [0.18, 2.4, 0.18], [-235.6, 1.2, 105]);
  B.box('wood', '#8a6648', [0.18, 2.4, 0.18], [-235.6, 1.2, 115]);
  B.box('wood', '#8a6648', [0.2, 0.5, 10.2], [-235.6, 2.6, 110]);
  sign(B, 'plum', 3.6, [-235.46, 2.62, 110], { ry: PI / 2 });
  sign(B, 'plum', 3.6, [-235.74, 2.62, 110], { ry: -PI / 2 });
}

function park(B, ctx, sign, r) {
  // inside the east block
  const x0 = -194.5, x1 = -173, z0 = 80, z1 = 139, cx = (x0 + x1) / 2;
  reserve(ctx, cx, (z0 + z1) / 2, x1 - x0, z1 - z0);
  B.box('matte', '#739443', [x1 - x0, 0.05, z1 - z0], [cx, 0.03, (z0 + z1) / 2], { r: 0, ao: false });
  B.box('paving', '#c9bfa8', [2.4, 0.09, z1 - z0], [cx, 0.05, (z0 + z1) / 2], { r: 0 });
  B.box('paving', '#c9bfa8', [x1 - x0, 0.09, 2.4], [cx, 0.052, 109], { r: 0 });
  for (const [za, zb] of [[z0, 106], [112, z1]]) { hedge(B, x0, za, x0, zb); hedge(B, x1, za, x1, zb); }
  for (const z of [z0, z1]) { hedge(B, x0, z, cx - 2, z); hedge(B, cx + 2, z, x1, z); }
  for (const x of [cx - 2.2, cx + 2.2]) B.box('wood', '#8a6648', [0.22, 2.8, 0.22], [x, 1.4, z0]);
  B.box('wood', '#8a6648', [4.8, 0.25, 0.25], [cx, 2.95, z0]);
  sign(B, 'park', 3.2, [cx, 3.5, z0 - 0.02], { ry: PI });
  sign(B, 'park', 3.2, [cx, 3.5, z0 + 0.02]);

  // swings
  B.push(-189, 0, 93);
  for (const x of [-2.6, 2.6]) { strut(B, '#d9483b', [x, 0, -1.1], [x, 3, 0], 0.18, { solid: true }); strut(B, '#d9483b', [x, 0, 1.1], [x, 3, 0], 0.18, { solid: true }); }
  B.box('matte', '#d9483b', [5.5, 0.18, 0.18], [0, 3, 0]);
  for (const x of [-1.2, 1.2]) {
    for (const s of [-0.3, 0.3]) B.box('matte', '#4a4d52', [0.04, 2.3, 0.04], [x + s, 1.85, 0], { solid: false });
    B.box('wood', '#3f6fb5', [0.75, 0.1, 0.4], [x, 0.7, 0], { solid: false });
  }
  B.pop();
  // slide with ladder
  B.push(-179.5, 0, 92);
  for (const x of [-0.6, 0.6]) for (const z of [-0.6, 0.6]) B.box('matte', '#3f6fb5', [0.16, 2.2, 0.16], [x, 1.1, z]);
  B.box('wood', '#c79b5e', [1.5, 0.14, 1.5], [0, 1.9, 0]);
  for (const x of [-0.65, 0.65]) B.box('matte', '#e3b23c', [0.08, 0.6, 1.4], [x, 2.55, 0]);
  pyramid(B, '#d9483b', 1.9, 0.8, 1.9, [0, 3.15, 0], 'matte');
  for (const x of [-0.6, 0.6]) B.box('matte', '#e3b23c', [0.08, 1, 0.08], [x, 2.7, 0], { solid: false });
  strut(B, '#e3b23c', [0, 1.95, 0.75], [0, 0.35, 3.3], 0.1, { solid: true });
  B.box('matte', '#e3b23c', [1, 0.1, 3.05], [0, 1.15, 2.05], { rx: Math.atan2(1.6, 2.55) });
  for (const x of [-0.5, 0.5]) B.box('matte', '#d99a2b', [0.1, 0.3, 3.05], [x, 1.3, 2.05], { rx: Math.atan2(1.6, 2.55) });
  for (let i = 0; i < 6; i++) B.box('matte', '#c9ced2', [0.9, 0.08, 0.16], [0, 0.25 + i * 0.3, -1.75 + i * 0.18], { solid: false });
  B.pop();
  // sandbox, see-saw and a little roundabout
  B.box('matte', '#d9bf85', [4.4, 0.12, 4.4], [-188.5, 0.09, 120]);
  for (const [w, d, x, z] of [[5, 0.3, 0, -2.35], [5, 0.3, 0, 2.35], [0.3, 4.4, -2.35, 0], [0.3, 4.4, 2.35, 0]]) B.box('wood', '#b9854e', [w, 0.35, d], [-188.5 + x, 0.18, 120 + z]);
  for (const [x, z, c] of [[-189.4, 119.2, '#d9483b'], [-187.6, 120.8, '#3f6fb5']]) B.cyl('matte', c, 0.24, 0.18, 0.34, [x, 0.32, z], { seg: 8, solid: false });
  B.cone('matte', '#d9bf85', 0.7, 0.6, [-188, 0.4, 119], { solid: false });
  B.cyl('matte', '#4a4d52', 0.3, 0.45, 0.7, [-179.5, 0.35, 118]);
  B.box('wood', '#d9483b', [4.2, 0.16, 0.42], [-179.5, 0.85, 118], { rz: 0.17 });
  B.cyl('matte', '#3f7a52', 1.5, 1.5, 0.22, [-184, 0.55, 130], { seg: 16 });
  for (let i = 0; i < 6; i++) {
    const t = (i / 6) * PI * 2;
    B.box('matte', '#e3b23c', [0.08, 0.9, 0.08], [-184 + Math.cos(t) * 1.25, 1.1, 130 + Math.sin(t) * 1.25]);
    B.box('matte', '#d9483b', [0.07, 0.07, 1.3], [-184 + Math.cos(t + PI / 6) * 1.1, 1.55, 130 + Math.sin(t + PI / 6) * 1.1], { ry: -(t + PI / 6), solid: false });
  }
  for (const [x, z, ry] of [[cx - 2, 100, PI / 2], [cx + 2, 118, -PI / 2], [cx - 2, 130, PI / 2], [-189, 106.8, 0], [-179, 111.3, PI]]) K.bench(B, x, z, ry);
  for (const [x, z] of [[-192, 84], [-176, 84], [-192, 134], [-175.5, 135], [-176, 102], [-192.5, 104]]) tree(B, ctx, x, z, r.range(1, 1.25), r.pick(['#d98a2b', '#5d9a45', '#c89a2e', '#e8a0b4']));
  for (let i = 0; i < 16; i++) flowers(B, r() < 0.5 ? r.range(x0 + 2, cx - 3) : r.range(cx + 3, x1 - 2), r.range(z0 + 3, z1 - 3), 5, 0.7, r);
  // bollard lanterns along the path
  for (let z = 86; z <= 134; z += 12) for (const s of [-1.7, 1.7]) {
    if (Math.abs(z - 109) < 3) continue;
    B.box('matte', '#3f4248', [0.14, 0.8, 0.14], [cx + s, 0.4, z]);
    B.box('bulb', '#fff0c8', [0.24, 0.24, 0.24], [cx + s, 0.92, z], { ao: false, solid: false });
    if (s > 0) ctx.pool(cx, z, 3);
  }
  ctx.lamp(cx, 2.4, 109, '#ffd28a', 34);
}

export function buildOrchard({ B, ctx }, sign) {
  const r = rng(801);
  // small circles keep the orchard's claim tight, so houses can line the west side of Plum Walk
  for (let x = -261; x <= -238; x += 3) for (let z = 80; z <= 140; z += 3) ctx.clear(x, z, 2.6);
  waterTower(B, ctx, sign, -250, 106);
  orchard(B, ctx, sign, r);
  park(B, ctx, sign, r);
  const base = { inside: 'orchard', w: 13, gap: 0.6, setback: 2.8 };
  const lots = [
    ...frontage(ctx, 'lane-mid', { ...base, d: 13 }),
    ...frontage(ctx, 'lane', { ...base, d: 13, sides: [1] }),
    ...frontage(ctx, 'lane', { ...base, d: 10, sides: [-1], setback: 2.4 }),
    ...frontage(ctx, 'lane', { ...base, d: 10, sides: [1] }),
  ];
  lots.forEach((lot, i) => home(B, ctx, lot, r, i + (r() < 0.25 ? 1 : 0)));
  // leftover corners become pocket gardens
  for (let i = 0, n = 0; i < 900 && n < 70; i++) {
    const x = r.range(-262, -145), z = r.range(43, 173);
    if (!ctx.isClear(x, z, 1.8)) continue;
    if (!offRoadPoint(x, z)) continue;
    ctx.clear(x, z, 1.8); n++;
    if (r() < 0.55) tree(B, ctx, x, z, r.range(0.8, 1.15), r.pick(['#5d9a45', '#7aa843', '#4a8550', '#d98a2b', '#c89a2e']), r() < 0.3 ? '#d9483b' : null);
    else flowers(B, x, z, 7, 1, r);
  }
  return lots.length;
}
const offRoadPoint = (x, z) => { const i = roadInfo(x, z); return !i.path || i.d > i.path.width / 2 + 3; };
