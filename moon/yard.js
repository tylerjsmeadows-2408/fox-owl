/* The yard: what the child sees from the window. One house, one tree and one child, through a day and a year.
   Everything stands on the bottom edge: x runs right, y runs up as a negative number, and the picture is about 100 units tall.
   A scene's still parts are painted once in daylight and kept; moving parts are drawn over them;
   then the whole picture is tinted for the hour, and lamps, candles and stars are lit on top. */

const { PI, sin, cos, min, max, abs, floor } = Math, TAU = PI * 2;
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => (t = clamp(t), t * t * (3 - 2 * t));
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const hash = n => { const v = sin(n * 127.1 + 11.7) * 43758.5453; return v - floor(v); };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const sheet = (w, h) => Object.assign(document.createElement('canvas'), { width: max(1, Math.round(w)), height: max(1, Math.round(h)) });
const PIC = Object.fromEntries(['earth', 'clouds', 'lights', 'moon', 'sun'].map(n => { const i = new Image(); i.src = `img/${n}.webp`; return [n, i]; }));
const ready = i => i.complete && i.naturalWidth > 0;

/* ---------- small drawing helpers ---------- */
const lin = (g, x0, y0, x1, y1, ...s) => { const q = g.createLinearGradient(x0, y0, x1, y1); s.forEach((c, i) => q.addColorStop(Array.isArray(c) ? c[0] : i / (s.length - 1), Array.isArray(c) ? c[1] : c)); return q; };
const rad = (g, x, y, r0, r1, ...s) => { const q = g.createRadialGradient(x, y, r0, x, y, r1); s.forEach((c, i) => q.addColorStop(Array.isArray(c) ? c[0] : i / (s.length - 1), Array.isArray(c) ? c[1] : c)); return q; };
const el = (g, x, y, rx, ry, f, a = 0) => { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); g.fill(); };
const glow = (g, x, y, rx, ry, ...c) => { g.save(); g.translate(x, y); g.scale(1, ry / rx); el(g, 0, 0, rx, rx, rad(g, 0, 0, 0, rx, ...c)); g.restore(); };
const box = (g, x, y, w, h, r, f) => { r = min(r, w / 2, h / 2); g.fillStyle = f; g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fill(); };
const PATHS = {};
const shape = (g, d, f, line, lw) => { const p = PATHS[d] || (PATHS[d] = new Path2D(d)); if (f) { g.fillStyle = f; g.fill(p); } if (line) { g.strokeStyle = line; g.lineWidth = lw; g.lineCap = g.lineJoin = 'round'; g.stroke(p); } };
const stick = (g, pts, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
const put = (g, x, y, s, fn, a = 0) => { g.save(); g.translate(x, y); if (a) g.rotate(a); g.scale(s, s); fn(g); g.restore(); };
let shades = 1;                                       /* 0 while drawing things that stand in space, where nothing casts a shadow */
const shade = (g, x, y, rx, ry = rx * .16) => shades && el(g, x, y, rx, ry, 'rgba(30,45,90,.17)');
const LEAF = 'M0-20 3.3-13.4C3.7-12.8 4.3-12.8 5-13.1L9.3-15.3 7.1-4.6C6.8-3.1 7.8-3.1 8.4-3.8L14.1-10.2 15.5-7.1C15.7-6.7 16.1-6.6 16.6-6.7L23.6-8.1 21.2.1C21-.6 21.2.9 21.7 1.2L24.5 2.5 14.8 10.4C14.4 10.7 14.5 11 14.6 11.4L16.1 15.7 6.8 14.1C2 13.2 1 13.5 1 14.3L1.4 23.4H-1.4L-1 14.3C-1 13.5-2 13.2-6.8 14.1L-16.1 15.7-14.6 11.4C-14.5 11-14.4 10.7-14.8 10.4L-24.5 2.5-21.7 1.2C-21.2.9-21 .6-21.2.1L-23.6-8.1-16.6-6.7C-16.1-6.6-15.7-6.7-15.5-7.1L-14.1-10.2-8.4-3.8C-7.8-3.1-6.8-3.1-7.1-4.6L-9.3-15.3-5-13.1C-4.3-12.8-3.7-12.8-3.3-13.4Z';
const HEART = 'M0 9C-4 5-11 0-11-5-11-9-8-11-5.4-11-3-11-1-9.5 0-7.4 1-9.5 3-11 5.4-11 8-11 11-9 11-5 11 0 4 5 0 9Z';
const star = (g, x, y, r, c, n = 5, k = .45, a = -PI / 2) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < n * 2; i++) { const q = i % 2 ? r * k : r, t = a + i * PI / n; g.lineTo(x + cos(t) * q, y + sin(t) * q); } g.closePath(); g.fill(); };

/* ---------- colours through the year: far hills, near hills, ground top, ground bottom, far trees ---------- */
const LAND = [
  ['#c6d8ec', '#dbe8f5', '#ffffff', '#d3e2f4', ['#5d8a8c', '#6f9a9b', '#4f7b80']],
  ['#c6d8ec', '#dbe8f5', '#ffffff', '#d3e2f4', ['#5d8a8c', '#6f9a9b', '#4f7b80']],
  ['#b9c6b9', '#c3cda8', '#b9bf84', '#8f9a5f', ['#6f8f7a', '#9a8f7c', '#7f9a80']],
  ['#a8cfa2', '#a9d38a', '#9bcf68', '#6fab48', ['#7fb77f', '#9ccb78', '#5f9a70']],
  ['#9bcf95', '#a0d47c', '#8fcb5c', '#5fa03f', ['#74b475', '#f0bccb', '#8cc46d', '#5f9a70']],
  ['#8cc690', '#93cb70', '#7fc352', '#4f9539', ['#62a868', '#7cba5c', '#4f8f62']],
  ['#88c389', '#8fc767', '#78bd4c', '#4b9036', ['#5ca162', '#74b355', '#4b8a5c']],
  ['#97c184', '#a3c463', '#90bb4e', '#5f8f36', ['#6aa35c', '#86ae4f', '#4f8a5a']],
  ['#b0bd72', '#b5bd5c', '#a3b650', '#70893a', ['#8fa94e', '#d3b24a', '#5f8f58']],
  ['#dba35c', '#d8b25a', '#bfae4e', '#8d8339', ['#e08a3a', '#d9592f', '#efb73e', '#b9482c']],
  ['#aaa093', '#b0a383', '#a39661', '#7a7044', ['#8d7c68', '#a08c70', '#6f7f6a']],
  ['#c6d8ec', '#dbe8f5', '#ffffff', '#d3e2f4', ['#5d8a8c', '#6f9a9b', '#4f7b80']]
];
const snowy = m => m === 11 || m < 2;

/* ---------- the sky by the hour: top, middle, low, light on the land, how many stars ---------- */
const SKY = [
  [0, '#050a28', '#0e1b50', '#233a80', '#5365b0', 1], [5, '#0a1338', '#1d2c68', '#4a4a86', '#5a68ae', .75],
  [6.3, '#2c478c', '#b27d9e', '#f7ae84', '#c7a3ae', .1], [7.6, '#4b90d8', '#a7cfea', '#ffe6bd', '#fff0dc', 0],
  [10, '#3a8fe0', '#82c1f4', '#d6effd', '#ffffff', 0], [15, '#3a8fe0', '#82c1f4', '#d6effd', '#ffffff', 0],
  [17.2, '#4a82ca', '#f0b790', '#ffd89e', '#ffe6c2', 0], [18.6, '#2d4189', '#c76e88', '#ffa072', '#bd90a6', .1],
  [20, '#0f1a4a', '#2f3277', '#6d4d89', '#6265a6', .7], [22, '#050a28', '#0e1b50', '#233a80', '#5365b0', 1], [24, '#050a28', '#0e1b50', '#233a80', '#5365b0', 1]
].map(r => [r[0], ...r.slice(1, 5).map(hex), r[5]]);
const GREY = [hex('#8698ac'), hex('#a9bac7'), hex('#d5dfe4'), hex('#dfe5ea')];
function skyAt(h, cloudy = 0) {
  h = ((h % 24) + 24) % 24;
  let i = 1; while (SKY[i][0] < h) i++;
  const a = SKY[i - 1], b = SKY[i], t = smooth((h - a[0]) / (b[0] - a[0]));
  const c = [1, 2, 3, 4].map(k => mix(a[k], b[k], t)), stars = lerp(a[5], b[5], t);
  return { c: c.map((v, k) => mix(v, GREY[k].map((q, j) => q * (k < 3 ? c[3][j] / 255 : 1)), cloudy * (1 - stars))), stars, h };
}

/* ---------- house, trees, child ---------- */
function house(g, m, o = {}) {
  const snow = snowy(m) || m === 2;
  shade(g, 6, 1, 66, 7);
  box(g, 21, -113, 14, 34, 1, lin(g, 21, 0, 35, 0, '#b65d48', '#8f4333')); box(g, 19, -115, 18, 5, 1, '#9c4a39');
  shape(g, 'M-42 0V-62L0-101 42-62V0Z', lin(g, -42, 0, 42, 0, '#fdf1d8', '#efdcb4', '#dcc191'));
  for (let y = -10; y > -66; y -= 9) stick(g, [[-42, y], [42, y]], 'rgba(130,90,45,.11)', 1);
  shape(g, 'M-42-62 0-101 42-62 42-54 0-92-42-54Z', 'rgba(90,50,30,.18)');
  shape(g, 'M-57-53 0-107 57-53 51-46 0-94-51-46Z', lin(g, -50, 0, 50, 0, '#d8674c', '#c2513b', '#98392b'));
  for (const d of [3.2, 7.2]) stick(g, [[-55 + d * .8, -53 + d], [0, -107 + d * 1.35], [55 - d * .8, -53 + d]], 'rgba(80,25,15,.18)', .9);
  el(g, 0, -76, 8.6, 8.6, '#fffaf0'); el(g, 0, -76, 6.6, 6.6, '#8fc4e6'); stick(g, [[-6.6, -76], [6.6, -76]], '#fffaf0', 1.5); stick(g, [[0, -82.6], [0, -69.4]], '#fffaf0', 1.5);
  box(g, 7, -3.5, 29, 5, 1, '#b9a58c');
  box(g, 10, -43, 23, 41, 3, '#fffaf0'); box(g, 12, -41, 19, 39, 2, lin(g, 12, 0, 31, 0, '#2f8f8c', '#1f6f70'));
  box(g, 15, -37, 13, 13, 1.5, '#9fd0e8'); box(g, 15, -20, 13, 14, 1.5, 'rgba(0,40,45,.18)'); el(g, 28.2, -19, 1.5, 1.5, '#f6c64d');
  box(g, -36, -48, 30, 28, 2, '#fffaf0'); box(g, -33.5, -45.5, 25, 23, 1, lin(g, -33, -45, -8, -22, '#8cc3e6', '#d3ecfa'));
  stick(g, [[-21, -45.5], [-21, -22.5]], '#fffaf0', 2.2); stick(g, [[-33.5, -34], [-8.5, -34]], '#fffaf0', 2.2);
  if (m >= 3 && m <= 9) {
    box(g, -37, -21, 32, 6, 1, '#9a6240');
    const q = m < 5 ? ['#f26d7d', '#ffd05c', '#f58fb0'] : m < 8 ? ['#e8505b', '#fff2f2', '#f58fb0'] : ['#f0a63a', '#d9592f', '#ffd05c'];
    for (let i = 0; i < 9; i++) { el(g, -35 + i * 3.5, -22 - (i % 2) * 1.5, 2.8, 2.2, '#4d9a4a'); } for (let i = 0; i < 8; i++) el(g, -34 + i * 3.9, -24 - (i % 3), 1.9, 1.9, q[i % 3]);
  }
  if (snow) {
    const w = m === 2 ? .55 : 1;
    shape(g, 'M-58-54 0-109 58-54C58-50 53-49 50-53L45-56C42-53 38-55 36-59L26-68C22-66 19-69 18-74L0-93-17-76C-19-70-24-69-27-66L-36-58C-39-54-43-54-45-56L-50-52C-53-48-59-50-58-54Z', w < 1 ? 'rgba(255,255,255,.9)' : lin(g, 0, -109, 0, -50, '#ffffff', '#e4eefa'));
    if (w < 1) shape(g, 'M57-54 30-79 24-70 47-50ZM-57-54-40-69-34-60-48-50Z', lin(g, -50, 0, 50, 0, '#d8674c', '#98392b'));
    shape(g, 'M17-115C17-121 23-120 28-121 34-121 39-119 39-114L36-112 30-113 24-111 19-113Z', '#fff');
    box(g, -38, -22, 34, 4, 2, '#fff'); box(g, 6, -5, 31, 3, 1.5, '#fff');
  }
  if (o.ice) for (let i = 0; i < 13; i++) { const x = -48 + i * 8, y = -107 + abs(x) * .95 + 11, n = 7 + hash(i) * 9; g.fillStyle = lin(g, 0, y, 0, y + n, 'rgba(235,248,255,.95)', 'rgba(150,205,240,.85)'); g.beginPath(); g.moveTo(x - 1.9, y); g.lineTo(x + 1.9, y); g.lineTo(x, y + n); g.fill(); }
}
/* A tree grown once from a seed, so its branches stay the same all year while the leaves change. */
const TREE = (() => {
  const r = rng(71), seg = [], tip = [];
  (function grow(x, y, a, n, w, d) {
    const x2 = x + cos(a) * n, y2 = y + sin(a) * n; seg.push([x, y, x2, y2, w, d]);
    if (d < 4) tip.push([x2, y2, d, r()]);
    if (!d) return;
    const k = d > 4 || r() < .55 ? 2 : 3, s = .36 + r() * .2;
    for (let i = 0; i < k; i++) grow(x2, y2, a + (i - (k - 1) / 2) * s * 2 / (k - 1) * (k > 2 ? .8 : 1) + (r() - .5) * .3 - (a + PI / 2) * .08, n * (.73 + r() * .13), w * .68, d - 1);
  })(0, 0, -PI / 2, 27, 7.2, 6);
  const top = min(...tip.map(t => t[1])); const f = 100 / -top;
  seg.forEach(s => { s[0] *= f; s[1] *= f; s[2] *= f; s[3] *= f; }); tip.forEach(t => { t[0] *= f; t[1] *= f; });
  return { seg, tip };
})();
const LEAVES = { 3: ['#8fbf55', '#a9d468', '#c8e88c'], 4: ['#e79ab3', '#f7c3d3', '#fff0f4'], 5: ['#3f8a3f', '#5cab4c', '#8acb66'], 6: ['#367f3b', '#52a047', '#7fc25e'], 7: ['#3f823a', '#5f9f45', '#8dbf5c'], 8: ['#587f33', '#7ea240', '#b4c25a'], 9: ['#c4552a', '#ee9434', '#ffcf55'] };
function tree(g, m, o = {}) {
  const w = m === 4 ? '#7a5240' : '#6e4d39';
  shade(g, 3, 1, 30, 4);
  for (const [x, y, x2, y2, t] of TREE.seg) stick(g, [[x, y], [x2, y2]], w, t);
  for (const [x, y, x2, y2, t] of TREE.seg) if (t > 1.6) stick(g, [[x - t * .2, y], [x2 - t * .2, y2]], 'rgba(255,220,180,.16)', t * .35);
  const c = LEAVES[m];
  if (c) {
    const few = m === 3, T = few ? TREE.tip.filter(t => t[2] < 3) : TREE.tip, q = few ? .42 : 1;
    T.forEach(([x, y, d, r]) => el(g, x + 1, y + 2.5, (7.2 + r * 3) * q, (6.4 + r * 2) * q, c[0]));
    T.forEach(([x, y, d, r], i) => el(g, x + (hash(i) - .5) * 5, y - .5 + (hash(i + 9) - .5) * 4, (4.9 + r * 2.4) * q, (4.4 + r * 2) * q, c[1]));
    T.forEach(([x, y, d, r], i) => { if (i % 2 === 0) el(g, x - 2 + (hash(i + 3) - .5) * 4, y - 3 + (hash(i + 5) - .5) * 3, (2.4 + r * 1.8) * q, (2.1 + r * 1.4) * q, c[2]); });
    if (m === 4) T.forEach(([x, y], i) => { if (i % 5 === 0) el(g, x + 3, y + 3, 2, 1.6, '#8fcf6a'); });
    if (m === 9) T.forEach(([x, y, d, r], i) => { if (i % 4 === 0) el(g, x + 2, y + 1, 3.6, 3, i % 8 ? '#dc4a2c' : '#ffdf7a'); });
  }
  if (m === 8) T8.forEach(([x, y]) => apple(g, x, y, 3.5));
  if (m === 10) TREE.tip.forEach(([x, y, d, r], i) => { if (i % 9 === 0) el(g, x, y, 2.3, 1.7, ['#d98a3a', '#b9562e', '#e0b04a'][i % 3], r * 3); });
  if (snowy(m)) for (const [x, y, x2, y2, t] of TREE.seg) if (abs(x2 - x) > abs(y2 - y) * .45 || t < 1.5) stick(g, [[x, y - t * .5], [x2, y2 - t * .5]], '#fff', max(1.1, t * .55));
}
const apple = (g, x, y, r) => { el(g, x, y, r, r * .95, '#d8303a'); el(g, x - r * .3, y - r * .35, r * .32, r * .24, 'rgba(255,255,255,.65)'); stick(g, [[x, y - r * .8], [x + r * .25, y - r * 1.5]], '#6b4428', r * .22); el(g, x + r * .75, y - r * 1.35, r * .55, r * .28, '#5cab4c', -.5); };
const T8 = TREE.tip.filter((t, i) => t[2] === 1 && i % 7 < 2).map(t => [t[0], t[1] + 5]);

function fir(g, o = {}) {
  shade(g, 3, 1, 34, 5); box(g, -4.5, -12, 9, 13, 1, '#6e4a34');
  for (let i = 0; i < 5; i++) {
    const b = -9 - i * 17.2, k = 37 - i * 6.6, t = b - 29;
    g.beginPath(); g.moveTo(0, t); g.bezierCurveTo(k * .2, t + 12, k * .62, b - 8, k, b);
    g.quadraticCurveTo(k * .78, b + 5.5, k * .52, b + .5); g.quadraticCurveTo(k * .27, b + 7.5, 0, b + 2); g.quadraticCurveTo(-k * .27, b + 7.5, -k * .52, b + .5); g.quadraticCurveTo(-k * .78, b + 5.5, -k, b);
    g.bezierCurveTo(-k * .62, b - 8, -k * .2, t + 12, 0, t);
    g.fillStyle = lin(g, -k, 0, k, 0, '#4b9a6c', '#327a58', '#1f5a47'); g.fill();
    g.save(); g.clip(); el(g, k * .15, b + 4, k, 6, 'rgba(10,50,40,.28)'); g.restore();
    if (o.snow) { el(g, k * .62, b - 4.5, k * .3, 2.7, '#fff', .42); el(g, -k * .62, b - 4.5, k * .3, 2.7, '#fff', -.42); el(g, -k * .1, b - 12, k * .2, 2, '#fff', -.2); }
  }
  if (o.balls) for (let i = 0; i < 15; i++) { const [x, y] = bulb(i * 1.7 + .6, 15 * 1.7); el(g, x, y + 2, 2.7, 2.7, ['#e2434f', '#f6c64d', '#4f9ee0', '#f58fb0'][i % 4]); el(g, x - .8, y + 1.1, .8, .8, 'rgba(255,255,255,.8)'); }
  if (o.star) star(g, 0, -109, 8, '#ffd75e');
}
const bulb = (i, n) => { const k = i / n, y = -12 - k * 84, w = 33 * (1 - k) + 3, a = i * 2.4; return [sin(a) * w * .92, y - cos(a) * 2.5]; };

/* The child, seen from behind, 100 units tall. The coral coat is the same one in space and in the yard. */
const SKIN = '#f1c3a0', HAIR = '#6a4229', CORAL = '#ff7055';
function kid(g, o = {}) {
  const sum = o.wear === 'summer', rain = o.wear === 'rain', [L, R] = o.arms || [[-23, -33], [23, -33]];
  const coat = o.coat || CORAL, boots = o.boots || (rain ? '#ffcf4a' : sum ? '#3b7fb8' : '#5a3b2e'), pants = o.pants || '#3f5c9a', dark = 'rgba(120,20,10,.16)';
  for (const [x, k] of [[-8, o.step || 0], [8, -(o.step || 0)]]) {
    if (sum) { box(g, x - 4.6, -30, 9.2, 26, 4, SKIN); box(g, x - 7.4, -40, 14.8, 18, 4, pants); } else box(g, x - 6.6, -36 + k, 13.2, 30, 5, pants);
    box(g, x - 7.6, -12 + k, 15.2, 12, 5, boots); box(g, x - 8, -3.2 + k, 16, 3.4, 1.6, 'rgba(0,0,0,.25)');
  }
  const arm = ([x, y], s) => { const sx = s * 13, sy = -56, ex = (sx + x) / 2 + s * 4, ey = (sy + y) / 2; g.lineCap = g.lineJoin = 'round';
    g.strokeStyle = sum ? SKIN : coat; g.lineWidth = sum ? 7.4 : 11; g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(ex, ey, x, y); g.stroke();
    if (sum) { g.strokeStyle = coat; g.lineWidth = 11; g.beginPath(); g.moveTo(sx, sy); g.lineTo(lerp(sx, ex, .55), lerp(sy, ey, .55)); g.stroke(); }
    el(g, x, y, sum ? 4.6 : 6.2, sum ? 4.6 : 6.2, sum ? SKIN : o.mitt || '#3b9ca6'); };
  if (o.behind) { arm(L, -1); arm(R, 1); }
  shape(g, sum ? 'M-13-63C-18-58-18-44-18-33Q0-28 18-33C18-44 18-58 13-63Q0-67-13-63Z' : 'M-13-63C-20-57-21-38-23-27Q0-20 23-27C21-38 20-57 13-63Q0-67-13-63Z', lin(g, -20, 0, 22, 0, coat, coat, sum ? '#e65a42' : '#e2553f'));
  if (!sum) { shape(g, 'M-22.6-31Q0-24 22.6-31L23-27Q0-20-23-27Z', dark); stick(g, [[0, -62], [0, -25]], dark, 1.2); }
  if (!o.behind) { arm(L, -1); arm(R, 1); }
  box(g, -5, -70, 10, 9, 3, SKIN);
  el(g, -17, -80, 3.7, 4.2, SKIN); el(g, 17, -80, 3.7, 4.2, SKIN); el(g, 0, -82, 17.4, 17.4, rad(g, -5, -90, 2, 26, '#8a5a3a', HAIR));
  shape(g, 'M-15-74Q-11-64-6-66-2-63 2-66 7-63 11-66 15-69 15.5-76Z', HAIR);
  if (o.hat === 'wool') { shape(g, 'M-18.5-84C-18.5-98-9-103 0-103S18.5-98 18.5-84Z', lin(g, -18, 0, 18, 0, '#57b5bd', '#2f8f9a')); box(g, -20, -90, 40, 10, 5, '#f3fbfb'); el(g, 0, -105, 6.6, 6.6, '#f3fbfb'); }
  if (o.hat === 'hood') shape(g, 'M-20-68C-25-90-13-103 0-103S25-90 20-68Q0-62-20-68Z', lin(g, -20, 0, 20, 0, coat, '#e2553f'));
  if (o.hat === 'sun') { el(g, 0, -87, 27, 7, '#f5d998'); shape(g, 'M-16-88C-16-101-8-104 0-104S16-101 16-88Z', '#ffe9b4'); shape(g, 'M-16.3-92Q0-87 16.3-92L16-87Q0-82-16-87Z', '#4fa9c9'); }
  if (o.hat === 'party') { shape(g, 'M-11-95 0-124 11-95Q0-91-11-95Z', '#57b5bd'); stick(g, [[-8, -102], [6, -107]], '#ffd75e', 2.6); el(g, 0, -125, 4, 4, '#ffd75e'); }
  if (o.scarf) { box(g, -14, -69, 28, 8, 4, o.scarf); const w = o.wind || 0, f = sin((o.t || 0) * (w ? 9 : 2)) * (w ? 4 : 1);
    g.strokeStyle = o.scarf; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(8, -64); g.quadraticCurveTo(8 + w * 16, -60 + f, 11 + w * 34, (w ? -64 : -46) - f * 1.3); g.stroke(); }
}
function kidSled(g, t) { /* from the side, riding down */
  for (const y of [0]) { stick(g, [[-34, -2], [30, -2], [39, -7], [41, -14]], '#8a5a3a', 3.4); stick(g, [[-22, -2], [-22, -12]], '#8a5a3a', 3); stick(g, [[16, -2], [16, -12]], '#8a5a3a', 3); }
  box(g, -34, -16, 62, 5.5, 2, '#e9a04f');
  box(g, -8, -29, 40, 13, 6, '#3f5c9a'); box(g, 24, -33, 11, 18, 5, '#5a3b2e');
  shape(g, 'M-18-16C-22-34-20-52-10-56 2-58 9-46 8-16Z', lin(g, -20, 0, 8, 0, CORAL, '#e2553f'));
  stick(g, [[-4, -46], [12, -38], [22, -34]], CORAL, 10); el(g, 23, -34, 5.6, 5.6, '#3b9ca6');
  el(g, -5, -72, 16.5, 16.5, SKIN); shape(g, 'M-20-64C-24-80-14-90-4-89 2-89 6-86 8-82-2-82-8-76-9-66-12-60-18-60-20-64Z', HAIR);
  shape(g, 'M-22-76C-22-92-12-96-4-95 6-95 12-88 12-78Z', lin(g, -20, 0, 12, 0, '#57b5bd', '#2f8f9a')); box(g, -23, -81, 36, 9, 4.5, '#f3fbfb'); el(g, -7, -97, 6, 6, '#f3fbfb');
  box(g, -17, -61, 22, 7, 3.5, '#ffd05c'); g.strokeStyle = '#ffd05c'; g.lineWidth = 6.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(-15, -58); g.quadraticCurveTo(-30, -60 + sin(t * 11) * 4, -44, -62 - sin(t * 11) * 5); g.stroke();
}
function ghost(g) {
  box(g, -13, -9, 11, 9, 4, '#5a3b2e'); box(g, 2, -9, 11, 9, 4, '#5a3b2e');
  shape(g, 'M-21-7C-25-34-23-46-34-58-38-63-32-69-27-65-22-61-20-60-18-66-17-88-9-97 0-97S17-88 18-66C20-60 22-61 27-65 32-69 38-63 34-58 23-46 25-34 21-7Q16-2 11-7 5-12 0-7-5-2-11-7-16-12-21-7Z', lin(g, -24, 0, 26, 0, '#ffffff', '#f3f5ff', '#cfd6ef'));
  el(g, -6.5, -76, 3.3, 4.8, '#2b2f4a'); el(g, 6.5, -76, 3.3, 4.8, '#2b2f4a'); el(g, 0, -65, 2.9, 3.8, '#2b2f4a');
}
function snowman(g) {
  shade(g, 4, 0, 33, 6);
  stick(g, [[-15, -58], [-36, -74], [-44, -73]], '#7a5236', 2.2); stick(g, [[-36, -74], [-40, -83]], '#7a5236', 2); stick(g, [[15, -58], [36, -76], [45, -76]], '#7a5236', 2.2); stick(g, [[36, -76], [39, -86]], '#7a5236', 2);
  for (const [y, r] of [[-24, 26], [-58, 19], [-85, 14]]) el(g, 0, y, r, r * .97, rad(g, -r * .35, y - r * .4, r * .1, r * 1.35, '#ffffff', '#f3f8ff', '#b9cfea'));
  box(g, -15.5, -76, 31, 7.5, 3.7, '#e2434f'); box(g, 5, -73, 8, 20, 3.5, '#cf3541');
  for (const x of [-5, 5]) el(g, x, -89, 1.9, 2.1, '#2b2f3a'); for (const y of [-63, -55, -47]) el(g, 0, y, 1.9, 1.9, '#2b2f3a');
  for (let i = -2; i < 3; i++) el(g, i * 3, -79.5 - abs(i) * 1.1, 1, 1, '#2b2f3a');
  shape(g, 'M-1-87.5 16-83-1-81.5Z', '#f58a33');
  box(g, -17, -99, 34, 4, 2, '#2c3557'); box(g, -11, -117, 22, 20, 2, lin(g, -11, 0, 11, 0, '#3d4a78', '#262e4d')); box(g, -11, -103.5, 22, 4.5, 0, '#e2434f');
}

/* ---------- things for the months and holidays ---------- */
function umbrella(g, c1 = '#ffcf4a', c2 = '#f0a92e') {
  stick(g, [[0, -4], [0, 44]], '#7a5236', 2.6); shape(g, 'M-44 0C-42-32-20-44 0-44S42-32 44 0Q36-8 29 0 21-9 14.5 0 7-9 0 0-7-9-14.5 0-21-9-29 0-36-8-44 0Z', lin(g, -44, 0, 44, 0, c1, c2));
  shape(g, 'M0-44C-12-32-15-14-14.5 0-21-9-29 0-28-20-16-38 0-44ZM0-44C12-32 15-14 14.5 0 21-9 29 0 28-20 16-38 0-44Z', 'rgba(160,80,0,.14)'); stick(g, [[0, -44], [0, -50]], '#7a5236', 2.4);
}
const tulip = (g, x, y, s, c) => put(g, x, y, s, g => { stick(g, [[0, 0], [0, -11]], '#4f9a48', 1.3); shape(g, 'M0 0C-5-3-6-8-5-11-2-8 0-5 0 0 0-5 3-7 5-9 5-5 3-1 0 0Z', '#5fae52'); shape(g, 'M-3.6-16.5-1.9-14.2 0-17.5 1.9-14.2 3.6-16.5C5-12 3.4-9.6 0-9.6S-5-12-3.6-16.5Z', c); });
const daisy = (g, x, y, s, c = '#fff') => put(g, x, y, s, g => { stick(g, [[0, 0], [.6, -8]], '#4f9a48', 1); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; el(g, .6 + cos(a) * 2.3, -9 + sin(a) * 2.3, 1.6, 1.05, c, a); } el(g, .6, -9, 1.4, 1.4, '#ffc83d'); });
const snowdrop = (g, x, y, s) => put(g, x, y, s, g => { shape(g, 'M0 0C-3-4-3-9-4-12-1-8 0-4 0 0 1-5 2-8 4-10 4-5 2-2 0 0Z', '#5fae52'); g.strokeStyle = '#5fae52'; g.lineWidth = .9; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(0, -14, 4, -13); g.stroke(); shape(g, 'M4-13C1.5-11 1-7.5 2-6 3-7.5 4-7 4-7S5-7.5 6-6C7-7.5 6.5-11 4-13Z', '#fff'); });
const maple = (g, x, y, s, c, a) => put(g, x, y, s / 24, g => shape(g, LEAF, c), a);
function butterfly(g, c, f) { /* f = how open the wings are */
  for (const s of [-1, 1]) { g.save(); g.scale(s * f, 1); shape(g, 'M0-2C4-14 18-16 18-6 18 1 7 2 0 1ZM0 1C8 2 14 7 10 13 6 17 1 9 0 1Z', c); el(g, 11, -7, 2.6, 2.6, 'rgba(255,255,255,.75)'); el(g, 7, 8, 1.8, 1.8, 'rgba(255,255,255,.6)'); g.restore(); }
  box(g, -1.2, -6, 2.4, 15, 1.2, '#3b2f4a'); stick(g, [[0, -6], [-3, -11]], '#3b2f4a', .7); stick(g, [[0, -6], [3, -11]], '#3b2f4a', .7);
}
function pumpkin(g, jack) {
  shade(g, 2, 0, 27, 4); for (const [x, r] of [[-15, 11], [15, 11], [-8, 13], [8, 13], [0, 13]]) el(g, x, -16, r, 16, lin(g, 0, -32, 0, 0, abs(x) > 10 ? '#dd7420' : x ? '#ee8529' : '#fb9a3a', abs(x) > 10 ? '#b8560f' : '#d96d17'));
  shape(g, 'M-3-30C-4-36-1-39 5-41L7-38C3-36 3-33 3-30Z', '#5c8a3a');
  if (jack) shape(g, JACK, '#5b2405');
}
const JACK = 'M-13-20-7-26-4-18ZM13-20 7-26 4-18ZM-2.5-14 0-18 2.5-14ZM-15-12C-8-9 8-9 15-12 12-3 6-1 3-1L2-4H-2L-3-1C-6-1-12-3-15-12Z';
function table(g, cloth = '#ffffff', edge = '#e2434f') {
  shade(g, 4, 0, 56, 6); box(g, -43, -40, 5, 40, 1, '#8a5a3a'); box(g, 38, -40, 5, 40, 1, '#8a5a3a');
  shape(g, 'M-50-46H50V-25Q44-19 37.5-25 31-19 25-25 19-19 12.5-25 6-19 0-25-6-19-12.5-25-19-19-25-25-31-19-37.5-25-44-19-50-25Z', lin(g, -50, 0, 50, 0, cloth, cloth, '#dfe3ee')); stick(g, [[-50, -30], [50, -30]], edge, 2.2); box(g, -52, -48, 104, 5, 2.5, '#fff');
}
function pancakes(g, t) {
  el(g, 0, -1, 25, 4.5, '#dbe6f2'); el(g, 0, -2.2, 23, 3.8, '#fff');
  for (let i = 0; i < 9; i++) { const x = (hash(i) - .5) * 3, y = -4.5 - i * 2.9; el(g, x, y + 1.2, 18.5, 3.6, '#c9812f'); el(g, x, y, 18.5, 3.5, i % 2 ? '#f4bd66' : '#eeb055'); }
  shape(g, 'M-12-30C-8-33 8-33 13-30 16-28 15-22 13-19 11-22 11-25 9-26 7-22 6-17 3-16 2-20 2-24 0-26-4-25-6-20-8-20-10-22-9-26-11-27-13-27-14-28-12-30Z', '#ffb629'); box(g, -5, -34, 10, 5, 1.5, '#fff3a8');
}
function samovar(g) {
  const gold = lin(g, -14, 0, 14, 0, '#b97b1d', '#ffe08a', '#d79a32', '#9c6414'); el(g, 0, -1.5, 12, 2.5, '#a86f1a'); box(g, -6, -8, 12, 7, 1, gold);
  shape(g, 'M-9-8C-18-16-17-32-10-38H10C17-32 18-16 9-8Z', gold); stick(g, [[-15, -28], [-21, -28], [-21, -21], [-16, -20]], '#a86f1a', 2); stick(g, [[15, -28], [21, -28], [21, -21], [16, -20]], '#a86f1a', 2);
  stick(g, [[0, -14], [0, -10]], '#8a5a12', 3); box(g, -11, -42, 22, 4, 1, gold); el(g, 0, -47, 9, 6.5, '#fff'); el(g, 0, -47, 3, 2.6, '#e2434f'); stick(g, [[9, -47], [14, -50]], '#fff', 3); el(g, 0, -54.5, 2, 2, '#e2434f');
}
const pie = g => { el(g, 0, -2, 25, 5, '#c9ced9'); shape(g, 'M-23-7H23L18-1H-18Z', '#b9783a'); el(g, 0, -8, 23.5, 5.4, '#d99a4e'); el(g, 0, -8.4, 19.5, 4, '#c8641f'); el(g, 0, -11.5, 6, 3.6, '#fffaf0'); el(g, 0, -14, 3.6, 2.4, '#fff'); };
function cake(g) {
  el(g, 0, -1, 30, 4, '#dbe6f2'); box(g, -24, -21, 48, 20, 4, lin(g, -24, 0, 24, 0, '#ffd9e3', '#f7b4c8')); shape(g, 'M-24-17V-21C-24-25-20-25-16-25H16C20-25 24-25 24-21V-17C22-12 19-12 18-17 15-11 11-12 9-16 6-10 2-11 0-16-3-10-7-11-9-16-12-11-16-12-18-17-20-12-23-12-24-17Z', '#fff');
  box(g, -15, -38, 30, 14, 3, lin(g, -15, 0, 15, 0, '#bfe9ee', '#8fd0da')); shape(g, 'M-15-34V-37C-15-40-12-41-9-41H9C12-41 15-40 15-37V-34C13-30 11-30 10-34 8-29 4-30 3-34 0-29-4-30-5-34-8-30-12-30-15-34Z', '#fff');
  for (let i = 0; i < 6; i++) el(g, -20 + i * 8, -7, 1.7, 1.7, ['#e2434f', '#f6c64d', '#4f9ee0'][i % 3]); for (const x of [-8, 0, 8]) { box(g, x - 1.2, -50, 2.4, 10, 1, '#f6c64d'); stick(g, [[x - 1, -43], [x + 1, -45]], '#fff', .9); }
}
const flame = (g, x, y, s, t) => { const f = 1 + sin(t * 9 + x) * .12; g.save(); g.globalCompositeOperation = 'lighter'; el(g, x, y - s, s * 4.5, s * 4.5, rad(g, x, y - s, 0, s * 4.5, 'rgba(255,190,80,.55)', 'rgba(255,150,40,0)')); g.restore(); el(g, x, y - s * .9 * f, s * .55, s * f, '#ffb52e'); el(g, x, y - s * .6, s * .28, s * .5, '#fff6cf'); };
function gift(g, w, h, c, r) { box(g, -w / 2, -h, w, h, 1.5, lin(g, -w / 2, 0, w / 2, 0, c, c, 'rgba(0,0,0,.25)')); box(g, -w / 2, -h, w, h, 1.5, c); box(g, w * .22, -h, w * .28, h, 1.5, 'rgba(0,0,0,.10)'); box(g, -w * .09, -h, w * .18, h, 0, r); el(g, -w * .16, -h - 1.8, w * .17, 2.3, r, .5); el(g, w * .16, -h - 1.8, w * .17, 2.3, r, -.5); el(g, 0, -h - 1, 1.6, 1.6, r); }
const egg = (g, x, y, s, c, d, a = 0) => put(g, x, y, s, g => { const e = 'M0-13C4.6-13 7-6.6 7-3.4 7 .6 4 3 0 3S-7 .6-7-3.4C-7-6.6-4.6-13 0-13Z'; shape(g, e, c); g.save(); g.clip(PATHS[e]); stick(g, [[-8, -7], [-4, -5], [0, -7], [4, -5], [8, -7]], d, 1.8); stick(g, [[-8, -1], [8, -1]], d, 1.6); el(g, 4, -2, 5, 9, 'rgba(0,0,0,.08)'); g.restore(); el(g, -2.6, -8.6, 1.3, 2, 'rgba(255,255,255,.7)', .4); }, a);
function basket(g) { g.strokeStyle = '#a8713c'; g.lineWidth = 2.6; g.beginPath(); g.ellipse(0, -14, 15, 19, 0, PI, TAU); g.stroke(); }
const basketFront = g => { shape(g, 'M-19-16H19L14 0H-14Z', lin(g, -19, 0, 19, 0, '#d79a55', '#a8713c')); for (const y of [-12, -7.5, -3]) stick(g, [[-17, y], [17, y]], 'rgba(90,50,15,.28)', 1.3); box(g, -20.5, -18, 41, 4.5, 2, '#e3ab68'); };
function bunny(g) { shade(g, 0, 0, 14, 2.4); el(g, -3.5, -27, 2.4, 8, '#e9dccb', -.15); el(g, 2, -27.5, 2.4, 8, '#f5ebde', .12); el(g, 2, -27, 1.1, 5.5, '#f3b8ba', .12); el(g, 0, -8, 11, 8.5, '#efe3d3'); el(g, -1, -17, 7, 6.4, '#f5ebde'); el(g, 10, -8, 3.8, 3.6, '#fff'); el(g, -5, -1.5, 5, 2, '#f5ebde'); el(g, 6, -1.5, 5.5, 2.1, '#e6d7c3'); }
function flag(g, t) { /* red, white, red, with the maple leaf, in a light wind */
  stick(g, [[0, 0], [0, -112]], '#e8edf2', 2.6); el(g, 0, -113, 2.6, 2.6, '#ffd75e');
  for (let i = 0; i < 30; i++) { const x = 1.5 + i * 1.8, d = sin(i * .3 - t * 3.2) * (i / 30) * 3; g.fillStyle = i < 8 || i > 21 ? '#d8202f' : '#fff'; g.fillRect(x, -109 + d, 2, 27); g.fillStyle = `rgba(0,0,40,${.07 + .07 * sin(i * .3 - t * 3.2 + 1)})`; g.fillRect(x, -109 + d, 2, 27); }
  put(g, 28.5, -96 + sin(4.5 - t * 3.2) * 1.5, .42, g => shape(g, LEAF, '#d8202f'), sin(4.5 - t * 3.2) * .05);
}
function pool(g, t, front) {
  if (!front) { shade(g, 0, 2, 56, 7); el(g, 0, -9, 52, 12, '#2fa3b0'); el(g, 0, -17, 50, 11, '#f7fbfd'); el(g, 0, -17, 45, 8.6, lin(g, 0, -25, 0, -9, '#48b4e6', '#8fdcf5')); return; }
  shape(g, 'M-50-17C-50-7-28-3 0-3S50-7 50-17C51-10 52-6 52-4 50 5 26 8 0 8S-50 5-52-4C-52-6-51-10-50-17Z', lin(g, 0, -12, 0, 8, '#ff8a70', '#e95a43')); shape(g, 'M-50.5-12C-44-3-24 0 0 0S44-3 50.5-12L51.5-7C44 2 24 5 0 5S-44 2-51.5-7Z', '#fff');
  for (let i = 0; i < 4; i++) { const a = t * .8 + i * 1.7; g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.1; g.beginPath(); g.ellipse(sin(a) * 26, -18 + cos(i * 2) * 3, 7, 1.7, 0, 0, PI); g.stroke(); }
}
function parasol(g) { stick(g, [[0, 0], [6, -84]], '#f5efe2', 3); g.save(); g.translate(6, -84); g.rotate(.08); shape(g, 'M-46 8C-40-22-18-32 0-32S40-22 46 8Q23 0 0 4-23 0-46 8Z', '#fff'); shape(g, 'M-46 8C-40-22-18-32 0-32-14-22-24-8-25 3.5-34 4-40 6-46 8ZM0-32C-6-20-8-6-7 4Q0 3 8 4C9-6 6-20 0-32ZM46 8C40-22 18-32 0-32 14-22 24-8 26 3.5 34 4 40 6 46 8Z', '#f2604c'); g.restore(); }
const melon = (g, r) => { g.fillStyle = '#2f7d3b'; g.beginPath(); g.arc(0, 0, r, 0, PI); g.fill(); g.fillStyle = '#dff0c4'; g.beginPath(); g.arc(0, 0, r * .9, 0, PI); g.fill(); g.fillStyle = lin(g, 0, 0, 0, r, '#ff5a5f', '#e8394a'); g.beginPath(); g.arc(0, 0, r * .8, 0, PI); g.fill(); for (let i = 0; i < 9; i++) el(g, cos(PI * (i + 1) / 10) * r * .55, r * .14 + sin(PI * (i + 1) / 10) * r * .36, r * .045, r * .07, '#33202a'); };
const slice = (g, a) => { g.save(); g.rotate(a); shape(g, 'M-15 0A15 15 0 0 0 15 0L0-24Z', '#2f7d3b'); shape(g, 'M-13.4-1.6A13.4 13 0 0 0 13.4-1.6L0-24Z', '#dff0c4'); shape(g, 'M-11.8-3.6A12 11 0 0 0 11.8-3.6L0-24Z', '#f4485a'); for (const [x, y] of [[-5, -5], [0, -4], [5, -5], [-2, -11], [3, -11]]) el(g, x, y, .9, 1.4, '#33202a'); g.restore(); };
const bat = (g, f) => { shape(g, `M0-3C2-5 3-8 3-8L5-5C12-${9 + f * 5 | 0} 20-${8 + f * 6 | 0} 26-${f * 6 | 0} 20-2 17 1 15 4 12 1 8 1 6 5 4 3 2 3 0 7-2 3-4 3-6 5-8 1-12 1-15 4-17 1-20-2-26-${f * 6 | 0}-20-${8 + f * 6 | 0}-12-${9 + f * 5 | 0}-5-5L-3-8S-2-5 0-3Z`, '#241b3a'); };
function puddle(g, x, y, w, t) { el(g, x, y, w, w * .2, lin(g, x, y - w * .2, x, y + w * .2, '#8fb9d8', '#c9e4f4')); for (let i = 0; i < 3; i++) { const k = (t * .7 + i / 3) % 1, a = hash(i + floor(t * .7 + i / 3) * 3 + w); g.strokeStyle = `rgba(255,255,255,${.7 * (1 - k)})`; g.lineWidth = .5; g.beginPath(); g.ellipse(x + (a - .5) * w, y + (hash(i + 7) - .5) * w * .1, k * w * .3 + .3, k * w * .07 + .1, 0, 0, TAU); g.stroke(); } }

/* ---------- where things stand, for any window shape ---------- */
function plan(w, h) {
  const u = min(h / 100, w / 112), W = w / u, H = h / u;
  return { u, W, H, house: 24, tree: W - 23, mid: 50 + (W - 84) * .5, gy: x => -(22 + 1.5 * sin(x * .05 + .6) + .8 * sin(x * .13 + 2)) };
}

/* ---------- the scenes. m: month, h: hour ('H' follows the spinning Earth), sky: clouds 0-1, still: painted once, move: every frame, lamp: lit after dark ---------- */
const KID = .212;
const winter = { wear: 'winter', hat: 'wool', scarf: '#ffd05c' }, warm = { wear: 'winter', scarf: '#ffd05c' }, tee = { wear: 'summer', hat: 'sun' };
const up = (t, k = 1) => [[-24, -84 + sin(t * 5) * 5 * k], [24, -84 - sin(t * 5) * 5 * k]];
const hop = t => calm ? 0 : abs(sin(t * 3.4)) * 5;
const fx = P => P.house + 29;
const firLit = { still: (g, P) => put(g, fx(P), -19.5, .38, g => fir(g, { snow: 1, balls: 1, star: 1 })), lamp: (g, P, t, k) => { bulbs(g, fx(P), -19.5, .38, t, k); garland(g, P, t, k); glowStar(g, fx(P), -19.5 - 41.5, 3, k); } };
const SCENES = {
  ny: { m: 11, h: 0, flakes: 26, ...firLit, move: (g, P, t) => { shade(g, P.mid + 4, -11, 6); put(g, P.mid + 4, -11 - hop(t) * .5, KID, g => kid(g, { ...winter, t, arms: up(t) })); } },
  play: { m: 11, h: 'H', ...firLit, move: (g, P, t, v) => { if (v.dark > .36) return; const x = P.mid + 6 + sin(t * .9) * (P.W > 130 ? 9 : 5), h = hop(t); g.globalAlpha *= 1 - smooth((v.dark - .2) / .16); shade(g, x, -10, 6 - h * .3); put(g, x, -10 - h, KID, g => kid(g, { ...winter, t, arms: up(t), step: sin(t * 7) * 2 })); for (let i = 0; i < 3; i++) { const k = (t * .55 + i / 3) % 1; el(g, x + 7 + k * 13, -24 - sin(k * PI) * 12 + k * 12, 1.1, 1.1, '#fff'); } } },
  night: { m: 11, h: 'H', ...firLit },
  winter: { m: 11, h: 10.5, ...firLit, move: (g, P, t) => { shade(g, P.mid + 4, -11, 6); put(g, P.mid + 4, -11, KID, g => kid(g, { ...winter, t, arms: [[-23, -33], [26, -88]] })); } },
  jan: { m: 0, h: 11, flakes: 40, still: (g, P) => put(g, P.mid - 2, -13, .25, snowman), move: (g, P, t) => { const x = P.mid + 15, y = -9.5; shade(g, x, y, 6); put(g, x, y - hop(t) * .25, KID, g => kid(g, { ...winter, t, arms: [[-27, -58 + sin(t * 4) * 6], [20, -38]] })); el(g, x - 6.6, y - 13.4 - sin(t * 4), 2.3, 2.3, '#fff'); } },
  xmas7: { m: 0, h: 19.9, flakes: 16, move: (g, P, t) => { shade(g, P.mid - 2, -10, 6); put(g, P.mid - 2, -10, KID, g => kid(g, { ...winter, t, arms: [[-23, -33], [25, -90]] })); },
    lamp: (g, P, t, k) => { garland(g, P, t, k * .5); for (const x of [-29, -21, -13]) { const X = P.house + x * .27, Y = -22.5 - 23 * .27; box(g, X - .5, Y - 2.4, 1, 2.6, .2, '#fffaf0'); flame(g, X, Y - 2.2, 1, t); } const X = P.W * .6, Y = -(P.H - 17); bigStar(g, X, Y, 13, t, k); } },
  feb: { m: 1, h: 12, still: (g, P) => { const c = hill(P); g.fillStyle = lin(g, 0, -42, 0, -4, '#ffffff', '#dbe7f6'); g.beginPath(); g.moveTo(c - 34, 0); for (let x = c - 34; x <= c + 42; x += 2) g.lineTo(x, slope(P, x)); g.lineTo(c + 42, 0); g.fill(); g.strokeStyle = 'rgba(120,150,200,.28)'; g.lineWidth = .6; for (const d of [1.2, 2.8]) { g.beginPath(); for (let x = c - 2; x <= c + 40; x += 2) g.lineTo(x, slope(P, x) + d); g.stroke(); } },
    move: (g, P, t) => { const c = hill(P), k = calm ? .45 : (t * .42) % 1, e = k * k * .55 + k * .45, x = c - 3 + e * 42, a = Math.atan2(slope(P, x + 1) - slope(P, x - 1), 2); g.globalAlpha *= smooth(k * 9) * smooth((1 - k) * 9); put(g, x, slope(P, x) + 2.2, .2, g => kidSled(g, t), a); for (let i = 0; i < 9; i++) { const q = (t * 2 + i / 9) % 1; el(g, x - 5 - q * 9, slope(P, x) + 1 - sin(q * PI) * (2 + hash(i) * 4), .9 * (1 - q) + .2, .9 * (1 - q) + .2, 'rgba(255,255,255,.95)'); } } },
  val: { m: 1, h: 16.6, flakes: 10, still: (g, P) => hearts(g, P), move: (g, P, t) => { const x = P.mid + 2; shade(g, x, -10, 6); put(g, x, -10, KID, g => { kid(g, { ...winter, t, arms: [[-17, -88], [17, -88]] }); put(g, 0, -106 + sin(t * 3) * 2, 2.1 + sin(t * 3) * .12, g => shape(g, HEART, '#e2354d')); el(g, -11, -117 + sin(t * 3) * 2, 4, 3, 'rgba(255,255,255,.5)', -.6); });
    for (let i = 0; i < 7; i++) { const k = (t * .13 + hash(i)) % 1; g.globalAlpha = smooth(k * 6) * (1 - k); put(g, x + (hash(i + 4) - .5) * 44 + sin(t + i) * 2, -32 - k * 42, .2 + hash(i) * .16, g => shape(g, HEART, i % 2 ? '#f26d7d' : '#e2354d')); } } },
  mar: { m: 2, h: 11, sky: .35, ice: 1, still: (g, P) => { melt(g, P); [[P.mid - 16, -6], [P.mid - 12, -4.5], [P.mid + 20, -7], [P.mid + 24, -5], [P.mid - 20, -9]].forEach(([x, y], i) => snowdrop(g, x, y, .42)); },
    move: (g, P, t) => { puddle(g, P.mid + 3, -7, 12, t); puddle(g, P.house + 2, -15, 9, t + 3); drips(g, P, t); const h = hop(t) * .6; shade(g, P.mid + 2, -8, 5); put(g, P.mid + 2, -8 - h, KID, g => kid(g, { ...warm, t, boots: '#ffcf4a', arms: [[-27, -52], [27, -52]] })); splash(g, P.mid + 2, -7.5, t, .6); } },
  mar8: { m: 2, h: 12, sky: 0, still: (g, P) => { melt(g, P); for (let i = 0; i < 9; i++) snowdrop(g, 46 + i * (P.W - 62) / 9 + hash(i) * 5, -5 - hash(i + 3) * 4, .42); },
    move: (g, P, t) => { const x = P.mid + 3; shade(g, x, -10, 7); put(g, x, -10, KID, g => { bouquet(g, t); kid(g, { ...warm, t, arms: [[-10, -60], [10, -60]], behind: 1 }); }); } },
  masl: { m: 2, h: 13, sky: 0, hot: 1, still: (g, P) => { melt(g, P, .6); const x = P.mid + 2, y = -7; put(g, x - 4, y, .42, table); put(g, x - 8, y - 19.8, .36, pancakes); put(g, x + 10, y - 19.8, .32, samovar); put(g, x - 20.5, y - 19.8, .3, jam); },
    move: (g, P, t) => { const x = P.mid - 6, y = -38; for (let i = 0; i < 4; i++) { const k = (t * .3 + i / 4) % 1; g.strokeStyle = `rgba(255,255,255,${.6 * sin(k * PI)})`; g.lineWidth = 1.3; g.lineCap = 'round'; g.beginPath(); const X = x - 4 + i * 3; g.moveTo(X, y - k * 10); g.quadraticCurveTo(X + sin(t * 2 + i) * 2.4, y - 3.5 - k * 10, X, y - 7 - k * 10); g.stroke(); } const X = P.mid + 32; shade(g, X, -6, 6); put(g, X, -6 - hop(t) * .4, KID, g => { kid(g, { ...warm, t, arms: [[-27, -70 + sin(t * 3) * 3], [23, -33]] }); el(g, -30, -76 + sin(t * 3) * 3, 11, 3.4, '#c9812f', -.2); el(g, -30, -77.4 + sin(t * 3) * 3, 11, 3.2, '#f4bd66', -.2); }); } },
  easter: { m: 2, h: 11, sky: 0, still: (g, P) => { melt(g, P, .35); eggs(g, P); }, move: (g, P, t) => { const x = P.mid + 3; shade(g, x, -11, 6); put(g, x, -11, KID, g => kid(g, { ...warm, t, arms: [[-24, -36], [25, -76 + sin(t * 3) * 3]] })); egg(g, x + 5.5, -27.4 + sin(t * 3) * .6, .3, '#f6c64d', '#e2434f'); const k = calm ? .5 : (t * .16) % 1, bx = lerp(P.W - 16, 44, k), j = abs(sin(t * 5)) * 2.6; g.globalAlpha *= smooth(k * 8) * smooth((1 - k) * 8); put(g, bx, -15 - j, .27, bunny); } },
  apr: { m: 3, h: 12, sky: .85, rain: 1, move: (g, P, t) => { puddle(g, P.mid + 2, -7, 17, t); puddle(g, P.W - 17, -5, 10, t + 1); puddle(g, 43, -12, 7, t + 2); const h = hop(t) * 1.1, x = P.mid + 2; shade(g, x, -7.5, 6 - h * .3); put(g, x, -7.5 - h, KID, g => { put(g, 20, -104, 1.05, g => umbrella(g), .16); kid(g, { wear: 'rain', hat: 'hood', t, arms: [[-28, -56], [13, -66]] }); }); splash(g, x, -7, t, 1.2); } },
  may: { m: 4, h: 11, petals: 1, still: (g, P) => { const c = ['#e8434f', '#ffc83d', '#f27aa0', '#ffffff', '#b46fd0']; for (let i = 0; i < 34; i++) { const x = 4 + (i * 7.3 + hash(i) * 5) % (P.W - 8), y = -1.5 - hash(i + 40) * 12; if (abs(x - P.mid - 2) > 7) tulip(g, x, y, .42 - y * -.006, c[i % 5]); } }, move: (g, P, t) => { const x = P.mid + 2; shade(g, x, -9, 6); put(g, x, -9 - hop(t) * .4, KID, g => kid(g, { ...warm, scarf: null, t, arms: up(t) })); bird(g, P, t); } },
  jun: { m: 5, h: 12, still: (g, P) => { for (let i = 0; i < 30; i++) daisy(g, 3 + (i * 8.1 + hash(i) * 5) % (P.W - 6), -1.5 - hash(i + 20) * 15, .34, i % 4 ? '#fff' : '#ffd9ec'); }, move: (g, P, t) => { const x = P.mid + 1; shade(g, x, -9.5, 6); put(g, x, -9.5 - hop(t) * .5, KID, g => kid(g, { ...tee, t, arms: up(t, .6) })); const c = ['#ff9a3c', '#4f9ee0', '#f27aa0', '#ffd34d', '#8f7ae0']; for (let i = 0; i < 5; i++) { const a = t * (.5 + i * .09) + i * 1.9; put(g, P.mid + 2 + sin(a) * (15 + i * 4), -36 - i * 4 + sin(a * 1.7) * 6, .19 + (i % 2) * .04, g => butterfly(g, c[i], .35 + .65 * abs(sin(t * 8 + i))), sin(a) * .35); } } },
  canada: { m: 6, h: 19.7, boom: ['#ff4d5a', '#ffffff', '#ff8a8a'], still: (g, P) => { for (let i = 0; i < 9; i++) daisy(g, 5 + (i * 17) % (P.W - 9), -2 - hash(i) * 8, .32); }, move: (g, P, t) => { const x = P.mid + 7; shade(g, x, -9.5, 6); put(g, x, -9.5 - hop(t) * .4, KID, g => { kid(g, { wear: 'summer', t, coat: '#e8333f', pants: '#ffffff', arms: [[-24, -84], [24, -86]] }); put(g, 25, -86, .34, g => { const a = sin(t * 7) * .25; g.rotate(a); stick(g, [[0, 8], [0, -44]], '#f5efe2', 3.6); box(g, 1, -44, 42, 25, 1, '#fff'); box(g, 1, -44, 11, 25, 0, '#d8202f'); box(g, 32, -44, 11, 25, 0, '#d8202f'); put(g, 22, -32, .42, g => shape(g, LEAF, '#d8202f')); }); }); }, lamp: (g, P, t, k) => put(g, P.house + 22, -17, .46, g => flag(g, t)) },
  jul: { m: 6, h: 13, hot: 1, still: (g, P) => { put(g, P.mid + 25, -14, .42, parasol); put(g, P.mid - 20, -6, .2, ball); }, move: (g, P, t) => { const x = P.mid + 3, y = -8; put(g, x, y, .42, g => pool(g, t)); g.save(); g.beginPath(); g.rect(x - 30, y - 60, 60, 53.5); g.clip(); put(g, x, y + .5 + sin(t * 2.2) * .5, KID, g => kid(g, { wear: 'summer', hat: 'sun', coat: '#3b9ca6', t, arms: up(t, 2) })); g.restore(); put(g, x, y, .42, g => pool(g, t, 1)); for (let i = 0; i < 18; i++) { const k = (t * .9 + hash(i)) % 1, s = i % 2 ? 1 : -1; el(g, x + s * (4 + k * (5 + hash(i + 5) * 11)), y - 9 - sin(k * PI) * (9 + hash(i + 9) * 13), .85 * (1 - k * .5), 1.15 * (1 - k * .5), 'rgba(200,240,255,.95)'); } } },
  aug: { m: 7, h: 13, still: (g, P) => { const x = P.mid + 1; blanket(g, x, -6); put(g, x - 9, -11, .5, g => { shade(g, 0, 18, 24, 3); melon(g, 19); }); put(g, x + 12, -5.6, .3, g => slice(g, 0)); put(g, x + 19, -7, .28, g => slice(g, .2)); for (let i = 0; i < 4; i++) sunflower(g, P.W - 40 + i * 9 + hash(i) * 3, -15 + (i % 2) * 2, .36 + hash(i) * .08); }, move: (g, P, t) => { const x = P.mid + 4; shade(g, x, -11, 6); put(g, x, -11, KID, g => { kid(g, { ...tee, t, arms: [[-24, -36], [25, -82 + sin(t * 3) * 4]] }); put(g, 28, -88 + sin(t * 3) * 4, .85, g => slice(g, .15)); }); } },
  sep: { m: 8, h: 14, still: (g, P) => { const x = P.tree - 25; put(g, x, -7.5, .36, g => { basket(g); for (const [a, b] of [[-11, -19], [-3, -22], [6, -20], [12, -18], [1, -17]]) apple(g, a, b, 5.6); basketFront(g); }); apple(g, x + 11, -6.5, 1.8); apple(g, P.tree + 7, -10, 1.8); }, move: (g, P, t) => { const x = P.tree - 11; shade(g, x, -11, 6); put(g, x, -11, KID, g => { kid(g, { ...warm, t, scarf: null, arms: [[-18, -88], [18, -94 - sin(t * 3) * 3]] }); apple(g, 19, -103 - sin(t * 3) * 3, 6.5); }); } },
  oct: { m: 9, h: 14, leaves: 1, still: (g, P) => litter(g, P, 60), move: (g, P, t) => { const x = P.mid + 2; pile(g, x, -6); shade(g, x, -9, 6); put(g, x, -8 - hop(t) * .5, KID, g => kid(g, { ...warm, t, arms: up(t, 1.4) })); pile(g, x, -3.6, 1); for (let i = 0; i < 12; i++) { const k = (t * .55 + hash(i)) % 1; maple(g, x + (hash(i + 2) - .5) * 30 * (.4 + k), -27 - sin(k * PI) * (10 + hash(i + 6) * 12) + k * 10, 1.9, FALL[i % 4], t * 2 + i); } } },
  thanks: { m: 9, h: 16.2, leaves: .4, still: (g, P) => { litter(g, P, 34); const x = P.mid + 2, y = -7; put(g, x - 4, y, .44, g => table(g, '#fff6e4', '#d9772f')); put(g, x - 3, y - 20.8, .42, pie); put(g, x + 12, y - 20.8, .2, g => pumpkin(g)); put(g, x - 19, y - 20.8, .24, g => { apple(g, -6, -5, 7); apple(g, 7, -5, 7); apple(g, 0, -14, 7); }); put(g, x - 27, -4.5, .33, g => pumpkin(g)); put(g, x + 17, -3, .26, g => pumpkin(g)); corn(g, x + 10, -3); }, move: (g, P, t) => { const x = P.mid + 30; shade(g, x, -7, 6); put(g, x, -7, KID, g => kid(g, { ...warm, t, scarf: '#3b9ca6', arms: [[-28, -64 + sin(t * 2.4) * 3], [23, -33]] })); } },
  hall: { m: 9, h: 19.6, leaves: .3, still: (g, P) => { litter(g, P, 34); pumps(P).forEach(([x, y, s]) => put(g, x, y, s, g => pumpkin(g, 1))); }, move: (g, P, t) => { const x = P.mid + 7; shade(g, x, -8, 6); put(g, x, -8 - hop(t) * .6, .225, ghost); for (let i = 0; i < 4; i++) { const a = t * .5 + i * 1.6, k = ((t * .06 + i * .27) % 1); put(g, lerp(-8, P.W + 8, k), -(P.H - 20) + sin(a) * 6 + i * 6, .22, g => bat(g, .5 + .5 * sin(t * 11 + i * 2))); } }, lamp: (g, P, t, k) => { g.save(); g.globalAlpha *= .55 * k; put(g, P.mid + 7, -8 - hop(t) * .6, .225, ghost); g.restore(); pumps(P).forEach(([x, y, s], i) => { const f = .85 + .15 * sin(t * 7 + i * 2); g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y - 14 * s, 46 * s, 38 * s, `rgba(255,150,40,${.55 * f * k})`, 'rgba(255,120,20,0)'); g.restore(); put(g, x, y, s, g => shape(g, JACK, `rgba(255,${205 * f | 0},90,${max(.35, k)})`)); }); } },
  nov: { m: 10, h: 12, sky: .8, wind: 1, still: (g, P) => litter(g, P, 18), move: (g, P, t) => { const x = P.mid + 1; shade(g, x, -9, 6); put(g, x, -9, KID, g => { g.transform(1, 0, .1, 1, 0, 0); kid(g, { ...winter, t, wind: 1, arms: [[-25, -60], [18, -92]] }); }); } },
  dec: { m: 11, h: 17.3, flakes: 46, ...firLit, move: (g, P, t) => { const x = fx(P) + 16; shade(g, x, -11, 6); put(g, x, -11, KID, g => { kid(g, { ...winter, t, arms: [[-27, -84 + sin(t * 3) * 3], [22, -36]] }); el(g, -31, -91 + sin(t * 3) * 3, 5.6, 5.6, '#e2434f'); el(g, -33, -93 + sin(t * 3) * 3, 1.6, 1.6, '#fff'); }); } },
  xmas: { m: 11, h: 19.8, flakes: 30, still: (g, P) => { firLit.still(g, P); const x = fx(P); put(g, x - 9, -11.5, .36, g => gift(g, 24, 18, '#e2434f', '#ffe08a')); put(g, x + 1.5, -9.5, .36, g => gift(g, 20, 24, '#3b9ca6', '#ffffff')); put(g, x + 11, -11, .36, g => gift(g, 26, 15, '#f6c64d', '#e2434f')); }, lamp: firLit.lamp, move: (g, P, t) => { const x = fx(P) + 25; shade(g, x, -10, 6); put(g, x, -10 - hop(t) * .6, KID, g => kid(g, { ...winter, t, arms: up(t) })); } },
  bday: { h: 15, cake: 1 },
  moon: { m: 6, h: 23, open: 1, still: (g, P) => { put(g, P.W - 15, -20, .3, g => fir(g)); put(g, P.W - 4, -18, .4, g => fir(g)); }, move: (g, P, t, v) => { const x = P.mid - 2; shade(g, x, -10, 6); put(g, x, -10, KID, g => kid(g, { wear: 'summer', t, pants: '#3f5c9a', arms: [[-22, -36], [24, -88 + sin(t * 1.6) * 2]] })); } }
};
/* The birthday picture borrows whatever month it falls in. */
const bday = m => ({ ...SCENES.bday, m, flakes: snowy(m) ? 12 : 0,
  still: (g, P) => { const x = P.mid + 4, y = -6; put(g, x, y, .42, g => table(g, '#fffaf0', '#57b5bd')); put(g, x, y - 20, .46, cake); put(g, x + 17, y - 19.8, .24, g => gift(g, 24, 20, '#57b5bd', '#ffe08a')); put(g, x - 17, y - 19.8, .24, g => gift(g, 20, 26, '#f58fb0', '#ffffff')); },
  move: (g, P, t) => { const X = P.mid + 4; ['#e8505b', '#ffd05c', '#4f9ee0', '#f58fb0', '#6bbf6a'].forEach((c, i) => { const s = i % 2 ? 1 : -1, x = X + s * (20 + floor(i / 2) * 5) + sin(t * 1.3 + i) * 1.6, y = -44 - (i % 3) * 6 + sin(t * 1.7 + i) * 1.3; g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = .35; g.beginPath(); g.moveTo(x, y + 6); g.quadraticCurveTo(x + sin(t + i) * 2, y + 14, X + s * 20, -26); g.stroke(); shape2(g, x, y, c); });
    const x = X + 15, h = hop(t); shade(g, x + 16, -8, 6); put(g, x + 16, -8 - h, KID, g => kid(g, { wear: m > 4 && m < 9 ? 'summer' : 'winter', hat: 'party', t, arms: up(t) })); for (const d of [-8, 0, 8]) flame(g, X + d * .46, -26 - 23, 1.25, t); } });
const sceneOf = k => typeof k === 'string' && k.startsWith('bday') ? (SCENES[k] || (SCENES[k] = bday(+k.slice(4)))) : SCENES[k];

/* helpers the scenes share */
const FALL = ['#f0a52e', '#e0662b', '#ffd05c', '#c9402c'];
const shape2 = (g, x, y, c) => { el(g, x, y, 4.7, 5.8, c); el(g, x - 1.5, y - 2, 1.2, 1.8, 'rgba(255,255,255,.55)', .4); g.fillStyle = c; g.beginPath(); g.moveTo(x, y + 5.4); g.lineTo(x - 1, y + 7); g.lineTo(x + 1, y + 7); g.fill(); };
const hill = P => P.mid - 2, slope = (P, x) => { const d = x - hill(P); return -6 - 27 / (1 + Math.exp((d - 14) / 6)) * (d < -4 ? 1 / (1 + Math.exp((-d - 21) / 5)) * 1.05 : 1); };
const hearts = (g, P) => { const a = [P.house + 15, -47], b = [P.tree - 6, -54], n = 9; g.strokeStyle = '#b98a6a'; g.lineWidth = .5; g.beginPath(); for (let i = 0; i <= 24; i++) { const k = i / 24; g.lineTo(lerp(a[0], b[0], k), lerp(a[1], b[1], k) + sin(k * PI) * 9); } g.stroke(); for (let i = 1; i < n; i++) { const k = i / n; put(g, lerp(a[0], b[0], k), lerp(a[1], b[1], k) + sin(k * PI) * 9 + 3.2, .27, g => { shape(g, HEART, i % 2 ? '#e2354d' : '#f58fa5'); el(g, -5, -6, 2, 1.4, 'rgba(255,255,255,.55)', -.6); }); } };
const melt = (g, P, k = 1) => { for (let i = 0; i < 11; i++) { const x = hash(i + 1) * P.W, y = -3 - hash(i + 20) * 15; if (hash(i + 50) > k) continue; const w = 7 + hash(i + 9) * 11; el(g, x, y + .8, w, w * .17, 'rgba(90,110,120,.25)'); el(g, x, y, w, w * .17, '#fbfdff'); el(g, x + w * .4, y - .4, w * .6, w * .13, '#fff'); } };
const drips = (g, P, t) => { for (let i = 0; i < 9; i++) { const k = (t * (.5 + hash(i) * .4) + hash(i + 2)) % 1, x = P.house + (-44 + i * 11) * .27, y0 = -22.5 + (-107 + abs(-44 + i * 11) * .95 + 22) * .27; el(g, x, lerp(y0, -19, k * k), .55, .95, `rgba(120,190,235,${.95 - k * .3})`); } };
const splash = (g, x, y, t, s) => { const k = (t * 3.4 / PI + .5) % 1; if (calm) return; const q = clamp((k - .5) * 2 + .0); for (let i = 0; i < 10; i++) { const a = PI + (i + .5) / 10 * PI, r = q * 11 * s; el(g, x + cos(a) * r, y + sin(a) * r * .8 + q * q * 7 * s, .8 * (1 - q), .9 * (1 - q), 'rgba(205,232,248,.95)'); } };
const bouquet = (g, t) => { const c = ['#f2475a', '#ffc83d', '#f58fb0', '#ffe27a', '#c77be0', '#f2475a', '#ffc83d']; for (let i = 0; i < 7; i++) { const a = (i - 3) * .24 + sin(t * 1.5) * .02; g.save(); g.translate(0, -62); g.rotate(a); tulip(g, 0, 2, 3.1 - abs(i - 3) * .12, c[i]); g.restore(); } for (let i = 0; i < 16; i++) el(g, (hash(i) - .5) * 62, -96 - hash(i + 6) * 20, 2.7, 2.7, '#ffe14d'); };
const jam = g => { box(g, -14, -24, 28, 24, 5, 'rgba(226,67,79,.92)'); box(g, -12, -30, 24, 7, 2, '#fff'); el(g, -7, -13, 2, 6, 'rgba(255,255,255,.5)'); box(g, -8, -17, 17, 10, 1, '#fffaf0'); };
const eggs = (g, P) => { const c = [['#e8505b', '#fff'], ['#4f9ee0', '#ffe27a'], ['#ffd05c', '#e8505b'], ['#8f7ae0', '#fff'], ['#6bbf6a', '#ffe27a'], ['#f58fb0', '#fff'], ['#ff9a3c', '#fff']]; for (let i = 0; i < 9; i++) { const x = 40 + (i + .3) * (P.W - 50) / 9 + hash(i) * 4, y = -2.5 - hash(i + 8) * 7; if (abs(x - P.mid - 3) < 8) continue; egg(g, x, y, .3, ...c[i % 7], (hash(i) - .5) * .9); for (let k = -3; k < 4; k++) stick(g, [[x + k * .8, y + 1.3], [x + k * 1.1, y - .8 - hash(k + i * 9) * 1.5]], '#86b556', .5); } put(g, P.mid - 11, -5.5, .36, g => { basket(g); egg(g, -9, -18, .95, ...c[0], -.3); egg(g, 9, -18, .95, ...c[1], .3); egg(g, 0, -20, 1, ...c[3]); basketFront(g); }); };
const bird = (g, P, t) => { for (let i = 0; i < 3; i++) { const k = (t * .05 + i * .33) % 1, x = lerp(-6, P.W + 6, k), y = -(P.H - 26) + i * 6 + sin(t + i) * 2, f = sin(t * 7 + i) * 2.2; stick(g, [[x - 3.4, y - f], [x - 1.2, y - .8], [x, y], [x + 1.2, y - .8], [x + 3.4, y - f]], '#4a5a86', .8); } };
const ball = g => { shade(g, 2, 1, 20, 3); el(g, 0, -20, 20, 20, '#fff'); for (const [a, c] of [[0, '#e8505b'], [2, '#4f9ee0'], [4, '#ffd05c']]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, -20); g.arc(0, -20, 20, a * PI / 3 + .4, a * PI / 3 + 1.45); g.fill(); } el(g, 0, -20, 4, 4, '#fff'); el(g, 6, -14, 15, 15, 'rgba(0,0,40,.07)'); };
const blanket = (g, x, y) => { g.save(); g.translate(x, y); g.transform(1, 0, -.35, 1, 0, 0); box(g, -25, -5.5, 52, 11, 1, '#fff'); g.fillStyle = 'rgba(226,67,79,.75)'; for (let i = 0; i < 7; i++) g.fillRect(-25 + i * 7.6, -5.5, 3.8, 11); for (let j = 0; j < 3; j++) g.fillRect(-25, -5.5 + j * 4.4, 52, 2.2); g.restore(); };
const sunflower = (g, x, y, s) => put(g, x, y, s, g => { stick(g, [[0, 0], [1, -34]], '#4f8f3d', 2.4); el(g, -6, -14, 7, 3, '#5fa84a', .5); el(g, 7, -20, 7, 3, '#5fa84a', -.5); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; el(g, 1 + cos(a) * 9, -40 + sin(a) * 9, 5, 2.4, i % 2 ? '#ffc62e' : '#ffb01f', a); } el(g, 1, -40, 6.6, 6.6, '#6b3f1f'); el(g, 1, -40, 4, 4, '#84522a'); });
const litter = (g, P, n) => { for (let i = 0; i < n; i++) maple(g, hash(i + 3) * P.W, -1 - hash(i + 77) * 18, 1.2 + hash(i) * .9, FALL[i % 4], hash(i + 5) * TAU); };
const pile = (g, x, y, front) => { for (let i = 0; i < (front ? 30 : 46); i++) { const a = hash(i + (front ? 90 : 0)) * 2 - 1, b = hash(i + 31); maple(g, x + a * 15, y - (1 - a * a) * b * (front ? 4 : 7), 2.1, FALL[(i * 3) % 4], hash(i + 8) * TAU); } };
const corn = (g, x, y) => { for (const a of [-.15, .12]) put(g, x + a * 14, y, .3, g => { el(g, 0, -12, 5.5, 13, '#ffcf4a'); shape(g, 'M0 2C-9-2-9-14-6-20-4-12-2-6 0 2 2-6 4-12 6-20 9-14 9-2 0 2Z', '#9cba5a'); }, a); };
const pumps = P => [[P.house + 15, -14, .3], [P.house + 27, -9, .36], [P.mid - 7, -4.5, .25], [P.W - 15, -6, .33]];

/* lamps */
function bulbs(g, x, y, s, t, k) { const c = ['#ff5a5a', '#ffd84d', '#5ab4ff', '#7ee07e', '#ff9ad0']; g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x + 5, y - 4, 42, 24, `rgba(255,190,120,${.34 * k})`, [.5, `rgba(255,170,100,${.1 * k})`], [1, 'rgba(255,160,90,0)']); for (let i = 0; i < 26; i++) { const [a, b] = bulb(i, 26), f = calm ? .8 : .55 + .45 * sin(t * 2.6 + i * 1.9), X = x + a * s, Y = y + b * s, q = hex(c[i % 5]); el(g, X, Y, 2.5, 2.5, rad(g, X, Y, 0, 2.5, rgb(q, .7 * f * (.3 + .7 * k)), rgb(q, 0))); el(g, X, Y, .52, .52, rgb(mix(q, [255, 255, 255], .5), .6 + .4 * f)); } g.restore(); }
function garland(g, P, t, k) { const c = ['#ff5a5a', '#ffd84d', '#5ab4ff', '#7ee07e']; if (!k) return; g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 17; i++) { const x = -52 + i * 6.5, y = -107 + abs(x) * .95 + 12, X = P.house + x * .27, Y = -22.5 + y * .27, f = calm ? .8 : .55 + .45 * sin(t * 2.2 + i * 2.3), q = hex(c[i % 4]); el(g, X, Y, 1.9, 1.9, rad(g, X, Y, 0, 1.9, rgb(q, .75 * f * k), rgb(q, 0))); el(g, X, Y, .45, .45, rgb(mix(q, [255, 255, 255], .5), k)); } g.restore(); }
function glowStar(g, x, y, r, k) { g.save(); g.globalCompositeOperation = 'lighter'; el(g, x, y, r * 3, r * 3, rad(g, x, y, 0, r * 3, `rgba(255,220,110,${.6 * k})`, 'rgba(255,200,80,0)')); g.restore(); }
function bigStar(g, x, y, r, t, k) { const f = calm ? 1 : .92 + .08 * sin(t * 2.4); g.save(); g.globalCompositeOperation = 'lighter'; el(g, x, y, r * 2, r * 2, rad(g, x, y, 0, r * 2, `rgba(255,240,190,${.6 * k})`, 'rgba(255,225,150,.14)', 'rgba(255,220,140,0)')); star(g, x, y, r * 1.5 * f, 'rgba(255,246,214,.9)', 4, .09); star(g, x, y, r * .72 * f, 'rgba(255,240,190,.85)', 4, .16, -PI / 4); g.restore(); el(g, x, y, r * .2, r * .2, '#fff'); }
function windows(g, P, k, asleep) { /* warm light in the house after dark */
  if (k < .02) return; const s = .27, X = P.house, Y = -22.5, a = k * (1 - asleep * .9); g.save(); g.globalAlpha = a;
  box(g, X - 33.5 * s, Y - 45.5 * s, 25 * s, 23 * s, .2, lin(g, 0, Y - 45 * s, 0, Y - 22 * s, '#ffe9a8', '#ffc25a')); stick(g, [[X - 21 * s, Y - 45.5 * s], [X - 21 * s, Y - 22.5 * s]], '#8a6a4a', .5); stick(g, [[X - 33.5 * s, Y - 34 * s], [X - 8.5 * s, Y - 34 * s]], '#8a6a4a', .5);
  el(g, X, Y - 76 * s, 6.6 * s, 6.6 * s, '#ffd98a'); stick(g, [[X - 6.6 * s, Y - 76 * s], [X + 6.6 * s, Y - 76 * s]], '#8a6a4a', .35); stick(g, [[X, Y - 82.6 * s], [X, Y - 69.4 * s]], '#8a6a4a', .35);
  box(g, X + 15 * s, Y - 37 * s, 13 * s, 13 * s, .3, '#ffd27a');
  g.globalCompositeOperation = 'lighter'; const q = X - 21 * s, r = Y - 34 * s; glow(g, q, r, 17, 14, 'rgba(255,190,90,.42)', 'rgba(255,170,60,0)'); glow(g, q, Y + 6, 14, 4.5, 'rgba(255,190,90,.42)', 'rgba(255,170,60,0)'); g.restore();
}
function smoke(g, P, t, a) { for (let i = 0; i < 6; i++) { const k = (t * .11 + i / 6) % 1, x = P.house + 7.6 + sin(t * .5 + i) * 1.4 * k + k * 9, y = -22.5 - 32 - k * 20; el(g, x, y, 1.3 + k * 4, 1.1 + k * 3, `rgba(245,248,255,${a * .5 * sin(k * PI)})`); } }

/* ---------- the still part of a scene, painted once in daylight ---------- */
function paint(key, w, h, dpr) {
  const S = sceneOf(key), m = S.m, P = plan(w, h), c = sheet(w * dpr, h * dpr), g = c.getContext('2d'), L = LAND[m], r = rng(5 + m);
  g.scale(dpr * P.u, dpr * P.u); g.translate(0, P.H);
  const W = P.W, far = x => -37 - 4.5 * sin(x * .034 + 1) - 2 * sin(x * .09), near = x => -29.5 - 2.6 * sin(x * .047 + 3.3) - 1.1 * sin(x * .12);
  const fill = (f, a, b, d) => { g.fillStyle = lin(g, 0, -42, 0, d, a, b); g.beginPath(); g.moveTo(0, 0); for (let x = 0; x <= W + 2; x += 2) g.lineTo(x, f(x)); g.lineTo(W + 2, 0); g.fill(); };
  fill(far, L[0], L[1], -26);
  /* a far line of trees: firs, and round ones that change with the season */
  for (let x = -2; x < W + 3; x += 2.1 + r() * 2.6) {
    const y = far(x) + 1.2, s = 3.2 + r() * 3.8, q = L[4][floor(r() * L[4].length)];
    if (snowy(m) || r() < .4) { g.fillStyle = snowy(m) ? q : L[4][L[4].length - 1]; g.beginPath(); g.moveTo(x, y - s * 1.7); g.lineTo(x + s * .55, y); g.lineTo(x - s * .55, y); g.fill(); if (snowy(m)) { g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.moveTo(x, y - s * 1.7); g.lineTo(x + s * .25, y - s * .9); g.lineTo(x - s * .32, y - s * .7); g.fill(); } }
    else { stick(g, [[x, y], [x, y - s * .7]], 'rgba(90,70,60,.55)', .5); el(g, x, y - s * .95, s * .62, s * .7, m === 2 || m === 10 ? rgb(hex(q), .55) : q); if (m !== 2 && m !== 10) el(g, x - s * .18, y - s * 1.15, s * .3, s * .32, 'rgba(255,255,255,.18)'); }
  }
  fill(near, L[1], L[0], -18);
  fill(P.gy, L[2], L[3], 0);
  /* the ground: drifts and glitter on snow, tufts on grass */
  if (snowy(m)) {
    for (let i = 0; i < 7; i++) { const x = r() * W, y = -3 - r() * 15, n = 14 + r() * 22; el(g, x, y, n, 1.7, lin(g, x, y - 1.7, x, y + 1.7, 'rgba(150,180,222,0)', 'rgba(150,180,222,.34)')); }
    for (let i = 0; i < 60; i++) el(g, r() * W, -1 - r() * 19, .22 + r() * .2, .22 + r() * .2, '#fff');
    for (let i = 0; i < 9; i++) { const k = i / 8; el(g, P.house + 7 + k * (P.mid - P.house - 8), -19.5 + k * 9 + (i % 2) * 1.5, 1, .5, 'rgba(120,150,200,.5)'); }
  } else for (let i = 0; i < 190; i++) {
    const y = -20 * r() ** 1.15 - .2, x = r() * W, s = .55 + (20 + y) * .035, q = mix(hex(L[3]), hex(L[2]), .15 + r() * .9);
    for (const a of [-.5, 0, .5]) stick(g, [[x, y], [x + a * s * 1.3, y - s * (1.7 + r())]], rgb(r() < .18 ? mix(q, [255, 255, 200], .35) : q), .32);
  }
  if (W > 168 && !S.open) put(g, W - 60, -21.5, .3, g => tree(g, m));
  put(g, P.house, -22.5, .27, g => house(g, m, S));
  if (!S.wind && !(S.open && W < 190)) put(g, P.tree, -19, .46, g => tree(g, m));
  if (S.still) S.still(g, P);
  return c;
}

/* ---------- the whole picture ---------- */
function cloudPuff(seed) { const c = sheet(260, 120), g = c.getContext('2d'), r = rng(seed); g.fillStyle = lin(g, 0, 10, 0, 105, '#ffffff', '#ffffff', '#dfeaf6'); g.beginPath(); for (let i = 0; i < 9; i++) { const k = i / 8, x = 34 + k * 192, q = 17 + sin(k * PI) * 23 + r() * 9; g.moveTo(x + q, 84 - q * .55); g.arc(x, 84 - q * .55, q, 0, TAU); } g.fill(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = lin(g, 0, 84, 0, 102, 'rgba(0,0,0,0)', '#000'); g.fillRect(0, 84, 260, 40); return c; }
const PUFF = [3, 8, 21].map(cloudPuff);
const YSTARS = (() => { const r = rng(7); return Array.from({ length: 120 }, () => [r(), r() ** 1.3, .35 + r() * .9, r() * TAU, r()]); })();

class Yard {
  constructor(cv) { this.cv = cv; this.x = cv.getContext('2d'); this.keep = new Map(); this.a = this.b = null; this.moon = new MoonFace(); }
  size(w, h, dpr) { if (w === this.w && h === this.h && dpr === this.dpr) return; Object.assign(this, { w, h, dpr }); this.cv.width = w * dpr; this.cv.height = h * dpr; this.keep.clear(); this.buf = sheet(w * dpr, h * dpr); this.cut = sheet(w * dpr, h * dpr); this.P = plan(w, h); }
  still(k) { let c = this.keep.get(k); if (!c) { c = paint(k, this.w, this.h, this.dpr); this.keep.set(k, c); if (this.keep.size > 4) this.keep.delete(this.keep.keys().next().value); } else { this.keep.delete(k); this.keep.set(k, c); } return c; }
  /* v: a, b scenes and k from one to the other · H hour for 'H' scenes · t seconds · moon {th, lit, big} · party 0-1 · sleep 0-1 */
  draw(v) {
    const { x: g, w, h, dpr, P, buf, cut } = this, u = P.u, t = v.t, A = sceneOf(v.a), B = sceneOf(v.b), k = clamp(v.k);
    const hr = S => S.h === 'H' ? v.H : S.h, sa = skyAt(hr(A), A.sky || 0), sb = k > 0 ? skyAt(hr(B), B.sky || 0) : sa, q = smooth(k);
    const c = sa.c.map((a, i) => mix(a, sb.c[i], q)), stars = lerp(sa.stars, sb.stars, q), light = c[3], dark = clamp(1 - (light[0] + light[1] + light[2]) / 600);
    const lampK = smooth((dark - .18) / .3), near = q < .5 ? A : B;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1;
    g.fillStyle = lin(g, 0, 0, 0, h * .78, rgb(c[0]), rgb(c[1]), rgb(c[2])); g.fillRect(0, 0, w, h);
    if (stars > .02) for (const [a, b, r, p, z] of YSTARS) { g.globalAlpha = stars * (calm ? .75 : .5 + .4 * sin(t * 1.5 + p * 4)); el(g, a * w, b * h * .72, r, r, z > .8 ? '#ffe9c0' : '#fff'); if (r > 1.1) { g.globalAlpha *= .22; el(g, a * w, b * h * .72, r * 3.2, r * 3.2, '#cfe0ff'); } }
    g.globalAlpha = 1;
    /* the Sun crosses from left to right between six and six */
    for (const [S, s, al] of k > 0 && k < 1 ? [[A, sa, 1 - q], [B, sb, q]] : [[near, near === A ? sa : sb, 1]]) {
      const f = (s.h - 5.6) / 12.8; if (f < -.05 || f > 1.05) continue;
      const x = lerp(-.04, 1.04, f) * w, y = h * .70 - sin(clamp(f) * PI) * (h * .56), r = 5.6 * u, low = 1 - sin(clamp(f) * PI), ov = 1 - (S.sky || 0) * .95;
      g.globalAlpha = al * ov; el(g, x, y, r * 7, r * 7, rad(g, x, y, 0, r * 7, `rgba(255,${240 - low * 60 | 0},${200 - low * 110 | 0},.75)`, [.18, `rgba(255,${235 - low * 60 | 0},${170 - low * 90 | 0},.34)`], [1, 'rgba(255,230,170,0)']));
      el(g, x, y, r, r, rad(g, x, y, 0, r, '#fffef2', low > .6 ? '#ffcf7a' : '#fff3bd')); if (S.hot) for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + t * .1, n = r * (1.35 + .14 * sin(t * 2 + i * 2)); stick(g, [[x + cos(a) * n, y + sin(a) * n], [x + cos(a) * n * 1.28, y + sin(a) * n * 1.28]], 'rgba(255,243,189,.9)', u * .9); }
    }
    g.globalAlpha = 1;
    if (v.moon) this.moon.draw(g, v.moon.big ? w * .5 : w * .8, v.moon.big ? h * .325 : h * .2, v.moon.big ? min(w * .24, h * .25) : 5.5 * u, v.moon.th, v.moon.lit, dpr, v.moon.big ? 1 : stars, !v.moon.big);
    /* clouds */
    const cl = lerp(A.sky || 0, B.sky || 0, q), many = lerp(A.hot || A.h === 0 ? .2 : .55, B.hot || B.h === 0 ? .2 : .55, q) + cl, blow = near.wind ? 5 : 1;
    for (let i = 0; i < 7; i++) { const al = clamp(many * 7 - i) * (1 - stars * .86) * (cl > .4 ? .8 : .95); if (al <= 0) continue; const s = (.55 + hash(i) * .6) * u * .17, W2 = 260 * s, x = ((hash(i + 3) * (w + W2) + t * u * .5 * blow * (.6 + hash(i + 7))) % (w + W2)) - W2; g.globalAlpha = al; g.drawImage(PUFF[i % 3], x, h * (.03 + hash(i + 12) * .24), W2, 120 * s); }
    g.globalAlpha = 1;
    if (v.boom) for (const b of v.boom) b.draw(g, u);
    if (near.boom) shells(g, w, h * .5, u, t, near.boom, (A === B ? 1 : near === B ? smooth(k * 2 - 1) : smooth(1 - k * 2)));

    /* the land: still picture, moving parts, then the light of the hour */
    const b = buf.getContext('2d'); b.setTransform(1, 0, 0, 1, 0, 0); b.globalCompositeOperation = 'source-over'; b.globalAlpha = 1; b.clearRect(0, 0, buf.width, buf.height);
    const one = k <= 0 ? A : k >= 1 ? B : null, aA = one ? +(one === A) : smooth((1 - k) * 2), aB = one ? +(one === B && one !== A) : smooth(k * 2);
    const unit = (q, al) => { q.setTransform(dpr * u, 0, 0, dpr * u, 0, dpr * h); q.globalAlpha = al; };
    const layer = (S, key, al) => { if (al <= 0) return; b.setTransform(1, 0, 0, 1, 0, 0); b.globalAlpha = al; b.drawImage(this.still(key), 0, 0);
      unit(b, al); if (S.wind) { b.save(); b.translate(P.tree, -19); b.transform(1, 0, calm ? .04 : .07 + sin(t * 2.3) * .035 + sin(t * 5.1) * .012, 1, 0, 0); b.scale(.46, .46); tree(b, S.m); b.restore(); }
      if (snowy(S.m)) smoke(b, P, t, 1); b.save(); if (S.move) S.move(b, P, t, { dark, sleep: v.sleep }); b.restore(); };
    if (A !== B) layer(A, v.a, aA); layer(B, v.b, A === B ? 1 : aB);
    const flash = v.boom ? v.boom.reduce((s, q) => s + q.flash(), 0) : near.boom ? .3 : 0;
    const L = light.map(z => min(255, z + flash * 70));
    if (L[0] < 252 || L[2] < 252) { const d = cut.getContext('2d'); d.globalCompositeOperation = 'copy'; d.drawImage(buf, 0, 0); b.setTransform(1, 0, 0, 1, 0, 0); b.globalAlpha = 1; b.globalCompositeOperation = 'multiply'; b.fillStyle = rgb(L); b.fillRect(0, 0, buf.width, buf.height); b.globalCompositeOperation = 'destination-in'; b.drawImage(cut, 0, 0); b.globalCompositeOperation = 'source-over'; }
    g.drawImage(buf, 0, 0, w, h);
    g.save(); g.translate(0, h); g.scale(u, u); windows(g, P, lampK, v.sleep || 0);
    for (const [S, al] of A === B ? [[B, 1]] : [[A, aA], [B, aB]]) if (S.lamp && al > 0) { g.globalAlpha = al; S.lamp(g, P, t, lampK); } g.restore(); g.globalAlpha = 1;
    this.air(g, A, A === B ? 0 : 1 - q, t, light); this.air(g, B, A === B ? 1 : q, t, light);
  }
  air(g, S, a, t, light) { /* snow, rain, petals, leaves, wind */
    if (a <= .01) return; const { w, h, P } = this, u = P.u, n = k => floor(k * clamp(w / u / 130, .8, 1.6)); if (calm) t = 3; g.globalAlpha = a;
    if (S.flakes) for (let i = 0; i < n(S.flakes * 1.5); i++) { const z = .5 + hash(i) * .9, x = (hash(i + 1) * w + sin(t * .7 + i) * 4 * u + t * u * .8) % w, y = (hash(i + 2) * h + t * u * (5 + z * 6)) % h; el(g, x, y, z * u * .62, z * u * .62, rgb(mix(light, [255, 255, 255], .6), .55 + z * .3)); }
    if (S.rain) { g.strokeStyle = 'rgba(235,246,255,.62)'; g.lineWidth = u * .32; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < n(90); i++) { const z = .6 + hash(i) * .6, x = (hash(i + 1) * w * 1.1 + t * u * 6) % (w * 1.1), y = (hash(i + 2) * h + t * u * 92 * z) % h; g.moveTo(x, y); g.lineTo(x - u * .7, y - u * 4.6 * z); } g.stroke(); }
    if (S.petals) for (let i = 0; i < n(20); i++) { const x = (hash(i + 1) * w + sin(t * .8 + i) * 5 * u + w - (t * u * 2.2) % w) % w, y = (hash(i + 2) * h + t * u * 6) % h; el(g, x, y, u * .95, u * .55, i % 3 ? '#ffe3ec' : '#f7b9cc', t * 1.5 + i); }
    if (S.leaves || S.wind) for (let i = 0; i < n(S.wind ? 22 : 22 * S.leaves); i++) { const s = S.wind ? 44 : 2.5, x = ((hash(i + 1) * w + sin(t * .9 + i) * 6 * u + t * u * s * (.7 + hash(i) * .6)) % (w * 1.1)) - w * .05, y = S.wind ? h * (.3 + hash(i + 2) * .62) + sin(t * 3 + i) * 4 * u : (hash(i + 2) * h + t * u * (7 + hash(i) * 5)) % h; g.save(); g.translate(x, y); g.rotate(t * (1 + hash(i) * 2) + i); g.scale(u * .1 * cos(t * 2 + i), u * .1); shape(g, LEAF, rgb(hex(FALL[i % 4]).map((c, j) => c * light[j] / 255))); g.restore(); }
    if (S.wind) for (let i = 0; i < 5; i++) { const k = (t * .55 + i * .21) % 1, x = lerp(-.3, 1.05, k) * w, y = h * (.3 + hash(i + 4) * .45), r = 3.4 * u; g.globalAlpha = a * sin(k * PI) * .85; g.strokeStyle = '#fff'; g.lineWidth = u * .75; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 24 * u, y); g.quadraticCurveTo(x - 9 * u, y + 2 * u * sin(i), x, y); g.arc(x, y - r, r, PI / 2, -PI * .75, true); g.stroke(); }
    g.globalAlpha = 1;
  }
}

/* ---------- the Moon as it looks from home. th: 0 full, 180 new; it shrinks from the right, then grows back from the right ---------- */
class MoonFace {
  constructor() { this.m = sheet(150, 150); this.c = sheet(420, 420); this.key = ''; }
  face(th, lit, clear) {
    const key = `${(th * 3 | 0)}|${lit * 60 | 0}|${ready(PIC.moon)}|${clear}`; if (key === this.key) return this.c; this.key = key;
    const N = 150, g = this.m.getContext('2d'), im = g.createImageData(N, N), a = th * PI / 180, sx = -sin(a), sz = cos(a);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i + .5) / N * 2.06 - 1.03, y = (j + .5) / N * 2.06 - 1.03, z = Math.sqrt(max(0, 1 - x * x - y * y)), s = smooth((x * sx + z * sz + .03) / .17) * lit, o = (j * N + i) * 4; im.data[o] = 10; im.data[o + 1] = 16; im.data[o + 2] = 48; im.data[o + 3] = 255 * (1 - s) * .93; }
    g.putImageData(im, 0, 0);
    const c = this.c.getContext('2d'), M = 420; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, M, M); if (ready(PIC.moon)) c.drawImage(PIC.moon, 0, 0, M, M); else el(c, M / 2, M / 2, M / 2, M / 2, '#dcd8cc');
    c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(255,252,240,.2)'; c.fillRect(0, 0, M, M); if (clear) c.globalCompositeOperation = 'destination-out'; c.drawImage(this.m, -M * .015, -M * .015, M * 1.03, M * 1.03); return this.c;
  }
  draw(g, x, y, r, th, lit, dpr, al = 1, clear = false) {
    if (al <= .01) return; const f = (1 + cos(th * PI / 180)) / 2 * lit; g.save(); g.globalAlpha = al;
    el(g, x, y, r * 2.5, r * 2.5, rad(g, x, y, r * .8, r * 2.5, `rgba(214,226,255,${.42 * f})`, [.3, `rgba(200,216,255,${.16 * f})`], [1, 'rgba(190,210,255,0)']));
    g.drawImage(this.face(th, lit, clear), x - r, y - r, r * 2, r * 2); g.restore();
  }
}

/* ---------- fireworks ---------- */
function spark(g, x, y, t, size, c, seed) { /* one burst, t seconds after it opens */
  const life = 1.9; if (t < 0 || t > life) return; const n = 46, q = c.map ? c : hex(c), d = 1 - Math.exp(-t * 2.7), d0 = 1 - Math.exp(-max(0, t - .07) * 2.7), a = (1 - t / life) ** 1.3; g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
  if (t < .25) el(g, x, y, size * .9, size * .9, rad(g, x, y, 0, size * .9, `rgba(255,255,255,${.75 * (1 - t / .25)})`, 'rgba(255,255,255,0)'));
  for (let i = 0; i < n; i++) { const v = (.55 + hash(i + seed * 13) * .5) * (i % 3 ? 1 : .55), A = i / n * TAU + hash(seed + i) * .2, dx = cos(A) * v * size, dy = sin(A) * v * size, gy = size * .34 * t * t, g0 = size * .34 * max(0, t - .07) ** 2, tw = t > 1 && hash(i + floor(t * 16)) < .4 ? .25 : 1; g.strokeStyle = rgb(i % 4 ? q : mix(q, [255, 255, 255], .7), a * tw); g.lineWidth = size * .026; g.beginPath(); g.moveTo(x + dx * d0, y + dy * d0 + g0); g.lineTo(x + dx * d, y + dy * d + gy); g.stroke(); } g.restore();
}
class Burst { constructor(x, y, size, c, seed, t0) { Object.assign(this, { x, y, size, c: hex(c), seed, t0 }); } age() { return performance.now() / 1000 - this.t0; } done() { return this.age() > 2.6; } flash() { const a = this.age() - .5; return a < 0 || a > .7 ? 0 : 1 - a / .7; }
  draw(g, u) { const a = this.age(), s = this.size; if (a < .5) { const k = 1 - (1 - a / .5) ** 2, y = this.y + (1 - k) * s * 2.2; g.save(); g.globalCompositeOperation = 'lighter'; stick(g, [[this.x, y + s * .28], [this.x, y]], rgb(mix(this.c, [255, 255, 255], .5), .8), s * .03); g.restore(); } else spark(g, this.x, this.y, a - .5, s, this.c, this.seed); } }
function shells(g, w, h, u, t, colors, al) { if (calm) t = 1; g.save(); g.globalAlpha = al; for (let i = 0; i < 5; i++) { const p = t * .62 + i * .2, n = floor(p), s = n * 7 + i * 3 + 1; spark(g, w * (.3 + hash(s) * .62), h * (.16 + hash(s + 1) * .6), (p - n) / .62 * 1.15 - .1, u * (19 + hash(s + 2) * 12), hex(colors[(n + i) % colors.length]), s); } g.restore(); }
