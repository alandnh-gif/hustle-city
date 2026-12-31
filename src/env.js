/* Himmel, Sonne, Laternen, Wasser, Tag und Nacht. */
import * as THREE from 'three';
import { clamp, lerp, smooth, damp, canvas, normalFrom, noise3, hyp } from './util.js';
import { G } from './state.js';

// Stunde, Zenit, Horizont, Sonnenfarbe, Sonne, Umgebung
const K = [[0, '#0b1730', '#1d2c4a', '#9db4ea', 1.15, 1.7], [4.6, '#0e1b36', '#2a3654', '#9db4ea', 1.05, 1.65], [6, '#3b5a86', '#e08a63', '#ff9a5c', 1.1, .75], [7.5, '#4c86bd', '#f0c39a', '#ffcf9a', 2.4, 1], [11, '#3f86c6', '#bcd6e2', '#fff1da', 3.2, 1.15], [15.5, '#4488c2', '#cfd9d6', '#ffe9c4', 3.1, 1.12], [18, '#4a78a8', '#f2b27c', '#ffb46e', 2.7, 1], [19.6, '#38406e', '#e8764f', '#ff7a45', 1.4, .85], [20.8, '#1a2448', '#6a4766', '#b59ad0', 1.0, 1.5], [22, '#0c1832', '#1f2d4c', '#9db4ea', 1.15, 1.7], [24, '#0b1730', '#1d2c4a', '#9db4ea', 1.15, 1.7]].map(k => [k[0], new THREE.Color(k[1]), new THREE.Color(k[2]), new THREE.Color(k[3]), k[4], k[5]]);

export class Env {
  constructor() {
    const S = G.scene; this.zen = new THREE.Color(); this.hor = new THREE.Color(); this.sc = new THREE.Color(); this.dir = new THREE.Vector3();
    this.sky = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { zen: { value: this.zen }, hor: { value: this.hor }, sun: { value: this.dir }, sc: { value: this.sc }, night: { value: 0 }, t: { value: 0 }, sd: { value: 1 } },
      vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;}',
      fragmentShader: `uniform vec3 zen,hor,sun,sc;uniform float night,t,sd;varying vec3 d;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,zen,pow(smoothstep(0.,.62,y),.62));float m=max(dot(v,sun),0.);
c+=sc*(pow(m,900.)*9.*sd+pow(m,60.)*.5*sd+pow(m,7.)*.22*(1.-y));
if(v.y>.015){vec2 p=v.xz/(v.y+.14);float q=fb(p*.8+t*.006);float k=smoothstep(.5,.82,q)*smoothstep(.015,.2,v.y);float li=smoothstep(.45,.9,fb(p*.8+sun.xz*.22+t*.006));c=mix(c,mix(hor*1.12+sc*.24*(1.-night),zen*.72+hor*.22,li*.75),k*.82);
vec2 g=v.xz/(v.y+.35)*95.;vec2 id=floor(g);float s=h(id);if(s>.972&&night>.05){vec2 f=fract(g)-.5;c+=night*(1.-k)*smoothstep(.16,.0,length(f))*(s-.965)*28.*vec3(.9,.95,1.);}}
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 20), this.sky); this.dome.frustumCulled = false; this.dome.renderOrder = -10; S.add(this.dome);
    this.envScene = new THREE.Scene(); this.envSky = this.sky.clone(); Object.assign(this.envSky.uniforms, this.sky.uniforms); this.envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), this.envSky)); this.envFloor = new THREE.Mesh(new THREE.CircleGeometry(60, 24), new THREE.MeshBasicMaterial({ color: '#555' })); this.envFloor.rotation.x = -Math.PI / 2; this.envFloor.position.y = -3; this.envScene.add(this.envFloor);
    this.pm = new THREE.PMREMGenerator(G.renderer); this.envT = 0;
    S.fog = new THREE.Fog('#fff', 60, 900);
    const s = this.sun = new THREE.DirectionalLight('#fff', 3); s.castShadow = true; const q = G.quality > 1 ? 2048 : 1536; s.shadow.mapSize.set(q, q); const c = s.shadow.camera; c.left = c.bottom = -46; c.right = c.top = 46; c.near = 1; c.far = 230; s.shadow.bias = -.0004; s.shadow.normalBias = .035; S.add(s, s.target);
    this.hemi = new THREE.HemisphereLight('#fff', '#665', 1); S.add(this.hemi);
    this.pl = [0, 1, 2].map(() => { const l = new THREE.PointLight('#ffc27a', 0, 20, 1.6); S.add(l); return l; });
    this.head = new THREE.SpotLight('#ffe9c4', 0, 48, .52, .55, 1.1); S.add(this.head, this.head.target); this.heli = new THREE.SpotLight('#e4efff', 0, 90, .13, .35, .6); S.add(this.heli, this.heli.target);
    this.flash = new THREE.PointLight('#2f6bff', 0, 26, 1.4); S.add(this.flash);
    // Lichtkreise unter allen Laternen
    const [lc, lx] = canvas(128), g = lx.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,205,140,.85)'); g.addColorStop(.4, 'rgba(255,190,120,.35)'); g.addColorStop(1, 'rgba(255,180,110,0)'); lx.fillStyle = g; lx.fillRect(0, 0, 128, 128); this.glowT = new THREE.CanvasTexture(lc);
    this.pool = new THREE.InstancedMesh(new THREE.PlaneGeometry(13, 13).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: this.glowT, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -6 }), G.world.lamps.length); this.pool.frustumCulled = false; const M = new THREE.Matrix4(); G.world.lamps.forEach(([x, z], i) => this.pool.setMatrixAt(i, M.makeTranslation(x, .19, z))); S.add(this.pool);
    this.halo = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(G.world.lamps.flatMap(([x, z]) => [x, 5.85, z]), 3)), new THREE.PointsMaterial({ map: this.glowT, size: 2.4, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, color: '#ffd9a0' })); S.add(this.halo);
    // Wasser
    const [wc, wx] = canvas(256), im = wx.createImageData(256, 256); for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) { const f = (s) => { const a = i / 256 * s, b = j / 256 * s, w = (x, y) => noise3((x + s) % s, (y + s) % s, s); return w(a, b); }; const u = Math.min(i, 255 - i) / 40, e = 1; const v = (f(8) * .5 + f(18) * .3 + f(40) * .2) * 255 * e, k = (j * 256 + i) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = v; im.data[k + 3] = 255; } wx.putImageData(im, 0, 0); this.wn = normalFrom(wc, 5); this.wn.repeat.set(90, 90);
    this.water = new THREE.Mesh(new THREE.PlaneGeometry(2600, 2600).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#1f4650', roughness: .12, metalness: .25, normalMap: this.wn, normalScale: new THREE.Vector2(.55, .55), envMapIntensity: 1.3 })); this.water.position.y = -2.6; S.add(this.water);
    // Ampellichter
    const sg = G.world.signals; this.sig = [0, 1, 2].map(k => { const m = new THREE.InstancedMesh(new THREE.SphereGeometry(.115, 10, 8), new THREE.MeshBasicMaterial(), sg.length * 2); m.frustumCulled = false; S.add(m); return m; }); this.sigT = 0; this.phase = 0; this.setSignals();
    this.update(0, true);
  }
  green(axis) { const p = this.phase; return axis ? p === 2 : p === 0; } // axis 0 = Nord/Sued
  tick(dt) { this.sigT += dt; if (this.sigT > (this.phase % 2 ? 2.4 : 11)) { this.sigT = 0; this.phase = (this.phase + 1) % 4; this.setSignals(); } }
  setSignals() { const c = [['#ff2f1c', .32], ['#ffb020', 0], ['#2fe07a', -.32]], M = new THREE.Matrix4(), C = new THREE.Color(); this.sig.forEach((m, k) => { G.world.signals.forEach(([x, z, h, ax], i) => { const mine = this.green(ax) ? 2 : this.phase === (ax ? 3 : 1) ? 1 : 0, on = mine === k; for (const s of [0, 1]) { const a = h + s * Math.PI; m.setMatrixAt(i * 2 + s, M.makeTranslation(x + Math.sin(a) * .12, 3.4 + c[k][1], z + Math.cos(a) * .12)); m.setColorAt(i * 2 + s, C.set(c[k][0]).multiplyScalar(on ? 2.6 : .1)); } }); m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }); }
  update(dt, force) {
    const h = G.hour % 24; let i = 0; while (K[i + 1][0] < h) i++; const a = K[i], b = K[i + 1], u = (h - a[0]) / (b[0] - a[0]); this.zen.copy(a[1]).lerp(b[1], u); this.hor.copy(a[2]).lerp(b[2], u); this.sc.copy(a[3]).lerp(b[3], u); const si = lerp(a[4], b[4], u), amb = lerp(a[5], b[5], u);
    const day = h > 5.7 && h < 20.4, t = day ? (h - 5.7) / 14.7 : ((h < 12 ? h + 24 : h) - 20.4) / 9.3, an = t * Math.PI, el = day ? Math.max(.09, Math.sin(an) * .9) : .55; this.dir.set(Math.cos(an) * .9, el, .38).normalize();
    G.night = h > 12 ? smooth(18.9, 20.6, h) : 1 - smooth(5.4, 6.9, h); const n = G.night, U = this.sky.uniforms; U.night.value = n; U.t.value = G.t; U.sd.value = day ? 1 : .16;
    this.sun.color.copy(this.sc); this.sun.intensity = si; this.hemi.intensity = amb * .85; this.hemi.color.copy(this.zen).lerp(this.hor, .45).lerp(WHITE, .35); this.hemi.groundColor.set('#6d6152').lerp(this.hor, .25).multiplyScalar(lerp(1, .8, n));
    G.scene.fog.color.copy(this.hor).lerp(this.zen, .12); G.scene.fog.near = lerp(70, 40, n); G.scene.fog.far = 1050;
    const c = G.camera.position, tx = Math.round(G.focus.x / 2) * 2, tz = Math.round(G.focus.z / 2) * 2; this.sun.target.position.set(tx, 0, tz); this.sun.position.set(tx, 0, tz).addScaledVector(this.dir, 110); this.dome.position.copy(c);
    const M = G.world.M; for (const k of ['brick', 'plaster', 'panel']) M[k].emissiveIntensity = n * 1.15; M.far.emissiveIntensity = n * 1.5; M.shop.emissiveIntensity = .12 + n * 1.3; M.sign.emissiveIntensity = .08 + n * .85; M.lamp.emissiveIntensity = n * 4; this.pool.material.opacity = n * .95; this.halo.material.opacity = n * .9;
    this.wn.offset.set(G.t * .006, G.t * .009);
    // Punktlichter an die naechsten Lichtquellen haengen
    this.ltT = (this.ltT || 0) - dt; if (this.ltT <= 0 || force) { this.ltT = .4; const f = G.focus, c2 = G.world.lamps.map(([x, z]) => [hyp(x - f.x, z - f.z), x, 5.6, z, '#ffc27a', 62 * n, 24]); for (const [x, y, z, cl, p, k] of G.world.lights) c2.push([hyp(x - f.x, z - f.z) - 12, x, y, z, cl, p * (k === 'fire' ? lerp(.5, 1.6, n) : 1), 17]); for (const r of G.rooms || []) c2.push([hyp(r[0] - f.x, r[2] - f.z) - 22, r[0], r[1], r[2], '#ffe9c8', 24, 14]); c2.sort((p, q) => p[0] - q[0]); this.pl.forEach((l, k) => { const q = c2[k]; l.position.set(q[1], q[2], q[3]); l.color.set(q[4]); l.userData.p = q[5]; l.distance = q[6]; l.userData.f = q[4] === '#ff8a35'; }); }
    for (const l of this.pl) l.intensity = l.userData.p * (l.userData.f ? .8 + Math.sin(G.t * 17) * .12 + Math.sin(G.t * 29) * .1 : 1);
    this.envT -= dt; if (this.envT <= 0 || force) { this.envT = 14; this.envFloor.material.color.copy(this.hor).multiplyScalar(.32).lerp(GREY, .25); const o = this.rt; this.envSky.uniforms.sd.value = day ? .4 : .1; this.rt = this.pm.fromScene(this.envScene, .02); G.scene.environment = this.rt.texture; G.scene.environmentIntensity = lerp(.7, 1.5, n); o?.dispose(); }
  }
}
const WHITE = new THREE.Color('#fff'), GREY = new THREE.Color('#554f48');
