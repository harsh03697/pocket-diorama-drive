// Flat (top-down) collision: oriented boxes and circles in a spatial hash.
// A box is { x, z, hw, hd, c, s, top }: centre, half extents, unit axis (c, s) of the hw side.
// A circle is { x, z, r, top }.
const CELL = 8;
const reach = (o) => (o.r !== undefined ? o.r : Math.hypot(o.hw, o.hd));

export function makeGrid() {
  const cells = new Map();
  let stamp = 0;
  return {
    all: [],
    add(o) {
      this.all.push(o);
      const R = reach(o);
      for (let i = Math.floor((o.x - R) / CELL); i <= Math.floor((o.x + R) / CELL); i++)
        for (let j = Math.floor((o.z - R) / CELL); j <= Math.floor((o.z + R) / CELL); j++) {
          const k = i * 4096 + j; let l = cells.get(k); if (!l) cells.set(k, l = []); l.push(o);
        }
    },
    query(x, z, R, out = []) {
      out.length = 0; stamp++;
      for (let i = Math.floor((x - R) / CELL); i <= Math.floor((x + R) / CELL); i++)
        for (let j = Math.floor((z - R) / CELL); j <= Math.floor((z + R) / CELL); j++) {
          const l = cells.get(i * 4096 + j); if (!l) continue;
          for (const o of l) if (o.seen !== stamp) { o.seen = stamp; out.push(o); }
        }
      return out;
    },
  };
}

export const box = (x, z, halfLen, halfWid, heading, top = 2) => ({ x, z, hw: halfLen, hd: halfWid, c: Math.cos(heading), s: Math.sin(heading), top });

// smallest push that moves box a out of b, or null when they do not touch
export function pushOut(a, b) {
  const dx = a.x - b.x, dz = a.z - b.z;
  if (Math.abs(dx) + Math.abs(dz) > (a.hw + a.hd + reach(b)) * 1.5) return null;
  if (b.r !== undefined) {
    const lx = -dx * a.c - dz * a.s, lz = dx * a.s - dz * a.c; // circle centre in a's frame
    const qx = Math.max(-a.hw, Math.min(a.hw, lx)), qz = Math.max(-a.hd, Math.min(a.hd, lz));
    let nx = lx - qx, nz = lz - qz, d = Math.hypot(nx, nz), depth = b.r - d;
    if (d < 1e-6) { // centre is inside the box
      const ex = a.hw - Math.abs(lx), ez = a.hd - Math.abs(lz);
      if (ex < ez) { nx = Math.sign(lx) || 1; nz = 0; depth = ex + b.r; } else { nx = 0; nz = Math.sign(lz) || 1; depth = ez + b.r; }
      d = 1;
    }
    if (depth <= 0) return null;
    nx /= d; nz /= d;
    return { x: -(nx * a.c - nz * a.s) * depth, z: -(nx * a.s + nz * a.c) * depth, depth };
  }
  let best = 1e9, bx = 0, bz = 0;
  for (let i = 0; i < 4; i++) {
    const o = i < 2 ? a : b, ux = i & 1 ? -o.s : o.c, uz = i & 1 ? o.c : o.s;
    const ra = a.hw * Math.abs(a.c * ux + a.s * uz) + a.hd * Math.abs(-a.s * ux + a.c * uz);
    const rb = b.hw * Math.abs(b.c * ux + b.s * uz) + b.hd * Math.abs(-b.s * ux + b.c * uz);
    const d = dx * ux + dz * uz, over = ra + rb - Math.abs(d);
    if (over <= 0) return null;
    if (over < best) { best = over; const k = d < 0 ? -1 : 1; bx = ux * k; bz = uz * k; }
  }
  return { x: bx * best, z: bz * best, depth: best };
}

export function inside(o, x, z) {
  const dx = x - o.x, dz = z - o.z;
  if (o.r !== undefined) return dx * dx + dz * dz < o.r * o.r;
  return Math.abs(dx * o.c + dz * o.s) < o.hw && Math.abs(-dx * o.s + dz * o.c) < o.hd;
}
