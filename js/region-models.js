// Единица сцены соответствует одной координате региона.
import {THREE as T} from './core.js';
import {CONFIG as C} from './map-config.js';
import {tr} from './i18n.js';
const {sin,cos,PI}=Math;
const forms={box:new T.BoxGeometry(),rock:new T.DodecahedronGeometry(.55),tube:new T.CylinderGeometry(.5,.5,1,10),tent:new T.CylinderGeometry(.08,.7,1,4),leaf:new T.OctahedronGeometry(.6)};
const paint=new T.MeshLambertMaterial({flatShading:true});
const metal=new T.MeshStandardMaterial({roughness:.43,metalness:.27,flatShading:true});
const breeze={value:0},leaves=paint.clone();
leaves.onBeforeCompile=shader=>{
 shader.uniforms.breeze=breeze;
 shader.vertexShader='uniform float breeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',
  '#include <begin_vertex>\n transformed.y+=.18*sin(breeze+instanceMatrix[3].x)*position.x;');
};
const shine=new T.MeshBasicMaterial(),blink=new T.MeshBasicMaterial();
const shadow=new T.MeshBasicMaterial({color:0x532e1c,transparent:true,opacity:.27,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
const dune=(x,z)=>.6*sin(x*.18+z*.08)+.46*sin(z*.4+sin(x*.19))+.2*cos(x*.56+z*.3);
// Geometry depends on the world seed, never on a player's current window.
const height=(x,z)=>.52*dune(x+C.seed,z-C.seed);
let terrainCache;
export function landscape(scene,size){
 if(!terrainCache||terrainCache.size!==size){
  if(terrainCache){terrainCache.mesh.geometry.dispose();terrainCache.mesh.material.dispose()}
  terrainCache={size,mesh:sand(size)};
 }
 terrainCache.mesh.receiveShadow=true;scene.add(terrainCache.mesh);
 return height;
}
function sand(size){
 const terrain=new T.PlaneGeometry(size+400,size+400,160,160).rotateX(-PI/2).translate(size/2,0,size/2);
 const pos=terrain.attributes.position,colors=[],color=new T.Color(),crest=new T.Color(0xffd996);
 const h=height;
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i),rim=T.MathUtils.smoothstep(Math.max(-x,x-size,-z,z-size),3,46);
  const y=h(x,z)+rim*(6+2.4*sin(.22*x+.06*z)+3*sin(.21*z-.09*x)+1.3*sin(.56*x+.26*z));
  pos.setY(i,y);
  color.setHex(0xd69b60).lerp(crest,.4+.31*h(x,z)+.15*sin(x*.3+z*.1)+.08*sin(z*2+x));
  color.lerp(new T.Color(0x95604b),rim*.85);
  colors.push(color.r,color.g,color.b);
 }
 terrain.setAttribute('color',new T.Float32BufferAttribute(colors,3));terrain.computeVertexNormals();
 return new T.Mesh(terrain,new T.MeshLambertMaterial({vertexColors:true}));
}
export function tracks(group,objects){
 const h=height;
 // Две колеи повторяют рельеф. Полосы соединяют центры соседних групп.
 const roads=[];
 for(let tier=1;tier<=3;tier++){
  const group=objects.filter(p=>p.l&&p.tier===tier);
  const center=list=>list.reduce((a,p)=>[a[0]+p.x/list.length,a[1]+p.y/list.length],[0,0]);
  const next=objects.filter(p=>p.l&&p.tier===tier%3+1);
  if(!group.length||!next.length)continue;
  const [x,z]=center(group),[u,v]=center(next);
  const a=Math.atan2(v-z,u-x);
  for(const side of [-.26,.26])for(let i=0;i<=130;i++){
   const f=i/130,d=side+2*sin(10*f),X=x+(u-x)*f-d*sin(a),Z=z+(v-z)*f+d*cos(a);
   roads.push(X,h(X,Z)+.12,Z);
   if(i&&i<130)roads.push(X,h(X,Z)+.12,Z);
  }
 }
 if(roads.length)group.add(new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(roads,3)),new T.LineBasicMaterial({color:0xaf7547})));
}
function batch(group){
 const lists=new Map(),o=new T.Object3D();
 function add(form,color,x,y,z,w,h,d,ry=0,rz=0,rx=0,mat=paint){
  const key=form+mat.id;
  if(!lists.has(key))lists.set(key,{form,mat,items:[]});
  o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.scale.set(w,h,d);o.updateMatrix();
  lists.get(key).items.push([o.matrix.clone(),color]);
 }
 function finish(){
  for(const {form,mat,items} of lists.values()){
   const mesh=new T.InstancedMesh(forms[form],mat,items.length);
   items.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(color))});
   group.add(mesh);
  }
 }
 return {add,finish};
}
const dark=0x383e3d,army=0x777749,steel=0x848a82,ivory=0xeee0bd,rust=0xb14b2b,gold=0xffb52b;
function sign(group,x,z){
 const c=document.createElement('canvas');c.width=256;c.height=64;
 const g=c.getContext('2d');g.fillStyle='#24463e';g.fillRect(0,0,256,64);g.fillStyle='#fff6db';g.font='bold 38px sans-serif';g.textAlign='center';g.fillText(tr('СТОЛОВАЯ'),128,46,246);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 const board=new T.Mesh(new T.PlaneGeometry(2.9,.72),new T.MeshBasicMaterial({map,side:T.DoubleSide}));
 board.position.set(x,1.57,z+.85);board.rotation.x=-.57;group.add(board);
}
export function models(group,objects,animate,simple,high=false){
 const {add,finish}=batch(group);
 for(const p of objects){
  const x=p.x,z=p.y;
  // The pad extends below the lowest dune. The deck sits clear of the ground.
  add('box',0x9b7857,x,-.69,z,5.05,1.39,4.46);
  const box=(c,a,b,d,w,h,l,r=0,m)=>add('box',c,x+a,b,z+d,w,h,l,r,0,0,m);
  const tube=(c,a,b,d,w,h)=>add('tube',c,x+a,b,z+d,w,h,w);
  if(!simple)box(0xffffff,.35,.028,.32,5.4,.015,4.7,0,shadow);
  box(0x947d61,0,.10,0,5,.18,4.4);
  const flag=(a,d,color)=>{
   tube(dark,a,2.36,d,.1,4.72);box(color,a+.72,4.22,d,1.5,1,.13,-.25,shine);
   box(ivory,a+.72,4.22,d,.18,.68,.15,-.25);
  };
  if(p.l){
   const roof=p.mine?0x1d6963:p.tier===1?0x565d42:p.tier===2?0x596372:0x4b5055;
   box(0x595044,0,.2,1.12,1.35,.07,2.6);
   for(let i=0;i<3;i++)box(ivory,0,.25,1+i*.53,.09,.02,.33);
   box(steel,0,.48,-2.08,4.8,.85,.23);
   for(const i of [-1,1]){
    box(steel,i*2.38,.48,0,.22,.85,4.35);
    box(steel,i*1.54,.48,2.08,1.76,.85,.23);
    for(const j of [-1,1]){
     box(dark,i*2.27,.73,j*1.99,.47,1.2,.47);

    }
    box(army,i*1.52,.78,-.18,1.04,1.22,2.5);
    box(roof,i*1.52,1.43,-.18,1.19,.18,2.71);
    box(dark,i*1.52,.76,1.1,.82,.93,.09);
    box(roof,i*1.52,.99,2.08,1.81,.15,.29);
    box(roof,i*2.38,.99,0,.28,.15,4.15);
    for(const side of [-1,1]){
     box(steel,i*2.27,1.32,side*1.99,.65,.13,.65);
     box(0x273e4a,i*2.27,1.52,side*1.99,.5,.34,.5);
     box(roof,i*2.27,1.78,side*1.99,.72,.18,.73);
     box(gold,i*2.27,1.91,side*1.99,.18,.14,.18,0,blink);
    }
    if(p.tier>1)box(steel,i*1.52,1.76,-1,.52,.39,.72);
    if(!simple)for(const j of [-1,0,1])box(dark,i*2.46,.57,j,.17,.84,.15);
    if(!simple)for(let j=-1;j<=1;j++)box(ivory,i*1.52,1.54,j*.58-.18,.91,.05,.14);
   }
   box(0xb2a284,0,1.22,-.58,1.24,2.2,1.38);
   box(0x253f4a,0,2.36,-.58,1.57,.58,1.63);
   box(steel,0,2.72,-.58,1.75,.18,1.8);
   box(dark,0,.48,.19,.65,.8,.16);
   for(let i=-1;i<=1;i++)box(ivory,i*.52,2.39,.26,.065,.58,.06);
   box(roof,0,2.92,-.58,1.55,.23,1.53);
   if(p.tier>1||p.mine){
    tube(steel,-1.52,2,-1,.1,1.23);
    add('rock',ivory,x-1.52,2.52,z-1,1.15,.25,1.15,0,-.6);
   }
   if(p.tier===3){
    tube(steel,1.52,2.69,-1,.09,2.14);
    box(0xff6859,1.52,3.78,-1,.17,.16,.17,0,blink);
   }
   flag(-.68,-.55,p.mine?0x14ffbd:0xdd4939);
   continue;
  }
  if(p.type==='steel'){
   box(0x64574e,-.48,.98,0,3.42,1.65,2.7);box(dark,-.48,1.88,0,3.68,.26,2.91);
   for(const a of [-1.55,-.4,.75]){
    tube(rust,a,2.56,-.73,.59,2.94);tube(ivory,a,3.7,-.73,.62,.29);
    tube(dark,a,4.06,-.73,.63,.09);
    box(steel,a,2.09,.68,.82,.29,.42);
    box(dark,a,.9,1.38,.95,1.29,.1);
    box(0xff7420,a,.89,1.47,.72,.86,.12,0,shine);
    if(!simple){
     const plume=new T.Mesh(forms.rock,new T.MeshBasicMaterial({color:0x827768,transparent:true,opacity:.42,depthWrite:false}));
     group.add(plume);animate.push(t=>{const u=(t*.38+a+2)%1;plume.position.set(x+a+u*.7,4+u*1.4,z-.73);plume.scale.setScalar(.4+u*.7);plume.material.opacity=.48*(1-u)});
    }
   }
   tube(steel,1.75,.92,.3,1.27,1.72);
   tube(dark,1.75,1.82,.3,1.34,.12);
   box(gold,-.38,.21,1.84,3.48,.06,.41,0,shine);
   for(const i of [-1,1])box(dark,-.38,.26,1.84+.23*i,3.56,.11,.09);
  }else if(p.type==='energy'){
   tube(steel,0,.4,0,1.1,.55);
   tube(ivory,0,2,0,.39,4);
   for(const a of [-1.55,1.55]){
    box(steel,a,.62,-1,1.15,.91,1.4);
    for(const j of [-1,0,1])box(dark,a,1.1,-1+.32*j,.88,.1,.15);
   }
   box(steel,0,4,0,.68,.6,1.3);
   const hub=new T.Group();hub.position.set(x,4,z+.78);group.add(hub);
   const blades=batch(hub);
   for(let i=0;i<3;i++){
    const a=2*PI*i/3;
    blades.add('box',ivory,1.37*cos(a),1.37*sin(a),0,2.76,.24,.13,0,a);
    blades.add('box',rust,2.53*cos(a),2.53*sin(a),0,.35,.26,.15,0,a);
   }
   blades.add('rock',dark,0,0,.06,.55,.55,.5);blades.finish();animate.push(t=>hub.rotation.z=t*.85);
  }else if(p.type==='fuel'){
   for(const a of [-1.35,.2,1.65]){tube(steel,a,.98,-1.15,1.25,1.65);tube(rust,a,1.43,-1.15,1.28,.21)}
   for(const j of [-1,1])add('box',dark,x+j*.48,1.4,z+.57,.24,2.8,.34,0,j*.35);
   box(dark,0,.35,1.3,4.6,.22,.28);
   for(const a of [-2.12,2.12]){
    tube(steel,a,.56,.02,.21,1.01);
    box(steel,a,.99,.64,.21,.21,1.49);
    tube(rust,a,.76,1.31,.19,.58);
   }
   const beam=new T.Group();beam.position.set(x,2.68,z+.57);group.add(beam);
   const parts=batch(beam);parts.add('box',rust,0,0,0,4.34,.38,.53);parts.add('box',dark,1.95,-.23,0,.59,1.25,.75);parts.add('box',steel,-1.65,-.35,0,.85,.81,.76);parts.finish();
   const rod=new T.Mesh(forms.tube,paint);group.add(rod);
   animate.push(t=>{const a=.33*sin(t*1.65);beam.rotation.z=a;const y=2.4+1.95*sin(a);rod.scale.set(.13,y,.13);rod.position.set(x+1.95*cos(a),y/2,z+.57)});
  }else if(p.type==='food'){
   box(ivory,0,.87,-.36,3.75,1.42,2.2);box(army,0,1.71,-.36,4,.33,2.42);
   box(dark,0,.69,.81,.85,1.06,.22);sign(group,x,z);
   for(const i of [-1,1]){
    tube(steel,1.58*i,.9,-.52,.15,2.2);
    box(0x477582,i*1.2,.8,.77,.84,.67,.1);
   }
   add('tent',army,x-2,1,z-1.3,1.65,1.8,1.6,PI/4);
   for(const a of [-1.42,1.42]){tube(dark,a,.56,1.45,.98,.8);tube(steel,a,.96,1.45,1,.14)}
  }else{
   box(dark,0,.95,0,4.09,1.77,3.1);box(steel,0,1.9,0,4.51,.4,3.44);
   box(gold,0,1,1.6,2.15,1.64,.2,0,shine);box(dark,0,1,1.73,1.92,1.46,.18);
   for(const a of [-1,1]){
    box(dark,a*1.68,1.12,1.58,.56,1.88,.32);
    box(gold,a*1.68,1.45,1.76,.39,.26,.08,0,blink);
    box(0x434849,a*1.84,2.22,0,.35,.24,3.21);
   }
   for(const a of [-1,0,1]){tube(gold,a,2.32,0,.9,.44);box(gold,a*.58,1,1.86,.18,.98,.14,0,blink)}
  }
  if(p.guard||p.guarded){
   add('tent',army,x-2.38,.76,z+1.96,1.5,1.38,1.45,PI/4);
   box(army,2.1,.64,1.98,1.8,.76,.94);box(dark,2.35,1.05,1.98,.89,.34,.95);
   for(const i of [-1,1])for(const j of [-1,1])box(dark,2.1+i*.57,.34,1.98+j*.47,.49,.53,.21);
  }
  if(high&&p.type==='food'){
   tube(steel,1.24,2.24,-.56,.38,1.24);
   for(let j=0;j<3;j++){
    const smoke=new T.Mesh(forms.rock,new T.MeshBasicMaterial({transparent:true,opacity:.34,depthWrite:false,color:0xffedd6}));
    group.add(smoke);animate.push(t=>{const f=(t*.34+j/3)%1;smoke.position.set(x+1.24+f*.85,2.9+f*1.36,z-.56);smoke.scale.setScalar(.26+f*.48);smoke.material.opacity=.42*(1-f)});
   }
  }
  if(p.occupied)flag(-2,-1.8,0x16ffc5);
 }
 finish();
 if(high)group.traverse(m=>{
  if(!m.isMesh||m.material.transparent)return;
  m.castShadow=true;m.receiveShadow=true;
  if(m.material===paint)m.material=metal;
 });
}
export function decorate(group,x,z,h,objects,simple,high=false){
 const {add,finish}=batch(group);let seed=(x+47)*3121+z*379;
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 for(let j=0;j<C.detail[simple?0:high?2:1];j++){
  const a=x+rnd()*25,b=z+rnd()*25,y=h(a,b),r=rnd()*6.28,k=.45+rnd()*1.23;
  if(objects.some(p=>Math.hypot(a-p.x,b-p.y)<(j===0?8:4.5)))continue;
  if(!j&&rnd()<.28){
   add('tube',0x67c4bb,a,y+.04,b,6,.29,4,r);
   for(let i=0;i<5;i++){
    const X=a+3.1*cos(i*1.25),Z=b+2.74*sin(i*1.25),Y=h(X,Z),H=1.6+rnd();
    add('tube',0x885830,X,Y+H/2,Z,.18,H,.18);
    for(let n=0;n<6;n++)add('leaf',n%2?0x487344:0x839542,X+.56*cos(n),Y+H,Z+.56*sin(n),1.48,.24,.52,-n,-.19,0,high?leaves:paint);
   }
  }else if(j===1&&rnd()<.35){
   add('box',rust,a,y+.4,b,2,.76,1,r,.23);add('box',dark,a,y+.87,b,1,.47,.88,r,.26);
   for(const i of [-1,1])for(const n of [-1,1])add('rock',dark,a+.67*i*cos(r)+.52*n*sin(r),y+.28,b-.67*i*sin(r)+.52*n*cos(r),.55,.55,.55);
  }else if(!simple&&j%7===0){
   for(let n=0;n<5;n++)add('leaf',n%2?0x939340:0x626730,a+.32*sin(n*1.3),y+.26,b+.32*cos(n*1.3),.43,.76,.43,r+n,.66);
  }else if(j%3===0){
   for(let n=0;n<3;n++)add('rock',n?0x986346:0xb57954,a+n*.52,y+.23,b+.22*n,k*(2-n*.5),k*(1.9-n*.5),k*1.54,r+n);
  }else add('rock',j%2?0x77733b:0xb18d42,a,y+.13,b,k*.63,k*.51,k*.62,r);
 }
 finish();
 if(high)for(const m of group.children)m.castShadow=true;
}
export function lights(t){breeze.value=t*1.85;blink.color.setScalar(.79+.20*sin(t*2*PI/C.lightSeconds))}
let primed=false;
export function warm(renderer,world,camera){
 if(primed)return;
 const preview=new T.Group();
 models(preview,[{l:20,tier:3},...['food','fuel','tokens','steel','energy'].map(type=>({type,guard:true}))].map(p=>({...p,x:0,y:0})),[],false);
 world.add(preview);renderer.compile(world,camera);remove(preview);primed=true;
}
export function remove(group){
 group.removeFromParent();
 group.traverse(o=>{
  if(o.isInstancedMesh)o.dispose();
  if(o.material&&![paint,metal,leaves,shine,blink,shadow].includes(o.material)){o.material.map?.dispose();o.material.dispose()}
  if(o.geometry&&!Object.values(forms).includes(o.geometry))o.geometry.dispose();
 });
}
