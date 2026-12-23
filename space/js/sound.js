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
  const me = ac; ac.onstatechange = () => { if (ac !== me) return; if (me.state === 'running') { again(); } else if (!document.hidden) setTimeout(wake, 300); };
  if (ac.state !== 'running') ac.resume().catch(() => {});
  sound.ready = true; startMusic(); for (const r of lasting) r.start();
}
export const ctx = () => ac; export const voiceBus = () => lim; export const fxBus = () => fx; export const reverb = () => rev;
export function setSound(on) { sound.on = on; if (!out) return; out.gain.setTargetAtTime(on ? .9 : 0, now(), .05); if (on) { wake(); again(); } }
const again = () => { if (performance.now() - mAt > 10000) startMusic(); };
export function setMusic(on) { sound.music = on; if (mus) { mus.gain.setTargetAtTime(on ? level : 0, now(), .6); if (on) again(); } }
/** in a few words, for the grown-ups' panel */
export const status = () => ac ? `${ac.state}${stuck ? ' (stuck)' : ''}, ${ac.sampleRate} Hz, started ${sound.built}×` : 'not started yet';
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
export function thunder() { if (!ok()) return; const t = now(), g = gain(0, .5), lp = filt('lowpass', 420, .7, g); g.gain.setValueAtTime(.0001, t); for (const [a, b] of [[.03, .7], [.16, .25], [.3, .55], [.55, .2], [.8, .3], [2, .0001]]) g.gain.exponentialRampToValueAtTime(b, t + a); lp.frequency.exponentialRampToValueAtTime(70, t + 1.9); noise(t, 2.1, lp); const c = gain(0, .2), hp = filt('highpass', 1800, .5, c); env(c, .002, .22, .12, t); noise(t, .2, hp); }
export function heartbeat() { if (!ok()) return; for (const [d, v] of [[0, .8], [.24, .5]]) { const t = now() + d, g = gain(0, .12); env(g, .012, v, .24, t); osc('sine', 74, t, .4, g).frequency.exponentialRampToValueAtTime(42, t + .2); } }
export function crack() { if (!ok()) return; for (let i = 0; i < 7; i++) { const t = now() + i * .05 + Math.random() * .1, g = gain(0, .5), b = filt('bandpass', 900 + Math.random() * 2600, 6, g); env(g, .001, .5, .05 + Math.random() * .1, t); noise(t, .2, b); } const t = now(), g = gain(0, .5); env(g, .01, .2, .9, t); osc('sine', 1300, t, 1, g).frequency.exponentialRampToValueAtTime(240, t + .7); }
export function bubble(f = 300, v = .25) { if (!ok()) return; const t = now(), g = gain(0, .2); env(g, .008, v, .16, t); osc('sine', f, t, .25, g).frequency.exponentialRampToValueAtTime(f * 2.3, t + .13); }
export function boing(f = 120, v = .5) { if (!ok()) return; const t = now(), g = gain(0, .35); env(g, .006, v, 1.3, t); const o = osc('triangle', f, t, 1.6, g), l = ac.createOscillator(), lg = ac.createGain(); l.frequency.setValueAtTime(13, t); l.frequency.exponentialRampToValueAtTime(5, t + 1.2); lg.gain.setValueAtTime(f * .35, t); lg.gain.exponentialRampToValueAtTime(.5, t + 1.2); l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + 1.6); }
export function clunk(v = .6) { if (!ok()) return; const t = now(), g = gain(0, .25); env(g, .002, v, .16, t); osc('square', 150, t, .2, filt('lowpass', 700, 1, g)).frequency.exponentialRampToValueAtTime(70, t + .1); const h = gain(0, .3); env(h, .001, v * .4, .3, t); osc('sine', 1240, t, .4, h); osc('sine', 1873, t, .4, h); }
export function beep(f = 880, d = .14, v = .16) { if (!ok()) return; const t = now(), g = gain(0, .1); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.setValueAtTime(v, t + d); g.gain.linearRampToValueAtTime(0, t + d + .02); osc('sine', f, t, d + .05, g); }
/** the beep heard on Moon radio */
export const quindar = end => beep(end ? 2475 : 2525, .25, .06);
export function splash() { if (!ok()) return; const t = now(), g = gain(0, .5), b = filt('lowpass', 3800, .4, g); b.frequency.exponentialRampToValueAtTime(420, t + 1.3); env(g, .02, .7, 1.5, t); noise(t, 1.8, b); boom(.35, 60); }
export function pop(v = .4) { if (!ok()) return; const t = now(), g = gain(0, .3); env(g, .002, v, .09, t); osc('sine', 260, t, .15, g).frequency.exponentialRampToValueAtTime(900, t + .05); }
export function step(soft = 1) { if (!ok()) return; const t = now(), g = gain(0, .06), b = filt('lowpass', 520 * soft, .8, g); env(g, .012, .5, .16, t); noise(t, .22, b, .6); }
export function moo() { if (!ok()) return; const t = now(), g = gain(0, .25), f1 = filt('bandpass', 330, 3, g), f2 = filt('bandpass', 820, 5, g), h = ac.createGain(); h.gain.value = 1.6; h.connect(f1); h.connect(f2); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.55, t + .12); g.gain.setValueAtTime(.55, t + .8); g.gain.exponentialRampToValueAtTime(.001, t + 1.35); const o = osc('sawtooth', 176, t, 1.5, h); o.frequency.linearRampToValueAtTime(214, t + .3); o.frequency.linearRampToValueAtTime(150, t + 1.3); f1.frequency.linearRampToValueAtTime(560, t + .5); f1.frequency.linearRampToValueAtTime(300, t + 1.3); }
export function fanfare() { [0, 2, 4, 5, 7].forEach((n, i) => setTimeout(() => { chime(note(n + 5), .22, 1.8); pluck(note(n), .2); }, i * 130)); }

/** engines, wind and other sounds that last: returns {set(level), stop()}. They come back by themselves when the sound engine is built anew. */
const lasting = new Set();
export function rumble(kind = 'engine') {
  const wind = kind === 'wind', top = wind ? .28 : 1, long = 3600; let g = null, lp, all, on = null, v = 0;
  const h = {
    start() {
      if (!ok()) { g = null; return; } const t = now(); on = ac; g = ac.createGain(); g.gain.value = 0; g.connect(bed); lp = filt('lowpass', wind ? 700 : 240, wind ? 2.2 : .8, g); all = [noise(t, long, lp, wind ? .7 : .8)];
      const m = ac.createOscillator(), mg = ac.createGain(); m.type = wind ? 'sine' : 'sawtooth'; m.frequency.value = wind ? .23 : 17; mg.gain.value = wind ? 320 : 60; m.connect(mg); mg.connect(lp.frequency); m.start(); m.stop(t + long); all.push(m);
      if (!wind) { const cg = ac.createGain(); cg.gain.value = .22; cg.connect(g); all.push(noise(t, long, filt('bandpass', 1300, .6, cg), .5)); }
      if (v) h.set(v);
    },
    set(x, k = .15) { v = x; if (!g || on !== ac) { h.start(); return; } g.gain.setTargetAtTime(v * top, now(), k); lp.frequency.setTargetAtTime((wind ? 420 : 130) + v * (wind ? 900 : 420), now(), k); },
    stop(k = .4) { lasting.delete(h); if (!g || on !== ac) return; g.gain.setTargetAtTime(0, now(), k); for (const n of all) try { n.stop(now() + k * 6); } catch {} },
  };
  lasting.add(h); h.start(); return h;
}

// ---- music: slow chords and falling-star notes, made up as it goes ---------------------
const CH = [[146.83, 220, 277.18, 369.99, 554.37], [123.47, 185, 293.66, 369.99, 440], [98, 196, 293.66, 369.99, 493.88], [110, 164.81, 277.18, 329.63, 493.88], [146.83, 220, 329.63, 369.99, 440], [92.5, 185, 277.18, 329.63, 440]];
let mTimer = 0, ci = 0, mAt = -1e9;
function startMusic() {
  mus.gain.setTargetAtTime(sound.music ? level : 0, now(), .6);
  const play = () => {
    if (ac.state !== 'running' || !sound.music || !sound.on) return; mAt = performance.now(); const t = now() + .05, c = CH[ci++ % CH.length];
    c.forEach((f, i) => { for (const det of [-3, 4]) { const g = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(), lp = ac.createBiquadFilter(), o = ac.createOscillator(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(260 + i * 90, t); lp.frequency.linearRampToValueAtTime(700 + i * 160, t + 6); lp.frequency.linearRampToValueAtTime(260, t + 14); o.type = i < 2 ? 'triangle' : 'sawtooth'; o.frequency.value = f; o.detune.value = det + Math.random() * 3; if (p.pan) p.pan.value = (i / 4 - .5) * 1.2 * Math.sign(det); const v = (i < 2 ? .050 : .013); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 4.5); g.gain.setValueAtTime(v, t + 8); g.gain.linearRampToValueAtTime(0, t + 14.5); o.connect(lp); lp.connect(g); g.connect(p); p.connect(mus); const w = ac.createGain(); w.gain.value = .5; p.connect(w); w.connect(revM()); o.start(t); o.stop(t + 15); } });
    for (let i = 0; i < 4; i++) { const at = t + 1 + Math.random() * 9, f = c[2 + (Math.random() * 3 | 0)] * (Math.random() < .5 ? 2 : 4), g = ac.createGain(); g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(.018, at + .01); g.gain.exponentialRampToValueAtTime(.0001, at + 2.6); const o = ac.createOscillator(); o.frequency.value = f; o.connect(g); g.connect(mus); const w = ac.createGain(); w.gain.value = 1.4; g.connect(w); w.connect(revM()); o.start(at); o.stop(at + 2.8); }
  };
  clearInterval(mTimer); play(); mTimer = setInterval(play, 10000);
}
let _rm; function revM() { if (_rm) return _rm; _rm = ac.createConvolver(); _rm.buffer = rev.buffer; const g = ac.createGain(); g.gain.value = .5; _rm.connect(g); g.connect(mus); return _rm; }
export function mood(v) { level = v; if (mus && sound.music) mus.gain.setTargetAtTime(v, now(), 1.2); }
