// Новогодний салют над зданием, когда вырос его уровень. Весь полёт считает видеокарта: частицы заданы один раз при запуске.
import {steady} from './steady.js';
import {THREE as T,scene,renderer,updaters} from './core.js';
import {BUILDINGS as sites} from './labels.js';
const {random,sin,cos,PI,sqrt,exp}=Math,rnd=(a,b)=>a+random()*(b-a);
const COLORS=[[1,.22,.2],[1,.72,.16],[.2,.9,.42],[.25,.62,1],[1,.35,.8],[1,.93,.7]];
const SIZE={low:[4,40,1],medium:[6,60,2],high:[7,84,3]};
const uniforms={time:{value:0},high:{value:1},ratio:{value:1}};
const material=new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
 vertexShader:steady(`attribute vec3 speed,tint;attribute vec4 life;uniform float time,high,ratio;varying vec4 c;
 void main(){
  float t=time-life.x,f=t/life.y,drag=life.z;
  if(t<0.||f>1.){gl_Position=vec4(9.,9.,9.,1.);gl_PointSize=0.;return;}
  vec3 p=position+speed*(1.-exp(-drag*t))/drag;p.y-=(drag>1.?.85:0.)*t*t;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  float unit=projectionMatrix[1][1]*high*.5/gl_Position.w;
  gl_PointSize=max(3.6*ratio*life.w/.42,unit*life.w)*(1.-.35*f);
  // В конце искры мерцают.
  float spark=f>.55?.55+.45*sin(time*38.+life.x*977.+position.x*50.):1.;
  c=vec4(mix(vec3(1.),tint,smoothstep(0.,.16,f)),(1.-f*f*f)*spark);
 }`),
 fragmentShader:`varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float body=1.-smoothstep(.3,.5,d),halo=(1.-d)*(1.-d);
  gl_FragColor=vec4((mix(c.rgb,vec3(1.),.55*(1.-smoothstep(0.,.3,d)))*body+c.rgb*halo*.6*(1.-body))*c.a,(body+halo*.25*(1.-body))*c.a);}`});
let shows=[],queue=[],lights=[];
export const flashes=t=>(lights=lights.filter(f=>t<f.at+.75)).filter(f=>t>=f.at).map(f=>({...f,k:(1-(t-f.at)/.75)**2}));
export function launch(b,t){
 const big=b.key==='hq',[shells,sparks,tail]=SIZE[document.documentElement.dataset.fx]||SIZE.high,pos=[],speed=[],life=[],tint=[];
 const add=(x,y,z,vx,vy,vz,born,long,drag,size,c)=>{pos.push(x,y,z);speed.push(vx,vy,vz);life.push(born,long,drag,size);tint.push(...c)};
 for(let i=0;i<shells;i++){
  const start=t+.15+i*(3.1/shells)+rnd(0,.15),rise=rnd(.62,.85),a=rnd(0,2*PI),far=rnd(.6,big?4.2:2.9),x=b.x+far*cos(a),z=b.z+far*sin(a),y0=big?4:1.8,y=y0+rnd(4.2,7.2);
  const c=COLORS[(i+Math.abs(b.x|0))%COLORS.length],second=COLORS[(i+3)%COLORS.length],ring=i%3===2;
  // Ракета и её огненный хвост.
  for(let k=0;k<12;k++){const u=k/12;add(b.x+(x-b.x)*u,y0+(y-y0)*(1-(1-u)**1.7),b.z+(z-b.z)*u,rnd(-.2,.2),-.5,rnd(-.2,.2),start+rise*u,.45,.5,.34,[1,.74,.3])}
  const born=start+rise,power=rnd(7.5,10)*(big?1.35:1);
  for(let k=0;k<sparks;k++){
   const h=1-2*(k+.5)/sparks,w=k*2.39996,q=sqrt(1-h*h),v=ring?power*1.15:power*(k%3?1:.55);
   const [vx,vy,vz]=ring?[v*cos(k*2*PI/sparks),v*.28*sin(k*2*PI/sparks+a),v*sin(k*2*PI/sparks)]:[v*q*cos(w),v*h,v*q*sin(w)];
   // За каждой искрой тянется короткий хвост из таких же, но меньше.
   const long=rnd(1.5,2.1);for(let j=0;j<tail;j++)add(x,y,z,vx,vy,vz,born+j*.055,long-j*.1,2.3,.42-j*.1,k%3?c:second);
  }
  lights.push({at:born,x,y:y-2,z,r:11,c});
 }
 const g=new T.BufferGeometry();for(const [k,a,n] of [['position',pos,3],['speed',speed,3],['life',life,4],['tint',tint,3]])g.setAttribute(k,new T.Float32BufferAttribute(a,n));
 const m=new T.Points(g,material);m.name='fireworks';m.frustumCulled=false;m.renderOrder=1004;m.raycast=()=>{};scene.add(m);shows.push({m,until:t+6.6});
}
// Что выросло с прошлого раза, в том числе пока игрока не было.
let known=null,first=true;
function risen({pid,sites:list}){
 const key='ab_levels',now=Object.fromEntries(Object.values(list).map(p=>[p.k,p.l]));
 if(!known)try{const old=JSON.parse(localStorage.getItem(key));if(old?.pid===pid)known=old.l}catch{}
 if(known){const up=Object.keys(now).filter(k=>known[k]!=null&&now[k]>known[k]);queue.push(...(first?up.slice(0,3):up))}
 known=now;first=false;try{localStorage.setItem(key,JSON.stringify({pid,l:now}))}catch{}
}
addEventListener('own-levels',e=>risen(e.detail));
if(scene.userData.own)risen(scene.userData.own);
const size=new T.Vector2();let next=0;
updaters.push(t=>{
 // Салют ждёт, пока игрок закроет окно или вернётся с карты: иначе он пройдёт впустую.
 if(queue.length&&t>next&&!scene.userData.region&&!scene.userData.panelOpen&&!document.querySelector('#boot')&&!document.body.classList.contains('visiting')){
  const b=sites.find(b=>b.key===queue[0]);queue.shift();if(b){launch(b,t);next=t+1.6}
 }
 if(!shows.length)return;
 // Время держим малым: у телефонных видеочипов мало знаков после запятой.
 renderer.getDrawingBufferSize(size);uniforms.time.value=t;uniforms.high.value=size.y;uniforms.ratio.value=renderer.getPixelRatio();
 shows=shows.filter(s=>{if(t<s.until)return true;s.m.removeFromParent();s.m.geometry.dispose();return false});
});
