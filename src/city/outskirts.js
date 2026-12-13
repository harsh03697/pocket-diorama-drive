// The four outer districts. One module each in outskirts-*.js.
import { makeSigns } from './outskirts-common.js';
import { buildOrchard } from './outskirts-orchard.js';
import { buildQuay } from './outskirts-quay.js';
import { buildFoundry } from './outskirts-foundry.js';
import { buildLookout } from './outskirts-lookout.js';

// env = { B, ctx, lib, scene, rail }. May return (t, night, cameraPosition) => void.
export function buildOutskirts(env) {
  const { sign, setNight } = makeSigns(env.lib);
  buildOrchard(env, sign);
  const updates = [buildQuay(env, sign), buildFoundry(env, sign), buildLookout(env, sign)];
  return (t, night, camera) => { setNight(night); for (const u of updates) u(t, night, camera); };
}
