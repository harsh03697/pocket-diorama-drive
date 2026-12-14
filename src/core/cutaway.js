// See-through: whatever stands between the camera and the car is dissolved around the sight line,
// so walls, roofs and trees never hide the road you are driving on.
import * as THREE from 'three/webgpu';
import { Fn, uniform, positionWorld, screenCoordinate, bool, float, vec2, fract, dot, clamp, length } from 'three/tsl';

const eye = uniform(new THREE.Vector3()), car = uniform(new THREE.Vector3()), radius = uniform(0);

const keep = Fn(() => {
  const ray = car.sub(eye), k = dot(positionWorld.sub(eye), ray).div(dot(ray, ray));
  const off = length(positionWorld.sub(eye.add(ray.mul(clamp(k, 0, 1)))));
  const fromCar = float(1).sub(k).mul(length(ray)); // metres in front of the car, towards the camera
  const dither = fract(float(52.9829189).mul(fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715)))));
  return off.add(dither.mul(1.6)).lessThan(radius).and(fromCar.greaterThan(4)).and(k.greaterThan(-0.2)).and(positionWorld.y.greaterThan(car.y.add(1.1))).not();
});

export function applyCutaway(scene, lib) {
  // the ground and the roads must never open up, even where a slope rises behind the car
  const skip = new Set([lib.m.ground, lib.m.asphalt, lib.m.paving]);
  const node = keep();
  scene.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material;
    if (skip.has(m) || m.transparent || m.isMeshBasicMaterial || m.isNodeMaterial || m.maskNode) return;
    m.maskNode = node;
    m.maskShadowNode = bool(true); // cut walls still cast their shadows
  });
}

export function setCutaway(camera, x, y, z, r) {
  eye.value.copy(camera.position); car.value.set(x, y, z); radius.value = r;
}
