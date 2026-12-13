// Ram things with every vehicle and make sure nothing is ever driven through.
import { launch, open } from './browser.mjs';
const { browser, url, close } = await launch();
const { page, logs } = await open(browser, url, 'still&webgl&q=low', 480, 300);
const ev = (f, a) => page.evaluate(f, a);
const run = (s) => ev((s) => window.__diorama.advance(s), s);
const st = () => ev(() => window.__diorama.state());
const blocked = await ev(() => window.__diorama.blockedRoads());
console.log('static things in driving lanes:', blocked.length, JSON.stringify(blocked.slice(0, 14)));
const TARGETS = [ // name, start x, z, heading
  ['electro store', -76, 1, Math.PI / 2], ['photo shop', -92, -13, 0], ['house', -43, -2, -Math.PI / 2], ['street furniture', -60, 2, 1.2],
  ['ramen corner', 84, -97, -Math.PI / 2], ['parked bus', 62, -3.2, Math.PI], ['trailer', -76, 125, -Math.PI / 2], ['mobile home', -93, 104, -Math.PI / 2],
  ['pine woods', -120, -60, Math.PI], ['rocks', 150, 130, 0.4], ['tunnel portal', 150, -58, 0],
];
let worstAll = 0;
for (const [key, car] of [['Digit1', 'pickup'], ['Digit2', 'taxi'], ['Digit3', 'bus'], ['Digit4', 'camper']]) {
  await page.keyboard.press(key);
  for (const [name, x, z, h] of TARGETS) {
    await ev(([x, z, h]) => window.__diorama.teleport(x, z, h), [x, z, h]);
    await run(0.02);
    await page.keyboard.down('KeyW'); const a = await run(2.2);
    await page.keyboard.down('KeyD'); const b = await run(1.2); await page.keyboard.up('KeyD');
    await page.keyboard.up('KeyW');
    const worst = Math.max(a, b); worstAll = Math.max(worstAll, worst);
    if (worst > 0.25) console.log('OVERLAP', car, name, worst.toFixed(2));
  }
}
console.log('deepest overlap after any step while ramming (m):', worstAll.toFixed(3));
// sit in the lane: traffic has to queue, not drive through
await page.keyboard.press('Digit1');
await ev(() => window.__diorama.teleport(20, -2.3, 0));
let through = 0;
for (let i = 0; i < 90; i++) {
  await run(1);
  through += await ev(() => { const d = window.__diorama, t = d.traffic(), s = d.state(); const me = { x: s.x, z: s.z, hw: 2.55, hd: 1.04, c: Math.cos(s.heading), s: Math.sin(s.heading) };
    return t.filter((a, j) => d.overlaps(a, t.filter((_, k) => k !== j).concat(me))).length; });
}
console.log('traffic overlaps over 90 s with the car parked in its lane:', through, JSON.stringify((await ev(() => window.__diorama.traffic())).map((b) => [Math.round(b.x), Math.round(b.z)])));
// the train: stand on the crossing and wait
await ev(() => window.__diorama.teleport(70, 0, 0));
let hit = 0, shoved = 0;
for (let i = 0; i < 160; i++) { const before = await st(); hit = Math.max(hit, await run(0.25)); const after = await st(); if (Math.hypot(after.x - before.x, after.z - before.z) > 0.5) shoved++; }
console.log('train: deepest overlap', hit.toFixed(3), 'samples where it shoved the car:', shoved);
const noise = logs.filter((l) => !/GPU stall|queueSerial/.test(l));
await close();
// the train check allows one train step (0.22 m), since the train moves after the car is solved
const ok = !blocked.length && worstAll <= 0.25 && !through && hit <= 0.25 && !noise.length;
console.log(ok ? 'collision checks passed' : 'collision checks FAILED', noise);
process.exit(ok ? 0 : 1);
