import { hourAt, CYCLE } from '../sky/daynight.js';

const CSS = `
.hud{position:fixed;z-index:5;background:#f6efdfee;color:#3c3228;border:1px solid #fff9;border-radius:14px;box-shadow:0 6px 0 #0002,0 10px 30px #0003;padding:10px 12px;font-size:12px;user-select:none}
.hud b{font-size:13px}.hud button{font:inherit;color:inherit;background:#fffaf0;border:0;border-radius:9px;padding:6px 10px;box-shadow:0 2px 0 #0003;cursor:pointer}
.hud button.on{background:#e2671f;color:#fff}.hud button:active{transform:translateY(1px)}
#cars{left:14px;bottom:14px;display:flex;gap:6px}#cam{min-width:108px}#time{right:14px;bottom:14px;display:flex;gap:10px;align-items:center}
#time input{width:170px;accent-color:#e2671f}#help{left:14px;top:14px;line-height:1.7;max-width:260px}
kbd{background:#fff;border-radius:5px;padding:0 5px;box-shadow:0 1px 0 #0004;font:inherit}
@media(max-width:760px){#help{display:none}#time{bottom:64px}}`;

export function makeHud({ onCar, onScrub, onPause, onCam, onMute }) {
  document.head.insertAdjacentHTML('beforeend', `<style>${CSS}</style>`);
  const names = ['Pickup', 'Taxi', 'Mini Bus', 'Camper'];
  document.body.insertAdjacentHTML('beforeend', `
    <div class="hud" id="help"><b>Pocket Diorama Drive</b><br><kbd>WASD</kbd> / arrows drive · <kbd>Space</kbd> / <kbd>H</kbd> horn<br><kbd>1</kbd>–<kbd>4</kbd> vehicle · <kbd>C</kbd> camera · <kbd>T</kbd> pause sun<br><kbd>M</kbd> map · <kbd>V</kbd> mute<br>drag to look · scroll to zoom<br><span id="fps"></span></div>
    <div class="hud" id="cars">${names.map((n, i) => `<button data-i="${i}">${i + 1} ${n}</button>`).join('')}</div>
    <div class="hud" id="time"><b id="clock"></b><input id="scrub" type="range" min="0" max="${CYCLE - 0.5}" step="0.5"><button id="pause"></button><button id="cam">Camera: follow</button></div>`);
  const $ = (s) => document.querySelector(s);
  const blur = (e) => e.currentTarget.blur();
  document.querySelectorAll('#cars button').forEach((b) => b.addEventListener('click', (e) => { onCar(+b.dataset.i); blur(e); }));
  $('#scrub').addEventListener('input', (e) => onScrub(+e.target.value));
  $('#scrub').addEventListener('change', blur);
  $('#pause').addEventListener('click', (e) => { onPause(); blur(e); });
  $('#cam').addEventListener('click', (e) => { onCam(); blur(e); });
  let last = '';
  return (t, paused, car, fps, view) => {
    if (view) $('#cam').textContent = `Camera: ${view}`;
    if (fps) $('#fps').textContent = `${fps} fps`;
    const h = hourAt(t), m = Math.floor(h * 60);
    const clock = `${String((m / 60) | 0).padStart(2, '0')}:${String(Math.floor((m % 60) / 5) * 5).padStart(2, '0')}`;
    const key = `${clock}${paused}${car}${view}${Math.round(t * 2)}`;
    if (key === last) return;
    last = key;
    $('#clock').textContent = clock;
    if (document.activeElement !== $('#scrub')) $('#scrub').value = t % CYCLE;
    $('#pause').textContent = paused ? '▶ Play' : '❚❚ Pause';
    document.querySelectorAll('#cars button').forEach((b) => b.classList.toggle('on', +b.dataset.i === car));
  };
}
