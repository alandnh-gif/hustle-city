/* Nur auf Ultra: Zimmer hinter den Fenstern, zurueckgeworfenes Licht, Kontaktschatten, Tiefenschaerfe in Szenen,
   Bewegungsunschaerfe beim Fahren, Augen-Anpassung an hell und dunkel, Schaerfe. Wird es zu langsam, schaltet sich
   ein Effekt nach dem anderen ab (G.ulS: 3 alles, 2 ohne Unschaerfe und Kontaktschatten, 1 wenig Proben, 0 nichts davon). */
import * as THREE from 'three';
import { G } from './state.js';
import { Post } from './gfx.js';
import { clamp, damp, hyp } from './util.js';

G.ulS = 3; 
export const ultraAn = () => G.quality > 2;

/* ---------- Fassaden: hinter jedem Fenster ein Zimmer, unten Strassenschmutz, grosse Flecken ---------- */
const ZIMMER = `varying vec3 vUw;uniform float uUl,uLicht;float uMa=0.;vec3 uZi=vec3(1.);
float uh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float un(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(uh(i),uh(i+vec2(1,0)),f.x),mix(uh(i+vec2(0,1)),uh(i+vec2(1,1)),f.x),f.y);}
vec3 zimmer(vec2 q,vec3 d,vec2 id){float h=uh(id),h2=uh(id+7.3),h3=uh(id+3.1);d.z=max(d.z,.08)*(.62+h*.3);vec3 p=vec3(q*2.-1.,-1.),iv=1./(d+sign(d)*1e-4+1e-5);vec3 t=abs(iv)-p*iv;float m=min(t.x,min(t.y,t.z));vec3 e=p+d*m;vec3 wand=mix(vec3(.78,.72,.62),mix(vec3(.62,.70,.72),vec3(.80,.62,.52),h2),h3*.8),c;
if(m==t.y){c=e.y<0.?mix(vec3(.30,.19,.11),vec3(.34,.33,.31),step(.6,h)):vec3(.92);if(e.y>0.)c+=vec3(1.6,1.45,1.2)*smoothstep(.34,.10,length(e.xz-vec2(0.,.1)));else c*=.75+.25*step(.5,fract(e.x*5.));}
else if(m==t.z){c=wand;vec2 b=e.xy;float x0=h*1.1-.75;c=mix(c,mix(vec3(.20,.13,.09),vec3(.16,.20,.24),step(.5,h2)),step(abs(b.x-x0),.42)*step(b.y,mix(-.25,.35,step(.55,h3))));c=mix(c,mix(vec3(.75,.30,.18),vec3(.20,.42,.50),h),step(abs(b.x-x0-.05),.20)*step(abs(b.y-.52),.14)*step(h3,.55));c=mix(c,vec3(.55,.42,.30),step(abs(b.x+.72*sign(x0+.2)),.16)*step(b.y,.45));}
else c=wand*.86*(.9+.1*step(.5,fract(e.z*2.)));
return c*mix(1.,.42,smoothstep(-1.,1.,e.z))*(.75+.25*smoothstep(-1.,1.,e.y));}
`;
/* art: 0 Glasturm, 1 Rasterturm, 2 Ziegel/Putz, 3 Plattenbau */
export function fassade(m, art) {
  const N = art < 2 ? 16 : 8, [w, h, y] = [[60, 50, 6], [40, 42, 6], [27, 38, 11], [37, 31, 11]][art], k = 64, X0 = (k - w) / 2 / k, X1 = 1 - X0, Y1 = 1 - y / k, Y0 = 1 - (y + h) / k, R = art > 1 ? .03 : 0;
  const f = v => v.toFixed(4); m.customProgramCacheKey = () => 'fas' + art;
  m.onBeforeCompile = function (s) {
    THREE.Material.prototype.onBeforeCompile.call(this, s); s.vertexShader = 'varying vec3 vUw;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 uq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nuq=instanceMatrix*uq;\n#endif\nvUw=(modelMatrix*uq).xyz;}');
    /* T: Tiefe der Fensternische in Feldbreiten */ const T = [.022, .060, .055, .050][art], chunk = (n, v) => THREE.ShaderChunk[n].replaceAll(v, '(' + v + '+uOf)');
    s.fragmentShader = ZIMMER + 'vec2 uOf=vec2(0.);float uNi=0.,uWi=0.;\n' + s.fragmentShader.replace('#include <map_fragment>', `
vec2 uc=vMapUv*${f(N)},ur=fract(uc),uf=fwidth(uc);float un0=uUl>.5?1.-smoothstep(.10,.34,max(uf.x,uf.y)):0.;vec3 uD=vec3(0.,0.,1.);vec2 uGa=dFdx(vMapUv),uGb=dFdy(vMapUv);
if(un0>0.){vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition);vec2 sa=uGa,sb=uGb;float de=sa.x*sb.y-sb.x*sa.y;de=abs(de)<1e-12?1e-12:de;vec3 T=normalize((a*sb.y-b*sa.y)/de),B=normalize((b*sa.x-a*sb.x)/de),Ng=normalize(cross(a,b)),V=normalize(-vViewPosition);Ng*=-sign(dot(Ng,V));uD=vec3(dot(V,T),dot(V,B),max(-dot(V,Ng),.12));
 if(ur.x>${f(X0)}&&ur.x<${f(X1)}&&ur.y>${f(Y0)}&&ur.y<${f(Y1)}){vec2 of=uD.xy/uD.z*${f(T)}*un0,w=ur+of;if(w.x<${f(X0)}||w.x>${f(X1)}||w.y<${f(Y0)}||w.y>${f(Y1)}){uNi=1.;uNi=w.y>${f(Y1)}?.42:w.y<${f(Y0)}?1.15:.78;}else{uOf=of/${f(N)};ur=w;}}}
vec4 sampledDiffuseColor=textureGrad(map,vMapUv+uOf,uGa,uGb);diffuseColor*=sampledDiffuseColor;
if(uUl>.5){ float ud=length(vViewPosition);
 /* grosse Flecken, Schlieren unter den Fenstern, dunkler Sockel */ float ug=un(vUw.xz*.11+vUw.y*.07)*.6+un(vUw.xy*.31+vUw.z*.31)*.4,us=un(vec2((vUw.x+vUw.z)*2.3,vUw.y*.16));diffuseColor.rgb*=mix(.80,1.10,ug)*mix(1.,mix(.82,1.,smoothstep(.25,.6,us)),.85);float ub=vUw.y+(ug-.5)*1.4;diffuseColor.rgb*=mix(vec3(.62,.59,.56),vec3(1.),smoothstep(.0,1.9,ub));
 ${art > 1 ? 'float ul=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(vec3(ul),diffuseColor.rgb,.80);' : ''}
 if(uNi>0.)diffuseColor.rgb=vec3(.50,.47,.43)*uNi;
 else if(un0>0.){ vec2 uw=smoothstep(vec2(${f(X0 + R)},${f(Y0 + R)})-uf,vec2(${f(X0 + R)},${f(Y0 + R)})+uf*.3,ur)*(1.-smoothstep(vec2(${f(X1 - R)},${f(Y1 - R)})-uf*.3,vec2(${f(X1 - R)},${f(Y1 - R)})+uf,ur));uMa=uw.x*uw.y*un0;
  if(ur.x>${f(X0)}&&ur.x<${f(X1)}&&ur.y>${f(Y0)}&&ur.y<${f(Y1)}){uWi=un0;diffuseColor.rgb*=mix(1.,mix(.50,1.,smoothstep(0.,.13,${f(Y1)}-ur.y)),un0);}
  ${art > 1 ? '#ifdef USE_METALNESSMAP\nuMa*=smoothstep(.45,.62,textureGrad(metalnessMap,vMetalnessMapUv+uOf,uGa,uGb).b);\n#endif' : ''}
  if(uMa>.01){ uZi=zimmer((ur-vec2(${f(X0)},${f(Y0)}))/vec2(${f(X1 - X0)},${f(Y1 - Y0)}),uD,floor(uc)+floor(vUw.xz*.05)*3.);
   diffuseColor.rgb*=mix(1.,${art ? '.22' : '.45'},uMa);}}}`)
      .replace('#include <color_fragment>', 'diffuseColor.rgb*=mix(vColor.rgb,vec3(.86),uWi);').replace('#include <roughnessmap_fragment>', chunk('roughnessmap_fragment', 'vRoughnessMapUv') + '\nif(uNi>0.)roughnessFactor=.95;').replace('#include <metalnessmap_fragment>', chunk('metalnessmap_fragment', 'vMetalnessMapUv') + '\nif(uNi>0.)metalnessFactor=0.;')
      .replace('#include <normal_fragment_maps>', chunk('normal_fragment_maps', 'vNormalMapUv')).replace('#include <emissivemap_fragment>', chunk('emissivemap_fragment', 'vEmissiveMapUv') + `
if(uNi>0.)totalEmissiveRadiance*=.25;if(uMa>.01){totalEmissiveRadiance*=mix(vec3(1.),uZi*1.75,uMa);totalEmissiveRadiance+=uZi*uMa*${art ? '.20' : '.09'}*uLicht;}`);
  }; return m;
}

/* ---------- Bild ---------- */
const V = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', sm = (f, un) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: f, uniforms: un, depthTest: false, depthWrite: false, fog: false }), U = o => { const r = {}; for (const k in o) r[k] = { value: o[k] }; return r; }, v2 = () => new THREE.Vector2();
const TIEF = 'uniform sampler2D z;uniform vec2 px,pr;uniform float n,f;float D(vec2 p){float d=texture2D(z,p).r;return n*f/(f-d*(f-n));}vec3 P(vec2 p){float d=D(p);return vec3((p*2.-1.)*pr*d,-d);}';
export class Ultra {
  constructor() {
    /* dunkle Ecken + farbiges Licht von den Nachbarflaechen + kurzer Schatten zur Sonne, alles in einem Durchgang */
    this.gi = sm(`varying vec2 u;uniform sampler2D t;uniform float N,kon;uniform vec3 so;${TIEF}
void main(){float d=D(u);if(d>140.){gl_FragColor=vec4(0.,0.,0.,1.);return;}vec3 p=P(u),l=p-P(u-vec2(px.x,0.)),r=P(u+vec2(px.x,0.))-p,b=p-P(u-vec2(0.,px.y)),q=P(u+vec2(0.,px.y))-p;vec3 nn=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(b.z)<abs(q.z)?b:q));float ig=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))),a=6.2831*ig,R=mix(.9,3.2,smoothstep(6.,60.,d)),o=0.;vec3 g=vec3(0.);
for(float i=0.;i<N;i+=1.){float e=(i+.5)/N,w=i*2.3999632+a;vec2 s=vec2(cos(w),sin(w))*e*R/d/pr*.5;s=clamp(s,-.16,.16);vec3 v=P(u+s)-p;float vv=dot(v,v),vn=dot(v,nn)-.012*d*.12-.015,fa=smoothstep(R*R*2.2,0.,vv),k=max(vn,0.)/(sqrt(vv)+.05)*fa;o+=k;vec3 c=texture2D(t,u+s).rgb;float ma=max(c.r,max(c.g,c.b));c*=min(1.,1.6/max(ma,.001));g+=c*k;}
float A=clamp(1.-o/N*2.5,0.,1.);
if(kon>.01&&d<45.){float ns=dot(nn,so);if(ns>.02){float L=mix(.35,1.3,smoothstep(2.,30.,d)),sh=0.;for(float i=0.;i<9.;i+=1.){vec3 h=p+nn*.006*d*.25+so*L*(i+.35+ig*.6)/9.;vec2 w=h.xy/(-h.z*pr)*.5+.5;if(w.x<0.||w.x>1.||w.y<0.||w.y>1.)break;float e=-h.z-D(w);if(e>.012+.0025*d&&e<.38){sh=1.-i/12.;break;}}A*=1.-sh*.42*kon*smoothstep(.02,.2,ns)*smoothstep(45.,25.,d);}}
gl_FragColor=vec4(g/N*2.2,A);}`, U({ t: null, z: null, px: v2(), pr: v2(), n: .1, f: 1000, N: 12, kon: 0, so: new THREE.Vector3(0, 1, 0) }));
    this.gb = sm(`varying vec2 u;uniform sampler2D t;uniform vec2 d;${TIEF}void main(){vec4 s=texture2D(t,u);float c=D(u),w=1.;for(float i=-4.;i<4.5;i+=1.){if(i==0.)continue;vec2 q=u+d*i;float k=exp(-i*i*.10)*smoothstep(.10,.0,abs(D(q)-c)/c);s+=texture2D(t,q)*k;w+=k;}gl_FragColor=s/w;}`, U({ t: null, z: null, d: v2(), px: v2(), pr: v2(), n: .1, f: 1000 }));
    /* Linse: Tiefenschaerfe (Szenen, Fotos) oder Bewegungsunschaerfe (Fahren) */
    this.li = sm(`varying vec2 u;uniform sampler2D t;uniform float fo,st,bw,se;uniform mat4 M;${TIEF}
float C(float d){return clamp(abs(d-fo)/max(d,.1)*st-.06*st,0.,1.);}
void main(){float d=D(u);vec3 c=texture2D(t,u).rgb;if(st>.01){float k=C(d),ig=6.2831*fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));vec3 s=c;float w=1.;for(float i=0.;i<30.;i+=1.){float r=sqrt((i+.5)/30.),a=i*2.3999632+ig;vec2 q=u+vec2(cos(a)/se,sin(a))*r*.0125*max(k,.25);float e=D(q),h=C(e);float g=e>d-.15?min(h,k)*1.:h;g*=step(r*max(k,.25),max(h,k)+.02);vec3 x=texture2D(t,q).rgb;g*=1.+min(dot(x,vec3(.33)),3.)*.5;s+=x*g;w+=g;}c=s/w;}
if(bw>.01){vec4 h=M*vec4(u*2.-1.,texture2D(z,u).r*2.-1.,1.);vec2 v=(u-(h.xy/h.w*.5+.5))*bw*smoothstep(7.,15.,d);float l=length(v);if(l>.0009){v*=min(1.,.030/l);float j=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))-.5;vec3 s=c;float w=1.;for(float i=0.;i<9.;i+=1.){vec2 q=u+v*((i+.5+j)/9.-.5);float k=smoothstep(5.,9.,D(q));s+=texture2D(t,q).rgb*k;w+=k;}c=s/w;}}gl_FragColor=vec4(c,1.);}`, U({ t: null, z: null, px: v2(), pr: v2(), n: .1, f: 1000, fo: 5, st: 0, bw: 0, se: 1.7, M: new THREE.Matrix4() }));
    /* Augen: mittlere Helligkeit in einen Punkt, folgt langsam */
    this.au = sm('varying vec2 u;uniform sampler2D t;uniform float k;void main(){float s=0.,w=0.;for(int i=0;i<7;i++)for(int j=0;j<5;j++){vec2 q=(vec2(i,j)+.5)/vec2(7.,5.);float g=exp(-dot(q-.5,q-.5)*3.);vec3 c=texture2D(t,q).rgb;s+=log(max(dot(c,vec3(.3,.59,.11)),.004))*g;w+=g;}gl_FragColor=vec4(exp(s/w),0.,0.,k);}', U({ t: null, k: 1 })); this.au.transparent = true; this.au.blending = THREE.NormalBlending;
    this.v0 = new THREE.Matrix4(); this.vp = new THREE.Matrix4(); this.iv = new THREE.Matrix4(); this.fo = 5; this.st = 0; this.bw = 0; this.erst = 1;
  }
  size(w, h, T) { this.frei(); this.g = [T(2), T(2)]; this.l = T(1); const o = { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false }; this.e = new THREE.WebGLRenderTarget(1, 1, o); this.erst = 1; }
  frei() { for (const t of [...(this.g || []), this.l, this.e]) t?.dispose(); this.g = null; }
  tiefe(m, a) { const C = G.camera, ty = Math.tan(C.fov * Math.PI / 360), q = m.uniforms; q.z.value = a.depthTexture; q.pr.value.set(ty * C.aspect, ty); q.n.value = C.near; q.f.value = C.far; return q; }
  licht(po, a) { const [x, y] = this.g, q = this.tiefe(this.gi, a), C = G.camera, S = G.ulS; q.t.value = a.texture; q.px.value.set(1 / x.width, 1 / x.height); q.N.value = S > 1 ? 14 : 8; q.kon.value = S > 2 && !G.room ? clamp(1 - G.night * 2, 0, 1) * (1 - (G.rain || 0) * .8) : 0; q.so.value.copy(G.env.dir).transformDirection(C.matrixWorldInverse); po.pass(this.gi, x); const b = this.tiefe(this.gb, a); b.t.value = x.texture; b.d.value.set(1 / x.width, 0); po.pass(this.gb, y); b.t.value = y.texture; b.d.value.set(0, 1 / x.height); po.pass(this.gb, x); return x; }
  /* gibt das Bild zurueck, das weiter verwendet wird */
  linse(po, a, dt) {
    const C = G.camera, c = G.cine, szene = c?.on && c.i >= 0, foto = G.foto?.an || G.foto?.on; this.vp.multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse); let z = 0, F = 6;
    if (szene && c.cl) { F = hyp(C.position.x - c.cl.x, C.position.y - c.cl.y, C.position.z - c.cl.z); /* scharf ist das Gesicht, das am naechsten zur Bildmitte steht */ let b = .34; const w = this.w ||= new THREE.Vector3(); for (const k in c.a) { const H = c.a[k]; if (!H?.mesh?.visible) continue; (H.bones?.head || H.b?.head) ? (H.bones?.head || H.b.head).getWorldPosition(w) : w.set(H.pos.x, H.pos.y + 1.6, H.pos.z); w.applyMatrix4(C.matrixWorldInverse); const d = -w.z; if (d < .4 || d > 14) continue; const q = Math.hypot(w.x, w.y) / d + d * .012; if (q < b) { b = q; F = d - .06; } } z = clamp(1.5 - F * .10, 0, 1) * (c.sh?.say || c.sh?.who ? 1 : .6); } void foto;
    if (szene && this.ci !== c.i) { this.ci = c.i; this.fo = F; } this.fo = szene ? damp(this.fo, F, 7, dt) : F; this.st = damp(this.st, G.ulS > 1 ? z : 0, 6, dt); const p = G.player, v = p?.car && !szene && !G.menu ? hyp(p.car.vx || 0, p.car.vz || 0) : 0, B = G.ulS > 2 && !this.erst ? clamp((v - 9) / 18, 0, 1) * .55 : 0; this.bw = B; let out = a;
    if (this.st > .02 || this.bw > .02) { const q = this.tiefe(this.li, a); q.t.value = a.texture; q.fo.value = this.fo; q.st.value = this.st; q.bw.value = this.bw * clamp(.0166 / Math.max(dt, .004), .5, 1.6); q.se.value = C.aspect; q.M.value.copy(this.v0).multiply(this.iv.copy(this.vp).invert()); po.pass(this.li, this.l); out = this.l; }
    this.v0.copy(this.vp); return out;
  }
  augen(po, klein, dt) { const q = this.au.uniforms, R = G.renderer, ac = R.autoClear; q.t.value = klein.texture; q.k.value = this.erst ? 1 : clamp(dt * 1.5, .01, 1); this.erst = 0; R.autoClear = false; po.pass(this.au, this.e); R.autoClear = ac; return this.e; }
}
Post.prototype.Ul = Ultra;
