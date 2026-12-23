// Ground you can stand on: hills, craters, rocks and footprints. Units: metres.
import * as T from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { NOISE, shared } from './gl.js';
const V3 = T.Vector3;
/** smooth repeatable noise, 0..1 */
export function makeNoise(seed = 1) {
  const p = new Float32Array(65536); let s = seed * 9301 + 49297; for (let i = 0; i < 65536; i++) { s = (s * 1664525 + 1013904223) >>> 0; p[i] = s / 4294967296; }
  const h = (x, y) => p[((x & 255) << 8) | (y & 255)], f = t => t * t * t * (t * (t * 6 - 15) + 10);
  const n = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), u = f(x - X), v = f(y - Y), a = h(X, Y), b = h(X + 1, Y), c = h(X, Y + 1), d = h(X + 1, Y + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  n.fbm = (x, y, o = 4) => { let a = .5, r = 0, w = 0; for (let i = 0; i < o; i++) { r += n(x, y) * a; w += a; x = x * 2.03 + 17.1; y = y * 2.03 - 9.7; a *= .5; } return r / w; };
  n.ridge = (x, y, o = 4) => { let a = .5, r = 0, w = 0; for (let i = 0; i < o; i++) { const q = 1 - Math.abs(n(x, y) * 2 - 1); r += q * q * a; w += a; x = x * 2.1 + 5.3; y = y * 2.1 + 31.7; a *= .5; } return r / w; };
  let q = seed * 77 + 5; n.rnd = () => { q = (q * 1664525 + 1013904223) >>> 0; return q / 4294967296; }; return n;
}
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export class Land {
  /** o: seed, km (radius of the world), hills, far (mountains), crater (0..1), rocks, c1/c2/c3 colours, patch, flat (level circle), detail, wet … */
  constructor(o) {
    this.o = o = { seed: 3, km: 1737, hills: 1.4, far: 26, crater: .6, rocks: 1, c1: '#5c5a57', c2: '#8f8c87', c3: '#a9a6a0', patch: .3, flat: 11, detail: 1, big: 0, gloss: 0, ...o }; const n = this.n = makeNoise(o.seed); this.group = new T.Group(); this.cr = [];
    const N = Math.round(o.crater * 150); for (let i = 0; i < N; i++) { const a = n.rnd() * 6.283, d = 9 + Math.pow(n.rnd(), 1.5) * 330, r = Math.min(d * .42, 1.1 + Math.pow(n.rnd(), 3.2) * 34 * (.4 + d / 260)); if (d - r * 1.5 < o.flat) continue; this.cr.push([Math.cos(a) * d, Math.sin(a) * d, r, .7 + n.rnd() * .5]); } for (const c of o.craters || []) this.cr.push(c); this.fl = []; this.fl = (o.clear || []).map(([x, z, r]) => [x, z, r, this.height(x, z)]);
    this.build(); if (o.rocks) this.scatter();
  }
  height(x, z) {
    const o = this.o, n = this.n, r = Math.hypot(x, z), k = sm(o.flat * .5, o.flat * 3, r); let h = (n.fbm(x / 34 + 3, z / 34, 4) - .5) * o.hills * 2.4 * (.12 + .88 * k) + (n.fbm(x / 5.2, z / 5.2 + 7, 3) - .5) * .26 * o.detail * (.25 + .75 * k);
    if (o.far) h += o.far * sm(150, 760, r) * Math.pow(n.ridge(x / 420 + 9, z / 420 + 2, 5), o.peak || 1.6) * (o.dir ? sm(-.35, .5, (x * o.dir[0] + z * o.dir[1]) / Math.max(r, 1)) * .95 + .05 : 1);
    if (o.dune) h += o.dune * (.5 + .5 * Math.sin(x * .16 + Math.sin(z * .05) * 2.4 + n(x / 22, z / 22) * 3)) * k;
    if (o.slab) { const q = (n.fbm(x / 3.1, z / 3.1 + 4, 2) - .5) * 5; h += (Math.round(q) + sm(.36, .5, Math.abs(q - Math.round(q))) * 0) * .075 * k; }
    if (o.crack) h += -o.crack * Math.pow(1 - Math.min(1, Math.abs(n.fbm(x / 21, z / 21, 2) - .5) * 26), 1.5) * k + o.crack * .8 * Math.pow(1 - Math.min(1, Math.abs(Math.abs(n.fbm(x / 21, z / 21, 2) - .5) - .055) * 26), 2) * k;
    for (const [cx, cz, R, d] of this.cr) { const dx = x - cx, dz = z - cz, q = Math.sqrt(dx * dx + dz * dz) / R; if (q > 2.3) continue; { const u = 1 - q * q; h += R * d * ((q < 1 ? -.21 * u * u * (1.5 - .5 * u) : 0) + .062 * Math.exp(-Math.pow((q - 1) / (q < 1 ? .28 : .42), 2)) * (1 - sm(1.6, 2.3, q))); } }
    if (o.lake) { const w = sm(o.lake[2] * 1.25, o.lake[2] * .8, Math.hypot((x - o.lake[0]) / (o.lake[3] || 1), z - o.lake[1]) + (n.fbm(x / 26, z / 26) - .5) * 26); h = h * (1 - w * .9) - 1.7 * w; }
    for (const [cx, cz, R, y] of this.fl) { const q = 1 - sm(R, R * 2.1, Math.hypot(x - cx, z - cz)); if (q) h = h * (1 - q * .93) + y * q * .93; }
    return h - r * r / (2000 * Math.max(o.km, 6));
  }
  build() {
    const o = this.o, S = 208, rs = [0]; let r = .3, d = .30; while (r < 1500) { rs.push(r); d = Math.max(.30, r * .034); r += d; } const p = [], ix = [], m = rs.length; for (let j = 0; j < m; j++) for (let i = 0; i <= S; i++) { const a = i / S * Math.PI * 2, x = Math.cos(a) * rs[j], z = Math.sin(a) * rs[j]; p.push(x, i === S ? p[(j * (S + 1)) * 3 + 1] : this.height(x, z), z); } for (let j = 0; j < m - 1; j++) for (let i = 0; i < S; i++) { const a = j * (S + 1) + i, b = a + S + 1; if (j) ix.push(a, a + 1, b); ix.push(b, a + 1, b + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); const N = g.attributes.normal; for (let j = 0; j < m; j++) { const a = j * (S + 1), b = a + S, v = new V3(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); }
    const C = c => new T.Color(c); this.u = { ...shared, c1: { value: C(o.c1) }, c2: { value: C(o.c2) }, c3: { value: C(o.c3) }, hz: { value: C(o.haze || '#000') }, hd: { value: o.hazeD || 0 }, sunD: { value: new V3(.4, .3, .4) }, glow: { value: C(o.glowC || '#ff5a10') }, gk: { value: o.glow || 0 }, crk: { value: new T.Vector4(0, 0, 0, 0) } };
    this.mesh = new T.Mesh(g, this.material(false)); this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.group.add(this.mesh);
  }
  material(rock) {
    const o = this.o, u = this.u, m = new T.MeshStandardMaterial({ color: '#fff', roughness: 1 - (o.gloss || 0) * .45, metalness: 0 }); m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u); s.vertexShader = 'varying vec3 vL,vLn;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${rock ? 'vL=(instanceMatrix*vec4(position,1.)).xyz;vLn=normalize(mat3(instanceMatrix)*normal);' : 'vL=position;vLn=normal;'}`);
      s.fragmentShader = `varying vec3 vL,vLn;uniform vec3 c1,c2,c3,hz,sunD,glow;uniform float hd,gk,time;uniform vec4 crk;vec3 emi;float wetK;${NOISE}
vec3 h32(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
vec3 pits(vec2 p,float L,float dens){vec2 q=p/L,b=floor(q-.5);vec3 t=vec3(0.);for(int i=0;i<4;i++){vec2 c=b+vec2(float(i&1),float(i>>1));vec3 h=h32(c+L*7.);if(h.z>dens)continue;vec2 w=q-(c+.5+(h.xy-.5)*.7);float R=.10+.30*h.x*h.y;float s=length(w)/R;if(s<1.9){float e=(s-1.)/.30,k=(s<1.?3.2*s*(1.-s*s):0.)-e*exp(-e*e)*1.15;t.xy+=normalize(w+1e-5)*k*(.55+.45*h.x);t.z+=s<1.?-(1.-s*s)*(1.-s*s):.30*exp(-e*e);}}return t;}
\n` + s.fragmentShader.replace('#include <color_fragment>', `emi=vec3(0.);wetK=0.;vec3 P=vL;float fw=sqrt(length(dFdx(P))*length(dFdy(P)))*.8+1e-4,far=length(P.xz);
#define F(L) (1.-smoothstep(L*.12,L*.55,fw))
vec3 Q=${rock ? 'P*1.7+7.' : `vec3(P.xz+vec2(${(o.seed * 37.7 % 419).toFixed(1)},${(o.seed * 91.3 % 383).toFixed(1)}),0.)`};float a=n3(Q/61.+2.),b=n3(Q/17.+5.),c=mix(.5,n3(Q/4.3+1.),F(4.3)),d=mix(.5,n3(Q/1.1+8.),F(1.1)),e=mix(.5,n3(Q/.27),F(.27)),f=mix(.5,n3(Q/.07),F(.07));
float t=a*.34+b*.28+c*.22+d*.16;vec3 col=mix(c1,c2,smoothstep(.30,.70,t));col=mix(col,c3,smoothstep(.56,.70,n3(Q/37.+21.)*.6+b*.4)*${(o.patch).toFixed(2)});col*=.92+.16*(c-.5)+.16*(e-.5)+.16*(d-.5)+.20*(f-.5);
vec3 pt=vec3(0.);${!rock && o.crater > 0 ? `float dn=${Math.min(1, .35 + o.crater * .6).toFixed(2)};pt=pits(P.xz,5.7,dn)*F(2.6)*.8+pits(P.xz+31.,1.9,dn)*F(.9)*.75+pits(P.xz+77.,.62,dn)*F(.3)*.6;pt*=mix(1.,.35,smoothstep(90.,420.,far));col*=1.+pt.z*.10;` : ''}
${o.fx || ''}
diffuseColor.rgb=col;`)
        .replace('#include <normal_fragment_maps>', `{vec3 g=vec3(0.);
#define G(L,S,A) if(fw<L*.4){vec3 q=${rock ? 'P' : 'vec3(P.xz,0.)'}/(L)+S;float o0=n3(q);g+=(vec3(n3(q+vec3(.35,0.,0.)),n3(q+vec3(0.,.35,0.)),${rock ? 'n3(q+vec3(0.,0.,.35))' : 'o0'})-o0)*A*(1.-smoothstep(L*.12,L*.4,fw));}
G(1.6,3.,.34*${(+o.detail).toFixed(2)})G(.42,7.,.40*${(+o.detail).toFixed(2)})G(.11,1.,.46*${(+o.detail).toFixed(2)})G(.034,5.,.44*${(+o.detail).toFixed(2)})
vec3 gw=${rock ? 'g' : 'vec3(g.x+pt.x*.40,0.,g.y+pt.y*.40)'};${o.bump || ''}normal=normalize(normal-(viewMatrix*vec4(gw*(1.-.6*wetK),0.)).xyz);}`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.12,wetK);')
        .replace('#include <opaque_fragment>', `outgoingLight+=emi;${o.haze ? 'float hf=1.-exp(-pow(length(vViewPosition)*hd,1.3));outgoingLight=mix(outgoingLight,hz,hf);' : ''}\n#include <opaque_fragment>`);
    }; m.customProgramCacheKey = () => 'land' + (rock ? 'r' : 'g') + (o.id || '') + o.seed + (o.fx || '').length + (o.bump || '').length + !!o.haze + o.detail + (o.crater > 0) + o.patch + o.crater; return m;
  }
  scatter() {
    const o = this.o, n = this.n, D = new T.Object3D(), geo = [0, 1, 2].map(k => { let g = new T.IcosahedronGeometry(1, 3); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g); const p = g.attributes.position, v = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); let r = .72 + .55 * n.fbm(v.x * 1.1 + k * 9 + 3, v.y * 1.1 + v.z * 1.3 + 5, 3) + .16 * n(v.x * 3.1 + 9, v.z * 3.1 + v.y * 2); const q = o.slabRock ? .34 : .74; for (const c of [[.6, .5, .62], [-.8, .3, .5], [.1, .85, -.5], [.3, -.2, -.93]]) { const e = v.x * c[0] + v.y * c[1] + v.z * c[2]; if (e * r > .62) r = .62 / e; } p.setXYZ(i, v.x * r * 1.12, v.y * r * q, v.z * r); } g.computeVertexNormals(); return g; });
    const mat = this.material(true); this.rockAt = []; const cnt = Math.round(150 * o.rocks); for (const g of geo) {
      const M = new T.InstancedMesh(g, mat, cnt); let k = 0; for (let i = 0; i < cnt; i++) { const a = n.rnd() * 6.283, d = 3.4 + Math.pow(n.rnd(), 1.8) * 170, s = Math.min(.055 + Math.pow(n.rnd(), 5) * (1.3 + d * .012) * (o.rockS || 1), d * .16), x = Math.cos(a) * d, z = Math.sin(a) * d; if (d < o.flat + 1 && s > .16 || this.fl.some(f => Math.hypot(x - f[0], z - f[1]) < f[2] + s)) continue; const y = this.height(x, z); if (o.lake && y < -1.1) continue; D.position.set(x, y + s * .22, z); D.rotation.set((n.rnd() - .5) * .7, n.rnd() * 6.28, (n.rnd() - .5) * .7); D.scale.set(s * (.8 + n.rnd() * .5), s * (.7 + n.rnd() * .5), s * (.8 + n.rnd() * .5)); D.updateMatrix(); M.setMatrixAt(k, D.matrix); if (s > .10) this.rockAt.push({ M, k, x, y, z, s }); k++; } M.count = k; M.castShadow = M.receiveShadow = true; M.frustumCulled = false; this.group.add(M);
    }
  }
  /** where a finger touches the ground */
  pick(ray, out = new V3()) { const o = ray.origin, d = ray.direction; let t = 0, dt = .5; for (let i = 0; i < 260; i++) { const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t, h = y - this.height(x, z); if (h < .02) return out.set(x, y - h, z); dt = Math.max(.05, Math.min(6, h * .5)); t += dt; if (t > 420) break; } return null; }
  normal(x, z, out = new V3()) { const e = .25, h = this.height(x, z); return out.set(h - this.height(x + e, z), e, h - this.height(x, z + e)).normalize(); }
}
/** a boot print as real relief: slopes in red and green, depth in blue. The Sun lights its edges, so it looks pressed in */
function printTex() {
  const W = 128, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }), sole = () => { g.beginPath(); g.moveTo(40, 228); g.bezierCurveTo(22, 200, 38, 160, 31, 114); g.bezierCurveTo(19, 60, 34, 20, 66, 20); g.bezierCurveTo(102, 20, 113, 64, 102, 116); g.bezierCurveTo(94, 156, 108, 200, 90, 228); g.bezierCurveTo(76, 242, 54, 242, 40, 228); g.closePath(); };
  g.fillStyle = 'rgb(128,128,128)'; g.fillRect(0, 0, W, H); g.filter = 'blur(4px)'; g.lineWidth = 13; g.strokeStyle = 'rgb(186,186,186)'; sole(); g.stroke(); g.filter = 'blur(1.4px)'; g.fillStyle = 'rgb(48,48,48)'; sole(); g.fill(); g.save(); sole(); g.clip(); g.filter = 'blur(1px)'; g.fillStyle = 'rgb(112,112,112)'; for (let y = 27; y < 236; y += 17) g.fillRect(0, y, W, 7); g.restore(); g.filter = 'none';
  const d = g.getImageData(0, 0, W, H), s = d.data, h = new Float32Array(W * H); for (let i = 0; i < W * H; i++) h[i] = s[i * 4] / 255 + (Math.random() - .5) * .012; const at = (x, y) => h[Math.max(0, Math.min(H - 1, y)) * W + Math.max(0, Math.min(W - 1, x))], q = v => Math.max(0, Math.min(255, 127.5 + v * 255 / 5)); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; s[i] = q((at(x + 1, y) - at(x - 1, y)) * 8); s[i + 1] = q((at(x, y - 1) - at(x, y + 1)) * 8); s[i + 2] = h[y * W + x] * 255; s[i + 3] = 255; } g.putImageData(d, 0, 0); const t = new T.CanvasTexture(c); t.anisotropy = 8; return t;
}
/** boot prints pressed into the dust: they lighten and darken the ground that is already there */
export class Prints {
  constructor(land, max = 220, o = {}) {
    this.land = land; this.max = max; this.i = 0; const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, blending: T.CustomBlending, blendSrc: T.DstColorFactor, blendDst: T.SrcColorFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, uniforms: { map: { value: printTex() }, sunD: land.u.sunD, k: { value: Math.min(1, (o.k ?? .5) * 1.8) } },
      vertexShader: 'varying vec2 vU;varying vec3 vT,vF,vN;void main(){vU=uv;mat3 m=mat3(instanceMatrix);vT=normalize(m*vec3(1.,0.,0.));vF=normalize(m*vec3(0.,0.,-1.));vN=normalize(m*vec3(0.,1.,0.));gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 vU;varying vec3 vT,vF,vN;uniform sampler2D map;uniform vec3 sunD;uniform float k;void main(){vec4 t=texture2D(map,vU);vec2 g=(t.xy-.5)*5.;vec3 S=normalize(sunD),N=normalize(vN-vT*g.x-vF*g.y);float l=(max(dot(N,S),0.)+.10)/(max(dot(vN,S),0.)+.10)*(1.+(t.z-.5)*.75);gl_FragColor=vec4(vec3(mix(1.,clamp(l,.10,2.3),k)*.5),1.);}' });
    this.mat = m; this.mesh = new T.InstancedMesh(new T.PlaneGeometry(.21, .42).rotateX(-Math.PI / 2), m, max); this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.renderOrder = 1; land.group.add(this.mesh); this.D = new T.Object3D();
  }
  add(x, z, yaw) { const L = this.land, y = L.height(x, z), D = this.D; D.position.set(x, y + .012, z); D.up.copy(L.normal(x, z)); const f = new V3(Math.sin(yaw), 0, Math.cos(yaw)), r = new V3().crossVectors(D.up, f).normalize(); f.crossVectors(r, D.up); D.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(r.negate(), D.up, f.negate())); D.updateMatrix(); this.mesh.setMatrixAt(this.i, D.matrix); this.i = (this.i + 1) % this.max; this.mesh.count = Math.max(this.mesh.count, this.i || this.max); this.mesh.instanceMatrix.needsUpdate = true; }
}
