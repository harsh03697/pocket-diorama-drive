// Dual track across the scrubland, two level crossings, signal gantry and the freight train.
import * as THREE from 'three/webgpu';
import { Builder } from '../core/builder.js';
import { RAIL, EAST, DIRT, RING, sampleAt, arcNear } from './layout.js';
import { wheel } from '../vehicles/models.js';
import * as K from '../props/kit.js';
import { rng, clamp, smooth } from '../core/rng.js';

const PI = Math.PI;
const CARS = 6, PITCH = 12.2, SPEED = 13, END = 13;

export function crossingPoint(road) {
  let best = 1e9, at = null;
  for (const a of RAIL.samples) for (const b of road.samples) { const d = a.distanceToSquared(b); if (d < best) { best = d; at = a; } }
  return { x: at.x, z: at.z, s: arcNear(RAIL, at.x, at.z) };
}

function car(lib, kind) {
  const B = new Builder(lib, { cell: 0, ao: false });
  const orange = '#e66a1f', black = '#23262c';
  B.box('matte', black, [11.2, 0.45, 2.7], [0, 1.1, 0], { r: 0.1 });
  for (const bx of [-3.8, 3.8]) {
    B.box('matte', '#33363c', [3, 0.45, 2.1], [bx, 0.75, 0]);
    for (const k of [-0.8, 0.8]) for (const s of [1, -1]) wheel(B, 0.45, bx + k, s * 0.85);
  }
  for (const s of [1, -1]) B.box('matte', '#54575e', [0.5, 0.2, 0.25], [s * 5.85, 1.05, 0]);
  if (kind === 'loco') {
    B.box('matte', orange, [6.6, 2.0, 1.9], [-1.2, 2.33, 0], { r: 0.16 });
    B.box('matte', orange, [2.2, 2.55, 2.65], [3.0, 2.6, 0], { r: 0.18 });
    B.box('matte', orange, [1.2, 1.45, 2.2], [4.75, 2.05, 0], { r: 0.2 });
    B.box('matte', black, [6.7, 0.22, 2.0], [-1.2, 3.42, 0]); B.box('matte', black, [2.35, 0.2, 2.75], [3.0, 3.96, 0]);
    for (const s of [1, -1]) {
      B.box('interior', '#ffffff', [0.75, 0.62, 0.04], [2.95, 3.2, s * 1.34], { rect: 'win2', r: 0, ao: false });
      B.quad('sign', '#ffffff', 5.4, 1.0, [-1.2, 2.35, s * 0.962], { ry: s > 0 ? 0 : PI, rect: 'loco', ao: false });
      B.box('matte', '#d9dcdd', [10.6, 0.07, 0.07], [0, 2.3, s * 1.32]);
      for (let x = -5; x <= 5; x += 1.6) B.box('matte', '#d9dcdd', [0.07, 1, 0.07], [x, 1.8, s * 1.32], { r: 0 });
      B.box('head', '#fff2cc', [0.08, 0.22, 0.3], [5.37, 2.35, s * 0.6], { ao: false });
    }
    B.quad('matte', '#2c3d49', 2.2, 0.7, [4.12, 3.3, 0], { ry: PI / 2, ao: false });
    for (let i = 0; i < 4; i++) B.cyl('matte', '#54575e', 0.55, 0.55, 0.14, [-3.6 + i * 1.4, 3.6, 0], { seg: 14 });
    B.box('matte', black, [0.3, 0.7, 2.7], [5.6, 0.85, 0]);
  } else {
    const tank = kind % 2 ? '#2d333d' : '#39414c';
    B.cyl('matte', tank, 1.28, 1.28, 9.8, [0, 2.6, 0], { rz: PI / 2, seg: 18 });
    for (const s of [1, -1]) B.ball('matte', tank, 1.28, [s * 4.9, 2.6, 0], { scale: [0.35, 1, 1], detail: 2 });
    for (const x of [-3.6, -1.2, 1.2, 3.6]) B.cyl('matte', '#596270', 1.31, 1.31, 0.14, [x, 2.6, 0], { rz: PI / 2, seg: 18 });
    B.cyl('matte', '#596270', 0.45, 0.5, 0.45, [0, 3.95, 0], { seg: 14 });
    for (const s of [1, -1]) B.box('matte', '#aeb4ba', [0.07, 2.5, 0.07], [s * 0.45, 2.6, 1.34]);
    for (let i = 0; i < 5; i++) B.box('matte', '#aeb4ba', [0.9, 0.05, 0.05], [0, 1.6 + i * 0.5, 1.34], { r: 0 });
    B.quad('sign', '#e8a060', 1.1, 0.4, [-2.4, 2.6, 1.292], { rect: 'plate', ao: false });
  }
  return B.build();
}

// every place a road meets the line
function crossings(road) {
  const out = [];
  for (const p of road.samples) {
    let a = null, best = 4;
    for (const q of RAIL.samples) { const d = p.distanceToSquared(q); if (d < best) { best = d; a = q; } }
    if (a && !out.some((o) => Math.hypot(o.x - a.x, o.z - a.z) < 20)) {
      const { tan } = sampleAt(road, arcNear(road, a.x, a.z));
      out.push({ x: a.x, z: a.z, s: arcNear(RAIL, a.x, a.z), dx: tan.x, dz: tan.z, hw: road.width / 2 });
    }
  }
  return out;
}

export function makeRail(lib, scene, B, ctx) {
  const ring = crossings(RING);
  // stop lines that close while a train is due, for traffic approaching from either side
  const stops = ring.flatMap((c) => [-1, 1].map((end) => ({ c, end, box: { x: c.x + c.dx * end * 9, z: c.z + c.dz * end * 9, hw: 0.2, hd: c.hw, c: c.dx, s: c.dz } })));
  let head = 0;
  const at = new THREE.Vector3(), tan = new THREE.Vector3(), r = rng(8);
  const main = crossingPoint(EAST), dirt = crossingPoint(DIRT);
  const off = (s, o, y) => { sampleAt(RAIL, s, at, tan); return new THREE.Vector3(at.x - tan.z * o, y, at.z + tan.x * o); };
  const step = 2.4;
  for (let s = 0; s < RAIL.length - step; s += step) {
    const a = off(s, 0, 0), b = off(s + step, 0, 0), ry = Math.atan2(-(b.z - a.z), b.x - a.x), len = a.distanceTo(b) + 0.1;
    const cross = Math.min(Math.abs(s - main.s), Math.abs(s - dirt.s)) < 6;
    for (const track of [-2.2, 2.2]) {
      const p = off(s + step / 2, track, 0);
      if (!cross) B.box('matte', r() < 0.5 ? '#8d8070' : '#9b8c78', [len, 0.14, 3.0], [p.x, 0.08, p.z], { ry, r: 0, ao: false });
      for (const gauge of [-0.75, 0.75]) {
        const q = off(s + step / 2, track + gauge, 0);
        B.box('matte', '#a9aeb5', [len, 0.16, 0.13], [q.x, 0.3, q.z], { ry, r: 0, ao: false });
        B.box('matte', '#6d5448', [len, 0.08, 0.22], [q.x, 0.21, q.z], { ry, r: 0, ao: false });
      }
    }
  }
  for (let s = 0; s < RAIL.length; s += 0.9) for (const track of [-2.2, 2.2]) {
    if (Math.min(Math.abs(s - main.s), Math.abs(s - dirt.s)) < 6) continue;
    const p = off(s, track, 0);
    B.box('wood', '#6f5340', [0.34, 0.1, 2.3], [p.x, 0.19, p.z], { ry: Math.atan2(-tan.z, tan.x), r: 0, ao: false });
  }
  // plank decks, crossbucks and barrier posts
  const arms = [];
  const red = new THREE.MeshStandardMaterial({ color: '#7a1c16', emissive: '#ff2a18', emissiveIntensity: 2.2, roughness: 0.7 });
  const green = new THREE.MeshStandardMaterial({ color: '#155a30', emissive: '#27ff74', emissiveIntensity: 1.8, roughness: 0.7 });
  const lampGeo = new THREE.IcosahedronGeometry(0.24, 2);
  const signals = [];
  const signal = (p, c) => {
    const a = new THREE.Mesh(lampGeo, red), b = new THREE.Mesh(lampGeo, green);
    a.position.copy(p); b.position.copy(p); b.position.y -= 0.55; scene.add(a, b); signals.push({ a, b, c });
  };
  const stripeArm = () => {
    const g = new THREE.Group(), W = new Builder(lib, { cell: 0, ao: false });
    for (let i = 0; i < 9; i++) W.box('matte', i % 2 ? '#f4f1e8' : '#d03a2e', [0.6, 0.14, 0.14], [0.3 + i * 0.6, 0, 0]);
    W.box('matte', '#2f3237', [0.6, 0.4, 0.3], [-0.35, 0, 0]);
    return W.build(g);
  };
  for (const [c, road] of [[main, EAST], [dirt, DIRT]]) {
    sampleAt(road, arcNear(road, c.x, c.z), at, tan);
    const dx = tan.x, dz = tan.z, ry = Math.atan2(-dz, dx), hw = road.width / 2;
    for (let k = -4.4; k <= 4.4; k += 0.55) B.box('wood', '#8a6a4c', [0.5, 0.12, road.width + 0.4], [c.x + dx * k, 0.14, c.z + dz * k], { ry, r: 0.02, ao: false });
    for (const end of [-1, 1]) {
      const px = c.x + dx * end * 7.6 - dz * end * (hw + 1.1), pz = c.z + dz * end * 7.6 + dx * end * (hw + 1.1);
      B.cyl('matte', '#d9dcdd', 0.13, 0.15, 3.4, [px, 1.7, pz]);
      B.box('matte', '#3a3d42', [0.5, 1.2, 0.3], [px, 2.8, pz], { ry: ry + PI / 2 });
      for (const k of [-0.75, 0.75]) B.box('matte', '#f4f1e8', [1.7, 0.26, 0.07], [px, 3.75, pz], { ry: ry + PI / 2, rz: k, ao: false });
      ctx.blob(px, pz, 1.4, 1.4);
      signal(new THREE.Vector3(px - dx * end * 0.2, 3.1, pz - dz * end * 0.2), c);
      const pivot = new THREE.Group(); pivot.position.set(px, 1.25, pz);
      const arm = stripeArm(); pivot.add(arm);
      pivot.rotation.y = Math.atan2(dx * end, dz * end); // reaches in across the lane
      scene.add(pivot);
      const ax = dz * end, az = -dx * end; // from the post towards the road
      arms.push({ arm, c, dx, dz, solid: { x: px + ax * 2.7, z: pz + az * 2.7, hw: 2.7, hd: 0.18, c: ax, s: az, top: 1.5 } });
    }
  }
  // gantry spanning both tracks just north of the dirt crossing and before the main one
  for (const [s, c] of [[dirt.s + 24, dirt], [main.s - 22, main]]) {
    const a = off(s, -5.6, 0), b = off(s, 5.6, 0), mid = off(s, 0, 0), ry = Math.atan2(-(b.z - a.z), b.x - a.x);
    for (const p of [a, b]) { B.box('matte', '#8f969c', [0.3, 6.6, 0.3], [p.x, 3.3, p.z], { ry }); B.box('matte', '#5d6268', [0.9, 0.4, 0.9], [p.x, 0.2, p.z], { ry }); }
    for (const y of [5.9, 6.6]) B.box('matte', '#8f969c', [11.4, 0.16, 0.16], [mid.x, y, mid.z], { ry });
    for (let k = -5; k <= 4; k++) { const p = off(s, k * 1.1 + 0.55, 0); B.box('matte', '#aeb4ba', [1.28, 0.08, 0.08], [p.x, 6.25, p.z], { ry, rz: k % 2 ? 0.57 : -0.57, r: 0 }); }
    sampleAt(RAIL, s, at, tan);
    const tx = tan.x, tz = tan.z;
    for (const track of [-2.2, 2.2]) {
      const p = off(s, track, 0);
      B.box('matte', '#23262c', [0.7, 1.35, 0.35], [p.x, 5.2, p.z], { ry });
      signal(new THREE.Vector3(p.x - tx * 0.24, 5.55, p.z - tz * 0.24), c);
      signal(new THREE.Vector3(p.x + tx * 0.24, 5.55, p.z + tz * 0.24), c);
    }
    ctx.pool(mid.x, mid.z, 4);
  }
  // rocky tunnel portals where the line leaves the board
  for (const s of [END, RAIL.length - END]) {
    const dir = s === END ? -1 : 1;
    sampleAt(RAIL, s, at, tan);
    const x = at.x, z = at.z, ry = Math.atan2(-tan.z, tan.x);
    B.push(x, 0, z, ry);
    for (const side of [-1, 1]) B.box('brick', '#a58a6f', [1.4, 5.4, 1.6], [0, 2.7, side * 5]);
    B.box('brick', '#a58a6f', [1.4, 1.6, 11.6], [0, 5.9, 0], { r: 0.15 });
    B.box('matte', '#14161a', [0.4, 5.1, 8.6], [dir * 1.0, 2.55, 0], { r: 0, ao: false });
    for (let i = 0; i < 46; i++) {
      const rz = r.range(-9, 9), rx = dir * r.range(2.6, 8), ry2 = Math.max(0, 6.4 - Math.abs(rz) * 0.55) * r.range(0.45, 1);
      B.ball('matte', r.pick(['#b08660', '#96714f', '#c09a70', '#7f8a4a']), r.range(1.3, 2.6), [rx, ry2, rz], { detail: 0, scale: [1, r.range(0.6, 0.9), 1], ry: r() * 6 });
    }
    B.pop();
  }
  K.signPost(B, 88, 17, -0.9, 'station', 3.6, 0.9, 1.6);

  // ---- train --------------------------------------------------------------
  const cars = [car(lib, 'loco')];
  for (let i = 1; i < CARS; i++) cars.push(car(lib, i));
  cars.forEach((c) => { c.userData.moving = true; scene.add(c); });
  const total = RAIL.length + CARS * PITCH + 50;
  const s0 = dirt.s + 15;
  const headAt = (t) => (((t * SPEED + s0) % total) + total) % total;
  const carPos = cars.map(() => new THREE.Vector3(1e5, 0, 0));
  const front = new THREE.Vector3(), back = new THREE.Vector3();
  const busy = (c) => smooth(c.s - 90, c.s - 72, head) * (1 - smooth(c.s + CARS * PITCH, c.s + CARS * PITCH + 12, head));
  function update(t) {
    head = headAt(t);
    for (let i = 0; i < cars.length; i++) {
      const s = head - i * PITCH;
      const on = s > END && s < RAIL.length - END;
      cars[i].visible = on;
      if (!on) { carPos[i].set(1e5, 0, 0); continue; }
      // the two tracks: this train runs on the eastern one
      front.copy(off(s + 3.8, 2.2, 0)); back.copy(off(s - 3.8, 2.2, 0));
      cars[i].position.set((front.x + back.x) / 2, 0.05, (front.z + back.z) / 2);
      cars[i].rotation.y = Math.atan2(-(front.z - back.z), front.x - back.x);
      carPos[i].copy(cars[i].position);
    }
    for (const { arm, c } of arms) arm.rotation.z = (1 - busy(c)) * 1.35;
    for (const { a, b, c } of signals) { const stop = busy(c) > 0.05; a.visible = stop; b.visible = !stop; }
  }
  // closed stop lines for a vehicle at (x, z): it is never trapped once it is past the line
  function holds(x, z, out) {
    for (const { c, end, box } of stops) if (busy(c) > 0.05 && ((x - c.x) * c.dx + (z - c.z) * c.dz) * end > 10) out.push(box);
    return out;
  }
  // what the car can hit right now; arms only stop traffic arriving from outside, never trap you between them
  const carBox = cars.map(() => ({ x: 0, z: 0, hw: 5.9, hd: 1.4, c: 1, s: 0, top: 4.5 }));
  function solids(x, z, out) {
    cars.forEach((car, i) => {
      if (!car.visible) return;
      const b = carBox[i]; b.x = car.position.x; b.z = car.position.z; b.c = Math.cos(car.rotation.y); b.s = -Math.sin(car.rotation.y); out.push(b);
    });
    for (const a of arms) if (a.arm.rotation.z < 0.5 && Math.abs((x - a.c.x) * a.dx + (z - a.c.z) * a.dz) > 7) out.push(a.solid);
    return out;
  }
  return { update, solids, holds, carPos, main, dirt };
}
