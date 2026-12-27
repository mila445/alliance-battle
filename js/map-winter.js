// Праздник на общей карте: городок Санты, фонари у троп, эльфы на коньках и метель. Файл грузится только при включённой зиме.
import {steady} from './steady.js';
import {THREE as T} from './core.js';
import {plan} from './winter.js';
import {POSTS} from './map-tree.js';
import {elf,elfMaterial,Crew} from './elf.js';
import {northTown,level,ready} from './map-winter-town.js';
import {AMBER,LAMP,WARM} from './winter-night.js';
const {sin,cos,PI,atan2,min,max}=Math;
// ---------- метель: налетает раз в двенадцать минут на две с половиной минуты, одинаково у всех ----------
const smooth=(a,b,x)=>{x=min(1,max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const local=/^(localhost|127\.0\.0\.1)$/.test(location.hostname),asked=local?new URLSearchParams(location.search).get('storm'):null;
export const storm=(now=Date.now())=>{if(asked!==null)return +asked;const m=now/60000%12;return smooth(5,5.6,m)*(1-smooth(7.4,8,m))};
function blizzard(world){
 const N=900,seed=new Float32Array(N*4*3),side=new Float32Array(N*4*2),idx=[];let s=91;const rnd=()=>(s=s*48271%2147483647)/2147483647;
 for(let i=0;i<N;i++){const a=rnd(),b=rnd(),c=rnd();for(let j=0;j<4;j++){seed.set([a,b,c],(i*4+j)*3);side.set([j%2*2-1,j<2?-1:1],(i*4+j)*2)}idx.push(i*4,i*4+1,i*4+2,i*4+1,i*4+3,i*4+2)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(seed,3));g.setAttribute('side',new T.BufferAttribute(side,2));g.setIndex(idx);
 const u={time:{value:0},k:{value:0},aspect:{value:.5},tone:{value:1}};
 const flakes=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:u,
  // Снежинки вытянуты по ветру: порывы то сильнее, то слабее.
  vertexShader:steady(`attribute vec2 side;uniform float time,k,aspect;varying vec2 p;varying float a;void main(){float z=position.z,sp=.55+.95*z;
   vec2 q=vec2(fract(position.x+time*sp*.62),fract(position.y-time*sp*.3+.03*sin(time*1.7+position.x*30.)));p=side;
   vec2 dir=normalize(vec2(.9*aspect,-.42+.1*sin(time*.9+z*5.))),n=vec2(-dir.y,dir.x);float L=(.012+.034*z)*(.6+.6*k),W=.0016+.0042*z*z;
   vec2 c=(q*2.3-1.15)*vec2(aspect,1.)+dir*side.x*L+n*side.y*W;a=(.25+.6*z)*step(fract(position.x*7.+position.y*13.),k);gl_Position=vec4(c.x/aspect,c.y,0.,1.);}`),
  fragmentShader:'uniform float tone;varying vec2 p;varying float a;void main(){float d=(1.-p.x*p.x)*(1.-p.y*p.y);gl_FragColor=vec4(vec3(.97,.985,1.)*tone,a*d);}'}));
 // Белая пелена с бегущими волнами снега.
 const haze=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:u,vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:steady(`uniform float time,k,aspect,tone;varying vec2 p;float w(vec2 q){return .5+.5*sin(q.x+1.6*sin(q.y*1.3+time*.7));}void main(){vec2 q=vec2(p.x*aspect,p.y);float n=w(vec2(q.x*3.-time*3.4+q.y*2.,q.y*4.))*.6+w(vec2(q.x*7.-time*6.1+q.y*5.,q.y*9.+2.))*.4;gl_FragColor=vec4(vec3(.93,.96,1.)*tone,k*(.13+.24*n*n));}`)}));
 haze.renderOrder=1005;flakes.renderOrder=1006;for(const m of [haze,flakes]){m.name='blizzard';m.frustumCulled=false;m.raycast=()=>{};m.visible=false;world.add(m)}
 return {
  draw(t,aspect,night){
   const k=storm()*(plan().elves?1:.7);haze.visible=k>.01&&plan().elves>0;flakes.visible=k>.01;if(k<=.01)return;
   u.time.value=t%3000;u.k.value=k;u.aspect.value=aspect;u.tone.value=1-.45*night;g.setDrawRange(0,6*(plan().elves>9?N:plan().elves?560:220));
  },
  dispose(){for(const m of [haze,flakes]){m.removeFromParent();m.geometry.dispose();m.material.dispose()}}
 };
}
// Праздник собирается один раз: при следующем открытии карты та же группа просто ставится в новую сцену.
let kept=null;
export {ready};
export function holiday(world){
 if(!kept){const root=new T.Group();root.name='holiday';kept={root,...build(root)}}
 world.add(kept.root);kept.fresh();return kept;
}
function build(world){
 const material=elfMaterial(),crews=[[0x2f9a4f,0xd8232a],[0xc92a35,0x2f9a4f]].map(c=>new Crew(world,elf(...c,true),material,12)),o=new T.Object3D(),wind=blizzard(world);
 let town=null;
 return {
  // Кнопка «Найти Санту»: он встаёт с трона, идёт к саням и взлетает.
  show:()=>town?.show(),
  ride:()=>town?.ride(),
  hit:(a,b,project)=>!!town?.hit(a,b,project),
  draw(t,span,x,z,aspect,zone,scenery,festoon,night){
   const k=night?.level||0;
   for(const c of crews)c.begin();
   // Не готов (сменили графику) — достраиваем по кусочку за кадр, карта при этом не замирает.
   if(zone&&(!town||town.quality!==level()||town.zone.r!==zone.r)){if(ready()){town?.dispose();town=northTown(world,zone)}}
   if(town&&zone&&(town.zone.x!==zone.x||town.zone.y!==zone.y))town.move(zone);
   town?.draw(t,span,x,z,festoon,night);
   if(k>.02){
    for(const q of scenery.seen('lantern')){night.spot(q.x,.5,q.z,5.4,WARM,k);night.spot(q.x,.6,q.z,3,LAMP,.7*k);night.spot(q.x,2.1,q.z,1.1,AMBER,k)}
    for(const q of scenery.seen('pond')){night.spot(q.x,.4,q.z,7*q.scale,WARM,k);night.spot(q.x,.5,q.z,4.8*q.scale,LAMP,.95*k);for(const a of POSTS){const u=3.05*cos(a),v=2.25*sin(a),c=cos(q.angle)*q.scale,s=sin(q.angle)*q.scale;night.spot(q.x+c*u+s*v,1.45*q.scale,q.z-s*u+c*v,1.3,AMBER,k)}}
   }
   const each=span>78?0:plan().elves>9?3:plan().elves?2:0;
   if(each)for(const q of scenery.seen('pond')){
    const ca=cos(q.angle)*q.scale,sa=sin(q.angle)*q.scale,id=q.x*3.7+q.z*1.3,to=(u,v)=>[q.x+ca*u+sa*v,q.z-sa*u+ca*v];
    for(let i=0;i<each;i++){
     // Двое катаются по кругу навстречу ветру, третий кружится на месте посередине.
     const spin=i===2,dir=i?-1:1,at=t=>spin?[.35*sin(t*.4+id),.25*cos(t*.31+id)]:[(i?1.35:1.95)*cos(dir*t*(i?.62:.5)+id+i*2),(i?.72:1.2)*sin(dir*t*(i?.62:.5)+id+i*2)];
     const [X,Z]=to(...at(t)),[u,v]=to(...at(t+.08));
     o.position.set(X,.13,Z);o.rotation.set(0,spin?(t*(2.2+1.8*sin(t*.5+id)))%(2*PI):atan2(u-X,v-Z),spin?0:-dir*.12);o.scale.setScalar(.56);o.updateMatrix();
     crews[i%2].add(o.matrix,t*(spin?1:4.2)+i*2,spin?.12:.75,spin?.8:0,spin?0:.2);
    }
   }
   for(const c of crews)c.end();
   wind.draw(t,aspect,k);
  },
  fresh(){town?.fresh()},
  leave(world){if(kept.root.parent===world)world.remove(kept.root)}
 };
}
