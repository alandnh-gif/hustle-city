/* Echte Tueren: gehen auf, wenn jemand kommt, und schwingen danach zu. Arten: holz, metall, glas, schieb (Glas, zwei Fluegel), tor (Holz, seitlich), rolltor
   W.tuer: { x, z, y, a (Blick nach draussen), w, h, art, c, zu() } in Plan-Lage, wird mitgebogen */
import * as THREE from 'three';
import { G } from './state.js';
import { hinP, hin } from './biegen.js';
import { propMat, glassMat } from './models.js';
import { greif } from './human.js';
import { damp, clamp, hyp } from './util.js';
const { sin, cos, PI, abs, min } = Math, T = [], geos = new Map(), v = new THREE.Vector3(), c1 = new THREE.Color();
export const bau = () => { const p = [], n = [], c = [], ix = []; const q = { box(x, y, z, a, b, d, f) { c1.set(f); const X = a / 2, Y = b / 2, Z = d / 2; for (const [nx, ny, nz, e] of [[1, 0, 0, [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]]], [-1, 0, 0, [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]]], [0, 1, 0, [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]]], [0, -1, 0, [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]], [0, 0, 1, [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]], [0, 0, -1, [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]]]]) { const k = p.length / 3; for (const [i, j, l] of e) { p.push(x + i * X, y + j * Y, z + l * Z); n.push(nx, ny, nz); c.push(c1.r, c1.g, c1.b); } ix.push(k, k + 1, k + 2, k, k + 2, k + 3); } return q; }, geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); return g; } }; return q; };
const heller = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
/* Fluegel: Scharnier bei x = 0, reicht bis x = w. Liefert [fest, glas] */
function fluegel(art, w, h, c) {
  const key = [art, w, h, c].join(); if (geos.has(key)) return geos.get(key); const B = bau(), gl = bau(); let glas = 0; const griff = (x, y, z) => { for (const s of [-1, 1]) { B.box(x, y, s * (z + .012), .045, .2, .018, '#a9a290'); B.box(x - .055, y + .03, s * (z + .05), .15, .024, .024, '#d8d2c0'); B.box(x, y + .03, s * (z + .03), .024, .024, .05, '#d8d2c0'); } };
  if (art === 'holz') { const d = .05, r = .13, D = heller(c, .72), L = heller(c, 1.18); B.box(w / 2, h / 2, 0, w, h, d * .6, D); for (const x of [r / 2, w - r / 2]) B.box(x, h / 2, 0, r, h, d, c); for (const y of [.11, h * .46, h - .075]) B.box(w / 2, y, 0, w - r * 2, y < .2 ? .22 : .15, d, c); B.box(w / 2, h / 2, 0, .09, h, d * .98, c); for (const s of [-1, 1]) for (const [y, H] of [[h * .25, h * .30], [h * .71, h * .36]]) B.box(w / 2 + s * (w / 4 - .035), y + .02, 0, w / 2 - r - .11, H, d * .84, L); griff(w - .07, h * .48, d / 2); }
  else if (art === 'metall') { B.box(w / 2, h / 2, 0, w, h, .05, c); for (const s of [-1, 1]) { B.box(w / 2, .16, s * .027, w - .04, .26, .006, heller(c, .7)); B.box(w / 2, h * .74, s * .028, w * .42, h * .2, .008, '#1b2126'); } griff(w - .07, h * .48, .026); }
  else if (art === 'gepolstert') { B.box(w / 2, h / 2, 0, w, h, .07, heller(c, .55)); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) for (let j = 0; j < 7; j++) B.box(w * (i + .5) / 3, h * (j + .5) / 7, s * .04, w / 3 - .02, h / 7 - .02, .02, c); for (const s of [-1, 1]) B.box(w - .09, h * .5, s * .085, .03, .6, .03, '#d9b45b'); }
  else if (art === 'gitter') { for (let i = 0; i <= 8; i++) B.box(.02 + (w - .04) * i / 8, h / 2, 0, .026, h, .026, '#8d969b'); for (const y of [.03, h * .5, h - .03]) B.box(w / 2, y, 0, w, .05, .05, '#7d868b'); B.box(w - .09, h * .48, 0, .16, .2, .08, '#4b5358'); }
  else if (art === 'tor') { const n = Math.round(w / .22); for (let i = 0; i < n; i++) B.box(w * (i + .5) / n, h / 2, 0, w / n - .012, h, .045, heller(c, .9 + (i * 7 % 5) * .05)); for (const y of [.25, h - .25]) for (const s of [-1, 1]) B.box(w / 2, y, s * .035, w, .18, .035, heller(c, .8)); for (const s of [-1, 1]) B.box(w - .18, h * .45, s * .07, .04, .32, .05, '#2b2d30'); }
  else { /* Glas im Rahmen */ glas = 1; const r = art === 'schieb' ? .055 : .07; for (const x of [r / 2, w - r / 2]) B.box(x, h / 2, 0, r, h, .05, c); B.box(w / 2, h - r / 2, 0, w, r, .05, c); B.box(w / 2, .09, 0, w, .18, .05, c); gl.box(w / 2, h / 2 + .05, 0, w - r * 2, h - .2, .012, '#ffffff'); if (art !== 'schieb') for (const s of [-1, 1]) { B.box(w - .11, h * .5, s * .06, .026, .7, .026, '#c9ced1'); for (const q of [-.3, .3]) B.box(w - .11, h * .5 + q, s * .035, .02, .02, .05, '#c9ced1'); } else B.box(w / 2, 1.1, .008, w - r * 2, .05, .008, '#e8eef0'); }
  const R = [B.geo(), glas ? gl.geo() : null]; geos.set(key, R); return R;
}
/* nach dem Biegen einmal aufbauen */
export function tuerenBau() {
  for (const t of G.world.tuer || []) {
    const [x, z, a] = hinP(t.x, t.z, t.a), d = { ...t, x, z, a, auf: 0, v: 0, ziel: 0, seite: 1, L: [], ruhe: 0, g: new THREE.Group() }; d.g.position.set(x, t.y, z); d.g.rotation.y = a; const zwei = t.art === 'schieb' || t.zwei || t.art === 'tor', w = zwei ? t.w / 2 : t.w;
    for (const s of zwei ? [-1, 1] : [t.links ? 1 : -1]) { const [fest, glas] = fluegel(t.art, +(w - .006).toFixed(3), t.h, t.c || '#2b3034'), p = new THREE.Group(); for (const [g, m] of [[fest, propMat], [glas, glassMat]]) if (g) { const e = new THREE.Mesh(g, m); e.castShadow = m === propMat; e.receiveShadow = true; e.layers.enable(1); p.add(e); } p.position.x = s * t.w / 2; p.rotation.y = s > 0 ? PI : 0; p.userData = { s, x0: p.position.x, r0: p.rotation.y }; d.g.add(p); d.L.push(p); }
    d.g.visible = false; G.scene.add(d.g); t.d = d; T.push(d);
    if (t.zu) { const [X, Z] = [t.x, t.z], q = abs(cos(t.a)) > .7, l = t.w / 2; d.riegel = []; const n = abs(sin(2 * t.a)) < .05 ? 1 : Math.ceil(t.w / .3); for (let i = 0; i < n; i++) { const u = ((i + .5) / n - .5) * t.w, hx = n > 1 ? .17 : q ? l : .08, hz = n > 1 ? .17 : q ? .08 : l, cx = X + cos(t.a) * u, cz = Z - sin(t.a) * u; const [wx, wz] = hin(cx, cz); d.riegel.push(G.world.solid(wx - hx, t.y, wz - hz, wx + hx, t.y + t.h, wz + hz)); } }
  }
}
export const TUEREN = T;
export const tuerBei = (x, z, r = 2) => { let b = null, l = r; for (const d of T) { const q = hyp(d.x - x, d.z - z); if (q < l) { l = q; b = d; } } return b; };
/* jedes Bild: naheliegende Tueren oeffnen und schliessen */
let liste = [], lt = 0, lx = 0, lz = 0;
export function hausTuerTick(dt) {
  const C = G.camera.position, P = G.player; if ((lt -= dt) < 0 || abs(P.x - lx) > 6 || abs(P.z - lz) > 6) { lt = .5; lx = P.x; lz = P.z; liste = []; for (const d of T) { const l = min(hyp(d.x - C.x, d.z - C.z), hyp(d.x - P.x, d.z - P.z)), an = l < [45, 60, 80, 110][G.quality] && abs(d.y - C.y) < 40; d.g.visible = an; if (an) liste.push(d); } }
  for (const d of liste) {
    const zu = d.zu?.() ? 1 : 0; if (d.riegel && d.zuW !== zu) { d.zuW = zu; for (const b of d.riegel) b.on = !!zu; }
    let nah = null, l0 = 9; if (!zu && d.fest !== 1) { const S = sin(d.a), K = cos(d.a), pr = (x, y, z, r, v) => { const dx = x - d.x, dz = z - d.z; if (abs(dx) > 4 || abs(dz) > 4 || abs(y - d.y) > 1.6) return; const aus = dx * S + dz * K, seit = abs(dx * K - dz * S); if (seit < d.w / 2 + .7 && abs(aus) < r && abs(aus) < l0) { l0 = abs(aus); nah = aus; } void v; };
      if (!P.car && !P.gone || G.cine.on) pr(P.x, P.y, P.z, 1.7 + min(1.6, hyp(P.h.vx, P.h.vz) * .28)); for (const Q of [G.peds, G.cops]) for (const n of Q || []) pr(n.h.pos.x, n.h.pos.y, n.h.pos.z, 1.5); for (const k in G.folk || {}) { const f = G.folk[k]; if (f.h?.mesh.visible) pr(f.h.pos.x, f.h.pos.y, f.h.pos.z, 1.1); } if (G.dog?.h || G.dog?.x) pr(G.dog.x, G.dog.y ?? d.y, G.dog.z, 1); }
    if (d.fest === 2) nah = nah ?? 1; if (nah !== null) { if (!d.ziel) { d.ziel = 1; if (d.auf < .08) { d.seite = nah >= 0 || d.innen ? -1 : 1; if (d.innen) d.seite = -1; } d.neu = .45; if (hyp(d.x - P.x, d.z - P.z) < 14) ton(d, 1); } d.ruhe = .9; } else if ((d.ruhe -= dt) < 0 && d.ziel) { d.ziel = 0; } if (zu) d.ziel = 0;
    const alt = d.auf; d.v = damp(d.v, clamp((d.ziel - d.auf) * (d.art === 'tor' ? 3.2 : 6.5), -2.1, d.art === 'tor' ? 1.5 : 3.4), 14, dt); d.auf = clamp(d.auf + d.v * dt, 0, 1); if (alt > .03 && d.auf <= .03 && !d.ziel) { d.auf = 0; d.v = 0; if (hyp(d.x - P.x, d.z - P.z) < 14) ton(d, 0); }
    if (d.auf !== d.gez) { d.gez = d.auf; const e = d.auf * d.auf * (3 - 2 * d.auf); for (const p of d.L) { const u = p.userData; if (d.art === 'schieb') p.position.x = u.x0 + u.s * e * (d.w / 2 - .06); else if (d.art === 'tor') p.position.x = u.x0 + u.s * e * (d.w / 2 - .04); else p.rotation.y = u.r0 + (u.s < 0 ? 1 : -1) * d.seite * -e * 1.62; } }
    /* Hand an die Klinke */ if (d.neu > 0) { d.neu -= dt; const p = d.L[0]; if (p && !P.car && !P.wp && !P.act && P.h.mesh.visible && !['schieb', 'tor'].includes(d.art) && hyp(d.x - P.x, d.z - P.z) < 1.5 && !G.cine.on) { v.set(d.L.length > 1 ? d.w / 2 - .11 : d.w - .11, d.h * .48, d.seite < 0 ? .06 : -.06); p.localToWorld(v); d.hand = v.clone(); } else d.neu = 0; }
  }
}
/* nach der Bewegung der Figur aufrufen: Hand fuehrt die Tuer */
export function tuerHand() { const P = G.player; for (const d of liste) if (d.neu > 0 && d.hand) { const k = sin(PI * clamp(1 - d.neu / .45, 0, 1)); greif(P.h, -1, d.hand, k); } }
function ton(d, auf) { const A = G.audio; if (d.art === 'schieb') { A.noise(.35, auf ? 900 : 700, .05, 'bandpass', 1.5); return; } if (auf) A.play('door', .7); else A.play(d.art === 'glas' || d.art === 'holz' ? 'step' : 'block', .6); }
