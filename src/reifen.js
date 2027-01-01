/* Reifen mit echtem Profil: Rippen, Querrillen, Schulterbloecke, Flanke mit Ringen und Schrift. Lauffläche endet genau bei r0 = .35. */
import * as THREE from 'three';
const R0 = .35, TAU = Math.PI * 2;
class Netz {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }
  v(x, r, a, n, c) { const s = Math.sin(a), k = Math.cos(a), m = this.p.length / 3; this.p.push(x, r * k, r * s); const l = Math.hypot(...n) || 1; this.n.push(n[0] / l * 127, (n[1] * k - (n[2] || 0) * s) / l * 127, (n[1] * s + (n[2] || 0) * k) / l * 127); this.c.push(...c); return m; }
  tri(a, b, c) { const P = this.p, N = this.n, q = (i, j) => P[i * 3 + j], u = [0, 1, 2].map(j => q(b, j) - q(a, j)), w = [0, 1, 2].map(j => q(c, j) - q(a, j)), k = (u[1] * w[2] - u[2] * w[1]) * N[a * 3] + (u[2] * w[0] - u[0] * w[2]) * N[a * 3 + 1] + (u[0] * w[1] - u[1] * w[0]) * N[a * 3 + 2]; k >= 0 ? this.i.push(a, b, c) : this.i.push(a, c, b); }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  /* Drehkoerper aus Profil [x, r, farbe]; Normalen aus dem Profil */
  dreh(L, seg) { const n = L.length, O = []; for (let i = 0; i < n; i++) { const a = L[Math.max(0, i - 1)], b = L[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dr = b[1] - a[1]; O.push([-dr, dx]); } const g = []; for (let s = 0; s <= seg; s++) g.push(L.map((q, i) => this.v(q[0], q[1], s / seg * TAU, O[i], q[2]))); for (let s = 0; s < seg; s++) for (let i = 0; i < n - 1; i++) this.quad(g[s][i], g[s][i + 1], g[s + 1][i + 1], g[s + 1][i]); }
  /* Block auf der Lauffläche: x0..x1, Winkel a0..a1, Schraege, von rb bis rt (rt je Seite, die Schulter faellt ab) */
  block(x0, x1, a0, a1, sh, rb, r0, r1, c, cs) { const k = (x, a) => a + sh * (x - (x0 + x1) / 2), E = [[x0, a0, r0], [x1, a0, r1], [x1, a1, r1], [x0, a1, r0]], nx = (r0 - r1) / (x1 - x0), t = E.map(([x, a, r]) => this.v(x, r, k(x, a), [nx, 1, 0], c)); this.quad(...t); const S = [[0, 1, [0, 0, -1]], [1, 2, [1, 0, 0]], [2, 3, [0, 0, 1]], [3, 0, [-1, 0, 0]]]; for (const [i, j, n] of S) { const e = E[i], f = E[j]; this.quad(this.v(e[0], e[2], k(e[0], e[1]), n, cs), this.v(f[0], f[2], k(f[0], f[1]), n, cs), this.v(f[0], rb, k(f[0], f[1]), n, cs), this.v(e[0], rb, k(e[0], e[1]), n, cs)); } }
}
const rgb = h => new THREE.Color(h).toArray().map(v => v * 255);
/* art: n = Strasse breit, b = Ballonreifen, g = Gelaende; hd = mit Profil */
function reifen(art, hd, B, farbe) {
  const M = new Netz(), W = .125 * B, ri = art === 'n' ? .252 : .216, F = farbe || [1, 1, 1], C = h => rgb(h).map((v, i) => Math.min(255, v * F[i])), flanke = C('#202124'), dunkel = C('#0d0e0f'), lauf = C('#2b2c2f'), ring = C('#34363a'), grob = art === 'g', t = grob ? .019 : .0085, rb = R0 - t, seg = hd ? 44 : 22, h = R0 - ri;
  // Flanken und Karkasse
  for (const s of [-1, 1]) { const L = [[s * W * .80, ri - .008, dunkel], [s * W * .93, ri + .004, flanke], [s * W * .97, ri + h * .14, ring], [s * W * .965, ri + h * .18, flanke], [s * W, ri + h * .42, flanke], [s * W * .985, ri + h * .6, flanke], [s * W * .955, ri + h * .78, flanke], [s * W * .9, rb - .004, dunkel], [s * W * .82, rb, dunkel]]; if (s > 0) L.reverse(); M.dreh(L, seg); }
  M.dreh([[-W * .83, rb, dunkel], [0, rb + .001, dunkel], [W * .83, rb, dunkel]], seg);
  if (!hd) { M.dreh([[-W * .9, R0 - .012, lauf], [-W * .74, R0 - .002, lauf], [W * .74, R0 - .002, lauf], [W * .9, R0 - .012, lauf]], seg); return M; }
  const cs = C('#16171a');
  if (grob) { const n = 20, d = TAU / n; for (let i = 0; i < n; i++) { const a = i * d; for (const s of [-1, 1]) { const o = s > 0 ? d / 2 : 0, x = [s * W * .42, s * W * .97].sort((p, q) => p - q), rr = s > 0 ? [R0, R0 - .012] : [R0 - .012, R0]; M.block(x[0], x[1], a + o, a + o + d * .62, s * 1.1, rb - .006, ...rr, lauf, cs); const y = [s * W * .05, s * W * .36].sort((p, q) => p - q); M.block(y[0], y[1], a + o + d * .3, a + o + d * .84, s * -2.4, rb, R0, R0, lauf, cs); // Seitenstollen
        const q = s * W * .965; M.block(Math.min(q, q + s * .006), Math.max(q, q + s * .006), a + o, a + o + d * .6, 0, R0 - .045, R0 - .014, R0 - .014, lauf, cs); } } }
  else { const n = art === 'n' ? 36 : 40, d = TAU / n, z = art === 'n' ? [[.0, .13], [.2, .46]] : [[.05, .28], [.36, .56]];
    for (let i = 0; i < n; i++) { const a = i * d; for (const s of [-1, 1]) { const o = s > 0 ? d * .5 : 0; for (const [k, [p, q]] of z.entries()) { if (!k && !p && s < 0) { continue; } const x0 = !k && !p ? -W * q : Math.min(s * W * p, s * W * q), x1 = !k && !p ? W * q : Math.max(s * W * p, s * W * q); M.block(x0, x1, a + o, a + o + d * (k ? .8 : .95), k ? s * 2.6 : 0, rb, R0, R0, lauf, cs); } const x = [s * W * .54, s * W * .93].map(v => art === 'n' ? v : v * 1.02 + s * W * .06).sort((p, q) => p - q), rr = s > 0 ? [R0 - .0005, R0 - .011] : [R0 - .011, R0 - .0005]; M.block(x[0], x[1], a + o, a + o + d * .84, s * 1.5, rb - .006, ...rr, lauf, cs); } } }
  // Schrift auf der Flanke: zwei Gruppen heller Zeichen
  const hell = C('#55585d'), rs = ri + h * .5, mm = [1, .55, 1, .4, .8, 0, 1, .7, .45, 1]; for (const s of [-1, 1]) for (const g of [0, Math.PI]) mm.forEach((b, i) => { if (!b) return; const a = g - .32 + i * .068, w = .022 + b * .02, x = s * W * 1.006, hh = h * .11; const v = [[a, rs - hh], [a + w, rs - hh], [a + w, rs + hh * b], [a, rs + hh * b]].map(([q, r]) => M.v(x, r, q, [s, 0, 0], hell)); M.quad(...v); });
  return M;
}
/* Felgenhorn, Radmuttern, Nabendeckel, Ventil */
function felgenteile(M, art, B, c, stahl) {
  const W = .125 * B, ri = art === 'n' ? .252 : .216, hell = rgb('#b4b9be'), F = rgb(c || '#b9bcc2'), D = rgb('#1b1c1e');
  for (const s of [-1, 1]) { const L = [[s * W * .74, ri - .02, F], [s * W * .9, ri - .013, hell], [s * W * .97, ri - .006, hell], [s * W * .985, ri + .003, hell], [s * W * .95, ri + .009, F]]; if (s > 0) L.reverse(); M.dreh(L, 40);
    const zyl = (y, z, r, x0, x1, n, col) => { const k = [], e = s * x1, m = M.p.length / 3; M.p.push(e, y, z); M.n.push(s * 127, 0, 0); M.c.push(...col); for (let i = 0; i < n; i++) { const a = i / n * TAU, cy = Math.cos(a), cz = Math.sin(a), q = M.p.length / 3; M.p.push(e, y + cy * r, z + cz * r, e, y + cy * r, z + cz * r, s * x0, y + cy * r, z + cz * r); M.n.push(s * 127, 0, 0, 0, cy * 127, cz * 127, 0, cy * 127, cz * 127); M.c.push(...col, ...col, ...col); k.push(q); } for (let i = 0; i < n; i++) { const a = k[i], b = k[(i + 1) % n]; M.tri(m, a, b); M.quad(a + 1, b + 1, b + 2, a + 2); } };
    const xm = stahl ? .66 : .74; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + .3; zyl(Math.cos(a) * .05, Math.sin(a) * .05, .0095, W * .3, W * xm, 6, hell); } zyl(0, 0, .031, W * .3, W * (xm + .03), 16, D); zyl(0, 0, .02, W * .3, W * (xm + .05), 14, hell); zyl(ri - .028, .0, .0045, W * .5, W * .93, 6, D); }
}
/* alles an eine fertige Felge haengen */
export function radBauen(g, { art, hd, B = 1, farbe, c, stahl }) {
  const M = reifen(art, hd, B, farbe); if (hd) felgenteile(M, art, B, c, stahl); const A = g.attributes, n0 = A.position.count, n = n0 + M.p.length / 3, P = new Float32Array(n * 3), N = new Int8Array(n * 3), K = new Uint8Array(n * 3), I = new (n > 65535 ? Uint32Array : Uint16Array)(g.index.count + M.i.length);
  P.set(A.position.array); P.set(M.p, n0 * 3); N.set(A.normal.array); N.set(M.n.map(v => Math.round(v)), n0 * 3); K.set(A.color.array); K.set(M.c.map(v => Math.round(v)), n0 * 3); I.set(g.index.array); for (let i = 0; i < M.i.length; i++) I[g.index.count + i] = M.i[i] + n0;
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.BufferAttribute(N, 3, true)); o.setAttribute('color', new THREE.BufferAttribute(K, 3, true)); o.setIndex(new THREE.BufferAttribute(I, 1)); return o;
}
