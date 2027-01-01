/* Bilder aller Autos: ein Bogen mit 6 Spalten (Werkstatt: tools/autobilder.cjs, aus dem Spielstudio fotografiert) */
import { raw, da } from './pack.js';
export const AUTOS = ['rost', 'klein', 'limo', 'kombi', 'hatch', 'van', 'camper', 'tempo', 'coupe', 'retro', 'muscle', 'sport', 'pickup', 'suv', 'rosuv', 'gelaende', 'rally', 'volt', 'lux', 'lang', 'gran', 'oldie', 'neun', 'gt', 'mid', 'super', 'keil', 'hyper', 'track'];
let fertig = false;
export const autoBild = t => { if (!fertig && da('d-autos')) { fertig = true; document.documentElement.style.setProperty('--autos', `url(${URL.createObjectURL(new Blob([raw('d-autos')], { type: 'image/webp' }))})`); } const i = Math.max(0, AUTOS.indexOf(t)), R = Math.ceil(AUTOS.length / 6); return `background-position:${i % 6 / 5 * 100}% ${(i / 6 | 0) / (R - 1) * 100}%`; };
