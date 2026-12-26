import {THREE as T} from './core.js';
import {CONFIG as C} from './map-config.js';
import {modelKit} from './model-kit.js';
import {clearOf,layout,random,radii,tau} from './desert-layout.js';
import {winter,frostGeometry} from './winter.js';
import {POSTS,crown,TREE,TREE_SCALE} from './map-winter.js';

const {sin,cos,PI}=Math,cache=new Map();
const sandstone=winter?[0x66727f,0x7c8996,0x5d6975,0x74818d]:[0xcc7540,0xe39252,0xc4703f,0xe09a5f];
export function shape(kind,detail){
 const id=kind+detail;
 if(cache.has(id))return cache.get(id);
 const kit=modelKit(detail),{fine,mid,face,shell,rod,box}=kit;
 const rnd=random(C.seed+kind.charCodeAt(0)*107+kind.length*23);
 const ray=(x,y,z,a,r)=>[x+r*cos(a),y,z+r*sin(a)];
 const ring=(x,y,z,rx,rz,n=7,phase=0)=>Array.from({length:n},(_,i)=>[x+rx*cos(phase-i*tau/n),y,z+rz*sin(phase-i*tau/n)]);
 function stone(x,z,r,c=0xd5854c){
  const base=ring(x,.006,z,r,r*.74,5,.2),peak=[x+r*.22,r*.63,z];
  for(let i=0;i<5;i++)face(c,[base[i],base[(i+1)%5],peak],.78+i*.11,.78);
 }
 function stack(x,z,r,h,count,variant){
  const n=mid?7:5,phase=rnd(),profile=Array.from({length:n},(_,i)=>{
   const a=phase-i*tau/n,k=.84+rnd()*.16;
   return [r*k*cos(a),r*k*sin(a)*(.7+.09*(variant%3))];
  });
  for(let i=0;i<count;i++){
   const y=i*h/count,rise=h/count,scale=1-i*.145;
   const a=x+i*.074*r*cos(variant),b=z+i*.095*r*sin(variant);
   const rim=(y,k)=>profile.map(([u,v])=>[a+u*k,y+.07*v,b+v*k]);
   const toe=rim(i?y-.024:-.135,scale),lip=rim(y+rise*.79,scale*.993),top=rim(y+rise,scale*.88);
   const c=sandstone[(i+variant)%4];
   for(let j=0;j<n;j++){
    const q=(j+1)%n,shade=.85+.23*cos(phase-(j+.5)*tau/n+1.98);
    face(c,[toe[j],toe[q],lip[q],lip[j]],shade,.59);
    face(winter?0x9fb0c0:0xf1aa67,[lip[j],lip[q],top[q],top[j]],shade+.2);
   }
   face(winter?0xdfeaf5:i===count-1?0xf1ad6a:0xe39955,top,1.03);
  }
 }
 function tuft(x,z,r,green){
  const n=fine?13:mid?9:6;
  for(let j=0;j<n;j++){
   const a=tau*j/n,k=r*(.48+rnd()*.52),d=r*(.12+rnd()*.23),w=k*.146;
   const b=ray(x,.014,z,a,d),tip=ray(x,k*(.53+rnd()*.44),z,a,d+.37*k);
   const c=(green?[0x9eac56,0x84904e,0x899b64]:[0xffca4b,0xd7a441,0xf3c057])[j%3];
   face(c,[[b[0]+sin(a)*w,b[1],b[2]-cos(a)*w],[b[0]-sin(a)*w,b[1],b[2]+cos(a)*w],tip],1.2,.33);
  }
 }
 function canopy(x,y,z,w,h,c){
  const bottom=ring(x,y-h*.26,z,w*.78,w*.63,7),edge=ring(x,y,z,w,w*.79,7);
  shell(c,[bottom,edge],false);
  for(let j=0;j<7;j++)face(c,[edge[j],edge[(j+1)%7],[x-w*.14,y+h*.57,z]],.94+.16*cos(j),.92);
 }
 function palm(x,z,h,a){
  const P=t=>ray(x,h*t,z,a,.43*sin(t*2.19));
  const segments=fine?7:4;
  for(let j=0;j<segments;j++){
   const t=j/segments;
   rod(j%2?0xa4632e:0x90502a,P(t),P((j+1)/segments),.112-.048*t,5);
   if(fine)rod(0x623e22,P(t),P(t+.024),.118-.048*t,5);
  }
  const [bx,by,bz]=P(1);
  kit.fx=[2,h,a,0];
  const n=fine?10:mid?8:6;
  for(let j=0;j<n;j++){
   const angle=a+j*tau/n,length=.758+rnd()*.344,up=j%2?.26:.49;
   const crown=ray(bx,by+up,bz,angle,length*.51);
   const tip=ray(bx,by+up-.526,bz,angle,length);
   for(const s of [-1,1]){
    const edge=ray(crown[0],crown[1]-.117,crown[2],angle+s*PI/2,.179);
    const c=s===1?(j%2?0x749636:0x91ad3c):0x55792c;
    face(c,[P(1),edge,crown],1.07,.64);
    face(c,[crown,edge,tip],1.19,.87);
   }
  }
  kit.fx=[0,0,0,0];
 }
 // Зима: ели вместо акаций и пальм, замёрзшие озёра, сугробы и снеговики в касках.
 function fir(x,z,h,a=0){
  rod(0x4d3a30,[x,0,z],[x,h*.26,z],h*.045,5);
  const tiers=fine?5:mid?4:3,n=fine?9:mid?7:6;
  for(let i=0;i<tiers;i++){
   const t=i/tiers,y=h*(.17+t*.66),r=h*.34*(1-t*.8),top=[x,y+h*(.34-.07*t),z];
   const low=ring(x,y,z,r,r,n*2,a+i).map((p,j)=>j%2?[x+(p[0]-x)*.72,p[1]+h*.035,z+(p[2]-z)*.72]:p);
   for(let j=0;j<n*2;j++){
    const p=low[j],q=low[(j+1)%(n*2)],m=k=>[top[0]+(k[0]-top[0])*.62,top[1]+(k[1]-top[1])*.62,top[2]+(k[2]-top[2])*.62],P=m(p),Q=m(q);
    const s=.86+.3*sin(a+i+j*tau/(n*2)+.7);
    face(j%2?0x2f5f55:0x3a7263,[p,q,Q,P],s,.8);face(0xe9f2fb,[P,Q,top],s*.35+.72);
   }
  }
 }
 function mound(x,z,w,d,h,n=fine?14:mid?10:7){
  const phase=rnd()*3,R=Array.from({length:n},()=>.82+rnd()*.3),lay=[[1,.0],[.86,.45],[.55,.83],[.2,1]].map(([k,y])=>Array.from({length:n},(_,i)=>{const q=phase-i*tau/n;return [x+w*k*R[i]*cos(q),y*h+.008,z+d*k*R[i]*sin(q)]}));
  for(let l=1;l<lay.length;l++)for(let i=0;i<n;i++){const j=(i+1)%n,s=.93+.07*cos(phase-(i+.5)*tau/n+2);face([0xd5e4f3,0xe6f0fa,0xf6faff][l-1],[lay[l-1][i],lay[l-1][j],lay[l][j],lay[l][i]],s,l===1?.93:1)}
  face(0xffffff,lay[3],1);
 }
 function ball(x,y,z,r){
  const n=fine?14:mid?10:7,m=fine?7:5,L=Array.from({length:m+1},(_,i)=>{const t=-PI/2+PI*i/m;return Array.from({length:n},(_,j)=>{const q=-j*tau/n;return [x+r*cos(t)*cos(q),y+r*sin(t),z+r*cos(t)*sin(q)]})});
  for(let i=0;i<m;i++)for(let j=0;j<n;j++){const q=(j+1)%n,u=(i+.5)/m;face(0xf4f9ff,[L[i][j],L[i][q],L[i+1][q],L[i+1][j]],.66+.36*u+.08*sin(-(j+.5)*tau/n+.8),1)}
 }
 // Фонарь-леденец: полосатый столбик, стеклянная голова, шапка снега.
 function lamp(x,z,k){
  const n=mid?6:4,seg=fine?9:6;mound(x,z,.42*k,.36*k,.13*k);
  for(let i=0;i<seg;i++)rod(i%2?0xf6fafd:0xd0222b,[x,2.05*k*i/seg,z],[x,2.05*k*(i+1)/seg,z],.075*k,n);
  rod(0x2b323a,[x,2.02*k,z],[x,2.12*k,z],.17*k,n);rod(0xffdc8a,[x,2.12*k,z],[x,2.5*k,z],.16*k,n);rod(0x2b323a,[x,2.5*k,z],[x,2.58*k,z],.22*k,n);
  const r=(y,q)=>ring(x,y*k,z,q*k,q*k,mid?8:5);shell(0xf6faff,[r(2.56,.25),r(2.66,.22),r(2.76,.1)]);
  if(mid)for(const s of [-1,1])face(0xd0222b,[[x,1.72*k,z+.09*k],[x+s*.26*k,1.86*k,z+.12*k],[x+s*.26*k,1.6*k,z+.12*k]],1.05,.85);
 }
 if(kind==='lantern'){
  lamp(0,0,1);
 }else if(kind==='xtree'){
  // Главная ёлка: ярусы с заснеженными лапами, шары, звезда, подарки и сугроб под ней.
  mound(0,0,2.5,2.3,.34,mid?22:12);rod(0x4d3a30,[0,0,0],[0,1.3,0],.26,8);
  const n=fine?11:mid?9:7;
  crown.forEach(([y,r,top],i)=>{
   const low=ring(0,y,0,r,r,n*2,i*.5).map((p,j)=>j%2?[p[0]*.8,p[1]+.2,p[2]*.8]:p),peak=[0,top,0];
   for(let j=0;j<n*2;j++){
    const p=low[j],q=low[(j+1)%(n*2)],m=k=>[k[0]*.42,k[1]+(top-k[1])*.52,k[2]*.42],P=m(p),Q=m(q),s=.9+.27*sin(i*.5-j*tau/(n*2)+.9);
    face(j%2?0x1f6a4c:0x2a805c,[p,q,Q,P],s,.72);face(j%2?0xe9f2fb:0x2f8a64,[P,Q,peak],j%2?s*.3+.76:s,1);
    // Снег на кончиках лап.
    if(!(j%2)){const v=low[(j+n*2-1)%(n*2)],to=(u,k)=>[(p[0]+(u[0]-p[0])*k)*1.03,p[1]+(u[1]-p[1])*k+.03,(p[2]+(u[2]-p[2])*k)*1.03],up=to(P,.62);face(0xf4f9ff,[to(v,.72),to(p,0),up],s*.25+.8);face(0xf4f9ff,[to(p,0),to(q,.72),up],s*.25+.86)}
   }
   if(mid)for(let j=0;j<n;j++){const [x,,z]=ring(0,0,0,r*.9,r*.9,n,i*.5+.28)[j],c=[0xe02634,0xf2b63a,0x2f7fe0,0xd9e4ee][(j+i)%4],h=y+.02,b=.115;
    const L=ring(x,h,z,b,b,fine?7:5);for(let q=0;q<L.length;q++){const w=L[(q+1)%L.length],s=.85+.3*cos(q*1.1);face(c,[L[q],w,[x,h+b,z]],s+.2);face(c,[w,L[q],[x,h-b,z]],s-.12)}}
  });
  // Звезда на макушке: два объёмных бока.
  const Y=TREE+.36,pt=j=>{const a=j*PI/5,r=j%2?.24:.6;return [r*sin(a),Y+r*cos(a),0]};
  for(const turn of [0,1])for(const s of [-1,1])for(let j=0;j<10;j++){const w=p=>turn?[p[2],p[1],p[0]]:p,A=w(pt(j)),B=w(pt((j+1)%10)),M=w([0,Y,s*.17]);face(j%2?0xffd24a:0xffe98a,s>0?[A,M,B]:[A,B,M],1.12,1.02)}
  for(const [a,r,w,c,b] of [[.5,1.5,.42,0xd3202c,0xf2c04c],[1.15,1.62,.32,0x2566c8,0xf4f8fc],[1.75,1.45,.38,0x1f8a4c,0xe02634],[2.6,1.6,.34,0xf0f4f8,0xd3202c],[-.25,1.62,.3,0x8a3fc0,0xf2c04c]]){
   const x=r*cos(a),z=r*sin(a);box(c,x,.3+w/2,z,w,w*.85,w,.02);box(b,x,.3+w/2,z,w*.22,w*.9,w*1.04,.01);box(b,x,.3+w/2,z,w*1.04,w*.9,w*.22,.01);
  }
 }else if(winter&&kind==='snowman'){
  mound(0,0,.95,.8,.16);ball(0,.5,0,.52);ball(0,1.17,0,.37);ball(0,1.68,0,.27);
  rod(0xf08025,[0,1.68,.24],[0,1.65,.58],.05,5);
  for(const s of [-1,1]){rod(0x1c2024,[s*.1,1.76,.22],[s*.1,1.76,.28],.035,5);rod(0x5a4030,[s*.3,1.25,0],[s*.82,1.55,.1],.035,4);rod(0x5a4030,[s*.66,1.45,.07],[s*.78,1.33,.16],.024,4)}
  for(const y of [1.02,1.17,1.32])rod(0x1c2024,[0,y,.33],[0,y,.39],.035,5);
  // Шарф и армейская каска.
  const scarf=(y,k)=>ring(0,y,0,.3*k,.3*k,10);shell(0xd23b34,[scarf(1.4,1),scarf(1.46,1.12),scarf(1.52,.92)],false);
  face(0xd23b34,[[.1,1.44,.3],[.27,1.42,.24],[.31,1.02,.36],[.14,1.02,.4]],1.05,.8);
  shell(0x57683d,[ring(0,1.8,0,.36,.38,10),ring(0,1.9,0,.31,.32,10),ring(0,2.03,0,.2,.2,10),ring(0,2.08,0,.05,.05,10)]);
 }else if(winter&&kind==='acacia'){
  fir(0,0,3.5,.4);if(mid)fir(1.02,.55,2.05,1.7);mound(.3,.2,1.35,1,.14);
 }else if(winter&&kind==='grass'){
  mound(0,0,.68,.45,.2);
 }else if(winter&&kind==='shrub'){
  mound(0,0,.85,.6,.32);if(mid)mound(.5,.3,.45,.36,.2);
 }else if(winter&&kind==='pond'){
  const n=fine?26:16,R=j=>{const a=j*tau/n;return [cos(a)*2.74*(1+.106*sin(a*3)+.059*cos(a*5)),sin(a)*1.797*(1+.106*sin(a*3)+.059*cos(a*5))]},shore=(i,k,y)=>[R(i%n)[0]*k,y,R(i%n)[1]*k];
  for(let i=0;i<n;i++){
   face(0xf0f6fd,[shore(i,1.2,.012),shore(i+1,1.2,.012),shore(i+1,1.02,.12),shore(i,1.02,.12)],.96);
   face(0xbcd3e6,[shore(i,1.02,.12),shore(i+1,1.02,.12),shore(i+1,.95,.03),shore(i,.95,.03)],.85);
   face(0x86bfdc,[shore(i,.97,.034),shore(i+1,.97,.034),[0,.034,0]],.86,1.18);
   if(i%4===0)mound(R(i)[0]*1.12,R(i)[1]*1.12,.5+rnd()*.4,.36,.24);
  }
  for(let i=0;i<(mid?9:4);i++){let a=rnd()*tau,x=rnd()*1.2-.6,z=rnd()*.7-.35;for(let j=0;j<3;j++){a+=rnd()*.9-.45;const L=.3+rnd()*.55,u=x+L*cos(a),v=z+L*.66*sin(a),w=.018;face(0xf2faff,[[x-w*sin(a),.04,z+w*cos(a)],[u-w*sin(a),.04,v+w*cos(a)],[u+w*sin(a),.04,v-w*cos(a)],[x+w*sin(a),.04,z-w*cos(a)]],1);x=u;z=v}}
  for(const a of POSTS)lamp(3.05*cos(a),2.25*sin(a),.62);
  for(const [i,a] of [2.68,3.25,3.81,4.56,5.18,5.88,.637].entries())fir(2.9*cos(a),2.2*sin(a),[1.9,2.5,1.6,3,2.1,2.7,1.5][i],a);
 }else if(kind.startsWith('slab')){
  const v=Number(kind.at(-1)),big=v===3;
  stack(-.17,0,big?1.53:1.08+.08*v,[.67,1.18,.94,1.973][v],mid?2+v%3:2,v);
  stack(1.027,.322,.641,big?.863:.431,2,(v+1)%4);
  if(mid)stack(-.86,.67,.55,.39,2,2);
  for(let i=0;i<(fine?17:mid?8:3);i++){
   const a=i*2.36,r=1.19+rnd()*.663;
   stone(r*cos(a),r*.758*sin(a),.047+.122*rnd());
  }
  if(mid)tuft(.4,.997,.481,true);
 }else if(kind==='ridge'){
  for(let j=0;j<6;j++)stack((j-2.5)*1.327,sin(j)*.384,.94+sin(j*.7)*.27,.7+sin(j*.63)*.706,2+(mid&&j===3?1:0),j%4);
  for(let i=0;i<(fine?30:10);i++)stone((rnd()-.5)*8.83,(rnd()<.5?-1:1)*(.73+.66*rnd()),.048+.168*rnd());
  if(mid)for(let j=-1;j<=1;j++)tuft(j*2.724,.96,.51,j!==1);
 }else if(kind==='shrub'){
  for(let i=0;i<(mid?6:3);i++){
   const a=i*2.4;
   canopy(cos(a)*.219,.19+rnd()*.12,sin(a)*.212,.263,.32,i%2?0x868f53:0x979c5e);
  }
  if(mid)tuft(0,0,.63,true);
 }else if(kind==='grass'){
  tuft(0,0,.643,false);
  if(mid)tuft(.287,.16,.419,true);
 }else if(kind==='path'){
  const n=fine?17:mid?10:6;
  for(let j=0;j<n;j++)stone(.587*(rnd()-.5),.544*(rnd()-.5),.034+.067*rnd(),[0xf7d295,0xedbf82,0xffdfa8,0xd5985a][j%4]);
 }else if(kind==='acacia'){
  rod(0x804629,[0,0,0],[.126,.926,-.051],.089,6);
  for(let j=0;j<5;j++){
   const a=tau*j/5,p=ray(.1,1.219,0,a,.39),q=ray(0,1.651+.156*sin(a),0,a,.84);
   rod(0x75432a,[.106,.827,-.033],p,.058);rod(0x75432a,p,q,.037);
   canopy(...q,.876,.531,j%2?0x78862f:0x77833c);
   if(mid)canopy(q[0]+.1,q[1]+.166,q[2]+.038,.647,.388,0x93a43e);
  }
  canopy(0,1.991,0,1.12,.531,0x9aa944);
 }else if(kind==='pond'){
  const n=fine?26:16;
  const coast=Array.from({length:n},(_,j)=>{
   const a=j*tau/n,r=1+.106*sin(a*3)+.059*cos(a*5);
   return [cos(a)*2.74*r,sin(a)*1.797*r];
  });
  const shore=(i,k,y)=>[coast[i%n][0]*k,y,coast[i%n][1]*k];
  for(let i=0;i<n;i++){
   face(0xbbad52,[shore(i,1.19,.013),shore(i+1,1.19,.013),[0,.013,0]],.991,.92);
   kit.fx=[1,0,0,0];
   face(0x54d4bd,[shore(i,.97,.036),shore(i+1,.97,.036),[0,.036,0]],.54,2.29);
   kit.fx=[0,0,0,0];
   const [x,,z]=shore(i,1.046,0);
   stone(x,z,.123+.258*rnd(),i%2?0xd88549:0xe1a35c);
   if(mid||i%2===0)tuft(x-.16,z+.116,.417+.32*rnd(),i%3!==0);
  }
  for(const [i,a] of [2.68,3.25,3.81,4.56,5.18,5.88,.637].entries()){
   palm(2.536*cos(a),1.91*sin(a),[1.709,2.21,1.41,2.846,1.8,2.493,1.14][i],a);
  }
 }else if(kind==='wreck'){
  box(0xb46534,0,.395,0,1.84,.69,.951,.077);
  box(0x57473a,.137,.836,0,.95,.317,.786,.079);
  for(const a of [-1,1])for(const b of [-1,1])rod(0x393339,[a*.602,.238,b*.377],[a*.602,.238,b*.617],.246,7);
 }
 const geo=kit.finish();if(winter&&/^(slab|ridge|wreck|path)/.test(kind))frostGeometry(geo);
 cache.set(id,geo);
 return geo;
}

// Фонари вдоль троп: через равные промежутки, то с одной стороны, то с другой, и только где свободно.
function lanterns(list){
 const out=[];let k=0;
 for(const p of list)if(p.kind==='path'&&++k%19===10){
  const s=(k%38===10?1:-1)*1.15,q={kind:'lantern',x:p.x+s*sin(p.angle),z:p.z+s*cos(p.angle),scale:.9,level:0,angle:0};
  if(!list.some(o=>o.kind!=='path'&&Math.hypot(o.x-q.x,o.z-q.z)<radii[o.kind]*o.scale+.5))out.push(q);
 }
 return out;
}

// One instanced draw for each visible prototype across all streamed chunks.
export function desert(world){
 const time={value:0},material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 material.onBeforeCompile=shader=>{
  shader.uniforms.desertTime=time;
  shader.vertexShader='attribute vec4 action; uniform float desertTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    if(action.x==1.){
     vColor.rgb*=1.+.055*sin(position.x*3.6+position.z*1.7+desertTime*.97);
    }else if(action.x==2.){
     transformed.x+=.073*sin(desertTime*1.26+action.z)*smoothstep(action.y-.31,action.y+.48,position.y);
     transformed.z+=.041*cos(desertTime+action.z+position.x);
    }`);
 };
 const chunks=new Map(),meshes=new Map(),matrix=new T.Matrix4();
 function batch(kind,detail,count){
  const id=kind+detail;
  let m=meshes.get(id);
  if(!m||count>m.instanceMatrix.count){
   if(m){m.removeFromParent();m.dispose()}
   const max=2**Math.ceil(Math.log2(Math.max(8,count)));
   m=new T.InstancedMesh(shape(kind,detail),material,max);
   m.name='desert-'+kind;m.frustumCulled=false;
   m.instanceMatrix.setUsage(T.DynamicDrawUsage);
   meshes.set(id,m);world.add(m);
  }
  return m;
 }
 let lastKey='',lastObjects=null,shown=new Map(),tree=null,treeRev=-1,crowd=[];
 // Место главной ёлки: ближайшее к центру карты, где она никому не мешает. Стоит, пока место свободно.
 function plant(objects,size){
  const fits=p=>clearOf(p,objects)&&!objects.some(o=>Math.hypot(o.x-p.x,o.y-p.z)<8.5),put=(x,z)=>({kind:'xtree',x,z,scale:TREE_SCALE,angle:0,level:0});
  // Сначала ищем место, где высокая ёлка не закроет базу за собой.
  const open=p=>!objects.some(o=>{const u=o.x-p.x,v=o.y-p.z,far=.218*u+.976*v;return Math.abs(.976*u-.218*v)<6&&far<0&&far>-19});
  if(tree&&fits(tree)&&open(tree))return;
  tree=null;for(const strict of [1,0])for(let i=0;i<(strict?420:260)&&!tree;i++){const r=1.15*Math.sqrt(i),a=i*2.39996,p=put(size/2+r*cos(a),size/2+r*sin(a));if(fits(p)&&(!strict||open(p)))tree=p}
 }
 function draw(x,z,width,span,yaw,detail,objects,t,revision,size){
  time.value=t;
  const halfX=width/2,halfZ=span/(2*.78),cs=cos(yaw),sn=sin(yaw);
  const edge=C.chunk,extentX=halfX*Math.abs(cs)+halfZ*Math.abs(sn)+9,extentZ=halfZ*Math.abs(cs)+halfX*Math.abs(sn)+9;
  // Reuse visibility lists between sub-cell gestures. The overscan covers
  // translation and angular quantization even at the largest map scale.
  if(winter&&(treeRev!==revision||lastObjects!==objects)){treeRev=revision;const was=tree;plant(objects,size);crowd=tree?[...objects,{type:'xtree',x:tree.x,y:tree.z}]:objects;if(was!==tree)for(const c of chunks.values())c.rev=-1}
  const key=[Math.floor(x),Math.floor(z),Math.ceil(width),Math.ceil(span),Math.floor(yaw*40),detail,revision,size].join('/');
  if(key===lastKey&&lastObjects===objects)return;
  lastKey=key;lastObjects=objects;
  const visible=new Map();
  for(let i=Math.floor((x-extentX)/edge);i<=Math.floor((x+extentX)/edge);i++)
  for(let j=Math.floor((z-extentZ)/edge);j<=Math.floor((z+extentZ)/edge);j++){
   const id=i+','+j;
   let tile=chunks.get(id);
   if(!tile){
    tile={list:layout(i,j),rev:-1};
    // Снеговики на месте части сугробов: всегда одни и те же, у всех одинаковые.
    if(winter){let k=0;tile.list=tile.list.map(p=>p.kind==='grass'&&p.level<2&&(++k+i*3+j*5)%7===0?{...p,kind:'snowman',scale:.82,level:0,angle:.5*sin(i+j+k)}:p);tile.list.push(...lanterns(tile.list))}
    chunks.set(id,tile);
   }
   tile.used=t;
   if(tile.rev!==revision){
    const near=(winter?crowd:objects).filter(p=>p.x>=i*edge-14&&p.x<=(i+1)*edge+14&&p.y>=j*edge-14&&p.y<=(j+1)*edge+14);
    tile.clear=tile.list.filter(p=>clearOf(p,near));
    tile.rev=revision;
   }
   for(const p of tile.clear){
    const dx=p.x-x,dz=p.z-z,r=radii[p.kind]*p.scale+3.36;
    if(p.level>detail||Math.max(-p.x,-p.z,p.x-size,p.z-size)>19||Math.abs(cs*dx-sn*dz)>halfX+r||Math.abs(sn*dx+cs*dz)>halfZ+r+2.9)continue;
    if(!visible.has(p.kind))visible.set(p.kind,[]);
    visible.get(p.kind).push(p);
   }
  }
  if(tree){const dx=tree.x-x,dz=tree.z-z;if(Math.abs(cs*dx-sn*dz)<halfX+7&&Math.abs(sn*dx+cs*dz)<halfZ+18)visible.set('xtree',[tree])}
  shown=visible;
  if(chunks.size>96)for(const [id,c] of chunks)if(t-c.used>3)chunks.delete(id);
  for(const m of meshes.values())m.visible=false;
  const lod=span>82?0:span>49?Math.min(detail,1):detail;
  for(const [kind,list] of visible){
   const m=batch(kind,lod,list.length);
   m.count=list.length;m.visible=true;
   m.castShadow=detail===2&&!['grass','path','shrub','lantern'].includes(kind);
   for(let i=0;i<list.length;i++){
    const p=list[i],a=cos(p.angle)*p.scale,b=sin(p.angle)*p.scale;
    matrix.set(a,0,b,p.x,0,p.scale,0,0,-b,0,a,p.z,0,0,0,1);
    m.setMatrixAt(i,matrix);
   }
   m.instanceMatrix.needsUpdate=true;
  }
 }
 return {draw,seen:kind=>shown.get(kind)||[],dispose(){
  for(const m of meshes.values()){m.removeFromParent();m.dispose()}
  material.dispose();meshes.clear();chunks.clear();
 }};
}
