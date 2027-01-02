/* Schnellreise: Taxi von ueberall, Bus von Haltestelle zu Haltestelle. Nur zu Orten, an denen du schon warst */
import { her, hinH } from './biegen.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { G } from './state.js';
import { PLACES } from './world.js';
import { onRoad, nearEdge } from './layout.js';
import { spot } from './mission.js';
import { spawnCar } from './traffic.js';
import { inWest, nearSample } from './net.js';
import { propMat } from './models.js';
import { canvas, cvTex, hyp, clamp } from './util.js';

/* [Name, Ort, Haltestelle?] */
const raum = k => () => G.world.rooms[k].out, ort = k => () => PLACES[k];
export const ORTE = {
  garage: ['Deine Garage', ort('garage'), 1], mia: ['Mias Schrottplatz', ort('mia')], spaeti: ['Späti Ostkind', ort('shop')], klinik: ['Klinik', raum('klinik'), 1], wache: ['Police-Wache', ort('wache')], autohaus: ['Autohaus', ort('autohaus'), 1], wash: ['Waschstraße', ort('wash')],
  strand: ['Strandbühne', ort('stage2'), 1], camper: ['Wohnwagen am Strand', ort('camper')], plaza: ['Festplatz Skyline', ort('fest'), 1], bank: ['Bank', raum('bank')], taxi: ['Taxizentrale', ort('taxi')], club: ['Hafen und Club', raum('club'), 1], depot: ['Nordsee Logistik', ort('depot')], race: ['Rennstart am Hafen', ort('race')],
  tanke: ['Tankstelle West', ort('tankeW')], markt: ['Marktplatz Weststadt', ort('markt'), 1], gold: ['Goldmeile', raum('juwelier')], dorf: ['Bergdorf', ort('dorf'), 1], scheune: ['Scheune am Feld', raum('scheune')], villa: ['Villa am Berg', ort('tor')], insel: ['Kroneninsel', ort('insel'), 1], nacht: ['Treffpunkt Nachtrennen', ort('nacht')] };
export const HALT = [];
const frei = (x, z, r) => !onRoad(x, z) && !G.world.push(x, z, r, .3, 1.9);

export class Reise {
  constructor() { this.k = new Set(['garage']); this.t = 0; this.baue(); }
  stand() { return [...this.k]; } laden(a) { for (const k of a || []) if (ORTE[k]) this.k.add(k); }
  /* Haltestellen mit Dach, Bank und Schild, immer auf dem Gehweg und zur Strasse gedreht */
  baue() {
    for (const id in ORTE) { const o = ORTE[id]; if (!o[2]) continue; const p = o[1](); let b = null; for (let d = 6; d < 62 && !b; d += 2) for (let k = 0; k < 20 && !b; k++) { const a = k / 20 * 6.283, x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; for (const h of [0, Math.PI / 2, Math.PI, -Math.PI / 2, null]) { let H = h; if (h !== null) H = hinH(...her(x, z), h); else { const q = nearSample(x, z, 12); if (!q) continue; H = Math.atan2(q.x - x, q.z - z); } const s = Math.sin(H), c = Math.cos(H), y = G.world.height(x, z, 60); if (!onRoad(x + s * 2.6, z + c * 2.6) || !onRoad(x + s * 3.6, z + c * 3.6)) continue; if (![-1.9, -.6, .6, 1.9].every(q => [-1, .5].every(w => frei(x + c * q + s * w, z - s * q + c * w, .5) && Math.abs(G.world.height(x + c * q + s * w, z - s * q + c * w, y + 1) - y) < .12))) continue; b = { id, x, z, y, h: H }; break; } } if (b) HALT.push(b); }
    const B = (w, h, d, x, y, z, c) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); g.translate(x, y, z); g.deleteAttribute('uv'); const n = g.attributes.position.count, k = new THREE.Color(c), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }, D = '#26303a', T = '#1fa79c';
    const g = mergeGeometries([B(3.7, .09, 1.55, 0, 2.5, -.25, D), B(3.72, .16, .05, 0, 2.47, .54, T), ...[-1.72, 1.72].flatMap(x => [B(.08, 2.46, .08, x, 1.23, -.92, D), B(.07, 2.46, .07, x, 1.23, .1, D)]), B(3.4, .06, .06, 0, .35, -.92, D), B(3.4, .06, .06, 0, 2.2, -.92, D), B(2.3, .07, .42, -.3, .5, -.6, '#a8743f'), B(.07, .5, .34, -1.2, .25, -.6, D), B(.07, .5, .34, .6, .25, -.6, D), B(.07, 2.9, .07, 2.45, 1.45, .35, '#8d969c')]);
    const gl = mergeGeometries([new THREE.BoxGeometry(3.36, 1.8, .03).translate(0, 1.28, -.92), new THREE.BoxGeometry(.03, 1.8, .9).translate(-1.72, 1.28, -.42)]), gm = new THREE.MeshStandardMaterial({ color: '#9fc4c8', roughness: .05, transparent: true, opacity: .3, depthWrite: false, envMapIntensity: 1.4 });
    const [cv, x] = canvas(256, 340); x.fillStyle = '#f7d21e'; x.beginPath(); x.arc(128, 124, 116, 0, 7); x.fill(); x.lineWidth = 14; x.strokeStyle = '#0f7a43'; x.beginPath(); x.arc(128, 124, 104, 0, 7); x.stroke(); x.fillStyle = '#0f7a43'; x.font = '700 168px "Barlow Condensed",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('H', 128, 132); x.fillStyle = '#fff'; x.fillRect(20, 262, 216, 66); x.fillStyle = '#16202a'; x.font = '700 52px "Barlow Condensed",sans-serif'; x.fillText('BUS', 128, 298);
    const sm = new THREE.MeshStandardMaterial({ map: cvTex(cv), alphaTest: .5, roughness: .5, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: null, emissiveIntensity: 0 }), sg = new THREE.PlaneGeometry(.62, .82).rotateY(Math.PI / 2).translate(2.45, 2.55, .35), M = new THREE.Matrix4(), n = HALT.length; if (!n) return;
    for (const [q, m, s] of [[g, propMat, 1], [gl, gm, 0], [sg, sm, 1]]) { const I = new THREE.InstancedMesh(q, m, n); HALT.forEach((h, i) => I.setMatrixAt(i, M.makeRotationY(h.h).setPosition(h.x, h.y, h.z))); I.castShadow = !!s; I.receiveShadow = true; I.frustumCulled = false; I.matrixAutoUpdate = false; G.scene.add(I); }
    for (const h of HALT) { const s = Math.sin(h.h), c = Math.cos(h.h), P = (a, b) => [h.x + c * a + s * b, h.z - s * a + c * b]; for (const [a0, a1, b0, b1, H] of [[-1.75, 1.75, -1, -.85, 2.5], [-1.45, .85, -.85, -.4, .55]]) { const r = Math.abs(Math.sin(2 * h.h)) > .2 ? 6 : 1; for (let i = 0; i < r; i++) { const A = P(a0 + (a1 - a0) * i / r, b0), B2 = P(a0 + (a1 - a0) * (i + 1) / r, b1); G.world.solid(A[0], h.y, A[1], B2[0], h.y + H, B2[1], { cam: false }); } } h.vor = P(0, .7); G.world.icons.push(['BUS', h.x, h.z, '#f7d21e']); }
  }
  tick(dt) { if ((this.t -= dt) > 0) return; this.t = .7; const p = G.player; if (!p || G.cine.on || p.gone || G.room && 0) return; for (const k in ORTE) if (!this.k.has(k)) { const o = ORTE[k][1](); if (o && hyp(o.x - p.x, o.z - p.z) < 34) { this.k.add(k); if (!G.quest.busy || 1) G.ui.toast(`Neuer Ort: ${ORTE[k][0]}. Du kannst jetzt mit Taxi und Bus hinfahren`); G.audio.play('msg'); G.ach?.(); break; } } }
  halt() { const p = G.player; let b = null, d = 1e9; for (const h of HALT) { const l = hyp(h.x - p.x, h.z - p.z); if (l < d) { d = l; b = h; } } return b && { ...b, d }; }
  preis(k, bus) { const o = ORTE[k][1](), p = G.player, D = hyp(o.x - p.x, o.z - p.z); return bus ? 3 : Math.round(6 + D * .028); }
  nein() { const p = G.player; return G.wanted.level ? 'Nicht, solange dich die Police sucht' : G.room ? 'Geh erst nach draußen' : p.car ? 'Steig erst aus' : p.swim ? 'Nicht im Wasser' : G.jobs.cur ? 'Beende erst deinen Job' : G.quest.busy ? 'Nicht während einer Mission' : p.act || p.climb || p.hidden || !p.h.ground ? 'Gerade nicht' : p.fightNear || G.peds.some(n => n.state === 'fight' && n.D < 15) ? 'Nicht im Kampf' : null; }
  los(k, bus) {
    const w = this.nein(), p = G.player; if (w) { G.ui.toast(w, 'bad'); G.audio.play('no'); return; } if (G.fadeBusy || !this.k.has(k)) return; const o = ORTE[k][1](), D = hyp(o.x - p.x, o.z - p.z); if (D < 30) { G.ui.toast('Du bist schon da'); return; } const h = bus && HALT.find(q => q.id === k); if (bus && (!h || this.halt()?.d > 9)) return; if (!p.pay(this.preis(k, bus))) return;
    p.gone = true; G.audio.play(bus ? 'bus' : 'horn'); G.audio.play('door'); const min = Math.max(6, D / (bus ? 9 : 14) / 4), s = bus ? { x: h.vor[0], z: h.vor[1], y: h.y } : spot(o.x, o.z, .6, 22, o.y), T = `${bus ? 'Mit dem Bus' : 'Mit dem Taxi'}: ${ORTE[k][0]}`;
    G.fade(T, 2.6, () => { G.hour = (G.hour + min / 60) % 24; p.food = Math.max(8, p.food - min * .03); p.tp(s.x, s.z, bus ? h.h : Math.atan2(o.x - s.x, o.z - s.z) || 0); if (s.y !== undefined && p.h.pos) p.h.pos.y = s.y; G.dog?.nachholen(); G.env.update(0, true); G.camSnap = true; G.audio.play('startup'); if (!bus) this.taxiWeg(s); }, () => { p.gone = false; G.stats.reise = (G.stats.reise || 0) + 1; G.ach?.(); G.save.write(); }, `${Math.round(min)} Minuten später`);
  }
  /* das Taxi faehrt nach dem Absetzen weiter */
  taxiWeg(s) { try { if (inWest(s.x, s.z)) { const q = nearSample(s.x, s.z, 26); if (q && !G.cars.some(c => hyp(c.x - q.x, c.z - q.z) < 7)) spawnCar('limo', '#e8b51c', { e: q.e, d: 1, s: q.s }, { taxi: true }); return; } const e = nearEdge(s.x, s.z); if (!e) return; if (e.d > 30 || G.cars.some(c => hyp(c.x - e.x, c.z - e.z) < 8)) return; spawnCar('limo', '#e8b51c', e.i, e.j, e.a ? [0, 1] : [1, 0], clamp(e.t, 12, 58), { taxi: true }); } catch (x) { console.warn('Taxi', x); } }
  menue() {
    const w = this.nein(), H = this.halt(), amH = H && H.d < 9, L = Object.keys(ORTE).filter(k => this.k.has(k)), bus = this.art === 'bus', p = G.player, wo = k => { const o = ORTE[k][1](); return hyp(o.x - p.x, o.z - p.z); }, z = L.filter(k => !bus || HALT.some(h => h.id === k)).filter(k => wo(k) > 30).sort((a, b) => wo(a) - wo(b)); return { L: z.map(k => [k, ORTE[k][0], wo(k), this.preis(k, bus)]), zu: w || (bus && !amH ? H ? `Der Bus fährt nur an Haltestellen ab. Die nächste ist ${Math.round(H.d)} m entfernt.` : 'Keine Haltestelle' : ''), bus, n: L.length, N: Object.keys(ORTE).length, H };
  }
  acts(add) { for (const h of HALT) add(h.vor[0], h.vor[1], 2.2, 'Busfahrplan', () => { this.art = 'bus'; G.ui.open('reise'); }, -.2); }
}
