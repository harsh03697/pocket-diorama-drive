// North-up map: a corner minimap that follows the car, and a full map (M or click).
import { ROADS, RAIL, HALF } from '../world/layout.js';

const SCALE = 3; // pixels per metre in the pre-painted sheet
const PLACES = [['Town Square', -80, 34], ['Lantern Alley', 94, -131], ['Trailer Park', -90, 108], ['Scrubland Crossing', 128, 130], ['Meadow', -20, 80], ['Pine Woods', -140, -90]];

function paintSheet(solids, trees) {
  const c = document.createElement('canvas'); c.width = c.height = HALF * 2 * SCALE;
  const g = c.getContext('2d');
  g.setTransform(SCALE, 0, 0, SCALE, HALF * SCALE, HALF * SCALE);
  g.fillStyle = '#a9bc6a'; g.fillRect(-HALF, -HALF, HALF * 2, HALF * 2);
  g.fillStyle = '#dcbf8a'; g.beginPath(); g.moveTo(75, 30); g.quadraticCurveTo(130, -5, 200, 10); g.lineTo(200, 200); g.lineTo(90, 200); g.quadraticCurveTo(62, 95, 75, 30); g.fill();
  g.fillStyle = '#c2a06c'; g.beginPath(); g.ellipse(-89, 106, 24, 19, 0, 0, 7); g.fill();
  g.fillStyle = '#5f8a4a';
  for (const t of trees) { g.beginPath(); g.arc(t.x, t.z, Math.max(1.1, t.r * 1.5), 0, 7); g.fill(); }
  const stroke = (p, width, color, dash = []) => {
    g.strokeStyle = color; g.lineWidth = width; g.lineCap = 'round'; g.lineJoin = 'round'; g.setLineDash(dash);
    g.beginPath(); p.samples.forEach((s, i) => (i ? g.lineTo(s.x, s.z) : g.moveTo(s.x, s.z))); g.stroke(); g.setLineDash([]);
  };
  for (const p of ROADS) stroke(p, p.width + 2.4, '#efe6cd');
  for (const p of ROADS) stroke(p, p.width, p.kind === 'paved' ? '#6d6f78' : '#b4824f');
  stroke(RAIL, 9, '#8a7a68'); stroke(RAIL, 6, '#3c3a40', [1.4, 2.2]);
  g.fillStyle = '#7a4f3d';
  for (const o of solids.all) {
    if (o.r !== undefined || o.top < 2.6 || o.hw * o.hd < 0.35) continue;
    g.save(); g.translate(o.x, o.z); g.rotate(Math.atan2(o.s, o.c)); g.fillRect(-o.hw, -o.hd, o.hw * 2, o.hd * 2); g.restore();
  }
  return c;
}

export function makeMap(solids, trees) {
  const sheet = paintSheet(solids, trees);
  document.head.insertAdjacentHTML('beforeend', `<style>
  #mini{position:fixed;z-index:6;top:14px;right:14px;width:210px;height:210px;border-radius:18px;border:4px solid #f6efdf;box-shadow:0 6px 0 #0002,0 10px 30px #0004;cursor:pointer;background:#a9bc6a}
  #full{position:fixed;z-index:8;inset:0;display:none;place-items:center;background:#1c1a22aa}
  #full.open{display:grid}
  #full canvas{width:min(86vw,86vh);height:min(86vw,86vh);border-radius:20px;border:6px solid #f6efdf;box-shadow:0 20px 60px #0008}
  @media(max-width:760px){#mini{width:130px;height:130px}}</style>`);
  document.body.insertAdjacentHTML('beforeend', '<canvas id="mini" width="420" height="420" title="Open map (M)"></canvas><div id="full"><canvas width="1200" height="1200"></canvas></div>');
  const mini = document.querySelector('#mini'), full = document.querySelector('#full'), big = full.querySelector('canvas');
  const mg = mini.getContext('2d'), bg = big.getContext('2d');
  const toggle = (open = !full.classList.contains('open')) => full.classList.toggle('open', open);
  mini.addEventListener('click', () => toggle(true));
  full.addEventListener('click', () => toggle(false));

  function marks(g, unit, live) {
    const dot = (x, z, r, color) => { g.fillStyle = color; g.beginPath(); g.arc(x, z, r * unit, 0, 7); g.fill(); };
    for (const [x, z] of live.sheep) dot(x, z, 2.6, '#fffaf0');
    for (const b of live.traffic) dot(b.x, b.z, 5, '#2f6fb0');
    for (const [x, z] of live.train) if (Math.abs(x) <= HALF) dot(x, z, 6, '#e66a1f');
    g.save(); g.translate(live.x, live.z); g.rotate(live.heading); g.scale(unit, unit);
    g.fillStyle = '#e8432f'; g.strokeStyle = '#fff'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(14, 0); g.lineTo(-9, 9); g.lineTo(-4, 0); g.lineTo(-9, -9); g.closePath(); g.stroke(); g.fill(); g.restore();
  }
  let last = 0;
  return {
    toggle,
    get open() { return full.classList.contains('open'); },
    draw(live) {
      const now = performance.now();
      if (now - last < 66) return;
      last = now;
      const span = 170, k = 420 / span;
      const cx = Math.max(-HALF + span / 2, Math.min(HALF - span / 2, live.x)), cz = Math.max(-HALF + span / 2, Math.min(HALF - span / 2, live.z));
      mg.setTransform(1, 0, 0, 1, 0, 0);
      mg.drawImage(sheet, (cx - span / 2 + HALF) * SCALE, (cz - span / 2 + HALF) * SCALE, span * SCALE, span * SCALE, 0, 0, 420, 420);
      mg.setTransform(k, 0, 0, k, 210 - cx * k, 210 - cz * k);
      marks(mg, 1.4 / k, live);
      mg.setTransform(1, 0, 0, 1, 0, 0);
      mg.fillStyle = '#3c3228'; mg.font = '700 30px system-ui,sans-serif'; mg.textAlign = 'center'; mg.fillText('N', 210, 38);
      if (!full.classList.contains('open')) return;
      const s = 1200 / (HALF * 2);
      bg.setTransform(1, 0, 0, 1, 0, 0); bg.drawImage(sheet, 0, 0, 1200, 1200);
      bg.setTransform(s, 0, 0, s, 600, 600);
      marks(bg, 1.7 / s, live);
      bg.setTransform(1, 0, 0, 1, 0, 0);
      bg.font = '800 26px system-ui,sans-serif'; bg.textAlign = 'center'; bg.lineWidth = 7; bg.strokeStyle = '#fbf6e8'; bg.fillStyle = '#3c3228';
      for (const [name, x, z] of PLACES) { bg.strokeText(name, 600 + x * s, 600 + z * s); bg.fillText(name, 600 + x * s, 600 + z * s); }
      bg.textAlign = 'left'; bg.strokeText('N ↑     M / Esc closes', 24, 1176); bg.fillText('N ↑     M / Esc closes', 24, 1176);
    },
  };
}
