// Yuri, Neil and Buzz: sculpted suits on a simple skeleton that can wave, hop, climb and float.
import * as T from 'three';
import { model, NOISE, shared } from './gl.js';
const V3 = T.Vector3, clampA = (x, a, b) => Math.max(a, Math.min(b, x));
const decalCanvas = kind => {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  if (kind === 'yuri') { g.fillStyle = '#c3151b'; g.font = '700 178px "Arial Narrow",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.setTransform(1, 0, 0, 1.18, 256, 132); g.fillText('СССР', 0, 6, 470); }
  else { // left half: flag, right half: name tag
    for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#f7f5ef' : '#b22234'; g.fillRect(8, 60 + i * 10, 240, 10); } g.fillStyle = '#2b3565'; g.fillRect(8, 60, 100, 70); g.fillStyle = '#fff'; for (let y = 0; y < 9; y++) for (let x = y % 2; x < 11; x += 2) { g.beginPath(); g.arc(8 + (x + 1) * 100 / 12, 60 + (y + 1) * 7, 2.6, 0, 7); g.fill(); }
    g.fillStyle = '#efeee8'; g.fillRect(268, 92, 236, 62); g.strokeStyle = '#8a8f96'; g.lineWidth = 4; g.strokeRect(268, 92, 236, 62); g.fillStyle = '#1d2a3c'; g.font = '700 34px Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText({ neil: 'N. ARMSTRONG', buzz: 'E. ALDRIN' }[kind] || 'M. COLLINS', 386, 125, 222);
  }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
};
// where the pictures sit on the suit: centre, right, up, size, atlas window
const DEC = { yuri: [[[0, 1.835, .125], [1, 0, 0], [0, .82, -.57], [.150, .070], [0, 0, 1, 1]]], apollo: [[[.378, 1.395, .0], [0, 0, -1], [-.53, .85, 0], [.105, .058], [.015, .22, .485, .77]], [[0, 1.405, .165], [1, 0, 0], [0, 1, 0], [.105, .028], [.515, .38, .985, .65]]] };
/** flowers and dots on headscarves and skirts */
const PATTERN = k => `{float an=atan(vB.x,vB.z+.01),id=vColor.a;if(abs(id-.80)<.025){vec2 g=vec2(an*${k === 'rita' ? '4.1' : '3.0'},vB.y*${k === 'rita' ? '34.' : '25.'});g.x+=floor(g.y)*.5;vec2 f=fract(g)-.5;f.x*=${k === 'rita' ? '.82' : '1.'};float d=length(f),w=fwidth(d)+.01;${k === 'rita' ? 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.90,.84),1.-smoothstep(.20-w,.20+w,d));' : 'float a=atan(f.y,f.x),p=.21+.075*cos(a*5.+floor(g.x)*2.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.32,.09),(1.-smoothstep(.36-w,.36+w,d))*step(.55,cos(a*2.+floor(g.x)*1.7)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.68,.045,.05),1.-smoothstep(p-w,p+w,d));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.62,.08),1.-smoothstep(.075-w,.075+w,d));'}}
if(abs(id-.70)<.025){vec2 g=vec2(an*8.,vB.y*24.);g.x+=floor(g.y)*.5;vec2 f=fract(g)-.5;float d=length(f),w=fwidth(d)+.01;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.82,.92),1.-smoothstep(.15-w,.15+w,d));}}`;
const FOLK = { yuri: 'yuri', anna: 'anna', rita: 'rita' }, plain = k => k === 'anna' || k === 'rita';
function clothMat(kind, deq) {
  const d = plain(kind) ? [] : DEC[kind === 'yuri' ? 'yuri' : 'apollo'], u = { ...shared, dtex: { value: decalCanvas(kind) }, dust: { value: 0 }, dustC: { value: new T.Color('#6f6c68') }, deq: { value: deq } };
  const m = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 1 }); m.userData.u = u;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); s.vertexShader = 'uniform mat4 deq;varying vec3 vB,vBN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=(deq*vec4(position,1.)).xyz;vBN=normal;');
    const f = v => `vec3(${v.map(x => (+x).toFixed(4)).join(',')})`;
    s.fragmentShader = `varying vec3 vB,vBN;uniform sampler2D dtex;uniform float dust;uniform vec3 dustC;${NOISE}\n` + s.fragmentShader
      .replace('#include <color_fragment>', `diffuseColor.rgb*=vColor.rgb;vec3 bn=normalize(vBN);
${plain(kind) ? PATTERN(kind) : ''}
${d.map(([c, r, up, sz, w]) => { const n = new V3(...r).cross(new V3(...up)).normalize(); return `{vec3 o=vB-${f(c)};vec2 q=vec2(dot(o,normalize(${f(r)}))/${sz[0].toFixed(4)},dot(o,normalize(${f(up)}))/${sz[1].toFixed(4)})+.5;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.&&dot(bn,${f(n.toArray())})>.25&&abs(dot(o,${f(n.toArray())}))<.09){vec4 t=texture2D(dtex,mix(vec2(${w[0]},${w[1]}),vec2(${w[2]},${w[3]}),q));diffuseColor.rgb=mix(diffuseColor.rgb,t.rgb*(.75+.25*vColor.g),t.a);}}`; }).join('\n')}
if(dust>0.){float h=(1.-smoothstep(.05,.95,vB.y))*.85+.18;float q=n3(vB*9.)*.6+n3(vB*31.)*.4;diffuseColor.rgb=mix(diffuseColor.rgb,dustC*(.7+.5*q),clamp(h*(.55+q),0.,.92)*dust);}`)
      .replace('#include <emissivemap_fragment>', kind === 'yuri' ? '#include <emissivemap_fragment>\n{float fz=smoothstep(1.575,1.60,vB.y)*(1.-smoothstep(.100,.112,length(vec2(vB.x,vB.z-.005))));totalEmissiveRadiance+=diffuseColor.rgb*fz*.42;}' : '#include <emissivemap_fragment>')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vColor.a,.05,1.);')
      .replace('#include <normal_fragment_maps>', `{float fw=length(fwidth(vB));float k=smoothstep(.0022,.0005,fw)*step(.68,vColor.a);if(k>0.){vec3 p=vB*430.;float a=n3(p);vec3 g=vec3(n3(p+vec3(1.2,0.,0.))-a,n3(p+vec3(0.,1.2,0.))-a,n3(p+vec3(0.,0.,1.2))-a);normal=normalize(normal-(viewMatrix*vec4(g,0.)).xyz*.30*k);}}`);
  };
  m.customProgramCacheKey = () => 'cloth-' + (plain(kind) ? kind : kind === 'yuri' ? 'y' : 'a'); return m;
}
let eyeT = null; const eyeTex = () => { if (eyeT) return eyeT; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), w = g.createRadialGradient(128, 128, 60, 128, 128, 128); w.addColorStop(0, '#fbf7f1'); w.addColorStop(1, '#d9c3b6'); g.fillStyle = w; g.fillRect(0, 0, 256, 256); const G = (r, f, x = 128, y = 128) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }; G(57, '#2f4a66'); const h = g.createRadialGradient(128, 128, 18, 128, 128, 54); h.addColorStop(0, '#b5cbd6'); h.addColorStop(.55, '#7fa2b8'); h.addColorStop(1, '#4c7391'); G(54, h); G(23, '#08090d'); G(8, '#fff', 146, 106); eyeT = new T.CanvasTexture(c); eyeT.colorSpace = T.SRGBColorSpace; return eyeT; };

// ---- poses: [x, y, z] turns for each bone; left side given, right side mirrored unless named ----
const POSE = {
  stand: { arm: [.06, 0, -.44], fore: [-.42, -.45, .06], hand: [0, -.75, 0], thigh: [-.03, 0, .03], shin: [.08, 0, 0], spine: [.04, 0, 0] },
  wave: { arm: [.06, 0, -.44], fore: [-.42, -.45, 0], hand: [0, -.75, 0], armR: [-.15, 0, -1.72], foreR: [-.1, 0, -.62], handR: [0, 0, 0], thigh: [-.03, 0, .03], shin: [.08, 0, 0] },
  up: { arm: [-.2, 0, 1.75], fore: [-.1, 0, .35], thigh: [-.1, 0, .06], shin: [.2, 0, 0], spine: [-.05, 0, 0] },
  crouch: { arm: [.35, 0, -.25], fore: [-.55, -.35, 0], hand: [0, -.6, 0], thigh: [-.95, 0, .06], shin: [1.45, 0, 0], foot: [-.48, 0, 0], spine: [.42, 0, 0], head: [-.25, 0, 0], drop: .235 },
  fly: { arm: [-.25, 0, .18], fore: [-.5, -.35, .05], hand: [0, -.6, 0], thigh: [-.45, 0, .10], shin: [.75, 0, 0], foot: [.25, 0, 0], spine: [.14, 0, 0], thighR: [-.12, 0, -.08], shinR: [.55, 0, 0] },
  float: { arm: [-.55, .1, .05], fore: [-.8, -.35, .1], hand: [0, -.6, 0], thigh: [-.55, 0, .12], shin: [.85, 0, 0], foot: [.35, 0, 0], spine: [.10, 0, 0], head: [-.05, 0, 0] },
  sit: { arm: [-.45, 0, -.52], fore: [-1.05, 0, .10], thigh: [-1.45, 0, .05], shin: [1.40, 0, 0], spine: [.0, 0, 0] },
  climb: { arm: [-1.65, 0, -.35], fore: [-.9, 0, .1], thigh: [-.5, 0, .06], shin: [.9, 0, 0], spine: [-.05, 0, 0] },
  salute: { arm: [.06, 0, -.44], fore: [-.42, -.45, 0], hand: [0, -.75, 0], armR: [-.45, 0, -.55], foreR: [-1.9, 0, -.55], handR: [0, .3, 0], thigh: [-.03, 0, .03], shin: [.08, 0, 0] },
  hold: { arm: [.06, 0, -.44], fore: [-.42, -.45, 0], hand: [0, -.75, 0], armR: [-1.15, 0, .30], foreR: [-.75, 0, .15], handR: [0, .9, 0], thigh: [-.05, 0, .04], shin: [.1, 0, 0], spine: [.06, 0, 0] },
  dig: { arm: [-.7, 0, -.45], fore: [-.5, 0, 0], thigh: [-.7, 0, .10], shin: [1.05, 0, 0], foot: [-.35, 0, 0], spine: [.75, 0, 0], head: [-.35, 0, 0], drop: .13 },
  drink: { arm: [.06, 0, -.44], fore: [-.42, -.45, 0], hand: [0, -.75, 0], armR: [-1.05, 0, .10], foreR: [-1.95, 0, -.30], handR: [0, .5, 0], thigh: [-.03, 0, .03], shin: [.08, 0, 0], head: [-.12, 0, 0] },
  give: { arm: [-1.0, 0, -.25], fore: [-.75, -.2, .1], hand: [0, -.3, 0], thigh: [-.05, 0, .04], shin: [.1, 0, 0], spine: [.12, 0, 0] },
  dip: { arm: [.1, 0, -.35], fore: [-.5, -.4, 0], hand: [0, -.7, 0], thigh: [-.36, 0, .03], shin: [.62, 0, 0], foot: [-.26, 0, 0], spine: [.14, 0, 0], drop: .055 },
  shy: { arm: [-.55, 0, .30], fore: [-1.75, 0, .35], hand: [0, -.4, 0], thigh: [-.10, 0, -.02], shin: [.18, 0, 0], spine: [.10, 0, 0], head: [.10, 0, 0] },
  chute: { arm: [-.3, 0, 1.9], fore: [-.2, 0, .5], thigh: [-.25, 0, .08], shin: [.45, 0, 0] },
};
const LR = ['arm', 'fore', 'hand', 'thigh', 'shin', 'foot'];
const Q = Array.from({ length: 8 }, () => new V3()), X = new V3(), Y = new V3(), Z = new V3(), MB = new T.Matrix4();
/** a turn that takes y along `dir` and z towards `side` */
const basis = (dir, side) => { Y.copy(dir).normalize(); Z.copy(side).addScaledVector(Y, -side.dot(Y)).normalize(); X.crossVectors(Y, Z); return new T.Quaternion().setFromRotationMatrix(MB.makeBasis(X, Y, Z)); };
export class Astro {
  constructor(kind) { this.kind = kind; this.group = new T.Group(); this.t = Math.random() * 9; this.pose = 'stand'; this.w = { stand: 1 }; this.blend = 5; this.look = new T.Vector2(); this.dust = { value: 0 }; this.gait = 0; this.gk = 0; this.ready = this.load(); this.blink = 2; }
  async load() {
    const src = await model(FOLK[this.kind] || 'apollo'); let sk; src.traverse(o => { if (o.isSkinnedMesh && !sk) sk = o; });
    const names = sk.skeleton.bones.map(b => b.name), B = {}; for (const b of sk.skeleton.bones) { const n = new T.Bone(); n.name = b.name; n.position.copy(b.position); B[b.name] = n; } for (const b of sk.skeleton.bones) if (b.parent?.isBone) B[b.parent.name].add(B[b.name]);
    const h0 = sk.skeleton.bones[0], deq = sk.skeleton.boneInverses[0].clone().premultiply(new T.Matrix4().makeTranslation(h0.position)); const skel = new T.Skeleton(names.map(n => B[n]), sk.skeleton.boneInverses); this.B = B; this.root = B.hips; this.y0 = B.hips.position.y; this.body = new T.Group(); this.group.add(this.body); this.body.add(B.hips); B.hips.userData.y = this.y0;
    src.traverse(o => {
      if (!o.isSkinnedMesh) return; const k = o.material.name; let m;
      if (k === 'cloth') { m = clothMat(this.kind, deq); this.cloth = m; } else if (k === 'metal') m = new T.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: .28 }); else if (k === 'visor') m = new T.MeshStandardMaterial({ color: '#f0a92c', metalness: 1, roughness: .07, envMapIntensity: 1.25 }); else m = new T.MeshStandardMaterial({ color: '#dfeaff', metalness: 0, roughness: .02, transparent: true, opacity: .13, depthWrite: false, envMapIntensity: 1.2 });
      const c = new T.SkinnedMesh(o.geometry, m); c.userData.keep = 1; c.bindMode = o.bindMode; c.bind(skel, o.bindMatrix); c.frustumCulled = false; c.castShadow = k !== 'glass'; c.receiveShadow = k === 'cloth'; c.position.copy(o.position); c.quaternion.copy(o.quaternion); c.scale.copy(o.scale); if (k === 'glass') { c.renderOrder = 4; this.glass = c; } if (k === 'visor') this.visor = c; this.body.add(c);
    });
    if (plain(this.kind)) for (const k of ['armL', 'armR']) this.B[k].position.x *= .84; if (FOLK[this.kind]) this.eyes(); if (this.kind === 'rita') { this.group.scale.setScalar(.66); this.B.head.scale.setScalar(1.30); for (const e of this.eye) e.scale.setScalar(1.12); }
    this.apply(1); return this;
  }
  eyes() {
    const r = .0142, g = new T.SphereGeometry(r, 32, 22), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / (2 * r) + .5, p.getY(i) / (2 * r) + .5); const m = new T.MeshStandardMaterial({ map: eyeTex(), roughness: .16, emissive: '#ffffff', emissiveMap: eyeTex(), emissiveIntensity: .25 }), lg = new T.SphereGeometry(r + .0005, 28, 14, 0, 6.2832, 0, 1.62), lm = new T.MeshStandardMaterial({ color: '#e2a988', roughness: .6, emissive: '#e2a988', emissiveIntensity: .3 }); this.lids = []; this.eye = [];
    for (const x of [-1, 1]) { const e = new T.Mesh(g, m), l = new T.Mesh(lg, lm); e.position.set(.0318 * x, 1.708, .0725).sub(new V3(0, 1.545, -.005)); l.position.copy(e.position); l.rotation.x = -.62; this.B.head.add(e, l); this.eye.push(e); this.lids.push(l); }
  }
  set(name, speed = 5) { this.pose = name; this.blend = speed; return this; }
  /** walking: 0 = standing still, 1 = full stride */
  walk(k, speed = 1) { this.gk = k; this.gs = speed; }
  apply(dt) {
    const B = this.B; if (!B) return; for (const k in POSE) { const t = k === this.pose ? 1 : 0; this.w[k] = (this.w[k] || 0) + (t - (this.w[k] || 0)) * Math.min(1, dt * this.blend); }
    let sum = 0; for (const k in this.w) sum += this.w[k]; const acc = {}; let drop = 0; const add = (b, v, w) => { const a = acc[b] ||= [0, 0, 0]; a[0] += v[0] * w; a[1] += v[1] * w; a[2] += v[2] * w; };
    for (const k in this.w) { const w = this.w[k] / sum; if (w < .002) continue; const p = POSE[k]; drop += (p.drop || 0) * w; for (const n of ['hips', 'spine', 'head']) if (p[n]) add(n, p[n], w); for (const n of LR) { const l = p[n]; if (l) { add(n + 'L', l, w); } const r = p[n + 'R'] || (l && [l[0], -l[1], -l[2]]); if (r) add(n + 'R', r, w); } }
    const t = this.t, br = Math.sin(t * 1.5); add('spine', [br * .012, Math.sin(t * .6) * .03, 0], 1); add('armL', [br * .02, 0, 0], 1); add('armR', [-br * .015, 0, 0], 1); add('head', [this.look.y + Math.sin(t * .47) * .03, this.look.x + Math.sin(t * .31) * .08, 0], 1);
    const wv = this.w.wave / sum; if (wv > .01) { add('foreR', [0, 0, Math.sin(t * 7.5) * .36], wv); add('spine', [0, 0, .05], wv); }
    const fl = (this.w.float || 0) / sum; if (fl > .01) { add('armL', [Math.sin(t * .8) * .14, 0, Math.sin(t * .63) * .12], fl); add('armR', [Math.sin(t * .7 + 2) * .14, 0, Math.sin(t * .56 + 1) * .12], fl); add('thighL', [Math.sin(t * .5) * .10, 0, 0], fl); add('thighR', [Math.sin(t * .55 + 1.4) * .12, 0, 0], fl); }
    const cl = (this.w.climb || 0) / sum; if (cl > .01) { const s = Math.sin(this.gait * 3.1416); add('armL', [-.35 * s, 0, 0], cl); add('armR', [.35 * s, 0, 0], cl); add('thighL', [-.5 * Math.max(0, s), 0, 0], cl); add('shinL', [.5 * Math.max(0, s), 0, 0], cl); add('thighR', [-.5 * Math.max(0, -s), 0, 0], cl); add('shinR', [.5 * Math.max(0, -s), 0, 0], cl); }
    if (this.gk > .01) { const g = this.gait * 6.2832, s = Math.sin(g), c = Math.cos(g), k = this.gk; add('thighL', [-.50 * s, 0, 0], k); add('thighR', [.50 * s, 0, 0], k); add('shinL', [.55 * Math.max(0, c) + .1, 0, 0], k); add('shinR', [.55 * Math.max(0, -c) + .1, 0, 0], k); add('armL', [.40 * s, 0, .1], k); add('armR', [-.40 * s, 0, -.1], k); add('spine', [.07, .08 * s, 0], k); drop += .02 * k * Math.abs(c); }
    for (const n in B) { const a = acc[n] || [0, 0, 0], b = B[n]; if (n === 'hips') { b.rotation.set(a[0], a[1], a[2]); b.position.y = this.y0 - drop; } else b.rotation.set(a[0], a[1], a[2]); }
    if (this.lids) { this.blink -= dt; const o = this.blink < .14 ? Math.sin(Math.max(0, this.blink) / .14 * 3.1416) : 0; if (this.blink < 0) this.blink = 2 + Math.random() * 3.5; for (const l of this.lids) l.rotation.x = -.62 + o * 1.82; const ex = clampA(this.look.x * .5 + Math.sin(t * .31) * .12, -.4, .4); for (const e of this.eye) e.rotation.set(Math.sin(t * .23) * .05, ex, 0); }
    if (this.cloth) this.cloth.userData.u.dust.value = this.dust.value;
  }
  update(dt) { this.t += dt; if (this.gk > .01) this.gait += dt * (this.gs || 1); this.apply(dt); }
  /** put a hand or a foot exactly somewhere in the world; the elbow or knee bends towards pole. Call after update() */
  reach(limb, side, to, pole, k = 1) {
    const [a, m, e] = (limb === 'arm' ? ['arm', 'fore', 'hand'] : ['thigh', 'shin', 'foot']).map(n => this.B?.[n + side]); if (!a) return; a.updateWorldMatrix(true, false); const P = Q[0].setFromMatrixPosition(a.matrixWorld), la = m.position.length(), lb = e.position.length(), d = Q[1].copy(to).sub(P), L = clampA(d.length(), Math.abs(la - lb) + .02, la + lb - .004); d.normalize(); const c = clampA((la * la + L * L - lb * lb) / (2 * la * L), -1, 1), p = Q[2].copy(pole).addScaledVector(d, -pole.dot(d)).normalize(), K = Q[3].copy(P).addScaledVector(d, la * c).addScaledVector(p, la * Math.sqrt(1 - c * c)), E = Q[4].copy(P).addScaledVector(d, L);
    const turn = (b, child, from, at) => { const w = basis(Q[5].copy(at).sub(from), p), r = basis(Q[6].copy(child.position), Q[7].set(0, limb === 'arm' ? -.35 : 0, limb === 'arm' ? -1 : 1)); b.parent.updateWorldMatrix(true, false); const q = b.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(w).multiply(r.invert()); if (k < 1) b.quaternion.slerp(q, k); else b.quaternion.copy(q); b.updateWorldMatrix(false, false); }; turn(a, m, P, K); turn(m, e, K, E);
  }
  /** where a hand is, in the world */
  hand(side, v = new V3()) { const b = this.B?.['hand' + side]; if (!b) return v; b.updateWorldMatrix(true, false); return v.set(side === 'L' ? .03 : -.03, -.08, .02).applyMatrix4(b.matrixWorld); }
}
