/* Figuren: glatte Koerper aus Ringen, ein Skelett, alle Bewegungen per Code. */
import * as THREE from 'three';
import { Geo, clamp, damp, lerp, smooth, TAU } from './util.js';

const HIPS = 0, SPINE = 1, CHEST = 2, HEAD = 3, ARM_L = 4, FORE_L = 5, ARM_R = 6, FORE_R = 7, TH_L = 8, SH_L = 9, FT_L = 10, TH_R = 11, SH_R = 12, FT_R = 13;
const BONES = [[-1, 0, .96, 0], [0, 0, 1.08, 0], [1, 0, 1.26, 0], [2, 0, 1.51, 0],
  [2, .2, 1.42, 0], [4, .225, 1.14, 0], [2, -.2, 1.42, 0], [6, -.225, 1.14, 0],
  [0, .098, .92, 0], [8, .102, .5, 0], [9, .102, .09, 0], [0, -.098, .92, 0], [11, -.102, .5, 0], [12, -.102, .09, 0]];

export function humanGeo(o) {
  const g = new Geo(true), { skin = '#c98f6b', top = '#555', pants = '#2b3346', shoes = '#ddd', hair = '#2a1c14', fat = 1, sleeve = true, hairStyle = 'kurz', accent, vest, mask, hood, cap, pack, beard, skirt, shades } = o;
  const f = fat, dark = new THREE.Color(top).multiplyScalar(.72), R = (y, a, b, c, w, z = 0, n = 2.3) => ({ p: [0, y, z], a: a * f, b: b * f, col: c, w, n });
  // Rumpf
  g.loft([R(.85, .13, .1, pants, HIPS), R(.9, .168, .122, pants, HIPS), R(.965, .172, .124, pants, HIPS)], { seg: 16 });
  g.loft([R(.93, .184, .134, dark, HIPS), R(.97, .186, .136, dark, HIPS), R(.97, .182, .132, top, HIPS), R(1.04, .172, .124, top, [[HIPS, .5], [SPINE, .5]]), R(1.13, .168, .12, top, SPINE), R(1.24, .184, .128, top, [[SPINE, .5], [CHEST, .5]], .004), R(1.34, .2, .135, top, CHEST, .006), R(1.41, .196, .122, top, CHEST), R(1.455, .15, .098, top, CHEST), R(1.485, .085, .074, top, CHEST)], { seg: 18 });
  if (vest) { g.loft([R(1.0, .184, .14, vest, [[HIPS, .4], [SPINE, .6]]), R(1.13, .182, .138, vest, SPINE), R(1.24, .196, .146, vest, [[SPINE, .5], [CHEST, .5]]), R(1.36, .2, .148, vest, CHEST), R(1.43, .15, .12, vest, CHEST)], { seg: 18 });
    if (o.reflect) for (const [y, w] of [[1.1, SPINE], [1.28, CHEST]]) g.loft([R(y, .195, .15, o.reflect, w), R(y + .045, .197, .151, o.reflect, w)], { seg: 18 }); }
  else { // Reissverschluss und Taschen
    g.box(0, 1.2, .128 * f, .012, .4, .012, accent || dark, CHEST);
    for (const s of [-1, 1]) g.box(s * .1 * f, 1.05, .112 * f, .075, .012, .02, dark, SPINE);
  }
  if (hood) g.loft([{ p: [0, 1.4, -.07], a: .12, b: .075, col: dark, w: CHEST }, { p: [0, 1.46, -.075], a: .135, b: .09, col: top, w: CHEST }, { p: [0, 1.52, -.075], a: .115, b: .075, col: top, w: CHEST }, { p: [0, 1.53, -.06], a: .08, b: .05, col: dark, w: CHEST }], { seg: 14 });
  if (pack) { g.loft([{ p: [0, 1.06, -.2], a: .12, b: .06, n: 4, col: pack, w: SPINE }, { p: [0, 1.12, -.21], a: .145, b: .085, n: 4, col: pack, w: CHEST }, { p: [0, 1.36, -.21], a: .14, b: .08, n: 4, col: pack, w: CHEST }, { p: [0, 1.43, -.19], a: .1, b: .05, n: 4, col: pack, w: CHEST }], { seg: 16 });
    g.cyl(0, 1.49, -.18, .065, .34, '#4f6b52', CHEST, [0, 0, Math.PI / 2], 12);
    for (const s of [-1, 1]) g.box(s * .12, 1.27, .128, .035, .3, .02, '#23262b', CHEST, [-.05, 0, 0]); }
  if (skirt) g.loft([R(.93, .18, .13, skirt, HIPS), R(.75, .22, .17, skirt, [[HIPS, .6], [TH_L, .2], [TH_R, .2]]), R(.58, .235, .19, skirt, [[HIPS, .4], [TH_L, .3], [TH_R, .3]])], { seg: 18 });
  // Hals und Kopf (leicht vergroessert)
  g.loft([R(1.45, .056, .056, skin, CHEST), R(1.5, .05, .052, skin, [[CHEST, .5], [HEAD, .5]]), R(1.57, .05, .054, skin, HEAD)], { seg: 12, cap: false });
  const k = 1.1, hy = y => 1.52 + (y - 1.52) * k, H = (y, a, b, z, c, tilt = 0, e = 0) => ({ p: [0, hy(y), z * k], a: (a + e) * k, b: (b + e) * k, col: c, w: HEAD, tilt, n: 2.2 });
  const shape = [[1.532, .03, .034, .036], [1.545, .046, .058, .024], [1.575, .06, .077, .012], [1.61, .068, .088, .006], [1.65, .072, .093, .002], [1.69, .074, .095, 0], [1.725, .067, .087, -.002], [1.75, .048, .064, -.004], [1.764, .02, .03, -.004]];
  g.loft(shape.map(s => H(s[0], s[1], s[2], s[3], skin)), { seg: 18 });
  for (const s of [-1, 1]) {
    g.sph(s * .075 * k, hy(1.645), -.004, .012, .026, .018, skin, HEAD);
    g.sph(s * .03 * k, hy(1.657), .082 * k, .0135, .0085, .009, '#f3efe8', HEAD);
    g.sph(s * .03 * k, hy(1.657), .0885 * k, .0068, .0072, .006, '#20150f', HEAD);
    g.box(s * .031 * k, hy(1.6785), .0895 * k, .031, .0065, .012, hair, HEAD, [0, s * .28, s * -.1]);
  }
  g.loft([{ p: [0, hy(1.618), .1 * k], a: .0145, b: .014, col: skin, w: HEAD }, { p: [0, hy(1.626), .102 * k], a: .014, b: .013, col: skin, w: HEAD }, { p: [0, hy(1.665), .088 * k], a: .007, b: .008, col: skin, w: HEAD }], { seg: 8 });
  g.box(0, hy(1.592), .0875 * k, .036, .006, .012, '#7c3f38', HEAD);
  if (beard) g.loft([H(1.527, .03, .034, .036, hair, 0, .005), H(1.545, .046, .058, .024, hair, 0, .005), H(1.575, .06, .077, .012, hair, 0, .004), H(1.592, .063, .081, .01, hair, -.012, .003)], { seg: 16 });
  // Haare
  if (!cap && mask !== 'sturm') {
    const T = -.045, S = (y, a, b, z, e, t) => H(y, a, b, z, hair, -t, e);
    if (hairStyle !== 'glatze') g.loft([S(1.665, .073, .094, -.012, .004, T), S(1.69, .074, .095, -.012, .011, T * .8), S(1.725, .068, .088, -.01, .015, T * .5), S(1.756, .05, .066, -.008, .016, T * .2), S(1.778, .022, .032, -.006, .012, 0)], { seg: 18 });
    if (hairStyle === 'lang') g.loft([{ p: [0, 1.38, -.09], a: .07, b: .025, col: hair, w: [[CHEST, .5], [HEAD, .5]] }, { p: [0, 1.5, -.085], a: .088, b: .04, col: hair, w: HEAD }, { p: [0, 1.68, -.05], a: .088, b: .065, col: hair, w: HEAD }, { p: [0, 1.75, -.04], a: .06, b: .05, col: hair, w: HEAD }], { seg: 12 });
    if (hairStyle === 'zopf') { g.sph(0, 1.745, -.115, .045, .045, .045, hair, HEAD); g.loft([{ p: [0, 1.5, -.15], a: .012, b: .012, col: hair, w: HEAD }, { p: [0, 1.62, -.155], a: .03, b: .028, col: hair, w: HEAD }, { p: [0, 1.74, -.125], a: .025, b: .025, col: hair, w: HEAD }], { seg: 8 }); }
    if (hairStyle === 'locken') for (let i = 0; i < 15; i++) { const a = i / 15 * TAU * 2.6, y = 1.7 + (i / 15) * .09; g.sph(Math.cos(a) * .075 * (1 - i / 26), hy(y), Math.sin(a) * .08 * (1 - i / 26) - .02, .036, .032, .036, hair, HEAD); }
  }
  if (cap) { g.loft([H(1.688, .075, .096, -.004, cap, .006, .009), H(1.725, .072, .09, -.004, cap, 0, .012), H(1.765, .052, .068, -.004, cap, 0, .01), H(1.782, .02, .03, -.004, cap)], { seg: 18 });
    if (!o.beanie) g.loft([{ p: [0, hy(1.692), .15 * k], a: .055, b: .04, col: o.brim || cap, w: HEAD, tilt: -.012 }, { p: [0, hy(1.7), .148 * k], a: .053, b: .038, col: o.brim || cap, w: HEAD, tilt: -.012 }], { seg: 14 });
    if (o.badge) g.box(0, hy(1.73), .095 * k, .03, .026, .01, o.badge, HEAD, [-.25, 0, 0]); }
  if (o.helmet) { g.loft([H(1.63, .075, .096, -.012, o.helmet, .03, .016), H(1.69, .076, .097, -.006, o.helmet, .012, .022), H(1.74, .064, .083, -.006, o.helmet, 0, .025), H(1.785, .025, .035, -.006, o.helmet, 0, .012)], { seg: 18 }); g.box(0, hy(1.66), .1 * k, .125, .045, .02, '#1c2834', HEAD); }
  // Tarnung
  if (mask === 'tuch') g.loft([H(1.515, .034, .042, .03, '#8f2f2c', .012, .012), H(1.55, .05, .062, .022, '#b23a35', 0, .011), H(1.59, .064, .082, .012, '#c4463f', 0, .01), H(1.632, .071, .092, .006, '#b23a35', 0, .011)], { seg: 18 });
  if (mask === 'sturm') { const c = '#17191d'; g.loft([H(1.52, .04, .046, .026, c, 0, .012), H(1.555, .055, .07, .018, c, 0, .009), H(1.61, .068, .088, .006, c, 0, .009), H(1.638, .072, .093, .003, c, 0, .008)], { seg: 18 }); g.loft([H(1.674, .074, .095, 0, c, 0, .008), H(1.72, .069, .09, 0, c, 0, .01), H(1.755, .048, .064, 0, c, 0, .01), H(1.776, .02, .03, 0, c)], { seg: 18 }); g.box(0, hy(1.655), -.055, .15, .05, .1, c, HEAD); }
  if (mask === 'brille' || shades) { for (const s of [-1, 1]) { g.box(s * .032 * k, hy(1.655), .095 * k, .05, .033, .014, '#0d1014', HEAD, [0, s * .16, 0]); g.box(s * .073 * k, hy(1.66), .04 * k, .006, .008, .11, '#0d1014', HEAD); } g.box(0, hy(1.66), .1 * k, .02, .008, .01, '#0d1014', HEAD); }
  // Arme
  for (const [s, A, F] of [[1, ARM_L, FORE_L], [-1, ARM_R, FORE_R]]) {
    const r = (y, a, c, w, x = 0) => ({ p: [s * (.205 + x) * (1 + (f - 1) * .8), y, 0], a, b: a * 1.05, col: c, w }), fc = sleeve ? top : skin, t = sleeve ? 1.12 : .92;
    g.loft([r(1.455, .03, top, [[CHEST, .4], [A, .6]], -.02), r(1.435, .06, top, [[CHEST, .2], [A, .8]], -.008), r(1.38, .068, top, A), r(1.28, .06, top, A, .008), ...(sleeve ? [] : [r(1.27, .062, top, A, .008), r(1.27, .047, skin, A, .008)]), r(1.19, .049 * t, fc, A, .015), r(1.14, .047 * t, fc, [[A, .5], [F, .5]], .02), r(1.09, .046 * t, fc, F, .02), r(.98, .039 * t, fc, F, .023), r(.915, .036 * t, sleeve ? dark : skin, F, .023), r(.905, .031 * t, sleeve ? dark : skin, F, .023)], { seg: 12 });
    const hc = o.gloves || skin, h = (y, a, b, z = .004) => ({ p: [s * .228, y, z], a, b, col: hc, w: F, n: 2.6 });
    g.loft([h(.925, .024, .028, 0), h(.89, .023, .04), h(.85, .025, .045, .006), h(.82, .023, .042, .012), h(.79, .017, .034, .02)], { seg: 10 });
    g.loft([{ p: [s * .215, .82, .055], a: .01, b: .012, col: hc, w: F }, { p: [s * .22, .875, .036], a: .013, b: .015, col: hc, w: F }], { seg: 7 });
  }
  // Beine und Schuhe
  for (const [s, T, S, F] of [[1, TH_L, SH_L, FT_L], [-1, TH_R, SH_R, FT_R]]) {
    const lc = skirt ? skin : pants, q = skirt ? .82 : 1, r = (y, a, w, x = 0, z = 0, c = lc) => ({ p: [s * (.092 + x), y, z], a: a * q * (1 + (f - 1) * .7), b: a * 1.08 * q, col: c, w });
    g.loft([r(.94, .076, [[HIPS, .5], [T, .5]]), r(.86, .09, [[HIPS, .2], [T, .8]]), r(.74, .082, T, .003), r(.6, .068, T, .006), r(.52, .062, [[T, .6], [S, .4]], .009), r(.47, .06, [[T, .2], [S, .8]], .01), r(.36, .06, S, .01, -.008), r(.22, .052, S, .01, -.004), r(.1, .053, S, .01), r(.07, .05, S, .01)], { seg: 12 });
    const z = (v, a, b, y, c = shoes) => ({ p: [s * .102, y, v], a, b, col: c, w: F, n: 2.8 });
    g.loft([z(-.085, .03, .032, .05), z(-.065, .042, .046, .056), z(0, .044, .05, .058), z(.07, .047, .037, .046), z(.14, .046, .028, .036), z(.178, .03, .02, .028)], { seg: 12, axis: 'z' });
    g.loft([z(-.092, .034, .012, .012, '#e8e4da'), z(0, .049, .012, .012, '#e8e4da'), z(.12, .051, .012, .012, '#e8e4da'), z(.186, .032, .012, .012, '#e8e4da')], { seg: 10, axis: 'z' });
  }
  const b = g.build(); b.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 1.7); return b;
}

export const humanMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, metalness: 0, envMapIntensity: .8 });

export class Human {
  constructor(geo) {
    const bones = BONES.map(() => new THREE.Bone());
    BONES.forEach(([p, x, y, z], i) => { const q = p < 0 ? [0, 0, 0, 0] : BONES[p]; bones[i].position.set(x - q[1], y - q[2], z - q[3]); if (p >= 0) bones[p].add(bones[i]); });
    this.mesh = new THREE.SkinnedMesh(geo, humanMat); this.mesh.add(bones[0]);
    this.mesh.updateMatrixWorld(true); this.mesh.bind(new THREE.Skeleton(bones));
    this.mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 1.9); this.mesh.castShadow = true; this.mesh.receiveShadow = true;
    this.bones = bones; this.mesh.rotation.order = 'YXZ';
    this.pos = this.mesh.position; this.h = 0; this.vx = 0; this.vz = 0; this.vy = 0; this.r = .32; this.tall = 1.75; this.ground = true;
    this.t = new Float32Array(42); this.cur = new Float32Array(42); this.phase = Math.random() * TAU; this.root = 0; this.lift = 0;
    this.a = { speed: 0, crouch: 0, air: 0, block: 0, punch: -1, side: 1, hit: 0, fall: 0, climb: -1, pick: 0, phone: 0, slide: 0, roll: -1, guard: 0, hands: 0, wave: 0, sit: 0, grab: 0 };
    this.fallDir = 1;
  }
  geo(g) { this.mesh.geometry = g; }
  animate(dt) {
    const a = this.a, t = this.t, s = a.speed, ti = performance.now() / 1000 + this.phase; t.fill(0);
    const set = (b, x, y = 0, z = 0) => { t[b * 3] = x; t[b * 3 + 1] = y; t[b * 3 + 2] = z; }, add = (b, x, y = 0, z = 0) => { t[b * 3] += x; t[b * 3 + 1] += y; t[b * 3 + 2] += z; };
    let rate = 16;
    const run = smooth(2.2, 5, s), mv = clamp(s / 1.2, 0, 1), spr = smooth(5, 7.6, s);
    const stride = lerp(lerp(1.45, 2.7, run), 3.6, spr) * (a.crouch > .5 ? .8 : 1);
    if (s > .15) this.phase = (this.phase + s * dt / stride * TAU) % TAU;
    const p = this.phase, sn = Math.sin(p), cs = Math.cos(p), A = lerp(lerp(.42, .72, run), .95, spr) * mv, K = lerp(lerp(.75, 1.45, run), 1.9, spr) * mv;
    set(TH_L, -sn * A - run * .12, 0, -.02); set(TH_R, sn * A - run * .12, 0, .02);
    set(SH_L, .07 + K * Math.max(0, cs) + run * .15 * Math.max(0, -sn)); set(SH_R, .07 + K * Math.max(0, -cs) + run * .15 * Math.max(0, sn));
    set(FT_L, clamp(-cs * .35 * mv, -.4, .45)); set(FT_R, clamp(cs * .35 * mv, -.4, .45));
    const B = lerp(lerp(.38, .7, run), 1.0, spr) * mv, E = lerp(lerp(.22, 1.35, run), 1.6, spr) * mv + .12;
    set(ARM_L, sn * B, 0, .1 + run * .08); set(ARM_R, -sn * B, 0, -.1 - run * .08); set(FORE_L, -E); set(FORE_R, -E);
    const br = Math.sin(ti * 1.7) * .018;
    set(SPINE, .02 + run * .1 + spr * .12, sn * .06 * mv); set(CHEST, .01 + br + run * .04, sn * .13 * mv); set(HEAD, -run * .1 - spr * .1 - br, -sn * .12 * mv); set(HIPS, 0, -sn * .08 * mv);
    if (s < .15 && !a.sit) { add(HEAD, 0, Math.sin(ti * .4) * .22); add(ARM_L, 0, 0, br); add(ARM_R, 0, 0, -br); add(HIPS, 0, 0, Math.sin(ti * .5) * .015); }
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
    if (a.fall > .01) { rate = 10; const c = a.fall; set(ARM_L, -.3, 0, 1.2 * c); set(ARM_R, -.9, 0, -.9 * c); set(FORE_L, -.6); set(FORE_R, -.9); set(TH_L, -.5 * c, 0, .15); set(TH_R, -.08, 0, -.2); set(SH_L, .9 * c); set(SH_R, .25); set(SPINE, 0); set(CHEST, 0); set(HEAD, 0, .5 * c); }
    if (a.roll >= 0) { rate = 25; set(SPINE, 1); set(CHEST, .6); set(HEAD, .7); set(TH_L, -2); set(TH_R, -2); set(SH_L, 2.1); set(SH_R, 2.1); set(ARM_L, -1.3); set(ARM_R, -1.3); set(FORE_L, -1.4); set(FORE_R, -1.4); }
    const c = this.cur, e = 1 - Math.exp(-rate * dt);
    for (let i = 0; i < 42; i++) c[i] += (t[i] - c[i]) * e;
    for (let i = 0; i < 14; i++) this.bones[i].rotation.set(c[i * 3], c[i * 3 + 1], c[i * 3 + 2]);
    // Huefte so setzen, dass der tiefste Fuss den Boden beruehrt
    const foot = (T, S) => .87 - .42 * Math.cos(c[T * 3]) - .41 * Math.cos(c[T * 3] + c[S * 3]);
    let ry = -Math.min(foot(TH_L, SH_L), foot(TH_R, SH_R)) - .04;
    if (a.sit > .5) ry = -.46; if (a.climb >= 0 || a.air > .5) ry = -.05; if (a.slide > .3) ry = -.68 * a.slide;
    this.root = damp(this.root, ry, a.air > .5 || a.climb >= 0 ? 12 : 28, dt); this.bones[0].position.y = .96 + this.root;
    const m = this.mesh; m.rotation.y = this.h;
    let rx = 0, lift = 0;
    if (a.fall > .01) { rx = -this.fallDir * Math.PI / 2 * a.fall; lift = .14 * a.fall; }
    if (a.roll >= 0) { this.bones[0].rotation.x = a.roll * TAU; this.bones[0].position.y = lerp(.5, .55, Math.sin(a.roll * Math.PI)); }
    m.rotation.x = rx; this.lift = lift;
  }
  dispose() { this.mesh.parent?.remove(this.mesh); this.mesh.skeleton.dispose(); }
}

const SKIN = ['#e6b795', '#d9a07a', '#c1835c', '#96603f', '#6d432b', '#f0c9ab'], HAIR = ['#1d1512', '#3a2417', '#6b4423', '#a9743a', '#8a8580', '#171717'];
export function randomLook(r) {
  const fem = r() < .5, o = { skin: r.pick(SKIN), hair: r.pick(HAIR), top: r.pick(['#8a3b34', '#3e5c76', '#d8cfc0', '#4b5d3f', '#c98f3c', '#39393f', '#6b4a6e', '#b9b4a8', '#27506b', '#7a4a2b', '#c5d0d6', '#a8524a']), pants: r.pick(['#2b3346', '#22242a', '#5a5148', '#3f4a58', '#6d6a62', '#354a63']), shoes: r.pick(['#e6e2da', '#2a2a2c', '#7c3a2e', '#4d5560']), fat: r.r(.92, 1.18), sleeve: r() < .7, hood: r() < .3, hairStyle: fem ? r.pick(['lang', 'zopf', 'lang', 'locken']) : r.pick(['kurz', 'kurz', 'glatze', 'locken']), beard: !fem && r() < .35, shades: r() < .12 };
  if (r() < .22) { o.cap = r.pick(['#9c2f2f', '#26304a', '#d7d2c4', '#3a4a3a']); o.beanie = r() < .5; }
  if (fem && r() < .3) { o.skirt = r.pick(['#7a2f3a', '#30465e', '#c5a467', '#3b3b40']); o.fat = r.r(.88, 1.02); }
  if (r() < .15) o.pack = r.pick(['#5c4633', '#2f4858', '#7d2f2f']);
  return o;
}
