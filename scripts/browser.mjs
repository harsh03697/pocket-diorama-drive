// Serves dist/index.html and drives a headless Chromium.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';

export async function launch({ webgpu = false } = {}) {
  const html = readFileSync(process.env.DIST || new URL('../dist/index.html', import.meta.url));
  const server = createServer((req, res) => {
    if (req.url.startsWith('/favicon')) { res.writeHead(204).end(); return; }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(html);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const args = ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'];
  if (webgpu) args.push('--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader');
  const system = ['/usr/bin/google-chrome'].find(existsSync);
  const browser = await chromium.launch({ args, headless: !process.env.HEADED, ...(process.env.CHROME_PATH || system ? { executablePath: process.env.CHROME_PATH || system } : {}) });
  return { browser, url: `http://127.0.0.1:${server.address().port}/`, close: async () => { await browser.close(); server.close(); } };
}

export async function open(browser, url, query = '', width = 1600, height = 1000) {
  const page = await browser.newPage({ viewport: { width, height } });
  const logs = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') logs.push(`[${m.type()}] ${m.text()}`); });
  page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}\n${e.stack}`));
  page.setDefaultTimeout(240000);
  await page.goto(`${url}?${query}`);
  await page.waitForFunction(() => window.__diorama?.ready, null, { timeout: 240000 }).catch((e) => { console.log(logs.join('\n')); throw e; });
  return { page, logs };
}
