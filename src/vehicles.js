import { inWest } from './net.js';
/* Autos: Formen, Lack/Rost/Beulen und eine gemeinsame Fahrphysik fuer Spieler, Verkehr und Police. */
import * as THREE from 'three';
import { Geo, clamp, damp, lerp, noise3, wrap, hyp, canvas, tex, TAU, rnd, cvTex } from './util.js';
import { tuerenWeg, tuerNeu } from './tuer.js';
import { G } from './state.js';
import { SEA, floorAt, onRoad } from './layout.js';
import { carPart, wheelGeo, carMeta } from './models.js';
import { lack, teilMat, teilAlt } from './lack.js';
import { teile } from './teile.js'; import { schildVor } from './stoss.js';
import { flammen } from './motor.js';
import { Human, humanMat } from './human.js';

/* n Name (eigene Marken), k Klasse, p Preis; Masse kommen aus den Modelldaten */
const T = {
  rost: { n: 'Kessler 1600', k: 'Oldtimer', power: 7.5, max: 19, grip: 5, mass: .9, p: 450, sf: 1.1 },
  limo: { n: 'Kessler Direktor', k: 'Limousine', power: 10, max: 30, grip: 6.5, mass: 1.1, p: 950, sf: 1 },
  kombi: { n: 'Kessler Tourer', k: 'Kombi', power: 9, max: 27, grip: 6, mass: 1, p: 750, sf: 1 },
  tempo: { n: 'Halden Tempo', k: 'Sportlimousine', power: 13.5, max: 37, grip: 7.6, mass: 1.1, p: 2600, sf: .7 },
  sport: { n: 'Corvara Spina', k: 'Sportwagen', power: 15, max: 41, grip: 8, mass: 1.05, p: 3600, sf: .6 },
  retro: { n: 'Kaido Ronin', k: 'Sportwagen', power: 14.5, max: 39, grip: 8.2, mass: 1, p: 3900, sf: .65 },
  gt: { n: 'Halden GT', k: 'Sportwagen', power: 14.5, max: 41, grip: 7.9, mass: 1.15, p: 4400, sf: .6 },
  muscle: { n: 'Brackwolf Donner', k: 'Muscle Car', power: 15.5, max: 39, grip: 6.8, mass: 1.3, p: 3200, sf: .95 },
  super: { n: 'Corvara Falcone', k: 'Supercar', power: 18, max: 47, grip: 9, mass: 1.05, p: 9800, sf: .4 },
  hyper: { n: 'Zentaro X1', k: 'Supercar', power: 20, max: 52, grip: 9.4, mass: 1, p: 16500, sf: .4 },
  suv: { n: 'Nordhorn Fjell', k: 'SUV', power: 10, max: 31, grip: 6.2, mass: 1.5, p: 1800, sf: 1.3 },
  lux: { n: 'Nordhorn Regent', k: 'Luxus-SUV', power: 12.5, max: 35, grip: 6.5, mass: 1.7, p: 5200, sf: 1.2 },
  gelaende: { n: 'Brackwolf Granit', k: 'Geländewagen', power: 11.5, max: 31, grip: 6.4, mass: 1.7, p: 4800, sf: 1.4, off: 1 },
  pickup: { n: 'Brackwolf Hauer', k: 'Pick-up', power: 11, max: 31, grip: 6, mass: 1.7, p: 2900, sf: 1.4, off: 1 },
  hatch: { n: 'Kessler Flitz', k: 'Kompaktsportler', power: 12.5, max: 36, grip: 7.7, mass: .95, p: 1900, sf: .7, mo: 'r4t' },
  klein: { n: 'Pico 500', k: 'Kleinwagen', power: 7, max: 22, grip: 6, mass: .75, p: 380, sf: 1, mo: 'r4' },
  neun: { n: 'Vossberg R9', k: 'Sportwagen', power: 17.5, max: 48, grip: 9, mass: 1.05, p: 8200, sf: .45, mo: 'b6' },
  gran: { n: 'Vossberg Gran', k: 'Viertüriger GT', power: 16, max: 46, grip: 8.1, mass: 1.35, p: 7400, sf: .6, mo: 'v8' },
  keil: { n: 'Tavora Cuneo', k: 'Hypercar', power: 21, max: 56, grip: 9.5, mass: 1.05, p: 24000, sf: .35, mo: 'v12' },
  mid: { n: 'Tavora Stella', k: 'Supercar', power: 18.5, max: 50, grip: 9.2, mass: 1, p: 12500, sf: .4, mo: 'v10' },
  coupe: { n: 'Halden C4', k: 'Sportcoupé', power: 15, max: 43, grip: 8, mass: 1.15, p: 4900, sf: .6, mo: 'r6' },
  rosuv: { n: 'Vossberg Kante', k: 'Sport-SUV', power: 14.5, max: 42, grip: 7.4, mass: 1.6, p: 6900, sf: .9, mo: 'v8' },
  lang: { n: 'Nordhorn Kaiser', k: 'Luxuslimousine', power: 13.5, max: 42, grip: 6.9, mass: 1.6, p: 8800, sf: 1.1, mo: 'v8' },
  volt: { n: 'Volta E1', k: 'Elektroauto', power: 17, max: 42, grip: 7.7, mass: 1.4, p: 5600, sf: .7, mo: 'ev' },
  oldie: { n: 'Kessler Silberstern', k: 'Klassiker', power: 10, max: 35, grip: 6.3, mass: .9, p: 15000, sf: 1, mo: 'r6' },
  rally: { n: 'Kaido Raijin', k: 'Rallyewagen', power: 15.5, max: 41, grip: 8.7, mass: 1.05, p: 6200, sf: .8, off: 1, mo: 'r4t' },
  track: { n: 'Zentaro R', k: 'Rennwagen mit Zulassung', power: 23, max: 60, grip: 10.2, mass: .95, p: 38000, sf: .3, mo: 'v12' },
  camper: { n: 'Kessler Nomade', k: 'Camper', power: 7.5, max: 24, grip: 5.4, mass: 1.8, p: 1600, sf: 1.4, mo: 'di' },
  van: { n: 'Kessler Lader', k: 'Transporter', power: 8, max: 24, grip: 5.5, mass: 1.7, p: 850, sf: 1.35 },
};
for (const k in T) Object.assign(T[k], { id: k, l: 2.3, w: .92, wb: 1.38, wr: .35, h: 1.45 });
export const TYPES = T;
export function typenLaden() { const M = carMeta().car; for (const k in M) { const m = M[k], d = T[k]; Object.assign(d, { l: m.l, w: m.w, wb: m.wb, wr: m.wr, h: m.h, m, xw: m.xw }); d.fh = m.belt[3][1] - .30; d.hz = m.hood[0][0] - .05; d.seat = m.seat; const g = carPart(k, 1, 'lampF'), p = g.attributes.position; let x = 0, y = 0, n = 0; for (let i = 0; i < p.count; i++) if (p.getX(i) > .2) { x += p.getX(i); y += p.getY(i); n++; } d.lf = [x / (n || 1), y / (n || 1)]; } }
/* Sitzfarben */
export const INNEN = { '': ['Serie', null], schwarz: ['Schwarzes Leder', '#23242a'], rot: ['Rotes Leder', '#a3141c'], creme: ['Cremefarbenes Leder', '#d9c8a8'], braun: ['Cognac-Leder', '#8a4a20'], blau: ['Blaues Alcantara', '#1f4fa8'], lila: ['Lila Samt', '#6a2aa8'], gruen: ['Giftgrüner Rennstoff', '#5aa818'] };
export const TOENUNG = ['Klar', 'Leicht', 'Dunkel', 'Sehr dunkel', 'Limousinen-Schwarz'];
const blind = new THREE.MeshPhysicalMaterial({ color: '#8d8a78', roughness: .55, transparent: true, opacity: .55, envMapIntensity: .6, depthWrite: false, side: THREE.DoubleSide });
const gl = []; export const scheibe = t => gl[t] ||= new THREE.MeshPhysicalMaterial({ color: ['#6f868c', '#3a4549', '#1b2226', '#0c0f11', '#040506'][t], roughness: .03, metalness: 0, transparent: true, opacity: [.34, .5, .68, .84, .96][t], envMapIntensity: 1.7, depthWrite: false, side: THREE.DoubleSide });
/* Alte Angaben (V2-V4) auf die neuen Stufen umrechnen */
export const tunen = o => { if (o.spoiler === true) o.spoiler = 3; if (o.kit === true) { o.front = o.front || 2; o.seite = o.seite || 2; o.heck = o.heck || 1; } delete o.kit; return o; };
/* Rostkarre: sichtbarer Rost je Restaurierungsschritt (o.rs) */
const RROST = [.95, .84, .82, .8, .5, .22, 0, 0, 0, 0, 0, 0, 0];
export const rostVon = c => c.o.rs !== undefined ? RROST[c.o.rs] : c.o.rost ?? c.o.wear ?? 0;
const anstrich = c => { const o = c.o, r = o.gel && o.rs !== undefined ? rostVon(c) * .28 : rostVon(c); if (o.rs > 5 && o.rs < 11 && !o.gel) return lack({ eig: c.own ? c.id : 0, typ: 'matt', c: '#8f9294', rost: 0, sticker: o.sticker, carb: o.haube === 3 }, c.d); return lack({ eig: c.own ? c.id : 0, typ: o.typ, c: c.color, c2: o.c2, folie: o.folie, fc: o.fc, sticker: o.sticker, carb: o.haube === 3, rost: r, spach: o.rs !== undefined ? o.rs > 3 && o.rs < 6 : r > .45 && c.type === 'rost' }, c.d); };
export const swapPaint = () => { for (const c of G.cars) if (c.body) { c.body.material = anstrich(c); if (c.exL) c.exL.material = c.body.material; } };
export const headOff = new THREE.MeshStandardMaterial({ color: '#e6ecf0', roughness: .15, metalness: .2, emissive: '#cfe0ff', emissiveIntensity: .35 });
export const headOn = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.9, 2.3) });
const tailOff = new THREE.MeshStandardMaterial({ color: '#7a1512', roughness: .3 }), tailOn = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, .07, .04) }), tailBrake = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, .25, .15) });
const blueA = new THREE.MeshBasicMaterial({ color: '#123' }), blueB = new THREE.MeshBasicMaterial({ color: '#123' });
const xm = {}, xenonL = c => xm[c] ||= new THREE.MeshBasicMaterial({ color: new THREE.Color(c).lerp(new THREE.Color('#fff'), .35).multiplyScalar(3) }), xenon = c => { glow(c, 1, .75); return glowM[c]; };
export function flashPolice(t) { const f = Math.floor(t * 9) % 6; blueA.color.setRGB(...(f === 0 || f === 2 ? [.4, 1.4, 7] : [.03, .07, .3])); blueB.color.setRGB(...(f === 3 || f === 5 ? [.4, 1.4, 7] : [.03, .07, .3])); }

const cache = new Map(), memo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
let livM; const livery = () => { if (livM) return livM; const [c, x] = canvas(1024, 96); x.fillStyle = '#f3f5f6'; x.fillRect(0, 0, 1024, 96); for (let i = 0; i < 22; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#1c4fae' : '#e9d64a'; x.fillRect(i * 48 - 8, j * 48, 48, 48); } x.fillStyle = '#143a86'; x.fillRect(330, 0, 364, 96); x.fillStyle = '#fff'; x.font = '700 92px "Barlow Condensed",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('POLICE', 512, 52); livM = new THREE.MeshStandardMaterial({ map: tex(c, { repeat: false }), roughness: .35, metalness: .1, envMapIntensity: 1.1, polygonOffset: true, polygonOffsetFactor: -2 }); return livM; };
const livGeo = t => memo('liv' + t, () => { const g = carPart(t, 1, 'liv').clone(), p = g.attributes.position, L = T[t].l, u = new Float32Array(p.count * 2); let y0 = 9, y1 = -9; for (let i = 0; i < p.count; i++) { y0 = Math.min(y0, p.getY(i)); y1 = Math.max(y1, p.getY(i)); } for (let i = 0; i < p.count; i++) { const z = p.getZ(i) / (L * 1.9) + .5; u[i * 2] = p.getX(i) > 0 ? 1 - z : z; u[i * 2 + 1] = (p.getY(i) - y0) / (y1 - y0); } g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return g; });
const SV = new THREE.Vector3();
/* Fahrer hinter der Scheibe: sitzende Figur, einmal in Pose gebracht */
const drivers = []; let drvN = 0;
function driverGeo(i, g0) { const k = 'drv' + i; return memo(k, () => bakeSit(g0)); }
export function bakeSit(g0) { const h = new Human(g0); h.a.sit = 1; h.a.grab = .62; for (let i = 0; i < 40; i++) h.animate(.05); h.pos.set(0, 0, 0); h.mesh.rotation.set(0, 0, 0); h.mesh.updateMatrixWorld(true); const g = g0.clone(), p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(), N = new Float32Array(p.count * 3), q = new THREE.Vector3(), hy = h.bones[0].position.y; for (let j = 0; j < p.count; j++) { v.fromBufferAttribute(p, j); q.fromBufferAttribute(n, j).multiplyScalar(.01).add(v); h.mesh.applyBoneTransform(j, v); h.mesh.applyBoneTransform(j, q); p.setXYZ(j, v.x, v.y - hy, v.z); q.sub(v).normalize(); N[j * 3] = q.x; N[j * 3 + 1] = q.y; N[j * 3 + 2] = q.z; } g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); g.morphAttributes = {}; h.dispose(); return g; }
export const fahrerFigur = i => drivers.length ? driverGeo(i % drivers.length, drivers[i % drivers.length]) : null;
export const setDrivers = l => { drivers.length = 0; drivers.push(...l); };
let glowT; const glowM = {};
function glow(c, s, o) { if (!glowT) { const [q, x] = canvas(64), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.18, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); glowT = cvTex(q); } if (!glowM[c]) { glowM[c] = new THREE.SpriteMaterial({ map: glowT, color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }); /* Schein etwas zur Kamera ziehen, sonst schneidet ihn die Fahrbahn als Viereck ab */ glowM[c].onBeforeCompile = q => { q.vertexShader = q.vertexShader.replace('gl_Position = projectionMatrix * mvPosition;', 'mvPosition.xyz *= max(.45, 1. - 1.7 / max(2.5, -mvPosition.z)); gl_Position = projectionMatrix * mvPosition;'); }; } const m = new THREE.Sprite(glowM[c]); m.scale.set(s, s, 1); m.visible = false; return m; }
/* Lichtkranz unter dem Auto: hell an den Kanten, weich nach aussen, unter dem Wagen dunkler */
let neonT; function neonMat(c) { return memo('un' + c, () => { if (!neonT) { const w = 96, h = 192, [q, x] = canvas(w, h), I = x.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = Math.abs(i / (w - 1) - .5) * 2, v = Math.abs(j / (h - 1) - .5) * 2, dx = Math.max(0, u - .30) / .70, dy = Math.max(0, v - .58) / .42, r = Math.min(1, Math.sqrt(dx * dx + dy * dy)), rand = Math.min(1, Math.max(u / .5, v / .74)), a = (1 - r) ** 2.1 * (.28 + .72 * rand ** 3); const k = (j * w + i) * 4; I.data[k] = I.data[k + 1] = I.data[k + 2] = 255; I.data[k + 3] = 255 * a; } x.putImageData(I, 0, 0); neonT = cvTex(q); } return new THREE.MeshBasicMaterial({ map: neonT, color: new THREE.Color(c).multiplyScalar(1.15), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -8 }); }); }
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
    const { type, color } = this, o = tunen(this.o), d = this.d, wear = rostVon(this), rs = o.rs, tm = rs < 8 ? teilAlt : teilMat; tuerNeu(this); this.tilt.clear();
    const cg = this.geoSet(1); this.hd = 1;
    const b = new THREE.Mesh(cg.paint, anstrich(this)); b.castShadow = b.receiveShadow = true; this.tilt.add(b); this.body = b; this.trim = new THREE.Mesh(cg.trim, tm); this.trim.receiveShadow = true; this.trim.castShadow = true; this.glass = new THREE.Mesh(cg.glass, rs < 7 ? blind : scheibe(o.tint ?? 1)); this.glass.renderOrder = 3; this.tilt.add(this.trim, this.glass); this.glass.visible = !(o.ohne & 1);
    if (o.police && !o.swat && cg.liv) { const q = new THREE.Mesh(cg.liv, livery()); q.userData.liv = 1; q.receiveShadow = true; this.tilt.add(q); }
    { const [a, l] = memo(['x', type, o.police, o.taxi, o.front, o.seite, o.heck, o.spoiler, o.haube, o.breit, o.ausp, o.dach, o.neon].join(), () => teile(d.m, { ...o, typA: type }, o)); this.exL = null; if (a) { const q = new THREE.Mesh(a, teilMat); q.castShadow = true; this.tilt.add(q); } if (l) { const q = this.exL = new THREE.Mesh(l, b.material); q.castShadow = q.receiveShadow = true; q.layers.enable(1); this.tilt.add(q); } }
    b.layers.enable(1);
    this.tf = (o.tief || 0) * .022; this.tilt.position.y = -this.tf;
    this.hl = new THREE.Mesh(cg.lampF, headOff); this.tl = new THREE.Mesh(cg.lampB, tailOff); this.tilt.add(this.hl, this.tl); this.drv = null;
    this.gl = [-1, 1].map(s => { const q = glow('#ffe2b0', 1.5, .75); q.position.set(s * d.lf[0], d.lf[1], d.l + .1); this.tilt.add(q); return q; }); if (rs !== undefined ? rs < 7 : wear > .5) this.gl[0].scale.set(.01, .01, 1); if (o.xen) for (const q of this.gl) q.material = xenon(o.xen);
    { const alt = this.plateK, M = plateTex(this.plate); this.plateK = this.plate; plateFrei(alt); for (const s of [1, -1]) { const p = new THREE.Mesh(plateG, M); const q = d.m.plate[s > 0 ? 0 : 1]; p.position.set(0, q[1], q[0] + s * .012); p.position.z += s * schildVor(type, s > 0, s > 0 ? o.front : o.heck, q[1]); if (o.police && s > 0) p.visible = false; if (s < 0) p.rotation.y = Math.PI; this.tilt.add(p); } }
    const br = (o.breit || 0) * .055, alt = (rs !== undefined ? rs < 10 : wear > .3) && !o.rim; this.rad = { rim: o.rim || (rs > 9 ? 'stern' : alt ? 'stahl' : d.m.rim === 'rost' ? 'stahl' : d.m.rim), col: o.rimC || (rs > 9 ? '#d5d9de' : alt ? '#6b3a22' : ['block', 'klinge'].includes(d.m.rim) ? '#3c3f44' : type === 'rost' || type === 'van' ? '#a3a6aa' : null), tyre: o.reifen || (d.off ? 'grob' : ''), cal: o.cal, b: o.breit ? 1.25 : 1 }; const wg = wheelGeo(this.rad, 1), wf = d.wr / .35; this.g.children.filter(c => c !== this.tilt).forEach(c => this.g.remove(c)); this.ug = null; this.ugRoh = null; if (o.neon) { const u = this.ug = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 4, 8).rotateX(-Math.PI / 2), neonMat(o.neon)); u.scale.set(d.w * 2 + 2.1, 1, d.l * 2 + 2.1); u.renderOrder = 2; u.visible = false; this.g.add(u); const r = this.ugRoh = new THREE.Mesh(memo('ur', () => new THREE.BoxGeometry(.03, .02, 1)), memo('urm' + o.neon, () => new THREE.MeshBasicMaterial({ color: new THREE.Color(o.neon).multiplyScalar(2.2) }))); r.visible = false; r.position.set(d.w - .16, d.m.yl + .02, 0); r.scale.z = d.wb * 1.5; const r2 = r.clone(); r2.position.x *= -1; r2.visible = true; r2.position.x = -(d.w - .16) * 2; r.add(r2); r2.scale.set(1, 1, 1); r2.position.set(-(d.w - .16) * 2, 0, 0); this.tilt.add(r); }
    this.wheels = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([sx, sz]) => { const p = new THREE.Group(), m = new THREE.Mesh(wg, teilMat); m.castShadow = true; m.scale.set(sx * wf, wf, wf); p.add(m); p.position.set(sx * (d.xw[sz > 0 ? 0 : 1] - .128 * wf * this.rad.b - .012 + br), d.wr, sz * d.wb); p.rotation.z = sx * (o.sturz || 0) * -.035; this.g.add(p); return p; }); this.kast = new THREE.Mesh(kasten(d), kastMat); this.tilt.add(this.kast);
    if (o.police) { const mid = d.m.roof[1][0] - .1, bar = memo('bar', () => new THREE.BoxGeometry(.42, .10, .24)); [[-.32, blueA], [.32, blueB]].forEach(([x, m]) => { const q = new THREE.Mesh(bar, m); q.position.set(x, d.h + .09, mid); this.tilt.add(q); }); this.bl = [-1, 1].map(s => { const q = glow('#2a66ff', 3.4, .9); q.position.set(s * .34, d.h + .16, mid); this.tilt.add(q); return q; });
      if (o.swat) for (const s of [-1, 1]) { const q = new THREE.Mesh(memo('pt', () => new THREE.PlaneGeometry(1.5, .3)), memo('ptm', () => { const [c, x] = canvas(512, 96); x.fillStyle = '#fff'; x.font = '700 92px "Barlow Condensed",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('POLICE', 256, 52); return new THREE.MeshBasicMaterial({ map: tex(c, { repeat: false }), transparent: true, polygonOffset: true, polygonOffsetFactor: -3 }); })); q.position.set(s * (d.w + .012), 1.45, -.8); q.rotation.y = s * Math.PI / 2; this.tilt.add(q); } }
  }
  /* Teile in naher (1) oder einfacher (0) Fassung; Beulen gelten je Auto */
  geoSet(hd) { const t = this.type, seat = INNEN[this.o.innen || (this.o.rs > 8 ? 'braun' : '')]?.[1], q = {}; for (const k of ['paint', 'trim', 'glass', 'lampF', 'lampB']) q[k] = this.own_?.[k + hd] || carPart(t, hd, k, k === 'trim' && hd ? seat : ''); if (carPart(t, 1, 'liv')) q.liv = this.o.police ? this.own_?.liv1 || livGeo(t) : null; return q; }
  detail(hd) { if (hd === this.hd) return; tuerNeu(this); this.hd = hd; const q = this.geoSet(hd); this.body.geometry = q.paint; this.trim.geometry = q.trim; this.glass.geometry = q.glass; this.hl.geometry = q.lampF; this.tl.geometry = q.lampB; const w = wheelGeo(this.rad, hd); for (const p of this.wheels) p.children[0].geometry = w; }
  /* Blech eindruecken: jede Beule wird gemerkt und immer vom heilen Blech aus gerechnet. So bleibt die Summe begrenzt und die Form erkennbar */
  dent(v, x, z) {
    if (v < 4 || !this.body) return; this.dents = (this.dents || 0) + 1; const dx = x - this.x, dz = z - this.z, lx = dx * this.fz - dz * this.fx, lz = dx * this.fx + dz * this.fz, d = this.d, px = clamp(lx, -d.w, d.w), pz = clamp(lz, -d.l, d.l), l = hyp(px / d.w, pz / d.l) || 1, L = this.dl ||= [];
    const n = { px, pz, py: .5 + Math.random() * .22, R: .36 + Math.min(.42, v * .025), A: Math.min(.10, .02 + v * .0052), ix: -px / d.w / l, iz: -pz / d.l / l, s: clamp(v / 9, .25, 1) };
    const q = L.find(e => hyp(e.px - px, e.pz - pz) < .45); if (q) { if (n.A <= q.A && (q.n = (q.n || 0) + 1) > 1) return; q.A = Math.max(q.A, n.A); q.R = Math.max(q.R, n.R); q.s = Math.min(1, q.s + .15); } else { if (L.length >= 9) return; L.push(n); }
    this.own_ ||= {}; const H = d.h, wk = (X, Z) => { const e = Math.min(hyp(Math.abs(Z) - d.wb, 0), 9); return e < d.wr * 1.35 && Math.abs(X) > d.w * .55 ? .35 : 1; };
    for (const hd of [1, 0]) for (const k of ['paint', 'trim', 'glass', 'lampF', 'lampB', 'liv']) {
      if (k === 'liv' && !hd) continue; const t = this.type, seat = INNEN[this.o.innen || (this.o.rs > 8 ? 'braun' : '')]?.[1], O = k === 'liv' ? carPart(t, 1, 'liv') && this.o.police ? livGeo(t) : null : carPart(t, hd, k, k === 'trim' && hd ? seat : ''); if (!O) continue;
      const nm = k + hd, g = this.own_[nm] ||= O.clone(), p = g.attributes.position, po = O.attributes.position, lack = k === 'paint', a = g.attributes.normal, ao = O.attributes.normal, c = g.attributes.color, co = O.attributes.color, mx = k === 'glass' ? .018 : k === 'trim' ? .05 : .09; if (lack && !g.attributes.scr) g.setAttribute('scr', new THREE.BufferAttribute(new Float32Array(p.count), 1)); const S = g.attributes.scr;
      for (let i = 0; i < p.count; i++) {
        const X = po.getX(i), Y = po.getY(i), Z = po.getZ(i); let u = 0, w = 0, sc = 0, na = 0; for (const e of L) { const D = hyp(X - e.px, (Y - e.py) * .85, Z - e.pz); if (D < e.R * 1.25) sc = Math.max(sc, (1 - D / e.R / 1.25) * e.s); if (D > e.R) continue; const q = 1 - D / e.R, f = q * q * (3 - 2 * q) * e.A * (.75 + .5 * noise3(X * 6 + this.id, Y * 6, Z * 6)); u += e.ix * f; w += e.iz * f; na = Math.max(na, q); }
        if (!na && !sc) { continue; } const k1 = mx * wk(X, Z) * clamp(1 - (Y - H * .58) / (H * .2), 0, 1), m = hyp(u, w), g1 = m > 1e-5 ? k1 * (1 - Math.exp(-m / Math.max(.001, k1))) / m : 0; p.setXYZ(i, X + u * g1, Y, Z + w * g1);
        if (lack) { S.setX(i, Math.min(1, sc)); const q = noise3(X * 11, Y * 11, Z * 11 + this.id), w2 = na * .22 * (q - .5) * 2; let nx = ao.getX(i) + w2, ny = ao.getY(i) + w2 * .8, nz = ao.getZ(i) - w2; const r = hyp(hyp(nx, ny), nz) || 1; a.setXYZ(i, nx / r, ny / r, nz / r); const f = na > .2 && q > .6 ? .68 : 1; c.setXYZ(i, co.getX(i) * f, co.getY(i) * f, co.getZ(i) * f); }
      }
      p.needsUpdate = true; if (lack) S.needsUpdate = a.needsUpdate = c.needsUpdate = true;
    }
    const h = this.hd; this.hd = -1; this.detail(h);
  }
  repair() { this.dents = 0; this.dl = null; if (this.own_) { for (const k in this.own_) this.own_[k].dispose(); this.own_ = null; const h = this.hd; this.hd = -1; this.detail(h); if (this.o.police) this.look(); } }
  get fx() { return Math.sin(this.h); } get fz() { return Math.cos(this.h); }
  get speed() { return this.vx * this.fx + this.vz * this.fz; }
  place() { this.g.position.set(this.x, this.y, this.z); this.g.rotation.y = this.h; }
  step(dt) {
    { /* Burnout: Gas und Bremse zusammen, Vorderraeder stehen, hinten raucht es. Lenken dreht das Heck um die Vorderachse */ const b = this === G.player?.car && !this.boat && this.on && this.throttle > .5 && this.brake > .5 && Math.abs(this.vf || 0) < 6 && !this.air; this.burn = b ? Math.min(1, (this.burn || 0) + dt * 2.6) : Math.max(0, (this.burn || 0) - dt * 1.9); if (this.burn > .01) this.spinH = (this.spinH || 0) + this.burn * dt * 62; if (b) { const k = Math.exp(-7 * dt); this.vx *= k; this.vz *= k; const r = clamp(this.steerIn || 0, -1, 1) * 1.7 * this.burn * dt, f = this.d.wb * .8, ax = this.x + this.fx * f, az = this.z + this.fz * f; this.h = wrap(this.h - r); const nx = ax - this.fx * f, nz = az - this.fz * f; if (r && !G.world.push(nx, nz, this.d.w, this.y + .38, this.y + 1.3)) { this.x = nx; this.z = nz; } this.br0 = this.brake; this.th0 = this.throttle; this.throttle = 0; this.steer = damp(this.steer, clamp(this.steerIn || 0, -1, 1) * .5, 8, dt); } this.brn = b; }
    const d = this.d, W = G.world, fx = this.fx, fz = this.fz, rx = -fz, rz = fx;
    let vf = this.vx * fx + this.vz * fz, vl = this.vx * rx + this.vz * rz; const eis = (G.decke || 0) * (this.o.reifen === 'grob' || d.off && !this.o.reifen ? .45 : 1); // Schnee: weniger Haftung, Gelaendereifen greifen besser
   
    const wear = this.own ? clamp(1 - this.health / 100, 0, 1) : 0, q = this.w, nos = this.nos > 0 ? 1 : 0, pw = q.pw * (1 - wear * .35) * (1 + nos * .6), mx = q.mx * (1 - wear * .3) * (1 + nos * .12), on = this.on && this.health > 0;
    if (on) { if (this.throttle > 0) vf += this.throttle * (this === G.player?.car ? Math.min(pw, (14 + q.gr * .85) * (1 + Math.max(0, vf) / 26)) : pw) * (1 - .32 * eis) * dt * clamp((this === G.player?.car ? 1 + (.12 * mx + .5) / pw : 1.12) - Math.max(0, vf) / mx, 0, 1); if (this.brake > 0) vf > .4 ? vf -= Math.min(vf, this.brake * q.br * (1 - .5 * eis) * dt) : this.hold ? vf = Math.abs(vf) < .4 ? 0 : vf * .8 : vf > -6.5 && (vf -= this.brake * 6 * dt); }
    else if (this.brake > 0) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 14 * dt);
    vf -= vf * (.12 + (this.throttle ? 0 : .35)) * dt + Math.sign(vf) * Math.min(Math.abs(vf), .5 * dt);
    if (this.hand) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 6.5 * dt);
    const mine = this === G.player?.car && !this.cine && Math.abs(vf) > 3.2, grip = q.gr * (1 - (G.wet || 0) * .07 - (G.sturm || 0) * .09) * (1 - .36 * eis); let ax = (vf - (this.lvf || 0)) / dt; if (Math.abs(ax) > 30) ax = 0;
    const ms = .58 / (1 + Math.abs(vf) * (mine ? .026 : .045)), st = clamp(this.steerIn || 0, -1, 1) * ms;
    if (mine) { // Reifenmodell: Schraeglauf vorn und hinten, Radlast, Handbremse
      const a = d.wb, sg = Math.sign(vf), V = Math.abs(vf), off = inWest(this.x, this.z) && !onRoad(this.x, this.z) ? this.o.reifen === 'grob' || d.off && !this.o.reifen ? .92 : .7 : 1, mu = (1.02 + grip * .062) * (1 - .2 * (G.wet || 0)) * (1 - .36 * eis) * off, tr = clamp(ax * .012, -.16, .16), Wf = .5 - tr, Wr = .5 + tr, k0 = Math.atan2(-vl * sg + this.yaw * a * sg, V); let tgt = st * sg; tgt = clamp(tgt, Math.min(0, -.19 - k0 * .9), Math.max(0, .19 - k0 * .9)); this.steer = damp(this.steer, tgt * sg, 8.5, dt);
      const esp = this.hand || this.o.reifen === 'drift' || this.burn > .05 ? 0 : clamp((V - 11) / 15, 0, 1), n = 3, t = dt / n, use = clamp((this.throttle * pw) / (mu * 9.8 * 1.6), 0, 1) * (1 - esp * .75); let v = -vl, /* Fahrhilfe: haelt das Heck bei Tempo stabil, ausser mit Handbremse oder Driftreifen */ r = this.yaw; const T = A => Math.sin(1.55 * Math.atan(8.5 * A)); for (let q = 0; q < n; q++) { const af = Math.atan2(v + r * a, V) + this.steer * sg, ar = Math.atan2(v - r * a, V), Ff = -mu * 9.8 * Wf * T(af), Fr = -mu * 9.8 * Wr * T(ar) * (this.hand ? .36 : this.o.reifen === 'drift' ? .70 : (1.1 + esp * .3) * Math.sqrt(1 - use * use * .24)) * (1 - .45 * (this.burn || 0)); v += (Ff + Fr - vf * r) * t; r += (Ff - Fr) * a / (a * a * 1.12) * t; r -= r * (.5 + esp * 1.6) * t; if (esp && Math.abs(ar) > .07) { const s = (Math.abs(ar) - .07) * Math.sign(ar) * esp; r += s * 26 * t; v -= v * esp * 2.4 * t; } vf += r * v * t; } r = clamp(r, -2.6, 2.6); this.yaw = r; vl = -v; this.h = wrap(this.h + r * dt); this.slip = Math.abs(Math.atan2(v - r * a, V)) * V * .75 + this.burn * 8; if (off < 1) vf -= vf * .35 * dt;
      const nx = this.fx, nz = this.fz; this.vx = nx * vf - nz * vl; this.vz = nz * vf + nx * vl;
    } else { const g2 = grip * (this.hand ? .22 : 1); vl *= Math.exp(-g2 * dt); this.slip = Math.abs(vl) + (this.burn || 0) * 9; this.steer = damp(this.steer, st, 9, dt); let ty = -vf * Math.tan(this.steer) / (d.wb * 2) * (this.hand ? 1.5 : 1); const lim = grip * 2.4 / Math.max(3, Math.abs(vf)); ty = clamp(ty, -lim, lim); this.yaw = damp(this.yaw, ty, 10, dt); this.h = wrap(this.h + this.yaw * dt); this.vx = fx * vf + rx * vl; this.vz = fz * vf + rz * vl; }
    this.lvf = vf; { const n = clamp(Math.ceil(hyp(this.vx, this.vz) * dt / .55), 1, 8); for (let i = 0; i < n; i++) { this.x += this.vx * dt / n; this.z += this.vz * dt / n; this.hitWall(i); } } /* kleine Schritte: auch bei 300 km/h geht nichts durch ein Gelaender */ this.vf = vf;
    const g = this.boden(W, dt); let fl = this.y > g + .012 && this.y > -9; if (fl && !this.air) { const yb = this.y + (this.vy - 17 * dt) * dt; fl = g < yb - (Math.abs(vf) < 5 ? .0 : .012) && this.y - g > (G.cars.length && Math.abs(vf) < 5 ? .05 : .03); } if (fl) { this.vy -= 17 * dt; this.y += this.vy * dt; this.air = (this.air || 0) + dt; if (this.y <= g) { this.y = g; const v = Math.max(0, -this.vy - Math.max(0, -Math.tan(this.slope || 0) * vf)); this.fv = (this.fv || 0) - Math.min(2.4, v * .3); this.vy = 0; if (v > 4) { this.pitch += .06; if (G.player.car === this) { G.shake = Math.max(G.shake, v * .06); G.audio.play('crash', .25); } } if (v > 9) this.crash(v * .8, this.x, this.z); if (this.air > .5) G.onJump?.(this, this.air); this.air = 0; } } else { const v = clamp((g - this.y) / dt, -7, 8); this.fv = clamp((this.fv || 0) - clamp(v - this.vy, -3, 3) * .5, -2.4, 2.4); this.vy = damp(this.vy, v, 25, dt); this.y = g; this.air = 0; if (Math.abs(this.slope) > .015 && (Math.abs(vf) > .5 || this.throttle > 0)) { const a = -9.8 * Math.sin(this.slope) * dt * .8; this.vx += fx * a; this.vz += fz * a; } } if (this.y < SEA - .1) { this.vx *= Math.exp(-2.2 * dt); this.vz *= Math.exp(-2.2 * dt); if (this.y < SEA - .55 && !this.sunk) { this.sunk = true; this.on = false; this.health = Math.min(this.health, 20); G.onSink?.(this); } }
    { const sf = (d.sf || 1) * (1 - (this.tune.fahr || 0) * .18), tp = clamp(-ax * .0065 * sf, -.055, .065), trl = clamp(-this.yaw * vf * .0075 * sf, -.1, .1), t = Math.min(dt, .03); this.pv = (this.pv || 0) + ((tp - this.pitch) * 90 - (this.pv || 0) * 10) * t; this.pitch += this.pv * t; this.rv = (this.rv || 0) + ((trl - this.rollA) * 80 - (this.rv || 0) * 9) * t; this.rollA += this.rv * t; if (Math.abs(vf) > 6 && inWest(this.x, this.z)) { const e = this.offT = damp(this.offT || 0, onRoad(this.x, this.z) ? 0 : 1, 6, dt); if (e > .1) { this.pv += (Math.random() - .5) * e * vf * .05; this.rv += (Math.random() - .5) * e * vf * .06; } } } this.spin += vf * dt / d.wr;
  }
  /* Jedes Rad sucht seinen Boden. Daraus folgen Hoehe, Neigung laengs und quer und der Federweg je Rad */
  boden(W, dt) {
    const d = this.d, fx = this.fx, fz = this.fz, y = this.y + .42, wb = d.wb, F = this.fw ||= [0, 0, 0, 0], H = this.fh ||= [this.y, this.y, this.y, this.y], cam = G.camera.position, nah = this === G.player?.car || (this.x - cam.x) ** 2 + (this.z - cam.z) ** 2 < [1600, 2500, 4900, 8100][G.quality], t0 = d.xw[0] - .12, t1 = d.xw[1] - .12, tief = Math.min(this.y, W.height(this.x, this.z, y)) - .9;
    const sp = (this.fx0 !== undefined && hyp(this.x - this.fx0, this.z - this.fz0) > 3); this.fx0 = this.x; this.fz0 = this.z; const k = sp ? 1 : 1 - Math.exp(-(16 + Math.abs(this.vf || 0) * 5) * dt);
    for (let i = 0; i < 4; i++) { const sx = i % 2 ? -1 : 1, v = i < 2, l = v ? wb : -wb, t = nah ? sx * (v ? t0 : t1) : 0; if (!nah && i % 2) { H[i] = H[i - 1]; continue; } const q = W.height(this.x + fx * l + fz * t, this.z + fz * l - fx * t, y), e = q < tief ? tief : q; H[i] += (e - H[i]) * (Math.abs(e - H[i]) < .05 || sp ? 1 : k); }
    if (nah) for (const [l, r] of [[0, 1], [2, 3]]) { const q = H[l] - H[r], m = inWest(this.x, this.z) ? .85 : .3; if (q > m) H[r] = H[l]; else if (q < -m) H[l] = H[r]; } /* Rad haengt ueber einer Kante: das Auto liegt auf der anderen Seite auf */
    const vo = (H[0] + H[1]) / 2, hi = (H[2] + H[3]) / 2, a = clamp(Math.atan2(vo - hi, wb * 2), -.95, .95), b = clamp(Math.atan2((H[1] - H[0]) / 2 + (H[3] - H[2]) / 2, t0 + t1), -.75, .75), m = (vo + hi) / 2;
    if (!this.air || this.y - m < .3) { const s = this.air ? 1 - Math.exp(-6 * dt) : 1; this.slope = (this.slope || 0) + (a - (this.slope || 0)) * s; this.quer = (this.quer || 0) + (b - (this.quer || 0)) * s; } else { this.slope = damp(this.slope || 0, clamp(Math.atan2(this.vy, Math.max(6, Math.abs(this.vf || 0))), -.3, .3) * Math.sign(this.vf || 1), 1.2, dt); this.quer = damp(this.quer || 0, 0, 1, dt); }
    const Y = this.air ? this.y : m; for (let i = 0; i < 4; i++) { const sx = i % 2 ? -1 : 1, v = i < 2, p = Y + Math.tan(this.slope) * (v ? wb : -wb) - Math.tan(this.quer) * sx * (v ? t0 : t1); F[i] = clamp(H[i] - p, this.air ? -.13 : -.2, .2); }
    return m;
  }
  circles() { const d = this.d, o = d.l - d.w; return [-o, 0, o].map(k => [this.x + this.fx * k, this.z + this.fz * k, k]); }
  /* Karosserie als abgerundetes Rechteck: schiebt einen Kreis (x, z, r) heraus. y = Fuesse; ueber dem Dach passiert nichts */
  raus(x, z, r, y) { const d = this.d; if (this.sunk && this.y < -3 || y !== undefined && (y > this.y + d.h - .12 || y + 1.5 < this.y)) return null; const dx = x - this.x, dz = z - this.z, fx = this.fx, fz = this.fz, l = dx * fx + dz * fz, s = dx * fz - dz * fx, R = .34, A = d.l - R, B = d.w - R, cl = clamp(l, -A, A), cs = clamp(s, -B, B); let a = l - cl, b = s - cs; const q = hyp(a, b), want = R + r; if (q >= want) return null; if (q > 1e-4) { const k = (want - q) / q; a *= k; b *= k; } else { const tl = A - Math.abs(l), ts = B - Math.abs(s); a = b = 0; if (ts < tl + .5) b = (s < 0 ? -1 : 1) * (ts + want); else a = (l < 0 ? -1 : 1) * (tl + want); } return [fx * a + fz * b, fz * a - fx * b]; }
  hitWall(i) { if (this.ohneWand) { if (this.ai?.geist) return; this.ohneWand = false; }
    const w = this.d.w; if (!i || Math.abs(this.vf || 0) > 20) G.smash?.car(this);
    for (const [cx, cz, k] of this.circles()) {
      const p = G.world.push(cx, cz, w, this.y + .38, this.y + 1.3); if (!p) continue;
      this.x += p[0]; this.z += p[1]; const l = hyp(p[0], p[1]) || 1, nx = p[0] / l, nz = p[1] / l, vn = this.vx * nx + this.vz * nz;
      if (vn < 0) { this.vx -= vn * 1.25 * nx; this.vz -= vn * 1.25 * nz; this.vx *= .985; this.vz *= .985; this.yaw += (k * (this.fz * nx - this.fx * nz)) * -vn * .12; this.crash(-vn, cx - nx * w, cz - nz * w); }
    }
  }
  crash(v, x, z) { if (v < 3) return; const D2 = (this.x - G.camera.position.x) ** 2 + (this.z - G.camera.position.z) ** 2; if (D2 < 8000) this.dent(v, x, z); G.onCrash?.(this, v, x, z); if (this.own) this.health = Math.max(0, this.health - (v - 3) * 1.1); }
  /* Eigene Autos werden beim Fahren dreckig: auf Feld und Sand schnell, auf der Strasse langsam, Regen spuelt etwas ab */
  schmutz(dt) { const m = this.body?.material; if (!m?.dr) return; if (this.own) { if (m.eig !== this.id) { if (G.player.car === this && !this.rs0) this.look(); return; } const v = Math.abs(this.vf || 0); if (v > 3 && !this.hold) { const off = onRoad(this.x, this.z) ? .06 : 1; this.dreck = Math.min(1, (this.dreck || 0) + dt * v * .00042 * off * (G.wet > .3 ? 2 : 1)); if (this.dreck > .3) this.glanz = 0; } } if (m.eig === this.id || !m.eig && this.schaum !== undefined) { m.dr.value = this.dreck || 0; m.sf.value = this.schaum || 0; } }
  view(dt) { this.schmutz(dt);
    { const D = hyp(G.camera.position.x - this.x, G.camera.position.z - this.z), q = [15, 24, 34, 60][G.quality]; this.detail(D < (this.hd ? q + 3 : q) ? 1 : 0); this.glass.visible = D < 140; const drv = this.on && this.ai && G.player?.car !== this && D < 45 && drivers.length; if (drv && !this.drv) { const i = this.id % drivers.length; this.drv = new THREE.Mesh(driverGeo(i, drivers[i]), humanMat); const q = this.d.seat; this.drv.position.set(q[0], q[1] + .10, q[2] + .02); this.tilt.add(this.drv); } if (this.drv) this.drv.visible = !!drv; }
    this.place(); this.g.rotation.x = -(this.slope || 0); this.g.rotation.z = -(this.quer || 0); { const t = Math.min(dt, .03), sf = this.d.sf || 1; this.fv = (this.fv || 0) + (-(this.fe || 0) * 130 - (this.fv || 0) * 11) * t; this.fe = clamp((this.fe || 0) + this.fv * t, -.07, .06); this.tilt.position.y = this.fe * Math.min(1.3, sf) - this.tf; } this.tilt.rotation.x = this.pitch; this.tilt.rotation.z = this.rollA + (this.on && this.own ? Math.sin(G.t * 46) * .0025 * (this.o.rs === undefined || this.o.rs > 1 ? 0 : this.o.wear || .2) : 0);
    if (this.ug) this.unterLicht(dt); if (this.flT > 0 || this.nos || this.flM) flammen(this, dt);
    if (this === G.player?.car && this.d.seat && !this.boat) this.fahrer(dt);
    this.wheels.forEach((w, i) => { w.children[0].rotation.x = this.spin + (i > 1 ? this.spinH || 0 : 0); if (i < 2) w.rotation.y = -this.steer; w.position.y = this.d.wr + (this.fw ? this.fw[i] : 0); });
    const nt = (G.night > .35 || G.rain > .3) && this.on, cx = G.camera.position.x - this.x, cz = G.camera.position.z - this.z, near = cx * cx + cz * cz < 12000; for (const q of this.gl) q.visible = nt && near && cx * this.fx + cz * this.fz > 2; if (this.bl) { const f = this.siren || this.ai?.mode === 'park' ? Math.floor(G.t * 9) % 6 : 9; this.bl[0].visible = f === 0 || f === 2; this.bl[1].visible = f === 3 || f === 5; } this.hl.material = nt ? this.o.xen ? xenonL(this.o.xen) : headOn : headOff; this.tl.material = this.on && this.brake > 0 && this.vf > .3 ? tailBrake : nt ? tailOn : tailOff;
  }
  /* Unterbodenlicht: geht erst mit dem Motor an, flackert beim Start kurz und liegt immer auf dem Boden, auch in Kurven und am Hang */
  unterLicht(dt) { const an = this.on || G.tun?.c === this, u = this.ug; this.ugK = an ? Math.min(1, (this.ugK || 0) + dt * 1.6) : Math.max(0, (this.ugK || 0) - dt * 4); const k = this.ugK, D = (G.camera.position.x - this.x) ** 2 + (G.camera.position.z - this.z) ** 2, fl = an && k < .6 && Math.sin(k * 60) < -.2 ? .15 : 1; u.visible = k > .01 && D < 9000 && !this.air; this.ugRoh.visible = k > .01 && fl > .5; if (!u.visible) return; const s = k * fl, B = this.d; u.scale.set(B.w * 2 + 1.2 + .9 * s, 1, B.l * 2 + 1.2 + .9 * s); const P = u.geometry.attributes.position, W = G.world, hg = Math.abs(this.slope || 0) + Math.abs(this.quer || 0) > .012 || inWest(this.x, this.z); if (hg || this.ugH) { this.ugH = hg; const fx = this.fx, fz = this.fz, ts = Math.tan(this.slope || 0), tq = Math.tan(this.quer || 0); for (let i = 0; i < P.count; i++) { const a = P.getX(i) * u.scale.x, b = P.getZ(i) * u.scale.z; P.setY(i, hg && D < 2500 ? clamp(W.height(this.x + fx * b + fz * a, this.z + fz * b - fx * a, this.y + .5) - this.y - ts * b + tq * a, -.5, .5) : 0); } P.needsUpdate = true; } u.position.y = .035; }
  /* Du sitzt selbst sichtbar am Steuer. Laeuft erst, wenn Karosserie und Federung fuer dieses Bild stehen, sonst haengt die Figur hinterher */
  fahrer(dt) { const h = G.player.h, a = h.a, q = this.d.seat, k = this.d.h > 1.6 ? .9 : .80; a.sit = 1; a.low = 0; a.swim = 0; a.speed = 0; a.grab = .62; a.block = a.guard = a.crouch = a.air = a.slide = 0; a.roll = -1; a.punch = -1; h.animate(dt); h.bones[8].rotation.x = h.bones[11].rotation.x = -1.78; h.bones[9].rotation.x = h.bones[12].rotation.x = 1.15; h.bones[1].rotation.x = -.16; h.mesh.scale.setScalar(k); this.g.updateMatrixWorld(true); this.tilt.getWorldQuaternion(h.mesh.quaternion); SV.set(q[0], q[1] + .07 - h.bones[0].position.y * k, q[2] + .02); this.tilt.localToWorld(SV); h.mesh.position.copy(SV); }
  remove() { if (this.dead) return; tuerenWeg(this); G.scene.remove(this.g); if (this.own_) { for (const k in this.own_) this.own_[k].dispose(); this.own_ = null; } plateFrei(this.plateK); this.plateK = null; const i = G.cars.indexOf(this); if (i >= 0) G.cars.splice(i, 1); this.dead = true; }
}
/* dunkle Radkaesten: sonst sieht man durch die Radlaeufe hindurch */
const kastMat = new THREE.MeshBasicMaterial({ color: '#070808', side: THREE.DoubleSide }), kg = new Map();
function kasten(d) { if (!kg.has(d)) { const P = []; for (const sz of [1, -1]) for (const sx of [1, -1]) { const x = sx * (d.xw[sz > 0 ? 0 : 1] - .34), R = d.wr * 1.13, n = 10, q = a => [x, d.wr + Math.sin(a) * R, sz * d.wb + Math.cos(a) * R]; for (let i = 0; i < n; i++) P.push(x, d.wr, sz * d.wb, ...q(-.35 + i / n * 3.84), ...q(-.35 + (i + 1) / n * 3.84)); } kg.set(d, new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(P, 3))); } return kg.get(d); }
export function carCollisions() {
  const c = G.cars;
  for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) {
    const a = c[i], b = c[j]; if (a.flug && a.hoehe > 1.2 || b.flug && b.hoehe > 1.2) continue; const dx = b.x - a.x, dz = b.z - a.z; if (dx * dx + dz * dz > 34 || Math.abs(a.y - b.y) > 2.2) continue;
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
