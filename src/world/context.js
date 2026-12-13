// Things builders register while placing geometry: colliders, contact shadows, lamp pools.
import * as THREE from 'three/webgpu';
import { height } from './layout.js';
import { makeGrid } from './collision.js';

export function makeContext(lib) {
  const solids = makeGrid(), trees = [], lamps = [], blobs = [], pools = [], keep = [];
  const ctx = {
    lib, solids, trees, lamps,
    // trees and rocks are instanced, so they register themselves; everything else is read from its geometry
    trunk(x, z, r, top = 4) { solids.add({ x, z, r, top }); trees.push({ x, z, r }); },
    clear(x, z, r) { keep.push([x, z, r]); },
    isClear(x, z, pad = 0) { return keep.every(([a, b, r]) => Math.hypot(a - x, b - z) > r + pad); },
    blob(x, z, w, d, ry = 0, y) { blobs.push([x, z, w, d, ry, y]); },
    pool(x, z, r, y) { pools.push([x, z, r, y]); },
    lamp(x, y, z, color = '#ffb45a', power = 60) { lamps.push({ pos: new THREE.Vector3(x, y, z), color, power }); },
    finish(scene) {
      const plane = new THREE.PlaneGeometry(1, 1); plane.rotateX(-Math.PI / 2);
      const make = (list, mat, order) => {
        const mesh = new THREE.InstancedMesh(plane, mat, list.length);
        const o = new THREE.Object3D();
        list.forEach(([x, z, w, d, ry, y], i) => {
          o.position.set(x, y ?? height(x, z) + 0.2, z); o.rotation.set(0, ry, 0); o.scale.set(w, 1, d); o.updateMatrix();
          mesh.setMatrixAt(i, o.matrix);
        });
        mesh.renderOrder = order; mesh.frustumCulled = false; scene.add(mesh); return mesh;
      };
      const shadowMat = new THREE.MeshBasicMaterial({ color: '#1c1a22', map: lib.atlas.blob, transparent: true, opacity: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
      make(blobs, shadowMat, 1);
      const poolMat = new THREE.MeshBasicMaterial({ color: '#ff9c3f', map: lib.atlas.blob, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4 });
      const poolMesh = make(pools.map(([x, z, r, y]) => [x, z, r * 2, r * 2, 0, y ?? height(x, z) + 0.22]), poolMat, 2);
      return (night) => { poolMat.opacity = 0.34 * night; poolMesh.visible = night > 0.02; shadowMat.opacity = 0.45 - 0.15 * night; };
    },
  };
  return ctx;
}
