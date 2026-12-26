// Зимний режим. Сервер присылает признак (view.winter): у владельца он включён всегда, у всех — кнопкой в боте.
// Признак нужен до сборки сцены, поэтому помним его с прошлого входа; сменился — экран загрузки перезапускается один раз.
import {steady} from './steady.js';
import * as T from 'three';

const local=/^(localhost|127\.0\.0\.1)$/.test(location.hostname),asked=new URLSearchParams(location.search).get('winter');
let saved=false;try{saved=localStorage.getItem('ab_winter')==='1'}catch{}
export const winter=new URLSearchParams(location.search).get('base')==='2'&&(local&&asked!=null?asked==='1':saved);
// Возвращает true, если страница уходит на перезагрузку.
export function season(on,booting){
 if(local&&asked!=null)return false;
 try{
  if((localStorage.getItem('ab_winter')==='1')===!!on&&!!on===winter)return false;
  localStorage.setItem('ab_winter',on?'1':'0');
  if(!booting||localStorage.getItem('ab_winter')!==(on?'1':'0'))return false;
  if(+sessionStorage.getItem('ab_season')>Date.now()-60000)return false;
  sessionStorage.setItem('ab_season',Date.now());
 }catch{return false}
 location.reload();return true;
}

// ---------- снег на всём, что смотрит вверх ----------
let NOISE=`
float wSoft(vec2 p){return .5+.25*(sin(p.x*1.9+1.7*sin(p.y*1.3))+sin(p.y*2.3+1.5*sin(p.x*1.7+2.)));}
float wCover(vec3 n,vec3 p){float k=wSoft(p.xz*1.15+p.y);return smoothstep(.56,.8,n.y+(k-.5)*.3)*smoothstep(.02,.3,k+min(.2,.12/max(.3,p.y+.3)));}
`;
// Для готовых шейдеров карты (крепости, точки, пейзаж): нормаль считаем по самой грани.
export const frostVertex=vs=>winter?vs.replace('void main(){','varying vec3 wP;\n void main(){').replace(/gl_Position=projectionMatrix\*modelViewMatrix\*instanceMatrix\*vec4\(p,1\.\);/,'$& wP=(modelMatrix*instanceMatrix*vec4(p,1.)).xyz;'):vs;
const FACE='vec3 wN=normalize(cross(dFdx(wP),dFdy(wP)));if(wN.y<0.)wN=-wN;';
export const frostFragment=(fs,skip='true')=>winter?NOISE+'varying vec3 wP;\n'+fs.replace(/gl_FragColor=vec4\((\w+),1\.\);/,(_,c)=>`if(${skip}){${FACE}float wS=wCover(wN,wP);${c}=mix(${c},vec3(.86,.93,1.)*(.86+.16*wSoft(wP.xz*2.)),wS*.9);${c}*=mix(vec3(1.),vec3(.88,.95,1.1),.6);}gl_FragColor=vec4(${c},1.);`):fs;
// Сколько зимы рисовать на каждом уровне графики: доля леса и снежинок, стада, олени в стаде и в упряжке, пыль из-под саней.
const PLANS={low:{woods:.4,flakes:.3,herds:0,herd:0,run:3,team:2,dust:0,bulbs:.5,wires:0,elves:0,smoke:4},medium:{woods:.7,flakes:.65,herds:2,herd:3,run:4,team:4,dust:0,bulbs:1,wires:1,elves:7,smoke:7},high:{woods:1,flakes:1,herds:4,herd:4,run:5,team:6,dust:1,bulbs:1,wires:1,elves:12,smoke:9}};
export const plan=()=>PLANS[document.documentElement.dataset.fx]||PLANS.high;
// На экономной графике узор снега считается без синусов: видеочипу вчетверо меньше работы.
export function frost(cheap){
 if(!winter||frost.done)return;frost.done=true;
 if(cheap)NOISE=NOISE.replace(/float wSoft[^\n]*/,'float wSoft(vec2 p){return .62;}');
 // Материалы со светом: одна вставка в общий кусок шейдера закрывает снегом дома, технику, бойцов и стены.
 T.ShaderChunk.normal_pars_fragment+=steady(NOISE);
 T.ShaderChunk.normal_fragment_maps+=`
 #ifndef NO_FROST
 {
  vec3 wN=normalize(normal*mat3(viewMatrix)),wP=cameraPosition-vViewPosition*mat3(viewMatrix);
  float wS=wN.y<.4?0.:wCover(wN,wP)*smoothstep(.55,.95,diffuseColor.a)*mix(.86,1.,smoothstep(.15,.5,wP.y));
  diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.9,.98,1.1),vec3(.93,.985,1.05),wS*.9);
  #ifdef STANDARD
   roughnessFactor=mix(roughnessFactor,.82,wS);metalnessFactor*=1.-wS;
  #endif
 }
 #endif`;
}
export const bare=m=>{m.defines={...m.defines,NO_FROST:''};return m};

// ---------- земля: наст, перемётённый снег и голый лёд. Картинки нарисованы заранее (tools/snow.mjs) ----------
const rng=s=>()=>{s|=0;s=s+0x6d2b79f5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
const loader=new T.TextureLoader();
export function snowTexture(name,repeat){
 const t=loader.load(new URL('../img/winter/'+name+'.webp',import.meta.url).href);
 t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;if(repeat)t.repeat.set(repeat,repeat);return t;
}

// ---------- снегопад: точки рисуются прямо на экране, камера не важна ----------
export function snowfall(world,count=420){
 if(!winter)return ()=>{};
 const r=rng(77),seed=new Float32Array(count*3).map(()=>r()),time={value:0},g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(seed,3));
 const m=new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:{time,px:{value:1}},
  vertexShader:steady(`uniform float time,px;varying float a;void main(){float z=position.z;float y=fract(position.y-time*(.035+.075*z));float x=fract(position.x+.02*sin(time*(.4+z)+position.y*40.)+time*.012*(z+.3)+y*.07);
   gl_Position=vec4(x*2.1-1.05,y*2.1-1.05,0.,1.);gl_PointSize=px*(1.6+5.4*z*z*z);a=.35+.5*z;}`),
  fragmentShader:`varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.97,.985,1.,a*smoothstep(.5,.12,d));}`});
 const p=new T.Points(g,m);p.name='snowfall';p.frustumCulled=false;p.renderOrder=999;p.raycast=()=>{};
 p.onBeforeRender=gl=>{time.value=performance.now()/1000%3600;m.uniforms.px.value=gl.getPixelRatio();g.setDrawRange(0,Math.round(count*plan().flakes))};
 world.add(p);
 return ()=>{p.removeFromParent();g.dispose();m.dispose()};
}

// Белым становится всё, что смотрит вверх, прямо в заранее посчитанных цветах пейзажа.
export function frostGeometry(geo,amount=1){
 if(!winter)return geo;
 const p=geo.attributes.position,c=geo.attributes.color,ix=geo.index.array,a=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3(),n=new T.Vector3(),up=new Map();
 for(let i=0;i<ix.length;i+=3){
  a.fromBufferAttribute(p,ix[i]);b.fromBufferAttribute(p,ix[i+1]);d.fromBufferAttribute(p,ix[i+2]);
  n.crossVectors(b.sub(a),d.sub(a)).normalize();for(let k=0;k<3;k++)up.set(ix[i+k],Math.max(up.get(ix[i+k])||0,Math.abs(n.y)));
 }
 for(const [i,y] of up){const w=smooth((y-.42)*3.2)*amount,l=.93+.07*Math.sin(p.getX(i)*9+p.getZ(i)*7);
  c.setXYZ(i,c.getX(i)*.86*(1-w)+.80*l*w,c.getY(i)*.93*(1-w)+.88*l*w,c.getZ(i)*1.08*(1-w)+.98*l*w)}
 return geo;
}
