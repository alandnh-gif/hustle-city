/* Erfolge: kleine Ziele mit Belohnung. Jeder Eintrag: [Kennung, Name, Aufgabe, Geld, Pruefung -> [Stand, Ziel], Zusatz] */
import { G } from './state.js';
import { RESTO, meine } from './tuning.js';
import { FIRMEN } from './imperium.js';
import { SIDE } from './plot.js';
import { STEPS } from './story.js';
import { ORTE } from './reise.js';
import { JOBS } from './jobs.js';
import { HBAND } from './hund.js';
import { euro } from './util.js';
const P = () => G.player, S = () => G.stats, verdient = n => () => [P().earned, n], st = (k, n) => () => [S()[k] || 0, n], ja = f => () => [f() ? 1 : 0, 1], bits = n => { let c = 0; for (n >>= 1; n; n >>= 1) c += n & 1; return c; };
const rost = () => Math.max(0, ...meine().filter(c => c.type === 'rost').map(c => c.o.rs || 0)), jobs = () => Object.values(G.jobs.stats).reduce((a, b) => a + b, 0), offen = Object.keys(JOBS).filter(k => !JOBS[k].hid && !JOBS[k].frei);
export const ERFOLGE = [
  ['Geld', [['g100', 'Erster Hunderter', 'Verdiene 100 €', 10, verdient(100)], ['g1k', 'Tausender', 'Verdiene 1.000 €', 50, verdient(1e3)], ['g10k', 'Gut im Geschäft', 'Verdiene 10.000 €', 300, verdient(1e4)], ['g100k', 'Großverdiener', 'Verdiene 100.000 €', 2000, verdient(1e5)], ['mio', 'Erste Million', 'Verdiene 1.000.000 €', 50000, verdient(1e6), 'kette'], ['job1', 'Erster Arbeitstag', 'Schließe einen Job ab', 15, () => [jobs(), 1]], ['job25', 'Malocher', 'Schließe 25 Jobs ab', 400, () => [jobs(), 25]], ['jobA', 'Alleskönner', 'Mach jeden Job einmal', 600, () => [offen.filter(k => G.jobs.stats[k]).length, offen.length]]]],
  ['Autos', [['rost1', 'Da geht noch was', 'Räum deine Rostkarre aus', 20, () => [Math.min(1, rost()), 1]], ['rost', 'Rostkarre restauriert', 'Mach alle Schritte der Restaurierung', 3000, () => [rost(), RESTO.length - 1]], ['auto3', 'Fuhrpark', 'Besitze 3 Autos', 300, () => [meine().length, 3]], ['auto8', 'Sammler', 'Besitze 8 Autos', 4000, () => [meine().length, 8]], ['v200', 'Tiefflieger', 'Fahr 150 km/h', 200, () => [Math.round(S().vmax || 0), 150]], ['rennen', 'Erster im Ziel', 'Gewinne ein Rennen', 150, st('sieg', 1)], ['nacht', 'König der Nacht', 'Gewinne 3 Nachtrennen', 900, st('siegN', 3)]]],
  ['Bruno', [['hund', 'Ein neuer Freund', 'Lerne Bruno kennen', 10, ja(() => G.dog)], ['strei', 'Kraulmeister', 'Streichle Bruno 25 Mal', 100, st('pet', 25)], ['best', 'Beste Freunde', 'Freundschaft mit Bruno auf 100 %', 500, () => [Math.round(G.dog?.freund || 0), 100], 'neon'], ['hpf', 'Spürnase', 'Bruno findet 20 Flaschen', 150, st('hundPfand', 20)], ['hband', 'Gut gekleidet', 'Besitze 4 Halsbänder', 100, () => [G.dog?.baender.length || 0, 4]]]],
  ['Stadt', [['pf25', 'Flaschensammler', 'Sammle 25 Pfandflaschen', 20, st('pfand', 25)], ['pf200', 'Pfandkönig', 'Sammle 200 Pfandflaschen', 300, st('pfand', 200)], ['ort8', 'Entdecker', 'Entdecke 8 Orte', 80, () => [G.reise.k.size, 8]], ['ortA', 'Kennt jede Ecke', 'Entdecke alle Orte', 800, () => [G.reise.k.size, Object.keys(ORTE).length]], ['reise', 'Stammgast', 'Nimm 10 Mal Taxi oder Bus', 100, st('reise', 10)], ['tief', 'Tiefseetaucher', 'Tauche 3 Meter tief', 60, () => [Math.round((S().tief || 0) * 10) / 10, 3]], ['radio', 'Musikfan', 'Hör in alle 6 Sender rein', 40, () => [bits(S().radio || 0), 6]], ['kratz', 'Ups', 'Mach 50 Sachen kaputt', 50, st('kaputt', 50)]]],
  ['Kampf und Flucht', [['block', 'Eiserne Deckung', 'Blocke 25 Schläge', 80, st('block', 25)], ['perf', 'Im richtigen Moment', 'Blocke 10 Schläge perfekt', 150, st('perfekt', 10)], ['fl1', 'Weg war ich', 'Entkomme der Police', 40, st('flucht', 1)], ['fl4', 'Phantom', 'Entkomme der Police bei 4 Sternen', 600, st('flucht4', 1)]]],
  ['Geschichte', [['k3', 'Es geht los', 'Erreiche Kapitel 3', 50, () => [G.quest.main.ch, 3]], ['k6', 'Mittendrin', 'Erreiche Kapitel 6', 200, () => [G.quest.main.ch, 6]], ['ende', 'Durchgespielt', 'Erlebe das Ende der Geschichte', 5000, ja(() => G.quest.i >= STEPS.length - 1)], ['side', 'Hilfsbereit', 'Schaffe alle Nebenmissionen', 1500, () => [Object.keys(G.quest.f.side || {}).length, Object.keys(SIDE).length]], ['f1', 'Selbstständig', 'Kauf deine erste Firma', 100, () => [G.imp.hat().length, 1]], ['fA', 'Imperium', 'Besitze alle Firmen', 5000, () => [G.imp.hat().length, Object.keys(FIRMEN).length]], ['rico', 'Ricos Ende', 'Nimm Rico alle Reviere ab', 3000, () => [5 - G.imp.macht(), 5]]]],
  ['Fotos', [['fo1', 'Bitte lächeln', 'Mach dein erstes Foto', 20, st('foto', 1)], ['foB', 'Hundefotograf', 'Fotografiere Bruno', 40, st('fotoHund', 1)], ['foA', 'Autofotograf', 'Fotografiere 5 verschiedene Automodelle', 150, () => [(S().fotoAuto || []).length, 5]]]]];
export const ALLE = ERFOLGE.flatMap(g => g[1]);
export class Erfolge {
  constructor() { this.k = new Set(); this.q = []; this.zT = 0; this.t = 1; this.neu = true; }
  stand() { return [...this.k]; } laden(a) { for (const k of a || []) this.k.add(k); }
  stand1(e) { try { const [a, b] = e[4](); return [Math.min(a, b), b]; } catch { return [0, 1]; } }
  lohn(e) { const p = P(); p.money += e[3]; if (e[5] && G.dog && !G.dog.baender.includes(e[5])) G.dog.baender.push(e[5]); else if (e[5] && !G.dog) (this.spaeter ||= []).push(e[5]); }
  pruefe() {
    if (!G.running || G.cine.on || P().gone) return; const L = ALLE.filter(e => !this.k.has(e[0]) && (([a, b]) => a >= b)(this.stand1(e))); if (!L.length) { this.neu = false; return; } for (const e of L) { this.k.add(e[0]); this.lohn(e); }
    /* aus einem alten Spielstand: alles auf einmal nachtragen statt zwanzig Meldungen */
    if (this.neu && L.length > 2) this.q.push([`${L.length} Erfolge nachgetragen`, 'Das hast du früher schon geschafft', L.reduce((s, e) => s + e[3], 0)]); else for (const e of L) this.q.push([e[1], e[2], e[3], e[5]]); this.neu = false; G.save.write();
  }
  tick(dt) {
    const p = P(), s = G.stats, c = p.car; if (c && !c.boat && !c.flug) { const v = Math.abs(c.vf || 0) * 3.6; if (v > (s.vmax || 0) && v < 500) s.vmax = v; } if (p.swim && p.tiefe > (s.tief || 0)) s.tief = p.tiefe; if (this.spaeter && G.dog) { for (const k of this.spaeter) if (!G.dog.baender.includes(k)) G.dog.baender.push(k); this.spaeter = null; }
    if ((this.t -= dt) < 0) { this.t = 2; this.pruefe(); } if (this.zT > 0) { this.zT -= dt; if (this.zT < .4) document.getElementById('erf').className = ''; return; } const m = !G.cine.on && !p.gone && this.q.shift(); if (!m) return; this.zT = 5.2; const e = document.getElementById('erf'), hb = m[3] && HBAND.find(b => b[0] === m[3]); e.innerHTML = `<svg viewBox="0 0 24 24"><path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1 5 3.500 5M17 6h3c0 3-1 5-3.500 5M12 14v4M8 20h8"/></svg><div><small>Erfolg</small><b>${m[0]}</b><span>${m[1]}</span></div><em>+${euro(m[2])}${hb ? `<br>${hb[1]}` : ''}</em>`; e.className = 'on'; G.audio.play('quest'); G.ui.cash(m[2]);
  }
  menue() { return `<p class="hint" style="margin-top:0">${this.k.size} von ${ALLE.length} geschafft</p>` + ERFOLGE.map(([n, L]) => `<h3>${n}</h3>` + L.map(e => { const ok = this.k.has(e[0]), [a, b] = this.stand1(e); return `<div class="erf ${ok ? 'ok' : ''}"><b>${e[1]}</b><small>${e[2]}</small><em>${ok ? 'geschafft' : euro(e[3])}</em>${ok || b === 1 ? '' : `<i><u style="width:${a / b * 100}%"></u></i><span>${b > 999 ? euro(Math.floor(a)) : a} / ${b > 999 ? euro(b) : b}</span>`}</div>`; }).join('')).join(''); }
}
