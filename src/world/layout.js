// The 400 x 400 m basin: road and rail splines, district anchors, height field.
// x = east, z = south.
import * as THREE from 'three/webgpu';
import { clamp, smooth } from '../core/rng.js';

export const HALF = 320;
const v = (a) => a.map(([x, z]) => new THREE.Vector3(x, 0, z));
function path(name, pts, { closed = false, width = 9, kind = 'paved', town = false, label = name } = {}) {
  const curve = new THREE.CatmullRomCurve3(v(pts), closed, 'centripetal');
  curve.arcLengthDivisions = 1600;
  const length = curve.getLength();
  const samples = curve.getSpacedPoints(Math.ceil(length / 1.5));
  return { name, label, curve, closed, width, kind, town, length, samples };
}
// straight streets need in-between points or the spline overshoots
const line = (name, a, b, o) => path(name, [0, 0.25, 0.5, 0.75, 1].map((k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]), o);

export const LOOP = path('loop', [[-90, 0], [-55, 0], [-10, 0], [24, -3], [39, -22], [41, -55], [50, -85], [72, -99], [100, -101], [128, -101], [146, -118], [134, -142], [90, -148], [30, -140], [-35, -130], [-75, -112], [-90, -80], [-90, -35]], { closed: true, label: 'Old Loop' });
export const EAST = path('east', [[22, 0], [45, 0], [70, 0], [95, 2], [126, 8], [170, 12], [210, 10], [252, 10], [292, 10]], { label: 'Crossing Road' });
export const WEST = path('west', [[-88, 0], [-120, 0], [-152, -4], [-176, -22], [-205, -31], [-238, -32], [-272, -30]], { label: 'West Road' });
export const DIRT = path('dirt', [[-90, 3], [-91, 28], [-104, 52], [-120, 76], [-124, 102], [-112, 124], [-84, 136], [-45, 141], [0, 133], [45, 122], [80, 114], [104, 108], [134, 100], [154, 76], [156, 46], [145, 22], [125, 8]], { width: 6.4, kind: 'dirt', label: 'Meadow Track' });
export const RING = path('ring', [[-272, -30], [-272, -130], [-262, -240], [-225, -276], [-150, -284], [0, -278], [130, -286], [230, -296], [288, -272], [296, -180], [294, -100], [292, 10], [292, 120], [282, 240], [235, 280], [120, 282], [0, 286], [-150, 280], [-250, 268], [-278, 220], [-278, 150], [-272, 60]], { closed: true, label: 'Ring Road' });
export const STREETS = [
  line('dt-a', [-226, -276], [-226, -135], { town: true, label: 'First Avenue' }),
  line('dt-b', [-180, -282], [-180, -135], { town: true, label: 'Central Avenue' }),
  line('dt-c', [-134, -283], [-134, -135], { town: true, label: 'Third Avenue' }),
  line('dt-n', [-266, -234], [-92, -234], { town: true, label: 'North Street' }),
  line('dt-m', [-270, -186], [-92, -186], { town: true, label: 'Market Street' }),
  path('dt-s', [[-271, -135], [-226, -135], [-180, -135], [-134, -135], [-103, -133], [-76, -113]], { town: true, label: 'Station Street' }),
  line('dt-e', [-92, -280], [-92, -133], { town: true, label: 'East Avenue' }),
  path('north', [[0, -137], [3, -175], [0, -215], [0, -278]], { town: true, label: 'North Avenue' }),
  path('bazaar', [[0, -215], [40, -213], [90, -217], [128, -230], [134, -260], [130, -286]], { width: 8, town: true, label: 'Bazaar Street' }),
  line('yard-n', [2, -248], [132, -248], { width: 7, town: true, label: 'Spice Lane' }),
  path('foundry', [[146, -118], [175, -114], [215, -116], [255, -120], [295, -120]], { width: 8, town: true, label: 'Foundry Road' }),
  path('lane', [[-272, 60], [-240, 58], [-190, 56], [-158, 66], [-152, 105], [-160, 148], [-195, 160], [-240, 156], [-278, 150]], { width: 8, town: true, label: 'Orchard Lane' }),
  line('lane-mid', [-215, 57], [-215, 158], { width: 7, town: true, label: 'Plum Walk' }),
  path('south', [[-45, 141], [-47, 175], [-45, 222], [-45, 255], [-45, 285]], { width: 8, label: 'South Bridge Road' }),
  path('quay', [[-250, 268], [-200, 252], [-120, 254], [-45, 255], [40, 256], [80, 270], [90, 283]], { width: 7, town: true, label: 'Quayside' }),
  path('lookout', [[296, -170], [266, -168], [234, -164], [204, -178], [188, -212], [196, -244], [222, -258], [246, -240], [244, -218], [224, -212]], { width: 7, label: 'Lookout Road' }),
];
export const ROADS = [LOOP, EAST, WEST, DIRT, RING, ...STREETS];
export const RAIL = path('rail', [[136, 320], [126, 262], [120, 206], [113, 160], [105, 112], [93, 74], [77, 36], [70, 0], [76, -28], [98, -46], [135, -56], [170, -60], [206, -60], [260, -60], [320, -60]], { kind: 'rail' });

// Named areas. Rectangles are flat ground (except the hill) that one builder owns.
export const DISTRICTS = [
  { id: 'square', name: 'Town Square', x0: -125, z0: -30, x1: 30, z1: 30 },
  { id: 'alley', name: 'Lantern Alley', x0: 60, z0: -138, x1: 135, z1: -105 },
  { id: 'trailer', name: 'Trailer Park', x0: -115, z0: 84, x1: -60, z1: 128 },
  { id: 'downtown', name: 'Central Ward', x0: -266, z0: -274, x1: -96, z1: -140 },
  { id: 'bazaar', name: 'Bazaar Quarter', x0: 8, z0: -274, x1: 126, z1: -160 },
  { id: 'foundry', name: 'Foundry Yards', x0: 152, z0: -156, x1: 182, z1: -74 },
  { id: 'orchard', name: 'Orchard Suburbs', x0: -266, z0: 40, x1: -142, z1: 176 },
  { id: 'quay', name: 'Riverside Quay', x0: -240, z0: 243, x1: 76, z1: 280 },
  { id: 'lookout', name: 'Lookout Hill', x0: 160, z0: -270, x1: 278, z1: -150 },
];

// ---- landform ---------------------------------------------------------------
export const HILL = { x: 222, z: -215, r: 78, h: 16 };
export const RIVER = { half: 12, bank: 7, depth: 6, water: -3.6, z: (x) => 222 + 13 * Math.sin(x * 0.011 + 0.6) };
export const GORGE = { half: 9, bank: 6, depth: 9, z0: -44, x: (z) => 233 + 9 * Math.sin(z * 0.025) };
export const hillAt = (x, z) => HILL.h * (1 - smooth(0.12, 1, Math.hypot(x - HILL.x, z - HILL.z) / HILL.r));
// how far the ground is cut below the plain (0 or negative)
export function carveAt(x, z) {
  const river = RIVER.depth * (1 - smooth(RIVER.half, RIVER.half + RIVER.bank, Math.abs(z - RIVER.z(x))));
  const gorge = z < RIVER.z(x) ? GORGE.depth * (1 - smooth(GORGE.half, GORGE.half + GORGE.bank, Math.abs(x - GORGE.x(z)))) * smooth(GORGE.z0, GORGE.z0 + 40, z) : 0;
  return -Math.max(river, gorge);
}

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
export const isScrub = (x, z) => smooth(62, 100, x) * smooth(6, 40, z) * (1 - smooth(180, 215, z));
const flatK = (x, z) => {
  let k = 1;
  for (const d of DISTRICTS) if (d.id !== 'lookout') k *= smooth(0, 12, Math.hypot(Math.max(d.x0 - x, 0, x - d.x1), Math.max(d.z0 - z, 0, z - d.z1)));
  return k;
};
// the visible ground
export function height(x, z) {
  const r = roadInfo(x, z).d, q = railDist(x, z), cut = carveAt(x, z), hill = hillAt(x, z);
  let k = smooth(8, 26, r) * smooth(8, 22, q) * flatK(x, z) * (cut < 0 ? 0 : 1);
  for (const [px, pz, pr] of PADS) k *= smooth(pr * 0.7, pr * 1.25, Math.hypot(x - px, z - pz));
  k *= smooth(0.8, 1.05, Math.hypot(x - HILL.x, z - HILL.z) / HILL.r); // the hill stays smooth under the wheels
  k *= 1 - smooth(HALF - 12, HALF, Math.max(Math.abs(x), Math.abs(z)));
  const amp = 3.1 - 2.1 * isScrub(x, z);
  return hill + cut + Math.max(0, noise(x, z) + 0.45) * amp * k;
}
// what wheels and road furniture stand on: roads bridge the river and the gorge
export function surface(x, z) {
  const i = roadInfo(x, z);
  if (i.path && i.d < i.path.width / 2 + 1.4) return hillAt(x, z);
  return hillAt(x, z) + carveAt(x, z);
}
// stretches of road that are bridges: { road, s0, s1 }
export const BRIDGES = ROADS.flatMap((road) => {
  const out = [], step = road.length / (road.samples.length - 1);
  let from = null;
  road.samples.forEach((p, i) => {
    const over = carveAt(p.x, p.z) < -0.3;
    if (over && from === null) from = i;
    if ((!over || i === road.samples.length - 1) && from !== null) { out.push({ road, s0: from * step, s1: i * step }); from = null; }
  });
  return out;
});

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
