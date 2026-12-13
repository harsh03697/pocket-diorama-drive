// Everything here is a pure function of t (seconds). One cycle = 240 s, t=0 is 10:30.
import * as THREE from 'three/webgpu';
import { positionLocal, normalize, mix, smoothstep, uniform, float } from 'three/tsl';
import { rng, lerp, clamp } from '../core/rng.js';

export const CYCLE = 240;
// The diorama clock lingers on golden hour and moves faster overnight.
const CLOCK = [[0, 10.5], [60, 15.5], [95, 17.5], [118, 19.0], [172, 25.0], [200, 29.0], [216, 31.5], [240, 34.5]];
export function hourAt(t) {
  const x = ((t % CYCLE) + CYCLE) % CYCLE;
  let i = 1; while (CLOCK[i][0] < x) i++;
  const [a, ha] = CLOCK[i - 1], [b, hb] = CLOCK[i];
  return lerp(ha, hb, (x - a) / (b - a)) % 24;
}
export function tAtHour(h) {
  if (h < 10.5) h += 24;
  let i = 1; while (i < CLOCK.length - 1 && CLOCK[i][1] < h) i++;
  const [a, ha] = CLOCK[i - 1], [b, hb] = CLOCK[i];
  return lerp(a, b, (h - ha) / (hb - ha)) % CYCLE;
}

//     h     el  az    sun        I    skyTop     horizon    hemiSky    ground     hI   night exp
const NIGHT = [48, 35, '#5b76a8', 1.35, '#0d1322', '#1f2a47', '#506ca8', '#2b2e3c', 1.7, 1, 1.12];
const DAY = [55, -38, '#fff6e5', 2.9, '#5f9fd6', '#cfe4ee', '#9cc7e8', '#8a7a5c', 1.25, 0, 0.94];
const KEYS = [
  [0, ...NIGHT], [5, ...NIGHT],
  [5.9, 6, 100, '#ff9a80', 0.7, '#3f5388', '#f0a6a0', '#8d86b4', '#4a3c3a', 1.1, 0.55, 1.05],
  [6.8, 14, 80, '#ffc091', 1.9, '#6f93c8', '#f7cbb0', '#b0b8dc', '#6e5a48', 1.1, 0.1, 1.0],
  [8, 38, 20, '#ffedd0', 2.7, '#66a3d6', '#d7e6ea', '#a5c8e4', '#85765a', 1.2, 0, 0.96],
  [10.5, ...DAY], [15.5, ...DAY],
  [16.6, 22, -62, '#ffd49a', 3.0, '#6c97c6', '#f4d2a4', '#a9bcd8', '#8a6a48', 1.05, 0, 0.98],
  [17.6, 13, -72, '#ffb566', 3.2, '#6a83b4', '#ffbd83', '#b4b0d4', '#96704f', 1.35, 0.06, 1.03],
  [18.5, 6, -82, '#ff8a54', 1.7, '#48578c', '#f28d6c', '#8a80ac', '#523c3c', 1.1, 0.45, 1.05],
  [19.1, 20, -30, '#8a7aa0', 0.55, '#1f2a4e', '#54507a', '#5c6298', '#2a2632', 1.3, 0.85, 1.12],
  [20, ...NIGHT], [24, ...NIGHT],
];
const ca = new THREE.Color(), cb = new THREE.Color();
const mixC = (out, a, b, k) => out.copy(ca.set(a)).lerp(cb.set(b), k);

export function makeSky(scene, renderer, lib, { low }) {
  const sun = new THREE.DirectionalLight('#fff', 1);
  sun.castShadow = true;
  const sz = low ? 1024 : 2048;
  sun.shadow.mapSize.set(sz, sz);
  const sc = sun.shadow.camera;
  sc.near = 10; sc.far = 320;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; sun.shadow.radius = 2.5;
  const hemi = new THREE.HemisphereLight('#fff', '#000', 1);
  scene.add(sun, sun.target, hemi);
  scene.fog = new THREE.Fog('#cfe4ee', 140, 520);

  const top = uniform(new THREE.Color()), hor = uniform(new THREE.Color());
  const skyMat = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, fog: false });
  skyMat.colorNode = mix(hor, top, smoothstep(float(0.0), float(0.45), normalize(positionLocal).y));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1500, 24, 16), skyMat);
  dome.renderOrder = -10;
  scene.add(dome);

  const r = rng(7), N = 500;
  const starMat = new THREE.MeshBasicMaterial({ color: '#e8efff', transparent: true, fog: false, depthWrite: false });
  const stars = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.7), starMat, N);
  const m = new THREE.Matrix4();
  for (let i = 0; i < N; i++) {
    const a = r() * Math.PI * 2, y = 0.04 + Math.pow(r(), 1.4) * 0.94, q = Math.sqrt(1 - y * y), s = 0.9 + r() * r() * 2.8;
    m.makeScale(s, s, s).setPosition(Math.cos(a) * q * 1400, y * 1400, Math.sin(a) * q * 1400);
    stars.setMatrixAt(i, m);
  }
  stars.frustumCulled = false;
  scene.add(stars);

  const state = { night: 0, hour: 10.5, golden: 0 };
  function update(t, focus, camera, extent) {
    const h = hourAt(t);
    let i = 1; while (i < KEYS.length - 1 && KEYS[i][0] < h) i++;
    const A = KEYS[i - 1], B = KEYS[i];
    const k = clamp((h - A[0]) / (B[0] - A[0] || 1), 0, 1);
    const num = (j) => lerp(A[j], B[j], k);
    const el = THREE.MathUtils.degToRad(num(1)), az = THREE.MathUtils.degToRad(num(2));
    mixC(sun.color, A[3], B[3], k); sun.intensity = num(4);
    mixC(top.value, A[5], B[5], k); mixC(hor.value, A[6], B[6], k);
    mixC(hemi.color, A[7], B[7], k); mixC(hemi.groundColor, A[8], B[8], k); hemi.intensity = num(9);
    state.night = num(10); state.hour = h;
    renderer.toneMappingExposure = num(11);
    scene.fog.color.copy(hor.value);
    scene.background = null;

    // shadow box follows the view, snapped to texels so edges do not crawl
    const e = extent || 60;
    if (sc.right !== e) { sc.left = sc.bottom = -e; sc.right = sc.top = e; sc.updateProjectionMatrix(); }
    const texel = (e * 2) / sz;
    const fx = Math.round(focus.x / texel) * texel, fz = Math.round(focus.z / texel) * texel;
    sun.target.position.set(fx, 0, fz);
    sun.position.set(fx + Math.cos(el) * Math.sin(az) * 160, Math.sin(el) * 160, fz + Math.cos(el) * Math.cos(az) * 160);
    dome.position.copy(camera.position);
    stars.position.set(camera.position.x, 0, camera.position.z);
    starMat.opacity = clamp((state.night - 0.55) / 0.45, 0, 1);
    stars.visible = starMat.opacity > 0.01;
    lib.setNight(state.night);
    return state;
  }
  return { update, state };
}
