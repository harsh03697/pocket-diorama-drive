// The expanded city. Each builder owns one file in this folder.
import { buildDistricts } from './districts.js';
import { buildStreets } from './streets.js';
import { buildLandscape } from './landscape.js';

export function buildCity(env) {
  const updates = [];
  for (const build of [buildLandscape, buildStreets, buildDistricts]) {
    const u = build(env);
    if (u) updates.push(u);
  }
  // (t seconds, night 0..1, camera position)
  return (t, night, camera) => { for (const u of updates) u(t, night, camera); };
}
