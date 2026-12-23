// Number blocks: plain painted cubes joined in a row, so that he can always count them.
// The colours are those of Cuisenaire rods, so a real wooden set at home matches the screen.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { tex } from './gl.js';
import { painted } from './kit.js';
export const INK = '#26221f';
export const COLOR = ['#cfc8bb', '#f1ecdf', '#d5262e', '#79bf3f', '#8b3ba8', '#fdc51b', '#127a3d', '#34363b', '#8c4c22', '#1c60c9', '#f07816'];
export const dark = n => n === 1 || n === 3 || n === 5; // light blocks carry dark figures

const geos = new Map(), nums = new Map(); let one = null;
/** n cubes in a row, growing upwards from y = 0; darker in the grooves between them */
export function rodGeometry(n) {
  if (geos.has(n)) return geos.get(n); one ||= new RoundedBoxGeometry(1, 1, 1, 2, .075);
  const L = []; for (let i = 0; i < n; i++) { const g = one.clone(), P = g.attributes.position, c = new Float32Array(P.count * 3); for (let k = 0; k < P.count; k++) { const y = P.getY(k), a = 1 - .55 * Math.max(0, (Math.abs(y) - .40) / .10) * ((y > 0 ? i < n - 1 : i > 0) ? 1 : .25); c[k * 3] = c[k * 3 + 1] = c[k * 3 + 2] = a; } g.setAttribute('color', new T.BufferAttribute(c, 3)); g.translate(0, i + .5, 0); L.push(g); }
  const g = mergeGeometries(L); g.userData.keep = true; g.computeBoundingSphere(); geos.set(n, g); return g;
}
/** the figure on a white enamel plate */
export function numeral(n, o = {}) {
  const key = n + (o.ink || '') + (o.bare ? 'b' : ''); if (nums.has(key)) return nums.get(key);
  const t = painted(160, 160, g => { if (!o.bare) { g.fillStyle = '#d8d3c6'; g.beginPath(); g.roundRect(6, 6, 148, 148, 40); g.fill(); g.fillStyle = '#fffdf6'; g.beginPath(); g.roundRect(13, 13, 134, 134, 34); g.fill(); } g.fillStyle = o.ink || INK; const s = String(n); g.font = `700 ${s.length > 1 ? 98 : 122}px Andika, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; const m = g.measureText(s); g.fillText(s, 80 + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, 80 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); });
  nums.set(key, t); return t;
}
const plateGeo = new T.PlaneGeometry(1, 1), bandGeo = new T.BoxGeometry(1.012, .07, 1.012); plateGeo.userData.keep = bandGeo.userData.keep = true;
let band = null;
/** a block of n. The group stands upright on y = 0; lay(angle) tips it over while the figure stays upright */
export function rod(n, o = {}) {
  const g = new T.Group(), m = new T.MeshPhysicalMaterial({ color: COLOR[n], specularIntensity: .42, roughness: .55, metalness: 0, vertexColors: true, normalMap: tex('slab_n', { linear: true }), normalScale: new T.Vector2(.35, .35) });
  const b = new T.Mesh(rodGeometry(n), m); b.castShadow = b.receiveShadow = true; g.add(b);
  if (n > 5) { band ||= Object.assign(new T.MeshStandardMaterial({ color: '#fffaf0', roughness: .5 }), { userData: { keep: true } }); const k = new T.Mesh(bandGeo, band); k.position.y = 5; g.add(k); }
  const p = new T.Mesh(plateGeo, new T.MeshBasicMaterial({ map: numeral(n), color: '#f4f2ee', transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); p.scale.setScalar(o.plate || .74); p.position.set(0, n / 2 - (n % 2 ? 0 : (n > 1 ? .5 : 0)), .508); p.renderOrder = 2; g.add(p);
  g.userData = { n, body: b, plate: p, m, spin: 0 }; return g;
}
/** tip the block over by a (radians); the figure stays upright */
export function lay(g, a) { g.rotation.z = a; g.userData.spin = a; if (g.userData.plate) g.userData.plate.rotation.z = -a; }
export function shine(g, k) { const m = g.userData.m; if (m) { m.emissive.set(COLOR[g.userData.n]); m.emissiveIntensity = k; } }
