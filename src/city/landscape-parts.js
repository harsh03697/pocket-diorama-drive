// Instancing helpers shared by the landscape files.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from '../core/rng.js';

export function paint(g, color) {
  if (g.index) g = g.toNonIndexed();
  const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g;
}
export const merge = (parts) => mergeGeometries(parts);

// a tuft of thin triangular blades, darker at the foot
export function blades(n, h, w, spread, seed) {
  const r = rng(seed), pos = [], col = [], nor = [];
  for (let i = 0; i < n; i++) {
    const a = r() * 7, d = r() * spread, x = Math.cos(a) * d, z = Math.sin(a) * d, ry = r() * 7, lean = r.range(0.05, 0.3), hh = h * r.range(0.6, 1.1);
    const wx = Math.cos(ry) * w, wz = Math.sin(ry) * w;
    pos.push(x - wx, 0, z - wz, x + wx, 0, z + wz, x + Math.cos(a) * lean, hh, z + Math.sin(a) * lean);
    col.push(0.62, 0.62, 0.62, 0.62, 0.62, 0.62, 1.15, 1.15, 1.1);
    for (let k = 0; k < 3; k++) nor.push(0, 1, 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}

// collects placements of one shape and turns them into instanced meshes, chunked for culling
export function bag(geo, { flat = false, side = THREE.FrontSide } = {}) {
  if (!geo.attributes.color) geo = paint(geo, '#ffffff');
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.84, metalness: 0, flatShading: flat, side });
  const bins = new Map(), o = new THREE.Object3D(), c = new THREE.Color();
  return {
    add(x, y, z, s, ry, color, { sy = 1 } = {}) {
      const key = `${Math.floor(x / 110)}|${Math.floor(z / 110)}`;
      let list = bins.get(key); if (!list) bins.set(key, list = []);
      const [a, b, d] = Array.isArray(s) ? s : [s, s * sy, s];
      list.push([x, y, z, a, b, d, ry, color]);
    },
    build(scene, { cast = true, soft = false } = {}) {
      for (const list of bins.values()) {
        const mesh = new THREE.InstancedMesh(geo, mat, list.length);
        list.forEach(([x, y, z, a, b, d, ry, color], i) => {
          o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.set(a, b, d); o.updateMatrix();
          mesh.setMatrixAt(i, o.matrix); mesh.setColorAt(i, c.set(color));
        });
        mesh.userData.soft = soft;
        mesh.castShadow = cast; mesh.receiveShadow = true; mesh.computeBoundingSphere();
        scene.add(mesh);
      }
    },
  };
}
