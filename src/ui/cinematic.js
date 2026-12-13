// Slow camera for the title screen: circle the chosen toy, then drift over a few corners of the diorama.
import { surface } from '../world/layout.js';

const SHOTS = [
  null, // the car
  { from: [-285, 80, -80], to: [-245, 70, -95], look: [-180, 6, -200], extent: 120 },
  { from: [-130, 48, 300], to: [-85, 44, 305], look: [-40, -2, 225], extent: 90 },
  { from: [120, 70, -130], to: [140, 62, -105], look: [222, 14, -215], extent: 90 },
  { from: [-30, 58, -135], to: [-5, 52, -125], look: [62, 4, -222], extent: 85 },
];
const HOLD = 13, FADE = 0.7;

export function makeCinematic(camera, target, car, spawn) {
  let shot = 0, age = 0;
  return {
    restart() { shot = 0; age = 0; },
    // returns the shadow extent and how dark the cut between shots should be
    update(dt) {
      age += dt;
      if (age > HOLD) { age = 0; shot = (shot + 1) % SHOTS.length; }
      const fade = Math.max(0, shot || age > FADE ? 1 - age / FADE : 0, 1 - (HOLD - age) / FADE);
      const s = SHOTS[shot];
      if (!s) {
        // on the opening street the camera stays low; anywhere else it rises clear of roofs
        const home = Math.hypot(car.x - spawn.x, car.z - spawn.z) < 4;
        const a = car.heading + 0.42 * Math.sin(age * 0.17 - 0.9), d = home ? 17 : 21, h = home ? 6.5 : 19, gy = surface(car.x, car.z);
        camera.position.set(car.x - Math.cos(a) * d, gy + h, car.z - Math.sin(a) * d);
        target.set(car.x + Math.cos(car.heading) * 2, gy + 1.2, car.z + Math.sin(car.heading) * 2);
      } else {
        const k = age / HOLD;
        camera.position.set(...s.from.map((v, i) => v + (s.to[i] - v) * k));
        target.set(...s.look);
      }
      camera.lookAt(target);
      return { extent: s ? s.extent : 45, fade };
    },
  };
}
