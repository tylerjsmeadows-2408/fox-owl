// The storyteller's stage: a rocket close up, the real Earth far below, and scenes that wait for him to tap.
import * as T from 'three';
import { view, grade, R, clock, loading } from './gl.js';
import { Rig, ease } from './rig.js';
import { Globe } from './globe.js';
import { makeStars } from './sky.js';
import { makeEnv, Smoke, clearScene, clamp, smooth } from './kit.js';
import { makePad } from './pad.js';
import { ui, btn, icon, pic } from './ui.js';
import { say as speak, stop, voice } from './voice.js';
import * as S from './sound.js';
const V3 = T.Vector3, _v = new V3();
export class Halt extends Error {}
export class Cine {
  constructor(go, o = {}) {
    this.go = go; this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(42, view.aspect, .02, 80000); this.near = new T.Scene(); this.ncam = new T.PerspectiveCamera(42, view.aspect, .4, 14000); this.over = { scene: this.near, camera: this.ncam };
    this.stars = makeStars(); this.scene.add(this.stars); this.rig = new Rig(this.ncam); this.rig.pmin = -.5; this.focus = new V3(); this.rig.focus = () => this.focus; this.fns = new Set(); this.tok = 0; this.waits = []; this.t = 0; this.alt = 0; this.shake = 0;
    this.sun = new V3(.55, .5, .45).normalize(); this.key = new T.DirectionalLight('#fff3e2', 4.2); this.key.castShadow = true; this.key.shadow.mapSize.set(2048, 2048); this.key.shadow.bias = -.0004; this.near.add(this.key, this.key.target); this.hemi = new T.HemisphereLight('#a8c8ff', '#6b6152', .25); this.near.add(this.hemi); R.shadowMap.enabled = true;
    if (o.globe !== false) { this.globe = new Globe('earth'); this.scene.add(this.globe.group); }
  }
  /** light and shadows for something about this big (metres) */
  light(size, sun = this.sun, o = {}) { this.sun.copy(sun).normalize(); this.key.position.copy(this.sun).multiplyScalar(size * 2.4).add(this.focus); this.key.target.position.copy(this.focus); const c = this.key.shadow.camera; Object.assign(c, { left: -size, right: size, top: size, bottom: -size, near: size * .2, far: size * 5 }); c.updateProjectionMatrix(); this.key.shadow.normalBias = size * .0009; this.lsize = size; if (o.k) this.key.intensity = o.k; if (o.col) this.key.color.set(o.col); this.near.environment?.dispose?.(); this.near.environment = makeEnv({ sun: this.sun, ...(o.env || {}) }); this.near.environmentIntensity = o.ei ?? .8; }
  enter() { this.alive = true; R.shadowMap.enabled = true; Object.assign(grade, { exposure: 1.2, bloom: .42, tone: 1, vignette: .24, sat: 1.06, flash: 0 }); grade.tint.set(1, 1, 1); S.mood(.3); ui.show('home', 'act'); this.idle = 0; }
  exit() { this.alive = false; this.tok++; stop(); ui.nohand(); ui.act(''); ui.uncount(); this.noise?.stop(); this.noise = null; for (const w of this.waits || []) w.no(new Halt()); this.waits = []; R.shadowMap.enabled = false; }
  dispose() { this.near.environment?.dispose?.(); clearScene(this.near); this.globe?.dispose(); clearScene(this.scene); }
  // ---- telling a story ----
  run(fn) { const my = ++this.tok; this.waits = []; this.skip = false; fn().catch(e => { if (!(e instanceof Halt)) console.error(e); }).finally(() => { if (my === this.tok) ui.nohand(); }); }
  hold(make) { const my = this.tok; if (!this.alive) return Promise.reject(new Halt()); return new Promise((ok, no) => { const w = { ok: v => { this.waits = this.waits.filter(x => x !== w); my === this.tok && this.alive ? ok(v) : no(new Halt()); }, no }; this.waits.push(w); make(w); }); }
  on(f) { this.fns.add(f); return () => this.fns.delete(f); }
  wait(s) { return this.hold(w => { let t = 0; const off = this.on(dt => { t += dt; if (t >= s || this.skip) { off(); w.ok(); } }); }); }
  /** run f(k) from 0 to 1 over some seconds */
  tween(s, f, e = smooth) { return this.hold(w => { let t = 0; const off = this.on(dt => { t = Math.min(1, t + dt / s); if (this.skip) t = 1; f(e(t)); if (t >= 1) { off(); w.ok(); } }); }); }
  async say(k, o) { if (this.skip) return; for (;;) { const ok = await speak(k, o); if (!this.alive) throw new Halt(); if (ok || !this.again) break; this.again = false; } await this.wait(.15); }
  relang() { if (voice.now === null && !this.asked) return; this.again = true; if (this.asked && !voice.now) speak(this.asked); }
  beat() { this.skip = false; }
  /** wait until he taps the big button (or the scene itself) */
  async tap(ic, line, o = {}) {
    this.skip = false; ui.act(`<button class="r big pulse" id="go" aria-label="Go">${ic.startsWith('*') ? pic(ic.slice(1)) : icon(ic)}</button>`); this.asked = line; this.idle = 0; this.reminded = 0; const at = this.t;
    const p = this.hold(w => { this.onGo = () => { this.onGo = null; w.ok(true); }; this.goAt = at + .5; if (this.auto) this.onGo(); }); if (line) this.say(line).then(() => { if (this.onGo) ui.handAt('#go'); }).catch(() => {});
    const r = await p; this.asked = null; ui.nohand(); ui.act(''); stop(); S.pop(); if (!o.quiet) S.sparkle(3, 8); return r;
  }
  press(id) { if (id === 'go') this.onGo?.(); else if (id === 'skip') { this.skip = true; stop(); if (this.onGo) this.onGo(); } }
  down() { this.rig.drift *= .5; } move(p, n) { if (n > 1) return; this.idle = 0; this.rig.drag(p.dx, p.dy); this.turned = this.t; } up() {} pinch(k) { this.rig.zoom(k); }
  tapped(p) { return false; }
  tapAt(p) { if (this.tapped(p)) return; if (this.onGo && this.t > this.goAt) this.onGo(); }
  // input calls .tap(p) with a finger; the story calls .tap(icon, line)
  // ---- flight ----
  fly(dt) { }
  shot(o) { return this.rig.fly({ hop: 0, ...o }); }
  async cut(f, s = .45) { await this.tween(s, k => { grade.fade = k; }); await f(); for (let i = 0; loading.done < loading.total && i < 150; i++) await new Promise(r => setTimeout(r, 40)); await this.wait(.05); this.tween(s * 1.4, k => { grade.fade = 1 - k; }).catch(() => {}); }
  update(dt) {
    this.t += dt; for (const f of [...this.fns]) f(dt); this.fly(dt);
    if (this.shake > .001) { this.rig.shake = this.shake; } this.rig.update(dt); this.after?.(); const n = this.ncam, b = this.camera; b.quaternion.copy(n.quaternion); if (b.fov !== n.fov) { b.fov = n.fov; b.updateProjectionMatrix(); } b.position.set(0, 0, 0);
    if (this.globe) { this.globe.alt = Math.max(.002, this.alt + (n.position.y + (this.eye || 0)) / 1000); this.globe.sun.copy(this.sun); this.globe.update(); }
    this.key.position.copy(this.sun).multiplyScalar(this.lsize * 2.4).add(this.focus); this.key.target.position.copy(this.focus);
    if (this.onGo && !voice.now) { this.idle += dt; if (this.idle > 9 && this.reminded < 3) { this.idle = 0; this.reminded++; if (this.asked) speak(this.asked).then(() => { if (this.onGo) ui.handAt('#go'); }); } }
  }
}
/** a rocket on a pad that can climb all the way to orbit */
export class Flight extends Cine {
  constructor(go) { super(go); this.smoke = new Smoke(460, { drag: .55, g: 1.2 }); this.near.add(this.smoke.mesh); this.haze = new T.Color(); this.air = 1; this.speed = 0; this.tilt = 0; this.power = 0; this.burn = []; this.spot = [46, 63.3, 65]; this.stack = new T.Group(); this.near.add(this.stack); this.base = 0; }
  site(kind, sun) {
    this.spot = { baikonur: [45.92, 63.34, 65], cape: [28.6, -80.6, 72], home: [55.6, 38, 70] }[kind]; this.globe.over(...this.spot); this.sun.copy(sun).normalize(); this.globe.sun.copy(this.sun); this.globe.haze(this.haze); this.globe.u.hz.value.copy(this.haze); this.pad = makePad(kind, this.haze); this.near.add(this.pad.group); this.pad.u.sunD.value.copy(this.sun); this.smoke.floor = this.pad.base; this.eye = -this.pad.base; this.smoke.u.sun.value.copy(this.sun); this.alt = 0; this.ground0 = 1;
  }
  mount(v) { this.veh = v; this.stack.add(v.root); this.burn = v.burn; this.ss = v.ss; this.tail = v.tail; this.fr = v.fr || 30; this.yc = v.h * .5; this.span = v.h; this.light(v.h * .8, this.sun, { env: { top: '#3f7fd6', side: '#bcd9f2', ground: '#8a8a78', sunK: 30 } }); }
  /** look at what is left between two heights */
  reframe(a, b, o = {}) { const y0 = this.yc, y1 = (a + b) / 2, T0 = o.time || 2; this.span = b - a; let t = 0; const off = this.on(dt => { t = Math.min(1, t + dt / T0); this.yc = y0 + (y1 - y0) * ease(t); if (t >= 1) off(); }); const f = this.frame(b - a, 0, { k: o.k || 1.25 }); this.rig.fly({ dist: f.dist, time: T0, hop: .12, yaw: o.yaw ?? this.rig.tyaw, pitch: o.pitch ?? this.rig.tpitch }); this.lsize = Math.max(6, (b - a) * .9); const c = this.key.shadow.camera, z = this.lsize; Object.assign(c, { left: -z, right: z, top: z, bottom: -z, near: z * .2, far: z * 5 }); c.updateProjectionMatrix(); this.key.shadow.normalBias = z * .0009; }
  /** move the camera so the whole rocket fits */
  frame(h, y = h * .5, o = {}) { const f = Math.tan(this.ncam.fov * Math.PI / 360), a = view.aspect; return { dist: Math.max(h * .62 / f, h * .5 / (f * a)) * (o.k || 1), y }; }
  /** height over time, given as [seconds, km] points */
  climb(pts, tilt = this.tilt) { const P = pts.map(([t, a]) => [t, Math.log(a + .01)]), T0 = P[P.length - 1][0], t0 = this.tilt; P[0][1] = Math.log(this.alt + .01); return this.hold(w => { let t = 0; const off = this.on(dt => { t += this.skip ? 1e3 : dt; let i = 0; while (i < P.length - 2 && t > P[i + 1][0]) i++; const [ta, a] = P[i], [tb, b] = P[i + 1], k = clamp((t - ta) / (tb - ta)), m0 = i ? (b - P[i - 1][1]) / (tb - P[i - 1][0]) : 0, m1 = i < P.length - 2 ? (P[i + 2][1] - a) / (P[i + 2][0] - ta) : (b - a) / (tb - ta) * .5, h = tb - ta, k2 = k * k, k3 = k2 * k; this.alt = Math.max(0, Math.exp((2 * k3 - 3 * k2 + 1) * a + (k3 - 2 * k2 + k) * h * m0 + (-2 * k3 + 3 * k2) * b + (k3 - k2) * h * m1) - .01); this.tilt = t0 + (tilt - t0) * smooth(clamp(t / T0)); if (t >= T0) { off(); w.ok(); } }); }); }
  /** let a finished part go. dir: which way it drifts (rocket's own axes), v: metres per second, spin: turns */
  drop(o, dir, v = 3, spin = [.12, 0, .05], acc = 9) { this.near.attach(o); o.userData.fire?.(0); const q = this.stack.quaternion.clone(), d = new V3(...dir).normalize().applyQuaternion(q), ax = new V3(...spin), back = new V3(0, -1, 0).applyQuaternion(q); let t = 0; const c = new T.Box3().setFromObject(o).getCenter(new V3()), w = new T.Group(); w.position.copy(c); w.userData.loose = 1; this.near.add(w); w.attach(o); const off = this.on(dt => { t += dt; w.position.addScaledVector(d, v * dt).addScaledVector(back, acc * t * dt); w.rotation.x += ax.x * dt; w.rotation.y += ax.y * dt; w.rotation.z += ax.z * dt; if (t > 14) { off(); w.removeFromParent(); } }); S.clunk(.9); for (let i = 0; i < 10; i++) this.puff(c.x, c.y, c.z, 6, 2.4); return w; }
  puff(x, y, z, sp, s) { if (this.alt > 5) return; this.smoke.emit(x, y + this.alt * 1000, z, (Math.random() - .5) * sp, (Math.random() - .5) * sp, (Math.random() - .5) * sp, s, 1.5, .5, 3); }
  thrust(p) { this.power = p; if (!this.noise) this.noise = S.rumble('engine'); }
  fly(dt) {
    const pw = this.pw = (this.pw || 0) + (this.power - (this.pw || 0)) * Math.min(1, dt * 3.2); this.air = Math.exp(-this.alt / 11); const st = this.stack; st.rotation.x = -this.tilt; if (this.yc !== undefined) this.focus.set(0, this.yc, 0).applyQuaternion(st.quaternion); for (const b of this.burn) b.userData.fire(pw, this.air);
    this.noise?.set(pw * (.75 * this.air + .16)); this.shake = pw * (this.air * .42 + .05) * (this.calm || 1); this.speed = this.alt > .2 ? Math.min(7.8, .15 + this.alt / 26) : 0; this.globe.glide(this.speed * dt * (this.warp || 1));
    if (this.pad) { const g = this.pad.group; g.position.y = -this.alt * 1000; const o = 1 - T.MathUtils.smoothstep(this.alt, .9, 3.4); this.pad.u.op.value = o; g.visible = o > .001; this.hemi.intensity = .25 + .35 * this.air; }
    const sm = this.smoke, off = sm.u.off.value; off.y = -this.alt * 1000; const y0 = this.alt * 1000; this.vc = this.py0 === undefined || dt <= 0 ? 0 : (y0 - this.py0) / dt; this.py0 = y0; sm.u.fire.value.set(0, -6, 0, pw > .05 ? (this.fr || 30) * (this.alt > .4 ? .3 : 1) : 0);
    if (pw > .12 && this.alt < .16 && this.pad) { this.em = (this.em || 0) + dt * 46 * pw; const k = this.ss || 1; while (this.em > 1) { this.em--; const v = this.pad.vents[Math.random() * this.pad.vents.length | 0], a = Math.random() * 6.28, j = 5 * k; sm.emit(v[0] + Math.cos(a) * j, v[1], v[2] + Math.sin(a) * j, v[3] + (Math.random() - .5) * 16 * k + Math.sign(Math.random() - .5) * 7 * k, v[4] + Math.random() * 5 * k, v[5] * (.6 + .8 * Math.random()) + (Math.random() - .5) * 10 * k, (3.0 + Math.random() * 2.6) * k, 4.5 + Math.random() * 3.5, .62, 3.4 * k, .9 + Math.random() * .15); } }
    else if (pw > .12 && this.alt < 14) { this.em = (this.em || 0) + dt * 60 * pw * (1 - this.alt / 14); const k = (this.ss || 1) * .8, L = this.tail || 26, vc = this.vc || 0, q = _v.set(0, -1, 0).applyQuaternion(this.stack.quaternion); while (this.em > 1) { this.em--; const u = L * (.7 + Math.random() * .5), v = 46 * k; sm.emit(q.x * u + (Math.random() - .5) * 2.4 * k, y0 + q.y * u, q.z * u + (Math.random() - .5) * 2.4 * k, q.x * v + (Math.random() - .5) * 5, vc * .96 + q.y * v, q.z * v + (Math.random() - .5) * 5, 2.2 * k, 2.6, .5 * (1 - this.alt / 14), 5.4 * k); } }
    // clouds rushing past
    if (this.pad && this.alt > .7 && this.alt < 5.5) { this.cl = (this.cl || 0) + dt * 34; const h = this.lsize || 30; while (this.cl > 1) { this.cl--; const a = Math.random() * 6.28, r = h * (1.1 + Math.random() * 2.6); sm.emit(Math.cos(a) * r, y0 + h * (1.8 + Math.random() * 2), Math.sin(a) * r, 0, (this.vc || 0) * .9 - h * 1.4, 0, h * (.7 + Math.random() * .8), 3.4, .42, h * .06, 1.5); } }
    sm.update(dt, this.ncam); this.pad && this.ventK && 0;
  }
  /** black for a moment while the scene changes */
  async countdown(n = 10) { for (let i = n; i > 0; i--) { if (this.skip) break; ui.count(i); S.beep(i > 3 ? 660 : 880, .12, .12); const t = this.t; await this.say('n' + i, { quiet: true, fast: true }); await this.wait(Math.max(0, 1.0 - (this.t - t))); if (i === 3) this.thrust(.35); } ui.uncount(); }
}
