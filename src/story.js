import { kapitelNews } from './nachrichten.js';
/* Die Geschichte: Kapitel 1 bis 3 (4 bis 10 in plot.js), Aufgaben, Entscheidungen und alle Zwischensequenzen. */
import * as THREE from 'three';
import { G } from './state.js';
import { PLACES as P } from './world.js';
import { Car, newPlate } from './vehicles.js';
import { nah, ueber, zwei, fahrt, kreis, auto } from './cine.js';
import { euro, hyp, Geo } from './util.js';
import { goTo, deliver, tour, fight, collect, spot } from './mission.js';
import { SCENES2, STEPS2, SIDE } from './plot.js';
import { SCENES3, STEPS3 } from './plot3.js';
import { SCENES4, STEPS4 } from './plot4.js';
import { SCENES5, MEHR, einbauen } from './plot5.js';
const PI = Math.PI, at = k => () => P[k], ph = () => G.player.h.pos;
export const CH = ['', 'Ganz unten', 'Das Schrottauto', 'Die Garage', 'Erstes großes Geld', 'Ricos Angebot', 'Verrat', 'Alles verloren', 'Die neue Crew', 'Der große Coup oder das große Geschäft', 'Die Villa', 'Neider', 'Die reiche Insel', 'Falks Geheimnis', 'Mia in Gefahr', 'Joes Vergangenheit', 'Ricos Rückkehr', 'Alles auf eine Karte', 'Der große Plan', 'Die Nacht des Sturms', 'König von Rustcrown'];
let bagM, walletM; const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 });
export const prop = { bag: () => bagM ||= (() => { const g = new Geo(); g.box(0, -.16, .03, .2, .24, .1, '#e9e2d2'); g.box(0, -.12, .082, .12, .08, .005, '#ff5a3c'); return new THREE.Mesh(g.build(), mat); })(), wallet: () => walletM ||= (() => { const g = new Geo(); g.box(0, -.09, .04, .11, .02, .085, '#6b3a20'); g.box(0, -.078, .04, .1, .006, .075, '#7fae7a'); return new THREE.Mesh(g.build(), mat); })() };
let guiM; export const guitar = () => guiM ||= (() => { const g = new Geo(); g.loft([{ p: [0, -.02, -.05], a: .19, b: .045, col: '#8a4a22' }, { p: [0, -.02, .05], a: .19, b: .045, col: '#c9843f' }], { seg: 20, axis: 'z' }); g.loft([{ p: [.24, .06, -.045], a: .14, b: .14, col: '#8a4a22' }, { p: [.24, .06, .05], a: .14, b: .14, col: '#c9843f' }], { seg: 20, axis: 'z' }); g.cyl(.06, .02, .053, .05, .004, '#1a0f08', 0, [PI / 2, 0, 0], 18); g.box(.56, .15, .045, .55, .045, .025, '#3a2416', 0, [0, 0, .26]); g.box(.86, .235, .04, .11, .07, .02, '#1a120c', 0, [0, 0, .26]); return new THREE.Mesh(g.build(), mat); })();

const C = P; // Kurzform
export const SCENES = {
  intro: () => { const c = P.camp, v = P.villa, bed = [c.x, c.z - 1.4], A = [c.x + .5, c.z + 1.15], B = [c.x + 2.15, c.z + 1.35]; return {
    hour: 6.35, rain: 0, pad: 'dunkel', yaw: 2.85,
    set(k) { k.put('me', bed[0] - .75, bed[1], -PI / 2, .39); k.a.me.a.lie = 1; k.mood('me', 'schlaf'); k.use('joe', c.x + 4, c.z + 1.2, -PI / 2 - .5); },
    shots: [
      { t: 6.5, cam: fahrt([62, 62, -150], [20, 88, -262], [30, 50, -470], [10, 62, -480], 48, 40), who: 'me', say: 'Rustcrown City. Hier kannst du alles werden. Oder alles verlieren.' },
      { t: 5, cam: fahrt([v.x + 62, v.y + 20, v.z + 44], [v.x + 46, v.y + 12, v.z + 18], [v.x, v.y + 3, v.z], undefined, 40, 34), who: 'me', say: 'Ganz oben auf dem Hügel wohnen die, die es geschafft haben.' },
      { t: 6, cam: fahrt([c.x + 26, 24, c.z + 34], [c.x + 5, 3.2, c.z + 8], [c.x, 1, c.z], [c.x, .4, c.z - 1.5], 46, 36), who: 'me', say: 'Vor einem Jahr hatte ich eine Wohnung, einen Job und einen besten Freund: Rico.' },
      { cam: kreis('me', [1.7, 1.25], [.75, .6], -.75, -.2, { fov: 36, up: -.05 }), who: 'me', say: 'Dann war das Konto leer. Und Rico war weg.', gest: false },
      { cam: (k, u) => [bed[0] - .6, .72 + u * .1, bed[1] - .5, c.x + 3 - u * 1.1, 1.3, c.z + 1.2, 42, 1], who: 'joe', say: 'Aufstehen, Junge. Der Boden wird nicht weicher.', do(k) { k.walk('joe', B[0], B[1], 1.1, -PI / 2); } },
      { cam: nah('me', { side: .3, d: 1.5, fov: 32 }), who: 'me', mood: 'muede', say: 'Wo … wo bin ich?', do(k) { k.a.me.a.lie = 0; k.put('me', A[0], A[1], PI / 2 - .1); k.put('joe', B[0], B[1], -PI / 2 - .1); k.look('me', 'joe'); } },
      { cam: ueber('me', 'joe'), who: 'joe', mood: 'frech', say: 'Ganz unten. Mieser Ausblick, aber die Miete stimmt.', pose: { joe: 'shrug' } },
      { cam: zwei('me', 'joe', { side: -1, d: 3 }), who: 'joe', say: 'Ich bin Joe. Und du bist Jamy, steht auf deinem Rucksack. Hast du Geld?', pose: { joe: null } },
      { cam: nah('me', { side: -.35 }), who: 'me', mood: 'sorge', say: 'Fünf Euro.', pose: { me: 'shrug' } },
      { cam: nah('joe', { side: .4 }), who: 'joe', mood: 'lachen', say: 'Ha! Dann bist du heute der Reichste hier.', pose: { joe: 'laugh', me: null } },
      { cam: ueber('me', 'joe', { side: -1 }), who: 'joe', mood: 'ernst', say: 'Regel Nummer eins: Pfand ist Frühstück. Sechs Flaschen, dann reden wir weiter.', pose: { joe: 'point' } },
      { t: 3.6, cam: fahrt([c.x + 7, 1.2, c.z + 7], [c.x + 10, 3.6, c.z + 12], [c.x + 1, 1.3, c.z], [c.x, 2.5, c.z - 8], 38, 46), title: ['Kapitel 1', 'Ganz unten'], pose: { joe: null } },
    ], end(k) { G.player.tp(P.start.x, P.start.z, 2.85); } }; },
  bruno: () => { const o = P.shop.out, X = o[0] + 2, Z = o[1] + .7; return {
    pad: 'warm', set(k) { k.put('me', X, Z, .4); const d = G.dog || new G.Dog(X + 5, Z + 2.4); d.cine = true; d.x = X + 5; d.z = Z + 2; d.h = -1.9; d.wantSit = true; d.sit = 1; d.to = null; k.a.me.hold(13 - 6, prop.bag()); },
    shots: [
      { t: 3, cam: fahrt([X + 6.4, .55, Z + 2.9], [X + 6, .7, Z + 2.7], [X, 1.1, Z], undefined, 30, 32) },
      { cam: nah('me', { side: .35 }), who: 'me', mood: 'staunen', say: 'Na, du? Du hast auch keinen Plan, oder?', do(k) { k.a.me.h = Math.atan2(5, 2); G.audio.play('whine'); } },
      { t: 2.4, cam: () => { const d = G.dog; return [d.x - 1.35, .62, d.z - .1, d.x, d.y + .58, d.z, 34, 1]; }, do() { G.dog.woof(); } },
      { cam: () => [X + 1.2, .75, Z + 3.4, X + 1.1, .72, Z, 40, 1], who: 'me', mood: 'froh', say: 'Halbe-halbe. Aber erzähl’s keinem.', pose: { me: 'kneel' }, do(k) { G.dog.wantSit = false; G.dog.to = [X + 1.25, Z + .5, 2.4]; } },
      { t: 2.6, cam: () => { const d = G.dog; return [X + 2.3, .95, Z + 2.2, (X + d.x) / 2 + .1, .85, Z + .2, 34, 1]; }, moods: { me: 'lachen' }, tick(k, t, dt) { if (!k.w && t > .6) { k.w = 1; G.dog.woof(2); } } },
      { cam: () => { const d = G.dog; return [d.x - .75, .62, d.z + 1.75, d.x - .35, .66, d.z - .05, 38, 1]; }, who: 'me', mood: 'froh', say: '„Bruno“ steht auf deinem Halsband. Freut mich, Bruno.' },
      { cam: fahrt([X - 3, 1.5, Z + 4.6], [X - 4, 2, Z + 6], [X + .6, .9, Z], undefined, 36, 40), who: 'me', mood: 'froh', say: 'Na los, komm mit. Zu zweit friert man weniger.', pose: { me: 'wave' } },
    ], end(k) { G.player.tp(X, Z, 2.6); if (!G.dog) new G.Dog(X + 1, Z + 1); G.dog.wantSit = false; G.dog.tp(X + 1.1, Z + .8); } }; },
  razzia: () => { const c = P.camp, f = P.fire; return {
    pad: 'spannung', set(k) { k.use('joe'); k.put('joe', P.joe.x - .3, P.joe.z + .2, P.joe.h); k.put('me', P.joe.x - 2, P.joe.z + 1.4, 1.9); k.look('me', 'joe'); k.look('joe', 'me'); if (G.dog) { const d = G.dog; d.cine = true; d.x = P.joe.x - 2.6; d.z = P.joe.z + 2.2; d.wantSit = true; } k.pc = new Car('limo', '#e9edef', c.x + 40, c.z + 31.5, -PI / 2, { police: true }); k.pc.siren = true; },
    shots: [
      { cam: zwei('me', 'joe', { side: -1, d: 3 }), who: 'joe', mood: 'froh', say: 'Satt, Jamy? Gut. Und einen Hund hast du auch schon. Geht doch bergauf.' },
      { cam: nah('joe', { side: -.4 }), who: 'joe', mood: 'ernst', say: 'Regel Nummer zwei: Wer nicht gesehen wird, ist nicht da.', pose: { joe: 'think' } },
      { t: 3, cam: k => { const q = k.pc; return [q.x - 9, 1, q.z - 3, q.x, 1, q.z, 34, 0]; }, do(k) { G.audio.play('star'); k.drive(k.pc, [[c.x + 40, c.z + 32], [c.x + 4, c.z + 32]], 4.4, .8); G.dog?.woof(2); } },
      { cam: nah('joe', { side: .5, d: 1.1 }), who: 'joe', mood: 'sorge', say: 'Mist, Räumung! Die nehmen dir alles ab. Auch den Hund!', pose: { joe: 'point' } },
      { cam: ueber('me', 'joe', { side: 1 }), who: 'joe', mood: 'ernst', say: 'Lauf! Rein in eine Mülltonne oder ab in eine Gasse. Und raus aus dem Suchkreis!', pose: { joe: 'fist' } },
      { cam: nah('me', { side: -.4 }), who: 'me', mood: 'sorge', say: 'Und du?', pose: { joe: null } },
      { cam: nah('joe', { side: .35 }), who: 'joe', mood: 'frech', say: 'Mich kennen die seit zwanzig Jahren. Hau ab!' },
    ], end(k) { G.player.tp(P.joe.x - 2, P.joe.z + 1.4, -.9); k.pc.siren = false; k.pc.remove(); if (G.dog) G.dog.wantSit = false; } }; },
  geldboerse: () => { const p = ph(), h = G.player.h.h, X = p.x, Z = p.z; return {
    pad: 'warm', clear: 7, set(k) { k.put('me', X, Z, h); if (G.dog) { const d = G.dog; d.cine = true; d.x = X + Math.sin(h) * 1.5; d.z = Z + Math.cos(h) * 1.5; d.h = h + PI; d.wantSit = true; d.sit = 1; } k.a.me.hold(10, prop.wallet()); },
    shots: [
      { cam: nah('me', { side: .4, d: 1.5 }), who: 'me', mood: 'froh', say: 'Abgehängt! Hast du das gesehen, Bruno?', do() { G.dog?.woof(); } },
      { cam: k => { const m = k.a.me.pos; return [m.x + Math.sin(h + .9) * 1.6, m.y + 1.2, m.z + Math.cos(h + .9) * 1.6, m.x + Math.sin(h) * .4, m.y + .95, m.z + Math.cos(h) * .4, 34, 1]; }, who: 'me', mood: 'staunen', say: 'Was hast du denn da? Eine Geldbörse!', pose: { me: 'phone' } },
      { cam: nah('me', { side: -.35 }), who: 'me', mood: 'sorge', say: 'Achtzig Euro. Und ein Ausweis: Lena Sommer. Wartet bestimmt noch vor der Bäckerei …', pose: { me: 'phone' } },
      { cam: nah('me', { side: .2, d: 1.1, push: .2 }), moods: { me: 'ernst' }, pose: { me: 'think' }, choice: [['Zurückgeben', 'Lena bekommt alles wieder'], ['Geld behalten', '80 €, und keiner hat’s gesehen']] },
      k => k.pick === 0 ? { cam: nah('me', { side: .4 }), who: 'me', mood: 'froh', say: 'Nein. Ich weiß, wie sich das anfühlt.', pose: { me: null } } : { cam: nah('me', { side: -.5 }), who: 'me', mood: 'ernst', say: 'Mir hat auch keiner was zurückgegeben.', pose: { me: null } },
    ], end() { if (G.dog) { G.dog.wantSit = false; } } }; },
  lena: () => { const L = P.lena; return {
    pad: 'hoffnung', set(k) { k.use('lena', L.x, L.z, L.h); k.put('me', L.x + Math.sin(L.h) * 1.6, L.z + Math.cos(L.h) * 1.6, L.h + PI); k.mood('lena', 'sorge'); k.a.me.hold(10, prop.wallet()); },
    shots: [
      { cam: zwei('me', 'lena', { d: 3 }), who: 'me', say: 'Entschuldigung, sind Sie Lena? Ich glaube, die gehört Ihnen.', pose: { me: 'give' } },
      { cam: ueber('me', 'lena'), who: 'lena', mood: 'staunen', say: 'Meine Geldbörse! Da ist ja noch alles drin!', do(k) { k.a.me.hold(10); k.a.lena.hold(10, prop.wallet()); }, pose: { me: null } },
      { cam: nah('lena', { side: .4 }), who: 'lena', mood: 'froh', say: 'Weißt du, wie selten das ist? Hier, nimm. Und falls du Arbeit suchst: Ali an der Waschstraße braucht Leute.' },
      { cam: nah('me', { side: -.4 }), who: 'me', mood: 'froh', say: 'Danke. Das merk ich mir.' },
    ], end() { G.player.tp(L.x + Math.sin(L.h) * 1.6, L.z + Math.cos(L.h) * 1.6, L.h + PI); } }; },
  ende1: () => { const f = P.fire, J = [f.x + .4, f.z - 1.75], M = [f.x - 1.75, f.z + .2]; return {
    hour: 20.9, rain: 0, pad: 'warm', set(k) { k.use('joe', J[0], J[1], 0); k.put('me', M[0], M[1], PI / 2); k.look('joe', 'me'); k.look('me', 'joe'); k.a.joe.h = -.35; k.a.me.h = PI / 2 + .3; if (G.dog) { const d = G.dog; d.cine = true; d.x = M[0] - .5; d.z = M[1] + .95; d.h = 1.4; d.wantSit = true; d.sit = 1; } },
    shots: [
      { t: 4, cam: fahrt([f.x - 8, 2.6, f.z + 9], [f.x - 4.4, 1.5, f.z + 4.8], [f.x, 1.2, f.z - .6], undefined, 40, 34), pose: { joe: 'fire', me: 'fire' } },
      { cam: nah('joe', { side: .5 }), who: 'joe', say: G.quest.f.wallet ? 'Lena hat’s mir erzählt. Achtzig Euro zurückgeben, mit leerem Magen. Respekt.' : 'Man sagt, du hast heute eine Geldbörse gefunden. Die Straße vergisst nichts, Jamy.', mood: G.quest.f.wallet ? 'froh' : 'ernst' },
      { cam: nah('me', { side: -.45 }), who: 'me', mood: G.quest.f.wallet ? 'froh' : 'sorge', say: G.quest.f.wallet ? 'Ich will nicht so werden wie Rico.' : 'Ich wollte nur einmal nicht der Dumme sein.' },
      { cam: ueber('me', 'joe', { side: 1 }), who: 'joe', mood: 'trauer', say: 'Ich hatte mal eine Werkstatt. Und einen Partner. Den gleichen Typ wie deinen Rico.', pose: { joe: null } },
      { cam: nah('joe', { side: -.35, d: 1.15 }), who: 'joe', mood: 'ernst', say: 'Regel Nummer drei: Verlier alles, aber nie dich selbst.' },
      { t: 3.4, cam: auto(() => G.player.own, { a: 1.1, d: 5.6, h: 1.1, turn: .5 }), who: 'joe', say: 'Siehst du die Karre da drüben? Meine letzte. Seit drei Wintern steht sie da.' },
      { cam: zwei('me', 'joe', { d: 2.9, side: -1 }), who: 'joe', mood: 'froh', say: 'Hier, die Schlüssel. Sie rostet, sie stinkt, und sie gehört jetzt dir.', pose: { joe: 'give', me: null } },
      { cam: nah('me', { side: .3 }), who: 'me', mood: 'staunen', say: 'Joe … das kann ich nicht annehmen.', pose: { joe: null, me: 'give' } },
      { cam: nah('joe', { side: .4 }), who: 'joe', mood: 'lachen', say: 'Kannst du. Weit kommst du damit eh nicht.', pose: { joe: 'laugh', me: null } },
      { t: 4, cam: fahrt([f.x - 3.6, 1.6, f.z + 4], [f.x - 7, 13, f.z + 16], [f.x, 1.1, f.z - .5], [f.x, 6, f.z - 30], 38, 50), title: ['Kapitel 1 geschafft', 'Du hast ein Auto. Fast.'], pose: { joe: 'fire', me: 'fire' } },
    ], end() { G.player.tp(P.start.x, P.start.z, 2.6); if (G.dog) G.dog.wantSit = false; } }; },
  start2: () => { const c = G.player.own; Object.assign(c, { x: P.car.x, z: P.car.z, h: P.car.h, vx: 0, vz: 0, y: .15 }); c.place(); const jx = c.x + 2.6, jz = c.z + 2.5; return {
    hour: 8.4, rain: 0, pad: 'hoffnung', set(k) { k.use('joe', jx + 1.6, jz + .4, PI + .9); k.put('me', jx - .8, jz + .1, PI); k.look('me', 'joe'); if (G.dog) { const d = G.dog; d.cine = true; d.x = jx - 1.9; d.z = jz + .5; d.h = PI; d.wantSit = true; d.sit = 1; } },
    shots: [
      { t: 4.4, cam: fahrt([c.x - 5.5, .5, c.z + 3.4], [c.x - 3.6, .75, c.z + 4.4], [c.x, .8, c.z], undefined, 36, 34), title: ['Kapitel 2', 'Das Schrottauto'] },
      { t: 3, cam: auto(() => c, { a: .5, d: 3.4, h: .75, y: .6, fov: 34 }), who: 'me', say: 'Du alte Schönheit. Mehr Rost als Auto.', gest: false },
      { cam: ueber('me', 'joe', { side: -1 }), who: 'joe', mood: 'frech', say: 'Der Motor hustet, die Bremsen beten. Fahr zu Mia auf den Schrottplatz.', pose: { joe: 'point' } },
      { cam: nah('me', { side: -.4 }), who: 'me', mood: 'frech', say: 'Und wenn er unterwegs ausgeht?', pose: { joe: null } },
      { cam: nah('joe', { side: .4 }), who: 'joe', mood: 'lachen', say: 'Dann gibst du einfach weiter Gas. So hab ich’s auch immer gemacht.', pose: { joe: 'shrug' } },
      { t: 2.6, cam: kreis([c.x, 1, c.z], 6, [1.2, 2.2], 2.2, 2.9, { fov: 40 }), pose: { joe: null, me: 'hips' } },
    ], end() { G.player.tp(jx - .8, jz + .1, PI); if (G.dog) G.dog.wantSit = false; } }; },
  mia: () => { const m = P.mia, o = G.player.own, X = m.x - 1, Z = m.z - 3.4; Object.assign(o, { x: X - 3.4, z: Z - 1.5, h: .5, vx: 0, vz: 0, vf: 0 }); o.y = .15; o.place(); return {
    pad: 'hoffnung', set(k) { k.use('mia', X + 1.1, Z + .3, -PI / 2 - .4); k.put('me', X - .7, Z, PI / 2); k.look('me', 'mia'); k.look('mia', 'me'); o.on = false; },
    shots: [
      { t: 3.6, cam: kreis([o.x, .9, o.z], [6, 4.8], [2.2, .9], -.75, -.05, { fov: 40 }), do(k) { for (let i = 0; i < 16; i++) G.fx.smoke(o.x + o.fx * o.d.l * .8, 1, o.z + o.fz * o.d.l * .8, .5, [.2, .2, .2]); } },
      { cam: nah('mia', { side: .4 }), who: 'mia', mood: 'lachen', say: 'Wow. Ist das ein Auto oder ein Hilferuf?', pose: { mia: 'hips' } },
      { cam: nah('me', { side: -.4 }), who: 'me', mood: 'frech', say: 'Beides. Joe schickt mich. Er sagt, du bist die Beste.' },
      { cam: ueber('me', 'mia', { side: 1 }), who: 'mia', mood: 'froh', say: 'Joe? Der alte Kerl hat mir das Schrauben beigebracht. Zeig mal her.', pose: { mia: null } },
      { cam: (k, u) => { const q = k.a.mia.pos, r = 2.3 - u * .3; return [q.x + o.fx * .9 - o.fz * r, 1.3, q.z + o.fz * .9 + o.fx * r, q.x - o.fx * .4, 1.05, q.z - o.fz * .4, 40, 1]; }, who: 'mia', mood: 'ernst', say: 'Zündspule tot. So eine gibt’s nur noch bei Nadja im Hafen.', do(k) { k.put('mia', o.x + o.fx * (o.d.l + .55), o.z + o.fz * (o.d.l + .55), o.h + PI); k.put('me', o.x + o.fx * (o.d.l + .7) + 1.3, o.z + o.fz * (o.d.l + .7) + .3, -2.2); }, pose: { mia: 'fire' } },
      { cam: nah('mia', { side: .5 }), who: 'mia', mood: 'frech', say: 'Deal: Du holst das Teil, ich mach ihn flott. Danach reden wir über Lack.', pose: { mia: 'point' } },
      { cam: nah('me', { side: -.3 }), who: 'me', mood: 'froh', say: 'Deal. Über die Brücke nach Osten, richtig?', pose: { mia: null } },
      { t: 3.2, cam: fahrt([385, 26, -150], [398, 20, -120], [470, 6, -60], undefined, 46, 40), who: 'mia', say: 'Immer den Kränen nach. Und fahr vorsichtig, er hält gerade so.' },
    ], end() { G.player.tp(o.x + 1.9, o.z + 1.6, 2); o.on = false; } }; },
  rico: () => { const d = P.depot, X = d.x + .4, Z = d.z + 3; return {
    pad: 'dunkel', set(k) { k.use('nadja', d.x, d.z + 1.2, 0); k.put('me', X, Z, PI); k.rc = new Car('sport', '#7a0f2c', d.x - 34, d.z + 11, PI / 2, { spoiler: true, kit: true, neon: '#ff3d8f', plate: 'HC-RI 1' }); k.rc.keep = true; },
    shots: [
      { cam: zwei('me', 'nadja', { d: 2.8 }), who: 'nadja', mood: 'froh', say: 'Eine Zündspule für Joes alte Kiste? Dass die noch fährt! Hier, bitte.', pose: { nadja: 'give' } },
      { t: 3.4, cam: k => { const q = k.rc; return [d.x + 3, .5, d.z + 7.4, q.x, .7, q.z, 40, 0]; }, do(k) { k.drive(k.rc, [[d.x - 34, d.z + 11], [d.x - 12, d.z + 10.4], [d.x - 3.4, d.z + 7.6]], 3.3, 1.2); G.audio.play('startup'); }, pose: { nadja: null } },
      { cam: nah('me', { side: .3, d: 1.2 }), who: 'me', mood: 'staunen', say: 'Nein. Das gibt’s nicht.', do(k) { k.a.me.h = -.6; k.use('rico', k.rc.x + 1.9, k.rc.z - .6, 2.6); k.a.nadja.pos.x += 2; k.a.nadja.pos.z -= .6; } },
      { cam: nah('rico', { side: .4, d: 1.5 }), who: 'rico', mood: 'frech', say: 'Sieh mal einer an. Jamy, mein alter Freund! Du siehst … günstig aus.', do(k) { k.walk('rico', X - 1.25, Z + 1.35, 1.6, 2.35); k.a.me.h = -.75; }, pose: { rico: 'hips' } },
      { cam: ueber('rico', 'me', { side: 1 }), who: 'me', mood: 'wut', say: 'Rico. Du hast mir alles genommen.', pose: { me: 'fist', rico: null }, do(k) { k.put('rico', X - 1.25, Z + 1.35, 2.35); } },
      { cam: nah('rico', { side: -.35 }), who: 'rico', mood: 'frech', say: 'Genommen? Geliehen! Das Leben ist ein Geschäft. Und ich hab gerade eins für dich.', pose: { rico: 'shrug', me: 'cross' } },
      { cam: ueber('me', 'rico', { side: -1 }), who: 'rico', mood: 'ernst', say: 'Eine Tasche ins Parkhaus in der Innenstadt. Hundertfünfzig Euro. Keine Fragen.', pose: { rico: 'point' } },
      { cam: zwei('me', 'rico', { d: 2.5, side: -1, push: .5 }), moods: { me: 'ernst', rico: 'frech' }, pose: { rico: 'cross', me: null }, choice: [['Tasche nehmen', '150 €, aber die Police ist wach'], ['Ablehnen', 'Lieber ehrlich arbeiten']] },
      k => k.pick === 0 ? { cam: nah('me', { side: -.4 }), who: 'me', mood: 'ernst', say: 'Einmal. Und danach sind wir fertig miteinander.', pose: { me: 'give', rico: null } } : { cam: nah('me', { side: .4 }), who: 'me', mood: 'wut', say: 'Such dir einen anderen Dummen. Ich verdien mein Geld selbst.', pose: { me: 'point', rico: null } },
      k => k.pick === 0 ? { cam: nah('rico', { side: .35 }), who: 'rico', mood: 'lachen', say: 'Siehst du? Fast wie früher.', pose: { rico: 'laugh' } } : { cam: nah('rico', { side: .35 }), who: 'rico', mood: 'wut', say: 'Stolz macht nicht satt. Wir sehen uns noch.', pose: { rico: 'fist' } },
      { t: 3, cam: k => { const q = k.rc; return [d.x + 5, 1.1, d.z + 4, q.x, .8, q.z, 38, 0]; }, do(k) { k.a.rico.mesh.visible = false; const q = k.rc; k.drv = []; k.drive(q, [[q.x, q.z], [d.x + 6, d.z + 9.5], [d.x + 42, d.z + 10.8]], 3.2, 0); G.audio.play('startup'); } },
    ], end(k) { k.rc.remove(); if (k.a.rico) k.a.rico.mesh.visible = false; G.player.tp(X, Z, .3); } }; },
  fertig: () => { const m = P.mia, o = G.player.own, X = m.x - 1, Z = m.z - 3.4; Object.assign(o, { x: X - 3.6, z: Z - 1.6, h: .6, vx: 0, vz: 0, vf: 0, y: .15 }); o.on = false; o.place(); const ex = () => [o.x + o.fx * (o.d.l + .5), o.z + o.fz * (o.d.l + .5)]; return {
    pad: 'hoffnung', set(k) { const e = ex(); k.use('mia', e[0], e[1], o.h + PI); k.put('me', X - .4, Z - .4, -2); },
    shots: [
      { t: 3.2, cam: k => { const e = ex(); return [e[0] + o.fx * .7 - o.fz * 2.2, 1.2, e[1] + o.fz * .7 + o.fx * 2.2, e[0] - o.fx * .5, 1, e[1] - o.fz * .5, 40, 1]; }, pose: { mia: 'fire' }, tick(k, t) { if (Math.random() < .3) { const e = ex(); G.fx.sparks(e[0] - o.fx * .4, 1, e[1] - o.fz * .4, 3); } if (!(t - (k.tt || -1) < .8)) { k.tt = t; G.audio.play('tool'); } } },
      { cam: nah('mia', { side: .5 }), who: 'mia', mood: 'ernst', say: 'Halt mal … und jetzt …', pose: { mia: 'fire' } },
      { t: 3, cam: auto(() => o, { a: -.75, d: 4.6, h: .9, turn: .4 }), do() { o.health = 100; o.o.rs = Math.max(o.o.rs || 0, 2); G.rewear(); o.on = true; G.audio.play('startup'); for (let i = 0; i < 14; i++) G.fx.smoke(o.x - o.fx * o.d.l, .4, o.z - o.fz * o.d.l, .4); }, moods: { mia: 'froh' }, pose: { mia: null } },
      { cam: nah('mia', { side: .4 }), who: 'mia', mood: 'lachen', say: 'Hörst du das? Er schnurrt! Na ja. Er knurrt.', do(k) { k.put('mia', X + .7, Z, -1.9); k.look('mia', 'me'); k.look('me', 'mia'); } },
      { cam: nah('me', { side: -.4 }), who: 'me', mood: 'froh', say: 'Mia, du bist unglaublich. Was schulde ich dir?' },
      { cam: ueber('me', 'mia'), who: 'mia', mood: 'ernst', say: G.quest.f.tasche ? 'Die Wahrheit. Man hat dich mit Ricos Tasche gesehen. Pass auf, der frisst dich.' : 'Nichts. Ali sagt, du arbeitest wie ein Pferd, Jamy. Solche Leute brauche ich.', pose: { mia: 'cross' } },
      { cam: nah('mia', { side: -.4 }), who: 'mia', mood: 'froh', say: 'Im Garagenhof ist eine Garage frei. Hundert Euro. Kauf sie, und wir bauen da was Eigenes auf.', pose: { mia: 'point' } },
      { cam: zwei('me', 'mia', { d: 2.8 }), who: 'me', mood: 'staunen', say: 'Wir?', pose: { mia: null } },
      { cam: nah('mia', { side: .3, d: 1.1 }), who: 'mia', mood: 'frech', say: 'Partner. Halbe-halbe. Wenn du mich enttäuschst, schweiß ich dir die Türen zu.', pose: { mia: 'give' } },
    ], end() { G.player.tp(X - .4, Z - .4, 1.6); o.on = false; G.save.write(); } }; },
  garage: () => { const g = P.garage, X = g.cx, Z = g.z + 1.6; return {
    hour: 18.4, rain: 0, pad: 'warm', set(k) { k.put('me', X - .4, Z + .8, PI); k.use('mia', X + 1.2, Z + 1, PI); G.world.door.open = 0; if (G.dog) { const d = G.dog; d.cine = true; d.x = X - 1.6; d.z = Z + .9; d.h = PI; d.wantSit = true; d.sit = 1; d.to = null; } },
    shots: [
      { t: 3.6, cam: fahrt([X, 1.2, Z + 5.6], [X, 1.35, Z + 3.7], [X, 1.4, g.z - 3], undefined, 44, 40), do() { G.audio.play('door'); }, tick(k, t, dt) { G.world.door.want = 1; } },
      { cam: k => [X - .6, 1.5, g.cz - 2.6, X, 1.35, Z + .6, 46, 0], who: 'me', mood: 'staunen', say: 'Vier Wände. Ein Dach. Und es gehört mir.', do(k) { k.walk('me', X - .5, g.z - 2.6, 1.3, PI); k.walk('mia', X + .9, g.z - 2.2, 1.2, PI); if (G.dog) { G.dog.wantSit = false; G.dog.to = [P.garage.bed[0], P.garage.bed[1] + 1.4, 3]; } } },
      { cam: nah('mia', { side: .4 }), who: 'mia', mood: 'froh', say: 'Zugig, dunkel, riecht nach Öl. Perfekt!', do(k) { k.put('mia', X + .9, g.z - 2.2, -PI / 2 - .3); k.put('me', X - .5, g.z - 2.6, PI / 2); if (G.dog) { G.dog.x = P.garage.bed[0]; G.dog.z = P.garage.bed[1] + 1.4; } }, pose: { mia: 'hips' } },
      { t: 2.8, cam: () => { const d = G.dog || { x: X, z: g.cz, y: 0 }; return [d.x + 1.5, .8, d.z + 1.1, d.x, .5, d.z, 36, 1]; }, do() { if (G.dog) { G.dog.wantSit = true; G.dog.woof(); } } },
      { cam: nah('me', { side: -.4 }), who: 'me', mood: 'froh', say: 'Bruno hat sein Zimmer schon gefunden.', pose: { mia: null } },
      { cam: ueber('me', 'mia'), who: 'mia', mood: 'frech', say: 'Hier ist mein Werkzeug. Mach was aus der Kiste: Motor, Lack, egal. Zeig der Stadt, dass du da bist.', pose: { mia: 'give' } },
    ], end() { G.player.tp(X - .3, g.z - 2.6, PI); if (G.dog) { G.dog.wantSit = false; } } }; },
  duell: () => { const r = P.race; const o = G.player.own; return {
    hour: 21.6, rain: 0, pad: 'spannung', set(k) { Object.assign(o, { x: r.x + 4.2, z: r.z + 5, h: PI / 2, vx: 0, vz: 0, vf: 0, y: .15 }); o.place(); k.rc = new Car('sport', '#7a0f2c', r.x - 4.5, r.z + 5.4, PI / 2, { spoiler: true, kit: true, neon: '#ff3d8f', plate: 'HC-RI 1' }); k.rc.keep = true; k.rc.on = true; k.use('rico', r.x - .9, r.z + 1.6, 1.2); k.put('me', r.x + 1, r.z + 1.9, -1.8); k.look('me', 'rico'); k.look('rico', 'me'); k.use('dex', r.x + .2, r.z - .2, 0); },
    shots: [
      { t: 3.4, cam: fahrt([r.x - 6, 1.5, r.z + 11.5], [r.x + 1.5, 2, r.z + 10.5], [r.x - 1, 1, r.z + 3], [r.x, 1.05, r.z + 2.5], 42, 34) },
      { cam: nah('rico', { side: .4 }), who: 'rico', mood: 'lachen', say: 'Du bist wirklich gekommen! In dem Ding! Fährt das oder schiebst du?', pose: { rico: 'laugh' } },
      { cam: nah('me', { side: -.4 }), who: 'me', mood: 'ernst', say: 'Eine Runde um den Hafen. Wenn ich gewinne, lässt du Mia und mich in Ruhe.', pose: { rico: null } },
      { cam: ueber('me', 'rico'), who: 'rico', mood: 'frech', say: 'Und wenn ich gewinne, weiß ganz Rustcrown City, wer hier fährt. Und wer läuft.', pose: { rico: 'point' } },
      { cam: nah('dex', { side: .25 }), who: 'dex', mood: 'froh', say: 'Ihr kennt die Regeln: Es gibt keine. Ab an die Linie!', pose: { rico: null, dex: 'fist' } },
      { t: 2.4, cam: k => [o.x + 5, .45, o.z + .4, o.x, .75, o.z - .4, 36, 0], do(k) { o.on = true; G.audio.play('startup'); for (const n of ['me', 'rico']) k.a[n].mesh.visible = false; } },
    ], end(k) { k.rc.remove(); if (k.a.rico) k.a.rico.mesh.visible = false; G.player.tp(r.x + 1, r.z + 1.9, 0); } }; },
  duell2: () => { const r = P.race, w = G.quest.f.rennen === 1; return {
    pad: w ? 'hoffnung' : 'dunkel', set(k) { k.rc = new Car('sport', '#7a0f2c', r.x - 5, r.z + 5.4, 1.2, { spoiler: true, kit: true, neon: '#ff3d8f', plate: 'HC-RI 1' }); k.rc.keep = true; k.use('rico', r.x - 1.2, r.z + 2, 1.2); k.put('me', r.x + .7, r.z + 2.2, -1.6); k.look('me', 'rico'); k.look('rico', 'me'); },
    shots: w ? [
      { cam: nah('rico', { side: .4 }), who: 'rico', mood: 'wut', say: 'Das … das zählt nicht! Der Motor war kalt!', pose: { rico: 'fist' } },
      { cam: nah('me', { side: -.4 }), who: 'me', mood: 'frech', say: 'Meiner auch. Seit drei Wintern.', pose: { me: 'shrug' } },
      { cam: ueber('me', 'rico'), who: 'rico', mood: 'ernst', say: 'Genieß den Abend. So was hält nie lange.', pose: { rico: 'point', me: null } },
    ] : [
      { cam: nah('rico', { side: .4 }), who: 'rico', mood: 'lachen', say: 'Ach komm, nicht traurig sein. Zweiter ist auch schön!', pose: { rico: 'laugh' } },
      { cam: nah('me', { side: -.4 }), who: 'me', mood: 'wut', say: 'Heute. Das war heute, Rico.', pose: { me: 'fist' } },
      { cam: ueber('me', 'rico'), who: 'rico', mood: 'frech', say: 'Grüß Mia von mir. Hübsche Garage habt ihr da.', pose: { rico: 'wave', me: null } },
    ], end(k) { k.rc.remove(); if (k.a.rico) k.a.rico.mesh.visible = false; G.player.tp(r.x + .7, r.z + 2.2, 0); } }; },
  ende2: () => { const s = P.sunset, M = [s.x - .55, s.z], I = [s.x + .55, s.z]; return {
    hour: 19.05, rain: 0, pad: 'warm', set(k) { k.put('me', M[0], M[1], 0); k.use('mia', I[0], I[1], 0); for (const n of ['me', 'mia']) { k.a[n].a.sit = 1; k.a[n].a.low = 1; k.put(n, n === 'me' ? M[0] : I[0], s.z, n === 'me' ? .25 : -.25); } if (G.dog) { const d = G.dog; d.cine = true; d.x = M[0] - 1; d.z = s.z + .3; d.h = 0; d.wantSit = true; d.sit = 1; } },
    shots: [
      { t: 5, cam: fahrt([s.x - 9, 3.4, s.z - 9], [s.x - 1.6, 1.2, s.z - 4.2], [s.x, .6, s.z + 6], [s.x, .35, s.z + 9], 46, 40) },
      { cam: () => [s.x - .2, 1.0 + s.y, s.z + 2.3, s.x, .62 + s.y, s.z, 36, 0], who: 'mia', mood: 'froh', say: 'Vor zwei Wochen hattest du fünf Euro und einen Schlafsack.', gest: false },
      { cam: () => [s.x + .5, .95 + s.y, s.z + 1.7, s.x - .5, .72 + s.y, s.z, 32, 0], who: 'me', mood: 'froh', say: 'Jetzt hab ich ein Auto, eine Garage und einen Hund, der schnarcht.', gest: false },
      { cam: () => [s.x - .5, .95 + s.y, s.z + 1.7, s.x + .5, .72 + s.y, s.z, 32, 0], who: 'mia', mood: 'frech', say: 'Und eine Partnerin.', gest: false },
      { t: 4.6, cam: (k, u) => { const v = P.villa; return [v.x + 150 - u * 26, v.y + 6 + u * 4, v.z + 62 - u * 8, v.x, v.y + 2, v.z, 30, 0]; }, who: 'me', say: 'Siehst du das Licht da oben? Eines Tages wohnen wir da.' },
      { cam: () => [s.x - .5, .95 + s.y, s.z + 1.7, s.x + .5, .72 + s.y, s.z, 30, 0], who: 'mia', mood: 'sorge', say: 'Weißt du, wem die Villa gehört?', gest: false },
      { t: 3.6, cam: k => { const q = k.rc; return [q.x + 5.4, 1.5, q.z + 4.6, q.x + .9, 1.05, q.z + .6, 34, 0]; }, do(k) { G.hour = 22.3; G.env.update(0, true); const v = P.rico2; k.rc = new Car('sport', '#7a0f2c', v.x, v.z, v.h, { spoiler: true, kit: true, neon: '#ff3d8f', plate: 'HC-RI 1' }); k.rc.keep = true; k.rc.on = true; const n = k.use('rico', v.x + 2, v.z + 1.4, .9); n.pose = 'phone'; G.audio.pad('dunkel'); } },
      { cam: nah('rico', { side: .5, d: 1.3 }), who: 'rico', mood: 'ernst', say: 'Ja, ich seh sie. Auto, Garage, Hund. Rührend.', gest: false },
      { cam: nah('rico', { side: -.35, d: 1.1, push: .3 }), who: 'rico', mood: 'frech', say: 'Lass ihn ruhig bauen. Je höher er steigt, desto mehr kann ich ihm nehmen.', gest: false },
      { t: 5, cam: k => { const q = k.rc; return [q.x - 7, 5, q.z - 9, q.x, 3, q.z + 10, 44, 0]; }, title: ['Kapitel 3 geschafft', 'Jemand schaut zu'], pose: { rico: null } },
    ], end(k) { k.rc?.remove(); G.hour = 20.2; G.player.tp(s.x, s.z - 2, PI); if (G.dog) G.dog.wantSit = false; } }; },
};

Object.assign(SCENES, SCENES2, SCENES3, SCENES4, SCENES5);
/* Aufgaben: ok() oder Ereignis ev beendet sie, nach = Zwischensequenz danach */
export const STEPS = einbauen([
  { id: 'pfand', ch: 1, t: 'Sammle 6 Pfandflaschen', d: 'Schau an Mülleimern, in Höfen und im Park', p: () => `${Math.min(6, G.player.bottles)} / 6`, ok: () => G.player.bottles >= 6 },
  { id: 'automat', ch: 1, t: 'Bring das Pfand zum Automaten', d: 'Er steht am SPÄTI 24. Folge der Linie auf der Karte', at: at('pfand'), ev: 'pfand', pay: 5, say: 'Joe: Sauber! Der Automat steht am Späti, gleich gegenüber.' },
  { id: 'essen', ch: 1, t: 'Kauf dir im Späti etwas zu essen', d: 'Hunger kostet Ausdauer', at: at('shop'), ev: 'eat', cut: 'bruno' },
  { id: 'zurueck', ch: 1, t: 'Zeig Joe deinen neuen Freund', d: 'Er wartet am Feuer im Lager', at: at('joe'), ev: 'joe', cut: 'razzia' },
  { id: 'flucht', ch: 1, t: 'Entkomme der Police', d: 'Versteck dich in einer Mülltonne oder Gasse, raus aus dem Suchkreis', at: () => G.wanted.level ? G.near?.hide : null, enter() { if (!G.wanted.level) G.wanted.force(1); }, ok: () => !G.wanted.level && G.quest.age > 3, ev: 'escape', cut: 'geldboerse', after(k) { if (k === 1) { G.player.gain(80, 'Geldbörse behalten'); G.quest.crim += 2; G.quest.f.wallet = 0; } else { G.quest.f.wallet = 1; G.quest.hon += 2; } } },
  { id: 'lena', ch: 1, if: () => G.quest.f.wallet, t: 'Bring Lena ihre Geldbörse', d: 'Sie wartet vor der Bäckerei Krume', at: at('lena'), ev: 'lena', cut: 'lena', after() { G.player.gain(20, 'Lenas Finderlohn'); } },
  { id: 'holz', ch: 1, t: 'Sammle Holz für das Feuer', d: 'Vier Bretter liegen rund um das Lager', run: collect(() => [[-9, 6], [10, 9], [-6, 15], [14, -5]].map(([a, b]) => spot(P.joe.x + a, P.joe.z + b)), 'Holz aufheben'), enter() { G.ui.say('Joe: Heute Nacht wird es kalt. Ohne Holz kein Feuer, Jamy.', 6); } },
  { id: 'streit', ch: 1, t: 'Verteidige das Lager', d: 'Zwei Kerle wollen den Leuten ihr Pfand wegnehmen. Bruno hilft dir', run: fight(() => ({ x: P.joe.x - 3, z: P.joe.z + 5 }), { n: 2, gun: 0, r: 6, hp: 42, wake: 30 }), cut: 'c1_streit' },
  { id: 'feuer', ch: 1, t: 'Geh zurück zu Joe ans Feuer', d: 'Er will dir etwas zeigen', at: at('joe'), ev: 'joe', cut: 'ende1', then: 'start2' },
  { id: 'anlassen', ch: 2, t: 'Steig in deine Rostlaube', d: 'Gib so lange Gas, bis der Motor anspringt', at: () => G.player.own, ev: 'start', say: 'Joe: Einfach Gas geben. Irgendwann springt er an.' },
  { id: 'zumia', ch: 2, t: 'Fahr zu Mia auf den Schrottplatz', d: 'Und mach unterwegs nichts kaputt', at: at('mia'), ev: 'mia', cut: 'mia' },
  { id: 'kunde', ch: 2, t: 'Bring den Kombi zu Mias Kunden', d: 'Er wartet am Parkhaus in der Innenstadt. Bitte ohne Dellen', run: deliver(() => ['kombi', '#3f6b8c', P.yard.x + 3, P.yard.z + 4, Math.PI / 2, {}], () => ({ x: P.parkhaus.x, z: P.parkhaus.z + 6 }), { r: 10, min: 45 }), pay: 30, enter() { G.ui.say('Mia: Moment! Bevor du losziehst: Bring für mich noch einen Wagen weg. Dann weiß ich, ob ich dir trauen kann.', 6); } },
  { id: 'kunde2', ch: 2, t: 'Geh zurück zu Mia', d: 'Schrottplatz im Rostviertel', at: at('mia'), ev: 'mia', cut: 'c2_kunde' },
  { id: 'spule', ch: 2, t: 'Hol die Zündspule bei Nadja', d: 'Container-Depot im Hafen, über die Brücke nach Osten', at: at('depot'), ev: 'nadja', cut: 'rico', after(k) { const q = G.quest; q.f.tasche = k === 0 ? 1 : 0; if (k === 0) q.crim += 2; else q.hon += 2; } },
  { id: 'tasche', ch: 2, if: () => G.quest.f.tasche, t: 'Bring Ricos Tasche ins Parkhaus', d: 'Innenstadt, über die Nordbrücke. Die Police darf dich nicht stoppen', at: at('parkhaus'), enter() { G.later(14, () => { if (G.quest.q.id === 'tasche' && !G.wanted.level) { G.wanted.force(2); G.ui.say('Funk: Verdächtige Tasche gesehen. Alle Wagen Richtung Hafen!', 5); } }); }, ok: () => !G.wanted.seen && hyp(G.player.x - P.parkhaus.x, G.player.z - P.parkhaus.z) < 7, after() { G.player.gain(150, 'Rico hat bezahlt'); } },
  { id: 'arbeit', ch: 2, if: () => !G.quest.f.tasche, t: 'Verdiene Geld mit einem ehrlichen Job', d: 'Autos waschen, Essen ausliefern, Taxi oder Musik. Alle Jobs stehen im Handy', at: at('wash'), ev: 'job', pay: 40, say: 'Nadja: Gut so, Jamy. Ali am Strand sucht jemanden, der Autos wäscht.' },
  { id: 'reifen', ch: 2, t: 'Besorg vier gebrauchte Reifen', d: 'Deine sind platt. Im Hafen liegen welche herum', run: collect(() => [[12, 14], [-10, 12], [18, 4], [-14, 22]].map(([a, b]) => spot(P.depot.x + a, P.depot.z + b)), 'Reifen mitnehmen'), enter() { G.ui.say('Mia: Deine Reifen sind übrigens auch hin. Bring gleich vier Stück mit!', 6); } },
  { id: 'teil', ch: 2, t: 'Bring Mia die Zündspule', d: 'Zurück zum Schrottplatz im Rostviertel', at: at('mia'), ev: 'mia', cut: 'fertig' },
  { id: 'garage', ch: 3, t: 'Kauf die Garage im Garagenhof', d: 'Hundert Euro. Fehlt etwas? Pfand und Jobs helfen', p: () => G.player.garage ? '' : `${euro(Math.min(100, G.player.money))} / 100 €`, at: at('garage'), ev: 'garage', ok: () => G.player.garage, cut: 'garage' },
  { id: 'korb', ch: 3, t: 'Besorg Brunos neues Zuhause', d: 'Ein Korb, ein Napf und ein Ball. Schau dich in der Stadt um', run: collect(() => [{ ...spot(P.shop.out[0] + 5, P.shop.out[1] + 3), say: 'Emre: Den Napf kannst du haben. Für Bruno nur das Beste!' }, { ...spot(P.stage.x - 6, P.stage.z + 6), say: 'Jamy: Ein Ball. Der gehört jetzt Bruno.' }, { ...spot(P.yard.x - 7, P.yard.z + 7), say: 'Mia: Nimm den alten Korb. Da hat früher mein Werkzeug drin geschlafen.' }], 'Mitnehmen') },
  { id: 'korb2', ch: 3, t: 'Richte Brunos Platz ein', d: 'In deiner Garage', run: goTo(() => ({ x: P.garage.cx, z: P.garage.z - 1 }), 7, { foot: true }), at: at('garage'), cut: 'c3_hund', after() { G.quest.f.hundHeim = 1; G.later(4, () => G.ui.toast('Bruno wohnt jetzt in der Garage. Mit „Komm“ nimmst du ihn mit.', 'good')); } },
  { id: 'tunen', ch: 3, t: 'Mach dein Auto schöner oder schneller', d: 'Park es in der Garage und geh an die Werkbank', at: at('garage'), ev: 'tune' },
  { id: 'probe', ch: 3, t: 'Übe die Strecke mit Dex', d: 'Drei Punkte im Hafen, und die Uhr läuft', run: tour(() => [[P.race.x, P.race.z + 10], [P.depot.x, P.depot.z + 9], [P.club ? P.club.x : P.race.x - 60, P.club ? P.club.z + 8 : P.race.z - 40], [P.race.x, P.race.z + 10]].map(([x, z]) => ({ x, z })), 75, { r: 13, txt: ['Weiter!', 'Nicht bremsen!', 'Und zurück!'] }), enter() { G.ui.say('Dex: Rico ist schnell. Zeig mir erst mal, ob du überhaupt lenken kannst!', 6); } },
  { id: 'rennen', ch: 3, t: 'Stell dich Rico beim Rennen', d: 'Treffpunkt der Straßenrennen im Hafen. Komm mit deinem Auto', at: at('race'), ev: 'duell', cut: 'duell', after() { G.jobs.start('race', { duel: true }); }, enter() { G.ui.message('Rico', 'Hab gehört, deine Rostlaube fährt wieder. Hafen, heute Nacht. Oder traust du dich nicht?'); } },
  { id: 'ziel', ch: 3, t: 'Fahr das Rennen gegen Rico zu Ende', d: 'Eine Runde. Gewinnen ist schön, aber kein Muss', at: () => G.jobs.cur ? null : P.race, ev: 'duellfertig', cut: 'duell2', after() { if (G.quest.f.rennen === 1) G.player.gain(120, 'Renngewinn'); } },
  { id: 'strand', ch: 3, t: 'Triff Mia am Strand', d: 'Sie wartet am Wasser', at: at('sunset'), ev: 'sunset', cut: 'ende2', enter() { G.ui.message('Mia', 'Komm zum Strand. Bring Bruno mit. Und Pommes!'); } },
  ...STEPS2, ...STEPS3, ...STEPS4,
], MEHR);
export class Story {
  constructor() { this.i = 0; this.f = {}; this.hon = 0; this.crim = 0; this.age = 0; this.task = null; this.side = null; this.tries = 0; }
  get main() { return STEPS[this.i]; }
  get q() { const s = this.side; return s ? s.S.steps[s.i] : this.main; }
  get quiet() { return !!this.task?.quiet; }
  prog() { const q = this.q; return this.task?.p?.() ?? q.p?.(); }
  show(first) { const q = this.q; G.ui.quest(q.t, q.d, this.prog(), this.side ? `Nebenmission: ${this.side.S.n}` : `Kapitel ${q.ch}`); if (first && q.say) this.say(q.say, 7); const c = this.main.ch; if (first && !this.side && this.kn !== c) { if (this.kn && c > this.kn) kapitelNews(c); this.kn = c; } }
  say(t, s) { G.ui.say(t, s ?? Math.max(3.4, t.length * .065 + 1.2)); }
  begin(neu) { if (neu) { G.cine.play(SCENES.intro(), () => { this.show(true); G.save.write(); }); } else { if (this.q.id === 'ziel') this.i--; this.show(); const q = this.q; if (['flucht', 'tasche'].includes(q.id) || q.run || q.ch > 10 && q.enter) this.enter(); } }
  enter() { this.stop(false); const q = this.q; q.enter?.(); if (q.run) this.task = q.run(); this.ls = null; }
  stop(ok) { const t = this.task; this.task = null; t?.end?.(ok); }
  /* Zwischenstand mitten in einer Mission: bleibt beim Laden und beim naechsten Versuch erhalten */
  cpGet() { const c = this.f.cp; return !this.side && c && c.id === this.main.id ? c.n : null; }
  cpSet(n) { if (this.side || this.busy) return; this.f.cp = { id: this.main.id, n }; G.later(.3, () => G.save.write()); G.ui.zwischen?.(); }
  may(k) { return !!(this.q.open?.includes(k) || this.main.open?.includes(k) || this.f.open?.[k]); }
  open(k) { (this.f.open ||= {})[k] = 1; }
  joe() { if (this.q.ev === 'joe') return this.on('joe'); G.audio.play('ui'); this.say(this.main.ch > 4 ? 'Joe: Garage, Partnerin, Hund. Und ich hab dich beim Pfand gesehen, weißt du noch?' : this.q.say?.startsWith('Joe') ? this.q.say : ['Joe: Mach weiter so, Jamy.', 'Joe: Wer nachts schläft, spart Energie.', 'Joe: Nie zweimal in dieselbe Tonne. Glaub mir.'][Math.floor(Math.random() * 3)], 6); }
  on(ev, d) { if (!this.busy && ev === this.q.ev && (!this.q.test || this.q.test(d))) this.next(d); }
  update(dt) {
    if (this.busy || G.cine.on) return; this.age += dt; const q = this.q; if (this.wait > 0) { this.wait -= dt; if (this.wait <= 0) { if (G.player.gone || G.fadeBusy) this.wait = .5; else { this.enter(); this.show(); } } return; }
    if (q.ok?.()) return this.next(); if (this.task && !G.player.gone) { const r = this.task.up(dt); if (typeof r === 'string') return this.fail(r); if (r) { this.stop(true); return this.next(); } } const s = this.prog(); if (s !== this.ls) { this.ls = s; this.show(); }
  }
  /* nicht geschafft: die Aufgabe beginnt von vorn */
  fail(why) { if (this.busy || !this.q.run || this.wait > 0) return; this.stop(false); this.tries++; if (this.f.cp?.n?.t !== undefined) this.f.cp = null; this.wait = ['ko', 'busted'].includes(why) ? 2.5 : 4; if (!['ko', 'busted'].includes(why)) { G.audio.play('no'); G.ui.big('Nicht geschafft', why); } G.ui.quest(this.q.t, 'Gleich geht es noch einmal los', '', null); }
  next() {
    const q = this.q; if (this.busy || !this.side && this.i >= STEPS.length - 1) return; this.busy = true; this.stop(true); this.tries = 0; if (!this.side) this.f.cp = null; const sd = this.side; const fin = pick => { this.busy = false; q.after?.(pick); this.age = 0; this.ls = null; if (sd) { if (++sd.i >= sd.S.steps.length) return this.sideEnd(); } else do this.i++; while (STEPS[this.i].if && !STEPS[this.i].if()); this.show(true); this.enter(); G.save.write(); };
    if (q.pay) G.later(1.2, () => G.player.gain(q.pay, 'Belohnung')); const cut = typeof q.cut === 'function' ? q.cut() : q.cut; if (cut) { this.play(cut, pick => q.then ? this.play(q.then, () => fin(pick)) : fin(pick)); } else { G.audio.play('quest'); G.ui.big('Geschafft', q.t); G.later(1.8, () => fin()); }
  }
  play(id, done) { const go = () => { if (G.player.gone || G.fadeBusy || G.cine.on) return G.later(.5, go); G.cine.play(SCENES[id](), done); }; go(); }
  target() { if (this.busy || this.wait > 0) return null; const a = this.task?.at?.() || this.q.at?.(); if (!a) return null; if (G.room && !G.room.innen(a.x, G.room.y + .5, a.z, .3)) return { x: G.room.out.x, z: G.room.out.z, y: G.room.y }; return { x: a.x, z: a.z, y: a.y }; }
  ending() { return this.hon > this.crim + 1 ? 'ehrlich' : this.crim > this.hon + 1 ? 'kriminell' : 'dazwischen'; }
  /* Nebenmissionen */
  sides() { const c = this.main.ch, hot = ['k6_4', 'k6_5', 'k7_1', 'k9_3a', 'k9_4a', 'k9_4c', 'k9_4d', 'k9_5a', 'k10_4', 'k10_5', 'k14_8', 'k14_11', 'k16_4', 'k17_10', 'k18_8', 'k18_9', 'k20_7', 'k20_9', 'k20_11', 'k20_13'].includes(this.main.id); return Object.entries(SIDE).map(([k, S]) => ({ k, S, done: !!this.f.side?.[k], open: c >= S.ch && !hot })); }
  sideGo(k) { if (this.busy || this.side || G.jobs.cur || G.wanted.level) return; const S = SIDE[k]; this.stop(false); this.busy = true; this.play(S.start, () => { this.busy = false; this.side = { k, S, i: 0 }; this.show(true); this.enter(); }); }
  sideEnd() { const { k, S } = this.side; this.side = null; const neu = !this.f.side?.[k]; (this.f.side ||= {})[k] = 1; if (neu) { this.hon += S.hon || 0; this.crim += S.crim || 0; } G.player.gain(S.pay, S.n); G.ui.big('Nebenmission geschafft', S.n); this.show(); this.enter(); G.save.write(); }
  sideQuit() { if (!this.side || this.busy) return; this.stop(false); this.wait = 0; this.side = null; this.show(); this.enter(); }
  acts(add) { if (this.busy || G.cine.on) return; this.task?.acts?.(add); if (this.side || G.jobs.cur || G.room) return; const p = G.player; for (const s of this.sides()) if (s.open && !s.done) { const a = s.S.at(); if (hyp(a.x - p.x, a.z - p.z) < 3.4) add(a.x, a.z, 3.4, G.wanted.level ? 'Nicht mit der Police im Nacken' : `Nebenmission: ${s.S.n}`, () => G.wanted.level ? G.audio.play('no') : this.sideGo(s.k), -.8); } }
}
void newPlate; void C;
