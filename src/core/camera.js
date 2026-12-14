// Follow, close chase, driver, high chase, isometric, top-down and free orbit. Opens on the street-level hero shot.
import * as THREE from 'three/webgpu';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { inside } from '../world/collision.js';
import { surface } from '../world/layout.js';
import { clamp, lerp } from './rng.js';

export const MODES = ['follow', 'chase', 'driver', 'high', 'iso', 'top', 'orbit'];
// lens: multiple of the base field of view; cut: see-through radius; blur: tilt-shift strength
export const VIEW = {
  follow: { lens: 1, cut: 7, blur: 0.8, extent: 50 },
  chase: { lens: 1.3, cut: 4.5, blur: 0.4, extent: 45 },
  driver: { lens: 1.75, cut: 0, blur: 0.12, extent: 70 },
  high: { lens: 1.1, cut: 7, blur: 0.6, extent: 65 },
  iso: { lens: 1, cut: 7, blur: 1, extent: 55 },
  top: { lens: 1, cut: 6, blur: 0.5, extent: 55 },
  orbit: { lens: 1, cut: 0, blur: 1, extent: 70 },
};
// driver's eye height per vehicle; the vehicle itself is hidden in that view so nothing blocks the road
const EYE = { pickup: 2.3, taxi: 2.1, bus: 3.2, camper: 2.9 };
const BEHIND = ['follow', 'chase', 'driver', 'high'];
const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

export function makeCameraRig(camera, dom, solids, car, hero, { lens, type }) {
  const orbit = new OrbitControls(camera, dom);
  orbit.enabled = false; orbit.maxPolarAngle = 1.45; orbit.minDistance = 8; orbit.maxDistance = 420; orbit.enableDamping = true;
  const target = new THREE.Vector3(), pos = new THREE.Vector3(), want = new THREE.Vector3(), look = new THREE.Vector3(), found = [];
  const [hp, hq] = hero;
  const heroOffset = new THREE.Vector3(hp[0] - car.x, hp[1], hp[2] - car.z), heroLead = new THREE.Vector3(hq[0] - car.x, hq[1], hq[2] - car.z);
  let mode = 'follow', yaw = car.heading, drag = 0, dragging = false, zoom = 1, started = 0, lift = 0, snap = true;

  dom.addEventListener('pointerdown', (e) => { if (BEHIND.includes(mode) && e.button === 0) { dragging = true; dom.setPointerCapture(e.pointerId); } });
  dom.addEventListener('pointerup', () => (dragging = false));
  dom.addEventListener('pointercancel', () => (dragging = false));
  dom.addEventListener('pointermove', (e) => { if (dragging) drag -= e.movementX * 0.006; });
  dom.addEventListener('wheel', (e) => { if (mode === 'orbit') return; e.preventDefault(); zoom = clamp(zoom * Math.exp(e.deltaY * 0.001), 0.6, 1.9); }, { passive: false });

  // a little extra height to see over a roof or a rise; anything taller is dissolved instead
  function clearance(from, to) {
    let need = 0;
    const base = 1.6 + surface(from.x, from.z);
    for (let k = 0.12; k <= 1; k += 0.055) {
      const x = lerp(from.x, to.x, k), z = lerp(from.z, to.z, k), h = lerp(base, to.y, k);
      const ground = surface(x, z) + 1.2;
      if (ground > h) need = Math.max(need, (ground - base) / k + base - to.y); // hills are never see-through
      for (const o of solids.query(x, z, 0.5, found)) {
        if (o.top + 0.6 > h && inside(o, x, z)) need = Math.max(need, Math.min((o.top + 0.6 - base) / k + base - to.y, 5));
      }
    }
    return Math.min(need, 24);
  }

  return {
    target,
    get mode() { return mode; },
    get extent() { return mode === 'follow' ? lerp(80, VIEW.follow.extent, started) : VIEW[mode].extent * (mode === 'iso' || mode === 'top' ? zoom : 1); },
    cycle() {
      mode = MODES[(MODES.indexOf(mode) + 1) % MODES.length];
      orbit.enabled = mode === 'orbit'; started = 1; snap = BEHIND.includes(mode); drag = 0; lift = 0; yaw = car.heading;
      if (mode === 'orbit') orbit.target.copy(target);
      return mode;
    },
    recentre() { snap = true; yaw = car.heading; drag = 0; },
    update(dt) {
      const fov = lens() * VIEW[mode].lens;
      const near = mode === 'driver' ? 0.3 : 1;
      if (camera.fov !== fov || camera.near !== near) { camera.fov = fov; camera.near = near; camera.updateProjectionMatrix(); }
      if (mode === 'orbit') { orbit.update(); target.copy(orbit.target); return; }
      const gy = surface(car.x, car.z);
      if (started > 0 || Math.abs(car.v) > 0.6) started = Math.min(1, started + dt * 0.55);
      const rate = (r) => (dt > 0 && !snap ? 1 - Math.exp(-r * dt) : 1);
      if (!dragging && Math.abs(car.v) > 1) drag *= 1 - rate(1.6) * (dt > 0 ? 1 : 0);
      if (mode === 'driver') {
        yaw = turn(yaw, car.heading, rate(9));
        const a = yaw + drag, fx = Math.cos(a), fz = Math.sin(a), eye = EYE[type()];
        // rigid with the car, looking well down the road
        camera.position.set(car.x + fx * 0.6, gy + eye, car.z + fz * 0.6);
        target.set(car.x + fx * 14, gy + eye - 1.9, car.z + fz * 14);
        camera.lookAt(target);
        snap = false;
        return;
      }
      if (BEHIND.includes(mode)) {
        yaw = turn(yaw, car.heading, rate(3.2));
        const a = yaw + drag, fx = Math.cos(a), fz = Math.sin(a);
        const [dist, height, ahead] = mode === 'chase' ? [11.5, 5, 7] : mode === 'high' ? [21, 27, 6] : [21, 13.5, 6];
        const d = dist * zoom;
        want.set(car.x - fx * d, height * zoom + gy, car.z - fz * d);
        look.set(car.x + fx * ahead, 1 + gy, car.z + fz * ahead);
        const need = clearance(car, want);
        lift += (need - lift) * rate(need > lift ? 6 : 1.4);
        want.y += lift;
        // ease out of the opening street framing once the car first moves
        if (mode === 'follow') {
          const k = started * started * (3 - 2 * started);
          want.lerp(pos.set(car.x + heroOffset.x, heroOffset.y + gy, car.z + heroOffset.z), 1 - k);
          look.lerp(pos.set(car.x + heroLead.x, heroLead.y + gy, car.z + heroLead.z), 1 - k);
        }
      } else if (mode === 'iso') {
        want.set(car.x - 27 * zoom, 31 * zoom + gy, car.z + 25 * zoom); look.set(car.x, 0.8 + gy, car.z);
      } else {
        want.set(car.x, 70 * zoom + gy, car.z + 9 * zoom); look.set(car.x, gy, car.z);
      }
      camera.position.lerp(want, rate(mode === 'chase' ? 10 : 7)); target.lerp(look, rate(10));
      camera.lookAt(target);
      snap = false;
    },
  };
}
