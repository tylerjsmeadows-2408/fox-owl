// Every world's look: surfaces, clouds, air, rings, and the Sun.
import * as T from 'three';
import { tex, freeTex, NOISE, shared, blackTex, url, R } from './gl.js';
import { fromRaDec } from './data.js';

export const SUNLIGHT = 1.9;
const V3 = T.Vector3;
const geoHi = new T.SphereGeometry(1, 144, 96), geoMid = new T.SphereGeometry(1, 72, 48), geoLo = new T.SphereGeometry(1, 40, 28);
let shapes = null;
export const shapesReady = fetch(url('tex/shapes.json')).then(r => r.json()).then(j => { shapes = j; for (const k in j) j[k].b = Uint8Array.from(atob(j[k].d), c => c.charCodeAt(0)); }).catch(() => {});

const VS = `varying vec3 vW,vN,vO;varying vec2 vUv;uniform float sq;
void main(){vUv=uv;vO=normalize(position);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec3 n=normal;n.y/=sq*sq;vN=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*viewMatrix*w;}`;

const FS = `varying vec3 vW,vN,vO;varying vec2 vUv;
uniform mat4 modelMatrix;uniform sampler2D map;uniform vec3 axis,sunPos;uniform float time,amb,sunK,glow,dim,gain;uniform vec4 occ[4];uniform vec3 occTint;
#ifdef NMAP
uniform sampler2D nmap;uniform float relief;
#endif
#ifdef PAINT
uniform sampler2D paint;
#endif
#ifdef EARTH
uniform sampler2D xmap,nmap;uniform float aurora,lights,cityK;
#endif
#ifdef VEIL
uniform sampler2D smap;uniform vec3 veilCol;uniform float veil;
#endif
#ifdef AIR
uniform vec4 air;
#endif
#ifdef RINGSH
uniform sampler2D rmap;uniform vec2 rr;uniform float rad;uniform vec3 ctr;
#endif
#ifdef DECALS
uniform vec4 cr[6];uniform vec2 crT[6];
#endif
#ifdef BOLTS
uniform vec4 bolt;
#endif
#ifdef HEART
uniform float heart;
#endif
#ifdef CRACKS
uniform vec4 crack;
#endif
${NOISE}
void main(){
  vec3 N0=normalize(vN),V=normalize(cameraPosition-vW),L=normalize(sunPos-vW);
  vec3 E=normalize(cross(axis,N0)+vec3(1e-5)),No=cross(N0,E);
  float g=dot(N0,L),NV=max(dot(N0,V),0.);vec2 uv=vUv;float cl=max(length(vO.xz),.12);vec3 N=N0;vec3 emi=vec3(0.);
  #ifdef PAINT
  vec4 pt=texture2D(paint,uv);uv+=vec2(pt.r/cl,pt.g);
  #endif
  #ifdef GAS
  float la=vUv.y-.5;float v=sin(la*52.)*.55+sin(la*23.+1.)*.6;
  float p1=fract(time*.022),p2=fract(time*.022+.5),k=abs(p1*2.-1.);
  vec2 wb=vec2(n3(vO*7.+time*.03),n3(vO*7.+31.4+time*.03))-.5;
  vec2 df=(vec2(v*.014,0.)+wb*vec2(.006,.003))*GAS;
  vec3 alb=mix(texture2D(map,uv+df*(p1-.5)).rgb,texture2D(map,uv+df*(p2-.5)).rgb,k);
  #else
  vec3 alb=texture2D(map,uv).rgb;
  #endif
  alb*=gain;
  #ifdef NMAP
  vec3 nt=texture2D(nmap,uv).xyz*2.-1.;N=normalize(E*nt.x*relief+No*nt.y*relief+N0*max(nt.z,.2));
  #endif
  #ifdef DECALS
  for(int i=0;i<6;i++){float sz=cr[i].w;if(sz<=0.)continue;float ca=dot(vO,cr[i].xyz);if(ca<.2)continue;float a=acos(clamp(ca,-1.,1.))/sz;if(a>7.)continue;
    float age=crT[i].x,gr=smoothstep(0.,.3,age);vec3 dir=normalize(vO-cr[i].xyz*ca+1e-5);
    float jag=n3(dir*4.+float(i)*9.)*.16;a+=jag*smoothstep(.4,1.,a)-.06;
    if(crT[i].y<.5){
      float sl=a<1.?-1.25*smoothstep(.12,.95,a)*(1.-smoothstep(.95,1.,a)):.85*exp(-(a-1.)*3.6);
      N=normalize(N+mat3(modelMatrix)*dir*sl*gr/length(modelMatrix[0].xyz));
      float ray=pow(n3(dir*13.+float(i)*3.7),3.)*3.2*exp(-(a-1.)*.55)*step(1.,a)+.45*exp(-abs(a-1.)*5.);
      alb=mix(alb,alb*.5+.42,clamp(ray,0.,1.)*gr*.75);alb*=1.-.28*(1.-smoothstep(.5,1.,a))*gr;}
    float heat=exp(-age*(crT[i].y<.5?.62:.12))*(1.-smoothstep(.1,1.3,a))*gr;heat*=.55+.9*fbm2(vO*90.+age*.25);
    emi+=(vec3(1.,.20,.03)*heat+vec3(1.,.75,.35)*heat*heat*heat*1.6)*4.5;}
  #endif
  #ifdef EARTH
  vec3 nb=texture2D(nmap,vUv).xyz;vec2 tn=nb.xy*2.-1.;float water=nb.z;N=normalize(N0+(E*tn.x+No*tn.y)*.9);
  vec2 cu=uv+vec2(time*.00045,0.)+(vec2(n3(vO*6.+time*.02),n3(vO*6.+9.+time*.02))-.5)*.006;
  float c0=texture2D(xmap,cu).g;c0*=1.+pt.b*.9;float cd=smoothstep(.14,.98,c0);cd=cd*(.55+.45*cd);
  vec3 Lt=L-N0*g;float cs=texture2D(xmap,cu+vec2(dot(Lt,E)/cl,dot(Lt,No))*.0032).g;
  alb=mix(alb,alb*vec3(.72,.95,1.25)+vec3(0.,.012,.035),water*.8);
  #endif
  #ifdef LUMPS
  float sm=dot(alb,vec3(.33));
  #endif
  float d;
  #ifdef AIRLESS
  float m0=max(dot(N,L),0.);d=mix(m0,m0/(m0+max(NV,.08))*1.45,.45)*smoothstep(-.03,.08,g);
  #else
  d=max(dot(N,L),0.)*smoothstep(-.06,.12,g);
  #endif
  #ifdef GAS
  d=pow(max(g*.95+.05,0.),1.02)*(.60+.40*pow(NV,.5))*.80;
  #endif
  #ifdef VEIL
  // thick clouds; rubbing clears a window to the ground
  float hole=smoothstep(.10,.62,pt.b+(fbm2(vO*14.)-.5)*.34*step(.01,pt.b));vec3 gd=texture2D(smap,vUv).rgb;
  vec3 veilC=mix(alb,veilCol,veil)*(.92+.16*fbm2(vO*vec3(5.,16.,5.)+vec3(time*.03,0.,0.)));
  float lip=hole*(1.-hole)*4.;alb=mix(veilC,gd*.92,hole);alb*=1.-.35*lip*(1.-g*.5);alb+=vec3(.10,.07,.03)*lip*max(g,0.);
  d=mix(pow(max(g*.92+.08,0.),.85)*(.7+.3*NV),d,hole);
  #endif
  // shadows cast by moons, or by the planet on its moons
  float sh=1.;for(int i=0;i<4;i++){float r=occ[i].w;if(r<=0.)continue;vec3 o=occ[i].xyz-vW;float t=dot(o,L);if(t>r*.5)sh*=mix(.04,1.,smoothstep(r*.72,r*1.18,length(o-L*t)));}
  #ifdef RINGSH
  {float t=dot(ctr-vW,axis)/dot(L,axis);if(t>0.){vec3 h=vW+L*t-ctr;float r=length(h)/rad;float u=(r-rr.x)/(rr.y-rr.x);if(u>0.&&u<1.)sh*=1.-.78*texture2D(rmap,vec2(u,.5)).a;}}
  #endif
  vec3 sc=mix(occTint,vec3(1.),sh);
  vec3 c=alb*(d*sunK*sc);
  #ifdef EARTH
  vec3 H=normalize(L+V);float nh=max(dot(N0,H),0.),sp=pow(nh,190.)*.62+pow(nh,30.)*.11;
  float dl=smoothstep(-.05,.2,g)*sh;c*=1.-.5*smoothstep(.1,.9,cs)*(1.-cd);c+=water*sp*dl*vec3(1.,.88,.7)*(1.-cd)*sunK*.6;
  vec3 cc=mix(vec3(1.,.62,.42),vec3(1.),smoothstep(-.02,.3,g))*(pow(max(g*.9+.1,0.),.9)*sunK*.92*sh)*(.82+.18*smoothstep(.2,1.,c0));c=mix(c,cc,cd*.94);
  float nn=smoothstep(.05,-.17,g);vec2 tw=vUv*vec2(900.,450.);float li=texture2D(xmap,vUv).r;li=li*li*(1.+lights*3.*n3(vec3(tw,time*3.)));emi+=vec3(1.,.63,.27)*li*2.6*cityK*nn*(1.-cd*.85);
  c+=alb*vec3(.10,.16,.30)*.07*nn;
  float ml=asin(clamp(dot(vO,normalize(vec3(.05,.985,.17))),-1.,1.)),am=abs(ml);float aw=exp(-pow((am-1.19-.03*(n3(vO*5.+time*.2)-.5))*17.,2.));
  float cur=pow(n3(vec3(atan(vO.z,vO.x)*14.,am*3.,time*.55)),2.)*1.8+.15;emi+=mix(vec3(.12,1.,.45),vec3(.65,.2,1.),smoothstep(1.17,1.27,am))*aw*cur*max(0.,nn*.35+aurora*(.35+nn)*1.6);
  #endif
  #ifdef STORM
  float du=clamp(pt.b,0.,1.);if(du>.003){vec3 q=vO*9.+vec3(time*.12,0.,time*.05);float f=fbm3(q+fbm2(q*1.7+time*.1)*1.5);float a=smoothstep(.12,.75,du*(.45+f*1.15));vec3 dc=mix(vec3(.62,.33,.17),vec3(1.,.68,.42),f)*(pow(max(g*.9+.1,0.),.9)*sunK);c=mix(c,dc,a*.93);}
  #endif
  #ifdef BOLTS
  {float a=acos(clamp(dot(vO,bolt.xyz),-1.,1.));float f=bolt.w;float br=abs(n3(vec3(vO*26.)+floor(time*17.))-.5);emi+=vec3(.62,.74,1.)*f*(exp(-a*a*60.)*.9+exp(-a*7.)*smoothstep(.045,.0,br)*3.2)*(.55+.45*sin(time*61.));}
  #endif
  #ifdef WIND
  {float w=clamp(pt.b,0.,1.);float s=n3(vec3(uv.x*26.-time*2.2,uv.y*170.,3.))*n3(vec3(uv.x*9.-time*1.1,uv.y*60.,8.));c+=vec3(.75,.9,1.)*smoothstep(.22,.62,s)*(w*1.3+.05)*pow(max(g,0.),.7)*sunK*.6;}
  #endif
  #ifdef HEART
  {vec3 h=vec3(-.946,.30,.12);vec3 e1=normalize(cross(vec3(0.,1.,0.),h)),e2=cross(h,e1);vec2 q=vec2(dot(vO,e1),dot(vO,e2))*2.6;q.y+=.12;float fr=step(0.,dot(vO,h));float x=abs(q.x);float hs=length(vec2(q.x,q.y*1.15-sqrt(x)*.72));
   float ins=smoothstep(1.,.72,hs)*fr;float edge=exp(-pow((hs-.92)*7.,2.))*fr;emi+=vec3(1.,.42,.36)*heart*(ins*.34+edge*.9);}
  #endif
  #ifdef CRACKS
  {float a=acos(clamp(dot(vO,crack.xyz),-1.,1.));float f=crack.w;if(f>0.){float w=abs(n3(vO*11.+4.)-.5)*2.,w2=abs(n3(vO*23.+14.)-.5)*2.;float rch=smoothstep(f*1.5,f*1.5-.25,a);float ln=smoothstep(.07,.0,w)+.6*smoothstep(.08,.0,w2);emi+=vec3(.18,.65,1.)*ln*rch*smoothstep(0.,.2,f)*(1.6-f)*1.5;}}
  #endif
  #ifdef AIR
  {float f=1.-NV;float dy=smoothstep(-.22,.34,g)*mix(.25,1.,sh);vec3 ac=mix(vec3(1.,.45,.2)*air.rgb,air.rgb,smoothstep(-.1,.3,g));c=mix(c,ac*dy*sunK*.62,clamp(f*f*f*.95+f*.10,0.,1.)*min(air.w,1.));}
  #endif
  c+=alb*amb*(.4+.6*NV);
  c+=emi+alb*glow;
  gl_FragColor=vec4(c*dim,1.);
}`;

const airVS = `varying vec3 vP,vC,vS;uniform vec3 sunPos;void main(){mat4 im=inverse(modelMatrix);vP=position;vC=(im*vec4(cameraPosition,1.)).xyz;vS=normalize((im*vec4(sunPos,1.)).xyz);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const airFS = `varying vec3 vP,vC,vS;uniform vec4 air;uniform float r0,pow_,dim;uniform float sunK;
void main(){vec3 rd=normalize(vP-vC);float t=dot(-vC,rd);vec3 p=vC+rd*t;float b=length(p);float h=(b-r0)/(1.-r0);if(h>=1.)discard;h=max(h,0.);
float den=exp(-h*pow_)*(1.-h);vec3 n=p/b,L=normalize(vS);float s=dot(n,L);float day=smoothstep(-.20,.55,s);float mu=max(dot(rd,L),0.);
float fw=pow(mu,14.)*1.9*smoothstep(-1.05,-.2,s);vec3 col=mix(vec3(1.,.42,.16)*.5,air.rgb,smoothstep(-.14,.22,s));
gl_FragColor=vec4(col*den*(day+fw)*air.w*sunK*.62*dim,1.);}`;

const noOcc = () => [0, 1, 2, 3].map(() => new T.Vector4(0, 0, 0, 0));
let blackLinear = null;

export class World {
  constructor(def, o = {}) {
    this.def = def; this.o = o; this.r = o.r ?? def.r; this.hi = false;
    this.group = new T.Group(); this.tilt = new T.Group(); this.group.add(this.tilt);
    if (def.pole) { this.pole = fromRaDec(...def.pole); this.tilt.quaternion.setFromUnitVectors(new V3(0, 1, 0), this.pole); }
    this.baseTilt = this.tilt.quaternion.clone();
    const d = {}, id = def.id, u = {
      ...shared, map: { value: tex(id, { lo: true }) }, sq: { value: def.flat || 1 }, axis: { value: new V3(0, 1, 0) }, sunPos: o.sunPos || { value: new V3() }, amb: { value: .03 }, sunK: { value: SUNLIGHT }, glow: { value: 0 }, dim: { value: 1 }, gain: { value: def.gain || 1 },
      occ: { value: noOcc() }, occTint: { value: new V3(id === 'moon' ? .16 : 0, id === 'moon' ? .035 : 0, id === 'moon' ? .015 : 0) },
    };
    if (id === 'earth') { d.EARTH = 1; d.PAINT = 1; u.nmap = { value: tex('earth_n', { lo: true, linear: true }) }; u.xmap = { value: tex('earth_x', { lo: true, linear: true }) }; u.aurora = { value: 0 }; u.lights = { value: 0 }; u.cityK = { value: 1 }; }
    else if (def.nmap) { d.NMAP = 1; u.nmap = { value: tex(def.nmap, { lo: true, linear: true }) }; u.relief = { value: def.relief || 1 }; }
    if (def.gas) d.GAS = def.gas.toFixed(2);
    if (!def.air && !def.gas) d.AIRLESS = 1;
    if (def.air) { d.AIR = 1; u.air = { value: new T.Vector4(...def.air) }; }
    if (id === 'venus' || def.haze) { d.VEIL = 1; u.smap = { value: tex(def.surf || id, { lo: true }) }; u.veilCol = { value: def.haze ? new V3(.80, .47, .14) : new V3(.95, .84, .62) }; u.veil = { value: def.haze ? .97 : .12 }; }
    if (def.rings) { d.RINGSH = 1; u.rmap = { value: ringTex() }; u.rr = { value: new T.Vector2(...def.rings) }; u.rad = { value: this.r }; u.ctr = { value: new V3() }; }
    if (['meteor', 'volcano', 'geyser'].includes(def.tap)) { d.DECALS = 1; u.cr = { value: Array.from({ length: 6 }, () => new T.Vector4(0, 1, 0, 0)) }; u.crT = { value: Array.from({ length: 6 }, () => new T.Vector2(99, 0)) }; }
    if (def.tap === 'bolt') { d.BOLTS = 1; u.bolt = { value: new T.Vector4(0, 1, 0, 0) }; }
    if (def.tap === 'wind') d.WIND = 1;
    if (def.tap === 'heart') { d.HEART = 1; u.heart = { value: 0 }; }
    if (def.tap === 'crack') { d.CRACKS = 1; u.crack = { value: new T.Vector4(0, 1, 0, 0) }; }
    if (def.tap === 'storm') d.STORM = 1;
    if (['wipe', 'stir', 'storm'].includes(def.rub)) d.PAINT = 1;
    if (d.PAINT) u.paint = { value: blackTex };
    this.mat = new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: u, defines: d });
    this.u = u;
    this.spin = new T.Mesh(o.geo || geoLo, this.mat); this.tilt.add(this.spin);
    this.spin.scale.set(this.r, this.r * (def.flat || 1), this.r);
    if (def.shape || def.lump) shapesReady.then(() => { this.spin.geometry = this.rock = lumpy(def); });
    if (def.air) {
      const thick = def.haze ? 1.14 : def.id === 'earth' ? 1.055 : 1.045;
      this.air = new T.Mesh(geoMid, new T.ShaderMaterial({ vertexShader: airVS, fragmentShader: airFS, side: T.BackSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { air: def.limb ? { value: new T.Vector4(...def.limb) } : u.air, sunPos: u.sunPos, r0: { value: 1 / thick }, pow_: { value: def.haze ? 3.2 : 4.2 }, dim: u.dim, sunK: u.sunK } }));
      this.air.scale.copy(this.spin.scale).multiplyScalar(thick); this.air.renderOrder = 2; this.tilt.add(this.air);
    }
    if (def.rings) this.rings = makeRings(this, def.rings, null);
    if (def.thin) this.rings = makeRings(this, [def.thin[0][0] - .05, def.thin[def.thin.length - 1][0] + .08], def.thin);
    this.angle = Math.random() * 6.28;
    // everything turns, but slowly enough to look at
    this.rate = def.day ? Math.sign(def.day) * .10 * Math.pow(24 / Math.abs(def.day), .3) : .05;
  }
  /** full-size pictures while someone is looking closely */
  detail(on) {
    if (on === this.hi) return; this.hi = on;
    const { def, u } = this, names = [[def.id, 'map', {}]];
    if (def.id === 'earth') names.push(['earth_n', 'nmap', { linear: true }], ['earth_x', 'xmap', { linear: true }]);
    else if (def.nmap) names.push([def.nmap, 'nmap', { linear: true }]);
    if (def.surf) names.push([def.surf, 'smap', {}]); else if (def.haze) names.push([def.id, 'smap', {}]);
    for (const [n, k, o] of names) {
      const lo = tex(n, { ...o, lo: true });
      if (on) { const t = tex(n, o); t.ready.then(() => { if (this.hi && t.userData.ok) u[k].value = t; }); }
      else { u[k].value = lo; if (tex(n, o) !== lo) freeTex(n, o); }
    }
    if (!this.rock) this.spin.geometry = on ? geoHi : geoLo;
  }
  mid() { if (!this.rock && !this.hi) this.spin.geometry = geoMid; }
  update(dt) {
    if (this.swing) { const k = 1 - Math.exp(-dt * 2.2); this.angle += this.swing * k; this.swing *= 1 - k; if (Math.abs(this.swing) < .002) this.swing = 0; }
    this.angle += this.rate * dt + (this.push || 0) * dt; if (this.push) { this.push *= Math.exp(-dt * .9); if (Math.abs(this.push) < .01) this.push = 0; }
    this.spin.rotation.y = this.angle;
    this.tilt.updateWorldMatrix(true, true);
    this.u.axis.value.set(0, 1, 0).transformDirection(this.tilt.matrixWorld);
    if (this.u.ctr) this.u.ctr.value.setFromMatrixPosition(this.tilt.matrixWorld);
    if (this.rings) this.rings.userData.update(dt);
  }
  dispose() { this.detail(false); this.mat.dispose(); this.air?.material.dispose(); this.rings?.material.dispose(); this.rings?.geometry.dispose(); }
}

/** irregular little moons */
function lumpy(def) {
  const g = new T.SphereGeometry(1, 64, 44), p = g.attributes.position, v = new V3(), s = shapes?.[def.shape];
  const n = (x, y, z, k) => Math.sin(x * k + 1.3 + y * 1.7) * Math.cos(z * k * 1.1 - .7 + x) + Math.sin(y * k * 1.3 + z * 2.1);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); let r = 1;
    if (s) {
      const lon = Math.atan2(-v.z, v.x) / (2 * Math.PI) + .5, la = .5 - Math.asin(Math.max(-1, Math.min(1, v.y))) / Math.PI, X = lon * s.w, Y = la * (s.h - 1), x0 = Math.floor(X), y0 = Math.min(s.h - 2, Math.floor(Y)), fx = X - x0, fy = Y - y0;
      const at = (x, y) => s.b[y * s.w + (x + s.w) % s.w] / 255 * (s.hi - s.lo) + s.lo;
      r = (at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy;
    } else r = 1 + def.lump * (.45 * n(v.x, v.y, v.z, 1.6) + .22 * n(v.z, v.x, v.y, 3.4) + .08 * n(v.y, v.z, v.x, 7));
    p.setXYZ(i, v.x * r, v.y * r * (s ? 1 : .9), v.z * r);
  }
  g.computeVertexNormals();
  // join the normals along the seam so no line shows
  const nr = g.attributes.normal, w = 65;
  for (let y = 0; y <= 44; y++) { const a = y * w, b = a + 64; v.set(nr.getX(a) + nr.getX(b), nr.getY(a) + nr.getY(b), nr.getZ(a) + nr.getZ(b)).normalize(); nr.setXYZ(a, v.x, v.y, v.z); nr.setXYZ(b, v.x, v.y, v.z); }
  return g;
}

// ---- rings ----------------------------------------------------------------------------
let _rt = null;
export function ringTex() { return _rt ||= tex('rings.png', { wrapS: T.ClampToEdgeWrapping }); }
const ringVS = `varying vec3 vW;varying vec2 vR;uniform vec4 pl[8];uniform float r;
void main(){float q=length(position.xz);float y=0.;for(int i=0;i<8;i++){float a=pl[i].z;if(a<=0.)continue;float d=q-pl[i].x;y+=a*sin(pl[i].y*13.)*exp(-d*d*1400.)*.05;}
vec4 w=modelMatrix*vec4(position+vec3(0.,y,0.),1.);vW=w.xyz;vR=position.xz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const ringFS = `varying vec3 vW;varying vec2 vR;uniform sampler2D rmap;uniform vec2 rr;uniform vec3 axis,sunPos,ctr;uniform float r,dim,sunK;uniform vec4 pl[8];
#ifdef THIN
uniform vec3 th[THIN];uniform vec3 col;
#endif
${NOISE}
void main(){float q=length(vR);vec3 L=normalize(sunPos-vW),V=normalize(cameraPosition-vW);vec4 c;
#ifdef THIN
float a=0.;for(int i=0;i<THIN;i++){float w=max(th[i].y,fwidth(q)*.9);a+=th[i].z*exp(-pow((q-th[i].x)/w,2.))*min(1.,th[i].y/w*.9);}c=vec4(col,a);
#else
float u=(q-rr.x)/(rr.y-rr.x);if(u<0.||u>1.)discard;c=texture2D(rmap,vec2(u,.5));
float fine=n3(vec3(q*420.,1.,2.))*.5+n3(vec3(q*1100.,4.,2.))*.5;float fw=fwidth(q);c.rgb*=1.+(fine-.5)*.62*smoothstep(.012,.0015,fw);c.a*=1.+(fine-.5)*.25*smoothstep(.006,.0012,fw);
#endif
float sl=dot(L,axis),sv=dot(V,axis);float same=smoothstep(-.02,.02,sl*sv);
float lit=mix(.80-.18*c.a,1.,same);
float bs=pow(max(dot(-L,normalize(vW-cameraPosition)),0.),1.);
vec3 o=ctr-vW;float t=dot(o,L);float sh=1.;if(t>0.)sh=smoothstep(r*.965,r*1.03,length(o-L*t));
c.rgb=pow(c.rgb,vec3(1.25))*vec3(1.22,1.12,.98);vec3 k=c.rgb*lit*mix(.012,1.,sh)*sunK*.80;
for(int i=0;i<8;i++){float a=pl[i].z;if(a<=0.)continue;float d=abs(q-pl[i].x);k+=(c.rgb+.15)*vec3(1.,.78,.40)*a*exp(-d*d*3200.)*3.4;c.a=max(c.a,a*exp(-d*d*4000.)*.6);}
#ifndef THIN
float sp=step(.996,n3(vec3(vR*230.,floor(q*50.))));k+=sp*sh*.0;
#endif
gl_FragColor=vec4(k*dim,clamp(c.a,0.,1.));}`;
function makeRings(world, rr, thin) {
  const N = 192, K = thin ? 2 : 56, pos = [], idx = [];
  for (let j = 0; j <= K; j++) for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, q = rr[0] + (rr[1] - rr[0]) * j / K; pos.push(Math.cos(a) * q, 0, Math.sin(a) * q); }
  for (let j = 0; j < K; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const pl = Array.from({ length: 8 }, () => new T.Vector4());
  const m = new T.ShaderMaterial({
    vertexShader: ringVS, fragmentShader: ringFS, transparent: true, side: T.DoubleSide, depthWrite: false, defines: thin ? { THIN: thin.length } : {},
    uniforms: { ...shared, rmap: { value: thin ? blackTex : ringTex() }, rr: { value: new T.Vector2(...rr) }, axis: world.u.axis, sunPos: world.u.sunPos, ctr: world.u.ctr || (world.u.ctr = { value: new V3() }), r: { value: world.r }, dim: world.u.dim, sunK: world.u.sunK, pl: { value: pl }, ...(thin ? { th: { value: thin.map(t => new V3(...t)) }, col: { value: new V3(.36, .39, .42) } } : {}) },
  });
  const o = new T.Mesh(g, m); o.scale.setScalar(world.r); o.renderOrder = 3; world.tilt.add(o);
  let next = 0;
  o.userData = {
    pluck(q, amp = 1) { pl[next].set(q, 0, amp, 0); next = (next + 1) % 8; },
    update(dt) { for (const p of pl) if (p.z > 0) { p.y += dt; p.z *= Math.exp(-dt * 1.5); if (p.z < .01) p.z = 0; } },
  };
  return o;
}

// ---- the Sun --------------------------------------------------------------------------
export class Sun {
  constructor(def) {
    const r = def.r; this.r = r; this.group = new T.Group(); this.def = def;
    this.u = { ...shared, heat: { value: 0 }, dim: { value: 1 }, spots: { value: Array.from({ length: 4 }, () => new T.Vector4(0, 1, 0, 0)) } };
    this.spin = new T.Mesh(geoHi, new T.ShaderMaterial({
      uniforms: this.u, vertexShader: 'varying vec3 vO,vN,vV;void main(){vO=position;vec4 m=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',
      fragmentShader: `varying vec3 vO,vN,vV;uniform float time,heat,dim;uniform vec4 spots[4];${NOISE}
void main(){vec3 p=normalize(vO);float mu=max(dot(normalize(vN),normalize(vV)),0.);float t=time*.045;
vec3 w=vec3(fbm2(p*3.+t),fbm2(p*3.+9.-t),fbm2(p*3.+21.+t*.7))-.5;
float big=fbm3(p*2.6+w*1.4+vec3(0.,t,0.));
vec3 q=p*17.+w*4.;float g1=abs(n3(q+t*4.)*2.-1.),g2=abs(n3(q*2.3-t*6.)*2.-1.),g3=n3(p*70.+w*9.+t*9.);
float gran=1.-(.5*g1+.3*g2+.2*g3);float act=smoothstep(.52,.72,big);
float spot=smoothstep(.735,.80,fbm3(p*3.4+41.)+.10*g1)*smoothstep(.75,.25,abs(p.y));
float v=.36+.38*gran+.42*act+.10*g3;v*=1.-.62*spot;
float hot=0.;for(int i=0;i<4;i++){float a=acos(clamp(dot(p,spots[i].xyz),-1.,1.));hot+=spots[i].w*exp(-a*a*26.);}
v+=hot*.9*(.6+.7*gran);
float limb=pow(mu,.42);v*=mix(.52,1.,limb);
vec3 c=mix(vec3(.62,.040,.002),vec3(1.10,.26,.012),smoothstep(.10,.46,v));c=mix(c,vec3(1.15,.56,.07),smoothstep(.42,.82,v));c=mix(c,vec3(1.25,.98,.46),smoothstep(.80,1.25,v));
c*=.46+.62*v*v;c+=vec3(1.,.20,.012)*pow(1.-mu,2.4)*.42;gl_FragColor=vec4(c*(1.+heat*.45)*dim,1.);}`,
    }));
    this.spin.scale.setScalar(r); this.group.add(this.spin);
    // glow and streamers, always facing the viewer
    const q = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
      uniforms: { ...this.u, r: { value: r }, size: { value: r * 7 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: 'varying vec2 vP;uniform float size;void main(){vP=position.xy;vec4 m=viewMatrix*modelMatrix*vec4(0.,0.,0.,1.);m.xy+=position.xy*size;gl_Position=projectionMatrix*m;}',
      fragmentShader: `varying vec2 vP;uniform float time,r,size,heat,dim;${NOISE}
void main(){float d=length(vP)*size/r;vec2 n=normalize(vP);if(d>7.)discard;float o=max(d-1.,0.);
float ray=n3(vec3(n*3.2,time*.05+d*.12))*.6+n3(vec3(n*8.5,time*.09-d*.25))*.4;vec2 sw=n*(4.+o*3.)+vec2(n.y,-n.x)*n3(vec3(n*5.,o*7.-time*.15))*1.6;float pr=n3(vec3(sw*2.3,time*.12+o*5.))*.62+n3(vec3(sw*7.,time*.25-o*16.))*.38;
float inner=exp(-o*8.5)*.62;float cor=exp(-o*2.0)*(.06+.50*pow(ray,2.6));float halo=.034/(1.+o*o*2.2);
float prom=smoothstep(.50,.78,pr)*exp(-o*13.)*1.5;
float edge=smoothstep(7.,3.6,d);float in_=smoothstep(.985,1.01,d);
vec3 c=vec3(1.,.38,.06)*inner+vec3(1.,.58,.24)*cor+vec3(1.,.52,.26)*halo+vec3(1.,.20,.03)*prom*1.5;gl_FragColor=vec4(c*edge*mix(.32,1.,in_)*(1.+heat*.6)*dim,1.);}`,
    }));
    q.renderOrder = 1; q.frustumCulled = false; this.group.add(q); this.corona = q;
    this.next = 0; this.flares = [];
  }
  update(dt) {
    this.spin.rotation.y += dt * .02 + (this.push || 0) * dt; if (this.push) this.push *= Math.exp(-dt * .9);
    this.u.heat.value *= Math.exp(-dt * .8);
    for (const s of this.u.spots.value) s.w *= Math.exp(-dt * .38);
    this.flares = this.flares.filter(f => { f.t += dt; f.mesh.material.uniforms.k.value = f.t / f.life; if (f.t < f.life) return true; f.mesh.removeFromParent(); f.mesh.geometry.dispose(); f.mesh.material.dispose(); return false; });
  }
  detail() {}
  /** arches of glowing gas rising from one point */
  flare(dir) {
    const s = this.u.spots.value[this.next = (this.next + 1) % 4]; s.set(dir.x, dir.y, dir.z, 1.5); this.u.heat.value = 1;
    const side = new V3(0, 1, 0).cross(dir); if (side.lengthSq() < .01) side.set(1, 0, 0); side.normalize();
    for (let i = 0; i < 6; i++) {
      const ax = side.clone().applyAxisAngle(dir, (Math.random() - .5) * 1.6), w = .10 + Math.random() * .17, h = .22 + Math.random() * .42, off = side.clone().applyAxisAngle(dir, Math.random() * 6.28).multiplyScalar(Math.random() * .10);
      const pts = []; for (let k = 0; k <= 26; k++) { const a = k / 26 * Math.PI, p = dir.clone().add(off).addScaledVector(ax, Math.cos(a) * w).normalize().multiplyScalar(.985 + Math.sin(a) * h); pts.push(p); }
      const g = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 60, .011 + Math.random() * .017, 7);
      const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { ...shared, k: { value: 0 }, sd: { value: Math.random() * 50 } }, vertexShader: 'varying vec2 vUv;varying vec3 vP,vN,vV;uniform float k;void main(){vUv=uv;vP=position;vec3 p=position;float g=smoothstep(0.,.22,k);p=normalize(p)*(.99+(length(p)-.99)*g*(1.+k*.35));vec4 m=modelViewMatrix*vec4(p,1.);vN=normalize(normalMatrix*normal);vV=normalize(-m.xyz);gl_Position=projectionMatrix*m;}', fragmentShader: `varying vec2 vUv;varying vec3 vP,vN,vV;uniform float k,sd,time;${NOISE}
void main(){float s=n3(vec3(vUv.x*16.-time*1.6+sd,vUv.y*5.,sd))*.65+n3(vec3(vUv.x*42.-time*3.+sd,vUv.y*9.,sd))*.35;float e=pow(max(dot(vN,vV),0.),1.4);float a=smoothstep(0.,.08,k)*smoothstep(1.,.45,k);gl_FragColor=vec4(mix(vec3(1.,.22,.03),vec3(1.,.72,.30),s)*(s*s*4.2+.25)*e*a*1.5,1.);}` });
      const o = new T.Mesh(g, m); o.renderOrder = 2; this.spin.add(o); this.flares.push({ mesh: o, t: -i * .12, life: 4.2 + Math.random() * 2 });
    }
  }
}
