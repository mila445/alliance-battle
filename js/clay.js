// Лепка фигур: чистая функция без сцены, её можно подключать откуда угодно.
import {THREE as T} from './core.js';
const {sin,cos,PI,abs,min,max}=Math,tau=2*PI;
// ---------- лепка: гладкие формы с цветом в вершинах, всё в одной сетке ----------
export function clay(){
 const P=[],N=[],C=[],J=[],c=new T.Color(),m=new T.Matrix4(),nm=new T.Matrix3(),v=new T.Vector3();
 let joint=[0,0,0,0];
 function put(geo,color,matrix){
  const g=geo.index?geo.toNonIndexed():geo,p=g.attributes.position,n=g.attributes.normal;nm.getNormalMatrix(matrix||m.identity());
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i);const l=[v.x,v.y,v.z];if(matrix)v.applyMatrix4(matrix);P.push(v.x,v.y,v.z);
   v.fromBufferAttribute(n,i);if(matrix)v.applyMatrix3(nm).normalize();N.push(v.x,v.y,v.z);
   c.set(typeof color==='function'?color(P.at(-3),P.at(-2),P.at(-1),l):color);C.push(c.r,c.g,c.b);J.push(...joint);
  }
  g.dispose();geo.dispose();
 }
 const pose=(x,y,z,sx=1,sy=sx,sz=sx,rx=0,ry=0,rz=0)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz));
 return {put,set joint(j){joint=j},
  ball:(col,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0,n=10)=>put(new T.SphereGeometry(1,n,Math.ceil(n*.7)),col,pose(x,y,z,sx,sy,sz,rx,ry,rz)),
  box:(col,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0)=>put(new T.BoxGeometry(1,1,1),col,pose(x,y,z,sx,sy,sz,rx,ry,rz)),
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

