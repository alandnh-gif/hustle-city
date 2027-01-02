/* Motoren: Kennwerte, Getriebe, Klang aus einzelnen Zuendungen, Burnout-Hilfen und Flammen aus dem Auspuff.
   Jeder Motor wird aus seinen Zylindern berechnet: Zuendfolge, zwei Auspuffrohre, Nachhall im Rohr, Ansaugen. Darum klingt ein V12 wirklich nach zwoelf Zylindern. */
import * as THREE from 'three';
import { G } from './state.js';
import { clamp, damp, rnd, canvas, cvTex } from './util.js';
/* z Zylinder, b Bankfolge (Auspuffseite je Zuendung), lo/ro Leerlauf/rote Zone, t Druckstoss in ms, d1/d2 Rohrlaenge in ms, fb Nachhall, v Ungleichmaessigkeit, n Ansaugrauschen, dr Verzerrung, h Helligkeit, g Gaenge, kw/km Zuschlag fuer Kraft/Spitze, fl Flammen */
export const MOTOREN = {
  '': { n: 'Serienmotor', p: 0, kw: 0, km: 0 },
  r4t: { n: '2,0 Turbo-Vierzylinder', z: 4, b: [0, 0, 0, 0], lo: 900, ro: 7200, t: 1.5, d1: 5.2, d2: 5.2, fb: .55, v: .16, nz: .22, dr: 1.9, h: 1, g: 6, kw: 3, km: 4, p: 480, fl: 1, pf: .5 },
  r6: { n: '3,0 Reihensechser Biturbo', z: 6, b: [0, 0, 0, 1, 1, 1], lo: 800, ro: 7300, t: 1.15, d1: 4.3, d2: 4.6, fb: .5, v: .08, nz: .15, dr: 1.7, h: 1.05, g: 7, kw: 4.5, km: 7, p: 900, fl: 1, pf: .3 },
  b6: { n: '4,0 Sechszylinder-Boxer', z: 6, b: [0, 1, 0, 1, 0, 1], lo: 950, ro: 8800, t: .95, d1: 3.1, d2: 4.4, fb: .58, v: .12, nz: .22, dr: 2.3, h: 1.25, g: 7, kw: 5.5, km: 9, p: 1500, fl: 1 },
  v8: { n: '5,0 V8', z: 8, b: [0, 1, 0, 0, 1, 0, 1, 1], lo: 680, ro: 6800, t: 1.9, d1: 5.4, d2: 7.6, fb: .5, v: .2, nz: .12, dr: 2, h: .8, g: 6, kw: 6.5, km: 9, p: 1900, fl: 1 },
  v8k: { n: '6,2 V8 mit Kompressor', z: 8, b: [0, 1, 0, 0, 1, 0, 1, 1], lo: 720, ro: 6600, t: 2.1, d1: 6.1, d2: 8.6, fb: .56, v: .24, nz: .16, dr: 2.8, h: .85, g: 8, kw: 9, km: 11, p: 3200, fl: 1, kp: .5 },
  v10: { n: '5,2 V10', z: 10, b: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1], lo: 950, ro: 8700, t: .9, d1: 2.9, d2: 3.5, fb: .52, v: .12, nz: .16, dr: 2.4, h: 1.3, g: 7, kw: 10, km: 16, p: 4900, fl: 1 },
  v12: { n: '6,5 V12', z: 12, b: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1], lo: 950, ro: 9300, t: .72, d1: 2.35, d2: 2.6, fb: .5, v: .06, nz: .12, dr: 2.1, h: 1.5, g: 7, kw: 14, km: 24, p: 9500, fl: 1 },
  ev: { n: 'Elektromotor', z: 0, lo: 0, ro: 15000, h: 1, g: 1, kw: 11, km: 8, p: 4200 },
  alt: { z: 4, b: [0, 0, 0, 0], lo: 820, ro: 5600, t: 2.5, d1: 7.5, d2: 7.5, fb: .45, v: .5, nz: .5, dr: 1.6, h: .7, g: 4 },
  r4: { z: 4, b: [0, 0, 0, 0], lo: 800, ro: 6400, t: 1.9, d1: 6.2, d2: 6.2, fb: .4, v: .12, nz: .16, dr: 1.3, h: .75, g: 5 },
  v6: { z: 6, b: [0, 1, 0, 1, 0, 1], lo: 740, ro: 6600, t: 1.5, d1: 5.0, d2: 5.9, fb: .42, v: .14, nz: .13, dr: 1.5, h: .85, g: 6 },
  di: { z: 4, b: [0, 0, 0, 0], lo: 760, ro: 4600, t: 2.6, d1: 7.0, d2: 7.0, fb: .35, v: .18, nz: .7, dr: 1.5, h: .7, g: 5, nagel: 1 },
  d6: { z: 6, b: [0, 1, 0, 1, 0, 1], lo: 680, ro: 4700, t: 2.3, d1: 6.6, d2: 7.4, fb: .4, v: .14, nz: .5, dr: 1.6, h: .7, g: 7, nagel: .7, pf: .3 },
  boot: { z: 8, b: [0, 1, 0, 0, 1, 0, 1, 1], lo: 700, ro: 5200, t: 2.6, d1: 8, d2: 9.6, fb: .42, v: .3, nz: .5, dr: 1.6, h: .6, g: 1 },
  flz: { z: 6, b: [0, 1, 0, 1, 0, 1], lo: 620, ro: 2750, t: 3.4, d1: 9, d2: 10.5, fb: .46, v: .26, nz: .75, dr: 1.9, h: .6, g: 1 },
  jet: { z: 4, b: [0, 1, 0, 1], lo: 1300, ro: 7600, t: 2.1, d1: 4.6, d2: 5.4, fb: .46, v: .32, nz: .62, dr: 1.9, h: .7, g: 1 },
  klein: { z: 2, b: [0, 0], lo: 1100, ro: 5400, t: 2, d1: 3.6, d2: 3.6, fb: .5, v: .35, nz: .5, dr: 2, h: .8, g: 1 },
};
export const TAUSCH = ['', 'r4t', 'r6', 'b6', 'v8', 'v8k', 'v10', 'ev', 'v12'];
const SERIE = { rost: 'alt', limo: 'r4', kombi: 'r4', tempo: 'r6', sport: 'b6', retro: 'r6', gt: 'v8', muscle: 'v8', super: 'v10', hyper: 'v12', suv: 'v6', lux: 'v8', gelaende: 'd6', pickup: 'd6', van: 'di' };
export const artVon = c => c.flug ? 'flz' : c.boat ? c.type === 'ruder' || c.type === 'segel' ? 'klein' : c.type === 'jetski' ? 'jet' : 'boot' : c.o.mot || c.d.mo || SERIE[c.type] || 'r4';
export const motorVon = c => MOTOREN[artVon(c)];

/* ---------- Klang ---------- */
const SR = 32000, puffer = new Map();
function klang(C, k, rpm, rufe) {
  const id = k + rpm; if (puffer.has(id)) return puffer.get(id); const m = MOTOREN[k], cyc = m.z ? 120 / rpm : 60 / rpm, nC = Math.max(4, Math.ceil((m.z ? 1.1 : .5) / cyc)), N = Math.round(nC * cyc * SR), b = C.createBuffer(1, N, SR), o = b.getChannelData(0);
  if (!m.z) { for (let i = 0; i < N; i++) { const t = i / N * nC * 6.28318; o[i] = .3 * Math.sin(t * 2) + .22 * Math.sin(t * 6 + .6 * Math.sin(t)) + .13 * Math.sin(t * 14) + .07 * Math.sin(t * 27 + Math.sin(t * 2)) + .05 * Math.sin(t * 41); } puffer.set(id, b); return b; }
  const A = new Float32Array(N), B = new Float32Array(N), R = new Float32Array(N); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; const un = Array.from({ length: m.z }, () => 1 + (r() - .5) * m.v * 1.6);
  const T = m.t / 1000 * SR * clamp(Math.pow(2600 / rpm, .45), .55, 1.7), W = Math.min(N, Math.ceil(T * 12));
  for (let c = 0; c < nC; c++) for (let q = 0; q < m.z; q++) { const t0 = (c + (q + (r() - .5) * m.v * .16) / m.z) * cyc * SR, a = un[q] * (1 + (r() - .5) * m.v), D = m.b[q] ? B : A, na = m.nz * a * .7; let l = 0; for (let i = 0; i < W; i++) { const x = i / T, j = (Math.floor(t0) + i + N) % N; D[j] += a * (x * Math.exp(1 - x) - .42 * Math.max(0, x - 1.6) * Math.exp(1 - Math.max(0, x - 1.6) * .8) * .8); l += ((r() * 2 - 1) - l) * .5; R[j] += l * na * Math.exp(-x * .42); if (m.nagel && i < T * 2) R[j] += (r() * 2 - 1) * m.nagel * Math.exp(-i / (T * .25)) * .9; } }
  const rohr = (X, ms) => { const D = Math.max(2, Math.round(ms / 1000 * SR)), Y = new Float32Array(N), f = new Float32Array(N); for (let p = 0; p < 2; p++) { let lp = 0; for (let i = 0; i < N; i++) { const j = (i - D + N) % N; lp += (Y[j] - lp) * .55; f[i] = lp; Y[i] = X[i] - m.fb * lp; } } return Y; };
  const YA = rohr(A, m.d1), YB = m.b.some(x => x) ? rohr(B, m.d2) : null; let hp = 0, e = 0, dc = 0; for (let i = 0; i < N; i++) dc += (YA[i] + (YB ? YB[i] : 0) + R[i]) / N; for (let i = 0; i < N; i++) { const x = YA[i] + (YB ? YB[i] * .92 : 0) + R[i] - dc; hp += (x - hp) * .006; o[i] = Math.tanh((x - hp) * m.dr * .55); e += o[i] * o[i]; } e = .24 / Math.sqrt(e / N + 1e-6); for (let i = 0; i < N; i++) o[i] *= e; void rufe; puffer.set(id, b); return b;
}
const STUFEN = [.2, .42, .78];
/* Eine laufende Maschine: drei Aufnahmen bei verschiedener Drehzahl, weich ueberblendet */
export class Maschine {
  constructor(C, ziel) { this.C = C; const g = this.g = C.createGain(), f = this.f = C.createBiquadFilter(), b = this.b = C.createBiquadFilter(), p = this.p = C.createStereoPanner ? C.createStereoPanner() : C.createGain(); g.gain.value = 0; f.type = 'lowpass'; f.Q.value = .6; b.type = 'lowshelf'; b.frequency.value = 150; b.gain.value = 5; f.connect(b); b.connect(g); g.connect(p); p.connect(ziel); this.L = []; this.k = null;
    const o = this.w = C.createOscillator(), wg = this.wg = C.createGain(); o.type = 'triangle'; wg.gain.value = 0; o.connect(wg); wg.connect(g); o.start(); }
  art(k) { if (this.k === k) return; this.k = k; for (const q of this.L) { try { q.s.stop(); } catch { } q.g.disconnect(); } const m = MOTOREN[k]; this.L = STUFEN.map(x => { const r = Math.round(m.ro * x), s = this.C.createBufferSource(), g = this.C.createGain(); s.buffer = klang(this.C, k, r); s.loop = true; g.gain.value = 0; s.connect(g); g.connect(this.f); s.start(); return { s, g, r }; }); }
  /* rpm echt, last 0..1, laut 0..1, x -1..1, ton = Doppler */
  lauf(k, rpm, last, laut, x = 0, ton = 1, turbo = 0, komp = 0) { const t = this.C.currentTime, S = (p, v, c = .035) => p.setTargetAtTime(v, t, c); if (!k || laut < .004) { S(this.g.gain, 0, .08); return; } this.art(k); const m = MOTOREN[k], q = rpm / m.ro; rpm = Math.max(300, rpm) * ton; this.L.forEach((e, i) => { S(e.s.playbackRate, clamp(rpm / e.r, .2, 4), .025); const a = i ? STUFEN[i - 1] : 0, b = STUFEN[i], c = STUFEN[i + 1] || 9; const w = q <= a || q >= c ? i === 0 && q < b ? 1 : 0 : q < b ? i === 0 ? 1 : (q - a) / (b - a) : i === 2 ? 1 : 1 - (q - b) / (c - b); S(e.g.gain, Math.sqrt(clamp(w, 0, 1))); });
    S(this.f.frequency, m.z ? (420 + q * 3600 + last * (900 + q * 5200)) * m.h : 5200); S(this.b.gain, m.z ? 6 - q * 4 : -4); S(this.g.gain, laut * (m.z ? .34 + q * .2 + last * .34 : .1 + last * .12 + q * .08), .04); const wh = turbo * last * q * .05 + komp * (.25 + last) * q * .05; S(this.w.frequency, komp > turbo ? rpm * .155 : 2200 + q * 5200, .08); S(this.wg.gain, wh); if (this.p.pan) S(this.p.pan, clamp(x, -.9, .9)); }
}
/* ---------- Getriebe: nur fuer dein Auto; Gaenge, Schaltpause, Drehzahl ---------- */
export function getriebe(c, dt, gas) {
  const m = motorVon(c), v = Math.abs(c.vf || 0), n = m.g + (n => n)(0), mx = c.w.mx * 1.03, oben = i => m.g === 1 ? mx * 1.02 : mx * Math.pow((i + 1.15) / (n + .15), 1.18); c.gang = clamp(c.gang ?? 0, 0, n - 1); c.sch = Math.max(0, (c.sch || 0) - dt); c.mk = artVon(c);
  const R = i => m.lo + (m.ro - m.lo) * v / oben(i); let q = R(c.gang);
  if (c.sch <= 0 && !c.air && !(c.burn > .2)) { const hoch = m.ro * (.52 + gas * .44 + (c.nos ? .02 : 0)); if (q > hoch && c.gang < n - 1) { c.gang++; c.sch = [.24, .19, .13, .06][c.tune.getr || 0]; if (gas > .7 && q > m.ro * .8) { knall(c, .6, 1); c.pv = (c.pv || 0) + .1; } } else if (c.gang > 0 && R(c.gang - 1) < m.ro * (.42 + gas * .36)) { c.gang--; c.sch = .1; if (gas > .6) c.stoss = .12; } }
  q = R(c.gang); if (v < 4 && m.z) q = Math.max(q, m.lo + gas * 2600 * (1 - v / 4)); if (c.burn > .05) q = lerpN(q, m.ro * (.9 + .07 * Math.sin(G.t * 38)), c.burn); if (c.air > .15 && gas > .3) q = m.ro * .96; if (q > m.ro) q = m.ro * (.97 + Math.random() * .03);
  c.rpm = damp(c.rpm ?? m.lo, c.on ? q : 0, c.sch > 0 ? 20 : 15, dt); if (c.on && c.sch > 0 && m.g > 1) c.throttle *= .25;
  /* Gas weg bei hoher Drehzahl: Nachbrennen */ if ((c.gas0 || 0) > .6 && gas < .2 && c.rpm > m.ro * .55) { if (c.tune.turbo || m.pf) G.audio.play('abblasen', .5 + .5 * c.rpm / m.ro); } c.gas0 = gas; const br = c.on && c.brake > .5 && !c.hold && v > 11; if (br && !c.br1) c.nach = c.rpm > m.ro * .45 ? 2 : 1; c.br1 = br; if (c.nach > 0) { c.nachT = (c.nachT || 0) - dt; if (!br) c.nach = 0; else if (c.nachT <= 0) { knall(c, .3 + Math.random() * .4); c.nach--; c.nachT = .3 + Math.random() * .25; } }
}
const lerpN = (a, b, k) => a + (b - a) * k;
export const scharf = c => { const m = motorVon(c); return m.z > 0 && ((c.tune.motor || 0) > 1 || (c.o.ausp || 0) > 0 || (c.tune.turbo || 0) > 1 || !!m.fl && !c.ai); };
/* Flammen gibt es nur kurz: beim Hochschalten und beim Bremsen aus Tempo. Nie im Stand */
export function knall(c, k, schalt) { if (!scharf(c) || Math.abs(c.vf || 0) < 5) return; c.flT = .06 + k * .07; c.flK = Math.min(1.2, k + (c.o.ausp || 0) * .12); G.audio.play('knall', .35 + k * .5); void schalt; }
/* ---------- Flammen ---------- */
let fT; const fm = {}; const flMat = n => { if (!fT) { const [c, x] = canvas(64, 128), I = x.createImageData(64, 128); for (let j = 0; j < 128; j++) for (let i = 0; i < 64; i++) { const v = j / 127, u = Math.abs(i / 63 - .5) * 2, w = Math.sin(Math.min(1, v * 1.25 + .12) * Math.PI) ** .7 * (1 - v * .45), a = clamp(1 - u / Math.max(.02, w * .8), 0, 1) ** 1.25 * clamp((1 - v) * 2.2, 0, 1), k = (j * 64 + i) * 4; I.data[k] = 255; I.data[k + 1] = 255 * clamp(.35 + a * .75 - v * .25, 0, 1); I.data[k + 2] = 255 * clamp(a * 1.3 - .45 - v * .5, 0, 1); I.data[k + 3] = 255 * a; } x.putImageData(I, 0, 0); fT = cvTex(c); } return fm[n] ||= new THREE.MeshBasicMaterial({ map: fT, color: n ? new THREE.Color(.5, 1.1, 3.4) : new THREE.Color(2.6, 1.5, 1), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }); };
let fG; const flGeo = () => { if (fG) return fG; const P = [], U = []; for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI, c = Math.cos(a) * .5, s = Math.sin(a) * .5, q = [[-c, -s, 0, 0, 1], [c, s, 0, 1, 1], [c, s, -1, 1, 0], [-c, -s, -1, 0, 0]]; for (const i of [0, 1, 2, 0, 2, 3]) { P.push(q[i][0], q[i][1], q[i][2]); U.push(q[i][3], q[i][4]); } } fG = new THREE.BufferGeometry(); fG.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); fG.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return fG; };
/* Rohrenden eines Autos im Koordinatensystem der Karosserie */
export function rohre(c) { const d = c.d, e = d.m?.ex?.length ? d.m.ex : [[d.w * .55, .32]], r = []; for (const q of e) for (const s of q[0] > .06 ? [-1, 1] : [1]) r.push([s * q[0], q[1], -(d.l + .02)]); const rl = d.m?.rlip; if (rl) for (const q of r) { let z = 9; for (const [x, zz] of rl) if (Math.abs(x - Math.abs(q[0])) < .12) z = Math.min(z, zz); if (z < 9) q[2] = z - (c.o.ausp ? .16 : .06); } return r; }
export function flammen(c, dt) {
  c.nosT = c.nos > 0 ? (c.nosT || 0) + dt : 0; const nos = c.nos > 0 && c.nosT < .4, an = (c.flT > 0 || nos) && Math.abs(c.vf || 0) > 3; if (!an && !c.flM) return; if (!c.flM) { c.flM = rohre(c).slice(0, 4).map(p => { const m = new THREE.Mesh(flGeo(), flMat(0)); m.position.set(...p); m.renderOrder = 6; c.tilt.add(m); return m; }); } c.flT = Math.max(0, (c.flT || 0) - dt); c.flM.forEach((m, i) => { m.visible = an; if (!an) return; const k = nos ? .8 + Math.random() * .35 : c.flK * (.6 + Math.random() * .6); m.material = flMat(nos ? 1 : 0); m.scale.set(.15 + k * .11, .15 + k * .11, .22 + k * .62); m.rotation.z = Math.random() * 3 + i; });
}
/* ---------- Hupe: zwei Fanfaren mit Obertoenen, kurzer Anschlag, wie aus dem Kuehlergrill ---------- */
export const HUPTON = [[[405, 510], .42], [[415, 523], .5], [[147, 185, 220], 1.1], null, [[587, 740, 880], .55], [[300, 297], .2]];
export function hupton(A, n, v = 1) {
  const C = A.c; if (!C || !A.on) return; const t = C.currentTime, ton = (F, dauer, at, laut, hell) => { const g = C.createGain(), b = C.createBiquadFilter(), p = C.createBiquadFilter(), w = C.createWaveShaper(); const K = new Float32Array(257); for (let i = 0; i < 257; i++) K[i] = Math.tanh((i / 128 - 1) * 3.2); w.curve = K; b.type = 'bandpass'; b.frequency.value = hell; b.Q.value = .75; p.type = 'peaking'; p.frequency.value = hell * 1.9; p.Q.value = 2; p.gain.value = 9; g.gain.setValueAtTime(.0001, t + at); g.gain.linearRampToValueAtTime(laut * v, t + at + .018); g.gain.setValueAtTime(laut * v, t + at + dauer - .05); g.gain.exponentialRampToValueAtTime(.0006, t + at + dauer + .06); for (const f of F) for (const d of [.9975, 1.003]) { const o = C.createOscillator(), og = C.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * d * .97, t + at); o.frequency.linearRampToValueAtTime(f * d, t + at + .03); og.gain.value = .5 / F.length; o.connect(og); og.connect(w); o.start(t + at); o.stop(t + at + dauer + .1); } w.connect(b); b.connect(p); p.connect(g); g.connect(A.m); };
  if (n === 3) [392, 523, 659, 784, 659, 784].forEach((f, i) => ton([f, f * 1.26], i === 5 ? .5 : .13, i * .15, .16, 1100)); else if (n === 5) { ton([300], .16, 0, .3, 900); ton([255], .2, .24, .3, 760); } else { const [F, d] = HUPTON[n] || HUPTON[0]; ton(F, d, 0, n === 2 ? .42 : .26, n === 2 ? 620 : 1250); if (n === 4) ton(F.map(f => f * 1.335), .5, .24, .24, 1500); }
}
void rnd;
