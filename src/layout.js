/* Karte: Bezirke, Strassennetz, Bodenhoehe, Wasser und Routen. */
import { B as BIEG, hin, her, zuPlan, hinR } from './biegen.js';
import { westFloor, westRoad, inWest, nodes as WN, edges as WE, nearSample, project, VILLA } from './net.js';
export const N = 5, P = 74, RH = 7, HALF = P * N / 2, BH = P / 2 - RH, SEA = -1.4;
export const roadC = i => -HALF + i * P, blockC = i => -HALF + P / 2 + i * P;
export const RAIL_X = roadC(1), RAIL0 = -760, RAIL1 = 250;
export const ZONES = [
  { id: 'rost', name: 'Rostviertel', i0: 0, i1: 4, j0: 0, j1: 4 },
  { id: 'strand', name: 'Strand', i0: 0, i1: 4, j0: 5, j1: 5 },
  { id: 'city', name: 'Innenstadt', i0: 0, i1: 4, j0: -6, j1: -3 },
  { id: 'hafen', name: 'Hafen', i0: 7, i1: 9, j0: 0, j1: 3 },
];
const WZ = { alt: { id: 'altstadt', name: 'Altstadt' }, dorf: { id: 'dorf', name: 'Talheim' }, villa: { id: 'villen', name: 'Villenhügel' }, wald: { id: 'wald', name: 'Nordwald' }, bahn: { id: 'bahn', name: 'Stadtautobahn' } };
const M = 16; // Gehweg am Ufer
export const LAND = [
  { id: 'rost', x0: roadC(0) - M, x1: roadC(5) + M, z0: roadC(0) - M, z1: roadC(6) + M },
  { id: 'city', x0: roadC(0) - M, x1: roadC(5) + M, z0: roadC(-6) - M, z1: roadC(-2) + M },
  { id: 'hafen', x0: roadC(7) - M, x1: roadC(10) + M, z0: roadC(0) - M, z1: roadC(4) + M },
  { id: 'flug', x0: 392, x1: 692, z0: -718, z1: -246 }, // Flughafen
  { id: 'pad', x0: 208, x1: 240, z0: 222, z1: 392 }, { id: 'padweg', x0: 200.9, x1: 208.1, z0: 250, z1: 258 }, // eigener Landeplatz
];
export const BEACH = { x0: LAND[0].x0, x1: LAND[0].x1, z0: LAND[0].z1, z1: LAND[0].z1 + 74 };
export const BOUNDS = { x0: -958, x1: 740, z0: -760, z1: 1040 };
export const beachY = z => { const u = Math.min(1, Math.max(0, (z - BEACH.z0) / 74)); return .15 - u * u * 2.1 - u * 2.6; };

const W = 20, O = 4, OJ = 9, id = (i, j) => (i + O) + (j + OJ) * W, ex = new Uint8Array(W * 24), ez = new Uint8Array(W * 24), nd = new Uint8Array(W * 24), cell = new Uint8Array(W * 24);
const ok = (i, j) => i > -O && j > -OJ && i < W - O && j < 24 - OJ;
const addX = (i, j) => { ex[id(i, j)] = 1; nd[id(i, j)] = nd[id(i + 1, j)] = 1; }, addZ = (i, j) => { ez[id(i, j)] = 1; nd[id(i, j)] = nd[id(i, j + 1)] = 1; };
for (const z of ZONES) for (let i = z.i0; i <= z.i1; i++) for (let j = z.j0; j <= z.j1; j++) { cell[id(i, j)] = 1; addX(i, j); addX(i, j + 1); addZ(i, j); addZ(i + 1, j); }
export const BRIDGES = [[3, -2, 1], [3, -1, 1], [5, 2, 0], [6, 2, 0], [5, -3, 0], [6, -3, 0], [7, -3, 1], [7, -2, 1], [7, -1, 1], /* Flughafen: Bruecke und Ringstrasse */ [7, -3, 0], [8, -3, 0], [8, -4, 0], [8, -4, 1], [9, -4, 1]];
for (const [i, j, a] of BRIDGES) a ? addZ(i, j) : addX(i, j);
export const isCell = (i, j) => ok(i, j) && !!cell[id(i, j)];
export const isNode = (i, j) => ok(i, j) && !!nd[id(i, j)];
export const hasX = (i, j) => ok(i, j) && !!ex[id(i, j)], hasZ = (i, j) => ok(i, j) && !!ez[id(i, j)];
export const edge = (i, j, d) => d[0] ? hasX(d[0] > 0 ? i : i - 1, j) : hasZ(i, d[1] > 0 ? j : j - 1);
export const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export const degree = (i, j) => DIRS.reduce((n, d) => n + (edge(i, j, d) ? 1 : 0), 0);
export const EDGES = [], NODES = [], CELLS = [];
for (let j = -OJ + 1; j < 24 - OJ; j++) for (let i = -O + 1; i < W - O; i++) { if (hasX(i, j)) EDGES.push([i, j, 0]); if (hasZ(i, j)) EDGES.push([i, j, 1]); if (isNode(i, j)) NODES.push([i, j]); if (isCell(i, j)) CELLS.push([i, j]); }
export const isBridge = (i, j, a) => BRIDGES.some(b => b[0] === i && b[1] === j && b[2] === a);
export const signal = (i, j) => degree(i, j) === 4;

/* Runde Bordstein-Ecken */
export const ECK = 2.4, eckeRund = (i, j, sx, sz) => hasZ(i + (sx > 0 ? 1 : 0), j) && hasX(i, j + (sz > 0 ? 1 : 0));
/* Brueckenkoepfe am Westrand: [Mitte z, halbe Breite] */
export const KOPF = [[-37, 7], [-481, 9.75]];
export const KOPFS = [[555, 9.75]]; // Autobahn zur Insel beginnt an der Suedkante des Hafens
export const imKopf = (x, z) => z > 117.9 && z < 129.1 && KOPFS.some(k => Math.abs(x - k[0]) < k[1]) || x < -191.9 && x > -203.1 && KOPF.some(k => Math.abs(z - k[0]) < k[1]);
export const onRoad = (x, z) => BIEG.an ? strasseP(...her(x, z)) : strasseP(x, z);
/* dasselbe im Planraster */
function strasseP(x, z) {
  if (inWest(x, z)) return westRoad(x, z); if (imKopf(x, z)) return true;
  const u = (x + HALF) / P, v = (z + HALF) / P, ni = Math.round(u), nj = Math.round(v), dx = Math.abs(u - ni) * P, dz = Math.abs(v - nj) * P;
  if (dx >= RH && dz >= RH && dx < RH + ECK && dz < RH + ECK && Math.hypot(RH + ECK - dx, RH + ECK - dz) > ECK) return hasZ(ni, Math.floor(v)) && hasX(Math.floor(u), nj);
  if (dx < RH && (hasZ(ni, Math.floor(v)) || (dz < RH && isNode(ni, nj)))) return true;
  return dz < RH && hasX(Math.floor(u), nj);
}
const landP = (x, z) => LAND.find(r => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1);
export const landAt = (x, z) => landP(...zuPlan(x, z));
/* Meeresboden vor dem Strand laeuft sanft aus */
export const tiefY = z => z < BEACH.z1 ? beachY(z) : Math.max(-6, beachY(BEACH.z1) - (z - BEACH.z1) * .1);
export function floorAt(x, z, y) {
  if (inWest(x, z)) return westFloor(x, z, y);
  if (BIEG.an) [x, z] = her(x, z); if (strasseP(x, z)) return 0; if (landP(x, z)) return .15;
  if (z >= BEACH.z0 && x > BEACH.x0 && x < BEACH.x1) return tiefY(z);
  return -6;
}
export function zoneAt(x, z) { if (inWest(x, z)) { if (z > 425 || x > 215) { const q = nearSample(x, z, 11); return q && q.e.kind === 'br' ? { id: 'inselbahn', name: 'Kronenbrücke' } : q && q.e.kind === 'mw' && q.br ? { id: 'inselbahn', name: 'Inselautobahn' } : Math.hypot(x + 755, z - 835) < 200 ? { id: 'insel', name: 'Kroneninsel' } : { id: 'wasser', name: 'Wasser' }; } const q = nearSample(x, z, 11); if (q && (q.e.kind === 'mw' || q.e.kind === 'br')) return q.e.kind === 'mw' ? WZ.bahn : { id: 'wasser', name: 'Westbrücke' }; if (x > -318 && floorAt(x, z) < -1) return { id: 'wasser', name: 'Wasser' }; return Math.hypot(x - VILLA.x, z - VILLA.z) < 200 && z < -150 ? WZ.villa : z < -150 ? WZ.wald : z > 95 || x < -620 ? WZ.dorf : WZ.alt; }
  if (BIEG.an) [x, z] = her(x, z); const l = landP(x, z); if (l && l.id === 'flug') return { id: 'flughafen', name: 'Flughafen' }; if (l && l.id[0] === 'p') return { id: 'landeplatz', name: 'Landeplatz' }; if (x > 385 && z < -380 && z > -500 && strasseP(x, z)) return { id: 'flughafen', name: 'Flughafen' }; if (l) return l.id === 'rost' && z > roadC(5) + 4 ? ZONES[1] : ZONES.find(q => q.id === l.id); if (z >= BEACH.z0 && Math.abs(x) < 215) return ZONES[1]; return { id: 'wasser', name: strasseP(x, z) ? 'Brücke' : 'Wasser' }; }

/* ---------- Routen ---------- */
export function nearEdge(x, z) {
  let b = null, bd = 1e9; const X = x, Z = z; if (BIEG.an) [x, z] = her(x, z);
  for (const [i, j, a] of EDGES) { const ax = roadC(i), az = roadC(j), t = Math.min(P, Math.max(0, a ? z - az : x - ax)), px = a ? ax : ax + t, pz = a ? az + t : az, d = Math.hypot(px - x, pz - z); if (d < bd) { bd = d; b = { i, j, a, t, x: px, z: pz, d }; } }
  if (BIEG.an) { [b.x, b.z] = hin(b.x, b.z); b.d = Math.hypot(b.x - X, b.z - Z); }
  return b;
}
const cache = new Map();
export function distMap(e) { // Entfernung aller Knoten zum Punkt auf Kante e
  const k = `${e.i},${e.j},${e.a},${Math.round(e.t / 18)}`; if (cache.has(k)) return cache.get(k); if (cache.size > 60) cache.clear();
  const D = new Float32Array(W * 24).fill(1e9), q = [[e.i, e.j, e.t], [e.i + (e.a ? 0 : 1), e.j + (e.a ? 1 : 0), P - e.t]]; for (const [i, j, d] of q) D[id(i, j)] = d;
  while (q.length) { let m = 0; for (let s = 1; s < q.length; s++) if (q[s][2] < q[m][2]) m = s; const [i, j, d] = q.splice(m, 1)[0]; if (d > D[id(i, j)]) continue; for (const w of DIRS) if (edge(i, j, w)) { const n = id(i + w[0], j + w[1]); if (d + P < D[n]) { D[n] = d + P; q.push([i + w[0], j + w[1], d + P]); } } }
  D.at2 = (i, j) => D[id(i, j)]; cache.set(k, D); return D;
}
/* gemeinsamer Wegegraph: Raster und Westufer */
const GW = { W0: [0, 2], W1: [0, -4], A0: [10, 4] }; let graph, grade;
const build = () => { graph = new Map(); const add = (a, b, L, m) => { let l = graph.get(a); if (!l) graph.set(a, l = []); l.push([b, L, m]); }, gk = (i, j) => i + ',' + j; for (const [i, j, a] of EDGES) { const k = gk(i, j), n = gk(i + (a ? 0 : 1), j + (a ? 1 : 0)); add(k, n, P, null); add(n, k, P, null); } const wk = n => GW[n] ? gk(...GW[n]) : n; for (const e of WE) { const c = e.len * (13 / Math.max(6, e.v)); add(wk(e.a), wk(e.b), c, [e, 1]); if (!e.one) add(wk(e.b), wk(e.a), c, [e, -1]); } grade = new Map(); const v = new Map(); for (const [k, l] of graph) for (const [n] of l) for (const [a, b] of [[k, n], [n, k]]) { if (!v.has(a)) v.set(a, new Set()); v.get(a).add(b); } for (const [k, q] of v) grade.set(k, q.size); };
const npos = k => WN[k] ? [WN[k].x, WN[k].z] : hin(...k.split(',').map(Number).map(roadC)), gkey = (i, j) => i + ',' + j;
const anchor = (x, z) => { if (inWest(x, z)) { const q = nearSample(x, z, 60) || nearSample(x, z, 400), e = q.e, p = project(q, x, z), s = Math.min(e.len, Math.max(0, p.s)), wk = n => GW[n] ? gkey(...GW[n]) : n; const c = 13 / Math.max(6, e.v); return { x: q.x, z: q.z, w: e, s, ends: [[wk(e.a), s * c, e.one ? null : -1, -q.tx, -q.tz], [wk(e.b), (e.len - s) * c, 1, q.tx, q.tz]] }; } const e = nearEdge(x, z); const px = roadC(e.i) + (e.a ? 0 : e.t), pz = roadC(e.j) + (e.a ? e.t : 0), [tx, tz] = hinR(px, pz, e.a ? 0 : 1, e.a ? 1 : 0); return { x: e.x, z: e.z, e, px, pz, ends: [[gkey(e.i, e.j), e.t, 0, -tx, -tz], [gkey(e.i + (e.a ? 0 : 1), e.j + (e.a ? 1 : 0)), P - e.t, 0, tx, tz]] }; };
/* Zwischenpunkte einer geschwungenen Strasse (ohne Anfang und Ende), a und b im Plan */
const bogen = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 9), o = []; for (let k = 1; k < n; k++) o.push(hin(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n)); return o; }, plan = k => k.split(',').map(Number).map(roadC);
const poly = (e, s0, s1) => { const o = [], a = Math.min(s0, s1), b = Math.max(s0, s1); for (let i = 0; i < e.p.length; i += 3) if (e.p[i].s > a && e.p[i].s < b) o.push([e.p[i].x, e.p[i].z]); return s1 < s0 ? o.reverse() : o; };
export function route(x0, z0, x1, z1, dir) { // Punkte entlang der Strassen; kn: Kreuzungen darin (Stelle, Zahl der Strassen, Strasse davor und danach); dir: Fahrtrichtung, damit man nicht unnoetig wenden muss
  if (!graph) build(); const a = anchor(x0, z0), b = anchor(x1, z1), pts = [[x0, z0], [a.x, a.z]], kn = pts.kn = [];
  const same = a.w ? a.w === b.w && (!a.w.one || b.s >= a.s) : b.e && a.e.i === b.e.i && a.e.j === b.e.j && a.e.a === b.e.a;
  if (same) { if (a.w) pts.push(...poly(a.w, a.s, b.s)); else pts.push(...bogen([a.px, a.pz], [b.px, b.pz])); }
  else { const D = new Map(), F = new Map(), q = [], done = new Set(); for (const [k, d, w, tx, tz] of a.ends) if (w !== null) { D.set(k, d + (dir && tx * dir[0] + tz * dir[1] < -.3 ? 70 : 0)); q.push(k); }
    while (q.length) { let m = 0; for (let s = 1; s < q.length; s++) if (D.get(q[s]) < D.get(q[m])) m = s; const k = q.splice(m, 1)[0]; if (done.has(k)) continue; done.add(k); for (const [n, L, e] of graph.get(k) || []) { const d = D.get(k) + L; if (d < (D.get(n) ?? 1e9)) { D.set(n, d); F.set(n, [k, e]); q.push(n); } } }
    let be = null, bd = 1e9; b.ends.forEach(([k, d], i) => { if (b.w?.one && i === 1) return; const t = (D.get(k) ?? 1e9) + d; if (t < bd) { bd = t; be = [k, i]; } }); if (!be) { pts.push([x1, z1]); return pts; }
    const seq = []; let k = be[0]; while (F.has(k)) { const [f, e] = F.get(k); seq.push([k, e]); k = f; } if (a.w) pts.push(...poly(a.w, a.s, k === a.ends[0][0] ? 0 : a.w.len)); else pts.push(...bogen([a.px, a.pz], plan(k))); let vor = a.w || null; const kp = (n, e) => { kn.push({ i: pts.length, deg: grade.get(n) || 0, a: vor, b: e }); pts.push(npos(n)); vor = e; }; seq.reverse(); kp(k, seq.length ? seq[0][1]?.[0] || null : b.w || null); for (let q = 0; q < seq.length; q++) { const [n, e] = seq[q]; if (e) pts.push(...poly(e[0], e[1] > 0 ? 0 : e[0].len, e[1] > 0 ? e[0].len : 0)); else pts.push(...bogen(plan(q ? seq[q - 1][0] : k), plan(n))); kp(n, q < seq.length - 1 ? seq[q + 1][1]?.[0] || null : b.w || null); } if (b.w) pts.push(...poly(b.w, be[1] ? b.w.len : 0, b.s)); else pts.push(...bogen(plan(be[0]), [b.px, b.pz])); }
  pts.push([b.x, b.z], [x1, z1]); return pts;
}
export const pathLen = p => { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; };
