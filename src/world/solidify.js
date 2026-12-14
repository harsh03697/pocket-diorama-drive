// Safety net for collisions: anything visible at bumper height that no builder registered
// gets a collider here, so what you see is what you hit.
import * as THREE from 'three/webgpu';
import { HALF, carveAt, roadInfo, surface } from './layout.js';
import { pushOut } from './collision.js';

const CELL = 0.5, LO = 0.45, HI = 1.5, N = Math.ceil((HALF * 2) / CELL);

export function solidify(scene, solids) {
  scene.updateMatrixWorld(true);
  const cells = new Map(); // row*N+col -> top
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), m = new THREE.Matrix4();

  const mark = (x, y, z) => {
    if (Math.abs(x) > HALF - 4 || Math.abs(z) > HALF - 4) return;
    const k = Math.floor((z + HALF) / CELL) * N + Math.floor((x + HALF) / CELL);
    if (cells.has(k)) { if (y > cells.get(k)) cells.set(k, y); return; }
    const h = y - surface(x, z);
    if (h < LO || h > HI || carveAt(x, z) < -0.3) return;
    cells.set(k, y);
  };

  scene.traverse((o) => {
    const g = o.geometry;
    if (!o.isMesh || !g || o.material.transparent || o.material.isMeshBasicMaterial) return;
    for (let q = o; q; q = q.parent) if (q.userData.moving || q.userData.soft || !q.visible) return;
    if (!g.boundingBox) g.computeBoundingBox();
    const pos = g.attributes.position, idx = g.index, n = idx ? idx.count : pos.count;
    for (let i = 0; i < (o.isInstancedMesh ? o.count : 1); i++) {
      if (o.isInstancedMesh) { o.getMatrixAt(i, m); m.premultiply(o.matrixWorld); } else m.copy(o.matrixWorld);
      for (let k = 0; k < n; k += 3) {
        a.fromBufferAttribute(pos, idx ? idx.getX(k) : k).applyMatrix4(m);
        b.fromBufferAttribute(pos, idx ? idx.getX(k + 1) : k + 1).applyMatrix4(m);
        c.fromBufferAttribute(pos, idx ? idx.getX(k + 2) : k + 2).applyMatrix4(m);
        // quick reject: whole triangle far above or below the ground under it
        const gy = surface((a.x + b.x + c.x) / 3, (a.z + b.z + c.z) / 3);
        if (Math.min(a.y, b.y, c.y) > gy + HI + 1 || Math.max(a.y, b.y, c.y) < gy + LO - 1) continue;
        const long = Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a));
        const s = Math.min(Math.max(Math.ceil(long / 0.45), 1), 48);
        for (let u = 0; u <= s; u++) for (let v = 0; v <= s - u; v++) {
          const p = u / s, q = v / s, w = 1 - p - q;
          mark(a.x * w + b.x * p + c.x * q, a.y * w + b.y * p + c.y * q, a.z * w + b.z * p + c.z * q);
        }
      }
    }
  });

  // drop cells on the driving lanes or already covered, then merge runs along x into boxes
  const found = [], probe = { x: 0, z: 0, hw: CELL / 2, hd: CELL / 2, c: 1, s: 0 };
  const keep = [...cells.keys()].sort((u, v) => u - v).filter((k) => {
    probe.x = (k % N + 0.5) * CELL - HALF; probe.z = (Math.floor(k / N) + 0.5) * CELL - HALF;
    const i = roadInfo(probe.x, probe.z);
    if (i.path && i.d < i.path.width / 2 + 0.3) return false;
    return !solids.query(probe.x, probe.z, 1.5, found).some((o) => pushOut(probe, o));
  });
  let added = 0;
  for (let i = 0; i < keep.length;) {
    let j = i, top = cells.get(keep[i]);
    while (j + 1 < keep.length && keep[j + 1] === keep[j] + 1 && keep[j + 1] % N && j - i < 11) top = Math.max(top, cells.get(keep[++j]));
    const len = j - i + 1;
    solids.add({ x: (keep[i] % N + len / 2) * CELL - HALF, z: (Math.floor(keep[i] / N) + 0.5) * CELL - HALF, hw: (len * CELL) / 2, hd: CELL / 2, c: 1, s: 0, top });
    added++; i = j + 1;
  }
  return added;
}
