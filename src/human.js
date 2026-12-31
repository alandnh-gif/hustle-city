/* Figuren: glatte Koerper aus Ringen, ein Skelett, alle Bewegungen per Code. */
import * as THREE from 'three';
import { clamp, damp, lerp, smooth, TAU } from './util.js';
import { makeBody, MORPHS } from './body.js';
import CLIPS from './clips.json';
import { figurMat, verschieden, FEIN } from './figur.js'; export { verschieden, FEIN };
/* Echte Bewegungen (CMU Motion Capture), je Zyklus abgetastet */
const CL = {}; for (const k in CLIPS) { const d = CLIPS[k].d; CL[k] = { l: CLIPS[k].l, n: d.length / 42, d: Float32Array.from(d, v => v / 1000) }; }
const mix = (t, c, u, w) => { const x = (u % 1 + 1) % 1 * c.n, i = x | 0, f = x - i, a = i % c.n * 42, b = (i + 1) % c.n * 42; for (let k = 0; k < 42; k++) t[k] += (c.d[a + k] * (1 - f) + c.d[b + k] * f) * w; };

const HIPS = 0, SPINE = 1, CHEST = 2, HEAD = 3, ARM_L = 4, FORE_L = 5, ARM_R = 6, FORE_R = 7, TH_L = 8, SH_L = 9, FT_L = 10, TH_R = 11, SH_R = 12, FT_R = 13, HA_L = 14, F1_L = 15, F2_L = 16, TU_L = 17, HA_R = 18, F1_R = 19, F2_R = 20, TU_R = 21, EY_L = 22, EY_R = 23;
/* Elternknochen; Ruhelage: Arme haengen, alle Achsen gerade. Q = Zielpunkt, zu dem der Knochen im Grundmodell zeigt */
const PAR = [-1, 0, 1, 2, 2, 4, 2, 6, 0, 8, 9, 0, 11, 12, 5, 14, 15, 14, 7, 18, 19, 18, 3, 3], TO = { 4: 5, 5: 14, 6: 7, 7: 18, 14: 15, 15: 16, 16: 22, 17: 23, 18: 19, 19: 20, 20: 24, 21: 25 }, NB = 24;
const DOWN = new THREE.Vector3(0, -1, 0), JC = new WeakMap();
function rig(J) { // Gelenke -> lokale Lage und Bindung
  if (JC.has(J)) return JC.get(J); const at = i => new THREE.Vector3(J[i * 3], J[i * 3 + 1], J[i * 3 + 2]), w = [], pos = [], inv = [];
  for (let i = 0; i < NB; i++) { const p = i < 22 ? at(i) : at(27).setX(J[81] * (i === 22 ? 1 : -1)); const q = new THREE.Quaternion(); if (TO[i]) q.setFromUnitVectors(DOWN, at(TO[i]).sub(p).normalize()); const P = PAR[i]; pos.push(P < 0 ? p.clone() : p.clone().sub(w[P].p).applyQuaternion(w[P].q.clone().invert())); w.push({ p, q }); inv.push(new THREE.Matrix4().compose(p, q, new THREE.Vector3(1, 1, 1)).invert()); }
  const L1 = pos[9].length(), L2 = pos[10].length(), r = { pos, inv, L1, L2, hip: w[0].p.y, leg: w[8].p.y, ank: w[10].p.y, k: w[0].p.y / .96 }; JC.set(J, r); return r;
}
export function humanGeo(o) { const g = makeBody(o); g.fem = !!o.fem; g.look = o; if (!o.hd) { let f = null; g.far = () => f ||= makeBody(o, 1); } return g; }

export const humanMat = new THREE.MeshStandardMaterial({ vertexColors: true, color: new THREE.Color(1.5, 1.5, 1.5), roughness: 1, metalness: 0, envMapIntensity: .75, alphaTest: .42, side: THREE.DoubleSide, alphaToCoverage: true, normalScale: new THREE.Vector2(.9, .9) });
/* Normalen-Textur: rg = Richtung, b = Rauheit */
figurMat(humanMat);

export class Human {
  constructor(geo) {
    const bones = this.bones = Array.from({ length: NB }, () => new THREE.Bone()); PAR.forEach((p, i) => { if (p >= 0) bones[p].add(bones[i]); });
    this.mesh = new THREE.SkinnedMesh(geo, humanMat); this.mesh.add(bones[0]); this.g0 = geo; this.setRig(geo.joints); this.mesh.bind(new THREE.Skeleton(bones, this.rig.inv), new THREE.Matrix4());
    this.mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 1.9); this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.rotation.order = 'YXZ';
    this.pos = this.mesh.position; this.h = 0; this.vx = 0; this.vz = 0; this.vy = 0; this.r = .32; this.tall = 1.75; this.ground = true;
    this.t = new Float32Array(66); this.cur = new Float32Array(66); this.phase = Math.random() * TAU; this.root = 0; this.lift = 0;
    this.a = { speed: 0, crouch: 0, air: 0, block: 0, punch: -1, side: 1, hit: 0, fall: 0, climb: -1, pick: 0, phone: 0, slide: 0, roll: -1, guard: 0, hands: 0, wave: 0, sit: 0, grab: 0, low: 0, lie: 0, talk: 0, dance: 0, work: 0, swim: 0, guitar: 0, wash: 0, land: 0, carry: 0 };
    this.f = { brow: 0, sad: 0, smile: 0, open: 0, lid: 0, gx: 0, gy: 0 }; this.fc = { brow: 0, sad: 0, smile: 0, open: 0, lid: 0, gx: 0, gy: 0 }; this.blinkT = 2 + Math.random() * 3; this.pose = null; this.poseK = 0; this.lx = 0;
    this.fallDir = 1;
  }
  setRig(J) { const r = this.rig = rig(J); r.pos.forEach((p, i) => this.bones[i].position.copy(p)); if (this.mesh.skeleton) this.mesh.skeleton.boneInverses = r.inv; }
  geo(g) { this.g0 = g; this.mesh.geometry = g; this.setRig(g.joints); this.mesh.updateMorphTargets(); }
  detail(D) { if (!this.g0.far) return; const f = D > (this.isFar ? 24 : 28); if (f !== !!this.isFar) { this.isFar = f; this.mesh.geometry = f ? this.g0.far() : this.g0; } }
  hold(bone, mesh) { this.held?.removeFromParent(); this.held = mesh || null; if (mesh) this.bones[bone].add(mesh); }
  face(dt) { // Mimik: Brauen, Lider, Mund, Blick
    const f = this.f, c = this.fc, b = this.bones; this.blinkT -= dt; let bl = 0; if (this.blinkT < .14) { bl = 1 - Math.abs(this.blinkT / .07 - 1); if (this.blinkT <= 0) this.blinkT = 1.6 + Math.random() * 4; }
    for (const k in c) c[k] = damp(c[k], f[k], k === 'open' ? 24 : 9, dt); const m = this.mesh.morphTargetInfluences; this.spk = damp(this.spk || 0, c.open > .15 ? 1 : 0, 8, dt);
    if (m && m.length === 3) { if (this.plap) { const T = performance.now() / 1000 + this.phase * 3, q = Math.sin(T * 13) * .5 + Math.sin(T * 7.7 + 1) * .5; c.open = damp(c.open, Math.sin(T * 1.1) > -.55 ? clamp(q * .7 + .3, 0, 1) : 0, 22, dt); } m[0] = c.open * .6; m[1] = clamp(c.smile, 0, 1) * .85; m[2] = Math.min(1, bl + c.lid); } else if (m) { const oh = this.f.oh || 0, bre = Math.sin(performance.now() / 2100 + this.phase) * .02; m[0] = c.open * .62; m[1] = clamp(c.smile, 0, 1) * .85; m[2] = clamp(c.sad, 0, 1) + clamp(-c.smile, 0, 1) * .45; m[3] = Math.min(1, bl + c.lid); m[4] = clamp(c.brow, 0, 1); m[5] = clamp(-c.brow, 0, 1) + this.spk * .12 + bre; m[6] = oh * c.open; m[7] = clamp(c.brow - .5, 0, 1) * .5; }
    for (const i of [22, 23]) b[i].rotation.set(-c.gy * .3, c.gx * .45, 0);
  }
  animate(dt) {
    const a = this.a, t = this.t, s = a.speed, ti = performance.now() / 1000 + this.phase; t.fill(0);
    const set = (b, x, y = 0, z = 0) => { t[b * 3] = x; t[b * 3 + 1] = y; t[b * 3 + 2] = z; }, add = (b, x, y = 0, z = 0) => { t[b * 3] += x; t[b * 3 + 1] += y; t[b * 3 + 2] += z; };
    let rate = 16;
    const run = smooth(2.2, 5, s), mv = clamp(s / 1.2, 0, 1), spr = smooth(5, 7.6, s);
    const wk = CL[this.gait || 'walk'], WK = smooth(.05, .9, s), JG = smooth(2.2, 3.6, s), RN = smooth(5, 6.8, s); /* Anteile Gehen, Joggen, Rennen */
    const stride = lerp(lerp(Math.max(.85, wk.l * clamp(.55 + s * .3, .6, 1.12)), CL.jog.l * clamp(s / 3.6, .8, 1.25), JG), CL.run.l * clamp(s / 6.4, .85, 1.3), RN) * (a.crouch > .5 ? .8 : 1) * this.rig.k;
    if (s > .15) this.phase = (this.phase + s * dt / stride * TAU) % TAU;
    const p = this.phase, u = p / TAU, am = clamp(.55 + s * .36, .6, 1.12), br = Math.sin(ti * 1.7) * .018, sn = Math.sin(p);
    if (WK < 1) mix(t, CL.idle, ti / 9.5, 1 - WK); if (WK * (1 - JG) > 0) mix(t, wk, u, WK * (1 - JG) * am); if (JG * (1 - RN) > 0) mix(t, CL.jog, u, JG * (1 - RN)); if (RN > 0) mix(t, CL.run, u, RN);
    { let dh = this.h - (this.hv ?? this.h); this.hv = this.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh)) / Math.max(dt, .004); this.turn = damp(this.turn || 0, clamp(dh, -5, 5), 7, dt); const ac = clamp((s - (this.sv ?? s)) / Math.max(dt, .004), -9, 9); this.sv = s; this.acc = damp(this.acc || 0, ac, 6, dt); const q = this.turn * Math.min(1, s / 4), k = a.air > .3 || a.swim > .1 ? 0 : 1; add(HIPS, this.acc * .012 * k, 0, q * .035 * k); add(SPINE, this.acc * .014 * k, this.turn * .03, q * .03 * k); add(HEAD, -this.acc * .012 * k, clamp(this.turn * .1, -.4, .4), -q * .04 * k); }
    if (s < .15 && !a.sit && !a.lie) { const g = Math.sin(ti * .37) * (1 - WK); add(HIPS, 0, 0, g * .035); add(TH_L, 0, 0, -g * .035); add(TH_R, 0, 0, -g * .035); add(SPINE, 0, 0, -g * .045); add(CHEST, 0, g * .05); }
    t[ARM_L * 3 + 2] += .05; t[ARM_R * 3 + 2] -= .05; add(CHEST, br); if (s < .15) { rate = 9; t[TH_L * 3 + 2] += .05; t[TH_R * 3 + 2] -= .05; add(HEAD, 0, Math.sin(ti * .4) * .16); } else if (this.back) { /* rueckwaerts */ }
    void run; void mv; void spr; void sn;
    if (a.crouch > .01) { const c = a.crouch; add(TH_L, -1.0 * c); add(TH_R, -1.0 * c); add(SH_L, 1.45 * c); add(SH_R, 1.45 * c); add(FT_L, -.45 * c); add(FT_R, -.45 * c); add(SPINE, .42 * c); add(CHEST, .2 * c); add(HEAD, -.5 * c); add(FORE_L, -.7 * c); add(FORE_R, -.7 * c); }
    if (a.guard > .01 || a.block > .01) { const g = Math.max(a.guard, a.block), b = a.block; const L = [-1.0 - b * .55, .2 + b * .35, .2, -2.05 - b * .2], r = [-.85 - b * .7, -.2 - b * .35, -.2, -2.1 - b * .2];
      for (const [B1, F1, v] of [[ARM_L, FORE_L, L], [ARM_R, FORE_R, r]]) { t[B1 * 3] = lerp(t[B1 * 3], v[0], g); t[B1 * 3 + 1] = lerp(t[B1 * 3 + 1], v[1], g); t[B1 * 3 + 2] = lerp(t[B1 * 3 + 2], v[2], g); t[F1 * 3] = lerp(t[F1 * 3], v[3], g); }
      add(SPINE, .1 * g + .12 * b); add(HEAD, .12 * b); add(CHEST, 0, -.25 * g); add(HEAD, 0, .25 * g); if (s < .3) { add(TH_L, -.35 * g); add(SH_L, .4 * g); add(TH_R, .15 * g); add(SH_R, .35 * g); } }
    if (a.punch >= 0) { const u = a.punch, S = a.side, ex = u < .22 ? -u / .22 * .35 : u < .45 ? lerp(-.35, 1, smooth(.22, .42, u)) : 1 - smooth(.5, 1, u), AR = S > 0 ? ARM_R : ARM_L, FR = S > 0 ? FORE_R : FORE_L, hook = a.hook ? 1 : 0; rate = 38;
      const e = Math.max(0, ex); t[AR * 3] = lerp(-.75, -1.55, e); t[AR * 3 + 1] = S * (hook ? lerp(-.9, .75, e) : lerp(-.1, .25, e)); t[AR * 3 + 2] = -S * (hook ? .5 : .12); t[FR * 3] = lerp(-2.2, hook ? -1.1 : -.05, e);
      add(CHEST, 0, S * .75 * ex); add(SPINE, .12 * e, S * .35 * ex); add(HEAD, 0, -S * .8 * ex); add(TH_L, -.3 * e); add(TH_R, .25 * e); }
    if (a.air > .01) { const c = a.air; add(TH_L, -.75 * c); add(SH_L, .9 * c); add(TH_R, -.1 * c); add(SH_R, .55 * c); add(ARM_L, -.4 * c, 0, .55 * c); add(ARM_R, -.4 * c, 0, -.55 * c); }
    if (a.climb >= 0) { const u = a.climb, r = 1 - smooth(.35, .8, u); rate = 26; set(ARM_L, lerp(-.3, -2.7, r), 0, .1); set(ARM_R, lerp(-.3, -2.7, r), 0, -.1); set(FORE_L, -.5); set(FORE_R, -.5); set(TH_L, -1.6 * smooth(.2, .6, u)); set(SH_L, 1.7 * smooth(.2, .6, u)); set(TH_R, -.4); set(SH_R, .9); set(SPINE, .35); }
    if (a.slide > .01) { const c = a.slide; rate = 20; set(TH_L, -1.45 * c); set(SH_L, .25 * c); set(TH_R, -1.1 * c); set(SH_R, 1.6 * c); set(SPINE, -.25 * c); set(CHEST, .1); set(HEAD, .35 * c); set(ARM_L, .8 * c, 0, .5); set(ARM_R, .6 * c, 0, -.5); }
    if (a.pick > .01) { const c = a.pick; add(SPINE, .75 * c); add(CHEST, .35 * c); add(TH_L, -1.1 * c); add(SH_L, 1.3 * c); add(TH_R, -.7 * c); add(SH_R, 1.2 * c); t[ARM_R * 3] = lerp(t[ARM_R * 3], -1.1, c); t[FORE_R * 3] = lerp(t[FORE_R * 3], -.2, c); add(HEAD, -.3 * c); }
    if (a.phone > .01) { const c = a.phone; t[ARM_R * 3] = lerp(t[ARM_R * 3], -.7, c); t[ARM_R * 3 + 1] = lerp(0, .3, c); t[FORE_R * 3] = lerp(t[FORE_R * 3], -2.35, c); t[ARM_R * 3 + 2] = lerp(0, -.45, c); add(HEAD, .1, 0, -.12); }
    if (a.wave > .01) { set(ARM_R, -.2, 0, -2.5 * a.wave); set(FORE_R, -.5 + Math.sin(ti * 9) * .4, 0, -.3); }
    if (a.grab > .01) { const c = a.grab; t[ARM_L * 3] = lerp(t[ARM_L * 3], -1.4, c); t[ARM_R * 3] = lerp(t[ARM_R * 3], -1.4, c); t[FORE_L * 3] = lerp(t[FORE_L * 3], -.35, c); t[FORE_R * 3] = lerp(t[FORE_R * 3], -.35, c); }
    if (a.hands > .01) { const c = a.hands; set(ARM_L, 0, 0, 2.6 * c); set(ARM_R, 0, 0, -2.6 * c); set(FORE_L, -.4); set(FORE_R, -.4); }
    if (a.hit > .01) { rate = 30; add(SPINE, -.45 * a.hit, .3 * a.side * a.hit); add(HEAD, -.4 * a.hit, .5 * a.side * a.hit); add(ARM_L, .2, 0, .6 * a.hit); add(ARM_R, .2, 0, -.6 * a.hit); }
    if (a.sit > .01) { const c = a.sit; set(TH_L, -1.55 * c, .1, 0); set(TH_R, -1.55 * c, -.1, 0); set(SH_L, 1.5 * c); set(SH_R, 1.5 * c); set(SPINE, .15); set(ARM_L, -.7, 0, .05); set(ARM_R, -.7, 0, -.05); set(FORE_L, -.9); set(FORE_R, -.9); add(HEAD, .05, Math.sin(ti * .5) * .3); }
    const arm = (s, x, y, z, e, k = 1, fy = 0) => { const A = s > 0 ? ARM_L : ARM_R, F = s > 0 ? FORE_L : FORE_R; t[A * 3] = lerp(t[A * 3], x, k); t[A * 3 + 1] = lerp(t[A * 3 + 1], y * s, k); t[A * 3 + 2] = lerp(t[A * 3 + 2], z * s, k); t[F * 3] = lerp(t[F * 3], e, k); t[F * 3 + 1] = lerp(t[F * 3 + 1], fy * s, k); };
    if (a.talk > .01) { const k = a.talk, q = Math.sin(ti * 2.1), w = Math.sin(ti * 3.3 + 1), g = clamp(Math.sin(ti * .9) * 1.6, 0, 1), g2 = clamp(Math.sin(ti * .9 + 2.4) * 1.6, 0, 1); rate = 9; arm(-1, -.55 - q * .18, .15, .12, -1.35 + w * .35, g * k, -.3); arm(1, -.5 + w * .16, .15, .12, -1.3 + q * .35, g2 * k, -.3); add(HEAD, w * .05 * k, q * .1 * k, Math.sin(ti * 1.3) * .05 * k); add(CHEST, 0, q * .07 * k); add(HIPS, 0, 0, Math.sin(ti * .7) * .03 * k); }
    if (a.dance > .01) { const b = ti * 6.2, q = Math.sin(b), w = Math.cos(b * .5), up = Math.sin(ti * .6 + this.phase) > 0; rate = 16; set(HIPS, 0, w * .25, q * .1); add(CHEST, 0, -w * .35, -q * .1); add(HEAD, Math.abs(q) * .16, w * .15); const d = .18 + Math.abs(q) * .2; set(TH_L, -d - .1, 0, .12); set(SH_L, d * 2); set(TH_R, -d - .1, 0, -.12); set(SH_R, d * 2); set(FT_L, -d); set(FT_R, -d); arm(1, up ? -2.4 + q * .3 : -.5 + q * .5, 0, .35, up ? -.7 : -1.6); arm(-1, up ? -2.4 - q * .3 : -.5 - q * .5, 0, .35, up ? -.7 : -1.6); }
    if (a.work > .01) { const q = Math.sin(ti * 2.2); rate = 10; add(SPINE, .35 + q * .2); arm(1, -.95 - q * .35, .1, .05, -.7); arm(-1, -.95 - q * .35, .1, .05, -.7); add(TH_L, -.25); add(SH_L, .5); add(TH_R, -.2); add(SH_R, .45); }
    if (a.wash > .01) { const q = ti * 7; rate = 18; add(SPINE, .22); arm(-1, -1.35 + Math.sin(q) * .3, .1 + Math.cos(q) * .35, .1, -.35, a.wash); arm(1, -.7, .2, .15, -.9, a.wash); }
    if (a.guitar > .01) { const q = Math.sin(ti * 11) * (a.strum ?? .4); rate = 24; arm(1, -.62, .2, .5, -1.55, a.guitar, -.35); arm(-1, -.32 + q * .12, .35, .22, -1.35 + q * .25, a.guitar, .65); add(HEAD, .12 + Math.sin(ti * 5) * .05, .2); add(HIPS, 0, 0, Math.sin(ti * 2.5) * .03); }
    if (a.carry > .01) { arm(1, -.6, 0, .02, -1.35, a.carry, .3); arm(-1, -.6, 0, .02, -1.35, a.carry, .3); }
    if (this.pose || this.poseK > .01) { this.poseK = damp(this.poseK, this.pose ? 1 : 0, 7, dt); const P = this.pose || this.lastPose, k = this.poseK, q = Math.sin(ti * 2.4); this.lastPose = P; rate = 9;
      if (P === 'point') { arm(-1, -1.35 + q * .04, .12, .05, -.12, k); add(CHEST, 0, .22 * k); add(HEAD, 0, -.15 * k); } else if (P === 'shrug') { arm(1, -.35, -.1, .5, -1.5, k, .9); arm(-1, -.35, -.1, .5, -1.5, k, .9); add(HEAD, 0, 0, .14 * k); add(CHEST, -.05 * k); } else if (P === 'cross') { arm(1, -.62, .75, .02, -1.75, k); arm(-1, -.72, .75, .02, -1.65, k); } else if (P === 'hips') { arm(1, .3, -.2, .75, -1.35, k, 1.2); arm(-1, .3, -.2, .75, -1.35, k, 1.2); } else if (P === 'palm') { arm(-1, -1.35, .55, .1, -2.05, k); add(HEAD, .38 * k, -.1 * k); } else if (P === 'think') { arm(-1, -.95, .5, .05, -2.15, k); arm(1, -.55, .7, .02, -1.5, k); add(HEAD, .1 * k, .15 * k, .08 * k); } else if (P === 'give') { arm(-1, -1.05, .05, .02, -.55, k); add(SPINE, .1 * k); } else if (P === 'fist') { arm(-1, -.9, .1, .1, -1.75 + q * .25, k); add(CHEST, 0, .15 * k); } else if (P === 'laugh') { arm(1, -.45, .5, .05, -1.35, k); add(CHEST, -.12 * k + Math.sin(ti * 14) * .04 * k); add(HEAD, -.25 * k + Math.sin(ti * 14) * .04 * k); } else if (P === 'jubel') { arm(1, -2.75 + Math.sin(ti * 11) * .15, 0, .3, -.3, k); arm(-1, -2.75 - Math.sin(ti * 11) * .15, 0, .3, -.3, k); add(HEAD, -.15 * k); } else if (P === 'wave') { arm(-1, -.25, 0, 2.4, -.55, k, 0); t[FORE_R * 3 + 2] = Math.sin(ti * 9) * .4 * k; } else if (P === 'bow') { add(SPINE, .4 * k); add(HEAD, .35 * k); } else if (P === 'fire') { arm(1, -.95 + q * .05, .22, .05, -.6, k); arm(-1, -.95 - q * .05, .22, .05, -.6, k); add(HEAD, .15 * k); } else if (P === 'phone') { arm(-1, -.75, .35, .1, -1.75, k); add(HEAD, .32 * k); } else if (P === 'sleep') { add(HEAD, .5 * k, .2 * k); } else if (P === 'kneel') { add(TH_L, -1.5 * k); add(SH_L, 1.55 * k); add(TH_R, -.25 * k); add(SH_R, 2 * k); add(FT_R, .5 * k); arm(-1, -1.0, .2, 0, -.5, k); add(SPINE, .25 * k); } }
    if (a.low > .5 && a.sit > .5) { set(TH_L, -1.5, .15, 0); set(TH_R, -1.35, -.1, 0); set(SH_L, .9); set(SH_R, .25); set(SPINE, -.2); set(ARM_L, .55, 0, .3); set(ARM_R, .55, 0, -.3); set(FORE_L, -.15); set(FORE_R, -.15); }
    if (a.lie > .01) { const c = a.lie; rate = 9; set(TH_L, -.55 * c); set(SH_L, 1.1 * c); set(TH_R, -.05); set(SH_R, .1); set(ARM_L, -2.6 * c, 0, .5); set(FORE_L, -1.6 * c); set(ARM_R, -.1, 0, -.35 * c); set(FORE_R, -.2); set(HEAD, -.1, .2); set(SPINE, 0); set(CHEST, br * 1.4); }
    if (a.volley > .01) { const c = a.volley, K = a.volK, u = clamp((a.volT || 0) / .3, 0, 1), w = Math.sin(u * Math.PI); if (K === 'dig') { arm(1, -.95 - w * .5, .5, -.05, -.05, c); arm(-1, -.95 - w * .5, .5, -.05, -.05, c); add(SPINE, .3 * c); } else if (K === 'set') { arm(1, -2.35 - w * .4, .1, .22, -1.1 + w * .9, c); arm(-1, -2.35 - w * .4, .1, .22, -1.1 + w * .9, c); add(HEAD, -.35 * c); } else if (K === 'hit') { rate = 26; arm(-1, lerp(-3.0, -1.0, u), .1, .25, lerp(-1.4, -.1, u), c); arm(1, -1.9 * (1 - u), .2, .2, -.4, c); add(CHEST, 0, lerp(-.4, .35, u) * c); } add(TH_L, -.42 * c); add(TH_R, -.42 * c); add(SH_L, .75 * c); add(SH_R, .75 * c); add(FT_L, -.33 * c); add(FT_R, -.33 * c); }
    if (a.swim > .01) { const c = a.swim, q = ti * (2.6 + s * 1.3), k = clamp(s, .25, 1); rate = 14; arm(1, -1.6 - Math.sin(q) * 1.35 * k, 0, .25, -.35 - Math.max(0, Math.cos(q)) * .8, c); arm(-1, -1.6 + Math.sin(q) * 1.35 * k, 0, .25, -.35 - Math.max(0, -Math.cos(q)) * .8, c); set(TH_L, Math.sin(q * 2.2) * .28 * c); set(TH_R, -Math.sin(q * 2.2) * .28 * c); set(SH_L, .3); set(SH_R, .3); set(FT_L, .6); set(FT_R, .6); set(HEAD, -.95 * c, Math.sin(q) * .25 * k); set(SPINE, .05, Math.sin(q) * .15 * k); }
    if (this.lookAt) { add(HEAD, clamp(this.lookAt[1], -.5, .5), clamp(this.lookAt[0], -.9, .9)); }
    if (a.fall > .01) { rate = 10; const c = a.fall; set(ARM_L, -.3, 0, 1.2 * c); set(ARM_R, -.9, 0, -.9 * c); set(FORE_L, -.6); set(FORE_R, -.9); set(TH_L, -.5 * c, 0, .15); set(TH_R, -.08, 0, -.2); set(SH_L, .9 * c); set(SH_R, .25); set(SPINE, 0); set(CHEST, 0); set(HEAD, 0, .5 * c); }
    if (a.roll >= 0) { rate = 25; set(SPINE, 1); set(CHEST, .6); set(HEAD, .7); set(TH_L, -2); set(TH_R, -2); set(SH_L, 2.1); set(SH_R, 2.1); set(ARM_L, -1.3); set(ARM_R, -1.3); set(FORE_L, -1.4); set(FORE_R, -1.4); }
    { const fi = clamp(Math.max(a.punch >= 0 ? 1 : 0, a.guard, a.block, a.grip || 0, this.pose === 'fist' ? 1 : 0, run * .7, a.guitar), 0, 1), pt = this.pose === 'point' ? 1 : 0; for (const [h, s] of [[HA_L, 1], [HA_R, -1]]) { const k = pt && s < 0 ? .1 : lerp(.28 + br * 2, 1.35, h === HA_R ? Math.max(fi, a.gripR || 0) : fi); t[(h + 1) * 3 + 2] = -s * k; t[(h + 2) * 3 + 2] = -s * k * 1.15; t[(h + 3) * 3 + 2] = -s * k * .35; t[(h + 3) * 3] = -.25 * k; t[h * 3] = -.05; } if (this.aim) this.aim(t, set, add); }
    const c = this.cur, e = 1 - Math.exp(-rate * dt);
    for (let i = 0; i < 66; i++) c[i] += (t[i] - c[i]) * e;
    for (let i = 0; i < 22; i++) this.bones[i].rotation.set(c[i * 3], c[i * 3 + 1], c[i * 3 + 2]);
    // Huefte so setzen, dass der tiefste Fuss den Boden beruehrt
    const R = this.rig, foot = (T, S) => (R.L1 + R.L2 - R.L1 * Math.cos(c[T * 3]) - R.L2 * Math.cos(c[T * 3] + c[S * 3])) / R.k;
    let ry = -Math.min(foot(TH_L, SH_L), foot(TH_R, SH_R)) + .004;
    if (a.land > .02) { ry -= a.land * .22; a.land = damp(a.land, 0, 9, dt); } if (this.pose === 'kneel') ry = lerp(ry, -.47, this.poseK); if (a.dance > .5) ry -= .015; if (a.sit > .5) ry = a.low > .5 ? -.82 : -.46; if (a.climb >= 0 || a.air > .5) ry = -.05; if (a.slide > .3) ry = -.68 * a.slide;
    this.root = damp(this.root, ry, a.air > .5 || a.climb >= 0 ? 12 : 28, dt); this.bones[0].position.y = (.96 + this.root) * R.k;
    const m = this.mesh; m.rotation.y = this.h;
    let rx = 0, lift = 0;
    if (a.fall > .01) { rx = -this.fallDir * Math.PI / 2 * a.fall; lift = .14 * a.fall; }
    if (a.lie > .02) { rx = -Math.PI / 2 * a.lie; lift = .16 * a.lie; } if (a.swim > .02) { this.bones[0].rotation.x = (1.28 + (a.tilt || 0)) * a.swim; this.bones[0].position.y += .2 * a.swim; }
    if (a.roll >= 0) { this.bones[0].rotation.x = a.roll * TAU; this.bones[0].position.y = R.k * lerp(.5, .55, Math.sin(a.roll * Math.PI)); }
    m.rotation.x = rx; this.lift = lift; this.face(dt);
  }
  dispose() { this.mesh.parent?.remove(this.mesh); this.mesh.skeleton.dispose(); }
}

const BODY = { m1: ['#e2b28f', '#d9a07a'], m2: ['#8a5a3a', '#6d432b'], m3: ['#e0b48c', '#cf9d72'], m4: ['#e6b795'], m5: ['#7a4c30', '#96603f'], m6: ['#d9a07a', '#c98f6b'], m7: ['#efc6a6', '#e0ad86'], dex: ['#5a3722'], ali: ['#b07a52'], f1: ['#6d432b', '#55331f'], f2: ['#e8c09a', '#d8a97e'], f3: ['#efc6a6'], f4: ['#ebc0a2'], f5: ['#b07a52', '#c1835c'], f6: ['#f0c9ab', '#e0ad86'], kaya: ['#cf9d72'], lena: ['#efc6a6'] };
const HAIRC = ['#1d1512', '#3a2417', '#5e3a1e', '#96683a', '#171717', '#2a1a12'], OLD = ['#a8a49c', '#8a8580', '#c4c0b8'];
export function randomLook(r, o0 = {}) {
  const fem = o0.fem ?? r() < .5, ids = Object.keys(BODY).filter(k => fem ? /^f|kaya|lena/.test(k) : !/^f|kaya|lena/.test(k)), body = r.pick(ids), dark = ['m2', 'm5', 'f1', 'dex'].includes(body), old = ['m4', 'f4'].includes(body), mx = r.pick(ids), o = { fem, body, mix: [mx, r.r(.05, .4)], skin: r.pick(BODY[body]), hair: old ? r.pick(OLD) : dark || ['m3', 'f2', 'kaya'].includes(body) ? r.pick(['#171210', '#1d1512']) : r.pick(HAIRC), eye: dark ? '#0a0705' : r.pick(['#3a2416', '#3a2416', '#4f6f8f', '#4a6a4a']), top: r.pick(['#8a3b34', '#3e5c76', '#d8cfc0', '#4b5d3f', '#b98a4a', '#39393f', '#6b4a6e', '#b9b4a8', '#27506b', '#7a4a2b', '#c5d0d6', '#e6e2da', '#2a2c33', '#93402f']), pants: r.pick(['#2b3a55', '#22242a', '#5a5148', '#3f4a58', '#6d6a62', '#354a63', '#1c2230']), shoes: r.pick(['#e6e2da', '#2a2a2c', '#7c3a2e', '#4d5560', '#5a4632']) };
  o.u = r.pick(fem ? [0, 0, 1, 2, 3, 7, 7] : [0, 0, 1, 1, 2, 3, 7, 6]); o.l = r.pick([0, 0, 0, 3, fem ? 0 : 1, 2]); if (o.u === 3) o.top = r.pick(['#1d1a18', '#3a2a20', '#2a2f36']); if (o.u === 6) { o.suit = true; o.top = o.pants = r.pick(['#23283a', '#2c2c30', '#4a4a52']); o.l = 3; o.shoes = '#1a1512'; } if (o.u === 0 && r() < .3) { o.leg = .46; o.l = 3; o.pants = r.pick(['#8a8068', '#3a4252', '#5f6a4a']); }
  if (r() < .14) { o.vest = r.pick(['#8a3a2a', '#27405a', '#3f4a34', '#1f2226']); o.u = 7; }
  o.hairStyle = fem ? dark ? r.pick(['afro', 'locken', 'dutt', 'zopf']) : old ? r.pick(['bob', 'dutt']) : r.pick(['lang', 'zopf', 'welle', 'bob', 'dutt', 'lang']) : dark ? r.pick(['fade', 'afro', 'glatze', 'fade']) : old ? r.pick(['halb', 'seite', 'halb']) : r.pick(['kurz', 'seite', 'tolle', 'fade', 'locken', 'kurz', 'glatze']);
  if (!fem) { const q = r(); o.beard = q < .28 ? true : q < .55 ? 'stoppel' : false; } if (r() < .1) o.shades = true; else if (r() < .14) o.glasses = true;
  if (r() < .16) { o.cap = r.pick(['#9c2f2f', '#26304a', '#d7d2c4', '#3a4a3a', '#22242a']); o.beanie = r() < .45; } if (fem && r() < .22 && o.u !== 6) o.skirt = r.pick(['#7a2f3a', '#30465e', '#a5875a', '#2b2b30']); if (r() < .14 && !o.suit) o.pack = r.pick(['#5c4633', '#2f4858', '#7d2f2f', '#23262c']);
  return o;
}
export const beachLook = r => { const o = randomLook(r); return { ...o, u: -1, vest: null, suit: false, skirt: null, cap: r() < .2 ? '#e8dcc0' : null, pack: null, beach: 1, pants: r.pick(['#c0392b', '#1f7a8c', '#e0a030', '#2b3a55', '#3f8f5a']), suit1: r.pick(['#c0392b', '#1f7a8c', '#e0a030', '#22242a', '#7a3a6a']) }; };

/* Die festen Figuren der Geschichte */
export const CAST = {
  wirt: { body: 'm3', skin: '#8a5a3a', hair: '#16100c', beard: 'stoppel', u: 1, l: 1, top: '#28a8a0', pants: '#e0d6c0', shoes: '#c8b48c' },
  joe: { hd: true, body: 'joe', skin: '#d0987a', hair: '#cfcabf', gray: 1, eye: '#4f6f8f', beard: true, u: 1, l: 1, top: '#5a4a35', pants: '#3d3a36', shoes: '#4a3526', boots: 1, cap: '#3f5a4a', beanie: true, gloves: '#3a352f' },
  mia: { hd: true, body: 'mia', fem: true, skin: '#c08a64', hair: '#5a2418', eye: '#3f6a4a', hairStyle: 'zopf', u: 0, l: 1, top: '#2f5f73', pants: '#2b3f4c', shoes: '#3a2a20', boots: 1, gloves: '#4a4a48' },
  rico: { hd: true, body: 'rico', skin: '#d9a884', hair: '#14100e', eye: '#0a0705', hairStyle: 'tolle', beard: 'stoppel', u: 3, l: 3, top: '#5a1630', pants: '#17181c', shoes: '#e6e0d4' },
  emre: { hd: true, body: 'ali', mix: ['m6', .5], skin: '#c08a64', hair: '#171210', beard: true, u: 2, l: 0, top: '#d8cfc0', vest: '#a83a30', pants: '#23262c', shoes: '#222' },
  nadja: { hd: true, body: 'nadja', fem: true, skin: '#ecc4a4', hair: '#d8cdb0', eye: '#4f6f9f', hairStyle: 'lang', u: 3, l: 0, top: '#1b1a20', pants: '#1c1d22', shoes: '#2a2230', boots: 1 },
  dex: { hd: true, body: 'dex', skin: '#5a3722', hair: '#171717', eye: '#0a0705', hairStyle: 'iro', hair2: '#28c8bc', beard: 'stoppel', u: 1, l: 2, top: '#1f2a33', pants: '#22252c', shoes: '#ff3d8f' },
  ali: { hd: true, body: 'ali', skin: '#b07a52', hair: '#4a4642', gray: 1, beard: true, u: 0, l: 1, top: '#d8b040', pants: '#2b3346', shoes: '#222', cap: '#2b2f33' },
  lena: { hd: true, body: 'lena', fem: true, skin: '#f0c9ab', hair: '#8f5f30', eye: '#4a7a9a', hairStyle: 'welle', u: 7, l: 0, top: '#1f8fa8', pants: '#c8ccce', shoes: '#e8e4da' },
  brandt: { hd: true, body: 'brandt', fem: true, skin: '#eec4a6', hair: '#6a5a48', eye: '#4f6f8f', hairStyle: 'bob', u: 6, suit: true, l: 3, top: '#3a3f4a', pants: '#23262e', shoes: '#1a1512' },
  viktor: { hd: true, body: 'viktor', skin: '#e2b494', hair: '#a8a49c', gray: 1, eye: '#4f6f8f', hairStyle: 'seite', beard: 'stoppel', u: 6, suit: true, l: 3, top: '#17191f', pants: '#17191f', shoes: '#120e0b' },
  kaya: { hd: true, body: 'kaya', fem: true, skin: '#cf9d72', hair: '#15100e', eye: '#0a0705', hairStyle: 'dutt', u: 3, l: 1, top: '#2a3a30', pants: '#23262c', shoes: '#1a1a1c', boots: 1 },
};
