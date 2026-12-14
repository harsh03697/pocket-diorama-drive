// Collects beveled parts, bakes transforms + painted colour, merges by material.
import * as THREE from 'three/webgpu';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const cache = new Map();
const cached = (key, make) => { let g = cache.get(key); if (!g) { g = make(); if (g.index) g = g.toNonIndexed(); cache.set(key, g); } return g; };
const TILE = { brick: 2.2, siding: 1.6, corrug: 1.4, wood: 2.4, rooftile: 2.2, paving: 3.2, asphalt: 6, ground: 14 };
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();

export class Builder {
  constructor(lib, { cell = 90, ao = true, solid = null, ground = null } = {}) {
    this.lib = lib; this.cell = cell; this.ao = ao; this.solid = solid; this.ground = ground;
    this.buckets = new Map();
    this.stack = [new THREE.Matrix4()];
  }
  push(x = 0, y = 0, z = 0, ry = 0, s = 1) {
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, ry, 0)), _s.setScalar(s));
    this.stack.push(this.stack.at(-1).clone().multiply(_m));
    return this;
  }
  pop() { this.stack.pop(); return this; }
  world(x, y, z) { return new THREE.Vector3(x, y, z).applyMatrix4(this.stack.at(-1)); }

  geo(mat, color, base, o = {}) {
    const g = base.clone();
    const [x, y, z] = o.at || [0, 0, 0];
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), _s.fromArray(o.scale || [1, 1, 1]));
    g.applyMatrix4(_m.premultiply(this.stack.at(-1)));
    if (this.solid && o.solid !== false) this.footprint(base, _m);
    const pos = g.attributes.position, nor = g.attributes.normal, n = pos.count;
    const col = new Float32Array(n * 3);
    const floor = this.ground && n ? this.ground(pos.getX(0), pos.getZ(0)) : 0;
    _c.set(color);
    for (let i = 0; i < n; i++) {
      let k = 1;
      if (this.ao && o.ao !== false) { const t = Math.min(Math.max((pos.getY(i) - floor) / 2.4, 0), 1); k = 0.7 + 0.3 * t * (2 - t); }
      col[i * 3] = _c.r * k; col[i * 3 + 1] = _c.g * k; col[i * 3 + 2] = _c.b * k;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const uv = g.attributes.uv;
    const tile = TILE[mat];
    if (tile) { // box projection so brick courses stay level across parts
      for (let i = 0; i < n; i++) {
        const ax = Math.abs(nor.getX(i)), ay = Math.abs(nor.getY(i)), az = Math.abs(nor.getZ(i));
        const u = ay > ax && ay > az ? pos.getX(i) : ax > az ? pos.getZ(i) : pos.getX(i);
        const v = ay > ax && ay > az ? pos.getZ(i) : pos.getY(i);
        uv.setXY(i, u / tile, v / tile);
      }
    } else if (mat === 'sign' || mat === 'interior' || mat === 'neon') {
      const r = this.lib.atlas.rects[o.rect || 'blank'];
      const inset = o.rect ? 0 : 0.25;
      for (let i = 0; i < n; i++) {
        const u = o.rect ? uv.getX(i) : inset + uv.getX(i) * 0.5, v = o.rect ? uv.getY(i) : inset + uv.getY(i) * 0.5;
        uv.setXY(i, r[0] + u * r[2], r[1] + v * r[3]);
      }
    }
    g.computeBoundingBox();
    const bb = g.boundingBox;
    const key = this.cell ? `${mat}|${Math.floor((bb.min.x + bb.max.x) / 2 / this.cell)}|${Math.floor((bb.min.z + bb.max.z) / 2 / this.cell)}` : mat;
    let list = this.buckets.get(key); if (!list) this.buckets.set(key, list = []);
    list.push(g);
    return this;
  }
  // top-down outline of a part, kept only if it sits at bumper height
  footprint(base, m) {
    if (!base.boundingBox) base.computeBoundingBox();
    const { min, max } = base.boundingBox, e = m.elements;
    let ax = e[0], az = e[2];
    if (Math.hypot(ax, az) < 1e-4) { ax = e[8]; az = e[10]; }
    const len = Math.hypot(ax, az) || 1, c = ax / len, s = az / len;
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9, lo = 1e9, hi = -1e9;
    for (let i = 0; i < 8; i++) {
      _p.set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z).applyMatrix4(m);
      const u = _p.x * c + _p.z * s, v = -_p.x * s + _p.z * c;
      u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); lo = Math.min(lo, _p.y); hi = Math.max(hi, _p.y);
    }
    const u = (u0 + u1) / 2, v = (v0 + v1) / 2, x = u * c - v * s, z = u * s + v * c, gy = this.ground ? this.ground(x, z) : 0;
    if (hi - gy <= 0.42 || lo - gy >= 1.7) return;
    this.solid.add({ x, z, hw: Math.max((u1 - u0) / 2, 0.04), hd: Math.max((v1 - v0) / 2, 0.04), c, s, top: hi });
  }
  // chamfered box; r = bevel radius (0 for a plain box)
  box(mat, color, [w, h, d], at, o = {}) {
    // bevels below a few centimetres never show from the chase camera, so skip their triangles
    const thin = Math.min(w, h, d);
    const r = thin < 0.18 || o.r <= 0.03 ? 0 : o.r ?? Math.min(0.06, thin * 0.2);
    const base = r > 0.004
      ? cached(`rb${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, 1, r))
      : cached(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));
    return this.geo(mat, color, base, { ...o, at });
  }
  cyl(mat, color, rt, rb, h, at, o = {}) {
    const seg = o.seg || 10;
    return this.geo(mat, color, cached(`c${rt},${rb},${h},${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg)), { ...o, at });
  }
  cone(mat, color, r, h, at, o = {}) { return this.cyl(mat, color, 0.001, r, h, at, o); }
  ball(mat, color, r, at, o = {}) {
    const d = o.detail ?? 1;
    return this.geo(mat, color, cached(`i${r},${d}`, () => new THREE.IcosahedronGeometry(r, d)), { ...o, at });
  }
  quad(mat, color, w, h, at, o = {}) {
    return this.geo(mat, color, cached(`p${w},${h}`, () => new THREE.PlaneGeometry(w, h)), { ...o, at });
  }
  // flat decal lying on the ground
  flat(mat, color, w, d, at, o = {}) { return this.quad(mat, color, w, d, at, { ...o, rx: -Math.PI / 2 }); }
  // triangular prism (gable roofs): base w along x, height h, length d along z
  gable(mat, color, w, h, d, at, o = {}) {
    const base = cached(`g${w},${h},${d}`, () => {
      const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
      const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g;
    });
    return this.geo(mat, color, base, { ...o, at });
  }
  // side profile extruded across the vehicle width, with a small chamfer
  profile(mat, color, pts, width, at = [0, 0, 0], o = {}) {
    const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath();
    const b = o.bevel ?? 0.07;
    let g = new THREE.ExtrudeGeometry(s, { depth: width - b * 2, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1 });
    g.translate(0, 0, -width / 2 + b);
    if (g.index) g = g.toNonIndexed();
    return this.geo(mat, color, g, { ...o, at });
  }
  tube(mat, color, points, radius, o = {}) {
    let g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), o.segs || 12, radius, o.sides || 4, false).toNonIndexed();
    return this.geo(mat, color, g, o);
  }
  build(group = new THREE.Group()) {
    for (const [key, list] of this.buckets) {
      const mat = key.split('|')[0];
      const merged = mergeGeometries(list, false);
      list.forEach((g) => g.dispose());
      const mesh = new THREE.Mesh(merged, this.lib.m[mat]);
      mesh.name = mat;
      mesh.castShadow = !this.lib.noCast.has(mat);
      mesh.receiveShadow = true;
      group.add(mesh);
    }
    this.buckets.clear();
    return group;
  }
}
