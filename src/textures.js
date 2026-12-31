/* Alle Oberflaechen werden beim Start gemalt, es gibt keine Bilddateien. */
import * as THREE from 'three';
import { nearFade } from './gfx.js';
import { SKYF } from './sky.js';
import { SWASH } from './wasser.js';
import { boden, asphaltTex, bordTex, sockelTex, spurTex } from './road.js';
import { canvas, tex, normalFrom, rng } from './util.js';

const r = rng(77);
const speck = (x, w, h, n, a, c = '0,0,0', s = 2) => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${c},${r() * a})`; x.fillRect(r() * w, r() * h, 1 + r() * s, 1 + r() * s); } };
const blob = (x, px, py, rad, c) => { const g = x.createRadialGradient(px, py, 0, px, py, rad); g.addColorStop(0, c); g.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); x.fillStyle = g; x.fillRect(px - rad, py - rad, rad * 2, rad * 2); };
const S = 1024, BAY = 128, lit = Array.from({ length: 64 }, () => r() < .42 ? r.pick(['#ffd08a', '#ffc070', '#ffe2b0', '#f7b765', '#bcd8ff', '#ffcf9a']) : null);

function facade(style) {
  const [c, x] = canvas(S), [hc, hx] = canvas(S), [ec, ex] = canvas(512), [rc, rx] = canvas(512); rx.fillStyle = 'rgb(255,255,0)'; rx.fillRect(0, 0, 512, 512); ex.fillStyle = '#000'; ex.fillRect(0, 0, 512, 512);
  if (style === 'brick') {
    x.fillStyle = '#a89c92'; x.fillRect(0, 0, S, S); hx.fillStyle = '#555'; hx.fillRect(0, 0, S, S);
    for (let j = 0, y = 0; y < S; y += 8, j++) for (let i = -1; i < 41; i++) { const v = 190 + r() * 55 | 0, X = i * 25.6 + (j % 2) * 12.8; x.fillStyle = `rgb(${v},${v * .97 | 0},${v * .93 | 0})`; x.fillRect(X, y, 24, 6.6); const q = 165 + r() * 40 | 0; hx.fillStyle = `rgb(${q},${q},${q})`; hx.fillRect(X, y, 24, 6.4); }
  } else {
    x.fillStyle = '#e6e2da'; x.fillRect(0, 0, S, S); hx.fillStyle = '#aaa'; hx.fillRect(0, 0, S, S); speck(x, S, S, 9000, .08); speck(hx, S, S, 9000, .25);
    if (style === 'panel') for (let i = 0; i < 8; i++) { x.fillStyle = 'rgba(40,40,45,.55)'; x.fillRect(i * BAY - 1, 0, 3, S); x.fillRect(0, i * BAY - 1, S, 3); hx.fillStyle = '#333'; hx.fillRect(i * BAY - 2, 0, 4, S); hx.fillRect(0, i * BAY - 2, S, 4); if (i % 2) { x.fillStyle = 'rgba(120,140,150,.16)'; x.fillRect(0, i * BAY + 2, S, BAY - 4); } }
    else for (let i = 0; i < 12; i++) blob(x, r() * S, r() * S, 60 + r() * 90, `rgba(110,95,80,${.05 + r() * .1})`);
  }
  for (let i = 0; i < 26; i++) { const X = r() * S, y = r() * S; const g = x.createLinearGradient(0, y, 0, y + 150); g.addColorStop(0, 'rgba(40,34,30,.2)'); g.addColorStop(1, 'rgba(40,34,30,0)'); x.fillStyle = g; x.fillRect(X, y, 4 + r() * 16, 150); }
  for (let f = 0; f < 8; f++) for (let b = 0; b < 8; b++) {
    const w = style === 'panel' ? 74 : 54, h = style === 'panel' ? 62 : 76, X = b * BAY + (BAY - w) / 2, Y = f * BAY + 22, L = lit[f * 8 + b];
    x.fillStyle = 'rgba(30,26,24,.5)'; x.fillRect(X - 3, Y - 3, w + 6, h + 6);
    if (style === 'brick') { x.fillStyle = '#cfc6b8'; x.fillRect(X - 7, Y - 13, w + 14, 10); hx.fillStyle = '#e8e8e8'; hx.fillRect(X - 7, Y - 13, w + 14, 10); }
    x.fillStyle = '#e9e4d8'; x.fillRect(X, Y, w, h); hx.fillStyle = '#111'; hx.fillRect(X - 1, Y - 1, w + 2, h + 2); hx.fillStyle = '#555'; hx.fillRect(X + 2, Y + 2, w - 4, h - 4);
    const g = x.createLinearGradient(X, Y, X + w * .6, Y + h); g.addColorStop(0, '#5d7484'); g.addColorStop(.45, '#26343f'); g.addColorStop(1, '#151d24'); x.fillStyle = g; x.fillRect(X + 4, Y + 4, w - 8, h - 8);
    const cur = r(); if (cur < .45) { x.fillStyle = r.pick(['rgba(214,203,184,.6)', 'rgba(160,96,80,.55)', 'rgba(120,140,150,.55)']); const cw = 8 + r() * 12; x.fillRect(X + 4, Y + 4, cw, h - 8); x.fillRect(X + w - 4 - cw, Y + 4, cw, h - 8); } else if (cur < .65) { x.fillStyle = 'rgba(205,200,186,.75)'; x.fillRect(X + 4, Y + 4, w - 8, h * r.r(.2, .6)); }
    rx.fillStyle = cur >= .65 ? 'rgb(255,14,170)' : 'rgb(255,30,90)'; rx.fillRect((X + 4) / 2, (Y + 4) / 2, w / 2 - 4, h / 2 - 4); rx.fillStyle = 'rgb(255,150,0)'; rx.fillRect((X + w / 2 - 2) / 2, Y / 2, 2, h / 2);
    if (L) { ex.fillStyle = L; ex.globalAlpha = r.r(.55, 1); ex.fillRect((X + 4) / 2, (Y + 4) / 2, (w - 8) / 2, (h - 8) / 2); ex.globalAlpha = 1; ex.fillStyle = 'rgba(60,30,10,.45)'; if (cur < .45) { ex.fillRect((X + 4) / 2, (Y + 4) / 2, 6, h / 2 - 4); ex.fillRect((X + w) / 2 - 8, (Y + 4) / 2, 6, h / 2 - 4); } }
    x.fillStyle = '#e9e4d8'; x.fillRect(X + w / 2 - 2, Y, 4, h); if (style !== 'panel') x.fillRect(X, Y + h * .34, w, 3); ex.fillStyle = '#000'; ex.fillRect((X + w / 2 - 2) / 2, Y / 2, 2, h / 2);
    x.fillStyle = '#d8d0c2'; x.fillRect(X - 6, Y + h, w + 12, 7); x.fillStyle = 'rgba(20,16,14,.35)'; x.fillRect(X - 6, Y + h + 7, w + 12, 5); hx.fillStyle = '#fff'; hx.fillRect(X - 6, Y + h, w + 12, 7);
  }
  return { map: tex(c), normalMap: normalFrom(hc, 1.6), emissiveMap: tex(ec), roughnessMap: tex(rc, { srgb: false }), metalnessMap: null };
}
function tower(kind) { // Glas- und Rasterfassaden der Innenstadt: 16 Felder x 16 Etagen
  const [c, x] = canvas(S), [ec, ex] = canvas(512), [hc, hx] = canvas(512), q = 64; x.fillStyle = kind ? '#d8d3c9' : '#7a868e'; x.fillRect(0, 0, S, S); ex.fillStyle = '#000'; ex.fillRect(0, 0, 512, 512); hx.fillStyle = '#ccc'; hx.fillRect(0, 0, 512, 512);
  for (let f = 0; f < 16; f++) { const row = r(); for (let b = 0; b < 16; b++) { const X = b * q, Y = f * q, w = kind ? 40 : 60, h = kind ? 42 : 50, ox = (q - w) / 2, g = x.createLinearGradient(X, Y, X + w * .4, Y + h), v = r() * 26; g.addColorStop(0, `rgb(${150 + v},${186 + v},${204 + v})`); g.addColorStop(.6, `rgb(${92 + v},${122 + v},${142 + v})`); g.addColorStop(1, `rgb(${66 + v},${90 + v},${108 + v})`); x.fillStyle = g; x.fillRect(X + ox, Y + 6, w, h); hx.fillStyle = '#444'; hx.fillRect((X + ox) / 2, (Y + 6) / 2, w / 2, h / 2); if (!kind) { x.fillStyle = 'rgba(18,24,30,.75)'; x.fillRect(X, Y + 56, q, 8); x.fillStyle = 'rgba(190,205,212,.5)'; x.fillRect(X, Y, 2, q); } else { x.fillStyle = 'rgba(40,34,30,.3)'; x.fillRect(X + ox, Y + 6 + h, w, 5); }
    if (r() < (row < .3 ? .75 : .3)) { ex.fillStyle = r.pick(['#ffe0a8', '#fff0d0', '#cfe6ff', '#ffd08a', '#e6f2ff']); ex.globalAlpha = r.r(.35, 1); ex.fillRect((X + ox) / 2, (Y + 6) / 2, w / 2, h / 2); ex.globalAlpha = 1; } } }
  return { map: tex(c), emissiveMap: tex(ec), normalMap: normalFrom(hc, 1.2) };
}
function shops() { // 4 Ladenfronten je 6 m
  const [c, x] = canvas(2048, 280), [ec, ex] = canvas(1024, 140); ex.fillStyle = '#000'; ex.fillRect(0, 0, 1024, 140); x.fillStyle = '#5c5650'; x.fillRect(0, 0, 2048, 280); speck(x, 2048, 280, 4000, .2);
  const tag = (X, Y, t, col, s) => { x.save(); x.translate(X, Y); x.rotate(-.08); x.font = `${s}px "Sedgwick Ave Display",cursive`; x.lineWidth = 9; x.strokeStyle = '#111'; x.strokeText(t, 0, 0); x.fillStyle = col; x.fillText(t, 0, 0); x.restore(); };
  for (let i = 0; i < 4; i++) {
    const X = i * 512; x.fillStyle = ['#2f3f3a', '#4d2b28', '#2b3346', '#3d3a35'][i]; x.fillRect(X + 14, 20, 484, 260);
    if (i === 1 || i === 3) { for (let y = 34; y < 262; y += 11) { x.fillStyle = y % 22 ? '#8d918f' : '#7b807e'; x.fillRect(X + 30, y, 330, 10); x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(X + 30, y + 9, 330, 2); } tag(X + 60, 190, i === 1 ? 'OSTKIND' : 'RV 4EVER', i === 1 ? '#e8543f' : '#46b8a4', 88); }
    else { const g = x.createLinearGradient(X, 40, X + 330, 250); g.addColorStop(0, '#8fa5ad'); g.addColorStop(.5, '#33434c'); g.addColorStop(1, '#1a2329'); x.fillStyle = g; x.fillRect(X + 30, 40, 330, 200); ex.fillStyle = i ? '#cfe4ff' : '#ffd9a0'; ex.fillRect(X / 2 + 15, 20, 165, 100);
      for (let k = 0; k < 16; k++) { const w = 12 + r() * 22, h = 20 + r() * 60, q = X + 36 + k * 20; x.fillStyle = r.pick(['#c65b42', '#d9b45b', '#4f8f86', '#d8d2c4', '#7a5a7e']); x.fillRect(q, 238 - h, w, h); ex.fillStyle = 'rgba(40,20,10,.6)'; ex.fillRect(q / 2, 119 - h / 2, w / 2, h / 2); } x.fillStyle = '#d8d2c4'; x.fillRect(X + 192, 40, 6, 200); }
    x.fillStyle = '#1b2126'; x.fillRect(X + 380, 34, 100, 246); x.fillStyle = '#3c4d58'; x.fillRect(X + 392, 46, 76, 170); x.fillStyle = '#d5b45f'; x.fillRect(X + 458, 160, 6, 34); if (i % 2 === 0) { ex.fillStyle = '#c9a56b'; ex.fillRect(X / 2 + 196, 23, 38, 85); }
  }
  return { map: tex(c), emissiveMap: tex(ec) };
}
export const SIGNS = ['SPÄTI 24', 'DÖNER PALAST', 'WASCHSALON', 'WAFFEN BRANDT', 'HANDY-KLINIK', 'BARBER BROS', 'BÄCKEREI KRUME', 'POLICE', 'MIAS SCHROTT & TEILE', 'GARAGENHOF', 'PFANDAUTOMAT', 'KLINIKUM', 'GYM EISENHERZ', 'KIOSK OSTKIND', 'LAGER 7', 'INNENSTADT', 'BOUTIQUE NOVA', 'WASCHSTRASSE', 'TAXI-ZENTRALE', 'EISDIELE GELATO', 'HAFENMEISTER', 'FISCHMARKT', 'CAMPING STRANDGUT', 'PARKHAUS', 'STADTBANK', 'KINO APOLLO', 'MUSIKHAUS KLANG', 'HOTEL MEERBLICK', 'SPIELHALLE', 'CAFÉ LICHT', 'NUDELBAR', 'HAFEN', 'AUTOWERK', 'STRANDBAR'];
export const NEONS = ['KINO', 'NOVA', 'HOTEL', 'BAR', 'KARAOKE', 'HUSTLE CITY', 'NUDELN', 'CLUB 88', 'TAXI', 'ARCADE', 'STRAND', 'OPEN 24H', 'TANZ', 'MEERBLICK', 'BANK', 'LIVE MUSIK'];
const signCol = [['#d8402f', '#fff'], ['#f0b429', '#4d1f14'], ['#2d7fb8', '#fff'], ['#20563f', '#f2d16b'], ['#7c3a86', '#fff'], ['#161a1d', '#f4f1ea'], ['#e9d9b8', '#6b3416'], ['#1557b8', '#fff'], ['#3a3f41', '#f08a3c'], ['#c9c2b2', '#25292c'], ['#1f8f6a', '#fff'], ['#6b1f2e', '#ffd9a8'], ['#15181b', '#ff5a3c'], ['#2f5f46', '#fff'], ['#8a8f8c', '#1b1d1f'], ['#1557b8', '#fff'], ['#f3ece2', '#c2257a'], ['#1f9fb8', '#fff'], ['#16181b', '#ffd23f'], ['#ffd6e6', '#b8326b'], ['#23405c', '#e8eef2'], ['#e8f0f2', '#1d5f86'], ['#f2c14e', '#23505a'], ['#1557b8', '#fff'], ['#20313f', '#e8c56a'], ['#7a1c2c', '#ffd88a'], ['#2b2038', '#ffb0e0'], ['#f4efe6', '#1f7f96'], ['#1a1030', '#4ff0e0'], ['#f5e6c8', '#5a3a24'], ['#a8241c', '#ffe9b0'], ['#23405c', '#f2c14e'], ['#f2a51c', '#17181a'], ['#28b8b0', '#fff6d0']];
const neonCol = ['#ff3d8f', '#28e6d8', '#ffc53d', '#ff5a3c', '#b06cff', '#ff3d8f', '#ffc53d', '#28e6d8', '#ffc53d', '#28e6d8', '#ff8a3d', '#3dff9a', '#ff3d8f', '#28e6d8', '#ffc53d', '#ff3d8f'];
function neons() { const [c, x] = canvas(1024, 1024); x.fillStyle = '#05060a'; x.fillRect(0, 0, 1024, 1024); NEONS.forEach((t, i) => { const X = (i % 2) * 512, Y = (i >> 1) * 128; x.save(); x.beginPath(); x.rect(X, Y, 512, 128); x.clip(); let s = 100; do { x.font = `${s}px Anton,Impact,sans-serif`; s -= 3; } while (x.measureText(t).width > 430); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; for (const [w, a] of [[26, .1], [15, .2], [8, .9]]) { x.lineWidth = w; x.globalAlpha = a; x.strokeStyle = neonCol[i]; x.strokeText(t, X + 256, Y + 68); } x.globalAlpha = 1; x.lineWidth = 2.5; x.strokeStyle = '#fff'; x.strokeText(t, X + 256, Y + 68); x.lineWidth = 4; x.strokeStyle = neonCol[(i + 5) % 16]; x.strokeRect(X + 12, Y + 12, 488, 104); x.restore(); }); return tex(c, { repeat: false }); }
function signs() {
  const [c, x] = canvas(1024, 2304);
  SIGNS.forEach((t, i) => { const X = (i % 2) * 512, Y = (i >> 1) * 128, [b, f] = signCol[i]; x.fillStyle = b; x.fillRect(X, Y, 512, 128); x.strokeStyle = f; x.globalAlpha = .5; x.lineWidth = 4; x.strokeRect(X + 8, Y + 8, 496, 112); x.globalAlpha = 1; x.fillStyle = f; let s = 86; do { x.font = `${s}px Anton,Impact,sans-serif`; s -= 3; } while (x.measureText(t).width > 460); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, X + 256, Y + 68); });
  return tex(c, { repeat: false });
}
function decals() { // 4x4 Felder: Graffiti, Plakate, Flecken, Gullys
  const [c, x] = canvas(1024), q = 256; const P = ['#e8543f', '#46b8a4', '#f2c14e', '#8e6bd1', '#f08ab0', '#5aa9e6'];
  ['HUSTLE', 'RV', 'OST', 'BRUNO', 'FREI', 'KEIN PLAN', '5 EURO', 'TRÄUM'].forEach((t, i) => { const X = (i % 4) * q, Y = (i >> 2) * q; x.save(); x.beginPath(); x.rect(X, Y, q, q); x.clip(); x.translate(X + 128, Y + 140); x.rotate(-.1); let s = 130; do { x.font = `${s}px "Sedgwick Ave Display",cursive`; s -= 4; } while (x.measureText(t).width > 215); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 20; x.strokeStyle = '#15171a'; x.strokeText(t, 3, 4); x.lineWidth = 9; x.strokeStyle = '#f4efe6'; x.strokeText(t, 0, 0); const g = x.createLinearGradient(0, -50, 0, 50); g.addColorStop(0, P[i % 6]); g.addColorStop(1, P[(i + 2) % 6]); x.fillStyle = g; x.fillText(t, 0, 0); x.restore(); });
  [['BOXEN', 'SA 20 UHR', '#c93a2e'], ['HOF-FLOHMARKT', 'SONNTAG', '#2d7f73'], ['VERMISST', 'HUND „BOLT“', '#d8cdb8'], ['TECHNO', 'LAGER 7', '#1b1d22']].forEach(([a, b, k], i) => { const X = i * q + 48, Y = 512 + 12; x.fillStyle = k; x.fillRect(X, Y, 160, 232); x.fillStyle = i === 2 ? '#222' : '#f4efe6'; x.textAlign = 'center'; x.font = `${i === 1 ? 24 : 40}px Anton,sans-serif`; x.fillText(a, X + 80, Y + 60); x.font = '600 24px "Barlow Condensed",sans-serif'; x.fillText(b, X + 80, Y + 205); x.globalAlpha = .5; x.beginPath(); x.arc(X + 80, Y + 122, 42, 0, 7); x.fill(); x.globalAlpha = 1; });
  for (let i = 0; i < 2; i++) { const X = i * q, Y = 768; for (let k = 0; k < 9; k++) { x.save(); x.beginPath(); x.rect(X + 4, Y + 4, 248, 248); x.clip(); blob(x, X + 128 + r.r(-50, 50), Y + 128 + r.r(-50, 50), 30 + r() * 45, `rgba(12,11,10,${.25 + r() * .2})`); x.restore(); } }
  x.save(); x.translate(2 * q + 128, 768 + 128); x.fillStyle = '#3b3c3d'; x.beginPath(); x.arc(0, 0, 112, 0, 7); x.fill(); x.strokeStyle = '#1d1e1f'; x.lineWidth = 8; x.stroke(); for (let a = -80; a <= 80; a += 26) { x.fillStyle = '#232425'; x.fillRect(-Math.sqrt(9000 - a * a) || 0, a - 5, 2 * (Math.sqrt(9000 - a * a) || 0), 9); } x.restore();
  x.strokeStyle = 'rgba(15,15,15,.75)'; for (let k = 0; k < 7; k++) { let X = 3 * q + 128, Y = 768 + 128; x.lineWidth = 3; x.beginPath(); x.moveTo(X, Y); const a = r() * 6.3; for (let s = 0; s < 8; s++) { X += Math.cos(a + r.r(-.7, .7)) * 14; Y += Math.sin(a + r.r(-.7, .7)) * 14; x.lineTo(X, Y); } x.stroke(); }
  return tex(c, { repeat: false });
}
function ground(kind) {
  const n = 512, [c, x] = canvas(n), [hc, hx] = canvas(n); hx.fillStyle = '#888'; hx.fillRect(0, 0, n, n);
  if (kind === 'asphalt') { x.fillStyle = '#87888a'; x.fillRect(0, 0, n, n); for (let i = 0; i < 26000; i++) { const v = 95 + r() * 90 | 0; x.fillStyle = `rgba(${v},${v},${v + 3},.5)`; const X = r() * n, Y = r() * n; x.fillRect(X, Y, 2, 2); hx.fillStyle = `rgba(${v},${v},${v},.7)`; hx.fillRect(X, Y, 2, 2); } for (let i = 0; i < 10; i++) blob(x, 90 + r() * 330, 90 + r() * 330, 50 + r() * 40, `rgba(40,40,42,${.1 + r() * .14})`); }
  if (kind === 'paving') { x.fillStyle = '#6f6c67'; x.fillRect(0, 0, n, n); hx.fillStyle = '#333'; hx.fillRect(0, 0, n, n); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const v = 158 + r() * 34 | 0; x.fillStyle = `rgb(${v},${v * .98 | 0},${v * .94 | 0})`; x.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); hx.fillStyle = `rgb(${v},${v},${v})`; hx.fillRect(i * 64 + 3, j * 64 + 3, 58, 58); } speck(x, n, n, 6000, .16); for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(45,42,40,.35)'; x.beginPath(); x.arc(r() * n, r() * n, 2 + r() * 3, 0, 7); x.fill(); } }
  if (kind === 'grass') { x.fillStyle = '#76804a'; x.fillRect(0, 0, n, n); for (let i = 0; i < 22000; i++) { x.fillStyle = r.pick(['rgba(84,100,48,.6)', 'rgba(130,136,78,.5)', 'rgba(62,78,38,.6)', 'rgba(150,140,92,.35)']); x.fillRect(r() * n, r() * n, 1.5, 3 + r() * 5); } for (let i = 0; i < 9; i++) blob(x, 80 + r() * 350, 80 + r() * 350, 40 + r() * 40, 'rgba(120,98,66,.4)'); speck(hx, n, n, 14000, .7); }
  if (kind === 'dirt') { x.fillStyle = '#957f64'; x.fillRect(0, 0, n, n); for (let i = 0; i < 18000; i++) { x.fillStyle = r.pick(['rgba(110,92,70,.5)', 'rgba(168,148,120,.45)', 'rgba(80,68,54,.4)', 'rgba(120,122,92,.3)']); x.fillRect(r() * n, r() * n, 2 + r() * 2, 2 + r() * 2); } speck(hx, n, n, 12000, .8, '0,0,0', 5); for (let i = 0; i < 8; i++) blob(x, 90 + r() * 330, 90 + r() * 330, 60, 'rgba(70,60,48,.25)'); }
  if (kind === 'sand') { x.fillStyle = '#dcc79c'; x.fillRect(0, 0, n, n); for (let i = 0; i < 20000; i++) { x.fillStyle = r.pick(['rgba(196,172,126,.5)', 'rgba(240,226,190,.5)', 'rgba(170,146,106,.35)']); x.fillRect(r() * n, r() * n, 2, 2); } hx.fillStyle = '#888'; for (let i = 0; i < 260; i++) { blob(hx, r() * n, r() * n, 14 + r() * 26, r() < .5 ? 'rgba(30,30,30,.35)' : 'rgba(235,235,235,.35)'); } }
  if (kind === 'concrete') { x.fillStyle = '#a5a29b'; x.fillRect(0, 0, n, n); speck(x, n, n, 12000, .13); x.fillStyle = 'rgba(50,48,45,.6)'; x.fillRect(0, 0, n, 3); x.fillRect(0, 0, 3, n); hx.fillStyle = '#222'; hx.fillRect(0, 0, n, 4); hx.fillRect(0, 0, 4, n); for (let i = 0; i < 8; i++) blob(x, 90 + r() * 330, 90 + r() * 330, 40 + r() * 50, 'rgba(60,54,48,.2)'); }
  return { map: tex(c), normalMap: normalFrom(hc, 1.1) };
}
function corrugated() { const [c, x] = canvas(256), [hc, hx] = canvas(256); x.fillStyle = '#d3d5d4'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 256; i++) { const v = Math.sin(i / 256 * Math.PI * 2 * 8) * .5 + .5; hx.fillStyle = `rgb(${v * 255 | 0},${v * 255 | 0},${v * 255 | 0})`; hx.fillRect(i, 0, 1, 256); x.fillStyle = `rgba(0,0,0,${.22 * (1 - v)})`; x.fillRect(i, 0, 1, 256); } for (let i = 0; i < 26; i++) { const X = r() * 256, Y = r() * 200, h = 20 + r() * 80, g = x.createLinearGradient(0, Y, 0, Y + h); g.addColorStop(0, 'rgba(120,66,34,.45)'); g.addColorStop(1, 'rgba(120,66,34,0)'); x.fillStyle = g; x.fillRect(X, Y, 3 + r() * 9, h); } return { map: tex(c), normalMap: normalFrom(hc, 2) }; }

export async function makeMaterials(tick) {
  const M = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, metalness: 0, envMapIntensity: .55, ...o }), fac = {};
  for (const s of ['brick', 'plaster', 'panel']) { const t = facade(s); await tick(1); t.metalnessMap = t.roughnessMap; fac[s] = M({ ...t, emissive: '#fff', emissiveIntensity: 0, roughness: .88, metalness: 1, envMapIntensity: .8, normalScale: new THREE.Vector2(1, 1) }); }
  const sh = shops(), sg = signs(), ns = neons(); await tick(1); const t0 = tower(0); await tick(1); const t1 = tower(1); await tick(1); const gr = {}; for (const k of ['asphalt', 'paving', 'grass', 'dirt', 'concrete', 'sand']) { gr[k] = k === 'asphalt' ? asphaltTex() : ground(k); await tick(1); }
  return {
    ...fac,
    shop: M({ ...sh, emissive: '#fff', emissiveIntensity: 0, roughness: .6 }),
    sign: M({ map: sg, emissiveMap: sg, emissive: '#fff', emissiveIntensity: .1, roughness: .5 }),
    decal: M({ map: decals(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
    asphalt: boden(M({ ...gr.asphalt, roughness: .93 }), 'asphalt'), paving: boden(M(gr.paving), 'platten'), grass: boden(M({ ...gr.grass, roughness: 1 }), 'gras'), dirt: boden(M(gr.dirt), 'erde'), concrete: boden(M(gr.concrete), 'beton'), sockel: boden(M({ ...sockelTex(), roughness: .86 }), 'beton'), bord: boden(M({ ...bordTex(), roughness: .8 }), 'bord'),
    spur: M({ map: spurTex(), transparent: true, depthWrite: false, roughness: .85, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
    metal: M({ ...corrugated(), roughness: .55, metalness: .3 }),
    prop: nearFade(M({ roughness: .72 })), gloss: M({ roughness: .28, metalness: .5, envMapIntensity: 1 }),
    mark: boden(M({ map: gr.concrete.map, normalMap: gr.asphalt.normalMap, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 'mark'),
    lamp: new THREE.MeshStandardMaterial({ vertexColors: true, emissive: '#ffcf8f', emissiveIntensity: 0, roughness: .5 }),
    neon: new THREE.MeshBasicMaterial({ vertexColors: true }),
    tower: M({ ...t0, emissive: '#fff', emissiveIntensity: 0, roughness: .16, metalness: .28, envMapIntensity: 1.6 }), grid: M({ ...t1, emissive: '#fff', emissiveIntensity: 0, roughness: .7 }), sand: sandM(M({ ...gr.sand, roughness: 1 })), nsign: new THREE.MeshBasicMaterial({ vertexColors: true, map: ns }),
    pool: M({ roughness: .06, metalness: .1, envMapIntensity: 1.4, emissive: '#0a8fa8', emissiveIntensity: .55 }),
    glass: new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: .28, roughness: .08, metalness: .4, side: THREE.DoubleSide }),
    far: M({ emissive: '#fff', emissiveIntensity: 0, map: fac.panel.map, emissiveMap: fac.panel.emissiveMap }),
  };
}

/* Strandsand: trocken hell, am Wasser dunkel und glaenzend, dazu feine Riffel und Koerner */
function sandM(m) { m.onBeforeCompile = function (q) { THREE.Material.prototype.onBeforeCompile.call(this, q); q.vertexShader = 'varying vec3 vSa;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSa=(modelMatrix*vec4(position,1.)).xyz;'); q.fragmentShader = `varying vec3 vSa;uniform float uSeaT,uLicht;uniform sampler2D uWeb,uSky;float sFilm=0.,sKau=0.;${SKYF}${SWASH}float sa(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float sn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sa(i),sa(i+vec2(1,0)),f.x),mix(sa(i+vec2(0,1)),sa(i+vec2(1,1)),f.x),f.y);}\n` + q.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
float sd=length(vSa-cameraPosition),sL=sn2(vSa.xz*.12)*.6+sn2(vSa.xz*.5)*.4,sw=swash(vSa.xz,uSeaT),lin=vSa.y-(-1.4+sw),sWet=smoothstep(-.80,-1.12,vSa.y+(sn2(vSa.xz*.16)-.5)*.30),film=smoothstep(.10,.0,lin)*step(-.2,lin);sFilm=max(film,sWet*.55*smoothstep(-.95,-1.2,vSa.y));vec2 sf=fwidth(vSa.xz);float sq=max(sf.x,sf.y),gk=smoothstep(.9,.3,sq*210.),gr=mix(.5,sa(mod(floor(vSa.xz*210.),277.)),gk),g2=mix(.5,sa(mod(floor(vSa.xz*95.),251.)+7.),smoothstep(.9,.3,sq*95.)),rp=sin(vSa.z*13.+sn2(vSa.xz*.8)*7.+sn2(vSa.xz*.17)*9.)*.5+.5;
float tr=smoothstep(.50,.72,sn2(vSa.xz*1.9)*.6+sn2(vSa.xz*4.3+3.)*.4)*(1.-sWet)*smoothstep(30.,8.,sd);
diffuseColor.rgb*=mix(.88,1.08,sL)*mix(1.,.86+.28*gr,smoothstep(8.,1.5,sd))*mix(1.,step(.985,g2)*-.45+1.,smoothstep(6.,2.,sd))*mix(1.,.93+.11*rp,(1.-sWet)*smoothstep(26.,7.,sd))*(1.-tr*.10);diffuseColor.rgb*=mix(vec3(1.),vec3(.50,.44,.38),sWet);diffuseColor.rgb*=1.-film*.25;
float tang=smoothstep(.03,.0,abs(vSa.y+.86+(sn2(vSa.xz*.21)-.5)*.22+(sn2(vSa.xz*1.3)-.5)*.06))*smoothstep(.45,.7,sn2(vSa.xz*3.1)+(gr-.5)*.4);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.085,.045),tang*.7*smoothstep(60.,20.,sd));
if(vSa.y<-1.45){float c1=texture2D(uWeb,vSa.xz*.16+vec2(uSeaT*.021,uSeaT*.013)).b,c2=texture2D(uWeb,vSa.zx*.19-vec2(uSeaT*.017,uSeaT*.024)).b;sKau=min(c1,c2)*smoothstep(-1.42,-1.8,vSa.y)*smoothstep(-8.,-2.5,vSa.y)*uLicht;}`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,.62,sWet),.26,sFilm);').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(mix(normal,nonPerturbedNormal,sFilm*.96));').replace('#include <opaque_fragment>', `outgoingLight+=diffuseColor.rgb*sKau*2.;if(sFilm>.02){vec3 vv=normalize(vSa-cameraPosition),R=reflect(vv,vec3(0.,1.,0.));float fr=.03+.97*pow(1.-max(-vv.y,0.),4.);outgoingLight=mix(outgoingLight,texture2D(uSky,skyUv(normalize(vec3(R.x,max(R.y,.03),R.z)))).rgb,clamp(fr*sFilm*.85,0.,.8));}\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'sand'; return m; }
