/* Bruno, der Strassenhund: folgt dir, sucht Pfand und warnt vor der Police. */
import * as THREE from 'three';
import { G } from './state.js';
import { Geo, ohne, damp, dampAng, hyp, rnd, clamp, noise3, wrap } from './util.js';
const FUR = new THREE.Color('#a8743f'), DARK = new THREE.Color('#4a2f1c'), WHITE = new THREE.Color('#efe4d0');
const mat = ohne(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }));
function fur(t, p) { const n = noise3(p[0] * 7 + 3, p[1] * 7, p[2] * 6); return n > .62 ? DARK : p[1] < .36 ? WHITE : FUR; }
export class Dog {
  constructor(x, z) {
    const g = this.g = new THREE.Group(), part = (f, x, y, z, par = g) => { const q = new Geo(); f(q); const m = new THREE.Mesh(q.build(), mat); m.castShadow = m.receiveShadow = true; const o = new THREE.Group(); o.position.set(x, y, z); o.add(m); par.add(o); return o; };
    this.body = part(q => { q.loft([{ p: [0, .02, -.34], a: .07, b: .09 }, { p: [0, .02, -.27], a: .115, b: .125 }, { p: [0, 0, -.1], a: .108, b: .115 }, { p: [0, -.02, .12], a: .13, b: .15 }, { p: [0, .02, .26], a: .115, b: .14 }, { p: [0, .1, .35], a: .075, b: .095 }].map(r => ({ ...r, col: (t, p) => fur(t, [p[0], p[1] + .46, p[2]]) })), { axis: 'z', seg: 20 }); q.loft([{ p: [0, .07, .29], a: .086, b: .104, col: '#ff3d8f' }, { p: [0, .1, .325], a: .083, b: .1, col: '#ff3d8f' }], { axis: 'z', seg: 18 }); q.sph(0, .0, .375, .018, .022, .01, '#ffc53d'); }, 0, .46, 0);
    this.head = part(q => { q.loft([{ p: [0, 0, -.05], a: .06, b: .07 }, { p: [0, .02, .02], a: .083, b: .085 }, { p: [0, .02, .1], a: .078, b: .076 }, { p: [0, -.01, .15], a: .048, b: .05 }, { p: [0, -.02, .23], a: .038, b: .038 }, { p: [0, -.018, .26], a: .025, b: .025 }].map((r, i) => ({ ...r, col: i > 2 ? (t, p) => p[1] < -.02 ? WHITE : FUR : FUR })), { axis: 'z', seg: 18 }); q.sph(0, .0, .262, .019, .015, .014, '#17120f'); for (const s of [-1, 1]) { q.sph(s * .047, .045, .115, .013, .014, .011, '#1a0f08'); q.sph(s * .049, .051, .124, .003, .003, .003, '#fff'); q.box(s * .05, .068, .108, .026, .008, .012, DARK); } }, 0, .16, .37, this.body);
    this.jaw = part(q => { q.loft([{ p: [0, 0, 0], a: .034, b: .014, col: WHITE }, { p: [0, 0, .1], a: .024, b: .011, col: WHITE }], { axis: 'z', seg: 10 }); q.box(0, .012, .07, .026, .006, .09, '#e0607a'); }, 0, -.045, .13, this.head);
    this.ears = [-1, 1].map(s => part(q => q.loft([{ p: [0, 0, 0], a: .034, b: .012, col: DARK }, { p: [s * .02, .05, 0], a: .028, b: .01, col: DARK }, { p: [s * .045, .06, .035], a: .008, b: .006, col: DARK }], { seg: 10 }), s * .05, .08, .02, this.head));
    this.tail = part(q => q.loft([{ p: [0, 0, 0], a: .03, b: .03, col: FUR }, { p: [0, .1, -.1], a: .026, b: .026, col: FUR }, { p: [0, .22, -.14], a: .02, b: .02, col: DARK }, { p: [0, .29, -.1], a: .006, b: .006, col: WHITE }], { seg: 10 }), 0, .08, -.32, this.body);
    this.legs = [[-1, .22], [1, .22], [-1, -.24], [1, -.24]].map(([s, z], i) => { const u = part(q => q.loft([{ p: [0, .05, 0], a: .05, b: .06, col: FUR }, { p: [0, -.08, 0], a: .04, b: .046, col: FUR }, { p: [0, -.2, 0], a: .027, b: .03, col: FUR }], { seg: 10 }), s * .085, .4, z), l = part(q => { q.loft([{ p: [0, .01, 0], a: .027, b: .03, col: FUR }, { p: [0, -.17, 0], a: .021, b: .023, col: WHITE }], { seg: 9 }); q.sph(0, -.185, .015, .03, .02, .042, WHITE); }, 0, -.2, 0, u); return [u, l, i]; });
    Object.assign(this, { x, z, y: 0, h: 0, v: 0, ph: 0, t: 0, state: 'follow', sit: 0, wag: 1, bark: 0, D: 0, sniff: 6, hint: 0 }); G.scene.add(g); G.dog = this;
  }
  tp(x, z) { this.x = x; this.z = z; this.y = G.world.ground(x, z, G.player ? G.player.y + .5 : 1); }
  woof(n = 1) { for (let i = 0; i < n; i++) G.later(i * .28, () => { G.audio.play('bark'); this.bark = .2; }); }
  call() { this.state = 'follow'; this.foe = null; this.ruhe = 6; this.sprung = 0; this.wag = 2; this.woof(); }
  /* Wer greift gerade an? Passanten, Banden und Ricos Leute immer, Police nur, wenn du dich selbst mit ihr pruegelst */
  feind() {
    const P = G.player; if (this.ruhe > 0 || P.swim) return null; let b = null, s = 15; const sauer = G.t - (P.copHit ?? -99) < 8;
    for (const L of [G.peds, G.cops]) for (const n of L) { if (n.off || n.gone || n.state === 'down' || n.fixed && !n.foe || !['fight', 'chase'].includes(n.state) || L === G.cops && !sauer) continue; const q = n.h.pos, d = hyp(q.x - P.x, q.z - P.z); if (d > s || Math.abs(q.y - this.y) > 1.3) continue; s = d; b = n; }
    return b;
  }
  /* Anlaufen, abspringen, zubeissen, kurz zurueckweichen, von vorn */
  kampf(dt) {
    const n = this.foe, q = n.h.pos, W = G.world, dx = q.x - this.x, dz = q.z - this.z, l = hyp(dx, dz) || .01; this.cd = (this.cd || 0) - dt; this.goal = null; this.sit = damp(this.sit, 0, 12, dt); this.knT = (this.knT || 0) - dt; if (this.knT < 0) { this.knT = rnd(1.1, 2.2); G.audio.play(Math.random() < .5 ? 'knurr' : 'bark', .8); this.bark = .2; }
    if (this.sprung > 0) { this.sprung -= dt; this.v = 7.5; if (l > .85) { const k = Math.min(7.5 * dt, l - .8) / l; this.x += dx * k; this.z += dz * k; } this.h = dampAng(this.h, Math.atan2(dx, dz), 18, dt); if (this.sprung <= .12 && !this.biss && l < 1.5) { this.biss = 1; G.audio.play('biss'); this.bark = .25; n.lethal = false; n.hit(G.player.up?.hund ? 18 : 15, dx / l, dz / l, Math.random() < .35); if (n.foe) n.angry = true; G.fx.dust?.(q.x, q.z, 3); this.bisse = (this.bisse || 0) + 1; if (n.state === 'down') { G.ui.pop('Bruno hat ihn erwischt!'); this.foe = null; } } if (this.sprung <= 0) { this.cd = rnd(1, 1.6); this.seite = Math.random() < .5 ? -1 : 1; } }
    else {
      const weg = this.cd > 0, a = Math.atan2(-dx, -dz) + this.seite * (weg ? .9 : 0), tx = weg ? q.x + Math.sin(a) * 2.5 : q.x, tz = weg ? q.z + Math.cos(a) * 2.5 : q.z, ex = tx - this.x, ez = tz - this.z, e = hyp(ex, ez); this.v = damp(this.v, weg ? clamp(e * 3, 0, 4.6) : 9.2, 8, dt); if (!weg && l < 2.1) { this.sprung = .36; this.biss = 0; } const k = e > .1 ? Math.min(this.v * dt, e) / e : 0; this.x += ex * k; this.z += ez * k; this.h = dampAng(this.h, weg && e < .6 || l < 2.5 ? Math.atan2(dx, dz) : Math.atan2(ex, ez), 11, dt);
    }
    const p = W.push(this.x, this.z, .24, this.y + .35, this.y + .8); if (p) { this.x += p[0]; this.z += p[1]; this.stk = (this.stk || 0) + dt; if (this.stk > 1.6) { this.stk = 0; this.ruhe = 1.5; this.foe = null; } } else this.stk = 0;
    const g = W.ground(this.x, this.z, this.y + .3, .1), u = this.sprung > 0 ? Math.sin((1 - this.sprung / .36) * Math.PI) : 0; this.y = damp(this.y, g, 14, dt); this.luft = u * .42; this.still = 0; this.anim(dt, this.v);
  }
  update(dt) {
    const P = G.player, W = G.world; if (this.cine) { this.anim(dt, this.cineV || 0); return; } const inCar = !!P.car; this.g.visible = !inCar && !P.hidden; if (inCar || P.hidden) { this.x = P.x; this.z = P.z; this.y = P.y; return; }
    const dx = P.x - this.x, dz = P.z - this.z, D = this.D = hyp(dx, dz); if (D > 45 || Math.abs(P.y - this.y) > 4) { const a = P.h.h + Math.PI; const q = W.push(P.x + Math.sin(a) * 1.6, P.z + Math.cos(a) * 1.6, .3, P.y + .3, P.y + 1); this.x = P.x + Math.sin(a) * 1.6 + (q ? q[0] : 0); this.z = P.z + Math.cos(a) * 1.6 + (q ? q[1] : 0); this.y = P.y; }
    let tx = P.x + Math.cos(P.h.h) * 1.1, tz = P.z - Math.sin(P.h.h) * 1.1, stop = 1.5, max = 8.4; this.sniff -= dt; this.ruhe = Math.max(0, (this.ruhe || 0) - dt); this.seite ||= 1; this.luft = 0;
    { const f = this.foe; if (!f || f.state === 'down' || f.gone || !['fight', 'chase'].includes(f.state) || hyp(f.h.pos.x - P.x, f.h.pos.z - P.z) > 18) { const alt = this.foe; this.foe = this.feind(); if (this.foe && !alt) { this.woof(2); this.cd = 0; if (!(G.t - this.hilf < 40)) { this.hilf = G.t; G.ui.pop('Bruno hilft dir!'); } } } if (this.foe) { this.kampf(dt); return; } }
    if (this.goal) { const b = this.goal; if (!b.on || D > 17) this.goal = null; else { tx = b.x; tz = b.z; stop = .5; max = 5; if (hyp(tx - this.x, tz - this.z) < .7) { this.sitT = 1; if (!(G.t - this.hint < 5)) { this.hint = G.t; this.woof(); G.fx.glint(b.x, b.y + .4, b.z); } } } }
    else if (this.sniff < 0) { this.sniff = rnd(6, 13); if (!P.sprinting && !G.wanted.level) this.goal = G.bottles.filter(b => b.on && hyp(b.x - P.x, b.z - P.z) < 13 && Math.abs(b.y - this.y) < .6 && W.sees(this.x, .5, this.z, b.x, .5, b.z))[0] || null; }
    if (!this.warn && G.wanted.level) { for (const c of G.cops) if (c.D < 22 && c.D > 7 && !G.wanted.seen) { this.warn = 8; this.woof(2); G.ui.pop('Bruno wittert Police'); break; } } if (this.warn) this.warn = Math.max(0, this.warn - dt);
    const ex = tx - this.x, ez = tz - this.z, l = hyp(ex, ez), want = l > stop ? clamp((l - stop) * 2.4, .6, max) : 0; this.v = damp(this.v, want, 6, dt); if (l > .15 && this.v > .2) this.h = dampAng(this.h, Math.atan2(ex, ez), 7, dt); else if (!this.goal) this.h = dampAng(this.h, Math.atan2(dx, dz), 3, dt);
    if (this.v > .1) { this.x += Math.sin(this.h) * this.v * dt; this.z += Math.cos(this.h) * this.v * dt; const q = W.push(this.x, this.z, .24, this.y + .35, this.y + .8); if (q) { this.x += q[0]; this.z += q[1]; this.stk = (this.stk || 0) + dt; if (this.stk > 1.5 && D > 6) { this.stk = 0; this.goal = null; this.x = P.x - Math.sin(P.h.h) * 1.4; this.z = P.z - Math.cos(P.h.h) * 1.4; const k = W.push(this.x, this.z, .3, P.y + .3, P.y + .8); if (k) { this.x += k[0]; this.z += k[1]; } } } else this.stk = 0; }
    this.y = damp(this.y, Math.max(P.swim ? -1.55 : -9, W.ground(this.x, this.z, this.y + .3, .1)), 14, dt); this.still = this.v < .2 ? (this.still || 0) + dt : 0; this.sit = damp(this.sit, this.still > 3 || this.sitT > 0 ? 1 : 0, 5, dt); if (this.sitT > 0) this.sitT -= dt; this.anim(dt, this.v);
  }
  anim(dt, v) {
    this.ph += dt * (4 + v * 1.75); this.t += dt; const g = this.g, t = this.t, k = clamp(v / 2, 0, 1), run = clamp((v - 4) / 3, 0, 1), s = this.sit, A = .55 * k + run * .35; g.position.set(this.x, this.y - s * .02 + (this.luft || 0), this.z); g.rotation.set(this.luft ? -.5 * Math.cos((1 - clamp(this.sprung / .36, 0, 1)) * Math.PI) : 0, this.h, 0, 'YXZ'); if (!this.luft && g.rotation.x) g.rotation.x = 0;
    this.legs.forEach(([u, l, i]) => { const p = this.ph + (run > .5 ? (i > 1 ? 2.4 : 0) + (i % 2) * .5 : (i === 0 || i === 3 ? 0 : Math.PI)); let a = Math.sin(p) * A, b = Math.max(0, Math.cos(p)) * A * 1.3; if (i > 1) { a = a * (1 - s) - 1.25 * s; b = b * (1 - s) + 2.05 * s; } u.rotation.x = a; l.rotation.x = b; if (i > 1) u.position.y = .4 - s * .17; });
    this.body.rotation.x = -s * .52 + Math.sin(this.ph * 2) * .02 * k + (run > .4 ? Math.sin(this.ph) * .08 : 0); this.body.position.y = .46 - s * .07 + Math.abs(Math.sin(this.ph)) * .025 * k; this.bark = Math.max(0, this.bark - dt); const pant = v > 3 || s > .5 ? .5 : .15; this.jaw.rotation.x = .1 + (this.bark > 0 ? .55 : Math.abs(Math.sin(t * 9)) * .28 * pant); this.head.rotation.set(s * .45 - (this.bark > 0 ? .25 : 0) + Math.sin(t * .8) * .06, Math.sin(t * .6) * .25 * (1 - k), this.tilt || 0); this.tail.rotation.set(-.1, Math.sin(t * (this.goal ? 16 : 9)) * .5, 0); this.ears.forEach((e, i) => e.rotation.x = -run * .5 + Math.sin(t * 2 + i) * .06);
  }
}
void wrap;
