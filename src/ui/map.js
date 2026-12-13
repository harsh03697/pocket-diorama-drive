// North-up map: a corner minimap that follows the car, and a full map (M or click) where a waypoint can be dropped.
import { ROADS, RAIL, HALF, DISTRICTS, BRIDGES, HILL, RIVER, sampleAt, hillAt, carveAt } from '../world/layout.js';
import { css, ICONS } from './theme.js';

const SCALE = 3; // pixels per metre in the pre-painted sheet
const PLACES = [['Meadow', -20, 80], ['Pine Woods', -150, -80], ['Scrubland Crossing', 130, 140]];
const TINT = { square: '#f0a54a', alley: '#e0604a', trailer: '#c58ad0', downtown: '#5f86c4', bazaar: '#e58a3c', foundry: '#8d8a92', orchard: '#63a56a', quay: '#3fa0a8', lookout: '#c9a36a' };

// ground, hill shading, river and gorge, sampled every two metres
function paintLand() {
  const N = HALF, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d'), img = g.createImageData(N, N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i * 2 - HALF + 1, z = j * 2 - HALF + 1, cut = carveAt(x, z), h = hillAt(x, z);
    const scrub = x > 75 && x < 205 && z > 15 && z < 195;
    let rgb = scrub ? [220, 191, 138] : [169, 188, 106];
    if (h > 0.2) {
      // light from the north-west, with a contour line every four metres
      const lit = Math.max(-26, Math.min(26, (hillAt(x + 3, z + 3) - hillAt(x - 3, z - 3)) * 24));
      const k = Math.min(1, h / HILL.h);
      rgb = [rgb[0] + 22 * k + lit, rgb[1] - 8 * k + lit, rgb[2] + 4 * k + lit * 0.6];
      if (Math.floor(h / 4) !== Math.floor(hillAt(x + 2, z + 2) / 4)) rgb = [150, 140, 84];
    }
    if (cut < -0.3) {
      const wet = cut < RIVER.water && z > RIVER.z(x) - RIVER.half - RIVER.bank;
      rgb = wet ? [96, 164, 190] : cut < -5 ? [126, 100, 82] : cut < -2.5 ? [166, 132, 100] : [205, 178, 128];
    }
    img.data.set([...rgb, 255], (j * N + i) * 4);
  }
  g.putImageData(img, 0, 0);
  return c;
}

function paintSheet(solids, trees) {
  const c = document.createElement('canvas'); c.width = c.height = HALF * 2 * SCALE;
  const g = c.getContext('2d');
  g.drawImage(paintLand(), 0, 0, c.width, c.height);
  g.setTransform(SCALE, 0, 0, SCALE, HALF * SCALE, HALF * SCALE);
  for (const d of DISTRICTS) {
    g.beginPath(); g.roundRect(d.x0, d.z0, d.x1 - d.x0, d.z1 - d.z0, 9);
    g.fillStyle = TINT[d.id] ?? '#e0b060'; g.globalAlpha = 0.34; g.fill();
    g.globalAlpha = 0.85; g.strokeStyle = TINT[d.id] ?? '#e0b060'; g.lineWidth = 1.6; g.stroke(); g.globalAlpha = 1;
  }
  g.fillStyle = '#5f8a4a';
  for (const t of trees) { g.beginPath(); g.arc(t.x, t.z, Math.max(1.1, t.r * 1.5), 0, 7); g.fill(); }
  const stroke = (pts, width, color, dash = [], cap = 'round') => {
    g.strokeStyle = color; g.lineWidth = width; g.lineCap = cap; g.lineJoin = 'round'; g.setLineDash(dash);
    g.beginPath(); pts.forEach((s, i) => (i ? g.lineTo(s.x, s.z) : g.moveTo(s.x, s.z))); g.stroke(); g.setLineDash([]);
  };
  for (const p of ROADS) stroke(p.samples, p.width + 2.4, '#f6eed6');
  for (const p of ROADS) stroke(p.samples, p.width, p.kind === 'paved' ? '#6d6f78' : '#b4824f');
  // bridge decks with dark parapets either side
  for (const b of BRIDGES) {
    const pts = [];
    for (let s = b.s0 - 3; s <= b.s1 + 3; s += 1.5) pts.push(sampleAt(b.road, s).pos.clone());
    stroke(pts, b.road.width + 6, '#4a3626', [], 'butt');
    stroke(pts, b.road.width + 2.6, '#f6eed6', [], 'butt');
    stroke(pts, b.road.width - 0.6, b.road.kind === 'paved' ? '#8b8d96' : '#c59563', [], 'butt');
  }
  stroke(RAIL.samples, 9, '#8a7a68'); stroke(RAIL.samples, 6, '#3c3a40', [1.4, 2.2]);
  g.fillStyle = '#7a4f3d';
  for (const o of solids.all) {
    if (o.r !== undefined || o.top < 2.6 || o.hw * o.hd < 0.35) continue;
    g.save(); g.translate(o.x, o.z); g.rotate(Math.atan2(o.s, o.c)); g.fillRect(-o.hw, -o.hd, o.hw * 2, o.hd * 2); g.restore();
  }
  return c;
}

const STYLE = `
#mini{position:fixed;z-index:6;top:14px;right:14px;width:210px;height:210px;border-radius:22px;border:4px solid #f8f1e1;box-shadow:0 5px 0 #cdb995,0 12px 28px #2a1c1044;cursor:pointer;background:#a9bc6a}
#wp{position:fixed;z-index:6;top:237px;right:14px;display:none;align-items:center;gap:8px;padding:5px 6px 5px 12px;font-size:12px;font-weight:800;font-variant-numeric:tabular-nums}
#wp.on{display:flex}#wp button{width:24px;height:24px;padding:4px}
#full{position:fixed;z-index:8;inset:0;display:none;place-content:center;justify-items:center;gap:12px;background:#241c22b8}
#full.open{display:grid}
#full canvas{border-radius:20px;border:6px solid #f8f1e1;box-shadow:0 20px 60px #0008;cursor:crosshair;touch-action:manipulation}
#full .head{display:flex;gap:10px;align-items:center;justify-content:space-between;padding:8px 8px 8px 16px;font-size:13px;width:min(520px,92vw);box-sizing:border-box}
#full .head b{font-size:17px}#full .head span{color:var(--soft);flex:1}#full .head button{width:34px;height:34px;padding:8px;flex:none}
.ui-title #mini,.ui-title #wp{display:none}
@media(max-height:520px){#mini{width:116px;height:116px;top:10px;right:10px;border-radius:16px}#wp{top:138px;right:10px}}
@media(max-width:760px){#mini{width:128px;height:128px;top:10px;right:10px;border-radius:16px}#wp{top:150px;right:10px}#full .head span{font-size:11px}}
`;

export function makeMap(solids, trees, { onArrive = () => {} } = {}) {
  const sheet = paintSheet(solids, trees);
  css('ui-map', STYLE);
  document.body.insertAdjacentHTML('beforeend', `<canvas id="mini" width="420" height="420" title="Open map (M)"></canvas>
    <div class="ui card" id="wp"><span></span><button aria-label="Clear waypoint">${ICONS.close}</button></div>
    <div id="full" class="ui"><div class="head card"><b>Map</b><span>Tap to drop a waypoint, tap it again to remove</span><button aria-label="Close map">${ICONS.close}</button></div><canvas></canvas></div>`);
  const $ = (s) => document.querySelector(s);
  const mini = $('#mini'), full = $('#full'), big = full.querySelector('canvas'), chip = $('#wp');
  const mg = mini.getContext('2d'), bg = big.getContext('2d');
  let way = null, live = null, last = 0;
  const isOpen = () => full.classList.contains('open');

  function setWaypoint(p) { way = p; chip.classList.toggle('on', !!p); last = 0; if (live) render(); }
  function toggle(open = !isOpen()) {
    full.classList.toggle('open', open);
    if (open && live) render();
  }
  mini.addEventListener('click', () => toggle(true));
  full.addEventListener('click', (e) => { if (e.target === full || e.target.closest('.head button')) toggle(false); });
  chip.querySelector('button').addEventListener('click', (e) => { setWaypoint(null); e.currentTarget.blur(); });
  big.addEventListener('click', (e) => {
    const r = big.getBoundingClientRect(), side = big.clientWidth;
    const x = ((e.clientX - r.left - big.clientLeft) / side) * HALF * 2 - HALF, z = ((e.clientY - r.top - big.clientTop) / side) * HALF * 2 - HALF;
    const near = way && (Math.hypot(way.x - x, way.z - z) / (HALF * 2)) * side < 16;
    setWaypoint(near ? null : { x, z });
  });

  function marks(g, unit) {
    const dot = (x, z, r, color) => { g.fillStyle = color; g.beginPath(); g.arc(x, z, r * unit, 0, 7); g.fill(); };
    for (const [x, z] of live.sheep) dot(x, z, 2.6, '#fffaf0');
    for (const b of live.traffic) dot(b.x, b.z, 4.5, '#2f6fb0');
    for (const [x, z] of live.train) if (Math.abs(x) <= HALF) dot(x, z, 5.5, '#e66a1f');
    g.save(); g.translate(live.x, live.z); g.rotate(live.heading); g.scale(unit, unit);
    g.fillStyle = '#e8432f'; g.strokeStyle = '#fff'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(14, 0); g.lineTo(-9, 9); g.lineTo(-4, 0); g.lineTo(-9, -9); g.closePath(); g.stroke(); g.fill(); g.restore();
  }
  // a pin in screen pixels with its point on (x, y)
  function pin(g, x, y, r) {
    g.fillStyle = '#e2671f'; g.strokeStyle = '#fff'; g.lineWidth = r * 0.32;
    g.beginPath(); g.moveTo(x, y); g.arc(x, y - r * 2, r, Math.PI * 0.8, Math.PI * 2.2); g.closePath(); g.stroke(); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y - r * 2, r * 0.38, 0, 7); g.fill();
  }
  function text(g, label, x, y, size, color = '#3c3228') {
    g.font = `800 ${size}px ui-rounded,system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = size * 0.3; g.lineJoin = 'round'; g.strokeStyle = '#fbf6e8'; g.fillStyle = color;
    g.strokeText(label, x, y); g.fillText(label, x, y);
  }

  function render() {
    const span = 190, k = 420 / span;
    const cx = Math.max(-HALF + span / 2, Math.min(HALF - span / 2, live.x)), cz = Math.max(-HALF + span / 2, Math.min(HALF - span / 2, live.z));
    mg.setTransform(1, 0, 0, 1, 0, 0);
    mg.drawImage(sheet, (cx - span / 2 + HALF) * SCALE, (cz - span / 2 + HALF) * SCALE, span * SCALE, span * SCALE, 0, 0, 420, 420);
    mg.setTransform(k, 0, 0, k, 210 - cx * k, 210 - cz * k);
    marks(mg, 1.4 / k);
    mg.setTransform(1, 0, 0, 1, 0, 0);
    text(mg, 'N', 210, 30, 30);
    if (way) {
      const dx = 210 + (way.x - cx) * k, dz = 210 + (way.z - cz) * k, edge = 178;
      const off = Math.max(Math.abs(dx - 210), Math.abs(dz - 210)) / edge;
      if (off <= 1) pin(mg, dx, dz, 16);
      else {
        // off the map: an arrow on the rim pointing the way
        mg.save(); mg.translate(210 + (dx - 210) / off, 210 + (dz - 210) / off); mg.rotate(Math.atan2(dz - 210, dx - 210));
        mg.fillStyle = '#e2671f'; mg.strokeStyle = '#fff'; mg.lineWidth = 5;
        mg.beginPath(); mg.moveTo(24, 0); mg.lineTo(-12, 19); mg.lineTo(-12, -19); mg.closePath(); mg.stroke(); mg.fill(); mg.restore();
      }
      chip.querySelector('span').textContent = `Waypoint ${Math.round(Math.hypot(way.x - live.x, way.z - live.z))} m`;
    }
    if (!isOpen()) return;
    const side = Math.floor(Math.min(innerWidth * 0.94, innerHeight - 100)) - 12, dpr = Math.min(devicePixelRatio, 2), W = Math.round(side * dpr);
    if (big.width !== W) { big.width = big.height = W; big.style.width = big.style.height = `${side}px`; }
    const s = W / (HALF * 2), at = (v) => W / 2 + v * s;
    bg.setTransform(1, 0, 0, 1, 0, 0); bg.drawImage(sheet, 0, 0, W, W);
    bg.setTransform(s, 0, 0, s, W / 2, W / 2);
    marks(bg, Math.max(1, side / 520) / s);
    bg.setTransform(1, 0, 0, 1, 0, 0);
    const size = Math.max(8.5, Math.min(15, side * 0.018)) * dpr;
    for (const d of DISTRICTS) text(bg, d.name, Math.max(at(d.x0), Math.min(at(d.x1), at((d.x0 + d.x1) / 2))), at(d.id === 'foundry' ? d.z1 - 8 : (d.z0 + d.z1) / 2), size);
    for (const [name, x, z] of PLACES) text(bg, name, at(x), at(z), size * 0.8, '#5d5240');
    text(bg, 'River', at(-120), at(RIVER.z(-120)), size * 0.8, '#245d74');
    text(bg, 'Gorge', at(233), at(60), size * 0.8, '#5a3f30');
    text(bg, 'N', W / 2, size * 1.2, size * 1.2);
    if (way) pin(bg, at(way.x), at(way.z), 8 * dpr);
  }

  return {
    toggle, setWaypoint,
    get open() { return isOpen(); },
    get waypoint() { return way; },
    draw(next) {
      live = next;
      if (way && Math.hypot(way.x - live.x, way.z - live.z) < 9) { setWaypoint(null); onArrive(); }
      const now = performance.now();
      if (now - last < 66) return;
      last = now;
      render();
    },
  };
}
