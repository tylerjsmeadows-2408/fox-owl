// The balance that all four machines share: a yard with blocks, two sides that carry them, a tilt that follows the weights,
// the equation on the board, hints, and the course of a level. Each machine only adds its own scenery and its own reward.
import * as T from 'three';
import { warm, onResize } from './gl.js';
import { ui, icon, btn, $ } from './ui.js';
import * as V from './voice.js';
import * as S from './sound.js';
import { input, here, away } from './input.js';
import { rod, rodGeometry, lay, shine, COLOR } from './blocks.js';
import { LEVELS, solutions, sum, eqKey } from './levels.js';
import { L as LINES, numbersIn } from './lines.js';
import { prefs, save } from './grown.js';
import { guides, loadGuides } from './guide.js';
import { clamp, lerp, smooth, ease, mat } from './world.js';
const V3 = T.Vector3, STOP = Symbol('left'), v1 = new V3(), v2 = new V3(), v3 = new V3(), v4 = new V3();
/** how far it tips for a difference of d: one block is always clearly visible, many blocks do not tip it over */
export const lean = (d, max = 12) => !d ? 0 : Math.sign(d) * Math.PI / 180 * (max * .32 + max * .68 * (1 - Math.exp(-(Math.abs(d) - 1) / 3)));

/** how long he has been playing: after a quarter of an hour the guide suggests a rest, once */
export const session = { t0: 0, told: false };

export class Play {
  constructor(go, name) {
    this.go = go; this.name = name; this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(38, 1, .3, 1200); this.token = 0; this.now = 0; this.jobs = new Set();
    this.pieces = []; this.on = { L: [], R: [] }; this.tray = []; this.tilt = { a: 0, v: 0 }; this.max = 12; this.view([0, 6.8, 24], [0, 2.4, 0]); this.want = 1.55; this.padSpin = 0; this.traySpin = -Math.PI / 2; this.held = null; this.idle = 0; this.sway = 1; this.quiet = 0;
  }
  // ---- time: scripts wait for the scene, not for the clock on the wall --------------------------------
  job(f) { return new Promise((ok, no) => this.jobs.add({ f, ok, no, my: this.token })); }
  wait(s) { const t = this.now + s; return this.job(() => this.now >= t); }
  until(f) { return this.job(f); }
  /** do(k) with k from 0 to 1 during s seconds */
  move(s, f, shape = smooth) { const t0 = this.now; return this.job(() => { const k = clamp((this.now - t0) / s); f(shape(k), k); return k >= 1; }); }
  /** speak; when the place was left in the meantime the script ends */
  async say(k, o) { const my = this.token; if (this.free && this.quiet) return; await V.say(k, o); if (my !== this.token) throw STOP; }
  tell(k, o) { return V.say(k, o); }

  // ---- coming and going -------------------------------------------------------------------------------------
  async enter(o = {}) { if (!this.built) { this.ready = false; await Promise.all([this.build(), loadGuides()]); this.built = true; this.ready = false; await warm(this.scene, this.camera); this.ready = true; this.off = onResize(() => this.fit()); } this.scene.add(this.camera); this.level = o.level ?? this.level ?? 0; this.start(this.level, o.free); }
  exit() { this.token++; this.active = false; this.turn = null; for (const j of this.jobs) j.no(STOP); this.jobs.clear(); this.held = null; ui.nohand(); this.me?.leave(); this.me = null; this.lost = false; }
  start(level, free = false) {
    this.exit(); this.steady = this.waiting = false; /* he may leave a level while the machine is still moving */ this.level = level; this.free = free; this.def = free ? { turns: [], free: true } : LEVELS[this.name][level]; this.help = 0; this.shown = 0; this.clearPieces(); ui.act(''); ui.pulse('home', false); ui.show('home', 'board', 'lamps', 'ear', 'steps'); ui.board([], []); ui.sign(0); here(); session.t0 ||= performance.now(); this.standGuide();
    const my = this.token; this.course(free).catch(e => { if (e === STOP) return; console.error(e); if (my === this.token) this.lost = true; });
  }
  async course(free) {
    const turns = this.def.turns; ui.lamps(turns.length, 0); await this.opening?.(); if (free) return this.freePlay();
    for (let i = 0; i < turns.length; i++) {
      this.turn = turns[i]; this.i = i; this.helped = 0; this.tests = 0; ui.lamps(turns.length, i); await this.setup(this.turn, i); this.idle = 0; this.ask(i);
      do { this.active = true; await this.until(() => this.solved()); this.active = false; ui.nohand(); this.held && this.letGo(null); } while (this.accept && !await this.accept());
      await this.equal(); await this.win(this.turn, i); ui.lamps(turns.length, i + 1); await this.clean(i === turns.length - 1);
    }
    const d = prefs.done[this.name] ||= {}; d[this.level] = Math.max(d[this.level] || 0, this.help <= turns.length / 2 ? 2 : 1); prefs.last = this.name; save();
    await this.finale(); await this.say('done'); this.offer();
  }
  /** what comes after a finished level: the next one, or another machine */
  offer() {
    const n = LEVELS[this.name].length, more = this.level + 1 < n, long = performance.now() - session.t0 > 15 * 60e3 && !session.told; if (long) session.told = true; ui.board([], []); ui.show('home', 'act', 'steps'); ui.act(btn('again', icon('again'), 'Once more') + (more ? btn('go_on', icon('play'), 'Next level', 'big' + (long ? '' : ' pulse')) : '')); ui.pulse('home', long || !more); if (long) this.say('rest').catch(() => {}); else if (more) this.say('again').catch(() => {});
  }
  /** choose another level: one button for every step, and the scales for free play */
  ladder() {
    const box = $('#ladder'); if (!box.classList.contains('hide')) { box.classList.add('hide'); return; } const d = prefs.done[this.name] || {};
    box.innerHTML = LEVELS[this.name].map((l, i) => `<button data-lv="${i}" class="${d[i] ? 'done' : ''}${!this.free && i === this.level ? ' on' : ''}" aria-label="Level ${i + 1}">${l.tag}</button>`).join('') + `<button data-lv="free" class="fr${this.free ? ' on' : ''}" aria-label="Free play">${icon('free')}</button>`; box.classList.remove('hide');
  }
  get choosing() { return !$('#ladder').classList.contains('hide'); }
  /** a finger on the board: a number says its name and its block lights up, the sign says what it means */
  boardTap(b) {
    if (V.voice.now && !/^(n\d+|s_\w+)$/.test(V.voice.now)) return; this.idle = 0; if (b.id === 'sign') { if (this.masked) { this.repeat(); return; } if (!this.weight('L') && !this.weight('R')) return; const d = this.diff; this.tell(!d ? 's_eq' : d > 0 ? 's_gt' : 's_lt'); return; }
    if (!b.dataset.n) return; const side = b.closest('#bl') ? 'L' : 'R', i = [...b.parentNode.querySelectorAll('.num')].indexOf(b), p = this.on[side][i]; if (p) p.flash = 1.4; this.tell('n' + b.dataset.n, { fast: true });
  }
  press(id, b) { if (b?.dataset.lv) { const f = b.dataset.lv === 'free'; $('#ladder').classList.add('hide'); this.start(f ? this.level : +b.dataset.lv, f); return; } if (id === 'again') this.start(this.level); else if (id === 'go_on') this.start(this.level + 1); else if (id === 'ear') this.repeat(); else this.button?.(id); }
  repeat() { this.idle = 0; if (this.turn) this.ask(this.i, true); }

  // ---- Fox or Owl ----------------------------------------------------------------------------------------------
  /** they stand in the yard on the left, behind the round buttons, as big as about a quarter of the screen */
  standGuide(pop = false) {
    const G = guides()[V.voice.lang], old = this.me; if (old && old !== G) old.leave(); this.me = G; const c = this.probe ||= new T.PerspectiveCamera(38, 1, .3, 1200); c.aspect = innerWidth / innerHeight; this.aim(c, this.base, 0); this.placeYard(c); const r = $('#bl2').getBoundingClientRect(), H = innerHeight, x = (r.left + r.right) / 2 / innerWidth * 2 - 1, p = this.guidePlace(c, x, -.88); const d = v2.copy(p).sub(c.position).dot(v3.set(0, 0, -1).applyQuaternion(c.quaternion)), ppm = H / (2 * Math.tan(c.fov * Math.PI / 360) * d), px = Math.min(H * .25, r.width * 1.12); G.stand(this.scene, p.x, p.y, p.z, px / ppm / 1.12, Math.atan2(c.position.x - p.x, c.position.z - p.z) + .38); G.show = 1; if (pop) { this.pop0 = this.now; G.show = .001; }
  }
  /** the point of the yard that is seen at x, y on the glass */
  guidePlace(c, x, y) { const z = this.yard.position.z, r = v2.set(x, y, .5).unproject(c).sub(c.position), k = (z - c.position.z) / r.z; return v1.copy(c.position).addScaledVector(r, k); }
  relang() { if (this.me) this.standGuide(true); }
  guide(dt) {
    const G = this.me; if (!G) return; if (this.pop0 !== undefined) { const k = clamp((this.now - this.pop0) / .35); G.show = Math.max(.001, k * (1 + .3 * Math.sin(k * 3.1416))); if (k >= 1) this.pop0 = undefined; }
    let to = null; if (this.held?.taken) { this.held.g.getWorldPosition(v4); to = v4; } else if (this.watch?.(v4)) to = v4; else if (!G.talking && this.active && this.now % 7 > 4.2) { const s = this.diff >= 0 ? 'L' : 'R'; this.pad[s].getWorldPosition(v4); to = v4; } G.update(dt, this.camera, to);
  }

  // ---- blocks -------------------------------------------------------------------------------------------------
  make(n) { const g = rod(n); g.userData.half = .5; return g; }
  piece(n, o = {}) { const p = { n, g: this.make(n, o), side: 'T', state: 'rest', fixed: !!o.fixed, home: null, vy: 0, landed: false }; p.g.userData.piece = p; this.pieces.push(p); return p; }
  forget(p) { p.g.removeFromParent(); p.g.userData.m?.dispose?.(); const drop = a => { const i = a.indexOf(p); if (i >= 0) a.splice(i, 1); }; drop(this.pieces); drop(this.tray); drop(this.on.L); drop(this.on.R); }
  clearPieces() { for (const p of [...this.pieces]) this.forget(p); if (this.ghost) this.ghost.visible = false; }
  /** where block i of a side stands, in units of one cube. Upright towers unless the machine says otherwise */
  slot(side, i, list) { let y = 0; for (let j = 0; j < i; j++) y += list[j].n; return { x: 0, y, z: 0, q: 0 }; }
  /** the yard: as many rows as give the biggest blocks without anything hiding under the buttons */
  layTray() {
    const all = this.tray.filter(p => p), gap = .6, STEP = 1.34; if (!all.length) return; const c = this.probe ||= new T.PerspectiveCamera(38, 1, .3, 1200); c.aspect = innerWidth / innerHeight; this.aim(c, this.base, 0); this.placeYard(c); this.yard.updateWorldMatrix(true, false); this.yard.getWorldPosition(v1); const d = v2.copy(v1).sub(c.position).dot(v3.set(0, 0, -1).applyQuaternion(c.quaternion)), ppm = innerHeight / (2 * Math.tan(c.fov * Math.PI / 360) * d);
    const box = document.querySelector('#bl2').getBoundingClientRect(), W = innerWidth - 2 * (box.right + 14), H = innerHeight * .215, top = (this.trayMax || .85) * ppm; let best = null;
    for (let nr = 1; nr <= Math.min(this.maxRows || 3, all.length); nr++) {
      const rows = Array.from({ length: nr }, () => []), lens = Array(nr).fill(-gap); if (nr === 1) { rows[0] = all; lens[0] = all.reduce((s, p) => s + p.n + gap, -gap); } else { for (const p of [...all].sort((x, y) => y.n - x.n)) { const k = lens.indexOf(Math.min(...lens)); rows[k].push(p); lens[k] += p.n + gap; } }
      const len = Math.max(...lens), u = Math.min(top, W / len, H / (nr * STEP - .3)); if (!best || u > best.u * 1.12) best = { rows, len, u, nr };
    }
    best.rows.sort((x, y) => y.reduce((s, p) => s + p.n, 0) - x.reduce((s, p) => s + p.n, 0)); best.rows.forEach((r, k) => { const len = r.reduce((s, p) => s + p.n + gap, -gap); let x = -len / 2; for (const p of r) { p.home = { x, y: .5 + k * STEP, z: 0, q: this.traySpin }; x += p.n + gap; } });
    this.rows = best.nr; this.trayLen = best.len; this.yard.scale.setScalar(best.u / ppm); this.shelves(best.nr, best.len, STEP);
  }
  /** the window has changed (full screen, turned tablet): blocks in the yard and the guide take their new places */
  fit() { if (!this.me) return; const L = this.tray.filter(Boolean); this.layTray(); for (const p of L) if (p.state === 'rest') { p.g.position.set(p.home.x, p.home.y, p.home.z); } this.standGuide(); }
  /** the blocks always stand at the same height on the glass, whatever the shape of the screen */
  placeYard(c) { let z = this.yardZ ??= this.yard.position.z; const r = v2.set(0, -(this.trayAt ?? .90), .5).unproject(c).sub(c.position); let y = c.position.y + r.y * (z - c.position.z) / r.z; if (y < (this.floor ?? -9)) { y = this.floor; z = c.position.z + r.z * (y - c.position.y) / r.y; } this.yard.position.y = y; this.yard.position.z = z; if (this.bench) this.bench.position.set(0, y, z + .3); }
  /** boards for the upper rows */
  shelves(n, len, step) { const g = this.rack ||= new T.Group(); if (g.parent !== this.yard) this.yard.add(g); for (const m of [...g.children]) { m.geometry.dispose(); m.removeFromParent(); } if (n < 2) return; const add = (w, h, d, x, y, z, m) => { const q = new T.Mesh(new T.BoxGeometry(w, h, d), m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; g.add(q); }, wood = mat('planks'), iron = mat('p#f0ae12') || wood; for (let k = 1; k < n; k++) add(len + 1.0, .16, 1.15, 0, k * step - .08, 0, wood); for (const x of [-1, 1]) add(.16, n * step - .1, 1.15, x * (len / 2 + .5), (n * step - .1) / 2, 0, iron); }
  putInTray(p, at) { if (at === undefined || at < 0) this.tray.push(p); else this.tray.splice(at, 0, p); }
  /** put a block on a side. how: 'drop' lets it fall from a little height, 'now' places it */
  put(p, side, how = 'drop', at) { const L = this.on[side], i = this.tray.indexOf(p); if (i >= 0) { p.seat = i; this.tray[i] = null; } this.pad[side].attach(p.g); p.side = side; if (at === undefined) L.push(p); else L.splice(at, 0, p); p.state = how === 'now' ? 'rest' : 'drop'; p.landed = how === 'now'; p.vy = 0; p.near = false; if (how === 'now') { const s = this.slot(side, L.indexOf(p), L); p.g.position.set(s.x, s.y, s.z); p.g.scale.setScalar(1); lay(p.g, s.q); } this.changed(); }
  /** back to its place in the yard */
  back(p) { for (const s of ['L', 'R']) { const i = this.on[s].indexOf(p); if (i >= 0) { this.on[s].splice(i, 1); this.settle(s); } } p.side = 'T'; p.landed = false; p.state = 'back'; if (!this.tray.includes(p)) { if (this.tray[p.seat] === null) this.tray[p.seat] = p; else this.tray.push(p); } this.yard.attach(p.g); this.changed(); }
  /** the blocks above fall down when one is taken away */
  settle(side) { for (const q of this.on[side]) if (q.state === 'rest') { q.state = this.flat ? 'slide' : 'drop'; q.near = true; q.vy = 0; } }
  weight(side) { return this.on[side].reduce((s, p) => s + (p.landed ? p.n : 0), 0); }
  numbers(side) { return this.on[side].map(p => p.n); }
  changed() { ui.board(this.numbers('L'), this.numbers('R')); }

  /** set up a task: what is given falls into place, the yard fills */
  async setup(turn) {
    const list = turn.tray.map(n => this.piece(n)); this.tray = [...list]; this.layTray(); list.forEach((p, i) => { this.yard.add(p.g); const h = p.home; p.g.position.set(h.x, h.y, h.z); lay(p.g, h.q); p.g.scale.setScalar(.001); p.state = 'pop'; p.wait = i * .09; });
    this.changed(); for (const side of ['L', 'R']) for (const n of this.keeps && side === 'L' && this.on.L.length ? [] : turn[side]) { const p = this.piece(n, { fixed: true }), L = this.on[side], y = L.reduce((s, q) => s + q.n, 0); this.pad[side].add(p.g); const s = (L.push(p), this.slot(side, L.length - 1, L)); p.side = side; p.g.position.set(s.x, s.y + 3.4 / this.U, s.z); lay(p.g, s.q); p.state = 'drop'; p.near = true; this.changed(); await this.wait(.42); }
    await this.until(() => ['L', 'R'].every(s => this.on[s].every(p => p.landed)));
  }
  async clean() { S.whoosh(.5, .12, true); const all = [...this.pieces], s0 = all.map(p => p.g.scale.x); await this.move(.32, k => all.forEach((p, i) => p.g.scale.setScalar(Math.max(.001, s0[i] * (1 - k))))); this.clearPieces(); this.tray = []; ui.board([], []); ui.sign(0); await this.wait(.25); }

  // ---- is it level? ------------------------------------------------------------------------------------------------
  get diff() { return this.weight('L') - this.weight('R'); }
  still() { return !this.held && this.pieces.every(p => p.state === 'rest' || p.state === 'pop'); }
  solved() { if (this.diff || !this.weight('L') || !this.still() || Math.abs(this.tilt.a) > .010 || Math.abs(this.tilt.v) > .06) { this.calm = this.now; return false; } return this.now - (this.calm ?? this.now) > .4; }
  /** which sentence says what stands on the board */
  sentence() { const k = eqKey(this.numbers('L'), this.numbers('R')), n = this.weight('L'), all = eqKey([n], [n]); return LINES[k] ? k : LINES[all] ? all : null; }
  /** the moment both sides are equal: everything locks, the sign shines, the numbers light up as they are read */
  async equal() {
    ui.sign(0, true); S.lock(); this.me?.cheer(); S.chime(784, .16); setTimeout(() => S.chime(1047, .13), 140); this.locked?.(); for (const p of this.pieces) p.flash = 1;
    const k = this.sentence(); if (this.i === 0 && this.level === 0 && !prefs.done[this.name]?.[0]) await this.say('level');
    else if (this.turn.hold) await this.say('yes3'); else if (this.helped > 1) await this.say('yes2'); if (k) await this.say(k, { cue: i => this.cue(k, i) }); else await this.say('yes4');
  }
  cue(key, i) { const c = i < 0 ? null : numbersIn(key)[i]; for (const p of this.pieces) p.lit = false; if (!c) { ui.read(); return; } const L = this.on[c[0]], whole = c[2] !== this.numbers(c[0])[c[1]]; ui.read(c[0], whole ? -1 : c[1]); for (const [j, p] of L.entries()) if (whole || j === c[1]) p.lit = true; }

  // ---- what the guide says ---------------------------------------------------------------------------------------------
  ask() {}
  /** the helping sentence that fits what stands on the balance now */
  hintKey(lost) { const o = this.turn.open, d = this.diff, few = o === 'L' ? d < 0 : d > 0; return !few ? 'less_' + o : lost ? 'other' : 'more_' + o; }
  /** the ways to finish that begin with the blocks he has already put there */
  ways(mine) { return solutions(this.turn, mine); }
  hint() {
    if (!this.active || this.held || away() || !this.turn || this.free) return; const o = this.turn.open === 'L' ? 'L' : 'R', mine = this.on[o].filter(p => !p.fixed), ways = this.ways(mine.map(p => p.n)); this.helped++; if (this.helped > 1) this.help++; let from, to;
    if (ways.length) { const rest = [...ways[0]]; for (const p of mine) rest.splice(rest.indexOf(p.n), 1); const p = this.tray.find(q => q && q.n === rest[0]); if (!p) return; from = this.center(p); to = this.padPoint(o); }
    else { const seen = mine.filter(p => { const [x, y] = this.center(p); return x > 0 && x < innerWidth && y > innerHeight * .2; }), p = seen.pop() || mine.pop(); if (!p) return; from = this.center(p); to = [innerWidth * .5, innerHeight * .9]; }
    if (!V.voice.now && this.still()) this.tell(this.hintKey(!ways.length)); this.me?.point(); this.point(from, to);
  }
  point(from, to) { ui.hand([from, [(from[0] + to[0]) / 2, Math.min(from[1], to[1]) + Math.abs(from[1] - to[1]) * .25], to]); this.pointing = this.now; }

  // ---- fingers ------------------------------------------------------------------------------------------------------------
  /** a point of the world on the glass */
  px(v) { v1.copy(v).project(this.camera); return [(v1.x + 1) / 2 * innerWidth, (1 - v1.y) / 2 * innerHeight, v1.z]; }
  rect(p) { const g = p.g, n = p.n, h = g.userData.half ?? .5; let a = 1e9, b = 1e9, c = -1e9, d = -1e9; g.updateWorldMatrix(true, false); for (let i = 0; i < 8; i++) { v2.set(i & 1 ? h : -h, i & 2 ? n : 0, i & 4 ? h : -h).applyMatrix4(g.matrixWorld); const [x, y] = this.px(v2); a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a, b, c, d]; }
  center(p) { const r = this.rect(p); return [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2]; }
  padPoint(side) { const L = this.on[side], y = L.reduce((s, p) => s + p.n, 0) + 1; this.pad[side].updateWorldMatrix(true, false); v3.set(0, y, .5).applyMatrix4(this.pad[side].matrixWorld); const q = this.px(v3); return [q[0], q[1]]; }
  /** the block under the finger. Small ones have a bigger reach than they look */
  hit(x, y) { let best = null, bd = 1e9; const m = Math.max(12, innerHeight * .022), need = Math.max(58, innerHeight * .085); for (const p of this.pieces) { if (p.state === 'pop' && p.wait > 0) continue; const r = this.rect(p), ex = Math.max(m, (need - (r[2] - r[0])) / 2), ey = Math.max(m, (need - (r[3] - r[1])) / 2); if (x < r[0] - ex || x > r[2] + ex || y < r[1] - ey || y > r[3] + ey) continue; const dx = Math.max(r[0] - x, 0, x - r[2]), dy = Math.max(r[1] - y, 0, y - r[3]), d = Math.hypot(dx, dy) + (p.side === 'T' ? 0 : 1); if (d < bd) { bd = d; best = p; } } return best; }
  /** above which line on the glass a block is no longer over the yard */
  get yardLine() { v3.set(0, (this.rows || 1) * 1.34 + .1, 0); this.yard.updateWorldMatrix(true, false); v3.applyMatrix4(this.yard.matrixWorld); return this.px(v3)[1] - innerHeight * .035; }
  zone(x, y) { if (y > this.yardLine) return null; const o = this.turn?.open || 'LR', c = innerWidth / 2, w = innerWidth * .10; if (o === 'LR') return x < c ? 'L' : 'R'; return o === 'R' ? (x > c - w ? 'R' : null) : (x < c + w ? 'L' : null); }
  down(p) {
    this.idle = 0; ui.nohand(); if (this.held?.taken || this.closed()) return; const q = this.hit(p.x, p.y); // a thumb that only rests on the glass never stops the other hand
    if (!q) { this.poke(p.x, p.y); return; }
    if (!this.active || q.fixed || q.state === 'drop') { q.shake = 1; if (this.active || !V.voice.now) this.number(q); return; }
    this.held = q; q.x = p.x; q.y = p.y; q.id = p.id; q.from = q.side; q.far = 0; q.taken = false; S.pop(.18);
  }
  /** a touch beside the level buttons only closes them */
  closed() { if (!this.choosing) return false; $('#ladder').classList.add('hide'); return true; }
  /** a touch on Fox or Owl: a little hop, and the task once more */
  poke(x, y) { const G = this.me; if (!G) return; const h = G.size * 1.15; v2.copy(G.g.position); const [cx, y1] = this.px(v2); v2.y += h; const y0 = this.px(v2)[1], w = (y1 - y0) * .42; if (Math.abs(x - cx) > w || y < y0 - 10 || y > y1 + 10) return; G.hop(); S.pop(.3); if (!V.voice.now) this.repeat(); }
  take(q) { q.taken = true; if (q.side !== 'T') { const s = q.side, L = this.on[s]; L.splice(L.indexOf(q), 1); q.landed = false; this.settle(s); S.creak(.25); } else { const i = this.tray.indexOf(q); q.seat = i; this.tray[i] = null; } q.side = 'H'; q.state = 'drag'; this.scene.attach(q.g); q.g.userData.body && (q.g.userData.body.castShadow = true); this.changed(); this.lifted?.(q); }
  move2(p) { const q = this.held; if (!q || q.id !== p.id) return; this.idle = 0; q.x = p.x; q.y = p.y; q.far = Math.max(q.far, p.far); if (!q.taken && q.far > 9) this.take(q); }
  up(p) { const q = this.held; if (!q || (p && q.id !== p.id)) return; if (!q.taken) { this.held = null; q.hop = 1; this.number(q); this.tapped?.(q); return; } this.letGo(this.zone(q.x, q.y)); }
  letGo(side) { const q = this.held; this.held = null; if (!q) return; if (this.ghost) this.ghost.visible = false; if (!q.taken) return; if (side) this.put(q, side); else { this.back(q); S.whoosh(.35, .10, false); } }
  /** say how many it is */
  number(q) { if (V.voice.now && !/^n\d+$/.test(V.voice.now)) return; this.tell('n' + q.n, { fast: true }); }
  /** where a block that he carries hangs in the world */
  carry(q) {
    const c = this.camera; c.getWorldDirection(v2); this.yard.getWorldPosition(v1); const dT = v1.sub(c.position).dot(v2), side = this.zone(q.x, q.y) || (q.x < innerWidth / 2 ? 'L' : 'R'); this.pad[side].getWorldPosition(v1); const dP = v1.sub(c.position).dot(v2), yl = this.yardLine, t = smooth((yl + innerHeight * .06 - q.y) / (innerHeight * .24));
    const sT = this.yard.getWorldScale(v1).x, sP = this.pad[side].getWorldScale(v1).x, s = lerp(sT, sP, t), a = lerp(this.traySpin, this.padSpin, smooth(t * 1.5)), d = lerp(dT, dP, t), nd = v3.set(q.x / innerWidth * 2 - 1, 1 - q.y / innerHeight * 2, .5).unproject(c).sub(c.position).normalize(), k = d / nd.dot(v2);
    const pos = nd.multiplyScalar(k).add(c.position), up = Math.abs(Math.cos(a)) * q.n * s * .5; pos.y += Math.min(up, .13 * k) + .35 * s; pos.x -= -Math.sin(a) * q.n / 2 * s; pos.y -= Math.cos(a) * q.n / 2 * s; return { pos, s, a, t };
  }

  /** what input.js talks to */
  get touch() { return this._touch ||= { down: (p, n) => this.down(p, n), move: p => this.move2(p), up: p => this.up(p), multi: true }; }

  // ---- every picture ---------------------------------------------------------------------------------------------------------
  update(dt) {
    if (this.lost) this.go('home'); // something broke (a truck that could not be fetched): never leave him in a yard where nothing happens
    this.now += dt; for (const j of [...this.jobs]) { if (j.my !== this.token) { this.jobs.delete(j); j.no(STOP); continue; } let r; try { r = j.f(); } catch (e) { this.jobs.delete(j); j.no(e); continue; } if (r) { this.jobs.delete(j); j.ok(true); } }
    this.blocks(dt); this.swing(dt); this.frame?.(dt); this.eyes(dt); this.guide(dt);
    if (this.active && !this.held && !V.voice.now) { this.idle += dt; if (this.idle > (this.helped ? 9 : this.level === 0 && this.i === 0 ? 2.2 : 7.5)) { this.idle = 0; this.hint(); } }
    if (this.pointing && this.now - this.pointing > 5.4) { this.pointing = 0; ui.nohand(); }
  }
  blocks(dt) {
    const f = 1 - Math.exp(-dt * 13); for (const p of this.pieces) {
      const g = p.g; p.flash = Math.max(0, (p.flash || 0) - dt * 1.1); const want = (p.lit ? .55 : 0) + p.flash * .5; if (Math.abs((p.glow || 0) - want) > .004) { p.glow = lerp(p.glow || 0, want, 1 - Math.exp(-dt * 14)); shine(g, p.glow); }
      if (p.state === 'pop') { p.wait -= dt; if (p.wait <= 0) { const k = clamp(-p.wait / .3); g.scale.setScalar(Math.max(.001, k < 1 ? ease(k) * (1 + .25 * Math.sin(k * 3.1416)) : 1)); if (k >= 1) p.state = 'rest'; } continue; }
      if (p.state === 'drag') { const c = this.carry(p); g.position.lerp(c.pos, 1 - Math.exp(-dt * 26)); g.scale.setScalar(lerp(g.scale.x, c.s, f)); lay(g, lerp(g.userData.spin, c.a, f)); this.preview(p); continue; }
      if (p.state === 'back') { const h = p.home; g.position.lerp(v1.set(h.x, h.y, h.z), f); g.quaternion.slerp(Q0.setFromAxisAngle(Z, h.q), f); g.scale.lerp(v2.set(1, 1, 1), f); g.userData.spin = lerp(g.userData.spin, h.q, f); if (g.userData.plate) g.userData.plate.rotation.z = -g.userData.spin; if (g.position.distanceTo(v1) < .02) { g.position.copy(v1); lay(g, h.q); g.scale.setScalar(1); p.state = 'rest'; S.thud(p.n * .5); } continue; }
      if (p.state === 'slide') { const L = this.on[p.side], s = this.slot(p.side, L.indexOf(p), L); g.position.lerp(v1.set(s.x, s.y, s.z), f); if (g.position.distanceTo(v1) < .015) { g.position.copy(v1); p.state = 'rest'; } continue; }
      if (p.state === 'drop') {
        const L = this.on[p.side], s = this.slot(p.side, L.indexOf(p), L); g.position.x += (s.x - g.position.x) * f; g.position.z += (s.z - g.position.z) * f; g.scale.lerp(v2.set(1, 1, 1), f); Q0.setFromAxisAngle(Z, s.q); g.quaternion.slerp(Q0, f); g.userData.spin = lerp(g.userData.spin, s.q, f); if (g.userData.plate) g.userData.plate.rotation.z = -g.userData.spin;
        if (!p.near) { const far = Math.hypot(g.position.x - s.x, g.position.z - s.z); if (far < .3) p.near = true; else { g.position.y += (Math.max(s.y + .8, Math.min(g.position.y, s.y + 3)) - g.position.y) * f; continue; } }
        p.vy -= dt * 46; g.position.y += p.vy * dt; if (g.position.y <= s.y) { const hit = -p.vy; g.position.set(s.x, s.y, s.z); lay(g, s.q); g.scale.setScalar(1); if (!p.landed) { p.landed = true; this.land(p, hit); } p.vy = hit > 7 ? hit * .16 : 0; if (!p.vy) p.state = 'rest'; } continue;
      }
      // standing still: little answers to a touch
      if (p.shake > 0) { p.shake -= dt * 2.4; g.rotation.y = Math.sin(p.shake * 26) * .10 * Math.max(0, p.shake); if (p.shake <= 0) g.rotation.y = 0; }
      if (p.hop > 0) { p.hop -= dt * 2.8; const b = p.side === 'T' ? p.home : this.slot(p.side, this.on[p.side].indexOf(p), this.on[p.side]); g.position.y = b.y + Math.abs(Math.sin(p.hop * 6.283)) * .28 * Math.max(0, p.hop); if (p.hop <= 0) g.position.y = b.y; }
    }
  }
  /** a pale copy shows where the block will stand */
  preview(p) {
    const side = this.zone(p.x, p.y), G = this.ghost ||= (() => { const m = new T.Mesh(rodGeometry(1), new T.MeshStandardMaterial({ transparent: true, opacity: .38, vertexColors: true, depthWrite: false, roughness: .6 })); m.renderOrder = 3; m.userData.keep = true; return m; })();
    if (this.lightPad) { this.lightPad('L', side === 'L'); this.lightPad('R', side === 'R'); } if (!side || this.noGhost) { G.visible = false; return; } G.visible = true; if (G.parent !== this.pad[side]) this.pad[side].add(G); if (G.userData.n !== p.n) { G.userData.n = p.n; G.geometry = rodGeometry(p.n); G.material.color.set(COLOR[p.n]); } const L = [...this.on[side], p], s = this.slot(side, L.length - 1, L); G.position.set(s.x, s.y, s.z); G.rotation.z = s.q;
  }
  land(p, hit) { S.thud(p.n); const k = p.side === 'L' ? 1 : -1; this.tilt.v += k * Math.min(1, hit / 16) * .05 * Math.sqrt(p.n); this.dust?.(p, hit); if (this.active && !p.fixed) { setTimeout(() => S.pair(this.weight('L'), this.weight('R')), 260); this.placed?.(p); } }
  /** the beam swings like a real one: it overshoots a little and comes to rest */
  swing(dt) {
    const t = this.tilt, goal = this.steady ? 0 : lean(this.diff, this.max), w = this.stiff || 5.6, n = Math.max(1, Math.ceil(dt / .012)), h = dt / n; for (let i = 0; i < n; i++) { t.v += (w * w * (goal - t.a) - 2 * (this.damp ?? .30) * w * t.v) * h; t.a += t.v * h; }
    if (Math.abs(t.v) > .35 && this.now - (this._ck || 0) > .7) { this._ck = this.now; S.creak(Math.min(.5, Math.abs(t.v) * .5)); }
    if (!ui._on) ui.sign(this.masked ? this.shown = 0 : this.leaning(dt));
  }
  /** what the sign shows: it follows the beam. But as long as the two sides differ it never looks like “=”, not even when the beam swings through the middle */
  leaning(dt) {
    const k = clamp(this.tilt.a / lean(1, this.max), -1, 1), d = Math.sign(this.diff) || Math.sign(sum(this.numbers('L')) - sum(this.numbers('R'))), to = d ? d * Math.max(.4, k * d) : this.on.L.length ? k : 0;
    return this.shown = lerp(this.shown || 0, to, 1 - Math.exp(-dt * 14));
  }
  /** the camera breathes a little; look() sends it somewhere else for a while. The newest look wins: an older one stops, and gives false */
  look(p, t, s = 1.2) { const my = this.looks = (this.looks || 0) + 1, p0 = this.eye.p.clone(), t0 = this.eye.t.clone(), p1 = new V3(...p), t1 = new V3(...t); return this.move(s, k => { if (my !== this.looks) return; this.eye.p.lerpVectors(p0, p1, k); this.eye.t.lerpVectors(t0, t1, k); }).then(() => my === this.looks); }
  aim(c, e, sway = 1) { const m = Math.max(1, this.want / (innerWidth / innerHeight)), n = this.now, k = this.sway * sway; c.fov = e.fov * (m > 1.35 ? Math.min(1.55, m / 1.35) : 1); c.position.copy(e.t).addScaledVector(v4.copy(e.p).sub(e.t), Math.min(m, 1.35)); c.position.x += Math.sin(n * .23) * .22 * k; c.position.y += Math.sin(n * .31 + 1) * .10 * k; if (sway && this.rattle > .002) { c.position.x += (Math.random() - .5) * this.rattle; c.position.y += (Math.random() - .5) * this.rattle; this.rattle *= .94; } c.up.set(0, 1, 0); c.lookAt(e.t); c.updateProjectionMatrix(); c.updateMatrixWorld(); }
  eyes() { this.aim(this.camera, this.eye); }
  /** the usual place of the camera */
  view(p, t) { this.base = { p: new V3(...p), t: new V3(...t), fov: 38 }; this.eye = { p: new V3(...p), t: new V3(...t), fov: 38 }; }
  reset() { this.looks = (this.looks || 0) + 1; this.eye.p.copy(this.base.p); this.eye.t.copy(this.base.t); }
  async finale() { S.fanfare(); await this.wait(1); }
  async win() {}
  /** both sides open, for as long as he likes */
  async freePlay() { for (let i = 0; ; i++) { this.turn = { L: [], R: [], tray: this.freeTray || [1, 2, 3, 4, 5, 1, 2, 3], open: 'LR' }; this.i = i; ui.lamps(0, 0); await this.setup(this.turn); if (!i) this.tell(this.name === 'ferry' ? 'fe_free' : 'free'); this.active = true; await this.until(() => this.solved()); this.active = false; await this.equal(); await this.win(this.turn, i); await this.clean(false); } }
}
const Q0 = new T.Quaternion(), Z = new V3(0, 0, 1);
export { STOP, V3 };
