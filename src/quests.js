/* Kalles Auftraege fuehren durch Version 1. */
import { G } from './state.js';
import { PLACES } from './world.js';
import { euro } from './util.js';
const at = k => () => PLACES[k];
export const QUESTS = [
  { t: 'Sammle 6 Pfandflaschen', d: 'Schau an Mülleimern, in Höfen und im Park', p: () => `${Math.min(6, G.player.bottles)} / 6`, ok: () => G.player.bottles >= 6, say: 'Kalle: Morgen! Fünf Euro und ein Schlafsack? Fang klein an: Sammel Pfand.' },
  { t: 'Bring das Pfand zum Automaten', d: 'Am SPÄTI 24, folge der Markierung', at: at('pfand'), ev: 'pfand', say: 'Kalle: Sauber. Der Automat steht am Späti, gleich gegenüber.', pay: 10 },
  { t: 'Kauf dir im Späti etwas zu essen', d: 'Hunger kostet Ausdauer', at: at('shop'), ev: 'eat', say: 'Kalle: Mit leerem Magen rennt keiner weit.' },
  { t: 'Steig in deine Rostlaube', d: 'Sie steht am Lager. Gib Gas, bis der Motor anspringt', at: () => G.player.own, ev: 'start', say: 'Kalle: Dein Schrotthaufen steht am Lager. Manchmal springt er sogar an.' },
  { t: 'Fahr zu Mara auf den Schrottplatz', d: 'Lass dein Auto reparieren', at: at('mara'), ev: 'repair', say: 'Kalle: Mara schraubt besser als jeder andere hier. Sag ihr Grüße.', pay: 25 },
  { t: 'Kauf eine Maske im Späti', d: 'Wer nicht erkannt wird, wird nicht gesucht', at: at('shop'), ev: 'mask', say: 'Mara: Läuft wieder! Und falls es mal brenzlig wird: Der Späti verkauft Masken.' },
  { t: 'Verdiene 100 € und kauf die Garage', d: 'Pfand, Beute oder Autos für Mara – deine Wahl', p: () => `${euro(Math.min(100, G.player.money))} / 100 €`, at: at('garage'), ev: 'garage', say: 'Kalle: Im Garagenhof ist eine frei. Hundert Euro, dann hast du ein Dach.' },
  { t: 'Tune dein Auto an der Werkbank', d: 'Park die Rostlaube in deiner Garage', at: at('garage'), ev: 'tune', say: 'Kalle: Dein eigenes Reich! Jetzt mach was aus der Karre.' },
  { t: 'Verdiene insgesamt 1.000 €', d: 'Das Viertel gehört dir', p: () => `${euro(G.player.earned)} / 1.000 €`, ok: () => G.player.earned >= 1000, say: 'Kalle: Ab jetzt läuft dein eigener Hustle.' },
  { t: 'Version 1 geschafft', d: 'Die Innenstadt folgt in Version 2', ok: () => false, say: 'Kalle: Vom Schlafsack zum König vom Rostviertel. Die Brücke zur Innenstadt macht bald auf.' },
];
export class Quest {
  constructor() { this.i = 0; }
  get q() { return QUESTS[this.i]; }
  show(first) { G.ui.quest(this.q.t, this.q.d, this.q.p?.()); if (first && this.q.say) G.ui.say(this.q.say, 7); }
  talk() { G.audio.play('ui'); G.ui.say(this.q.say || 'Kalle: Mach weiter so.', 6); }
  on(ev) { if (ev === this.q.ev) this.next(); }
  update() { if (this.q.ok?.()) this.next(); const s = this.q.p?.(); if (s !== this.ls) { this.ls = s; this.show(); } }
  next() { const q = this.q; if (this.i >= QUESTS.length - 1) return; this.i++; G.audio.play('quest'); G.ui.big('Auftrag erledigt', q.t); if (q.pay) G.later(1.2, () => G.player.gain(q.pay, 'Kalle steckt dir was zu')); this.ls = null; G.later(2.2, () => this.show(true)); G.save.write(); }
  target() { const a = this.q.at?.(); return a ? { x: a.x, z: a.z } : null; }
}
