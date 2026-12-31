/* Fahndung: Zeugen, Sterne, Suchkreis und was die Polizei ueber dich weiss. */
import { G } from './state.js';
import { hyp, clamp, wrap } from './util.js';
const TH = [0, 1, 4, 8, 13, 19, 26];
export const CRIMES = { punch: [1, 'Schlägerei'], ko: [1, 'Körperverletzung'], theft: [1, 'Diebstahl'], carjack: [2, 'Autoklau'], runover: [3, 'Unfallflucht'], cop: [3, 'Angriff auf Polizei'], ram: [1, 'Gefährliches Fahren'], ramcop: [2, 'Streifenwagen gerammt'] };
export class Wanted {
  constructor() { this.reset(); }
  reset() { this.level = 0; this.heat = 0; this.x = 0; this.z = 0; this.seen = false; this.evade = 0; this.scan = 0; this.unseen = 0; this.known = { face: false, outfit: null, mask: null, car: null }; }
  get r() { return [0, 42, 55, 70, 85, 100, 115][this.level]; }
  desc() { const p = G.player; return { mask: p.mask, outfit: p.outfit, car: p.car ? p.car.sig : null }; }
  learn(d) { const k = this.known; if (d.car) k.car = d.car; else { k.outfit = d.outfit; k.mask = d.mask; if (!d.mask) k.face = true; } }
  match() { // 1 = sofort erkannt, 0.15 = unauffaellig
    const p = G.player, k = this.known; if (p.car) { if (k.car === p.car.sig) return 1; return k.face && !p.mask ? .4 : p.mask ? .3 : .16; }
    let m = .14; if (k.face && !p.mask) m = 1; if (p.mask) m = Math.max(m, k.mask === p.mask ? .9 : .3); if (k.outfit === p.outfit) m = Math.max(m, .72); return m;
  }
  crime(kind, x, z, victim) {
    const d = this.desc(), [pts] = CRIMES[kind]; let cop = false;
    for (const c of G.cops) if (c.state !== 'down' && hyp(c.h.pos.x - x, c.h.pos.z - z) < 38 && G.world.sees(c.h.pos.x, 1.6, c.h.pos.z, x, 1.2, z)) cop = true;
    if (!cop) for (const c of G.cars) if (c.o.police && c.ai && hyp(c.x - x, c.z - z) < 34 && G.world.sees(c.x, 1.4, c.z, x, 1.2, z)) cop = true;
    if (cop || kind === 'cop' || kind === 'ramcop') return this.report(kind, d, x, z);
    for (const [cx, cy, cz] of G.world.cams) if (hyp(cx - x, cz - z) < 17 && G.world.sees(cx, cy, cz, x, 1.3, z)) { G.later(1.4, () => { G.ui.toast('Eine Kamera hat dich gefilmt'); this.report(kind, d, x, z); }); return; }
    let n = 0; for (const p of G.peds) { if (n > 1 || p.fixed || ['down', 'call', 'fight'].includes(p.state)) continue; const q = p.h.pos, l = hyp(q.x - x, q.z - z); if (l > 24 || (p !== victim && !G.world.sees(q.x, 1.6, q.z, x, 1.2, z))) continue; if (p === victim && Math.random() < .35) continue; p.setCall(kind, d); n++; }
    if (n && !this.told) { this.told = true; G.ui.toast('Ein Zeuge ruft die Polizei – halte ihn auf oder verschwinde'); G.later(25, () => this.told = false); }
  }
  report(kind, d, x, z) {
    const [pts, name] = CRIMES[kind], old = this.level; if (old < 3 || !(G.t - this.gT < 6)) { this.heat = Math.min(32, this.heat + pts); this.gT = G.t; } this.learn(d); if (!old || hyp(G.player.x - x, G.player.z - z) < 60) { this.x = x; this.z = z; } let l = 0; while (l < 6 && this.heat >= TH[l + 1]) l++; this.level = Math.max(old, l); this.evade = 0; this.unseen = 0;
    if (this.level > old) { G.audio.play('star'); G.ui.stars(true); G.ui.toast(`Gesucht wegen: ${name}`, 'bad'); }
  }
  force(l) { this.heat = TH[l]; this.level = l; this.x = G.player.x; this.z = G.player.z; this.learn(this.desc()); this.evade = 0; G.ui.stars(true); }
  look() {
    const p = G.player, m = this.match(), px = p.x, pz = p.z, W = G.world, low = !p.car && p.h.a.crouch > .5, py = p.y + (low ? .7 : 1.25), nt = 1 - G.night * .25;
    const eye = (x, y, z, h, base, fov) => { const l = hyp(px - x, pz - z), R = Math.max(base * m * nt * (low ? .6 : 1), m > .5 ? 7 : 2.6); if (l > R) return false; if (l > 5 && Math.abs(wrap(Math.atan2(px - x, pz - z) - h)) > fov) return false; return W.sees(x, y, z, px, py, pz); };
    for (const c of G.cops) if (c.state !== 'down') { c.sees = eye(c.h.pos.x, c.h.pos.y + 1.65, c.h.pos.z, c.h.h + c.h.cur[10], c.state === 'chase' ? 58 : 44, c.state === 'chase' ? 1.9 : 1.15); if (c.sees) return true; }
    for (const c of G.cars) if (c.o.police && c.ai && !c.empty && eye(c.x, 1.45, c.z, c.h, 46, 1.5)) return true;
    for (const h of G.helis) if (h.lock && m > .25 && hyp(h.tx - px, h.tz - pz) < 9 && W.sees(h.x, h.y - 1, h.z, px, py, pz)) return true;
    return false;
  }
  update(dt) {
    if (!this.level) return; const p = G.player; this.scan -= dt;
    if (this.scan <= 0) { this.scan = .2; const s = !p.gone && this.look(); if (s && !this.seen) this.unseen = 0; this.seen = s; }
    if (this.seen) { this.x = p.x; this.z = p.z; this.evade = 0; this.unseen = 0; this.learn(this.desc()); if (this.heat < TH[3]) { this.heat += dt * .045; let l = 0; while (l < 6 && this.heat >= TH[l + 1]) l++; if (l > this.level) { this.level = l; G.audio.play('star'); G.ui.stars(true); G.ui.toast('Die Fahndung wird verstärkt', 'bad'); } } }
    else { this.unseen += dt; this.out = hyp(p.x - this.x, p.z - this.z) > this.r; if (this.out) { this.evade += dt; if (this.evade > 7 + this.level) { this.evade = 0; this.level--; this.heat = TH[this.level]; G.ui.stars(true); if (!this.level) { this.reset(); G.audio.play('clear'); G.ui.toast('Du bist entkommen. Die Fahndung ist vorbei.', 'good'); G.quest?.on('escape'); G.save.write(); } else G.ui.toast('Ein Stern weniger – bleib unsichtbar', 'good'); } } }
  }
}
