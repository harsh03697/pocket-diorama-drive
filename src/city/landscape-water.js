// River, gorge stream and waterfall, plus everything that floats on or grows beside them.
import * as THREE from 'three/webgpu';
import { uniform, uv, sin, mix, smoothstep, vec3, float, abs, positionLocal, transformNormalToView } from 'three/tsl';
import { RIVER, GORGE, HALF, carveAt, roadInfo, railDist } from '../world/layout.js';
import { rng, smooth } from '../core/rng.js';
import { bag, blades, merge, paint } from './landscape-parts.js';

const STREAM = -8.7;
const lipZ = (x) => RIVER.z(x) - 14.6;
const streamX = (z) => GORGE.x(z) + 2.2 * Math.sin(z * 0.11);

// ribbon with uv.x = -1..1 across and uv.y = metres along
function ribbon(points, across = 10) {
  const pos = [], tex = [], idx = [];
  let along = 0;
  points.forEach(([ax, az, bx, bz, y], i) => {
    if (i) along += Math.hypot(ax - points[i - 1][0], az - points[i - 1][1]);
    for (let j = 0; j <= across; j++) {
      const k = j / across;
      pos.push(ax + (bx - ax) * k, y, az + (bz - az) * k); tex.push(k * 2 - 1, along);
      if (i && j < across) { const b = i * (across + 1) + j, a = b - across - 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setIndex(idx);
  return g;
}

function waterMaterial(time, night) {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.27, metalness: 0 });
  const p = positionLocal;
  const a = p.x.mul(0.55).add(p.z.mul(0.21)).sub(time.mul(1.5));
  const b = p.x.mul(0.23).sub(p.z.mul(0.71)).sub(time.mul(1.1));
  const c = p.x.mul(1.3).add(p.z.mul(1.1)).add(sin(p.z.mul(0.4)).mul(2)).sub(time.mul(2.2));
  const side = abs(uv().x);
  m.positionNode = p.add(vec3(0, sin(a).add(sin(b)).mul(0.035), 0));
  const dx = a.cos().mul(0.09).add(b.cos().mul(0.04)).add(c.cos().mul(0.07));
  const dz = a.cos().mul(0.035).sub(b.cos().mul(0.11)).add(c.cos().mul(0.06));
  m.normalNode = transformNormalToView(vec3(dx.negate(), 1, dz.negate()).normalize());
  let col = mix(vec3(0.006, 0.15, 0.25), vec3(0.045, 0.34, 0.32), smoothstep(float(0.35), float(0.95), side));
  // drifting streaks and glints
  col = col.add(vec3(0.055, 0.11, 0.12).mul(smoothstep(float(1.2), float(1.9), sin(a.mul(0.6).add(sin(b))).add(sin(c.mul(0.5))))));
  // two lapping bands of foam against the banks
  const lap = sin(uv().y.mul(0.9).add(time.mul(1.3))).mul(0.025).add(sin(uv().y.mul(0.31).sub(time)).mul(0.02));
  const foam = smoothstep(float(0.885), float(0.93), side.add(lap)).add(smoothstep(float(0.035), float(0.0), abs(side.add(lap.mul(1.8)).sub(0.83))).mul(0.45));
  m.colorNode = mix(col, vec3(0.62, 0.74, 0.72), foam.clamp(0, 1));
  m.emissiveNode = vec3(0.004, 0.012, 0.026).mul(night);
  return m;
}

export function buildWater({ scene, ctx }) {
  const time = uniform(0), dark = uniform(0), r = rng(31);
  const mat = waterMaterial(time, dark);
  const add = (g) => { const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.frustumCulled = false; m.userData.moving = true; scene.add(m); return m; };

  const river = [];
  for (let x = -HALF; x <= HALF; x += 2) {
    const c = RIVER.z(x), mouth = 1 - smooth(11, 15, Math.abs(x - GORGE.x(lipZ(x))));
    river.push([x, c + 15.7, x, c - (15.7 - mouth * 1.1), RIVER.water]); // south to north keeps the faces up
  }
  add(ribbon(river, 16));
  const stream = [];
  for (let z = -14; ; z += 2) {
    const last = z >= lipZ(streamX(z)), zz = last ? lipZ(streamX(z)) : z, x = streamX(zz), w = 2.6 + 0.6 * Math.sin(zz * 0.07) + (last ? 3 : 0) + smooth(150, 205, zz) * 2;
    stream.push([x - w, zz, x + w, zz, STREAM]);
    if (last) break;
  }
  add(ribbon(stream, 6));

  // the river spills over into the deeper gorge
  const fall = new THREE.MeshStandardNodeMaterial({ roughness: 0.4, side: THREE.DoubleSide });
  const u = uv(), streak = sin(u.x.mul(34).add(sin(u.x.mul(11)).mul(3))).mul(sin(u.y.mul(7).add(time.mul(7)).add(sin(u.x.mul(23)).mul(4))));
  fall.colorNode = mix(vec3(0.12, 0.36, 0.36), vec3(0.82, 0.9, 0.9), smoothstep(float(0.05), float(0.75), streak).add(smoothstep(float(0.22), float(0.0), u.y)).add(smoothstep(float(0.9), float(1.0), u.y)).clamp(0, 1));
  fall.emissiveNode = vec3(0.01, 0.022, 0.04).mul(dark);
  {
    const pos = [], tex = [], idx = [], mid = GORGE.x(lipZ(227)), N = 24;
    for (let i = 0; i <= N; i++) {
      const x = mid - 12.5 + (25 * i) / N, z = lipZ(x);
      for (let j = 0; j <= 4; j++) {
        const k = j / 4; // 0 at the foot
        pos.push(x, STREAM + (RIVER.water - STREAM) * k, z - 1.3 * (1 - k * k)); tex.push(i / N, k);
        if (i && j < 4) { const b = i * 5 + j, a = b - 5; idx.push(a, a + 1, b, a + 1, b + 1, b); }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2));
    g.setIndex(idx); g.computeVertexNormals();
    add(g).material = fall;
  }

  // churning foam at the foot of the fall
  const puffMat = new THREE.MeshStandardMaterial({ color: '#dcebe8', roughness: 0.8, flatShading: true });
  const puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), puffMat, 90);
  const seeds = Array.from({ length: 90 }, () => [r.range(-11, 11), r.range(-3.2, -0.8), r.range(0.18, 0.55), r.range(1.4, 3.2), r()]);
  puffs.frustumCulled = false; scene.add(puffs);

  // ---- banks: boulders, pebbles, reeds, lily pads --------------------------
  const rocks = bag(new THREE.IcosahedronGeometry(1, 0), { flat: true });
  const slab = new THREE.BoxGeometry(2, 2, 2, 2, 1, 3).toNonIndexed();
  {
    const p = slab.attributes.position, shift = (x, y, z, k) => { const h = Math.sin(x * 12.9 + y * 78.2 + z * 37.7 + k) * 43758.5; return (h - Math.floor(h) - 0.5) * 0.32; };
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x + shift(x, y, z, 1), y + shift(x, y, z, 2) * 0.6, z + shift(x, y, z, 3) * 0.7); }
    slab.computeVertexNormals();
  }
  const beds = bag(slab, { flat: true });
  const reeds = bag(merge([blades(9, 1.5, 0.055, 0.5, 6), ...[[0, 0], [0.22, 0.12], [-0.2, -0.1]].map(([x, z], i) => paint(new THREE.CylinderGeometry(0.055, 0.055, 0.32, 4, 1, true).translate(x, 1.35 + i * 0.12, z), '#8a5a35'))]), { side: THREE.DoubleSide });
  const pads = bag(new THREE.CylinderGeometry(1, 1, 0.04, 9, 1, false, 0.5, 5.6));
  const clear = (x, z) => { const i = roadInfo(x, z); return (!i.path || i.d > i.path.width / 2 + 2) && railDist(x, z) > 6; };
  for (let x = -HALF + 2; x < HALF - 2; x += 1.6) for (const side of [-1, 1]) {
    const px = x + r.range(-0.7, 0.7), d = r.range(13.8, 15.8), z = RIVER.z(px) + side * d;
    const open = !(side < 0 && Math.abs(px - GORGE.x(z)) < 14);
    // the quay side is a built-up embankment, so nothing grows out of it
    if (!open || !clear(px, z) || (side > 0 && px > -245 && px < 80)) continue;
    if (r() < 0.42) { const s = r() < 0.08 ? r.range(1.2, 2) : r.range(0.25, 0.85); rocks.add(px, carveAt(px, z) + s * 0.18, z, [s * r.range(0.9, 1.4), s * 0.7, s], r() * 6, r.pick(['#9a9488', '#7f7a70', '#aca390', '#8c8576'])); }
    // reeds stand in clumps with gaps between
    if (Math.sin(px * 0.13 + side) + Math.sin(px * 0.047) > 0.45) for (let k = 0; k < 2; k++) {
      const rx = px + r.range(-0.8, 0.8), rz = RIVER.z(rx) + side * r.range(13.6, 15.1);
      reeds.add(rx, Math.max(carveAt(rx, rz), RIVER.water - 0.5), rz, r.range(0.8, 1.3), r() * 6, r.pick(['#8ea24a', '#a9ab55', '#77923f']));
    }
  }
  for (const cx of [-205, -150, -96, 8, 52, 172, 252]) for (let k = 0; k < 9; k++) {
    const x = cx + r.range(-7, 7), z = RIVER.z(x) + (cx % 3 && (cx < -245 || cx > 80) ? 1 : -1) * r.range(10.5, 13);
    pads.add(x, RIVER.water + 0.07, z, r.range(0.35, 0.75), r() * 6, r.pick(['#4f8a3c', '#689a42', '#3f7a3a']), { sy: 1 / 0.55 });
    if (k % 4 === 0) rocks.add(x + 0.2, RIVER.water + 0.16, z, [0.16, 0.14, 0.16], 0, k ? '#f2d6e4' : '#f8f1d8');
  }
  // midstream rocks with foam collars
  for (let i = 0; i < 26; i++) {
    const x = r.range(-HALF + 10, HALF - 10), z = RIVER.z(x) + r.range(-7, 4);
    if (!clear(x, z) || Math.abs(x - GORGE.x(lipZ(x))) < 16) continue;
    const s = r.range(0.5, 1.3);
    rocks.add(x, RIVER.water + s * 0.1, z, [s * 1.3, s * 0.8, s], r() * 6, '#8a857a');
    pads.add(x, RIVER.water + 0.05, z, s * 1.75, r() * 6, '#cfe2dc', { sy: 0.6 / s });
  }
  // rocks along the lip and the foot of the fall
  for (let i = 0; i < 40; i++) {
    const top = i < 16, x = GORGE.x(lipZ(227)) + (top ? r.pick([-1, 1]) * r.range(4, 13) : r.range(-13, 13));
    const s = top ? r.range(0.5, 1.3) : r.range(0.5, 1.6), z = lipZ(x) - (top ? -0.3 : r.range(1.5, 5));
    if (!top && Math.abs(x - GORGE.x(z)) < 4) continue;
    rocks.add(x, top ? RIVER.water : STREAM, z, [s, s * 0.8, s], r() * 6, r.pick(['#8e5a45', '#a06a4c', '#7b5648']));
  }

  // ---- gorge: layered red walls, boulders and scree ------------------------
  // distance from the centre line at which the wall reaches a given depth
  const wallAt = (y) => { let lo = GORGE.half, hi = GORGE.half + GORGE.bank; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (GORGE.depth * (1 - smooth(GORGE.half, GORGE.half + GORGE.bank, m)) > -y) lo = m; else hi = m; } return lo; };
  const strata = ['#8d4532', '#a9563c', '#d39062', '#b4603e', '#c9774c', '#e0a975'];
  const layers = strata.map((_, k) => -8.4 + k * 1.5);
  const roadClear = (x, z, g = 2.2) => { const i = roadInfo(x, z); return !i.path || i.d > i.path.width / 2 + g; };
  for (const side of [-1, 1]) layers.forEach((y, k) => {
    const d = wallAt(y);
    for (let z = GORGE.z0 + 16 + (k % 2) * 1.2; z < lipZ(227) - 1; z += r.range(2.3, 3)) {
      const depth = -carveAt(GORGE.x(z), z);
      if (depth < -y + 0.6) continue;
      const x = GORGE.x(z) + side * (d + r.range(-0.4, 0.75) - (GORGE.depth - depth) * 0.3);
      if (!roadClear(x, z, 1.6)) continue;
      const dir = Math.atan(9 * 0.025 * Math.cos(z * 0.025));
      beds.add(x, carveAt(x, z) + r.range(-0.1, 0.15), z, [r.range(0.65, 1.15), r.range(0.55, 0.76), r.range(1.35, 1.9)], dir + r.range(-0.13, 0.13), strata[k]);
    }
  });
  for (let i = 0; i < 260; i++) {
    const z = r.range(-12, lipZ(227) - 4), side = r.pick([-1, 1]), x = GORGE.x(z) + side * r.range(3.5, 9.5);
    if (!roadClear(x, z, 0.5) || Math.abs(x - streamX(z)) < 3.4 || carveAt(x, z) > -4) continue;
    const s = r() < 0.12 ? r.range(1.2, 2.4) : r.range(0.2, 0.9);
    rocks.add(x, carveAt(x, z) + s * 0.25, z, [s * 1.2, s * 0.75, s], r() * 6, r.pick(['#a9563c', '#b96d47', '#c98d62', '#86503c']));
  }
  // boulders along the rim
  for (let i = 0; i < 90; i++) {
    const z = r.range(-20, lipZ(227) - 22), side = r.pick([-1, 1]), x = GORGE.x(z) + side * r.range(16, 20.5);
    if (!roadClear(x, z, 3) || carveAt(x, z) < -0.3) continue;
    const s = r.range(0.35, 1.25);
    rocks.add(x, s * 0.2, z, [s, s * 0.7, s * 1.1], r() * 6, r.pick(['#b0714a', '#c98d5c', '#a35f3f']));
    ctx.clear(x, z, s);
  }
  // reeds and tufts by the stream
  for (let i = 0; i < 150; i++) {
    const z = r.range(-6, lipZ(227) - 6), x = streamX(z) + r.pick([-1, 1]) * r.range(2.6, 4.6);
    if (!roadClear(x, z, 0.5) || carveAt(x, z) > -5) continue;
    reeds.add(x, carveAt(x, z), z, r.range(0.55, 0.95), r() * 6, r.pick(['#9aa14c', '#b9a552']));
  }
  rocks.build(scene, { cast: true }); beds.build(scene, { cast: true }); reeds.build(scene, { cast: false }); pads.build(scene, { cast: false });

  // ---- ducks and drifting logs ---------------------------------------------
  const duckGeo = merge([
    paint(new THREE.IcosahedronGeometry(0.42, 1).scale(1.35, 0.75, 0.9).translate(0, 0.16, 0), '#ffffff'),
    paint(new THREE.ConeGeometry(0.17, 0.4, 5).rotateZ(1.15).translate(-0.55, 0.34, 0), '#e8e0d0'),
    paint(new THREE.IcosahedronGeometry(0.21, 1).translate(0.45, 0.55, 0), '#3f7a52'),
    paint(new THREE.ConeGeometry(0.08, 0.24, 5).rotateZ(-Math.PI / 2).translate(0.72, 0.52, 0), '#f0a128'),
  ]);
  const ducks = new THREE.InstancedMesh(duckGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), 14);
  const flock = Array.from({ length: 14 }, (_, i) => ({ x: [-175, -70, 18, 205][i % 4] + r.range(-6, 6), off: r.range(-7, 7), phase: r() * 6.3, c: r.pick(['#f1ece0', '#a9825c', '#f1ece0', '#d9b98a']) }));
  flock.forEach((d, i) => ducks.setColorAt(i, new THREE.Color(d.c)));
  const logGeo = merge([paint(new THREE.CylinderGeometry(0.34, 0.38, 3.4, 8).rotateZ(Math.PI / 2), '#7a5438'), paint(new THREE.CylinderGeometry(0.26, 0.26, 3.45, 8).rotateZ(Math.PI / 2), '#c9a06a'), paint(new THREE.CylinderGeometry(0.1, 0.14, 0.8, 6).rotateX(0.6).translate(0.5, 0.3, 0.2), '#6b4a32')]);
  const logs = new THREE.InstancedMesh(logGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 }), 7);
  for (const m of [ducks, logs]) { m.castShadow = true; m.frustumCulled = false; scene.add(m); }

  const o = new THREE.Object3D();
  return (t, night) => {
    time.value = t; dark.value = night;
    seeds.forEach(([x, z, s, rate, ph], i) => {
      const k = (((t * rate * 0.4 + ph) % 1) + 1) % 1, mid = GORGE.x(lipZ(227));
      o.position.set(mid + x + Math.sin(ph * 40 + k * 3) * 0.4, STREAM + Math.sin(k * Math.PI) * s * 0.7, lipZ(mid + x) - 1.3 + z * k);
      o.rotation.set(0, ph * 6 + k, 0); const size = Math.max(0.02, s * Math.sin(k * Math.PI) * 1.15); o.scale.set(size, size * 0.6, size); o.updateMatrix(); puffs.setMatrixAt(i, o.matrix);
    });
    puffs.instanceMatrix.needsUpdate = true;
    // ducks paddle in small loops, logs drift the length of the river
    flock.forEach((d, i) => {
      const a = t * 0.22 + d.phase, x = d.x + Math.sin(a) * 5, z = RIVER.z(x) + d.off + Math.cos(a * 1.3) * 2.2;
      o.position.set(x, RIVER.water + 0.02 + Math.sin(t * 2.1 + d.phase) * 0.04, z);
      o.rotation.set(0, Math.atan2(2.86 * Math.sin(a * 1.3), 5 * Math.cos(a)), 0); o.scale.setScalar(1.15); o.updateMatrix(); ducks.setMatrixAt(i, o.matrix);
    });
    for (let i = 0; i < 7; i++) {
      const span = HALF * 2 - 20, x = ((((i * 91 + t * 1.6) % span) + span) % span) - span / 2;
      o.position.set(x, RIVER.water + 0.1 + Math.sin(t * 1.4 + i) * 0.05, RIVER.z(x) + ((i * 37) % 13) - 6);
      o.rotation.set(Math.sin(t * 0.6 + i) * 0.12, Math.sin(t * 0.13 + i * 2) * 0.7, 0); o.scale.setScalar(0.8 + (i % 3) * 0.15); o.updateMatrix(); logs.setMatrixAt(i, o.matrix);
    }
    ducks.instanceMatrix.needsUpdate = logs.instanceMatrix.needsUpdate = true;
  };
}
