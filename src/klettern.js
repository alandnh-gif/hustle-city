/* Klettern: vier Bewegungen je nach Hindernis. Haende und Fuesse werden an die echte Kante gefuehrt.
   stufe: niedrig und breit, sprung: niedrig und schmal (eine Hand stuetzt), hoch: hochziehen und aufstehen, mauer: hochziehen, Bein rueber, abspringen */
import * as THREE from 'three';
import { G } from './state.js';
import { her } from './biegen.js';
import { clamp, lerp, smooth } from './util.js';
import { greif, tritt } from './human.js';
const { sin, cos, PI, min, max } = Math, v = new THREE.Vector3();
const S = (a, b, u) => smooth(a, b, u), auf = (a, b, c, d, u) => S(a, b, u) * (1 - S(c, d, u));
export function kletterStart(pl, b, thin, x1, z1, y1) {
  const h = pl.h, p = h.pos, dx = sin(h.h), dz = cos(h.h), H = b.y1 - p.y, in_ = d => { const [x, z] = her(p.x + dx * d, p.z + dz * d); return x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1; };
  let e = .2; for (let d = -.1; d < 1.1; d += .02) if (in_(d)) { e = d; break; } let f = e; while (f < e + .5 && in_(f)) f += .03; /* Dicke */
  const art = thin ? H < 1.3 ? 'sprung' : 'mauer' : H < .95 ? 'stufe' : 'hoch', T = { stufe: .56 + H * .12, sprung: .62 + H * .12, hoch: .72 + H * .30, mauer: .95 + H * .32 }[art];
  return { t: 0, T, art, H, x0: p.x, y0: p.y, z0: p.z, x1, z1, y1, top: b.y1, dx, dz, e, f, v0: Math.hypot(h.vx, h.vz), D: Math.hypot(x1 - p.x, z1 - p.z), sx: (x1 - p.x), sz: (z1 - p.z), geschaut: 0, haeng: max(p.y, b.y1 - 2.02) };
}
/* Lage des Koerpers: [Weg nach vorn, Fusshoehe] */
function bahn(c, u) {
  const { e, D, H, y0, y1, top } = c;
  if (c.art === 'stufe') return [lerp(0, D, S(0, 1, u)), lerp(y0, top, S(.30, .86, u))];
  if (c.art === 'sprung') { const w = lerp(0, D, lerp(u, S(0, 1, u), .35)), hoch = top - .30; return [w, u < .46 ? lerp(y0, hoch, S(.10, .46, u)) : lerp(hoch, y1, clamp((u - .46) / .50, 0, 1) ** 2)]; }
  const nah = e - .27; if (c.art === 'hoch') { const w = u < .56 ? lerp(0, nah, S(0, .2, u)) : lerp(nah, D, S(.56, .97, u)), y = u < .2 ? lerp(y0, c.haeng, S(.07, .2, u)) : u < .6 ? lerp(c.haeng, top - .92, S(.24, .6, u)) : lerp(top - .92, top, S(.58, .98, u)); return [w, y]; }
  /* mauer */ const w = u < .5 ? lerp(0, nah, S(0, .16, u)) : lerp(nah, D, S(.5, .86, u)), hk = top - .62; return [w, u < .16 ? lerp(y0, c.haeng, S(.05, .16, u)) : u < .6 ? lerp(c.haeng, hk, S(.19, .58, u)) : u < .68 ? hk : lerp(hk, y1, clamp((u - .68) / .28, 0, 1) ** 1.8)];
}
export function kletterTick(pl, dt, I) {
  const h = pl.h, p = h.pos, a = h.a, c = pl.climb; c.t += dt / c.T; const u = min(1, c.t), [w, y] = bahn(c, u), ab = S(.5, 1, u); /* seitlicher Ausgleich am Ende */
  p.set(c.x0 + c.dx * w + (c.sx - c.dx * c.D) * ab, y, c.z0 + c.dz * w + (c.sz - c.dz * c.D) * ab); a.air = 0; a.speed = 0; a.climb = u; a.kl = c; h.animate(dt);
  const P = (d, s, y) => v.set(c.x0 + c.dx * d + c.dz * s, y, c.z0 + c.dz * d - c.dx * s), ty = c.top;
  /* Knall beim Zupacken, Staub und Schritt beim Landen */
  const mal = (n, t, f) => { if (u > t && !(c.geschaut & n)) { c.geschaut |= n; f(); } };
  if (c.art === 'stufe') { const kR = auf(.06, .24, .80, .98, u), kL = auf(.58, .82, .97, 1.02, u); tritt(h, -1, P(c.e + .20, -.11, ty + .09), kR); if (kL > 0) tritt(h, 1, P(c.e + .34, .11, ty + .09), kL * .8); mal(1, .2, () => G.audio.play('step')); }
  else if (c.art === 'sprung') { const k = auf(.05, .2, .52, .68, u); greif(h, 1, P((c.e + c.f) / 2, .30, ty + .05), k, [.8, .1, -.8], .05); mal(1, .16, () => { G.audio.play('cloth'); }); mal(2, .95, () => { G.fx.dust(p.x, p.z, 3); G.audio.play('step'); a.land = max(a.land || 0, .8); }); }
  else {
    const hoch = c.art === 'hoch', los = hoch ? [.74, .90] : [.60, .74], k = auf(.06, .17, los[0], los[1], u), tief = S(.3, .58, u), d = c.e + (c.f - c.e > .3 ? .07 : (c.f - c.e) / 2);
    for (const s of [1, -1]) greif(h, s, P(d + .05 * tief, s * (.25 + .05 * tief), ty + .035), s < 0 && !hoch ? k : k * (hoch && s < 0 ? 1 - S(.68, .8, u) : 1), [s * lerp(.35, .9, tief), lerp(-1, -.1, tief), lerp(.1, -1, tief)], .05);
    /* Fuesse laufen die Wand hoch, dann kommt das rechte Bein auf die Kante */
    const t0 = hoch ? .2 : .17, t1 = hoch ? .56 : .5, wand = auf(t0, t0 + .08, t1 - .05, t1 + .03, u); if (wand > 0) { const n = clamp((u - t0) / (t1 - t0), 0, 1) * 3; for (const s of [1, -1]) { const ph = n + (s > 0 ? 0 : .5), g = ph % 1, hub = Math.floor(ph) / 3.2, yy = lerp(c.y0 + .25, ty - .62, clamp(hub + S(.0, .45, g) / 3.2, 0, 1)); tritt(h, s, P(c.e - .05 - .12 * sin(PI * clamp(g / .45, 0, 1)), s * .12, max(yy, p.y + .06)), wand * .9); } if (Math.floor(n * 2) !== c.tr) { c.tr = Math.floor(n * 2); if (c.tr) { G.audio.play('step'); G.fx.add(p.x + c.dx * .2, p.y + .4, p.z + c.dz * .2, { vy: .2, v: .3, life: .5, size: .12, grow: .4, a: .35, c: [.7, .66, .6], g: 1 }); } } }
    if (hoch) { tritt(h, -1, P(c.e + .24, -.14, ty + .09), auf(.54, .70, .93, 1.01, u)); tritt(h, 1, P(c.e + .36, .11, ty + .09), auf(.80, .93, .97, 1.02, u) * .8); mal(4, .68, () => G.audio.play('step')); }
    else { tritt(h, -1, P(c.f + .05 + .2 * S(.56, .7, u), -.16, ty + .07 - .25 * S(.62, .74, u)), auf(.42, .56, .64, .74, u)); mal(4, .95, () => { G.fx.dust(p.x, p.z, 5); G.audio.play('thud'); a.land = 1; G.shake = max(G.shake, .1); }); }
    mal(1, .15, () => { G.audio.play('block'); G.shake = max(G.shake, .06); }); mal(2, hoch ? .4 : .36, () => G.audio.play('cloth'));
  }
  if (u >= 1) { p.set(c.x1, c.y1, c.z1); pl.climb = null; a.climb = -1; h.ground = true; h.vy = 0; const s = I.mz || I.mx ? pl.sprinting ? 5.5 : 2.5 : 0; h.vx = c.dx * s; h.vz = c.dz * s; }
}
/* Grundhaltung ohne Haende und Fuesse. t: Zielwinkel, B: Knochennummern. Gibt die Geschwindigkeit der Ueberblendung zurueck */
export function kletterPose(t, a, set, B) {
  const u = a.climb, c = a.kl; if (!c) return 20; const { HIPS, SPINE, CHEST, HEAD, ARM_L, ARM_R, FORE_L, FORE_R, TH_L, TH_R, SH_L, SH_R, FT_L, FT_R } = B;
  if (c.art === 'stufe') { const vor = auf(.05, .4, .6, 1, u), R = auf(.0, .25, .5, .95, u), L = auf(.4, .68, .8, 1, u); set(HIPS, .10 * vor); set(SPINE, .28 * vor); set(CHEST, .12 * vor); set(HEAD, -.25 * vor); set(TH_R, -1.35 * R); set(SH_R, 1.5 * R); set(TH_L, .30 * auf(.15, .4, .45, .6, u) - .95 * L); set(SH_L, .25 * auf(.1, .4, .45, .55, u) + 1.35 * L); set(FT_L, .35 * auf(.2, .45, .5, .7, u)); set(ARM_L, -.9 * R + .3 * L, 0, .18); set(ARM_R, .55 * R - .7 * L, 0, -.18); set(FORE_L, -.9); set(FORE_R, -.8); return 24; }
  if (c.art === 'sprung') { const f = auf(.08, .34, .56, .82, u), l = S(.8, .98, u); set(HIPS, .16 * f, .25 * f, -.34 * f); set(SPINE, .30 * f + .2 * l, .1 * f, .18 * f); set(CHEST, .1, -.15 * f, .12 * f); set(HEAD, -.3 * f, -.1 * f, .12 * f); set(TH_R, -1.55 * f - .45 * l, 0, -.40 * f); set(SH_R, 1.25 * f + .75 * l); set(TH_L, -1.2 * auf(.16, .42, .62, .9, u) - .35 * l, 0, -.34 * f); set(SH_L, 1.55 * auf(.12, .4, .6, .9, u) + .65 * l); set(ARM_R, -.5 - .6 * f, 0, -.75 * f - .2); set(FORE_R, -.7); set(ARM_L, -.9, 0, .3); set(FORE_L, -.4); return 26; }
  const hoch = c.art === 'hoch', duck = auf(0, .07, .09, .17, u), zug = auf(.18, .3, .5, .62, u), st = hoch ? auf(.46, .62, .74, .97, u) : auf(.4, .54, .62, .78, u), auge = auf(0, .1, .35, .55, u);
  set(HIPS, .05 + .10 * zug + .62 * st - .1 * duck); set(SPINE, .30 * duck + .12 * zug + .38 * st); set(CHEST, .05 + .10 * st); set(HEAD, -.50 * auge - .55 * st); set(ARM_L, -2.6 * (1 - S(.6, .9, u)), 0, .15); set(ARM_R, -2.6 * (1 - S(.6, .9, u)), 0, -.15); set(FORE_L, -.5); set(FORE_R, -.5);
  set(TH_L, -.5 * duck - .55 * zug); set(SH_L, .9 * duck + 1.0 * zug); set(TH_R, -.5 * duck - .75 * zug); set(SH_R, .9 * duck + 1.2 * zug);
  if (hoch) { const r = auf(.5, .66, .78, .99, u), l = auf(.72, .86, .9, 1, u); t[TH_R * 3] -= 1.75 * r; t[SH_R * 3] += 1.95 * r; t[TH_L * 3] += .12 * st - 1.0 * l; t[SH_L * 3] += .30 * st + 1.5 * l; set(FT_L, .5 * st); }
  else { const r = auf(.4, .55, .66, .80, u), l = auf(.56, .68, .74, .88, u), g = S(.90, .99, u); set(HIPS, .05 + .1 * zug + .55 * st, -.55 * r, .30 * r); t[TH_R * 3] -= 1.35 * r + .5 * g; t[TH_R * 3 + 2] = -.55 * r; t[SH_R * 3] += .9 * r + .9 * g; t[TH_L * 3] -= 1.15 * l + .4 * g; t[TH_L * 3 + 2] = -.35 * l; t[SH_L * 3] += 1.35 * l + .85 * g; const fl = auf(.68, .76, .9, 1, u); set(ARM_L, lerp(t[ARM_L * 3], -.6, fl), 0, .15 + .7 * fl); set(ARM_R, lerp(t[ARM_R * 3], -.6, fl), 0, -.15 - .7 * fl); set(SPINE, t[SPINE * 3] + .22 * g); }
  return 24;
}
