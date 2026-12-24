// The grown-ups' panel (held gear button) and saved settings. Progress stays on this device.
import { voice, stop, say, prime, useClaude } from './voice.js';
import { setSound, setMusic, sound, unlock, chime, status } from './sound.js';
import { ui } from './ui.js';
import { LEVELS, MACHINES } from './levels.js';
const KEY = 'fox-owl-balance-v1';
/** done: { bridge: { 0: 2, 1: 1 } } — 2 = mastered, 1 = finished with help */
export const prefs = { lang: 'ru', sound: true, music: true, captions: false, low: false, done: {}, last: null };
try { Object.assign(prefs, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {}
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch {} };
/** the first level of a machine that is not finished yet (the last one when all are) */
export const nextLevel = m => { const d = prefs.done[m] || {}, i = LEVELS[m].findIndex((_, k) => !d[k]); return i < 0 ? LEVELS[m].length - 1 : i; };
const $ = s => document.querySelector(s), NAMES = { bridge: 'Truck bridge', crane: 'Crane', rocket: 'Rocket', ferry: 'Car ferry' };
const row = (id, label, on) => `<div class="row"><span>${label}</span><button class="sw" id="${id}" aria-pressed="${on}" aria-label="${label}"></button></div>`;
const seq = lv => lv.turns.slice(0, 5).map(t => { const s = a => a.join(' + ') || '?'; return t.open === 'L' ? `${t.L.length ? s(t.L) + ' + ?' : '?'} = ${s(t.R)}` : `${s(t.L)} = ${t.R.length ? s(t.R) + ' + ?' : '?'}`; }).filter((x, i, a) => a.indexOf(x) === i).join(', ');
export const grownups = {
  init(h) { this.h = h; sound.on = prefs.sound; sound.music = prefs.music; ui.captions = prefs.captions; if (prefs.low) h.quality('low'); this.mute(); },
  /** a small sign on the gear when the sound is switched off, so that nobody has to wonder */
  mute() { $('#gear').classList.toggle('mute', !prefs.sound); },
  open() {
    const g = $('#grown'); g.hidden = false; this.draw(g); g.querySelector('.card').scrollTop = 0;
  },
  draw(g) {
    g.innerHTML = `<div class="card"><button class="x" id="gx" aria-label="Close">✕</button><h2>For grown-ups</h2>
<p>Each machine works only when both sides are equal. That is the whole idea of “=”: not “now comes the answer”, but “the same on both sides”. A wrong load is never an error. The machine simply tips, and he can see which way.</p>
${row('g_sound', 'Sound and voice', prefs.sound)}<div class="row"><span>Try the sound<small id="g_how"></small></span><button class="try" id="g_try" aria-label="Try the sound"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.500v15l12.500-7.500z"/></svg></button></div>${row('g_music', 'Background music', prefs.music)}${row('g_cap', 'Show the words that are spoken', prefs.captions)}${row('g_low', 'Simpler graphics (for a slow or warm tablet)', prefs.low)}<p id="g_off"></p>
<h3>Levels</h3><p><small>Tap one to start it. Yellow = finished.</small></p>
${MACHINES.map(m => `<p><b>${NAMES[m]}</b></p><div class="lv">${LEVELS[m].map((l, i) => `<button data-m="${m}" data-i="${i}" class="${prefs.done[m]?.[i] ? 'done' : ''}" title="${l.about.replace(/"/g, '”')}"><b>${i + 1}</b> &nbsp;${l.free ? `all ways to make ${l.n}` : seq(l)}</button>`).join('')}<button data-m="${m}" data-i="free"><b>Free play</b>: both sides open</button></div>`).join('')}
<h3>Questions worth asking him</h3>
<ul><li>«Как ты узнал?» — “How do you know?” Ask it when he is right, not only when he is stuck.</li><li>«А по-другому можно?» — “Is there another way?” Three is two and one, and also one and one and one.</li><li>Before he lets go: «Какая сторона опустится?» — “Which side will go down?” Guessing first is where the thinking happens.</li><li>Point at the sign: «Что это значит?» — “What does this mean?” The answer you hope for is «поровну», “the same”, not “the answer”.</li><li>Away from the screen: build the same towers from blocks or LEGO. The colours here are those of Cuisenaire rods, so a real set matches.</li></ul>
<h3>If it is too easy or too hard</h3><p>Too easy: open a later level above. Each machine has its own ladder, so he can be on ten at the bridge and on five at the crane. Too hard: go one level back and let him explain it to you. Ten minutes is plenty for one day.</p>
<div id="credits"></div><p><button class="lvreset" id="g_reset" style="min-height:44px;padding:5px 14px;border-radius:12px;background:#efe2c8">Forget all progress</button></p></div>`;
    $('#gx').onclick = () => { g.hidden = true; };
    const sw = (id, k, f) => { $('#' + id).onclick = e => { prefs[k] = !prefs[k]; e.currentTarget.setAttribute('aria-pressed', prefs[k]); save(); f(prefs[k]); }; };
    const how = t => { const p = $('#g_how'); if (p) p.textContent = t; };
    sw('g_sound', 'sound', v => { setSound(v); if (!v) stop(); this.mute(); how(''); }); sw('g_music', 'music', setMusic); sw('g_cap', 'captions', v => { ui.captions = v; if (!v) ui.caption(''); }); sw('g_low', 'low', v => this.h.quality(v ? 'low' : 'auto'));
    for (const b of g.querySelectorAll('.lv button')) b.onclick = () => { g.hidden = true; const i = b.dataset.i; this.h.play(b.dataset.m, i === 'free' ? { free: true } : { level: +i }); };
    $('#g_try').onclick = async () => {
      if (!prefs.sound) { how('Sound is switched off just above.'); return; } unlock(); prime(); useClaude(); how(`A bell, then ${voice.lang === 'ru' ? 'Fox' : 'Owl'} says hello…`); chime();
      for (let i = 0; i < 4 && !await say('hello'); i++); // a sentence of the game may cut in: then once more
      how(`Heard nothing? Turn the volume up while it plays, and check for connected headphones or speakers. (Details: ${status()}, voice: ${voice.source})`);
    };
    let sure = false; $('#g_reset').onclick = e => { if (!sure) { sure = true; e.currentTarget.textContent = 'Really forget? Tap once more'; return; } prefs.done = {}; save(); this.draw(g); };
    offline.show(); import('./credits.js').then(m => { const c = $('#credits'); if (c) c.innerHTML = m.default; }).catch(() => {});
  },
};

/** is everything saved on this device yet? sw.js tells us how far it has got */
export const offline = {
  n: 0, of: 0, ok: false, bad: false,
  start() {
    if (window.claude || !window.isSecureContext || !('serviceWorker' in navigator)) return; const S = navigator.serviceWorker;
    S.addEventListener('message', e => { const d = e.data; if (d?.balance) { Object.assign(this, d.balance); this.show(); } });
    if (matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches) navigator.storage?.persist?.().catch(() => {});
    S.register('sw.js').then(r => { this.reg = r; const ask = () => (r.active || r.waiting || r.installing)?.postMessage('balance?'); ask(); r.addEventListener('updatefound', ask); }).catch(() => { this.bad = true; });
  },
  show() {
    const p = $('#g_off'); if (!p) return; if (window.claude) { p.textContent = 'This copy needs the internet.'; return; }
    p.textContent = this.ok ? 'Works without internet: everything is saved on this device.' : this.of && this.n < this.of ? `Saving for use without internet: ${Math.floor(this.n / this.of * 100)}%. Keep this open until it is done.` : this.bad ? 'Not saved for use without internet yet. Open it again while online.' : '';
  },
};
