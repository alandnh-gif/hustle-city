/* Liest die gepackten Blender-Daten: Kopf mit Feldliste, dann Rohdaten (deflate). */
import { inflateSync } from 'fflate';
/* Dichte Textform: 13 Bit in je zwei druckbaren Zeichen (91 Zeichen, ohne < & "), 8 Prozent kleiner als base64 */
export const dicht = t => { let p = 0; while (t.charCodeAt(p) < 33) p++; const n = parseInt(t.slice(p, p + 7), 36), a = new Uint8Array(n); let b = 0, k = 0, o = 0; for (let i = p + 7; o < n; i += 2) { const v = D91[t.charCodeAt(i)] + D91[t.charCodeAt(i + 1)] * 91; b |= v << k; k += 13; while (k >= 8 && o < n) { a[o++] = b; b >>>= 8; k -= 8; } } return a; };
const D91 = new Uint8Array(128); { let n = 0; for (let c = 33; c < 127; c++) if (c !== 34 && c !== 38 && c !== 60) D91[c] = n++; }
const TY = { u1: Uint8Array, i1: Int8Array, u2: Uint16Array, i2: Int16Array, u4: Uint32Array, i4: Int32Array, f4: Float32Array };
/* In der Webseiten-Fassung liegen die Daten als Dateien daneben (window.DATEN: id -> Pfad), sonst stecken sie in der Seite. */
const DA = {}, hol = async (id, n = 3) => { for (let i = 0; ; i++) { try { const r = await fetch(window.DATEN[id]); if (!r.ok) throw Error(r.status); return new Uint8Array(await r.arrayBuffer()); } catch (e) { if (i >= n) throw Error(`Die Spieldaten konnten nicht geladen werden (${id}). Prüf deine Internetverbindung und lade die Seite neu.`); await new Promise(r => setTimeout(r, 600 * (i + 1))); } } };
export const vorladen = async () => { if (window.DATEN) await Promise.all(Object.keys(window.DATEN).filter(k => k !== 'd-voices').map(async k => { DA[k] = await hol(k); })); };
export const stimmen = async () => { if (window.DATEN) { DA['d-voices'] ||= await hol('d-voices'); } };
export const da = id => !!DA[id] || !!document.getElementById(id);
export const raw = id => { if (DA[id]) { const a = DA[id]; delete DA[id]; return a; } const e = document.getElementById(id), a = dicht(e.textContent); e.remove(); /* Rohdaten nicht doppelt behalten */ return a; };
export function unpack(u8) {
  const d = inflateSync(u8), n = new DataView(d.buffer, d.byteOffset).getUint32(0, true), J = JSON.parse(new TextDecoder().decode(d.subarray(4, 4 + n))), B = 4 + n, o = { meta: J.m };
  for (const k in J.a) { const [t, sh, off] = J.a[k], T = TY[t.slice(0, 2)], c = sh.reduce((a, b) => a * b, 1), p = B + off;
    if (t.includes('p')) { const r = new Uint16Array(c); for (let i = 0; i < c; i++) r[i] = d[p + i] | d[p + c + i] << 8; if (t.includes('d')) for (let i = 1; i < c; i++) r[i] = r[i] + r[i - 1]; o[k] = t[0] === 'i' ? new Int16Array(r.buffer) : r; }
    else o[k] = new T(d.slice(p, p + c * T.BYTES_PER_ELEMENT).buffer);
    o[k].sh = sh; }
  return o;
}
export async function image(id, mime = 'image/webp') { const u = URL.createObjectURL(new Blob([raw(id)], { type: mime })), i = new Image(); i.src = u; await i.decode(); URL.revokeObjectURL(u); return i; }
