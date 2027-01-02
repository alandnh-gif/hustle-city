/* Aussehen der Figuren: Haut mit Tiefe, glaenzendes Haar, feuchte Augen, Stoff mit Falten, die sich beim Beugen bilden.
   Farben jeder Person stecken in den freien Feldern der Knochenmatrizen, so teilen sich viele Leute eine Form. */
import * as THREE from 'three';
import { canvas, cvTex } from './util.js';
{ const C = THREE.ShaderChunk; C.skinning_vertex = C.skinning_vertex.replace('( bindMatrixInverse * skinned ).xyz', '( bindMatrixInverse * vec4( skinned.xyz, dot( skinWeight, vec4( 1.0 ) ) ) ).xyz'); C.skinnormal_vertex = C.skinnormal_vertex.replace('skinMatrix = bindMatrixInverse', 'skinMatrix[ 0 ].w = skinMatrix[ 1 ].w = skinMatrix[ 2 ].w = 0.0;\n\tskinMatrix = bindMatrixInverse'); }
const NZ = `float fH(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float fN(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(fH(i),fH(i+vec3(1,0,0)),f.x),mix(fH(i+vec3(0,1,0)),fH(i+vec3(1,1,0)),f.x),f.y),mix(mix(fH(i+vec3(0,0,1)),fH(i+vec3(1,0,1)),f.x),mix(fH(i+vec3(0,1,1)),fH(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
export const FEIN = { value: 1 }; export const KARTEN = { haut: { value: null }, stoff: { value: null }, haar: { value: null } };
/* Aufdrucke (obere Haelfte) und Tattoos (untere Haelfte), selbst gezeichnet */
const DR = { value: null };
const TATT = `
float tatt(vec3 p){float s=sign(p.x+1e-5);vec2 so=vec2(s*.175,1.405),d=p.xy-so,ar=vec2(s*.64,-.77);float l=dot(d,ar),q=dot(d,vec2(-ar.y,ar.x))*s;if(l>.13&&abs(p.x)>.20&&l<.60&&abs(q)<.10){float w=atan(p.z+.02,q)/6.2832+.5;vec2 u=vec2(fract(w)*.5+(s>0.?0.:.5),.5+.5*clamp((l-.13)/.47,0.,1.));return texture2D(uDr,u).r;}return 0.;}`;
export function druckBauen() {
  const [c, x] = canvas(1024, 1024); x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 1024); x.fillStyle = x.strokeStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = x.lineCap = 'round'; const S = 256, at = (i, f) => { x.save(); x.beginPath(); x.rect(i % 4 * S, (i >> 2) * S, S, S); x.clip(); x.translate(i % 4 * S + 128, (i >> 2) * S + 128); f(); x.restore(); }, T = (t, y, s, F = '"Sedgwick Ave Display",cursive', r = 0) => { x.save(); x.rotate(r); x.font = `${s}px ${F}`; x.fillText(t, 0, y); x.restore(); };
  at(0, () => { T('Rustcrown', -24, 66, undefined, -.08); T('City', 52, 84, undefined, -.08); x.lineWidth = 6; x.beginPath(); x.moveTo(-92, 98); x.quadraticCurveTo(10, 82, 96, 92); x.stroke(); });
  at(1, () => { x.beginPath(); x.arc(0, 0, 92, 0, 7); x.fill(); x.fillStyle = '#000'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * 32, -24, 11, 20, 0, 0, 7); x.fill(); } x.strokeStyle = '#000'; x.lineWidth = 11; x.beginPath(); x.arc(0, 4, 54, .25, Math.PI - .25); x.stroke(); });
  at(2, () => { x.lineWidth = 7; x.beginPath(); x.arc(0, 12, 84, 0, 7); x.stroke(); x.beginPath(); x.arc(28, -12, 24, 0, 7); x.fill(); x.lineWidth = 9; x.beginPath(); x.moveTo(-30, 84); x.quadraticCurveTo(-18, 10, -34, -34); x.stroke(); for (let i = 0; i < 7; i++) { const a = -2.9 + i * .48; x.beginPath(); x.moveTo(-34, -36); x.quadraticCurveTo(-34 + Math.cos(a) * 40, -50 + Math.sin(a) * 30, -34 + Math.cos(a) * 62, -26 + Math.sin(a) * 34); x.stroke(); } });
  at(3, () => { T('88', 6, 190, 'Anton,Impact'); });
  at(4, () => { for (let k = 0; k < 9; k++) { const X = -100 + k * 25, h = 60 + (k * 53 % 90); x.beginPath(); x.moveTo(X - 15, 90); x.bezierCurveTo(X - 20, 40, X + 14, 20, X + (k % 2 ? 8 : -8), 90 - h - 40); x.bezierCurveTo(X + 26, 20, X + 18, 60, X + 15, 90); x.fill(); } });
  at(5, () => { T('NO SLEEP', -40, 62, 'Anton,Impact'); T('NUR BEWEGUNG', 20, 44, 'Anton,Impact'); x.fillRect(-106, 56, 212, 8); T('rustcrown club 98', 84, 30, '700 30px "Barlow Condensed"'); });
  at(6, () => { x.lineWidth = 10; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(0, 80); for (let i = 0; i < 6; i++) x.quadraticCurveTo(s * (30 + i * 14), 70 - i * 22, s * (18 + i * 15), 46 - i * 24); x.stroke(); for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(s * (26 + i * 15), 40 - i * 22); x.lineTo(s * (70 + i * 8), 66 - i * 30); x.stroke(); } } x.beginPath(); x.arc(0, -34, 20, 0, 7); x.fill(); });
  at(7, () => { x.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 - 1.571, r = i % 2 ? 42 : 100; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.lineWidth = 9; x.stroke(); T('HC', 8, 64, 'Anton,Impact'); });
  /* Tattoos: links und rechts je ein Arm, v laeuft von der Schulter zum Handgelenk */
  const arm = (X, art) => { x.save(); x.beginPath(); x.rect(X, 512, 512, 512); x.clip(); x.translate(X, 512); x.lineWidth = 4; const rose = (a, b, r) => { for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(a + Math.cos(i * 1.257) * r * .45, b + Math.sin(i * 1.257) * r * .45, r * .55, i, i + 4.2); x.stroke(); } x.beginPath(); for (let t = 0; t < 12; t += .3) x.lineTo(a + Math.cos(t) * t * r * .035, b + Math.sin(t) * t * r * .035); x.stroke(); for (const s of [-1, 1]) { x.beginPath(); x.ellipse(a + s * r * 1.15, b + r * .5, r * .42, r * .17, s * .6, 0, 7); x.fill(); } };
    if (art) { for (const [y, h] of [[30, 16], [54, 6], [300, 7], [452, 14], [474, 5]]) x.fillRect(0, y, 512, h); rose(130, 130, 48); rose(330, 150, 42); rose(230, 220, 36); rose(440, 90, 32); x.font = '64px "Sedgwick Ave Display",cursive'; x.fillText('Familie', 160, 350); x.fillText('1998', 400, 390); for (let i = 0; i < 16; i++) { x.beginPath(); x.moveTo(i * 32, 282); x.lineTo(i * 32 + 16, 258); x.lineTo(i * 32 + 32, 282); x.fill(); } }
    else { for (let i = 0; i < 5; i++) { const Y = 60 + i * 84; x.beginPath(); for (let u = 0; u <= 512; u += 16) x.lineTo(u, Y + Math.sin(u * .0368 + i) * 22); for (let u = 512; u >= 0; u -= 16) x.lineTo(u, Y + 15 + Math.sin(u * .0368 + i + .35) * 26); x.fill(); } x.globalCompositeOperation = 'source-over'; for (let i = 0; i < 9; i++) { const a = i * 57 + 20, b = 40 + (i * 97 % 400); x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + 34, b + 8, a + 26, b + 58); x.quadraticCurveTo(a + 8, b + 26, a, b); x.fill(); } x.font = '58px "Sedgwick Ave Display",cursive'; x.fillText('Rust', 250, 486); } x.restore(); };
  arm(0, 1); arm(512, 0); const t = DR.value = cvTex(c); t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.anisotropy = 4; t.needsUpdate = true;
}
export function figurMat(mat) {
  mat.onBeforeCompile = function (s) {
    THREE.Material.prototype.onBeforeCompile.call(this, s); s.uniforms.uFein = FEIN; s.uniforms.uDr = DR; s.uniforms.uHaut = KARTEN.haut; s.uniforms.uStoff = KARTEN.stoff; s.uniforms.uHaar = KARTEN.haar;
    s.vertexShader = 'varying vec3 vBP;varying vec3 vTint;varying float vBeug;varying vec3 vMus;varying vec3 vMuc;varying float vNass;attribute vec4 hf;varying vec4 vHf;varying vec3 vTintH;varying float vAmb;\n' + s.vertexShader.replace('#include <skinbase_vertex>', `#include <skinbase_vertex>
vBP=position;vTint=vec3(1.);vBeug=0.;vMus=vec3(0.);vMuc=vec3(0.);vNass=0.;
#ifdef USE_SKINNING
{vec2 q=fract(uv)*2048.;int k=-1,tg=int(mod(floor(uv.y),8.));float kl=floor(uv.x);vHf=hf;vTintH=vec3(1.);if(kl>5.)k=tg==0?1:-1;else if(kl>3.)k=tg==0?2:tg==1?3:-1;else if(kl>1.){if(!(q.x>1792.&&q.y>1792.||q.y>1920.&&q.x>1536.))k=0;}else if(q.x>1284.&&q.y>1798.&&position.y<1.56&&position.z>-.13&&abs(q.x-1400.)+abs(q.y-1900.)>.8)k=2;else if(q.x>1284.&&q.y>1540.&&q.y<1786.)k=3;
{int z=textureSize(boneTexture,0).x;vNass=texelFetch(boneTexture,ivec2(24%z,24/z),0).w;}
{int z=textureSize(boneTexture,0).x,j=4;vTintH+=vec3(texelFetch(boneTexture,ivec2(j%z,j/z),0).w,texelFetch(boneTexture,ivec2((j+1)%z,(j+1)/z),0).w,texelFetch(boneTexture,ivec2((j+2)%z,(j+2)/z),0).w);}
if(k>=0){int z=textureSize(boneTexture,0).x,j=k*4;vTint+=vec3(texelFetch(boneTexture,ivec2(j%z,j/z),0).w,texelFetch(boneTexture,ivec2((j+1)%z,(j+1)/z),0).w,texelFetch(boneTexture,ivec2((j+2)%z,(j+2)/z),0).w);
if(k==2&&kl>3.){j=16;vMus=vec3(texelFetch(boneTexture,ivec2(j%z,j/z),0).w,texelFetch(boneTexture,ivec2((j+1)%z,(j+1)/z),0).w,texelFetch(boneTexture,ivec2((j+2)%z,(j+2)/z),0).w);j=20;vMuc=vec3(texelFetch(boneTexture,ivec2(j%z,j/z),0).w,texelFetch(boneTexture,ivec2((j+1)%z,(j+1)/z),0).w,texelFetch(boneTexture,ivec2((j+2)%z,(j+2)/z),0).w);}}
if(kl>3.&&kl<5.)vBeug=(1.-dot(normalize(boneMatX[1].xyz),normalize(boneMatY[1].xyz)))*min(1.,min(skinWeight.x,skinWeight.y)*3.);}
#endif`);
    s.fragmentShader = 'varying vec4 vHf;varying vec3 vTintH;uniform sampler2D uHaut;uniform sampler2D uStoff;uniform sampler2D uHaar;varying vec3 vBP;varying vec3 vTint;varying float vBeug;varying vec3 vMus;varying vec3 vMuc;varying float vNass;uniform float uFein;uniform sampler2D uDr;\n' + NZ + TATT + '\n' + s.fragmentShader
      .replace('#include <map_fragment>', `
float fKl=floor(vMapUv.x);vec2 fU=fract(vMapUv),fG1=dFdx(vMapUv),fG2=dFdy(vMapUv);vec3 fN3=vec3(0.,0.,1.);float fMk=0.;
float fHaut=step(1.5,fKl)*step(fKl,3.5),fStoff=step(3.5,fKl)*step(fKl,5.5),fHaar=step(5.5,fKl),fArt=floor(vMapUv.y/8.),fAlt=step(fKl,1.5),fZ=step(2.5,fKl)*fHaut+step(.5,fKl)*fAlt,fAuge=0.,fLed=step(3.5,mod(vMapUv.y,8.));
if(fHaut>.5){vec3 t=textureGrad(uHaut,fU,fG1,fG2).rgb;vec2 q=fU*2048.;if(q.x>1792.&&q.y>1792.||q.y>1920.&&q.x>1536.){fAuge=1.;fHaut=0.;diffuseColor.rgb*=t*.62;}else{diffuseColor.rgb*=t*1.282;
if(q.x<1536.&&vHf.a<.998){float w=floor(vHf.a*255.+.5),so=floor(w/16.)/15.,ba=mod(w,16.)/15.;if(so+ba>.01){vec3 m=textureGrad(uHaut,vec2(.75+fract(fU.x*4.)*.25,fract(fU.y*2.)*.5),fG1,fG2).rgb;float a=max((fU.y>.5?m.b:m.r)*so,min(1.,m.g*2.6)*ba*.95);fMk=a;}}}}
else if(fStoff>.5){vec3 t=textureGrad(uStoff,fU,fG1,fG2).rgb;float q=t.r*1.212,ar=floor(vMapUv.y/8.);diffuseColor.rgb*=ar==1.?q:pow(q,1.5);fN3.xy=(t.gb*2.-1.)*1.5;}
else if(fHaar>.5){vec4 t=textureGrad(uHaar,fU,fG1,fG2);float l=log2(max(1.,max(length(fG1*vec2(2048.,1024.)),length(fG2*vec2(2048.,1024.)))));t.r=mix(.42,t.r,smoothstep(.12,.6,t.a));diffuseColor.rgb*=min(pow(t.r*2.,1.5),2.2)*mix(.74,.40,smoothstep(.2,.7,vColor.g));diffuseColor.a*=clamp(t.a*(1.+min(l,3.)*.35),0.,1.);}
else diffuseColor*=textureGrad(map,fU,fG1,fG2);`)
      .replace('#include <color_fragment>', `#include <color_fragment>
vec2 fq=fU*2048.;float fD=length(vViewPosition),fNah=uFein*(1.-smoothstep(5.,15.,fD));
float fMet=0.,fRipp=0.,fS=sign(vBP.x+1e-5),fArm=0.,fSch=0.;vec2 fP=vec2(0.);
if(fStoff>.5&&fLed<.5){float fu=dot(vBP,vec3(1.,0.,1.))*900.,fv=vBP.y*900.,av=1.-smoothstep(.5,2.2,max(fwidth(fu),fwidth(fv)));
if(fArt==1.){float tw=sin(fu*1.1+fv*1.3)*.5+.5,ra=fN(vec3(vBP.x*260.,vBP.y*34.,vBP.z*260.));diffuseColor.rgb*=mix(1.,.82+.30*tw,av*.8)*(.90+.20*ra);}
else if(fArt==2.){float ra=fN(vec3(vBP.x*430.,vBP.y*210.,vBP.z*430.)),rb=sin(fu*.8)*(.5+.5*sin(fv*.9));diffuseColor.rgb*=(.86+.28*ra)*mix(1.,1.+.07*rb,av);}
else diffuseColor.rgb*=mix(1.,1.+.07*sin(fu)*sin(fv),av)*(.95+.10*fN(vBP*vec3(160.,40.,160.)));}
if(fMk>.003){vec3 hc=vHf.rgb*vHf.rgb*vTintH*.60;float am=fMk*.97;diffuseColor.rgb=mix(exp2(mix(log2(diffuseColor.rgb*vTint+.002),log2(hc+.002),am)),hc,am*.5)/max(vTint,vec3(.01));}
if(fStoff>.5&&vMus.x>.5){vec2 so=vec2(fS*.175,1.405),dp=vBP.xy-so,ar=vec2(fS*.64,-.77);fArm=step(.02,dp.x*fS)*step(.9,vBP.y);fSch=1.-smoothstep(.085,.185,length(vBP-vec3(so,-.03)));vec2 A=vec2(dot(dp,vec2(-ar.y,ar.x))+vBP.z*.5,1.405-dot(dp,ar)),B=vec2(vBP.x+vBP.z*.5*fS,vBP.y);fP=mix(B,A,fArm*(1.-smoothstep(.0,1.,fSch)));
vec2 g=fP*2.;float w=0.,a=max(fwidth(g.y),1e-4),b=max(fwidth(g.x),1e-4),n=vMus.y;
if(vMus.x<1.5){float t=abs(fract(g.y*n)-.5)*2.;w=smoothstep(vMus.z-a*n*1.5,vMus.z+a*n*1.5,t);}
else if(vMus.x<2.5){float t=abs(fract(g.y*n)-.5)*2.,u=abs(fract(g.x*n)-.5)*2.;w=(smoothstep(.45-a*n*1.5,.45+a*n*1.5,t)+smoothstep(.45-b*n*1.5,.45+b*n*1.5,u))*.5;}
else if(vMus.x<3.5){vec2 c=vec2(vBP.x,vBP.y-1.24)*2.;float r=length(c),h=(1.-smoothstep(.16-a,.16+a,r))*step(0.,vBP.z)*(1.-fArm);w=h*(n>1.?step(.055,abs(r-.075)):n<-1.?step(.0,c.y+sin(c.x*30.)*.03):step(.03,abs(c.x))*step(.03,abs(c.y)));}
else if(vMus.x<4.5)w=smoothstep(-a,a,g.y-2.56);
else{vec2 c=vec2(vBP.x,vBP.y-1.20)/mix(.30,.34,step(7.5,n));bool hi=vBP.z<0.;float e=hi?vMus.z:n;if(hi)c.x=-c.x;if(e>=0.&&fArm<.5&&abs(c.x)<.5&&abs(c.y)<.5)w=texture2D(uDr,(vec2(mod(e,4.),floor(e/4.))+vec2(c.x+.5,.5-c.y))/vec2(4.,4.)).r;}
diffuseColor.rgb*=mix(vec3(1.),1.+vMuc,w);}
diffuseColor.rgb=min(diffuseColor.rgb*vTint,vec3(.92));
if(fHaut>.5){if(fZ>.5)diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.18+vec3(.008,.011,.016),tatt(vBP)*.86);}else if(fAlt>.5&&fZ>.5&&fq.x>1280.&&fq.x<1535.&&fq.y>1790.){fMet=1.;diffuseColor.rgb=vColor.rgb*1.15;}
if(fHaut>.5&&fNah>.01){float m=fN(vBP*38.)*.6+fN(vBP*120.)*.4,p=fN(vBP*vec3(900.));diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.97,.93,.92),vec3(1.02,1.02,1.02),m)*(.97+.05*p),fNah);}
float fNs=0.;if(vNass>.01&&fAuge<.5){float n=fN(vBP*9.)*.6+fN(vBP*26.)*.4,o=smoothstep(-.1,1.7,vBP.y)*.35;fNs=smoothstep(1.-vNass*1.35,1.3-vNass*1.05,n*.65+o+.12);diffuseColor.rgb*=mix(vec3(1.),fHaut>.5?vec3(.93):vec3(.46,.48,.52),fNs);}
`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = fAlt>.5?roughness*1.25*textureGrad(normalMap,fU,fG1,fG2).b:.88;if(fAuge>.5)roughnessFactor=.07;if(fHaut>.5)roughnessFactor=mix(.60,.54+.12*fN(vBP*260.),fNah)+fMk*.25;if(fHaar>.5)roughnessFactor=.60;if(fStoff>.5&&fLed>.5)roughnessFactor=.42;roughnessFactor*=mix(1.,fHaut>.5?.42:.55,fNs);if(fMet>.5)roughnessFactor=.2;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=metalness;if(fMet>.5)metalnessFactor=.8;')
      .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;', 'vec3 mapN; mapN.xy = fAlt>.5?textureGrad(normalMap,fU,fG1,fG2).xy*2.-1.:fN3.xy; mapN.z = sqrt(max(.05, 1. - dot(mapN.xy, mapN.xy)));') + `
if(fNah>.01&&fAuge<.5&&fHaar<.5){float h=0.;float fx=length(fwidth(vBP)),fein=1.-smoothstep(.00025,.0007,fx);
if(fHaut>.5)h=(fN(vBP*1500.)*.00007+fN(vBP*620.)*.00012)*fein;
else if(fStoff>.5){float b=clamp((vBeug-.20)*2.,0.,1.);vec3 c=vBP*vec3(16.,30.,16.);c.y+=fN(c*.5)*3.;float k=1.-abs(fN(c)*2.-1.);h=b*.0050*k*k+(sin(vBP.y*2600.)*sin((vBP.x+vBP.z)*2600.)*.00004+fN(vBP*900.)*.00006)*fein*(1.-fLed);fRipp=b*k;}
vec2 dh=vec2(dFdx(h),dFdy(h))*fNah;vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),R1=cross(sy,normal),R2=cross(normal,sx);float dt=dot(sx,R1)*faceDirection;normal=normalize(abs(dt)*normal-sign(dt)*(dh.x*R1+dh.y*R2)+1e-9);}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{vec3 V=normalize(vViewPosition);float nv=clamp(dot(normal,V),0.,1.);
#if NUM_DIR_LIGHTS > 0
vec3 Ld=directionalLights[0].direction,Lc=max(directLight.color,directionalLights[0].color*.22);float nl=dot(normal,Ld);
if(fHaut>.5){float w=max(0.,(nl+.5)/1.5),sc=max(0.,w*w-max(nl,0.)*.62);reflectedLight.directDiffuse+=Lc*material.diffuseColor*vec3(.55,.19,.1)*sc*.34;}
if(fHaar>.5){vec3 dn=(viewMatrix*vec4(0.,-1.,-.25,0.)).xyz;vec3 T=normalize(dn-normal*dot(dn,normal)+vec3(1e-5));float sh=diffuseColor.r/max(vColor.r*1.5,.002)*.8-.5+(fN(vBP*vec3(420.,30.,420.))-.5)*.5;
vec3 H=normalize(Ld+V),T1=normalize(T+normal*(sh*.5+.06)),T2=normalize(T+normal*(sh*.6-.16));float a=dot(T1,H),b=dot(T2,H),k=smoothstep(-.15,.45,nl);
reflectedLight.directSpecular+=Lc*k*(pow(sqrt(max(0.,1.-a*a)),90.)*vec3(.045)+pow(sqrt(max(0.,1.-b*b)),22.)*(material.diffuseColor+.004)*.55)*.8;}
if(fAuge>.5){float g=pow(max(0.,dot(normal,normalize(Ld+V))),260.);reflectedLight.directSpecular+=Lc*g*.5;}
#endif
if(fAuge>.5){float o=1.-.55*smoothstep(-.05,.55,dot(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz));reflectedLight.directDiffuse*=o;reflectedLight.indirectDiffuse*=o;}
if(fStoff>.5){float f=pow(1.-nv,3.);reflectedLight.indirectDiffuse*=1.+f*.9;reflectedLight.directDiffuse*=(1.+f*.35)*(1.-.18*fRipp);reflectedLight.indirectDiffuse*=1.-.3*fRipp;}
if(fMk>.01){float m=1.-.9*fMk;reflectedLight.indirectSpecular*=m;reflectedLight.directSpecular*=m;}
if(fHaut>.5)reflectedLight.indirectDiffuse*=1.+pow(1.-nv,4.)*.5;
if(fHaar>.5){reflectedLight.indirectSpecular*=.12;reflectedLight.directSpecular*=.85;vec3 U=normalize((viewMatrix*vec4(.2,1.,.1,0.)).xyz);reflectedLight.indirectSpecular+=reflectedLight.indirectDiffuse*pow(max(0.,dot(normal,normalize(U+V))),7.)*.75;}}`);
  }; mat.customProgramCacheKey = () => 'human9'; return mat;
}
/* Tint: Werte minus 1 in die w-Felder schreiben (Nullen = unveraendert) */
export function farbe(human, T) { const sk = human.mesh.skeleton; human.tint = T; if (sk.eigen) return; sk.eigen = true; const f = sk.update; sk.update = function () { f.call(this); const m = this.boneMatrices, t = human.tint; if (t) for (let k = 0; k < 18; k++) m[(k / 3 | 0) * 16 + 3 + k % 3 * 4] = t[k]; m[99] = human.nass || 0; }; }
const A = new THREE.Color(), B = new THREE.Color(), ratio = (to, from) => { A.set(to); B.set(from); const f = (a, b) => Math.min(24, (a + .002) / (b + .002)) - 1; return [f(A.r, B.r), f(A.g, B.g), f(A.b, B.b)]; };
const TOPS = ['#8a3b34', '#3e5c76', '#d8cfc0', '#4b5d3f', '#b98a4a', '#39393f', '#6b4a6e', '#b9b4a8', '#27506b', '#7a4a2b', '#c5d0d6', '#e6e2da', '#2a2c33', '#93402f', '#c9566b', '#e0b04a', '#2f7a72', '#5a7a4a', '#1f3f7a', '#d47a3a', '#8fb0c8', '#a8a0c8', '#17181c', '#f0ece4', '#b03a4a', '#486a58'], HOSEN = ['#2b3a55', '#22242a', '#5a5148', '#3f4a58', '#6d6a62', '#354a63', '#1c2230', '#8a7a5a', '#4a3a2e', '#56657a', '#3a4a3a', '#a8a090', '#14161a'], HAAR = ['#1d1512', '#3a2417', '#5e3a1e', '#96683a', '#171717', '#2a1a12', '#7a4a26', '#b88a50', '#8a3a1e', '#4a2c1a'], DUNKEL = ['#171210', '#1d1512', '#241812', '#33201a'], GRAU = ['#a8a49c', '#8a8580', '#c4c0b8', '#dcd8d0', '#6a665f'], P = L => L[Math.random() * L.length | 0], z = (a, b) => a + Math.random() * (b - a);
export function verschieden(human, o) { // jede Person: eigene Kleidung, Haarfarbe, Hautton, Muster
  if (!o || o.police) return; const T = new Float32Array(18), old = GRAU.includes(o.hair) || ['#a8a49c', '#8a8580', '#c4c0b8'].includes(o.hair), dark = new THREE.Color(o.skin).r < .3, s = z(.86, 1.14), w = z(-.05, .05); T.set([s * (1 + w) - 1, s - 1, s * (1 - w) - 1], 0);
  T.set(ratio(P(old ? GRAU : dark ? DUNKEL : HAAR), o.hair), 3); const anzug = o.u === 6, top = anzug ? P(['#23283a', '#2c2c30', '#4a4a52', '#17181c', '#5a5248', '#33405a']) : o.u === 3 ? P(['#1d1a18', '#3a2a20', '#2a2f36', '#5a3a24', '#4a4438', '#23303f']) : P(TOPS); if (o.u !== 5) T.set(ratio(top, o.top), 6); T.set(ratio(anzug ? top : o.beach ? P(['#c0392b', '#1f7a8c', '#e0a030', '#2b3a55', '#3f8f5a', '#d87a9a', '#7a5aa8', '#f0ece4']) : P(HOSEN), o.beach && o.fem ? o.suit1 || '#1f7a8c' : o.pants), 9);
  if (!anzug && o.u !== 3 && o.u !== 5 && !o.beach && Math.random() < .5) { const k = [1, 2, 4, 5, 5, 5, 5][Math.random() * 7 | 0]; let c = P(TOPS); if (c === top || k === 5) c = new THREE.Color(top).r > .25 ? P(['#17181c', '#1f3f7a', '#93402f']) : P(['#f0ece4', '#e0b04a', '#f0ece4', '#c9566b']); T.set([k, k === 1 ? P([4, 6, 9, 14]) : k === 2 ? P([5, 8, 12]) : Math.random() * 8 | 0, k === 5 ? Math.random() < .4 ? Math.random() * 8 | 0 : -1 : z(.35, .7)], 12); T.set(ratio(c, top), 15); }
  farbe(human, T);
}
