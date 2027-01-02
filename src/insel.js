/* Kroneninsel: nur Villen und teure Autos. Die meisten sind abgeschlossen, und ueberall haengen Videokameras. */
import * as THREE from 'three';
import { G } from './state.js';
import { edges, westH, along, nearSample, project, INSEL, RING3, natural } from './net.js';
import { PLACES } from './world.js';
import { model, propMat } from './models.js';
import { HOUSE, strauch, bench } from './west.js';
import { clamp, hyp, rnd, pick, wrap, canvas, cvTex } from './util.js';
const { PI, sin, cos, abs, floor } = Math, UP = [0, 1, 0];
export const KAM = [], PLATZ = []; // Kameras und Stellplaetze
const LUXUS = ['super', 'hyper', 'gt', 'neun', 'lux', 'lang', 'gran', 'rosuv', 'super', 'coupe', 'sport', 'volt'], LACK = ['#101215', '#e9edef', '#c9ccd0', '#7a0f1c', '#12305c', '#e8b51c', '#0f5a4a', '#d8571c', '#4a1f6a', '#2b2f36', '#b9c2c9', '#1f7fb8'];
const GAR = { villa0: -8.4, villa1: 6.5, villa2: -7.8, villa3: 4.2, villa4: 7.2 };
const frei = (x, z, d) => { const q = nearSample(x, z, 26); return !q || abs(project(q, x, z).lat) > q.e.hw + (q.e.walk || 0) + d; };

/* Verkehrsinsel mit goldener Krone */
export function krone(W, c, y, R) {
  W.s(c.x, y - .6, c.z, R * .8, 1.5, R * .8, '#7f9a52', 'grass'); W.c(c.x, y + 1.3, c.z, 2.9, 1.3, '#d9d5cb', null, 28, 2.6, 'concrete'); W.c(c.x, y + 2.05, c.z, 2.2, .3, '#c5beb0', null, 28, 2.2, 'concrete');
  const Y = y + 2.2, r = 1.75, g = '#f0b52e', g2 = '#ffd873', n = 32; for (let i = 0; i < n; i++) { const a = i / n * PI * 2, w = r * PI * 2 / n + .04; W.p(c.x + sin(a) * r, Y + .45, c.z + cos(a) * r, w, .9, .14, g, [0, a, 0], 'metal'); for (const h of [.06, .86]) W.p(c.x + sin(a) * (r + .03), Y + h, c.z + cos(a) * (r + .03), w, .14, .22, g2, [0, a, 0], 'metal'); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2, X = c.x + sin(a) * (r + .16), Z = c.z + cos(a) * (r + .16); for (let k = 0; k < 5; k++) { const h = 1.5 * (1 - k / 5); W.p(X, Y + .9 + k * .3, Z, .78 * (1 - k / 5.4), .32, .13, g, [0, a, 0], 'metal'); void h; } W.s(X, Y + 2.5, Z, .2, .2, .2, g2, 'metal'); W.s(c.x + sin(a) * (r + .12), Y + .46, c.z + cos(a) * (r + .12), .17, .17, .1, i % 2 ? '#ff2e6a' : '#1fe0d0', 'neon'); }
  W.solid(c.x - 2.2, y - 1, c.z - 2.2, c.x + 2.2, y + 4.5, c.z + 2.2); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2 + .3; W.mod.add('palme' + i % 3, c.x + sin(a) * (R - 2.6), y - .1, c.z + cos(a) * (R - 2.6), a, .8); } W.lights.push([c.x, y + 5.4, c.z, '#ffd98a', 15]); PLACES.insel = { x: c.x - 26, z: c.z + 2, y };
}

/* eine Kamera am Mast: blickt nach h und schwenkt */
function kamera(W, x, z, h, y = westH(x, z)) { W.mod.add('kamera', x, y, z, h); W.solid(x - .12, y - 1, z - .12, x + .12, y + 4.3, z + .12, { cam: false }); KAM.push({ x: x + sin(h) * .58, z: z + cos(h) * .58, y: y + 4.14, h, a: h, ph: KAM.length * 1.7, R: 36 }); }

/* wird beim Bau der Haeuser aufgerufen, bevor das Gelaende entsteht */
export function inselHaeuser(W, r, row) {
  const A = ['villa2', 'villa3', 'villa4', 'villa2', 'villa0', 'villa3', 'villa1', 'villa4'], list = o => s => A[(floor(s / 31) + o) % A.length], V = [];
  for (const e of edges.filter(e => e.name === 'Kronenallee')) for (const sd of [1, -1]) V.push(...row(W, r, e.name, sd, 24, e.len - 18, list(sd > 0 ? e.id : e.id + 3), 10, 9, 9).filter(h => !V.includes(h)));
  V.push(...row(W, r, 'Perlenweg', 1, 26, 210, list(2), 10, 10, 8), ...row(W, r, 'Perlenweg', -1, 26, 210, list(5), 10, 10, 8));
  V.forEach((h, i) => { const u = GAR[h.k] ?? 0, P = (a, b) => [h.x + cos(h.a) * a + sin(h.a) * b, h.z - sin(h.a) * a + cos(h.a) * b], v0 = h.d / 2 - .5, L = 10.5; // Einfahrt
    const [x, z] = P(u, v0 + L / 2); h.auf = [x, z, L]; const [cx, cz] = P(u, v0 + 5.6); PLATZ.push({ x: cx, z: cz, h: i % 3 ? h.a : h.a + PI, zu: i % 5 !== 2 }); if (i % 2) { const [dx, dz] = P(u + (u > 0 ? -3.2 : 3.2), v0 + 5.9); PLATZ.push({ x: dx, z: dz, h: h.a, zu: i % 7 !== 1 }); }
    { const s = (u > 0) !== (i % 3 === 2) ? -1 : 1, [kx, kz] = P(s * h.w * .42, v0 + 8.6); h.kam = [kx, kz, h.a + s * -.7 + PI]; } });
  return W.inselV = V;
}
/* Einfahrten, Palmen, Park, Kameras: wenn das Gelaende fertig ist */
export function inselLand(W, r) {
  const V = W.inselV, hh = (x, z, d) => W.hs.some(h => hyp(h[0] - x, h[1] - z) < h[2] * .62 + d);
  for (const h of V) { const u = GAR[h.k] ?? 0, L = h.auf[2], w = 7.4, off = u > 0 ? -1.6 : 1.6, P = (a, b) => [h.x + cos(h.a) * a + sin(h.a) * b, h.z - sin(h.a) * a + cos(h.a) * b], v0 = h.d / 2 - .5; // Einfahrt folgt dem Boden
    const n = 6; for (let i = 0; i < n; i++) { const q = (a, b) => { const [x, z] = P(u + off + a * w / 2, v0 + b * L / n); return [x, westH(x, z) + .07, z]; }; W.B.quad('paving', q(-1, i), q(-1, i + 1), q(1, i + 1), q(1, i), UP, [0, i, 0, i + 1, 3, i + 1, 3, i], '#cfc8ba'); }
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const [x, z] = P(u + off + s * (w / 2 + .7), v0 + .8 + i * 1.6); if (frei(x, z, .6) && abs(u + off + s * (w / 2 + .7)) < h.w / 2 + 2) strauch(W, r, x, westH(x, z), z, .75); }
    for (const s of [-1, 1]) { const [x, z] = P(s * (h.w / 2 + 1.5), v0 + 7.6); if (frei(x, z, 1)) W.mod.add('palme' + r.i(0, 2), x, westH(x, z) - .1, z, r() * 6, r.r(.9, 1.15)); }
    if (h.kam) kamera(W, ...h.kam); W.doors.push((() => { const [x, z] = P(h.k === 'villa2' ? -1.4 : h.k === 'villa3' ? -.3 : h.k === 'villa0' ? -3.6 : 0, h.d / 2 + .6); return { x, z, y: h.y + .2, h: h.a }; })()); W.lights.push([...(([x, z]) => [x, h.y + 3.2, z])(P(u, v0 + 1.4)), '#ffe2b8', 9]); }
  /* Kameras an der Allee und am Kreisel */
  for (const e of edges) if (e.kind === 'allee') for (let s = 30, i = 0; s < e.len - 16; s += 40, i++) { const d = i % 2 ? 1 : -1, [x, z, tx, tz] = along(e, d, s, e.hw + 2.2); kamera(W, x, z, Math.atan2(tz, -tx) + .55); }
  for (const a of [.8, 3.9]) { const x = RING3.x + sin(a) * 24, z = RING3.z + cos(a) * 24; if (frei(x, z, .6)) kamera(W, x, z, a + PI); }
  for (const e of edges) if (e.kind === 'allee') for (let s = 10; s < e.len - 6; s += 15) for (const d of [1, -1]) { const [x, z] = along(e, d, s, e.hw + 3.9); if (frei(x, z, .7) && !KAM.some(k => hyp(k.x - x, k.z - z) < 3) && !V.some(h => hyp(h.auf[0] - x, h.auf[1] - z) < 6.5)) W.mod.add('palme' + r.i(0, 2), x, westH(x, z) - .1, z, r() * 6, r.r(1, 1.25)); }
  { const e = edges.find(e => e.name === 'Kronenallee'), [x, z, tx, tz, y] = along(e, 1, 9, e.hw + 1.6); for (const k of [-1, 1]) W.c(x, y + 1.3, z + k * .01, .055, 2.9, '#8a9092', null, 10); W.wsign(x, y + 2.3, z, Math.atan2(-tx, -tz), 'VIDEOÜBERWACHT', 2.6, .1); }
  /* Park auf dem Huegel: Wiese, Baeume, Pavillon mit Meerblick */
  const X = -765, Z = 888, y = westH(X, Z); W.c(X, y + .1, Z, 6.4, .5, '#d9d3c6', null, 32, 6.4, 'concrete'); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; W.c(X + sin(a) * 5.4, y + 2, Z + cos(a) * 5.4, .2, 3.5, '#f0ece2', null, 14, .24, 'concrete'); W.solid(X + sin(a) * 5.4 - .22, y, Z + cos(a) * 5.4 - .22, X + sin(a) * 5.4 + .22, y + 3.8, Z + cos(a) * 5.4 + .22, { cam: false }); } W.c(X, y + 3.9, Z, 6.2, .35, '#f0ece2', null, 32, 6.2, 'concrete'); W.c(X, y + 4.9, Z, 6.5, 1.7, '#3d6f78', null, 32, .3, 'concrete'); W.s(X, y + 6, Z, .35, .5, .35, '#f0b52e', 'metal'); W.lights.push([X, y + 3.3, Z, '#ffe2b8', 16]); for (const a of [.4, 1.97, 3.54, 5.11]) bench(W, X + sin(a) * 3.6, Z + cos(a) * 3.6, y + .35, a); PLACES.pavillon = { x: X, z: Z + 7.5, y };
  W.ramp?.(X, Z); let n = 0; for (let i = 0; i < 900 && n < 90; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 168, x = INSEL.x + sin(a) * d, z = INSEL.z + cos(a) * d, h = westH(x, z); if (h < 1.6 || !frei(x, z, 2.5) || hh(x, z, 2.5) || hyp(x - X, z - Z) < 10 || V.some(h => hyp(h.auf[0] - x, h.auf[1] - z) < 9)) continue; n++; r() < .42 ? W.tree(x, z, r.r(.8, 1.25), h - .1) : r() < .5 ? W.mod.add('palme' + r.i(0, 2), x, h - .1, z, r() * 6, r.r(.9, 1.3)) : strauch(W, r, x, h, z, 1.3); }
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.28 + r() * .1, q = INSEL.r - 12 - r() * 8, x = INSEL.x + sin(a) * q, z = INSEL.z + cos(a) * q, h = westH(x, z); if (h < .25 || h > 1.5) continue; if (i % 2) W.mod.add('liege', x, h - .02, z, a + PI); else { W.mod.add('schirm', x, h - .05, z, a); W.mod.add('liege', x + cos(a) * 1.3, h - .02, z - sin(a) * 1.3, a); } }
}
void natural;

/* ---------- im Spiel ---------- */
/* Stellplaetze mit Luxusautos: traffic.js stellt sie hin und sorgt fuer Nachschub */
export const luxus = (p = pick) => [p(LUXUS), p(LACK)];
let koepfe = null, rot = null, kegel = null; const M = new THREE.Matrix4(), E = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion(), V3 = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), NUL = new THREE.Vector3();
export function kamerasBauen() {
  koepfe = new THREE.InstancedMesh(model('kamkopf'), propMat, KAM.length); koepfe.frustumCulled = false; koepfe.castShadow = true; rot = new THREE.InstancedMesh(new THREE.SphereGeometry(.03, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, .15, .1) }), KAM.length); rot.frustumCulled = false; G.scene.add(koepfe, rot);
  /* sichtbarer Blickbereich am Boden, damit man die Kameras lesen kann */
  const [c, x] = canvas(128), g = x.createRadialGradient(64, 128, 0, 64, 128, 128); g.addColorStop(0, 'rgba(255,70,60,.55)'); g.addColorStop(.75, 'rgba(255,70,60,.14)'); g.addColorStop(1, 'rgba(255,70,60,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(64, 128); x.lineTo(0, 0); x.lineTo(128, 0); x.fill(); kegel = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2).rotateY(PI).translate(0, 0, .5), new THREE.MeshBasicMaterial({ map: cvTex(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, blending: THREE.AdditiveBlending }), 6); kegel.frustumCulled = false; kegel.renderOrder = 2; G.scene.add(kegel); kameraTick(0);
}
const R0 = 30, OFF = .62; // Reichweite und halber Blickwinkel
export function kameraTick(dt) {
  if (!koepfe) return; const P = G.player, nah = !P || hyp(P.x - INSEL.x, P.z - INSEL.z) < 330; koepfe.visible = rot.visible = kegel.visible = nah && !G.room; if (!nah) return;
  const L = []; KAM.forEach((k, i) => { const t = k.seh > G.t ? Math.atan2(P.x - k.x, P.z - k.z) : k.h + sin(G.t * .42 + k.ph) * .75; k.a += clamp(wrap(t - k.a), -1.6 * dt, 1.6 * dt); if (!dt) k.a = t; E.set(.24, k.a, 0); M.compose(V3.set(k.x, k.y, k.z), Q.setFromEuler(E), ONE); koepfe.setMatrixAt(i, M); const an = !k.tot && (k.seh > G.t ? floor(G.t * 8) % 2 : floor(G.t * 1.2 + i) % 2); rot.setMatrixAt(i, M.compose(V3.set(k.x + sin(k.a) * .3 + cos(k.a) * .06, k.y - .24, k.z + cos(k.a) * .3 - sin(k.a) * .06), Q, an ? ONE : NUL)); const d = P ? hyp(P.x - k.x, P.z - k.z) : 99; if (d < 60) L.push([d, k]); });
  koepfe.instanceMatrix.needsUpdate = rot.instanceMatrix.needsUpdate = true; L.sort((a, b) => a[0] - b[0]); for (let i = 0; i < 6; i++) { const k = L[i]?.[1]; if (!k || P.car && !P.car.geklaut) { kegel.setMatrixAt(i, M.makeScale(0, 0, 0)); continue; } E.set(0, k.a, 0); kegel.setMatrixAt(i, M.compose(V3.set(k.x, westH(k.x, k.z) + .2, k.z), Q.setFromEuler(E), new THREE.Vector3(R0 * .8, 1, R0 * .72))); } kegel.instanceMatrix.needsUpdate = true;
  /* ein geklautes Auto der Insel faellt den Kameras auch beim Wegfahren auf */
  const c = P?.car; if (c?.insel && c.geklaut && !c.own && !G.wanted.seen && (this_t -= dt) < 0) { this_t = .6; const k = siehtKamera(c.x, c.z, c.y + 1); if (k && !(G.t - (c.gemeldet || -99) < 40)) { c.gemeldet = G.t; melden(k, 'carjack', c.x, c.z); } }
}
let this_t = 1;
/* Kamera, die diesen Punkt gerade im Bild hat */
export function siehtKamera(x, z, y = westH(x, z) + 1.2) { let b = null, bd = R0; for (const k of KAM) { if (k.tot) continue; const d = hyp(x - k.x, z - k.z); if (d > bd || d > 3 && abs(wrap(Math.atan2(x - k.x, z - k.z) - k.a)) > OFF || !G.world.sees(k.x, k.y, k.z, x, y, z)) continue; bd = d; b = k; } return b; }
export function melden(k, art, x, z) { k.seh = G.t + 7; G.audio.play('msg'); G.ui.toast('Eine Kamera hat dich beim Klauen gefilmt. Die Police kommt!', 'bad'); const d = G.wanted.desc(); G.later(1.2, () => G.wanted.report(art, d, x, z)); }
/* Abgeschlossenes Auto: Alarm heult, Lichter blinken */
export function alarm(c) { const P = G.player; if (c.alarmT > G.t) { G.audio.play('no'); return; } c.alarmT = G.t + 9; G.audio.play('no'); G.ui.toast(pick(['Abgeschlossen. Die Alarmanlage geht los!', 'Keine Chance, dieses Auto lässt sich nicht knacken', 'Wegfahrsperre und Alarm. Such dir ein anderes'])); const k = siehtKamera(P.x, P.z); if (k) melden(k, 'theft', P.x, P.z); for (let i = 0; i < 9; i++) G.later(i, () => { if (!c.dead && hyp(c.x - G.player.x, c.z - G.player.z) < 90) { G.audio.play('alarm', clamp(1 - hyp(c.x - G.player.x, c.z - G.player.z) / 80, 0, 1)); } }); for (const n of G.peds) if (!n.fixed && n.D < 26 && Math.random() < .5) n.setCall?.('theft', G.wanted.desc()); }
/* Blitzer auf der Inselautobahn: misst dein Hoechsttempo */
let top = 0, aufB = false; export function tempoTick() { const P = G.player, c = P?.car; if (!c || c.boat || c.flug) { top = 0; aufB = false; return; } const q = (P.x > 300 && P.z > 129 || P.z > 425) && nearSample(P.x, P.z, 11), an = !!q && q.e.name === 'Inselautobahn'; if (an) { top = Math.max(top, abs(c.vf) * 3.6); aufB = true; } else if (aufB) { aufB = false; if (top > 120) { const alt = P.rekord || 0, neu = top > alt + .5; if (neu) P.rekord = top; G.ui.toast(`Inselautobahn: Höchsttempo ${Math.round(top)} km/h${neu ? ' – neuer Rekord!' : `, Rekord ${Math.round(alt)} km/h`}`, 'good'); if (neu) G.audio.play('quest'); } top = 0; } }
void rnd; void HOUSE;
