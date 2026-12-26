// Эльф: одна фигурка для базы и для катков на карте. Шаг и взмах рук считает видеокарта.
import {steady} from './steady.js';
import {THREE as T} from './core.js';
import {bare} from './winter.js';
import {clay} from './clay.js';
const PI=Math.PI;
export function elf(coat=0x2f9a4f,trim=0xd8232a,skates=false){
 const k=clay(),skin=0xf0b892,snow=0xfbf7f0,gold=0xf0b93a,dark=0x3a2418,hair=0xd98a3d,stripe=(x,y,z)=>new T.Color(Math.floor(y*14)%2?0xfaf5ee:trim);
 // joint: высота сустава, вынос, вид (1 нога, 2 рука), сторона.
 for(const s of [-1,1]){
  k.joint=[.62,0,1,s];
  k.tube(stripe,[[s*.13,.66,0,.1],[s*.13,.4,0,.08],[s*.13,.16,0,.07]],8);
  k.tube(coat,[[s*.13,.17,-.07,.09],[s*.13,.09,.06,.1,.08],[s*.13,.09,.24,.07],[s*.13,.17,.34,.045],[s*.13,.27,.33,.02]],8);k.ball(gold,s*.13,.3,.32,.045,.045,.045,0,0,0,6);
  k.tube(trim,[[s*.13,.2,0,.1],[s*.13,.25,0,.1]],8);
  if(skates){k.box(0xdfe7ee,s*.13,-.04,.08,.03,.07,.5);k.box(0x8a98a5,s*.13,.015,-.06,.04,.06,.04);k.box(0x8a98a5,s*.13,.015,.2,.04,.06,.04)}
  k.joint=[1.08,0,2,s];
  k.tube(coat,[[s*.23,1.1,0,.095],[s*.33,.92,.03,.085],[s*.35,.74,.08,.075]],8);k.tube(snow,[[s*.35,.76,.075,.092],[s*.352,.7,.09,.092]],8);k.ball(trim,s*.355,.62,.11,.075,.085,.075,0,0,0,7);
 }
 k.joint=[0,0,0,0];
 // Кафтан с зубчатым подолом, пояс, воротник.
 k.tube(coat,[[0,.55,0,.33,.3],[0,.72,0,.27,.24],[0,.95,0,.23,.2],[0,1.12,0,.19,.17],[0,1.2,0,.1,.1]],12);
 for(let i=0;i<8;i++){const a=i*PI/4;k.put(new T.ConeGeometry(.1,.17,4),i%2?trim:coat,new T.Matrix4().compose(new T.Vector3(.28*Math.cos(a),.5,.25*Math.sin(a)),new T.Quaternion().setFromEuler(new T.Euler(PI,0,0)),new T.Vector3(1,1,1)))}
 k.tube(dark,[[0,.78,0,.272,.242],[0,.84,0,.262,.232]],12);k.box(gold,0,.81,.25,.12,.1,.03);
 for(const y of [.94,1.04])k.ball(gold,0,y,.2-(y-.94)*.25,.026,.026,.02,0,0,0,5);
 for(let i=0;i<8;i++){const a=i*PI/4+.2;k.ball(i%2?trim:snow,.17*Math.cos(a),1.16,.15*Math.sin(a),.075,.04,.075,0,0,0,6)}
 // Голова: лицо, нос, щёки, острые уши, волосы.
 k.ball(skin,0,1.4,.01,.215,.225,.205,0,0,0,12);k.ball(0xf4a283,0,1.375,.215,.038,.036,.045,0,0,0,7);
 for(const s of [-1,1]){
  k.ball(0xffffff,s*.078,1.435,.175,.045,.055,.03,0,0,0,7);k.ball(0x2a6b3c,s*.075,1.433,.198,.026,.035,.016,0,0,0,6);k.ball(0x11100e,s*.075,1.433,.21,.013,.02,.008,0,0,0,5);
  k.ball(0xf08b78,s*.125,1.35,.155,.045,.032,.025,0,0,0,6);k.ball(hair,s*.08,1.51,.178,.05,.012,.015,0,0,-s*.18,5);
  k.put(new T.ConeGeometry(.065,.27,5),skin,new T.Matrix4().compose(new T.Vector3(s*.29,1.45,-.03),new T.Quaternion().setFromEuler(new T.Euler(0,0,-s*1.15)),new T.Vector3(1,1,.55)));
  k.ball(hair,s*.165,1.47,.03,.07,.1,.13,0,0,0,7);
 }
 k.ball(0xb4463a,0,1.302,.178,.06,.016,.016,0,0,0,6);k.ball(hair,0,1.46,-.08,.21,.2,.17,0,0,0,9);
 // Колпак с меховой оторочкой и бубенцом.
 k.tube(snow,[[0,1.54,-.01,.225,.215],[0,1.61,-.015,.22,.21]],12);
 k.tube(coat,[[0,1.59,-.015,.205],[0,1.78,-.03,.15],[.03,1.95,-.08,.09],[.12,2.03,-.16,.05],[.22,1.98,-.2,.02]],9);k.tube(trim,[[0,1.7,-.02,.185],[0,1.74,-.025,.175]],10);k.ball(gold,.24,1.94,-.2,.06,.06,.06,0,0,0,7);
 return k.done();
}
// gait: фаза шага, размах, поднятая рука, наклон вперёд.
export function elfMaterial(){
 const m=bare(new T.MeshLambertMaterial({vertexColors:true}));
 m.onBeforeCompile=sh=>{
  sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
  attribute vec4 joint;attribute vec4 gait;mat2 bendBy(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}`)
  .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
  float legs=step(.5,joint.z)*step(joint.z,1.5),arms=step(1.5,joint.z);
  float swing=sin(gait.x)*gait.y*joint.w*(legs*.75-arms*.65);
  float lift=arms*step(.5,joint.w)*gait.z*(2.55+.3*sin(gait.x*1.7+gait.z*9.));
  objectNormal.yz=bendBy(gait.w)*(bendBy(-(swing+lift))*objectNormal.yz);`)
  .replace('#include <begin_vertex>',`#include <begin_vertex>
  transformed.yz=bendBy(-(swing+lift))*(transformed.yz-joint.xy)+joint.xy;
  transformed.yz=bendBy(gait.w)*transformed.yz;
  transformed.y+=.06*abs(cos(gait.x))*min(1.,gait.y);`);sh.vertexShader=steady(sh.vertexShader);
 };
 return m;
}
export class Crew{
 constructor(world,geo,material,max){
  this.gait=new T.InstancedBufferAttribute(new Float32Array(max*4),4).setUsage(T.DynamicDrawUsage);geo.setAttribute('gait',this.gait);
  this.mesh=new T.InstancedMesh(geo,material,max);Object.assign(this.mesh,{frustumCulled:false,count:0,visible:false,name:'elves'});this.mesh.raycast=()=>{};this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);world.add(this.mesh);this.n=0;this.max=max;
 }
 begin(){this.n=0}
 add(matrix,phase,stride,wave=0,lean=0){if(this.n>=this.max)return;this.mesh.setMatrixAt(this.n,matrix);this.gait.setXYZW(this.n++,phase%62.831853,stride,wave,lean)}
 end(){this.mesh.count=this.n;this.mesh.visible=this.n>0;if(this.n)this.mesh.instanceMatrix.needsUpdate=this.gait.needsUpdate=true}
 dispose(){this.mesh.removeFromParent();this.mesh.geometry.dispose();this.mesh.dispose()}
}
