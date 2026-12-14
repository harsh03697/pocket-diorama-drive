// Visual captures, console gate, determinism, behaviour and performance checks.
//   npm run verify            (HEADED=1 on a machine with a GPU for a real frame-time gate)
import { launch, open } from './browser.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const out = new URL('../screenshots/', import.meta.url).pathname;
mkdirSync(out, { recursive: true });
const SHOTS = [
  ['day-town', 't=0&cam=town'], ['day-meadow', 't=0&cam=meadow'], ['day-train', 't=0&cam=train'],
  ['golden-hero', 't=95&cam=hero'], ['night-alley', 't=165&cam=alley'], ['night-town', 't=165&cam=town'],
];
const report = { shots: {}, behaviour: {}, console: [], failures: [] };
const fail = (m) => report.failures.push(m);
// ignored: the screenshot's own readback notice, and driver chatter that only a GPU-less machine prints
const noise = /GPU stall due to ReadPixels|GL_CLOSE_PATH_NV.*queueSerial/;
const noGpu = /No available adapters|WebGPU is not available, running under WebGL2/;
const collect = (name, logs) => logs.filter((l) => !noise.test(l)).forEach((l) => report.console.push(`${name}: ${l}`));

const { browser, url, close } = await launch();

for (const [name, q] of SHOTS) {
  const { page, logs } = await open(browser, url, `${q}&hud=0&still&webgl`);
  await page.evaluate(() => window.__diorama.render());
  await page.screenshot({ path: `${out}${name}.png` });
  report.shots[name] = await page.evaluate(() => window.__diorama.stats());
  collect(name, logs); await page.close();
  console.log('captured', name, report.shots[name]);
}

// same ?t must give the same pixels on two separate loads
const hashes = [];
for (let i = 0; i < 2; i++) {
  const { page, logs } = await open(browser, url, 't=42&cam=train&hud=0&still&webgl', 800, 500);
  await page.evaluate(() => window.__diorama.render());
  hashes.push(createHash('sha1').update(await page.screenshot()).digest('hex'));
  collect('determinism', logs); await page.close();
}
report.behaviour.deterministic = hashes[0] === hashes[1];

// behaviour, driven through real key events and fixed time steps
{
  const { page, logs } = await open(browser, url, 'still&webgl&q=low', 640, 400);
  const run = (s) => page.evaluate((s) => window.__diorama.advance(s), s);
  const state = () => page.evaluate(() => window.__diorama.state());
  const b = report.behaviour;
  const a0 = await state();
  await page.keyboard.down('KeyW'); await run(3); await page.keyboard.up('KeyW');
  const a1 = await state();
  b.drivesForward = a1.x - a0.x > 8;
  b.clockRuns = a1.t > a0.t && a1.day > a0.day && a1.day - a0.day < (a1.t - a0.t) / 3; // the sun runs slower than the world
  await page.keyboard.down('KeyW'); await page.keyboard.down('KeyD'); await run(0.7); await page.keyboard.up('KeyD'); await page.keyboard.up('KeyW');
  b.steersRight = (await state()).heading > 0.2;
  for (const [key, car] of [['Digit2', 'taxi'], ['Digit3', 'bus'], ['Digit4', 'camper'], ['Digit1', 'pickup']]) {
    await page.keyboard.press(key); await run(0.1);
    b[`switch_${car}`] = (await state()).car === car;
  }
  await page.keyboard.press('KeyT');
  const p0 = (await state()).day; await run(1); b.pauseHoldsTime = (await state()).day === p0;
  await page.keyboard.press('KeyC'); const modes = [(await state()).mode];
  for (let i = 0; i < 6; i++) { await page.keyboard.press('KeyC'); modes.push((await state()).mode); }
  b.cameraCycles = modes.join() === 'chase,driver,high,iso,top,orbit,follow';
  // sheep: park beside a flock and honk
  const flock = (await state()).sheep.slice(9, 20);
  const cx = flock.reduce((s, p) => s + p[0], 0) / flock.length, cz = flock.reduce((s, p) => s + p[1], 0) / flock.length;
  await page.evaluate(([x, z]) => window.__diorama.teleport(x - 13, z), [cx, cz]);
  const before = (await state()).sheep;
  await page.keyboard.press('Space'); await run(1.2);
  const after = (await state()).sheep;
  b.hornScattersSheep = before.filter((p, i) => Math.hypot(after[i][0] - p[0], after[i][1] - p[1]) > 1).length >= 3;
  // solid buildings: drive hard into the electro store from the road
  await page.evaluate(() => window.__diorama.teleport(-76, 1, Math.PI / 2));
  await page.keyboard.down('KeyW'); await run(4); await page.keyboard.up('KeyW');
  b.buildingsAreSolid = (await state()).z < 10;
  await page.evaluate(() => window.__diorama.teleport(0, 80, 0));
  await run(0.5);
  collect('behaviour', logs); await page.close();
}

// WebGPU path (headless uses the software adapter; skipped if none is offered)
await close();
{
  const g = await launch({ webgpu: true });
  const { page, logs } = await open(g.browser, g.url, 't=165&cam=town&hud=0&still', 1280, 800);
  report.webgpuBackend = await page.evaluate(() => window.__diorama.backend);
  if (report.webgpuBackend === 'webgpu') {
    const data = await page.evaluate(() => window.__diorama.capture());
    writeFileSync(`${out}webgpu-night-town.png`, Buffer.from(data.split(',')[1], 'base64'));
  }
  collect('webgpu', logs); await g.close();
}

// frame time: only meaningful on real hardware
{
  const g = await launch();
  const { page, logs } = await open(g.browser, g.url, 'cam=town', 1600, 1000);
  const gpu = await page.evaluate(() => { const gl = document.createElement('canvas').getContext('webgl2'); const e = gl?.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'unknown'; });
  await page.waitForTimeout(12000);
  const ft = await page.evaluate(() => window.__diorama.frameTimes.slice(3));
  const avg = ft.reduce((a, b) => a + b, 0) / Math.max(1, ft.length);
  const software = /swiftshader|llvmpipe|software/i.test(gpu);
  report.performance = { gpu, frames: ft.length, averageMs: Math.round(avg * 10) / 10, gate: software ? 'NOT MEASURED (software renderer)' : avg <= 16.7 ? 'pass' : 'FAIL' };
  if (!software && avg > 16.7) fail(`average frame ${avg.toFixed(1)} ms > 16.7 ms`);
  collect('performance', software ? logs.filter((l) => !noGpu.test(l)) : logs); await g.close();
}

for (const [k, v] of Object.entries(report.behaviour)) if (!v) fail(`behaviour: ${k}`);
if (report.console.length) fail(`${report.console.length} console errors or warnings`);
writeFileSync(`${out}report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
process.exit(report.failures.length ? 1 : 0);
