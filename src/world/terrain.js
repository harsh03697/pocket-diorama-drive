import * as THREE from 'three/webgpu';
import { HALF, ROADS, BRIDGES, RIVER, GORGE, height, carveAt, isScrub, roadInfo, railDist, sampleAt, DISTRICTS } from './layout.js';
import { rng, smooth } from '../core/rng.js';

export function makeTerrain(lib, scene, B, ctx) {
  const TILES = 5, N = 64, size = (HALF * 2) / TILES;
  for (let i = 0; i < TILES; i++) for (let j = 0; j < TILES; j++) ground(lib, scene, -HALF + size * (i + 0.5), -HALF + size * (j + 0.5), size, N);
  plinth(B);
  waterEdges(ctx);
}

function ground(lib, scene, cx, cz, size, N) {
  const g = new THREE.PlaneGeometry(size, size, N, N);
  g.rotateX(-Math.PI / 2); g.translate(cx, 0, cz);
  const pos = g.attributes.position, uv = g.attributes.uv, col = new Float32Array(pos.count * 3);
  const grassA = new THREE.Color('#7f9440'), grassB = new THREE.Color('#b3a246'), grassC = new THREE.Color('#5c7d3a');
  const sand = new THREE.Color('#cfae77'), sand2 = new THREE.Color('#b9925f'), town = new THREE.Color('#8d8a7a'), rock = new THREE.Color('#9b7a5e'), bed = new THREE.Color('#5f6a5a'), lot = new THREE.Color('#938f80'), verge = new THREE.Color('#9a8450');
  const c = new THREE.Color(), r = rng(3), yardC = new THREE.Color('#b18a5c');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, height(x, z));
    const n = Math.sin(x * 0.06 + Math.sin(z * 0.04) * 2) * Math.sin(z * 0.075 - x * 0.02);
    c.copy(grassA).lerp(n > 0 ? grassB : grassC, Math.abs(n) * 0.9);
    const info = roadInfo(x, z);
    if (info.path) c.lerp(verge, (1 - smooth(info.path.width / 2, info.path.width / 2 + 4.5, info.d)) * 0.75);
    const townK = Math.max(1 - smooth(20, 40, Math.hypot(x + 74, z)), 1 - smooth(16, 34, Math.hypot(x - 98, z + 108)));
    c.lerp(town, townK * 0.85);
    const s = isScrub(x, z);
    c.lerp(n > 0.2 ? sand2 : sand, s);
    c.lerp(sand2, (1 - smooth(4, 9, railDist(x, z))) * 0.8);
    const yard = Math.hypot((x + 89) / 1.25, z - 106) + Math.sin(x * 0.4) * 1.6 + Math.sin(z * 0.33) * 1.4;
    c.lerp(yardC, (1 - smooth(14, 23, yard)) * 0.85);
    for (const d of DISTRICTS) if (d.id === 'downtown' || d.id === 'bazaar' || d.id === 'foundry' || d.id === 'quay') {
      const out = Math.hypot(Math.max(d.x0 - x, 0, x - d.x1), Math.max(d.z0 - z, 0, z - d.z1));
      if (out < 8) c.lerp(d.id === 'foundry' ? sand2 : lot, (1 - out / 8) * 0.9);
    }
    const cut = carveAt(x, z);
    if (cut < -0.15) c.copy(rock).lerp(bed, smooth(3, 6, -cut) * (Math.abs(z - RIVER.z(x)) < RIVER.half + 2 ? 1 : 0.2)).multiplyScalar(0.9 + 0.12 * Math.sin(pos.getY(i) * 4));
    c.multiplyScalar(0.95 + r() * 0.1);
    col.set([c.r, c.g, c.b], i * 3);
    uv.setXY(i, x / 14, z / 14);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, lib.m.ground);
  mesh.userData.soft = true; // the ground itself is never an obstacle
  mesh.receiveShadow = true;
  scene.add(mesh);
}

function plinth(B) {
  // wooden plinth so the whole basin reads as a model on a table
  const wood = '#8a5c38';
  for (const [w, d, x, z] of [[HALF * 2 + 6, 3, 0, -HALF - 1.5], [HALF * 2 + 6, 3, 0, HALF + 1.5], [3, HALF * 2, -HALF - 1.5, 0], [3, HALF * 2, HALF + 1.5, 0]]) {
    B.box('wood', wood, [w, 12, d], [x, -5.7, z], { r: 0.35, ao: false, solid: false });
    B.box('matte', '#4a3326', [w + 0.6, 1, d + 0.6], [x, -11.6, z], { r: 0.2, ao: false, solid: false });
  }
}

// Nothing drives into water: invisible walls along both banks, and parapets along every bridge.
function waterEdges(ctx) {
  const open = (x, z) => { const i = roadInfo(x, z); return i.path && i.d < i.path.width / 2 + 1.3; };
  // a road running along the bank pushes the wall towards the water; a road crossing it leaves a gap
  const wall = (x, z, wx, wz) => {
    for (let k = 0; open(x, z) && k < 3; k++) { x += wx; z += wz; }
    if (Math.abs(x) < HALF && Math.abs(z) < HALF && !open(x, z)) ctx.solids.add({ x, z, r: 1.2, top: 0.9 });
  };
  const re = RIVER.half + RIVER.bank - 0.5, ge = GORGE.half + GORGE.bank - 0.5;
  for (let x = -HALF; x <= HALF; x += 2) for (const side of [-1, 1]) {
    const z = RIVER.z(x) + side * re;
    if (!(side < 0 && Math.abs(x - GORGE.x(z)) < ge)) wall(x, z, 0, -side);
  }
  for (let z = GORGE.z0 + 10; z < HALF; z += 2) for (const side of [-1, 1]) {
    const x = GORGE.x(z) + side * ge;
    if (z < RIVER.z(x) - re && carveAt(x - side * 2, z) < -0.8) wall(x, z, -side, 0);
  }
  const at = new THREE.Vector3(), tan = new THREE.Vector3();
  for (const { road, s0, s1 } of BRIDGES) for (let s = s0 - 1; s <= s1 + 1; s += 1.5) for (const side of [-1, 1]) {
    sampleAt(road, s, at, tan);
    const off = (road.width / 2 + 0.9) * side, x = at.x - tan.z * off, z = at.z + tan.x * off;
    if (roadInfo(x, z, road).d > 5.5) ctx.solids.add({ x, z, r: 0.45, top: 1.1 });
  }
}
