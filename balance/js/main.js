// Start-up, the frame loop, and moving between the machines.
import { R, view, grade, render, resize, measure, clock, DEBUG, loading, setQuality, within } from './gl.js';
import { input, here } from './input.js';
import { ui } from './ui.js';
import * as V from './voice.js';
import * as S from './sound.js';
import { Home } from './home.js';
import { grownups, offline, prefs, save, nextLevel } from './grown.js';

const $ = s => document.querySelector(s);
resize(); await Promise.all(['700 40px Andika', '400 40px Andika'].map(f => document.fonts.load(f, '0123Аа'))).catch(() => {});
let cur = null, busy = false, started = false, lock = null, opened; const built = new Promise(r => { opened = r; }), places = {}, LOAD = { bridge: () => import('./bridge.js'), crane: () => import('./crane.js'), rocket: () => import('./rocket.js'), ferry: () => import('./ferry.js') };
const tween = (o, k, to, s) => new Promise(done => { const from = o[k], t0 = performance.now(); const f = () => { const t = Math.min(1, (performance.now() - t0) / (s * 1000)); o[k] = from + (to - from) * t; t < 1 ? requestAnimationFrame(f) : done(); }; DEBUG ? (o[k] = to, done()) : f(); });
/** go somewhere, with a short fade */
export async function go(name, args = {}) {
  if (busy) return; busy = true; V.stop(); ui.nohand(); input.target = null;
  try {
    await tween(grade, 'fade', 1, .35); ui.caption(''); ui.act(''); ui.board([], []); ui.show(); const old = cur; old?.exit?.(); if (old !== places.home && old !== places[name]) { if (old) render(old.scene, old.camera, clock.value); /* the last picture is black */ old?.off?.(); old?.dispose?.(); if (old) old.ready = false; /* nothing left to draw */ for (const k in places) if (places[k] === old) delete places[k]; }
    if (name !== 'home' && !places[name]) curtain(name); cur = places[name] ||= new ((await within(LOAD[name](), 40000)).default)(go); document.body.dataset.place = name; await cur.enter(args); input.target = cur.touch || cur;
  } catch (e) { // it cannot be opened, or the old place cannot be left: home always works
    console.error(e); for (const k in places) if (k !== 'home') delete places[k]; cur = places.home = home; document.body.dataset.place = 'home'; input.target = home; try { await home.enter({}); } catch (e) { console.error(e); }
  }
  busy = false; here(); curtain(null); tween(grade, 'fade', 0, .5);
}
/** while a machine is being fetched: its picture, and an “=” whose two bars fill up together */
let cu = 0; function curtain(name) {
  clearInterval(cu); const e = $('#load'); if (!name) { e.classList.add('hide'); return; } const d0 = loading.done, t0 = performance.now(); e.style.setProperty('--k', 0); e.style.setProperty('--pic', `url("${new URL(`cards/${name}.webp`, location.href).href}")`);
  cu = setInterval(() => { if (performance.now() - t0 > 250) e.classList.remove('hide'); const all = loading.total - d0, k = all ? (loading.done - d0) / all : 0; e.style.setProperty('--k', Math.max(+e.style.getPropertyValue('--k'), k * .94)); }, 90);
}
const home = places.home = cur = new Home(go);

ui.init({
  lang: l => { const same = V.voice.lang === l; if (!same) { V.setLang(l); prefs.lang = l; save(); ui.lang(); cur.relang?.(); } if (!started) return; if (cur.repeat && !same) cur.repeat(); else if (cur.repeat) cur.repeat(); },
  press: (id, b) => { if (id === 'home') { if (cur !== home) go('home'); } else if (id === 'steps') cur.ladder?.(); else cur.press?.(id, b); },
  board: b => cur.boardTap?.(b), grown: () => grownups.open(),
});
V.voice.onsay = t => ui.caption(t); V.voice.onend = () => ui.caption('');
grownups.init({ quality: setQuality, play: async (m, a) => { S.unlock(); V.prime(); await built; if (!started) begin(); go(m, a); } }); // the gear can be held while the title is still loading
V.voice.lang = prefs.lang; ui.lang(); ui.show();
for (;;) try { await home.build(); break; } catch (e) { console.error(e); home.scene.clear(); await new Promise(r => setTimeout(r, 4000)); } // no network at the start: go on as soon as it is back
home.enter({ quiet: true }); input.target = { down: p => home.down(p, 1, true) };

let last = performance.now(), sick = 0;
function frame(now) {
  requestAnimationFrame(frame); if (window.__hold) return;
  const dt = Math.min(.05, (now - last) / 1000); last = now; clock.value += dt; measure(dt);
  if (busy && !cur.ready) return;
  // a fault in a machine must not freeze the game: when it lasts, back to the four machines
  try { cur.update(dt); render(cur.scene, cur.camera, clock.value, cur.over); sick = 0; } catch (e) { if (!sick) console.error(e); if (++sick % 30 === 0) go('home'); }
}
requestAnimationFrame(frame);

// ---- title ----
const play = $('#play'); const tick = setInterval(() => { const k = loading.total ? loading.done / loading.total * 100 : 0; play.style.setProperty('--k', k); if (k >= 100) { clearInterval(tick); if (!DEBUG) offline.start(); play.classList.remove('wait'); play.classList.add('pulse'); } }, 120);
function begin() { started = true; S.unlock(); V.prime(); $('#title').classList.add('off'); V.useClaude(); V.ready.then(() => setTimeout(V.fetchAll, 4000)); awake(); if (document.documentElement.requestFullscreen && matchMedia('(pointer:coarse)').matches) document.documentElement.requestFullscreen().then(() => screen.orientation?.lock?.('landscape')).catch(() => {}); }
export async function start() { if (started) return; begin(); S.sparkle(6, 3); input.target = home.touch || home; await Promise.race([V.ready, new Promise(r => setTimeout(r, 3000))]); home.enter({ first: true }); }
play.addEventListener('click', start);
// the screen stays on while somebody plays; five minutes after the last touch the tablet may go to sleep as usual
const mayWake = !!navigator.wakeLock && document.featurePolicy?.allowsFeature?.('screen-wake-lock') !== false; // inside another page it is often not allowed
function awake() {
  const on = started && !document.hidden && performance.now() - input.last < 300000;
  if (on && !lock && mayWake) { const mine = lock = {}; navigator.wakeLock.request('screen').then(l => { mine.l = l; l.addEventListener('release', () => { if (lock === mine) lock = null; }); if (lock !== mine) l.release(); }).catch(() => { if (lock === mine) lock = null; }); }
  if (!on && lock) { lock.l?.release().catch(() => {}); lock = null; }
}
setInterval(awake, 15000); addEventListener('pointerdown', () => { if (!lock) setTimeout(awake, 0); }, true); document.addEventListener('visibilitychange', awake);
document.addEventListener('visibilitychange', () => { if (document.hidden && !/recorded|player/.test(V.voice.source)) V.stop(); }); // recorded lines wait and go on where they stopped
window.app = { get cur() { return cur; }, get busy() { return busy; }, go, start, begin, view, grade, clock, loading, R, ui, V, S, prefs, places, nextLevel, step(n = 1, dt = 1 / 30) { for (let i = 0; i < n; i++) { clock.value += dt; cur.update(dt); } render(cur.scene, cur.camera, clock.value, cur.over); } };
import('three').then(T => { window.app.T = T; }); opened(); for (const f of Object.values(LOAD)) f().catch(() => {}); // the machines' code, so that it is there when he picks one
