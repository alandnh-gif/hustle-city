/* Ein- und Aussteigen, Auto knacken und Fahrer herausziehen als echte Bewegungen */
import { G } from './state.js';
import { Npc } from './npc.js';
import { hold } from './combat.js';
import { tuer, tuerMass } from './tuer.js';
import { lerp, smooth, hyp, clamp, dampAng, wrap } from './util.js';
const { sin, cos, PI } = Math, lot = null; export const ort = (c, x, z) => [c.x + c.fx * z + c.fz * x, c.z + c.fz * z - c.fx * x]; void lot; const sitz = c => c.d.seat || [.36, .5, -.1];
/* Platz neben der Tuer: knapp hinter der Tuerkante, damit sie frei aufschwingen kann */
const steh = c => { if (c.steh !== undefined) return c.steh; const m = tuerMass(c); return m ? m.hinten - .16 : sitz(c)[2] - .12; };
const ruhig = a => { a.speed = 0; a.block = a.guard = a.crouch = a.air = a.slide = a.pick = a.swim = 0; a.roll = -1; a.punch = -1; };
/* Schritte nacheinander abspielen */
export function spiel(P, s) { P.ein = { s, i: 0, t: 0 }; P.cr = false; P.slideT = 0; P.h.vx = P.h.vz = P.h.vy = 0; }
export function einTick(P, dt) {
  const E = P.ein, s = E.s[E.i], h = P.h; if (!s || s.c?.dead) return ende(P); ruhig(h.a); E.t += dt / s.T; const u = Math.min(1, E.t); s.f(u, dt); if (s.bild) s.bild(u, dt); else { h.animate(dt); h.mesh.rotation.z = s.neig || 0; s.nach?.(u, dt); }
  if (E.t >= 1) { E.i++; E.t = 0; s.end?.(); if (P.ein === E && E.i >= E.s.length) ende(P); }
}
export function ende(P) { if (!P.ein) return; P.ein = null; const h = P.h; if (!P.car) { h.a.sit = h.a.grab = 0; h.mesh.scale.setScalar(1); h.ground = true; } }
/* zur Tuer laufen, wenn noetig um die Motorhaube herum */
export function hin(P, c, sd) {
  const p = P.h.pos, lx = (p.x - c.x) * c.fz - (p.z - c.z) * c.fx, lz = (p.x - c.x) * c.fx + (p.z - c.z) * c.fz, w = c.d.w + .52, ziel = [sd * w, steh(c)], W = [[lx, lz]]; if (lx * sd < 0) { const v = lz > -c.d.l * .3 ? 1 : -1; if (Math.abs(lz) < c.d.l + .4) W.push([-sd * w, v * (c.d.l + .6)]); W.push([sd * w, v * (c.d.l + .6)]); } W.push(ziel);
  const L = [0]; for (let i = 1; i < W.length; i++) L.push(L[i - 1] + hyp(W[i][0] - W[i - 1][0], W[i][1] - W[i - 1][1])); const len = L[L.length - 1], v = P.sprinting || len > 3 ? 5.6 : 3.4;
  return { c, T: Math.max(.12, len / v), f: (u, dt) => { const s = u * len; let i = 1; while (i < W.length - 1 && s > L[i]) i++; const k = clamp((s - L[i - 1]) / ((L[i] - L[i - 1]) || 1), 0, 1), [x, z] = ort(c, lerp(W[i - 1][0], W[i][0], k), lerp(W[i - 1][1], W[i][1], k)), h = P.h, mx = x - h.pos.x, mz = z - h.pos.z; if (hyp(mx, mz) > .004) h.h = dampAng(h.h, Math.atan2(mx, mz), 16, dt); h.a.speed = len > .25 ? v : 0; h.pos.x = x; h.pos.z = z; h.pos.y = lerp(h.pos.y, G.world.ground(x, z, h.pos.y + .3), .4); } };
}
/* ins Auto steigen: erst ein Bein, ducken, setzen */
function rein(P, c, sd, end) {
  const q = sitz(c), k1 = c.d.h > 1.6 ? .9 : .80, w = c.d.w + .52; let h0 = null;
  return { c, T: .62, f: (u, dt) => { const h = P.h, a = h.a; if (h0 === null) { h0 = h.h; h.y0 = h.pos.y; } const e = smooth(.12, .95, u), s = smooth(.25, .85, u), [x, z] = ort(c, lerp(sd * w, q[0], e), lerp(steh(c), q[2], e)); h.pos.x = x; h.pos.z = z; h.pos.y = lerp(h.y0, c.y + q[1] + .07 - .5 * k1, smooth(.2, .9, u)) + sin(u * PI) * .05; h.h = dampAng(h.h, c.h, 15, dt); a.sit = s; a.crouch = sin(clamp(u * 1.3, 0, 1) * PI) * .55; a.grab = .55 * smooth(.35, .9, u); h.mesh.scale.setScalar(lerp(1, k1, smooth(.4, 1, u))); }, end() { tuer(c, sd, 1, .12); end?.(); } };
}
/* Tuer aufmachen: kurzer Griff zum Auto */
const griff = (P, c, sd, T, arbeit) => ({ c, T, f: (u, dt) => { const h = P.h; if (u > (arbeit ? .82 : .3)) tuer(c, sd, 1, 4); h.h = dampAng(h.h, c.h - sd * PI / 2, 16, dt); if (arbeit) { h.a.pick = Math.min(1, u * 6) * (u > .9 ? (1 - u) * 10 : 1) * .5; h.a.grab = .5 + sin(G.t * 17) * .12; } else h.a.grab = sin(u * PI) * .9; } });
const nah = (P, c) => (P.h.pos.x - c.x) * c.fz - (P.h.pos.z - c.z) * c.fx >= 0 ? 1 : -1;
export function einsteigen(P, c, fertig) { const sd = nah(P, c); hold(P.h, null); spiel(P, [hin(P, c, sd), griff(P, c, sd, .42), rein(P, c, sd, fertig)]); }
export function knacken(P, c, tat, fertig) { const sd = nah(P, c); hold(P.h, null); const g = griff(P, c, sd, 1.5, true); g.end = tat; G.audio.play('cloth'); spiel(P, [hin(P, c, sd), g, rein(P, c, sd, fertig)]); }
/* Fahrer packen, herausziehen und wegschleudern */
export function rauswerfen(P, c, tat, fertig) {
  const sd = sitz(c)[0] < 0 ? -1 : 1, q = sitz(c), w = c.d.w + .52; let n = null; hold(P.h, null);
  const pack = griff(P, c, sd, .38); pack.end = () => { const [x, z] = ort(c, q[0], q[2]); n = new Npc(x, z, { h: c.h }); G.peds.splice(G.peds.indexOf(n), 1); n.h.mesh.visible = true; n.D = 2; n.h.detail?.(2); n.h.a.sit = 1; n.h.f.brow = .9; n.h.f.open = .9; tat(n); };
  const zug = { c, T: .78, f: (u, dt) => { const h = P.h, e = smooth(0, .8, u), ru = smooth(.72, 1, u), [px, pz] = ort(c, sd * (w + e * .75), steh(c) - e * .35); h.pos.x = px; h.pos.z = pz; h.a.grab = 1 - ru * .6; h.a.crouch = .35 * sin(u * PI); h.h = dampAng(h.h, c.h - sd * (PI / 2 - e * .9), 12, dt); if (u > .05 && u < .7) h.a.speed = 1.6;
    if (!n) return; const H = n.h, [x, z] = ort(c, lerp(q[0], sd * (w + .18 + ru * .9), e), lerp(q[2], steh(c) - .05 - ru * .95, e)); H.pos.set(x, lerp(c.y + q[1] - .42, G.world.ground(x, z, c.y + .5), smooth(.35, .8, u)) + sin(smooth(.2, .8, u) * PI) * .12, z); H.a.sit = 1 - smooth(.3, .7, u); H.a.hands = .35 * sin(u * PI); H.a.crouch = .7 * smooth(.35, .7, u) * (1 - ru); H.a.hit = .6 * ru; H.h = c.h + sd * lerp(0, 1.3, e); H.animate(dt); H.mesh.rotation.z = -sd * .5 * sin(u * PI); },
    end: () => { if (n) sturz(P, n, c, sd); G.audio.play('punch', .6); G.shake = Math.max(G.shake, .15); } };
  spiel(P, [hin(P, c, sd), pack, zug, hinT(P, c, sd, w, q), rein(P, c, sd, fertig)]);
}
const hinT = (P, c, sd, w, q) => ({ c, T: .3, f: (u, dt) => { const h = P.h, [x, z] = ort(c, sd * (w + .75 * (1 - u)), steh(c) - .35 * (1 - u)); h.pos.x = x; h.pos.z = z; h.a.speed = 2.6; h.h = dampAng(h.h, c.h - sd * PI / 2, 14, dt); } });
/* Der Fahrer stuerzt, rutscht ein Stueck, rappelt sich auf und reagiert dann wie immer */
const LIEGT = [];
function sturz(P, n, c, sd) { const a = c.h + sd * 1.9; LIEGT.push({ n, t: 0, dx: sin(a), dz: cos(a), c }); n.h.fallDir = -1; }
export function einstiegTick(dt) {
  for (const L of [...LIEGT]) { const n = L.n, H = n.h, a = H.a; L.t += dt; const t = L.t; const v = 3.2 * Math.exp(-t * 3.2); let x = H.pos.x + L.dx * v * dt, z = H.pos.z + L.dz * v * dt; const p = G.world.push(x, z, .3, H.pos.y + .3, H.pos.y + 1.5); if (p) { x += p[0]; z += p[1]; } H.pos.x = x; H.pos.z = z; H.pos.y = G.world.ground(x, z, H.pos.y + .3) + .12 * a.fall; a.speed = 0; a.sit = 0; a.hands = 0; a.crouch = t > 1.35 ? .9 * (1 - smooth(1.5, 2.1, t)) : 0; a.fall = t < .3 ? smooth(0, .3, t) : 1 - smooth(1.25, 1.75, t); a.hit = 0; H.h = dampAng(H.h, Math.atan2(-L.dx, -L.dz), 9, dt); H.animate(dt); if (t < .35 && Math.random() < .5) G.fx.dust(x, z, 1);
    if (t > 2.15 || n.dead) { LIEGT.splice(LIEGT.indexOf(L), 1); if (n.dead) continue; a.fall = a.crouch = 0; G.peds.push(n); n.D = 5; const P = G.player; if (n.state !== 'call') n.provoke(); void P; } }
}
/* Aussteigen: vom Sitz neben das Auto */
export function aussteigen(P, c, x1, y1, z1) { const q = sitz(c), h = P.h, k1 = c.d.h > 1.6 ? .9 : .80, [x0, z0] = ort(c, q[0], q[2]), y0 = c.y + q[1] + .07 - .5 * k1, hz = Math.atan2(x1 - c.x, z1 - c.z), sd = (x1 - c.x) * c.fz - (z1 - c.z) * c.fx >= 0 ? 1 : -1; h.a.sit = 1; tuer(c, sd, 1, .95); spiel(P, [{ T: .28, f: (u, dt) => { h.pos.set(x0, y0, z0); h.h = dampAng(h.h, c.h + sd * .5 * u, 9, dt); h.a.sit = 1; h.a.grab = .5; h.mesh.scale.setScalar(k1); } }, { T: .55, f: (u, dt) => { const e = smooth(.05, .9, u); h.pos.set(lerp(x0, x1, e), lerp(y0, y1, smooth(.15, .7, u)), lerp(z0, z1, e)); h.a.sit = 1 - smooth(.2, .7, u); h.a.crouch = sin(clamp(u, 0, 1) * PI) * .6; h.a.grab = .4 * (1 - u); h.h = dampAng(h.h, c.h + wrap(hz - c.h) * .55, 9, dt); h.mesh.scale.setScalar(lerp(k1, 1, smooth(0, .6, u))); }, end: () => { h.pos.set(x1, y1, z1); hold(h, P.wp); } }]); }
