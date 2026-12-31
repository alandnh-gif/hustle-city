/* Aussichtspunkt und Messpunkte auf der Autobahn. */
import { edges, project } from './net.js';
const near = (kind, x, z) => { let b, d = 1e9; for (const e of edges) if (e.kind === kind) for (const p of e.p) { const q = (p.x - x) ** 2 + (p.z - z) ** 2; if (q < d) { d = q; b = p; } } return { x: b.x, z: b.z, y: b.y }; };
void project;
export const NET = {
  view: { ...near('berg', -616, -306), h: Math.PI / 2 },
  autobahn: [near('mw', -262, -484), near('mw', -384, -455), near('mw', -394, -250), near('mw', -367, -20), near('mw', -400, 160), near('mw', -532, 262)],
};
