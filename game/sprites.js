// Saltlantern - every creature is painted in code, pixel by pixel. No image files.
// Pad: a tiny canvas whose shapes are shaded from the upper left and outlined when finished.
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const R = { // colour ramps, dark to light
  ochre: ['#5a2f1a', '#94501f', '#cf8129', '#efb04a', '#fbdc86'], teal: ['#0c2a33', '#14464f', '#1f6b70', '#3c9a93', '#86cfb8'],
  bone: ['#6b5a4c', '#a08c72', '#cfbd98', '#ecdfbd', '#fffbe8'], skinA: ['#6e3427', '#a35a3e', '#cf8660', '#eab088', '#fbd6b2'],
  skinB: ['#3a1d18', '#5f3224', '#865036', '#ad7350', '#d09a72'], brass: ['#3d2413', '#6f4319', '#a86f26', '#d8a342', '#fbe08e'],
  iron: ['#1b2029', '#343d4a', '#586574', '#8896a0', '#cbd6d6'], coral: ['#5b1626', '#97293a', '#d3503f', '#f2815c', '#ffbf94'],
  wood: ['#2a1712', '#4c2b1b', '#764727', '#a06b3a', '#c99a5c'], fur: ['#2f1a14', '#553122', '#7f4d31', '#a97246', '#d6a873'],
  plum: ['#1d1026', '#371d42', '#5a3163', '#875089', '#c088b4'], mud: ['#1e2417', '#3a4425', '#5f6c33', '#8c9a48', '#c5cd78'],
  sea: ['#0d1b38', '#173560', '#25598c', '#4589b4', '#94cfdc'], ghost: ['#24474f', '#40737a', '#70a5a2', '#a9d3c4', '#e6f8e4'],
  rust: ['#2c1512', '#5a2a1b', '#8f4727', '#bd6b3b', '#e0a06a'], flame: ['#a32a1c', '#e0562a', '#f79438', '#ffce5c', '#fff6c2'],
  wax: ['#7b5d52', '#b1917a', '#dcc3a0', '#f3e4c6', '#fffbee'], glass: ['#234058', '#3b7290', '#69adbd', '#abdfdf', '#f2fffa'],
  night: ['#07080f', '#10131f', '#1b2133', '#2b344c', '#46546f'], leaf: ['#12302a', '#1f5040', '#357758', '#5fa374', '#a4d49a'],
};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16 - .5);
class Pad {
  constructor(w, h) { this.w = w; this.h = h; this.px = new Array(w * h).fill(null); this.ox = 0; this.oy = 0; }
  stamp(mask, ramp, o = {}) { // mask = Set of indexes
    const { w } = this, out = [], cap = o.cap || 12;
    for (const i of mask) {
      const x = i % w, y = (i / w) | 0; let a = 0, b = 0;
      while (a < cap && mask.has(i - (a + 1) * (w + 1)) && x - a - 1 >= 0) a++;
      while (b < cap && mask.has(i + (b + 1) * (w + 1)) && x + b + 1 < w) b++;
      let v = (b + .6) / (a + b + 1.2); // toward the light = bright
      v = v * .82 + .1 + (o.lift || 0) + BAYER[(y & 3) * 4 + (x & 3)] * .16;
      out.push([i, ramp[Math.max(0, Math.min(4, Math.floor(v * 5)))]]);
    }
    if (o.sep !== 0) for (const i of mask) for (const d of [1, -1, w, -w]) if (!mask.has(i + d) && this.px[i + d]) this.px[i + d] = ramp[0];
    for (const [i, c] of out) this.px[i] = c;
    return this;
  }
  fill(test, x0, y0, x1, y1, ramp, o) {
    const m = new Set();
    for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(this.h - 1, y1); y++) for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(this.w - 1, x1); x++) if (test(x + .5, y + .5)) m.add(y * this.w + x);
    return this.stamp(m, ramp, o);
  }
  ell(cx, cy, rx, ry, ramp, o) { cx += this.ox; cy += this.oy; return this.fill((x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1, cx - rx, cy - ry, cx + rx, cy + ry, ramp, o); }
  poly(p, ramp, o) {
    p = p.map(q => [q[0] + this.ox, q[1] + this.oy]); const xs = p.map(q => q[0]), ys = p.map(q => q[1]);
    return this.fill((x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; },
      Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), ramp, o);
  }
  limb(pts, r0, r1, ramp, o) { // tapered tube through points
    pts = pts.map(q => [q[0] + this.ox, q[1] + this.oy]); const n = pts.length - 1, r = Math.max(r0, r1) + 1, xs = pts.map(q => q[0]), ys = pts.map(q => q[1]);
    return this.fill((x, y) => { for (let i = 0; i < n; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1], dx = bx - ax, dy = by - ay; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); if (Math.hypot(x - ax - dx * t, y - ay - dy * t) <= r0 + (r1 - r0) * (i + t) / n) return true; } return false; },
      Math.min(...xs) - r, Math.min(...ys) - r, Math.max(...xs) + r, Math.max(...ys) + r, ramp, o);
  }
  dot(x, y, c, w = 1, h = 1) { x = Math.round(x + this.ox); y = Math.round(y + this.oy); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (x + i >= 0 && x + i < this.w && y + j >= 0 && y + j < this.h) this.px[(y + j) * this.w + x + i] = c; return this; }
  done(line = '#130f1c') {
    const cv = document.createElement('canvas'); cv.width = this.w; cv.height = this.h; const g = cv.getContext('2d'), im = g.createImageData(this.w, this.h), P = this.px, w = this.w;
    for (let i = 0; i < P.length; i++) {
      const x = i % w; let c = P[i];
      if (!c && ((x && P[i - 1]) || (x < w - 1 && P[i + 1]) || P[i - w] || P[i + w])) c = line;
      if (c) { const [r, gg, b] = hex(c); im.data.set([r, gg, b, 255], i * 4); }
    }
    g.putImageData(im, 0, 0); return cv;
  }
}
const eye = (p, x, y, c = '#fff6c2') => p.dot(x, y, '#130f1c', 2, 3).dot(x, y, c);

// ---- Heroes: 64x56, facing left, feet at y 53. pose: idle0 idle1 strike cast guard down
function lantern(p, x, y) { p.limb([[x, y - 3], [x, y]], .6, .6, R.iron).poly([[x - 3, y], [x + 3, y], [x + 4, y + 7], [x - 4, y + 7]], R.flame, { lift: .2 }).dot(x - 4, y + 7, R.iron[1], 8, 1).dot(x - 3, y - 1, R.iron[2], 6, 1); }
const HERO_ART = {
  wren(p, q) {
    const s = q === 'strike', c = q === 'cast', g = q === 'guard', b = q === 'idle1' ? 1 : 0, d = s ? -4 : 0;
    const pole = (x0, y0, x1, y1) => p.limb([[x0, y0], [x1, y1]], 1, 1, R.wood);
    if (!s) { const px = g ? 22 : 20, top = c ? 3 : 9 + b; pole(px, 50 - (c ? 8 : 0), px, top + 2); p.limb([[px, top + 2], [px - 3, top], [px - 7, top + 2]], 1, .7, R.iron); lantern(p, px - 7, top + 6); }
    p.limb([[36 + (s ? 5 : 1), 42], [38 + (s ? 6 : 1), 51]], 2.6, 2.2, R.night).ell(37 + (s ? 6 : 1), 52, 4, 1.9, R.wood);
    p.limb([[31 + d, 42], [29 + d, 51]], 2.6, 2.2, R.night).ell(28 + d, 52, 4, 1.9, R.wood);
    p.oy = b; p.ox = d;
    p.poly([[29, 25], [38, 25], [45, 46], [39, 44], [36, 48], [32, 44], [25, 47]], R.ochre);         // oilskin coat
    p.limb([[33, 28], [32, 44]], .5, .5, R.wood, { sep: 0 }).dot(30, 32, R.brass[4]).dot(30, 37, R.brass[4]);
    p.limb([[28, 26], [34, 27], [39, 25]], 2.3, 2.3, R.teal);                                      // scarf
    p.limb([[38, 26], [44, 30 + b], [46, 35]], 1.8, 1, R.teal);
    p.ell(33, 19, 5.6, 5.8, R.skinB).poly([[31, 13], [39, 14], [41, 24], [36, 23], [35, 18]], R.night);
    eye(p, 30, 19).dot(29, 23, R.skinB[1], 2, 1);
    p.poly([[21, 15], [27, 13], [40, 13], [46, 16], [40, 17], [26, 17]], R.teal).poly([[27, 14], [30, 5], [37, 7], [40, 14]], R.teal).dot(28, 12, R.coral[3], 11, 1); // storm hat
    if (s) { p.limb([[30, 30], [22, 31]], 2.2, 2, R.ochre); p.ox = 0; p.oy = 0; pole(38, 27, 8, 36); p.limb([[8, 36], [3, 36], [2, 41]], 1.2, .8, R.iron); lantern(p, 13, 39); p.ell(17, 32, 2.2, 2.2, R.skinB); }
    else { p.limb([[31, 29], [26, 33], [21, g ? 26 : 31]], 2.3, 2, R.ochre).ell(20.5, g ? 26 : 31, 2.2, 2.2, R.skinB); }
  },
  osk(p, q) {
    const s = q === 'strike', c = q === 'cast', g = q === 'guard', b = q === 'idle1' ? 1 : 0, d = s ? -4 : 0;
    p.ox = d;
    if (!s) { const y = c ? 10 : 24; p.limb([[47, 44 - (c ? 10 : 0)], [50, y]], 1.2, 1.2, R.wood).poly([[44, y - 2], [48, y - 11], [53, y - 11], [58, y - 1], [56, y + 1], [45, y + 1]], R.brass).ell(51, y + 2, 2, 2, R.iron); }
    p.limb([[39, 40], [41 + (s ? 5 : 0), 50]], 4.4, 4, R.iron).ell(41 + (s ? 5 : 0), 51, 6, 2.8, R.rust);
    p.limb([[28, 40], [26, 50]], 4.4, 4, R.iron).ell(24.5, 51, 6, 2.8, R.rust);
    p.oy = b;
    p.ell(34, 33, 12, 11.5, R.sea).limb([[23, 38], [34, 41], [45, 38]], 1.6, 1.6, R.wood).ell(33, 41, 2.5, 2.2, R.brass);
    p.ell(34, 23, 11, 3.5, R.brass).ell(33, 14, 10, 9.8, R.brass);                                 // helmet
    p.ell(28, 14, 5.8, 6, R.iron).ell(27.5, 14, 4.2, 4.4, R.flame, { lift: .1 }).limb([[27.5, 10], [27.5, 18]], .5, .5, R.iron, { sep: 0 });
    p.ell(39, 14, 2.6, 3, R.iron).limb([[36, 5], [43, 3], [48, 8], [47, 20]], 1.3, 1.1, R.rust);
    p.limb([[43, 28], [48, 34], [47, 39 - (c ? 10 : 0)]], 3.6, 3, R.sea).ell(47, 40 - (c ? 10 : 0), 3, 3, R.brass);
    if (s) { p.limb([[26, 30], [15, 27]], 3.4, 3, R.sea); p.limb([[17, 27], [9, 18]], 1.2, 1.2, R.wood).poly([[1, 17], [5, 8], [10, 7], [16, 15], [14, 18], [3, 20]], R.brass).ell(7, 20, 2, 2, R.iron).ell(15, 27, 3, 3, R.brass); }
    else { const x = g ? 15 : 21; p.limb([[25, 28], [x + 2, 33]], 3.6, 3, R.sea).ell(x, 34, 6.5, g ? 13 : 10, R.iron).ell(x, 34, 4, g ? 9.5 : 7, R.rust).ell(x, 34, 1.8, 2.2, R.brass); } // hatch shield
  },
  ilse(p, q) {
    const s = q === 'strike', c = q === 'cast', g = q === 'guard', b = q === 'idle1' ? 1 : 0, d = s ? -3 : 0;
    p.ox = d; p.oy = b;
    p.limb([[37, 16], [44, 22], [42, 31], [47, 37]], 3.6, 1.2, R.ghost);                           // long braid
    p.oy = 0; p.ell(29, 52, 3.6, 1.8, R.wood).ell(37, 52, 3.6, 1.8, R.wood); p.oy = b;
    p.poly([[30, 25], [38, 25], [41, 36], [46, 51], [23, 51], [28, 36]], R.sea).poly([[31, 34], [36, 34], [38, 51], [28, 51]], R.bone);
    for (let i = 0; i < 4; i++) p.dot(29 + i * 2.6, 47 + (i % 2), R.sea[3], 2, 1);
    p.poly([[25, 30], [29, 24], [39, 24], [44, 32], [38, 30], [34, 33], [30, 30]], R.teal).ell(33, 27, 1.6, 1.6, R.bone); // shawl + shell clasp
    p.ell(33, 18, 5.6, 5.9, R.skinA).poly([[27, 17], [28, 11], [34, 9], [40, 12], [41, 21], [37, 22], [36, 16], [31, 14]], R.ghost);
    eye(p, 30, 18, '#94cfdc').dot(29, 22, R.skinA[1], 2, 1);
    p.limb([[38, 14], [43, 8], [42, 3]], .9, .6, R.coral).limb([[42, 9], [47, 7]], .7, .5, R.coral);   // coral hairpin
    const hy = c ? 24 : g ? 26 : 31, hx = s ? 16 : c ? 22 : 23;
    p.limb([[39, 28], [42, 34], [40, 38]], 2, 1.8, R.teal).ell(40, 38, 1.8, 1.8, R.skinA);
    p.limb([[30, 28], [26, 31], [hx, hy]], 2, 1.8, R.teal);
    p.limb(s ? [[26, 36], [9, 23]] : [[hx, hy + 20 - (c ? 4 : 0)], [hx - 1, hy - 14]], 1, 1, R.wood);
    const tx = s ? 7 : hx - 2, ty = s ? 20 : hy - 17;
    p.ell(tx, ty, 5.5, 5, R.bone).ell(tx + .5, ty + .5, 3.2, 2.8, R.coral).ell(tx + 1, ty + 1, 1.3, 1.2, R.bone);          // nautilus head
    p.ell(hx, hy, 1.9, 1.9, R.skinA);
    if (c) for (const [x, y] of [[12, 12], [9, 26], [31, 2]]) p.ell(x, y, 1.8, 1.8, R.glass);
  },
  nell(p, q) { // stand-in shown when custom/nell.png is absent
    const b = q === 'idle1' ? 1 : 0, d = q === 'strike' ? -4 : 0, c = q === 'cast';
    p.ox = d; p.limb([[35, 42], [37, 51]], 2.4, 2, R.night).ell(36, 52, 4, 1.8, R.iron).limb([[30, 42], [28, 51]], 2.4, 2, R.night).ell(27, 52, 4, 1.8, R.iron);
    p.oy = b; p.poly([[28, 25], [38, 25], [42, 43], [25, 43]], R.leaf).limb([[29, 37], [39, 37]], 1, 1, R.wood);
    p.ell(33, 18, 6, 6, R.skinA).poly([[27, 17], [28, 10], [38, 9], [42, 16], [40, 24], [37, 17], [31, 13]], R.rust).limb([[27, 15], [40, 14]], 1, 1, R.iron).ell(29, 15, 2.2, 2.2, R.glass); eye(p, 30, 18);
    p.limb([[30, 29], [c ? 20 : 24, c ? 24 : 35]], 2.2, 1.8, R.leaf).ell(c ? 19 : 23, c ? 23 : 36, 2, 2, R.skinA);
    p.ox = 0; p.ell(c ? 14 : 48, c ? 14 : 20 - b * 2, 4.5, 4, R.brass).ell(c ? 13 : 47, c ? 14 : 20 - b * 2, 1.8, 1.8, R.glass);
  },
  mott(p, q) {
    const s = q === 'strike', c = q === 'cast', g = q === 'guard', b = q === 'idle1' ? 1 : 0, d = s ? -6 : 0;
    p.ox = d;
    p.limb([[38, 44], [46, 48], [53, 46 - b * 2], [57, 40 - b * 2]], 3.6, 1.5, R.fur);              // rudder tail
    p.limb([[38, 44], [39 + (s ? 5 : 0), 51]], 2.8, 2.2, R.fur).ell(38 + (s ? 5 : 0), 52, 4, 1.8, R.fur);
    p.limb([[31, 44], [29, 51]], 2.8, 2.2, R.fur).ell(28, 52, 4, 1.8, R.fur);
    p.oy = b + (g ? 2 : 0);
    p.ell(35, 38, 7.5, 9, R.fur).ell(32.5, 39, 4.2, 7, R.bone, { sep: 0 });
    p.poly([[29, 29], [41, 29], [44, 43], [37, 45], [36, 33]], R.leaf);                              // waistcoat
    p.limb([[30, 31], [42, 41]], 1, 1, R.wood).poly([[39, 38], [48, 38], [48, 46], [39, 46]], R.wood).poly([[39, 38], [48, 38], [43.5, 42]], R.ochre).dot(43, 42, R.brass[4]);
    p.ell(38, 15, 2.4, 2.4, R.fur).ell(33, 21, 8, 7, R.fur).ell(28, 23.5, 4.6, 3.6, R.bone).ell(24.5, 21.8, 1.7, 1.3, R.night);
    p.ell(33.5, 14.5, 2.4, 2.4, R.fur); eye(p, 29, 18).dot(26, 25, R.fur[0], 3, 1).dot(29, 23, R.fur[1]).dot(31, 24, R.fur[1]);
    p.limb([[27, 29], [34, 30.5], [41, 28]], 2, 2, R.coral).limb([[40, 28], [46, 26 + b], [51, 28 + b * 2]], 1.8, 1, R.coral);
    const hook = (x, y, k) => p.limb([[x, y], [x - 5 * k, y - 2], [x - 9 * k, y - 6], [x - 6 * k, y - 10]], 1.2, .5, R.iron).ell(x, y, 2.1, 2.1, R.fur);
    if (s) { p.limb([[31, 33], [22, 31]], 2.2, 2, R.fur).limb([[31, 36], [21, 39]], 2.2, 2, R.fur); hook(20, 31, 1); hook(19, 40, 1); }
    else if (c) { p.limb([[30, 33], [23, 24]], 2.2, 2, R.fur); hook(23, 23, 1); p.limb([[39, 33], [44, 27]], 2.2, 2, R.fur).ell(45, 25, 2.1, 2.1, R.fur); }
    else { p.limb([[30, 33], [25, 37]], 2.2, 2, R.fur); hook(24, g ? 31 : 37, 1); p.limb([[38, 35], [36, 40]], 2.2, 2, R.fur); hook(33, 42, .9); }
  },
};

// ---- Foes: [width, height, painter(p, f)], facing right, f = idle frame 0/1
const FOE_ART = {
  mudgill: [52, 44, (p, f) => { p.oy = f;
    p.poly([[12, 14], [6, 6], [14, 9], [16, 2], [21, 8], [26, 3], [28, 11]], R.coral); p.limb([[13, 34], [8, 41]], 3.5, 3, R.mud).ell(8, 42 - f, 5, 2, R.mud);
    p.ell(24, 26, 16, 14, R.mud).ell(28, 31, 10, 8, R.bone, { sep: 0 }).limb([[34, 34], [38, 41]], 3.5, 3, R.mud).ell(39, 42 - f, 5.5, 2, R.mud);
    p.ell(35, 14, 5.5, 5.5, R.mud).ell(36, 14, 3.4, 3.6, R.flame, { lift: .2 }).dot(37, 12, '#130f1c', 2, 4); p.limb([[25, 25], [34, 28], [42, 23]], 1.1, 1.1, R.coral);
    for (const [x, y] of [[14, 20], [19, 15], [12, 28]]) p.ell(x, y, 1.6, 1.4, R.leaf); for (const x of [29, 33, 37]) p.dot(x, 28 - (x > 35), R.bone[4], 1, 2); }],
  wisp: [38, 46, (p, f) => {
    for (const [x, t] of [[10, 18], [28, 20], [14, 10], [24, 12]]) p.limb([[19, 44], [x + 4, 32], [x + f, t]], 1.1, .6, R.leaf);
    p.poly([[19, 4 + f * 2], [25, 14], [30, 12], [29, 26], [24, 34], [14, 34], [9, 26], [9, 15], [14, 18]], R.flame, { lift: .05 }).ell(19, 25, 6, 7, R.flame, { lift: .35, sep: 0 });
    p.dot(18, 22, '#5b1626', 2, 5).dot(24, 22, '#5b1626', 2, 5).dot(20, 30, '#5b1626', 4, 1); }],
  shellback: [60, 46, (p, f) => { for (const x of [16, 24, 36, 44]) p.limb([[x, 34], [x + (x < 30 ? -7 : 6), 37], [x + (x < 30 ? -9 : 9), 43]], 1.8, 1, R.coral);
    p.oy = f; p.ell(30, 32, 18, 9, R.coral); p.poly([[10, 29], [14, 16], [24, 7], [36, 6], [46, 15], [50, 29], [30, 33]], R.iron);
    for (const [x, y] of [[22, 17], [34, 13], [41, 22], [29, 25], [17, 25]]) p.ell(x, y, 3, 2.6, R.leaf);
    p.poly([[27, 9], [29, 0], [32, 9]], R.bone).poly([[37, 10], [42, 3], [42, 12]], R.bone); p.limb([[40, 31], [42, 26]], .8, .8, R.coral).limb([[46, 32], [49, 27]], .8, .8, R.coral); eye(p, 42, 23).dot(49, 24, '#fff6c2', 2, 3).dot(50, 25, '#130f1c');
    p.limb([[44, 36], [51, 34 - f * 2]], 2.2, 2.2, R.coral).ell(53, 29 - f * 2, 5.5, 5, R.coral).poly([[54, 30 - f * 2], [60, 22 - f * 2], [60, 30 - f * 2]], R.night, { sep: 0 }); }],
  stilt: [52, 72, (p, f) => { p.limb([[22, 40], [18, 54], [22, 70]], 1.2, .9, R.bone).limb([[22, 70], [27, 70]], .9, .6, R.bone).limb([[27, 40], [31, 55], [28, 70]], 1.2, .9, R.bone).limb([[28, 70], [34, 70]], .9, .6, R.bone);
    p.oy = f; p.poly([[2, 40], [8, 28], [20, 24], [32, 30], [31, 42], [20, 46], [12, 42]], R.plum).poly([[1, 42], [12, 32], [24, 33], [18, 42], [8, 45]], R.night);
    p.limb([[29, 34], [34, 26], [30, 18], [34, 11]], 3, 2.2, R.plum); p.ell(35, 10, 5.5, 4.8, R.bone).poly([[38, 7], [51, 12 + f], [39, 13]], R.ochre); p.ell(36, 9, 1.8, 2, R.night).dot(36, 8, '#f79438');
    p.poly([[32, 6], [25, 0], [36, 4]], R.coral).poly([[31, 9], [23, 6], [33, 6]], R.coral); }],
  clerk: [48, 58, (p, f) => { p.oy = f; p.poly([[14, 20], [32, 20], [37, 40], [33, 54], [29, 47], [25, 56], [20, 47], [15, 55], [10, 42]], R.ghost);
    p.poly([[16, 22], [22, 22], [23, 40], [15, 40]], R.teal).poly([[31, 22], [26, 22], [26, 40], [33, 40]], R.teal).poly([[22, 22], [26, 22], [25, 33]], R.coral);
    p.ell(24, 13, 8, 8.5, R.ghost).poly([[14, 9], [33, 8], [31, 1], [18, 1]], R.night).dot(16, 7, R.brass[3], 16, 1); p.ell(22, 13, 2.2, 2.4, R.night).ell(28.5, 13, 2.4, 2.6, R.night).dot(29, 12, '#fff6c2').dot(22, 12, '#fff6c2'); p.dot(24, 18, '#24474f', 5, 1);
    p.limb([[32, 25], [39, 31]], 2.4, 2, R.teal).poly([[33, 29], [46, 27], [47, 38], [34, 40]], R.wood).poly([[35, 29], [45, 28], [45, 31], [35, 33]], R.bone).ell(40, 33, 2, 2, R.ghost); p.limb([[15, 25], [9, 33], [14, 36]], 2.4, 1.8, R.teal); }],
  lampjaw: [68, 54, (p, f) => { p.oy = f; p.poly([[12, 28], [0, 14], [3, 30], [0, 46]], R.sea).poly([[24, 13], [30, 3], [40, 12]], R.sea); p.ell(34, 30, 24, 19, R.sea).ell(37, 40, 17, 9, R.teal, { sep: 0 });
    p.poly([[34, 30], [60, 24], [57, 40], [44, 44]], R.night); for (let i = 0; i < 5; i++) { const x = 38 + i * 4.6; p.poly([[x, 29 - i], [x + 3, 28 - i], [x + 1.5, 36 - i]], R.bone).poly([[x + 1, 43 - i * .6], [x + 4, 42 - i * .6], [x + 2.5, 36]], R.bone); }
    p.ell(41, 19, 4.6, 4.8, R.bone).dot(42, 17, '#130f1c', 2, 4); p.limb([[33, 12], [42, 2], [56, 4], [60, 10]], 1.1, .7, R.sea).ell(61, 13, 4.2, 4.2, R.flame, { lift: .2 }); p.poly([[24, 36], [14, 46], [28, 44]], R.teal); }],
  sentinel: [56, 66, (p, f) => { p.limb([[21, 46], [19, 60]], 4.5, 4, R.rust).poly([[11, 65], [13, 59], [25, 59], [27, 65]], R.iron).limb([[36, 46], [38, 60]], 4.5, 4, R.rust).poly([[31, 65], [33, 59], [45, 59], [48, 65]], R.iron);
    p.oy = f; p.limb([[12, 24], [7, 36], [10, 46]], 4, 3.4, R.iron).ell(10, 47, 5, 4.6, R.rust); p.poly([[11, 18], [43, 16], [46, 32], [40, 49], [16, 49], [9, 32]], R.rust); p.ell(28, 33, 8, 8, R.iron).ell(28, 33, 5.4, 5.4, R.flame); for (const y of [30, 33, 36]) p.dot(23, y, R.iron[0], 11, 1);
    for (const [x, y] of [[14, 21], [40, 20], [18, 45], [37, 45]]) p.ell(x, y, 1.4, 1.4, R.brass); p.poly([[20, 16], [22, 5], [35, 4], [39, 15]], R.iron).dot(27, 9, '#f79438', 9, 2); p.limb([[24, 5], [22, 0]], 1.4, 1.2, R.rust);
    p.limb([[43, 23], [50, 32], [48, 42]], 4.2, 3.6, R.iron).ell(48, 44, 6, 5.5, R.rust); p.poly([[38, 47], [18, 49], [24, 55], [34, 55]], R.leaf); }],
  eel: [60, 50, (p, f) => { p.limb([[4, 46], [22, 47], [36, 43], [33, 33], [18, 32], [14, 22], [26, 14 + f], [42, 14 + f]], 3, 6.4, R.teal); p.limb([[8, 44], [22, 45], [33, 42], [31, 35], [17, 32]], .8, .8, R.flame, { sep: 0 });
    p.oy = f; p.poly([[24, 9], [18, 1], [34, 8]], R.coral); p.ell(45, 14, 9, 7.4, R.teal).poly([[44, 15], [58, 11], [57, 19], [47, 20]], R.night); for (const x of [47, 51, 55]) p.poly([[x, 13], [x + 2, 13], [x + 1, 17]], R.bone); eye(p, 45, 8, '#ffce5c'); for (const [x, y] of [[8, 34], [25, 24], [49, 28]]) p.limb([[x, y], [x + 3, y - 3], [x + 2, y - 1], [x + 6, y - 5]], .6, .4, R.flame); }],
  acolyte: [50, 66, (p, f) => { p.oy = f; p.poly([[17, 22], [31, 22], [36, 44], [42, 64 - f], [6, 64 - f], [12, 44]], R.coral).poly([[21, 24], [28, 24], [30, 64 - f], [18, 64 - f]], R.wax); for (const x of [8, 14, 34]) p.ell(x + 2, 63 - f, 5, 2, R.wax);
    p.poly([[16, 24], [17, 8], [31, 8], [32, 24], [28, 27], [24, 24], [20, 28]], R.wax); p.limb([[24, 8], [24, 5]], .6, .6, R.night).poly([[24, -2 + f], [28, 4], [24, 8], [20, 4]], R.flame, { lift: .2 }); p.dot(23, 15, '#130f1c', 2, 4).dot(28, 15, '#130f1c', 2, 4).dot(25, 21, '#5b1626', 3, 2);
    p.limb([[31, 28], [41, 30]], 3, 2.4, R.coral).limb([[42, 30], [42, 42 + f * 2]], .5, .5, R.brass).ell(42, 46 + f * 2, 4, 4.4, R.brass).dot(40, 46 + f * 2, '#f79438', 4, 2); p.limb([[17, 28], [11, 38], [18, 42]], 3, 2.2, R.coral); }],
  moth: [66, 62, (p, f) => { const k = f * 5; p.poly([[30, 26], [8, 4 + k], [1, 14 + k], [5, 30 + k], [28, 34]], R.plum).poly([[30, 32], [8, 36 + k], [10, 52], [22, 54], [32, 40]], R.brass).poly([[37, 26], [56, 3 + k], [65, 14 + k], [60, 30 + k], [38, 34]], R.plum).poly([[37, 33], [58, 36 + k], [55, 51], [44, 54], [35, 40]], R.brass);
    for (const x of [13, 53]) p.ell(x, 19 + k, 5, 5, R.bone).ell(x, 19 + k, 3, 3, R.coral).ell(x, 19 + k, 1.2, 1.2, R.night); p.poly([[27, 26], [40, 26], [44, 48], [23, 48]], R.brass).ell(33.5, 48, 11, 2.6, R.brass).ell(33.5, 52, 2.6, 3, R.iron); p.dot(27, 40, R.brass[1], 13, 1);
    p.ell(34, 21, 7, 6.4, R.bone).ell(32, 21, 2.2, 2.6, R.coral).ell(38, 21, 2.2, 2.6, R.coral); p.limb([[31, 16], [26, 7], [21, 8]], .8, .6, R.bone).limb([[37, 16], [42, 7], [47, 8]], .8, .6, R.bone); }],
  glass: [58, 72, (p, f) => { p.poly([[20, 46], [28, 46], [25, 70], [15, 70]], R.glass).poly([[31, 46], [39, 46], [45, 70], [34, 70]], R.glass); p.oy = f; p.poly([[15, 22], [6, 40], [4, 60], [16, 48]], R.sea);
    p.poly([[15, 20], [28, 15], [43, 20], [39, 40], [41, 50], [17, 50], [20, 38]], R.glass).poly([[28, 17], [36, 22], [29, 44], [23, 24]], R.sea).poly([[28, 22], [32, 25], [29, 33], [26, 26]], R.coral);
    p.poly([[8, 24], [14, 12], [23, 20], [18, 30]], R.glass).poly([[36, 19], [46, 11], [50, 24], [42, 30]], R.glass); p.poly([[21, 15], [22, 4], [30, -2], [37, 5], [37, 15], [30, 19]], R.glass).poly([[28, 8], [38, 8], [37, 11], [28, 11]], R.night).dot(33, 9, '#f2815c', 3, 1);
    p.limb([[45, 28], [48, 38]], 3, 2.6, R.glass).poly([[46, 40], [51, 40], [56, 4], [52, 0], [49, 8]], R.glass).limb([[43, 40], [54, 41]], 1.2, 1.2, R.sea); }],
  toll: [92, 78, (p, f) => { p.limb([[24, 58], [12, 72]], 8, 6, R.leaf).ell(13, 74, 11, 3, R.leaf); p.oy = f; p.ell(44, 48, 33, 27, R.leaf).ell(50, 56, 24, 17, R.wax, { sep: 0 }); p.oy = 0; p.limb([[68, 58], [74, 71]], 8, 6, R.leaf).ell(75, 74, 12, 3, R.leaf); p.oy = f;
    p.poly([[20, 46], [46, 54], [78, 44], [70, 58], [46, 63], [28, 57]], R.coral).poly([[27, 51], [46, 57], [72, 50], [66, 56], [46, 60], [32, 55]], R.night); for (const [x, y] of [[38, 57], [46, 58], [54, 57]]) p.ell(x, y, 2.6, 1.8, R.brass);
    for (const x of [36, 63]) p.ell(x, 24, 9, 9, R.leaf).ell(x + 1, 24, 6.4, 6.6, R.flame, { lift: .15 }).dot(x - 2, 23, '#130f1c', 8, 3); for (const [x, y] of [[16, 40], [22, 32], [14, 52], [74, 36]]) p.ell(x, y, 2.4, 2, R.mud);
    p.poly([[36, 16], [38, 3], [60, 3], [63, 16]], R.plum).ell(49.5, 16, 19, 3.4, R.plum).dot(37, 12, R.brass[3], 26, 2).ell(50, 9, 3, 3, R.brass); }],
  barnacle: [92, 88, (p, f) => { for (const [x, y] of [[8, 80], [24, 85], [66, 85], [86, 78]]) p.limb([[46, 66], [(46 + x) / 2, y + 3 - f], [x, y - 6 + f * 3]], 5, 1.6, R.plum); p.oy = f;
    p.poly([[10, 74], [18, 38], [32, 18], [60, 16], [74, 38], [84, 74], [48, 82]], R.iron); for (const [x, y, r] of [[22, 60, 7], [70, 62, 7.5], [34, 32, 6], [60, 30, 6.5], [18, 46, 4], [76, 48, 4.4], [47, 20, 5]]) p.poly([[x - r, y + r], [x - r * .5, y - r], [x + r * .5, y - r], [x + r, y + r]], R.bone).ell(x, y - r * .8, r * .55, r * .4, R.plum);
    p.ell(48, 56, 18, 15, R.wax).ell(49, 57, 13.5, 11, R.night); for (const [x, y] of [[43, 51], [53, 49], [49, 58], [58, 58]]) p.ell(x, y, 2.6, 2.6, R.flame, { lift: .2 }).dot(x, y - 1, '#130f1c', 1, 2); for (let i = 0; i < 5; i++) p.limb([[40 + i * 5, 14], [36 + i * 6, 7], [40 + i * 6 + f * 2, 0]], 1, .5, R.coral); }],
  unlit: [70, 84, (p, f) => { p.limb([[56, 82], [56, 12]], 1.4, 1.4, R.night).limb([[56, 12], [61, 7], [66, 12]], 1.4, .9, R.iron).poly([[62, 15], [69, 15], [70, 25], [61, 25]], R.sea).dot(65, 18, '#94cfdc', 2, 4);
    p.oy = f; p.poly([[24, 30], [42, 30], [50, 54], [58, 82 - f], [46, 76], [38, 83 - f], [30, 75], [20, 83 - f], [16, 76], [4, 82 - f], [15, 54]], R.night); for (const [x, y] of [[10, 66], [48, 62], [22, 72]]) p.poly([[x, y], [x + 4, y - 7], [x + 5, y + 3]], R.plum);
    p.ell(34, 23, 9, 10, R.night).poly([[14, 17], [25, 14], [46, 14], [58, 19], [46, 20], [24, 20]], R.plum).poly([[25, 15], [29, 1], [40, 4], [46, 15]], R.plum); p.dot(33, 23, '#94cfdc', 3, 2).dot(39, 23, '#94cfdc', 3, 2); p.limb([[41, 35], [48, 44], [56, 42]], 4, 2.4, R.night).ell(56, 42, 2.8, 2.6, R.ghost).limb([[23, 35], [12, 48], [16, 58]], 4, 2, R.night).limb([[16, 58], [13, 66]], 1, .5, R.ghost).limb([[17, 58], [18, 67]], 1, .5, R.ghost); }],
  vesper: [128, 124, (p, f) => { for (const s of [-1, 1]) { const x = 64 + s * 38; p.limb([[64 + s * 26, 44], [x + s * 10, 60], [x + s * 8, 86 + f * 2]], 6, 4, R.teal); for (const k of [-5, 0, 5]) p.limb([[x + s * 8, 86 + f * 2], [x + s * 8 + k, 96], [x + s * 6 + k * 1.4, 106 + f * 2]], 2.6, .9, R.ghost); }
    p.oy = f; p.limb([[50, 14], [52, 5], [64, 2], [76, 5], [78, 14]], 3, 3, R.iron); p.poly([[46, 14], [82, 14], [90, 40], [95, 76], [108, 100], [20, 100], [33, 76], [38, 40]], R.brass); p.ell(64, 100, 45, 9, R.brass).ell(64, 102, 37, 6, R.night);
    for (const y of [24, 80]) p.limb([[y < 50 ? 44 : 34, y], [64, y + 4], [y < 50 ? 84 : 94, y]], 1.6, 1.6, R.wood); p.ell(64, 111, 8, 9, R.iron); p.poly([[84, 100], [79, 84], [84, 74], [78, 58], [82, 74], [76, 84]], R.night);
    p.ell(53, 46, 7, 9, R.night).ell(77, 45, 7, 9, R.night).ell(54, 48, 3.4, 4, R.ghost, { lift: .2 }).ell(78, 47, 3.4, 4, R.ghost, { lift: .2 }); p.ell(66, 66, 9, 7, R.night); for (const x of [60, 65, 70]) p.dot(x, 60, R.bone[3], 2, 3); for (const [x, y] of [[42, 72], [90, 88], [48, 90], [44, 34]]) p.ell(x, y, 3.4, 2.6, R.leaf);
    for (const x of [30, 46, 88]) p.limb([[x, 96], [x - 3, 106], [x + f * 2, 116]], 1.6, .8, R.leaf); }],
  astronomer: [112, 128, (p, f) => { p.oy = f; p.poly([[42, 48], [68, 48], [78, 80], [94, 126 - f], [16, 126 - f], [32, 80]], R.plum).poly([[50, 52], [60, 52], [66, 126 - f], [44, 126 - f]], R.night); for (const [x, y] of [[52, 70], [57, 82], [51, 95], [60, 104], [54, 116], [30, 108], [76, 98], [38, 84], [72, 116]]) p.dot(x, y, '#fff6c2').dot(x - 1, y, R.ochre[3]).dot(x + 1, y, R.ochre[3]);
    p.poly([[26, 60], [38, 44], [55, 50], [72, 44], [86, 60], [70, 58], [55, 64], [40, 58]], R.bone);
    const ring = (rx, ry, t, r) => { const a = []; for (let i = 0; i <= 28; i++) { const u = i / 28 * Math.PI * 2, x = Math.cos(u) * rx, y = Math.sin(u) * ry; a.push([55 + x * Math.cos(t) - y * Math.sin(t), 25 + x * Math.sin(t) + y * Math.cos(t)]); } p.limb(a, r, r, R.brass); };
    ring(24, 8, .5 + f * .1, 1.3); p.ell(55, 25, 13, 13, R.night).ell(58, 24, 7, 7.4, R.bone).ell(60, 24, 4, 4.4, R.coral).dot(60, 22, '#130f1c', 2, 5); for (const [x, y] of [[46, 18], [48, 32], [60, 14]]) p.dot(x, y, '#fff6c2'); ring(24, 7, -.6 - f * .1, 1.2); p.ell(77, 12 + f * 3, 3, 3, R.coral).ell(34, 38 - f * 2, 2.4, 2.4, R.glass);
    p.limb([[76, 56], [90, 68], [99, 58]], 5, 3, R.plum); for (const [x, y] of [[104, 48], [108, 55], [107, 62]]) p.limb([[99, 58], [x, y]], 1.6, .8, R.ghost); p.limb([[34, 56], [16, 72], [20, 86]], 5, 3, R.plum).limb([[20, 86], [10, 104]], 1.1, 1.1, R.brass).limb([[20, 86], [30, 104]], 1.1, 1.1, R.brass).ell(20, 85, 2.8, 2.8, R.ghost); }],
  ninth: [140, 124, (p, f) => { p.limb([[4, 112], [18, 80], [36, 74], [50, 92], [48, 120]], 7, 12, R.sea).limb([[48, 120], [36, 92], [40, 52], [66, 28 + f], [92, 30 + f]], 17, 13, R.sea).limb([[58, 116], [50, 92], [53, 60], [70, 42 + f]], 7, 5, R.ghost, { sep: 0 });
    for (const [x, y] of [[24, 88], [22, 66], [30, 46], [46, 28]]) p.poly([[x + 6, y + 10], [x - 12, y - 6 + f], [x + 12, y - 4]], R.coral); p.oy = f; p.ell(96, 30, 22, 17, R.sea); p.poly([[88, 32], [134, 22], [138, 32], [126, 48], [98, 54]], R.night);
    p.poly([[84, 16], [112, 10], [138, 22], [137, 28], [108, 32], [88, 32]], R.sea).poly([[90, 48], [124, 44], [130, 50], [112, 60], [92, 58]], R.sea); for (let i = 0; i < 6; i++) { p.poly([[100 + i * 6.4, 30 - i * .7], [105 + i * 6.4, 29 - i * .7], [103 + i * 6.4, 39 - i]], R.bone); if (i < 5) p.poly([[99 + i * 5.6, 49 - i * .6], [103 + i * 5.6, 49 - i * .6], [102 + i * 5.6, 41]], R.bone); }
    p.ell(104, 19, 5, 4.6, R.flame, { lift: .2 }).dot(105, 16, '#130f1c', 2, 6); p.poly([[86, 16], [70, 0], [96, 10]], R.bone).poly([[96, 12], [90, -4], [106, 9]], R.bone); p.limb([[126, 50], [130, 62], [124, 70]], 1, .6, R.ghost).limb([[116, 56], [118, 68], [112, 76]], 1, .6, R.ghost);
    p.oy = 0; for (let i = 0; i < 9; i++) p.ell(6 + i * 15, 121 - (i % 2) * 3, 11, 5, R.ghost); }],
};
const PROP_ART = {
  shop: [70, 58, (p, f) => { p.poly([[4, 56], [14, 46], [52, 44], [60, 34], [68, 36], [66, 50], [56, 56]], R.wax); p.oy = f; p.ell(30, 28, 22, 20, R.coral).ell(32, 29, 14.5, 13, R.ochre).ell(33, 30, 8, 7, R.coral).ell(34, 31, 3, 3, R.ochre);
    p.poly([[10, 10], [48, 10], [44, 4], [14, 4]], R.teal).limb([[8, 12], [8, 22]], .6, .6, R.brass).ell(8, 25, 3, 3.4, R.brass).limb([[50, 14], [53, 24]], .6, .6, R.brass).ell(53, 27, 3, 3, R.glass); p.oy = 0; p.limb([[61, 36], [58, 24 + f]], 1.2, 1, R.wax).limb([[66, 37], [67, 25 + f]], 1.2, 1, R.wax).ell(58, 22 + f, 2.6, 2.6, R.bone).ell(67, 23 + f, 2.6, 2.6, R.bone).dot(58, 22 + f, '#130f1c', 1, 2).dot(67, 23 + f, '#130f1c', 1, 2).dot(63, 43, R.wax[0], 4, 1); }],
  rest: [50, 44, (p, f) => { p.limb([[8, 40], [40, 36]], 2.6, 2.6, R.wood).limb([[10, 36], [42, 41]], 2.6, 2.6, R.wood); p.poly([[25, 4 + f * 3], [32, 14], [37, 12 + f * 3], [38, 28], [32, 37], [18, 37], [12, 28], [14, 16 - f * 2], [19, 20]], R.flame).ell(25, 29, 6, 7, R.flame, { lift: .35, sep: 0 }); }],
  treasure: [56, 42, (p, f) => { p.poly([[6, 16], [10, 4], [46, 4], [50, 16]], R.ochre); p.poly([[8, 20], [48, 20], [48, 15], [8, 15]], R.flame, { lift: .2 }); p.poly([[5, 20], [51, 20], [49, 40], [7, 40]], R.wood); for (const x of [12, 41]) p.poly([[x, 20], [x + 4, 20], [x + 4, 40], [x, 40]], R.iron); p.ell(28, 25, 4, 4.4, R.brass).dot(27, 24, '#130f1c', 2, 4); }],
  event: [50, 62, (p, f) => { p.limb([[25, 60], [25, 14]], 1.8, 1.8, R.wood).poly([[7, 12], [38, 10], [45, 17], [38, 24], [7, 23]], R.wood).poly([[42, 27], [14, 28], [7, 34], [14, 40], [42, 39]], R.wood).limb([[14, 17], [34, 17]], .5, .5, R.bone, { sep: 0 }).limb([[18, 34], [36, 33]], .5, .5, R.bone, { sep: 0 }); p.oy = f; p.ell(25, 5, 4.4, 3.8, R.plum).poly([[21, 4], [14, 6], [21, 7]], R.ochre).dot(23, 4, '#ffce5c'); }],
};
function propArt(k, f) { const id = 'prop' + k + f; if (!ART[id]) { const [w, h, fn] = PROP_ART[k], p = new Pad(w, h + 2); fn(p, f); ART[id] = p.done(); } return ART[id]; }
const ART = {};
// Optional art of your own: custom/<heroId>.png, a row of six equal frames in this order,
// facing left with feet 2px above the bottom edge. A missing file keeps the painted art.
const CUSTOM_POSES = ['idle0', 'idle1', 'strike', 'cast', 'guard', 'down'];
const HAS_DOWN = {};
function loadCustomHero(id) {
  const im = new Image();
  im.onload = () => {
    const w = im.width / CUSTOM_POSES.length;
    CUSTOM_POSES.forEach((pose, i) => { const c = document.createElement('canvas'); c.width = w; c.height = im.height; c.getContext('2d').drawImage(im, -i * w, 0); ART[id + pose] = c; });
    HAS_DOWN[id] = true;
  };
  im.src = 'custom/' + id + '.png';
}
Object.keys(HEROES).forEach(loadCustomHero);
function heroArt(id, pose) { const k = id + pose; if (!ART[k]) { const p = new Pad(64, 56); HERO_ART[id](p, pose); ART[k] = p.done(); } return ART[k]; }
function foeArt(id, f) { const k = id + '/' + f; if (!ART[k]) { const [w, h, fn] = FOE_ART[id], p = new Pad(w, h + 2); fn(p, f); ART[k] = p.done(); } return ART[k]; }

// ---- Icons, 16x16 letters-as-pixels: each letter picks a colour
const IC = { k: '#130f1c', r: '#d3503f', o: '#f79438', y: '#ffce5c', w: '#fffbe8', b: '#25598c', c: '#94cfdc', i: '#586574', l: '#cbd6d6', n: '#764727', g: '#357758', t: '#1f6b70', p: '#5a3163' };
const ICON = {
  fight: p => p.limb([[3, 13], [12, 3]], 1.2, .8, R.iron).limb([[13, 13], [4, 3]], 1.2, .8, R.iron).limb([[2, 10], [6, 14]], .8, .8, R.brass).limb([[14, 10], [10, 14]], .8, .8, R.brass),
  elite: p => p.poly([[2, 7], [1, 1], [6, 4], [10, 4], [15, 1], [14, 7], [12, 13], [8, 15], [4, 13]], R.coral).dot(4, 7, IC.y, 3, 2).dot(9, 7, IC.y, 3, 2).dot(6, 11, IC.k, 4, 1),
  boss: p => p.poly([[1, 13], [2, 4], [5, 8], [8, 2], [11, 8], [14, 4], [15, 13]], R.flame).dot(2, 12, IC.r, 12, 2),
  shop: p => p.poly([[4, 6], [12, 6], [15, 13], [12, 15], [4, 15], [1, 13]], R.wood).limb([[5, 5], [11, 5]], 1, 1, R.coral).poly([[5, 4], [4, 1], [12, 1], [11, 4]], R.wood).ell(8, 11, 2.4, 2.4, R.brass),
  event: p => p.limb([[5, 5], [6, 2], [10, 2], [11, 5], [8, 8], [8, 10]], 1.4, 1.3, R.plum).ell(8, 13.5, 1.6, 1.6, R.plum),
  rest: p => p.poly([[8, 0], [12, 6], [12, 10], [8, 12], [4, 10], [4, 6]], R.flame, { lift: .1 }).limb([[2, 14], [14, 12]], 1, 1, R.wood).limb([[2, 12], [14, 14]], 1, 1, R.wood),
  treasure: p => p.poly([[1, 8], [2, 4], [14, 4], [15, 8]], R.ochre).poly([[1, 8], [15, 8], [15, 14], [1, 14]], R.wood).dot(7, 7, IC.y, 2, 4),
  steel: p => p.poly([[13, 1], [15, 3], [7, 12], [4, 9]], R.iron).limb([[3, 8], [8, 13]], .9, .9, R.brass).limb([[5, 11], [2, 14]], 1, 1, R.wood),
  flame: p => p.poly([[8, 0], [11, 5], [13, 4], [14, 10], [11, 15], [5, 15], [2, 10], [4, 5], [6, 7]], R.flame),
  tide: p => p.poly([[8, 0], [13, 8], [12, 13], [8, 15], [4, 13], [3, 8]], R.sea).dot(6, 8, IC.w, 1, 3),
  storm: p => p.poly([[9, 0], [2, 9], [7, 9], [5, 16], [14, 6], [9, 6], [12, 0]], R.flame, { lift: .3 }),
  ward: p => p.poly([[8, 1], [14, 3], [13, 10], [8, 15], [3, 10], [2, 3]], R.sea).poly([[8, 4], [11, 5], [10, 9], [8, 11]], R.glass, { sep: 0 }),
  rage: p => p.poly([[8, 0], [14, 7], [10, 7], [10, 15], [6, 15], [6, 7], [2, 7]], R.coral),
  heal: p => p.poly([[6, 2], [10, 2], [10, 6], [14, 6], [14, 10], [10, 10], [10, 14], [6, 14], [6, 10], [2, 10], [2, 6], [6, 6]], R.leaf),
  stun: p => p.ell(8, 8, 6.5, 6.5, R.ochre).ell(8, 8, 3.6, 3.6, R.night).ell(9, 7, 1.6, 1.6, R.ochre),
  coin: p => p.ell(8, 8, 6.5, 6.5, R.brass).ell(8, 8, 3.2, 3.6, R.brass),
  oil: p => p.poly([[6, 1], [10, 1], [10, 5], [14, 9], [13, 15], [3, 15], [2, 9], [6, 5]], R.ochre).dot(6, 1, IC.n, 4, 2),
  bag: p => p.poly([[3, 6], [13, 6], [15, 15], [1, 15]], R.wood).limb([[5, 6], [5, 2], [11, 2], [11, 6]], .8, .8, R.wood).dot(7, 9, IC.y, 2, 3),
  charm: p => p.poly([[8, 4], [13, 9], [8, 15], [3, 9]], R.coral).limb([[4, 1], [8, 4], [12, 1]], .7, .7, R.brass),
  boon: p => p.poly([[8, 0], [10, 6], [16, 7], [11, 10], [13, 16], [8, 12], [3, 16], [5, 10], [0, 7], [6, 6]], R.flame, { lift: .15 }),
  self: p => p.ell(8, 8, 6.5, 6.5, R.teal).ell(8, 8, 3, 3, R.bone),
  weak: p => p.poly([[8, 15], [14, 8], [10, 8], [10, 1], [6, 1], [6, 8], [2, 8]], R.plum), soak: p => ICON.tide(p), burn: p => ICON.flame(p),
  frail: p => p.poly([[8, 1], [14, 3], [13, 10], [8, 15], [3, 10], [2, 3]], R.bone).limb([[9, 1], [6, 6], [10, 9], [7, 15]], .7, .7, R.night),
  focus: p => p.ell(8, 8, 6.8, 6.8, R.coral).ell(8, 8, 4.4, 4.4, R.bone).ell(8, 8, 2, 2, R.coral), thorns: p => p.poly([[8, 0], [10, 5], [15, 4], [12, 8], [15, 13], [10, 11], [8, 16], [6, 11], [1, 13], [4, 8], [1, 4], [6, 5]], R.plum), regen: p => ICON.heal(p),
};
const ICONURL = {};
function icon(k) { if (!ICON[k]) k = 'self'; if (!ICONURL[k]) { const p = new Pad(18, 18); p.ox = p.oy = 1; ICON[k](p); ICONURL[k] = p.done().toDataURL(); } return ICONURL[k]; }
