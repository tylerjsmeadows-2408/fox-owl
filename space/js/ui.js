// Buttons, names, captions and the pointing hand. Nothing here needs reading by the child.
import { NAMES } from './lines.js';
import { voice } from './voice.js';
import { url } from './gl.js';
import { RIBBON, moonsOf, byId } from './data.js';
import { click } from './sound.js';
export const $ = s => document.querySelector(s); const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const I = {
  home: '<path d="M4 11.5 12 4l8 7.5"/><path d="M6.5 10v9.5h11V10"/>', back: '<path d="M10 5 3.5 11.5 10 18"/><path d="M4 11.5h11a5.5 5.5 0 0 1 0 11h-1" transform="translate(0 -1.5)"/>', gear: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8" stroke-dasharray="3.2 3.08" stroke-width="4"/>',
  glasses: '<circle cx="6.8" cy="13" r="4.3"/><circle cx="17.2" cy="13" r="4.3"/><path d="M11 12.4c.6-.7 1.4-.7 2 0M2.6 11.4 4 7.2M21.4 11.4 20 7.2"/><path d="M4.2 13.4c1.6 1.7 3.6 1.7 5.2 0M14.6 13.4c1.6 1.7 3.6 1.7 5.2 0" stroke-width="1.3"/>',
  far: '<circle cx="5" cy="12" r="2.6" fill="#fff"/><circle cx="20" cy="12" r="1.5" fill="#fff"/><path d="M10 12h6.4" stroke-dasharray=".1 3.2"/><path d="M8.6 6.4 5 6.4l1.8-2M5 6.4l1.8 2M16.4 6.4H20l-1.8-2M20 6.4l-1.8 2" stroke-width="1.6"/>',
  sizes: '<circle cx="8.6" cy="12" r="6.4"/><circle cx="19.4" cy="15.8" r="2.3" fill="#fff"/>', fast: '<path d="M4 6l7 6-7 6zM12.5 6l7 6-7 6z" fill="#fff"/>',
  turn: '<path d="M19.500 12a7.500 7.500 0 1 1-2.400-5.500"/><path d="M17.800 2.800v4.200h-4.200"/>', air: '<circle cx="12" cy="9" r="6.500" fill="#fff"/><path d="M12 15.500c-1.500 2 1.500 3 0 6"/>',
  milk: '<path d="M5.500 6h10.500l-.8 14.500a1.500 1.500 0 0 1-1.500 1.400H7.800a1.500 1.500 0 0 1-1.500-1.400z"/><path d="M6.200 10.500h9.200l-.6 9.800H6.800z" fill="#fff"/><path d="M15.900 9h2.600a2 2 0 0 1 2 2v2.600a3 3 0 0 1-3 3h-2"/>', orbit: '<circle cx="12" cy="12" r="4.600" fill="#fff"/><ellipse cx="12" cy="12" rx="10.500" ry="4.600" transform="rotate(-24 12 12)"/>',
  play: '<path d="M6 4.5v15l13-7.5z"/>', fire: '<path d="M12 2.500c1 3.600 5.500 6 5.500 11.200a5.500 5.500 0 0 1-11 0c0-2.200 1-3.700 2.200-4.900.2 1.500.8 2.400 1.700 2.800C10 8.500 10.300 5 12 2.500z" fill="#ffb52e" stroke="#fff"/>', split: '<path d="M8 9.500V7c0-2.500 2-4.500 4-5.500 2 1 4 3 4 5.500v2.500z" fill="#fff"/><path d="M8 14.500h8V21H8z" fill="#ffb52e"/><path d="M4 9.500v-4M4 14.500v4M20 9.500v-4M20 14.500v4M2.500 7 4 5.500 5.500 7M2.500 17 4 18.500 5.500 17M18.500 7 20 5.500 21.500 7M18.500 17 20 18.500 21.500 17" stroke-width="1.500"/>', chute: '<path d="M3 10.500a9 8 0 0 1 18 0c-1.500-1.200-3-1.200-4.500 0-1.500-1.200-3-1.200-4.500 0-1.500-1.200-3-1.200-4.500 0-1.500-1.200-3-1.200-4.500 0z" fill="#ff7a2b"/><path d="M3.500 11 11 19M20.500 11 13 19M12 11v8"/><circle cx="12" cy="20.500" r="1.600" fill="#fff"/>', key: '<circle cx="7.500" cy="12" r="4.200"/><path d="M11.700 12H21v3.500M17 12v2.700"/>', next: '<path d="M5 5l9 7-9 7z" fill="#fff"/><path d="M18 5v14" stroke-width="3"/>', open: '<path d="M11 4C7 6 5.500 9 5.500 13v5H11zM13 4c4 2 5.500 5 5.500 9v5H13z" fill="#fff"/><path d="M3.500 9 1.500 11l2 2M20.500 9l2 2-2 2"/>', boot: '<path d="M7 3h6v8l6 3.200c1.200.7 1.800 1.600 1.800 3V19H7z" fill="#fff"/><path d="M6 21.500h15.500" stroke-width="2.600"/>', flag: '<path d="M6 21.500V3" stroke-width="2.400"/><path d="M6 4h13v8.500H6z" fill="#ffb52e"/>', heart: '<path d="M12 20S3.500 15 3.500 9A4.300 4.300 0 0 1 12 7a4.300 4.300 0 0 1 8.500 2c0 6-8.500 11-8.500 11z" fill="#ff5a6e"/>', hop: '<path d="M3 20c2.500-12 8-14 12-6"/><path d="M12.500 14.500 15.500 15 16.500 12" /><path d="M2.500 21.500h19" stroke-width="2.600"/><circle cx="6" cy="7" r="0"/>', link: '<path d="M3 9h6v6H3zM15 9h6v6h-6z" fill="#fff"/><path d="M10.500 12h3M11 5.500 12.500 7M13 5 12.500 7"/>', view: '<path d="M2.5 12S6 6 12 6s9.500 6 9.500 6-3.500 6-9.500 6-9.500-6-9.500-6z"/><circle cx="12" cy="12" r="2.600"/>',
};
export const icon = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
export const pic = k => `<img src="${url('ui/' + k + '.webp')}" alt="" draggable="false">`;
const ring = '<svg class="ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48"/></svg>';
export const nameOf = id => (NAMES[id] || [id, id])[voice.lang === 'ru' ? 0 : 1];
export const btn = (id, inner, label, cls = '') => `<button class="r ${cls}" id="${id}" aria-label="${label}">${inner}</button>`;
let hooks = {};
export const ui = {
  captions: true,
  init(h) {
    hooks = h; const u = $('#ui');
    u.innerHTML = `<div id="tl">${btn('home', icon('home'), 'Back')}${btn('gear', ring + icon('gear'), 'Grown-ups: press and hold for 2 seconds')}</div>
<div id="tr"><button class="r" id="ru" style="--c:var(--berry)" aria-label="Русский">${pic('yuri')}</button><button class="r" id="en" style="--c:var(--teal)" aria-label="English">${pic('neil')}</button></div>
<div id="name" aria-live="polite"></div>
<div id="dock">${btn('a_build', pic('rocket'), 'Build and launch a rocket')}${btn('a_vostok', pic('vostok'), 'Yuri Gagarin’s flight')}${btn('a_apollo', pic('eagle'), 'Apollo 11 Moon landing')}${btn('a_bendy', pic('bendy'), 'Bendy space: play with gravity')}</div>
<div id="tools">${btn('t_glasses', icon('glasses'), 'Gravity glasses')}${btn('t_sizes', icon('sizes'), 'Real sizes')}${btn('t_far', icon('far'), 'Real distances')}${btn('t_fast', icon('fast'), 'Faster')}</div>
<div id="side"></div><div id="right"></div>
<div id="land">${btn('landBtn', pic('astronaut'), 'Land and walk here', 'pulse')}</div><div id="moons"></div>
<div id="ribbon">${RIBBON.map(id => `<button data-id="${id}">${pic(id)}<span></span></button>`).join('')}</div>
<div id="act"></div><div id="skipBox">${btn('skip', icon('next'), 'Next part')}</div><div id="cap"></div><div id="count" class="hide"></div>
<div id="hand"><div class="rip"></div><svg viewBox="0 0 64 64"><path d="M22 6c-3 0-5 2.200-5 5v23l-4.500-4.200c-2.300-2-5.600-1.800-7.300.4-1.500 2-1.200 4.600.500 6.600L18 51c3 4.500 7.500 7 13.500 7h5C47 58 53 51 53 41V29c0-2.800-2-4.700-4.500-4.700-1.500 0-2.800.700-3.500 1.800-.6-2.200-2.300-3.500-4.500-3.500-1.700 0-3.100.800-3.900 2.100-.8-1.900-2.400-3-4.400-3-1.900 0-3.200.8-4.200 1.900V11c0-2.800-2.200-5-6-5z" fill="#fff" stroke="#23305e" stroke-width="3" stroke-linejoin="round"/></svg></div>`;
    u.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; click(); if (b.dataset.id) hooks.world?.(b.dataset.id); else if (b.id === 'ru' || b.id === 'en') hooks.lang?.(b.id); else if (b.id === 'gear') return; else hooks.press?.(b.id, b); });
    const g = $('#gear'); let t; const off = () => { clearTimeout(t); g.classList.remove('hold'); };
    g.addEventListener('pointerdown', () => { g.classList.add('hold'); t = setTimeout(() => { off(); hooks.grown?.(); }, 2000); }); for (const e of ['pointerup', 'pointercancel', 'pointerleave']) g.addEventListener(e, off);
    this.lang();
  },
  lang() { for (const b of document.querySelectorAll('#ribbon button')) { b.querySelector('span').textContent = nameOf(b.dataset.id); b.setAttribute('aria-label', nameOf(b.dataset.id)); } for (const l of ['ru', 'en']) $('#' + l).setAttribute('aria-pressed', voice.lang === l); document.documentElement.lang = voice.lang; if (this._n) this.name(this._n); $('#title h1').textContent = voice.lang === 'ru' ? 'КОСМОС' : 'SPACE'; },
  show(...ids) { document.querySelector('#skipBox').classList.toggle('hide', !ids.includes('skip')); for (const k of ['home', 'dock', 'tools', 'land', 'moons', 'ribbon', 'act', 'name']) $('#' + k).classList.toggle('hide', !ids.includes(k)); },
  name(id, color) { this._n = id; const n = $('#name'); if (color) n.style.setProperty('--c', color); if (!id) { n.innerHTML = ''; return; } const t = nameOf(id); n.classList.toggle('long', t.length > 9); n.innerHTML = [...t].map((c, i) => `<i style="--i:${i}">${c === ' ' ? '&nbsp;' : c}</i>`).join(''); },
  current(id) { for (const b of document.querySelectorAll('#ribbon button')) b.classList.toggle('on', b.dataset.id === id); },
  moons(planet, at) {
    const m = $('#moons'), list = planet ? moonsOf(planet) : []; if (m.dataset.of !== (planet || '')) { m.dataset.of = planet || ''; m.innerHTML = planet ? (list.length ? `<button class="m cnt" id="countBtn" aria-label="Count the moons" style="--i:0"><span>1 2 3</span></button>` : '') + list.map((x, i) => `<button class="m" data-id="${x.id}" aria-label="${nameOf(x.id)}" style="--i:${i + 1}">${pic(x.id)}<b>${i + 1}</b></button>`).join('') : ''; m.style.setProperty('--mb', list.length > 6 ? 'clamp(38px,7.4vmin,62px)' : ''); if (list.length <= 6) m.style.removeProperty('--mb'); }
    for (const b of m.querySelectorAll('[data-id]')) b.classList.toggle('on', b.dataset.id === at);
  },
  toggle(id, on) { $('#' + id)?.classList.toggle('on', !!on); },
  pulse(id, on = true) { $('#' + id)?.classList.toggle('pulse', on); },
  act(html) { $('#act').innerHTML = html || ''; }, side(html) { $('#side').innerHTML = html || ''; }, right(html) { $('#right').innerHTML = html || ''; },
  caption(t) { const c = $('#cap'); if (t && this.captions) { c.textContent = t; c.classList.add('on'); } else c.classList.remove('on'); },
  /** a big number. in the middle, or smaller at [x, y] so it does not cover what is happening */
  count(n, at) { const c = $('#count'), p = Array.isArray(at); c.className = p ? 's' : ''; c.style.left = p ? Math.max(80, Math.min(innerWidth - 80, at[0])) + 'px' : ''; c.style.top = p ? Math.max(80, Math.min(innerHeight - 80, at[1])) + 'px' : '';  void c.offsetWidth; c.textContent = n; c.classList.add('go'); },
  uncount() { $('#count').classList.add('hide'); },
  /** point at something. kind: 'tap', or a list of points to slide along */
  hand(kind, x, y) {
    const h = $('#hand'); cancelAnimationFrame(this._h); const w = h.offsetWidth; const at = (X, Y) => { h.style.transform = `translate(${X - w * .34}px,${Y - w * .10}px)`; };
    if (!kind) { h.classList.remove('on', 'tap'); return; }
    if (kind === 'tap') { h.classList.add('on', 'tap'); at(x, y); return; }
    h.classList.remove('tap'); h.classList.add('on'); const pts = kind, t0 = performance.now(), T = 1900;
    const go = t => { const k = (Math.max(0, t - t0) % (T + 500)) / T; h.style.opacity = k > 1 ? 0 : ''; const u = Math.min(1, k) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(u)), f = u - i; at(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f); this._h = requestAnimationFrame(go); }; this._h = requestAnimationFrame(go);
  },
  handAt(sel) { const b = $(sel)?.getBoundingClientRect(); if (b) this.hand('tap', b.left + b.width * .5, b.top + b.height * .55); },
  nohand() { this.hand(null); $('#hand').style.opacity = ''; },
};
