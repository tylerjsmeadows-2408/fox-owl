// The rocket: two boosters with fuel cells. The heavier side pulls it over; when both carry the same it stands straight and he may launch it.
import * as T from 'three';
import { Play, V3 } from './play.js';
import { mat, outdoors, ground, water, Batch, clearScene, lerp, clamp, smooth, dice } from './world.js';
import { Smoke, Grains, flame, painted, glow, stripes } from './kit.js';
import { grade } from './gl.js';
import { ui, btn, icon } from './ui.js';
import * as S from './sound.js';
import { away } from './input.js';
import { LEVELS, sum } from './levels.js';
import { M, stripeMat, prop, crowd, platform } from './props.js';

const AZ = -2.3, EYE = [[0, 5.6, 25.5], [0, 5.35, 0]], ARM = 2.75, TABLE = 1.7, PAINT = ['#d8342a', '#1f6fc4', '#2f9a4e', '#ef7f16', '#7b3fb0', '#12918c'];

export default class Rocket extends Play {
  constructor(go) { super(go, 'rocket'); this.max = 8.5; this.stiff = 4.4; this.damp = .30; this.want = 1.5; this.floor = .3; this.view(...EYE); }
  async build() {
    const s = this.scene; this.sky = outdoors(s, 'dusk', { az: AZ, el: .26, area: 15, areaY: 14, at: new V3(0, 4, 0), fog: .0038, env: 1.55, haze: 1.0, sky: 1.05, sun: 9.5 }); this.sky.sun.color.set('#ffcf9a');
    this.sea = water(s, { w: 900, d: 520, y: -1.6, name: 'dusk', turn: (AZ - .6289) / (2 * Math.PI), sky: this.sky, deep: '#122a3a', shallow: '#2c5566', rough: .5, scale: 9, flow: [.006, .02], glint: .8 }); this.sea.position.z = -284; s.userData.before = c => { if (this.camera.position.y < 40) this.sea.userData.mirror(c); };
    const g = new T.Mesh(new T.PlaneGeometry(240, 70).rotateX(-Math.PI / 2), ground({ a: ['slab', 'slab_n', 5], b: ['gravel', 'gravel_n', 3.4], mix: 'float r=max(abs(p.x)-17.,abs(p.y+1.)-13.);k=smoothstep(-.8,.8,r+(nz-.5)*3.);', ca: '#b9b4aa', cb: '#c2b49e', wet: .5 })); g.position.set(0, 0, 9); g.receiveShadow = true; s.add(g);
    const b = new Batch(), r = dice(12); for (let i = 0; i < 110; i++) { const x = (r() - .5) * 220, k = .7 + r() * 1.5; b.add(new T.DodecahedronGeometry(k, 0), M.concrete, x, -.5 - r() * .5, -26 - r() * 2.4, { rx: r() * 6, ry: r() * 6 }); }
    // the launch table over the flame trench
    b.box(9.6, .5, 5.2, M.concrete, 0, .25, 0); for (const x of [-4.1, 4.1]) b.box(1.2, 1.2, 4.6, M.concrete, x, 1.0, 0); for (const z of [-2.2, 2.2]) b.box(9.6, .35, .5, M.paint('#f0ae12'), 0, 1.35, z); b.box(9.7, .16, .1, stripeMat.hazard, 0, 1.36, 2.5); b.into(s);
    this.towers(); this.ship = new T.Group(); this.ship.position.y = TABLE; s.add(this.ship); this.buildShip();
    this.struts = [-1, 1].map(k => { const q = new T.Group(), a = new T.Mesh(new T.CylinderGeometry(.24, .24, 1, 18), M.paint('#d8342a')), c = new T.Mesh(new T.CylinderGeometry(.13, .13, 1, 14), M.galv); a.position.y = .45; q.add(a, c); q.userData = { k, c }; q.position.set(k * 2.6, .6, 1.35); for (const m of [a, c]) m.castShadow = true; s.add(q); return q; });
    this.clamps = [-1, 1].map(k => { const q = new T.Group(), d = new Batch(); d.box(.42, 3.0, .5, M.paint('#d8342a'), 0, 1.5, 0); d.box(.95, .4, .62, M.paint('#d8342a'), -k * .45, 2.85, 0); d.box(.8, .5, .9, M.steel, 0, .1, 0); d.into(q); q.position.set(k * 4.75, 1.45, 0); q.userData.k = k; s.add(q); return q; });
    const bench = platform(26, 3.2, { legs: 2, color: '#d8342a' }); bench.position.set(0, .42, 10.8); s.add(bench); this.bench = bench; this.yard = new T.Group(); this.yard.position.set(0, .42, 10.5); s.add(this.yard);
    this.smoke = new Smoke(340, { lit: '#ffe9cf', dark: '#6f6d7c', g: .35, drag: .85, floor: 0, fire: '#ff9a3c' }); s.add(this.smoke.mesh); this.dusts = new Smoke(60, { g: .2, drag: 1.8 }); s.add(this.dusts.mesh);
    this.sparks = new Grains(1900, { glow: true, size: .34, g: 2.4, drag: 1.25 }); s.add(this.sparks.mesh); const sp = new Float32Array(1400 * 3), q = dice(3); for (let i = 0; i < 1400; i++) { const a = q() * 6.283, y = .06 + q() * .94, k = Math.sqrt(1 - y * y); sp.set([Math.cos(a) * k * 900, y * 900, Math.sin(a) * k * 900], i * 3); } const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3)); this.stars = new T.Points(sg, new T.PointsMaterial({ color: '#dfe8ff', size: 2.3, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); this.stars.frustumCulled = false; s.add(this.stars);
    // floodlights on the rocket
    for (const [x, z, k] of [[-10, 14, 200], [11, 13, 160]]) { const l = new T.SpotLight('#fff1da', k, 60, .42, .7, 1.7); l.position.set(x, 9.5, z); l.target.position.set(0, 6.5, 0); s.add(l, l.target); }
    const fill = new T.DirectionalLight('#ffe9d2', 1.35); fill.position.set(-3, 7, 16); fill.target.position.set(0, 2.5, 0); s.add(fill, fill.target);
    await Promise.all([this.sky.ready, ...[['p_lights', -11.5, 0, 3.2, .5], ['p_lights', 11.8, 0, 2.6, 2.4], ['fire', -14.5, 0, -7.5, .4], ['ural', 14.2, 0, -8.5, 2.6], ['gazel', -9.8, 0, -11.5, .1]].map(a => prop(...a).then(m => s.add(m)).catch(e => console.warn(a[0], e))), crowd('p_cone', [[-6.6, 0, 4.4], [6.6, 0, 4.4, 1], [-8.4, 0, 4.0, 2], [8.4, 0, 4.0]]).then(m => s.add(m)).catch(() => {})]); this.ready = true;
  }
  towers() {
    const s = this.scene, b = new Batch(), red = M.paint('#c8392c'), grey = M.steel; b.lattice([-7.6, 0, -4.6], [-7.6, 17, -4.6], 2.2, 10, .16, red); for (let y = 2.6; y < 17; y += 2.85) { b.box(2.7, .1, 2.7, M.tread, -7.6, y, -4.6); } for (const y of [4.4, 9.2]) { b.lattice([-6.5, y, -4.2], [-1.8, y, -1.9], .7, 5, .08, red, .6); } b.box(1.0, 1.0, 1.0, M.flat('#e8ecef', .5), -7.6, 17.6, -4.6); b.bar([-7.6, 18, -4.6], [-7.6, 23, -4.6], .12, grey, 6);
    for (const [x, z] of [[-24, -16], [25, -15]]) { b.lattice([x, 0, z], [x, 26, z], 1.5, 15, .12, grey); b.bar([x, 26, z], [x, 32, z], .1, grey, 6); } const sph = new T.SphereGeometry(3.1, 32, 20); for (const x of [16.5, 23.5]) { b.add(sph, M.paint('#eef0ee', { r: .35 }), x, 4.3, -17); for (let i = 0; i < 6; i++) { const a = i * 1.047; b.bar([x + Math.cos(a) * 2.6, 0, -17 + Math.sin(a) * 2.6], [x + Math.cos(a) * 2.9, 4.2, -17 + Math.sin(a) * 2.9], .2, grey, 8); } } b.box(12, 4.6, 8, mat2('#cfd6d8'), -21, 2.3, -12); b.box(12.2, .3, 8.2, M.slab, -21, 4.7, -12); b.bar([14, .5, -12], [4.6, .5, -2], .32, M.paint('#eef0ee', { r: .35 }), 12); b.into(s);
    for (const [x, y, z, c] of [[-7.6, 23.2, -4.6, '#ff3020'], [-24, 32.2, -16, '#ff3020'], [25, 32.2, -15, '#ff3020']]) { const l = glow(c, 2.4, 3); l.position.set(x, y, z); s.add(l); (this.red ||= []).push(l); }
  }
  buildShip() {
    const g = this.ship, b = new Batch(), white = mat('ship', { map: 'steel', nor: 'slab_n', ns: .22, c: '#fbfaf6', k: 1.5, r: .34, m: .05, world: 3.1, dirt: .06 }), dark = M.flat('#26292d', .55, .35), prof = (pts, n = 48) => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), n); this.stripe = new T.MeshStandardMaterial({ color: PAINT[0], roughness: .35 });
    // the middle: body, stripes, nose
    const nose = (r, h, y) => { const L = []; for (let i = 0; i <= 14; i++) { const t = i / 14; L.push([r * Math.sqrt(Math.max(0, 1 - Math.pow(t, 1.9))), y + h * t]); } return prof(L); }, core = new T.Group(); g.add(core); this.core = core; b.add(new T.CylinderGeometry(1.12, 1.12, 6.1, 48), white, 0, 3.55, 0); b.add(new T.CylinderGeometry(1.13, 1.2, .5, 48), dark, 0, .55, 0); b.add(new T.CylinderGeometry(1.135, 1.135, .28, 48), dark, 0, 5.3, 0); b.add(prof([[.42, .35], [.5, 0], [.66, -.35], [.82, -.62]], 32), M.galv, 0, 0, 0); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; b.box(.12, 1.5, 1.0, white, Math.cos(a) * 1.4, .95, Math.sin(a) * 1.4, { ry: -a + Math.PI / 2 }); } b.into(core);
    const c = new Batch(); c.add(nose(1.12, 2.3, 6.6), this.stripe); c.add(new T.CylinderGeometry(1.14, 1.14, .5, 48), this.stripe, 0, 1.4, 0); c.into(core);
    const ring = new T.Mesh(new T.TorusGeometry(.5, .09, 12, 36), M.galv), glass = new T.Mesh(new T.CircleGeometry(.47, 32), new T.MeshStandardMaterial({ color: '#16242f', roughness: .08, emissive: '#ffc873', emissiveIntensity: .9 })); ring.position.set(0, 6.05, 1.1); glass.position.set(0, 6.05, 1.12); core.add(ring, glass); this.window = glass;
    this.boost = {}; this.pad = {}; this.rail = {}; for (const [k, x] of [['L', -1], ['R', 1]]) {
      const q = new T.Group(); q.position.x = x * ARM; g.add(q); this.boost[k] = q; const d = new Batch(); d.add(new T.CylinderGeometry(.92, .92, 7.0, 44), white, 0, 3.9, 0); d.add(new T.CylinderGeometry(.93, 1.02, .5, 44), dark, 0, .55, 0); d.add(prof([[.34, .35], [.4, 0], [.52, -.3], [.66, -.5]], 28), M.galv, 0, 0, 0); for (const y of [1.6, 6.6]) d.box(1.2, .22, .3, dark, -x * 1.2, y, 0); d.box(.1, 1.5, 1.1, white, x * 1.25, .95, 0, {}); d.into(q); const e = new Batch(); e.add(nose(.92, 1.7, 7.4), this.stripe); e.into(q);
      const p = new T.Group(); p.position.set(0, 1.12, 1.0); q.add(p); this.pad[k] = p; this.rail[k] = new T.Group(); q.add(this.rail[k]); const f = flame(.62, 9, { diamonds: .7 }); f.position.y = -.4; q.add(f); q.userData.fire = f; }
    const f = flame(.8, 12, { diamonds: .8 }); f.position.y = -.5; core.add(f); core.userData.fire = f; this.fireGlow = new T.PointLight('#ff9a4a', 0, 60, 1.4); this.fireGlow.position.set(0, -1.5, 3); g.add(this.fireGlow);
  }
  /** the rack in front of a booster: a mark for every cell, a red line after five */
  rails(n) { for (const k of ['L', 'R']) { const g = this.rail[k]; for (const c of [...g.children]) { c.geometry.dispose(); c.removeFromParent(); } const b = new Batch(), H = n * this.U, w = this.U / 2 + .10, dark = M.flat('#2b2f33', .5, .4), y0 = 1.12; b.box(this.U + .5, .16, this.U + .3, M.paint('#f0ae12'), 0, y0 - .08, 1.0); for (const x of [-w, w]) b.box(.09, H + .1, .3, dark, x, y0 + H / 2, 1.0 - this.U / 2 + .1); for (let i = 1; i <= n; i++) for (const x of [-w, w]) b.box(i === 5 ? .3 : .16, i === 5 ? .09 : .05, .06, i === 5 ? M.flat('#e0262c', .5) : M.flat('#f4f1e6', .5), x + Math.sign(x) * (i === 5 ? .1 : .03), y0 + i * this.U, 1.0 - this.U / 2 + .28); b.into(g); } }
  dispose() { this.exit(); clearScene(this.scene); }
  exit() { super.exit(); this.engine?.stop(.1); this.engine = null; grade.exposure = 1; grade.fade = Math.min(grade.fade, 1); grade.flash = 0; ui.act(''); document.querySelector('#board').classList.remove('ask'); ui.uncount(); }

  // ---- the course of a level --------------------------------------------------------------------------------------
  async opening() { if (this.night) this.dark(0); this.fresh(0); this.reset(); const T = this.free ? [{ L: [10], R: [] }] : LEVELS.rocket[this.level].turns, top = Math.max(...T.map(t => Math.max(sum(t.L), sum(t.R)))); const n = top > 5 ? 10 : 5; this.U = 5.9 / n; for (const k of ['L', 'R']) this.pad[k].scale.setScalar(this.U); this.rails(n); this.trayMax = clamp(this.U * .72, .62, .86); }
  /** a new rocket on the table */
  fresh(i) { this.stripe.color.set(PAINT[(this.level * 2 + i) % PAINT.length]); this.ship.position.set(0, TABLE, 0); this.ship.rotation.set(0, 0, 0); this.ship.visible = true; for (const [k, x] of [['L', -1], ['R', 1]]) { const q = this.boost[k]; if (q.parent !== this.ship) this.ship.add(q); q.position.set(x * ARM, 0, 0); q.rotation.set(0, 0, 0); q.scale.setScalar(1); q.userData.fire.userData.set(0, 0); } this.core.userData.fire.userData.set(0, 0); this.fly = null; this.stars.material.opacity = 0; this.smoke.clear(); this.fireGlow.intensity = 0; }
  async setup(turn) { this.test = false; this.failed = null; this.hold(!!turn.hold); await super.setup(turn); if (turn.hold) this.button3(); }
  hold(on) { this.steady = this.masked = on; this.clampTo = on ? 1 : 0; document.querySelector('#board').classList.toggle('ask', on); if (on) S.lock(); }
  button3(pulse = false) { ui.act(btn('launch', icon('go'), 'Launch', 'big' + (pulse ? ' pulse' : ''))); document.querySelector('#act').classList.add('right'); ui.show('home', 'board', 'lamps', 'ear', 'steps', 'act'); }
  ask(i, again) { if (this.free && !again) return; if (this.turn.hold) this.tell('ro_hold'); else this.tell((this.level === 0 && i === 0) ? 'ro_intro' : 'ro_ask'); }
  button(id) { if (id === 'launch') { S.beep(660, .1); if (this.waiting) this.waiting = false; else if (this.active && this.turn.hold) { if (this.on.R.some(p => !p.fixed)) this.test = true; else this.hint(); } } if (id === 'skip') this.skipped = true; }
  /** while the rocket is held he decides alone: the hint only asks him to test, until this very load has failed the test */
  hint() {
    const now = this.numbers('R').join(); if (!this.turn?.hold || this.failed === now) return super.hint(); if (!this.active || this.held || away()) return; this.helped++; if (this.on.R.some(p => !p.fixed)) { this.tell('ro_test'); this.me?.point(); ui.handAt('#launch'); this.pointing = this.now; } else if (this.helped > 1) super.hint(); else this.tell('ro_hold');
  }
  solved() { return this.turn?.hold ? this.test && this.still() : super.solved(); }
  /** he has decided: the clamps let go, and the rocket shows whether both sides are the same */
  async accept() {
    if (!this.turn.hold) return true; this.test = false; ui.act(''); this.clampTo = 0; S.clunk(.7); S.hydraulic(.7); await this.wait(.35); this.steady = this.masked = false; document.querySelector('#board').classList.remove('ask'); if (!this.diff) { S.creak(.2); await this.wait(.9); return true; }
    await this.wait(1.0); this.me?.oops(); await this.wait(.5); this.help++; this.failed = this.numbers('R').join(); await this.say('ro_lean'); await this.wait(.9); this.steady = true; this.clampTo = 1; await this.wait(.7); this.hold(true); this.button3(); return false;
  }
  async win(turn, i) {
    if (!turn.hold) { this.button3(true); this.waiting = true; this.tell('ro_ready'); let t = this.now + 7; await this.until(() => { if (this.waiting && this.now > t) { t = this.now + 7; ui.handAt('#launch'); } return !this.waiting; }); ui.nohand(); }
    ui.act(''); ui.show('home', 'skip'); this.skipped = false; this.steady = true; const rest = this.pieces.filter(p => p.side === 'T'); this.move(.4, k => { for (const p of rest) p.g.scale.setScalar(Math.max(.001, 1 - k)); }).catch(() => {}); this.look([0, 4.6, 23], [0, 5.0, 0], 3).catch(() => {}); const w = this.engine = S.rumble('engine');
    for (let n = 5; n > 0 && !this.skipped; n--) { ui.count(n); S.beep(n === 1 ? 990 : 660, .12, .12); this.tell('n' + n, { fast: true }); if (n === 3) this.fly = { t: 0, v: 0, y: 0, p: .12, go: false }; const until = this.now + .98; await this.until(() => this.skipped || this.now >= until); } ui.uncount(); this.tell('ro_go');
    this.fly = { t: 0, v: 0, y: 0, p: .5, go: true }; S.boom(.9); this.me?.cheer(3.5); w.set(1); this.clampTo = -1; await this.until(() => this.skipped || this.fly.t > 2.2); if (!this.skipped) this.tell('ro_up'); await this.until(() => this.skipped || this.fly.t > 8.6); w.set(0, .5);
    await this.move(.45, k => { grade.fade = k; }); this.engine.stop(.4); this.engine = null; for (const p of [...this.pieces]) if (p.side !== 'T') this.forget(p); this.clampTo = 0; this.fresh(i + 1); this.changed(); this.reset(); grade.exposure = 1; await this.move(.45, k => { grade.fade = 1 - k; }); this.steady = false; ui.show('home', 'board', 'lamps', 'ear', 'steps');
  }
  /** 0 = evening, 1 = night: only the floodlights and the stars are left */
  dark(k) { const S = this.sky, s = this.scene; this.sun0 ??= S.sun.intensity; this.env0 ??= s.environmentIntensity; this.fog0 ||= s.fog.color.clone(); this.night = k; S.sun.intensity = this.sun0 * (1 - .93 * k); s.environmentIntensity = this.env0 * (1 - .74 * k); s.fog.color.copy(this.fog0).lerp(NIGHT, k); S.dome.material.uniforms.disc.value = 1 - k; this.stars.material.opacity = k * .85; }
  /** a salute over the sea: night falls, rockets of light go up and burst */
  async finale() {
    ui.show('home', 'skip'); this.skipped = false; S.fanfare(); this.look([0, 4.0, 25], [0, 9.0, 0], 1.6).catch(() => {}); await this.move(1.5, k => this.dark(k)); const C = ['#ff4a3a', '#ffc53a', '#3ab4ff', '#5aff7a', '#ff6ad8', '#fff2d8'].map(c => new T.Color(c)), P = this.sparks, l0 = this.fireGlow.position.clone(), c0 = this.fireGlow.color.clone(), n0 = C.length;
    for (let i = 0; i < 9 && !this.skipped; i++) {
      const x = [-9, 8, 0, -5, 11, -12, 4, 9, -3][i], y = 13.5 + Math.random() * 4, z = -9 - Math.random() * 7, a = C[i % n0], b = C[(i + 2) % n0], up = new T.Color(3, 2.2, 1.1); S.whoosh(.5, .10, true);
      await this.move(.5, k => { for (let q = 0; q < 3; q++) P.emit(x + (Math.random() - .5) * .25, lerp(3, y, k) - q * .25, z, (Math.random() - .5) * .6, -1.5, (Math.random() - .5) * .6, up, .35 + Math.random() * .25, .8); }); S.boom(.5, 70); S.sparkle(3, 8); (this.burst ||= new V3()).set(x, y, z);
      for (let k = 0; k < 84; k++) { const u = 1 - 2 * (k + .5) / 84, w = k * 2.39996, q = Math.sqrt(1 - u * u), in2 = k % 3 === 2, v = in2 ? 6.5 : 12.5 + Math.random() * 1.5, c = (in2 ? b : a).clone().multiplyScalar(3.2), life = 1.3 + Math.random() * .8; for (let t = 0; t < 4; t++) { const m = v * (1 - t * .075); P.emit(x, y, z, Math.cos(w) * q * m, u * m, Math.sin(w) * q * m, c, life - t * .12, 1 - t * .2); } }
      const L = this.fireGlow; L.color.copy(a); L.position.set(x * .4, 9, 6); this.move(.6, k => { L.intensity = 130 * (1 - k); }).catch(() => {}); await this.wait(.26);
    }
    if (!this.skipped) await this.wait(1.3); this.fireGlow.position.copy(l0); this.fireGlow.color.copy(c0); this.fireGlow.intensity = 0; this.look(...EYE, 1).catch(() => {}); await this.move(.9, k => this.dark(1 - k));
  }
  dust(p) { const w = p.g.getWorldPosition(new V3()); for (let i = 0; i < 5; i++) this.dusts.emit(w.x + (Math.random() - .5) * this.U, w.y + .05, w.z + .5, (Math.random() - .5) * 1.4, .3, .7, .10, .8, .35, .5); }

  watch(v) { return this.fly?.go ? v.copy(this.ship.position) : this.night > .5 && this.burst ? v.copy(this.burst) : null; }
  frame(dt) {
    const f = this.fly, s = this.ship; if (!f) s.rotation.z = this.tilt.a; for (const q of this.struts) { const h = 1.1 + (f?.go ? 0 : q.userData.k * Math.sin(s.rotation.z) * 2.6); q.userData.c.scale.y = Math.max(.2, h - .35); q.userData.c.position.y = .5 + (h - .35) / 2; q.visible = true; }
    this.clamp = lerp(this.clamp ?? 0, this.clampTo ?? 0, 1 - Math.exp(-dt * 7)); for (const q of this.clamps) q.rotation.z = q.userData.k * -(this.clamp > 0 ? (1 - this.clamp) * .55 : .55 + -this.clamp * .5);
    if (f) {
      f.t += dt; if (f.go) { f.p = Math.min(1, f.p + dt * 1.4); const a = f.t < .7 ? 0 : 1.6 + f.t * 1.25; f.v += a * dt; f.y += f.v * dt; } else f.p = .10 + .05 * Math.sin(this.now * 20); const air = clamp(1 - f.y / 60), shake = f.go ? .035 * Math.exp(-f.y / 14) : .012; s.position.set((Math.random() - .5) * shake, TABLE + f.y, 0); s.rotation.z = 0;
      const sep = f.t > 6.3; if (sep && !f.sep) { f.sep = true; S.clunk(.9); S.whoosh(.8, .3, false); for (const k of ['L', 'R']) this.scene.attach(this.boost[k]); } for (const [k, x] of [['L', -1], ['R', 1]]) { const q = this.boost[k]; q.userData.fire.userData.set(sep ? 0 : f.p, 1); if (sep) { const u = f.t - 6.3; q.position.x += x * dt * (2.2 + u * 5); q.position.y += dt * (f.v - 9 * u); q.rotation.z -= x * dt * .8; } } this.core.userData.fire.userData.set(f.p, 1);
      this.fireGlow.intensity = f.p * 260 * (.85 + Math.random() * .3) * (f.go ? 1 : .25); if (f.y < 22 && Math.random() < dt * (f.go ? 85 : 16)) for (const x of [-1, 1]) { const v = f.go ? 7 + Math.random() * 7 : 2; this.smoke.emit(x * (1.5 + Math.random() * 3), .5 + Math.random() * .6, .5 + (Math.random() - .3) * 2.6, x * v, .4 + Math.random() * .8, (Math.random() - .72) * 4.2, .6 + Math.random() * .7, 2.4 + Math.random() * 1.6, .62, 1.7, 1); } if (f.go && f.y > 6 && f.y < 120) this.smoke.emit((Math.random() - .5) * 2.6, s.position.y - 9, (Math.random() - .5), (Math.random() - .5) * 2, -4, (Math.random() - .5) * 2, 1.4, 1.7, .5, 2.2, 1);
      if (f.go) { this.rattle = Math.max(this.rattle || 0, .06 * Math.exp(-f.y / 25)); const y = s.position.y, up = smooth(f.y / 26); this.eye.t.y = lerp(5.0, y + 3.4, up); this.eye.p.y = lerp(4.6, y - 3.5, smooth(f.y / 60)); this.eye.p.z = lerp(23, 27, up); grade.exposure = lerp(1, .74, smooth(f.y / 110)); this.stars.material.opacity = smooth((f.y - 40) / 80); this.stars.position.copy(this.camera.position); this.sea.visible = this.camera.position.y < 200; }
      this.smoke.u.fire.value.set(0, Math.max(0, s.position.y - 4), 0, 3.6 * f.p); this.smoke.u.fc.value.setRGB(1, .55, .2); void air;
    } else this.smoke.u.fire.value.w = 0;
    const hi = Math.max(smooth(((f?.y || 0) - 25) / 85), (this.night || 0) * 1.08), du = this.sky.dome.material.uniforms; du.k.value = this.sky.K * 1.05 * (1 - .82 * hi); du.hz.value.copy(this.sky.hz0 ||= this.sky.hz.clone()).lerp(this.night ? NIGHT : DEEP, Math.min(1, hi)); for (const [i, l] of (this.red || []).entries()) l.material.opacity = Math.pow(Math.max(0, Math.sin(this.now * 2.2 + i)), 4); this.window.material.emissiveIntensity = .8 + .1 * Math.sin(this.now * 3); this.smoke.update(dt, this.camera); this.dusts.update(dt, this.camera); this.sparks.update(dt);
  }
}
const DEEP = new T.Color('#0a1a33'), NIGHT = new T.Color('#1b1820');
function mat2(c) { return M.paint(c, { r: .7 }); }
