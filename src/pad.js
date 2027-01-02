/* Controller: Xbox, PlayStation und andere ueber die Gamepad-Schnittstelle des Browsers. Funktioniert am PC und am iPad */
import { G } from './state.js';
import { padIn, padMaus, wheelVec } from './input.js';
import { opt } from './opt.js';
import { clamp, hyp } from './util.js';
const $ = i => document.getElementById(i), FUSS = { 0: 'Space', 1: 'KeyC', 2: 'M0', 3: 'KeyE', 5: 'KeyQ', 6: 'M2', 7: 'M0', 10: 'ShiftLeft', 13: 'KeyV', 15: 'wpn' }, AUTO = { 0: 'Space', 1: 'KeyH', 2: 'ShiftLeft', 3: 'KeyE', 5: 'KeyN', 15: 'KeyN', 14: 'NZurueck', 13: 'KeyV' }, FOTO = { 6: 'KeyC', 7: 'Space', 10: 'ShiftLeft' };
export const PADHILFE = [['Linker Stick', 'Laufen und lenken'], ['Rechter Stick', 'Kamera'], ['A / ✕', 'Springen, im Auto Handbremse'], ['B / ○', 'Ducken, im Auto Hupe'], ['X / □', 'Schlagen, im Auto Nitro'], ['Y / △', 'Einsteigen, Reden, Aufheben'], ['RT / R2', 'Schlagen und Schießen, im Auto Gas'], ['LT / L2', 'Blocken und Zielen, im Auto Bremse'], ['LB / L1 halten', 'Auswahlrad'], ['RB / R1', 'Ausweichen, im Auto nächster Sender'], ['Linken Stick drücken', 'Sprinten'], ['Steuerkreuz', 'Hoch: Handy · Links: Bruno · Rechts: Waffe · Runter: Maske'], ['View / Create', 'Karte'], ['Menu / Options', 'Pause']];
export class Pad {
  constructor() { this.da = false; this.alt = []; this.an = {}; this.rep = 0; addEventListener('gamepaddisconnected', () => { if (this.da) { this.da = false; this.los(); document.body.classList.remove('pad'); if (G.running) { G.ui.toast('Controller getrennt'); if (!G.menu && !G.cine.on && !G.sicht && !G.player.gone) G.ui.open('pause'); } } }); }
  los() { for (const k in this.an) padIn(this.an[k], false); this.an = {}; padIn('ax', [0, 0, 0, 0]); }
  /* totes Feld in der Mitte und weiche Kurve */
  st(x, y) { const l = hyp(x, y); if (l < .16) return [0, 0]; const k = Math.min(1, (l - .16) / .8); return [x / l * k, y / l * k]; }
  rumms(s, ms = 140) { if (!opt.vib || !this.da) return; try { this.g?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: clamp(s, 0, 1), weakMagnitude: clamp(s * .7, 0, 1) })?.catch?.(() => { }); } catch { } }
  poll(dt) {
    let g = null; try { for (const q of navigator.getGamepads?.() || []) if (q && q.connected && q.buttons.length >= 10 && (!g || q.timestamp > g.timestamp)) g = q; } catch { } if (!g) return; this.g = g; const B = g.buttons.map(b => b.pressed || b.value > .35), A = g.axes, neu = i => B[i] && !this.alt[i], L = this.st(A[0] || 0, A[1] || 0), R = this.st(A[2] || 0, A[3] || 0);
    if (!this.da) { if (!B.some(Boolean) && !L[0] && !L[1]) return; this.da = true; document.body.classList.add('pad'); if (G.running) G.ui.toast('Controller verbunden. Alle Tasten findest du in der Pause', 'good'); }
    const menu = !G.running ? $('news')?.hidden === false ? $('news') : $('boot') : $('fotoB').classList.contains('on') ? $('fotoB') : G.menu ? $('menu') : G.sicht && (this.leiste || G.sicht.menue) ? G.sicht.el : null, cine = G.running && G.cine.on, wahl = cine && G.cine.wait, rad = G.running && G.ui.wh;
    if (menu || wahl) { if (Object.keys(this.an).length) this.los(); this.menue(wahl ? $('cch') : menu, B, neu, L, R, dt); }
    else if (cine) { this.los(); if (neu(0)) G.cine.next(); if (neu(1) || neu(9)) G.cine.skip(); }
    else if (G.running) {
      this.fok?.classList.remove('pf'); this.fok = null;
      if (G.player.music) { for (const [i, c] of [[14, 'KeyD'], [13, 'KeyF'], [3, 'KeyJ'], [1, 'KeyK'], [12, 'KeyF'], [15, 'KeyJ'], [2, 'KeyD'], [0, 'KeyF']]) if (neu(i)) dispatchEvent(new KeyboardEvent('keydown', { code: c })); if (neu(9)) G.ui.esc(); this.alt = B; return; }
      const M = G.sicht ? FOTO : G.player.car ? AUTO : FUSS; if (!rad) for (const i in M) { if (neu(i)) { this.an[i] = M[i]; padIn(M[i], true); } } for (const i in this.an) if (!B[i]) { padIn(this.an[i], false); delete this.an[i]; }
      if (G.sicht) { if (neu(0)) G.sicht.klick(); if (neu(1)) G.sicht.zu(); if (neu(2) || neu(3) || neu(12)) this.leiste = true; } else {
        if (neu(4)) { if (G.ui.wh && G.ui.hundAuf) G.ui.radZurueck(); else { G.ui.wheel(true); this.lb = 1; } } if (this.lb && !B[4]) { this.lb = 0; if (G.ui.wh && !G.ui.whFest) G.ui.wheelUp(); } if (rad) { const V = hyp(...R) > .3 ? R : L; if (hyp(...V) > .3) { wheelVec.x = V[0] * 120; wheelVec.y = V[1] * 120; } if (neu(0) && G.ui.whFest) G.ui.wheelUp(); if (neu(1)) G.ui.hundAuf ? G.ui.radZurueck() : G.ui.wheel(false); }
        if (neu(9)) G.ui.esc(); if (neu(8)) G.ui.toggleMap(); if (neu(12)) G.ui.phone(); if (neu(14) && !G.player.car) G.ui.hundRad(); }
      const c = G.player.car; padIn('ax', rad ? [0, 0, 0, 0] : [L[0], -L[1], c ? g.buttons[7]?.value || 0 : 0, c ? g.buttons[6]?.value || 0 : 0]); if (!rad) { const k = opt.pad * dt * 620, f = v => v * (.45 + .55 * Math.abs(v)); padMaus(f(R[0]) * k * 1.25, f(R[1]) * k * (opt.inv ? -1 : 1)); }
    }
    if (G.running) { const s = G.shake || 0; if (s > .3 && s > (this.sh || 0) + .1) this.rumms(s); this.sh = s; } this.alt = B;
  }
  /* Menues: mit Stick oder Steuerkreuz von Knopf zu Knopf springen */
  menue(box, B, neu, L, R, dt) {
    const E = [...box.querySelectorAll('button:not([disabled]),input')].filter(e => e.offsetParent || e.getClientRects().length), dx = (B[15] ? 1 : 0) - (B[14] ? 1 : 0) || (Math.abs(L[0]) > .5 ? Math.sign(L[0]) : 0), dy = (B[13] ? 1 : 0) - (B[12] ? 1 : 0) || (Math.abs(L[1]) > .5 ? Math.sign(L[1]) : 0); if (!E.length) return; if (!this.fok || !E.includes(this.fok)) { const k = this.fk, z = k && E.find(e => (e.dataset.a || e.dataset.f) === k[0] && e.dataset.v === k[1]); this.fok = z || E.find(e => e.closest('.body,#cch,.wahl,#slots,#fotoB')) || E[0]; this.mark(); }
    this.rep -= dt; if (!dx && !dy) this.rep = 0; else if (this.rep <= 0) { this.rep = this.hielt ? .11 : .34; this.hielt = 1; const f = this.fok; if (dx && f.type === 'range') { f.value = +f.value + dx * (+f.max - +f.min) / 20; f.dispatchEvent(new Event('input', { bubbles: true })); } else { const r = f.getBoundingClientRect(), X = r.left + r.width / 2, Y = r.top + r.height / 2; let b = null, bd = 1e9; for (const e of E) { if (e === f) continue; const q = e.getBoundingClientRect(), x = q.left + q.width / 2 - X, y = q.top + q.height / 2 - Y, v = dy ? y * dy : x * dx, s = dy ? Math.max(0, Math.abs(x) - (q.width + r.width) / 2) : Math.max(0, Math.abs(y) - (q.height + r.height) / 2); if (v < 4 || s > v * 1.6) continue; const d = v + s * 3 + (dy ? Math.abs(x) * .12 : 0); if (d < bd) { bd = d; b = e; } } if (b) { this.fok = b; this.mark(); G.audio.play('ui', .5); } } } if (!dx && !dy) this.hielt = 0;
    if (box.id === 'news') { const y = Math.abs(R[1]) > .1 ? R[1] : dy; if (y) $('news-liste').scrollTop += y * dt * 900; if (neu(1)) { $('news-zu').click(); return; } }
    const s = box.querySelector('.body'); if (s && Math.abs(R[1]) > .1) s.scrollTop += R[1] * dt * 900; if (neu(0)) { const f = this.fok; this.fk = [f.dataset.a || f.dataset.f, f.dataset.v]; if (f.tagName === 'BUTTON') f.click(); } else if (neu(1) || neu(9)) { if (box.id === 'fotoB') box.querySelector('[data-b=zu]').click(); else if (G.sicht?.menue) G.sicht.zu(); else if (this.leiste) { this.leiste = false; } else if (box.id === 'menu') { const z = neu(1) && box.querySelector('header [data-a=to],[data-a=tuzu]'); z ? z.click() : G.ui.esc(); } } else if (neu(8) && G.menu === 'map') G.ui.toggleMap();
  }
  mark() { for (const e of document.querySelectorAll('.pf')) e.classList.remove('pf'); const f = this.fok; f.classList.add('pf'); f.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); }
}
