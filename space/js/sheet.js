// Space as a stretchy sheet: every heavy thing makes a dip. Used by the gravity glasses and by Bendy space.
import * as T from 'three';
import { NOISE, shared } from './gl.js';
export const MAXW = 12, MAXR = 8;
export class Sheet {
  constructor(o = {}) {
    this.o = { size: 200, seg: 200, cell: 4, fade: 90, soft: 1, alpha: 1, deep: 14, ...o };
    this.wells = []; this.k = 1; this.ripples = [];
    const w = Array.from({ length: MAXW }, () => new T.Vector4()), rp = Array.from({ length: MAXR }, () => new T.Vector4(0, 0, -1, 0));
    this.u = { ...shared, w: { value: w }, wc: { value: Array.from({ length: MAXW }, () => new T.Vector4()) }, rp: { value: rp }, k: { value: 1 }, cell: { value: this.o.cell }, fade: { value: this.o.fade }, deep: { value: this.o.deep }, alpha: { value: this.o.alpha }, hole: { value: new T.Vector4(0, 0, 0, 0) }, rs: { value: o.ripple || 1 } };
    // finer in the middle, where the dips are
    const n = this.o.seg, S = this.o.size, p = new Float32Array((n + 1) * (n + 1) * 3), ix = [], f = t => { const s = Math.sign(t), a = Math.abs(t); return s * (a * .55 + a * a * .45); };
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) p.set([f(i / n * 2 - 1) * S / 2, 0, f(j / n * 2 - 1) * S / 2], (j * (n + 1) + i) * 3);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setIndex(ix);
    const m = new T.ShaderMaterial({
      uniforms: this.u, defines: { FLOOR: (o.floor || -999).toFixed(1) }, transparent: true, depthWrite: !!o.solid, side: T.DoubleSide, extensions: { derivatives: true },
      vertexShader: `uniform vec4 w[${MAXW}];uniform vec4 rp[${MAXR}];uniform float k,rs;varying vec3 vP;varying vec3 vN;varying vec3 vW;varying float vR;
void main(){vec3 p=position;vec2 g=vec2(0.);float y=0.;for(int i=0;i<${MAXW};i++){float m=w[i].z;if(m<=0.)continue;vec2 d=p.xz-w[i].xy;float q=1./sqrt(dot(d,d)+w[i].w*w[i].w);y-=m*q;g+=m*q*q*q*d;}
vR=0.;for(int i=0;i<${MAXR};i++){float a=rp[i].z;if(a<0.)continue;vec2 d=p.xz-rp[i].xy;float r=length(d)/rs+1e-4;float x=r-a*9.;float e=exp(-x*x*.10)*rp[i].w*exp(-a*.9)/(1.+r*.10);y+=sin(x*1.35)*e*rs;g+=d/(r*rs)*cos(x*1.35)*1.35*e;vR+=abs(e)*.8;}
float fl=FLOOR;if(y<fl)y=fl-3.*(1.-exp((y-fl)/3.));p.y+=y*k;vP=p;vN=normalize(vec3(-g.x*k,1.,-g.y*k));vec4 q=modelMatrix*vec4(p,1.);vW=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,
      fragmentShader: `varying vec3 vP,vN,vW;varying float vR;uniform vec4 w[${MAXW}];uniform vec4 wc[${MAXW}];uniform float cell,fade,deep,alpha,time,k;uniform vec4 hole;${NOISE}
float grid(vec2 p,float wd){vec2 f=abs(fract(p-.5)-.5),w=fwidth(p);vec2 l=smoothstep(w*(wd+1.),w*wd*.35,f)*clamp(1.4-w*2.2,0.,1.);return max(l.x,l.y);}
void main(){float r=length(vP.xz);float ed=smoothstep(fade,fade*.55,r);if(ed<=.003)discard;float d=clamp(-vP.y/deep,0.,1.6);
vec3 V=normalize(cameraPosition-vW);vec3 N=normalize(vN);if(dot(N,V)<0.)N=-N;
float g=grid(vP.xz/cell,.55),G=grid(vP.xz/(cell*5.),.95);
vec3 c0=vec3(.10,.42,1.),c1=vec3(.38,.22,1.),c2=vec3(1.,.22,.62),c3=vec3(1.,.50,.14);
vec3 c=mix(c0,c1,smoothstep(.02,.28,d));c=mix(c,c2,smoothstep(.25,.68,d));c=mix(c,c3,smoothstep(.62,1.2,d));
float sl=1.-N.y;float fr=pow(1.-abs(dot(N,V)),2.5);vec3 L=normalize(vec3(-.35,.8,.45));float sp=pow(max(dot(reflect(-L,N),V),0.),34.);
vec3 o=c*(g*.62+G*.75)*(.85+d*1.5+vR*2.2);vec3 fill=c*(.045+.16*d+.12*sl+.20*fr)+vec3(.55,.75,1.)*sp*.30;
for(int i=0;i<${MAXW};i++){float q=wc[i].w;if(q<=0.)continue;vec2 e=vP.xz-w[i].xy;float z=dot(e,e)/(q*q);o+=wc[i].rgb*(exp(-z*1.4)*.55+.10/(1.+z*1.6))*(.45+g*1.3+G*.6);o*=1.-.75*exp(-z*14.);}
float a=clamp((g*.55+G*.4)+.34+.3*d,0.,1.)*ed*alpha;float hk=0.;if(hole.w>0.){float q=length(vP.xz-hole.xy);hk=(1.-smoothstep(hole.z*.55,hole.z*2.6,q))*hole.w;}gl_FragColor=vec4((o+fill+c*vR*.35)*ed*alpha*(1.-hk),mix(a*.80,1.,hk));}`,
    });
    m.blending = T.CustomBlending; m.blendSrc = T.OneFactor; m.blendDst = T.OneMinusSrcAlphaFactor; m.blendEquation = T.AddEquation;
    this.mesh = new T.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = -2;
  }
  /** wells: [{x, z, m, s}] */
  set(wells) { this.wells = wells; const w = this.u.w.value; for (let i = 0; i < MAXW; i++) { const a = wells[i]; const c = this.u.wc.value[i]; if (a) { w[i].set(a.x, a.z, a.m, a.s); if (a.c) c.set(a.c.r, a.c.g, a.c.b, a.lr || a.s * 1.6); else c.w = 0; } else { w[i].z = 0; c.w = 0; } } }
  height(x, z, skip) { let y = 0; for (const a of this.wells) { if (a === skip) continue; const dx = x - a.x, dz = z - a.z; y -= a.m / Math.sqrt(dx * dx + dz * dz + a.s * a.s); } if (this.o.floor && y < this.o.floor) y = this.o.floor - 3 * (1 - Math.exp((y - this.o.floor) / 3)); return y * this.k; }
  slope(x, z, out, skip) { let gx = 0, gz = 0; for (const a of this.wells) { if (a === skip) continue; const dx = x - a.x, dz = z - a.z, q = 1 / Math.sqrt(dx * dx + dz * dz + a.s * a.s), f = a.m * q * q * q; gx += f * dx; gz += f * dz; } out.x = gx; out.z = gz; return out; }
  ripple(x, z, amp = 1) { const r = this.ripples; r.unshift({ x, z, a: 0, amp }); if (r.length > MAXR) r.pop(); }
  update(dt) { this.u.k.value = this.k; const v = this.u.rp.value; for (let i = 0; i < MAXR; i++) { const r = this.ripples[i]; if (r && (r.a += dt) < 6) v[i].set(r.x, r.z, r.a, r.amp); else v[i].z = -1; } }
}
