/* Waffen, Treffer, Aufheben, begehbare Raeume, Ladentheken und Ueberfaelle. */
import * as THREE from 'three';
import { G } from './state.js';
import { Npc } from './npc.js';
import { model, gunMat } from './models.js';
import { clamp, damp, hyp, rnd, pick, wrap, euro } from './util.js';
import { PLACES } from './world.js';

export const WPN = {
  schlaeger: { n: 'Schläger', melee: 1, dmg: 40, price: 45 },
  pistole: { n: 'Pistole', dmg: 30, mag: 12, rate: .24, load: 1.25, spread: .011, range: 80, kick: .3, price: 250, am: 24, ap: 30, a: 'Pistolenmunition' },
  schrot: { n: 'Schrotflinte', dmg: 15, pel: 8, mag: 6, rate: .85, load: 2.1, spread: .062, range: 32, kick: .9, price: 700, am: 12, ap: 45, a: 'Schrotpatronen', long: 1 },
  gewehr: { n: 'Gewehr', dmg: 25, mag: 30, rate: .11, auto: 1, load: 1.9, spread: .019, range: 120, kick: .34, price: 1600, am: 60, ap: 80, a: 'Gewehrmunition', long: 1 },
};
export const ORDER = ['schlaeger', 'pistole', 'schrot', 'gewehr'];
const V = new THREE.Vector3(), ARM_L = 4, FORE_L = 5, ARM_R = 6, FORE_R = 7, SPINE = 1, CHEST = 2, HEAD = 3, HA_R = 18;
const mesh = k => { const m = new THREE.Mesh(model(k), gunMat); m.castShadow = true; return m; };
export function hold(h, k) { if (h.gun === k) return; h.gun = k; if (!k) { h.hold(HA_R); h.aim = null; h.a.gripR = 0; return; } const m = mesh(k); m.rotation.set(Math.PI / 2, 0, 0); m.position.set(0, -.085, .022); h.hold(HA_R, m); h.a.gripR = 1; h.aim = pose(h, WPN[k]); }
const IKB = [[ARM_R, 0], [FORE_R, 3], [ARM_L, 7], [FORE_L, 10]], IK = { gewehr: [-.18, .46, .68, -2.04, .67, .52, .05, -1.4, .47, -.17, 0, -.27], low: [.51, .9, -.36, -1.69, -.2, .11, -.23, -.33, -.01, .12, -.7, -.16], pistole: [-1.27, .14, .27, -.61, -.02, .25, -.32, -1.32, .17, -.38, -.23, .11] };
/* Armhaltung: a.aimK = 0 lose, 1 Anschlag; h.pitch = Hoehe */
const pose = (h, w) => (t, set, add) => {
  const a = h.a, k = a.aimK || 0, pt = h.pitch || 0, l = (b, i, v, q = 1) => { t[b * 3 + i] += (v - t[b * 3 + i]) * q; }, busy = a.fall > .3 || a.climb >= 0 || a.swim > .3 || a.roll >= 0 || a.hands > .3 || a.pick > .3; if (busy) return; const rc = h.recoil || 0;
  if (w.melee) { const s = h.swing ?? -1; if (s >= 0) { const e = s < .3 ? -s / .3 : s < .55 ? -1 + (s - .3) / .25 * 2.1 : 1.1 * (1 - (s - .55) / .45); l(ARM_R, 0, -1.25 - (e < 0 ? -e * .7 : 0)); l(ARM_R, 1, e * .95); l(ARM_R, 2, -.35 + e * .3); l(FORE_R, 0, -1.0 + e * .55); l(ARM_L, 0, -1.2); l(ARM_L, 1, -.2 + e * .7); l(FORE_L, 0, -1.2 + e * .4); add(CHEST, 0, e * .85); add(SPINE, .08, e * .45); add(HEAD, 0, -e * .9); } else { l(ARM_R, 0, -.35, .7); l(FORE_R, 0, -1.35, .8); l(ARM_R, 2, -.1, .7); } return; }
  const put = (q, e) => { for (const [b, n] of IKB) for (let i = 0; i < (b === ARM_R || b === ARM_L ? 3 : 2); i++) l(b, i, q[n + i], e); l(HA_R, 0, q[5], e); l(HA_R, 2, q[6], e); }, r = a.reload || 0;
  if (w.long) { put(IK.low, 1 - k); put(IK.gewehr, k); } else if (k > .02) put(IK.pistole, k);
  if (k > .02) { add(SPINE, pt * .45 * k - rc * .05); add(CHEST, pt * .55 * k - rc * .06); add(HEAD, pt * .1 * k, 0, w.long ? -.1 * k : 0); } if (r > .02) { add(ARM_L, .5 * r, 0, .25 * r); add(FORE_L, -.7 * r); if (!w.long) { add(ARM_R, .35 * r); add(FORE_R, -.6 * r); } }
};
const HUD = {}, $ = i => document.getElementById(i);

/* ---------- Spieler ---------- */
export function give(k, ammo) { const p = G.player, w = WPN[k], g = p.guns[k]; if (g) { if (!w.melee) g.ammo = Math.min(w.mag * 8, g.ammo + (ammo ?? w.mag)); return false; } p.guns[k] = w.melee ? {} : { mag: w.mag, ammo: ammo ?? w.mag }; return true; }
export function equip(k) { const p = G.player; if (k && !p.guns[k]) return; p.wp = k || null; p.relT = 0; hold(p.h, p.wp); G.audio.play(k ? 'cock' : 'cloth'); hud(); }
export function cycle(d = 1) { const p = G.player, L = [null, ...ORDER.filter(k => p.guns[k])]; if (L.length < 2) { G.ui.toast('Du hast noch keine Waffe. Bei Waffen Brandt gibt es welche.'); return; } equip(L[(L.indexOf(p.wp) + d + L.length) % L.length]); }
export function hud() { const p = G.player, w = WPN[p.wp], g = p.guns[p.wp], e = $('gun'); if (!e) return; const t = w ? w.n + (w.melee ? '' : ` ${g.mag} | ${g.ammo}`) : Object.keys(p.guns).length ? 'Fäuste' : ''; if (HUD.t !== t) { HUD.t = t; e.textContent = t; e.hidden = !t; } const s = w && !w.melee; if (HUD.s !== s) { HUD.s = s; $('puT').textContent = s ? 'Schießen' : w ? 'Zuschlagen' : 'Schlagen'; $('blT').textContent = s ? 'Zielen' : 'Blocken'; document.body.classList.toggle('armed', !!s); } }
export function reload() { const p = G.player, w = WPN[p.wp], g = p.guns[p.wp]; if (!w || w.melee || p.relT > 0 || g.mag >= w.mag) return; if (!g.ammo) { G.audio.play('dry'); if (!(G.t - HUD.no < 4)) { HUD.no = G.t; G.ui.toast('Keine Munition mehr. Nachschub gibt es bei Waffen Brandt.', 'bad'); } return; } p.relT = w.load; G.audio.play('reload'); }
/* jedes Bild, zu Fuss */
export function armed(dt, I) {
  const p = G.player, h = p.h, a = h.a, w = WPN[p.wp]; h.recoil = damp(h.recoil || 0, 0, 12, dt); if (I.wpnP) cycle(); for (let i = 0; i < 5; i++) if (I['w' + i]) equip(i ? ORDER[i - 1] : null); if (I.wheel) cycle(I.wheel);
  if (!w) { a.aimK = 0; p.aiming = false; return false; } if (I.reloadP) reload(); const g = p.guns[p.wp]; p.fireT = (p.fireT || 0) - dt;
  if (w.melee) { p.aiming = false; if (h.swing >= 0) { h.swing += dt / .5; if (!p.hitDone && h.swing > .42) { p.hitDone = true; p.strike(w); } if (h.swing > 1) h.swing = -1; } if (I.punchP && !(h.swing >= 0) && !p.act && p.stun <= 0) { h.swing = 0; p.hitDone = false; p.punchT = .4; p.st = Math.max(0, p.st - 5); G.audio.play('swing'); const T = p.near; if (T && T.D < 3) { h.h = Math.atan2(T.h.pos.x - p.x, T.h.pos.z - p.z); } } return true; }
  if (p.relT > 0) { p.relT -= dt; a.reload = Math.sin(clamp(p.relT / w.load, 0, 1) * Math.PI); if (p.relT <= 0) { const n = Math.min(w.mag - g.mag, g.ammo); g.mag += n; g.ammo -= n; a.reload = 0; hud(); } } else a.reload = 0;
  const can = !p.act && p.stun <= 0 && !p.climb && !p.swim && p.roll < 0 && p.slideT <= 0; const want = can && (I.block || I.fire || p.hot > 0); p.hot = (p.hot || 0) - dt; if (I.fire && can) p.hot = 1.1; p.aiming = !!(can && I.block); a.aimK = damp(a.aimK || 0, want ? 1 : 0, 14, dt); h.pitch = clamp(G.pitchC - .06, -.7, .9); if (want) h.h = wrap(h.h + clamp(wrap(G.yaw - h.h), -14 * dt, 14 * dt)); p.turned = want;
  if ((w.auto ? I.fire : I.punchP) && can && p.fireT <= 0 && p.relT <= 0) { if (g.mag <= 0) { reload(); p.fireT = .3; } else { p.fireT = w.rate; g.mag--; fire(p, w); hud(); if (!g.mag && g.ammo) G.later(.25, reload); } }
  return true;
}
/* Ziel im Kegel, fuer Touch-Zielhilfe */
function assist(range, cone) { const p = G.player, C = G.camera.position; let b = null, s = cone; for (const L of [G.cops, G.peds]) for (const n of L) { if (n.fixed && !n.foe || n.state === 'down' || n.D > range || n.D < .6) continue; const q = n.h.pos, an = Math.abs(wrap(Math.atan2(q.x - p.x, q.z - p.z) - G.yaw)), hot = ['fight', 'chase'].includes(n.state) ? .6 : 1.2; if (an * hot < s && G.world.sees(p.x, p.y + 1.45, p.z, q.x, q.y + 1.2, q.z)) { s = an * hot; b = n; } } void C; return b; }
function fire(p, w) {
  const h = p.h, C = G.camera.position, m = h.held; let dir = V.copy(G.cf).clone(); const near = Math.abs(p.aiming ? 1 : 0);
  if (G.touch) { const T = assist(w.range, .34); if (T) { const q = T.h.pos; G.yaw = Math.atan2(q.x - p.x, q.z - p.z); dir.set(q.x - C.x, q.y + 1.15 - C.y, q.z - C.z).normalize(); } }
  h.mesh.updateMatrixWorld(true); const muz = m.localToWorld(new THREE.Vector3(0, .05, p.wp === 'pistole' ? .16 : .72)); h.recoil = 1; G.shake = Math.max(G.shake, w.kick * .5); G.pitchC -= w.kick * .018; G.yaw += rnd(-.004, .004) * w.kick * 3; G.audio.play('shot_' + p.wp); flash(muz, dir);
  // Zielpunkt der Kamera suchen, dann vom Lauf aus schiessen
  const far = cast(C.x, C.y, C.z, dir, w.range + 5, p, 1.2), aim = new THREE.Vector3(C.x + dir.x * far.t, C.y + dir.y * far.t, C.z + dir.z * far.t); const from = new THREE.Vector3(p.x, p.y + 1.45, p.z);
  for (let i = 0; i < (w.pel || 1); i++) { const s = w.spread * (near ? .45 : 1) * (p.h.a.speed > 3 ? 1.6 : 1), d = aim.clone().sub(from).normalize(); d.x += rnd(-s, s); d.y += rnd(-s, s); d.z += rnd(-s, s); d.normalize(); const r = cast(from.x, from.y, from.z, d, w.range, p); land(r, from, d, w, i < 3 ? muz : null); }
  G.shots = G.t; for (const n of [...G.peds]) if (!n.fixed && n.D < 42 && ['walk', 'idle'].includes(n.state)) { if (n.D < 22 && Math.random() < .3 && !n.call) n.setCall('shoot', G.wanted.desc()); else n.flee(rnd(9, 15)); } if (!(G.t - HUD.cr < 3)) { HUD.cr = G.t; G.wanted.crime('shoot', p.x, p.z); }
}
/* Strahl gegen Welt, Autos und Personen */
export function cast(x, y, z, d, max, by, skip = 0) {
  let t = G.world.ray(x, y, z, d.x, d.y, d.z, max), hit = t < max - .01 ? { k: 'wall' } : { k: 'none' }; for (let s = 2; s < t; s += 3) { const Y = y + d.y * s; if (Y < 60 && Y < G.world.height(x + d.x * s, z + d.z * s, Y + 1) - .02) { t = s - 1; hit = { k: 'ground' }; break; } } const D2 = d.x * d.x + d.z * d.z || 1e-6;
  const who = (n, h, r) => { const p = h.pos, u = ((p.x - x) * d.x + (p.z - z) * d.z) / D2; if (u < skip || u > t) return; const l = hyp(x + d.x * u - p.x, z + d.z * u - p.z), Y = y + d.y * u - p.y; if (l > r || Y < -.05 || Y > (h.a.crouch > .5 ? 1.25 : 1.82)) return; t = u; hit = { k: 'man', n, head: Y > 1.52 && l < .17 }; };
  for (const L of [G.peds, G.cops]) for (const n of L) if (n !== by && n.state !== 'down' && !n.off && (!n.fixed || n.foe)) who(n, n.h, .3); if (by !== G.player && !G.player.car && !G.player.hidden) who(G.player, G.player.h, .3);
  for (const c of G.cars) { if (Math.abs(c.x - x) > max + 3 || Math.abs(c.z - z) > max + 3 || by === G.player && c === by.car) continue; for (const [cx, cz] of c.circles()) { const u = ((cx - x) * d.x + (cz - z) * d.z) / D2, l = hyp(x + d.x * u - cx, z + d.z * u - cz), R = c.d.w * .95; if (l > R) continue; const e = u - Math.sqrt(R * R - l * l) / Math.sqrt(D2), Y = y + d.y * e - c.y; if (e > skip && e < t && Y > .15 && Y < 1.45) { t = e; hit = { k: 'car', c }; } } }
  hit.t = t; return hit;
}
function land(r, f, d, w, muz) {
  const x = f.x + d.x * r.t, y = f.y + d.y * r.t, z = f.z + d.z * r.t; if (muz) for (let k = 1; k < 7; k++) { const u = k / 7 * .9; G.fx.add(muz.x + (x - muz.x) * u, muz.y + (y - muz.y) * u, muz.z + (z - muz.z) * u, { life: .05, size: .05, a: .55, c: [1.6, 1.4, .9] }); }
  if (r.k === 'wall' || r.k === 'ground') { G.fx.sparks(x, y, z, 3); G.fx.add(x, y, z, { vy: .5, v: .4, life: .5, size: .22, grow: .5, a: .35, c: [.7, .66, .6] }); }
  else if (r.k === 'car') { G.fx.sparks(x, y, z, 5); const c = r.c; c.health = Math.max(0, (c.health ?? 100) - w.dmg * .35); c.dent?.(.6, x, z); G.audio.play('ping'); if (c.ai) { c.ai.fear = 6; if (Math.random() < .3) c.ai.rage = 1; } if (c.o.police) G.wanted.crime('cop', x, z); if (c.own) G.rewear(); if (c.health <= 0) for (let i = 0; i < 6; i++) G.fx.smoke(x, 1, z, .5, [.15, .15, .15]); }
  else if (r.k === 'man') { const n = r.n, k = r.head ? 2.4 : 1; G.fx.add(x, y, z, { vy: .4, v: .7, life: .35, size: .3, grow: .5, a: .5, c: [.85, .82, .76] }); G.audio.play('thud'); hurtNpc(n, w.dmg * k, d.x, d.z); cross(n.state === 'down'); }
}
function cross(k) { const e = $('xh'); e.classList.remove('hit', 'ko'); void e.offsetWidth; e.classList.add(k ? 'ko' : 'hit'); }
export function hurtNpc(n, dmg, dx, dz) { const p = G.player; if (n.state === 'down') return; const cop = n.kind !== 'ped'; n.lethal = true; const ko = n.hit(dmg, dx, dz, dmg > 30); n.lethal = false; if (n.foe) { n.angry = true; return; } G.wanted.crime(cop ? 'cop' : ko ? 'kill' : 'shoot', p.x, p.z, n); if (ko) { p.kos++; if (cop) G.quest.on('copdown'); } else if (!cop && ['walk', 'idle'].includes(n.state)) n.temper < .16 ? n.provoke() : n.flee(12); }
function flash(m, d) { G.fx.add(m.x, m.y, m.z, { life: .06, size: .7, a: 1, c: [2.4, 1.7, .8], star: 1 }); G.fx.add(m.x + d.x * .2, m.y, m.z + d.z * .2, { life: .05, size: .45, a: 1, c: [2.6, 2.1, 1.2] }); G.fx.add(m.x, m.y, m.z, { vx: d.x * 1.5, vz: d.z * 1.5, vy: .4, v: .2, life: .6, size: .16, grow: .7, a: .18, c: [.75, .75, .75] }); const l = G.gl ||= (() => { const l = new THREE.PointLight('#ffb866', 0, 9, 2); G.scene.add(l); return l; })(); l.position.copy(m); l.intensity = 26; G.glT = .05; }

/* Police oder Gegner schiessen */
export function shootAt(n, w = WPN.pistole) { const P = G.player, h = n.h; hold(h, h.gun || 'pistole'); h.recoil = 1; h.mesh.updateMatrixWorld(true); const m = h.held.localToWorld(new THREE.Vector3(0, .05, .16)), tx = P.x, ty = P.y + (P.car ? .9 : P.cr ? .7 : 1.1), tz = P.z, d = new THREE.Vector3(tx - m.x, ty - m.y, tz - m.z), D = d.length(); d.normalize(); flash(m, d); if (n.D < 60) G.audio.play('shot_pistole', .5);
  const ch = clamp(.62 - D * .011 - (P.sprinting ? .2 : 0) - (P.dodge > 0 || P.roll >= 0 ? .4 : 0) - (P.car ? .12 : 0) - (P.cr ? .1 : 0), .06, .6); if (!G.world.sees(m.x, m.y, m.z, tx, ty, tz)) return; const hit = Math.random() < ch, s = hit ? 0 : 1; for (let k = 1; k < 7; k++) { const u = k / 7 * (hit ? 1 : 1.2); G.fx.add(m.x + d.x * D * u + s * u * .6, m.y + d.y * D * u + s * .1, m.z + d.z * D * u, { life: .05, size: .05, a: .5, c: [1.6, 1.4, .9] }); }
  if (!hit) return; if (P.car) { P.car.health = Math.max(0, P.car.health - 2.5); G.fx.sparks(tx, 1, tz, 4); G.audio.play('ping'); if (Math.random() < .3) P.hurt(4, d.x, d.z); } else P.hurt(w.pel ? 16 : 8, d.x * .3, d.z * .3); }

/* ---------- Waffen auf dem Boden ---------- */
export const drops = [];
export function drop(k, x, z, y, ammo) { const m = mesh(k); m.rotation.set(0, rnd(6), Math.PI / 2); y = G.world.ground(x, z, (y ?? 0) + .6, .05); m.position.set(x, y + .04, z); m.scale.setScalar(1.15); G.scene.add(m); drops.push({ k, x, y, z, m, t: 120, ammo: ammo ?? (WPN[k].melee ? 0 : Math.ceil(WPN[k].mag * rnd(.6, 1.2))) }); if (drops.length > 12) undrop(drops[0]); }
function undrop(d) { G.scene.remove(d.m); const i = drops.indexOf(d); if (i >= 0) drops.splice(i, 1); }
function take(d) { const p = G.player, neu = give(d.k, d.ammo); undrop(d); G.audio.play('cock'); G.ui.toast(neu ? `${WPN[d.k].n} aufgehoben. ${G.touch ? 'Tippe oben rechts auf den Waffennamen, um zu wechseln.' : 'Mit 1 bis 5 oder dem Mausrad wechselst du die Waffe.'}` : `${WPN[d.k].a || WPN[d.k].n} eingesteckt`, 'good'); if (neu && !p.wp) equip(d.k); hud(); }
export function copDrop(n) { if (n.dropped || n.kind === 'ped' && !n.h.gun) return; n.dropped = true; const L = G.wanted.level, k = n.h.gun || (n.kind === 'swat' ? 'gewehr' : L > 3 && Math.random() < .4 ? 'schrot' : 'pistole'), p = n.h.pos; hold(n.h, null); drop(k, p.x + rnd(-.6, .6), p.z + rnd(-.6, .6), p.y); }

/* ---------- Raeume ---------- */
export function go(R, inn) { const p = G.player; if (G.fadeBusy) return; const t = R.id; if (inn && G.wanted.level && G.wanted.seen) { G.ui.toast('Nicht, solange die Police dich sieht', 'bad'); return; } p.gone = true; G.audio.play('door'); G.fade('', .9, () => { if (inn) { p.tp(R.spawn.x, R.spawn.z, R.spawn.h, R.y + .3); p.h.pos.y = R.y; G.room = R; } else { p.tp(R.out.x + Math.sin(R.out.h) * .8, R.out.z + Math.cos(R.out.h) * .8, R.out.h, R.out.y + .5); G.room = null; } G.camSnap = true; G.env.update(0, true); }, () => { p.gone = false; if (inn) G.quest.on('in_' + t); }); }
const OWN = { wohnung: ['Wohnung', 4000], villa: ['Villa', 0] };

/* ---------- Theken, Ueberfaelle, Tueren ---------- */
const clerks = []; let geo = 0;
const MENU = { markt: ['shop', 'Einkaufen'], back: ['imbiss', 'Etwas essen'], essen: ['imbiss', 'Etwas essen'], friseur: ['barber', 'Zum Friseur'], mode: ['nova', 'Kleidung ansehen'], wasch: ['wasch', 'Kleidung waschen'], technik: ['technik', 'Technik ansehen'], waffen: ['waffen', 'Waffen ansehen'], werk: ['werk', 'Mit der Werkstatt reden'], schmuck: ['schmuck', 'Schmuck ansehen'], apotheke: ['apotheke', 'Apotheke'] };
const CASH = { markt: [70, 160], back: [40, 90], essen: [60, 130], friseur: [40, 100], mode: [160, 340], wasch: [30, 70], technik: [180, 380], werk: [90, 210], schmuck: [900, 1700], apotheke: [90, 180] };
export function actions(add) { // vom Spieler: was geht hier?
  const p = G.player, y = p.y, hi = y > 200, R = G.room; for (const d of drops) if (Math.abs(d.y - y) < 1.5) add(d.x, d.z, 1.6, `${WPN[d.k].n} aufheben`, () => p.work(.3, () => take(d)), -.3);
  if (hi && R) { add(R.x, R.z - .5, 1.7, 'Rausgehen', () => go(R, false), .2); own(add, R, p); }
  for (const s of G.world.shops) { if (Math.abs(s.x - p.x) > 5 || Math.abs(s.z - p.z) > 5 || Math.abs(s.y - y) > 2) continue; if (s.closed > G.t) { add(s.x, s.z, 1.8, `Nach dem Überfall geschlossen (${Math.ceil((s.closed - G.t) / 60)} min)`, () => G.audio.play('no')); continue; } if (s.rob) { continue; }
    if (p.wp && s.kind !== 'waffen') add(s.x, s.z, 2.3, 'Laden überfallen', () => rob(s), .5); else { const m = MENU[s.kind]; add(s.x, s.z, 2.1, m[1], () => { G.ui.snackName = s.name; G.ui.shop = s; G.ui.open(m[0]); }, .35); } }
  if (hi) return; for (const k in G.world.rooms) { const r = G.world.rooms[k], o = r.out; if (Math.abs(o.x - p.x) > 3 || Math.abs(o.z - p.z) > 3 || Math.abs(o.y - y) > 2) continue; const w = OWN[k]; if (w && !p.homes[k] && !G.quest.may(k)) { if (w[1]) add(o.x, o.z, 2, `${w[0]} kaufen (${euro(w[1])})`, () => { if (!p.pay(w[1])) return; p.homes[k] = 1; G.ui.big('Deine Wohnung', 'Altstadt, zweiter Stock'); G.quest.on('buy_' + k); G.save.write(); }, .3); else add(o.x, o.z, 2, 'Die Villa gehört dir noch nicht', () => G.audio.play('no')); continue; } if (LOCK[k] && !G.quest.may(k)) { add(o.x, o.z, 2, LOCK[k], () => G.audio.play('no')); continue; } add(o.x, o.z, 2, NAME[k], () => go(r, true), .4); }
  let b = null, l = 1.35; for (const d of G.world.doors) { const q = hyp(d.x - p.x, d.z - p.z); if (q < l && Math.abs((d.y || .15) - y) < 1.5) { l = q; b = d; } } if (b) add(b.x, b.z, 1.35, 'Klingeln', () => { G.audio.play('bell'); G.later(.6, () => G.ui.toast(pick(['Abgeschlossen. Niemand macht auf.', 'Eine Stimme: Wir kaufen nichts!', 'Abgeschlossen. Hier wohnst du nicht.', 'Hinter der Tür läuft nur der Fernseher.']))); }, -.8);
}
const LOCK = { club: 'Club 88: Du stehst nicht auf der Liste', scheune: 'Die Scheune ist verriegelt', buero: 'Mias Büro: abgeschlossen' }, NAME = { klinik: 'Klinikum betreten', bank: 'Stadtbank betreten', club: 'Club 88 betreten', buero: 'Mias Büro betreten', juwelier: 'Juwelier betreten', gasthof: 'Gasthof betreten', apotheke: 'Apotheke betreten', wohnung: 'Nach Hause gehen', scheune: 'Scheune betreten', villa: 'Villa betreten' };
function own(add, R, p) { if (R.id === 'wohnung' && p.homes.wohnung) { const [x, z] = R.at(3.2, -6), [a, b] = R.at(1.2, -6.9); add(x, z, 1.9, 'Schlafen und speichern', () => G.sleep(true, true), .3); add(a, b, 1.5, 'Kleiderschrank', () => G.ui.open('clothes'), .3); } if (R.id === 'villa') { const [x, z] = R.at(5.6, -2.4), [a, b] = R.at(5, -11.6), [c, d] = R.at(-3, -5.6); add(x, z, 2.2, 'Schlafen und speichern', () => G.sleep(true, true), .3); add(a, b, 2, 'Kleiderschrank', () => G.ui.open('clothes'), .3); add(c, d, 1.6, 'Aufs Sofa', () => { p.emote = 'sitz'; }, .1); } if (R.id === 'klinik') { const [x, z] = R.at(3.5, -2.2); add(x, z, 2, p.hp > 97 ? 'Du bist gesund' : 'Behandeln lassen (30 €)', () => { if (p.hp <= 97 && p.pay(30)) { p.hp = 100; G.audio.play('clear'); } }, .3); } }
export function rob(s) {
  const p = G.player, w = WPN[p.wp]; if (!w || s.rob) return; s.rob = { t: 7, got: 0, sum: Math.round(rnd(...CASH[s.kind])), alarm: rnd(1.6, 3) }; const c = clerks.find(c => c.shop === s); if (c) { c.scared = 1; G.fx.mark(c.h, '!'); { const t = pick(['Nicht schießen! Nimm alles!', 'Bitte, tu mir nichts!', 'Ich mach ja schon auf!']); G.ui.say(t); G.cine.shout(c.h.g0.fem, t, 3); } } G.audio.play('star'); G.ui.toast('Überfall! Bleib an der Kasse, bis sie leer ist.', 'bad'); if (p.mask) G.wanted.known.face = false; for (const n of [...G.peds]) if (!n.fixed && n.D < 14) n.flee(12); G.quest.crim += .5;
}
function robbing(s, dt) { const r = s.rob, p = G.player, D = hyp(p.x - s.x, p.z - s.z), near = D < 3 && Math.abs(p.y - s.y) < 2 && !p.gone && !p.car; r.t -= near ? dt : 0; r.alarm -= dt; if (r.alarm < 0 && !r.rang) { r.rang = true; s.alarm = G.t + 22; const o = s.room ? G.world.rooms[s.room].out : s; const P = G.wanted, d = P.desc(); P.report('robbery', d, o.x, o.z); if (P.level < 3) P.force(3); P.seen = false; G.ui.toast('Der Alarm heult! Die Police ist unterwegs.', 'bad'); } r.left = near ? 0 : (r.left || 0) + dt;
  if (near) { const f = 1 - r.t / 7, n = Math.floor(r.sum * Math.min(1, f)); if (n - r.got >= Math.max(4, r.sum / 9)) { G.audio.play('cash'); G.ui.pop(`+${euro(n - r.got)}`); r.got = n; } $('work').style.opacity = 1; $('workB').style.transform = `scaleX(${clamp(f, 0, 1)})`; }
  if (r.t <= 0 || r.left > 2.5) { const n = r.t <= 0 ? r.sum : r.got; s.rob = null; s.closed = G.t + 420; if (!r.rang) { s.alarm = G.t + 15; G.wanted.report('robbery', G.wanted.desc(), p.x, p.z); if (G.wanted.level < 3) G.wanted.force(3); } if (n) p.gain(n, 'Beute'); G.ui.toast('Der Laden bleibt jetzt eine Weile zu. Hau ab!', 'bad'); G.stats.rob = (G.stats.rob || 0) + 1; G.quest.on('rob', s); } }
let shutG, near2 = 0; const shutters = new Map();
export function world(dt) { // Verkaeufer, Alarm, Rollladen, Waffen
  const p = G.player; if (G.gl) { G.glT -= dt; if (G.glT < 0) G.gl.intensity = 0; } for (const d of [...drops]) { d.t -= dt; d.m.rotation.y += dt * .7; if (d.t < 0) undrop(d); } if (p.wp) hud();
  let bell = 0; for (const s of G.world.shops) { if (s.rob) robbing(s, dt); if (s.alarm > G.t) bell = Math.max(bell, 1 - hyp(p.x - s.x, p.z - s.z) / 70); } G.alarm = bell; if (bell > 0 && (HUD.bt = (HUD.bt || 0) - dt) < 0) { HUD.bt = .32; G.audio.play('alarm', bell); }
  near2 -= dt; if (near2 > 0) return; near2 = .35; const py = p.y, L = G.world.shops.filter(s => Math.abs(s.y - py) < 6 && hyp(s.x - p.x, s.z - p.z) < 45).sort((a, b) => hyp(a.x - p.x, a.z - p.z) - hyp(b.x - p.x, b.z - p.z)).slice(0, 3);
  while (clerks.length < 3) { const n = new Npc(0, 0, { fixed: true }); n.clerk = true; n.off = true; clerks.push(n); }
  for (const c of clerks) if (c.shop && !L.includes(c.shop)) { c.shop = null; c.off = true; c.h.mesh.visible = false; c.scared = 0; G.fx.mark(c.h, null); } for (const s of L) { let c = clerks.find(c => c.shop === s); if (s.closed > G.t && !s.rob) { if (c && c.D > 9) { c.shop = null; c.off = true; c.h.mesh.visible = false; } continue; } if (c) { c.h.a.hands = s.rob ? 1 : 0; if (!s.rob && c.scared && c.D > 12) { c.scared = 0; G.fx.mark(c.h, null); } continue; } c = clerks.find(c => !c.shop); if (!c) break; c.shop = s; c.off = false; c.scared = 0; const g = clerkGeo(s); if (c.h.g0 !== g) c.h.geo(g); c.h.pos.set(s.clerk[0], s.y + .03, s.clerk[1]); c.gy = s.y + .03; c.h0 = c.h.h = s.clerk[2]; c.h.a.hands = 0; }
  for (const s of G.world.shops) { if (s.room) continue; const cl = s.closed > G.t && !s.rob && hyp(p.x - s.mid[0], p.z - s.mid[1]) > Math.max(s.w, s.d) / 2 + 1.4; let q = shutters.get(s); if (cl && !q) { shutG ||= new THREE.BoxGeometry(1.8, 2.6, .1); q = { m: new THREE.Mesh(shutG, G.world.M.metal) }; const [x, z] = s.door, sx = Math.sin(s.a), cz = Math.cos(s.a); q.m.position.set(x - sx * 1.25, s.y + 1.3, z - cz * 1.25); q.m.rotation.y = s.a; G.scene.add(q.m); const w = Math.abs(cz) * 1.8 + .2, d = Math.abs(sx) * 1.8 + .2; q.b = G.world.solid(x - sx * 1.25 - w / 2, s.y, z - cz * 1.25 - d / 2, x - sx * 1.25 + w / 2, s.y + 2.7, z - cz * 1.25 + d / 2); shutters.set(s, q); } if (q) { const on = s.closed > G.t && (cl || q.on); q.on = on; q.m.visible = on; q.b.on = on; } }
}
const gm = new Map(); const clerkGeo = s => { if (!gm.has(s)) gm.set(s, G.geos[(geo += 5) % G.geos.length]); return gm.get(s); };
void PLACES; void ARM_L;
