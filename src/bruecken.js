/* Bruecken: rote Haengebruecken, blauer Bogen und weisse Schraegseilbruecke. Alles rein zum Anschauen, Kollision steht dabei. */
import * as THREE from 'three';
import { BOX, cylG, hyp } from './util.js';
import { westH } from './net.js';
const { PI, sin, cos, abs, max, min, round } = Math, UP = new THREE.Vector3(0, 1, 0);
/* Stab von a nach b: rund (r, seg) oder eckig ([breit, hoch]) */
function stab(W, a, b, r, c, seg = 6, m = 'stahl') {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length(); if (L < .01) return; const M = A.clone().add(B).multiplyScalar(.5), q = new THREE.Quaternion(), mx = new THREE.Matrix4();
  if (Array.isArray(r)) { q.setFromRotationMatrix(new THREE.Matrix4().lookAt(B, A, abs(d.y) / L > .97 ? new THREE.Vector3(1, 0, 0) : UP)); mx.compose(M, q, new THREE.Vector3(r[0], r[1], L)); W.B.geo(m, BOX, mx, c, M.x, M.z); }
  else { q.setFromUnitVectors(UP, d.divideScalar(L)); mx.compose(M, q, new THREE.Vector3(r, L, r)); W.B.geo(m, cylG(1, 1, 1, seg), mx, c, M.x, M.z); }
}
const ROT = '#a83e2c', ROT2 = '#8c3224', BETON = '#a9a398', LICHT = '#ffd9a0';

/* Gelaender mit Holm, Zwischenstaeben und Pfosten; laeuft ueber eine Liste von Punkten */
function gelaender(W, P, c, h = 1.1) {
  for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], y = (q, d) => [q[0], q[1] + d, q[2]]; stab(W, y(a, h), y(b, h), .05, c, 6); for (const d of [.34, .6, .86]) stab(W, y(a, d * h / 1.1), y(b, d * h / 1.1), .022, c, 4, 'prop'); stab(W, y(a, 0), y(a, h), [.09, .09], c); }
}
/* ---------- Haengebruecke ---------- a=1: laeuft entlang z */
function haenge(W, a, cc, f, t, o = {}) {
  const L = t - f, V = (u, y, s) => a ? [cc + s, y, f + u] : [f + u, y, cc + s], T0 = o.t0 ?? L * .2, T1 = o.t1 ?? L * .8, H = o.h ?? 27, E = 7.95, mid = (T0 + T1) / 2, half = (T1 - T0) / 2;
  const kY = u => u < T0 ? 1.5 + (H - 1.5) * (u / T0) ** 1.35 : u > T1 ? 1.5 + (H - 1.5) * ((L - u) / (L - T1)) ** 1.35 : 3.3 + (H - 3.3) * ((u - mid) / half) ** 2;
  // Fahrbahntraeger: Hauptwand mit Steifen, Quertraeger darunter
  const wand = (u0, u1, y0, y1, s, d, c, m = 'stahl') => { const w = u1 - u0, p = V((u0 + u1) / 2, (y0 + y1) / 2, s); W.p(p[0], p[1], p[2], a ? d : w, y1 - y0, a ? w : d, c, null, m); };
  wand(0, L, -1.5, -.06, 0, 15.1, '#8f8a7f', 'concrete');
  for (const s of [-1, 1]) { wand(0, L, -1.75, .3, s * 7.72, .3, ROT); wand(0, L, .24, .36, s * 7.72, .56, ROT2); wand(0, L, -1.8, -1.62, s * 7.72, .6, ROT2); wand(0, L, -.05, .2, s * 7.15, .34, '#bdb6a8', 'concrete'); for (let u = 1.2; u < L; u += 2.4) wand(u - .06, u + .06, -1.62, .24, s * 7.9, .1, ROT2, 'prop'); const G = []; for (let u = 0; u <= L + .01; u += L / round(L / 2.9)) G.push(V(u, .2, s * 7.2)); gelaender(W, G, ROT2); const q0 = V(0, 0, s * 7.16), q1 = V(L, 0, s * 7.16); W.solid(min(q0[0], q1[0]) - .22, 0, min(q0[2], q1[2]) - .22, max(q0[0], q1[0]) + .22, 1.3, max(q0[2], q1[2]) + .22, { cam: false, thin: true }); }
  // Pylone: Sockel, gestufte Stiele, Portale mit Kreuzverband
  const tower = (u, h) => {
    const p = V(u, 0, 0); W.p(p[0], -3.6, p[2], a ? 21.5 : 6, 4.6, a ? 6 : 21.5, BETON, null, 'concrete'); W.p(p[0], -1.25, p[2], a ? 22.3 : 6.8, .34, a ? 6.8 : 22.3, '#c5beb0', null, 'concrete');
    for (const s of [-1, 1]) { const st = [[-1.2, 9, 2, 1.55], [9, 17.5, 1.7, 1.35], [17.5, h, 1.4, 1.15]]; for (const [y0, y1, w, d] of st) { wand(u - w / 2, u + w / 2, y0, y1, s * 8.75, d, ROT); wand(u - w / 2 - .09, u + w / 2 + .09, y1 - .34, y1, s * 8.75, d + .18, ROT2); for (const k of [-1, 1]) wand(u + k * w * .27 - .09, u + k * w * .27 + .09, y0, y1 - .4, s * 8.75, d + .1, ROT2); } wand(u - .95, u + .95, h, h + .5, s * 8.75, 1.5, ROT2); wand(u - .55, u + .55, h + .5, h + 1, s * 8.75, .9, ROT); const q = V(u, h + 1.5, s * 8.75); W.p(q[0], q[1], q[2], .34, .5, .34, '#ff3424', null, 'neon'); const b = V(u, 0, s * 8.75); W.solid(b[0] - 1, -4, b[2] - 1, b[0] + 1, h, b[2] + 1, { cam: false }); }
    for (const [y, b] of [[9.3, 1.3], [17.3, 1.1], [h - 1.2, 1.5]]) { wand(u - .5, u + .5, y - b / 2, y + b / 2, 0, 16.6, ROT); wand(u - .62, u + .62, y + b / 2 - .12, y + b / 2 + .08, 0, 16.8, ROT2); wand(u - .62, u + .62, y - b / 2 - .08, y - b / 2 + .12, 0, 16.8, ROT2); }
    for (const [y0, y1] of [[10, 16.7], [17.9, h - 2]]) for (const s of [-1, 1]) stab(W, V(u, y0, -s * 7.9), V(u, y1, s * 7.9), [.42, .42], ROT2);
    for (const s of [-1, 1]) { const q = V(u, 8.45, s * 3.6); W.p(q[0], q[1], q[2], .7, .14, .7, LICHT, null, 'neon'); }
  };
  tower(T0, H); tower(T1, H);
  // Tragseile, Haenger und Lichterkette
  for (const s of [-1, 1]) { const S = s * 7.9, n = round(L / 3.4); let p = V(0, kY(0), S), pu = 0; for (let i = 1; i <= n; i++) { let u = L * i / n; for (const T of [T0, T1]) if (abs(u - T) < L / n / 2) u = T; const q = V(u, kY(u), S); stab(W, p, q, .17, ROT, 7); const m = (pu + u) / 2, b = V(m, kY(m) + .3 - .1, S); W.p(b[0], b[1], b[2], .13, .13, .13, LICHT, null, 'neon'); if (i < n && abs(u - T0) > 1 && abs(u - T1) > 1 && kY(u) > 2) { for (const k of [-.12, .12]) stab(W, V(u + k, .3, S), V(u + k, kY(u), S), .028, '#6f3a30', 4); const z = V(u, kY(u) - .05, S); W.p(z[0], z[1], z[2], .42, .3, .42, ROT2); } p = q; pu = u; }
    for (const [u, k] of [[-2.2, 1], [L + 2.2, -1]]) { if (k > 0 ? o.ohneA : o.ohneE) continue; const q = V(u, .75, s * 8.5); W.p(q[0], q[1], q[2], a ? 1.9 : 4.2, 1.6, a ? 4.2 : 1.9, BETON, null, 'concrete'); W.p(q[0], 1.62, q[2], a ? 2.1 : 4.4, .16, a ? 4.4 : 2.1, '#c5beb0', null, 'concrete'); W.solid(q[0] - (a ? .95 : 2.1), 0, q[2] - (a ? 2.1 : .95), q[0] + (a ? .95 : 2.1), 1.6, q[2] + (a ? 2.1 : .95), { cam: false }); stab(W, V(u, 1.4, S), V(k > 0 ? 0 : L, kY(0), S), .17, ROT, 7); } }
  for (let u = 14, i = 0; u < L - 8; u += 24, i++) { const s = i % 2 ? 1 : -1; if (abs(u - T0) < 3 || abs(u - T1) < 3) u += 4; const q = V(u, 0, s * 7.72); W.lamp(q[0], q[2], a ? -s : 0, a ? 0 : -s); }
  // Dehnfugen
  for (const u of [.25, L - .25]) { const q = V(u, 0, 0); W.flat('mark', q[0], q[2], a ? 14 : .34, a ? .34 : 14, .011, '#4a4c50'); }
}
export function rote(W, { zc, zr, xr, xh, xc, zm, x3, x7, z2, zh }) {
  haenge(W, 1, x3, zc, zr); haenge(W, 0, z2, xr, xh); haenge(W, 0, zm, xc, x7 - 9.2, { ohneE: 1 }); haenge(W, 1, x7, zm + 9.2, zh, { h: 21, t0: 11, t1: zh - zm - 20, ohneA: 1 });
  // Eckplattform mitten im Wasser
  const e = 9.2; W.p(x7, -.78, zm, e * 2, 1.44, e * 2, '#8f8a7f', null, 'concrete'); W.p(x7, -1.9, zm, e * 2 + .8, .8, e * 2 + .8, '#a9a398', null, 'concrete'); W.flat('asphalt', x7, zm, e * 2, e * 2, -.004, '#b3b3b6', 7); for (const s of [-1, 1]) for (const t of [-1, 1]) W.c(x7 + s * 6, -5, zm + t * 6, 1.5, 6, BETON, null, 14, 1.5, 'concrete');
  const k = e - .5, R = (P, b) => { const Q = []; for (let i = 0; i < P.length - 1; i++) { const [x0, z0] = P[i], [x1, z1] = P[i + 1], n = max(1, round(hyp(x1 - x0, z1 - z0) / 2.6)); for (let j = 0; j < n; j++) Q.push([x0 + (x1 - x0) * j / n, 0, z0 + (z1 - z0) * j / n]); W.solid(min(x0, x1) - .07, 0, min(z0, z1) - .07, max(x0, x1) + .07, 1.3, max(z0, z1) + .07, { cam: false, thin: true }); } Q.push([P[P.length - 1][0], 0, P[P.length - 1][1]]); gelaender(W, Q, ROT2); void b; };
  R([[x7 - e, zm - 7.3], [x7 - 7.3, zm - k], [x7 + k, zm - k], [x7 + e, zm - 7.3]]); R([[x7 + e, zm + 7.3], [x7 + 7.3, zm + e]]); R([[x7 - e, zm + 7.3], [x7 - 7.3, zm + 7.3], [x7 - 7.3, zm + e]]);
  W.c(x7 + 6.6, .4, zm - 6.6, 1.1, .8, '#c5beb0', null, 20, 1, 'concrete'); W.c(x7 + 6.6, 3.2, zm - 6.6, .16, 5, ROT, null, 12, .1, 'stahl'); W.s(x7 + 6.6, 5.9, zm - 6.6, .42, .42, .42, LICHT, 'neon'); W.solid(x7 + 5.6, 0, zm - 7.6, x7 + 7.6, 2, zm - 5.6, { cam: false });
}
/* Flache Bruecke zum Flughafen: Platte auf Pfeilern, Gelaender, Laternen */
export function flach(W, x0, x1, z) {
  const L = x1 - x0, c = (x0 + x1) / 2; W.p(c, -.68, z, L, 1.24, 15.1, '#9a958a', null, 'concrete'); W.p(c, -1.5, z, L, .5, 11, '#8b867c', null, 'concrete');
  for (const s of [-1, 1]) { W.p(c, -.1, z + s * 7.55, L, 1.3, .3, '#d6d9d6', null, 'stahl'); W.p(c, .09, z + s * 7.15, L, .18, .4, '#bdb6a8', null, 'concrete'); const G = []; for (let x = x0; x <= x1 + .01; x += L / round(L / 2.6)) G.push([x, .17, z + s * 7.2]); gelaender(W, G, '#3f7f9b'); W.solid(x0, 0, z + s * 7.16 - .22, x1, 1.3, z + s * 7.16 + .22, { cam: false, thin: true }); }
  for (let x = x0 + 8; x < x1 - 4; x += 16) { W.p(x, -1.95, z, 2.2, .8, 13.4, '#a9a398', null, 'concrete'); for (const s of [-1, 1]) W.c(x, -4.5, z + s * 4.6, .75, 5, BETON, null, 16, .75, 'concrete'); } for (const [x, s] of [[x0 + 12, 1], [x0 + 36, -1]]) W.lamp(x, z + s * 7.5, 0, -s); W.flat('mark', x0 + .3, z, .34, 14, .011, '#4a4c50'); W.flat('mark', x1 - .3, z, .34, 14, .011, '#4a4c50');
}
/* ---------- Westbruecken: liegen auf einer gebogenen Strasse e ---------- */
const am = (q, t, y) => [q.x - q.tz * t, q.y + y, q.z + q.tx * t];
/* Pfeiler mit Hammerkopf, unten breiter */
function pfeiler(W, q, hw, c = '#a19c91') { const g = max(-6, westH(q.x, q.z)) - 1, top = q.y - 1.95, H = top - g; if (H < .8) return; const a = Math.atan2(q.tx, q.tz), w = hw * .62; for (const [y0, y1, b, d] of [[g, g + H * .5, w * 1.05, 1.7], [g + H * .5, top - min(1.4, H * .3), w * .95, 1.45]]) W.p(q.x, (y0 + y1) / 2, q.z, b, y1 - y0 + .02, d, c, [0, a, 0], 'concrete'); for (let k = 0; k < 4; k++) { const h = min(1.4, H * .3) / 4; W.p(q.x, top - h * (3.5 - k), q.z, w * .95 + (hw * 1.75 - w * .95) * ((k + 1) / 4) ** .8, h + .02, 1.5, k === 3 ? '#b5afa3' : c, [0, a, 0], 'concrete'); } if (g < -2) W.p(q.x, -1.35, q.z, w * 1.05 + 1.2, .9, 2.9, '#b5afa3', [0, a, 0], 'concrete'); W.solid(q.x - .9, g, q.z - .9, q.x + .9, top, q.z + .9); }
export function bruecke(W, e, run, frei) {
  const br = e.kind === 'br', h = e.hw + .55, c = br ? '#3f7f9b' : '#d6d9d6';
  // Handlauf auf der Bruestung folgt jetzt genau der Steigung
  for (const s of [-1, 1]) { let p = null; for (let i = 0; i < run.length; i++) { const q = run[i]; if (q.x > -201 && q.z < 126.5) continue; const v = am(q, s * (h - .15), 1.16); if (p) stab(W, p, v, .055, br ? '#2f5f74' : '#8b9396', 6); stab(W, am(q, s * (h - .15), .84), v, [.07, .07], '#5d666a', 4, 'prop'); p = v; } }
  // zwei Laengstraeger unter der Platte
  for (const s of [-1, 1]) for (let i = 0; i < run.length - 2; i += 2) stab(W, am(run[i], s * e.hw * .55, -1.6), am(run[i + 2], s * e.hw * .55, -1.6), [1.2, .8], br ? '#35687d' : '#8f8b82', 4, 'concrete');
  for (let i = 7; i < run.length; i += 13) if (run[i].y > 2.2 && frei(run[i])) pfeiler(W, run[i], e.hw);
  if (e.p[0].x > 0) { for (const s of [330, 730, 1130]) seile(W, e, h, e.p[round(s / e.st)]); const z = 127.8; for (const s of [-1, 1]) { const X = e.p[0].x + s * (h + .75); W.p(X, .1, z, 2.5, 2.3, 3, BETON, null, 'concrete'); W.p(X, 1.3, z, 2.8, .2, 3.3, '#c5beb0', null, 'concrete'); W.c(X, 2.5, z, .12, 2.2, c, null, 10, .09, 'stahl'); W.s(X, 3.6, z, .34, .38, .34, LICHT, 'neon'); W.solid(X - 1.25, -1, z - 1.5, X + 1.25, 1.8, z + 1.5, { cam: false }); } return; } if (e.name === 'Kronenbrücke') { const B = e.p.filter(q => q.br), a = B[0].s + 6, L = (B[B.length - 1].s - 6 - a) / 3; for (let i = 0; i < 3; i++) bogen(W, e, h, a + L * i + 2, a + L * (i + 1) - 2); return; } if (e.p[0].x < -190) return; if (br) bogen(W, e, h); else seile(W, e, h);
  // Brueckenkopf an der Stadtseite: Pfeiler mit Laterne, schliesst die Luecke zwischen Gelaender und Bruestung
  const z = e.p[0].z; for (const s of [-1, 1]) { const Z = z + s * (h + .75), b = 1.25; W.p(-202.4, .1, Z, 3, 2.3, b * 2, BETON, null, 'concrete'); W.p(-202.4, 1.3, Z, 3.3, .2, b * 2 + .3, '#c5beb0', null, 'concrete'); W.p(-202.4, 1.75, Z, .8, .8, .8, BETON, null, 'concrete'); W.c(-202.4, 2.7, Z, .12, 1.4, c, null, 10, .09, 'stahl'); W.s(-202.4, 3.6, Z, .34, .38, .34, LICHT, 'neon'); W.solid(-203.9, -1, Z - b, -200.9, 1.8, Z + b, { cam: false }); }
}
/* Netzwerkbogen: zwei nach innen geneigte Kaesten, gekreuzte Haenger, Windverband */
function bogen(W, e, h, s0 = 22, s1 = 128) {
  const A = e.p.filter(q => q.s > s0 && q.s < s1), n = A.length - 1, R = '#3f7f9b', R2 = '#2d6178', Hh = 17, yy = i => Hh * sin(i / n * PI) ** .9, B = (i, s, d = 0) => { const q = A[i], y = yy(i); return am(q, s * (h + .55 - y * .11), y + .35 + d); };
  for (const s of [-1, 1]) { for (let i = 0; i < n; i++) { const k = .62 + .3 * abs(i / n * 2 - 1); stab(W, B(i, s), B(i + 1, s), [.62, k * 1.25], R); stab(W, B(i, s, k * .62), B(i + 1, s, k * .62), [.8, .1], R2); stab(W, B(i, s, -k * .62), B(i + 1, s, -k * .62), [.8, .1], R2); if (i % 2 === 0) { const q = B(i, s, -k * .62 - .12); W.p(q[0], q[1], q[2], .13, .13, .13, '#bfe8ff', null, 'neon'); } }
    for (let i = 3; i < n - 2; i += 2) for (const d of [-4, 4]) { const j = i + d; if (j < 1 || j > n - 1) continue; stab(W, B(i, s, -.3), am(A[j], s * (h + .1), .9), .035, '#dfe6e8', 5); }
    for (const i of [0, n]) { const q = am(A[i], s * (h + .55), .2); W.p(q[0], q[1], q[2], 1.5, 2, 1.9, BETON, [0, Math.atan2(A[i].tx, A[i].tz), 0], 'concrete'); } }
  const r = []; for (let i = 0; i <= n; i++) if (yy(i) > 7.2) r.push(i); for (let k = 0; k < r.length; k += 4) { const i = r[k], j = r[min(r.length - 1, k + 4)]; stab(W, B(i, -1), B(i, 1), [.34, .42], R2); if (j > i) { const m = r[min(r.length - 1, k + 2)], M = B(m, -1).map((v, q) => (v + B(m, 1)[q]) / 2); for (const s of [-1, 1]) { stab(W, B(i, s), M, [.24, .24], R2); stab(W, B(j, s), M, [.24, .24], R2); } } } stab(W, B(r[r.length - 1], -1), B(r[r.length - 1], 1), [.34, .42], R2);
}
/* Schraegseilbruecke: ein Pylonpaar in A-Form, Seilfaecher zu beiden Seiten */
function seile(W, e, h, K0) {
  const K = K0 || e.p.reduce((b, q) => abs(q.x + 262) < abs(b.x + 262) ? q : b), T = 36, c = '#e3e4df', c2 = '#c9cbc6', a = Math.atan2(K.tx, K.tz), P = e.p, fuss = h + 1.3, obenT = 2.1, B = (s, y) => am(K, s * (fuss + (y < 0 ? .5 : 0) - (fuss - obenT) * max(0, y / T) ** 1.35), y), g = -7.5 - K.y;
  W.p(K.x, -2.1, K.z, fuss * 2 + 5, 2.6, 7, BETON, [0, a, 0], 'concrete'); W.p(K.x, -.75, K.z, fuss * 2 + 5.6, .32, 7.6, '#c5beb0', [0, a, 0], 'concrete');
  for (const s of [-1, 1]) { stab(W, B(s, g), B(s, 0), [1.9, 2.6], c2, 4, 'concrete'); const n = 12; for (let i = 0; i < n; i++) { const w = 1.75 - i * .055; stab(W, B(s, T * i / n), B(s, T * (i + 1) / n + .05), [w, w * 1.3], i % 2 ? c : '#dcddd8', 4, 'stahl'); } const b = am(K, s * fuss, 0); W.solid(b[0] - 1.1, -7, b[2] - 1.1, b[0] + 1.1, K.y + 12, b[2] + 1.1, { cam: false }); const t = B(s, T + .9); W.p(t[0], t[1], t[2], .4, .5, .4, '#ff3424', null, 'neon');
    for (let k = 0; k < 9; k++) for (const d of [-1, 1]) { const q = P[K.k + d * (4 + k * 3)]; if (!q || q.x > -203.5 && !K0 || !q.br) continue; const o = B(s, T - 1.6 - (8 - k) * 1.35), u = am(q, s * (h + .05), .8); stab(W, o, u, .06, '#f0f1ec', 6); W.p(u[0], u[1] - .1, u[2], .3, .5, .55, c2, [0, Math.atan2(q.tx, q.tz), 0]); } }
  for (const [y, b] of [[-2.3, 1.5], [T * .62, 1.1], [T - .5, 1.5]]) stab(W, B(-1, y), B(1, y), [1.5, b], c2, 4, y < 0 ? 'concrete' : 'stahl');
  for (const y of [8, 16, 24]) for (const s of [-1, 1]) { const q = B(s, y); W.p(q[0], q[1], q[2], 1.95 - y * .012, .1, 2.35 - y * .016, '#bfe8ff', [0, a, 0], 'neon'); }
}
void cos;
