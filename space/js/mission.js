// What the two true stories share: parts that follow one another, camera help, and patience.
import * as T from 'three';
import { Flight } from './cine.js';
import { view } from './gl.js';
import { voice } from './voice.js';
const V3 = T.Vector3, TAU = Math.PI * 2, tmp = new V3(), pt = new T.Vector2(); export const ray = new T.Raycaster();
export class Mission extends Flight {
  /** play the parts in order. A story can start at any part; the arrow button jumps to the next thing he can do */
  parts(list, from) { const i = Math.max(0, list.indexOf(from)); this.run(async () => { for (let k = i; k < list.length; k++) { this.part = list[k]; this.beat(); await this['do_' + list[k]](k === i); } }); }
  /** shadows sharp enough for something this big */
  shade(z) { this.lsize = z; const c = this.key.shadow.camera; Object.assign(c, { left: -z, right: z, top: z, bottom: -z, near: z * .2, far: z * 5 }); c.updateProjectionMatrix(); this.key.shadow.normalBias = Math.max(.004, z * .0009); }
  lens(near, far) { this.ncam.near = near; this.ncam.far = far; this.ncam.updateProjectionMatrix(); }
  put(o) { this.rig.target.copy(this.focus); Object.assign(this.rig, { fl: null, vyaw: 0, drift: 0, lift: 0, tyaw: o.yaw, tpitch: o.pitch, tdist: o.dist }, o); }
  /** slide the point we look at */
  aim(to, s) { const a = this.focus.clone(); return this.tween(s, k => { this.focus.lerpVectors(a, to, k); }); }
  hitsSphere(p, c, r) { pt.set(p.x / innerWidth * 2 - 1, 1 - p.y / innerHeight * 2); ray.setFromCamera(pt, this.ncam); return ray.ray.distanceSqToPoint(c) < r * r; }
  onScreen(v) { tmp.copy(v).project(this.ncam); return [(tmp.x * .5 + .5) * innerWidth, (.5 - tmp.y * .5) * innerHeight]; }
  d1(d) { return d * Math.max(1, 1.15 / view.aspect); }
  drift(a, b) { this.dr?.(); this.dr = this.on(dt => { this.alt += dt * .9 * Math.max(.25, 1 - (this.alt - a) / (b - a)); }); }
  climb(p, t) { this.dr?.(); this.dr = null; return super.climb(p, t); }
  /** wait for something to happen, but never for ever (talking does not count) */
  until(s, f) { return this.hold(w => { let t = 0; const off = this.on(dt => { if (!voice.now) t += dt; if (t > s || this.skip || f()) { off(); w.ok(); } }); }); }
  quiet() { return this.hold(w => { let t = 0; const off = this.on(dt => { t += dt; if (!voice.now || this.skip || t > 8) { off(); w.ok(); } }); }); }
  tell(k) { this.say(k).catch(() => {}); }
  /** clouds rushing up past us */
  passing(dt, vz) { this.cq = (this.cq || 0) + dt * 13; const y = this.alt * 1000; while (this.cq > 1) { this.cq--; const a = Math.random() * TAU, r = 16 + Math.random() * 60; this.smoke.emit(Math.cos(a) * r, y - 60 - Math.random() * 40, Math.sin(a) * r, 0, -1.2, 0, 7 + Math.random() * 12, 200 / Math.max(vz, 20) + 1.4, .34, .5, 1.45); } }
}
