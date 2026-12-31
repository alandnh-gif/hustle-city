/* Autos: Formen, Lack/Rost/Beulen und eine gemeinsame Fahrphysik fuer Spieler, Verkehr und Polizei. */
import * as THREE from 'three';
import { Geo, clamp, damp, lerp, noise3, wrap, hyp, canvas, tex, TAU, rnd } from './util.js';
import { G } from './state.js';
import { SEA } from './layout.js';

const T = { // l=halbe Laenge, w=halbe Breite, Karosserie [z,b,unten,oben], Kabine
  rost: { l: 2.0, w: .82, wb: 1.24, wr: .3, n: 7, body: [[-2, .72, .4, .82], [-1.95, .79, .3, .92], [-1.4, .82, .24, .95], [-.2, .83, .22, .94], [.75, .83, .22, .91], [1.3, .82, .23, .87], [1.88, .79, .27, .8], [1.98, .72, .36, .7]], cab: { y: .92, h: 1.42, b0: .74, b1: .62, z0: -1.88, z1: .86, t0: -1.62, t1: .22 }, power: 7.5, max: 19, grip: 5, mass: .9 },
  limo: { l: 2.3, w: .9, wb: 1.4, wr: .33, n: 4.5, body: [[-2.3, .7, .44, .84], [-2.22, .83, .32, .96], [-1.8, .89, .25, 1.01], [-.8, .91, .22, 1.0], [.5, .91, .22, .96], [1.3, .89, .22, .92], [1.95, .85, .25, .83], [2.2, .79, .31, .72], [2.29, .66, .4, .62]], cab: { y: .95, h: 1.44, b0: .79, b1: .62, z0: -1.72, z1: .95, t0: -1.05, t1: .22 }, power: 10, max: 30, grip: 6.5, mass: 1.1 },
  kombi: { l: 2.15, w: .87, wb: 1.32, wr: .32, n: 5, body: [[-2.15, .74, .42, .9], [-2.08, .83, .3, 1.0], [-1.5, .87, .24, 1.0], [0, .88, .22, .98], [1.1, .86, .22, .93], [1.8, .82, .25, .84], [2.05, .77, .31, .74], [2.13, .65, .4, .64]], cab: { y: .95, h: 1.5, b0: .77, b1: .63, z0: -2.02, z1: .9, t0: -1.78, t1: .15 }, power: 9, max: 27, grip: 6, mass: 1 },
  sport: { l: 2.2, w: .94, wb: 1.35, wr: .35, n: 4, body: [[-2.2, .74, .46, .84], [-2.12, .87, .34, .94], [-1.6, .94, .24, .96], [-.6, .93, .2, .88], [.6, .92, .19, .82], [1.4, .92, .2, .78], [1.95, .87, .23, .66], [2.2, .7, .3, .5]], cab: { y: .84, h: 1.22, b0: .76, b1: .56, z0: -1.55, z1: .85, t0: -.75, t1: .05 }, power: 15, max: 41, grip: 8, mass: 1.05 },
  van: { l: 2.5, w: .97, wb: 1.55, wr: .35, n: 6, body: [[-2.5, .9, .4, 1.9], [-2.44, .95, .3, 2.02], [-1, .97, .25, 2.05], [.9, .96, .25, 2.02], [1.0, .96, .25, 1.25], [1.7, .94, .26, 1.15], [2.35, .89, .3, 1.0], [2.48, .78, .4, .85]], cab: { y: 1.12, h: 1.98, b0: .89, b1: .8, z0: .3, z1: 1.88, t0: .3, t1: 1.12 }, power: 8, max: 24, grip: 5.5, mass: 1.7 },
};
export const TYPES = T;
const bodyStd = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .35, envMapIntensity: 1.25 });
/* Klarlack: matte Farbschicht, darueber eine glatte, spiegelnde Schicht */
const bodyCoat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .5, metalness: .42, clearcoat: 1, clearcoatRoughness: .035, envMapIntensity: 1.35 });
const bodyMat = () => G.quality ? bodyCoat : bodyStd;
export const swapPaint = () => { for (const c of G.cars) if (!c.o.wear) c.body.material = bodyMat(); };
const junkMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .86, metalness: .08, envMapIntensity: .55 });
const wheelMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: .3 });
export const headOff = new THREE.MeshStandardMaterial({ color: '#cfd6da', roughness: .15, metalness: .2 });
export const headOn = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.9, 2.3) });
const tailOff = new THREE.MeshStandardMaterial({ color: '#7a1512', roughness: .3 }), tailOn = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, .07, .04) }), tailBrake = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, .25, .15) });
const blueA = new THREE.MeshBasicMaterial({ color: '#123' }), blueB = new THREE.MeshBasicMaterial({ color: '#123' });
export function flashPolice(t) { const f = Math.floor(t * 9) % 6; blueA.color.setRGB(...(f === 0 || f === 2 ? [.4, 1.4, 7] : [.03, .07, .3])); blueB.color.setRGB(...(f === 3 || f === 5 ? [.4, 1.4, 7] : [.03, .07, .3])); }

const cache = new Map();
function refine(st, k) { const o = []; for (let i = 0; i < st.length - 1; i++) for (let j = 0; j < k; j++) o.push(st[i].map((v, q) => lerp(v, st[i + 1][q], j / k))); o.push(st[st.length - 1]); return o; }

function bodyGeo(type, color, o = {}) {
  const d = T[type], g = new Geo(), wear = o.wear || 0, paint = new THREE.Color(color), rust = [new THREE.Color('#4f2816'), new THREE.Color('#6b3a20'), new THREE.Color('#351c11')], fade = paint.clone().lerp(new THREE.Color('#8d8878'), .22 * wear);
  const pc = (x, y, z) => { if (!wear) return paint; const q = noise3(x * 2.1 + 5, y * 3.1, z * 1.7 + 9) * .6 + noise3(x * 6, y * 7 + 3, z * 5) * .4, th = .74 - wear * .27 - Math.max(0, .55 - y) * .35 * wear; return q > th ? rust[Math.floor(noise3(x * 13, y * 13, z * 11) * 2.99)] : z > .35 && z < 1.35 && x > .5 && wear > .3 ? new THREE.Color('#52616b') : fade; };
  const st = wear ? refine(d.body, 5) : refine(d.body, 2);
  g.loft(st.map(([z, a, b0, b1]) => ({ p: [0, (b0 + b1) / 2, z], a, b: (b1 - b0) / 2, n: d.n, col: (t, p) => pc(...p) })), { seg: wear ? 40 : 28, axis: 'z', fill: wear ? 6 : 0 });
  const c = d.cab, glass = new THREE.Color('#0e161c'), ring = (y, f) => { const u = (y - c.y) / (c.h - c.y); return { p: [0, y, (lerp(c.z0, c.t0, u) + lerp(c.z1, c.t1, u)) / 2], a: lerp(c.b0, c.b1, u), b: (lerp(c.z1, c.t1, u) - lerp(c.z0, c.t0, u)) / 2, n: 7, col: f }; };
  const pil = (t, p) => { const q = Math.abs(Math.cos(t)); return q > .32 && q < .93 && Math.abs(Math.sin(t)) > .36 ? pc(...p) : glass; }, P = (t, p) => pc(...p);
  g.loft([ring(c.y - .05, P), ring(c.y + .015, P), ring(c.y + .015, pil), ring(c.h - .075, pil), ring(c.h - .075, P), ring(c.h - .02, P)].concat([{ ...ring(c.h, P), a: c.b1 * .9, b: (c.t1 - c.t0) / 2 * .94 }]), { seg: 48, fill: wear ? 6 : 0 });
  const dark = '#14161a', mid = (c.t0 + c.t1) / 2, hh = c.h - c.y;
  for (const s of [-1, 1]) {
    if (type !== 'van') g.box(s * (c.b0 + c.b1) / 2, c.y + hh * .48, mid - .05, .035, hh * .95, .075, pc(s * .7, 1.1, mid), 0, [0, 0, s * Math.atan2(c.b0 - c.b1, hh)]);
    g.box(s * (d.w + .002), .55, .05, .014, .58, .012, dark); g.box(s * (d.w - .004), .55, 1.0 * d.l / 2.2, .014, .52, .012, dark); g.box(s * (d.w - .006), .55, -1.0 * d.l / 2.2, .014, .5, .012, dark);
    g.box(s * (d.w + .008), .8, .22, .022, .03, .15, wear ? '#5c5c5c' : '#c9ced2'); g.box(s * (d.w + .008), .8, -.86, .022, .03, .15, '#8c9196');
    g.box(s * (d.w - .01), .27, 0, .05, .1, d.wb * 1.45, dark);
    if (!(wear > .5 && s < 0)) g.loft([{ p: [s * (d.w + .02), c.y + .07, c.z1 - .28], a: .05, b: .05, col: P, n: 3 }, { p: [s * (d.w + .1), c.y + .08, c.z1 - .27], a: .06, b: .055, col: P, n: 3 }, { p: [s * (d.w + .1), c.y + .08, c.z1 - .19], a: .055, b: .05, col: P, n: 3 }].slice(1), { axis: 'z', seg: 10 });
    for (const z of [-d.wb, d.wb]) g.cyl(s * (d.w - .09), d.wr + .03, z, d.wr + .075, .2, '#08090a', 0, [0, 0, Math.PI / 2], 24);
  }
  const F = d.body[d.body.length - 1], B = d.body[0];
  g.box(0, .4, d.l + .0, d.w * 1.6, .16, .1, wear ? '#3b3d40' : dark); g.box(0, .42, -d.l, d.w * 1.62, .17, .1, wear ? '#46423c' : dark, 0, wear ? [0, 0, .035] : undefined);
  g.box(0, (F[2] + F[3]) / 2 + .04, d.l - .03, d.w * .8, .13, .1, '#0c0d0f'); for (let i = -2; i < 3; i++) g.box(i * d.w * .15, (F[2] + F[3]) / 2 + .04, d.l + .022, .012, .11, .01, '#8b9095');
  g.box(.45, .3, -d.l - .03, .07, .06, .14, '#6e7276');
  for (const s of [-.45, .3]) g.box(s, c.y + .02, c.z1 - .02, .42, .012, .02, '#0b0b0b', 0, [0, .15, 0]);
  if (type === 'van') { g.box(0, 1.1, -2.51, .02, 1.5, .02, dark); for (const s of [-1, 1]) g.box(s * .45, 1.55, -2.505, .6, .45, .03, '#10181e'); }
  if (type === 'sport') { g.box(0, 1.02, -2.02, 1.6, .035, .26, pc(0, 1, 0)); for (const s of [-.6, .6]) g.box(s, .95, -2.0, .04, .12, .16, dark); }
  // Anbauteile: Radlaeufe, Wischer, Tankdeckel, Felgenkante, Auspuff, Dachreling, Blinker
  for (const s of [-1, 1]) { for (const z of [-d.wb, d.wb]) for (let k = 0; k <= 8; k++) { const a = k / 8 * Math.PI, R = d.wr + .095; if (wear > .6 && s < 0 && z > 0 && k > 4) continue; g.box(s * (d.w - .012), d.wr + .03 + Math.sin(a) * R, z + Math.cos(a) * R, .05, .05, .17, wear ? pc(s, .5, z) : dark, 0, [-a + Math.PI / 2, 0, 0]); }
    g.box(s * d.w * .92, .5, d.l * .93, .05, .06, .16, '#e08a2a'); g.box(s * (d.w + .004), .93 * (type === 'sport' ? .84 : 1), -d.l * .62, .016, .15, .15, wear ? '#6b3a20' : pc(s, .9, -1)); }
  if (type === 'kombi' || (type === 'van' && !o.police)) for (const s of [-1, 1]) { g.box(s * c.b1 * .86, c.h + .05, mid - .05, .035, .035, (c.t1 - c.t0) * .82, '#8c9196'); for (const z of [-.6, 0, .6]) g.box(s * c.b1 * .86, c.h + .015, mid + z, .035, .05, .06, '#33373b'); }
  if (type === 'limo' && !wear) { g.box(0, (F[2] + F[3]) / 2 + .11, d.l - .012, d.w * .84, .018, .1, '#c9ced2'); g.box(0, .5, -d.l - .045, d.w * 1.5, .022, .02, '#c9ced2'); }
  if (type === 'sport') { for (const s of [-1, 1]) { g.box(s * .45, .8, 1.25, .12, .02, .5, dark, 0, [.09, 0, 0]); g.box(s * (d.w - .02), .55, -.95, .05, .16, .3, dark); g.cyl(s * .5, .32, -d.l - .05, .05, .16, '#b9bfc5', 0, [Math.PI / 2, 0, 0], 12); } g.box(0, .2, d.l - .06, d.w * 1.5, .03, .3, dark); g.box(0, .24, -d.l + .02, d.w * 1.3, .1, .16, dark); }
  if (o.kit) { for (const s of [-1, 1]) g.box(s * (d.w + .02), .2, 0, .09, .06, d.wb * 1.5, dark); g.box(0, .2, d.l + .02, d.w * 1.62, .045, .3, dark); g.box(0, c.y + .1, d.l * .55, .5, .1, .5, pc(0, 1, 1)); g.box(0, c.y + .16, d.l * .55 + .24, .42, .05, .04, '#08090a'); }
  if (o.neon) for (const s of [-1, 1]) g.box(s * (d.w - .12), .15, 0, .04, .03, d.wb * 1.6, o.neon);
  if (o.taxi) { g.box(0, c.h + .07, mid, .5, .13, .2, '#ffe08a'); }
  if (o.police) { const bl = o.swat ? '#1b2126' : '#1557b8'; if (!o.swat) for (const s of [-1, 1]) { g.box(s * (d.w + .006), .72, 0, .012, .17, d.l * 1.62, bl); } g.box(0, c.h + .02, mid, 1.15, .05, .3, '#22262b'); }
  if (o.spoiler) { g.box(0, c.y + .28, -d.l + .1, d.w * 1.7, .035, .28, '#16181b'); for (const s of [-.5, .5]) g.box(s, c.y + .14, -d.l + .14, .04, .27, .16, '#16181b'); }
  if (wear > .15) { g.box(.35, .8, d.l - .12, .3, .025, .5, '#b9b4a6', 0, [.12, .3, 0]); g.cyl(0, c.h + .05, mid, .012, .55, '#555', 0, [.5, 0, .3], 6); }
  const geo = g.build();
  if (wear) { // Beulen
    const p = geo.attributes.position, n = geo.attributes.normal;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (y < .32) continue; const q = Math.max(0, noise3(x * 1.7 + 40, y * 2.2, z * 1.5 + 7) - .52) * .42 * wear + (noise3(x * 5, y * 5, z * 5) - .5) * .03 * wear; p.setXYZ(i, x - n.getX(i) * q, y - n.getY(i) * q, z - n.getZ(i) * q); }
    geo.computeVertexNormals();
  }
  return geo;
}
function lampGeo(type, front, broken) {
  const d = T[type], g = new Geo(), c = '#fff', z = front ? d.l - .045 : -d.l + .02, y = front ? (type === 'van' ? .82 : type === 'sport' ? .56 : .66) : (type === 'van' ? .85 : .8);
  for (const s of [-1, 1]) { if (broken && s < 0) continue; type === 'rost' && front ? g.cyl(s * d.w * .7, y, z + .03, .1, .09, c, 0, [Math.PI / 2, 0, 0], 16) : g.box(s * d.w * .74, y, z, d.w * .36, front ? .11 : .13, .1, c, 0, [0, s * (front ? .3 : -.2), 0]); }
  return g.build();
}
function wheelGeo(r, junk) {
  const g = new Geo(), R = [0, 0, Math.PI / 2]; g.cyl(0, 0, 0, r, .21, '#141416', 0, R, 24); g.cyl(0, 0, 0, r * .66, .225, junk ? '#5b4636' : '#23262a', 0, R, 20);
  g.cyl(0, 0, 0, r * .72, .218, junk ? '#4b382b' : '#9aa1a8', 0, R, 24); g.cyl(0, 0, 0, r * .5, .16, '#6d7277', 0, R, 16); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; for (const s of [-1, 1]) g.box(s * .11, Math.cos(a) * r * .33, Math.sin(a) * r * .33, .02, r * .6, .055, junk ? '#7b6a5a' : '#b9bfc5', 0, [a, 0, 0]); }
  g.cyl(0, 0, 0, .05, .24, '#8d9398', 0, R, 10); return g.build();
}
let glowT; const glowM = {};
function glow(c, s, o) { if (!glowT) { const [q, x] = canvas(64), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.18, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); glowT = new THREE.CanvasTexture(q); } glowM[c] = glowM[c] || new THREE.SpriteMaterial({ map: glowT, color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }); const m = new THREE.Sprite(glowM[c]); m.scale.set(s, s, 1); m.visible = false; return m; }
const memo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
const plateCache = new Map();
export function plateTex(txt) {
  if (!plateCache.has(txt)) { const [c, x] = canvas(256, 56); x.fillStyle = '#f2f2ec'; x.fillRect(0, 0, 256, 56); x.fillStyle = '#1d6a5a'; x.fillRect(0, 0, 30, 56); x.strokeStyle = '#222'; x.lineWidth = 4; x.strokeRect(2, 2, 252, 52); x.fillStyle = '#111'; x.font = '700 42px "Barlow Condensed",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 143, 30); plateCache.set(txt, new THREE.MeshStandardMaterial({ map: tex(c, { repeat: false }), roughness: .5 })); }
  return plateCache.get(txt);
}
const plateG = new THREE.PlaneGeometry(.46, .1);
let polMat;
function policeText() { if (!polMat) { const [c, x] = canvas(256, 64); x.clearRect(0, 0, 256, 64); x.fillStyle = '#fff'; x.font = '700 58px "Barlow Condensed",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('POLIZEI', 128, 34); polMat = new THREE.MeshBasicMaterial({ map: tex(c, { repeat: false }), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }); } return polMat; }
export const newPlate = () => 'HC-' + String.fromCharCode(65 + rnd(26), 65 + rnd(26)) + ' ' + Math.floor(rnd(100, 999));

let ID = 1;
export class Car {
  constructor(type, color, x, z, h, o = {}) {
    Object.assign(this, { id: ID++, type, color, x, z, h, o, plate: o.plate || newPlate(), vx: 0, vz: 0, yaw: 0, steer: 0, y: 0, throttle: 0, brake: 0, hand: 0, health: 100, tune: { motor: 0, tyres: 0 }, ai: null, driver: null, on: false, siren: false, pitch: 0, rollA: 0, spin: 0, stall: 0, vy: 0 });
    this.d = T[type]; this.g = new THREE.Group(); this.g.rotation.order = 'YXZ'; this.tilt = new THREE.Group(); this.g.add(this.tilt); this.look(); G.scene.add(this.g); G.cars.push(this); this.place();
  }
  get sig() { return this.plate + this.color; }
  look() {
    const { type, color, o } = this, d = this.d, wear = o.wear || 0; this.tilt.clear();
    const key = [type, color, wear, o.police, o.swat, o.taxi, o.spoiler, o.kit, o.neon].join();
    const b = new THREE.Mesh(wear ? bodyGeo(type, color, o) : memo(key, () => bodyGeo(type, color, o)), wear ? junkMat : bodyMat()); b.castShadow = b.receiveShadow = true; this.tilt.add(b); this.body = b;
    b.layers.enable(1); if (o.neon) { const u = new THREE.Mesh(memo('ug', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), memo('un' + o.neon, () => { glow('#fff', 1, 1); return new THREE.MeshBasicMaterial({ map: glowT, color: new THREE.Color(o.neon).multiplyScalar(1.6), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -7 }); })); u.scale.set(d.w * 4, 1, d.l * 2.9); u.position.y = .06; this.tilt.add(u); }
    this.hl = new THREE.Mesh(memo('h' + type + (wear > .5), () => lampGeo(type, true, wear > .5)), headOff); this.tl = new THREE.Mesh(memo('t' + type, () => lampGeo(type, false)), tailOff); this.tilt.add(this.hl, this.tl);
    this.gl = [-1, 1].map(s => { const q = glow('#ffe2b0', 1.5, .75); q.position.set(s * d.w * .72, .68, d.l + .16); this.tilt.add(q); return q; }); if (wear > .5) this.gl[0].scale.set(.01, .01, 1);
    for (const s of [1, -1]) { const p = new THREE.Mesh(plateG, plateTex(this.plate)); p.position.set(0, .42, s * (d.l + .056)); if (s < 0) p.rotation.y = Math.PI; this.tilt.add(p); }
    const wg = memo('w' + d.wr + (wear > .3), () => wheelGeo(d.wr, wear > .3)); this.g.children.filter(c => c !== this.tilt).forEach(c => this.g.remove(c));
    this.wheels = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([sx, sz]) => { const p = new THREE.Group(), m = new THREE.Mesh(wg, wheelMat); m.castShadow = true; p.add(m); p.position.set(sx * (d.w - .1), d.wr, sz * d.wb); this.g.add(p); return p; });
    if (o.police) { const mid = (d.cab.t0 + d.cab.t1) / 2, bar = memo('bar', () => new THREE.BoxGeometry(.42, .11, .2)); [[-.32, blueA], [.32, blueB]].forEach(([x, m]) => { const q = new THREE.Mesh(bar, m); q.position.set(x, d.cab.h + .09, mid); this.tilt.add(q); }); this.bl = [-1, 1].map(s => { const q = glow('#2a66ff', 3.4, .9); q.position.set(s * .34, d.cab.h + .16, mid); this.tilt.add(q); return q; });
      for (const s of [-1, 1]) { const q = new THREE.Mesh(memo('pt', () => new THREE.PlaneGeometry(.95, .22)), policeText()); q.position.set(s * (d.w + .016), o.swat ? 1.35 : .72, o.swat ? -.6 : 0); q.rotation.y = s * Math.PI / 2; this.tilt.add(q); } }
  }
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
    const grip = d.grip * (1 + this.tune.tyres * .2), g2 = grip * (this.hand ? .22 : 1); vl *= Math.exp(-g2 * dt); this.slip = Math.abs(vl);
    const ms = .58 / (1 + Math.abs(vf) * .045), st = clamp(this.steerIn || 0, -1, 1) * ms; this.steer = damp(this.steer, st, 9, dt);
    let ty = -vf * Math.tan(this.steer) / (d.wb * 2) * (this.hand ? 1.5 : 1); const lim = grip * 2.4 / Math.max(3, Math.abs(vf)); ty = clamp(ty, -lim, lim); this.yaw = damp(this.yaw, ty, 10, dt); this.h = wrap(this.h + this.yaw * dt);
    const ax = (vf - (this.lvf || 0)) / dt; this.lvf = vf;
    this.vx = fx * vf + rx * vl; this.vz = fz * vf + rz * vl; this.x += this.vx * dt; this.z += this.vz * dt;
    this.hitWall(); this.vf = vf;
    const g = W.height(this.x, this.z, this.y); if (this.y > g + .09 + Math.max(0, -this.vy) * dt && this.y > -9) { this.vy -= 17 * dt; this.y += this.vy * dt; this.air = (this.air || 0) + dt; if (this.y <= g) { this.y = g; const v = -this.vy; this.vy = 0; if (v > 4) { this.pitch += .06; if (G.player.car === this) { G.shake = Math.max(G.shake, v * .06); G.audio.play('crash', .25); } } if (v > 9) this.crash(v * .8, this.x, this.z); if (this.air > .5) G.onJump?.(this, this.air); this.air = 0; } } else { const y = damp(this.y, g, 16, dt); this.vy = clamp((y - this.y) / dt, -3, 7); this.y = y; this.air = 0; const q = d.wb, y1 = W.height(this.x + this.fx * q, this.z + this.fz * q, this.y + .3), y0 = W.height(this.x - this.fx * q, this.z - this.fz * q, this.y + .3); this.slope = damp(this.slope || 0, clamp(Math.atan2(y1 - y0, q * 2), -.35, .35), 12, dt); if (Math.abs(this.slope) > .02) { const a = -9.8 * Math.sin(this.slope) * dt * .6; this.vx += fx * a; this.vz += fz * a; } } if (this.y < SEA - .1) { this.vx *= Math.exp(-2.2 * dt); this.vz *= Math.exp(-2.2 * dt); if (this.y < SEA - .55 && !this.sunk) { this.sunk = true; this.on = false; this.health = Math.min(this.health, 20); G.onSink?.(this); } }
    this.pitch = damp(this.pitch, clamp(-ax * .006, -.05, .06), 6, dt); this.rollA = damp(this.rollA, clamp(-this.yaw * vf * .006, -.07, .07), 6, dt); this.spin += vf * dt / d.wr;
  }
  circles() { const d = this.d, o = d.l - d.w; return [-o, 0, o].map(k => [this.x + this.fx * k, this.z + this.fz * k, k]); }
  hitWall() {
    const w = this.d.w;
    for (const [cx, cz, k] of this.circles()) {
      const p = G.world.push(cx, cz, w, this.y + .38, this.y + 1.3); if (!p) continue;
      this.x += p[0]; this.z += p[1]; const l = hyp(p[0], p[1]) || 1, nx = p[0] / l, nz = p[1] / l, vn = this.vx * nx + this.vz * nz;
      if (vn < 0) { this.vx -= vn * 1.25 * nx; this.vz -= vn * 1.25 * nz; this.vx *= .985; this.vz *= .985; this.yaw += (k * (this.fz * nx - this.fx * nz)) * -vn * .12; this.crash(-vn, cx - nx * w, cz - nz * w); }
    }
  }
  crash(v, x, z) { if (v < 3) return; G.onCrash?.(this, v, x, z); if (this.own) this.health = Math.max(0, this.health - (v - 3) * 1.1); }
  view(dt) {
    this.place(); this.tilt.rotation.x = this.pitch - (this.slope || 0); this.tilt.rotation.z = this.rollA + (this.on && this.own ? Math.sin(G.t * 46) * .0025 * (this.o.wear || .2) : 0);
    this.wheels.forEach((w, i) => { w.children[0].rotation.x = this.spin; if (i < 2) w.rotation.y = -this.steer; });
    const nt = (G.night > .35 || G.rain > .3) && this.on, cx = G.camera.position.x - this.x, cz = G.camera.position.z - this.z, near = cx * cx + cz * cz < 12000; for (const q of this.gl) q.visible = nt && near && cx * this.fx + cz * this.fz > 2; if (this.bl) { const f = this.siren || this.ai?.mode === 'park' ? Math.floor(G.t * 9) % 6 : 9; this.bl[0].visible = f === 0 || f === 2; this.bl[1].visible = f === 3 || f === 5; } this.hl.material = nt ? headOn : headOff; this.tl.material = this.on && this.brake > 0 && this.vf > .3 ? tailBrake : nt ? tailOn : tailOff;
  }
  remove() { G.scene.remove(this.g); const i = G.cars.indexOf(this); if (i >= 0) G.cars.splice(i, 1); this.dead = true; }
}
export function carCollisions() {
  const c = G.cars;
  for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) {
    const a = c[i], b = c[j], dx = b.x - a.x, dz = b.z - a.z; if (dx * dx + dz * dz > 30) continue;
    let hit = null; const A = a.circles(), B = b.circles(), R = a.d.w + b.d.w;
    for (const p of A) for (const q of B) { const x = q[0] - p[0], z = q[1] - p[1], l = hyp(x, z); if (l < R && (!hit || R - l > hit[0])) hit = [R - l, x / (l || 1), z / (l || 1), p, q]; }
    if (!hit) continue;
    const [pen, nx, nz, p, q] = hit, ma = a.d.mass, mb = b.d.mass, s = ma + mb;
    a.x -= nx * pen * mb / s; a.z -= nz * pen * mb / s; b.x += nx * pen * ma / s; b.z += nz * pen * ma / s;
    const vn = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
    if (vn < 0) { const im = -vn * 1.2 / (1 / ma + 1 / mb); a.vx -= im / ma * nx; a.vz -= im / ma * nz; b.vx += im / mb * nx; b.vz += im / mb * nz;
      a.yaw += p[2] * (a.fz * -nx - a.fx * -nz) * im * .1; b.yaw += q[2] * (b.fz * nx - b.fx * nz) * im * .1; if (a.ai) a.shock = 1; if (b.ai) b.shock = 1;
      a.crash(-vn, p[0], p[1]); if (b.own) b.health = Math.max(0, b.health - Math.max(0, -vn - 3) * .8); G.onBump?.(a, b, -vn); }
  }
}
