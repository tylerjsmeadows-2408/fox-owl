// The truck bridge: a deck that tips like a seesaw. When both sides weigh the same it lies level, locks, and the trucks can cross.
import * as T from 'three';
import { Play, V3, STOP } from './play.js';
import { outdoors, ground, water, Batch, clearScene, lerp, clamp, smooth, dice } from './world.js';
import { vehicle } from './vehicles.js';
import { plant, forest } from './trees.js';
import { Smoke, painted } from './kit.js';
import { ui } from './ui.js';
import * as S from './sound.js';
import { LEVELS, sum } from './levels.js';
import { M, stripeMat, towerCrane, frameHouse, containers, trafficLight, platform, prop, crowd, loadPad } from './props.js';

// who drives in which level; the last ones only join the parade
const CREW = [['mixer', 'ural', 'loader', 'fire'], ['belaz', 'garbage', 'gazel', 'kamaz'], ['mixer', 'digger', 'bus', 'policecar'], ['ural', 'tractor', 'tow', 'belaz'], ['fire', 'roller', 'kamaz', 'racer', 'mixer'], ['garbage', 'school', 'loader', 'gazel'], ['belaz', 'taxi', 'ural', 'fire'], ['digger', 'post', 'mixer', 'policecar'], ['racer', 'belaz', 'tractor', 'bus']];
const EYE = [[0, 6.9, 23.6], [0, 2.35, 0]], HALF = 6.6, LANE = -1.05, PADX = 4.25, PADZ = 1.75, WL = -4.2, WAIT = -8.5;

export default class Bridge extends Play {
  constructor(go) { super(go, 'bridge'); this.max = 12.5; this.floor = WL + 1.8; this.fleet = {}; this.view(...EYE); }
  async build() {
    const s = this.scene, b = new Batch(); this.sky = outdoors(s, 'clear', { az: 2.2, el: .62, area: 18, areaY: 14, at: new V3(0, 0, 1), fog: .0040, env: 1.5, haze: 1.12, sky: 1.18, sun: 13 });
    this.land(); this.water = water(s, { w: 90, d: 330, y: WL, name: 'clear', turn: (2.2 - .6274) / (2 * Math.PI), sky: this.sky, deep: '#0c2f33', shallow: '#2b6a66', rough: .42, flow: [.004, .03], scale: 6 }); this.water.position.z = -120; s.userData.before = c => this.water.userData.mirror(c);
    // walls, road, pier
    for (const k of [-1, 1]) {
      b.box(1.5, 5.2, 13, M.concrete, k * (HALF + .95), -2.62, -1.2); b.box(1.7, .16, 13.2, M.slab, k * (HALF + .95), -.04, -1.2); b.box(.16, .5, 5.7, stripeMat.hazard, k * (HALF + .22), -.24, .1); b.box(52, .12, 4.4, M.asphalt, k * (HALF + 26.4), .0, LANE); for (const z of [LANE - 2.3, LANE + 2.3]) b.box(52, .24, .2, M.slab, k * (HALF + 26.4), .03, z);
      b.box(.9, .7, 1.1, M.paint('#f0ae12'), k * (HALF + .62), -.62, PADZ + .75); // the housing of the bolt
      const rail = z => { for (let i = 0; i < 9; i++) b.bar([k * (HALF + .5 + i * 1.5), 0, z], [k * (HALF + .5 + i * 1.5), 1.05, z], .09, M.paint('#f0ae12'), 8); for (const y of [.55, 1.05]) b.bar([k * (HALF + .5), y, z], [k * (HALF + 12.5), y, z], .08, M.paint('#f0ae12'), 8); }; rail(LANE - 2.75);
    }
    b.box(2.6, 3.2, 5.4, M.concrete, 0, -3.5, .1); b.box(3.1, .3, 5.9, M.slab, 0, -1.92, .1); b.box(3.2, 1.3, 6.2, M.slab, 0, -4.4, .1);
    // the bearing: a strong red wedge, as on every seesaw
    const wedge = new T.Shape(); wedge.moveTo(-1.05, 0); wedge.lineTo(1.05, 0); wedge.lineTo(.26, 1.08); wedge.lineTo(-.26, 1.08); const wg = new T.ExtrudeGeometry(wedge, { depth: .5, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 2 }); for (const z of [2.45, -2.75]) b.add(wg, M.paint('#cf2f24'), 0, -1.77, z);
    b.into(s);
    this.deck = new T.Group(); this.deck.position.y = -.72; s.add(this.deck); this.buildDeck();
    // the place for the blocks, close to him
    const jetty = platform(30, 4.6, { legs: 5 }); jetty.position.set(0, -.35, 10.4); s.add(jetty); this.bench = jetty; this.yard = new T.Group(); this.yard.position.set(0, -.35, 9.9); s.add(this.yard);
    this.lights = [-1, 1].map(k => { const l = trafficLight(2.3); l.position.set(k * (HALF + 1.3), 0, 1.9); s.add(l); return l; });
    this.dusts = new Smoke(160, { lit: '#e9dfcc', dark: '#a3978a', g: .15, drag: 1.8 }); s.add(this.dusts.mesh); this.puffs = new Smoke(90, { lit: '#8f8f8f', dark: '#55585c', g: .5, drag: .8 }); s.add(this.puffs.mesh);
    await Promise.all([this.scenery(), this.sky.ready]); this.ready = true;
  }
  /** both banks and the river bed between them */
  land() {
    const zs = []; for (let z = 18; z > -26; z -= 1.6) zs.push(z); for (let z = -26, d = 2; z > -330; z -= d, d *= 1.16) zs.push(z); const r = dice(8), bend = z => z > -12 ? 0 : Math.pow((-z - 12) / 100, 1.7) * 46, half = z => 6.9 + Math.max(0, -z - 9) * .11, soft = z => smooth((-z - 6.5) / 5);
    const m = ground({ a: ['gravel', 'gravel_n', 3.2], b: ['grass', 'grass_n', 4.2], mix: 'float far=max(abs(p.x)-40.,-p.y-30.);k=smoothstep(-7.,5.,far+(nz-.5)*30.)+smoothstep(.62,.75,nz)*.8*smoothstep(-13.,-20.,p.y);', ca: '#c9bba6', cb: '#c4d09a', wet: .7 });
    for (const k of [-1, 1]) {
      const off = [0, .7, 1.7, 3.0, 4.6, 7, 11, 18, 30, 55, 100, 170], P = [], I = [], hill = (x, z) => 1.6 * Math.max(0, Math.sin(x * .05 + 1) * Math.sin(z * .04)) * smooth((Math.abs(x) - 30) / 30);
      for (const z of zs) { const c = bend(z), h = half(z), q = soft(z); off.forEach((o, i) => { const x = c + k * (h + o), slope = i === 0 ? WL - .9 : i === 1 ? WL + .3 : i === 2 ? WL + 1.7 : i === 3 ? -1.1 : i === 4 ? -.22 : 0, y = lerp(0, slope, q) + hill(x, z) + (i > 0 && i < 6 ? (r() - .5) * .5 * q : 0); P.push(x, y, z); }); }
      const n = off.length; for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, bb = a + 1, cc = a + n, d = cc + 1; k > 0 ? I.push(a, bb, cc, bb, d, cc) : I.push(a, cc, bb, bb, cc, d); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(P.length / 3 * 2, 2)); g.setIndex(I); g.computeVertexNormals(); const q = new T.Mesh(g, m); q.receiveShadow = true; this.scene.add(q);
    }
    this.bend = bend; this.half = half;
  }
  buildDeck() {
    const d = this.deck, b = new Batch(), y = .72, yel = M.paint('#f0ae12'), W = HALF * 2; // the top of the deck is at y (world 0)
    b.box(W, .16, 3.55, M.asphalt, 0, y - .08, LANE - .02); b.box(W, .18, 2.35, M.tread, 0, y - .08, 1.92); b.box(W, .1, .12, M.flat('#f4f1e6', .6), 0, y - .03, .73);
    for (const z of [3.12, LANE - 1.86]) { b.box(W, .2, .3, yel, 0, y - .06, z); b.box(W, .16, .3, yel, 0, y - 1.02, z); for (let i = 0; i < 12; i++) { const x = -HALF + .1 + i * (W - .2) / 12, X = x + (W - .2) / 12; b.bar([x, y - .1, z], [x, y - 1, z], .11, yel); i % 2 ? b.bar([x, y - .1, z], [X, y - 1, z], .10, yel) : b.bar([x, y - 1, z], [X, y - .1, z], .10, yel); } b.bar([HALF - .1, y - .1, z], [HALF - .1, y - 1, z], .11, yel); }
    for (let i = 0; i <= 10; i++) b.box(.16, .5, 5.7, M.steel, -HALF + .15 + i * (W - .3) / 10, y - .42, .1); for (const k of [-1, 1]) b.box(.1, .42, 5.8, stripeMat.red, k * (HALF - .02), y - .2, .1);
    for (let i = 0; i <= 8; i++) { const x = -HALF + .1 + i * (W - .2) / 8; b.bar([x, y, LANE - 1.86], [x, y + 1.05, LANE - 1.86], .09, yel, 8); } for (const h of [.55, 1.05]) b.bar([-HALF + .1, y + h, LANE - 1.86], [HALF - .1, y + h, LANE - 1.86], .08, yel, 8);
    b.add(new T.CylinderGeometry(.27, .27, 6.5, 24), M.steel, 0, 0, .1, { rx: Math.PI / 2 }); b.into(d);
    // the pointer: straight down means level
    const c = new Batch(); c.box(.12, 1.25, .08, M.flat('#1f2326', .5), 0, -.72, 3.32); c.add(new T.ConeGeometry(.15, .34, 4), M.flat('#1f2326', .5), 0, -1.44, 3.32, { rx: Math.PI }); c.add(new T.CylinderGeometry(.4, .4, .12, 28), M.paint('#f4f0e4'), 0, 0, 3.36, { rx: Math.PI / 2 }); c.add(new T.CylinderGeometry(.13, .13, .2, 6), M.steel, 0, 0, 3.4, { rx: Math.PI / 2 }); c.into(d);
    const dial = new T.Mesh(new T.RingGeometry(1.0, 1.62, 60, 1, Math.PI * 1.5 - .42, .84), new T.MeshStandardMaterial({ roughness: .5, side: T.DoubleSide, map: painted(512, 128, (g, w, h) => { g.fillStyle = '#f6f3ea'; g.fillRect(0, 0, w, h); }) })); const uv = dial.geometry.attributes.uv, pos = dial.geometry.attributes.position; for (let i = 0; i < uv.count; i++) { const a = Math.atan2(pos.getX(i), -pos.getY(i)); uv.setXY(i, a / .84 + .5, (Math.hypot(pos.getX(i), pos.getY(i)) - 1) / .62); }
    dial.material.map = painted(512, 128, (g, w, h) => { g.fillStyle = '#f6f3ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#35b356'; g.fillRect(w / 2 - 34, 0, 68, h); g.fillStyle = '#26292c'; for (let i = -6; i <= 6; i++) if (i) g.fillRect(w / 2 + i * 38 - 3, h - (i % 3 ? 44 : 70), 6, i % 3 ? 44 : 70); }); dial.position.set(0, -.72, 3.24); dial.receiveShadow = true; this.scene.add(dial);
    this.pad = {}; this.padG = {}; for (const [k, x] of [['L', -PADX], ['R', PADX]]) { const p = loadPad(1.9); p.position.set(x, y + .13, PADZ); d.add(p); this.padG[k] = p; const g = new T.Group(); g.position.set(x, y + .13, PADZ); d.add(g); this.pad[k] = g; }
    this.bolts = [-1, 1].map(k => { const q = new T.Mesh(new T.CylinderGeometry(.2, .2, 1.3, 20), M.galv); q.rotation.z = Math.PI / 2; q.position.set(k * (HALF + .75), -.62, PADZ + .75); q.castShadow = true; q.userData.k = k; this.scene.add(q); return q; });
  }
  async scenery() {
    const s = this.scene, crane = this.tower = towerCrane(24, 20); crane.position.set(27, 0, -44); s.add(crane); const house = frameHouse(5, 5, 2, 2); house.position.set(33, 0, -36); house.rotation.y = -.35; s.add(house);
    const box = containers([[0, 0, 0, 0], [0, 0, -2.8, 1], [.4, 1, -1.2, 3], [7.2, 0, -.6, 2]]); box.position.set(-22, 0, -15); box.rotation.y = .18; s.add(box);
    const L = [...forest(-90, -70, -18, -96, 34, 22, { seed: 4, size: 1.25 }), ...forest(24, -100, 120, -70, 40, 24, { seed: 6, size: 1.25 }), ...forest(-120, -30, -70, -72, 22, 18, { seed: 14, size: 1.2 })].map(t => [...t]); for (const [k, x, z, q] of [['birch', -15.5, -9.5, .95], ['birch', -17.4, -11.5, 1.1], ['birch', -28, -9, 1], ['fir', -31, -20, 1.2], ['linden', -36, -16, 1.2], ['birch', 14.5, -12.5, 1.05], ['linden', 18.5, -14, 1.1], ['fir', 22, -20, 1.15], ['birch', 36, -13, 1.1], ['linden', 41, -20, 1.3]]) L.push([k, x, z, q]); plant(s, L, { seed: 3, shadow: true });
    const add = async (n, ...a) => { try { s.add(await prop(n, ...a)); } catch (e) { console.warn(n, e); } };
    this.works = await vehicle('digger').catch(() => null); if (this.works) { this.works.wave = true; this.works.root.position.set(-15, 0, -24); this.works.root.rotation.y = -.5; s.add(this.works.root); }
    await Promise.all([add('b_flat', -52, 0, -96, .5), add('b_flat', -14, 0, -128, .1), add('b_flat', 78, 0, -104, -.5), add('kamaz', 16.5, 0, -22, 2.7), add('roller', 23, 0, -11, 2.9), crowd('p_cone', [[-9.2, 0, 2.5], [-10.6, 0, 2.6, 1], [-12, 0, 2.5, 2], [9.2, 0, 2.5], [10.6, 0, 2.6, 1], [12, 0, 2.5, 2]]).then(g => s.add(g)).catch(() => {}), add('p_scaffold', 20.5, 0, -27, .3), add('p_mixer', -12.4, 0, -8, .8)]);
  }
  dispose() { this.exit(); this.engine?.stop(); clearScene(this.scene); }
  exit() { super.exit(); this.engine?.stop(.1); this.engine = null; this.driving = null; }

  // ---- the course of a level ----------------------------------------------------------------------------------
  crewFor() { return this.free ? ['mixer', 'fire', 'belaz', 'ural', 'policecar', 'loader'] : CREW[this.level % CREW.length]; }
  async car(name) { const v = this.fleet[name] ||= await vehicle(name); this.scene.add(v.root); v.root.visible = true; return v; }
  async opening() {
    for (const v of Object.values(this.fleet)) v.root.visible = false; const c = this.crewFor(); this.queue = []; this.coming = this.leaving = this.parade = null; this.boltTo = 0; this.crewN = 0; const turns = this.free ? [{ L: [5], R: [], tray: [] }] : LEVELS.bridge[this.level].turns, top = Math.max(...turns.map(t => Math.max(sum(t.L), sum(t.R)))); this.U = Math.min(1.3, 6 / Math.max(4.4, top)); for (const k of ['L', 'R']) this.pad[k].scale.setScalar(this.U); this.trayMax = clamp(this.U * .80, .62, .95);
    this.reset(); this.setLights('red'); this.bolt = 0; await this.line(c[0], c[1]);
  }
  /** the first one waits at the edge, the next one behind it */
  async line(a, b) {
    const my = this.token, v = await this.car(a); if (my !== this.token) throw STOP; // he went somewhere else while it was fetched
    let x = WAIT; const L = this.queue = [], add = q => { L.push(q); q.goal = x - q.len / 2; if (q.x0 !== this.token) { q.x = q.goal - 16; q.x0 = this.token; q.sp = 0; } x = q.goal - q.len / 2 - 1.3; this.place(q); }; add(v);
    if (b && b !== a) this.car(b).then(w => { if (my === this.token && L === this.queue) add(w); else if (!this.queue.includes(w) && w !== this.driving && w !== this.leaving && !this.parade?.includes(w)) w.root.visible = false; }).catch(() => {}); // nobody has to wait for the second one
  }
  place(q) { q.root.position.set(q.x, 0, LANE); }
  setLights(c) { for (const l of this.lights) l.userData.set(c); }
  ask(i, again) { if (again) return this.tell(this.turn.open === 'L' ? 'br_left' : this.level === 0 && i === 0 ? 'br_intro' : 'br_ask'); if (this.free) return; if (i === 0) this.tell(this.level === 0 ? 'br_intro' : this.turn.open === 'L' ? 'br_left' : 'br_ask'); else if (this.turn.open === 'L') this.tell('br_left'); }
  locked() { this.boltTo = 1; this.setLights('green'); }
  async win(turn, i) {
    const my = this.token; await this.coming; if (my !== this.token) throw STOP; // on a slow network the next truck may still be on its way
    const c = this.crewFor(), v = this.queue[0], n = c[i % c.length]; this.steady = true; this.engine = S.motor(v.F.len > 9 ? 25 : v.name === 'racer' ? 70 : v.F.len < 5.5 ? 48 : 33, .26); S.horn(v.F.horn || 220, .28); setTimeout(() => S.horn(v.F.horn || 220, .4), 420); if (v.lamps.length) S.siren(3.4); this.tell(i === 0 && !this.free ? ['br_go', 'v_' + n] : 'v_' + n);
    this.driving = v; v.sp = 0; v.acc = 0; const next = c[(i + 1) % c.length], after = c[(i + 2) % c.length], more = this.free || i + 1 < this.def.turns.length; this.look([-2.2, 5.6, 19.5], [-1.2, 1.9, 0], 1.6).then(ok => ok && this.look([1.6, 5.8, 20], [1.4, 1.9, 0], 2.2)).catch(() => {}); let sent = false;
    await this.until(() => { if (!sent && v.x > 2) { sent = true; if (more) this.coming = this.line(next, after !== v.name && after !== next ? after : null).catch(() => {}); } return v.x - v.len / 2 > HALF + 7; }); if (!sent && more) await this.line(next, after); this.engine?.stop(.5); this.engine = null; this.driving = null; this.leaving = v; this.setLights('red'); this.boltTo = 0; await this.look(...EYE, .9); this.steady = false;
  }
  /** all of them once more, close by, horns and lights on */
  async finale() {
    const my = this.token; ui.show('home', 'skip'); this.skipped = false; S.fanfare(); this.steady = true; this.setLights('green'); this.boltTo = 1; const c = [...new Set([...this.crewFor(), 'fire', 'mixer', 'belaz'])].slice(0, 5), L = []; this.queue = []; for (const n of c) L.push(await this.car(n)); if (my !== this.token) throw STOP; this.leaving = null; /* the last truck may still be driving off; it joins the others */ let x = -13; for (const v of L) { v.x = x - v.len / 2; x = v.x - v.len / 2 - 2.2; v.sp = 5; this.place(v); }
    this.parade = L; this.engine = S.motor(30, .3); this.engine.set(.6); this.look([-4.6, 2.5, 12.6], [-1.4, 1.5, -1], 1.6).then(ok => ok && this.look([4.2, 2.3, 12.2], [.6, 1.5, -1], 8)).catch(() => {}); let k = 0; const h = L.map(v => v.x); await this.until(() => { if (k < L.length && L[k].x > -4) { S.horn(L[k].F.horn || 220, .3, .12); if (L[k].lamps.length) S.siren(2.6, .05); k++; } return this.skipped || L[L.length - 1].x > 14; }); this.engine?.stop(.6); this.engine = null; this.parade = null; for (const v of L) v.root.visible = false; await this.look(...EYE, 1.1); this.steady = false; this.setLights('red'); this.boltTo = 0; void h;
  }
  button(id) { if (id === 'skip') this.skipped = true; }
  dust(p, hit) { const g = this.pad[p.side], w = g.getWorldPosition(new V3()); w.y += p.g.position.y * this.U; const n = Math.min(12, 3 + hit * .5); for (let i = 0; i < n; i++) { const a = i / n * 6.283; this.dusts.emit(w.x + Math.cos(a) * .5, w.y + .08, w.z + Math.sin(a) * .5, Math.cos(a) * 1.5, .25, Math.sin(a) * 1.5, .16, .9, .5, .7); } }
  lightPad(k, on) { this.padG[k].userData.light(on && !!this.held); }
  letGo(s) { super.letGo(s); for (const k of ['L', 'R']) this.padG[k].userData.light(false); }

  watch(v) { const c = this.driving || this.leaving || this.parade?.[1]; return c && c.x > -9 && c.x < 22 ? v.set(c.x, 1.4, LANE) : null; }
  frame(dt) {
    this.deck.rotation.z = this.tilt.a; this.deck.updateMatrixWorld(); this.bolt = lerp(this.bolt || 0, this.boltTo || 0, 1 - Math.exp(-dt * 9)); for (const q of this.bolts) q.position.x = q.userData.k * (HALF + .75 - .62 * this.bolt);
    // driving
    const go = (v, want, acc) => { const s0 = v.sp || 0; v.sp = lerp(s0, want, 1 - Math.exp(-dt * acc)); v.x += v.sp * dt; this.place(v); v.update(dt, v.sp, (v.sp - s0) / Math.max(dt, .001)); };
    for (const q of this.queue || []) if (q !== this.driving) go(q, clamp((q.goal - q.x) * 1.6, 0, 9), 5);
    const v = this.driving; if (v) { const top = 7.2 * (.55 + .45 * v.F.v) * (v.F.v > 1.5 ? 1.5 : 1); go(v, top, 1.3); this.engine?.set(clamp(v.sp / 8), 1); const front = v.x + v.len / 2, rear = v.x - v.len / 2; for (const [edge, nm] of [[-HALF, 'a'], [HALF, 'b']]) for (const [p, k] of [[front - 1, 'f'], [rear + 1, 'r']]) { const id = nm + k; if (p > edge && !v[id]) { v[id] = 1; S.clunk(.28); v.jolt(1); this.rattle = v.F.len > 9 ? .09 : .03; } } if (Math.random() < dt * 14) this.puffs.emit(rear + .3, .5, LANE + .7, -.6, .5, .2, .14, 1.1, .4, .8); if (Math.random() < dt * 20) this.dusts.emit(rear + Math.random() * v.len, .1, LANE + 1.2, -v.sp * .1, .2, .5, .2, 1.1, .22, .9); } else for (const q of this.queue || []) q.af = q.ar = q.bf = q.br = 0;
    if (this.leaving) { const q = this.leaving; go(q, 8, 1); if (q.x > 34) { q.root.visible = this.queue.includes(q); this.leaving = null; q.x0 = null; } }
    for (const q of this.parade || []) go(q, 6.4, 1.5);
    this.works?.update(dt, 0, 0); const j = this.tower?.userData; if (j) { j.jib.rotation.y = 2.4 + Math.sin(this.now * .06) * .7; j.lamp.material.opacity = Math.pow(Math.max(0, Math.sin(this.now * 2)), 4); }
    this.dusts.update(dt, this.camera); this.puffs.update(dt, this.camera);
  }
}
