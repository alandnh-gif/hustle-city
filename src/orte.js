/* Alle Orte der Karte: ein Symbol je Art, Liste rechts auf der grossen Karte, Wegpunkt auf Knopfdruck */
import { G } from './state.js';
import { PLACES as P } from './world.js';
import { ORTE, HALT } from './reise.js';
import { hyp, clamp } from './util.js';
import { angelPlaetze } from './angeln.js';
import { korbPlatz } from './basket.js';

/* Symbole: 24x24, f = gefuellt, sonst Linie */
const Z = {
  ich: ['f', 'M12 2l7 19-7-4-7 4z'], ziel: ['f', 'M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 4.500a2.6 2.6 0 1 1 0 5.2 2.6 2.6 0 0 1 0-5.200z'],
  auto: ['f', 'M5 11l2-5.500C7.3 4.6 8 4 9 4h6c1 0 1.7.6 2 1.500L19 11c1.2.3 2 1.2 2 2.500V18h-1.500v2h-3v-2h-9v2h-3v-2H3v-4.500C3 12.2 3.8 11.3 5 11zm2.4-.3h9.200L15.2 6.500H8.800zM7 15.700a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.600zm10 0a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.600z'],
  haus: ['f', 'M12 3L2 11.500h3V21h5.500v-6h3v6H19v-9.500h3z'], schluessel: ['l', 'M14.5 9.500a5 5 0 0 1 6-6l-3 3 .5 2.5 2.5.5 3-3M14.5 9.500L4 20M14.5 9.500a5 5 0 0 0 5 2M4 20l-1-3 9-9'],
  werkzeug: ['l', 'M15 4a5 5 0 0 0-1 7L4 20l2 1.500L16 12a5 5 0 0 0 5-6l-3 2.500L15.5 7zM4 4l5 5'], schere: ['l', 'M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8.5 8L21 19M8.5 16L21 5'],
  hemd: ['f', 'M8 3L2 7l2.5 5L7 11v10h10V11l2.5 1L22 7l-6-4a4 4 0 0 1-8 0z'], verkauf: ['l', 'M3 20V9l9-5 9 5v11M6 20v-5l1.5-3h9L18 15v5M6 16h12'], tropfen: ['l', 'M5 20v-4l1.5-4h11L19 16v4M5 17h14M7 3v4M12 2v5M17 3v4'],
  tasche: ['f', 'M7 8V7a5 5 0 0 1 10 0v1h3l1 13H3L4 8zm2 0h6V7a3 3 0 0 0-6 0z'], besteck: ['l', 'M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21V3c-3 1-4 4-4 8 0 2 1 3 4 3'], brot: ['l', 'M4 12c-2-4 2-7 8-7s10 3 8 7v7H4zM9 9v3M14 9v3'],
  handy: ['l', 'M7 2h10v20H7zM10 19h4'], maschine: ['l', 'M4 3h16v18H4zM4 8h16M12 18.500a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM7 5.500h2'], waffe: ['f', 'M2 6h19v4h-2l-1 2h-5l-1 3H9.500L8 20H3l2-9H2z'],
  kreuz: ['f', 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z'], euro: ['l', 'M19 6a8 8 0 1 0 0 12M3 10h11M3 14h10'], diamant: ['l', 'M6 4h12l4 6-10 11L2 10zM2 10h20M9 10l3 11 3-11-3-6z'], stern: ['f', 'M12 2l3 7 7 .6-5.4 4.700L18.3 22 12 17.8 5.7 22l1.7-7.700L2 9.6 9 9z'],
  note: ['f', 'M8 4l12-2v14a3.5 3.5 0 1 1-2-3.200V7L10 8.300V19a3.5 3.5 0 1 1-2-3.200z'], flagge: ['l', 'M5 22V3h15l-3 5 3 5H5M5 8h12M11 3v10'], tanke: ['l', 'M4 21V4h10v17M4 21h10M6.5 7h5v4h-5zM14 12h2.500v5a2 2 0 0 0 4 0V8l-3-3'], bus: ['l', 'M4 4h16v14H4zM4 12h16M7 18v3M17 18v3M7.5 15h1M15.5 15h1'],
  taxi: ['l', 'M9 6V3h6v3M4 12l2-5h12l2 5v7H4zM4 13h16M7 16h1M16 16h1'], boot: ['l', 'M3 14h18l-3 6H6zM12 3v11M12 4l7 8h-7'], schild: ['f', 'M12 2l9 3v7c0 5-4 8-9 10-5-2-9-5-9-10V5zm0 5l-1.5 3-3.3.4 2.4 2.3-.6 3.3 3-1.6 3 1.6-.6-3.3 2.4-2.3-3.3-.4z'], park: ['l', 'M4 3h16v18H4zM9 18V7h4a3 3 0 0 1 0 6.500H9'],
  kiste: ['l', 'M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5M12 13v9'], zelt: ['l', 'M2 20L12 4l10 16zM12 12l-4 8M12 12l4 8'], person: ['f', 'M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM3 22c0-5 4-8 9-8s9 3 9 8z'], villa: ['l', 'M2 20h20M4 20V10h16v10M2 10l10-6 10 6M8 20v-6M12 20v-6M16 20v-6'], becher: ['l', 'M6 3h12l-2 18H8zM7 9h10'],
  flieger: ['f', 'M10.500 2.500a1.500 1.500 0 0 1 3 0V9l8 5v2.500l-8-2.500v4.500l2.500 2V22L12 21l-4 1v-1.500l2.500-2V14l-8 2.500V14l8-5z'], heli: ['l', 'M2 4h17M10.500 4v4M4 13c0-3 2.500-5 6-5s7 2 7 6H7c-2 0-3-.3-3-1zM17 11h5v-2M6 19h10M8 14v5M13 14v5'], fallschirm: ['l', 'M3 11a9 9 0 0 1 18 0zM3 11l8 8M21 11l-8 8M9 11l2.500 8M15 11l-2.500 8M10.500 19h3v3h-3z'],
  ball: ['l', 'M12 2.500a9.500 9.500 0 1 0 .01 0zM2.500 12h19M12 2.500v19M5.300 5.300c3.500 3.500 3.500 10 0 13.400M18.700 5.300c-3.500 3.500-3.500 10 0 13.400'], kegel: ['f', 'M12 1.500a3 3 0 0 1 3 3c0 2-1 2.500-1 4s3 5 3 8.500c0 2.500-1 4-2 5.500H9c-1-1.500-2-3-2-5.500C7 13.500 10 10 10 8.500s-1-2-1-4a3 3 0 0 1 3-3z'], hantel: ['l', 'M2 9v6M5 6v12M8 4.500v15M16 4.500v15M19 6v12M22 9v6M8 12h8'], angel: ['l', 'M3 21L15 4c2-3 6-2 6 2v6M21 12a2.500 2.500 0 1 1-4 2M3 21l3-.5'],
  berg: ['f', 'M1 21L9 5l4 7 3-4 7 13z'], markt: ['l', 'M3 9l2-5h14l2 5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0zM5 12v9h14v-9'], kamera: ['l', 'M3 7h12v10H3zM15 11l6-3v8l-6-3M6 21h6M9 17v4'], scheune: ['l', 'M3 21V10l9-7 9 7v11zM8 21v-8h8v8M8 13l8 8M16 13l-8 8'], pille: ['l', 'M5 12l7-7a5 5 0 0 1 7 7l-7 7a5 5 0 0 1-7-7zM8.5 8.500l7 7'] };
const PA = {}; export const pfad = k => PA[k] ||= new Path2D(Z[k][1]);
export const svg = (k, c) => `<svg viewBox="0 0 24 24"><path style="${Z[k][0] === 'f' ? `fill:${c};stroke:none;fill-rule:evenodd` : `fill:none;stroke:${c};stroke-width:2.2;stroke-linejoin:round;stroke-linecap:round`}" d="${Z[k][1]}"/></svg>`;

const W = '#f4efe6', GR = '#7ce08a', BL = '#7db8ff', PI = '#ff6aa8', GO = '#ffc53d', RO = '#ff7a6b', TU = '#39e0d2';
/* [Name, Symbol, Farbe, Orte] */
let L = null; const e1 = q => q && [q.x, q.z];
const SH = { essen: ['Essen und Trinken', 'besteck', GO], back: ['Bäckerei', 'brot', GO], mode: ['Kleidungsladen', 'hemd', PI], friseur: ['Friseur', 'schere', W], waffen: ['Waffenladen', 'waffe', W], technik: ['Technik und Handy', 'handy', BL], wasch: ['Waschsalon', 'maschine', BL], werk: ['Werkstatt', 'werkzeug', W], markt: ['Kiosk und Supermarkt', 'tasche', RO], schmuck: ['Juwelier', 'diamant', TU], apotheke: ['Apotheke', 'pille', RO] };
function bau() {
  const w = G.world, R = k => w.rooms[k]?.out, A = (n, z, c, ...o) => { const q = o.flatMap(v => Array.isArray(v) && Array.isArray(v[0]) ? v : [v]).filter(Boolean).map(v => Array.isArray(v) ? v : e1(v)); if (q.length) L.push({ n, z, c, o: q }); }; L = [];
  A('Deine Garage', 'haus', GR, P.garage); A('Wohnwagen am Strand', 'zelt', GR, P.camper); A('Deine Wohnung', 'haus', GR, R('wohnung')); A('Mias Schrottplatz', 'werkzeug', GO, P.mia);
  A('Autohaus', 'verkauf', TU, P.autohaus); A('Autowaschanlage', 'tropfen', BL, P.wash); A('Tankstelle', 'tanke', RO, P.tankeW); A('Parkhaus', 'park', BL, P.parkhaus);
  for (const k in SH) A(SH[k][0], SH[k][1], SH[k][2], ...w.shops.filter(s => s.kind === k).map(s => [(s.door || [s.x])[0], (s.door || [0, s.z])[1], s.name.toLowerCase().replace(/(^|[ -])([a-zäöü])/g, (m, a, b) => a + b.toUpperCase())]));
  A('Bank', 'euro', GO, R('bank')); A('Krankenhaus', 'kreuz', RO, R('klinik') || P.klinik); A('Police-Wache', 'schild', BL, P.wache); A('Taxizentrale', 'taxi', GO, P.taxi); A('Nordsee Logistik', 'kiste', GO, P.depot); A('Altes Lager', 'kiste', '#d9b45b', P.fire); A('Lagerhaus 7', 'kiste', '#d9b45b', P.lager7); A('Büro im Turm', 'villa', BL, R('buero') || P.tower);
  A('Club 88', 'note', PI, R('club')); A('Bühne', 'note', PI, P.stage, P.stage2); A('Festplatz Skyline', 'stern', GO, P.fest); A('Rennstart', 'flagge', W, P.race); A('Nachtrennen', 'flagge', PI, P.nacht); A('Bootssteg', 'boot', BL, w.bootsteg || w.icons.filter(i => i[0] === 'B' && i[3] === '#7ad0ff').map(i => [i[1], i[2]]));
  A('Gym Eisenherz', 'hantel', RO, P.gym); A('Bowlinghalle', 'kegel', PI, P.bowling); if (w.korb) A('Basketballplatz', 'ball', '#ff9a4a', korbPlatz()); A('Jetski-Steg', 'boot', TU, G.jetPlatz); A('Angelplatz', 'angel', BL, ...angelPlaetze().map(q => [q[0], q[1]]));
  A('Flughafen', 'flieger', BL, P.flughafen); A('Fliegerclub', 'flieger', GO, P.klub); A('Tower mit Aussicht', 'villa', BL, P.kanzel); A(G.player.flug?.pad ? 'Dein Landeplatz' : 'Landeplatz zu verkaufen', 'heli', GR, P.pad); A('Fallschirm-Zielscheibe', 'fallschirm', PI, P.ziel);
  A('Marktplatz Weststadt', 'markt', GO, P.markt); A('Gasthof', 'besteck', GO, R('gasthof')); A('Bergdorf', 'berg', GR, P.dorf); A('Scheune', 'scheune', '#d9b45b', R('scheune') || P.scheune); A('Ricos Villa', 'villa', GO, P.tor || P.villa); A('Kroneninsel', 'stern', GO, P.insel); A('Inselpavillon', 'kamera', W, P.pavillon); A('Auffahrt Inselautobahn', 'auto', BL, [[555, 104]]); A('Aussichtspunkt', 'kamera', W, P.sunset);
  A('Bushaltestelle', 'bus', GO, ...HALT.map(h => [h.x, h.z, ORTE[h.id]?.[0]])); for (const e of G.extraOrte || []) A(...e);
}
export const orte = () => (L || bau(), L);
/* dazu, was sich bewegt: du, dein Auto, Bruno, die Aufgabe */
export function liste() {
  const p = G.player, M = [{ n: 'Jamy', z: 'ich', c: GR, o: [[p.x, p.z]] }], q = G.jobs.cur ? G.jobs.target() : G.quest.target(); if (q) M.push({ n: G.jobs.cur ? 'Job-Ziel' : 'Aufgabe', z: 'ziel', c: GO, o: [[q.x, q.z]] });
  if (G.way) M.push({ n: 'Wegpunkt', z: 'ziel', c: PI, o: [[G.way.x, G.way.z]] }); const F = [p.own, ...(p.flotte || [])].filter((c, i, a) => c && a.indexOf(c) === i); if (F.length) M.push({ n: F.length > 1 ? 'Deine Autos' : 'Dein Auto', z: 'auto', c: GR, o: F.map(c => [c.x, c.z]) });
  return [...M, ...orte()];
}
/* ein Symbol zeichnen; fertige Bildchen werden wiederverwendet */
const SP = {};
export function symbol(x, k, c, a, b, px, rot, an) {
  const id = k + c + !!an; let s = SP[id]; if (!s) { s = SP[id] = document.createElement('canvas'); s.width = s.height = 72; const g = s.getContext('2d'); g.scale(3, 3); g.beginPath(); g.roundRect(1, 1, 22, 22, 6.5); g.fillStyle = an ? '#fff' : 'rgba(14,11,24,.92)'; g.fill(); g.lineWidth = 1.2; g.strokeStyle = an ? '#14101f' : c; g.stroke(); g.translate(4.6, 4.6); g.scale(.617, .617); g.fillStyle = g.strokeStyle = an ? '#14101f' : c; g.lineWidth = 2.5; g.lineJoin = g.lineCap = 'round'; Z[k][0] === 'f' ? g.fill(pfad(k), 'evenodd') : g.stroke(pfad(k)); }
  const r = (an ? 15 : 10.5) * px; if (!rot) x.drawImage(s, a - r, b - r, r * 2, r * 2); else { x.save(); x.translate(a, b); x.rotate(-rot); x.drawImage(s, -r, -r, r * 2, r * 2); x.restore(); }
}
/* Liste bedienen */
export const wahl = { i: -1, j: 0 };
export const html = () => liste().map((e, i) => `<button data-a="ort" data-v="${i}" class="${wahl.i === i ? 'an' : ''}"><span>${e.o[wahl.j]?.[2] && wahl.i === i ? e.o[wahl.j][2] : e.n}</span>${e.o.length > 1 ? `<em>${wahl.i === i ? wahl.j + 1 + '/' : ''}${e.o.length}</em>` : ''}${svg(e.z, wahl.i === i ? '#14101f' : e.c)}</button>`).join('');
export const aktuell = () => { const e = liste()[wahl.i]; return e && { ...e, p: e.o[wahl.j] || e.o[0] }; };
function zeig(ui) { const o = document.getElementById('orte'), s = o.scrollTop; o.innerHTML = html(); o.scrollTop = s; const b = o.children[wahl.i]; if (b) { const t = b.offsetTop - o.clientHeight / 2; if (b.offsetTop < s + 8 || b.offsetTop + b.offsetHeight > s + o.clientHeight - 8) o.scrollTop = t; } document.getElementById('wegB').disabled = wahl.i < 0; const a = aktuell(); if (a) { ui.zoom = Math.max(ui.zoom, 2.6); ui.pan = [a.p[0], a.p[1]]; } ui.bigMap(); }
export const ortAct = {
  ort(i) { i = +i; const e = liste()[i], p = G.player; if (!e) return false; if (wahl.i === i) wahl.j = (wahl.j + 1) % e.o.length; else { wahl.i = i; if (e.n !== 'Dein Auto' && e.o.length > 1) { const s = [...e.o].sort((a, b) => hyp(a[0] - p.x, a[1] - p.z) - hyp(b[0] - p.x, b[1] - p.z))[0]; wahl.j = e.o.indexOf(s); } else wahl.j = 0; } G.audio.play('ui'); zeig(G.ui); return false; },
  ortWeg() { const a = aktuell(); if (!a) return false; if (a.n === 'Jamy') return false; G.way = { x: a.p[0], z: a.p[1] }; G.ui.rT = 0; G.audio.play('quest'); G.ui.toast(`Wegpunkt: ${a.p[2] || a.n}`, 'good'); wahl.i = -1; zeig(G.ui); G.ui.zoom = 1; G.ui.bigMap(); return false; },
};
/* Nah-Auswahl per Antippen der Karte */
export function treffer(x, z, r) { let b = null, d = r; liste().forEach((e, i) => e.o.forEach((o, j) => { const l = hyp(o[0] - x, o[1] - z); if (l < d && e.n !== 'Jamy') { d = l; b = [i, j]; } })); if (!b) return false; [wahl.i, wahl.j] = b; G.audio.play('ui'); zeig(G.ui); return true; }
addEventListener('keydown', e => { if (!G.ui || G.ui.kind !== 'map') return; const n = liste().length, k = e.code; if (k === 'ArrowDown' || k === 'ArrowUp' || k === 'Tab') { e.preventDefault(); ortAct.ort(wahl.i < 0 ? (k === 'ArrowUp' ? n - 1 : 0) : clamp((wahl.i + (k === 'ArrowUp' || e.shiftKey ? n - 1 : 1)) % n, 0, n - 1)); } else if (k === 'ArrowRight' || k === 'ArrowLeft') { e.preventDefault(); if (wahl.i >= 0) { const q = liste()[wahl.i].o.length; if (k === 'ArrowLeft') wahl.j = (wahl.j + q - 2 + q) % q; ortAct.ort(wahl.i); } } else if (k === 'Enter') { e.preventDefault(); ortAct.ortWeg(); } });
