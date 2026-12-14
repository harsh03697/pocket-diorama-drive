// Arcade diorama driving: springs on the body, dust on dirt, one headlight rig.
import * as THREE from 'three/webgpu';
import { makeVehicle, SPECS } from './models.js';
import { surface, roadInfo, HALF, LOOP, RING, ROADS, sampleAt } from '../world/layout.js';
import { clamp, rng } from '../core/rng.js';
import { box, pushOut } from '../world/collision.js';

export const ORDER = ['pickup', 'taxi', 'bus', 'camper'];

export function makePlayer(lib, scene, ctx, moving, onHit) {
  const state = { x: -74, z: -2.3, heading: 0, v: 0, yawRate: 0, steer: 0, pitch: 0, pitchV: 0, roll: 0, rollV: 0, braking: false, dirt: false };
  const built = {};
  let current = null;
  const rig = new THREE.Group();
  rig.userData.moving = true;
  scene.add(rig);
  const spot = new THREE.SpotLight('#ffe9bd', 0, 46, 0.55, 0.6, 1.4);
  spot.position.set(2.4, 1.5, 0); spot.target.position.set(14, 0, 0);
  rig.add(spot, spot.target);
  const beamMat = new THREE.MeshBasicMaterial({ color: '#ffe2a8', map: lib.atlas.blob, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -5 });
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(13, 6).rotateX(-Math.PI / 2), beamMat);
  beam.position.set(9, 0.2, 0); beam.renderOrder = 3; rig.add(beam);
  const brakeMat = lib.m.tail.clone();
  const cabin = new THREE.PointLight('#ffcf8a', 0, 9, 2); cabin.position.set(-0.5, 2, 2); rig.add(cabin);

  function select(type) {
    if (current?.type === type) return;
    if (current) rig.remove(current.root);
    if (!built[type]) {
      built[type] = makeVehicle(lib, type);
      built[type].body.traverse((o) => { if (o.material === lib.m.tail) o.material = brakeMat; });
    }
    current = built[type];
    rig.add(current.root);
    state.v = clamp(state.v, -5, SPECS[type].top);
  }

  // dust puffs
  const DN = 70, dust = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: '#cfa878', transparent: true, opacity: 0.55, roughness: 0.9, depthWrite: false }), DN);
  dust.frustumCulled = false; scene.add(dust);
  const puffs = Array.from({ length: DN }, () => ({ life: 0, x: 0, y: 0, z: 0 }));
  const o = new THREE.Object3D(), r = rng(4);
  let next = 0, emit = 0;

  const me = box(0, 0, 1, 1, 0), found = [], extra = [];
  const place = (spec) => { me.x = state.x; me.z = state.z; me.hw = spec.len / 2; me.hd = spec.hw; me.c = Math.cos(state.heading); me.s = Math.sin(state.heading); return me; };
  // everything solid around the car right now
  function obstacles() {
    ctx.solids.query(state.x, state.z, 6, found);
    extra.length = 0; moving(state.x, state.z, extra);
    for (const o of extra) found.push(o);
    return found;
  }
  function collide(spec) {
    const near = obstacles();
    let impact = 0;
    for (let pass = 0; pass < 5; pass++) {
      let touched = false;
      for (const o of near) {
        const m = pushOut(place(spec), o);
        if (!m) continue;
        touched = true;
        state.x += m.x; state.z += m.z;
        const nx = m.x / m.depth, nz = m.z / m.depth, facing = me.c * nx + me.s * nz, into = state.v * facing;
        if (into < 0) {
          impact = Math.max(impact, -into);
          state.v -= into * facing * 1.25; // head-on bounces, a graze slides along
          state.heading += (me.c * nz - me.s * nx) * 0.03 * Math.min(1, -into / 8);
        }
      }
      if (!touched) break;
    }
    if (impact > 3) { state.pitchV += Math.sign(state.v || 1) * impact * 0.05; state.rollV += (Math.random() - 0.5) * impact * 0.09; onHit(impact); }
  }
  // deepest overlap with anything solid, for the checks
  function penetration() {
    let worst = 0;
    for (const o of obstacles()) { const m = pushOut(place(current.spec), o); if (m) worst = Math.max(worst, m.depth); }
    return worst;
  }

  function step(dt, input) {
    const spec = current.spec, throttle = input.up - input.down;
    const v0 = state.v;
    state.braking = (throttle < 0 && state.v > 0.5) || (throttle > 0 && state.v < -0.5);
    if (throttle > 0) state.v += (state.v < 0 ? spec.accel * 2.2 : spec.accel * (1 - Math.max(0, state.v) / (spec.top * 1.15))) * dt;
    else if (throttle < 0) state.v -= (state.v > 0 ? spec.accel * 2.2 : spec.accel * 0.6) * dt;
    else state.v *= Math.exp(-0.7 * dt);
    const info = roadInfo(state.x, state.z);
    const onRoad = info.path && info.d < info.path.width / 2 + 0.5;
    state.dirt = !onRoad || info.path.kind === 'dirt';
    const top = spec.top * (onRoad ? 1 : 0.6);
    if (state.v > top) state.v += (top - state.v) * Math.min(1, 2.5 * dt);
    state.v = Math.max(state.v, -6);
    state.steer += (input.right - input.left - state.steer) * Math.min(1, 8 * dt);
    state.yawRate = state.steer * spec.turn * clamp(state.v / 6, -1, 1) * (1 - 0.3 * clamp(Math.abs(state.v) / spec.top, 0, 1));
    state.heading += state.yawRate * dt;
    state.x = clamp(state.x + Math.cos(state.heading) * state.v * dt, 4 - HALF, HALF - 4);
    state.z = clamp(state.z + Math.sin(state.heading) * state.v * dt, 4 - HALF, HALF - 4);
    collide(spec);
    // sprung body
    const spring = (x, v, target, k, c) => { v += (k * (target - x) - c * v) * dt; return [x + v * dt, v]; };
    const along = (state.v - v0) / dt;
    [state.pitch, state.pitchV] = spring(state.pitch, state.pitchV, clamp(along, -24, 24) * 0.0038 * spec.roll, 70 / spec.roll, 8);
    [state.roll, state.rollV] = spring(state.roll, state.rollV, clamp(state.v * state.yawRate, -28, 28) * -0.0042 * spec.roll, 55 / spec.roll, 6.5);
  }

  let clock = 0;
  function frame(dt, night) {
    clock += dt;
    const spec = current.spec, c = Math.cos(state.heading), s = Math.sin(state.heading), a = spec.axles[0], b = spec.axles[1];
    const hf = surface(state.x + c * a, state.z + s * a), hb = surface(state.x + c * b, state.z + s * b);
    const hr = surface(state.x - s * 1, state.z + c * 1), hl = surface(state.x + s * 1, state.z - c * 1);
    rig.position.set(state.x, (hf + hb) / 2 + 0.07, state.z);
    rig.rotation.set(Math.atan2(hl - hr, 2), -state.heading, Math.atan2(hf - hb, a - b), 'YZX');
    const rough = state.dirt ? Math.min(1, Math.abs(state.v) / 8) : 0;
    current.body.rotation.set(state.roll + Math.sin(clock * 23) * 0.006 * rough, 0, state.pitch);
    current.body.position.y = Math.abs(Math.sin(clock * 17)) * 0.035 * rough;
    for (const w of current.wheels) {
      w.spin.rotation.z -= (state.v / spec.r) * dt;
      if (w.front) w.pivot.rotation.y = -state.steer * 0.42;
    }
    current.cargo.forEach((m, i) => { m.position.y = 1.0 + Math.abs(Math.sin(clock * 9 + i * 1.7)) * (0.02 + 0.09 * Math.min(1, Math.abs(state.v) / 10)) + Math.abs(state.pitchV) * 0.2; });
    brakeMat.emissiveIntensity = state.braking ? 3.2 : 0.15 + night * 1.5;
    spot.intensity = night * 260; beamMat.opacity = night * 0.3; beam.visible = night > 0.02;
    cabin.intensity = current.type === 'camper' ? night * 16 : 0;

    emit -= dt;
    if (dt > 0 && state.dirt && Math.abs(state.v) > 3.5 && emit <= 0) {
      emit = 0.035;
      const p = puffs[next++ % DN], side = r() < 0.5 ? 1 : -1;
      p.life = 1; p.x = state.x + c * b - s * side * spec.hw + r.range(-0.3, 0.3); p.z = state.z + s * b + c * side * spec.hw + r.range(-0.3, 0.3); p.y = surface(p.x, p.z) + 0.25;
    }
    for (let i = 0; i < DN; i++) {
      const p = puffs[i];
      p.life = Math.max(0, p.life - dt * 1.1);
      const k = p.life > 0 ? Math.sin(p.life * Math.PI) * 0.35 + (1 - p.life) * 0.35 * p.life : 0;
      o.position.set(p.x, p.y + (1 - p.life) * 1.1, p.z); o.scale.setScalar(k); o.updateMatrix(); dust.setMatrixAt(i, o.matrix);
    }
    dust.instanceMatrix.needsUpdate = true;
  }
  select('pickup');
  return { state, select, step, frame, penetration, show: (v) => (current.root.visible = v), footprint: () => ({ ...place(current.spec) }), get type() { return current.type; }, get spec() { return current.spec; } };
}

// Ambient traffic on the paved loop. It keeps its own pace, brakes for whatever is ahead and never drives into it.
export function makeTraffic(lib, scene, holds) {
  const lane = ROADS.find((r) => r.name === 'lane');
  const cars = [[LOOP, 'taxi', 210, 8.5], [LOOP, 'bus', 390, 7], [LOOP, 'camper', 570, 7.5], [RING, 'taxi', 40, 11], [RING, 'bus', 330, 9], [RING, 'camper', 620, 9.5], [RING, 'pickup', 900, 10], [RING, 'taxi', 1250, 11], [RING, 'bus', 1600, 9]].map(([path, type, s0, speed]) => {
    const v = makeVehicle(lib, type); v.root.userData.moving = true; scene.add(v.root);
    return { path, v, s0, speed, s: s0, now: speed, roll: 0, box: box(0, 0, v.spec.len / 2, v.spec.hw, 0, 3) };
  });
  const at = new THREE.Vector3(), tan = new THREE.Vector3(), probe = box(0, 0, 1, 1, 0);
  const pose = (car, s, out) => {
    sampleAt(car.path, s, at, tan);
    out.x = at.x + tan.z * 2.25; out.z = at.z - tan.x * 2.25;
    const n = Math.hypot(tan.x, tan.z) || 1; out.c = tan.x / n; out.s = tan.z / n; out.hw = car.box.hw; out.hd = car.box.hd;
    return out;
  };
  const place = (car) => {
    pose(car, car.s, car.box);
    car.v.root.position.set(car.box.x, 0.09 + surface(car.box.x, car.box.z), car.box.z); car.v.root.rotation.y = Math.atan2(-car.box.s, car.box.c);
    for (const w of car.v.wheels) w.spin.rotation.z = -car.roll / car.v.spec.r;
  };
  const others = [];
  const hits = (p) => others.find((o) => pushOut(p, o));
  return {
    boxes: cars.map((c) => c.box),
    reset(t) { for (const c of cars) { c.s = c.s0 + t * c.speed; c.now = c.speed; place(c); } },
    update(dt, playerBox) {
      if (dt <= 0) return;
      for (const car of cars) {
        others.length = 0;
        if (playerBox) others.push(playerBox);
        for (const c of cars) if (c !== car) others.push(c.box);
        holds?.(car.box.x, car.box.z, others);
        const brakingRoom = (car.now * car.now) / 16 + 2.5;
        let gap = Infinity;
        for (const d of [1, 2.5, 4.5, brakingRoom, brakingRoom + 3]) if (d < gap && hits(pose(car, car.s + d, probe))) gap = d;
        const want = gap === Infinity ? car.speed : Math.min(car.speed, Math.max(0, gap - 2.5) * 1.2);
        car.now += clamp(want - car.now, -18 * dt, 4 * dt);
        const step = car.now * dt, ahead = pose(car, car.s + step, probe), blocker = step > 0 && hits(ahead);
        if (blocker && !pushOut(car.box, blocker)) car.now = 0;
        else if (blocker && Math.hypot(ahead.x - blocker.x, ahead.z - blocker.z) < Math.hypot(car.box.x - blocker.x, car.box.z - blocker.z)) car.now = 0;
        else { car.s += step; car.roll += step; }
        place(car);
      }
    },
  };
}
