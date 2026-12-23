// The storyteller. Recorded lines when we have them, otherwise the device's own voice.
import { L } from './lines.js';
import { url } from './gl.js';
import { duck, ctx, sound, reverb, voiceBus } from './sound.js';
export const voice = { lang: 'ru', on: true, now: null, onsay: () => {}, onend: () => {}, source: 'none' };
let files = null, token = 0, cur = null, claudeTts = null;
const bufs = new Map();
export const ready = fetch(url('voice/voice.json')).then(r => r.ok ? r.json() : null).then(j => { files = j; }).catch(() => {});
const idx = () => voice.lang === 'ru' ? 0 : 1;
export const text = (k, lang) => (L[k] || [k, k])[lang ? (lang === 'ru' ? 0 : 1) : idx()];

export function stop() { token++; if (cur) { const c = cur; cur = null; c.stop(); } duck(false); voice.now = null; voice.onend(); }
/** Say a line. Resolves true when finished, false if something else interrupted it. */
export function say(key, o = {}) {
  if (Array.isArray(key)) return key.reduce((p, k) => p.then(ok => ok ? say(k, o) : false), Promise.resolve(true));
  stop(); const my = token, t = text(key, o.lang); voice.now = key; if (!o.quiet) voice.onsay(t, key);
  return new Promise(done => {
    let over = false; const end = ok => { if (over) return; over = true; clearTimeout(guard); if (my === token) { cur = null; voice.now = null; duck(false); voice.onend(); } done(ok && my === token); };
    const guard = setTimeout(() => end(true), 2500 + t.length * 130); // never wait for ever
    cur = { stop: () => end(false) };
    if (voice.instant) { (voice.pace ? voice.pace(t) : Promise.resolve()).then(() => end(true)); return; } // tests
    if (!voice.on || !sound.on) { setTimeout(() => end(true), o.fast ? 200 : 700 + t.length * 55); return; }
    duck(true); play(key, t, o, my).then(h => { if (!h) { setTimeout(() => end(true), 700 + t.length * 55); return; } if (my !== token) { h.stop(); return; } cur = { stop: () => { h.stop(); end(false); } }; h.done.then(() => end(true)); }).catch(() => setTimeout(() => end(true), 600 + t.length * 50));
  });
}
async function play(key, t, o, my) {
  const lang = o.lang || voice.lang, f = files?.[lang]?.[key];
  if (f && ctx()) { const b = await load(lang, f[0]); if (b && my === token) { voice.source = 'recorded'; return clip(b, f[1], f[2], o); } }
  if (claudeTts) {
    voice.source = 'claude'; let other = null;
    return { stop() { try { claudeTts.stop(); } catch {} other?.stop(); }, done: claudeTts.speak(t, { language: lang, voice: lang === 'ru' ? 'buttery' : 'airy', rate: .95 }).catch(async () => { if (my === token && (other = await device(t, lang))) await other.done; }) };
  }
  return device(t, lang);
}
async function load(lang, name) { const k = lang + '/' + name; if (!bufs.has(k)) bufs.set(k, fetch(url('voice/' + k)).then(r => r.arrayBuffer()).then(b => ctx().decodeAudioData(b)).catch(() => null)); return bufs.get(k); }
export const preload = (lang, name) => { if (files && ctx()) load(lang, name); };
function clip(b, at, dur, o) {
  const a = ctx(), s = a.createBufferSource(), g = a.createGain(); s.buffer = b; g.gain.value = o.vol ?? 1; let tail = g;
  if (o.radio) { const h = a.createBiquadFilter(), l = a.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = 480; l.type = 'lowpass'; l.frequency.value = 2700; s.connect(h); h.connect(l); l.connect(g); g.gain.value = 1.5; } else s.connect(g);
  tail.connect(voiceBus()); if (o.echo && reverb()) { const w = a.createGain(); w.gain.value = .3; g.connect(w); w.connect(reverb()); }
  s.start(0, at, dur); return { stop() { try { g.gain.setTargetAtTime(0, a.currentTime, .03); s.stop(a.currentTime + .12); } catch {} }, done: new Promise(r => { s.onended = r; }) };
}
let picked = {};
function device(t, lang) {
  const S = window.speechSynthesis; if (!S || !window.SpeechSynthesisUtterance) return Promise.resolve(null);
  const vs = S.getVoices().filter(v => v.lang?.toLowerCase().startsWith(lang)); if (!vs.length && S.getVoices().length) return Promise.resolve(null);
  picked[lang] ||= vs.sort((a, b) => score(b) - score(a))[0]; const u = new SpeechSynthesisUtterance(t); u.lang = lang === 'ru' ? 'ru-RU' : 'en-GB'; if (picked[lang]) u.voice = picked[lang]; u.rate = .92; u.pitch = 1.05; S.cancel(); voice.source = 'device';
  return Promise.resolve({ stop() { S.cancel(); }, done: new Promise(r => { u.onend = u.onerror = r; S.speak(u); }) });
}
const score = v => (/natural|neural|enhanced|premium|online/i.test(v.name) ? 5 : 0) + (/google/i.test(v.name) ? 3 : 0) + (/en-GB/i.test(v.lang) ? 1 : 0) + (v.localService ? 1 : 0);
/** inside a Claude artifact there is a natural voice we may use */
export async function useClaude() { try { if (!files && window.claude?.use) claudeTts = await window.claude.use('tts'); } catch {} }
export function setLang(l) { voice.lang = l; stop(); }
