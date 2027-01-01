/* iPad-Knoepfe verschieben: ziehen, groesser, kleiner. Gilt fuer alle Spielstaende auf diesem Geraet */
import { G } from './state.js';
import { opt, optSave } from './opt.js';
import { clamp } from './util.js';
const $ = i => document.getElementById(i), alle = () => [...document.querySelectorAll('#pad [data-k]')];
const mass = () => $('pad').getBoundingClientRect().width / 380 || 1;
export function knLegen() { for (const b of alle()) { const q = opt.kn[b.dataset.k]; b.style.translate = q ? `${q[0]}px ${q[1]}px` : ''; b.style.scale = q && q[2] !== 1 ? q[2] : ''; } if (!Object.keys(opt.kn).length) return; /* nach dem Drehen des iPads nie ausserhalb des Bildes */
  const m = mass(), W = innerWidth, H = innerHeight; for (const b of alle()) { const q = opt.kn[b.dataset.k], r = b.getBoundingClientRect(); if (!q || !r.width) continue; const x = r.left < 4 ? 4 - r.left : r.right > W - 4 ? W - 4 - r.right : 0, y = r.top < 4 ? 4 - r.top : r.bottom > H - 4 ? H - 4 - r.bottom : 0; if (x || y) b.style.translate = `${q[0] + x / m}px ${q[1] + y / m}px`; } }
let wahl = null; const mark = b => { wahl?.classList.remove('wahl'); wahl = b; b?.classList.add('wahl'); $('knK').disabled = $('knG').disabled = !b; };
export function knAuf() { const c = document.body.classList; G.menu = G.ui.kind = 'knopf'; $('menu').className = ''; c.add('knopf'); knArt(c.contains('incar')); mark(null); }
const knArt = auto => { document.body.classList.toggle('knauto', auto); $('knF').classList.toggle('cur', !auto); $('knA').classList.toggle('cur', auto); mark(null); knLegen(); };
export function knInit() {
  let z = null; $('pad').addEventListener('pointerdown', e => { if (G.menu !== 'knopf') return; const b = e.target.closest('[data-k]'); e.preventDefault(); e.stopImmediatePropagation(); if (!b) return; mark(b); const q = opt.kn[b.dataset.k] ||= [0, 0, 1]; z = { b, q, x: e.clientX, y: e.clientY, x0: q[0], y0: q[1], id: e.pointerId, r: b.getBoundingClientRect() }; try { b.setPointerCapture(e.pointerId); } catch { } }, true);
  addEventListener('pointermove', e => { if (!z || e.pointerId !== z.id) return; const m = mass(), r = z.r, dx = clamp(e.clientX - z.x, 4 - r.left, innerWidth - 4 - r.right), dy = clamp(e.clientY - z.y, 4 - r.top, innerHeight - 4 - r.bottom); z.q[0] = Math.round(z.x0 + dx / m); z.q[1] = Math.round(z.y0 + dy / m); z.b.style.translate = `${z.q[0]}px ${z.q[1]}px`; }); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { if (z) { z = null; optSave(); } });
  const gr = d => { if (!wahl) return; const q = opt.kn[wahl.dataset.k] ||= [0, 0, 1]; q[2] = clamp(Math.round((q[2] + d) * 100) / 100, .6, 1.7); knLegen(); optSave(); }; $('knK').onclick = () => gr(-.1); $('knG').onclick = () => gr(.1); $('knF').onclick = () => knArt(false); $('knA').onclick = () => knArt(true); $('knR').onclick = () => { opt.kn = {}; knLegen(); optSave(); mark(null); };
  $('knE').onclick = () => { optSave(); document.body.classList.remove('knopf', 'knauto'); mark(null); G.ui.kind = null; G.menu = null; G.ui.open('opt'); }; addEventListener('resize', () => setTimeout(knLegen, 150)); knLegen();
}
