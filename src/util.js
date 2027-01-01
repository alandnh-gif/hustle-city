import * as THREE from 'three';

export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const wrap = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
export const dampAng = (a, b, l, dt) => a + wrap(b - a) * (1 - Math.exp(-l * dt));
export const hyp = Math.hypot;
export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];
export function rng(seed) {
  let s = seed >>> 0;
  const f = () => { f.n++; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  f.n = 0; f.r = (a, b) => a + f() * (b - a);
  f.i = (a, b) => Math.floor(f.r(a, b + 1));
  f.pick = a => a[Math.floor(f() * a.length)];
  return f;
}
const colCache = new Map();
export function col(c) {
  if (c.isColor) return c;
  let k = colCache.get(c);
  if (!k) colCache.set(c, k = new THREE.Color(c));
  return k;
}
export function noise3(x, y, z) { // glattes Wertrauschen 0..1
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), f = t => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const h = (a, b, c) => { let n = Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 1274126177) | 0; n = Math.imul(n ^ n >>> 13, 1103515245); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
  const L = (c) => lerp(lerp(h(xi, yi, zi + c), h(xi + 1, yi, zi + c), u), lerp(h(xi, yi + 1, zi + c), h(xi + 1, yi + 1, zi + c), u), v);
  return lerp(L(0), L(1), w);
}

/* Sammelt Formen zu EINER Geometrie mit Eckpunktfarben (und wahlweise Knochen). */
export class Geo {
  constructor(skin) { this.p = []; this.n = []; this.c = []; this.ix = []; this.skin = skin; this.si = []; this.sw = []; }
  _weights(w, k) {
    if (!this.skin) return;
    const a = [0, 0, 0, 0], b = [0, 0, 0, 0];
    (typeof w === 'number' ? [[w, 1]] : w).forEach(([bi, bw], i) => { a[i] = bi; b[i] = bw; });
    while (k--) { this.si.push(...a); this.sw.push(...b); }
  }
  add(g, m, c, w = 0) {
    const base = this.p.length / 3, pos = g.attributes.position, nor = g.attributes.normal;
    const v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m), cc = col(c);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z);
      this.c.push(cc.r, cc.g, cc.b);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.ix.push(base + g.index.getX(i));
    else for (let i = 0; i < pos.count; i++) this.ix.push(base + i);
    this._weights(w, pos.count);
    return this;
  }
  box(x, y, z, sx, sy, sz, c, w, r) { return this.add(BOX, mat4(x, y, z, sx, sy, sz, r), c, w); }
  sph(x, y, z, sx, sy, sz, c, w, r) { return this.add(SPH, mat4(x, y, z, sx, sy, sz, r), c, w); }
  cyl(x, y, z, r, h, c, w, rot, seg = 16, r2 = r) { return this.add(cylG(r, r2, h, seg), mat4(x, y, z, 1, 1, 1, rot), c, w); }
  /* Ringe {p:[x,y,z],a,b,n,col,w,tilt} zu einem glatten Koerper verbinden */
  loft(rings, { seg = 14, axis = 'y', cap = true, fill = 0 } = {}) { // fill: Zwischenringe in den Deckeln fuer feine Farbmuster
    const g = new THREE.BufferGeometry(), P = [], I = [], C = [], W = [];
    const ax = axis === 'y' ? 1 : 2, up = rings[rings.length - 1].p[ax] >= rings[0].p[ax];
    const ringPts = r => {
      const o = [], e = 2 / (r.n || 2);
      for (let j = 0; j < seg; j++) {
        const t = j / seg * TAU, ca = Math.cos(t), sa = Math.sin(t);
        const u = Math.sign(ca) * Math.abs(ca) ** e * r.a, v = Math.sign(sa) * Math.abs(sa) ** e * r.b;
        o.push(axis === 'y' ? [r.p[0] + u, r.p[1] + (r.tilt || 0) * sa, r.p[2] + v] : [r.p[0] + u, r.p[1] + v, r.p[2]]);
      }
      return o;
    };
    const put = (pt, r, t) => { P.push(...pt); const c = col(typeof r.col === 'function' ? r.col(t, pt) : r.col); C.push(c.r, c.g, c.b); W.push(r.w ?? 0); return P.length / 3 - 1; };
    const flip = (axis === 'y') === up;
    const rows = rings.map(r => ringPts(r).map((pt, j) => put(pt, r, j / seg * TAU)));
    const tri = (a, b, c) => flip ? I.push(a, c, b) : I.push(a, b, c);
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < seg; j++) {
      const k = (j + 1) % seg, a = rows[i][j], b = rows[i][k], c = rows[i + 1][j], d = rows[i + 1][k];
      tri(a, b, c); tri(b, d, c);
    }
    if (cap) for (const e of [0, 1]) {
      const r = rings[e ? rings.length - 1 : 0], pts = ringPts(r), m = put([...r.p], r, 0), ids = pts.map((q, j) => put(q, r, j / seg * TAU));
      let o = ids; for (let f = fill; f > 0; f--) { const s = f / (fill + 1), n = pts.map((q, j) => put(q.map((v, i) => r.p[i] + (v - r.p[i]) * s), r, j / seg * TAU)); for (let j = 0; j < seg; j++) { const k = (j + 1) % seg; if (e) { tri(o[j], o[k], n[j]); tri(o[k], n[k], n[j]); } else { tri(o[k], o[j], n[j]); tri(o[k], n[j], n[k]); } } o = n; }
      for (let j = 0; j < seg; j++) { const k = (j + 1) % seg; e ? tri(m, o[j], o[k]) : tri(m, o[k], o[j]); }
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    const base = this.p.length / 3, n = g.attributes.normal.array;
    for (const v of P) this.p.push(v); for (const v of n) this.n.push(v); for (const v of C) this.c.push(v);
    for (const i of I) this.ix.push(base + i);
    if (this.skin) for (const w of W) this._weights(w, 1);
    return this;
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    if (this.skin) { g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4)); }
    g.setIndex(this.ix); g.computeBoundingSphere();
    return g;
  }
}
export const BOX = new THREE.BoxGeometry(1, 1, 1);
export const SPH = new THREE.SphereGeometry(1, 12, 9);
const cylC = new Map();
export function cylG(r1, r2, h, seg) { const k = [r1, r2, h, seg].join(); if (!cylC.has(k)) cylC.set(k, new THREE.CylinderGeometry(r2, r1, h, seg)); return cylC.get(k); }
export function mat4(x, y, z, sx = 1, sy = 1, sz = 1, r) {
  const q = new THREE.Quaternion(); if (r) q.setFromEuler(new THREE.Euler(r[0], r[1], r[2], r[3] || "XYZ"));
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(sx, sy, sz));
}
/* Speicher sparen: iPads erlauben nur begrenzt viel Speicher fuer Zeichenflaechen. Jede Flaeche wird angemeldet,
   nach dem Hochladen in die Grafikkarte geleert, und Hilfsflaechen ohne Textur ebenso. */
const CV = [], TX = []; let runde = 0;
export function canvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); if (!x) throw new Error('Zu wenig Speicher zum Zeichnen'); CV.push([c, runde]); return [c, x]; }
/* Wird eine Textur weggeworfen, bevor sie geraeumt ist, darf raeumen() sie nicht wieder hochladen (sonst bleibt sie fuer immer liegen) */
export function merke(t) { TX.push([t, runde]); t.addEventListener('dispose', () => { const i = TX.findIndex(e => e[0] === t); if (i >= 0) TX.splice(i, 1); }); return t; }
export const behalte = c => { const i = CV.findIndex(e => e[0] === c); if (i >= 0) CV.splice(i, 1); return c; };
export const cvTex = c => merke(new THREE.CanvasTexture(c));
export function raeumen(R, klein, alles) {
  const alt = r => alles || r < runde - 1, belegt = new Set(); let n = 0;
  for (let i = TX.length - 1; i >= 0; i--) { const [t, r] = TX[i], q = t.image; if (!alt(r)) { belegt.add(q); continue; } if (TX.some(e => e[0].image === q && !alt(e[1]))) { belegt.add(q); continue; } const w = q.width, h = q.height; if (!w) { TX.splice(i, 1); continue; } n++;
    if (klein && q.getContext && w >= 1024 && (klein > 1 || !t.colorSpace) && w === h && w < 2048) { const c = document.createElement('canvas'); c.width = w >> 1; c.height = h >> 1; const x = c.getContext('2d'); x.drawImage(q, 0, 0, w >> 1, h >> 1); t.source = new THREE.Source(c); R.initTexture(t); c.width = c.height = 0; } else R.initTexture(t);
    TX.splice(i, 1); if (!TX.some(e => e[0].image === q)) { if (q.getContext) q.width = q.height = 0; else q.src = ''; } else belegt.add(q); t.source = new THREE.Source({ width: w, height: h }); }
  for (let i = CV.length - 1; i >= 0; i--) if (alt(CV[i][1])) { const c = CV[i][0]; if (belegt.has(c)) continue; c.width = c.height = 0; CV.splice(i, 1); } runde++; return n; }
export function tex(c, { srgb = true, repeat = true, aniso = 8 } = {}) {
  const t = cvTex(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; return t;
}
export function normalFrom(c, strength = 2) { // Hoehenbild -> Normalmap
  const w = c.width, h = c.height, s = c.getContext('2d').getImageData(0, 0, w, h).data, [o, x] = canvas(w, h), im = x.createImageData(w, h), d = im.data;
  const H = (i, j) => s[(((j + h) % h) * w + (i + w) % w) * 4] / 255;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const nx = (H(i - 1, j) - H(i + 1, j)) * strength, ny = (H(i, j + 1) - H(i, j - 1)) * strength, l = 1 / hyp(nx, ny, 1), k = (j * w + i) * 4;
    d[k] = (nx * l * .5 + .5) * 255; d[k + 1] = (ny * l * .5 + .5) * 255; d[k + 2] = (l * .5 + .5) * 255; d[k + 3] = 255;
  }
  x.putImageData(im, 0, 0); return tex(o, { srgb: false });
}
export const euro = n => Math.round(n).toLocaleString('de-DE') + ' €';

/* auf diesem Material bleibt kein Schnee liegen */
export const ohne = m => { m.defines ||= {}; m.defines.KEINSCHNEE = 1; return m; };
