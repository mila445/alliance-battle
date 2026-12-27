// Лепка фигур: чистая функция без сцены, её можно подключать откуда угодно.
import {THREE as T} from './core.js';
const {sin,cos,PI,abs,min,max}=Math,tau=2*PI;
// ---------- лепка: гладкие формы с цветом в вершинах, всё в одной сетке ----------
const forms=new Map(),form=(id,make)=>{let g=forms.get(id);if(!g){g=make();g.shared=true;forms.set(id,g)}return g};
const unit=()=>form('box',()=>new T.BoxGeometry(1,1,1)),orb=n=>form(n,()=>new T.SphereGeometry(1,n,Math.ceil(n*.7)));
export function clay(){
 const P=[],N=[],C=[],J=[],c=new T.Color(),m=new T.Matrix4(),nm=new T.Matrix3();
 let joint=[0,0,0,0];
 function put(geo,color,matrix){
  // Горячее место: из этих точек собраны все зимние фигуры и целый город, поэтому без лишних объектов на каждую точку.
  const ps=geo.attributes.position.array,ns=geo.attributes.normal.array,ix=geo.index?.array,count=ix?ix.length:ps.length/3,[j0,j1,j2,j3]=joint,paint=typeof color==='function'?color:null;
  const e=matrix?.elements,k=matrix&&nm.getNormalMatrix(matrix).elements;if(!paint)c.set(color);
  for(let i=0;i<count;i++){
   const o=3*(ix?ix[i]:i),lx=ps[o],ly=ps[o+1],lz=ps[o+2];let x=lx,y=ly,z=lz;
   if(e){const w=1/(e[3]*lx+e[7]*ly+e[11]*lz+e[15]);x=(e[0]*lx+e[4]*ly+e[8]*lz+e[12])*w;y=(e[1]*lx+e[5]*ly+e[9]*lz+e[13])*w;z=(e[2]*lx+e[6]*ly+e[10]*lz+e[14])*w}
   P.push(x,y,z);
   x=ns[o];y=ns[o+1];z=ns[o+2];
   if(k){const a=k[0]*x+k[3]*y+k[6]*z,b=k[1]*x+k[4]*y+k[7]*z,d=k[2]*x+k[5]*y+k[8]*z,l=Math.sqrt(a*a+b*b+d*d)||1;x=a/l;y=b/l;z=d/l}
   N.push(x,y,z);
   if(paint)c.set(paint(P.at(-3),P.at(-2),P.at(-1),[lx,ly,lz]));C.push(c.r,c.g,c.b);J.push(j0,j1,j2,j3);
  }
  if(!geo.shared)geo.dispose();
 }
 const pose=(x,y,z,sx=1,sy=sx,sz=sx,rx=0,ry=0,rz=0)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz));
 return {put,set joint(j){joint=j},
  ball:(col,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0,n=10)=>put(orb(n),col,pose(x,y,z,sx,sy,sz,rx,ry,rz)),
  box:(col,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0)=>put(unit(),col,pose(x,y,z,sx,sy,sz,rx,ry,rz)),
  // Трубка переменной толщины по точкам [x,y,z,rx,ry].
  tube(col,pts,n=8){
   const curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(p[0],p[1],p[2]))),steps=max(2,(pts.length-1)*3),R=[],t=new T.Vector3(),side=new T.Vector3(),up=new T.Vector3();
   for(let i=0;i<=steps;i++){
    const q=i/steps,p=curve.getPoint(q);curve.getTangent(q,t);side.set(1,0,0);if(abs(t.x)>.9)side.set(0,0,1);up.crossVectors(t,side).normalize();side.crossVectors(up,t).normalize();
    const k=q*(pts.length-1),a=min(pts.length-2,Math.floor(k)),f=k-a,s=f*f*(3-2*f),rx=pts[a][3]*(1-s)+pts[a+1][3]*s,ry=(pts[a][4]??pts[a][3])*(1-s)+(pts[a+1][4]??pts[a+1][3])*s;
    R.push(Array.from({length:n},(_,j)=>{const w=j*tau/n;return p.clone().addScaledVector(side,rx*cos(w)).addScaledVector(up,ry*sin(w))}));
   }
   const pos=[],idx=[];R.forEach(r=>r.forEach(p=>pos.push(p.x,p.y,p.z)));
   for(let i=0;i<steps;i++)for(let j=0;j<n;j++){const a=i*n+j,b=i*n+(j+1)%n;idx.push(a,b,a+n,b,b+n,a+n)}
   for(const [row,flip] of [[0,0],[steps,1]]){const q=pos.length/3,p=curve.getPoint(row/steps);pos.push(p.x,p.y,p.z);for(let j=0;j<n;j++){const a=row*n+j,b=row*n+(j+1)%n;flip?idx.push(q,a,b):idx.push(q,b,a)}}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();put(g,col);
  },
  done(){const g=new T.BufferGeometry();for(const [k,a,n] of [['position',P,3],['normal',N,3],['color',C,3],['joint',J,4]])g.setAttribute(k,new T.Float32BufferAttribute(a,n));return g},
 };
}

