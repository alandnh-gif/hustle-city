/* Abbiege-Anzeige: liest aus der Route, wo man als Naechstes abbiegen muss und wie weit es noch ist. */
import { G } from './state.js';
import { hyp, clamp } from './util.js';
import { route } from './layout.js';

const $ = id => document.getElementById(id);
const grad = (ax, az, bx, bz) => Math.atan2(ax * bz - az * bx, ax * bx + az * bz) * 57.2958; // + = rechts
/* Punkt auf der Strecke bei Laenge s */
const bei = (R, C, s) => { s = clamp(s, 0, C[C.length - 1]); let i = 1; while (i < R.length - 1 && C[i] < s) i++; const t = (s - C[i - 1]) / (C[i] - C[i - 1] || 1); return [R[i - 1][0] + (R[i][0] - R[i - 1][0]) * t, R[i - 1][1] + (R[i][1] - R[i - 1][1]) * t]; };
const blick = () => { const c = G.player.car; if (c) return [c.fx, c.fz]; const l = hyp(G.cf.x, G.cf.z) || 1; return [G.cf.x / l, G.cf.z / l]; };
const art = a => { const b = Math.abs(a), r = a > 0; return b > 150 ? ['u', 'Wenden'] : b > 55 ? r ? ['r', 'Rechts abbiegen'] : ['l', 'Links abbiegen'] : r ? ['hr', 'Halb rechts'] : ['hl', 'Halb links']; };
const kind = e => e ? e.kind : 'stadt';

/* R: Punkte aus route(); R.kn: Kreuzungen darin. Ergebnis: Strecke ab der Strasse und alle Manoever */
export function plan(R) {
  const P = R.slice(1), C = [0]; for (let i = 1; i < P.length; i++) C.push(C[i - 1] + hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const M = [], K = (R.kn || []).map(k => ({ ...k, s: C[k.i - 1] })), B = blick();
  const winkel = (k, l = 12) => { const q = P[k.i - 1], v = bei(P, C, k.s - l), h = bei(P, C, k.s + l); let ax = q[0] - v[0], az = q[1] - v[1]; if (k.s < 9) [ax, az] = B; return grad(ax, az, h[0] - q[0], h[1] - q[1]); }, seite = k => winkel(k, 30) > 0;
  for (let n = 0; n < K.length; n++) { const k = K[n], ka = kind(k.a), kb = kind(k.b);
    if (kb === 'ring' && ka !== 'ring') { let m = n + 1; while (m < K.length && kind(K[m].b) === 'ring') m++; const z = m - n, aus = K[m]; M.push({ s: k.s, a: 'k', t: aus ? `Im Kreisel: ${z}. Ausfahrt` : 'In den Kreisel', n: aus?.b?.name }); n = m; continue; }
    if (ka === 'ring') { if (kb !== 'ring') M.push({ s: k.s, a: 'hr', t: 'Kreisel verlassen', n: k.b?.name }); continue; }
    if (ka === 'mw' && kb === 'ramp') { M.push({ s: k.s, a: seite(k) ? 'hr' : 'hl', t: 'Ausfahrt nehmen' }); continue; }
    if (kb === 'mw' && ka !== 'mw') { const w = winkel(k); M.push({ s: k.s, a: ka === 'ramp' ? w > 0 ? 'hr' : 'hl' : Math.abs(w) < 28 ? 'g' : art(w)[0], t: 'Auf die Autobahn' }); continue; }
    if (k.deg < 3) continue;
    const a = winkel(k); if (Math.abs(a) < 28) continue; const [i, t] = art(a); M.push({ s: k.s, a: i, t: kb === 'ramp' && i !== 'u' ? `${i.endsWith('r') ? 'Rechts' : 'Links'} zur Auffahrt` : t, n: k.b?.name }); }
  return { P, C, M, L: C[C.length - 1] };
}
/* Wie weit ist man schon auf der Strecke? Sucht nur rund um die letzte Stelle s0 */
const stand = (N, x, z, s0 = 0) => { let b = 1e9, s = s0; for (let i = 1; i < N.P.length && N.C[i - 1] < s0 + 90; i++) { if (N.C[i] < s0 - 15) continue; const [ax, az] = N.P[i - 1], dx = N.P[i][0] - ax, dz = N.P[i][1] - az, l = dx * dx + dz * dz || 1, t = clamp(((x - ax) * dx + (z - az) * dz) / l, 0, 1), d = hyp(ax + dx * t - x, az + dz * t - z); if (d < b - .01) { b = d; s = N.C[i - 1] + Math.sqrt(l) * t; } } return [s, b]; };
/* Strecke zum Ziel q. Bleibt gleich, solange man ihr folgt und das Ziel sich nicht bewegt; sonst wird neu gerechnet. F.R: Rest fuer Karte und Entfernung */
let F = null;
export function strecke(q) {
  const { x, z } = G.player; if (!q || hyp(q.x - x, q.z - z) < 14) return F = null;
  if (F && hyp(F.x - q.x, F.z - q.z) < 6) { const [s, ab] = stand(F.N, x, z, F.s); if (ab < 13 && s > F.top - 25) { F.s = s; F.top = Math.max(F.top, s); } else F = null; } else F = null;
  if (!F) { const N = plan(route(x, z, q.x, q.z, G.player.car ? blick() : null)), [s] = stand(N, x, z); F = { x: q.x, z: q.z, N, s, top: s }; }
  F.R = [[x, z], ...F.N.P.filter((_, i) => F.N.C[i] > F.s + .5)]; return F;
}
export const meter = d => d >= 950 ? (d / 1000).toFixed(1).replace('.', ',') + ' km' : Math.max(10, Math.round(d / 10) * 10) + ' m';

/* Was steht gerade in der Anzeige? null = nichts */
export function ansage(ziel) {
  const N = F?.N;
  const p = G.player; if (!ziel || G.room || p.gone || p.swim || p.car?.boat || p.car?.flug || p.fall) return null; const D = hyp(ziel.x - p.x, ziel.z - p.z); if (D < 14) return { a: 'z', d: 'Hier', t: 'Ziel erreicht' }; if (!N) return null;
  const [s, ab] = stand(N, p.x, p.z, F.s), B = blick(), v = bei(N.P, N.C, s + 1), w = bei(N.P, N.C, s + 14), rest = N.L - s;
  if (ab > 24) { const a = grad(B[0], B[1], v[0] - p.x, v[1] - p.z), q = Math.abs(a) < 28 ? ['g'] : art(a); return { a: q[0], d: meter(ab), t: 'Zur Straße' }; }
  const nx = N.M.find(m => m.s > Math.max(s, F.top) - 3), g = nx ? nx.s - s : rest;
  /* Falsche Richtung: nur wenn das Stueck bis zur naechsten Kreuzung lang genug ist */
  if (g > 22 && rest > 30) { const a = Math.abs(grad(B[0], B[1], w[0] - v[0], w[1] - v[1])); if (a > 135) return { a: 'u', d: 'Jetzt', t: p.car ? 'Bitte wenden' : 'Umdrehen' }; }
  if (!nx) return { a: rest < 60 ? 'z' : 'g', d: meter(Math.max(rest, D < 60 ? D : 0)), t: rest < 60 ? 'Gleich am Ziel' : 'Geradeaus zum Ziel' };
  const f = N.M[N.M.indexOf(nx) + 1]; return { a: nx.a, d: g < (p.car ? 22 : 10) ? 'Jetzt' : meter(g), t: nx.t, n: f && f.s - nx.s < 130 ? `danach ${({ r: 'rechts', l: 'links', hr: 'halb rechts', hl: 'halb links', k: 'in den Kreisel', u: 'wenden' })[f.a]}` : nx.n || '' };
}
const S = (p, x = '') => `<svg viewBox="0 0 48 48"><path d="${p}"/>${x}</svg>`, RE = 'M14 42V24a7 7 0 0 1 7-7h17M29 7l10 10-10 10', HR = 'M18 42V29L35 12M21 11h15v15', BILD = { r: S(RE), hr: S(HR), g: S('M24 42V8M12 20L24 7l12 13'), u: S('M34 42V19a10 10 0 0 0-20 0v17M5 27l9 10 9-10'), k: S('M24 43V34M24 34a11 11 0 1 1 10-7M43 20l-8 8-8-7'), z: S('M12 43V6M12 8h25l-6 9 6 9H12') }; BILD.l = BILD.r.replace('<svg', '<svg class="sp"'); BILD.hl = BILD.hr.replace('<svg', '<svg class="sp"');
let alt = '';
export function zeig(o) { const k = o ? [o.a, o.d, o.t, o.n].join('|') : ''; if (k === alt) return; const e = $('navi'); if (!o) { e.classList.remove('on'); alt = k; return; } if (!alt || alt.split('|')[0] !== o.a) $('nvI').innerHTML = BILD[o.a]; alt = k; $('nvD').textContent = o.d; $('nvT').textContent = o.t; $('nvN').textContent = o.n || ''; e.classList.add('on'); e.classList.toggle('jetzt', o.d === 'Jetzt'); }
