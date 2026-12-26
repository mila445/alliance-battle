// Самолёт над штабом в новогодней раскраске: красно-белые полосы, золотой нос и гирлянда по крыльям, которая мигает и ночью светит.
import {THREE as T,scene,renderer,updaters} from './core.js';
import {bare} from './winter.js';
import {string,lampMaterial} from './garland.js';
import {dark,LAMP} from './winter-night.js';
const {min,max,floor}=Math;
const plane=scene.userData.mapDrone,shared={time:{value:0},high:{value:1},dense:{value:1},bulb:{value:.2},least:{value:3},night:{value:0}};
const coat=bare(new T.MeshStandardMaterial({color:0xffffff,roughness:.42,metalness:.12}));
let span=0,ready=false;const axis={value:new T.Vector4()},frame={value:new T.Matrix4()};
coat.onBeforeCompile=sh=>{
 Object.assign(sh.uniforms,{axis,frame});
 sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform mat4 frame;varying vec3 vPaint;').replace('#include <begin_vertex>','#include <begin_vertex>\n vPaint=(frame*modelMatrix*vec4(position,1.)).xyz;');
 sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform vec4 axis;varying vec3 vPaint;').replace('#include <color_fragment>',`#include <color_fragment>
  // axis: полуразмах, полудлина, вдоль чего размах (0 — x, 1 — z), куда смотрит нос.
  float w=mix(vPaint.x,vPaint.z,axis.z)/axis.x,l=mix(vPaint.z,vPaint.x,axis.z)/axis.y*axis.w;
  vec3 red=vec3(.72,.03,.05),snow=vec3(.94,.96,1.),gold=vec3(.95,.62,.12);
  float body=1.-smoothstep(.1,.13,abs(w)),st=step(.5,fract(abs(w)*4.2+l*.55)),rib=step(.5,fract(l*3.2));
  diffuseColor.rgb=mix(mix(red,snow,st),mix(red,snow,rib),body);
  if(l>.8&&body>.5)diffuseColor.rgb=gold;if(abs(w)>.93)diffuseColor.rgb=gold;`);
};
function dress(){
 const model=plane.children[0];if(!model||!model.isGroup)return;const meshes=[];model.traverse(m=>{if(m.isMesh)meshes.push(m)});if(meshes.length&&meshes[0].material.name===undefined)return;
 // Пока модель не загрузилась, там простая заготовка из коробок — её не красим.
 if(!meshes.some(m=>m.geometry.attributes.position.count>300))return;
 plane.updateMatrixWorld(true);const back=plane.matrixWorld.clone().invert(),v=new T.Vector3(),P=[];
 for(const m of meshes){const p=m.geometry.attributes.position;for(let i=0;i<p.count;i+=1+floor(p.count/6000)){v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld).applyMatrix4(back);P.push([v.x,v.y,v.z])}m.material=coat}
 const ext=k=>{let a=1e9,b=-1e9;for(const p of P){a=min(a,p[k]);b=max(b,p[k])}return [a,b]},X=ext(0),Z=ext(2),across=X[1]-X[0]>=Z[1]-Z[0]?0:2,along=2-across,A=across?Z:X,L=across?X:Z;
 axis.value.set((A[1]-A[0])/2,(L[1]-L[0])/2,across?1:0,1);span=axis.value.x;
 // Передняя и задняя кромка крыла: самые дальние точки в каждой полоске размаха.
 const N=24,front=Array(N).fill(null),rear=Array(N).fill(null),top=Array(N).fill(null);
 for(const p of P){const i=min(N-1,floor((p[across]-A[0])/(A[1]-A[0])*N));if(!front[i]||p[along]>front[i][along])front[i]=p;if(!rear[i]||p[along]<rear[i][along])rear[i]=p;if(!top[i]||p[1]>top[i][1])top[i]=p}
 const lift=l=>l.filter(Boolean).map(([x,y,z])=>[x,y+.05,z]),cut=l=>{const out=[[]];for(const q of l){const a=out.at(-1);if(a.length&&Math.abs(q[along]-a.at(-1)[along])>.42)out.push([q]);else a.push(q)}return out.filter(a=>a.length>1).map(line=>({tier:0,line}))},
  s=string([...cut(lift(front)),...cut(lift(rear))],{step:.17,sag:0});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(s.at,3));g.setAttribute('tint',new T.Float32BufferAttribute(s.tint,3));g.setAttribute('turn',new T.Float32BufferAttribute(s.turn,1));
 const lamps=new T.Points(g,lampMaterial(shared,false));lamps.name='plane-garland';lamps.renderOrder=1002;lamps.frustumCulled=false;lamps.raycast=()=>{};plane.add(lamps);ready=true;
}
const size=new T.Vector2();
if(plane)updaters.push(t=>{
 if(!ready){dress();if(!ready)return}
 frame.value.copy(plane.matrixWorld).invert();renderer.getDrawingBufferSize(size);
 // Гирлянда бежит волной и раз в пару секунд вспыхивает вся.
 shared.time.value=t*1.8%3600;shared.high.value=size.y;shared.least.value=3.4*renderer.getPixelRatio();shared.night.value=dark();shared.bulb.value=.2+.09*(Math.sin(t*3.2)>.2?1:0);
});
export function planeLight(night){if(ready&&plane.visible&&night.level>.1){const p=plane.position;night.spot(p.x,p.y,p.z,2.3,LAMP,.9*night.level)}}
