/* Abbiegen auf einer festen Linie: gerade bis zum Bogen, ein einfacher enger Bogen, gerade in die neue Spur */
import { hyp, clamp, wrap } from './util.js';
const N = .5; // Abstand der Punkte
const linie = (L, x0, z0, x1, z1) => { const l = hyp(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / N)); for (let i = 1; i <= n; i++) L.push([x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n]); };
/* p1 mit Richtung d1 -> p2 mit Richtung d2; R = gewuenschter Radius */
export function bogen(p1, d1, p2, d2, R) {
  const dx = p2[0] - p1[0], dz = p2[1] - p1[1], k = d1[0] * d2[1] - d1[1] * d2[0], dot = d1[0] * d2[0] + d1[1] * d2[1], L = [[p1[0], p1[1]]];
  const t1 = (dx * d2[1] - dz * d2[0]) / k, t2 = (d1[0] * dz - d1[1] * dx) / k;
  if (Math.abs(k) < .16 || !(t1 > .8 && t2 > .8)) { if (dot < -.3) return null; const l = hyp(dx, dz), n = Math.max(2, Math.round(l / N)), g = l * .9; for (let i = 1; i <= n; i++) { const t = i / n, a = 2 * t ** 3 - 3 * t * t + 1, b = t ** 3 - 2 * t * t + t, c = -2 * t ** 3 + 3 * t * t, e = t ** 3 - t * t; L.push([a * p1[0] + b * g * d1[0] + c * p2[0] + e * g * d2[0], a * p1[1] + b * g * d1[1] + c * p2[1] + e * g * d2[1]]); } return { L, R: 40, weich: true }; }
  const ph = Math.atan2(k, dot), ta = Math.tan(Math.abs(ph) / 2), T = Math.min(R * ta, t1 - .2, t2 - .2), r = T / ta, s = Math.sign(ph), ax = p1[0] + d1[0] * (t1 - T), az = p1[1] + d1[1] * (t1 - T), cx = ax - d1[1] * s * r, cz = az + d1[0] * s * r, w0 = Math.atan2(az - cz, ax - cx), n = Math.max(3, Math.round(r * Math.abs(ph) / N));
  linie(L, p1[0], p1[1], ax, az); for (let i = 1; i <= n; i++) { const w = w0 + ph * i / n; L.push([cx + Math.cos(w) * r, cz + Math.sin(w) * r]); } const e = L[L.length - 1]; linie(L, e[0], e[1], p2[0], p2[1]); return { L, R: r };
}
/* Auto auf der Linie: liefert [x, z, seitlicher Fehler, fertig]; rest = Punkte hinter dem Ende */
export function aufBahn(c, B, look) {
  const L = B.L, n = L.length; let b = B.u || 0, bd = 1e9; const neu = B.u === undefined; for (let i = neu ? 0 : Math.max(0, B.u - 3); i < (neu ? B.ende : Math.min(n, B.u + 12)); i++) { const d = (L[i][0] - c.x) ** 2 + (L[i][1] - c.z) ** 2; if (d < bd) { bd = d; b = i; } } B.u = b; const A = L[Math.max(0, b - 1)], E = L[Math.min(n - 1, b + 1)], l = hyp(E[0] - A[0], E[1] - A[1]) || 1, tx = (E[0] - A[0]) / l, tz = (E[1] - A[1]) / l, q = (c.x - L[b][0]) * -tz + (c.z - L[b][1]) * tx, t = L[Math.min(n - 1, b + Math.round(look / N))];
  return [t[0], t[1], q, b >= B.ende || bd > 90, tx, tz];
}
/* Lenkeinschlag fuer einen Bogen durch den Zielpunkt */
export const lenk = (c, tx, tz) => { const D = hyp(tx - c.x, tz - c.z), df = wrap(Math.atan2(tx - c.x, tz - c.z) - c.h), v = Math.abs(c.vf || 0); return Math.abs(df) > 1.9 ? -Math.sign(df) : clamp(-Math.atan(2 * Math.sin(df) / Math.max(2.5, D) * (c.d.wb || 1.38) * 2) / (.58 / (1 + v * .045)) * 1.1, -1, 1); };
