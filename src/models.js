/* Modelle aus Blender: Autos, Strassenmoebel, Waffen, Boote, Baeume. */
import * as THREE from 'three';
import { unpack, raw } from './pack.js';
import { canvas, rng, hyp, clamp } from './util.js';
import { part, schildMat } from './parts.js';

let C = null, P = null, H = null; const cg = new Map(), pg = new Map();
export function loadModels() { C = unpack(raw('d-cars')); P = unpack(raw('d-props')); H = unpack(raw('d-houses')); }
const mk = (D, k, sc) => { const p = D[k + '.p']; if (!p) return null; const g = new THREE.BufferGeometry(), n = p.length / 3, a = new Float32Array(p.length); for (let i = 0; i < p.length; i++) a[i] = p[i] / sc; g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('normal', new THREE.BufferAttribute(D[k + '.n'], 3, true)); g.setAttribute('color', new THREE.BufferAttribute(D[k + '.c'], 3, true)); g.setIndex(new THREE.BufferAttribute(D[k + '.i'], 1)); void n; return g; };
export const carPart = (t, hd, part) => { const k = t + (hd ? 1 : 0) + '.' + part; if (!cg.has(k)) cg.set(k, mk(C, k, 8000) || (part === 'liv' ? null : mk(C, t + '1.' + part, 8000) || new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3)))); return cg.get(k); };
export const wheelGeo = (k, hd) => carPart('w' + k, hd, 'w');
export const model = k => { if (!pg.has(k)) { const D = P[k + '.p'] ? P : H, g = mk(D, k, D.meta[k]) || part(k); if (g && D[k + '.uv']) g.setAttribute('uv', new THREE.BufferAttribute(D[k + '.uv'], 2, true)); pg.set(k, g); } return pg.get(k); };

export const propMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .12, envMapIntensity: .9 });
/* Palmen, Baeume und Laub im Wind */
const wind = (m, key) => { m.onBeforeCompile = function (s) { THREE.Material.prototype.onBeforeCompile.call(this, s); s.vertexShader = 'uniform float uSeaT,uWind;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
{float ph=instanceMatrix[3].x*.23+instanceMatrix[3].z*.17,hy=max(position.y,0.),r=length(position.xz),b=sin(uSeaT*1.1+ph)*.6+sin(uSeaT*2.3+ph*2.1)*.4+.5;transformed.xz+=vec2(.8,.45)*b*hy*hy*.0018*uWind;float w=smoothstep(.5,2.6,r)*smoothstep(2.2,4.,hy);transformed.y+=sin(uSeaT*2.7+ph+r*1.7+atan(position.z,position.x)*3.)*.085*w*uWind;transformed.xz+=vec2(sin(uSeaT*3.3+position.y*3.+ph),cos(uSeaT*2.9+position.x*3.+ph))*.035*w*uWind;}
#endif`); }; m.customProgramCacheKey = () => key; return m; };
let palmM; const palmMat = () => palmM ||= wind(propMat.clone(), 'palme');
export const gunMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .38, metalness: .55, envMapIntensity: 1.4 });
export const glassMat = new THREE.MeshPhysicalMaterial({ color: '#7f979c', roughness: .03, metalness: 0, transparent: true, opacity: .34, envMapIntensity: 1.8, depthWrite: false, side: THREE.DoubleSide });
export const houseMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .84, metalness: 0, envMapIntensity: .6 });
export const winMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .05, metalness: .25, envMapIntensity: .95, emissive: '#fff', emissiveIntensity: 0 }); // Farbe = Licht im Zimmer
winMat.onBeforeCompile = function (q) { THREE.Material.prototype.onBeforeCompile.call(this, q); q.fragmentShader = q.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb = vec3(.035, .05, .06);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor * vColor;'); }; winMat.customProgramCacheKey = () => 'fenster';
let leaf; export const leafMat = () => { if (leaf) return leaf; const [c, x] = canvas(256), r = rng(12); x.clearRect(0, 0, 256, 256); // Zweig mit vielen Blaettern
  for (let b = 0; b < 9; b++) { const a = b / 9 * 6.28 + r() * .5; x.strokeStyle = '#4d3f2c'; x.lineWidth = 2; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + Math.cos(a) * 100, 128 + Math.sin(a) * 100); x.stroke(); for (let i = 0; i < 26; i++) { const t = .12 + r() * .88, e = a + (r() - .5) * .75, X = 128 + Math.cos(e) * 112 * t, Y = 128 + Math.sin(e) * 112 * t, L = 9 + r() * 7, h = r(); x.save(); x.translate(X, Y); x.rotate(r() * 6.28); x.fillStyle = `rgb(${88 + h * 60 | 0},${112 + h * 58 | 0},${42 + h * 26 | 0})`; x.beginPath(); x.ellipse(0, 0, L, L * .46, 0, 0, 7); x.fill(); x.strokeStyle = 'rgba(40,60,20,.5)'; x.lineWidth = 1; x.beginPath(); x.moveTo(-L, 0); x.lineTo(L, 0); x.stroke(); x.restore(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; leaf = new THREE.MeshStandardMaterial({ map: t, vertexColors: true, alphaTest: .4, side: THREE.DoubleSide, roughness: .85, envMapIntensity: .5 }); return wind(leaf, 'laub'); };

/* Viele gleiche Dinge als Instanzen, nach Kartenstuecken getrennt; weit weg einfache Fassung */
const CH = 120, FARD = { laterne: 330, altlaterne: 260, ampel: 260, bank: 130, eimer: 100, container: 190, hydrant: 90, baum: 420, laub: 420, palme: 420, stein: 200, yacht: 700, boot: 380, rturm: 380, schirm: 260, liege: 170, bus: 260, leit: 240, hecke: 170, zaun: 110, gitter: 120, schild: 150, kegel: 90, sperre: 110, kiste: 120, automat: 150, ballen: 200, fenb: 85, fenp: 85, fenq: 85, klima: 70, schuessel: 60 }, HOUSES = /^g?(fach|stadt|villa|hof|scheune|reihe|kirche|tor|tanke|brunnen)/, BIG = k => HOUSES.test(k), NEARD = 38;
export class Models {
  constructor() { this.m = new Map(); this.list = []; }
  add(k, x, y, z, h = 0, s = 1, tint) { const q = `${k}|${Math.floor(x / CH)}|${Math.floor(z / CH)}${y > 200 ? "|1" : ""}`; let l = this.m.get(q); if (!l) this.m.set(q, l = []); const e = [x, y, z, h, s, tint]; e.key = k; l.push(e); return e; }
  build(S) { const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Z = new THREE.Vector3(), U = new THREE.Vector3(0, 1, 0), c = new THREE.Color(); for (const [q, l] of this.m) { const k = q.split('|')[0], leafy = k.startsWith('laub'), base = k.replace(/\d+$/, ''); const make = (key, far) => { const g = model(key); if (!g) return null; const m = new THREE.InstancedMesh(g, leafy ? leafMat() : k === 'bootglas' ? glassMat : BIG(k) ? k[0] === 'g' ? winMat : houseMat : base === 'schild' ? schildMat() : base === 'palme' || base === 'baum' ? palmMat() : propMat, l.length); l.forEach(([x, y, z, h, s, t], i) => { M.compose(V.set(x, y, z), Q.setFromAxisAngle(U, h), typeof s === 'number' ? Z.set(s, s, s) : Z.set(...s)); m.setMatrixAt(i, M); if (t) m.setColorAt(i, c.set(t)); else if (l.some(e => e[5])) m.setColorAt(i, c.set('#fff')); }); m.computeBoundingSphere(); m.castShadow = !far || /^(baum|laub|palme|yacht|rturm)/.test(k) || BIG(k); m.receiveShadow = !leafy; m.visible = false; if (BIG(k)) m.layers.enable(1); S.add(m); return m; };
      const near = make(k), far = make(k + '_f', true), b = near.boundingSphere, it = { near, far, x: b.center.x, z: b.center.z, r: b.radius, d: BIG(k) ? 620 : FARD[base] || 150, k: base, n: BIG(k) ? 95 : NEARD }; this.list.push(it); l.forEach((e, i) => { e.it = it; e.i = i; }); } this.m.clear(); }
  lod(x, z, q) { const f = [.62, .85, 1.15, 1.7][q]; for (const o of this.list) { const d = hyp(o.x - x, o.z - z) - o.r, on = d < o.d * f, n = !o.far || d < o.n * f; o.near.visible = on && n; if (o.far) o.far.visible = on && !n; } }
}
void clamp;
