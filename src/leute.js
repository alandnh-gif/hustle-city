/* Menschen in den Gebaeuden: Patienten, Aerzte, Gaeste, Angestellte. Sie erscheinen, wenn Jamy in die Naehe kommt (R.leute aus rooms.js) */
import { G } from './state.js';
import { Npc, copGeo } from './npc.js';
import { humanGeo, randomLook } from './human.js';
import { rng, hyp, damp } from './util.js';
import { uebung } from './muskeln.js';
const { sin, PI, max, min } = Math, geo = new Map(), MAX = [3, 5, 9, 13];
const r = rng(4711), ROLLE = {
  klinik: () => ({ ...randomLook(r, {}), stil: 'kittel', u: r() < .5 ? 3 : 0, l: 0, fit: 1, w: .2, sl: 1, offen: '#4fa3a8', top: r() < .5 ? '#eef2f2' : '#4fa3a8', pants: '#4fa3a8', shoes: '#f2f4f4', vest: null, skirt: null, leg: null, cap: null, suit: false }),
  bank: () => ({ ...randomLook(r, {}), u: 6, suit: true, l: 3, fit: 1, w: .1, top: '#23304a', pants: '#1d2740', shoes: '#17181b', vest: null, skirt: null, leg: null, cap: null, offen: null, kurz: 0, sl: 1 }),
  bar: () => ({ ...randomLook(r, {}), u: 3, fit: 1, l: 0, w: .2, top: '#17181b', offen: '#8a1f5a', pants: '#17181b', shoes: '#17181b', vest: null, skirt: null, leg: null, cap: null, sl: .45 }),
  gym: () => ({ ...randomLook(r, {}), u: 0, sl: r() < .6 ? 0 : .22, fit: 0, l: 2, w: .5, top: r.pick(['#ff7a1a', '#17181b', '#2f8a9a', '#c8372d']), pants: '#1d1f24', shoes: '#e8ecee', vest: null, skirt: null, leg: null, cap: null, suit: false, offen: null }),
};
const GAST = { klinik: 0, bank: 1, club: 2 };
function look(s, R, i) { const k = s.l || 'gast', n = i % 3, key = (k === 'gast' ? 'g' + (i + R.id.length * 5) % 17 : k + n); if (k === 'police') return copGeo(i); if (!geo.has(key)) geo.set(key, k === 'gast' ? G.geos[(i * 7 + R.id.length * 5) % G.geos.length] : humanGeo(ROLLE[k]())); return geo.get(key); }
let akt = null, L = [], wt = 0, offen = [];
const weg = () => { for (const n of L) n.remove(); L = []; offen = []; akt = null; };
export const leuteIn = () => L;
/* alle im Raum in Deckung schicken */
export const inDeckung = (t = 12) => { for (const n of L) n.angst = max(n.angst || 0, t); };
function einer(R, s, i) {
  const q = s.p === 'bett' ? .8 : 0, F = R.at(s.u, s.v + q), n = new Npc(F[0], F[1], { fixed: s.p === 'sitz' ? 'sit' : true, h: s.a + R.a, geo: look(s, R, i) }); const y = R.y + (s.p === 'bett' ? .52 : 0); n.gy = y; n.h.pos.set(F[0], y, F[1]); n.y0 = y; n.leut = s; n.raum = R; n.h0 = n.h.h = s.a + R.a; n.ph = i * 1.7; n.max = n.hp = 60; n.h.mesh.visible = false;
  if (s.p === 'tanz' || s.p === 'dj') n.doing = 'dance'; if (s.p === 'bett') n.doing = 'lie';
  n.nach = dt => { const h = n.h, a = h.a; if (n.state === 'down' || n.state === 'up' || n.dead) return; h.pos.y = y + h.lift; if (G.t - (G.shots ?? -99) < .4 && hyp(n.h.pos.x - G.player.x, n.h.pos.z - G.player.z) < 24) n.angst = 14; if (n.angst > 0) { n.angst -= dt; h.f.brow = 1; h.f.open = .4; if (s.p !== 'bett' && s.p !== 'sitz') { h.pose = 'kneel'; n.doing = null; a.hands = damp(a.hands, 1, 6, dt); } return; } if (n.warAngst !== (n.angst > 0)) { n.warAngst = false; } if (h.pose === 'kneel') { h.pose = null; n.doing = s.p === 'tanz' || s.p === 'dj' ? 'dance' : null; } a.hands = damp(a.hands, 0, 6, dt); h.f.smile = .35; h.f.brow = 0; h.f.open = 0;
    if (s.p === 'bett') { a.lie = 1; h.f.lid = i % 2 ? 1 : 0; } else if (s.p === 'steh') { a.talk = s.l && n.D < 4 && sin(G.t * .3 + n.ph) > .2 ? 1 : 0; a.work = s.l && n.D > 4 && sin(G.t * .21 + n.ph) > .1 ? 1 : 0; } else if (!['sitz', 'tanz', 'dj'].includes(s.p)) uebung(n, s.p, dt); };
  L.push(n); return n;
}
export function leuteTick(dt) {
  const P = G.player; if ((wt -= dt) < 0) { wt = .4; let b = null, l = 30; if (P.y < 200 || G.room) for (const k in G.world.rooms) { const R = G.world.rooms[k]; if (!R.leute?.length || Math.abs(R.y - P.y) > 7) continue; const d = G.room === R ? 0 : max(0, hyp(R.x - P.x, R.z - P.z) - 3); if (d < l - (akt === R ? 4 : 0)) { l = d; b = R; } }
    if (b !== akt) { weg(); akt = b; if (b) offen = b.leute.map((s, i) => [s, i]).filter(([s]) => !s.wenn || s.wenn()).slice(0, MAX[G.quality]); } }
  if (akt && offen.length && !G.cine.on) { const [s, i] = offen.shift(); einer(akt, s, i); }
  for (const n of L) if (n.gone) L.splice(L.indexOf(n), 1);
}
void GAST; void PI; void min;
