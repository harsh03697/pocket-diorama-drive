// Loading card with a bar that moves as each part of the world is really built.
import { css, CARS } from './theme.js';

export function makeLoading({ steps, animate }) {
  css('ui-load', `
  #loading{position:fixed;inset:0;z-index:20;display:grid;place-content:center;justify-items:center;gap:16px;text-align:center;background:radial-gradient(circle at 50% 38%,#9cc7d2,#5d8391 75%);transition:opacity .45s}
  #loading.gone{opacity:0;pointer-events:none}
  #loading .card{width:min(360px,82vw);padding:26px 22px 22px}
  #loading h1{margin:0 0 4px;font-size:25px;line-height:1.05}
  #loading p{margin:0;color:var(--soft);font-size:13px;min-height:18px}
  #loading .road{position:relative;margin:46px 4px 14px;height:14px;border-radius:9px;background:#6d6f78;box-shadow:inset 0 2px 0 #0003}
  #loading .fill{position:absolute;inset:0 auto 0 0;width:0;border-radius:9px;background:var(--paint);transition:width .25s}
  #loading .toy{position:absolute;left:0;bottom:8px;width:58px;height:33px;margin-left:-29px;transition:left .25s}
  `);
  document.body.insertAdjacentHTML('beforeend', `<div id="loading" class="ui" role="progressbar" aria-label="Loading"><div class="card">
    <h1>Pocket Diorama Drive</h1><p></p><div class="road"><div class="fill"></div><div class="toy">${CARS[0].icon}</div></div><p class="pct">0%</p></div></div>`);
  const el = document.querySelector('#loading'), [label, pct] = el.querySelectorAll('p'), fill = el.querySelector('.fill'), toy = el.querySelector('.toy');
  let n = 0;
  // let the browser paint before the next block of building work
  const paint = () => new Promise((done) => { let ran = false; const go = () => { if (!ran) { ran = true; done(); } }; requestAnimationFrame(() => setTimeout(go)); setTimeout(go, 120); });
  return {
    async step(text) {
      const k = Math.min(100, Math.round((n++ / steps) * 100));
      label.textContent = text; pct.textContent = `${k}%`; fill.style.width = toy.style.left = `${k}%`; el.setAttribute('aria-valuenow', k);
      await paint();
    },
    done() {
      fill.style.width = toy.style.left = '100%'; pct.textContent = '100%';
      if (!animate) return el.remove();
      el.classList.add('gone'); setTimeout(() => el.remove(), 500);
    },
    remove: () => el.remove(),
  };
}
