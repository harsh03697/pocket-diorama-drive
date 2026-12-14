import * as THREE from 'three/webgpu';
import { ROADS, LOOP, EAST, DIRT, roadInfo, railDist, sampleAt, hillAt } from './layout.js';
import { rng } from '../core/rng.js';

// Ribbon following a spline; `across` lets dirt roads have darker wheel ruts.
function ribbon(lib, scene, p, mat, lanes, y) {
  const n = Math.ceil(p.length / 1.5), W = lanes.length;
  const pos = [], col = [], uv = [], idx = [];
  const at = new THREE.Vector3(), tan = new THREE.Vector3(), c = new THREE.Color(), r = rng(p.name.length * 17);
  for (let i = 0; i <= n; i++) {
    sampleAt(p, (i / n) * p.length, at, tan);
    const sx = -tan.z, sz = tan.x;
    for (const [off, color, dy] of lanes) {
      const x = at.x + sx * off, z = at.z + sz * off;
      pos.push(x, y + (dy || 0) + hillAt(x, z), z); uv.push(x / 6, z / 6);
      c.set(color).multiplyScalar(0.96 + r() * 0.08); col.push(c.r, c.g, c.b);
    }
    if (i < n) for (let j = 0; j < W - 1; j++) {
      const a = i * W + j, b = a + W;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, lib.m[mat]);
  mesh.userData.soft = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
}

export function makeRoads(lib, scene, B, ctx) {
  ROADS.forEach((p, k) => {
    const h = p.width / 2;
    if (p.kind === 'paved') {
      ribbon(lib, scene, p, 'asphalt', [[-h, '#55565c'], [-h * 0.5, '#4a4b52'], [0, '#53545a'], [h * 0.5, '#4a4b52'], [h, '#55565c']], 0.07 + (k % 8) * 0.0035);
    } else {
      ribbon(lib, scene, p, 'ground', [[-h - 0.7, '#a38a4e'], [-h * 0.8, '#b98a58'], [-h * 0.42, '#96683f'], [0, '#bd9060'], [h * 0.42, '#96683f'], [h * 0.8, '#b98a58'], [h + 0.7, '#a38a4e']], 0.045);
    }
  });

  const at = new THREE.Vector3(), tan = new THREE.Vector3();
  const junction = (x, z, self, d) => roadInfo(x, z, self).d < d;
  // centre dashes
  for (const p of ROADS) {
    const color = p.kind === 'paved' ? '#efe9d8' : '#f3e9cc';
    for (let s = 2; s < p.length - 2; s += 4.6) {
      sampleAt(p, s, at, tan);
      if (junction(at.x, at.z, p, 5.5) || railDist(at.x, at.z) < 5) continue;
      if (hillAt(at.x, at.z) > 0.4) continue;
      B.box('matte', color, [2.1, 0.02, 0.18], [at.x, 0.104, at.z], { ry: Math.atan2(-tan.z, tan.x), r: 0, ao: false });
    }
  }
  // crosswalks at the crossroads and by the ramen corner
  const zebra = (x, z, ry) => {
    B.push(x, 0, z, ry);
    for (let i = -3.5; i <= 3.5; i += 1.4) B.box('matte', '#eee9da', [3, 0.02, 0.7], [0, 0.098, i], { r: 0, ao: false });
    B.pop();
  };
  zebra(-83, 0, 0); zebra(-98, 0, 0); zebra(-90, -8, Math.PI / 2); zebra(80, -100, 0);
  // stop lines
  B.box('matte', '#eee9da', [0.45, 0.02, 4], [-80.6, 0.098, 2.3], { r: 0, ao: false });
  B.box('matte', '#eee9da', [0.45, 0.02, 4], [-100.4, 0.098, -2.3], { r: 0, ao: false });
  // storm drains
  for (const [x, z] of [[-80, 4.1], [-62, -4.1], [-38, 4.1], [-12, -4.1], [95, -96.6], [-86, -14]]) {
    B.box('matte', '#2d2f33', [1.3, 0.03, 0.7], [x, 0.1, z], { r: 0.01 });
    for (let i = -0.5; i <= 0.5; i += 0.2) B.box('matte', '#8b8f95', [0.08, 0.02, 0.56], [x + i, 0.125, z], { r: 0 });
  }
  // raised sidewalks with curb stones, only where the town is
  const townAt = (x, z) => (x > -130 && x < 30 && Math.abs(z) < 30) || Math.hypot(x - 96, z + 104) < 44 || (x < -78 && z < 0 && z > -60);
  for (const p of [LOOP, EAST, ROADS[2]]) {
    for (let s = 0; s < p.length; s += 2) {
      sampleAt(p, s, at, tan);
      for (const side of [-1, 1]) {
        const ox = -tan.z * side, oz = tan.x * side, ry = Math.atan2(-tan.z, tan.x);
        const cx = at.x + ox * 4.75, cz = at.z + oz * 4.75, wx = at.x + ox * 6.15, wz = at.z + oz * 6.15;
        if (!townAt(at.x, at.z) || junction(wx, wz, p, 5.8) || railDist(wx, wz) < 6) continue;
        B.box('matte', '#d8d3c4', [1.96, 0.2, 0.42], [cx, 0.11, cz], { ry, r: 0.06 });
        B.box('paving', '#bdb6a8', [2.04, 0.17, 2.4], [wx, 0.09, wz], { ry, r: 0.02 });
      }
    }
  }
  // square corners
  for (const [x, z, w, d] of [[-77, -13, 15, 13], [-77, 13.5, 15, 13], [-103, -13, 15, 13], [-103, 13.5, 15, 13]])
    B.box('paving', '#c3bbaa', [w, 0.15, d], [x, 0.075, z], { r: 0.04 });
  // yards in front of the alley shops
  B.box('paving', '#b6aa98', [50, 0.15, 14], [98, 0.075, -113], { r: 0.04 });
}
