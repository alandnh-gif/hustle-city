/* Passanten und Polizisten zu Fuss. */
import { G } from './state.js';
import { Human, humanGeo, randomLook } from './human.js';
import { clamp, damp, dampAng, wrap, hyp, rnd, pick, rng } from './util.js';
import { blockC, BH, P as PITCH, HALF, CELLS, isCell, landAt, BEACH, PLACES } from './world.js';

let GEOS, COP, SWAT; const RING = BH - 2.1;
export function initGeos() { const r = rng(91); GEOS = Array.from({ length: G.quality > 1 ? 18 : 12 }, () => humanGeo(randomLook(r))); const cop = { skin: '#d9a07a', top: '#22406b', pants: '#1a2233', shoes: '#15171a', hair: '#2a1c14', vest: '#182636', reflect: '#d8e4ea', cap: '#1a2b47', brim: '#0d131c', badge: '#e8d27a', gloves: '#15171a' }; COP = [humanGeo(cop), humanGeo({ ...cop, skin: '#96603f', hairStyle: 'kurz' }), humanGeo({ ...cop, skin: '#e6b795', hair: '#6b4423', hairStyle: 'zopf', fat: .95 })]; SWAT = [humanGeo({ skin: '#d9a07a', top: '#23282c', pants: '#1d2225', shoes: '#0f1112', vest: '#14181a', helmet: '#1a1f22', mask: 'sturm', gloves: '#0f1112', fat: 1.12 })]; }

export class Npc {
  constructor(x, z, o = {}) {
    this.kind = o.kind || 'ped'; const g = o.geo || pick(this.kind === 'cop' ? COP : this.kind === 'swat' ? SWAT : GEOS); const h = this.h = new Human(g); h.pos.set(x, G.world.ground(x, z, .5), z); h.h = o.h ?? rnd(6.28); G.scene.add(h.mesh); const s = this.kind === 'ped' && !o.fixed ? rnd(.94, 1.06) : 1; h.mesh.scale.setScalar(s);
    this.max = this.hp = this.kind === 'swat' ? 130 : this.kind === 'cop' ? 75 : rnd(38, 62); this.state = 'walk'; this.t = 0; this.stun = 0; this.cd = rnd(1, 2); this.wind = -1; this.kx = 0; this.kz = 0; this.D = 99; this.fixed = o.fixed; this.h0 = h.h; this.walkV = rnd(1.15, 1.6); this.temper = Math.random(); this.cash = Math.floor(rnd(4, 26)); if (!o.fixed) this.route(); (this.kind === 'ped' ? G.peds : G.cops).push(this);
  }
  route() { this.release(); const p = this.h.pos; let i = Math.floor((p.x + HALF) / PITCH), j = Math.floor((p.z + HALF) / PITCH); if (!isCell(i, j)) { let b = 1e9; for (const [a, c] of CELLS) { const l = hyp(blockC(a) - p.x, blockC(c) - p.z); if (l < b) { b = l; i = a; j = c; } } } this.bi = i; this.bj = j; this.dir = Math.random() < .5 ? 1 : -1; let best = 1e9; for (let k = 0; k < 4; k++) { const [x, z] = this.corner(k), l = hyp(x - p.x, z - p.z); if (l < best) { best = l; this.k = k; } } this.jit(); }
  corner(k) { return [blockC(this.bi) + [1, 1, -1, -1][k] * RING, blockC(this.bj) + [1, -1, -1, 1][k] * RING]; }
  release() { if (this.poi) { this.poi.busy = null; this.poi = null; } this.doing = null; this.lowSit = 0; }
  /* Alltag: je nach Uhrzeit und Wetter etwas vornehmen */
  plan() { if (this.poi || Math.random() > .55) return; const h = G.hour, rain = G.rain > .3, day = h > 7.5 && h < 20, p = this.h.pos, L = []; for (const q of G.world.pois) { if (q.busy || Math.abs(q.x - p.x) > 34 || Math.abs(q.z - p.z) > 34) continue; if (rain && !['shop', 'wait'].includes(q.k) || q.day && !day || q.night && day || q.k === 'lie' && h > 19) continue; if (q.k === 'shop' && (h < 7 || h > 22)) continue; if (q.k === 'work' && !day) continue; L.push(q); } for (let k = 0; k < 4 && L.length; k++) { const q = L.splice(Math.floor(rnd(L.length)), 1)[0]; if (!G.world.sees(p.x, .9, p.z, q.x + Math.sin(q.h) * .5, .9, q.z + Math.cos(q.h) * .5)) continue; this.poi = q; q.busy = this; this.tx = q.x; this.tz = q.z; return; } }
  arrive() { const q = this.poi, p = this.h.pos; if (q.k === 'shop') { if (this.D > 5 && !this.h.spr?.visible) { this.release(); this.remove(); } else { this.release(); this.jit(); } return; } this.state = 'idle'; this.doing = q.k; this.t = rnd(14, 45); if (q.k === 'sit' || q.k === 'lie') { p.x = q.x; p.z = q.z; this.lowSit = q.low ? 1 : 0; } this.h.h = q.h; }
  jit() { const [x, z] = this.corner(this.k); this.tx = x + rnd(-.7, .7); this.tz = z + rnd(-.7, .7); }
  nextWay() { if (Math.random() < .35) { const s = [[1, 1], [1, -1], [-1, -1], [-1, 1]][this.k], ax = Math.random() < .5, ni = this.bi + (ax ? s[0] : 0), nj = this.bj + (ax ? 0 : s[1]); if (isCell(ni, nj)) { this.bi = ni; this.bj = nj; const m = ax ? [3, 2, 1, 0] : [1, 0, 3, 2]; this.k = m[this.k]; return this.jit(); } } this.k = (this.k + this.dir + 4) % 4; this.jit(); }
  move(dx, dz, v, dt, face = true) { const h = this.h, l = hyp(dx, dz); if (l > .01) { dx /= l; dz /= l; if (face) h.h = dampAng(h.h, Math.atan2(dx, dz), 9, dt); } else v = 0; h.vx = damp(h.vx, dx * v, 7, dt); h.vz = damp(h.vz, dz * v, 7, dt); }
  physics(dt) { const h = this.h, p = h.pos; const ox = p.x, oz = p.z; p.x += (h.vx + this.kx) * dt; p.z += (h.vz + this.kz) * dt; this.kx *= Math.exp(-5 * dt); this.kz *= Math.exp(-5 * dt); const q = this.doing === 'sit' || this.doing === 'lie' ? null : G.world.push(p.x, p.z, .3, p.y + .4 - h.lift, p.y + 1.6); this.blocked = !!q; if (q) { p.x += q[0]; p.z += q[1]; } const gy = G.world.ground(p.x, p.z, p.y - (h.lift || 0) + .1, .1); this.gy = damp(this.gy ?? gy, gy, 14, dt); p.y = this.gy + (h.lift || 0); h.a.speed = this.state === 'down' ? 0 : hyp(p.x - ox, p.z - oz) / Math.max(dt, .001); if (h.a.speed > 9) h.a.speed = 0; }
  /* getroffen: dmg Schaden, aus Richtung (dx,dz) */
  hit(dmg, dx, dz, big) { const h = this.h; this.hp -= dmg; h.a.hit = 1; h.a.side = Math.random() < .5 ? 1 : -1; this.stun = big ? .75 : .38; this.wind = -1; this.kx += dx * (big ? 5 : 2.6); this.kz += dz * (big ? 5 : 2.6); if (this.hp <= 0) { this.down(dx, dz); return true; } return false; }
  down(dx, dz, t = rnd(11, 16)) { const h = this.h; this.state = 'down'; this.t = t; h.fallDir = Math.cos(wrap(Math.atan2(dx, dz) - h.h)) > 0 ? -1 : 1; if (h.fallDir < 0) h.fallDir = -1; this.call = null; G.fx.mark(h, 'ko'); }
  provoke() { if (this.fixed || this.state === 'down' || this.state === 'fight') return; if (this.kind !== 'ped') { this.state = 'chase'; return; } if (this.temper < .45) { this.state = 'fight'; this.t = 22; G.fx.mark(this.h, '!'); this.say(pick(['Hast du ein Problem?!', 'Komm her!', 'Das war dein letzter Fehler!'])); } else this.flee(rnd(8, 13)); }
  flee(t) { if (this.fixed || this.state === 'down') return; if (this.state !== 'flee') this.say(pick(['Hilfe!', 'Lass mich in Ruhe!', 'Weg hier!'])); this.state = 'flee'; this.t = t; G.fx.mark(this.h, null); this.fh = null; }
  setCall(kind, d) { this.state = 'call'; this.t = 5.2; this.call = [kind, d, this.h.pos.x, this.h.pos.z]; G.fx.mark(this.h, 'tel'); }
  say(t) { if (hyp(this.h.pos.x - G.player.x, this.h.pos.z - G.player.z) < 16) G.ui.say(t); }
  update(dt) {
    const h = this.h, p = h.pos, a = h.a, P = G.player, dx = P.x - p.x, dz = P.z - p.z, D = hyp(dx, dz); this.D = D; this.t -= dt; a.hit = damp(a.hit, 0, 7, dt); if (this.stun > 0) this.stun -= dt;
    let guard = 0, phone = 0, grab = 0; const calm = this.state === 'walk' || this.state === 'idle';
    if (this.fixed) { h.h = dampAng(h.h, D < 6 ? Math.atan2(dx, dz) : this.h0, 4, dt); this.move(0, 0, 0, dt); a.sit = this.fixed === 'sit' ? 1 : 0; }
    else if (this.state === 'down') { a.fall = damp(a.fall, 1, 9, dt); this.move(0, 0, 0, dt); if (this.t <= 0) { this.state = 'up'; this.t = .9; this.hp = this.max * .5; G.fx.mark(h, null); } }
    else if (this.state === 'up') { a.fall = damp(a.fall, 0, 6, dt); this.move(0, 0, 0, dt); if (this.t <= 0) { a.fall = 0; if (this.kind === 'ped') this.flee(12); else this.state = G.wanted.level ? 'chase' : 'walk'; } }
    else if (this.stun > 0) this.move(0, 0, 0, dt);
    else if (this.kind !== 'ped') { [guard, grab] = this.cop(dt, dx, dz, D); }
    else if (this.state === 'fight') {
      guard = 1; if (this.t <= 0 || D > 22 || P.gone) this.state = 'walk', this.route(), G.fx.mark(h, null);
      else if (this.hp < this.max * .3 && this.temper > .2) this.flee(12); else this.melee(dt, dx, dz, D, 9);
    } else if (this.state === 'flee' || this.state === 'call') {
      if (this.state === 'call') { phone = 1; if (this.t <= 0 && this.call) { const [k, d, x, z] = this.call; this.call = null; G.wanted.report(k, d, x, z); this.flee(7); } }
      const run = this.state === 'flee' ? 5.4 : D < 9 ? 2.8 : 0; if (this.fh == null || this.blocked && Math.random() < dt * 5) this.fh = Math.atan2(-dx, -dz) + rnd(-1.1, 1.1) * (this.blocked ? 1.5 : .5); if (!this.blocked && Math.abs(wrap(this.fh - Math.atan2(-dx, -dz))) > 1.6 && D < 12) this.fh = null; const f = this.fh ?? Math.atan2(-dx, -dz); run ? this.move(Math.sin(f), Math.cos(f), run, dt) : (this.move(0, 0, 0, dt), h.h = dampAng(h.h, Math.atan2(dx, dz), 5, dt)); if (this.t <= 0 && this.state === 'flee') { this.state = 'walk'; this.route(); G.fx.mark(h, null); }
    } else if (this.state === 'idle') { phone = !this.doing && this.temper > .4 || this.doing === 'wait' ? 1 : 0; this.move(0, 0, 0, dt); if (this.t <= 0 || G.rain > .4 && this.doing && this.doing !== 'wait' && this.t > 3) { this.state = 'walk'; this.release(); this.route(); } }
    else { this.stroll(dt); if (D < 1.1 && !P.car) { this.kx -= dx * dt * 8; this.kz -= dz * dt * 8; } }
    a.guard = damp(a.guard, guard, 10, dt); a.phone = damp(a.phone, phone, 9, dt); a.grab = damp(a.grab, grab, 10, dt); if (a.fall > .01 && !['down', 'up'].includes(this.state)) a.fall = damp(a.fall, 0, 8, dt);
    if (a.punch >= 0) { a.punch += dt / .42; if (a.punch > 1) a.punch = -1; }
    this.physics(dt); if (D < 85 || G.t % .2 < dt) h.animate(dt); if (h.spr?.visible) h.spr.position.set(p.x, p.y + (this.state === 'down' ? .75 : 2.15) - (h.lift || 0), p.z); h.mesh.visible = D < 150; const d = calm ? this.doing : null; if (this.poi && !calm) this.release(); a.sit = d === 'sit' ? 1 : this.fixed === 'sit' ? 1 : 0; a.low = this.lowSit || 0; a.lie = damp(a.lie || 0, d === 'lie' ? 1 : 0, 5, dt); a.talk = d === 'chat' ? 1 : this.talking || 0; a.dance = d === 'dance' ? 1 : 0; a.work = d === 'work' ? 1 : 0;
  }
  stroll(dt) { const p = this.h.pos, dx = this.tx - p.x, dz = this.tz - p.z, l = hyp(dx, dz); if (this.poi && l < .5) return this.arrive(); if (this.poi && this.blocked && (this.pt = (this.pt || 0) + dt) > 2.5) { this.pt = 0; this.release(); return this.route(); } if (l < .8 && !this.poi) { this.nextWay(); this.plan(); if (Math.random() < .16) { this.state = 'idle'; this.t = rnd(3, 9); } } // Autos abwarten
    let v = this.walkV; const r = G.world.floor(p.x + dx / l * 1.6, p.z + dz / l * 1.6); if (r === 0 && G.world.floor(p.x, p.z) > 0) { for (const c of G.cars) if (Math.abs(c.vf || 0) > 1.5 && hyp(c.x + c.vx * 1.2 - p.x - dx / l * 5, c.z + c.vz * 1.2 - p.z - dz / l * 5) < 9) v = 0; } if (this.blocked) { this.st = (this.st || 0) + dt; if (this.st > 1.6) { this.st = 0; this.release(); this.dir *= -1; this.nextWay(); } } else this.st = Math.max(0, (this.st || 0) - dt); this.move(dx, dz, v, dt); }
  melee(dt, dx, dz, D, dmg) { const h = this.h, a = h.a, P = G.player; h.h = dampAng(h.h, Math.atan2(dx, dz), 10, dt); if (P.car) { this.move(-dx, -dz, 3, dt); return; } if (D > 1.45) this.move(dx, dz, D > 4 ? 4.8 : 2.4, dt, false); else if (D < 1) this.move(-dx, -dz, 1.2, dt, false); else { this.orb = this.orb || (Math.random() < .5 ? 1 : -1); this.move(dz * this.orb, -dx * this.orb, .7, dt, false); } this.cd -= dt;
    if (this.wind >= 0) { this.wind -= dt; if (this.wind < 0) { a.punch = .18; a.hook = Math.random() < .3; a.side = Math.random() < .5 ? 1 : -1; G.audio.play('swing'); if (D < 1.75) P.takeHit(this, dmg, dx / D, dz / D); this.cd = rnd(.9, 2); } } else if (this.cd <= 0 && D < 1.7) { this.wind = .42; a.side = 1; this.cd = 9; h.t[0] = 0; G.fx.mark(h, '!'); } }
  /* Polizist */
  cop(dt, dx, dz, D) {
    const W = G.wanted, P = G.player, h = this.h, sw = this.kind === 'swat', v = sw ? 6.1 : 5.5; let guard = 0, grab = 0; G.fx.mark(h, null);
    if (!W.level || P.gone) { if (this.state !== 'walk' && this.state !== 'idle') { this.state = 'walk'; this.route(); } this.stroll(dt); return [0, 0]; }
    const saw = this.sees || (W.seen && D < 9 && W.match() > .3); if (saw || this.state === 'chase' && W.unseen < 1.2) this.state = 'chase'; else if (this.state === 'chase' || this.state === 'walk' || this.state === 'idle') { this.state = 'search'; this.sx = null; }
    if (this.state === 'chase') {
      G.fx.mark(h, D < 30 ? 'cop' : null); const tgt = P.car ? 2.1 : 1.25; if (D < 14 && G.world.sees(h.pos.x, 1.2, h.pos.z, P.x, P.y + 1.1, P.z)) { if (D > tgt) this.move(dx, dz, v, dt); else { this.move(0, 0, 0, dt); h.h = dampAng(h.h, Math.atan2(dx, dz), 10, dt); } } else { const f = G.world.flowDir(h.pos.x, h.pos.z); f ? this.move(f[0], f[1], v, dt) : this.move(dx, dz, v, dt); if (P.y > h.pos.y + 1 && D < 3.5) this.move(0, 0, 0, dt); }
      if (D < tgt + .5 && Math.abs(P.y - h.pos.y) < 1.1 && P.roll < 0 && !(P.dodge > 0)) { grab = 1; P.grabbed += 1; } else if (D < 3) grab = .6; this.cd -= dt;
      if (W.level >= 3 && D < 9.5 && D > 2.2 && !P.car && this.cd <= 0) { this.cd = sw ? 4.5 : 7; this.zap = .55; } if (this.zap > 0) { this.zap -= dt; guard = 0; grab = 1; this.move(0, 0, 0, dt); if (this.zap <= 0) { G.audio.play('taser', .8); for (let i = 0; i < 12; i++) { const u = i / 12; G.fx.add(h.pos.x + dx * u, 1.35, h.pos.z + dz * u, { life: .14, size: .14, a: 1, c: [.5, 1.2, 2.4], v: .5 }); } if (!(P.dodge > 0) && P.slideT <= 0 && G.world.sees(h.pos.x, 1.4, h.pos.z, P.x, P.y + 1, P.z)) P.shock(); } }
    } else { // im Suchkreis Punkte absuchen
      if (this.sx == null || hyp(this.sx - h.pos.x, this.sz - h.pos.z) < 2 || (this.st2 = (this.st2 || 0) + dt) > 9) { this.st2 = 0; for (let i = 0; i < 12; i++) { const r = Math.min(W.r, 12 + W.unseen * 2.2) * Math.sqrt(Math.random()), a = rnd(6.28); this.sx = W.x + Math.cos(a) * r; this.sz = W.z + Math.sin(a) * r; if (G.world.free(this.sx, this.sz)) break; } this.lookT = .9; }
      if (this.lookT > 0) { this.lookT -= dt; this.move(0, 0, 0, dt); h.h += Math.sin(G.t * 3 + this.temper * 9) * dt * 2.4; } else { const far = hyp(W.x - h.pos.x, W.z - h.pos.z) > W.r * .8, f = far ? G.world.flowDir(h.pos.x, h.pos.z) : null; f ? this.move(f[0], f[1], 4, dt) : this.move(this.sx - h.pos.x, this.sz - h.pos.z, 3, dt); if (this.blocked) { this.st3 = (this.st3 || 0) + dt; if (this.st3 > .7) { this.sx = null; this.st3 = 0; } } }
    }
    return [guard, grab];
  }
  remove() { this.release(); if (this.h.spr) G.scene.remove(this.h.spr); this.h.dispose(); const L = this.kind === 'ped' ? G.peds : G.cops, i = L.indexOf(this); if (i >= 0) L.splice(i, 1); this.gone = true; }
}
export const inView = (x, z, m = 0) => { const c = G.camera, dx = x - c.position.x, dz = z - c.position.z, l = hyp(dx, dz); return l < 95 + m && (dx * G.cf.x + dz * G.cf.z) / l > .5; };
export const crowd = () => { const h = G.hour, f = h < 5 ? .3 : h < 7 ? .55 : h < 21 ? 1 : h < 23.5 ? .75 : .5; return Math.round([14, 20, 28][G.quality] * f * (1 - (G.rain || 0) * .45)); };
export function populate(dt) {
  const n = crowd(), P = G.player; let c = 0; for (const p of [...G.peds]) { if (p.fixed || p.keep) continue; c++; if (p.D > 100 && !p.h.spr?.visible || p.D > 150 || c > n + 3 && p.D > 45 && !inView(p.h.pos.x, p.h.pos.z)) p.remove(); }
  if (c >= n || G.noSpawn) return; const near = CELLS.filter(q => hyp(blockC(q[0]) - P.x, blockC(q[1]) - P.z) < 125), start = G.t < 1;
  if (P.z > BEACH.z0 - 60 && Math.random() < .5 && G.hour > 8 && G.hour < 20 && !(G.rain > .3)) { const q = pick(G.world.pois.filter(o => !o.busy && o.z > BEACH.z0 && Math.abs(o.x - P.x) < 80)); if (q && (start || !inView(q.x, q.z))) { const m = new Npc(q.x, q.z, { h: q.h }); m.poi = q; q.busy = m; m.arrive(); m.t = rnd(20, 70); return; } }
  if (!start && Math.random() < .3) { const d = pick(G.world.pois.filter(o => o.k === 'shop' && hyp(o.x - P.x, o.z - P.z) < 60 && hyp(o.x - P.x, o.z - P.z) > 9)); if (d && G.hour > 7 && G.hour < 22) { const m = new Npc(d.x, d.z, { h: d.h }); m.route(); return; } }
  if (near.length) for (let k = 0; k < 6; k++) { const [bi, bj] = pick(near), e = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]), t = rnd(-25, 25), x = blockC(bi) + (e[0] ? e[0] * RING : t), z = blockC(bj) + (e[1] ? e[1] * RING : t), l = hyp(x - P.x, z - P.z); if (l < (start ? 7 : 24) || l > 88 || (!start && inView(x, z))) continue; const q = new Npc(x, z); q.h.mesh.visible = false; if (start) q.plan(); break; }
}
void landAt; void PLACES;
