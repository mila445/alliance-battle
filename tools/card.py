# Открытка подарка из картинки Куна: убираем надписи и коробку с фона (они живые), коробку делим на крышку и дно.
# python3 tools/card.py <открытка.png> <коробка.png>
import sys,cv2,numpy as np
from PIL import Image,ImageDraw,ImageFilter
P=Image.open(sys.argv[1]).convert('RGB');a=np.array(P).astype(np.float32);H,W=a.shape[:2]
rng=np.random.default_rng(4)
def rows(x0,y0,x1,y1,l,r,grain=2.2):
    # каждая строка прокрашивается от образца слева к образцу справа
    A=np.median(a[y0:y1,l[0]:l[1]],1);B=np.median(a[y0:y1,r[0]:r[1]],1);A=cv2.GaussianBlur(A[None],(1,1),0)[0] if 0 else A
    t=np.linspace(0,1,x1-x0)[None,:,None];f=A[:,None]*(1-t)+B[:,None]*t;f=cv2.blur(f.astype(np.float32),(1,7));f+=rng.normal(0,grain,(y1-y0,x1-x0,1))
    m=np.ones((y1-y0,x1-x0),np.float32);m[:4]=0;m[-4:]=0;m[:,:4]=0;m[:,-4:]=0;m=cv2.GaussianBlur(m,(0,0),3)[...,None];a[y0:y1,x0:x1]=a[y0:y1,x0:x1]*(1-m)+f*m
rows(292,86,796,136,(284,292),(797,804));rows(300,912,796,976,(278,296),(800,816))
for x0,x1 in ((108,294),(340,526),(570,756),(800,990)):rows(x0+12,1024,x1-12,1142,(x0+4,x0+12),(x1-12,x1-4))
rows(262,1232,838,1312,(236,256),(842,858),1.2)
im=Image.fromarray(a.clip(0,255).astype(np.uint8))
# Плашка заголовка: своя, под живую надпись.
S=3;pl=Image.new('RGBA',(W*S,H*S));d=ImageDraw.Draw(pl);poly=[(74,206),(120,166),(1000,166),(1032,190),(1006,290),(966,302),(470,312),(120,308),(82,286)]
d.polygon([(x*S,y*S) for x,y in poly],fill=(150,12,18,255));pl=pl.resize((W,H),Image.LANCZOS);m=np.array(pl)[...,3].astype(np.float32)/255
yy,xx=np.mgrid[0:H,0:W].astype(np.float32);v=((yy-166)/146).clip(0,1);col=np.stack([118+70*np.sin(v*np.pi)+0*v,8+10*np.sin(v*np.pi),12+12*np.sin(v*np.pi)],-1)
b=np.array(im).astype(np.float32);edge=cv2.GaussianBlur(m,(0,0),9);b+=(edge*(1-m))[...,None]*np.array([190,40,20]);b=b*(1-m[...,None])+col*m[...,None]
rim=(cv2.dilate(m,np.ones((5,5)))-cv2.erode(m,np.ones((5,5)))).clip(0,1)[...,None];b=b*(1-rim*.85)+np.array([255,96,52])*rim*.85
# Коробку закрываем ночным небом, сиянием и снегом: поверх встанет живая.
box=np.zeros((H,W),np.uint8);cv2.fillPoly(box,[np.array([(250,468),(330,430),(352,330),(440,305),(645,305),(735,345),(730,425),(838,462),(832,575),(818,660),(812,770),(570,905),(392,868),(268,700),(250,580)])],255)
box=cv2.dilate(box,np.ones((25,25)));soft=cv2.GaussianBlur(box.astype(np.float32)/255,(0,0),9)[...,None]
# Фон под коробкой дорастает от краёв, поверх — тёплое сияние; лучи рисует игра.
q=8;little=cv2.resize(b.clip(0,255).astype(np.uint8),(W//q,H//q),interpolation=cv2.INTER_AREA);hole=(cv2.resize(cv2.dilate(box,np.ones((9,9))),(W//q,H//q),interpolation=cv2.INTER_AREA)>8).astype(np.uint8)
fill=cv2.inpaint(little,hole,9,cv2.INPAINT_NS).astype(np.float32);sm=cv2.GaussianBlur(fill,(0,0),7);h2=cv2.GaussianBlur(hole.astype(np.float32),(0,0),2)[...,None];fill=fill*(1-h2)+sm*h2
fill=cv2.resize(fill,(W,H),interpolation=cv2.INTER_CUBIC);top=np.array([24,40,84],np.float32);s=(1/(1+np.exp(-((yy-770-12*np.sin(xx/41))/16).clip(-40,40))))[...,None];snow=np.array([176,176,196],np.float32)
fill=fill*.35+(top*(1-s)+snow*s)*.65+rng.normal(0,2.5,(H,W,1));b=b*(1-soft)+fill*soft
glow=np.exp(-(np.hypot((xx-545)/1.1,yy-600)/250)**2)[...,None]*np.array([215,140,48]);b=255-(255-b.clip(0,255))*(255-glow*(soft*.9+.1))/255
Image.fromarray(b.clip(0,255).astype(np.uint8)).resize((880,round(H*880/W)),Image.LANCZOS).save('img/winter/card.webp',quality=82,method=6)
# Коробка: линия под крышкой.
G=Image.open(sys.argv[2]).convert('RGBA');k=G.width/620;g=np.array(G);h,w=g.shape[:2]
line=lambda pts:np.array([(x*k,y*k) for x,y in pts],np.int32)
top=np.zeros((h,w),np.uint8);cv2.fillPoly(top,[line([(-5,-5),(625,-5),(625,262),(612,264),(331,401),(8,270),(-5,268)])],255)
lid=g.copy();lid[...,3]=np.minimum(g[...,3],cv2.GaussianBlur(top,(0,0),.8))
body=g.copy();body[...,3]=np.minimum(g[...,3],255-cv2.GaussianBlur(top,(0,0),.8))
# Нутро: тёмная картонка с золотым светом.
n=np.zeros((h,w),np.uint8);cv2.fillPoly(n,[line([(17,276),(310,176),(604,274),(331,400)])],255);n=cv2.GaussianBlur(n,(0,0),1).astype(np.float32)/255
Y,X=np.mgrid[0:h,0:w].astype(np.float32);q=np.exp(-((X/k-318)/190)**2-((Y/k-300)/75)**2)[...,None];inner=np.array([88,10,14])*(1-q)+np.array([255,214,110])*q
A=np.maximum(n,body[...,3]/255.);rgb=body[...,:3]*(body[...,3:4]/255.)+inner*(1-body[...,3:4]/255.)
box2=np.dstack([rgb,A*255]).clip(0,255).astype(np.uint8)
for name,x in (('gift-lid',lid),('gift-box',box2)):Image.fromarray(x).resize((560,round(h*560/w)),Image.LANCZOS).save('img/winter/'+name+'.webp',quality=86,method=6)
