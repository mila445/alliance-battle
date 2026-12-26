import {steady,wrap} from './steady.js';
import {grassland,sandPixels} from './desert-layout.js';
// Единица сцены соответствует одной координате региона.
import {THREE as T} from './core.js';
import {CONFIG as C} from './map-config.js';
import {tr} from './i18n.js';
import {winter,bare,snowTexture} from './winter.js';
const {sin,cos,PI}=Math;
const forms={cooler:new T.LatheGeometry([[.51,0],[.38,.37],[.31,1.05],[.43,1.51]].map(([x,y])=>new T.Vector2(x,y-.76)),16),box:new T.BoxGeometry(),rock:new T.DodecahedronGeometry(.55),tube:new T.CylinderGeometry(.5,.5,1,10),tent:new T.CylinderGeometry(.08,.7,1,4),leaf:new T.OctahedronGeometry(.6)};
const paint=new T.MeshLambertMaterial({flatShading:true});
const metal=new T.MeshStandardMaterial({roughness:.43,metalness:.27,flatShading:true});
const breeze={value:0},leaves=paint.clone();
leaves.onBeforeCompile=shader=>{
 shader.uniforms.breeze=breeze;
 shader.vertexShader='uniform float breeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',
  '#include <begin_vertex>\n transformed.y+=.18*sin(breeze+instanceMatrix[3].x)*position.x;');shader.vertexShader=steady(shader.vertexShader);
};
const shine=new T.MeshBasicMaterial(),blink=new T.MeshBasicMaterial();
const shadow=new T.MeshBasicMaterial({color:0x532e1c,transparent:true,opacity:.27,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
const dune=(x,z)=>.6*sin(x*.18+z*.08)+.46*sin(z*.4+sin(x*.19))+.2*cos(x*.56+z*.3);
// Geometry depends on the world seed, never on a player's current window.
// Dune shading lives on the sand texture. Keep the playable surface level
// so adjacent foundations always rest on the same plane.
const height=()=>0;
let sandMap;
function sandTexture(){
 if(sandMap)return sandMap;
 if(winter)return sandMap=snowTexture('map');
 const side=512;
 sandMap=new T.DataTexture(sandPixels(side,C.seed),side,side);
 sandMap.colorSpace=T.SRGBColorSpace;
 sandMap.wrapS=sandMap.wrapT=T.RepeatWrapping;
 sandMap.magFilter=T.LinearFilter;sandMap.minFilter=T.LinearMipmapLinearFilter;
 sandMap.generateMipmaps=true;sandMap.needsUpdate=true;
 return sandMap;
}
let terrainCache;
export function landscape(scene,size){
 if(!terrainCache||terrainCache.size!==size){
  if(terrainCache){terrainCache.mesh.removeFromParent();terrainCache.mesh.geometry.dispose();terrainCache.mesh.material.dispose()}
  terrainCache={size,mesh:sand(size)};
 }
 terrainCache.mesh.receiveShadow=true;scene.add(terrainCache.mesh);
 return height;
}
function sand(size){
 // Preserve the playable grid exactly, reducing only the distant backdrop.
 const axis=[];
 for(let i=0;i<=C.grid;i++){
  const v=(size+400)*i/C.grid-200;
  if((v>=-48&&v<=size+48)||i%C.horizonStride===0||i===C.grid)axis.push(v);
 }
 const terrain=new T.PlaneGeometry(1,1,axis.length-1,axis.length-1);
 terrain.userData.axis=axis;
 const pos=terrain.attributes.position,uv=terrain.attributes.uv,colors=[];
 const color=new T.Color(),dry=winter?new T.Color(1,1,1):new T.Color(.99,1.067,1.249),savanna=winter?new T.Color(.9,.96,1.03):new T.Color(.521,1.156,.642),far=winter?new T.Color(.72,.82,.95):new T.Color(.663,.564,.557);
 for(let i=0;i<pos.count;i++){
  const x=axis[i%axis.length],z=axis[Math.floor(i/axis.length)];
  const rim=T.MathUtils.smoothstep(Math.max(-x,x-size,-z,z-size),24,65);
  const y=rim*(6+2.4*sin(.22*x+.06*z)+3*sin(.21*z-.09*x)+1.3*sin(.56*x+.26*z)+.52*dune(x+C.seed,z-C.seed));
  pos.setXYZ(i,x,y,z);uv.setXY(i,x/68,z/68);
  color.copy(dry).lerp(savanna,grassland(x,z)).lerp(far,rim*.84);
  colors.push(color.r,color.g,color.b);
 }
 terrain.setAttribute('color',new T.Float32BufferAttribute(colors,3));terrain.computeVertexNormals();
 const mesh=new T.Mesh(terrain,new T.MeshLambertMaterial({vertexColors:true,map:sandTexture()}));
 if(winter)bare(mesh.material);
 mesh.name='region-sand';
 return mesh;
}
// PlaneGeometry indexes consecutive strips from z-min to z-max. Keep the
// original geometry and normals, skipping strips entirely outside the camera.
export function visibleGround(z,halfDepth){
 const geo=terrainCache.mesh.geometry,axis=geo.userData.axis;
 const last=axis.length-1,rowSize=last*6;
 // At tilt .78 even the highest rim shifts by less than 12 world units.
 const near=z-halfDepth-16,far=z+halfDepth+16;
 let lo=0,hi=last;
 while(lo<last-1&&axis[lo+1]<near)lo++;
 while(hi>lo+1&&axis[hi-1]>far)hi--;
 geo.setDrawRange(lo*rowSize,(hi-lo)*rowSize);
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
 board.position.set(x,2.94,z+.94);board.rotation.x=-.57;group.add(board);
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
   const rank=C.stages.filter(l=>p.l>=l).length;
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
   const stripe=p.mine?0x19dfbf:0xe25841;
   const cap=3.04+rank*.56;
   for(let j=0;j<rank;j++){
    const y=3.22+.56*j;
    box(0x255369,0,y,-.58,1.33,.43,1.39);
    box(roof,0,y+.27,-.58,1.54,.13,1.54);
    if(!simple)for(let i=-2;i<=2;i++){
     box(steel,i*.31,y,.13,.043,.44,.06);
     for(const d of [-1,1])box(steel,d*.68,y,i*.31-.58,.05,.44,.044);
    }
   }
   tube(steel,.45,cap+.52,-.86,.061,1.12);
   box(0xfc4636,.45,cap+1.1,-.86,.13,.13,.13,0,blink);
   for(const i of [-1,1]){
    box(steel,i*.64,.87,2.07,.22,1.42,.34);
    box(stripe,i*.64,1.6,2.07,.27,.13,.38,0,shine);
    if(!simple){
     if(i<0)for(let j=0;j<4;j++)box(steel,-1.52,.46+j*.19,1.17,.81,.04,.05);
     if(i>0)for(let j=-2;j<=2;j++)box(0x1e3645,2.05,.94,j*.4,.05,.35,.28);
     for(let j=-2;j<=2;j++)box(steel,i*2.39,1.14,j*.72,.25,.29,.35);
    }
    if(high)for(const d of [-1,1]){
     box(dark,i*2.27,1.8,d*1.99,.14,.29,.14);
     box(0xffe9af,i*2.27,1.96,d*2.09,.31,.18,.21,0,shine);
    }
   }
   box(dark,0,1.48,2.08,1.36,.21,.29);
   box(stripe,0,1.5,2.24,.88,.08,.04,0,shine);
   // Helipad on the right hangar and a supply vehicle outside the left bay.
   tube(0x424b46,1.52,1.6,.27,1.29,.12);
   for(const i of [-1,1])box(ivory,1.52+i*.19,1.68,.27,.11,.035,.73);
   box(ivory,1.52,1.68,.27,.45,.035,.11);
   box(army,-1.19,.43,1.57,.84,.32,.42);box(dark,-.97,.66,1.57,.32,.19,.4);
   for(const i of [-1,1])for(const d of [-1,1])box(dark,-1.19+i*.27,.3,1.57+d*.22,.19,.21,.1);
   if(high&&rank>=2)for(const i of [-1,1])for(let j=0;j<4;j++)box(steel,i*1.51,.51,-1.76+j*.19,.89,.54,.14);
   const pole=cap+1.45;
   tube(dark,-.68,pole/2,-.55,.075,pole);
   box(stripe,.04,pole-.51,-.55,1.42,.92,.09,-.25,shine);
   if(p.mark){
    const c=document.createElement('canvas');c.width=c.height=96;
    const g=c.getContext('2d');g.scale(2,2);g.fillStyle='#102030';g.fill(new Path2D(p.mark),'evenodd');
    const badge=new T.Mesh(new T.PlaneGeometry(.93,.93),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,side:T.DoubleSide}));
    badge.position.set(x+.04,pole-.51,z-.48);badge.rotation.y=-.25;group.add(badge);
   }else box(ivory,.04,pole-.51,-.48,.19,.67,.09,-.25);
   continue;
  }
  // Corners and the front gate leave a clear lane for the garrison.
  const trim=p.occupied?0x21e7bd:p.occupant?0xfa6142:0xffc468;
  for(const i of [-1,1]){
   box(dark,i*2.42,.39,0,.09,.4,4.32);
   box(dark,i*1.69,.39,2.12,1.45,.4,.1);
   box(trim,i*1.69,.62,2.12,1.45,.055,.12,0,shine);
   if(!simple)for(let j=-2;j<=2;j++)box(steel,i*2.42,.52,j,.12,.76,.12);
  }
  box(dark,0,.4,-2.14,4.9,.42,.12);
  const steam=(a,b,d)=>{
   if(!high)return;
   for(let j=0;j<3;j++){
    const puff=new T.Mesh(forms.rock,new T.MeshBasicMaterial({transparent:true,opacity:.34,depthWrite:false,color:0xfff3e1}));
    group.add(puff);animate.push(t=>{const u=(t*.42+j/3+a+3)%1;puff.position.set(x+a+u*u*.91,b+u*1.55,z+d);puff.scale.setScalar(.28+u*.75);puff.material.opacity=.5*(1-u)});
   }
  };
  if(p.type==='steel'){
   box(0x414952,-.45,1,0,3.52,1.64,2.49);
   box(steel,-.45,1.86,0,3.58,.17,2.54);
   for(const a of [-1.38,.18]){
    add('cooler',0xaba597,x+a,1.87,z-.85,1.49,2.23,1.49);
    tube(rust,a,3.32,-.85,1.12,.21);tube(dark,a,3.59,-.85,1.26,.09);
    tube(0x252423,a,3.65,-.85,1.04,.05);steam(a,3.67,-.85);
    box(dark,a,.96,1.29,1.25,1.5,.15);
    box(0xff500b,a,.91,1.38,.89,1.06,.06,0,shine);
    box(0xffcb4b,a,.69,1.43,.74,.55,.06,0,blink);
    if(!simple)for(let j=-2;j<=2;j++)box(steel,a+j*.23,2.11,.69,.14,.41,.62);
   }
   box(dark,-.22,.48,1.74,4.1,.27,.47);
   for(const i of [-1,1])box(steel,-.22,.62,1.74+.24*i,4.14,.12,.07);
   const travel=new T.Group();
   group.add(travel);
   const ingots=batch(travel);
   for(let i=0;i<8;i++)ingots.add('box',0xffb636,x-2.17+i*.46,.7,z+1.74,.33,.16,.34,0,0,0,shine);
   ingots.finish();animate.push(t=>travel.position.x=t*.54%.46);
   box(gold,1.77,1.69,-1.46,.27,3,.27);box(gold,1.77,3.14,-.62,.32,.27,2.75);
   box(dark,1.77,2.59,.6,.04,1,.04);box(rust,1.77,2.08,.6,.23,.19,.19);
   if(!simple)for(let i=0;i<5;i++)box(i%2?steel:dark,1.8,.29+.18*i,.51,.67,.16,1.48);
  }else if(p.type==='energy'){
   for(const i of [-1,1]){
    const a=1.19*i,d=i*.84,b=i===1?3.02:4.13,r=i===1?1.18:1.54;
    tube(steel,a,.44,d,.89,.51);tube(0xfff9ec,a,b/2,d,.22,b);
    tube(gold,a,.92,d,.24,.34);box(ivory,a,b,d,.39,.38,.86);
    const hub=new T.Group();hub.position.set(x+a,b,z+d+.51);group.add(hub);
    const blades=batch(hub);
    for(let j=0;j<3;j++){
     const angle=2*PI*j/3;
     blades.add('box',0xfffdf2,r*.5*cos(angle),r*.5*sin(angle),0,r,.14,.08,0,angle);
     blades.add('box',gold,r*.91*cos(angle),r*.91*sin(angle),0,.22,.155,.09,0,angle);
    }
    blades.add('rock',steel,0,0,.07,.31,.31,.27);blades.finish();
    animate.push(t=>hub.rotation.z=t*(1-.18*i)+i);
    box(steel,-a,.62,d,.95,.84,.91);
    if(!simple)for(const j of [-1,0,1])box(dark,-a,1.1,d+j*.23,.84,.19,.08);
   }
   for(const i of [-1,1]){
    tube(dark,i*1.85,1,-1.78,.09,1.65);
    box(steel,i*1.85,1.74,-1.78,.14,.12,.76);
    for(const j of [-1,1])add('box',dark,x+i*.93,1.67,z-1.78+j*.25,1.9,.032,.032,0,i*.12);
   }
  }else if(p.type==='fuel'){
   for(const a of [-1.39,.23]){
    tube(0x404b50,a,1.13,-1.13,1.49,1.87);
    for(const b of [.52,1.61,2.09])tube(b===1.61?0xff7024:steel,a,b,-1.13,1.52,.12);
    tube(dark,a,2.2,-1.13,.49,.19);
   }
   for(const j of [-1,1])add('box',dark,x+j*.51,1.4,z+.61,.24,2.8,.34,0,j*.37);
   box(0xee6b28,0,.36,1.36,4.33,.17,.17);
   for(const a of [-2.08,2.08]){
    tube(steel,a,.56,.02,.18,1.01);box(steel,a,.99,.64,.18,.18,1.49);tube(rust,a,.73,1.34,.18,.65);
   }
   for(let i=0;i<3;i++){tube(rust,-1.84+i*.43,.54,1.79,.39,.65);tube(ivory,-1.84+i*.43,.54,1.79,.4,.12)}
   tube(dark,1.84,1.62,-1.4,.24,2.94);
   add('tent',0xff7b21,x+1.84,3.44,z-1.4,.51,.86,.51,0,-.22,0,blink);
   const beam=new T.Group();beam.position.set(x,2.68,z+.61);group.add(beam);
   const parts=batch(beam);parts.add('box',0xf47125,0,0,0,4.34,.35,.49);parts.add('box',dark,1.95,-.23,0,.59,1.25,.75);parts.add('box',steel,-1.65,-.35,0,.85,.81,.76);parts.finish();
   const rod=new T.Mesh(forms.tube,paint);group.add(rod);
   animate.push(t=>{const a=.33*sin(t*1.65);beam.rotation.z=a;const y=2.4+1.95*sin(a);rod.scale.set(.13,y,.13);rod.position.set(x+1.95*cos(a),y/2,z+.61)});
  }else if(p.type==='food'){
   const green=0x2b674c;
   box(0xe9bc89,0,1.48,-.56,3.86,2.59,2.33);
   for(let j=0;j<3;j++){
    const y=.66+j*.84;
    for(let i=-2;i<=2;i++){
     box(0x274555,i*.71,y,.64,.49,.49,.09);
     if(high)box(0xfcdd90,i*.71,y+.06,.69,.34,.29,.03,0,shine);
    }
    for(const i of [-1,1])box(0x324450,i*1.94,y,-.55,.05,.48,1.8);
    box(ivory,0,y+.35,-.55,4,.11,2.48);
   }
   box(green,0,2.89,-.54,4.18,.21,2.71);
   box(dark,0,.72,.71,.71,1.09,.12);
   for(const i of [-1,1])add('box',green,x+i*1.22,1.18,z+.86,1.58,.13,.71,0,0,.24);
   sign(group,x,z);tube(steel,1.36,3.13,-.95,.31,.96);steam(1.36,3.61,-.95);
   tube(dark,-1.89,.51,1.55,.7,.63);tube(steel,-1.89,.85,1.55,.74,.12);
   for(let i=0;i<3;i++)box(0xac713a,-1.24,.32+i*.25,1.57,.51,.24,.54);
   box(army,1.43,.69,1.56,1.55,.63,.72);box(0x274555,.81,.87,1.56,.41,.28,.74);
   for(const i of [-1,1])for(const j of [-1,1])add('tube',dark,x+1.42+i*.52,.39,z+1.55+j*.37,.42,.16,.42,0,0,PI/2);
  }else{
   box(dark,0,.95,0,4.09,1.77,3.1);box(0xb78228,0,1.9,0,4.51,.4,3.44);
   for(const side of [-1,1]){
    box(gold,side*2.05,1.18,0,.16,1.73,3.17);
    if(!simple)for(let i=-3;i<=3;i++)box(dark,side*2.15,1.06,i*.43,.14,1.76,.11);
    box(gold,0,2.14,side*1.54,4.26,.08,.16,0,shine);
   }
   add('tube',gold,x,1,z+1.91,1.31,.14,1.31,0,0,PI/2);
   add('tube',dark,x,1,z+2,.98,.12,.98,0,0,PI/2);
   for(let i=0;i<6;i++)add('box',gold,x,1,z+2.08,.91,.08,.09,0,i*PI/6,0,blink);
   box(gold,0,1,1.6,2.15,1.64,.2,0,shine);box(dark,0,1,1.73,1.92,1.46,.18);
   for(const a of [-1,1]){
    box(dark,a*1.68,1.12,1.58,.56,1.88,.32);
    box(gold,a*1.68,1.45,1.76,.39,.26,.08,0,blink);
    box(0x434849,a*1.84,2.22,0,.35,.24,3.21);
   }
   for(const a of [-1,0,1]){tube(gold,a,2.32,0,.9,.44);box(gold,a*.58,1,1.86,.18,.98,.14,0,blink)}
  }
  if(p.guard||p.guarded){
   box(army,2.12,.66,1.86,.51,.92,.57);
   box(trim,2.12,1.17,1.86,.65,.13,.72,0,shine);
  }
  if(p.occupant&&!p.occupied)flag(-2,-1.8,trim);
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
   if(high)for(let k=0;k<13;k++)add('rock',k%2?0xc6a071:0x9a663e,a+3.12*cos(k*.49),y+.13,b+2.11*sin(k*.49),.77,.44,.64,k);
   add('tube',0x67c4bb,a,y+.04,b,6,.29,4,r);
   for(let i=0;i<5;i++){
    const X=a+3.1*cos(i*1.25),Z=b+2.74*sin(i*1.25),Y=h(X,Z),H=1.6+rnd();
    add('tube',0x885830,X,Y+H/2,Z,.18,H,.18);
    if(high)for(let k=0;k<4;k++)add('tube',0x593d26,X,Y+H*(k+1)/5,Z,.23,.12,.23);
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
export function lights(t){breeze.value=wrap(t*1.85);blink.color.setScalar(.79+.20*sin(t*2*PI/C.lightSeconds))}
let primed=false;
export function warm(renderer,world,camera){
 if(primed)return;
 const preview=new T.Group();
 models(preview,['energy'].map(type=>({type,guard:true})).map(p=>({...p,x:0,y:0})),[],false);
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
