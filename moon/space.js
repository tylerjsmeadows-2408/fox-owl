/* Space: the Sun, the Earth and the Moon from high above the North Pole.
   Everything turns the way it really does, counter-clockwise, and the side that faces the Sun is always the bright one.
   Angles here are canvas angles: 0 points right and they grow clockwise, so turning forward makes them smaller. */

const DAYS_BEFORE = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334, 365];
const MONTH_C = ['#7fbdf5', '#b3a7f7', '#7adcc4', '#7ed775', '#f79cc4', '#ffe26a', '#ffc640', '#ffa047', '#f5803f', '#e9603c', '#bd927c', '#74a8f0'];
const DAY_C = ['#ff6464', '#ff9f3f', '#ffd840', '#63d46c', '#48c9e6', '#7c97ff', '#c684f5'];
/* 0 to 1 through the year -> which month, and how far into it */
const monthOf = Y => { const d = clamp(Y, 0, .99999) * 365; let m = 0; while (DAYS_BEFORE[m + 1] <= d) m++; return [m, (d - DAYS_BEFORE[m]) / (DAYS_BEFORE[m + 1] - DAYS_BEFORE[m])]; };

/* One little picture for each month, about 40 units tall, centred on 0,0. The last is the birthday cake. */
const ICON = [
  g => put(g, 0, 21, .36, snowman),
  g => put(g, 0, 2, 1.75, g => { shape(g, HEART, '#ff5470'); el(g, -5, -6, 2.4, 1.6, 'rgba(255,255,255,.6)', -.6); }),
  g => { snowdrop(g, -4, 19, 2.5); snowdrop(g, 8, 20, 1.9); },
  g => put(g, -2, 3, .44, g => umbrella(g), .14),
  g => { tulip(g, -7, 19, 1.9, '#ff6f91'); tulip(g, 8, 20, 1.7, '#ffd34d'); },
  g => put(g, 0, -1, 1.15, g => butterfly(g, '#ff9a3c', 1), .2),
  g => put(g, -2, 21, .37, parasol),
  g => put(g, 0, 6, 1.15, g => slice(g, .12)),
  g => apple(g, 0, 4, 15),
  g => maple(g, 0, 0, 21, '#ff9a35', .2),
  g => { for (const [x, y, n, r] of [[2, -7, 20, 7], [7, 4, 26, 6], [-3, 13, 15, 4]]) { g.strokeStyle = '#dbe9ff'; g.lineWidth = 3.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - n, y); g.lineTo(x + 6, y); g.arc(x + 6, y - r, r, PI / 2, -PI * .7, true); g.stroke(); } },
  g => put(g, 0, 21, .36, g => fir(g, { snow: 1, balls: 1, star: 1 })),
  g => put(g, 0, 18, .74, g => { cake(g); for (const x of [-8, 0, 8]) flame(g, x, -50, 3.2, 0); })
];

class Space {
  constructor(cv) { this.cv = cv; this.x = cv.getContext('2d'); this.o = []; this.icons = new Map(); }
  size(w, h, dpr) {
    if (w === this.w && h === this.h && dpr === this.dpr) return;
    Object.assign(this, { w, h, dpr }); this.cv.width = w * dpr; this.cv.height = h * dpr; this.icons.clear();
    const W = w * 1.16, H = h * 1.16, c = this.bg = sheet(W * dpr, H * dpr), g = c.getContext('2d'), r = rng(19); g.scale(dpr, dpr);
    g.fillStyle = lin(g, 0, 0, W * .6, H, '#0c1440', '#080d2e', '#050820'); g.fillRect(0, 0, W, H);
    glow(g, W * .78, H * .2, W * .5, H * .55, 'rgba(96,72,190,.20)', 'rgba(96,72,190,0)'); glow(g, W * .25, H * .9, W * .55, H * .5, 'rgba(40,110,190,.18)', 'rgba(40,110,190,0)');
    for (let i = 0; i < clamp(w * h / 900, 110, 420); i++) { const a = r(); el(g, r() * W, r() * H, .35 + a * a * 1.1, .35 + a * a * 1.1, r() > .82 ? `rgba(255,232,190,${.35 + a * .5})` : `rgba(226,236,255,${.25 + a * .55})`); }
  }
  /* a scratch canvas that only grows, so zooming doesn't keep making new ones */
  off(i, n) { let c = this.o[i]; if (!c || c.width < n || c.width > n * 2.5 + 200) c = this.o[i] = sheet(Math.ceil(n / 64) * 64 + 64, Math.ceil(n / 64) * 64 + 64); const q = c.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.globalAlpha = 1; q.clearRect(0, 0, c.width, c.height); return q; }
  stars(t, dx = 0, dy = 0) {
    const { x: g, w, h, dpr } = this; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    g.drawImage(this.bg, -w * .08 - clamp(dx, -w * .08, w * .08), -h * .08 - clamp(dy, -h * .08, h * .08), w * 1.16, h * 1.16);
    for (let i = 0; i < 26; i++) { const a = calm ? .6 : .5 + .5 * sin(t * (.8 + hash(i) * 1.4) + i * 3); const X = hash(i + 60) * w, Y = hash(i + 90) * h; g.globalAlpha = a * .9; el(g, X, Y, 1.1, 1.1, '#fff'); g.globalAlpha = a * .2; el(g, X, Y, 3.4, 3.4, '#cfe0ff'); } g.globalAlpha = 1;
  }
  sun(x, y, r, t, big = 1) {
    const g = this.x; g.save(); g.globalCompositeOperation = 'lighter';
    el(g, x, y, r * 3.6, r * 3.6, rad(g, x, y, r * .7, r * 3.6, 'rgba(255,196,84,.62)', [.16, 'rgba(255,168,58,.30)'], [.45, 'rgba(255,140,40,.08)'], [1, 'rgba(255,130,30,0)']));
    g.translate(x, y); g.rotate(calm ? 0 : t * .035);
    for (let i = 0; i < 18; i++) { g.rotate(TAU / 18); const n = r * (1.42 + .2 * (i % 2) + (calm ? 0 : .07 * sin(t * 1.7 + i * 2.1))) * (big > 1 ? 1.05 : 1); g.fillStyle = lin(g, r * .95, 0, n, 0, 'rgba(255,214,110,.62)', 'rgba(255,190,80,0)'); g.beginPath(); g.moveTo(r * .96, -r * .13); g.lineTo(n, 0); g.lineTo(r * .96, r * .13); g.fill(); }
    g.restore();
    if (ready(PIC.sun)) g.drawImage(PIC.sun, x - r, y - r, r * 2, r * 2); else el(g, x, y, r, r, '#ffd75e');
    el(g, x, y, r, r, rad(g, x, y, r * .2, r, 'rgba(255,255,236,.55)', [.7, 'rgba(255,238,170,.12)'], [1, 'rgba(255,150,30,.25)']));
  }
  /* The Earth. a: where our house is on the rim; sun: which way the Sun is. hut: the house and child standing on it. */
  globe(x, y, r, a, sun, t, hut) {
    const g = this.x, k = this.dpr, R = max(6, Math.round(r * k)), N = Math.ceil(R * (hut ? 3.3 : 2.06)), m = N / 2, q = this.off(0, N), cx = cos(sun), cy = sin(sun);
    el(g, x + cx * r * .05, y + cy * r * .05, r * 1.17, r * 1.17, rad(g, x + cx * r * .05, y + cy * r * .05, r * .93, r * 1.17, 'rgba(120,196,255,.62)', [.35, 'rgba(110,180,255,.2)'], [1, 'rgba(100,170,255,0)']));
    q.translate(m, m);
    if (hut) this.hut(q, R, a, hut, t);
    q.save(); q.rotate(a); if (ready(PIC.earth)) q.drawImage(PIC.earth, -R, -R, 2 * R, 2 * R); else el(q, 0, 0, R, R, '#2f7fe0');
    if (ready(PIC.clouds)) { q.rotate(calm ? 0 : t * .012); q.globalAlpha = .92; q.drawImage(PIC.clouds, -R, -R, 2 * R, 2 * R); } q.restore();
    q.save(); q.rotate(sun); q.globalCompositeOperation = 'source-atop';
    q.fillStyle = lin(q, R * .17, 0, -R * .22, 0, 'rgba(6,9,40,0)', [.5, 'rgba(6,9,40,.44)'], [1, 'rgba(6,9,40,.8)']); q.fillRect(-m, -m, N, N);
    q.fillStyle = rad(q, R * .6, 0, 0, R, 'rgba(255,244,210,.24)', 'rgba(255,244,210,0)'); q.fillRect(-m, -m, N, N); q.restore();
    if (R > 26 && ready(PIC.lights)) {
      const l = this.off(1, N); l.translate(m, m); l.save(); l.rotate(a); l.drawImage(PIC.lights, -R, -R, 2 * R, 2 * R); l.restore();
      l.rotate(sun); l.globalCompositeOperation = 'destination-in'; l.fillStyle = lin(l, 0, 0, -R * .25, 0, 'rgba(0,0,0,0)', '#000'); l.fillRect(-m, -m, N, N);
      q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'lighter'; q.drawImage(this.o[1], 0, 0, N, N, 0, 0, N, N); q.translate(m, m);
    }
    const dark = smooth((.12 - cos(a - sun)) / .3);
    if (hut && hut.house && dark > .02) this.on(q, R, a, hut.house / 107, g => { g.globalCompositeOperation = 'source-over'; g.globalAlpha = dark * (1 - (hut.sleep || 0) * .75); box(g, -33.5, -45.5, 25, 23, 1, '#ffd88a'); box(g, 15, -37, 13, 13, 1.5, '#ffd88a'); el(g, 0, -76, 6.6, 6.6, '#ffd88a'); stick(g, [[-21, -45.5], [-21, -22.5]], '#7a5a3a', 2); stick(g, [[-33.5, -34], [-8.5, -34]], '#7a5a3a', 2); g.globalCompositeOperation = 'lighter'; glow(g, -20, -34, 58, 48, 'rgba(255,190,90,.5)', 'rgba(255,170,60,0)'); });
    g.drawImage(this.o[0], 0, 0, N, N, x - m / k, y - m / k, N / k, N / k);
  }
  on(q, R, a, s, f, lift = 0) { q.save(); q.rotate(a + PI / 2); q.translate(0, -R * (.982 + lift)); q.scale(s * R, s * R); f(q); q.restore(); }
  hut(q, R, a, o, t) {
    shades = 0; const m = o.m ?? 11;
    if (o.fir) this.on(q, R, a - .33, o.house * .92 / 107, g => fir(g, { snow: snowy(m), balls: 1, star: 1 }));
    if (o.house) this.on(q, R, a, o.house / 107, g => house(g, m));
    if (o.kid && (o.awake ?? 1) > .02) { q.save(); q.globalAlpha = o.awake ?? 1; this.on(q, R, a + (o.house ? .31 : 0), o.kid / 100, g => kid(g, { wear: snowy(m) ? 'winter' : 'summer', hat: snowy(m) ? 'wool' : null, scarf: snowy(m) ? '#ffd05c' : null, t, arms: o.arms || [[-24, -70 + (calm ? 0 : sin(t * 5) * 6)], [24, -84 - (calm ? 0 : sin(t * 5) * 6)]] })); q.restore(); }
    shades = 1;
  }
  moon(x, y, r, sun, lit) {
    const g = this.x, k = this.dpr, R = max(4, Math.round(r * k)), N = R * 2 + 4, m = N / 2, q = this.off(2, N);
    if (lit > 0) { const X = x + cos(sun) * r * .18, Y = y + sin(sun) * r * .18; el(g, X, Y, r * 1.75, r * 1.75, rad(g, X, Y, r * .8, r * 1.75, `rgba(214,226,255,${.34 * lit})`, 'rgba(200,216,255,0)')); }
    q.translate(m, m); if (ready(PIC.moon)) q.drawImage(PIC.moon, -R, -R, 2 * R, 2 * R); else el(q, 0, 0, R, R, '#d8d4c8');
    q.globalCompositeOperation = 'source-atop'; q.rotate(sun); q.fillStyle = `rgba(255,252,240,${R < 60 * k ? .36 : .2})`; q.fillRect(-m, -m, N, N); q.fillStyle = lin(q, R * .1, 0, -R * .13, 0, 'rgba(9,13,44,0)', 'rgba(9,13,44,.87)'); q.fillRect(-m, -m, N, N);
    if (lit < 1) { q.fillStyle = `rgba(9,13,44,${.8 * (1 - lit)})`; q.fillRect(-m, -m, N, N); }
    g.drawImage(this.o[2], 0, 0, N, N, x - m / k, y - m / k, N / k, N / k);
  }
  icon(k, s) { const key = k + '|' + Math.round(s); let c = this.icons.get(key); if (!c) { c = sheet(s * 1.3 * this.dpr, s * 1.3 * this.dpr); const g = c.getContext('2d'); g.scale(c.width / 52, c.height / 52); g.translate(26, 26); shades = 0; ICON[k](g); shades = 1; this.icons.set(key, c); } return c; }

  /* ---------- a day, a week, a year ---------- */
  yearPlan(foot = 0) {
    const { w, h } = this, H = h - foot, r1 = clamp(min(w, h) * .068, 13, 34), pad = r1 * 1.78 + 5, B0 = h / 2 - pad, A = min(w / 2 - pad, B0 * 1.8), B = min(B0, A * .86);
    return { E: [w * .6, H * .505], r0: min(H * .25, w * .2), r1, S: [-w * .015, H * .505], R0: min(h * .36, w * .2), R1: B * .28, C: [w / 2, h / 2], A, B, band: clamp(B * .085, 7, 17) };
  }
  at(p, Y, k = 1) { const a = Y * TAU; return [p.C[0] + p.A * k * cos(a), p.C[1] - p.B * k * sin(a)]; }
  /* v: z zoom · H hours · Y trip · ring months shown · arc hour it started or null · week 0-1 · point · sleep · awake · glow · bday month or -1 · year */
  year(v) {
    const g = this.x, { w, h } = this, t = v.t, p = this.yearPlan(v.foot), z = clamp(v.z), far = smooth((z - .45) / .5), [ex, ey] = this.at(p, v.Y).map((q, i) => lerp(p.E[i], q, z));
    const r = p.r0 ** (1 - z) * p.r1 ** z, sx = lerp(p.S[0], p.C[0], z), sy = lerp(p.S[1], p.C[1], z), R = p.R0 ** (1 - z) * p.R1 ** z, sun = Math.atan2(sy - ey, sx - ex), rim = H => sun - (H - 12) * PI / 12, a = rim(v.H);
    this.stars(t, (z - .5) * w * .1, 0);
    /* sunshine reaching across to the Earth */
    g.save(); g.globalCompositeOperation = 'lighter'; if (z < 1) { g.globalAlpha = 1 - z; g.fillStyle = lin(g, sx, 0, ex, 0, 'rgba(255,196,90,.20)', 'rgba(255,196,90,0)'); g.fillRect(0, 0, ex, h); this.beams(sx + R, h * .12, ex - r * 1.02, h * .88, t, .3 * (1 - z)); }
    if (far > 0) { g.globalAlpha = far; el(g, sx, sy, p.A, p.A, rad(g, sx, sy, 0, p.A, 'rgba(255,190,80,.20)', 'rgba(255,170,60,0)')); } g.restore();
    if (far > 0) this.ring(p, v, far);
    this.sun(sx, sy, R, t);
    if (far > 0) {
      this.months(p, v, far);
      if (v.year) { g.globalAlpha = far; g.font = `700 ${R * .74}px Andika, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#7a3c00'; g.fillText(v.year, sx, sy + R * .04); g.globalAlpha = 1; }
    }
    if (v.week > .01) this.week(ex, ey, r, rim, v);
    const hs = lerp(.43, .72, z);
    this.globe(ex, ey, r, a, sun, t, { house: hs, kid: hs * .74, fir: 1, sleep: v.sleep, awake: v.awake, m: v.m });
    if (v.arc != null) this.arrow(ex, ey, r * 1.58, rim(v.arc), a, max(3, r * .05), '#ffd75e');
    if (v.point > .01) this.pointer(ex, ey, r, a, t, v.point);
  }
  ring(p, v, al) {
    const g = this.x, arc = (a, b, c, lw) => { if (b <= a) return; g.strokeStyle = c; g.lineWidth = lw; g.lineCap = 'butt'; g.beginPath(); g.ellipse(p.C[0], p.C[1], p.A, p.B, 0, -a * TAU, -b * TAU, true); g.stroke(); };
    g.save(); g.globalAlpha = al; g.setLineDash([5, 8]); arc(0, 1, 'rgba(214,226,255,.5)', 2); g.setLineDash([]);
    const gap = .0016, upto = v.ring, now = monthOf(v.Y)[0];
    for (let m = 0; m < 12; m++) {
      const a = DAYS_BEFORE[m] / 365 + gap, b = DAYS_BEFORE[m + 1] / 365 - gap, e = min(b, upto);
      g.globalAlpha = al * .34; arc(a, e, MONTH_C[m], p.band);
      g.globalAlpha = al; arc(a, min(e, v.Y), MONTH_C[m], p.band);
      if (v.hi && m === now && upto >= b) { g.globalAlpha = al * .5; arc(a, b, MONTH_C[m], p.band); g.globalAlpha = al * .25; arc(a, b, '#ffffff', p.band); }
    }
    if (v.glow > .01) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = al * v.glow * (calm ? .4 : .3 + .25 * sin(v.t * 3)); for (let m = 0; m < 12; m++) arc(DAYS_BEFORE[m] / 365, DAYS_BEFORE[m + 1] / 365, MONTH_C[m], p.band * 2.1); g.globalCompositeOperation = 'source-over'; }
    if (upto > 0 && upto < 1) { const [x, y] = this.at(p, upto); g.globalAlpha = al; el(g, x, y, p.band * 2, p.band * 2, rad(g, x, y, 0, p.band * 2, 'rgba(255,255,230,.95)', 'rgba(255,220,120,0)')); }
    /* New Year's Day: where every trip starts and ends */
    if (upto > 0) { const [x, y] = this.at(p, 0); g.globalAlpha = al; stick(g, [[x - p.band * .95, y], [x + p.band * .95, y]], '#fff', 3); star(g, x + p.band * 1.5, y, p.band * .75, '#ffe27a'); }
    g.restore();
  }
  months(p, v, al) {
    const g = this.x, [now, f] = monthOf(v.Y), pos = v.Y >= 1 ? 12 : v.Y < 0 ? -1 : now + f, s = clamp(p.B * .34, 22, 64), pop = k => k < 0 ? 0 : k > 1 ? 1 : 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
    /* the little pictures make room for the Earth and the house as they go by */
    const E = this.at(p, v.Y), spot = (Y, size) => { const q = this.at(p, Y, .735), x = q[0] - p.C[0], y = q[1] - p.C[1], d = Math.hypot(x, y), gap = max(0, p.r1 * 1.95 + size * .45 - Math.hypot(q[0] - E[0], q[1] - E[1])), k = max(min(d, p.R1 * 1.5 + size * .5), d - gap) / d; return [p.C[0] + x * k, p.C[1] + y * k]; };
    const one = (k, Y, size, q) => { const c = this.icon(k, size), [x, y] = spot(Y, size), n = size * 1.3 * q; g.drawImage(c, x - n / 2, y - n / 2, n, n); };
    g.save(); g.globalAlpha = al;
    for (let m = 0; m < 12; m++) { const q = pop((pos - m - .01) / .09); if (q <= 0) continue; const on = v.hi && m === now && pos < 12, Y = (DAYS_BEFORE[m] + DAYS_BEFORE[m + 1]) / 730; if (on) { const [x, y] = spot(Y, s); el(g, x, y, s * .95, s * .95, rad(g, x, y, 0, s * .95, 'rgba(255,240,190,.38)', 'rgba(255,240,190,0)')); }
      one(m, Y + (v.bday === m && pos > m + .9 ? -.016 : 0), s, q * (on ? 1.22 + (calm ? 0 : .05 * sin(v.t * 4)) : 1)); if (v.bday === m) { const c = pop((pos - m - .9) / .06); if (c > 0) one(12, Y + .024, s * .86, c); } }
    g.restore();
  }
  /* each day of the week paints its own ring round the Earth */
  week(x, y, r, rim, v) {
    const g = this.x; g.save(); g.lineCap = 'round';
    for (let i = 0; i < 7; i++) { const f = clamp((v.H - v.week0 - i * 24) / 24); if (f <= 0) break; const q = r * (1.52 + i * .058), a0 = rim(v.week0), lw = max(2, r * .043); g.globalAlpha = v.week * (calm || !v.cheer ? 1 : .72 + .28 * sin(v.t * 5 - i * .8)); g.strokeStyle = DAY_C[i]; g.lineWidth = lw; g.beginPath(); g.arc(x, y, q, a0, a0 - f * TAU, true); g.stroke();
      if (f < 1) { const a = a0 - f * TAU, X = x + cos(a) * q, Y = y + sin(a) * q; el(g, X, Y, lw * 3, lw * 3, rad(g, X, Y, 0, lw * 3, rgb(mix(hex(DAY_C[i]), [255, 255, 255], .6), .95), rgb(hex(DAY_C[i]), 0))); } }
    g.restore();
  }
  arrow(x, y, r, a0, a1, lw, c) { /* how far round it has turned */
    const g = this.x, n = min(TAU, a0 - a1); if (n < .03) return; g.save(); g.lineCap = 'round'; g.lineWidth = lw;
    for (let i = 0; i < 40; i++) { const k = i / 40; g.strokeStyle = rgb(hex(c), .12 + .83 * k); g.beginPath(); g.arc(x, y, r, a0 - n * k, a0 - n * (k + 1 / 40), true); g.stroke(); }
    g.translate(x + cos(a1) * r, y + sin(a1) * r); g.rotate(a1 - PI / 2); g.fillStyle = c; g.beginPath(); g.moveTo(lw * 3.2, 0); g.lineTo(-lw * 1.3, -lw * 2.3); g.lineTo(-lw * .4, 0); g.lineTo(-lw * 1.3, lw * 2.3); g.fill(); g.restore();
  }
  pointer(x, y, r, a, t, al) { const g = this.x, d = r * (1.72 + (calm ? 0 : .07 * sin(t * 5))); g.save(); g.globalAlpha = al; g.translate(x + cos(a) * d, y + sin(a) * d); g.rotate(a + PI); g.scale(r / 60, r / 60); g.shadowColor = 'rgba(255,200,60,.8)'; g.shadowBlur = 12; shape(g, 'M0 0-15-14C-17-16-20-14-20-11V-5H-36C-38-5-39-4-39-2V2C-39 4-38 5-36 5H-20V11C-20 14-17 16-15 14L0 0Z'.replace(/^M0 0/, 'M16 0L'), '#ffd75e'); g.restore(); }
  beams(x0, y0, x1, y1, t, al) { /* sunlight streaming across */
    const g = this.x, n = 11; g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; for (let i = 0; i < n; i++) { const y = lerp(y0, y1, (i + .5) / n), L = x1 - x0, k = calm ? .5 : (t * .16 + hash(i + 2)) % 1, a = x0 + k * L, q = min(L * .2, 64), A = al * sin(k * PI); g.strokeStyle = lin(g, a - q, 0, a, 0, 'rgba(255,220,130,0)', `rgba(255,226,146,${A})`); g.lineWidth = 2.4; g.beginPath(); g.moveTo(a - q, y); g.lineTo(a, y); g.stroke(); } g.restore();
  }

  /* ---------- why the Moon changes shape ---------- */
  /* v: th the Moon's place · lit · rays · path · sight · shots [from, to, how far] */
  phases(v) {
    const g = this.x, { w, h } = this, t = v.t, lo = min(w, h), sr = min(h * .33, w * .17), S = [sr * .55, h / 2], E = [w * .625, h / 2], er = clamp(lo * .115, 18, 66), mr = er * .6, R = min(w - E[0] - mr - 6, h / 2 - mr - 6, E[0] - S[0] - sr * 1.25 - mr), th = v.th * PI / 180, M = [E[0] + R * cos(th), E[1] - R * sin(th)];
    const shot = n => n === 'sun' ? [...S, lo * .37 / sr] : n === 'earth' ? [E[0], E[1] - er * .16, lo * .3 / er] : n === 'moon' ? [...M, lo * .36 / mr] : [w / 2, h / 2, 1];
    const a = shot(v.shots[0]), b = shot(v.shots[1]), k = v.shots[2], s = a[2] ** (1 - k) * b[2] ** k;
    /* move the view so that what we zoom towards stays in sight */
    const q = abs(a[2] - b[2]) < .01 ? k : clamp((1 / a[2] - 1 / s) / (1 / a[2] - 1 / b[2])), fx = lerp(a[0], b[0], q), fy = lerp(a[1], b[1], q), X = p => [(p[0] - fx) * s + w / 2, (p[1] - fy) * s + h / 2], Sc = X(S), Ec = X(E), Mc = X(M);
    this.stars(t, (fx - w / 2) * .12, (fy - h / 2) * .12);
    g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = lin(g, Sc[0], 0, Sc[0] + w * .9 * s, 0, `rgba(255,200,100,${.16 + .08 * v.rays})`, 'rgba(255,200,100,0)'); g.fillRect(0, 0, w, h); g.restore();
    this.beams(Sc[0] + sr * s, h / 2 - h * .44 * s, Sc[0] + w * 1.05 * s, h / 2 + h * .44 * s, t, .28 + .3 * v.rays);
    /* the Moon's path */
    g.save(); g.setLineDash([6, 9]); g.lineWidth = lerp(1.6, 3, v.path); g.strokeStyle = rgb(mix([220, 230, 255], [255, 215, 94], v.path), lerp(.28, .9, v.path)); g.beginPath(); g.arc(Ec[0], Ec[1], R * s, 0, TAU); g.stroke(); g.restore();
    /* the Sun as a big flashlight */
    if (v.rays > .01) { const ang = Math.atan2(Mc[1] - Sc[1], Mc[0] - Sc[0]), L = Math.hypot(Mc[0] - Sc[0], Mc[1] - Sc[1]), f = L * v.rays; g.save(); g.globalCompositeOperation = 'lighter'; g.translate(Sc[0], Sc[1]); g.rotate(ang); g.fillStyle = lin(g, 0, 0, f, 0, 'rgba(255,206,96,.50)', [.72, 'rgba(255,214,110,.34)'], [1, `rgba(255,222,130,${.3 * smooth((v.rays - .9) * 10)})`]); const e = f / L; g.beginPath(); g.moveTo(0, -sr * s * .72); g.lineTo(f, -lerp(sr * .72, mr, e) * s); g.lineTo(f, lerp(sr * .72, mr, e) * s); g.lineTo(0, sr * s * .72); g.fill(); g.restore(); }
    this.sun(Sc[0], Sc[1], sr * s, t, 2);
    const up = -PI / 2 - .42, to = -th, d = ((to - up) % TAU + TAU + PI) % TAU - PI, face = up + d * v.sight;
    if (v.sight > .01) { /* what the child sees */
      const K = [Ec[0] + cos(face) * er * 1.45 * s, Ec[1] + sin(face) * er * 1.45 * s], nx = -sin(to) * mr * s, ny = cos(to) * mr * s; g.save(); g.globalAlpha = v.sight; g.fillStyle = lin(g, K[0], K[1], Mc[0], Mc[1], 'rgba(255,255,255,.05)', 'rgba(255,255,255,.24)'); g.beginPath(); g.moveTo(...K); g.lineTo(Mc[0] + nx, Mc[1] + ny); g.lineTo(Mc[0] - nx, Mc[1] - ny); g.fill(); g.setLineDash([3, 6]); g.lineCap = 'round'; g.lineWidth = 1.8; g.strokeStyle = 'rgba(255,255,255,.7)'; for (const e of [1, -1]) { g.beginPath(); g.moveTo(...K); g.lineTo(Mc[0] + nx * e, Mc[1] + ny * e); g.stroke(); } g.restore();
    }
    /* the real Sun is so far away that its light comes straight from the left everywhere */
    this.globe(Ec[0], Ec[1], er * s, face, PI, t, { house: lerp(.46, 0, v.sight), kid: lerp(.34, .62, v.sight), m: 6, arms: v.sight > .5 ? [[-24, -36], [24, -90]] : undefined });
    this.moon(Mc[0], Mc[1], mr * s, PI, v.lit);
  }
}
