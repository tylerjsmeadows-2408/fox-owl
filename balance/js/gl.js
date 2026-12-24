// Renderer, glow and colour grading; loading of pictures, models and real skies.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const params = new URLSearchParams(location.search);
export const DEBUG = params.has('debug');
export const canvas = document.getElementById('gl');
export const R = new T.WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: DEBUG });
R.autoClear = false;
R.info.autoReset = false;
R.outputColorSpace = T.LinearSRGBColorSpace; // the final pass does the encoding
R.toneMapping = T.NoToneMapping;
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false; // each picture updates it once
R.setClearColor(0x000000, 1);

// Android may take the graphics memory away, mostly while the app is in the background. Then start again from the title; finished levels are saved.
const again = () => { try { if (Date.now() - (+sessionStorage.getItem('balance-again') || 0) < 20000) return; sessionStorage.setItem('balance-again', Date.now()); } catch {} location.reload(); };
const lost = () => setTimeout(() => { if (!document.hidden && R.getContext().isContextLost()) again(); }, 2500);
canvas.addEventListener('webglcontextlost', lost); canvas.addEventListener('webglcontextrestored', again); document.addEventListener('visibilitychange', lost);

export const view = { w: 1, h: 1, scale: 1, aspect: 1, bloom: true, quality: 'auto', mirror: true };
export const grade = { exposure: 1, bloom: .55, tone: 0, vignette: .28, fade: 0, flash: 0, tint: new T.Color(1, 1, 1), sat: 1 };

const FS = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const triGeo = new T.BufferGeometry();
triGeo.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const triVS = 'varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const triScene = new T.Scene(), tri = new T.Mesh(triGeo);
tri.frustumCulled = false; triScene.add(tri);
/** Run one full-screen pass. */
export function pass(mat, target) { tri.material = mat; R.setRenderTarget(target || null); R.render(triScene, FS); }
export const screenMat = (fragmentShader, uniforms = {}, o = {}) => new T.ShaderMaterial({ vertexShader: triVS, fragmentShader, uniforms, depthTest: false, depthWrite: false, ...o });

const LEVELS = 6;
let main = null, mips = [];
const downMat = screenMat(`varying vec2 vUv;uniform sampler2D t;uniform vec2 px;uniform float first;
vec3 s(vec2 o){vec3 c=min(texture2D(t,vUv+o*px).rgb,vec3(24.));return c;}
void main(){vec3 a=s(vec2(0.));vec3 b=(s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.25;
vec3 c=(s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,-2.))+s(vec2(0.,2.)))*.25;vec3 o=a*.2+b*.5+c*.3;
if(first>.5){float l=max(o.r,max(o.g,o.b));o*=smoothstep(.75,1.9,l);o/=1.+l*.06;}
gl_FragColor=vec4(o,1.);}`, { t: { value: null }, px: { value: new T.Vector2() }, first: { value: 0 } });
const upMat = screenMat(`varying vec2 vUv;uniform sampler2D t;uniform vec2 px;uniform float k;
void main(){vec3 o=texture2D(t,vUv).rgb*4.;o+=(texture2D(t,vUv+px*vec2(1.,0.)).rgb+texture2D(t,vUv-px*vec2(1.,0.)).rgb+texture2D(t,vUv+px*vec2(0.,1.)).rgb+texture2D(t,vUv-px*vec2(0.,1.)).rgb)*2.;
o+=texture2D(t,vUv+px).rgb+texture2D(t,vUv-px).rgb+texture2D(t,vUv+px*vec2(1.,-1.)).rgb+texture2D(t,vUv+px*vec2(-1.,1.)).rgb;gl_FragColor=vec4(o/16.*k,1.);}`,
  { t: { value: null }, px: { value: new T.Vector2() }, k: { value: 1 } }, { blending: T.AdditiveBlending, transparent: true });
const outMat = screenMat(`varying vec2 vUv;uniform sampler2D t,b;uniform float ex,bl,tone,vig,fade,flash,sat,time;uniform vec3 tint;uniform vec2 res;
vec3 neutral(vec3 c){float x=min(c.r,min(c.g,c.b));float o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));const float s=.76;if(p<s)return c;const float d=1.-s;float n=1.-d*d/(p+d-s);c*=n/p;float g=1.-1./(.15*(p-n)+1.);return mix(c,vec3(n),g);}
vec3 film(vec3 v){v*=.72;v=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*v;v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081);v=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v;return clamp(v,0.,1.);}
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec3 c=texture2D(t,vUv).rgb+texture2D(b,vUv).rgb*bl;c*=ex*tint;c=max(c,0.);c=tone<.5?neutral(c):film(c);
float l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,sat),0.);
vec2 q=vUv-.5;c*=1.-vig*smoothstep(.12,.62,dot(q,q)*1.6);
c=mix(c,vec3(1.),flash);c*=1.-fade;
c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
c+=(h(gl_FragCoord.xy+fract(time)*61.)-.5)/200.;gl_FragColor=vec4(c,1.);}`,
  { t: { value: null }, b: { value: null }, ex: { value: 1 }, bl: { value: .5 }, tone: { value: 0 }, vig: { value: .3 }, fade: { value: 0 }, flash: { value: 0 }, sat: { value: 1 }, time: { value: 0 }, tint: { value: new T.Color(1, 1, 1) }, res: { value: new T.Vector2() } });

const black = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;
export const blackTex = black;

function build() {
  const W = innerWidth, H = innerHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
  // about 2.3 million pixels is plenty; bigger screens are scaled up gently
  const cap = Math.min(1, Math.sqrt(2.3e6 / (W * H * dpr * dpr)));
  const k = dpr * cap * view.scale;
  const w = Math.max(2, Math.round(W * k)), h = Math.max(2, Math.round(H * k));
  if (main && main.width === w && main.height === h) return;
  view.w = w; view.h = h; view.aspect = W / H; view.px = k;
  R.setPixelRatio(1); R.setSize(w, h, false);
  canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
  main?.dispose(); mips.forEach(m => m.dispose());
  main = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: view.quality === 'low' ? 2 : 4, depthBuffer: true, generateMipmaps: false });
  mips = [];
  let a = w, b = h;
  for (let i = 0; i < LEVELS; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); mips.push(new T.WebGLRenderTarget(a, b, { type: T.HalfFloatType, depthBuffer: false, generateMipmaps: false })); }
}
export function resize() { build(); }
addEventListener('resize', () => { build(); listeners.forEach(f => f()); });
const listeners = new Set();
export const onResize = f => { listeners.add(f); return () => listeners.delete(f); };

export function render(scene, camera, time, over) {
  if (camera.aspect !== view.aspect && camera.isPerspectiveCamera) { camera.aspect = view.aspect; camera.updateProjectionMatrix(); }
  R.info.reset(); R.shadowMap.needsUpdate = true;
  scene.userData.before?.(camera);
  R.setRenderTarget(main); R.clear(true, true, false);
  R.render(scene, camera);
  if (over) { R.clearDepth(); R.render(over.scene, over.camera); }
  const u = outMat.uniforms;
  if (view.bloom && grade.bloom > 0) {
    let src = main;
    for (let i = 0; i < LEVELS; i++) { downMat.uniforms.t.value = src.texture; downMat.uniforms.px.value.set(1 / src.width, 1 / src.height); downMat.uniforms.first.value = i ? 0 : 1; pass(downMat, mips[i]); src = mips[i]; }
    for (let i = LEVELS - 1; i > 0; i--) { upMat.uniforms.t.value = mips[i].texture; upMat.uniforms.px.value.set(1 / mips[i].width, 1 / mips[i].height); upMat.uniforms.k.value = .92; pass(upMat, mips[i - 1]); }
    u.b.value = mips[0].texture; u.bl.value = grade.bloom * .42;
  } else { u.b.value = black; u.bl.value = 0; }
  u.t.value = main.texture; u.ex.value = grade.exposure; u.tone.value = grade.tone; u.vig.value = grade.vignette; u.fade.value = grade.fade; u.flash.value = grade.flash; u.sat.value = grade.sat; u.time.value = time; u.tint.value.copy(grade.tint);
  pass(outMat, null);
}

/** prepare everything a scene needs while nothing is shown yet, so that the first pictures do not stutter */
export async function warm(scene, camera) { try { R.setRenderTarget(main); await Promise.race([R.compileAsync(scene, camera), new Promise(r => setTimeout(r, 9000))]); } catch (e) { console.warn('warm', e); } }

// ---- keep it smooth on slower tablets -------------------------------------------------
let acc = 0, n = 0, cool = 0;
export function measure(dt) {
  if (view.quality !== 'auto' || DEBUG || dt > .25) return;
  acc += dt; n++;
  if (n < 50) return;
  const ms = acc / n * 1000; acc = 0; n = 0;
  if (cool-- > 0) return;
  if (ms > 24 && view.scale > .62) { view.scale = Math.max(.62, view.scale * (ms > 34 ? .78 : .88)); build(); cool = 1; }
  else if (ms > 30 && view.scale <= .62 && view.mirror) { view.mirror = false; cool = 2; }
  else if (ms > 30 && view.scale <= .62 && view.bloom) { view.bloom = false; cool = 3; }
}
export function setQuality(q) {
  view.quality = q; view.bloom = view.mirror = q !== 'low'; view.scale = q === 'low' ? .6 : 1; main = main && (main.dispose(), null); build();
}

// ---- pictures -------------------------------------------------------------------------
const base = new URL('../', import.meta.url);
export const url = p => new URL(p, base).href;
const cache = new Map();
export const loading = { total: 0, done: 0 };
// Claude's own page frame hands no .glb or .hdr file to a page, so the copy made for it carries them as text (tools/make-page.mjs)
const packed = !!document.querySelector('meta[name=packed]');
/** p, or an error when it takes longer than that */
export const within = (p, ms) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(Error('too slow')), ms); })]).finally(() => clearTimeout(t)); };
/** Fetch a file. When the network drops, or nothing arrives for twenty seconds, try again; three times in all */
async function get(u) {
  for (let t = 1; ; t++) {
    const c = new AbortController(), parts = [];
    try {
      const r = await within(fetch(u, { signal: c.signal }), 20000); if (!r.ok) throw Error(r.status + ' ' + u); if (!r.body) return await within(r.blob(), 60000);
      for (const s = r.body.getReader(); ;) { const { done, value } = await within(s.read(), 20000); if (done) return new Blob(parts, { type: r.headers.get('content-type') || '' }); parts.push(value); }
    } catch (e) { c.abort(); if (t > 2) throw e; await new Promise(r => setTimeout(r, 600 * t)); }
  }
}
/** The bytes of a model or a sky */
async function bytes(p) {
  const b = await get(url(packed ? p + '.json' : p)); if (!packed) return b.arrayBuffer();
  const t = JSON.parse(await b.text()); if (Uint8Array.fromBase64) return Uint8Array.fromBase64(t).buffer;
  const c = atob(t), d = new Uint8Array(c.length); for (let i = 0; i < d.length; i++) d[i] = c.charCodeAt(i); return d.buffer;
}
/** Load a picture as a texture. The texture is returned at once and fills in when ready. */
export function tex(name, o = {}) {
  const key = name + (o.linear ? '|l' : ''); if (cache.has(key)) return cache.get(key);
  const t = new T.Texture(); t.colorSpace = o.linear ? T.NoColorSpace : T.SRGBColorSpace;
  t.wrapS = t.wrapT = o.clamp ? T.ClampToEdgeWrapping : T.RepeatWrapping; if (o.wrapS) t.wrapS = o.wrapS;
  t.minFilter = o.nomip ? T.LinearFilter : T.LinearMipmapLinearFilter; t.generateMipmaps = !o.nomip; t.magFilter = T.LinearFilter; t.flipY = false; t.anisotropy = 8;
  loading.total++;
  const load = async () => {
    const b = await get(url('tex/' + name + '.webp')); let img;
    try { img = await createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch { img = await flipFallback(b); }
    t.image = img; t.needsUpdate = true; R.initTexture(t); t.userData.ok = true;
  }, later = () => setTimeout(() => load().catch(later), 15000); // nobody waits for it, but it still comes when the network is back
  t.ready = load().catch(e => { console.warn('texture', name, e); later(); }).then(() => { loading.done++; return t; });
  cache.set(key, t); return t;
}
async function flipFallback(b) {
  const im = new Image(), u = URL.createObjectURL(b); im.src = u; await im.decode();
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
  const g = c.getContext('2d'); g.translate(0, c.height); g.scale(1, -1); g.drawImage(im, 0, 0); URL.revokeObjectURL(u); return c;
}

// ---- real skies: the light of a photographed sky, as three.js wants it ---------------------
let pm = null; const lights = new Map();
/** light_<name>.hdr turned round by `turn` (fraction of a full circle), as an environment map */
export function skyLight(name, turn = 0) {
  const key = name + turn.toFixed(4); if (lights.has(key)) return lights.get(key); loading.total++;
  const p = bytes(`tex/light_${name}.hdr`).then(b => {
    const W = 256, H = 128, d = new Uint8Array(b, b.byteLength - W * H * 4), f = new Uint16Array(W * H * 4), s = Math.round(turn * W), half = T.DataUtils.toHalfFloat, one = half(1);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, j = ((H - 1 - y) * W + ((x + s) % W + W) % W) * 4, k = Math.pow(2, d[i + 3] - 136); f[j] = half(d[i] * k); f[j + 1] = half(d[i + 1] * k); f[j + 2] = half(d[i + 2] * k); f[j + 3] = one; }
    const t = new T.DataTexture(f, W, H, T.RGBAFormat, T.HalfFloatType); t.mapping = T.EquirectangularReflectionMapping; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true;
    pm ||= new T.PMREMGenerator(R); const e = pm.fromEquirectangular(t).texture; t.dispose(); return e;
  }).catch(e => { lights.delete(key); throw e; }).finally(() => { loading.done++; });
  lights.set(key, p); return p;
}

// ---- models ---------------------------------------------------------------------------
// pictures inside a model: read through an <img>, because some places (Claude's own page frame) do not let a page fetch() a blob
class Pic extends T.Loader { load(u, ok, _, no) { const i = new Image(); i.onload = () => createImageBitmap(i, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).then(ok, no); i.onerror = no; i.src = u; return i; } } Pic.prototype.isImageBitmapLoader = true;
const gltf = new GLTFLoader(); gltf.setMeshoptDecoder(MeshoptDecoder); gltf.register(p => { p.textureLoader = new Pic(); return { name: 'pic' }; });
const models = new Map();
export function model(name) {
  if (!models.has(name)) { loading.total++; models.set(name, bytes(`models/${name}.glb`).then(b => gltf.parseAsync(b, '')).then(g => g.scene).catch(e => { models.delete(name); throw e; }).finally(() => { loading.done++; })); }
  return models.get(name);
}

// ---- shared noise ---------------------------------------------------------------------
export const noiseTex = (() => {
  const N = 256, a = new Uint8Array(N * N), d = new Uint8Array(N * N * 4);
  let s = 1234567; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < a.length; i++) a[i] = rnd() * 256;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = (y * N + x) * 4;
    d[i] = a[y * N + x]; d[i + 1] = a[((y - 239 + N) % N) * N + (x - 37 + N) % N]; d[i + 2] = rnd() * 256; d[i + 3] = rnd() * 256;
  }
  const t = new T.DataTexture(d, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t;
})();
export const clock = { value: 0 };
export const NOISE = `uniform sampler2D noiseTex;
float n3(vec3 x){vec3 p=floor(x),f=fract(x);f=f*f*(3.-2.*f);vec2 u=(p.xy+vec2(37.,239.)*p.z)+f.xy;vec2 g=texture2D(noiseTex,(u+.5)/256.).yx;return mix(g.x,g.y,f.z);}
float fbm3(vec3 p){return .5*n3(p)+.25*n3(p*2.03+7.1)+.125*n3(p*4.07+3.3)+.0625*n3(p*8.1+1.7);}
float fbm2(vec3 p){return .62*n3(p)+.38*n3(p*2.1+5.2);}
`;
export const shared = { noiseTex: { value: noiseTex }, time: clock };
