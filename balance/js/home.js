// The first picture. Fox and Owl stand on the two ends of a beam that is level, because they weigh the same. Between them: the four machines.
import * as T from 'three';
import { outdoors, ground, Batch, lerp, clamp, smooth } from './world.js';
import { guides, loadGuides } from './guide.js';
import { vehicle } from './vehicles.js';
import { plant, forest } from './trees.js';
import { M, stripeMat, towerCrane, frameHouse, containers, crowd } from './props.js';
import { Smoke } from './kit.js';
import { ui, $ } from './ui.js';
import { warm, url, onResize } from './gl.js';
import { LEVELS, MACHINES } from './levels.js';
import { prefs, nextLevel } from './grown.js';
import { away } from './input.js';
import * as V from './voice.js';
import * as S from './sound.js';
const V3 = T.Vector3, v = new V3(), EYE = new V3(0, 3.5, 12.6), AT = new V3(0, 2.75, 0), TOP = 1.32, ROAD = -7.4, TRAFFIC = ['mixer', 'belaz', 'fire', 'ural'];

export class Home {
  constructor(go) { this.go = go; this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(38, 1, .3, 1200); this.now = 0; this.tilt = { a: 0, v: 0 }; this.idle = 0; this.cars = {}; this.next = 0; }
  async build() {
    const s = this.scene; this.sky = outdoors(s, 'clear', { az: 2.25, el: .74, area: 13, areaY: 11, at: new V3(0, 1, -1), fog: .0046, env: 1.5, haze: 1.12, sky: 1.18, sun: 13 }); s.add(this.camera);
    const g = new T.Mesh(new T.PlaneGeometry(420, 420).rotateX(-Math.PI / 2), ground({ a: ['gravel', 'gravel_n', 3.4], b: ['grass', 'grass_n', 4.2], mix: 'float far=max(abs(p.x)-26.,-p.y-24.);k=smoothstep(-6.,5.,far+(nz-.5)*26.);', ca: '#cdbfa9', cb: '#c4d09a', wet: .4 })); g.receiveShadow = true; s.add(g);
    const b = new Batch(); b.box(140, .1, 5.4, M.asphalt, 0, .0, ROAD); for (const z of [ROAD - 2.8, ROAD + 2.8]) b.box(140, .2, .22, M.slab, 0, .05, z); b.box(3.2, .34, 2.2, M.concrete, 0, .17, 0); const w = new T.Shape(); w.moveTo(-.8, 0); w.lineTo(.8, 0); w.lineTo(.2, .74); w.lineTo(-.2, .74); const wg = new T.ExtrudeGeometry(w, { depth: .34, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2 }); for (const z of [.40, -.74]) b.add(wg, M.paint('#cf2f24'), 0, .34, z); b.add(new T.CylinderGeometry(.13, .13, 1.7, 20), M.steel, 0, 1.0, 0, { rx: Math.PI / 2 }); b.into(s);
    this.beam = new T.Group(); this.beam.position.y = 1.0; s.add(this.beam);
    const t = this.tower = towerCrane(22, 17); t.position.set(-13, 0, -30); s.add(t); const h = frameHouse(5, 4, 2, 2); h.position.set(12.5, 0, -27); h.rotation.y = -.3; s.add(h); const box = containers([[0, 0, 0, 1], [.3, 1, 0, 3]]); box.position.set(-19.5, 0, -14); box.rotation.y = .3; s.add(box);
    const L = [...forest(-110, -58, 0, -78, 40, 24, { seed: 5, size: 1.25 }), ...forest(0, -78, 110, -56, 40, 24, { seed: 9, size: 1.25 })]; for (const q of [['birch', -11.2, -12.4, .95], ['birch', 21, -13, 1.05], ['linden', 26, -17, 1.15], ['fir', -28, -20, 1.2], ['linden', -33, -17, 1.2]]) L.push(q); plant(s, L, { seed: 6, shadow: true });
    this.dusts = new Smoke(60, { lit: '#eee5d2', dark: '#a99f90', g: .15, drag: 1.8 }); s.add(this.dusts.mesh); this.layout(); onResize(() => this.layout());
    await Promise.all([this.sky.ready, loadGuides(), vehicle('mixer').then(q => this.park('mixer', q)).catch(() => {}), crowd('p_cone', [[-9.4, .1, -3.6], [9.2, .1, -3.4, 1], [10.6, .1, -3.7, 2]]).then(q => s.add(q)).catch(() => {})]); this.layout(); await warm(s, this.camera); this.ready = true;
    (async () => { for (const n of TRAFFIC.slice(1)) await vehicle(n).then(q => this.park(n, q)).catch(() => {}); })();
  }
  park(n, q) { q.x = 1e3; q.root.visible = false; q.root.position.set(0, .05, ROAD + .1); this.scene.add(q.root); this.cars[n] = q; }
  /** everything follows the free space beside the cards */
  layout() {
    const c = this.camera, W = innerWidth, H = innerHeight; c.aspect = W / H; c.position.copy(EYE); c.lookAt(AT); c.updateProjectionMatrix(); c.updateMatrixWorld(); const cw = Math.min(W * .345, (H - 110) * .7) * 2 + H * .026, m = Math.max(70, (W - cw) / 2 - 6), d = EYE.distanceTo(AT) + .1, ppm = H / (2 * Math.tan(19 * Math.PI / 180) * d), X = (W / 2 - m * .50) / ppm; this.X = X; this.size = Math.min(m * 1.18, H * .40) / ppm;
    for (const q of [...this.beam.children]) { q.geometry?.dispose(); q.removeFromParent(); } const b = new Batch(), E = X + Math.min(.75, m * .4 / ppm), y = TOP - 1.0, yel = M.paint('#f0ae12'); b.box(E * 2, .10, .95, M.tread, 0, y - .05, 0); for (const z of [-.44, .44]) { b.box(E * 2, .13, .13, yel, 0, y - .16, z); b.box(E * 2, .13, .13, yel, 0, y - .50, z); const n = Math.round(E * 2 / .62); for (let i = 0; i < n; i++) { const x = -E + i * E * 2 / n, x2 = x + E * 2 / n; b.bar([x, y - (i % 2 ? .16 : .50), z], [x2, y - (i % 2 ? .50 : .16), z], .07, yel, 6); } } for (const k of [-1, 1]) b.box(.12, .52, 1.02, stripeMat.red, k * E, y - .3, 0); b.into(this.beam);
  }
  async enter(o = {}) {
    ui.pulse('home', false); this.cards(); const g = guides(), me = g[V.voice.lang]; for (const [l, k] of [['ru', -1], ['en', 1]]) { const q = g[l]; q.leave(); q.stand(this.scene, k * this.X, TOP, .05, this.size, -k * .22); q.show = 1; } this.idle = 0; this.busy = false; if (!o.first && !o.quiet) S.sparkle(3, 5); if (o.quiet) { ui.show(); return; } ui.show('cards');
    if (o.first) { me.wave(2.4); V.say(['hello', 'pick']); setTimeout(() => g[V.voice.lang === 'ru' ? 'en' : 'ru'].wave(1.4), 1500); } else setTimeout(() => { if (!this.busy && !V.voice.now && $('#cards').classList.contains('hide') === false) V.say('pick'); }, 700);
  }
  exit() { this.busy = false; for (const q of Object.values(guides())) q.leave(); }
  /** the four pictures. The lamps show which steps are done; the frame glows on the machine that comes next */
  cards() {
    const n = m => Object.keys(prefs.done[m] || {}).length / LEVELS[m].length, best = [...MACHINES].filter(m => m !== prefs.last).sort((a, b) => n(a) - n(b))[0];
    $('#cards').className = ''; $('#cards').innerHTML = MACHINES.map((m, i) => `<button class="card${m === best ? ' next' : ''}" data-m="${m}" style="--i:${i}" aria-label="${m}"><img src="${url(`cards/${m}.webp`)}" alt="" draggable="false"><span class="bar">${LEVELS[m].map((_, k) => `<i class="${prefs.done[m]?.[k] ? 'on' : ''}"></i>`).join('')}</span></button>`).join('');
  }
  repeat() { V.say('pick'); }
  relang() { guides()[V.voice.lang].wave(1.6); this.bounce(V.voice.lang); }
  async press(id, b) {
    const m = b?.dataset.m; if (!m || this.busy) return; this.busy = true; $('#cards').classList.add('pick'); b.classList.add('me'); S.sparkle(4, 5); guides()[V.voice.lang].cheer(1.4); await Promise.race([V.say('m_' + m), new Promise(r => setTimeout(r, 2600))]); this.go(m, { level: nextLevel(m) });
  }
  /** a hop: that end of the beam goes up, then down again, and the beam comes to rest level */
  bounce(l) { const k = l === 'ru' ? 1 : -1; guides()[l].hop(); S.boing(150, .22); this.tilt.v -= k * .22; setTimeout(() => { this.tilt.v += k * .62; S.thud(3); }, 330); }
  /** a touch on Fox: Russian; on Owl: English. On a truck: its horn. On the title nobody speaks yet */
  down(p, _, title) {
    this.idle = 0; for (const [l, G] of Object.entries(guides())) { if (!G.g.parent) continue; const [x, y1] = this.px(v.copy(G.g.position)), y0 = this.px(v.set(G.g.position.x, G.g.position.y + G.size * 1.15, 0))[1], w = (y1 - y0) * .42; if (Math.abs(p.x - x) > w || p.y < y0 - 12 || p.y > y1 + 22) continue; if (V.voice.lang !== l) $('#' + l).click(); else { this.bounce(l); G.wave(1.2); if (!title && !V.voice.now) V.say('hello'); } return; }
    if (title) return;
    for (const [n, q] of Object.entries(this.cars)) { if (!q.root.visible) continue; const [x, y] = this.px(v.set(q.x, 1.2, ROAD)), w = q.len / 2 * innerHeight / 14; if (Math.abs(p.x - x) < w && Math.abs(p.y - y) < innerHeight * .1) { S.horn(q.F.horn || 220, .4); if (q.lamps.length) S.siren(2, .05); if (!V.voice.now) V.say('v_' + n); return; } }
  }
  px(q) { q.project(this.camera); return [(q.x + 1) / 2 * innerWidth, (1 - q.y) / 2 * innerHeight]; }
  update(dt) {
    this.now += dt; const t = this.tilt; for (let i = 0; i < 3; i++) { const h = dt / 3; t.v += (-26 * t.a - 2.6 * t.v) * h; t.a += t.v * h; } this.beam.rotation.z = t.a; const n = this.now;
    this.camera.position.set(EYE.x + Math.sin(n * .21) * .16, EYE.y + Math.sin(n * .29) * .07, EYE.z); this.camera.lookAt(AT); this.camera.updateMatrixWorld();
    for (const [l, k] of [['ru', -1], ['en', 1]]) { const G = guides()[l]; if (G.g.parent !== this.scene) continue; G.g.position.set(k * this.X * Math.cos(t.a), 1.0 + (TOP - 1.0) * Math.cos(t.a) + k * this.X * Math.sin(t.a), .05); const o = guides()[l === 'ru' ? 'en' : 'ru'], to = o.talking ? o.g.getWorldPosition(v).setY(v.y + 1) : null; G.update(dt, this.camera, to); }
    // trucks drive past, one after another
    const L = Object.keys(this.cars); if (L.length && !L.some(k => Math.abs(this.cars[k].x) < 21)) { const q = this.cars[TRAFFIC.filter(k => this.cars[k])[this.next++ % L.length]]; q.x = -22; q.root.visible = true; } for (const q of Object.values(this.cars)) { if (q.x > 60) continue; q.x += dt * 5.2; q.root.position.x = q.x; q.update(dt, 5.2, 0); if (q.x > 23) { q.x = 1e3; q.root.visible = false; } }
    const j = this.tower.userData; j.jib.rotation.y = -.35 + Math.sin(n * .07) * .55; j.lamp.material.opacity = Math.pow(Math.max(0, Math.sin(n * 2)), 4); this.dusts.update(dt, this.camera);
    if (!$('#cards').classList.contains('hide') && !this.busy && !away()) { this.idle += dt; if (this.idle > 14 && !V.voice.now) { this.idle = 0; V.say('pick'); guides()[V.voice.lang].point(1.8); } }
  }
}
