/* Kleine Bauteile aus dem Rechner: Zaunfelder, Hydranten, Verkehrsschilder, Leitkegel, Bretter. */
import * as THREE from 'three';
import { canvas, col, mat4, BOX, SPH, cylG, cvTex } from './util.js';

/* Sammelt Grundformen in EINE Geometrie mit Eckfarben; uv zeigt auf das weisse Feld des Schilderbildes */
export class Bau {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; }
  add(g, m, c, uv) { const k = this.p.length / 3, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m), C = col(c); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(C.r, C.g, C.b); uv ? this.u.push(uv[0] + U.getX(i) * uv[2], uv[1] + U.getY(i) * uv[3]) : this.u.push(.985, .985); } if (g.index) for (let i = 0; i < g.index.count; i++) this.i.push(k + g.index.getX(i)); else for (let i = 0; i < P.count; i++) this.i.push(k + i); return this; }
  box(x, y, z, a, b, c, f, r) { return this.add(BOX, mat4(x, y, z, a, b, c, r), f); }
  cyl(x, y, z, r1, h, f, r2 = r1, seg = 10, rot) { return this.add(cylG(r1, r2, h, seg), mat4(x, y, z, 1, 1, 1, rot), f); }
  ball(x, y, z, a, b, c, f) { return this.add(SPH, mat4(x, y, z, a, b, c), f); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); return g; }
}

/* ---------- Verkehrsschilder: 4x4 Felder. Jede Tafel ist als Form ausgeschnitten (kein durchsichtiges Bild), mit Rueckseite, Rand und Pfosten ---------- */
const q = 256; export const SCHILD = ['stop', 'vor', '30', '50', '70', 'park', 'halt', 'kreis', 'kurve', 'fuss', 'bau', 'strasse', 'rein', 'wild', 'ins', 'weiss'];
const ACHT = r => Array.from({ length: 8 }, (_, k) => { const a = (k + .5) * Math.PI / 4; return [Math.cos(a) * r, Math.sin(a) * r]; }), DREI = r => [[0, -r], [r * .98, r * .74], [-r * .98, r * .74]], VIER = r => [[-r, -r], [r, -r], [r, r], [-r, r]], DREH = P => P.map(([a, b]) => [-a, -b]);
/* Ecken abrunden */
const weich = (P, r, n = 5) => { const o = []; P.forEach((b, k) => { const a = P[(k + P.length - 1) % P.length], c = P[(k + 1) % P.length], z = e => { const l = Math.hypot(e[0] - b[0], e[1] - b[1]); return [b[0] + (e[0] - b[0]) * r / l, b[1] + (e[1] - b[1]) * r / l]; }, u = z(a), v = z(c); for (let i = 0; i <= n; i++) { const t = i / n, w = 1 - t; o.push([w * w * u[0] + 2 * w * t * b[0] + t * t * v[0], w * w * u[1] + 2 * w * t * b[1] + t * t * v[1]]); } }); return o; };
const KREIS = Array.from({ length: 28 }, (_, k) => [Math.cos(k / 28 * 6.28319) * 120, Math.sin(k / 28 * 6.28319) * 120]), WARN = [8, 10, 13], ECK = [5, 9, 11, 14];
const umriss = k => k === 0 ? ACHT(124) : k === 1 ? weich(DREH(DREI(122)), 26) : WARN.includes(k) ? weich(DREI(122), 26) : ECK.includes(k) ? weich(VIER(120), 20) : KREIS;
let sm; export function schildMat() {
  if (sm) return sm; const [c, x] = canvas(q * 4); x.textAlign = 'center'; x.textBaseline = 'middle'; const ROT = '#d3201a', BLAU = '#1259b8', WEISS = '#fbfaf5', SCHW = '#121316';
  const at = (i, grund, f) => { x.save(); x.beginPath(); x.rect(i % 4 * q, (i >> 2) * q, q, q); x.clip(); x.translate(i % 4 * q + q / 2, (i >> 2) * q + q / 2); x.fillStyle = grund; x.fillRect(-128, -128, 256, 256); f(); x.restore(); }, font = s => x.font = `${s}px Anton,Impact,sans-serif`, disc = (r, f) => { x.fillStyle = f; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); }, poly = (P, f) => { x.fillStyle = f; x.beginPath(); P.forEach(([a, b], k) => k ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fill(); }, linien = L => { for (const l of L) { x.beginPath(); x.moveTo(l[0], l[1]); x.lineTo(l[2], l[3]); x.stroke(); } };
  const warn = f => () => { poly(weich(DREI(84), 12).map(([a, b]) => [a, b + 6]), WEISS); x.fillStyle = x.strokeStyle = SCHW; f(); };
  at(0, WEISS, () => { poly(ACHT(114), ROT); x.fillStyle = '#fff'; font(88); x.fillText('STOP', 0, 7); });
  at(1, ROT, () => poly(DREH(weich(DREI(80), 12).map(([a, b]) => [a, b + 6])), WEISS));
  [30, 50, 70].forEach((n, k) => at(2 + k, ROT, () => { disc(90, WEISS); x.fillStyle = SCHW; font(118); x.fillText(n, 0, 9); }));
  at(5, WEISS, () => { x.fillStyle = BLAU; x.fillRect(-108, -108, 216, 216); x.fillStyle = '#fff'; font(178); x.fillText('P', 0, 12); });
  at(6, ROT, () => { disc(94, BLAU); x.rotate(Math.PI / 4); x.fillStyle = ROT; x.fillRect(-98, -14, 196, 28); x.fillRect(-14, -98, 28, 196); });
  at(7, WEISS, () => { disc(112, BLAU); x.strokeStyle = '#fff'; x.lineWidth = 22; for (let k = 0; k < 3; k++) { x.save(); x.rotate(k * 2.094); x.beginPath(); x.arc(0, 0, 62, .35, 1.75); x.stroke(); const X = 62 * Math.cos(.35), Y = 62 * Math.sin(.35); poly([[X - 28, Y + 8], [X + 28, Y + 8], [X + 6, Y - 34]], '#fff'); x.restore(); } });
  at(8, ROT, warn(() => { x.lineWidth = 18; x.lineJoin = 'round'; x.beginPath(); x.moveTo(12, 62); x.lineTo(12, 26); x.lineTo(-14, 2); x.lineTo(-14, -28); x.stroke(); poly([[-34, -26], [6, -26], [-14, -56]], SCHW); }));
  at(9, WEISS, () => { x.fillStyle = BLAU; x.fillRect(-110, -110, 220, 220); poly(DREI(96).map(([a, b]) => [a, b + 10]), WEISS); x.fillStyle = x.strokeStyle = SCHW; x.beginPath(); x.arc(0, -28, 12, 0, 7); x.fill(); x.lineWidth = 12; x.lineCap = 'round'; linien([[0, -12, 0, 24], [0, 24, -18, 60], [0, 24, 18, 60], [0, -4, -21, 14], [0, -4, 21, 14]]); });
  at(10, ROT, warn(() => { x.beginPath(); x.arc(-14, -24, 11, 0, 7); x.fill(); x.lineWidth = 11; x.lineCap = 'round'; linien([[-12, -12, -4, 22], [-4, 22, -24, 56], [-4, 22, 14, 56], [-10, -4, 22, 14], [22, 14, 36, 44]]); poly([[24, 60], [66, 60], [46, 34]], SCHW); }));
  at(11, SCHW, () => { x.fillStyle = '#f7c81a'; x.fillRect(-112, -112, 224, 224); x.fillStyle = SCHW; font(64); x.fillText('HAFEN', 0, -54); x.fillText('ZENTRUM', 0, 62); x.fillRect(-112, -4, 224, 7); });
  at(12, WEISS, () => { disc(113, ROT); x.fillStyle = WEISS; x.fillRect(-86, -22, 172, 44); });
  at(13, ROT, warn(() => { x.beginPath(); x.ellipse(4, 14, 34, 15, -.3, 0, 7); x.fill(); x.lineWidth = 8; linien([[-22, 22, -40, 56], [-14, 26, -20, 58], [26, 16, 40, 48], [18, 20, 12, 54], [30, 2, 44, -24], [44, -24, 36, -46], [44, -24, 56, -42]]); }));
  at(14, WEISS, () => { x.fillStyle = BLAU; x.fillRect(-110, -110, 220, 220); x.fillStyle = '#fff'; font(66); x.fillText('STRAND', 0, -42); x.fillRect(-74, 36, 110, 18); poly([[32, 8], [32, 82], [88, 45]], '#fff'); });
  at(15, '#fff', () => { });
  const t = cvTex(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; sm = new THREE.MeshStandardMaterial({ map: t, vertexColors: true, emissiveMap: t, emissive: '#fff', emissiveIntensity: .12, roughness: .45, metalness: .1, envMapIntensity: .9 });
  /* Nur die Bildseite leuchtet zurueck (Reflexfolie), Pfosten und Rueckseite nicht */
  sm.onBeforeCompile = function (s) { THREE.Material.prototype.onBeforeCompile.call(this, s); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance*=step(.97,vColor.g);').replace('#include <opaque_fragment>', 'outgoingLight=min(outgoingLight,diffuseColor.rgb*1.15+.02);\n#include <opaque_fragment>'); }; sm.customProgramCacheKey = () => 'schild'; return sm;
}
function tafel(b, k, y, s) { const P = umriss(k).map(([u, v]) => [u / 256 * s, -v / 256 * s]), n = P.length, U0 = k % 4 / 4 + .125, V0 = 1 - (k >> 2) / 4 - .125, cf = col('#fff'), cb = col('#8b9296'), cr = col('#c9cdcf'), put = (x, yy, z, nx, ny, nz, c, u, v) => { b.p.push(x, y + yy, z); b.n.push(nx, ny, nz); b.c.push(c.r, c.g, c.b); b.u.push(u, v); return b.p.length / 3 - 1; }; if (P.reduce((a, [x, v], i) => a + x * P[(i + 1) % n][1] - P[(i + 1) % n][0] * v, 0) < 0) P.reverse();
  const za = .062, zb = .040; for (const [z, nz, c] of [[za, 1, cf], [zb, -1, cb]]) { const m = put(0, 0, z, 0, 0, nz, c, nz > 0 ? U0 : .875, nz > 0 ? V0 : .125), R = P.map(([x, v]) => put(x, v, z, 0, 0, nz, c, nz > 0 ? U0 + x / s / 4 : .875, nz > 0 ? V0 + v / s / 4 : .125)); for (let i = 0; i < n; i++) nz > 0 ? b.i.push(m, R[i], R[(i + 1) % n]) : b.i.push(m, R[(i + 1) % n], R[i]); }
  for (let i = 0; i < n; i++) { const A = P[i], B = P[(i + 1) % n], l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, nx = (B[1] - A[1]) / l, ny = (A[0] - B[0]) / l, e = [[A, zb], [B, zb], [B, za], [A, za]].map(([p, z]) => put(p[0], p[1], z, nx, ny, 0, cr, .875, .125)); b.i.push(e[0], e[1], e[2], e[0], e[2], e[3]); } }
function schild(n) { // Rohrpfosten mit 1 oder 2 Tafeln
  const b = new Bau(), L = { 0: [0, 5], 1: [1, 9], 2: [2, 6], 3: [3], 4: [4, 8], 5: [5], 6: [7, 1], 7: [8], 8: [10, 2], 9: [11], 10: [13, 4], 11: [14], 12: [12] }[n], W = [.875, .125, 0, 0], S = L.map(k => ECK.includes(k) ? .76 : WARN.includes(k) || k === 1 ? .94 : .84), oben = 2.15 + (L.length > 1 ? S[1] * .93 : 0); let y = oben + S[0] / 2 * .93;
  b.add(cylG(.038, .038, y + .36, 10), mat4(0, (y + .36) / 2, 0, 1, 1, 1), '#aab0b3', W); b.add(SPH, mat4(0, y + .36, 0, .042, .03, .042), '#5d6366', W); b.add(cylG(.06, .085, .12, 10), mat4(0, .06, 0, 1, 1, 1), '#6e7376', W);
  L.forEach((k, i) => { if (i) y = 2.15 + S[1] / 2 * .93 - .03; tafel(b, k, y, S[i]); for (const e of [-.15, .15]) { b.add(BOX, mat4(0, y + e, .03, .34, .035, .022), '#7b8184', W); b.add(BOX, mat4(0, y + e, -.012, .10, .045, .07), '#6b7174', W); } });
  return b.geo();
}
const F = {
  gitter() { const b = new Bau(); for (const s of [-1, 1]) { b.cyl(s * 1.1, .5, 0, .036, 1.02, '#5b6462', .036, 8); b.ball(s * 1.1, 1.02, 0, .045, .022, .045, '#6a7371'); } for (const y of [.055, .5, 1]) b.box(0, y, 0, 2.2, .022, .04, '#6a7371'); for (let i = 1; i < 9; i++) b.cyl(-1.1 + i * 2.2 / 9, .53, 0, .0105, 1.06, '#7d8683', .0105, 5); return b.geo(); },
  hydrant() { const b = new Bau(), r = '#b8301f', d = '#8f2417', m = '#a9adae'; b.cyl(0, .04, 0, .17, .08, '#5d6162', .17, 14); b.cyl(0, .34, 0, .115, .52, r, .105, 14); b.cyl(0, .13, 0, .145, .05, d, .145, 14); b.cyl(0, .6, 0, .15, .05, d, .15, 14); b.ball(0, .63, 0, .115, .12, .115, r); b.cyl(0, .78, 0, .03, .07, m, .03, 5); for (const s of [-1, 1]) { b.cyl(s * .15, .46, 0, .05, .12, r, .05, 10, [0, 0, Math.PI / 2]); b.cyl(s * .215, .46, 0, .06, .035, m, .06, 6, [0, 0, Math.PI / 2]); } b.cyl(0, .4, .15, .065, .12, r, .065, 10, [Math.PI / 2, 0, 0]); b.cyl(0, .4, .215, .075, .035, m, .075, 6, [Math.PI / 2, 0, 0]); return b.geo(); },
  kegel() { const b = new Bau(); b.box(0, .02, 0, .36, .04, .36, '#23262a'); const Z = [[.04, .14, .13, '#e8521c'], [.17, .13, .108, '#e8521c'], [.27, .108, .088, '#f2efe8'], [.37, .088, .066, '#e8521c'], [.47, .066, .046, '#f2efe8'], [.57, .046, .026, '#e8521c']]; for (const [y, a, c, f] of Z) b.cyl(0, y + .05, 0, a, .1, f, c, 12); return b.geo(); },
  sperre() { const b = new Bau(); for (const s of [-1, 1]) { b.box(s * .85, .5, 0, .06, 1, .06, '#c9c6bc'); b.box(s * .85, .03, 0, .08, .06, .62, '#6b6f70'); } for (let i = 0; i < 9; i++) for (const y of [.86, .5]) b.box(-.88 + i * .22, y, 0, .22, .17, .035, i % 2 ? '#c8261f' : '#f2efe8'); return b.geo(); },
  brett() { return new Bau().box(0, 0, 0, .8, .1, .025, '#a27c4e').geo(); }, latte() { return new Bau().box(0, 0, 0, .6, .07, .05, '#7f5f3a').geo(); }, blech() { return new Bau().box(0, 0, 0, .3, .02, .2, '#8d9396').geo(); }, papier() { return new Bau().box(0, 0, 0, .22, .008, .16, '#e6e2d6').geo(); }, dose() { return new Bau().cyl(0, 0, 0, .033, .12, '#c0392b', .033, 9).geo(); }, beutel() { return new Bau().ball(0, 0, 0, .2, .15, .17, '#2b3036').geo(); }, scherbe() { return new Bau().box(0, 0, 0, .09, .012, .07, '#cfe0e4').geo(); },
};
for (let i = 0; i < 13; i++) F['schild' + i] = () => schild(i);
export const part = k => F[k] ? F[k]() : null;
