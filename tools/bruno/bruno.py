# Bruno in Blender: Netz, Skelett, Gewichte, Bewegungen, Export als glTF. Aufruf: python bruno.py ausgabe.glb [ausgabe.blend]
import sys,os,math,numpy as np,bpy
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bruno_form as B
from bruno_form import V,vk,K,TAIL
from mathutils import Matrix,Quaternion
OUT=sys.argv[1]; BL=sys.argv[2] if len(sys.argv)>2 else None; PI=math.pi
bpy.ops.wm.read_factory_settings(use_empty=True); SC=bpy.context.scene; SC.render.fps=30
hx=lambda h:np.array([int(h[i:i+2],16)/255 for i in(1,3,5)])**2.2
sst=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def noise(P,f,seed=0):
    P=P*f+seed*17.3; i=np.floor(P).astype(int); u=P-i; u=u*u*(3-2*u); r=0
    H=lambda a:(np.sin(a[:,0]*127.1+a[:,1]*311.7+a[:,2]*74.7)*43758.5453)%1
    for dx in(0,1):
        for dy in(0,1):
            for dz in(0,1): r=r+H(i+[dx,dy,dz])*abs(1-dx-u[:,0])*abs(1-dy-u[:,1])*abs(1-dz-u[:,2])
    return r
# ---------- Knochen (Name, Eltern, Ort) ----------
BN=[('huefte',None,(0,.535,-.235)),('lende','huefte',(0,.545,-.07)),('brust','lende',(0,.545,.08)),('hals','brust',(0,.575,.215)),('kopf','hals',vk((0,.790,.372))),('kiefer','kopf',vk((0,.757,.432))),('zunge1','kiefer',vk((0,.755,.470))),('zunge2','zunge1',vk((0,.753,.525))),
 ('schwanz1','huefte',TAIL[0][:3]),('schwanz2','schwanz1',TAIL[1][:3]),('schwanz3','schwanz2',TAIL[2][:3]),('schwanz4','schwanz3',TAIL[3][:3])]
OB=V(.0455,.838,.384); AUG=V(.0322,.8115,.4745); AR=.0128
for n,s in(('L',1),('R',-1)):
    m=lambda p:(s*p[0],p[1],p[2])
    BN+=[('ohr1'+n,'kopf',m(vk(OB))),('ohr2'+n,'ohr1'+n,m(vk(OB+V(.018,.031,-.001)))),('lid'+n,'kopf',m(vk(AUG))),
     ('keule'+n,'huefte',m((.078,.505,-.225))),('wade'+n,'keule'+n,m((.084,.350,-.182))),('mitte'+n,'wade'+n,m((.081,.175,-.327))),('tatze'+n,'mitte'+n,m((.080,.045,-.298))),
     ('blatt'+n,'brust',m((.060,.585,.150))),('oberarm'+n,'blatt'+n,m((.086,.455,.262))),('unterarm'+n,'oberarm'+n,m((.086,.342,.166))),('hand'+n,'unterarm'+n,m((.083,.124,.188))),('pfote'+n,'hand'+n,m((.083,.045,.207)))]
J={n:V(*p) for n,_,p in BN}; PA={n:p for n,p,_ in BN}; ID={n:i for i,(n,_,_) in enumerate(BN)}
END={'kopf':V(*vk((0,.772,.58))),'kiefer':V(*vk((0,.739,.565))),'schwanz4':V(*TAIL[4][:3])}
for s in'LR': k=1 if s=='L' else -1; END['tatze'+s]=J['tatze'+s]+V(0,-.02,.055); END['pfote'+s]=J['pfote'+s]+V(0,-.02,.055)
NX={'huefte':'lende','lende':'brust','brust':'hals','hals':'kopf','schwanz1':'schwanz2','schwanz2':'schwanz3','schwanz3':'schwanz4'}
for s in'LR':
    for a,b in(('keule','wade'),('wade','mitte'),('mitte','tatze'),('blatt','oberarm'),('oberarm','unterarm'),('unterarm','hand'),('hand','pfote')): NX[a+s]=b+s
RAD=dict(huefte=.10,lende=.11,brust=.15,hals=.095,kopf=.07,kiefer=.02,schwanz1=.034,schwanz2=.034,schwanz3=.032,schwanz4=.025,keule=.066,wade=.034,mitte=.02,tatze=.025,blatt=.05,oberarm=.05,unterarm=.03,hand=.022,pfote=.025)
def gewichte(v,f):
    W=np.zeros((len(v),len(BN)))
    for n in J:
        k=n.rstrip('LR'); k=k if k in RAD else n
        if k not in RAD or n=='kiefer': continue
        a=J[n]; b=END.get(n); b=J[NX[n]] if b is None else b; d=b-a; h=np.clip((v-a)@d/(d@d),0,1); D=np.linalg.norm(v-a-h[:,None]*d,axis=1); W[:,ID[n]]=1/(np.maximum(D-RAD[k]*.55,0)+.012)**5
        if n[-1] in'LR': W[:,ID[n]]*=sst(-.012,.03,v[:,0]*(1 if n[-1]=='L' else -1))
    # Beine nicht mit dem Rumpf verkleben, Kopf starr
    lo=sst(.40,.33,v[:,1])
    for n in('huefte','lende','brust'): W[:,ID[n]]*=1-lo*sst(.045,.07,np.abs(v[:,0]))
    for n in J:
        if n[:-1] in('keule','wade','mitte','tatze'): W[:,ID[n]]*=(v[:,2]<-.04)*sst(.60,.50,v[:,1])
        if n[:-1] in('blatt','oberarm','unterarm','hand','pfote'): W[:,ID[n]]*=(v[:,2]>-.02)*sst(.66,.56,v[:,1])
        if n.startswith('schwanz'): W[:,ID[n]]*=sst(-.29,-.35,v[:,2])
    ax=J['kopf']-J['hals']; L=np.linalg.norm(ax); t=(v-J['hals'])@(ax/L)/L; kz=sst(.70,1.12,t+ (v[:,2]-.36)*1.4)*sst(.62,.68,v[:,1]); W/=W.sum(1,keepdims=True)+1e-12; W*=(1-kz)[:,None]; W[:,ID['kopf']]+=kz
    E=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]); from scipy.sparse import coo_matrix,diags
    A=coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(len(v),)*2).tocsr(); A.data[:]=1; A=diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
    for _ in range(5): W=.5*W+.5*(A@W)
    return vier(W)
def vier(W):
    i=np.argsort(-W,1)[:,4:]; np.put_along_axis(W,i,0,1); return W/W.sum(1,keepdims=True)
def fest(n,name): W=np.zeros((n,len(BN))); W[:,ID[name]]=1; return W
# ---------- Netze ----------
def dezi(v,f,n):
    me=bpy.data.meshes.new('d'); me.from_pydata([tuple(x) for x in v],[],[tuple(map(int,x)) for x in f]); o=bpy.data.objects.new('d',me); bpy.context.collection.objects.link(o); m=o.modifiers.new('d','DECIMATE'); m.ratio=n/len(f); m.use_symmetry=True; m.symmetry_axis='X'
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); v=np.zeros(len(e.vertices)*3,np.float32); e.vertices.foreach_get('co',v); t=np.zeros(len(e.loop_triangles)*3,np.int32); e.loop_triangles.foreach_get('vertices',t); v=v.reshape(-1,3).astype(float); t=t.reshape(-1,3); bpy.data.objects.remove(o); return v,t
FELL,DUNKEL,WEISS,ROT,SCHW,HAUT=map(hx,('#b98046','#46301f','#f1e6d3','#6b2a30','#15110f','#c98f84'))
mi=lambda a,b,t:a*(1-np.asarray(t)[...,None])+b*np.asarray(t)[...,None]
def koerper():
    v,f=B.netz(B.rumpf,(-.15,-.004,-.56),(.15,.91,.68),.0050); vh=None
    # Kopf feiner: eigene Aufloesung ueber Nachfuehrung der Punkte auf die echte Flaeche
    v,f=dezi(v,f,15000)
    for _ in range(3): g=B.grad(B.rumpf,v); g/=np.linalg.norm(g,axis=1,keepdims=True)+1e-9; v=v-g*B.rumpf(v)[:,None]
    a=np.linalg.norm(np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]),axis=1); f=f[a>1e-9]; n=B.normale(B.rumpf,v)
    q=B.zk(v); x,y,z=v.T; ax=np.abs(x); kopf=sst(.66,.70,y)*sst(.30,.34,z)*(z>.25); kopf=kopf*sst(.0,.05,(y-.665)+(z-.36)*.9)
    nz=noise(v,9)*.6+noise(v,21,2)*.4
    c=np.tile(FELL,(len(v),1))*(.86+.3*nz)[:,None]
    sattel=sst(.525,.60,y+ (nz-.5)*.10)*sst(.36,.20,z)*(1-kopf); c=mi(c,DUNKEL*(.8+.5*nz)[:,None],sattel*.92)
    fleck=sst(.56,.66,noise(v,6.3,5))*(y>.25)*(1-kopf); c=mi(c,DUNKEL*1.15,fleck*.75)
    w=sst(.41,.34,y+(nz-.5)*.05); w=np.maximum(w,sst(.085,.045,ax+(nz-.5)*.03)*sst(.19,.26,z)*sst(.66,.56,y)*sst(.30,-.2,n[:,1]))  # Bauch, Beine, Brustlatz
    w=np.maximum(w,sst(.72,.76,y)*sst(-.44,-.47,z)) # Schwanzspitze
    c=mi(c,WEISS*(.9+.16*nz)[:,None],w)
    # Kopfzeichnung
    X=np.abs(q[:,0]); Y=q[:,1]; Z=q[:,2]; ks=kopf*(Z>.36)
    ko=np.tile(FELL*1.05,(len(v),1))*(.9+.2*nz)[:,None]; ko=mi(ko,DUNKEL,sst(.030,.016,np.hypot(X-.034,(Y-.812)*.9)+ (Z<.43)*9)*.75) # Lidstrich
    ko=mi(ko,DUNKEL*1.1,sst(.845,.868,Y)*sst(.42,.36,Z)*.7); bl=sst(.0125,.006,X+(nz-.5)*.006)*sst(.79,.80,Y)*(Z>.40); sn=sst(.505,.535,Z+(nz-.5)*.02); un=sst(.775,.765,Y)*(Z>.42)
    ko=mi(ko,WEISS*(.92+.12*nz)[:,None],np.clip(np.maximum(bl,np.maximum(sn,un*.9)),0,1)); ko=mi(ko,SCHW,sst(.7600,.7565,Y)*sst(.742,.747,Y)*(X>.010)*(X<.034)*sst(.478,.492,Z)*(Z<.60)*sst(-.25,-.6,n[:,1])*.85)
    mund=(n[:,1]<-.45)*(Y<.7555)*(Y>.725)*(X<.030)*(Z>.438)*(Z<.592); ko=np.where(mund[:,None]>0,ROT,ko)
    c=mi(c,ko,ks)
    # Felllaenge und Strichrichtung
    L=np.full(len(v),.020); L=np.where(y<.33,.0165,L); L=L+.014*sst(.10,.24,z)*(1-kopf)*sst(.30,.45,y); L=L+.012*sst(-.28,-.36,z)*(y<.52)*(y>.30); bein=sst(.34,.22,y); L=mi(L[:,None],np.full((len(v),1),.0065),bein)[:,0]
    L=L+.009*sst(.57,.63,y)*(z>.12)*(1-kopf)
    L=np.where((z<-.34)&(y>.5),.020+.022*sst(-.38,-.46,z),L); L=L*(1-.25*sst(.5,.9,n[:,1])*(y>.5)); hk=np.where(ks>.5,.0035+.012*sst(.47,.40,Z)+.006*sst(.79,.75,Y)*sst(.50,.42,Z),L); L=L*(1-ks)+hk*ks
    L=np.where(y<.05,.0035,L); L=np.where(mund,0,L); ab=np.linalg.norm(q*[1,1,1]-np.c_[np.sign(x)*AUG[0],np.full(len(v),AUG[1]),np.full(len(v),AUG[2])],axis=1); L*=sst(AR*1.05,AR*1.9,ab)
    nase=np.linalg.norm((q-V(0,.779,.604))/V(.0165,.0125,.0125),axis=1); L*=sst(1.0,1.5,nase); hr=(v-RC)@RA; L*=1-.72*sst(.022,.010,np.abs(hr))*(y<.80)*(z>.1)
    D=np.tile(V(0,-.28,-1),(len(v),1)); D=mi(D,np.tile(V(0,-1,-.15),(len(v),1)),np.maximum(sst(.40,.30,y),sst(.17,.25,z)*sst(.66,.50,y))); D=mi(D,np.c_[x*3,q[:,1]*0-.25,np.full(len(v),-1.)],ks)
    sw=(z<-.345)&(y>.55); T=np.array([t[:3] for t in TAIL]); i=np.argmin(((v[:,None]-T[None])**2).sum(2),1); tg=np.gradient(T,axis=0)[i]; tg/=np.linalg.norm(tg,axis=1,keepdims=True); D=np.where(sw[:,None],tg,D); D=D/np.linalg.norm(D,axis=1,keepdims=True); D=D-n*(D*n).sum(1,keepdims=True)*.9
    return v,f,n,c,L,D,gewichte(v,f),np.full(len(v),.88)
# Halsband-Ring
RC=V(0,.540,.205)*(1-.62)+V(0,.708,.335)*.62; RA=V(0,.168,.130); RA/=np.linalg.norm(RA)
def ringpunkt(w,off): # Strahl von der Halsmitte nach aussen bis zur Flaeche
    e1=V(1,0,0);e2=np.cross(RA,e1); d=e1*math.cos(w)+e2*math.sin(w); lo,hi=0,.2
    for _ in range(30):
        m=(lo+hi)/2
        if B.leib((RC+d*m)[None])[0]<0: lo=m
        else: hi=m
    return lo+off,d
RING=[ringpunkt(i/40*2*PI,0) for i in range(40)]
def auge(s):
    c=V(*vk(AUG)); c[0]*=s; r=AR*K; d=V(.50*s,.06,.86); d/=np.linalg.norm(d); e=np.cross([0,1,0],d); e/=np.linalg.norm(e); u=np.cross(d,e); A=[0,.13,.27,.33,.52,.64,.70,.86,1.1,1.5,2.0]; S=22; P=[];C=[];G=[]
    for a in A:
        for i in range(S): w=i/S*2*PI; P.append(d*math.cos(a)*(1+.05*max(0,1-a/.7))+(e*math.cos(w)+u*math.sin(w))*math.sin(a)); ri=.88+.24*((i*7)%5)/4; C.append(SCHW*.3 if a<.30 else hx('#7a4312')*ri if a<.34 else hx('#a8651f')*ri if a<.6 else hx('#4a260c') if a<.68 else hx('#1d120c') if a<.8 else hx('#b9a797')); G.append(.05)
    P=np.array(P); F=[]
    for j in range(len(A)-1):
        for i in range(S): a=j*S+i;b=j*S+(i+1)%S; F+=[(a,a+S,b),(b,a+S,b+S)]
    n=P/np.linalg.norm(P,axis=1,keepdims=True); return c+P*r,np.array(F),n,np.array(C),np.array(G)
def kugel(c,r,farbe,gl,nu=12,nv=8,rx=0):
    P=[];F=[]
    for j in range(nv+1):
        for i in range(nu): a=j/nv*PI;w=i/nu*2*PI; P.append((math.sin(a)*math.cos(w),math.cos(a),math.sin(a)*math.sin(w)))
    for j in range(nv):
        for i in range(nu): a=j*nu+i;b=j*nu+(i+1)%nu; F+=[(a,b,a+nu),(b,b+nu,a+nu)]
    P=np.array(P); n=P/V(*r); n/=np.linalg.norm(n,axis=1,keepdims=True); P=P*V(*r)
    if rx: R=rotx(rx); P=P@R.T; n=n@R.T
    return P+V(*c),np.array(F),n,np.tile(farbe,(len(P),1)),np.full(len(P),gl)
def rotx(a): s,c=math.sin(a),math.cos(a); return np.array([[1,0,0],[0,c,-s],[0,s,c]])
def roty(a): s,c=math.sin(a),math.cos(a); return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def rotz(a): s,c=math.sin(a),math.cos(a); return np.array([[c,-s,0],[s,c,0],[0,0,1]])
def normf(v,f):
    n=np.zeros_like(v); a=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])
    for k in range(3): np.add.at(n,f[:,k],a)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
def zahn(c,h,r,s=1): # kleiner Kegel, s=-1 zeigt nach unten
    P=[];F=[];N=6
    for j,(y,q) in enumerate([(0,1),(.45,.85),(.8,.5),(1,.12)]):
        for i in range(N): w=i/N*2*PI; P.append((c[0]+r*q*math.cos(w),c[1]+s*h*y,c[2]+r*q*math.sin(w)-h*.18*y*y))
    for j in range(3):
        for i in range(N): a=j*N+i;b=j*N+(i+1)%N; F+=[(a,a+N,b),(b,a+N,b+N)] if s>0 else [(a,b,a+N),(b,b+N,a+N)]
    P=np.array(P);F=np.array(F); return P,F,normf(P,F),np.tile(hx('#f2ead6'),(len(P),1)),np.full(len(P),.25)
def ohr(s):
    NV,NU=13,9; p=OB.copy(); d=V(.50,.86,-.02); d/=np.linalg.norm(d); N=V(.42,0,.90); N/=np.linalg.norm(N); WA=np.cross(N,d); WA/=np.linalg.norm(WA); P=[[],[]];T=[]; L=.084
    for j in range(NV):
        t=j/(NV-1); w=.0255*(1-t**2.1)**.75*(1+.16*math.sin(t*PI)); cup=.55*(1-t)**.7+.12
        for k in(0,1):
            for i in range(NU): u=i/(NU-1)*2-1; P[k].append(p+WA*u*w+N*(cup*w*(u*u)-.004*(1-k)*(1-u*u*.7)+.0)); 
        T+= [t]*NU; a=.03 if t<.38 else .52*sst(.36,.50,t)*(1 if t<.72 else .45); ax=WA; c_,s_=math.cos(a),math.sin(a); rot=lambda q:q*c_+np.cross(ax,q)*s_+ax*(ax@q)*(1-c_); 
        if rot(d)@N<d@N: s_=-s_
        d=rot(d); N=rot(N); p=p+d*L/(NV-1)
    vs=[];fs=[]
    for k in(0,1):
        o=k*NV*NU; vs+=P[k]
        for j in range(NV-1):
            for i in range(NU-1): a=o+j*NU+i;b=a+1;c=a+NU;e=c+1; fs+=[(a,c,b),(b,c,e)] if k else [(a,b,c),(b,e,c)]
    for j in range(NV-1): # Raender schliessen
        for i,fl in((0,0),(NU-1,1)): a=j*NU+i;b=a+NU;c=a+NV*NU;e=b+NV*NU; fs+=[(a,b,c),(b,e,c)] if fl else [(a,c,b),(b,c,e)]
    v=np.array([vk(q) for q in vs]); f=np.array(fs); t=np.r_[T,T]; n=normf(v,f); mid=v.mean(0)
    k=np.r_[np.zeros(NV*NU),np.ones(NV*NU)]
    if (n[:NV*NU]@(-V(.42,0,.90))).mean()<0: f=f[:,::-1]; n=-n
    c=mi(np.tile(DUNKEL*1.05,(len(v),1)),np.tile(HAUT*.42+FELL*.38,(len(v),1)),k*.9); c*=(.85+.3*noise(v,60))[:,None]; Lf=np.where(k>0,.0075,.0095)*(1-.3*t); D=np.tile(V(.3,1,-.2),(len(v),1)); D=mi(D,np.tile(V(.1,-.5,.8),(len(v),1)),sst(.5,.75,t)); D/=np.linalg.norm(D,axis=1,keepdims=True)
    W=np.zeros((len(v),len(BN))); g=sst(.28,.50,t); W[:,ID['ohr1'+('L' if s>0 else 'R')]]=1-g; W[:,ID['ohr2'+('L' if s>0 else 'R')]]=g
    if s<0: v=v*[-1,1,1];n=n*[-1,1,1];D=D*[-1,1,1];f=f[:,::-1]
    return v,f,n,c,Lf,D,W,np.full(len(v),.9)
def lid(s): # Oberlid als Schale, in Ruhe nach hinten oben gedreht
    c=V(*vk(AUG)); r=AR*K*1.07; P=[];F=[];NA,NB=7,11
    for j in range(NA):
        for i in range(NB): a=j/(NA-1)*1.45-.1; w=(i/(NB-1)-.5)*2.9; q=V(math.sin(w)*math.cos(a),math.sin(a),math.cos(w)*math.cos(a)); q=roty(.45)@q; q[2]*=.97; P.append(c+q*r)
    for j in range(NA-1):
        for i in range(NB-1): a=j*NB+i; F+=[(a,a+1,a+NB),(a+1,a+NB+1,a+NB)]
    P=np.array(P);F=np.array(F); n=(P-c)/r; R=rotx(-.62); P=c+(P-c)@R.T; n=n@R.T; col=np.tile(DUNKEL*.8,(len(P),1))
    if s<0: P=P*[-1,1,1];n=n*[-1,1,1];F=F[:,::-1]
    return P,F,n,col,np.full(len(P),.7)
def unterkiefer():
    v,f=B.netz(B.kiefer,(-.06,.66,.36),(.06,.78,.66),.0036); v,f=dezi(v,f,1300); n=B.normale(B.kiefer,v); q=B.zk(v); X,Y,Z=np.abs(q[:,0]),q[:,1],q[:,2]; innen=(X<.0165)*(Y>.7445)*(Z>.462)*(n[:,1]>-.1); c=np.tile(WEISS*.95,(len(v),1))*(.9+.2*noise(v,40))[:,None]; rand=sst(.749,.7525,Y)*(1-innen); c=mi(c,SCHW,rand*.95); c=np.where(innen[:,None]>0,ROT*1.1,c)
    L=np.where(innen>0,0,.0045+.006*sst(.50,.45,Z))*(1-rand); D=np.tile(V(0,-.3,-1),(len(v),1)); D/=np.linalg.norm(D,axis=1,keepdims=True); W=np.zeros((len(v),len(BN))); g=sst(.425,.452,Z); W[:,ID['kiefer']]=g; W[:,ID['kopf']]=1-g; return v,f,n,c,L,D,W,np.where(innen>0,.35,.88)
def zunge():
    P=[];F=[];NS,NU=12,10; 
    for j in range(NS):
        t=j/(NS-1); z=.462+t*.100; w=.0125*(1-.15*t)*math.sqrt(max(.0,1-max(0,(t-.72)/.30)**2)); y=.7535+.0015*math.sin(t*3)
        for i in range(NU): a=i/NU*2*PI; x=w*math.cos(a); P.append(vk((x,y+.0032*math.sin(a)-(.0016*math.exp(-(x/.003)**2) if math.sin(a)>0 else 0),z)))
    for j in range(NS-1):
        for i in range(NU): a=j*NU+i;b=j*NU+(i+1)%NU; F+=[(a,b,a+NU),(b,b+NU,a+NU)]
    v=np.array(P);f=np.array(F);n=normf(v,f); t=np.repeat(np.arange(NS)/(NS-1),NU); W=np.zeros((len(v),len(BN))); g=sst(.35,.75,t); W[:,ID['zunge1']]=1-g;W[:,ID['zunge2']]=g; return v,f,n,np.tile(hx('#d9697c'),(len(v),1)),np.full(len(v),.3),W
# ---------- Objekte ----------
def zug(v): return np.c_[v[:,0],-v[:,2],v[:,1]] # y oben -> z oben
def objekt(name,v,f,n,c,gl,W,L=None,D=None):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(x) for x in zug(v)],[],[tuple(map(int,x)) for x in f]); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); me.normals_split_custom_set_from_vertices([tuple(x) for x in zug(n)])
    a=me.color_attributes.new('Col','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.c_[np.clip(c,0,1),np.ones(len(v))].astype(np.float32).ravel())
    a=me.attributes.new('_GLANZ','FLOAT','POINT'); a.data.foreach_set('value',gl.astype(np.float32))
    if L is not None: a=me.attributes.new('_FELL','FLOAT','POINT'); a.data.foreach_set('value',L.astype(np.float32)); a=me.attributes.new('_STRICH','FLOAT_VECTOR','POINT'); a.data.foreach_set('vector',D.astype(np.float32).ravel())
    o=bpy.data.objects.new(name,me); SC.collection.objects.link(o); m=bpy.data.materials.get(name) or bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; b=next(x for x in nt.nodes if x.type=='BSDF_PRINCIPLED'); q=nt.nodes.new('ShaderNodeVertexColor'); q.layer_name='Col'; nt.links.new(q.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=float(np.mean(gl)); me.materials.append(m)
    for i,(bn,_,_) in enumerate(BN):
        u=np.nonzero(W[:,i]>.004)[0]
        if len(u):
            g=o.vertex_groups.new(name=bn)
            for k in u: g.add([int(k)],float(W[k,i]),'REPLACE')
    o.parent=ARM; o.modifiers.new('Skelett','ARMATURE').object=ARM; return o
def samml(L):
    v=[];f=[];k=0
    for p in L: v.append(p); f.append(np.asarray(p[1])+k); k+=len(p[0])
    return [np.concatenate([p[0] for p in v]),np.concatenate(f)]+[np.concatenate([p[i] for p in v]) for i in range(2,len(v[0]))]
ad=bpy.data.armatures.new('Skelett'); ARM=bpy.data.objects.new('Bruno',ad); SC.collection.objects.link(ARM); bpy.context.view_layer.objects.active=ARM; bpy.ops.object.mode_set(mode='EDIT')
for n,p,q in BN: e=ad.edit_bones.new(n); h=zug(V(*q)[None])[0]; e.head=h; e.tail=h+V(0,0,.05); e.roll=0; e.parent=ad.edit_bones[p] if p else None
bpy.ops.object.mode_set(mode='OBJECT')
kb=koerper(); fe=samml([kb,unterkiefer(),ohr(1),ohr(-1)]); v,f,n,c,L,D,W,gl=fe; objekt('fell',v,f,n,c,gl,vier(W),L,D); print('Fell',len(v),len(f))
gt=[]
def dazu(t,name): gt.append(list(t)+[fest(len(t[0]),name)])
for s,k in((1,'L'),(-1,'R')): dazu(auge(s),'kopf'); dazu(lid(s),'lid'+k)
NA=vk((0,.7785,.6025)); na=list(kugel(NA,V(.0172,.0128,.0125)*K,SCHW*1.6,.32,18,12)); na[0]=na[0].copy()
for s in(-1,1): # Nasenloecher
    d=np.linalg.norm((na[0]-vk((s*.0085,.7775,.6125)))/V(1,1.1,1),axis=1); na[3]=mi(na[3],SCHW*.15,sst(.0075,.004,d)); na[0]=na[0]-na[2]*(.0045*sst(.007,.002,d))[:,None]
dazu(na,'kopf')
for s in(-1,1):
    dazu(zahn(vk((s*.0155,.7545,.5815)),.0175,.0046,-1),'kopf'); dazu(zahn(vk((s*.0125,.7515,.5700)),.0140,.0040,1),'kiefer')
    for i in range(3): dazu(zahn(vk((s*(.002+i*.0042),.7530,.5900-i*.0012)),.0055,.0024,-1),'kopf'); dazu(zahn(vk((s*(.0018+i*.0036),.7505,.5775-i*.001)),.0050,.0022,1),'kiefer')
    for i in range(4): dazu(zahn(vk((s*(.0180+i*.0015),.7540,.562-i*.018)),.0075,.0045,-1),'kopf'); dazu(zahn(vk((s*(.0142+i*.001),.7505,.553-i*.018)),.0070,.0040,1),'kiefer')
    for p,z0,xx in(('tatze',-.272,.080),('pfote',.232,.083)): # Krallen
        for dx,dz in[(-.0235,.014),(-.0085,.033),(.0085,.033),(.0235,.014)]: dazu(kugel((s*(xx+dx),.0125,z0+dz+.0245),(.0032,.0036,.0085),hx('#2b2320'),.4,7,5,.45),p+('L' if s>0 else 'R'))
g=samml([list(zunge())]+gt); objekt('glatt',*g[:5],vier(g[5])); print('Glatt',len(g[0]),len(g[1]))
# ---------- Halsbaender ----------
def band(w,off,dick,farbe,gl,sag=0):
    P=[];F=[];n=len(RING); prof=[(-w,0),(-w*.8,dick),(w*.8,dick),(w,0),(w,-dick),(-w,-dick)]; m=len(prof)
    for i,(r,d) in enumerate(RING):
        for a,b in prof: P.append(RC+d*(r+off+b)+RA*(a-sag*max(0,-d[1])))
    for i in range(n):
        for j in range(m): a=i*m+j;b=i*m+(j+1)%m;c=((i+1)%n)*m+j;e=((i+1)%n)*m+(j+1)%m; F+=[(a,c,b),(b,c,e)]
    P=np.array(P);F=np.array(F); nn=normf(P,F); i0=[k for k in range(len(P)) if k%m==1]; 
    if (nn[i0]*np.array([RING[k//m][1] for k in i0])).sum()<0: F=F[:,::-1]; nn=-nn
    return [P,F,nn,np.tile(farbe,(len(P),1)),np.full(len(P),gl),fest(len(P),'hals')]
W1=np.ones(3); OF=.0095; vorn=min(range(40),key=lambda i:RING[i][1][1]); r0,d0=RING[vorn]
pu=lambda i,o,a=0: RC+RING[i%40][1]*(RING[i%40][0]+o)+RA*a
def H(t): return list(t)+[fest(len(t[0]),'hals')]
gold=hx('#ffc34a'); silb=hx('#c9ced6')
m0=pu(vorn,OF+.010,-.004); marke=[H(kugel(m0,(.006,.006,.006),silb,.2,8,6)),H(kugel(m0+V(0,-.021,.004),(.016,.018,.0032),gold,.22,18,10))]
objekt('hb_band',*samml([band(.0115,OF,.0028,W1,.6)])); objekt('hb_marke',*samml(marke))
objekt('hb_nieten',*samml([H(zahn(V(0,0,0),.011,.0052)) for _ in range(0)]+[(lambda p,d:(lambda q:[q[0]@np.linalg.svd(np.eye(3))[0]*0+p+ (q[0]@np.array([np.cross(d,RA),d,RA])),q[1],q[2]@np.array([np.cross(d,RA),d,RA]),q[3],q[4],q[5]])(H(kugel((0,0,0),(.0052,.0095,.0052),silb,.18,8,6))))(pu(i,OF+.004),RING[i][1]) for i in range(0,40,3) if i!=vorn]))
objekt('hb_kette',*samml([H(kugel(pu(i,OF+.003,-.016*max(0,-RING[i%40][1][1])),(.0088,.0088,.0088),gold,.15,9,7)) for i in range(40)]+[H(kugel(pu(vorn,OF+.010,-.030),(.017,.019,.004),gold,.15,16,10))]))
# Halstuch: Band und Dreieck auf der Brust
def tuch():
    P=[];F=[];C=[];NU,NR=21,9
    for j in range(NR):
        t=j/(NR-1)
        for i in range(NU):
            u=i/(NU-1)*2-1; k=(vorn+u*11*(1-t*.94)); a=int(math.floor(k));fr=k-a; r=RING[a%40][0]*(1-fr)+RING[(a+1)%40][0]*fr; d=RING[a%40][1]*(1-fr)+RING[(a+1)%40][1]*fr; p=RC+d*(r+OF+.005)-RA*(t*.105*1.0)+V(0,0,1)*t*.004
            q=p[None]; s=B.leib(q)[0]; g=B.grad(B.leib,q)[0]; g/=np.linalg.norm(g); p=p+g*max(0,.021-s)+g*.004*math.sin(u*9+t*4)*t; P.append(p); pt=((i+j)%4==0)and(j%2==0); C.append(W1*1.0 if not pt else W1*.25)
    for j in range(NR-1):
        for i in range(NU-1): a=j*NU+i; F+=[(a,a+1,a+NU),(a+1,a+NU+1,a+NU)]
    P=np.array(P);F=np.array(F);n=normf(P,F)
    if n[:,2].sum()<0: F=F[:,::-1];n=-n
    return [P,F,n,np.array(C),np.full(len(P),.85),fest(len(P),'hals')]
objekt('hb_tuch',*samml([band(.014,OF+.001,.004,W1,.85),tuch()]))
import bruno_anim; bruno_anim.bauen(ARM,BN,J,PA,ID)
if BL: bpy.ops.wm.save_as_mainfile(filepath=BL,compress=True)
bpy.ops.export_scene.gltf(filepath=OUT,export_format='GLB',export_animations=True,export_animation_mode='ACTIONS',export_force_sampling=False,export_attributes=True,export_vertex_color='ACTIVE',export_normals=True,export_texcoords=False,export_skins=True,export_influence_nb=4,export_yup=True,export_apply=False,export_optimize_animation_size=True)
print('glb',os.path.getsize(OUT))
