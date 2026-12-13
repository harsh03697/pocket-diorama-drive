// Every texture is painted here at load time. No image files anywhere.
import * as THREE from 'three/webgpu';
import { rng } from './rng.js';

const JP = '"Hiragino Maru Gothic ProN","Yu Gothic","Meiryo","Noto Sans CJK JP",sans-serif';
const EN = '"Avenir Next","Trebuchet MS","DejaVu Sans",sans-serif';

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function toTex(c, repeat) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function speckle(g, w, h, n, alpha, r, size = 3) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = r() < 0.5 ? `rgba(0,0,0,${r() * alpha})` : `rgba(255,255,255,${r() * alpha})`;
    g.fillRect(r() * w, r() * h, 1 + r() * size, 1 + r() * size);
  }
}

// Tiling surfaces are near-white so vertex colour sets the hue.
function tile(size, paint, seed) {
  const [c, g] = canvas(size, size); const r = rng(seed);
  g.fillStyle = '#eee'; g.fillRect(0, 0, size, size);
  paint(g, size, r);
  return toTex(c, true);
}

export function makeTiles() {
  return {
    brick: tile(256, (g, s, r) => {
      g.fillStyle = '#c9c2b8'; g.fillRect(0, 0, s, s);
      const bh = s / 8, bw = s / 4;
      for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) {
        const v = 200 + r() * 55 | 0;
        g.fillStyle = `rgb(${v},${v - 6},${v - 10})`;
        g.fillRect(x * bw + (y % 2) * bw / 2 + 2, y * bh + 2, bw - 4, bh - 4);
      }
      speckle(g, s, s, 900, 0.14, r);
    }, 2),
    siding: tile(128, (g, s, r) => {
      for (let y = 0; y < s; y += 16) {
        g.fillStyle = '#fafafa'; g.fillRect(0, y, s, 11);
        g.fillStyle = '#c9ccd0'; g.fillRect(0, y + 13, s, 3);
      }
      speckle(g, s, s, 250, 0.06, r);
    }, 3),
    corrug: tile(128, (g, s, r) => {
      for (let x = 0; x < s; x += 16) {
        const gr = g.createLinearGradient(x, 0, x + 16, 0);
        gr.addColorStop(0, '#fff'); gr.addColorStop(0.6, '#d6d8da'); gr.addColorStop(0.75, '#9a9ea4'); gr.addColorStop(1, '#f2f2f2');
        g.fillStyle = gr; g.fillRect(x, 0, 16, s);
      }
      speckle(g, s, s, 400, 0.1, r);
    }, 4),
    wood: tile(256, (g, s, r) => {
      for (let y = 0; y < s; y += 32) {
        const v = 205 + r() * 45 | 0; g.fillStyle = `rgb(${v},${v - 8},${v - 18})`; g.fillRect(0, y, s, 32);
        g.fillStyle = 'rgba(60,30,10,.35)'; g.fillRect(0, y, s, 2); g.fillRect(r() * s, y, 2, 32);
        for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(90,50,20,.13)'; g.fillRect(r() * s, y + r() * 30, 20 + r() * 60, 1.5); }
      }
    }, 5),
    rooftile: tile(256, (g, s, r) => {
      for (let x = 0; x < s; x += 32) {
        const gr = g.createLinearGradient(x, 0, x + 32, 0);
        gr.addColorStop(0, '#8d8d8d'); gr.addColorStop(0.45, '#fff'); gr.addColorStop(1, '#777');
        g.fillStyle = gr; g.fillRect(x, 0, 32, s);
        for (let y = 0; y < s; y += 48) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, y, 32, 4); }
      }
      speckle(g, s, s, 500, 0.1, r);
    }, 6),
    paving: tile(256, (g, s, r) => {
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
        const v = 215 + r() * 32 | 0; g.fillStyle = `rgb(${v},${v},${v - 4})`; g.fillRect(x * 64, y * 64, 64, 64);
        g.strokeStyle = 'rgba(60,55,50,.35)'; g.lineWidth = 3; g.strokeRect(x * 64 + 1, y * 64 + 1, 62, 62);
      }
      speckle(g, s, s, 1600, 0.12, r);
    }, 7),
    asphalt: tile(256, (g, s, r) => {
      speckle(g, s, s, 9000, 0.22, r, 2);
      for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(0,0,0,.05)'; g.beginPath(); g.ellipse(r() * s, r() * s, 10 + r() * 30, 6 + r() * 20, r() * 3, 0, 7); g.fill(); }
    }, 8),
    ground: tile(512, (g, s, r) => {
      speckle(g, s, s, 6000, 0.1, r, 4);
      for (let i = 0; i < 2600; i++) { // brush dabs, like a hand painted baseboard
        g.strokeStyle = r() < 0.5 ? `rgba(255,255,230,${0.1 + r() * 0.2})` : `rgba(40,60,20,${0.08 + r() * 0.16})`;
        g.lineWidth = 1 + r() * 3; const x = r() * s, y = r() * s;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 10 - 5, y - 4 - r() * 10); g.stroke();
      }
    }, 9),
  };
}

// One atlas holds every sign, window interior and screen.
export function makeAtlas() {
  const S = 2048; const [c, g] = canvas(S, S); const r = rng(42);
  const rects = {};
  let cx = 0, cy = 0, rowH = 0;
  function slot(name, w, h, paint) {
    if (cx + w > S) { cx = 0; cy += rowH + 4; rowH = 0; }
    g.save(); g.translate(cx, cy); g.beginPath(); g.rect(0, 0, w, h); g.clip(); paint(g, w, h); g.restore();
    rects[name] = [cx / S, 1 - (cy + h) / S, w / S, h / S];
    cx += w + 4; rowH = Math.max(rowH, h);
  }
  const fill = (col, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); };
  const text = (s, x, y, size, col, font = EN, weight = 800, maxW) => {
    g.fillStyle = col; g.font = `${weight} ${size}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(s, x, y, maxW);
  };
  const frame = (col, lw, w, h) => { g.strokeStyle = col; g.lineWidth = lw; g.strokeRect(lw / 2, lw / 2, w - lw, h - lw); };

  slot('photoSign', 1024, 192, (g, w, h) => {
    fill('#f7c21f', w, h); g.fillStyle = '#1f5fae'; g.fillRect(0, 0, w, 26); g.fillRect(0, h - 26, w, 26);
    g.fillStyle = '#d9342b'; g.fillRect(36, 44, 110, 104);
    g.fillStyle = '#f7c21f'; for (let i = 0; i < 4; i++) g.fillRect(36, 70 + i * 20, 110 - i * 24, 8);
    text('KOMOREBI', 420, 82, 92, '#1a1a1a', EN, 900, 470); text('express', 800, 104, 62, '#d9342b', `italic ${EN}`);
    text('PHOTO · PRINT · 写真', 560, 144, 30, '#1f3f70', JP, 700);
  });
  slot('digital', 384, 192, (g, w, h) => { fill('#1f5fae', w, h); frame('#f7c21f', 14, w, h); text('Digital', w / 2, 68, 66, '#fff', `italic ${EN}`); text('PRINTS 10 min', w / 2, 134, 40, '#ffd94a'); });
  slot('hours', 192, 256, (g, w, h) => { fill('#fbfaf4', w, h); frame('#222', 8, w, h); text('24 hrs', w / 2, 90, 56, '#111'); text('全日', w / 2, 180, 64, '#111', JP); });
  slot('street', 384, 128, (g, w, h) => { fill('#f4f2ea', w, h); frame('#333', 6, w, h); text('MOMIJI STREET', w / 2, 42, 36, '#1d2a3a'); text('もみじ通り', w / 2, 92, 40, '#1d2a3a', JP); });
  slot('oneway', 128, 192, (g, w, h) => { fill('#1d5fbf', w, h); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(64, 22); g.lineTo(108, 78); g.lineTo(78, 78); g.lineTo(78, 170); g.lineTo(50, 170); g.lineTo(50, 78); g.lineTo(20, 78); g.fill(); });
  slot('noentry', 192, 192, (g, w, h) => { fill('#fff', w, h); g.fillStyle = '#c8322b'; g.beginPath(); g.arc(96, 96, 90, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(36, 80, 120, 32); });
  slot('electro', 768, 320, (g, w, h) => {
    fill('#33434f', w, h); frame('#566a78', 14, w, h);
    g.fillStyle = '#d8cf9a'; g.fillRect(360, 34, 360, 62);
    g.fillStyle = '#333'; for (let i = 0; i < 24; i++) g.fillRect(374 + i * 14, i % 4 ? 70 : 56, 3, 40);
    g.fillStyle = '#15191c'; g.beginPath(); g.ellipse(130, 76, 80, 28, -0.15, 0, 7); g.fill();
    g.shadowColor = '#ff6a3a'; g.shadowBlur = 18;
    text('ELECTRO-', 340, 165, 104, '#ff5436', EN, 900, 560); text('STORE', 470, 264, 104, '#ff5436', EN, 900, 460);
    g.shadowBlur = 0; g.fillStyle = '#10161a'; for (let i = 0; i < 6; i++) g.fillRect(44 + i * 24, 230, 10, 70);
  });
  slot('open', 320, 144, (g, w, h) => {
    fill('#10131f', w, h); g.shadowColor = '#29c7ff'; g.shadowBlur = 22; g.strokeStyle = '#59d8ff'; g.lineWidth = 9;
    g.beginPath(); g.roundRect(14, 14, w - 28, h - 28, 34); g.stroke(); g.shadowColor = '#ff3b4f';
    text('OPEN', w / 2, h / 2 + 4, 78, '#ff6b6b');
  });
  slot('welcome', 384, 144, (g, w, h) => { fill('#2f4a3c', w, h); speckle(g, w, h, 900, 0.3, r); text('welcome', w / 2, h / 2, 66, '#9fc4a8'); });
  slot('vend', 256, 384, (g, w, h) => {
    fill('#e8eef0', w, h);
    for (let y = 0; y < 4; y++) { g.fillStyle = '#8a969c'; g.fillRect(8, y * 92 + 82, w - 16, 8);
      for (let x = 0; x < 5; x++) { g.fillStyle = r.pick(['#d94b3d', '#3b8f5a', '#e3a92b', '#3e6fb5', '#8a4aa8', '#e8753a']); g.beginPath(); g.roundRect(14 + x * 47, y * 92 + 18, 34, 62, 9); g.fill(); g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(14 + x * 47, y * 92 + 40, 34, 16); } }
  });
  slot('ramenSign', 768, 208, (g, w, h) => { fill('#efe3c6', w, h); speckle(g, w, h, 1500, 0.1, r); frame('#5a3520', 16, w, h); text('ひまわり亭', w / 2, h / 2 + 6, 118, '#22160e', JP, 700); });
  slot('menu', 192, 256, (g, w, h) => { fill('#3a2a1c', w, h); frame('#c9a36a', 10, w, h); ['醤油 ￥700', '味噌 ￥750', '塩　 ￥700', '餃子 ￥350', '麦酒 ￥450'].forEach((s, i) => text(s, w / 2, 40 + i * 44, 30, '#f2e6cc', JP, 600)); });
  slot('chalk', 192, 256, (g, w, h) => { fill('#25302b', w, h); frame('#a9793f', 16, w, h); text('本日の', w / 2, 56, 38, '#f1efe6', JP); text('おすすめ', w / 2, 106, 38, '#ffd98a', JP); text('味噌ラーメン', w / 2, 170, 28, '#f1efe6', JP, 600); text('いらっしゃい', w / 2, 214, 26, '#9fd0ff', JP, 600); });
  slot('gas', 96, 256, (g, w, h) => { fill('#c23a2c', w, h); text('ガ', w / 2, 80, 64, '#fff', JP); text('ス', w / 2, 170, 64, '#fff', JP); });
  slot('noren', 512, 128, (g, w, h) => { fill('#a92f27', w, h); for (let i = 1; i < 4; i++) { g.fillStyle = '#4a120e'; g.fillRect(i * 128 - 3, 40, 6, 90); } 'らーめん'.split('').forEach((ch, i) => text(ch, 64 + i * 128, 70, 74, '#f8ecd8', JP)); });
  slot('cafeSign', 512, 128, (g, w, h) => { fill('#8a5a35', w, h); frame('#5c371d', 12, w, h); text('MOO MOO BAKERY', w / 2, h / 2 + 4, 52, '#fbeac4', EN, 900, 470); });
  slot('cartonLabel', 384, 256, (g, w, h) => { fill('#f3e4b8', w, h); g.strokeStyle = '#6f7fc4'; g.lineWidth = 26; g.beginPath(); g.moveTo(-20, 210); g.bezierCurveTo(90, 80, 200, 260, 404, 90); g.stroke(); g.fillStyle = '#d4553a'; g.beginPath(); g.arc(70, 60, 40, 0, 7); g.fill(); text('牛乳パン', 230, 62, 54, '#7a4a2a', JP); });
  slot('crate', 256, 96, (g, w, h) => { fill('#d8412f', w, h); text('焼き菓子', w / 2, h / 2, 52, '#fff3da', JP); });
  const posters = [['SEA DAYS', '#2f8fa8', '#f6d27a'], ['夏祭り', '#c6473a', '#ffe9c0'], ['FILM 400', '#f0b429', '#222'], ['旅へ', '#43695a', '#f4efe0']];
  posters.forEach(([t, bg, fg], i) => slot('poster' + i, 192, 256, (g, w, h) => {
    fill(bg, w, h); g.fillStyle = fg; g.beginPath(); g.arc(96, 96, 46, 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.moveTo(0, 190); g.lineTo(70, 120); g.lineTo(130, 175); g.lineTo(192, 130); g.lineTo(192, 200); g.lineTo(0, 200); g.fill();
    text(t, w / 2, 224, 36, fg, JP, 800, 180); frame('#f4efe0', 8, w, h);
  }));
  // warm window interiors (also used as the night glow map)
  for (let i = 0; i < 6; i++) slot('win' + i, 192, 192, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, ['#f4d9a0', '#e8c48a', '#cfe0d8', '#f0cfa6', '#d9b98c', '#f7e3b4'][i]); gr.addColorStop(1, '#7a5236'); fill(gr, w, h);
    g.fillStyle = 'rgba(70,40,25,.75)';
    if (i % 3 === 0) { g.fillRect(0, 0, 40, h); g.fillRect(w - 40, 0, 40, h); g.fillRect(70, 130, 60, 62); }
    else if (i % 3 === 1) { for (let y = 8; y < h; y += 18) g.fillRect(0, y, w, 6); }
    else { g.fillRect(20, 120, 150, 10); for (let k = 0; k < 6; k++) g.fillRect(28 + k * 24, 82 + r() * 20, 14, 40); g.beginPath(); g.arc(96, 40, 20, 0, 7); g.fill(); }
  });
  slot('shopBack', 512, 256, (g, w, h) => {
    fill('#ecd2a0', w, h);
    for (let y = 0; y < 3; y++) { g.fillStyle = '#7b5230'; g.fillRect(0, 66 + y * 80, w, 10);
      for (let x = 6; x < w - 30; x += 30 + r() * 14) { g.fillStyle = r.pick(['#b5473a', '#3f7d68', '#d9a03a', '#4a6a9c', '#efe6d2', '#705a8a']); const hh = 24 + r() * 34; g.fillRect(x, 66 + y * 80 - hh, 18 + r() * 12, hh); } }
  });
  slot('crtG', 160, 128, (g, w, h) => { fill('#0d2a18', w, h); g.fillStyle = '#6dffa0'; for (let y = 16; y < 110; y += 16) g.fillRect(14, y, 30 + r() * 100, 6); });
  slot('crtB', 160, 128, (g, w, h) => { fill('#0b2233', w, h); g.strokeStyle = '#66e2ff'; g.lineWidth = 5; g.beginPath(); for (let x = 0; x <= w; x += 4) g.lineTo(x, 64 + Math.sin(x / 13) * 34); g.stroke(); });
  slot('busBoard', 512, 112, (g, w, h) => { fill('#141210', w, h); text('12  天神町 → 駅前', w / 2, h / 2 + 2, 58, '#ffa02a', JP, 800, 480); g.fillStyle = 'rgba(0,0,0,.55)'; for (let x = 0; x < w; x += 5) g.fillRect(x, 0, 1.5, h); for (let y = 0; y < h; y += 5) g.fillRect(0, y, w, 1.5); });
  slot('taxiSign', 192, 80, (g, w, h) => { fill('#fbfbf3', w, h); text('的士 TAXI', w / 2, h / 2 + 2, 34, '#c4261f', JP); });
  slot('taxiDoor', 160, 96, (g, w, h) => { fill('#c92f28', w, h); text('的士', w / 2, 34, 40, '#fff', JP); text('TAXI', w / 2, 74, 28, '#fff'); });
  slot('plate', 160, 80, (g, w, h) => { fill('#f4f4ee', w, h); frame('#333', 5, w, h); text('PD 26-12', w / 2, h / 2 + 2, 34, '#222'); });
  slot('station', 384, 96, (g, w, h) => { fill('#f5f1e4', w, h); frame('#2f5d46', 10, w, h); text('SCRUB FLATS  荒野', w / 2, h / 2, 34, '#1f3a2c', JP, 800, 350); });
  slot('loco', 512, 96, (g, w, h) => { fill('#e66a1f', w, h); g.fillStyle = '#20242a'; g.fillRect(0, 70, w, 26); text('SUNDOWN FREIGHT', w / 2, 40, 46, '#20242a', EN, 900); });
  slot('blank', 32, 32, (g, w, h) => fill('#ffffff', w, h));
  // soft round blob used for contact shadows and lamp pools
  const [bc, bg] = canvas(128, 128);
  const gr = bg.createRadialGradient(64, 64, 4, 64, 64, 63); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  bg.fillStyle = gr; bg.fillRect(0, 0, 128, 128);
  return { texture: toTex(c, false), rects, blob: toTex(bc, false) };
}
