// Трон, рука Санты, верстаки и вагоны поезда для города Санты: чистые модели.
import {THREE as T} from './core.js';
import {clay} from './clay.js';
import {cane,ICING,RED,CANDY} from './winter-parts.js';
const {cos,sin,PI}=Math,tau=PI*2;
export function throne(){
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
// Поднятая рука: плечо в нуле, машет вокруг него.
export function hand(){const k=clay();k.tube(0xb81c22,[[0,0,0,.13],[.2,.2,.05,.125],[.3,.52,.1,.1]],9);k.tube(0xf7f4ee,[[.29,.5,.1,.115],[.31,.58,.11,.115]],9);k.ball(0x2f5f3a,.33,.7,.12,.085,.115,.07,0,0,0,8);k.ball(0x2f5f3a,.25,.66,.15,.035,.06,.035,0,0,.6,6);return k.done()}
export function bench(n){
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
export function wagon(kind){
 const k=clay(),wheel=(x,z,r)=>{for(const s of [-1,1]){k.put(new T.CylinderGeometry(r,r,.1,12),0x2b2320,new T.Matrix4().makeRotationZ(PI/2).setPosition(x+s*.47,r,z));k.ball(0xffcf4a,x+s*.53,r,z,.05,.07,.07,0,0,0,6)}};
 if(!kind){k.box(0x22704a,0,.62,-.42,.95,.72,.7);k.box(0x174f35,0,1.35,-.42,.92,.75,.68);k.box(0xffe9a8,0,1.42,-.42,.95,.36,.42);k.box(RED,0,1.8,-.42,1.15,.13,.95);k.box(ICING,0,1.89,-.42,1.1,.08,.9);
  k.put(new T.CylinderGeometry(.38,.38,1.15,14),RED,new T.Matrix4().makeRotationX(PI/2).setPosition(0,.72,.42));k.put(new T.TorusGeometry(.38,.05,6,16),0xffcf4a,new T.Matrix4().makeTranslation(0,.72,1));k.put(new T.CylinderGeometry(.2,.12,.6,10),0x2b2320,new T.Matrix4().makeTranslation(0,1.3,.68));k.ball(0xffcf4a,0,1.15,.2,.13,.16,.13,0,0,0,8);k.ball(0xffe9a8,0,.8,1.04,.12,.12,.06,0,0,0,8);wheel(0,-.5,.26);wheel(0,.15,.22);wheel(0,.75,.22);k.box(RED,0,.25,1.12,.8,.16,.2)}
 else{const c=[0,0x2f6fc4,0xd8232a,0x2fae5a][kind];k.box(c,0,.52,0,.98,.5,1.35);k.box(0xffcf4a,0,.79,0,1.04,.07,1.42);wheel(0,-.42,.21);wheel(0,.42,.21);
  for(const [x,z,s,a,h] of [[-.2,-.35,.42,.3,.95],[.22,-.1,.46,-.4,1],[-.15,.35,.44,.7,.98],[.05,.05,.4,.1,1.32]]){const q=CANDY[(kind*2+Math.round(z*9)+9)%6];k.box(q,x,h,z,s,s,s,0,a);k.box(ICING,x,h,z,s*1.03,s*1.03,s*.2,0,a);k.box(ICING,x,h,z,s*.2,s*1.03,s*1.03,0,a)}}
 return k.done();
}
