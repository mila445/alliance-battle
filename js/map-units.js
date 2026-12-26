// One instanced draw per moving part, independent of the number of marches.
import {steady,wrap} from './steady.js';
import {THREE as T,renderer} from './core.js';
import {CONFIG as C} from './map-config.js';
import {winter} from './winter.js';
import {lampMaterial,tones} from './garland.js';
import {dark as gloom} from './winter-night.js';
const cone=new T.ConeGeometry(1,1,8),box=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,12),ball=new T.IcosahedronGeometry(1);
const green=0x66704b,dark=0x242926,steel=0x85867a,black=0x151816,glass=0x315465,light=0xffdf92;
const kit=new Map();
function shape(name,build){
 if(kit.has(name))return kit.get(name);
 const v=[],n=[],c=[],o=new T.Object3D(),p=new T.Vector3(),normal=new T.Matrix3();
 function add(geo,color,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  const tint=color?.isColor?color:new T.Color(color);
  o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.scale.set(w,h,d);o.updateMatrix();
  const matrix=o.matrix;normal.getNormalMatrix(matrix);
  for(let i=0;i<(geo.index?.count??geo.attributes.position.count);i++){
   const j=geo.index?geo.index.getX(i):i;
   p.fromBufferAttribute(geo.attributes.position,j).applyMatrix4(matrix);v.push(p.x,p.y,p.z);
   p.fromBufferAttribute(geo.attributes.normal,j).applyMatrix3(normal).normalize();n.push(p.x,p.y,p.z);
   c.push(tint.r,tint.g,tint.b);
  }
 }
 build(add);
 const g=new T.BufferGeometry();
 for(const [k,a] of [['position',v],['normal',n],['color',c]])g.setAttribute(k,new T.Float32BufferAttribute(a,3));
 g.name=name;kit.set(name,g);return g;
}
const oct=new T.CylinderGeometry(.87,1,1,8,1,false,Math.PI/8);
function truck(low){
 return shape('truck'+low,a=>{
  const tan=winter?0xf4f8fc:0xe9b66d,olive=winter?0xb51d28:0x818344,cyan=winter?0xffd15a:0x22eff1;
  a(box,dark,0,.408,0,1.1,.25,2.58);
  a(box,olive,0,.771,-.137,1.27,.62,2.31);
  a(box,olive,0,.708,1.07,1.25,.357,.65,.19);
  a(box,dark,0,.443,1.392,1.46,.176,.168);
  a(box,dark,0,.669,1.393,.737,.248,.067);
  a(box,olive,0,1.126,-.268,1.21,.211,1.94);
  a(box,glass,0,1.059,.816,1.068,.331,.098,-.542);
  a(box,dark,0,1.066,.865,.042,.344,.033,-.542);
  a(oct,dark,0,1.258,-.119,.49,.11,.491);
  a(oct,tan,0,1.337,-.119,.467,.094,.463);
  a(oct,olive,0,1.481,-.119,.49,.292,.49);
  a(box,dark,0,1.448,.682,.104,.101,1.033);
  for(const s of [-1,1]){
   a(box,tan,s*.488,.697,1.357,.257,.212,.141);
   a(box,light,s*.488,.707,1.436,.171,.109,.027);
   for(const z of [-.86,0,.86]){
    a(box,dark,s*.656,.682,z,.349,.098,.528);
    if(low)continue;
    a(box,tan,s*.658,.688,z,.354,.099,.17);
    for(const i of [-1,1])a(box,dark,s*.657,.593,z+i*.299,.349,.092,.224,.914*i);
   }
   if(low)continue;
   a(box,cyan,s*.436,1.464,-.119,.012,.049,.302);
   for(const z of [-.702,-.094]){
    a(box,dark,s*.64,.956,z,.029,.375,.534);
    a(box,olive,s*.661,.956,z,.034,.346,.503);
    a(box,dark,s*.688,.94,z+.172,.031,.108,.045);
   }
   a(box,cyan,s*.642,.987,.393,.024,.052,.392);
   a(box,cyan,s*.644,.902,.656,.024,.058,.219,.93);
   for(const y of [1.078,.992])for(const j of [-1,1])
    a(box,0xfff9ef,s*.647,y,.765+j*.043,.023,.033,.106,.553*j);
   for(let i=0;i<5;i++)a(box,dark,s*.51,1.236,-.48+i*.072,.134,.019,.041);
   a(box,dark,s*.513,1.329,-.977,.048,.189,.562);
   a(box,green,s*.244,1.384,-.986,.423,.254,.379);
   a(box,tan,s*.229,1.39,-.986,.075,.268,.391);
   a(box,black,s*.521,.728,-1.301,.193,.142,.032);
   a(box,0xd44721,s*.521,.728,-1.321,.156,.089,.021);
  }
  if(winter){
   // Зима: ёлочка и подарки на крыше, венок на носу, снег на кромках.
   a(tube,0x5a3a22,0,1.72,-.119,.05,.22,.05);for(const [y,w,h] of [[1.95,.4,.5],[2.22,.31,.46],[2.47,.2,.42]])a(cone,0x1f7a4d,0,y,-.119,w,h,w);a(ball,0xffdc5e,0,2.74,-.119,.085,.085,.085);
   for(const [x,z,c,b,q] of [[-.33,-1,0xffffff,0xd3202c,.36],[.3,-.95,0x2a66c4,0xffd15a,.4],[.02,-1.08,0x1f8a4c,0xffffff,.3]]){a(box,c,x,1.25+q/2,z,q,q,q,0,x);a(box,b,x,1.255+q/2,z,q*.24,q*1.02,q*1.03,0,x);a(box,b,x,1.255+q/2,z,q*1.03,q*1.02,q*.24,0,x)}
   for(let i=0;i<10;i++){const w=i*Math.PI/5;a(ball,i%3?0x1f7a4d:0xd3202c,.2*Math.cos(w),.9+.2*Math.sin(w),1.45,.075,.075,.06)}
   a(box,0xffffff,0,1.24,-.27,1.24,.045,1.97);a(box,0xffffff,0,.9,1.12,1.2,.05,.4,.19);
  }
  if(low)return;
  for(const z of [-1.237,-.717])a(box,dark,0,1.336,z,1.019,.107,.049);
  a(box,dark,0,1.455,.326,.204,.191,.164);
  a(box,black,0,1.448,1.203,.066,.066,.016);
  for(let i=-3;i<=3;i++)a(box,steel,i*.091,.672,1.433,.021,.18,.017);
  a(oct,olive,0,1.662,-.118,.289,.072,.292);
  a(box,olive,0,1.252,.536,.643,.066,.278);
  for(const [y,z] of [[1.699,-.12],[1.292,.569]]){
   for(const s of [-1,1])a(box,dark,s*.086,y+.023,z,.037,.056,.046);
   a(box,dark,0,y+.052,z,.209,.031,.045);
  }
  a(tube,black,-.417,1.813,-1.048,.023,.77,.023);
  a(tube,tan,-.417,2.132,-1.048,.035,.064,.035);
  for(let i=0;i<4;i++)a(box,dark,0,.9-i*.014,.993+i*.075,.55,.031,.038,.17);
 });
}
function tire(low){
 return shape('wheel'+low,a=>{
  a(tube,black,0,0,0,.31,.28,.31,0,0,Math.PI/2);
  for(const s of [-1,1])a(tube,green,s*.14,0,0,.165,.04,.165,0,0,Math.PI/2);
  if(!low)for(let i=0;i<14;i++){
   const r=i*Math.PI/7;
   a(box,dark,0,.304*Math.cos(r),.304*Math.sin(r),.295,.05,.078,r);
  }
 });
}
const soldier=(detail=false)=>shape(detail?'infantry':'soldier',a=>{
 for(const i of [-1,1]){
  a(box,green,i*.097,.18,i*.06,.14,.38,.17,.17*i);
  a(box,green,i*.206,.54,.06,.105,.3,.126,-.34);
 }
 a(box,dark,0,.52,0,.34,.39,.23);
 a(box,green,0,.54,-.15,.29,.32,.15);
 a(ball,0xbf8960,0,.8,0,.14,.16,.14);
 a(oct,winter?0xc81e28:green,0,.91,0,.18,.14,.18);if(winter){a(box,0xffffff,0,.86,0,.37,.06,.37);a(ball,0xffffff,.05,1.06,-.1,.06,.06,.06)}
 a(box,black,.16,.6,.27,.075,.075,.62);
 if(detail){
  a(box,dark,0,.913,.115,.235,.084,.078);
  a(box,dark,0,.94,.12,.32,.044,.14);
  a(box,steel,.16,.64,.57,.05,.05,.25);
  for(const i of [-1,1]){
   a(box,dark,i*.097,.056,i*.06+.027,.16,.11,.24);
   a(box,green,i*.09,.51,.142,.12,.16,.07);
  }
 }
});
const armor=()=>shape('armor',a=>{
 a(box,green,0,.25,0,1,.34,1.5);a(tube,green,0,.51,0,.37,.29,.37);
 a(box,dark,0,.58,.68,.1,.1,1.16);
 for(const i of [-1,1])a(box,black,.48*i,.2,0,.21,.35,1.6);
});
function drone(simple=false){
 return shape('recon'+simple,a=>{
  const pearl=winter?0xf3f7fb:0xb2b6c5,slate=winter?0xb51d28:0x515563,olive=winter?0xb51d28:0x797e45,ice=winter?0xffd15a:0x58efff;
  // Extrude the planform once per LOD, then bake into the shared mesh.
  function panel(points,color,y,h,fin=0){
   const outline=new T.Shape(points.map(([x,z])=>new T.Vector2(x,z)));
   const g=new T.ExtrudeGeometry(outline,{depth:h,bevelEnabled:false});
   if(fin)g.rotateY(-Math.PI/2).translate(fin+h/2,0,0);
   else g.rotateX(Math.PI/2).translate(0,y,0);
   a(g,color,0,0,0,1,1,1);g.dispose();
  }
  a(oct,pearl,0,0,.174,.289,1.699,.259,Math.PI/2);
  a(oct,pearl,0,0,1.119,.157,.197,.251,Math.PI/2);
  a(oct,slate,0,0,-.709,.202,.321,.17,Math.PI/2);
  a(ball,dark,0,-.239,1.021,.174,.165,.174);
  a(ball,0x129dfd,0,-.26,1.151,.092,.089,.085);
  a(box,olive,0,.235,.47,.224,.035,.358);
  if(!simple){
   a(box,slate,0,.266,.47,.126,.036,.273);
   a(tube,dark,0,.311,.027,.028,.184,.028);
   a(tube,slate,0,.241,.027,.062,.085,.062);
   a(oct,olive,0,0,-.623,.239,.14,.23,Math.PI/2);
  }
  for(const s of [-1,1]){
   const wing=(c,y,h,pts)=>panel(pts.map(([x,z])=>[s*x,z]),c,y,h);
   wing(pearl,.095,.163,[[.1,.49],[2.13,.083],[2.226,-.053],[2.189,-.318],[.161,-.486]]);
   wing(slate,.102,.073,[[.252,.449],[2.13,.082],[2.22,-.065],[1.63,-.104],[.717,.057]]);
   a(box,pearl,s*.825,.013,-.951,.144,.153,1.469);
   a(box,olive,s*.825,.013,-1.21,.151,.161,.145);
   panel([[-1.277,.073],[-1.533,.632],[-1.716,.662],[-1.684,.049]],slate,0,.093,s*.825);
   a(box,s<0?0x41ff3c:0xff2321,s*2.19,.04,-.081,.091,.064,.124);
   if(simple)continue;
   for(const side of [-1,1]){
    const x=s*.825+side*.049;
    panel([[-1.658,.08],[-1.707,.647],[-1.449,.277],[-1.434,.084]],pearl,0,.008,x);
    panel([[-1.674,.087],[-1.693,.389],[-1.501,.204],[-1.455,.086]],olive,0,.011,x);
   }
   wing(olive,.109,.012,[[.762,.338],[1.601,.174],[1.462,.04],[.985,.134]]);
   for(const x of [1.871,1.986])a(box,ice,s*x,.113,-.098,.057,.013,.438);
   a(box,slate,s*.825,.013,-1.357,.153,.16,.139);
  }
  if(!simple)for(const z of [.084,.183])for(const s of [-1,1])
   a(box,0xffffff,-1.161+s*.061,.128,z,.16,.018,.039,0,.56*s);
 });
}
function propeller(){
 return shape('pusher',a=>{
  a(tube,black,0,0,0,.093,.164,.093,Math.PI/2);
  for(let i=0;i<4;i++){
   const angle=i*Math.PI/2;
   a(box,dark,-.263*Math.sin(angle),.263*Math.cos(angle),0,.083,.412,.037,0,0,angle+.12);
  }
 });
}
export function mapUnits(world){
 const pools=new Map(),body=new T.Object3D(),part=new T.Object3D(),matrix=new T.Matrix4();
 const matte=new T.MeshStandardMaterial({vertexColors:true,metalness:.24,roughness:.61});
 const flat=new T.MeshLambertMaterial({vertexColors:true}),glow=new T.MeshBasicMaterial({transparent:true,opacity:.58,depthWrite:false});
 const dust=new T.MeshBasicMaterial({transparent:true,opacity:.27,depthWrite:false});
 const running=flat.clone(),stride={value:0};
 running.onBeforeCompile=shader=>{
  shader.uniforms.stride=stride;
  shader.vertexShader='uniform float stride;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   vec3 transformed=position;
   float stepPhase=stride+instanceMatrix[3].x*1.9+instanceMatrix[3].z*.7;
   float swing=sin(stepPhase)*sign(position.x);
   float leg=clamp((.37-position.y)*3.,0.,1.);
   transformed.z+=swing*leg*.237;
   transformed.y+=abs(swing)*leg*.088;
   if(abs(position.x)>.15&&position.y>.37&&position.y<.71)
     transformed.z-=swing*.058;
  `);shader.vertexShader=steady(shader.vertexShader);
 };
 const tint=new T.Color(),size=new T.Vector2();
 // Гирлянды на машинах и разведчике: те же лампочки, что на домах, — светят и поверх ночного затемнения.
 const LIGHTS=1400,shared={time:{value:0},high:{value:1},dense:{value:1},bulb:{value:.42},least:{value:3},night:{value:0}},spots=winter?new T.BufferGeometry():null;let lit=0,lamps=null;
 if(winter){for(const [k,n] of [['position',3],['tint',3],['turn',1]])spots.setAttribute(k,new T.BufferAttribute(new Float32Array(LIGHTS*n),n).setUsage(T.DynamicDrawUsage));lamps=new T.Points(spots,lampMaterial(shared,false));lamps.name='truck-garland';lamps.renderOrder=1002;lamps.frustumCulled=false;lamps.raycast=()=>{};world.add(lamps)}
 const TONES=tones.party.map(c=>{const k=new T.Color(c).getHex(T.SRGBColorSpace);return [(k>>16)/255,(k>>8&255)/255,(k&255)/255]}),at=new T.Vector3();
 const TRUCK=[];if(winter){for(let i=0;i<6;i++)for(const s of [-1,1])TRUCK.push([s*.66,1.17-.07*Math.sin(i/5*Math.PI),-1.16+i*.39]);for(const x of [-.42,0,.42])TRUCK.push([x,1.12,-1.31],[x,.98,1.27]);for(let i=0;i<9;i++){const f=i/9,w=.36*(1-f)+.06;TRUCK.push([w*Math.cos(i*2.1),1.86+f*.78,-.119+w*Math.sin(i*2.1)])}}
 const WING=[];if(winter){for(let i=0;i<7;i++)for(const s of [-1,1]){const x=.3+i*.3;WING.push([s*x,.13,.49-(x-.1)*.2],[s*x,.13,-.5+(x-.1)*.09])}for(const s of [-1,1])for(let i=0;i<4;i++)WING.push([s*.825,.12,-.5-i*.33])}
 function festoon(list,t,low,pair){
  if(!winter)return;const step=low?2:1,blink=Math.floor(t*2.4);
  for(let i=0;i<list.length&&lit<LIGHTS;i+=step){
   const k=pair?i%2*2:i%5;if(!low&&!((i+blink)%4))continue;
   at.fromArray(list[i]).applyMatrix4(body.matrix);spots.attributes.position.setXYZ(lit,at.x,at.y,at.z);spots.attributes.tint.setXYZ(lit,...TONES[k]);spots.attributes.turn.setX(lit++,i*2);
  }
 }

 function put(g,mat,x,y,z,w=1,h=w,d=w,rx=0,ry=0,rz=0,color=0xffffff){
  const key=g.id+'-'+mat.id;
  let m=pools.get(key);
  if(!m||m.count===m.instanceMatrix.count){
   const next=new T.InstancedMesh(g,mat,m?m.count*2:16);next.frustumCulled=false;next.count=m?.count||0;
   if(m){next.instanceMatrix.array.set(m.instanceMatrix.array);next.setColorAt(0,tint);next.instanceColor.array.set(m.instanceColor.array);m.removeFromParent();m.dispose()}
   world.add(next);pools.set(key,next);m=next;
  }
  part.position.set(x,y,z);part.scale.set(w,h,d);part.rotation.set(rx,ry,rz);part.updateMatrix();
  if(g.name)m.name=g.name;
  m.setMatrixAt(m.count,matrix.multiplyMatrices(body.matrix,part.matrix));m.setColorAt(m.count++,tint.setHex(color));
 }
 let particles=0;
 function puff(...args){if(particles++<C.particles)put(ball,dust,...args)}
 function pose(x,y,z,dir,scale){
  body.position.set(x,y,z);body.rotation.set(0,dir,0);body.scale.setScalar(scale);body.updateMatrix();
 }
 function update(list,posts,roster,t,mode,x,z,range){
  stride.value=wrap(t*11);particles=0;lit=0;for(const m of pools.values())m.count=0;
  const low=mode==='low',high=mode==='high',mat=high?matte:flat;
  for(const p of posts){
   if(!p.strength||Math.hypot(p.x-x,p.y-z)>range)continue;
   pose(p.x,p.top,p.y,0,1);
   const count=low?1:Math.min(4,p.strength);
   for(let i=0;i<count;i++)put(soldier(high),mat,(i-(count-1)/2)*.75,.32,3.37,1,1,1,0,i*.25-.35);
   if(p.guard&&Object.keys(p.guard).some(id=>roster.find(u=>u.id===id)?.kind==='vehicles'))put(armor(),mat,3.1,.32,3.14,.7);
  }
  for(const q of list){
   if(Math.hypot(q.x-x,q.y-z)>range)continue;
   const dir=q.dir;
   pose(q.x,q.top,q.y,dir,q.scale);
   if(q.m.scout){
    if(high)put(ball,dust,0,.07,0,1.37,.025,.57,0,0,0,0x48321f);
    body.position.y+=q.scale*(2.9+.087*Math.sin(t*2));
    body.rotateZ(.052*Math.sin(t*1.59));body.rotateX(.031*Math.cos(t*2.1));body.updateMatrix();
    put(drone(!high),mat,0,0,0);
    put(propeller(),mat,0,0,-.921,1,1,1,0,0,t*38);festoon(WING,t,low,true);
    if(high){
     put(ball,glow,0,-.255,1.209,.083,.083,.065,0,0,0,0x00baff);
     for(const s of [-1,1]){
      const r=.079+.027*Math.sin(t*3.42);
      put(ball,glow,s*2.19,.051,-.076,r,.065,r,0,0,0,s<0?0x35ff41:0xff1919);
     }
    }
   }else{
    if(q.parked){
     put(truck(!high),mat,0,.06,0);festoon(TRUCK,t,low);
     for(const i of [-1,1])for(const n of [-.86,0,.86])put(tire(!high),mat,i*.65,.33,n);
     continue;
    }
    put(truck(!high),mat,0,.06+.032*Math.sin(11*t),0,1,1,1,.026*Math.sin(t*6),0,.018*Math.cos(t*5));festoon(TRUCK,t,low);
    for(const i of [-1,1]){
     for(const n of [-.86,0,.86])put(tire(!high),mat,i*.65,.33,n,1,1,1,t*6);
     if(high)put(ball,glow,i*.488,.767,1.458,.13,.095,.14,0,0,0,0xffec98);
     if(high)put(ball,dust,i*.45,.37,2.11,.32,.04,.98,0,0,0,0xffdf98);
     if(!low)for(let j=0;j<6;j++){
      const f=(t*1.32+j/6)%1;
      puff(i*(.61+f*.45),.2+f*.46,-1.2-f*2,.32*(1-f),.39*(1-f),.55*(1-f),0,0,0,j?0xe8c08c:0x696862);
     }
    }
    if(!low){
     if(Math.hypot(q.x-x,q.y-z)<Math.min(22,range*.72)){
      for(let i=0;i<(high?4:2);i++){
       const phase=t*11+i*1.69;
       put(soldier(true),running,i%2?1.483:-1.483,.028+.04*Math.abs(Math.sin(phase)),i<2?.551:-.683,.749);
      }
     }
     const units=Object.entries(q.m.army||{}).filter(([id,n])=>n>0&&['vehicles','air'].includes(roster.find(u=>u.id===id)?.kind)).sort((a,b)=>b[1]-a[1]).slice(0,4);
     units.forEach(([id,n],j)=>{
      const u=roster.find(u=>u.id===id);
      const model=u?.kind==='vehicles'?armor():drone(!high);
      put(model,mat,j%2?1.23:-1.23,u?.kind==='air'?2.5:.1+.07*Math.abs(Math.sin(t*8+j)),-2.1-1.65*Math.floor(j/2),.88);
     });
    }
   }
  }
  if(lamps){lamps.visible=lit>0;spots.setDrawRange(0,lit);if(lit)for(const k in spots.attributes)spots.attributes[k].needsUpdate=true;renderer.getDrawingBufferSize(size);shared.time.value=t%3600;shared.high.value=size.y;shared.least.value=3.2*renderer.getPixelRatio();shared.night.value=gloom()}
  for(const m of pools.values()){
   m.visible=!!m.count;m.castShadow=high&&(m.material===matte||m.material===running);
   if(m.count){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}
  }
 }
 return {update,dispose(){for(const m of pools.values()){m.removeFromParent();m.dispose()}for(const mat of [matte,flat,running,glow,dust])mat.dispose();if(lamps){lamps.removeFromParent();spots.dispose();lamps.material.dispose()}}};
}
// Детали моделей для картинок в радаре (img/ride): сняты один раз с тех же моделей, что ездят по карте.
export const rideParts={truck,tire,drone,propeller};
