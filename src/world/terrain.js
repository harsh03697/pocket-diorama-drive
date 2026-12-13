import * as THREE from 'three/webgpu';
import { HALF, height, isScrub, roadInfo, railDist } from './layout.js';
import { rng, smooth } from '../core/rng.js';

export function makeTerrain(lib, scene, B) {
  const N = 220, g = new THREE.PlaneGeometry(HALF * 2, HALF * 2, N, N);
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position, uv = g.attributes.uv, col = new Float32Array(pos.count * 3);
  const grassA = new THREE.Color('#7f9440'), grassB = new THREE.Color('#b3a246'), grassC = new THREE.Color('#5c7d3a');
  const sand = new THREE.Color('#cfae77'), sand2 = new THREE.Color('#b9925f'), town = new THREE.Color('#8d8a7a'), verge = new THREE.Color('#9a8450');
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
    c.multiplyScalar(0.95 + r() * 0.1);
    col.set([c.r, c.g, c.b], i * 3);
    uv.setXY(i, x / 14, z / 14);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, lib.m.ground);
  mesh.receiveShadow = true;
  scene.add(mesh);

  // wooden plinth so the whole basin reads as a model on a table
  const wood = '#8a5c38';
  for (const [w, d, x, z] of [[HALF * 2 + 6, 3, 0, -HALF - 1.5], [HALF * 2 + 6, 3, 0, HALF + 1.5], [3, HALF * 2, -HALF - 1.5, 0], [3, HALF * 2, HALF + 1.5, 0]]) {
    B.box('wood', wood, [w, 9, d], [x, -4.2, z], { r: 0.35, ao: false });
    B.box('matte', '#4a3326', [w + 0.6, 1, d + 0.6], [x, -8.6, z], { r: 0.2, ao: false });
  }
}
