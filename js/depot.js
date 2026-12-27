// Новые склады по картинкам Куна: основной (ангар с оранжевыми роборуками) и «Резервный склад» (броневой ангар со стеллажами, лифтом и краном).
// Всё живёт само: место каждой детали — чистая функция времени, поэтому база, окно здания и миниатюра показывают одну и ту же работу.
// Грузы нигде не появляются из воздуха и не исчезают: каждый круг начинается с того, чем кончился прошлый, а подмена идёт только за закрытыми воротами.
// Включает их сервер признаком state.depot (CONFIG.depot.open в domain/engine.mjs). Открыты всем 28.12.2026.
// Неподвижное склеено в две сетки (краска и свет), движущееся помечено moving: его место считает видеочип (js/base-batches.js).
import {THREE as T} from './core.js';
import {tr,lang} from './i18n.js';
import {dress} from './sector.js';
const {sin,cos,PI,abs,min,max,hypot,atan2,acos,floor}=Math,tau=2*PI;
const C={floor:0xa3978a,tile:0xaa9e91,tile2:0x9d9185,beige:0xb9ab99,beige2:0xa99b8a,olive:0x667048,olive2:0x737c52,roof:0x868b68,roof2:0x7d8261,dark:0x5d5f66,dark2:0x484a50,black:0x222428,
 grey:0x82848c,grey2:0x73757d,steel:0xb9bcc0,white:0xe6e7e8,yellow:0xf6b411,orange:0xff6d0e,orange2:0xe85c0a,wood:0xb8803f,card:0xc9a062,card2:0xb98f52,
 gOlive:0x5f7038,tan:0xc09c66,slate:0x565963,blue:0x2d4f86,red:0xa2403a};
const lamps=new Set(),G={amber:0xffc04a,warm:0xffe2a0,cyan:0x3fe6dc,glass:0x8fd2d4,teal:0x2fa9a6,pane:0x4fb9b8,red:0xff4a30};for(const c of Object.values(G))lamps.add(c);

// ---------- набор для сборки: грани с цветом в вершинах, низ стен чуть темнее, верхние грани светлее ----------
// Солнце на базе тёплое: нейтральным краскам добавлено синевы, чтобы серое осталось серым, а не бурым.
const tone=new Map(),rgb=c=>{if(!tone.has(c)){const k=new T.Color(c),dull=1-(max(k.r,k.g,k.b)-min(k.r,k.g,k.b))/(max(k.r,k.g,k.b)||1);if(!lamps.has(c)){k.r*=1.12+.1*dull;k.g*=1.14+.24*dull;k.b*=1.1+.62*dull}tone.set(c,k)}return tone.get(c)};
class Kit{
 constructor(){this.p=[];this.n=[];this.c=[];this.lp=[];this.ln=[];this.lc=[];this.m=null}
 at(x,y,z,ry=0,rx=0,rz=0){this.m=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),new T.Vector3(1,1,1));return this}
 home(){this.m=null;return this}
 // Выпуклая грань против часовой стрелки, если смотреть снаружи. low/high — затемнение нижних и верхних точек.
 face(c,pts,k=1,lit=false,low=1){
  const q=this.m?pts.map(p=>new T.Vector3(...p).applyMatrix4(this.m).toArray()):pts;
  let nx=0,ny=0,nz=0;for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length];nx+=(a[1]-b[1])*(a[2]+b[2]);ny+=(a[2]-b[2])*(a[0]+b[0]);nz+=(a[0]-b[0])*(a[1]+b[1])}
  const l=hypot(nx,ny,nz)||1,{r,g,b}=rgb(c),P=lit?this.lp:this.p,N=lit?this.ln:this.n,K=lit?this.lc:this.c;
  let y0=1e9,y1=-1e9;for(const v of q){y0=min(y0,v[1]);y1=max(y1,v[1])}
  for(let i=1;i<q.length-1;i++)for(const v of [q[0],q[i],q[i+1]]){const f=k*(low<1&&y1-y0>.01?low+(1-low)*(v[1]-y0)/(y1-y0):1);P.push(...v);N.push(nx/l,ny/l,nz/l);K.push(r*f,g*f,b*f)}
  return this;
 }
 // Коробка: y — низ. bev срезает углы и верхнюю кромку, кромка светлее: предмет читается издалека.
 box(c,x,y,z,w,h,d,bev=0,lit=false){
  const X=w/2,Z=d/2,ring=(Y,k,b)=>{const a=X-k,e=Z-k;return (b?[[-a+b,e],[a-b,e],[a,e-b],[a,-e+b],[a-b,-e],[-a+b,-e],[-a,-e+b],[-a,e-b]]:[[-a,e],[a,e],[a,-e],[-a,-e]]).map(([i,j])=>[x+i,Y,z+j])};
  const walls=(A,B,k,low)=>{for(let i=0;i<A.length;i++){const j=(i+1)%A.length;this.face(c,[A[i],A[j],B[j],B[i]],k,lit,low)}};
  const low=h>.8&&!lit?.8:1;
  if(!bev){const A=ring(y,0),B=ring(y+h,0);walls(A,B,1,low);this.face(c,B,1.05,lit);if(y>.3)this.face(c,[...A].reverse(),.7,lit);return this}
  const t=min(bev*.7,h*.4),A=ring(y,0,bev),B=ring(y+h-t,0,bev),D=ring(y+h,t,bev*.8);
  walls(A,B,1,low);walls(B,D,1.22);this.face(c,D,1.07,lit);if(y>.3)this.face(c,[...A].reverse(),.7,lit);return this;
 }
 glow(c,x,y,z,w,h,d){return this.box(c,x,y,z,w,h,d,0,true)}
 // Контур в плоскости xy, вытянутый по z; контур может быть вогнутым.
 slab(c,pts,z0,z1,side=1,edge=c){
  const v=pts.map(p=>new T.Vector2(...p));if(T.ShapeUtils.area(v)<0){v.reverse();pts=[...pts].reverse()}
  for(const [a,b,e] of T.ShapeUtils.triangulateShape(v,[])){const q=[pts[a],pts[b],pts[e]];const o=(q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[2][0]-q[0][0])*(q[1][1]-q[0][1])<0?[...q].reverse():q;
   this.face(c,o.map(p=>[p[0],p[1],z1]),1);this.face(c,[...o].reverse().map(p=>[p[0],p[1],z0]),1)}
  pts.forEach((a,i)=>{const b=pts[(i+1)%pts.length];if(a[1]<.01&&b[1]<.01)return;this.face(edge,[[a[0],a[1],z1],[a[0],a[1],z0],[b[0],b[1],z0],[b[0],b[1],z1]],side)});return this;
 }
 // Цилиндр вдоль оси: y — стоит, x или z — лежит. Точка — середина нижнего (левого, ближнего) торца.
 cyl(c,x,y,z,r,h,n=12,axis='y',r2=r,lit=false,cap=c){
  const ax=(i,R,H)=>{const a=(i+.5)*tau/n,u=R*cos(a),v=R*sin(a);return axis==='y'?[x+u,y+H,z-v]:axis==='x'?[x+H,y+u,z+v]:[x+u,y+v,z+H]};
  for(let i=0;i<n;i++)this.face(c,[ax(i,r,0),ax(i+1,r,0),ax(i+1,r2,h),ax(i,r2,h)],1,lit);
  const ids=[...Array(n).keys()];this.face(cap,ids.map(i=>ax(i,r2,h)),1.06,lit);if(axis!=='y'||y>.3)this.face(cap,ids.reverse().map(i=>ax(i,r,0)),.9,lit);return this;
 }
 rod(c,a,b,r,n=5,lit=false){
  const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A).normalize(),u=new T.Vector3(abs(d.y)>.9?1:0,abs(d.y)>.9?0:1,0).cross(d).normalize(),w=d.clone().cross(u);
  const q=(P,i)=>{const t=(i+.5)*tau/n;return P.clone().addScaledVector(u,r*cos(t)).addScaledVector(w,r*sin(t)).toArray()};
  for(let i=0;i<n;i++)this.face(c,[q(A,i),q(A,i+1),q(B,i+1),q(B,i)],1,lit);return this;
 }
 build(){
  const make=(p,n,c)=>{if(!p.length)return null;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));return g};
  return [make(this.p,this.n,this.c),make(this.lp,this.ln,this.lc)];
 }
}
const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:.05}),light=new T.MeshBasicMaterial({vertexColors:true});
const shapes=new Map();
// Форма строится один раз, все копии здания берут одну и ту же.
function piece(id,draw,moving=true){
 if(!shapes.has(id)){const k=new Kit();draw(k);shapes.set(id,k.build())}
 const g=new T.Group();shapes.get(id).forEach((geo,i)=>{if(!geo)return;const m=new T.Mesh(geo,i?light:paint);m.castShadow=!i;m.receiveShadow=!i;if(moving)m.userData.moving=true;g.add(m)});return g;
}

// ---------- время ----------
const ease=k=>k*k*(3-2*k),wrap=(t,n)=>((t%n)+n)%n;
// Кадры [время, значение...]: между ними плавный разгон и торможение. Ответ — в общий массив, без мусора в памяти.
const cell=[0,0,0,0,0,0];
function play(f,t){
 let i=0;while(i<f.length-1&&f[i+1][0]<=t)i++;
 const a=f[i],b=f[i+1]||a,k=b===a?0:ease(max(0,min(1,(t-a[0])/(b[0]-a[0]))));
 for(let j=1;j<a.length;j++)cell[j-1]=a[j]+(b[j]-a[j])*k;return cell;
}
const one=(f,t)=>play(f,t)[0];

// ---------- общее для двух складов ----------
const L=6.2;
function ground(k,seed){
 k.box(C.beige2,0,0,0,12.9,.05,12.9);
 for(let i=0;i<4;i++)for(let j=0;j<4;j++)k.box((i*7+j*3+seed)%3?C.tile:C.tile2,-4.8+i*3.2,.02,-4.8+j*3.2,3.12,.06,3.12);
}
const Y=.08;
const line=(k,x,z,w,d,c=C.yellow)=>k.face(c,[[x-w/2,Y+.03,z+d/2],[x+w/2,Y+.03,z+d/2],[x+w/2,Y+.03,z-d/2],[x-w/2,Y+.03,z-d/2]]);
const frame=(k,x,z,w,d,t=.1)=>{line(k,x,z+d/2,w,t);line(k,x,z-d/2,w,t);line(k,x+w/2,z,t,d);line(k,x-w/2,z,t,d)};
const hatch=(k,x,z,n,step,w=.16,d=.6)=>{for(let i=0;i<n;i++){const a=x+(i-(n-1)/2)*step;k.face(C.yellow,[[a-w/2-.14,Y+.03,z+d/2],[a+w/2-.14,Y+.03,z+d/2],[a+w/2+.14,Y+.03,z-d/2],[a-w/2+.14,Y+.03,z-d/2]])}};
function pillar(k,x,z,big){const w=big?.66:.44,h=big?1.45:.95;k.box(C.beige,x,0,z,w,h,w,.07);k.box(C.dark,x,h,z,w+.08,.12,w+.08,.05)}
function rail(k,x0,z0,x1,z1,n){
 for(let i=0;i<n;i++){
  const a=i/n,b=(i+1)/n,p=[x0+(x1-x0)*a,z0+(z1-z0)*a],q=[x0+(x1-x0)*b,z0+(z1-z0)*b],along=abs(x1-x0)>abs(z1-z0),len=hypot(q[0]-p[0],q[1]-p[1]);
  const mx=(p[0]+q[0])/2,mz=(p[1]+q[1])/2;k.box(C.beige2,mx,0,mz,along?len:.3,.26,along?.3:len);k.box(C.yellow,mx,.26,mz,along?len:.16,.1,along?.16:len);
  for(const y of [.55,.8])k.rod(C.dark,[p[0],y,p[1]],[q[0],y,q[1]],.045,4);if(i)pillar(k,...p);
 }
}
function lamp(k,x,z,y,sx,sz){
 k.box(C.dark,x,y,z,.2,2,.2);k.box(C.dark,x,y+1.95,z,sz?.95:.2,.12,sz?.2:.95);
 for(const s of [-.27,.27]){const X=x+(sz?s:0),Z=z+(sz?0:s);k.box(C.dark2,X+sx*.05,y+2.02,Z+sz*.05,.42,.36,.42,.05);k.glow(G.warm,X+sx*.27,y+2.08,Z+sz*.27,sx?.03:.3,.24,sz?.03:.3)}
}
// Морской контейнер с гофрой: длинной стороной по z, низ в нуле.
function crate(k,c,w,h,d,ribs,doors=true){
 k.box(c,0,.03,0,w-.08,h-.06,d-.08);
 for(const x of [-1,1])for(const z of [-1,1])k.box(c,x*(w/2-.05),0,z*(d/2-.05),.1,h,.1);
 for(const y of [0,h-.09]){for(const x of [-1,1])k.box(c,x*(w/2-.04),y,0,.08,.09,d);for(const z of [-1,1])k.box(c,0,y,z*(d/2-.04),w,.09,.08)}
 for(let i=0;i<ribs;i++){const z=(i+.5-ribs/2)*(d-.3)/ribs;for(const s of [-1,1]){const x=s*(w/2-.04),o=s*(w/2+.005),e=.07;
  const q=[[x,.1,z+e],[o,.1,z+e*.4],[o,h-.1,z+e*.4],[x,h-.1,z+e]],r=[[o,.1,z+e*.4],[o,.1,z-e*.4],[o,h-.1,z-e*.4],[o,h-.1,z+e*.4]],u=[[o,.1,z-e*.4],[x,.1,z-e],[x,h-.1,z-e],[o,h-.1,z-e*.4]];
  for(const [f,g] of [[q,1.05],[r,1.16],[u,.8]])k.face(c,s>0?f:[...f].reverse(),g)}
  k.face(c,[[-w/2+.1,h-.02,z+.05],[w/2-.1,h-.02,z+.05],[w/2-.1,h-.02,z-.05],[-w/2+.1,h-.02,z-.05]],.86)}
 if(doors)for(const s of [-1,1])for(const x of [-.32,-.1,.1,.32])k.box(C.steel,x*w,.14,s*(d/2-.02),.035,h-.28,.05);
}
const still=(k,c,x,y,z,ry,w=1.1,h=1.05,d=2.4,ribs=9)=>{k.at(x,y,z,ry);crate(k,c,w,h,d,ribs);k.home()};
function carton(k,x,y,z,s=.56,c=C.card){k.box(c,x,y,z,s,s,s);k.face(C.card2,[[x-.05,y+s+.012,z+s/2],[x+.05,y+s+.012,z+s/2],[x+.05,y+s+.012,z-s/2],[x-.05,y+s+.012,z-s/2]],.85);k.box(C.card2,x,y+s*.62,z,s+.015,s*.12,s+.015)}
function pallet(k,x,y,z,w=.95,d=1.35){for(const i of [-1,0,1])k.box(C.wood,x+i*(w/2-.07),y,z,.12,.1,d);for(let i=0;i<5;i++)k.box(C.wood,x,y+.1,z+(i-2)*(d-.18)/4,w,.05,.18)}
const barrel=(k,x,z,c=C.gOlive)=>{k.cyl(c,x,Y,z,.24,.7,10);for(const y of [.2,.45])k.cyl(c,x,Y+y,z,.262,.06,10)};
function shutter(k,w,h){const n=9;for(let i=0;i<n;i++)k.box(i%2?C.grey:C.grey2,0,-h+i*h/n,i%2?0:.03,w,h/n,.09)}
// Проём ворот: тёмная рама, чёрно-жёлтые углы, лампа сверху.
function portal(k,x,z,w,h){
 for(const s of [-1,1]){k.box(C.dark,x+s*(w/2+.12),0,z+.12,.26,h+.1,.34,.04);for(let i=0;i<4;i++){const X=x+s*(w/2+.12),y=.12+i*.26;k.face(i%2?C.dark2:C.yellow,[[X-.13,y,z+.3],[X+.13,y+.13,z+.3],[X+.13,y+.39,z+.3],[X-.13,y+.26,z+.3]])}}
 k.slab(C.dark,[[x-w/2-.25,h-.02],[x+w/2+.25,h-.02],[x+w/2+.25,h+.3],[x+w/2-.05,h+.5],[x-w/2+.05,h+.5],[x-w/2-.25,h+.3]],z,z+.34,1.12);k.glow(G.warm,x,h+.14,z+.35,.52,.17,.03);
}
function vent(k,x,y,z,w=1.5,h=.75,d=1.05){k.box(C.dark,x,y,z,w+.16,.12,d+.16);k.box(C.beige,x,y+.12,z,w,h,d,.06);for(let i=0;i<4;i++){k.box(C.dark2,x,y+.24+i*.13,z+d/2,w-.3,.055,.05);k.box(C.dark2,x+w/2,y+.24+i*.13,z,.05,.055,d-.3)}}
function boxesMark(k,put,s,c){// Три кубика линиями на стене: put переводит (u,v) в точку на ней.
 for(const [u,v] of [[0,.86],[-.52,0],[.52,0]]){const h=[...Array(6)].map((_,i)=>[u+.5*sin(i*tau/6),v+.5*cos(i*tau/6)]);
  h.forEach((p,i)=>k.rod(c,put(p[0]*s,p[1]*s),put(h[(i+1)%6][0]*s,h[(i+1)%6][1]*s),.035*s/.55,4));for(const i of [1,3,5])k.rod(c,put(u*s,v*s),put(h[i][0]*s,h[i][1]*s),.03*s/.55,4)}
}
// Вывеска на языке игрока: одна картинка на вид склада, перерисовывается при смене языка.
const signs={};
function sign(kind,w,h){
 const s=signs[kind]??=(()=>{const c=document.createElement('canvas');c.width=512;c.height=Math.round(512*h/w);const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return {c,map,lang:'',mat:new T.MeshStandardMaterial({map,roughness:.8,metalness:0})}})();
 letter(kind);const m=new T.Mesh(new T.PlaneGeometry(w,h),s.mat);m.receiveShadow=true;return m;
}
function letter(kind){
 const s=signs[kind];if(!s||s.lang===lang)return;s.lang=lang;const {c}=s,g=c.getContext('2d'),W=c.width,H=c.height,left=kind==='reserve'?H*1.05:W*.07;
 g.fillStyle='#c8b9a6';g.fillRect(0,0,W,H);g.fillStyle='#d8cab8';g.fillRect(0,0,W,H*.08);g.fillStyle='#a99a88';g.fillRect(0,H*.92,W,H*.08);
 g.fillStyle='#3b3d42';g.strokeStyle='#3b3d42';g.textAlign='center';g.textBaseline='middle';g.font='900 '+Math.round(H*.66)+'px system-ui,"Arial Black",Arial,sans-serif';g.lineWidth=H*.02;
 const word=tr(kind==='reserve'?'РЕЗЕРВ':'СКЛАД'),x=(left+W*.94)/2;g.fillText(word,x,H*.53,W*.93-left);g.strokeText(word,x,H*.53,W*.93-left);
 if(kind==='reserve'){g.lineWidth=H*.045;g.lineJoin='round';const r=H*.2;for(const [u,v] of [[0,-.62],[-.87,.88],[.87,.88]]){const X=H*.6+u*r,Z=H*.48+v*r;g.beginPath();for(let i=0;i<6;i++)g.lineTo(X+r*sin(i*tau/6),Z-r*cos(i*tau/6));g.closePath();for(const i of [1,3,5]){g.moveTo(X,Z);g.lineTo(X+r*sin(i*tau/6),Z-r*cos(i*tau/6))}g.stroke()}}
 else for(const [a,b] of [[.035,.2],[.965,.2],[.035,.8],[.965,.8]]){g.beginPath();g.arc(W*a,H*b,H*.05,0,tau);g.fill()}
 s.map.needsUpdate=true;
}
// Платформа-робот: сама вывозит груз и увозит его обратно.
function cart(k,w,d,y){
 k.box(C.dark2,0,Y,0,w-.16,.14,d-.2);k.box(C.dark,0,.2,0,w,y-.27,d,.12);k.box(C.orange,0,y-.16,0,w+.03,.07,d+.03);
 for(const z of [-1,1]){k.box(C.black,0,y-.07,z*d*.3,w-.12,.07,.2);k.glow(z>0?G.cyan:G.red,0,.27,z*(d/2+.012),w*.6,.07,.02);for(let i=0;i<4;i++)k.box(i%2?C.black:C.yellow,(i-1.5)*w*.22,y-.27,z*(d/2-.01),w*.2,.1,.04)}
}
// Рука робота: две тяги в вертикальной плоскости, захват всегда смотрит вниз. S — размер.
function arm(root,id,x,z,l1,l2,s,claw){
 const h=1.35*s,turret=piece(id+'T',k=>{
  k.cyl(C.dark2,0,.36*s,0,.86*s,.12*s,16);k.cyl(C.orange2,0,.48*s,0,.74*s,.16*s,16,'y',.66*s);
  k.slab(C.orange,[[-.62*s,.6*s],[.5*s,.6*s],[.42*s,1.45*s],[.12*s,1.72*s],[-.3*s,1.66*s],[-.6*s,1.1*s]],-.42*s,.42*s,1.1);
  k.cyl(C.dark,0,h,-.56*s,.4*s,1.12*s,14,'z');k.cyl(C.black,0,h,-.6*s,.19*s,1.2*s,10,'z');k.box(C.dark,-.55*s,.66*s,0,.3*s,.5*s,.62*s,.04)});
 const link=(L0,a,b,w)=>k=>{const q=[[-a*.55,-a],[L0*.3,-a*1.02],[L0+b*.3,-b],[L0+b,-b*.4],[L0+b,b*.5],[L0+b*.2,b],[L0*.55,(a+b)*.62],[-a*.3,a],[-a,a*.35],[-a,-a*.45]];k.slab(C.orange,q,-w/2,w/2,1.12);k.slab(C.orange2,[[L0*.24,-a*.45],[L0*.78,-b*.45],[L0*.78,b*.4],[L0*.24,a*.42]],-w/2-.03*s,w/2+.03*s);k.cyl(C.dark,L0,0,-w/2-.07*s,b*.82,w+.14*s,12,'z');k.cyl(C.steel,L0,0,-w/2-.1*s,b*.32,w+.2*s,8,'z')};
 const upper=piece(id+'U',link(l1,.42*s,.36*s,.62*s)),fore=piece(id+'F',link(l2,.33*s,.25*s,.46*s)),tool=piece(id+'G',claw),
  barrel=piece(id+'B',k=>{k.cyl(C.dark,0,0,0,.13*s,1,8);k.cyl(C.white,0,.06,0,.145*s,.88,8)}),stem=piece(id+'S',k=>k.cyl(C.steel,0,0,0,.075*s,1,8));
 turret.position.set(x,0,z);turret.add(upper,fore,barrel,stem);root.add(turret,tool);
 const p=new T.Vector3(),q=new T.Vector3(),up=new T.Vector3(0,1,0);
 // Угол поворота, вылет и высота кисти → место всех звеньев.
 return {tool,x,z,set(phi,r,y,yaw){
  turret.rotation.y=-phi;const dy=y-h,d=min(l1+l2-.02,hypot(r,dy)),b=acos(max(-1,min(1,(d*d-l1*l1-l2*l2)/(2*l1*l2)))),a=atan2(dy,r)+atan2(l2*sin(b),l1+l2*cos(b));
  upper.position.set(0,h,0);upper.rotation.z=a;const ex=l1*cos(a),ey=h+l1*sin(a);fore.position.set(ex,ey,0);fore.rotation.z=a-b;
  // Гидроцилиндр: от корпуса к середине плеча.
  p.set(.62*s,.8*s,0);q.set(l1*.62*cos(a)+.2*s*sin(a),h+l1*.62*sin(a)-.2*s*cos(a),0).sub(p);const len=q.length();q.divideScalar(len);
  barrel.position.copy(p);barrel.quaternion.setFromUnitVectors(up,q);barrel.scale.set(1,len*.58,1);stem.position.copy(p).addScaledVector(q,len*.5);stem.quaternion.copy(barrel.quaternion);stem.scale.set(1,len*.5,1);
  tool.position.set(x+r*cos(phi),y,z+r*sin(phi));tool.rotation.y=yaw;
 }};
}
function plinth(k,x,z,s){
 k.cyl(C.dark2,x,Y,z,1.12*s,.12*s,20);k.cyl(C.dark,x,Y,z,1.02*s,.36*s,20);const n=20;
 for(let i=0;i<n;i++){const a=i*tau/n,b=(i+1)*tau/n,r=1.035*s,u=.1*s;if(i%2)k.face(C.yellow,[[x+r*cos(b),Y+.13*s,z+r*sin(b)],[x+r*cos(a),Y+.13*s,z+r*sin(a)],[x+r*cos(a+u),Y+.33*s,z+r*sin(a+u)],[x+r*cos(b+u),Y+.33*s,z+r*sin(b+u)]])}
 for(let i=0;i<24;i++){const a=i*tau/24,b=(i+1)*tau/24,q=(r,t)=>[x+r*cos(t),Y+.03,z+r*sin(t)];k.face(C.yellow,[q(1.42*s,b),q(1.42*s,a),q(1.32*s,a),q(1.32*s,b)])}
}
const polar=(a,[x,z],y,yaw,near)=>{let f=atan2(z-a.z,x-a.x);while(f-near>PI)f-=tau;while(near-f>PI)f+=tau;return [f,hypot(x-a.x,z-a.z),y,yaw]};

// ==========================================================
// ОСНОВНОЙ СКЛАД
// ==========================================================
const F=-.7,GATES=[-4.9,-2.3,.3],GW=1.7,GH=2.35;
function hall(k){
 ground(k,1);
 // Стены: снизу бежевый бетон, сверху оливковый металл.
 const x0=-6.15,x1=1.6,z0=-6.15,T0=.28;
 let a=x0;for(const g of [...GATES,99]){const b=g===99?x1:g-GW/2;k.box(C.beige,(a+b)/2,0,F-T0/2,b-a,2.9,T0);a=g+GW/2}
 for(const g of GATES)k.box(C.beige,g,GH,F-T0/2,GW,2.9-GH,T0);
 const w=x1-x0,cx=(x0+x1)/2,d=F-z0,cz=(F+z0)/2;
 k.box(C.olive,cx,2.9,F-T0/2+.02,w,1.15,T0);for(let x=x0+.4;x<x1;x+=.42)k.box(C.olive2,x,2.95,F+.03,.1,1.05,.05);
 for(const [x,s] of [[x0,-1],[x1,1]]){k.box(C.beige,x-s*T0/2,0,cz,T0,2.9,d);k.box(C.olive,x-s*T0/2+s*.02,2.9,cz,T0,1.15,d);for(let z=z0+.4;z<F;z+=.42)k.box(C.olive2,x+s*.03,2.95,z,.05,1.05,.1)}
 k.box(C.beige,cx,0,z0+T0/2,w,2.9,T0);k.box(C.olive,cx,2.9,z0+T0/2,w,1.15,T0);
 // Крыша листами, тёмный пояс, угловые башенки.
 for(let i=0;i<5;i++)for(let j=0;j<3;j++)k.box((i+j)%2?C.roof:C.roof2,x0+(i+.5)*w/5,3.98,z0+(j+.5)*d/3,w/5-.06,.16,d/3-.06);k.box(C.dark2,cx,3.95,cz,w-.2,.1,d-.2);
 for(const z of [F-.05,z0+.05]){k.box(C.dark,cx,4,z,w+.1,.4,.42,.08);k.slab(C.dark,[[cx-1.9,4.3],[cx+1.9,4.3],[cx+1.55,4.66],[cx-1.55,4.66]],z-.21,z+.21,1.15)}
 for(const x of [x0+.05,x1-.05])k.box(C.dark,x,4,cz,.42,.4,d+.1,.08);
 for(const x of [x0,x1])for(const z of [z0,F]){k.box(C.beige2,x,0,z,.62,2.9,.62,.09);k.box(C.dark,x,2.9,z,.72,1.72,.72,.14)}
 // Световой фонарь вдоль крыши.
 const s0=z0+.9,s1=F-.7,S=-2.3,n=5;k.box(C.dark,S,4.1,(s0+s1)/2,1.75,.16,s1-s0+.35,.05);
 for(let i=0;i<n;i++){const a=s0+(s1-s0)*i/n+.06,b=s0+(s1-s0)*(i+1)/n-.06;for(const s of [-1,1]){const q=[[S+s*.72,4.27,b],[S+s*.72,4.27,a],[S+s*.36,4.66,a],[S+s*.36,4.66,b]];k.face(G.glass,s>0?q:[...q].reverse(),.85,true)}k.face(G.glass,[[S-.36,4.67,b],[S+.36,4.67,b],[S+.36,4.67,a],[S-.36,4.67,a]],1.02,true)}
 for(let i=0;i<=n;i++){const z=s0+(s1-s0)*i/n;k.slab(C.dark,[[S-.8,4.24],[S+.8,4.24],[S+.4,4.74],[S-.4,4.74]],z-.07,z+.07,1.15)}
 vent(k,-4.9,4.12,-4.6);vent(k,.2,4.12,-2.6);k.box(C.dark,.2,4.12,-4.7,1.15,.2,1.15,.05);k.cyl(C.dark2,.2,4.3,-4.7,.52,.12,14);
 for(let i=0;i<5;i++)k.rod(C.dark,[x0+.3+i*(w-.6)/4,4.35,z0+.05],[x0+.3+i*(w-.6)/4,4.95,z0+.05],.05,4);for(const y of [4.68,4.95])k.rod(y>4.9?C.dark:C.yellow,[x0+.3,y,z0+.05],[x1-.3,y,z0+.05],.04,4);
 // Фасад: лампы, вывеска, ворота.
 k.box(C.dark,S,3.12,F+.06,3.1,.92,.12,.05);for(const x of [-5.2,.75]){k.box(C.dark,x,3.36,F+.06,.98,.3,.08);k.glow(G.amber,x,3.42,F+.11,.8,.17,.03)}
 for(const g of GATES)portal(k,g,F,GW,GH);
 // Внутри темно: перегородки и тёплая полоса света в глубине.
 k.box(C.black,cx,.03,cz,w-.5,.06,d-.4);for(const x of [-3.6,-1])k.box(C.black,x,0,cz,.1,2.9,d-.5);k.box(C.black,cx,0,z0+.5,w-.6,2.9,.1);k.box(C.black,cx,2.7,cz,w-.6,.08,d-.6);
 for(const g of [GATES[0],GATES[2]]){k.glow(G.amber,g,2.2,z0+.6,1.1,.1,.04);k.glow(G.amber,g,.4,z0+.6,1.1,.05,.04)}
 // Средние ворота: стеллаж, под ним лента уходит за чёрную штору.
 k.box(C.black,S,0,-2.55,2.5,2.9,.1);for(let i=0;i<5;i++)k.box(i%2?0x2f3237:0x26282c,S-.36+i*.18,.42,-2.46,.17,.8,.05);k.box(C.grey,S,2.05,F-.2,GW,.32,.12);
 for(const x of [-.78,.78]){k.box(C.yellow,S+x,0,-1.25,.09,2.05,.09);k.box(C.yellow,S+x,0,-2.3,.09,2.05,.09)}for(const y of [1.28,1.98]){k.box(C.yellow,S,y-.07,-1.25,1.6,.09,.09);k.box(C.dark,S,y-.05,-1.75,1.6,.05,1.05)}
 carton(k,S-.48,1.28,-1.6,.54,C.gOlive);carton(k,S+.1,1.28,-1.6,.5);carton(k,S+.55,1.28,-1.7,.4,C.gOlive);k.glow(G.warm,S,2.0,-1.3,1.1,.05,.05);
 // Лента с роликами и арка сканера.
 for(const x of [-.5,.5]){k.box(C.yellow,S+x,.3,.45,.09,.24,5.9);for(let i=0;i<5;i++)k.box(C.dark,S+x,Y,3.2-i*1.35,.12,.3,.14)}k.box(C.dark2,S,.3,.45,.92,.12,5.9);
 for(let i=0;i<19;i++)k.cyl(C.steel,S-.44,.42,3.28-i*.31,.075,.88,6,'x');
 for(const x of [-.72,.72])k.box(C.dark,S+x,Y,.85,.2,1.62,.34,.04);k.box(C.dark,S,1.62,.85,1.66,.26,.4,.06);k.glow(G.cyan,S,1.7,1.06,1.1,.08,.02);for(const x of [-.6,.6])k.glow(G.cyan,S+x*1.02,.7,.85,.02,.7,.08);
 // Пристройка, эмблема, пост охраны.
 const p0=1.6,p1=5,pz0=-6.15,pz1=-1.5,pc=(p0+p1)/2,pm=(pz0+pz1)/2;k.box(C.beige,pc,0,pm,p1-p0,1.75,pz1-pz0);k.box(C.yellow,pc+.01,1.75,pm,p1-p0+.03,.1,pz1-pz0+.03);k.box(C.olive,pc,1.85,pm,p1-p0,1.05,pz1-pz0);
 for(let z=pz0+.3;z<pz1;z+=.42)k.box(C.olive2,p1+.02,1.9,z,.05,.95,.1);for(let x=p0+.5;x<p1;x+=.42)k.box(C.olive2,x,1.9,pz1+.02,.1,.95,.05);
 for(let i=0;i<4;i++)k.box(i%2?C.roof:C.roof2,pc,2.88,pz0+(i+.5)*(pz1-pz0)/4,p1-p0-.1,.12,(pz1-pz0)/4-.06);
 k.box(C.dark,pc,2.9,pz1-.05,p1-p0+.1,.3,.36,.07);k.box(C.dark,p1-.05,2.9,pm,.36,.3,pz1-pz0+.1,.07);k.box(C.dark,pc,2.9,pz0+.05,p1-p0+.1,.3,.36,.07);for(const z of [pz0,pz1]){k.box(C.beige2,p1,0,z,.52,1.85,.52,.08);k.box(C.dark,p1,1.85,z,.62,1.5,.62,.12)}
 boxesMark(k,(u,v)=>[p1+.09,1.98+v,-4.55-u],.52,0xe8dcc0);k.glow(G.amber,3.4,2.35,pz1+.05,.75,.15,.04);
 k.box(C.beige,5.35,0,-2.2,1.5,.95,1.7,.06);k.box(C.yellow,5.35,.34,-2.2,1.53,.08,1.73);k.box(C.dark,5.35,.95,-2.2,1.36,.72,1.56);
 for(const [i,z] of [-2.72,-2.2,-1.68].entries())k.glow(i%2?G.glass:G.pane,6.04,1.02,z,.03,.56,.44);for(const x of [-.42,.12])k.glow(G.pane,5.35+x,1.02,-1.41,.46,.56,.03);k.box(C.dark,5.4,1.62,-2.2,1.75,.36,1.95,.12);k.glow(G.amber,5.4,1.72,-1.21,.6,.12,.03);k.box(C.dark2,5.85,Y,-1.34,.4,.8,.04);
 vent(k,5.7,0,-4.6,.8,.95,1.1);
 // Площадка: разметка, запасы, забор, фонари.
 plinth(k,3.9,1.7,1);plinth(k,-4.1,3.55,.56);
 for(const x of PADS_X){frame(k,x,5,2.62,1.32);for(const s of [-.8,.8])k.box(C.dark,x+s,Y,5,.22,.06,1.2)}
 for(const s of [-1,1])line(k,.3+s*.86,1.35,.09,3.7);hatch(k,.3,3.5,5,.36);for(const s of [-1,1])line(k,-4.9+s*.72,.75,.08,2.6);
 still(k,C.gOlive,-4.72,Y,5.35,PI/2);still(k,C.tan,-4.8,Y+1.05,5.35,PI/2);pallet(k,-2.5,Y,5.05);carton(k,-2.72,Y+.15,4.75);carton(k,-2.28,Y+.15,5.3);carton(k,-2.72,Y+.15,5.32,.5);barrel(k,-1.55,5.6);barrel(k,-1.1,5.35,C.slate);
 rail(k,-L,F+.4,-L,L,4);rail(k,L,-.6,L,L,4);rail(k,-L,L,-1.3,L,3);rail(k,1.1,L,L,L,3);for(const [x,z] of [[-L,L],[L,L]])pillar(k,x,z,true);for(const [x,z] of [[-1.3,L],[1.1,L],[L,-.6]])pillar(k,x,z);
 lamp(k,-L,L,1.5,0,1);lamp(k,L,L,1.5,1,0);lamp(k,-L,F+.4,1,0,1);pillar(k,-L,F+.4);
}
const PADS_X=[1.95,4.5],PAD=PADS_X.map(x=>[x,5]);
function mainDepot(){
 const root=new T.Group();root.add(piece('hall',hall,false));
 const plate=sign('main',2.86,.74);plate.position.set(-2.3,3.58,F+.135);root.add(plate);
 const doorA=piece('door',k=>shutter(k,GW,GH)),doorB=piece('door',()=>{}),big=piece('cartBig',k=>{cart(k,1.3,2.5,.5);k.box(C.dark,.5,.43,1.05,.08,.5,.08);k.glow(G.amber,.5,.93,1.05,.14,.12,.14)}),small=piece('cartSmall',k=>{cart(k,1.1,1.55,.42);pallet(k,0,.42,0,.8,1.3)});
 doorA.position.set(GATES[2],GH,F-.2);doorB.position.set(GATES[0],GH,F-.2);root.add(doorA,doorB,big,small);
 const loads=[C.gOlive,C.blue,C.red,C.tan].map(c=>{const m=piece('box'+c,k=>crate(k,c,1.1,1.05,2.4,9));root.add(m);return m});
 const parcels=[0,1,2].map(i=>{const m=piece('parcel'+(i%2),k=>carton(k,0,0,0,.56,i%2?C.gOlive:C.card));root.add(m);return m});
 const A=arm(root,'big',3.9,1.7,2.6,2.55,1,k=>{k.cyl(C.steel,0,-.3,0,.13,.42,8);k.cyl(C.dark,0,-.42,0,.28,.16,10);k.box(C.dark,0,-.52,0,.34,.14,1.9,.04);for(const z of [-.85,.85]){k.box(C.dark,0,-.55,z,1.28,.13,.18);for(const x of [-.6,.6]){k.box(C.dark2,x,-1.02,z,.1,.5,.22);k.box(C.steel,x*.97,-1.05,z,.1,.12,.26)}}});
 const B=arm(root,'small',-4.1,3.55,1.5,1.4,.56,k=>{k.cyl(C.steel,0,-.16,0,.07,.22,8);k.box(C.dark,0,-.26,0,.66,.12,.2,.03);for(const x of [-.32,.32])k.box(C.dark2,x,-.56,0,.06,.34,.3)});
 const fans=[-4.7].map(z=>{const f=piece('fan',blades);f.position.set(.2,4.44,z);root.add(f);return f});
 const beam=piece('laser',k=>k.glow(G.cyan,0,0,0,1.02,.03,.05));beam.position.set(-2.3,.6,.85);root.add(beam);
 // Большая рука: снять привезённое — поставить на свободное место — забрать старое — отдать платформе.
 const stop=[GATES[2],1.95],HI=3.62,top=1.05+.62,deck=.5+top,pad=.14+top,rest=polar(A,[1.1,4],3.5,.6,2.4);
 const rounds=[0,1].map(free=>{
  const g=(y,yaw=0)=>polar(A,stop,y,yaw,3),f=y=>polar(A,PAD[free],y,PI/2,2),o=y=>polar(A,PAD[1-free],y,PI/2,2);
  return [[0,...rest],[2.6,...rest],[4.2,...g(HI)],[5.5,...g(deck)],[6,...g(deck)],[7.3,...g(HI)],[9.7,...f(HI)],[11,...f(pad)],[11.5,...f(pad)],[12.6,...f(HI)],[14,...o(HI)],[15.2,...o(pad)],[15.7,...o(pad)],[17,...o(HI)],[19.4,...g(HI)],[20.7,...g(deck)],[21.2,...g(deck)],[22.4,...g(HI)],[24.4,...rest],[31,...rest]];
 }),LOOP=31,drive=[[0,-3.7],[.9,-3.7],[4,1.95],[22.2,1.95],[25.4,-3.7]],gate=[[0,1],[1.1,.08],[4.6,.08],[5.8,1],[21,1],[22.2,.08],[25.6,.08],[26.8,1]];
 // Малая рука: три коробки с тележки на ленту, лента увозит их на склад.
 const SHORT=27,seats=[[-4.9,1.1,.57],[-4.9,1.7,.57],[-4.9,1.4,1.13]],order=[2,1,0],belt=[-2.3,3],lift=.93,small0=[[0,-3.2],[.8,-3.2],[3,1.4],[20,1.4],[22.6,-3.2]],gate2=[[0,1],[1,.08],[3.6,.08],[4.6,1],[19,1],[20,.08],[22.8,.08],[23.8,1]];
 const b=y=>polar(B,belt,y,0,0),idle=polar(B,[-3.2,2],2.35,0,-1),path=[[0,...idle],[2.4,...idle]],grab=[],drop=[];
 order.forEach((n,i)=>{const s=seats[n],q=y=>polar(B,s,y,0,-2),t=3.4+i*5.5,h=s[2]+lift;path.push([t,...q(2.4)],[t+.8,...q(h)],[t+1.1,...q(h)],[t+1.9,...q(2.4)],[t+3.2,...b(2.4)],[t+4,...b(.5+lift)],[t+4.3,...b(.5+lift)],[t+4.7,...b(2.1)]);grab[n]=t+.95;drop[n]=t+4.15});
 path.push([21.6,...idle],[SHORT,...idle]);
 const put=(m,x,y,z,ry)=>{m.position.set(x,y,z);m.rotation.y=ry};
 root.live=t=>{
  const n=floor(t/LOOP),u=wrap(t,LOOP),i=wrap(n,4),free=wrap(n,2),z=one(drive,u);
  big.position.set(GATES[2],0,z);doorA.scale.y=one(gate,u);play(rounds[free],u);A.set(cell[0],cell[1],cell[2],cell[3]);
  // Мелкая работа между делом: рука чуть «осматривается».
  const g=A.tool.position,yaw=A.tool.rotation.y,held=m=>put(m,g.x,g.y-top,g.z,yaw);
  loads.forEach((m,j)=>{
   if(j===i){if(u<5.75)put(m,GATES[2],.5,z,0);else if(u<11.25)held(m);else put(m,PAD[free][0],.14,5,PI/2)}
   else if(j===wrap(i-1,4)){if(u<15.45)put(m,PAD[1-free][0],.14,5,PI/2);else if(u<20.95)held(m);else put(m,GATES[2],.5,z,0)}
   else put(m,j===wrap(i+1,4)?-2.95:-1.65,.12,-4.3,0);
  });
  const v=wrap(t+6,SHORT),y=one(small0,v);small.position.set(GATES[0],0,y);doorB.scale.y=one(gate2,v);play(path,v);B.set(cell[0],cell[1],cell[2],cell[3]);
  let scan=false;const q=B.tool.position;
  parcels.forEach((m,j)=>{const s=seats[j];if(v<grab[j])put(m,s[0],s[2],s[1]-1.4+y,0);else if(v<drop[j])put(m,q.x,q.y-lift,q.z,0);else{const k=max(-3.4,3-max(0,v-drop[j]-.4)*1.35);put(m,-2.3,.5,k,0);if(abs(k-.85)<.42)scan=true}});
  beam.position.y=scan?.62+.45*(.5+.5*sin(t*9)):1.6;
  for(const f of fans)f.rotation.y=t*3.4;letter('main');
 };
 return root;
}

// ==========================================================
// РЕЗЕРВНЫЙ СКЛАД
// ==========================================================
const M=-1.4,FR=-.8,LEVEL=[.6,2.02,3.44],SIDE=1.36,RZ=-2.35,W=1,H=.95,D=1.6;
const PROFILE=[[4.75,0],[4.45,2.3],[3.55,4.9],[2.5,6.05]];
const contour=(cut,low=0)=>{const r=PROFILE.map(([x,y])=>[x-cut,max(low,y-(y?cut*.8:0))]);return [...r.map(([x,y])=>[M+x,y]),...r.reverse().map(([x,y])=>[M-x,y])]};
function vault(k,c,cut,z0,z1,shade){const p=contour(cut);for(let i=0;i<p.length-1;i++){const a=p[i],b=p[i+1];k.face(c(i),[[a[0],a[1],z1],[a[0],a[1],z0],[b[0],b[1],z0],[b[0],b[1],z1]],shade?.[i]??1,false,i===0||i===p.length-2?.8:1)}}
function rib(k,z0,z1,cut=0,inner=.75){const o=contour(cut),i=contour(inner);k.slab(C.dark,[...o,...i.reverse()],z0,z1,1.12)}
function bastion(k){
 ground(k,2);
 // Броневой свод: оливковые листы между тёмными рёбрами.
 const Z=[-6.15,-4.5,-2.9,FR];for(let i=0;i<3;i++)vault(k,j=>(i+j)%2?C.olive2:C.olive,.32,Z[i],Z[i+1],[1,1.02,1.2,1.3,1.2,1.02,1]);
 for(const z of [-6.15,-4.35,-2.6])rib(k,z,z+.5);const back=contour(.4);k.slab(C.olive,back,-6.1,-6,1);k.box(C.dark,M,0,-6.2,5,2.2,.2,.05);
 for(const s of [-1,1]){for(const z of [-5,-3.22]){k.at(M+s*4.16,2.6,z,0,0,s*.33);k.box(C.dark,0,0,0,.2,.62,.8,.04);k.glow(s>0?G.amber:G.cyan,s*.1,.22,0,.03,.14,.62);k.home()}}
 // Лицевая арка с проёмом под стеллажи.
 const o=contour(-.12),e=3.12,h=4.72;k.slab(C.dark,[...o.slice(0,4),...o.slice(4),[M-e,0],[M-e,3.9],[M-e+.75,h],[M+e-.75,h],[M+e,3.9],[M+e,0]],FR-.35,FR+.12,1.15);
 for(const s of [-1,1]){
  k.slab(C.dark,[[M+s*4.95,0],[M+s*3.75,0],[M+s*3.6,2.4],[M+s*4.05,2.4]],FR+.1,FR+.75,1.18);
  for(let i=0;i<2;i++)k.face(C.yellow,(q=>s>0?q:[...q].reverse())([[M+s*3.76,.5+i*.42,FR+.765],[M+s*4.72,.8+i*.42,FR+.765],[M+s*4.66,1.02+i*.42,FR+.765],[M+s*3.75,.72+i*.42,FR+.765]]));
  k.at(M+s*3.62,2.75,FR+.13,0,0,s*.32);k.glow(G.amber,0,0,0,.15,1.25,.04);k.home();k.at(M+s*2.62,4.95,FR+.14,0,0,s*.6);k.glow(G.cyan,0,0,0,.1,.5,.04);k.home();
 }
 k.slab(C.beige,[[M-2.3,5.4],[M-2.02,5.02],[M+2.02,5.02],[M+2.3,5.4],[M+2.02,5.86],[M-2.02,5.86]],FR+.1,FR+.27,1.15);
 // Стеклянный гребень и техника на крыше.
 const n=4,z0=-5.85,z1=-1.3;k.box(C.dark,M,5.98,(z0+z1)/2,3.1,.2,z1-z0+.3,.06);
 for(let i=0;i<n;i++){const a=z0+(z1-z0)*i/n+.09,b=z0+(z1-z0)*(i+1)/n-.09;for(const s of [-1,1]){const q=[[M+s*1.3,6.18,b],[M+s*1.3,6.18,a],[M+s*.72,6.66,a],[M+s*.72,6.66,b]];k.face(i%2?G.teal:G.pane,s>0?q:[...q].reverse(),.82,true)}k.face(i%2?G.pane:G.teal,[[M-.72,6.67,b],[M+.72,6.67,b],[M+.72,6.67,a],[M-.72,6.67,a]],1.08,true);k.face(G.glass,[[M-.5,6.68,b-.1],[M-.3,6.68,b-.1],[M+.1,6.68,a+.1],[M-.1,6.68,a+.1]],1,true)}
 for(let i=0;i<=n;i++){const z=z0+(z1-z0)*i/n;k.slab(C.dark,[[M-1.45,6.1],[M+1.45,6.1],[M+.8,6.78],[M-.8,6.78]],z-.1,z+.1,1.18)}
 for(const z of [-4.9,-3.45]){k.box(C.grey,M+2.02,5.4,z,1,.74,1.12,.06);k.cyl(C.dark2,M+2.02,6.13,z,.45,.05,14);for(let i=0;i<3;i++)k.box(C.dark2,M+2.53,5.84+i*.09,z,.03,.05,.8)}
 k.box(C.beige,M-2.02,5.5,-4.9,.95,.72,1.5,.06);for(let i=0;i<3;i++)k.box(C.dark2,M-2.02,5.8+i*.12,-4.14,.7,.06,.04);k.cyl(C.steel,M+2.02,5.75,-2.55,.2,.7,8);k.cyl(C.steel,M+2.02,6.3,-2.9,.16,.7,8,'z');
 // Внутри: тёмная ниша, стойки, полки с подсветкой.
 k.box(C.black,M,0,-3.4,5.9,4.6,.1);k.box(C.dark2,M,.03,-2.2,6.2,.08,2.6);for(const s of [-1,1])k.box(C.black,M+s*3.14,0,-2.2,.06,4.3,2.5);k.box(C.black,M,4.66,-2.2,6,.05,2.5);
 for(const s of [-1,1]){
  for(const x of [.8,1.98,3.06])for(const z of [-1.42,-3.25])k.box(x<1?C.dark:C.grey2,M+s*x,Y,z,.1,4.55,.1);
  LEVEL.forEach((y,i)=>{k.box(C.dark,M+s*1.93,y-.14,RZ,2.3,.12,1.8);k.box(C.yellow,M+s*1.93,y-.15,-1.38,2.3,.1,.08);k.glow(i%2?G.cyan:G.amber,M+s*1.93,y-.12,-1.33,.8,.045,.02);const c=[[C.gOlive,C.tan,C.blue],[C.blue,C.gOlive,C.tan]][s>0?1:0][i];still(k,c,M+s*2.52,y,RZ,0,W,H,D,6)});
  k.glow(G.warm,M+s*1.95,4.56,-1.6,1.3,.07,.12);
 }
 for(const s of [-1,1]){k.box(C.yellow,M+s*.66,Y,-3.18,.14,4.5,.14);k.box(C.yellow,M+s*.66,Y,-1.4,.1,4.5,.1)}k.box(C.yellow,M,4.42,-1.4,1.42,.2,.14);k.cyl(C.steel,M,Y,-3.2,.08,4.4,8);k.glow(G.warm,M,4.47,-1.32,.7,.1,.02);
 // Рольганг от лифта к воротам двора.
 for(const s of [-1,1]){k.box(C.yellow,M+s*.6,.36,2.05,.11,.26,6.7);for(let i=0;i<6;i++)k.box(C.dark,M+s*.6,Y,-1+i*1.24,.15,.3,.18)}k.box(C.dark2,M,.36,2.05,1.1,.1,6.7);for(let i=0;i<20;i++)k.cyl(C.steel,M-.54,.52,-1.15+i*.335,.08,1.08,6,'x');k.box(C.yellow,M,.36,5.42,1.3,.42,.12);k.glow(G.cyan,M,.55,5.49,.6,.08,.02);
 // Корпус управления с террасой, воротами и лестницей.
 const x0=3.05,x1=6.1,q0=-5.6,q1=-1,xc=(x0+x1)/2,zc=(q0+q1)/2;k.box(C.beige,xc,0,zc,x1-x0,1.75,q1-q0);k.box(C.olive,x1-.02,.2,-3.9,.1,1.3,2.4);k.box(C.dark,xc,1.75,zc,x1-x0-.12,.72,q1-q0-.12);
 for(let i=0;i<4;i++)k.glow(i%2?G.pane:G.teal,x0+.45+i*.72,1.82,q1-.03,.62,.56,.03);for(let i=0;i<6;i++)k.glow(i%2?G.teal:G.pane,x1-.03,1.82,q1-.42-i*.74,.03,.56,.64);
 k.box(C.dark,xc,2.47,zc,x1-x0+.14,.2,q1-q0+.14,.06);k.box(C.beige,xc,2.67,zc,x1-x0+.05,.18,q1-q0+.05,.05);k.box(C.grey2,xc,2.85,zc,x1-x0-.3,.04,q1-q0-.3);k.glow(G.amber,xc-.2,2.5,q1+.075,.7,.12,.03);
 const deck=2.85,edge=[[x0+.6,q1-.12],[x1-.12,q1-.12],[x1-.12,q0+.12]];for(let i=0;i<2;i++){const [a,b]=edge[i],[c,d]=edge[i+1],m=i?5:3;for(let j=0;j<=m;j++){const x=a+(c-a)*j/m,z=b+(d-b)*j/m;k.box(C.dark,x,deck,z,.09,.62,.09)}for(const y of [.3,.6])k.rod(y<.5?C.yellow:C.dark,[a,deck+y,b],[c,deck+y,d],.045,4)}
 k.box(C.steel,5.05,deck,-3.2,.95,.85,1,.06);for(let i=0;i<4;i++)k.box(C.dark2,5.53,deck+.18+i*.14,-3.2,.04,.07,.72);k.box(C.beige,3.35,deck,-2.4,.9,1.35,1.3,.12);k.box(C.dark2,3.82,deck,-2.4,.04,.9,.6);k.glow(G.amber,3.83,deck+1.02,-2.4,.03,.1,.42);
 portal(k,3.95,q1,1.05,1.12);k.box(C.black,3.95,0,q1+.01,1.05,1.12,.02);portal(k,5.35,q1,1.05,1.12);for(let i=0;i<6;i++)k.box(i%2?C.grey:C.grey2,5.35,i*.187,q1+.04,1.05,.187,.05);
 // Двор.
 for(const x of [CRANE0,CRANE1]){k.box(C.dark2,x,Y,2.5,.4,.05,6.5);k.box(C.grey2,x,Y+.05,2.5,.12,.05,6.5);for(const z of [-.65,5.7])k.box(C.yellow,x,Y,z,.36,.3,.14)}
 for(const [x,z] of YARD){frame(k,x,z,1.24,1.86,.08);for(const s of [-.5,.5])k.box(C.dark,x,Y,z+s,1,.05,.16)}hatch(k,1.6,4.9,6,.36);
 still(k,C.gOlive,-5.62,Y,4,0);still(k,C.tan,-5.62,Y+1.05,3.92,0);still(k,C.blue,-4.44,Y,3.8,0);frame(k,-5.03,4,2.42,2.7,.08);pallet(k,-4.5,Y,1.5);carton(k,-4.7,Y+.15,1.22);carton(k,-4.3,Y+.15,1.75);carton(k,-4.66,Y+.71,1.4,.5);
 barrel(k,-5.6,1.6);barrel(k,-5.5,2.12);for(const x of [-.35,-2.45,3.9]){k.cyl(C.dark,x,Y,5.75,.13,.75,10);for(const y of [.3,.6])k.cyl(C.yellow,x,Y+y,5.75,.138,.14,10)}
 rail(k,-L,.4,-L,L,4);rail(k,L,-.4,L,L,4);rail(k,-L,L,-3.1,L,2);rail(k,4.2,L,L,L,1);for(const [x,z] of [[-L,L],[L,L]])pillar(k,x,z,true);for(const [x,z] of [[-3.1,L],[4.2,L],[L,-.4],[-L,.4]])pillar(k,x,z);
 lamp(k,-L,L,1.5,0,1);lamp(k,L,L,1.5,1,0);lamp(k,-L,.4,1,0,1);
}
// ---------- дрон-учётчик: облетает склад, зависает над грузами и медленно проводит по ним тонким бледным лучом ----------
const haze=new T.MeshBasicMaterial({color:0x9fe8ff,vertexColors:true,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide,fog:false}),streak=haze.clone(),blur=new T.MeshBasicMaterial({color:0xd9e6ee,vertexColors:true,transparent:true,opacity:.26,depthWrite:false,side:T.DoubleSide});
// Прозрачные формы: у каждой точки своя видимость, поэтому края тают, а не обрываются.
const mist={};
function film(id,make,mat){
 const g=mist[id]??=(()=>{const p=[],c=[];make((...q)=>{for(const [x,y,z,a] of q){p.push(x,y,z);c.push(1,1,1,a)}});const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,4));return g})();
 const m=new T.Mesh(g,mat);m.raycast=()=>{};m.renderOrder=5;return m;
}
const ROTORS=[[-.78,.66],[.78,.66],[-.78,-.66],[.78,-.66]];
function hull(k){
 // Корпус-капля: ряды сечений от носа к хвосту.
 const cut=(z,w,y0,y1)=>[[-w*.55,y0],[w*.55,y0],[w,y0+(y1-y0)*.42],[w*.72,y0+(y1-y0)*.8],[w*.3,y1],[-w*.3,y1],[-w*.72,y0+(y1-y0)*.8],[-w,y0+(y1-y0)*.42]].map(([x,y])=>[x,y,z]);
 const rows=[cut(.86,.07,.02,.12),cut(.7,.2,-.06,.2),cut(.36,.33,-.13,.33),cut(-.1,.36,-.14,.38),cut(-.5,.26,-.08,.33),cut(-.84,.1,.06,.25)];
 for(let i=0;i<rows.length-1;i++)for(let j=0;j<8;j++){const n=(j+1)%8,a=rows[i],b=rows[i+1];k.face(j===0?C.dark2:j===1||j===7?C.dark:j===2||j===6?C.white:j===4?(i<2?C.dark2:C.orange):C.white,[a[j],b[j],b[n],a[n]],j===2||j===6?.92:1.04)}
 k.face(C.dark2,[...rows[0]].reverse());k.face(C.dark2,rows[5]);
 // Остекление носа, киль с огнём, решётки.
 k.face(G.teal,[[-.11,.245,.66],[.11,.245,.66],[.15,.365,.28],[-.15,.365,.28]],1,true);k.slab(C.orange,[[-.02,.3],[.02,.3],[.012,.62],[-.012,.62]],-.82,-.56);k.box(C.dark2,0,.37,-.28,.22,.05,.3,.02);
 for(const [x,z] of ROTORS){const s=Math.sign(x),f=Math.sign(z);
  k.rod(C.dark,[s*.24,.16,f*.24],[x,.2,z],.062,6);k.rod(C.orange,[s*.44,.235,f*.39],[s*.6,.25,f*.515],.05,5);k.cyl(C.dark2,x,.1,z,.12,.2,10);k.cyl(C.steel,x,.3,z,.055,.07,8);
  // Защитное кольцо винта: на нём дрон читается издалека.
  const n=18,R=.5;for(let i=0;i<n;i++){const a=i*tau/n,b=(i+1)*tau/n,q=(r,y,t)=>[x+r*cos(t),y,z-r*sin(t)],c=i%6<1?C.orange:C.dark;k.face(c,[q(R,.24,a),q(R,.24,b),q(R,.36,b),q(R,.36,a)]);k.face(c,[q(R-.045,.36,a),q(R-.045,.36,b),q(R-.045,.24,b),q(R-.045,.24,a)],.8);k.face(c,[q(R,.36,a),q(R,.36,b),q(R-.045,.36,b),q(R-.045,.36,a)],1.2)}
  k.glow(f>0?(s<0?G.red:0x5dff8a):G.warm,x,.13,z+f*.115,.09,.06,.03)}
 // Полозья и подвес камеры.
 for(const s of [-1,1]){k.rod(C.dark,[s*.36,-.36,.42],[s*.36,-.36,-.42],.032,5);for(const z of [-.24,.24])k.rod(C.dark,[s*.2,-.08,z],[s*.36,-.36,z*1.2],.028,4)}
 k.box(C.dark,0,-.2,.4,.2,.1,.18,.03);k.cyl(C.dark2,-.13,-.3,.42,.12,.26,10,'x');k.cyl(C.black,0,-.3,.5,.075,.07,10,'z');k.glow(G.cyan,0,-.325,.572,.07,.05,.01);
}
// Точки маршрута: время, x, y, z, поворот, зависает ли. Между ними скорость не рвётся.
const TRIP=36.5,ROUTE=[[0,-5.62,5,3.92,0,1],[4.4,-5.62,5,3.92,0,1],[6.2,-4.44,4.7,3.8,0,1],[10.2,-4.44,4.7,3.8,0,1],[13.4,0,6,4.4,1.45,0],[16,4.1,6.3,1,2.6,0],[18.8,4.7,5.5,-3.2,PI,1],[23,4.7,5.5,-3.2,PI,1],[26.4,2.6,7.9,-5,4.5,0],[29.6,-1.5,8.4,-3.6,5,0],[33,-5,7,-.2,5.9,0],[TRIP,-5.62,5,3.92,tau,1]];
// Что проверяет: начало, конец, высота верха груза, ширина луча, ход вперёд-назад.
const SCANS=[[.7,4.1,2.2,1.15,1.15],[6.7,9.9,1.16,1.15,1.15],[19.3,22.7,2.93,1.9,1.5]];
const slope=ROUTE.map((p,i)=>[1,2,3,4].map(k=>p[5]?0:(ROUTE[i+1][k]-ROUTE[i-1][k])/(ROUTE[i+1][0]-ROUTE[i-1][0])));
function fly(t,out){
 t=wrap(t,TRIP);let i=0;while(ROUTE[i+1][0]<=t)i++;const a=ROUTE[i],b=ROUTE[i+1],d=b[0]-a[0],u=(t-a[0])/d,v=u*u,w=v*u;
 for(let k=0;k<4;k++)out[k]=(2*w-3*v+1)*a[k+1]+(w-2*v+u)*d*slope[i][k]+(3*v-2*w)*b[k+1]+(w-v)*d*slope[i+1][k];return out;
}
function quad(){
 const body=piece('quad',hull),here=[0,0,0,0],next=[0,0,0,0],SIZE=1.18;body.scale.setScalar(SIZE);
 const props=ROTORS.map(([x,z])=>{const p=piece('rotor',k=>{for(let i=0;i<3;i++){k.at(0,0,0,i*tau/3);k.face(C.dark2,[[.03,.03,.04],[.43,.01,.05],[.43,.03,-.02],[.03,.05,-.04]]);k.face(C.dark2,[[.03,.05,-.04],[.43,.03,-.02],[.43,.01,.05],[.03,.03,.04]])}k.home();k.cyl(C.orange,0,0,0,.045,.08,6)});p.position.set(x,.35,z);body.add(p);return p});
 body.add(film('blur',f=>{for(const [x,z] of ROTORS)for(let i=0;i<14;i++){const a=i*tau/14,b=(i+1)*tau/14;f([x,.385,z,.25],[x+.44*cos(a),.385,z+.44*sin(a),1],[x+.44*cos(b),.385,z+.44*sin(b),1])}},blur));
 const fan=film('fan',f=>{const n=6;for(let i=0;i<n;i++){const a=-.5+i/n,b=-.5+(i+1)/n,q=x=>.25+.75*(1-abs(x)*2);f([0,0,0,.9],[a,-1,0,q(a)*.55],[b,-1,0,q(b)*.55])}},haze),
  mark=film('mark',f=>{const n=6;for(let i=0;i<n;i++)for(const s of [-1,1]){const a=-.5+i/n,b=-.5+(i+1)/n,q=x=>1-(abs(x)*2)**3;f([a,0,0,q(a)],[b,0,0,q(b)],[b,0,s,0]);f([a,0,0,q(a)],[b,0,s,0],[a,0,s,0])}},streak);
 return {body,fan,mark,live(t){
  fly(t,here);fly(t+.12,next);const vx=(next[0]-here[0])/.12,vz=(next[2]-here[2])/.12,s=sin(here[3]),c=cos(here[3]);
  // Наклон вперёд и в бок — от скорости, как у настоящего квадрокоптера.
  body.position.set(here[0],here[1]+.05*sin(t*1.7),here[2]);body.rotation.set(.085*(vx*s+vz*c),here[3],-.07*(vx*c-vz*s),'YXZ');props.forEach((p,i)=>{p.rotation.y=(i===0||i===3?1:-1)*t*19});
  const v=wrap(t,TRIP),q=SCANS.find(q=>v>q[0]&&v<q[1]);let power=0;
  if(q){const [a,b,top,wide,run]=q,k=(v-a)/(b-a),eye=body.position.y-.36*SIZE,ex=here[0]+.5*SIZE*s,ez=here[2]+.5*SIZE*c,z=here[2]-run*cos(PI*ease(k)),dz=z-ez,h=eye-top;
   power=ease(min(1,k/.2,(1-k)/.2));fan.position.set(ex,eye,ez);fan.rotation.x=-atan2(dz,h);fan.scale.set(wide,hypot(dz,h),1);mark.position.set(ex,top+.02,z);mark.scale.set(wide,1,.13)}
  haze.opacity=.2*power;streak.opacity=.6*power;fan.visible=mark.visible=power>.01;
 }};
}
const CRANE0=-3.35,CRANE1=3.35,YARD=[[.85,2.6],[2.2,2.6]];
// План склада: семь контейнеров, шесть ячеек у лифта. За круг один уезжает в свободную ячейку, другой выезжает на его место во дворе.
const schedule=(()=>{
 const turn=[0,4,2,3,1,5],list=[];let cells=[null,0,1,2,3,4],yard=[5,6];const first=JSON.stringify([cells,yard]);
 for(let n=0;n<420;n++){const f=turn[n%6],g=turn[(n+1)%6],y=n%2;list.push({f,g,y,cells:[...cells],yard:[...yard]});const a=yard[y];yard[y]=cells[g];cells[g]=null;cells[f]=a;if(n%6===5&&n%2&&JSON.stringify([cells,yard])===first)break}
 return list;
})();
const TINT=[C.gOlive,C.tan,C.blue,C.gOlive,C.red,C.tan,C.blue];
function reserveDepot(){
 const root=new T.Group();root.add(piece('bastion',bastion,false));
 const plate=sign('reserve',3.9,.72);plate.position.set(M,5.44,FR+.285);root.add(plate);
 const gantry=piece('gantry',k=>{
  for(const x of [CRANE0,CRANE1]){for(const s of [-1,1]){k.box(C.dark2,x,.1,s*.95,.42,.34,.62,.05);k.glow(G.cyan,x,.22,s*1.265,.24,.08,.02);
    k.at(x,.4,s*.95,0,-s*.2);k.box(C.yellow,0,0,0,.34,3.05,.36,.06);for(let i=0;i<3;i++)k.box(C.dark,0,.12+i*.22,0,.36,.1,.38);k.home()}
   k.box(C.yellow,x,1.55,0,.22,.2,1.25);k.box(C.yellow,x,3.3,0,.52,.5,1.05,.12)}
  for(const s of [-.3,.3])k.box(C.yellow,(CRANE0+CRANE1)/2,3.42,s,CRANE1-CRANE0,.34,.2,.03);k.box(C.dark,(CRANE0+CRANE1)/2,3.72,0,CRANE1-CRANE0-.8,.07,.34)});
 const trolley=piece('trolley',k=>{k.box(C.dark,0,3.34,0,.85,.56,1.05,.1);k.glow(G.cyan,0,3.52,.535,.44,.12,.02);k.glow(G.amber,.43,3.52,0,.02,.12,.44);k.box(C.dark2,0,3.22,0,.5,.14,.5)});
 const ropes=piece('ropes',k=>{for(const x of [-.2,.2])for(const z of [-.3,.3])k.rod(C.black,[x,-1,z],[x,0,z],.03,4)}),grip=piece('grip',k=>{k.box(C.dark,0,.16,0,.52,.2,.72,.04);for(const x of [-.46,.46])k.box(C.yellow,x,.02,0,.12,.16,1.62);for(const z of [-.74,0,.74])k.box(C.yellow,0,.02,z,.95,.14,.12);for(const x of [-.5,.5])for(const z of [-.72,.72])k.box(C.dark,x,-.18,z,.08,.24,.14)});
 const lift=piece('lift',k=>{k.box(C.yellow,0,-.16,0,1.16,.14,1.66,.03);k.box(C.dark,0,-.03,0,.8,.03,1.5);for(const s of [-.56,.56]){k.box(C.yellow,s,-.3,-.84,.1,1.3,.1);k.box(C.yellow,s,-.3,.86,.08,.5,.08)}k.box(C.yellow,0,.9,-.84,1.2,.1,.1);k.glow(G.cyan,0,-.13,.835,.5,.07,.02)}),fork=piece('fork',k=>{for(const z of [-.42,.42])k.box(C.steel,0,-.03,z,.92,.045,.22)});
 const arrows=piece('arrows',k=>{for(let i=0;i<7;i++)for(const s of [-1,1])k.glow(G.cyan,M+s*.662,.45,-.6+i*.8,.012,.09,.3)});
 const guard=piece('guard',k=>{k.box(C.dark,0,.16,0,.6,.26,.8,.1);k.box(C.orange,0,.34,0,.62,.07,.82);k.cyl(C.dark,0,.42,-.1,.13,.3,8);k.box(C.dark2,0,.7,-.1,.36,.2,.26,.04);k.glow(G.cyan,0,.76,.035,.26,.07,.02);k.glow(G.amber,0,.9,-.14,.1,.08,.1);for(const x of [-.32,.32])for(const z of [-.24,.24])k.cyl(C.black,x-.06,.17,z,.13,.12,8,'x')});
 const flyer=quad();
 const fans=[[2.02,-4.9],[2.02,-3.45]].map(([x,z],i)=>{const f=piece('fan',blades);f.position.set(M+x,6.2,z);root.add(f);return f});
 const boxes=TINT.map(c=>{const m=piece('unit'+c,k=>crate(k,c,W,H,D,6));root.add(m);return m});
 root.add(gantry,trolley,ropes,grip,lift,fork,arrows,guard,flyer.body,flyer.fan,flyer.mark);
 const LOOP=36,TOP=2.85,ROLL=[M,4.45],at=g=>[M+(g%2?1:-1)*SIDE,LEVEL[floor(g/2)]],memo=new Map();
 // Все дорожки одного круга: кран, лента, лифт. Считаются один раз на сочетание ячеек.
 function tracks({f,g,y}){
  const id=f+'/'+g+'/'+y;if(memo.has(id))return memo.get(id);
  const [x,z]=YARD[y],[rx,rz]=ROLL,[fx,fy]=at(f),[gx,gy]=at(g),low=.13+H,on=.6+H,o={fx,fy,gx,gy,x,z};
  o.crane=[[0,1,2.6,TOP],[1.4,x,z,TOP],[2.6,x,z,low],[3,x,z,low],[4.2,x,z,TOP],[6.4,rx,rz,TOP],[7.4,rx,rz,on],[7.8,rx,rz,on],[8.8,rx,rz,TOP],[11.5,-.2,1.1,TOP],[15,2.3,.9,2.3],[17,2.3,.9,TOP],[21,.4,3.6,TOP],[26,rx,rz,TOP],[28.8,rx,rz,TOP],[29.7,rx,rz,on],[30.1,rx,rz,on],[31.1,rx,rz,TOP],[33,x,z,TOP],[34.1,x,z,low],[34.5,x,z,low],[35.4,x,z,TOP],[36,1,2.6,TOP]];
  o.inn=[[8,rz],[13,RZ]];o.lift=[[0,.6],[13.3,.6],[15.5,fy],[18.2,fy],[20,gy],[22.4,gy],[24.2,.6]];o.out=[[24.2,RZ],[28.9,rz]];
  o.fork=[[15.5,M],[17.1,fx],[18.1,M],[19.9,M],[20.8,gx],[22.3,M]];memo.set(id,o);return o;
 }
 const put=(m,x,y,z)=>{m.position.set(x,y,z)},beat=[[0,-1.6],[1.6,-1.6],[7,4.7],[9,4.7],[15,-1.6]];
 root.live=t=>{
  const s=schedule[wrap(floor(t/LOOP),schedule.length)],u=wrap(t,LOOP),o=tracks(s);play(o.crane,u);const cx=cell[0],cz=cell[1],cy=cell[2];
  gantry.position.z=cz;trolley.position.set(cx,0,cz);grip.position.set(cx,cy,cz);ropes.position.set(cx,3.3,cz);ropes.scale.y=max(.05,3.3-cy-.3);
  const ly=one(o.lift,u),fx=one(o.fork,u);lift.position.set(M,ly,RZ);fork.position.set(fx,ly,RZ);
  const a=s.yard[s.y],b=s.cells[s.g],inn=one(o.inn,u),out=one(o.out,u);
  s.yard.forEach((id,i)=>{if(id!==a)put(boxes[id],YARD[i][0],.13,YARD[i][1])});s.cells.forEach((id,i)=>{if(id!==null&&id!==b)put(boxes[id],...at(i),RZ)});
  if(u<2.8)put(boxes[a],o.x,.13,o.z);else if(u<7.6)put(boxes[a],cx,cy-H,cz);else if(u<13.3)put(boxes[a],M,.6,inn);else if(u<17.1)put(boxes[a],fx,ly,RZ);else put(boxes[a],o.fx,o.fy,RZ);
  if(u<20.8)put(boxes[b],o.gx,o.gy,RZ);else if(u<24.2)put(boxes[b],fx,ly,RZ);else if(u<29.9)put(boxes[b],M,.6,out);else if(u<34.3)put(boxes[b],cx,cy-H,cz);else put(boxes[b],o.x,.13,o.z);
  // Огни ленты бегут туда, куда едет груз.
  arrows.position.z=u<18?-wrap(inn*-1,.8):wrap(out,.8);
  // Охранный робот: выехал из ворот, осмотрелся, вернулся.
  const v=wrap(t+4,24),gz=one(beat,v),turn=v<7?0:v<9?ease((v-7)/2)*PI:v<15?PI:0;guard.position.set(3.95+.85*ease(max(0,min(1,(gz+.4)/2.6))),0,gz);guard.rotation.y=turn;
  flyer.live(t);
  fans.forEach((f,i)=>{f.rotation.y=t*(3+i*.7)});letter('reserve');
 };
 return root;
}
function blades(k){for(let i=0;i<4;i++){k.at(0,0,0,i*PI/2);k.face(C.steel,[[.06,.02,.1],[.44,.0,.16],[.44,.05,-.06],[.06,.05,-.08]]);k.face(C.steel,[[.06,.05,-.08],[.44,.05,-.06],[.44,.0,.16],[.06,.02,.1]])}k.home();k.cyl(C.dark,0,0,0,.1,.09,8)}
const K=4.72/12.9;
export function depot(key){
 const body=key==='warehouse:1'?reserveDepot():mainDepot(),out=new T.Group();body.scale.setScalar(K);out.add(body);out.name=key;out.animateParts=t=>body.live(t);out.animateParts(0);return out;
}
export const start=()=>dress('warehouse',depot);
