# Brunos Bewegungen. Beine laufen ueber Zielpunkte am Boden (IK), damit die Pfoten nicht rutschen.
import math,numpy as np,bpy
from mathutils import Matrix,Quaternion
PI=math.pi; V=lambda *a:np.array(a,float); S=math.sin; C=math.cos
def rx(a): return np.array([[1,0,0],[0,C(a),-S(a)],[0,S(a),C(a)]])
def ry(a): return np.array([[C(a),0,S(a)],[0,1,0],[-S(a),0,C(a)]])
def rz(a): return np.array([[C(a),-S(a),0],[S(a),C(a),0],[0,0,1]])
def eul(x=0,y=0,z=0): return ry(y)@rx(x)@rz(z)
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(1,max(0,(x-a)/(b-a))))
def key(t,K): # weich zwischen Stuetzpunkten [(t,wert)]
    if t<=K[0][0]: return np.array(K[0][1],float)
    for (a,x),(b,y) in zip(K,K[1:]):
        if t<=b: return np.array(x,float)+(np.array(y,float)-np.array(x,float))*sm(a,b,t)
    return np.array(K[-1][1],float)
HB=('keule','wade','mitte','tatze'); VB=('oberarm','unterarm','hand','pfote')
class Pose:
    def __init__(s,J,PA,BN): s.J=J;s.PA=PA;s.BN=BN;s.R={};s.T={};s.off=V(0,0,0);s.ziel={}
    def dreh(s,n,x=0,y=0,z=0): s.R[n]=s.R.get(n,np.eye(3))@eul(x,y,z); return s
    def welt(s,n):
        p=s.PA[n]; r=s.R.get(n,np.eye(3))
        if p is None: return r,s.J[n]+s.off
        R,O=s.welt(p); return R@r,O+R@(s.J[n]-s.J[p]+s.T.get(n,0))
    def bein(s,vorn,seite,ziel,phi,zeh,schulter=0,spreiz=0): # ziel: Welt-Ort des Pfotengelenks; phi: Neigung Mittelfuss; zeh: Neigung Pfote (Welt)
        N=[a+seite for a in(VB if vorn else HB)]; J=s.J
        if vorn: s.R['blatt'+seite]=rx(schulter)
        el=s.PA[N[0]]; Rp,Op=s.welt(el); A=Op+Rp@(J[N[0]]-J[el]); w=(1 if seite=='L' else -1)*spreiz
        Rp=Rp@rz(w); q=Rp.T@(np.array(ziel)-A); pit=math.atan2(-(Rp@V(0,0,1))[1],(Rp@V(0,0,1))@V(0,0,1)) # Neigung des Rumpfs
        y,z=q[1],q[2]; a=J[N[1]]-J[N[0]]; b=J[N[2]]-J[N[1]]; m=J[N[3]]-J[N[2]]; f=phi-pit; mm=rx(f)@V(0,m[1],m[2]); hy,hz=y-mm[1],z-mm[2]
        la=math.hypot(a[1],a[2]); lb=math.hypot(b[1],b[2]); d=math.hypot(hy,hz); mx=(la+lb)*.992
        if d>mx: k=mx/d; hy*=k;hz*=k;d=mx
        d=max(d,abs(la-lb)+.012); base=math.atan2(hz,-hy); ca=math.acos(max(-1,min(1,(la*la+d*d-lb*lb)/(2*la*d)))); sg=-1 if vorn else 1 # Knie nach vorn, Ellenbogen nach hinten
        u=base+sg*ca; ky,kz=-la*C(u),la*S(u); v=math.atan2(hz-kz,-(hy-ky)); u0=math.atan2(a[2],-a[1]); v0=math.atan2(b[2],-b[1]); ru=-(u-u0); rv=-(v-v0)
        s.R[N[0]]=rz(w)@rx(ru); s.R[N[1]]=rx(rv-ru); s.R[N[2]]=rx(f-rv); s.R[N[3]]=rx(zeh-pit-f)
Z0={('h','L'):V(.080,.045,-.298),('h','R'):V(-.080,.045,-.298),('v','L'):V(.083,.045,.207),('v','R'):V(-.083,.045,.207)}
def stehen(p,hoch=0,dz=0,z=None):
    for (k,s),q in Z0.items(): o=(z or {}).get((k,s),V(0,0,0)); p.bein(k=='v',s,q+V(0,0,dz)+o[:3],o[3] if len(o)>3 else 0,o[4] if len(o)>4 else 0,o[5] if len(o)>5 else 0)
def schritt(f,duty,L,h): # f 0..1 -> Ort, Hoehe, in der Luft?
    if f<duty: return L*(.5-f/duty),0,0,f/duty
    t=(f-duty)/(1-duty); e=t-S(2*PI*t)/(2*PI)*.55; return L*(-.5+e),h*S(PI*t)**1.0*(1-.25*t),S(PI*t),t
def gang(mk,T,v,duty,ph,lift,wipp,biege,kopf,fl,mitte=(0,0)):
    L=v*T*duty
    def f(t):
        p=mk(); u=t/T; w=2*PI*u; p.off=V(0,wipp[0]+wipp[1]*C(w*wipp[2]+wipp[3]),0); g=biege
        p.dreh('huefte',g*S(w+fl)+wipp[4],.05*S(w)*(g<.05),.035*S(w)*(g<.05)); p.dreh('lende',-g*1.2*S(w+fl)); p.dreh('brust',-g*.7*S(w+fl)-wipp[4]*.6,-.045*S(w)*(g<.05)); p.dreh('hals',kopf[0]+g*.6*S(w+fl+.4)+kopf[1]*C(w*2+1)); p.dreh('kopf',kopf[2]-g*.25*S(w+fl)-kopf[1]*C(w*2+1))
        for (k,s),q in Z0.items():
            x,y,a,ft=schritt((u+ph[k+s])%1,duty,L,lift[0 if k=='h' else 1]); lu=x/L*2
            if a: phi=(.95 if k=='h' else 1.25)*a*(1-.35*ft); ze=phi*.9+(.5*(1-ft)-.15*ft)*a
            else: r=sm(.62,1,ft); phi=-.18*lu+.55*r*(1 if k=='h' else .8); ze=.35*r
            p.bein(k=='v',s,q+V(0,y+(.018*sm(.7,1,ft) if not a else .018*(1-ft)),x+mitte[0 if k=='h' else 1]),phi,ze,(-.26*lu if k=='v' else 0))
        for i in range(1,5): p.dreh('schwanz%d'%i,-.05*S(w*wipp[2]-i*.5)-(fl!=0)*.16,.07*S(w-i*.6))
        return p
    return f
def sitz(mk,t,T,pf=0):
    p=mk(); b=S(2*PI*t/T); p.off=V(0,-.345,-.020); p.dreh('huefte',-.86); p.dreh('lende',.06+.012*b); p.dreh('brust',.10-.012*b); p.dreh('hals',.22); p.dreh('kopf',.44)
    for s in'LR': k=1 if s=='L' else -1; p.bein(False,s,V(.112*k,.040,-.120),-1.36,-.05,0,.16)
    for s in'LR':
        k=1 if s=='L' else -1; z=V(.070*k,.045,.150); phi=0;ze=0;sch=.30
        if pf and s=='R': z=z+V(.01,.215,.155)*pf; phi=-.5*pf; ze=.1*pf; sch=.30-.25*pf
        p.bein(True,s,z,phi,ze,sch)
    p.dreh('schwanz1',-.62); p.dreh('schwanz2',-.30); p.dreh('schwanz3',-.1); p.dreh('schwanz4',.1); return p
def lieg(mk,t,T,schlaf=0):
    p=mk(); b=S(2*PI*t/T); p.off=V(0,-.318,-.03); p.dreh('huefte',-.05,0,.34*schlaf); p.dreh('lende',.02+.014*b,.24*schlaf,-.10*schlaf); p.dreh('brust',-.014*b+.02+.16*schlaf,.22*schlaf,-.14*schlaf)
    p.dreh('hals',.02+1.24*schlaf,.42*schlaf,-.05*schlaf); p.dreh('kopf',.10-1.06*schlaf,.30*schlaf,.12*schlaf)
    for s in'LR': k=1 if s=='L' else -1; p.bein(False,s,V((.125+(.02 if s=='R' else 0)*schlaf)*k,.036,-.175+.02*schlaf),-1.42,0,0,.30)
    for s in'LR': k=1 if s=='L' else -1; x=.085*k+.10*schlaf*(1 if s=='L' else .9); p.bein(True,s,V(x,.032,.405-.10*schlaf-(.05*schlaf if s=='L' else 0)),-1.38,-.05,.42)
    p.dreh('schwanz1',-.95,.25+.5*schlaf); p.dreh('schwanz2',-.45,.30+.35*schlaf); p.dreh('schwanz3',-.45,.25+.3*schlaf); p.dreh('schwanz4',-.25,.2+.2*schlaf)
    if schlaf:
        for s in'LR': p.dreh('lid'+s,1.15); p.dreh('ohr1'+s,-.25,0,(-.25 if s=='L' else .25))
    return p
def bauen(ARM,BN,J,PA,ID):
    mk=lambda:Pose(J,PA,BN); A={}
    def st(t): p=mk(); b=S(2*PI*t/2.4); p.off=V(.004*S(2*PI*t/4.8),-.004+.0018*b,0); p.dreh('lende',.010*b); p.dreh('brust',-.010*b); p.dreh('hals',.02+.012*S(2*PI*t/4.8)); p.dreh('kopf',-.02); stehen(p); return p
    A['stehen']=(4.8,st,1)
    A['laufen']=(.68,gang(mk,.68,.95,.62,{'hL':0,'vL':.25,'hR':.5,'vR':.75},(.055,.065),(-.014,.006,2,0,0),.0,(.10,.03,-.06),0),1)
    A['traben']=(.46,gang(mk,.46,2.4,.40,{'hL':0,'vR':.02,'hR':.5,'vL':.52},(.085,.10),(-.016,.013,2,1.9,0),.0,(.02,.02,-.02),0),1)
    A['rennen']=(.40,gang(mk,.40,7.0,.175,{'hL':.0,'hR':.09,'vL':.47,'vR':.57},(.12,.13),(-.022,.028,1,2.3,0),.27,(.30,.03,-.28),-.9,(-.01,.02)),1)
    A['sitzen']=(3.2,lambda t:sitz(mk,t,3.2),1); A['pfote']=(1.0,lambda t:sitz(mk,0,3.2,sm(0,.35,t)*(1-sm(.7,1,t))*(1+.06*S(t*22))),0)
    A['liegen']=(3.4,lambda t:lieg(mk,t,3.4),1); A['schlafen']=(4.6,lambda t:lieg(mk,t,4.6,1),1)
    def sp(t): # Sprung: ducken, strecken, landen
        p=mk(); d=float(key(t,[(0,0),(.12,-.085),(.22,.02),(.52,.0),(.62,-.075),(.8,0)])); n=float(key(t,[(0,0),(.12,-.08),(.24,-.50),(.42,-.05),(.56,.34),(.66,.10),(.8,0)])); b=float(key(t,[(0,0),(.12,.22),(.24,-.16),(.40,.12),(.54,-.10),(.64,.16),(.8,0)])); p.off=V(0,d,0); p.dreh('huefte',n+b*.6); p.dreh('lende',-b*.8); p.dreh('brust',-b*.5); p.dreh('hals',-n*.5+.1*abs(b)); p.dreh('kopf',-n*.35)
        luft=sm(.15,.24,t)*(1-sm(.52,.60,t)); o={}
        for s in'LR':
            k=.02 if s=='L' else -.02; hy,hz,hp,hzh=key(t,[(0,(0,0,0,0)),(.13,(0,0,.0,.0)),(.24,(-.015,-.16,.75,1.1)),(.40,(.12,-.05,1.0,1.1)),(.54,(.03,.14,.1,.1)),(.64,(0,.05,0,0)),(.8,(0,0,0,0))]); vy,vz,vp,vzh=key(t,[(0,(0,0,0,0)),(.10,(0,0,0,0)),(.22,(.24,.06,1.5,1.4)),(.38,(.20,.10,1.1,1.0)),(.50,(.0,.16,-.25,-.1)),(.60,(0,.06,0,0)),(.8,(0,0,0,0))]); o[('h',s)]=V(0,hy,hz+k*luft,hp,hzh,0); o[('v',s)]=V(0,vy,vz+k*luft,vp,vzh,-.3*luft)
        for (k,s),q in Z0.items(): w=o[(k,s)]; Rh,Oh=p.welt('huefte' if k=='h' else 'brust'); z0=q+w[:3]; p.bein(k=='v',s,z0,w[3],w[4],w[5])
        for i in range(1,5): p.dreh('schwanz%d'%i,-.15*luft)
        return p
    A['springen']=(.8,sp,0)
    def sw(t):
        p=mk(); w=2*PI*t/.7; p.off=V(0,.006*S(w*2),0); p.dreh('huefte',-.20,.05*S(w)); p.dreh('lende',-.03,.04*S(w)); p.dreh('brust',.02,-.06*S(w)); p.dreh('hals',-.10); p.dreh('kopf',.26)
        for (k,s),q in Z0.items():
            a=w+({'hL':0,'vR':.3,'hR':PI,'vL':PI+.3}[k+s]); p.bein(k=='v',s,q+V(0,(.14 if k=='v' else .09)+.075*S(a),(.03 if k=='v' else -.06)+.13*C(a)),.55-.6*S(a+.6),.9-.5*S(a+.6),-.2*C(a) if k=='v' else 0)
        p.dreh('schwanz1',-.95,.22*S(w)); p.dreh('schwanz2',-.35,.2*S(w-.6)); p.dreh('schwanz3',-.15,.2*S(w-1.2)); return p
    A['schwimmen']=(.7,sw,1)
    def sc(t): # Schuettelwelle von vorn nach hinten
        p=mk(); e=sm(0,.15,t)*(1-sm(1.05,1.4,t)); r=lambda d:S(2*PI*(t*5.6-d)); E=lambda d:sm(d,d+.2,t)*(1-sm(1.0+d*.6,1.25+d*.5,t)); p.off=V(0,-.03*e,0); p.dreh('huefte',0,0,.16*r(.42)*E(.28)); p.dreh('lende',0,0,.20*r(.30)*E(.2)); p.dreh('brust',0,0,.26*r(.18)*E(.1)); p.dreh('hals',.25*e,.05*r(.1)*e,.30*r(.10)*E(.04)); p.dreh('kopf',-.1*e,0,.42*r(0)*E(0)); stehen(p)
        for s in'LR': p.dreh('ohr1'+s,0,0,.9*r(.12)*E(0)); p.dreh('ohr2'+s,0,0,.6*r(.2)*E(0)); p.dreh('lid'+s,.95*e)
        for i in range(1,5): p.dreh('schwanz%d'%i,0,.22*r(.5+i*.08)*E(.36))
        return p
    A['schuetteln']=(1.4,sc,0)
    def fr(t): p=mk(); k=S(2*PI*t/.5); p.off=V(0,-.05,.0); p.dreh('huefte',.16); p.dreh('lende',.10); p.dreh('brust',.16); p.dreh('hals',1.12+.03*k); p.dreh('kopf',-.30+.05*k); p.dreh('kiefer',.16+.14*k); stehen(p,z={('v','L'):V(0,0,.05),('v','R'):V(0,0,-.02)}); return p
    A['fressen']=(.5,fr,1)
    # Zusaetze: werden im Spiel auf jede andere Bewegung gelegt
    def we(t):
        p=mk(); w=2*PI*t/.42; p.dreh('huefte',0,.045*S(w+.5)); p.dreh('lende',0,-.04*S(w+.5)); p.dreh('schwanz1',.05,.50*S(w)); p.dreh('schwanz2',0,.34*S(w-.5)); p.dreh('schwanz3',0,.30*S(w-1)); p.dreh('schwanz4',0,.26*S(w-1.5)); return p
    A['+wedeln']=(.42,we,1)
    def be(t): a=float(key(t,[(0,0),(.05,-.25),(.11,1),(.20,.55),(.34,0)])); p=mk(); p.dreh('brust',-.03*a); p.dreh('hals',-.14*a); p.dreh('kopf',-.16*a); p.dreh('kiefer',.55*max(0,a)); [p.dreh('ohr1'+s,-.22*a) for s in'LR']; return p
    A['+bellen']=(.34,be,0)
    def kn(t): w=2*PI*t/.5; p=mk(); p.dreh('hals',.30); p.dreh('kopf',-.16+.010*S(w*5)); p.dreh('kiefer',.13+.022*S(w*4)); [(p.dreh('ohr1'+s,-.55),p.dreh('lid'+s,.28)) for s in'LR']; p.dreh('schwanz1',.28); p.dreh('schwanz2',.1,.03*S(w*2)); return p
    A['+knurren']=(.5,kn,1)
    def he(t): w=2*PI*t/.30; k=.5+.5*S(w); p=mk(); p.dreh('kiefer',.27+.085*k); p.dreh('kopf',-.02-.012*k); p.dreh('brust',.006*k); p.T['zunge1']=V(0,.004,.020+.005*k); p.dreh('zunge1',.02); p.dreh('zunge2',.42+.10*k); return p
    A['+hecheln']=(.30,he,1)
    def sn(t): w=2*PI*t/.8; p=mk(); p.dreh('brust',.10); p.dreh('hals',.86+.03*S(w),.12*S(w*.5*2)); p.dreh('kopf',-.16+.04*S(w*2)); return p
    A['+schnueffeln']=(.8,sn,1)
    def ge(t): w=2*PI*t/1.6; p=mk(); p.dreh('hals',-.08,0,.05*S(w)); p.dreh('kopf',-.14,.06*S(w),.16+.05*S(w)); [(p.dreh('lid'+s,.72),p.dreh('ohr1'+s,-.42,0,(-.3 if s=='L' else .3))) for s in'LR']; return p
    A['+geniessen']=(1.6,ge,1)
    ARM.animation_data_create(); ARM.rotation_mode='QUATERNION'
    for pb in ARM.pose.bones: pb.rotation_mode='QUATERNION'
    Bz={n:np.array(ARM.data.bones[n].matrix_local.to_3x3()) for n in J}; Kx=np.array([[1,0,0],[0,0,-1],[0,1,0]],float) # y oben -> z oben
    for name,(T,fn,loop) in A.items():
        ac=bpy.data.actions.new(name); ac.use_fake_user=True; ARM.animation_data.action=ac; N=max(8,int(round(T*(30 if T<1.5 else 10)))); D={n:[] for n in J}; P={n:[] for n in J}
        for i in range(N+1):
            p=fn((i%N if loop else i)/N*T)
            for n in J: R=Kx@p.R.get(n,np.eye(3))@Kx.T; q=Matrix((Bz[n].T@R@Bz[n]).tolist()).to_quaternion(); D[n].append(q); P[n].append(Bz[n].T@Kx@(p.off if PA[n] is None else np.array(p.T.get(n,0))*np.ones(3)))
        for n in J:
            pb=ARM.pose.bones[n]; L=D[n]
            for a,b in zip(L,L[1:]):
                if a.dot(b)<0: b.negate()
            if any(abs(abs(q.w)-1)>1e-6 for q in L):
                for i,q in enumerate(L): pb.rotation_quaternion=q; pb.keyframe_insert('rotation_quaternion',frame=i/N*T*30)
            if np.abs(np.array(P[n])).max()>1e-5:
                for i,q in enumerate(P[n]): pb.location=q; pb.keyframe_insert('location',frame=i/N*T*30)
            pb.rotation_quaternion=(1,0,0,0); pb.location=(0,0,0)
        try:
            for fc in ac.layers[0].strips[0].channelbags[0].fcurves:
                for k in fc.keyframe_points: k.interpolation='LINEAR'
        except Exception as e: print('fc',e)
    ARM.animation_data.action=None; print('Bewegungen',list(A))
