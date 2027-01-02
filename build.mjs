/* Baut das Spiel zweimal: rustcrown-city.html (EINE Datei zum Verschicken) und web/ (Webseite) */
import { build } from 'esbuild';
import { deflateRawSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { readFileSync as rd, writeFileSync, existsSync, mkdirSync } from 'node:fs';
const b64 = f => rd(f).toString('base64'), F = 'node_modules/@fontsource/';
/* 13 Bit in zwei druckbaren Zeichen, siehe src/pack.js */
const Z91 = []; for (let c = 33; c < 127; c++) if (c !== 34 && c !== 38 && c !== 60) Z91.push(String.fromCharCode(c));
const P91 = Array.from({ length: 8192 }, (_, v) => Z91[v % 91] + Z91[v / 91 | 0]);
const dicht = u => { const o = [u.length.toString(36).padStart(7, '0')]; let b = 0, k = 0; for (let i = 0; i < u.length; i++) { b |= u[i] << k; k += 8; if (k >= 13) { o.push(P91[b & 8191]); b >>>= 13; k -= 13; } } o.push(P91[b & 8191], P91[0], P91[0]); return o.join(''); };
const fonts = [['Anton', 400, 'anton/files/anton-latin-400-normal'], ['Sedgwick Ave Display', 400, 'sedgwick-ave-display/files/sedgwick-ave-display-latin-400-normal'], ['Barlow Condensed', 400, 'barlow-condensed/files/barlow-condensed-latin-400-normal'], ['Barlow Condensed', 600, 'barlow-condensed/files/barlow-condensed-latin-600-normal'], ['Barlow Condensed', 700, 'barlow-condensed/files/barlow-condensed-latin-700-normal']]
  .map(([n, w, f]) => `@font-face{font-family:"${n}";font-weight:${w};font-display:block;src:url(data:font/woff2;base64,${b64(F + f + '.woff2')}) format("woff2")}`).join('\n');
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: 'safari15', write: false, legalComments: 'inline' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const slides = ['l-skyline', 'l-autos', 'l-crew', 'l-strand', 'l-schnee', 'l-nacht'].map(n => existsSync(`assets/${n}.webp`) ? `<i style="background-image:url(data:image/webp;base64,${b64(`assets/${n}.webp`)})"></i>` : '<i></i>').join('');
const star = '<svg viewBox="0 0 24 24"><path d="M12 1.800l3.100 6.700 7.300.8-5.400 5 1.500 7.200L12 17.900l-6.500 3.600L7 14.300l-5.400-5 7.300-.8z"/></svg>'.repeat(6);
const DT = [['d-figur', 'figur.bin'], ['d-haut', 'haut.webp'], ['d-stoff', 'stoff.webp'], ['d-haar', 'haar.webp'], ['d-hatlas', 'hatlas.webp'], ['d-hnorm', 'hnorm.webp'], ['d-cars', 'cars.bin'], ['d-props', 'props.bin'], ['d-houses', 'houses.bin'], ['d-luft', 'luft.bin'], ['d-voices', 'voices.bin']].map(([id, f]) => [id, f, rd('assets/v3/' + f)]).concat([['d-autos', 'autos.webp', rd('assets/v8/autos.webp')]]).concat([['d-dog', 'bruno.bin', deflateRawSync(rd('assets/v7/bruno.glb'), { level: 9 })]]);
const icon = `<link rel="icon" type="image/png" href="data:image/png;base64,${b64('web/icon-192.png')}">`;
const html = (daten, web) => { let h = rd('src/index.html', 'utf8'); const put = { '<!--ICON-->': icon + (web ? '<link rel="apple-touch-icon" href="icon-180.png">' : ''), '<!--DATA-->': daten, '<!--WEB-->': web, '/*FONTS*/': fonts, '/*CSS*/': rd('src/style.css', 'utf8'), '/*STARS*/': star, '/*SLIDES*/': slides, '/*SONG*/': b64('assets/loading.mp3'), '/*GAME*/': js }; for (const [k, v] of Object.entries(put)) h = h.replace(k, () => v); return h; };
/* 1. Alles in einer Datei, zum Verschicken */
const eins = html(DT.map(([id, , u]) => `<script type="text/plain" id="${id}">${dicht(u)}</script>`).join('\n'), ''); writeFileSync('rustcrown-city.html', eins);
/* 2. Webseite: kleine Seite, Daten als Dateien daneben (laedt schneller, der Browser behaelt sie) */
mkdirSync('web/daten', { recursive: true }); for (const [, f, u] of DT) writeFileSync('web/daten/' + f, u);
const V = n => '?' + createHash('sha1').update(DT.find(d => d[1] === n)[2]).digest('hex').slice(0, 8);
const web = html('', `<script>window.DATEN=${JSON.stringify(Object.fromEntries(DT.map(([id, f]) => [id, 'daten/' + f + V(f)])))};if(/github\\.io$|^localhost$/.test(location.hostname)){const l=document.createElement('link');l.rel='manifest';l.href='manifest.webmanifest';document.head.append(l);navigator.serviceWorker?.register('sw.js').catch(()=>{})}</script>`); writeFileSync('web/index.html', web);
console.log('rustcrown-city.html', (eins.length / 1048576).toFixed(2), 'MB, web/index.html', (web.length / 1048576).toFixed(2), 'MB');
