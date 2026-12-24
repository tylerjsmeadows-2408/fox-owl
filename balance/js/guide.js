// Fox and Owl in hard hats. They stand in the scenes, look at what he is doing, talk, point and are happy with him.
import * as T from 'three';
import { model } from './gl.js';
import * as V from './voice.js';
import { lerp, clamp, smooth } from './world.js';
const V3 = T.Vector3, a = new V3(), b = new V3(), near = (dt, k) => 1 - Math.exp(-dt * k);
const HAT = { fox: ['s_helmet2', .465, .268, .0, 0], owl: ['s_helmet', .56, .232, .0, 1] };
export class Guide {
  /** who: 'fox' or 'owl'. About one unit tall, feet at y = 0, looking along +z */
  constructor(who) { this.who = who; this.lang = who === 'fox' ? 'ru' : 'en'; this.g = new T.Group(); this.g.visible = false; this.t = who === 'fox' ? 0 : 3.3; this.yaw = this.pitch = this.jaw = this.joy = this.no = this.pt = this.wv = this.hopT = 0; this.blink = 1.5; this.turn = 0; this.at = null; this.size = 1; this.show = 1; this.eye = new V3(); }
  load() {
    return this.ready ||= (async () => {
      const [m, h] = await Promise.all([model(this.who), model(HAT[this.who][0])]), [, s, y, z, r] = HAT[this.who], hat = h.clone(true), top = new T.Group(); this.m = m.clone(true); this.n = {}; for (const k of ['body', 'head', 'jaw', 'eyeL', 'eyeR', 'armL', 'armR', 'tail']) this.n[k] = this.m.getObjectByName(k);
      hat.rotation.y = r * Math.PI / 2; hat.scale.setScalar(s); top.position.set(0, y, z); top.rotation.x = -.05; top.add(hat); this.n.head.add(top); this.g.add(this.m); this.m.traverse(o => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; o.geometry.userData.keep = true; for (const q of [].concat(o.material)) { q.userData.keep = true; if (q.vertexColors && !q.userData.dim) { q.userData.dim = 1; q.color.setScalar(.80); } } }); this.head0 = this.n.head.position.y; return this;
    })().catch(e => { this.ready = null; throw e; }); // the next machine asks for it again
  }
  /** stand somewhere: parent, place, size, turned by (radians) */
  stand(parent, x, y, z, size, turn = 0) { if (this.g.parent !== parent) parent.add(this.g); this.g.position.set(x, y, z); this.size = size; this.turn = turn; this.g.visible = true; }
  leave() { this.g.removeFromParent(); this.g.visible = false; this.joy = this.no = this.pt = this.wv = 0; }
  cheer(s = 1.7) { this.joy = Math.max(this.joy, s); } hop() { this.hopT = 1; } oops() { this.no = 1; } point(s = 2.4) { this.pt = s; } wave(s = 1.8) { this.wv = s; }
  get talking() { return !!V.voice.now && V.voice.lang === this.lang; }
  /** to: a point of the world to look at, or null: he looks out of the picture at the child */
  update(dt, camera, to) {
    if (!this.m || !this.g.parent) return; const n = this.n, t = this.t += dt, talk = this.talking; this.joy = Math.max(0, this.joy - dt); this.no = Math.max(0, this.no - dt * .8); this.pt = Math.max(0, this.pt - dt); this.wv = Math.max(0, this.wv - dt); this.hopT = Math.max(0, this.hopT - dt * 2.6);
    const joy = smooth(this.joy / .35), wave = smooth(this.wv / .3), pt = smooth(this.pt / .3);
    // jumping for joy, squashing a little on landing
    const jump = joy * Math.abs(Math.sin(t * 8.2)), h = jump * .20 + Math.sin(Math.min(1, this.hopT) * 3.1416) * .14, sq = joy * Math.max(0, .25 - Math.abs(Math.sin(t * 8.2))) * .34, br = Math.sin(t * 2.1) * .009, s = this.size * this.show; this.m.position.y = h; this.m.scale.set(1 + sq * .6 - br * .5, 1 - sq + br, 1 + sq * .6 - br * .5); this.g.scale.setScalar(Math.max(.001, s)); this.g.rotation.y = this.turn + joy * Math.sin(t * 4.1) * .16; this.g.rotation.z = Math.sin(t * .9) * .012;
    // where he looks
    const E = this.eye.lerp(to || camera.position, near(dt, to ? 7 : 4)); this.g.updateWorldMatrix(true, false); n.head.getWorldPosition(a); b.copy(E).sub(a); const yaw = Math.atan2(b.x, b.z) - this.turn, pitch = -Math.atan2(b.y, Math.hypot(b.x, b.z)), w = Math.atan2(Math.sin(yaw), Math.cos(yaw)); this.yaw = lerp(this.yaw, clamp(w, -1.0, 1.0), near(dt, 7)); this.pitch = lerp(this.pitch, clamp(pitch, -.45, .40), near(dt, 7));
    const L = talk ? V.loud() : 0; this.jaw = lerp(this.jaw, Math.max(L, joy * .75), near(dt, 26)); n.head.rotation.set(this.pitch * .85 + (talk ? Math.sin(t * 5.3) * .045 + L * -.05 : 0), this.yaw + Math.sin(this.no * 19) * .30 * this.no, Math.sin(t * .8) * .035 + (talk ? Math.sin(t * 2.7) * .05 : 0), 'YXZ'); n.head.position.y = this.head0 + Math.sin(t * 2.1 - .5) * .004;
    n.jaw.rotation.x = this.jaw * (this.who === 'fox' ? .42 : .62); this.blink -= dt; if (this.blink < -.13) this.blink = 1.6 + Math.random() * 3.4; const e = this.blink < 0 ? .10 : 1; n.eyeL.scale.y = n.eyeR.scale.y = e;
    // arms or wings
    const ges = talk ? .20 + .16 * Math.sin(t * 3.4) : .03 * Math.sin(t * 2.1), up = joy * (2.35 + Math.sin(t * 16) * .25); n.armL.rotation.set(-ges * .7, 0, -(ges * .5 + up)); n.armR.rotation.set(-ges * .9 - pt * .55, 0, ges * .6 + Math.max(up, wave * (2.45 + Math.sin(t * 11) * .38), pt * (1.55 + .06 * Math.sin(t * 6))));
    n.tail.rotation.y = Math.sin(t * (this.who === 'fox' ? 2.4 + joy * 9 : 1.2)) * (this.who === 'fox' ? .16 + joy * .12 : .05); n.body.rotation.y = this.yaw * .16;
  }
}
let two; /** both of them, once for the whole app: { ru: Fox, en: Owl } */
export const guides = () => two ||= { ru: new Guide('fox'), en: new Guide('owl') };
export const loadGuides = () => Promise.all(Object.values(guides()).map(g => g.load().catch(e => console.warn('guide', e))));
