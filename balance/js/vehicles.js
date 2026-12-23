// The vehicles: wheels that turn at the right speed, a drum that spins, lamps that flash, and a soft shadow underneath.
import * as T from 'three';
import { model, clock } from './gl.js';
import { shade, clamp } from './world.js';
import { painted, glow } from './kit.js';
/** len: metres; v: how briskly it drives; siren: flashing lamps [x, y, z, colour]…; horn: pitch */
export const FLEET = {
  mixer: { len: 8.6, v: .85, horn: 190 }, ural: { len: 7.4, v: .9, horn: 210 }, belaz: { len: 9.5, v: .62, horn: 120, k: .92 }, loader: { len: 7.6, v: .7, horn: 240, beacon: [-.55, 3.2, 0] }, roller: { len: 6.2, v: .42, horn: 260 }, digger: { len: 8.5, v: .42, horn: 230 }, kamaz: { len: 7.6, v: .9, horn: 200 }, tractor: { len: 4.6, v: .7, horn: 300 },
  fire: { len: 8.4, v: 1.15, horn: 170, siren: [[3.0, 2.98, .62, '#ff2a1a'], [3.0, 2.98, -.62, '#2a6bff']] }, gazel: { len: 5.5, v: 1.15, horn: 330, siren: [[.95, 2.5, .3, '#2a6bff'], [.95, 2.5, -.3, '#2a6bff']] }, policecar: { len: 4.9, v: 1.25, horn: 360, siren: [[-.15, 1.58, .45, '#ff2a1a'], [-.15, 1.58, -.45, '#2a6bff']] },
  garbage: { len: 8.2, v: .85, horn: 200 }, bus: { len: 9.8, v: .9, horn: 220 }, school: { len: 8.6, v: .9, horn: 230 }, tow: { len: 6.6, v: 1, horn: 260, beacon: [2.2, 2.3, 0] }, post: { len: 5.4, v: 1, horn: 320 }, taxi: { len: 4.9, v: 1.1, horn: 380 }, racer: { len: 5.2, v: 2, horn: 420 }, 
  compact: { len: 3.9 }, hatch: { len: 4.2 }, minivan: { len: 4.8 }, pickup: { len: 5.2 }, sedan: { len: 4.6 }, sport: { len: 4.3 }, wagon: { len: 4.7 },
};
const drumPaint = () => painted(512, 256, (g, w, h) => { g.fillStyle = '#eef0ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#E9691B'; for (let i = -2; i < 4; i++) { g.beginPath(); for (let y = 0; y <= h; y += 8) g.lineTo(i * w / 2 + y / h * w * .8, y); for (let y = h; y >= 0; y -= 8) g.lineTo(i * w / 2 + 92 + y / h * w * .8, y); g.fill(); } }, { repeat: true });
let drumMat = null;
function drum() { // the mixing drum, with a spiral stripe so that one sees it turn
  const pts = [[.42, 1.42], [.72, 1.36], [.98, .62], [1.07, .2], [1.09, -.5], [1.08, -1.5], [.98, -2.1], [.62, -3.25], [.46, -3.6], [.46, -3.8]].map(([r, y]) => new T.Vector2(r, y));
  const g = new T.LatheGeometry(new T.SplineCurve(pts).getPoints(36), 40); drumMat ||= Object.assign(new T.MeshStandardMaterial({ map: drumPaint(), roughness: .42, side: T.DoubleSide }), { userData: { keep: true } });
  const m = new T.Mesh(g, drumMat), tilt = new T.Group(); m.castShadow = m.receiveShadow = true; tilt.add(m); tilt.rotation.z = -Math.PI / 2 - .185; tilt.position.set(.0, 2.33, 0); tilt.userData.spin = m; return tilt;
}
/** get a vehicle ready to drive along +x. roll(distance) turns the wheels. */
export async function vehicle(name) {
  const F = FLEET[name], src = await model(name), root = new T.Group(), body = src.clone(true), wheels = []; root.add(body); if (F.k) body.scale.setScalar(F.k);
  body.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.geometry.userData.keep = true; for (const m of [].concat(o.material)) { m.userData.keep = true; m.envMapIntensity = 1.1; } } });
  for (const n of [...body.children]) if (/^w\d+$/.test(n.name)) { const b = new T.Box3().setFromObject(n), r = (b.max.y - b.min.y) / 2; wheels.push({ n, r }); }
  const box = new T.Box3().setFromObject(body), size = box.getSize(new T.Vector3()), v = { name, F, root, body, wheels, len: size.x, w: size.z, h: size.y, x: 0, lamps: [], t: Math.random() * 9 };
  const s = shade(size.x * 1.12, size.z * 1.3, .8); root.add(s); v.shade = s;
  if (name === 'mixer') { v.drum = drum(); body.add(v.drum); }
  if (name === 'digger') for (const k of ['house', 'boom', 'stick', 'bucket']) v[k] = body.getObjectByName(k);
  for (const l of F.siren || []) { const q = glow(l[3], 1.3, 2.4); q.position.set(l[0], l[1], l[2]); body.add(q); v.lamps.push(q); } if (F.beacon) { const q = glow('#ffa21a', 1.1, 2.2); q.position.set(...F.beacon); body.add(q); v.beacon = q; }
  v.roll = d => { for (const w of wheels) w.n.rotation.z -= d / w.r; };
  let jolt = 0, tip = 0; v.jolt = k => { jolt = k; };
  /** speed in metres a second, a = how hard it speeds up or brakes */
  v.update = (dt, speed = 0, a = 0) => {
    v.t += dt; v.roll(speed * dt); tip += (clamp(a * .012, -.02, .02) - tip) * Math.min(1, dt * 7); jolt *= Math.exp(-dt * 5); body.rotation.z = tip + jolt * .02 * Math.sin(v.t * 26); body.position.y = (Math.abs(speed) > .2 ? .012 * Math.sin(v.t * 19) + .008 * Math.sin(v.t * 31) : .004 * Math.sin(v.t * 40)); for (const w of wheels) w.n.position.y = (w.y0 ??= w.n.position.y) - body.position.y;
    if (v.drum) v.drum.userData.spin.rotation.y += dt * 1.5; const f = v.t * 3.2 % 1; v.lamps.forEach((l, i) => { l.visible = v.siren !== false; l.material.opacity = (i % 2 ? f < .5 : f >= .5) ? 1 : .08; }); if (v.beacon) v.beacon.material.opacity = Math.pow(Math.max(0, Math.sin(v.t * 6)), 3);
    if (v.boom && v.wave) { const q = v.t; v.boom.rotation.z = .10 * Math.sin(q * .9) + .10; v.stick.rotation.z = .16 * Math.sin(q * 1.1 + 1); v.bucket.rotation.z = .3 * Math.sin(q * 1.4 + 2); }
  };
  return v;
}
