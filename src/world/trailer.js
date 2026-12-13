// Trailer park: mobile home, camper trailers, parked motorhome and camp clutter.
import * as K from '../props/kit.js';
import { motorhome, wheel } from '../vehicles/models.js';

const PI = Math.PI;

function mobileHome(B, ctx, x, z, ry) {
  const W = 13, D = 4.8, H = 3.2;
  B.push(x, 0, z, ry);
  B.box('siding', '#eceae4', [W, H, D], [0, 0.8 + H / 2, 0], { r: 0.08 });
  for (const sx of [-4.5, 0, 4.5]) for (const sz of [-1.6, 1.6]) B.box('matte', '#3c3f45', [0.5, 0.8, 0.5], [sx, 0.4, sz]);
  B.gable('corrug', '#59606b', D + 0.8, 1.35, W + 0.7, [0, 0.8 + H, 0], { ry: PI / 2 });
  B.box('matte', '#3f454e', [W + 0.75, 0.14, 0.24], [0, 0.82 + H + 1.3, 0]);
  B.cyl('matte', '#8f969c', 0.18, 0.18, 1, [5.2, H + 2.3, 0]);
  const zf = D / 2;
  K.windowUnit(B, -4.4, 2.6, zf, 1.5, 1.25, { frame: '#2e3034' }); K.windowUnit(B, 3.7, 2.7, zf, 1.5, 1.35, { frame: '#2e3034' });
  K.windowUnit(B, -1.8, 2.6, zf, 1.1, 1.2, { frame: '#2e3034' });
  B.box('matte', '#2e3034', [1.3, 2.5, 0.12], [1, 2.05, zf + 0.02]);
  B.quad('interior', '#ffffff', 0.75, 1.2, [1, 2.55, zf + 0.09], { rect: 'win1', ao: false });
  for (let i = 0; i < 3; i++) B.box('matte', '#565c66', [1.7, 0.14, 0.45], [1, 0.72 - i * 0.24, zf + 0.35 + i * 0.42]);
  for (const s of [-0.9, 0.9]) { B.box('matte', '#b9bfc5', [0.08, 1, 0.08], [1 + s, 0.55, zf + 1.3]); B.box('matte', '#b9bfc5', [0.08, 0.08, 1.4], [1 + s, 1.25, zf + 0.75], { rx: 0.45 }); }
  B.push(0, 0, 0, -PI / 2); K.windowUnit(B, 0, 2.6, W / 2, 3.2, 1.4, { frame: '#2e3034' }); B.pop();
  B.box('matte', '#2b2d31', [2.4, 0.14, 0.14], [-W / 2 - 1, 0.75, 0.8], { ry: 0.55 }); B.box('matte', '#2b2d31', [2.4, 0.14, 0.14], [-W / 2 - 1, 0.75, -0.8], { ry: -0.55 });
  B.box('matte', '#2b2d31', [0.12, 0.75, 0.12], [-W / 2 - 2, 0.4, 0]);
  K.acUnit(B, -2.8, 0.1, -zf - 0.35, PI);
  B.pop();
  const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry));
  ctx.blob(x, z, W * 1.35, D * 1.9, ry); ctx.clear(x, z, 8.5);
}

function trailer(B, ctx, x, z, heading, { len, band, axles = 1 }) {
  const hw = 1.2;
  B.push(x, 0, z, -heading);
  const h = len / 2;
  B.profile('siding', '#efeee8', [[-h, 0.75], [h - 0.35, 0.75], [h, 1.5], [h - 0.25, 3.05], [-h + 0.15, 3.05], [-h - 0.1, 1.7]], hw * 2, [0, 0, 0], { bevel: 0.1 });
  B.box('matte', '#f4f3ee', [len - 0.3, 0.1, hw * 2 + 0.05], [-0.05, 3.08, 0], { r: 0.03 });
  for (const s of [1, -1]) {
    B.box('matte', band, [len - 0.45, 0.55, 0.025], [-0.15, 1.15, s * (hw + 0.008)], { r: 0, ao: false });
    B.box('matte', band, [len - 0.3, 0.08, 0.025], [-0.1, 1.62, s * (hw + 0.008)], { r: 0, ao: false });
    B.push(0, 0, 0, s > 0 ? 0 : PI);
    K.windowUnit(B, -h + 1.1, 2.25, hw, 0.95, 0.65, { frame: '#3a3d42', sill: false });
    if (len > 5.5) K.windowUnit(B, h - 1.3, 2.2, hw, 0.95, 0.65, { frame: '#3a3d42', sill: false });
    B.box('matte', '#8f969c', [0.45, 0.16, 0.04], [-0.55, 2.1, hw + 0.02], { r: 0 });
    B.pop();
  }
  B.box('matte', '#e2e4e0', [0.75, 1.9, 0.06], [0.45, 1.75, hw + 0.02], { r: 0.02 });
  B.quad('interior', '#ffffff', 0.34, 0.5, [0.45, 2.25, hw + 0.06], { rect: 'win0', ao: false });
  B.quad('interior', '#ffffff', 1.7, 0.6, [h - 0.1, 2.2, 0], { ry: PI / 2, rx: -0.16, rect: 'win1', ao: false });
  for (const s of [-0.3, 0.3]) B.box('matte', '#3a3d42', [0.06, 0.7, 0.05], [h - 0.085, 2.2, s * 1.9], { rz: 0.16, r: 0 });
  for (let i = 0; i < (len > 5.5 ? 2 : 1); i++) { B.box('matte', '#d5d8d6', [0.7, 0.14, 0.7], [-1 + i * 2, 3.18, 0]); B.box('matte', '#8f969c', [0.45, 0.05, 0.45], [-1 + i * 2, 3.27, 0]); }
  for (let i = 0; i < axles; i++) for (const s of [1, -1]) wheel(B, 0.45, -0.5 - i * 1.0, s * (hw - 0.12));
  // tow bar and gas bottles
  for (const s of [1, -1]) B.box('matte', '#2b2d31', [1.7, 0.12, 0.12], [h + 0.55, 0.65, s * 0.42], { ry: s * 0.5 });
  B.box('matte', '#2b2d31', [0.1, 0.65, 0.1], [h + 1.3, 0.33, 0]);
  for (const s of [-0.25, 0.25]) { B.cyl('matte', '#e9ecec', 0.2, 0.2, 0.65, [h + 0.45, 1.05, s]); B.cyl('matte', '#9aa0a5', 0.07, 0.09, 0.14, [h + 0.45, 1.44, s]); }
  for (const e of [-h + 0.25, h - 0.45]) for (const s of [1, -1]) B.box('amber', '#ffa82a', [0.18, 0.11, 0.04], [e, 1.62, s * (hw + 0.03)], { ao: false });
  B.pop();
  const cx = Math.cos(heading), cz = Math.sin(heading);
  ctx.blob(x, z, len * 1.5, 4.2, -heading); ctx.clear(x, z, len * 0.65);
}

function parkedRV(B, ctx, x, z, heading) {
  B.push(x, 0, z, -heading);
  motorhome(B, { c: '#efe0c1', band: '#d97636' });
  for (const s of [1, -1]) B.box('matte', '#b5432c', [6.1, 0.1, 0.025], [-0.1, 1.35, s * 1.155], { r: 0, ao: false });
  for (const ax of [1.95, -1.55]) for (const s of [1, -1]) wheel(B, 0.48, ax, s * 1.0);
  B.pop();
  const cx = Math.cos(heading), cz = Math.sin(heading);
  ctx.blob(x, z, 9, 4.2, -heading); ctx.clear(x, z, 4.5);
}

export function buildTrailerPark(B, ctx) {
  mobileHome(B, ctx, -93, 90, -0.06);
  trailer(B, ctx, -73, 95, -0.5, { len: 4.6, band: '#3fa79f' });
  trailer(B, ctx, -76, 111, 2.85, { len: 7.4, band: '#8a6f55', axles: 2 });
  parkedRV(B, ctx, -97, 108, 0.3);
  trailer(B, ctx, -108, 96, 1.9, { len: 4.6, band: '#d98a8f' });
  // shared yard: picnic table, fire ring, chairs, laundry
  B.box('wood', '#b9854e', [2.4, 0.12, 1.1], [-89, 0.85, 120]);
  for (const s of [-0.9, 0.9]) { B.box('wood', '#a9743f', [2.4, 0.1, 0.35], [-89, 0.5, 120 + s]); B.box('wood', '#8a5c36', [0.12, 0.85, 0.12], [-89 + s, 0.42, 120]); }
  B.cyl('matte', '#d3543f', 0.12, 0.1, 0.22, [-89.4, 1.02, 120]); B.box('matte', '#f1ede2', [0.5, 0.06, 0.4], [-88.4, 0.94, 120.1]);
  for (let i = 0; i < 9; i++) B.ball('matte', '#8d877d', 0.22, [-82 + Math.cos(i * 0.7) * 0.8, 0.12, 118 + Math.sin(i * 0.7) * 0.8], { detail: 0 });
  for (let i = 0; i < 3; i++) B.cyl('wood', '#6d4528', 0.09, 0.09, 1, [-82, 0.18 + i * 0.03, 118], { rz: PI / 2, ry: i * 1.05 });
  B.cone('lantern', '#ffb03a', 0.28, 0.75, [-82, 0.55, 118], { seg: 6, ao: false }); B.cone('lantern', '#ffd04a', 0.16, 0.5, [-81.85, 0.45, 118.1], { seg: 5, ao: false });
  ctx.pool(-82, 118, 4.5); ctx.lamp(-82, 1.2, 118, '#ff8a2a', 45);  for (const [cx, cz, ry, c] of [[-84.2, 118.6, 1.2, '#3f79b5'], [-80, 119.4, -1.3, '#c9473d']]) {
    B.push(cx, 0, cz, ry); B.box('matte', c, [0.7, 0.1, 0.65], [0, 0.55, 0]); B.box('matte', c, [0.7, 0.7, 0.1], [0, 0.95, -0.3], { rx: -0.2 });
    for (const a of [-0.3, 0.3]) for (const b of [-0.28, 0.28]) B.box('matte', '#8f969c', [0.06, 0.55, 0.06], [a, 0.27, b]); B.pop();
  }
  for (const px of [-104, -98]) B.cyl('wood', '#8a6648', 0.08, 0.1, 2.4, [px, 1.2, 118]);
  B.box('matte', '#3a3d42', [6, 0.03, 0.03], [-101, 2.3, 118], { r: 0 });
  ['#e3b23c', '#f1ede2', '#d98a8f', '#7fb3c4', '#f1ede2'].forEach((c, i) => B.box('matte', c, [0.75, 0.8 + (i % 2) * 0.2, 0.04], [-103 + i * 1.05, 1.85 - (i % 2) * 0.1, 118], { r: 0.01 }));
  K.fence(B, [[-113, 84], [-110, 77], [-97, 75], [-80, 76], [-66, 84]]);
  K.mailbox(B, -118, 93, '#3f79b5'); K.plant(B, -90, 0, 93.6, 1.1); K.plant(B, -94.5, 0, 93.4, 0.8);
  K.crate(B, -86, 0, 96, 0.3); K.carton(B, -85.2, 0, 96.3, -0.2);
  for (const [x, z] of [[-105, 86], [-84, 103], [-66, 104]]) K.streetLamp(B, ctx, x, z, x * 0.3);
  ctx.clear(-86, 118, 12);
  ctx.clear(-89, 104, 17);

  // striped awning and porch in front of the long trailer
  B.push(-76, 0, 111, -2.85);
  for (let i = 0; i < 8; i++) B.box('matte', i % 2 ? '#f3ead8' : '#c9473d', [0.55, 0.07, 2.1], [-1.9 + i * 0.55, 2.75, 2.2], { rx: 0.2, r: 0.01 });
  for (const s of [-2.1, 2.1]) B.box('matte', '#8f969c', [0.07, 2.5, 0.07], [s, 1.25, 3.2]);
  B.box('wood', '#a9743f', [4.4, 0.12, 2.1], [0, 0.08, 2.35]);
  K.plant(B, -1.8, 0.14, 3.0, 0.8); K.plant(B, 1.9, 0.14, 2.9, 0.6, '#d8cdb8'); K.crate(B, 1.6, 0.14, 1.9, 0.3);
  B.pop();
  // bunting of bulbs strung between two posts
  for (const [ax, az, bx, bz] of [[-93, 99.5, -81, 103], [-93, 99.5, -100, 115]]) {
    for (const [px, pz] of [[ax, az], [bx, bz]]) { B.cyl('wood', '#8a6648', 0.07, 0.09, 3.6, [px, 1.8, pz]); }
    for (let i = 1; i < 14; i++) {
      const k = i / 14, y = 3.5 - Math.sin(k * Math.PI) * 0.7;
      B.ball('bulb', ['#fff0c8', '#ffd0a0', '#ffe6b0'][i % 3], 0.11, [ax + (bx - ax) * k, y, az + (bz - az) * k], { detail: 0, ao: false });
      B.box('matte', '#2b2d31', [Math.hypot(bx - ax, bz - az) / 14, 0.025, 0.025], [ax + (bx - ax) * (k - 0.5 / 14), y + 0.12, az + (bz - az) * (k - 0.5 / 14)], { ry: Math.atan2(-(bz - az), bx - ax), r: 0 });
    }
    ctx.pool((ax + bx) / 2, (az + bz) / 2, 4);
  }
  // tyres, barrels, gas bottles, wood pile, a bike and a dog house
  for (let i = 0; i < 3; i++) B.cyl('matte', '#2a2b2f', 0.55, 0.55, 0.28, [-101.5, 0.16 + i * 0.29, 101], { seg: 12 });
  for (const [px, pz, c] of [[-84, 91.5, '#3f79b5'], [-83, 92.6, '#c9473d']]) { B.cyl('matte', c, 0.45, 0.45, 1.2, [px, 0.6, pz], { seg: 12 }); B.cyl('matte', '#d9dcdd', 0.47, 0.47, 0.08, [px, 0.85, pz], { seg: 12 }); }
  for (let i = 0; i < 9; i++) B.cyl('wood', '#9a6b42', 0.17, 0.17, 1.2, [-103 + (i % 4) * 0.36 + (i > 3 ? 0.18 : 0) + (i > 6 ? 0.18 : 0), 0.18 + (i > 3 ? 0.3 : 0) + (i > 6 ? 0.3 : 0), 112], { rx: PI / 2, seg: 7 });
  K.bicycle(B, -86.5, 93.8, 0.2, '#c9473d');
  B.box('wood', '#b9854e', [1.2, 0.9, 1.3], [-70, 0.45, 103]); B.gable('rooftile', '#8c3b35', 1.5, 0.6, 1.5, [-70, 0.9, 103]); B.box('matte', '#2b2320', [0.5, 0.6, 0.05], [-70, 0.35, 103.66], { r: 0 });
  K.mailbox(B, -68, 88);
  for (const [px, pz] of [[-99, 94], [-81, 99], [-91, 114], [-70, 116], [-104, 106]]) K.plant(B, px, 0, pz, 0.9);
}
