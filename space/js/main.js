// Start-up, the frame loop, and moving between places.
import { R, view, grade, render, resize, measure, clock, DEBUG, loading, onResize, setQuality } from './gl.js';
import { input, here } from './input.js';
import { ui } from './ui.js';
import * as V from './voice.js';
import * as S from './sound.js';
import { Explore } from './explore.js';
import { grownups, offline, prefs, save } from './grown.js';

const $ = s => document.querySelector(s);
resize();
let cur = null, busy = false, started = false; const places = {}; const LOAD = {
  bendy: () => import('./bendy.js'), launch: () => import('./launch.js'), surface: () => import('./surface.js'), vostok: () => import('./vostok.js'), apollo: () => import('./apollo.js'),
};
const tween = (o, k, to, s) => new Promise(done => { const from = o[k], t0 = performance.now(); const f = () => { const t = Math.min(1, (performance.now() - t0) / (s * 1000)); o[k] = from + (to - from) * t; t < 1 ? requestAnimationFrame(f) : done(); }; DEBUG ? (o[k] = to, done()) : f(); });
/** go somewhere, with a short fade */
export async function go(name, args = {}) {
  if (busy) return; busy = true; V.stop(); ui.nohand(); input.target = null;
  try {
    await tween(grade, 'fade', 1, .38); ui.caption(''); ui.name(null); ui.act(''); ui.side(''); ui.right('');
    const next = (!places[name]?.dispose && places[name]) || (places[name] = new ((await LOAD[name]()).default)(go));
    const old = cur; cur?.exit?.(); cur = next; if (old?.dispose) { old.dispose(); for (const k in places) if (places[k] === old) delete places[k]; } document.body.dataset.place = name; await cur.enter(args); input.target = cur;
  } catch (e) { console.error(e); if (cur !== places.explore) { cur = places.explore; cur.enter({}); } document.body.dataset.place = 'explore'; input.target = cur; }
  busy = false; here(); tween(grade, 'fade', 0, .6);
}
const ex = places.explore = new Explore(); cur = ex; ex.go = go;

ui.init({
  world: id => cur.goto?.(id),
  lang: l => { if (V.voice.lang === l && started) { V.say('hello'); return; } V.setLang(l); prefs.lang = l; save(); ui.lang(); cur.relang?.(); if (started && !cur.relang) V.say('hello'); },
  press: (id, b) => {
    if (id === 'a_build') go('launch'); else if (id === 'a_vostok') go('vostok'); else if (id === 'a_apollo') go('apollo'); else if (id === 'a_bendy') go('bendy');
    else if (id === 'landBtn') go('surface', { world: ex.solar.at, from: 'explore' });
    else if (id === 'home' && cur !== ex) { if (cur.back?.()) return; go('explore', { world: cur.returnTo }); }
    else cur.press?.(id, b);
  },
  grown: () => grownups.open(),
});
V.voice.onsay = t => ui.caption(t); V.voice.onend = () => ui.caption('');
grownups.init({ quality: setQuality });
V.voice.lang = prefs.lang; ui.lang(); ui.show();

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame); if (window.__hold) return;
  const dt = Math.min(.05, (now - last) / 1000); last = now; clock.value += dt; measure(dt);
  cur.update(dt); render(cur.scene, cur.camera, clock.value, cur.over);
}
ex.solar.rig.dist = ex.solar.rig.tdist = 190; ex.solar.rig.drift = .03; ex.solar.rig.pitch = ex.solar.rig.tpitch = .32;
requestAnimationFrame(frame);

// ---- title ----
const play = $('#play'); const tick = setInterval(() => { const k = loading.total ? loading.done / loading.total * 100 : 0; play.style.setProperty('--k', k); if (k >= 100) { clearInterval(tick); if (!DEBUG) offline.start(); play.classList.remove('wait'); play.classList.add('pulse'); } }, 120);
export async function start() {
  if (started) return; started = true; S.unlock(); V.prime(); S.sparkle(7, 3); $('#title').classList.add('off'); V.useClaude(); await V.ready; setTimeout(V.fetchAll, 4000);
  awake();
  input.target = ex; ex.solar.home(3.2); ex.show(); if (document.documentElement.requestFullscreen && matchMedia('(pointer:coarse)').matches) document.documentElement.requestFullscreen().catch(() => {});
  if (await V.say('hello') && await V.say('intro') && !ex.solar.at) { ui.handAt('#ribbon [data-id=earth]'); await V.say('pick'); setTimeout(() => ui.nohand(), 900); }
}
play.addEventListener('click', start);
// the screen stays on while somebody plays; five minutes after the last touch the tablet may go to sleep as usual
let lock = null;
function awake() {
  const on = started && !document.hidden && performance.now() - input.last < 300000;
  if (on && !lock && navigator.wakeLock) { const mine = lock = {}; navigator.wakeLock.request('screen').then(l => { mine.l = l; l.addEventListener('release', () => { if (lock === mine) lock = null; }); if (lock !== mine) l.release(); }).catch(() => { if (lock === mine) lock = null; }); }
  if (!on && lock) { lock.l?.release().catch(() => {}); lock = null; }
}
setInterval(awake, 15000); addEventListener('pointerdown', () => { if (!lock) setTimeout(awake, 0); }, true); document.addEventListener('visibilitychange', awake);
document.addEventListener('visibilitychange', () => { if (document.hidden && !/recorded|player/.test(V.voice.source)) V.stop(); }); // recorded lines wait and go on where they stopped
window.app = { get cur() { return cur; }, get scene() { return cur; }, go, start, ex, solar: ex.solar, tricks: ex.tricks, view, grade, clock, loading, R, ui, V, places, step(n = 1, dt = 1 / 30) { for (let i = 0; i < n; i++) { clock.value += dt; cur.update(dt); } render(cur.scene, cur.camera, clock.value, cur.over); } };
import('three').then(T => { window.app.T = T; });
