/* Autos: Formen, Lack/Rost/Beulen und eine gemeinsame Fahrphysik fuer Spieler, Verkehr und Police. */
import * as THREE from 'three';
import { Geo, clamp, damp, lerp, noise3, wrap, hyp, canvas, tex, TAU, rnd, cvTex } from './util.js';
import { G } from './state.js';
import { SEA, floorAt, onRoad } from './layout.js';
import { carPart, wheelGeo, glassMat } from './models.js';
import { Human, humanMat } from './human.js';

const T = { // l=halbe Laenge, w=halbe Breite, Karosserie [z,b,unten,oben], Kabine
  rost: { l: 2.0, w: .82, wb: 1.24, wr: .3, cab: { y: .92, h: 1.42, b0: .74, b1: .62, z0: -1.88, z1: .86, t0: -1.62, t1: .22 }, power: 7.5, max: 19, grip: 5, mass: .9 },
  limo: { l: 2.3, w: .9, wb: 1.4, wr: .33, cab: { y: .95, h: 1.44, b0: .79, b1: .62, z0: -1.72, z1: .95, t0: -1.05, t1: .22 }, power: 10, max: 30, grip: 6.5, mass: 1.1 },
  kombi: { l: 2.15, w: .87, wb: 1.32, wr: .32, cab: { y: .95, h: 1.5, b0: .77, b1: .63, z0: -2.02, z1: .9, t0: -1.78, t1: .15 }, power: 9, max: 27, grip: 6, mass: 1 },
  sport: { l: 2.2, w: .94, wb: 1.35, wr: .35, cab: { y: .84, h: 1.22, b0: .76, b1: .56, z0: -1.55, z1: .85, t0: -.75, t1: .05 }, power: 15, max: 41, grip: 8, mass: 1.05 },
  van: { l: 2.5, w: .97, wb: 1.55, wr: .35, cab: { y: 1.12, h: 1.98, b0: .89, b1: .8, z0: .3, z1: 1.88, t0: .3, t1: 1.12 }, power: 8, max: 24, grip: 5.5, mass: 1.7 },
  suv: { l: 2.32, w: .96, wb: 1.42, wr: .385, cab: { y: 1.12, h: 1.74, b0: .86, b1: .7, z0: -2.2, z1: 1, t0: -1.8, t1: .1 }, power: 10, max: 31, grip: 6.2, mass: 1.5 },
  pickup: { l: 2.6, w: .96, wb: 1.62, wr: .385, cab: { y: 1.12, h: 1.75, b0: .86, b1: .7, z0: -.9, z1: 1.1, t0: -.6, t1: .3 }, power: 9, max: 29, grip: 5.8, mass: 1.6 },
};
export const TYPES = T;
/* Lack: Farbe je Auto, Rueckseiten (Innenhaut) dunkel, dazu Klarlack */
const paints = new Map(), inner = m => { m.side = THREE.DoubleSide; m.onBeforeCompile = function (q) { THREE.Material.prototype.onBeforeCompile.call(this, q); q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nattribute float scr; varying float vScr; varying vec3 vOp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvScr = scr; vOp = position;'); q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>
varying float vScr; varying vec3 vOp; float kh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float kn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(kh(i),kh(i+vec2(1,0)),f.x),mix(kh(i+vec2(0,1)),kh(i+vec2(1,1)),f.x),f.y);} float krz(){ if (vScr < .02) return 0.; float l = vOp.z + vOp.x * .8; float p = smoothstep(.42, .62, kn(vec2(l * 3.1 + 7., vOp.y * 5.))); return smoothstep(.7, .8, kn(vec2(l * 2.6, vOp.y * 130. + l * 9.)) + vScr * .06) * smoothstep(.1, .7, vScr) * p; }`).replace('#include <color_fragment>', '#include <color_fragment>\nfloat kr = krz(); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.4, .41, .42), kr * .75);\nif (!gl_FrontFacing) diffuseColor.rgb = vec3(.035);'); }; m.customProgramCacheKey = () => 'lack'; return m; };
const paint = (c, junk) => { const k = c + (junk ? 'j' : '') + (G.quality ? 1 : 0); if (!paints.has(k)) paints.set(k, inner(junk ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, metalness: .1, envMapIntensity: .6 }) : G.quality ? new THREE.MeshPhysicalMaterial({ color: c, vertexColors: true, roughness: .46, metalness: .4, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.3 }) : new THREE.MeshStandardMaterial({ color: c, vertexColors: true, roughness: .28, metalness: .35, envMapIntensity: 1.2 }))); return paints.get(k); };
export const swapPaint = () => { for (const c of G.cars) if (c.body) c.body.material = paint(c.color, c.o.wear); };
const trimMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .25, envMapIntensity: 1 });
const wheelMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .35, envMapIntensity: 1.1 });
export const headOff = new THREE.MeshStandardMaterial({ color: '#cfd6da', roughness: .15, metalness: .2 });
export const headOn = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.9, 2.3) });
const tailOff = new THREE.MeshStandardMaterial({ color: '#7a1512', roughness: .3 }), tailOn = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, .07, .04) }), tailBrake = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, .25, .15) });
const blueA = new THREE.MeshBasicMaterial({ color: '#123' }), blueB = new THREE.MeshBasicMaterial({ color: '#123' });
export function flashPolice(t) { const f = Math.floor(t * 9) % 6; blueA.color.setRGB(...(f === 0 || f === 2 ? [.4, 1.4, 7] : [.03, .07, .3])); blueB.color.setRGB(...(f === 3 || f === 5 ? [.4, 1.4, 7] : [.03, .07, .3])); }

const cache = new Map(), memo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
const RUST = ['#4f2816', '#6b3a20', '#351c11'].map(c => new THREE.Color(c));
/* Rost, Fremdteile und Beulen fuer alte Autos */
function wearGeo(g0, color, wear) {
  const g = g0.clone(), p = g.attributes.position, n = g.attributes.normal, c0 = g.attributes.color, a = new Float32Array(p.count * 3), base = new THREE.Color(color), fade = base.clone().lerp(new THREE.Color('#8d8878'), .22 * wear), sp = new THREE.Color('#52616b');
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = noise3(x * 2.1 + 5, y * 3.1, z * 1.7 + 9) * .6 + noise3(x * 6, y * 7 + 3, z * 5) * .4, th = .74 - wear * .27 - Math.max(0, .55 - y) * .35 * wear, k = clamp((q - th) * 14 + .5, 0, 1), C = z > .8 && z < 1.8 && x > .3 && wear > .3 ? sp : fade, R = RUST[Math.floor(noise3(x * 13, y * 13, z * 11) * 2.99)]; a[i * 3] = lerp(C.r, R.r, k) * c0.getX(i); a[i * 3 + 1] = lerp(C.g, R.g, k) * c0.getY(i); a[i * 3 + 2] = lerp(C.b, R.b, k) * c0.getZ(i); const e = Math.max(0, noise3(x * 1.7 + 40, y * 2.2, z * 1.5 + 7) - .52) * .30 * wear * smoothY(y); p.setXYZ(i, x - n.getX(i) / 127 * 0 - n.getX(i) * e, y - n.getY(i) * e, z - n.getZ(i) * e); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
const smoothY = y => clamp((y - .3) * 4, 0, 1) * clamp((1.0 - y) * 5, 0, 1);
const RIM = { rost: 'rost', limo: 'alu', kombi: 'alu', sport: 'sport', van: 'stahl', suv: 'suv', pickup: 'suv' };
let livM; const livery = () => { if (livM) return livM; const [c, x] = canvas(1024, 96); x.fillStyle = '#f3f5f6'; x.fillRect(0, 0, 1024, 96); for (let i = 0; i < 22; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#1c4fae' : '#e9d64a'; x.fillRect(i * 48 - 8, j * 48, 48, 48); } x.fillStyle = '#143a86'; x.fillRect(330, 0, 364, 96); x.fillStyle = '#fff'; x.font = '700 92px "Barlow Condensed",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('POLICE', 512, 52); livM = new THREE.MeshStandardMaterial({ map: tex(c, { repeat: false }), roughness: .35, metalness: .1, envMapIntensity: 1.1, polygonOffset: true, polygonOffsetFactor: -2 }); return livM; };
const livGeo = t => memo('liv' + t, () => { const g = carPart(t, 1, 'liv').clone(), p = g.attributes.position, L = T[t].l, u = new Float32Array(p.count * 2); let y0 = 9, y1 = -9; for (let i = 0; i < p.count; i++) { y0 = Math.min(y0, p.getY(i)); y1 = Math.max(y1, p.getY(i)); } for (let i = 0; i < p.count; i++) { const z = p.getZ(i) / (L * 1.9) + .5; u[i * 2] = p.getX(i) > 0 ? 1 - z : z; u[i * 2 + 1] = (p.getY(i) - y0) / (y1 - y0); } g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return g; });
/* Anbauten: Taxischild, Lichtbalken, Spoiler, Tuning, Neon */
function extraGeo(type, color, o) {
  const d = T[type], g = new Geo(), c = d.cab, mid = (c.t0 + c.t1) / 2, dark = '#14161a';
  if (o.taxi) { g.box(0, c.h + .09, mid, .5, .13, .2, '#ffe08a'); g.box(0, c.h + .02, mid, .56, .03, .24, dark); }
  if (o.police) { g.box(0, c.h + .025, mid, 1.2, .05, .34, '#1a1d20'); for (const s of [-1, 1]) g.box(s * .52, c.h - .01, mid, .06, .06, .1, dark); g.box(0, .62, d.l + .06, 1.0, .05, .05, '#1c1f22'); for (const s of [-.36, .36]) g.box(s, .52, d.l + .07, .05, .36, .06, '#1c1f22'); g.box(0, .40, d.l + .06, 1.0, .05, .05, '#1c1f22'); }
  if (o.kit) { for (const s of [-1, 1]) g.box(s * (d.w + .02), .2, 0, .09, .06, d.wb * 1.5, dark); g.box(0, .2, d.l + .02, d.w * 1.62, .045, .3, dark); g.box(0, c.y + .08, d.l * .55, .5, .1, .5, color); g.box(0, c.y + .14, d.l * .55 + .24, .42, .05, .04, '#08090a'); }
  if (o.neon) for (const s of [-1, 1]) g.box(s * (d.w - .12), .15, 0, .04, .03, d.wb * 1.6, o.neon);
  if (o.spoiler) { const y = type === 'sport' ? 1.16 : c.y + .28; g.box(0, y, -d.l + .1, d.w * 1.7, .035, .28, '#16181b'); for (const s of [-.5, .5]) g.box(s, y - .14, -d.l + .14, .04, .27, .16, '#16181b'); }
  if ((o.wear || 0) > .15) { g.box(.35, .8, d.l - .10, .3, .025, .5, '#b9b4a6', 0, [.12, .3, 0]); g.cyl(0, c.h + .1, mid, .012, .55, '#555', 0, [.5, 0, .3], 6); }
  return g.p.length ? g.build() : null;
}
/* Fahrer hinter der Scheibe: sitzende Figur, einmal in Pose gebracht */
const drivers = []; let drvN = 0;
function driverGeo(i, g0) { const k = 'drv' + i; return memo(k, () => bakeSit(g0)); }
export function bakeSit(g0) { const h = new Human(g0); h.a.sit = 1; h.a.grab = .62; for (let i = 0; i < 40; i++) h.animate(.05); h.pos.set(0, 0, 0); h.mesh.rotation.set(0, 0, 0); h.mesh.updateMatrixWorld(true); const g = g0.clone(), p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(), N = new Float32Array(p.count * 3), q = new THREE.Vector3(), hy = h.bones[0].position.y; for (let j = 0; j < p.count; j++) { v.fromBufferAttribute(p, j); q.fromBufferAttribute(n, j).multiplyScalar(.01).add(v); h.mesh.applyBoneTransform(j, v); h.mesh.applyBoneTransform(j, q); p.setXYZ(j, v.x, v.y - hy, v.z); q.sub(v).normalize(); N[j * 3] = q.x; N[j * 3 + 1] = q.y; N[j * 3 + 2] = q.z; } g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); g.morphAttributes = {}; h.dispose(); return g; }
export const setDrivers = l => { drivers.length = 0; drivers.push(...l); };
let glowT; const glowM = {};
function glow(c, s, o) { if (!glowT) { const [q, x] = canvas(64), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.18, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); glowT = cvTex(q); } glowM[c] = glowM[c] || new THREE.SpriteMaterial({ map: glowT, color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }); const m = new THREE.Sprite(glowM[c]); m.scale.set(s, s, 1); m.visible = false; return m; }
/* Kennzeichen zaehlen: das letzte Auto mit einem Schild gibt die Textur wieder frei */
const plateCache = new Map(), plateN = new Map(), plateFrei = t => { if (!t) return; const n = (plateN.get(t) || 1) - 1; if (n > 0) { plateN.set(t, n); return; } plateN.delete(t); const m = plateCache.get(t); if (m) { m.map.dispose(); m.dispose(); plateCache.delete(t); } };
export function plateTex(txt) {
  if (!plateCache.has(txt)) { const [c, x] = canvas(256, 56); x.fillStyle = '#f2f2ec'; x.fillRect(0, 0, 256, 56); x.fillStyle = '#1d6a5a'; x.fillRect(0, 0, 30, 56); x.strokeStyle = '#222'; x.lineWidth = 4; x.strokeRect(2, 2, 252, 52); x.fillStyle = '#111'; x.font = '700 42px "Barlow Condensed",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 143, 30); plateCache.set(txt, new THREE.MeshStandardMaterial({ map: tex(c, { repeat: false }), roughness: .5 })); }
  plateN.set(txt, (plateN.get(txt) || 0) + 1);
  return plateCache.get(txt);
}
const plateG = new THREE.PlaneGeometry(.46, .1);
export const newPlate = () => 'HC-' + String.fromCharCode(65 + rnd(26), 65 + rnd(26)) + ' ' + Math.floor(rnd(100, 999));

let ID = 1;
export class Car {
  constructor(type, color, x, z, h, o = {}) {
    Object.assign(this, { id: ID++, type, color, x, z, h, o, plate: o.plate || newPlate(), vx: 0, vz: 0, yaw: 0, steer: 0, y: o.y ?? Math.max(-1.5, floorAt(x, z)), throttle: 0, brake: 0, hand: 0, health: 100, tune: { motor: 0, tyres: 0 }, ai: null, driver: null, on: false, siren: false, pitch: 0, rollA: 0, spin: 0, stall: 0, vy: 0 });
    this.d = T[type]; this.g = new THREE.Group(); this.g.rotation.order = 'YXZ'; this.tilt = new THREE.Group(); this.g.add(this.tilt); this.look(); G.scene.add(this.g); G.cars.push(this); this.place();
  }
  get sig() { return this.plate + this.color; }
  look() {
    const { type, color, o } = this, d = this.d, wear = o.wear || 0; this.tilt.clear();
    const cg = this.geoSet(1); this.hd = 1;
    const b = new THREE.Mesh(cg.paint, paint(color, wear)); b.castShadow = b.receiveShadow = true; this.tilt.add(b); this.body = b; this.trim = new THREE.Mesh(cg.trim, trimMat); this.trim.receiveShadow = true; this.trim.castShadow = true; this.glass = new THREE.Mesh(cg.glass, glassMat); this.glass.renderOrder = 3; this.tilt.add(this.trim, this.glass);
    if (o.police && !o.swat && cg.liv) { const q = new THREE.Mesh(cg.liv, livery()); q.receiveShadow = true; this.tilt.add(q); }
    const ex = memo(['x', type, color, o.police, o.taxi, o.spoiler, o.kit, o.neon, wear > .15].join(), () => extraGeo(type, color, o)); if (ex) this.tilt.add(new THREE.Mesh(ex, trimMat));
    b.layers.enable(1); if (o.neon) { const u = new THREE.Mesh(memo('ug', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), memo('un' + o.neon, () => { glow('#fff', 1, 1); return new THREE.MeshBasicMaterial({ map: glowT, color: new THREE.Color(o.neon).multiplyScalar(1.6), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -7 }); })); u.scale.set(d.w * 4, 1, d.l * 2.9); u.position.y = .06; this.tilt.add(u); }
    this.hl = new THREE.Mesh(cg.lampF, headOff); this.tl = new THREE.Mesh(cg.lampB, tailOff); this.tilt.add(this.hl, this.tl); this.drv = null;
    this.gl = [-1, 1].map(s => { const q = glow('#ffe2b0', 1.5, .75); q.position.set(s * d.w * .72, .68, d.l + .16); this.tilt.add(q); return q; }); if (wear > .5) this.gl[0].scale.set(.01, .01, 1);
    { const alt = this.plateK, M = plateTex(this.plate); this.plateK = this.plate; plateFrei(alt); for (const s of [1, -1]) { const p = new THREE.Mesh(plateG, M); p.position.set(0, .42, s * (d.l + .056)); if (s < 0) p.rotation.y = Math.PI; this.tilt.add(p); } }
    const rim = o.rim || (wear > .3 ? 'rost' : RIM[type]), rs = d.wr / { alu: .33, sport: .35, stahl: .33, rost: .3, suv: .385 }[rim], wg = wheelGeo(rim, 1); this.rim = rim; this.g.children.filter(c => c !== this.tilt).forEach(c => this.g.remove(c));
    this.wheels = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([sx, sz]) => { const p = new THREE.Group(), m = new THREE.Mesh(wg, wheelMat); m.castShadow = true; m.scale.set(sx * rs, rs, rs); p.add(m); p.position.set(sx * (d.w - .1), d.wr, sz * d.wb); this.g.add(p); return p; });
    if (o.police) { const mid = (d.cab.t0 + d.cab.t1) / 2, bar = memo('bar', () => new THREE.BoxGeometry(.42, .11, .2)); [[-.32, blueA], [.32, blueB]].forEach(([x, m]) => { const q = new THREE.Mesh(bar, m); q.position.set(x, d.cab.h + .09, mid); this.tilt.add(q); }); this.bl = [-1, 1].map(s => { const q = glow('#2a66ff', 3.4, .9); q.position.set(s * .34, d.cab.h + .16, mid); this.tilt.add(q); return q; });
      if (o.swat) for (const s of [-1, 1]) { const q = new THREE.Mesh(memo('pt', () => new THREE.PlaneGeometry(1.5, .3)), memo('ptm', () => { const [c, x] = canvas(512, 96); x.fillStyle = '#fff'; x.font = '700 92px "Barlow Condensed",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('POLICE', 256, 52); return new THREE.MeshBasicMaterial({ map: tex(c, { repeat: false }), transparent: true, polygonOffset: true, polygonOffsetFactor: -3 }); })); q.position.set(s * (d.w + .012), 1.45, -.8); q.rotation.y = s * Math.PI / 2; this.tilt.add(q); } }
  }
  /* Teile in naher (1) oder einfacher (0) Fassung; Beulen gelten je Auto */
  geoSet(hd) { const t = this.type, w = this.o.wear || 0, q = {}; for (const k of ['paint', 'trim', 'glass', 'lampF', 'lampB']) q[k] = this.own_?.[k + hd] || carPart(t, hd, k); if (w && !this.own_?.['paint' + hd]) q.paint = memo(['wr', t, hd, this.color, w].join(), () => wearGeo(carPart(t, hd, 'paint'), this.color, w)); if (carPart(t, 1, 'liv')) q.liv = this.o.police ? this.own_?.liv1 || livGeo(t) : null; return q; }
  detail(hd) { if (hd === this.hd) return; this.hd = hd; const q = this.geoSet(hd); this.body.geometry = q.paint; this.trim.geometry = q.trim; this.glass.geometry = q.glass; this.hl.geometry = q.lampF; this.tl.geometry = q.lampB; const w = wheelGeo(this.rim, hd); for (const p of this.wheels) p.children[0].geometry = w; }
  /* Blech eindruecken: Punkte nahe der Aufprallstelle wandern nach innen */
  dent(v, x, z) { if (v < 4 || !this.body || (this.dents = (this.dents || 0) + 1) > 40) return; const dx = x - this.x, dz = z - this.z, lx = dx * this.fz - dz * this.fx, lz = dx * this.fx + dz * this.fz, d = this.d, px = clamp(lx, -d.w, d.w), pz = clamp(lz, -d.l, d.l), py = .55 + Math.random() * .25, R = .38 + Math.min(.6, v * .035), A = Math.min(.24, v * .013), l = hyp(px / d.w, pz / d.l) || 1, ix = -px / d.w / l, iz = -pz / d.l / l; this.own_ = this.own_ || {};
    for (const hd of [1, 0]) { const Q = this.geoSet(hd); for (const k of ['paint', 'trim', 'glass', 'lampF', 'lampB', 'liv']) { if (k === 'liv' && !hd) continue; let g = Q[k]; if (!g) continue; const nm = k + hd; if (!this.own_[nm]) { g = this.own_[nm] = g.clone(); } const p = g.attributes.position; let hit = false; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), D = hyp(X - px, (Y - py) * .8, Z - pz); if (D > R) continue; const f = (1 - D / R) ** 2 * (3 - 2 * (1 - D / R)) * A * (.7 + .6 * noise3(X * 9 + this.id, Y * 9, Z * 9)); hit = true; p.setXYZ(i, X + ix * f, Y - f * .18, Z + iz * f); } if (hit) { p.needsUpdate = true; if (k === 'paint') { if (!g.attributes.scr) g.setAttribute('scr', new THREE.BufferAttribute(new Float32Array(p.count), 1)); const S = g.attributes.scr, SR = R * 1.25; for (let i = 0; i < p.count; i++) { const D = hyp(p.getX(i) - px, (p.getY(i) - py) * .7, p.getZ(i) - pz); if (D < SR) S.setX(i, Math.min(1, S.getX(i) + (1 - D / SR) * clamp(v / 8, .3, 1.2))); } S.needsUpdate = true; const c = g.attributes.color, a = g.attributes.normal; if (!g.own) { g.own = 1; } for (let i = 0; i < p.count; i++) { const D = hyp(p.getX(i) - px, (p.getY(i) - py) * .8, p.getZ(i) - pz); if (D < R * .8) { const q = noise3(p.getX(i) * 14, p.getY(i) * 14, p.getZ(i) * 14 + this.id); if (q > .56) c.setXYZ(i, c.getX(i) * .55, c.getY(i) * .55, c.getZ(i) * .55); const w = (1 - D / R) * .8 * (q - .5) * 2; a.setXYZ(i, clamp(a.getX(i) + w * .5, -1, 1), clamp(a.getY(i) + w * .6, -1, 1), clamp(a.getZ(i) + w * .5, -1, 1)); } } c.needsUpdate = a.needsUpdate = true; } } } }
    const h = this.hd; this.hd = -1; this.detail(h); }
  repair() { this.dents = 0; if (this.own_) { for (const k in this.own_) this.own_[k].dispose(); this.own_ = null; const h = this.hd; this.hd = -1; this.detail(h); if (this.o.police) this.look(); } }
  get fx() { return Math.sin(this.h); } get fz() { return Math.cos(this.h); }
  get speed() { return this.vx * this.fx + this.vz * this.fz; }
  place() { this.g.position.set(this.x, this.y, this.z); this.g.rotation.y = this.h; }
  step(dt) {
    const d = this.d, W = G.world, fx = this.fx, fz = this.fz, rx = -fz, rz = fx;
    let vf = this.vx * fx + this.vz * fz, vl = this.vx * rx + this.vz * rz;
    const wear = this.own ? clamp(1 - this.health / 100, 0, 1) : 0, pw = d.power * (1 + this.tune.motor * .28) * (1 - wear * .35), mx = d.max * (1 + this.tune.motor * .17) * (1 - wear * .3), on = this.on && this.health > 0;
    if (on) { if (this.throttle > 0) vf += this.throttle * pw * dt * clamp(1.12 - Math.max(0, vf) / mx, 0, 1); if (this.brake > 0) vf > .4 ? vf -= Math.min(vf, this.brake * 17 * dt) : this.hold ? vf = Math.abs(vf) < .4 ? 0 : vf * .8 : vf > -6.5 && (vf -= this.brake * 6 * dt); }
    else if (this.brake > 0) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 14 * dt);
    vf -= vf * (.12 + (this.throttle ? 0 : .35)) * dt + Math.sign(vf) * Math.min(Math.abs(vf), .5 * dt);
    if (this.hand) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 6.5 * dt);
    const mine = this === G.player?.car && !this.cine && Math.abs(vf) > 3.2, grip = d.grip * (1 + this.tune.tyres * .2); let ax = (vf - (this.lvf || 0)) / dt; if (Math.abs(ax) > 30) ax = 0;
    const ms = .58 / (1 + Math.abs(vf) * (mine ? .026 : .045)), st = clamp(this.steerIn || 0, -1, 1) * ms;
    if (mine) { // Reifenmodell: Schraeglauf vorn und hinten, Radlast, Handbremse
      const a = d.wb, sg = Math.sign(vf), V = Math.abs(vf), off = this.x < -203 && !onRoad(this.x, this.z) ? .7 : 1, mu = (.74 + grip * .058) * (1 - .2 * (G.wet || 0)) * off, tr = clamp(ax * .012, -.16, .16), Wf = .5 - tr, Wr = .5 + tr, k0 = Math.atan2(-vl * sg + this.yaw * a * sg, V); let tgt = st * sg; tgt = clamp(tgt, Math.min(0, -.19 - k0 * .9), Math.max(0, .19 - k0 * .9)); this.steer = damp(this.steer, tgt * sg, 8.5, dt);
      const n = 3, t = dt / n, use = clamp((this.throttle * pw) / (mu * 9.8 * Wr), 0, 1); let v = -vl, r = this.yaw; const T = A => Math.sin(1.55 * Math.atan(8.5 * A)); for (let q = 0; q < n; q++) { const af = Math.atan2(v + r * a, V) + this.steer * sg, ar = Math.atan2(v - r * a, V), Ff = -mu * 9.8 * Wf * T(af), Fr = -mu * 9.8 * Wr * T(ar) * (this.hand ? .36 : Math.sqrt(1 - use * use * .45)); v += (Ff + Fr - vf * r) * t; r += (Ff - Fr) * a / (a * a * 1.12) * t; r -= r * .5 * t; vf += r * v * t; } r = clamp(r, -2.6, 2.6); this.yaw = r; vl = -v; this.h = wrap(this.h + r * dt); this.slip = Math.abs(Math.atan2(v - r * a, V)) * V * .75; if (off < 1) vf -= vf * .35 * dt;
      const nx = this.fx, nz = this.fz; this.vx = nx * vf - nz * vl; this.vz = nz * vf + nx * vl;
    } else { const g2 = grip * (this.hand ? .22 : 1); vl *= Math.exp(-g2 * dt); this.slip = Math.abs(vl); this.steer = damp(this.steer, st, 9, dt); let ty = -vf * Math.tan(this.steer) / (d.wb * 2) * (this.hand ? 1.5 : 1); const lim = grip * 2.4 / Math.max(3, Math.abs(vf)); ty = clamp(ty, -lim, lim); this.yaw = damp(this.yaw, ty, 10, dt); this.h = wrap(this.h + this.yaw * dt); this.vx = fx * vf + rx * vl; this.vz = fz * vf + rz * vl; }
    this.lvf = vf; this.x += this.vx * dt; this.z += this.vz * dt;
    this.hitWall(); this.vf = vf;
    const g = W.height(this.x, this.z, this.y); if (this.y > g + .09 + Math.max(0, -this.vy) * dt && this.y > -9) { this.vy -= 17 * dt; this.y += this.vy * dt; this.air = (this.air || 0) + dt; if (this.y <= g) { this.y = g; const v = -this.vy; this.vy = 0; if (v > 4) { this.pitch += .06; if (G.player.car === this) { G.shake = Math.max(G.shake, v * .06); G.audio.play('crash', .25); } } if (v > 9) this.crash(v * .8, this.x, this.z); if (this.air > .5) G.onJump?.(this, this.air); this.air = 0; } } else { const y = damp(this.y, g, 16, dt); this.vy = clamp((y - this.y) / dt, -3, 7); this.y = y; this.air = 0; const q = d.wb, y1 = W.height(this.x + this.fx * q, this.z + this.fz * q, this.y + .3), y0 = W.height(this.x - this.fx * q, this.z - this.fz * q, this.y + .3); this.slope = damp(this.slope || 0, clamp(Math.atan2(y1 - y0, q * 2), -.35, .35), 12, dt); if (Math.abs(this.slope) > .02) { const a = -9.8 * Math.sin(this.slope) * dt * .6; this.vx += fx * a; this.vz += fz * a; } } if (this.y < SEA - .1) { this.vx *= Math.exp(-2.2 * dt); this.vz *= Math.exp(-2.2 * dt); if (this.y < SEA - .55 && !this.sunk) { this.sunk = true; this.on = false; this.health = Math.min(this.health, 20); G.onSink?.(this); } }
    { const sf = this.type === 'sport' ? .6 : this.type === 'suv' || this.type === 'van' ? 1.35 : 1, tp = clamp(-ax * .0065 * sf, -.055, .065), trl = clamp(-this.yaw * vf * .0075 * sf, -.1, .1), t = Math.min(dt, .03); this.pv = (this.pv || 0) + ((tp - this.pitch) * 90 - (this.pv || 0) * 10) * t; this.pitch += this.pv * t; this.rv = (this.rv || 0) + ((trl - this.rollA) * 80 - (this.rv || 0) * 9) * t; this.rollA += this.rv * t; if (Math.abs(vf) > 6 && this.x < -203) { const e = this.offT = damp(this.offT || 0, onRoad(this.x, this.z) ? 0 : 1, 6, dt); if (e > .1) { this.pv += (Math.random() - .5) * e * vf * .05; this.rv += (Math.random() - .5) * e * vf * .06; } } } this.spin += vf * dt / d.wr;
  }
  circles() { const d = this.d, o = d.l - d.w; return [-o, 0, o].map(k => [this.x + this.fx * k, this.z + this.fz * k, k]); }
  hitWall() {
    const w = this.d.w; G.smash?.car(this);
    for (const [cx, cz, k] of this.circles()) {
      const p = G.world.push(cx, cz, w, this.y + .38, this.y + 1.3); if (!p) continue;
      this.x += p[0]; this.z += p[1]; const l = hyp(p[0], p[1]) || 1, nx = p[0] / l, nz = p[1] / l, vn = this.vx * nx + this.vz * nz;
      if (vn < 0) { this.vx -= vn * 1.25 * nx; this.vz -= vn * 1.25 * nz; this.vx *= .985; this.vz *= .985; this.yaw += (k * (this.fz * nx - this.fx * nz)) * -vn * .12; this.crash(-vn, cx - nx * w, cz - nz * w); }
    }
  }
  crash(v, x, z) { if (v < 3) return; const D2 = (this.x - G.camera.position.x) ** 2 + (this.z - G.camera.position.z) ** 2; if (D2 < 8000) this.dent(v, x, z); G.onCrash?.(this, v, x, z); if (this.own) this.health = Math.max(0, this.health - (v - 3) * 1.1); }
  view(dt) {
    { const D = hyp(G.camera.position.x - this.x, G.camera.position.z - this.z), q = [15, 24, 34, 60][G.quality]; this.detail(D < (this.hd ? q + 3 : q) ? 1 : 0); this.glass.visible = D < 140; const drv = this.on && this.ai && G.player?.car !== this && D < 45 && drivers.length; if (drv && !this.drv) { const i = this.id % drivers.length; this.drv = new THREE.Mesh(driverGeo(i, drivers[i]), humanMat); this.drv.position.set(.36, (this.type === 'van' || this.type === 'suv' || this.type === 'pickup' ? .78 : this.type === 'sport' ? .46 : .60), this.type === 'van' ? .82 : this.type === 'sport' ? -.22 : -.10); this.tilt.add(this.drv); } if (this.drv) this.drv.visible = !!drv; }
    this.place(); this.tilt.rotation.x = this.pitch - (this.slope || 0); this.tilt.rotation.z = this.rollA + (this.on && this.own ? Math.sin(G.t * 46) * .0025 * (this.o.wear || .2) : 0);
    this.wheels.forEach((w, i) => { w.children[0].rotation.x = this.spin; if (i < 2) w.rotation.y = -this.steer; });
    const nt = (G.night > .35 || G.rain > .3) && this.on, cx = G.camera.position.x - this.x, cz = G.camera.position.z - this.z, near = cx * cx + cz * cz < 12000; for (const q of this.gl) q.visible = nt && near && cx * this.fx + cz * this.fz > 2; if (this.bl) { const f = this.siren || this.ai?.mode === 'park' ? Math.floor(G.t * 9) % 6 : 9; this.bl[0].visible = f === 0 || f === 2; this.bl[1].visible = f === 3 || f === 5; } this.hl.material = nt ? headOn : headOff; this.tl.material = this.on && this.brake > 0 && this.vf > .3 ? tailBrake : nt ? tailOn : tailOff;
  }
  remove() { if (this.dead) return; G.scene.remove(this.g); if (this.own_) { for (const k in this.own_) this.own_[k].dispose(); this.own_ = null; } plateFrei(this.plateK); this.plateK = null; const i = G.cars.indexOf(this); if (i >= 0) G.cars.splice(i, 1); this.dead = true; }
}
export function carCollisions() {
  const c = G.cars;
  for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) {
    const a = c[i], b = c[j], dx = b.x - a.x, dz = b.z - a.z; if (dx * dx + dz * dz > 34 || Math.abs(a.y - b.y) > 2.2) continue;
    let hit = null; const A = a.circles(), B = b.circles(), R = a.d.w + b.d.w;
    for (const p of A) for (const q of B) { const x = q[0] - p[0], z = q[1] - p[1], l = hyp(x, z); if (l < R && (!hit || R - l > hit[0])) hit = [R - l, x / (l || 1), z / (l || 1), p, q]; }
    if (!hit) continue;
    const [pen, nx, nz, p, q] = hit, ma = a.d.mass, mb = b.d.mass, s = ma + mb;
    a.x -= nx * pen * mb / s; a.z -= nz * pen * mb / s; b.x += nx * pen * ma / s; b.z += nz * pen * ma / s;
    const vn = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
    if (vn < 0) { const im = -vn * 1.2 / (1 / ma + 1 / mb); a.vx -= im / ma * nx; a.vz -= im / ma * nz; b.vx += im / mb * nx; b.vz += im / mb * nz;
      a.yaw += p[2] * (a.fz * -nx - a.fx * -nz) * im * .1; b.yaw += q[2] * (b.fz * nx - b.fx * nz) * im * .1; if (a.ai) a.shock = 1; if (b.ai) b.shock = 1;
      a.crash(-vn, p[0], p[1]); b.dent(-vn, q[0], q[1]); if (b.own) b.health = Math.max(0, b.health - Math.max(0, -vn - 3) * .8); G.onBump?.(a, b, -vn); }
  }
}
