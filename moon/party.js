/* The party: what flies over the whole page. Big 3-2-1 numbers, fireworks, confetti, and one year changing into the next.
   At New Year it fills the page with the snowy yard; at other times it is see-through. */
const PARTY_C = ['#ff5d6c', '#ffd75e', '#6fd3ff', '#8be38b', '#ff9ad5', '#c9a2ff', '#ffb04d'];
class Party {
  constructor(cv) { this.cv = cv; this.yard = new Yard(cv); this.boom = []; this.bits = []; this.next = 0; this.n = 0; this.cut = new Map(); }
  size(w, h, dpr) { if (w !== this.w || h !== this.h || dpr !== this.dpr) this.cut.clear(); this.yard.size(w, h, dpr); this.w = w; this.h = h; this.dpr = dpr; }
  clear() { this.boom = []; this.bits = []; this.next = 0; }
  launch(x, y, size) { if (this.boom.length > 9) return; const k = this.n++; this.boom.push(new Burst(x, y, size, PARTY_C[k % PARTY_C.length], k * 3 + 1, performance.now() / 1000)); }
  confetti(n, top) { const { w, h } = this; for (let i = 0; i < n && this.bits.length < 260; i++) this.bits.push({ x: Math.random() * w, y: top ? -20 - Math.random() * h * .5 : -12, v: .12 + Math.random() * .14, s: Math.random() * .03 - .015, r: Math.random() * 6, q: 2 + Math.random() * 5, c: PARTY_C[this.n++ % 7], k: Math.random(), w: 5 + Math.random() * 6 }); }
  /* v: full 0-1 (the yard fills the page) · fx · p how far into the line · from/to years · dt · t · scene, moon, H for the full picture */
  draw(v) {
    const { w, h, dpr, yard } = this, g = yard.x, t = v.t, u = min(w, h), busy = v.fx === 'party' || v.fx === 'flip' || v.fx === 'free';
    if (busy && !calm && t > this.next) { this.launch(w * (.12 + Math.random() * .76), h * (.10 + Math.random() * .34), u * (.16 + Math.random() * .16)); this.next = t + (v.fx === 'party' ? .42 : v.fx === 'flip' ? .8 : 1) * (.6 + Math.random() * .8); }
    if (busy && calm && !this.boom.length) this.launch(w * .25, h * .2, u * .2);
    if (!calm && (v.fx === 'party' || v.fx === 'confetti' || v.fx === 'flip')) this.confetti(Math.random() < v.dt * (v.fx === 'flip' ? 14 : 34) ? 1 + (Math.random() * 2 | 0) : 0);
    this.boom = this.boom.filter(b => !b.done());
    if (v.full > .01) yard.draw({ a: v.scene, b: v.scene, k: 0, H: v.H, t, boom: this.boom, moon: v.moon, sleep: 0 });
    else { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, w, h); for (const b of this.boom) b.draw(g, 1); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1;
    this.bits = this.bits.filter(b => (b.y += b.v * h * v.dt, b.x += sin(t * b.q * .5 + b.r) * .6 + b.s * w * v.dt, b.y < h + 20));
    for (const b of this.bits) { g.save(); g.translate(b.x, b.y); g.rotate(b.r + t * b.q * .6); g.scale(1, cos(t * b.q + b.r)); g.fillStyle = b.c; b.k < .3 ? (g.beginPath(), g.arc(0, 0, b.w * .55, 0, TAU), g.fill()) : g.fillRect(-b.w / 2, -b.w * .3, b.w, b.w * .6); g.restore(); }
    if (v.fx === 'count') this.count(g, v.p, t); else if (v.fx === 'flip') this.flip(g, v.from, v.to, v.p, t); else if (v.fx === 'party' && v.to) this.digits(g, String(v.to), w / 2, h * .27, this.big(4), t, 1, 1);
  }
  big(n) { return min(this.h * .36, this.w / (n * .66)); }
  /* one glowing digit, drawn once and then reused at any size */
  digit(d, c, size) {
    const S = Math.ceil(size * this.dpr), key = d + c + S, q = this.cut.get(key); if (q) return q;
    const o = sheet(S * 1.5, S * 1.9), g = o.getContext('2d'); g.font = `700 ${S}px Andika, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.translate(S * .75, S * .95);
    g.shadowColor = 'rgba(255,170,40,.75)'; g.shadowBlur = S * .22; g.strokeStyle = '#a34a00'; g.lineWidth = S * .075; g.strokeText(d, 0, 0); g.shadowBlur = 0; g.fillStyle = lin(g, 0, -S * .4, 0, S * .4, '#fffbe0', c, '#ffb52e'); g.fillText(d, 0, 0);
    const r = { o, w: g.measureText('0').width / S }; this.cut.set(key, r); return r;
  }
  digits(g, s, x, y, size, t, al, wave, c = '#ffe27a', from = this.big(4)) {
    if (size < 2 || al <= 0) return; g.save(); g.globalAlpha = al; const W = this.digit('0', c, from).w * size * 1.04, x0 = x - W * (s.length - 1) / 2;
    [...s].forEach((d, i) => { const Y = y + (calm ? 0 : sin(t * 3 - i * .7) * size * .035 * wave), X = x0 + i * W; g.drawImage(this.digit(d, c, from).o, X - size * .75, Y - size * .95, size * 1.5, size * 1.9); }); g.restore();
  }
  count(g, p, t) { /* p runs 0 to 3: each number bounces in and grows away */
    const i = clamp(floor(p), 0, 2), f = clamp(p - i), q = f < .22 ? f / .22 : 1, pop = calm ? 1 : Math.max(0, 1 + 2.2 * (q - 1) ** 3 + 1.2 * (q - 1) ** 2), out = i < 2 ? smooth((f - .8) / .2) : 0, most = min(this.h * .62, this.w * .7), size = most * (pop * (1 + out * .25) + f * .05), y = this.h * .4;
    g.save(); g.strokeStyle = `rgba(255,255,255,${.5 * (1 - f)})`; g.lineWidth = 5; g.beginPath(); g.arc(this.w / 2, y, size * (.3 + f * .45), 0, TAU); g.stroke(); g.restore(); this.digits(g, String(3 - i), this.w / 2, y, size, t, 1 - out * .9, 0, ['#8be38b', '#6fd3ff', '#ffe27a'][i], most);
  }
  flip(g, a, b, p, t) { /* the old year waves and floats away, the new one drops in */
    const { w, h } = this, S = this.big(4), y = h * .27, out = smooth((p - .36) / .2), q = clamp((p - .46) / .22), drop = q <= 0 ? null : 1 + 2.4 * (q - 1) ** 3 + 1.4 * (q - 1) ** 2;
    if (out < 1) { g.save(); g.translate(w / 2 - out * w * .25, y - out * h * .34); g.rotate((calm ? 0 : sin(t * 5) * .05) - out * .3); this.digits(g, String(a), 0, 0, S * .86 * (1 - out * .5), t, 1 - out, .6, '#cfe0ff'); g.restore(); }
    if (drop != null) this.digits(g, String(b), w / 2, y - (1 - drop) * h * .5, S, t, smooth(q * 3), 1);
  }
}
