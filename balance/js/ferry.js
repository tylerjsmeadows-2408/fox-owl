// The car ferry: rows of five on the left and on the right. It rolls to the heavier side; when both sides carry the same it lies level and sails.
import * as T from 'three';
import { Play, V3 } from './play.js';
import { outdoors, ground, water, Batch, clearScene, lerp, clamp, smooth, dice } from './world.js';
import { CarPool, KINDS, COATS } from './cars.js';
import { plant, forest } from './trees.js';
import { Smoke, painted, glow } from './kit.js';
import { numeral, COLOR } from './blocks.js';
import { grade, model } from './gl.js';
import { away } from './input.js';
import { ui } from './ui.js';
import * as S from './sound.js';
import * as V from './voice.js';
import { LEVELS, sum } from './levels.js';
import { M, stripeMat, prop, crowd, keep } from './props.js';

const AZ = 2.3, CW = 2.35, CL = 5.15, AISLE = 1.0, DECK = 1.55, QZ = 10.1, RL = 3.2, VIEW = { 2: [[0, 11.9, 28.2], [0, 1.0, -.6]], 4: [[0, 17.6, 30.4], [0, .2, .6]] };

export default class Ferry extends Play {
  constructor(go) { super(go, 'ferry'); this.max = 6.5; this.stiff = 2.9; this.damp = .30; this.traySpin = 0; this.want = 1.5; this.trayAt = .78; this.maxRows = 1; this.view(...VIEW[2]); this.depth = 2; }
  async build() {
    const s = this.scene; this.sky = outdoors(s, 'clear', { az: AZ, el: .66, area: 21, areaY: 17, at: new V3(0, 1, 2), fog: .0030, env: 1.45, haze: 1.12, sky: 1.18, sun: 13 });
    this.sea = water(s, { w: 700, d: 420, y: 0, name: 'clear', turn: (AZ - .6274) / (2 * Math.PI), sky: this.sky, deep: '#0d3a48', shallow: '#2a7c84', rough: .55, scale: 8, flow: [.01, .02], wave: 0 }); this.sea.position.z = -190; s.userData.before = c => this.sea.userData.mirror(c);
    // the quay, close to him
    const b = new Batch(); b.box(90, 4, 25, M.concrete, 0, DECK - 2.02, QZ + 12.8); b.box(90, .3, .7, M.slab, 0, DECK - .13, QZ + .35); for (let x = -40; x <= 40; x += 4) b.bar([x, -1, QZ + .15], [x, DECK - .3, QZ + .15], .5, M.flat('#25282b', .9), 10); for (const x of [-17, 17]) { b.add(new T.CylinderGeometry(.34, .42, .8, 18), M.flat('#2c3034', .5, .5), x, DECK + .4, QZ + 1.3); b.add(new T.CylinderGeometry(.5, .5, .16, 18), M.flat('#2c3034', .5, .5), x, DECK + .82, QZ + 1.3); } b.into(s);
    const road = new T.Mesh(new T.PlaneGeometry(90, 22).rotateX(-Math.PI / 2), M.asphalt); road.position.set(0, DECK + .0, QZ + 11.7); road.receiveShadow = true; s.add(road);
    this.boat = new T.Group(); s.add(this.boat); this.body = new T.Group(); this.boat.add(this.body); this.pad = {}; for (const [k, x] of [['L', -1], ['R', 1]]) { const p = new T.Group(); p.userData.k = x; this.body.add(p); this.pad[k] = p; }
    this.ramps = [-1, 1].map(k => { const h = new T.Group(), r = new Batch(); r.box(5 * CW - .3, .16, RL, M.tread, 0, -.08, RL / 2); for (const x of [-1, 1]) r.box(.16, .34, RL, M.paint('#f0ae12'), x * (2.5 * CW - .15), 0, RL / 2); r.box(5 * CW - .3, .18, .14, stripeMat.hazard, 0, -.06, RL); r.into(h); h.userData.k = k; this.body.add(h); return h; });
    this.yard = new T.Group(); this.yard.position.set(0, DECK, 17.4); s.add(this.yard); this.pool = new CarPool(s, 34);
    this.foam = new Smoke(420, { lit: '#ffffff', dark: '#b9d2da', g: 0, drag: 1.4, floor: 0 }); s.add(this.foam.mesh); this.jets = new Smoke(620, { lit: '#ffffff', dark: '#b4d6e6', g: -8.4, drag: .2, floor: 0 }); s.add(this.jets.mesh); this.puffs = new Smoke(90, { lit: '#9a9a9a', dark: '#5c6066', g: .7, drag: .5 }); s.add(this.puffs.mesh); this.clouds = new Smoke(60, { lit: '#d9d4c8', dark: '#8f8b82', g: .3, drag: 1.5 }); s.add(this.clouds.mesh);
    this.drawBoat(2); await Promise.all([this.scenery(), this.sky.ready, this.pool.load()]); this.ready = true;
  }
  /** deck with room for `rows` rows of five on each side */
  drawBoat(rows) {
    if (this.hull && this.depth === rows) return; this.depth = rows; if (this.hull) { this.hull.traverse(o => o.geometry?.dispose()); this.hull.removeFromParent(); } const g = this.hull = new T.Group(); this.body.add(g); const W = 10 * CW + AISLE + 1.6, D = this.D = rows * CL + (rows > 2 ? 1.3 : 0) + 2.2, b = new Batch(), hull = M.paint('#1d5fa8'), white = M.paint('#f6f5f0', { r: .4, clean: true }), y = DECK; this.W = W; this.zf = -D / 2 + 1.5; // the far row starts here
    b.box(W, 1.5, D, hull, 0, y - .95, 0); b.box(W + .1, .3, D + .1, M.paint('#c8392c'), 0, .12, 0); b.box(W, .2, D, M.asphalt, 0, y - .1, 0); for (const k of [-1, 1]) { b.box(.3, 1.15, D, white, k * (W / 2 - .15), y + .5, 0); b.box(.36, .16, D + .04, hull, k * (W / 2 - .15), y + 1.1, 0); for (let i = 0; i < 3; i++) b.add(new T.TorusGeometry(.42, .13, 8, 20), M.paint('#ef6a1a'), k * (W / 2 - .36), y + .6, -D / 2 + 2 + i * (D - 4) / 2, { ry: Math.PI / 2 }); }
    b.box(W, 1.15, .3, white, 0, y + .5, -D / 2 + .15); b.box(W, .16, .36, hull, 0, y + 1.1, -D / 2 + .15); b.box(AISLE - .5, .5, D - .8, M.paint('#f0ae12'), 0, y + .2, 0);
    // the bridge house stands on the far edge in the middle
    b.box(4.6, 2.6, 2.6, white, 0, y + 1.3, -D / 2 - 1.2); b.box(4.9, .2, 2.9, hull, 0, y + 2.65, -D / 2 - 1.2); b.box(3.6, 1.7, 2.2, white, 0, y + 3.6, -D / 2 - 1.2); b.box(3.3, .8, 2.28, M.flat('#16303f', .1, .5), 0, y + 3.8, -D / 2 - 1.2); b.box(4.0, .18, 2.7, hull, 0, y + 4.5, -D / 2 - 1.2); for (const x of [-1.7, 1.7]) { b.bar([x, y + 2.7, -D / 2 - 1.6], [x, y + 5.6, -D / 2 - 1.6], .5, M.paint('#c8392c'), 16); b.bar([x, y + 5.2, -D / 2 - 1.6], [x, y + 5.7, -D / 2 - 1.6], .54, M.flat('#1f2225', .6), 16); } b.bar([0, y + 4.5, -D / 2 - 1.2], [0, y + 7.4, -D / 2 - 1.2], .1, white, 8); b.into(g);
    // a white frame round every place
    const n = rows * 5, t = painted(128, 256, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,.92)'; c.lineWidth = 9; c.strokeRect(10, 10, w - 20, h - 20); }), im = new T.InstancedMesh(new T.PlaneGeometry(CW - .12, CL - .3).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: t, transparent: true, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2 }), n * 2), m = new T.Matrix4(); im.receiveShadow = true; im.renderOrder = 1; let i = 0; for (const s of [-1, 1]) for (let k = 0; k < n; k++) { const c = this.cell(k); m.makeTranslation(s * (AISLE / 2 + 2.5 * CW) + c.x, y + .012, c.z); im.setMatrixAt(i++, m); } g.add(im);
    for (const p of Object.values(this.pad)) p.position.set(p.userData.k * (AISLE / 2 + 2.5 * CW), y, 0); for (const r of this.ramps) r.position.set(r.userData.k * (AISLE / 2 + 2.5 * CW), y - .02, D / 2 - .1); this.boatZ = QZ + .7 - RL - D / 2; this.boat.position.set(0, 0, this.boatZ);
  }
  /** place number i of one side: rows of five from the far end */
  cell(i) { const r = Math.floor(i / 5); return { x: (i % 5 - 2) * CW, z: this.zf + CL / 2 - .4 + r * CL + (r > 1 ? 1.3 : 0) }; }
  async scenery() {
    const s = this.scene, m = ground({ a: ['grass', 'grass_n', 5], b: ['gravel', 'gravel_n', 4], mix: 'k=smoothstep(-66.,-62.,p.y+(nz-.5)*5.);', ca: '#c4d09a', cb: '#cdbfa9' }), g = new T.PlaneGeometry(700, 160, 70, 16); g.rotateX(-Math.PI / 2); const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i) - 142; P.setY(i, z > -64 ? -1.6 : z > -70 ? 1.2 : 1.6 + 5 * Math.max(0, Math.sin(x * .013 + 1.2)) * smooth((-z - 80) / 60)); } g.computeVertexNormals(); const land = new T.Mesh(g, m); land.position.z = -142; s.add(land);
    plant(s, [...forest(-190, -84, -40, -92, 60, 26, { seed: 5, size: 1.35, y: 1.5 }), ...forest(40, -90, 200, -84, 60, 26, { seed: 8, size: 1.35, y: 1.5 }), ...forest(-60, -112, 70, -112, 40, 20, { seed: 12, size: 1.3, y: 2 })], { seed: 2 }); const add = (...a) => prop(...a).then(q => { s.add(q); return q; }).catch(e => console.warn(a[0], e));
    const birds = await model('s_gull').catch(() => null); this.gulls = []; if (birds) for (let i = 0; i < 4; i++) { const q = birds.clone(true); q.traverse(o => { if (o.isMesh) { o.geometry.userData.keep = o.material.userData.keep = true; } }); s.add(q); this.gulls.push(q); }
    await Promise.all([add('b_flat', -34, 1.5, -100, .25), add('b_flat', 0, 1.5, -118, -.1), add('b_flat', 38, 1.5, -104, -.35), add('s_gull2', -17, DECK + .9, QZ + 1.3, 1.0, 1.4), add('s_tug', 26, -2.5, -38, 0, .23).then(q => { this.tug = q; }), crowd('p_cone', [[-15.3, DECK, QZ + 2.2], [15.3, DECK, QZ + 2.2, 1]]).then(q => s.add(q)).catch(() => {})]);
  }
  dispose() { this.exit(); this.pool.clear(); clearScene(this.scene); }
  exit() { super.exit(); this.engine?.stop(.1); this.engine = null; grade.fade = Math.min(grade.fade, 1); this.sail = null; if (this.boat) this.boat.position.set(0, 0, this.boatZ || 0); this.rampTo = 0; }

  // ---- blocks are cars here ---------------------------------------------------------------------------------------------
  /** a convoy of n, five in a row. One unit is one car wide. The group stands in the yard; its cars are drawn by the pool */
  make(n) {
    const g = new T.Group(), one = this.turn?.singles || this.free && n === 1; g.userData = { n, half: 1 }; const k = this.count_ = (this.count_ || 0) + 1; g.userData.cars = Array.from({ length: n }, (_, i) => { const c = this.pool.get(one ? KINDS[(k * 3 + i) % KINDS.length] : KINDS[n % KINDS.length], one ? COATS[(k * 7 + i) % COATS.length] : n === 7 ? '#59636d' : COLOR[n]); c.at = 'yard'; c.t = 0; c.j = i; c.show = false; return c; });
    if (!one) { const p = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: numeral(n), transparent: true, color: '#f4f2ee' })); p.position.set(Math.min(n, 5) / 2, .58, (n > 5 ? 2.0 : .95) + .12); p.scale.setScalar(.95); p.renderOrder = 4; g.add(p); g.userData.plate = null; g.userData.sign = p; } return g;
  }
  forget(p) { for (const c of p.g.userData.cars) this.pool.drop(c); super.forget(p); }
  shelves() {}
  /** cars stand on the quay: they come nearer or go farther instead of higher or lower */
  placeYard(c) { const r = V0.set(0, -this.trayAt, .5).unproject(c).sub(c.position), k = (DECK - c.position.y) / r.y; this.yard.position.set(0, DECK, clamp(c.position.z + r.z * k, QZ + 2.2, 24)); }
  span(n) { return Math.min(n, 5); }
  layTray() { const real = this.tray.map(p => p?.n); for (const p of this.tray) if (p) p.n = this.span(p.n); super.layTray(); this.tray.forEach((p, i) => { if (p) { p.n = real[i]; p.home.y = 0; } }); this.quay = this.yard.position.y; }
  numbers(side) { if (this.turn?.singles) { const n = this.on[side].reduce((s, p) => s + p.n, 0); return n ? [n] : []; } return super.numbers(side); }
  /** cars that have reached their place */
  weight(side) { return this.on[side].reduce((s, p) => s + p.g.userData.cars.filter(c => c.t >= 1 && c.at === 'deck').length, 0); }
  still() { return this.pieces.every(p => (p.state === 'rest' || p.state === 'pop') && p.g.userData.cars.every(c => c.t >= 1 || c.at === 'yard')); }
  async setup(turn) {
    const list = []; for (const side of ['L', 'R']) for (const n of turn[side]) { const p = this.piece(n, { fixed: true }); p.side = side; p.state = 'rest'; p.landed = true; this.on[side].push(p); this.yard.add(p.g); p.g.position.set(side === 'L' ? -9 : 4, 0, -2.6); list.push(p); }
    this.tray = turn.tray.map(n => this.piece(n)); this.layTray(); this.tray.forEach((p, i) => { this.yard.add(p.g); const h = p.home; p.g.position.set(h.x, 0, 0); p.g.scale.setScalar(.001); p.state = 'pop'; p.wait = i * .07; }); ui.board([], []); let k = 0, f = 0; for (const p of list) { if (p.g.userData.sign) p.g.userData.sign.visible = false; for (const c of p.g.userData.cars) { c.at = 'deck'; c.t = -.10 * k++; c.fast = 1.5; c.from = new V3(p.side === 'L' ? -26 - f * 2 : 26, DECK, QZ + 3.6); c.s0 = 1; } }
    this.changed(); await this.until(() => this.still());
  }
  /** they drive on, one behind the other */
  board1(p, side) { const L = this.on[side], i = this.tray.indexOf(p); if (i >= 0) { p.seat = i; this.tray[i] = null; } p.side = side; L.push(p); p.state = 'rest'; p.landed = true; if (p.g.userData.sign) p.g.userData.sign.visible = false; p.g.userData.cars.forEach((c, j) => { c.from = c.pos.clone(); c.s0 = c.s; c.at = 'deck'; c.t = -.14 * j; c.fast = 1; c.told = false; c.back = false; }); S.horn(280 + Math.random() * 120, .12, .09); this.changed(); }
  /** …and back to the quay */
  leave(p) { const side = p.side, L = this.on[side]; L.splice(L.indexOf(p), 1); p.side = 'T'; if (this.tray[p.seat] === null) this.tray[p.seat] = p; else this.tray.push(p); p.g.position.set(p.home.x, 0, 0); p.g.scale.setScalar(1); p.g.userData.cars.forEach((c, j) => { c.at = 'yard'; c.out = c.pos.clone(); c.so = c.s; c.t = -.10 * (p.n - 1 - j); }); if (p.g.userData.sign) setTimeout(() => { if (p.side === 'T' && p.g.userData.sign) p.g.userData.sign.visible = true; }, 1300); S.horn(210, .10, .07); this.changed(); }
  rect(p) { if (p.side === 'T') { const g = p.g, w = this.span(p.n), d = Math.ceil(p.n / 5) * 2.15, q = p.n > 5 ? 1.05 : 0; let a = 1e9, b = 1e9, c = -1e9, e = -1e9; g.updateWorldMatrix(true, false); for (let i = 0; i < 8; i++) { V0.set(i & 1 ? w : 0, i & 2 ? .8 : 0, (i & 4 ? .9 : .9 - d) + q).applyMatrix4(g.matrixWorld); const [x, y] = this.px(V0); a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); e = Math.max(e, y); } return [a, b, c, e]; }
    let a = 1e9, b = 1e9, c = -1e9, e = -1e9; for (const q of p.g.userData.cars) for (const [dx, dy, dz] of [[-1, 0, 2], [1, 0, 2], [-1, 1.5, -2], [1, 1.5, -2]]) { const [x, y] = this.px(V0.copy(q.pos).add(V1.set(dx, dy, dz))); a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); e = Math.max(e, y); } return [a, b, c, e]; }
  padPoint(side) { const n = this.on[side].reduce((s, p) => s + p.n, 0), c = this.cell(Math.min(n, this.depth * 5 - 1)), q = this.px(V0.set(this.pad[side].position.x + c.x, DECK + .6, this.boat.position.z + c.z)); return [q[0], q[1]]; }
  sideOf(p) { const o = this.turn?.open; if (o !== 'LR') return o || 'R'; const c = this.center(p); return c[0] < innerWidth / 2 ? 'L' : 'R'; }
  guidePlace(c, x, y) { const r = V0.set(x, y, .5).unproject(c).sub(c.position), k = (DECK - c.position.y) / r.y; return V1.copy(c.position).addScaledVector(r, k); }
  down(f) { this.idle = 0; ui.nohand(); if (this.closed()) return; const q = this.hit(f.x, f.y); if (!q) { this.poke(f.x, f.y); return; } if (!this.active || q.fixed) { for (const c of q.g.userData.cars) c.hop = 1; S.horn(300, .1, .06); if (this.active || !V.voice.now) this.number(q); return; } this.held = q; q.id = f.id; q.x = f.x; q.y = f.y; }
  move2(f) { const q = this.held; if (!q || q.id !== f.id) return; if (f.far > 26) { this.held = null; this.send(q, q.side === 'T' && this.turn.open === 'LR' ? (f.x < innerWidth / 2 ? 'L' : 'R') : null); } }
  up(f) { const q = this.held; if (!q || (f && q.id !== f.id)) return; this.held = null; this.send(q); }
  letGo() { this.held = null; }
  send(q, side) { if (!this.active) return; if (q.side !== 'T') { this.leave(q); return; } side ||= this.sideOf(q); if (this.on[side].reduce((s, p) => s + p.n, 0) + q.n > this.depth * 5) { for (const c of q.g.userData.cars) c.hop = 1; S.boing(150, .2); return; } this.board1(q, side); if (!this.turn.singles) this.number(q); }

  // ---- the course of a level ---------------------------------------------------------------------------------------------
  async opening() { const T = this.free ? [{ L: [10], R: [] }] : LEVELS.ferry[this.level].turns, top = Math.max(...T.map(t => Math.max(sum(t.L), sum(t.R)))); this.freeTray = [1, 1, 1, 2, 3, 5]; const rows = top > 10 ? 4 : 2; this.drawBoat(rows); this.view(...VIEW[rows]); this.trayMax = rows > 2 ? 1.25 : 1.6; this.trayAt = rows > 2 ? .74 : .72; this.rampTo = 0; this.steady = false; this.party = -1; if (this.tug) this.tug.position.z = -38; this.standGuide(); }
  ask(i, again) { if (this.free) { if (again) this.tell('fe_free'); return; } if (again || i === 0) this.tell(this.level === 0 ? 'fe_intro' : this.level === 2 && !again ? 'fe_drag' : 'fe_ask'); }
  sentence() { const l = this.numbers('L'), r = this.numbers('R'); if (l.length === 1 && l[0] > 10 && r.length === 2 && Math.max(...r) === 10) return 'ten' + l[0]; return super.sentence(); }
  hintKey(lost) { return this.diff < 0 ? 'fe_less' : lost ? 'fe_other' : 'fe_more'; }
  locked() { this.rampTo = 1; S.hydraulic(1.1); }
  async win(turn, i) {
    this.steady = true; S.shipHorn(); this.tell('fe_go'); for (const p of this.pieces) if (p.side !== 'T') for (const c of p.g.userData.cars) c.hop = Math.random() * .6; this.engine = S.motor(24, .24); this.engine.set(.5); this.sail = { v: 0, t: 0 }; ui.show('home', 'lamps', 'skip'); this.skipped = false; const [p0, t0] = VIEW[this.depth]; this.look([p0[0], p0[1] - 2.2, p0[2] - 1], [t0[0], t0[1] + 1.4, t0[2] - 8], 3.5).catch(() => {});
    await this.until(() => this.skipped || this.sail.t > 5.2); await this.move(.4, k => { grade.fade = k; }); this.engine.stop(.3); this.engine = null; this.sail = null; await this.clean(); this.boat.position.set(0, 0, this.boatZ); this.rampTo = 0; this.ramp = 0; this.reset(); this.tilt.a = this.tilt.v = 0; this.steady = false; this.foam.clear(); if (!this.free && i === this.def.turns.length - 1) return; // the salute begins in the dark
    ui.show('home', 'board', 'lamps', 'ear', 'steps'); await this.move(.4, k => { grade.fade = 1 - k; });
  }
  async clean() { this.clearPieces(); this.tray = []; ui.board([], []); ui._on = false; ui.sign(0); document.querySelector('#board').classList.remove('equal'); }
  /** a salute in the harbour: a full deck, the cars hop in pairs, one on the left and one on the right, and the tugboat sprays water */
  async finale() {
    const n = this.depth * 5, [p, t] = VIEW[this.depth], C = {}; this.steady = true; this.turn = { L: [], R: [], tray: [], singles: true, open: 'R' };
    for (const side of ['L', 'R']) { const q = this.piece(n, { fixed: true }); q.side = side; q.state = 'rest'; q.landed = true; this.on[side].push(q); this.yard.add(q.g); C[side] = q.g.userData.cars; for (const c of C[side]) { c.at = 'deck'; c.t = 1; } }
    this.party = 0; if (this.tug) this.tug.position.set(17, 0, -27); ui.show('home', 'skip'); this.skipped = false; S.fanfare(); S.shipHorn(.2); setTimeout(() => S.gull(), 900); this.look([-7, 9.4, 24], [1, 3.2, -14], 2.2).then(ok => ok && this.look([6, 8.6, 23.4], [-2, 3.6, -15], 6)).catch(() => {}); await this.move(.5, k => { grade.fade = 1 - k; });
    for (let i = 0; i < n && !this.skipped; i++) { for (const k of ['L', 'R']) C[k][i].hop = 1; S.chime(S.note(i % 10, 330), .10, .6); await this.wait(n > 10 ? .17 : .28); } if (!this.skipped) await this.wait(.5);
    for (let r = 0; r < 3 && !this.skipped; r++) { for (const k of ['L', 'R']) for (const c of C[k]) c.hop = 1; S.horn(260 + r * 60, .25, .12); S.horn(330 + r * 60, .25, .08); await this.wait(.75); } if (!this.skipped) { S.shipHorn(); await this.wait(1.1); } this.party = -1; await this.look(p, t, 1.4);
  }
  button(id) { if (id === 'skip') this.skipped = true; }

  blocks(dt) { // (the shared version falls and stacks; here things drive)
    const f = 1 - Math.exp(-dt * 12), u = this.yard.scale.x; this.body.updateMatrixWorld(true); const bz = this.boat.position.z;
    for (const p of this.pieces) {
      const g = p.g, L = this.on[p.side]; if (p.state === 'pop') { p.wait -= dt; if (p.wait <= 0) { const k = clamp(-p.wait / .3); g.scale.setScalar(Math.max(.001, k * (1 + .25 * Math.sin(k * 3.1416)))); if (k >= 1) { p.state = 'rest'; g.scale.setScalar(1); } } } let base = 0; if (L) for (const q of L) { if (q === p) break; base += q.n; } g.updateWorldMatrix(true, false); const lit = p.lit || p.flash > 0; p.flash = Math.max(0, (p.flash || 0) - dt); if (lit && !p.was) g.userData.cars.forEach((c, i) => { c.hop = 1 + i * .06; }); p.was = lit; // the cars hop when their number is read or touched
      for (const c of g.userData.cars) {
        const old = V2.copy(c.pos); c.show = true; c.hop = Math.max(0, (c.hop || 0) - dt * 2.4); let y = Math.abs(Math.sin(c.hop * 9.4)) * .32 * Math.min(1, c.hop * 2), tilt = 0;
        // where it stands in the yard
        V0.set(c.j % 5 + .5, 0, (p.n > 5 ? 1.05 : 0) - Math.floor(c.j / 5) * 2.1).applyMatrix4(g.matrixWorld); const s = u * g.scale.x / CW * 1.02, home = V0;
        if (c.at === 'yard') { if (c.t < 1 && c.out) { c.t = Math.min(1, c.t + dt / 1.25); const k = smooth(c.t); if (c.t > 0) { V1.set(c.out.x, DECK, QZ + 2); quad(c.pos, c.out, V1, home, k); c.s = lerp(c.so, s, k); } if (c.t >= 1) c.out = null; } else { c.pos.copy(home); c.s = s; c.t = 1; } c.yaw = Math.PI / 2; }
        else {
          const w = this.cell(base + c.j), x = this.pad[p.side].position.x + w.x, z = bz + w.z; if (c.t < 1) { const dist = 1.15 + (c.from.distanceTo(V1.set(x, DECK, z)) - 8) * .028; c.t += dt * (c.fast || 1) / dist; if (c.t >= 1) { c.t = 1; this.parked(p, c); } }
          const k = clamp(c.t), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; if (k >= 1) { c.cx = c.cx === undefined ? x : lerp(c.cx, x, f); c.cz = c.cz === undefined ? w.z : lerp(c.cz, w.z, f); c.pos.set(c.cx, DECK, bz + c.cz); c.yaw = Math.PI / 2; c.s = 1; } else if (c.t > 0) { c.cx = x; c.cz = w.z; const m = .42; if (e < m) { const q = e / m; V1.set(c.from.x, DECK, lerp(c.from.z, QZ + 1.6, .55)); quad(c.pos, c.from, V1, V4.set(x, DECK, QZ + .6), q); const nx = V5.copy(c.pos); c.pos.copy(nx); } else c.pos.set(x, DECK, lerp(QZ + .6, z, (e - m) / (1 - m))); c.s = lerp(c.s0, 1, smooth(e / .5)); const dx = c.pos.x - old.x, dz = c.pos.z - old.z; if (Math.hypot(dx, dz) > .004) { const a = Math.atan2(-dz, dx); c.yaw = lerp(c.yaw, Math.abs(a - Math.PI / 2) < 1.75 ? a : c.yaw, 1 - Math.exp(-dt * 16)); } }
          // on board it moves with the deck; on the ramp it changes over
          const on = smooth((bz + this.D / 2 + RL - .4 - c.pos.z) / RL); if (on > 0) { const a = this.tilt.a * on; const X = c.pos.x, Y = c.pos.y - PIV; c.pos.x = X * Math.cos(a) - Y * Math.sin(a) * .0; c.pos.y = PIV + X * Math.sin(a) + Y * Math.cos(a) + (this.bob || 0) * on; tilt = a; }
        }
        c.roll += Math.hypot(c.pos.x - old.x, c.pos.z - old.z) / Math.max(.3, c.s) * (c.at === 'yard' && c.t < 1 ? -1 : 1) * (this.sail ? 0 : 1); c.rz = tilt; c.pos.y += y * c.s;
      }
      if (g.userData.sign && p.side === 'T') { g.userData.sign.material.opacity = 1; }
    }
    this.pool.update();
  }
  parked(p, c) { const s = p.side === 'L' ? 1 : -1; this.tilt.v += s * .012; S.clunk(.25); if (p.fixed) return; const n = this.weight(p.side); S.chime(S.note((n - 1) % 10, 330), .08, .5); // a tune of ten steps; after ten it begins again
    if (this.turn?.singles && this.active) this.tell('n' + Math.min(20, n), { fast: true }); void c; }
  boardTap(b) { super.boardTap(b); if (b.dataset.n && this.turn?.singles) for (const p of this.on[b.closest('#bl') ? 'L' : 'R']) p.flash = .3; }
  preview() {} lightPad() {}
  hint() {
    if (!this.active || this.free || away() || !this.still()) return; const mine = this.on.R.filter(p => !p.fixed), ways = this.ways(mine.map(p => p.n)); this.helped++; if (this.helped > 1) this.help++; const rest = [...(ways[0] || [])]; for (const p of mine) rest.splice(rest.indexOf(p.n), 1); const p = ways.length ? this.tray.find(q => q && q.n === rest[0]) : mine[mine.length - 1]; if (!p) return; if (!V.voice.now) this.tell(this.helped === 1 && !mine.length ? (this.level === 0 && this.i === 0 ? 'fe_intro' : 'fe_ask') : this.hintKey(!ways.length)); const c = this.center(p); this.me?.point(); ui.hand('tap', c[0], c[1]); this.pointing = this.now;
  }

  frame(dt) {
    const n = this.now, a = this.tilt.a; this.bob = .05 * Math.sin(n * .9); this.body.position.y = PIV + this.bob; this.body.rotation.z = a; for (const c of this.body.children) if (!c._p) { c._p = 1; } this.hull.position.y = -PIV; for (const k of ['L', 'R']) this.pad[k].position.y = DECK - PIV;
    this.ramp = lerp(this.ramp || 0, this.rampTo || 0, 1 - Math.exp(-dt * 3)); for (const r of this.ramps) { r.position.y = DECK - PIV - .02; const edge = r.userData.k * 2.5 * CW * Math.sin(a); r.rotation.x = lerp(Math.atan2(edge, RL) * .8, -.42, this.ramp); }
    if (this.sail) { const q = this.sail; q.t += dt; q.v = Math.min(9, q.v + dt * 2.0 * smooth(q.t - .6)); this.boat.position.z -= q.v * dt; const z = this.boat.position.z + this.D / 2; if (q.v > .5) for (let i = 0; i < 5; i++) this.foam.emit((Math.random() - .5) * this.W * .96, .03, z - .3 + Math.random() * 1.2, (Math.random() - .5) * 2, .02, 1.2 + Math.random() * 2.2, .10 + Math.random() * .16, 1.3 + Math.random() * 1.2, .34, .55); if (Math.random() < dt * 16) this.puffs.emit((Math.random() < .5 ? -1.7 : 1.7), DECK + 5.9, this.boat.position.z - this.D / 2 - 1.6, (Math.random() - .5) * .4, 1.4, .6, .3, 2, .5, .9); } else if (Math.random() < dt * 2.2) this.puffs.emit(1.7, DECK + 5.9, this.boat.position.z - this.D / 2 - 1.6, .2, .9, .1, .2, 1.8, .28, .6);
    (this.gulls || []).forEach((g, i) => { const w = n * (.16 + i * .03) + i * 1.7, r = 15 + i * 5; g.position.set(Math.cos(w) * r + (i - 1.5) * 6, 9.5 + i * 1.6 + Math.sin(n * .7 + i) * .8, Math.sin(w) * r * .6 - 16); g.rotation.set(0, -w - Math.PI / 2, .25 + .1 * Math.sin(n + i), 'YXZ'); g.scale.setScalar(1.6); }); if (this.gulls?.length && n > (this.nextGull || 9)) { this.nextGull = n + 14 + Math.random() * 16; if (!V.voice.now) S.gull(); }
    const G = this.tug; if (G) {
      const on = this.party >= 0, q = G.position; q.x -= dt * (on ? 3.2 : 2.1); if (q.x < -58) q.x = 52; q.y = -2.5 + .07 * Math.sin(n * 1.1); G.rotation.y = -Math.PI / 2;
      if (on) { this.party += dt; for (this.drops = (this.drops || 0) + dt * 105; this.drops > 1; this.drops--) for (const k of [-1, 1]) this.jets.emit(q.x - 1.2 + k * .5, 7.6, q.z, k * (6.2 + Math.random() * .9) - 3, 12.6 + Math.random() * 1.2, .8 + Math.random() * 1.2, .13, 2.7, .62, .52); }
    } this.jets.update(dt, this.camera); this.foam.update(dt, this.camera); this.puffs.update(dt, this.camera); this.clouds.update(dt, this.camera);
  }
}
const PIV = .4, V0 = new V3(), V1 = new V3(), V2 = new V3(), V4 = new V3(), V5 = new V3();
const quad = (o, a, b, c, t) => { const u = 1 - t; return o.set(u * u * a.x + 2 * u * t * b.x + t * t * c.x, u * u * a.y + 2 * u * t * b.y + t * t * c.y, u * u * a.z + 2 * u * t * b.z + t * t * c.z); };
