// Many cars in few drawings: every kind of car is drawn once for all its copies. Used on the ferry.
import * as T from 'three';
import { model } from './gl.js';
import { COLOR } from './blocks.js';
export const KINDS = ['hatch', 'sedan', 'compact', 'wagon', 'pickup', 'minivan', 'sport'];
export const COATS = ['#e23b2e', '#f2f1ec', '#2f7fd0', '#f5b81f', '#3f9b4b', '#ef7d1c', '#a9b4bd', '#22a39b', '#8a4bb0', '#27303a'];
const M4 = T.Matrix4, V3 = T.Vector3;
export class CarPool {
  constructor(parent, max = 44) { this.parent = parent; this.max = max; this.kinds = {}; this.cars = new Set(); this.tint = new T.Color(); }
  async load() {
    await Promise.all(KINDS.map(async k => {
      const src = await model(k); src.updateMatrixWorld(true); const box = new T.Box3().setFromObject(src), K = this.kinds[k] = { parts: [], free: Array.from({ length: this.max }, (_, i) => this.max - 1 - i), len: box.max.x - box.min.x, w: box.max.z - box.min.z, mid: (box.max.x + box.min.x) / 2 };
      src.traverse(o => { if (!o.isMesh) return; let w = o; while (w && !/^w\d+$/.test(w.name)) w = w.parent; const im = new T.InstancedMesh(o.geometry, o.material, this.max); o.geometry.userData.keep = o.material.userData.keep = true; im.frustumCulled = false; im.castShadow = !w; im.receiveShadow = true; im.count = 0; const paint = /^body/i.test(o.material.name); if (paint) { im.setColorAt(0, new T.Color(1, 1, 1)); o.material.roughness = .38; o.material.envMapIntensity = 1; } this.parent.add(im); const r = w ? new T.Box3().setFromObject(w) : null; K.parts.push({ im, paint, wheel: !!w, at: w ? w.matrixWorld.clone() : o.matrixWorld.clone(), local: w ? new M4().copy(w.matrixWorld).invert().multiply(o.matrixWorld) : null, r: r ? (r.max.y - r.min.y) / 2 : 1 }); });
    }));
  }
  /** a car: set pos, yaw, s (size), roll (metres driven) and tilt, then the pool draws it */
  get(kind, coat) { let K = this.kinds[kind]; if (!K.free.length) K = Object.values(this.kinds).find(q => q.free.length); const i = K.free.pop(), // (never a car without a body: he counts them)
    c = { kind, K, i, pos: new V3(), yaw: Math.PI / 2, s: 1, roll: 0, rz: 0, y0: 0, show: true }; this.cars.add(c); this.tint.set(coat); for (const p of K.parts) if (p.paint) { p.im.setColorAt(i, this.tint); p.im.instanceColor.needsUpdate = true; } return c; }
  drop(c) { if (!this.cars.delete(c)) return; c.K.free.push(c.i); for (const p of c.K.parts) { p.im.setMatrixAt(c.i, ZERO); p.im.instanceMatrix.needsUpdate = true; } }
  clear() { for (const c of [...this.cars]) this.drop(c); }
  update() {
    for (const c of this.cars) { const s = c.show ? c.s : 0; E.set(0, c.yaw, 0, 'ZYX'); Q.setFromEuler(E); if (c.rz) Q.premultiply(q2.setFromAxisAngle(Z, c.rz)); A.compose(c.pos, Q, S.setScalar(Math.max(s, 1e-4))); B.makeTranslation(-c.K.mid, 0, 0); A.multiply(B); for (const p of c.K.parts) { B.copy(A).multiply(p.at); if (p.wheel) { R.makeRotationZ(-c.roll / p.r); B.multiply(R).multiply(p.local); } p.im.setMatrixAt(c.i, B); p.im.instanceMatrix.needsUpdate = true; } }
    for (const K of Object.values(this.kinds)) { let top = 0; for (const c of this.cars) if (c.K === K) top = Math.max(top, c.i + 1); for (const p of K.parts) { p.im.count = top; p.im.visible = top > 0; } }
  }
}
const A = new M4(), B = new M4(), R = new M4(), ZERO = new M4().makeScale(0, 0, 0), Q = new T.Quaternion(), q2 = new T.Quaternion(), E = new T.Euler(), S = new V3(), Z = new V3(0, 0, 1);
export { COLOR };
