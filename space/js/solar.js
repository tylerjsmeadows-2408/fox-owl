// The main place: the whole solar system.
import * as T from 'three';
import { view, model, grade, clock, shared, NOISE, R } from './gl.js';
import { PLANETS, MOONS, SUN, CERES, byId, moonsOf, kepler, meanNow, MOONCOUNT } from './data.js';
import { World, Sun, SUNLIGHT } from './worlds.js';
import { makeStars, makeBelt, Comet, glowTex } from './sky.js';
import { Rig } from './rig.js';
import { Sheet } from './sheet.js';
// how much bigger each world is drawn in the wide view, so small fingers can find it
const BIG = { mercury: 2.1, venus: 1.75, earth: 1.75, mars: 1.95, jupiter: 1.15, saturn: 1.12, uranus: 1.35, neptune: 1.35, pluto: 2.4, ceres: 2.2 };
// the side worth seeing first: Africa and Europe, the Great Red Spot, the big canyon, the heart
const FACE = { earth: 28, jupiter: -40, mars: -75, pluto: 168, neptune: 15, mercury: -30, venus: 0 };
const TAU = Math.PI * 2, V3 = T.Vector3, tmp = new V3(), tmp2 = new V3(), tmp3 = new V3();

const lineVS = `attribute vec3 nxt;attribute vec2 s;uniform float w,aspect,h;varying float vU;varying float vS;void main(){mat4 m=projectionMatrix*modelViewMatrix;vec4 a=m*vec4(position,1.),b=m*vec4(nxt,1.);vec2 d=(b.xy/max(b.w,.001)-a.xy/max(a.w,.001))*vec2(aspect,1.);d=length(d)>1e-6?normalize(d):vec2(1.,0.);vec2 n=vec2(-d.y/aspect,d.x);a.xy+=n*s.y*w/h*a.w;vU=s.x;vS=s.y;gl_Position=a;}`;
const lineFS = `varying float vU;varying float vS;uniform vec3 col;uniform float u0,k,trail,gap;void main(){float d=fract(u0-vU);float a=mix(.16,mix(.95,.10,pow(d,.55)),trail);float e=1.-abs(vS);a*=smoothstep(gap*.75,gap*1.5+1e-5,min(d,1.-d));gl_FragColor=vec4(col*a*k*smoothstep(0.,.7,e),1.);}`;
/** a glowing line that keeps its width on screen */
export function ribbon(pts, color, w = 2.6, trail = 1) {
  const n = pts.length - 1, p = [], q = [], s = [], ix = [];
  for (let i = 0; i <= n; i++) { const a = pts[i], b = i < n ? pts[i + 1] : a.clone().multiplyScalar(2).sub(pts[i - 1]); for (const e of [-1, 1]) { p.push(a.x, a.y, a.z); q.push(b.x, b.y, b.z); s.push(i / n, e); } if (i < n) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('nxt', new T.Float32BufferAttribute(q, 3)); g.setAttribute('s', new T.Float32BufferAttribute(s, 2)); g.setIndex(ix);
  const m = new T.ShaderMaterial({ vertexShader: lineVS, fragmentShader: lineFS, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { col: { value: new T.Color(color) }, w: { value: w }, aspect: { value: 1 }, h: { value: 800 }, u0: { value: 0 }, k: { value: 1 }, trail: { value: trail }, gap: { value: 0 } } });
  m.onBeforeRender = () => { m.uniforms.aspect.value = view.aspect; m.uniforms.h.value = view.h / Math.max(view.px, .5); };
  const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 1; return o;
}

export class Solar {
  constructor() {
    this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(40, 1, .05, 3000); this.rig = new Rig(this.camera);
    this.sunPos = { value: new V3() }; this.time = 0; this.speed = 1; this.tspeed = 1; this.boost = 1; this.at = null; this.worlds = {}; this.spread = 0; this.line = 0; this.wide = 1; this.modes = {};
    this.stars = makeStars(); this.scene.add(this.stars);
    this.sun = new Sun(SUN); this.scene.add(this.sun.group); this.worlds.sun = this.sun; this.sun.wpos = new V3();
    this.lines = new T.Group(); this.scene.add(this.lines);
    for (const def of [...PLANETS, CERES]) {
      const w = new World(def, { sunPos: this.sunPos }); w.M0 = meanNow(def); w.n = TAU / (30 * Math.pow(def.yr, .65)); w.wpos = new V3(); w.off = new V3(); w.pos0 = new V3(); w.a = def.a; w.far = 1; w.s = 1;
      this.worlds[def.id] = w; this.scene.add(w.group); if (!def.small || def.id === 'pluto') w.mid();
      const pts = []; for (let i = 0; i <= 220; i++) pts.push(kepler(def, i / 220 * TAU, new V3()));
      w.line = ribbon(pts, def.col, def.id === 'ceres' ? 1.6 : 2.8); this.lines.add(w.line); w.moons = [];
    }
    for (const def of MOONS) {
      const p = this.worlds[def.of], w = new World(def, { sunPos: this.sunPos }); w.parent = p; w.wpos = new V3(); w.a = def.at * p.r;
      w.pivot = new T.Group(); w.pivot.rotation.set((def.inc || 0) * Math.PI / 180, Math.random() * TAU, 0, 'YXZ'); (def.ecl ? p.group : p.tilt).add(w.pivot); w.pivot.add(w.group);
      w.th = Math.random() * TAU; w.n = TAU / (14 * Math.pow(Math.abs(def.days), .45)) * Math.sign(def.days); w.twist = 0;
      const e = def.ecc || 0, pts = []; for (let i = 0; i <= 120; i++) { const a = i / 120 * TAU; pts.push(new V3((Math.cos(a) - e) * w.a, 0, -Math.sin(a) * Math.sqrt(1 - e * e) * w.a)); }
      w.line = ribbon(pts, '#9fb4d8', 1.7, .8); w.line.visible = false; w.pivot.add(w.line);
      this.worlds[def.id] = w; p.moons.push(w);
    }
    for (const id of Object.keys(MOONCOUNT)) { const w = this.worlds[id], n = MOONCOUNT[id] - w.moons.length; if (n > 0) w.specks = specks(w, n); }
    // the big moons cast shadows on their planet, and the planet on its moons
    for (const p of PLANETS) { const w = this.worlds[p.id]; w.casters = [...w.moons].sort((a, b) => b.r / b.a - a.r / a.a).slice(0, 4); }
    this.belt = makeBelt(29.6, 34.6, 760, .085, { dust: 2600, w: .021, thick: 1.1 }); this.scene.add(this.belt);
    this.kuiper = makeBelt(99, 130, 260, .2, { dust: 2200, w: .0035, thick: 5, dustCol: 'vec3(.45,.55,.72)' }); this.scene.add(this.kuiper);
    this.comet = new Comet(); this.scene.add(this.comet.group); this.comet.wpos = this.comet.pos; this.worlds.comet = this.comet;
    // light for spacecraft
    this.key = new T.DirectionalLight(0xfff3e2, 3.4); this.scene.add(this.key, this.key.target); this.fill = new T.HemisphereLight(0x9fc0ff, 0x223, .35); this.scene.add(this.fill);
    this.craft = {}; this.halo = {};
    this.rig.focus = () => this.origin; this.origin = new V3();
    this.rig.yaw = this.rig.tyaw = .55; this.rig.pitch = this.rig.tpitch = .5; this.rig.dist = this.rig.tdist = 150; this.rig.max = 330; this.rig.min = 12;
    this.advance(0); this.listeners = {};
  }
  emit(n, ...a) { this.listeners[n]?.(...a); }
  home(time = 2.4) {
    const last = this.at; this.leave(); this.at = null; this.tspeed = 1; this.rig.drift = .018;
    const v = this.homeView(); this.rig.fly({ focus: () => this.origin, dist: v.dist, pitch: v.pitch, yaw: last ? this.rig.yaw : .55, time, hop: .05, min: 10, max: 330, lift: v.lift });
    this.emit('focus', null);
  }
  homeView() { const wide = view.aspect; return { dist: 150 * Math.max(1, 1.5 / wide), pitch: .50, lift: .03 }; }
  leave() {
    const w = this.worlds[this.at]; if (!w) return; w.detail?.(false);
    const p = w.parent || w; if (p.specks) p.specks.visible = false;
    for (const m of p.moons || []) m.line.visible = false;
    for (const k in this.craft) this.craft[k].want = false;
  }
  /** fly to a world and stay with it */
  visit(id, o = {}) {
    const w = this.worlds[id]; if (!w || (this.at === id && !o.again)) return;
    const prev = this.at; this.leave(); this.at = id; this.tspeed = .10; this.rig.drift = 0;
    w.detail?.(true); const p = w.parent || w;
    for (const m of p.moons || []) { m.line.visible = true; m.mid(); }
    if (p.specks) p.specks.visible = true;
    const r = w.r, isSun = id === 'sun', sun = tmp.copy(w.wpos).negate().normalize();
    let yaw, pitch = .22, dist = r * (w.def.rings ? 7.4 : isSun ? 3.6 : w.def.moon ? 4.3 : 4.6);
    if (view.aspect < 1) dist *= 1.25 / view.aspect;
    if (isSun) { yaw = this.rig.yaw; pitch = .1; }
    else if (w.parent) { const away = tmp2.copy(w.wpos).sub(w.parent.wpos).normalize(); const d = sun.clone().multiplyScalar(1.05).addScaledVector(away, id === 'moon' ? -1.3 : .95); if (d.length() < .35) d.copy(sun).addScaledVector(tmp3.set(-sun.z, 0, sun.x), .5); d.normalize(); yaw = Math.atan2(d.x, d.z) + .38; pitch = Math.max(-.2, Math.min(.5, Math.asin(d.y) * .5 + .12)); }
    else yaw = Math.atan2(sun.x, sun.z) - (w.def.rings ? .62 : .72);
    if (id === 'saturn') pitch = .34; if (id === 'uranus') pitch = .16;
    const far = Math.min(1, w.wpos.distanceTo(this.rig.target) / 60);
    const time = o.time ?? (prev && (this.worlds[prev]?.parent === p || w.parent === this.worlds[prev]) ? 1.7 : 2 + far * .9);
    if (FACE[id] !== undefined) this.face(w, FACE[id], yaw, pitch, time);
    this.emit('focus', id); this.bring(id);
    return this.rig.fly({ focus: () => w.wpos, yaw, pitch, dist, time, hop: .12 + far * .3, min: r * (isSun ? 1.7 : 1.55), max: isSun ? 60 : Math.max(r * 26, (w.a || 0) * .0 + 14), lift: .03 });
  }
  /** turn a world so that this longitude looks at the camera */
  face(w, lon, yaw = this.rig.yaw, pitch = this.rig.pitch, lead = 0) {
    const d = tmp.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).applyQuaternion(w.tilt.getWorldQuaternion(new T.Quaternion()).invert());
    const want = Math.atan2(-d.z, d.x) - lon * Math.PI / 180 - w.rate * lead; w.swing = ((want - w.angle + Math.PI) % TAU + TAU) % TAU - Math.PI;
  }
  /** spacecraft that belong to a place */
  bring(id) {
    const list = { earth: ['iss'], jupiter: ['juno'], saturn: ['cassini'], neptune: ['voyager'], uranus: ['voyager'], pluto: ['newhorizons'] }[byId[id]?.of || id] || [];
    for (const k of list) {
      const c = this.craft[k] ||= { obj: null, want: true }; c.want = true; c.of = byId[id]?.of || id;
      if (!c.obj && !c.loading) { c.loading = true; model(k).then(m => { const o = c.obj = new T.Group(), inner = m.clone(); const b = new T.Box3().setFromObject(inner), s = b.getSize(new V3()), ce = b.getCenter(new V3()); inner.position.sub(ce); const wrapG = new T.Group(); wrapG.add(inner); wrapG.scale.setScalar(1 / Math.max(s.x, s.y, s.z)); o.add(wrapG); o.traverse(q => { if (q.isMesh) { q.material = q.material.clone(); q.material.envMapIntensity = .5; } }); o.visible = false; this.scene.add(o); }).catch(() => {}); }
    }
  }
  advance(dt) {
    const t = this.time += dt * this.speed * this.boost, k = this.spread, ln = this.line;
    for (const id in this.worlds) {
      const w = this.worlds[id]; if (!w.M0 && w.M0 !== 0) continue; const d = w.def;
      w.a = k > 0 ? Math.exp(Math.log(d.a) + (Math.log(d.au * 34) - Math.log(d.a)) * k) : d.a;
      const M = w.M0 + w.n * t; kepler(d, M, w.pos0).multiplyScalar(w.a); w.wpos.copy(w.pos0);
      const near = !this.at || this.at === id || this.worlds[this.at].parent === w; w.far += ((near ? 1 : .42) - w.far) * Math.min(1, dt * 2.4); // seen from another world, the rest look far away
      let s = (1 + ((BIG[id] || 1) - 1) * this.wide) * w.far; if (ln > 0 && w.slot) { w.wpos.lerp(w.slot.p, ln); s = s + (w.slot.s - s) * ln; }
      w.group.scale.setScalar(s); w.s = s; if (w.u.rad) w.u.rad.value = w.r * s; if (w.rings) w.rings.material.uniforms.r.value = w.r * s;
      w.group.position.copy(w.wpos); w.line.scale.setScalar(w.a); w.line.material.uniforms.u0.value = (M / TAU % 1 + 1) % 1; w.line.material.uniforms.gap.value = w.r * w.s * 1.15 / w.a / TAU;
      w.update(dt);
      for (const m of w.moons) {
        m.th += m.n * dt * (this.at ? (this.at === id || this.worlds[this.at].parent === w ? .55 : .3) : .8) * this.boost;
        const e = m.def.ecc || 0; let E = m.th; if (e) for (let i = 0; i < 5; i++) E -= (E - e * Math.sin(E) - m.th) / (1 - e * Math.cos(E));
        m.group.position.set((Math.cos(E) - e) * m.a, 0, -Math.sin(E) * Math.sqrt(1 - e * e) * m.a);
        m.angle = E + Math.PI * (1 + (m.def.turn || 0)); m.rate = 0; m.twist += (m.push || 0) * dt; const push = m.push; m.push = 0; m.angle += m.twist; m.update(dt); m.push = push ? push * Math.exp(-dt * .9) : 0;
        m.line.material.uniforms.u0.value = (m.th / TAU % 1 + 1) % 1; m.line.material.uniforms.gap.value = m.r * 1.3 / m.a / TAU; m.line.material.uniforms.k.value = this.at === m.def.id ? .25 : m.def.inc > 3 ? .45 : .8; m.group.getWorldPosition(m.wpos);
      }
      const oc = w.u.occ.value; for (let i = 0; i < 4; i++) { const c = w.casters?.[i]; if (c) oc[i].set(c.wpos.x, c.wpos.y, c.wpos.z, c.r); }
      for (const m of w.moons) m.u.occ.value[0].set(w.wpos.x, w.wpos.y, w.wpos.z, w.r * s);
      if (w.specks) w.specks.userData.update(dt);
    }
  }
  update(dt) {
    this.speed += (this.tspeed - this.speed) * Math.min(1, dt * 2.2);
    { const x = Math.max(0, Math.min(1, (this.rig.dist - 45) / 75)); this.wide = x * x * (3 - 2 * x); }
    this.advance(dt); this.sun.update(dt); this.comet.update(dt * this.speed * this.boost);
    for (const k in this.modes) this.modes[k](dt);
    this.bendIt();
    this.rig.update(dt);
    const c = this.camera, d = this.rig.dist; const near = Math.max(.004, d * .02), far = Math.max(420, d * 4 + 400); if (Math.abs(c.near - near) / near > .1 || Math.abs(c.far - far) / far > .1) { c.near = near; c.far = far; c.updateProjectionMatrix(); }
    // hide what is too small to see
    const f = 1 / Math.tan(c.fov * Math.PI / 360) * view.h / 2, atP = this.at && (this.worlds[this.at].parent || this.worlds[this.at]);
    for (const id in this.worlds) { const w = this.worlds[id]; if (!w.group || id === 'sun' || id === 'comet') continue; const px = w.r * f / Math.max(.01, w.wpos.distanceTo(c.position)); if (w.parent) w.group.visible = px > .8 && !this.line && this.spread < .3; w.px = px; }
    const vis = this.at ? .42 : 1; this.lk = (this.lk ?? 1) + (vis - (this.lk ?? 1)) * Math.min(1, dt * 3);
    for (const id in this.worlds) { const w = this.worlds[id]; if (w.line && !w.parent) { w.line.material.uniforms.k.value = this.lk * (1 - this.line) * (1 - (this.bend || 0) * .75) * (atP === w ? .25 : 1) * (id === 'ceres' ? .45 : 1); w.line.visible = this.line < .98; } }
    this.crafts(dt);
    this.views();
    const bd = this.at && this.at !== 'sun' && this.at !== 'ceres' ? .16 : 1, bu = this.belt.userData.u.dim; bu.value += (bd * (1 - this.line) - bu.value) * Math.min(1, dt * 3); this.kuiper.userData.u.dim.value = bu.value; this.belt.visible = bu.value > .02;
    if (this.at && this.at !== 'sun') { const w = this.worlds[this.at].wpos; this.key.position.copy(w).addScaledVector(tmp.copy(w).normalize(), -10); this.key.target.position.copy(w); }
  }
  crafts(dt) {
    for (const k in this.craft) {
      const c = this.craft[k], o = c.obj; if (!o) continue; o.visible = c.want && !this.line; if (!o.visible) continue;
      const w = this.worlds[c.of], t = this.ct = (this.ct || 0) + dt, iss = k === 'iss';
      const a = t * (iss ? .23 : .075) + (iss ? 1 : 2.2), rr = w.r * (iss ? 1.36 : w.def.rings ? 2.75 : 1.75), inc = iss ? .9 : .28;
      const p = tmp.set(Math.cos(a) * rr, Math.sin(a) * Math.sin(inc) * rr, -Math.sin(a) * Math.cos(inc) * rr), v = tmp2.set(-Math.sin(a), Math.cos(a) * Math.sin(inc), -Math.cos(a) * Math.cos(inc));
      o.position.copy(p).add(w.wpos); o.scale.setScalar(iss ? .22 : w.r * .15);
      tmp3.copy(p).normalize(); o.up.copy(tmp3); o.lookAt(tmp.copy(o.position).add(v)); if (!iss) o.rotateY(t * .06);
      c.wpos = o.position; c.r = iss ? .09 : w.r * .06;
    }
  }
  // ---- special views -------------------------------------------------------------------
  ramp(key, to, time) { return new Promise(done => { const from = this[key]; let t = 0; this.modes[key] = dt => { t += dt / time; const e = t >= 1 ? 1 : t * t * (3 - 2 * t); this[key] = from + (to - from) * e; if (t >= 1) { delete this.modes[key]; done(); } }; }); }
  /** gravity glasses: the planets roll round in the dip the Sun makes */
  setGlasses(on) {
    if (!this.sheet) { this.sheet = new Sheet({ size: 420, seg: 170, cell: 6, fade: 150, deep: 22 }); this.scene.add(this.sheet.mesh); this.bend = 0; }
    this.glasses = on; this.ramp('bend', on ? 1 : 0, on ? 2.2 : 1.2); if (on && !this.at) this.rig.fly({ pitch: .40, dist: this.homeView().dist * .84, time: 2.2, hop: 0, lift: -.02 }); else if (!this.at) { const v = this.homeView(); this.rig.fly({ pitch: v.pitch, dist: v.dist, time: 1.6, hop: 0, lift: v.lift }); }
  }
  bendIt() {
    if (!this.sheet) return; const k = this.bend, sh = this.sheet; sh.mesh.visible = k > .002; if (!sh.mesh.visible) { this.sun.group.position.y = 0; this.sun.wpos.y = 0; this.sunPos.value.y = 0; return; }
    sh.k = k; sh.u.alpha.value = k; const W = this._w ||= [{ x: 0, z: 0, m: 150, s: 7.5 }, ...PLANETS.map(p => ({ x: 0, z: 0, m: MASS[p.id], s: Math.max(1.1, p.r * 1.25), id: p.id }))]; for (const a of W) if (a.id) { const q = this.worlds[a.id]; a.x = q.pos0.x; a.z = q.pos0.z; a.s = Math.max(1.1, q.r * q.s * 1.1); } sh.set(W);
    for (const a of W) if (a.id) { const q = this.worlds[a.id]; q.wpos.y = q.wpos.y * (1 - k) + k * (sh.height(a.x, a.z) / Math.max(k, .01) + q.r * q.s * .92); q.group.position.y = q.wpos.y; q.line.material.uniforms.k.value *= 1 - k; }
    const y = k * (sh.height(0, 0) / Math.max(k, .01) + SUN.r * .95); this.sun.group.position.y = y; this.sun.wpos.y = y; this.sunPos.value.y = y; const cw = this.worlds.ceres; cw.wpos.y = cw.wpos.y * (1 - k) + k * (sh.height(cw.pos0.x, cw.pos0.z) / Math.max(k, .01) + .3); cw.group.position.y = cw.wpos.y;
  }
  /** how far apart they really are */
  async setFar(on) {
    this.farOn = on; if (on) { this.tspeed = .4; const v = this.rig; v.fly({ dist: 1700, pitch: .62, time: 7, hop: 0, max: 2600, lift: 0 }); this.marks(true); await this.ramp('spread', 1, 6.5); }
    else { this.tspeed = 1; const v = this.homeView(); this.rig.fly({ dist: v.dist, pitch: v.pitch, time: 4, hop: 0, max: 330, lift: v.lift }); await this.ramp('spread', 0, 3.6); this.marks(false); }
  }
  /** little beacons so distant worlds can still be found */
  marks(on) {
    if (!this.marksG) { this.marksG = new T.Group(); this.scene.add(this.marksG); for (const p of [SUN, ...PLANETS]) { const s = new T.Sprite(new T.SpriteMaterial({ map: haloTex(), color: new T.Color(p.col), transparent: true, depthTest: false, depthWrite: false, sizeAttenuation: false })); s.scale.setScalar(.034); s.userData.id = p.id; this.marksG.add(s); } }
    this.marksG.visible = on;
  }
  /** all of them side by side at their true sizes */
  async setSizes(on) {
    this.sizesOn = on;
    if (on) {
      const E = .62, k = p => p.km / 6371 * E, gap = .75, list = PLANETS; let x = 0; const R0 = 695700 / 6371 * E; for (const p of list) { const w = this.worlds[p.id], r = k(p), half = p.id === 'saturn' ? r * 2.3 : p.rings ? r * 2.05 : r; x += half + (p.id === 'mercury' ? 1.6 : gap + (r > 1 ? .5 : 0)); w.slot = { p: new V3(x, 0, 0), s: r / w.r }; x += half; }
      const width = x; this.lineW = width; const VW = (width + .3) / .80, mid = new V3(VW * .39, 0, 0); // the Sun's edge at the left, Pluto just clear of the buttons at the right
      this.lineS = R0 / SUN.r; this.rig.drift = 0;
      this.rig.fly({ focus: () => mid, yaw: 0, pitch: .06, dist: VW / 2 / (Math.tan(this.camera.fov * Math.PI / 360) * view.aspect), time: 3.2, hop: .1, min: 3, max: 80, lift: 0 });
      await this.ramp('line', 1, 3);
    } else { const v = this.homeView(); this.rig.drift = .018; this.rig.fly({ focus: () => this.origin, dist: v.dist, pitch: v.pitch, yaw: .55, time: 2.8, hop: 0, min: 10, max: 330, lift: v.lift }); await this.ramp('line', 0, 2.4); for (const p of PLANETS) this.worlds[p.id].slot = null; }
  }
  views() {
    const k = this.line, s = 1 + ((this.lineS || 1) - 1) * k; this.sun.group.scale.setScalar(s); this.sun.group.position.x = -(this.lineS || 1) * SUN.r * k; this.sun.wpos.x = this.sun.group.position.x; this.sun.corona.visible = k < .5;
    this.sunPos.value.x = k * -26; this.sunPos.value.z = k * 60; if (k) this.sunPos.value.y = k * 22;
    this.lines.visible = k < .98; this.belt.visible &&= k < .3; this.kuiper.visible = k < .3 && this.spread < .5; this.comet.group.visible = k < .02 && this.spread < .3;
    if (this.marksG?.visible) for (const m of this.marksG.children) { m.position.copy(this.worlds[m.userData.id].wpos); m.material.opacity = Math.max(0, Math.min(1, (6 - (this.worlds[m.userData.id].px ?? 0)) / 4)) * this.spread; }
  }
  /** what is under this finger? */
  pick(x, y, o = {}) {
    const c = this.camera, W = innerWidth, H = innerHeight, f = 1 / Math.tan(c.fov * Math.PI / 360) * H / 2; let best = null, bs = 1e9;
    const test = (id, pos, r, tol) => { tmp.copy(pos).applyMatrix4(c.matrixWorldInverse); if (tmp.z > -.01) return; const depth = -tmp.z, sx = W / 2 + tmp.x / depth * f, sy = H / 2 - tmp.y / depth * f, pr = r / depth * f, d = Math.hypot(sx - x, sy - y); if (d > pr + tol) return; const s = Math.max(0, d - pr * .5) + depth * .0005 - (id === this.at ? 0 : 6); if (s < bs) { bs = s; best = { id, sx, sy, pr, d }; } };
    const at = this.at && this.worlds[this.at], sys = at && (at.parent || at);
    for (const id in this.worlds) { const w = this.worlds[id]; if (id === 'comet') { test(id, w.wpos, .5, 34); continue; } if (w.parent) { if (w.parent !== sys || !w.group.visible) continue; test(id, w.wpos, w.r, 30); } else test(id, w.wpos, w.r * (w.group.scale.x || 1), at ? (w === at ? 4 : 18) : id === 'sun' ? 6 : 38); }
    for (const k in this.craft) { const q = this.craft[k]; if (q.obj?.visible) test('craft:' + k, q.wpos, q.r, 34); }
    return best;
  }
  /** where the ray under this finger meets a world, as a direction on its surface */
  hit(id, x, y) {
    const w = this.worlds[id]; ray(x, y, this.camera, tmp3); const o = tmp.copy(this.camera.position).sub(w.wpos), r = w.r * (w.group.scale.x || 1), b = o.dot(tmp3), q = b * b - o.lengthSq() + r * r; if (q < 0) return null;
    const p = o.addScaledVector(tmp3, -b - Math.sqrt(q)).divideScalar(r); w.spin.updateWorldMatrix(true, false); const n = p.clone(); const loc = p.clone().applyQuaternion(w.spin.getWorldQuaternion(new T.Quaternion()).invert()); loc.y /= w.def.flat || 1; loc.normalize(); return { dir: loc, world: n };
  }
  drag(p) { this.rig.drag(p.dx, p.dy); }
}
const MASS = { mercury: 1.2, venus: 3, earth: 3.4, mars: 2, jupiter: 15, saturn: 11, uranus: 6, neptune: 6.4, pluto: .8 };
let _halo; function haloTex() { if (_halo) return _halo; const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); g.strokeStyle = '#fff'; g.lineWidth = 6; g.shadowColor = '#fff'; g.shadowBlur = 10; g.beginPath(); g.arc(48, 48, 32, 0, 7); g.stroke(); return _halo = new T.CanvasTexture(c); }
export function ray(x, y, cam, out) { return out.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, .5).unproject(cam).sub(cam.position).normalize(); }

/** the hundreds of tiny moons, as specks */
function specks(w, n) {
  const P = new Float32Array(n * 3), A = new Float32Array(n * 4), B = new Float32Array(n * 2), big = n > 20;
  for (let i = 0; i < n; i++) { const far = Math.pow(Math.random(), .6); A.set([w.r * ((w.def.rings ? 3.2 : 2.6) + far * 6.4), (Math.random() < .55 ? Math.PI : 0) + (Math.random() - .5) * (.25 + far * 1.0), Math.random() * TAU, Math.random() * TAU], i * 4); B.set([.05 / Math.pow(1.5 + far * 4, 1.2), Math.random()], i * 2); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('a', new T.BufferAttribute(A, 4)); g.setAttribute('b', new T.BufferAttribute(B, 2));
  const u = { t: { value: 0 }, px: { value: 1 }, pop: { value: 0 } };
  const m = new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: `attribute vec4 a;attribute vec2 b;uniform float t,px,pop;varying float vB;void main(){float n=a.w+t*b.x*6.;vec3 p=vec3(cos(n),0.,-sin(n))*a.x;float c=cos(a.y),s=sin(a.y);p=vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c);c=cos(a.z);s=sin(a.z);p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_PointSize=(2.4+b.y*2.6)*px*(1.+pop*2.);vB=.45+b.y*.75+pop*1.5;}`, fragmentShader: 'varying float vB;void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;gl_FragColor=vec4(vec3(1.,.95,.86)*vB*(exp(-r*4.)),1.);}' });
  m.onBeforeRender = () => { u.px.value = view.h / 800; };
  const o = new T.Points(g, m); o.frustumCulled = false; o.visible = false; w.tilt.add(o); o.userData = { update(dt) { if (o.visible) { u.t.value += dt; u.pop.value *= Math.exp(-dt * .9); } }, u, n }; return o;
}
