// Модели города Санты. Чистые функции: ничего не ставят в сцену. q — подробность: 0 экономно, 1 средне, 2 по максимуму.
import {THREE as T} from './core.js';
import {clay} from './clay.js';
import {cane,sitter,ICING,RED,CANDY} from './winter-parts.js';
const {sin,cos,PI,abs,min,max,hypot,floor}=Math,tau=PI*2;
const M=(x=0,y=0,z=0,ry=0,s=1)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),ry),new T.Vector3(s,s,s));
const flatGeo=pos=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();return g};
const cyl=(k,c,x,y,z,r0,r1,h,n=12)=>k.put(new T.CylinderGeometry(r1,r0,h,n),c,M(x,y+h/2,z));
const cone=(k,c,x,y,z,r,h,n=12)=>k.put(new T.ConeGeometry(r,h,n),c,M(x,y+h/2,z));
const GOLD=0xf2bb42,WOOD=0x7d5130,DARK=0x3b2618,GLASS=0xffd98a;
const mix=(a,b,t)=>new T.Color(a).lerp(new T.Color(b),t);
// Окно: рама, стекло и переплёт. Стекло отдельно уходит в список ночного света.
function pane(k,glass,x,y,z,w,h,a=0,frame=ICING){
 const m=M(x,y,z,a);k.put(new T.BoxGeometry(w+.22,h+.22,.1),frame,m);const g=new T.PlaneGeometry(w,h);g.translate(0,0,.07);g.applyMatrix4(m);glass.push(g.clone().toNonIndexed());k.put(g,GLASS);
 k.put(new T.BoxGeometry(.06,h,.05),frame,m.clone().multiply(M(0,0,.08)));k.put(new T.BoxGeometry(w,.06,.05),frame,m.clone().multiply(M(0,0,.08)));
 k.put(new T.BoxGeometry(w+.36,.13,.26),0xffffff,m.clone().multiply(M(0,-h/2-.12,.1)));
}
function wreath(k,x,y,z,r=.3){for(let i=0;i<9;i++){const a=i*tau/9;k.ball(i%3?0x1f7a4d:RED,x+r*cos(a),y+r*sin(a),z,.11,.11,.07,0,0,0,5)}k.ball(RED,x,y-r,z+.05,.13,.08,.05,0,0,0,5)}
// Двускатная крыша со снегом: свес, сугроб сверху и наплывы по краю.
function gable(k,x,y,z,w,d,h,roof,q,wall,a=0){
 const s=Math.atan2(h,w/2),len=hypot(w/2,h)+.42,at=(m)=>M(x,y,z,a).multiply(m);
 const S=new T.Shape();S.moveTo(-w/2,0);S.lineTo(w/2,0);S.lineTo(0,h);S.closePath();k.put(new T.ExtrudeGeometry(S,{depth:d,bevelEnabled:false}),wall,at(M(0,0,-d/2)));
 for(const e of [-1,1]){
  const slab=(t,up,l,dd,c)=>{const m=new T.Matrix4().makeRotationZ(-e*s);m.setPosition(e*(l/2)*cos(s)+e*up*sin(s),h-(l/2)*sin(s)+up*cos(s),0);k.put(new T.BoxGeometry(l,t,dd),c,at(m))};
  slab(.16,.05,len,d+.7,roof);slab(.24,.24,len*.93,d+.5,0xfbfdff);
  if(q)for(let i=0;i<5;i++){const u=(len*.93)-.06,X=e*u*cos(s)+e*.2*sin(s),Y=h-u*sin(s)+.14,m=at(M(X,Y-.1*((i*3)%3),-d/2+(i+.5)*d/5));k.put(new T.SphereGeometry(.17,6,4),0xf3f8ff,m.multiply(new T.Matrix4().makeScale(1,1.5,1.7)))}
 }
}
function chimney(k,x,y,z,h=1.5){k.box(0x9c5140,x,y+h/2,z,.6,h,.6);k.box(0x7c3c30,x,y+h,z,.74,.16,.74);k.box(0xfbfdff,x,y+h+.13,z,.66,.14,.66)}
function awning(k,x,y,z,w,d,c){for(let i=0;i<8;i++)k.box(i%2?0xffffff:c,x-w/2+(i+.5)*w/8,y,z,w/8,.1,d,.42);for(let i=0;i<8;i++)k.ball(i%2?0xffffff:c,x-w/2+(i+.5)*w/8,y-d*.21,z+d*.46,w/16,.12,.08,0,0,0,5)}
// Жилой дом: один или два этажа, лавка с навесом по желанию.
export function lodge({w=3.8,d=3.4,floors=1,wall=0xc9543f,roof=0x7a2b22,trim=ICING,shop=0,q=2}={}){
 const k=clay(),glass=[],H=1.95*floors+.35,planks=(x,y,z)=>mix(wall,0xffffff,.05+.05*(floor(y*3.2)%2));
 k.box(0x9aa7b4,0,.14,0,w+.4,.28,d+.4);k.box(0xf4f9ff,0,.05,0,w+1.3,.12,d+1.3);k.box(planks,0,H/2+.2,0,w,H,d);
 for(const x of [-1,1])for(const z of [-1,1])k.box(trim,x*w/2,H/2+.2,z*d/2,.2,H,.2);
 for(let f=1;f<=floors;f++)k.box(trim,0,.2+1.95*f+.1,0,w+.12,.12,d+.12);
 gable(k,0,H+.2,0,w+.1,d,w*.52,roof,q,wall);
 const F=d/2+.03;
 k.box(trim,0,1.02,F,1.02,1.72,.1);k.box(DARK,0,.98,F+.05,.8,1.56,.1);if(q){k.ball(GOLD,.26,.95,F+.13,.06,.06,.06,0,0,0,5);wreath(k,0,1.35,F+.14,.22)}k.box(0xdfe8f1,0,.2,F+.35,1.3,.16,.6);
 for(const s of [-1,1])pane(k,glass,s*w*.33,1.25,F,.62,.8,0,trim);
 if(floors>1)for(const x of [-w*.31,0,w*.31])pane(k,glass,x,3.15,F,.62,.8,0,trim);
 pane(k,glass,0,H+.2+w*.17,F,.55,.6,0,trim);
 for(const s of [-1,1])for(let f=0;f<floors;f++)pane(k,glass,s*(w/2+.03),1.25+f*1.95,0,.8,.8,s*PI/2,trim);
 chimney(k,-w*.27,H+w*.2,-d*.2,1.5);
 if(shop){awning(k,0,2.2,F+.5,w*.95,1.1,shop);k.box(shop,0,2.62,F+.1,w*.6,.42,.12);k.box(0xffffff,0,2.62,F+.17,w*.52,.26,.02)}
 if(q>1){for(const s of [-1,1]){cone(k,0x1f7a4d,s*(w/2+.45),.3,F+.35,.42,1.1,7);cone(k,0xf6faff,s*(w/2+.45),.95,F+.35,.25,.5,7);cyl(k,0x9c5140,s*(w/2+.45),0,F+.35,.25,.3,.3,8)}
  for(let i=0;i<7;i++){const x=-w/2+(i+.5)*w/7;k.ball(0xf4faff,x,H+.22,F+.32,.05,.1+.09*((i*5)%3),.05,0,0,0,4)}}
 return [k.done(),glass];
}
// Фабрика игрушек: цех с пилообразной крышей, полосатые трубы, ворота конвейера, часы, шестерни и мишка на крыше.
export function factory(q){
 const k=clay(),glass=[],W=12.4,D=7.6,H=4.4,brick=(x,y,z)=>mix(0xa8392f,0xd8695a,.18+.16*((floor(y*2.6)+floor((x+z)*1.3+(floor(y*2.6)%2)*.5))%2));
 k.box(0xf4f9ff,0,.06,.5,W+2,.12,D+3);k.box(brick,0,H/2+.1,0,W,H,D);k.box(0x8b98a6,0,.25,0,W+.3,.5,D+.3);k.box(ICING,0,H+.12,0,W+.35,.26,D+.35);
 for(let i=0;i<=4;i++)for(const z of [-1,1])k.box(ICING,-W/2+i*W/4,H/2+.1,z*D/2,.34,H,.3);
 // Зубья крыши: стекло на север, снег на скатах.
 const T4=W/4;for(let i=0;i<4;i++){
  const x=-W/2+i*T4,S=new T.Shape();S.moveTo(0,0);S.lineTo(T4,0);S.lineTo(.1,2);S.closePath();k.put(new T.ExtrudeGeometry(S,{depth:D-.2,bevelEnabled:false}),0x8f3128,M(x,H+.2,-D/2+.1));
  const m=new T.Matrix4().makeRotationZ(-Math.atan2(2,T4-.1));m.setPosition(x+T4/2+.12,H+1.38,0);k.put(new T.BoxGeometry(hypot(T4,2)+.1,.3,D+.1),0xfbfdff,m);
  const g=new T.PlaneGeometry(D-1,1.4);g.applyMatrix4(M(x-.03,H+1.15,0,-PI/2));glass.push(g.clone().toNonIndexed());k.put(g,GLASS);if(q)for(let j=-2;j<=2;j++)k.box(ICING,x-.05,H+1.15,j*1.3,.08,1.5,.1);
 }
 const F=D/2+.03;
 for(const x of [-4.7,4.7])pane(k,glass,x,2.5,F,1.7,1.9);for(const x of [-2.75,2.75])pane(k,glass,x,3.1,F,1,1.1);for(const s of [-1,1])for(const z of [-2.1,.2,2.5])pane(k,glass,s*(W/2+.03),2.4,z,1.3,1.8,s*PI/2);
 // Ворота и конвейер.
 k.box(ICING,0,1.55,F,3.3,3,.2);k.box(0x2a1a14,0,1.4,F+.06,2.7,2.6,.2);const arch=new T.TorusGeometry(1.5,.16,6,14,PI);k.put(arch,RED,M(0,2.75,F+.1));
 k.box(0x47525c,0,.62,F+3.1,1.7,.24,6.2);k.box(0x1f252a,0,.78,F+3.1,1.4,.1,6.2);for(const s of [-1,1]){k.box(GOLD,s*.82,.84,F+3.1,.12,.2,6.2);for(let i=0;i<4;i++)k.box(0x47525c,s*.7,.3,F+.8+i*1.6,.14,.6,.14)}
 // Вывеска: подарок между двумя леденцами, под ней часы.
 k.box(0x1f6b45,0,4.75,F+.12,5,1.25,.25);k.box(GOLD,0,5.4,F+.12,5.2,.12,.32);k.box(GOLD,0,4.1,F+.12,5.2,.12,.32);
 k.box(RED,0,4.7,F+.3,.72,.62,.2);k.box(GOLD,0,4.7,F+.32,.14,.64,.22);k.box(GOLD,0,4.78,F+.32,.74,.12,.22);for(const s of [-1,1]){k.ball(GOLD,s*.16,5.1,F+.34,.17,.1,.08,0,0,s*.5,6);k.ball(CANDY[s>0?1:3],s*1.5,4.75,F+.32,.36,.36,.1,0,0,0,10);k.ball(0xffffff,s*1.5,4.75,F+.38,.2,.2,.1,0,0,0,8);k.box(ICING,s*1.05,4.6,F+.32,.08,.5,.08,0,0,s*.6)}
 // Трубы.
 for(const [x,z,h] of [[-4.6,-2.2,6.4],[-2.6,-2.7,5.2]]){cane(k,[[x,H,z],[x,H+h/2,z],[x,H+h,z]],.52,q?12:8,ICING,RED,.22);cyl(k,0x8a2a22,x,H+h-.1,z,.66,.7,.4,12);cyl(k,0xfbfdff,x,H+h+.25,z,.6,.52,.16,12)}
 // Башня с часами.
 k.box(brick,4.6,H+2.1,-1.6,2.5,4.2,2.5);k.box(ICING,4.6,H+4.2,-1.6,2.8,.25,2.8);k.put(new T.ConeGeometry(2.1,2.3,4),0x1f6b45,M(4.6,H+5.4,-1.6,PI/4));k.put(new T.ConeGeometry(1.5,1.5,4),0xfbfdff,M(4.6,H+5.95,-1.6,PI/4));k.ball(GOLD,4.6,H+6.85,-1.6,.2,.28,.2,0,0,0,7);
 k.put(new T.CylinderGeometry(.92,.92,.12,20),GOLD,new T.Matrix4().makeRotationX(PI/2).setPosition(4.6,H+3,-.3));k.put(new T.CylinderGeometry(.78,.78,.14,20),0xfff6df,new T.Matrix4().makeRotationX(PI/2).setPosition(4.6,H+3,-.28));k.box(DARK,4.6,H+3.25,-.18,.07,.55,.04);k.box(DARK,4.78,H+3,-.18,.42,.07,.04);
 // Мишка сидит на крыше.
 if(q){const b=0xb0703c,c=0xf0d3a4,x=.6,y=H+2,z=1.9;k.ball(b,x,y+.9,z,.85,.95,.75,0,0,0,12);k.ball(c,x,y+.85,z+.5,.5,.6,.35,0,0,0,10);k.ball(b,x,y+2.2,z,.68,.62,.6,0,0,0,12);k.ball(c,x,y+2.05,z+.5,.3,.24,.22,0,0,0,8);k.ball(DARK,x,y+2.14,z+.7,.1,.08,.06,0,0,0,6);
  for(const s of [-1,1]){k.ball(b,x+s*.5,y+2.68,z,.24,.24,.16,0,0,0,8);k.ball(DARK,x+s*.24,y+2.34,z+.52,.07,.08,.05,0,0,0,6);k.ball(b,x+s*.82,y+1.25,z+.25,.26,.5,.28,0,0,s*.7,8);k.ball(b,x+s*.5,y+.25,z+.65,.32,.3,.5,0,0,0,8);k.ball(c,x+s*.5,y+.27,z+1.1,.2,.2,.08,0,0,0,7)}
  k.box(RED,x,y+1.7,z+.45,.7,.18,.2);for(const s of [-1,1])k.ball(RED,x+s*.25,y+1.68,z+.56,.24,.16,.1,0,0,s*.4,6)}
 return [k.done(),glass];
}
export function gear(){const k=clay(),n=10;k.put(new T.CylinderGeometry(.82,.82,.2,20),GOLD,new T.Matrix4().makeRotationX(PI/2));for(let i=0;i<n;i++){const a=i*tau/n;k.box(GOLD,.92*cos(a),.92*sin(a),0,.32,.26,.2,0,0,a)}k.put(new T.CylinderGeometry(.5,.5,.24,16),0xb57d22,new T.Matrix4().makeRotationX(PI/2));for(let i=0;i<4;i++){const a=i*PI/4;k.box(0xf8dc92,0,0,0,1,.13,.26,0,0,a)}k.ball(RED,0,0,.1,.2,.2,.14,0,0,0,8);return k.done()}
// Почта: синий дом, огромный красный ящик и конверт на крыше.
export function mail(q){
 const [g,glass]=lodge({w:5,d:4,floors:1,wall:0x2f6fb8,roof:0x1d4576,shop:RED,q}),k=clay();
 const big=(x,y,z,s,c=0xfffaf0)=>{k.box(c,x,y,z,2*s,1.3*s,.16*s);k.box(0xd9c9a8,x-.5*s,y+.22*s,z+.09*s,1.2*s,.07*s,.04*s,0,0,-.62);k.box(0xd9c9a8,x+.5*s,y+.22*s,z+.09*s,1.2*s,.07*s,.04*s,0,0,.62);k.ball(RED,x,y-.02*s,z+.1*s,.2*s,.2*s,.07*s,0,0,0,9)};
 big(0,5.7,1.2,1.15);k.box(WOOD,0,4.9,1.1,.2,.7,.2);
 // Ящик для писем Санте.
 const x=3.9,z=2.7;k.box(WOOD,x,.5,z,.35,1,.35);k.box(RED,x,1.6,z,1.5,1.2,1.9);k.put(new T.CylinderGeometry(.75,.75,1.9,16,1,false,0,PI),RED,new T.Matrix4().makeRotationX(-PI/2).multiply(new T.Matrix4().makeRotationY(-PI/2)).setPosition(x,2.2,z));k.box(0x5e0a10,x,1.95,z+.96,1,.16,.04);k.box(0xfffaf0,x+.1,2.1,z+1,.7,.4,.05,.3);k.box(GOLD,x+.82,2.4,z-.2,.08,.9,.12);k.box(GOLD,x+.82,2.75,z+.05,.08,.34,.5);k.ball(0xfbfdff,x,2.95,z,.72,.2,.95,0,0,0,10);
 for(let i=0;i<5;i++){const a=i*1.7;k.box(0xfffaf0,x-1.2+.4*cos(a),.12+.1*i,z+.5+.3*sin(a),.62,.05,.42,0,a)}
 return [g,k.done(),glass];
}
// Дом Санты: терем с тремя башнями.
export function palace(q){
 const k=clay(),glass=[],stone=(x,y,z)=>mix(0xdfe6f2,0xb9c7dc,.5*((floor(y*1.7)+floor((x+z)*.9))%2)),n=q?12:8;
 k.box(0xf4f9ff,0,.06,0,14,.12,9);k.box(stone,0,2.6,0,10,5.2,5.4);k.box(ICING,0,5.3,0,10.4,.3,5.8);gable(k,0,5.4,0,10.2,5.4,3.2,0x9c1e28,q,0xdfe6f2);
 for(const [x,z,r,h,c] of [[-5.2,1.6,1.7,8.6,0x9c1e28],[5.2,1.6,1.7,8.6,0x9c1e28],[0,-2.4,2.1,12.5,0x1f6b45]]){cyl(k,stone,x,0,z,r,r*.94,h,n);cyl(k,ICING,x,h-.2,z,r+.24,r+.24,.4,n);cone(k,c,x,h+.1,z,r+.42,r*2.3,n);cone(k,0xfbfdff,x,h+.1+r*.95,z,r*.86,r*1.42,n);k.ball(GOLD,x,h+r*2.4+.2,z,.24,.34,.24,0,0,0,7);
  const f=z+r*.97;for(const y of [h*.42,h*.74])pane(k,glass,x,y,f,.72,1.1)}
 const F=2.73;k.box(ICING,0,1.75,F,2.5,3.5,.2);k.box(DARK,0,1.55,F+.08,1.9,3,.16);for(const s of [-1,1]){k.ball(GOLD,s*.2,1.5,F+.2,.09,.09,.09,0,0,0,6);for(const x of [2.1,3.5])pane(k,glass,s*x,3.4,F,.8,1.2);cane(k,[[s*1.6,.1,F+.7],[s*1.6,2.4,F+.7],[s*1.6,3.6,F+.7]],.2,8)}
 k.box(0xfbfdff,0,3.8,F+.4,4,.3,1.2,.12);wreath(k,0,2.6,F+.22,.5);pane(k,glass,0,6.6,F+.02,1.2,1.2);
 return [k.done(),glass];
}
// Часовая башня.
export function clock(q){
 const k=clay(),glass=[],n=8;cyl(k,0xc9543f,0,0,0,1.9,1.55,9,n);for(const y of [.2,3,6,9])cyl(k,ICING,0,y,0,2.1-y*.03,2.1-y*.03,.3,n);k.box(0xd8695a,0,10.6,0,3.4,2.9,3.4);k.box(ICING,0,12.1,0,3.9,.3,3.9);
 for(let i=0;i<4;i++){const m=M(0,10.6,0,i*PI/2);const at=(c,g,x,y,z)=>k.put(g,c,m.clone().multiply(M(x,y,z)));const d=r=>{const g=new T.CylinderGeometry(r,r,.16,20);g.rotateX(PI/2);return g};at(GOLD,d(1.35),0,0,1.68);at(0xfff6df,d(1.15),0,0,1.74);const g=new T.CircleGeometry(1.12,20);g.applyMatrix4(m.clone().multiply(M(0,0,1.84)));glass.push(g.toNonIndexed());at(DARK,new T.BoxGeometry(.1,.85,.05),0,.36,1.86);at(DARK,new T.BoxGeometry(.6,.1,.05),.25,0,1.86);if(q)for(let j=0;j<12;j++){const a=j*tau/12;at(DARK,new T.BoxGeometry(.08,.16,.04),.96*cos(a),.96*sin(a),1.85)}}
 k.put(new T.ConeGeometry(2.9,4.4,4),0x1f6b45,M(0,14.4,0,PI/4));k.put(new T.ConeGeometry(1.95,2.95,4),0xfbfdff,M(0,15.25,0,PI/4));k.ball(GOLD,0,16.9,0,.3,.45,.3,0,0,0,8);
 for(const a of [0,PI/2,PI,-PI/2])for(const y of [2,5])pane(k,glass,1.72*sin(a),y,1.72*cos(a),.6,1,a);
 return [k.done(),glass];
}
// Колесо обозрения: опоры стоят, колесо и огни крутятся, кабинки висят ровно.
const WHEEL=5.2;
export const ferris={R:WHEEL,HUB:6.6,
 base(){const k=clay();k.box(0xc62a35,0,.25,0,7,.5,4.6);k.box(0xfbfdff,0,.55,0,6.6,.14,4.2);for(const z of [-1.3,1.3]){for(const s of [-1,1])k.tube(0xf4f8fc,[[s*3,.5,z,.2],[s*1.5,3.6,z,.18],[0,6.6,z,.16]],7);k.ball(GOLD,0,6.6,z*1.12,.42,.42,.2,0,0,0,10);k.box(RED,0,2.4,z,3.7,.16,.14)}for(let i=0;i<9;i++)k.box(i%2?RED:ICING,-3.2+i*.8,1,2.2,.14,.9,.1);k.box(GOLD,0,1.45,2.2,6.8,.1,.14);return k.done()},
 wheel(q){const k=clay(),n=q?30:18;for(const z of [-.85,.85]){k.put(new T.TorusGeometry(WHEEL,.12,5,n),RED,M(0,0,z));k.put(new T.TorusGeometry(WHEEL*.62,.07,4,n),ICING,M(0,0,z));for(let i=0;i<12;i++){const a=i*tau/12;k.box(i%2?ICING:RED,WHEEL/2*cos(a),WHEEL/2*sin(a),z,WHEEL,.11,.1,0,0,a)}}for(let i=0;i<12;i++){const a=i*tau/12;k.box(GOLD,WHEEL*cos(a),WHEEL*sin(a),0,.12,.12,1.8)}k.put(new T.CylinderGeometry(.4,.4,2.7,12).rotateX(PI/2),GOLD);k.put(new T.CylinderGeometry(1,1,.16,16).rotateX(PI/2),RED,M(0,0,1));for(let i=0;i<5;i++){const a=PI/2+i*tau/5;k.ball(GOLD,.5*cos(a),.5*sin(a),1.1,.2,.2,.08,0,0,0,6)}return k.done()},
 bulbs(q){const k=clay(),n=q>1?48:24;for(let i=0;i<n;i++){const a=i*tau/n;k.ball(CANDY[i%6],WHEEL*cos(a),WHEEL*sin(a),1,.13,.13,.13,0,0,0,5)}for(let i=0;i<12;i++){const a=i*tau/12;for(const r of [.35,.62,.82])k.ball(i%2?0xffd75e:0xfff2c8,WHEEL*r*cos(a),WHEEL*r*sin(a),.98,.1,.1,.1,0,0,0,5)}return k.done()},
 cabin(){const k=clay();k.box(0xffffff,0,-.95,0,1.05,.62,1.05);k.box(RED,0,-.72,0,1.12,.12,1.12);for(const x of [-.48,.48])for(const z of [-.48,.48])k.box(GOLD,x,-.35,z,.07,.75,.07);cone(k,RED,0,-.02,0,.86,.5,8);k.ball(0xfbfdff,0,.3,0,.36,.16,.36,0,0,0,7);k.ball(0xf0b892,.18,-.45,.15,.16,.17,.16,0,0,0,6);k.ball(0x2f8fe0,.18,-.3,.15,.17,.1,.17,0,0,0,6);return k.done()}};
export const carousel={
 base(){const k=clay();cyl(k,0xfbfdff,0,0,0,4.6,4.5,.3,24);cyl(k,RED,0,.3,0,4.1,4,.3,24);return k.done()},
 top(q){const k=clay(),n=16,R=4;cyl(k,0xf0b840,0,.6,0,3.9,3.9,.1,24);cyl(k,ICING,0,.6,0,.7,.7,4.2,12);const pos=[],hue=[];
  for(let i=0;i<n;i++){const a=i*tau/n,b=(i+1)*tau/n;pos.push(R*1.12*cos(b),4.7,R*1.12*sin(b),R*1.12*cos(a),4.7,R*1.12*sin(a),0,7,0,R*1.12*cos(a),4.7,R*1.12*sin(a),R*1.12*cos(b),4.7,R*1.12*sin(b),R*1.12*cos(b),4.2,R*1.12*sin(b),R*1.12*cos(a),4.7,R*1.12*sin(a),R*1.12*cos(b),4.2,R*1.12*sin(b),R*1.12*cos(a),4.2,R*1.12*sin(a));hue.push(i%2?RED:0xffffff,i%2?0xffffff:GOLD,i%2?0xffffff:GOLD)}
  let c=0;k.put(flatGeo(pos),()=>hue[floor(c++/3)]);k.ball(GOLD,0,7.2,0,.35,.45,.35,0,0,0,9);k.ball(0xfbfdff,0,6.5,0,1,.35,1,0,0,0,10);
  // Кони и олени на шестах.
  const m=8;for(let i=0;i<m;i++){const a=i*tau/m,x=3*cos(a),z=3*sin(a),y=1.5+.35*(i%2),c=[0xffffff,0xc98a54,0xffd9e2,0x8a5a35][i%4],h=clay();h.tube(c,[[0,0,-.65,.18],[0,.02,-.4,.32],[0,0,.25,.3],[0,.18,.5,.24],[0,.62,.72,.17],[0,.86,.8,.17]],q?9:6);h.tube(c,[[0,.84,.8,.17],[0,.76,1.08,.12],[0,.7,1.2,.07]],7);for(const s of [-1,1])for(const [Z,b] of [[-.45,-.3],[.35,.35]])h.tube(c,[[s*.16,-.1,Z,.11],[s*.17,-.5,Z+b*.6,.08],[s*.17,-.82,Z+b*.2,.07]],5);h.box(CANDY[i%6],0,.3,-.1,.5,.14,.5);h.tube(CANDY[(i+2)%6],[[0,1.05,.7,.07],[0,.75,.5,.1],[0,.4,.32,.06]],5);h.tube(CANDY[(i+2)%6],[[0,.1,-.7,.08],[0,0,-.95,.1],[0,-.4,-1.02,.03]],5);
   k.put(strip(h.done()),byVertex(h),M(x,y,z,-a));cyl(k,GOLD,x,.7,z,.06,.06,4,6)}
  return k.done()},
 bulbs(){const k=clay();for(let i=0;i<32;i++){const a=i*tau/32;k.ball(CANDY[i%6],4.52*cos(a),4.2,4.52*sin(a),.12,.12,.12,0,0,0,5)}for(let i=0;i<8;i++)for(const f of [.25,.5,.75]){const a=i*tau/8;k.ball(0xffe9a8,4.48*(1-f)*cos(a),4.78+2.3*f,4.48*(1-f)*sin(a),.1,.1,.1,0,0,0,5)}return k.done()}};
// Перенос готовой крашеной модели в другую лепку вместе с цветом.
let last=null;
function strip(g){last=g.attributes.color;const n=new T.BufferGeometry();n.setAttribute('position',g.attributes.position);n.setAttribute('normal',g.attributes.normal);return n}
function byVertex(){const c=last,o=new T.Color();let i=0;return ()=>{o.setRGB(c.getX(i),c.getY(i),c.getZ(i));i++;return o}}
// Большая ёлка: девять ярусов, заснеженные лапы, шары, банты и звезда.
export const TIERS=[...Array(9)].map((_,i)=>{const f=i/8;return {y:2.6+f*18.6-f*f*1.6,r:9.2*(1-f)**.92+1.35,h:4.9-1.5*f}}),TREE_TOP=25.2;
export function grandTree(q){
 const k=clay(),low=0x0b4a30,mid=0x14724a,lit=0x2fa865;
 k.tube(0x5a3a24,[[0,0,0,1.15],[0,2,0,.95],[0,5,0,.8]],10);k.ball(0xf6faff,0,.1,0,8.4,.95,8.4,0,0,0,q?26:14);
 TIERS.forEach(({y,r,h},t)=>{
  const n=max(9,(q?22:13)-t),pos=[],hue=[],turn=t*.37,P=(i,d,Y)=>{const a=turn+i*PI/n,tip=i%2===0;const R=d*r*(tip?1:.8);return [R*cos(a),Y+(tip?-.35*d*d:.1*d),R*sin(a)]};
  const snow=new T.Color(0xf4f9ff),g0=new T.Color(low),g1=new T.Color(mid),g2=new T.Color(lit);
  for(let i=0;i<n*2;i++){
   const top=[0,y+h,0],A=P(i,1,y),B=P(i+1,1,y),C=P(i,.55,y+h*.42),D=P(i+1,.55,y+h*.42),tip=i%2===0;
   const add=(p,c)=>{pos.push(...p);hue.push(c)};const edge=g2.clone().lerp(snow,.5),ca=tip?edge:g1,cb=tip?g1:edge;
   add(B,cb);add(A,ca);add(C,tip?g2:g1);add(B,cb);add(C,tip?g2:g1);add(D,tip?g1:g2);add(D,tip?g1:g2);add(C,tip?g2:g1);add(top,g1);
   const under=[A[0]*.5,y+.35,A[2]*.5],un2=[B[0]*.5,y+.35,B[2]*.5];add(A,g0);add(B,g0);add(under,g0);add(B,g0);add(un2,g0);add(under,g0);
  }
  let c=0;k.put(flatGeo(pos),()=>hue[c++]);
  // Снег подушками на лапах, шары под ними.
  if(q)for(let i=0;i<n;i++){const a=turn+i*2*PI/n;if((i+t)%2)k.ball(0xf6faff,r*.86*cos(a),y+.02,r*.86*sin(a),.62,.2,.62,0,-a,0,6);
   if((i+t)%2===0||q>1){const b=a+PI/n,c=[0xe02634,0xf6bd3c,0x2f7fe0,0xe9eef5,0xb542c8][(i+t*2)%5],s=.42-.014*t;k.ball(c,r*.84*cos(b),y-.36,r*.84*sin(b),s,s,s,0,0,0,q>1?10:7);k.ball(GOLD,r*.84*cos(b),y-.36+s,r*.84*sin(b),.12,.1,.12,0,0,0,5)}}
  if(q>1&&t%2===0)for(let i=0;i<4;i++){const a=turn+i*PI/2+.4,x=r*.72*cos(a),z=r*.72*sin(a);for(const s of [-1,1])k.ball(RED,x-s*.42*sin(a),y+h*.3,z+s*.42*cos(a),.36,.26,.36,0,0,0,6);k.ball(GOLD,x,y+h*.3,z,.2,.2,.2,0,0,0,6)}
 });
 return k.done();
}
export function star(){
 const k=clay(),R=2.15,r=.88,pos=[],hue=[],p=j=>{const a=PI/2+j*PI/5,q=j%2?r:R;return [q*cos(a),q*sin(a)]};
 for(const turn of [0,PI/2])for(const s of [-1,1])for(let j=0;j<10;j++){const [a,b]=p(j),[c,d]=p(j+1),w=(x,y,z)=>turn?[z,y,-x]:[x,y,z];pos.push(...(s>0?[...w(a,b,0),...w(c,d,0),...w(0,0,.6)]:[...w(c,d,0),...w(a,b,0),...w(0,0,-.6)]));hue.push(j%2?0xffd24a:0xfff0a8)}
 let c=0;k.put(flatGeo(pos),()=>hue[floor(c++/3)]);return k.done();
}
// Ворота с аркой. Надпись рисуется отдельно.
export function gate(){
 const k=clay();for(const s of [-1,1]){k.box(0xdfe8f1,s*4.4,.4,0,2,.8,2);cane(k,[[s*4.4,.6,0],[s*4.4,3.4,0],[s*4.4,6.2,0]],.5,12,ICING,RED,.24);k.ball(GOLD,s*4.4,6.7,0,.62,.62,.62,0,0,0,12);k.ball(0xfbfdff,s*4.4,7.1,0,.5,.24,.5,0,0,0,9);for(let i=0;i<4;i++){const a=i*PI/2+.5;k.ball(0xfbfdff,s*4.4+1.2*cos(a),.15,1.2*sin(a),.7,.35,.6,0,0,0,7)}
  k.ball(0x1f7a4d,s*4.4,4.9,.55,.5,.5,.25,0,0,0,8);k.ball(RED,s*4.4,4.85,.78,.24,.24,.14,0,0,0,7)}
 cane(k,[[-4.4,6.1,0],[-3.1,8.3,0],[0,9.3,0],[3.1,8.3,0],[4.4,6.1,0]],.36,10,ICING,RED,.3);k.box(0x7a1018,0,6.6,0,6.9,1.75,.28);k.box(GOLD,0,7.52,0,7.1,.14,.36);k.box(GOLD,0,5.68,0,7.1,.14,.36);for(const s of [-1,1])k.box(GOLD,s*3.5,6.6,0,.14,1.95,.36);
 k.ball(0xfbfdff,0,7.72,0,3.3,.22,.35,0,0,0,12);for(let i=0;i<5;i++){const a=PI/2+i*tau/5;k.put(new T.ConeGeometry(.3,.85,4),0xffdf6b,new T.Matrix4().compose(new T.Vector3(.48*cos(a),10.3+.48*sin(a),0),new T.Quaternion().setFromEuler(new T.Euler(0,0,a-PI/2)),new T.Vector3(1,1,.6)))}k.ball(0xffdf6b,0,10.3,0,.36,.36,.22,0,0,0,8);
 return k.done();
}
// Прилавок рождественского рынка.
export function stall(c,i,q){
 const k=clay();k.box(WOOD,0,.6,0,2.6,1.05,1.3);k.box(0xa9713f,0,1.17,.05,2.8,.12,1.5);for(const x of [-1.25,1.25])for(const z of [-.6,.6])k.box(DARK,x,1.6,z,.1,3,.1);
 const pos=[],hue=[];for(let j=0;j<8;j++){const x0=-1.6+j*.4,x1=x0+.4,q=j%2?0xffffff:c;pos.push(x0,3.7,0,x0,2.85,1.15,x1,2.85,1.15,x0,3.7,0,x1,2.85,1.15,x1,3.7,0,x0,3.7,0,x1,2.85,-1.15,x0,2.85,-1.15,x0,3.7,0,x1,3.7,0,x1,2.85,-1.15);hue.push(q,q,q,q)}let n=0;k.put(flatGeo(pos),()=>hue[floor(n++/3)]);k.box(0xfbfdff,0,3.74,0,3.3,.16,.7);
 for(let j=0;j<(q?6:3);j++){const x=-1.05+j*(q?.42:.9);if(i%3===0){cyl(k,[0xffffff,RED][j%2],x,1.23,.3,.12,.15,.3,8);k.ball(0x5a3a24,x,1.54,.3,.13,.04,.13,0,0,0,6)}else if(i%3===1)k.box(CANDY[j%6],x,1.4,.25,.32,.32,.32,0,j);else{k.ball(CANDY[(j+2)%6],x,1.62,.3,.2,.2,.07,0,0,0,8);k.box(ICING,x,1.35,.3,.05,.3,.05)}}
 return k.done();
}
// Горка со спуском. Вершина в начале координат модели, съезд по +Z.
export const SLIDE=[[0,4.7,-3.4],[0,4.5,-2.4],[0,3.5,-.6],[0,1.9,2],[0,.75,4.4],[0,.35,6.6],[0,.3,8.4]];
export function hill(q){
 const k=clay();k.ball(0xeef5fc,0,0,-2.6,4.9,4.5,3.9,0,0,0,q?20:12);k.ball(0xe6eff9,-1.8,0,1,3.4,2.3,3.6,0,0,0,q?16:10);k.ball(0xe6eff9,1.9,0,.8,3.3,2.2,3.5,0,0,0,q?16:10);
 const c=new T.CatmullRomCurve3(SLIDE.map(p=>new T.Vector3(...p))),pos=[],hue=[],n=18;for(let i=0;i<n;i++){const a=c.getPoint(i/n),b=c.getPoint((i+1)/n);for(const [x0,x1,u,v,h] of [[-1.1,1.1,0,0,i%2?0x9fd0ea:0xb4dcf0],[-1.45,-1.1,.34,0,0xffffff],[1.1,1.45,0,.34,0xffffff]]){pos.push(x0,a.y+u,a.z,x1,b.y+v,b.z,x1,a.y+v,a.z,x0,a.y+u,a.z,x0,b.y+u,b.z,x1,b.y+v,b.z);hue.push(h,h)}}
 let m=0;k.put(flatGeo(pos),()=>hue[floor(m++/3)]);
 for(let i=0;i<9;i++)k.box(i%2?0xa9713f:0x8b5a30,-3.2,.35+i*.52,1.6-i*.58,1.3,.16,.55);for(const s of [-1,1])k.box(RED,-3.2+s*.62,3.1,-.7,.09,.09,5.6,.73);
 for(const s of [-1,1]){k.box(DARK,s*1.5,5.6,-3.7,.12,2.2,.12)}k.box(RED,0,6.6,-3.7,3.3,.6,.12);k.box(0xfbfdff,0,6.98,-3.7,3.4,.18,.3);for(let i=0;i<5;i++)k.ball(CANDY[i],-1.2+i*.6,6.6,-3.6,.16,.16,.08,0,0,0,6);
 return k.done();
}
export function sled(){const k=clay();for(const s of [-1,1])k.tube(0xc9543f,[[s*.24,.08,-.5,.035],[s*.24,.06,.3,.035],[s*.24,.2,.62,.035],[s*.24,.36,.6,.03]],5);k.box(0xa9713f,0,.22,0,.6,.06,1);child(k,CANDY[3],CANDY[0],.1,true);return k.done()}
// Ребёнок: пуховик, шапка с помпоном, шарф. Суставы как у эльфа.
function child(k,coat,hat,y=0,sit=false){
 const skin=0xf3c3a0,dark=0x2a3038;
 for(const s of [-1,1]){k.joint=sit?[0,0,0,0]:[.42,0,1,s];if(sit)k.tube(0x34508a,[[s*.12,y+.2,.05,.09],[s*.13,y+.2,.36,.08]],6);else{k.tube(0x34508a,[[s*.11,.45,0,.1],[s*.12,.14,.01,.085]],6);k.ball(dark,s*.12,.07,.05,.1,.08,.15,0,0,0,6)}
  k.joint=sit?[0,0,0,0]:[.78,0,2,s];k.tube(coat,[[s*.2,y+.8,0,.09],[s*.29,y+.62,.05,.085],[s*.29,y+.47,.12,.07]],6);k.ball(hat,s*.29,y+.41,.14,.075,.075,.075,0,0,0,6)}
 k.joint=[0,0,0,0];k.tube(coat,[[0,y+.36,0,.25,.22],[0,y+.6,0,.24,.21],[0,y+.84,0,.17,.15]],9);k.tube(hat,[[0,y+.83,0,.18,.17],[0,y+.93,0,.17,.16]],8);
 k.ball(skin,0,y+1.08,.01,.2,.2,.19,0,0,0,9);for(const s of [-1,1])k.ball(0x1c2430,s*.075,y+1.1,.185,.026,.034,.016,0,0,0,5);k.ball(0xf08b78,0,y+1.045,.2,.03,.025,.02,0,0,0,5);
 k.ball(hat,0,y+1.18,-.02,.215,.17,.21,0,0,0,9);k.tube(0xffffff,[[0,y+1.12,-.015,.222,.215],[0,y+1.19,-.015,.22,.213]],9);k.ball(0xffffff,0,y+1.38,-.02,.075,.075,.075,0,0,0,6);
}
export function kid(coat,hat){const k=clay();child(k,coat,hat);return k.done()}
// Санта в рост: шагает теми же суставами.
export function walker(){
 const k=clay(),red=0xb81c22,fur=0xf7f4ee,skin=0xe8b08d,gold=0xe8b545,black=0x17181b;
 for(const s of [-1,1]){k.joint=[.82,0,1,s];k.tube(red,[[s*.17,.86,0,.17],[s*.18,.5,.02,.14],[s*.18,.3,.02,.12]],9);k.tube(black,[[s*.18,.34,.02,.135],[s*.18,.1,.02,.125]],8);k.ball(black,s*.18,.07,.09,.12,.08,.2,0,0,0,7);k.tube(fur,[[s*.18,.32,.02,.15],[s*.18,.39,.02,.15]],8);
  k.joint=[1.42,0,2,s];k.tube(red,[[s*.33,1.45,0,.14],[s*.47,1.18,.05,.125],[s*.46,.96,.16,.1]],9);k.tube(fur,[[s*.46,1,.15,.12],[s*.46,.94,.18,.12]],8);k.ball(0x2f5f3a,s*.46,.86,.2,.1,.11,.1,0,0,0,7)}
 k.joint=[0,0,0,0];k.ball(red,0,1.15,0,.43,.48,.41,0,0,0,14);k.tube(red,[[0,.68,0,.42,.38],[0,.95,0,.43,.4]],14);k.tube(fur,[[0,.64,0,.43,.39],[0,.73,0,.44,.4]],14);k.tube(black,[[0,1.02,0,.445,.425],[0,1.1,0,.45,.43]],14);k.box(gold,0,1.06,.43,.15,.12,.04);k.box(fur,0,1.3,.4,.1,.5,.05,-.1);
 k.ball(skin,0,1.76,.02,.2,.21,.2,0,0,0,11);k.ball(0xe58f78,0,1.75,.23,.05,.045,.05,0,0,0,6);for(const s of [-1,1]){k.ball(0x241a16,s*.075,1.81,.2,.022,.026,.02,0,0,0,5);k.ball(fur,s*.08,1.865,.2,.06,.022,.03,0,0,-s*.2,5);k.ball(fur,s*.08,1.69,.23,.09,.035,.045,0,0,s*.35,6)}
 k.ball(fur,0,1.55,.19,.2,.27,.14,.15,0,0,11);k.ball(fur,0,1.74,-.06,.225,.2,.17,0,0,0,9);k.tube(fur,[[0,1.88,0,.225,.225],[0,1.95,-.01,.22,.22]],12);k.tube(red,[[0,1.92,-.01,.205],[0,2.1,-.05,.16],[.04,2.24,-.19,.1],[.08,2.22,-.37,.05]],9);k.ball(fur,.09,2.19,-.42,.075,.075,.075,0,0,0,8);
 return k.done();
}
export function fir(q,h=4.2){const k=clay();cyl(k,0x5a3a24,0,0,0,.22,.18,h*.25,6);const n=q?3:2;for(let i=0;i<n;i++){const f=i/n,y=h*(.18+f*.62),r=h*.34*(1-f*.72),c=q?9:6;k.put(new T.ConeGeometry(r,h*.42,c),(x,Y,z)=>mix(0x1d6446,0xf3f8ff,max(0,min(1,(Y-y-h*.16)/(h*.2)))),M(0,y+h*.21,0,i))}k.ball(0xf4f9ff,0,.02,0,h*.24,h*.05,h*.24,0,0,0,7);return k.done()}
export {M};
