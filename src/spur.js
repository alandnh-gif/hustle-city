/* Fahrlinie fuer Figuren im Auto: rechte Spur, runde Ecken, Bremsen vor Kurven */
import { G } from './state.js';
import { hyp, clamp, wrap } from './util.js';
import { route } from './layout.js';
import { nearSample } from './net.js';
import { PLACES } from './world.js';

/* halbe Breite der Strasse an einer Stelle der Mittellinie */
const breite = (x, z) => { const n = nearSample(x, z, 3); return n ? n.e.hw : 7; };
/* Punkte alle Meter */
const meter = P => { const o = [[P[0][0], P[0][1]]]; let r = 1; for (let i = 1; i < P.length; i++) { const A = P[i - 1], B = P[i], l = hyp(B[0] - A[0], B[1] - A[1]); if (l < 1e-6) continue; let t = r; for (; t <= l; t += 1) o.push([A[0] + (B[0] - A[0]) * t / l, A[1] + (B[1] - A[1]) * t / l]); r = t - l; } return o; };
const glatt = (P, w, n) => { for (let k = 0; k < n; k++) { const Q = P.map(p => [p[0], p[1]]); for (let i = 1; i < P.length - 1; i++) { const m = Math.min(w, i, P.length - 1 - i); let x = 0, z = 0; for (let j = i - m; j <= i + m; j++) { x += Q[j][0]; z += Q[j][1]; } P[i][0] = x / (2 * m + 1); P[i][1] = z / (2 * m + 1); } } return P; };
/* mitte: Punkte aus route(); rand: am Anfang am rechten Rand stehen */
export function linie(mitte, rand) {
  const roh = mitte.slice(1, -1).filter((p, i, A) => !i || hyp(p[0] - A[i - 1][0], p[1] - A[i - 1][1]) > .4); if (roh.length < 2) return null; const M = meter(roh), n = M.length; if (n < 6) return null;
  const hw = M.map(p => breite(p[0], p[1])), O = [];
  for (let i = 0; i < n; i++) { const a = M[Math.max(0, i - 1)], b = M[Math.min(n - 1, i + 1)], l = hyp(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l; let w = 0, c = 0; for (let j = Math.max(0, i - 5); j <= Math.min(n - 1, i + 5); j++) { w += hw[j]; c++; } w /= c; let off = Math.min(3.1, w * .47); if (rand && i < 16) off += (Math.min(off + 1.3, w - 1.35) - off) * (1 - i / 16); O.push([M[i][0] - tz * off, M[i][1] + tx * off, off]); }
  // Innen an Ecken laeuft die versetzte Linie ueber sich selbst: diese Punkte weglassen
  const gut = O.filter((p, i) => { for (let j = Math.max(0, i - 14); j <= Math.min(n - 1, i + 14); j++) if (hyp(M[j][0] - p[0], M[j][1] - p[1]) < p[2] - .2) return false; return true; });
  if (gut.length < 4) return null; const L = glatt(meter(gut), 4, 3), m = L.length, K = new Float32Array(m), V = new Float32Array(m), H = new Float32Array(m);
  for (let i = 0; i < m; i++) { const a = L[Math.max(0, i - 1)], b = L[Math.min(m - 1, i + 1)]; H[i] = Math.atan2(b[0] - a[0], b[1] - a[1]); }
  for (let i = 0; i < m; i++) { const a = Math.max(0, i - 3), b = Math.min(m - 1, i + 3); K[i] = Math.abs(wrap(H[b] - H[a])) / Math.max(1, b - a); V[i] = Math.max(4.2, Math.sqrt(5 / Math.max(K[i], .004))); }
  for (let i = m - 2; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[i + 1] ** 2 + 2 * 4.2)); return { L, H, V, mitte: roh };
}
/* Weg fuer ein Auto; stellt es auf Wunsch gleich richtig herum an den Strassenrand */
export const weg = (x, z, T, rand) => linie(route(x, z, T.x, T.z), rand);
/* Am Ziel weiterfahren statt wenden: naechstes fernes Ziel, das in Fahrtrichtung liegt */
function weiter(a) { const S = a.spur, e = S.L[S.L.length - 1], M = S.mitte, p = M[M.length - 1], q = M[Math.max(0, M.length - 3)], l = hyp(p[0] - q[0], p[1] - q[1]) || 1, d = [(p[0] - q[0]) / l, (p[1] - q[1]) / l]; let best = null, bs = -9; for (const Z of Object.values(PLACES)) { if (!Z || !isFinite(Z.x) || hyp(Z.x - e[0], Z.z - e[1]) < 220) continue; const r = route(p[0], p[1], Z.x, Z.z, d), i = Math.min(r.length - 1, 3), g = ((r[i][0] - p[0]) * d[0] + (r[i][1] - p[1]) * d[1]) / (hyp(r[i][0] - p[0], r[i][1] - p[1]) || 1) + Math.random() * .3; if (g > bs) { bs = g; best = r; } if (g > 1.05) break; } if (!best) return false; const N = linie([M[0], ...M, ...best.slice(2)]); if (!N) return false; a.spur = N; a.u = undefined; return true; }

export function spurAI(c, dt) {
  const a = c.ai; if (!a.spur) { const Z = a.ziel; a.spur = weg(c.x, c.z, Z); if (!a.spur) { a.done = true; c.hold = true; c.throttle = 0; c.brake = 1; return; } }
  const { L, H, V } = a.spur, n = L.length; const sucht = a.u === undefined || a.weit > 12; let i0 = sucht ? 0 : Math.max(0, a.u - 6), i1 = sucht ? n - 1 : Math.min(n - 1, a.u + 24), bd = 1e9, u = i0; for (let i = i0; i <= i1; i++) { const d = (L[i][0] - c.x) ** 2 + (L[i][1] - c.z) ** 2; if (d < bd) { bd = d; u = i; } } a.u = u; a.weit = Math.sqrt(bd);
  const v = Math.max(0, c.vf || 0), rest = n - 1 - u; if (a.endlos && rest < 90 && !a.ohne && !weiter(a)) a.ohne = true; a.done = rest < 7;
  const q = L[u], rx = -Math.cos(H[u]), rz = Math.sin(H[u]), quer = (c.x - q[0]) * rx + (c.z - q[1]) * rz; // + = rechts daneben
  let want = Math.min(a.v, V[Math.min(n - 1, u + 2)], V[Math.min(n - 1, u + Math.round(v * .5))] + 1.5), soll = 0;
  // Langsamere Autos ueberholen, wenn die andere Seite frei ist, sonst dahinter bleiben
  for (const o of G.cars) if (o !== c) { const dx = o.x - c.x, dz = o.z - c.z; if (Math.abs(dx) + Math.abs(dz) > 46) continue; const f = dx * c.fx + dz * c.fz, b = dx * rx + dz * rz; if (f > 0 && f < 9 + v * .9 && Math.abs(b) < 2.1) { const ov = (o.vx || 0) * c.fx + (o.vz || 0) * c.fz; if (o === G.player.car && f < 7) { want = Math.min(want, Math.max(4, ov)); continue; } if (ov < a.v - 2) { let frei = true; for (const r of G.cars) if (r !== c && r !== o) { const ex = r.x - c.x, ez = r.z - c.z, g = ex * c.fx + ez * c.fz, h = ex * rx + ez * rz; if (g > -5 && g < 34 && h < -1.6 && h > -6) { frei = false; break; } } if (frei) soll = -3.3; else want = Math.min(want, Math.max(0, ov + (f - 7) * .7)); if (f < 6.5) want = Math.min(want, Math.max(3, ov + 1)); } } }
  /* haengt er hinter stehendem Verkehr fest, draengelt er sich nach kurzer Zeit vorbei */ if (v < 1.5 && !a.hold && !(a.done && !a.endlos)) a.warte = (a.warte || 0) + dt; else a.warte = Math.max(0, (a.warte || 0) - dt * .5); if (a.warte > 1.8) { soll = -3.3; want = Math.max(want, Math.min(6, V[u])); }
  a.aus = (a.aus || 0) + clamp(soll - (a.aus || 0), -dt * 3.6, dt * 1.8); if (a.hold || (a.done && !a.endlos)) want = 0; else if (!a.endlos) want = Math.min(want, 3.5 + rest * .45);
  const t = Math.min(n - 1, u + Math.round(4 + v * .42)), tx = L[t][0] - Math.cos(H[t]) * a.aus, tz = L[t][1] + Math.sin(H[t]) * a.aus, D = hyp(tx - c.x, tz - c.z), df = wrap(Math.atan2(tx - c.x, tz - c.z) - c.h);
  const kr = 2 * Math.sin(df) / Math.max(3, D), ms = .58 / (1 + v * .045); c.steerIn = Math.abs(df) > 1.9 ? -Math.sign(df) : clamp(-Math.atan(kr * 2.75) / ms * 1.12, -1, 1); c.hand = 0; c.hold = want <= 0; if (Math.abs(df) > 1) want = Math.min(want, 5);
  if (c.bumped > .05) a.stoss = 1.4; a.stoss = Math.max(0, (a.stoss || 0) - dt); const fehl = quer - a.aus; if (!a.stoss && v > 3 && Math.abs(fehl) > .3 && Math.abs(fehl) < 7) { const k = clamp(-fehl, -1.3, 1.3) * dt * .9; c.x += rx * k; c.z += rz * k; } // kleine Korrektur zur Spur
  // Rettung: wer klemmt oder abseits steht, gleitet ohne Anstossen zurueck auf seine Spur
  if (want > 0 && (v < 1.2 || a.weit > 4.5 && v < 7)) a.klemm = (a.klemm || 0) + dt; else if (!a.geist) a.klemm = Math.max(0, (a.klemm || 0) - dt * 2);
  if (a.klemm > 2.6) a.geist = 1; if (a.geist) { const k = Math.min(n - 1, u + 5), ex = L[k][0] - c.x, ez = L[k][1] - c.z, l = hyp(ex, ez) || 1, w = wrap(H[k] - c.h); c.ohneWand = true; c.x += ex / l * Math.min(l, 4.2 * dt); c.z += ez / l * Math.min(l, 4.2 * dt); c.h = wrap(c.h + clamp(w, -1.6 * dt, 1.6 * dt)); c.vx = c.fx * 2; c.vz = c.fz * 2; c.throttle = 0; c.brake = 0; c.hold = false; c.steerIn = 0; a.rv = 0; if (a.weit < .9 && Math.abs(w) < .35) { a.geist = 0; a.klemm = 0; c.ohneWand = false; } return; }
  if (want > 0 && v < 1) { a.st = (a.st || 0) + dt; if (a.st > 1.6) { a.st = 0; a.rv = 1.1; if ((a.nt = (a.nt || 0) + 1) > 3 && hyp(G.player.x - c.x, G.player.z - c.z) > 38) { a.nt = 0; const k = Math.min(n - 1, u + 9); c.x = L[k][0]; c.z = L[k][1]; c.h = H[k]; c.y = G.world.height(c.x, c.z, c.y + 1); c.vx = c.vz = 0; a.rv = 0; } } } else if (v > 4) { a.st = 0; a.nt = 0; }
  if (a.rv > 0) { a.rv -= dt; c.throttle = 0; c.hold = false; c.brake = 1; c.steerIn *= -1; return; } if (want > v) { c.vx += c.fx * dt * 1.6; c.vz += c.fz * dt * 1.6; } c.throttle = want > v ? clamp((want - v) * .7, .25, 1) : 0; c.brake = v > want + .7 ? clamp((v - want) * .22, 0, 1) : 0;
}
