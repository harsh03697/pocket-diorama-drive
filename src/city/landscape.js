// The river, the gorge, their bridges and banks, and the open country between the districts.
import { buildWater } from './landscape-water.js';
import { buildBridges } from './landscape-bridges.js';
import { buildFarm } from './landscape-farm.js';

// env = { B, ctx, lib, scene, rail }
export function buildLandscape(env) {
  buildBridges(env);
  const updates = [buildWater(env), buildFarm(env)];
  return (t, night) => { for (const u of updates) u(t, night); };
}
