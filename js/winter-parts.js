// Детали зимних построек и олень: чистые модели без сцены. Из них собраны городок у базы и городок Санты на карте.
import {steady} from './steady.js';
import {THREE as T} from './core.js';
import {clay} from './clay.js';
const {sin,cos,PI,abs,hypot,floor,min,max}=Math,tau=PI*2;
export const COOKIE=0xb0642c,BAKED=0x7d3f1a,ICING=0xfffaf2,CHOCO=0x4a2413,RED=0xd8232a,CANDY=[0xe8323c,0x35b95a,0xffc02e,0x3d8ff0,0xf06ab8,0xf47a2a];
// ---------- лепка ----------
const flat=(pos)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();return g};
// Полосатая трость: полоски идут винтом, у каждой грани один цвет.
export function cane(k,pts,r,n=8,a=ICING,b=RED,twist=.5){
 const curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),steps=max(10,Math.round(curve.getLength()/(r*1.15))),ring=[],t=new T.Vector3(),u=new T.Vector3(),w=new T.Vector3();
 for(let i=0;i<=steps;i++){const p=curve.getPointAt(i/steps);curve.getTangentAt(i/steps,t);u.set(0,0,1);w.crossVectors(t,u).normalize();u.crossVectors(w,t);ring.push(Array.from({length:n},(_,j)=>p.clone().addScaledVector(u,r*cos(j*tau/n)).addScaledVector(w,r*sin(j*tau/n))))}
 const pos=[],hue=[];
 for(let i=0;i<steps;i++)for(let j=0;j<n;j++){const A=ring[i][j],B=ring[i][(j+1)%n],C=ring[i+1][j],D=ring[i+1][(j+1)%n];pos.push(...A,...B,...C,...B,...D,...C);hue.push(((floor(i*twist+j*2/n)%2)+2)%2?b:a)}
 let q=0;k.put(flat(pos),()=>hue[floor(q++/6)]);
 for(const e of [0,steps]){const p=curve.getPointAt(e/steps);k.ball(a,p.x,p.y,p.z,r,r,r,0,0,0,6)}
}
const gum=(k,c,x,y,z,s)=>{k.ball(c,x,y,z,s,s*.95,s,0,0,0,6)};
export function house(kind){
 const k=clay(),glass=[],W=2.5,D=2.15,H=2.5,top=5.3,wall=(x,y,z)=>new T.Color(COOKIE).lerp(new T.Color(BAKED),min(.7,max(0,.55-y*.3))+.12*sin(x*7+y*5+z*6));
 const roof=[[0x6b3216,0xfffaf2],[0xc92a35,0xfffaf2],[0x2f8f62,0xfffaf2]][kind][0];
 k.box(ICING,0,.06,0,2*W+1.5,.22,2*D+1.5);
 // Стены с фронтоном одним куском.
 const S=new T.Shape();S.moveTo(-W,0);S.lineTo(W,0);S.lineTo(W,H);S.lineTo(0,top);S.lineTo(-W,H);S.closePath();
 k.put(new T.ExtrudeGeometry(S,{depth:2*D,bevelEnabled:false}),wall,new T.Matrix4().makeTranslation(0,.12,-D));
 // Крыша: толстый корж, глазурь сверху и подтёки по краю.
 const slope=Math.atan2(top-H,W),len=hypot(W,top-H)+.75,R=D+.55;
 for(const s of [-1,1]){
  const mx=s*(len/2-.05)*cos(slope),my=top+.22-(len/2-.05)*sin(slope);
  k.box(roof,mx,my,0,len,.24,2*R,0,0,-s*slope);k.box(ICING,s*.62,top-.02,0,1.45,.2,2*R+.06,0,0,-s*slope);
  const ex=s*(len-.1)*cos(slope),ey=top+.2-(len-.1)*sin(slope);
  k.box(ICING,ex,ey,0,.3,.24,2*R+.08,0,0,-s*slope);
  for(let i=0;i<9;i++){const z=-R+.25+i*(2*R-.5)/8,l=.2+.14*((i*7+kind)%3);k.ball(ICING,ex+s*.03,ey-.1-l*.55,z,.13,l,.17,0,0,0,5)}
  // Конфеты на скате.
  for(let r=0;r<2;r++)for(let i=0;i<5;i++){const q=1.75+r*1.05,z=-R+.6+i*(2*R-1.2)/4+(r%2?.25:-.05),x=s*q*cos(slope),y=top+.4-q*sin(slope);k.ball(CANDY[(i*2+r*3+kind+(s>0?1:0))%6],x,y,z,.24,.14,.24,0,0,-s*slope,6)}
  // Глазурь по фронтону с двух сторон.
  for(const f of [-1,1]){k.box(ICING,mx,my-.2,f*(R+.02),len,.2,.14,0,0,-s*slope);k.box(ICING,s*W,H/2+.1,f*D,.2,H,.2)}
 }
 for(let i=0;i<6;i++)gum(k,CANDY[(i+kind)%6],0,top+.42,-R+.35+i*(2*R-.7)/5,.27);
 // Труба с глазурью.
 k.box(BAKED,-1.35,4.95,-.9,.75,1.5,.75);k.box(ICING,-1.35,5.75,-.9,.95,.22,.95);for(const [x,z] of [[-1.7,-.5],[-1,-.5],[-1.75,-1.2]])k.ball(ICING,x,5.6,z,.13,.24,.13,0,0,0,6);
 // Дверь — шоколадка в глазури, окна круглые и с перекладиной.
 const face=D+.13;
 k.box(ICING,0,.98,face-.02,1.42,1.9,.12);k.put(new T.CylinderGeometry(.71,.71,.12,14),ICING,new T.Matrix4().makeRotationX(PI/2).setPosition(0,1.93,face-.02));
 k.box(CHOCO,0,.95,face+.05,1.1,1.75,.1);k.put(new T.CylinderGeometry(.55,.55,.1,14),CHOCO,new T.Matrix4().makeRotationX(PI/2).setPosition(0,1.83,face+.05));
 for(const y of [.55,1.2])for(const x of [-.25,.25])k.box(0x693619,x,y,face+.11,.36,.46,.05);
 k.ball(0xffc02e,.36,.95,face+.15,.08,.08,.08,0,0,0,7);
 const window_=(x,y,z,r,side)=>{
  const m=new T.Matrix4().makeRotationY(side?side*PI/2:0).setPosition(x,y,z),disc=new T.TorusGeometry(r,.1,4,12);k.put(disc,ICING,m);
  const g=new T.CircleGeometry(r,14);g.applyMatrix4(m);glass.push(g.toNonIndexed());k.put(new T.CircleGeometry(r,14),0xf3cf7a,m);
  const bar=(w,h)=>k.put(new T.BoxGeometry(w,h,.07),ICING,m.clone().multiply(new T.Matrix4().makeTranslation(0,0,.05)));bar(2*r,.09);bar(.09,2*r);
 };
 window_(0,3.55,face-.02,.5);for(const s of [-1,1]){window_(s*1.6,1.55,face-.02,.42);window_(s*(W+.02),1.6,0,.5,s);k.box(CANDY[(kind*2+(s>0?1:0))%6],s*1.6,.86,face+.08,1.05,.2,.24);for(const q of [-.3,0,.3])gum(k,CANDY[floor(q*10+kind+9)%6],s*1.6+q,1,face+.12,.12)}
 // Леденцовые столбики у двери.
 for(const s of [-1,1])cane(k,[[s*.95,.15,face+.42],[s*.95,1.1,face+.42],[s*.95,2.25,face+.42]],.11,5);
 k.box(ICING,0,2.62,face+.3,2.5,.2,.85,.18);for(let i=0;i<5;i++)gum(k,CANDY[(i+kind+2)%6],-1+i*.5,2.68,face+.7,.15);
 return [k.done(),glass];
}
export function lolly(){
 const k=clay(),R=1.05,rows=6,cols=24,pos=[],hue=[];k.tube(ICING,[[0,0,0,.075],[0,1.5,0,.075],[0,2.6,0,.075]],7);
 for(const f of [-1,1])for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
  const p=(r,a)=>[R*r*cos(a),3.2+R*r*sin(a),f*(.06+.2*Math.sqrt(max(0,1-r*r)))],step=tau/cols,w=f*.42,a=j*step+i*w,b=a+step,c=a+w,e=b+w,A=p(i/rows,a),B=p((i+1)/rows,c),C=p((i+1)/rows,e),E=p(i/rows,b);
  pos.push(...(f>0?[...A,...B,...C,...A,...C,...E]:[...A,...C,...B,...A,...E,...C]));hue.push(floor(j/4)%2);
 }
 k.put(new T.TorusGeometry(R,.07,5,cols),ICING,new T.Matrix4().makeTranslation(0,3.2,0));
 let q=0;k.put(flat(pos),()=>hue[floor(q++/6)]?RED:ICING);
 for(const s of [-1,1])k.ball(0x2fae5a,s*.24,2.08,.02,.24,.15,.08,0,0,s*.4,7);k.ball(0x2fae5a,0,2.08,.04,.09,.09,.09,0,0,0,6);
 k.ball(ICING,0,.02,0,.55,.2,.5,0,0,0,9);return k.done();
}
export function stick(){const k=clay();cane(k,[[0,0,0],[0,1.3,0],[0,2.2,0],[.14,2.72,0],[.55,2.98,0],[.96,2.72,0],[1.06,2.3,0]],.17,7);k.box(0x2fae5a,0,1.75,.14,.5,.22,.1,0,0,.35);k.box(0x2fae5a,0,1.75,.15,.5,.22,.1,0,0,-.35);k.ball(0xffc02e,0,1.75,.22,.1,.1,.08,0,0,0,7);k.ball(ICING,0,.02,0,.5,.18,.5,0,0,0,9);return k.done()}
export function gift(){
 const k=clay(),one=(c,r,x,z,s,h,a)=>{k.box(c,x,h/2,z,s,h,s,0,a);k.box(r,x,h/2+.01,z,s*1.03,h*1.01,s*.2,0,a);k.box(r,x,h/2+.01,z,s*.2,h*1.01,s*1.03,0,a);for(const q of [-1,1])k.ball(r,x+q*.15*cos(a),h+.1,z-q*.15*sin(a),.18,.1,.1,0,a,q*.4,7)};
 one(0xd8232a,0xffd75e,0,0,.95,.8,.2);one(0x2f8fe0,ICING,.85,.25,.65,.6,-.3);one(0x2fae5a,0xd8232a,.3,.8,.55,.45,.5);return k.done();
}
// Фонарь: леденцовый столб, фонарная клетка, шапка снега и бант.
export const HEAD=4.75;
export function post(){
 const k=clay(),iron=0x22352f,gold=0xe2ad3d;
 k.ball(ICING,0,.02,0,.75,.24,.75,0,0,0,10);k.put(new T.CylinderGeometry(.3,.42,.55,8),iron,new T.Matrix4().makeTranslation(0,.3,0));k.put(new T.TorusGeometry(.3,.05,5,12),gold,new T.Matrix4().makeRotationX(PI/2).setPosition(0,.6,0));
 cane(k,[[0,.5,0],[0,2.4,0],[0,4.2,0]],.15,7);
 k.put(new T.CylinderGeometry(.42,.2,.28,6),iron,new T.Matrix4().makeTranslation(0,4.25,0));
 for(let i=0;i<6;i++){const a=i*tau/6;k.tube(iron,[[.4*cos(a),4.35,.4*sin(a),.035],[.47*cos(a),4.8,.47*sin(a),.035],[.52*cos(a),5.2,.52*sin(a),.035]],4)}
 k.put(new T.ConeGeometry(.72,.5,6),iron,new T.Matrix4().makeTranslation(0,5.45,0));k.put(new T.ConeGeometry(.66,.42,10),ICING,new T.Matrix4().makeTranslation(0,5.6,0));k.ball(gold,0,5.9,0,.1,.12,.1,0,0,0,7);
 for(const s of [-1,1]){k.ball(RED,s*.27,3.72,.17,.27,.17,.09,0,0,s*.45,8);k.ball(RED,s*.16,3.38,.17,.09,.3,.05,0,0,s*.35,7)}k.ball(0xb0161d,0,3.7,.22,.11,.11,.1,0,0,0,7);
 return k.done();
}
// ---------- олень: морда вперёд по +Z, высота в холке 1.35 ----------
export function deer(){
 const k=clay(),coat=0x8a5a35,dark=0x5d3a22,cream=0xe9d9c0,horn=0xd8bf95,hoof=0x231a15;
 const hide=(x,y,z)=>{const c=new T.Color(coat);if(y<.86)c.lerp(new T.Color(cream),min(1,(.86-y)*5));else c.lerp(new T.Color(dark),min(.8,max(0,(y-1.12)*4.5)));if(z<-.66)c.lerp(new T.Color(0xf6ecdc),min(1,(-.66-z)*9));return c};
 k.tube(hide,[[0,1.08,-.8,.1,.13],[0,1.07,-.66,.23,.27],[0,1.04,-.32,.255,.285],[0,1,.06,.24,.27],[0,1.05,.42,.255,.33],[0,1.12,.66,.17,.24],[0,1.16,.76,.07,.1]],12);
 const ruff=(x,y,z)=>new T.Color(coat).lerp(new T.Color(cream),min(1,max(0,(z-.62-(y-1.1)*.42)*4+.35)));
 k.tube(ruff,[[0,1.08,.5,.17,.25],[0,1.34,.76,.135,.19],[0,1.6,.93,.105,.135],[0,1.75,1,.1,.11]],10);
 k.ball(cream,0,1.24,.7,.115,.2,.1,-.45);
 k.tube((x,y,z)=>new T.Color(z>1.36?0xcbb79c:coat).lerp(new T.Color(dark),y>1.8?.35:0),[[0,1.76,.9,.07,.08],[0,1.78,1.02,.125,.135],[0,1.73,1.2,.1,.11],[0,1.66,1.4,.065,.07],[0,1.64,1.49,.05,.05]],10);
 k.ball(0x1b1412,0,1.67,1.5,.045,.035,.035,0,0,0,7);
 for(const s of [-1,1]){
  k.ball(0x15100e,s*.112,1.79,1.12,.022,.028,.028,0,0,0,6);
  k.ball(coat,s*.19,1.86,.93,.12,.045,.065,0,s*.35,s*.42,7);k.ball(cream,s*.195,1.858,.945,.085,.025,.045,0,s*.35,s*.42,6);
  // Рога: главный ствол и отростки.
  k.tube(horn,[[s*.06,1.86,.97,.03],[s*.2,2.1,.8,.026],[s*.38,2.38,.74,.021],[s*.4,2.66,.92,.013],[s*.32,2.8,1.05,.005]],6);
  for(const [a,b,c,d,e,f] of [[.12,1.98,.89,.15,2.1,1.2],[.29,2.24,.76,.42,2.4,.5],[.38,2.42,.76,.56,2.62,.78],[.4,2.58,.86,.53,2.78,.98]])k.tube(horn,[[s*a,b,c,.02],[s*(a+d)/2,(b+e)/2-.03,(c+f)/2,.015],[s*d,e,f,.004]],5);
 }
 k.tube(0xfbf4e8,[[0,1.17,-.78,.05],[0,1.24,-.93,.06],[0,1.2,-1.03,.012]],7);
 // Ноги: joint = бедро по высоте, бедро по длине, колено, сдвиг шага.
 for(const [s,z,off,rear] of [[-1,.46,2.7,0],[1,.46,3.3,0],[-1,-.54,0,1],[1,-.54,.6,1]]){
  k.joint=[.98,z,rear?.56:.5,off+10];const x=s*.145;
  const leg=(X,y)=>new T.Color(coat).lerp(new T.Color(dark),min(1,max(0,(.75-y)*2.2)));
  if(rear){k.tube(leg,[[x,1.02,z,.12,.19],[x,.8,z+.05,.085,.13],[x,.56,z-.07,.043,.055],[x,.3,z-.03,.032,.036],[x,.1,z,.034,.036]],7)}
  else k.tube(leg,[[x,1,z,.095,.13],[x,.76,z,.062,.075],[x,.5,z+.015,.045,.05],[x,.28,z,.031,.034],[x,.1,z,.033,.035]],7);
  k.box(hoof,x,.05,z+.02,.075,.1,.105);
 }
 return k.done();
}
// Сидящий Санта лицом по +Z; free — какую руку не лепить (её рисуют отдельно, чтобы махала).
export function sitter(k,free=0){
 const red=0xb81c22,gold=0xe8b545,fur=0xf7f4ee,skin=0xe8b08d;
 // Санта.
 k.ball(red,0,1.3,-.42,.4,.46,.38,0,0,0,14);k.tube(fur,[[0,.98,-.42,.36,.33],[0,1.06,-.42,.37,.34]],14);
 k.tube(0x1c1a1a,[[0,1.2,-.42,.405,.385],[0,1.27,-.42,.41,.39]],14);k.box(gold,0,1.235,-.02,.14,.11,.05);
 k.ball(skin,0,1.86,-.36,.2,.21,.2,0,0,0,12);k.ball(0xe58f78,0,1.85,-.15,.05,.045,.05,0,0,0,7);
 for(const s of [-1,1]){k.ball(0x241a16,s*.075,1.91,-.17,.022,.026,.02,0,0,0,6);k.ball(fur,s*.08,1.965,-.18,.06,.022,.03,0,0,-s*.2,6);k.ball(fur,s*.08,1.79,-.15,.09,.035,.045,0,0,s*.35,7);
  if(s!==free){k.tube(red,[[s*.34,1.52,-.42,.13],[s*.47,1.28,-.16,.12],[s*.3,1.22,.2,.1]],9);k.tube(fur,[[s*.31,1.222,.17,.115],[s*.27,1.22,.24,.115]],9);k.ball(0x2f5f3a,s*.25,1.22,.32,.085,.08,.1,0,0,0,8);}
  k.tube(red,[[s*.18,1,-.2,.16],[s*.2,.96,.16,.14],[s*.2,.7,.26,.1]],8);k.tube(0x17181b,[[s*.2,.72,.26,.105],[s*.2,.56,.27,.1],[s*.2,.54,.42,.07]],8)}
 k.ball(fur,0,1.68,-.2,.19,.25,.13,.15,0,0,12);k.ball(fur,0,1.84,-.44,.225,.2,.17,0,0,0,10);
 k.tube(fur,[[0,1.98,-.37,.225,.225],[0,2.05,-.38,.22,.22]],14);
 k.tube(red,[[0,2.02,-.38,.205],[0,2.2,-.42,.16],[.04,2.34,-.56,.1],[.08,2.32,-.74,.05]],10);k.ball(fur,.09,2.29,-.79,.075,.075,.075,0,0,0,9);
}
// amp — размах: 0 стоят, 1 скачут.
export function gallop(material,time,amp={value:1}){
 material.onBeforeCompile=sh=>{
  sh.uniforms.runT=time;sh.uniforms.amp=amp;
  sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
  attribute vec4 joint;attribute float beat;uniform float runT,amp;
  mat2 spin(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}`)
  .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
  float ph=runT*9.5+beat;float isLeg=step(5.,joint.w);float lp=ph+joint.w-10.;
  float hip=amp*isLeg*(.12+.72*sin(lp)),knee=amp*isLeg*step(position.y,joint.z)*(.25+.95*max(0.,sin(lp+1.35)));float rearing=amp*.085*sin(ph+.6);
  if(joint.y>0.)knee*=1.15;
  objectNormal.yz=spin(rearing)*(spin(hip)*(spin(-knee)*objectNormal.yz));`)
  .replace('#include <begin_vertex>',`#include <begin_vertex>
  transformed.yz=spin(-knee)*(transformed.yz-vec2(joint.z,joint.y))+vec2(joint.z,joint.y);
  if(isLeg>.5)transformed.yz=spin(hip)*(transformed.yz-joint.xy)+joint.xy;
  if(position.y>1.3&&position.z>.45)transformed.y+=.045*sin(ph+2.2)*(position.z-.45);
  transformed.yz=spin(rearing)*(transformed.yz-vec2(1.,0.))+vec2(1.,0.);
  transformed.y+=amp*(.16*max(0.,sin(ph+1.9))-.02);`);sh.vertexShader=steady(sh.vertexShader);
 };
 return material;
}
// ---------- сани, Санта и мешок ----------
export function sleigh(rider=true){
 const k=clay(),red=0xb81c22,deep=0x7d1016,gold=0xe8b545,wood=0x5b3a22,fur=0xf7f4ee,skin=0xe8b08d;
 // Борт: силуэт с высокой спинкой и завитком спереди.
 const S=new T.Shape();S.moveTo(-1.15,.42);S.lineTo(.95,.42);S.quadraticCurveTo(1.42,.5,1.5,.98);S.quadraticCurveTo(1.5,1.24,1.28,1.2);S.quadraticCurveTo(1.12,.86,.72,.84);S.lineTo(-.25,.84);S.quadraticCurveTo(-.72,.92,-.86,1.42);S.quadraticCurveTo(-.98,1.74,-1.3,1.66);S.quadraticCurveTo(-1.46,1,-1.15,.42);
 const turn=(x,s)=>new T.Matrix4().makeRotationY(-PI/2).setPosition(x,0,0);
 for(const s of [-1,1])k.put(new T.ExtrudeGeometry(S,{depth:.07,bevelEnabled:true,bevelThickness:.025,bevelSize:.025,bevelSegments:2,curveSegments:10}),red,turn(s*.62+.035));
 k.box(deep,0,.46,-.1,1.24,.1,2.1);k.box(red,0,.7,1.12,1.22,.52,.09,-.35);k.box(red,0,1.05,-1.12,1.22,1.12,.1,.16);k.box(deep,0,.72,-.62,1.16,.46,.7);k.ball(0x9c1a20,0,.98,-.6,.56,.13,.36);
 for(const s of [-1,1]){
  // Золотой кант и полозья с завитком.
  k.tube(gold,[[s*.67,1.68,-1.28,.035],[s*.67,1.44,-.86,.035],[s*.67,.96,-.6,.035],[s*.67,.86,-.2,.035],[s*.67,.86,.7,.035],[s*.67,.94,1.08,.035],[s*.67,1.22,1.3,.035]],6);
  k.tube(gold,[[s*.6,.07,-1.55,.04],[s*.6,.06,-.6,.045],[s*.6,.06,.7,.045],[s*.6,.12,1.45,.045],[s*.6,.42,1.92,.04],[s*.6,.78,1.86,.035],[s*.6,.82,1.62,.03],[s*.6,.66,1.6,.015]],7);
  for(const z of [-1,-.1,.8])k.tube(wood,[[s*.6,.08,z,.035],[s*.6,.45,z,.035]],5);
  k.ball(gold,s*.685,.66,.35,.03,.11,.11,0,0,0,8);k.ball(gold,s*.685,.66,-.35,.03,.11,.11,0,0,0,8);
 }
 if(rider)sitter(k);
 // Мешок и подарки.
 k.ball(0x8a5f34,0,1.42,-1.05,.55,.56,.4,.1,0,0,12);k.tube(0x8a5f34,[[0,1.85,-1.05,.2],[0,2,-1.08,.12],[0,2.12,-1.1,.22]],10);k.tube(gold,[[0,1.96,-1.07,.15],[0,2.01,-1.08,.15]],10);
 for(const [c,r,x,y,z,s,a] of [[0x2f8f5b,gold,-.36,1.92,-.94,.3,.3],[0x2f6fc4,fur,.36,1.86,-1,.32,-.4],[0xd8a12c,red,.02,.62,.72,.32,.5],[0x6f3fa8,gold,-.34,.6,.8,.24,-.2]]){k.box(c,x,y,z,s,s,s,0,a);k.box(r,x,y,z,s*1.03,s*1.03,s*.2,0,a);k.box(r,x,y,z,s*.2,s*1.03,s*1.03,0,a);k.ball(r,x,y+s*.56,z,s*.2,s*.1,s*.2,0,0,0,6)}
 // Фонари.
 for(const s of [-1,1]){k.tube(0x2a2420,[[s*.67,.98,1.2,.02],[s*.7,1.42,1.36,.02]],5);k.ball(0xffd877,s*.7,1.36,1.42,.075,.1,.075,0,0,0,8)}
 return k.done();
}
