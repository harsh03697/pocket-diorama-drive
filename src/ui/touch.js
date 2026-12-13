// Steering and pedal buttons for touch screens. Each button tracks its own finger.
import { css, ICONS } from './theme.js';

export function makeTouch() {
  const held = { up: false, down: false, left: false, right: false };
  css('ui-touch', `
  .touch{position:fixed;z-index:5;bottom:14px;display:flex;gap:8px;touch-action:none}
  .touch button{width:66px;height:80px;padding:17px;background:#f8f1e1e6;touch-action:none;-webkit-touch-callout:none}
  .touch button.held{background:var(--paint);color:#fff;transform:translateY(2px);box-shadow:0 1px 0 var(--paint-dk)}
  #steer{left:10px}#pedals{right:10px;align-items:flex-end}#pedals [data-k=down]{height:66px}#pedals [data-k=up]{height:88px}
  @media(min-width:761px){.touch button{width:92px;height:92px;padding:24px}#pedals [data-k=down]{height:80px}#pedals [data-k=up]{height:104px}}`);
  const b = (k, icon, label) => `<button data-k="${k}" aria-label="${label}">${ICONS[icon]}</button>`;
  document.body.insertAdjacentHTML('beforeend', `<div class="ui touch" id="steer">${b('left', 'left', 'Steer left')}${b('right', 'right', 'Steer right')}</div>
    <div class="ui touch" id="pedals">${b('down', 'down', 'Brake and reverse')}${b('up', 'up', 'Accelerate')}</div>`);
  const buttons = [...document.querySelectorAll('.touch button')];
  for (const el of buttons) {
    const set = (on) => { held[el.dataset.k] = on; el.classList.toggle('held', on); };
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); el.setPointerCapture(e.pointerId); set(true); });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(type, () => set(false));
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  return { held, release() { for (const el of buttons) { held[el.dataset.k] = false; el.classList.remove('held'); } } };
}
