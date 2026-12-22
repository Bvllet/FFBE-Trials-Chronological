// Saltlantern - painted places, 320x180, dithered between a few colours each.
const SW = 320, SH = 180, FLOOR = 150;
const SCENES = {};
function paintScene(z) {
  if (SCENES[z]) return SCENES[z];
  const cv = document.createElement('canvas'); cv.width = SW; cv.height = SH; const g = cv.getContext('2d');
  let s = 77 + z * 991; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const grad = (x, y, w, h, cs, warp = () => 0) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const v = Math.max(0, Math.min(.999, j / h + warp(x + i, y + j))) * (cs.length - 1) + BAYER[((y + j) & 3) * 4 + ((x + i) & 3)] * .9; box(x + i, y + j, 1, 1, cs[Math.max(0, Math.min(cs.length - 1, Math.round(v)))]); } };
  const disc = (cx, cy, R0, cs) => { for (let y = -R0; y <= R0; y++) for (let x = -R0; x <= R0; x++) if (x * x + y * y <= R0 * R0) { const v = (x + y) / R0 * .35 + .5 + Math.sin(x * .22 + Math.sin(y * .17) * 2) * .12 + BAYER[((y & 3) * 4) + (x & 3)] * .3; box(cx + x, cy + y, 1, 1, cs[Math.max(0, Math.min(cs.length - 1, Math.floor(v * cs.length)))]); } };
  const poly = (p, c) => { // hard-edged fill
    const ys = p.map(q => q[1]); for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) { const xs = []; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y + .5) !== (p[j][1] > y + .5)) xs.push((p[j][0] - p[i][0]) * (y + .5 - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]); xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) box(xs[i], y, xs[i + 1] - xs[i] + .5, 1, c); } };
  const cloud = k => (x, y) => (Math.sin(x * .021 + y * .06 + k) + Math.sin(x * .047 - y * .09 + k * 2) * .6) * .09;

  if (z === 0) { // marsh at dusk: stilt houses over still water
    grad(0, 0, SW, 96, ['#12323f', '#1a4c56', '#2c6d6d', '#5f9480', '#b9b483', '#f0c587', '#f6a56b'], cloud(1));
    disc(86, 66, 17, ['#fff3c4', '#ffe2a0', '#fbc77e']);
    for (const [c, b, a] of [['#4d8479', 88, 7], ['#2d625f', 92, 5]]) for (let x = 0; x < SW; x++) { const h = a * (1 + Math.sin(x * .04 + a) * .6 + Math.sin(x * .13) * .25); box(x, b - h, 1, 100 - b + h, c); }
    grad(0, 96, SW, 40, ['#f0b478', '#a9a47c', '#4c8279', '#25595d', '#173f49'], (x, y) => Math.sin(y * 1.7 + x * .05) * .06);
    for (let i = 0; i < 46; i++) { const y = 97 + r() * 34; box(86 - 14 + r() * 28 - 6, y, 5 + r() * 10, 1, '#ffe2a0'); }
    const house = (x, y, w, h, c, d, k) => { for (const q of [.1, .5, .88]) box(x + w * q, y + h, k, 112 - y - h + k * 4, d); box(x, y, w, h, c); for (let i = 3; i < h; i += 4) box(x, y + i, w, 1, d); poly([[x - 4 * k, y], [x + w * .45, y - h * .8], [x + w + 4 * k, y]], d); box(x + w * .35, y + h * .3, w * .22, h * .42, '#ffce5c'); box(x + w * .45, y + h * .3, 1, h * .42, d); box(x + w * .36, 112 + k * 5, w * .2, 1, '#ffce5c'); box(x + w * .32, 115 + k * 5, w * .3, 1, '#f0b478'); };
    house(168, 72, 22, 14, '#2a5250', '#17383d', 1); house(206, 62, 34, 22, '#234548', '#112c33', 2); house(128, 78, 14, 9, '#31605b', '#1c4246', 1); house(276, 50, 46, 30, '#1c3b40', '#0c232a', 3);
    for (let i = 0; i < 90; i++) { const x = r() * SW, h = 8 + r() * 24, side = Math.abs(x - 160) / 160; if (r() > side + .15) continue; for (let j = 0; j < h; j++) box(x + Math.sin(j * .1 + i) * 1.5, 134 - j, 1, 1, '#0f2f35'); if (i % 3 === 0) box(x - .5, 134 - h, 2, 6, '#5a3a24'); }
    planks('#7a5534', '#5c3d28', '#3c281f', '#a27a4c');
  } else if (z === 1) { // drowned city: leaning towers, light falling through deep water
    grad(0, 0, SW, 136, ['#5fb0a8', '#3c8a94', '#28657f', '#234a6b', '#2b3558', '#2a2546'], cloud(4));
    for (const x of [40, 118, 176, 262]) for (let y = 0; y < 120; y++) for (let i = 0; i < 16 + y * .12; i++) if (((i + y) & 1) && r() < .5 - y * .0035) box(x + i - y * .28, y, 1, 1, '#a9d3c4');
    const tower = (x, w, h, lean, c, d, lit) => { const b = 138; poly([[x, b], [x + lean, b - h], [x + lean + w, b - h], [x + w, b]], c); poly([[x + w * .7, b], [x + lean + w * .7, b - h], [x + lean + w, b - h], [x + w, b]], d); poly([[x + lean - 3, b - h], [x + lean + w / 2, b - h - w * .9], [x + lean + w + 3, b - h]], d); for (let y = 8; y < h - 8; y += 12) for (let q = .16; q < .7; q += .28) { const X = x + w * q + lean * (h - y) / h; box(X, b - h + y, Math.max(2, w * .12), 6, r() < lit ? '#ffce5c' : '#1a1833'); } };
    tower(10, 22, 58, 5, '#386a86', '#2d5474', 0); tower(92, 18, 66, -4, '#386a86', '#2d5474', 0); tower(150, 24, 78, 6, '#37607f', '#2b4a6c', .1); tower(228, 20, 62, -5, '#386a86', '#2d5474', 0);
    tower(-8, 40, 84, 8, '#2d3f66', '#232d50', .25); tower(56, 32, 96, -9, '#2d3f66', '#232d50', .3); tower(196, 36, 104, 10, '#2d3f66', '#232d50', .3); tower(270, 48, 88, -8, '#29365c', '#1f2747', .35);
    for (let i = 0; i < 16; i++) { const x = r() * SW, y = 16 + r() * 60; box(x, y, 4, 2, '#1d3a58'); box(x + 4, y - 1, 1, 1, '#1d3a58'); box(x + 4, y + 2, 1, 1, '#1d3a58'); }
    for (const [x, h] of [[48, 40], [146, 26], [254, 52], [190, 18]]) { for (let y = 0; y < h; y += 3) box(x, y, 1 + (y % 2), 2, '#1c2340'); box(x - 3, h, 7, 8, '#1c2340'); box(x - 1, h + 2, 3, 4, '#ffce5c'); }
    stones('#4b5478', '#3a4064', '#292b4a', '#6d7a96'); for (let i = 0; i < 26; i++) { const x = r() * SW, h = 4 + r() * 9; for (let j = 0; j < h; j++) box(x + Math.sin(j * .7 + i) * 1.2, 138 - j, 1, 1, i % 2 ? '#d3503f' : '#357758'); }
  } else { // bell cathedral: ribs of some vast animal, bells hung between them, crimson dark
    grad(0, 0, SW, 136, ['#1a0d1f', '#3a1329', '#6b1c30', '#a32f38', '#d3563f', '#ee8a55'], cloud(7));
    disc(160, 74, 46, ['#ffd9a0', '#f9b27c', '#ee8a55', '#dd6a4a']);
    for (let i = 0; i < 60; i++) box(r() * SW, r() * 50, 1, 1, i % 4 ? '#a32f38' : '#ffd9a0');
    for (let k = 4; k >= 0; k--) { const c = ['#1c0f20', '#341629', '#521e30', '#752a36', '#9c3b3c'][k], e = ['#6b5a4c', '#5f3a3c', '#7a4040', '#97483f', '#b55a46'][k], w = 42 + (4 - k) * 27, th = 9 - k * 1.5, top = 40 - (4 - k) * 11;
      for (const sd of [-1, 1]) for (let i = 0; i <= 150; i++) { const u = i / 150, x = 160 + sd * w * Math.sin(u * Math.PI * .56) ** .8, y = top + u * u * (142 - top), t = th * (.45 + u * .7); box(x - t / 2, y, t, 2, c); box(sd > 0 ? x - t / 2 : x + t / 2 - 1, y, 1, 2, e); } 
      if (k < 4) { const by = top + 12 + k * 4, bs = 9 - k * 1.6; for (const sd of [-1, 1]) { const bx = 160 + sd * w * .55, y0 = top + 4; box(bx, y0, 1, by - y0 + 2, c); poly([[bx - bs * .5, by], [bx + bs * .5, by], [bx + bs, by + bs * 1.7], [bx - bs, by + bs * 1.7]], c); box(bx - bs * .4, by + 1, 1, bs * 1.4, e); } } }
    for (let i = 0; i < 9; i++) { const x = 6 + i * 38 + r() * 8; if (x > 112 && x < 206) continue; box(x, 122, 3, 16, '#dcc3a0'); box(x + 2, 122, 1, 16, '#b1917a'); box(x, 117, 2, 5, '#ffce5c'); box(x, 116, 1, 2, '#fff6c2'); box(x - 2, 136, 7, 2, '#b1917a'); }
    stones('#6a3440', '#4f2535', '#321629', '#9a5550');
    for (let y = 137; y < SH; y++) { const w = 26 + (y - 137) * 1.3; box(160 - w, y, w * 2, 1, (y & 1) ? '#1f6b70' : '#1a5a62'); box(160 - w, y, 3, 1, '#d8a342'); box(160 + w - 3, y, 3, 1, '#d8a342'); if (y % 9 === 5) for (let k = -2; k <= 2; k++) box(160 + k * w * .32 - 2, y, 4, 1, '#86cfb8'); }
  }
  function planks(a, b, d, hi) { box(0, 134, SW, 46, d); let y = 134, h = 4; while (y < SH) { box(0, y, SW, h - 1, a); box(0, y, SW, 1, hi); box(0, y + h - 2, SW, 1, b); for (let x = (y * 37) % 90; x < SW; x += 62 + h * 6) { box(x, y, 1, h - 1, d); box(x + 3, y + h / 2, 1, 1, d); box(x - 3, y + h / 2, 1, 1, d); } for (let i = 0; i < 14; i++) box(r() * SW, y + 1 + r() * (h - 3), 5 + r() * 16, 1, b); y += h; h += 2; } }
  function stones(a, b, d, hi) { box(0, 137, SW, 43, d); const ys = [137, 141, 147, 155, 166, 181]; for (let k = 0; k < 5; k++) { const y0 = ys[k], y1 = ys[k + 1] - 1; for (let i = -9; i <= 9; i++) { const o = k % 2 * .5, X = (i + o) * (26 + k * 9), X2 = (i + o) * (26 + (k + 1) * 9), W = 25 + k * 9; poly([[160 + X, y0], [160 + X + W, y0], [160 + X2 + W + 8, y1], [160 + X2, y1]], r() < .3 ? b : a); box(160 + X, y0, W, 1, hi); } } }
  // Vignette by dither, so figures stand out in the middle
  for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) { const v = ((x - 160) / 190) ** 4 + Math.max(0, (y - 150) / 60); if (v + BAYER[(y & 3) * 4 + (x & 3)] * .5 > .55) { g.fillStyle = 'rgba(12,8,20,.35)'; g.fillRect(x, y, 1, 1); } }
  return SCENES[z] = cv;
}
