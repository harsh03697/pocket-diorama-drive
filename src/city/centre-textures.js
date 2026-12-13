// Canvas textures for Central Ward and the Bazaar: tiling facades with their night-window maps,
// and one atlas of billboards, shop signs, awning stripes and the clock face.
import * as THREE from 'three/webgpu';
import { texture, uniform } from 'three/tsl';
import { rng } from '../core/rng.js';

const JP = '"Hiragino Maru Gothic ProN","Yu Gothic","Meiryo","Noto Sans CJK JP",sans-serif';
const EN = '"Avenir Next","Trebuchet MS","DejaVu Sans",sans-serif';

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, repeat = true) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const rect = (g, col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
const WARM = ['#ffd08a', '#ffc070', '#ffe2ac', '#ffb865', '#fff0cc'];
const COOL = ['#cfe4ff', '#e8f2ff', '#ffe9c4', '#b9d6f5'];

// A facade sheet is COLS bays x ROWS floors, so one repeat covers many windows.
export const COLS = 8, ROWS = 8;
const CELL = 96;

function sheet(seed, { cols = COLS, rows = ROWS, cw = CELL, ch = CELL, lit = 0.42, lights = WARM }, paint) {
  const [c, g] = canvas(cols * cw, rows * ch), [e, l] = canvas(cols * cw, rows * ch);
  const r = rng(seed);
  rect(l, '#000', 0, 0, e.width, e.height);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    g.save(); l.save(); g.translate(i * cw, j * ch); l.translate(i * cw, j * ch);
    // a window pane: painted dark by day, and sometimes lit at night
    const pane = (x, y, w, h, day = '#3a4c5c') => {
      rect(g, day, x, y, w, h);
      g.fillStyle = 'rgba(190,220,235,.28)';
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * 0.75, y); g.lineTo(x, y + h * 0.65); g.fill();
      if (r() < 0.3) rect(g, r.pick(['#d8c8a8', '#b9c6c2', '#c99a86']), x, y, w, h * r.range(0.2, 0.55)); // blinds
      if (r() < lit) {
        rect(l, r.pick(lights), x, y, w, h);
        if (r() < 0.5) rect(l, 'rgba(0,0,0,.45)', x, y, w, h * r.range(0.2, 0.5));
        if (r() < 0.4) rect(l, 'rgba(60,30,10,.5)', x + r() * w * 0.5, y + h * 0.6, w * 0.3, h * 0.4);
      }
    };
    const bar = (col, x, y, w, h) => { rect(g, col, x, y, w, h); rect(l, '#000', x, y, w, h); };
    paint(g, l, pane, bar, r, i, j, cw, ch);
    g.restore(); l.restore();
  }
  return { map: tex(c), glow: tex(e) };
}

export function makeFacades() {
  return {
    // brick walk-up: paired sash windows, pale stone lintel and sill
    brick: sheet(11, {}, (g, l, pane, bar, r) => {
      rect(g, '#cfc9c2', 0, 0, 96, 96);
      for (let y = 0; y < 96; y += 8) for (let x = -12; x < 96; x += 24) {
        const v = 212 + r() * 43 | 0;
        rect(g, `rgb(${v},${v - 5},${v - 9})`, x + ((y / 8) % 2) * 12 + 1, y + 1, 22, 6);
      }
      bar('#f7f1e4', 20, 14, 56, 8);
      bar('#f7f1e4', 23, 22, 50, 54);
      pane(27, 26, 19, 46); pane(50, 26, 19, 46);
      bar('#f7f1e4', 27, 47, 42, 4);
      bar('#e4dccb', 17, 76, 62, 7);
      bar('rgba(0,0,0,.22)', 20, 83, 56, 4);
    }),
    // curtain wall: tall panes, thin mullions, a spandrel band per floor
    glass: sheet(12, { lit: 0.34, lights: COOL }, (g, l, pane, bar, r, i, j) => {
      const gr = g.createLinearGradient(0, 0, 96, 96);
      gr.addColorStop(0, '#a9cbdc'); gr.addColorStop(1, '#6d93ab');
      for (let k = 0; k < 2; k++) {
        pane(k * 48, 0, 48, 74, (i + j + k) % 5 === 0 ? '#86aabe' : gr);
      }
      bar('#dfe8ec', 0, 0, 3, 96); bar('#dfe8ec', 47, 0, 3, 74);
      bar('#54707f', 0, 74, 96, 22);
      bar('#e8eef0', 0, 72, 96, 4); bar('#e8eef0', 0, 93, 96, 3);
    }),
    // art deco: fluted piers, narrow windows, chevron spandrels
    deco: sheet(13, {}, (g, l, pane, bar) => {
      rect(g, '#e9e2d2', 0, 0, 96, 96);
      bar('#f8f3e6', 0, 0, 16, 96); bar('#f8f3e6', 80, 0, 16, 96);
      for (const x of [4, 10, 84, 90]) bar('#c9bfa8', x, 0, 2, 96);
      bar('#b7ab92', 16, 0, 64, 96);
      pane(20, 6, 26, 62); pane(50, 6, 26, 62);
      bar('#eee6d3', 46, 0, 4, 72);
      bar('#5f7a74', 20, 72, 56, 20);
      g.strokeStyle = '#d9b25a'; g.lineWidth = 3;
      for (const dy of [76, 84]) { g.beginPath(); g.moveTo(22, dy + 6); g.lineTo(48, dy); g.lineTo(74, dy + 6); g.stroke(); }
    }),
    // painted apartments: shutters, small balconies, flower boxes
    flats: sheet(14, {}, (g, l, pane, bar, r, i, j) => {
      rect(g, '#f1eee8', 0, 0, 96, 96);
      for (let k = 0; k < 60; k++) rect(g, `rgba(120,100,80,${r() * 0.07})`, r() * 96, r() * 96, 3 + r() * 8, 2 + r() * 4);
      bar('#fbfaf6', 26, 18, 44, 58);
      pane(30, 22, 36, 52);
      bar('#fbfaf6', 46, 22, 4, 52);
      for (const x of [13, 71]) { bar('#6f8f86', x, 20, 12, 54); for (let y = 24; y < 72; y += 7) bar('rgba(0,0,0,.2)', x + 1, y, 10, 2); }
      if ((i + j) % 3 === 0) { // balcony rail
        bar('#4a4e55', 12, 62, 72, 4); for (let x = 14; x < 84; x += 7) bar('#4a4e55', x, 64, 2, 20); bar('#d8d2c6', 8, 82, 80, 6);
      } else {
        bar('#ddd6c6', 22, 76, 52, 5);
        if (r() < 0.45) { bar('#a8603c', 30, 70, 36, 7); for (let k = 0; k < 9; k++) bar(r.pick(['#5c8a42', '#d9584a', '#48713c']), 30 + k * 4, 63 + r() * 6, 5, 7); }
      }
      bar('#dcd5c8', 0, 92, 96, 4);
    }),
    // bazaar shophouse: arched timber windows with louvred shutters
    bazaar: sheet(15, { lit: 0.55 }, (g, l, pane, bar, r) => {
      rect(g, '#f3ece0', 0, 0, 96, 96);
      for (let k = 0; k < 90; k++) rect(g, `rgba(140,100,70,${r() * 0.1})`, r() * 96, r() * 96, 2 + r() * 14, 2 + r() * 5);
      g.fillStyle = '#8a5a3c'; g.beginPath(); g.arc(48, 34, 22, Math.PI, 0); g.fill();
      bar('#8a5a3c', 26, 34, 44, 44);
      pane(30, 34, 36, 40);
      g.fillStyle = '#54707a'; g.beginPath(); g.arc(48, 34, 17, Math.PI, 0); g.fill();
      bar('#8a5a3c', 46, 18, 4, 58);
      const sh = r.pick(['#3f7f72', '#a8503c', '#39648a', '#8a6a34']);
      for (const x of [10, 72]) { bar(sh, x, 32, 14, 46); for (let y = 36; y < 76; y += 6) bar('rgba(0,0,0,.25)', x + 2, y, 10, 2); }
      bar('#c9b394', 6, 80, 84, 7); bar('rgba(0,0,0,.2)', 8, 87, 80, 4);
    }),
    // ground floor: display windows, door, stocked shelves (all lit after dark)
    shop: sheet(16, { cols: 8, rows: 1, cw: 128, ch: 128, lit: 0 }, (g, l, pane, bar, r, i) => {
      rect(g, '#efe9dd', 0, 0, 128, 128);
      bar('#3b4650', 6, 12, 116, 108);
      const door = i % 3 === 1;
      const glow = r.pick(['#ffd79a', '#ffe6bd', '#ffc47c', '#e6f0ff']);
      const gr = g.createLinearGradient(0, 16, 0, 116);
      gr.addColorStop(0, '#7f8f96'); gr.addColorStop(1, '#4c4640');
      rect(g, gr, 10, 16, 108, 100); rect(l, glow, 10, 16, 108, 100);
      for (let y = 0; y < 3; y++) {
        const sy = 52 + y * 26;
        bar('#6b4c34', 12, sy, 104, 4);
        for (let x = 14; x < 108; x += 11 + r() * 7) {
          const h = 8 + r() * 12;
          rect(g, r.pick(['#d9584a', '#4f9a74', '#e8b23f', '#4a76a8', '#efe6d2', '#9a6aa8']), x, sy - h, 9, h);
          rect(l, 'rgba(70,40,20,.65)', x, sy - h, 9, h);
        }
      }
      if (door) { bar('#e4ded0', 40, 30, 48, 90); rect(g, '#5d7078', 46, 36, 36, 62); rect(l, glow, 46, 36, 36, 62); bar('#8d9196', 76, 70, 4, 16); }
      else bar('#3b4650', 62, 16, 4, 100);
      g.fillStyle = 'rgba(220,240,250,.16)'; g.beginPath(); g.moveTo(14, 16); g.lineTo(60, 16); g.lineTo(20, 116); g.lineTo(10, 116); g.fill();
      bar('#8b8176', 0, 120, 128, 8);
    }),
  };
}

// ---- signs atlas --------------------------------------------------------------
export function makeSigns() {
  const S = 2048, [c, g] = canvas(S, S), rects = {};
  let cx = 0, cy = 0, rowH = 0;
  const slot = (name, w, h, paint) => {
    if (cx + w > S) { cx = 0; cy += rowH + 4; rowH = 0; }
    g.save(); g.translate(cx, cy); g.beginPath(); g.rect(0, 0, w, h); g.clip(); paint(w, h); g.restore();
    rects[name] = [cx / S, 1 - (cy + h) / S, w / S, h / S];
    cx += w + 4; rowH = Math.max(rowH, h);
  };
  const text = (s, x, y, size, col, font = EN, maxW) => {
    g.fillStyle = col; g.font = `900 ${size}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y, maxW);
  };
  const frame = (col, lw, w, h) => { g.strokeStyle = col; g.lineWidth = lw; g.strokeRect(lw / 2, lw / 2, w - lw, h - lw); };
  const disc = (col, x, y, r) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };

  [['SORA COLA', 'ひやっと爽快', '#c8372e', '#fff4dc'], ['MOUNT TEA', '山のお茶', '#2f6b52', '#f4e9b8'], ['HOSHI AIR', '空の旅へ', '#2b5c9a', '#ffffff'], ['NEKO BANK', 'ねこ銀行', '#f2b526', '#2a2320'],
    ['KUMO SOFT', 'ふわふわ', '#7a4f9c', '#ffe6f2'], ['RAMEN KING', '麺の王様', '#1f2630', '#ffb03a'], ['BIKE DAYS', '自転車日和', '#e8702f', '#fff7e8'], ['PICO RADIO', '89.4 FM', '#178a8f', '#fdf3d0']].forEach(([a, b, bg, fg], i) => slot('bill' + i, 508, 224, (w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    disc('rgba(255,255,255,.16)', w - 70, 50, 110); disc('rgba(0,0,0,.12)', 40, h, 90);
    disc(fg, 76, 100, 46); disc(bg, 90, 88, 30);
    text(a, w / 2 + 50, 88, 62, fg, EN, 340); text(b, w / 2 + 50, 164, 42, fg, JP, 340);
    frame('#f4f1e8', 12, w, h);
  }));
  [['喫茶 こはる', '#5a3b28', '#f6e3bd'], ['BOOKS', '#27503f', '#f2ecd8'], ['パン屋', '#e9d3a0', '#6b3a1c'], ['FLOWERS', '#c9688a', '#fff5f0'], ['薬局', '#2e7d5b', '#ffffff'], ['NOODLES', '#b33a2c', '#ffe7b0'], ['時計店', '#22344f', '#e8d48a'], ['TOY BOX', '#f0b42a', '#35261c'],
    ['RECORDS', '#20232a', '#ff9a5c'], ['お茶', '#4c7a3a', '#f7f2dc'], ['CAMERA', '#e8e4da', '#27313d'], ['寿司', '#1d3a5f', '#ffffff'], ['BARBER', '#f2efe8', '#b0322c'], ['雑貨', '#7a5a8c', '#f8ecd8'], ['BAKERY', '#8a5a35', '#fbeac4'], ['酒', '#8c2a24', '#f6e6c0']].forEach(([t, bg, fg], i) => slot('shop' + i, 336, 84, (w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h); frame(fg, 5, w, h); text(t, w / 2, h / 2 + 3, 48, fg, JP, w - 30);
  }));
  ['茶', '麺', '米', '香辛料', '布', '金物', '提灯', '果物'].forEach((t, i) => slot('tall' + i, 96, 288, (w, h) => {
    const [bg, fg] = [['#a92f27', '#fbe8c0'], ['#efe3c6', '#3a2414'], ['#24405e', '#f2e9d0'], ['#3f6b45', '#f6efd4']][i % 4];
    g.fillStyle = bg; g.fillRect(0, 0, w, h); frame(fg, 5, w, h);
    const n = t.length, step = Math.min(84, (h - 40) / n);
    [...t].forEach((ch, k) => text(ch, w / 2, h / 2 + (k - (n - 1) / 2) * step, Math.min(70, step - 8), fg, JP));
  }));
  // awning cloth: valance scallops are painted by the alternating stripes
  [['#c9473d', '#f6eedb'], ['#2f7f9c', '#f6eedb'], ['#d99a2b', '#fff3d6'], ['#4f8a5b', '#f1ecd9'], ['#7a5a9c', '#f3e8f2'], ['#d9663a', '#ffe9c9']].forEach(([a, b], i) => slot('awn' + i, 256, 64, (w, h) => {
    for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? b : a; g.fillRect(k * 32, 0, 32, h); }
    g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(0, h - 10, w, 10);
  }));
  slot('clock', 256, 256, (w) => {
    g.fillStyle = '#3b4a52'; g.fillRect(0, 0, w, w); disc('#b9954a', 128, 128, 126); disc('#fbf4de', 128, 128, 112);
    g.strokeStyle = '#2a2622'; g.lineCap = 'round';
    for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; g.lineWidth = i % 3 ? 5 : 11; g.beginPath(); g.moveTo(128 + Math.cos(a) * 88, 128 + Math.sin(a) * 88); g.lineTo(128 + Math.cos(a) * 103, 128 + Math.sin(a) * 103); g.stroke(); }
    for (const [a, len, lw] of [[-2.62, 56, 12], [-0.52, 82, 8]]) { g.lineWidth = lw; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(a) * len, 128 + Math.sin(a) * len); g.stroke(); }
    disc('#b9954a', 128, 128, 10);
  });
  slot('market', 768, 144, (w, h) => { g.fillStyle = '#7c2f26'; g.fillRect(0, 0, w, h); frame('#e8c872', 10, w, h); text('中央市場  GRAND BAZAAR', w / 2, h / 2 + 3, 62, '#fbe9bd', JP, w - 50); });
  slot('parking', 128, 128, (w) => { g.fillStyle = '#2b62a8'; g.fillRect(0, 0, w, w); frame('#fff', 8, w, w); text('P', 64, 70, 96, '#fff'); });
  return { texture: tex(c, false), rects };
}

// One set of materials, registered on the shared lib so the Builder can merge into them.
export function makeCentreMaterials(lib) {
  const facades = makeFacades(), signs = makeSigns();
  const glowing = [];
  // The glow goes through emissiveNode: the atlas materials share one texture for map and emissiveMap,
  // and a stock material here would reuse their compiled shader and glow with its daytime colours.
  const add = (name, glow, o, day, night) => {
    const m = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, ...o });
    const level = uniform(day);
    m.emissiveNode = texture(glow).rgb.mul(level);
    lib.m[name] = m; glowing.push([level, day, night]);
  };
  for (const [k, { map, glow }] of Object.entries(facades)) {
    add('ct_' + k, glow, { map, roughness: k === 'glass' ? 0.55 : 0.82 }, 0.02, k === 'shop' ? 1.05 : 1.2);
  }
  add('ct_sign', signs.texture, { map: signs.texture }, 0.06, 0.75);
  add('ct_cloth', signs.texture, { map: signs.texture, side: THREE.DoubleSide }, 0.02, 0.16);
  const setNight = (n) => { for (const [level, day, night] of glowing) level.value = day + (night - day) * n; };
  return { rects: signs.rects, setNight };
}
