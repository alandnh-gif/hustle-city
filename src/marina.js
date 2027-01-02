/* Yachthafen am Strand und Anleger am Hafen: Holzsteg, Schwimmstege, Segelboote, Bootshaus. Modelle aus Blender (marina.py). */
import * as THREE from 'three';
import { G } from './state.js';
import { model } from './models.js';
import { BEACH, LAND } from './layout.js';
import { biegeGeo, hinP } from './biegen.js';
import { DOCK, Boat, BAU } from './sea.js';
import { TYPES, fahrerFigur } from './vehicles.js';
import { humanMat } from './human.js';
import { greif } from './human.js';
import { canvas, hyp, clamp, damp, wrap } from './util.js';
const { sin, cos, PI, abs } = Math, FI = [9, 17, 25], Y = -.85;
/* Holz: Maserung aus der Lage, Richtung steht im Metall-Kanal (8, 16, 24) */
let mM; const holz = () => { if (mM) return mM; mM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: 1, side: THREE.DoubleSide, shadowSide: THREE.BackSide }); mM.onBeforeCompile = function (s) { THREE.Material.prototype.onBeforeCompile.call(this, s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vRm; varying vec3 vLp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRm = uv; vLp = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vRm; varying vec3 vLp;
float mh_(vec2 p) { p = fract(p * vec2(.1031, .1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float mn_(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mh_(i), mh_(i + vec2(1, 0)), f.x), mix(mh_(i + vec2(0, 1)), mh_(i + vec2(1, 1)), f.x), f.y); }`).replace('#include <color_fragment>', `#include <color_fragment>
{ float mr_ = vRm.y * 255.; if (abs(vRm.x - .8) < .006 && mr_ > 6. && mr_ < 27.) { vec2 q = mr_ < 12. ? vec2(vLp.x, vLp.z + vLp.y * .7) : mr_ < 20. ? vec2(vLp.y, vLp.x + vLp.z) : vec2(vLp.z, vLp.x + vLp.y * .7); float e = length(vViewPosition), a = exp(-e * .05), b = exp(-e * .16); float w = mn_(vec2(q.x * .9, q.y * 9.)) * .05; float g = mn_(vec2(q.x * 1.6, (q.y + w) * 46.)), f = mn_(vec2(q.x * 7., q.y * 190.)); diffuseColor.rgb *= 1. + ((g - .5) * .62 * a + (f - .5) * .42 * b); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.33))) * 1.05, .28 * mn_(vec2(q.x * .6, q.y * 3.))); } }`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = max(.05, vRm.x);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = abs(vRm.x - .8) < .006 ? 0. : vRm.y;'); }; mM.customProgramCacheKey = () => 'marina'; return mM; };

/* Lage der Teile: [Ursprung x, z, Drehung 0/PI, Hoehe oben]. Strand: gerade. Hafen: im Plan, wird mitgebogen. */
const B0 = BEACH.z0 + 9, KX = LAND.find(l => l.id === 'hafen').x0, ARME = [[-18, B0 + 47, 0, 0], [-22, B0 + 53, 1, 0], [KX, 92, 1, .15]];
const S = a => a[2] ? -1 : 1, ort = (a, u, v) => [a[0] + S(a) * u, a[1] + S(a) * v];
const SEGEL = [[0, 11.27, -6.2, PI], [0, 22.73, 6.2, 0], [1, 14.73, 6.2, PI], [1, 22.73, -6.2, 0], [2, 11.27, 6.2, 0], [2, 22.73, -6.2, PI]].map(([k, u, v, h]) => { const [x, z] = ort(ARME[k], u, v); return [x, z, v * S(ARME[k]) > 0 ? 0 : PI]; void h; });

/* Waehrend des Bauens: Boden, feste Kerne, Lampen, Boote */
export function marinaPlan(W) {
  const x = -20, N = { cam: false }; W.stege = []; const D = (x0, x1, z0, z1, y0, y1 = y0) => W.decks.push({ x0, x1, z0, z1, y0, y1 }), K = (x0, x1, z0, z1, y = -.06) => W.solid(x0, -6, z0, x1, y - .03, z1, N), R = (x0, z0, x1, z1, y = 0) => W.solid(Math.min(x0, x1) - .06, y - .1, Math.min(z0, z1) - .06, Math.max(x0, x1) + .06, y + 1.06, Math.max(z0, z1) + .06, { cam: false, thin: true });
  // Holzsteg und Kopfplatte
  D(x - 2, x + 2, B0 - 1, B0 + 64.5, 0); D(x - 8, x + 8, B0 + 64.4, B0 + 73.55, 0); K(x - 1.96, x + 1.96, B0 + 5, B0 + 64.5); K(x - 7.9, x + 7.9, B0 + 64.5, B0 + 73.4); W.stege.push([x - 2, x + 2, B0 + 2, B0 + 64.5, 0], [x - 8, x + 8, B0 + 64.4, B0 + 73.5, 0]);
  for (const [a, b] of [[1, 45.4], [48.6, 64.3]]) R(x + 1.9, B0 + a, x + 1.9, B0 + b); for (const [a, b] of [[1, 10.7], [13.3, 51.4], [54.6, 64.3]]) R(x - 1.9, B0 + a, x - 1.9, B0 + b);
  for (const s of [-1, 1]) { R(x + s * 7.9, B0 + 64.7, x + s * 2.1, B0 + 64.7); R(x + s * 7.9, B0 + 64.7, x + s * 7.9, B0 + 73.3); W.solid(x + s * 2.25 - .15, -1, B0 + .25, x + s * 2.25 + .15, 3.4, B0 + .55, N); }
  const px = x + 5.1, pz = B0 + 68.3; for (const a of [-1, 1]) for (const b of [-1, 1]) W.solid(px + a * 2.1 - .12, 0, pz + b * 1.9 - .12, px + a * 2.1 + .12, 2.5, pz + b * 1.9 + .12, N); W.solid(px - 2.5, 2.45, pz - 2.4, px + 2.5, 3.6, pz + 2.4);
  const bank = (bx, bz, q) => { W.solid(bx - (q ? .3 : .8), 0, bz - (q ? .8 : .3), bx + (q ? .3 : .8), .46, bz + (q ? .8 : .3), N); }; bank(px, pz - 1.45, 0); bank(px - 1.5, pz + .15, 1); bank(px + 1.5, pz + .15, 1); bank(x - 4.4, B0 + 66, 0);
  for (const [a, b, c, d, h] of [[-7.6, 65.6, -6.8, 66.8, .55], [-6.8, 65.1, -5.8, 65.7, .55], [-7.7, 67.8, -7.05, 69.1, .9], [-7.5, 70, -6.7, 71.3, .8], [-5.75, 71.7, -5.45, 72.1, 1.5]]) W.solid(x + a, 0, B0 + b, x + c, h, B0 + d, N);
  // Bootshaus
  const hx = x - 6, hz = B0 + 12; D(hx - 4.6, hx + 4.05, hz - 3.3, hz + 3.3, 0); K(hx - 4.5, hx + 3.9, hz - 3.2, hz + 3.2); const w = (a, b, c, d, y = 2.75, o) => W.solid(hx + a, 0, hz + b, hx + c, y, hz + d, o); w(-4.3, -2.7, 1.7, -2.5); w(-4.3, 2.5, 1.7, 2.7); w(-4.3, -2.6, -4.1, 2.6); w(1.5, -2.6, 1.72, -1.36); w(1.5, 1.36, 1.72, 2.6); W.solid(hx + 1.5, 2.25, hz - 1.4, hx + 1.72, 2.8, hz + 1.4); W.solid(hx - 4.7, 2.75, hz - 3, hx + 2.6, 3.5, hz + 3); w(-4.2, -2.55, -.9, -1.9, .9, N); w(-4, 1.6, -1.4, 2.45, .9, N); w(-2.6, -3.5, .6, -2.75, 1.9, N); w(-4.5, -3.26, -2.7, -3.14, 1, N); w(-4.56, -3.2, -4.44, 3.2, 1, N);
  for (const s of [-1, 1]) w(1.75, s * 1.4 - (s < 0 ? .5 : -.0), 2.95, s * 1.4 + (s > 0 ? .5 : 0), 2.1, N);
  // Schwimmstege
  ARME.forEach((a, k) => { const s = S(a), q = (u0, u1, v0, v1) => [Math.min(a[0] + s * u0, a[0] + s * u1), Math.max(a[0] + s * u0, a[0] + s * u1), Math.min(a[1] + s * v0, a[1] + s * v1), Math.max(a[1] + s * v0, a[1] + s * v1)], e = q(-.1, 5.55, -.72, .72);
    s > 0 ? D(...e, a[3], Y) : D(...e, Y, a[3]); for (const v of [-.72, .72]) { const r = q(.1, 5.4, v - .05, v + .05); for (let i = 0; i < 4; i++) { const u0 = .1 + i * 1.32, c = q(u0, u0 + 1.32, v - .05, v + .05), y = a[3] + (Y - a[3]) * (u0 + .66) / 5.5; W.solid(c[0], y - .5, c[2], c[1], y + .95, c[3], { cam: false, thin: true }); } void r; }
    const P = (...b) => { const r = q(...b); D(...r, Y); K(r[0] + .04, r[1] - .04, r[2] + .04, r[3] - .04, Y - .05); W.stege.push([...r, Y]); }; P(5.45, 26.05, -1.22, 1.22); for (const u of FI) { P(u - .57, u + .57, 1.1, 7.95); P(u - .57, u + .57, -7.95, -1.1); for (const v of [-8.12, 8.12]) { const r = q(u - .16, u + .16, v - .16, v + .16); W.solid(r[0], -6, r[2], r[1], 1.2, r[3], N); } }
    for (const [u, v, r, h] of [[10.9, .86, .5, .55], [19.9, -.86, .5, .55], [13, -1.0, .1, 1.3]]) { const c = q(u - r, u + r, v - .25, v + .25); W.solid(c[0], Y, c[2], c[1], Y + h, c[3], N); }
    for (const [u, v, d] of [[7.9, -1, 1], [15.2, 1, -1], [23.2, -1, 1]]) { const [lx, lz] = ort(a, u, v + d * .42); kugel(W, lx, Y + 2.24, lz, u === 15.2 ? 9 : 0); }
    for (const u of FI) for (const v of [-.98, .98]) { const [lx, lz] = ort(a, u + (u < 20 ? .36 : -.36), v); W.s(lx, Y + 1.075, lz, .085, .035, .085, '#bfe6ff', 'neon'); } void k; });
  for (const [u, v, d, l] of [[-1.78, 7.6, 1, 8], [1.78, 27.4, -1, 0], [-1.78, 40.6, 1, 8], [-7.7, 69, 1, 8], [7.7, 72.6, -1, 0]]) kugel(W, x + u + d * .42, 2.44, B0 + v, l); kugel(W, hx + 3.18, 2.44, hz - 2.9, 7);
  for (const b of [-1, 1]) for (let i = 1; i < 12; i++) { const t = i / 12; W.s(px - 2.4 + 4.8 * t, 2.40 - .48 * t * (1 - t), pz + b * 2.3, .045, .06, .045, ['#ffd9a0', '#ff9ac4', '#8af0e8'][i % 3], 'neon'); } W.lights.push([px, 2.2, pz, '#ffcf98', 7]);
  for (const [sx, sz, h] of SEGEL) DOCK.push(['segel', sx, sz, h]);
  W.pois.push({ k: 'watch', x: x - 1.2, z: B0 + 72.6, h: 0 }); W.icons.push(['B', x, B0 + 51, '#7ad0ff'], ['B', KX - 14, 92, '#7ad0ff']);
  const L = (t, k, u, v, h = 0) => DOCK.push([t, ...ort(ARME[k], u, v), h]);
  L('boot', 0, 18.75, 4.9); L('ruder', 0, 15.2, -3.6, PI); L('boot', 1, 10.9, -4.9); L('boot', 1, 18.9, -4.9); DOCK.push(['yacht', x, B0 + 76.4, PI / 2]); L('boot', 2, 15.1, 4.9, PI); L('boot', 2, 18.9, -4.9); L('ruder', 2, 11, -3.6); L('ruder', 2, 19, 3.6, PI);
}
function kugel(W, x, y, z, l) { W.s(x, y - .09, z, .09, .09, .09, '#ffe2ae', 'neon'); if (l) W.lights.push([x, y - .1, z, '#ffd9a0', l]); }
/* frei von Liegen, Schirmen und Schwimmern */
export const imHafen = (x, z) => x > -52 && x < 11 && z > B0 - 4;

/* ---------- Segelboote ---------- */
Object.assign(TYPES, { segel: { h: 2.4, l: 4.4, w: 1.36, wb: 3, wr: .3, cab: { h: 2 }, power: 1.9, max: 9.5, grip: 2.2, mass: 5, name: 'Segelboot', turn: .62, seat: [0, 1.06, -3.46], hund: [-.86, 1.06, -2.1], boden: .92, need: 1.1 } });
const TUCH = [['#0c8a8f', '#12284f'], ['#d8331f', '#1b1f28'], ['#f0a21a', '#0d6b74'], ['#7a2f8f', '#e0457b'], ['#1f63c8', '#f0a21a'], ['#1e9a55', '#12284f']], gC = new Map(), _c = new THREE.Color(), V = new THREE.Vector3(); let sN = 0;
function tuch(k, f) { const id = k + f; if (gC.has(id)) return gC.get(id); const g = model(k).clone(), c = g.attributes.color, n = c.count, a = new Float32Array(n * 3), A = new THREE.Color(TUCH[f][0]), B = new THREE.Color(TUCH[f][1]); for (let i = 0; i < n; i++) { const r = c.getX(i), y = c.getY(i), b = c.getZ(i); _c.setRGB(r, y, b); if (b > r * 2.4 && b > .1) _c.copy(y > b * .6 ? A : B); _c.toArray(a, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); gC.set(id, g); return g; }
export class Segler extends Boat {
  constructor(x, z, h, f) { super('segel', x, z, h, { farbe: f ?? sN++ % TUCH.length }); this.f = Math.random() * 9; }
  look() { super.look(); const m = holz(), T = (g, p) => { const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; q.layers.enable(1); p.add(q); return q; }; T(model('m_segel'), this.tilt); this.gs = new THREE.Group(); this.fk = new THREE.Group(); this.gs.position.z = this.fk.position.z = .55; this.tilt.add(this.gs, this.fk); T(tuch('m_gross', this.o.farbe), this.gs); T(tuch('m_fock', this.o.farbe), this.fk); }
  remove() { super.remove(); }
  view(dt) {
    const P = G.player, mein = P.car === this; if (this.reise && !mein) this.segle(dt);
    /* Wind dreht langsam; das Segel geht auf die andere Seite, wenn er es tut */
    const w = .9 + sin(G.t * .013) * .5, r = wrap(w - this.h), s = sin(r) > 0 ? 1 : -1; this.se = damp(this.se ?? s, s, 2.2, dt); const voll = clamp(abs(this.vf || 0) / 6, mein || this.reise ? .45 : .22, 1), fl = sin(G.t * 2.3 + this.f) * .05 * (1.3 - voll), au = (mein || this.reise ? .32 : .16) + .5 * clamp(cos(r), 0, 1) * (mein || this.reise ? 1 : .3);
    super.view(dt); this.neig = damp(this.neig || 0, (mein || this.reise ? .05 + voll * .16 * abs(sin(r)) : .015) * this.se * -1 + sin(G.t * .7 + this.f) * .015, 1.6, dt); this.tilt.rotation.z += this.neig;
    const k = this.se * (.55 + voll * .6) + fl; this.gs.scale.x = abs(k) < .08 ? .08 : k; this.gs.rotation.y = -this.se * au + fl * .3; this.fk.scale.x = (abs(this.se) < .1 ? .1 : this.se) * (.75 + voll * .3 + fl);
    if (this.reise && !mein && !this.sk) { const g = hyp(this.x - G.camera.position.x, this.z - G.camera.position.z) < 130 && fahrerFigur(this.o.farbe + 2); if (g) { this.sk = new THREE.Mesh(g, humanMat); this.sk.position.set(0, this.d.seat[1] + .10, this.d.seat[2] + .02); this.sk.layers.enable(1); this.tilt.add(this.sk); } } if (mein && this.sk) { this.sk.removeFromParent(); this.sk = null; this.reise = 0; }
    if (mein) { const h = P.h, L = -(this.steerIn || 0) * .55; this.g.updateMatrixWorld(true); this.tilt.localToWorld(V.set(0, this.d.seat[1] + .10 - h.bones[0].position.y * .95, this.d.seat[2] + .06)); h.mesh.position.copy(V); this.tilt.getWorldQuaternion(h.mesh.quaternion); h.bones[1].rotation.x = .26; h.bones[3].rotation.x = -.18; for (const [o, u, q] of [[8, 9, 1], [11, 12, -1]]) { h.bones[o].rotation.set(-1.35, 0, q * .36); h.bones[u].rotation.set(1.25, 0, -q * .12); } h.mesh.updateMatrixWorld(true); for (const q of [1, -1]) { const a = (q > 0 ? .35 : PI - .35) + L; this.tilt.localToWorld(V.set(cos(a) * .40, 1.56 + sin(a) * .40, -2.92)); greif(h, q, V, 1, [q * 1.1, -.5, -.3]); } h.a.gripR = 1; }
  }
  /* Ausflugsboote ziehen draussen ihre Runden */
  segle(dt) { this.parked = false; const Z = this.z > 590 ? 3 : this.z < 440 ? .15 : null; let t = null; if (this.x > 170) t = -1.5; else if (this.x < -230) t = 1.5; if (Z === 3) t = this.x > 0 ? -2.5 : 2.5; if (Z === .15) t = this.x > 0 ? -.5 : .5; if (t !== null && !this.zi) { this.zi = t; } if (this.zi !== undefined) { const q = wrap(this.zi - this.h); this.h = wrap(this.h + clamp(q, -.16, .16) * dt); if (abs(q) < .08) this.zi = undefined; } const v = 3.4; this.vf = v; this.x += sin(this.h) * v * dt; this.z += cos(this.h) * v * dt; this.fahr = v; }
}
BAU.segel = (x, z, h) => new Segler(x, z, h);
export class Marina {
  constructor() {
    if (!model('m_steg')) return; G.marina = this; this.L = []; this.S = []; const m = holz(), T = (g, x, y, z, h, s = true) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.rotation.y = h; q.castShadow = s; q.receiveShadow = true; q.layers.enable(1); G.scene.add(q); this.L.push([q, x, z]); return q; };
    T(model('m_steg'), -20, 0, B0, 0); T(model('m_haus'), -26, 0, B0 + 12, 0); for (const a of ARME.slice(0, 2)) T(model('m_arm'), a[0], 0, a[1], a[2] * PI);
    { const a = ARME[2], g = model('m_arm').clone(), p = g.attributes.position, f = new Float32Array(p.count * 3), sc = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { sc.fromBufferAttribute(p, i); const u = sc.x; f[i * 3] = a[0] - u; f[i * 3 + 1] = sc.y + (u < 5.5 ? a[3] * (1 - Math.max(0, u) / 5.5) : 0); f[i * 3 + 2] = a[1] - sc.z; } g.setAttribute('position', new THREE.BufferAttribute(f, 3)); const n = g.attributes.normal.clone(); for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), n.getY(i), -n.getZ(i)); g.setAttribute('normal', n); biegeGeo(g); const q = T(g, 0, 0, 0, 0); this.L[this.L.length - 1] = [q, a[0] - 13, a[1]]; }
    for (const [x, z, h, f] of [[-60, 455, 1.4, 1], [90, 520, -1.7, 3], [-170, 560, 1.2, 4]]) { const b = new Segler(x, z, h, f); b.reise = 3.4; b.parked = false; this.S.push(b); }
    /* Schild ueber dem Eingang */
    const [c, x] = canvas(1024, 128); x.fillStyle = '#0e3a46'; x.fillRect(0, 0, 1024, 128); x.fillStyle = '#f3ead2'; x.font = '700 92px "Barlow Condensed", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.letterSpacing = '14px'; x.fillText('YACHTHAFEN', 519, 70); const k = document.createElement('canvas'); k.width = 1024; k.height = 128; k.getContext('2d').drawImage(c, 0, 0); const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; for (const s of [-1, 1]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(4.0, .5), new THREE.MeshStandardMaterial({ map: t, roughness: .6 })); q.position.set(-20, 3.01, B0 + .4 + s * .046); q.rotation.y = s < 0 ? PI : 0; G.scene.add(q); }
  }
  view() { const c = G.camera.position; for (const [q, x, z] of this.L) { const d = hyp(c.x - x, c.z - z); q.visible = d < 520 + abs(c.y) * 2; } }
}
