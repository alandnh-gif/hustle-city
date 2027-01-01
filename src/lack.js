/* Autolack: Klarlack, matt, metallic, Perleffekt, Farbwechsel, Folien, Sticker, Carbon-Haube, Rost, Dreck und Regentropfen. Alles im Shader, darum fuer jedes Auto ohne eigene Texturen. */
import * as THREE from 'three';
import { G } from './state.js';
import { canvas, cvTex, ohne } from './util.js';
export const NASS = { value: 0 }, LT = { value: 0 }; // Naesse 0..1 (trocknet langsam), Zeit
export const LACKE = { glanz: 'Glanzlack', metallic: 'Metallic', perle: 'Perleffekt', wechsel: 'Farbwechsel', matt: 'Matt', satin: 'Seidenmatt', chrom: 'Chrom' };
export const FOLIEN = { '': 'Keine Folie', streifen: 'Rennstreifen', seite: 'Seitenstreifen', zwei: 'Zweifarbig', flammen: 'Flammen', splitter: 'Splitter', camo: 'Tarnmuster', karo: 'Zielflagge', verlauf: 'Farbverlauf', blitz: 'Blitze' };
const FI = Object.keys(FOLIEN);
/* Sticker-Bogen: 4 x 2 Felder */
export const STICKER = { '': 'Kein Sticker', n7: 'Startnummer 7', n88: 'Startnummer 88', krone: 'Krone', stern: 'Stern', herz: 'Herz', hc: 'Rustcrown City', hund: 'Bruno', wuerfel: 'Würfel' }; const SI = Object.keys(STICKER);
let stT; const stick = () => { if (stT) return stT; const [c, x] = canvas(1024, 512); x.clearRect(0, 0, 1024, 512); const at = (i, f) => { x.save(); x.translate(128 + (i % 4) * 256, 128 + (i >> 2) * 256); f(); x.restore(); }; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  const nr = n => () => { x.fillStyle = '#f4f2ea'; x.beginPath(); x.arc(0, 0, 112, 0, 7); x.fill(); x.lineWidth = 8; x.strokeStyle = '#111'; x.stroke(); x.fillStyle = '#111'; x.font = '400 150px Anton,sans-serif'; x.fillText(n, 0, 12); };
  at(0, nr('7')); at(1, nr('88')); at(2, () => { x.fillStyle = '#ffc83d'; x.strokeStyle = '#1a1206'; x.lineWidth = 10; x.beginPath(); x.moveTo(-100, 70); x.lineTo(-110, -50); x.lineTo(-50, 0); x.lineTo(0, -90); x.lineTo(50, 0); x.lineTo(110, -50); x.lineTo(100, 70); x.closePath(); x.stroke(); x.fill(); x.fillStyle = '#e2373f'; for (const s of [-60, 0, 60]) { x.beginPath(); x.arc(s, 44, 12, 0, 7); x.fill(); } });
  at(3, () => { x.fillStyle = '#fff'; x.strokeStyle = '#1b1f2a'; x.lineWidth = 12; x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 46 : 112, a = i / 10 * 6.283 - 1.571; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.stroke(); x.fill(); });
  at(4, () => { x.fillStyle = '#ff3d8f'; x.strokeStyle = '#fff'; x.lineWidth = 12; x.beginPath(); x.moveTo(0, 90); x.bezierCurveTo(-150, -10, -90, -120, 0, -50); x.bezierCurveTo(90, -120, 150, -10, 0, 90); x.stroke(); x.fill(); });
  at(5, () => { x.font = '400 92px "Sedgwick Ave Display",cursive'; x.lineWidth = 16; x.strokeStyle = '#101114'; x.fillStyle = '#28e6d8'; for (const [t, y] of [['Rustcrown', -42], ['City', 46]]) { x.strokeText(t, 0, y); x.fillText(t, 0, y); } });
  at(6, () => { x.fillStyle = '#c98a4a'; x.strokeStyle = '#2a1a0c'; x.lineWidth = 9; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * 72, -46, 26, 52, s * .5, 0, 7); x.stroke(); x.fill(); } x.beginPath(); x.ellipse(0, 0, 84, 80, 0, 0, 7); x.stroke(); x.fill(); x.fillStyle = '#f2dfc4'; x.beginPath(); x.ellipse(0, 34, 46, 38, 0, 0, 7); x.fill(); x.fillStyle = '#17110c'; for (const s of [-34, 34]) { x.beginPath(); x.arc(s, -14, 11, 0, 7); x.fill(); } x.beginPath(); x.ellipse(0, 18, 17, 12, 0, 0, 7); x.fill(); });
  at(7, () => { for (const [X, Y, r, n] of [[-44, 20, -.3, 5], [52, -24, .35, 3]]) { x.save(); x.translate(X, Y); x.rotate(r); x.fillStyle = '#f6f6f2'; x.strokeStyle = '#15171b'; x.lineWidth = 9; x.beginPath(); x.roundRect ? x.roundRect(-52, -52, 104, 104, 20) : x.rect(-52, -52, 104, 104); x.stroke(); x.fill(); x.fillStyle = '#15171b'; const d = n === 5 ? [[-26, -26], [26, -26], [0, 0], [-26, 26], [26, 26]] : [[-26, -26], [0, 0], [26, 26]]; for (const [a, b] of d) { x.beginPath(); x.arc(a, b, 11, 0, 7); x.fill(); } x.restore(); } });
  stT = cvTex(c); stT.colorSpace = THREE.SRGBColorSpace; stT.anisotropy = 4; stT.premultiplyAlpha = false; return stT; };
const NOISE = `float kh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float kn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(kh(i),kh(i+vec2(1,0)),f.x),mix(kh(i+vec2(0,1)),kh(i+vec2(1,1)),f.x),f.y);}
float k3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=i.z*37.7;return mix(mix(mix(kh(i.xy+a),kh(i.xy+a+vec2(1,0)),f.x),mix(kh(i.xy+a+vec2(0,1)),kh(i.xy+a+vec2(1,1)),f.x),f.y),mix(mix(kh(i.xy+a+37.7),kh(i.xy+a+37.7+vec2(1,0)),f.x),mix(kh(i.xy+a+37.7+vec2(0,1)),kh(i.xy+a+37.7+vec2(1,1)),f.x),f.y),f.z);}
float krz(){ if (vScr < .02) return 0.; float l = vOp.z + vOp.x * .8; float p = smoothstep(.42, .62, kn(vec2(l * 3.1 + 7., vOp.y * 5.))); return smoothstep(.7, .8, kn(vec2(l * 2.6, vOp.y * 130. + l * 9.)) + vScr * .06) * smoothstep(.1, .7, vScr) * p; }
float folie(vec3 p, vec3 n){ float ax = abs(p.x), z = p.z, y = p.y, w = fwidth(z) + fwidth(y) + fwidth(ax); w = clamp(w, .002, .05); int f = uF;
 if (f == 1) { float top = smoothstep(.2, .45, abs(n.y) + step(1.6, abs(z)) * .5); return top * (1. - smoothstep(.28 - w, .28, ax)) * smoothstep(.05 - w, .05, ax); }
 if (f == 2) { float s = smoothstep(.45, .6, abs(n.x)); float a = smoothstep(uH.x, uH.x + w, y) * (1. - smoothstep(uH.x + .11, uH.x + .11 + w, y)) + smoothstep(uH.x + .135, uH.x + .135 + w, y) * (1. - smoothstep(uH.x + .16, uH.x + .16 + w, y)); return s * a; }
 if (f == 3) return 1. - smoothstep(uH.x + .02 - z * .04 - w, uH.x + .02 - z * .04, y);
 if (f == 4) { float t = (uH.y - z) / (uH.y * 1.5); float fl = kn(vec2(z * 1.7 + 3., y * 7. + ax * 5.)) * .55 + kn(vec2(z * 4.2, y * 15. + ax * 11. + 4.)) * .3; return smoothstep(0., .06, .62 - t - fl * .55 + .12); }
 if (f == 5) { vec2 q = vec2(z * 1.6 + y * .7, y * 2.3 - z * .5 + ax * .8); vec2 i = floor(q), g = fract(q); float h = kh(i), s = step(g.x, g.y); return step(.56, fract(h * 7.3 + s * .43)) * smoothstep(-2., 1.2, -z + .4); }
 if (f == 6) { float a = k3(p * vec3(2.6, 3.4, 2.4) + 9.); return smoothstep(.49, .51, a * .7 + k3(p * 6.1) * .3); }
 if (f == 7) { float s = smoothstep(-.1, -.9, z); vec2 q = floor(vec2(z * 7.5, (y + ax * .6) * 7.5)); return mod(q.x + q.y, 2.) * step(kn(q * .7) * .5 + .15, s); }
 if (f == 8) return smoothstep(uH.y * .8, -uH.y * .8, z);
 if (f == 9) { float s = smoothstep(.4, .55, abs(n.x)); float m = uH.x + .05 + (abs(fract(z * 1.3) - .5) - .25) * .62 * (1. + .4 * sin(z * 3.)); return s * (1. - smoothstep(.045 - w, .045, abs(y - m))); }
 return 0.; }`;
const mats = new Map();
/* L: { typ, c, c2, folie, fc, sticker, carb, rost 0..1, spach } */
export function lack(L, d) {
  const q = G.quality, typ = L.typ || 'glanz', k = [q ? 1 : 0, typ, L.c, L.c2, L.folie, L.fc, L.sticker, L.carb, Math.round((L.rost || 0) * 20), L.spach, L.folie || L.sticker || L.carb ? d.id : '', L.eig || ''].join('|'); let m = mats.get(k); if (m) { m.z = G.t; return m; }
  const rost = L.rost || 0, P = { glanz: [.42, .35, 1, .03], metallic: [.34, .72, 1, .03], perle: [.32, .5, 1, .03], wechsel: [.28, .75, 1, .03], matt: [.62, .12, 0, 0], satin: [.42, .3, .35, .35], chrom: [.06, 1, .6, .02] }[typ], lerp = (a, b) => a + (b - a) * Math.min(1, rost * 1.4);
  const o = { color: L.c, vertexColors: true, roughness: lerp(P[0], .75), metalness: lerp(P[1], .1), envMapIntensity: lerp(1.3, .7), side: THREE.DoubleSide, shadowSide: THREE.BackSide };
  m = q ? new THREE.MeshPhysicalMaterial({ ...o, clearcoat: lerp(P[2], 0), clearcoatRoughness: P[3] + rost * .4 }) : new THREE.MeshStandardMaterial({ ...o, roughness: Math.min(o.roughness, rost ? .8 : typ === 'matt' ? .6 : .28) });
  const voll = L.folie || L.sticker || L.carb, D = { ROST: rost > 0, FOLIE: !!voll, FLIP: typ === 'wechsel' || typ === 'perle', FLOCK: (typ === 'metallic' || typ === 'perle' || typ === 'wechsel') && q > 1, TROPF: q > 0 }, key = 'lack' + Object.values(D).map(Number).join('') + (q ? 'p' : 's');
  const U = { uNass: NASS, uLT: LT, uC2: { value: new THREE.Color(L.c2 || '#7a2cff') }, uFl: { value: typ === 'perle' ? .55 : 1 }, uF: { value: Math.max(0, FI.indexOf(L.folie || '')) }, uFc: { value: new THREE.Color(L.fc || '#111317') }, uH: { value: new THREE.Vector3(d.fh || .6, d.l, d.hz || .9) }, uSt: { value: L.sticker ? stick() : null }, uSi: { value: SI.indexOf(L.sticker || '') - 1 }, uCarb: { value: L.carb ? 1 : 0 }, uRo: { value: rost }, uSp: { value: L.spach ? 1 : 0 }, uDr: { value: 0 }, uSf: { value: 0 } }; m.eig = L.eig; m.dr = U.uDr; m.sf = U.uSf;
  m.defines.AUTO = 1; m.onBeforeCompile = function (s) { THREE.Material.prototype.onBeforeCompile.call(this, s); Object.assign(s.uniforms, U); const def = Object.entries(D).filter(e => e[1]).map(e => '#define L_' + e[0]).join('\n') + '\n';
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float scr; varying float vScr; varying vec3 vOp, vOn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvScr = scr; vOp = position; vOn = normal;');
    s.fragmentShader = def + s.fragmentShader.replace('#include <common>', `#include <common>
varying float vScr; varying vec3 vOp, vOn; uniform float uNass, uLT, uFl, uRo, uSp, uCarb, uDr, uSf; float gD = 0.; uniform vec3 uC2, uFc, uH; uniform int uF, uSi; uniform sampler2D uSt; float gR = 0.; ${NOISE}`)
      .replace('#include <color_fragment>', `vec3 ao = vColor; vec3 on = normalize(vOn);
#ifdef L_FOLIE
 diffuseColor.rgb = mix(diffuseColor.rgb, uFc, folie(vOp, on));
 if (uCarb > .5 && on.y > .35 && vOp.z > uH.z && abs(vOp.x) < .66) { vec2 q = vOp.xz * 46.; float a = mod(floor(q.x) + floor(q.y), 2.); diffuseColor.rgb = vec3(mix(.018, .045, a)); }
 if (uSi >= 0 && abs(on.x) > .5) { vec2 q = vec2((vOp.z + .12) * (vOp.x > 0. ? -1. : 1.), vOp.y - uH.x - .02) / .46 + .5; if (q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) { int c = uSi - (uSi / 4) * 4; vec4 t = texture2D(uSt, vec2((q.x + float(c)) / 4., 1. - (1. - q.y + float(uSi / 4)) / 2.)); diffuseColor.rgb = mix(diffuseColor.rgb, t.rgb, t.a); } }
#endif
#ifdef L_ROST
 { float n = k3(vOp * vec3(2.1, 2.6, 1.9) + 5.) * .46 + k3(vOp * 6.3) * .28 + k3(vOp * 19.) * .16 + k3(vOp * 47.) * .10; n += (kn(vec2(vOp.z * 16. + vOp.x * 9., vOp.y * 1.6)) - .5) * .10 * step(abs(on.y), .6); float unten = smoothstep(.75, .2, vOp.y) * .12 + smoothstep(.8, .3, ao.g) * .10 + smoothstep(.35, .9, on.y) * .05; float th = .76 - uRo * .25; gR = smoothstep(th - .012, th + .03, n + unten * uRo * 1.6); float rand = smoothstep(th - .09, th, n + unten * uRo * 1.6) * (1. - gR);
   vec3 alt = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.33))) * 1.05 + .045, .42 * uRo); alt *= .86 + .22 * k3(vOp * 9. + 3.); alt = mix(alt, vec3(.20, .075, .03), rand * .55);
   if (uSp > .5) { float s1 = step(.5, sin(vOp.z * 2.1 + 1.4)) * step(.45, abs(on.x)) * step(vOp.y, .82) * step(.0, vOp.x); alt = mix(alt, vec3(.115, .13, .14) * (.9 + .2 * k3(vOp * 7.)), s1 * .9); }
   float a = k3(vOp * 11. + 2.), b = k3(vOp * 34.); vec3 r = mix(vec3(.050, .022, .013), vec3(.150, .062, .028), a); r = mix(r, vec3(.25, .12, .055), smoothstep(.6, .9, b) * .55); diffuseColor.rgb = mix(alt, r, gR); }
#endif
 float kr = krz(); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.4, .41, .42), kr * .75); diffuseColor.rgb *= ao;
 { float dr = smoothstep(.55, .18, vOp.y) * (.25 + .3 * kn(vOp.zy * 7.)) * .55; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.10, .085, .068) * ao, dr * (1. - uNass * .6)); }
 if (uDr > .01) { float m = k3(vOp * vec3(3.2, 4.2, 3.2) + 2.) * .55 + k3(vOp * 11.) * .30 + k3(vOp * 31.) * .15, u = smoothstep(1.15, .15, vOp.y), rad = smoothstep(.95, .35, min(distance(vOp.zy, vec2(uH.y * .62, .4)), distance(vOp.zy, vec2(-uH.y * .62, .4)))); gD = smoothstep(1.02 - uDr * .62, 1.22 - uDr * .55, m + u * .42 + rad * .16) * .92; float st = uDr * .34 * (.55 + .45 * k3(vOp * 5.)) * (.45 + .55 * max(on.y, 0.)); gD = max(gD, st); vec3 dc = mix(vec3(.19, .145, .095), vec3(.085, .062, .040), k3(vOp * 17.)); diffuseColor.rgb = mix(diffuseColor.rgb, dc, gD); }
 if (uSf > .01) { float m = k3(vOp * 5.5 + vec3(0., uLT * .25, 0.)) * .6 + k3(vOp * 17. + vec3(0., uLT * .5, 0.)) * .4, s = smoothstep(1.02 - uSf * .95, 1.12 - uSf * .95, m + .1); vec3 fc = mix(vec3(.93), mix(vec3(.95, .55, .75), vec3(.55, .82, .95), step(.5, fract(vOp.z * .8))), .28); diffuseColor.rgb = mix(diffuseColor.rgb, fc, s * .95); gD = max(gD, s); }
 if (!gl_FrontFacing) diffuseColor.rgb = vec3(.035);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
#ifdef L_FLIP
 { float v = 1. - abs(dot(normal, normalize(vViewPosition))); diffuseColor.rgb = mix(diffuseColor.rgb, uC2 * (.55 + .45 * ao), smoothstep(.12, .78, v) * uFl); }
#endif
#ifdef L_FLOCK
 { float e = kh(floor(vOp.xy * 420.) + floor(vOp.z * 420.)); float nah = smoothstep(9., 2., length(vViewPosition)); diffuseColor.rgb *= 1. + (e - .5) * .5 * nah; }
#endif
#ifdef L_ROST
 { float b = k3(vOp * 42.); roughnessFactor = mix(roughnessFactor, .93, gR); metalnessFactor *= 1. - gR; normal = normalize(normal + (b - .5) * .5 * gR * vec3(1., .6, .4)); }
#endif
 roughnessFactor = mix(roughnessFactor, min(roughnessFactor, .16), uNass * .8); roughnessFactor = mix(roughnessFactor, .92, gD); metalnessFactor *= 1. - gD;`)
      .replace('#include <clearcoat_normal_fragment_maps>', `#include <clearcoat_normal_fragment_maps>
#if defined(L_TROPF) && defined(USE_CLEARCOAT)
 if (uNass > .02) { float nah = smoothstep(16., 4., length(vViewPosition)); if (nah > 0.) { vec3 a = abs(on); vec2 q = (a.y > .5 ? vOp.xz : vOp.zy) * 34.; if (a.y <= .5) q.y += uLT * .5 * step(.7, kh(vec2(floor(q.x), 3.))); vec2 i = floor(q), f = fract(q) - .5; float h = kh(i); vec2 o = (vec2(kh(i + 7.), kh(i + 13.)) - .5) * .5; float r = .14 + .26 * h, l = length(f - o); if (h > 1. - uNass * .75 && l < r) { vec2 g = (f - o) / r; clearcoatNormal = normalize(clearcoatNormal + vec3(g.x, -g.y, 0.) * .9 * nah); } } }
#endif`).replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
#ifdef USE_CLEARCOAT
 material.clearcoat = max(material.clearcoat, uNass * .75) * (1. - gD);
#ifdef L_ROST
 material.clearcoat *= 1. - gR * (1. - uNass * .6);
#endif
#endif`); };
  m.customProgramCacheKey = () => key; m.z = G.t; mats.set(k, m);
  if (mats.size > 90) { const used = new Set(G.cars.map(c => c.body?.material)); for (const [a, b] of mats) if (!used.has(b) && b !== m) { b.dispose(); mats.delete(a); } }
  return m;
}
/* Kunststoff, Gummi, Chrom, Sitze: aus der Punktfarbe abgeleitet */
const teilNeu = (kz, rauh) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .2, envMapIntensity: 1.1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }); m.onBeforeCompile = function (s) { THREE.Material.prototype.onBeforeCompile.call(this, s); s.uniforms.uNass = NASS; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNass;').replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
{ float h = max(vColor.r, max(vColor.g, vColor.b)), l = min(vColor.r, min(vColor.g, vColor.b)), gr = 1. - smoothstep(.02, .10, h - l); float ch = smoothstep(.20, .42, h) * gr; metalnessFactor = mix(.05, .95, ch); roughnessFactor = mix(mix(.28, .62, smoothstep(.012, .05, h)), .16, ch); roughnessFactor = mix(roughnessFactor, .34, smoothstep(.12, .3, h) * (1. - gr)); ${rauh ? 'float rn = fract(sin(dot(floor(vViewPosition.xy * 90.), vec2(12.9, 78.2))) * 43758.5) * .08; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.16, .075, .035), ch * .55); metalnessFactor *= .35; roughnessFactor = max(roughnessFactor, .5 + rn);' : ''} roughnessFactor = mix(roughnessFactor, min(roughnessFactor, .2), uNass * .7); }`); }; m.customProgramCacheKey = () => 'teil' + kz; return ohne(m); };
export const teilMat = teilNeu('', 0), teilAlt = teilNeu('alt', 1);
