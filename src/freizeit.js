/* Freizeit: gemeinsame Grundlage fuer Angeln, Basketball und Bowling.
   G.spiel = laufendes Spiel. Es bekommt die Eingaben (druck = Taste gehalten, los = gerade losgelassen, tipp = gerade gedrueckt) und kann Jamy und die Kamera selbst fuehren. */
import * as THREE from 'three';
import { G } from './state.js';
import { clamp } from './util.js';
const $ = i => document.getElementById(i);
export const B = { druck: false, tipp: false, los: false, mx: 0, mz: 0, sprint: 0 };
let war = false;
/* Eingaben abgreifen. Gibt true zurueck, wenn Jamy sich nicht selbst bewegen darf. */
export function spielEin(I) {
  const s = G.spiel; if (!s) { war = false; return false; } const d = !!(I.fire || I.up || I.jumpP || I.punchP || I.gasT > .4 && !G.touch && 0); B.tipp = d && !war; B.los = !d && war; B.druck = d; war = d; B.mx = I.mx; B.mz = I.mz; B.sprint = I.sprint;
  I.punchP = I.fire = I.jumpP = I.block = I.crouchP = I.dodgeP = I.reloadP = I.wpnP = false; I.up = I.wheel = 0; for (let i = 0; i < 10; i++) I['w' + i] = false; return !!s.fest;
}
/* Anzeige: Balken mit gruenem Bereich und Zeiger */
export const messer = {
  an: false,
  zeig(v, a = 0, b = 0, text = '', art = '') { const e = $('mess'); if (!this.an) { this.an = true; e.classList.add('on'); } e.dataset.art = art; const z = $('messZ').style, p = $('messP').style; z.left = clamp(a, 0, 1) * 100 + '%'; z.width = clamp(b - a, 0, 1) * 100 + '%'; p.left = clamp(v, 0, 1) * 100 + '%'; $('messF').style.transform = `scaleX(${clamp(v, 0, 1)})`; if (this.t !== text) $('messT').textContent = this.t = text; },
  aus() { if (this.an) { this.an = false; $('mess').classList.remove('on'); } }
};
let knopf = null;
export function beginn(s, name) { G.spiel = s; war = true; document.body.classList.add('spiel'); knopf = name; const e = $('puT'); if (e) e.textContent = name; }
export function knopfText(t) { if (t === knopf) return; knopf = t; const e = $('puT'); if (e) e.textContent = t; }
export const knopfAktiv = () => G.spiel ? knopf : null;
export function schluss() { G.spiel = null; messer.aus(); document.body.classList.remove('spiel'); const e = $('puT'); if (e) e.textContent = 'Schlagen'; }
/* Bauteile */
const mk = new Map();
export const stoff = (c, r = .5, m = 0, x = {}) => { const k = c + r + m + JSON.stringify(x); if (!mk.has(k)) mk.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...x })); return mk.get(k); };
export const teil = (g, m, p, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; q.layers.enable(1); p?.add(q); return q; };
