import * as THREE from 'three/webgpu';
import { params } from './core/params.js';
import { makeMaterials } from './core/materials.js';
import { Builder } from './core/builder.js';
import { makePost } from './core/post.js';
import { makeCameraRig } from './core/camera.js';
import { makeMap } from './ui/map.js';
import { pushOut, box } from './world/collision.js';
import { makeSky, CYCLE } from './sky/daynight.js';
import { makeContext } from './world/context.js';
import { makeTerrain } from './world/terrain.js';
import { makeRoads } from './world/roads.js';
import { buildTown } from './world/town.js';
import { buildAlley } from './world/alley.js';
import { buildTrailerPark } from './world/trailer.js';
import { makeRail } from './world/rail.js';
import { makeNature } from './world/nature.js';
import { parkVehicle } from './vehicles/models.js';
import { makePlayer, makeTraffic, ORDER } from './vehicles/drive.js';
import { makeSheep } from './props/sheep.js';
import { makeAudio } from './audio/audio.js';
import { makeHud } from './ui/hud.js';
import { ROADS, sampleAt } from './world/layout.js';

// name: [camera position, look-at target, shadow half-extent]
const PRESETS = {
  hero: [[-114, 17.5, 4.5], [-58, 1.0, 2.2], 80],
  town: [[-121, 40, 35], [-76, 0.5, -1], 58],
  alley: [[73, 15.5, -83], [93, 3.6, -113], 40],
  meadow: [[-124, 24, 145], [-88, 0.8, 104], 50],
  train: [[64, 27, 150], [101, 1.5, 97], 60],
  night: [[-132, 58, 58], [-68, 0, -4], 75],
};

async function boot() {
  const renderer = new THREE.WebGPURenderer({ antialias: params.low, forceWebGL: params.webgl, powerPreference: 'high-performance' });
  await renderer.init();
  renderer.setPixelRatio(params.low ? 1 : Math.min(devicePixelRatio, 1.5));
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.info.autoReset = false;
  document.body.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, innerWidth / innerHeight, 1, 900);
  const lib = makeMaterials();
  const ctx = makeContext(lib);
  const sky = makeSky(scene, renderer, lib, params);

  const B = new Builder(lib, { solid: ctx.solids });
  makeTerrain(lib, scene, B);
  makeRoads(lib, scene, B, ctx);
  buildTown(B, ctx);
  buildAlley(B, ctx);
  buildTrailerPark(B, ctx);
  const rail = makeRail(lib, scene, B, ctx);
  // parked clear of the loop that traffic drives
  parkVehicle(B, ctx, 'taxi', 37, 3.1, Math.PI);
  parkVehicle(B, ctx, 'bus', 50, -3.2, 0);
  parkVehicle(B, ctx, 'taxi', -134, 2.6, Math.PI);
  parkVehicle(B, ctx, 'bus', -116, -2.8, 0);
  parkVehicle(B, ctx, 'taxi', 76, -108.2, Math.PI);
  const sheep = makeSheep(lib, scene, ctx);
  makeNature(lib, scene, B, ctx);
  B.build(scene);
  const nightDecals = ctx.finish(scene);

  const traffic = makeTraffic(lib, scene);
  const audio = makeAudio();
  const moving = (x, z, out) => { for (const b of traffic.boxes) out.push(b); return rail.solids(x, z, out); };
  const player = makePlayer(lib, scene, ctx, moving, (force) => audio.thud(force));

  // a fixed pool of real lights follows whichever lamps are nearest the view
  const lights = Array.from({ length: params.low ? 4 : 8 }, () => { const l = new THREE.PointLight('#ffb45a', 0, 24, 1.6); scene.add(l); return l; });
  const focus = new THREE.Vector3();
  function placeLights(night) {
    const sorted = ctx.lamps.map((l) => [l.pos.distanceToSquared(focus), l]).sort((a, b) => a[0] - b[0]);
    lights.forEach((light, i) => { const l = sorted[i][1]; light.position.copy(l.pos); light.color.set(l.color); light.intensity = l.power * night; });
  }

  const post = params.low ? null : makePost(renderer, scene, camera);
  const preset = PRESETS[params.cam];
  let t = params.t ?? 0, paused = params.t !== null;
  const s = player.state;
  const rig = makeCameraRig(camera, renderer.domElement, ctx.solids, s, PRESETS.hero);
  let fixed = !!preset; // a ?cam= preset holds until C is pressed
  const target = rig.target;
  let extent = 80;
  if (preset) { const [p, q, e] = preset; camera.position.set(...p); target.set(...q); extent = e; camera.lookAt(target); }
  traffic.reset(t);

  const keys = new Set();
  const input = { up: 0, down: 0, left: 0, right: 0 };
  const honk = () => { audio.horn(); sheep.honk(s.x, s.z); };
  const cycleCam = () => { if (fixed) { fixed = false; rig.recentre(); } else rig.cycle(); };
  const selectCar = (i) => player.select(ORDER[i]);
  addEventListener('keydown', (e) => {
    audio.start();
    if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
    keys.add(e.code);
    if (e.repeat) return;
    if (e.code === 'Space' || e.code === 'KeyH') honk();
    if (/^Digit[1-4]$/.test(e.code)) selectCar(+e.code.slice(5) - 1);
    if (e.code === 'KeyC') cycleCam();
    if (e.code === 'KeyT') paused = !paused;
    if (e.code === 'KeyV') audio.toggle();
    if (e.code === 'KeyM') map?.toggle();
    if (e.code === 'Escape') map?.toggle(false);
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());
  addEventListener('pointerdown', () => audio.start());
  addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

  const hud = params.hud ? makeHud({ onCar: selectCar, onScrub: (v) => { t = v; paused = true; }, onPause: () => (paused = !paused), onCam: cycleCam, onMute: () => audio.toggle() }) : null;

  const map = params.hud ? makeMap(ctx.solids, ctx.trees) : null;

  const STEP = 1 / 120;
  let acc = 0;
  function simulate(dt) {
    input.up = +(keys.has('KeyW') || keys.has('ArrowUp'));
    input.down = +(keys.has('KeyS') || keys.has('ArrowDown'));
    input.left = +(keys.has('KeyA') || keys.has('ArrowLeft'));
    input.right = +(keys.has('KeyD') || keys.has('ArrowRight'));
    acc += dt;
    traffic.update(dt, player.footprint());
    while (acc >= STEP) { player.step(STEP, input); acc -= STEP; }
    if (!paused) t = (t + dt) % CYCLE;
  }

  function render(dt) {
    if (!fixed) { rig.update(dt); extent = rig.extent; }
    const forwardFocus = focus.copy(target);
    const state = sky.update(t, forwardFocus, camera, extent);
    // haze starts beyond the subject so close views stay crisp
    const d = camera.position.distanceTo(target);
    scene.fog.near = d + 55; scene.fog.far = d + 420;
    rail.update(t);
    sheep.update(t, dt, dt > 0 ? s : null, dt > 0 ? [player.footprint(), ...traffic.boxes] : undefined);
    player.frame(dt, state.night);
    nightDecals(state.night);
    placeLights(state.night);
    renderer.info.reset();
    if (post) post.render(); else renderer.render(scene, camera);
    let trainDist = 1e9;
    for (const p of rail.carPos) trainDist = Math.min(trainDist, Math.hypot(p.x - s.x, p.z - s.z));
    audio.update({ speed: s.v, throttle: input.up, trainDist, night: state.night });
    const recent = times.slice(-60);
    hud?.(t, paused, ORDER.indexOf(player.type), recent.length > 20 ? Math.round((recent.length * 1000) / recent.reduce((a, b) => a + b, 0)) : 0, fixed ? 'fixed' : rig.mode);
    map?.draw({ x: s.x, z: s.z, heading: s.heading, traffic: traffic.boxes, train: rail.carPos.map((p) => [p.x, p.z]), sheep: sheep.list.map((q) => [q.x, q.z]) });
  }

  let prev = performance.now();
  const times = [];
  const loop = (now) => {
    const raw = (now - prev) / 1000, dt = Math.min(raw, 0.05);
    prev = now;
    times.push(raw * 1000); if (times.length > 240) times.shift();
    simulate(dt);
    render(dt);
  };

  render(0); render(0);
  const api = {
    ready: true,
    backend: renderer.backend.isWebGPUBackend ? 'webgpu' : 'webgl2',
    frameTimes: times,
    stats: () => ({ calls: renderer.info.render.drawCalls, triangles: renderer.info.render.triangles }),
    state: () => ({ ...s, t, mode: fixed ? 'fixed' : rig.mode, car: player.type, sheep: sheep.list.map((q) => [q.x, q.z]), train: rail.carPos.map((p) => [p.x, p.z]) }),
    teleport: (x, z, heading = 0) => Object.assign(s, { x, z, heading, v: 0 }),
    // deterministic stepping for tests: advance `seconds` without drawing, then draw once
    advance(seconds) {
      let worst = 0;
      for (let i = 0; i < Math.round(seconds * 60); i++) {
        simulate(1 / 60); rail.update(t); sheep.update(t, 1 / 60, s, [player.footprint(), ...traffic.boxes]); player.frame(1 / 60, sky.state.night);
        if (!fixed) rig.update(1 / 60);
        worst = Math.max(worst, player.penetration());
      }
      return api.render().then(() => worst);
    },
    // hooks for the collision checks
    traffic: () => traffic.boxes.map((b) => ({ ...b })),
    trainCars: () => rail.solids(s.x, s.z, []).filter((b) => b.hw > 5).map((b) => ({ ...b })),
    overlaps(a, others) { return others.some((o) => pushOut(a, o)); },
    // static things standing where vehicles are meant to drive
    blockedRoads() {
      const bad = [];
      for (const road of ROADS.filter((r) => r.name === 'loop' || r.name === 'dirt')) for (let d = 3; d < road.length - 3; d += 1.5) for (const side of road.kind === 'paved' ? [-2.25, 2.25] : [0]) {
        const { pos, tan } = sampleAt(road, d), probe = box(pos.x - tan.z * side, pos.z + tan.x * side, 1.4, 1.18, Math.atan2(tan.z, tan.x));
        for (const o of ctx.solids.query(probe.x, probe.z, 3)) if (pushOut(probe, o)) bad.push([road.name, Math.round(probe.x), Math.round(probe.z), Math.round(o.x), Math.round(o.z), +o.top.toFixed(1)]);
      }
      return bad;
    },
    // post passes only refresh once per animation frame, so draw inside one
    render: (dt = 0) => new Promise((done) => renderer.setAnimationLoop(() => { renderer.setAnimationLoop(null); render(dt); done(); })),
    pause: () => renderer.setAnimationLoop(null),
    // draws into a texture and reads it back, for browsers that cannot screenshot a WebGPU canvas
    async capture() {
      const size = renderer.getDrawingBufferSize(new THREE.Vector2());
      const rt = new THREE.RenderTarget(size.x, size.y);
      renderer.setRenderTarget(rt); await api.render(); 
      const px = await renderer.readRenderTargetPixelsAsync(rt, 0, 0, size.x, size.y);
      renderer.setRenderTarget(null); rt.dispose();
      const c = Object.assign(document.createElement('canvas'), { width: size.x, height: size.y });
      const g = c.getContext('2d'), img = g.createImageData(size.x, size.y), flip = !renderer.backend.isWebGPUBackend;
      for (let y = 0; y < size.y; y++) img.data.set(px.subarray((flip ? size.y - 1 - y : y) * size.x * 4, ((flip ? size.y - 1 - y : y) + 1) * size.x * 4), y * size.x * 4);
      g.putImageData(img, 0, 0);
      return c.toDataURL();
    },
  };
  window.__diorama = api;
  if (!params.still) renderer.setAnimationLoop(loop);
}

boot().catch((err) => {
  console.error(err);
  document.body.insertAdjacentHTML('beforeend', `<p style="position:fixed;inset:40% 0;text-align:center;color:#fff">Could not start the renderer: ${err.message}</p>`);
});
