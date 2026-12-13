// Foundry Yards: sawtooth sheds, brick chimneys, tanks, pipes, container stacks and a gantry crane.
import * as THREE from 'three/webgpu';
import * as K from '../props/kit.js';
import { rng } from '../core/rng.js';
import { reserve } from './lots.js';
import { strut, barrel, pitched, UP } from './outskirts-common.js';

const PI = Math.PI;
const STEEL = '#6d7680', RUST = '#a8603c';

// w along x; teeth ridges run along x with glazed north faces
function sawShed(B, ctx, sign, name, x, z, w, d, wall, roof, front) {
  const H = 6, teeth = Math.round(d / 5.4), td = d / teeth, rise = 2.5;
  reserve(ctx, x, z, w + 1, d + 1);
  B.push(x, 0, z);
  B.box('matte', '#77706a', [w + 0.3, 0.6, d + 0.3], [0, 0.3, 0]);
  B.box('brick', wall, [w, H, d], [0, H / 2 + 0.2, 0], { r: 0.06 });
  const tooth = new THREE.Shape(); tooth.moveTo(-td / 2, 0); tooth.lineTo(td / 2, 0); tooth.lineTo(-td / 2, rise); tooth.closePath();
  const geo = new THREE.ExtrudeGeometry(tooth, { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2).rotateY(-PI / 2); // profile now lies in z
  const g = geo.index ? geo.toNonIndexed() : geo;
  const slope = Math.hypot(td, rise), a = Math.atan2(rise, td);
  for (let i = 0; i < teeth; i++) {
    const cz = -d / 2 + td * (i + 0.5);
    B.geo('brick', wall, g, { at: [0, H + 0.2, cz], ao: false });
    B.box('corrug', roof, [w + 0.5, 0.18, slope + 0.25], [0, H + 0.2 + rise / 2 + 0.11, cz], { rx: a, r: 0.02, ao: false });
    // the upright glazed face of each tooth
    const gz = cz - td / 2 - 0.02;
    B.box('matte', '#3f4248', [w - 0.3, rise - 0.3, 0.08], [0, H + 0.2 + rise / 2, gz], { ao: false });
    for (let k = -w / 2 + 1; k < w / 2 - 0.5; k += 1.9) B.quad('interior', '#cfe0e8', 1.6, rise - 0.6, [k + 0.3, H + 0.2 + rise / 2, gz - 0.05], { ry: PI, rect: 'blank', ao: false });
    B.cyl('matte', '#9aa0a3', 0.3, 0.3, 0.9, [w / 2 - 1.6 - (i % 2) * 3, H + 2.2, cz + 0.6], { seg: 9, ao: false });
    B.cone('matte', '#5d656d', 0.5, 0.35, [w / 2 - 1.6 - (i % 2) * 3, H + 2.8, cz + 0.6], { seg: 9, ao: false });
  }
  // road-facing wall: roller doors, windows, sign, lamps
  B.push(0, 0, 0, front > 0 ? 0 : PI);
  const zf = d / 2;
  for (const dx of [-w / 4, w / 4]) {
    B.box('matte', '#4a4d52', [4.2, 4.1, 0.14], [dx, 2.2, zf + 0.03]);
    B.box('corrug', '#b7bcc0', [3.7, 3.7, 0.1], [dx, 2, zf + 0.12]);
    for (let y = 0.6; y < 3.8; y += 0.5) B.box('matte', '#8d949a', [3.7, 0.05, 0.04], [dx, y, zf + 0.19], { solid: false });
    for (let k = 0; k < 9; k++) B.box('amber', k % 2 ? '#24262a' : '#e3b23c', [0.4, 0.22, 0.05], [dx - 1.6 + k * 0.4, 4.35, zf + 0.12], { ao: false });
    B.box('bulb', '#fff0c8', [0.4, 0.2, 0.25], [dx, 4.75, zf + 0.2], { ao: false, solid: false });
  }
  for (const dx of [-w / 2 + 1.2, -1.4, 1.4, w / 2 - 1.2]) K.windowUnit(B, dx, 2.6, zf, 1.1, 1.6, { frame: '#d9d4c8' });
  sign(B, name, 6.4, [0, 5.2, zf + 0.2]);
  B.box('matte', '#24262a', [6.55, 1.75, 0.1], [0, 5.2, zf + 0.1], { ao: false });
  const lights = [B.world(-w / 4, 0, zf + 2), B.world(w / 4, 0, zf + 2)];
  B.pop();
  for (const s of [-1, 1]) { B.push(0, 0, 0, (s * PI) / 2); for (let k = -d / 2 + 2; k <= d / 2 - 1.5; k += 3.4) K.windowUnit(B, k, 3.4, w / 2, 1.2, 1.7, { frame: '#d9d4c8' }); B.pop(); }
  B.pop();
  for (const p of lights) ctx.pool(p.x, p.z, 3.6);
  ctx.lamp(lights[0].x, 4.4, lights[0].z, '#ffc070', 36);
  ctx.blob(x, z, w * 1.35, d * 1.35);
}

function chimney(B, ctx, x, z, h) {
  reserve(ctx, x, z, 4, 4);
  B.box('brick', '#9a5240', [3.4, 2.6, 3.4], [x, 1.3, z]);
  B.box('matte', '#d8cbb4', [3.7, 0.3, 3.7], [x, 2.7, z]);
  const rt = 0.95, rb = 1.45;
  B.cyl('brick', '#a8543e', rt, rb, h - 2.8, [x, 2.8 + (h - 2.8) / 2, z], { seg: 14, ao: false });
  for (const k of [0.42, 0.72, 0.9]) {
    const y = 2.8 + (h - 2.8) * k, rr = rb + (rt - rb) * k;
    B.cyl('matte', '#3f3a38', rr + 0.09, rr + 0.09, 0.22, [x, y, z], { seg: 14, ao: false });
  }
  B.cyl('matte', '#e8dfc8', rt + 0.05, rt + 0.05, 1.1, [x, h - 1.5, z], { seg: 14, ao: false });
  B.cyl('matte', '#cc3b30', rt + 0.2, rt + 0.1, 0.55, [x, h - 0.2, z], { seg: 14, ao: false });
  B.cyl('matte', '#24222a', rt - 0.2, rt - 0.2, 0.1, [x, h + 0.1, z], { seg: 12, ao: false });
  for (let y = 3; y < h - 1; y += 0.5) { const rr = rb + (rt - rb) * ((y - 2.8) / (h - 2.8)); B.box('matte', '#4a4d52', [0.5, 0.05, 0.05], [x, y, z + rr + 0.08], { solid: false }); }
  ctx.blob(x, z, 7, 7);
  return UP(x, h + 0.5, z);
}

function tank(B, ctx, x, z, rad, h, color) {
  reserve(ctx, x, z, rad * 2 + 0.6, rad * 2 + 0.6);
  B.cyl('matte', '#77706a', rad + 0.35, rad + 0.35, 0.5, [x, 0.25, z], { seg: 18 });
  B.cyl('matte', color, rad, rad, h, [x, 0.4 + h / 2, z], { seg: 18 });
  for (const k of [0.25, 0.6, 0.95]) B.cyl('matte', STEEL, rad + 0.06, rad + 0.06, 0.16, [x, 0.4 + h * k, z], { seg: 18, ao: false, solid: false });
  B.ball('matte', color, rad, [x, 0.4 + h, z], { scale: [1, 0.32, 1], detail: 2, ao: false });
  B.cyl('matte', STEEL, 0.3, 0.3, 0.5, [x, 0.4 + h + rad * 0.32 + 0.1, z], { seg: 9, ao: false });
  for (const s of [-0.25, 0.25]) B.box('matte', '#4a4d52', [0.07, h + 0.4, 0.07], [x + s, (h + 0.4) / 2, z + rad + 0.12], { solid: false });
  for (let y = 0.6; y < h + 0.4; y += 0.45) B.box('matte', '#4a4d52', [0.5, 0.05, 0.05], [x, y, z + rad + 0.12], { solid: false });
  ctx.blob(x, z, rad * 3.2, rad * 3.2);
}

// pipe through axis-aligned corners, with flanges and posts
function pipe(B, pts, rad, color, posts = true) {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], len = Math.hypot(...d), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    const o = Math.abs(d[1]) > 0.1 ? {} : Math.abs(d[0]) > Math.abs(d[2]) ? { rz: PI / 2 } : { rx: PI / 2 };
    B.cyl('matte', color, rad, rad, len, m, { ...o, seg: 9, ao: false, solid: Math.abs(d[1]) > 0.1 });
    for (let s = 3; s < len - 1; s += 4) B.cyl('matte', '#4a4d52', rad * 1.3, rad * 1.3, 0.18, [a[0] + (d[0] * s) / len, a[1] + (d[1] * s) / len, a[2] + (d[2] * s) / len], { ...o, seg: 9, ao: false, solid: false });
    B.ball('matte', color, rad * 1.15, b, { ao: false, solid: false });
  }
  if (posts) for (const p of pts) if (p[1] > 1.5) B.box('matte', STEEL, [0.22, p[1], 0.22], [p[0], p[1] / 2, p[2]]);
}

function container(B, x, y, z, color, r) {
  B.push(x, y, z);
  B.box('corrug', color, [6, 2.5, 2.4], [0, 1.25, 0], { r: 0.04 });
  for (const sx of [-2.96, 2.96]) for (const sz of [-1.17, 1.17]) B.box('matte', '#3f4248', [0.14, 2.56, 0.14], [sx, 1.28, sz]);
  for (const sy of [0.05, 2.47]) for (const sz of [-1.2, 1.2]) B.box('matte', '#4a4d52', [6, 0.12, 0.08], [0, sy, sz], { solid: false });
  for (const k of [-0.55, -0.2, 0.2, 0.55]) B.box('matte', '#c9ced2', [0.05, 2.2, 0.07], [3.03, 1.25, k * 1.6], { solid: false });
  if (r() < 0.6) B.box('matte', '#f4f1ea', [1.4, 0.5, 0.03], [r.range(-1.6, 1.6), 1.7, 1.22], { solid: false });
  B.pop();
}

function chain(B, ax, az, bx, bz) {
  const len = Math.hypot(bx - ax, bz - az), ry = Math.atan2(-(bz - az), bx - ax), n = Math.ceil(len / 2.4);
  for (let i = 0; i <= n; i++) B.box('matte', '#5d656d', [0.12, 1.7, 0.12], [ax + ((bx - ax) * i) / n, 0.85, az + ((bz - az) * i) / n]);
  for (const h of [0.35, 0.95, 1.55]) B.box('matte', '#8b9298', [len, 0.07, 0.05], [(ax + bx) / 2, h, (az + bz) / 2], { ry, ao: false });
  for (let s = 0.4; s < len; s += 0.6) B.box('matte', '#9aa3a8', [0.04, 1.3, 0.04], [ax + ((bx - ax) * s) / len, 0.95, az + ((bz - az) * s) / len], { r: 0, solid: false });
}

function gantry(B, ctx, x0, x1, z0, z1) {
  const H = 9.5, c = '#e3a92b';
  for (const x of [x0, x1]) {
    for (const z of [z0, z1]) {
      B.box('matte', c, [0.5, H, 0.5], [x, H / 2, z]);
      B.box('matte', '#3f4248', [1.3, 0.5, 0.9], [x, 0.25, z]);
    }
    B.box('matte', c, [0.45, 0.55, z1 - z0 + 0.5], [x, H, (z0 + z1) / 2], { ao: false });
    strut(B, c, [x, H - 2.6, z0], [x, H, z0 + 3], 0.22); strut(B, c, [x, H - 2.6, z1], [x, H, z1 - 3], 0.22);
  }
  const mz = (z0 + z1) / 2;
  for (const s of [-0.8, 0.8]) B.box('matte', c, [x1 - x0 + 2, 0.7, 0.3], [(x0 + x1) / 2, H + 0.65, mz + s], { ao: false });
  for (let x = x0; x <= x1; x += 2.2) B.box('matte', '#24262a', [0.9, 0.5, 0.05], [x, H + 0.65, mz + 0.97], { r: 0, ao: false });
  const tx = x0 + (x1 - x0) * 0.36;
  B.box('matte', '#c9473d', [1.6, 0.8, 2.1], [tx, H + 1.3, mz], { ao: false });
  B.box('interior', '#cfd6da', [1.2, 0.8, 0.9], [tx, H - 0.2, mz], { ao: false });
  for (const s of [-0.6, 0.6]) B.box('matte', '#24262b', [0.05, 4, 0.05], [tx + s, H - 2.3, mz], { solid: false });
  B.box('matte', '#3f4248', [6.1, 0.25, 2.5], [tx, H - 4.4, mz], { ao: false, solid: false });
  return [tx, H - 4.5 - 2.5, mz];
}

export function buildFoundry({ B, ctx, scene }, sign) {
  const r = rng(803);
  // yard floors
  B.box('paving', '#9d948a', [40, 0.08, 29], [172, 0.05, -136], { r: 0, ao: false });
  B.box('paving', '#9d948a', [42, 0.08, 36], [173, 0.052, -90.5], { r: 0, ao: false });

  sawShed(B, ctx, sign, 'foundry', 165.5, -138.5, 22, 21, '#a85640', '#6f7a84', 1);
  sawShed(B, ctx, sign, 'steel', 164, -98, 20, 15.5, '#8f7a68', '#8c4a3c', -1);
  const vents = [chimney(B, ctx, 181, -146.5, 24), chimney(B, ctx, 180.5, -137, 18.5)];
  tank(B, ctx, 187.5, -128.5, 3.4, 6.4, '#d9d4c8');
  tank(B, ctx, 184, -97, 3, 8, '#7fa39c');
  tank(B, ctx, 184, -104.3, 2.2, 5, '#c9724a');

  // process pipes, including a pipe bridge over Foundry Road
  pipe(B, [[176.5, 4.6, -131], [184.6, 4.6, -131], [184.6, 4.6, -129]], 0.32, RUST);
  pipe(B, [[176.5, 6.2, -143], [179.4, 6.2, -143], [179.4, 6.2, -137]], 0.26, '#8d949a');
  for (const [dx, col] of [[0, '#c9a23a'], [0.9, '#8d949a']]) pipe(B, [[177.6 + dx, 0.4, -123], [177.6 + dx, 6.6, -123], [177.6 + dx, 6.6, -106.5], [177.6 + dx, 3.4, -106.5], [180.8, 3.4, -104.3 + dx], [182, 3.4, -104.3 + dx]], 0.24, col, false);
  for (const z of [-123.2, -106.3]) { for (const x of [177, 179]) B.box('matte', STEEL, [0.24, 6.3, 0.24], [x, 3.15, z]); B.box('matte', STEEL, [2.4, 0.2, 0.24], [178, 6.25, z], { ao: false }); }
  for (const x of [177, 179]) B.box('matte', STEEL, [0.16, 0.16, 17], [x, 6.2, -114.8], { ao: false });
  pipe(B, [[154, 0.55, -125.6], [172, 0.55, -125.6]], 0.2, '#5f7f8a', false);

  // containers under the gantry, more along the rail side
  const cols = ['#b5473a', '#3f7d68', '#3e6fb5', '#d9a03a', '#8a5a9a', '#6d7680', '#c96a32'];
  const hook = gantry(B, ctx, 166, 190, -86.5, -74);
  reserve(ctx, 178, -80, 24, 13);
  for (const [x, z, n] of [[171, -83.4, 2], [171, -77, 1], [184.6, -83.4, 3], [184.6, -77, 2], [177.8, -77.2, 1]]) for (let k = 0; k < n; k++) container(B, x + (k ? r.range(-0.25, 0.25) : 0), k * 2.54, z, r.pick(cols), r);
  container(B, hook[0], hook[1], hook[2], '#3f7d68', r);
  reserve(ctx, 156, -80, 8, 12);
  container(B, 156.5, 0, -84, '#c96a32', r); container(B, 156.5, 0, -81.2, '#3e6fb5', r); container(B, 156.5, 2.54, -82.6, '#b5473a', r);

  // fences with gate gaps to the road
  chain(B, 152, -122, 160, -122); chain(B, 171, -122, 175.5, -122);
  chain(B, 182, -120.5, 192, -120.5);
  chain(B, 152, -122, 152, -154); chain(B, 152, -154, 185, -154);
  chain(B, 152, -108.6, 158, -108.6); chain(B, 170, -108.6, 175.5, -108.6); chain(B, 181, -108.6, 194, -108.6);
  chain(B, 152, -108.6, 152, -72); chain(B, 152, -71.5, 194, -71.5); chain(B, 194, -72, 194, -108.6);

  // yard clutter: barrels, pallets, ingots, a forklift
  for (const [x, z] of [[153.8, -126], [154.6, -126.6], [153.7, -127.3], [188, -92], [189, -92.6], [188.6, -91.2], [175.5, -92], [175.6, -93.2], [186, -139]]) barrel(B, x, z, r.pick(['#3f6f8a', '#a8453a', '#e3b23c', '#4f6b4a']));
  for (let i = 0; i < 4; i++) {
    const x = 175.8, z = -96 - i * 0.01;
    B.box('wood', '#b98e5c', [1.6, 0.14, 1.2], [x, 0.16 + i * 0.16, z]);
  }
  for (let k = 0; k < 3; k++) for (let i = 0; i < 4 - k; i++) B.box('matte', k % 2 ? '#c9ced2' : '#a9b0b4', [1.5, 0.3, 0.45], [190, 0.25 + k * 0.32, -101 + i * 0.55 + k * 0.27], { r: 0.08 });
  for (let k = 0; k < 40; k++) B.ball('matte', r.pick(['#3a3438', '#4a4240', '#8a4a30']), r.range(0.3, 0.7), [187 + r.range(-2.4, 2.4), 0.2 + r() * 0.5, -149 + r.range(-2.2, 2.2)], { detail: 0, ao: false, scale: [1, 0.7, 1] });
  reserve(ctx, 187, -149, 6, 6);
  B.push(178, 0, -90, 0.7);
  B.box('matte', '#e3a92b', [1.3, 0.8, 2], [0, 0.75, 0], { r: 0.18 });
  for (const s of [-0.55, 0.55]) for (const z of [-0.7, 0.55]) B.box('matte', '#3f4248', [0.08, 1.3, 0.08], [s, 1.8, z]);
  B.box('matte', '#3f4248', [1.3, 0.1, 1.45], [0, 2.45, -0.08]);
  for (const s of [-0.4, 0.4]) { B.box('matte', '#4a4d52', [0.12, 2.4, 0.12], [s, 1.3, 1.1]); B.box('matte', '#4a4d52', [0.14, 0.08, 1], [s, 0.35, 1.65]); }
  for (const x of [-0.72, 0.72]) for (const z of [-0.65, 0.65]) B.cyl('matte', '#24262a', 0.38, 0.38, 0.3, [x, 0.4, z], { rz: PI / 2, seg: 10 });
  B.pop();
  // floodlight masts
  for (const [x, z] of [[153.5, -73], [192.5, -88], [176, -152.5]]) {
    B.box('matte', STEEL, [0.24, 9, 0.24], [x, 4.5, z]);
    B.box('matte', '#3f4248', [1.2, 0.45, 0.4], [x, 9.1, z]);
    for (const s of [-0.3, 0.3]) B.box('bulb', '#fff0c8', [0.4, 0.28, 0.06], [x + s, 9.08, z + 0.22], { ao: false, solid: false });
    ctx.pool(x, z + 3, 6); ctx.lamp(x, 8.6, z + 1, '#ffd9a0', 60);
  }
  // the rest of the foundry rectangle is spoken for
  reserve(ctx, 172, -137, 38, 34); reserve(ctx, 173, -90, 42, 36);

  // chimney smoke: soft grey puffs rising and drifting
  const N = 9, mat = new THREE.MeshStandardMaterial({ color: '#d9d4cc', roughness: 1, transparent: true, opacity: 0.55, depthWrite: false });
  const smoke = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), mat, N * vents.length);
  smoke.castShadow = false; smoke.frustumCulled = false;
  scene.add(smoke);
  const o = new THREE.Object3D();
  return (t) => {
    vents.forEach((v, j) => {
      for (let i = 0; i < N; i++) {
        const k = (t * 0.11 + i / N + j * 0.37) % 1;
        o.position.set(v.x + k * k * 7 + Math.sin(i * 2.4) * k, v.y + k * 9, v.z + Math.cos(i * 1.7) * k * 1.4 - k * 2);
        o.scale.setScalar((0.55 + k * 1.5) * Math.min(1, (1 - k) * 2.2) * Math.min(1, k * 8));
        o.updateMatrix();
        smoke.setMatrixAt(j * N + i, o.matrix);
      }
    });
    smoke.instanceMatrix.needsUpdate = true;
  };
}
