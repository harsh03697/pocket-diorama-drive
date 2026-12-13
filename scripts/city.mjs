// Quick look at camera presets:  node scripts/city.mjs "downtown:cam=downtown" ...   (DIST=path/to/index.html, T=seconds of day cycle)
import { launch, open } from './browser.mjs';
const { browser, url, close } = await launch();
for (const arg of process.argv.slice(2)) {
  const [name, q] = arg.split(':');
  const { page, logs } = await open(browser, url, `${q}&hud=0&still&webgl`, 1280, 800);
  await page.evaluate(() => window.__diorama.render());
  await page.screenshot({ path: `/tmp/${name}.png` });
  console.log(name, JSON.stringify(await page.evaluate(() => window.__diorama.stats())), logs.filter((l) => !/GPU stall|queueSerial/.test(l)).slice(0, 4));
  await page.close();
}
await close();
