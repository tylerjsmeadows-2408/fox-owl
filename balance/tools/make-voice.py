#!/usr/bin/env python3
"""Record Fox (Russian) and Owl (English) for every line in js/lines.js and pack it into balance/voice/.

    pip install torch kokoro "misaki[en]" soundfile scipy pyloudnorm faster-whisper     (Python 3.10-3.12, plus node and ffmpeg)
    python make-voice.py MODELS                    records only what is missing or changed, listens to it, then packs
    python make-voice.py MODELS --only a,b         records these lines again
    python make-voice.py MODELS --lang ru --step record     one part of the work (record, listen or pack), so that parts can run side by side

MODELS is a folder with
    v5_6_ru.pt                                  https://models.silero.ai/models/tts/ru/      (CC BY-NC-SA 4.0: not for sale)
    kokoro-v1_0.pth  config.json  voices/*.pt   https://huggingface.co/hexgrad/Kokoro-82M    (Apache 2.0)
    whisper/                                    https://huggingface.co/Systran/faster-whisper-small   (MIT; writes down what it hears and when)
Recordings are kept in MODELS/out-balance, so a later run is quick. Afterwards run  node make-sw.mjs  to refresh the offline list.
"""
import concurrent.futures as cf, glob, json, os, re, subprocess, sys, warnings
import numpy as np, scipy.signal as ss, soundfile as sf
warnings.filterwarnings('ignore')
HERE = os.path.dirname(os.path.abspath(__file__)); APP = os.path.dirname(HERE); VOICE = APP + '/voice'; OUT = 'out-balance'

# ---- how to say it -------------------------------------------------------------------------------------------------
# Russian stress where the automatic marks could go wrong; '+' goes before the stressed vowel. (паром: a ferry, not steam)
RU_WORDS = {w.replace('+', ''): w for w in 'пар+ом р+овно равн+о п+оровну р+овный р+овным р+овной сто+ит сто+ял б+алка б+аки бел+аз кат+ок погр+узчик экскав+атор самосв+ал бетономеш+алка мусоров+оз эваку+атор гр+узы гр+узов этаж+и эт+аж числ+а кол+оннами в+ира накрен+илась наклон+илась наклон+ился л+ишнее л+ишние убер+и у+едут за+ехать за+едут цел+ую проезж+айте отплыв+аем пят+и шест+и сем+и восьм+и девят+и десят+и одном+у двадцат+и ст+олько ск+олько г+оночная стор+оны'.split()}
RU_LINES = {}
# English names by sound (misaki phonemes)
EN_WORDS = {}
TELLER = {'ru': 'kseniya', 'en': 'af_heart'}
PEOPLE = {'ru': {}, 'en': {}}
SPEED = {'ru': 88, 'en': .88}           # a little slower than grown-ups talk
SUMS = {'ru': 80, 'en': .80}            # sentences with numbers: slow enough to look at each number as it lights up
TAKES = json.load(open(HERE + '/voice-takes.json')) if os.path.exists(HERE + '/voice-takes.json') else {}   # lines that came out best at another speed
PAUSE = {'ru': .42, 'en': .40}          # seconds between sentences: time to take in what was said
LOUD, PACK = -18.5, 430_000             # loudness (LUFS), largest file (bytes)
is_sum = lambda k: bool(re.match(r'(e|b|ten)\d', k))

several = lambda t: len(re.findall(r'[.!?…]\s', t))
def russian(k, t):
    for a, b in RU_LINES.get(k, []):
        assert t.count(a) == 1, (k, a); t = t.replace(a, b)
    def word(m): w = RU_WORDS.get(m[0].lower()); return m[0] if not w else w[0].upper() + w[1:] if m[0][0].isupper() and w[0] != '+' else w
    t = re.sub(r'[А-Яа-яЁё+]+', word, t)
    return re.sub(r'([.!?…])\s+', r'\1 <break time="420ms"/> ', t)
english = lambda t: re.sub(r'[A-Za-z]+', lambda m: f'[{m[0]}](/{EN_WORDS[m[0]]}/)' if m[0] in EN_WORDS else m[0], t)
def trim(x, sr, db=-42, pad=.03):
    n = int(sr * .01); e = np.sqrt(np.convolve(x ** 2, np.ones(n) / n, 'same')); on = np.where(e > 10 ** (db / 20) * max(1e-6, abs(x).max()))[0]
    return x[max(0, on[0] - int(pad * sr)):on[-1] + int(pad * sr)]

def join(x, sr, cuts, pause, start=0):
    """cuts = quiet stretches between sentences [(from, to)] in samples: make each one `pause` seconds long"""
    out, at, fade = [], start, int(sr * .008)
    for a, b in cuts:
        m1, m2 = min(a + int(.05 * sr), (a + b) // 2), max(b - int(.03 * sr), (a + b) // 2); p = x[at:m1].copy(); p[-fade:] *= np.linspace(1, 0, fade)
        out += [p, np.zeros(max(0, int(pause * sr) - (m1 - a) - (b - m2)), 'float32')]; at = m2
    y = x[at:].copy(); y[:fade // 2] *= np.linspace(0, 1, fade // 2)
    return np.concatenate(out + [y])

def tidy(x, sr, n, pause):
    """The Russian voice breathes in before it speaks: start at the first sound, and give the n pauses between sentences the same length.
    Consonants are kept: the hiss or burst before a vowel, and a last consonant that comes after a short closure."""
    f = sr // 200; m = len(x) // f; e = np.sqrt((x[:m * f].reshape(m, f) ** 2).mean(1)); d = 20 * np.log10(e / np.percentile(e, 95) + 1e-6)
    def onset(v):
        last, still = v, 0
        for j in range(v - 1, max(-1, v - 34), -1):
            if d[j] > -47: last, still = j, 0
            else:
                still += 1
                if still >= 5: break
        return last
    offset = lambda v: max([v] + [j + 1 for j in range(v, min(m, v + 36)) if d[j] > -36])
    v = next((j for j in range(m - 6) if (d[j:j + 6] > -16).all()), 0); g, s = [], None
    for j in range(v, m):
        if d[j] < -30 and s is None: s = j
        if d[j] >= -30 and s is not None:
            if j - s > 20: g.append((s, j))
            s = None
    g = sorted(sorted(g, key=lambda a: a[0] - a[1])[:n])
    return join(x, sr, [(offset(a) * f, onset(b) * f) for a, b in g], pause, max(0, onset(v) * f - int(.03 * sr)))

def between(x, sr, tokens):
    """quiet stretches where one sentence ends and the next begins, from the times of the words"""
    g = []
    for i, t in enumerate(tokens):
        if t.text not in ('.', '!', '?') or i + 1 >= len(tokens): continue
        p = next((u.end_ts for u in reversed(tokens[:i]) if u.end_ts is not None), None); s = next((u.start_ts for u in tokens[i + 1:] if u.start_ts is not None), None)
        if p is None or s is None: continue
        lo, hi = int(max(0, p - .08) * sr), int((s + .08) * sr); w = 240; e = np.convolve(x[lo:hi] ** 2, np.ones(w) / w, 'same'); mid = lo + int(np.argmin(e)); th = max(3e-6, e.min() * 6) * 4; l = r = mid
        while l > max(0, lo - sr * .2) and (x[max(0, l - 120):l + 1] ** 2).mean() < th: l -= 60
        while r < min(len(x) - 1, hi + sr * .2) and (x[r:r + 120] ** 2).mean() < th: r += 60
        g.append((l, r))
    return g

def record(models, L, only, langs):
    import torch
    todo = {'ru': [], 'en': []}
    for i, l in enumerate(todo):
        if l not in langs: continue
        os.makedirs(f'{models}/{OUT}/{l}', exist_ok=True)
        for k, v in L.items():
            f = f'{models}/{OUT}/{l}/{k}.json'
            if (k in only) if only else not (os.path.exists(f) and os.path.exists(f[:-4] + 'wav') and json.load(open(f))['text'] == v[i]): todo[l].append(k)
    def keep(l, k, x, sr):
        sf.write(f'{models}/{OUT}/{l}/{k}.wav', x, sr, subtype='FLOAT'); json.dump({'text': L[k][l == 'en']}, open(f'{models}/{OUT}/{l}/{k}.json', 'w'), ensure_ascii=False); print(l, k, flush=True)
    # Russian numbers are said calmly: with an exclamation mark every one gets a different tune
    calm = lambda k: re.fullmatch(r'n\d+', k)
    if todo['ru']:
        m = torch.package.PackageImporter(models + '/v5_6_ru.pt').load_pickle('tts_models', 'model'); m.to('cpu')
        for k in todo['ru']:   # silence in front, or a first consonant like П is swallowed; but none before Ю Я Е, which it would weaken
            t = L[k][0]; r = TAKES.get('ru', {}).get(k, 74 if calm(k) else SUMS['ru'] if is_sum(k) else SPEED['ru'])
            lead = '' if t[0] in 'ЮЯЕЁ' else '<break time="300ms"/>'; x = m.apply_tts(ssml_text=f'<speak>{lead}<prosody rate="{r}%">{russian(k, t.replace("!", ".") if calm(k) else t)}</prosody></speak>', speaker=PEOPLE['ru'].get(k, TELLER['ru']), sample_rate=48000, put_yo=False, put_yo_homo=False, stress_single_vowel=not calm(k))
            keep('ru', k, tidy(trim(x.numpy(), 48000, pad=.05), 48000, several(t), PAUSE['ru']), 48000)
    if todo['en']:
        from kokoro import KModel, KPipeline
        km = KModel(repo_id='hexgrad/Kokoro-82M', config=models + '/config.json', model=models + '/kokoro-v1_0.pth').eval(); say = KPipeline(lang_code='a', repo_id='hexgrad/Kokoro-82M', model=km)
        for k in todo['en']:
            t = L[k][1]; v = torch.load(f"{models}/voices/{PEOPLE['en'].get(k, TELLER['en'])}.pt", weights_only=True); parts = []
            with torch.no_grad():
                for o in say(english(t), voice=v, speed=TAKES.get('en', {}).get(k, SUMS['en'] if is_sum(k) else SPEED['en'])):
                    x = o.audio.numpy(); parts.append(join(x, 24000, between(x, 24000, o.tokens), PAUSE['en']))
            keep('en', k, trim(np.concatenate(parts), 24000), 24000)

# ---- pack: every file is a row of small MP3s, one per line; voice.json says which bytes belong to which line ---------
def scene(k):
    if k in ('hello', 'pick', 'done', 'again') or k[:2] == 'm_': return 'home'
    if re.fullmatch(r'n\d+', k): return 'count'
    if re.match(r'b\d', k) or k[:3] == 'cr_' or re.match(r'(house|ready)\d', k): return 'crane'
    if re.match(r'ten\d|e(\d+)=\1$', k) or k[:3] == 'fe_': return 'ferry'
    if re.match(r'e\d', k): return 'sums'
    return {'br_': 'bridge', 'ro_': 'rocket'}.get(k[:3], 'bridge' if k[:2] == 'v_' else 'balance')

# ---- listen: a recogniser writes down what it hears, and when each number is said, so that the board can light it up ----
RU = 'ноль один два три четыре пять шесть семь восемь девять десять одиннадцать двенадцать тринадцать четырнадцать пятнадцать шестнадцать семнадцать восемнадцать девятнадцать двадцать'.split()
EN = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split()
DAT = 'нулю одному двум трём четырём пяти шести семи восьми девяти десяти одиннадцати двенадцати тринадцати четырнадцати пятнадцати шестнадцати семнадцати восемнадцати девятнадцати двадцати'.split()
NUM = {**{w.replace('ё', 'е'): i for a in (RU, DAT) for i, w in enumerate(a)}, **{w: i for i, w in enumerate(EN)}, 'одно': 1, 'одна': 1, 'две': 2}
said = lambda k: [int(n) for n in re.findall(r'\d+', k)] if k[0] == 'e' else (lambda n, a: [n, a, n - a])(*map(int, k[1:].split('_'))) if k[0] == 'b' else [int(k[3:]), 10, int(k[3:]) - 10]
words = lambda t: re.findall(r'[а-яa-z]+|\d+', t.lower().replace('ё', 'е').replace('’', "'"))
def as_numbers(w):
    """the numbers in a list of (word, time): figures may be written as 14 or run together as 5+1"""
    out = []
    for t, at in w:
        for q in words(t):
            n = int(q) if q.isdigit() else NUM.get(q)
            if n is not None: out.append((n, at))
    return out
def listen(models, L, langs):
    from faster_whisper import WhisperModel
    m = WhisperModel(models + '/whisper', device='cpu', compute_type='int8', cpu_threads=max(1, os.cpu_count() // len(langs) // (1 if len(langs) > 1 else 2)))
    for l in langs:
        F = f'{models}/{OUT}/heard-{l}.json'; heard = json.load(open(F)) if os.path.exists(F) else {}
        for k, v in L.items():
            f = f'{models}/{OUT}/{l}/{k}.wav'
            if not os.path.exists(f): continue
            stamp = os.path.getmtime(f)
            if heard.get(k, {}).get('stamp') == stamp: continue
            x, sr = sf.read(f, dtype='float32'); x = ss.resample_poly(x, 16000 // np.gcd(16000, sr), sr // np.gcd(16000, sr)).astype('float32'); x = np.concatenate([np.zeros(4800, 'float32'), x, np.zeros(8000, 'float32')])
            seg, _ = m.transcribe(x, language=l, beam_size=5, word_timestamps=True, condition_on_previous_text=False, initial_prompt='Четыре плюс один. Пять.' if l == 'ru' else 'Four plus one. Five.')
            w = [(q.word.strip(), round(max(0, q.start - .3), 2)) for s in seg for q in (s.words or [])]; heard[k] = {'stamp': stamp, 'text': ' '.join(t for t, _ in w), 'words': w}
        json.dump(heard, open(F, 'w'), ensure_ascii=False)
def check(models, L, langs):
    """prints every line that was heard differently from what is written"""
    import difflib
    norm = lambda t: ' '.join(str(NUM[q]) if q in NUM else q for q in words(t)); bad = 0
    for l in langs:
        heard = json.load(open(f'{models}/{OUT}/heard-{l}.json'))
        for k, v in L.items():
            if k not in heard: print(l, k, 'NOT RECORDED'); bad += 1; continue
            a, b = norm(v[l == 'en']), norm(heard[k]['text'])
            if difflib.SequenceMatcher(None, a.replace(' ', ''), b.replace(' ', '')).ratio() < (.999 if is_sum(k) or re.fullmatch(r'n\d+', k) else .9): print(f'{l} {k}: "{v[l == "en"]}" heard "{heard[k]["text"]}"'); bad += 1
    print(bad, 'lines to look at')
def times(k, h):
    """seconds at which each number of a sum starts, or None when the recogniser did not hear exactly these numbers"""
    n = as_numbers(h['words']) if h else []
    return [round(t + .02, 2) for _, t in n] if [q for q, _ in n] == said(k) else None

def loudness(x, sr):
    import pyloudnorm
    y = np.concatenate([x, np.zeros(int(sr * .5))]) if len(x) < sr * .9 else x; v = pyloudnorm.Meter(sr, block_size=.2 if len(x) < sr * .6 else .4).integrated_loudness(y)
    return v if np.isfinite(v) else 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)

def mp3(wav, l):
    x, sr = sf.read(wav, dtype='float32'); rate = 32000 if l == 'ru' else 24000
    if sr != rate: x = ss.resample_poly(x, rate // np.gcd(rate, sr), sr // np.gcd(rate, sr))
    x = ss.sosfilt(ss.butter(2, 65, 'highpass', fs=rate, output='sos'), x); x = x * 10 ** ((LOUD - loudness(x, rate)) / 20); f = int(rate * .006); x[:f] *= np.linspace(0, 1, f); x[-f * 2:] *= np.linspace(1, 0, f * 2)
    x = np.concatenate([np.zeros(int(rate * .02)), x, np.zeros(int(rate * .07))])
    p = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(rate), '-ac', '1', '-i', '-', '-af', 'alimiter=limit=0.74:attack=4:release=70:level=false:latency=true', '-c:a', 'libmp3lame', '-b:a', '56k' if l == 'ru' else '48k', '-map_metadata', '-1', '-id3v2_version', '0', '-write_id3v1', '0', '-f', 'mp3', '-'], input=x.astype('<f4').tobytes(), capture_output=True, check=True)
    return p.stdout, round(len(x) / rate, 2)

def pack(models, L):
    index = {}
    for l in ('ru', 'en'):
        F = f'{models}/{OUT}/heard-{l}.json'; heard = json.load(open(F)) if os.path.exists(F) else {}; lost = []
        ks = [k for k in L if os.path.exists(f'{models}/{OUT}/{l}/{k}.wav')]; files, count, index[l] = {}, {}, {}; os.makedirs(f'{VOICE}/{l}', exist_ok=True)
        with cf.ThreadPoolExecutor(os.cpu_count()) as ex: made = dict(zip(ks, ex.map(lambda k: mp3(f'{models}/{OUT}/{l}/{k}.wav', l), ks)))
        for k in ks:
            d, sec = made[k]; g = scene(k); i = count.setdefault(g, 1)
            if len(files.get(f'{g}{i}', b'')) + len(d) > PACK: i = count[g] = i + 1
            q = files.setdefault(f'{g}{i}', bytearray()); index[l][k] = [f'{g}{i}.mp3', len(q), len(d), sec]; q.extend(d)
            if is_sum(k):
                t = times(k, heard.get(k))
                if t: index[l][k].append(t)
                else: lost.append(k)
        for f in glob.glob(f'{VOICE}/{l}/*.mp3'): os.remove(f)
        for g, q in files.items(): open(f'{VOICE}/{l}/{g}.mp3', 'wb').write(q)
        print(l, len(ks), 'of', len(L), 'lines,', round(sum(s for _, s in made.values()) / 60, 1), 'minutes,', round(sum(map(len, files.values())) / 1e6, 1), 'MB;', len(lost), 'sums without times', ' '.join(lost[:12]))
    json.dump(index, open(VOICE + '/voice.json', 'w'), separators=(',', ':'))

if __name__ == '__main__':
    if len(sys.argv) < 2: sys.exit(__doc__)
    arg = lambda n: sys.argv[sys.argv.index(n) + 1].split(',') if n in sys.argv else None
    models = os.path.abspath(sys.argv[1]); only, langs, steps = arg('--only'), arg('--lang') or ['ru', 'en'], arg('--step') or ['record', 'listen', 'check', 'pack']
    L = json.loads(subprocess.run(['node', '--input-type=module', '-e', f"import {{ L }} from {json.dumps('file://' + APP + '/js/lines.js')}; console.log(JSON.stringify(L))"], capture_output=True, text=True, check=True).stdout)
    if 'record' in steps: record(models, L, only, langs)
    if 'listen' in steps: listen(models, L, langs)
    if 'check' in steps: check(models, L, langs)
    if 'pack' in steps: pack(models, L)
