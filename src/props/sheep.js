// Low-poly sheep: idle motion comes from t; scatter offsets come from the player.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, clamp } from '../core/rng.js';
import { height, roadInfo } from '../world/layout.js';
import { pushOut } from '../world/collision.js';

let cached;
export function sheepParts() {
  if (cached) return cached;
  const parts = [];
  const add = (g, color, x, y, z, sx = 1, sy = 1, sz = 1) => {
    if (g.index) g = g.toNonIndexed();
    g.scale(sx, sy, sz); g.translate(x, y, z); g.computeVertexNormals();
    const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    parts.push(g);
  };
  const ico = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);
  add(ico(0.55), '#f3ecdd', 0, 0.82, 0, 1.25, 0.95, 0.95);
  add(ico(0.3, 0), '#faf5e8', -0.35, 1.08, 0.12); add(ico(0.28, 0), '#f7f0e2', 0.18, 1.14, -0.14); add(ico(0.24, 0), '#faf5e8', -0.6, 0.86, 0);
  add(ico(0.26), '#5a4a42', 0.75, 1.05, 0, 1.15, 1, 0.85);
  add(ico(0.17, 0), '#f3ecdd', 0.66, 1.29, 0);
  for (const s of [1, -1]) {
    add(ico(0.1, 0), '#4a3c36', 0.68, 1.15, s * 0.27, 0.6, 0.5, 1.3);
    add(new THREE.BoxGeometry(0.06, 0.06, 0.04), '#f7f2e6', 0.97, 1.11, s * 0.13);
    for (const x of [0.33, -0.35]) add(new THREE.CylinderGeometry(0.085, 0.07, 0.5, 6), '#463a34', x, 0.25, s * 0.27);
  }
  cached = mergeGeometries(parts);
  return cached;
}

export function makeSheep(lib, scene, ctx) {
  const r = rng(5), list = [];
  for (const [x, z, n] of [[-72, 128, 9], [-20, 141, 11], [12, 122, 10], [-108, 62, 8], [50, 133, 8], [-128, 116, 7], [-60, 152, 8], [-70, 58, 9]]) {
    let placed = 0, guard = 0;
    while (placed < n && guard++ < 200) {
      const px = x + r.range(-9, 9), pz = z + r.range(-7, 7);
      if (roadInfo(px, pz).d < 4.6 || !ctx.isClear(px, pz, 0.5)) continue;
      list.push({ hx: px, hz: pz, x: px, z: pz, vx: 0, vz: 0, yaw: r() * 6.3, phase: r() * 6.3, s: r.range(0.85, 1.08), panic: 0 });
      placed++;
    }
  }
  const mesh = new THREE.InstancedMesh(sheepParts(), lib.m.matte, list.length);
  mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  mesh.userData.moving = true;
  scene.add(mesh);
  const o = new THREE.Object3D();
  const flee = (s, fx, fz, reach, force) => {
    const dx = s.x - fx, dz = s.z - fz, d = Math.hypot(dx, dz) || 1;
    if (d < reach) { s.vx += (dx / d) * force * (1 - d / reach); s.vz += (dz / d) * force * (1 - d / reach); s.panic = 2.5; }
  };
  const body = { x: 0, z: 0, hw: 0.7, hd: 0.55, c: 1, s: 0 }, found = [];
  return {
    list,
    honk(x, z) { for (const s of list) flee(s, x, z, 26, 11); },
    update(t, dt, player, vehicles = []) {
      for (let i = 0; i < list.length; i++) {
        const s = list[i];
        if (dt > 0 && player) {
          flee(s, player.x, player.z, 7.5, 30 * dt);
          s.panic = Math.max(0, s.panic - dt);
          if (s.panic === 0) { s.vx += (s.hx - s.x) * 0.25 * dt; s.vz += (s.hz - s.z) * 0.25 * dt; }
          const k = Math.exp(-1.8 * dt); s.vx *= k; s.vz *= k;
          s.x = clamp(s.x + s.vx * dt, -196, 196); s.z = clamp(s.z + s.vz * dt, -196, 196);
        }
        if (dt > 0) {
          body.x = s.x; body.z = s.z; body.c = Math.cos(s.yaw); body.s = -Math.sin(s.yaw);
          ctx.solids.query(s.x, s.z, 1.5, found);
          for (const o of found.concat(vehicles)) {
            const m = pushOut(body, o);
            if (m) { body.x += m.x; body.z += m.z; s.vx += m.x * 2; s.vz += m.z * 2; s.panic = Math.max(s.panic, 1.5); }
          }
          s.x = body.x; s.z = body.z;
        }
        const speed = Math.hypot(s.vx, s.vz);
        if (speed > 0.6) s.yaw = Math.atan2(-s.vz, s.vx);
        const graze = Math.sin(t * 0.7 + s.phase);
        const hop = speed > 0.6 ? Math.abs(Math.sin(t * 13 + s.phase)) * 0.28 : Math.max(0, Math.sin(t * 2.1 + s.phase)) * 0.025;
        o.position.set(s.x, height(s.x, s.z) + hop, s.z);
        o.rotation.set(0, s.yaw + (speed > 0.6 ? 0 : Math.sin(t * 0.23 + s.phase) * 0.35), speed > 0.6 ? 0 : -Math.max(0, graze) * 0.09, 'YXZ');
        o.scale.setScalar(s.s); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
