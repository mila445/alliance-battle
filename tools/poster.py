# Зимний экран загрузки из обычного: пустыня становится снегом, на кромках шапки снега, на логотипе гирлянда, на каске колпак.
import numpy as np,cv2,random
from PIL import Image
a=Image.new('RGB',(720,1167));a.paste(Image.open('img/loading-1.webp').convert('RGB'),(0,0));a.paste(Image.open('img/loading-2.webp').convert('RGB'),(0,583))
I=np.array(a).astype(np.float32);H,W=I.shape[:2];hsv=cv2.cvtColor(np.array(a),cv2.COLOR_RGB2HSV).astype(np.float32);h,s,v=hsv[...,0],hsv[...,1]/255,hsv[...,2]/255
yy,xx=np.mgrid[0:H,0:W].astype(np.float32);sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
warm=((h<37)|(h>172)).astype(np.float32)*np.maximum(sm(.38,.6,s),sm(.82,.95,v)*(yy>560)*(yy<830))*sm(.2,.42,v);logo=np.zeros((H,W),np.uint8);cv2.fillPoly(logo,[np.array([(30,60),(690,60),(705,350),(640,470),(520,535),(200,535),(90,490),(30,360)])],255)
keep=np.zeros((H,W),np.uint8)
for x,y,r in ((629,686,24),(163,942,30),(477,921,26)):cv2.circle(keep,(x,y),r,255,-1)
logo_=cv2.GaussianBlur((logo>0).astype(np.float32),(0,0),14);warm=cv2.GaussianBlur(warm,(0,0),1.2)*(1-logo_)*(keep==0)
L=(I@np.array([.35,.5,.15]))/255
# Небо: закат остаётся, но холоднее. Земля и скалы — снег с голубыми тенями.
ground=sm(610,760,yy+np.where(xx<220,(220-xx)*.0,0));rk=np.zeros((H,W),np.uint8);cv2.fillPoly(rk,[np.array([(0,672),(62,672),(84,694),(136,726),(172,760),(222,800),(222,850),(0,850)]),np.array([(660,700),(664,662),(692,652),(720,655),(720,850),(655,850)])],255);rock=np.clip(sm(735,800,yy)+cv2.GaussianBlur(rk.astype(np.float32)/255,(0,0),1.5),0,1)
snow=np.stack([118+165*L,146+150*L,196+92*L],-1);lum=L[...,None]*255;cold=(I*.45+lum*.55)*np.array([.93,.86,1.04])+np.array([14,6,34])
out=I*(1-warm[...,None])+(cold*(1-rock[...,None])+snow*rock[...,None])*warm[...,None]
rest=(1-warm)[...,None]*(1-logo_)[...,None]*(keep==0)[...,None];out=out*(1-rest*.5)+(out*np.array([.8,.92,1.08])+np.array([6,12,22]))*rest*.5
S=3;layer=np.zeros((H*S,W*S,4),np.uint8);random.seed(5)
def cap(pts,t,drop=1.):
    p=[np.array(q,float) for q in pts];line=[]
    for q,r in zip(p,p[1:]):
        n=max(2,int(np.linalg.norm(r-q)/3));line+=[q+(r-q)*i/n for i in range(n)]
    line.append(p[-1]);n=len(line);up=[];lo=[];ph=random.random()*9
    for i,q in enumerate(line):
        e=min(1,min(i,n-1-i)/max(1,min(n*.2,8)))**.5;up.append((q[0],q[1]-t*e*(.75+.25*np.sin(i*.33+ph))));lo.append((q[0],q[1]+drop*t*e*(.35+.4*max(0,np.sin(i*.55+ph*2))**2)))
    poly=np.array([(x*S,y*S) for x,y in up+lo[::-1]],np.int32);cv2.fillPoly(layer,[poly],(178,202,230,255),cv2.LINE_AA)
    poly=np.array([(x*S,y*S) for x,y in up+[(x,y-t*.42) for x,y in lo][::-1]],np.int32);cv2.fillPoly(layer,[poly],(250,253,255,255),cv2.LINE_AA)
for pts,t in [([(44,176),(222,192)],11),([(498,192),(678,176)],11),([(84,216),(214,226)],7),([(508,226),(630,216)],7),([(252,152),(360,104),(470,152)],13),([(76,276),(655,272)],10),([(172,372),(655,366)],9),
 ([(577,578),(675,578)],8),([(573,622),(678,622)],7),([(424,696),(541,696)],7),([(441,636),(462,614),(484,609),(508,616),(526,637)],9),([(312,715),(355,714)],6),([(348,742),(430,740)],7),([(216,797),(300,793)],7),([(428,795),(580,790)],8),([(580,757),(716,752)],9),([(247,770),(276,766)],5),
 ([(0,674),(62,672),(84,694),(136,726),(172,758)],9),([(664,662),(692,652),(720,656)],9),([(640,868),(676,840),(720,824)],10),
 ([(0,822),(30,806),(110,810),(148,846)],10),([(150,848),(212,866)],7),([(170,900),(232,908),(260,926)],8),([(196,612),(246,592),(300,596)],6),
 ([(551,884),(566,870),(640,872),(648,886)],10),([(540,1008),(662,1004)],8),([(446,930),(480,884),(516,868)],9),([(646,890),(690,934),(708,985)],9),([(0,1090),(40,1080),(96,1082),(160,1104)],14),([(206,1088),(238,1082),(262,1092)],8),
 ([(374,914),(404,914)],5),([(296,934),(318,934)],4)]:cap(pts,t)
# Колпак на каске.
def P(q):return np.array([(x*S,y*S) for x,y in q],np.int32)
def curve(q,n=16):
    out=[];q=[q[0]]+q+[q[-1]]
    for i in range(1,len(q)-2):
        p0,p1,p2,p3=map(lambda z:np.array(z,float),q[i-1:i+3])
        for t in np.linspace(0,1,n,endpoint=False):out.append(tuple(.5*(2*p1+(p2-p0)*t+(2*p0-5*p1+4*p2-p3)*t*t+(3*p1-p0-3*p2+p3)*t**3)))
    return out+[q[-1]]
cv2.fillPoly(layer,[P(curve([(520,812),(530,770),(562,738),(604,730),(642,752),(664,792),(668,822),(650,826),(634,792),(618,786),(606,816)]))],(196,24,32,255),cv2.LINE_AA)
cv2.fillPoly(layer,[P(curve([(604,740),(640,762),(658,800),(664,824),(650,826),(632,792),(606,772)]))],(140,12,20,255),cv2.LINE_AA)
for i in range(17):
    t=i/16;x=512+98*t;y=812+9*np.sin(t*3.1416)+4*t;cv2.circle(layer,(int(x*S),int(y*S)),int((10+1.6*np.sin(i*2.3))*S),(226,236,247,255),-1,cv2.LINE_AA);cv2.circle(layer,(int(x*S),int((y-3)*S)),int(8*S),(253,254,255,255),-1,cv2.LINE_AA)
cv2.circle(layer,(int(660*S),int(834*S)),14*S,(222,233,246,255),-1,cv2.LINE_AA);cv2.circle(layer,(int(657*S),int(830*S)),11*S,(255,255,255,255),-1,cv2.LINE_AA)
lay=cv2.resize(layer,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32);A=lay[...,3:]/255;sh=cv2.GaussianBlur(A,(0,0),3)[...,None];out=out*(1-sh*.25*(1-A));col=lay[...,:3]/np.maximum(A,.01);out=out*(1-A)+col.clip(0,255)*A
# Гирлянда под логотипом.
glow=np.zeros((H,W,3),np.float32);line=curve([(112,470),(180,492),(246,484),(300,516),(360,540),(420,516),(474,484),(540,492),(616,456)],24)
wire=np.zeros((H*2,W*2),np.uint8);cv2.polylines(wire,[np.array([(x*2,y*2) for x,y in line],np.int32)],False,255,5,cv2.LINE_AA);w=cv2.resize(wire,(W,H),interpolation=cv2.INTER_AREA)[...,None]/255;out=out*(1-w)+np.array([18,74,40])*w
cols=[(255,60,50),(255,190,40),(60,225,110),(70,160,255),(255,90,200)];acc=0;k=0
for q,r in zip(line,line[1:]):
    acc+=np.hypot(r[0]-q[0],r[1]-q[1])
    if acc>19:
        acc=0;c=np.array(cols[k%5],np.float32);k+=1;d=np.hypot(xx-r[0],yy-r[1]-5);b=np.clip(6.5-d,0,1)[...,None];out=out*(1-b)+c*b;hot=np.clip(3-np.hypot(xx-r[0]+1.5,yy-r[1]-3),0,1)[...,None];out=out*(1-hot)+255*hot;glow+=np.exp(-(d/13)**2)[...,None]*c*.6
out=255-(255-out.clip(0,255))*(255-glow.clip(0,255))/255
o=Image.fromarray(out.clip(0,255).astype(np.uint8));o.crop((0,0,720,585)).save('img/winter/loading-1.webp',quality=84,method=6);o.crop((0,583,720,1167)).save('img/winter/loading-2.webp',quality=84,method=6);o.save('/tmp/s.jpg',quality=90)
