/* Himmel: raeumliche Wolken werden streifenweise in ein Bild gerechnet, Sonne, Mond und Sterne kommen darueber.
   Das Bild dient auch als Spiegelung fuer Wasser, Pfuetzen, Glas und Lack. */
import * as THREE from 'three';
import { G } from './state.js';
import { lerp, clamp } from './util.js';

/* Kachelbares 3D-Rauschen: R = grosse Ballen, G = feine Fransen */
function noiseTex(N = 48) {
  const h = (x, y, z, s) => { const q = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + s * 19.19) * 43758.5453; return q - Math.floor(q); }, sm = t => t * t * (3 - 2 * t);
  const val = (x, y, z, p) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = sm(x - i), v = sm(y - j), w = sm(z - k), a = (m, n, o) => h((i + m) % p, (j + n) % p, (k + o) % p, p); return lerp(lerp(lerp(a(0, 0, 0), a(1, 0, 0), u), lerp(a(0, 1, 0), a(1, 1, 0), u), v), lerp(lerp(a(0, 0, 1), a(1, 0, 1), u), lerp(a(0, 1, 1), a(1, 1, 1), u), v), w); };
  const wor = (P, p) => { const pts = []; for (let k = 0; k < p; k++) for (let j = 0; j < p; j++) for (let i = 0; i < p; i++) pts.push(i + h(i, j, k, P), j + h(i, j, k, P + 1), k + h(i, j, k, P + 2)); return (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let b = 9; for (let c = -1; c < 2; c++) for (let d = -1; d < 2; d++) for (let e = -1; e < 2; e++) { const I = (i + c + p) % p, J = (j + d + p) % p, K = (k + e + p) % p, n = (K * p * p + J * p + I) * 3, X = pts[n] - I + i + c - x, Y = pts[n + 1] - J + j + d - y, Z = pts[n + 2] - K + k + e - z, q = X * X + Y * Y + Z * Z; if (q < b) b = q; } return 1 - Math.min(1, Math.sqrt(b)); }; };
  const w1 = wor(3, 4), w2 = wor(7, 9), w3 = wor(11, 16), D = new Uint8Array(N * N * N * 2); let q = 0; for (let k = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i / N, y = j / N, z = k / N, p = val(x * 4, y * 4, z * 4, 4) * .6 + val(x * 9, y * 9, z * 9, 9) * .4, a = w1(x * 4, y * 4, z * 4), b = w2(x * 9, y * 9, z * 9), c = w3(x * 16, y * 16, z * 16); D[q++] = clamp((p * .5 + a * .5) * 255, 0, 255); D[q++] = clamp((b * .62 + c * .38) * 255, 0, 255); }
  const t = new THREE.Data3DTexture(D, N, N, N); t.format = THREE.RGFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
/* Richtung <-> Bildpunkt (Paraboloid) */
export const SKYF = 'vec2 skyUv(vec3 v){return v.xz/(1.+max(v.y,-.3))*.5*.98+.5;}';

export class Sky {
  constructor(U) {
    this.u = { ...U, nT: { value: noiseTex() }, seg: { value: new THREE.Vector2(0, 1) }, dek: { value: .5 }, zf: { value: 0 }, mond: { value: 0 } }; this.N = 0; this.k = 0; this.rt = null; this.tex = { value: null };
    this.mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, fog: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.ConstantAlphaFactor, blendDst: THREE.OneMinusConstantAlphaFactor, blendSrcAlpha: THREE.ConstantAlphaFactor, blendDstAlpha: THREE.OneMinusConstantAlphaFactor, uniforms: this.u, vertexShader: 'varying vec2 u;uniform vec2 seg;void main(){vec2 p=uv;p.y=mix(seg.x,seg.y,p.y);u=p;gl_Position=vec4(p*2.-1.,0.,1.);}', fragmentShader: `precision highp sampler3D;varying vec2 u;uniform vec3 zen,hor,sun,sc;uniform float night,t,sd,storm,dek,zf;uniform sampler3D nT;
vec3 bg(vec3 v,float m){float y=max(v.y,0.);vec3 c=mix(hor,zen,pow(smoothstep(0.,.62,y),.55));float low=1.-smoothstep(-.02,.32,sun.y);c+=sc*(pow(m,48.)*.42*sd+pow(m,6.)*mix(.16,.42,low*(1.-night))*(1.-y)*(1.-y));c+=sc*low*(1.-night)*.22*exp(-y*9.)*(.35+.65*m);return c;}
float dens(vec3 p,float fine){float h=(p.y-900.)/1150.;if(h<0.||h>1.)return 0.;vec3 q=p*.000172+vec3(t*.00042,0.,t*.00026);float w=texture(nT,vec3(p.xz*.0000335+t*.00004,.37)).r;float cov=mix(.62,.30,dek)-smoothstep(.36,.66,w)*.20;float b=texture(nT,q).r+(texture(nT,q*2.7+.31).g-.52)*.34;b-=(1.-smoothstep(0.,.10,h))*.18+smoothstep(.30,1.,h)*.34;float d=smoothstep(cov,cov+.20,b);if(d<=0.)return 0.;if(fine>.5){float e=smoothstep(.25,.85,texture(nT,p*.0011+vec3(t*.0011,0.,0.)).g)*.62+smoothstep(.25,.85,texture(nT,p*.0034).g)*.38;d=clamp(d-(1.-e)*.95*(1.-d*.55),0.,1.);}return d;}
void main(){vec2 p=(u*2.-1.)/.98;float r=dot(p,p);if(r>1.75){gl_FragColor=vec4(hor,1.);return;}vec3 v=normalize(vec3(2.*p.x,1.-r,2.*p.y));float m=max(dot(v,sun),0.);vec3 c=bg(v,m);float T=1.;
if(v.y>.012){vec2 ci=v.xz/(v.y+.08);float w1=texture(nT,vec3(ci*vec2(.035,.10)+t*.0004,.71)).r,w2=texture(nT,vec3(ci*vec2(.13,.42)+t*.0007,.23)).g;float cir=smoothstep(.50,.86,w1*.72+w2*.42)*.5*smoothstep(.02,.30,v.y)*(1.-storm);c=mix(c,mix(hor,vec3(1.),.35)*(1.-night*.75)+sc*pow(m,4.)*.35,cir*.75);T*=1.-cir*.7;
float t0=900./(v.y+.035),t1=2050./(v.y+.035);const int S=22;float st=min((t1-t0)/float(S),420.),j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+zf);float d=t0+st*j;vec3 L=vec3(0.);float tr=1.;float ph=mix(.55,2.6,pow(m,6.))+pow(m,60.)*2.2;vec3 sunL=sc*mix(1.35,.20,night)*(1.-storm*.72),amb=mix(zen*.72+hor*.34,hor,.35)*mix(1.,.75,storm);
for(int i=0;i<S;i++){if(tr<.03)break;vec3 P=v*d;float n=dens(P,1.);if(n>.01){float l=0.;l+=dens(P+sun*90.,0.)*90.;l+=dens(P+sun*230.,0.)*150.;l+=dens(P+sun*520.,0.)*300.;float hh=clamp((P.y-900.)/1150.,0.,1.);float be=max(exp(-l*.0062),exp(-l*.0014)*.32),po=1.-exp(-n*3.2);vec3 li=sunL*be*ph*mix(.5,1.,po)+amb*mix(.34,1.05,hh);float a=1.-exp(-n*st*.0068);L+=tr*a*li;tr*=1.-a;}d+=st;}
float fa=smoothstep(.012,.13,v.y);float al=(1.-tr)*fa;vec3 cl=L/max(1.-tr,.001);cl=mix(cl,hor*1.02+sc*pow(m,5.)*.3,(1.-smoothstep(.04,.30,v.y))*.72);c=mix(c,cl,al);T*=1.-al;}
c=mix(c,vec3(dot(c,vec3(.33)))*vec3(.82,.9,1.)*.74,storm*.72);gl_FragColor=vec4(c,T);}` });
    this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); this.q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.q); this.c = new THREE.Camera();
  }
  size() { const n = window.HIMMEL || [512, 896, 1280, 1792][G.quality]; if (n === this.N) return; this.N = n; this.rt?.dispose(); this.rt = new THREE.WebGLRenderTarget(n, n, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); this.tex.value = this.rt.texture; this.voll(); }
  /* w = Anteil des neuen Bildes: mehrere Durchgaenge mit versetzten Proben ergeben glatte Wolken ohne Koernung */
  draw(a, b, w = .3) { this.mat.blendAlpha = w; this.u.zf.value = (this.nf = ((this.nf || 0) + 1) % 32) * .61803 % 1; const R = G.renderer, o = R.getRenderTarget(), ac = R.autoClear; this.u.seg.value.set(a, b); R.autoClear = false; R.setRenderTarget(this.rt); R.render(this.s, this.c); R.setRenderTarget(o); R.autoClear = ac; }
  voll() { const n = G.quality > 1 ? 6 : 4; for (let i = 0; i < n; i++) this.draw(0, 1, 1 / (i + 1)); }
  update() { this.size(); this.u.dek.value = clamp(.42 + Math.sin(G.hour * .9 + 1.3) * .2 + Math.max(G.rain || 0, (G.trueb || 0) * .9) * .62, 0, 1); const S = 24; this.k = (this.k + 1) % S; const sp = Math.abs(G.hour - (this.h0 ?? 99)); this.h0 = G.hour; if (sp > .08 && sp < 23.9) return this.voll(); if (!this.k) this.nr = (this.nr || 0) + 1; this.nf = this.nr; this.draw(this.k / S, (this.k + 1) / S); }
}
export const SKY_VS = 'varying vec3 d;void main(){d=position;gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;}';
export const SKY_FS = `uniform sampler2D sky;uniform vec3 hor,sun,sc;uniform float night,t,sd,storm;varying vec3 d;${SKYF}
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 v=normalize(d);vec2 su=skyUv(v),sp=.85/vec2(textureSize(sky,0));vec4 q=texture2D(sky,su)*.28+(texture2D(sky,su+sp)+texture2D(sky,su-sp)+texture2D(sky,su+vec2(sp.x,-sp.y))+texture2D(sky,su+vec2(-sp.x,sp.y)))*.18;vec3 c=q.rgb;float m=max(dot(v,sun),0.);
if(night<.6)c+=sc*(smoothstep(.99985,.99994,m)*26.+pow(m,1400.)*5.+pow(m,220.)*.7)*q.a*(1.-night)*step(-.02,v.y);
if(night>.05&&v.y>.0){vec2 g=v.xz/(v.y+.35)*95.;vec2 id=floor(g);float s=h(id);if(s>.972){vec2 f=fract(g)-.5-(vec2(h(id+3.),h(id+9.))-.5)*.6;c+=night*(1.-storm)*q.a*q.a*smoothstep(.17,.0,length(f))*(s-.965)*30.*mix(vec3(.75,.85,1.),vec3(1.,.9,.75),h(id+5.))*(.75+.25*sin(t*2.+s*900.));}
float mr=.0235,ang=acos(clamp(dot(v,sun),-1.,1.));if(ang<mr*1.02){vec3 a=normalize(cross(sun,vec3(0.,1.,0.))),b=cross(a,sun);vec2 k=vec2(dot(v,a),dot(v,b))/mr;float z=sqrt(max(0.,1.-dot(k,k)));float kr=n(k*2.6+4.)*.6+n(k*7.+9.)*.4;c=mix(c,vec3(.95,.97,1.05)*mix(.62,1.25,smoothstep(.3,.7,kr))*(.55+.45*z)*1.5,smoothstep(mr*1.02,mr*.96,ang)*night*max(q.a,.12));}c+=vec3(.55,.68,1.)*(pow(m,900.)*.35+pow(m,60.)*.05)*night*q.a;}
if(v.y<0.)c=mix(c,hor,smoothstep(0.,-.12,v.y));gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
