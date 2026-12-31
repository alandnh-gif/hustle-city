/* Liest die gepackten Blender-Daten: Kopf mit Feldliste, dann Rohdaten (deflate). */
import { inflateSync } from 'fflate';
const TY = { u1: Uint8Array, i1: Int8Array, u2: Uint16Array, i2: Int16Array, u4: Uint32Array, i4: Int32Array, f4: Float32Array };
export const raw = id => { const e = document.getElementById(id), s = atob(e.textContent.trim()), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); e.remove(); /* Rohdaten nicht doppelt behalten */ return a; };
export function unpack(u8) {
  const d = inflateSync(u8), n = new DataView(d.buffer, d.byteOffset).getUint32(0, true), J = JSON.parse(new TextDecoder().decode(d.subarray(4, 4 + n))), B = 4 + n, o = { meta: J.m };
  for (const k in J.a) { const [t, sh, off] = J.a[k], T = TY[t.slice(0, 2)], c = sh.reduce((a, b) => a * b, 1), p = B + off;
    if (t.includes('p')) { const r = new Uint16Array(c); for (let i = 0; i < c; i++) r[i] = d[p + i] | d[p + c + i] << 8; if (t.includes('d')) for (let i = 1; i < c; i++) r[i] = r[i] + r[i - 1]; o[k] = t[0] === 'i' ? new Int16Array(r.buffer) : r; }
    else o[k] = new T(d.slice(p, p + c * T.BYTES_PER_ELEMENT).buffer);
    o[k].sh = sh; }
  return o;
}
export async function image(id, mime = 'image/webp') { const u = URL.createObjectURL(new Blob([raw(id)], { type: mime })), i = new Image(); i.src = u; await i.decode(); URL.revokeObjectURL(u); return i; }
