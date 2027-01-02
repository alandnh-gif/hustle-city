/* Nachrichten: Radio und Handy berichten über das, was Jamy wirklich getan hat.
   G.meldung(art, daten) kommt aus dem Spiel. Gesprochen wird eine feste Meldung, aufs Handy kommt der genaue Text. */
import { G } from './state.js';
import { euro } from './util.js';
const pick = L => L[Math.random() * L.length | 0];
/* [gesprochen im Radio, Text fürs Handy] */
export const NEWS = {
  bank: [['Überfall auf die Stadtbank! Der Täter ist mit einer vollen Tasche entkommen. Die Police bittet um Hinweise.', d => `Stadtbank ausgeraubt! Es fehlen ${euro(d.w)}. Vom Täter fehlt jede Spur.`]],
  alarm: [['In der Stadtbank ist der Alarm losgegangen. Bitte meiden Sie die Innenstadt.', () => 'Alarm in der Stadtbank. Die Police sperrt die Straße.']],
  flucht: [['Wilde Verfolgungsjagd in Rustcrown City. Der Fahrer hat am Ende die ganze Police abgehängt.', d => `Verfolgungsjagd mit ${d.l} Sternen. Der Fahrer ist weg, die Police ist ratlos.`], ['Die Police sucht weiter nach einem Mann, der ihr heute einfach davongelaufen ist.', () => 'Gesucht: Ein Mann läuft der Police einfach davon.']],
  fisch: [['Ein Angler aus Rustcrown City hat einen richtig dicken Fisch gefangen. Herzlichen Glückwunsch!', d => `Jamy zieht ${d.n} aus dem Wasser: ${Math.round(d.L)} cm!`]],
  korb: [['Auf dem Basketballplatz gibt es einen neuen Rekord. Der Mann heißt Jamy, und er trifft einfach alles.', d => `Neuer Rekord auf dem Court: Jamy holt ${d.p} Punkte.`]],
  bowl: [['Die Bowlinghalle meldet einen neuen Rekord. Die Pins hatten heute keine Chance.', d => `Bowling-Rekord: Jamy räumt ${d.p} Punkte ab.`]],
  gym: [['Im Gym Eisenherz staunen alle über einen Mann namens Jamy. Solche Arme sieht man hier selten.', () => 'Eisenherz: Jamy ist kaum wiederzuerkennen. Diese Muskeln!']],
  rennen: [['Neuer Sieger auf der Rennstrecke! Jamy war schneller als alle anderen.', () => 'Jamy gewinnt das Rennen. Die Konkurrenz sieht nur Rücklichter.']],
  flug: [['Ein neuer Pilot am Himmel über Rustcrown City. Winken Sie ruhig mal nach oben!', () => 'Jamy hebt ab: Erster Flug über der Stadt.']],
  firma: [['Ein junger Unternehmer kauft sich durch die Stadt. Seine Freunde nennen ihn einfach Jamy.', d => `Jamy übernimmt: ${d.n}. Was kommt als Nächstes?`]],
  villa: [['Die Villa auf dem Hügel hat einen neuen Besitzer. Die Nachbarn freuen sich schon auf die erste Party.', () => 'Neuer Besitzer in der Villa auf dem Hügel: Jamy.']],
  party: [['Das war eine Party! Auf dem Hügel wurde gestern bis zum Morgen getanzt.', d => `Party in der Villa: ${d.n} Gäste, und keiner wollte heim.`]],
  hund: [['Und jetzt etwas fürs Herz: Ein Mann und sein Hund Bruno sind in der ganzen Stadt beliebt.', () => 'Bruno ist Hund des Monats. Sein Mensch heißt Jamy.']],
  k4: [['Ein Werkstattbesitzer namens Viktor Falk investiert in junge Leute aus dem Rostviertel. Klingt fast zu schön.', () => 'Falk sucht junge Fahrer. Fragen stellt er nicht gern.']],
  k7: [['Großeinsatz der Police im Rostviertel. Ein junger Mann hat über Nacht alles verloren.', () => 'Razzia im Rostviertel. Ein junger Mann verliert alles.']],
  k11: [['Im Rostviertel hat es in der Nacht gebrannt. Die Nachbarn sagen: Das war kein Unfall.', () => 'Brand im Rostviertel. Die Nachbarn glauben nicht an einen Unfall.']],
  k12: [['Zwölf Bagger für das Rostviertel? Die Bäckerei Krume hat geheime Pläne gedruckt, und alle reden darüber.', () => 'Geheime Pläne: Wer will das Rostviertel abreißen?']],
  k13: [['Viktor Falk packt aus. Die Police spricht von Briefen, die eine sehr reiche Familie betreffen.', () => 'Falk packt aus: Briefe belasten reiche Familie.']],
  k14: [['Eine junge Mechanikerin ist wieder zu Hause. Ihre Freunde haben sie selbst gefunden, und zwar aus der Luft.', () => 'Mia ist wieder da! Freunde retten sie mit dem Hubschrauber.']],
  k15: [['Nach vielen Jahren haben sich in Rustcrown City ein Vater und seine Tochter wiedergefunden. Manchmal sind Nachrichten auch schön.', () => 'Vater und Tochter finden sich nach vielen Jahren wieder.']],
  k17: [['Ein Rennen quer durch die ganze Stadt! Der Mann in der Rostlaube soll gewonnen haben.', () => 'Jamy schlägt den schnellsten Fahrer der Insel.']],
  k18: [['Achtung, der Wetterdienst warnt: Heute Nacht kommt der größte Sturm seit vierzig Jahren.', () => 'Sturmwarnung! Bitte bleiben Sie heute Nacht zu Hause.']],
  sturm: [['Der Strom ist weg, das Wasser steigt. Bleiben Sie zu Hause, und helfen Sie Ihren Nachbarn.', () => 'Stromausfall im Rostviertel. Das Klinikum nimmt alle auf.']],
  k19: [['Der Sturm ist vorbei, und niemand fehlt. Das Klinikum bedankt sich bei einem Mann mit einem Hund.', () => 'Nach dem Sturm: Niemand fehlt. Danke, Jamy!']],
  k20: [['Das Rostviertel gehört wieder allen! Helena Kron ist verhaftet, und die Stadt feiert bis zum Morgen.', () => 'Helena Kron verhaftet. Das Rostviertel gehört allen!']],
  k10: [['Viktor Falk ist am Ende. Die Stadt atmet auf, und alle reden über einen Mann: Jamy.', () => 'Falk ist am Ende. Die Stadt spricht über Jamy.']],
};
const WANN = { korb: d => d.rek, bowl: d => d.rek, gym: d => d.neu, fisch: d => d.L > 55 || Math.random() < .12, flucht: d => d.l >= 3 }, RUHE = { fisch: 240, flucht: 90 }, zuletzt = {}; let Q = [], t0 = 0;
export const radioNews = () => { while (Q.length && G.t - Q[0].t > 420) Q.shift(); return Q.shift() || null; };
export const gibtNews = () => Q.length > 0;
export function meldung(k, d = {}) {
  const L = NEWS[k]; if (!L || WANN[k] && !WANN[k](d) || G.t - (zuletzt[k] ?? -999) < (RUHE[k] || 20)) return; zuletzt[k] = G.t; const q = pick(L); Q.push({ txt: q[0], t: G.t }); if (Q.length > 3) Q.shift();
  const s = G.stats.news ||= []; G.later(Math.max(4, t0 - G.t + 4), () => { const x = q[1](d); s.unshift(x); if (s.length > 12) s.pop(); G.ui.message('Rustcrown News', x); }); t0 = Math.max(t0, G.t) + 12;
}
/* Kapitel der Geschichte */
export const kapitelNews = ch => { const k = 'k' + (G.quest.main.id === 'frei' ? 20 : ch - 1), s = G.stats.nk ||= {}; if (NEWS[k] && !s[k]) { s[k] = 1; meldung(k); } };
G.meldung = meldung;
