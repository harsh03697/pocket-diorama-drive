// Parts shared by the two centre districts. Everything here is decoration: colliders are added
// once per building (see `solid`), so none of these register their own.
import * as THREE from 'three/webgpu';
import { COLS, ROWS } from './centre-textures.js';
import { fits } from './lots.js';

export const PI = Math.PI;
const planes = new Map();
function plane(w, h, u0, v0, du, dv) {
  const key = `${w.toFixed(3)},${h.toFixed(3)},${u0},${v0},${du},${dv}`;
  let g = planes.get(key);
  if (!g) {
    g = new THREE.PlaneGeometry(w, h).toNonIndexed();
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * du, v0 + uv.getY(i) * dv);
    planes.set(key, g);
  }
  return g;
}

export function makeKit(B, ctx, mats) {
  const box = (color, size, at, o = {}) => B.box(o.mat || 'matte', color, size, at, { r: 0, solid: false, ...o });
  const cyl = (color, rt, rb, h, at, o = {}) => B.cyl(o.mat || 'matte', color, rt, rb, h, at, { solid: false, ...o });
  const cone = (color, r, h, at, o = {}) => cyl(color, 0.02, r, h, at, o);
  const ball = (color, r, at, o = {}) => B.ball(o.mat || 'matte', color, r, at, { detail: 0, solid: false, ao: false, ...o });
  // facade sheet: `bays` x `floors` windows starting at sheet cell (su, sv)
  const facade = (style, tint, w, h, at, bays, floors, su = 0, sv = 0) => {
    const rows = style === 'shop' ? 1 : ROWS;
    B.geo('ct_' + style, tint, plane(w, h, su / COLS, sv / rows, bays / COLS, floors / rows), { at, ao: false, solid: false });
  };
  const sign = (rect, w, h, at, o = {}) => {
    const [u, v, du, dv] = mats.rects[rect];
    B.geo(o.mat || 'ct_sign', o.tint || '#ffffff', plane(w, h, u, v, du, dv), { ao: false, solid: false, ...o, at });
  };
  // run fn on one side of a w x d body: inside it local +z is outward and zf is the face
  const side = (i, w, d, fn) => { B.push(0, 0, 0, (i * PI) / 2); fn(i % 2 ? d : w, (i % 2 ? w : d) / 2, i); B.pop(); };
  // sloped striped awning with a hanging valance, projecting from a face at zf
  const awning = (x, y, zf, w, n, depth = 1.05) => {
    const slope = 0.42, len = depth / Math.cos(slope);
    sign('awn' + (n % 6), w, len, [x, y - Math.sin(slope) * len / 2, zf + depth / 2], { mat: 'ct_cloth', rx: -PI / 2 + slope });
    sign('awn' + (n % 6), w, 0.26, [x, y - Math.sin(slope) * len - 0.12, zf + depth], { mat: 'ct_cloth' });
  };
  // one collider per building; the follow camera reads `top` to stay above roofs
  const solid = (x, z, w, d, top, ry = 0) => {
    ctx.solids.add({ x, z, hw: w / 2, hd: d / 2, c: Math.cos(ry), s: -Math.sin(ry), top });
  };

  // ---- roof furniture, placed at roof height y ----
  const acBox = (x, y, z, ry = 0) => {
    box('#d5d7d3', [1.3, 0.75, 0.9], [x, y + 0.45, z], { ry });
    cyl('#454a50', 0.32, 0.32, 0.06, [x, y + 0.85, z], { seg: 8 });
    box('#6d7276', [1.4, 0.1, 1], [x, y + 0.05, z], { ry });
  };
  const tank = (x, y, z, s = 1) => {
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box('#4d4a47', [0.14, 1.5 * s, 0.14], [x + a * 0.75 * s, y + 0.75 * s, z + b * 0.75 * s]);
    cyl('#a9744a', 1.15 * s, 1.15 * s, 1.8 * s, [x, y + 2.4 * s, z], { seg: 12, mat: 'wood' });
    for (const k of [1.8, 2.45, 3.1]) cyl('#4a4440', 1.18 * s, 1.18 * s, 0.09, [x, y + k * s, z], { seg: 12 });
    cone('#5d6a72', 1.3 * s, 0.85 * s, [x, y + 3.72 * s, z], { seg: 12 });
  };
  const antenna = (x, y, z, h = 4) => {
    cyl('#8b9298', 0.05, 0.08, h, [x, y + h / 2, z], { seg: 5 });
    for (let k = 0; k < 3; k++) box('#8b9298', [0.9 - k * 0.2, 0.05, 0.05], [x, y + h - 0.2 - k * 0.45, z]);
    box('#ff5a3c', [0.16, 0.16, 0.16], [x, y + h + 0.08, z], { mat: 'tail' });
  };
  const bulkhead = (x, y, z, color = '#b9b0a2') => {
    box(color, [2.2, 2.2, 2.4], [x, y + 1.1, z]);
    box('#6d6762', [2.45, 0.16, 2.65], [x, y + 2.25, z]);
    box('#5a4436', [0.8, 1.5, 0.08], [x, y + 0.75, z + 1.22]);
  };
  const billboard = (x, y, z, ry, n, w = 7) => {
    const h = w * 0.44;
    B.push(x, y, z, ry);
    for (const k of [-0.36, 0.36]) { box('#4a4f55', [0.16, 1.3, 0.16], [k * w, 0.65, -0.12]); box('#4a4f55', [0.12, 0.12, 1.3], [k * w, 0.2, -0.65]); }
    box('#39414a', [w + 0.25, h + 0.25, 0.16], [0, 1.2 + h / 2, -0.05]);
    sign('bill' + (n % 8), w, h, [0, 1.2 + h / 2, 0.05]);
    for (const k of [-0.3, 0, 0.3]) { box('#4a4f55', [0.07, 0.07, 0.5], [k * w, 1.3 + h, 0.25]); box('#fff1cf', [0.3, 0.1, 0.18], [k * w, 1.28 + h, 0.52], { mat: 'bulb' }); }
    B.pop();
  };
  const planter = (x, y, z, s = 1) => {
    box('#a9603f', [1.1 * s, 0.45, 0.5 * s], [x, y + 0.22, z]);
    for (const k of [-0.32, 0, 0.32]) ball(k ? '#4f7d43' : '#6f9c4c', 0.3 * s, [x + k * s, y + 0.62, z]);
  };

  // paving that follows curved roads: big tiles, refined where they would touch one
  const pave = (x0, z0, x1, z1, colors, y = 0.06) => {
    let n = 0;
    const tile = (x, z, s) => {
      const w = Math.min(s, x1 - x), d = Math.min(s, z1 - z);
      if (w <= 0.05 || d <= 0.05) return;
      if (fits(ctx, x + w / 2, z + d / 2, w, d, 0, { roadGap: 0.45, railGap: 3, taken: false })) {
        B.flat('paving', colors[(Math.floor(x / 8) * 3 + Math.floor(z / 8) * 5 + 4096) % colors.length], w, d, [x + w / 2, y + (n++ % 3) * 1e-4, z + d / 2], { ao: false, solid: false });
      } else if (s > 1.1) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) tile(x + (a * s) / 2, z + (b * s) / 2, s / 2);
    };
    for (let x = x0; x < x1; x += 8) for (let z = z0; z < z1; z += 8) tile(x, z, 8);
  };

  return { B, ctx, box, cyl, cone, ball, facade, sign, side, awning, solid, acBox, tank, antenna, bulkhead, billboard, planter, pave };
}
