/* Fahndung: Zeugen, Sterne, Suchkreis und was die Police ueber dich weiss. */
import { drin } from './biegen.js';
import { siehtKamera, melden } from './insel.js';
import { G } from './state.js';
import { hyp, clamp, wrap } from './util.js';
import { PLACES } from './world.js';
const TH = [0, 1, 4, 8, 13, 19, 26];
export const CRIMES = { punch: [1, 'Schlägerei'], ko: [1, 'Körperverletzung'], theft: [1, 'Diebstahl'], carjack: [2, 'Autoklau'], runover: [3, 'Unfallflucht'], cop: [3, 'Angriff auf Police'], ram: [1, 'Gefährliches Fahren'], ramcop: [2, 'Streifenwagen gerammt'], shoot: [3, 'Schüsse'], kill: [5, 'Tötung'], robbery: [6, 'Überfall'], vandal: [1, 'Sachbeschädigung'] };
export class Wanted {
  constructor() { this.reset(); }
  reset() { this.level = 0; this.heat = 0; this.x = 0; this.z = 0; this.seen = false; this.evade = 0; this.scan = 0; this.unseen = 0; this.known = { face: false, outfit: null, mask: null, car: null }; this.stare = 0; }
  get r() { return [0, 42, 55, 70, 85, 100, 115][this.level]; }
  desc() { const p = G.player; return { mask: p.mask, outfit: p.outfit, car: p.car ? p.car.sig : null }; }
  learn(d) { const k = this.known; if (d.car) k.car = d.car; else { k.outfit = d.outfit; k.mask = d.mask; if (!d.mask) k.face = G.player.face; } }
  /* Fahndungsfoto: Nach der Flucht merkt sich die Police dein Aussehen noch eine Weile */
  remember() { const k = this.known; if (k.face || k.car) this.photo = { face: k.face, outfit: k.outfit, car: k.car, t: 300 }; }
  forget() { this.photo = null; }
  risk() { const p = G.player, q = this.photo; if (!q || this.level) return 0; if (p.car) return q.car === p.car.sig ? 1 : 0; if (p.mask) return 0; if (q.face === p.face) return q.outfit === p.outfit ? 1 : .55; return 0; }
  match() { // 1 = sofort erkannt, 0.15 = unauffaellig
    const p = G.player, k = this.known; if (p.car) { if (k.car === p.car.sig) return 1; return k.face === p.face && !p.mask ? .4 : p.mask ? .3 : .16; }
    let m = .14; if (k.face === p.face && !p.mask) m = 1; if (p.mask) m = Math.max(m, k.mask === p.mask ? .9 : .3); if (k.outfit === p.outfit) m = Math.max(m, .72); return p.alley ? m * .62 : m;
  }
  crime(kind, x, z, victim) {
    if (victim?.foe || victim?.wasFoe || G.quest.quiet && ['shoot', 'fight', 'punch', 'gun'].includes(kind)) return;
    const d = this.desc(), [pts] = CRIMES[kind]; let cop = false;
    for (const c of G.cops) if (c.state !== 'down' && hyp(c.h.pos.x - x, c.h.pos.z - z) < 38 && G.world.sees(c.h.pos.x, 1.6, c.h.pos.z, x, 1.2, z)) cop = true;
    if (!cop) for (const c of G.cars) if (c.o.police && c.ai && hyp(c.x - x, c.z - z) < 34 && G.world.sees(c.x, 1.4, c.z, x, 1.2, z)) cop = true;
    if (kind === 'vandal') { if (cop && !this.level) this.report(kind, d, x, z); return; }
    if (cop || kind === 'cop' || kind === 'ramcop') return this.report(kind, d, x, z);
    if (z > 600) { const k = siehtKamera(x, z); if (k) return melden(k, kind, x, z); }
    for (const [cx, cy, cz] of G.world.cams) if (hyp(cx - x, cz - z) < 17 && G.world.sees(cx, cy, cz, x, 1.3, z)) { G.later(1.4, () => { G.ui.toast('Eine Kamera hat dich gefilmt'); this.report(kind, d, x, z); }); return; }
    let n = 0; for (const p of G.peds) { if (n > 1 || p.fixed || ['down', 'call', 'fight'].includes(p.state)) continue; const q = p.h.pos, l = hyp(q.x - x, q.z - z); if (l > 24 || (p !== victim && !G.world.sees(q.x, 1.6, q.z, x, 1.2, z))) continue; if (p === victim && Math.random() < .35) continue; p.setCall(kind, d); n++; }
    if (n && !this.told) { this.told = true; G.ui.toast('Ein Zeuge ruft die Police – halte ihn auf oder verschwinde'); G.later(25, () => this.told = false); }
  }
  report(kind, d, x, z) {
    const [pts, name] = CRIMES[kind], old = this.level; if (old < 3 || !(G.t - this.gT < 6)) { this.heat = Math.min(32, this.heat + pts); this.gT = G.t; } this.learn(d); if (!old || hyp(G.player.x - x, G.player.z - z) < 60) { this.x = x; this.z = z; } let l = 0; while (l < 6 && this.heat >= TH[l + 1]) l++; this.level = Math.max(old, l); this.evade = 0; this.unseen = 0;
    if (this.level > old) { G.audio.play('star'); G.ui.stars(true); G.ui.toast(`Gesucht wegen: ${name}`, 'bad'); }
  }
  force(l) { this.heat = TH[l]; this.level = l; this.x = G.player.x; this.z = G.player.z; this.learn(this.desc()); this.evade = 0; G.ui.stars(true); }
  look() {
    const Z = G.room; if (G.player.hidden && !G.player.spotted) return false; const p = G.player, m = this.match(), px = p.x, pz = p.z, W = G.world, low = !p.car && p.h.a.crouch > .5, py = p.y + (low ? .7 : 1.25), nt = 1 - G.night * .25;
    const eye = (x, y, z, h, base, fov) => { const l = hyp(px - x, pz - z), R = Math.max(base * m * nt * (low ? .6 : 1), m > .5 ? 7 : 2.6); if (l > R) return false; if (l > 5 && Math.abs(wrap(Math.atan2(px - x, pz - z) - h)) > fov) return false; return W.sees(x, y, z, px, py, pz); };
    for (const c of G.cops) if (c.state !== 'down') { /* im Haus sieht dich nur, wer mit drin ist */ if (Z && !Z.innen(c.h.pos.x, c.h.pos.y + .3, c.h.pos.z, .4)) { c.sees = false; continue; } c.sees = eye(c.h.pos.x, c.h.pos.y + 1.65, c.h.pos.z, c.h.h + c.h.cur[10], c.state === 'chase' ? 58 : 44, c.state === 'chase' ? 1.9 : 1.15); if (c.sees) return true; } if (Z) return false;
    for (const c of G.cars) if (c.o.police && c.ai && !c.empty && eye(c.x, 1.45, c.z, c.h, 46, 1.5)) return true;
    for (const h of G.helis) if (h.lock && !p.roof && m > .25 && hyp(h.tx - px, h.tz - pz) < 9 && W.sees(h.x, h.y - 1, h.z, px, py, pz)) return true;
    return false;
  }
  /* Zeugen befragen: der Zeuge verraet, wo er dich zuletzt gesehen hat */
  ask(n, cop) { const m = n.saw; n.saw = null; if (!m || G.t - m.t > 40 || Math.random() > m.q) { void cop; G.ui.say(['Zeuge: Hab nichts gesehen.', 'Zeugin: Keine Ahnung, wirklich.', 'Zeuge: Wen? Nö.'][Math.floor(Math.random() * 3)]); return; } this.x = m.x; this.z = m.z; this.unseen = Math.min(this.unseen, 4); this.evade = 0; G.ui.say(['Zeugin: Da lang ist er gerannt!', 'Zeuge: Ja, den hab ich gesehen! Dort drüben!'][Math.floor(Math.random() * 2)]); G.ui.toast('Ein Zeuge hat dich verraten. Der Suchkreis wandert.', 'bad'); }
  cover(dt) { // Gasse, Parkhaus, Dach
    this.cT = (this.cT || 0) - dt; if (this.cT > 0) return; this.cT = .4; const p = G.player, W = G.world, y = p.y + 1.5, ry = (dx, dz) => W.ray(p.x, y, p.z, dx, 0, dz, 6, true), b = PLACES.parkhaus.box; p.roof = W.ray(p.x, y, p.z, 0, 1, 0, 30, true) < 29.5; const a = ry(1, 0), c = ry(-1, 0), d = ry(0, 1), e = ry(0, -1), wall = Math.min(a + c, d + e) < 9.5; p.alley = !p.car && (wall || p.roof) && W.floor(p.x, p.z) > 0 ? 1 : 0; p.park = drin(b, p.x, p.z); }
  update(dt) {
    this.cover(dt); const p = G.player; if (this.level) for (const n of G.peds) if (!n.fixed && n.D < 20 && !p.hidden && ['walk', 'idle'].includes(n.state) && (n.sawT = (n.sawT || 0) - dt) < 0) { n.sawT = 1; if (G.world.sees(n.h.pos.x, 1.6, n.h.pos.z, p.x, p.y + 1.2, p.z)) n.saw = { x: p.x, z: p.z, t: G.t, q: p.car ? .55 : this.known.face === p.face && !p.mask ? .8 : p.mask ? .35 : .45 }; }
    if (this.photo && !this.level) { this.photo.t -= dt; if (this.photo.t < 0) { this.photo = null; G.ui.toast('Die Police hat dein Gesicht vergessen', 'good'); } this.scan -= dt; if (this.scan < 0 && !p.hidden && !p.gone && !G.cine.on) { this.scan = .25; const r = this.risk(); let hit = false; if (r) { for (const c of G.cops) if (c.state !== 'down' && c.D < 15 * r && Math.abs(wrap(Math.atan2(p.x - c.h.pos.x, p.z - c.h.pos.z) - c.h.h)) < 1.1 && G.world.sees(c.h.pos.x, 1.65, c.h.pos.z, p.x, p.y + 1.3, p.z)) { hit = true; G.fx.mark(c.h, '?'); c.starer = 1; } for (const c of G.cars) if (c.o.police && c.ai && hyp(c.x - p.x, c.z - p.z) < 13 * r && G.world.sees(c.x, 1.4, c.z, p.x, p.y + 1.2, p.z)) hit = true; } if (hit) { if (!this.stare) G.ui.toast('Ein Police-Beamter mustert dich. Dreh dich weg oder tarn dich!', 'bad'); this.stare += .25; if (this.stare > 2) { const f = this.photo; this.force(1); this.photo = f; G.ui.toast('Erkannt! Dein Fahndungsfoto hängt noch aus.', 'bad'); } } else this.stare = Math.max(0, this.stare - .12); } }
    if (!this.level) return; if (p.hidden && p.spotted && G.cops.some(c => c.state !== 'down' && hyp(c.h.pos.x - p.x, c.h.pos.z - p.z) < 2.8)) { this.pull = (this.pull || 0) + dt; if (this.pull > 1) { this.pull = 0; p.unhide(); p.shockT = .8; G.audio.play('hit'); G.ui.toast('Die Police hat dich rausgezogen!', 'bad'); } } this.scan -= dt;
    if (this.scan <= 0) { this.scan = .2; const s = !p.gone && this.look(); if (s && !this.seen) this.unseen = 0; this.seen = s; }
    { /* durch die Tuer verfolgt: wer dich hineinlaufen sieht, kommt nach. Ohne Sicht geben sie nach einer halben Minute auf */ const Z = G.room; if (Z !== this.rz) { const gesehen = this.seen || this.unseen < 2.5; this.rz = Z; this.rj = Z && gesehen && !(Z.id === 'bank' && G.bank?.an) ? { R: Z, t: 0 } : null; if (this.rj) { this.evade = 0; G.ui.toast('Die Police kommt dir nach!', 'bad'); } } if (this.rj) { this.rj.t = this.seen ? 0 : this.rj.t + dt; if (this.rj.t > 30) this.rj = null; } }
    if (this.seen) { this.x = p.x; this.z = p.z; this.evade = 0; this.unseen = 0; this.learn(this.desc()); if (this.heat < TH[3]) { this.heat += dt * .045; let l = 0; while (l < 6 && this.heat >= TH[l + 1]) l++; if (l > this.level) { this.level = l; G.audio.play('star'); G.ui.stars(true); G.ui.toast('Die Fahndung wird verstärkt', 'bad'); } } }
    else { this.unseen += dt; const hid = p.hidden && !p.spotted || !!G.room && !this.rj && !G.bank?.heiss(); if (p.hidden && this.unseen > 6) p.spotted = false; this.out = hid || !this.rj && hyp(p.x - this.x, p.z - this.z) > this.r; if (this.out) { this.evade += dt * (p.park ? 1.7 : hid ? .8 : p.alley ? 1.35 : 1); if (this.evade > 7 + this.level) { this.evade = 0; this.hoch = Math.max(this.hoch || 0, this.level); this.level--; this.heat = TH[this.level]; G.ui.stars(true); if (!this.level) { G.stats.flucht = (G.stats.flucht || 0) + 1; G.meldung?.('flucht', { l: this.hoch }); if (this.hoch >= 4) G.stats.flucht4 = (G.stats.flucht4 || 0) + 1; this.hoch = 0; this.remember(); this.reset(); G.audio.play('clear'); G.ui.toast(this.photo ? 'Entkommen! Aber dein Fahndungsfoto hängt noch aus. Tarn dich.' : 'Du bist entkommen. Die Fahndung ist vorbei.', 'good'); G.quest?.on('escape'); G.save.write(); } else G.ui.toast('Ein Stern weniger – bleib unsichtbar', 'good'); } } }
  }
}
