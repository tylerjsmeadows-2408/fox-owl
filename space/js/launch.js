// Build a rocket piece by piece, choose a planet, count down from ten, and fly there.
import * as T from 'three';
import { away } from './input.js';
import { view, grade } from './gl.js';
import { Flight, Halt } from './cine.js';
import { vehicle, ownParts, OWN, STEP } from './rockets.js';
import * as C from './craft.js';
import { Astro } from './astro.js';
import { World, Sun } from './worlds.js';
import { byId, SUN } from './data.js';
import { ui, btn, pic, icon, nameOf } from './ui.js';
import { say, stop, voice } from './voice.js';
import { prefs, save } from './grown.js';
import * as S from './sound.js';
const V3 = T.Vector3, ray = new T.Raycaster(), pt = new T.Vector2(), tmp = new V3(), wait = s => new Promise(r => setTimeout(r, s * 1000));
const TRAY = ['stage', 'booster', 'fins', 'nose0', 'nose1', 'nose2'], DEST = ['sun', 'mercury', 'venus', 'moon', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
export default class Launch extends Flight {
  async enter({ rocket = 'own', world = null } = {}) {
    super.enter(); this.kind = rocket; this.want = world; this.hero = new Astro(voice.lang === 'ru' ? 'yuri' : 'neil'); grade.bloom = .3;
    const sun = { own: new V3(.62, .46, .55), saturn: new V3(.55, .42, .55), vostok: new V3(.62, .36, .5) }[rocket]; this.site({ own: 'home', saturn: 'cape', vostok: 'baikonur' }[rocket], sun); this.rig.max = 2000; this.rig.min = 4; this.rig.pmin = -.02; this.rig.pmax = 1.1;
    this.ncam.fov = 34; this.ncam.updateProjectionMatrix();
    if (rocket === 'own') this.build(); else { this.mount(await vehicle(rocket)); const f = this.frame(this.veh.h); Object.assign(this.rig, { dist: f.dist * 1.9, tdist: f.dist * 1.9, yaw: .95, tyaw: .95, pitch: .10, tpitch: .10 }); this.rig.fly({ dist: f.dist * 1.35, yaw: .55, pitch: .03, time: 3.2, hop: 0 }); this.run(() => this.story()); }
  }
  exit() { super.exit(); this.building = false; ui.side(''); ui.right(''); }
  // ---- building ----
  build() {
    this.building = true; this.cfg = { stages: [], boosters: null, n: 0, fins: null, nose: null }; this.o = { stages: [], boosters: [], fins: null, nose: null }; this.free = []; this.held = null; this.yc = 9; this.idle = 0; this.painted = 0;
    this.light(26, this.sun, { env: { top: '#3f7fd6', side: '#bcd9f2', ground: '#8a8a78', sunK: 30 } }); Object.assign(this.rig, { dist: 78, tdist: 78, yaw: .9, tyaw: .9, pitch: .16, tpitch: .16 }); this.rig.fly({ dist: this.fit(20), yaw: .35, pitch: .07, time: 2.4, hop: 0 });
    ui.show('home', 'act'); ui.act(`<div id="tray">${TRAY.map(k => `<button class="r tk" data-k="${k}" aria-label="${k}">${pic('p_' + k)}</button>`).join('')}</div>`); ui.side(btn('take_vostok', pic('vostok'), 'Take Yuri’s rocket') + btn('take_saturn', pic('saturnv'), 'Take the Moon rocket'));
    for (const b of document.querySelectorAll('.tk')) { b.addEventListener('pointerdown', e => { e.preventDefault(); this.fromTray(b.dataset.k, e); }); b.addEventListener('click', e => e.stopPropagation()); b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') this.add(b.dataset.k); }); }
    this.guide();
  }
  fit(h) { const f = Math.tan(this.ncam.fov * Math.PI / 360); return Math.max((h + 9) * .66 / f, 13 / (f * view.aspect)); }
  async guide() {
    const my = this.gn = (this.gn || 0) + 1, ok = () => this.alive && this.building && my === this.gn; await wait(.9); if (!ok()) return; const c = this.cfg;
    if (!c.stages.length) { if (this.say0) ui.handAt('.tk[data-k=stage]'); if (await say('r_build') && ok()) { this.say0 = 1; ui.handAt('.tk[data-k=stage]'); } }
    else if (!c.nose) { if (await say('r_nose') && ok()) ui.handAt('.tk[data-k=nose0]'); }
    else if (!this.painted && !this.toldPaint) { this.toldPaint = 1; await say('r_paint'); if (ok()) this.pointAt(); }
    else if (ok()) { if (await say('r_ready') && ok()) ui.handAt('#rgo'); }
  }
  pointAt() { const s = this.o.stages[0]; if (!s) return; tmp.set(0, 4.6, C.KID.r).applyMatrix4(s.matrixWorld).project(this.ncam); ui.hand('tap', (tmp.x * .5 + .5) * innerWidth, (.5 - tmp.y * .5) * innerHeight); }
  relang() { if (this.building) { this.gn++; stop(); this.swapHero(); this.guide(); } else super.relang(); }
  swapHero() { const h = new Astro(voice.lang === 'ru' ? 'yuri' : 'neil'); this.hero = h; }
  /** a piece dragged or tapped out of the tray */
  fromTray(k, e) {
    S.unlock?.(); S.click(); this.idle = 0; ui.nohand(); const id = e.pointerId, sx = e.clientX, sy = e.clientY; let o = null;
    const mv = q => { if (q.pointerId !== id || !this.building) return; if (!o && Math.hypot(q.clientX - sx, q.clientY - sy) < 14) return; if (!o) { o = this.add(k, true); if (!o) { up(q); return; } S.bubble(320); } this.carry(o, q.clientX, q.clientY - innerHeight * .05); };
    const up = q => { if (q.pointerId !== id) return; removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (!this.building) return; if (o) { if (q.clientY > innerHeight * .9) this.take(o); else this.let(o); } else this.add(k); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }
  plane(x, y, out) { pt.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); ray.setFromCamera(pt, this.ncam); const n = this.ncam.getWorldDirection(tmp).setY(0).normalize(), d = ray.ray.direction, t = -ray.ray.origin.dot(n) / d.dot(n); return out.copy(ray.ray.origin).addScaledVector(d, t); }
  carry(o, x, y) { this.plane(x, y, o.userData.at ||= new V3()); o.userData.at.y -= o.userData.kind === 'nose' ? 3 : 4; o.userData.held = true; }
  let(o) { o.userData.held = false; for (const p of o.userData.pair || []) p.userData.held = false; }
  /** put a piece on. Everything finds its own place */
  add(k, held) {
    const c = this.cfg, o = this.o, P = C.PAINT, rnd = no => { const q = P.filter(x => x !== no); return q[Math.random() * q.length | 0]; }; let x = null; this.idle = 0; ui.nohand();
    if (k === 'stage') { if (c.stages.length >= 3) { S.boing(170, .35); this.squash = 1; this.gn++; say('r_full'); return null; } const n = c.stages.length, col = n ? rnd(c.stages[n - 1]) : P[0]; x = C.kidStage(col, n); c.stages.push(col); o.stages.push(x); this.told('r_s' + (n + 1)); }
    else if (k === 'booster') { if (c.n >= 4) { o.boosters.forEach(b => { b.userData.vy = 7; }); S.boing(230, .3); return null; } const col = c.boosters ||= P[2]; x = C.kidBooster(col); const y = C.kidBooster(col); x.userData.pair = [y]; for (const b of [x, y]) { b.position.copy(OWN.booster(c.n)); b.position.y = 40; b.userData.i = c.n; c.n++; o.boosters.push(b); this.join(b); } this.told('r_boost'); }
    else if (k === 'fins') { if (o.fins) { this.paint(o.fins); return null; } c.fins = P[1]; x = o.fins = C.kidFins(P[1]); this.told('r_fins'); }
    else { const type = +k[4]; if (o.nose) { const old = o.nose; if (old.userData.type === type) { this.paint(old); return null; } this.fling(old); } const col = c.nose?.color || P[0]; c.nose = { type, color: col }; x = o.nose = C.kidNose(type, col); this.told('r_nosed'); this.hero.ready.then(() => { if (this.o.nose === x) { x.userData.seat(this.hero); this.hero.set('wave', 9); } }); }
    if (!x.parent) { x.position.set(0, 42, 0); this.join(x); } if (held) x.userData.held = true; else S.whoosh(.5, .15, false); this.layout(); return x;
  }
  join(x) { x.userData.v = new V3(); x.userData.vy = 0; x.userData.new = true; this.stack.add(x); }
  told(k) { this.gn++; say(k).then(ok => { if (ok && this.building) this.guide(); }); }
  layout() { const o = this.o, n = o.stages.length; o.stages.forEach((s, i) => { s.userData.to = OWN.stage(i); }); o.boosters.forEach((b, i) => { b.userData.to = OWN.booster(i); }); if (o.fins) o.fins.userData.to = OWN.fins; if (o.nose) o.nose.userData.to = OWN.nose(n); const h = this.h = Math.max(12, (n ? (n - 1) * STEP + 8 : 0) + (o.nose ? o.nose.userData.h : 0)); this.ty = h * .5 - 1; if (!this.rig.fl) this.rig.tdist = this.fit(h); const ready = n && o.nose; if (ready && !document.querySelector('#rgo')) ui.right(btn('rgo', icon('fire'), 'Launch!', 'big pulse')); if (!ready) ui.right(''); }
  /** take a piece away again */
  take(x) { const o = this.o, c = this.cfg, k = x.userData.kind; S.pop(); if (k === 'stage') { const i = o.stages.indexOf(x); o.stages.splice(i, 1); c.stages.splice(i, 1); } else if (k === 'booster') { const i = o.boosters.indexOf(x) & ~1; o.boosters.splice(i, 2).forEach(b => b !== x && this.fling(b)); c.n -= 2; } else if (k === 'fins') { o.fins = null; c.fins = null; } else { o.nose = null; c.nose = null; } this.fling(x); this.layout(); this.gn++; this.guide(); }
  fling(x) { x.userData.held = false; x.userData.to = null; const v = new V3(x.position.x > 0 ? 1 : -1, 0, 0).applyAxisAngle(new V3(0, 1, 0), this.rig.yaw).multiplyScalar(16); this.free.push({ o: x, v: v.setY(9), t: 0 }); }
  paint(x) { const P = C.PAINT, c = this.cfg, k = x.userData.kind, q = P[(P.indexOf(x.userData.color) + 1) % P.length]; this.painted++; S.pluck(S.note(3 + P.indexOf(q)), .35); S.pop(.25); const all = k === 'booster' ? this.o.boosters : [x]; all.forEach(b => { b.userData.paint(q); b.userData.vy = 3.4; }); if (k === 'stage') c.stages[this.o.stages.indexOf(x)] = q; else if (k === 'booster') c.boosters = q; else if (k === 'fins') c.fins = q; else c.nose.color = q; for (let i = 0; i < 6; i++) this.puff(x.position.x + (Math.random() - .5) * 5, x.position.y + 4, 2, 4, 1); }
  hit(p) { pt.set(p.x / innerWidth * 2 - 1, 1 - p.y / innerHeight * 2); ray.setFromCamera(pt, this.ncam); const o = this.o, all = [...o.stages, ...o.boosters, o.fins, o.nose].filter(Boolean); const h = ray.intersectObjects(all, true).filter(h => h.object.visible && h.object.material.blending !== T.AdditiveBlending)[0]; if (!h) return null; let q = h.object; while (q && !all.includes(q)) q = q.parent; return q; }
  down(p) { this.idle = 0; if (!this.building) return super.down(p); this.gr = this.hit(p); this.drag = null; }
  move(p, n) { if (!this.building) return super.move(p, n); this.idle = 0; if (n > 1) return; if (this.gr && p.far > 22) { if (!this.drag) { this.drag = this.gr; S.bubble(280); ui.nohand(); } this.carry(this.drag, p.x, p.y); } else if (!this.gr) super.move(p, n); }
  up(p) { if (!this.building || !this.drag) return; const o = this.drag; this.drag = null; const t = o.userData.to; if (p.y > innerHeight * .9 || Math.hypot(o.position.x - t.x, o.position.z - t.z) > 6.5) this.take(o); else this.let(o); }
  tapped(p) { if (!this.building) return false; const x = this.hit(p); if (x) { ui.nohand(); this.paint(x); if (x === this.o.nose) this.hero.set(this.hero.pose === 'wave' ? 'salute' : 'wave', 8); } return true; }
  press(id) { if (id === 'rgo') { S.fanfare(); this.done(); } else if (id === 'take_vostok') this.go('launch', { rocket: 'vostok' }); else if (id === 'take_saturn') this.go('launch', { rocket: 'saturn' }); else super.press(id); }
  // pieces drop into place with a bounce
  springs(dt) {
    const o = this.o, all = [...o.stages, ...o.boosters, o.fins, o.nose]; for (const x of all) {
      if (!x) continue; const u = x.userData, v = u.v ||= new V3(); if (u.held) { const a = u.at; if (a) x.position.lerp(a, 1 - Math.exp(-dt * 20)); v.set(0, 0, 0); continue; }
      const t = u.to, far = Math.hypot(x.position.x - t.x, x.position.z - t.z), up = far > .5 ? t.y + 3 : t.y; const k = 120, d = 15; tmp.set(t.x, up, t.z).sub(x.position); v.addScaledVector(tmp, k * dt).multiplyScalar(Math.exp(-d * dt)); if (u.vy) { v.y += u.vy; u.vy = 0; } const sp = v.length(); if (sp > 60) v.multiplyScalar(60 / sp); x.position.addScaledVector(v, dt);
      if (u.new && far < .3 && x.position.y - t.y < .35) { u.new = false; S.clunk(.8); S.chime(S.note(4 + this.stackN(x)), .16); this.squash = 1; for (let i = 0; i < 14; i++) { const a = Math.random() * 6.28; this.smoke.emit(x.position.x + Math.cos(a) * 2.2, t.y + .6, x.position.z + Math.sin(a) * 2.2, Math.cos(a) * 7, 1, Math.sin(a) * 7, .5, .9, .5, 2.2); } }
      if (u.held === false && far < .3 && x.position.y - t.y < .3) { u.held = undefined; if (!u.new) S.clunk(.5); }
    }
    this.free = this.free.filter(f => { f.t += dt; f.v.y -= 30 * dt; f.o.position.addScaledVector(f.v, dt); f.o.rotation.z += dt * 2.5; if (f.t > 2.2) f.o.removeFromParent(); return f.t <= 2.2; });
    if (this.squash > 0) { this.squash = Math.max(0, this.squash - dt * 2.4); const s = Math.sin((1 - this.squash) * 12) * this.squash * .035; this.stack.scale.set(1 + s * .6, 1 - s, 1 + s * .6); }
    this.yc += ((this.ty ?? 5) - this.yc) * Math.min(1, dt * 3);
    if (!voice.now && !this.drag && !away()) { this.idle += dt; if (this.idle > 15) { this.idle = 0; this.guide(); } }
  }
  stackN(x) { return this.o.stages.includes(x) ? this.o.stages.indexOf(x) : 4; }
  async done() {
    this.gn++; stop(); this.building = false; ui.act(''); ui.side(''); ui.right(''); ui.nohand(); const o = this.o; this.stack.scale.set(1, 1, 1); this.free.forEach(f => f.o.removeFromParent()); this.free = [];
    o.stages.forEach((s, i) => s.position.copy(OWN.stage(i))); o.boosters.forEach((s, i) => s.position.copy(OWN.booster(i))); o.nose.position.copy(OWN.nose(o.stages.length)); if (o.fins) o.fins.position.set(0, 0, 0);
    prefs.rocket = this.cfg; save(); this.mount(await vehicle('own', this.cfg, o)); this.run(() => this.story());
  }
  // ---- the flight ----
  async story() {
    const v = this.veh; await this.hero.ready; if (v.kind === 'own') { // look in through the window
      const y = v.nose.position.y + v.nose.userData.port.c.y, y0 = this.yc; this.hero.set('wave', 6); let k0 = 0; const off = this.on(dt => { k0 = Math.min(1, k0 + dt / 1.7); this.yc = y0 + (y - y0) * k0 * k0 * (3 - 2 * k0); if (k0 >= 1) off(); }); this.rig.fly({ dist: 7.4, yaw: 0.12, pitch: .02, time: 1.9, hop: 0 }); await this.wait(1.7); await this.say('r_board'); this.hero.set('salute', 5);
    }
    const id = this.want || await this.choose(); this.dest = id; ui.act(''); ui.name(id, byId[id].col); ui.show('home', 'act', 'name'); if (v.kind === 'own') { const y0 = this.yc; let k = 0; const off = this.on(dt => { k = Math.min(1, k + dt / 2); this.yc = y0 + (v.h * .5 - y0) * k * k * (3 - 2 * k); if (k >= 1) off(); }); } this.rig.fly({ dist: this.frame(v.h).dist * 1.42, yaw: .55, pitch: .03, time: 2.2, hop: 0 }); await this.say('go_' + id); await this.tap('fire', 'r_fire'); ui.name(null);
    await this.countdown(10); this.thrust(1); S.boom(.9); grade.flash = .25; this.tween(.5, k => { grade.flash = .25 * (1 - k); }).catch(() => {}); this.tween(2.2, k => this.pad.open(k)).catch(() => {}); this.say('go', { echo: true }).catch(() => {});
    this.rig.fly({ dist: this.frame(v.h).dist * 1.55, yaw: .62, pitch: .0, time: 3, hop: 0 }); await this.climb([[0, 0], [2.4, .006], [5, .035], [8, .16], [11, .8], [15, 2.6]], .28); const cl = this.climb([[0, 2.6], [5, 6], [9, 14], [13, 30]], .75); await this.say('r_cloud'); this.rig.fly({ yaw: .8, pitch: .14, time: 5, hop: 0, dist: this.rig.dist }); await cl;
    this.near.environment = null; this.light(v.h * .8, this.sun, { env: { top: '#02040c', side: '#0b1c3c', ground: '#5f86c4', sunK: 46 }, ei: .55 }); await this.say('r_dark');
    let a = 30, first = true; const N = v.steps.length; for (let i = 0; i < N; i++) { this.drift(a, a + 14); await this.tap('split', v.steps[i].line); v.steps[i].run(this); await this.wait(1.6); if (first) { first = false; await this.say('r_lighter'); } a = Math.max(this.alt, 40 + (i + 1) / N * 130); }
    await this.climb([[0, this.alt], [6, 210]], 1.42); this.thrust(0); const own = v.kind === 'own', r0 = v.root.rotation.y; if (own) this.tween(2.6, k => { v.root.rotation.y = r0 + 1.25 * k; }).catch(() => {}); this.rig.fly({ yaw: own ? 1.2 : .55, pitch: own ? .2 : .30, dist: this.rig.dist * (own ? .74 : 1), time: 3, hop: 0 }); await this.wait(.7); this.hero.set('float', 3); await this.say('r_orbit'); await this.wait(1.2); if (v.kind === 'own') this.hero.set('wave', 5); this.burn = [v.kind === 'own' ? v.last : { userData: { fire: p => v.ship.userData.fire?.(p, 0) } }]; await this.tap('fire', 'r_engine'); this.thrust(.8); S.whoosh(1.6, .3); await this.tween(1.6, k => { this.warp = 1 + k * 30; });
    await this.cruise(id);
  }
  /** keep climbing slowly while we wait for his finger */
  drift(a, b) { this.dr?.(); const off = this.on(dt => { this.alt += dt * .9 * Math.max(.25, 1 - (this.alt - a) / (b - a)); }); this.dr = off; }
  climb(p, t) { this.dr?.(); this.dr = null; return super.climb(p, t); }
  choose() { ui.act(`<div id="dest">${DEST.map((id, i) => `<button data-id="${id}" style="--i:${i}" aria-label="${nameOf(id)}">${pic(id)}<span>${nameOf(id)}</span></button>`).join('')}</div>`); this.asked = 'r_where'; const p = this.hold(w => { this.pick = id => { this.pick = null; this.asked = null; ui.nohand(); S.sparkle(5, 6); w.ok(id); }; }); this.say('r_where').then(() => { if (this.pick) ui.handAt('#dest [data-id=mars]'); }).catch(() => {}); return p; }
  goto(id) { this.pick?.(id); }
  // ---- between the planets ----
  async cruise(id) {
    const out = { sun: ['venus', 'mercury'], mercury: ['venus'], venus: [], moon: [], mars: ['moon'], jupiter: ['moon', 'mars'], saturn: ['moon', 'mars', 'jupiter'], uranus: ['mars', 'jupiter', 'saturn'], neptune: ['jupiter', 'saturn', 'uranus'], pluto: ['jupiter', 'saturn', 'uranus', 'neptune'] }[id] || (byId[id].of === 'mars' ? ['moon'] : ['moon', 'mars']), inner = ['sun', 'mercury', 'venus'].includes(id), v = this.veh; let W, sunPos = { value: new V3(inner ? -90 : 60, 46, inner ? -260 : 200).multiplyScalar(40) };
    await this.cut(() => {
      this.globe.group.visible = false; if (this.pad) this.pad.group.visible = false; this.smoke.clear(); this.alt = 9000; this.warp = 1; this.tilt = Math.PI / 2; this.space = true; const a = v.base, b = v.h; this.yc = (a + b) / 2; this.focus.set(0, this.yc, 0).applyAxisAngle(new V3(1, 0, 0), -Math.PI / 2); this.sun.copy(sunPos.value).normalize(); this.light((b - a) * .9, this.sun, { env: { top: '#05070f', side: '#070a14', ground: '#05070f', sunK: 60 }, ei: .7 }); this.hemi.intensity = inner ? .9 : .4; Object.assign(this.rig, { fl: null, yaw: .62, tyaw: .62, pitch: .2, tpitch: .2, pmin: -.6, dist: this.frame(b - a).dist * 1.9, tdist: this.frame(b - a).dist * 1.9, lift: .0 }); this.streaks = makeStreaks(); this.scene.add(this.streaks);
      const mk = k => { const w = k === 'sun' ? new Sun({ ...SUN, r: 1 }) : new World({ ...byId[k], r: 1 }, { sunPos, r: 1 }); this.scene.add(w.group); w.group.visible = false; return w; }; W = [...out, id].map(k => ({ k, w: mk(k) })); W[W.length - 1].w.detail?.(true); this.worldsFar = W;
    });
    grade.tone = 1; let vel = 1; this.on(dt => { this.streaks.userData.k.value = vel; for (const q of W) if (q.w.group.visible) { q.w.update(dt); } }); 
    for (let i = 0; i < out.length; i++) { const q = W[i], s = i % 2 ? -1 : 1, R0 = q.k === 'moon' ? 5 : q.k === 'mars' || q.k === 'venus' || q.k === 'mercury' ? 7 : 13; q.w.group.scale.setScalar(R0); q.w.group.visible = true; let said = false; await this.tween(3.3, t => { q.w.group.position.set(-R0 * 2.5, R0 * (s > 0 ? .55 : -.75), -300 + t * 330); if (t > .5 && !said) { said = true; S.whoosh(1.4, .22); this.say('nm_' + q.k).catch(() => {}); } }, t => t); q.w.group.visible = false; }
    const q = W[W.length - 1], g = q.w.group, R0 = 10, big = id === 'sun' ? 58 : byId[id].rings ? 66 : 38; g.scale.setScalar(R0); g.visible = true; ui.name(id, byId[id].col); S.whoosh(2.6, .2); this.thrust(.35); this.rig.fly({ yaw: .3, pitch: .08, dist: this.rig.dist, time: 4, hop: 0 }); await this.tween(4.6, t => { vel = 1 - t * .85; const z = 420 - t * (420 - big); g.position.set(-.13 * z, -.035 * z, -z); }, t => 1 - Math.pow(1 - t, 2.4)); this.thrust(0); S.sparkle(6, 5);
    if (id === 'sun' || byId[id].gas) { await this.say(id === 'sun' ? 'g_sun' : 'g_giant'); this.go('explore', { world: id }); } else this.go('surface', { world: id, from: 'launch', ship: v.kind === 'own' ? this.cfg : v.kind });
  }
  fly(dt) { if (this.building) this.springs(dt); super.fly(dt); if (this.space) { this.speed = 0; this.shake *= .3; } this.hero?.update(dt); }
}
/** streaks of light that give a feeling of speed */
function makeStreaks(n = 260) { const p = [], a = []; for (let i = 0; i < n; i++) { const r = 5 + Math.random() * 46, t = Math.random() * 6.283, z = Math.random() * 400; for (const e of [0, 1]) { p.push(Math.cos(t) * r, Math.sin(t) * r, z); a.push(e); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('e', new T.Float32BufferAttribute(a, 1)); const k = { value: 0 }, tm = { value: 0 }; const m = new T.LineSegments(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { k, tm }, vertexShader: 'attribute float e;uniform float k,tm;varying float v;void main(){vec3 p=position;float z=mod(p.z+tm*230.,400.)-360.;p.z=z-e*k*13.;v=(1.-e)*k*smoothstep(-360.,-160.,z);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'varying float v;void main(){gl_FragColor=vec4(vec3(.55,.75,1.)*v*.30,1.);}' })); m.frustumCulled = false; m.userData.k = k; m.onBeforeRender = () => { const n = performance.now() / 1000; tm.value += Math.min(.05, n - (m.userData.t || n)) * k.value; m.userData.t = n; }; return m; }
