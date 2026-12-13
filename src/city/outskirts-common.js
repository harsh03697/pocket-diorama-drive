// Parts shared by the four outer districts.
import * as THREE from 'three/webgpu';
import * as K from '../props/kit.js';
import { rng } from '../core/rng.js';
import { roadInfo, railDist } from '../world/layout.js';

const PI = Math.PI;

// ---- own sign atlas ---------------------------------------------------------
const SIGNS = {
  market: ['FISH MARKET', '#1f4e79', '#f6ecd0'], harbour: ['HARBOUR CO. 7', '#efe3c6', '#5a3520'], bait: ['BAIT · ROPE', '#2f6b5a', '#f4f1e4'],
  plum: ['PLUM ORCHARD', '#f1ead8', '#7a3b63'], park: ['PIP’S PARK', '#3f6f43', '#fbeac4'], foundry: ['FOUNDRY No.3', '#3a3f45', '#f0b429'],
  steel: ['IRONSIDE WORKS', '#a8453a', '#f6ecd8'], cafe: ['SUMMIT CAFE', '#5a3a2a', '#ffd98a'], view: ['LOOKOUT 16 m', '#2f5d46', '#f4f1e4'],
};
export function makeSigns(lib) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 640;
  const g = c.getContext('2d'), rects = {};
  Object.entries(SIGNS).forEach(([name, [label, bg, fg]], i) => {
    const x = (i % 2) * 512, y = Math.floor(i / 2) * 128;
    g.fillStyle = bg; g.fillRect(x, y, 512, 128);
    g.strokeStyle = fg; g.lineWidth = 7; g.strokeRect(x + 10, y + 10, 492, 108);
    g.fillStyle = fg; g.font = '900 56px "Avenir Next","Trebuchet MS","DejaVu Sans",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(label, x + 256, y + 68, 456);
    rects[name] = [x / 1024, 1 - (y + 128) / 640, 0.5, 0.2];
  });
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, map, emissive: new THREE.Color('#ffffff'), emissiveMap: map, emissiveIntensity: 0.05 });
  lib.m.outskirtsSign = mat;
  const geos = {};
  // w wide board, facing local +z; height follows the 4:1 slot
  const sign = (B, name, w, at, o = {}) => {
    let geo = geos[name + w];
    if (!geo) {
      geo = geos[name + w] = new THREE.PlaneGeometry(w, w / 4).toNonIndexed();
      const uv = geo.attributes.uv, r = rects[name];
      for (let i = 0; i < uv.count; i++) uv.setXY(i, r[0] + uv.getX(i) * r[2], r[1] + uv.getY(i) * r[3]);
    }
    B.geo('outskirtsSign', '#ffffff', geo, { at, ry: o.ry || 0, ao: false, solid: false });
  };
  return { sign, setNight: (n) => { mat.emissiveIntensity = 0.05 + 0.6 * n; } };
}

// ---- small shared shapes ----------------------------------------------------
export const UP = (x, y, z) => new THREE.Vector3(x, y, z);

// thin member between two local points
export function strut(B, color, a, b, t = 0.14, o = {}) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], len = Math.hypot(dx, dy, dz);
  const flat = Math.hypot(dx, dz);
  B.box(o.mat || 'matte', color, [len, t, t], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
    { ry: Math.atan2(-dz, dx), rz: Math.atan2(dy, flat), r: 0, ao: false, solid: o.solid ?? false });
}

// Pitched roof: wall-coloured gable ends plus two overhanging slabs. Ridge runs along local z.
export function pitched(B, { x = 0, y, z = 0, span, rise, len, ry = 0, wall, roof, mat = 'rooftile', over = 0.4 }) {
  B.push(x, y, z, ry);
  B.gable('matte', wall, span, rise, len, [0, 0, 0]);
  const half = span / 2, a = Math.atan2(rise, half), slope = Math.hypot(half, rise) + over;
  for (const s of [-1, 1]) {
    const k = slope / 2 / Math.hypot(half, rise); // slab midpoint, as a fraction from ridge to eave
    B.box(mat, roof, [slope, 0.16, len + over * 2], [s * half * k, rise * (1 - k) + 0.1, 0], { rz: -s * a, r: 0.03, ao: false });
  }
  B.box('matte', '#e8e2d4', [0.22, 0.14, len + over * 2 + 0.04], [0, rise + 0.17, 0], { ao: false });
  B.pop();
}

const PYR = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1).rotateY(PI / 4).toNonIndexed();
PYR.computeVertexNormals();
// square pyramid roof, base w x d sitting at height y
export function pyramid(B, color, w, h, d, at, mat = 'rooftile') {
  B.geo(mat, color, PYR, { at: [at[0], at[1] + h / 2, at[2]], scale: [w, h, d], ao: false });
}

// round or fruit tree built from the shared builder
const fruitR = rng(5);
export function tree(B, ctx, x, z, s = 1, leaf = '#5d9a45', fruit = null, y = 0) {
  B.cyl('matte', '#7a5438', 0.13 * s, 0.2 * s, 1.7 * s, [x, y + 0.85 * s, z], { seg: 6, solid: false });
  const blobs = [[0, 2.45, 0, 1.15], [0.65, 2.1, 0.25, 0.75], [-0.6, 2.15, -0.3, 0.8], [0.05, 3.2, 0.05, 0.75]];
  for (const [bx, by, bz, r] of blobs) B.ball('matte', leaf, r, [x + bx * s, y + by * s, z + bz * s], { scale: [s, s * 0.85, s], ao: false, solid: false });
  if (fruit) for (let i = 0; i < 9; i++) {
    const a = fruitR() * 7, h = fruitR.range(1.9, 3);
    const rr = h > 2.8 ? 0.75 : 1.14;
    B.ball('matte', fruit, 0.13, [x + Math.cos(a) * rr * s, y + h * s, z + Math.sin(a) * rr * s], { detail: 0, ao: false, solid: false });
  }
  ctx.trunk(x, z, 0.28 * s, 3 * s);
  ctx.blob(x, z, 3.2 * s, 3.2 * s, 0, y + 0.12);
}

export function hedge(B, ax, az, bx, bz, color = '#4f7d3c', h = 0.75) {
  const len = Math.hypot(bx - ax, bz - az);
  B.box('matte', color, [len, h, 0.55], [(ax + bx) / 2, h / 2, (az + bz) / 2], { ry: Math.atan2(-(bz - az), bx - ax), r: 0.16 });
}

export function flowers(B, x, z, n, spread, r, y = 0) {
  const c = r.pick(['#f4f1e4', '#f2c230', '#c77bc4', '#e8695c', '#7fa8e0']);
  for (let i = 0; i < n; i++) {
    const px = x + r.range(-spread, spread), pz = z + r.range(-spread, spread);
    B.ball('matte', '#4d8040', 0.16, [px, y + 0.12, pz], { detail: 0, ao: false, solid: false, scale: [1, 0.8, 1] });
    B.ball('matte', c, 0.09, [px, y + 0.3, pz], { detail: 0, ao: false, solid: false });
  }
}

export function barrel(B, x, z, color = '#8a5a35', y = 0) {
  B.cyl('matte', color, 0.36, 0.36, 0.95, [x, y + 0.48, z], { seg: 9 });
  for (const h of [0.22, 0.74]) B.cyl('matte', '#4a4d52', 0.385, 0.385, 0.08, [x, y + h, z], { seg: 9, solid: false });
}

export function cargo(B, x, z, r) {
  const ry = r.range(-0.3, 0.3);
  K.crate(B, x, 0, z, ry, r.pick(['#a9783f', '#b98a52', '#7f8f6a']));
  if (r() < 0.6) K.crate(B, x + 0.85, 0, z + r.range(-0.2, 0.2), -ry);
  if (r() < 0.5) K.crate(B, x + 0.35, 0.62, z, ry * 2, '#c79b5e');
  if (r() < 0.7) barrel(B, x - 0.9, z + r.range(-0.3, 0.3), r.pick(['#8a5a35', '#3f6f8a', '#a8453a']));
}

// Is a w x d rectangle clear of every road and the railway?
export function offRoad(x, z, w, d, ry = 0, gap = 1) {
  const c = Math.cos(ry), s = Math.sin(ry);
  const nx = Math.max(2, Math.ceil(w / 1.5)), nz = Math.max(2, Math.ceil(d / 1.5));
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
    const lx = (i / nx - 0.5) * w, lz = (j / nz - 0.5) * d;
    const px = x + lx * c + lz * s, pz = z - lx * s + lz * c;
    const info = roadInfo(px, pz);
    if (info.path && info.d < info.path.width / 2 + gap) return false;
    if (railDist(px, pz) < 6) return false;
  }
  return true;
}
