# Разрезает картинку кнопки «Найти Санту» на пластину без надписи, шапку и значок подарка.
# python3 tools/santa-button.py картинка.png
import sys,numpy as np,cv2
from PIL import Image
S=1400;im=Image.open(sys.argv[1]).convert('RGBA');im=im.resize((S,round(S*im.height/im.width)),Image.LANCZOS);a=np.array(im).astype(np.float32);src=a.copy();H=a.shape[0]
yy,xx=np.mgrid[0:H,0:S].astype(np.float32)
SLOPE=-(585-440)/(300.-75) # полосы наклонены: x уменьшается с высотой
poly=np.array([[86,158],[172,90],[1230,90],[1322,158],[1322,302],[1257,362],[143,362],[86,306]]);inner=np.zeros((H,S),np.uint8);cv2.fillPoly(inner,[poly],1)
# Чистый рисунок полос: один ряд без надписи, повторённый вбок с шагом полосы.
Y0=332.;soft=cv2.GaussianBlur(src[...,:3],(0,0),1.6);row=np.median([cv2.remap(soft,(np.arange(S,dtype=np.float32)+(y-Y0)*SLOPE)[None],np.full((1,S),y,np.float32),cv2.INTER_LINEAR)[0] for y in (322,328,334,340,346,352,357)],0).astype(np.float32);X0,X1=430,1060
g=row[X0:X1].mean(1);g=g-g.mean();P=max(range(150,300),key=lambda k:np.corrcoef(g[:-k],g[k:])[0,1])
u=xx+(Y0-yy)*SLOPE;u=X0+np.mod(u-X0,2*P);field=cv2.remap(row[None].repeat(3,0),u,np.ones_like(u),cv2.INTER_LINEAR);print('шаг полосы',P)
field*=(1.12-.2*np.abs(yy-H/2)/140)[...,None]
def fill(mask):
    m=cv2.GaussianBlur((mask&(inner>0)).astype(np.float32),(0,0),5)[...,None];a[...,:3]=a[...,:3]*(1-m)+field*m
# Надпись.
fill((xx>395)&(xx<1262)&(yy>140)&(yy<306))
# Шапка: вырезаем по цвету (мех и бархат ярче и плотнее фона), края смягчаем.
box=(66,78,392,346);x0,y0,x1,y1=box;crop=src[y0:y1,x0:x1,:3].astype(np.uint8).copy();g=np.full(crop.shape[:2],cv2.GC_BGD,np.uint8)
form=np.array([[86,262],[104,238],[122,190],[150,130],[185,96],[225,90],[270,102],[310,132],[334,168],[372,186],[382,214],[368,244],[340,252],[322,246],[334,276],[334,316],[318,330],[200,328],[96,326],[80,300]])-[x0,y0]
cv2.fillPoly(g,[form],cv2.GC_PR_FGD);core=np.zeros_like(g);cv2.fillPoly(core,[form],1);g[cv2.erode(core,np.ones((17,17)))>0]=cv2.GC_FGD
cv2.grabCut(crop[...,::-1].copy(),g,None,np.zeros((1,65)),np.zeros((1,65)),6,cv2.GC_INIT_WITH_MASK);m=((g==1)|(g==3)).astype(np.uint8)
n,lab,st,_=cv2.connectedComponentsWithStats(m);m=(lab==1+st[1:,4].argmax()).astype(np.uint8);m[325-y0:]=0;m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((9,9)));al=cv2.GaussianBlur(m.astype(np.float32),(0,0),1.3)
Image.fromarray(np.dstack([crop,(al*255).astype(np.uint8)])).resize((200,round(200*(y1-y0)/(x1-x0))),Image.LANCZOS).save('img/winter/btn-hat.webp',quality=88)
# Значок подарка: круг.
cx,cy,r=1277.5,97,90.5;bx=slice(int(cx-r-3),int(cx+r+3));by=slice(int(cy-r-3),int(cy+r+3));d=np.hypot(xx-cx,yy-cy);b=src.copy();b[...,3]=np.clip(r-d+.5,0,1)*255
Image.fromarray(b[by,bx].astype(np.uint8)).resize((132,132),Image.LANCZOS).save('img/winter/btn-gift.webp',quality=88)
# Под шапкой и значком: продолжение полос и отражённый левый угол рамки.
flip=a[:,::-1].copy();sh=int(round(S-1-(18+1384)));flip=np.roll(flip,-sh,1);k=np.clip((r+9-d)/5,0,1)[...,None];a=a*(1-k)+flip*k
fill((xx<410)|(d<r+26))
out=Image.fromarray(np.clip(a,0,255).astype(np.uint8)).crop((14,28,1388,420));out.resize((640,round(640*392/1374)),Image.LANCZOS).save('img/winter/btn-plate.webp',quality=88)
