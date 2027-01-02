/* Geschwungene Stadt: Haeuser und Strassen sind auf einem geraden Raster geplant und werden beim Bauen sanft verbogen.
   hin: Plan -> Welt, her: Welt -> Plan. Zwei schraege Wellen drehen die Strassen, rechte Winkel bleiben dabei erhalten. */
const { sin, atan2, hypot, min, max, floor } = Math;
const S = u => (u = u < 0 ? 0 : u > 1 ? 1 : u, u * u * u * (u * (u * 6 - 15) + 10));
const huelle = (x, z) => { const w = S((x - 225) / 70); return S((x + 201) / 95) * S((z + 900) / 110) * S((790 - x) / 110) * ((1 - w) * (1 - S((z - 120) / 100)) + w * S((128 - z) / 95)) * (1 - S((x - 345) / 90) * S((-205 - z) / 40)); }; // der Flughafen liegt gerade
export const gebogen = (x, z) => x > -201 && x < 790 && z > -900 && z < (x < 225 ? 220 : x > 295 ? 128 : 220);
export function hin(x, z) { if (!gebogen(x, z)) return [x, z]; const e = huelle(x, z), p = x + z, q = x - z, f = 6.1 * sin(.0175096 * p + 5.849175) + 2.3 * sin(.0305458 * p + 4.852632), g = 6.1 * sin(.0175469 * q + .0742413) + 2.3 * sin(.0325837 * q + 3.4599507); return [x + (g - f) * e, z + (g + f) * e]; }
/* Umkehrung als feines Raster, damit sie im Spiel fast nichts kostet */
const X0 = -214, Z0 = -912, C = 3, NX = 338, NZ = 384; let U = null;
function raster() { U = new Float32Array(NX * NZ * 2); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = X0 + i * C, z = Z0 + j * C; let a = x, b = z; for (let k = 0; k < 9; k++) { const [u, v] = hin(a, b); a += x - u; b += z - v; } const o = (j * NX + i) * 2; U[o] = a - x; U[o + 1] = b - z; } }
export function her(x, z) { const u = (x - X0) / C, v = (z - Z0) / C; if (u < 0 || v < 0 || u >= NX - 1 || v >= NZ - 1) return [x, z]; if (!U) raster(); const i = floor(u), j = floor(v), f = u - i, g = v - j, o = (j * NX + i) * 2, q = o + NX * 2, a = (1 - f) * (1 - g), b = f * (1 - g), c = (1 - f) * g, d = f * g; return [x + U[o] * a + U[o + 2] * b + U[q] * c + U[q + 2] * d, z + U[o + 1] * a + U[o + 3] * b + U[q + 1] * c + U[q + 3] * d]; }
/* Ableitung: wohin zeigen die beiden Planrichtungen in der Welt? */
export function jac(x, z) { if (!gebogen(x, z)) return [1, 0, 0, 1]; const h = .25, [a, b] = hin(x + h, z), [c, d] = hin(x - h, z), [e, f] = hin(x, z + h), [g, k] = hin(x, z - h); return [(a - c) * 2, (e - g) * 2, (b - d) * 2, (f - k) * 2]; }
/* Blickrichtung mitdrehen */
export const hinH = (x, z, h) => { const J = jac(x, z), s = sin(h), c = Math.cos(h); return atan2(J[0] * s + J[1] * c, J[2] * s + J[3] * c) + (h - atan2(s, c)); };
export const hinR = (x, z, a, b) => { const J = jac(x, z), u = J[0] * a + J[1] * b, v = J[2] * a + J[3] * b, l = hypot(u, v) || 1; return [u / l, v / l]; };
export const hinP = (x, z, h) => { const [a, b] = hin(x, z); return h === undefined ? [a, b] : [a, b, hinH(x, z, h)]; };
/* Waehrend des Bauens rechnet alles im Plan, danach in der Welt */
export const B = { an: false };
export const zuPlan = (x, z) => B.an ? her(x, z) : [x, z];
/* Gespeicherte Orte (Plan) in die Welt uebertragen */
export function biege(o) { if (!o || typeof o.x !== 'number' || typeof o.z !== 'number' || o._b) return o; const x = o.x, z = o.z; if (!gebogen(x, z)) return o; if (typeof o.h === 'number') o.h = hinH(x, z, o.h); [o.x, o.z] = hin(x, z); Object.defineProperty(o, '_b', { value: 1 }); return o; }
export function biegeL(a, h) { const x = a[0], z = a[1]; if (!gebogen(x, z)) return a; if (h !== undefined && typeof a[h] === 'number') a[h] = hinH(x, z, a[h]); [a[0], a[1]] = hin(x, z); return a; }
/* ganze Form (Punkte im Plan) mitbiegen */
export function biegeGeo(g) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const [x, z] = hin(p.getX(i), p.getZ(i)); p.setX(i, x); p.setZ(i, z); } p.needsUpdate = true; g.computeBoundingSphere(); return g; }
/* Liegt ein Ort der Welt in einem Kasten aus dem Plan? */
export const drin = (b, x, z, r = 0) => { const [u, v] = her(x, z); return u > b[0] - r && u < b[2] + r && v > b[1] - r && v < b[3] + r; };
void min; void max;
