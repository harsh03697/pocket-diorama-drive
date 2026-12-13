// What holds the roads and the railway over the water, and the walls that line the banks.
import * as THREE from 'three/webgpu';
import { RIVER, GORGE, HALF, BRIDGES, RAIL, sampleAt, carveAt, roadInfo, railDist, hillAt } from '../world/layout.js';
import { rng } from '../core/rng.js';

const PI = Math.PI;
const off = { solid: false, ao: false };

function frame(path, s, side = 0) {
  const at = new THREE.Vector3(), tan = new THREE.Vector3();
  sampleAt(path, s, at, tan);
  const n = Math.hypot(tan.x, tan.z) || 1, tx = tan.x / n, tz = tan.z / n;
  return { x: at.x - tz * side, z: at.z + tx * side, tx, tz, ry: Math.atan2(-tz, tx) };
}
// a stone pier from the bed up to `top`, pointed into the current
function pier(B, p, width, top, color = '#b3a792') {
  const bed = carveAt(p.x, p.z), h = top - bed + 0.6;
  if (h < 1.5) return;
  B.box('brick', color, [1.7, h, width], [p.x, bed - 0.6 + h / 2, p.z], { ry: p.ry, r: 0.1, ...off });
  for (const s of [-1, 1]) {
    const x = p.x - p.tz * s * width * 0.5, z = p.z + p.tx * s * width * 0.5;
    B.cyl('brick', color, 0.85, 0.95, h * 0.8, [x, bed - 0.6 + h * 0.4, z], { seg: 8, ...off });
    B.cone('matte', '#8d8272', 0.85, 0.6, [x, bed - 0.6 + h * 0.8 + 0.3, z], { seg: 8, ...off });
  }
  B.box('matte', '#d3c9b2', [2.2, 0.35, width + 0.4], [p.x, top - 0.18, p.z], { ry: p.ry, r: 0.05, ...off });
}

function roadBridge(B, { road, s0, s1 }) {
  const a = Math.max(0, s0 - 1.5), b = Math.min(road.length, s1 + 1.5), len = b - a, hw = road.width / 2;
  const n = Math.ceil(len / 2), step = len / n;
  const gorge = Math.abs(frame(road, (a + b) / 2).z - RIVER.z(frame(road, (a + b) / 2).x)) > 30;
  const steel = gorge ? '#a8432f' : '#6f8a8c';
  for (let i = 0; i < n; i++) {
    const s = a + (i + 0.5) * step, c = frame(road, s), L = step + 0.12;
    B.box('matte', '#8f877a', [L, 0.55, hw * 2 + 2.4], [c.x, -0.31, c.z], { ry: c.ry, r: 0, ...off });
    for (const side of [-1, 1]) {
      const walk = frame(road, s, side * (hw + 0.58)), edge = frame(road, s, side * (hw + 1.22)), rail = frame(road, s, side * (hw + 1.08));
      if (roadInfo(rail.x, rail.z, road).d < 5.5) continue;
      B.box('paving', '#c3bbaa', [L, 0.16, 1.1], [walk.x, 0.05, walk.z], { ry: walk.ry, r: 0, ...off });
      B.box('matte', '#ddd3bc', [L, 0.3, 0.22], [edge.x, -0.02, edge.z], { ry: edge.ry, r: 0, ...off });
      B.box('matte', steel, [L, 0.7, 0.18], [edge.x, -0.5, edge.z], { ry: edge.ry, r: 0, ...off });
      // railing: posts, two rails
      B.box('matte', '#3f5560', [0.11, 0.98, 0.11], [rail.x, 0.6, rail.z], { ry: rail.ry, r: 0, ...off });
      for (const y of [0.66, 1.1]) B.box('matte', y > 1 ? '#e3dccb' : '#3f5560', [L, y > 1 ? 0.13 : 0.07, y > 1 ? 0.16 : 0.07], [rail.x, y, rail.z], { ry: rail.ry, r: 0, ...off });
    }
  }
  // end pylons with lamps
  for (const s of [a, b]) for (const side of [-1, 1]) {
    const p = frame(road, s, side * (hw + 1.15));
    if (roadInfo(p.x, p.z, road).d < 5.5) continue;
    B.box('brick', '#b8ab93', [0.7, 1.7, 0.7], [p.x, 0.75, p.z], { ry: p.ry, r: 0.08, ...off });
    B.box('matte', '#e3dccb', [0.86, 0.16, 0.86], [p.x, 1.66, p.z], { ry: p.ry, r: 0.04, ...off });
    B.ball('bulb', '#fff0cc', 0.2, [p.x, 1.93, p.z], { ao: false, solid: false });
  }
  if (gorge) {
    // a red steel arch springing from the gorge walls
    const N = 16, lo = s0 + 1, hi = s1 - 1;
    for (const side of [-1, 1]) {
      let prev = null;
      for (let i = 0; i <= N; i++) {
        const k = i / N, p = frame(road, lo + (hi - lo) * k, side * (hw * 0.75)), y = -6.6 + Math.sin(k * PI) * 5.7;
        const v = new THREE.Vector3(p.x, y, p.z);
        if (prev) B.tube('matte', steel, [prev, v], 0.3, { segs: 1, sides: 6, ...off });
        if (i > 0 && i < N) B.box('matte', steel, [0.24, -0.55 - y, 0.24], [p.x, (y - 0.55) / 2, p.z], { ry: p.ry, r: 0, ...off });
        prev = v;
      }
    }
    for (const k of [0.2, 0.35, 0.5, 0.65, 0.8]) { const p = frame(road, lo + (hi - lo) * k); B.box('matte', steel, [0.24, 0.24, hw * 1.5], [p.x, -6.6 + Math.sin(k * PI) * 5.7, p.z], { ry: p.ry, r: 0, ...off }); }
    for (const s of [lo, hi]) { const p = frame(road, s); B.box('brick', '#a9775a', [2.6, 3, hw * 2 + 1.6], [p.x, -6.3, p.z], { ry: p.ry, r: 0.15, ...off }); }
  } else {
    const count = Math.max(2, Math.round((s1 - s0) / 11));
    for (let i = 1; i < count; i++) pier(B, frame(road, s0 + ((s1 - s0) * i) / count), hw * 2 + 0.8, -0.55);
    for (const s of [s0 + 1.2, s1 - 1.2]) { const p = frame(road, s); B.box('brick', '#a99d88', [2.2, 3.2, hw * 2 + 2.6], [p.x, -2.1, p.z], { ry: p.ry, r: 0.12, ...off }); }
  }
}

// through-truss carrying the double track over the river
function railBridge(B) {
  const step = RAIL.length / (RAIL.samples.length - 1);
  const wet = RAIL.samples.map((p, i) => [p, i]).filter(([p]) => carveAt(p.x, p.z) < -0.3).map(([, i]) => i * step);
  if (!wet.length) return;
  const a = wet[0] - 2, b = wet.at(-1) + 2, n = Math.max(3, Math.round((b - a) / 4.6)), L = (b - a) / n;
  const steel = '#a14d36', dark = '#6e3528', W = 4.9, Y0 = 0.1, Y1 = 5.5;
  const v = (s, side, y) => { const p = frame(RAIL, s, side); return new THREE.Vector3(p.x, y, p.z); };
  const beam = (p, q, r = 0.17) => B.tube('matte', steel, [p, q], r, { segs: 1, sides: 4, ...off });
  for (let i = 0; i < n; i++) {
    const s = a + i * L, c = frame(RAIL, s + L / 2);
    B.box('matte', '#5b514c', [L + 0.1, 0.45, W * 2 - 0.5], [c.x, -0.25, c.z], { ry: c.ry, r: 0, ...off });
    beam(v(s, -W, Y0 - 0.45), v(s, W, Y0 - 0.45), 0.2);
    for (const side of [-W, W]) {
      beam(v(s, side, Y0), v(s + L, side, Y0), 0.3);
      beam(v(s, side, Y0), v(s + L / 2, side, Y1), 0.17); beam(v(s + L / 2, side, Y1), v(s + L, side, Y0), 0.17);
      if (i < n - 1) beam(v(s + L / 2, side, Y1), v(s + L * 1.5, side, Y1), 0.22);
      beam(v(s + L / 2, side, Y0), v(s + L / 2, side, Y1), 0.1);
    }
    B.box('matte', dark, [0.22, 0.26, W * 2], [frame(RAIL, s + L / 2).x, Y1, frame(RAIL, s + L / 2).z], { ry: c.ry, r: 0, ...off });
    if (i < n - 1) beam(v(s + L / 2, -W, Y1), v(s + L * 1.5, W, Y1), 0.08);
  }
  const count = Math.max(2, Math.round((b - a) / 13));
  for (let i = 1; i < count; i++) pier(B, frame(RAIL, a + ((b - a) * i) / count), W * 2 - 1.5, -0.5);
  for (const s of [a + 1.5, b - 1.5]) { const p = frame(RAIL, s); B.box('brick', '#a99d88', [2.6, 3.4, W * 2 + 1.4], [p.x, -2.2, p.z], { ry: p.ry, r: 0.12, ...off }); }
}

// visible walls and fences where the terrain keeps cars out of the water
function banks(B, ctx) {
  const r = rng(52);
  const shut = (x, z, gap) => { const i = roadInfo(x, z); return Math.abs(x) < HALF - 2 && Math.abs(z) < HALF - 2 && (!i.path || i.d > i.path.width / 2 + gap) && railDist(x, z) > 6 && hillAt(x, z) < 0.3; };
  const span = (ax, az, bx, bz, style) => {
    // the quay runs tight against the bank, so its railing may stand closer to the asphalt
    const gap = style === 'iron' ? 0.9 : 1.5;
    if (!shut(ax, az, gap) || !shut(bx, bz, gap)) return;
    const x = (ax + bx) / 2, z = (az + bz) / 2, len = Math.hypot(bx - ax, bz - az), ry = Math.atan2(-(bz - az), bx - ax);
    if (style === 'stone') {
      B.box('brick', r.pick(['#b0a48e', '#a69a86', '#bcae94']), [len + 0.14, r.range(0.66, 0.76), 0.5], [x, 0.34, z], { ry, r: 0, solid: false });
      B.box('matte', '#d3c9b2', [len + 0.14, 0.12, 0.64], [x, 0.76, z], { ry, r: 0, solid: false });
    } else if (style === 'iron') {
      B.box('matte', '#d3c9b2', [len + 0.1, 0.24, 0.5], [x, 0.12, z], { ry, r: 0, solid: false });
      B.box('matte', '#2f4a50', [0.12, 0.95, 0.12], [ax, 0.68, az], { ry, r: 0, solid: false });
      for (const y of [0.7, 1.12]) B.box('matte', '#2f4a50', [len + 0.06, 0.08, 0.08], [x, y, z], { ry, r: 0, solid: false });
    } else {
      B.box('wood', '#9a7450', [0.18, 0.95, 0.18], [ax, 0.47, az], { ry, r: 0, solid: false });
      for (const y of [0.45, 0.8]) B.box('wood', '#b08a60', [len + 0.06, 0.11, 0.07], [x, y, z], { ry, r: 0, solid: false });
    }
  };
  const re = RIVER.half + RIVER.bank - 0.5, ge = GORGE.half + GORGE.bank - 0.5;
  for (let x = -HALF; x < HALF; x += 2) for (const side of [-1, 1]) {
    const z0 = RIVER.z(x) + side * re, z1 = RIVER.z(x + 2) + side * re;
    if (side < 0 && (Math.abs(x - GORGE.x(z0)) < ge || Math.abs(x + 2 - GORGE.x(z1)) < ge)) continue;
    const style = x > -245 && x < 80 && side > 0 ? 'iron' : x > -200 && x < 90 ? 'stone' : 'wood';
    span(x, z0, x + 2, z1, style);
  }
  for (let z = GORGE.z0 + 10; z < HALF; z += 2) for (const side of [-1, 1]) {
    const x0 = GORGE.x(z) + side * ge, x1 = GORGE.x(z + 2) + side * ge;
    if (z + 2 < RIVER.z(x0) - re && carveAt(x0 - side * 2, z) < -0.8) span(x0, z, x1, z + 2, 'wood');
  }
}

export function buildBridges({ B, ctx }) {
  for (const br of BRIDGES) roadBridge(B, br);
  railBridge(B);
  banks(B, ctx);
}
