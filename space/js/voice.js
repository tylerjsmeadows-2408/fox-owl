// The storyteller. Recorded lines when we have them, otherwise the device's own voice.
import { L } from './lines.js';
import { url } from './gl.js';
import { duck, ctx, sound, reverb, voiceBus, running, wake, wav, apple } from './sound.js';
export const voice = { lang: 'ru', on: true, now: null, onsay: () => {}, onend: () => {}, source: 'none' };
let files = null, token = 0, cur = null, claudeTts = null;
const GONE = { stop() {}, done: Promise.resolve() };
// voice.json says where each line lives: key: [pack, first byte, bytes, seconds]. A pack is a row of small MP3s, one per line,
// kept packed in memory; a line is decoded only when it is spoken.
const packs = new Map(), lines = new Map();
export const ready = fetch(url('voice/voice.json')).then(r => r.ok ? r.json() : null).then(j => { files = j; if (j) pack(voice.lang, j[voice.lang]?.hello?.[0]); }).catch(() => {});
const idx = () => voice.lang === 'ru' ? 0 : 1;
export const text = (k, lang) => (L[k] || [k, k])[lang ? (lang === 'ru' ? 0 : 1) : idx()];

export function stop() { token++; if (cur) { const c = cur; cur = null; c.stop(); } duck(false); voice.now = null; voice.onend(); }
/** Say a line. Resolves true when finished, false if something else interrupted it. */
export function say(key, o = {}) {
  if (Array.isArray(key)) return key.reduce((p, k) => p.then(ok => ok ? say(k, o) : false), Promise.resolve(true));
  stop(); const my = token, t = text(key, o.lang); voice.now = key; if (!o.quiet) voice.onsay(t, key);
  return new Promise(done => {
    let over = false; const end = ok => { if (over) return; over = true; clearTimeout(guard); if (my === token) { cur = null; voice.now = null; duck(false); voice.onend(); } done(ok && my === token); };
    let guard = setTimeout(() => end(true), 2500 + t.length * 130); // never wait for ever
    // screen switched off in the middle: the sound stands still, and the line goes on when the tablet wakes up. A line cut off by a broken sound engine is said again.
    let again = 1, playing = null; const watch = h => { let tries = 8; clearTimeout(guard); const look = () => { if (over) return; const left = h.sec + 1.2 - h.at(), run = h.run(); if (left <= .05) { h.stop(); end(true); return; } if (h.gone?.() && again-- > 0) { playing = null; h.stop(); begin(); return; }
      if (run || document.hidden || tries-- > 0) { if (!run && !document.hidden) h.go(); guard = setTimeout(look, run ? Math.min(1500, left * 1000) : 300); } else { h.stop(); end(true); } }; guard = setTimeout(look, 1000); };
    cur = { stop: () => end(false) };
    if (voice.instant) { (voice.pace ? voice.pace(t) : Promise.resolve()).then(() => end(true)); return; } // tests
    if (!voice.on || !sound.on) { setTimeout(() => end(true), o.fast ? 200 : 700 + t.length * 55); return; }
    const begin = () => { duck(true); play(key, t, o, my).then(h => { if (!h) { setTimeout(() => end(true), 700 + t.length * 55); return; } if (my !== token || over) { h.stop(); return; } playing = h; if (h.sec) watch(h); cur = { stop: () => { h.stop(); end(false); } }; h.done.then(() => { if (h === playing) end(true); }); }).catch(() => setTimeout(() => end(true), 600 + t.length * 50)); };
    begin();
  });
}
async function play(key, t, o, my) {
  const lang = o.lang || voice.lang, f = files?.[lang]?.[key];
  // a recorded line: through the sound engine, or, where that is silenced or will not start, through an ordinary audio player
  if (f) for (const how of apple ? [tape, clip] : [clip, tape]) { const h = await how(lang, f, o, my).catch(() => null); if (my !== token) { h?.stop(); return GONE; } if (h) { voice.source = how === clip ? 'recorded' : 'player'; return h; } }
  if (claudeTts) {
    voice.source = 'claude'; let other = null;
    return { stop() { try { claudeTts.stop(); } catch {} other?.stop(); }, done: claudeTts.speak(t, { language: lang, voice: lang === 'ru' ? 'buttery' : 'airy', rate: .95 }).catch(async () => { if (my === token && (other = await device(t, lang))) await other.done; }) };
  }
  return device(t, lang);
}
function pack(lang, name) {
  const k = lang + '/' + name; if (!name) return Promise.resolve(null);
  if (!packs.has(k)) packs.set(k, fetch(url('voice/' + k)).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).catch(() => { packs.delete(k); return null; }));
  return packs.get(k);
}
async function line(lang, [name, at, len]) {
  const k = lang + '/' + name + '/' + at; let b = lines.get(k); if (b) { lines.delete(k); lines.set(k, b); return b; }
  const p = await pack(lang, name); if (!p) return null;
  try { b = await ctx().decodeAudioData(p.slice(at, at + len)); } catch { return null; }
  lines.set(k, b); if (lines.size > 14) lines.delete(lines.keys().next().value); return b;
}
/** fetch the rest of this language quietly, one pack after another, so no line has to wait for the network */
export async function fetchAll() { await ready; const l = voice.lang; if (!files?.[l]) return; for (const n of new Set(Object.values(files[l]).map(f => f[0]))) { if (voice.lang !== l) return; await pack(l, n); await new Promise(r => setTimeout(r, 400)); } }
async function clip(lang, f, o, my) {
  if (!ctx() || (!document.hidden && !await running())) return null; const b = await line(lang, f); if (!b || my !== token) return null;
  const a = ctx(), t0 = a.currentTime, s = a.createBufferSource(); s.buffer = b; let g; if (o.radio) g = radio(a, s); else { g = a.createGain(); g.gain.value = o.vol ?? 1; s.connect(g); }
  g.connect(voiceBus()); if (o.echo && reverb()) { const w = a.createGain(); w.gain.value = .3; g.connect(w); w.connect(reverb()); }
  s.start(); return { sec: b.duration, at: () => a.currentTime - t0, run: () => a === ctx() && a.state === 'running', go: wake, gone: () => a !== ctx(), stop() { try { g.gain.setTargetAtTime(0, a.currentTime, .03); s.stop(a.currentTime + .12); } catch {} }, done: new Promise(r => { s.onended = r; }) };
}
// The ordinary audio player. One for all lines: once a finger has started it, the browser lets it speak at any time.
let el = null, turn = 0;
export function prime() { if (el) return; el = new Audio(); el.src = URL.createObjectURL(wav(new Float32Array(2400), 24000)); el.load(); if (apple) el.play().catch(() => {}); }
async function tape(lang, f, o, my) {
  if (!el) return null; const p = await pack(lang, f[0]); if (!p || my !== token) return null; let blob = new Blob([p.slice(f[1], f[1] + f[2])], { type: 'audio/mpeg' });
  if (o.radio) blob = await overRadio(p.slice(f[1], f[1] + f[2])).catch(() => blob); if (my !== token) return null;
  const mine = ++turn, src = URL.createObjectURL(blob), see = () => { if (mine === turn) document.hidden ? el.pause() : el.play().catch(() => {}); }, tidy = () => { document.removeEventListener('visibilitychange', see); URL.revokeObjectURL(src); };
  const done = new Promise(r => { el.onended = el.onerror = r; }).then(tidy); el.src = src; el.volume = Math.min(1, o.vol ?? 1);
  try { await el.play(); } catch { tidy(); return null; } document.addEventListener('visibilitychange', see);
  return { sec: f[3], done, at: () => mine === turn ? el.currentTime : 1e9, run: () => mine === turn && !el.paused, go: see, stop() { if (mine === turn) el.pause(); tidy(); } };
}
/** the crackly sound of a voice from Earth, for the audio player */
async function overRadio(bytes) {
  const b = await new OfflineAudioContext(1, 1, 24000).decodeAudioData(bytes), a = new OfflineAudioContext(1, b.length, 24000), s = a.createBufferSource(); s.buffer = b;
  radio(a, s).connect(a.destination); s.start(); return wav((await a.startRendering()).getChannelData(0), 24000);
}
function radio(a, s) { const h = a.createBiquadFilter(), l = a.createBiquadFilter(), g = a.createGain(); h.type = 'highpass'; h.frequency.value = 480; l.type = 'lowpass'; l.frequency.value = 2700; g.gain.value = 1.5; s.connect(h); h.connect(l); l.connect(g); return g; }
let picked = {};
function device(t, lang) {
  const S = window.speechSynthesis; if (!S || !window.SpeechSynthesisUtterance) return Promise.resolve(null);
  const vs = S.getVoices().filter(v => v.lang?.toLowerCase().startsWith(lang)); if (!vs.length && S.getVoices().length) return Promise.resolve(null);
  picked[lang] ||= vs.sort((a, b) => score(b) - score(a))[0]; const u = new SpeechSynthesisUtterance(t); u.lang = lang === 'ru' ? 'ru-RU' : 'en-GB'; if (picked[lang]) u.voice = picked[lang]; u.rate = .92; u.pitch = 1.05; S.cancel(); voice.source = 'device';
  return Promise.resolve({ stop() { S.cancel(); }, done: new Promise(r => { u.onend = u.onerror = r; S.speak(u); }) });
}
const score = v => (/natural|neural|enhanced|premium|online/i.test(v.name) ? 5 : 0) + (/google/i.test(v.name) ? 3 : 0) + (/en-GB/i.test(v.lang) ? 1 : 0) + (v.localService ? 1 : 0);
/** inside a Claude artifact there is a natural voice we may use when a recorded line cannot be played */
export async function useClaude() { try { if (window.claude?.use) claudeTts = await window.claude.use('tts'); } catch {} }
export function setLang(l) { voice.lang = l; stop(); if (ctx()) fetchAll(); }
