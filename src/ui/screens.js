// Title screen, pause menu, settings and controls.
import { css, CARS, ICONS } from './theme.js';
import { SPECS } from '../vehicles/models.js';

const CONTROLS = [
  ['Drive', '<kbd>W A S D</kbd> or arrows'], ['Horn', '<kbd>Space</kbd> <kbd>H</kbd>'], ['Change vehicle', '<kbd>1</kbd> to <kbd>4</kbd>'],
  ['Change camera', '<kbd>C</kbd>'], ['Look and zoom', 'drag, scroll'], ['Full map and waypoint', '<kbd>M</kbd>'],
  ['Pause the sun', '<kbd>T</kbd>'], ['Mute', '<kbd>V</kbd>'], ['Pause menu', '<kbd>Esc</kbd>'],
];
const select = (key, label, options) => `<label class="row">${label}<select data-key="${key}">${options.map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select></label>`;
const best = (k) => Math.max(...Object.values(SPECS).map((s) => s[k]));
const bar = (label, v) => `<span class="stat"><i>${label}</i><b><em style="width:${Math.round(v * 100)}%"></em></b></span>`;

const STYLE = `
#screens{position:fixed;inset:0;z-index:10;display:none}
#screens.open{display:flex}
#screens.title{align-items:center;justify-content:flex-start;padding-left:max(24px,5vw);background:linear-gradient(90deg,#2a1c1066,#2a1c1000 55%)}
#screens.pause{align-items:center;justify-content:center;background:#241c2299;backdrop-filter:blur(5px)}
#screens .fade{position:absolute;inset:0;background:#2b2220;opacity:0;pointer-events:none}
#screens .panel{position:relative;width:min(420px,calc(100vw - 24px));max-height:calc(100% - 24px);overflow:auto;padding:22px;box-sizing:border-box}
#screens h1{margin:0;font-size:48px;line-height:.92;letter-spacing:-.5px;color:var(--paint);text-shadow:0 3px 0 var(--paint-dk)}
#screens h1 span{display:block;font-size:.5em;color:var(--teal);text-shadow:0 2px 0 #2c6561;letter-spacing:2px;text-transform:uppercase;margin-bottom:4px}
#screens h2{margin:0 0 14px;font-size:24px}
#screens .tag{margin:10px 0 16px;color:var(--soft);font-size:14px}
#screens .stack{display:grid;gap:10px}
#screens .btn{padding:12px;font-size:16px}
#screens .pair{display:grid;grid-template-columns:1fr 1fr;gap:10px}
#screens .primary{background:var(--paint);color:#fff;box-shadow:0 4px 0 var(--paint-dk);font-size:21px;padding:14px}
#screens .garage{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:8px}
#screens .garage button{padding:8px 2px 6px;font-size:11px}
#screens .garage svg{height:34px;margin-bottom:3px}
#screens .garage button.on{background:#ffe1b8;color:var(--ink);box-shadow:0 0 0 3px var(--paint),0 5px 0 var(--paint-dk)}
#screens .about{display:flex;gap:10px;align-items:center;justify-content:space-between;margin:0 2px 16px;font-size:12px;color:var(--soft)}
#screens .stat{display:flex;gap:5px;align-items:center}#screens .stat i{font-style:normal}
#screens .stat b{width:44px;height:7px;border-radius:5px;background:#e6d8bc;overflow:hidden}#screens .stat em{display:block;height:100%;background:var(--teal)}
#screens .row{display:flex;justify-content:space-between;align-items:center;gap:14px;padding:9px 0;border-bottom:2px dotted #dccdae;font-size:14px;font-weight:700}
#screens select{font:inherit;color:inherit;background:var(--paper);border:0;border-radius:10px;padding:7px 8px;box-shadow:0 2px 0 var(--edge);width:170px;max-width:52vw}
#screens input[type=range]{width:170px;max-width:52vw;accent-color:var(--paint)}
#screens input[type=checkbox]{width:22px;height:22px;accent-color:var(--paint)}
#screens dl{margin:0 0 16px;font-size:13px}#screens dl div{display:flex;justify-content:space-between;gap:10px;padding:7px 0;border-bottom:2px dotted #dccdae}
#screens dt{font-weight:700}#screens dd{margin:0;text-align:right}
#screens .note{font-size:12px;color:var(--soft);margin:10px 0 14px}
#screens [data-view]{display:none}#screens [data-view].show{display:block}
@media(max-width:760px){
  #screens.title{align-items:flex-end;justify-content:center;padding:0 0 12px;background:linear-gradient(0deg,#2a1c1066,#2a1c1000 60%)}
  #screens h1{font-size:36px}#screens .panel{padding:18px}#screens .tag{margin:6px 0 12px}
}
@media(max-height:560px){#screens h1{font-size:30px}#screens .tag,#screens .about{display:none}#screens .panel{padding:14px}#screens .btn{padding:9px}}
`;

export function makeScreens({ settings, onPlay, onResume, onTitle, onCar, onSetting, onBlip }) {
  css('ui-screens', STYLE);
  document.body.insertAdjacentHTML('beforeend', `<div id="screens" class="ui" role="dialog" aria-modal="true" aria-label="Game menu"><div class="fade"></div><div class="panel card">
    <div data-view="title">
      <h1><span>Pocket</span>Diorama Drive</h1>
      <p class="tag">A tabletop city, four toy vehicles and nowhere you have to be.</p>
      <div class="garage" role="group" aria-label="Vehicle">${CARS.map((c, i) => `<button data-car="${i}">${c.icon}${c.name}</button>`).join('')}</div>
      <div class="about"></div>
      <div class="stack"><button class="btn primary" data-do="play">Play</button>
      <div class="pair"><button class="btn" data-go="settings">Settings</button><button class="btn" data-go="controls">Controls</button></div></div>
    </div>
    <div data-view="pause">
      <h2>Paused</h2>
      <div class="stack"><button class="btn primary" data-do="resume">Resume</button><button class="btn" data-go="settings">Settings</button>
      <button class="btn" data-go="controls">Controls</button><button class="btn" data-do="title">Back to title</button></div>
    </div>
    <div data-view="settings">
      <h2>Settings</h2>
      ${select('quality', 'Quality', [['high', 'High'], ['low', 'Low (faster)']])}
      <label class="row">Sound volume<input type="range" data-key="volume" min="0" max="1" step="0.05"></label>
      ${select('time', 'Time of day', [['cycle', 'Day and night cycle'], ['morning', 'Morning'], ['midday', 'Midday'], ['golden', 'Golden hour'], ['night', 'Night']])}
      ${select('dayLength', 'Day length', [['short', 'Short (8 minutes)'], ['normal', 'Normal (24 minutes)'], ['long', 'Long (48 minutes)']])}
      ${select('camera', 'Camera', [['follow', 'Follow'], ['chase', 'Close chase'], ['driver', 'Driver'], ['high', 'High chase'], ['iso', 'Isometric'], ['top', 'Top down'], ['orbit', 'Free orbit']])}
      <label class="row">Show frame rate<input type="checkbox" data-key="fps"></label>
      <p class="note">Some quality details take full effect the next time the game loads.</p>
      <div class="stack"><button class="btn primary" data-do="back">Done</button></div>
    </div>
    <div data-view="controls">
      <h2>Controls</h2>
      <dl>${CONTROLS.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
      <p class="note">On a touch screen, steer with the left buttons and use the right ones to go and reverse.</p>
      <div class="stack"><button class="btn primary" data-do="back">Done</button></div>
    </div>
  </div></div>`);
  const root = document.querySelector('#screens'), panel = root.querySelector('.panel'), fade = root.querySelector('.fade');
  let state = null, view = null, from = null, car = 0;

  function show(name) {
    view = name;
    root.querySelectorAll('[data-view]').forEach((v) => v.classList.toggle('show', v.dataset.view === name));
    for (const el of root.querySelectorAll('[data-key]')) el.type === 'checkbox' ? (el.checked = settings[el.dataset.key]) : (el.value = settings[el.dataset.key]);
    panel.scrollTop = 0;
    (name === 'settings' ? root.querySelector('[data-view=settings] select') : root.querySelector(`[data-view=${name}] .primary`))?.focus({ preventScroll: true });
  }
  function open(next) {
    state = next;
    root.className = `ui open ${next}`;
    document.body.classList.toggle('ui-title', next === 'title');
    fade.style.opacity = 0;
    show(next);
  }
  function close() {
    state = view = null;
    document.activeElement?.blur();
    root.className = 'ui';
    document.body.classList.remove('ui-title');
  }
  const back = () => { show(from); root.querySelector(`[data-view=${from}] [data-go]`)?.focus({ preventScroll: true }); };
  const actions = { play: () => { close(); onPlay(); }, resume: () => { close(); onResume(); }, title: onTitle, back };

  root.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    onBlip();
    if (b.dataset.car !== undefined) onCar(+b.dataset.car);
    else if (b.dataset.go) { from = view; show(b.dataset.go); }
    else actions[b.dataset.do]?.();
  });
  const change = (e) => {
    const el = e.target, k = el.dataset.key;
    if (!k) return;
    onSetting(k, el.type === 'checkbox' ? el.checked : el.type === 'range' ? +el.value : el.value);
  };
  root.addEventListener('input', change);

  return {
    get state() { return state; },
    title(underway) { root.querySelector('[data-do=play]').textContent = underway ? 'Continue' : 'Play'; open('title'); },
    pause: () => open('pause'),
    setFade(v) { fade.style.opacity = v; },
    setCar(i) {
      car = i;
      root.querySelectorAll('[data-car]').forEach((b) => b.classList.toggle('on', +b.dataset.car === i));
      const s = SPECS[CARS[i].id];
      root.querySelector('.about').innerHTML = `<span>${CARS[i].blurb}</span>${bar('Speed', s.top / best('top'))}${bar('Turning', s.turn / best('turn'))}`;
    },
    // keys while a menu is up; the game itself does not see them
    key(e) {
      if (e.code === 'Escape') {
        e.preventDefault();
        if (e.repeat) return;
        if (view === 'settings' || view === 'controls') back(); else if (state === 'pause') actions.resume();
      } else if (state === 'title' && view === 'title' && /^Digit[1-4]$/.test(e.code)) onCar(+e.code.slice(5) - 1);
      else if ((e.code === 'ArrowUp' || e.code === 'ArrowDown') && !e.target.matches?.('select,input')) {
        e.preventDefault();
        const list = [...root.querySelectorAll('[data-view].show button')], at = list.indexOf(document.activeElement);
        list[(at + (e.code === 'ArrowDown' ? 1 : -1) + list.length) % list.length]?.focus();
      }
    },
    get car() { return car; },
  };
}
