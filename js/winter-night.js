// Зима: полчаса день, полчаса ночь, одинаково у всех (по часам: с :00 до :30 светло, с :30 до :00 темно).
// Настоящих ламп нет: готовый кадр затемняется одним прямоугольником, а возле построек затемнение снимают тёплые пятна.
import * as T from 'three';
import {plan} from './winter.js';
const {min,max,sin}=Math,smooth=(a,b,x)=>{x=min(1,max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const local=/^(localhost|127\.0\.0\.1)$/.test(location.hostname),asked=local?new URLSearchParams(location.search).get('night'):null;
let forced=asked===null||asked==='fast'?null:+asked;
export const force=v=>{forced=v};
// 0 — день, 1 — ночь. Смеркается и светает по пять минут.
export function dark(now=Date.now()){
 if(forced!==null)return forced;
 const m=asked==='fast'?now/666%60:now/60000%60;
 return m<15?1-smooth(-2.5,2.5,m):m<45?smooth(27.5,32.5,m):1-smooth(57.5,62.5,m);
}
// Белый день → розовый закат → синяя ночь.
const NOON=new T.Color(.925,.94,.965),DUSK=new T.Color(.93,.76,.7),DEEP=new T.Color(.21,.27,.5);
const shade=(n,c)=>n<.5?c.copy(NOON).lerp(DUSK,smooth(0,.5,n)):c.copy(DUSK).lerp(DEEP,smooth(.5,1,n));
const LIMIT=340;
export function nightfall(world){
 const tone=new T.Color();
 const veil=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,blending:T.CustomBlending,blendSrc:T.ZeroFactor,blendDst:T.SrcColorFactor,uniforms:{tone:{value:tone}},
  vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform vec3 tone;void main(){gl_FragColor=vec4(tone,1.);}'}));
 veil.name='night';veil.renderOrder=1000;
 const g=new T.InstancedBufferGeometry(),place=new T.InstancedBufferAttribute(new Float32Array(4*LIMIT),4),hue=new T.InstancedBufferAttribute(new Float32Array(3*LIMIT),3);
 for(const a of [place,hue])a.setUsage(T.DynamicDrawUsage);
 g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('place',place);g.setAttribute('hue',hue);
 // Пятно умножает то, что под ним: снег светлеет сильно, тёмная крыша — слабо, как от настоящей лампы.
 const pools=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,blending:T.CustomBlending,blendSrc:T.DstColorFactor,blendDst:T.OneFactor,
  vertexShader:'attribute vec4 place;attribute vec3 hue;varying vec3 c;varying vec2 p;void main(){c=hue;p=position.xy;vec4 v=modelViewMatrix*vec4(place.xyz,1.);v.xy+=p*place.w*vec2(1.,.8);gl_Position=projectionMatrix*v;}',
  fragmentShader:'varying vec3 c;varying vec2 p;void main(){float d=1.-min(1.,length(p));gl_FragColor=vec4(c*d*d*(3.-2.*d),1.);}'}));
 pools.name='lamplight';pools.renderOrder=1001;
 for(const m of [veil,pools]){m.frustumCulled=false;m.raycast=()=>{};m.visible=false;world.add(m)}
 let n=0,count=0;
 function spot(x,y,z,r,[a,b,c],k){if(count>=LIMIT||k<=.01)return;k*=.7;place.setXYZW(count,x,y,z,r);hue.setXYZ(count++,a*k,b*k,c*k)}
 return {
  get level(){return n},
  begin(){n=dark();count=0;shade(n,tone);veil.visible=n>.002||plan().bulbs===1;return n},
  spot,
  // Свет одной постройки. Окна зажигаются не разом: у каждой свой момент в сумерках.
  house(x,y,z,r,seed){
   if(n<.2)return;
   const h=sin(seed*12.9898)*43758.5453,at=.25+.45*(h-Math.floor(h)),k=smooth(at,at+.08,n);
   // Одно пятно светлеет не больше чем вдвое, поэтому яркая середина — это несколько пятен друг на друге.
   const f=k*smooth(.3,1,n);spot(x,y,z,r,WARM,f);spot(x,y+.2,z,r*.8,WARM,.9*f);if(plan().bulbs===1)spot(x,y+.3,z,r*.55,AMBER,.6*f);
  },
  end(){pools.visible=count>0;g.instanceCount=count;if(count)place.needsUpdate=hue.needsUpdate=true},
  dispose(){veil.removeFromParent();pools.removeFromParent();veil.geometry.dispose();veil.material.dispose();g.dispose();pools.material.dispose()}
 };
}
export const WARM=[1,.56,.1],AMBER=[1,.72,.3],LAMP=[1,.8,.45];
