/* Kurze Erklaerungen: beim ersten Spiel Schritt fuer Schritt, spaeter je ein Tipp, wenn etwas zum ersten Mal passiert. Alles ueberspringbar. Stand in G.stats.lern (Schritt, -1 = aus) und G.stats.tipp */
import { G } from './state.js';
import { hyp, wrap } from './util.js';
const $ = i => document.getElementById(i), art = () => G.pad?.da ? 2 : G.touch ? 1 : 0, t = (pc, tou, pad) => [pc, tou, pad][art()];
let m = {}, cur = null, T = 0, wart = 0, zu = null;
/* [Titel, Text, fertig?, hoechste Dauer] */
const S = [
  ['Laufen', () => t('Mit W A S D läufst du los.', 'Zieh links auf dem Bildschirm, dann läuft Jamy.', 'Mit dem linken Stick läufst du.'), p => (m.w = (m.w || 0) + hyp(p.x - (m.x ?? p.x), p.z - (m.z ?? p.z)), m.x = p.x, m.z = p.z, m.w > 5)],
  ['Umsehen', () => t('Bewege die Maus, um dich umzuschauen.', 'Wisch rechts auf dem Bildschirm, um dich umzuschauen.', 'Mit dem rechten Stick schaust du dich um.'), () => (m.d = (m.d || 0) + Math.abs(wrap(G.yaw - (m.y ?? G.yaw))), m.y = G.yaw, m.d > 1.3)],
  ['Sprinten', () => t('Halte beim Laufen Umschalt. Der türkise Balken ist deine Ausdauer.', 'Tippe beim Laufen auf „Sprinten“. Der türkise Balken ist deine Ausdauer.', 'Drück beim Laufen den linken Stick. Der türkise Balken ist deine Ausdauer.'), (p, dt) => (m.s = (m.s || 0) + (p.h.a.speed > 4.6 ? dt : 0)) > 1.2],
  ['Springen und klettern', () => t('Leertaste. An Mauern und Zäunen kletterst du damit auch.', 'Tippe auf „Springen“. An Mauern und Zäunen kletterst du damit auch.', 'A oder ✕. An Mauern und Zäunen kletterst du damit auch.'), p => p.h.vy > 1.5 || p.climb],
  ['Aufheben, Reden, Einsteigen', () => t('Geh zu einer glitzernden Flasche und drück E.', 'Geh zu einer glitzernden Flasche und tippe auf „Aktion“.', 'Geh zu einer glitzernden Flasche und drück Y oder △.'), p => p.bottles > (m.b ??= p.bottles), 90],
  ['Dein Handy', () => t('Drück T. Dort findest du Karte, Jobs, Freunde, Nachrichten und mehr.', 'Tippe oben auf das Handy. Dort findest du Karte, Jobs, Freunde, Nachrichten und mehr.', 'Steuerkreuz nach oben. Dort findest du Karte, Jobs, Freunde, Nachrichten und mehr.'), () => !!G.menu && G.menu !== 'pause', 40],
  ['Kämpfen', () => t('Linksklick schlägt, Rechtsklick blockt. Halte den Block, wenn jemand ausholt.', '„Schlagen“ und „Blocken“. Halte den Block, wenn jemand ausholt.', 'X schlägt, LT blockt. Halte den Block, wenn jemand ausholt.'), p => p.h.a.punch >= 0 || p.block, 16],
  ['Los geht’s', () => 'Oben links steht immer deine Aufgabe. Die pinke Linie auf der Karte zeigt dir den Weg. Viel Spaß!', () => false, 9]];
/* Tipps beim ersten Mal: [Kennung, wann, Titel, Text] */
const K = [
  ['auto', p => p.car && !p.car.boat && !p.car.flug && p.car.own, 'Autofahren', () => t('W Gas, S Bremse, A und D lenken, Leertaste Handbremse. Mit E steigst du aus.', 'Links lenken, rechts Gas und Bremse. „Aktion“ steigt aus. Die Knöpfe kannst du in den Einstellungen verschieben.', 'RT Gas, LT Bremse, A Handbremse. Mit Y steigst du aus.')],
  ['stern', () => G.wanted.level > 0, 'Die Police sucht dich', () => 'Verlass den Kreis auf der Karte und lass dich nicht sehen. Dann verschwinden die Sterne. Andere Kleidung hilft.'],
  ['hunger', p => p.food < 30, 'Jamy hat Hunger', () => 'Der gelbe Balken ist fast leer. Iss etwas im Späti oder am Imbiss, sonst hast du weniger Ausdauer.'],
  ['bruno', () => G.dog && !G.dog.foe && G.dog.D < 5, 'Bruno', () => t('Halte Tab für das Auswahlrad. Dort gibst du Bruno Befehle, fütterst und streichelst ihn.', 'Halte „Rad“. Dort gibst du Bruno Befehle, fütterst und streichelst ihn.', 'Halte LB für das Auswahlrad. Dort gibst du Bruno Befehle, fütterst und streichelst ihn.')],
  ['schwimm', p => p.swim && !p.car, 'Schwimmen', () => t('Ducken taucht ab, Leertaste bringt dich hoch.', '„Ducken“ taucht ab, „Springen“ bringt dich hoch.', 'B taucht ab, A bringt dich hoch.')],
  ['boot', p => p.car?.boat, 'Auf dem Wasser', () => 'Gas und Lenken wie beim Auto. Ein Boot bremst langsam, also früh vom Gas.'],
  ['freund', () => (G.quest.main.ch || 1) > 2 && !G.wanted.level, 'Freunde', () => 'Mit Mia und Joe kannst du etwas unternehmen: Bowling, Basketball, Angeln. Das findest du im Handy unter „Freunde“. Gute Freunde helfen dir.'],
  ['villa', () => G.room?.id === 'villa' && G.player.homes.villa, 'Deine Villa', () => 'Geh zur Eingangstür: Dort kaufst du Möbel, stellst sie auf und feierst Partys.']];
function box() { let e = $('lern'); if (!e) { e = document.createElement('div'); e.id = 'lern'; e.innerHTML = '<b></b><p></p><div><i></i><button></button></div>'; $('hud').appendChild(e); e.querySelector('button').addEventListener('pointerdown', x => { x.stopPropagation(); weg(); }); } return e; }
function zeig(titel, text, a) { const e = box(); e.querySelector('b').textContent = titel; e.querySelector('p').textContent = text; e.querySelector('i').style.width = a == null ? '0' : a * 100 + '%'; e.querySelector('button').textContent = art() === 0 ? 'Überspringen: Enter' : art() === 2 ? 'Aus in den Einstellungen' : 'Überspringen'; e.classList.remove('gut'); e.classList.add('on'); document.body.classList.add('lern'); }
const aus = () => { $('lern')?.classList.remove('on', 'gut'); document.body.classList.remove('lern'); };
/* Ueberspringen: waehrend der Einfuehrung alles, sonst nur diesen Tipp */
export function weg() { if (!cur) return; if (cur.k == null) { G.stats.lern = -1; G.ui.toast('Erklärungen aus. In den Einstellungen kannst du sie wieder zeigen'); } cur = null; zu = null; aus(); wart = 4; }
export const lernAn = () => (G.stats.lern ?? 0) >= 0;
export function lernNeu() { G.stats.lern = 0; G.stats.tipp = {}; m = {}; cur = null; wart = .5; }
addEventListener('keydown', e => { if (e.code === 'Enter' && cur && G.running && !G.menu && !G.cine.on) { weg(); e.preventDefault(); } });
export function lernTick(dt) {
  const p = G.player, s = G.stats; if (s.lern === undefined) s.lern = G.quest.i > 0 || G.quest.side ? S.length : 0;
  const still = G.cine.on || p.gone || G.sicht || G.spiel || G.fadeBusy; if (still || G.menu) { if (!(cur?.k == null && G.menu)) aus(); if (still) { if (cur) cur.neu = 1; return; } }
  if (zu) { if ((zu -= dt) <= 0) { zu = null; cur = null; aus(); wart = .5; } return; } if (wart > 0) { wart -= dt; return; }
  if (s.lern < 0) return; const i = s.lern;
  if (i < S.length) { const q = S[i]; if (!cur || cur.k != null || cur.i !== i || cur.neu) { const alt = cur?.i === i; cur = { i }; if (!alt) { T = 0; } zeig(q[0], q[1](), i / (S.length - 1)); } T += dt; const ok = T > .8 && q[2](p, dt); if (ok || T > (q[3] || 60)) { s.lern++; if (ok) { const e = box(); e.classList.add('gut'); G.audio.play('ui'); } zu = ok ? 1 : .1; } return; }
  if (cur) { if (cur.neu) { cur.neu = 0; zeig(cur.a, cur.b); } T += dt; if (T > 9) { cur = null; aus(); wart = 8; } return; }
  const Z = s.tipp ||= {}; for (const [k, w, a, b] of K) if (!Z[k] && w(p)) { Z[k] = 1; cur = { k, a, b: b() }; T = 0; zeig(a, cur.b); break; }
}
