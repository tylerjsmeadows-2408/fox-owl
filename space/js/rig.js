// A camera that flies to things and orbits round them.
import * as T from 'three';
const TAU = Math.PI * 2, wrap = a => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;
export const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export class Rig {
  constructor(cam) { this.cam = cam; this.target = new T.Vector3(); this.focus = () => zero; this.yaw = this.tyaw = .5; this.pitch = this.tpitch = .4; this.dist = this.tdist = 100; this.min = 1; this.max = 400; this.drift = 0; this.fl = null; this.shake = 0; this.lift = 0; this.pmin = -1.35; this.pmax = 1.45; this.vyaw = 0; }
  fly({ focus, yaw = this.tyaw, pitch = this.tpitch, dist = this.tdist, time = 2.2, hop = .25, min, max, lift = 0 }) {
    this.fl = { t: 0, time, hop, from: this.target.clone(), y0: this.yaw, y1: this.yaw + wrap(yaw - this.yaw), p0: this.pitch, p1: pitch, d0: this.dist, d1: dist, l0: this.lift, l1: lift };
    if (focus) this.focus = focus; if (min) this.min = min; if (max) this.max = max; this.vyaw = 0;
    return new Promise(r => { this.fl.done = r; });
  }
  drag(dx, dy) { if (this.fl) return; const k = 2.6 / innerHeight; this.tyaw -= dx * k; this.tpitch = Math.max(this.pmin, Math.min(this.pmax, this.tpitch + dy * k)); }
  fling(vx) { this.vyaw = -vx * 2.2 / innerHeight; }
  zoom(k) { if (this.fl) return; this.tdist = Math.max(this.min, Math.min(this.max, this.tdist / k)); }
  update(dt) {
    const f = this.fl, goal = this.focus();
    if (f) {
      f.t += dt / f.time; const e = ease(Math.min(1, f.t));
      f.off ||= f.from.clone().sub(goal); this.target.copy(goal).addScaledVector(f.off, 1 - e); this.yaw = f.y0 + (f.y1 - f.y0) * e; this.pitch = f.p0 + (f.p1 - f.p0) * e; this.lift = f.l0 + (f.l1 - f.l0) * e;
      this.dist = Math.exp(Math.log(f.d0) + (Math.log(f.d1) - Math.log(f.d0)) * e) * (1 + f.hop * Math.sin(Math.PI * e));
      this.tyaw = this.yaw; this.tpitch = this.pitch; this.tdist = this.dist;
      if (f.t >= 1) { this.fl = null; f.done(); }
    } else {
      this.tyaw += (this.drift + this.vyaw) * dt; this.vyaw *= Math.exp(-dt * 2.6);
      const k = 1 - Math.exp(-dt * 9); this.target.copy(goal); this.yaw += (this.tyaw - this.yaw) * k; this.pitch += (this.tpitch - this.pitch) * k; this.dist *= Math.pow(this.tdist / this.dist, k);
    }
    this.place();
  }
  place() {
    const c = this.cam, cp = Math.cos(this.pitch), d = this.dist;
    c.position.set(Math.sin(this.yaw) * cp, Math.sin(this.pitch), Math.cos(this.yaw) * cp).multiplyScalar(d).add(this.target);
    c.up.set(0, 1, 0); c.lookAt(this.target);
    if (this.lift) c.position.addScaledVector(up.setFromMatrixColumn(c.matrix, 1), -this.lift * d);
    if (this.shake > .001) { c.position.x += (Math.random() - .5) * this.shake * d * .02; c.position.y += (Math.random() - .5) * this.shake * d * .02; this.shake *= .92; }
    c.updateMatrixWorld();
  }
}
const zero = new T.Vector3(), up = new T.Vector3();
