// Праздник на общей карте: гирлянды и свет главной ёлки, фонари у троп и эльфы на коньках. Только вид, мест на карте не занимает.
import {THREE as T} from './core.js';
import {plan} from './winter.js';
import {tones} from './garland.js';
import {elf,elfMaterial,Crew} from './elf.js';
import {AMBER,LAMP,WARM} from './winter-night.js';
const {sin,cos,PI,atan2}=Math;
// Ярусы ёлки: высота края, радиус, верх яруса. Модель рисует desert.js.
export const crown=[[.95,2.1,3.2],[1.95,1.75,4.1],[2.95,1.4,4.95],[3.9,1.05,5.7],[4.75,.68,6.35]],TREE=6.3,TREE_SCALE=1.9;
// Фонари вокруг катка (углы на овале озера).
export const POSTS=[.25,1.7,2.35];
const strands=()=>[...crown.map(([y,r],i)=>({tier:0,closed:true,line:[...Array(9)].map((_,j)=>{const a=j*2*PI/9+i*.35;return [r*1.03*cos(a),y+.26,r*1.03*sin(a)]})})),
 ...crown.map(([y,r,top],i)=>({tier:0,closed:true,line:[...Array(7)].map((_,j)=>{const a=j*2*PI/7+i*.6;return [r*.66*cos(a),y+(top-y)*.42,r*.66*sin(a)]})}))];
export function holiday(world){
 const material=elfMaterial(),crews=[[0x2f9a4f,0xd8232a],[0xc92a35,0x2f9a4f]].map(c=>new Crew(world,elf(...c,true),material,12)),o=new T.Object3D();
 return {
  draw(t,span,scenery,festoon,night){
   const k=night?.level||0,p=scenery.seen('xtree')[0];
   if(p){
    festoon?.show('xtree',strands,{step:.27,sag:.1,deep:.2,tone:()=>tones.party},p.x,0,p.z,p.scale);
    if(k>.02){const s=p.scale;night.spot(p.x,1.5,p.z,15,WARM,.85*k);night.spot(p.x,2.6*s,p.z,4.1*s,LAMP,.75*k);night.spot(p.x,4.7*s,p.z,2.3*s,LAMP,.7*k);for(const r of [2.4,1.5,1])night.spot(p.x,(TREE+.36)*s,p.z,r*s,AMBER,(.9+.1*sin(t*2))*k)}
   }
   if(k>.02){
    for(const q of scenery.seen('lantern')){night.spot(q.x,.5,q.z,5.4,WARM,k);night.spot(q.x,.6,q.z,3,LAMP,.7*k);night.spot(q.x,2.1,q.z,1.1,AMBER,k)}
    for(const q of scenery.seen('pond')){night.spot(q.x,.4,q.z,7*q.scale,WARM,k);night.spot(q.x,.5,q.z,4.8*q.scale,LAMP,.95*k);for(const a of POSTS){const u=3.05*cos(a),v=2.25*sin(a),c=cos(q.angle)*q.scale,s=sin(q.angle)*q.scale;night.spot(q.x+c*u+s*v,1.45*q.scale,q.z-s*u+c*v,1.3,AMBER,k)}}
   }
   for(const c of crews)c.begin();
   const each=span>78?0:plan().elves>9?3:plan().elves?2:0;
   if(each)for(const q of scenery.seen('pond')){
    const ca=cos(q.angle)*q.scale,sa=sin(q.angle)*q.scale,id=q.x*3.7+q.z*1.3,to=(u,v)=>[q.x+ca*u+sa*v,q.z-sa*u+ca*v];
    for(let i=0;i<each;i++){
     // Двое катаются по кругу навстречу ветру, третий кружится на месте посередине.
     const spin=i===2,dir=i?-1:1,at=t=>spin?[.35*sin(t*.4+id),.25*cos(t*.31+id)]:[(i?1.35:1.95)*cos(dir*t*(i?.62:.5)+id+i*2),(i?.72:1.2)*sin(dir*t*(i?.62:.5)+id+i*2)];
     const [x,z]=to(...at(t)),[u,v]=to(...at(t+.08));
     o.position.set(x,.05,z);o.rotation.set(0,spin?(t*(2.2+1.8*sin(t*.5+id)))%(2*PI):atan2(u-x,v-z),spin?0:-dir*.12);o.scale.setScalar(.56);o.updateMatrix();
     crews[i%2].add(o.matrix,t*(spin?1:4.2)+i*2,spin?.12:.75,spin?.8:0,spin?0:.2);
    }
   }
   for(const c of crews)c.end();
  },
  dispose(){for(const c of crews)c.dispose();material.dispose()}
 };
}
