import { launch, open } from './browser.mjs';
const { browser, url, close } = await launch();
for (const spec of process.argv.slice(2)) {
  const [name, q] = spec.split(':');
  const { page, logs } = await open(browser, url, q + '&hud=0&still&webgl', 1280, 800);
  await page.screenshot({ path: `/tmp/${name}.png` });
  console.log(name, JSON.stringify(await page.evaluate(() => window.__diorama.stats())));
  logs.filter((l) => !l.includes('GPU stall')).forEach((l) => console.log(l));
  await page.close();
}
await close();
