/* Hustle City – Version 1. Start, Ladebildschirm, Spielschleife. */
import * as THREE from 'three';
import { G } from './state.js';
import { buildWorld } from './district.js';
import { PLACES, roadC, RAIL_X, SEA, landAt, zoneAt, route } from './world.js';
import { Post } from './gfx.js';
import { Env } from './env.js';
import { Fx } from './fx.js';
import { Sound } from './audio.js';
import { Wanted } from './wanted.js';
import { Player, carHits } from './player.js';
import { Npc, initGeos, populate } from './npc.js';
import { humanGeo } from './human.js';
import { Car, carCollisions, flashPolice, swapPaint } from './vehicles.js';
import { driveAI, dispatch, trafficTick, parkCars, clearUnits, Heli, spawnCar } from './traffic.js';
import { Quest } from './quests.js';
import { Ui } from './ui.js';
import { initInput, read, look, lock, setSens, sens } from './input.js';
import { clamp, damp, dampAng, hyp, lerp, rnd, wrap, pick, Geo, euro } from './util.js';

const $ = i => document.getElementById(i), KEY = 'hustle-city-v1', LOAD = 10; let store; try { store = window.localStorage; } catch { }
G.touch = matchMedia('(pointer:coarse)').matches; if (G.touch) document.body.classList.add('touch');
G.quality = G.touch ? 1 : 2; G.shake = 0; G.slow = 0; G.focus = new THREE.Vector3(); G.cf = new THREE.Vector3(0, 0, 1); G.yaw = 1.2; G.pitchC = .16; const timers = []; G.later = (t, f) => timers.push([t, f]);
G.audio = new Sound(); let ready = false, started = false, saved = null; try { saved = JSON.parse(store?.getItem(KEY)); } catch { }

G.save = {
  write() { if (!G.running || G.player.gone) return; const p = G.player, c = p.own; try { store?.setItem(KEY, JSON.stringify({ v: 1, m: p.money, x: p.x, z: p.z, hp: p.hp, sm: p.stMax, f: p.food, e: p.energy, o: p.outfit, os: p.outfits, k: p.mask, ks: p.masks, b: p.bottles, bv: p.bottleVal, g: p.garage, ea: p.earned, q: G.quest.i, h: G.hour, s: sens, snd: G.audio.on, gq: G.quality, car: { x: c.x, z: c.z, h: c.h, hp: c.health, c: c.color, p: c.plate, t: c.tune, sp: !!c.o.spoiler } })); } catch { } },
  wipe() { G.running = false; try { store?.removeItem(KEY); } catch { } },
};

function initGl() {
  const r = G.renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' }); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.info.autoReset = false; G.post = new Post(); G.scene = new THREE.Scene(); G.camera = new THREE.PerspectiveCamera(58, 1, .12, 1400); size(); addEventListener('resize', size);
}
function size() { const w = innerWidth, h = innerHeight, r = G.renderer; r.setPixelRatio(Math.min(devicePixelRatio || 1, [.8, 1.35, 2][G.quality]) * (G.scale || 1)); r.setSize(w, h, false); G.camera.aspect = w / h; G.camera.updateProjectionMatrix(); const d = r.domElement; G.post.size(d.width, d.height); G.env?.puddles.size(d.width, d.height); if (G.fx) G.fx.m.uniforms.h.value = r.domElement.height / 2 / Math.tan(G.camera.fov * Math.PI / 360); }
G.setQuality = q => { G.quality = q; G.scale = 1; size(); if (G.env) { G.env.fitShadow(); G.env.sun.castShadow = q > 0; swapPaint(); } };

async function build() {
  let ly = performance.now(); const bar = f => { const n = performance.now(); if (!f && n - ly < 16) return; return new Promise(r => setTimeout(() => { ly = performance.now(); r(); }, 0)); }; await document.fonts.load('60px Anton').catch(() => { }); await document.fonts.load('60px "Sedgwick Ave Display"').catch(() => { }); await document.fonts.load('700 40px "Barlow Condensed"').catch(() => { });
  initGl(); await buildWorld(bar); G.env = new Env(); size(); G.fx = new Fx(); await bar(); initGeos(); G.wanted = new Wanted(); G.ui = new Ui(); G.quest = new Quest(); G.player = new Player(); const p = G.player, s = saved?.v === 1 ? saved : null, C = PLACES.car;
  p.own = new Car('rost', s?.car.c || '#7c8f86', C.x, C.z, C.h, { wear: 1, plate: s?.car.p || 'HC-RO 57' }); p.own.own = true; p.own.health = 38; p.own.vf = 0; p.tp(PLACES.start.x, PLACES.start.z, 2.85);
  if (s) { Object.assign(p, { money: s.m, hp: Math.max(20, s.hp), stMax: s.sm, st: s.sm, food: s.f, energy: s.e, outfit: s.o, outfits: s.os, mask: s.k, masks: s.ks, bottles: s.b, bottleVal: s.bv, garage: s.g, earned: s.ea }); p.lastMask = s.k || s.ks[0] || null; G.quest.i = s.q; G.hour = s.h; setSens(s.s || 1); G.audio.on = s.snd !== false; if (s.gq !== undefined) G.setQuality(s.gq); const c = p.own; Object.assign(c, { x: s.car.x, z: s.car.z, h: s.car.h, health: s.car.hp, tune: s.car.t }); c.o.spoiler = s.car.sp; if (landAt(s.x, s.z)) { const q = G.world.push(s.x, s.z, .4, .5, 1.6) || [0, 0]; p.tp(s.x + q[0], s.z + q[1], .5); } }
  rewear(true); p.dress(); await bar(); parkCars(); folk(); bottles(); beacon(); G.ui.buildMap(); G.rooms = [[PLACES.garage.cx, 2.9, PLACES.garage.cz], [(PLACES.shopBox[0] + PLACES.shopBox[2]) / 2, 2.9, (PLACES.shopBox[1] + PLACES.shopBox[3]) / 2]]; G.focus.set(p.x, 0, p.z); for (let i = 0; i < 26; i++) { populate(0); } G.t = .5; for (let i = 0; i < 12; i++) { trafficTick(1); } G.t = 1; G.env.update(0, true); await bar(); cam(1, true); await G.renderer.compileAsync(G.scene, G.camera).catch(() => { }); await bar(1); G.post.render(); ready = G.ready = true;
}
const rewear = G.rewear = f => { const c = G.player.own, w = clamp(Math.round((1.12 - c.health / 100) * 5) / 5, 0, 1); if (!f && w === c.o.wear) return; c.o.wear = w; c.look(); };
G.carValue = c => Math.round({ limo: 95, kombi: 80, van: 110, sport: 240, rost: 45 }[c.type] * (c.o.taxi ? .8 : 1) / 5) * 5;

function folk() { // feste Figuren
  const K = PLACES.joe, mk = (x, z, h, g, o = {}) => new Npc(x, z, { h, geo: humanGeo(g), fixed: true, ...o }); mk(K.x, K.z, K.h, { skin: '#d9a07a', hair: '#b9b4aa', beard: true, top: '#5a4a35', pants: '#3d3a36', shoes: '#4a3526', hood: true, cap: '#3f5a4a', beanie: true, fat: 1.12 }); mk(PLACES.mia.x, PLACES.mia.z, PLACES.mia.h, { skin: '#c1835c', hair: '#5a2418', hairStyle: 'zopf', top: '#2f5f73', pants: '#2f5f73', accent: '#d9a03c', shoes: '#3a2a20', sleeve: false, gloves: '#4a4a48', fat: .96 }); const s = PLACES.shopNpc; mk(s.x, s.z, s.h, { skin: '#c1835c', hair: '#171717', beard: true, top: '#d8cfc0', vest: '#a83a30', pants: '#23262c', shoes: '#222', fat: 1.08 });
}
/* Pfand */
let btM; const BN = 60;
function bottles() { const g = new Geo(); g.cyl(0, .1, 0, .037, .17, '#3f8f4f', 0, null, 10); g.cyl(0, .215, 0, .036, .06, '#3f8f4f', 0, null, 10, .014); g.cyl(0, .265, 0, .014, .05, '#3f8f4f', 0, null, 8); g.cyl(0, .295, 0, .017, .015, '#d9b45b', 0, null, 8); g.cyl(0, .11, 0, .038, .07, '#e9e2d2', 0, null, 10); btM = new THREE.InstancedMesh(g.build(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .15, metalness: .1, emissive: '#1f7a45', emissiveIntensity: .35 }), BN); btM.castShadow = true; btM.frustumCulled = false; G.scene.add(btM); const S = [...PLACES_spots()]; for (let i = 0; i < BN; i++) { const b = { on: false }; G.bottles.push(b); place(b, i, S); } btM.instanceMatrix.needsUpdate = true; }
const PLACES_spots = () => { const s = G.world.spawns.filter(([x, z]) => !G.world.push(x, z, .2, .3, .8)), r = G.world.r; for (let i = s.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [s[i], s[j]] = [s[j], s[i]]; } // Start: einige direkt am Lager
  const c = PLACES.camp; s.unshift([c.x + 6.5, c.z + 3.5], [c.x + 8, c.z - 3], [c.x + 3.5, c.z - 5], [c.x + 13, c.z + 1], [c.x + 1.5, c.z + 9]); return s; };
let spots = null; const M4 = new THREE.Matrix4(), Qn = new THREE.Quaternion(), E3 = new THREE.Euler();
function place(b, i, S) { spots = spots || S; let s = i < spots.length && b.x === undefined ? spots[i] : null; if (!s) for (let k = 0; k < 20 && !s; k++) { const q = pick(spots), l = hyp(q[0] - G.player.x, q[1] - G.player.z); if (l > 35 && !G.bottles.some(o => o.on && hyp(o.x - q[0], o.z - q[1]) < 1)) s = q; } if (!s) return; b.i = i; b.x = s[0]; b.z = s[1]; b.on = true; b.v = Math.random() < .25 ? 2 : 1; b.y = G.world.ground(b.x, b.z, 9, .05); draw(b); }
function draw(b) { const lay = b.i % 3 === 0; Qn.setFromEuler(E3.set(lay ? Math.PI / 2 : 0, b.i * 1.7, 0, 'YXZ')); btM.setMatrixAt(b.i, M4.compose(new THREE.Vector3(b.x, b.on ? b.y + (lay ? .04 : 0) : -50, b.z), Qn, new THREE.Vector3(1.25, 1.25, 1.25))); btM.instanceMatrix.needsUpdate = true; }
G.takeBottle = b => { if (!b.on) return; b.on = false; draw(b); const p = G.player; p.bottles++; p.bottleVal += b.v; G.audio.play('bottle'); G.ui.pop(`+1 Pfand (${euro(b.v)})`); G.later(rnd(50, 110), () => place(b, b.i)); };
G.searchBin = u => { const p = G.player, n = u.full; u.full = 0; p.bottles += n; for (let i = 0; i < n; i++) p.bottleVal += Math.random() < .3 ? 2 : 1; G.audio.play('bottle'); G.ui.pop(`+${n} Pfand`); if (Math.random() < .16) p.gain(Math.ceil(rnd(1, 6)), 'Im Müll gefunden'); G.later(rnd(80, 150), () => u.full = 1 + Math.floor(rnd(3))); };
let bea; function beacon() { const [c, x] = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 64; return [c, c.getContext('2d')]; })(), g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(255,210,63,0)'); g.addColorStop(1, 'rgba(255,210,63,.75)'); x.fillStyle = g; x.fillRect(0, 0, 4, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; bea = new THREE.Mesh(new THREE.CylinderGeometry(.75, .75, 2.6, 28, 1, true).translate(0, 1.3, 0), new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false })); G.scene.add(bea); }

/* Ereignisse */
G.buyGarage = () => { const p = G.player; if (!p.pay(100)) return; p.garage = true; G.ui.big('Dein erstes Zuhause', 'Die Garage im Garagenhof gehört dir'); G.quest.i < 6 ? 0 : G.quest.on('garage'); G.save.write(); };
G.sleep = home => { const p = G.player; if (G.wanted.level) { G.ui.toast('Nicht, solange du gesucht wirst', 'bad'); return; } if (G.fadeBusy) return; p.gone = true; fade(home ? 'In deiner Garage geschlafen' : 'Im Schlafsack geschlafen', 2.4, () => { G.hour = (G.hour + (home ? 8 : 6)) % 24; p.energy = Math.min(100, p.energy + (home ? 100 : 60)); p.hp = Math.min(100, p.hp + (home ? 100 : 40)); p.food = Math.max(5, p.food - 14); G.env.update(0, true); }, () => { p.gone = false; G.save.write(); G.ui.toast('Gespeichert', 'good'); }); };
function fade(t, sec, mid, end, sub = '') { G.fadeBusy = true; const e = $('fade'); $('fadeT').textContent = t; $('fadeS').textContent = sub; e.classList.add('on'); G.later(.7, mid); G.later(sec, () => { e.classList.remove('on'); G.fadeBusy = false; end(); }); }
function reset(x, z, h) { const p = G.player; const c = p.car; p.leaveCar(true); if (c && !c.own) c.remove(); clearUnits(); G.wanted.reset(); G.ui.stars(); p.tp(x, z, h); p.hp = Math.max(p.hp, 60); p.st = p.stMax; p.arrest = 0; p.stun = 0; p.shockT = 0; p.floored = false; p.cr = false; p.act = null; p.h.a.fall = 0; p.h.a.hands = 0; for (const n of G.peds) if (!n.fixed && n.state !== 'walk') { n.state = 'walk'; n.h.a.fall = 0; G.fx.mark(n.h, null); n.route(); } }
G.busted = () => { const p = G.player, L = G.wanted.level; if (p.gone) return; p.gone = true; p.h.a.hands = 1; G.audio.play('busted'); const jail = L >= 3, fine = Math.round(p.money * (jail ? .35 : .2)) + (p.money > 20 ? 10 : 0), f = Math.min(p.money, fine), sec = jail ? 5 + L : 4; G.ui.big('Erwischt', jail ? 'Du kommst kurz ins Gefängnis' : 'Die Polizei nimmt dich mit'); G.later(1.8, () => fade(jail ? 'Gefängnis' : 'Polizeiwache', sec, () => { p.money -= f; if (p.mask) { p.masks = p.masks.filter(m => m !== p.mask); p.mask = null; p.lastMask = p.masks[0] || null; p.dress(); G.ui.wear(); } G.hour = (G.hour + (jail ? 10 : 3)) % 24; reset(PLACES.wache.x, PLACES.wache.z, 0); G.env.update(0, true); }, () => { p.gone = false; G.save.write(); G.ui.toast(`Strafe bezahlt: ${euro(f)}`, 'bad'); }, `Strafe: ${euro(f)}. Deine Maske wird einbehalten.`)); };
G.knocked = () => { const p = G.player; if (p.gone) return; if (G.wanted.level && G.cops.some(c => c.D < 14)) { p.hp = 10; return G.busted(); } p.gone = true; p.h.fallDir = -1; G.ui.big('Umgehauen', 'Kalle zieht dich zurück ins Lager'); const f = Math.round(p.money * .1); const k = setInterval(() => p.h.a.fall = Math.min(1, p.h.a.fall + .1), 30); G.later(2, () => fade('Einige Stunden später', 3, () => { clearInterval(k); p.money -= f; G.hour = (G.hour + 4) % 24; p.hp = 60; reset(PLACES.start.x, PLACES.start.z, 2.85); G.env.update(0, true); }, () => { p.gone = false; G.save.write(); if (f) G.ui.toast(`Dir fehlen ${euro(f)}`, 'bad'); })); };
G.onCrash = (c, v, x, z) => { const near = hyp(c.x - G.player.x, c.z - G.player.z); if (near > 45) return; G.audio.play('crash', clamp(v / 14, .15, 1) * (near < 8 ? 1 : .35)); G.fx.sparks(x, .7, z, Math.min(14, 3 + v)); if (G.player.car === c) { G.shake = Math.max(G.shake, clamp(v / 13, .2, 1.1)); if (v > 13) G.player.hurt((v - 13) * 1.6, 0, 0); if (c.own) rewear(); } };
G.onBump = (a, b, v) => { const c = G.player.car; if (!c || (a !== c && b !== c) || v < 5) return; const o = a === c ? b : a; if (G.t - (o.bumpT || -9) < 4) return; o.bumpT = G.t; if (o.o.police) { const dx = o.x - c.x, dz = o.z - c.z, l = hyp(dx, dz) || 1; if (v > 6 && (c.pvx * dx + c.pvz * dz) / l > 7) G.wanted.crime('ramcop', c.x, c.z); } else if (o.ai) G.wanted.crime('ram', c.x, c.z); };

/* Simulation */
function sim(dt) {
  if (!(dt > 0)) return;
  G.t += dt; G.env.tick(dt); G.hour = (G.hour + dt / 42) % 24; for (let i = timers.length - 1; i >= 0; i--) if ((timers[i][0] -= dt) <= 0) { const f = timers[i][1]; timers.splice(i, 1); f(); }
  const p = G.player, I = G.auto || read(); if (p.gone) { for (const k in I) I[k] = typeof I[k] === 'number' ? 0 : false; } p.update(dt, I); if (!p.car) p.offer = p.find();
  for (const c of G.cars) { const far = hyp(c.x - p.x, c.z - p.z); if (c.ai) driveAI(c, dt); else if (c !== p.car) { c.throttle = 0; c.brake = 1; c.steerIn = 0; } if (c.ai || c === p.car || hyp(c.vx, c.vz) > .05) c.step(dt); else c.vf = 0; c.g.visible = far < 210; } for (const c of G.cars) { c.pvx = c.vx; c.pvz = c.vz; const v = hyp(c.vx, c.vz); if (v > 3 && c.g.visible && hyp(c.x - p.x, c.z - p.z) < 45) { const spl = (x, z, k) => { for (let i = 0; i < k; i++) G.fx.add(x + rnd(-.2, .2), .12, z + rnd(-.2, .2), { vx: c.vx * .25 + c.fz * rnd(-2.4, 2.4), vz: c.vz * .25 - c.fx * rnd(-2.4, 2.4), vy: 1.2 + v * .11, v: .5, life: .55, size: .3, grow: .7, a: .42, c: [.62, .67, .72], g: 9 }); }; for (const s of [-1, 1]) for (const k of [-1, 1]) { const x = c.x + c.fx * c.d.wb * k + c.fz * s * c.d.w * .8, z = c.z + c.fz * c.d.wb * k - c.fx * s * c.d.w * .8; if (G.env.puddles.hit(x, z)) { spl(x, z, 3); if (c === p.car && k > 0 && !(G.t - (c.splT || 0) < .5)) { c.splT = G.t; G.audio.play('splash', .5); } } else if (G.wet > .4 && k < 0 && Math.random() < dt * v * .5) G.fx.add(x, .15, z, { vx: c.vx * .5, vz: c.vz * .5, vy: .7, v: .3, life: .6, size: .3, grow: 1.3, a: .16 * G.wet, c: [.7, .74, .78] }); } } } carCollisions(); carHits();
  for (const n of [...G.peds]) n.update(dt); for (const n of [...G.cops]) n.update(dt); for (const h of [...G.helis]) h.update(dt); G.wanted.update(dt); dispatch(dt); trafficTick(dt); G.popT = (G.popT || 0) - dt; if (G.popT < 0) { G.popT = .3; populate(.3); }
  // Garagentor
  const d = G.world.door, gx = PLACES.garage, nr = p.garage && hyp(p.x - gx.x, p.z - gx.z + 3) < (p.car ? 13 : 8) && !(G.wanted.level && G.wanted.seen); d.open = damp(d.open, nr ? 1 : 0, 3.2, dt); d.g.position.y = .15 + d.open * 2.62; d.g.scale.y = 1 - d.open * .9; d.box.on = d.open < .55;
  // Hochbahn
  const T = G.world.train; if (T.wait > 0) T.wait -= dt; else { T.z += T.dir * 17 * dt; if (T.z > 215 && T.dir > 0 || T.z < -700 && T.dir < 0) { T.dir *= -1; T.wait = rnd(10, 16); } } T.m.position.z = T.z;
  G.fireT = (G.fireT || 0) - dt; const F = PLACES.fire; if (G.fireT < 0 && hyp(F.x - p.x, F.z - p.z) < 70) { G.fireT = .07; G.fx.add(F.x + rnd(-.14, .14), F.y, F.z + rnd(-.14, .14), { vy: 1.5, v: .15, life: .55, size: .42, grow: -.3, a: .75, c: [1.5, .42, .07] }); if (Math.random() < .25) G.fx.smoke(F.x, F.y + .8, F.z, .12); }
  if (Math.random() < dt * 1.2) { const b = pick(G.bottles); if (b.on && hyp(b.x - p.x, b.z - p.z) < 26) G.fx.glint(b.x, b.y + .3, b.z); }
  G.fx.update(dt); G.quest.update(); G.saveT = (G.saveT || 0) + dt; if (G.saveT > 10) { G.saveT = 0; G.save.write(); }
}
/* Kamera */
let cd = 4, idle = 0, cy = 1.5; const cp = new THREE.Vector3(), ct = new THREE.Vector3();
function cam(dt, snap) {
  const p = G.player, c = p.car, [mx, my] = look(); G.yaw = wrap(G.yaw - mx * .0024); G.pitchC = clamp(G.pitchC + my * .002, -.45, 1.15); idle = Math.abs(mx) + Math.abs(my) > .5 ? 0 : idle + dt; let want = p.cr ? 2.9 : p.fightNear ? 3.5 : 3.9, h = p.cr ? 1.05 : 1.55, side = .42; const inside = [[PLACES.garage.box], [PLACES.shopBox]].some(([b]) => p.x > b[0] && p.x < b[2] && p.z > b[1] && p.z < b[3]); if (inside && !c) want = 2.6;
  if (c) { want = 5.6 + c.d.l * .4 + clamp(Math.abs(c.vf) * .045, 0, 1.6); h = 1.45; side = 0; if (idle > (G.touch ? .5 : 1)) { const b = c.vf < -1.5; G.yaw = dampAng(G.yaw, c.h + (b ? Math.PI : 0) + c.yaw * -.12, 3.2, dt); G.pitchC = damp(G.pitchC, .2, 2, dt); } } else if (G.touch && idle > 1.2 && p.h.a.speed > 2 && !p.fightNear) { const w = wrap(p.h.h - G.yaw); if (Math.abs(w) < 2) G.yaw = dampAng(G.yaw, p.h.h, .8, dt); }
  if (innerHeight > innerWidth) want *= 1.35; const ty = (c ? c.y : p.h.pos.y) + h + (p.climb ? 0 : 0); cy = snap ? ty : damp(cy, ty, 13, dt); const fx = Math.sin(G.yaw), fz = Math.cos(G.yaw), cps = Math.cos(G.pitchC), sn = Math.sin(G.pitchC); ct.set(p.x - fz * side, cy, p.z + fx * side); if (side && G.world.ray(p.x, cy, p.z, -fz, 0, fx, side + .2, true) < side + .2) ct.set(p.x, cy, p.z);
  const dx = -fx * cps, dy = sn, dz = -fz * cps, hit = G.world.ray(ct.x, ct.y, ct.z, dx, dy, dz, want + .3, true) - .3, tgt = clamp(hit, .5, want); cd = snap || tgt < cd ? tgt : damp(cd, tgt, 5, dt); cp.set(ct.x + dx * cd, Math.max(.3, ct.y + dy * cd), ct.z + dz * cd); const C = G.camera; C.position.copy(cp); if (G.shake > .01) { G.shake = damp(G.shake, 0, 7, dt); const s = G.shake * .09; C.position.x += rnd(-s, s); C.position.y += rnd(-s, s); C.position.z += rnd(-s, s); } C.lookAt(ct.x - dx * 6, ct.y - dy * 6, ct.z - dz * 6); C.getWorldDirection(G.cf); const f = 58 + (c ? clamp(Math.abs(c.vf) * .42, 0, 13) : p.sprinting ? 5 : 0); if (Math.abs(C.fov - f) > .05) { C.fov = damp(C.fov, f, 4, dt); C.updateProjectionMatrix(); } p.h.mesh.visible = !c && cd > .75; G.focus.set(p.x, 0, p.z);
}
function view(dt) {
  for (const c of G.cars) if (c.g.visible) c.view(dt); flashPolice(G.t); G.env.update(dt); const p = G.player, c = p.car, H = G.env.head; if (c && c.on && G.night > .3) { H.intensity = 95; H.position.set(c.x + c.fx * c.d.l * .9, .75, c.z + c.fz * c.d.l * .9); H.target.position.set(c.x + c.fx * 14, .1, c.z + c.fz * 14); } else H.intensity = 0;
  const he = G.helis.find(h => h.lock), HL = G.env.heli; if (he) { HL.intensity = lerp(25, 95, G.night); HL.position.set(he.x, he.y - 1, he.z); HL.target.position.set(he.tx, 0, he.tz); } else HL.intensity = 0; let nb = null, nd = 50; for (const k of G.cars) if (k.siren || (k.o.police && k.ai?.mode === 'park')) { const l = hyp(k.x - p.x, k.z - p.z); if (l < nd) { nd = l; nb = k; } } const fl = G.env.flash; if (nb) { fl.position.set(nb.x, 2.4, nb.z); fl.intensity = Math.floor(G.t * 9) % 3 === 0 ? 60 * (.25 + G.night) : 0; } else fl.intensity = 0;
  const q = G.quest.target(); bea.visible = !!q && hyp(q.x - p.x, q.z - p.z) > 1.5; if (q) { bea.position.set(q.x, .16, q.z); bea.scale.set(1, 1 + Math.sin(G.t * 3) * .08, 1); bea.material.opacity = .75; }
  let sir = 0, hel = 0; for (const k of G.cars) if (k.siren) sir = Math.max(sir, 1 - hyp(k.x - p.x, k.z - p.z) / 120); for (const h of G.helis) hel = Math.max(hel, 1 - hyp(h.x - p.x, h.z - p.z) / 150); const v = c ? Math.abs(c.vf || 0) : 0, gear = v % 9 / 9; G.audio.tick({ eng: c && c.on, rpm: c ? clamp(.12 + v / 45 + gear * .32 + c.throttle * .12, 0, 1) : 0, load: c ? c.throttle : 0, junk: c?.own, siren: sir, skid: c && c.slip > 2.5 ? clamp(c.slip / 9, 0, 1) : 0, train: clamp(1 - hyp(RAIL_X - p.x, G.world.train.z - p.z) / 85, 0, 1) * (G.world.train.wait > 0 ? 0 : 1), wind: clamp(v / 35, 0, 1), heli: clamp(hel, 0, 1) }); G.ui.update(dt); G.renderer.info.reset(); G.env.puddles.mirror(); G.post.render();
}
let lt = 0, slowF = 0, fT = 0;
function loop(t) {
  requestAnimationFrame(loop); const raw = clamp((t - lt) / 1000 || .016, .001, .1); lt = t; if (!G.running) return; if (G.menu && G.menu !== 'jail') { if (['pause', 'map'].includes(G.menu)) return; } let dt = Math.min(raw, .05); if (G.slow > 0) { G.slow -= raw; dt *= .12; }
  if (!G.menu) { const n = dt > .026 ? 2 : 1; for (let i = 0; i < n; i++) sim(dt / n); } cam(dt); view(dt);
  // Aufloesung anpassen, wenn es ruckelt
  fT += raw; slowF += raw > .03 ? 1 : 0; if (fT > 4) { const s = G.scale || 1; if (slowF > 45 && s > .55) { G.scale = s * .86; size(); } fT = 0; slowF = 0; }
}

/* Ladebildschirm */
function start() {
  if (started) return; started = true; G.audio.start(); G.audio.music(window.SONG || ''); document.body.classList.replace('tap', 'loading'); try { if (G.touch && document.documentElement.requestFullscreen && !/iPad|Mac/.test(navigator.userAgent)) document.documentElement.requestFullscreen().catch(() => { }); } catch { } const sl = [...document.querySelectorAll('#slides i')], t0 = performance.now(); lock(); let cur = -1;
  const f = () => { const t = (performance.now() - t0) / 1000, k = Math.min(3, Math.floor(t / LOAD * 4)); if (k !== cur) { sl.forEach((s, i) => s.classList.toggle('on', i === k)); cur = k; $('tip').textContent = TIPS[k]; } const pr = ready ? t / LOAD : Math.min(.96, t / LOAD); $('lb').style.transform = `scaleX(${Math.min(1, pr)})`; if (t < LOAD || !ready) return setTimeout(f, 40); go(); }; f();
}
const TIPS = ['Pfand liegt oft an Mülleimern, in Höfen und im Park.', 'Deine Rostlaube springt nicht immer an. Gib einfach weiter Gas.', 'Zeugen rufen die Polizei. Wer eine Maske trägt, wird schlechter erkannt.', 'Alles beginnt mit 5 Euro und einem Schlafsack.'];
function go() { G.audio.stopMusic(); G.audio.loops(); if (!G.audio.on) G.audio.setOn(false); document.body.className = document.body.className.replace('loading', 'play'); G.running = true; G.ui.stars(); G.ui.wear(); G.quest.show(true); G.ui.big('Rostviertel', saved ? 'Willkommen zurück' : 'Kontostand: 5 €'); lt = performance.now(); lock(); if (!G.touch) setTimeout(() => { if (!document.pointerLockElement && !G.noLock) G.ui.toast('Klick ins Bild, um die Kamera zu steuern'); }, 800); }
$('boot').addEventListener('click', start); addEventListener('keydown', e => { if (!started && (e.code === 'Enter' || e.code === 'Space')) start(); }); addEventListener('pagehide', () => G.save.write()); document.addEventListener('visibilitychange', () => { if (document.hidden && G.running) { G.save.write(); if (!G.menu) G.ui.open('pause'); } });
initInput(); build().then(() => requestAnimationFrame(loop)).catch(e => { console.error(e); $('err').hidden = false; $('err').textContent = /webgl/i.test(e.message) ? 'Dieser Browser kann kein 3D (WebGL) darstellen.' : 'Beim Aufbau der Stadt ging etwas schief. Bitte neu laden. (' + e.message + ')'; });
window.HC = { G, sim, cam, view, PLACES, Npc, Car, Heli, spawnCar, THREE, go, roadC };
