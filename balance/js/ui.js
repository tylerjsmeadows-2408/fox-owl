// Everything flat on the glass: buttons, the equation board, captions and the pointing hand. The child never has to read a word.
import { voice } from './voice.js';
import { url } from './gl.js';
import { click } from './sound.js';
import { COLOR, dark } from './blocks.js';
export const $ = s => document.querySelector(s);
const I = {
  home: '<path d="M4 11.5 12 4l8 7.5"/><path d="M6.5 10v9.5h11V10"/>', gear: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8" stroke-dasharray="3.2 3.08" stroke-width="4"/>', play: '<path d="M7 4.500v15l12-7.500z" fill="#fff"/>', next: '<path d="M5 5.500v13l9-6.500zM17 5.500v13" fill="#fff"/>', again: '<path d="M19.500 12a7.500 7.500 0 1 1-2.400-5.500"/><path d="M17.800 2.800v4.200h-4.200"/>',
  ear: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" fill="#fff"/><path d="M15 9.200a4 4 0 0 1 0 5.600M17.600 6.800a7.500 7.500 0 0 1 0 10.400"/>', steps: '<path d="M3.500 19.500h4.200v-4h4.200v-4h4.200v-4h4.400"/><path d="M3.500 19.500h17" stroke-opacity=".5"/>', go: '<path d="M12 2.500c3 2 4.600 5.300 4.600 9v4.200H7.400V11.500c0-3.700 1.600-7 4.600-9z" fill="#fff"/><circle cx="12" cy="9.300" r="1.700" fill="#d5262e" stroke="none"/><path d="M7.400 12.500 4.500 16v3l3-1.500M16.600 12.500l2.900 3.500v3l-3-1.500M10 18.500v3M14 18.500v3M12 18.500v3.500"/>', free: '<path d="M4 7h16M12 7v11M8 20h8"/><path d="M4 7l-2 6h4zM20 7l-2 6h4z" fill="#fff"/>',
};
export const icon = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
export const btn = (id, inner, label, cls = '') => `<button class="r ${cls}" id="${id}" aria-label="${label}">${inner}</button>`;
const ring = '<svg class="ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48"/></svg>';
const FOX = '<svg viewBox="0 0 100 100"><path d="M16 12 40 32H60L84 12 88 52 50 92 12 52z" fill="#F08A3C"/><path d="M21 22 25 42 36 34zM79 22 75 42 64 34z" fill="#3B2F2A"/><path d="M12 52C28 50 40 58 50 76 60 58 72 50 88 52L50 92z" fill="#FFF6E9"/><circle cx="34" cy="50" r="5" fill="#2b211d"/><circle cx="66" cy="50" r="5" fill="#2b211d"/><ellipse cx="50" cy="84" rx="7" ry="5.500" fill="#2b211d"/><path d="M20 28C22 8 38 2 50 2S78 8 80 28C62 21 38 21 20 28z" fill="#FDC51B"/><path d="M14 30C34 19 66 19 86 30L84 34C64 25 36 25 16 34z" fill="#e8ae0c"/><path d="M45 3h10v18h-10z" fill="#ffd95e"/></svg>';
const OWL = '<svg viewBox="0 0 100 100"><path d="M14 16C24 24 36 24 50 22 64 24 76 24 86 16 92 40 90 92 50 94 10 92 8 40 14 16z" fill="#2AA6A0"/><circle cx="33" cy="50" r="18" fill="#FFF6E9"/><circle cx="67" cy="50" r="18" fill="#FFF6E9"/><circle cx="35" cy="50" r="8" fill="#2b211d"/><circle cx="65" cy="50" r="8" fill="#2b211d"/><circle cx="37" cy="47" r="2.500" fill="#fff"/><circle cx="67" cy="47" r="2.500" fill="#fff"/><path d="M44 60H56L50 72z" fill="#FDC51B"/><path d="M20 28C22 8 38 2 50 2S78 8 80 28C62 21 38 21 20 28z" fill="#E4262C"/><path d="M14 30C34 19 66 19 86 30L84 34C64 25 36 25 16 34z" fill="#a9141b"/><path d="M45 3h10v18h-10z" fill="#ff7468"/></svg>';
let hooks = {};
export const ui = {
  captions: false,
  init(h) {
    hooks = h; const u = $('#ui');
    u.innerHTML = `<div id="tl">${btn('home', icon('home'), 'Back to the machines')}${btn('gear', ring + icon('gear'), 'Grown-ups: press and hold for 2 seconds')}</div>
<div id="tr"><button class="r" id="ru" style="--c:var(--berry)" aria-label="Русский">${FOX}</button><button class="r" id="en" style="--c:var(--teal)" aria-label="English">${OWL}</button></div>
<div id="board" aria-live="polite"><i class="bolt"></i><i class="bolt"></i><i class="bolt"></i><i class="bolt"></i><div class="side" id="bl"></div><button id="sign" aria-label="equals"><svg viewBox="-50 -50 100 100"><g id="ghost"><path d="M-34-14H34M-34 14H34"/></g><path id="b1"/><path id="b2"/></svg></button><div class="side" id="br"></div></div>
<div id="lamps"></div><div id="cards"></div><div id="ladder"></div>
<div id="bl2">${btn('ear', icon('ear'), 'Say it again')}${btn('steps', icon('steps'), 'Choose a level')}</div>
<div id="act"></div><div id="skipBox">${btn('skip', icon('next'), 'Next')}</div><div id="cap"></div><div id="count" class="hide"></div>
<div id="hand"><div class="rip"></div><svg viewBox="0 0 64 64"><path d="M22 6c-3 0-5 2.200-5 5v23l-4.500-4.200c-2.300-2-5.600-1.800-7.300.4-1.500 2-1.200 4.600.500 6.600L18 51c3 4.500 7.500 7 13.500 7h5C47 58 53 51 53 41V29c0-2.800-2-4.700-4.500-4.700-1.500 0-2.800.700-3.500 1.800-.6-2.200-2.300-3.500-4.500-3.500-1.700 0-3.100.800-3.900 2.100-.8-1.900-2.400-3-4.400-3-1.900 0-3.200.8-4.200 1.900V11c0-2.800-2.200-5-6-5z" fill="#fff" stroke="#2c3a4a" stroke-width="3" stroke-linejoin="round"/></svg></div>`;
    u.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.id === 'gear') return; if (b.closest('#board')) { hooks.board?.(b); return; } click(); if (b.id === 'ru' || b.id === 'en') hooks.lang?.(b.id); else hooks.press?.(b.id, b); });
    const g = $('#gear'); let t; const off = () => { clearTimeout(t); g.classList.remove('hold'); };
    g.addEventListener('pointerdown', () => { g.classList.add('hold'); t = setTimeout(() => { off(); hooks.grown?.(); }, 2000); }); for (const e of ['pointerup', 'pointercancel', 'pointerleave']) g.addEventListener(e, off);
    this.lang(); this.sign(0); addEventListener('resize', () => this.middle());
  },
  lang() { for (const l of ['ru', 'en']) $('#' + l).setAttribute('aria-pressed', voice.lang === l); document.documentElement.lang = voice.lang; $('#title h1 span').textContent = voice.lang === 'ru' ? 'РОВНО!' : 'LEVEL!'; },
  show(...ids) { for (const k of ['home', 'board', 'lamps', 'cards', 'ladder', 'ear', 'steps', 'act']) $('#' + k).classList.toggle('hide', !ids.includes(k)); $('#skipBox').classList.toggle('hide', !ids.includes('skip')); },
  act(html) { $('#act').innerHTML = html || ''; }, pulse(id, on = true) { $('#' + id)?.classList.toggle('pulse', on); },

  // ---- the equation ----------------------------------------------------------------------------------
  /** left and right: lists of numbers. A side without numbers shows an empty frame. */
  board(L, R) {
    for (const [id, a] of [['#bl', L], ['#br', R]]) { const e = $(id), k = a.join('+'); if (e.dataset.k === k) continue; const old = (e.dataset.k || '').split('+'); e.dataset.k = k; e.innerHTML = a.length ? a.map((n, i) => `${i ? '<b class="plus">+</b>' : ''}<button class="num${dark(n > 10 ? 0 : n) ? ' ink' : ''}${old[i] === String(n) ? '' : ' new'}" data-n="${n}" style="--k:${n > 10 ? '#3d4a57' : COLOR[n]}" aria-label="${n}">${n}</button>`).join('') : '<span class="num none"></span>'; }
    $('#board').classList.toggle('long', L.length + R.length > 4 || (L.concat(R).some(n => n > 9) && L.length + R.length > 3)); this.middle();
  },
  /** the sign stays in the middle of the screen, like the axle of a balance. A very long sum is drawn smaller, so that it never covers the round buttons */
  middle() {
    const b = $('#board'), s = $('#sign'), w = innerWidth, all = b.offsetWidth, at = s.offsetLeft + s.offsetWidth / 2, tr = $('#tr').getBoundingClientRect(), tl = $('#tl').getBoundingClientRect(), k = Math.min(1, (tr.left - 12 - w / 2) / (all - at), (w / 2 - tl.right - 12) / at);
    b.style.transformOrigin = `${at}px 0`; b.style.transform = `translateX(${w / 2 - at}px) scale(${Math.max(.33, k)})`;
  },
  _s: 0, _on: false,
  /** s = −1 … 1: the bars are close together on the lighter side. 0 is "=" */
  sign(s, on = false) {
    if (Math.abs(s - this._s) < .002 && on === this._on && this._drawn) return; this._drawn = true; this._s = s; const a = 14 * (1 - Math.max(0, -s)) + 9 * Math.max(0, s), b = 14 * (1 - Math.max(0, s)) + 9 * Math.max(0, -s);
    $('#b1').setAttribute('d', `M-34 ${-a}L34 ${-b}`); $('#b2').setAttribute('d', `M-34 ${a}L34 ${b}`); if (on !== this._on) { this._on = on; $('#board').classList.toggle('equal', on); }
  },
  /** light up the i-th number of a side while it is read aloud (−1: all of them) */
  read(side, i) { for (const e of document.querySelectorAll('#board .rd')) e.classList.remove('rd'); if (side) $('#b' + (side === 'L' ? 'l' : 'r')).querySelectorAll('.num').forEach((e, k) => { if (i < 0 || k === i) e.classList.add('rd'); }); },
  /** one lamp for every task of this level; the finished ones are lit */
  lamps(n, done) { const e = $('#lamps'); if (e.children.length !== n) e.innerHTML = '<i></i>'.repeat(n); [...e.children].forEach((x, i) => { x.classList.toggle('on', i < done); x.classList.toggle('now', i === done); }); },

  caption(t) { const c = $('#cap'); if (t && this.captions) { c.textContent = t; c.classList.add('on'); } else c.classList.remove('on'); },
  count(n) { const c = $('#count'); c.className = ''; void c.offsetWidth; c.textContent = n; c.classList.add('go'); }, uncount() { $('#count').classList.add('hide'); },
  /** point at something: hand('tap', x, y), or a list of points to slide along */
  hand(kind, x, y) {
    const h = $('#hand'); cancelAnimationFrame(this._h); const w = h.offsetWidth, at = (X, Y) => { h.style.transform = `translate(${X - w * .34}px,${Y - w * .10}px)`; };
    if (!kind) { h.classList.remove('on', 'tap'); return; } if (kind === 'tap') { h.style.opacity = ''; h.classList.add('on', 'tap'); at(x, y); return; }
    h.classList.remove('tap'); h.classList.add('on'); const pts = kind, t0 = performance.now(), T = 1900;
    const go = t => { const k = (Math.max(0, t - t0) % (T + 600)) / T; h.style.opacity = k > 1 ? 0 : ''; const e = Math.min(1, k), s = e * e * (3 - 2 * e), u = s * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(u)), f = u - i; at(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f); this._h = requestAnimationFrame(go); }; this._h = requestAnimationFrame(go);
  },
  handAt(sel) { const b = $(sel)?.getBoundingClientRect(); if (b) this.hand('tap', b.left + b.width * .5, b.top + b.height * .55); }, nohand() { this.hand(null); $('#hand').style.opacity = ''; },
};
export { url };
