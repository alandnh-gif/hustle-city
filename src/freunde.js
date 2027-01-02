/* Freundschaften: mit Mia und Joe etwas unternehmen. Je enger die Freundschaft, desto mehr helfen sie dir. Stand in G.stats.fr (0 bis 100) */
import { G } from './state.js';
import { PLACES } from './world.js';
import { Npc } from './npc.js';
import { humanGeo, CAST } from './human.js';
import { angelPlaetze } from './angeln.js';
import { korbPlatz } from './basket.js';
import { hyp } from './util.js';
export const NAME = { mia: 'Mia', joe: 'Joe' };
export const fr = k => (G.stats.fr ||= { mia: 0, joe: 0 })[k] || 0;
/* [ab wann, was] */
export const BONI = { mia: [[25, 'Tuning und Lack sind 10 % billiger'], [55, 'Mia repariert dein Auto jedes Mal, wenn du es rufst'], [100, 'Tuning 20 % billiger und 1.000 € für dein nächstes Projekt']], joe: [[25, 'Dein Pfand ist 25 % mehr wert'], [55, 'Joe kocht für dich: im Lager gratis satt und gesund'], [100, 'Joe zeigt dir, wie man durchhält: 20 mehr Ausdauer']] };
export const rabatt = () => fr('mia') >= 100 ? .8 : fr('mia') >= 25 ? .9 : 1, pfandMehr = () => fr('joe') >= 25 ? 1.25 : 1, flickt = () => fr('mia') >= 55;
const ANG = () => { const p = G.player; return angelPlaetze().slice().sort((a, b) => hyp(a[0] - p.x, a[1] - p.z) - hyp(b[0] - p.x, b[1] - p.z))[0]; };
/* Kennung: [Name, Text, Ort, Auftrag] */
export const TUN = {
  bowling: ['Bowling spielen', 'In der Halle beim Flughafen', () => ({ x: PLACES.bowling.x, z: PLACES.bowling.z }), 'bowling'], basket: ['Basketball spielen', 'Auf dem Platz im Rostviertel', () => korbPlatz(), 'basket'], angeln: ['Angeln gehen', 'Am Wasser', () => { const q = ANG(); return { x: q[0], z: q[1], y: q[2], h: q[3] }; }, 'angeln'],
  sonne: ['Zusammen aufs Meer schauen', 'Am Aussichtspunkt', () => ({ x: PLACES.sunset.x, z: PLACES.sunset.z, h: 0 }), null], suppe: ['Suppe am Feuer', 'Im Lager', () => ({ x: PLACES.joe.x - 2, z: PLACES.joe.z + 1.4, h: 1.9 }), null] };
export const FUER = { mia: ['bowling', 'basket', 'sonne'], joe: ['angeln', 'bowling', 'suppe'] };
const REDE = {
  mia: { los: ['Mia: Abgemacht! Ich mach nur schnell die Hände sauber.', 'Mia: Endlich mal raus hier. Wir sehen uns dort!'], da: ['Mia: Da bist du ja! Ich dachte schon, du drückst dich.'], gut: ['Mia: Das hat richtig gutgetan. Danke, Jamy.', 'Mia: Nächstes Mal gewinne ich. Versprochen!'],
    sonne: [['Mia: Weißt du noch, wie dein Auto hier beim ersten Mal angesprungen ist?', 'Mia: Ich hab damals gedacht, die Karre schafft es nicht bis zur Ecke.', 'Mia: Und jetzt schau dir an, wo wir sitzen.'], ['Mia: Mein Vater hat mir hier das Schrauben beigebracht. An einem alten Außenborder.', 'Mia: Er hat immer gesagt: Erst zuhören, dann schrauben. Das gilt auch für Menschen.']] },
  joe: { los: ['Joe: Oh, das ist schön. Ich geh schon mal vor, langsam.', 'Joe: Da sag ich nicht nein. Bis gleich, Junge.'], da: ['Joe: Ah, da bist du. Ich hab dir einen Platz freigehalten.'], gut: ['Joe: So ein Tag ist mehr wert als Geld.', 'Joe: Danke, Junge. Das machen wir wieder.'],
    suppe: [['Joe: Nimm dir eine Schüssel. Heute ist sogar eine Kartoffel drin.', 'Joe: Früher hatte ich einen Tisch für zwölf Leute. Und niemanden, der sich gesetzt hat.', 'Joe: Heute hab ich eine Kiste und dich. Ich bin besser dran.'], ['Joe: Weißt du, warum ich Flaschen sammle? Weil man dabei Leute trifft.', 'Joe: Manche schauen weg. Aber ein paar schauen hin. Du hast hingeschaut.']] } };
const pick = L => L[Math.random() * L.length | 0];
export const V = { an: null };                 /* laufende Verabredung: { k, a, n: Figur, o: Ort } */
const sag = t => G.quest.say ? G.quest.say(t) : G.ui.say(t);
export function verabreden(k, a) {
  absagen(); const o = TUN[a][2](), d = a === 'bowling' ? 2.4 : 1.5, h = o.h ?? 0; let x = o.x + Math.cos(h) * d, z = o.z - Math.sin(h) * d; if (o.y != null) for (const [s, r] of [[1, 1.5], [-1, 1.5], [1, 1.1], [-1, 1.1], [0, -1.5], [.7, -1.2], [-.7, -1.2]]) { const q = s ? r : 0, v = s ? 0 : r, X = o.x + Math.cos(h) * q * s + Math.sin(h) * v, Z = o.z - Math.sin(h) * q * s + Math.cos(h) * v; if (Math.abs(G.world.ground(X, Z, o.y + .5) - o.y) < .15 && !G.world.push(X, Z, .3, o.y + .2, o.y + 1.6)) { x = X; z = Z; break; } } const n = new Npc(x, z, { geo: humanGeo(CAST[k]), fixed: a === 'sonne' ? 'low' : true, h }); if (o.y != null) { n.gy = n.h.pos.y = o.y; } n.keep = true; n.nach = dt => { const s = G.spiel, p = s?.punkte ?? 0; if (V.p != null && p > V.p) { V.freu = 1.6; } V.p = p; V.freu = Math.max(0, (V.freu || 0) - dt); n.h.pose = V.freu > 0 ? 'laugh' : null; n.h.a.dance = V.freu > .6 ? 1 : 0; n.h.f.smile = .8; };
  V.an = { k, a, n, o, t: G.t, da: 0 }; if (G.folk[k]) G.folk[k].off = true; G.way = { x: o.x, z: o.z }; sag(pick(REDE[k].los)); G.ui.toast(`${NAME[k]} wartet dort auf dich. Der Weg ist auf der Karte`, 'good'); G.audio.play('msg');
}
export function absagen() { if (!V.an) return; const n = V.an.n, f = G.folk[V.an.k]; if (f) f.off = false; if (n && !n.gone) n.remove(); V.an = null; }
/* wird beim Start eines Auftrags gefragt */
export const mitWem = k => { const v = V.an; if (!v || TUN[v.a][3] !== k) return null; if (k === 'bowling') v.n.h.mesh.visible = false, v.n.off = true; return v.k; };
export function geschafft(k, gut) { const v = V.an; if (!v || TUN[v.a][3] !== k) return; punkte(v.k, 10 + (gut ? 4 : 0)); v.n.off = false; G.later(2.5, () => sag(pick(REDE[v.k].gut))); G.later(9, () => { if (V.an === v) absagen(); }); v.fertig = 1; }
export function punkte(k, n) { const F = G.stats.fr ||= { mia: 0, joe: 0 }, alt = fr(k), tag = G.imp?.tag || 0, h = G.stats.frT ||= {}; if (h[k] === tag) n = Math.max(2, Math.round(n / 3)); h[k] = tag; F[k] = Math.min(100, alt + n); G.ui.pop(`Freundschaft mit ${NAME[k]}: ${F[k]} %`); for (const [a, t] of BONI[k]) if (alt < a && F[k] >= a) { G.later(3, () => G.ui.big(`${NAME[k]}: Freundschaft ${a} %`, t)); G.audio.play('win'); if (a === 100) { if (k === 'mia') G.player.gain(1000, 'Von Mia'); else { G.player.stMax = Math.min(220, G.player.stMax + 20); } } } G.ach?.(); G.save.write(); }
export function freundTick() { const v = V.an; if (!v) return; const p = G.player, D = hyp(p.x - v.o.x, p.z - v.o.z); if (!v.da && D < 9 && !p.car) { v.da = 1; if (!v.fertig) sag(pick(REDE[v.k].da)); } if (v.n.gone || G.quest.q.who === v.k && !v.fertig && G.quest.busy) { absagen(); return; } if (v.fertig && D > 70 || G.t - v.t > 1500) absagen(); }
export const freundWeg = n => V.an?.k === n;
export function freundActs(add) {
  const p = G.player; if (G.jobs.cur || G.spiel || G.room && !V.an) return; const v = V.an;
  if (v && !TUN[v.a][3] && !v.fertig) add(v.n.h.pos.x, v.n.h.pos.z, 2.6, v.a === 'sonne' ? 'Zu Mia setzen' : 'Suppe mit Joe essen', () => reden(v), .8);
  if (!v) for (const k of ['mia', 'joe']) { const n = G.folk[k]; if (!n || n.off || G.quest.q.who === k || G.quest.busy || (G.quest.main.ch || 1) < (k === 'mia' ? 3 : 1)) continue; const q = n.h.pos; if (Math.abs(q.y - p.y) < 1.5) add(q.x, q.z, 2.3, `Mit ${NAME[k]} etwas machen`, () => { G.freundK = k; G.ui.open('freund'); }, -.3); if (k === 'joe' && fr('joe') >= 55 && p.food < 90) add(q.x, q.z, 2.3, 'Joes Suppe essen', () => p.work(1.6, () => { p.food = 100; p.hp = 100; G.audio.play('eat'); G.ui.pop('Satt und gesund'); }), -.2); }
}
function reden(v) { const p = G.player, L = pick(REDE[v.k][v.a]); v.fertig = 1; p.h.h = v.o.h ?? 0; p.emote = 'sitz'; const T = 4.6 * L.length; L.forEach((t, i) => G.later(.3 + i * 4.6, () => sag(t))); p.work(T, () => { p.emote = null; if (v.a === 'suppe') p.food = 100; p.hp = Math.min(100, p.hp + 40); punkte(v.k, 12); G.later(1.5, () => sag(pick(REDE[v.k].gut))); G.later(8, () => { if (V.an === v) absagen(); }); }); }
G.freunde = { fr, punkte, V, verabreden, absagen };
