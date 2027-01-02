/* Verkehrsflugzeuge der "Krone Air": Tuer geht auf, Kabine ist begehbar; eins landet und startet regelmaessig. */
import * as THREE from 'three';
import { G } from './state.js';
import { model, modelMeta } from './models.js';
import { luftLack, luftTeil, luftGlas, kabine } from './luftlack.js';
import { damp, hyp } from './util.js';
const { sin, cos, abs, min, max, PI } = Math;
export const STAND = [{ x: 556, z: -458, h: -PI / 2 }, { x: 556, z: -408, h: -PI / 2 }], TUER = { z: 10.79, x: 1.62, y: 2.905 };
/* Punkt am Flugzeug (links +x, vorn +z) in der Welt */
export const amJet = (s, a, b) => [s.x + sin(s.h) * b + cos(s.h) * a, s.z + cos(s.h) * b - sin(s.h) * a];

/* Kollision: Rumpf, Boden, Waende, Sitze, Fluegel; nur fuer Viertel-Drehungen */
export function jetFest(W, s) {
  const B = (x0, z0, x1, z1, y0, y1, o) => { const [a, b] = amJet(s, x0, z0), [c, d] = amJet(s, x1, z1); W.solid(min(a, c), y0, min(b, d), max(a, c), y1, max(b, d), o); }, N = { cam: false }, F = TUER.y;
  B(-1.25, -9, 1.25, 13.4, 2.0, F - .4, N); B(-1.62, -7.8, 1.62, 12, F - .4, F, N); B(-1, 12, 1, 14.6, 2.2, 4.6); B(-1.1, -12.5, 1.1, -7.8, 2.9, 5.3); B(-.3, -14.6, .3, -12, 3.6, 5); B(-.2, -14.6, .2, -9, 5, 10.4);
  B(-1.75, -7.8, -1.56, 12, F, 5.1); B(1.56, -7.8, 1.75, 10.38, F, 5.1); B(1.56, 11.2, 1.75, 12, F, 5.1); B(-1.6, 11.85, 1.6, 12, F, 5.1); B(-1.6, -7.8, 1.6, -7.65, F, 5.1); B(-1.6, -7.8, 1.6, 12, 5.05, 5.4); B(1.5, 10.38, 1.75, 11.2, 4.8, 5.1);
  for (const q of [-1, 1]) { B(q * .40, -6.9, q * 1.56, 9.1, F, 4.0, N); B(q * .44, 9.55, q * 1.56, 9.69, F, 5.1, N); B(q * 1.6, -2.4, q * 5, 4, 2.05, 2.5, N); B(q * 5, -4, q * 13.6, .6, 2.45, 3.1, N); B(q * 3.95, -.2, q * 5.85, 4.2, .7, 2.5, N); B(q * 2.2, -1.7, q * 2.9, -.6, 0, 2, N); B(q * .2, -14.3, q * 5.2, -11.4, 4.4, 4.9, N); } B(-1.5, 10, -.56, 11.6, F, 5, N); B(-.3, 11.4, .3, 12.1, 0, 2, N);
}
const netz = (k, m, sch = true) => { const g = model(k), q = new THREE.Mesh(g, m); q.castShadow = sch; q.receiveShadow = true; q.layers.enable(1); return q; };
const punkt = (c, r) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), new THREE.MeshBasicMaterial({ color: c })); return m; };
export class Jet {
  constructor(s, o = {}) {
    Object.assign(this, s); this.y = s.y ?? .15; this.o = o; this.auf = 0; this.ziel = o.auf ? 1 : 0; this.pitch = 0; this.roll = 0; const g = this.g = new THREE.Group(), t = luftTeil(), l = luftLack('jt', '#0f3f8c'); G.scene.add(g);
    this.nah = [netz('jt_teil', t), netz('jt_lack', l)]; this.fern = [netz('jt_teil_f', t), netz('jt_lack_f', l)]; this.gl = netz('jt_glas', luftGlas(), false); this.gl.renderOrder = 3; this.inn = netz('jt_innen', kabine(), false); { const m = new THREE.InstancedMesh(model('jt_sitz'), kabine(), 20), M = new THREE.Matrix4(); for (let i = 0; i < 20; i++) m.setMatrixAt(i, M.makeTranslation(0, 0, 8.72 - i * .8)); m.receiveShadow = true; m.layers.enable(1); m.computeBoundingSphere(); this.inn.add(m); } g.add(...this.nah, ...this.fern, this.gl, this.inn);
    const M = modelMeta('jt').tuer, P = this.tu = new THREE.Group(), I = new THREE.Group(); P.position.set(...M); I.position.set(-M[0], 0, -M[2]); this.tt = netz('jt_t_teil', t); I.add(this.tt, netz('jt_t_lack', l)); P.add(I); g.add(P);
    this.li = [[13.72, 3.2, -3.9, '#ff3424'], [-13.72, 3.2, -3.9, '#39ff6a'], [0, 5.39, 3.2, '#ff2a1a'], [0, 1.5, .8, '#ff2a1a'], [0, 4.86, -15.2, '#ffffff']].map(([x, y, z, c]) => { const m = punkt(c, .07); m.position.set(x, y, z); g.add(m); return m; }); this.place();
  }
  place() { const g = this.g; g.position.set(this.x, this.y, this.z); g.rotation.set(-this.pitch, this.h, this.roll, 'YXZ'); }
  drin(p) { const dx = p.x - this.x, dz = p.z - this.z, b = dx * sin(this.h) + dz * cos(this.h), a = dx * cos(this.h) - dz * sin(this.h); return abs(a) < 1.7 && b > -8 && b < 12.1 && p.y > 2.4 && p.y < 5; }
  tick(dt) {
    const C = G.camera.position, d = hyp(C.x - this.x, C.z - this.z, C.y - this.y), q = G.quality, n = d < [55, 80, 130, 190][q], in_ = this.innen = this.drin(G.player.h.pos); for (const m of this.nah) m.visible = n; for (const m of this.fern) m.visible = !n; this.tu.visible = n || this.auf > .01; this.tt.visible = this.auf > .01; this.gl.visible = d < 70; this.inn.visible = in_ || d < (this.auf > .01 ? 34 : [14, 20, 26, 30][q]);
    if (abs(this.auf - this.ziel) > .002) { this.auf = damp(this.auf, this.ziel, 2.2, dt); const k = this.auf; this.tu.rotation.y = -2.62 * k; this.tu.position.x = modelMeta('jt').tuer[0] + .16 * min(1, k * 4); } const b = (G.t % 1.25) < .09; this.li[2].visible = this.li[3].visible = b && this.o.an; this.li[0].visible = this.li[1].visible = this.li[4].visible = !!this.o.an || G.env.night > .4;
  }
}
export class Jets {
  constructor() { this.L = [new Jet(STAND[0], { auf: 1 }), new Jet(STAND[1], { auf: 1 })]; G.jets = this; }
  tick(dt) { for (const j of this.L) j.tick(dt); }
}
