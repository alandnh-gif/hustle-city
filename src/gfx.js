/* Bildeffekte: Nebel mit Sonnenlicht, Leuchten, Pfuetzen mit Spiegelung, Regen, Brandung, Bodenschatten. */
import * as THREE from 'three';
import { G } from './state.js';
import { rnd, hyp, clamp, damp, lerp, canvas, tex, noise3 } from './util.js';
import { SEA, BEACH } from './layout.js';
import { SKYF } from './sky.js';

/* Alle Materialien teilen sich Sonnenrichtung und Naesse */
export const SH = { uDach: { value: new THREE.Vector4() }, uDaH: { value: new THREE.Vector2() }, uSunD: { value: new THREE.Vector3(0, 1, 0) }, uSunC: { value: new THREE.Color() }, uHaze: { value: .5 }, uSN: { value: 8 }, uSW: { value: .01 }, uFM: { value: new THREE.Matrix4() }, uFT: { value: null }, uFO: { value: 0 }, uUl: { value: 0 } };
THREE.Material.prototype.onBeforeCompile = function (s) { Object.assign(s.uniforms, SH); };
/* Baeume und Kleinteile direkt vor der Kamera werden durchsichtig (Punktmuster), damit sie die Sicht nicht versperren */
export const nearFade = m => { m.onBeforeCompile = s => { Object.assign(s.uniforms, SH); s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'float nf = length(vViewPosition); if (nf < 3.5) { vec2 nq = floor(gl_FragCoord.xy); if (smoothstep(1.8, 3.5, nf) < fract(52.9829189 * fract(dot(nq, vec2(.06711056, .00583715)))) + .02) discard; }\n#include <map_fragment>'); }; m.customProgramCacheKey = () => 'nf'; return m; };
const C = THREE.ShaderChunk;
C.fog_pars_vertex = '#ifdef USE_FOG\nvarying float vFogDepth;varying vec3 vFogV;\n#endif';
C.fog_vertex = '#ifdef USE_FOG\nvFogDepth=-mvPosition.z;vFogV=transpose(mat3(viewMatrix))*mvPosition.xyz;\n#endif';
C.fog_pars_fragment = '#ifdef USE_FOG\nuniform vec3 fogColor;varying float vFogDepth;varying vec3 vFogV;uniform float fogNear;uniform float fogFar;uniform vec3 uSunD;uniform vec3 uSunC;uniform float uHaze;\n#endif';
C.fog_fragment = `#ifdef USE_FOG
float fd=length(vFogV);vec3 fdir=vFogV/max(fd,.001);float fh=max(0.,cameraPosition.y+vFogV.y);
float ff=1.-exp(-pow(max(0.,fd-fogNear)/fogFar,1.25)*2.4);ff+=(1.-ff)*uHaze*(1.-exp(-fd*.006))*exp(-fh*.09);
vec3 fc=mix(fogColor,uSunC,clamp(pow(max(dot(fdir,uSunD),0.),7.)*.7,0.,.75));
gl_FragColor.rgb=mix(gl_FragColor.rgb,fc,clamp(ff,0.,1.));
#endif`;

/* Weiche Schatten: nah am Ding scharf, weiter weg breit; ausserhalb des Nahbereichs hilft die Fernkarte */
{ const k = C.shadowmap_pars_fragment, a = k.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'), b = k.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )'); let q = k.slice(0, a) + `#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
float ph=6.2831853*fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));float zb=0.,nb=0.,W=uSW;vec2 tx=1./shadowMapSize;
float nS=uSN;for(float i=0.;i<nS*.5;i+=1.){float r=sqrt((i+.5)/(nS*.5))*W*.75,q=i*2.3999632+ph;vec2 o=vec2(cos(q),sin(q))*r;float z=unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+o));if(z<shadowCoord.z){zb+=z;nb+=1.;}}
if(nb>.5){float pn=clamp((shadowCoord.z-zb/nb)*329.*.034,.045,.85)*W;pn=max(pn,tx.x*1.15);float s=0.;for(float i=0.;i<nS;i+=1.){float r=sqrt((i+.5)/nS)*pn,q=i*2.3999632+ph;s+=texture2DCompare(shadowMap,shadowCoord.xy+vec2(cos(q),sin(q))*r,shadowCoord.z);}shadow=s/nS;}else{float s=0.;for(float i=0.;i<4.;i+=1.){float q=i*1.5708+ph;s+=texture2DCompare(shadowMap,shadowCoord.xy+vec2(cos(q),sin(q))*tx*1.2,shadowCoord.z);}shadow=s*.25;}
#ifndef OHNE_FERNE
vec2 eg=abs(shadowCoord.xy-.5)*2.;float ed=smoothstep(.86,1.,max(eg.x,eg.y));if(ed>0.)shadow=mix(shadow,uFO>.5?ferne():1.,ed);
#endif
` + k.slice(b); q = q.replace('return mix( 1.0, shadow, shadowIntensity );', `#ifndef OHNE_FERNE
if(!frustumTest&&uFO>.5)shadow=ferne();
#endif
return mix( 1.0, shadow, shadowIntensity );`).replace('float getShadow(', `uniform float uSN,uSW,uFO;uniform mat4 uFM;uniform sampler2D uFT;
#ifndef OHNE_FERNE
float ferne(){vec3 wp=cameraPosition-transpose(mat3(viewMatrix))*vViewPosition;vec3 c=(uFM*vec4(wp,1.)).xyz;if(c.x<.004||c.x>.996||c.y<.004||c.y>.996||c.z>1.)return 1.;c.z-=.0022;vec2 p=c.xy*1536.-.5,f=fract(p),b=(floor(p)+.5)/1536.;float o=1./1536.;
vec4 g=vec4(step(c.z,unpackRGBAToDepth(texture2D(uFT,b))),step(c.z,unpackRGBAToDepth(texture2D(uFT,b+vec2(o,0.)))),step(c.z,unpackRGBAToDepth(texture2D(uFT,b+vec2(0.,o)))),step(c.z,unpackRGBAToDepth(texture2D(uFT,b+vec2(o,o)))));vec2 e=abs(c.xy-.5)*2.;return mix(mix(mix(g.x,g.y,f.x),mix(g.z,g.w,f.x),f.y),1.,smoothstep(.85,.98,max(e.x,e.y)));}
#endif
float getShadow(`); C.shadowmap_pars_fragment = q; }
/* Fernkarte: Haeuser und Berge werden nur alle paar Sekunden von der Sonne aus gezeichnet */
export class FarShadow {
  constructor() { this.R = 300; this.c = new THREE.OrthographicCamera(-300, 300, 300, -300, 10, 1400); this.c.layers.set(1); this.m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); this.m.onBeforeCompile = () => { }; this.p = new THREE.Vector3(9e9, 0, 0); this.d = new THREE.Vector3(); this.T = 0; }
  update(dt, force) {
    if (!G.env || !G.world) return; const on = G.quality > 1 && G.camera.position.y < 190; SH.uFO.value = on && this.rt ? 1 : 0; if (!on) return; if (!this.rt) { this.rt = new THREE.WebGLRenderTarget(1536, 1536, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); SH.uFT.value = this.rt.texture; }
    this.T -= dt; const E = G.env, C = G.camera.position, far = hyp(C.x - this.p.x, C.z - this.p.z) > 70, turn = this.d.dot(E.dir) < .99985; if (!(far && this.T < 0 || turn && this.T < -1.5 || force && (far || turn))) return; this.T = 1.2; this.p.copy(C); this.d.copy(E.dir);
    const c = this.c, k = 600 / 1536, x = Math.round((C.x + G.cf.x * 110) / 20) * 20, z = Math.round((C.z + G.cf.z * 110) / 20) * 20; c.position.set(x, 0, z).addScaledVector(E.dir, 700); c.lookAt(x, 0, z); c.updateMatrixWorld(); void k; SH.uFM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const R = G.renderer, S = G.scene, au = R.shadowMap.autoUpdate, o = R.getRenderTarget(), cc = R.getClearColor(new THREE.Color()), ca = R.getClearAlpha(), ne = S.environment; const hid = []; for (const l of G.world.mod.list) if (l.near.layers.isEnabled(1)) { hid.push([l.near, l.near.visible]); l.near.visible = l.far ? false : true; if (l.far) { hid.push([l.far, l.far.visible]); l.far.visible = true; } } for (const q of G.world.meshes) if (q.m.layers.isEnabled(1) && !q.high && ['brick', 'plaster', 'panel', 'tower', 'grid'].includes(q.k)) { hid.push([q.m, q.m.visible]); q.m.visible = true; }
    E.dome.visible = false; S.overrideMaterial = this.m; R.shadowMap.autoUpdate = false; R.setRenderTarget(this.rt); R.setClearColor('#fff', 1); R.clear(); R.render(S, c); S.overrideMaterial = null; E.dome.visible = true; R.shadowMap.autoUpdate = au; R.setClearColor(cc, ca); R.setRenderTarget(o); S.environment = ne; for (const [m, v] of hid) m.visible = v; SH.uFO.value = 1;
  }
}

const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; qs.add(quad);
const V = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', sm = (f, un) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: f, uniforms: un, depthTest: false, depthWrite: false, fog: false });
const SV = new THREE.Vector3(), smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export class Post {
  constructor() {
    this.ok = !!G.renderer.extensions.get('EXT_color_buffer_float') || !!G.renderer.extensions.get('EXT_color_buffer_half_float');
    this.bright = sm('uniform sampler2D t;uniform vec2 p;varying vec2 u;void main(){vec3 c=vec3(0.);for(int i=-1;i<2;i+=2)for(int j=-1;j<2;j+=2)c+=min(texture2D(t,u+vec2(i,j)*p).rgb,vec3(6.));c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.95,1.9,l),1.);}', { t: { value: null }, p: { value: new THREE.Vector2() } });
    this.blur = sm('uniform sampler2D t;uniform vec2 d;varying vec2 u;void main(){vec3 c=texture2D(t,u).rgb*.227;c+=(texture2D(t,u+d*1.385).rgb+texture2D(t,u-d*1.385).rgb)*.316;c+=(texture2D(t,u+d*3.231).rgb+texture2D(t,u-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}', { t: { value: null }, d: { value: new THREE.Vector2() } });
    /* Dunkle Ecken: aus dem Tiefenbild, halbe Aufloesung */
    this.ao = sm(`uniform sampler2D z;uniform vec2 px,pr;uniform float n,f,N;varying vec2 u;float D(vec2 p){float d=texture2D(z,p).r;return n*f/(f-d*(f-n));}vec3 P(vec2 p){float d=D(p);return vec3((p*2.-1.)*pr*d,-d);}
void main(){float d=D(u);if(d>130.){gl_FragColor=vec4(1.,d,0.,1.);return;}vec3 p=P(u);vec3 l=p-P(u-vec2(px.x,0.)),r=P(u+vec2(px.x,0.))-p,b=p-P(u-vec2(0.,px.y)),t=P(u+vec2(0.,px.y))-p;vec3 dx=abs(l.z)<abs(r.z)?l:r,dy=abs(b.z)<abs(t.z)?b:t;vec3 nn=normalize(cross(dx,dy));float a=6.2831*fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))),R=mix(.75,2.2,smoothstep(8.,70.,d)),o=0.;
for(float i=0.;i<N;i+=1.){float q=(i+.5)/N,g=i*2.3999632+a;vec2 s=vec2(cos(g),sin(g))*sqrt(q)*R/d/pr*.5;s=clamp(s,-.12,.12);vec3 v=P(u+s)-p;float vv=dot(v,v),vn=dot(v,nn)-.012*d*.12-.015;o+=max(vn,0.)/(sqrt(vv)+.05)*smoothstep(R*R*2.2,0.,vv);}
float k=clamp(1.-o/N*2.7,0.,1.);gl_FragColor=vec4(k,d,0.,1.);}`, { z: { value: null }, px: { value: new THREE.Vector2() }, pr: { value: new THREE.Vector2() }, n: { value: .1 }, f: { value: 1000 }, N: { value: 8 } });
    this.aob = sm('uniform sampler2D t;uniform vec2 d;varying vec2 u;void main(){vec2 c=texture2D(t,u).rg;float s=c.x,w=1.;for(float i=-3.;i<3.5;i+=1.){if(i==0.)continue;vec2 q=texture2D(t,u+d*i).rg;float k=exp(-i*i*.14)*smoothstep(.09,.0,abs(q.y-c.y)/c.y);s+=q.x*k;w+=k;}gl_FragColor=vec4(s/w,c.y,0.,1.);}', { t: { value: null }, d: { value: new THREE.Vector2() } });
    /* Sonnenstrahlen: helle Himmelspunkte werden von der Sonne weg verwischt */
    this.ray = sm('uniform sampler2D z,t;uniform vec2 s;uniform float k;varying vec2 u;void main(){vec2 d=(s-u)*.93/26.;vec2 p=u+d*fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00583))));float a=0.,w=1.;for(int i=0;i<26;i++){if(p.x>0.&&p.x<1.&&p.y>0.&&p.y<1.){float q=step(.99999,texture2D(z,p).r);vec2 e=(p-s)*vec2(1.6,1.);a+=q*w*exp(-dot(e,e)*9.);}w*=.955;p+=d;}gl_FragColor=vec4(vec3(a/15.*k),1.);}', { z: { value: null }, t: { value: null }, s: { value: new THREE.Vector2() }, k: { value: 0 } });
    const mixN = ul => sm(`${ul ? '#define ULTRA\nuniform sampler2D ey;uniform vec2 pz;' : ''}uniform sampler2D t,a,b,o,r;uniform float k,w,ex,oa,uw,zeit,nacht;uniform vec3 rc,wc;varying vec2 u;void main(){vec2 q0=u;if(uw>0.)q0+=vec2(sin(u.y*17.+zeit*1.7),cos(u.x*14.+zeit*1.4))*.0042*uw;vec3 c=texture2D(t,q0).rgb;
#ifdef ULTRA
{vec3 e=(texture2D(t,q0+vec2(pz.x,0.)).rgb+texture2D(t,q0-vec2(pz.x,0.)).rgb+texture2D(t,q0+vec2(0.,pz.y)).rgb+texture2D(t,q0-vec2(0.,pz.y)).rgb)*.25;c=max(c+clamp(c-e,-.12,.12)*.55/(1.+max(c.r,max(c.g,c.b))),vec3(0.));vec4 A=texture2D(o,q0);float l0=dot(c,vec3(.3,.59,.11)),s=oa*mix(1.,.4,smoothstep(.5,2.,l0));vec3 al=c/max(max(c.r,max(c.g,c.b)),.08);c*=mix(vec3(1.),mix(vec3(.07,.07,.095),vec3(1.),A.a),s);c+=A.rgb*al*.62*oa;}
#else
if(oa>0.){vec2 A=texture2D(o,q0).rg;float l0=dot(c,vec3(.3,.59,.11));float s=oa*(1.-smoothstep(60.,125.,A.y))*mix(1.,.45,smoothstep(.5,2.,l0));c*=mix(vec3(1.),mix(vec3(.10,.10,.13),vec3(1.),A.x),s);}
#endif
c+=texture2D(a,q0).rgb*k+texture2D(b,q0).rgb*k*1.25+texture2D(r,q0).r*rc;
#ifdef ULTRA
c*=clamp(pow(.30/max(texture2D(ey,vec2(.5)).r,.01),.34),.80,1.32);
#endif
float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.10);c*=mix(vec3(.95,.995,1.07),vec3(1.035,1.,.955),smoothstep(0.,.65,l));c=max(c,vec3(0.));{vec3 q=min(c,vec3(1.));c=mix(c,q*q*(3.-2.*q)+max(c-1.,vec3(0.)),.10);}if(uw>0.){c=mix(c,c*wc*1.9+wc*.05,uw*.7);}vec2 q=u-.5;c*=1.07-dot(q,q)*.62;gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy+fract(zeit)*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*mix(.006,.018,nacht);}`, { t: { value: null }, a: { value: null }, b: { value: null }, o: { value: null }, r: { value: null }, k: { value: .5 }, w: { value: 0 }, ex: { value: 1 }, oa: { value: 0 }, uw: { value: 0 }, zeit: { value: 0 }, nacht: { value: 0 }, rc: { value: new THREE.Color(0, 0, 0) }, wc: { value: new THREE.Color('#1f7f8c') }, ey: { value: null }, pz: { value: new THREE.Vector2() } }); this.mixA = mixN(false); this.mix = this.mixA; this.mixN = mixN;
  }
  size(w, h) { this.free(); if (!this.ok || !G.quality) return; const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }, T = (d, x = {}) => new THREE.WebGLRenderTarget(Math.max(2, w / d | 0), Math.max(2, h / d | 0), { ...o, depthBuffer: false, ...x }); this.a = T(1, { samples: G.quality > 1 ? 4 : 2, depthBuffer: true }); this.b = [T(4), T(4), T(10), T(10)]; if (G.quality > 1) { const D = this.a.depthTexture = new THREE.DepthTexture(this.a.width, this.a.height, THREE.UnsignedIntType); D.minFilter = D.magFilter = THREE.NearestFilter; const N = { minFilter: THREE.LinearFilter }; this.o = [T(2, N), T(2, N), T(5)]; if (G.quality > 2) { this.ul ||= new this.Ul(); this.mixU ||= this.mixN(true); this.ul.size(w, h, T); } } this.mix = G.quality > 2 && this.ul ? this.mixU : this.mixA; SH.uUl.value = G.quality > 2 ? 1 : 0; }
  free() { this.ul?.frei(); for (const t of [this.a, ...(this.b || []), ...(this.o || [])]) t?.dispose(); this.a?.depthTexture?.dispose(); this.a = null; this.b = null; this.o = null; }
  pass(m, to) { quad.material = m; G.renderer.setRenderTarget(to); G.renderer.render(qs, qc); }
  strahlen(m) { const C = G.camera, q = this.o[2]; 
      const E = G.env, v = SV.copy(E.dir).multiplyScalar(500).add(C.position).project(C), f = E.dir.dot(G.cf); if (f > .15 && G.night < .5 && !G.room && Math.abs(v.x) < 1.6 && Math.abs(v.y) < 1.9) { const r = this.ray.uniforms, lo = 1 - clamp(E.dir.y / .75, 0, 1); r.z.value = this.a.depthTexture; r.s.value.set(v.x * .5 + .5, v.y * .5 + .5); r.k.value = smoothstep(.15, .6, f) * (1 - G.rain) * (.30 + lo * .75); this.pass(this.ray, q); m.r.value = q.texture; m.rc.value.copy(E.sc).multiplyScalar(.55 * (1 - G.night * 2)); } }
  render() {
    const R = G.renderer; if (!this.a) { R.setRenderTarget(null); R.render(G.scene, G.camera); return; }
    R.setRenderTarget(this.a); R.render(G.scene, G.camera); const au = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; const [a, b, c, d] = this.b, s = (t, x, y) => { this.blur.uniforms.t.value = t.texture; this.blur.uniforms.d.value.set(x / t.width, y / t.height); };
    this.bright.uniforms.t.value = this.a.texture; this.bright.uniforms.p.value.set(1 / this.a.width, 1 / this.a.height); this.pass(this.bright, a); s(a, 1, 0); this.pass(this.blur, b); s(b, 0, 1); this.pass(this.blur, a); s(a, 1.6, 0); this.pass(this.blur, c); s(c, 0, 1); this.pass(this.blur, d); s(d, 1.6, 0); this.pass(this.blur, c); s(c, 0, 1.6); this.pass(this.blur, d);
    const m = this.mix.uniforms; m.oa.value = 0; m.rc.value.setRGB(0, 0, 0); m.zeit.value = G.t || 0; m.nacht.value = G.night || 0; m.uw.value = G.tauch || 0;
    const ul = G.quality > 2 && this.ul?.g ? this.ul : null, dt = Math.min(.1, Math.max(.001, (G.t || 0) - (this.t0 || 0))); this.t0 = G.t || 0; let bild = this.a;
    if (ul) { m.o.value = ul.licht(this, this.a).texture; m.oa.value = G.room ? .7 : .9; bild = ul.linse(this, this.a, dt); m.ey.value = ul.augen(this, d, dt).texture; m.pz.value.set(1 / this.a.width, 1 / this.a.height); this.strahlen(m); } else
    if (this.o) { const C = G.camera, [o, p, q] = this.o, A = this.ao.uniforms, ty = Math.tan(C.fov * Math.PI / 360); A.z.value = this.a.depthTexture; A.px.value.set(1 / o.width, 1 / o.height); A.pr.value.set(ty * C.aspect, ty); A.n.value = C.near; A.f.value = C.far; A.N.value = G.quality > 2 ? 14 : 8; this.pass(this.ao, o); const B = this.aob.uniforms; B.t.value = o.texture; B.d.value.set(1 / o.width, 0); this.pass(this.aob, p); B.t.value = p.texture; B.d.value.set(0, 1 / o.height); this.pass(this.aob, o); m.o.value = o.texture; m.oa.value = G.room ? .75 : .92;
this.strahlen(m); }
    m.t.value = bild.texture; m.a.value = a.texture; m.b.value = d.texture; m.k.value = lerp(.35, .62, G.night); this.pass(this.mix, null); R.shadowMap.autoUpdate = au;
  }
}

/* ---------- Pfuetzen: Maske aus Rauschen, nur dort, wo World.puddles liegt ---------- */
export class Puddles {
  constructor(sky) {
    const L = G.world.puddles, p = [], u = [], s = [], ix = []; for (const [x, z, w, d, k, h = 0] of L) { const n = p.length / 3, W = w * .62, D = d * .62, y = .0165, S = Math.sin(h), K = Math.cos(h), E = (a, b) => p.push(x + a * K + b * S, y, z - a * S + b * K); E(-W, D); E(W, D); E(W, -D); E(-W, -D); u.push(-1, 1, 1, 1, 1, -1, -1, -1); for (let i = 0; i < 4; i++) s.push(k, (x * 7.3 + z * 3.1) % 50); ix.push(n, n + 1, n + 2, n, n + 2, n + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('s', new THREE.Float32BufferAttribute(s, 2)); g.setIndex(ix);
    this.u = { sky: sky.sky, zen: sky.zen, hor: sky.hor, sc: sky.sc, sun: sky.sun, t: { value: 0 }, wet: { value: 0 }, rain: { value: 0 }, night: sky.night, tR: { value: null }, mR: { value: new THREE.Matrix4() }, on: { value: 0 }, sn: { value: 0 }, fogColor: { value: new THREE.Color() } };
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8, uniforms: this.u,
      vertexShader: 'attribute vec2 q,s;varying vec2 k,z;varying vec3 w;varying vec4 r;uniform mat4 mR;void main(){k=q;z=s;w=position;r=mR*vec4(position,1.);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform sampler2D sky;${SKYF}varying vec2 k,z;varying vec3 w;varying vec4 r;uniform vec3 zen,hor,sc,sun,fogColor;uniform float t,wet,rain,night,on,sn;uniform sampler2D tR;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec2 rip(vec2 p){vec2 i=floor(p),o=vec2(0.);for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){vec2 c=i+vec2(a,b);float s=h(c);vec2 d=p-c-vec2(s,h(c+7.));float e=fract(t*1.4+s*9.),l=length(d);o+=normalize(d+1e-4)*sin((l-e*1.1)*26.)*smoothstep(.16,.0,abs(l-e*1.1))*(1.-e);}return o;}
void main(){float e=length(vec2(pow(abs(k.x),1.6),pow(abs(k.y),1.6)));float m=1.-e*.95+(n(w.xz*1.7+z.y)-.5)*.85+(n(w.xz*5.)-.5)*.28;float lv=mix(z.x>.5?.52:.8,.1,wet);float a=smoothstep(lv,lv+.16,m);if(a<.01)discard;
vec2 nn=(vec2(n(w.xz*2.+t*.35),n(w.zx*2.-t*.3))-.5)*.035+rip(w.xz*3.2)*rain*.075;vec3 v=normalize(w-cameraPosition),N=normalize(vec3(nn.x,1.,nn.y)),rf=reflect(v,N);
rf.y=max(rf.y,.01);vec4 sq=texture2D(sky,skyUv(normalize(rf)));vec3 c=sq.rgb;float sm=max(dot(rf,sun),0.)*sq.a;c+=sc*(pow(sm,700.)*8.+pow(sm,40.)*.5)*(1.-night*.8);c*=mix(1.,.55,rain);
if(on>.5){vec2 p=r.xy/r.w;c=texture2D(tR,clamp(p+nn*.55,.002,.998)).rgb;}
float f=.12+.88*pow(1.-max(dot(-v,N),0.),3.2);vec3 o=mix(vec3(.03,.032,.035)*(1.-night*.6),c,f);float d=length(w-cameraPosition);o=mix(o,fogColor,1.-exp(-d*.0035));
gl_FragColor=vec4(o,a*(1.-sn)*mix(.72,.93,f)*smoothstep(130.,70.,d));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); this.m.frustumCulled = false; this.m.renderOrder = 1; G.scene.add(this.m);
    this.cam = new THREE.PerspectiveCamera(); this.cam.layers.set(1); this.k = 0; this.near = []; this.nt = 0;
  }
  size(w, h) { this.rt?.dispose(); this.rt = null; if (G.quality > 1) this.rt = new THREE.WebGLRenderTarget(w * .42 | 0, h * .42 | 0, { type: THREE.HalfFloatType, samples: 0 }); this.u.tR.value = this.rt?.texture || null; }
  update(dt) { const u = this.u; u.t.value = G.t; u.wet.value = G.wet || 0; u.rain.value = G.rain || 0; u.sn.value = clamp((G.decke || 0) * 2.5, 0, 1); this.m.visible = u.sn.value < .98; u.fogColor.value.copy(G.scene.fog.color); this.nt -= dt; if (this.nt < 0) { this.nt = .4; const P = G.player; this.near = G.world.puddles.filter(q => Math.abs(q[0] - P.x) + Math.abs(q[1] - P.z) < 90); } }
  hit(x, z) { for (const q of this.near) if (Math.abs(q[0] - x) < q[2] * .5 && Math.abs(q[1] - z) < q[3] * .5) return true; return false; }
  mirror() { // echte Spiegelung (nur Hoch): Welt an y=0 gespiegelt in ein kleines Bild
    const C = G.camera, se = G.env.sea, wet = this.rt && C.position.y < 60 && !G.room && !G.tauch && se.near() && !(G.wet > .2 && C.position.z < 215), on = this.rt && !G.room && C.position.y < 22 && (this.near.length > 0 || G.wet > .12) && !wet; SH.uMirO.value = 0; SH.uMir.value = null; this.u.on.value = on ? 1 : 0; se.u.sOn.value = wet ? 1 : 0; if (!on && !wet) return; const m = this.cam, R = G.renderer, Y = wet ? SEA : 0;
    m.fov = C.fov; m.aspect = C.aspect; m.near = C.near; m.far = 900; m.position.set(C.position.x, 2 * Y - C.position.y, C.position.z); const f = C.getWorldDirection(new THREE.Vector3()); m.up.set(0, -1, 0); m.up.set(0, 1, 0).reflect(new THREE.Vector3(0, 1, 0)); m.lookAt(m.position.x + f.x, m.position.y - f.y, m.position.z + f.z); m.updateMatrixWorld(); m.updateProjectionMatrix(); m.matrixWorldInverse.copy(m.matrixWorld).invert();
    this.u.mR.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse); if (wet) { se.u.sM.value.copy(this.u.mR.value); se.u.sR.value = this.rt.texture; }
    // schraege Schnittebene, damit nichts unter dem Boden mitspiegelt
    const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -Y - .03).applyMatrix4(m.matrixWorldInverse), cp = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), pm = m.projectionMatrix, q = new THREE.Vector4((Math.sign(cp.x) + pm.elements[8]) / pm.elements[0], (Math.sign(cp.y) + pm.elements[9]) / pm.elements[5], -1, (1 + pm.elements[10]) / pm.elements[14]); cp.multiplyScalar(2 / cp.dot(q)); pm.elements[2] = cp.x; pm.elements[6] = cp.y; pm.elements[10] = cp.z + 1; pm.elements[14] = cp.w; m.projectionMatrixInverse.copy(pm).invert();
    const au = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; R.setRenderTarget(this.rt); const D = G.env.dome, ca = R.getClearAlpha(), cc = R.getClearColor(new THREE.Color()), dv = D.visible; if (wet) { D.visible = false; R.setClearColor(0, 0); } R.render(G.scene, m); D.visible = dv; R.setClearColor(cc, ca); R.setRenderTarget(null); R.shadowMap.autoUpdate = au; if (on) { SH.uMir.value = this.rt.texture; SH.uMirM.value.copy(this.u.mR.value); SH.uMirO.value = G.wet > .05 ? 1 : 0; }
  }
}

/* ---------- Regen ---------- */
export class Rain {
  constructor() {
    const N = 2200, p = new Float32Array(N * 6), e = new Float32Array(N * 2); for (let i = 0; i < N; i++) { const x = rnd(-24, 24), y = rnd(18), z = rnd(-24, 24); p.set([x, y, z, x, y, z], i * 6); e[i * 2 + 1] = 1; }
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 1)); this.u = { t: { value: 0 }, a: { value: 0 }, r: { value: 0 }, w: { value: 0 }, c: { value: new THREE.Color() }, uTun: SH.uTun, uDach: SH.uDach, uDaH: SH.uDaH };
    this.m = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, vertexShader: 'attribute float e;uniform float t,r,w;uniform vec4 uTun,uDach;uniform vec2 uDaH;varying float o;float im(vec3 p){vec2 a=uTun.zw-uTun.xy,b=p.xz-uTun.xy;float l=length(a),u=dot(b,a)/l,v=abs(b.x*a.y-b.y*a.x)/l;if(abs(p.x-uDach.x)<uDach.z&&abs(p.z-uDach.y)<uDach.w&&p.y>uDaH.x&&p.y<uDaH.y)return 0.;return u>0.&&u<l&&v<11.&&p.y<13.2?0.:1.;}void main(){vec3 p=position;vec2 c=floor(cameraPosition.xz/48.);p.xz+=c*48.;p.xz+=48.*step(p.xz,cameraPosition.xz-24.)-48.*step(cameraPosition.xz+24.,p.xz);float s=19.+fract(position.x*7.)*7.;p.y=mod(position.y-t*s,18.)+cameraPosition.y-7.;p.y+=e*.62;p.x+=e*.05;p.x-=(p.y-cameraPosition.y)*w*.34;p.x-=e*w*.2;o=(1.-e*.8)*smoothstep(r,r+2.,length(p.xz-cameraPosition.xz))*im(p);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'uniform float a;uniform vec3 c;varying float o;void main(){gl_FragColor=vec4(c,a*o);}' })); this.m.frustumCulled = false; this.m.renderOrder = 6; this.m.visible = false; G.scene.add(this.m); this.st = 0; this.roof = 0;
  }
  update(dt) { const r = G.rain || 0, c = G.camera.position; this.m.visible = r > .02; if (!this.m.visible) return; this.g.setDrawRange(0, [900, 1900, 3600, 4400][G.quality] * r); this.u.t.value = G.t; this.u.w.value = -(G.sturm || 0); this.st -= dt; if (this.st < 0) { this.st = .25; this.tun = G.world.imTunnel(c.x, c.z, c.y); this.roof = !this.tun && G.world.ray(c.x, c.y, c.z, 0, 1, 0, 24, false) < 23.9 ? 1 : 0; } this.u.r.value = damp(this.u.r.value, this.roof * 11, 8, dt); this.u.a.value = .3 * r; this.u.c.value.copy(G.scene.fog.color).lerp(new THREE.Color('#dfeaff'), .55); if (!this.roof && G.quality) for (let i = 0; i < 2 * r; i++) if (Math.random() < .8) { const x = c.x + rnd(-13, 13), z = c.z + rnd(-13, 13), y = G.world.floor(x, z); if (y > -1 && !G.world.imTunnel(x, z, c.y)) G.fx.add(x, y + .05, z, { vy: .9, v: .25, life: .16, size: .09, a: .5, c: [.7, .78, .85], g: 6 }); } }
}

/* ---------- Weicher Bodenschatten unter Autos und Figuren ---------- */
export class Blobs {
  constructor() { const [c, x] = canvas(64), g = x.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.95)'); g.addColorStop(.45, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); this.m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex(c, { repeat: false }), color: '#000', transparent: true, opacity: .62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }), 130); this.m.frustumCulled = false; this.m.renderOrder = 1; G.scene.add(this.m); this.M = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.v = new THREE.Vector3(); this.s = new THREE.Vector3(); }
  update() { let n = 0; const put = (x, y, z, w, d, h, tilt = 0) => { if (n >= 130) return; this.q.setFromEuler(E.set(-tilt, h, 0, 'YXZ')); this.m.setMatrixAt(n++, this.M.compose(this.v.set(x, y + .025, z), this.q, this.s.set(w, 1, d))); }, P = G.player; for (const c of G.cars) if (c.g.visible && hyp(c.x - P.x, c.z - P.z) < 90) put(c.x, c.y, c.z, c.d.w * 3.1, c.d.l * 2.75, c.h, c.slope || 0); for (const L of [G.peds, G.cops]) for (const o of L) if (o.D < 45 && o.h.mesh.visible) put(o.h.pos.x, (o.gy ?? o.h.pos.y), o.h.pos.z, .95, .95, 0); if (!P.car && P.h.ground && !P.swim) put(P.x, P.y, P.z, .95, .95, 0); if (G.dog) put(G.dog.x, G.dog.y, G.dog.z, .6, 1.1, G.dog.h); this.m.count = n; this.m.instanceMatrix.needsUpdate = true; }
}
const E = new THREE.Euler(); void clamp; void noise3;
