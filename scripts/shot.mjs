// quick screenshot: node scripts/shot.mjs "<query>" out.png [width height]
import { launch, open } from './browser.mjs';
const [q, out, w = 1280, h = 800] = process.argv.slice(2);
const { browser, url, close } = await launch();
const { page, logs } = await open(browser, url, q, +w, +h);
await page.screenshot({ path: out });
console.log(await page.evaluate(() => ({ ...window.__diorama.stats(), backend: window.__diorama.backend })));
if (logs.length) console.log(logs.join('\n'));
await close();
