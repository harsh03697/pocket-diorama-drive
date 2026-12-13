import { buildCentre } from './centre.js';
import { buildOutskirts } from './outskirts.js';

export function buildDistricts(env) {
  const updates = [buildCentre(env), buildOutskirts(env)].filter(Boolean);
  return updates.length ? (t, night, camera) => { for (const u of updates) u(t, night, camera); } : undefined;
}
