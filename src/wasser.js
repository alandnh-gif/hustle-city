/* Wasser: Wellen, Brandung, Schaum, Tiefe, Spiegelung, Unterwassersicht. */
import * as THREE from 'three';
import { clamp, lerp, hyp, rnd, TAU } from './util.js';
import { G } from './state.js';
import { SH } from './gfx.js';
import { SKYF } from './sky.js';
import { SEA, BOUNDS, BEACH } from './layout.js';

/* Richtung, Laenge, Hoehe, Tempo; gleiche Formel im Schattierer und fuer Boote */
const WV = [[.22, -.975, 27, .20, .88], [-.42, -.907, 17, .125, 1.12], [.61, -.79, 10.5, .078, 1.45], [-.80, -.60, 6.6, .046, 1.85], [.95, .31, 4.2, .026, 2.4], [-.33, .944, 2.9, .017, 2.9]].map(([a, b, l, h, w]) => [a * TAU / l, b * TAU / l, h, w, a, b]);
const calm = (x, z) => x > 205 && z < 150 || x > -215 && z < BEACH.z0 - 20 && x < 205 ? .34 : 1;
export const waveH = (x, z, t, d) => { let y = 0; for (const [a, b, h, w] of WV) y += Math.sin(x * a + z * b + t * w) * h; return y * calm(x, z) * clamp(d / 2.6, 0, 1) * (1 + (G.rain || 0) * .7); };

/* Gemeinsame Bausteine fuer Meer und Strandsand */
Object.assign(SH, { uSeaT: { value: 0 }, uWeb: { value: null }, uSky: { value: null }, uLicht: { value: 1 }, uWind: { value: 1 } });
export const SWASH = `float swash(vec2 q,float t){return .13*sin(t*.62+q.x*.031+sin(q.x*.013+t*.05)*2.2)+.065*sin(t*.93+q.x*.083+q.y*.05)+.03*sin(t*1.7+q.x*.31);}`;

/* Schaumnetz: Rot = Netz, Gruen = Wolken, Blau = feines Lichtnetz */
export function webTex() {
  const n = 512, D = new Uint8Array(n * n * 4), h = (i, j, s) => { const q = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453; return q - Math.floor(q); };
  const cell = (s, seed) => { const P = new Float32Array(s * s * 2); for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { P[(j * s + i) * 2] = h(i, j, seed); P[(j * s + i) * 2 + 1] = h(i, j, seed + 5); } return (x, y) => { x *= s; y *= s; const a = Math.floor(x), b = Math.floor(y); let f1 = 9, f2 = 9; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const k = (((b + q + s) % s) * s + (a + p + s) % s) * 2, dx = a + p + P[k] - x, dy = b + q + P[k + 1] - y, d = dx * dx + dy * dy; if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d; } return Math.sqrt(f2) - Math.sqrt(f1); }; };
  const val = (s, seed) => (x, y) => { x *= s; y *= s; const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const H = (a, b) => h((i + a) % s, (j + b) % s, seed); return lerp(lerp(H(0, 0), H(1, 0), u), lerp(H(0, 1), H(1, 1), u), v); };
  const w1 = cell(9, 1), w2 = cell(22, 2), w3 = cell(47, 3), c1 = cell(8, 8), v1 = val(6, 1), v2 = val(14, 2), v3 = val(33, 3), v4 = val(80, 4);
  for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k += 4) { const u = i / n, v = j / n, wx = (v1(u, v) - .5) * .05, wy = (v2(u, v) - .5) * .05, a = u + wx + 1, b = v + wy + 1, f = d => clamp(1 - d, 0, 1); const ax = (a + (v3(u, v) - .5) * .035 + (v4(u, v) - .5) * .014) % 1, bx = (b + (v3(v, u) - .5) * .035 + (v4(v, u) - .5) * .014) % 1, br = .55 + v2(v, u) * .9; const web = clamp(Math.max(f(w1(ax, bx) * 3.4) * .72, f(w2(ax, bx) * 2.5) * .8, f(w3(ax, bx) * 1.7) * .72) * br, 0, 1); D[k] = web * 255; D[k + 1] = clamp(v1(u, v) * .42 + v2(u, v) * .28 + v3(u, v) * .18 + v4(u, v) * .12, 0, 1) * 255; const q = c1(a % 1, b % 1); D[k + 2] = clamp(Math.pow(f(q * 2.1), 2.6) + f(q * 9) * .25, 0, 1) * 255; D[k + 3] = 255; }
  const t = new THREE.DataTexture(D, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}

export function seaMesh(wn, bed) {
  SH.uWeb.value = webTex(); const st = 2, w = Math.ceil((BOUNDS.x1 - BOUNDS.x0) / st), h = Math.ceil((BOUNDS.z1 - BOUNDS.z0) / st), d = new Uint16Array(w * h), HF = THREE.DataUtils.toHalfFloat; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) d[j * w + i] = HF(clamp(bed(BOUNDS.x0 + (i + .5) * st, BOUNDS.z0 + (j + .5) * st), -6, 2)); const T = new THREE.DataTexture(d, w, h, THREE.RedFormat, THREE.HalfFloatType); T.minFilter = T.magFilter = THREE.LinearFilter; T.needsUpdate = true;
  const n = 208, p = new Float32Array((n + 1) * (n + 1) * 3), ix = [], f = u => Math.sign(u) * (Math.abs(u) * 62 + Math.pow(Math.abs(u), 5) * 1900); for (let j = 0, k = 0; j <= n; j++) for (let i = 0; i <= n; i++) { p[k++] = f(i / n * 2 - 1); p[k++] = 0; p[k++] = f(j / n * 2 - 1); if (i < n && j < n) { const a = j * (n + 1) + i; ix.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(p.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(ix);
  const U = { sT: { value: 0 }, bedT: { value: T }, sR: { value: null }, sM: { value: new THREE.Matrix4() }, sOn: { value: 0 }, sRain: { value: 0 }, sN: { value: 0 }, sB: { value: new THREE.Vector4(0, 0, 0, 0) }, sBh: { value: new THREE.Vector2(0, 1) } }, m = new THREE.MeshStandardMaterial({ color: '#17424b', roughness: .1, metalness: 0, normalMap: wn, normalScale: new THREE.Vector2(.5, .5), envMapIntensity: .0, transparent: true, side: THREE.DoubleSide });
  const S = SEA.toFixed(2), WG = WV.map(([a, b, h2, w2, dx, dz]) => `{float p=dot(q,vec2(${a.toFixed(5)},${b.toFixed(5)}))+sT*${w2.toFixed(3)};float s=sin(p),c=cos(p);y+=s*${h2.toFixed(3)};g+=vec2(${a.toFixed(5)},${b.toFixed(5)})*c*${h2.toFixed(3)};o+=vec2(${dx.toFixed(3)},${dz.toFixed(3)})*c*${(h2 * .75).toFixed(3)};}`).join('\n');
  const B = `uniform float sT,sRain;uniform sampler2D bedT,uWeb;float bedAt(vec2 q){return texture2D(bedT,(q-vec2(${BOUNDS.x0.toFixed(1)},${BOUNDS.z0.toFixed(1)}))/vec2(${(w * st).toFixed(1)},${(h * st).toFixed(1)})).r;}
${SWASH}float ruhe(vec2 q){return ((q.x>205.&&q.y<150.)||(q.x>-215.&&q.x<205.&&q.y<${(BEACH.z0 - 20).toFixed(1)}))?.34:q.x<-203.?.55:1.;}
/* Brecher: laeuft mit der Tiefe auf das Ufer zu. x = Hoehe, y = Phase, z = Staerke */
vec3 brech(vec2 q,float dp,float k){float n=texture2D(uWeb,q*vec2(.0065,.0045)).g,m=texture2D(uWeb,q*.0021+.3).g,f=fract(dp*.72+sT*.135+n*1.5);float a=smoothstep(.12,.75,dp)*smoothstep(3.6,1.6,dp)*smoothstep(.30,.62,m+.12)*k*(1.+sRain*.4);return vec3(smoothstep(.36,.5,f)*(1.-smoothstep(.5,.96,f))*.78*a,f,a);}`;
  m.defines.KEINSCHNEE = 1;
  m.onBeforeCompile = function (s) {
    THREE.Material.prototype.onBeforeCompile.call(this, s); Object.assign(s.uniforms, U);
    s.vertexShader = 'varying vec3 sW;varying vec2 sG;varying float sH;' + B + '\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvec2 q=position.xz+vec2(modelMatrix[3].x,modelMatrix[3].z);vNormalMapUv=q*.05+vec2(sT*.014,sT*.019);').replace('#include <begin_vertex>', `float y=0.;vec2 g=vec2(0.),o=vec2(0.);${WG}
float dc=length(q-cameraPosition.xz),dp=${S}-bedAt(q),cm=ruhe(q),tf=clamp(dp/2.6,0.,1.),nahe=smoothstep(130.,60.,dc);float k=cm*tf*(1.+sRain*.7)*smoothstep(420.,150.,dc);
vec3 bw=brech(q,dp,cm);float bx=brech(q+vec2(.7,0.),${S}-bedAt(q+vec2(.7,0.)),cm).x,bz=brech(q+vec2(0.,.7),${S}-bedAt(q+vec2(0.,.7)),cm).x;float sw=swash(q,sT)*cm*smoothstep(1.7,.1,dp)*step(-.6,dp);
float hh=y*k+bw.x*nahe+sw;vec3 transformed=position+vec3(o.x*k*nahe,hh,o.y*k*nahe);sG=g*cm*(1.+sRain*.7)*clamp(dp/2.6,.2,1.)*smoothstep(700.,200.,dc)+vec2(bx-bw.x,bz-bw.x)/.7*nahe;sH=y*k+bw.x*nahe;sW=vec3(q.x+o.x*k*nahe,${S}+hh,q.y+o.y*k*nahe);`);
    s.fragmentShader = `uniform float sOn,sN,uLicht,uHaze2;uniform vec4 sB;uniform vec2 sBh;uniform sampler2D sR,uSky;uniform mat4 sM;varying vec3 sW;varying vec2 sG;varying float sH;${SKYF}` + B + '\n' + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
float bedY=bedAt(sW.xz),dpt=${S}-bedY,th=sW.y-bedY,dst=length(sW-cameraPosition),cm=ruhe(sW.xz);if(th<-.05&&dpt<.4)discard;vec3 vv=normalize(sW-cameraPosition);
vec4 wa=texture2D(uWeb,sW.xz*.115+vec2(sT*.010,-sT*.016)),wb=texture2D(uWeb,sW.zx*.31+vec2(-sT*.02,sT*.013)),wc=texture2D(uWeb,sW.xz*.021+vec2(sT*.004,0.));float netz=max(wa.r,wb.r*.8),wolk=wb.g*.5+wa.g*.5;
vec3 bw=brech(sW.xz,dpt,cm);float f=bw.y,al=bw.z;
float kamm=smoothstep(.41,.48,f)*(1.-smoothstep(.50,.60,f))*smoothstep(.25,.55,al)*smoothstep(2.6,1.3,dpt);
float spur=step(.47,f)*(1.-smoothstep(.47,1.,f))*al*smoothstep(2.8,1.2,dpt),vor=(1.-smoothstep(.0,.36,f))*al*.35*smoothstep(1.8,.8,dpt);float lz=smoothstep(1.-spur*1.05-vor,1.35-spur*.9-vor,netz*.72+wolk*.5);
float saum=smoothstep(.16,.02,th)*step(-.02,dpt+.5),sp=smoothstep(.55,.95,netz*.65+wolk*.55),rand=saum*smoothstep(.28,.62,wolk+netz*.35)+smoothstep(.42,.10,th)*sp*.75;rand*=mix(.5,1.,cm);
float weiss=smoothstep(.17,.33,sH*(.8+sRain*.6)+(wc.g-.5)*.34)*smoothstep(.52,.86,netz*.6+wolk*.5)*smoothstep(170.,60.,dst)*smoothstep(1.8,3.,dpt)*.55;
float boot=0.;if(sB.w>.8){vec2 r=sW.xz-sB.xy;float lo=-dot(r,sBh),si=dot(r,vec2(-sBh.y,sBh.x));if(lo>-6.&&lo<60.){float br=.5+sB.z+max(lo,0.)*.05;boot=smoothstep(br,br*.35,abs(si))*exp(-max(lo,0.)*.05)*smoothstep(-sB.z*1.6-1.,-sB.z*1.6+1.,lo)*clamp(sB.w/7.,0.,1.);}}
float foam=clamp(max(max(kamm*(.62+.5*wolk),lz*.85),max(rand*.92,max(weiss,boot*smoothstep(.35,.75,netz*.6+wolk*.6)))),0.,.97);
vec3 shal=vec3(.085,.40,.40),mid2=vec3(.018,.185,.235),deep=vec3(.003,.045,.085);vec3 wasser=mix(mix(shal,mid2,smoothstep(.2,1.9,dpt)),deep,smoothstep(1.4,4.2,dpt))*mix(1.,.8,1.-cm)*(.90+.22*wc.g);
float durch=pow(max(dot(vv,-vec3(0.,1.,0.))*0.+max(dot(vv,uSunD),0.),0.),3.);wasser+=vec3(.03,.20,.16)*clamp(sH*1.6,0.,1.)*(.35+durch*1.4);
diffuseColor.rgb=mix(wasser,vec3(.93,.97,.98)*(.86+.2*wb.g),foam);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(.05,.2,smoothstep(60.,400.,dst)),.95,foam);')
      .replace('#include <normal_fragment_maps>', `vec3 wN;{vec3 a=texture2D(normalMap,vNormalMapUv).xyz*2.-1.,b=texture2D(normalMap,vNormalMapUv.yx*2.7+vec2(-sT*.021,sT*.013)).xyz*2.-1.,c=texture2D(normalMap,sW.xz*.011-vec2(sT*.003)).xyz*2.-1.,d2=texture2D(normalMap,sW.zx*.37+vec2(sT*.05,-sT*.03)).xyz*2.-1.;float nk=mix(.30,.09,smoothstep(20.,320.,dst))*(1.+sRain*.8)*mix(.55,1.,smoothstep(.1,1.2,dpt));vec2 e=-sG+(a.xy+b.xy*.75+d2.xy*.45*smoothstep(30.,6.,dst))*nk+c.xy*.10;
if(sB.w>.8){vec2 r=sW.xz-sB.xy;float lo=-dot(r,sBh),si=dot(r,vec2(-sBh.y,sBh.x));float kl=smoothstep(.46,.36,abs(si)/max(lo+sB.z*1.6,.01))*exp(-max(lo,0.)*.028)*clamp(sB.w/8.,0.,1.)*step(-sB.z*1.6,lo);float arm=smoothstep(.10,.0,abs(abs(si)/max(lo+sB.z*1.6,.01)-.35))*1.6;e+=(sBh*sin(lo*1.5)*.20+vec2(-sBh.y,sBh.x)*sign(si)*sin(abs(si)*2.4-lo*.9)*.26*(1.+arm))*kl;}
wN=normalize(vec3(e.x,1.,e.y));normal=normalize((viewMatrix*vec4(gl_FrontFacing?wN:-wN,0.)).xyz);}`)
      .replace('#include <opaque_fragment>', `if(gl_FrontFacing){vec3 nF=normalize(vec3(wN.x*.6,1.,wN.z*.6));float nv=max(dot(-vv,nF),0.),fr=.02+.98*pow(1.-nv,5.);fr*=mix(1.,.52,smoothstep(30.,350.,dst));vec3 R=reflect(vv,normalize(vec3(wN.x*.75,1.,wN.z*.75)));R.y=abs(R.y)+.015;R=normalize(R);vec3 c=(texture2D(uSky,skyUv(R)).rgb*2.+texture2D(uSky,skyUv(normalize(R+vec3(.05,.09,.03)))).rgb+texture2D(uSky,skyUv(normalize(R+vec3(-.06,.04,-.05)))).rgb+texture2D(uSky,skyUv(normalize(R+vec3(.03,.16,-.06)))).rgb)*.2;
if(sOn>.5){vec4 r=sM*vec4(sW.x,${S},sW.z,1.);vec2 p=r.xy/r.w+vec2(wN.x,wN.z)*mix(.13,.05,smoothstep(10.,120.,dst));vec4 mr=texture2D(sR,clamp(p,.003,.997));c=mix(c,mr.rgb,clamp(mr.a,0.,1.));}
outgoingLight=mix(outgoingLight,c,clamp(fr,0.,.92)*(1.-foam));float ab=1.-exp(-max(th,0.)*.62/max(-vv.y,.22));diffuseColor.a=clamp(max(max(ab,fr*1.1),foam),0.,1.)*smoothstep(-.02,.05,th);}
else{vec3 R=normalize(refract(vv,normalize(vec3(-wN.x*1.4,-1.,-wN.z*1.4)),1.33));bool tot=dot(vv,vec3(0.,1.,0.))<.66+wN.x*.5;vec3 c=tot?vec3(.02,.13,.15)*uLicht:texture2D(uSky,skyUv(normalize(vec3(R.x,max(R.y,.05),R.z)))).rgb*.95;outgoingLight=mix(c,vec3(.6,.75,.75)*uLicht,foam*.5);diffuseColor.a=tot?.92:.97;}
#include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => 'meer4';
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.position.y = SEA; o.receiveShadow = true; o.renderOrder = 1; return [o, U];
}

/* Kielwasser: Schaumteppich mit zwei Bugwellen */
export const wakeMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, uniforms: { uWeb: SH.uWeb, uLicht: SH.uLicht }, vertexShader: 'attribute vec3 k;varying vec3 v;varying vec3 w;void main(){v=k;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}', fragmentShader: `varying vec3 v,w;uniform sampler2D uWeb;uniform float uLicht;void main(){float a=abs(v.x),t=v.y;vec4 q=texture2D(uWeb,w.xz*.16),r=texture2D(uWeb,w.zx*.47);float n=max(q.r,r.r*.8)*.6+(q.g+r.g)*.32;float mitte=smoothstep(.34,.05,a*(1.+t*.8))*(1.-smoothstep(.0,.9,t));float arm=smoothstep(.20,.0,abs(a-.84))*(1.-smoothstep(.15,1.,t));float f=max(mitte*1.35,arm*1.05)*v.z;float al=smoothstep(1.-f,1.35-f*.75,n);gl_FragColor=vec4(vec3(.92,.97,.98)*uLicht,al*.9*min(1.,v.z*1.4));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });

/* Unterwasser: Schwebeteilchen, Luftblasen, Fische */
export class Tiefe {
  constructor(bed) {
    this.bed = bed; const n = 260, p = new Float32Array(n * 3); for (let i = 0; i < p.length; i++) p[i] = Math.random() * 14; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); this.u = { c: { value: new THREE.Vector3() }, t: SH.uSeaT, l: SH.uLicht };
    this.pt = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, vertexShader: 'uniform vec3 c;uniform float t;varying float a;void main(){vec3 p=mod(position+vec3(sin(t*.3+position.y)*.5,t*.06,cos(t*.23+position.x)*.5)-c,14.)-7.;a=smoothstep(7.,2.,length(p));vec4 q=viewMatrix*vec4(p+c,1.);if(p.y+c.y>-1.5)a=0.;gl_Position=projectionMatrix*q;gl_PointSize=clamp(26./-q.z,1.,9.);}', fragmentShader: 'varying float a;uniform float l;void main(){gl_FragColor=vec4(vec3(.6,.85,.8)*l,a*.35*smoothstep(.5,.1,length(gl_PointCoord-.5)));}' })); this.pt.frustumCulled = false; this.pt.visible = false; G.scene.add(this.pt);
    // Fisch aus wenigen Flaechen, Schwanz wedelt im Schattierer
    const f = new THREE.SphereGeometry(1, 10, 8); f.scale(.055, .11, .26); const P = f.attributes.position, tail = new THREE.BufferGeometry(), V = []; for (let i = 0; i < f.index.count; i++) { const k = f.index.getX(i); V.push(P.getX(k), P.getY(k), P.getZ(k)); } V.push(0, 0, -.2, 0, .12, -.4, 0, -.12, -.4, 0, 0, -.2, 0, -.12, -.4, 0, .12, -.4, 0, .08, .08, 0, .17, -.06, 0, .08, -.12, 0, .08, .08, 0, .08, -.12, 0, .17, -.06); tail.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); tail.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({ roughness: .35, metalness: .35, envMapIntensity: .6 }); m.onBeforeCompile = function (s) { THREE.Material.prototype.onBeforeCompile.call(this, s); s.vertexShader = 'uniform float uSeaT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.x+=sin(uSeaT*9.+float(gl_InstanceID)*1.7+position.z*9.)*.05*smoothstep(.12,-.4,position.z);'); }; m.customProgramCacheKey = () => 'fisch';
    this.N = 54; this.fi = new THREE.InstancedMesh(tail, m, this.N); this.fi.frustumCulled = false; this.fi.visible = false; G.scene.add(this.fi); const c = new THREE.Color(); for (let i = 0; i < this.N; i++) this.fi.setColorAt(i, c.set(['#f28a2e', '#4fa7c9', '#d9d25a', '#b9c6cc', '#e05a48', '#8fd0c0'][Math.floor(i / 9) % 6])); this.sw = Array.from({ length: 6 }, (_, i) => ({ x: 0, y: -9, z: 0, h: i, s: .7 + i * .08, on: false })); this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler(); this.V = new THREE.Vector3(); this.S = new THREE.Vector3();
  }
  update(dt) {
    const C = G.camera.position, P = G.player, na = G.tauch > 0 || P?.swim; this.pt.visible = G.tauch > 0; this.u.c.value.copy(C); this.fi.visible = na; if (!na) { for (const s of this.sw) s.on = false; return; }
    this.sw.forEach((s, k) => { if (!s.on || hyp(s.x - P.x, s.z - P.z) > 34) { for (let t = 0; t < 8; t++) { const a = rnd(0, TAU), r = rnd(7, 22), x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r, b = this.bed(x, z); if (b < SEA - 1.6) { Object.assign(s, { x, z, y: rnd(b + .4, SEA - .7), h: rnd(0, TAU), on: true }); break; } } if (!s.on) return; } const dx = s.x - P.x, dz = s.z - P.z, l = hyp(dx, dz), fl = l < 3 && Math.abs(P.h.pos.y + .8 - s.y) < 2.4; s.v = lerp(s.v || .8, fl ? 3.4 : s.s, Math.min(1, dt * 3)); if (fl) s.h = Math.atan2(dx, dz); else s.h += Math.sin(G.t * .4 + k * 2) * dt * .7; const nx = s.x + Math.sin(s.h) * s.v * dt, nz = s.z + Math.cos(s.h) * s.v * dt, b = this.bed(nx, nz); if (b > SEA - 1.2) s.h += 2.2 * dt * 3; else { s.x = nx; s.z = nz; } s.y = clamp(s.y + Math.sin(G.t * .5 + k) * dt * .12, b + .35, SEA - .5); });
    for (let i = 0; i < this.N; i++) { const s = this.sw[i / 9 | 0], j = i % 9, a = j * 2.4, r = .25 + j * .12, x = s.x + Math.sin(a + s.h) * r * 1.6 + Math.sin(G.t * .9 + i) * .1, z = s.z + Math.cos(a + s.h) * r * 1.6, y = s.y + Math.sin(a * 1.7) * r * .5; this.M.compose(this.V.set(x, s.on ? y : -90, z), this.Q.setFromEuler(this.E.set(0, s.h + Math.sin(G.t * 1.3 + i) * .18, 0)), this.S.setScalar((.75 + (i * 7 % 5) * .1) * (i < 9 ? .8 : 1))); this.fi.setMatrixAt(i, this.M); } this.fi.instanceMatrix.needsUpdate = true;
  }
}
