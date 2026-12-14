// Pines, scrub, grass, flowers and layered rock, all instanced and chunked for culling.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { height, isScrub, roadInfo, railDist, carveAt, DISTRICTS, HALF } from './layout.js';
import { rng, clamp } from '../core/rng.js';

function paint(g, color, shadeLo = 0.7) {
  if (g.index) g = g.toNonIndexed();
  const p = g.attributes.position, c = new THREE.Color(color), a = new Float32Array(p.count * 3);
  g.computeBoundingBox();
  const { min, max } = g.boundingBox;
  for (let i = 0; i < p.count; i++) { const k = shadeLo + (1 - shadeLo) * ((p.getY(i) - min.y) / (max.y - min.y || 1)); a.set([c.r * k, c.g * k, c.b * k], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g;
}
const move = (g, x, y, z) => g.translate(x, y, z);

function pineGeo() {
  const parts = [paint(move(new THREE.CylinderGeometry(0.16, 0.24, 1.4, 6), 0, 0.7, 0), '#6b4a32')];
  [[1.75, 2.1, 1.9, 0], [1.4, 1.9, 2.95, 0.4], [1.02, 1.7, 3.95, 0.8], [0.62, 1.35, 4.85, 1.2]].forEach(([r, h, y, rot]) => {
    const g = new THREE.ConeGeometry(r, h, 9, 1); g.rotateY(rot); parts.push(paint(move(g, 0, y, 0), '#ffffff', 0.55));
  });
  return mergeGeometries(parts);
}
function roundTreeGeo() {
  const parts = [paint(move(new THREE.CylinderGeometry(0.17, 0.26, 2, 6), 0, 1, 0), '#7a5438')];
  for (const [x, y, z, r] of [[0, 3, 0, 1.45], [0.8, 2.5, 0.3, 0.9], [-0.7, 2.6, -0.4, 0.95], [0.1, 3.9, 0.1, 0.95]]) parts.push(paint(move(new THREE.IcosahedronGeometry(r, 1), x, y, z), '#ffffff', 0.62));
  return mergeGeometries(parts);
}
function bladeGeo(n, h, w, spread, seed) {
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
function flowerGeo() {
  const parts = [];
  for (const [x, z, h] of [[0, 0, 0.4], [0.25, 0.1, 0.3], [-0.18, 0.2, 0.34], [0.05, -0.22, 0.27]]) {
    parts.push(paint(move(new THREE.CylinderGeometry(0.015, 0.02, h, 3), x, h / 2, z), '#46702f'));
    parts.push(paint(move(new THREE.IcosahedronGeometry(0.09, 0), x, h, z), '#ffffff', 0.9));
  }
  return mergeGeometries(parts);
}
function joshuaGeo() {
  const parts = [];
  const limb = (x, y, z, len, rz, rx) => {
    const g = new THREE.CylinderGeometry(0.13, 0.19, len, 6); g.translate(0, len / 2, 0); g.rotateZ(rz); g.rotateX(rx); g.translate(x, y, z);
    parts.push(paint(g, '#8d6c48'));
    const tip = new THREE.Vector3(0, len, 0).applyAxisAngle(new THREE.Vector3(0, 0, 1), rz).applyAxisAngle(new THREE.Vector3(1, 0, 0), rx);
    for (let i = 0; i < 11; i++) {
      const spike = new THREE.ConeGeometry(0.11, 0.85, 4); spike.translate(0, 0.38, 0);
      spike.rotateZ(i ? 0.5 + (i % 3) * 0.45 : 0); spike.rotateY(i * 2.4);
      parts.push(paint(move(spike, x + tip.x, y + tip.y, z + tip.z), '#ffffff', 0.55));
    }
    return [x + tip.x, y + tip.y, z + tip.z];
  };
  limb(0, 0, 0, 1.7, 0.05, 0); limb(0, 1.2, 0, 1.2, 0.9, 0.2); limb(0, 1.4, 0, 1.0, -0.8, -0.35);
  return mergeGeometries(parts);
}

export function makeNature(lib, scene, B, ctx) {
  const r = rng(12);
  const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0, flatShading: true });
  const leafy = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0, side: THREE.DoubleSide });
  const bins = new Map();
  const put = (name, geo, mat, x, z, s, color, { cast = true, sy = 1, y } = {}) => {
    const key = `${name}|${Math.floor(x / 80)}|${Math.floor(z / 80)}`;
    let b = bins.get(key); if (!b) bins.set(key, b = { geo, mat, cast, name, items: [] });
    b.items.push([x, y ?? height(x, z), z, s, sy, r() * 6.3, color]);
  };
  const G = { pine: pineGeo(), round: roundTreeGeo(), grass: bladeGeo(7, 0.55, 0.07, 0.4, 1), wheat: bladeGeo(9, 0.9, 0.06, 0.45, 2), flower: flowerGeo(), josh: joshuaGeo(), rock: paint(new THREE.IcosahedronGeometry(1, 0), '#ffffff', 0.6), bush: paint(new THREE.IcosahedronGeometry(0.7, 1), '#ffffff', 0.55) };
  const built = (x, z) => DISTRICTS.some((d) => d.id !== 'lookout' && d.id !== 'square' && x > d.x0 - 2 && x < d.x1 + 2 && z > d.z0 - 2 && z < d.z1 + 2);
  const free = (x, z, road, rail, pad) => { if (carveAt(x, z) < -0.2 || built(x, z)) return false; const i = roadInfo(x, z); return (!i.path || i.d > i.path.width / 2 + road) && railDist(x, z) > rail && ctx.isClear(x, z, pad); };
  const pineCols = ['#2f6b45', '#3d7a46', '#27573f', '#4f8a44', '#386a3a'];
  const rand = () => r.range(-HALF + 3, HALF - 3);

  // forests gather at the rim and in soft clumps
  let n = 0, guard = 0;
  while (n < 3000 && guard++ < 90000) {
    const x = rand(), z = rand();
    const rim = Math.max(Math.abs(x), Math.abs(z)) > HALF - 40 ? 0.9 : 0;
    const clump = Math.sin(x * 0.055 + 2) * Math.sin(z * 0.061 - 1) + Math.sin((x - z) * 0.023);
    if (r() > rim + clamp(clump - 0.25, 0, 1) || isScrub(x, z) > 0.3 || !free(x, z, 3.6, 8, 2)) continue;
    const s = r.range(0.75, 1.45);
    put('pine', G.pine, solid, x, z, s, r.pick(pineCols), { sy: r.range(0.9, 1.2) });
    ctx.trunk(x, z, 0.75 * s, 6 * s);
    ctx.blob(x, z, 4.2 * s, 4.2 * s); n++;
  }
  // round trees dotted through town, golden ones near the meadow
  for (n = 0, guard = 0; n < 520 && guard < 20000; guard++) {
    const x = rand(), z = rand();
    if (isScrub(x, z) > 0.3 || !free(x, z, 3.4, 8, 1.4)) continue;
    const s = r.range(0.6, 1.05), c = z > 40 ? r.pick(['#c89a2e', '#d98a2b', '#8aa33c', '#b9a838']) : r.pick(['#5d9a45', '#7aa843', '#4a8550']);
    put('round', G.round, solid, x, z, s, c);
    ctx.trunk(x, z, 0.55 * s, 4.5 * s);
    ctx.blob(x, z, 3.6 * s, 3.6 * s); n++;
  }
  // hand-placed anchors for the inspection views
  for (const [x, z] of [[-133, 72], [-139, 86], [-134, 118], [-129, 133], [-96, 150], [-70, 70], [-58, 122], [-63, 137], [136, -128], [62, -128], [-113, -33], [-118, 26]]) { put('pine', G.pine, solid, x, z, 1.2, '#3d7a46'); ctx.blob(x, z, 5, 5); ctx.trunk(x, z, 0.9, 7); }

  for (n = 0, guard = 0; n < 26000 && guard < 110000; guard++) {
    const meadow = r() < 0.65;
    const x = meadow ? r.range(-190, 55) : rand(), z = meadow ? r.range(25, 195) : rand();
    const scrub = isScrub(x, z);
    if (scrub > 0.6 && r() < 0.9) continue;
    if (!free(x, z, 0.6, 5.5, 0)) continue;
    const patch = Math.sin(x * 0.09) * Math.sin(z * 0.11 + x * 0.03);
    const gold = patch > 0.25 && meadow;
    put(gold ? 'wheat' : 'grass', gold ? G.wheat : G.grass, leafy, x, z, r.range(0.7, 1.35), scrub > 0.5 ? '#b39a55' : gold ? r.pick(['#d9ab3f', '#c9972f']) : r.pick(['#8fae45', '#789a3c', '#a9b04a']), { cast: false });
    n++;
  }
  for (n = 0, guard = 0; n < 2000 && guard < 18000; guard++) {
    const cx = rand(), cz = rand();
    if (isScrub(cx, cz) > 0.4 || !free(cx, cz, 1.2, 6, 0.5)) continue;
    const c = r.pick(['#f4f1e4', '#f2c230', '#c77bc4', '#e8695c']);
    for (let k = 0; k < 5; k++) { put('flower', G.flower, solid, cx + r.range(-2, 2), cz + r.range(-2, 2), r.range(0.7, 1.1), c, { cast: false }); n++; }
  }
  for (n = 0, guard = 0; n < 1100 && guard < 20000; guard++) {
    const x = rand(), z = rand();
    if (!free(x, z, 1.6, 6.5, 0.8)) continue;
    const scrub = isScrub(x, z) > 0.5;
    const bs = r.range(0.5, 1.2);
    if (bs > 0.7) ctx.trunk(x, z, 0.55 * bs, height(x, z) + 1);
    put('bush', G.bush, solid, x, z, bs, scrub ? r.pick(['#9a9150', '#7f8a4c', '#b09a58']) : r.pick(['#4d8040', '#679441']), { sy: 0.7 }); n++;
  }
  // scrubland: joshua bushes, dry tufts and stacked sandstone
  for (n = 0, guard = 0; n < 120 && guard < 9000; guard++) {
    const x = r.range(55, 192), z = r.range(-20, 192);
    if (isScrub(x, z) < 0.5 || !free(x, z, 2.5, 8, 1)) continue;
    const s = r.range(0.7, 1.4);
    put('josh', G.josh, solid, x, z, s, r.pick(['#8c9a48', '#a59c4c', '#76883f']));
    ctx.blob(x, z, 3 * s, 3 * s); ctx.trunk(x, z, 0.4 * s, 3 * s); n++;
  }
  for (n = 0, guard = 0; n < 46 && guard < 4000; guard++) {
    const x = r.range(60, 190), z = r.range(12, 190);
    if (isScrub(x, z) < 0.6 || !free(x, z, 4, 11, 2)) continue;
    const base = r.range(1.2, 3.6), y0 = height(x, z);
    for (let k = 0, y = 0; k < 2 + (r() * 3 | 0); k++) {
      const s = base * (1 - k * 0.22), h = s * r.range(0.22, 0.34);
      put('rock', G.rock, solid, x + r.range(-0.4, 0.4), z + r.range(-0.4, 0.4), s, ['#b0714a', '#c98d5c', '#a35f3f', '#d8a876'][k % 4], { sy: h / s, y: y0 + y + h * 0.5 });
      y += h * 1.35;
    }
    ctx.trunk(x, z, base * 0.85, base * 1.2); ctx.blob(x, z, base * 3.2, base * 3.2); n++;
  }
  for (let i = 0; i < 1500; i++) {
    const x = rand(), z = rand();
    if (!free(x, z, 0.4, 5, 0)) continue;
    const scrub = isScrub(x, z) > 0.5;
    put('rock', G.rock, solid, x, z, r.range(0.12, scrub ? 0.55 : 0.3), scrub ? '#b98a62' : '#9a968a', { sy: 0.6, cast: false });
  }

  const o = new THREE.Object3D(), c = new THREE.Color();
  for (const { geo, mat, cast, name, items } of bins.values()) {
    const mesh = new THREE.InstancedMesh(geo, mat, items.length);
    mesh.name = name;
    mesh.userData.soft = name !== 'bush' && name !== 'rock'; // you can drive through grass and under branches; trunks have their own colliders
    items.forEach(([x, y, z, s, sy, ry, color], i) => {
      o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.set(s, s * sy, s); o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix); mesh.setColorAt(i, c.set(color).multiplyScalar(r.range(0.9, 1.1)));
    });
    mesh.castShadow = cast; mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    scene.add(mesh);
  }
}
