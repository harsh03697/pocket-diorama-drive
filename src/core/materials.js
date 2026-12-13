import * as THREE from 'three/webgpu';
import { makeTiles, makeAtlas } from './textures.js';

// Matte painted surfaces only; glass is the single low-roughness exception.
export function makeMaterials() {
  const tiles = makeTiles(), atlas = makeAtlas();
  const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, ...o });
  const glow = (color, emissive, o = {}) => std({ color, emissive: new THREE.Color(emissive), emissiveIntensity: 0.1, ...o });
  const m = {
    matte: std({}),
    brick: std({ map: tiles.brick, roughness: 0.88 }),
    siding: std({ map: tiles.siding, roughness: 0.76 }),
    corrug: std({ map: tiles.corrug, roughness: 0.74 }),
    wood: std({ map: tiles.wood }),
    rooftile: std({ map: tiles.rooftile, roughness: 0.76 }),
    paving: std({ map: tiles.paving, roughness: 0.86 }),
    asphalt: std({ map: tiles.asphalt, roughness: 0.88 }),
    ground: std({ map: tiles.ground, roughness: 0.88 }),
    sign: std({ map: atlas.texture, roughness: 0.76 }),
    glass: std({ color: '#9fc4cc', transparent: true, opacity: 0.2, roughness: 0.4, depthWrite: false }),
    interior: std({ map: atlas.texture, emissive: new THREE.Color('#ffd8a0'), emissiveMap: atlas.texture }),
    neon: std({ map: atlas.texture, emissive: new THREE.Color('#ffffff'), emissiveMap: atlas.texture }),
    lantern: glow('#ffffff', '#ff6a2a'),
    bulb: glow('#ffffff', '#ffc877'),
    head: glow('#ffffff', '#fff0c8'),
    tail: glow('#ffffff', '#ff2a1a'),
    amber: glow('#ffffff', '#ff9a20'),
  };
  // night ramp: [day intensity, night intensity]
  const ramps = { interior: [0.24, 1.15], neon: [0.35, 1.7], lantern: [0.15, 0.85], bulb: [0.05, 3], head: [0.05, 2.6], tail: [0.15, 1.6], amber: [0.1, 1.4] };
  const setNight = (n) => { for (const k in ramps) m[k].emissiveIntensity = ramps[k][0] + (ramps[k][1] - ramps[k][0]) * n; };
  const noCast = new Set(['glass', 'ground', 'asphalt']);
  return { m, atlas, setNight, noCast };
}
