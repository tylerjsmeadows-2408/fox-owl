// Bendy space: a glowing stretchy sheet. Heavy things make dips, marbles roll in and swirl round.
import * as T from 'three';
import { away } from './input.js';
import { grade, view, NOISE, shared } from './gl.js';
import { Sheet } from './sheet.js';
import { World, Sun } from './worlds.js';
import { byId, SUN } from './data.js';
import { makeStars, glowTex } from './sky.js';
import { ray } from './solar.js';
import { ui, btn, pic } from './ui.js';
import { say, stop, voice } from './voice.js';
import * as S from './sound.js';
import { prefs, save } from './grown.js';
const V3 = T.Vector3, tmp = new V3(), tmp2 = new V3(), g2 = { x: 0, z: 0 }, wait = s => new Promise(r => setTimeout(r, s * 1000));
// depth of the dip, its width, size of the ball, light it throws on the sheet
const KIND = {
  moon: { d: 1.5, s: 1.15, r: .62, c: '#8fa0c0' }, earth: { d: 3.2, s: 1.7, r: 1.05, c: '#3f8cff' }, saturn: { d: 4.8, s: 2.5, r: 1.5, c: '#d9b36a' }, jupiter: { d: 6.4, s: 3.0, r: 2.1, c: '#d99a62' },
  sun: { d: 10.5, s: 4.1, r: 2.9, c: '#ffae3a', lr: 13 }, hole: { d: 21, s: 2.6, r: 1.5, c: '#ff7a2a', lr: 7 },
};
const ORDER = ['moon', 'earth', 'saturn', 'jupiter', 'sun', 'hole'], G = 26, MAXM = 44, TR = 64;
const MCOL = ['#ff5a6e', '#ffb02e', '#5be08a', '#4fc3ff', '#b98cff', '#ff8ad8', '#fff2a8', '#6affea'].map(c => new T.Color(c));

export default class Bendy {
  constructor(go) {
    this.go = go; this.multi = true; this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(38, view.aspect, .1, 900); this.stars = makeStars(); this.stars.rotation.y = 1.4; this.scene.add(this.stars);
    this.sheet = new Sheet({ size: 150, seg: 210, cell: 1.6, fade: 62, deep: 11, ripple: 1.1, floor: -9.5 }); this.scene.add(this.sheet.mesh);
    this.sunPos = { value: new V3(-30, 46, 34) }; this.bodies = []; this.marbles = []; this.fingers = new Map(); this.t = 0; this.vi = 0; this.pop = [];
    this.cam = { p: .66, d: 41, tp: .66, td: 41, y: 0, look: new V3(0, -1, 1.5) }; this.makeMarbles(); this.makeTrails();
    this.col = 0; this.step = 0; this.idle = 0; this.fx = [];
  }
  enter() {
    Object.assign(grade, { exposure: 1, bloom: .7, tone: 0, vignette: .30, sat: 1 }); S.mood(.36); this.alive = true; this.returnTo = null;
    ui.show('home', 'act', 'tools'); this.tools(); this.tray(); this.fit(); this.guide();
  }
  exit() { this.alive = false; this.n = (this.n || 0) + 1; stop(); ui.nohand(); this.fingers.clear(); this.held = null; document.querySelector('#tools').innerHTML = this.oldTools; }
  fit() { const a = view.aspect; this.cam.td = 41 * Math.max(1, 1.5 / a); }
  tools() { const t = document.querySelector('#tools'); this.oldTools = t.innerHTML; t.innerHTML = btn('b_rain', '<svg class="i" viewBox="0 0 24 24"><g fill="#fff" stroke="none"><circle cx="6" cy="6" r="2.600"/><circle cx="14" cy="4.500" r="2"/><circle cx="18.500" cy="10" r="2.700"/><circle cx="10.500" cy="12" r="2.300"/><circle cx="5" cy="17.500" r="2.200"/><circle cx="15" cy="18.500" r="2.800"/></g></svg>', 'Marble rain') + btn('b_view', '<svg class="i" viewBox="0 0 24 24"><path d="M2.500 12S6 6 12 6s9.500 6 9.500 6-3.500 6-9.500 6-9.500-6-9.500-6z"/><circle cx="12" cy="12" r="2.600"/></svg>', 'Look from another side') + btn('b_clear', '<svg class="i" viewBox="0 0 24 24"><path d="M4 9c4-5 12-5 16 0M20 4v5h-5"/><path d="M20 15c-4 5-12 5-16 0M4 20v-5h5"/></svg>', 'Start again'); }
  tray() {
    ui.act(`<div id="tray">${ORDER.map(k => `<button class="r tk" data-k="${k}" aria-label="${k}">${k === 'hole' ? '<span class="bh"></span>' : pic(k)}</button>`).join('')}</div>`);
    for (const b of document.querySelectorAll('.tk')) { b.addEventListener('pointerdown', e => { e.preventDefault(); this.fromTray(b.dataset.k, e); }); b.addEventListener('click', e => e.stopPropagation()); b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') this.auto(b.dataset.k); }); }
    this.trayState();
  }
  trayState() { for (const b of document.querySelectorAll('.tk')) b.classList.toggle('used', this.bodies.some(x => x.k === b.dataset.k)); }
  // ---- fingers ----
  plane(x, y, out = new V3(), h = 0) { ray(x, y, this.camera, tmp); const o = this.camera.position, t = (h - o.y) / tmp.y; return out.copy(o).addScaledVector(tmp, t > 0 ? Math.min(t, 140) : 140); }
  /** where a finger touches the bent sheet */
  ground(x, y) { const p = this.plane(x, y); for (let i = 0; i < 5; i++) { const h = this.sheet.height(p.x, p.z); this.plane(x, y, p, Math.max(-9, h * .85)); } p.x = Math.max(-34, Math.min(34, p.x)); p.z = Math.max(-26, Math.min(17, p.z)); return p; }
  fromTray(k, e) {
    S.unlock?.(); S.click(); this.idle = 0; ui.nohand(); let b = this.bodies.find(x => x.k === k); const id = e.pointerId, sx = e.clientX, sy = e.clientY; let moved = false;
    const mv = q => { if (q.pointerId !== id) return; if (!moved && Math.hypot(q.clientX - sx, q.clientY - sy) < 14) return; if (!moved) { moved = true; if (!b) b = this.add(k, 0, 0, true); this.grab(b, id); S.bubble(320); } this.carry(b, q.clientX, q.clientY - innerHeight * .06); };
    const up = q => { if (q.pointerId !== id) return; removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (!this.alive) return; if (moved) { if (q.clientY > innerHeight * .90) this.remove(b); else this.drop(b); } else this.auto(k); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }
  /** a tap on the tray: the thing finds its own good place */
  auto(k) {
    const old = this.bodies.find(x => x.k === k); if (old) { this.sheet.ripple(old.x, old.z, .8); S.boing(200 - KIND[k].d * 5, .4); old.hop = 1; return; }
    const sun = this.bodies.find(x => x.k === 'sun'), ea = this.bodies.find(x => x.k === 'earth'); let x = 0, z = 0;
    if (k === 'sun') { if (this.bodies.some(b => b.k === 'hole')) x = 13; } else if (k === 'hole') { x = sun ? (sun.x > 0 ? sun.x - 19 : sun.x + 19) : 0; z = sun ? -4 : 0; } else if (k === 'moon' && ea) { x = ea.x + 3.4; z = ea.z; } else { const o = { moon: 7, earth: 9.5, saturn: 20, jupiter: 14.5 }[k], a = Math.random() * 6.28, c = sun || { x: 0, z: 0 }; x = c.x + Math.cos(a) * o; z = c.z + Math.sin(a) * o * .8; if (!sun && k !== 'moon') { x = (Math.random() - .5) * 18; z = (Math.random() - .5) * 8; } }
    const b = this.add(k, x, z); b.fall = 1; b.y1 = 16; if (k === 'moon' && ea) { b.near = ea; b.nx = x - ea.x; b.nz = z - ea.z; }
  }
  down(p) {
    this.idle = 0; ui.nohand(); const g = this.ground(p.x, p.y); let best = null, bd = 1e9;
    for (const b of this.bodies) { tmp2.set(b.x, b.y, b.z).project(this.camera); const sx = (tmp2.x * .5 + .5) * innerWidth, sy = (.5 - tmp2.y * .5) * innerHeight, pr = KIND[b.k].r / tmp2.set(b.x, b.y, b.z).distanceTo(this.camera.position) * innerHeight / (2 * Math.tan(this.camera.fov * Math.PI / 360)), d = Math.hypot(sx - p.x, sy - p.y); if (d < pr + 26 && d < bd) { bd = d; best = b; } }
    if (best) { this.grab(best, p.id); this.fingers.set(p.id, { b: best }); S.bubble(260); return; }
    const m = this.marble(g.x, g.z); m.held = p.id; this.fingers.set(p.id, { m, x: g.x, z: g.z, t: this.t }); S.bubble(520 + Math.random() * 200, .16);
  }
  move(p) {
    const f = this.fingers.get(p.id); if (!f) return; this.idle = 0; if (f.b) { this.carry(f.b, p.x, p.y); return; }
    const g = this.ground(p.x, p.y), m = f.m, dt = Math.max(.008, this.t - f.t || .016); const vx = (g.x - f.x) / dt, vz = (g.z - f.z) / dt; m.vx = m.vx * .55 + vx * .45; m.vz = m.vz * .55 + vz * .45; f.x = m.x = g.x; f.z = m.z = g.z; f.t = this.t;
  }
  up(p) {
    const f = this.fingers.get(p.id); if (!f) return; this.fingers.delete(p.id); if (f.b) { if (p.y > innerHeight * .90) { S.pop(); this.remove(f.b); } else this.drop(f.b); return; } const m = f.m; m.held = 0; const v = Math.hypot(m.vx, m.vz);
    if (p.far < 16 || v < 1.5 || this.t - f.t > .15) { m.vx = m.vz = 0; this.did('drop'); }
    else { // a push that will go round nicely: not too slow, not so fast that it flies off
      const c = this.main(m.x, m.z); if (c) { const dx = m.x - c.x, dz = m.z - c.z, r2 = dx * dx + dz * dz, s = KIND[c.k].s, vc = Math.sqrt(G * c.m * r2 / Math.pow(r2 + s * s, 1.5)), want = Math.max(.72 * vc, Math.min(1.22 * vc, v)); m.vx *= want / v; m.vz *= want / v; } else { const want = Math.min(16, v); m.vx *= want / v; m.vz *= want / v; }
      S.whoosh(.4, .10); this.did('push');
    }
  }
  pinch() {}
  tap() {}
  press(id) { if (id === 'b_rain') this.rain(); else if (id === 'b_view') this.look(); else if (id === 'b_clear') this.clear(); }
  look() { this.vi = (this.vi + 1) % 3; this.cam.tp = [.66, .20, 1.32][this.vi]; S.whoosh(.8, .16); }
  rain() { this.idle = 0; S.sparkle(6, 5); const c = this.bodies.find(b => b.k === 'sun') || this.bodies[0]; for (let i = 0; i < 16; i++) this.later(i * .07, () => { const a = Math.random() * 6.28, r = 6 + Math.random() * 15, x = (c?.x || 0) + Math.cos(a) * r, z = Math.max(-20, Math.min(14, (c?.z || 0) + Math.sin(a) * r * .8)), m = this.marble(x, z); m.y1 = 12 + Math.random() * 5; const q = this.main(x, z); if (q) { const dx = x - q.x, dz = z - q.z, R2 = dx * dx + dz * dz, s = KIND[q.k].s, v = Math.sqrt(G * q.m * R2 / Math.pow(R2 + s * s, 1.5)) * (.8 + Math.random() * .3), l = Math.sqrt(R2); m.wx = -dz / l * v; m.wz = dx / l * v; } }); this.did('push'); }
  clear() { S.boing(90, .6); this.sheet.ripple(0, 0, 3.2); for (const b of this.bodies) { b.gone = 1; b.vy = 14 + Math.random() * 6; b.gx = b.x * .5 + (Math.random() - .5) * 10; } for (const m of this.marbles) { m.vx = m.x * 1.6; m.vz = m.z * 1.6; m.hop = 9; m.life = Math.min(m.life, 1.3); } this.idle = 0; }
  later(s, fn) { let t = 0; this.fx.push(dt => { t += dt; if (t < s) return true; fn(); return false; }); }
  // ---- heavy things ----
  add(k, x, z, held) {
    const q = KIND[k], b = { k, x, z, y: 0, m: 0, tm: q.d * q.s, lift: held ? 1 : 0, c: new T.Color(q.c), g: new T.Group() };
    if (k === 'sun') { b.w = new Sun({ ...SUN, r: q.r }); b.g.add(b.w.group); } else if (k === 'hole') { b.w = hole(q.r); b.g.add(b.w.group); }
    else { b.w = new World({ ...byId[k], r: q.r, thin: null }, { sunPos: this.sunPos }); b.w.tilt.quaternion.setFromEuler(new T.Euler(k === 'saturn' ? .32 : .1, 0, k === 'saturn' ? -.42 : -.25)); b.w.mid(); b.w.u.amb.value = .16; b.w.rate = .5; b.g.add(b.w.group); }
    b.g.scale.setScalar(.01); this.scene.add(b.g); this.bodies.push(b); this.trayState(); return b;
  }
  grab(b, id) { b.held = id; b.par = null; }
  carry(b, x, y) { const g = this.ground(x, y); b.x += (g.x - b.x) * .6; b.z += (g.z - b.z) * .6; }
  drop(b) { b.held = 0; b.fall = 1; b.y1 = 2.2; }
  /** the ball lands: the sheet rings, and lighter things start to circle heavier ones */
  land(b) {
    const q = KIND[b.k]; S.boing(230 - q.d * 6.5, .5); S.boom(.22 + q.d * .02, 95 - q.d * 2); this.sheet.ripple(b.x, b.z, .5 + q.d * .11);
    for (const o of this.bodies) this.orbit(o); this.did('put_' + b.k);
  }
  orbit(b) {
    if (b.held || b.gone) return; const p = this.main(b.x, b.z, b); if (!p) { b.par = null; return; }
    const dx = b.x - p.x, dz = b.z - p.z, r = Math.hypot(dx, dz) || .01, min = KIND[p.k].r + KIND[b.k].r * (b.k === 'saturn' ? 2.4 : 1.2) + .7;
    if (b.par === p) return; b.par = p; b.a = Math.atan2(dz, dx); b.or = r; b.tr = Math.max(min, r); const s = KIND[p.k].s; b.om = Math.sqrt(G * p.tm * b.tr * b.tr / Math.pow(b.tr * b.tr + s * s, 1.5)) / b.tr * .82; b.spin = 0;
  }
  /** what pulls hardest here? */
  main(x, z, me) { let best = null, f = me ? .10 : .03; for (const b of this.bodies) { if (b === me || b.gone || b.held) continue; if (me && b.tm <= me.tm) continue; const dx = x - b.x, dz = z - b.z, s = KIND[b.k].s, R2 = dx * dx + dz * dz, a = b.tm * Math.sqrt(R2) / Math.pow(R2 + s * s, 1.5) * (me && b.k === 'earth' ? 2.6 : 1); if (a > f) { f = a; best = b; } } return best; }
  remove(b) { this.bodies = this.bodies.filter(x => x !== b); b.g.removeFromParent(); b.w.dispose?.(); for (const o of this.bodies) if (o.par === b) o.par = null; this.trayState(); }
  // ---- marbles ----
  marble(x, z) { if (this.marbles.length >= MAXM) this.marbles.shift(); const m = { x, z, y: 0, vx: 0, vz: 0, c: MCOL[this.col++ % MCOL.length], life: 75, r: .40 + Math.random() * .08, tr: [], q: new T.Quaternion(), rv: 0 }; this.marbles.push(m); return m; }
  makeMarbles() {
    const g = new T.SphereGeometry(1, 20, 14), m = new T.ShaderMaterial({ uniforms: { ...shared }, vertexShader: 'varying vec3 vN,vV,vO,vC;void main(){vO=position;vC=instanceColor;vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);vN=normalize(normalMatrix*mat3(instanceMatrix)*normal);vV=normalize(-p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader: `varying vec3 vN,vV,vO,vC;${NOISE}
void main(){vec3 N=normalize(vN),V=normalize(vV);float f=pow(1.-max(dot(N,V),0.),2.6);float sw=smoothstep(.42,.58,n3(vO*2.3+vec3(vO.y*2.,0.,3.)));vec3 c=mix(vC,mix(vC,vec3(1.),.62),sw)*(.42+.62*max(dot(N,normalize(vec3(-.4,.8,.5))),0.));vec3 r=reflect(-V,N);float s=pow(max(dot(r,normalize(vec3(-.4,.8,.45))),0.),60.)*3.2;float b=pow(max(dot(-N,normalize(vec3(-.2,.9,.2))),0.),2.)*.5;gl_FragColor=vec4(c+vC*b+vC*f*.9+vec3(1.)*s+vec3(.7,.85,1.)*f*.35,1.);}` });
    this.mm = new T.InstancedMesh(g, m, MAXM); this.mm.instanceColor = new T.InstancedBufferAttribute(new Float32Array(MAXM * 3), 3); this.mm.frustumCulled = false; this.mm.count = 0; this.scene.add(this.mm);
  }
  makeTrails() {
    const n = MAXM * TR * 2, g = new T.BufferGeometry(); this.tp = new Float32Array(n * 3); this.tc = new Float32Array(n * 4); const ix = []; for (let m = 0; m < MAXM; m++) for (let i = 0; i < TR - 1; i++) { const a = (m * TR + i) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setAttribute('position', new T.BufferAttribute(this.tp, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('c', new T.BufferAttribute(this.tc, 4).setUsage(T.DynamicDrawUsage)); g.setIndex(ix);
    this.trails = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'attribute vec4 c;varying vec4 vC;void main(){vC=c;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec4 vC;void main(){gl_FragColor=vec4(vC.rgb*vC.a,1.);}' })); this.trails.frustumCulled = false; this.trails.renderOrder = 1; this.scene.add(this.trails);
  }
  update(dt) {
    this.t += dt; const sh = this.sheet; this.fx = this.fx.filter(f => f(dt)); this.idle += dt;
    // heavy things
    for (const b of [...this.bodies]) {
      const q = KIND[b.k]; const want = b.held ? .45 : b.gone ? 0 : b.fall ? .0 : 1; b.m += (b.tm * want - b.m) * Math.min(1, dt * (want ? 9 : 14)); const gs = b.gs = Math.min(1, (b.gs || .01) + dt * 4); b.x0 = b.x; b.z0 = b.z;
      if (b.gone) { b.vy -= 22 * dt; b.y1 = (b.y1 || 0) + b.vy * dt; b.x += b.gx * dt; if (b.y1 < -3) { b.gs -= dt * 6; if (b.gs < .05) { this.remove(b); continue; } } }
      else if (b.fall) { if (b.near) { if (this.bodies.includes(b.near)) { b.x = b.near.x + b.nx; b.z = b.near.z + b.nz; } else b.near = null; } b.v1 = (b.v1 || 0) + 60 * dt; b.y1 -= b.v1 * dt; if (b.y1 <= 0) { b.y1 = 0; b.fall = 0; b.v1 = 0; b.sq = 1; this.land(b); } }
      else if (b.par && !b.held) { const p = b.par; if (!this.bodies.includes(p) || p.gone || p.held && !this.bodies.includes(p)) b.par = null; else { b.spin = Math.min(1, b.spin + dt * 1.2); b.or += (b.tr - b.or) * Math.min(1, dt * 1.5); if (p.k === 'hole') { b.tr -= dt * (.45 + 7 / Math.max(2, b.or)); b.om += dt * .10; if (b.or < 2.0) { this.eat(b, p); continue; } } b.a += b.om * b.spin * dt; b.x = p.x + Math.cos(b.a) * b.or; b.z = p.z + Math.sin(b.a) * b.or; } }
    }
    sh.set(this.bodies.map(b => { const q = KIND[b.k]; return b._w = Object.assign(b._w || {}, { x: b.x, z: b.z, m: b.m, s: q.s, c: b.c, lr: q.lr || q.s * 1.5, b }); }).concat(this.marbles.slice(-4).filter(m => m.held).map(m => ({ x: m.x, z: m.z, m: .5, s: .8 }))));
    for (const b of this.bodies) {
      const q = KIND[b.k], h = sh.height(b.x, b.z); b.sq = Math.max(0, (b.sq || 0) - dt * 2.2); b.hop = Math.max(0, (b.hop || 0) - dt * 1.6); const ly = b.held ? 1.3 : 0; b.lift = (b.lift || 0) + (ly - (b.lift || 0)) * Math.min(1, dt * 12);
      const wob = Math.sin(b.sq * 16) * b.sq * .16, base = b.k === 'hole' ? h + .55 : h + q.r * .93; b.y = base + b.lift + (b.y1 || 0) + Math.abs(Math.sin(b.hop * 9)) * b.hop * 2.2; b.g.position.set(b.x, b.y, b.z); const s = b.gs * (b.st || 1); b.g.scale.set(s * (1 + wob), s * (1 - wob), s * (1 + wob)); b.w.update(dt);
    }
    const bh = this.bodies.find(b => b.k === 'hole'); if (bh) sh.u.hole.value.set(bh.x, bh.z, bh.lift || bh.gone ? 0 : KIND.hole.r, Math.min(1, bh.m / bh.tm)); else sh.u.hole.value.w = 0;
    const sun = this.bodies.find(b => b.k === 'sun'); tmp.set(-30, 46, 34); if (sun) tmp.set(sun.x, sun.y + 6, sun.z + 4); this.sunPos.value.lerp(tmp, Math.min(1, dt * 3));
    // marbles
    let left = Math.min(.05, dt); const H = 1 / 120; while (left > 1e-5) { const h = Math.min(H, left); left -= h; for (const m of this.marbles) this.roll(m, h); }
    this.marbles = this.marbles.filter(m => !m.dead); this.draw(dt); sh.update(dt);
    // camera
    const c = this.cam, k = Math.min(1, dt * 2.4); c.p += (c.tp - c.p) * k; c.d += (c.td - c.d) * k; c.y = Math.sin(this.t * .13) * .06; const cp = Math.cos(c.p); this.camera.position.set(Math.sin(c.y) * cp * c.d, Math.sin(c.p) * c.d, Math.cos(c.y) * cp * c.d).add(c.look); this.camera.lookAt(c.look);
    if (this.idle > 11 && !voice.now && this.alive && !away()) { this.idle = -8; this.nudge(); }
  }
  roll(m, h) {
    if (m.held) { m.life = 75; return; } if (m.y1 > 0) { m.v1 = (m.v1 || 0) + 50 * h; m.y1 -= m.v1 * h; if (m.y1 <= 0) { m.y1 = 0; m.vx = m.wx || 0; m.vz = m.wz || 0; S.pluck(S.note(4 + (Math.random() * 8 | 0)), .06); } return; }
    if (m.hop) { m.y2 = (m.y2 || 0) + m.hop * h; m.hop -= 22 * h; if (m.y2 < 0) { m.y2 = 0; m.hop = 0; } }
    this.sheet.slope(m.x, m.z, g2); const f = Math.exp(-h * .022); m.vx = (m.vx - G * g2.x * h) * f; m.vz = (m.vz - G * g2.z * h) * f; m.x += m.vx * h; m.z += m.vz * h; m.life -= h; if (m.life <= 0 || m.x * m.x + m.z * m.z > 3000) { m.dead = 1; return; }
    let near = null, nd = 1e9; for (const b of this.bodies) { if (b.gone || b.fall) continue; const dx = m.x - b.x, dz = m.z - b.z, d = Math.hypot(dx, dz), q = KIND[b.k]; if (d < q.r * (b.k === 'hole' ? 1.0 : .82)) { this.plop(m, b); return; } if (d - q.r < nd) { nd = d - q.r; near = b; m._rv = (dx * (m.vx) + dz * (m.vz)) / d; } }
    // a chime each time it swings past its closest point: closer is higher
    if (near && nd < 11) { if (m.rv < -.6 && m._rv >= 0 && nd < 8) { S.pluck(S.note(Math.max(0, Math.round(12 - nd * 1.5))), Math.min(.16, .05 + Math.hypot(m.vx, m.vz) * .006)); m.fl = 1; } m.rv = m._rv; }
  }
  plop(m, b) { m.dead = 1; if (b.k === 'hole') { S.bubble(140, .3); this.flash(b, .9); } else { S.chime(S.note(6 + (Math.random() * 6 | 0)), .13); this.sheet.ripple(b.x, b.z, .30); if (b.w.u?.glow) { b.gl = 1; } this.flash(b, .5, m.c); } this.did('fell'); }
  flash(b, s, c) { const f = new T.Sprite(new T.SpriteMaterial({ map: glowTex(), color: c ? c.clone().multiplyScalar(2) : new T.Color(3, 1.6, .7), blending: T.AdditiveBlending, depthWrite: false, depthTest: false })); let t = 0; this.scene.add(f); this.fx.push(dt => { t += dt * 2.4; f.position.set(b.x, b.y, b.z); f.scale.setScalar(KIND[b.k].r * (2.4 + t * 3.5) * (s + .5)); f.material.opacity = Math.max(0, 1 - t) * s; if (t < 1) return true; f.removeFromParent(); return false; }); }
  eat(b, p) { S.whoosh(.9, .4, false); S.boom(.8, 50); this.sheet.ripple(p.x, p.z, 2.4); this.flash(p, 2); this.remove(b); this.did('eaten'); }
  draw(dt) {
    const mm = this.mm, M = this._m ||= new T.Matrix4(), P = this._p ||= new V3(), Z = this._z ||= new V3(), ax = this._a ||= new V3(), dq = this._q ||= new T.Quaternion(); let i = 0; const cam = this.camera.position;
    for (const m of this.marbles) {
      const h = this.sheet.height(m.x, m.z); m.y = h + m.r * .95 + (m.y1 || 0) + (m.y2 || 0) + (m.held ? .5 : 0); const sp = Math.hypot(m.vx, m.vz); if (sp > .01) { ax.set(m.vz / sp, 0, -m.vx / sp); dq.setFromAxisAngle(ax, sp * dt / m.r); m.q.premultiply(dq); }
      const s = m.r * Math.min(1, m.life / 1.2) * (m.held ? 1.25 : 1) * (1 + (m.fl || 0) * .35); m.fl = Math.max(0, (m.fl || 0) - dt * 4); M.compose(P.set(m.x, m.y, m.z), m.q, Z.setScalar(s)); mm.setMatrixAt(i, M); mm.instanceColor.setXYZ(i, m.c.r, m.c.g, m.c.b);
      if (!m.y1) { m.acc = (m.acc || 0) + dt; if (m.acc > .024 || !m.tr.length) { m.acc = 0; m.tr.unshift(m.x, h + .10, m.z); if (m.tr.length > TR * 3) m.tr.length = TR * 3; } else { m.tr[0] = m.x; m.tr[1] = h + .10; m.tr[2] = m.z; } }
      const n = m.tr.length / 3, tr = m.tr, fade = Math.min(1, m.life / 2);
      for (let j = 0; j < TR; j++) { const a = Math.min(j, n - 1) * 3, b = Math.min(j + 1, n - 1) * 3, o = (i * TR + j) * 2, dx = tr[a] - tr[b], dz = tr[a + 2] - tr[b + 2], l = Math.hypot(dx, dz) || 1, w = .24 * (1 - j / TR), nx = -dz / l * w, nz = dx / l * w, al = j >= n - 1 ? 0 : Math.pow(1 - j / TR, 1.6) * 1.15 * fade; this.tp.set([tr[a] + nx, tr[a + 1], tr[a + 2] + nz, tr[a] - nx, tr[a + 1], tr[a + 2] - nz], o * 3); this.tc.set([m.c.r, m.c.g, m.c.b, al, m.c.r, m.c.g, m.c.b, al], o * 4); }
      i++;
    }
    mm.count = i; mm.instanceMatrix.needsUpdate = true; mm.instanceColor.needsUpdate = true; const g = this.trails.geometry; g.setDrawRange(0, i * (TR - 1) * 6); g.attributes.position.needsUpdate = g.attributes.c.needsUpdate = true;
  }
  // ---- showing him how ----
  did(what) { this.done = { ...(this.done || {}), [what]: 1 }; const w = this.waiting; if (w && w.test(what)) { this.waiting = null; w.go(true); } if (what === 'eaten' && !this.toldEat) { this.toldEat = 1; say('b_eaten'); } }
  until(re, secs) { return new Promise(go => { this.waiting = { test: x => re.test(x), go }; setTimeout(() => { if (this.waiting?.go === go) { this.waiting = null; go(false); } }, secs * 1000); }); }
  sheetAt(x, z) { tmp2.set(x, this.sheet.height(x, z), z).project(this.camera); return [(tmp2.x * .5 + .5) * innerWidth, (.5 - tmp2.y * .5) * innerHeight]; }
  fromTo(k, x, z) { const b = document.querySelector(`.tk[data-k=${k}]`)?.getBoundingClientRect(); if (!b) return; const a = [b.left + b.width / 2, b.top + b.height / 2], c = this.sheetAt(x, z); ui.hand([a, [a[0] + (c[0] - a[0]) * .3, a[1] + (c[1] - a[1]) * .5], [a[0] + (c[0] - a[0]) * .75, a[1] + (c[1] - a[1]) * .85], c]); }
  async guide() {
    const my = this.n = (this.n || 0) + 1, ok = () => this.alive && this.n === my; await wait(.7); if (!ok()) return; const has = k => this.bodies.some(b => b.k === k);
    this.sheet.ripple(0, 0, 1.6); S.boing(140, .35); if (!await say('b_hello') || !ok()) return;
    if (!has('sun')) { this.fromTo('sun', 0, 0); await say('b_sun'); if (!ok()) return; await this.until(/put_/, 40); ui.nohand(); if (!ok()) return; await wait(.7); }
    if (has('sun') && ok()) await say('b_dip'); if (!ok()) return;
    this.done = {}; const p = this.sheetAt(11, 5); ui.hand('tap', p[0], p[1]); await say('b_drop'); if (!ok()) return; await this.until(/drop|push/, 25); ui.nohand(); if (!ok()) return; await wait(1.5); if (!ok()) return; await say('b_fell'); if (!ok()) return;
    this.done = {}; const a = this.sheetAt(12, 3), b = this.sheetAt(9, -6); ui.hand([a, [a[0] + 6, (a[1] + b[1]) / 2], b]); await say('b_push'); if (!ok()) return; await this.until(/push/, 25); ui.nohand(); if (!ok()) return; await wait(2); if (!ok()) return; await say('b_round'); if (!ok()) return;
    if (!has('earth')) { this.fromTo('earth', 9.5, 2); await say('b_earth'); if (!ok()) return; await this.until(/put_earth/, 25); ui.nohand(); if (!ok()) return; await wait(1.6); if (has('earth') && ok()) await say('b_earth2'); }
    if (!ok()) return; if (has('earth') && !has('moon')) { await wait(1); ui.handAt('.tk[data-k=moon]'); await say('b_moon'); if (!ok()) return; await this.until(/put_moon/, 20); ui.nohand(); if (!ok()) return; await wait(1.4); if (has('moon') && ok()) await say('b_moon2'); }
  }
  nudge() { if (this.waiting) return; const has = k => this.bodies.some(b => b.k === k), o = []; if (!has('hole')) o.push(['b_hole', '.tk[data-k=hole]']); o.push(['b_rain', '#b_rain']); o.push(['b_view', '#b_view']); if (!has('jupiter')) o.push(['b_jup', '.tk[data-k=jupiter]']); const [l, s] = o[(this.ng = (this.ng || 0) + 1) % o.length]; ui.handAt(s); say(l).then(() => setTimeout(() => ui.nohand(), 1000)); }
  relang() { say('b_hello'); }
}

/** a black hole: nothing gets out, not even light */
function hole(r) {
  const g = new T.Group(), core = new T.Mesh(new T.SphereGeometry(r, 40, 28), new T.MeshBasicMaterial({ color: 0x000000 })); core.renderOrder = 3; g.add(core);
  const disk = new T.Mesh(new T.RingGeometry(r * 1.25, r * 3.6, 120, 8), new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { ...shared, r: { value: r } }, vertexShader: 'varying vec2 vP;varying vec3 vW;void main(){vP=position.xy;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: `varying vec2 vP;varying vec3 vW;uniform float time,r;${NOISE}
void main(){float q=length(vP)/r;float a=atan(vP.y,vP.x);float sp=time*3.2/pow(q,1.5);vec2 c=vec2(cos(a+sp),sin(a+sp));float s=n3(vec3(c*4.+q*2.6,q*3.))*.6+n3(vec3(c*10.+q*5.,q*8.))*.4;float e=smoothstep(1.25,1.5,q)*pow(1.-smoothstep(1.4,3.6,q),1.5);float dop=1.+.75*sin(a+.6);vec3 k=mix(vec3(1.,.28,.05),vec3(1.,.88,.62),smoothstep(2.4,1.35,q));gl_FragColor=vec4(k*e*(.35+1.5*s*s)*dop*.8,1.);}` })); disk.rotation.x = -Math.PI / 2 + .16; disk.renderOrder = 4; g.add(disk);
  const halo = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { ...shared, r: { value: r } }, vertexShader: 'varying vec2 vP;uniform float r;void main(){vP=position.xy*3.4;float s=length(modelMatrix[0].xyz);vec4 m=viewMatrix*modelMatrix*vec4(0.,0.,0.,1.);m.xy+=position.xy*r*3.4*s;m.z+=r*1.02*s;gl_Position=projectionMatrix*m;}', fragmentShader: `varying vec2 vP;uniform float time;${NOISE}
void main(){float d=length(vP);float a=atan(vP.y,vP.x);float ring=exp(-pow((d-1.12)*13.,2.))*.85+exp(-pow((d-1.3)*6.,2.))*.12;float arch=exp(-pow((d-1.42-.05*sin(a))*7.,2.))*smoothstep(-.35,.7,vP.y)*.45;float dop=1.+.7*sin(a+2.2);float n=.75+.5*n3(vec3(cos(a+time)*3.,sin(a+time)*3.,d*3.));float gl=.04*exp(-max(d-1.,0.)*1.7)*step(1.,d);gl_FragColor=vec4((vec3(1.,.78,.5)*ring+vec3(1.,.5,.16)*arch)*dop*n+vec3(1.,.42,.12)*gl,1.);}` })); halo.renderOrder = 5; g.add(halo);
  return { group: g, update() {}, dispose() { disk.material.dispose(); halo.material.dispose(); } };
}
