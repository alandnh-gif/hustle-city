/* Rostviertel: 5x5 Bloecke auf einer Halbinsel, dazu Skyline, Villenhuegel, Himmel und Kollision. */
import { merke } from './gras.js';
import * as THREE from 'three';
import { SIGNS, NEONS } from './textures.js';
import { SPUR } from './road.js';
import { col, rng, mat4, BOX, SPH, cylG, clamp, lerp, hyp, TAU, noise3 } from './util.js';

export * from './layout.js';
import { floorAt, BOUNDS, SEA } from './layout.js';
import { inWest, railPush } from './net.js';
import { B as BIEG, gebogen, hin, her, jac, biege, biegeL, hinH, hinP } from './biegen.js';
import { Models } from './models.js';
import { shopRoom, isShop } from './shops.js';
export const PLACES = {};
const NOCAST = new Set(['vorfeld', 'asphalt', 'paving', 'grass', 'dirt', 'concrete', 'mark', 'decal', 'spur', 'bord', 'glass', 'neon', 'far', 'rand', 'pool', 'sand', 'nsign', 'inn', 'floorT', 'floorW', 'waren', 'innlamp', 'shopfar']);
const MIRROR = new Set(['brick', 'plaster', 'panel', 'tower', 'grid', 'nsign', 'shop', 'sign', 'lamp', 'neon', 'far', 'metal', 'stahl', 'concrete', 'sockel']);
const FARM = new Set(['far', 'tower', 'grid', 'nsign']), NEAR = new Set(['prop', 'decal', 'spur', 'mark', 'glass', 'shop', 'lamp', 'gloss']), INN = new Set(['inn', 'floorT', 'floorW', 'waren', 'innlamp']);
const free = function () { if (!globalThis.KEEP) this.array = null; }, CH = 100, n8 = v => Math.round(v * 127), c8 = v => Math.max(0, Math.min(255, Math.round(v * 255)));

/* wachsende Zahlenliste mit fester Zahlenart: braucht ein Viertel des Speichers einer normalen Liste */
class Liste { constructor(T, n) { this.a = new T(n); this.length = 0; } platz(k) { if (this.length + k > this.a.length) { const b = new this.a.constructor(Math.max(this.a.length * 1.6 | 0, this.length + k)); b.set(this.a); this.a = b; } } push(...v) { this.platz(v.length); this.a.set(v, this.length); this.length += v.length; } fertig() { const b = this.a.slice(0, this.length); this.a = null; return b; } }
class Batch {
  constructor() { this.b = new Map(); }
  buf(m, x, z, y = 0) { const k = `${m}|${Math.floor(x / CH)}|${Math.floor(z / CH)}|${y > 200 ? 1 : 0}`; let b = this.b.get(k); if (!b) this.b.set(k, b = { m, p: new Liste(Float32Array, 384), n: new Liste(Int8Array, 512), c: new Liste(Uint8Array, 512), u: new Liste(Float32Array, 256), i: new Liste(Uint32Array, 192) }); return b; }
  /* Im gebogenen Stadtgebiet: Flaeche in Felder teilen und jede Ecke mitbiegen */
  quad(m, a, b, c, d, n, uv, cl) { merke(m, a, b, c, d, n); if (!gebogen((a[0] + c[0]) / 2, (a[2] + c[2]) / 2)) return this.feld(m, a, b, c, d, n, n, n, n, uv, cl);
    const L = (p, q) => hyp(q[0] - p[0], q[2] - p[2]), T = 6, I = Math.max(1, Math.ceil(Math.max(L(a, b), L(d, c)) / T - .15)), K = Math.max(1, Math.ceil(Math.max(L(b, c), L(a, d)) / T - .15)), R = [], mi = (p, q, t) => p.map((v, k) => v + (q[k] - v) * t), up = Math.abs(n[1]) > .999;
    for (let k = 0; k <= K; k++) { const A = mi(a, d, k / K), E = mi(b, c, k / K), ua = mi(uv.slice(0, 2), uv.slice(6, 8), k / K), ub = mi(uv.slice(2, 4), uv.slice(4, 6), k / K), Z = []; for (let i = 0; i <= I; i++) { const p = mi(A, E, i / I), [x, z] = hin(p[0], p[2]); let w = n; if (!up) { const J = jac(p[0], p[2]), D = J[0] * J[3] - J[1] * J[2], u = (J[3] * n[0] - J[2] * n[2]) / D, v = (-J[1] * n[0] + J[0] * n[2]) / D, l = hyp(u, v, n[1]) || 1; w = [u / l, n[1] / l, v / l]; } Z.push({ p: [x, p[1], z], n: w, u: mi(ua, ub, i / I) }); } R.push(Z); }
    for (let k = 0; k < K; k++) for (let i = 0; i < I; i++) { const A = R[k][i], E = R[k][i + 1], F = R[k + 1][i + 1], H = R[k + 1][i]; this.feld(m, A.p, E.p, F.p, H.p, A.n, E.n, F.n, H.n, [...A.u, ...E.u, ...F.u, ...H.u], cl); } }
  feld(m, a, b, c, d, n1, n2, n3, n4, uv, cl) { const q = this.buf(m, a[0], a[2], a[1]), k = q.p.length / 3, C = col(cl); q.p.push(...a, ...b, ...c, ...d); for (const n of [n1, n2, n3, n4]) { q.n.push(n8(n[0]), n8(n[1]), n8(n[2]), 0); q.c.push(c8(C.r), c8(C.g), c8(C.b), 255); } q.u.push(...uv); q.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  geo(m, g, mx, c, x, z) { const bg = gebogen(x, z); let X = x, Z = z; if (bg) [X, Z] = hin(x, z); const q = this.buf(m, X, Z, mx.elements[13]), k = q.p.length / 3, P = g.attributes.position, NN = g.attributes.normal, v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(mx), f = typeof c === 'function' ? c : null, C = f || col(c); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(mx); let J = null; if (bg) { J = jac(v.x, v.z); [v.x, v.z] = hin(v.x, v.z); } q.p.push(v.x, v.y, v.z); const cc = f ? f(v) : C; v.fromBufferAttribute(NN, i).applyMatrix3(nm); if (J) { const D = J[0] * J[3] - J[1] * J[2], u = v.x, w = v.z; v.x = (J[3] * u - J[2] * w) / D; v.z = (-J[1] * u + J[0] * w) / D; } v.normalize(); q.n.push(n8(v.x), n8(v.y), n8(v.z), 0); q.c.push(c8(cc.r), c8(cc.g), c8(cc.b), 255); q.u.push(0, 0); } if (g.index) for (let i = 0; i < g.index.count; i++) q.i.push(k + g.index.getX(i)); else for (let i = 0; i < P.count; i++) q.i.push(k + i); }
  async build(scene, M, list, tick) { for (const [key, q] of this.b) { this.b.delete(key); await tick(); const g = new THREE.BufferGeometry(), P = q.p.length / 3; g.setAttribute('position', new THREE.BufferAttribute(q.p.fertig(), 3)); g.setAttribute('normal', new THREE.BufferAttribute(q.n.fertig(), 4, true)); g.setAttribute('color', new THREE.BufferAttribute(q.c.fertig(), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(q.u.fertig(), 2)); g.setIndex(new THREE.BufferAttribute(P > 65535 ? q.i.fertig() : Uint16Array.from(q.i.fertig()), 1)); g.computeBoundingSphere(); for (const k in g.attributes) g.attributes[k].onUpload(free); g.index.onUpload(free);
      const m = new THREE.Mesh(g, M[q.m]); m.receiveShadow = q.m !== 'neon' && q.m !== 'nsign'; m.castShadow = !NOCAST.has(q.m); m.matrixAutoUpdate = false; if (MIRROR.has(q.m)) m.layers.enable(1); if (q.m === 'decal' || q.m === 'spur') m.renderOrder = 1; if (q.m === 'glass') m.renderOrder = 2; scene.add(m); list.push({ m, k: q.m, cx: (+key.split('|')[1] + .5) * CH, cz: (+key.split('|')[2] + .5) * CH, high: key.endsWith('|1'), x: g.boundingSphere.center.x, z: g.boundingSphere.center.z, r: g.boundingSphere.radius }); } }
}

const langT = new Map(), langG = (lx, n) => { const k = (lx ? 'x' : 'z') + n; if (!langT.has(k)) langT.set(k, new THREE.BoxGeometry(1, 1, 1, lx ? n : 1, 1, lx ? 1 : n)); return langT.get(k); };

export class World {
  constructor() { this.B = new Batch(); this.mod = new Models(); this.boxes = []; this.cells = new Map(); this.lamps = []; this.uses = []; this.spawns = []; this.parks = []; this.cams = []; this.map = []; this.map2 = []; this.icons = []; this.r = rng(20261); this.lights = []; this.meshes = []; this.pois = []; this.hides = []; this.puddles = []; this.stamp = 0; this.decks = []; this.shopAt = {}; this.shops = []; this.brk = []; this.rooms = {}; this.doors = []; }
  /* Zerstoerbares Ding anmelden: all = Instanzen, n0 = Zahl der Kaesten vorher */
  brich(k, all, n0, o = {}) { const e = all[0], boxes = this.boxes.slice(n0), B = boxes.length ? [Math.min(...boxes.map(b => b.x0)), Math.min(...boxes.map(b => b.z0)), Math.max(...boxes.map(b => b.x1)), Math.max(...boxes.map(b => b.z1))] : null; this.brk.push({ k, e, all, x: e[0], y: e[1], z: e[2], boxes, box: B, ...o }); }
  ding(k, x, y, z, h = 0, r = .16, H = 1, s = 1) { const n = this.boxes.length, e = this.mod.add(k, x, y, z, h, s); this.solid(x - r, y - .2, z - r, x + r, y + H, z + r, { cam: false }); this.brich(k.replace(/\d+$/, ''), [e], n); }
  reg(name, x, z, h) { const ls = this.shops[this.shops.length - 1]; (this.shopAt[name] = this.shopAt[name] || []).push({ x, z, h, inn: ls && ls.name === name && hyp(ls.x - x, ls.z - z) < 11 }); this.pois.push({ k: 'shop', x: x - Math.sin(h) * .9, z: z - Math.cos(h) * .9, h }); }
  lod(x, z, q, y = 0) { this.mod.lod(x, z, q); const near = [95, 150, 215, 320][q], hoch = clamp((y - 24) / 50, 0, 1), mid = [240, 340, 520, 760][q] * (1 + hoch * [.45, .7, .85, .6][q]); for (const o of this.meshes) { if (o.high) { o.m.visible = y > 200 && hyp(o.cx - x, o.cz - z) < 110; continue; } if (INN.has(o.k) || o.k === 'shopfar') { const n = hyp(o.cx - x, o.cz - z) < near + 40; o.m.visible = o.k === 'shopfar' ? !n && hyp(o.cx - x, o.cz - z) < mid : n; continue; } const d = hyp(o.x - x, o.z - z) - o.r; o.m.visible = FARM.has(o.k) ||  (NEAR.has(o.k) ? d < near : d < mid); } if (this.terra) for (const o of this.terra) { const d = hyp(o.x - x, o.z - z), n = o.tun || !o.b || d < [130, 170, 230, 330][q]; o.a.visible = n && d < 900 + hoch * 600; if (o.b) o.b.visible = !n; } }

  /* ---------- Kollision ---------- */
  solid(x0, y0, z0, x1, y1, z1, o = {}) { if (BIEG.an) { const a = (x0 + x1) / 2, c = (z0 + z1) / 2, [u, v] = her(a, c); x0 += u - a; x1 += u - a; z0 += v - c; z1 += v - c; } const b = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), y0, y1, z0: Math.min(z0, z1), z1: Math.max(z0, z1), cam: o.cam !== false, on: true, thin: o.thin, ghost: o.ghost, hoch: o.hoch }; this.boxes.push(b); for (let i = Math.floor(b.x0 / 8); i <= Math.floor(b.x1 / 8); i++) for (let j = Math.floor(b.z0 / 8); j <= Math.floor(b.z1 / 8); j++) { const k = i * 1000 + j; let c = this.cells.get(k); if (!c) this.cells.set(k, c = []); c.push(b); } return b; }
  /* Kaesten und Abfragen hier stehen im Plan; push, ground, ray, sees rechnen aus der Welt um */
  near(x, z, r) { const o = [], S = ++this.stamp; for (let i = Math.floor((x - r) / 8); i <= Math.floor((x + r) / 8); i++) for (let j = Math.floor((z - r) / 8); j <= Math.floor((z + r) / 8); j++) { const c = this.cells.get(i * 1000 + j); if (c) for (const b of c) if (b.on && b.st !== S) { b.st = S; o.push(b); } } return o; }
  floor(x, z) { return floorAt(x, z); }
  zuP(x, z) { return her(x, z); }
  steg(x, z) { if (BIEG.an) [x, z] = her(x, z); return this.stege?.find(s => x > s[0] - .32 && x < s[1] + .32 && z > s[2] - .32 && z < s[3] + .32); }
  deck(x, z, y) { if (BIEG.an) [x, z] = her(x, z); let g = -99; for (const d of this.decks) if (x > d.x0 && x < d.x1 && z > d.z0 && z < d.z1) { const h = d.y0 + (d.y1 - d.y0) * (x - d.x0) / (d.x1 - d.x0); if (h <= y + .55 && h > g) g = h; } return g; }
  height(x, z, y) { return Math.max(floorAt(x, z, y), this.deck(x, z, y)); }
  ground(x, z, y, r = .2) { let g = this.height(x, z, y); if (BIEG.an) [x, z] = her(x, z); for (const b of this.near(x, z, r)) if (b.y1 <= y + .42 && b.y1 > g && !b.ghost && x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) g = b.y1; return g; }
  push(x, z, r, y0, y1) { // Kreis aus Kaesten schieben -> Versatz oder null
    let ox = 0, oz = 0, hit = false; const WX = x, WZ = z; if (BIEG.an) [x, z] = her(x, z);
    for (let k = 0; k < 2; k++) for (const b of this.near(x + ox, z + oz, r)) { if (b.y1 <= y0 || b.y0 >= y1 || b.ghost) continue; const X = x + ox, Z = z + oz, cx = clamp(X, b.x0, b.x1), cz = clamp(Z, b.z0, b.z1); let dx = X - cx, dz = Z - cz; const d = dx * dx + dz * dz; if (d >= r * r) continue; hit = true;
      if (d > 1e-7) { const l = Math.sqrt(d), p = (r - l) / l; ox += dx * p; oz += dz * p; } else { const e = [[b.x0 - r - X, 0], [b.x1 + r - X, 0], [0, b.z0 - r - Z], [0, b.z1 + r - Z]].sort((a, c) => Math.abs(a[0] + a[1]) - Math.abs(c[0] + c[1]))[0]; ox += e[0]; oz += e[1]; } }
    if (BIEG.an) { if (hit) { const [u, v] = hin(x + ox, z + oz); ox = u - WX; oz = v - WZ; } x = WX; z = WZ; } const rp = this.frei && y0 > this.height(x, z, y0) + 3.5 ? null : railPush(x + ox, z + oz, r, y0); if (rp) { ox += rp[0]; oz += rp[1]; hit = true; }
    const X = this.frei ? x + ox : clamp(x + ox, BOUNDS.x0, BOUNDS.x1), Z = this.frei ? z + oz : clamp(z + oz, BOUNDS.z0, BOUNDS.z1); if (X !== x + ox || Z !== z + oz) { ox = X - x; oz = Z - z; hit = true; }
    return hit ? [ox, oz] : null;
  }
  ray(ox, oy, oz, dx, dy, dz, max, cam) { // naechster Treffer oder max
    if (BIEG.an && (gebogen(ox, oz) || gebogen(ox + dx * max, oz + dz * max))) { // Stueck fuer Stueck, weil eine gerade Linie im Plan krumm ist
      const n = Math.ceil(max * hyp(dx, dz) / 7) || 1, L = max / n; let [ax, az] = her(ox, oz), ay = oy; for (let k = 1; k <= n; k++) { const t = L * k, [bx, bz] = her(ox + dx * t, oz + dz * t), by = oy + dy * t, ex = bx - ax, ey = by - ay, ez = bz - az, l = hyp(ex, ey, ez) || 1e-6, h = this.strahl(ax, ay, az, ex / l, ey / l, ez / l, l, cam); if (h < l) return Math.min(max, L * (k - 1) + h / l * L); ax = bx; ay = by; az = bz; } return max; }
    return this.strahl(ox, oy, oz, dx, dy, dz, max, cam);
  }
  strahl(ox, oy, oz, dx, dy, dz, max, cam) {
    let best = max; const seen = new Set(), st = Math.ceil(max / 6);
    for (let s = 0; s <= st; s++) { const t = Math.min(max, s * 6); if (t - 6 > best) break; for (const b of this.near(ox + dx * t, oz + dz * t, 3.2)) { if (seen.has(b)) continue; seen.add(b); if (cam && !b.cam) continue; let t0 = 0, t1 = best;
      for (const [o, d, a, c] of [[ox, dx, b.x0, b.x1], [oy, dy, b.y0, b.y1], [oz, dz, b.z0, b.z1]]) { if (Math.abs(d) < 1e-8) { if (o < a || o > c) { t0 = 1; t1 = 0; break; } } else { let u = (a - o) / d, v = (c - o) / d; if (u > v) [u, v] = [v, u]; if (u > t0) t0 = u; if (v < t1) t1 = v; if (t0 > t1) break; } }
      if (t0 <= t1 && t0 < best) best = t0; } }
    return best;
  }
  /* Nach dem Bauen: alle gemerkten Orte aus dem Plan in die Welt uebertragen */
  biegen() {
    const L = (l, h) => { for (const a of l || []) Array.isArray(a) ? biegeL(a, h) : biege(a); };
    L(this.uses); L(this.pois); L(this.hides); L(this.doors); L(this.spawns); L(this.parks, 2); L(this.signals, 2); for (const c of this.cams) [c[0], c[2]] = hin(c[0], c[2]); for (const q of this.puddles) { q[5] = hinH(q[0], q[1], 0); biegeL(q); } { const d = this.door.g, [x, z, h] = hinP(d.position.x, d.position.z, 0); const J = jac(...her(x, z)); d.position.x = x; d.position.z = z; d.rotation.y = h; d.scale.x = Math.hypot(J[0], J[2]); } for (const l of this.lights) if (gebogen(l[0], l[2])) [l[0], l[2]] = hin(l[0], l[2]);
    for (const l of this.lamps) biegeL(l); for (const n of this.neons || []) if (gebogen(n[0], n[2])) { n[4] = hinH(n[0], n[2], n[4]); [n[0], n[2]] = hin(n[0], n[2]); } for (const i of this.icons) if (gebogen(i[1], i[2])) [i[1], i[2]] = hin(i[1], i[2]);
    for (const r of this.ramps || []) { [r[0], r[1]] = hin(r[0], r[1]); [r[2], r[3]] = hin(r[2], r[3]); } for (const k in this.shopAt) L(this.shopAt[k]);
    for (const s of this.shops) { s.a = s.a === undefined ? undefined : hinH(s.mid[0], s.mid[1], s.a); biege(s); biegeL(s.clerk, 2); if (s.door) biegeL(s.door); biegeL(s.mid); biegeL(s.till); }
    for (const k in this.rooms) { const r = this.rooms[k], [x, z] = [r.x, r.z]; biege(r.out); biege(r.spawn); [r.x, r.z] = hin(x, z); }
    for (const b of this.brk) [b.x, b.z] = [b.e[0], b.e[2]];
    const P = PLACES, T = a => { if (Array.isArray(a)) { if (typeof a[0] === 'number') { if (a.length < 4) biegeL(a, 2); } else a.forEach(T); } };
    for (const k in P) { const q = P[k]; if (k === 'shopBox' || k === 'tresorTuer') continue; if (k === 'miaSchild') { q[3] = hinH(q[0], q[2], q[3]); [q[0], q[2]] = hin(q[0], q[2]); continue; } if (k === 'garage') q.plan = JSON.parse(JSON.stringify(q)); if (Array.isArray(q)) { T(q); continue; } if (!q || typeof q !== 'object') continue; if (typeof q.cx === 'number' && !q._b) { const z = q.cz ?? q.z; [q.cx, q.cz] = hin(q.cx, z); } for (const n in q) if (Array.isArray(q[n]) && n !== 'box') T(q[n]); biege(q); }
    if (P.tresorTuer) { const t = P.tresorTuer; [t[0], t[2]] = hin(t[0], t[2]); } if (this.barAt) biegeL(this.barAt); BIEG.an = true;
  }
  sees(ax, ay, az, bx, by, bz) { if (inWest(ax, az)) { const f = floorAt(ax, az); if (ay < f + .3) ay += f; } if (inWest(bx, bz)) { const f = floorAt(bx, bz); if (by < f + .3) by += f; } const dx = bx - ax, dy = by - ay, dz = bz - az, l = hyp(dx, dy, dz) || 1; return this.ray(ax, ay, az, dx / l, dy / l, dz / l, l, true) >= l - .05; }

  /* ---------- Bausteine ---------- */
  box(m, x, y, z, sx, sy, sz, c = '#fff', o = {}) { // y = Unterkante
    const [tw, th] = o.uv || [4, 4], ou = o.ou || 0, ov = o.ov || 0, X = sx / 2, Z = sz / 2, x0 = x - X, x1 = x + X, z0 = z - Z, z1 = z + Z, y1 = y + sy, B = this.B, h = sy / th + ov, U = (l) => (o.fit ? Math.max(1, Math.round(l / 3)) * 3 : l) / tw + ou, ua = U(sx), ub = U(sz), f = o.faces || 'nsewt';
    if (f.includes('s')) B.quad(m, [x0, y, z1], [x1, y, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], [ou, ov, ua, ov, ua, h, ou, h], c);
    if (f.includes('n')) B.quad(m, [x1, y, z0], [x0, y, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], [ou, ov, ua, ov, ua, h, ou, h], c);
    if (f.includes('e')) B.quad(m, [x1, y, z1], [x1, y, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], [ou, ov, ub, ov, ub, h, ou, h], c);
    if (f.includes('w')) B.quad(m, [x0, y, z0], [x0, y, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], [ou, ov, ub, ov, ub, h, ou, h], c);
    if (f.includes('t')) B.quad(m, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], [x0 / tw, -z1 / tw, x1 / tw, -z1 / tw, x1 / tw, -z0 / tw, x0 / tw, -z0 / tw], c);
    if (f.includes('b')) B.quad(m, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, -1, 0], [x0 / tw, z0 / tw, x1 / tw, z0 / tw, x1 / tw, z1 / tw, x0 / tw, z1 / tw], c);
    if (o.solid) return this.solid(x0, y, z0, x1, y1, z1, o);
  }
  p(x, y, z, sx, sy, sz, c, r, m = 'prop') { if ((sx > 7 || sz > 7) && gebogen(x, z) && !(r && (r[0] || r[2]))) { const a = r ? r[1] : 0, lx = sx > sz, L = lx ? sx : sz, n = Math.ceil(L / 5); merke('p', ...[[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([u, v]) => [x + Math.cos(a) * u * sx / 2 + Math.sin(a) * v * sz / 2, y + sy / 2, z - Math.sin(a) * u * sx / 2 + Math.cos(a) * v * sz / 2]), [0, 1, 0]); this.B.geo(m, langG(lx, n), mat4(x, y, z, sx, sy, sz, r), c, x, z); return; } if (sx > 1.4 && sz > 1.4 && !(r && (r[0] || r[2]))) { const a = r ? r[1] : 0, C = Math.cos(a), S = Math.sin(a), q = (u, v) => [x + C * u * sx / 2 + S * v * sz / 2, y + sy / 2, z - S * u * sx / 2 + C * v * sz / 2]; merke('p', q(-1, 1), q(1, 1), q(1, -1), q(-1, -1), [0, 1, 0]); } this.B.geo(m, BOX, mat4(x, y, z, sx, sy, sz, r), c, x, z); }
  c(x, y, z, r, h, c, rot, seg = 10, r2 = r, m = 'prop') { this.B.geo(m, cylG(r, r2, h, seg), mat4(x, y, z, 1, 1, 1, rot), c, x, z); }
  s(x, y, z, a, b, d, c, m = 'prop') { this.B.geo(m, SPH, mat4(x, y, z, a, b, d), c, x, z); }
  flat(m, x, z, sx, sz, y, c = '#fff', t = 4) { const X = sx / 2, Z = sz / 2; this.B.quad(m, [x - X, y, z + Z], [x + X, y, z + Z], [x + X, y, z - Z], [x - X, y, z - Z], [0, 1, 0], [(x - X) / t, -(z + Z) / t, (x + X) / t, -(z + Z) / t, (x + X) / t, -(z - Z) / t, (x - X) / t, -(z - Z) / t], c); }
  /* Bild auf eine Wand: h = Blickrichtung der Flaeche */
  pic(m, x, y, z, w, h, a, u, c = '#fff') { const rx = Math.cos(a) * w / 2, rz = -Math.sin(a) * w / 2, H = h / 2; this.B.quad(m, [x - rx, y - H, z - rz], [x + rx, y - H, z + rz], [x + rx, y + H, z + rz], [x - rx, y + H, z - rz], [Math.sin(a), 0, Math.cos(a)], [u[0], u[1], u[2], u[1], u[2], u[3], u[0], u[3]], c); }
  sign(x, y, z, w, a, name, frame = true) { const i = SIGNS.indexOf(name), u = i % 2 / 2, v = 1 - ((i >> 1) + 1) / 18; this.pic('sign', x + Math.sin(a) * .07, y, z + Math.cos(a) * .07, w, w / 4, a, [u, v, u + .5, v + 1 / 18]); if (frame) { const s = Math.abs(Math.sin(a)) > .5; this.p(x, y, z, s ? .12 : w + .12, w / 4 + .12, s ? w + .12 : .12, '#1d2023'); } }
  neon(x, y, z, w, a, name) { (this.neons ||= []).push([x, y, z, w, a, name]); const i = NEONS.indexOf(name), u = i % 2 / 2, v = 1 - ((i >> 1) + 1) / 8; this.pic('nsign', x + Math.sin(a) * .09, y, z + Math.cos(a) * .09, w, w / 4, a, [u, v, u + .5, v + .125]); const s = Math.abs(Math.sin(a)) > .5; this.p(x, y, z, s ? .1 : w + .1, w / 4 + .1, s ? w + .1 : .1, '#0d0f14'); }
  decal(i, x, y, z, w, h, a) { const u = i % 4 / 4, v = 1 - ((i >> 2) + 1) / 4, o = gebogen(x, z) ? .05 : .02; this.pic('decal', x + Math.sin(a) * o, y, z + Math.cos(a) * o, w, h, a, [u, v, u + .25, v + .25]); }
  stain(i, x, z, s, y) { const u = i % 4 / 4, v = 1 - ((i >> 2) + 1) / 4, X = s / 2; this.B.quad('decal', [x - X, y, z + X], [x + X, y, z + X], [x + X, y, z - X], [x - X, y, z - X], [0, 1, 0], [u, v, u + .25, v, u + .25, v + .25, u, v + .25], '#fff'); }

  /* Bild auf dem Boden: Feld, Mitte, Breite, Laenge, Drehung */
  spur(k, x, z, w, l, a = 0, y = .016, c = '#fff') { const i = SPUR[k], u = i % 4 / 4 + .002, v = 1 - ((i >> 2) + 1) / 4 + .002, e = .246, S = Math.sin(a), C = Math.cos(a), P = (p, q) => [x + p * C + q * S, y, z - p * S + q * C], X = w / 2, Z = l / 2; this.B.quad('spur', P(-X, Z), P(X, Z), P(X, -Z), P(-X, -Z), [0, 1, 0], [u, v, u + e, v, u + e, v + e, u, v + e], c); }
  /* Gehwegplatte mit runden Ecken: Bordstein aussen, Platten innen; rund[sx+1][sz+1] */
  platte(x, z, H, y, eck, rund) {
    const ring = (h, R) => { const o = []; for (const [sx, sz, a0] of [[1, 1, 0], [1, -1, Math.PI / 2], [-1, -1, Math.PI], [-1, 1, Math.PI * 1.5]]) { if (!rund(sx, sz)) { o.push([sx * h, sz * h, sx, sz]); continue; } const n = 7; for (let i = 0; i <= n; i++) { const a = a0 + i / n * Math.PI / 2; o.push([sx * (h - R) + Math.sin(a) * R, sz * (h - R) + Math.cos(a) * R, Math.sin(a), Math.cos(a)]); } } return o; };
    const A = ring(H, eck), I = ring(H - .3, eck - .3), n = A.length, U = [0, 1, 0], UV = p => [(x + p[0]) / 4, -(z + p[1]) / 4]; let s = 0;
    for (let i = 0; i < n; i++) { const a = A[i], b = A[(i + 1) % n], c = I[i], d = I[(i + 1) % n], L = hyp(b[0] - a[0], b[1] - a[1]), t = s, e = s + L; s = e; const m = Math.max(1, Math.ceil(L / 90)); void m; const nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L, sg = nx * (a[0] + b[0]) + nz * (a[1] + b[1]) > 0 ? 1 : -1;
      const p = [x + a[0], z + a[1]], q = [x + b[0], z + b[1]], ci = [x + c[0], z + c[1]], di = [x + d[0], z + d[1]], uv = [t, 0, e, 0, e, .5, t, .5];
      this.B.quad('bord', [p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], y - .012, q[1]], [p[0], y - .012, p[1]], [nx * sg, 0, nz * sg], uv, '#d2cdc3'); this.B.quad('bord', [p[0], y - .012, p[1]], [q[0], y - .012, q[1]], [di[0], y, di[1]], [ci[0], y, ci[1]], U, [t, .5, e, .5, e, .95, t, .95], '#dcd7cd');
      this.B.quad('paving', [ci[0], y, ci[1]], [di[0], y, di[1]], [x, y, z], [x, y, z], U, [...UV(c), ...UV(d), x / 4, -z / 4, x / 4, -z / 4], '#c9c2b6'); }
  }
  lamp(x, z, dx, dz, old) { const L = 1.7, n0 = this.boxes.length, e = this.mod.add(old ? 'altlaterne' : 'laterne', x, .15, z, Math.atan2(dx, dz)); this.solid(x - .1, 0, z - .1, x + .1, 6, z + .1, { cam: false }); this.lamps.push(old ? [x, z, 3.4] : [x + dx * L, z + dz * L]); this.brich('laterne', [e], n0, { lamp: this.lamps.length - 1 }); }
  tree(x, z, s = 1, y) { const r = this.r, k = r.i(0, 2), h = r() * TAU, q = s * r.r(.85, 1.15) * .82; if (y === undefined) y = Math.max(.1, this.floor(x, z)); this.mod.add('baum' + k, x, y, z, h, q); this.mod.add('laub' + k, x, y, z, h, q, r.pick(['#ffffff', '#f3f0c8', '#dfeccb', '#cfe0c0', '#ffe9b0'])); this.solid(x - .2, y, z - .2, x + .2, y + 2.3, z + .2, { cam: false }); }
  bin(x, z, a = 0) { const n0 = this.boxes.length, e = this.mod.add('eimer', x, .15, z, this.r() * 6); this.solid(x - .3, 0, z - .3, x + .3, 1.1, z + .3, { cam: false }); this.uses.push({ x, z, r: 1.5, bin: true, full: 1 + Math.floor(this.r() * 3), label: 'Mülleimer durchsuchen' }); this.brich('eimer', [e], n0, { use: this.uses[this.uses.length - 1] }); }
  dumpster(x, z, a, c) { const s = a ? [1.1, 1.9] : [1.9, 1.1], n0 = this.boxes.length, e = this.mod.add('container', x, .15, z, a ? Math.PI / 2 : 0, 1, c ? '#' + new THREE.Color(c).multiplyScalar(2.2).getHexString() : undefined); this.solid(x - s[0] / 2, .1, z - s[1] / 2, x + s[0] / 2, 1.3, z + s[1] / 2, { cam: false }); this.uses.push({ x: x + (a ? 1 : 0), z: z + (a ? 0 : 1), r: 1.6, bin: true, full: 2 + Math.floor(this.r() * 3), label: 'Container durchsuchen' }); this.hides.push({ x, z, a }); this.brich('container', [e], n0, { use: this.uses[this.uses.length - 1], hide: this.hides[this.hides.length - 1] }); }
  crate(x, z, y = .15, s = .8, c) { const n0 = this.boxes.length, e = this.mod.add('kiste', x, y, z, 0, s / .92); this.solid(x - s / 2, y, z - s / 2, x + s / 2, y + s, z + s / 2, { cam: false }); this.brich('kiste', [e], n0); }
  bench(x, z, a) { this.pois.push({ k: 'sit', x: x + Math.sin(a) * .12, z: z + Math.cos(a) * .12, h: a }); const poi = this.pois[this.pois.length - 1], n0 = this.boxes.length, E = this.mod.add('bank', x, .15, z, a); const e = Math.abs(Math.cos(a)) > .5 ? [.9, .3] : [.3, .9]; this.solid(x - e[0], .15, z - e[1], x + e[0], .62, z + e[1], { cam: false }); this.brich('bank', [E], n0, { poi }); }
  fence(x0, z0, x1, z1, h = 1.9, c) { const L = hyp(x1 - x0, z1 - z0), hz = Math.abs(x1 - x0) > Math.abs(z1 - z0), n = Math.max(1, Math.round(L / 2.2)), w = L / n; for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = lerp(x0, x1, t), z = lerp(z0, z1, t), n0 = this.boxes.length, e = this.mod.add('gitter', x, .15, z, hz ? 0 : Math.PI / 2, [w / 2.2, h, 1], c); this.solid(x - (hz ? w / 2 : .05), .1, z - (hz ? .05 : w / 2), x + (hz ? w / 2 : .05), .15 + h, z + (hz ? .05 : w / 2), { cam: false, thin: true }); this.brich('gitter', [e], n0); } }
  wall(x0, z0, x1, z1, h = 1.6, c = '#b0705a', g) { const hz = Math.abs(x1 - x0) > Math.abs(z1 - z0), L = hz ? Math.abs(x1 - x0) : Math.abs(z1 - z0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; this.box('concrete', cx, 0, cz, hz ? L : .25, h + .15, hz ? .25 : L, c, { solid: true, cam: h > 2 }); this.p(cx, h + .19, cz, hz ? L + .1 : .38, .09, hz ? .38 : L + .1, '#8d877c'); if (g !== undefined) this.decal(g, cx + (hz ? 0 : .13), h * .55, cz + (hz ? .13 : 0), 2.6, Math.min(h, 1.5), hz ? 0 : Math.PI / 2); }

  /* Haus: Sockel/Laden + Fassade + Dach. face = Strassenseite */
  house(x, z, sx, sz, fl, o = {}) {
    const r = this.r, st = o.style || r.pick(['brick', 'brick', 'plaster', 'plaster', 'panel']), y0 = .15, g = 3.4, H = fl * 3.2, face = o.face || 's';
    const tint = o.tint || (st === 'brick' ? r.pick(['#b4614a', '#c07a58', '#97503f', '#a8785f', '#8a5d52']) : st === 'panel' ? r.pick(['#cfc8ba', '#b9c0be', '#d8bf9c', '#a9b7b9']) : r.pick(['#d9b27c', '#c99a86', '#a9b89a', '#d8c9ab', '#8fa9ad', '#c98a63', '#d4a9a0']));
    const shop = o.shop, dk = '#7a736a', ou = r.i(0, 7) / 8, ov = r.i(0, 7) / 8, top = y0 + g + H;
    const all = 'nsew';
    this.box('sockel', x, y0, z, sx, g, sz, ['#d8cbb8', '#c9b49a', '#bfc4c0', '#d6b894', '#b9ab9c', '#b4beb9'][Math.abs(Math.round(x * 3 + z * 7)) % 6], { faces: shop ? all.replace(face, '') : all, uv: [4, g] });
    const wide = face === 'n' || face === 's' ? sx : sz, deep = face === 'n' || face === 's' ? sz : sx, inn = shop && isShop(shop) && wide >= 6.4 && deep >= 6 && !o.solid;
    if (shop) { const w = face === 'n' || face === 's' ? sx : sz; this.box(inn ? 'shopfar' : 'shop', x, y0, z, sx, g, sz, '#fff', { faces: face, uv: [24, g], ou: r.i(0, 3) / 4 }); const A = { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 }[face], dx = Math.round(Math.sin(A)), dz = Math.round(Math.cos(A)), X = x + dx * sx / 2, Z = z + dz * sz / 2, W = Math.min(w - 1.5, 5.6);
      this.sign(X + dx * .1, 3.35, Z + dz * .1, W, A, shop); if (inn) shopRoom(this, shop, X, y0, Z, A, wide, deep, tint); this.reg(shop, X + dx * 1.7, Z + dz * 1.7, A); const ac = r.pick(['#c24a38', '#2f6f63', '#d9a03c', '#3d5a80']); if (r() < .7) for (let i = 0; i < 7; i++) this.p(X + dx * .65 + (dx ? 0 : (i - 3) * W / 7), 2.62, Z + dz * .65 + (dz ? 0 : (i - 3) * W / 7), dx ? 1.25 : W / 7, .05, dz ? 1.25 : W / 7, i % 2 ? '#e9e2d2' : ac, dx ? [0, 0, -dx * .3] : [dz * .3, 0, 0]); }
    this.box(st, x, y0 + g, z, sx, H, sz, tint, { faces: all, uv: [24, 25.6], ou, ov, fit: true });
    this.box('concrete', x, y0 + g - .12, z, sx + .22, .24, sz + .22, '#c5bcad', { faces: 'nsewtb' });
    this.box('concrete', x, top - .15, z, sx + .5, .38, sz + .5, st === 'panel' ? '#99968f' : '#c9bfae', { faces: 'nsewtb' });
    this.box('concrete', x, top + .2, z, sx + .1, .03, sz + .1, '#6b6660', { faces: 't' });
    for (const [a, b, c, d] of [[x, z - sz / 2, sx, .25], [x, z + sz / 2, sx, .25], [x - sx / 2, z, .25, sz], [x + sx / 2, z, .25, sz]]) this.box('concrete', a, top + .2, b, c, .7, d, dk);
    this.solid(x - sx / 2, inn ? y0 + g : 0, z - sz / 2, x + sx / 2, top + .3, z + sz / 2); this.map.push([x - sx / 2, z - sz / 2, sx, sz]);
    // Dach
    for (let i = 0; i < 2; i++) { const X = x + r.r(-.3, .3) * sx, Z = z + r.r(-.3, .3) * sz; r() < .5 ? (this.box('metal', X, top + .2, Z, 1.6, 1.1, 1.2, '#b8bcba'), this.c(X, top + 1.35, Z, .4, .12, '#44494c', null, 12)) : (this.box('brick', X, top + .2, Z, .8, 1.7, .8, '#8d5444', { uv: [24, 25.6], ov: .01, ou: .01 }), this.c(X, top + 2.1, Z, .15, .5, '#5c4a40', null, 8)); }
    if (r() < .5) { const X = x + r.r(-.3, .3) * sx, Z = z; this.c(X, top + 1.6, Z, .03, 2.8, '#5a5f62', null, 5); for (let i = 0; i < 4; i++) this.p(X, top + 1.9 + i * .28, Z, .9 - i * .14, .025, .025, '#5a5f62'); }
    // Strassenseite: Tueren, Balkone, Feuertreppe
    const A = { s: [0, 1], n: [0, -1], e: [1, 0], w: [-1, 0] }[face], X = x + A[0] * sx / 2, Z = z + A[1] * sz / 2, along = A[0] ? sz : sx, at = t => A[0] ? [X, z + t] : [x + t, Z], bx = (t, y, out, w, h, d, c, m) => { const [a, b] = at(t); this.p(a + A[0] * out, y, b + A[1] * out, A[0] ? d : w, h, A[0] ? w : d, c, null, m); };
    if (!shop) { const n = along > 14 ? 2 : 1; for (let i = 0; i < n; i++) { const t = n > 1 ? (i - .5) * along / 2 : 0; bx(t, 1.4, .04, 1.7, 2.6, .14, '#cfc6b6'); bx(t, 1.32, .1, 1.25, 2.3, .1, r.pick(['#5b3426', '#2f4a45', '#3a3f4a', '#7a2f28'])); { const [a, b] = at(t); this.doors.push({ x: a + A[0] * 1.1, z: b + A[1] * 1.1, y: .15 }); } bx(t, 2.1, .16, .8, .4, .02, '#26323a', 'gloss'); bx(t, .24, .5, 1.9, .18, 1, '#9b958b'); bx(t, 2.85, .5, 2.1, .1, 1.05, '#6b665f'); }
      for (let t = -along / 2 + 1.8; t < along / 2 - 1; t += 3) { if (n > 1 ? Math.abs(Math.abs(t) - along / 4) < 1.8 : Math.abs(t) < 1.8) continue; bx(t, 1.85, .02, 1.3, 1.3, .1, '#d6cfc0'); bx(t, 1.85, .06, 1.1, 1.1, .08, '#1d2830', 'gloss'); for (let k = -2; k < 3; k++) bx(t + k * .22, 1.85, .14, .03, 1.2, .03, '#2b2f32'); } if (r() < .6) { const [a, b] = at(r.r(-.3, .3) * along); this.decal(r.i(0, 11), a + A[0] * .12, 1.5, b + A[1] * .12, 2, 1.7, A[0] ? A[0] * Math.PI / 2 : A[1] > 0 ? 0 : Math.PI); } }
    if (o.bal !== false && r() < .55) { const bays = Math.max(1, Math.round(along / 3)), bw = along / bays, w = bw - .7; for (let i = 0; i < bays; i++) if (i % 3 !== 1 || st === 'panel') { if (r() < .25) continue; const t = -along / 2 + (i + .5) * bw, cc = r.pick(['#5d6b6e', '#8a5a44', '#4f6a60']); for (let f = 0; f < fl; f++) { const y = y0 + g + f * 3.2 + .1; bx(t, y, .55, w, .12, 1.1, '#b3aca0'); bx(t, y + .55, 1.07, w, .85, .05, cc); for (const s of [-1, 1]) bx(t + s * w / 2, y + .55, .55, .05, .85, 1.05, cc); if (r() < .35) bx(t + r.r(-.5, .5), y + 1.05, 1.0, .7, .22, .2, r.pick(['#6d7d3a', '#a84b3c', '#5f7034'])); if (r() < .25) bx(t, y + .75, 1.12, r.r(.5, 1.1), .8, .02, r.pick(['#d8d2c4', '#7d9aa6', '#b9594a', '#d9b45b'])); } } }
    else if (st === 'brick' && fl > 2 && along > 9) { const t = along / 2 - 2.2; for (let f = 0; f < fl; f++) { const y = y0 + g + f * 3.2 + .05; bx(t, y, .6, 3, .06, 1.15, '#2e3335'); bx(t, y + 1, 1.15, 3, .05, .05, '#2e3335'); bx(t, y + .5, 1.15, 3, .03, .03, '#2e3335'); for (let k = 0; k < 9; k++) { bx(t - 1.45 + k * .36, y + .5, 1.15, .025, 1, .025, '#2e3335'); if (f < fl - 1) bx(t - 1.1 + k * .28, y + .3 + k * .33, .75, .26, .04, .6, '#383e40'); } } }
  }
}
 void SEA;
