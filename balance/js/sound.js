// All sounds are made here with Web Audio: no files to load.
let ac, out, fx, bed, mus, rev, comp, lim, noiseBuf, impulse;
export const sound = { on: true, music: true, ready: false, built: 0 };
const now = () => ac.currentTime;
/** iPhone or iPad: there the ring switch silences web sound, but not what an <audio> element plays */
export const apple = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
let hush = null, stuck = false, seen = -1, still = 0, born = 0;
/** the first touch starts the sound */
export function unlock() {
  if (apple && !hush) { // an endless silent recording makes iOS treat us like a film or an audiobook, which may be heard in silent mode
    try { navigator.audioSession.type = 'playback'; } catch {}
    hush = new Audio(URL.createObjectURL(wav(new Float32Array(44100), 44100))); hush.loop = true; hush.disableRemotePlayback = true; hush.play().catch(() => {});
  }
  if (ac) wake(); else build();
}
/** Runs at every touch. A call, an alarm, another app, the lock screen or unplugged headphones can stop the sound: start it again, and if it will not start, build it anew. */
export function wake(e) {
  if (!ac || (!e && document.hidden)) return; if (hush?.paused) hush.play().catch(() => {});
  if (stuck || ac.state === 'closed') build(); else if (ac.state !== 'running') ac.resume().catch(() => {});
}
for (const e of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, wake, true);
for (const e of ['pageshow', 'focus']) addEventListener(e, () => wake());
document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) { ac.suspend().catch(() => {}); hush?.pause(); } else wake(); });
// does the sound clock run? if it stands still for two seconds while the screen is on, resuming does not help: build it anew
setInterval(() => {
  if (!ac || document.hidden) { still = 0; return; } const t = ac.currentTime; if (t !== seen) { seen = t; still = 0; stuck = false; return; }
  still++; if (ac.state !== 'running') { if (still % 4 === 1) ac.resume().catch(() => {}); if (still > 4) stuck = true; } else if (still === 4 && performance.now() - born > 20000) build(); else if (still > 4) stuck = true;
}, 500);
/** in a few words, for the grown-ups' panel */
export const status = () => ac ? `${ac.state}${stuck ? ' (stuck)' : ''}, ${ac.sampleRate} Hz, started ${sound.built}×` : 'not started yet';
/** is the sound engine really running? gives it a moment to wake up */
export async function running(ms = 700) {
  for (const end = performance.now() + ms; ;) { if (ac?.state === 'running' && !stuck) return true; if (!ac || performance.now() > end) return false; wake(); await new Promise(r => setTimeout(r, 70)); }
}
/** a plain sound file made from samples */
export function wav(x, rate) {
  const d = new DataView(new ArrayBuffer(44 + x.length * 2)), w = (at, t) => { for (let i = 0; i < t.length; i++) d.setUint8(at + i, t.charCodeAt(i)); };
  w(0, 'RIFF'); d.setUint32(4, 36 + x.length * 2, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, rate, true); d.setUint32(28, rate * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); w(36, 'data'); d.setUint32(40, x.length * 2, true);
  for (let i = 0; i < x.length; i++) d.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x[i])) * 32767, true); return new Blob([d], { type: 'audio/wav' });
}
function build() {
  const old = ac; stuck = false; still = 0;
  try { ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); } catch { return; }
  if (old) { old.onstatechange = null; try { old.close().catch(() => {}); } catch {} } sound.built++; born = performance.now(); _rm = null;
  comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5;
  // never crackle: loud peaks are rounded off instead of cut
  lim = ac.createGain(); lim.gain.value = .5; const ws = ac.createWaveShaper(), cv = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 2, m = Math.abs(x); cv[i] = Math.sign(x) * (m < .6 ? m : .6 + .36 * Math.tanh((m - .6) / .36)); } ws.curve = cv; lim.connect(ws); ws.connect(ac.destination); comp.connect(lim);
  out = ac.createGain(); out.gain.value = sound.on ? .9 : 0; out.connect(comp);
  fx = ac.createGain(); fx.connect(out); mus = ac.createGain(); mus.gain.value = 0; mus.connect(out);
  const L = ac.sampleRate * 3.4, b = impulse?.sampleRate === ac.sampleRate ? impulse : ac.createBuffer(2, L, ac.sampleRate); rev = ac.createConvolver();
  if (b !== impulse) for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < L; i++) { const t = i / L; lp += ((Math.random() * 2 - 1) - lp) * (.65 - .55 * t); d[i] = lp * Math.pow(1 - t, 2.6); } }
  impulse = rev.buffer = b; const rg = ac.createGain(); rg.gain.value = .55; rev.connect(rg); rg.connect(out);
  bed = ac.createGain(); bed.connect(fx); const bw = ac.createGain(); bw.gain.value = .32; bed.connect(bw); bw.connect(rev); // engines and wind, with their echo: these make room for the voice
  if (!noiseBuf) { const N = ac.sampleRate * 3; noiseBuf = ac.createBuffer(1, N, ac.sampleRate); const n = noiseBuf.getChannelData(0); for (let i = 0; i < N; i++) n[i] = Math.random() * 2 - 1; }
  const me = ac; ac.onstatechange = () => { if (ac !== me) return; if (me.state === 'running') again(); else if (!document.hidden) setTimeout(wake, 300); };
  if (ac.state !== 'running') ac.resume().catch(() => {});
  sound.ready = true; startMusic(); for (const r of lasting) r.start();
}
export const ctx = () => ac; export const voiceBus = () => lim; export const fxBus = () => fx; export const reverb = () => rev;
export function setSound(on) { sound.on = on; if (!out) return; out.gain.setTargetAtTime(on ? .9 : 0, now(), .05); if (on) { wake(); again(); } }
/** music at once, not only when the next chord is due (unless one is still sounding) */
const again = () => { if (performance.now() - mAt > 7000) startMusic(); };
export function setMusic(on) { sound.music = on; if (!mus) return; mus.gain.setTargetAtTime(on ? level : 0, now(), .6); if (on) again(); }
let level = .5;
/** soften everything else while someone is talking */
export function duck(on) { if (!ac) return; mus.gain.setTargetAtTime(sound.music ? (on ? level * .42 : level) : 0, now(), on ? .12 : .7); fx.gain.setTargetAtTime(on ? .55 : 1, now(), on ? .1 : .5); bed.gain.setTargetAtTime(on ? .22 : 1, now(), on ? .1 : .6); }

function env(g, a, peak, d, t = now(), curve = 1) { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d * curve); }
function osc(type, f, t, dur, dest) { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.connect(dest); o.start(t); o.stop(t + dur); return o; }
function gain(v = 0, wet = 0) { const g = ac.createGain(); g.gain.value = v; g.connect(fx); if (wet) { const w = ac.createGain(); w.gain.value = wet; g.connect(w); w.connect(rev); } return g; }
function noise(t, dur, dest, rate = 1) { const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; s.playbackRate.value = rate; s.connect(dest); s.start(t, Math.random() * 2); s.stop(t + dur); return s; }
function filt(type, f, q, dest) { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(dest); return b; }
const ok = () => ac && sound.ready && sound.on;
const PENTA = [0, 2, 4, 7, 9]; export const note = (i, base = 261.63) => base * Math.pow(2, (Math.floor(i / 5) * 12 + PENTA[((i % 5) + 5) % 5]) / 12);

/** soft wooden tap for buttons */
export function click() { if (!ok()) return; const t = now(), g = gain(0, .15); env(g, .003, .34, .10, t); osc('sine', 620, t, .2, g).frequency.exponentialRampToValueAtTime(330, t + .07); }
/** clear little bell */
export function chime(f = 660, v = .22, long = 1.4) { if (!ok()) return; const t = now(), g = gain(0, .7); env(g, .004, v, long, t); osc('sine', f, t, long + .1, g); const h = gain(0, .5); env(h, .002, v * .32, long * .45, t); osc('sine', f * 2.756, t, long, h); const k = gain(0, .3); env(k, .002, v * .12, long * .2, t); osc('sine', f * 5.4, t, long, k); }
/** harp string */
export function pluck(f = 440, v = .3) { if (!ok()) return; const t = now(), g = gain(0, .55), lp = filt('lowpass', f * 7, .6, g); lp.frequency.exponentialRampToValueAtTime(f * 1.4, t + .6); env(g, .003, v, 1.5, t); osc('triangle', f, t, 1.7, lp); const h = gain(0, .4); env(h, .002, v * .3, .5, t); osc('sine', f * 2, t, .8, h); }
export function sparkle(n = 6, base = 6) { for (let i = 0; i < n; i++) setTimeout(() => chime(note(base + i + (Math.random() * 2 | 0)), .10, .9), i * 70); }
export function whoosh(d = .9, v = .3, up = true) { if (!ok()) return; const t = now(), g = gain(0, .4), b = filt('bandpass', up ? 260 : 1700, .8, g); b.frequency.exponentialRampToValueAtTime(up ? 1900 : 240, t + d); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + d * .4); g.gain.exponentialRampToValueAtTime(.0001, t + d); noise(t, d + .05, b); }
export function boom(v = .9, f = 82) { if (!ok()) return; const t = now(), g = gain(0, .35); env(g, .006, v, 1.0, t); osc('sine', f, t, 1.3, g).frequency.exponentialRampToValueAtTime(30, t + .55); const h = gain(0, .4), lp = filt('lowpass', 900, .5, h); lp.frequency.exponentialRampToValueAtTime(90, t + .8); env(h, .004, v * .5, .9, t); noise(t, 1.1, lp); }
export function boing(f = 120, v = .5) { if (!ok()) return; const t = now(), g = gain(0, .35); env(g, .006, v, 1.3, t); const o = osc('triangle', f, t, 1.6, g), l = ac.createOscillator(), lg = ac.createGain(); l.frequency.setValueAtTime(13, t); l.frequency.exponentialRampToValueAtTime(5, t + 1.2); lg.gain.setValueAtTime(f * .35, t); lg.gain.exponentialRampToValueAtTime(.5, t + 1.2); l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + 1.6); }
export function clunk(v = .6) { if (!ok()) return; const t = now(), g = gain(0, .25); env(g, .002, v, .16, t); osc('square', 150, t, .2, filt('lowpass', 700, 1, g)).frequency.exponentialRampToValueAtTime(70, t + .1); const h = gain(0, .3); env(h, .001, v * .4, .3, t); osc('sine', 1240, t, .4, h); osc('sine', 1873, t, .4, h); }
export function beep(f = 880, d = .14, v = .16) { if (!ok()) return; const t = now(), g = gain(0, .1); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.setValueAtTime(v, t + d); g.gain.linearRampToValueAtTime(0, t + d + .02); osc('sine', f, t, d + .05, g); }
export function splash() { if (!ok()) return; const t = now(), g = gain(0, .5), b = filt('lowpass', 3800, .4, g); b.frequency.exponentialRampToValueAtTime(420, t + 1.3); env(g, .02, .7, 1.5, t); noise(t, 1.8, b); boom(.35, 60); }
export function pop(v = .4) { if (!ok()) return; const t = now(), g = gain(0, .3); env(g, .002, v, .09, t); osc('sine', 260, t, .15, g).frequency.exponentialRampToValueAtTime(900, t + .05); }
export function fanfare() { [0, 2, 4, 5, 7].forEach((n, i) => setTimeout(() => { chime(note(n + 5), .22, 1.8); pluck(note(n), .2); }, i * 130)); }

/** Engines, wind and other sounds that last: returns {set(level), stop()}. They come back by themselves when the sound engine is built anew.
 *  make(t) builds one and returns [its volume, everything that runs, turn(…what set() was given)] */
const lasting = new Set(), LONG = 3600;
function last(make) {
  let g = null, all, turn, on = null, was = null, over = false;
  const h = {
    start() { if (over || !ok()) { g = null; return; } on = ac; [g, all, turn] = make(now()); g.gain.value = 0; g.connect(bed); if (was) turn(...was); },
    set(...a) { was = a; if (!g || on !== ac) h.start(); else turn(...a); },
    stop(k = .4) { over = true; lasting.delete(h); if (!g || on !== ac) return; g.gain.setTargetAtTime(0, now(), k); for (const n of all) try { n.stop(now() + k * 6); } catch {} },
  };
  lasting.add(h); h.start(); return h;
}
export function rumble(kind = 'engine') {
  const wind = kind === 'wind', top = wind ? .28 : 1;
  return last(t => {
    const g = ac.createGain(), lp = filt('lowpass', wind ? 700 : 240, wind ? 2.2 : .8, g), all = [noise(t, LONG, lp, wind ? .7 : .8)], m = ac.createOscillator(), mg = ac.createGain();
    m.type = wind ? 'sine' : 'sawtooth'; m.frequency.value = wind ? .23 : 17; mg.gain.value = wind ? 320 : 60; m.connect(mg); mg.connect(lp.frequency); m.start(t); all.push(m);
    if (!wind) { const cg = ac.createGain(); cg.gain.value = .22; cg.connect(g); all.push(noise(t, LONG, filt('bandpass', 1300, .6, cg), .5)); }
    return [g, all, (v, k = .15) => { g.gain.setTargetAtTime(v * top, now(), k); lp.frequency.setTargetAtTime((wind ? 420 : 130) + v * (wind ? 900 : 420), now(), k); }];
  });
}

// ---- the building site -------------------------------------------------------------------------
/** a heavy block sets down: the bigger, the deeper */
export function thud(n = 1) { if (!ok()) return; const t = now(), k = Math.min(1, n / 10), g = gain(0, .22), f = 118 - 52 * k; env(g, .003, .55 + .35 * k, .16 + .22 * k, t); osc('sine', f, t, .5, g).frequency.exponentialRampToValueAtTime(f * .45, t + .16); const h = gain(0, .25), b = filt('bandpass', 820 - 380 * k, 1.1, h); env(h, .001, .42, .05 + .05 * k, t); noise(t, .16, b); const q = gain(0, .1), hp = filt('highpass', 2400, .5, q); env(q, .001, .10, .03, t); noise(t, .08, hp); }
/** steel under load */
export function creak(v = .3) { if (!ok()) return; const t = now(), g = gain(0, .45), b = filt('bandpass', 420 + Math.random() * 260, 9, g), d = .35 + Math.random() * .3; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v * .22, t + .08); g.gain.linearRampToValueAtTime(.0001, t + d); const o = osc('sawtooth', 58 + Math.random() * 22, t, d, b); o.frequency.linearRampToValueAtTime(44 + Math.random() * 50, t + d); }
/** bolts slide home */
export function lock() { clunk(.75); setTimeout(() => clunk(.55), 120); }
/** two wooden notes: how much is on the left, how much on the right. Equal sides sound the same. */
export function pair(a, b, v = .2) { const f = n => note(Math.min(14, n) - 1, 196); const bar = (x, d) => setTimeout(() => { if (!ok()) return; const t = now(), g = gain(0, .4); env(g, .002, v, .45, t); osc('sine', x, t, .6, g); const h = gain(0, .2); env(h, .001, v * .35, .09, t); osc('sine', x * 3.93, t, .2, h); }, d); if (a) bar(f(a), 0); if (b) bar(f(b), a ? 170 : 0); }
export function horn(f = 220, d = .5, v = .16) { if (!ok()) return; const t = now(), g = gain(0, .5), b = filt('lowpass', 1500, 1, g); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .03); g.gain.setValueAtTime(v, t + d); g.gain.linearRampToValueAtTime(.0001, t + d + .08); for (const k of [1, 1.26]) osc('sawtooth', f * k, t, d + .12, b); }
export function shipHorn(v = .34) { if (!ok()) return; const t = now(), g = gain(0, .8), b = filt('lowpass', 460, 1.2, g); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .25); g.gain.setValueAtTime(v, t + 1.7); g.gain.exponentialRampToValueAtTime(.0001, t + 2.5); for (const f of [73.4, 110.2, 146.4]) osc('sawtooth', f, t, 2.6, b); }
export function siren(d = 2.4, v = .07) { if (!ok()) return; const t = now(), g = gain(0, .4), b = filt('lowpass', 2200, .7, g); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .1); g.gain.setValueAtTime(v, t + d - .4); g.gain.linearRampToValueAtTime(.0001, t + d); const o = osc('triangle', 660, t, d + .1, b); for (let i = 0; i * .5 < d; i++) o.frequency.setValueAtTime(i % 2 ? 880 : 660, t + i * .5); }
/** pump and oil: something heavy moves slowly */
export function hydraulic(d = 1.2, v = .16) { if (!ok()) return; const t = now(), g = gain(0, .2), b = filt('bandpass', 260, 3, g); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .12); g.gain.setValueAtTime(v, t + d - .15); g.gain.linearRampToValueAtTime(.0001, t + d); const o = osc('sawtooth', 92, t, d + .05, b); o.frequency.linearRampToValueAtTime(120, t + d * .5); o.frequency.linearRampToValueAtTime(98, t + d); const h = gain(0, .1); g.gain; h.gain.setValueAtTime(.0001, t); h.gain.linearRampToValueAtTime(v * .16, t + .1); h.gain.linearRampToValueAtTime(.0001, t + d); noise(t, d, filt('highpass', 2600, .5, h)); }
export function gull() { if (!ok()) return; for (let i = 0; i < 2 + Math.random() * 3; i++) { const t = now() + i * .28 + Math.random() * .06, g = gain(0, .7), b = filt('bandpass', 1900, 2.2, g); env(g, .03, .035, .16, t); const o = osc('sawtooth', 1050, t, .3, b); o.frequency.linearRampToValueAtTime(1480, t + .06); o.frequency.linearRampToValueAtTime(820, t + .24); } }
export function ratchet(n = 5) { for (let i = 0; i < n; i++) setTimeout(() => { if (!ok()) return; const t = now(), g = gain(0, .1); env(g, .001, .13, .03, t); noise(t, .05, filt('bandpass', 2300, 3, g)); }, i * 62); }
/** a diesel that runs until stopped: set(0 = standing, 1 = full speed) */
export function motor(f = 34, v = .22) {
  return last(t => {
    const g = ac.createGain(), lp = filt('lowpass', 300, 1.4, g), a = ac.createOscillator(), b = ac.createOscillator(), am = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(), ng = ac.createGain(); a.type = 'sawtooth'; b.type = 'square'; a.frequency.value = f; b.frequency.value = f * 1.5; am.gain.value = .7; l.frequency.value = f / 2; lg.gain.value = .3; l.connect(lg); lg.connect(am.gain); a.connect(am); const bg = ac.createGain(); bg.gain.value = .35; b.connect(bg); bg.connect(am); am.connect(lp); ng.gain.value = .22; const s = noise(t, LONG, ng, .6); ng.connect(lp); for (const o of [a, b, l]) o.start(t);
    return [g, [a, b, l, s], (k, vol = 1, q = .18) => { const T = now(); g.gain.setTargetAtTime(v * vol * (.55 + .45 * k), T, q); a.frequency.setTargetAtTime(f * (1 + .75 * k), T, q); b.frequency.setTargetAtTime(f * 1.5 * (1 + .75 * k), T, q); l.frequency.setTargetAtTime(f / 2 * (1 + .75 * k), T, q); lp.frequency.setTargetAtTime(240 + 560 * k, T, q); }];
  });
}

// ---- music: warm chords and a soft wooden tune, made up as it goes -----------------------------------
const CH = [[130.81, 196, 261.63, 329.63, 392], [110, 164.81, 220, 261.63, 392], [87.31, 174.61, 220, 261.63, 349.23], [98, 146.83, 196, 246.94, 392], [130.81, 196, 246.94, 329.63, 440], [87.31, 174.61, 261.63, 329.63, 440]];
let mTimer = 0, ci = 0, mAt = -1e9;
function startMusic() {
  mus.gain.setTargetAtTime(sound.music ? level : 0, now(), .6);
  const play = () => {
    if (ac.state !== 'running' || !sound.music || !sound.on) return; mAt = performance.now(); const t = now() + .05, c = CH[ci++ % CH.length];
    c.slice(0, 4).forEach((f, i) => { const g = ac.createGain(), lp = ac.createBiquadFilter(), o = ac.createOscillator(); lp.type = 'lowpass'; lp.frequency.value = 520 + i * 160; o.type = 'triangle'; o.frequency.value = f; const v = i < 1 ? .05 : .026; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 1.6); g.gain.setValueAtTime(v, t + 5); g.gain.linearRampToValueAtTime(0, t + 8.4); o.connect(lp); lp.connect(g); g.connect(mus); const w = ac.createGain(); w.gain.value = .4; g.connect(w); w.connect(revM()); o.start(t); o.stop(t + 8.6); });
    for (let i = 0; i < 9; i++) { if (Math.random() < .42) continue; const at = t + i * .78, f = c[1 + (Math.random() * 4 | 0)] * 2, g = ac.createGain(), o = ac.createOscillator(), h = ac.createOscillator(), hg = ac.createGain(); g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(.034, at + .006); g.gain.exponentialRampToValueAtTime(.0001, at + .75); o.frequency.value = f; h.frequency.value = f * 3.93; hg.gain.value = .16; o.connect(g); h.connect(hg); hg.connect(g); g.connect(mus); const w = ac.createGain(); w.gain.value = .7; g.connect(w); w.connect(revM()); for (const x of [o, h]) { x.start(at); x.stop(at + .9); } }
  };
  clearInterval(mTimer); play(); mTimer = setInterval(play, 7000);
}
let _rm; function revM() { if (_rm) return _rm; _rm = ac.createConvolver(); _rm.buffer = rev.buffer; const g = ac.createGain(); g.gain.value = .5; _rm.connect(g); g.connect(mus); return _rm; }
export function mood(v) { level = v; if (mus && sound.music) mus.gain.setTargetAtTime(v, now(), 1.2); }
