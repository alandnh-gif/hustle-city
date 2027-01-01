/* Baut alles zu EINER Datei: hustle-city.html */
import { build } from 'esbuild';
import { deflateRawSync } from 'node:zlib';
import { readFileSync as rd, writeFileSync, existsSync } from 'node:fs';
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
const data = [['d-human', 'human.bin'], ['d-hatlas', 'hatlas.webp'], ['d-hnorm', 'hnorm.webp'], ['d-cars', 'cars.bin'], ['d-props', 'props.bin'], ['d-houses', 'houses.bin'], ['d-voices', 'voices.bin']].map(([id, f]) => `<script type="text/plain" id="${id}">${dicht(rd('assets/v3/' + f))}</script>`).concat(`<script type="text/plain" id="d-dog">${dicht(deflateRawSync(rd('assets/v7/bruno.glb'), { level: 9 }))}</script>`).join('\n');
const put = { '<!--DATA-->': data, '/*FONTS*/': fonts, '/*CSS*/': rd('src/style.css', 'utf8'), '/*STARS*/': star, '/*SLIDES*/': slides, '/*SONG*/': b64('assets/loading.mp3'), '/*GAME*/': js };
let h = rd('src/index.html', 'utf8'); for (const [k, v] of Object.entries(put)) h = h.replace(k, () => v);
writeFileSync('hustle-city.html', h); console.log('hustle-city.html', (h.length / 1048576).toFixed(2), 'MB');
