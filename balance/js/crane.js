// The crane: a beam with two trays. The whole hangs on the left, he finds the rooms that are exactly as long. Every level lift adds a floor to the number house.
import * as T from 'three';
import { Play, V3, lean } from './play.js';
import { outdoors, ground, Batch, clearScene, lerp, clamp, smooth, dice, shade } from './world.js';
import { vehicle } from './vehicles.js';
import { plant, forest } from './trees.js';
import { Smoke, painted } from './kit.js';
import { grade } from './gl.js';
import { ui } from './ui.js';
import * as S from './sound.js';
import { LEVELS, sum, solutions } from './levels.js';
import { prefs } from './grown.js';
import { numeral } from './blocks.js';
import { House } from './house.js';
import { M, stripeMat, towerCrane, frameHouse, containers, platform, prop, crowd } from './props.js';

const $board = on => document.querySelector('#board').classList.toggle('equal', on);
const ARM = 7.35, BEAM = 8.35, HANG = 5.1, BASE = .62, EYE = [[0, 6.7, 24.6], [0, 4.55, 0]];

export default class Crane extends Play {
  constructor(go) { super(go, 'crane'); this.max = 9; this.stiff = 4.6; this.damp = .34; this.flat = true; this.keeps = true; this.padSpin = -Math.PI / 2; this.want = 1.62; this.floor = .5; this.view(...EYE); this.rigAt = { x: 0, y: 0 }; }
  async build() {
    const s = this.scene; this.sky = outdoors(s, 'day', { az: 2.15, el: .80, area: 19, areaY: 15, at: new V3(0, 2, 0), fog: .0052, env: 1.5, haze: 1.25, sky: 1.62, sun: 13.5, map: 2048 });
    const g = new T.Mesh(new T.PlaneGeometry(420, 420, 1, 1).rotateX(-Math.PI / 2), ground({ a: ['gravel', 'gravel_n', 3.4], b: ['grass', 'grass_n', 4.2], mix: 'float far=max(abs(p.x)-34.,-p.y-28.);k=smoothstep(-6.,5.,far+(nz-.5)*26.);', ca: '#cdbfa9', cb: '#c4d09a', wet: .55 })); g.receiveShadow = true; s.add(g);
    const b = new Batch(); b.box(30, .16, 7.5, M.slab, 0, .02, -.6); b.box(13.4, .34, 3.4, M.concrete, 0, .2, -.9); b.box(120, .1, 6.5, M.asphalt, 0, .0, -11.6); for (const z of [-8.25, -14.95]) b.box(120, .2, .22, M.slab, 0, .05, z); b.box(120, .12, 2.2, M.pave, 0, .02, -16.2); b.into(s);
    this.buildRig();
    const bench = platform(26, 3.2, { legs: 2 }); bench.position.set(0, .82, 10.2); s.add(bench); this.bench = bench; this.yard = new T.Group(); this.yard.position.set(0, .82, 9.9); s.add(this.yard);
    this.site = new T.Group(); this.site.position.set(0, BASE, -.9); s.add(this.site); this.street = new T.Group(); this.street.position.set(0, .1, -20.5); s.add(this.street);
    this.dusts = new Smoke(140, { lit: '#eee5d2', dark: '#a99f90', g: .15, drag: 1.8 }); s.add(this.dusts.mesh);
    await Promise.all([this.scenery(), this.sky.ready]); this.ready = true;
  }
  buildRig() {
    const r = this.rig = new T.Group(), up = new T.Group(); this.scene.add(r); r.position.y = BEAM; const yel = M.paint('#f0ae12'), dark = M.flat('#2b2f33', .5, .4), b = new Batch(); b.lattice([-ARM - .5, 0, 0], [ARM + .5, 0, 0], .62, 16, .1, yel, .6); for (const k of [-1, 1]) { b.box(.5, .8, .8, yel, k * ARM, 0, 0); b.box(.14, .82, .82, stripeMat.red, k * (ARM + .56), 0, 0); }
    // a big spirit level in the middle: the bubble climbs to the higher side
    b.box(3.0, .92, .30, M.paint('#f7c51e'), 0, .02, .52); b.box(3.06, .14, .34, dark, 0, .5, .52); b.box(3.06, .14, .34, dark, 0, -.46, .52); this.beam = new T.Group(); b.into(this.beam); r.add(this.beam);
    const tube = new T.Mesh(new T.CapsuleGeometry(.24, 1.9, 6, 20), new T.MeshStandardMaterial({ color: '#8edc2c', roughness: .15, emissive: '#5fae10', emissiveIntensity: .45 })); tube.rotation.z = Math.PI / 2; tube.position.set(0, .02, .62); this.beam.add(tube); this.tube = tube.material; const bub = this.bubble = new T.Mesh(new T.SphereGeometry(.2, 20, 14), new T.MeshStandardMaterial({ color: '#f4ffe2', roughness: .1, emissive: '#eaffc4', emissiveIntensity: .5 })); bub.scale.set(1.5, .9, .8); bub.position.set(0, .06, .78); this.beam.add(bub);
    const c = new Batch(); for (const k of [-1, 1]) c.box(.06, .52, .06, dark, k * .42, .02, .88); c.into(this.beam);
    const h = new Batch(); h.box(.9, 1.1, .6, yel, 0, 1.35, 0); h.box(.3, .5, .3, dark, 0, .62, 0); h.bar([0, 1.8, 0], [0, 26, 0], .09, dark, 6); h.bar([-.28, 1.8, 0], [-.28, 26, 0], .05, dark, 6); h.bar([.28, 1.8, 0], [.28, 26, 0], .05, dark, 6); h.into(up); r.add(up);
    this.pad = {}; this.hang = {}; this.plate = {}; for (const [k, x] of [['L', -1], ['R', 1]]) { const q = new T.Group(); r.add(q); q.userData.k = x; this.hang[k] = q; const p = new T.Group(); p.position.y = -HANG; q.add(p); this.pad[k] = p; }
  }
  /** trays as long as the whole: n marks along the edge */
  trays(n) {
    for (const k of ['L', 'R']) { const q = this.hang[k]; this.plate[k]?.traverse(o => o.geometry?.dispose()); this.plate[k]?.removeFromParent(); const g = this.plate[k] = new T.Group(), b = new Batch(), W = n * this.U + .36, D = 1.75, y = -HANG, yel = M.paint('#f0ae12'), dark = M.flat('#2b2f33', .5, .4); b.box(W, .14, D, M.tread, 0, y - .07, 0); for (const z of [-D / 2, D / 2]) b.box(W + .1, .26, .1, yel, 0, y - .1, z); for (const x of [-W / 2, W / 2]) b.box(.1, .26, D, yel, x, y - .1, 0); for (let i = 0; i <= n; i++) b.box(.05, .2, .02, M.flat('#25282b'), (i - n / 2) * this.U, y - .1, D / 2 + .06);
      for (const x of [-1, 1]) for (const z of [-1, 1]) b.bar([x * W / 2, y, z * D / 2], [x * .12, 0, z * .12], .045, dark, 5); b.into(g); q.add(g); }
  }
  async scenery() {
    const s = this.scene, t = this.tower = towerCrane(30, 26); t.position.set(-24, 0, -34); s.add(t); const L = [...forest(-120, -66, 0, -86, 46, 26, { seed: 5, size: 1.3 }), ...forest(0, -86, 120, -62, 46, 26, { seed: 9, size: 1.3 })]; for (const q of [['birch', -26, -9, 1.0], ['linden', -31, -15, 1.2], ['birch', 25.5, -8.6, 1.05], ['linden', 30, -13, 1.15], ['fir', 36, -20, 1.2], ['birch', -37, -20, 1.1], ['fir', -44, -24, 1.3]]) L.push(q); plant(s, L, { seed: 6, shadow: true });
    const box = containers([[0, 0, 0, 1], [.3, 1, 0, 0]]); box.position.set(20.5, 0, -5.8); box.rotation.y = -.25; s.add(box); const add = async (...a) => { try { s.add(await prop(...a)); } catch (e) { console.warn(a[0], e); } };
    this.lorry = await vehicle('mixer').catch(() => null); if (this.lorry) { this.lorry.x = -40; this.lorry.root.position.set(-40, .05, -11.4); s.add(this.lorry.root); }
    await Promise.all([add('b_flat', -40, 0, -92, .35), add('b_flat', 34, 0, -104, -.3), add('loader', -17.5, 0, -4.6, .35), add('p_scaffold', 15.6, 0, -6.4, .1), crowd('p_striped', [[-13.2, .1, 2.6, 0], [13.2, .1, 2.6, 0]]).then(g => s.add(g)).catch(() => {}), crowd('p_cone', [[-15, 0, 3.4], [15, 0, 3.4, 1], [-11.6, .1, -4.6, 2], [11.8, .1, -4.4]]).then(g => s.add(g)).catch(() => {})]);
  }
  dispose() { this.exit(); clearScene(this.scene); }
  exit() { super.exit(); this.engine?.stop(.1); this.engine = null; grade.exposure = 1; grade.tint.setRGB(1, 1, 1); }

  // ---- the course of a level ------------------------------------------------------------------------------------
  /** the houses he has finished stand along the street behind; the others are only plots with their number */
  drawStreet() {
    const k = JSON.stringify([prefs.done.crane, this.level]); if (this.streetKey === k) return; this.streetKey = k; for (const c of [...this.street.children]) { c.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); }); c.removeFromParent(); }
    const L = LEVELS.crane, u = .62, W = L.reduce((a, l) => a + l.n * u + 1.9, -1.9); let x = -W / 2; L.forEach((l, i) => { const w = l.n * u; if (prefs.done.crane?.[i] && i !== this.level) { const f = l.free ? Array.from({ length: l.floors }, (_, k) => [l.n - 1 - k, k + 1]) : l.turns.map(t => [t.R[0], l.n - t.R[0]]), H = House.whole(l.n, f, true); H.g.scale.setScalar(u); H.g.position.set(x + w / 2, .26, 0); this.street.add(H.g); } else { const g = new T.Group(), b = new Batch(); b.box(w + .4, .3, 1.2, M.slab, 0, .15, 0); b.bar([0, .2, .8], [0, 1.5, .8], .09, M.planks, 6); b.into(g); const q = new T.Mesh(new T.PlaneGeometry(1.15, 1.15), new T.MeshBasicMaterial({ map: numeral(l.n), transparent: true, color: '#e9e5dc' })); q.position.set(0, 1.75, .86); g.add(q); g.position.set(x + w / 2, 0, 0); this.street.add(g); } x += w + 1.9; });
  }
  async opening() {
    grade.exposure = 1; grade.tint.setRGB(1, 1, 1); const n = this.N = this.free ? 10 : this.def.n; this.U = Math.min(1.4, 6 / n); for (const k of ['L', 'R']) { this.pad[k].scale.setScalar(this.U); } this.trayMax = clamp(this.U * .72, .6, .9); this.trays(n); this.drawStreet(); this.rigAt.x = this.rigAt.y = 0; this.reset(); this.plate.R.position.z = 0; this.site.clear(); this.house = null; this.rig.visible = true; this.beam.visible = true; for (const k of 'LR') this.hang[k].visible = true;
    if (this.free) { this.keeps = false; return; } this.keeps = true; const H = this.house = new House(n, this.def.turns.length); H.g.scale.setScalar(this.U); this.site.add(H.g); this.floors = new Set(); this.intro = this.tell('house' + n); await this.wait(.6);
  }
  /** side by side along the tray; what is too long for it lies in another row on top */
  slot(side, i, list) { const W = side === 'L' && !this.free ? list[0].n : this.N; let x = 0, y = .5; for (let j = 0; j <= i; j++) { if (x && x + list[j].n > W) { x = 0; y++; } if (j < i) x += list[j].n; } return { x: x - W / 2, y, z: 0, q: -Math.PI / 2 }; }
  padPoint(side) { const p = this.pad[side], L = this.on[side], x = -this.N / 2 + L.reduce((s, q) => s + q.n, 0); p.updateWorldMatrix(true, false); const q = this.px(new V3(Math.min(this.N / 2 - .4, x + 1), 1.1, .5).applyMatrix4(p.matrixWorld)); return [q[0], q[1]]; }
  ask(i, again) { if (this.free) { if (again) this.tell('free'); return; } const k = this.def.free ? 'cr_free' : 'cr_ask', my = this.token; if (again) this.tell(k); else if (i === 0) this.intro.then(ok => { if (ok && my === this.token) this.tell(k); }); } // the name of the house is said to its end
  /** the sentence of the number house: five is four and one */
  sentence() { const l = this.numbers('L'), r = this.numbers('R'); return l.length === 1 && r.length === 2 && l[0] <= 10 ? `b${l[0]}_${r[0]}` : super.sentence(); }
  /** in the free house only floors that are not there yet count: 4 and 1 is another floor than 1 and 4 */
  ways(mine) { if (!this.def.free) return super.ways(mine); return solutions(this.turn).filter(w => w.length === 2).flatMap(([a, b]) => [[a, b], [b, a]]).filter(w => !this.floors.has(w.join()) && mine.every((n, i) => w[i] === n)); }
  /** in the free house every floor has to be a new one */
  async accept() { if (!this.def.free) return true; const k = this.numbers('R').join(); if (!this.floors.has(k)) { this.floors.add(k); return true; } S.boing(140, .3); await this.say('cr_same'); for (const p of [...this.on.R]) this.back(p); await this.until(() => this.still()); return false; }
  shift(x, y, s) { const a = { ...this.rigAt }; return this.move(s, k => { this.rigAt.x = lerp(a.x, x, k); this.rigAt.y = lerp(a.y, y, k); }); }
  async win(turn, i) {
    if (this.free) { this.tell('cr_up'); S.hydraulic(1.4); await this.shift(0, 1.3, 1.1); await this.shift(0, 0, 1); return; }
    const H = this.house, y = H.floors.length, top = BASE + y * this.U; this.tell('cr_up'); this.steady = true; this.engine = S.motor(46, .16); this.engine.set(.6); const hi = Math.max(1.5, top + 1.3 - (BEAM - HANG)); await this.shift(0, hi, .9); this.look([0, 6.0, 20.5], [0, 3.9, 0], 1.5).catch(() => {}); await this.shift(-ARM, hi, 1.5); S.ratchet(6); await this.shift(-ARM, top - (BEAM - HANG) + .02, .8); this.engine.set(.1);
    // the tray slides out from under the rooms, and they stand on the house
    S.whoosh(.35, .16, false); await this.move(.32, k => { this.plate.R.position.z = -k * 3.2; }); const parts = this.on.R.map(p => p.n); for (const p of [...this.on.R]) this.forget(p); const plates = H.floor(parts); S.thud(this.N); this.rattle = .05; this.puff(top); this.engine.stop(.3); this.engine = null;
    const lift = this.shift(-ARM, hi, .7).then(() => { this.plate.R.position.z = 0; return this.shift(0, hi, 1.2); }).then(() => this.shift(0, 0, .8)); const slide = this.move(.45, k => { for (const q of plates) { q.position.x = lerp(q.userData.x0, q.userData.x1, k); if (q.userData.mid) q.material.opacity = 1 - k; q.scale.setScalar(lerp(.74, .92, k)); } });
    let done = 0; await Promise.all([lift, slide, this.job(() => { if (this.now < (this.nextWin || 0)) return false; this.nextWin = this.now + Math.min(.2, 1.7 / this.N); H.window(done); S.chime(S.note(done, 392), .10, .7); return ++done >= this.N; })]); this.nextWin = 0; ui._on = false; $board(false); this.changed(); this.steady = false; await this.look(...EYE, .5);
  }
  puff(y) { for (let i = 0; i < 16; i++) { const k = i % 2 ? 1 : -1; this.dusts.emit(k * (this.N * this.U / 2 * Math.random() + .3), y + .05, -.1, k * (1 + Math.random()), .15, 1.1, .16, 1.1, .5, .8); } }
  /** what is left over goes away; the whole stays on the left until the house is finished */
  async clean(last) { const L = this.free || last ? [...this.pieces] : this.pieces.filter(p => p.side !== 'L'), s0 = L.map(p => p.g.scale.x); await this.move(.28, k => L.forEach((p, i) => p.g.scale.setScalar(Math.max(.001, s0[i] * (1 - k))))); for (const p of L) this.forget(p); this.tray = []; ui._on = false; ui.sign(0); this.changed(); await this.wait(.15); }
  async finale() {
    ui.show('home', 'skip'); this.skipped = false; const H = this.house, roof = H.roof(), top = H.floors.length; this.steady = true; await this.shift(0, 8, .8); this.beam.visible = this.hang.L.visible = this.hang.R.visible = false; roof.position.set(0, top + 9 / this.U, 0); H.g.add(roof); this.look([0, 5.4, 17.5], [0, 3.6, 0], 2).catch(() => {}); const y0 = top + 7 / this.U; const hook = r => { this.rigAt.y = BASE + (r + roof.userData.h) * this.U + .9 - BEAM; }; S.hydraulic(1.6); await this.move(1.7, k => { roof.position.y = lerp(y0, top, k); hook(roof.position.y); }); S.thud(8); S.fanfare(); this.puff(BASE + top * this.U); H.top = roof; const y1 = this.rigAt.y; this.move(1, k => { this.rigAt.y = y1 + 9 * k; }).catch(() => {});
    // evening falls, and the windows light up one after another
    this.tell('cr_lamps'); await this.move(1.2, k => { grade.exposure = lerp(1, .46, k); grade.tint.setRGB(lerp(1, .82, k), lerp(1, .90, k), lerp(1, 1.22, k)); }); const n = H.win.length; for (let i = 0; i < n && !this.skipped; i++) { H.light(i); S.pluck(S.note(i % this.N, 262), .16); await this.wait(Math.min(.16, 3 / n)); } for (let i = 0; i < n; i++) H.light(i); if (!this.skipped) { await this.say('ready' + this.N); await this.wait(1.2); }
    await this.move(.8, k => { grade.exposure = lerp(.46, 1, k); grade.tint.setRGB(lerp(.82, 1, k), lerp(.90, 1, k), lerp(1.22, 1, k)); }); this.look(...EYE, 1).catch(() => {}); this.steady = false;
  }
  button(id) { if (id === 'skip') this.skipped = true; }
  dust(p) { const w = p.g.getWorldPosition(new V3()); for (let i = 0; i < 5; i++) this.dusts.emit(w.x + Math.random() * p.n * this.U, w.y - .45 * this.U, w.z + .5, (Math.random() - .5), .2, .7, .1, .7, .35, .5); }

  frame(dt) {
    const a = this.tilt.a, r = this.rig, ax = (this.rigAt.x - (this._x ?? 0)) / Math.max(dt, .001); this._x = this.rigAt.x; this.swingV = lerp(this.swingV || 0, clamp(-ax * .012, -.05, .05), 1 - Math.exp(-dt * 3)); r.position.set(this.rigAt.x, BEAM + this.rigAt.y, 0); this.beam.rotation.z = a; for (const k of ['L', 'R']) { const q = this.hang[k], s = q.userData.k; q.position.set(s * ARM * Math.cos(a), s * ARM * Math.sin(a), 0); q.rotation.z = this.swingV - this.tilt.v * .05; }
    this.bubble.position.x = clamp(a / .06, -1, 1) * .82; const on = ui._on; this.tube.emissiveIntensity = lerp(this.tube.emissiveIntensity, on ? 1.5 : .45, 1 - Math.exp(-dt * 8));
    const v = this.lorry; if (v) { v.x += dt * 4.2; if (v.x > 46) v.x = -46 - Math.random() * 40; v.root.position.x = v.x; v.update(dt, 4.2, 0); } const j = this.tower?.userData; if (j) j.jib.rotation.y = -.5 + Math.sin(this.now * .05) * .5; this.dusts.update(dt, this.camera);
  }
}
