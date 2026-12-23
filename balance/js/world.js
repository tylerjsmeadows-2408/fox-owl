// The outdoors that every machine stands in: sky, sun, ground, water, and helpers to put many things into few drawings.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { R, tex, skyLight, NOISE, shared, view } from './gl.js';
const V3 = T.Vector3, C = T.Color;
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); }, ease = t => 1 - Math.pow(1 - clamp(t), 3);
/** the same "random" numbers every time, so a scene looks the same on every visit */
export const dice = seed => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

// ---- skies ---------------------------------------------------------------------------------
// Photographed skies. az, el: where the sun stands in the photograph; an average piece of sky has brightness 1.
const SKIES = {
  day: { az: .5967, el: .8353, sun: '#fffbea', hz: [1.07, 1.16, 1.40] },
  clear: { az: .6274, el: .4901, sun: '#fff6e0', hz: [1.75, 2.05, 2.5] },
  dusk: { az: .6289, el: .102, sun: '#ffb066', hz: [1.93, 1.43, .91] },
};
const K = .32; // brightness of the photographs → brightness on the screen
/**
 * Put a sky into a scene. o: { az: turn the sun to this direction (radians, 0 = +x, π/2 = +z), el: raise the sun, sun: strength, env: strength of the light from the sky,
 *  fog: how soon the distance fades, area: size of the shadow picture }
 */
export function outdoors(scene, name, o = {}) {
  const S = SKIES[name], az = o.az ?? S.az, el = o.el ?? S.el, turn = (az - S.az) / (2 * Math.PI), dir = new V3(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
  const hz = new C(...S.hz).multiplyScalar(K * (o.haze ?? .86)); if (o.fogc) hz.set(o.fogc);
  const dome = new T.Mesh(new T.SphereGeometry(1, 48, 32), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, uniforms: { t: { value: tex('sky_' + name, { linear: true, nomip: true, wrapS: T.RepeatWrapping, clamp: true }) }, turn: { value: turn }, k: { value: K * (o.sky ?? 1) }, hz: { value: hz }, sun: { value: dir }, sc: { value: new C(S.sun) }, lift: { value: o.lift ?? .0 }, disc: { value: o.disc ?? 1 } },
    vertexShader: 'varying vec3 v;void main(){v=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 v;uniform sampler2D t;uniform float turn,k,lift,disc;uniform vec3 hz,sun,sc;
void main(){vec3 n=normalize(v);float e=asin(clamp(n.y,0.,1.))/1.5707963;float u=atan(n.z,n.x)/6.2831853+.5-turn;
vec3 c=pow(textureLod(t,vec2(u,clamp(e+lift,.002,.998)),0.).rgb,vec3(2.4))*6.*k;c=mix(hz,c,smoothstep(-.004,.05,n.y));
float m=dot(n,sun);c+=sc*(smoothstep(.99986,.99993,m)*14.+pow(max(m,0.),900.)*.5)*disc;gl_FragColor=vec4(c,1.);}` }));
  dome.frustumCulled = false; dome.renderOrder = -10; dome.name = 'sky'; scene.add(dome);
  scene.fog = new T.FogExp2(hz.clone(), o.fog ?? .0032);
  const sun = new T.DirectionalLight(new C(S.sun), (o.sun ?? 12) * K); const a = o.area || 16; sun.castShadow = true; sun.shadow.mapSize.set(o.map || 2048, o.map || 2048);
  const s = sun.shadow.camera; s.left = -a; s.right = a; s.top = o.areaY || a; s.bottom = -(o.areaY || a); s.near = 1; s.far = o.far || 90; sun.shadow.bias = -.0004; sun.shadow.normalBias = .035; sun.shadow.radius = 2.2;
  const at = o.at || new V3(); sun.position.copy(dir).multiplyScalar(o.dist || 45).add(at); sun.target.position.copy(at); scene.add(sun, sun.target);
  scene.environmentIntensity = K * (o.env ?? 1); const ready = skyLight(name, turn).then(t => { scene.environment = t; });
  return { dome, sun, dir, hz, ready, K };
}

// ---- materials ------------------------------------------------------------------------------
const mats = new Map();
/** a shared material. o: { map, nor, ns (strength of the bumps), c, r, m, rep:[x,y], side, … } */
export function mat(key, o = {}) {
  if (mats.has(key)) return mats.get(key);
  const m = new T.MeshStandardMaterial({ color: o.c || '#ffffff', roughness: o.r ?? .8, metalness: o.m ?? 0, side: o.side ?? T.FrontSide, vertexColors: !!o.vc, envMapIntensity: o.env ?? 1 });
  m.color.multiplyScalar(o.k ?? 1); if (o.map) m.map = tex(o.map); if (o.nor) { m.normalMap = tex(o.nor, { linear: true }); m.normalScale.setScalar(o.ns ?? 1); } if (o.e) { m.emissive = new C(o.e); m.emissiveIntensity = o.ei ?? 1; } if (o.op) { m.transparent = true; m.opacity = o.op; }
  m.name = key; m.userData.keep = true; if (o.world) worldUV(m, o.world, o.dirt); mats.set(key, m); return m;
}
/** lay the picture on by position in the world (metres per picture) instead of by unfolding, and add some dirt */
function worldUV(m, size, dirt = .25) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, shared, { wS: { value: 1 / size } });
    s.vertexShader = 'varying vec3 vWp;varying vec3 vWn;\n' + s.vertexShader.replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
      vec4 wq=vec4(transformed,1.);vec3 wn=objectNormal;
      #ifdef USE_INSTANCING
        wq=instanceMatrix*wq;wn=mat3(instanceMatrix)*wn;
      #endif
      vWp=(modelMatrix*wq).xyz;vWn=normalize(mat3(modelMatrix)*wn);`);
    s.fragmentShader = `varying vec3 vWp;varying vec3 vWn;uniform float wS,time;${NOISE}\n` + s.fragmentShader
      .replace('#include <map_fragment>', `vec3 wA=abs(vWn);vec2 wuv=(wA.y>wA.x&&wA.y>wA.z?vWp.xz:(wA.x>wA.z?vWp.zy:vWp.xy))*wS;
        #ifdef USE_MAP
          diffuseColor*=texture2D(map,wuv);
        #endif
        diffuseColor.rgb*=1.+${dirt.toFixed(2)}*(fbm2(vWp*.6)-.5)*1.6-${dirt.toFixed(2)}*.5*smoothstep(.55,.9,n3(vWp*vec3(2.2,.35,2.2)));`)
      .replace('#include <normal_fragment_maps>', `
        #ifdef USE_NORMALMAP
          vec3 mN=texture2D(normalMap,wuv).xyz*2.-1.;mN.xy*=normalScale;vec3 tT=wA.y>wA.x&&wA.y>wA.z?vec3(1.,0.,0.):(wA.x>wA.z?vec3(0.,0.,sign(vWn.x)*-1.):vec3(sign(vWn.z),0.,0.)),tB=wA.y>wA.x&&wA.y>wA.z?vec3(0.,0.,-1.):vec3(0.,1.,0.);
          normal=normalize((viewMatrix*vec4(normalize(tT*mN.x+tB*mN.y+normalize(vWn)*mN.z),0.)).xyz)*(gl_FrontFacing?1.:-1.);
        #endif`);
    if (!s.fragmentShader.includes('getTangentFrame')) return;
  };
  m.customProgramCacheKey = () => 'w' + dirt;
}

/**
 * Ground: two real materials mixed by a pattern, without a visible repeat.
 * o: { a:[picture, bumps, metres], b:[…], mix: GLSL that sets float k (0 = a, 1 = b) from vec2 p (metres), wet: puddles 0..1 }
 */
export function ground(o) {
  const m = new T.MeshStandardMaterial({ roughness: .95, metalness: 0 }); const [a, b] = [o.a, o.b || o.a];
  const U = { tA: { value: tex(a[0]) }, tB: { value: tex(b[0]) }, nA: { value: tex(a[1], { linear: true }) }, nB: { value: tex(b[1], { linear: true }) }, sz: { value: new T.Vector2(1 / a[2], 1 / b[2]) }, wet: { value: o.wet || 0 }, cA: { value: new C(o.ca || '#ffffff') }, cB: { value: new C(o.cb || '#ffffff') } }; // (asked for here, so that the pictures start loading at once)
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, shared, U);
    s.vertexShader = 'varying vec3 vWp;\n' + s.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = `varying vec3 vWp;uniform sampler2D tA,tB,nA,nB;uniform vec2 sz;uniform float wet;uniform vec3 cA,cB;float gK,gW;${NOISE}
vec3 lay(sampler2D t,vec2 u){vec3 c=texture2D(t,u).rgb,d=texture2D(t,mat2(.8,-.6,.6,.8)*u*.21+.3).rgb;return c*(.62+.76*dot(d,vec3(.33))/max(.05,dot(textureLod(t,u,9.).rgb,vec3(.33)))*.5);}
` + s.fragmentShader.replace('#include <map_fragment>', `vec2 p=vWp.xz;float k=0.;float nz=fbm2(vec3(p*.13,3.)),nf=fbm2(vec3(p*.9,8.));${o.mix || ''}gK=clamp(k,0.,1.);
      vec3 gc=mix(lay(tA,p*sz.x)*cA,lay(tB,p*sz.y)*cB,gK);gc*=.82+.36*n3(vec3(p*.05,1.));gW=wet*smoothstep(.60,.66,fbm2(vec3(p*.22,5.)))*(1.-gK*.8);gc*=1.-.55*gW;diffuseColor.rgb=gc;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.05,gW);')
      .replace('#include <normal_fragment_maps>', `vec3 gn=mix(texture2D(nA,vWp.xz*sz.x).xyz,texture2D(nB,vWp.xz*sz.y).xyz,gK)*2.-1.;gn.xy*=1.-gW;normal=normalize((viewMatrix*vec4(normalize(vec3(gn.x,gn.z*1.1,-gn.y)),0.)).xyz);`);
  };
  m.customProgramCacheKey = () => 'g' + (o.mix || ''); return m;
}

// ---- water ----------------------------------------------------------------------------------
/** A level piece of water. o: { w, d (size), y, sky: result of outdoors(), deep, shallow, rough (waves), flow:[x,z], scale } It mirrors what lies in layer 0. */
export function water(scene, o) {
  const rt = new T.WebGLRenderTarget(512, 320, { type: T.HalfFloatType, samples: 0, generateMipmaps: false }), cam = new T.PerspectiveCamera(), TM = new T.Matrix4();
  const U = { ...shared, nm: { value: tex('water_n', { linear: true }) }, sk: { value: tex('sky_' + o.name, { linear: true, nomip: true, wrapS: T.RepeatWrapping, clamp: true }) }, turn: { value: o.turn || 0 }, mir: { value: rt.texture }, TM: { value: TM }, useM: { value: 0 }, sun: { value: o.sky.dir }, sc: { value: o.sky.sun.color.clone().multiplyScalar(o.glint ?? 1) }, deep: { value: new C(o.deep || '#0d3b3f') }, shal: { value: new C(o.shallow || '#2f7f78') }, hz: { value: o.sky.hz }, fogD: { value: scene.fog.density }, k: { value: K * (o.k ?? 1) }, flow: { value: new T.Vector2(...(o.flow || [.02, .03])) }, sz: { value: 1 / (o.scale || 7) }, ro: { value: o.rough ?? .6 }, wave: { value: o.wave || 0 } };
  const g = new T.PlaneGeometry(o.w, o.d, o.wave ? Math.round(o.w / 1.6) : 1, o.wave ? Math.round(o.d / 1.6) : 1); g.rotateX(-Math.PI / 2);
  const m = new T.Mesh(g, new T.ShaderMaterial({
    uniforms: U,
    vertexShader: `varying vec3 vW;varying vec4 vM;varying float vH;uniform mat4 TM;uniform float time,wave;
float wv(vec2 p){return sin(p.x*.31+time*.9)*.5+sin(p.y*.42-time*1.1+p.x*.13)*.35+sin((p.x+p.y)*.73+time*1.7)*.15;}
void main(){vec4 w=modelMatrix*vec4(position,1.);vH=0.;if(wave>0.){vH=wv(w.xz);w.y+=vH*wave;}vW=w.xyz;vM=TM*vec4(w.x,${(o.y || 0).toFixed(3)},w.z,1.);gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `varying vec3 vW;varying vec4 vM;varying float vH;uniform sampler2D nm,sk,mir;uniform float turn,time,useM,fogD,k,sz,ro,wave;uniform vec3 sun,sc,deep,shal,hz;uniform vec2 flow;
vec3 sky(vec3 n){float e=asin(clamp(n.y,0.,1.))/1.5707963,u=atan(n.z,n.x)/6.2831853+.5-turn;return pow(textureLod(sk,vec2(u,clamp(e,.01,.99)),0.).rgb,vec3(2.4))*6.*k;}
void main(){vec3 V=cameraPosition-vW;float D=length(V);V/=D;vec2 p=vW.xz*sz;float t=time;
vec3 a=texture2D(nm,p+flow*t).xyz+texture2D(nm,p*1.9-flow.yx*t*1.4+.4).xyz*.8+texture2D(nm,p*.31+flow*t*.4).xyz*1.1-1.45;
float far=1./(1.+D*.012);vec3 N=normalize(vec3(a.x*ro*far,1.,a.y*ro*far));
float F=.02+.98*pow(1.-clamp(dot(N,V),0.,1.),5.);vec3 L=reflect(-V,N);L.y=abs(L.y)+.02;vec3 r=sky(normalize(L));
if(useM>.5){vec2 q=vM.xy/vM.w;q+=N.xz*vec2(.05,.09)*(1.+4./D);vec4 m=texture2D(mir,q);vec4 m2=texture2D(mir,q+vec2(0.,.012));m=(m+m2)*.5;r=mix(r,m.rgb,clamp(m.a,0.,1.));}
vec3 c=mix(deep,shal,clamp(.35+.5*vH*step(.001,wave)+a.x*.5,0.,1.));c*=.55+.6*max(sun.y,.15);c=mix(c,r,clamp(F*1.15+.05,0.,1.));
vec3 H=normalize(V+sun);c+=sc*(pow(max(dot(N,H),0.),420.)*3.2+pow(max(dot(N,H),0.),60.)*.05)*far;
float f=1.-exp(-fogD*fogD*D*D);gl_FragColor=vec4(mix(c,hz,f),1.);}`,
  }));
  m.position.y = o.y || 0; m.receiveShadow = false; m.name = 'water'; scene.add(m);
  // the mirror picture: the scene seen from below the water, small, every second frame
  const plane = new T.Plane(), n4 = new T.Vector4(), q4 = new T.Vector4(); let odd = 0; const clear = new C(0, 0, 0);
  const hide = o.hide || [];
  m.userData.mirror = camera => {
    U.useM.value = view.mirror && o.mirror !== false ? 1 : 0; if (!U.useM.value || (odd++ & 1)) return; const y = o.y || 0;
    cam.copy(camera); cam.layers.set(0); cam.position.set(camera.position.x, 2 * y - camera.position.y, camera.position.z); const e = camera.matrixWorld.elements, d = new V3(-e[8], e[9], -e[10]), up = new V3(e[4], -e[5], e[6]);
    cam.up.copy(up).negate(); cam.lookAt(cam.position.clone().add(d)); cam.updateMatrixWorld(); cam.projectionMatrix.copy(camera.projectionMatrix);
    // everything below the surface is cut away
    plane.set(new V3(0, 1, 0), -y + .02); plane.applyMatrix4(cam.matrixWorldInverse); n4.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); const P = cam.projectionMatrix.elements; q4.set((Math.sign(n4.x) + P[8]) / P[0], (Math.sign(n4.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); n4.multiplyScalar(2 / n4.dot(q4)); P[2] = n4.x; P[6] = n4.y; P[10] = n4.z + 1; P[14] = n4.w;
    TM.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    m.visible = false; const was = hide.map(h => h.visible); hide.forEach(h => { h.visible = false; }); const auto = R.shadowMap.needsUpdate; R.setRenderTarget(rt); R.getClearColor(clear); const al = R.getClearAlpha(); R.setClearColor(0, 0); R.clear(true, true, false); const sky = scene.getObjectByName('sky'); sky.visible = false; const fog = scene.fog; R.render(scene, cam); scene.fog = fog; sky.visible = true; R.setClearColor(clear, al); R.shadowMap.needsUpdate = false; if (auto) R.shadowMap.needsUpdate = false; hide.forEach((h, i) => { h.visible = was[i]; }); m.visible = true;
  };
  m.userData.dispose = () => rt.dispose(); return m;
}

// ---- many things in few drawings ----------------------------------------------------------------
/** Collects simple shapes and joins those with the same material into one mesh. */
export class Batch {
  constructor() { this.g = new Map(); }
  add(geo, material, x = 0, y = 0, z = 0, o = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k) && !(k === 'color' && material.vertexColors)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    const m = new T.Matrix4().compose(new V3(x, y, z), o.q || new T.Quaternion().setFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0)), new V3(o.sx ?? o.s ?? 1, o.sy ?? o.s ?? 1, o.sz ?? o.s ?? 1)); g.applyMatrix4(m);
    if (!this.g.has(material)) this.g.set(material, []); this.g.get(material).push(g); return this;
  }
  box(w, h, d, material, x, y, z, o) { return this.add(new T.BoxGeometry(w, h, d), material, x, y, z, o); }
  /** a bar from one point to another */
  bar(a, b, t, material, round = 0) { const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), l = d.length(), q = new T.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize()), c = A.add(B).multiplyScalar(.5); return this.add(round ? new T.CylinderGeometry(t / 2, t / 2, l, round, 1) : new T.BoxGeometry(t, l, t), material, c.x, c.y, c.z, { q }); }
  /** lattice girder between two points: four long bars and zigzag braces */
  lattice(a, b, w, n, t, material, h = w) {
    const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A).normalize(), s = Math.abs(d.y) > .9 ? new V3(1, 0, 0) : new V3(0, 1, 0).cross(d).normalize(), u = d.clone().cross(s).normalize(); if (Math.abs(d.y) <= .9 && u.y < 0) u.negate();
    const P = (i, j) => A.clone().lerp(B, i / n).addScaledVector(s, (j === 0 || j === 3 ? -1 : 1) * w / 2).addScaledVector(u, (j < 2 ? -1 : 1) * h / 2), v = p => [p.x, p.y, p.z];
    for (let j = 0; j < 4; j++) this.bar(v(P(0, j)), v(P(n, j)), t, material); for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const k = (j + 1) % 4; this.bar(v(P(i, j)), v(P(i + 1, k)), t * .55, material); this.bar(v(P(i, j)), v(P(i, k)), t * .5, material); } return this;
  }
  into(parent, o = {}) { const out = []; for (const [m, L] of this.g) { const x = new T.Mesh(mergeGeometries(L), m); x.castShadow = o.cast !== false; x.receiveShadow = o.receive !== false; parent.add(x); out.push(x); L.forEach(g => g.dispose()); } this.g.clear(); return out; }
}

/** a soft dark patch where something touches the ground */
const spot = (() => { let t; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d'), im = g.createImageData(128, 64); for (let y = 0; y < 64; y++) for (let x = 0; x < 128; x++) { const dx = Math.max(0, Math.abs(x - 63.5) - 40) / 23, dy = Math.max(0, Math.abs(y - 31.5) - 12) / 19, d = Math.min(1, Math.hypot(dx, dy)); im.data[(y * 128 + x) * 4 + 3] = 255 * Math.pow(1 - smooth(d), 1.4); } g.putImageData(im, 0, 0); return t = new T.CanvasTexture(c); }; })();
export function shade(w, d, k = .75) { const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ map: spot(), transparent: true, opacity: k, depthWrite: false, color: 0, polygonOffset: true, polygonOffsetFactor: -2 })); m.rotation.x = -Math.PI / 2; m.position.y = .015; m.renderOrder = 1; return m; }
/** throw away what a scene keeps in memory (shared materials and models stay) */
export function clearScene(s) { s.traverse(o => { if (o.userData.keep) return; o.userData.dispose?.(); if (o.isInstancedMesh) o.dispose(); if (o.isMesh || o.isPoints) { if (!o.geometry?.userData.keep) o.geometry?.dispose?.(); for (const m of [].concat(o.material || [])) if (!m.userData.keep) m.dispose?.(); } if (o.isLight) o.shadow?.dispose?.(); }); s.clear(); }
