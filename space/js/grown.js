// The grown-ups' panel (held gear button) and saved settings.
import { voice, stop, say, prime } from './voice.js';
import { setSound, setMusic, sound, unlock, chime, status } from './sound.js';
import { ui } from './ui.js';
const KEY = 'fox-owl-space-v1';
export const prefs = { lang: 'ru', sound: true, music: true, captions: true, low: false, done: {} };
try { Object.assign(prefs, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {}
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch {} };
const $ = s => document.querySelector(s);
const row = (id, label, on) => `<div class="row"><span>${label}</span><button class="sw" id="${id}" aria-pressed="${on}" aria-label="${label}"></button></div>`;
export const grownups = {
  init(h) { this.h = h; sound.on = prefs.sound; sound.music = prefs.music; ui.captions = prefs.captions; if (prefs.low) h.quality('low'); this.mute(); },
  /** a small crossed-out speaker on the gear while the sound is switched off */
  mute() { $('#gear').classList.toggle('mute', !prefs.sound); },
  open() {
    const g = $('#grown'); g.hidden = false;
    g.innerHTML = `<div class="card"><button class="x" id="gx" aria-label="Close">✕</button><h2>For grown-ups</h2>
<p>Tap a planet to fly there, then touch it: each world reacts the way it really behaves. The four big pictures on the left are the rocket builder, Yuri’s flight, Apollo 11 and Bendy space. Yuri is Russian, Neil is English.</p>
${row('g_sound', 'Sound and voice', prefs.sound)}<div class="row"><span>Try the sound<small id="g_how"></small></span><button class="try" id="g_try" aria-label="Try the sound"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.500v15l12.500-7.500z"/></svg></button></div>${row('g_music', 'Background music', prefs.music)}${row('g_cap', 'Show the words that are spoken', prefs.captions)}${row('g_low', 'Simpler graphics (for a slow or warm tablet)', prefs.low)}<p id="g_off"></p>
<h3>What is real and what is squeezed</h3><p>Planet surfaces are real maps from space missions. Orbits, tilts, directions of spin and today’s positions are real. Distances are squeezed so everything fits on the screen, and small worlds are drawn larger; the two buttons on the right show the true distances and true sizes. Time runs faster than in life.</p>
<div id="credits"></div></div>`;
    $('#gx').onclick = () => { g.hidden = true; };
    const sw = (id, k, f) => { $('#' + id).onclick = e => { prefs[k] = !prefs[k]; e.currentTarget.setAttribute('aria-pressed', prefs[k]); save(); f(prefs[k]); }; };
    sw('g_sound', 'sound', v => { setSound(v); if (!v) stop(); this.mute(); how(''); });
    const how = t => { const p = $('#g_how'); if (p) p.textContent = t; };
    $('#g_try').onclick = async () => {
      if (!prefs.sound) { how('Sound is switched off just above.'); return; } unlock(); prime(); how('A bell, then the storyteller…'); chime(); await say('hello');
      how(`Heard nothing? Turn the volume up while it plays, and check for connected headphones or speakers. (Details: ${status()}, voice: ${voice.source})`);
    }; sw('g_music', 'music', setMusic); sw('g_cap', 'captions', v => { ui.captions = v; if (!v) ui.caption(''); }); sw('g_low', 'low', v => this.h.quality(v ? 'low' : 'auto'));
    offline.show(); import('./credits.js').then(m => { const c = $('#credits'); if (c) c.innerHTML = m.default; });
  },
};

/** is everything saved on this device yet? sw.js tells us how far it has got */
export const offline = {
  n: 0, of: 0, ok: false, bad: false,
  start() {
    if (window.claude || !window.isSecureContext || !('serviceWorker' in navigator)) return; const S = navigator.serviceWorker;
    S.addEventListener('message', e => { const d = e.data; if (d?.space) { Object.assign(this, d.space); this.show(); } });
    if (matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches) navigator.storage?.persist?.().catch(() => {});
    S.register('sw.js').then(r => { this.reg = r; const ask = () => (r.active || r.waiting || r.installing)?.postMessage('space?'); ask(); r.addEventListener('updatefound', ask); }).catch(() => { this.bad = true; });
  },
  show() {
    const p = $('#g_off'); if (!p) return; if (window.claude) { p.textContent = 'This copy needs the internet.'; return; }
    p.textContent = this.ok ? 'Works without internet: everything is saved on this device.' : this.of && this.n < this.of ? `Saving for use without internet: ${Math.floor(this.n / this.of * 100)}%. Keep this open until it is done.` : this.bad ? 'Not saved for use without internet yet. Open it again while online.' : '';
  },
};
