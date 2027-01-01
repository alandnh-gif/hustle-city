# Brunos Koerper als glatte Form (Abstandsfeld) -> Netz fuer Blender. Achsen: x Seite, y oben, z vorn
import numpy as np
from skimage.measure import marching_cubes
V=lambda *a: np.array(a,float)
def ell(P,c,r,rx=0,rz=0):
    q=P-V(*c)
    if rx: s,k=np.sin(rx),np.cos(rx); y=q[...,1]*k+q[...,2]*s; z=-q[...,1]*s+q[...,2]*k; q=np.stack([q[...,0],y,z],-1)
    if rz: s,k=np.sin(rz),np.cos(rz); x=q[...,0]*k+q[...,1]*s; y=-q[...,0]*s+q[...,1]*k; q=np.stack([x,y,q[...,2]],-1)
    r=V(*r); k0=np.linalg.norm(q/r,axis=-1); k1=np.linalg.norm(q/(r*r),axis=-1); return k0*(k0-1)/np.maximum(k1,1e-6)
def rc(P,a,b,ra,rb,sx=1): # Kapsel mit zwei Radien, sx staucht die Breite
    a=V(*a);b=V(*b);S=V(1/sx,1,1);p=P*S-a*S;d=(b-a)*S;h=np.clip((p@d)/(d@d),0,1);return (np.linalg.norm(p-h[...,None]*d,axis=-1)-(ra+(rb-ra)*h))*min(1,sx)
def su(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def ss(a,b,k): return -su(-a,b,k) # abziehen
M=lambda P: np.concatenate([np.abs(P[...,:1]),P[...,1:]],-1)
TAIL=[(0,.578,-.33,.034),(0,.600,-.415,.034),(0,.655,-.480,.034),(0,.730,-.505,.030),(0,.800,-.490,.014)]
def leib(P):
    Q=M(P)
    d=ell(P,(0,.478,.115),(.108,.140,.205),-.10)
    d=su(d,ell(P,(0,.415,.215),(.070,.085,.085)),.05)          # Brustbein
    d=su(d,rc(P,(0,.515,.03),(0,.532,-.2),.094,.084,.95),.05)   # Lende
    d=su(d,ell(P,(0,.532,-.245),(.083,.080,.112),.12),.04)
    d=su(d,ell(P,(0,.593,.145),(.045,.040,.105),.12),.05)       # Widerrist
    d=su(d,ell(Q,(.068,.487,.195),(.044,.112,.078),-.35),.05)  # Schulterblatt
    d=su(d,rc(P,(0,.540,.205),(0,.708,.335),.112,.080,.90),.07) # Hals
    d=su(d,ell(P,(0,.48,.275),(.066,.10,.058),-.3),.05)         # Vorbrust
    return d
def beine(P):
    Q=M(P)
    d=ell(Q,(.074,.425,-.212),(.046,.122,.083),.30)             # Oberschenkel
    d=su(d,ell(Q,(.082,.365,-.170),(.036,.060,.048),.3),.03)
    d=su(d,rc(Q,(.084,.350,-.182),(.081,.178,-.322),.040,.0205),.022)
    d=su(d,rc(Q,(.083,.305,-.232),(.081,.190,-.330),.026,.012),.014) # Achillessehne
    d=su(d,rc(Q,(.081,.172,-.327),(.080,.050,-.300),.0205,.0215),.012)
    d=pfote(Q,d,.080,-.272)
    e=rc(Q,(.086,.455,.262),(.086,.340,.168),.056,.041)
    e=su(e,rc(Q,(.086,.342,.166),(.083,.128,.187),.036,.0225),.022)
    e=su(e,ell(Q,(.086,.352,.145),(.018,.028,.020)),.015)       # Ellenbogen
    e=su(e,ell(Q,(.083,.124,.190),(.0255,.026,.025)),.012)      # Handwurzel
    e=su(e,rc(Q,(.083,.120,.187),(.083,.050,.205),.0215,.0225),.012)
    e=pfote(Q,e,.083,.232)
    return d,e
def pfote(Q,d,x,z):
    d=su(d,ell(Q,(x,.030,z-.006),(.030,.026,.042)),.016)
    for i,(dx,dz) in enumerate([(-.0235,.014),(-.0085,.033),(.0085,.033),(.0235,.014)]): d=su(d,ell(Q,(x+dx,.0215,z+dz),(.0118,.0185,.0235)),.0065)
    return np.maximum(d,-(Q[...,1]-.0035))
K=1.20; HA=V(0,.795,.405); HN=V(0,.772,.392)
zk=lambda P:(P-HN)/K+HA
vk=lambda p:(np.array(p,float)-HA)*K+HN
def kopf(P): return kopf0(zk(P))*K
def kiefer(P): return kiefer0(zk(P))*K
def kopf0(P):
    Q=M(P)
    d=ell(P,(0,.802,.410),(.067,.060,.080),.10)
    d=su(d,ell(Q,(.033,.776,.440),(.037,.042,.052)),.03)         # Wangen
    d=su(d,ell(Q,(.030,.826,.462),(.026,.018,.026),.2),.022)     # Brauen
    d=su(d,rc(P,(0,.782,.480),(0,.770,.580),.040,.0275,1.02),.030)  # Schnauze
    d=su(d,ell(P,(0,.795,.535),(.017,.016,.060),.16),.018)       # Nasenruecken
    d=su(d,ell(Q,(.0185,.757,.560),(.0175,.021,.036)),.014)      # Lefzen
    d=ss(d,ell(Q,(.0415,.8115,.4905),(.0165,.0125,.014)),.010)   # Augenhoehlen
    d=ss(d,rc(P,(0,.7625,.6050),(0,.738,.600),.0016,.0022),.005)# Nasenrinne
    d=ss(d,ell(P,(0,.7325,.515),(.0250,.0110,.085),.05),.008)    # Maul von unten
    return d
def kiefer0(P):
    d=rc(P,(0,.7420,.450),(0,.7395,.562),.0250,.0165,1.10); d=su(d,ell(P,(0,.733,.480),(.025,.021,.048)),.02)
    return ss(d,ell(P,(0,.7585,.525),(.0150,.0115,.060)),.006)
def schwanz(P):
    d=None
    for a,b in zip(TAIL,TAIL[1:]): e=rc(P,a[:3],b[:3],a[3],b[3]); d=e if d is None else su(d,e,.022)
    return d
def rumpf(P):
    d=leib(P); h,v=beine(P); d=su(d,h,.030); d=su(d,v,.026); d=su(d,kopf(P),.035); return su(d,schwanz(P),.030)
def netz(f,lo,hi,s):
    ax=[np.arange(l,h+s,s) for l,h in zip(lo,hi)]; out=np.empty([len(a) for a in ax],np.float32)
    YZ=np.stack(np.meshgrid(ax[1],ax[2],indexing='ij'),-1)
    for i,x in enumerate(ax[0]): out[i]=f(np.concatenate([np.full(YZ.shape[:2]+(1,),x),YZ],-1))
    v,t,_,_=marching_cubes(out,0,spacing=(s,s,s)); v=v+V(*lo); return v,t
def grad(f,v,e=.0012): return np.stack([f(v+e*np.eye(3)[i])-f(v-e*np.eye(3)[i]) for i in range(3)],-1)
def normale(f,v): g=grad(f,v); return g/np.maximum(np.linalg.norm(g,axis=1,keepdims=True),1e-9)
