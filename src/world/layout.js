// The 400 x 400 m basin: road and rail splines, district anchors, height field.
// x = east, z = south.
import * as THREE from 'three/webgpu';
import { clamp, smooth } from '../core/rng.js';

export const HALF = 200;
const v = (a) => a.map(([x, z]) => new THREE.Vector3(x, 0, z));
function path(name, pts, { closed = false, width, kind }) {
  const curve = new THREE.CatmullRomCurve3(v(pts), closed, 'centripetal');
  curve.arcLengthDivisions = 800;
  const length = curve.getLength();
  const samples = curve.getSpacedPoints(Math.ceil(length / 1.5));
  return { name, curve, closed, width, kind, length, samples };
}

export const LOOP = path('loop', [[-90, 0], [-55, 0], [-10, 0], [24, -3], [39, -22], [41, -55], [50, -85], [72, -99], [100, -101], [128, -101], [146, -118], [134, -142], [90, -148], [30, -140], [-35, -130], [-75, -112], [-90, -80], [-90, -35]], { closed: true, width: 9, kind: 'paved' });
export const EAST = path('east', [[22, 0], [45, 0], [70, 0], [95, 2], [126, 8]], { width: 9, kind: 'paved' });
export const WEST = path('west', [[-88, 0], [-120, 0], [-152, -4], [-176, -22], [-198, -30]], { width: 9, kind: 'paved' });
export const DIRT = path('dirt', [[-90, 3], [-91, 28], [-104, 52], [-120, 76], [-124, 102], [-112, 124], [-84, 136], [-45, 141], [0, 133], [45, 122], [80, 114], [104, 108], [134, 100], [154, 76], [156, 46], [145, 22], [125, 8]], { width: 6.4, kind: 'dirt' });
export const ROADS = [LOOP, EAST, WEST, DIRT];
export const RAIL = path('rail', [[120, 206], [113, 160], [105, 112], [93, 74], [77, 36], [70, 0], [76, -28], [98, -46], [135, -56], [170, -60], [206, -60]], { width: 9, kind: 'rail' });

// ---- distance queries -------------------------------------------------------
const CELL = 24;
function hashOf(paths) {
  const h = new Map();
  for (const p of paths) for (let i = 0; i < p.samples.length; i++) {
    const s = p.samples[i], k = `${Math.floor(s.x / CELL)},${Math.floor(s.z / CELL)}`;
    if (!h.has(k)) h.set(k, []);
    h.get(k).push([s.x, s.z, p]);
  }
  return h;
}
const roadHash = hashOf(ROADS), railHash = hashOf([RAIL]);
function near(hash, x, z, skip) {
  let best = 1e9, path = null;
  const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
    const l = hash.get(`${cx + i},${cz + j}`); if (!l) continue;
    for (const [sx, sz, p] of l) { if (p === skip) continue; const d = Math.hypot(sx - x, sz - z); if (d < best) { best = d; path = p; } }
  }
  return { d: best, path };
}
export const roadInfo = (x, z, skip) => near(roadHash, x, z, skip);
export const railDist = (x, z) => near(railHash, x, z).d;

// Flat pads under buildings and yards
export const PADS = [[-90, 0, 34], [-55, 0, 26], [-20, 0, 26], [92, -112, 30], [120, -115, 22], [-92, 105, 30], [-72, 108, 22]];
function noise(x, z) {
  return Math.sin(x * 0.047 + 1.7) * Math.cos(z * 0.053 - 0.6) + 0.55 * Math.sin(x * 0.11 - z * 0.083) + 0.3 * Math.sin(z * 0.19 + x * 0.14);
}
export const isScrub = (x, z) => smooth(62, 100, x) * smooth(6, 40, z);
export function height(x, z) {
  const r = roadInfo(x, z).d, q = railDist(x, z);
  let k = smooth(8, 26, r) * smooth(8, 22, q);
  for (const [px, pz, pr] of PADS) k *= smooth(pr * 0.7, pr * 1.25, Math.hypot(x - px, z - pz));
  k *= 1 - smooth(188, 200, Math.max(Math.abs(x), Math.abs(z)));
  const amp = 3.1 - 2.1 * isScrub(x, z);
  return Math.max(0, noise(x, z) + 0.45) * amp * k;
}

export function sampleAt(p, s, out = new THREE.Vector3(), tan = new THREE.Vector3()) {
  const u = p.closed ? (((s / p.length) % 1) + 1) % 1 : clamp(s / p.length, 0, 1);
  p.curve.getPointAt(u, out); p.curve.getTangentAt(u, tan);
  return { pos: out, tan };
}
// arc length on a path nearest to a point
export function arcNear(p, x, z) {
  let best = 1e9, at = 0;
  p.samples.forEach((s, i) => { const d = Math.hypot(s.x - x, s.z - z); if (d < best) { best = d; at = i; } });
  return (at / (p.samples.length - 1)) * p.length;
}
