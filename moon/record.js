/* Sky stories: the recorder, for grown-ups. One big line at a time, two taps each.
   Every recording is trimmed, brought to the same loudness and kept as a small MP3, so it plays on any device. */
(() => {
  const { $, FRIEND } = App, KEYS = ['moon-en', 'year-en', 'moon-ru', 'year-ru'];
  const LAME = 'https://cdn.jsdelivr.net/npm/lamejs@1.2.1/lame.min.js';
  const MOST = 20;                                       /* seconds in one recording: a page document holds 256 KB */
  const CUTS = { count: 2, hello27: 1, hello28: 1 };     /* lines whose pictures follow the words: how many pauses to find in them */
  const ICO = { play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>', del: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4h6l1 2h4v2H4V6h4zM6 9h12l-1 11H7z"/></svg>' };
  const script = key => { const [s, l] = key.split('-'), seen = new Set(), rows = STORIES[s].steps.filter(r => !seen.has(r[0]) && seen.add(r[0])); if (STORIES[s].birthday) rows.push(STORIES[s].birthday); return rows.map(r => ({ id: r[0], t: r[l === 'ru' ? 2 : 1], hint: HINTS[r[0]]?.[l] || HINTS[r[0]]?.any || '' })); };
  const has = (key, r) => !!App.clipFor(key, r.id);

  let open = false, key = 'moon-en', rows = [], n = 0, done = -1, live = false, working = false, stream = null, ctx = null, ear = null, rec = null, timer = 0;
  const msg = s => { $('msg').textContent = s || ''; };

  /* ---------- what is on the screen ---------- */
  function tabs() {
    $('tabs').replaceChildren(...KEYS.map(k => {
      const [s, l] = k.split('-'), all = script(k), b = document.createElement('button'); b.innerHTML = `<i>${FRIEND[l]}</i><span><b></b><small><u></u><s> recorded</s></small></span>`;
      b.querySelector('b').textContent = STORIES[s].title[l]; b.querySelector('b').lang = l; b.querySelector('u').textContent = `${all.filter(r => has(k, r)).length} of ${all.length}`;
      b.setAttribute('aria-pressed', k === key); b.onclick = () => live || working || choose(k); return b;
    }));
  }
  function desk() {
    const r = rows[n], l = key.slice(-2), mine = has(key, r), last = done >= 0 && done !== n ? rows[done] : null;
    $('where').textContent = `Line ${n + 1} of ${rows.length}${mine ? ', recorded' : ''}`; $('line').textContent = r.t; $('line').lang = l; $('line').className = r.t.length > 56 ? 'long' : ''; $('hint').textContent = r.hint;
    $('rec').classList.toggle('live', live); $('red').className = live ? 'live' : ''; $('red').lastElementChild.textContent = live ? 'Stop' : working ? 'Saving…' : mine ? 'Record again' : 'Record'; $('red').setAttribute('aria-disabled', working);
    $('prevLine').disabled = live || working || n === 0; $('nextLine').disabled = live || working || n === rows.length - 1;
    $('hear').hidden = live || !(mine || last); $('hear').textContent = mine ? 'Hear this line' : `Hear line ${done + 1}`; $('redo').hidden = live || mine || !last; $('redo').textContent = `Do line ${done + 1} again`;
  }
  function list() {
    $('lines').replaceChildren(...rows.map((r, k) => {
      const li = document.createElement('li'), c = App.clips[key][r.id], own = App.saved(key, r.id) && !(App.bundled(key, r.id) && App.clipFor(key, r.id) !== c.a), mine = has(key, r);
      li.className = (k === n ? 'on ' : '') + (mine ? 'done' : ''); li.innerHTML = `<button class="pick" data-n="${k}"><i></i><span></span></button>` + (mine ? `<button data-p="${k}" aria-label="Hear line ${k + 1}">${ICO.play}</button>` : '') + (own ? `<button data-d="${k}" aria-label="Delete the recording of line ${k + 1}">${ICO.del}</button>` : '');
      const s = li.querySelector('span'); s.textContent = r.t; s.lang = key.slice(-2); return li;
    }));
  }
  const draw = () => { if (!open) return; tabs(); desk(); list(); };
  function choose(k) { key = k; rows = script(k); done = -1; n = Math.max(0, rows.findIndex(r => !has(k, r))); msg(''); draw(); $('script').scrollTop = 0; App.remember(); }
  const move = k => { if (live || working) return; n = clamp(k, 0, rows.length - 1); msg(''); draw(); App.remember(); };

  function show(at) {
    open = true; $('rec').hidden = false; App.cover(true); KEYS.forEach(App.listen); lame().catch(() => {});
    choose(KEYS.includes(at?.key) ? at.key : KEYS.slice().sort((a, b) => b.endsWith(App.lang) - a.endsWith(App.lang)).find(k => script(k).some(r => !has(k, r))) || 'moon-en'); if (at) { n = clamp(at.n | 0, 0, rows.length - 1); draw(); }
    $('red').focus();
  }
  function hide() { if (live) stop(true); release(); open = false; $('rec').hidden = true; App.cover(false); App.remember(); $('recBtn').focus(); }
  App.extra = () => ({ rec: open ? { key, n } : null });
  App.reopen = () => { if (!open && App.restored?.rec && !$('recBtn').hidden) show(App.restored.rec); };
  App.onClips = k => { if (!open || live) return; if (k === 'settings') return bday(); if (k === key && done < 0 && has(key, rows[n]) && !App.restored?.rec) n = Math.max(0, rows.findIndex(r => !has(key, r))); draw(); };

  /* ---------- the microphone ---------- */
  async function mic() {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume();
    if (stream?.getAudioTracks()[0]?.readyState === 'live') return;
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
    ear = ctx.createAnalyser(); ear.fftSize = 1024; ctx.createMediaStreamSource(stream).connect(ear);
  }
  function release() { stream?.getTracks().forEach(t => t.stop()); stream = ear = null; }
  const wave = new Float32Array(1024);
  function meter() { if (live) requestAnimationFrame(meter); let v = 0; if (live && ear) { ear.getFloatTimeDomainData(wave); for (const s of wave) v += s * s; v = Math.sqrt(v / 1024); } $('meter').firstElementChild.style.transform = `scaleX(${clamp(Math.sqrt(v) * 2.1).toFixed(3)})`; }
  async function begin() {
    if (live || working) return; App.hush(); msg('');
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return msg('This browser can’t record. Open the page in Chrome, Edge or Safari.');
    try { await mic(); } catch (e) { return msg(e?.name === 'NotFoundError' ? 'No microphone was found on this device.' : 'The microphone isn’t available. If a box just asked to use it and you said yes, tap Record again. In the Claude phone app, open this page at claude.ai in a browser instead.'); }
    const kinds = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'], type = (/^Apple/.test(navigator.vendor) ? ['audio/mp4', ...kinds] : kinds).find(t => MediaRecorder.isTypeSupported?.(t)), parts = [], at = { key, n, r: rows[n] };
    try { rec = new MediaRecorder(stream, { ...(type && { mimeType: type }), audioBitsPerSecond: 96000 }); } catch (e) { return msg('This browser can’t record. Open the page in Chrome, Edge or Safari.'); }
    rec.ondataavailable = e => e.data.size && parts.push(e.data); rec.onerror = () => stop(true);
    rec.onstop = () => { if (!rec.drop) keep(at, new Blob(parts, { type: rec.mimeType || type || 'audio/webm' })); };
    rec.start(); live = true; done = -1; draw(); meter(); timer = setTimeout(stop, MOST * 1000);
  }
  /* wait a moment after the tap, so the last word isn't cut off */
  function stop(drop) { if (!live) return; clearTimeout(timer); live = false; working = drop !== true; rec.drop = drop === true; draw(); const q = rec; setTimeout(() => { if (q.state !== 'inactive') q.stop(); }, rec.drop ? 0 : 160); }

  /* ---------- tidying and saving ---------- */
  let encoder = null;
  const lame = () => encoder ||= window.lamejs ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = LAME; s.onload = ok; s.onerror = () => { encoder = null; no(new Error('no encoder')); }; document.head.append(s); });
  const asUrl = b => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(b); });
  const wait = (p, s) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('slow')), s * 1000))]);
  async function tidy(blob, cuts) {
    const raw = await ctx.decodeAudioData(await blob.arrayBuffer()), R = 44100, off = new OfflineAudioContext(1, Math.max(1, Math.ceil(raw.duration * R)), R), src = off.createBufferSource(), low = off.createBiquadFilter();
    low.type = 'highpass'; low.frequency.value = 80; src.buffer = raw; src.connect(low).connect(off.destination); src.start();
    const x = (await off.startRendering()).getChannelData(0), W = 441, m = Math.floor(x.length / W), v = new Float32Array(m); /* loudness of every hundredth of a second */
    for (let k = 0; k < m; k++) { let s = 0; for (let j = k * W; j < (k + 1) * W; j++) s += x[j] * x[j]; v[k] = Math.sqrt(s / W); }
    const order = v.slice(6).sort(), top = order[Math.floor(order.length * .95)] || 0, room = order[Math.floor(order.length * .1)] || 0; if (m < 20 || top < .004) return null;
    const thr = Math.max(top * .1, Math.min(room * 2.5, top * .3), .002), loud = k => k >= 0 && k < m && v[k] >= thr;
    let a = 4, b = m - 1; while (a < b && !(loud(a) && loud(a + 1) && loud(a + 2) && loud(a + 3))) a++; while (b > a && !(loud(b) && loud(b - 1) && loud(b - 2) && loud(b - 3))) b--; if (b - a < 8) return null;
    const from = Math.max(0, a * W - R * .1 | 0), to = Math.min(x.length, (b + 1) * W + R * .22 | 0), y = new Int16Array(to - from);
    let e = 0, c = 0; for (let k = a; k <= b; k++) if (loud(k)) { e += v[k] * v[k]; c++; } const g = Math.min(14, 10 ** (-15.5 / 20) / Math.sqrt(e / c)), fi = R * .008, fo = R * .05;
    for (let k = 0; k < y.length; k++) { let s = x[from + k] * g; const q = Math.abs(s); if (q > .7) s = Math.sign(s) * (.7 + .28 * Math.tanh((q - .7) / .28)); y[k] = s * Math.min(1, k / fi, (y.length - k) / fo) * 32767; }
    let q = null; if (cuts) { const gaps = []; for (let k = a, s = -1; k <= b; k++) { if (!loud(k)) { if (s < 0) s = k; } else if (s >= 0) { if (k - s >= 7) gaps.push([k - s, k]); s = -1; } } if (gaps.length >= cuts) q = gaps.sort((i, j) => j[0] - i[0]).slice(0, cuts).map(p => +((p[1] * W - from) / R).toFixed(2)).sort((i, j) => i - j); }
    await wait(lame(), 8); const mp3 = new lamejs.Mp3Encoder(1, R, 64), out = []; for (let k = 0; k < y.length; k += 1152) { const p = mp3.encodeBuffer(y.subarray(k, k + 1152)); if (p.length) out.push(p); } const end = mp3.flush(); if (end.length) out.push(end);
    return { a: await asUrl(new Blob(out, { type: 'audio/mpeg' })), q };
  }
  async function keep(at, blob) {
    let out = null; try { out = await tidy(blob, CUTS[at.r.id]); if (!out) { working = false; draw(); return msg('I couldn’t hear you. Move a little closer to the microphone and try that line again.'); } }
    catch (e) { const a = await asUrl(blob).catch(() => null); if (!a || a.length > 250000) { working = false; draw(); return msg('That recording didn’t work. Please try that line again.'); } out = { a, q: null }; }
    const c = { a: out.a, t: at.r.t, at: Date.now(), ...(out.q && { q: out.q }) }; (App.pending[at.key] ||= {})[at.r.id] = c; App.clips[at.key][at.r.id] = c;
    working = false; if (key === at.key) { done = at.n; const after = rows.findIndex((r, k) => k > at.n && !has(key, r)), any = rows.findIndex(r => !has(key, r)); n = after >= 0 ? after : any >= 0 ? any : at.n; if (any < 0) { done = -1; msg('That’s every line in this script. Lovely!'); } else msg(`Line ${at.n + 1} is saved.`); }
    draw(); follow(); App.remember(); save();
  }
  /* on a wide screen the list has its own scroll: keep the current line in the middle of it */
  function follow() { const s = $('script'), li = document.querySelector('#lines .on'); if (li && s.scrollHeight > s.clientHeight + 4) s.scrollTop += li.getBoundingClientRect().top - s.getBoundingClientRect().top - s.clientHeight / 2; }
  /* saves one at a time, and tries again later if the connection drops */
  let saving = false, late = false;
  async function save() {
    if (saving || !App.db) return; saving = true; let bad = 0;
    for (const k in App.pending) for (const id in App.pending[k]) { const c = App.pending[k][id], i = k === 'moon-en' ? { i: +id.slice(1) } : {}; try { await App.db.doc(App.docOf(k, id)).set({ ...i, ...c }); if (App.pending[k][id] === c) delete App.pending[k][id]; } catch (e) { bad++; if (e?.code === 'quota_exceeded') { msg('The page’s storage is full, so that line wasn’t saved.'); saving = false; return; } } }
    saving = false; const left = Object.values(App.pending).reduce((s, p) => s + Object.keys(p).length, 0);
    if (bad) { late = true; msg(`${left === 1 ? 'One line hasn’t' : left + ' lines haven’t'} saved yet. Keep this page open and I’ll keep trying.`); setTimeout(save, 6000); } else if (left) save(); else if (late) { late = false; msg('Everything is saved now.'); }
  }

  /* ---------- buttons ---------- */
  const red = () => live ? stop() : begin(), hear = k => { if (live || working) return; release(); App.play(App.clipFor(key, rows[k].id)); };   /* with the microphone on, phones play sound very quietly */
  $('recBtn').onclick = () => show(); $('recClose').onclick = hide; $('red').onclick = red; $('prevLine').onclick = () => move(n - 1); $('nextLine').onclick = () => move(n + 1);
  $('hear').onclick = () => hear(has(key, rows[n]) ? n : done); $('redo').onclick = () => { n = done; done = -1; draw(); begin(); };
  $('lines').onclick = async e => {
    const b = e.target.closest('button'); if (!b || live || working) return; const { n: a, p, d } = b.dataset; if (a != null) return move(+a); if (p != null) return hear(+p);
    const r = rows[+d], k = key; App.hush(); try { await App.db.doc(App.docOf(k, r.id)).delete(); delete App.clips[k][r.id]; if (App.pending[k]) delete App.pending[k][r.id]; done = -1; msg(''); } catch (err) { msg('That one couldn’t be deleted. Please try again.'); } draw();
  };
  /* the space bar records and stops, unless someone is moving through the buttons with the keyboard */
  const other = e => e.target.closest?.('select') || App.onButton(e);
  document.addEventListener('keydown', e => { if (!open) return; if (e.key === 'Escape') return hide(); if (other(e)) return; if (e.key === ' ') { e.preventDefault(); if (!e.repeat) red(); } else if (e.key === 'ArrowRight') move(n + 1); else if (e.key === 'ArrowLeft') move(n - 1); });
  document.addEventListener('keyup', e => { if (open && e.key === ' ' && !other(e)) e.preventDefault(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && open) { if (live) stop(); release(); } });

  /* ---------- the birthday month ---------- */
  function bday() { $('bday').value = App.birthday ?? ''; }
  $('bday').replaceChildren(new Option('Not set', ''), ...UI.en.months.map((m, k) => new Option(m, k))); bday();
  $('bday').onchange = async () => { const m = $('bday').value === '' ? null : +$('bday').value; App.setBirthday(m); try { await App.db?.doc('voice/settings').set({ birthday: m }); msg(m == null ? 'Birthday taken out of the story.' : `The story now has a birthday in ${UI.en.months[m]}.`); } catch (e) { msg('The birthday month couldn’t be saved. Please try again.'); } };
})();
