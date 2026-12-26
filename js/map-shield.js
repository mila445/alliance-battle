import {steady,wrap} from './steady.js';
import {THREE as T} from './core.js';

// Project a hex lattice onto the cap with a smooth radial warp.
// Ground ring and rim share one clock across all visible shields.
export function shields(scene){
 const time={value:0},quality={value:0},matrix=new T.Matrix4();
 const parts=[
  [new T.SphereGeometry(1,36,20,0,Math.PI*2,0,Math.PI/2),`
   float rim=1.-abs(n.z);
   float glow=rim*rim;
   float edge=0.;
   if(level>.5){
    vec2 p=v.xz*(13./(1.+v.y*.56));
    vec2 cell=vec2(1.,1.73205);
    vec2 a=mod(p,cell)-cell*.5,b=mod(p+cell*.5,cell)-cell*.5;
    vec2 q=abs(dot(a,a)<dot(b,b)?a:b);
    float d=.5-max(q.x,dot(q,vec2(.5,.866025)));
    float w=max(.008,fwidth(p.x)+fwidth(p.y));
    edge=(1.-smoothstep(.001,.012+w*.48,d))*min(1.,.07/w);
    if(level>1.5)edge+=.16*exp(-28.*d);
   }
   float pulse=level>1.5?.91+.09*sin(seconds*1.74533):.84;
   gl_FragColor=vec4(mix(vec3(.24,.68,1.),vec3(.76,1.,1.),min(1.,edge+glow*.42)),
      min(.9,.085+.36*glow+edge*pulse*(.56+.28*rim)));`],
  [new T.RingGeometry(.89,1.12,64).rotateX(-Math.PI/2),`
   float d=abs(length(v.xz)-1.);
   float core=1.-smoothstep(.003,.011+fwidth(d),d);
   gl_FragColor=vec4(mix(vec3(.04,.8,1.),vec3(.77,1.,1.),core),
    min(1.,core*.9+(level>1.5?.6*exp(-40.*d):0.)));`]
 ].map(([geometry,body])=>{
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,
   uniforms:{seconds:time,level:quality},extensions:{derivatives:true},
   vertexShader:`varying vec3 v,n;void main(){
    v=position;n=normalMatrix*normal;
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
   }`,
   fragmentShader:steady(`varying vec3 v,n;uniform float seconds,level;void main(){`+body+`}`)});
  return {geometry,material};
 });
 let count=0,capacity=0;
 function grow(){
  capacity=capacity*2||16;
  for(const part of parts){
   const prev=part.mesh,m=part.mesh=new T.InstancedMesh(part.geometry,part.material,capacity);
   if(prev){m.instanceMatrix.array.set(prev.instanceMatrix.array);scene.remove(prev);prev.dispose()}
   m.frustumCulled=false;m.renderOrder=5;scene.add(m);
  }
 }
 return {
  begin(t,q){count=0;time.value=wrap(t);quality.value=q},
  show(x,y,z,scale){
   if(count===capacity)grow();
   const r=3.94*scale;
   matrix.makeScale(r,r,r).setPosition(x,y+.055,z);
   for(const p of parts)p.mesh.setMatrixAt(count,matrix);
   count++;
  },
  end(){for(const {mesh:m} of parts)if(m){m.visible=count>0;m.count=count;m.instanceMatrix.needsUpdate=true}},
  dispose(){for(const p of parts){if(p.mesh){scene.remove(p.mesh);p.mesh.dispose()}p.geometry.dispose();p.material.dispose()}}
 };
}
