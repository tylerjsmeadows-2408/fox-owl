/* Sky stories: the player. Which story, which line, whose voice, and what the pictures do. */
const App = (() => {
  const $ = id => document.getElementById(id), all = q => [...document.querySelectorAll(q)];
  const FRIEND = {
    ru: `<svg viewBox="0 0 100 100"><path d="M14 8 40 34 16 46Z" fill="#E9782F"/><path d="M86 8 60 34 84 46Z" fill="#E9782F"/><path d="M20 18 34 33 21 39Z" fill="#3B2F2A"/><path d="M80 18 66 33 79 39Z" fill="#3B2F2A"/><path d="M50 94C28 90 8 70 14 44 22 28 36 24 50 24s28 4 36 20c6 26-14 46-36 50Z" fill="#F08A3C"/><path d="M50 94C34 91 16 76 14 58c10 2 22 6 36 14 14-8 26-12 36-14-2 18-20 33-36 36Z" fill="#FFF8EE"/><circle cx="35" cy="52" r="4.2" fill="#3B2F2A"/><circle cx="65" cy="52" r="4.2" fill="#3B2F2A"/><circle cx="36.4" cy="50.6" r="1.3" fill="#fff"/><circle cx="66.4" cy="50.6" r="1.3" fill="#fff"/><ellipse cx="50" cy="71" rx="5" ry="3.8" fill="#3B2F2A"/><path d="M44 79c3 3 9 3 12 0" fill="none" stroke="#3B2F2A" stroke-width="2" stroke-linecap="round"/><circle cx="24" cy="64" r="4.5" fill="#F7B6A6" opacity=".8"/><circle cx="76" cy="64" r="4.5" fill="#F7B6A6" opacity=".8"/></svg>`,
    en: `<svg viewBox="0 0 100 100"><path d="M18 14 38 30 20 40Z" fill="#17807D"/><path d="M82 14 62 30 80 40Z" fill="#17807D"/><ellipse cx="50" cy="58" rx="37" ry="38" fill="#2AA6A0"/><ellipse cx="50" cy="72" rx="22" ry="21" fill="#D8F2EE"/><path d="M40 68l4 4 4-4M52 68l4 4 4-4M46 78l4 4 4-4" fill="none" stroke="#2AA6A0" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="35" cy="46" r="14" fill="#FFF8EE"/><circle cx="65" cy="46" r="14" fill="#FFF8EE"/><circle cx="37" cy="47" r="5.6" fill="#3B2F2A"/><circle cx="63" cy="47" r="5.6" fill="#3B2F2A"/><circle cx="38.8" cy="45" r="1.8" fill="#fff"/><circle cx="64.8" cy="45" r="1.8" fill="#fff"/><path d="M45 54h10l-5 9Z" fill="#F5B93B"/><path d="M14 62c-4 8-3 18 3 24M86 62c4 8 3 18-3 24" fill="none" stroke="#17807D" stroke-width="5" stroke-linecap="round"/></svg>`
  };
  all('[data-pic]').forEach(e => e.innerHTML = FRIEND[e.dataset.pic === 'fox' ? 'ru' : 'en']);
  const memo = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };

  /* ---------- from script to steps ---------- */
  const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'], WEEK = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
  /* how everything stands before the first line */
  const BASE = { moon: { th: 0, lit: 1, rays: 0, path: 0, sight: 0, nights: 0 }, year: { z: 1, ring: .3, H: -2, Y: -.05, point: 0, sleep: 0, glow: 0, week: 0 } };
  const STAYS = ['z', 'ring', 'H', 'Y', 'th', 'lit', 'sight'];             /* these keep their value until a line changes it; the rest go back to 0 */
  const TAKES = { z: 2.6, ring: 2, H: 2.6, Y: 3, th: 2.8, lit: 1, rays: 1.2, path: .8, sight: 1, nights: .1, point: .6, sleep: 1.4, glow: 1, week: .8 };
  let birthday = null;                                                     /* month 0-11, picked in the recorder */
  function build(name) {
    const rows = STORIES[name].steps.map(([id, en, ru, d, p]) => ({ id, en, ru, d, p })), ch = STORIES[name].chapters;
    if (name === 'year' && birthday != null) {
      let k = -1; rows.forEach((r, n) => { if (typeof r.p.Y === 'number' && r.p.Y > 0 && monthOf(r.p.Y)[0] === birthday) k = n; });
      const [id, en, ru, d, p] = STORIES.year.birthday, Y = rows[k].p.Y;
      rows.splice(k + 1, 0, { id, en, ru, d, p: { ...p, yard: 'bday' + birthday, Y: (Y + DAYS_BEFORE[birthday + 1] / 365) / 2 } });
    }
    let c = -1, end = BASE[name], cam = 'wide';
    for (const r of rows) {
      const k = ch.findIndex((q, n) => n > c && q.at === r.id); if (k >= 0) c = k;
      r.ch = c; r.from = end; r.end = { ...end }; r.to = {}; r.cam = cam = r.p.cam || cam;
      r.full = !!r.p.full || ['count', 'party', 'flip'].includes(r.p.fx);
      for (const q in end) {
        let v = q === 'H' ? hours(r, end.H) : q === 'week' ? +(c === 2) : r.p[q];
        if (v == null) v = STAYS.includes(q) ? end[q] : 0;
        r.to[q] = (Array.isArray(v) ? v : [[v]]).map(([a, s]) => [a, s ?? TAKES[q]]); r.end[q] = r.to[q].at(-1)[0];
      }
      end = r.end;
    }
    return rows;
  }
  /* In the year, the Earth keeps turning and stops where our house has the same time of day as the picture in the window. */
  function hours(r, H) {
    const p = r.p; if (p.H != null) return p.H; if (p.spins) return p.spins.map(([n, s]) => [H + n * 24, s]); if (r.ch !== 3) return null;
    const at = p.hod ?? sceneOf(p.yard).h; let to = H - (H % 24) + at; while (to < H + (p.hod != null ? 0 : 30)) to += 24; return [[to, 4]];
  }

  /* ---------- voices ---------- */
  /* Recordings, by script ('moon-en', 'year-ru' …) and line. The first Moon recordings are also MP3 files beside this page;
     a line recorded again later (saved after BUNDLE_AT) plays instead. */
  const BUNDLE_AT = 1798325518336, clips = { 'moon-en': {}, 'moon-ru': {}, 'year-en': {}, 'year-ru': {} }, heard = {}, pending = {};   /* pending: recorded but not saved yet */
  let bundleOk = true, lang = memo.get('skyLang') === 'ru' ? 'ru' : 'en', voiceOn = memo.get('moonVoice') !== 'off';
  const text = (key, id) => { const [s, l] = key.split('-'), r = STORIES[s].steps.concat([STORIES[s].birthday || []]).find(q => q[0] === id); return r ? r[l === 'ru' ? 2 : 1] : ''; };
  const saved = (key, id) => { const c = clips[key][id]; return c && c.t === text(key, id) ? c : null; };
  const bundled = (key, id) => key === 'moon-en' && bundleOk ? `voice/${id}.mp3` : null;
  const clipFor = (key, id) => { const c = saved(key, id), b = bundled(key, id); return c && (!b || c.at > BUNDLE_AT) ? c.a : b || null; };
  const aud = $('aud'), syn = window.speechSynthesis, HUSH = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQQAAAAAAAAA';
  const FAVOURITE = { en: /samantha|google us english|aria|jenny|ava|zira|karen|serena|female/i, ru: /milena|google русский|svetlana|katya|катя|irina|dariya|female/i };
  const talk = { mode: '', t0: 0, words: 0, wt: 0, on: false, cue: null, n: 0 };
  function pick(l) { const vs = (syn?.getVoices() || []).filter(v => (v.lang || '').toLowerCase().startsWith(l)); return vs.find(v => FAVOURITE[l].test(v.name)) || vs.find(v => /(us|ca|ru)$/i.test(v.lang)) || vs[0] || null; }
  syn?.getVoices();                                                        /* the list of voices arrives a little later */
  function speak(id) {
    talk.mode = ''; if (!syn) return;
    const v = pick(lang); if (!v && syn.getVoices().length) { if (lang === 'ru') note('This device has no Russian voice. Record the lines and the story will use yours.'); return; }
    const u = new SpeechSynthesisUtterance((ALOUD[lang]?.[id] || text(story + '-' + lang, id)).replace(/…/g, '.')), n = ++talk.n;
    if (v) u.voice = v; u.lang = v?.lang || (lang === 'ru' ? 'ru-RU' : 'en-US'); u.rate = .84; u.pitch = 1.08;
    u.onboundary = e => { if (n === talk.n && e.name !== 'sentence') { talk.words++; talk.wt = now(); } };
    u.onend = u.onerror = () => { if (n === talk.n) talk.on = false; };
    Object.assign(talk, { mode: 'tts', on: true, words: 0, t0: now() }); try { syn.speak(u); } catch (e) { talk.on = false; }
  }
  const now = () => performance.now() / 1000;
  function play(src, fail) { aud.onerror = fail || null; aud.src = src; aud.play().catch(e => { if (e?.name === 'NotAllowedError') blocked(); else if (e?.name !== 'AbortError' && e?.name !== 'NotSupportedError') fail?.(); }); }
  /* the browser wants a tap before it plays sound: stop and show the big button */
  function blocked() { if (view === 'show' && playing) { started = false; setPlay(false); } }
  function say() {
    hush(); const id = steps[i].id, key = story + '-' + lang; if (!voiceOn) return;
    const a = clipFor(key, id); if (!a) return speak(id);
    const n = ++talk.n, was = bundled(key, id) === a; Object.assign(talk, { mode: 'clip', t0: now(), cue: was ? null : saved(key, id)?.q || null });
    play(a, () => { /* no MP3 beside the page, as in the GitHub copy */
      if (was && bundleOk) { bundleOk = false; needOld(); } if (n !== talk.n || talk.mode !== 'clip') return;
      const b = clipFor(key, id); b && b !== a ? play(b, () => speak(id)) : speak(id);
    });
  }
  function hush() { if (syn?.speaking || syn?.pending) syn.cancel(); talk.n++; talk.mode = ''; talk.on = false; aud.pause(); }
  function busy() {
    if (talk.mode === 'tts') return talk.on && syn.speaking !== false; if (talk.mode !== 'clip') return false;
    const el = now() - talk.t0, du = aud.duration;                         /* never trust 'ended' alone: some browsers don't know a recording's length */
    if (aud.ended || el > 21) return false; if (isFinite(du) && du > 0 && (aud.currentTime >= du - .05 || el > du + 1)) return false; return !aud.paused || el < 1.5;
  }
  /* How far into the line the voice is, 0 to 1, in equal parts: for 'Three… two… one…' each number is a third. */
  function far(parts, slow) {
    const el = tIn, du = aud.duration;
    if (talk.mode === 'clip' && isFinite(du) && du > 0) { const q = [0, ...(talk.cue?.length === parts - 1 ? talk.cue : Array.from({ length: parts - 1 }, (_, k) => du * (k + 1) / parts)), du], t = aud.ended ? du : aud.currentTime; for (let k = 0; k < parts; k++) if (t < q[k + 1]) return (k + (t - q[k]) / (q[k + 1] - q[k])) / parts; return 1; }
    if (talk.mode === 'tts' && talk.words && parts === 3) return clamp((talk.words - 1 + Math.min(.95, (now() - talk.wt) / .9)) / 3);
    return clamp((el - .15) / slow);
  }

  /* ---------- saved recordings ---------- */
  let db = null, dbState = window.claude?.use ? 'wait' : 'none', subs = {}, onClips = () => {};
  const docOf = (key, id) => key === 'moon-en' ? `voice/${id}` : `voice/${key}/lines/${id}`;
  function listen(key) {
    if (!db || subs[key]) return; const q = key === 'moon-en' ? (bundleOk ? db.collection('voice').where('at', '>', BUNDLE_AT) : db.collection('voice')) : db.collection(`voice/${key}/lines`);
    subs[key] = q.onSnapshot(snap => {
      const next = {}; snap.docs.forEach(d => { const v = d.data(); if (typeof v?.a === 'string' && v.a.startsWith('data:audio/')) next[d.id] = { a: v.a, t: v.t, at: +v.at || 0, q: Array.isArray(v.q) ? v.q.map(Number) : null }; });
      clips[key] = { ...next, ...pending[key] }; if (snap.docs.length || !snap.metadata?.fromCache) heard[key] = 1; onClips(key);
    }, () => { heard[key] = 1; });
  }
  function needOld() { if (subs['moon-en']) { subs['moon-en'](); delete subs['moon-en']; } listen('moon-en'); }
  const loaded = key => dbState === 'none' || !!heard[key];
  function setBirthday(m) { m = Number.isInteger(m) && m >= 0 && m < 12 ? m : null; if (m === birthday) return; birthday = m; if (story === 'year') { const id = steps[i]?.id, n = i; steps = build('year'); const k = steps.findIndex((r, q) => r.id === id && Math.abs(q - n) < 3); i = k < 0 ? Math.min(n, steps.length - 1) : k; if (view === 'show') { drawChaps(); marks(); } } onClips('settings'); }

  /* ---------- moving through a story ---------- */
  let view = 'lib', story = null, steps = [], i = 0, playing = false, ended = false, started = false, hold = 0, tIn = 0, held = 0, quiet = 0;
  let cur = {}, start = {}, sc = { a: 'ny', b: 'ny', k: 1 }, cam = { a: 'wide', b: 'wide', k: 1 }, big = { on: false, k: 0, full: false, fx: null }, capTimer = 0;
  const T = () => UI[lang];
  function go(n, jump) {
    const near = !jump && n === i + 1, first = !cur || jump === 'open'; i = clamp(n, 0, steps.length - 1) | 0;
    const r = steps[i]; start = near ? { ...cur } : { ...r.from }; cur = { ...start }; tIn = held = quiet = 0; ended = false; $('over').hidden = playing || started;
    const y = r.p.yard || 'moon'; if (first) sc = { a: y, b: y, k: 1 }; else if (sc.b !== y) sc = { a: sc.k > .5 ? sc.b : sc.a, b: y, k: 0 };
    if (first) cam = { a: r.cam, b: r.cam, k: 1 }; else if (cam.b !== r.cam) cam = { a: cam.k > .5 ? cam.b : cam.a, b: r.cam, k: 0 };
    if (r.full || r.p.fx) { if (!big.on || big.fx !== r.p.fx) { if (!big.on) party.clear(); } big = { on: true, k: first && r.full ? 1 : big.k, full: r.full, fx: r.p.fx || null }; } else big.on = false;
    $('big').style.pointerEvents = r.full && r.p.fx !== 'count' ? 'auto' : 'none';
    date(); caption(first); marks(); if (started || playing) hold ? 0 : say(); remember();
  }
  function date() { const r = steps[i], u = T(), g = r.p.tag; $('date').hidden = !r.full; if (r.full) $('date').textContent = g === 'eve' ? u.eve(r.p.year) : g === 'newyear' ? u.newyear(r.p.year) : u.yard; }
  function caption(quick) {
    const r = steps[i], c = $('cap'), m = MONTHS.indexOf(r.id), d = WEEK.indexOf(r.id), put = () => {
      const s = r[lang], cut = m >= 0 ? /^([^.]+\.)\s+(.+)$/.exec(s) : null; c.replaceChildren(); c.lang = lang; c.className = d >= 0 ? 'big' : '';
      c.style.setProperty('--c', d >= 0 ? DAY_C[d] : m >= 0 ? MONTH_C[m] : '');
      if (cut) { const b = document.createElement('b'); b.textContent = cut[1].slice(0, -1); c.append(b, cut[2]); } else c.textContent = s;
    };
    clearTimeout(capTimer); if (quick) return put(); c.classList.add('out'); capTimer = setTimeout(put, 200);
  }
  function marks() {
    const r = steps[i], ch = STORIES[story].chapters;
    all('#chaps button').forEach((b, k) => { const part = steps.filter(q => q.ch === k), at = part.indexOf(r); b.style.setProperty('--p', (k < r.ch ? 100 : k > r.ch ? 0 : (at + 1) / part.length * 100) + '%'); b.setAttribute('aria-current', k === r.ch); });
    all('#chaps i').forEach((d, k) => d.className = k === i ? 'on' : k < i ? 'past' : '');
    $('yardBox').classList.toggle('look', r.p.look === 'yard'); $('days').hidden = !(ch.length > 1 && r.ch === 2);
    const d = WEEK.indexOf(r.id); all('#days button').forEach((b, k) => b.className = d === k ? 'on' : (d >= 0 ? k < d : r.id === 'seven') ? 'past' : '');
    $('space').style.cursor = r.ch === 3 ? 'pointer' : '';
  }
  function tag() {
    const r = steps[i], u = T(), g = r.p.tag; let s = u.yard;
    if (story === 'year') { if (Array.isArray(g)) s = u.date(...g); else if (r.ch === 3) { const m = Math.min(11, monthOf(cur.Y)[0]); s = u.seasons[MONTHS.includes(r.id) || r.p.Y > 0 ? [0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 0][MONTHS.includes(r.id) ? MONTHS.indexOf(r.id) : m] : 0]; } else if (r.ch > 0) { const h = ((cur.H % 24) + 24) % 24; s = u.parts[h < 5.6 || h >= 20.5 ? 0 : h < 11 ? 1 : h < 17 ? 2 : 3]; } else s = u.seasons[0]; }
    if ($('tag').textContent !== s) $('tag').textContent = s;
  }
  function drawChaps() {
    const ch = STORIES[story].chapters; $('chaps').innerHTML = ch.length > 1 ? ch.map((c, k) => `<button data-ch="${k}">${c[lang]}</button>`).join('') : steps.map(() => '<i></i>').join('');
    $('days').innerHTML = T().days.map((d, k) => `<button data-day="${k}" style="--c:${DAY_C[k]}">${d}</button>`).join('');
  }
  const PAUSE = '<path d="M6 4.5h4v15H6zM14 4.5h4v15h-4z"/>', PLAY = '<path d="M7 4.5v15l13-7.5z"/>';
  function setPlay(p) { playing = p; if (!p) hush(); $('play').setAttribute('aria-label', p ? T().pause : T().play); $('play').firstElementChild.innerHTML = p ? PAUSE : PLAY; $('over').hidden = p || !(ended || !started); $('go').lastElementChild.textContent = ended ? T().again : T().watch; $('more').hidden = !ended; }
  /* Phones let a page speak or play sound only after it has done so once from a tap. A story can use both, so the first tap starts both. */
  let free = false;
  function unlock(speaksNow) { if (free) return; free = true; play(HUSH); if (!speaksNow && syn) try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; syn.speak(u); } catch (e) {} }
  /* Recordings can take a moment to arrive: wait a little before the first line, so it isn't read by the wrong voice. */
  function begin() {
    const fresh = !started, again = ended, key = story + '-' + lang, here = loaded(key); started = true;
    if (voiceOn) unlock(here && !clipFor(key, steps[again ? 0 : i].id)); hold = voiceOn && !here ? now() + 3.5 : 0;
    if (again) go(0, true); setPlay(true); if (!again && !hold && (fresh || !busy())) say();
  }
  function open(name, play, at = 0) {
    hush(); story = name; steps = build(name); view = 'show'; started = false; ended = false; playing = false; $('lib').hidden = true; $('show').hidden = false; party.clear(); big = { on: false, k: 0, full: false, fx: null };
    $('stage').classList.toggle('moon', name === 'moon'); listen(name + '-' + lang); drawChaps(); size(); go(at, 'open'); play ? begin() : setPlay(false); setHash();
  }
  function home() { setPlay(false); hush(); hold = 0; view = 'lib'; $('show').hidden = true; $('lib').hidden = false; size(); setHash(); remember(); }
  function setLang(l, only) {
    if (l !== lang) { lang = l; memo.set('skyLang', l); }
    document.documentElement.lang = l; const u = T(); all('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === l));
    $('libTitle').textContent = u.stories; all('.card').forEach(c => c.querySelector('b').textContent = STORIES[c.dataset.story].title[l]);
    for (const [id, k] of [['home', 'home'], ['restart', 'restart'], ['back', 'back'], ['next', 'next']]) $(id).setAttribute('aria-label', u[k]);
    $('space').setAttribute('aria-label', u.whole); $('yard').setAttribute('aria-label', u.yard); $('more').textContent = u.more; $('cap').title = u.say; voiceIcon(); ['moon-', 'year-'].forEach(s => listen(s + l));
    if (view === 'show' && !only) { drawChaps(); date(); caption(); marks(); const on = started && !ended; setPlay(playing); if (on) { held = 0; loaded(story + '-' + l) ? say() : (hush(), hold = now() + 3.5); } setHash(); }
  }
  function voiceIcon() { $('voice').setAttribute('aria-pressed', voiceOn); $('voice').setAttribute('aria-label', voiceOn ? T().voiceOn : T().voiceOff); $('voice').firstElementChild.innerHTML = '<path d="M4 9h4l5-4v14l-5-4H4z"/>' + (voiceOn ? '<path d="M15.5 8.5a5 5 0 0 1 0 7l-1.2-1.2a3.3 3.3 0 0 0 0-4.6zM18 6a8.5 8.5 0 0 1 0 12l-1.2-1.2a6.8 6.8 0 0 0 0-9.6z"/>' : '<path d="m15 9.2 1.2-1.2 2.3 2.3 2.3-2.3 1.2 1.2-2.3 2.3 2.3 2.3-1.2 1.2-2.3-2.3-2.3 2.3-1.2-1.2 2.3-2.3z"/>'); }
  let noteTimer = 0; const noted = new Set();
  function note(s) { if (noted.has(s)) return; noted.add(s); $('note').textContent = s; $('note').hidden = false; clearTimeout(noteTimer); noteTimer = setTimeout(() => $('note').hidden = true, 9000); }

  /* links: #moon, #moon-ru, #year, #year-ru; anything else is the story picker */
  const hashNow = () => view === 'show' ? '#' + story + (lang === 'ru' ? '-ru' : '') : '#stories';
  function setHash() { const h = hashNow(); if (location.hash !== h && !(view === 'lib' && !location.hash)) location.hash = h; }
  function route() { const m = /^#(moon|year)(-ru)?$/.exec(location.hash); if (location.hash === hashNow()) return; if (m) { const l = m[2] ? 'ru' : 'en'; if (view === 'show' && story === m[1]) return setLang(l); setLang(l, true); open(m[1], false); } else if (view !== 'lib') home(); }
  let extra = () => ({});
  function remember() { window.claude?.hot?.snapshot?.(() => ({ view, story, lang, i, ...extra() })); }

  /* ---------- drawing ---------- */
  const space = new Space($('space')), yard = new Yard($('yard')), party = new Party($('big')), pic = { moon: new Yard(document.querySelector('[data-story=moon] canvas')), year: new Space(document.querySelector('[data-story=year] canvas')) };
  document.fonts?.load('700 40px Andika', '0123456789').then(() => party.cut.clear(), () => {});   /* the big numbers wait for their letters */
  let q = 1, slow = 0, last = 0, skip = 0;
  function size() {
    const d = Math.min(2, window.devicePixelRatio || 1) * q, fit = (o, c, k = 1) => { const w = c.clientWidth, h = c.clientHeight; if (w > 0 && h > 0) o.size(w, h, d * k); };
    if (view === 'lib') { fit(pic.moon, pic.moon.cv, .8); fit(pic.year, pic.year.cv, .8); } else { fit(space, $('space')); fit(yard, $('yard')); fit(party, $('big'), .9); }
  }
  const sizer = new ResizeObserver(size); [$('stage'), $('cards'), $('spaceBox'), $('yardBox')].forEach(e => sizer.observe(e));
  const toward = (a, b, s) => a < b ? Math.min(b, a + s) : Math.max(b, a - s);
  function values() {
    const r = steps[i]; for (const k in r.to) { let a = start[k], t = tIn, v = a; for (const [b, s] of r.to[k]) { if (t >= s || calm) { v = a = b; t -= s; } else { v = lerp(a, b, smooth(t / s)); break; } } cur[k] = v; }
  }
  const awake = H => smooth((Math.cos((H - 12) * Math.PI / 12) + .5) / .25);
  function paint(t, dt) {
    const r = steps[i], hidden = big.full && big.k > .99; sc.k = toward(sc.k, 1, dt / .9); cam.k = toward(cam.k, 1, dt / 1.7); big.k = toward(big.k, big.on ? 1 : 0, dt / .8);
    if (!hidden) {
      if (story === 'moon') { space.phases({ t, th: cur.th, lit: cur.lit, rays: cur.rays, path: cur.path, sight: cur.sight, shots: [cam.a, cam.b, smooth(cam.k)] }); yard.draw({ a: 'moon', b: 'moon', k: 0, H: 23, t, moon: { th: cur.th, lit: cur.lit, big: true } }); }
      else {
        const months = typeof r.p.Y === 'number' && r.p.Y > 0, night = sceneOf(sc.b).h === 'H';
        space.year({ t, z: cur.z, H: cur.H, Y: cur.Y, ring: cur.ring, arc: r.p.arc ? (r.p.arc > 1 ? r.p.arc : r.from.H) : null, week: cur.week, week0: week0(), cheer: r.id === 'seven', point: cur.point, sleep: cur.sleep, awake: r.ch === 1 || r.ch === 2 ? awake(cur.H) : 1, glow: cur.glow, bday: birthday ?? -1, year: r.id === 'recap' ? 2028 : 2027, hi: months, m: r.ch === 3 && months ? monthOf(cur.Y)[0] : 11, foot: 48 * cur.week });
        yard.draw({ a: sc.a, b: sc.b, k: sc.k, H: cur.H, t, sleep: cur.sleep, moon: night ? { th: 118, lit: 1 } : null });
      }
      tag();
    }
    if (big.k > .005) { const fx = big.on ? big.fx : null, p = r.p; $('big').style.opacity = smooth(big.k); party.draw({ full: big.full ? 1 : 0, fx, p: fx === 'count' ? (started ? far(3, 3.2) * 3 : .4) : far(2, 4.6), from: p.from, to: fx === 'flip' ? p.year : null, dt, t, scene: story === 'moon' ? 'moon' : 'ny', H: 23, moon: story === 'moon' ? { th: big.on ? cur.nights : 0, lit: 1, big: true } : null }); } else if ($('big').style.opacity !== '0') $('big').style.opacity = 0;
  }
  const week0 = () => (steps.find(r => r.ch === 2) || steps[0]).from.H ?? 79;
  function tick(ms) {
    requestAnimationFrame(tick); const t = ms / 1000, real = t - last, dt = clamp(real, 0, .1); last = t;
    if (document.hidden) return;
    if (view === 'lib') { if ((skip ^= 1) || paused) return; const y = calm ? .47 : (t / 30 + .5) % 1.12; if (pic.moon.w) pic.moon.draw({ a: 'moon', b: 'moon', k: 0, H: 23, t, moon: { th: calm ? 40 : t * 15, lit: 1, big: true } }); if (pic.year.w) pic.year.year({ t, z: 1, H: t * 9, Y: Math.min(1, y), ring: 1, arc: null, week: 0, week0: 79, point: 0, sleep: 0, awake: 1, glow: y > 1 ? 1 : 0, bday: -1, year: '', hi: y < 1, m: monthOf(Math.min(y, .999))[0], foot: 0 }); return; }
    if (paused || !space.w || !yard.w) return;
    if (hold) { if (loaded(story + '-' + lang) || now() > hold) { hold = 0; if (playing) say(); } } else {
      tIn += dt; if (playing) { held += dt; quiet = busy() ? 0 : quiet + dt; const r = steps[i]; if (held >= r.d && (quiet >= (r.p.big ? 1.2 : .45) || held > r.d + 20)) { if (i < steps.length - 1) go(i + 1); else { ended = true; setPlay(false); } } }
    }
    values(); paint(t, dt);
    /* if the pictures can't keep up, draw them a little less sharp */
    if (real < .3) { slow = slow * .96 + real * .04; if (slow > .034 && q > .55) { q *= .8; slow = .016; size(); } }
  }
  let paused = false;                                                     /* while the recorder covers the page */

  /* ---------- buttons ---------- */
  const step = d => { started = true; if (ended && d > 0) return begin(); go(i + d, d < 0); };
  all('.card').forEach(c => c.onclick = () => open(c.dataset.story, true));
  all('[data-lang]').forEach(b => b.onclick = () => setLang(b.dataset.lang));
  $('home').onclick = $('more').onclick = home; $('go').onclick = begin; $('play').onclick = () => playing ? setPlay(false) : begin();
  $('next').onclick = () => step(1); $('back').onclick = () => step(-1); $('restart').onclick = () => { started = true; go(0, true); setPlay(true); };
  $('chaps').onclick = e => { const b = e.target.closest('button'); if (!b) return; started = true; const n = steps.findIndex(r => r.ch === +b.dataset.ch); setPlay(true); go(n, true); };
  $('days').onclick = e => { const b = e.target.closest('button'); if (b) { started = true; go(steps.findIndex(r => r.id === WEEK[+b.dataset.day]), true); } };
  $('space').onclick = e => { /* tap a month on the big ring to go there */
    if (story !== 'year' || steps[i].ch !== 3 || cur.z < .95) return; const b = $('space').getBoundingClientRect(), p = space.yearPlan(0), x = (e.clientX - b.left - p.C[0]) / p.A, y = (p.C[1] - (e.clientY - b.top)) / p.B, d = Math.hypot(x, y); if (d < .5 || d > 1.35) return;
    const m = monthOf(((Math.atan2(y, x) / TAU) + 1) % 1)[0]; started = true; go(steps.findIndex(r => r.id === MONTHS[m]), true);
  };
  $('big').onpointerdown = e => { const b = $('big').getBoundingClientRect(); party.launch(e.clientX - b.left, Math.min(e.clientY - b.top, b.height * .62), Math.min(b.width, b.height) * .24); };
  $('voice').onclick = () => { voiceOn = !voiceOn; memo.set('moonVoice', voiceOn ? 'on' : 'off'); voiceIcon(); voiceOn && started ? say() : hush(); };
  $('cap').onclick = () => { if (!voiceOn) { voiceOn = true; memo.set('moonVoice', 'on'); voiceIcon(); } started = true; $('over').hidden = true; say(); };
  /* the space bar plays and pauses, unless someone is moving through the buttons with the keyboard */
  let byKey = false; document.addEventListener('focusin', e => byKey = e.target.matches('button:focus-visible'));
  const onButton = e => byKey && !!e.target.closest?.('button');
  addEventListener('keydown', e => {
    if (view !== 'show' || paused) return;
    if (e.key === ' ') { if (onButton(e)) return; e.preventDefault(); playing ? setPlay(false) : begin(); } else if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1); else if (e.key === 'Escape') home();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing) setPlay(false); });
  addEventListener('hashchange', route);

  function boot(d) {
    if (d?.lang) lang = d.lang === 'ru' ? 'ru' : 'en'; else { const m = /^#(moon|year)(-ru)?$/.exec(location.hash); if (m) lang = m[2] ? 'ru' : 'en'; }
    setLang(lang, true); if (d?.view === 'show' && STORIES[d.story]) open(d.story, false, d.i | 0); else route(); size(); requestAnimationFrame(tick); App.restored = d; App.reopen?.();
  }
  (async () => {
    db = await window.claude?.use?.('db') || null; dbState = db ? 'ok' : 'none'; if (!db) return;
    db.doc('voice/settings').onSnapshot(s => setBirthday(s.exists ? s.data()?.birthday : null), () => {});
    ['moon-', 'year-'].forEach(s => listen(s + lang)); const user = await window.claude.use('user'); if ((await user?.canEdit?.()) ?? false) { $('recBtn').hidden = false; App.reopen?.(); }
  })();
  setTimeout(() => window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {}));

  return { $, FRIEND, onButton, clips, pending, text, saved, bundled, clipFor, listen, docOf, hush, remember, setBirthday,
    play: src => { hush(); play(src); }, get db() { return db; }, get lang() { return lang; }, get story() { return story; }, get birthday() { return birthday; },
    set onClips(f) { onClips = f; }, set extra(f) { extra = f; }, cover(on) { paused = on; if (on && view === 'show') setPlay(false); hush(); } };
})();
