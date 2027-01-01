/* Brunos Koerper aus Blender (glTF): Fell in Schichten, Bewegungen mischen, Blinzeln, Blick, Halsbaender. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { ohne, damp, clamp } from './util.js';
const NZ = `float hH(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float hN(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hH(i),hH(i+vec3(1,0,0)),f.x),mix(hH(i+vec3(0,1,0)),hH(i+vec3(1,1,0)),f.x),f.y),mix(mix(hH(i+vec3(0,0,1)),hH(i+vec3(1,0,1)),f.x),mix(hH(i+vec3(0,1,1)),hH(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
export const HBAND = [['pink', 'Pinkes Halsband', 0, '#ff3d8f'], ['tuerkis', 'Türkises Halsband', 15, '#1fd0c4'], ['schwarz', 'Schwarzes Lederband', 20, '#1c191b'], ['nieten', 'Nietenhalsband', 45, '#241f22', 'nieten'], ['tuch', 'Rotes Halstuch', 35, '#c8242c', 'tuch'], ['neon', 'Leuchthalsband', 60, '#48ff8a', 'glut'], ['kette', 'Goldkette', 250, '#ffc34a', 'kette']];
let DATEN = null;
/* glb einmal lesen, Bewegungen in flache Listen umrechnen */
export async function hundLaden(u8) {
  const gl = await new GLTFLoader().parseAsync(u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength), ''), M = {}; let sk = null; gl.scene.updateMatrixWorld(true); gl.scene.traverse(o => { if (o.isSkinnedMesh) { M[o.name] = o; sk ||= o.skeleton; } });
  const bn = sk.bones.map(b => b.name), K = {}; for (const a of gl.animations) { const T = a.duration, n = Math.max(2, Math.round(T * (T < 1.5 ? 30 : 10)) + 1), q = new Float32Array(n * bn.length * 4), p = {}; for (let i = 0; i < n; i++) for (let b = 0; b < bn.length; b++) q[(i * bn.length + b) * 4 + 3] = 1; for (const t of a.tracks) { const k = t.name.lastIndexOf('.'), b = bn.indexOf(t.name.slice(0, k)), f = t.createInterpolant(); if (b < 0) continue; if (t.name.endsWith('quaternion')) for (let i = 0; i < n; i++) q.set(f.evaluate(Math.min(T - 1e-5, i / (n - 1) * T)), (i * bn.length + b) * 4); else if (t.name.endsWith('position')) { const r = sk.bones[b].position, o = p[b] = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const e = f.evaluate(Math.min(T - 1e-5, i / (n - 1) * T)); o[i * 3] = e[0] - r.x; o[i * 3 + 1] = e[1] - r.y; o[i * 3 + 2] = e[2] - r.z; } } } K[a.name.replace(/^\+/, '')] = { T, n, q, p, zu: a.name[0] === '+' }; }
  return DATEN = { szene: gl.scene, M, K, bn };
}
export const hundDa = () => !!DATEN;
const U = { uL: { value: 1 }, uN: { value: 8 }, uNass: { value: 0 }, uZeit: { value: 0 }, uSchnee: { value: 0 } };
function fellMat(schicht) {
  const m = ohne(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 })); m.customProgramCacheKey = () => 'hund' + schicht; m.onBeforeCompile = function (s) {
    Object.assign(s.uniforms, U); s.vertexShader = 'attribute float _fell;attribute vec3 _strich;attribute float _glanz;uniform float uL,uN,uNass,uZeit;varying float vH,vF,vGl;varying vec3 vR;\n' + s.vertexShader.replace('#include <skinning_vertex>', `#include <skinning_vertex>
vR=position;vF=_fell*.06;vGl=_glanz;vH=0.;${schicht ? `{vH=(float(gl_InstanceID)+1.)/uN;float L=vF*uL*(1.-uNass*.55);vec3 N=normalize(objectNormal),D=_strich;
#ifdef USE_SKINNING
D=(bindMatrixInverse*(skinWeight.x*boneMatX+skinWeight.y*boneMatY)*vec4(_strich,0.)).xyz;
#endif
D=normalize(D+vec3(0.,-.35,0.)+.12*vec3(sin(uZeit*1.7+position.z*9.),0.,cos(uZeit*1.3+position.x*9.)));transformed+=N*L*vH*(.62-.3*uNass)+D*L*(vH*vH*.72+vH*.16);if(_fell<.02)vH=-9.;}` : ''}`);
    s.fragmentShader = 'uniform float uNass,uSchnee;varying float vH,vF,vGl;varying vec3 vR;\n' + NZ + '\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
float hB=hN(vR*85.)*.6+hN(vR*190.)*.4;
${schicht ? `if(vH<0.||vF<.0012)discard;{float px=length(fwidth(vR)),sc=620.;sc/=exp2(clamp(ceil(log2(px*sc*1.1)),0.,4.));vec3 p=vR*sc*(1.-uNass*.35)+hB*1.4,i=floor(p),f=fract(p)-.5;float r=hH(i),d=length(f+(vec3(hH(i+3.1),hH(i+7.7),hH(i+5.3))-.5)*.5);if(r*.75+.25+hB*.25<vH||d>.62*(1.-vH*.72))discard;float st=.82+.36*hH(i+11.);diffuseColor.rgb*=mix(.50,1.20,vH)*st*mix(.86,1.12,hB);}` : `float tief=smoothstep(0.,.012,vF);diffuseColor.rgb*=mix(1.,.56,tief)*mix(.9,1.08,hB);`}
diffuseColor.rgb*=1.-uNass*.45*smoothstep(0.,.004,vF);`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(vGl,.42,uNass*.8);')
      .replace('#include <opaque_fragment>', `${schicht ? `{float fr=pow(1.-saturate(dot(normalize(vViewPosition),normal)),2.5);outgoingLight*=1.+fr*.55*vH;}` : ''}\n#include <opaque_fragment>`);
  }; return m;
}
let FM = null, SM = null, GM = null, TM = null;
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _r = new THREE.Quaternion(), EI = new THREE.Quaternion();
export class HundKoerper {
  constructor() {
    const { M, K, bn } = DATEN, g = this.g = new THREE.Group(), alt = M.fell.skeleton; FM ||= fellMat(0); SM ||= fellMat(1); GM ||= (() => { const m = ohne(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3 })); m.onBeforeCompile = s => { s.vertexShader = 'attribute float _glanz;varying float vGl;\n' + s.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\nvGl=_glanz;'); s.fragmentShader = 'varying float vGl;\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vGl;'); }; m.customProgramCacheKey = () => 'hundglatt'; return m; })(); TM ||= GM.clone(); TM.onBeforeCompile = GM.onBeforeCompile; TM.customProgramCacheKey = GM.customProgramCacheKey;
    const B = this.B = alt.bones.map(b => { const o = new THREE.Bone(); o.name = b.name; o.position.copy(b.position); o.quaternion.copy(b.quaternion); o.r0 = b.quaternion.clone(); o.p0 = b.position.clone(); return o; }); alt.bones.forEach((b, i) => { const p = alt.bones.indexOf(b.parent); p < 0 ? g.add(B[i]) : B[p].add(B[i]); }); this.I = {}; bn.forEach((n, i) => this.I[n] = i); const S = this.S = new THREE.Skeleton(B, alt.boneInverses);
    const mk = (geo, mat, n) => { const m = new THREE.SkinnedMesh(geo, mat); m.bind(S, new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = n !== 'pelz'; m.receiveShadow = true; m.name = n; g.add(m); return m; }; this.haut = mk(M.fell.geometry, FM, 'fell'); this.glatt = mk(M.glatt.geometry, GM, 'glatt'); { const ig = new THREE.InstancedBufferGeometry(), q = M.fell.geometry; ig.index = q.index; for (const k in q.attributes) ig.setAttribute(k, q.attributes[k]); ig.instanceCount = 8; this.pelz = mk(ig, SM, 'pelz'); this.ig = ig; } this.hb = {}; for (const n of ['band', 'marke', 'nieten', 'kette', 'tuch']) { const m = this.hb[n] = mk(M['hb_' + n].geometry, TM.clone(), 'hb_' + n); m.material.onBeforeCompile = GM.onBeforeCompile; m.material.customProgramCacheKey = GM.customProgramCacheKey; if (n === 'tuch') m.material.side = THREE.DoubleSide; }
    this.K = K; this.w = { stehen: 1 }; this.z = {}; this.t = {}; this.ue = {}; this.ph = 0; this.einmal = null; this.blick = [0, 0]; this.bl = [0, 0]; this.lidT = 2; this.lid = 0; this.band('pink'); this.Q = new Float32Array(B.length * 4); this.P = new Float32Array(B.length * 3);
  }
  band(id) { const b = HBAND.find(q => q[0] === id) || HBAND[0], a = b[4]; this.bandId = b[0]; const s = this.hb; s.band.visible = a !== 'kette' && a !== 'tuch'; s.marke.visible = s.band.visible; s.nieten.visible = a === 'nieten'; s.kette.visible = a === 'kette'; s.tuch.visible = a === 'tuch'; for (const n of ['band', 'tuch']) { s[n].material.color.set(b[3]); s[n].material.emissive.set(a === 'glut' ? b[3] : '#000'); s[n].material.emissiveIntensity = 1.6; } for (const n of ['nieten', 'kette', 'marke']) { s[n].material.metalness = .9; s[n].material.color.set('#ffffff'); } }
  /* z: Gewichte der Grundbewegungen, v: Tempo */
  spiele(n) { this.einmal = { n, t: 0, w: 0 }; }
  update(dt, ziel, v, zu, rate = 9) {
    const { K, B, Q, P, I } = this, N = B.length; Q.fill(0); P.fill(0); const w = this.w; let sum = 0; const e = this.einmal; if (e) { e.t += dt; const T = K[e.n].T; if (e.t >= T) { this.einmal = null; } else e.w = clamp(Math.min(e.t / .09, (T - e.t) / .14), 0, 1); }
    for (const n in ziel) w[n] ??= 0; for (const n in w) { w[n] = damp(w[n], ziel[n] || 0, rate, dt); if (w[n] < .002 && !ziel[n]) delete w[n]; else sum += w[n]; } const ew = this.einmal?.w || 0; let VT = 0, WT = 0; const GV = { laufen: .95, traben: 2.4, rennen: 7 }; for (const n in GV) if (w[n]) { VT += w[n] * K[n].T * GV[n]; WT += w[n]; } if (WT > .001) this.ph = (this.ph + dt * clamp(v / (VT / WT), .35, 4.2)) % 1; else this.ph = 0;
    const misch = (k, t, g) => { const c = K[k], x = clamp(t, 0, .99999) * (c.n - 1), i = Math.floor(x), f = x - i, q = c.q, a = i * N * 4, b = a + N * 4; for (let j = 0; j < N; j++) { const o = j * 4; let s = 1 - f, u = f; const x0 = q[a + o], y0 = q[a + o + 1], z0 = q[a + o + 2], w0 = q[a + o + 3]; if (x0 * q[b + o] + y0 * q[b + o + 1] + z0 * q[b + o + 2] + w0 * q[b + o + 3] < 0) u = -u; if (w0 < 0) { s = -s; u = -u; } Q[o] += g * (x0 * s + q[b + o] * u); Q[o + 1] += g * (y0 * s + q[b + o + 1] * u); Q[o + 2] += g * (z0 * s + q[b + o + 2] * u); Q[o + 3] += g * (w0 * s + q[b + o + 3] * u); } for (const j in c.p) { const p = c.p[j], a = i * 3, o = j * 3; for (let k = 0; k < 3; k++) P[o + k] += g * (p[a + k] * (1 - f) + p[a + 3 + k] * f); } };
    for (const n in w) { const G = n in GV, t = this.t[n] = G ? this.ph : ((this.t[n] || 0) + dt / K[n].T) % 1; misch(n, t, w[n] / sum * (1 - ew)); } if (ew) misch(e.n, e.t / K[e.n].T, ew);
    for (let j = 0; j < N; j++) { const o = j * 4, b = B[j]; b.quaternion.set(Q[o], Q[o + 1], Q[o + 2], Q[o + 3]).normalize(); b.position.set(b.p0.x + P[j * 3], b.p0.y + P[j * 3 + 1], b.p0.z + P[j * 3 + 2]); }
    /* Zusaetze obendrauf: wedeln, bellen, knurren, hecheln, schnueffeln, geniessen */
    for (const n in zu) this.ue[n] ??= { w: 0, t: 0 }; for (const n in this.ue) { const u = this.ue[n], c = K[n], z = zu[n] || 0; u.w = damp(u.w, Math.min(1.3, z), n === 'bellen' ? 30 : 7, dt); if (u.w < .004) { if (!z) { delete this.ue[n]; } continue; } u.t = (u.t + dt * (n === 'wedeln' ? .55 + .6 * Math.min(1.3, z) : 1) / c.T) % 1; const x = u.t * (c.n - 1), i = Math.floor(x), f = x - i; for (let j = 0; j < N; j++) { const a = (i * N + j) * 4, b = a + N * 4, q = c.q; if (Math.abs(q[a + 3]) > .999999 && Math.abs(q[b + 3]) > .999999) continue; _q.fromArray(q, a).slerp(_r.fromArray(q, b), f); B[j].quaternion.multiply(_r.copy(EI).slerp(_q, u.w)); } for (const j in c.p) { const p = c.p[j], a = i * 3; B[j].position.x += u.w * (p[a] * (1 - f) + p[a + 3] * f); B[j].position.y += u.w * (p[a + 1] * (1 - f) + p[a + 4] * f); B[j].position.z += u.w * (p[a + 2] * (1 - f) + p[a + 5] * f); } }
    const dr = (n, x, y, z) => B[I[n]].quaternion.multiply(_q.setFromEuler(_e.set(x, y, z, 'YXZ'))); this.bl[0] = damp(this.bl[0], this.blick[0], 6, dt); this.bl[1] = damp(this.bl[1], this.blick[1], 6, dt); const [gy, gx] = this.bl; dr('hals', gx * .4, gy * .5, 0); dr('kopf', gx * .6, gy * .55, this.neig || 0);
    this.lidT -= dt; if (this.lidT < 0) this.lidT = 1.8 + Math.random() * 3.5; const l = this.lidT < .16 ? Math.sin(this.lidT / .16 * Math.PI) : 0; if (l > 0) { dr('lidL', l * 1.15, 0, 0); dr('lidR', l * 1.15, 0, 0); } U.uZeit.value = (U.uZeit.value + dt) % 1000;
  }
  /* Fell je nach Abstand und Grafikstufe */
  fell(abstand, stufe, nass) { const n = abstand > 26 ? 0 : Math.round(([0, 7, 12, 18][stufe] || 0) * clamp(1.25 - abstand / 26, .35, 1)); this.pelz.visible = n > 1; if (n > 1) { this.ig.instanceCount = n; U.uN.value = n; } U.uNass.value = nass; }
  knochen(n) { return this.B[this.I[n]]; }
}
