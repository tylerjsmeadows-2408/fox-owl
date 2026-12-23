// Every rocket we can fly, and how it comes apart on the way up.
import * as T from 'three';
import * as C from './craft.js';
import * as S from './sound.js';
const V3 = T.Vector3;
export const STEP = 7.1;
/** where each piece of his own rocket belongs */
export const OWN = { stage: i => new V3(0, i * STEP, 0), nose: n => new V3(0, Math.max(0, n - 1) * STEP + (n ? 8 : 0), 0), booster: i => new V3([-2.98, 2.98, 0, 0][i], 0, [0, 0, -2.98, 2.98][i]), fins: new V3() };
/** build his rocket again from its saved description */
export function ownParts(cfg) {
  const o = { stages: cfg.stages.map((c, i) => C.kidStage(c, i)), boosters: [], fins: null, nose: C.kidNose(cfg.nose.type, cfg.nose.color) }; for (let i = 0; i < (cfg.n || 0); i++) o.boosters.push(C.kidBooster(cfg.boosters)); if (cfg.fins) o.fins = C.kidFins(cfg.fins);
  o.stages.forEach((s, i) => s.position.copy(OWN.stage(i))); o.boosters.forEach((b, i) => b.position.copy(OWN.booster(i))); o.nose.position.copy(OWN.nose(o.stages.length)); return o;
}
/** the part that arrives: last stage, nose and landing legs, standing at y = 0 */
export function ownShip(cfg) { const g = new T.Group(), s = C.kidStage(cfg.stages[cfg.stages.length - 1], cfg.stages.length - 1), n = C.kidNose(cfg.nose.type, cfg.nose.color), l = C.kidLegs(); n.position.y = 8; g.add(s, n, l); g.userData = { fire: s.userData.fire, seat: n.userData.seat, port: n.userData.port, legs: l, stage: s, nose: n, h: 8 + n.userData.h, r: C.KID.r }; return g; }
const later = (f, s, fn) => { let t = 0; const off = f.on(dt => { t += dt; if (t >= s) { off(); fn(); } }); };

/** v: { root, h, r, mid, burn[], steps[], ship } — each step lets something go and lights the next engine */
export async function vehicle(kind, cfg, parts) {
  const root = new T.Group();
  if (kind === 'own') {
    const o = parts || ownParts(cfg), n = o.stages.length, st = o.stages; root.add(...st, ...o.boosters, o.nose); if (o.fins) st[0].add(o.fins); const legs = C.kidLegs(); st[n - 1].add(legs); legs.visible = false;
    const h = (n - 1) * STEP + 8 + o.nose.userData.h, steps = []; if (o.boosters.length) steps.push({ line: 'r_drop0', run(f) { o.boosters.forEach(b => f.drop(b, [b.position.x, 0, b.position.z], 5, [b.position.z * .16, 0, -b.position.x * .16], 7)); f.burn = [st[0]]; } });
    for (let i = 0; i < n - 1; i++) steps.push({ line: 'r_drop' + (i + 1), run(f) { f.thrust(0); f.drop(st[i], [0, -1, 0], 5, [.16, 0, .10], 8); later(f, .55, () => { f.burn = [st[i + 1]]; f.thrust(.8); S.whoosh(1.2, .3); f.reframe((i + 1) * STEP, h); }); } });
    return { kind, root, h, r: 4.4, burn: [st[0], ...o.boosters], steps, cfg, nose: o.nose, base: (n - 1) * STEP, legs, last: st[n - 1], ss: 1, tail: 20, clear: n > 1 };
  }
  if (kind === 'vostok') {
    const r = C.vostokRocket(), d = r.userData; root.add(r); d.ship.userData.straps.forEach(s => s.visible = true);
    const steps = [
      { id: 'side', line: 'v_side', run(f) { d.sides.forEach(s => { const q = s.userData.dir; f.drop(s, [q.x, -.1, q.z], 5.5, [q.z * .55, 0, -q.x * .55], 7); }); f.burn = [d.core]; } },
      { id: 'nose', line: 'v_nose', run(f) { d.nose.children.slice().forEach(n => f.drop(n, [n.userData.dir.x, .1, 0], 5, [0, 0, -n.userData.dir.x * .7], 5)); } },
      { id: 'core', line: 'v_core', run(f) { f.burn = [d.third]; f.thrust(.8); f.drop(d.core, [0, -1, 0], 6, [.12, 0, .06], 9); f.drop(d.truss, [0, -1, 0], 6, [.12, 0, .06], 9); f.reframe(29, 38.4); S.whoosh(1.2, .3); } },
      { id: 'third', line: 'v_third', run(f) { f.thrust(0); f.burn = []; f.drop(d.third, [0, -1, 0], 2.2, [.05, 0, .03], .6); f.reframe(32.2, 36.6); } },
    ]; return { kind, root, h: 38.4, r: 4.2, burn: [d.core, ...d.sides], steps, ship: d.ship, base: 32.2, d, ss: 1, tail: 24 };
  }
  const r = await C.saturnV(), d = r.userData; root.add(r);
  const steps = [
    { id: 's1', line: 'a_s1', run(f) { f.thrust(0); f.drop(d.s1, [0, -1, 0], 9, [.05, 0, .02], 12); later(f, .6, () => { f.burn = [d.s2]; f.thrust(.85); S.whoosh(1.4, .3); }); later(f, 2.4, () => { f.drop(d.ring, [0, -1, 0], 14, [.05, 0, .08], 20); }); f.reframe(44, 111); } },
    { id: 'les', line: 'a_les', run(f) { f.drop(d.les, [.35, 1, .1], 26, [.1, 0, -.35], -30); S.whoosh(1, .3); } },
    { id: 's2', line: 'a_s2', run(f) { f.thrust(0); f.drop(d.s2, [0, -1, 0], 7, [.05, 0, .03], 9); f.drop(d.cone, [0, -1, 0], 7, [.05, 0, .03], 9); later(f, .6, () => { f.burn = [d.s3]; f.thrust(.8); S.whoosh(1.2, .3); }); f.reframe(72, 103); } },
    { id: 's3', line: 'a_s3', run(f) { f.thrust(0); f.burn = []; let t = 0; const off = f.on(dt => { t = Math.min(1, t + dt / 1.4); d.petals.userData.open(t); if (t >= 1) off(); }); later(f, .5, () => { f.drop(d.petals, [0, -1, 0], 3, [.05, 0, .02], .8); f.drop(d.s3, [0, -1, 0], 3, [.05, 0, .02], .8); }); f.reframe(91.6, 102.6); } },
  ]; return { kind, root, h: 111, r: 7, burn: [d.s1], steps, ship: d.csm, base: 91.6, d, ss: 1.7, tail: 46, fr: 60 };
}
