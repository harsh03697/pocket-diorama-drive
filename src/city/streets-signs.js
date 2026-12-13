// Painted boards for the streets: district arrows, road signs and billboards, on one small atlas.
import * as THREE from 'three/webgpu';
import { DISTRICTS } from '../world/layout.js';

const S = 1024, H = 1536;
const FONT = '"Trebuchet MS", "Noto Sans", sans-serif';

export function makeSigns(lib) {
  const c = Object.assign(document.createElement('canvas'), { width: S, height: H });
  const g = c.getContext('2d'), rects = {};
  let cx = 0, cy = 0, row = 0;
  const slot = (name, w, h, paint) => {
    if (cx + w > S) { cx = 0; cy += row + 4; row = 0; }
    g.save(); g.translate(cx, cy); g.beginPath(); g.rect(0, 0, w, h); g.clip(); paint(w, h); g.restore();
    rects[name] = [cx / S, 1 - (cy + h) / H, w / S, h / H];
    cx += w + 4; row = Math.max(row, h);
  };
  const fill = (col, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); };
  const text = (s, x, y, size, col, maxW, weight = 800) => { g.fillStyle = col; g.font = `${weight} ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y, maxW); };
  const disc = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };

  for (const d of DISTRICTS) for (const dir of [1, -1]) slot(`to-${d.id}-${dir}`, 508, 76, (w, h) => {
    fill('#f4efe0', w, h); g.fillStyle = '#24533f'; g.fillRect(5, 5, w - 10, h - 10);
    const ax = dir > 0 ? w - 36 : 36;
    g.strokeStyle = '#ffd98a'; g.lineWidth = 10; g.beginPath(); g.moveTo(ax - dir * 14, 18); g.lineTo(ax + dir * 10, h / 2); g.lineTo(ax - dir * 14, h - 18); g.stroke();
    text(d.name, w / 2 - dir * 24, h / 2 + 2, 44, '#fbf7ea', w - 100);
  });
  slot('limit', 128, 128, () => { disc(64, 64, 62, '#c8322b'); disc(64, 64, 48, '#fbfaf4'); text('40', 64, 68, 56, '#1c1c1e'); });
  slot('stop', 128, 128, () => { fill('#8b9298', 128, 128); g.fillStyle = '#c8322b'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * Math.PI * 2; g.lineTo(64 + Math.cos(a) * 66, 64 + Math.sin(a) * 66); } g.fill(); text('STOP', 64, 66, 40, '#fff'); });
  slot('park', 128, 128, (w, h) => { fill('#1d5fbf', w, h); text('P', 64, 68, 92, '#fff'); });
  slot('cross', 128, 128, (w, h) => { fill('#f2c230', w, h); g.fillStyle = '#1c1c1e'; disc(68, 30, 11, '#1c1c1e'); g.lineWidth = 11; g.strokeStyle = '#1c1c1e'; g.beginPath(); g.moveTo(66, 44); g.lineTo(58, 80); g.lineTo(38, 108); g.moveTo(58, 80); g.lineTo(82, 108); g.moveTo(42, 66); g.lineTo(64, 52); g.lineTo(90, 68); g.stroke(); });
  slot('bus', 128, 128, (w, h) => { fill('#2f6fa8', w, h); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(26, 24, 76, 70, 12); g.fill(); g.fillStyle = '#2f6fa8'; g.fillRect(36, 36, 56, 28); disc(46, 80, 7, '#2f6fa8'); disc(82, 80, 7, '#2f6fa8'); g.fillStyle = '#fff'; g.fillRect(34, 92, 14, 14); g.fillRect(80, 92, 14, 14); });
  slot('timetable', 128, 192, (w, h) => { fill('#f4f2ea', w, h); g.fillStyle = '#2f6fa8'; g.fillRect(0, 0, w, 34); text('12 · 駅前', 64, 19, 22, '#fff'); g.fillStyle = '#7b8288'; for (let y = 50; y < 180; y += 15) for (let x = 14; x < 110; x += 26) g.fillRect(x, y, 18, 5); });

  const ads = [
    ['#f2b134', '#7a2c1a', 'SUNNY SODA', 'bright in every sip'],
    ['#2f7f8f', '#fbf1d8', 'VISIT THE LOOKOUT', 'sunsets daily'],
    ['#d9483b', '#fff3da', 'HIMAWARI RAMEN', 'Bazaar Quarter'],
    ['#f4efe0', '#2b4f7a', 'POCKET TYRES', 'small wheels, long roads'],
  ];
  ads.forEach(([bg, fg, a, b], i) => slot('ad' + i, 508, 252, (w, h) => {
    fill(bg, w, h);
    g.globalAlpha = 0.22; disc(w - 90, 70, 110, fg); g.globalAlpha = 1;
    g.fillStyle = 'rgba(0,0,0,.16)'; g.beginPath(); g.moveTo(0, h); g.lineTo(130, 150); g.lineTo(250, 215); g.lineTo(380, 130); g.lineTo(w, 220); g.lineTo(w, h); g.fill();
    text(a, w / 2, 100, 64, fg, w - 40, 900); text(b, w / 2, 172, 34, fg, w - 60, 600);
    g.strokeStyle = '#f4efe0'; g.lineWidth = 12; g.strokeRect(6, 6, w - 12, h - 12);
  }));

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, map, roughness: 0.76, metalness: 0, emissive: new THREE.Color('#ffffff'), emissiveMap: map, emissiveIntensity: 0.02 });
  lib.m.streetSign = mat;

  const cache = new Map();
  // a painted face of size w x h, added to the merged static geometry
  const face = (B, rect, w, h, at, o = {}) => {
    const key = `${rect}|${w}|${h}`;
    let geo = cache.get(key);
    if (!geo) {
      geo = new THREE.PlaneGeometry(w, h).toNonIndexed();
      const uv = geo.attributes.uv, r = rects[rect];
      for (let i = 0; i < uv.count; i++) uv.setXY(i, r[0] + uv.getX(i) * r[2], r[1] + uv.getY(i) * r[3]);
      cache.set(key, geo);
    }
    B.geo('streetSign', '#ffffff', geo, { ...o, at, ao: false, solid: false });
  };
  return { face, setNight: (n) => { mat.emissiveIntensity = 0.02 + 0.55 * n; } };
}
