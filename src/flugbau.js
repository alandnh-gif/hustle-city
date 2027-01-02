/* Flughafen: stellt die Blender-Modelle auf (Terminal, Tower, Hangars, Bruecke, Fahrzeuge), Schiebetueren, Radar, Leute. */
import * as THREE from 'three';
import { G } from './state.js';
import { model } from './models.js';
import { luftTeil, luftGlas, luftLack } from './luftlack.js';
import { TERM } from './flughafen.js';
import { Npc } from './npc.js';
import { damp, hyp, rnd, pick } from './util.js';
const { sin, cos, abs, min, max, PI } = Math;
const mk = (f) => { let v; return () => v ||= f(); };
/* Halle: innen hell, Leuchten strahlen. Maske im Modell: Terminal 28 x 80, Hangar 26 x 26, Bruecke ganz */
const halle = (name, maske, k) => mk(() => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: .9, side: THREE.DoubleSide, shadowSide: THREE.BackSide }), U = { uInn: m.userData.u = { value: 1 } }; m.onBeforeCompile = function (s) { THREE.Material.prototype.onBeforeCompile.call(this, s); Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vRm; varying vec3 vLp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRm = uv; vLp = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vRm; varying vec3 vLp; uniform float uInn;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = max(.05, vRm.x);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vRm.y;').replace('#include <emissivemap_fragment>', `{ vec3 p = vLp; float in_ = ${maske}; float hell = smoothstep(.90, .96, min(min(vColor.r, vColor.g), vColor.b)) * step(vRm.x, .2) * step(vRm.y, .1); totalEmissiveRadiance += diffuseColor.rgb * (in_ * ${k} * vec3(1., .95, .88) + hell * vec3(1., .93, .82) * uInn); }`); }; m.customProgramCacheKey = () => 'halle' + name; return m; });
const HT = halle('te', 'step(abs(p.x), 14.3) * step(abs(p.z), 40.2) * step(p.y, 8.3 + 2.7 * sin(3.14159 * (p.x + 24.) / 46.) - .03)', '.34'), HB = halle('br', 'step(2.88, p.y) * step(p.y, 5.3)', '.30'), HH = halle('ha', 'step(abs(p.x), 13.05) * step(abs(p.z), 13.) * step(p.y, 4.4 + 5.15 * sqrt(max(0., 1. - p.z * p.z / 169.)))', '.20');
const glas = mk(() => new THREE.MeshPhysicalMaterial({ color: '#a9cdd6', roughness: .03, metalness: 0, transparent: true, opacity: .20, envMapIntensity: 2.4, depthWrite: false, side: THREE.DoubleSide }));
const netz = (k, m, g, sch = true) => { const q = new THREE.Mesh(model(k), m); q.castShadow = sch; q.receiveShadow = true; q.layers.enable(1); g.add(q); return q; };
export class Flugbau {
  constructor() {
    G.flugbau = this; this.L = []; this.T = []; const t = luftTeil();
    for (const o of G.world.flugO || []) {
      const g = new THREE.Group(), e = { g, x: o.x, z: o.z, y: o.y, h: o.h, k: o.k, nah: [], fern: [], gl: [], inn: [], r: 6, d: 170 }; g.position.set(o.x, o.y, o.z); g.rotation.y = o.h; G.scene.add(g); this.L.push(e);
      if (o.k === 'te') { e.r = 42; e.d = 1400; e.nah.push(netz('fh_te', HT(), g)); e.inn.push(netz('fh_te_i', HT(), g), netz('fh_te_j', HT(), g)); const q = netz('fh_te_g', glas(), g, false); q.renderOrder = 3; q.receiveShadow = false; e.gl.push(q); this.tueren(g); this.te = e; e.innD = [26, 42, 70, 110]; }
      else if (o.k === 'to') { e.r = 12; e.d = 1600; e.nah.push(netz('fh_to', t, g)); const q = netz('fh_to_g', glas(), g, false); q.renderOrder = 3; e.gl.push(q); this.radar = netz('fh_to_r', t, g); this.radar.position.set(-2, 34.6, -1.6); }
      else if (o.k === 'ha') { e.r = 16; e.d = 1100; e.nah.push(netz('fh_ha', HH(), g)); e.inn.push(netz('fh_ha_i', HH(), g)); e.innD = [30, 45, 70, 90]; }
      else if (o.k === 'br') { e.r = 12; e.d = 700; e.nah.push(netz('fh_br', HB(), g)); const q = netz('fh_br_g', glas(), g, false); q.renderOrder = 3; e.gl.push(q); }
      else if (o.k === 'tr') { e.nah.push(netz('fh_tr', t, g)); e.d = 220; }
      else if (o.k === 'flieger') { const l = luftLack('fl', '#c8202a', '#f2f2ee', 0); for (const k of ['fl_teil', 'fl_t_teil']) e.nah.push(netz(k, t, g)); for (const k of ['fl_lack', 'fl_t_lack', 'fl_klap', 'fl_quer', 'fl_hoeh', 'fl_seit']) e.nah.push(netz(k, l, g)); for (const k of ['fl_t_teil', 'fl_t_lack', 'fl_klap', 'fl_quer', 'fl_t_glas']) { const q = netz(k, k.includes('glas') ? luftGlas() : k === 'fl_t_teil' ? t : l, g); q.scale.x = -1; (k.includes('glas') ? e.gl : e.nah).push(q); } for (const k of ['fl_glas', 'fl_t_glas']) e.gl.push(netz(k, luftGlas(), g, false)); const p = netz('fl_prop', t, g); p.position.set(0, 1.05, 2.69); e.nah.push(p); e.d = 90; }
      else { e.nah.push(netz('fz_' + o.k, t, g)); if (o.k !== 'klein' && o.k !== 'gpu') e.fern.push(netz('fz_' + o.k + '_f', t, g)); e.d = o.k === 'klein' ? 120 : 260; e.near = [22, 34, 55, 90]; }
      g.updateMatrixWorld(true); g.traverse(q => { if (q !== this.radar && !q.userData.tor) q.matrixAutoUpdate = false; });
    }
    this.tick(0, true);
  }
  /* Schiebetueren aus Glas mit Rahmen */
  tueren(g) { const R = new THREE.MeshStandardMaterial({ color: '#39424a', roughness: .4, metalness: .7 }), T = [...TERM.tw.map(z => [-14, z, 1.9]), ...TERM.to.map(z => [14, z, 1.7])]; for (const [x, z, b] of T) { const e = { x, z, b, k: 0, f: [] }; for (const s of [-1, 1]) { const q = new THREE.Group(), w = b - .02, gl = new THREE.Mesh(new THREE.BoxGeometry(.03, 2.3, w - .1), glas()); gl.renderOrder = 3; gl.position.y = 1.33; q.add(gl); for (const [y, h, d, zz] of [[.22, .1, w, 0], [2.52, .1, w, 0], [1.37, 2.4, .06, w / 2 - .03], [1.37, 2.4, .06, -w / 2 + .03]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(.06, h, d), R); m.position.set(0, y, zz); m.castShadow = true; q.add(m); } q.position.set(x + s * .05, 0, z + s * b / 2); q.userData.tor = 1; q.traverse(o => o.userData.tor = 1); g.add(q); e.f.push([q, s]); } this.T.push(e); } }
  tick(dt, fest) {
    const C = G.camera.position, P = G.player.h?.pos || C, q = G.quality, w = [.6, .8, 1, 1.3][q], n = G.night || 0; HT().userData.u.value = HB().userData.u.value = HH().userData.u.value = 1.1 + n * .9;
    for (const e of this.L) { const d = max(0, hyp(C.x - e.x, C.z - e.z, C.y * .5) - e.r), on = d < e.d * w; if (e.g.visible !== on) e.g.visible = on; if (!on) continue; const f = e.fern.length && d > e.near[q]; for (const m of e.nah) m.visible = !f; for (const m of e.fern) m.visible = f; for (const m of e.gl) m.visible = d < 260; for (const m of e.inn) m.visible = d < e.innD[q]; }
    if (this.radar) this.radar.rotation.y += dt * 1.5; const D = hyp(P.x - TERM.x, P.z - TERM.z); if (D < 80 || fest) for (const t of this.T) { const auf = this.nahTor(t, P); if (auf !== t.auf && !fest) { t.auf = auf; if (D < 40) G.audio.play?.('tor', .25, { x: TERM.x + t.x, z: TERM.z + t.z }); } t.k = damp(t.k, auf ? 1 : 0, 5, dt); for (const [g, s] of t.f) g.position.z = t.z + s * (t.b / 2 + t.k * (t.b - .15)); }
    this.leute(D);
  }
  nahTor(t, P) { const X = TERM.x + t.x, Z = TERM.z + t.z; if (P.y < 2.5 && abs(P.x - X) < 3.2 && abs(P.z - Z) < 2.8) return true; for (const m of this.gaeste || []) if (!m.gone && abs(m.h.pos.x - X) < 2.5 && abs(m.h.pos.z - Z) < 2.5) return true; return false; }
  /* Personal und Reisende, nur wenn Jamy in der Naehe ist */
  leute(D) {
    if (D < 75 && !this.gaeste && !G.cine.on && !G.noSpawn) { const L = this.gaeste = [], X = TERM.x, Z = TERM.z, N = (x, z, h, o = {}) => { const m = new Npc(X + x, Z + z, { h, fixed: true }); m.keep = true; if (o.y) m.h.pos.y = m.gy = o.y; L.push(m); return m; }; for (const k of [0, 2, 4].slice(0, q3(1, 2, 3, 3))) N(-3.1, -35.4 + k * 3.5, -PI / 2); N(-8.5, 3.4, -PI / 2); N(9.3, 29.6, -PI / 2); N(9.3, 36, -PI / 2); N(10.2, -18.4, -PI / 2); if (G.quality) { N(12.9, TERM.br - 3, -PI / 2, { y: 2.905 }); N(-5.6, -31.7, PI / 2); N(-5.5, -24.6, PI / 2); N(-6.9, 23, PI / 2); N(6.2, 36.4, PI / 2); } if (G.quality > 1) for (let i = 0; i < 5; i++) N(rnd(-11, 3), rnd(-12, 1), rnd(6)); }
    else if (D > 105 && this.gaeste) { for (const m of this.gaeste) if (!m.gone) m.remove(); this.gaeste = null; }
  }
}
const q3 = (...a) => a[G.quality]; void pick; void min; void sin; void cos;
