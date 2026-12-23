// The Earth (or Moon) seen from anywhere between the ground and deep space, with real air. Units: km.
import * as T from 'three';
import { tex, NOISE, shared } from './gl.js';
const V3 = T.Vector3, D = Math.PI / 180;
const AIR = `const vec3 BR=vec3(.050,.120,.300);
float am(float c){return 1./(c+.034*exp(-c*9.)+.0005);}
vec3 thru(float sy){return exp(-BR*am(max(sy,0.))*.50);}
vec3 scatter(float tau,float mu,float sy){vec3 s=thru(sy);float day=smoothstep(-.17,.13,sy);vec3 o=(1.-exp(-BR*tau))*(.62+.38*mu*mu)*mix(s,vec3(1.),.35);o+=s*(1.-exp(-tau*.022))*pow(max(mu,0.),8.)*.9;return o*day;}
`;
function cap(R, N = 150, S = 168) { const p = [], ix = []; for (let j = 0; j <= N; j++) { const t = Math.PI * Math.pow(j / N, 2.6); for (let i = 0; i <= S; i++) { const a = i / S * Math.PI * 2; p.push(R * Math.sin(t) * Math.cos(a), R * Math.cos(t), R * Math.sin(t) * Math.sin(a)); } } for (let j = 0; j < N; j++) for (let i = 0; i < S; i++) { const a = j * (S + 1) + i, b = a + S + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g; }
export class Globe {
  constructor(kind = 'earth') {
    this.kind = kind; const E = kind === 'earth'; this.R = E ? 6371 : 1737; this.alt = .1; this.group = new T.Group(); this.sun = new V3(.4, .6, .5).normalize(); this.lat = 0; this.lon = 0; this.head = 90;
    this.u = { ...shared, map: { value: tex(kind) }, rot: { value: new T.Matrix3() }, sun: { value: this.sun }, alt: { value: .1 }, k: { value: 1 }, cl: { value: 1 }, fadeN: { value: 1 }, hz: { value: new T.Color('#9db4c4') }, ...(E ? { xmap: { value: tex('earth_x', { linear: true }) }, nmap: { value: tex('earth_n', { linear: true }) } } : { nmap: { value: tex('moon_n', { linear: true }) } }) };
    this.mesh = new T.Mesh(cap(this.R), new T.ShaderMaterial({ uniforms: this.u, defines: E ? { EARTH: 1 } : {}, vertexShader: 'varying vec3 vP,vW;void main(){vP=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: `varying vec3 vP,vW;uniform mat3 rot;uniform vec3 sun;uniform float alt,time,k,cl,fadeN;uniform vec3 hz;uniform sampler2D map,nmap;
#ifdef EARTH
uniform sampler2D xmap;
#endif
${NOISE}${AIR}
const mat3 ROT=mat3(0.,.80,.60,-.80,.36,-.48,-.60,-.48,.64);
#ifdef EARTH
// fair-weather clouds: warped so nothing lines up with a grid, every octave turned a little, fine ones fading with distance
#define PF(x) (.14+2.1*abs(n3(x)-.5))
float cum(vec3 p,float kp){p+=(vec3(n3(p*.17+11.),n3(p*.17+23.),n3(p*.17+37.))-.5)*3.2;p=ROT*p;float v=n3(p*.072+2.)*.46;p=ROT*p;v+=n3(p*.18+7.)*.25;p=ROT*p;v+=mix(PF(p*.40+1.),.5,smoothstep(.5,1.7,kp))*.155;p=ROT*p;v+=mix(PF(p*.95+5.),.5,smoothstep(.2,.7,kp))*.085;p=ROT*p;v+=mix(PF(p*2.3+3.),.5,smoothstep(.08,.28,kp))*.05;return v;}
#endif
vec4 tx(sampler2D t,vec2 u,vec2 dx,vec2 dy){return texture2DGradEXT(t,u,dx,dy);}
void main(){vec3 n=normalize(vP),e=rot*n,V=normalize(cameraPosition-vW);vec2 u=vec2(atan(-e.z,e.x)/6.2831853+.5,asin(clamp(e.y,-1.,1.))/3.14159265+.5),w=vec2(fract(u.x+.5)-.5,u.y);vec2 dx=dFdx(u),dy=dFdy(u);if(abs(dx.x)>.4||abs(dy.x)>.4||fwidth(w.x)<fwidth(u.x)){dx=dFdx(w);dy=dFdy(w);}
vec3 q=e*length(vP);float kp=length(fwidth(q))*.6+1e-4;float mu=max(dot(n,V),0.),sd=dot(n,sun);
#define OC(L,A,S) if(kp<L){float f=1.-smoothstep(L*.12,L*.5,kp);d+=(n3(q/(L)+S)-.5)*A*f;}
#ifdef EARTH
// the Sun's direction along the ground, in the same frame as q (km)
vec3 S=rot*(sun-n*sd);S/=max(length(S),.05);
float d=0.;OC(320.,.34,3.1)OC(110.,.30,1.7)OC(38.,.26,5.3)OC(13.,.20,2.2)OC(4.5,.15,7.7)OC(1.5,.11,4.4)
// the photo has one dot every ten kilometres: from low down, coasts and clouds get their ragged edges from noise
vec2 wu=vec2(0.);if(kp<9.){float f=1.-smoothstep(2.5,9.,kp);vec3 a=ROT*q;wu=vec2(n3(a/26.)-.5,n3(a/26.+9.)-.5)*11.+vec2(n3(a/9.+3.)-.5,n3(a/9.+5.)-.5)*6.;if(kp<2.)wu+=vec2(n3(a/3.1+3.)-.5,n3(a/3.1+5.)-.5)*3.;wu*=f*vec2(1./(40030.*max(.2,cos(asin(clamp(e.y,-1.,1.))))),1./20015.);}
vec2 uw=u+wu;vec3 g=tx(map,uw,dx,dy).rgb;vec4 x=tx(xmap,u+wu*2.2,dx,dy),nm=tx(nmap,uw,dx,dy);float wa=mix(nm.b,smoothstep(.30,.70,nm.b),1.-smoothstep(3.,12.,kp));g*=1.+d*.55*(1.-wa);g=mix(g,g*vec3(.55,.75,1.15),wa*.35);
float c=x.g,cc=smoothstep(.20,.86,c*1.06+d*(.40+1.1*c*(1.-c)))*cl,rel=0.,sh=0.;
if(c>.03){float o=clamp(kp*5.,2.4,60.),b=0.,a=0.;vec3 z=q+S*o;for(int i=0;i<4;i++){float L=i==0?52.:i==1?19.:i==2?7.:2.6;if(kp>L*.5)break;float f=(1.-smoothstep(L*.12,L*.5,kp))*(i==0?.36:i==1?.28:i==2?.13:.05);a+=n3(ROT*q/L+float(i)*3.7)*f;b+=n3(ROT*z/L+float(i)*3.7)*f;}rel=(a-b)*2.6;sh=smoothstep(.20,.86,tx(xmap,u+wu*2.2+vec2(S.x,S.y)*.0004,dx,dy).g*1.06+d*.6)*cl;}
float nr=1.-smoothstep(60.,210.,alt);if(nr>0.&&kp<5.){float t1=cum(q,kp),t2=cum(q+S*1.5,kp),t3=cum(q+S*3.4,kp),up=(1.-nr)*.24,cu=smoothstep(.545+up,.660+up,t1)*cl*(1.-smoothstep(2.4,5.,kp)*.6);rel=mix(rel,(t1-t2)*5.2+(t1-.66)*1.1,cu*(1.-cc*.6));sh=max(sh,smoothstep(.555,.66,t3)*nr*.9);cc=max(cc,cu*.97);}
float day=smoothstep(-.06,.22,sd);vec3 sl=thru(sd+.05)*max(sd*1.02+.03,0.)*1.9;vec3 o=g*sl*(1.-.42*sh*(1.-cc));vec3 r=reflect(-V,n);o+=wa*(1.-cc)*sl*vec3(1.,.93,.8)*(pow(max(dot(r,sun),0.),70.)*.42+pow(max(dot(r,sun),0.),12.)*.07);
float lt=clamp(.80+rel+d*.25+.12*cc,.42,1.32);vec3 cw=mix(vec3(.72,.82,1.),vec3(1.,.985,.96),clamp(lt*1.1-.35,0.,1.))*lt*(sl*.72+vec3(.05,.07,.11)*day);o=mix(o,cw,cc*.96);o+=vec3(1.,.66,.32)*x.r*x.r*3.2*(1.-smoothstep(-.12,.05,sd))*(1.-cc*.8);
float tau=max(am(mu)-exp(-alt/8.4)*am(max(V.y,0.)),0.);o=o*exp(-BR*tau*.62)+scatter(tau,dot(-V,sun),sd)*.62;float dk=length(cameraPosition-vW);o=mix(o,hz,(1.-exp(-pow(dk/3.6,1.25)))*(1.-smoothstep(.35,3.6,alt))*(1.-.45*smoothstep(.15,.9,alt)));
#else
float d=0.;OC(60.,.30,3.1)OC(20.,.26,1.7)OC(7.,.22,5.3)OC(2.4,.18,2.2)OC(.8,.14,7.7)
vec3 g=tx(map,u,dx,dy).rgb;vec3 t=vec3(0.);
for(int i=0;i<3;i++){float L=i==0?46.:i==1?15.:4.6;float f=1.-smoothstep(L*.05,L*.22,kp);if(f<=0.)continue;vec3 p=q/L,b=floor(p);for(int a=0;a<8;a++){vec3 z=b+vec3(float(a&1),float((a>>1)&1),float(a>>2))-.0;vec3 h=vec3(n3(z*7.13+1.3),n3(z*5.71+9.2),n3(z*6.37+4.7));vec3 y=p-(z+(h-.5)*.7);float R=.14+.26*h.x*h.y;float s=length(y)/R;if(s<1.5){float m=(s<1.?-s*1.6:.9*exp(-(s-1.)*7.))*f*.55;t+=normalize(y+1e-5)*m;}}}
vec3 nt=tx(nmap,u,dx,dy).rgb*2.-1.;vec3 E=normalize(cross(vec3(0.,1.,0.),e)),N=cross(e,E);vec3 en=normalize(e+E*nt.x*1.1+N*nt.y*1.1-t*.55+vec3(d,-d,d*.5)*.25);float l=dot(en,rot*sun);float s=max(l,0.)/(max(l,0.)+max(mu,.05))*2.;
vec3 o=pow(g,vec3(1.12))*(1.+d*.5)*s*smoothstep(-.04,.09,sd)*1.75;
#endif
gl_FragColor=vec4(o*k,1.);}` }));
    this.mesh.frustumCulled = false; this.group.add(this.mesh);
    if (E) {
      this.sky = new T.Mesh(new T.SphereGeometry(1, 64, 48), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: this.u, vertexShader: 'varying vec3 v;void main(){v=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}', fragmentShader: `varying vec3 v;uniform vec3 sun;uniform float alt,time,k,fadeN;${NOISE}${AIR}
void main(){vec3 d=normalize(v);float H=mix(8.4,13.,smoothstep(60.,220.,alt)),rc=6371.+alt,s=exp(-alt/H),tau;vec3 tp=vec3(0.,1.,0.);if(d.y>=0.)tau=s*am(d.y);else{float ta=rc*sqrt(max(0.,1.-d.y*d.y))-6371.;tau=max(exp(-max(ta,0.)/H)*2.*am(0.)-s*am(-d.y),0.);tp=normalize(vec3(0.,rc,0.)+d*(-rc*d.y));}
float sy=dot(tp,sun),mu=dot(d,sun);vec3 c=scatter(tau,mu,sy);
if(d.y>.012&&alt<14.){vec2 q=d.xz/(d.y+.12)*(1.-alt/22.);float n=fbm3(vec3(q*1.25+time*.004,2.))*.64+fbm3(vec3(q*4.1-time*.003,7.))*.36;float a=smoothstep(.55,.80,n)*smoothstep(.012,.16,d.y)*(1.-smoothstep(6.,14.,alt))*.72;vec3 w=thru(sy)*(.68+.30*smoothstep(.45,.85,n))*smoothstep(-.12,.1,sy)+pow(max(mu,0.),10.)*.4*thru(sy);c=mix(c,w,a);}
vec3 ex=exp(-BR*tau*.55);float disc=smoothstep(.99994,.99997,mu)*24.+pow(max(mu,0.),1800.)*1.6+pow(max(mu,0.),180.)*.16;c+=disc*ex*vec3(1.,.96,.88)*step(-.02,sy+tau*.02);
c*=1.+.55*exp(-alt/9.);float a=1.-exp(-max(c.r,max(c.g,c.b))*13.);gl_FragColor=vec4(c*k,a);}` })); this.sky.frustumCulled = false; this.sky.renderOrder = -4; this.group.add(this.sky);
    }
  }
  /** put a place on Earth right underneath; -z points along the compass heading */
  over(lat, lon, head = this.head) {
    this.lat = lat; this.lon = lon; this.head = head; const a = lat * D, b = lon * D, h = head * D, up = new V3(Math.cos(a) * Math.cos(b), Math.sin(a), -Math.cos(a) * Math.sin(b)), east = new V3(-Math.sin(b), 0, -Math.cos(b)), north = new V3().crossVectors(up, east), f = north.multiplyScalar(Math.cos(h)).addScaledVector(east, Math.sin(h)), z = f.clone().negate(), x = new V3().crossVectors(up, z);
    this.u.rot.value.set(x.x, up.x, z.x, x.y, up.y, z.y, x.z, up.z, z.z); return this;
  }
  /** colour of the haze near the ground, to melt the ground into the sky */
  haze(out = new T.Color()) { const sy = this.sun.y, am = c => 1 / (c + .034 * Math.exp(-c * 9) + .0005), B = [.05, .12, .3], day = T.MathUtils.smoothstep(sy, -.17, .13); return out.setRGB(...B.map(b => (1 - Math.exp(-b * 26)) * .66 * (Math.exp(-b * am(Math.max(sy, 0)) * .5) * .65 + .35) * day * 1.5)); }
  /** glide along the heading by some km */
  glide(km) { const a = km / this.R, m = this.u.rot.value, r = new T.Matrix3().set(1, 0, 0, 0, Math.cos(a), Math.sin(a), 0, -Math.sin(a), Math.cos(a)); m.multiply(r); }
  update() { this.u.alt.value = this.alt; this.group.position.y = 0; this.mesh.position.y = -(this.R + this.alt); }
  dispose() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.sky?.geometry.dispose(); this.sky?.material.dispose(); }
}
