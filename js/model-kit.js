// Map fortress. Build indexed, vertex-coloured geometry directly, without
// creating several hundred temporary meshes per building or per window.
import {THREE as T} from './core.js';
const {sin,cos,PI}=Math,tau=2*PI;
const stone=0xb9ae98,cap=0x6d7a45,olive=0x5b6b3e,slate=0x3a3d3f,
 iron=0x63635e,steel=0x92928b,black=0x22272c,gold=0xf2b72e,white=0xfff4da,
 cyan=0x2ee6d0,glass=0x087981,amber=0xffc13d,lamp=0xfff2a6,red=0xff3445;
const rgb=new Map();
export function modelKit(detail){
 const fine=detail===2,mid=detail>0;
 const pos=[],colors=[],motion=[],indices=[];
 let fx=[0,0,0,0],turn=0,ox=0,oz=0;
 const local=(x,z,a=0)=>{ox=x;oz=z;turn=a};
 const pt=(x,y,z)=>[ox+x*cos(turn)+z*sin(turn),y,oz+z*cos(turn)-x*sin(turn)];
 const lit=c=>[cyan,lamp,amber,red].includes(c);
 function face(c,points,light=1,fade=1){
  const first=pos.length/3;
  if(!rgb.has(c))rgb.set(c,new T.Color(c));
  const color=rgb.get(c);
  for(let i=0;i<points.length;i++){
   const v=points[i],f=(lit(c)?1:light)*(i<2?fade:1);
   pos.push(...v);colors.push(f*color.r,f*color.g,f*color.b);motion.push(...fx);
   if(i>=2)indices.push(first,first+i-1,first+i);
  }
 }
 // Successive polygons form sloped sides, chamfered corners and a lit lip.
 function shell(c,rings,top=true){
  for(let n=1;n<rings.length;n++){
   const a=rings[n-1],b=rings[n];
   for(let i=0;i<a.length;i++){
    const j=(i+1)%a.length,dx=a[j][0]-a[i][0],dz=a[j][2]-a[i][2];
    const light=.77+.35*(dz*.79+dx*.55)/Math.max(.0001,Math.hypot(dx,dz));
    face(c,[a[i],a[j],b[j],b[i]],n>1?1.26:light,n>1?1:.76);
   }
  }
  if(top)face(c,rings.at(-1),1.13);
 }
 function box(c,x,y,z,w,h,d,bevel=0,base=1){
  const cham=mid?Math.min(bevel,w*.32,d*.32):0;
  function ring(Y,k){
   const X=w*k/2,Z=d*k/2,b=cham*k;
   const a=b?[[-X+b,Z],[X-b,Z],[X,Z-b],[X,-Z+b],[X-b,-Z],[-X+b,-Z],[-X,-Z+b],[-X,Z-b]]:
    [[-X,Z],[X,Z],[X,-Z],[-X,-Z]];
   return a.map(([i,j])=>pt(x+i,Y,z+j));
  }
  const lip=fine&&cham?Math.min(.038,h*.25):0;
  const levels=[ring(y-h/2,base),ring(y+h/2-lip,1)];
  if(lip)levels.push(ring(y+h/2,1-2*lip/Math.max(w,d)));
  shell(c,levels);
 }
 function cyl(c,x,y,z,r,h,bottom=r,n=8){
  const circle=(Y,R)=>Array.from({length:n},(_,i)=>{const a=(i-.5)*tau/n;return pt(x+R*sin(a),Y,z+R*cos(a))});
  shell(c,[circle(y-h/2,bottom),circle(y+h/2,r)]);
 }
 function rod(c,a,b,r,n=5){
  const A=new T.Vector3(...pt(...a)),B=new T.Vector3(...pt(...b)),v=B.clone().sub(A).normalize();
  const u=new T.Vector3(0,Math.abs(v.y)>.95?0:1,Math.abs(v.y)>.95?1:0).cross(v).normalize();
  const w=v.clone().cross(u);
  const ring=p=>Array.from({length:n},(_,i)=>p.clone().addScaledVector(u,r*cos(tau*i/n)).addScaledVector(w,r*sin(tau*i/n)).toArray());
  shell(c,[ring(A),ring(B)]);
 }
 function finish(){
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geo.setAttribute('action',new T.Float32BufferAttribute(motion,4));
 geo.setIndex(indices);geo.computeBoundingSphere();
 return geo;
 }
 return {fine,mid,pos,colors,indices,motion,face,shell,local,pt,box,cyl,rod,finish,set fx(value){fx=value}};
}
