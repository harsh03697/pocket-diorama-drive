// In-game overlay: speedometer, clock, vehicle and action buttons, district toast and a help hint.
import { hourAt, CYCLE } from '../sky/daynight.js';
import { DISTRICTS } from '../world/layout.js';
import { css, CARS, ICONS } from './theme.js';

const ARC = 2 * Math.PI * 42 * 0.75; // three quarters of the dial
const STYLE = `
.hud{position:fixed;z-index:5;font-size:12px}
.ui-title .hud,.ui-title .touch{display:none!important}
#corner{left:14px;top:14px;display:flex;flex-direction:column;align-items:flex-start;gap:10px}
#corner .bar{display:flex;gap:8px}
#menu{width:40px;height:40px;padding:9px}
#clockbtn{display:flex;align-items:center;gap:7px;height:40px;padding:0 13px 0 10px;font-size:17px!important;font-variant-numeric:tabular-nums}
#clockbtn span{width:22px;height:22px}
#time{display:none;gap:10px;align-items:center;padding:9px 10px}#time.open{display:flex}
#time input{width:150px;accent-color:var(--paint)}#pause{width:32px;height:30px;padding:6px}
#help{padding:9px 12px;max-width:250px;line-height:1.9}
#help button{background:none;box-shadow:none;padding:0;display:flex;align-items:center;gap:6px;width:100%;justify-content:space-between;font-size:12px}
#help button span{width:14px;height:14px}#help div{display:none}#help.open div{display:block}
#fps{padding:4px 9px;font-weight:700;border-radius:10px}#fps[hidden]{display:none}
#speedo{left:14px;bottom:14px;width:128px;height:128px;border-radius:50%;pointer-events:none}
#speedo svg{position:absolute;inset:6px;width:calc(100% - 12px);height:calc(100% - 12px);transform:rotate(135deg)}
#speedo b{position:absolute;left:0;right:0;top:29%;text-align:center;font-size:36px;line-height:1;font-variant-numeric:tabular-nums}
#speedo small{position:absolute;left:0;right:0;top:59%;text-align:center;color:var(--soft);font-weight:700}
#speedo i{position:absolute;left:50%;bottom:8%;translate:-50%;font-style:normal;font-weight:800;color:#fff;background:var(--teal);border-radius:7px;padding:0 8px}
#cars{left:50%;bottom:14px;translate:-50%;display:flex;gap:8px;padding:8px}
#cars button{position:relative;width:74px;padding:5px 2px 4px;font-size:11px}
#cars svg{height:28px}#cars button.on svg{filter:drop-shadow(0 0 2px #fff) drop-shadow(0 0 1px #fff)}
#cars u{position:absolute;left:6px;top:3px;text-decoration:none;font-size:10px;opacity:.6}
#actions{right:14px;bottom:14px;display:flex;gap:8px}
#actions button{height:46px;min-width:46px;padding:11px;display:flex;align-items:center;gap:8px}
#actions button>span{width:24px;height:24px}
#cam{min-width:118px!important}#cam em{font-style:normal;text-transform:capitalize;font-size:13px}
#toast{left:50%;top:18px;translate:-50% 0;z-index:6;text-align:center;padding:9px 26px 11px;pointer-events:none;opacity:0;transform:translateY(-14px);transition:opacity .35s,transform .35s;white-space:nowrap}
#toast.show{opacity:1;transform:none}
#toast small{display:block;font-size:10px;letter-spacing:2px;text-transform:uppercase;color:var(--paint);font-weight:800}
#toast b{font-size:20px}
@media(max-width:1000px){#cars button{width:58px;font-size:0}#cars button svg{height:30px}#cam{min-width:46px!important}#cam em{display:none}}
@media(max-width:760px){
  .hud{font-size:11px}#corner{left:10px;top:10px}#help{max-width:200px}#time input{width:100px}
  #speedo{left:10px;bottom:10px;width:88px;height:88px}#speedo b{font-size:25px}
  #cars{left:10px;translate:none;bottom:108px;gap:6px;padding:6px}#cars button{width:44px;height:38px;padding:3px}#cars button svg{height:26px}#cars u{display:none}
  #actions{right:10px;bottom:10px}
  #toast{top:154px;padding:7px 18px 8px}#toast b{font-size:17px}
}
/* thumbs take the bottom corners, so the dial moves to the middle and buttons move up */
.touch-ui #speedo{left:50%;translate:-50%;bottom:12px}
.touch-ui #cars{bottom:150px}.touch-ui #actions{bottom:110px}.touch-ui #help{display:none}
@media(max-width:760px){
  .touch-ui #speedo{width:84px;height:84px}
  .touch-ui #cars{bottom:108px;left:8px;gap:4px;padding:5px}.touch-ui #cars button{width:42px}
  .touch-ui #actions{right:8px;bottom:111px;gap:5px}.touch-ui #actions button{min-width:40px;height:44px;padding:8px}
}
/* a phone on its side: keep the middle of the picture clear */
@media(max-height:520px){
  .hud{font-size:11px}#speedo,.touch-ui #speedo{width:84px;height:84px;bottom:10px}#speedo b{font-size:24px}
  #cars,.touch-ui #cars{left:50%;translate:-50%;top:10px;bottom:auto;gap:5px;padding:5px}#cars button,.touch-ui #cars button{width:44px;height:36px;padding:3px;font-size:0}#cars svg{height:26px}#cars u{display:none}
  #toast{top:68px;padding:5px 16px 6px}#toast b{font-size:16px}#help div{display:none!important}#help{display:none}
}
`;

export function makeHud({ settings, touch, onCar, onScrub, onPause, onCam, onHorn, onMap, onMenu, onHelp }) {
  css('ui-hud', STYLE);
  document.body.classList.toggle('touch-ui', touch);
  const dial = (color, extra) => `<circle cx="50" cy="50" r="42" fill="none" stroke="${color}" stroke-width="9" stroke-linecap="round" ${extra}/>`;
  document.body.insertAdjacentHTML('beforeend', `
    <div class="ui hud" id="corner">
      <div class="bar"><button id="menu" title="Menu (Esc)" aria-label="Menu">${ICONS.menu}</button>
        <button id="clockbtn" title="Change the time"><span id="sky"></span><b id="clock"></b></button></div>
      <div class="card" id="time"><button id="pause" aria-label="Pause or run the sun"></button><input id="scrub" type="range" min="0" max="${CYCLE - 0.5}" step="0.5" aria-label="Time of day"></div>
      <div class="card" id="help"><button id="helpbtn">How to drive<span></span></button><div>
        <kbd>WASD</kbd> or arrows drive<br><kbd>Space</kbd> horn · <kbd>C</kbd> camera<br><kbd>M</kbd> map · <kbd>Esc</kbd> menu<br>drag to look, scroll to zoom</div></div>
      <div class="card" id="fps" hidden></div>
    </div>
    <div class="ui hud card" id="speedo"><svg viewBox="0 0 100 100">${dial('#e6d8bc', `stroke-dasharray="${ARC} 999"`)}${dial('#e2671f', 'id="needle" stroke-dasharray="0 999"')}</svg><b>0</b><small>km/h</small><i>P</i></div>
    <div class="ui hud card" id="cars">${CARS.map((c, i) => `<button data-i="${i}" title="${c.name} (${i + 1})" aria-label="${c.name}"><u>${i + 1}</u>${c.icon}${c.name}</button>`).join('')}</div>
    <div class="ui hud" id="actions">
      <button id="horn" title="Horn (Space)" aria-label="Horn"><span>${ICONS.horn}</span></button>
      <button id="mapbtn" title="Map (M)" aria-label="Map"><span>${ICONS.map}</span></button>
      <button id="cam" title="Camera (C)" aria-label="Camera"><span>${ICONS.camera}</span><em></em></button>
    </div>
    <div class="ui hud card" id="toast" role="status"><small></small><b></b></div>`);
  const $ = (s) => document.querySelector(s);
  // drop focus after a click so Space keeps meaning horn
  const tap = (sel, fn) => $(sel).addEventListener('click', (e) => { fn(); e.currentTarget.blur(); });
  document.querySelectorAll('#cars button').forEach((b) => b.addEventListener('click', () => { onCar(+b.dataset.i); b.blur(); }));
  tap('#menu', onMenu); tap('#horn', onHorn); tap('#mapbtn', onMap); tap('#cam', onCam); tap('#pause', onPause);
  tap('#clockbtn', () => $('#time').classList.toggle('open'));
  const help = (open) => { $('#help').classList.toggle('open', open); $('#helpbtn span').innerHTML = open ? ICONS.up : ICONS.down; };
  tap('#helpbtn', () => { const open = !$('#help').classList.contains('open'); help(open); onHelp(open); });
  help(settings.help && innerWidth > 760);
  $('#scrub').addEventListener('input', (e) => onScrub(+e.target.value));
  $('#scrub').addEventListener('change', (e) => e.target.blur());

  let timer = 0, where = null;
  function toast(title, kicker = 'Now entering') {
    $('#toast small').textContent = kicker; $('#toast b').textContent = title;
    $('#toast').classList.add('show');
    clearTimeout(timer); timer = setTimeout(() => $('#toast').classList.remove('show'), 2800);
  }
  // only write to the page when a value changes
  const seen = {};
  const put = (key, value, fn) => { if (seen[key] !== value) { seen[key] = value; fn(value); } };

  return {
    toast,
    update({ t, paused, car, fps, view, speed, x, z }) {
      const hour = hourAt(t), m = Math.floor(hour * 60);
      put('clock', `${String((m / 60) | 0).padStart(2, '0')}:${String(Math.floor((m % 60) / 5) * 5).padStart(2, '0')}`, (v) => ($('#clock').textContent = v));
      put('sky', hour > 6 && hour < 18.6 ? 'sun' : 'moon', (v) => ($('#sky').innerHTML = ICONS[v]));
      put('paused', paused, (v) => ($('#pause').innerHTML = v ? ICONS.play : ICONS.pause));
      if (document.activeElement !== $('#scrub')) put('scrub', Math.round(t * 2) / 2, (v) => ($('#scrub').value = v % CYCLE));
      put('car', car, (v) => document.querySelectorAll('#cars button').forEach((b) => b.classList.toggle('on', +b.dataset.i === v)));
      put('view', view, (v) => ($('#cam em').textContent = v));
      const kmh = Math.round(Math.abs(speed) * 3.6);
      put('kmh', kmh, (v) => { $('#speedo b').textContent = v; $('#needle').setAttribute('stroke-dasharray', `${Math.min(1, v / 68) * ARC} 999`); $('#needle').style.opacity = v ? 1 : 0; });
      put('gear', speed < -0.3 ? 'R' : kmh ? 'D' : 'P', (v) => ($('#speedo i').textContent = v));
      put('fps', settings.fps && fps ? `${fps} fps` : '', (v) => { $('#fps').textContent = v; $('#fps').hidden = !v; });
      const d = DISTRICTS.find((a) => x >= a.x0 && x <= a.x1 && z >= a.z0 && z <= a.z1);
      if (d && d.id !== where) { where = d.id; toast(d.name); }
      // forget a district only once well clear of it, so driving its edge does not repeat the toast
      else if (!d && where) { const a = DISTRICTS.find((q) => q.id === where); if (x < a.x0 - 14 || x > a.x1 + 14 || z < a.z0 - 14 || z > a.z1 + 14) where = null; }
    },
  };
}
