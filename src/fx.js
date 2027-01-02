/* Partikel: Rauch, Staub, Funken, Sterne; dazu Zeichen ueber Figuren. */
import * as THREE from 'three';
import { canvas, rnd, TAU, cvTex } from './util.js';
import { G } from './state.js';
const MAX = 420;
export class Fx {
  constructor() {
    this.n = 0; this.p = Array.from({ length: MAX }, () => ({ l: 0 })); const g = this.g = new THREE.BufferGeometry(); this.pos = new Float32Array(MAX * 3); this.dat = new Float32Array(MAX * 3); this.colr = new Float32Array(MAX * 3); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('dat', new THREE.BufferAttribute(this.dat, 3)); g.setAttribute('pc', new THREE.BufferAttribute(this.colr, 3));
    const m = this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { h: { value: 800 } }, vertexShader: 'attribute vec3 dat;attribute vec3 pc;varying vec3 vc;varying vec2 k;uniform float h;void main(){vc=pc;k=dat.yz;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=dat.x*h/max(.3,-p.z);}', fragmentShader: `varying vec3 vc;varying vec2 k;void main(){vec2 p=gl_PointCoord-.5;float a;if(k.y>1.5){/* Blatt: schmal, scharf, dreht sich */float w=k.y*6.28;p=mat2(cos(w),-sin(w),sin(w),cos(w))*p;p.y*=2.4+sin(w*3.);a=smoothstep(.5,.42,length(p));}else if(k.y>.5){float t=atan(p.y,p.x),r=length(p);float s=mix(.15,.48,pow(abs(cos(t*2.5)),3.));a=smoothstep(s+.04,s,r);}else a=smoothstep(.5,.05,length(p));gl_FragColor=vec4(vc,a*k.x);
#include <colorspace_fragment>
}` });
    this.pts = new THREE.Points(g, m); this.pts.frustumCulled = false; this.pts.renderOrder = 5; G.scene.add(this.pts); this.icons = {};
  }
  add(x, y, z, o = {}) { const p = this.p[this.n = (this.n + 1) % MAX], s = o.v || 0; Object.assign(p, { x, y, z, vx: (o.vx || 0) + rnd(-s, s), vy: (o.vy || 0) + rnd(-s, s), vz: (o.vz || 0) + rnd(-s, s), l: o.life || 1, L: o.life || 1, s: o.size || .4, gr: o.grow || 0, a: o.a ?? .5, c: o.c || [1, 1, 1], g: o.g || 0, star: +(o.star || 0) }); }
  smoke(x, y, z, k = .25, c) { this.add(x, y, z, { vy: .8, v: .25, life: 1.5, size: .35, grow: 1.1, a: k, c: c || [.32, .31, .3] }); }
  /* Schlag trifft auf die Unterarme: heller Stoss und etwas Staub aus der Kleidung */
  abfang(x, y, z, dx, dz) { for (let i = 0; i < 3; i++) this.add(x, y, z, { v: 1.5, life: .2, size: .2, a: .9, c: [1, .97, .88], star: 1, g: 1 }); for (let i = 0; i < 5; i++) this.add(x + rnd(-.1, .1), y + rnd(-.14, .14), z + rnd(-.1, .1), { vx: -dz * rnd(-1.4, 1.4) - dx * .5, vz: dx * rnd(-1.4, 1.4) - dz * .5, vy: .3, v: .25, life: .4, size: .12, grow: .8, a: .22, c: [.85, .82, .76] }); }
  dust(x, z, n = 4) { for (let i = 0; i < n; i++) this.add(x + rnd(-.3, .3), .25, z + rnd(-.3, .3), { vy: .4, v: .5, life: .7, size: .3, grow: .9, a: .28, c: [.62, .55, .46] }); }
  hit(x, y, z, big) { for (let i = 0; i < (big ? 9 : 6); i++) this.add(x, y, z, { v: 2.6, life: .38, size: big ? .34 : .24, a: 1, c: i % 2 ? [1, .86, .35] : [1, 1, .92], star: 1, g: 2 }); }
  sparks(x, y, z, n = 8) { for (let i = 0; i < n; i++) this.add(x, y, z, { v: 3.6, vy: 1.6, life: .45, size: .09, a: 1, c: [1.6, 1, .4], g: 9 }); }
  glint(x, y, z) { this.add(x, y, z, { vy: .5, life: .6, size: .2, a: .9, c: [.8, 1, .85], star: 1 }); }
  update(dt) { const { p, pos, dat, colr } = this; for (let i = 0; i < MAX; i++) { const q = p[i]; if (q.l > 0) { q.l -= dt; q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; const u = Math.max(0, q.l / q.L); pos[i * 3] = q.x; pos[i * 3 + 1] = q.y; pos[i * 3 + 2] = q.z; dat[i * 3] = q.s + q.gr * (1 - u); dat[i * 3 + 1] = q.a * Math.min(1, u * 1.6); dat[i * 3 + 2] = q.star; colr[i * 3] = q.c[0]; colr[i * 3 + 1] = q.c[1]; colr[i * 3 + 2] = q.c[2]; } else if (dat[i * 3]) dat[i * 3] = 0; } for (const a of ['position', 'dat', 'pc']) this.g.attributes[a].needsUpdate = true; }
  icon(k) { // Zeichen: ! Telefon ? Zzz
    if (!this.icons[k]) { const [c, x] = canvas(128), bg = { '!': '#e8402f', tel: '#e8402f', '?': '#f2c14e', ko: '#f2c14e', cop: '#2f7de0', chat: '#f4efe6' }[k]; if (k !== 'ko') { x.fillStyle = bg; x.beginPath(); x.arc(64, 60, 46, 0, TAU); x.fill(); x.beginPath(); x.moveTo(50, 96); x.lineTo(64, 122); x.lineTo(78, 96); x.fill(); } x.fillStyle = k === '?' || k === 'chat' ? '#222' : '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '76px Anton,Impact,sans-serif'; if (k === 'tel') { x.save(); x.translate(64, 60); x.rotate(-.6); x.beginPath(); x.rect(-30, -20, 60, 14); x.fill(); x.beginPath(); x.rect(-32, -14, 18, 26); x.fill(); x.beginPath(); x.rect(14, -14, 18, 26); x.fill(); x.restore(); } else if (k === 'ko') { for (let i = 0; i < 3; i++) { x.save(); x.translate(26 + i * 38, 64 + (i % 2) * 22); x.fillStyle = '#ffd84a'; x.beginPath(); for (let a = 0; a < 10; a++) { const r = a % 2 ? 9 : 20; x.lineTo(Math.sin(a * TAU / 10) * r, -Math.cos(a * TAU / 10) * r); } x.fill(); x.restore(); } } else if (k === 'chat') { for (const q of [44, 64, 84]) { x.beginPath(); x.arc(q, 60, 7, 0, TAU); x.fill(); } } else x.fillText(k === 'cop' ? '!' : k, 64, 64); const t = cvTex(c); t.colorSpace = THREE.SRGBColorSpace; this.icons[k] = new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }); }
    return this.icons[k];
  }
  mark(h, k) { if (h.markK === k) return; h.markK = k; if (!k) { if (h.spr) h.spr.visible = false; return; } if (!h.spr) { h.spr = new THREE.Sprite(this.icon(k)); h.spr.scale.set(.42, .42, 1); h.spr.renderOrder = 9; G.scene.add(h.spr); } h.spr.material = this.icon(k); h.spr.visible = true; }
}
