// Crossroads Town Square: photo shop, electro store and the street that leads to the rails.
import * as THREE from 'three/webgpu';
import * as K from '../props/kit.js';
import { rng } from '../core/rng.js';

const PI = Math.PI;
const FACE = { s: 0, n: PI, w: -PI / 2, e: PI / 2 };
const onFace = (B, face, W, D, fn) => { B.push(0, 0, 0, FACE[face]); const ew = face === 'w' || face === 'e'; fn(ew ? D : W, (ew ? W : D) / 2); B.pop(); };

function inner(B, W, D, H, inset = 1.5) {
  const w = W - inset * 2, d = D - inset * 2;
  B.box('matte', '#8b6a4c', [w, H, d], [0, H / 2, 0]);
  for (const f of ['s', 'n', 'w', 'e']) onFace(B, f, w, d, (fw, z) => B.quad('interior', '#ffffff', fw, H - 0.3, [0, H / 2, z + 0.01], { rect: 'shopBack', ao: false }));
  B.box('wood', '#b98b5e', [W - 0.5, 0.12, D - 0.5], [0, 0.22, 0]);
}

export function photoShop(B, ctx, x, z) {
  const W = 11, D = 10, H = 6.4;
  B.push(x, 0.15, z);
  inner(B, W, D, 3.4);
  B.box('matte', '#f4efe3', [W - 0.2, H - 3.3, D - 0.2], [0, 3.3 + (H - 3.3) / 2, 0]);
  for (const f of ['s', 'w', 'n', 'e']) onFace(B, f, W, D, (fw, zf) => {
    const shop = f === 's' || f === 'w';
    const ops = shop ? [[-fw / 2 + 3, 0.75, 4.2, 2.3], [fw / 2 - 2.2, 0.1, 1.7, 2.95]] : [];
    K.wall(B, 'matte', '#f4efe3', fw, 3.3, zf, ops);
    if (shop) {
      K.shopWindow(B, -fw / 2 + 3, 0.75, 4.2, 2.3, zf, '#2f3b4d');
      K.shopWindow(B, fw / 2 - 2.2, 0.12, 1.7, 2.9, zf, '#2f3b4d');
      B.box('matte', '#c9ced2', [0.08, 0.8, 0.12], [fw / 2 - 1.65, 1.35, zf + 0.12]);
      B.box('matte', '#777f86', [fw - 0.3, 0.3, 0.3], [0, 0.15, zf + 0.04]);
      // display shelves with cameras and film boxes
      for (const y of [1.2, 2]) {
        B.box('wood', '#e3b23c', [4, 0.09, 0.6], [-fw / 2 + 3, y, zf - 0.6]);
        for (let i = 0; i < 6; i++) {
          const px = -fw / 2 + 1.3 + i * 0.68;
          if (y > 1.5) { B.box('matte', '#2a2c30', [0.44, 0.3, 0.3], [px, y + 0.2, zf - 0.6], { r: 0.06 }); B.cyl('matte', '#5b6168', 0.11, 0.11, 0.18, [px, y + 0.2, zf - 0.38], { rx: PI / 2 }); }
          else B.box('matte', ['#d9483b', '#2f9a63', '#f0b429', '#3b6fb8'][i % 4], [0.4, 0.46, 0.25], [px, y + 0.28, zf - 0.6]);
        }
      }
      for (let i = 0; i < 2; i++) B.quad('sign', '#ffffff', 0.8, 1.05, [-fw / 2 + 0.75 + i * 4.55, 1.9, zf + 0.012], { rect: `poster${i + (f === 'w' ? 2 : 0)}`, ao: false });
      // fascia
      B.box('matte', '#1f5fae', [fw + 0.45, 1.75, 0.45], [0, 4.2, zf + 0.12], { r: 0.1 });
      B.quad('neon', '#c9c9c9', fw - 0.3, (fw - 0.3) * 0.1875, [0, 4.2, zf + 0.352], { rect: 'photoSign', ao: false });
      B.box('matte', '#f7c21f', [fw + 0.55, 0.14, 0.75], [0, 3.25, zf + 0.25]);
      K.windowUnit(B, -2.4, 5.75, zf - 0.1, 1.6, 0.75, { sill: false });
      K.windowUnit(B, 2.4, 5.75, zf - 0.1, 1.6, 0.75, { sill: false });
      B.box('matte', '#2f3b4d', [0.16, 0.9, 1.15], [fw / 2 + 0.1, 3.9, zf + 0.6]);
      B.quad('neon', '#ffffff', 1, 0.5, [fw / 2 + 0.01, 3.9, zf + 0.6], { rect: 'digital', ry: -PI / 2, ao: false });
      B.quad('neon', '#ffffff', 1, 0.5, [fw / 2 + 0.19, 3.9, zf + 0.6], { rect: 'digital', ry: PI / 2, ao: false });
    } else {
      K.windowUnit(B, -2.5, 4.9, zf, 1.6, 1.2); K.windowUnit(B, 2.3, 4.9, zf, 1.6, 1.2);
      K.door(B, 2.5, zf);
    }
  });
  // parapet and rooftop garden
  for (const f of ['s', 'w', 'n', 'e']) onFace(B, f, W, D, (fw, zf) => B.box('matte', '#d9d4c8', [fw + 0.3, 0.75, 0.35], [0, H + 0.37, zf - 0.02], { r: 0.1 }));
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 3; j++) B.box('matte', (i + j) & 1 ? '#c7b59a' : '#ded0b8', [1.16, 0.05, 1.16], [i * 1.17, H + 0.04, j * 1.17 + 0.6], { r: 0 });
  B.cyl('wood', '#b07a45', 1.15, 1.15, 0.14, [-0.6, H + 0.95, 0.6], { seg: 18 });
  B.cyl('matte', '#6d4a2c', 0.13, 0.28, 0.9, [-0.6, H + 0.45, 0.6]);
  B.ball('matte', '#6b3b2a', 0.25, [-0.7, H + 1.24, 0.55], { scale: [1.1, 0.85, 1.1] });
  B.cyl('matte', '#6b3b2a', 0.04, 0.06, 0.3, [-0.45, H + 1.24, 0.55], { rz: -0.8 });
  for (const [cx, cz] of [[-0.1, 0.9], [-1.1, 1]]) B.cyl('matte', '#e8e2d2', 0.11, 0.08, 0.16, [cx, H + 1.1, cz]);
  for (const [sx, sz] of [[-2.3, 0.6], [1.1, 0.6], [-0.6, 2.3]]) B.cyl('wood', '#9a6638', 0.42, 0.34, 0.55, [sx, H + 0.33, sz], { seg: 10 });
  [[-4.6, -3.9, 1.7], [-2.7, -4, 1.2], [-0.9, -3.9, 2.1], [1.4, -4, 1.4], [3.5, -3.8, 2.3], [4.6, -1.6, 1.3], [-4.6, 3.9, 1], [4.5, 3.8, 1.5]].forEach(([px, pz, s], i) => K.plant(B, px, H, pz, s, ['#b5673f', '#d8cdb8', '#4a6a8f'][i % 3]));
  K.acUnit(B, -4.4, H + 0.05, 1.1, -PI / 2); K.acUnit(B, -4.4, H + 0.05, -1, -PI / 2); K.acUnit(B, 2.9, H + 0.05, 4.3, 0);
  // wall units, drain pipe, street plates
  onFace(B, 'w', W, D, (fw, zf) => { K.acUnit(B, -3.6, 5, zf + 0.3, 0, 0.9); B.cyl('matte', '#9aa0a3', 0.08, 0.08, H, [-fw / 2 + 0.25, H / 2, zf + 0.15]); B.quad('sign', '#ffffff', 1.5, 0.5, [0.2, 5.85, zf + 0.03], { rect: 'street', ao: false }); });
  B.pop();
  ctx.blob(x, z, W * 1.5, D * 1.5); ctx.clear(x, z, 9);
  ctx.pool(x - W / 2 - 1.6, z, 4.2); ctx.pool(x, z + D / 2 + 1.6, 4.2);
  ctx.lamp(x - W / 2 - 1, 2.6, z + 1, '#ffd9a0', 30); ctx.lamp(x, 2.6, z + D / 2 + 1, '#ffd9a0', 30);
  K.signPost(B, x - W / 2 - 0.6, z + D / 2 + 1.1, -PI / 2, 'oneway', 0.6, 0.9, 2.6);
  K.signPost(B, x - W / 2 + 0.6, z + D / 2 + 1.2, -PI / 2, 'noentry', 0.85, 0.85, 1.7);
  K.signPost(B, x - W / 2 - 0.8, z - 1.6, -PI / 2, 'hours', 0.65, 0.85, 1.4);
  for (let i = 0; i < 3; i++) K.carton(B, x + 4.2 - (i % 2) * 0.9, 0.15 + (i === 2 ? 0.55 : 0), z + D / 2 + 0.6, i * 0.4);
}

export function electroStore(B, ctx, x, z) {
  const W = 12, D = 10.5, H = 4.6;
  B.push(x, 0.15, z);
  inner(B, W, D, H - 0.2, 1.7);
  for (const f of ['w', 'n', 's', 'e']) onFace(B, f, W, D, (fw, zf) => {
    const main = f === 'w' || f === 'n';
    const ops = main ? [[-1.1, 0.85, 5, 2.25], [3.5, 0.1, 1.6, 3]] : [];
    K.wall(B, 'brick', '#b5563c', fw, H, zf, ops);
    // cream render on the lower wall
    let px = -fw / 2;
    const skirt = (a, b, h = 1.9) => B.box('matte', '#d3bfae', [b - a, h, 0.1], [(a + b) / 2, h / 2, zf + 0.04]);
    for (const [cx, oy, w] of ops) { if (cx - w / 2 - px > 0.1) skirt(px, cx - w / 2); if (oy > 0.3) skirt(cx - w / 2, cx + w / 2, oy - 0.02); px = cx + w / 2; }
    skirt(px, fw / 2);
    if (main) {
      K.shopWindow(B, -1.1, 0.85, 5, 2.25, zf + 0.02, '#e1e6e8');
      K.shopWindow(B, 3.5, 0.12, 1.6, 2.95, zf + 0.02, '#e1e6e8');
      for (let i = 0; i < 5; i++) B.box('matte', '#e9e6dc', [1.4, 0.07, 0.1], [3.5, 2.6 + i * 0.11, zf + 0.08]);
      B.box('matte', '#8d949a', [0.08, 0.85, 0.14], [3, 1.3, zf + 0.13]);
      B.flat('sign', '#ffffff', 2, 0.75, [3.5, 0.03, zf + 0.75], { rect: 'welcome', ao: false });
      // CRT monitors on the display plinth
      B.box('wood', '#8a5a3a', [4.8, 0.2, 1], [-1.1, 0.8, zf - 0.75]);
      const crt = (cx, s, scr) => {
        B.box('matte', '#d9d3bb', [1.15 * s, 0.95 * s, 0.7 * s], [cx, 0.92 + 0.6 * s, zf - 0.72], { r: 0.1 });
        B.quad('neon', '#ffffff', 0.82 * s, 0.64 * s, [cx, 0.92 + 0.62 * s, zf - 0.72 + 0.352 * s], { rect: scr, ao: false });
        B.cyl('matte', '#bdb7a1', 0.22 * s, 0.34 * s, 0.14, [cx, 0.98, zf - 0.72]);
      };
      crt(-2.5, 1.15, 'crtG'); crt(-0.7, 0.8, 'crtB'); crt(0.55, 0.62, 'crtG');
      for (let i = 0; i < 5; i++) K.carton(B, 1.1 - (i % 3) * 0.1, 2.0 + i * 0.01, zf - 1.4, 0.2, 0.55);
    } else {
      K.windowUnit(B, -fw / 2 + 2, 3, zf, 2, 0.6, { mullion: false });
      K.acUnit(B, 1.6, 2.4, zf + 0.3, 0, 0.9);
      for (let i = 0; i < 4; i++) B.quad('sign', '#e9e2d2', 0.55, 0.72, [-2 + i * 0.75, 1.25, zf + 0.1], { rect: `poster${i}`, rz: (i - 1.5) * 0.06, ao: false });
    }
  });
  // cream parapet roof
  B.box('matte', '#4a4552', [W - 0.4, 0.2, D - 0.4], [0, H + 0.1, 0]);
  for (const f of ['s', 'w', 'n', 'e']) onFace(B, f, W, D, (fw, zf) => B.box('matte', '#dccfa8', [fw + 0.9, 1.15, 0.55], [0, H + 0.42, zf + 0.12], { r: 0.14 }));
  // rooftop condenser and its cable
  B.box('matte', '#a9b0b4', [2.2, 1.2, 1.8], [1.6, H + 0.8, -1.8], { r: 0.12 });
  B.cyl('matte', '#3b4046', 0.65, 0.65, 0.12, [1.6, H + 1.45, -1.8], { seg: 18 });
  for (let i = -3; i <= 3; i++) B.box('matte', '#e3e6e6', [1.5, 0.05, 0.06], [1.6, H + 1.53, -1.8 + i * 0.18], { r: 0 });
  B.box('amber', '#f2c21d', [0.42, 0.36, 0.04], [1.0, H + 0.8, -0.88]);
  B.tube('matte', '#7a5436', [new THREE.Vector3(1.6, H + 0.3, -0.9), new THREE.Vector3(0, H + 0.26, 0.5), new THREE.Vector3(-1.6, H + 0.26, -0.4), new THREE.Vector3(-3.4, H + 0.4, 1.2)], 0.05, { segs: 24 });
  // the radio-shaped sign, facing the crossroads
  B.push(-W / 2 + 0.55, H + 0.9, 1.2, -PI / 2 - 0.12);
  B.box('matte', '#33434f', [6.4, 2.8, 0.7], [0, 1.45, 0], { r: 0.16 });
  B.quad('neon', '#d0d0d0', 6, 2.5, [0, 1.45, 0.356], { rect: 'electro', ao: false });
  for (const k of [-1.9, -1.15, -0.4]) B.cyl('matte', '#d7d9da', 0.24, 0.26, 0.6, [k, 3.1, 0]);
  B.cyl('matte', '#b9bfc4', 0.07, 0.1, 3, [3.0, 4.1, 0], { rz: -0.32 });
  B.cyl('matte', '#e2e4e4', 0.17, 0.17, 0.55, [3.55, 5.65, 0], { rz: -0.32 });
  B.ball('matte', '#8d949a', 0.3, [2.55, 2.85, 0]);
  B.pop();
  // neon OPEN on a bracket, vending machine, fuse box, notes
  onFace(B, 'w', W, D, (fw, zf) => {
    B.box('matte', '#1b1e2a', [1.75, 0.82, 0.14], [3.5, 3.65, zf + 0.1], { r: 0.08 });
    B.quad('neon', '#ffffff', 1.62, 0.73, [3.5, 3.65, zf + 0.175], { rect: 'open', ao: false });
    B.box('matte', '#3f7a52', [0.7, 0.8, 0.3], [-4.6, 2.7, zf + 0.15]);
    B.box('amber', '#f2c21d', [0.2, 0.18, 0.03], [-4.6, 2.55, zf + 0.32]);
    for (const [nx, ny] of [[-5.3, 1.5], [-4.5, 1.1], [-5, 0.8]]) B.box('matte', '#f2efe4', [0.4, 0.52, 0.02], [nx, ny, zf + 0.1], { r: 0 });
    K.windowUnit(B, -4.6, 3.8, zf, 1.7, 0.5, { sill: false });
  });
  B.pop();
  K.vending(B, ctx, x - W / 2 - 0.62, z + 3.6, -PI / 2);
  ctx.blob(x, z, W * 1.5, D * 1.5); ctx.clear(x, z, 10);
  ctx.pool(x - W / 2 - 2, z - 1, 4.5); ctx.pool(x - 1, z - D / 2 - 1.8, 4.5);
  ctx.lamp(x - W / 2 - 1.2, 2.4, z - 2, '#ffcf90', 34); ctx.lamp(x - W / 2 - 1.2, 3.4, z + 3.6, '#7fd0ff', 22);
}

// Varied little houses that fill the streets.
const WALLS = ['#efe6d4', '#e7c9a9', '#cfe0dc', '#f1d9c5', '#d8d0e4', '#e9e1c8', '#c9d8e6'];
const ROOFS = ['#2f5187', '#8c3b35', '#3f7f7a', '#b36a37', '#55596a', '#6d4a68'];
const AWN = ['#c9473d', '#3b7f9c', '#d99a2b', '#4f8a5b'];
export function house(B, ctx, x, z, ry, seed) {
  const r = rng(seed);
  const w = r.range(6, 8.4), d = r.range(5.6, 7), floors = r() < 0.55 ? 2 : 1, h = floors * 2.9 + 0.3;
  const wallC = r.pick(WALLS), roofC = r.pick(ROOFS), flat = r() < 0.3, shop = r() < 0.45;
  B.push(x, 0, z, ry);
  B.box('matte', '#8b8176', [w + 0.25, 0.45, d + 0.25], [0, 0.22, 0]);
  B.box(r() < 0.5 ? 'siding' : 'matte', wallC, [w, h, d], [0, h / 2 + 0.2, 0], { r: 0.1 });
  const zf = d / 2;
  if (flat) {
    B.box('matte', '#d8d2c4', [w + 0.3, 0.55, d + 0.3], [0, h + 0.42, 0], { r: 0.1 });
    B.box('matte', '#77706a', [w - 0.4, 0.1, d - 0.4], [0, h + 0.72, 0]);
    K.acUnit(B, r.range(-1.5, 1.5), h + 0.75, -1, 0);
    if (r() < 0.7) K.plant(B, r.range(-2, 2), h + 0.75, 1.2, 1.2);
    B.cyl('matte', '#c9cdd0', 0.6, 0.6, 1, [w / 2 - 1.2, h + 1.25, -d / 2 + 1.2]);
  } else {
    B.gable('rooftile', roofC, d + 0.8, 2.2, w + 0.6, [0, h + 0.2, 0], { ry: Math.PI / 2 });
    B.box('matte', '#e8e2d4', [w + 0.7, 0.18, 0.2], [0, h + 0.25, zf + 0.34]);
    B.box('brick', '#a85a42', [0.6, 1.6, 0.6], [w * 0.28, h + 1.7, -0.9]);
    B.box('matte', '#4a4745', [0.75, 0.16, 0.75], [w * 0.28, h + 2.55, -0.9]);
  }
  K.door(B, -w / 2 + 1.3, zf, { color: r.pick(['#7a4a32', '#3d5a70', '#a8453a', '#4f6b4a']) });
  if (shop) {
    K.windowUnit(B, 0.9, 1.75, zf, w - 3.8, 1.5, { rect: 'shopBack' });
    const c = r.pick(AWN), n = Math.floor((w - 2.8) / 0.55);
    for (let i = 0; i < n; i++) B.box('matte', i % 2 ? '#f3ead8' : c, [0.55, 0.1, 1.15], [0.9 - (n * 0.55) / 2 + 0.27 + i * 0.55, 2.82, zf + 0.5], { rx: 0.35, r: 0.02 });
  } else K.windowUnit(B, 1.2, 1.75, zf, 1.7, 1.3);
  if (floors === 2) { K.windowUnit(B, -w / 4, 4.5, zf, 1.4, 1.2); K.windowUnit(B, w / 4, 4.5, zf, 1.4, 1.2); }
  for (const s of [-1, 1]) {
    B.push(0, 0, 0, (s * Math.PI) / 2);
    K.windowUnit(B, 0, floors === 2 ? 4.4 : 1.8, w / 2, 1.3, 1.1);
    if (floors === 2) K.windowUnit(B, -1, 1.7, w / 2, 1.1, 1.1);
    if (r() < 0.6) K.acUnit(B, 1.7, 0.45, w / 2 + 0.32, 0, 0.85);
    B.pop();
  }
  K.windowUnit; // back face
  B.push(0, 0, 0, Math.PI); K.windowUnit(B, 1.3, 1.8, d / 2, 1.3, 1.1); B.pop();
  if (r() < 0.8) K.plant(B, w / 2 - 0.5, 0.15, zf + 0.55, 0.9);
  if (r() < 0.5) K.plant(B, w / 2 - 1.3, 0.15, zf + 0.55, 0.65, '#d8cdb8');
  if (r() < 0.35) K.mailbox(B, -w / 2 + 0.2, zf + 0.75);
  if (r() < 0.3) K.crate(B, w / 2 + 0.55, 0.1, zf - 1, r());
  const door = B.world(-w / 2 + 1.3, 0, zf + 1.2), lamp = B.world(-w / 2 + 2.3, 2.35, zf + 0.12);
  B.pop();
  B.box('bulb', '#fff0c8', [0.18, 0.28, 0.18], [lamp.x, lamp.y, lamp.z], { ao: false });
  ctx.pool(door.x, door.z, 2.6);
  const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry));
  ctx.blob(x, z, w * 1.55, d * 1.55, ry); ctx.clear(x, z, Math.max(w, d) * 0.75);
}

export function buildTown(B, ctx) {
  photoShop(B, ctx, -77.6, -13.6);
  electroStore(B, ctx, -76, 14.6);
  // west side of the crossroads
  house(B, ctx, -101, -12.5, 0, 11); house(B, ctx, -101.5, 13.5, PI, 12);
  house(B, ctx, -112, -12.5, 0, 13); house(B, ctx, -113, 13, PI, 14);
  // main street, shoulder to shoulder
  [-62, -52.5, -43, -33.5, -24, -14.5, -5, 4.5].forEach((x, i) => house(B, ctx, x, -11.4 - (i % 3) * 0.3, 0, 30 + i));
  [-60, -50, -40.5, -28, -18.5, -9, 1, 11].forEach((x, i) => house(B, ctx, x, 11.4 + (i % 2) * 0.4, PI, 50 + i));
  [-58, -36, -13, 9, 24, 52].forEach((x, i) => house(B, ctx, x, (i % 2 ? 22 : -22), i % 2 ? PI : 0, 70 + i));
  // north road up to the loop
  [-28, -40, -53, -66].forEach((z, i) => { house(B, ctx, -101, z, PI / 2, 90 + i); if (i < 3) house(B, ctx, -79, z - 2, -PI / 2, 96 + i); });
  [[18, 12, -PI / 2], [53, -34, -PI / 2], [55, -63, -PI / 2], [27, -30, PI / 2], [-57, -108.5, 0], [-20, -122, 0], [15, -128, 0], [56, -133, 0], [-178, -36, 0.4], [-160, 8, PI]].forEach(([x, z, ry], i) => house(B, ctx, x, z, ry, 120 + i));

  // street furniture
  for (let x = -66; x <= 16; x += 20.5) { K.streetLamp(B, ctx, x, -5.6, 0); K.streetLamp(B, ctx, x + 10, 5.6, PI); }
  K.streetLamp(B, ctx, -96.4, -6, PI / 4); K.streetLamp(B, ctx, -96.4, 6.4, (3 * PI) / 4); K.streetLamp(B, ctx, -83.8, 6.4, (-3 * PI) / 4);
  let prev = null;
  for (let x = -112; x <= 40; x += 19) {
    const tips = K.utilityPole(B, ctx, x === -74 ? -70 : x, x < -88 ? -6.6 : -6.5, PI / 2);
    if (prev) K.wires(B, prev, tips);
    prev = tips;
  }
  K.bench(B, -100.5, -7.6, 0); K.bench(B, -48, 6.6, PI); K.bench(B, -21, -6.7, 0);
  K.hydrant(B, -85, -6.4); K.hydrant(B, -30, 6.2); K.hydrant(B, 14, -6.2);
  K.mailbox(B, -68.5, -6.8); K.vending(B, ctx, -47, -6.9, 0, '#c9463c', '#f1ede2'); K.vending(B, ctx, -19, 7, PI, '#3f79b5', '#f1ede2');
  K.bicycle(B, -55, 6.8, 0.1, '#d9822f'); K.bicycle(B, -9, -6.9, -0.1);
  for (let x = -66; x < 18; x += 7.3) K.plant(B, x, 0.17, x % 2 ? -6.8 : 6.8, 0.8);
  K.signPost(B, 56, -5.8, -PI / 2, 'noentry', 0.9, 0.9, 2);
}
export { FACE };
