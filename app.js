(() => {
  'use strict';
  const VERSION = '0.2.0';
  const $ = id => document.getElementById(id);
  const NS = 'http://www.w3.org/2000/svg';
  const C = window.CONTENT;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  /* ================= friends and stars ================= */
  const FOX = `<svg viewBox="0 0 100 100"><path d="M14 8 40 34 16 46Z" fill="#E9782F"/><path d="M86 8 60 34 84 46Z" fill="#E9782F"/><path d="M20 18 34 33 21 39Z" fill="#3B2F2A"/><path d="M80 18 66 33 79 39Z" fill="#3B2F2A"/><path d="M50 94C28 90 8 70 14 44 22 28 36 24 50 24s28 4 36 20c6 26-14 46-36 50Z" fill="#F08A3C"/><path d="M50 94C34 91 16 76 14 58c10 2 22 6 36 14 14-8 26-12 36-14-2 18-20 33-36 36Z" fill="#FFF8EE"/><circle cx="35" cy="52" r="4.2" fill="#3B2F2A"/><circle cx="65" cy="52" r="4.2" fill="#3B2F2A"/><circle cx="36.4" cy="50.6" r="1.3" fill="#fff"/><circle cx="66.4" cy="50.6" r="1.3" fill="#fff"/><ellipse cx="50" cy="71" rx="5" ry="3.8" fill="#3B2F2A"/><path d="M44 79c3 3 9 3 12 0" fill="none" stroke="#3B2F2A" stroke-width="2" stroke-linecap="round"/><circle cx="24" cy="64" r="4.5" fill="#F7B6A6" opacity=".8"/><circle cx="76" cy="64" r="4.5" fill="#F7B6A6" opacity=".8"/></svg>`;
  const OWL = `<svg viewBox="0 0 100 100"><path d="M18 14 38 30 20 40Z" fill="#17807D"/><path d="M82 14 62 30 80 40Z" fill="#17807D"/><ellipse cx="50" cy="58" rx="37" ry="38" fill="#2AA6A0"/><ellipse cx="50" cy="72" rx="22" ry="21" fill="#D8F2EE"/><path d="M40 68l4 4 4-4M52 68l4 4 4-4M46 78l4 4 4-4" fill="none" stroke="#2AA6A0" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="35" cy="46" r="14" fill="#FFF8EE"/><circle cx="65" cy="46" r="14" fill="#FFF8EE"/><circle cx="37" cy="47" r="5.6" fill="#3B2F2A"/><circle cx="63" cy="47" r="5.6" fill="#3B2F2A"/><circle cx="38.8" cy="45" r="1.8" fill="#fff"/><circle cx="64.8" cy="45" r="1.8" fill="#fff"/><path d="M45 54h10l-5 9Z" fill="#F5B93B"/><path d="M14 62c-4 8-3 18 3 24M86 62c4 8 3 18-3 24" fill="none" stroke="#17807D" stroke-width="5" stroke-linecap="round"/></svg>`;
  const FRIEND = { ru: FOX, en: OWL };
  const STAR = on => `<svg viewBox="0 0 24 24"><path class="star${on ? ' on' : ''}" d="M12 2.5l2.9 6.2 6.6.8-4.9 4.6 1.3 6.6L12 17.4l-5.9 3.3 1.3-6.6L2.5 9.5l6.6-.8Z"/></svg>`;
  const starRow = n => [0, 1, 2].map(i => STAR(i < n)).join('');

  /* ================= saved progress (this tablet) ================= */
  const LS_KEY = 'fox-owl-v1';
  const blank = () => ({ ru: { stars: {}, done: {} }, en: { stars: {}, done: {} }, settings: { startLang: 'ru', unlockAll: false } });
  let P = blank();
  const adopt = s => { if (s && s.ru && s.en && s.settings) { const b = blank(); P = { ru: Object.assign(b.ru, s.ru), en: Object.assign(b.en, s.en), settings: Object.assign(b.settings, s.settings) }; return true; } return false; };
  try { adopt(JSON.parse(localStorage.getItem(LS_KEY))); } catch (e) {}
  const saveP = () => { try { localStorage.setItem(LS_KEY, JSON.stringify(P)); } catch (e) {} };

  /* recordings live in IndexedDB as small WAV files */
  let dbp = null;
  const db = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open('fox-owl', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('clips');
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
  const store = async (mode, fn) => {
    const d = await db();
    return new Promise((res, rej) => {
      const t = d.transaction('clips', mode), req = fn(t.objectStore('clips'));
      t.oncomplete = () => res(req ? req.result : undefined); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
    });
  };
  const clipPut = (id, rec) => store('readwrite', s => s.put(rec, id));
  const clipDel = id => store('readwrite', s => s.delete(id));
  const clipGet = id => store('readonly', s => s.get(id));
  const meta = new Map();                 // id -> seconds
  const loadMeta = async () => {
    try {
      const [keys, vals] = await Promise.all([store('readonly', s => s.getAllKeys()), store('readonly', s => s.getAll())]);
      meta.clear(); keys.forEach((k, i) => meta.set(k, (vals[i] && vals[i].sec) || 0));
    } catch (e) {}
  };
  const persist = () => { try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {} };

  /* ================= sound ================= */
  let ac = null;
  const wake = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) {} return ac; };
  const NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
  const note = (f, when = 0, len = .5, vol = .14) => {
    if (!ac) return;
    try {
      const t = ac.currentTime + when, o = ac.createOscillator(), g = ac.createGain();
      o.type = 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + len);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + .05);
    } catch (e) {}
  };
  const arpeggio = () => [0, 2, 4, 5].forEach((k, i) => note(NOTES[k], i * .12, .7, .12));

  const cid = (l, kind, key) => `${l}:${kind}:${key}`;
  let lang = 'ru';
  const has = (kind, key, l = lang) => meta.has(cid(l, kind, key));
  const sid = key => cid(lang, 'say', key);
  const sound = ch => cid(lang, 'sound', ch);
  const word = w => cid(lang, 'word', w);

  const bufs = new Map();
  const getBuf = async id => {
    if (bufs.has(id)) return bufs.get(id);
    const rec = await clipGet(id); if (!rec) return null;
    const b = await wake().decodeAudioData(await rec.wav.arrayBuffer());
    bufs.set(id, b); return b;
  };
  let voice = null, playTok = 0;
  const stopVoice = () => { playTok++; if (voice) { const v = voice; voice = null; try { v.src.stop(); } catch (e) {} v.done(); } };
  const playBuf = b => new Promise(res => {
    const a = wake(); if (!a || !b) return res();
    const src = a.createBufferSource(); src.buffer = b; src.connect(a.destination);
    const v = { src, done: res }; src.onended = () => { if (voice === v) voice = null; res(); };
    voice = v; src.start();
  });
  /* Plays clips in order. Returns how many played, or -1 if something else interrupted it. */
  const say = async (ids, gap = 120) => {
    stopVoice(); const tok = playTok; let n = 0;
    for (const id of ids) {
      if (tok !== playTok) return -1;
      if (!meta.has(id)) continue;
      let b = null; try { b = await getBuf(id); } catch (e) {}
      if (tok !== playTok) return -1;
      if (!b) continue;
      await playBuf(b); n++;
      if (tok !== playTok) return -1;
      if (gap) await sleep(gap);
    }
    return tok === playTok ? n : -1;
  };
  const cheer = async () => {
    const ids = C[lang].praise.map((_, k) => cid(lang, 'praise', k)).filter(id => meta.has(id));
    arpeggio();
    if (ids.length) { await sleep(350); await say([pick(ids)]); } else await sleep(700);
  };

  /* ================= letter shapes: ordered strokes on a 100 x 100 board ================= */
  const arc = (cx, cy, rx, ry, a0, a1) => { const p = [], n = Math.ceil(Math.abs(a1 - a0) / 5); for (let i = 0; i <= n; i++) { const t = (a0 + (a1 - a0) * i / n) * Math.PI / 180; p.push([cx + rx * Math.cos(t), cy + ry * Math.sin(t)]); } return p; };
  const A = [[[50, 12], [19, 88]], [[50, 12], [81, 88]], [[31, 60], [69, 60]]];
  const O = [arc(50, 50, 31, 38, -90, -450)];
  const M = [[[20, 12], [20, 88]], [[20, 12], [50, 62]], [[80, 12], [50, 62]], [[80, 12], [80, 88]]];
  const T = [[[50, 12], [50, 88]], [[20, 12], [80, 12]]];
  const SHAPES = {
    'А': A, 'О': O, 'М': M, 'Т': T,
    'У': [[[24, 12], [54, 53]], [[78, 12], [36, 88]]],
    'Л': [[[34, 12], [33.5, 38], [30.5, 60], [25, 77], [17, 88]], [[34, 12], [78, 12], [78, 88]]],
    'Н': [[[24, 12], [24, 88]], [[76, 12], [76, 88]], [[24, 50], [76, 50]]],
    'С': [arc(54, 50, 30, 38, -40, -320)],
    'A': A, 'O': O, 'M': M, 'T': T,
    'L': [[[28, 12], [28, 88], [76, 88]]]
  };
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const resample = poly => {
    const out = [poly[0].slice()];
    for (let i = 1; i < poly.length; i++) {
      const a = poly[i - 1], b = poly[i], n = Math.max(1, Math.round(dist(a, b)));
      for (let k = 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
    }
    return out;
  };
  const PTS = {}; for (const ch in SHAPES) PTS[ch] = SHAPES[ch].map(resample);
  const str = pts => pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');

  /* ================= screens ================= */
  let screenTok = 0, lesson = null, prompt = null;
  const body = document.body;
  const enter = {};
  const setPrompt = fn => { prompt = fn; body.dataset.prompt = fn ? 'yes' : 'no'; };
  const show = s => {
    screenTok++; stopVoice(); setPrompt(null); clearTimeout(tr.idle);
    body.dataset.screen = s; drawSteps(); enter[s]();
  };
  const bounce = el => { el.classList.remove('say'); void el.getBoundingClientRect(); el.classList.add('say'); };
  const reveal = (el, on = true) => el.classList.toggle('in', on);

  const drawSteps = () => {
    const box = $('steps');
    if (!lesson || body.dataset.screen === 'map') { box.innerHTML = ''; return; }
    const n = lesson.steps.length - 1;
    box.innerHTML = Array.from({ length: n }, (_, i) => `<i class="${i < lesson.k ? 'past' : i === lesson.k ? 'now' : ''}"></i>`).join('');
  };

  /* ---------- map ---------- */
  const unlocked = i => i === 0 || P.settings.unlockAll || !!P[lang].done[C[lang].letters[i - 1].ch];
  const mapPts = n => {
    const top = Math.ceil(n / 2), bot = n - top, out = [];
    for (let i = 0; i < top; i++) out.push([14 + 72 * (top === 1 ? .5 : i / (top - 1)), 27 + (i % 2 ? 7 : -5)]);
    for (let j = 0; j < bot; j++) out.push([86 - 72 * (bot === 1 ? .5 : j / (bot - 1)), 73 + (j % 2 ? -6 : 6)]);
    return out;
  };
  const smooth = p => {
    let d = `M${p[0][0]} ${p[0][1]}`;
    for (let i = 0; i < p.length - 1; i++) {
      const p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;
      d += ` C${p1[0] + (p2[0] - p0[0]) / 6} ${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6} ${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]} ${p2[1]}`;
    }
    return d;
  };
  enter.map = () => {
    lesson = null; drawSteps();
    const list = C[lang].letters, pts = mapPts(list.length), top = Math.ceil(list.length / 2);
    const trail = pts.slice(0, top).concat([[95, 50]], pts.slice(top));
    $('trail').setAttribute('d', smooth(trail));
    const nextI = list.findIndex((L, i) => unlocked(i) && !P[lang].done[L.ch]);
    $('stops').innerHTML = list.map((L, i) => {
      const open = unlocked(i), cls = !open ? 'locked' : (P[lang].done[L.ch] ? 'done' : '') + (i === nextI ? ' next' : '');
      return `<button class="stop ${cls}" data-i="${i}" style="left:${pts[i][0]}%;top:${pts[i][1]}%" aria-label="${esc(L.ch)}">${esc(L.ch)}${open ? `<span class="stars">${starRow(P[lang].stars[L.ch] || 0)}</span>` : ''}</button>`;
    }).join('');
  };
  $('stops').addEventListener('click', e => {
    const b = e.target.closest('.stop'); if (!b) return; wake();
    const i = +b.dataset.i;
    if (!unlocked(i)) { b.classList.remove('wiggle'); void b.offsetWidth; b.classList.add('wiggle'); note(NOTES[0] / 2, 0, .3, .1); return; }
    note(NOTES[2], 0, .25); startLesson(i);
  });

  /* ---------- lesson flow ---------- */
  const startLesson = i => {
    const L = C[lang].letters[i], heard = has('sound', L.ch);
    lesson = { i, L, k: 0, steps: ['meet', 'trace'].concat(heard ? ['find', 'pics'] : [], ['done']) };
    show(lesson.steps[0]);
  };
  const nextStep = () => {
    if (!lesson) return show('map');
    lesson.k++;
    if (lesson.k >= lesson.steps.length) show('map'); else show(lesson.steps[lesson.k]);
  };

  /* ---------- meet the letter ---------- */
  enter.meet = async () => {
    const tok = screenTok, L = lesson.L, big = $('meetLetter'), next = $('meetNext'), box = $('meetPics');
    big.textContent = L.ch; big.setAttribute('aria-label', L.ch); reveal(big, false); reveal(next, false);
    box.innerHTML = L.words.map(([w, pic]) => `<button class="pic pop" data-w="${esc(w)}" aria-label="${esc(w)}"><img src="pics/${pic}.svg" alt=""></button>`).join('');
    const intro = () => { bounce(big); return say([sid('thisLetter'), sound(L.ch)]); };
    setPrompt(intro);
    const failsafe = setTimeout(() => { if (tok === screenTok) reveal(next); }, 7000);
    await sleep(120); if (tok !== screenTok) return;
    reveal(big); note(NOTES[3], 0, .3);
    await sleep(300); if (tok !== screenTok) return;
    if (await intro() <= 0) await sleep(600);
    for (const el of box.children) {
      if (tok !== screenTok) return;
      reveal(el); bounce(el);
      const n = await say([word(el.dataset.w)]);
      if (tok !== screenTok) return;
      await sleep(n > 0 ? 200 : 650);
    }
    if (tok !== screenTok) return;
    clearTimeout(failsafe); reveal(next);
  };
  $('meetLetter').addEventListener('click', () => { if (!lesson) return; bounce($('meetLetter')); say([sound(lesson.L.ch)]); });
  $('meetPics').addEventListener('click', e => { const b = e.target.closest('.pic'); if (!b) return; bounce(b); say([word(b.dataset.w)]); });
  $('meetNext').addEventListener('click', () => { note(NOTES[3], 0, .25); nextStep(); });

  /* ---------- trace it ---------- */
  const tr = { si: 0, pi: 0, finished: false, down: false, last: null, idle: null };
  const TOL = [12, 10.5, 9.5];
  const guides = $('guides'), dones = $('dones'), ink = $('ink'), startDot = $('startDot'), arrow = $('arrow'), demo = $('demo'), board = $('board');
  const curCh = () => lesson.L.ch;
  const level = () => Math.min(P[lang].stars[curCh()] || 0, 2);
  const armIdle = () => {
    clearTimeout(tr.idle); startDot.classList.remove('nudge');
    const tok = screenTok;
    tr.idle = setTimeout(() => { if (tok !== screenTok || tr.finished || tr.down) return; startDot.classList.add('nudge'); say([sid('startDot')]); }, 8000);
  };
  const startRound = () => {
    const ch = curCh();
    tr.si = 0; tr.pi = 0; tr.finished = false; tr.down = false;
    $('trace').classList.remove('yay');
    reveal($('againBtn'), false); reveal($('traceNext'), false);
    $('traceStars').innerHTML = starRow(P[lang].stars[ch] || 0);
    board.setAttribute('aria-label', ch);
    guides.innerHTML = SHAPES[ch].map(s => `<polyline class="g" points="${str(resample(s))}"/>`).join('');
    guides.style.opacity = [1, .55, .28][level()];
    dones.innerHTML = '';
    paint(); armIdle();
  };
  const paint = () => {
    const pts = tr.finished ? null : PTS[curCh()][tr.si];
    ink.setAttribute('points', pts && tr.pi > 0 ? str(pts.slice(0, tr.pi + 1)) : '');
    startDot.style.display = pts && !tr.down ? '' : 'none';
    arrow.style.display = pts && level() === 0 ? '' : 'none';
    if (!pts) { demo.style.display = 'none'; return; }
    const p = pts[tr.pi]; startDot.setAttribute('cx', p[0]); startDot.setAttribute('cy', p[1]);
    const ai = Math.min(pts.length - 2, tr.pi + Math.max(9, Math.round((pts.length - tr.pi) * .3)));
    const a = pts[ai], b = pts[ai + 1];
    arrow.setAttribute('transform', `translate(${a[0]} ${a[1]}) rotate(${Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI})`);
  };
  const feed = p => {
    if (tr.finished) return;
    const pts = PTS[curCh()][tr.si], n = pts.length, tol = TOL[level()];
    let moved = true;
    while (moved && tr.pi < n - 1) {
      moved = false;
      let best = 0, bd = dist(p, pts[tr.pi]);
      for (let k = 1; k <= 8 && tr.pi + k < n; k++) { const d = dist(p, pts[tr.pi + k]); if (d < bd && d < tol) { bd = d; best = k; } }
      if (best) { tr.pi += best; moved = true; }
    }
    if (tr.pi >= n - 3) strokeDone();
  };
  const strokeDone = () => {
    const ch = curCh(), el = document.createElementNS(NS, 'polyline');
    el.setAttribute('class', 'done'); el.setAttribute('points', str(PTS[ch][tr.si])); dones.appendChild(el);
    note(NOTES[tr.si % NOTES.length], 0, .45);
    tr.si++; tr.pi = 0;
    if (tr.si >= PTS[ch].length) letterDone(); else armIdle();
  };
  const letterDone = async () => {
    const tok = screenTok;
    tr.finished = true; tr.down = false; clearTimeout(tr.idle);
    $('trace').classList.add('yay'); $('friend').classList.add('hop');
    const wrap = $('boardWrap');
    if (!calm) for (let i = 0; i < 16; i++) {
      const s = document.createElement('div'), ang = Math.random() * Math.PI * 2, r = 260 + Math.random() * 380;
      s.className = 'spark'; s.style.setProperty('--dx', Math.cos(ang) * r + '%'); s.style.setProperty('--dy', Math.sin(ang) * r + '%'); s.style.setProperty('--rot', (Math.random() * 360 - 180) + 'deg');
      wrap.appendChild(s); setTimeout(() => s.remove(), 1100);
    }
    setTimeout(() => { $('trace').classList.remove('yay'); $('friend').classList.remove('hop'); }, 1500);
    paint();
    await cheer(); if (tok !== screenTok) return;
    reveal($('againBtn')); reveal($('traceNext'));
  };
  const toBoard = e => { const r = board.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100]; };
  board.addEventListener('pointerdown', e => {
    e.preventDefault(); wake(); if (tr.finished || !lesson) return;
    try { board.setPointerCapture(e.pointerId); } catch (x) {}
    clearTimeout(tr.idle); startDot.classList.remove('nudge');
    tr.down = true; tr.last = toBoard(e); feed(tr.last); paint();
  });
  board.addEventListener('pointermove', e => {
    if (!tr.down || tr.finished) return;
    const p = toBoard(e), steps = Math.max(1, Math.ceil(dist(tr.last, p) / 1.5));
    for (let k = 1; k <= steps && !tr.finished; k++) feed([tr.last[0] + (p[0] - tr.last[0]) * k / steps, tr.last[1] + (p[1] - tr.last[1]) * k / steps]);
    tr.last = p; paint();
  });
  const lift = () => { if (!tr.down) return; tr.down = false; paint(); if (!tr.finished) armIdle(); };
  board.addEventListener('pointerup', lift); board.addEventListener('pointercancel', lift);
  board.addEventListener('contextmenu', e => e.preventDefault());
  const tick = now => {
    const on = body.dataset.screen === 'trace' && lesson && !tr.finished && !tr.down && level() === 0 && !calm;
    if (on) {
      const pts = PTS[curCh()][tr.si], span = pts.length - 1 - tr.pi, t = (now % 2200) / 1500;
      if (t <= 1) { const p = pts[tr.pi + Math.round(span * t * t * (3 - 2 * t))]; demo.setAttribute('cx', p[0]); demo.setAttribute('cy', p[1]); demo.style.display = ''; }
      else demo.style.display = 'none';
    } else demo.style.display = 'none';
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  enter.trace = () => {
    startRound();
    const ask = () => say([sid('trace')]);
    setPrompt(ask); setTimeout(ask, 250);
  };
  $('againBtn').addEventListener('click', () => { note(NOTES[1], 0, .25); startRound(); });
  $('traceNext').addEventListener('click', () => { note(NOTES[3], 0, .25); nextStep(); });

  /* ---------- shared choice game: find the letter, and the picture game ---------- */
  const playChoices = ({ box, rounds, render, ask, isRight, onTap }) => {
    const tok = screenTok; let r = 0, busy = false;
    const round = async () => {
      if (tok !== screenTok) return;
      if (r >= rounds.length) return nextStep();
      const R = rounds[r];
      box.innerHTML = render(R); busy = false;
      const kids = [...box.children];
      for (const el of kids) { await sleep(110); if (tok !== screenTok) return; reveal(el); }
      setPrompt(() => ask(R)); ask(R);
    };
    box.onclick = async e => {
      const b = e.target.closest('.choice'); if (!b || busy || !b.classList.contains('in')) return;
      wake();
      const R = rounds[r];
      if (onTap) await onTap(b, R);
      if (tok !== screenTok) return;
      if (isRight(b, R)) {
        busy = true; b.classList.add('right');
        await cheer(); if (tok !== screenTok) return;
        await sleep(250); r++; round();
      } else {
        b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope');
        note(NOTES[0] / 2, 0, .25, .08);
        await say([sid('tryAgain')].concat(R.retry || []));
      }
    };
    round();
  };

  enter.find = () => {
    const L = lesson.L, all = C[lang].letters;
    const known = all.filter(x => (x === L || P[lang].done[x.ch]) && has('sound', x.ch));
    const targets = [L, pick(known), pick(known)];
    playChoices({
      box: $('findChoices'),
      rounds: targets.map(t => ({ t, opts: shuffle([t].concat(shuffle(all.filter(x => x !== t)).slice(0, 2))), retry: [sound(t.ch)] })),
      render: R => R.opts.map(o => `<button class="choice pop" data-ch="${esc(o.ch)}" aria-label="${esc(o.ch)}">${esc(o.ch)}</button>`).join(''),
      ask: R => say([sid('findLetter'), sound(R.t.ch)]),
      isRight: (b, R) => b.dataset.ch === R.t.ch
    });
  };

  enter.pics = () => {
    const L = lesson.L, others = C[lang].letters.filter(x => x !== L).flatMap(x => x.words);
    const targets = shuffle(L.words).slice(0, 2);
    playChoices({
      box: $('picChoices'),
      rounds: targets.map(t => ({ t, opts: shuffle([t].concat(shuffle(others).slice(0, 2))), retry: [sound(L.ch)] })),
      render: R => R.opts.map(([w, pic]) => `<button class="choice picture pop" data-w="${esc(w)}" aria-label="${esc(w)}"><img src="pics/${pic}.svg" alt=""></button>`).join(''),
      ask: () => say([sid('whichWord'), sound(L.ch)]),
      isRight: (b, R) => b.dataset.w === R.t[0],
      onTap: async b => { await say([word(b.dataset.w)]); }
    });
  };

  /* ---------- star at the end ---------- */
  enter.done = async () => {
    const tok = screenTok, ch = lesson.L.ch, me = P[lang], before = me.stars[ch] || 0;
    me.done[ch] = (me.done[ch] || 0) + 1; me.stars[ch] = Math.min(3, before + 1); saveP();
    $('doneStars').innerHTML = starRow(before);
    reveal($('doneNext'), false);
    const big = $('bigStar'); big.classList.remove('in'); void big.getBoundingClientRect(); big.classList.add('in');
    $('friend').classList.add('hop'); setTimeout(() => $('friend').classList.remove('hop'), 1400);
    arpeggio();
    setTimeout(() => { if (tok === screenTok) reveal($('doneNext')); }, 2500);
    await sleep(700); if (tok !== screenTok) return;
    $('doneStars').innerHTML = starRow(me.stars[ch]); note(NOTES[5], 0, .6);
    await say([sid('star'), sid('done')], 250);
    if (tok === screenTok) reveal($('doneNext'));
  };
  $('doneNext').addEventListener('click', () => { note(NOTES[3], 0, .25); show('map'); });

  /* ================= language, friend, holds ================= */
  const setLang = l => {
    lang = l; body.dataset.lang = l; document.documentElement.lang = l;
    document.querySelectorAll('.toggle button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === l)));
    $('friend').innerHTML = FRIEND[l];
    show('map');
  };
  document.querySelectorAll('.toggle button').forEach(b => {
    b.innerHTML = FRIEND[b.dataset.lang];
    b.addEventListener('click', () => { wake(); if (b.dataset.lang !== lang) { note(b.dataset.lang === 'ru' ? NOTES[0] : NOTES[4], 0, .35); setLang(b.dataset.lang); } });
  });
  $('friend').addEventListener('click', () => {
    wake(); const f = $('friend'); f.classList.remove('hop'); void f.offsetWidth; f.classList.add('hop');
    setTimeout(() => f.classList.remove('hop'), 1400);
    if (!meta.has(sid('hello'))) note(NOTES[4], 0, .3);
    say([sid('hello')]);
  });
  $('replay').addEventListener('click', () => { wake(); if (prompt) prompt(); });
  const hold = (btn, ms, fn) => {
    let timer = null;
    const stop = () => { clearTimeout(timer); timer = null; btn.classList.remove('holding'); };
    btn.style.setProperty('--hold', ms / 1000 + 's');
    btn.addEventListener('pointerdown', () => { wake(); btn.classList.add('holding'); timer = setTimeout(() => { stop(); fn(); }, ms); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, stop));
    btn.addEventListener('keydown', e => { if (e.key === 'Enter') fn(); });
    btn.addEventListener('contextmenu', e => e.preventDefault());
  };
  hold($('homeBtn'), 600, () => { note(NOTES[0], 0, .3); show('map'); });
  hold($('gear'), 2000, () => openParent());

  /* ================= grown-up area ================= */
  const pEl = $('parent');
  const pst = { tab: 'rec', lang: 'ru', sel: 0, mode: 'idle', pending: null, msg: '', note: '' };
  let installEvt = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (!pEl.hidden && pst.tab === 'set') renderParent(); });

  const clipItems = l => {
    const c = C[l], out = [];
    c.letters.forEach(x => out.push({ id: cid(l, 'sound', x.ch), group: 'Letter sounds', text: x.sound, sub: 'Letter ' + x.ch, tip: x.tip }));
    c.letters.forEach(x => x.words.forEach(([w, pic]) => out.push({ id: cid(l, 'word', w), group: 'Picture words', text: w, sub: 'Letter ' + x.ch, pic, tip: 'Say the word clearly and warmly.' })));
    Object.entries(c.say).forEach(([k, t]) => out.push({ id: cid(l, 'say', k), group: 'Phrases', text: t, sub: window.SAY_WHEN[k] || '', tip: t.endsWith('…') ? 'Stop after the last word. The app plays the letter sound right after it.' : 'Say it warmly, the way you would to him.' }));
    c.praise.forEach((t, k) => out.push({ id: cid(l, 'praise', k), group: 'Praise', text: t, sub: 'Played at random after a right answer', tip: 'Sound pleased. The app picks from whichever ones you record.' }));
    return out;
  };

  const openParent = () => {
    stopVoice(); note(NOTES[0], 0, .3);
    pst.lang = lang; pst.tab = 'rec'; pst.mode = 'idle'; pst.pending = null; pst.msg = ''; pst.note = '';
    const items = clipItems(pst.lang), miss = items.findIndex(x => !meta.has(x.id)); pst.sel = Math.max(0, miss);
    pEl.hidden = false; renderParent();
  };
  const closeParent = () => {
    if (mr && mr.state !== 'inactive') { mr.onstop = null; mr.stop(); }
    clearTimeout(recTimer); releaseMic(); stopVoice();
    pEl.hidden = true; show('map');
  };

  const renderParent = () => {
    const tabs = [['rec', 'Record voices'], ['prog', 'Progress'], ['set', 'Settings']];
    pEl.innerHTML = `<div class="pHead"><h1>Grown-ups</h1>
      <div class="tabs" role="tablist">${tabs.map(([k, t]) => `<button role="tab" data-tab="${k}" aria-selected="${pst.tab === k}">${t}</button>`).join('')}</div>
      <button class="btn primary" id="pClose">Back to the app</button></div>
      <div id="pBody">${pst.tab === 'rec' ? recHTML() : pst.tab === 'prog' ? progHTML() : setHTML()}</div>`;
    if (pst.tab === 'rec') drawWave();
  };

  /* ---------- recorder ---------- */
  const fmt = s => s ? s.toFixed(1) + ' s' : '';
  const recHTML = () => {
    const items = clipItems(pst.lang), it = items[pst.sel], groups = [...new Set(items.map(x => x.group))];
    const done = items.filter(x => meta.has(x.id)).length;
    const list = groups.map(g => {
      const rows = items.map((x, i) => [x, i]).filter(([x]) => x.group === g);
      return `<section class="clipGroup"><h3><span>${g}</span><span>${rows.filter(([x]) => meta.has(x.id)).length} of ${rows.length}</span></h3><div class="clipRows">${rows.map(([x, i]) =>
        `<button class="clipRow${meta.has(x.id) ? ' has' : ''}" data-i="${i}" aria-current="${i === pst.sel}"><span class="dot"></span><span><span class="t">${esc(x.text)}</span><br><span class="w">${esc(x.sub)}</span></span><span class="len">${fmt(meta.get(x.id))}</span></button>`).join('')}</div></section>`;
    }).join('');
    const rec = pst.mode === 'rec', review = pst.mode === 'review', saved = meta.has(it.id);
    const actions = review
      ? `<button class="btn" data-act="playNew">Play</button><button class="btn" data-act="redo">Record again</button><button class="btn primary" data-act="keep">Keep</button>`
      : saved && !rec ? `<button class="btn" data-act="playSaved">Play saved</button>` : '';
    return `<div class="langTabs">${['ru', 'en'].map(l => `<button data-plang="${l}" aria-selected="${pst.lang === l}">${C[l].name}</button>`).join('')}
        <span class="muted" style="align-self:center;margin-left:8px">${done} of ${items.length} recorded</span></div>
      <div class="recWrap"><div class="clipList">${list}</div>
      <div class="recCard">
        <div class="muted">${esc(it.group)} · ${esc(it.sub)}</div>
        ${it.pic ? `<img src="pics/${it.pic}.svg" alt="" style="width:64px">` : ''}
        <div class="prompt">${esc(it.text)}</div>
        <div class="tip">${esc(it.tip)}</div>
        <button class="recBtn${rec ? ' on' : ''}" id="recBtn" aria-label="${rec ? 'Stop recording' : 'Start recording'}"><span></span></button>
        <div class="muted" style="font-size:14px">${rec ? 'Recording… tap to stop' : review ? 'Listen, then keep it or record again' : 'Tap the red button, speak, then tap again'}</div>
        <canvas class="wave" id="wave"></canvas>
        <div class="recMsg" id="recMsg">${esc(pst.msg)}</div>
        <div class="recActions">${actions}</div>
      </div></div>`;
  };
  const drawWave = () => {
    const cv = $('wave'); if (!cv) return;
    const dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
    cv.width = w * dpr; cv.height = h * dpr; const g = cv.getContext('2d'); g.scale(dpr, dpr);
    const d = pst.pending && pst.pending.buf.getChannelData(0);
    g.fillStyle = '#E9DFCC'; g.fillRect(0, h / 2 - 1, w, 2);
    if (!d) return;
    g.fillStyle = pst.lang === 'en' ? '#1F9E9A' : '#E2566B';
    const cols = Math.floor(w / 4), per = Math.max(1, Math.floor(d.length / cols));
    for (let c = 0; c < cols; c++) { let m = 0; for (let k = c * per; k < (c + 1) * per && k < d.length; k++) m = Math.max(m, Math.abs(d[k])); const bh = Math.max(2, m * (h - 6)); g.fillRect(c * 4, (h - bh) / 2, 3, bh); }
  };

  let stream = null, mr = null, chunks = [], recTimer = null;
  const releaseMic = () => { if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; } };
  const startRec = async () => {
    wake(); stopVoice(); pst.msg = '';
    if (!navigator.mediaDevices || !window.MediaRecorder) { pst.msg = 'This browser cannot record. Open the app in Chrome.'; return renderParent(); }
    try {
      if (!stream || !stream.active) stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: false, channelCount: 1 } });
    } catch (e) { pst.msg = 'The microphone is blocked. Allow microphone access for this site in Chrome, then try again.'; return renderParent(); }
    chunks = [];
    const type = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find(t => MediaRecorder.isTypeSupported(t));
    mr = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
    mr.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
    mr.onstop = finishRec;
    mr.start(); pst.mode = 'rec'; renderParent();
    recTimer = setTimeout(stopRec, 8000);
  };
  const stopRec = () => { clearTimeout(recTimer); if (mr && mr.state !== 'inactive') mr.stop(); };
  const finishRec = async () => {
    try {
      const blob = new Blob(chunks, { type: (mr && mr.mimeType) || 'audio/webm' });
      const raw = await wake().decodeAudioData(await blob.arrayBuffer());
      const out = await cleanClip(raw);
      if (!out) { pst.mode = 'idle'; pst.msg = 'I couldn’t hear anything. Move a little closer and try again.'; return renderParent(); }
      pst.pending = out; pst.mode = 'review'; renderParent(); playBuf(out.buf);
    } catch (e) { pst.mode = 'idle'; pst.msg = 'That recording didn’t work. Please try again.'; renderParent(); }
  };
  /* Trim the silence at each end, match the volume, and save a small 24 kHz WAV. */
  const cleanClip = async raw => {
    const sr = raw.sampleRate, d = raw.getChannelData(0), W = Math.max(1, Math.round(sr * .01)), nW = Math.floor(d.length / W);
    const rms = new Float32Array(nW); let top = 0;
    const skip = Math.round(.06 * sr / W);
    for (let w = 0; w < nW; w++) { let s = 0; for (let k = w * W; k < (w + 1) * W; k++) s += d[k] * d[k]; rms[w] = Math.sqrt(s / W); if (w >= skip && rms[w] > top) top = rms[w]; }
    if (top < .004) return null;
    const thr = Math.max(top * .12, .003);
    let a = skip; while (a < nW && rms[a] < thr) a++;
    let b = nW - 1; while (b > a && rms[b] < thr) b--;
    const s0 = Math.max(0, a * W - Math.round(sr * .08)), s1 = Math.min(d.length, (b + 1) * W + Math.round(sr * .15)), len = s1 - s0;
    if (len < sr * .08) return null;
    const OUT = 24000, off = new OfflineAudioContext(1, Math.ceil(len * OUT / sr), OUT);
    const tmp = off.createBuffer(1, len, sr); tmp.copyToChannel(d.slice(s0, s1), 0);
    const src = off.createBufferSource(); src.buffer = tmp; src.connect(off.destination); src.start();
    const res = await off.startRendering(), o = res.getChannelData(0);
    let pk = 0; for (let i = 0; i < o.length; i++) pk = Math.max(pk, Math.abs(o[i]));
    const g = Math.min(.89 / (pk || 1), 12), fi = Math.round(OUT * .008), fo = Math.round(OUT * .03);
    for (let i = 0; i < o.length; i++) { let m = g; if (i < fi) m *= i / fi; if (i > o.length - fo) m *= (o.length - i) / fo; o[i] *= m; }
    return { buf: res, wav: toWav(o, OUT), sec: o.length / OUT };
  };
  const toWav = (f, sr) => {
    const n = f.length, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
    const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) { const s = Math.max(-1, Math.min(1, f[i])); v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7FFF, true); }
    return new Blob([buf], { type: 'audio/wav' });
  };
  const keepClip = async () => {
    const items = clipItems(pst.lang), it = items[pst.sel], pend = pst.pending;
    try { await clipPut(it.id, { wav: pend.wav, sec: pend.sec, at: Date.now() }); }
    catch (e) { pst.msg = 'Couldn’t save that clip. The tablet may be out of space.'; return renderParent(); }
    meta.set(it.id, pend.sec); bufs.delete(it.id); persist();
    pst.pending = null; pst.mode = 'idle'; pst.msg = 'Saved.';
    const after = items.findIndex((x, i) => i > pst.sel && !meta.has(x.id)), any = items.findIndex(x => !meta.has(x.id));
    pst.sel = after >= 0 ? after : any >= 0 ? any : pst.sel;
    renderParent();
  };

  /* ---------- progress ---------- */
  const progHTML = () => ['ru', 'en'].map(l => {
    const items = clipItems(l), rec = items.filter(x => meta.has(x.id)).length;
    const cells = C[l].letters.map(x => {
      const d = P[l].done[x.ch] || 0;
      return `<div class="progCell"><b style="color:${l === 'ru' ? 'var(--berry)' : 'var(--teal)'}">${esc(x.ch)}</b><span class="stars">${starRow(P[l].stars[x.ch] || 0)}</span><small>${d ? `Finished ${d}×` : 'Not yet'}</small></div>`;
    }).join('');
    return `<div class="panel" style="margin-bottom:18px"><h2>${C[l].name}</h2><p>${rec} of ${items.length} voice clips recorded.${C[l].letters.some(x => !has('sound', x.ch, l)) ? ' Lessons skip the listening games until a letter’s sound is recorded.' : ''}</p><div class="progGrid">${cells}</div></div>`;
  }).join('');

  /* ---------- settings ---------- */
  const standalone = () => window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
  const setHTML = () => `<div class="grid2">
    <div class="stack">
      <div class="panel"><h2>Start-up language</h2><p>The app opens in this language. He can switch any time with the fox and owl.</p>
        <div class="seg">${['ru', 'en'].map(l => `<button data-start="${l}" aria-pressed="${P.settings.startLang === l}">${C[l].name}</button>`).join('')}</div></div>
      <div class="panel"><h2>Letters</h2><p>Normally each letter opens once the one before it is finished.</p>
        <label class="switch"><input type="checkbox" id="unlockAll" ${P.settings.unlockAll ? 'checked' : ''}> Open all letters</label></div>
      <div class="panel"><h2>Home screen</h2>
        ${standalone() ? '<p>The app is installed and running from the home screen.</p>'
          : installEvt ? '<p>Put the app on the tablet’s home screen so it opens full screen and works without Wi-Fi.</p><button class="btn primary" data-act="install">Install on this tablet</button>'
          : '<p>In Chrome, open the menu (⋮) and choose <b>Add to Home screen</b> or <b>Install app</b>. It will then open full screen and work without Wi-Fi.</p>'}</div>
    </div>
    <div class="stack">
      <div class="panel"><h2>Backup</h2><p>Recordings and progress are stored only on this tablet. After a recording session, save a backup and keep the file somewhere safe, like Google Drive.</p>
        <div class="row"><button class="btn primary" data-act="backup">Save a backup file</button>
        <label class="btn" for="restoreFile">Restore from a backup</label><input type="file" id="restoreFile" accept=".json,application/json" hidden></div>
        <p class="recMsg" style="margin:10px 0 0">${esc(pst.note)}</p></div>
      <div class="panel"><h2>Start over</h2><p>Clears stars and finished letters in both languages. Recordings are kept.</p>
        <button class="btn hold" id="resetBtn">Hold for 2 seconds to clear progress</button></div>
      <div class="panel"><h2>About</h2><p>Fox and Owl ${VERSION}. Pictures: <a href="https://github.com/jdecked/twemoji">Twemoji</a>, CC BY 4.0, by Twitter and contributors. Letters: <a href="https://software.sil.org/andika/">Andika</a> by SIL International, SIL Open Font License.</p></div>
    </div></div>`;

  const b64 = blob => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1]); fr.onerror = () => rej(fr.error); fr.readAsDataURL(blob); });
  const saveBackup = async () => {
    pst.note = 'Preparing the backup…'; renderParent();
    try {
      const clips = {};
      for (const id of meta.keys()) { const r = await clipGet(id); if (r) clips[id] = { sec: r.sec, at: r.at, wav: await b64(r.wav) }; }
      const blob = new Blob([JSON.stringify({ app: 'fox-owl', v: 1, saved: new Date().toISOString(), progress: P, clips })], { type: 'application/json' });
      const a = document.createElement('a'), day = new Date().toISOString().slice(0, 10);
      a.href = URL.createObjectURL(blob); a.download = `fox-owl-backup-${day}.json`;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      pst.note = `Saved fox-owl-backup-${day}.json with ${Object.keys(clips).length} recordings. Look for it in Downloads.`;
    } catch (e) { pst.note = 'The backup didn’t work. Please try again.'; }
    renderParent();
  };
  const restore = async file => {
    try {
      const data = JSON.parse(await file.text());
      if (!data || data.app !== 'fox-owl' || !data.clips) throw new Error('not a backup');
      let n = 0;
      for (const [id, c] of Object.entries(data.clips)) {
        const bin = atob(c.wav), bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        await clipPut(id, { wav: new Blob([bytes], { type: 'audio/wav' }), sec: c.sec, at: c.at }); n++;
      }
      if (data.progress) { adopt(data.progress); saveP(); }
      bufs.clear(); await loadMeta(); persist();
      pst.note = `Restored ${n} recordings and the saved progress.`;
    } catch (e) { pst.note = 'That file isn’t a Fox and Owl backup.'; }
    renderParent();
  };

  pEl.addEventListener('click', async e => {
    const t = e.target.closest('button'); if (!t) return;
    wake();
    if (t.id === 'pClose') return closeParent();
    if (t.dataset.tab) { if (pst.mode === 'rec') return; pst.tab = t.dataset.tab; pst.note = ''; return renderParent(); }
    if (t.dataset.plang && pst.mode !== 'rec') {
      pst.lang = t.dataset.plang; pst.pending = null; pst.mode = 'idle'; pst.msg = '';
      const miss = clipItems(pst.lang).findIndex(x => !meta.has(x.id)); pst.sel = Math.max(0, miss); return renderParent();
    }
    if (t.classList.contains('clipRow') && pst.mode !== 'rec') { stopVoice(); pst.sel = +t.dataset.i; pst.pending = null; pst.mode = 'idle'; pst.msg = ''; return renderParent(); }
    if (t.id === 'recBtn') return pst.mode === 'rec' ? stopRec() : startRec();
    if (t.dataset.start) { P.settings.startLang = t.dataset.start; saveP(); return renderParent(); }
    const act = t.dataset.act;
    if (act === 'playNew' && pst.pending) return playBuf(pst.pending.buf);
    if (act === 'playSaved') return say([clipItems(pst.lang)[pst.sel].id]);
    if (act === 'redo') { pst.pending = null; return startRec(); }
    if (act === 'keep' && pst.pending) return keepClip();
    if (act === 'backup') return saveBackup();
    if (act === 'install' && installEvt) { installEvt.prompt(); try { await installEvt.userChoice; } catch (x) {} installEvt = null; return renderParent(); }
  });
  pEl.addEventListener('change', e => {
    if (e.target.id === 'unlockAll') { P.settings.unlockAll = e.target.checked; saveP(); }
    if (e.target.id === 'restoreFile' && e.target.files[0]) restore(e.target.files[0]);
  });
  pEl.addEventListener('pointerdown', e => {
    const b = e.target.closest('#resetBtn'); if (!b) return;
    b.classList.add('holding');
    const timer = setTimeout(() => {
      b.classList.remove('holding');
      P.ru = { stars: {}, done: {} }; P.en = { stars: {}, done: {} }; saveP();
      b.textContent = 'Progress cleared';
    }, 2000);
    const stop = () => { clearTimeout(timer); b.classList.remove('holding'); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.removeEventListener(ev, stop)); };
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, stop));
  });

  /* ================= start ================= */
  window.addEventListener('pointerdown', wake, { once: true, capture: true });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  setLang(P.settings.startLang === 'en' ? 'en' : 'ru');
  loadMeta().then(() => { if (body.dataset.screen === 'map') enter.map(); });
  window.__foxOwl = { meta, P, VERSION };
})();
