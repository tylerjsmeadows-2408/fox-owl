// The “number house”: every floor is n windows wide and shows one way to make n. Used by the crane and, small, in its street.
import * as T from 'three';
import { rodGeometry, numeral, COLOR } from './blocks.js';
import { M } from './props.js';
import { painted } from './kit.js';
import { Batch } from './world.js';
import { tex } from './gl.js';
const frameGeo = new T.BoxGeometry(.62, .62, .08), paneGeo = new T.PlaneGeometry(.5, .5), plateGeo = new T.PlaneGeometry(1, 1); for (const g of [frameGeo, paneGeo, plateGeo]) g.userData.keep = true;
let paneT = null; const pane = () => paneT ||= painted(64, 64, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(255,255,255,1)'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#d9d2c4'; g.fillRect(29, 0, 6, 64); g.fillRect(0, 22, 64, 5); });
const DAY = new T.Color(.13, .22, .31), LIT = new T.Color(2.6, 1.75, .72);
export class House {
  /** n units wide, at most `max` floors. One unit is 1; scale the group. */
  constructor(n, max = 6) {
    this.n = n; this.floors = []; this.g = new T.Group(); const f = new T.MeshStandardMaterial({ color: '#f7f4ec', roughness: .6 }), p = new T.MeshBasicMaterial({ map: pane() }); this.frames = new T.InstancedMesh(frameGeo, f, n * max); this.panes = new T.InstancedMesh(paneGeo, p, n * max); this.frames.count = this.panes.count = 0; this.frames.castShadow = false; this.frames.frustumCulled = this.panes.frustumCulled = false; this.panes.setColorAt(0, DAY); this.g.add(this.frames, this.panes); this.win = [];
    const b = new Batch(); b.box(n + .7, .42, 1.7, M.slab, 0, -.21, 0); b.into(this.g);
  }
  /** add a floor made of the rooms in `parts`. Windows are added one by one with window(). Returns the plates with the figures. */
  floor(parts, o = {}) {
    const y = this.floors.length; let x = -this.n / 2; const meshes = [], plates = [];
    parts.forEach((k, i) => { const m = new T.Mesh(rodGeometry(k), new T.MeshPhysicalMaterial({ color: COLOR[k], specularIntensity: .42, roughness: .55, vertexColors: true, normalMap: tex('slab_n', { linear: true }), normalScale: new T.Vector2(.35, .35) })); m.rotation.z = -Math.PI / 2; m.position.set(x, y + .5, 0); m.castShadow = m.receiveShadow = true; this.g.add(m); meshes.push(m);
      if (o.plates !== false) { const q = new T.Mesh(plateGeo, new T.MeshBasicMaterial({ map: numeral(k), color: '#f4f2ee', transparent: true })); q.renderOrder = 2; const end = i === 0 ? -this.n / 2 - .62 : i === parts.length - 1 ? this.n / 2 + .62 : x + k / 2; q.position.set(x + k / 2, y + .5, .53); q.userData = { x0: x + k / 2, x1: end, mid: i > 0 && i < parts.length - 1 }; q.scale.setScalar(.74); this.g.add(q); plates.push(q); } x += k; });
    this.floors.push({ parts, meshes, plates }); return plates;
  }
  /** the next window of the newest floor (or of floor y) */
  window(i, y = this.floors.length - 1, lit = false) { const k = this.win.length, m = new T.Matrix4().makeTranslation(-this.n / 2 + i + .5, y + .5, .51); this.frames.setMatrixAt(k, m); m.makeTranslation(-this.n / 2 + i + .5, y + .5, .556); this.panes.setMatrixAt(k, m); this.panes.setColorAt(k, lit ? LIT : DAY); this.win.push({ i, y }); this.frames.count = this.panes.count = k + 1; this.frames.instanceMatrix.needsUpdate = this.panes.instanceMatrix.needsUpdate = this.panes.instanceColor.needsUpdate = true; }
  light(k, on = true) { if (k >= this.win.length) return; this.panes.setColorAt(k, on ? LIT : DAY); this.panes.instanceColor.needsUpdate = true; }
  /** the roof with the number of the house in its gable */
  roof() {
    const w = this.n / 2 + .55, h = Math.min(2.5, Math.max(1.55, w * .62)), g = new T.Group(), s = new T.Shape(); s.moveTo(-w + .3, 0); s.lineTo(w - .3, 0); s.lineTo(0, h - .16); const b = new Batch(); b.add(new T.ExtrudeGeometry(s, { depth: 1.06, bevelEnabled: false }), M.paint('#efe3c8', { r: .8 }), 0, 0, -.53);
    const a = Math.atan2(h, w), L = Math.hypot(w, h) + .12; for (const k of [-1, 1]) b.box(L, .15, 1.5, M.paint('#b23a2a', { r: .7 }), k * w / 2, h / 2 + .03, 0, { rz: -k * a }); b.box(.42, .9, .42, M.paint('#a8573c', { r: .9 }), w * .45, h * .78, -.2); b.box(this.n + .5, .14, 1.3, M.slab, 0, 0, 0); b.into(g);
    const q = new T.Mesh(plateGeo, new T.MeshBasicMaterial({ map: numeral(this.n), color: '#f4f2ee', transparent: true })); q.position.set(0, h * .40, .56); q.scale.setScalar(Math.min(1.15, h * .56)); q.renderOrder = 2; g.add(q); g.userData.h = h; return g;
  }
  put(roof) { this.top = roof; roof.position.set(0, this.floors.length, 0); this.g.add(roof); }
  static whole(n, floors, lit = false) { const H = new House(n, floors.length); for (const f of floors) { for (const p of H.floor(f, { plates: false })) p.visible = false; for (let i = 0; i < n; i++) H.window(i, H.floors.length - 1, lit); } H.put(H.roof()); return H; }
}
