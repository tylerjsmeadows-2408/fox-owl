// Buttons, names, captions and the pointing hand. Nothing here needs reading by the child.
import { NAMES } from './lines.js';
import { voice } from './voice.js';
import { url } from './gl.js';
import { RIBBON, moonsOf, byId } from './data.js';
import { click } from './sound.js';
const $ = s => document.querySelector(s), el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const I = {
  home: '<path d="M4 11.5 12 4l8 7.5"/><path d="M6.5 10v9.5h11V10"/>', back: '<path d="M10 5 3.5 11.5 10 18"/><path d="M4 11.5h11a5.5 5.5 0 0 1 0 11h-1" transform="translate(0 -1.5)"/>', gear: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8" stroke-dasharray="3.2 3.08" stroke-width="4"/>',
  glasses: '<circle cx="6.8" cy="13" r="4.3"/><circle cx="17.2" cy="13" r="4.3"/><path d="M11 12.4c.6-.7 1.4-.7 2 0M2.6 11.4 4 7.2M21.4 11.4 20 7.2"/><path d="M4.2 13.4c1.6 1.7 3.6 1.7 5.2 0M14.6 13.4c1.6 1.7 3.6 1.7 5.2 0" stroke-width="1.3"/>',
  far: '<circle cx="5" cy="12" r="2.6" fill="#fff"/><circle cx="20" cy="12" r="1.5" fill="#fff"/><path d="M10 12h6.4" stroke-dasharray=".1 3.2"/><path d="M8.6 6.4 5 6.4l1.8-2M5 6.4l1.8 2M16.4 6.4H20l-1.8-2M20 6.4l-1.8 2" stroke-width="1.6"/>',
  sizes: '<circle cx="8.6" cy="12" r="6.4"/><circle cx="19.4" cy="15.8" r="2.3" fill="#fff"/>', fast: '<path d="M4 6l7 6-7 6zM12.5 6l7 6-7 6z" fill="#fff"/>',
  play: '<path d="M6 4.5v15l13-7.5z"/>', view: '<path d="M2.5 12S6 6 12 6s9.500 6 9.500 6-3.500 6-9.500 6-9.500-6-9.500-6z"/><circle cx="12" cy="12" r="2.600"/>',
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
<div id="land">${btn('landBtn', pic('astronaut'), 'Land and walk here', 'pulse')}</div><div id="moons"></div>
<div id="ribbon">${RIBBON.map(id => `<button data-id="${id}">${pic(id)}<span></span></button>`).join('')}</div>
<div id="act"></div><div id="cap"></div><div id="count" class="hide"></div>
<div id="hand"><div class="rip"></div><svg viewBox="0 0 64 64"><path d="M22 6c-3 0-5 2.200-5 5v23l-4.500-4.200c-2.300-2-5.600-1.800-7.300.4-1.500 2-1.200 4.600.500 6.600L18 51c3 4.500 7.500 7 13.500 7h5C47 58 53 51 53 41V29c0-2.800-2-4.700-4.500-4.700-1.500 0-2.800.700-3.500 1.800-.6-2.200-2.300-3.500-4.500-3.500-1.700 0-3.100.800-3.900 2.100-.8-1.900-2.400-3-4.400-3-1.900 0-3.200.8-4.200 1.900V11c0-2.800-2.200-5-6-5z" fill="#fff" stroke="#23305e" stroke-width="3" stroke-linejoin="round"/></svg></div>`;
    u.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; click(); if (b.dataset.id) hooks.world?.(b.dataset.id); else if (b.id === 'ru' || b.id === 'en') hooks.lang?.(b.id); else if (b.id === 'gear') return; else hooks.press?.(b.id, b); });
    const g = $('#gear'); let t; const off = () => { clearTimeout(t); g.classList.remove('hold'); };
    g.addEventListener('pointerdown', () => { g.classList.add('hold'); t = setTimeout(() => { off(); hooks.grown?.(); }, 2000); }); for (const e of ['pointerup', 'pointercancel', 'pointerleave']) g.addEventListener(e, off);
    this.lang();
  },
  lang() { for (const b of document.querySelectorAll('#ribbon button')) { b.querySelector('span').textContent = nameOf(b.dataset.id); b.setAttribute('aria-label', nameOf(b.dataset.id)); } for (const l of ['ru', 'en']) $('#' + l).setAttribute('aria-pressed', voice.lang === l); document.documentElement.lang = voice.lang; if (this._n) this.name(this._n); $('#title h1').textContent = voice.lang === 'ru' ? 'КОСМОС' : 'SPACE'; },
  show(...ids) { for (const k of ['home', 'dock', 'tools', 'land', 'moons', 'ribbon', 'act', 'name']) $('#' + k).classList.toggle('hide', !ids.includes(k)); },
  name(id, color) { this._n = id; const n = $('#name'); if (color) n.style.setProperty('--c', color); if (!id) { n.innerHTML = ''; return; } const t = nameOf(id); n.classList.toggle('long', t.length > 9); n.innerHTML = [...t].map((c, i) => `<i style="--i:${i}">${c === ' ' ? '&nbsp;' : c}</i>`).join(''); },
  current(id) { for (const b of document.querySelectorAll('#ribbon button')) b.classList.toggle('on', b.dataset.id === id); },
  moons(planet, at) {
    const m = $('#moons'), list = planet ? moonsOf(planet) : []; if (m.dataset.of !== (planet || '')) { m.dataset.of = planet || ''; m.innerHTML = planet ? (list.length ? `<button class="m cnt" id="countBtn" aria-label="Count the moons" style="--i:0"><span>1 2 3</span></button>` : '') + list.map((x, i) => `<button class="m" data-id="${x.id}" aria-label="${nameOf(x.id)}" style="--i:${i + 1}">${pic(x.id)}<b>${i + 1}</b></button>`).join('') : ''; m.style.setProperty('--mb', list.length > 6 ? 'clamp(38px,7.4vmin,62px)' : ''); if (list.length <= 6) m.style.removeProperty('--mb'); }
    for (const b of m.querySelectorAll('[data-id]')) b.classList.toggle('on', b.dataset.id === at);
  },
  toggle(id, on) { $('#' + id)?.classList.toggle('on', !!on); },
  pulse(id, on = true) { $('#' + id)?.classList.toggle('pulse', on); },
  act(html) { $('#act').innerHTML = html || ''; },
  caption(t) { const c = $('#cap'); if (t && this.captions) { c.textContent = t; c.classList.add('on'); } else c.classList.remove('on'); },
  count(n) { const c = $('#count'); c.classList.remove('hide', 'go'); void c.offsetWidth; c.textContent = n; c.classList.add('go'); },
  uncount() { $('#count').classList.add('hide'); },
  /** point at something. kind: 'tap', or a list of points to slide along */
  hand(kind, x, y) {
    const h = $('#hand'); cancelAnimationFrame(this._h); const w = h.offsetWidth; const at = (X, Y) => { h.style.transform = `translate(${X - w * .34}px,${Y - w * .10}px)`; };
    if (!kind) { h.classList.remove('on', 'tap'); return; }
    if (kind === 'tap') { h.classList.add('on', 'tap'); at(x, y); return; }
    h.classList.remove('tap'); h.classList.add('on'); const pts = kind, t0 = performance.now(), T = 1900;
    const go = t => { const k = ((t - t0) % (T + 500)) / T; h.style.opacity = k > 1 ? 0 : ''; const u = Math.min(1, k) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(u)), f = u - i; at(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f); this._h = requestAnimationFrame(go); }; this._h = requestAnimationFrame(go);
  },
  handAt(sel) { const b = $(sel)?.getBoundingClientRect(); if (b) this.hand('tap', b.left + b.width * .5, b.top + b.height * .55); },
  nohand() { this.hand(null); $('#hand').style.opacity = ''; },
};
