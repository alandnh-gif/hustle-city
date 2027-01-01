/* Einstellungen gelten fuer das Geraet, nicht fuer den Spielstand: Lautstaerken, Kamera, Controller, Lage der Knoepfe */
import { G } from './state.js';
const KEY = 'hc-opt', VOR = { kam: 1, pad: 1, inv: 0, mus: .8, fx: 1, voi: 1, vib: 1, kn: {} };
export const opt = { ...VOR, kn: {} };
try { const o = JSON.parse(window.localStorage.getItem(KEY) || '{}'); for (const k in VOR) if (typeof o[k] === typeof VOR[k]) opt[k] = o[k]; } catch { }
export const frisch = { v: !window.localStorage?.getItem?.(KEY) };
export const optSave = () => { try { window.localStorage.setItem(KEY, JSON.stringify(opt)); } catch { } };
export function optSet(k, v) { opt[k] = v; optSave(); if (['mus', 'fx', 'voi'].includes(k)) G.audio.laut(); }
