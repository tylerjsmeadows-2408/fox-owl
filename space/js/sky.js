// The background: real stars, the Milky Way, asteroid belts and a comet.
import * as T from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { tex, NOISE, shared, url, view } from './gl.js';
import { OBL } from './data.js';
const D = Math.PI / 180;

const bvCol = bv => { // star colour from its B-V index
  const t = 4600 * (1 / (.92 * bv + 1.7) + 1 / (.92 * bv + .62)), k = Math.max(0, Math.min(1, (t - 3200) / 8000));
  return [k < .4 ? 1 : 1 - (k - .4) * .55, .72 + .3 * Math.sin(Math.min(1, k * 1.25) * 1.57), .48 + .62 * Math.min(1, k * 1.5)];
};
export function makeStars() {
  const g = new T.Group(); g.name = 'stars';
  const mat = new T.ShaderMaterial({
    uniforms: { ...shared, px: { value: 1 }, k: { value: 1 } }, transparent: true, depthWrite: false, depthTest: true, blending: T.AdditiveBlending,
    vertexShader: `attribute vec3 col;attribute vec2 s;varying vec3 vC;uniform float px,time,k;void main(){vec4 m=viewMatrix*vec4(mat3(modelMatrix)*position,0.);gl_Position=projectionMatrix*vec4(m.xyz,1.);gl_Position.z=gl_Position.w*.99999;float tw=1.+.22*sin(time*(1.3+s.y*3.)+s.y*40.);gl_PointSize=max(s.x*px,1.6);vC=col*tw*min(1.,s.x*px/1.6)*k;}`,
    fragmentShader: `varying vec3 vC;void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;float a=exp(-r*5.5)*1.25+exp(-r*22.)*1.8;gl_FragColor=vec4(vC*a,1.);}`,
  });
  mat.onBeforeRender = () => { mat.uniforms.px.value = view.h / 1000; };
  fetch(url('tex/stars.json')).then(r => r.json()).then(list => {
    const p = [], c = [], s = [], extra = 5200;
    for (const [lon, lat, mag, bv] of list) {
      const a = lon * D, d = lat * D; p.push(Math.cos(d) * Math.cos(a), Math.sin(d), -Math.cos(d) * Math.sin(a));
      const b = Math.pow(10, -.4 * (mag - 1.2)), C = bvCol(bv), k = Math.min(3.2, .34 + b * 1.4); c.push(C[0] * k, C[1] * k, C[2] * k); s.push(Math.min(11, 2.1 + 5.2 * Math.pow(b, .42)), Math.random());
    }
    for (let i = 0; i < extra; i++) { // faint filler, denser along the Milky Way
      const v = new T.Vector3().randomDirection(); if (i % 2) { v.y *= .16; v.normalize(); v.applyMatrix4(gal); }
      const C = bvCol(Math.random() * 1.2), k = .08 + Math.random() * .2; p.push(v.x, v.y, v.z); c.push(C[0] * k, C[1] * k, C[2] * k); s.push(1.5 + Math.random() * .9, Math.random());
    }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(p, 3)); geo.setAttribute('col', new T.Float32BufferAttribute(c, 3)); geo.setAttribute('s', new T.Float32BufferAttribute(s, 2));
    const o = new T.Points(geo, mat); o.frustumCulled = false; o.renderOrder = -5; g.add(o);
  }).catch(() => {});
  const mw = new T.Mesh(new T.SphereGeometry(1, 48, 32), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, uniforms: { ...shared, map: { value: tex('milky') }, k: mat.uniforms.k },
    vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 m=viewMatrix*vec4(mat3(modelMatrix)*position,0.);gl_Position=projectionMatrix*vec4(m.xyz,1.);gl_Position.z=gl_Position.w*.99999;}',
    fragmentShader: `varying vec3 vD;uniform sampler2D map;uniform float k;${NOISE}
void main(){vec3 d=normalize(vD);float ra=atan(-d.z,d.x);float u=fract(.249-ra/6.2831853);float v=.5+asin(clamp(d.y,-1.,1.))/3.14159265;
vec3 c=textureLod(map,vec2(u,v),0.).rgb;c=mix(vec3(dot(c,vec3(.3,.5,.2))),c,.62);c=pow(c,vec3(1.2))*1.75*vec3(1.05,.95,.92);vec3 neb=vec3(.10,.05,.16)*pow(fbm3(d*3.1+4.),3.)+vec3(.02,.05,.11)*pow(fbm3(d*2.3+17.),3.);
gl_FragColor=vec4((c*.70+neb*vec3(.13,.13,.12)+vec3(.0012,.0016,.0030))*k,1.);}`,
  }));
  mw.frustumCulled = false; mw.renderOrder = -10; g.add(mw);
  g.rotation.x = -OBL; // the sky map uses Earth's equator; the scene uses the planets' plane
  g.userData.k = mat.uniforms.k;
  return g;
}
// galactic plane in equatorial axes
const gal = (() => { const n = new T.Vector3(Math.cos(27.13 * D) * Math.cos(192.86 * D), Math.sin(27.13 * D), -Math.cos(27.13 * D) * Math.sin(192.86 * D)); const x = new T.Vector3(0, 1, 0).cross(n).normalize(), z = x.clone().cross(n); return new T.Matrix4().makeBasis(x, n, z); })();

/** thousands of tumbling rocks */
export function makeBelt(r0, r1, count, size, o = {}) {
  const g = new T.Group();
  let base = new T.IcosahedronGeometry(1, 1); base.deleteAttribute('uv'); base.deleteAttribute('normal'); base = mergeVertices(base); const p = base.attributes.position, seen = new Map();
  for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(3)).join(); if (!seen.has(k)) seen.set(k, .72 + Math.random() * .5); const f = seen.get(k); p.setXYZ(i, p.getX(i) * f * 1.15, p.getY(i) * f * .8, p.getZ(i) * f); }
  base.computeVertexNormals();
  const geo = new T.InstancedBufferGeometry(); geo.index = base.index; geo.setAttribute('position', base.attributes.position); geo.setAttribute('normal', base.attributes.normal);
  const a = new Float32Array(count * 4), b = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const t = (Math.random() + Math.random()) / 2; a.set([r0 + (r1 - r0) * t, Math.random() * 6.283, (Math.random() - .5) * 2 * (o.thick ?? .9) * (Math.random() * .7 + .3), size * (.35 + Math.pow(Math.random(), 4) * 2.6)], i * 4);
    b.set([Math.random() * 6.28, Math.random() * 6.28, (Math.random() - .5) * 1.6, Math.random()], i * 4);
  }
  geo.setAttribute('a', new T.InstancedBufferAttribute(a, 4)); geo.setAttribute('b', new T.InstancedBufferAttribute(b, 4)); geo.instanceCount = count;
  const rot = 'float an=a.y+time*w0*pow(r0/a.x,1.5);vec3 c=vec3(cos(an)*a.x,a.z*sin(an*1.+b.x),-sin(an)*a.x)*ks;';
  const u = { ...shared, r0: { value: r0 }, w0: { value: o.w ?? .02 }, sunPos: { value: new T.Vector3() }, px: { value: 1 }, ks: { value: 1 }, dim: { value: 1 } };
  const m = new T.ShaderMaterial({
    uniforms: u,
    vertexShader: `attribute vec4 a,b;uniform float time,r0,w0,ks;varying vec3 vN,vW,vL;varying float vA;void main(){${rot}vL=position*3.+b.xyz*9.;float s=b.y+time*b.z;float C=cos(s),S=sin(s);mat3 R=mat3(C,0.,-S,0.,1.,0.,S,0.,C)*mat3(1.,0.,0.,0.,cos(b.x),sin(b.x),0.,-sin(b.x),cos(b.x));vec3 p=R*(position*a.w)+c;vN=mat3(modelMatrix)*(R*normal);vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vA=b.w;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `varying vec3 vN,vW,vL;varying float vA;uniform float dim;${NOISE}void main(){vec3 N=normalize(normalize(vN)+(vec3(n3(vL),n3(vL+9.),n3(vL+21.))+vec3(n3(vL*2.7),n3(vL*2.7+9.),n3(vL*2.7+21.))*.6-.8)*.9),L=normalize(-vW);vec3 c=mix(vec3(.36,.32,.28),vec3(.52,.44,.36),vA)*(.35+.6*vA);gl_FragColor=vec4(c*(max(dot(N,L),0.)*1.9+.05)*dim,1.);}`,
  });
  const o1 = new T.Mesh(geo, m); o1.frustumCulled = false; g.add(o1);
  if (o.dust) {
    const pg = new T.BufferGeometry(), A = new Float32Array(o.dust * 4), P = new Float32Array(o.dust * 3), B = new Float32Array(o.dust * 4);
    for (let i = 0; i < o.dust; i++) { const t = (Math.random() + Math.random()) / 2; A.set([r0 - .6 + (r1 - r0 + 1.2) * t, Math.random() * 6.283, (Math.random() - .5) * 2 * (o.thick ?? .9), Math.random()], i * 4); B[i * 4] = Math.random() * 6.28; }
    pg.setAttribute('position', new T.BufferAttribute(P, 3)); pg.setAttribute('a', new T.BufferAttribute(A, 4)); pg.setAttribute('b', new T.BufferAttribute(B, 4));
    const pm = new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: `attribute vec4 a,b;uniform float time,r0,w0,px,ks;varying float vA;void main(){${rot}vec4 m=modelViewMatrix*vec4(c,1.);gl_Position=projectionMatrix*m;float s=px*(1.+a.w*1.6)*60./-m.z;gl_PointSize=clamp(s,1.3,5.);vA=min(1.,s/1.3)*(.25+a.w*.6);}`, fragmentShader: 'varying float vA;uniform float dim;void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;gl_FragColor=vec4(' + (o.dustCol || 'vec3(.62,.52,.42)') + '*vA*(1.-r)*.55*dim,1.);}' });
    pm.onBeforeRender = () => { u.px.value = view.h / 1000; };
    const pts = new T.Points(pg, pm); pts.frustumCulled = false; g.add(pts);
  }
  g.userData = { u };
  return g;
}

/** a comet: its tails always point away from the Sun */
export class Comet {
  constructor() {
    this.group = new T.Group(); this.M = 2.2; this.pos = new T.Vector3();
    const g = new T.PlaneGeometry(1, 1, 40, 1); g.translate(.5, 0, 0);
    const mk = (col, w, bend, seed) => {
      const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { ...shared, away: { value: new T.Vector3() }, back: { value: new T.Vector3() }, len: { value: 1 }, k: { value: 1 }, col: { value: new T.Color(col) }, w: { value: w }, bend: { value: bend }, sd: { value: seed } },
        vertexShader: `uniform vec3 away,back;uniform float len,w,bend;varying vec2 vUv;void main(){vUv=vec2(position.x,position.y+.5);float x=position.x*len;vec3 c=(modelMatrix*vec4(0.,0.,0.,1.)).xyz+away*x+back*bend*x*position.x;vec3 V=normalize(cameraPosition-c);vec3 s=normalize(cross(away,V));c+=s*position.y*(.22+x*w);gl_Position=projectionMatrix*viewMatrix*vec4(c,1.);}`,
        fragmentShader: `varying vec2 vUv;uniform vec3 col;uniform float k,sd,time;${NOISE}
void main(){float y=vUv.y*2.-1.;float s=n3(vec3(vUv.x*5.-time*.7,y*4.+sd,sd))*.6+n3(vec3(vUv.x*12.-time*1.5,y*11.,sd+3.))*.4;float a=exp(-y*y*4.5)*pow(1.-vUv.x,1.7)*(.35+s)*smoothstep(0.,.02,vUv.x);gl_FragColor=vec4(col*a*k,1.);}` });
      const o = new T.Mesh(g, m); o.frustumCulled = false; this.group.add(o); return m;
    };
    this.ion = mk('#5ea8ff', .055, .0, 2); this.dust = mk('#ffe2b0', .16, .55, 7);
    this.head = new T.Sprite(new T.SpriteMaterial({ map: glowTex(), color: new T.Color(1.1, 1.5, 1.6), blending: T.AdditiveBlending, depthWrite: false, transparent: true })); this.head.scale.setScalar(1.5); this.group.add(this.head);
    this.core = new T.Mesh(new T.IcosahedronGeometry(.10, 2), new T.MeshBasicMaterial({ color: 0xffffff })); this.group.add(this.core);
    this.def = { id: 'comet', r: .3 }; this.r = .3; this.detail = () => {};
  }
  update(dt, k = 1) {
    this.M += dt * .028 * k; const e = .84, a = 62; let E = this.M % 6.2831853; for (let i = 0; i < 7; i++) E -= (E - e * Math.sin(E) - this.M % 6.2831853) / (1 - e * Math.cos(E));
    const x = a * (Math.cos(E) - e), y = a * Math.sqrt(1 - e * e) * Math.sin(E), prev = this.pos.clone();
    this.pos.set(x * .72 + y * .62, y * .30 + x * .16, x * .62 - y * .72); this.group.position.copy(this.pos);
    const r = this.pos.length(), aw = this.pos.clone().normalize(), bk = prev.sub(this.pos); if (bk.lengthSq() > 1e-12) bk.normalize();
    const near = Math.max(0, Math.min(1, 34 / r - .28));
    for (const m of [this.ion, this.dust]) { m.uniforms.away.value.copy(aw); m.uniforms.back.value.copy(bk); }
    this.ion.uniforms.len.value = 3 + near * 24; this.dust.uniforms.len.value = 2 + near * 17; this.ion.uniforms.k.value = .15 + near * 1.6; this.dust.uniforms.k.value = .1 + near * 1.15;
    this.head.scale.setScalar(.7 + near * 1.5); this.head.material.opacity = .35 + near * .65;
  }
}
let _glow; export function glowTex() {
  if (_glow) return _glow; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.12, 'rgba(255,255,255,.62)'); r.addColorStop(.35, 'rgba(255,255,255,.17)'); r.addColorStop(.65, 'rgba(255,255,255,.045)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); _glow = new T.CanvasTexture(c); return _glow;
}
