/* Kegel-Physik: zehn Pins und eine Kugel als echte starre Koerper (Lage, Drehung, Stoesse, Reibung).
   Bahn-Lage: x quer, y hoch (0 = Bahn), z von der Foullinie (0) zu den Pins (Kopfpin 16 m) */
const { sqrt, abs, min, max, cos, sin, PI, hypot } = Math;
export const LZ = 16, BAHN = .525, RB = .1085, RINNE = .645, TIEF = .085, ENDE = 17.05, HINTEN = 17.85, GRUBE = .32;
const PH = .381, CM = .147, MP = 1.55, MB = 6.4, IXP = 1 / (MP * .0098), IYP = 1 / (MP * .00093), IBA = 1 / (.4 * MB * RB * RB);
const KU = [[.050, .047], [.114, .0605], [.185, .047], [.255, .0238], [.338, .0325]].map(([y, r]) => [y - CM, r]), RING = 6, RR = .0262, FX = [], FZ = []; for (let i = 0; i < RING; i++) { FX.push(cos(i / RING * 2 * PI) * RR); FZ.push(sin(i / RING * 2 * PI) * RR); }
export const PLATZ = []; for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) PLATZ.push([(i - r / 2) * .3048, LZ + r * .264]);
const boden = (x, z) => z > ENDE ? -GRUBE : abs(x) < BAHN ? 0 : -TIEF;
class Koerper {
  constructor(ball) { this.ball = ball; this.p = [0, 0, 0]; this.q = [0, 0, 0, 1]; this.v = [0, 0, 0]; this.w = [0, 0, 0]; this.im = ball ? 1 / MB : 1 / MP; this.I = new Float64Array(9); this.R = new Float64Array(9); this.wach = false; this.ruhe = 0; this.da = true; this.dreh(); }
  setz(x, y, z) { this.p[0] = x; this.p[1] = y; this.p[2] = z; this.q[0] = this.q[1] = this.q[2] = 0; this.q[3] = 1; this.v.fill(0); this.w.fill(0); this.wach = false; this.ruhe = 0; this.alt = 0; this.da = true; this.dreh(); }
  dreh() { const [x, y, z, w] = this.q, R = this.R; R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y - w * z); R[2] = 2 * (x * z + w * y); R[3] = 2 * (x * y + w * z); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z - w * x); R[6] = 2 * (x * z - w * y); R[7] = 2 * (y * z + w * x); R[8] = 1 - 2 * (x * x + y * y); const I = this.I; if (this.ball) { I.fill(0); I[0] = I[4] = I[8] = IBA; } else { const a = [R[1], R[4], R[7]], d = IYP - IXP; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) I[i * 3 + j] = (i === j ? IXP : 0) + d * a[i] * a[j]; } }
  auf() { return this.R[4]; }
}
export class Kegelbahn {
  constructor() { this.pins = PLATZ.map(() => new Koerper(false)); this.kugel = new Koerper(true); this.K = [...this.pins, this.kugel]; this.stell(); this.kugel.da = false; this.rest = 0; this.ton = null; this.C = []; this.nC = 0; }
  stell() { this.pins.forEach((p, i) => p.setz(PLATZ[i][0], CM, PLATZ[i][1])); }
  /* x: Startplatz, a: Winkel (rad), v: Tempo m/s, d: Drall -1..1 (Seitendrehung) */
  wirf(x, a, v, d) { const k = this.kugel; k.setz(x, RB + .02, .15); k.wach = true; k.v[0] = sin(a) * v; k.v[2] = cos(a) * v; k.v[1] = -.15; k.w[0] = cos(a) * v / RB * .45; k.w[2] = -d * 12 - sin(a) * v / RB * .45; k.rinne = 0; this.t = 0; this.rest = 0; this.getr = 0; }
  drall(d, dt) { const k = this.kugel; if (k.wach && !k.rinne) { k.w[2] -= d * dt * 11; } }
  kon(a, b, nx, ny, nz, px, py, pz, t, mu, e) {
    let c = this.C[this.nC]; if (!c) c = this.C[this.nC] = { r: new Float64Array(6), n: new Float64Array(9), jn: 0, j1: 0, j2: 0, m: new Float64Array(3) }; this.nC++; c.a = a; c.b = b; const r = c.r; r[0] = px - a.p[0]; r[1] = py - a.p[1]; r[2] = pz - a.p[2]; if (b) { r[3] = px - b.p[0]; r[4] = py - b.p[1]; r[5] = pz - b.p[2]; }
    const n = c.n; n[0] = nx; n[1] = ny; n[2] = nz; if (abs(nx) < .6) { const l = 1 / hypot(ny, nz); n[3] = 0; n[4] = nz * l; n[5] = -ny * l; } else { const l = 1 / hypot(nx, nz); n[3] = -nz * l; n[4] = 0; n[5] = nx * l; } n[6] = ny * n[5] - nz * n[4]; n[7] = nz * n[3] - nx * n[5]; n[8] = nx * n[4] - ny * n[3];
    for (let i = 0; i < 3; i++) c.m[i] = 1 / (a.im + (b ? b.im : 0) + this.dr(a, r, 0, n, i * 3) + (b ? this.dr(b, r, 3, n, i * 3) : 0)); c.jn = c.j1 = c.j2 = 0; c.mu = mu; const vn = this.rel(c, 0); c.b0 = vn < -.25 ? -e * vn : 0; c.b0 = max(c.b0, min(1.2, max(0, t - .0006) * 45)); if (vn < -.8 && this.ton) this.ton(a, b, -vn); return c;
  }
  dr(k, r, o, n, i) { const x = r[o + 1] * n[i + 2] - r[o + 2] * n[i + 1], y = r[o + 2] * n[i] - r[o] * n[i + 2], z = r[o] * n[i + 1] - r[o + 1] * n[i], I = k.I; return x * (I[0] * x + I[1] * y + I[2] * z) + y * (I[3] * x + I[4] * y + I[5] * z) + z * (I[6] * x + I[7] * y + I[8] * z); }
  rel(c, i) { const n = c.n, r = c.r, a = c.a, b = c.b; let x = a.v[0] + a.w[1] * r[2] - a.w[2] * r[1], y = a.v[1] + a.w[2] * r[0] - a.w[0] * r[2], z = a.v[2] + a.w[0] * r[1] - a.w[1] * r[0]; if (b) { x -= b.v[0] + b.w[1] * r[5] - b.w[2] * r[4]; y -= b.v[1] + b.w[2] * r[3] - b.w[0] * r[5]; z -= b.v[2] + b.w[0] * r[4] - b.w[1] * r[3]; } return x * n[i] + y * n[i + 1] + z * n[i + 2]; }
  stoss(c, i, j) { const n = c.n, r = c.r, X = n[i] * j, Y = n[i + 1] * j, Z = n[i + 2] * j, f = (k, o, s) => { k.v[0] += X * k.im * s; k.v[1] += Y * k.im * s; k.v[2] += Z * k.im * s; const a = (r[o + 1] * Z - r[o + 2] * Y) * s, b = (r[o + 2] * X - r[o] * Z) * s, d = (r[o] * Y - r[o + 1] * X) * s, I = k.I; k.w[0] += I[0] * a + I[1] * b + I[2] * d; k.w[1] += I[3] * a + I[4] * b + I[5] * d; k.w[2] += I[6] * a + I[7] * b + I[8] * d; }; f(c.a, 0, 1); if (c.b) f(c.b, 3, -1); }
  wecken(k) { if (!k.wach) { k.wach = true; k.ruhe = 0; } }
  schritt(h) {
    const P = this.pins, B = this.kugel, G = 9.81; this.nC = 0; for (const k of this.K) if (k.wach && k.da) { k.v[1] -= G * h; k.dreh(); }
    /* Kugel */ if (B.da && B.wach) {
      if (!B.rinne && abs(B.p[0]) > BAHN + .01 && B.p[2] < ENDE) { B.rinne = Math.sign(B.p[0]); if (this.ton) this.ton(B, null, 1.5); }
      if (B.rinne && B.p[2] < ENDE) { const z = B.rinne * RINNE; B.v[0] = (z - B.p[0]) * 9; B.v[1] = (RB - TIEF - B.p[1]) * 14; B.v[2] = max(2.2, B.v[2] - h * .25); B.w[0] = B.v[2] / RB; B.w[1] = B.w[2] = 0; }
      else { const f = boden(B.p[0], B.p[2]), t = f + RB - B.p[1]; if (t > 0) this.kon(B, null, 0, 1, 0, B.p[0], f, B.p[2], t, B.p[2] > ENDE ? .5 : B.p[2] < 10.2 ? .035 : .21, .1); }
      const t = B.p[2] + RB - HINTEN; if (t > 0) this.kon(B, null, 0, 0, -1, B.p[0], B.p[1], HINTEN, t, .5, .12);
      for (const p of P) if (p.da) { const dx = p.p[0] - B.p[0], dz = p.p[2] - B.p[2]; if (dx * dx + dz * dz > .12) continue; const R = p.R; for (const [o, r] of KU) { const x = p.p[0] + R[1] * o, y = p.p[1] + R[4] * o, z = p.p[2] + R[7] * o, a = x - B.p[0], b = y - B.p[1], c = z - B.p[2], s = r + RB, d2 = a * a + b * b + c * c; if (d2 < s * s) { const d = sqrt(d2) || 1e-6, n = [a / d, b / d, c / d]; this.wecken(p); this.getr = 1; this.kon(p, B, n[0], n[1], n[2], B.p[0] + n[0] * RB, B.p[1] + n[1] * RB, B.p[2] + n[2] * RB, s - d, .12, .62); } } }
    }
    /* Pins */ for (let i = 0; i < 10; i++) { const p = P[i]; if (!p.da) continue; const R = p.R;
      for (let j = i + 1; j < 10; j++) { const q = P[j]; if (!q.da || !p.wach && !q.wach) continue; const ax = p.p[0] - q.p[0], ay = p.p[1] - q.p[1], az = p.p[2] - q.p[2]; if (ax * ax + ay * ay + az * az > .2) continue; const S = q.R; let bt = 0, bb = null; for (const [o, r] of KU) { const x = p.p[0] + R[1] * o, y = p.p[1] + R[4] * o, z = p.p[2] + R[7] * o; for (const [u, s] of KU) { const a = x - q.p[0] - S[1] * u, b = y - q.p[1] - S[4] * u, c = z - q.p[2] - S[7] * u, m = r + s, d2 = a * a + b * b + c * c; if (d2 < m * m) { const d = sqrt(d2) || 1e-6, t = m - d; if (t > bt) { bt = t; bb = [a / d, b / d, c / d, x - a / d * r, y - b / d * r, z - c / d * r]; } } } } if (bb) { this.wecken(p); this.wecken(q); this.kon(p, q, ...bb, bt, .14, .6); } }
      if (!p.wach) continue;
      /* Fuss */ if (R[4] > .3) for (let k = 0; k < RING; k++) { const x = R[0] * FX[k] - R[1] * CM + R[2] * FZ[k] + p.p[0], y = R[3] * FX[k] - R[4] * CM + R[5] * FZ[k] + p.p[1], z = R[6] * FX[k] - R[7] * CM + R[8] * FZ[k] + p.p[2], f = boden(x, z), t = f - y; if (t > 0 && t < .06) this.kon(p, null, 0, 1, 0, x, y, z, t, .3, .15); }
      for (let k = 0; k < 5; k++) { const [o, r] = KU[k], x = p.p[0] + R[1] * o, y = p.p[1] + R[4] * o, z = p.p[2] + R[7] * o, f = boden(x, z), t = f + r - y; if (t > 0 && R[4] < .95) { if (t < .075) this.kon(p, null, 0, 1, 0, x, y - r, z, t, .3, .32); else if (abs(x) > BAHN - .02 && z < ENDE) this.kon(p, null, x > 0 ? -1 : 1, 0, 0, x, y, z, .004, .2, .3); } const wx = abs(x) + r - .79; if (wx > 0) this.kon(p, null, x > 0 ? -1 : 1, 0, 0, x > 0 ? .79 : -.79, y, z, wx, .2, .55); const wz = z + r - HINTEN; if (wz > 0) this.kon(p, null, 0, 0, -1, x, y, HINTEN, wz, .5, .15); }
    }
    /* Loeser */ const C = this.C, n = this.nC; for (let it = 0; it < 9; it++) for (let i = 0; i < n; i++) { const c = C[i], dn = (c.b0 - this.rel(c, 0)) * c.m[0], jn = max(0, c.jn + dn); this.stoss(c, 0, jn - c.jn); c.jn = jn; const g = c.mu * jn; let d = -this.rel(c, 3) * c.m[1], j = max(-g, min(g, c.j1 + d)); this.stoss(c, 3, j - c.j1); c.j1 = j; d = -this.rel(c, 6) * c.m[2]; j = max(-g, min(g, c.j2 + d)); this.stoss(c, 6, j - c.j2); c.j2 = j; }
    /* Bewegen, einschlafen */ let w = 0; for (const k of this.K) { if (!k.wach || !k.da) continue; const p = k.p, v = k.v, o = k.w, q = k.q, d = k.ball ? 1 : 1 - h * .35; p[0] += v[0] * h; p[1] += v[1] * h; p[2] += v[2] * h; o[0] *= d; o[1] *= d; o[2] *= d; const [x, y, z, s] = q, a = o[0] * h / 2, b = o[1] * h / 2, c = o[2] * h / 2; q[0] = x + a * s + b * z - c * y; q[1] = y + b * s + c * x - a * z; q[2] = z + c * s + a * y - b * x; q[3] = s - a * x - b * y - c * z; const l = 1 / hypot(...q); q[0] *= l; q[1] *= l; q[2] *= l; q[3] *= l; k.dreh(); const e = v[0] * v[0] + v[1] * v[1] + v[2] * v[2] + (o[0] * o[0] + o[1] * o[1] + o[2] * o[2]) * (k.ball ? .01 : .006); k.ruhe = e < (k.ball ? .01 : .0035) ? k.ruhe + h : 0; if (!k.ball && p[2] > ENDE && p[1] < -.1) { k.alt = (k.alt || 0) + h; if (k.alt > .9) k.ruhe = 1; } if (k.ruhe > .28 || p[1] < -1) { k.wach = false; v.fill(0); o.fill(0); } else w = 1; }
    this.rest = w ? 0 : this.rest + h;
  }
  up(dt) { let n = Math.ceil(dt / .0036), h = dt / n; while (n-- > 0) this.schritt(h); this.t += dt; }
  steht(i) { const p = this.pins[i]; return p.da && p.R[4] > .9 && p.p[1] > CM - .03 && p.p[2] < ENDE; }
  zahl() { let n = 0; for (let i = 0; i < 10; i++) if (this.steht(i)) n++; return n; }
  ruhig() { return this.pins.every(p => !p.wach); }
}
/* Zaehlen nach den echten Regeln. R = [[a, b?, c?], ...], n = Zahl der Runden. Liefert Zwischenstaende (null = noch offen) */
export function zaehl(R, n) {
  const W = R.flat(), out = []; let i = 0, s = 0; for (let r = 0; r < n; r++) { const a = W[i], b = W[i + 1], c = W[i + 2]; if (a === undefined) { out.push(null); continue; } if (r === n - 1) { const q = R[r], f = q.length === 3 || q.length === 2 && q[0] + q[1] < 10; if (f) { s += q.reduce((x, y) => x + y, 0); out.push(s); } else out.push(null); continue; } if (a === 10) { if (c === undefined) { out.push(null); s = NaN; } else { s += 10 + b + c; out.push(s); } i += 1; } else { if (b === undefined) { out.push(null); s = NaN; } else if (a + b === 10) { if (c === undefined) { out.push(null); s = NaN; } else { s += 10 + c; out.push(s); } } else { s += a + b; out.push(s); } i += 2; } }
  return out.map(x => x === null || isNaN(x) ? null : x);
}
