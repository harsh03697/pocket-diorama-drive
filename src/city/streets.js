// Street furniture for the new roads: pavements, lamps, wires, signals, crossings, stops and signs.
import * as THREE from 'three/webgpu';
import * as K from '../props/kit.js';
import { rng } from '../core/rng.js';
import { ROADS, RING, STREETS, RAIL, BRIDGES, DISTRICTS, sampleAt, arcNear, railDist, carveAt, hillAt, HALF } from '../world/layout.js';
import { inside } from '../world/collision.js';
import { makeSigns } from './streets-signs.js';

const PI = Math.PI;
const NEW = [RING, ...STREETS];
const road = (n) => NEW.find((r) => r.name === n);

// signed distance from a point to the nearest road edge (negative on the asphalt)
const CELL = 16, hash = new Map();
for (const p of ROADS) for (const s of p.samples) {
  const k = `${Math.floor(s.x / CELL)},${Math.floor(s.z / CELL)}`;
  if (!hash.has(k)) hash.set(k, []);
  hash.get(k).push([s.x, s.z, p]);
}
function edge(x, z, skip) {
  let best = 40;
  const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [sx, sz, p] of hash.get(`${cx + i},${cz + j}`) || []) {
    if (p === skip) continue;
    const d = Math.hypot(sx - x, sz - z) - p.width / 2;
    if (d < best) best = d;
  }
  return best;
}

// point beside a road: `off` metres from the centre line on side ±1
const _at = new THREE.Vector3(), _tan = new THREE.Vector3();
function beside(p, s, side, off) {
  sampleAt(p, s, _at, _tan);
  const nx = -_tan.z * side, nz = _tan.x * side, x = _at.x + nx * off, z = _at.z + nz * off;
  // ry faces the road (local +z), along runs with the road
  return { x, z, y: hillAt(x, z), nx, nz, tx: _tan.x, tz: _tan.z, ry: Math.atan2(-nx, -nz), along: Math.atan2(-_tan.z, _tan.x) };
}

export function buildStreets(env) {
  const { B, ctx, lib, scene, rail } = env;
  const signs = makeSigns(lib), r = rng(77), found = [];
  const taken = []; // spots already holding a piece of furniture
  const vacant = (x, z, pad) => taken.every(([a, b, q]) => Math.hypot(a - x, b - z) > q + pad);
  function ok(q, pad = 0.4, gap = 0.45) {
    if (Math.abs(q.x) > HALF - 3 || Math.abs(q.z) > HALF - 3) return false;
    if (edge(q.x, q.z) < gap || railDist(q.x, q.z) < 7 || carveAt(q.x, q.z) < -0.1) return false;
    if (!vacant(q.x, q.z, pad) || !ctx.isClear(q.x, q.z, 0)) return false;
    for (const o of ctx.solids.query(q.x, q.z, 1.5, found)) if (inside(o, q.x, q.z)) return false;
    return true;
  }
  const take = (q, rad) => taken.push([q.x, q.z, rad]);
  // run fn with the builder's origin standing on the ground at q
  const at = (q, ry, fn) => { B.push(q.x, q.y, q.z, ry); fn(); B.pop(); };

  pavements(B);
  const signals = junctions(env, signs, { ok, take, at });
  stops(env, signs, { ok, take, at });
  signposts(env, signs, { ok, take, at });
  lamps(env, { ok, take, at });
  poles(env, { ok, take });
  furniture(env, { ok, take, at, r });
  guardRails(env, { at });
  roadSigns(env, signs, { ok, take, at, r });
  billboards(env, signs, { at });
  const crossings = levelCrossings(env, signs, { at });

  return (t, night) => {
    signs.setNight(night);
    signals(t);
    crossings(t);
  };
}

// ---- pavements and kerbs ----------------------------------------------------
function pavements(B) {
  const STEP = 3;
  STREETS.filter((p) => p.town).forEach((p, k) => {
    const h = p.width / 2, lift = (k % 9) * 0.0016;
    for (let s = STEP / 2; s < p.length; s += STEP) for (const side of [-1, 1]) {
      // two strips: kerb stones, then paving
      for (const [mat, color, off, w, ht] of [['matte', '#d8d3c4', h + 0.17, 0.34, 0.2], ['paving', '#bdb6a8', h + 1.19, 1.7, 0.17]]) {
        // whole segment if it clears every other road, otherwise whichever quarters of it do
        const piece = (at, len) => {
          const q = beside(p, at, side, off), a = len * 0.48;
          if (railDist(q.x, q.z) <= 6 || carveAt(q.x, q.z) <= -0.1) return true;
          for (const i of [-1, 0, 1]) for (const b of [-1, 1]) if (edge(q.x + q.tx * a * i + q.nx * b * w * 0.45, q.z + q.tz * a * i + q.nz * b * w * 0.45, p) < 0.05) return false;
          // kerbs are stones with a face; the paving behind them only needs its top
          if (mat === 'matte') B.box(mat, color, [len + 0.08, ht, w], [q.x, q.y + ht / 2 + lift, q.z], { ry: q.along, r: 0, solid: false });
          else B.quad(mat, color, len + 0.08, w, [q.x, q.y + ht + lift, q.z], { ry: q.along, rx: -PI / 2, solid: false });
          return true;
        };
        if (!piece(s, STEP)) for (const k of [-0.75, -0.25, 0.25, 0.75]) piece(s + k, STEP / 4);
      }
    }
  });
}

// ---- junctions: zebra crossings, signals and stop signs ---------------------
function findJunctions() {
  const list = [];
  for (let i = 0; i < ROADS.length; i++) for (let j = i + 1; j < ROADS.length; j++) {
    const a = ROADS[i], b = ROADS[j];
    for (const s of a.samples) {
      if (!b.samples.some((q) => Math.abs(q.x - s.x) + Math.abs(q.z - s.z) < 1.7)) continue;
      let hit = list.find((c) => Math.hypot(c.x - s.x, c.z - s.z) < 11);
      if (!hit) list.push(hit = { x: s.x, z: s.z, roads: new Set() });
      hit.roads.add(a); hit.roads.add(b);
    }
  }
  return list;
}

function junctions(env, signs, { ok, take, at }) {
  const { B, ctx, scene } = env;
  const bulbs = [[], [], [], [], [], []]; // phase * 3 + red/amber/green
  const pole = '#3f474f';
  for (const j of findJunctions()) {
    if (![...j.roads].some((p) => NEW.includes(p))) continue;
    const town = [...j.roads].filter((p) => p.town).length;
    const lit = town >= 2 && j.x < -60 && j.z < -100 || (town >= 2 && j.z < -150);
    const widest = Math.max(...[...j.roads].map((p) => p.width));
    for (const p of j.roads) {
      const s0 = arcNear(p, j.x, j.z), d = widest / 2 + 2.4;
      for (const dir of [-1, 1]) {
        let s = s0 + dir * d;
        if (!p.closed && (s < 1.5 || s > p.length - 1.5)) continue;
        sampleAt(p, s, _at, _tan);
        const c = _at.clone(), tx = _tan.x, tz = _tan.z;
        if (edge(c.x, c.z, p) < 1.4 || carveAt(c.x, c.z) < -0.1 || hillAt(c.x, c.z) > 0.3 || railDist(c.x, c.z) < 7) continue;
        const along = Math.atan2(-tz, tx), crossing = p.town && town >= 1 && p.kind === 'paved';
        const half = Math.floor((p.width / 2 - 0.4) / 1.1) * 1.1;
        if (crossing) for (let o = -half; o <= half + 0.01; o += 1.1) B.box('matte', '#eee9da', [2.4, 0.02, 0.55], [c.x - tz * o, 0.111, c.z + tx * o], { ry: along, r: 0, ao: false, solid: false });
        // the side on the right of traffic driving into the junction
        const side = -dir;
        const line = beside(p, s + dir * 1.9, side, p.width / 4);
        if (crossing) B.box('matte', '#eee9da', [0.4, 0.02, p.width / 2 - 0.5], [line.x, 0.109, line.z], { ry: along, r: 0, ao: false, solid: false });
        const q = beside(p, s + dir * 1.7, side, p.width / 2 + 0.6);
        if (!NEW.includes(p) || !ok(q, 0.3)) continue;
        take(q, 0.8);
        // a face looking back down the arm, at the oncoming driver
        const look = Math.atan2(tx * dir, tz * dir);
        if (lit) {
          const phase = Math.abs(tx) > Math.abs(tz) ? 0 : 1, reach = p.width / 2 - 0.4;
          at(q, look, () => {
            B.cyl('matte', pole, 0.09, 0.14, 5.3, [0, 2.65, 0], { seg: 8 });
            const inx = -q.nx, inz = -q.nz, lx = inx * Math.cos(look) - inz * Math.sin(look), sx = Math.sign(lx) || 1;
            B.box('matte', pole, [reach, 0.12, 0.12], [(sx * reach) / 2, 5.2, 0], { r: 0 });
            for (const [px, py] of [[sx * reach, 4.75], [0, 3.1]]) {
              B.box('matte', '#22262b', [0.42, 1.14, 0.34], [px, py, 0.06], { r: 0 });
              for (let k = 0; k < 3; k++) {
                const w = B.world(px, py + 0.35 - k * 0.35, 0.25);
                bulbs[phase * 3 + k].push(w);
                B.box('matte', '#22262b', [0.34, 0.05, 0.18], [px, py + 0.5 - k * 0.35, 0.28], { r: 0 });
              }
            }
          });
          ctx.blob(q.x, q.z, 0.9, 0.9);
        } else if (crossing) {
          at(q, look, () => {
            B.cyl('matte', '#8b9298', 0.05, 0.05, 2.5, [0, 1.25, 0], { seg: 6 });
            const rect = dir > 0 === (p.name.length % 2 === 0) ? 'stop' : 'cross';
            B.box('matte', '#c7ccd0', [0.86, 0.86, 0.05], [0, 2.75, -0.02], { r: 0 });
            signs.face(B, rect, 0.8, 0.8, [0, 2.75, 0.015]);
          });
        }
      }
    }
  }
  // lamps of all the signals share six instanced meshes; phases swap on a fixed cycle
  const geo = new THREE.IcosahedronGeometry(0.125, 0), o = new THREE.Object3D();
  const colors = ['#ff2a1a', '#ffa51e', '#2dff7a'];
  const onMats = colors.map((c) => new THREE.MeshStandardMaterial({ color: '#201010', emissive: c, emissiveIntensity: 1.7, roughness: 0.7 }));
  const off = new THREE.MeshStandardMaterial({ color: '#34302e', roughness: 0.75 });
  const meshes = bulbs.map((list, i) => {
    const m = new THREE.InstancedMesh(geo, onMats[i % 3], list.length);
    list.forEach((p, k) => { o.position.copy(p); o.updateMatrix(); m.setMatrixAt(k, o.matrix); });
    m.computeBoundingSphere(); if (list.length) scene.add(m); return m;
  });
  return (t) => {
    for (let phase = 0; phase < 2; phase++) {
      const u = (((t + phase * 9) % 18) + 18) % 18, lit = u < 7 ? 2 : u < 9 ? 1 : 0;
      for (let k = 0; k < 3; k++) meshes[phase * 3 + k].material = k === lit ? onMats[k] : off;
    }
  };
}

// ---- bus stops --------------------------------------------------------------
function stops(env, signs, { ok, take, at }) {
  const { B, ctx } = env;
  const list = [['dt-b', 0.62, 1], ['dt-m', 0.3, -1], ['dt-n', 0.72, 1], ['dt-e', 0.3, 1], ['north', 0.42, -1], ['bazaar', 0.18, -1], ['foundry', 0.45, 1],
    ['lane', 0.12, 1], ['lane', 0.78, -1], ['quay', 0.34, 1], ['quay', 0.75, -1], ['south', 0.2, 1], ['ring', 0.12, -1], ['ring', 0.4, 1], ['ring', 0.62, -1], ['ring', 0.9, -1], ['lookout', 0.08, -1]];
  for (const [name, f, side] of list) {
    const p = road(name);
    let q = null;
    search: for (const ds of [0, 6, -6, 12, -12, 20, -20]) for (const sd of [side, -side]) {
      const c = beside(p, f * p.length + ds, sd, p.width / 2 + 1.35);
      if (ok(c, 1.2) && [-1.9, 1.9].every((k) => ok({ x: c.x + c.tx * k, z: c.z + c.tz * k }, 0.2))) { q = c; break search; }
    }
    if (!q) continue;
    take(q, 3);
    at(q, q.ry, () => {
      const frame = '#3c6e78';
      B.box('paving', '#c3bbaa', [4, 0.14, 1.7], [0, 0.07, -0.05], { r: 0, solid: false });
      for (const x of [-1.6, 1.6]) B.box('matte', frame, [0.11, 2.5, 0.11], [x, 1.25, -0.7], { r: 0.02 });
      B.box('glass', '#ffffff', [3.1, 1.6, 0.04], [0, 1.35, -0.72], { r: 0 });
      B.box('matte', frame, [3.3, 0.09, 0.09], [0, 2.18, -0.7], { r: 0 });
      B.box('matte', frame, [3.8, 0.14, 1.7], [0, 2.56, -0.1], { r: 0.05 });
      B.box('matte', '#e9e3d2', [3.6, 0.05, 1.5], [0, 2.66, -0.1], { r: 0 });
      B.box('bulb', '#fff1cf', [2.2, 0.05, 0.16], [0, 2.46, -0.35], { r: 0, ao: false });
      B.box('wood', '#b9854e', [2.3, 0.09, 0.46], [-0.15, 0.56, -0.42]);
      for (const x of [-1.1, 0.8]) B.box('matte', '#3f4248', [0.09, 0.45, 0.4], [x, 0.3, -0.42], { r: 0 });
      signs.face(B, 'timetable', 0.6, 0.9, [1.2, 1.45, -0.685]);
      B.cyl('matte', '#8b9298', 0.055, 0.055, 2.8, [2.25, 1.4, 0.3], { seg: 6 });
      B.box('matte', '#2f6fa8', [0.7, 0.7, 0.06], [2.25, 2.85, 0.3], { r: 0 });
      for (const s of [1, -1]) signs.face(B, 'bus', 0.62, 0.62, [2.25, 2.85, 0.3 + s * 0.035], { ry: s > 0 ? 0 : PI });
    });
    ctx.blob(q.x, q.z, 4.4, 2.2, q.ry, q.y + 0.15); ctx.pool(q.x - q.nx * 0.3, q.z - q.nz * 0.3, 2.6, q.y + 0.2);
    // yellow bay line along the kerb
    const l = beside(p, arcNear(p, q.x, q.z), Math.sign((q.x - _at.x) * -_tan.z + (q.z - _at.z) * _tan.x) || side, p.width / 2 - 0.3);
    const bay = Math.sign((q.x - l.x) * l.nx + (q.z - l.z) * l.nz) >= 0 ? l : beside(p, arcNear(p, q.x, q.z), -1, p.width / 2 - 0.3);
    B.box('matte', '#e8b92e', [7, 0.02, 0.16], [bay.x, bay.y + 0.108, bay.z], { ry: bay.along, r: 0, ao: false, solid: false });
  }
}

// ---- finger posts naming the districts -------------------------------------
function signposts(env, signs, { ok, take, at }) {
  const { B, ctx } = env;
  const goal = Object.fromEntries(DISTRICTS.map((d) => [d.id, [(d.x0 + d.x1) / 2, (d.z0 + d.z1) / 2]]));
  const posts = [
    [-92, -137, ['downtown', 'square', 'bazaar']], [0, -137, ['bazaar', 'alley', 'downtown', 'square']], [0, -215, ['bazaar', 'downtown', 'square']],
    [146, -118, ['foundry', 'alley', 'lookout']], [295, -121, ['foundry', 'lookout', 'quay']], [234, -166, ['lookout', 'foundry']],
    [-272, -30, ['downtown', 'orchard', 'square']], [-272, 60, ['orchard', 'downtown', 'quay']], [-278, 150, ['orchard', 'quay']],
    [-45, 141, ['quay', 'trailer', 'square']], [-45, 256, ['quay', 'trailer', 'orchard']], [-250, 268, ['quay', 'orchard']],
    [292, 10, ['square', 'lookout', 'quay']], [130, -286, ['bazaar', 'lookout']], [-180, -135, ['downtown', 'square', 'bazaar']],
  ];
  for (const [x, z, ids] of posts) {
    let q = null;
    for (let rad = 5.5; rad <= 11 && !q; rad += 0.8) for (let k = 0; k < 16; k++) {
      const a = (k / 16) * PI * 2 + 0.4, c = { x: x + Math.cos(a) * rad, z: z + Math.sin(a) * rad };
      c.y = hillAt(c.x, c.z);
      const e = edge(c.x, c.z);
      if (e > 0.6 && e < 2.4 && ok(c, 0.7)) { q = c; break; }
    }
    if (!q) continue;
    take(q, 1.4);
    B.push(q.x, q.y, q.z);
    const top = 2.6 + ids.length * 0.56;
    B.cyl('matte', '#4a5258', 0.08, 0.11, top, [0, top / 2, 0], { seg: 8 });
    B.ball('matte', '#c9a24a', 0.15, [0, top + 0.1, 0]);
    ids.forEach((id, i) => {
      const [gx, gz] = goal[id], ry = Math.atan2(-(gz - z), gx - x), y = top - 0.32 - i * 0.56;
      B.push(0, 0, 0, ry);
      B.box('matte', '#e9e3d2', [3.1, 0.5, 0.07], [1.6, y, 0], { r: 0, solid: false });
      signs.face(B, `to-${id}-1`, 3.06, 0.47, [1.6, y, 0.04]);
      signs.face(B, `to-${id}--1`, 3.06, 0.47, [1.6, y, -0.04], { ry: PI });
      B.pop();
    });
    B.pop();
    ctx.blob(q.x, q.z, 1, 1);
  }
}

// ---- lamps ------------------------------------------------------------------
function lamp(env, q, style) {
  const { B, ctx } = env;
  B.push(q.x, q.y, q.z, q.ry);
  const reach = style === 'arm' ? 1.45 : 0, y = style === 'arm' ? 5.7 : 3.55;
  if (style === 'arm') {
    B.cyl('matte', '#5d656d', 0.15, 0.19, 0.6, [0, 0.3, 0], { seg: 8 });
    B.cyl('matte', '#79828a', 0.08, 0.11, 5.3, [0, 3.2, 0], { seg: 8 });
    B.box('matte', '#79828a', [0.11, 0.11, 1.6], [0, 5.86, 0.72], { r: 0 });
    B.box('matte', '#dcd8c4', [0.52, 0.2, 0.9], [0, 5.83, 1.45], { r: 0 });
    B.box('bulb', '#fff1cf', [0.36, 0.07, 0.66], [0, 5.7, 1.45], { r: 0, ao: false });
  } else {
    const iron = style === 'lantern' ? '#6b3a2e' : '#2f4a44';
    B.cyl('matte', iron, 0.13, 0.19, 0.55, [0, 0.27, 0], { seg: 8 });
    B.cyl('matte', iron, 0.06, 0.08, 3, [0, 2, 0], { seg: 8 });
    if (style === 'lantern') {
      B.box('lantern', '#ffd2a0', [0.42, 0.52, 0.42], [0, 3.7, 0], { r: 0.1, ao: false });
      B.cone('matte', iron, 0.42, 0.3, [0, 4.1, 0], { seg: 8 });
    } else {
      B.ball('bulb', '#fff0cc', 0.25, [0, 3.65, 0], { ao: false });
      B.cone('matte', iron, 0.34, 0.2, [0, 3.95, 0], { seg: 8 });
    }
  }
  const head = B.world(0, y - 0.4, reach);
  B.pop();
  ctx.blob(q.x, q.z, 1.1, 1.1, 0, q.y + 0.19);
  ctx.pool(head.x, head.z, style === 'arm' ? 6 : 4, q.y + 0.21);
  ctx.lamp(head.x, head.y, head.z, style === 'lantern' ? '#ff9048' : '#ffb45a', style === 'arm' ? 60 : 36);
}
function lamps(env, { ok, take }) {
  const style = { bazaar: 'lantern', 'yard-n': 'lantern', lane: 'globe', 'lane-mid': 'globe', quay: 'globe' };
  for (const p of NEW) {
    const kind = style[p.name] || 'arm', gap = p === RING ? 42 : kind === 'arm' ? 25 : 19;
    let side = 1;
    for (let s = 6; s < p.length - 4; s += gap) {
      const off = p.width / 2 + 0.65;
      for (const ds of [0, 3, -3, 6]) {
        const q = beside(p, s + ds, side, off);
        if (!ok(q, 4)) continue;
        take(q, 0.5); lamp(env, q, kind); break;
      }
      side = -side;
    }
  }
}

// ---- utility poles and sagging wires ----------------------------------------
function poles(env, { ok, take }) {
  const { B, ctx } = env;
  const list = [['lane', 1], ['lane-mid', -1], ['south', -1], ['yard-n', -1], ['foundry', -1], ['north', 1], ['dt-s', 1], ['quay', -1]];
  for (const [name, side] of list) {
    const p = road(name);
    let prev = null, last = null;
    for (let s = 4; s < p.length - 2; s += 21) {
      let q = null;
      for (const ds of [0, 2.5, -2.5, 5]) { const c = beside(p, s + ds, side, p.width / 2 + 1.75); if (ok(c, 0.35)) { q = c; break; } }
      if (!q || q.y > 0.3) { prev = null; continue; }
      take(q, 0.4);
      const tips = K.utilityPole(B, ctx, q.x, q.z, Math.atan2(q.tx, q.tz));
      // wires only span neighbours, and never sag through a junction's signal heads
      if (prev && Math.hypot(last.x - q.x, last.z - q.z) < 34) K.wires(B, prev, tips);
      prev = tips; last = q;
    }
  }
}

// ---- benches, bins, hydrants, planters, bollards ----------------------------
function furniture(env, { ok, take, at, r }) {
  const { B, ctx } = env;
  const bench = (q) => { at(q, q.ry, () => K.bench(B, 0, 0, 0)); ctx.blob(q.x, q.z, 2.4, 1.2, q.ry, q.y + 0.19); };
  const bin = (q) => at(q, 0, () => {
    const c = r.pick(['#3f7a52', '#4a6a8f', '#5a5f66']);
    B.cyl('matte', c, 0.3, 0.25, 0.85, [0, 0.6, 0], { seg: 9 });
    B.cyl('matte', '#2b2f34', 0.34, 0.34, 0.1, [0, 1.08, 0], { seg: 9 });
  });
  const planter = (q) => at(q, q.along, () => {
    B.box('matte', r.pick(['#b5673f', '#c9c0ae', '#8a5a3a']), [1.5, 0.5, 0.6], [0, 0.42, 0], { r: 0.07 });
    const bloom = r.pick(['#e8695c', '#f2c230', '#c77bc4', '#f4f1e4']);
    for (let i = 0; i < 5; i++) B.ball('matte', i % 2 ? '#4f7d43' : '#6f9c4c', r.range(0.22, 0.3), [-0.56 + i * 0.28, 0.8, r.range(-0.08, 0.08)], { detail: 0, ao: false, solid: false });
    for (let i = 0; i < 6; i++) B.ball('matte', bloom, 0.08, [r.range(-0.62, 0.62), r.range(0.9, 1.06), r.range(-0.2, 0.2)], { detail: 0, ao: false, solid: false });
  });
  const items = [bench, bin, planter, planter, bin, bench];
  let n = 0;
  for (const p of STREETS.filter((q) => q.town)) {
    let side = -1;
    for (let s = 13; s < p.length - 6; s += 13.5) {
      side = -side;
      const q = beside(p, s + r.range(-2, 2), side, p.width / 2 + 1.5);
      if (!ok(q, 1.3)) continue;
      take(q, 1); items[n++ % items.length](q);
    }
    for (let s = 31; s < p.length - 6; s += 71) {
      const q = beside(p, s, -1, p.width / 2 + 0.7);
      if (ok(q, 0.4)) { take(q, 0.4); at(q, 0, () => K.hydrant(B, 0, 0)); }
    }
  }
  // bollards along the market street, the quay and the bazaar mouth
  for (const [name, side, from, to] of [['quay', 1, 0.16, 0.6], ['bazaar', 1, 0.02, 0.22], ['dt-m', 1, 0.3, 0.75], ['yard-n', 1, 0.1, 0.9]]) {
    const p = road(name);
    for (let s = from * p.length; s < to * p.length; s += 3.2) {
      const q = beside(p, s, side, p.width / 2 + 0.5);
      if (!ok(q, 0.15, 0.4)) continue;
      take(q, 0.2);
      at(q, 0, () => { B.cyl('matte', '#3d444c', 0.1, 0.13, 0.85, [0, 0.55, 0], { seg: 8 }); B.ball('matte', '#c9a24a', 0.11, [0, 1.01, 0], { detail: 0 }); });
    }
  }
}

// ---- guard rails: the hill road, the ring's bends and every bridge approach --
function guardRails(env, { at }) {
  const { B } = env;
  const run = (p, side, s0, s1) => {
    const STEP = 2.6;
    for (let s = Math.max(s0, 1); s < Math.min(s1, p.length - 1) - STEP; s += STEP) {
      const off = p.width / 2 + 0.75, a = beside(p, s, side, off), b = beside(p, s + STEP, side, off);
      const clear = [a, b, { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }].every((q) => edge(q.x, q.z) > 0.5 && railDist(q.x, q.z) > 7 && carveAt(q.x, q.z) > -0.1);
      if (!clear) continue;
      const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, y = (a.y + b.y) / 2, len = Math.hypot(b.x - a.x, b.z - a.z);
      const ry = Math.atan2(-(b.z - a.z), b.x - a.x);
      B.box('matte', '#c3c9ce', [len + 0.08, 0.28, 0.08], [x, y + 0.72, z], { ry, rz: Math.atan2(b.y - a.y, len), r: 0, ao: false });
      at(a, 0, () => B.box('matte', '#7c848b', [0.12, 0.82, 0.12], [0, 0.4, 0], { r: 0 }));
    }
  };
  const look = road('lookout');
  for (const side of [-1, 1]) run(look, side, look.length * 0.28, look.length);
  for (const [x, z] of [[-262, -240], [-225, -276], [230, -296], [288, -272], [282, 240], [235, 280], [-250, 268], [-278, 220]]) {
    const s = arcNear(RING, x, z), a = beside(RING, s - 6, 1, 8), c = beside(RING, s, 1, 8), b = beside(RING, s + 6, 1, 8);
    // the outside of the bend is the side the chord leaves behind
    const out = (c.x - (a.x + b.x) / 2) * c.nx + (c.z - (a.z + b.z) / 2) * c.nz > 0 ? 1 : -1;
    run(RING, out, s - 18, s + 18);
  }
  for (const { road: p, s0, s1 } of BRIDGES) for (const side of [-1, 1]) {
    run(p, side, s0 - 13, s0 - 1);
    run(p, side, s1 + 1, s1 + 13);
  }
}

// ---- speed limit and parking signs ------------------------------------------
function roadSigns(env, signs, { ok, take, at, r }) {
  const { B } = env;
  for (const p of NEW) {
    const gap = p === RING ? 170 : 88;
    for (let s = 40, i = 0; s < p.length - 20; s += gap, i++) {
      const side = i % 2 ? 1 : -1, q = beside(p, s + r.range(-5, 5), side, p.width / 2 + 0.75);
      if (!ok(q, 0.6)) continue;
      take(q, 0.5);
      // face the driver on this side (they drive on the right)
      at(q, Math.atan2(q.tx * side, q.tz * side), () => {
        B.cyl('matte', '#8b9298', 0.05, 0.05, 2.4, [0, 1.2, 0], { seg: 6 });
        const rect = p.town && i % 3 === 2 ? 'park' : 'limit';
        B.cyl('matte', '#c7ccd0', 0.44, 0.44, 0.04, [0, 2.6, -0.02], { rx: PI / 2, seg: rect === 'park' ? 4 : 14 });
        signs.face(B, rect, rect === 'park' ? 0.56 : 0.6, rect === 'park' ? 0.56 : 0.6, [0, 2.6, 0.012]);
      });
    }
  }
}

// ---- billboards in the open ground ------------------------------------------
function billboards(env, signs, { at }) {
  const { B, ctx } = env;
  const list = [['ring', 0.052, 0], ['ring', 0.47, 1], ['ring', 0.71, 2], ['west', 0.78, 3], ['east', 0.82, 1], ['north', 0.14, 2]];
  for (const [name, f, ad] of list) {
    const p = ROADS.find((q) => q.name === name);
    let q = null;
    search: for (const ds of [0, 10, -10, 22, -22]) for (const side of [-1, 1]) {
      const c = beside(p, f * p.length + ds, side, p.width / 2 + 7);
      const free = [-4, -2, 0, 2, 4].every((k) => {
        const x = c.x + c.tx * k, z = c.z + c.tz * k;
        return Math.abs(x) < HALF - 3 && Math.abs(z) < HALF - 3 && edge(x, z) > 4 && railDist(x, z) > 8 && carveAt(x, z) > -0.1 && hillAt(x, z) < 0.3 && ctx.isClear(x, z, 1)
          && DISTRICTS.every((d) => x < d.x0 - 2 || x > d.x1 + 2 || z < d.z0 - 2 || z > d.z1 + 2);
      });
      if (free) { q = c; break search; }
    }
    if (!q) continue;
    // angled towards oncoming traffic
    at(q, q.ry, () => {
      for (const x of [-2.6, 2.6]) B.box('matte', '#4a5258', [0.24, 3.4, 0.24], [x, 1.7, -0.15], { r: 0 });
      B.box('matte', '#e9e3d2', [7.7, 3.95, 0.18], [0, 4.7, 0], { r: 0.06 });
      signs.face(B, 'ad' + ad, 7.4, 3.67, [0, 4.7, 0.1]);
      B.box('matte', '#4a5258', [7.7, 0.1, 0.55], [0, 2.68, 0.2], { r: 0 });
      for (const x of [-2.4, 0, 2.4]) { B.box('matte', '#3b4046', [0.07, 0.07, 0.7], [x, 6.82, 0.35], { r: 0 }); B.box('bulb', '#fff1cf', [0.4, 0.08, 0.16], [x, 6.8, 0.68], { r: 0, ao: false }); }
    });
    for (const k of [-3, 0, 3]) ctx.clear(q.x + q.tx * k, q.z + q.tz * k, 2.6);
    ctx.blob(q.x, q.z, 8, 1.6, q.ry);
  }
}

// ---- level crossings the ring makes over the railway ------------------------
function levelCrossings(env, signs, { at }) {
  const { B, scene, rail } = env;
  const hits = [];
  for (const a of RAIL.samples) for (const b of RING.samples) {
    if (a.distanceTo(b) > 1.2 || Math.abs(a.x) > HALF - 8 || Math.abs(a.z) > HALF - 8 || hits.some((h) => Math.hypot(h.x - a.x, h.z - a.z) < 20)) continue;
    hits.push({ x: a.x, z: a.z });
  }
  const red = new THREE.MeshStandardMaterial({ color: '#5a1812', emissive: '#ff2a18', emissiveIntensity: 2.2, roughness: 0.7 });
  const geo = new THREE.IcosahedronGeometry(0.2, 1), lights = [];
  for (const h of hits) {
    const s = arcNear(RING, h.x, h.z), hw = RING.width / 2;
    for (let k = -4.6; k <= 4.6; k += 0.55) {
      const q = beside(RING, s + k, 1, 0);
      B.box('wood', '#8a6a4c', [0.5, 0.1, RING.width + 0.4], [q.x, 0.13, q.z], { ry: q.along, r: 0, ao: false, solid: false });
    }
    for (const end of [-1, 1]) {
      const side = -end, q = beside(RING, s + end * 9, side, hw + 1.1);
      at(q, Math.atan2(q.tx * end, q.tz * end), () => {
        B.cyl('matte', '#d9dcdd', 0.12, 0.14, 3.4, [0, 1.7, 0], { seg: 8 });
        for (const k of [-0.75, 0.75]) B.box('matte', '#f4f1e8', [1.7, 0.25, 0.07], [0, 3.75, 0], { rz: k, r: 0, ao: false });
        B.box('matte', '#3a3d42', [1.1, 0.45, 0.25], [0, 2.75, 0], { r: 0.08 });
        for (const x of [-0.3, 0.3]) {
          const m = new THREE.Mesh(geo, red); m.position.copy(B.world(x, 2.75, 0.17)); scene.add(m);
          lights.push({ m, h, x });
        }
      });
    }
  }
  return (t) => {
    const blink = Math.floor(t * 2.4) % 2 === 0;
    for (const { m, h, x } of lights) m.visible = blink === x > 0 && rail.carPos.some((p) => Math.hypot(p.x - h.x, p.z - h.z) < 75);
  };
}
