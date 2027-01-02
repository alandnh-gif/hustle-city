/* Autoradio: sechs Sender. Jedes Lied wird im Browser komponiert und im Hintergrund fertig gerechnet,
   darum kostet die Musik beim Fahren fast keine Rechenzeit und keinen Platz in der Datei. */
import { G } from './state.js';
import { clamp } from './util.js';
import { komponiere } from './synth.js';
import { radioNews, gibtNews, NEWS } from './nachrichten.js';
const NEWSTXT = t => Object.values(NEWS).some(L => L.some(q => q[0] === t));
const $ = i => document.getElementById(i);

const MOLL = [0, 2, 3, 5, 7, 8, 10], DUR = [0, 2, 4, 5, 7, 9, 11], DOR = [0, 2, 3, 5, 7, 9, 10];
/* [Titel, Band, Tempo, Grundton, Leiter, Akkorde je Takt (Stufen), Startzahl] */
export const SENDER = [
  { id: 'hafen', n: 'Hafenwelle', f: '98,3', art: 'House am Meer', mod: 'Jonte', c: '#3ad1c8', stil: 'house', L: [['Salzluft', 'Küstenkinder', 120, 45, MOLL, [0, 5, 2, 6], 11], ['Tausend Lichter', 'Mole Zwei', 123, 41, DUR, [0, 4, 5, 3], 27], ['Ebbe und Flut', 'Tiefgang', 118, 48, DOR, [0, 3, 0, 6], 35]] },
  { id: 'beton', n: 'Beton FM', f: '101,7', art: 'Hip-Hop', mod: 'Kante', c: '#e0a030', stil: 'hiphop', L: [['Pfandkönig', 'Block Neun', 88, 41, MOLL, [0, 0, 5, 4], 4], ['Asphaltkind', 'Karo und Kalle', 82, 43, MOLL, [0, 3, 5, 6], 19], ['Kein Plan B', 'Nordkurve', 93, 38, DOR, [0, 6, 3, 0], 52]] },
  { id: 'neon', n: 'Neon 80', f: '88,0', art: 'Synthwave', mod: 'Vega', c: '#ff3d8b', stil: 'synth', L: [['Nachtfahrt', 'Chromherz', 104, 45, MOLL, [0, 5, 6, 4], 8], ['Videothek', 'Die Kassetten', 112, 40, MOLL, [0, 2, 6, 5], 23], ['Letzte Ausfahrt', 'Laserblau', 98, 43, MOLL, [5, 6, 0, 0], 71]] },
  { id: 'rock', n: 'Rost und Rock', f: '94,5', art: 'Rock', mod: 'Bulli', c: '#d94b2b', stil: 'rock', L: [['Zündschlüssel', 'Ölwechsel', 138, 40, MOLL, [0, 5, 2, 6], 6], ['Vollgas Erna', 'Die Auspuffe', 152, 45, DUR, [0, 3, 4, 3], 31], ['Alte Karre', 'Rostlaube', 126, 38, MOLL, [0, 6, 5, 6], 44]] },
  { id: 'sol', n: 'Sol FM', f: '106,2', art: 'Sommer und Latin', mod: 'Marisol', c: '#ffc23d', stil: 'latin', L: [['Limonada', 'Sol y Mar', 96, 45, MOLL, [0, 5, 2, 6], 14], ['Barfuß', 'Las Palmas Crew', 100, 43, DUR, [0, 4, 5, 3], 38], ['Calle Ocho Uhr', 'Marisma', 92, 40, MOLL, [0, 3, 6, 4], 59]] },
  { id: 'cafe', n: 'Café Mitternacht', f: '91,1', art: 'Jazz und Lo-Fi', mod: 'Henriette', c: '#a98bff', stil: 'lofi', L: [['Regen auf Glas', 'Trio Laterne', 76, 41, DUR, [1, 4, 0, 5], 9], ['Zweiter Kaffee', 'Blaue Stunde', 82, 46, DOR, [0, 3, 0, 4], 25], ['Halb drei', 'Quartett Flur', 70, 43, DUR, [3, 2, 1, 0], 63]] }];
/* Moderation: [Text, wann passt es] */
export const MODERATION = {
  hafen: [['Moin, Rustcrown City! Hier ist Hafenwelle, und ich bin Jonte. Fenster runter, Sonne rein!', 'tag'], ['Hafenwelle, der Sender mit Salz auf der Haut. Weiter geht es mit Musik.'], ['Am Strand sind heute alle Liegen belegt. Also bleib im Auto und dreh lauter.', 'tag'], ['Es ist spät, die Möwen schlafen schon. Nur wir zwei sind noch wach.', 'nacht']],
  beton: [['Beton FM, hier ist Kante. Beats, so hart wie der Asphalt unter dir.'], ['Kleiner Tipp von mir: Wer rennt, macht sich verdächtig. Wer schlendert, hat Stil.'], ['Grüße an alle, die heute Pfand sammeln. Jeder Boss hat klein angefangen.'], ['Ich höre Sirenen. Falls du das bist: ganz ruhig weiterfahren.', 'police']],
  neon: [['Neon Achtzig. Ich bin Vega, und die Nacht gehört uns.', 'nacht'], ['Du fährst, ich spiele. So einfach kann das Leben sein.'], ['Schalte deine Scheinwerfer ein und dein Handy aus. Hier kommt mehr Neon.'], ['Regen auf der Scheibe, Neonlicht im Spiegel. Schöner wird es heute nicht.', 'regen']],
  rock: [['Hier ist Rost und Rock, mit Bulli am Mikrofon. Anschnallen!'], ['Mein Auto klappert genau im Takt. Perfekt, dann spiele ich was dazu.'], ['Wer bei diesem Lied nicht mitwippt, hat die Handbremse angezogen.'], ['Nachts um die Häuser ziehen geht nur mit lauten Gitarren.', 'nacht']],
  sol: [['Sol FM! Hier ist Marisol, und bei mir ist immer Sommer.'], ['Tanzen am Steuer ist erlaubt. Aber bitte nur mit den Schultern!'], ['Grüße gehen raus an die Strandbar. Stellt schon mal die Gläser kalt!'], ['Draußen regnet es? Egal. Mach die Musik lauter, dann hörst du es nicht.', 'regen']],
  cafe: [['Café Mitternacht. Ich bin Henriette. Lehn dich zurück.'], ['Dieses Stück ist für alle, die noch einen langen Weg nach Hause haben.'], ['Ein guter Tag beginnt mit Kaffee. Ein guter Abend endet mit Musik.'], ['Falls neben dir ein Hund sitzt: Kraul ihn einmal von mir.', 'hund']] };

const SR = 24000, BARS = 24, VON = 4, BIS = 20; /* Takte 4 bis 20 laufen zweimal */
export const laenge = s => { const b = 240 / s[2]; return { takt: b, puffer: BARS * b + 1.2, loop: [VON * b, BIS * b], ganz: (BARS + BIS - VON) * b + .6 }; };

/* Ein Lied im Hintergrund rechnen lassen. Erlaubt der Browser das nicht, wird es in kleinen Haeppchen zwischen den Bildern gerechnet */
let W = null, wn = 0; const warte = new Map();
function arbeiter() { if (W !== null) return W; try { const u = URL.createObjectURL(new Blob([`const K=${komponiere.toString()};onmessage=e=>{const[n,a]=e.data,g=K(...a);let r;do{r=g.next()}while(!r.done);postMessage([n,r.value[0],r.value[1]],[r.value[0].buffer,r.value[1].buffer])}`], { type: 'text/javascript' })); W = new Worker(u); W.onmessage = e => { const f = warte.get(e.data[0]); warte.delete(e.data[0]); f?.[0]([e.data[1], e.data[2]]); }; W.onerror = () => { W = false; for (const f of warte.values()) f[1](); warte.clear(); }; } catch { W = false; } return W; }
const stueck = a => new Promise(ok => { const g = komponiere(...a), f = () => { const t = performance.now(); let r; do r = g.next(); while (!r.done && performance.now() - t < 5); r.done ? ok(r.value) : setTimeout(f, 16); }; f(); });
export async function rechne(stil, lied) {
  const a = [stil, lied, SR, BARS]; let r = null; if (arbeiter()) try { r = await new Promise((ok, no) => { const n = ++wn; warte.set(n, [ok, no]); W.postMessage([n, a]); }); } catch { } if (!r) r = await stueck(a);
  const c = G.audio.c, b = c ? c.createBuffer(2, r[0].length, SR) : { getChannelData: k => r[k], duration: r[0].length / SR, sampleRate: SR }; if (c) for (let k = 0; k < 2; k++) b.copyToChannel ? b.copyToChannel(r[k], k) : b.getChannelData(k).set(r[k]); return b;
}

/* Das Radio selbst: an im Auto, aus beim Aussteigen, jeder Sender laeuft weiter, auch wenn du weg schaltest */
export class Radio {
  constructor() { this.i = 0; this.an = false; this.v = 1; this.nr = {}; this.seq = 0; this.cache = new Map(); this.zeig = 0; this.sagT = {}; this.zuletzt = {}; }
  get s() { return this.i ? SENDER[this.i - 1] : null; }
  stand() { return [this.i, this.nr]; } laden(a) { if (Array.isArray(a)) { this.i = clamp(a[0] | 0, 0, SENDER.length); this.nr = a[1] || {}; } else this.i = 1; }
  waehle(i, leise) { const n = SENDER.length + 1, v = ((i % n) + n) % n; if (v === this.i && this.an) return; this.i = v; this.zeig = 4; if (this.an) { this.stopp(.05); if (v) { G.audio.noise(.4, 1800, .07, 'bandpass', .5, 3600); this.start(); } else G.audio.play('ui'); } if (!leise) this.chip(); G.stats.radio = (G.stats.radio || 0) | 1 << v; G.ach?.(); }
  weiter(d = 1) { if (!this.kann()) return false; this.waehle(this.i + d); return true; }
  kann() { const c = G.player?.car; return !!c && c.type !== 'ruder'; }
  stopp(k = .25) { this.seq++; const A = G.audio; if (this.g && A.c) { const g = this.g, q = this.src, m = this.ms; g.gain.setTargetAtTime(0, A.c.currentTime, k); setTimeout(() => { for (const x of [q, m]) try { x?.stop(); } catch { } g.disconnect(); }, k * 5000 + 60); } this.g = this.src = this.ms = null; this.sagt = ''; }
  async puffer(s, k) { const id = s.id + k; if (this.cache.has(id)) return this.cache.get(id); const p = rechne(s.stil, s.L[k]); this.cache.set(id, p); while (this.cache.size > 2) this.cache.delete(this.cache.keys().next().value); return p; }
  async start(mitte = true) {
    const A = G.audio, s = this.s; if (!s || !A.c) return; const me = ++this.seq, k = this.nr[s.id] = (this.nr[s.id] ?? Math.random() * 3 | 0) % s.L.length; let b; try { b = await this.puffer(s, k); } catch (e) { console.warn('Radio', e); return; } if (this.seq !== me || !this.an) return;
    const c = A.c, T = laenge(s.L[k]), g = this.g = c.createGain(), q = this.src = c.createBufferSource(); q.buffer = b; g.gain.value = 0; g.gain.setTargetAtTime(1, c.currentTime, .12); q.connect(g); g.connect(A.rad); q.loop = true; q.loopStart = T.loop[0]; q.loopEnd = T.loop[1]; const ab = mitte ? Math.random() * T.loop[1] * .8 : 0, t = c.currentTime; q.start(t, ab);
    /* nach zwei Durchgaengen die Schleife verlassen und ausspielen */
    const L = T.loop[1] - T.loop[0], raus = t + (T.loop[1] - ab) + (ab < T.loop[0] + L * .5 ? L * .0 : 0) + L; this.raus = raus; this.ende = raus + (T.puffer - T.loop[1]) - 1.2; this.lied = s.L[k]; this.vor = false; this.ls = q; if (!mitte) this.chip();
  }
  passt(w) { const h = G.hour; return !w || w === 'tag' && h > 7 && h < 19 || w === 'nacht' && (h > 21 || h < 5.5) || w === 'regen' && G.rain > .3 || w === 'police' && G.wanted.level > 0 || w === 'hund' && !!G.dog?.drin; }
  /* Moderation zwischen den Liedern: leise Musik, Stimme darueber */
  ansage() {
    if (gibtNews() && G.cine.voice) { const n = radioNews(), q = n && G.cine.line('r_news', n.txt); if (q) return this.sprich(n.txt, q); if (n) { this.sagt = n.txt; this.zeig = Math.max(this.zeig, 7); this.chip(); G.later(7, () => { if (this.sagt === n.txt) { this.sagt = ''; this.chip(); } }); return 7; } }
    const s = this.s, A = G.audio, L = MODERATION[s.id], F = L.filter(l => this.passt(l[1]) && this.zuletzt[s.id] !== l[0]), l = F.find(x => x[1] && Math.random() < .6) || F[Math.random() * F.length | 0]; if (!l || !G.cine.voice) return 0; const q = G.cine.line('r_' + s.id, l[0]); if (!q) return 0; this.zuletzt[s.id] = l[0]; return this.sprich(l[0], q);
  }
  sprich(txt, q) {
    const A = G.audio, c = A.c, o = G.cine.v0 + q[0], me = this.seq;
    c.decodeAudioData(G.cine.vb.slice(o, o + q[1]).buffer, b => { if (this.seq !== me || !this.an) return; const m = this.ms = c.createBufferSource(), g = c.createGain(); m.buffer = b; g.gain.value = 1.15; m.connect(g); g.connect(A.radV); m.start(); this.sagt = txt; this.zeig = Math.max(this.zeig, q[2] + .5); this.chip(); m.onended = () => { if (this.ms === m) { this.ms = null; this.sagt = ''; this.chip(); } }; }, () => { }); return q[2];
  }
  tick(dt) {
    const A = G.audio, an = this.kann() && !G.cine.on && !!A.c && !G.player.gone; if (an !== this.an) { this.an = an; if (an) { this.zeig = 4; this.start(); this.chip(); } else { this.stopp(.2); this.chip(); } }
    if (this.zeig > 0) { this.zeig -= dt; if (this.zeig <= 0) this.chip(); } if (!this.an || !A.c) return; const t = A.c.currentTime;
    /* leiser, wenn jemand spricht oder ein Menue offen ist */
    const v = (G.cine.src ? .28 : 1) * (G.menu ? .4 : 1) * (this.ms ? .34 : 1); if (v !== this.dv) { this.dv = v; A.rad.gain.setTargetAtTime(.62 * v, t, .14); } { const w = (G.cine.src ? .2 : 1) * (G.menu ? .4 : 1); if (w !== this.dw) { this.dw = w; A.radV.gain.setTargetAtTime(w, t, .1); } }
    if (this.src && this.src.loop && t > this.raus - .5) this.src.loop = false;
    if (this.src && !this.vor && t > this.ende - 14) { this.vor = true; const s = this.s; this.puffer(s, (this.nr[s.id] + 1) % s.L.length).catch(() => { }); }
    if (this.src && t > this.ende) { const s = this.s; this.nr[s.id] = (this.nr[s.id] + 1) % s.L.length; this.stopp(.3); this.start(false).then(() => { if (this.src) this.ansage(); }); }
    else if (this.src && !this.ms && this.s && ((this.sagT[this.s.id] ?? 0) < t || gibtNews() && t > (this.nT || 0)) && t > (this.erst ??= t + 9)) { this.sagT[this.s.id] = t + 75 + Math.random() * 40; this.nT = t + 40; this.ansage(); }
  }
  chip() { const e = $('radio'); if (!e) return; const s = this.s, da = this.an && this.zeig > 0; e.className = da ? 'on' : ''; if (!da) return; e.style.setProperty('--c', s?.c || '#9a93ab'); e.innerHTML = s ? `<i></i><div><b>${s.n} <em>${s.f}</em></b><span>${this.sagt ? `${NEWSTXT(this.sagt) ? 'Nachrichten' : s.mod}: ${this.sagt}` : this.lied && SENDER.find(q => q.L.includes(this.lied)) === s ? `${this.lied[0]} · ${this.lied[1]}` : s.art}</span></div>` : '<i class="aus"></i><div><b>Radio aus</b><span>Nächster Sender: Taste N</span></div>'; }
}
