// Someone walking, hopping and jumping on another world, with that world's own gravity.
import * as T from 'three';
import * as S from './sound.js';
const V3 = T.Vector3, wrap = a => ((a + Math.PI) % 6.28318 + 6.28318) % 6.28318 - Math.PI;
export class Walker {
  /** g in m/s²; air: does dust billow? */
  constructor(astro, land, o = {}) { this.a = astro; this.land = land; this.o = o; this.g = o.g || 1.62; this.x = 0; this.z = 0; this.y = 0; this.yaw = 0; this.ty = 0; this.up = 0; this.st = null; this.side = 1; this.steps = 0; this.pos = new V3(); this.home = 'stand'; this.solid = o.solid || []; this.low = this.g < 3; const soft = ['anna', 'rita'].includes(astro.kind); this.dip = soft ? 'dip' : 'crouch'; this.air = soft ? 'up' : 'fly'; this.dustC = new T.Color(land.o.dust || land.o.c2); }
  place(x, z, yaw = this.yaw) { this.x = x; this.z = z; this.yaw = this.ty = yaw; this.st = null; this.up = 0; this.sync(); return this; }
  sync() { this.y = this.land.height(this.x, this.z) + (this.lift || 0); this.pos.set(this.x, this.y + this.up, this.z); this.a.group.position.copy(this.pos); this.a.group.rotation.y = this.yaw; }
  face(x, z) { this.ty = Math.atan2(x - this.x, z - this.z); }
  /** walk or hop there. Resolves when he arrives */
  goTo(x, z) { for (const [sx, sz, r] of this.solid) { const d = Math.hypot(x - sx, z - sz); if (d < r) { const k = r / Math.max(d, .01); x = sx + (x - sx) * k; z = sz + (z - sz) * k; } } if (this.st?.k === 'jump') return Promise.resolve(false); this.st?.done?.(false); this.face(x, z); return new Promise(done => { this.st = { k: 'go', x, z, done, h: null }; this.stride = 0; }); }
  jump(v = 2.4, max = 9) { if (this.st?.k === 'jump') return Promise.resolve(false); this.st?.done?.(false); const g = this.g, h = Math.min(v * v / (2 * g), this.o.top || 60), T0 = Math.min(max, 2 * v / g, 2 * Math.sqrt(2 * h / g)); this.a.walk(0); this.a.set(this.dip, 14); this.rest = 0; return new Promise(done => { this.st = { k: 'jump', t: -.24, T: T0, h, done }; }); }
  stop() { this.st?.done?.(false); this.st = null; this.a.walk(0); this.a.set(this.home); this.up = 0; }
  puff(n, sp, x = this.x, z = this.z) { const G = this.o.grains, y = this.land.height(x, z) + .03, c = this.dustC; if (this.o.smoke) { for (let i = 0; i < n * .35; i++) { const a = Math.random() * 6.28; this.o.smoke.emit(x + Math.cos(a) * .2, y + .1, z + Math.sin(a) * .2, Math.cos(a) * sp * .7, .25, Math.sin(a) * sp * .7, .12, 1.2, .35, .5); } return; } if (!G) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, q = sp * (.35 + Math.random() * .75); G.emit(x + Math.cos(a) * .12, y, z + Math.sin(a) * .12, Math.cos(a) * q, sp * (.25 + Math.random() * .7), Math.sin(a) * q, c, Math.min(4, 3 * sp / this.g + .3), .8, y - .04); } }
  print(both) { const p = this.o.prints, s = Math.sin(this.yaw), c = Math.cos(this.yaw); if (p) for (const k of both ? [-1, 1] : [this.side]) p.add(this.x + c * .115 * k, this.z - s * .115 * k, this.yaw + k * .08); this.side *= -1; this.steps += both ? 2 : 1; this.onstep?.(this.steps); }
  update(dt) {
    const a = this.a, s = this.st; if (this.rest > 0 && (this.rest -= dt) <= 0 && !s) a.set(this.home, 5); this.yaw += wrap(this.ty - this.yaw) * Math.min(1, dt * 7);
    if (s?.k === 'go') {
      const dx = s.x - this.x, dz = s.z - this.z, d = Math.hypot(dx, dz); this.ty = Math.atan2(dx, dz);
      if (this.low) { // the astronauts' own way: a slow bouncing lope
        const v = Math.min(1.0, .55 + this.g * .22), Th = Math.max(.42, Math.min(1.25, 2 * v / this.g)), H = Math.min(.55, v * v / (2 * this.g)); if (!s.h) { if (d < .3) { this.st = null; a.set(this.home, 6); s.done(true); } else if (Math.abs(wrap(this.ty - this.yaw)) < .5) { s.h = { t: 0, d: Math.min(d, 1.35) }; a.set('fly', 9); } }
        else { s.h.t += dt / Th; const k = Math.min(1, s.h.t); this.up = H * 4 * k * (1 - k); const q = s.h.d * dt / Th; if (d > .02) { this.x += dx / d * Math.min(q, d); this.z += dz / d * Math.min(q, d); } if (k > .8) a.set('crouch', 5); if (k >= 1) { this.up = 0; s.h = null; this.print(true); this.puff(16, .9); S.step(.8); } }
      } else { const v = 1.35; a.set('stand', 8); a.walk(1, .95); const q = Math.min(d, v * dt); if (d < .08) { this.st = null; a.walk(0); s.done(true); } else { this.x += dx / d * q; this.z += dz / d * q; this.stride += q; if (this.stride > .7) { this.stride = 0; this.print(); this.puff(5, .4); S.step(1.4); } } }
    } else if (s?.k === 'jump') {
      s.t += dt; if (s.t >= 0) { if (!s.off) { s.off = 1; a.set(s.h > 1 ? 'up' : this.air, 6); this.puff(26, 1.2); S.whoosh(Math.min(1.6, s.T * .35), .16); this.onjump?.(s); } const k = Math.min(1, s.t / s.T); this.up = s.h * 4 * k * (1 - k); if (k > .5 && !s.fall) { s.fall = 1; a.set(this.air, 3); } if (k > .9) a.set(this.dip, 9); if (k >= 1) { this.up = 0; this.st = null; this.print(true); this.puff(40, 1.5); S.step(.5); S.boing(110, .16); this.rest = .23; s.done(true); } }
    }
    this.sync(); a.update(dt);
  }
}
