/* Neue Missionsarten fuer Version 10: Leute abholen, schleichen, lauschen, loeschen, fliegen, Wettfahrt, Geleitschutz, Brunos Spur.
   Zwischenstand: G.quest.cpSet / cpGet, damit lange Missionen nach dem Laden weitergehen. */
import * as THREE from 'three';
import { G } from './state.js';
import { Npc } from './npc.js';
import { humanGeo, CAST, randomLook } from './human.js';
import { goon, send, stell, spot, free } from './mission.js';
import { kegel, kegelSetz } from './bank.js';
import { clamp, hyp, pick, rng, rnd, wrap } from './util.js';
const { sin, cos, PI, max, min, abs, atan2 } = Math, cp = () => G.quest.cpGet(), merk = n => G.quest.cpSet(n), H = (x, z, y) => G.world.height(x, z, y ?? 60);
const P = () => G.player, da = (o, r) => hyp(P().x - o.x, P().z - o.z) < r, tempo = () => abs(P().car?.vf || 0);
const geh = (n, x, z, v, dt) => { const q = n.h.pos, dx = x - q.x, dz = z - q.z, l = hyp(dx, dz) || 1; n.fixed = false; n.cine = true; n.h.a.speed = v; n.h.h = atan2(dx, dz); q.x += dx / l * min(l, v * dt); q.z += dz / l * min(l, v * dt); q.y = G.world.ground(q.x, q.z, q.y + .5); n.h.animate(dt); return l; };

/* Leute mit dem Auto (o.boot: mit dem Boot) einsammeln und zum Ziel bringen. leute: [{x,z,wer?,say?}] */
export const hole = (leute, ziel, o = {}) => () => {
  const L = leute(), Z = ziel(); let n = min(cp() || 0, L.length), phase = 0, wT = 0, draussen = 0, T = o.zeit || 0; const N = L.map((q, i) => { if (i < n) return null; const k = o.boot ? { x: q.x, z: q.z } : spot(q.x, q.z, .5, 8, q.y), m = new Npc(k.x, k.z, { geo: humanGeo(q.wer ? CAST[q.wer] : randomLook(rng(Math.floor(rnd(1, 99999))), { fem: i % 2 === 1 })), h: rnd(6.28), fixed: true }); m.keep = true; if (q.y != null) m.h.pos.y = q.y; L[i] = { ...q, x: k.x, z: k.z }; return m; });
  const ok = c => c && !c.flug && !!c.boat === !!o.boot; return {
    at: () => n < L.length ? L[n] : Z, p: () => (n < L.length ? `${n} / ${L.length} ${o.was || 'abgeholt'}` : ok(P().car) ? 'Bring alle ans Ziel' : 'Zurück ins Auto') + (o.zeit ? ` · ${max(0, Math.ceil(T))} s` : ''),
    up(dt) {
      if (o.zeit && (n || tempo() > 3)) { T -= dt; if (T < 0) return 'Zu langsam'; } const c = P().car; if (!ok(c)) { if (n && !c) { draussen += dt; if (draussen > 6 && draussen < 6 + dt * 1.5) G.ui.toast('Deine Leute warten im Auto'); } return; } draussen = 0; if (c.health <= 0 || c.dead) return 'Das Auto ist hinüber';
      if (n >= L.length) { if (hyp(c.x - Z.x, c.z - Z.z) < (o.r || 11) && tempo() < 2.5) { if (!phase) { phase = 1; wT = 0; G.tuer?.(c, -1, 1, 1); G.audio.play('clear', .5); } wT += dt; return wT > .9; } return; }
      const q = L[n], m = N[n]; if (!m) { n++; return; } m.h.pose = hyp(c.x - q.x, c.z - q.z) < 45 ? 'wave' : null;
      if (phase === 1) { c.vx *= .8; c.vz *= .8; wT += dt; const l = geh(m, c.x, c.z, o.boot ? 3.2 : 2.6, dt); if (l < 3.4) G.tuer?.(c, -1, 1, .8); if (l < (o.boot ? 2.4 : 1.8) || wT > 7) { m.remove(); N[n] = null; n++; phase = 0; G.audio.play('coin'); merk(n); if (q.say) G.quest.say(q.say); else G.ui.pop(`${n} von ${L.length} ${o.was || 'abgeholt'}`); } }
      else if (hyp(c.x - q.x, c.z - q.z) < (o.boot ? 13 : 9) && tempo() < 2.5) { phase = 1; wT = 0; m.h.pose = null; }
    },
    end() { for (const m of N) if (m && !m.gone) { m.keep = false; m.remove(); } } }; };

/* ---------- Schleichen: Wachen gehen Runden, Lichtkegel zeigen ihren Blick ---------- */
const blick = (n, w, dt, weit0) => { const p = P(), q = n.h.pos, dx = p.x - q.x, dz = p.z - q.z, D = hyp(dx, dz), ge = p.h.a.crouch > .5, weit = ge ? weit0 * .62 : weit0, ab = abs(wrap(atan2(dx, dz) - n.h.h - n.h.cur[10])); let s = 0; if (!p.hidden && !p.gone && abs(p.y - q.y) < 3) { if (D < weit && ab < .72 && G.world.sees(q.x, q.y + 1.62, q.z, p.x, p.y + (ge ? .75 : 1.3), p.z)) s = (p.car ? 2.6 : 1.8) - D / weit * 1.25; else if (D < 1.25 && !ge) s = .9; else if (p.car && D < 9) s = .8; } w.seh = clamp(w.seh + (s ? s * (ge ? .7 : 1) : -.3) * dt, 0, 1); return w.seh; };
const runde = (n, dt) => { const w = n.wa, p = n.h.pos, z = w.zu || w.weg[w.k], dx = z[0] - p.x, dz = z[1] - p.z, l = hyp(dx, dz); if (l < (w.zu ? 1.4 : .6)) { n.move(0, 0, 0, dt); w.pause += dt; n.h.h += sin(G.t * 1.3 + w.i) * dt * .6; if (w.pause > (w.zu ? 3 : 1.8)) { w.pause = 0; if (w.zu) w.zu = null; else w.k = (w.k + 1) % w.weg.length; } return; } if (n.blocked) { if ((w.st += dt) > 1.3) { w.st = 0; if (w.zu) w.zu = null; else w.k = (w.k + 1) % w.weg.length; } } else w.st = max(0, w.st - dt); n.move(dx, dz, w.zu ? 2.0 : 1.05, dt); };
const ringM = () => new THREE.Mesh(new THREE.TorusGeometry(.34, .05, 8, 24), ringM.m ||= new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffcf4a').multiplyScalar(1.6), transparent: true, opacity: .9 }));
const KG = [], kg = i => KG[i] ||= kegel(.72, 10);
/* wege: je Wache eine Liste von Punkten; dinge: Punkte zum Einsammeln; o.hart: gesehen = von vorn */
export const schleich = (wege, dinge, label, o = {}) => () => {
  const alt = cp() || [], W = wege().map((L, i) => { const A = L.map(q => { const s = spot(q[0], q[1], .5, 5, q[2]); return [s.x, s.z]; }), n = goon(A[0][0], A[0][1], { y: L[0][2], hp: o.hp || 60 }); n.state = 'walk'; n.boss = false; n.wa = { i, weg: A, k: 1 % A.length, pause: 0, seh: 0, zu: null, st: 0 }; n.sport = runde; return n; });
  const D = dinge().map((q, i) => { const s = q.fest ? q : { ...q, ...spot(q.x, q.z, .5, 6, q.y) }, m = ringM(); m.position.set(s.x, (s.y ?? H(s.x, s.z)) + 1, s.z); const ok = alt.includes(i); if (!ok) G.scene.add(m); return { ...s, y: s.y ?? H(s.x, s.z), m, ok, i }; }), rest = () => D.filter(q => !q.ok); let dran = 0, laut = false; const wach = n => !n.gone && n.state !== 'down' && n.state !== 'up';
  return { quiet: true, at: () => rest().sort((a, b) => hyp(a.x - P().x, a.z - P().z) - hyp(b.x - P().x, b.z - P().z))[0] || null, p: () => laut ? 'Sie haben dich gesehen!' : `${D.length - rest().length} / ${D.length}`,
    acts(add) { for (const q of rest()) if (abs(q.y - P().y) < 2.5) add(q.x, q.z, 1.9, label, () => P().work(o.t || .9, () => { q.ok = true; q.m.removeFromParent(); G.audio.play('coin'); if (q.say) G.quest.say(q.say); merk(D.filter(e => e.ok).map(e => e.i)); }), .9); },
    up(dt) {
      dran++; for (const q of D) { q.m.rotation.y = G.t * 2; } W.forEach((n, i) => { const w = n.wa, k = kg(i), q = n.h.pos; if (!wach(n) || n.D > 90) { k.visible = false; if (n.state === 'down') n.t = 9; return; }
        if (n.state === 'fight') { k.visible = false; n.t = 999; return; } if (['flee', 'call'].includes(n.state)) { n.state = 'fight'; n.t = 999; }
        const s = blick(n, w, dt, o.weit || 11); G.fx.mark(n.h, s > .25 || w.zu ? '?' : null); if (s > .4 && !w.zu) { w.zu = [P().x, P().z]; w.pause = 0; }
        if (s >= 1) { laut = true; G.audio.play('star'); if (!o.hart) for (const m of W) if (wach(m) && hyp(m.h.pos.x - q.x, m.h.pos.z - q.z) < 22) { m.state = 'fight'; m.boss = true; m.t = 999; G.fx.mark(m.h, '!'); } n.say(pick(['Halt! Wer ist da?', 'Da ist jemand!', 'Stehen bleiben!'])); return; }
        kegelSetz(k, q.x, q.y, q.z, n.h.h + n.h.cur[10], s, dran % 3 === i % 3, (o.weit || 11) * (P().h.a.crouch > .5 ? .62 : 1)); });
      if (laut && o.hart) return 'Du wurdest gesehen'; if (laut && !W.some(n => n.state === 'fight')) laut = false; return !rest().length && (!o.raus || !da(o.raus(), o.weg || 40));
    },
    end() { for (const q of D) q.m.removeFromParent(); W.forEach((n, i) => { kg(i).visible = false; n.foe = false; n.keep = false; G.fx.mark(n.h, null); if (n.state !== 'down') n.remove(); }); } }; };

/* ---------- Lauschen: nah genug, aber nicht gesehen werden ---------- */
/* ort: Mitte; wer: Namen aus CAST oder null; text: ['Name: Satz', ...] */
export const lausch = (ort, wer, text, o = {}) => () => {
  const A = spot(ort().x, ort().z, .6, 8, ort().y), N = wer.map((w, i) => { const s = spot(A.x + (i ? 1.5 : 0), A.z, .4, 2), n = w ? new Npc(s.x, s.z, { geo: humanGeo(CAST[w]), fixed: 'low' }) : goon(s.x, s.z); n.fixed = 'low'; n.keep = true; n.foe = false; n.state = 'idle'; return n; }); { const [a, b] = N; if (b) { a.h.h = a.h0 = atan2(b.h.pos.x - a.h.pos.x, b.h.pos.z - a.h.pos.z); b.h.h = b.h0 = a.h.h + PI; } }
  let i = -1, t = 0, seh = 0, fern = 0; const ges = text.reduce((s, x) => s + dauer(x), 0), nah = o.nah || 12; let weg = 0;
  return { quiet: true, at: () => A, p: () => i < 0 ? 'Schleich dich heran' : da(A, nah) ? `${Math.round(min(1, weg / ges) * 100)} % gehört` : 'Zu weit weg, du hörst nichts!',
    up(dt) { dtA(N, dt); const p = P(), D = hyp(p.x - A.x, p.z - A.z), ge = p.h.a.crouch > .5; if (i < 0) { if (D < nah && !p.car) { i = 0; t = 0; G.quest.say(text[0], dauer(text[0])); } return; }
      seh = clamp(seh + (D < (ge ? 2.6 : 5) ? 1.1 : D < 8 && hyp(p.h.vx, p.h.vz) > 4.5 ? .9 : -.5) * dt, 0, 1); for (const n of N) G.fx.mark(n.h, seh > .25 ? '?' : null); if (seh >= 1) return 'Sie haben dich bemerkt'; if (D > nah + 1 || p.car) { fern += dt; if (fern > 9) return 'Du hast zu wenig gehört'; return; } fern = max(0, fern - dt); t += dt; weg += dt; if (t > dauer(text[i])) { t = 0; if (++i >= text.length) return true; G.quest.say(text[i], dauer(text[i])); } },
    end() { for (const n of N) { n.keep = false; G.fx.mark(n.h, null); n.remove(); } } }; };
const dauer = x => max(2.4, x.length * .066 + .9), dtA = (N, dt) => { for (const n of N) n.h.a.talk = .5 + sin(G.t * 5 + n.h0) * .5; void dt; };

/* ---------- Feuer loeschen ---------- */
export const loesch = (pts, o = {}) => () => { const alt = cp() || [], L = pts().map((q, i) => { const s = spot(q.x, q.z, .5, 6, q.y); return { ...s, hp: 1, ok: alt.includes(i), i }; }), rest = () => L.filter(q => !q.ok); let T = o.zeit || 0, los = false; return {
  at: () => rest().sort((a, b) => hyp(a.x - P().x, a.z - P().z) - hyp(b.x - P().x, b.z - P().z))[0] || null, p: () => `${L.length - rest().length} / ${L.length} gelöscht${o.zeit && los ? ` · ${max(0, Math.ceil(T))} s` : ''}`,
  acts(add) { for (const q of rest()) if (abs(q.y - P().y) < 2.5) add(q.x, q.z, 2.6, 'Löschen', () => { los = true; P().work(1.7, () => { q.ok = true; G.audio.play('splash', .5); for (let i = 0; i < 14; i++) G.fx.smoke(q.x + rnd(-.6, .6), q.y + .5, q.z + rnd(-.6, .6), .5, [.75, .77, .8]); merk(L.filter(e => e.ok).map(e => e.i)); }); }, .9); },
  up(dt) { if (o.zeit && los) { T -= dt; if (T < 0) return 'Das Feuer war schneller'; } for (const q of rest()) { if (hyp(q.x - P().x, q.z - P().z) > 90) continue; for (let k = 0; k < 2; k++) if (Math.random() < dt * 22) G.fx.add(q.x + rnd(-.55, .55), q.y + rnd(.1, .5), q.z + rnd(-.55, .55), { vy: rnd(1.1, 2.3), v: .35, life: rnd(.45, .8), size: rnd(.35, .6), grow: -.3, a: .9, c: pick([[2.2, .85, .2], [2.4, 1.3, .35], [1.9, .55, .12]]), star: 0, g: -1 }); if (Math.random() < dt * 5) G.fx.smoke(q.x, q.y + 1.4, q.z, .45, [.13, .12, .12]); if (hyp(q.x - P().x, q.z - P().z) < .9 && !P().car) P().hp = max(8, P().hp - dt * 6); } return !rest().length; }, end() { } }; };

/* ---------- Fliegen: durch Ringe, o.landen = Ziel am Boden ---------- */
let RM; const luftRing = () => { RM ||= new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb52e').multiplyScalar(1.5), transparent: true, opacity: .85, fog: false }); return new THREE.Mesh(new THREE.TorusGeometry(15, .55, 10, 48), RM); };
export const ringe = (art, pts, o = {}) => () => { const L = pts().map(q => ({ ...q, y: max(0, H(q.x, q.z)) + (q.y || 45) })), M = L.map((q, i) => { const m = luftRing(), a = L[i - 1] || { x: G.flug.klub[art].x, z: G.flug.klub[art].z }; m.position.set(q.x, q.y, q.z); m.rotation.y = atan2(q.x - a.x, q.z - a.z); m.visible = false; G.scene.add(m); return m; }); let i = min(cp() || 0, L.length), gemeldet = 0; const fl = () => P().car?.flug ? P().car : null, kl = G.flug.klub[art]; if (!fl()) { kl.heim(); kl.standort = 0; } const Z = o.landen?.();
  return { at: () => fl() ? i < L.length ? L[i] : Z : kl, p: () => !fl() ? art === 'moewe' ? 'Steig in die blaue Möwe' : 'Steig in die orange Libelle' : i < L.length ? `Ring ${i + 1} / ${L.length} · Höhe ${Math.round(L[i].y - fl().y) > 8 ? 'steigen' : Math.round(L[i].y - fl().y) < -8 ? 'sinken' : 'gut'}` : 'Lande am Ziel',
    up() { M.forEach((m, k) => { m.visible = k >= i && k < i + 2; if (k === i) m.scale.setScalar(1 + sin(G.t * 4) * .04); }); const c = fl(); if (!c) return; if (i < L.length) { const q = L[i]; if (hyp(c.x - q.x, c.z - q.z) < 19 && abs(c.y - q.y) < 19) { M[i].visible = false; i++; G.audio.play('coin'); merk(i); if (q.say) G.quest.say(q.say); if (i >= L.length && !Z) return true; } return; } if (!gemeldet) { gemeldet = 1; G.ui.toast('Jetzt landen: langsam sinken'); } return c.boden && abs(c.v || 0) < 4 && hyp(c.x - Z.x, c.z - Z.z) < (o.r || 45); }, end() { for (const m of M) m.removeFromParent(); } }; };

/* ---------- Wettfahrt: vor dem anderen am Ziel sein ---------- */
export const wettfahrt = (car, ziel, o = {}) => () => { const T = ziel(), c = stell(car(), T); let t = -3.2, los = false, cd = 0, d0 = 0; return { car: c, at: () => los ? T : c, p: () => { if (!los) return P().car ? 'Stell dich neben das andere Auto' : 'Komm mit einem Auto'; const a = hyp(P().x - T.x, P().z - T.z), b = hyp(c.x - T.x, c.z - T.z); return a < b ? `Du führst: noch ${Math.round(a)} m` : `${o.wer || 'Er'} führt: noch ${Math.round(a)} m`; },
  up(dt) { if (c.dead) return 'Das Rennen fällt aus'; if (!los) { if (!P().car || P().car.boat || P().car.flug || !da(c, 16) || tempo() > 3) { t = -3.2; cd = 0; return; } t += dt; const n = Math.ceil(-t); if (n !== cd && n > 0 && n <= 3) { cd = n; G.ui.count(n); G.audio.play('beep'); } if (t >= 0) { los = true; G.ui.count('Los!'); G.audio.play('go'); send(c, T, o.v || 24, 0); if (o.say) G.quest.say(o.say); d0 = hyp(c.x - T.x, c.z - T.z); } return; }
    t += dt; const a = hyp(P().x - T.x, P().z - T.z), b = hyp(c.x - T.x, c.z - T.z); c.ai.v = (o.v || 24) * clamp(1 + (b - a) * .0022, .74, 1.12); if (a < (o.r || 13) && P().car) return true; if (b < (o.r || 13) || c.ai.done) return `${o.wer || 'Er'} war schneller`; if (t > d0 / 5 + 120) return 'Zeit abgelaufen'; }, end() { c.ai = null; c.on = false; c.mission = false; c.keep = false; G.later(6, () => { if (!c.dead && P().car !== c) c.remove(); }); } }; };

/* ---------- Geleitschutz: der Wagen haelt unterwegs an, weil Gegner den Weg versperren ---------- */
export const geleit = (car, ziel, o = {}) => () => { const S0 = cp(), T = ziel(), q0 = car(); if (S0) { q0[2] = S0.x; q0[3] = S0.z; } const c = stell(q0, T); c.keep = true; const halte = o.halte || [.3, .65]; let k = S0?.k || 0, los = false, hp = 100, lh = c.health, kampf = null, D0 = S0?.D || 0, fern = 0; const akt = () => kampf?.filter(n => n.state !== 'down' && !n.gone) || [];
  return { car: c, at: () => { const a = akt(); return a.length ? { x: a[0].h.pos.x, z: a[0].h.pos.z, y: a[0].h.pos.y } : c; }, p: () => !los ? 'Steig in ein Auto und komm näher' : akt().length ? `Noch ${akt().length} Gegner · ${o.wer || 'Wagen'} ${Math.round(hp)} %` : `${o.wer || 'Wagen'}: ${Math.round(hp)} %`,
    up(dt) { if (c.dead) return 'Der Wagen ist zerstört'; const d = hyp(P().x - c.x, P().z - c.z); if (!los) { if (P().car && d < 40) { los = true; send(c, T, o.v || 13); D0 ||= c.ai.spur?.L.length || hyp(c.x - T.x, c.z - T.z); if (o.say) G.quest.say(o.say); } return; } hp -= max(0, lh - c.health) * .5; lh = c.health;
      if (kampf) { const a = akt(); c.ai.hold = true; for (const n of a) { if (['up', 'flee', 'walk', 'guard', 'call'].includes(n.state)) { n.state = 'fight'; n.t = 999; } G.fx.mark(n.h, '!'); if (hyp(n.h.pos.x - c.x, n.h.pos.z - c.z) < 7) hp -= dt * .45; } if (!a.length) { for (const n of kampf) { n.keep = false; n.foe = false; } kampf = null; k++; c.ai.hold = false; G.ui.pop('Der Weg ist frei'); merk({ k, x: c.x, z: c.z, D: D0 }); } }
      else { const S = c.ai.spur, weit = S ? 1 - (S.L.length - 1 - (c.ai.u || 0)) / D0 : 0; c.ai.hold = d > 75; fern = d > 130 ? fern + dt : 0; if (fern > 14) return 'Du hast den Wagen allein gelassen'; if (k < halte.length && weit > halte[k] && d < 60) { kampf = []; for (let i = 0; i < (o.n || 3); i++) { const a = c.h + rnd(-.7, .7), s = spot(c.x + sin(a) * rnd(11, 17), c.z + cos(a) * rnd(11, 17), .5, 9), n = goon(s.x, s.z, { hp: o.hp, gun: Math.random() < (o.gun ?? .2) ? 'pistole' : null }); n.state = 'fight'; n.t = 999; kampf.push(n); } G.audio.play('star'); G.ui.pop('Ein Hinterhalt!'); if (o.rufe?.[k]) G.quest.say(o.rufe[k]); } }
      if (hp <= 0) return 'Der Wagen ist zerstört'; return !kampf && (c.ai.done || hyp(c.x - T.x, c.z - T.z) < 14); },
    end() { for (const n of kampf || []) { n.keep = false; n.foe = false; G.fx.mark(n.h, null); if (n.state !== 'down') n.remove(); } c.ai = null; c.on = false; c.mission = false; c.keep = false; G.later(6, () => { if (!c.dead && P().car !== c) c.remove(); }); } }; };

/* ---------- Brunos Spur: er laeuft voraus, wartet und bellt ---------- */
export const spur = (pts, o = {}) => () => { const L = pts().map(q => ({ ...q, ...spot(q.x, q.z, .5, 8, q.y) })); let i = min(cp() || 0, L.length - 1), t = 0; const D = () => G.dog && !G.dog.drin && hyp(G.dog.x - P().x, G.dog.z - P().z) < 70 ? G.dog : null, frei_ = () => { const d = G.dog; if (d?.fuehrt) d.fuehrt = null; if (G.dog) G.dog.fuehrt = null; }; return {
  bruno: 1, at: () => L[i], p: () => `Spur ${i + 1} / ${L.length}${P().car ? ' · Bruno sucht zu Fuß' : ''}`,
  up(dt) { const d = D(), q = L[i]; t += dt; if (d && !P().car && !G.cine.on) { const l = hyp(d.x - q.x, d.z - q.z), w = hyp(d.x - P().x, d.z - P().z), nah = hyp(P().x - q.x, P().z - q.z); if (l < 1.6 || w > 13) { d.fuehrt = { sit: 1 }; if (t > 3.5) { t = 0; d.woof(); } } else d.fuehrt = { x: q.x, z: q.z, v: nah > 60 ? 6.5 : 4.6 }; } else frei_(); if (hyp(P().x - q.x, P().z - q.z) < 3.2 && !P().car && abs(P().y - q.y) < 3) { if (q.say) G.quest.say(q.say); i++; G.audio.play('coin'); G.dog?.woof(); if (i >= L.length) return true; merk(i); } },
  end() { frei_(); } }; };
void free; void cos;
