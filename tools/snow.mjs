// Рисует бесшовный снег со льдом для зимнего режима: node tools/snow.mjs КУДА — получатся файлы .rgba 1024×1024.
import fs from 'node:fs';
// ---------- земля: наст, перемётённый снег и голый лёд ----------
const rng=s=>()=>{s|=0;s=s+0x6d2b79f5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
// ice — сколько льда: 0 нет, 1 много. Картинка повторяется без шва.
function snowPixels(size,seed,ice=.5){
 const rnd=rng(seed),buf=new Uint8Array(size*size*4);
 const field=n=>{const v=Float32Array.from({length:n*n},rnd);return (x,y)=>{x=(x%1+1)%1*n;y=(y%1+1)%1*n;const a=Math.floor(x),b=Math.floor(y),f=smooth(x-a),g=smooth(y-b),i=a%n,j=(a+1)%n,p=b%n*n,q=(b+1)%n*n;return(v[p+i]*(1-f)+v[p+j]*f)*(1-g)+(v[q+i]*(1-f)+v[q+j]*f)*g}};
 const broad=field(4),mid=field(9),soft=field(22),grain=field(90),dust=field(200);
 // Трещины льда: границы ближайших точек.
 const N=15,pts=Array.from({length:N*N},(_,i)=>[(i%N+rnd()*.9)/N,(Math.floor(i/N)+rnd()*.9)/N]);
 const crack=(u,v)=>{let a=9,b=9;const cx=Math.floor(u*N),cy=Math.floor(v*N);for(let y=-1;y<2;y++)for(let x=-1;x<2;x++){const ix=(cx+x+N)%N,iy=(cy+y+N)%N,p=pts[iy*N+ix],dx=Math.abs(p[0]-u),dy=Math.abs(p[1]-v),d=Math.hypot(Math.min(dx,1-dx),Math.min(dy,1-dy))*N;if(d<a){b=a;a=d}else if(d<b)b=d}return b-a};
 const h=(u,v)=>broad(u,v)*1.5+mid(u,v)*.9+soft(u+.02*mid(v,u),v)*.42;
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const u=i/size,v=j/size,k=(j*size+i)*4,m=mid(u,v),b=broad(u,v),s=soft(u,v),g=grain(u,v),d=dust(u,v);
  // Свет слева сверху по высоте сугробов.
  const e=1.6/size,slope=(h(u+e,v+e)-h(u-e,v-e))*size/200;
  const wind=Math.cos(6.283*(7*v+2*u+.9*b+.5*m))*.5+.5;
  const l=slope*.17+(g-.5)*.022+(d-.5)*.022+wind**6*.03*(1-s),dim=smooth(-l*7+.12);
  let r=238+l*95-46*dim,G=245+l*70-25*dim,B=252+l*36-6*dim;
  const lake=smooth((.62*b+.3*m+.1*s-(.76-.24*ice))*13);
  if(lake>0){
   const w=crack((u+.012*s)%1,(v+.012*m)%1),vein=(1-smooth(w*9))*.8,deep=.35+.65*s,snowy=smooth((g*.5+s*.6-.62)*7)*.55;
   let R=104+38*deep+95*vein,Q=164+30*deep+66*vein,P=198+24*deep+42*vein;
   const glint=smooth((soft(u*1+.3,v*3)-.66)*6)*34;R+=glint;Q+=glint;P+=glint*.7;
   R+=(214-R)*snowy;Q+=(230-Q)*snowy;P+=(244-P)*snowy;
   r+=(R-r)*lake;G+=(Q-G)*lake;B+=(P-B)*lake;
  }
  if(d>.93&&g>.6){r+=22;G+=20;B+=14}
  buf[k]=Math.min(255,Math.max(0,r));buf[k+1]=Math.min(255,Math.max(0,G));buf[k+2]=Math.min(255,Math.max(0,B));buf[k+3]=255;
 }
 return buf;
}
for(const [name,seed,ice] of [['pad',31,.62],['ground',8,.25],['map',2026,.6]])fs.writeFileSync((process.argv[2]||'.')+'/'+name+'.rgba',snowPixels(1024,seed,ice));
