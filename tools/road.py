# Брусчатка зимней дорожки: камни, снег в швах, края тают в снегу. python3 tools/road.py
import numpy as np
from PIL import Image
N=512;r=np.random.default_rng(12);G=8;v,u=np.mgrid[0:N,0:N]/N
def noise(n,seed):
    q=np.random.default_rng(seed).random((n,n+1));y=v*n;x=u*n;i=y.astype(int)%n;j=x.astype(int);f=y%1;g=x%1;f=f*f*(3-2*f);g=g*g*(3-2*g);k=(i+1)%n
    return (q[i,j]*(1-g)+q[i,np.minimum(j+1,n)]*g)*(1-f)+(q[k,j]*(1-g)+q[k,np.minimum(j+1,n)]*g)*f
P=[];
for a in range(-1,G+1):
    for b in range(G):P.append((a,b,*(r.random(2)*.44+.28),r.random(),r.random()))
d1=np.full((N,N),9.);d2=d1.copy();idx=np.zeros((N,N),int)
for n,(a,b,x,y,_,_) in enumerate(P):
    dx=u*G-(a+x+.5*(b%2)-.25);dy=(v*G-(b+y)+G/2)%G-G/2;d=np.hypot(dx,dy*1.08);new=d<d1;d2=np.where(new,d1,np.minimum(d2,d));idx=np.where(new,n,idx);d1=np.where(new,d,d1)
gap=d2-d1;stone=np.clip((gap-.07)/.17,0,1);stone=stone*stone*(3-2*stone);dome=np.clip(gap/.8,0,1)**.45
tone=np.array([p[4] for p in P])[idx];warm=np.array([p[5] for p in P])[idx]
cold=np.array([158,172,192.]);w=np.array([188,176,164.]);c=(cold*(1-warm[...,None]*.75)+w*warm[...,None]*.75)*(.84+.3*tone[...,None])
gy,gx=np.gradient(dome);c=c*(.8+.24*dome[...,None])*(1+np.clip((-gx-gy)*9,-.16,.22)[...,None])*(.93+.14*noise(64,3)[...,None])
frost=np.clip((noise(6,5)*.6+noise(22,7)*.4-.5)*4.2,0,1)*.9;snow=np.array([238,245,253.])
k=np.clip(1-stone+frost*(.35+.65*(1-dome)),0,1)[...,None];c=c*(1-k)+snow*k
edge=np.minimum(u,1-u)*G;al=np.clip((edge-.28-.75*noise(9,11)-.35*noise(26,13)+.35)/.42,0,1)
Image.fromarray(np.dstack([c.clip(0,255),al*255]).astype(np.uint8)).save('img/winter/road.webp',quality=82,method=6)
