// Birches, lindens and firs: a trunk with branches and a crown of leafy cards that catch the light like a soft ball.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clock } from './gl.js';
import { painted } from './kit.js';
import { dice } from './world.js';
const V3 = T.Vector3;
const leaves = (seed, kind) => { const r = dice(seed); return painted(256, 256, g => { for (let i = 0; i < (kind === 'fir' ? 120 : 175); i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 104, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, L = 58 + r() * 34 + (128 - y) * .06; if (kind === 'fir') { g.strokeStyle = `hsl(${112 + r() * 26},${22 + r() * 12}%,${L * .40}%)`; g.lineCap = 'round'; for (let k = -3; k < 4; k++) { g.lineWidth = 4.2; g.beginPath(); g.moveTo(x + k * 5, y); g.lineTo(x + k * 9 + (r() - .5) * 6, y + 15 + r() * 14); g.stroke(); } continue; } g.save(); g.translate(x, y); g.rotate(r() * 6.283); g.fillStyle = `hsl(${74 + r() * 26},${28 + r() * 16}%,${L * .64}%)`; g.beginPath(); g.ellipse(0, 0, 8.5 + r() * 6, 4.6 + r() * 3.6, 0, 0, 7); g.fill(); g.restore(); } }); };
const bark = (seed, birch) => { const r = dice(seed); return painted(64, 256, (g, w, h) => { g.fillStyle = birch ? '#e9e6dd' : '#5d5145'; g.fillRect(0, 0, w, h); for (let i = 0; i < (birch ? 42 : 90); i++) { g.fillStyle = birch ? `rgba(38,34,32,${.35 + r() * .6})` : `rgba(${20 + r() * 40},${18 + r() * 30},16,.35)`; birch ? g.fillRect(r() * w, r() * h, 6 + r() * 26, 1 + r() * (r() < .2 ? 9 : 3)) : g.fillRect(r() * w, r() * h, 1 + r() * 3, 14 + r() * 50); } }, { repeat: true }); };
function limb(a, b, r0, r1, n = 6) { const d = b.clone().sub(a), l = d.length(), g = new T.CylinderGeometry(r1, r0, l, n, 1, true); g.translate(0, l / 2, 0); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize())); g.translate(a.x, a.y, a.z); return g.toNonIndexed(); }
function grow(kind, seed, cards, big = 1) {
  const r = dice(seed), wood = [], P = [], N = [], U = [], C = [], H = kind === 'fir' ? 11 : kind === 'birch' ? 10.5 : 9, blobs = [];
  const card = (c, s, n, l) => { const q = new T.Quaternion().setFromEuler(new T.Euler(r() * 6.3, r() * 6.3, r() * 6.3)), x = new V3(1, 0, 0).applyQuaternion(q).multiplyScalar(s), y = new V3(0, 1, 0).applyQuaternion(q).multiplyScalar(s); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { P.push(c.x + x.x * a + y.x * b, c.y + x.y * a + y.y * b, c.z + x.z * a + y.z * b); N.push(n.x, n.y, n.z); U.push((a + 1) / 2, (b + 1) / 2); C.push(l, l, l); } };
  const top = new V3((r() - .5) * .8, H * .93, (r() - .5) * .8), foot = new V3(); wood.push(limb(foot, top.clone().multiplyScalar(.5), kind === 'linden' ? .26 : .17, .1), limb(top.clone().multiplyScalar(.5), top, .1, .02));
  if (kind === 'fir') { for (let i = 0; i < cards; i++) { const y = .12 + .86 * Math.pow(r(), 1.25), a = r() * 6.283, R = (1 - y) * 2.7 * (.35 + .65 * Math.sqrt(r())), c = new V3(Math.cos(a) * R, y * H - R * .18, Math.sin(a) * R); card(c, (.42 + (1 - y) * .45) * big, new V3(Math.cos(a), .5, Math.sin(a)).normalize(), .42 + .55 * (R / ((1 - y) * 2.7 + .01)) + .12 * y); } }
  else {
    const n = kind === 'birch' ? 9 : 11; for (let i = 0; i < n; i++) { const y = kind === 'birch' ? .27 + .68 * i / n : .34 + .56 * r(), a = i * 2.4 + r(), R = kind === 'birch' ? (1.5 - Math.abs(y - .55) * 1.7) * (.6 + r() * .4) : 1.5 * (.4 + r() * .7), c = new V3(Math.cos(a) * R, y * H + (kind === 'birch' ? -.2 : .3), Math.sin(a) * R); blobs.push([c, (kind === 'birch' ? .95 : 1.35) * (.8 + r() * .45)]); wood.push(limb(top.clone().multiplyScalar(Math.max(.2, y - .13)), c, .05, .015, 4)); }
    blobs.push([top.clone(), .8]); const mid = new V3(0, H * .64, 0);
    for (let i = 0; i < cards; i++) { const [c, R] = blobs[i % blobs.length], d = new V3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize(), p = c.clone().addScaledVector(d, R * (.45 + .6 * Math.cbrt(r()))); if (kind === 'birch') p.y -= r() * .7; const n = p.clone().sub(mid).normalize().lerp(d, .45).normalize(); n.y += .25; card(p, (.5 + r() * .28) * big, n.normalize(), .5 + .34 * Math.min(1, p.distanceTo(mid) / 3) + .22 * (p.y / H)); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return { leaf: g, wood: mergeGeometries(wood) };
}
const KIND = {};
function kind(k) {
  if (KIND[k]) return KIND[k]; const [name, far] = k.split('-'), { leaf, wood } = grow(name, { birch: 11, linden: 23, fir: 37 }[name] + (far ? 5 : 0), far ? 96 : name === 'fir' ? 260 : 270, far ? 1.55 : 1);
  const lm = new T.MeshStandardMaterial({ map: leaves(7, name), alphaTest: .42, side: T.DoubleSide, roughness: .85, vertexColors: true, envMapIntensity: .9 }); lm.alphaToCoverage = true;
  lm.onBeforeCompile = s => { s.uniforms.time = clock; s.vertexShader = 'uniform float time;\n' + s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed=position;vec3 io=vec3(0.);
#ifdef USE_INSTANCING
io=instanceMatrix[3].xyz;
#endif
float wk=smoothstep(1.,9.,position.y);transformed.x+=wk*(.10*sin(time*1.1+io.x*.5+position.y*.4)+.05*sin(time*3.1+position.z*2.+io.z));transformed.z+=wk*.07*cos(time*1.4+io.z*.6+position.x);`); s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', 'vec2 mx=dFdx(vMapUv*256.),my=dFdy(vMapUv*256.);diffuseColor.a*=1.+.28*max(0.,.5*log2(max(max(dot(mx,mx),dot(my,my)),1e-6)));\n#include <alphatest_fragment>').replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); }; // both sides of a leaf are lit alike
  const wm = new T.MeshStandardMaterial({ map: bark(3, name === 'birch'), roughness: .9 }); for (const x of [lm, wm]) x.userData.keep = true; for (const x of [leaf, wood]) x.userData.keep = true; return KIND[k] = { leaf, wood, lm, wm };
}
/** plant many: list of [kind, x, z, size, y]. Kinds: birch, linden, fir, and the same with -far for the distance */
export function plant(parent, list, o = {}) {
  const by = new Map(), r = dice(o.seed || 5), d = new T.Object3D(), c = new T.Color(); for (const t of list) { if (!by.has(t[0])) by.set(t[0], []); by.get(t[0]).push(t); }
  for (const [k, L] of by) { const K = kind(k); for (const [g, m, isLeaf] of [[K.leaf, K.lm, 1], [K.wood, K.wm, 0]]) { const q = new T.InstancedMesh(g, m, L.length); const r2 = dice(77); L.forEach((t, i) => { const s = (t[3] || 1) * (.86 + r2() * .28); d.position.set(t[1], t[4] || 0, t[2]); d.rotation.set(0, r2() * 6.3, 0); d.scale.set(s, s * (.92 + r2() * .16), s); d.updateMatrix(); q.setMatrixAt(i, d.matrix); if (isLeaf) q.setColorAt(i, c.setHSL(.20 + r() * .06, .20 + r() * .22, .52 + r() * .2)); }); q.castShadow = !!o.shadow && !k.endsWith('-far'); q.receiveShadow = false; q.frustumCulled = false; if (o.layer) q.layers.set(o.layer); parent.add(q); } }
}
/** a strip of forest: rows of far trees between two points */
export function forest(x0, z0, x1, z1, n, depth, o = {}) { const r = dice(o.seed || 9), L = [], kinds = o.kinds || ['birch-far', 'linden-far', 'fir-far', 'linden-far']; for (let i = 0; i < n; i++) { const t = (i + r()) / n, a = r() * depth; const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz); L.push([kinds[(r() * kinds.length) | 0], x0 + dx * t - dz / l * a, z0 + dz * t + dx / l * a, (o.size || 1) * (.8 + r() * .55), o.y || 0]); } return L; }
