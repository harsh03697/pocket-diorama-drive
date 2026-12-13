// Central Ward and the Bazaar Quarter.
import { makeCentreMaterials } from './centre-textures.js';
import { makeKit } from './centre-parts.js';
import { buildDowntown } from './centre-downtown.js';
import { buildBazaar } from './centre-bazaar.js';

// env = { B, ctx, lib, scene, rail }. May return (t, night, cameraPosition) => void.
export function buildCentre({ B, ctx, lib }) {
  const mats = makeCentreMaterials(lib);
  const kit = makeKit(B, ctx, mats);
  buildDowntown(kit);
  buildBazaar(kit);
  return (t, night) => mats.setNight(night);
}
