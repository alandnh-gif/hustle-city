/* Westufer: Gelaende, geschwungene Strassen, Kreisverkehre, Autobahn mit Auffahrten, Bruecken, Tunnel. */
const { sin, cos, min, max, hypot, floor, abs, round, PI } = Math;
const cl = (v, a, b) => v < a ? a : v > b ? b : v, sm = (a, b, v) => { const t = cl((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const WEST = { x0: -985, x1: 680, z0: -668, z1: 1040 }; // Westufer und Kroneninsel
export const INSEL = { x: -755, z: 835, r: 180 };
export const RING = { x: -470, z: -20, r: 19 }, RING2 = { x: -575, z: 262, r: 16 }, RING3 = { x: -625, z: 815, r: 17 }, VILLA = { x: -697, z: -306, y: 44 };
const hill = (x, z, cx, cz, rx, rz, h) => { const d = ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2; return d < 1 ? h * (1 - d) ** 2 : 0; };
/* Kroneninsel: flach, mit Strand ringsum und einem Park auf dem Huegel */
function inselN(x, z) { const dx = x - INSEL.x, dz = z - INSEL.z, d = hypot(dx, dz); if (d > 240) return -6; const a = Math.atan2(dx, dz), e = INSEL.r + 9 * sin(a * 3 + 1) + 6 * sin(a * 5 + 2) - d; return e < 0 ? max(-6, e * .3 - .1) : min(1.9, e * .085 - .1) + sm(20, 55, e) * 1.5 + hill(x, z, -765, 888, 62, 40, 6) + .25 * sin(x * .05) * cos(z * .06); }
export function natural(x, z) {
  if (z > 430 || x > -203) return inselN(x, z);
  const e = min(-318 + 14 * sin(z * .013) + 8 * sin(z * .031) - x, z + 640 + 9 * sin(x * .03), 345 + 10 * sin(x * .024) - z);
  let h = e < 0 ? max(-6, e * .3 - .1) : min(1.9, e * .085 - .1);
  if (e > 0) { const k = sm(20, 90, e); h += k * (1.1 + 1.1 * sin(x * .021 + 1) * cos(z * .017) + .5 * sin(x * .05 + z * .04)); h += hill(x, z, VILLA.x, VILLA.z, 205, 190, 44) + hill(x, z, -405, -315, 92, 105, 31) + hill(x, z, -880, -40, 120, 190, 38) + hill(x, z, -560, -520, 170, 110, 26) + hill(x, z, -790, -560, 160, 120, 34); h += sm(-890, -985, x) * (46 + 14 * sin(z * .02) + 8 * sin(z * .05)); }
  return h;
}
/* Punkte: [x, z] folgt dem Gelaende, [x, z, y] feste Hoehe, 'Name' = Knoten */
const c1 = RING, c2 = RING2, c3 = RING3;
const N = { W0: [-185, -37, 0], W1: [-185, -481, 0], E: [c1.x + c1.r, c1.z, 2.4], N: [c1.x, c1.z - c1.r, 2.4], W: [c1.x - c1.r, c1.z, 2.4], S: [c1.x, c1.z + c1.r, 2.4], J1: [-384, -165, 6], J2: [-380, 95, 5.5], K1: [-478, -118], K2: [-474, 62], K3: [-700, -199, 19], K4: [-745, 130], K5: [-842, 180], K6: [-575, -5], K7: [-530, -24], V: [VILLA.x + 6, VILLA.z + 22, VILLA.y - .6], E2: [c2.x + c2.r, c2.z, 2.6], N2: [c2.x, c2.z - c2.r, 2.6], W2: [c2.x - c2.r, c2.z, 2.6], S2: [c2.x, c2.z + c2.r, 2.6], H: [-650, 318], A0: [555, 111, 0], E3: [c3.x + c3.r, c3.z, 3.2], N3: [c3.x, c3.z - c3.r, 3.2], W3: [c3.x - c3.r, c3.z, 3.2], S3: [c3.x, c3.z + c3.r, 3.2], I1: [-880, 842, 3.3], I2: [-750, 710, 3.3] };
const arc = (c, a, b) => { const o = []; for (let i = 1; i < 6; i++) { const t = a + (b - a) * i / 6; o.push([c.x + sin(t) * c.r, c.z + cos(t) * c.r, c === c1 ? 2.4 : c === c2 ? 2.6 : 3.2]); } return o; };
export const KIND = { mw: { hw: 9.2, lane: 5.2, v: 21 }, alt: { hw: 4.3, lane: 2.05, v: 8, walk: 2.4 }, land: { hw: 4, lane: 1.95, v: 13.5 }, berg: { hw: 4.1, lane: 2, v: 9.5 }, ramp: { hw: 4, lane: 1.9, v: 10 }, allee: { hw: 4.6, lane: 2.2, v: 10.5, walk: 2.6 }, dirt: { hw: 2.7, lane: 1.1, v: 7 }, gasse: { hw: 2, lane: .2, v: 5 }, ring: { hw: 5, lane: 0, v: 6.5, one: true }, br: { hw: 5.4, lane: 2.3, v: 12 } };
const DEF = [
  ['br', 'Westbrücke', ['W0', [-205, -37, 0], [-262, -35, 6.5], [-325, -26, 3.4], [-385, -14, 2.4], [-430, -17, 2.4], 'E']],
  ['mw', 'Stadtautobahn', ['W1', [-206, -481, 0], [-262, -484, 6.5], [-330, -481, 8], [-384, -455, 7.5], [-408, -400, 6.5], [-404, -335, 6], [-394, -250, 6], 'J1', [-371, -95, 8.2], [-367, -20, 9.9], [-371, 50, 7.4], 'J2', [-400, 160, 4.4], [-440, 222, 3.4], [-495, 256, 2.8], [-532, 262, 2.6], 'E2']],
  ['ring', 'Marktkreisel', ['E', ...arc(c1, PI / 2, PI), 'N']], ['ring', '', ['N', ...arc(c1, PI, PI * 1.5), 'W']], ['ring', '', ['W', ...arc(c1, PI * 1.5, PI * 2), 'S']], ['ring', '', ['S', ...arc(c1, 0, PI / 2), 'E']],
  ['ring', 'Dorfkreisel', ['E2', ...arc(c2, PI / 2, PI), 'N2']], ['ring', '', ['N2', ...arc(c2, PI, PI * 1.5), 'W2']], ['ring', '', ['W2', ...arc(c2, PI * 1.5, PI * 2), 'S2']], ['ring', '', ['S2', ...arc(c2, 0, PI / 2), 'E2']],
  ['alt', 'Turmgasse', ['N', [-472, -78], 'K1']], ['berg', 'Bergstraße', ['K1', [-492, -160], [-535, -192], [-590, -200], [-645, -204], 'K3', [-757, -219], [-791, -268], [-788, -330], [-748, -368], [-692, -378], [-638, -354], [-616, -306], [-638, -266], [-684, -256], [-692, -268], 'V']],
  ['alt', 'Marktstraße', ['W', 'K7', 'K6']], ['land', 'Talstraße', ['K6', [-620, 27], [-670, 40], [-722, 72], 'K4', [-738, 190], [-692, 236], [-632, 260], 'W2']],
  ['alt', 'Fischergasse', ['S', [-471, 30], 'K2']], ['land', 'Dorfstraße', ['K2', [-484, 110], [-510, 160], [-545, 203], [-571, 230], 'N2']],
  ['ramp', 'Auffahrt Altstadt', ['J1', [-398, -137], [-425, -120], [-452, -116], 'K1']], ['ramp', 'Auffahrt Süd', ['J2', [-396, 78], [-428, 64], [-455, 60], 'K2']],
  ['dirt', 'Feldweg', ['S2', [-592, 303], 'H', [-728, 302], [-800, 250], 'K5', [-852, 100], [-832, 20], [-792, -50], [-745, -115], [-708, -165], 'K3']], ['dirt', 'Hofweg', ['K4', [-795, 142], 'K5']],
  ['mw', 'Inselautobahn', ['A0', [555, 129, 0], [554, 165, 2.4], [549, 205, 5.6], [535, 246, 7.4], [508, 283, 8], [474, 312, 8], [440, 330, 8], [400, 349, 8], [340, 377, 8], [260, 414.7, 8], [160, 461.7, 8], [60, 508.7, 8], [-40, 555.7, 8], [-140, 602.8, 8], [-240, 649.8, 8], [-330, 692, 8], [-410, 729.7, 8], [-470, 758, 7.6], [-520, 781.5, 6], [-560, 799, 4.2], [-586, 809, 3.4], 'E3']],
  ['ring', 'Kronenkreisel', ['E3', ...arc(c3, PI / 2, PI), 'N3']], ['ring', '', ['N3', ...arc(c3, PI, PI * 1.5), 'W3']], ['ring', '', ['W3', ...arc(c3, PI * 1.5, PI * 2), 'S3']], ['ring', '', ['S3', ...arc(c3, 0, PI / 2), 'E3']],
  ['allee', 'Kronenallee', ['N3', [-630, 772], [-652, 742], [-692, 720], 'I2', [-808, 719], [-852, 754], [-876, 800], 'I1', [-869, 890], [-838, 931], [-788, 955], [-732, 958], [-684, 941], [-648, 908], [-629, 866], 'S3']], ['allee', 'Perlenweg', ['W3', [-690, 823], [-750, 834], [-820, 841], 'I1']],
  ['br', 'Kronenbrücke', ['I2', [-747, 688, 4.4], [-738, 652, 7.2], [-716, 590, 8], [-682, 510, 8], [-643, 430, 8], [-607, 366, 6.8], [-586, 326, 4.2], [-576.5, 300, 2.9], 'S2']],
  ['gasse', 'Katzengasse', ['K2', [-512, 52], [-542, 30], 'K6']], ['gasse', 'Schmiedgasse', ['K1', [-516, -100], [-538, -62], 'K7']],
];
export const nodes = {}, edges = [], samples = [];
for (const k in N) nodes[k] = { id: k, x: N[k][0], z: N[k][1], y: N[k][2] ?? max(.6, natural(N[k][0], N[k][1])), out: [] };
const DS = 2;
for (const [kind, name, P] of DEF) {
  const K = KIND[kind], C = P.map(p => typeof p === 'string' ? { n: p, x: nodes[p].x, z: nodes[p].z, y: nodes[p].y } : { x: p[0], z: p[1], y: p[2] }), n = C.length, fine = [];
  const at = i => i < 0 ? { x: 2 * C[0].x - C[1].x, z: 2 * C[0].z - C[1].z, y: C[0].y } : i >= n ? { x: 2 * C[n - 1].x - C[n - 2].x, z: 2 * C[n - 1].z - C[n - 2].z, y: C[n - 1].y } : C[i];
  for (let i = 0; i < n - 1; i++) { const [a, b, c, d] = [at(i - 1), C[i], C[i + 1], at(i + 2)], m = 40, q = (k, t) => { const t2 = t * t, t3 = t2 * t; return .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3); }; for (let s = 0; s < m; s++) { const t = s / m, u = t * t * (3 - 2 * t); fine.push({ x: q('x', t), z: q('z', t), y: b.y != null && c.y != null ? b.y + (c.y - b.y) * u : null, n: s ? null : b.n }); } if (i === n - 2) fine.push({ x: c.x, z: c.z, y: c.y ?? null, n: c.n }); }
  // Knoten teilen die Strasse in Kanten; jede Kante gleichmaessig abtasten
  let from = 0; for (let i = 1; i < fine.length; i++) if (fine[i].n) { const F = fine.slice(from, i + 1), D = [0]; for (let k = 1; k < F.length; k++) D.push(D[k - 1] + hypot(F[k].x - F[k - 1].x, F[k].z - F[k - 1].z)); const L = D[D.length - 1], m = max(2, round(L / DS)), e = { id: edges.length, kind, name: name || '', ...K, a: F[0].n, b: F[F.length - 1].n, len: L, p: [] };
    let k = 0; for (let s = 0; s <= m; s++) { const w = L * s / m; while (k < D.length - 2 && D[k + 1] < w) k++; const u = (w - D[k]) / (D[k + 1] - D[k] || 1), A = F[k], B = F[k + 1]; e.p.push({ x: A.x + (B.x - A.x) * u, z: A.z + (B.z - A.z) * u, y: A.y != null && B.y != null ? A.y + (B.y - A.y) * u : null, s: w }); }
    const p = e.p; p[0].y = nodes[e.a].y; p[m].y = nodes[e.b].y; const fix = p.map(q => q.y != null); for (const q of p) if (q.y == null) q.y = max(.5, natural(q.x, q.z)); // Hoehe glaetten, Enden fest
    for (let r = 0; r < 500; r++) for (let s = 1; s < m; s++) if (!fix[s]) p[s].y = (p[s - 1].y + p[s + 1].y) / 2;
    if (!['mw', 'br', 'ring'].includes(kind)) for (let s = 1; s < m; s++) for (const [nd, d] of [[e.a, p[s].s], [e.b, L - p[s].s]]) if (nd[0] !== 'J' && d < 15) { const y = nodes[nd].y; p[s].y = y + (p[s].y - y) * sm(3.5, 15, d); } // Kreuzungen liegen eben
    for (let s = 0; s <= m; s++) { const A = p[max(0, s - 1)], B = p[min(m, s + 1)], l = hypot(B.x - A.x, B.z - A.z) || 1, q = p[s]; q.tx = (B.x - A.x) / l; q.tz = (B.z - A.z) / l; q.e = e; q.k = s; const g = natural(q.x, q.z), nb = min(g, natural(q.x - q.tz * K.hw, q.z + q.tx * K.hw), natural(q.x + q.tz * K.hw, q.z - q.tx * K.hw)); q.br = q.y - nb > 3 && (kind === 'mw' || kind === 'br'); q.tu = kind === 'mw' && g - q.y > 8; samples.push(q); }
    e.st = L / m; edges.push(e); nodes[e.a].out.push([e, 1]); if (!K.one) nodes[e.b].out.push([e, -1]); from = i; }
}
/* Auffahrten: Autobahn liegt dort auf einem Damm und bekommt auf der Westseite eine Beschleunigungsspur (bw = Zusatzbreite), die Rampe muendet trichterfoermig */
export const SPURL = 56, SPURB = 4;
for (const q of samples) { q.bw = 0; if (q.e.kind === 'mw') for (const [k, s] of [[q.e.a, q.s], [q.e.b, q.e.len - q.s]]) if (k[0] === 'J' && s < SPURL + 4) { q.br = false; q.auf = true; q.bw = max(q.bw, SPURB * cl((SPURL - s) / 30, 0, 1)); }
  if (q.e.kind === 'ramp') { const s = q.e.a[0] === 'J' ? q.s : q.e.len - q.s; q.bw = 11 * cl(1 - (s - 11) / 26, 0, 1) ** 2 * cl((s - 3) / 6, 0, 1); q.muend = s < 38; } }
/* halbe Fahrbahnbreite an dieser Stelle; lat > 0 = Westseite der Autobahn */
/* Die Auffahrt schmiegt sich an die Fahrbahn der Autobahn an: ohne das stuende dort eine Kante */
const MWJ = samples.filter(q => q.auf);
export function oberY(q, x, z, y) { if (q.e.kind !== 'ramp') return y; const sj = q.e.a[0] === 'J' ? q.s : q.e.len - q.s; if (sj > 60) return y; let b = null, bd = 2500; for (const o of MWJ) { const d = (o.x - x) ** 2 + (o.z - z) ** 2; if (d < bd) { bd = d; b = o; } } if (!b) return y; const p = project(b, x, z), w = max(sm(.5, 15, abs(p.lat) - breite(b, p.lat)), sm(36, 58, sj)); return p.y + (y - p.y) * w; }
export const breite = (q, lat) => q.e.hw + (q.e.kind === 'mw' ? lat > 0 ? q.bw : 0 : q.bw);
/* Suche nach nahen Strassenpunkten */
const SC = 14, sh = new Map(); for (const q of samples) { const k = floor(q.x / SC) * 5000 + floor(q.z / SC); let c = sh.get(k); if (!c) sh.set(k, c = []); c.push(q); }
export function nearSample(x, z, r = 14, f) { let b = null, bd = r * r; const i = floor(x / SC), j = floor(z / SC), n = Math.ceil(r / SC); for (let a = -n; a <= n; a++) for (let c = -n; c <= n; c++) { const l = sh.get((i + a) * 5000 + j + c); if (l) for (const q of l) { if (f && !f(q)) continue; const d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < bd) { bd = d; b = q; } } } return b; }
/* genauer Bezug zur Kante: Laengs- und Querlage, Hoehe */
export function project(q, x, z) { const u = (x - q.x) * q.tx + (z - q.z) * q.tz, p = q.e.p, o = p[cl(q.k + (u > 0 ? 1 : -1), 0, p.length - 1)], t = cl(abs(u) / q.e.st, 0, 1); return { u, lat: (x - q.x) * -q.tz + (z - q.z) * q.tx, y: q.y + (o.y - q.y) * t, s: q.s + u }; }
/* Hoehenraster: Gelaende, an Strassen eingeebnet */
export const HC = 2.5, HS = Math.ceil((WEST.x1 - WEST.x0) / HC) + 1, HT = Math.ceil((WEST.z1 - WEST.z0) / HC) + 1, HG = new Float32Array(HS * HT), RD = new Float32Array(HS * HT).fill(99); // RD: Abstand zum Strassenrand
{ const RY = new Float32Array(HS * HT); for (const q of samples) { if (q.br || q.tu) continue; const w = q.e.hw + q.bw + (q.e.walk || 0) + 1.2, R = w + 17, i0 = max(0, floor((q.x - R - WEST.x0) / HC)), i1 = min(HS - 1, Math.ceil((q.x + R - WEST.x0) / HC)), j0 = max(0, floor((q.z - R - WEST.z0) / HC)), j1 = min(HT - 1, Math.ceil((q.z + R - WEST.z0) / HC)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = WEST.x0 + i * HC, z = WEST.z0 + j * HC, d = hypot(x - q.x, z - q.z) - w, k = j * HS + i; if (d < RD[k]) { RD[k] = d; RY[k] = oberY(q, x, z, project(q, x, z).y); } } }
  for (let j = 0; j < HT; j++) for (let i = 0; i < HS; i++) { const k = j * HS + i, g = natural(WEST.x0 + i * HC, WEST.z0 + j * HC); HG[k] = RD[k] < 16 ? RY[k] + (g - RY[k]) * sm(0, 16, RD[k]) : g; }
  // Ueber dem Tunnel liegt der Hang immer ueber der Roehre, sonst klafft dort ein Loch im Berg
  for (const e of edges) { const T = e.p.filter(q => q.tu); if (!T.length) continue; const a = T[0].k, b = T[T.length - 1].k; for (const q of e.p) { if (q.k < a || q.k > b) continue; const R = e.hw + 9; for (let j = floor((q.z - R - WEST.z0) / HC); j <= (q.z + R - WEST.z0) / HC; j++) for (let i = floor((q.x - R - WEST.x0) / HC); i <= (q.x + R - WEST.x0) / HC; i++) { const x = WEST.x0 + i * HC, z = WEST.z0 + j * HC, p = project(q, x, z), l = abs(p.lat); if (abs(p.u) > 1.3 || l > e.hw + 8) continue; const k = j * HS + i, y = q.y + 8.2 - sm(e.hw + 3.5, e.hw + 8, l) * 5; if (HG[k] < y) { HG[k] = y; RD[k] = max(RD[k], 3); } } } for (const o of [a - 2, a - 1, b + 1, b + 2]) if (e.p[o]) e.p[o].tu = true; }
}
export const PADS = [];
let HG0 = null;
export function pad(x, z, rx, rz, a = 0, y, edge = 7) { HG0 ||= HG.slice(); const c = cos(a), s = sin(a); y = y ?? westH(x, z); PADS.push([x, z, rx, rz, a, y, edge]); const R = hypot(rx, rz) + edge; for (let j = max(0, floor((z - R - WEST.z0) / HC)); j <= min(HT - 1, (z + R - WEST.z0) / HC); j++) for (let i = max(0, floor((x - R - WEST.x0) / HC)); i <= min(HS - 1, (x + R - WEST.x0) / HC); i++) { const dx = WEST.x0 + i * HC - x, dz = WEST.z0 + j * HC - z, u = abs(dx * c - dz * s) - rx, v = abs(dx * s + dz * c) - rz, d = max(u, v, 0), k = j * HS + i; if (d < edge && RD[k] > 0) { const w = 1 - sm(0, edge, d); HG[k] += (y - HG[k]) * w * sm(-.1, 2.5, RD[k]); } } return y; }
/* Alle Bauplaetze zusammen neu rechnen: unter jedem Haus exakt eben (auch wenn Nachbarn hoeher stehen), dazwischen weich */
export function padsFertig() {
  const S = new Float32Array(HS * HT), V = new Float32Array(HS * HT), IN = new Float32Array(HS * HT).fill(1e9), IY = new Float32Array(HS * HT);
  for (const [x, z, rx, rz, a, y, edge] of PADS) { const c = cos(a), s = sin(a), R = hypot(rx, rz) + edge + 3; for (let j = max(0, floor((z - R - WEST.z0) / HC)); j <= min(HT - 1, (z + R - WEST.z0) / HC); j++) for (let i = max(0, floor((x - R - WEST.x0) / HC)); i <= min(HS - 1, (x + R - WEST.x0) / HC); i++) { const dx = WEST.x0 + i * HC - x, dz = WEST.z0 + j * HC - z, u = abs(dx * c - dz * s) - rx, v = abs(dx * s + dz * c) - rz, d = max(u, v), k = j * HS + i; if (d < 1.9 && d < IN[k]) { IN[k] = d; IY[k] = y; } const w = 1 - sm(0, edge, max(0, d - 1.9)); if (w > 0) { S[k] += w; V[k] += w * y; } } }
  for (let k = 0; k < HG.length; k++) { if (!S[k]) { HG[k] = HG0[k]; continue; } const g = HG0[k], w = min(1, S[k]), t = IN[k] < 1e8 ? IY[k] : g + (V[k] / S[k] - g) * w; HG[k] = RD[k] <= 0 ? g : g + (t - g) * sm(-.1, 2.5, RD[k]); }
}
export function westH(x, z) { const u = (x - WEST.x0) / HC, v = (z - WEST.z0) / HC; if (u < 0 || v < 0 || u >= HS - 1 || v >= HT - 1) return -6; const i = floor(u), j = floor(v), a = u - i, b = v - j, k = j * HS + i; return (HG[k] * (1 - a) + HG[k + 1] * a) * (1 - b) + (HG[k + HS] * (1 - a) + HG[k + HS + 1] * a) * b; }
/* Bruecke/Tunnel als zweite Ebene. y = Hoehe des Fragenden */
export function layer(x, z, y) { if ((x > -192 || x < -520) && z < 117) return null; const q = nearSample(x, z, 13, q => q.br || q.tu); if (!q) return null; const p = project(q, x, z); if (abs(p.lat) > q.e.hw + .5 || abs(p.u) > 1.6) return null; if (y === undefined ? q.tu || westH(q.x, q.z) > -.5 : q.br ? y < p.y - 1.7 : y > p.y + 5.6) return null; return { y: p.y, q, p }; }
/* Hoehe genau auf der gezeichneten Fahrbahn: bei mehreren Strassen uebereinander gilt die oberste */
export const RANK = { dirt: 0, gasse: .012, mw: .022, br: .032, ramp: .042, land: .052, berg: .052, allee: .06, alt: .064, ring: .078 };
const bE = new Int32Array(edges.length), bD = new Float32Array(edges.length), bQ = []; let bN = 0;
export function fahrY(x, z) {
  const u = round((x - WEST.x0) / HC), v = round((z - WEST.z0) / HC); if (u < 0 || v < 0 || u >= HS || v >= HT || RD[v * HS + u] > 2.6) return null; const g = westH(x, z); bN++; const L = []; const i = floor(x / SC), j = floor(z / SC);
  for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) { const l = sh.get((i + a) * 5000 + j + c); if (l) for (const q of l) { if (q.br || q.tu) continue; const k = q.e.id, d = (q.x - x) ** 2 + (q.z - z) ** 2; if (bE[k] !== bN) { bE[k] = bN; bD[k] = 1e9; L.push(k); } if (d < bD[k]) { bD[k] = d; bQ[k] = q; } } }
  let h = null; for (const k of L) { const q = bQ[k], p = project(q, x, z); if (abs(p.lat) > breite(q, p.lat) + .02 || abs(p.u) > q.e.st * .8 && !(q.k > 0 && q.k < q.e.p.length - 1)) continue; const y = oberY(q, x, z, p.y) + RANK[q.e.kind]; if (abs(y - g) < 2 && (h === null || y > h)) h = y; }
  return h;
}
export function westFloor(x, z, y) { const l = layer(x, z, y); if (l) return l.y + RANK[l.q.e.kind]; if (x >= WEST.x1) return -6; const f = fahrY(x, z); return f === null ? westH(x, z) : f; }
export const inWest = (x, z) => x < -203 || z > 425 || x > 215 && z > 129 && !(x < 241 && z > 221 && z < 393); /* ausgenommen: Landeplatz am Strand */
/* Leitplanken und Tunnelwaende: Kreis r zurueckschieben */
export function railPush(x, z, r, y) { if (z < 117 && (x > -203 || x < -560)) return null; const l = layer(x, z, y); let q = l?.q; if (!q) { q = nearSample(x, z, 11, q => q.e.kind === 'mw' && !q.br && !q.tu && abs(q.y - y) < 2.5); if (!q) return null; const e = q.e, p = project(q, x, z); if (q.auf && p.lat > 0) return null; if (min(q.s, e.len - q.s) < 26 || abs(p.lat) > e.hw + 1.2) return null; const lim = e.hw - .1 - r, o = abs(p.lat); if (o <= lim || o > e.hw + .3) return mid(q, p, r); return [-q.tz * Math.sign(p.lat) * (lim - o), q.tx * Math.sign(p.lat) * (lim - o)]; }
  if (min(q.s, q.e.len - q.s) < 30) { const nd = q.s < 30 ? q.e.a : q.e.b; if (nd[0] === 'J' && nearSample(x, z, 9, o => o.e.kind === 'ramp')) return null; }
  const e = q.e, p = l.p, lim = e.hw - .12 - r, o = abs(p.lat); if (o > lim) return [-q.tz * Math.sign(p.lat) * (lim - o), q.tx * Math.sign(p.lat) * (lim - o)]; return mid(q, p, r); }
const mid = (q, p, r) => { if (q.e.kind !== 'mw' || min(q.s, q.e.len - q.s) < 30 || r > 3) return null; const o = abs(p.lat), lim = .3 + r; if (o >= lim) return null; const g = Math.sign(p.lat) || 1; return [-q.tz * g * (lim - o), q.tx * g * (lim - o)]; };
export const westRoad = (x, z) => { const q = nearSample(x, z, 12); if (!q) return false; const l = project(q, x, z).lat; if (abs(l) < breite(q, l)) return true; const o = nearSample(x, z, 15, o => o.e !== q.e && o.bw > 0); if (!o) return false; const m = project(o, x, z).lat; return abs(m) < breite(o, m); };
/* Punkt auf Kante e bei Strecke s in Richtung d, um lane nach rechts versetzt */
export function along(e, d, s, lane) { const L = e.len, w = cl(d > 0 ? s : L - s, 0, L), i = min(e.p.length - 2, floor(w / e.st)), t = w / e.st - i, A = e.p[i], B = e.p[i + 1], tx = (A.tx + (B.tx - A.tx) * t) * d, tz = (A.tz + (B.tz - A.tz) * t) * d; return [A.x + (B.x - A.x) * t - tz * lane, A.z + (B.z - A.z) * t + tx * lane, tx, tz, A.y + (B.y - A.y) * t]; }
