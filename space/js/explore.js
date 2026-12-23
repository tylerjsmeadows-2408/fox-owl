// Flying around the solar system: what is said, which buttons show, and what taps do.
import { away } from './input.js';
import { Solar } from './solar.js';
import { Tricks } from './tricks.js';
import { ui } from './ui.js';
import { say, stop, voice } from './voice.js';
import { factsOf, L } from './lines.js';
import { byId, moonsOf, MOONCOUNT } from './data.js';
import { view, grade } from './gl.js';
import * as S from './sound.js';
const wait = s => new Promise(r => setTimeout(r, s * 1000));
export const LANDABLE = id => { const b = byId[id]; return b && id !== 'sun' && !b.gas && id !== 'comet' && id !== 'titan-'; };
export class Explore {
  constructor() { this.solar = new Solar(); this.tricks = new Tricks(this.solar); this.scene = this.solar.scene; this.camera = this.solar.camera; this.n = 0; this.seen = {}; this.idle = 0; this.solar.listeners = { focus: id => this.focus(id), rub: () => { this.idle = 0; ui.nohand(); }, trick: () => { ui.nohand(); } }; }
  enter(a = {}) { Object.assign(grade, { exposure: 1, bloom: .55, tone: 0, vignette: .28, sat: 1 }); grade.tint.set(1, 1, 1); S.mood(.5); if (a.world) this.solar.visit(a.world, { time: .01, again: true }); else if (!a.quiet) { this.show(); } }
  exit() { this.n++; stop(); ui.nohand(); ui.caption(''); this.solar.worlds[this.solar.at]?.detail(false); }
  show() { const at = this.solar.at; if (!at) ui.show('dock', 'tools', 'ribbon'); else ui.show('home', 'ribbon', 'moons', 'name', ...(LANDABLE(at) ? ['land'] : [])); }
  // ---- arriving somewhere ----
  async focus(id) {
    const my = ++this.n; this.idle = 0; this.hinted = 0; stop(); ui.nohand(); this.clearViews(id); const b = byId[id];
    ui.current(b?.moon ? b.of : id || ''); this.show();
    if (!id) { ui.name(null); return; }
    this.tricks.arrive(id); ui.name(id, b?.col || '#a9c4ff'); const planet = b?.moon ? b.of : id; ui.moons(moonsOf(planet).length ? planet : null, id); S.whoosh(1.5, .16);
    const c = this.seen[id] = (this.seen[id] || 0) + 1, facts = factsOf(id); await wait(.9); if (my !== this.n) return;
    if (!await say(facts[(c - 1) % facts.length])) return; await wait(.35); if (my !== this.n) return;
    if (c <= 2) await this.hint(my);
  }
  async hint(my = this.n) {
    const id = this.solar.at, b = byId[id]; if (!b) return; const k = b.rings ? 'harp' : b.rub === 'stir' && b.gas ? 'stir' : b.rub === 'storm' ? 'storm' : b.rub === 'wipe' ? 'wipe' : b.tap; const key = { bolt: 'stir' }[k] || k;
    const X = innerWidth / 2, Y = innerHeight * .47, H = innerHeight, tapKind = ['meteor', 'aurora', 'flop', 'heart', 'flare', 'volcano', 'crack', 'geyser'].includes(key);
    if (id === 'uranus') { ui.hand('tap', X, Y); await say('h_flop'); } else if (id === 'neptune') { ui.hand(arc(X, Y, H, .16)); await say('h_wind'); }
    else { ui.hand(tapKind ? 'tap' : key === 'harp' ? this.ringPath() : arc(X, Y, H, .15), X + H * .04, Y); await say('h_' + key); }
    if (my === this.n) { await wait(1.2); if (my === this.n) ui.nohand(); }
  }
  ringPath() { const s = this.solar, w = s.worlds.saturn, v = (q, a) => { const p = w.wpos.clone().set(Math.cos(a) * q * w.r, 0, Math.sin(a) * q * w.r).applyMatrix4(w.tilt.matrixWorld).project(s.camera); return [(p.x * .5 + .5) * innerWidth, (.5 - p.y * .5) * innerHeight]; }; let A = 0, m = -1e9; for (let a = 0; a < 6.28; a += .1) { const p = v(2, a), k = p[1] - Math.abs(p[0] - innerWidth * .3) * .5; if (k > m) { m = k; A = a; } } return [1.3, 1.55, 1.8, 2.05, 2.25].map(q => v(q, A)); }
  // ---- fingers ----
  down(p) { this.idle = 0; ui.nohand(); this.held = this.tricks.down(p); if (!this.solar.at) this.solar.rig.drift = 0; }
  move(p, n) { this.idle = 0; if (n > 1) return; if (this.held && this.tricks.move(p)) return; this.solar.drag(p); }
  up(p, n) { const h = this.tricks.up(p); if (!h && !n && Math.abs(p.vx) > 60) this.solar.rig.fling(p.vx); this.held = false; if (!this.solar.at && !this.solar.line) this.solar.rig.drift = .018; }
  pinch(k, dx, dy) { this.idle = 0; this.solar.rig.zoom(k); this.solar.rig.drag(dx, dy); }
  tap(p) {
    const s = this.solar, h = s.pick(p.x, p.y); if (s.rig.fl && s.rig.fl.t < .7) return;
    if (!h) { const w = s.at && s.worlds[s.at]; if (w && this.tricks.tap(s.at, p)) return; S.click(); return; }
    if (h.id.startsWith('craft:')) { const k = h.id.slice(6); S.sparkle(4, 8); ui.name(k, '#cfe0ff'); this.n++; say(k); return; }
    if (h.id === s.at) { if (h.id === 'comet') { S.sparkle(7); return; } this.tricks.tap(h.id, p); return; }
    this.goto(h.id);
  }
  goto(id) { const s = this.solar; if (s.line) { S.chime(S.note(5)); if (id !== 'sun') { ui.show('home', 'tools', 'ribbon', 'name'); ui.name(id, byId[id].col); } this.n++; say(id); return; } if (s.at === id) { this.tricks.tap(id, { x: innerWidth / 2, y: innerHeight * .47 }) || S.chime(); return; } S.chime(S.note(4 + (Object.keys(this.seen).length % 6))); try { s.visit(id); } catch (e) { console.error(e); s.at = null; s.home(); } }
  // ---- buttons ----
  press(id) {
    const s = this.solar;
    if (id === 'home') { if (s.line || s.farOn) { this.clearViews(); this.show(); ui.name(null); return; } this.goHome(); }
    else if (id === 'countBtn') this.countMoons();
    else if (id === 't_glasses') { const on = !s.glasses; this.clearViews('x', 'glasses'); s.setGlasses(on); ui.toggle('t_glasses', on); this.n++; if (on) { S.sparkle(8, 3); say(['glasses', 'glasses2']); } else stop(); }
    else if (id === 't_far') { const on = !s.farOn; this.clearViews('x', 'far'); s.setFar(on); ui.toggle('t_far', on); this.n++; if (on) { S.whoosh(4, .2); say(['far', 'far2']); } else say('near'); }
    else if (id === 't_sizes') { const on = !s.sizesOn; this.clearViews('x', 'sizes'); s.setSizes(on); ui.toggle('t_sizes', on); this.n++; S.whoosh(1.6, .2); if (on) { ui.show('home', 'tools', 'ribbon', 'name'); say('sizes'); } else { ui.name(null); stop(); this.show(); } }
    else if (id === 't_fast') { s.boost = s.boost > 1 ? 1 : 5; ui.toggle('t_fast', s.boost > 1); this.n++; S.whoosh(.8, .2, s.boost > 1); if (s.boost > 1) say('fast'); else stop(); }
  }
  clearViews(id, keep) { const s = this.solar; if (s.glasses && keep !== 'glasses' && (id === 'x' || id === undefined || !id)) { s.setGlasses(false); ui.toggle('t_glasses', false); } if (s.farOn && keep !== 'far' && (id === 'x' || !id)) { s.setFar(false); ui.toggle('t_far', false); } if (s.sizesOn && keep !== 'sizes') { s.setSizes(false); ui.toggle('t_sizes', false); } if (s.boost > 1 && id && id !== 'x') { s.boost = 1; ui.toggle('t_fast', false); } }
  goHome() { this.solar.home(); this.n++; S.whoosh(1.4, .16, false); say('home'); }
  async countMoons() {
    const s = this.solar, at = byId[s.at], planet = at?.moon ? at.of : s.at, list = moonsOf(planet); if (!list.length) return; const my = ++this.n; ui.nohand(); if (at?.moon) { s.visit(planet); this.n = my; } const bs = [...document.querySelectorAll('#moons [data-id]')]; bs.forEach(b => b.classList.remove('done', 'hit'));
    if (!await say('howmany') || my !== this.n) return;
    for (let i = 0; i < list.length; i++) { bs[i]?.classList.add('done', 'hit'); S.pluck(S.note(3 + i), .3); s.worlds[list[i].id].glowT = 1; const ok = await say('n' + (i + 1), { quiet: true }); setTimeout(() => bs[i]?.classList.remove('hit'), 160); if (!ok || my !== this.n) return; }
    const sp = s.worlds[planet].specks; if (sp && L['m_' + planet]) { sp.userData.u.pop.value = 1.6; S.sparkle(12, 4); s.rig.tdist = Math.min(s.rig.max, s.rig.tdist * 1.9); await say('m_' + planet); } else S.sparkle(5, 7);
  }
  update(dt) {
    this.solar.update(dt); this.tricks.update(dt);
    for (const id of Object.keys(this.solar.worlds)) { const w = this.solar.worlds[id]; if (w.glowT > 0) { w.glowT -= dt * 1.1; w.u.glow.value = Math.max(0, w.glowT) * 1.4; } }
    // a gentle nudge when nothing has been touched for a while
    if (!voice.now && !this.solar.rig.fl && !away()) { this.idle += dt; const at = this.solar.at; if (at && this.idle > 13 && !this.hinted) { this.hinted = 1; this.nudge(at); } else if (at && this.idle > 32 && this.hinted === 1) { this.hinted = 2; if (LANDABLE(at)) { ui.handAt('#landBtn'); say('h_land').then(() => setTimeout(() => ui.nohand(), 900)); } } else if (!at && this.idle > 14 && !this.solar.line && !this.solar.farOn) { this.idle = -16; const ids = ['earth', 'saturn', 'mars', 'jupiter']; ui.handAt(`#ribbon [data-id=${ids[Math.random() * 4 | 0]}]`); say('pick').then(() => setTimeout(() => ui.nohand(), 1200)); } }
  }
  async nudge(at) { const f = factsOf(at), c = this.seen[at] = (this.seen[at] || 0) + 1; const my = this.n; if (f.length > 1) { if (!await say(f[(c - 1) % f.length])) return; } if (my === this.n) this.hint(my); }
}
const arc = (x, y, H, r) => Array.from({ length: 9 }, (_, i) => [x + (i / 8 - .5) * H * r * 2.4, y + Math.sin(i * 1.3) * H * r * .55]);
