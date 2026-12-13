// Vehicles are authored facing +x, width along z. The same code makes driven and parked ones.
import * as THREE from 'three/webgpu';
import { Builder } from '../core/builder.js';
import { sheepParts } from '../props/sheep.js';

const PI = Math.PI;
const DARK = '#2c3d49', TRIM = '#c5cbd0', BLACK = '#24262a';

// a painted window (or lit interior) with a black surround on both flanks
function sideWin(B, x, y, w, h, hw, o = {}) {
  for (const s of [1, -1]) {
    B.box('matte', o.frame || BLACK, [w + 0.1, h + 0.1, 0.04], [x, y, s * (hw + 0.005)], { r: 0, ao: false });
    B.quad(o.glow ? 'interior' : 'matte', o.glow ? '#cfd6da' : DARK, w, h, [x, y, s * (hw + 0.03)], { ry: s > 0 ? 0 : PI, rect: o.glow ? o.glow : undefined, ao: false });
    if (!o.glow) B.box('matte', '#7f9aa8', [w * 0.12, h * 0.8, 0.01], [x + w * 0.22, y, s * (hw + 0.033)], { rz: -0.5, r: 0, ao: false });
  }
}
function lamps(B, xf, xr, y, hw) {
  for (const s of [1, -1]) {
    B.box('head', '#fff6dc', [0.08, 0.2, 0.34], [xf, y, s * (hw - 0.3)], { r: 0.02, ao: false });
    B.box('amber', '#ffb02a', [0.08, 0.14, 0.14], [xf, y, s * (hw - 0.06)], { r: 0.02, ao: false });
    B.box('tail', '#d6352b', [0.08, 0.34, 0.2], [xr, y + 0.05, s * (hw - 0.16)], { r: 0.02, ao: false });
  }
}
function arches(B, xs, r, hw, color) {
  for (const x of xs) for (const s of [1, -1]) {
    B.box('matte', BLACK, [r * 2.35, r * 1.2, 0.06], [x, r * 1.15, s * (hw - 0.005)], { r: 0, ao: false });
    B.box('matte', color, [r * 2.6, 0.13, 0.16], [x, r * 1.82, s * (hw + 0.03)], { r: 0.04, ao: false });
  }
}
function mirrors(B, x, y, hw, color) {
  for (const s of [1, -1]) {
    B.box('matte', BLACK, [0.08, 0.07, 0.28], [x, y, s * (hw + 0.14)], { ao: false });
    B.box('matte', color, [0.14, 0.34, 0.2], [x, y + 0.1, s * (hw + 0.3)], { r: 0.05, ao: false });
  }
}
function plates(B, xf, xr, y) {
  B.quad('sign', '#ffffff', 0.55, 0.27, [xf, y, 0], { ry: PI / 2, rect: 'plate', ao: false });
  B.quad('sign', '#ffffff', 0.55, 0.27, [xr, y, 0], { ry: -PI / 2, rect: 'plate', ao: false });
}

export function wheel(B, r, x, z) {
  const s = Math.sign(z) || 1;
  B.cyl('matte', '#25262a', r, r, 0.36, [x, r, z], { rx: PI / 2, seg: 16, ao: false });
  B.cyl('matte', '#c9ced3', r * 0.56, r * 0.56, 0.06, [x, r, z + s * 0.18], { rx: PI / 2, seg: 14, ao: false });
  B.cyl('matte', '#6c737a', r * 0.2, r * 0.2, 0.07, [x, r, z + s * 0.2], { rx: PI / 2, seg: 8, ao: false });
  for (let i = 0; i < 2; i++) B.box('matte', '#868d94', [r * 0.95, r * 0.13, 0.02], [x, r, z + s * 0.215], { rz: (i * PI) / 2, r: 0, ao: false });
}

export const SPECS = {
  pickup: { name: 'Orange Pickup', r: 0.5, hw: 1.04, axles: [1.55, -1.5], top: 16, accel: 9, turn: 2.0, roll: 1, len: 5.1 },
  taxi: { name: 'Red Taxi', r: 0.42, hw: 0.96, axles: [1.45, -1.4], top: 18, accel: 11, turn: 2.6, roll: 0.7, len: 4.7 },
  bus: { name: 'Mini Bus', r: 0.5, hw: 1.18, axles: [2.0, -1.7], top: 13, accel: 6, turn: 1.6, roll: 1.2, len: 6.3 },
  camper: { name: 'Pastel Camper', r: 0.48, hw: 1.17, axles: [1.95, -1.55], top: 13.5, accel: 5.5, turn: 1.5, roll: 2.1, len: 6.3 },
};

const bodies = {
  pickup(B) {
    const c = '#e2671f', hw = 1.0;
    B.profile('matte', c, [[-2.5, 0.55], [2.5, 0.55], [2.55, 1.2], [2.3, 1.45], [1.15, 1.55], [-0.45, 1.55], [-0.45, 0.95], [-2.5, 0.95]], hw * 2);
    for (const s of [1, -1]) { B.box('matte', c, [2.1, 0.55, 0.14], [-1.45, 1.2, s * (hw - 0.07)]); B.box('matte', '#b8501a', [2.2, 0.09, 0.2], [-1.45, 1.51, s * (hw - 0.07)]); }
    B.box('matte', c, [0.14, 0.55, hw * 2 - 0.2], [-2.43, 1.2, 0]);
    B.box('wood', '#8a5c36', [2.0, 0.08, hw * 2 - 0.25], [-1.45, 0.98, 0]);
    B.profile('matte', c, [[-0.45, 1.5], [1.2, 1.5], [0.8, 2.3], [-0.45, 2.3]], 1.86);
    B.box('matte', '#f2d9b8', [1.35, 0.1, 1.9], [0.15, 2.34, 0]);
    sideWin(B, 0.12, 1.93, 0.85, 0.52, 0.93);
    B.quad('matte', DARK, 1.6, 0.72, [1.045, 1.93, 0], { ry: PI / 2, rx: -0.46, ao: false });
    B.quad('matte', DARK, 1.3, 0.42, [-0.46, 1.98, 0], { ry: -PI / 2, ao: false });
    for (const s of [1, -1]) B.box('matte', '#f3b61f', [3.2, 0.12, 0.02], [0.7, 1.13, s * (hw + 0.01)], { r: 0, ao: false });
    B.box('matte', TRIM, [0.22, 0.26, hw * 2 + 0.08], [2.55, 0.68, 0]); B.box('matte', TRIM, [0.2, 0.24, hw * 2 + 0.08], [-2.55, 0.68, 0]);
    B.box('matte', BLACK, [0.06, 0.34, 0.95], [2.555, 1.07, 0]);
    for (let i = -1; i <= 1; i++) B.box('matte', TRIM, [0.07, 0.04, 0.9], [2.57, 1.07 + i * 0.1, 0], { r: 0 });
    arches(B, this.axles, this.r, hw, '#b8501a'); mirrors(B, 1.1, 1.55, hw, c);
    lamps(B, 2.56, -2.52, 1.08, hw); plates(B, 2.67, -2.66, 0.68);
  },
  taxi(B) {
    const c = '#c9302a', hw = 0.93;
    B.profile('matte', c, [[-2.3, 0.45], [2.3, 0.45], [2.35, 0.98], [2.1, 1.1], [0.9, 1.18], [-1.3, 1.18], [-2.25, 1.08]], hw * 2);
    B.profile('matte', '#e9ecec', [[-1.5, 1.15], [1.05, 1.15], [0.45, 1.84], [-0.95, 1.84]], 1.7);
    sideWin(B, -0.62, 1.47, 0.7, 0.45, 0.85); sideWin(B, 0.2, 1.47, 0.62, 0.45, 0.85);
    B.quad('matte', DARK, 1.5, 0.76, [0.775, 1.5, 0], { ry: PI / 2, rx: -0.72, ao: false });
    B.quad('matte', DARK, 1.5, 0.68, [-1.25, 1.5, 0], { ry: -PI / 2, rx: -0.68, ao: false });
    B.box('matte', '#f4f4ee', [0.42, 0.24, 0.74], [-0.2, 1.98, 0], { r: 0.06 });
    for (const s of [1, -1]) {
      B.quad('neon', '#ffffff', 0.62, 0.22, [-0.2 + s * 0.213, 1.98, 0], { ry: (s * PI) / 2, rect: 'taxiSign', ao: false });
      B.quad('sign', '#ffffff', 0.55, 0.33, [0.25, 0.83, s * (hw + 0.005)], { ry: s > 0 ? 0 : PI, rect: 'taxiDoor', ao: false });
      B.box('matte', TRIM, [4.4, 0.05, 0.02], [0, 1.08, s * (hw + 0.005)], { r: 0, ao: false });
    }
    B.box('matte', TRIM, [0.2, 0.2, hw * 2 + 0.06], [2.34, 0.55, 0]); B.box('matte', TRIM, [0.2, 0.2, hw * 2 + 0.06], [-2.32, 0.55, 0]);
    for (let i = 0; i < 3; i++) B.box('matte', TRIM, [0.05, 0.05, 0.9], [2.36, 0.72 + i * 0.09, 0], { r: 0 });
    arches(B, this.axles, this.r, hw, '#a4241f'); mirrors(B, 1.05, 1.18, hw, c);
    lamps(B, 2.35, -2.32, 0.82, hw); plates(B, 2.45, -2.43, 0.55);
  },
  bus(B) {
    const c = '#f2e7c6', hw = 1.15, red = '#bf2f2c';
    B.profile('matte', c, [[-3.1, 0.55], [3.05, 0.55], [3.15, 1.5], [3.0, 2.95], [-3.05, 2.95], [-3.15, 1.5]], hw * 2, [0, 0, 0], { bevel: 0.14 });
    for (let x = -2.45; x <= 1.4; x += 0.92) sideWin(B, x, 2.05, 0.74, 0.8, hw);
    sideWin(B, 2.45, 2.0, 0.7, 0.9, hw);
    for (const s of [1, -1]) {
      for (const [y, h] of [[1.28, 0.2], [1.02, 0.07]]) B.box('matte', red, [6.12, h, 0.02], [0, y, s * (hw + 0.008)], { r: 0, ao: false });
      B.box('matte', red, [0.9, 0.18, 0.025], [1.35, 1.6, s * (hw + 0.01)], { rz: 0.8, r: 0, ao: false });
    }
    B.box('matte', BLACK, [0.04, 1.85, 0.8], [1.9, 1.55, hw + 0.01], { ry: PI / 2, r: 0 });
    B.quad('matte', DARK, 0.7, 1.75, [1.9, 1.56, hw + 0.035], { ao: false });
    B.box('matte', BLACK, [0.06, 1.05, hw * 1.9], [3.1, 2.05, 0], { rz: 0.1, r: 0, ao: false });
    for (const s of [1, -1]) B.quad('matte', DARK, hw * 0.88, 0.94, [3.145, 2.05, s * 0.54], { ry: PI / 2, rx: -0.1, ao: false });
    B.box('matte', BLACK, [0.1, 0.46, 1.9], [3.02, 2.74, 0], { r: 0.03, ao: false });
    B.quad('neon', '#ffffff', 1.8, 0.39, [3.075, 2.74, 0], { ry: PI / 2, rect: 'busBoard', ao: false });
    B.quad('matte', DARK, 1.9, 0.85, [-3.14, 2.05, 0], { ry: -PI / 2, ao: false });
    B.box('matte', red, [0.04, 0.2, hw * 2 - 0.2], [3.17, 1.28, 0], { r: 0 });
    B.box('matte', '#d9d4c0', [1.8, 0.28, 1.4], [-0.9, 3.08, 0], { r: 0.1 });
    B.cyl('matte', '#d9d4c0', 0.35, 0.4, 0.12, [1.5, 3.0, 0], { seg: 14 });
    B.box('matte', TRIM, [0.24, 0.3, hw * 2 + 0.08], [3.14, 0.66, 0]); B.box('matte', TRIM, [0.24, 0.3, hw * 2 + 0.08], [-3.14, 0.66, 0]);
    arches(B, this.axles, this.r, hw, '#d5c9a4'); mirrors(B, 3.0, 2.05, hw, c);
    lamps(B, 3.17, -3.17, 0.98, hw); plates(B, 3.28, -3.28, 0.66);
  },
  camper(B) { motorhome(B, { c: '#f1efe7', band: '#4f93b4' }); arches(B, this.axles, this.r, 1.15, '#3f7894'); },
};

export function motorhome(B, { c, band, lit = true }) {
  const hw = 1.14;
  B.profile('matte', c, [[-3.1, 0.6], [1.35, 0.6], [1.35, 2.25], [2.85, 2.35], [3.0, 2.75], [2.55, 3.2], [-3.05, 3.2], [-3.15, 1.8]], hw * 2, [0, 0, 0], { bevel: 0.1 });
  B.profile('matte', c, [[1.3, 0.6], [3.15, 0.6], [3.2, 1.3], [2.95, 1.45], [2.4, 1.55], [2.0, 2.3], [1.3, 2.3]], 2.12);
  for (const s of [1, -1]) {
    B.box('matte', band, [4.5, 0.55, 0.02], [-0.85, 0.95, s * (hw + 0.008)], { r: 0, ao: false });
    B.box('matte', band, [1.8, 0.45, 0.02], [2.22, 0.92, s * (1.06 + 0.008)], { r: 0, ao: false });
    for (const y of [1.4, 2.6, 2.95]) B.box('matte', '#d3d5d2', [4.4, 0.04, 0.02], [-0.85, y, s * (hw + 0.008)], { r: 0, ao: false });
  }
  const g = lit ? 'win1' : undefined;
  sideWin(B, -1.0, 2.0, 1.15, 0.62, hw, { glow: g }); sideWin(B, 0.75, 2.05, 0.6, 0.45, hw, { glow: lit ? 'win4' : undefined });
  sideWin(B, 2.0, 2.78, 0.75, 0.34, hw, { glow: lit ? 'win0' : undefined });
  sideWin(B, 1.82, 1.82, 0.55, 0.55, 1.06);
  B.box('matte', '#dfe2e0', [0.72, 1.85, 0.05], [-2.3, 1.55, hw + 0.01], { r: 0.02 });
  B.box('matte', DARK, [0.36, 0.5, 0.02], [-2.3, 2.05, hw + 0.04], { r: 0, ao: false });
  B.quad('matte', DARK, 1.85, 0.72, [2.215, 1.93, 0], { ry: PI / 2, rx: -0.49, ao: false });
  B.quad(lit ? 'interior' : 'matte', lit ? '#c8d0d4' : DARK, 1.8, 0.36, [2.82, 2.93, 0], { ry: PI / 2, rx: -0.78, rect: lit ? 'win2' : undefined, ao: false });
  B.quad(lit ? 'interior' : 'matte', lit ? '#ffffff' : DARK, 1.3, 0.6, [-3.17, 2.2, 0], { ry: -PI / 2, rect: lit ? 'win3' : undefined, ao: false });
  B.box('matte', '#d5d8d6', [0.8, 0.14, 0.8], [0.7, 3.27, 0]); B.box('matte', '#8f969c', [0.5, 0.05, 0.5], [0.7, 3.36, 0]);
  for (const s of [1, -1]) B.box('matte', '#9aa0a5', [2.6, 0.07, 0.07], [-1.5, 3.36, s * 0.9]);
  for (let x = -2.7; x <= -0.3; x += 0.5) B.box('matte', '#bcc1c4', [0.07, 0.05, 1.8], [x, 3.31, 0]);
  for (let i = -1; i <= 1; i++) B.box('amber', '#ffb02a', [0.05, 0.08, 0.16], [2.88, 3.05, i * 0.3], { r: 0.01, ao: false });
  B.box('matte', TRIM, [0.22, 0.3, 2.2], [3.18, 0.68, 0]); B.box('matte', TRIM, [0.2, 0.26, hw * 2], [-3.12, 0.68, 0]);
  B.box('matte', BLACK, [0.05, 0.4, 1.35], [3.2, 1.07, 0]);
  for (let i = -1; i <= 1; i++) B.box('matte', TRIM, [0.06, 0.04, 1.3], [3.22, 1.07 + i * 0.12, 0], { r: 0 });
  mirrors(B, 2.3, 1.7, 1.06, BLACK); lamps(B, 3.22, -3.14, 1.08, 1.08); plates(B, 3.31, -3.23, 0.68);
}

// static copy placed into the world builder
export function parkVehicle(B, ctx, type, x, z, heading) {
  const spec = SPECS[type];
  B.push(x, 0.02, z, -heading);
  bodies[type].call(spec, B);
  for (const ax of spec.axles) for (const s of [1, -1]) wheel(B, spec.r, ax, s * (spec.hw - 0.16));
  B.pop();
  const cx = Math.cos(heading), cz = Math.sin(heading);
  ctx.blob(x, z, spec.len * 1.45, spec.hw * 3.4, -heading); ctx.clear(x, z, spec.len * 0.7);
}

export function makeVehicle(lib, type) {
  const spec = SPECS[type];
  const root = new THREE.Group(), body = new THREE.Group();
  const B = new Builder(lib, { cell: 0, ao: false });
  bodies[type].call(spec, B);
  B.build(body);
  root.add(body);
  const wheels = [];
  for (const ax of spec.axles) for (const s of [1, -1]) {
    const pivot = new THREE.Group(); pivot.position.set(ax, spec.r, s * (spec.hw - 0.16));
    const spin = new THREE.Group(); pivot.add(spin);
    const W = new Builder(lib, { cell: 0, ao: false });
    W.push(0, -spec.r, 0); wheel(W, spec.r, 0, 0.0001 * s); W.pop();
    W.build(spin);
    root.add(pivot);
    wheels.push({ pivot, spin, front: ax > 0 });
  }
  const cargo = [];
  if (type === 'pickup') for (const [x, z, ry] of [[-1.05, -0.4, 0.5], [-1.9, 0.35, -2.4]]) {
    const s = new THREE.Mesh(sheepParts(), lib.m.matte);
    s.position.set(x, 1.0, z); s.rotation.y = ry; s.scale.setScalar(0.72); s.castShadow = true;
    body.add(s); cargo.push(s);
  }
  return { type, spec, root, body, wheels, cargo };
}
