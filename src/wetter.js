/* Wetter: meistens schoen, selten Regen, manchmal Schnee. Alles kommt und geht langsam.
   Schnee liegt ueberall dort, wo von oben freier Himmel ist; dafuer wird die Umgebung ab und zu von oben gezeichnet. */
import * as THREE from 'three';
import { G } from './state.js';
import { SH } from './gfx.js';
import { rnd, hyp, clamp, smooth, damp } from './util.js';
import { P as RAST, RH, HALF } from './layout.js';
Object.assign(SH, { uSchnee: { value: 0 }, uHM: { value: new THREE.Matrix4() }, uHT: { value: null }, uHO: { value: 0 } });
/* ---------- Schnee auf allen festen Oberflaechen ---------- */
const C = THREE.ShaderChunk;
C.lights_physical_pars_fragment = `#if defined(OPAQUE) && !defined(KEINSCHNEE)
uniform float uSchnee,uHO;uniform mat4 uHM;uniform sampler2D uHT;
float sHa(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float sNo(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sHa(i),sHa(i+vec2(1.,0.)),f.x),mix(sHa(i+vec2(0.,1.)),sHa(i+vec2(1.,1.)),f.x),f.y);}
float sFrei(vec3 w){if(uHO<.5)return 1.;vec3 c=(uHM*vec4(w,1.)).xyz;vec2 e=abs(c.xy-.5)*2.;float r=max(e.x,e.y);if(r>.98)return 1.;c.z-=.0016;float o=.9/1024.;
float s=step(c.z,unpackRGBAToDepth(texture2D(uHT,c.xy+vec2(o,o))))+step(c.z,unpackRGBAToDepth(texture2D(uHT,c.xy+vec2(-o,o))))+step(c.z,unpackRGBAToDepth(texture2D(uHT,c.xy+vec2(o,-o))))+step(c.z,unpackRGBAToDepth(texture2D(uHT,c.xy-vec2(o,o))));
// duenne Seile und Gelaender halten keinen Schnee ab: gegenueberliegende Punkte beide frei = frei
float q=.85*uHM[0][0];vec2 A=vec2(q,q),B=vec2(q,-q);float n=max(step(c.z,unpackRGBAToDepth(texture2D(uHT,c.xy+A)))*step(c.z,unpackRGBAToDepth(texture2D(uHT,c.xy-A))),step(c.z,unpackRGBAToDepth(texture2D(uHT,c.xy+B)))*step(c.z,unpackRGBAToDepth(texture2D(uHT,c.xy-B))));
return mix(max(s*.25,n),1.,smoothstep(.9,.98,r));}
#endif
` + C.lights_physical_pars_fragment;
C.lights_physical_fragment = `#if defined(OPAQUE) && !defined(KEINSCHNEE)
if(uSchnee>.002){mat3 sR=transpose(mat3(viewMatrix));vec3 sW=cameraPosition-sR*vViewPosition;float sN=(sR*normal).y,sG=(sR*nonPerturbedNormal).y,sD=length(vViewPosition);
float sh=smoothstep(.30,.72,mix(sG,sN,.35));if(sh>.01){float no=sNo(sW.xz*.55)*.6+sNo(sW.xz*3.1+sW.y)*.4,vo=uSchnee;
#ifdef WEG
vec2 rd=abs(mod(sW.xz+${(HALF + RAST / 2).toFixed(1)},${RAST.toFixed(1)})-${(RAST / 2).toFixed(1)});float sp=0.;if(sW.x>-203.){float la=rd.x<${RH.toFixed(1)}?rd.x:rd.y,kr=max(rd.x,rd.y)<${(RH + 1).toFixed(1)}?0.:1.;float wa=(sNo(sW.xz*.12)-.5)*.5;sp=(smoothstep(.55,.1,abs(la-2.35+wa))+smoothstep(.55,.1,abs(la-4.05+wa)))*kr*(.75+.25*no)+(1.-kr)*.5*no;}vo*=1.-.82*clamp(sp,0.,1.);
#endif
float sa=smoothstep(no*.62,no*.62+.34,vo*1.02)*sh*min(1.,vo*3.);
#ifdef AUTO
// Auf Autos: Muster haengt am Blech statt an der Welt. Glatte Decke auf Dach, Haube und Heck, weicher Rand, auf der warmen Haube duenner
float aw=sNo(vOp.xz*3.4+2.)*.55+sNo(vOp.xz*11.+7.)*.3+sNo(vOp.xz*34.)*.15,ao2=normalize(vOn).y,ra=vOp.y>uH.x+.5?1.:.62;no=aw;sh=smoothstep(.80+aw*.08,.93+aw*.03,ao2);sa=sh*smoothstep(.12+aw*.3,.42+aw*.3,vo*ra*1.25);sa=sa*sa*(3.-2.*sa);
#endif
sa*=sFrei(sW);
vec3 sc=mix(vec3(.47,.53,.62),vec3(.62,.655,.71),smoothstep(.2,.9,vo+no*.3))*(.90+.18*sNo(sW.xz*.9+4.));
#ifdef WEG
sc=mix(vec3(.40,.42,.46),sc*.94,smoothstep(.25,.95,vo));bWet*=1.-sa;
#endif
sc+=step(.9965,sHa(floor(sW.xz*70.)))*smoothstep(16.,4.,sD)*.5;
diffuseColor.rgb=mix(diffuseColor.rgb,sc,sa);roughnessFactor=mix(roughnessFactor,.88,sa);metalnessFactor*=1.-sa;vec3 sQ=vec3(sNo(sW.xz*2.3),0.,sNo(sW.zx*2.3+9.))-vec3(.5,0.,.5);
#ifdef AUTO
sQ=vec3(sNo(vOp.xz*9.),0.,sNo(vOp.zx*9.+9.))-vec3(.5,0.,.5);
#endif
normal=normalize(mix(normal,normalize(nonPerturbedNormal+mat3(viewMatrix)*sQ*.22*smoothstep(60.,10.,sD)),sa*.85));}}
#endif
` + C.lights_physical_fragment;

/* Blick von oben: wo ist ein Dach, eine Bruecke, ein Vordach? */
export class VonOben {
  constructor() { this.m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); this.m.onBeforeCompile = () => { }; this.c = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 330); this.p = new THREE.Vector3(9e9, 0, 0); this.T = 0; }
  update(dt) {
    SH.uSchnee.value = G.room || G.tun ? 0 : G.decke || 0; if (!(G.decke > .002)) { SH.uHO.value = 0; this.p.x = 9e9; return; } this.T -= dt; const c = G.camera.position, R = [110, 130, 165, 190][G.quality]; if (this.T > 0 && hyp(c.x - this.p.x, c.z - this.p.z) < R * .3) return; if (G.room || G.tun) return; this.T = 14;
    if (!this.rt) { this.rt = new THREE.WebGLRenderTarget(1024, 1024, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); SH.uHT.value = this.rt.texture; }
    const x = Math.round((c.x + G.cf.x * R * .35) / 8) * 8, z = Math.round((c.z + G.cf.z * R * .35) / 8) * 8, K = this.c; this.p.copy(c); K.left = K.bottom = -R; K.right = K.top = R; K.position.set(x, 240, z); K.up.set(0, 0, -1); K.lookAt(x, 0, z); K.updateProjectionMatrix(); K.updateMatrixWorld(); SH.uHM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(K.projectionMatrix).multiply(K.matrixWorldInverse);
    if (!this.fest) { const F = this.fest = new Set(), W = G.world, auf = o => { while (o && o.parent && o.parent !== G.scene) o = o.parent; if (o) F.add(o); }; for (const q of W.meshes) auf(q.m); for (const q of W.mod.list) { auf(q.near); if (q.far) auf(q.far); } for (const q of W.terra || []) auf(q.a); for (const e of G.flugbau?.L || []) if (['te', 'to', 'ha', 'br'].includes(e.k)) F.add(e.g); }
    const S = G.scene, Q = G.renderer, hid = []; for (const o of S.children) if (o.visible && !this.fest.has(o)) { hid.push(o); o.visible = false; } for (const q of G.world.meshes) if (q.m.visible && (q.m.material?.transparent || q.k.startsWith('stahl'))) { hid.push(q.m); q.m.visible = false; }
    const au = Q.shadowMap.autoUpdate, o = Q.getRenderTarget(), cc = Q.getClearColor(new THREE.Color()), ca = Q.getClearAlpha(), bg = S.background; S.overrideMaterial = this.m; Q.shadowMap.autoUpdate = false; Q.setRenderTarget(this.rt); Q.setClearColor('#fff', 1); Q.clear(); Q.render(S, K); S.overrideMaterial = null; S.background = bg; Q.shadowMap.autoUpdate = au; Q.setClearColor(cc, ca); Q.setRenderTarget(o); for (const q of hid) q.visible = true; SH.uHO.value = 1;
  }
}
/* ---------- Flocken ---------- */
export class Flocken {
  constructor() {
    const n = 7000, p = new Float32Array(n * 3), e = new Float32Array(n); for (let i = 0; i < n; i++) { p.set([rnd(-22, 22), rnd(18), rnd(-22, 22)], i * 3); e[i] = Math.random(); } const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 1)); this.u = { t: { value: 0 }, r: { value: 0 }, w: { value: 0 }, h: { value: 700 }, a: { value: 1 }, c: { value: new THREE.Color() }, uTun: SH.uTun, uDach: SH.uDach, uDaH: SH.uDaH };
    this.m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, vertexShader: 'attribute float e;uniform float t,r,w,h;uniform vec4 uTun,uDach;uniform vec2 uDaH;varying float o;float im(vec3 p){vec2 a=uTun.zw-uTun.xy,b=p.xz-uTun.xy;float l=length(a),u=dot(b,a)/l,v=abs(b.x*a.y-b.y*a.x)/l;if(abs(p.x-uDach.x)<uDach.z&&abs(p.z-uDach.y)<uDach.w&&p.y>uDaH.x&&p.y<uDaH.y)return 0.;return u>0.&&u<l&&v<11.&&p.y<13.2?0.:1.;}void main(){vec3 p=position;p.y-=t*(1.1+e*.9);p.x+=sin(t*(.5+e)+e*40.)*.7+t*(.5+w*6.);p.z+=cos(t*(.4+e*.8)+e*90.)*.7;p.xz=mod(p.xz-cameraPosition.xz+22.,44.)+cameraPosition.xz-22.;p.y=mod(p.y-cameraPosition.y+7.,18.)+cameraPosition.y-7.;float l=length(p.xz-cameraPosition.xz);vec4 v=viewMatrix*vec4(p,1.);o=smoothstep(r,r+2.,l+.01)*smoothstep(22.,15.,l)*smoothstep(.5,1.6,-v.z)*im(p);gl_Position=projectionMatrix*v;gl_PointSize=clamp(h*(.036+e*.046)/max(.4,-v.z),1.9,34.);}', fragmentShader: 'uniform float a;uniform vec3 c;varying float o;void main(){float d=length(gl_PointCoord-.5)*2.;float k=smoothstep(1.,.25,d);if(k*o<.02)discard;gl_FragColor=vec4(c,k*o*a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); this.m.frustumCulled = false; this.m.renderOrder = 6; this.m.visible = false; G.scene.add(this.m); this.st = 0; this.roof = 0;
  }
  update(dt) { const s = G.schnee || 0, c = G.camera.position; this.m.visible = s > .01 && !G.room && !G.tauch; if (!this.m.visible) return; this.g.setDrawRange(0, [1600, 2800, 5000, 7000][G.quality] * s); const u = this.u; u.t.value = G.t; u.w.value = damp(u.w.value, G.sturm || 0, .5, dt) ; u.h.value = G.renderer.domElement.height; this.st -= dt; if (this.st < 0) { this.st = .25; this.roof = !G.world.imTunnel(c.x, c.z, c.y) && G.world.ray(c.x, c.y, c.z, 0, 1, 0, 24, false) < 23.9 ? 1 : 0; } u.r.value = damp(u.r.value, this.roof * 11, 8, dt); u.a.value = .9; u.c.value.set('#ffffff').lerp(G.scene.fog.color, .25).multiplyScalar(1 - (G.night || 0) * .35); }
}
/* ---------- Ablauf ---------- */
const naeher = (a, b, s) => a < b ? Math.min(b, a + s) : Math.max(b, a - s);
export class Wetter {
  constructor() { this.w = { rain: 0, sn: 0, st: 0, t: rnd(330, 520) }; G.rain = G.schnee = G.decke = G.trueb = G.sturm = 0; G.wet = 0; this.n = Math.random() < .5 ? 1 : 0; }
  /* 0 automatisch, 1 immer schoen, 2 Regen, 3 Schnee */
  wahl(k) { G.wetter = k; const w = this.w; w.st = 0; w.rain = k === 2 ? .8 : 0; w.sn = k === 3 ? 1 : 0; w.t = k ? 1e9 : rnd(500, 900); }
  regen(v, t) { const w = this.w; if (G.wetter) return; if (!v) { w.rain = w.st = 0; w.t = Math.max(w.t > 1e8 ? 0 : w.t, t); } else { w.rain = v; w.sn = 0; w.t = t; } }
  sturm(t) { Object.assign(this.w, { rain: 1, sn: 0, st: 1, t }); }
  tick(dt) {
    const w = this.w; if (!G.wetter && (w.t -= dt) < 0) { if (w.rain || w.sn) { w.rain = w.sn = w.st = 0; w.t = rnd(700, 1250); } else if (G.cine?.on) w.t = 30; else { const r = Math.random(); this.n++; if (G.t > 500 && r < .09) G.env.sturm(); else if (this.n % 2) { w.rain = rnd(.45, .9); w.t = rnd(75, 130); G.ui?.toast('Wolken ziehen auf. Gleich regnet es'); } else { w.sn = rnd(.65, 1); w.t = rnd(210, 320); G.ui?.toast('Es wird kalt. Gleich schneit es'); } } }
    const an = w.rain || w.sn ? 1 : 0, ei = (w.st ? 2.6 : 1) * (G.cine?.on ? 2 : 1); G.trueb = naeher(G.trueb, an, dt * ei / (an ? 22 : 40)); const tor = smooth(.45, 1, G.trueb); G.rain = naeher(G.rain, w.rain * tor, dt * ei / 24); G.schnee = naeher(G.schnee, w.sn * tor, dt * ei / 30); G.sturm = naeher(G.sturm, w.st && w.rain ? tor : 0, dt / 9);
    const tr = 1 + 1.1 * clamp(1 - Math.abs(G.hour - 13.5) / 6, 0, 1); G.decke = clamp(G.decke + (G.schnee > .05 ? G.schnee * dt / 95 : -dt * tr / 300) - G.rain * dt / 50, 0, 1); if (G.decke && G.schnee < .05 && G.decke < .7) G.wet = Math.max(G.wet, Math.min(.35, G.decke));
  }
  text() { const w = this.w; return w.st && w.rain ? 'Unwetterwarnung: Sturm und Gewitter' : w.rain ? G.rain > .1 ? 'Regen' : 'Gleich regnet es' : w.sn ? G.schnee > .1 ? 'Schneefall. Fahr vorsichtig' : 'Gleich schneit es' : G.decke > .25 ? 'Trocken, aber glatte Straßen' : w.t < 60 ? 'Bald ändert sich das Wetter' : 'Schönes Wetter'; }
}
