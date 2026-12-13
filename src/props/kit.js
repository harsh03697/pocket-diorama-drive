// Small parts used all over: facades, windows, plants, AC units, lamps, poles, clutter.
import * as THREE from 'three/webgpu';
import { rng } from '../core/rng.js';

const R = rng(99);
const PI = Math.PI;

// window on a face whose outward normal is local +z, at depth z
export function windowUnit(B, x, y, z, w, h, o = {}) {
  const frame = o.frame || '#f1ede2';
  B.quad('interior', o.tint || '#ffffff', w, h, [x, y, z + 0.015], { rect: o.rect || `win${R() * 6 | 0}`, ao: false });
  for (const [bw, bh, dx, dy] of [[w + 0.22, 0.11, 0, h / 2 + 0.03], [w + 0.22, 0.11, 0, -h / 2 - 0.03], [0.11, h, -w / 2 - 0.05, 0], [0.11, h, w / 2 + 0.05, 0]])
    B.box('matte', frame, [bw, bh, 0.16], [x + dx, y + dy, z + 0.07], { r: 0.025 });
  if (o.mullion !== false) B.box('matte', frame, [0.06, h, 0.06], [x, y, z + 0.06], { r: 0 });
  if (o.sill !== false) B.box('matte', o.sillColor || '#d5cdbd', [w + 0.4, 0.1, 0.3], [x, y - h / 2 - 0.12, z + 0.14]);
}

// wall slab with rectangular openings [cx, y0, w, h]
export function wall(B, mat, color, W, H, z, openings = [], t = 0.36, y0 = 0) {
  const ops = [...openings].sort((a, b) => a[0] - b[0]);
  let x = -W / 2;
  const slab = (xa, xb, ya, yb) => { if (xb - xa > 0.03 && yb - ya > 0.03) B.box(mat, color, [xb - xa, yb - ya, t], [(xa + xb) / 2, y0 + (ya + yb) / 2, z - t / 2], { r: 0.015 }); };
  for (const [cx, oy, w, h] of ops) {
    slab(x, cx - w / 2, 0, H);
    slab(cx - w / 2, cx + w / 2, 0, oy);
    slab(cx - w / 2, cx + w / 2, oy + h, H);
    x = cx + w / 2;
  }
  slab(x, W / 2, 0, H);
}
export function shopWindow(B, x, y0, w, h, z, frame = '#dfe3e4') {
  B.quad('glass', '#ffffff', w, h, [x, y0 + h / 2, z - 0.05], { ao: false });
  for (const [bw, bh, dx, dy] of [[w + 0.24, 0.14, 0, 0], [w + 0.24, 0.14, 0, h], [0.12, h, -w / 2, h / 2], [0.12, h, w / 2, h / 2], [0.07, h, 0, h / 2]])
    B.box('matte', frame, [bw, bh, 0.18], [x + dx, y0 + dy, z], { r: 0.03 });
}
export function door(B, x, z, o = {}) {
  const h = o.h || 2.5, w = o.w || 1.25, c = o.color || '#e7e4da';
  B.box('matte', c, [w, h, 0.14], [x, h / 2, z + 0.03], { r: 0.035 });
  B.quad('interior', '#ffffff', w * 0.62, h * 0.55, [x, h * 0.62, z + 0.11], { rect: o.rect || 'win1', ao: false });
  B.box('matte', '#8d9196', [0.07, 0.5, 0.09], [x + w * 0.32, h * 0.42, z + 0.14]);
  B.box('matte', '#9b9488', [w + 0.4, 0.16, 0.6], [x, 0.1, z + 0.3]);
}
export function acUnit(B, x, y, z, ry = 0, s = 1) {
  B.push(x, y, z, ry, s);
  B.box('matte', '#d9dbd8', [1.25, 0.85, 0.55], [0, 0.43, 0], { r: 0.07 });
  B.cyl('matte', '#4a4f55', 0.3, 0.3, 0.03, [-0.22, 0.43, 0.285], { rx: PI / 2, seg: 14 });
  for (let i = -2; i <= 2; i++) B.box('matte', '#c3c6c4', [0.62, 0.03, 0.03], [-0.22, 0.43 + i * 0.11, 0.31], { r: 0 });
  for (let i = 0; i < 4; i++) B.box('matte', '#9da2a4', [0.3, 0.03, 0.02], [0.36, 0.22 + i * 0.13, 0.285], { r: 0 });
  B.box('matte', '#6d7276', [1.3, 0.08, 0.6], [0, 0.02, 0]);
  B.pop();
}
export function plant(B, x, y, z, s = 1, pot = '#b5673f', leaf = '#4f7d43') {
  B.cyl('matte', pot, 0.32 * s, 0.23 * s, 0.45 * s, [x, y + 0.22 * s, z], { seg: 9 });
  B.cyl('matte', '#3d2c20', 0.28 * s, 0.28 * s, 0.05 * s, [x, y + 0.45 * s, z], { seg: 9 });
  const n = 5 + (R() * 4 | 0);
  for (let i = 0; i < n; i++) {
    const a = R() * 7, d = R() * 0.3 * s;
    B.ball('matte', i % 3 ? leaf : '#6f9c4c', (0.14 + R() * 0.14) * s, [x + Math.cos(a) * d, y + (0.55 + R() * 0.5) * s, z + Math.sin(a) * d], { scale: [1, 0.8, 1], detail: 0, ao: false });
  }
}
export function ivy(B, x, y, z, h, spread = 0.35) {
  for (let i = 0; i < h * 14; i++) {
    const k = R();
    B.ball('matte', R.pick(['#48713c', '#5c8a42', '#3d6436', '#729a48']), 0.09 + R() * 0.11, [x + (R() - 0.5) * spread * 2 * (1 - k * 0.5), y + k * h, z + R() * 0.12], { detail: 0, ao: false, scale: [1, 0.85, 0.6] });
  }
}
export function crate(B, x, y, z, ry = 0, color = '#a9783f') {
  B.push(x, y, z, ry);
  B.box('wood', color, [0.75, 0.6, 0.6], [0, 0.3, 0], { r: 0.05 });
  B.box('matte', '#6d4a28', [0.79, 0.07, 0.64], [0, 0.45, 0]);
  B.pop();
}
export function carton(B, x, y, z, ry = 0, s = 1) {
  B.push(x, y, z, ry, s);
  B.box('matte', '#b98e5c', [0.8, 0.55, 0.65], [0, 0.28, 0], { r: 0.04 });
  B.box('matte', '#d9c08c', [0.82, 0.02, 0.14], [0, 0.565, 0], { r: 0 });
  B.pop();
}
export function vending(B, ctx, x, z, ry, body = '#e4b32c', top = '#8cc25a') {
  B.push(x, 0, z, ry);
  B.box('matte', body, [1.5, 2.3, 0.9], [0, 1.3, 0], { r: 0.1 });
  B.box('matte', top, [1.6, 0.22, 1], [0, 2.55, 0], { r: 0.08 });
  B.quad('neon', '#b8b8b8', 0.95, 1.35, [-0.18, 1.62, 0.462], { rect: 'vend', ao: false });
  B.box('matte', '#2b2d30', [0.95, 0.3, 0.08], [-0.18, 0.6, 0.45]);
  for (let i = 0; i < 6; i++) B.box('matte', '#f4f1e8', [0.28, 0.12, 0.05], [0.52, 2.15 - i * 0.2, 0.47]);
  const p = B.world(0, 0.0, 1.4);
  B.pop();
  ctx.pool(p.x, p.z, 1.8);
  ctx.blob(x, z, 2.4, 1.9, ry);
}
export function streetLamp(B, ctx, x, z, ry) {
  B.push(x, 0, z, ry);
  B.cyl('matte', '#5d656d', 0.16, 0.2, 0.7, [0, 0.35, 0]);
  B.cyl('matte', '#79828a', 0.09, 0.12, 5.4, [0, 3, 0]);
  B.tube('matte', '#79828a', [new THREE.Vector3(0, 5.6, 0), new THREE.Vector3(0, 6.15, 0.35), new THREE.Vector3(0, 6.2, 1.4)], 0.08);
  B.box('matte', '#dcd8c4', [0.55, 0.22, 0.95], [0, 6.18, 1.65], { r: 0.09 });
  B.box('bulb', '#fff1cf', [0.38, 0.08, 0.7], [0, 6.04, 1.65], { r: 0.02, ao: false });
  const head = B.world(0, 5.7, 1.65);
  B.pop();
  ctx.blob(x, z, 1.1, 1.1);
  ctx.pool(head.x, head.z, 6.2, 0.21);
  ctx.lamp(head.x, head.y, head.z);
}
export function utilityPole(B, ctx, x, z, ry) {
  B.push(x, 0, z, ry);
  B.cyl('wood', '#8a6648', 0.13, 0.19, 8.2, [0, 4.1, 0], { seg: 8 });
  for (const [y, w] of [[7.8, 2.2], [7.1, 1.6]]) {
    B.box('matte', '#5a4536', [w, 0.13, 0.13], [0, y, 0]);
    for (const k of [-0.46, -0.2, 0.2, 0.46]) B.cyl('matte', '#dfe6e4', 0.055, 0.07, 0.18, [k * w, y + 0.15, 0], { seg: 6 });
  }
  B.cyl('matte', '#8d9398', 0.3, 0.3, 0.8, [0.34, 6.2, 0], { seg: 10 });
  const tips = [-0.9, 0.9].map((k) => B.world(k, 7.96, 0));
  B.pop();
  ctx.blob(x, z, 1, 1);
  return tips;
}
export function wires(B, a, b, sag = 0.55) {
  for (let i = 0; i < a.length; i++) {
    const m = a[i].clone().lerp(b[i], 0.5); m.y -= sag + i * 0.12;
    B.tube('matte', '#24262b', [a[i], a[i].clone().lerp(m, 0.55).setY((a[i].y + m.y * 1.6) / 2.6), m, b[i].clone().lerp(m, 0.55).setY((b[i].y + m.y * 1.6) / 2.6), b[i]], 0.022, { segs: 14, sides: 3, ao: false });
  }
}
export function bicycle(B, x, z, ry, color = '#2a9d9a') {
  B.push(x, 0.15, z, ry);
  for (const wx of [-0.6, 0.6]) {
    B.geo('matte', '#26282c', new THREE.TorusGeometry(0.4, 0.05, 6, 20).toNonIndexed(), { at: [wx, 0.45, 0] });
    for (let i = 0; i < 4; i++) B.box('matte', '#b7bcc0', [0.76, 0.015, 0.015], [wx, 0.45, 0], { rz: (i * PI) / 4, r: 0 });
  }
  const bar = (x1, y1, x2, y2) => B.box('matte', color, [Math.hypot(x2 - x1, y2 - y1), 0.07, 0.07], [(x1 + x2) / 2, (y1 + y2) / 2, 0], { rz: Math.atan2(y2 - y1, x2 - x1), r: 0.02 });
  bar(-0.6, 0.45, -0.05, 0.4); bar(-0.05, 0.4, -0.25, 0.95); bar(-0.6, 0.45, -0.25, 0.95); bar(-0.25, 0.9, 0.4, 0.95); bar(-0.05, 0.4, 0.42, 0.9); bar(0.6, 0.45, 0.35, 1.15);
  B.box('matte', '#3b2a20', [0.34, 0.09, 0.16], [-0.27, 1.03, 0]);
  B.box('matte', '#3b3d42', [0.07, 0.07, 0.5], [0.35, 1.17, 0]);
  B.box('wood', '#b98a52', [0.36, 0.26, 0.34], [0.68, 1.02, 0]);
  B.pop();
}
export function bench(B, x, z, ry) {
  B.push(x, 0, z, ry);
  for (const k of [-0.75, 0.75]) B.box('matte', '#3f4248', [0.1, 0.5, 0.55], [k, 0.3, 0]);
  B.box('wood', '#b9854e', [1.9, 0.1, 0.6], [0, 0.6, 0]);
  B.box('wood', '#b9854e', [1.9, 0.35, 0.08], [0, 1, -0.28], { rx: -0.15 });
  B.pop();
}
export function hydrant(B, x, z) {
  B.cyl('matte', '#cc3b30', 0.19, 0.22, 0.65, [x, 0.45, z]);
  B.ball('matte', '#cc3b30', 0.2, [x, 0.8, z]);
  B.cyl('matte', '#e8d7a8', 0.09, 0.09, 0.54, [x, 0.55, z], { rz: PI / 2 });
}
export function mailbox(B, x, z, color = '#c73a30') {
  B.box('matte', '#444', [0.1, 0.9, 0.1], [x, 0.6, z]);
  B.box('matte', color, [0.55, 0.65, 0.45], [x, 1.3, z], { r: 0.14 });
  B.box('matte', '#2b2b2b', [0.34, 0.05, 0.03], [x, 1.42, z + 0.23], { r: 0 });
}
export function signPost(B, x, z, ry, rect, w, h, y = 2.6) {
  B.push(x, 0, z, ry);
  B.cyl('matte', '#8b9298', 0.06, 0.06, y, [0, y / 2, 0], { seg: 8 });
  B.box('matte', '#b7bcc0', [w + 0.08, h + 0.08, 0.08], [0, y + h / 2, 0]);
  B.quad('sign', '#ffffff', w, h, [0, y + h / 2, 0.05], { rect, ao: false });
  B.pop();
}
export function fence(B, pts, color = '#e8dfc8', y = 0) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], len = Math.hypot(bx - ax, bz - az), ry = Math.atan2(-(bz - az), bx - ax);
    for (let s = 0; s <= len; s += 1.1) B.box('wood', color, [0.16, 1, 0.16], [ax + ((bx - ax) * s) / len, y + 0.5, az + ((bz - az) * s) / len]);
    for (const h of [0.45, 0.82]) B.box('wood', color, [len, 0.1, 0.07], [(ax + bx) / 2, y + h, (az + bz) / 2], { ry });
  }
}
