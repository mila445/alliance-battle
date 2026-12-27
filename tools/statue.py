# Готовит models/grach.bin для js/statue.js из 3D-модели (GLB из TRELLIS.2 Turbo, лицензия MIT).
# python3 tools/statue.py модель.glb models/grach.bin   (нужны numpy scipy pillow trimesh embreex fast-simplification)
# Сырая модель 284 тыс. треугольников -> около 17 тыс., свои снежинки, постамент, жетон, тени в складках.
import sys,json,struct,io,numpy as np,trimesh,fast_simplification as fs
from PIL import Image
from scipy.spatial import cKDTree
SRC,DST=sys.argv[1:3];rng=np.random.default_rng(5);tau=2*np.pi
b=open(SRC,'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);B=b[28+n:]
bv=lambda i:B[j['bufferViews'][i].get('byteOffset',0):][:j['bufferViews'][i]['byteLength']]
F0=np.frombuffer(bv(0),np.uint32).reshape(-1,3).astype(int);P0=np.frombuffer(bv(1),np.float32).reshape(-1,3);UV=np.frombuffer(bv(4),np.float32).reshape(-1,2)
tex=np.array(Image.open(io.BytesIO(bv(2))).convert('RGB')).astype(float);h,w=tex.shape[:2]
col=tex[np.clip((UV[:,1]*h).astype(int),0,h-1),np.clip((UV[:,0]*w).astype(int),0,w-1)]
m=trimesh.Trimesh(P0,F0,process=False);m.merge_vertices(merge_tex=True,merge_norm=True)
parts=[c for c in m.split(only_watertight=False) if len(c.faces)>1000];m=trimesh.util.concatenate(parts)
C=col[cKDTree(P0).query(m.vertices)[1]];V=np.array(m.vertices)
icy=((C.max(1)-C.min(1))/(C.max(1)+1)<.45)&(V[:,0]<-.2)&(V[:,1]>.05)
glove=icy[m.faces].sum(1)>1
# Модель нарисовала на перчатке шестой палец: прячем крайний, сжимая его к ладони.
W=V-[-.28497,.18999,.13602];X,Z=W[:,0]*3534+310,W[:,2]*3534+310
line=np.interp(Z,[385,490,560],[374,318,306]);root=np.array([.028,-.024,.034]);ax=np.array([.006,.03,.066])-root;ax/=np.linalg.norm(ax)
far=(W-root)@ax;pick=icy&(X>line)&(Z>385)&(far>0)&(X<440);V[pick]-=np.outer(far[pick]*.9,ax)
# Борода: лёгкий выступ с чётким краем, на модели она почти стёрлась.
hd=V-[.03,.33,.02];side=np.abs(hd[:,0]);face=(np.hypot(hd[:,0],hd[:,2]*.95)<.1)&(V[:,1]>.27)&(V[:,1]<.36)&(V[:,2]>.0)
edge=np.interp(side,[0,.026,.034,.05,.07],[-.014,-.012,.0,.008,.018])
beard=face&((hd[:,1]<edge)|((side<.032)&(hd[:,1]>.0045)&(hd[:,1]<.0145-side*.25)&(V[:,2]>.07)))
q=np.c_[hd[:,0],np.minimum(hd[:,1]+.03,0),hd[:,2]];q/=np.linalg.norm(q,axis=1)[:,None]+1e-9;V[beard]+=q[beard]*.0075
m.vertices=V
# ---------- упрощение: золото и перчатка отдельно ----------
def cut(faces,count):
    s=m.submesh([faces],append=True,repair=False);v,f=fs.simplify(np.array(s.vertices,np.float32),np.array(s.faces),target_count=count,agg=3)
    return np.array(v,float),np.array(f)
FIG,UP=7.3,1.6;low=V[:,1].min();put=lambda v:np.c_[v[:,0]*FIG,(v[:,1]-low)*FIG+UP-.01,v[:,2]*FIG]
gv,gf=cut(~glove,13500);dv,df=cut(glove,520)
GOLD=(1,.985,.95);DARK=(.035,.06,.42)
def creased(v,f,limit):
    t=v[f];fn=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);ar=np.linalg.norm(fn,axis=1);ok=ar>1e-9;f,t,fn,ar=f[ok],t[ok],fn[ok],ar[ok];u=fn/ar[:,None]
    at=[[] for _ in v]
    for i,q in enumerate(f):
        for k in q:at[k].append(i)
    N=np.zeros((len(f),3,3));c=np.cos(np.radians(limit))
    for i,q in enumerate(f):
        for e,k in enumerate(q):
            a=np.array(at[k]);g=a[u[a]@u[i]>c];s=fn[g].sum(0);N[i,e]=s/np.linalg.norm(s)
    return t,N
class Part:
    def __init__(s):s.t=[];s.n=[];s.c=[]
    def add(s,t,n=None,c=GOLD,a=0.):
        t=np.asarray(t,float).reshape(-1,3,3)
        if n is None:
            u=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);l=np.linalg.norm(u,axis=1);k=l>1e-9;t,u=t[k],u[k]/l[k][:,None];n=np.repeat(u[:,None],3,1)
        s.t.append(t);s.n.append(n);c=np.broadcast_to(np.r_[c,a],(len(t),3,4)) if np.ndim(c)==1 else c;s.c.append(np.array(c))
    def done(s):return np.concatenate(s.t),np.concatenate(s.n),np.concatenate(s.c)
gold,ice,tag=Part(),Part(),Part()
gold.add(*creased(put(gv),gf,42))
t=put(dv)[df];ice.add(t,None,np.concatenate([np.repeat(np.repeat(rng.uniform(.8,1.12,(len(t),1,1)),3,1),3,2),np.zeros((len(t),3,1))],2)[:len(t)])
# ---------- простые тела ----------
def skin(P,rings,c=GOLD,a=0.,caps=3,M=None):
    R=[np.asarray(r,float) for r in rings];n=len(R[0]);T=[]
    for A,D in zip(R,R[1:]):
        for i in range(n):
            k=(i+1)%n;T+=[[A[i],A[k],D[k]],[A[i],D[k],D[i]]]
    if caps&1:T+=[[R[0].mean(0),R[0][(i+1)%n],R[0][i]] for i in range(n)]
    if caps&2:T+=[[R[-1].mean(0),R[-1][i],R[-1][(i+1)%n]] for i in range(n)]
    T=np.array(T)
    if M is not None:T=T@M[:3,:3].T+M[:3,3]
    P.add(T,None,c,a)
def box(P,cx,cy,w,h,z0,z1,rot,M,c=GOLD):
    q=np.array([[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]])+[cx,cy];r=np.array([[np.cos(rot),-np.sin(rot)],[np.sin(rot),np.cos(rot)]]);q=q@r.T
    e=(q-q.mean(0))*.72+q.mean(0);skin(P,[np.c_[q,np.full(4,z0)],np.c_[q,np.full(4,(z0+z1)/2)],np.c_[e,np.full(4,z1)]],c,caps=2,M=M)
def flake(P,r,z0,z1,M,c=(1.,.99,.96)):
    for i in range(6):
        a=i*tau/6;box(P,0,r*.5,r*.17,r,z0,z1,a,M,c)
        for s in(-1,1):
            for d,l in((.45,.36),(.74,.3)):
                o=np.array([s*np.sin(.95)*l*r/2,d*r+np.cos(.95)*l*r/2]);k=-s*.95
                R=np.array([[np.cos(a),-np.sin(a)],[np.sin(a),np.cos(a)]]);p=R@o;b2=a+k;Q=np.array([[np.cos(b2),np.sin(b2)],[-np.sin(b2),np.cos(b2)]])@p
                box(P,Q[0],Q[1],r*.13,l*r,z0,z1*.97,b2,M,c)
def frame(o,n,up=(0,1,0)):
    n=np.array(n,float);n/=np.linalg.norm(n);x=np.cross(up,n);x/=np.linalg.norm(x);M=np.eye(4);M[:3,0]=x;M[:3,1]=np.cross(n,x);M[:3,2]=n;M[:3,3]=o;return M
poly=lambda n,rx,ry,z,ph=.5:np.c_[np.cos((np.arange(n)+ph)/n*tau)*rx,np.sin((np.arange(n)+ph)/n*tau)*ry,np.full(n,z)]
# Кашу вместо снежинок закрывают ровные пластины с чёткими снежинками.
def emblem(c,rad,rx,ry,n,r,ph,ups=(0,1,0),want=None):
    d=np.linalg.norm(V-c,axis=1)<rad;N=np.array(m.vertex_normals)
    if want is not None:d&=N@np.array(want)>.55
    q=V[d];o=q.mean(0);u=np.linalg.svd(q-o,full_matrices=False)[2][2];u*=np.sign(u@N[d].mean(0));top=np.percentile((q-o)@u,93)
    o=put((o+u*top)[None])[0];M=frame(o,u,ups);print('emblem',c,u.round(2),d.sum(),round(top,4))
    skin(gold,[poly(n,rx,ry,-.16,ph),poly(n,rx,ry,.0,ph),poly(n,rx*.93,ry*.93,.045,ph)],tuple(np.array(GOLD)*.8),caps=2,M=M);flake(gold,r,.03,.13,M)
emblem(np.array([.0395,.13,.0957]),.034,.44,.38,4,.27,.5)
emblem(np.array([-.172,.196,-.036]),.045,.44,.36,8,.31,.5,want=(-.8,.3,.3))
emblem(np.array([.236,.196,-.03]),.045,.44,.36,8,.31,.5,want=(.8,.3,.3))
# Шрам на щеке, как на картинке.
fm=trimesh.Trimesh(V,m.faces,process=False)
def scar(a,b,wd):
    pts=[]
    for k in np.linspace(0,1,5):
        x,y=np.array(a)*(1-k)+np.array(b)*k;l=fm.ray.intersects_location([[x,y,1]],[[0,0,-1]],multiple_hits=False)[0]
        if len(l):pts.append(put(l)[0]+[0,0,.012])
    for p,q in zip(pts,pts[1:]):
        s=np.cross(q-p,[0,0,1]);s=s/np.linalg.norm(s)*wd;gold.add([[p-s,q+s,p+s],[p-s,q-s,q+s]] if np.cross(p+s-(p-s),q+s-(p-s))[2]<0 else [[p-s,p+s,q+s],[p-s,q+s,q-s]],None,(.3,.27,.22))

scar((-.018,.351),(-.002,.327),.016);scar((-.017,.335),(-.001,.342),.013)
# ---------- постамент ----------
def oct8(r,c,y):
    a=r-c;return np.array([[a,y,r],[r,y,a],[r,y,-a],[a,y,-r],[-a,y,-r],[-r,y,-a],[-r,y,a],[-a,y,r]])
def slab(L,c=GOLD,a=0.,caps=0):skin(gold,[oct8(*l) for l in L],c,a,caps)
slab([(2.45,.95,0),(2.45,.95,.3),(2.3,.9,.46),(2.16,.85,.46)]);slab([(2.16,.85,.46),(1.94,.76,1.08)],DARK)
slab([(1.94,.76,1.08),(1.99,.78,1.08),(1.99,.78,1.17),(1.94,.76,1.17)],(.2,.92,1.),1.)
slab([(1.94,.76,1.17),(2.1,.82,1.2),(2.1,.82,1.44),(1.98,.78,1.58),(1.82,.72,1.58),(1.8,.72,1.54)]);slab([(1.8,.72,1.54),(1.79,.71,1.535)],DARK,0.,2)
tilt=np.array([0,.22,.62])
for i in range(4):
    a=i*tau/4;c,sn=np.cos(a),np.sin(a);R=np.array([[c,0,sn],[0,1,0],[-sn,0,c]])
    M=frame(R@[0,.77,2.05],R@tilt);flake(gold,.36,-.02,.07,M)
# ---------- жетон (центр в нуле) ----------
def tagring(k,z):
    w,h,c=.44*k,.62*k,.16*k;return np.array([[w-c,-h,z],[w,-h+c,z],[w,h-c,z],[w-c,h,z],[-w+c,h,z],[-w,h-c,z],[-w,-h+c,z],[-w+c,-h,z]])
skin(tag,[tagring(.9,-.1),tagring(1,-.06),tagring(1,.06),tagring(.9,.1)],caps=0)
for f in(1,-1):
    Rm=np.diag([f,1,f,1.]).astype(float)
    skin(tag,[tagring(.9,.1),tagring(.8,.1),tagring(.78,.055),tagring(.77,.054)],tuple(np.array(GOLD)*.72),caps=2,M=Rm)
    st=np.array([[np.sin(i*tau/10)*(.3 if i%2==0 else .125),np.cos(i*tau/10)*(.3 if i%2==0 else .125)-.1] for i in range(10)])
    T=[]
    for i in range(10):
        p,q=st[i],st[(i+1)%10];T+=[[[0,-.1,.17],[*q,.06],[*p,.06]]]
    tag.add(np.array(T)@Rm[:3,:3].T,None,(1,1,1))
    skin(tag,[poly(8,.1,.1,.05)+[0,.4,0],poly(8,.1,.1,.09)+[0,.4,0],poly(8,.055,.055,.09)+[0,.4,0]],caps=0,M=Rm)
    skin(tag,[poly(8,.055,.055,.058)+[0,.4,0],poly(8,.05,.05,.059)+[0,.4,0]],DARK,caps=2,M=Rm)
# ---------- тени в складках ----------
G=[x.done() for x in(gold,ice,tag)]
hi=trimesh.Trimesh(put(V),m.faces,process=False)
extra=np.concatenate(gold.t[1:]);k=len(extra)
world=trimesh.util.concatenate([hi,trimesh.Trimesh(extra.reshape(-1,3),np.arange(k*3).reshape(-1,3),process=False)])
u=rng.normal(size=(72,3));u/=np.linalg.norm(u,axis=1)[:,None]
def shade(t,n):
    p,nn=t.reshape(-1,3),n.reshape(-1,3);key=np.round(np.c_[p*400,nn*30]).astype(np.int64);_,i,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);p,nn=p[i],nn[i];got=np.zeros(len(p));tot=np.zeros(len(p))
    for d in u:
        c=nn@d;dd=np.where(c[:,None]<0,-d,d);c=np.abs(c);far=world.ray.intersects_first(p+nn*.05,dd)<0
        # Открытое небо сверху важнее, чем снизу.
        w=c*(1+.5*dd[:,1]);got+=far*w;tot+=w
    return (got/tot)[inv.reshape(-1)].reshape(-1,3)
out=b''
for i,(t,n,c) in enumerate(G):
    if i<2:
        ao=shade(t,n);k=.16+.84*np.clip(ao*1.12,0,1)**1.25;k=k[...,None]*np.array([1,1,1]) if i else np.stack([k,k**1.12,k**1.45],-1)
        c=c.copy();c[...,:3]*=np.where(c[...,3:]>0,1,k)
    c=np.clip(c*(255/1.15),0,255).round();c[...,3]=np.where(c[...,3]>0,255,0)
    top=np.abs(t).max();q=np.c_[(t.reshape(-1,3)/top*32767).round(),np.zeros(t.size//3)].astype('<i2');nb=np.c_[(n.reshape(-1,3)*127).round(),np.zeros(t.size//3)].astype('i1');cb=c.reshape(-1,4).astype('u1')
    raw=np.c_[q.view('u1').reshape(-1,8),nb.view('u1').reshape(-1,4),cb];uq,inv=np.unique(raw,axis=0,return_inverse=True);inv=inv.reshape(-1)
    # Порядок вершин по треугольникам: видеочипу легче.
    first=np.unique(inv,return_index=True)[1];rank=np.argsort(np.argsort(first));uq2=np.empty_like(uq);uq2[rank]=uq;idx=rank[inv].astype('<u2')
    assert len(uq)<65536
    print(['золото','перчатка','жетон'][i],'вершин',len(uq),'треугольников',len(idx)//3)
    if len(idx)%2:idx=np.r_[idx,0]
    out+=struct.pack('<IIf',len(uq),len(inv),top)+uq2[:,:8].tobytes()+uq2[:,8:12].tobytes()+uq2[:,12:].tobytes()+idx.tobytes()
open(DST,'wb').write(out);print(len(out)//1024,'КБ');print('ладонь',put(V[icy].mean(0)[None])[0])
