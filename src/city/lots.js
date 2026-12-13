// Shared placement helpers for the city builders.
import { ROADS, RAIL, DISTRICTS, sampleAt, roadInfo, railDist, carveAt, hillAt, surface, HALF } from '../world/layout.js';

export const road = (name) => (name === 'rail' ? RAIL : ROADS.find((r) => r.name === name));
export const district = (id) => DISTRICTS.find((d) => d.id === id);

// Is a w x d rectangle (yaw ry, local x = width) clear of roads, rail, water and earlier lots?
export function fits(ctx, x, z, w, d, ry, { roadGap = 2.4, railGap = 7, taken = true } = {}) {
  const c = Math.cos(ry), s = Math.sin(ry);
  for (let i = -1; i <= 1; i += 0.5) for (let j = -1; j <= 1; j += 0.5) {
    const px = x + (i * w * c) / 2 + (j * d * s) / 2, pz = z - (i * w * s) / 2 + (j * d * c) / 2;
    if (Math.abs(px) > HALF - 3 || Math.abs(pz) > HALF - 3) return false;
    const r = roadInfo(px, pz);
    if (r.path && r.d < r.path.width / 2 + roadGap) return false;
    if (railDist(px, pz) < railGap || carveAt(px, pz) < -0.15 || hillAt(px, pz) > 1) return false;
    if (taken && !ctx.isClear(px, pz, 0)) return false;
  }
  return true;
}
// reserve the ground so nothing else is built there (ctx keeps circles)
export function reserve(ctx, x, z, w, d, ry = 0) {
  const c = Math.cos(ry), s = Math.sin(ry), long = Math.max(w, d), short = Math.min(w, d), n = Math.max(1, Math.round(long / short));
  for (let k = 0; k < n; k++) {
    const o = ((k + 0.5) / n - 0.5) * long, lx = w >= d ? o : 0, lz = w >= d ? 0 : o;
    ctx.clear(x + lx * c + lz * s, z - lx * s + lz * c, short * 0.52);
  }
}
// Lots lined up along a road, each facing it (a building's local +z is its front).
// Returns [{ x, z, ry, w, d, i }] and reserves them.
export function frontage(ctx, name, { w = 10, d = 9, gap = 1, setback = 3.4, sides = [-1, 1], from = 4, to = Infinity, inside, limit = Infinity } = {}) {
  const p = road(name), out = [];
  const bounds = inside && district(inside);
  for (const side of sides) {
    for (let s = from + w / 2; s < Math.min(to, p.length - 4) - w / 2 && out.length < limit; s += 1) {
      const { pos, tan } = sampleAt(p, s);
      const nx = -tan.z * side, nz = tan.x * side, off = p.width / 2 + setback + d / 2;
      const x = pos.x + nx * off, z = pos.z + nz * off, ry = Math.atan2(-nx, -nz);
      if (bounds && (x < bounds.x0 || x > bounds.x1 || z < bounds.z0 || z > bounds.z1)) continue;
      if (!fits(ctx, x, z, w, d, ry)) continue;
      reserve(ctx, x, z, w, d, ry);
      out.push({ x, z, ry, w, d, i: out.length });
      s += w + gap - 1;
    }
  }
  return out;
}
export { surface };
