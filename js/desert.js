import {THREE as T} from './core.js';
import {CONFIG as C} from './map-config.js';
import {modelKit} from './model-kit.js';
import {clearOf,layout,random,radii,tau} from './desert-layout.js';

const {sin,cos,PI}=Math,cache=new Map();
const sandstone=[0xcc7540,0xe39252,0xc4703f,0xe09a5f];
function shape(kind,detail){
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
    face(0xf1aa67,[lip[j],lip[q],top[q],top[j]],shade+.2);
   }
   face(i===count-1?0xf1ad6a:0xe39955,top,1.03);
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
 if(kind.startsWith('slab')){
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
 const geo=kit.finish();
 cache.set(id,geo);
 return geo;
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
 let lastKey='',lastObjects=null;
 function draw(x,z,width,span,yaw,detail,objects,t,revision,size){
  time.value=t;
  const halfX=width/2,halfZ=span/(2*.78),cs=cos(yaw),sn=sin(yaw);
  const edge=C.chunk,extentX=halfX*Math.abs(cs)+halfZ*Math.abs(sn)+9,extentZ=halfZ*Math.abs(cs)+halfX*Math.abs(sn)+9;
  // Reuse visibility lists between sub-cell gestures. The overscan covers
  // translation and angular quantization even at the largest map scale.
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
    chunks.set(id,tile);
   }
   tile.used=t;
   if(tile.rev!==revision){
    const near=objects.filter(p=>p.x>=i*edge-14&&p.x<=(i+1)*edge+14&&p.y>=j*edge-14&&p.y<=(j+1)*edge+14);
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
  if(chunks.size>96)for(const [id,c] of chunks)if(t-c.used>3)chunks.delete(id);
  for(const m of meshes.values())m.visible=false;
  const lod=span>82?0:span>49?Math.min(detail,1):detail;
  for(const [kind,list] of visible){
   const m=batch(kind,lod,list.length);
   m.count=list.length;m.visible=true;
   m.castShadow=detail===2&&!['grass','path','shrub'].includes(kind);
   for(let i=0;i<list.length;i++){
    const p=list[i],a=cos(p.angle)*p.scale,b=sin(p.angle)*p.scale;
    matrix.set(a,0,b,p.x,0,p.scale,0,0,-b,0,a,p.z,0,0,0,1);
    m.setMatrixAt(i,matrix);
   }
   m.instanceMatrix.needsUpdate=true;
  }
 }
 return {draw,dispose(){
  for(const m of meshes.values()){m.removeFromParent();m.dispose()}
  material.dispose();meshes.clear();chunks.clear();
 }};
}
