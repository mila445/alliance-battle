// Городок Санты на общей карте: огромная ёлка, трон с Сантой, пряничные домики, мастерская игрушек, поезд с подарками и эльфы.
// Участок отдаёт сервер (map.north): баз и точек там нет, поэтому городок всегда на одном месте. Размеры — для круга в 14 клеток.
import {THREE as T} from './core.js';
import {bare,plan} from './winter.js';
import {clay} from './clay.js';
import {shape} from './desert.js';
import {crown,TREE} from './map-tree.js';
import {tones} from './garland.js';
import {elf,Crew} from './elf.js';
import {house,lolly,stick,gift,post,cane,deer,sitter,ICING,RED,CANDY,HEAD} from './winter-parts.js';
import {AMBER,LAMP,WARM} from './winter-night.js';
const {sin,cos,PI,atan2,hypot,min,max}=Math,tau=PI*2;
const BIG=2.55,TOP=[0,-2.2],LOOP=6.9,THRONE=[0,6.9];
const HOMES=[[-9.3,-3.6,1.05,0,.92],[9.3,-3.9,-1.05,1,.92],[-5.9,-9.9,.45,2,.8],[6.1,-9.9,-.45,0,.8],[10.7,2.6,-1.5,2,.72]];
const SHOP=[-10.1,3.3,1.35];
const LAMPS=[...Array(12)].map((_,i)=>{const a=PI/2+PI/12+i*tau/12;return [12.7*cos(a),12.7*sin(a)]});
const BENCH=[[-5.6,8.7,.45],[5.9,8.7,-.45]];
// ---------- лепка ----------
function throne(){
 const k=clay(),red=0xb4161f,deep=0x7a0d14,gold=0xf0b840,wood=0x5d3a22;
 k.put(new T.CylinderGeometry(2.5,2.8,.3,22),0xe9f1f9,new T.Matrix4().makeTranslation(0,.15,0));k.put(new T.CylinderGeometry(2.05,2.2,.28,22),red,new T.Matrix4().makeTranslation(0,.43,0));k.put(new T.TorusGeometry(2.1,.07,6,30),gold,new T.Matrix4().makeRotationX(PI/2).setPosition(0,.55,0));
 // Спинка: высокая, с красной обивкой и золотой рамой.
 const back=(w,h,r)=>{const S=new T.Shape();S.moveTo(-w,0);S.lineTo(w,0);S.lineTo(w*1.06,h*.72);S.quadraticCurveTo(w*.95,h*.98,0,h);S.quadraticCurveTo(-w*.95,h*.98,-w*1.06,h*.72);S.closePath();return new T.ExtrudeGeometry(S,{depth:r,bevelEnabled:true,bevelThickness:.05,bevelSize:.05,bevelSegments:2,curveSegments:12})};
 k.put(back(1.16,4.5,.24),gold,new T.Matrix4().makeTranslation(0,.55,-1.15));k.put(back(.94,4.15,.16),red,new T.Matrix4().makeTranslation(0,.62,-.98));
 for(let y=0;y<5;y++)for(let x=-1;x<=1;x++){if((y+x)&1)continue;k.ball(gold,x*.5,1.7+y*.55,-.77,.07,.07,.04,0,0,0,6)}
 k.box(wood,0,1,-.1,2.2,.5,1.7);k.box(gold,0,1.27,-.1,2.3,.09,1.8);k.ball(deep,0,1.33,-.05,.95,.2,.82,0,0,0,14);
 for(const s of [-1,1]){
  k.tube(gold,[[s*1.12,.6,.68,.11],[s*1.12,1.4,.68,.1],[s*1.12,1.95,.7,.12]],8);k.tube(red,[[s*1.12,1.98,-.8,.15],[s*1.12,2,-.1,.17],[s*1.12,1.99,.72,.15]],9);k.ball(gold,s*1.12,2,.86,.19,.19,.12,0,0,0,9);
  k.ball(gold,s*1.22,3.95,-1.02,.2,.24,.2,0,0,0,9);cane(k,[[s*2.05,.5,.9],[s*2.05,2.2,.9],[s*2.05,2.9,.9],[s*2.17,3.35,.9],[s*2.5,3.55,.9],[s*2.82,3.3,.9],[s*2.88,3,.9]],.15,7);
 }
 for(let j=0;j<5;j++){const a=PI/2+j*tau/5;k.put(new T.ConeGeometry(.17,.5,4),0xffdf6b,new T.Matrix4().compose(new T.Vector3(.27*cos(a),5.35+.27*sin(a),-1),new T.Quaternion().setFromEuler(new T.Euler(0,0,a-PI/2)),new T.Vector3(1,1,.6)))}k.ball(0xffdf6b,0,5.35,-1,.2,.2,.13,0,0,0,8);
 return k.done();
}
const santa=free=>{const k=clay();sitter(k,free);return k.done()};
// Поднятая рука: плечо в нуле, машет вокруг него.
function hand(){const k=clay();k.tube(0xb81c22,[[0,0,0,.13],[.2,.2,.05,.125],[.3,.52,.1,.1]],9);k.tube(0xf7f4ee,[[.29,.5,.1,.115],[.31,.58,.11,.115]],9);k.ball(0x2f5f3a,.33,.7,.12,.085,.115,.07,0,0,0,8);k.ball(0x2f5f3a,.25,.66,.15,.035,.06,.035,0,0,.6,6);return k.done()}
// Верстак с игрушками: мишка, кубики, машинка и коробки.
function bench(n){
 const k=clay(),wood=0x9a6435;
 k.box(wood,0,.86,0,3.1,.14,1.25);for(const x of [-1.35,1.35])for(const z of [-.45,.45])k.box(0x6d4322,x,.43,z,.16,.86,.16);k.box(0xf6faff,0,.02,0,3.5,.05,1.7);
 if(n){for(const [x,y,c] of [[-1.05,1.07,0],[-.75,1.07,1],[-.9,1.35,2]])k.box(CANDY[c],x,y,-.1,.27,.27,.27,0,x);
  k.box(0x2f6fc4,.1,1.13,0,.75,.2,.38);k.box(0x2f6fc4,.02,1.3,0,.4,.2,.34);for(const x of [-.14,.34])for(const z of [-.2,.2])k.ball(0x1c1f22,x,1.02,z,.1,.1,.05,0,0,0,8)}
 else {const fur=0xa8693a;k.ball(fur,-.85,1.22,0,.24,.28,.21);k.ball(fur,-.85,1.6,.02,.2,.19,.18);k.ball(0xe6c79a,-.85,1.56,.17,.09,.075,.07,0,0,0,7);k.ball(0x1b1412,-.85,1.59,.235,.03,.025,.02,0,0,0,5);
  for(const s of [-1,1]){k.ball(fur,-.85+s*.15,1.75,.02,.075,.075,.05,0,0,0,7);k.ball(fur,-.85+s*.25,1.3,.1,.075,.15,.08,0,0,s*.6,7);k.ball(fur,-.85+s*.14,1.02,.2,.09,.09,.15,0,0,0,7);k.ball(0x1b1412,-.85+s*.07,1.64,.18,.02,.022,.015,0,0,0,5)}
  k.box(RED,-.85,1.42,.18,.2,.06,.05)}
 for(const [x,c,r] of [[.95,0xd8232a,0xffd75e],[1.32,0x2fae5a,0xfffaf2]]){k.box(c,x,1.13,.05,.36,.36,.36,0,x);k.box(r,x,1.13,.05,.375,.375,.08,0,x);k.box(r,x,1.13,.05,.08,.375,.375,0,x)}
 return k.done();
}
// Полюс: полосатый столб с золотым шаром.
function pole(){const k=clay();k.ball(ICING,0,.05,0,.8,.3,.8);cane(k,[[0,0,0],[0,1.5,0],[0,3.4,0]],.27,10);k.ball(0xffcf4a,0,3.75,0,.45,.45,.45,0,0,0,14);return k.done()}
function wagon(kind){
 const k=clay(),wheel=(x,z,r)=>{for(const s of [-1,1]){k.put(new T.CylinderGeometry(r,r,.1,12),0x2b2320,new T.Matrix4().makeRotationZ(PI/2).setPosition(x+s*.47,r,z));k.ball(0xffcf4a,x+s*.53,r,z,.05,.07,.07,0,0,0,6)}};
 if(!kind){k.box(0x22704a,0,.62,-.42,.95,.72,.7);k.box(0x174f35,0,1.35,-.42,.92,.75,.68);k.box(0xffe9a8,0,1.42,-.42,.95,.36,.42);k.box(RED,0,1.8,-.42,1.15,.13,.95);k.box(ICING,0,1.89,-.42,1.1,.08,.9);
  k.put(new T.CylinderGeometry(.38,.38,1.15,14),RED,new T.Matrix4().makeRotationX(PI/2).setPosition(0,.72,.42));k.put(new T.TorusGeometry(.38,.05,6,16),0xffcf4a,new T.Matrix4().makeTranslation(0,.72,1));k.put(new T.CylinderGeometry(.2,.12,.6,10),0x2b2320,new T.Matrix4().makeTranslation(0,1.3,.68));k.ball(0xffcf4a,0,1.15,.2,.13,.16,.13,0,0,0,8);k.ball(0xffe9a8,0,.8,1.04,.12,.12,.06,0,0,0,8);wheel(0,-.5,.26);wheel(0,.15,.22);wheel(0,.75,.22);k.box(RED,0,.25,1.12,.8,.16,.2)}
 else{const c=[0,0x2f6fc4,0xd8232a,0x2fae5a][kind];k.box(c,0,.52,0,.98,.5,1.35);k.box(0xffcf4a,0,.79,0,1.04,.07,1.42);wheel(0,-.42,.21);wheel(0,.42,.21);
  for(const [x,z,s,a,h] of [[-.2,-.35,.42,.3,.95],[.22,-.1,.46,-.4,1],[-.15,.35,.44,.7,.98],[.05,.05,.4,.1,1.32]]){const q=CANDY[(kind*2+Math.round(z*9)+9)%6];k.box(q,x,h,z,s,s,s,0,a);k.box(ICING,x,h,z,s*1.03,s*1.03,s*.2,0,a);k.box(ICING,x,h,z,s*.2,s*1.03,s*1.03,0,a)}}
 return k.done();
}
// Земля: утоптанный снег, круговая дорожка, рельсы и красная дорожка к трону. Высоты разнесены, чтобы слои не мерцали.
function yard(rich){
 const k=clay(),flat=(r0,r1,y,c,n=64)=>k.put(new T.RingGeometry(r0,r1,n,1),c,new T.Matrix4().makeRotationX(-PI/2).setPosition(0,y,0));
 k.put(new T.CylinderGeometry(13.4,14,.1,64,1),0xf4f9ff,new T.Matrix4().makeTranslation(0,.05,0));flat(11.2,12.1,.13,0xd3e2f0);
 for(let i=0;i<64;i++){const a=i*tau/64;k.box(i%2?RED:ICING,13.35*cos(a),.2,13.35*sin(a),.36,.3,1.33,0,-a)}
 const at=(r,y,c,w)=>k.put(new T.RingGeometry(r-w,r+w,72,1),c,new T.Matrix4().makeRotationX(-PI/2).setPosition(TOP[0],y,TOP[1]));at(LOOP,.14,0xc9d9e8,.8);at(LOOP-.42,.24,0x59636d,.07);at(LOOP+.42,.24,0x59636d,.07);
 for(let i=0;i<(rich?52:26);i++){const a=i*tau/(rich?52:26);k.box(0x7a5230,TOP[0]+LOOP*cos(a),.18,TOP[1]+LOOP*sin(a),1.25,.07,.2,0,-a)}
 k.box(0xc21a24,0,.15,11.2,2.1,.08,4.2);for(const s of [-1,1])k.box(0xf0b840,s*1,.18,11.2,.12,.08,4.2);
 return k.done();
}
// Всё неподвижное — одна сетка, и свет в ней уже посчитан (солнце и небо как на карте): телефону остаётся залить готовым цветом.
const SUN=new T.Vector3(-40,65,24).normalize(),RAY=new T.Color(0xfff0de),SKY=new T.Color(0xe3efff),SOIL=new T.Color(0x8fa8c8);
const merge=list=>{
 const n=list.reduce((a,[g])=>a+g.attributes.position.count,0),P=new Float32Array(n*3),C=new Uint8Array(n*4),v=new T.Vector3(),nm=new T.Matrix3();let at=0,q=0;
 for(const [g,m] of list){const {position,normal,color}=g.attributes;nm.getNormalMatrix(m);for(let i=0;i<position.count;i++,at+=3,q+=4){v.fromBufferAttribute(position,i).applyMatrix4(m).toArray(P,at);v.fromBufferAttribute(normal,i).applyMatrix3(nm).normalize();
  const d=max(0,v.dot(SUN))*2.25,h=.5+.5*v.y,lit=k=>(1.7*(SOIL[k]*(1-h)+SKY[k]*h)+d*RAY[k])/PI;
  C[q]=min(255,color.getX(i)*lit('r')*255);C[q+1]=min(255,color.getY(i)*lit('g')*255);C[q+2]=min(255,color.getZ(i)*lit('b')*255);C[q+3]=255}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('color',new T.BufferAttribute(C,4,true));return g;
};
const place=(x,z,a=0,s=1,y=0)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),a),new T.Vector3(s,s,s));
// Гирлянды ёлки и между фонарями: нити для garland.js в клетках городка.
const treeLines=()=>[...crown.map(([y,r],i)=>({tier:0,closed:true,line:[...Array(11)].map((_,j)=>{const a=j*tau/11+i*.35;return [r*1.03*cos(a),y+.26,r*1.03*sin(a)]})})),...crown.map(([y,r,top],i)=>({tier:0,closed:true,line:[...Array(8)].map((_,j)=>{const a=j*tau/8+i*.6;return [r*.66*cos(a),y+(top-y)*.42,r*.66*sin(a)]})}))];
const POST=.82,lampLines=()=>[{tier:0,closed:true,line:(plan().elves?LAMPS:LAMPS.filter((_,i)=>i%2)).map(([x,z])=>[x,(HEAD-.35)*POST,z])}];
let kit=null;
// Модели собираются один раз и остаются до следующего открытия карты.
function build(){
 if(kit)return kit;
 const rich=plan().elves>0,list=[[yard(rich),place(0,0)],[throne(),place(...THRONE,0,1.12,.1)],[bench(0),place(...BENCH[0],1,.1)],[bench(1),place(...BENCH[1],1,.1)],[pole(),place(4.3,11.2,-.2,1,.1)]],glass=[];
 const models=[0,1,2].map(k=>house(k)),home=(x,z,a,kind,s)=>{const m=place(x,z,a,s,.08);list.push([models[kind][0],m]);for(const g of models[kind][1])glass.push(g.clone().applyMatrix4(m))};
 for(const h of rich?HOMES:HOMES.slice(0,3))home(...h);home(...SHOP,1,1.12);
 const lamp=post(),lamps=rich?LAMPS:LAMPS.filter((_,i)=>i%2);for(const [x,z] of lamps)list.push([lamp,place(x,z,0,POST,.1)]);
 if(rich){const L=lolly(),S=stick(),G=gift();for(const [x,z,s] of [[-7.4,-7.3,.8],[8,-7.4,.8],[11.6,-1.2,.7],[-11.9,-.6,.7]])list.push([L,place(x,z,.2,s,.1)]);for(const s of [-1,1])list.push([S,place(s*1.6,12.6,s>0?0:PI,1.2,.1)]);
  for(const [x,z,a,s] of [[-3.3,7,.3,1],[3.2,6.6,-.5,1],[-2.7,8.4,1.2,.8],[2.7,8.2,2,.85],[-7.6,6.2,.4,.9],[7.8,6.1,1.1,.9],[-2.5,1.2,.7,.95],[2.6,1.3,2.2,1]])list.push([G,place(x,z,a,s,.1)])}
 const D=deer();for(const [x,z,a] of rich?[[9.3,6.9,-2.2],[10.6,5.8,-1.3]]:[])list.push([D,place(x,z,a,.95,.1)]);
 const panes=[];for(const g of glass)panes.push(...g.attributes.position.array);
 const bulb=new T.CylinderGeometry(.49,.38,.82,6).toNonIndexed();for(const [x,z] of lamps){const g=bulb.clone();g.translate(0,HEAD+.02,0);g.applyMatrix4(place(x,z,0,POST,.1));panes.push(...g.attributes.position.array)}
 return kit={rich,homes:rich?HOMES:HOMES.slice(0,3),lamps,still:merge(list),panes:new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(panes,3)),santa:santa(1),arm:hand(),cars:[0,1,2,3].map(wagon)};
}
export function northTown(world,zone,elves){
 const K=build(),f=zone.r/14,g=new T.Group();g.name='northTown';g.position.set(zone.x,0,zone.y);g.scale.setScalar(f);world.add(g);
 const skin=bare(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})),paint=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),flat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),shine=new T.MeshBasicMaterial({color:0xffdf8a,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});
 const add=(geo,mat,x=0,y=0,z=0,s=1)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.setScalar(s);m.castShadow=true;m.raycast=()=>{};g.add(m);return m};
 add(K.still,flat);const lit=add(K.panes,shine);lit.castShadow=false;lit.renderOrder=1003;
 const tree=add(shape('xtree',K.rich?2:1),paint,TOP[0],.1,TOP[1],BIG);
 // Санта: сидит на троне и машет рукой.
 const sit=new T.Group();sit.position.set(THRONE[0],-.12,THRONE[1]+.62);sit.scale.setScalar(1.72);g.add(sit);
 const body=new T.Mesh(K.santa,skin),arm=new T.Mesh(K.arm,skin);arm.position.set(.34,1.5,-.42);for(const m of [body,arm]){m.castShadow=true;m.raycast=()=>{};sit.add(m)}
 const cars=K.cars.map(c=>add(c,skin,0,.24,0,1.08));
 const o=new T.Object3D(),v=new T.Vector3();
 // Прогулки эльфов: по кругу дорожки и вокруг ёлки; четверо стучат за верстаками.
 const walk=[...Array(8)].map((_,i)=>({r:i%2?11.65:9.05,a:i*.83,w:(i%2?-1:1)*(.052+.008*(i%3)),k:i%2})),work=[];
 BENCH.forEach(([x,z,a],b)=>{for(const s of [-1,1])work.push({x:x+s*.75*cos(a)-1.05*sin(a)*1,z:z-s*.75*sin(a)-1.05*cos(a),a,k:(b+(s>0))%2})});
 const seen=span=>span<200;
 return {
  zone,tree,
  // Нажали ли на ёлку или городок: экранные точки считает карта.
  hit(a,b,project){const p=project({x:zone.x+TOP[0]*f,y:zone.y+TOP[1]*f},0),q=project({x:zone.x+TOP[0]*f,y:zone.y+TOP[1]*f},(TREE+1)*BIG*f),h=p[1]-q[1],t=(p[1]-b)/h;return t>-.18&&t<1.05&&Math.abs(a-p[0])<h*(.36*(1-max(0,t))+.05)},
  draw(t,span,x,z,festoon,night){
   const near=hypot(x-zone.x,z-zone.y)<span*1.25+zone.r+8;g.visible=near;if(!near)return;
   const n=night?.level||0;shine.opacity=n>.25?min(1,(n-.25)*2.2):0;lit.visible=shine.opacity>0;
   arm.rotation.z=.12+.32*sin(t*3.1)*(sin(t*.55)>-.35?1:.1);body.scale.y=1+.008*sin(t*1.7);
   for(let i=0;i<cars.length;i++){const a=t*.23-i*1.72/LOOP,m=cars[i];m.position.x=TOP[0]+LOOP*cos(a);m.position.z=TOP[1]+LOOP*sin(a);m.rotation.y=-a}
   festoon?.show('northTree',treeLines,{step:.2,sag:.1,deep:.2,tone:()=>tones.party},zone.x+TOP[0]*f,.1*f,zone.y+TOP[1]*f,BIG*f);
   festoon?.show('northLamps',lampLines,{step:.5,sag:.13,deep:.8,tone:()=>tones.party},zone.x,.1*f,zone.y,f);
   if(elves&&span<96){
    const each=plan().elves>9?8:4;
    const put=(k,X,Z,a,ph,stride,wave,lean)=>{o.position.set(zone.x+X*f,.12*f,zone.y+Z*f);o.rotation.set(0,a,0);o.scale.setScalar(.78*f);o.updateMatrix();elves[k].add(o.matrix,ph,stride,wave,lean)};
    for(let i=0;i<each;i++){const e=walk[i],a=e.a+t*e.w,d=e.w>0?1:-1;if(e.r<10&&sin(a)>.3)continue;put(e.k,e.r*cos(a),e.r*sin(a),atan2(-sin(a)*d,cos(a)*d),t*5.2+i*2,.9,i%3?0:.5+.5*sin(t*.7+i),.04)}
    for(const [i,e] of work.entries())put(e.k,e.x,e.z,e.a,t*7+i*1.9,.05,.38+.3*sin(t*7+i*1.9),.12);
   }
   if(n>.02){
    const s=(X,Y,Z,r,c,k)=>night.spot(zone.x+X*f,Y*f,zone.y+Z*f,r*f,c,k*n);
    s(0,.5,2,18,WARM,1);s(...[TOP[0],3],TOP[1],9,LAMP,.75);s(TOP[0],8.5,TOP[1],6.6,LAMP,.7);for(const r of [6,3.6,2.4])s(TOP[0],(TREE+.36)*BIG,TOP[1],r,AMBER,1);
    s(THRONE[0],2.6,THRONE[1],5.6,LAMP,1.3);s(THRONE[0],2.6,THRONE[1]+.5,3.4,LAMP,1);for(const [x,z] of [...K.homes,SHOP]){s(x,2,z,6.2,WARM,.95);s(x,2.2,z,4,LAMP,.6)}
    for(const [x,z] of K.lamps)s(x,HEAD*POST,z,2.1,AMBER,.95);
    if(K.rich)for(const [x,z] of BENCH)s(x,1,z,3.2,LAMP,.7);
   }
  },
  dispose(){g.removeFromParent();skin.dispose();flat.dispose();paint.dispose();shine.dispose()}
 };
}
