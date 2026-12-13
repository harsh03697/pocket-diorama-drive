// Follow (behind the car), isometric, top-down and free orbit. Opens on the street-level hero shot.
import * as THREE from 'three/webgpu';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { inside } from '../world/collision.js';
import { surface } from '../world/layout.js';
import { clamp, lerp } from './rng.js';

export const MODES = ['follow', 'iso', 'top', 'orbit'];
const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

export function makeCameraRig(camera, dom, solids, car, hero) {
  const orbit = new OrbitControls(camera, dom);
  orbit.enabled = false; orbit.maxPolarAngle = 1.45; orbit.minDistance = 8; orbit.maxDistance = 420; orbit.enableDamping = true;
  const target = new THREE.Vector3(), pos = new THREE.Vector3(), want = new THREE.Vector3(), look = new THREE.Vector3(), found = [];
  const [hp, hq] = hero;
  const heroOffset = new THREE.Vector3(hp[0] - car.x, hp[1], hp[2] - car.z), heroLead = new THREE.Vector3(hq[0] - car.x, hq[1], hq[2] - car.z);
  let mode = 'follow', yaw = car.heading, drag = 0, dragging = false, zoom = 1, started = 0, lift = 0, snap = true;

  dom.addEventListener('pointerdown', (e) => { if (mode === 'follow' && e.button === 0) { dragging = true; dom.setPointerCapture(e.pointerId); } });
  dom.addEventListener('pointerup', () => (dragging = false));
  dom.addEventListener('pointercancel', () => (dragging = false));
  dom.addEventListener('pointermove', (e) => { if (dragging) drag -= e.movementX * 0.006; });
  dom.addEventListener('wheel', (e) => { if (mode === 'orbit') return; e.preventDefault(); zoom = clamp(zoom * Math.exp(e.deltaY * 0.001), 0.6, 1.9); }, { passive: false });

  // how much higher the camera must sit so nothing solid stands between it and the car
  function clearance(from, to) {
    let need = 0;
    const base = 1.6 + surface(from.x, from.z);
    // the car itself, then the road either side of it so near roofs do not fill the corners
    for (const side of [0, -5, 5]) for (let k = 0.12; k <= 1; k += 0.055) {
      const x = lerp(from.x - Math.sin(yaw) * side, to.x, k), z = lerp(from.z + Math.cos(yaw) * side, to.z, k), h = lerp(base, to.y, k);
      for (const o of solids.query(x, z, 0.5, found)) {
        const top = o.top > 3 ? o.top + 2 : o.top; // roofs overhang the walls that were measured
        if (top + 0.6 > h && inside(o, x, z)) need = Math.max(need, (top + 0.6 - base) / k + base - to.y);
      }
    }
    return Math.min(need, 36);
  }

  return {
    target,
    get mode() { return mode; },
    get extent() { return mode === 'orbit' ? 70 : mode === 'follow' ? lerp(80, 50, started) : 55 * zoom; },
    cycle() {
      mode = MODES[(MODES.indexOf(mode) + 1) % MODES.length];
      orbit.enabled = mode === 'orbit'; started = 1; snap = mode === 'follow';
      if (mode === 'orbit') orbit.target.copy(target);
      return mode;
    },
    recentre() { snap = true; yaw = car.heading; drag = 0; },
    update(dt) {
      if (mode === 'orbit') { orbit.update(); target.copy(orbit.target); return; }
      const gy = surface(car.x, car.z);
      if (started > 0 || Math.abs(car.v) > 0.6) started = Math.min(1, started + dt * 0.55);
      const rate = (r) => (dt > 0 && !snap ? 1 - Math.exp(-r * dt) : 1);
      if (!dragging && Math.abs(car.v) > 1) drag *= 1 - rate(1.6) * (dt > 0 ? 1 : 0);
      if (mode === 'follow') {
        yaw = turn(yaw, car.heading, rate(3.2));
        const a = yaw + drag, fx = Math.cos(a), fz = Math.sin(a), d = 23 * zoom;
        want.set(car.x - fx * d, 12.5 * zoom + gy, car.z - fz * d);
        look.set(car.x + fx * 4.5, 1 + gy, car.z + fz * 4.5);
        const need = clearance(car, want);
        lift += (need - lift) * rate(need > lift ? 6 : 1.4);
        want.y += lift;
        // ease out of the opening street framing once the car first moves
        const k = started * started * (3 - 2 * started);
        want.lerp(pos.set(car.x + heroOffset.x, heroOffset.y, car.z + heroOffset.z), 1 - k);
        look.lerp(pos.set(car.x + heroLead.x, heroLead.y, car.z + heroLead.z), 1 - k);
      } else if (mode === 'iso') {
        want.set(car.x - 27 * zoom, 31 * zoom + gy, car.z + 25 * zoom); look.set(car.x, 0.8 + gy, car.z);
      } else {
        want.set(car.x, 70 * zoom + gy, car.z + 9 * zoom); look.set(car.x, gy, car.z);
      }
      camera.position.lerp(want, rate(7)); target.lerp(look, rate(10));
      camera.lookAt(target);
      snap = false;
    },
  };
}
