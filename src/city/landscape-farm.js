// Open country between the districts: fields, a farm, windmills, hay and dry-stone walls.
import * as THREE from 'three/webgpu';
import { DISTRICTS, HALF, height, carveAt, hillAt, roadInfo, railDist } from '../world/layout.js';
import * as K from '../props/kit.js';
import { rng } from '../core/rng.js';
import { bag, blades, merge, paint } from './landscape-parts.js';

const PI = Math.PI;

export function buildFarm({ B, ctx, scene, lib }) {
  const r = rng(64);
  // open ground: off roads and rails, out of every district and clear of what is already there
  const open = (x, z, pad = 4) => {
    if (Math.abs(x) > HALF - 6 || Math.abs(z) > HALF - 6 || carveAt(x, z) < -0.1 || hillAt(x, z) > 0.5 || !ctx.isClear(x, z, 0)) return false;
    const i = roadInfo(x, z);
    if (i.path && i.d < i.path.width / 2 + pad) return false;
    return railDist(x, z) > 9 && DISTRICTS.every((d) => x < d.x0 - 3 || x > d.x1 + 3 || z < d.z0 - 3 || z > d.z1 + 3);
  };
  const openRect = (x, z, w, d, pad) => [-0.5, -0.25, 0, 0.25, 0.5].every((i) => [-0.5, 0, 0.5].every((j) => open(x + i * w, z + j * d, pad)));
  // flattest free spot near a wanted position, so buildings do not sink into the rolling ground
  const site = (x, z, w, d) => {
    let best = null, score = 1e9;
    for (let dx = -18; dx <= 18; dx += 3) for (let dz = -18; dz <= 18; dz += 3) {
      const px = x + dx, pz = z + dz;
      if (!openRect(px, pz, w, d, 4)) continue;
      const hs = [[0, 0], [w / 2, d / 2], [-w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]].map(([a, b]) => height(px + a, pz + b));
      const s = Math.max(...hs) * 3 + Math.hypot(dx, dz) * 0.1;
      if (s < score) { score = s; best = { x: px, z: pz, y: Math.min(...hs) }; }
    }
    return best;
  };
  const claim = (x, z, w, d) => { for (let i = -w / 2; i <= w / 2; i += 3) for (let j = -d / 2; j <= d / 2; j += 3) ctx.clear(x + i, z + j, 2.4); };
  const solid = (x, z, hw, hd, top) => ctx.solids.add({ x, z, hw, hd, c: 1, s: 0, top });
  const raw = { solid: false };

  // ---- barn, silo and farmhouse --------------------------------------------
  const barn = (at) => {
    B.push(at.x, at.y, at.z);
    B.box('matte', '#8b8176', [11.4, 1.2, 8.4], [0, -0.1, 0], raw);
    B.box('siding', '#a8433a', [11, 4.2, 8], [0, 2.6, 0], { r: 0.08, ...raw });
    B.gable('corrug', '#5a5f6a', 9.2, 2.9, 11.8, [0, 4.7, 0], { ry: PI / 2, ...raw });
    for (const x of [-5.55, 5.55]) B.gable('siding', '#a8433a', 8, 2.5, 0.1, [x, 4.7, 0], { ry: PI / 2, ...raw });
    B.box('matte', '#efe6d4', [3.6, 3.3, 0.1], [0, 2.1, 4.03], raw);
    B.box('wood', '#7a3a30', [3.2, 3.1, 0.14], [0, 2, 4.04], raw);
    for (const k of [-0.76, 0.76]) B.box('matte', '#efe6d4', [4.3, 0.16, 0.06], [0, 2, 4.14], { rz: k, ...raw });
    for (const x of [-4, 4]) K.windowUnit(B, x, 2.6, 4, 1.1, 1.1, { sill: false });
    B.box('bulb', '#fff0c8', [0.2, 0.3, 0.2], [0, 4, 4.14], { ao: false, ...raw });
    B.pop();
    solid(at.x, at.z, 5.6, 4.1, 5); ctx.blob(at.x, at.z, 16, 12, 0, at.y + 0.12); ctx.pool(at.x, at.z + 6, 3.6, at.y + 0.2);
  };
  const silo = (x, z, h) => {
    const y = height(x, z);
    B.cyl('corrug', '#c7ccd0', 2, 2, h, [x, y + h / 2 - 0.3, z], { seg: 16, ...raw });
    for (let k = 1; k < h; k += 2.1) B.cyl('matte', '#8f969c', 2.06, 2.06, 0.14, [x, y + k, z], { seg: 16, ...raw });
    B.ball('matte', '#9aa3aa', 2.02, [x, y + h - 0.3, z], { detail: 2, scale: [1, 0.6, 1], ...raw });
    solid(x, z, 1.7, 1.7, h); ctx.blob(x, z, 6, 6, 0, y + 0.12); ctx.clear(x, z, 3);
  };
  const cottage = (at) => {
    B.push(at.x, at.y, at.z);
    B.box('matte', '#8b8176', [7.4, 1, 6], [0, -0.05, 0], raw);
    B.box('siding', '#efe6d4', [7, 3.1, 5.6], [0, 2, 0], { r: 0.08, ...raw });
    B.gable('rooftile', '#3f7f7a', 6.6, 2.1, 7.7, [0, 3.55, 0], { ry: PI / 2, ...raw });
    B.box('brick', '#a85a42', [0.7, 1.8, 0.7], [2, 5, -0.8], raw);
    K.door(B, -1.8, 2.8, { color: '#a8453a' });
    for (const x of [0.4, 2.3]) K.windowUnit(B, x, 2.2, 2.8, 1.2, 1.2);
    B.box('bulb', '#fff0c8', [0.18, 0.26, 0.18], [-0.8, 2.9, 2.95], { ao: false, ...raw });
    B.pop();
    solid(at.x, at.z, 3.6, 2.9, 4); ctx.blob(at.x, at.z, 10, 8, 0, at.y + 0.12); ctx.pool(at.x - 1.8, at.z + 4.2, 2.8, at.y + 0.2);
  };
  for (const [x, z] of [[-172, -92], [-52, -196]]) {
    const b = site(x, z, 13, 10);
    if (!b) continue;
    barn(b); claim(b.x, b.z, 15, 13);
    for (const [dx, h] of [[11, 8.5], [15.5, 6.5]]) {
      const at = site(b.x + dx, b.z - 1, 5, 5);
      if (at) silo(at.x, at.z, h);
    }
    const c = site(b.x - 17, b.z + 4, 9, 8);
    if (c) { cottage(c); claim(c.x, c.z, 11, 10); }
  }

  // ---- windmills -------------------------------------------------------------
  const hubs = [];
  const sailGeo = (() => {
    const parts = [];
    for (let k = 0; k < 4; k++) {
      const arm = [paint(new THREE.BoxGeometry(0.22, 6.2, 0.16).translate(0, 3.1, 0), '#6d4a30'), paint(new THREE.BoxGeometry(1.25, 4.6, 0.06).translate(0.72, 3.7, 0), '#f1e9d6')];
      for (let y = 1.6; y < 6.2; y += 0.9) arm.push(paint(new THREE.BoxGeometry(1.35, 0.08, 0.1).translate(0.68, y, 0.02), '#8a6646'));
      parts.push(...arm.map((g) => g.rotateZ((k * PI) / 2)));
    }
    parts.push(paint(new THREE.CylinderGeometry(0.4, 0.4, 0.6, 8).rotateX(PI / 2), '#4a3326'));
    return merge(parts);
  })();
  const sailMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 });
  for (const [wx, wz, ry] of [[-52, -238, 0.5], [-226, -74, 0.9], [-205, 10, 0.2], [268, 96, -1.1], [186, 264, -0.3]]) {
    const at = site(wx, wz, 7, 7);
    if (!at) continue;
    const y = at.y - 0.3;
    B.cyl('brick', '#e9dfc8', 1.6, 2.6, 8.4, [at.x, y + 4.2, at.z], { seg: 10, ...raw });
    B.cone('rooftile', '#8c3b35', 2.1, 2.1, [at.x, y + 9.4, at.z], { seg: 10, ...raw });
    const fx = Math.sin(ry), fz = Math.cos(ry);
    B.box('wood', '#7a4a32', [1.1, 2.1, 0.2], [at.x + fx * 2.4, y + 1.3, at.z + fz * 2.4], { ry, rx: -0.11, ...raw });
    B.box('interior', '#ffffff', [0.7, 0.8, 0.12], [at.x + fx * 2.02, y + 5.2, at.z + fz * 2.02], { ry, rect: 'win3', r: 0, ao: false, ...raw });
    const m = new THREE.Mesh(sailGeo, sailMat);
    m.position.set(at.x + fx * 2.35, y + 8, at.z + fz * 2.35); m.rotation.set(0, ry, 0, 'YXZ'); m.castShadow = true; scene.add(m);
    hubs.push({ m, speed: 0.5 + r() * 0.3, phase: r() * 6 });
    solid(at.x, at.z, 2.1, 2.1, 9); ctx.blob(at.x, at.z, 8, 8, 0, at.y + 0.12); claim(at.x, at.z, 8, 8);
  }

  // ---- fields -----------------------------------------------------------------
  const soil = { pos: [], col: [] };
  const colour = new THREE.Color();
  // strip of tilled earth draped over the ground
  const furrow = (x0, x1, z, w, tone) => {
    colour.set(tone);
    for (let x = x0; x < x1 - 0.01; x += 2) {
      const xb = Math.min(x1, x + 2), v = [[x, z - w / 2], [xb, z - w / 2], [x, z + w / 2], [xb, z + w / 2]].map(([a, b]) => [a, height(a, b) + 0.09, b]);
      for (const i of [0, 2, 1, 1, 2, 3]) { soil.pos.push(...v[i]); soil.col.push(colour.r, colour.g, colour.b); }
    }
  };
  const crops = {
    wheat: { bag: bag(blades(10, 0.95, 0.07, 0.42, 2), { side: THREE.DoubleSide }), tints: ['#e0b446', '#d09f30', '#e8c25a'], soil: '#a97f48', gap: 0.9, row: 1.4 },
    greens: { bag: bag(new THREE.IcosahedronGeometry(0.42, 0), { flat: true }), tints: ['#5f9a3e', '#79ad48', '#4c8a42'], soil: '#7d5534', gap: 1.05, row: 1.8 },
    lavender: { bag: bag(blades(12, 0.62, 0.09, 0.4, 5), { side: THREE.DoubleSide }), tints: ['#9a6fc4', '#8a5fb4', '#b085d0'], soil: '#96764e', gap: 0.95, row: 1.8 },
    pumpkin: { bag: bag(merge([paint(new THREE.IcosahedronGeometry(0.36, 0).scale(1, 0.72, 1), '#ffffff'), paint(new THREE.CylinderGeometry(0.04, 0.06, 0.2, 4, 1, true).translate(0, 0.3, 0), '#8aa060')])), tints: ['#e8812a', '#d9661f', '#f09a3a'], soil: '#8a6038', gap: 1.5, row: 2 },
    stubble: { bag: bag(blades(8, 0.22, 0.05, 0.4, 9), { side: THREE.DoubleSide }), tints: ['#d8bb6a'], soil: '#bd9a58', gap: 1.3, row: 1.6 },
  };
  const bales = bag(merge([paint(new THREE.CylinderGeometry(0.75, 0.75, 1.3, 11).rotateZ(PI / 2), '#ffffff'), paint(new THREE.CylinderGeometry(0.5, 0.5, 1.33, 11).rotateZ(PI / 2), '#cfae5c')]), { flat: true });
  const stones = bag(new THREE.IcosahedronGeometry(0.55, 0), { flat: true });
  const scarecrows = [];
  const sown = []; // reserved once everything in the fields has been placed

  const wall = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / 0.75);
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * i) / n;
      if (!open(x, z, 3)) continue;
      const y = height(x, z);
      stones.add(x, y + 0.24, z, [r.range(0.85, 1.1), r.range(0.6, 0.85), r.range(0.7, 0.95)], r() * 6, r.pick(['#a9a294', '#8f897c', '#bdb5a3']));
      if (r() < 0.75) stones.add(x + r.range(-0.2, 0.2), y + 0.66, z + r.range(-0.1, 0.1), r.range(0.5, 0.7), r() * 6, r.pick(['#b3ac9c', '#999285']));
      if (y < 0.5 && i % 2 === 0) ctx.solids.add({ x, z, r: 0.55, top: 0.9 });
    }
  };

  // a field fills whatever part of its rectangle is free
  const field = (x0, z0, x1, z1, kind, fence = true) => {
    const c = crops[kind];
    let grew = false;
    for (let z = z0 + c.row / 2; z < z1; z += c.row) {
      let run = null;
      for (let x = x0; x <= x1 + 0.01; x += 2) {
        const ok = x < x1 && open(x, z, 4.5) && open(x + 1, z, 4.5);
        if (ok && run === null) run = x;
        if (!ok && run !== null) {
          if (x - run >= 6) {
            furrow(run, x, z, c.row * 0.72, c.soil);
            for (let px = run + 0.4; px < x; px += c.gap) {
              const pz = z + r.range(-0.12, 0.12);
              c.bag.add(px + r.range(-0.15, 0.15), height(px, pz) + (kind === 'greens' || kind === 'pumpkin' ? 0.24 : 0.05), pz, r.range(0.75, 1.15), r() * 6, r.pick(c.tints));
            }
            for (let px = run; px <= x; px += 3) sown.push([px, z]);
            grew = true;
          }
          run = null;
        }
      }
    }
    if (!grew) return;
    if (kind === 'stubble') for (let i = 0; i < 16; i++) {
      const x = r.range(x0 + 2, x1 - 2), z = r.range(z0 + 2, z1 - 2);
      if (!open(x, z, 5) || DISTRICTS.some((d) => x > d.x0 && x < d.x1 && z > d.z0 && z < d.z1)) continue;
      const y = height(x, z), ry = r() * 3;
      bales.add(x, y + 0.72, z, 1, ry, r.pick(['#e3c26a', '#d4ae54']));
      if (y < 0.5) ctx.solids.add({ x, z, r: 0.8, top: 1.4 });
    }
    if (fence) { wall(x0 - 1.5, z0 - 1.5, x1 + 1.5, z0 - 1.5); wall(x1 + 1.5, z0 - 1.5, x1 + 1.5, z1 + 1.5); wall(x0 - 1.5, z0 - 1.5, x0 - 1.5, z1 - 6); }
    else scarecrows.push([(x0 + x1) / 2 + 3, (z0 + z1) / 2]);
  };

  // west of the old loop
  field(-250, -117, -212, -86, 'wheat'); field(-206, -118, -184, -96, 'greens', false); field(-160, -116, -116, -88, 'stubble');
  field(-206, -72, -178, -50, 'lavender'); field(-148, -74, -108, -46, 'wheat', false); field(-252, -68, -232, -46, 'pumpkin');
  // between the west road and the orchard
  field(-256, -14, -220, 26, 'stubble'); field(-192, -8, -158, 30, 'greens'); field(-150, 4, -122, 30, 'lavender', false);
  // north middle
  field(-80, -270, -62, -228, 'lavender'); field(-42, -272, -12, -248, 'wheat'); field(-80, -176, -44, -146, 'pumpkin', false); field(-38, -186, -12, -150, 'greens'); field(-40, -232, -12, -204, 'stubble');
  // across the gorge and south of the river
  field(254, 40, 283, 78, 'wheat'); field(254, 122, 283, 160, 'stubble'); field(158, 252, 182, 274, 'greens', false); field(196, 250, 260, 276, 'wheat');
  field(-12, 172, 22, 196, 'pumpkin');

  for (const [x, z] of scarecrows) {
    if (!open(x, z, 4)) continue;
    const y = height(x, z);
    B.box('wood', '#8a6648', [0.12, 2.1, 0.12], [x, y + 1, z], raw);
    B.box('wood', '#8a6648', [1.5, 0.1, 0.1], [x, y + 1.55, z], raw);
    B.box('matte', '#3b6fb8', [0.75, 0.7, 0.3], [x, y + 1.4, z], raw);
    B.ball('matte', '#e3c98a', 0.25, [x, y + 2.15, z], raw);
    B.cone('matte', '#b5563c', 0.46, 0.34, [x, y + 2.45, z], { seg: 8, ...raw });
  }
  for (const [x, z] of sown) ctx.clear(x, z, 2);
  for (const c of Object.values(crops)) c.bag.build(scene, { cast: false });
  bales.build(scene); stones.build(scene, { cast: false });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(soil.pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(soil.col, 3));
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, polygonOffset: true, polygonOffsetFactor: -1 }));
  mesh.receiveShadow = true; scene.add(mesh);

  return (t) => { for (const h of hubs) h.m.rotation.z = h.phase + t * h.speed; };
}
