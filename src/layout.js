/* Karte: Bezirke, Strassennetz, Bodenhoehe, Wasser und Routen. */
export const N = 5, P = 74, RH = 7, HALF = P * N / 2, BH = P / 2 - RH, SEA = -1.4;
export const roadC = i => -HALF + i * P, blockC = i => -HALF + P / 2 + i * P;
export const RAIL_X = roadC(1), RAIL0 = -760, RAIL1 = 250;
export const ZONES = [
  { id: 'rost', name: 'Rostviertel', i0: 0, i1: 4, j0: 0, j1: 4 },
  { id: 'strand', name: 'Strand', i0: 0, i1: 4, j0: 5, j1: 5 },
  { id: 'city', name: 'Innenstadt', i0: 0, i1: 4, j0: -6, j1: -3 },
  { id: 'hafen', name: 'Hafen', i0: 7, i1: 9, j0: 0, j1: 3 },
];
const M = 16; // Gehweg am Ufer
export const LAND = [
  { id: 'rost', x0: roadC(0) - M, x1: roadC(5) + M, z0: roadC(0) - M, z1: roadC(6) + M },
  { id: 'city', x0: roadC(0) - M, x1: roadC(5) + M, z0: roadC(-6) - M, z1: roadC(-2) + M },
  { id: 'hafen', x0: roadC(7) - M, x1: roadC(10) + M, z0: roadC(0) - M, z1: roadC(4) + M },
];
export const BEACH = { x0: LAND[0].x0, x1: LAND[0].x1, z0: LAND[0].z1, z1: LAND[0].z1 + 74 };
export const BOUNDS = { x0: -300, x1: 660, z0: -705, z1: 405 };
export const beachY = z => { const u = Math.min(1, Math.max(0, (z - BEACH.z0) / 74)); return .15 - u * u * 2.1 - u * 2.6; };

const W = 20, O = 4, OJ = 9, id = (i, j) => (i + O) + (j + OJ) * W, ex = new Uint8Array(W * 24), ez = new Uint8Array(W * 24), nd = new Uint8Array(W * 24), cell = new Uint8Array(W * 24);
const ok = (i, j) => i > -O && j > -OJ && i < W - O && j < 24 - OJ;
const addX = (i, j) => { ex[id(i, j)] = 1; nd[id(i, j)] = nd[id(i + 1, j)] = 1; }, addZ = (i, j) => { ez[id(i, j)] = 1; nd[id(i, j)] = nd[id(i, j + 1)] = 1; };
for (const z of ZONES) for (let i = z.i0; i <= z.i1; i++) for (let j = z.j0; j <= z.j1; j++) { cell[id(i, j)] = 1; addX(i, j); addX(i, j + 1); addZ(i, j); addZ(i + 1, j); }
export const BRIDGES = [[3, -2, 1], [3, -1, 1], [5, 2, 0], [6, 2, 0], [5, -3, 0], [6, -3, 0], [7, -3, 1], [7, -2, 1], [7, -1, 1]];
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

export function onRoad(x, z) {
  const u = (x + HALF) / P, v = (z + HALF) / P, ni = Math.round(u), nj = Math.round(v), dx = Math.abs(u - ni) * P, dz = Math.abs(v - nj) * P;
  if (dx < RH && (hasZ(ni, Math.floor(v)) || (dz < RH && isNode(ni, nj)))) return true;
  return dz < RH && hasX(Math.floor(u), nj);
}
export const landAt = (x, z) => LAND.find(r => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1);
export function floorAt(x, z) {
  if (onRoad(x, z)) return 0; if (landAt(x, z)) return .15;
  if (z >= BEACH.z0 && x > BEACH.x0 && x < BEACH.x1 && z < BEACH.z1) return beachY(z);
  return -6;
}
export function zoneAt(x, z) { const l = landAt(x, z); if (l) return l.id === 'rost' && z > roadC(5) + 4 ? ZONES[1] : ZONES.find(q => q.id === l.id); if (z >= BEACH.z0 && Math.abs(x) < 215) return ZONES[1]; return { id: 'wasser', name: onRoad(x, z) ? 'Brücke' : 'Wasser' }; }

/* ---------- Routen ---------- */
export function nearEdge(x, z) {
  let b = null, bd = 1e9;
  for (const [i, j, a] of EDGES) { const ax = roadC(i), az = roadC(j), t = Math.min(P, Math.max(0, a ? z - az : x - ax)), px = a ? ax : ax + t, pz = a ? az + t : az, d = Math.hypot(px - x, pz - z); if (d < bd) { bd = d; b = { i, j, a, t, x: px, z: pz, d }; } }
  return b;
}
const cache = new Map();
export function distMap(e) { // Entfernung aller Knoten zum Punkt auf Kante e
  const k = `${e.i},${e.j},${e.a},${Math.round(e.t / 18)}`; if (cache.has(k)) return cache.get(k); if (cache.size > 60) cache.clear();
  const D = new Float32Array(W * 24).fill(1e9), q = [[e.i, e.j, e.t], [e.i + (e.a ? 0 : 1), e.j + (e.a ? 1 : 0), P - e.t]]; for (const [i, j, d] of q) D[id(i, j)] = d;
  while (q.length) { let m = 0; for (let s = 1; s < q.length; s++) if (q[s][2] < q[m][2]) m = s; const [i, j, d] = q.splice(m, 1)[0]; if (d > D[id(i, j)]) continue; for (const w of DIRS) if (edge(i, j, w)) { const n = id(i + w[0], j + w[1]); if (d + P < D[n]) { D[n] = d + P; q.push([i + w[0], j + w[1], d + P]); } } }
  D.at2 = (i, j) => D[id(i, j)]; cache.set(k, D); return D;
}
export function route(x0, z0, x1, z1) { // Punkte entlang der Strassen
  const a = nearEdge(x0, z0), b = nearEdge(x1, z1), pts = [[x0, z0], [a.x, a.z]];
  if (!(a.i === b.i && a.j === b.j && a.a === b.a)) { const D = distMap(b); let i = a.i, j = a.j; const i2 = a.i + (a.a ? 0 : 1), j2 = a.j + (a.a ? 1 : 0); if (D.at2(i2, j2) + P - a.t < D.at2(i, j) + a.t) { i = i2; j = j2; }
    for (let k = 0; k < 60; k++) { pts.push([roadC(i), roadC(j)]); if ((i === b.i && j === b.j) || (i === b.i + (b.a ? 0 : 1) && j === b.j + (b.a ? 1 : 0))) break; let best = null, bd = D.at2(i, j); for (const w of DIRS) if (edge(i, j, w) && D.at2(i + w[0], j + w[1]) < bd) { bd = D.at2(i + w[0], j + w[1]); best = w; } if (!best) break; i += best[0]; j += best[1]; } }
  pts.push([b.x, b.z], [x1, z1]); return pts;
}
export const pathLen = p => { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; };
