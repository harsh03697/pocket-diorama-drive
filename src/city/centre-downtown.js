// Central Ward: twelve blocks between the dt-* streets. Frontages stay 4-7 floors so the follow
// camera can see down the streets; the 9-11 floor shafts sit back on podiums or lots.
// Keep collider tops under 34 m: the follow camera can rise to about 38 m and no higher.
import * as THREE from 'three/webgpu';
import { PI } from './centre-parts.js';
import { fits, reserve } from './lots.js';
import { bench, streetLamp } from '../props/kit.js';
import { parkVehicle } from '../vehicles/models.js';
import { rng } from '../core/rng.js';

const G = 3.8, F = 2.85; // shop floor and upper floor heights
const BAY = 2.9;
// round corner turret: a drum wrapped in six bays and three floors of the apartment facade
const drum = new THREE.CylinderGeometry(1.74, 1.74, 3 * F, 18, 1, true).toNonIndexed();
for (let i = 0, uv = drum.attributes.uv; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.75, uv.getY(i) * 0.375);

// block edges are 8 m from the street centre lines, leaving the pavements to street furniture
const COL = { w: [-255, -234], a: [-218, -188], b: [-172, -142], c: [-126, -100] };
const ROW = { n: [-267, -242], m: [-226, -194], s: [-178, -143] };

const BRICK = ['#c8684a', '#b0503f', '#d08a5a', '#9c5a4c', '#c9a07a'];
const FLATS = ['#f1d6b8', '#cfe2d8', '#e8c2b4', '#d9d2ea', '#f0e2a8', '#c4d8e8'];
const DECO = ['#f0e0bd', '#e2c6a4', '#cfd8cf', '#e9d2c0'];
const GLASS = ['#ffffff', '#c4ece4', '#ffe2bc', '#cdd8ff'];
const TRIM = ['#efe7d6', '#e2d6c0', '#d8cbb4'];

export function buildDowntown(K) {
  const { B, ctx, box, cyl, cone, ball, facade, sign, side, awning, solid } = K;
  const r = rng(2024);
  let shopNo = 0, billNo = 0;

  K.pave(-268, -276, -97, -138, ['#c3bdae', '#bab4a6', '#c9c1af']);

  // ground floor with shop windows, signs and awnings on the street sides
  function groundFloor(w, d, streets, trim) {
    for (let i = 0; i < 4; i++) side(i, w, d, (fw, zf) => {
      const front = streets.includes(i);
      const bays = Math.max(1, Math.round(fw / 3.2));
      facade('shop', front ? '#ffffff' : '#cfc6b8', fw, G - 0.55, [0, (G - 0.55) / 2, zf], bays, 1, (r() * 8) | 0);
      box(trim, [fw + 0.3, 0.55, 0.3], [0, G - 0.28, zf]);
      if (!front) return;
      const n = Math.max(1, Math.floor(fw / 5.4)), seg = fw / n;
      const cloth = (r() * 6) | 0;
      for (let k = 0; k < n; k++) {
        const x = -fw / 2 + seg * (k + 0.5);
        sign('shop' + (shopNo++ % 16), Math.min(seg - 1, 3.4), 0.52, [x, G - 0.28, zf + 0.17]);
        if (r() < 0.75) awning(x, G - 0.62, zf, seg - 0.6, cloth + (r() < 0.3 ? k : 0));
        box(trim, [0.24, G - 0.55, 0.22], [-fw / 2 + seg * k + 0.06, (G - 0.55) / 2, zf + 0.06]);
      }
    });
  }
  // upper floors wrapped in one facade style
  function shaft(style, tint, w, d, y0, floors, { ledge = 0, trim = '#efe7d6', fins = false } = {}) {
    const h = floors * F, su = (r() * 8) | 0, sv = (r() * 8) | 0;
    for (let i = 0; i < 4; i++) side(i, w, d, (fw, zf) => {
      const bays = Math.max(2, Math.round(fw / BAY));
      facade(style, tint, fw, h, [0, y0 + h / 2, zf], bays, floors, (su + i * 3) % 8, sv);
      if (ledge) for (let k = ledge; k < floors; k += ledge) box(trim, [fw + 0.24, 0.2, 0.26], [0, y0 + k * F, zf]);
      if (fins) for (let k = 0; k <= bays; k += 2) box(trim, [0.24, h + 0.3, 0.3], [-fw / 2 + (fw / bays) * k, y0 + h / 2 + 0.15, zf]);
    });
    // corner piers hide the facade seams
    for (const a of [-1, 1]) for (const b of [-1, 1]) box(trim, [0.36, h, 0.36], [a * (w / 2 - 0.05), y0 + h / 2, b * (d / 2 - 0.05)]);
    return y0 + h;
  }
  // flat roof with cornice, parapet and gravel
  function roof(w, d, y, trim, floor = '#8f877c') {
    box(trim, [w + 0.7, 0.3, d + 0.7], [0, y + 0.05, 0]);
    box(floor, [w - 0.3, 0.1, d - 0.3], [0, y + 0.25, 0]);
    for (const s of [-1, 1]) {
      box(trim, [w + 0.3, 0.6, 0.28], [0, y + 0.5, s * (d / 2)]);
      box(trim, [0.28, 0.6, d - 0.2], [s * (w / 2), y + 0.5, 0]);
    }
    return y + 0.3;
  }
  function roofClutter(w, d, y, kind) {
    const qx = w / 2 - 1.8, qz = d / 2 - 1.8;
    if (kind === 'tank') { K.tank(-qx + 0.2, y, -qz + 0.2, 0.95); K.bulkhead(qx - 0.1, y, -qz + 0.2); K.acBox(qx - 0.5, y, qz - 0.6); K.acBox(qx - 2.2, y, qz - 0.6); }
    else if (kind === 'plant') {
      for (let i = 0; i < 3; i++) K.acBox(-qx + i * 1.7, y, -qz, 0);
      K.bulkhead(qx - 0.2, y, qz - 0.4);
      cyl('#c9cdd0', 0.75, 0.75, 1.3, [qx - 0.4, y + 0.65, -qz + 0.4], { seg: 10 });
      K.antenna(-qx, y, qz, r.range(3, 5));
    } else if (kind === 'garden') {
      box('#c9a878', [w - 2.4, 0.08, d - 2.4], [0, y + 0.02, 0], { mat: 'wood' });
      for (let i = 0; i < 4; i++) K.planter(-qx + (i * 2 * qx) / 3, y, -qz, 1.1);
      cyl('#8a5c38', 0.06, 0.06, 2.3, [0, y + 1.15, 0.5], { seg: 6 });
      cone(r.pick(['#d9584a', '#e8b23f', '#3f8f9c']), 1.5, 0.6, [0, y + 2.45, 0.5], { seg: 8 });
      cyl('#efe7d6', 0.75, 0.75, 0.08, [0, y + 0.85, 0.5], { seg: 12 });
      K.bulkhead(qx - 0.2, y, qz - 0.4);
    } else { // solar
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
        box('#33506e', [1.8, 0.09, 1.25], [-qx + 0.6 + i * 2.1, y + 0.55, -qz + 0.5 + j * 1.9], { rx: 0.35 });
        box('#6d7276', [0.1, 0.45, 0.8], [-qx + 0.6 + i * 2.1, y + 0.22, -qz + 0.5 + j * 1.9]);
      }
      K.bulkhead(qx - 0.2, y, qz - 0.4); K.antenna(-qx, y, qz, 3);
    }
  }
  const clutter = () => r.pick(['tank', 'plant', 'garden', 'solar', 'tank']);

  function fireEscape(w, d, i, floors) {
    side(i, w, d, (fw, zf) => {
      for (let k = 0; k < floors; k++) {
        const y = G + k * F + 0.45;
        box('#3d4248', [2.6, 0.08, 0.85], [fw * 0.22, y, zf + 0.45]);
        box('#3d4248', [2.6, 0.06, 0.06], [fw * 0.22, y + 0.9, zf + 0.86]);
        for (const x of [-1.27, -0.43, 0.43, 1.27]) box('#3d4248', [0.05, 0.9, 0.05], [fw * 0.22 + x, y + 0.45, zf + 0.86]);
        if (k < floors - 1) box('#3d4248', [0.6, 0.06, 3.5], [fw * 0.22, y + F / 2, zf + 0.5], { ry: PI / 2, rz: 0, rx: (k % 2 ? 1 : -1) * 0.95 });
      }
    });
  }
  function balconies(w, d, i, floors, color) {
    side(i, w, d, (fw, zf) => {
      const bays = Math.max(2, Math.round(fw / BAY)), bw = fw / bays;
      for (let k = 1; k < floors; k++) for (let b = k % 2; b < bays; b += 2) {
        const x = -fw / 2 + bw * (b + 0.5), y = G + k * F + 0.25;
        box('#d8d2c4', [bw * 0.86, 0.14, 0.75], [x, y, zf + 0.36]);
        box(color, [bw * 0.86, 0.5, 0.07], [x, y + 0.55, zf + 0.7]);
        if (r() < 0.45) ball(r.pick(['#4f7d43', '#6f9c4c']), 0.28, [x + r.range(-0.6, 0.6), y + 0.35, zf + 0.4]);
      }
    });
  }

  const at = (x, z, fn) => { B.push(x, 0, z); fn(); B.pop(); };
  const lot = (x, z, w, d, top) => { solid(x, z, w, d, top); ctx.blob(x, z, w * 1.35, d * 1.35); ctx.clear(x, z, Math.min(w, d) * 0.55); };
  const glowFront = (x, z, w, d, streets) => {
    for (const s of streets) ctx.pool(x + [0, 1, 0, -1][s] * (w / 2 + 1.2), z + [1, 0, -1, 0][s] * (d / 2 + 1.2), 3.4);
  };

  const TYPES = {
    walkup(x, z, w, d, streets, floors) {
      const tint = r.pick(BRICK), trim = r.pick(TRIM);
      let y;
      at(x, z, () => {
        groundFloor(w, d, streets, trim);
        y = shaft('brick', tint, w, d, G, floors - 1, { trim });
        const ry = roof(w, d, y, trim);
        for (let i = 0; i < 4; i++) side(i, w, d, (fw, zf) => { for (let k = 0; k < fw - 0.4; k += 1.1) box(trim, [0.3, 0.32, 0.3], [-fw / 2 + 0.6 + k, y - 0.25, zf + 0.12]); });
        fireEscape(w, d, streets[r() < 0.5 ? 0 : streets.length - 1], floors - 1);
        roofClutter(w, d, ry, clutter());
      });
      lot(x, z, w, d, y); glowFront(x, z, w, d, streets);
    },
    flats(x, z, w, d, streets, floors) {
      const tint = r.pick(FLATS), trim = '#f5efe2';
      let y;
      at(x, z, () => {
        groundFloor(w, d, streets, trim);
        y = shaft('flats', tint, w, d, G, floors - 1, { trim, ledge: 3 });
        const ry = roof(w, d, y, trim);
        balconies(w, d, streets[0], floors - 1, r.pick(['#c96a54', '#5f8f86', '#f5efe2', '#4a6a8f']));
        roofClutter(w, d, ry, r.pick(['garden', 'tank', 'solar']));
      });
      lot(x, z, w, d, y); glowFront(x, z, w, d, streets);
    },
    corner(x, z, w, d, streets) {
      const tint = r.pick(['#f2c9a0', '#bfe0d0', '#f1b8a8', '#f4e3a4']), trim = '#fbf5e6';
      let y;
      at(x, z, () => {
        groundFloor(w, d, streets, trim);
        y = shaft('flats', tint, w, d, G, 3, { trim, ledge: 1 });
        const ry = roof(w, d, y, trim);
        // corner turret with a little cap, and a billboard facing the junction
        const sx = streets.includes(1) ? 1 : -1, sz = streets.includes(0) ? 1 : -1;
        cyl(trim, 1.7, 1.7, 3 * F + 1.4, [sx * (w / 2 - 0.6), G + (3 * F + 1.4) / 2, sz * (d / 2 - 0.6)], { seg: 14 });
        B.geo('ct_flats', trim, drum, { at: [sx * (w / 2 - 0.6), G + (3 * F) / 2, sz * (d / 2 - 0.6)], ao: false, solid: false });
        cone(r.pick(['#a8453a', '#3f7f7a', '#2f5187']), 2.05, 2.3, [sx * (w / 2 - 0.6), y + 2.55, sz * (d / 2 - 0.6)], { seg: 14 });
        ball('#e0b85a', 0.22, [sx * (w / 2 - 0.6), y + 3.85, sz * (d / 2 - 0.6)]);
        K.billboard(-sx * 0.8, ry, sz * (d / 2 - 1.6), sz > 0 ? 0 : PI, billNo++, Math.min(7, w - 5));
        K.acBox(-sx * (w / 2 - 1.8), ry, -sz * (d / 2 - 1.8));
        K.bulkhead(sx * (w / 2 - 2), ry, -sz * (d / 2 - 2));
      });
      lot(x, z, w, d, y + 2); glowFront(x, z, w, d, streets);
      // the turret cap stands above the roof, so give the camera its height too
      solid(x + (streets.includes(1) ? 1 : -1) * (w / 2 - 0.6), z + (streets.includes(0) ? 1 : -1) * (d / 2 - 0.6), 4, 4, y + 4);
    },
    // art deco: two setbacks up to a stepped crown and spire
    deco(x, z, w, d, streets, floors) {
      const tint = r.pick(DECO), trim = '#f3ead2';
      let y, top;
      at(x, z, () => {
        groundFloor(w, d, streets, '#4f6a66');
        const f1 = Math.min(4, floors - 4), f2 = Math.ceil((floors - 1 - f1) * 0.6), f3 = floors - 1 - f1 - f2;
        y = shaft('deco', tint, w, d, G, f1, { trim, fins: true });
        roof(w, d, y, trim);
        for (const a of [-1, 1]) for (const b of [-1, 1]) K.planter(a * (w / 2 - 1), y + 0.3, b * (d / 2 - 0.8), 0.9);
        const w2 = w - 5, d2 = d - 5;
        y = shaft('deco', tint, w2, d2, y + 0.3, f2, { trim, fins: true });
        roof(w2, d2, y, trim);
        const w3 = w2 - 2.6, d3 = d2 - 2.6;
        y = shaft('deco', tint, w3, d3, y + 0.3, f3, { trim, fins: true });
        roof(w3, d3, y, trim);
        box(trim, [w3 * 0.66, 1.2, d3 * 0.66], [0, y + 0.9, 0]);
        box('#d9b25a', [w3 * 0.4, 1.1, d3 * 0.4], [0, y + 2, 0]);
        cone('#5f8f86', w3 * 0.24, 1.8, [0, y + 3.4, 0], { seg: 8 });
        K.antenna(0, y + 4, 0, 3);
        top = y;
      });
      lot(x, z, w, d, G + 4 * F); solid(x, z, w - 5, d - 5, top + 0.5);
      glowFront(x, z, w, d, streets);
    },
    // glass office shaft standing back from a two-storey podium
    tower(x, z, w, d, streets, floors, shafts = 1) {
      const trim = r.pick(['#dfe3e4', '#cfd6da', '#e8e2d4']);
      let py, tops = [];
      at(x, z, () => {
        groundFloor(w, d, streets, trim);
        py = shaft('flats', '#e8e4da', w, d, G, 1, { trim });
        const ry = roof(w, d, py, trim, '#a89c8a');
        const along = w >= d, len = along ? w : d;
        for (let s = 0; s < shafts; s++) {
          const o = shafts > 1 ? (s - 0.5) * (len / 2) : 0;
          const sw = Math.max(7.5, (along ? w / shafts : w) - 8), sd = Math.max(7.5, (along ? d : d / shafts) - 8), fl = floors - 2 - s * 2;
          B.push(along ? o : 0, 0, along ? 0 : o);
          const tint = r.pick(GLASS);
          let y = shaft('glass', tint, sw, sd, ry, fl, { trim, fins: r() < 0.5, ledge: r() < 0.5 ? 4 : 0 });
          roof(sw, sd, y, trim);
          box(trim, [sw * 0.7, 1.6, sd * 0.7], [0, y + 1.1, 0]);
          box('#8ab4c8', [sw * 0.72, 0.5, sd * 0.72], [0, y + 1.2, 0]);
          K.acBox(-sw * 0.15, y + 1.9, 0); K.antenna(sw * 0.22, y + 1.9, 0, r.range(3, 5.5));
          B.pop();
          tops.push([x + (along ? o : 0), z + (along ? 0 : o), sw, sd, y + 0.5]);
        }
        // podium terrace
        for (let i = 0; i < 4; i++) side(i, w, d, (fw, zf) => { for (let k = -fw / 2 + 1.2; k < fw / 2 - 0.8; k += 3.6) K.planter(k, ry, zf - 0.75, 0.9); });
      });
      lot(x, z, w, d, py + 1);
      for (const t of tops) solid(...t);
      glowFront(x, z, w, d, streets);
    },
  };

  // Split a block into nx x nz lots; each lot knows which of its sides meet a street.
  function block(cx, rz, nx, nz, plan, gap = 1.4) {
    const [x0, x1] = COL[cx], [z0, z1] = ROW[rz];
    const w = (x1 - x0 - gap * (nx - 1)) / nx, d = (z1 - z0 - gap * (nz - 1)) / nz;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const [type, floors, extra] = plan[j * nx + i];
      let x = x0 + i * (w + gap) + w / 2, z = z0 + j * (d + gap) + d / 2, lw = w, ld = d;
      // the ring road bends through the north-west corner, so trim lots until they clear it
      for (let k = 0; k < 14 && !fits(ctx, x, z, lw, ld, 0, { roadGap: 3, taken: false }); k++) { lw -= 0.8; ld -= 0.8; x += 0.4; z += 0.4; }
      if (lw < 7 || ld < 7 || !fits(ctx, x, z, lw, ld, 0, { roadGap: 3, taken: false })) continue;
      const streets = [];
      if (j === nz - 1) streets.push(0);
      if (i === nx - 1) streets.push(1);
      if (j === 0) streets.push(2);
      if (i === 0) streets.push(3);
      if (type === 'parking') parking(x, z, lw, ld);
      else TYPES[type](x, z, lw, ld, streets, floors, extra);
    }
  }

  function parking(x, z, w, d) {
    reserve(ctx, x, z, w, d);
    box('#6a6a6e', [w, 0.04, d], [x, 0.09, z]);
    for (let i = -w / 2 + 0.6; i < w / 2; i += 3) box('#eee9da', [0.14, 0.02, 5.4], [x + i, 0.12, z - d / 2 + 3.2]);
    parkVehicle(B, ctx, 'taxi', x - w / 2 + 2.1, z - d / 2 + 3.4, PI / 2);
    parkVehicle(B, ctx, 'pickup', x - w / 2 + 8.1, z - d / 2 + 3.3, -PI / 2);
    parkVehicle(B, ctx, 'camper', x + 1, z + d / 2 - 2.6, 0);
    B.push(x + w / 2 - 0.8, 0, z + d / 2 - 0.8);
    cyl('#8b9298', 0.08, 0.08, 2.6, [0, 1.3, 0], { seg: 6 });
    sign('parking', 1.1, 1.1, [0, 3.1, 0.06]); box('#2b62a8', [1.15, 1.15, 0.1], [0, 3.1, 0]);
    B.pop();
    for (let i = -w / 2 + 1; i < w / 2 - 2; i += 2.6) K.planter(x + i, 0.1, z - d / 2 + 0.3, 0.8);
  }

  // ---- plaza with clock tower and fountain ----
  function plaza() {
    const [x0, x1] = COL.b, [z0, z1] = ROW.m, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    reserve(ctx, cx, cz, x1 - x0, z1 - z0);
    // ringed stone paving
    for (let i = -7; i < 7; i++) for (let j = -8; j < 8; j++) {
      const x = i * 2.1 + 1.05, z = j * 2 + 1, ring = Math.hypot(x, z - 5);
      B.flat('paving', ring > 5 && ring < 7.4 ? '#b9785c' : (i + j) & 1 ? '#d9cfba' : '#c9bea8', 2.1, 2, [cx + x, 0.1, cz + z], { ao: false, solid: false });
    }
    // fountain (south half)
    const fz = cz + 5;
    B.cyl('matte', '#d8d0c0', 4.1, 4.3, 0.75, [cx, 0.45, fz], { seg: 24 });
    cyl('#6fb4c8', 3.65, 3.65, 0.06, [cx, 0.85, fz], { seg: 24, ao: false });
    cyl('#d8d0c0', 0.55, 0.75, 1.7, [cx, 1.6, fz], { seg: 12 });
    cyl('#e6dece', 1.6, 0.8, 0.4, [cx, 2.55, fz], { seg: 18 });
    cyl('#6fb4c8', 1.4, 1.4, 0.06, [cx, 2.77, fz], { seg: 18, ao: false });
    cyl('#d8d0c0', 0.25, 0.35, 1.1, [cx, 3.3, fz], { seg: 10 });
    cyl('#e6dece', 0.75, 0.35, 0.25, [cx, 3.9, fz], { seg: 14 });
    ball('#d8f0f6', 0.34, [cx, 4.35, fz], { detail: 1 });
    for (let k = 0; k < 10; k++) {
      const a = (k * PI) / 5;
      for (let s = 1; s < 5; s++) { const t = s / 5; ball('#d8f0f6', 0.1, [cx + Math.cos(a) * t * 2.9, 2.8 + Math.sin(t * PI) * 1.1 - t * 1.8, fz + Math.sin(a) * t * 2.9]); }
    }
    ctx.blob(cx, fz, 11, 11); ctx.pool(cx, fz, 7); ctx.lamp(cx, 4.6, fz, '#bfe4ff', 40);
    // clock tower (north half)
    const tz = cz - 8, stone = '#d9a878', pale = '#f1e6cc';
    B.push(cx, 0, tz);
    box(pale, [6.4, 1, 6.4], [0, 0.5, 0]);
    box(stone, [5, 15, 5], [0, 8.4, 0], { mat: 'brick' });
    for (const a of [-1, 1]) for (const b of [-1, 1]) box(pale, [0.7, 15, 0.7], [a * 2.4, 8.4, b * 2.4]);
    for (const y of [5.5, 10.5]) box(pale, [5.7, 0.3, 5.7], [0, y, 0]);
    box(pale, [6, 0.5, 6], [0, 16.1, 0]);
    box(stone, [5.2, 4.4, 5.2], [0, 18.5, 0]);
    box(pale, [6, 0.45, 6], [0, 20.9, 0]);
    for (let i = 0; i < 4; i++) side(i, 5.2, 5.2, (fw, zf) => {
      sign('clock', 3.6, 3.6, [0, 18.5, zf + 0.05]);
      facade('brick', '#d9b898', 1.6, 6.2, [0, 8.2, 2.55], 1, 2);
    });
    for (const a of [-1, 1]) for (const b of [-1, 1]) { box(pale, [0.5, 2.4, 0.5], [a * 2.1, 22.3, b * 2.1]); cone('#5f8f86', 0.45, 0.9, [a * 2.1, 23.95, b * 2.1], { seg: 8 }); }
    ball('#c9a24a', 0.85, [0, 22.2, 0], { detail: 1, scale: [1, 1.15, 1] });
    cone('#4f7f78', 3, 5.4, [0, 26.2, 0], { seg: 8 });
    cyl('#c9a24a', 0.06, 0.06, 1.8, [0, 29.6, 0], { seg: 5 });
    ball('#c9a24a', 0.25, [0, 30.5, 0]);
    B.box('wood', '#6d4a30', [1.5, 2.7, 0.2], [0, 2.3, 2.52], { r: 0, solid: false });
    B.pop();
    solid(cx, tz, 6.4, 6.4, 24); ctx.blob(cx, tz, 11, 11); ctx.pool(cx, tz + 4, 4);
    // trees in planters, benches, lamps and two stalls around the edge
    for (const [a, b] of [[-12, -13], [12, -13], [-12, 1], [12, 1], [-12, 12], [12, 12]]) {
      B.box('matte', '#a9a294', [2, 0.6, 2], [cx + a, 0.35, cz + b], { r: 0.1 });
      cyl('#6d4a30', 0.16, 0.22, 2.2, [cx + a, 1.6, cz + b], { seg: 7 });
      for (const [dx, dy, dz, s] of [[0, 3.4, 0, 1.35], [0.7, 2.9, 0.3, 0.85], [-0.6, 3, -0.4, 0.9]]) ball(r.pick(['#5d9a45', '#7aa843', '#4a8550']), s, [cx + a + dx, dy, cz + b + dz], { detail: 1, ao: true });
    }
    for (const [a, b, ry] of [[-6.4, 5, PI / 2], [6.4, 5, -PI / 2], [0, 12.6, PI]]) bench(B, cx + a, cz + b, ry);
    for (const [a, b] of [[-9, -5], [9, -5], [-9, 14], [9, 14]]) streetLamp(B, ctx, cx + a, cz + b, a < 0 ? PI / 2 : -PI / 2);
    for (const [a, n] of [[-9, 0], [9, 2]]) {
      B.push(cx + a, 0, cz - 9);
      B.box('wood', '#b98a52', [3, 1, 1.4], [0, 0.6, 0], { r: 0 });
      for (const x of [-1.45, 1.45]) cyl('#6d4a30', 0.06, 0.06, 2.6, [x, 1.4, 0.6], { seg: 5 });
      awning(0, 3, -0.7, 3.3, n, 1.7);
      for (let k = 0; k < 9; k++) ball(r.pick(['#e8702f', '#d9473d', '#e8c23f', '#7aa843']), 0.2, [-1.2 + k * 0.3, 1.25, r.range(-0.4, 0.4)]);
      B.pop();
    }
  }

  // ---- the plan: heights step up toward the middle, north and south frontages stay lower ----
  block('w', 'n', 1, 2, [['walkup', 4], ['flats', 4]]);
  block('a', 'n', 2, 2, [['flats', 5], ['walkup', 6], ['walkup', 4], ['corner']]);
  block('b', 'n', 1, 1, [['tower', 11, 2]]);
  block('c', 'n', 2, 2, [['walkup', 5], ['flats', 6], ['corner'], ['walkup', 4]]);

  block('w', 'm', 1, 2, [['walkup', 5], ['flats', 6]]);
  block('a', 'm', 2, 2, [['walkup', 6], ['deco', 10], ['corner'], ['flats', 5]]);
  plaza();
  block('c', 'm', 1, 2, [['tower', 10], ['deco', 9]]);

  block('w', 's', 1, 2, [['flats', 4], ['walkup', 5]]);
  block('a', 's', 1, 2, [['deco', 11], ['walkup', 4]]);
  block('b', 's', 2, 2, [['walkup', 5], ['flats', 4], ['corner'], ['walkup', 4]]);
  block('c', 's', 1, 2, [['tower', 9], ['parking']]);

  // the thin strip between East Avenue and the district edge stays open pavement
}
