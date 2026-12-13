// Lantern Alley: the ramen corner and the carton cafe.
import * as THREE from 'three/webgpu';
import * as K from '../props/kit.js';
import { rng } from '../core/rng.js';
import { house } from './town.js';

const PI = Math.PI;

function ramen(B, ctx, x, z) {
  const W = 9.6, D = 8, H = 7.4, zf = D / 2, r = rng(21);
  B.push(x, 0.15, z);
  // ground floor shell with the open counter
  K.wall(B, 'matte', '#c9895a', W, 3.7, zf, [[-0.8, 1.15, 6, 1.85]], 0.4);
  B.box('matte', '#c9895a', [0.4, 3.7, D - 0.4], [-W / 2 + 0.2, 1.85, -0.2]); B.box('matte', '#c9895a', [0.4, 3.7, D - 0.4], [W / 2 - 0.2, 1.85, -0.2]);
  B.box('matte', '#c9895a', [W, 3.7, 0.4], [0, 1.85, -zf + 0.2]);
  B.quad('interior', '#ffffff', 6.4, 2.6, [-0.8, 2.0, zf - 2.2], { rect: 'shopBack', ao: false });
  B.box('wood', '#7c4f30', [6.2, 0.1, 2], [-0.8, 0.35, zf - 1.2]);
  for (let i = 0; i < 3; i++) { B.cyl('matte', '#e9e2d0', 0.24, 0.18, 0.2, [-2.6 + i * 1.7, 1.32, zf - 0.05]); B.cyl('matte', '#7a4b2c', 0.2, 0.2, 0.04, [-2.6 + i * 1.7, 1.43, zf - 0.05]); }
  for (let i = 0; i < 7; i++) B.cyl('matte', ['#5b7f54', '#b34a3a', '#e0b34a'][i % 3], 0.1, 0.1, 0.4, [-3.3 + i * 0.8, 2.3, zf - 2.0]);
  B.box('wood', '#a97345', [6.5, 0.16, 0.85], [-0.8, 1.16, zf + 0.05]);
  B.box('wood', '#6e4529', [6.3, 0.95, 0.18], [-0.8, 0.6, zf - 0.02]);
  for (const sx of [-2.7, -0.8, 1.1]) {
    B.cyl('matte', '#d3412f', 0.42, 0.42, 0.2, [sx, 0.78, zf + 1.05], { seg: 14 });
    B.cyl('matte', '#777d83', 0.08, 0.08, 0.66, [sx, 0.38, zf + 1.05]); B.cyl('matte', '#777d83', 0.3, 0.34, 0.07, [sx, 0.05, zf + 1.05]);
  }
  for (let i = 0; i < 4; i++) B.quad('sign', '#ffffff', 1.45, 0.72, [-3.0 + i * 1.47, 2.66, zf + 0.06], { rect: 'blank', ao: false });
  B.quad('sign', '#ffffff', 5.9, 0.72, [-0.8, 2.68, zf + 0.08], { rect: 'noren', ao: false });
  B.quad('sign', '#ffffff', 0.85, 1.13, [3.6, 2.0, zf + 0.02], { rect: 'menu', ao: false });
  // upper floor
  B.box('matte', '#ecc9a0', [W, H - 3.7, D], [0, 3.7 + (H - 3.7) / 2, 0], { r: 0.08 });
  K.windowUnit(B, -2.3, 6.15, zf, 2.1, 1.3, { frame: '#6e4529' }); K.windowUnit(B, 1.6, 6.15, zf, 2.9, 1.3, { frame: '#6e4529' });
  for (const s of [-1, 1]) { B.push(0, 0, 0, (s * PI) / 2); K.windowUnit(B, s * 1.2, 5.9, W / 2, 1.2, 1); K.windowUnit(B, -s * 1.4, 2.2, W / 2, 1.3, 1.2); B.pop(); }
  B.box('matte', '#8a5540', [W + 0.35, 0.55, D + 0.35], [0, H + 0.22, 0], { r: 0.08 });
  B.box('matte', '#4d4346', [W - 0.3, 0.1, D - 0.3], [0, H + 0.52, 0]);
  K.acUnit(B, -1.6, H + 0.55, -1.2); B.cyl('matte', '#b9bdc0', 0.7, 0.7, 1.1, [2.4, H + 1.1, -1.6]);
  // tiled awning and shop sign
  B.box('rooftile', '#4f6b4c', [W - 0.6, 0.22, 2.1], [-0.3, 3.55, zf + 0.82], { rx: 0.46, r: 0.05 });
  B.box('wood', '#6e4529', [W - 0.5, 0.2, 0.2], [-0.3, 3.1, zf + 1.75]);
  B.box('wood', '#6e4529', [6.5, 1.85, 0.2], [-0.6, 5.0, zf + 0.32], { r: 0.05 });
  B.quad('neon', '#c4c4c4', 6.2, 1.68, [-0.6, 5.0, zf + 0.43], { rect: 'ramenSign', ao: false });
  for (const lx of [-4.1, -1.3, 1.6, 4.0]) {
    B.cyl('matte', '#2b2222', 0.02, 0.02, 0.45, [lx, 3.0, zf + 1.75]);
    B.ball('lantern', '#e8452c', 0.36, [lx, 2.48, zf + 1.75], { scale: [1, 1.18, 1], detail: 2, ao: false });
    for (const dy of [-0.42, 0.42]) B.cyl('matte', '#2b2222', 0.16, 0.16, 0.09, [lx, 2.48 + dy, zf + 1.75]);
  }
  K.ivy(B, -W / 2 + 0.3, 2.9, zf + 0.12, 3.9, 0.55); K.ivy(B, 2.9, 3.6, zf + 0.16, 3.8, 0.4); K.ivy(B, W / 2 - 0.1, 0.2, zf - 0.2, 3, 0.7);
  for (let i = 0; i < 2; i++) {
    B.cyl('matte', '#c23a2c', 0.3, 0.3, 1.45, [W / 2 + 0.45, 0.75, -0.3 - i * 0.7], { seg: 12 });
    B.ball('matte', '#c23a2c', 0.3, [W / 2 + 0.45, 1.47, -0.3 - i * 0.7], { scale: [1, 0.6, 1] });
    B.quad('sign', '#ffffff', 0.26, 0.7, [W / 2 + 0.76, 0.85, -0.3 - i * 0.7], { rect: 'gas', ry: PI / 2, ao: false });
  }
  K.acUnit(B, W / 2 + 0.3, 0.15, 2.1, PI / 2); B.cyl('matte', '#9aa0a3', 0.07, 0.07, H, [W / 2 + 0.1, H / 2, -2.6]);
  // chalkboard
  B.box('wood', '#8a5c36', [0.98, 1.35, 0.1], [-5.3, 0.72, zf + 0.9], { rx: -0.1 });
  B.quad('sign', '#ffffff', 0.85, 1.14, [-5.3, 0.74, zf + 0.965], { rect: 'chalk', rx: -0.1, ao: false });
  for (let i = 0; i < 3; i++) K.plant(B, 3.2 + i * 0.75, 0, zf + 0.7, 0.75 + r() * 0.25, '#8a8f93');
  K.bicycle(B, W / 2 + 1.3, zf + 0.2, -0.35);
  K.plant(B, -W / 2 - 0.3, 0, zf + 0.4, 1.3);
  B.pop();
  ctx.blob(x, z, W * 1.6, D * 1.6); ctx.clear(x, z, 8);
  ctx.pool(x - 1, z + zf + 2, 5.5); ctx.lamp(x - 2.6, 2.4, z + zf + 2.2, '#ff7a3a', 40); ctx.lamp(x + 1.8, 2.4, z + zf + 2.2, '#ff8a40', 40);
}

function cartonCafe(B, ctx, x, z) {
  const W = 7, D = 6.6, H = 9, zf = D / 2, cream = '#f3e4b8';
  B.push(x, 0.15, z);
  B.box('matte', cream, [W, H - 3.4, D], [0, 3.4 + (H - 3.4) / 2, 0], { r: 0.45 });
  // ground floor leaves a recessed garage bay and a stair door
  B.box('matte', cream, [0.5, 3.6, D], [-W / 2 + 0.25, 1.8, 0], { r: 0.2 });
  B.box('matte', cream, [2.3, 3.6, D], [W / 2 - 1.15, 1.8, 0], { r: 0.2 });
  B.box('matte', cream, [W, 3.6, 2.2], [0, 1.8, -D / 2 + 1.1], { r: 0.15 });
  B.quad('interior', '#8a7a66', 4.3, 3.3, [-0.95, 1.75, -D / 2 + 2.22], { rect: 'win2', ao: false });
  for (let i = 0; i < 4; i++) B.box('matte', '#b9a57c', [4.3, 0.12, 0.1], [-0.95, 3.35 - i * 0.14, zf - 0.1], { r: 0 });
  // tiny kei truck in the bay
  B.box('matte', '#5d5368', [2.6, 1.0, 2.3], [-1.0, 0.85, zf - 0.85], { r: 0.2 });
  B.box('matte', '#5d5368', [2.3, 1.0, 1.8], [-1.0, 1.75, zf - 0.95], { r: 0.25 });
  B.quad('matte', '#2c3d49', 1.9, 0.65, [-1.0, 1.82, zf - 0.04], { ao: false });
  for (const s of [-1, 1]) { B.cyl('matte', '#25262a', 0.42, 0.42, 0.35, [-1.0 + s * 1.15, 0.42, zf - 0.1], { rz: PI / 2 }); B.box('head', '#ffefc4', [0.42, 0.24, 0.1], [-1.0 + s * 0.85, 0.9, zf + 0.31], { r: 0.07, ao: false }); }
  B.box('matte', '#d9b274', [2.5, 0.2, 0.2], [-1.0, 0.55, zf + 0.34], { r: 0.07 });
  B.quad('sign', '#ffffff', 0.7, 0.3, [-1.0, 0.55, zf + 0.45], { rect: 'plate', ao: false });
  // stair door on the right
  B.box('matte', '#6b4030', [1.25, 2.7, 0.12], [2.35, 1.35, zf + 0.01]);
  for (let i = 0; i < 5; i++) B.box('wood', '#a0693f', [1.05, 0.1, 0.16], [2.35, 0.25 + i * 0.42, zf + 0.09]);
  // upper window band
  B.box('matte', '#d9c48f', [6.3, 2.2, 0.16], [0, 6.35, zf], { r: 0.06 });
  for (let i = 0; i < 4; i++) K.windowUnit(B, -2.25 + i * 1.5, 6.35, zf + 0.05, 1.2, 1.7, { frame: '#8a4a32', rect: i % 2 ? 'win5' : 'win2', mullion: false, sill: false });
  B.box('wood', '#8a4a32', [6.5, 0.18, 0.55], [0, 5.28, zf + 0.22]);
  B.quad('sign', '#ffffff', 3.9, 0.98, [-1.2, 4.35, zf + 0.02], { rect: 'cafeSign', ao: false });
  B.box('matte', '#d63b2d', [1.9, 1.9, 0.7], [1.9, 3.6, zf + 0.25], { r: 0.25 });
  B.quad('sign', '#ffffff', 1.6, 0.6, [1.9, 3.7, zf + 0.61], { rect: 'crate', ao: false });
  K.ivy(B, 2.7, 3.9, zf + 0.35, 2, 0.45); K.ivy(B, 1.0, 4.2, zf + 0.2, 1.4, 0.3);
  // side faces
  B.push(0, 0, 0, PI / 2); K.windowUnit(B, -0.6, 6.4, W / 2, 1.3, 1.8, { frame: '#8a4a32' }); K.windowUnit(B, 1.6, 2.1, W / 2, 1, 1.4, { frame: '#8a4a32' }); K.acUnit(B, -1.3, 4.2, W / 2 + 0.3); B.box('wood', '#a0693f', [1.8, 0.12, 0.8], [-1.3, 4.14, W / 2 + 0.35]); K.ivy(B, 0.9, 3.4, W / 2 + 0.06, 1.8, 0.4); B.pop();
  B.push(0, 0, 0, -PI / 2); B.quad('sign', '#ffffff', 3.6, 2.4, [0, 6.2, W / 2 + 0.02], { rect: 'cartonLabel', ao: false }); K.windowUnit(B, 0, 2.2, W / 2, 1.4, 1.2); B.pop();
  // folded carton top and bent straw
  B.gable('matte', cream, W - 0.1, 1.5, D - 0.1, [0, H - 0.1, 0], { ry: PI / 2 });
  B.box('matte', '#e7d29a', [W + 0.1, 0.42, 0.4], [0, H + 1.35, 0], { r: 0.1 });
  B.box('matte', '#6f86c9', [2.4, 0.05, 0.6], [-1, H + 0.78, 1.55], { rx: 0.42, r: 0 });
  B.tube('matte', '#f7f3ea', [new THREE.Vector3(0.9, H + 0.5, -0.4), new THREE.Vector3(0.9, H + 2.6, -0.4), new THREE.Vector3(1.2, H + 3.1, -0.4), new THREE.Vector3(2.7, H + 3.15, -0.4)], 0.34, { segs: 18, sides: 10 });
  // two bakery cats napping up top
  for (const [cx, cz, s] of [[-2.1, 1.3, 1], [-0.9, 1.6, 0.8]]) {
    B.push(cx, H + (cz > 1.5 ? 0.85 : 1.0), cz, 0.4, s);
    B.ball('matte', '#f4ece0', 0.42, [0, 0, 0], { scale: [1.3, 0.75, 1], detail: 2 }); B.ball('matte', '#f4ece0', 0.27, [0.48, 0.14, 0.1], { detail: 2 });
    for (const k of [-0.13, 0.13]) B.cone('matte', '#d9a98c', 0.09, 0.17, [0.48, 0.42, 0.1 + k], { seg: 5 });
    B.pop();
  }
  // hanging sign, menu stand, bamboo
  B.box('matte', '#4a3a3a', [1.2, 0.1, 0.1], [-W / 2 - 0.5, 5.6, zf - 0.3]);
  B.box('matte', '#77708a', [0.9, 1.5, 0.4], [-W / 2 - 1, 4.75, zf - 0.3], { r: 0.1 });
  B.quad('neon', '#ffffff', 0.7, 1.05, [-W / 2 - 1, 4.75, zf - 0.08], { rect: 'menu', ao: false });
  B.quad('sign', '#ffffff', 0.62, 0.82, [3.4, 0.7, zf + 0.75], { rect: 'chalk', rx: -0.15, ao: false });
  for (let i = 0; i < 3; i++) {
    const bx = W / 2 + 0.35 + (i % 2) * 0.3, bz = zf - 0.3 - i * 0.5, h = 2 + i * 0.5;
    B.cyl('matte', '#6f9c4c', 0.05, 0.06, h, [bx, h / 2 + 0.4, bz], { seg: 6 });
    for (let k = 0; k < 7; k++) B.ball('matte', '#83ad55', 0.18, [bx + Math.sin(k * 2.4) * 0.3, 1.1 + (k / 7) * h, bz + Math.cos(k * 2.4) * 0.2], { scale: [1.5, 0.35, 0.7], detail: 0, ao: false });
    B.cyl('matte', '#b5673f', 0.3, 0.23, 0.5, [bx, 0.25, bz]);
  }
  B.pop();
  ctx.blob(x, z, W * 1.7, D * 1.7); ctx.clear(x, z, 7);
  ctx.pool(x, z + zf + 2, 4.5); ctx.lamp(x - 1, 2.6, z + zf + 1.4, '#ffd08a', 34);
}

export function buildAlley(B, ctx) {
  ramen(B, ctx, 84, -113);
  cartonCafe(B, ctx, 102.5, -113);
  house(B, ctx, 68, -113.5, 0, 201); house(B, ctx, 115, -113, 0, 202); house(B, ctx, 121, -117.5, 0, 203);
  [[66, -87, PI], [78, -87, PI], [90, -88, PI], [104, -87.5, PI], [116, -87.5, PI], [88, -130, 0], [104, -131, 0]].forEach(([x, z, ry], i) => house(B, ctx, x, z, ry, 210 + i));
  const poles = [[65, -106], [78.3, -105.8], [94, -105.8], [111, -105.8], [127, -111]];
  let prev = null;
  for (const [x, z] of poles) { const tips = K.utilityPole(B, ctx, x, z, PI / 2); if (prev) K.wires(B, prev, tips, 0.7); prev = tips; }
  K.streetLamp(B, ctx, 72, -106, 0); K.streetLamp(B, ctx, 97, -95.5, PI); K.streetLamp(B, ctx, 122, -106, 0);
  K.vending(B, ctx, 93.2, -110.5, 0, '#3f79b5', '#f1ede2'); K.bench(B, 109.5, -107, 0);
  for (let i = 0; i < 4; i++) K.crate(B, 110 + (i % 2) * 0.85, 0.15 + (i > 1 ? 0.6 : 0), -111.5, i * 0.2);
  K.hydrant(B, 63, -108);
}
