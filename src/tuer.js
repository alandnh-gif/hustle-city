/* Autotueren: werden aus der Karosserie genau an der Tuerfuge ausgeschnitten und drehen sich um ihr Scharnier */
import * as THREE from 'three';
import { G } from './state.js';
import { clamp, damp } from './util.js';
/* Tuerfuge der Vordertuer je Auto: [z, y] von hinten oben unten herum nach vorne oben */
const T = { limo: [[-.36,.985],[-.38,.6],[-.36,.27],[.8,.27],[.93,.45],[.96,.62],[.93,.93]], super: [[-.38,.83],[-.44,.5],[-.34,.24],[.66,.24],[.86,.45],[.9,.71]], gelaende: [[-.3,1.13],[-.3,.52],[.62,.52],[.7,.7],[.7,1.13]], rost: [[-.24,.875],[-.24,.27],[.66,.27],[.8,.45],[.8,.86]], kombi: [[-.36,.985],[-.38,.6],[-.36,.27],[.8,.27],[.93,.45],[.96,.62],[.93,.93]], sport: [[-.5,.835],[-.52,.5],[-.4,.24],[.66,.24],[.8,.5],[.8,.8]], hyper: [[-.34,.8],[-.36,.46],[-.2,.22],[.64,.22],[.86,.5],[.88,.74]], muscle: [[-.56,.955],[-.6,.6],[-.5,.27],[.72,.27],[.84,.5],[.84,.95]], retro: [[-.56,.91],[-.58,.5],[-.46,.25],[.7,.25],[.84,.48],[.86,.87]], tempo: [[-.36,.96],[-.38,.58],[-.36,.24],[.76,.24],[.88,.45],[.9,.9]], gt: [[-.58,.875],[-.6,.5],[-.46,.24],[.62,.24],[.76,.5],[.76,.86]], suv: [[-.34,1.12],[-.36,.7],[-.34,.42],[.76,.42],[.9,.6],[.92,1.08]], lux: [[-.3,1.17],[-.32,.7],[-.3,.42],[.84,.42],[.98,.66],[1.0,1.16]], pickup: [[-.02,1.21],[-.04,.6],[.86,.6],[1.0,.8],[1.02,1.21]], van: [[.56,1.95],[.56,.44],[1.3,.44],[1.42,.7],[1.7,.9],[1.74,1.12]], hatch: [[-.4,.99],[-.42,.58],[-.38,.25],[.72,.25],[.84,.45],[.86,.92]], klein: [[-.34,.965],[-.36,.55],[-.32,.28],[.68,.28],[.78,.5],[.8,.92]], neun: [[-.5,.86],[-.52,.48],[-.4,.23],[.62,.23],[.76,.48],[.77,.84]], gran: [[-.32,.93],[-.34,.55],[-.32,.25],[.86,.25],[.98,.48],[.99,.88]], keil: [[-.32,.8],[-.4,.46],[-.28,.23],[.7,.23],[.9,.44],[.94,.69]], mid: [[-.38,.82],[-.44,.5],[-.34,.23],[.64,.23],[.82,.48],[.86,.75]], coupe: [[-.56,.95],[-.58,.55],[-.44,.24],[.76,.24],[.9,.46],[.92,.91]], rosuv: [[-.34,1.12],[-.36,.7],[-.34,.42],[.76,.42],[.9,.6],[.92,1.08]], lang: [[-.28,1.03],[-.3,.64],[-.28,.29],[1.02,.29],[1.14,.5],[1.16,.97]], volt: [[-.32,.93],[-.34,.55],[-.32,.25],[.86,.25],[.98,.48],[.99,.88]], oldie: [[-.56,.81],[-.58,.5],[-.48,.24],[.44,.24],[.56,.48],[.56,.82]], rally: [[-.36,.96],[-.38,.58],[-.36,.24],[.76,.24],[.88,.45],[.9,.9]], track: [[-.34,.8],[-.36,.46],[-.2,.22],[.64,.22],[.86,.5],[.88,.74]], camper: [[.56,1.95],[.56,.44],[1.3,.44],[1.42,.7],[1.7,.9],[1.74,1.12]] };
const FLUEGEL = { super: 1, hyper: 1, track: 1, keil: 1 }, OFFEN = new Set(), { min, max, abs } = Math;
export const tuerMass = c => { const p = T[c.type]; return p && { hinten: p[0][0], vorn: p[p.length - 1][0] }; };
const inPoly = (P, z, y) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && z < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) r = !r; } return r; };
/* Schneidet g entlang der Linie P (z, y) auf der Seite sd. Neue Punkte entstehen nur an der Fuge. */
function schnitt(g, sd, P, xm, ok, nie) {
  const A = Object.entries(g.attributes), pos = g.attributes.position.array, ix = g.index.array, neu = A.map(() => []), n0 = g.attributes.position.count; let n = n0; const rumpf = [], tuer = [];
  let z0 = 9, z1 = -9, y0 = 9, y1 = -9; for (const p of P) { z0 = min(z0, p[0]); z1 = max(z1, p[0]); y0 = min(y0, p[1]); y1 = max(y1, p[1]); }
  const ip = A.findIndex(a => a[0] === 'position'), at = (i, k) => i < n0 ? pos[i * 3 + k] : neu[ip][(i - n0) * 3 + k], E = P.map((p, i) => [p, P[(i + 1) % P.length]]);
  const teil = (i, j, t) => { A.forEach(([, a], q) => { const s = a.itemSize, r = a.array, v = (m, k) => m < n0 ? r[m * s + k] : neu[q][(m - n0) * s + k]; for (let k = 0; k < s; k++) neu[q].push(v(i, k) + (v(j, k) - v(i, k)) * t); }); return n++; };
  for (let q = 0; q < ix.length; q += 3) {
    const a = ix[q], b = ix[q + 1], c = ix[q + 2], zl = min(at(a, 2), at(b, 2), at(c, 2)), zh = max(at(a, 2), at(b, 2), at(c, 2)), yl = min(at(a, 1), at(b, 1), at(c, 1)), yh = max(at(a, 1), at(b, 1), at(c, 1)), mx = (at(a, 0) + at(b, 0) + at(c, 0)) / 3 * sd;
    if (ok && ok(mx, (yl + yh) / 2, (zl + zh) / 2)) { tuer.push(a, b, c); continue; }
    if (mx < xm || nie && nie(mx, (yl + yh) / 2, (zl + zh) / 2, [a, b, c]) || zh < z0 || zl > z1 || yh < y0 || yl > y1) { rumpf.push(a, b, c); continue; }
    let S = [[a, b, c]];
    for (const [p, r] of E) {
      if (max(p[0], r[0]) < zl || min(p[0], r[0]) > zh || max(p[1], r[1]) < yl || min(p[1], r[1]) > yh) continue;
      const nz = r[1] - p[1], ny = p[0] - r[0], N = [];
      for (const t of S) { const d = t.map(i => (at(i, 2) - p[0]) * nz + (at(i, 1) - p[1]) * ny), e = 1e-6; if (d.every(v => v > -e) || d.every(v => v < e)) { N.push(t); continue; } const U = [], V = []; for (let k = 0; k < 3; k++) { const i = t[k], j = t[(k + 1) % 3], di = d[k], dj = d[(k + 1) % 3]; if (di >= 0) U.push(i); if (di <= 0) V.push(i); if (di > 0 && dj < 0 || di < 0 && dj > 0) { const m = teil(i, j, di / (di - dj)); U.push(m); V.push(m); } } for (const Q of [U, V]) for (let k = 2; k < Q.length; k++) N.push([Q[0], Q[k - 1], Q[k]]); }
      S = N;
    }
    for (const t of S) (inPoly(P, (at(t[0], 2) + at(t[1], 2) + at(t[2], 2)) / 3, (at(t[0], 1) + at(t[1], 1) + at(t[2], 1)) / 3) ? tuer : rumpf).push(...t);
  }
  if (!tuer.length) return null; const mk = I => { const h = new THREE.BufferGeometry(); A.forEach(([k], q) => h.setAttribute(k, at2[q])); h.setIndex(I); return h; };
  const at2 = A.map(([, a], q) => { const r = new a.array.constructor(n * a.itemSize); r.set(a.array); r.set(neu[q], n0 * a.itemSize); return new THREE.BufferAttribute(r, a.itemSize, a.normalized); });
  return [mk(rumpf), mk(tuer)];
}
const innenM = new THREE.MeshStandardMaterial({ color: '#1b1b1e', roughness: .85, side: THREE.BackSide }), randM = new THREE.MeshStandardMaterial({ color: '#303136', roughness: .7, side: THREE.DoubleSide }), merk = new Map(), pm = new Map();
const mat = (c, r = .8, m = 0) => { const k = c + r + m; if (!pm.has(k)) pm.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, side: THREE.DoubleSide })); return pm.get(k); }, WUERFEL = new THREE.BoxGeometry(1, 1, 1), RUND = new THREE.CylinderGeometry(1, 1, 1, 20).rotateZ(Math.PI / 2);
/* Wie sehr zeigt ein Dreieck zur Seite? 1 = ganz, 0 = nach vorne oder oben */
const A_ = new THREE.Vector3(), B_ = new THREE.Vector3(), C_ = new THREE.Vector3();
function seitlich(g, t, sd) { const p = g.attributes.position; A_.fromBufferAttribute(p, t[0]); B_.fromBufferAttribute(p, t[1]).sub(A_); C_.fromBufferAttribute(p, t[2]).sub(A_); return B_.cross(C_).normalize().x * sd; }
/* Oberkante der Seitenscheibe ueber der Tuer, von vorne nach hinten; daraus wird der Fensterrahmen */
function rahmen(c, sd, P) {
  const g = c.glass.geometry, p = g.attributes.position, I = g.index, W = c.d.w, h = P[0], v = P[P.length - 1], R = [], N = 11, z1 = v[0] + .06;
  for (let k = 0; k <= N; k++) { const z = z1 + (h[0] + .004 - z1) * k / N; let y = -1; for (let q = 0; q < I.count; q += 3) { const t = [I.getX(q), I.getX(q + 1), I.getX(q + 2)]; if (t.some(i => p.getX(i) * sd < W * .5) || seitlich(g, t, sd) < .6) continue; for (let e = 0; e < 3; e++) { const a = t[e], b = t[(e + 1) % 3], za = p.getZ(a), zb = p.getZ(b); if ((za - z) * (zb - z) > 0 || za === zb) continue; y = max(y, p.getY(a) + (p.getY(b) - p.getY(a)) * (z - za) / (zb - za)); } } if (y > v[1] + .02) R.push([z, y + .008 + .014 * clamp((z1 - z - .55) * 3, 0, 1)]); }
  if (R.length < 3) return null; R[0][0] = min(R[0][0], v[0] + .01); return R;
}
function bauen(c, sd) {
  const P = T[c.type], d = c.d, W = d.w, v = P[P.length - 1], h = P[0], R = c.type === 'van' || c.type === 'camper' ? null : rahmen(c, sd, P), Q = R ? [[h[0], R[R.length - 1][1]], ...P.slice(1), ...R.slice(0, -1)] : P, lim = W * .6;
  const spiegel = (x, y, z) => x > W * .84 && y > v[1] + .012 && y < v[1] + .3 && z > v[0] - .5 && z < v[0] + .1, armatur = (d.seat?.[2] ?? 0) + .6;
  const teile = [[c.body, W * .5, spiegel], [c.trim, W * .5, spiegel, 1], [c.glass, W * .5, null, 2]]; const liv = c.tilt.children.find(q => q.userData.liv); if (liv) teile.push([liv, lim, null]);
  const piv = new THREE.Group(), xs = W - .03, zs = max(...P.map(p => p[0])), L = []; piv.position.set(sd * xs, 0, zs); piv.rotation.order = 'YXZ'; const in_ = new THREE.Group(); in_.position.set(-sd * xs, 0, -zs); piv.add(in_);
  for (const [m, xm, ok, tr] of teile) { if (!m?.geometry?.index || m.visible === false) continue; const g = m.geometry, key = g.uuid + sd; let s = merk.get(key); if (!s) { s = schnitt(g, sd, Q, xm, ok, tr === 2 ? (x, y, z, t) => seitlich(g, t, sd) < .6 : tr ? (x, y, z) => x < W * .84 && (z > armatur || x < W * .72 && y < v[1]) : null); if (!c.own_) merk.set(key, s); } if (!s) continue; const t = new THREE.Mesh(s[1], m.material); t.castShadow = m.castShadow; t.receiveShadow = true; t.renderOrder = m.renderOrder; t.layers.mask = m.layers.mask; in_.add(t); if (m === c.body) in_.add(new THREE.Mesh(s[1], innenM)); L.push([m, g, s[0]]); m.geometry = s[0]; }
  // Falz: gibt Tuer und Fensterrahmen Dicke. Aussen folgt er dem Blech
  const pa = c.body.geometry.attributes.position, xAt = p => { let b = 9, x = W * .95; for (let i = 0; i < pa.count; i++) { const X = pa.getX(i) * sd; if (X < W * .5) continue; const e = Math.hypot(pa.getZ(i) - p[0], pa.getY(i) - p[1]); if (e < b) { b = e; x = X; } } return x; }, V = [], X = Q.map(xAt), dk = Q.map((p, i) => p[1] > v[1] + .01 && R ? .035 : min(.1, X[i] - W * .78));
  for (let i = 0; i < Q.length; i++) { const j = (i + 1) % Q.length, a = Q[i], b = Q[j], xa = sd * (X[i] - .004), xb = sd * (X[j] - .004), ia = xa - sd * dk[i], ib = xb - sd * dk[j]; V.push(xa, a[1], a[0], xb, b[1], b[0], ib, b[1], b[0], xa, a[1], a[0], ib, b[1], b[0], ia, a[1], a[0]); }
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); r.computeVertexNormals(); const rm = new THREE.Mesh(r, randM); rm.receiveShadow = true; in_.add(rm);
  // Innenverkleidung mit Armlehne, Griff, Lautsprecher und Fach
  const u = P.map((p, i) => i === 0 || i === P.length - 1 ? [p[0], min(p[1], v[1], h[1]) + .004] : p), mz = u.reduce((s, p) => s + p[0], 0) / u.length, my = u.reduce((s, p) => s + p[1], 0) / u.length, xi = W * .80, sh = new THREE.Shape(u.map(p => new THREE.Vector2(mz + (p[0] - mz) * .97, my + (p[1] - my) * .97))), tg = new THREE.ShapeGeometry(sh), tp = tg.attributes.position; for (let i = 0; i < tp.count; i++) tp.setXYZ(i, sd * xi, tp.getY(i), tp.getX(i)); tg.computeVertexNormals();
  const sitzF = c.tuerF ||= '#' + new THREE.Color(...(d.innenF || [.05, .048, .046])).getHexString(), teil = (G, M, x, y, z, a, b, e, rx = 0) => { const q = new THREE.Mesh(G, M); q.position.set(sd * x, y, z); q.scale.set(a, b, e); q.rotation.x = rx; q.receiveShadow = true; in_.add(q); return q; }, yt = min(v[1], h[1]), yb = P.reduce((m, p) => min(m, p[1]), 9), H = yt - yb, zh = h[0], zv = P.reduce((m, p) => p[1] < yb + .02 ? max(m, p[0]) : m, -9), lz = zv - zh;
  const tm = new THREE.Mesh(tg, mat('#2b2b2f')); tm.receiveShadow = true; in_.add(tm);
  teil(WUERFEL, mat(sitzF === '#000000' ? '#3a3634' : sitzF, .7), xi - .012, yb + H * .66, zh + lz * .5, .03, H * .26, lz * .74); teil(WUERFEL, mat('#1a1a1c', .6), xi - .045, yb + H * .47, zh + lz * .42, .09, .045, lz * .52); teil(WUERFEL, mat('#c9ccd0', .25, 1), xi - .035, yb + H * .74, zh + lz * .78, .018, .026, .13); teil(WUERFEL, mat('#c9ccd0', .25, 1), xi - .03, yb + H * .535, zh + lz * .45, .012, .012, lz * .5); teil(RUND, mat('#111113', .9), xi - .012, yb + H * .22, zh + lz * .84, .03, H * .15, H * .15); teil(RUND, mat('#77797e', .4, .8), xi - .008, yb + H * .22, zh + lz * .84, .03, H * .165, H * .165); teil(WUERFEL, mat('#1a1a1c', .9), xi - .03, yb + H * .15, zh + lz * .36, .06, H * .2, lz * .5); teil(WUERFEL, mat('#141416', .8), xi + .05, yt + .002, zh + (v[0] - zh) * .5, W * .14, .018, (v[0] - zh) * .97);
  c.tilt.add(piv); return { piv, L, r, tg, nr: ++NR };
}
let NR = 0;
/* Innenhaut: Dach, Saeulen, Seiten und Spritzwand von innen. Ohne sie schaut man durch das Auto hindurch */
const hautM = new THREE.MeshStandardMaterial({ color: '#2a2a2e', roughness: .92, side: THREE.BackSide });
function haut(c) {
  if (c.haut?.m === c.body) { c.haut.h.geometry = c.body.geometry; return; } hautWeg(c); const P = T[c.type], W = c.d.w, v = P[P.length - 1], yb = P.reduce((m, p) => min(m, p[1]), 9), g = new THREE.Group(), h = new THREE.Mesh(c.body.geometry, hautM); h.receiveShadow = true; g.add(h);
  const zv = P.reduce((m, p) => p[1] < yb + .02 ? max(m, p[0]) : m, -9), wand = new THREE.Mesh(WUERFEL, mat('#1c1c1f', .95)); const y0 = yb - .03, y1 = v[1] - .07; wand.scale.set(W * 1.56, y1 - y0, .03); wand.position.set(0, (y0 + y1) / 2, max(zv + .1, v[0] - .04)); g.add(wand); c.tilt.add(g); c.haut = { g, h, m: c.body };
}
function hautWeg(c) { if (c.haut) { c.haut.g.removeFromParent(); c.haut = null; } }
function alleZu(c) { const L = Object.values(c.tuer || {}).filter(t => t.B).sort((a, b) => b.B.nr - a.B.nr); for (const t of L) zu(c, t); hautWeg(c); }
function zu(c, t) { for (const [m, g, s] of t.B.L) if (m.geometry === s) m.geometry = g; t.B.piv.removeFromParent(); t.B.r.dispose(); t.B.tg.dispose(); t.B = null; }
/* Tuer auf (ziel 1) oder zu (0); halt: geht nach so vielen Sekunden von selbst zu */
export function tuer(c, sd, ziel, halt = 0) {
  if (!T[c?.type] || !c.body || c.dead || ziel && (c.x - G.camera.position.x) ** 2 + (c.z - G.camera.position.z) ** 2 > 2500) return; const t = (c.tuer ||= {})[sd] ||= { k: 0, v: 0, ziel: 0, halt: 0, B: null }; if (ziel && !t.ziel && t.k < .05) ton(c, 0); t.ziel = ziel; t.halt = halt; c.tuer[-sd] ||= { k: 0, v: 0, ziel: 0, halt: 0, B: null }; OFFEN.add(c);
}
const ton = (c, zuf) => { const P = G.player; if (!P || Math.hypot(c.x - P.h.pos.x, c.z - P.h.pos.z) > 26) return; G.audio.play(zuf ? 'door' : 'tuer_auf', .9, c); };
export function tuerenWeg(c) { if (!c.tuer) return; alleZu(c); c.tuer = null; OFFEN.delete(c); }
/* Karosserie wird getauscht: Schnitt verwerfen, Stand merken; der naechste Takt schneidet neu */
export function tuerNeu(c) { if (c.tuer) alleZu(c); else hautWeg(c); }
export function tuerTick(dt) {
  for (const c of OFFEN) { if (!c.tuer || c.dead) { tuerenWeg(c); OFFEN.delete(c); continue; } let an = false; for (const s in c.tuer) if (c.tuer[s].ziel || c.tuer[s].k > 0) an = true; if (!an) { tuerenWeg(c); continue; }
    for (const s in c.tuer) { const t = c.tuer[s], sd = +s; if (t.halt > 0 && (t.halt -= dt) <= 0) t.ziel = 0; if (t.ziel && abs(c.vf || 0) > 3) t.ziel = 0; const k0 = t.k; t.k = t.ziel ? damp(t.k, 1, 9, dt) : t.k - dt * (1.4 + (1 - t.k) * 3.2); if (t.k <= 0) { t.k = 0; if (k0 > 0) { ton(c, 1); c.wank = .5; } } if (!t.B) t.B = bauen(c, sd); const e = t.k, p = t.B.piv; if (FLUEGEL[c.type]) { p.rotation.y = -sd * .22 * min(1, e * 2); p.rotation.x = 1.02 * clamp(e * 1.2 - .2, 0, 1); } else p.rotation.y = -sd * 1.08 * e; }
    haut(c); }
}
