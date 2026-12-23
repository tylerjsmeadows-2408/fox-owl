// What each world does when it is touched.
import * as T from 'three';
import { R, pass, screenMat, NOISE, shared, view, blackTex } from './gl.js';
import { glowTex } from './sky.js';
import * as S from './sound.js';
const V3 = T.Vector3, tmp = new V3(), tmp2 = new V3(), tmp3 = new V3(), Q = new T.Quaternion();

/** A small picture wrapped round a world that remembers where fingers have been:
 *  red/green = how far the clouds were pushed, blue = how much was rubbed. */
class Paint {
  constructor() {
    const mk = () => { const r = new T.WebGLRenderTarget(320, 160, { type: T.HalfFloatType, depthBuffer: false, generateMipmaps: false }); r.texture.wrapS = T.RepeatWrapping; return r; };
    this.a = mk(); this.b = mk(); this.live = 0; this.queue = [];
    this.m = screenMat(`varying vec2 vUv;uniform sampler2D t;uniform vec3 b0,b1;uniform float s,on,addB,push,dO,dB,adv,swirl;
vec3 dirOf(vec2 u){float lo=(u.x-.5)*6.2831853,la=(u.y-.5)*3.14159265;return vec3(cos(la)*cos(lo),sin(la),-cos(la)*sin(lo));}
void main(){vec2 px=vec2(1./320.,1./160.);vec2 u=vUv-vec2(adv,0.);vec4 c=texture2D(t,u);
vec4 n=(texture2D(t,u+vec2(px.x,0.))+texture2D(t,u-vec2(px.x,0.))+texture2D(t,u+vec2(0.,px.y))+texture2D(t,u-vec2(0.,px.y)))*.25;c=mix(c,n,.07);
c.rg*=dO;c.b=max(0.,c.b*dB-.0004);
if(on>.5){vec3 d=dirOf(vUv),ab=b1-b0;float h=clamp(dot(d-b0,ab)/max(dot(ab,ab),1e-7),0.,1.);vec3 o=d-b0-ab*h;float r=length(o);float k=exp(-r*r/(s*s));
vec3 E=normalize(vec3(d.z,1e-5,-d.x)),N=cross(d,E);vec3 sw=cross(d,o)/s*swirl;vec3 mv=ab*push+sw;
c.r-=k*dot(mv,E)/6.2831853;c.g-=k*dot(mv,N)/3.14159265;c.rg=clamp(c.rg,-.09,.09);c.b=min(1.,c.b+k*addB);}
gl_FragColor=c;}`, { t: { value: null }, b0: { value: new V3() }, b1: { value: new V3() }, s: { value: .2 }, on: { value: 0 }, addB: { value: 0 }, push: { value: 1 }, dO: { value: .99 }, dB: { value: .99 }, adv: { value: 0 }, swirl: { value: 0 } });
  }
  clear() { for (const r of [this.a, this.b]) { R.setRenderTarget(r); R.setClearColor(0, 0); R.clear(); } R.setClearColor(0, 1); R.setRenderTarget(null); this.live = 0; }
  brush(b0, b1, o) { this.queue.push({ b0: b0.clone(), b1: b1.clone(), s: .2, addB: .3, push: 1, swirl: 0, ...o }); this.live = 30; }
  get texture() { return this.a.texture; }
  update(dt, o) {
    if (this.live <= 0) return false; this.live -= dt; const u = this.m.uniforms, k = dt * 60;
    const go = () => { u.t.value = this.a.texture; pass(this.m, this.b);[this.a, this.b] = [this.b, this.a]; };
    u.dO.value = Math.pow(o.keepO, k); u.dB.value = Math.pow(o.keepB, k); u.adv.value = (o.adv || 0) * dt; const q = this.queue.splice(0, 6);
    if (!q.length) { u.on.value = 0; go(); }
    for (const b of q) { u.on.value = 1; u.b0.value.copy(b.b0); u.b1.value.copy(b.b1); u.s.value = b.s; u.addB.value = b.addB; u.push.value = b.push; u.swirl.value = b.swirl; go(); u.dO.value = u.dB.value = 1; u.adv.value = 0; }
    return true;
  }
}

/** specks thrown up from a point on a world and pulled back down */
export function plume(o) {
  const n = o.n || 500, P = new Float32Array(n * 3), A = new Float32Array(n * 4); for (let i = 0; i < n; i++) A.set([Math.random(), Math.random() * 6.283, Math.random(), Math.random()], i * 4);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('a', new T.BufferAttribute(A, 4));
  const up = o.dir.clone().normalize(), sx = new V3(0, 1, 0).cross(up); if (sx.lengthSq() < .001) sx.set(1, 0, 0); sx.normalize(); const sz = up.clone().cross(sx);
  const u = { t: { value: 0 }, life: { value: o.life || 1.6 }, stop: { value: o.time || 6 }, v: { value: o.v || .8 }, sp: { value: o.spread || .5 }, gr: { value: o.g || .9 }, up: { value: up }, sx: { value: sx }, sz: { value: sz }, c0: { value: new T.Color(o.c0 || '#ffffff') }, c1: { value: new T.Color(o.c1 || '#88bbff') }, size: { value: o.size || 5 }, px: { value: 1 }, once: { value: o.once ? 1 : 0 }, k: { value: o.k || 1 }, wind: { value: o.wind || new V3() }, base: { value: o.base || 1 } };
  const m = new T.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `attribute vec4 a;uniform float t,life,stop,v,sp,gr,size,px,once,base;uniform vec3 up,sx,sz,wind;varying float vA;varying float vH;void main(){float L=life*(.6+a.z*.8);float s=once>.5?t:t-a.x*L;float cyc=once>.5?0.:floor(s/L);float q=once>.5?s:s-cyc*L;float born=t-q;float on=step(0.,s)*step(born,stop)*step(q,L);float w=v*(.72+.5*a.w);float r=sp*sqrt(a.x*.999+.001)*(once>.5?1.:.35+.65*a.w);vec3 p=up*base+(up*w+(sx*cos(a.y)+sz*sin(a.y))*r)*q-up*.5*gr*q*q+wind*q*q;vH=q/L;vA=on*(1.-vH)*(.5+a.z*.5);vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=on<.5?0.:size*px*(.6+a.z*.8)*(1.+vH*1.3);}`,
    fragmentShader: 'varying float vA,vH;uniform vec3 c0,c1;uniform float k;void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;gl_FragColor=vec4(mix(c0,c1,vH)*vA*k*exp(-r*3.2),1.);}',
  });
  m.onBeforeRender = () => { u.px.value = view.h / 800; };
  const pts = new T.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 4; const end = (o.time || 6) + (o.life || 1.6) * 1.5;
  return { obj: pts, update(dt) { u.t.value += dt; if (u.t.value < end) return true; pts.removeFromParent(); g.dispose(); m.dispose(); return false; } };
}

/** curtains of northern and southern lights */
function crown(w) {
  const N = 160, p = [], q = [], ix = [];
  for (const s of [1, -1]) { const o = p.length / 3; for (let i = 0; i <= N; i++) for (const h of [0, 1]) { const a = i / N * 6.28319, la = (66 + 2.5 * Math.sin(a * 3 + s) + 1.5 * Math.sin(a * 7)) * Math.PI / 180, r = 1.004 + h * .13; p.push(Math.cos(la - h * .02) * Math.cos(a) * r, s * Math.sin(la) * r, Math.cos(la - h * .02) * Math.sin(a) * r); q.push(i / N, h); } for (let i = 0; i < N; i++) { const a = o + i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(q, 2)); g.setIndex(ix);
  const m = new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { ...shared, k: w.u.aurora }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 vUv;uniform float k,time;${NOISE}
void main(){float a=vUv.x*6.28319;vec2 c=vec2(cos(a),sin(a));float s=n3(vec3(c*22.,time*.5))*.6+n3(vec3(c*70.,time*1.1))*.4;float f=n3(vec3(c*4.,time*.25+3.));float h=vUv.y;float e=smoothstep(0.,.06,h)*pow(1.-h,1.6-s);gl_FragColor=vec4(mix(vec3(.10,1.,.42),vec3(.62,.20,1.),smoothstep(.25,.85,h))*e*(.25+1.9*s*s)*smoothstep(.22,.62,f)*k*1.7,1.);}` });
  const o = new T.Mesh(g, m); o.renderOrder = 4; w.spin.add(o); return o;
}

const SPIN_PER_PX = 1 / 260;
export class Tricks {
  constructor(solar) { this.s = solar; this.paint = null; this.on = null; this.fx = []; this.last = null; this.idx = 0; this.dec = {}; }
  world() { return this.s.at && this.s.at !== 'comet' ? this.s.worlds[this.s.at] : null; }
  /** get the rubbing picture ready for the world being visited */
  arrive(id) {
    const w = this.s.worlds[id]; if (this.on && this.on !== w && this.on.u?.paint) this.on.u.paint.value = blackTex;
    if (w?.u?.paint) { this.paint ||= new Paint(); this.paint.clear(); w.u.paint.value = this.paint.texture; this.on = w; } else this.on = null;
  }
  // ---- fingers ----
  down(p) {
    const w = this.world(); this.grab = null; if (!w || this.s.rig.fl || this.s.line || this.s.spread) return false;
    const h = this.s.hit(w.def.id, p.x, p.y);
    if (w.def.rings && !h) { const q = this.ringAt(w, p); if (q) { this.grab = { k: 'harp', w, q }; this.harp(w, q, 1); return true; } }
    if (w.def.rings && h) { const q = this.ringAt(w, p, true); if (q) { this.grab = { k: 'harp', w, q }; this.harp(w, q, 1); return true; } }
    if (!h) return false;
    const rub = w.def.rub || 'spin'; this.grab = { k: rub, w, dir: h.dir, id: p.id, dist: 0 }; return true;
  }
  move(p) {
    const g = this.grab; if (!g) return false; const w = g.w;
    if (g.k === 'harp') { const q = this.ringAt(w, p) || this.ringAt(w, p, true); if (q) { this.harp(w, q, 0, g.q); g.q = q; } return true; }
    if (g.k === 'spin') { const k = p.dx * SPIN_PER_PX * 1.6; if (w.twist !== undefined) w.twist += k; else if (w.angle !== undefined) w.angle += k; else w.spin.rotation.y += k; w.push = 0; this.s.rig.tpitch = Math.max(-1.2, Math.min(1.2, this.s.rig.tpitch + p.dy * SPIN_PER_PX * .8)); return true; }
    const h = this.s.hit(w.def.id, p.x, p.y); if (!h) { g.dir = null; return true; }
    if (g.dir) { const d = g.dir.distanceTo(h.dir); g.dist += d; const o = { wipe: { s: .20, addB: .34, push: .55 }, stir: { s: .17, addB: .30, push: 1.15, swirl: d * .5 }, storm: { s: .22, addB: .26, push: .4 } }[g.k]; this.paint.brush(g.dir, h.dir, o); this.rubSound(g, d); }
    g.dir = h.dir; return true;
  }
  up(p) { const g = this.grab; this.grab = null; if (g?.k === 'spin' && Math.abs(p.vx) > 40) g.w.push = Math.max(-5, Math.min(5, p.vx * SPIN_PER_PX * 1.2)); this.rs?.set(0); return !!g; }
  rubSound(g, d) { this.rs ||= S.rumble('wind'); this.rs.set(Math.min(.32, d * 3), .08); clearTimeout(this.rt); this.rt = setTimeout(() => { this.rs?.stop(); this.rs = null; }, 700); if (g.dist > (g.next || .3)) { g.next = g.dist + .38; S.pluck(S.note(3 + (this.idx++ * 2) % 9), .12); this.s.emit('rub', g.w.def.id, g.dist); } }
  // ---- Saturn's rings as a harp ----
  ringAt(w, p, front) {
    const o = tmp.copy(this.s.camera.position).sub(w.wpos), d = tmp2.set(p.x / innerWidth * 2 - 1, 1 - p.y / innerHeight * 2, .5).unproject(this.s.camera).sub(this.s.camera.position).normalize(), n = w.u.axis.value, t = -o.dot(n) / d.dot(n); if (!(t > 0)) return 0;
    const x = o.addScaledVector(d, t), q = x.length() / w.r; if (front) { const b = tmp3.copy(this.s.camera.position).sub(w.wpos), k = b.dot(d), z = k * k - b.lengthSq() + w.r * w.r; if (z > 0 && t > -k - Math.sqrt(z)) return 0; }
    return q > w.def.rings[0] - .06 && q < w.def.rings[1] + .1 ? q : 0;
  }
  harp(w, q, first, prev) {
    const [a, b] = w.def.rings, N = 15, s = x => Math.floor(Math.max(0, Math.min(.999, (x - a) / (b - a))) * N), i = s(q), j = first ? i - 1 : s(prev); if (i === j) return; const st = Math.sign(i - j);
    for (let k = j + st, c = 0; c < 5; k += st, c++) { setTimeout(() => S.pluck(S.note(N - 1 - k, 196), .24), c * 22); w.rings.userData.pluck(a + (k + .5) / N * (b - a), 1); if (k === i) break; }
    this.s.emit('harp');
  }
  // ---- taps ----
  tap(id, p) {
    const w = this.s.worlds[id], h = this.s.hit(id, p.x, p.y); if (!h) { if (w.def.rings) { const q = this.ringAt(w, p); if (q) { this.harp(w, q, 1); return true; } } return false; }
    const k = w.def.tap; (this[k] || this.meteor).call(this, w, h.dir, p); this.s.emit('trick', id, k); return true;
  }
  /** do something a little later, in the scene's own time */
  later(sec, fn) { let t = 0; this.fx.push({ update: dt => { t += dt; if (t < sec) return true; fn(); return false; } }); }
  add(w, f) { (f.at || w.spin).add(f.obj); this.fx.push(f); return f; }
  decal(w, dir, size, type) { const d = this.dec[w.def.id] ||= { n: 0 }, i = d.n++ % 6; w.u.cr.value[i].set(dir.x, dir.y, dir.z, size); w.u.crT.value[i].set(0, type); }
  meteor(w, dir) {
    const cam = this.s.camera, end = dir.clone(), g = new T.Group(); this.s.scene.add(g);
    const head = new T.Sprite(new T.SpriteMaterial({ map: glowTex(), color: new T.Color(3.2, 1.9, .8), blending: T.AdditiveBlending, depthWrite: false })); const R0 = w.r;
    const N = 26, tr = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: glowTex(), color: new T.Color(1.9, .75, .22), blending: T.AdditiveBlending, depthWrite: false, transparent: true }), N); tr.frustumCulled = false; g.add(head, tr);
    const right = tmp.setFromMatrixColumn(cam.matrixWorld, 0).clone(), up = tmp.setFromMatrixColumn(cam.matrixWorld, 1).clone(), back = tmp.setFromMatrixColumn(cam.matrixWorld, 2).clone(), sd = Math.random() < .5 ? -1 : 1, D = this.s.rig.dist;
    let t = 0; const T0 = .62, hist = []; S.whoosh(.62, .28, false);
    const target = () => { w.spin.updateWorldMatrix(true, false); return end.clone().multiply(tmp3.set(1, w.def.flat || 1, 1)).applyMatrix4(w.spin.matrixWorld); }, off = right.multiplyScalar(sd * .52 * D).addScaledVector(up, .42 * D).addScaledVector(back, .38 * D), dm = new T.Object3D();
    this.fx.push({ update: dt => {
      t += dt / T0; const e = Math.min(1, t), q = target(), pos = q.clone().addScaledVector(off, Math.pow(1 - e, 1.15)); head.position.copy(pos); head.scale.setScalar(R0 * (.34 + .16 * e)); hist.unshift(pos.clone()); if (hist.length > N) hist.pop();
      for (let i = 0; i < N; i++) { const f = i / N, a = hist[Math.min(hist.length - 1, i)]; dm.position.copy(a); dm.quaternion.copy(cam.quaternion); dm.scale.setScalar(i < hist.length ? R0 * .30 * (1 - f) : 0); dm.updateMatrix(); tr.setMatrixAt(i, dm.matrix); } tr.instanceMatrix.needsUpdate = true;
      if (t < 1) return true; g.removeFromParent(); this.hitGround(w, dir); return false;
    } });
  }
  hitGround(w, dir) {
    S.boom(.8, 78 + Math.random() * 20); const size = .10 + Math.random() * .07; this.decal(w, dir, size, 0); this.s.rig.shake = .55;
    this.add(w, plume({ dir, n: 240, once: 1, time: 0, life: 1.3, v: .85, spread: .75, g: .8, c0: '#ffd9a0', c1: '#ff5a20', size: 5, k: 1.7 })); this.flash(w, dir, .55, [3, 2.2, 1.4]);
  }
  flash(w, dir, s, col) { const f = new T.Sprite(new T.SpriteMaterial({ map: glowTex(), color: new T.Color(...col), blending: T.AdditiveBlending, depthWrite: false, depthTest: false })); f.position.copy(dir).multiplyScalar(1.02); let t = 0; this.add(w, { obj: f, update: dt => { t += dt * 2.6; f.scale.setScalar(s * (1 + t * 2)); f.material.opacity = Math.max(0, 1 - t); if (t < 1) return true; f.removeFromParent(); return false; } }); }
  volcano(w, dir) { this.decal(w, dir, .085, 1); S.thunder(); S.boom(.5, 60); for (const [n, v, sp, g, c0, c1, k] of [[620, .66, .34, .50, '#ffe9b0', '#7f9cff', .55], [260, .50, .13, .66, '#ffb45a', '#ff3a10', 1.5]]) this.add(w, plume({ dir, n, time: 6.5, life: 2.1, v, spread: sp, g, c0, c1, size: 6, k })); this.flash(w, dir, .4, [3, 1.2, .3]); this.s.rig.shake = .3; this.add(w, plume({ dir: new V3(dir.x * .5, .86, dir.z * .5), n: 420, time: 6, life: 2.2, v: .60, spread: .32, g: .46, c0: '#fff0c8', c1: '#86a4ff', size: 6, k: .6 })); }
  geyser(w, dir) {
    // they really are near the south pole, where they show up against the black sky
    const tri = w.def.id === 'triton', sd = Math.atan2(dir.z, dir.x), base = [0, 1, 2, 3, 4].slice(0, tri ? 3 : 5).map(i => { const a = sd + (i - 2) * .5, k = tri ? .5 : .16 + .07 * (i % 3); return new V3(Math.cos(a) * k, -1, Math.sin(a) * k).normalize(); });
    base.forEach((d, i) => this.later(i * .23, () => { S.whoosh(1.4, .16, true); this.add(w, plume({ dir: d, n: 300, time: 5.5, life: 1.9, v: tri ? .62 : .95, spread: tri ? .05 : .12, g: tri ? .5 : .22, c0: '#ffffff', c1: '#7fc4ff', size: 5, k: .75, wind: tri ? new V3(-d.z, 0, d.x).multiplyScalar(.22) : undefined })); })); S.crack();
  }
  crack(w, dir) { const u = w.u.crack.value; u.set(dir.x, dir.y, dir.z, .001); let t = 0; S.crack(); this.later(.26, S.crack); this.fx.push({ update: dt => { t += dt; u.w = Math.min(1, t * .9) * Math.max(0, 1 - Math.max(0, t - 3.4) / 2.4); if (t < 5.9) return true; u.w = 0; return false; } }); this.later(.48, () => { S.whoosh(1.5, .2); this.add(w, plume({ dir, n: 420, time: 3.8, life: 1.8, v: .62, spread: .16, g: .35, c0: '#ffffff', c1: '#62b6ff', size: 5, k: .8 })); }); }
  bolt(w, dir) { const u = w.u.bolt.value; u.set(dir.x, dir.y, dir.z, 0); let t = 0; S.thunder(); this.paint?.brush(dir, dir.clone().add(tmp.set(.001, 0, 0)), { s: .22, addB: .2, push: 0, swirl: .5 }); this.fx.push({ update: dt => { t += dt; u.w = t < 1.1 ? (Math.sin(t * 34) > -.2 ? 1 : .25) * (1.1 - t) * 2.2 : 0; return t < 1.2; } }); }
  wipe(w, dir) { let t = 0; S.whoosh(.9, .25); this.fx.push({ update: dt => { t += dt; this.paint.brush(dir, dir.clone().add(tmp.set(.0005, 0, 0)), { s: .10 + t * .32, addB: .10, push: 0, swirl: .06 }); return t < .8; } }); }
  storm(w, dir) { let t = 0; const w1 = S.rumble('wind'); w1.set(.4, .4); this.fx.push({ update: dt => { t += dt; this.paint.brush(dir, dir.clone().add(tmp.set(.0005, 0, 0)), { s: .10 + t * .20, addB: .05, push: 0, swirl: .05 }); if (t < 2.4) return true; w1.stop(1.2); return false; } }); }
  wind(w, dir) { let t = 0; const w1 = S.rumble('wind'); w1.set(.6, .3); const d0 = dir.clone(); this.fx.push({ update: dt => { t += dt; const b = d0.clone().applyAxisAngle(tmp.set(0, 1, 0), t * 1.1), c = d0.clone().applyAxisAngle(tmp.set(0, 1, 0), t * 1.1 + .06); this.paint.brush(b, c, { s: .22, addB: .16, push: 1.4 }); if (t < 2.2) return true; w1.stop(1); return false; } }); }
  aurora(w) { if (w.auT > 0) { w.auT = 6; S.sparkle(4, 9); return; } w.auT = 6; S.sparkle(8, 7); this.fx.push({ update: dt => { w.auT -= dt; const k = Math.min(1, (6 - w.auT) * 1.4) * Math.min(1, w.auT / 2); w.u.aurora.value += (k - w.u.aurora.value) * .2; w.u.lights.value = w.u.aurora.value; w.crown ||= crown(w); w.crown.visible = w.u.aurora.value > .01; if (w.auT > 0) return true; w.u.aurora.value = w.u.lights.value = 0; w.crown.visible = false; return false; } }); }
  heart(w) { w.heT = 3.2; S.heartbeat(); this.later(1, S.heartbeat); this.later(2, S.heartbeat); this.s.face(w, 172); if (w.heOn) return; w.heOn = true; this.fx.push({ update: dt => { w.heT -= dt; const t = (3.2 - w.heT) % 1, b = Math.exp(-t * 6) + .6 * Math.exp(-Math.abs(t - .26) * 9); w.u.heart.value = Math.min(1, w.heT * 1.2) * (.35 + b * 1.1); const s = 1 + b * .035 * Math.min(1, w.heT); w.spin.scale.setScalar(w.r * s); if (w.heT > 0) return true; w.u.heart.value = 0; w.spin.scale.setScalar(w.r); w.heOn = false; return false; } }); }
  flop(w) { if (w.flopping) { w.push = (w.push || 0) + 4; S.boing(150, .3); return; } w.flopping = true; S.boing(110, .5); let t = 0; const lie = w.baseTilt, stand = Q.identity().clone(); this.fx.push({ update: dt => { t += dt; let k; if (t < .8) k = 1 - Math.pow(1 - t / .8, 3); else if (t < 1.5) k = 1 + Math.sin((t - .8) * 9) * .04 * (1.5 - t); else { const x = Math.min(1, (t - 1.5) / 2.2); k = x < 1 ? Math.exp(-x * 5) * Math.cos(x * 15) : 0; if (!w.fl2) { w.fl2 = 1; S.boing(80, .55); } } w.tilt.quaternion.copy(lie).slerp(stand, Math.max(-.25, k)); w.push = 1.6; if (t < 3.7) return true; w.tilt.quaternion.copy(lie); w.flopping = false; w.fl2 = 0; return false; } }); }
  flare(w, dir) { this.s.sun.flare(dir); S.boom(.55, 52); S.whoosh(1.8, .34); }
  update(dt) {
    this.fx = this.fx.filter(f => f.update(dt));
    const w = this.on; if (w && this.paint) { const k = w.def.rub, o = k === 'wipe' ? { keepO: .985, keepB: .9965 } : k === 'storm' ? { keepO: .985, keepB: .994, adv: .008 } : { keepO: .9905, keepB: .985 }; if (this.paint.update(dt, o)) w.u.paint.value = this.paint.texture; }
    for (const id in this.dec) { const x = this.s.worlds[id]; for (const c of x.u.crT.value) c.x += dt; }
  }
}
