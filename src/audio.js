/* Alle Geraeusche entstehen im Browser, nur die Lademusik ist eine Datei. */
import { clamp, rnd } from './util.js';
import { opt } from './opt.js';
import { Maschine, hupton } from './motor.js';
export class Sound {
  constructor() { this.on = true; }
  start() {
    if (this.c) { this.c.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.c = new C(); c.resume(); /* drei Wege mit eigener Lautstaerke: m = Effekte, mu = Musik, vo = Stimmen */
    const M = this.M = c.createGain(); M.gain.value = this.on ? .8 : 0; for (const k of ['m', 'mu', 'vo', 'rad', 'radV']) this[k] = c.createGain(); this.m.connect(M); this.mu.connect(M); this.vo.connect(M); this.rad.connect(this.mu); this.radV.connect(this.vo); this.laut(); const k = c.createDynamicsCompressor(); const lp = this.lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 20000; M.connect(lp); lp.connect(k); k.connect(c.destination);
    const n = this.nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  /* Regler sind gehoerrichtig: halb auf dem Regler klingt auch halb so laut */
  laut() { if (!this.c) return; const t = this.c.currentTime, f = v => v * v; this.m.gain.setTargetAtTime(f(opt.fx), t, .03); this.mu.gain.setTargetAtTime(f(opt.mus) * 1.25, t, .03); this.vo.gain.setTargetAtTime(f(opt.voi), t, .03); }
  async music(b64) { if (!this.c) return; if (!b64) return; const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); try { const b = await this.c.decodeAudioData(u.buffer); this.mus = this.c.createBufferSource(); this.mus.buffer = b; this.musG = this.c.createGain(); this.musG.gain.value = .95; this.mus.connect(this.musG); this.musG.connect(this.mu); this.mus.start(); } catch (e) { console.warn('Musik', e); } }
  stopMusic() { if (!this.mus) return; const t = this.c.currentTime; this.musG.gain.setTargetAtTime(0, t, .06); const m = this.mus; this.mus = null; setTimeout(() => { try { m.stop(); } catch { } }, 350); }
  setOn(v) { this.on = v; if (this.M) this.M.gain.setTargetAtTime(v ? .8 : 0, this.c.currentTime, .05); }
  tauch(v) { if (this.lp && this.tv !== v) { this.tv = v; this.lp.frequency.setTargetAtTime(v ? 520 : 20000, this.c.currentTime, .06); } }
  pause(v) { this.world && this.world.gain.setTargetAtTime(v ? 0 : 1, this.c.currentTime, .08); }
  noise(dur, freq, vol, type = 'bandpass', q = 1, to) { if (!this.c || !this.on) return; const c = this.c, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nb; s.loop = true; f.type = type; f.frequency.setValueAtTime(freq, t); if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur); f.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(f); f.connect(g); g.connect(this.m); s.start(t, rnd(1.5)); s.stop(t + dur + .02); }
  tone(f, dur, vol, type = 'sine', to, at = 0) { if (!this.c || !this.on) return; const c = this.c, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g); g.connect(this.m); o.start(t); o.stop(t + dur + .03); }
  /* Hundebellen: rauer Ton durch zwei Mund-Resonanzen, schnell auf und zu */
  bell(v) { if (!this.c || !this.on) return; const c = this.c, t = c.currentTime, f = rnd(250, 290), o = c.createOscillator(), o2 = c.createOscillator(), n = c.createBufferSource(), g = c.createGain(), e = c.createGain(); o.type = 'sawtooth'; o2.type = 'square'; for (const [q, k] of [[o, 1], [o2, .503]]) { q.frequency.setValueAtTime(f * k * .8, t); q.frequency.linearRampToValueAtTime(f * k * 1.75, t + .035); q.frequency.exponentialRampToValueAtTime(f * k * .62, t + .19); } n.buffer = this.nb; const ng = c.createGain(); ng.gain.value = .5; n.connect(ng); ng.connect(g); const q2 = c.createGain(); q2.gain.value = .45; o.connect(g); o2.connect(q2); q2.connect(g); for (const [F, Q, A] of [[620, 3.2, 1], [1250, 4, .75], [2500, 3, .28]]) { const b = c.createBiquadFilter(), a = c.createGain(); b.type = 'bandpass'; b.Q.value = Q; b.frequency.setValueAtTime(F * .75, t); b.frequency.linearRampToValueAtTime(F * 1.15, t + .05); b.frequency.linearRampToValueAtTime(F * .7, t + .19); a.gain.value = A; g.connect(b); b.connect(a); a.connect(e); } e.gain.setValueAtTime(.0001, t); e.gain.linearRampToValueAtTime(1.05 * v, t + .018); e.gain.setValueAtTime(1.0 * v, t + .07); e.gain.exponentialRampToValueAtTime(.0008, t + .24); e.connect(this.m); o.start(t); o2.start(t); n.start(t, rnd(1)); o.stop(t + .26); o2.stop(t + .26); n.stop(t + .26); }
  play(k, v = 1) { const N = this.noise.bind(this), T = this.tone.bind(this);
    switch (k) {
      case 'step': N(.07, rnd(260, 420), .1 * v, 'bandpass', .8); break;
      case 'moewe': { const f = rnd(900, 1250), n = 2 + (Math.random() * 3 | 0); for (let i = 0; i < n; i++) { T(f * 1.5, .2, .035 * v, 'sawtooth', f * .85, i * .24 + rnd(.03)); T(f * 3, .18, .018 * v, 'triangle', f * 1.8, i * .24); } break; }
      case 'ball': T(190, .09, .4 * v, 'sine', 95); N(.05, 850, .35 * v, 'bandpass', 1.2); break;
      case 'blubb': for (let i = 0; i < 4; i++) T(rnd(260, 520), .07, .09 * v, 'sine', rnd(600, 950), i * rnd(.05, .1)); break;
      case 'atem': N(.5, 900, .3 * v, 'bandpass', .8, 2200); break;
      case 'swing': N(.16, 700, .13, 'bandpass', 1.2, 1900); break;
      case 'punch': N(.1, 320, .7 * v, 'lowpass'); T(150, .13, .5 * v, 'sine', 55); N(.03, 2400, .16); break;
      case 'block': N(.07, 900, .3, 'bandpass', 2); T(210, .08, .2, 'triangle', 120); break;
      case 'bottle': T(2300, .22, .1, 'sine', 2220); T(3480, .16, .06, 'sine', 0, .01); N(.03, 5200, .06, 'highpass'); break;
      case 'cash': [1250, 1660, 2100].forEach((f, i) => T(f, .22, .1, 'triangle', 0, i * .06)); break;
      case 'door': N(.09, 220, .5, 'lowpass'); T(95, .1, .3, 'square', 60); break;
      case 'crank': for (let i = 0; i < 6; i++) T(78 + (i % 2) * 14, .1, .22, 'sawtooth', 60, i * .13); break;
      case 'startup': N(.5, 160, .5, 'lowpass', 1, 420); T(60, .5, .3, 'sawtooth', 110); break;
      case 'crash': N(.35, 900, .75 * v, 'lowpass', 1, 180); N(.22, 3200, .22 * v, 'highpass'); T(90, .25, .4 * v, 'square', 40); break;
      case 'blech': N(.12, 1900, .5 * v, 'bandpass', 2.2, 700); [312, 487, 731, 1190].forEach((f, i) => T(f * rnd(.96, 1.05), .5 - i * .07, .17 * v, 'triangle', f * .97, i * .006)); T(74, .2, .4 * v, 'sine', 38); break;
      case 'tonne': N(.3, 420, .7 * v, 'bandpass', 1.4, 190); [128, 203, 341].forEach((f, i) => T(f * rnd(.95, 1.05), .32, .2 * v, 'square', f * .8, i * .01)); N(.18, 2600, .16 * v, 'highpass'); break;
      case 'holz': N(.06, 1500, .6 * v, 'bandpass', 1.1); N(.16, 700, .55 * v, 'bandpass', 1.6, 260); T(170, .07, .3 * v, 'square', 80); for (let i = 1; i < 4; i++) setTimeout(() => N(.05, rnd(900, 2100), .3 * v, 'bandpass', 2), i * rnd(25, 60)); break;
      case 'zaun': for (let i = 0; i < 7; i++) setTimeout(() => { N(.05, rnd(1800, 3800), .24 * v, 'bandpass', 5); T(rnd(620, 1500), .16, .06 * v, 'triangle'); }, i * rnd(18, 42)); N(.25, 600, .4 * v, 'bandpass', 1, 200); break;
      case 'plop': N(.06, 260, .3 * v, 'lowpass'); break;
      case 'dose': T(rnd(1500, 2300), .07, .1 * v, 'triangle', 1200); N(.03, 3600, .1 * v, 'bandpass', 3); break;
      case 'star': T(440, .16, .16, 'square', 0); T(660, .22, .16, 'square', 0, .13); break;
      case 'clear': [523, 659, 784].forEach((f, i) => T(f, .3, .13, 'triangle', 0, i * .1)); break;
      case 'quest': [392, 523, 659, 784].forEach((f, i) => T(f, .34, .13, 'triangle', 0, i * .09)); break;
      case 'no': T(190, .14, .16, 'square', 150); break;
      case 'ui': T(720, .05, .07, 'triangle', 900); break;
      case 'taser': for (let i = 0; i < 9; i++) N(.03, 3800, .2 * v, 'bandpass', 3); T(118, .3, .12, 'square'); break;
      case 'shot_revolver': N(.2, 1500, .95 * v, 'lowpass', .8, 190); N(.05, 4600, .5 * v, 'highpass'); T(140, .15, .6 * v, 'triangle', 40); N(.95, 440, .14 * v, 'lowpass', .5, 90); break;
      case 'shot_mp': N(.09, 2500, .55 * v, 'lowpass', .9, 420); N(.03, 5600, .35 * v, 'highpass'); T(230, .06, .3 * v, 'triangle', 90); N(.35, 700, .06 * v, 'lowpass', .5, 180); break;
      case 'shot_praezi': N(.26, 2300, 1.15 * v, 'lowpass', .8, 160); N(.05, 6200, .55 * v, 'highpass'); T(120, .2, .7 * v, 'triangle', 32); N(1.7, 420, .2 * v, 'lowpass', .5, 70); setTimeout(() => N(.05, 2400, .25 * v, 'bandpass', 4), 420); setTimeout(() => N(.05, 1700, .3 * v, 'bandpass', 4), 620); break;
      case 'rakete': N(.25, 900, .6 * v, 'lowpass', .7, 200); N(.9, 1400, .32 * v, 'bandpass', .8, 4200); break;
      case 'explosion': N(.9, 900, 1.2 * v, 'lowpass', .7, 60); N(2.2, 160, .6 * v, 'lowpass', .6, 40); T(70, .5, .8 * v, 'sine', 28); for (let i = 0; i < 16; i++) setTimeout(() => N(.03, rnd(2600, 6500), .22 * v, 'bandpass', 3), 180 + i * rnd(25, 60)); break;
      case 'quietsch': N(.5, 2100, .2 * v, 'bandpass', 7, 2600); N(.45, 2900, .12 * v, 'bandpass', 9, 2300); break;
      case 'splash': N(.6, 900, .5 * v, 'bandpass', .6, 300); N(.3, 3000, .16 * v, 'highpass'); break;
      case 'thunder': N(2.6, 120, .55 * v, 'lowpass', .7, 40); break;
      case 'knurr': T(rnd(85, 105), .42, .26 * v, 'sawtooth', 70); N(.4, 240, .16 * v, 'bandpass', 2); break;
      case 'biss': T(rnd(210, 260), .12, .3 * v, 'sawtooth', 90); N(.09, 1500, .22 * v, 'bandpass', 1.2); break;
      case 'bark': this.bell(v); break;
      case 'hech1': N(.13, 1500, .05 * v, 'bandpass', .9, 2400); break;
      case 'hech2': N(.11, 900, .042 * v, 'bandpass', .9, 620); break;
      case 'schmatz': N(.07, 700, .16 * v, 'bandpass', 2.4, 1500); N(.05, 2600, .05 * v, 'bandpass', 3); break;
      case 'schuettel': for (let i = 0; i < 12; i++) setTimeout(() => N(.06, 1100 + (i % 2) * 500, .11 * v * (1 - i / 14), 'bandpass', 1.1), i * 88); break;
      case 'whine': T(620, .5, .06 * v, 'sine', 900); break;
      case 'bus': N(1.1, 300, .5, 'lowpass', .8, 90); N(.5, 4200, .16, 'highpass'); T(70, 1, .3, 'sawtooth', 52); break;
      case 'tresor': N(.08, 900, .8 * v, 'bandpass', 2, 300); T(95, .3, .6 * v, 'triangle', 50); setTimeout(() => { N(.05, 1500, .5 * v, 'bandpass', 3); T(140, .25, .4 * v, 'triangle', 70); }, 260); setTimeout(() => { N(1.9, 240, .35 * v, 'bandpass', 2.5, 130); T(62, 1.8, .18 * v, 'sawtooth', 48); }, 520); break;
      case 'klick': N(.02, 3200, .5, 'bandpass', 2); N(.03, 1200, .35, 'bandpass', 2); setTimeout(() => this.noise(.025, 2200, .4, 'bandpass', 2), 70); break;
      case 'wash': N(.5, 2600, .16 * v, 'bandpass', .5, 1600); break;
      case 'beep': T(880, .16, .16, 'square'); break;
      case 'go': T(1320, .5, .18, 'square'); break;
      case 'msg': T(980, .1, .1, 'triangle'); T(1470, .16, .1, 'triangle', 0, .11); break;
      case 'chapter': [196, 294, 392, 587].forEach((f, i) => { this.pluck(f, .22, i * .16); }); T(65, 1.6, .35, 'sine', 40); break;
      case 'shot_pistole': N(.16, 1700, .75 * v, 'lowpass', .8, 260); N(.05, 4200, .4 * v, 'highpass'); T(170, .11, .5 * v, 'triangle', 48); N(.7, 520, .1 * v, 'lowpass', .5, 120); break;
      case 'shot_schrot': N(.3, 1200, 1.1 * v, 'lowpass', .8, 130); N(.07, 3600, .4 * v, 'highpass'); T(110, .22, .7 * v, 'triangle', 34); N(1.1, 380, .16 * v, 'lowpass', .5, 90); break;
      case 'shot_gewehr': N(.12, 2100, .7 * v, 'lowpass', .9, 300); N(.04, 5000, .4 * v, 'highpass'); T(200, .09, .45 * v, 'triangle', 60); N(.6, 600, .09 * v, 'lowpass', .5, 140); break;
      case 'cock': N(.035, 2600, .28, 'bandpass', 2); T(900, .03, .06, 'square'); setTimeout(() => this.noise(.045, 1900, .3, 'bandpass', 2), 90); break;
      case 'reload': N(.05, 1500, .26, 'bandpass', 2); setTimeout(() => this.noise(.05, 1100, .3, 'bandpass', 2), 420); setTimeout(() => this.noise(.05, 2400, .32, 'bandpass', 2), 850); break;
      case 'dry': N(.03, 2800, .2, 'bandpass', 3); break;
      case 'ping': T(rnd(1500, 2300), .13, .13 * v, 'triangle', 900); N(.05, 3500, .2 * v, 'bandpass', 2); break;
      case 'thud': N(.09, 260, .5 * v, 'lowpass'); break;
      case 'bell': T(880, .5, .12, 'triangle'); T(698, .7, .12, 'triangle', 0, .28); break;
      case 'alarm': T(1180, .15, .11 * v, 'square', 1180); T(820, .15, .11 * v, 'square', 820, .16); break;
      case 'jump': N(.1, 400, .1, 'bandpass', .7, 800); break;
      case 'cloth': N(.25, 1500, .12, 'bandpass', .6, 700); break;
      case 'spray': N(.9, 5200, .16, 'highpass'); break;
      case 'tool': for (let i = 0; i < 5; i++) T(rnd(900, 1500), .07, .1, 'square', 0, i * .12); break;
      case 'nitro': N(.9, 2600, .22, 'bandpass', .7); N(.5, 700, .16, 'lowpass', .8); T(180, .7, .05, 'sawtooth', 420); break;
      case 'horn': hupton(this, 0, v); break;
      case 'knall': N(.05, rnd(700, 1100), 1.1 * v, 'lowpass', .9, 240); N(.16, rnd(240, 420), .8 * v, 'bandpass', .8, 110); T(rnd(95, 130), .07, .5 * v, 'triangle', 45); N(.22, 2600, .1 * v, 'bandpass', .6, 700); break;
      case 'abblasen': N(.34, 3400, .2 * v, 'bandpass', 1.4, 1300); N(.2, 6500, .08 * v, 'highpass'); break;
      case 'busted': [330, 262, 196].forEach((f, i) => T(f, .5, .2, 'sawtooth', 0, i * .24)); break;
    } }
  pluck(f, v = .2, at = 0) { if (!this.c || !this.on) return; const c = this.c, t = c.currentTime + at, o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), b = c.createBiquadFilter(); o.type = 'sawtooth'; o2.type = 'triangle'; o.frequency.value = f; o2.frequency.value = f * 2.003; b.type = 'lowpass'; b.frequency.setValueAtTime(f * 7, t); b.frequency.exponentialRampToValueAtTime(f * 1.4, t + .5); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v * .6, t + .004); g.gain.exponentialRampToValueAtTime(.0006, t + 1.1); o.connect(b); o2.connect(b); b.connect(g); g.connect(this.m); o.start(t); o2.start(t); o.stop(t + 1.15); o2.stop(t + 1.15); }
  kick(at = 0) { this.tone(130, .16, .4, 'sine', 45, at); }
  clap(at = 0) { if (at < .02) this.noise(.1, 1900, .2, 'bandpass', .8); else setTimeout(() => this.noise(.1, 1900, .2, 'bandpass', .8), at * 1000); }
  /* leise Flaechenmusik fuer Zwischensequenzen */
  pad(k) { if (!this.c || this.padK === k) return; const c = this.c, t = c.currentTime; if (this.padG) { const g = this.padG, o = this.padO; g.gain.setTargetAtTime(0, t, .5); setTimeout(() => { for (const q of o) try { q.stop(); } catch { } }, 2600); } this.padG = null; this.padK = k; if (!k || !this.on) return; const N = { warm: [130.8, 196, 246.9, 329.6], dunkel: [110, 130.8, 164.8, 233.1], hoffnung: [146.8, 220, 277.2, 370], spannung: [98, 103.8, 146.8, 155.6] }[k] || [130.8, 196, 261.6]; const g = this.padG = c.createGain(), f = c.createBiquadFilter(), l = c.createOscillator(), lg = c.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(.07, t, 1.1); f.type = 'lowpass'; f.frequency.value = 620; l.frequency.value = k === 'spannung' ? 2.1 : .16; lg.gain.value = 260; l.connect(lg); lg.connect(f.frequency); l.start(); f.connect(g); g.connect(this.mu); this.padO = [l]; for (const q of N) for (const d of [.997, 1.004]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = q * d; o.connect(f); o.start(); this.padO.push(o); } }
  loops() { if (!this.c || this.world) return; const c = this.c, W = this.world = c.createGain(); W.connect(this.m); const L = {}; const ns = (t, f, q = .7) => { const s = c.createBufferSource(); s.buffer = this.nb; s.loop = true; const b = c.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(b); b.connect(g); g.connect(W); s.start(); return { f: b.frequency, g: g.gain }; };
    L.eng = new Maschine(c, W); L.eng2 = new Maschine(c, W);
    const s = c.createOscillator(), sf = c.createBiquadFilter(), sg = c.createGain(); s.type = 'square'; sf.type = 'lowpass'; sf.frequency.value = 1500; sg.gain.value = 0; s.connect(sf); sf.connect(sg); sg.connect(W); s.start(); L.sir = { a: s.frequency, g: sg.gain };
    L.rain = ns('highpass', 2400, .4); L.sea = ns('lowpass', 420, .5); L.city = ns('lowpass', 260); L.skid = ns('bandpass', 1500, 2.5); L.train = ns('lowpass', 170); L.wind = ns('bandpass', 700, .5); const hm = c.createGain(), lfo = c.createOscillator(), lg = c.createGain(); L.heli = ns('lowpass', 230); lfo.type = 'sawtooth'; lfo.frequency.value = 11; this.L = L; }
  tick(o) { const L = this.L; if (!L) return; const t = this.c.currentTime, S = (p, v, k = .06) => p.setTargetAtTime(v, t, k); if (o.eng) L.eng.lauf(o.eng.k, o.eng.rpm * (o.junk ? 1 + Math.sin(t * 23) * .035 + (Math.sin(t * 7.3) > .93 ? -.12 : 0) : 1), o.load, o.eng.v ?? .62, 0, 1, o.eng.turbo, o.eng.komp); else L.eng.lauf(null); if (o.eng2) L.eng2.lauf(o.eng2.k, o.eng2.rpm, o.eng2.last, o.eng2.v, o.eng2.x, o.eng2.ton); else L.eng2.lauf(null); S(L.sir.a, Math.floor(t * 1.35) % 2 ? 585 : 440, .004); S(L.sir.g, o.siren * .075); S(L.city.g, .11); S(L.rain.g, (o.rain || 0) * .07, .4); S(L.sea.g, (o.sea || 0) * (.16 + .1 * Math.sin(t * .47)), .4); S(L.skid.g, o.skid * .22, .04); S(L.train.g, o.train * .8, .2); S(L.wind.g, o.wind * .13); const k = .5 + .5 * Math.sin(t * 70); L.heli.g.setValueAtTime(o.heli * (.25 + k * .4), t); }
}
