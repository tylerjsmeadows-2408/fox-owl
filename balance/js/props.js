// Things that stand around on a building site, made from simple shapes: tower crane, unfinished house, containers, lamps, the yard for the blocks.
import * as T from 'three';
import { mat, Batch, dice, shade } from './world.js';
import { stripes, glow, painted } from './kit.js';
import { model } from './gl.js';
const V3 = T.Vector3;
export const M = {
  get steel() { return mat('steel', { map: 'steel', nor: 'steel_n', c: '#dfe5ea', r: .5, m: .6, world: 1.6 }); }, get galv() { return mat('galv', { map: 'steel', nor: 'steel_n', c: '#ffffff', r: .42, m: .85, world: 2.2 }); },
  get tread() { return mat('tread', { map: 'tread', nor: 'tread_n', c: '#ffffff', k: 1.9, r: .5, m: .45, world: .9 }); }, get concrete() { return mat('concrete', { map: 'concrete', nor: 'concrete_n', c: '#d9d5cc', r: .92, world: 3.2, dirt: .5 }); }, get slab() { return mat('slab', { map: 'slab', nor: 'slab_n', c: '#d2cec5', r: .9, world: 3, dirt: .35 }); },
  get asphalt() { return mat('asphalt', { map: 'asphalt', nor: 'asphalt_n', c: '#fbfcff', k: 1.55, r: .92, world: 3.4, dirt: .3 }); }, get planks() { return mat('planks', { map: 'planks', nor: 'planks_n', c: '#d8c3a2', r: .85, world: 2.6, dirt: .3 }); }, get pave() { return mat('pave', { map: 'pave', nor: 'pave_n', c: '#d5d1c8', r: .9, world: 2.4 }); },
  paint(c, o = {}) { return mat('p' + c + (o.r ?? '') + (o.clean ? 'c' : ''), { map: 'steel', nor: 'slab_n', ns: .35, c, k: 1.25, r: o.r ?? .42, m: .1, world: 2.4, dirt: o.clean ? .06 : .2 }); }, flat(c, r = .6, m = 0) { return mat('f' + c + r + m, { c, r, m }); }, glass: null,
};
let redwhite, hazard; export const stripeMat = { get red() { return redwhite ||= keep(new T.MeshStandardMaterial({ map: stripes('#f3f1ea', '#d42a22', 8), roughness: .5 })); }, get hazard() { return hazard ||= keep(new T.MeshStandardMaterial({ map: stripes('#f2b713', '#1f2022', 8), roughness: .5 })); } };
export const keep = m => { m.userData.keep = true; return m; };

/** a tower crane that can turn: returns the group with userData.jib */
export function towerCrane(h = 26, reach = 22, color = '#f1b012') {
  const g = new T.Group(), b = new Batch(), p = M.paint(color); b.lattice([0, 0, 0], [0, h, 0], 1.5, Math.round(h / 1.6), .13, p); b.box(3.4, 1.1, 3.4, M.concrete, 0, .5, 0); b.into(g);
  const top = new T.Group(), c = new Batch(); top.position.y = h; c.box(1.9, .5, 1.9, p, 0, .2, 0); c.box(1.3, 1.7, 1.2, M.flat('#e9edf0', .4), 1.2, 1.3, .9); c.box(.06, 1.0, 1.0, M.flat('#27435a', .12, .4), 1.88, 1.5, .9); c.lattice([0, .4, 0], [0, 5.2, 0], 1.0, 3, .1, p);
  c.lattice([.6, 1.3, 0], [reach, 1.3, 0], 1.0, Math.round(reach / 1.5), .09, p, 1.1); c.lattice([-.6, 1.2, 0], [-8, 1.2, 0], 1.1, 5, .1, p, .8); c.box(2.2, 2.2, 1.3, M.concrete, -7.4, .4, 0); for (const x of [reach * .72, reach * .38, -7.4]) c.bar([0, 5.2, 0], [x, 1.9, 0], .06, M.flat('#3a3f45', .5, .5)); c.into(top);
  const tro = new T.Group(), d = new Batch(); d.box(1.2, .35, 1.1, M.flat('#33383d', .5, .4), 0, .5, 0); d.into(tro); tro.position.set(reach * .6, 0, 0); const rope = new T.Mesh(new T.CylinderGeometry(.03, .03, 1, 5), M.flat('#2a2d30', .6, .4)), hook = new T.Mesh(new T.BoxGeometry(.6, .8, .4), M.paint('#e8a80e')); tro.add(rope, hook); top.add(tro); const lamp = glow('#ff3a2a', 1.6, 2.5); lamp.position.y = 5.5; top.add(lamp);
  const set = L => { rope.scale.y = L; rope.position.y = .4 - L / 2; hook.position.y = .3 - L; }; set(h * .42); g.add(top); g.userData = { jib: top, trolley: tro, rope: set, reach, h, lamp }; return g;
}
/** a concrete skeleton of a house with scaffolding; done = floors that already have walls */
export function frameHouse(nx = 5, ny = 5, nz = 2, done = 2, seed = 3) {
  const g = new T.Group(), b = new Batch(), r = dice(seed), c = M.slab, brick = M.paint('#b5674a', { r: .9 }), W = 3.6, H = 3, D = 4.4;
  for (let y = 0; y <= ny; y++) b.box(nx * W + .8, .28, nz * D + .8, c, 0, y * H, 0); for (let y = 0; y < ny; y++) for (let x = 0; x <= nx; x++) for (let z = 0; z <= nz; z++) b.box(.42, H, .42, c, (x - nx / 2) * W, y * H + H / 2, (z - nz / 2) * D);
  for (let y = 0; y < done; y++) for (let x = 0; x < nx; x++) { const cx = (x - nx / 2 + .5) * W, z = nz * D / 2; b.box(W - .4, .95, .22, brick, cx, y * H + .6, z); b.box(.7, 1.9, .22, brick, cx - W / 2 + .5, y * H + 1.95, z); b.box(.7, 1.9, .22, brick, cx + W / 2 - .5, y * H + 1.95, z); b.box(W - 1.4, 1.5, .1, M.flat('#8fb2c4', .1, .5), cx, y * H + 1.9, z - .05); }
  for (let x = 0; x <= nx; x++) for (let z = 0; z <= nz; z++) for (let k = 0; k < 3; k++) b.bar([(x - nx / 2) * W + (k - 1) * .12, ny * H, (z - nz / 2) * D], [(x - nx / 2) * W + (k - 1) * .14, ny * H + .9 + r() * .5, (z - nz / 2) * D + .1], .035, M.flat('#7b4a32', .8, .3));
  b.into(g); return g;
}
const BOXES = ['#b5402c', '#2f6aa6', '#3f8a5a', '#d9862a', '#8d979d'];
/** steel containers: list of [x, y (which layer), z, colour index, turned] */
export function containers(list, long = 6) { const g = new T.Group(), b = new Batch(), w = 2.44, h = 2.6; for (const [x, y, z, k, turn] of list) { const m = mat('box' + k, { map: 'corr', nor: 'corr_n', c: BOXES[k % 5], r: .55, m: .2, world: 2.2, dirt: .45 }), f = M.paint(BOXES[k % 5], { r: .5 }), Y = y * h, L = turn ? w : long, D = turn ? long : w; b.box(L - .16, h - .16, D - .16, m, x, Y + h / 2, z); for (const s of [-1, 1]) for (const t of [-1, 1]) { b.box(.17, h, .17, f, x + s * (L / 2 - .08), Y + h / 2, z + t * (D / 2 - .08)); b.box(L, .17, .17, f, x, Y + (s > 0 ? h - .08 : .08), z + t * (D / 2 - .08)); b.box(.17, .17, D, f, x + s * (L / 2 - .08), Y + (t > 0 ? h - .08 : .08), z); } } b.into(g); return g; }
/** a traffic light: userData.set('red' | 'green' | '') */
export function trafficLight(h = 2.5) {
  const g = new T.Group(), b = new Batch(), k = M.flat('#23272b', .55, .3); b.bar([0, 0, 0], [0, h, 0], .13, k, 10); b.box(.5, 1.12, .34, k, 0, h + .3, 0); b.box(.66, .06, .4, k, 0, h + .9, .05); b.into(g); const lens = (y, c) => { const m = new T.Mesh(new T.SphereGeometry(.17, 18, 12, 0, 6.3, 0, 1.5), new T.MeshStandardMaterial({ color: new T.Color(c).multiplyScalar(.10), emissive: c, emissiveIntensity: .1, roughness: .3 })); m.rotation.x = Math.PI / 2; m.position.set(0, h + y, .15); const q = glow(c, 1.5, 1.6); q.position.set(0, h + y, .4); g.add(m, q); return { m, q }; };
  const R = lens(.55, '#ff2416'), G = lens(.05, '#19e35a'); g.userData.set = s => { for (const [l, on] of [[R, s === 'red'], [G, s === 'green']]) { l.m.material.emissiveIntensity = on ? 3.2 : .012; l.q.visible = on; } }; g.userData.set('red'); return g;
}
/** the place where the blocks wait: planks on a steel frame. Its top is at y = 0 */
export function platform(w, d, o = {}) { const g = new T.Group(), b = new Batch(); b.box(w, .16, d, M.planks, 0, -.08, 0); b.box(w, .34, .16, M.paint(o.color || '#e9a50f'), 0, -.26, -d / 2 - .02); b.box(w, .34, .16, M.paint(o.color || '#e9a50f'), 0, -.26, d / 2); for (let x = -w / 2 + 1; x < w / 2; x += 2.6) b.box(.18, .3, d, M.steel, x, -.3, 0); if (o.legs) for (let x = -w / 2 + 1.2; x < w / 2; x += 4.4) for (const z of [-d / 2 + .3, d / 2 - .3]) b.bar([x, -.3, z], [x, -o.legs, z], .34, M.planks, 10); b.into(g); return g; }
/** a model from the shelf, ready to stand somewhere */
export async function prop(name, x, y, z, ry = 0, s = 1) { const m = (await model(name)).clone(true); m.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.geometry.userData.keep = true; for (const k of [].concat(o.material)) k.userData.keep = true; } }); m.position.set(x, y, z); m.rotation.y = ry; m.scale.setScalar(s); return m; }
/** many copies of a model in few drawings: list of [x, y, z, turn, size] */
export async function crowd(name, list, o = {}) { const src = await model(name), g = new T.Group(), d = new T.Object3D(); src.updateMatrixWorld(true); src.traverse(q => { if (!q.isMesh) return; const im = new T.InstancedMesh(q.geometry, q.material, list.length); q.geometry.userData.keep = true; for (const k of [].concat(q.material)) k.userData.keep = true; list.forEach(([x, y, z, r = 0, s = 1], i) => { d.position.set(x, y, z); d.rotation.set(0, r, 0); d.scale.setScalar(s); d.updateMatrix(); im.setMatrixAt(i, d.matrix.clone().multiply(q.matrixWorld)); }); im.castShadow = o.cast !== false; im.receiveShadow = o.receive !== false; im.frustumCulled = false; g.add(im); }); return g; }
/** a pad for the blocks with a frame that lights up when a block hangs over it */
export function loadPad(size = 1.7) { const g = new T.Group(), b = new Batch(); b.box(size, .12, size, M.paint('#f4f0e4'), 0, -.06, 0); b.into(g); const m = keep(new T.MeshStandardMaterial({ map: stripes('#f2b713', '#1f2022', 8), roughness: .5, emissive: '#ffcc33', emissiveIntensity: 0 })); m.userData.keep = false; const s = size / 2; for (const [w, d, x, z] of [[size + .2, .12, 0, s], [size + .2, .12, 0, -s], [.12, size + .2, s, 0], [.12, size + .2, -s, 0]]) { const q = new T.Mesh(new T.BoxGeometry(w, .15, d), m); q.position.set(x, -.045, z); q.castShadow = q.receiveShadow = true; g.add(q); } g.userData.light = on => { m.emissiveIntensity = on ? 1.3 : 0; }; return g; }
/** a sign with a figure or a picture on it */
export function sign(w, h, paint, o = {}) { const t = painted(o.px || 256, Math.round((o.px || 256) * h / w), paint), m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: t, roughness: .5, transparent: !!o.alpha })); m.receiveShadow = true; return m; }
export { shade };
