/* Bildeffekte: Nebel mit Sonnenlicht, Leuchten, Pfuetzen mit Spiegelung, Regen, Brandung, Bodenschatten. */
import * as THREE from 'three';
import { G } from './state.js';
import { rnd, hyp, clamp, damp, lerp, canvas, tex, noise3 } from './util.js';
import { SEA, BEACH } from './layout.js';

/* Alle Materialien teilen sich Sonnenrichtung und Naesse */
export const SH = { uSunD: { value: new THREE.Vector3(0, 1, 0) }, uSunC: { value: new THREE.Color() }, uHaze: { value: .5 } };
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

const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; qs.add(quad);
const V = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', sm = (f, un) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: f, uniforms: un, depthTest: false, depthWrite: false, fog: false });
export class Post {
  constructor() {
    this.ok = !!G.renderer.extensions.get('EXT_color_buffer_float') || !!G.renderer.extensions.get('EXT_color_buffer_half_float');
    this.bright = sm('uniform sampler2D t;uniform vec2 p;varying vec2 u;void main(){vec3 c=vec3(0.);for(int i=-1;i<2;i+=2)for(int j=-1;j<2;j+=2)c+=min(texture2D(t,u+vec2(i,j)*p).rgb,vec3(6.));c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.95,1.9,l),1.);}', { t: { value: null }, p: { value: new THREE.Vector2() } });
    this.blur = sm('uniform sampler2D t;uniform vec2 d;varying vec2 u;void main(){vec3 c=texture2D(t,u).rgb*.227;c+=(texture2D(t,u+d*1.385).rgb+texture2D(t,u-d*1.385).rgb)*.316;c+=(texture2D(t,u+d*3.231).rgb+texture2D(t,u-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}', { t: { value: null }, d: { value: new THREE.Vector2() } });
    this.mix = sm(`uniform sampler2D t,a,b;uniform float k,w,ex;varying vec2 u;void main(){vec3 c=texture2D(t,u).rgb+texture2D(a,u).rgb*k+texture2D(b,u).rgb*k*1.25;float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.06);c*=mix(vec3(.97,1.,1.05),vec3(1.03,1.,.96),smoothstep(0.,.7,l));vec2 q=u-.5;c*=1.06-dot(q,q)*.5;gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`, { t: { value: null }, a: { value: null }, b: { value: null }, k: { value: .5 }, w: { value: 0 }, ex: { value: 1 } });
  }
  size(w, h) { this.free(); if (!this.ok || !G.quality) return; const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }, T = (d, x = {}) => new THREE.WebGLRenderTarget(Math.max(2, w / d | 0), Math.max(2, h / d | 0), { ...o, depthBuffer: false, ...x }); this.a = T(1, { samples: G.quality > 1 ? 4 : 2, depthBuffer: true }); this.b = [T(4), T(4), T(10), T(10)]; }
  free() { for (const t of [this.a, ...(this.b || [])]) t?.dispose(); this.a = null; this.b = null; }
  pass(m, to) { quad.material = m; G.renderer.setRenderTarget(to); G.renderer.render(qs, qc); }
  render() {
    const R = G.renderer; if (!this.a) { R.setRenderTarget(null); R.render(G.scene, G.camera); return; }
    R.setRenderTarget(this.a); R.render(G.scene, G.camera); const au = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; const [a, b, c, d] = this.b, s = (t, x, y) => { this.blur.uniforms.t.value = t.texture; this.blur.uniforms.d.value.set(x / t.width, y / t.height); };
    this.bright.uniforms.t.value = this.a.texture; this.bright.uniforms.p.value.set(1 / this.a.width, 1 / this.a.height); this.pass(this.bright, a); s(a, 1, 0); this.pass(this.blur, b); s(b, 0, 1); this.pass(this.blur, a); s(a, 1.6, 0); this.pass(this.blur, c); s(c, 0, 1); this.pass(this.blur, d); s(d, 1.6, 0); this.pass(this.blur, c); s(c, 0, 1.6); this.pass(this.blur, d);
    const m = this.mix.uniforms; m.t.value = this.a.texture; m.a.value = a.texture; m.b.value = d.texture; m.k.value = lerp(.35, .62, G.night); this.pass(this.mix, null); R.shadowMap.autoUpdate = au;
  }
}

/* ---------- Pfuetzen: Maske aus Rauschen, nur dort, wo World.puddles liegt ---------- */
export class Puddles {
  constructor(sky) {
    const L = G.world.puddles, p = [], u = [], s = [], ix = []; for (const [x, z, w, d, k] of L) { const n = p.length / 3, W = w * .62, D = d * .62, y = .0165; p.push(x - W, y, z + D, x + W, y, z + D, x + W, y, z - D, x - W, y, z - D); u.push(-1, 1, 1, 1, 1, -1, -1, -1); for (let i = 0; i < 4; i++) s.push(k, (x * 7.3 + z * 3.1) % 50); ix.push(n, n + 1, n + 2, n, n + 2, n + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('s', new THREE.Float32BufferAttribute(s, 2)); g.setIndex(ix);
    this.u = { zen: sky.zen, hor: sky.hor, sc: sky.sc, sun: sky.sun, t: { value: 0 }, wet: { value: 0 }, rain: { value: 0 }, night: sky.night, tR: { value: null }, mR: { value: new THREE.Matrix4() }, on: { value: 0 }, fogColor: { value: new THREE.Color() } };
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8, uniforms: this.u,
      vertexShader: 'attribute vec2 q,s;varying vec2 k,z;varying vec3 w;varying vec4 r;uniform mat4 mR;void main(){k=q;z=s;w=position;r=mR*vec4(position,1.);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 k,z;varying vec3 w;varying vec4 r;uniform vec3 zen,hor,sc,sun,fogColor;uniform float t,wet,rain,night,on;uniform sampler2D tR;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec2 rip(vec2 p){vec2 i=floor(p),o=vec2(0.);for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){vec2 c=i+vec2(a,b);float s=h(c);vec2 d=p-c-vec2(s,h(c+7.));float e=fract(t*1.4+s*9.),l=length(d);o+=normalize(d+1e-4)*sin((l-e*1.1)*26.)*smoothstep(.16,.0,abs(l-e*1.1))*(1.-e);}return o;}
void main(){float e=length(vec2(pow(abs(k.x),1.6),pow(abs(k.y),1.6)));float m=1.-e*.95+(n(w.xz*1.7+z.y)-.5)*.85+(n(w.xz*5.)-.5)*.28;float lv=mix(z.x>.5?.52:.8,.1,wet);float a=smoothstep(lv,lv+.16,m);if(a<.01)discard;
vec2 nn=(vec2(n(w.xz*2.+t*.35),n(w.zx*2.-t*.3))-.5)*.035+rip(w.xz*3.2)*rain*.075;vec3 v=normalize(w-cameraPosition),N=normalize(vec3(nn.x,1.,nn.y)),rf=reflect(v,N);
float y=max(rf.y,0.);vec3 c=mix(hor,zen,pow(smoothstep(0.,.62,y),.62));float sm=max(dot(rf,sun),0.);c+=sc*(pow(sm,700.)*8.+pow(sm,40.)*.5)*(1.-night*.8);c*=mix(1.,.55,rain);
if(on>.5){vec2 p=r.xy/r.w;c=texture2D(tR,clamp(p+nn*.55,.002,.998)).rgb;}
float f=.12+.88*pow(1.-max(dot(-v,N),0.),3.2);vec3 o=mix(vec3(.03,.032,.035)*(1.-night*.6),c,f);float d=length(w-cameraPosition);o=mix(o,fogColor,1.-exp(-d*.0035));
gl_FragColor=vec4(o,a*mix(.72,.93,f)*smoothstep(130.,70.,d));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); this.m.frustumCulled = false; this.m.renderOrder = 1; G.scene.add(this.m);
    this.cam = new THREE.PerspectiveCamera(); this.cam.layers.set(1); this.k = 0; this.near = []; this.nt = 0;
  }
  size(w, h) { this.rt?.dispose(); this.rt = null; if (G.quality > 1) this.rt = new THREE.WebGLRenderTarget(w * .42 | 0, h * .42 | 0, { type: THREE.HalfFloatType, samples: 0 }); this.u.tR.value = this.rt?.texture || null; }
  update(dt) { const u = this.u; u.t.value = G.t; u.wet.value = G.wet || 0; u.rain.value = G.rain || 0; u.fogColor.value.copy(G.scene.fog.color); this.nt -= dt; if (this.nt < 0) { this.nt = .4; const P = G.player; this.near = G.world.puddles.filter(q => Math.abs(q[0] - P.x) + Math.abs(q[1] - P.z) < 90); } }
  hit(x, z) { for (const q of this.near) if (Math.abs(q[0] - x) < q[2] * .5 && Math.abs(q[1] - z) < q[3] * .5) return true; return false; }
  mirror() { // echte Spiegelung (nur Hoch): Welt an y=0 gespiegelt in ein kleines Bild
    const C = G.camera, se = G.env.sea, wet = this.rt && C.position.y < 60 && !G.room && se.near() && !(G.wet > .3 && this.near.length > 2), on = this.rt && !G.room && C.position.y < 22 && this.near.length > 0 && !wet; this.u.on.value = on ? 1 : 0; se.u.sOn.value = wet ? 1 : 0; if (!on && !wet) return; const m = this.cam, R = G.renderer, Y = wet ? SEA : 0;
    m.fov = C.fov; m.aspect = C.aspect; m.near = C.near; m.far = 900; m.position.set(C.position.x, 2 * Y - C.position.y, C.position.z); const f = C.getWorldDirection(new THREE.Vector3()); m.up.set(0, -1, 0); m.up.set(0, 1, 0).reflect(new THREE.Vector3(0, 1, 0)); m.lookAt(m.position.x + f.x, m.position.y - f.y, m.position.z + f.z); m.updateMatrixWorld(); m.updateProjectionMatrix(); m.matrixWorldInverse.copy(m.matrixWorld).invert();
    this.u.mR.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse); if (wet) { se.u.sM.value.copy(this.u.mR.value); se.u.sR.value = this.rt.texture; }
    // schraege Schnittebene, damit nichts unter dem Boden mitspiegelt
    const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -Y - .03).applyMatrix4(m.matrixWorldInverse), cp = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), pm = m.projectionMatrix, q = new THREE.Vector4((Math.sign(cp.x) + pm.elements[8]) / pm.elements[0], (Math.sign(cp.y) + pm.elements[9]) / pm.elements[5], -1, (1 + pm.elements[10]) / pm.elements[14]); cp.multiplyScalar(2 / cp.dot(q)); pm.elements[2] = cp.x; pm.elements[6] = cp.y; pm.elements[10] = cp.z + 1; pm.elements[14] = cp.w; m.projectionMatrixInverse.copy(pm).invert();
    const au = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; R.setRenderTarget(this.rt); R.render(G.scene, m); R.setRenderTarget(null); R.shadowMap.autoUpdate = au;
  }
}

/* ---------- Regen ---------- */
export class Rain {
  constructor() {
    const N = 2200, p = new Float32Array(N * 6), e = new Float32Array(N * 2); for (let i = 0; i < N; i++) { const x = rnd(-24, 24), y = rnd(18), z = rnd(-24, 24); p.set([x, y, z, x, y, z], i * 6); e[i * 2 + 1] = 1; }
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 1)); this.u = { t: { value: 0 }, a: { value: 0 }, r: { value: 0 }, c: { value: new THREE.Color() } };
    this.m = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, vertexShader: 'attribute float e;uniform float t,r;varying float o;void main(){vec3 p=position;vec2 c=floor(cameraPosition.xz/48.);p.xz+=c*48.;p.xz+=48.*step(p.xz,cameraPosition.xz-24.)-48.*step(cameraPosition.xz+24.,p.xz);float s=19.+fract(position.x*7.)*7.;p.y=mod(position.y-t*s,18.)+cameraPosition.y-7.;p.y+=e*.62;p.x+=e*.05;o=(1.-e*.8)*smoothstep(r,r+2.,length(p.xz-cameraPosition.xz));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'uniform float a;uniform vec3 c;varying float o;void main(){gl_FragColor=vec4(c,a*o);}' })); this.m.frustumCulled = false; this.m.renderOrder = 6; this.m.visible = false; G.scene.add(this.m); this.st = 0; this.roof = 0;
  }
  update(dt) { const r = G.rain || 0, c = G.camera.position; this.m.visible = r > .02; if (!this.m.visible) return; this.g.setDrawRange(0, [900, 1900, 4400][G.quality] * r); this.u.t.value = G.t; this.st -= dt; if (this.st < 0) { this.st = .25; this.roof = G.world.ray(c.x, c.y, c.z, 0, 1, 0, 24, false) < 23.9 ? 1 : 0; } this.u.r.value = damp(this.u.r.value, this.roof * 11, 8, dt); this.u.a.value = .3 * r; this.u.c.value.copy(G.scene.fog.color).lerp(new THREE.Color('#dfeaff'), .55); if (!this.roof && G.quality) for (let i = 0; i < 2 * r; i++) if (Math.random() < .8) { const x = c.x + rnd(-13, 13), z = c.z + rnd(-13, 13), y = G.world.floor(x, z); if (y > -1) G.fx.add(x, y + .05, z, { vy: .9, v: .25, life: .16, size: .09, a: .5, c: [.7, .78, .85], g: 6 }); } }
}

/* ---------- Brandung ---------- */
export class Surf {
  constructor() { const w = BEACH.x1 - BEACH.x0, g = new THREE.PlaneGeometry(w, 34, 1, 1).rotateX(-Math.PI / 2); this.u = { t: { value: 0 }, c: { value: new THREE.Color() } }; this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, polygonOffset: true, polygonOffsetFactor: -2, vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}', fragmentShader: `varying vec3 w;uniform float t;uniform vec3 c;float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){float z=w.z-${(BEACH.z0 + 33).toFixed(1)}+(n(vec2(w.x*.045,t*.1))-.5)*7.+(n(vec2(w.x*.21,t*.16+4.))-.5)*2.4;float a=0.;for(int i=0;i<3;i++){float p=fract(t*.075+float(i)/3.);float y=mix(24.,0.,p);float b=z-y;float f=smoothstep(-.5,.1,b)*smoothstep(mix(1.2,5.,p),.0,b);a+=f*smoothstep(0.,.25,p)*smoothstep(1.,.8,p)*(.35+.65*n(w.xz*vec2(1.3,2.)+t*.3))*smoothstep(.2,.75,n(w.xz*3.+float(i)*9.)+.35*p);}gl_FragColor=vec4(c,clamp(a,0.,.9));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); this.m.position.set((BEACH.x0 + BEACH.x1) / 2, SEA + .05, BEACH.z0 + 45); this.m.renderOrder = 1; G.scene.add(this.m); }
  update() { this.u.t.value = G.t; this.u.c.value.set('#fff').lerp(G.scene.fog.color, .35).multiplyScalar(lerp(1, .35, G.night)); this.m.visible = G.camera.position.z > 60; }
}

/* ---------- Weicher Bodenschatten unter Autos und Figuren ---------- */
export class Blobs {
  constructor() { const [c, x] = canvas(64), g = x.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.95)'); g.addColorStop(.45, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); this.m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex(c, { repeat: false }), color: '#000', transparent: true, opacity: .62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }), 130); this.m.frustumCulled = false; this.m.renderOrder = 1; G.scene.add(this.m); this.M = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.v = new THREE.Vector3(); this.s = new THREE.Vector3(); }
  update() { let n = 0; const put = (x, y, z, w, d, h, tilt = 0) => { if (n >= 130) return; this.q.setFromEuler(E.set(-tilt, h, 0, 'YXZ')); this.m.setMatrixAt(n++, this.M.compose(this.v.set(x, y + .025, z), this.q, this.s.set(w, 1, d))); }, P = G.player; for (const c of G.cars) if (c.g.visible && hyp(c.x - P.x, c.z - P.z) < 90) put(c.x, c.y, c.z, c.d.w * 3.1, c.d.l * 2.75, c.h, c.slope || 0); for (const L of [G.peds, G.cops]) for (const o of L) if (o.D < 45 && o.h.mesh.visible) put(o.h.pos.x, (o.gy ?? o.h.pos.y), o.h.pos.z, .95, .95, 0); if (!P.car && P.h.ground && !P.swim) put(P.x, P.y, P.z, .95, .95, 0); if (G.dog) put(G.dog.x, G.dog.y, G.dog.z, .6, 1.1, G.dog.h); this.m.count = n; this.m.instanceMatrix.needsUpdate = true; }
}
const E = new THREE.Euler(); void clamp; void noise3;
