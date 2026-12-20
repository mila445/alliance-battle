// Only loaded by sector.js (base 2). Leave the first five metres clear for walls.
import {fixedInstances} from './base-visibility.js';
import {THREE,scene,ground,updaters} from './core.js';
import {copyModel} from './replicas.js';
let seed=412;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const yard=new THREE.Group();yard.name='Graveyard';scene.add(yard);

// Interpolate the triangles of the existing sand plane, including on dune slopes.
const terrain=ground.geometry,grid=terrain.attributes.position;
const {width,widthSegments:n}=terrain.parameters;
function height(x,z){
 const u=(x/width+.5)*n,v=(z/width+.5)*n,i=Math.floor(u),j=Math.floor(v);
 const a=u-i,b=v-j,k=j*(n+1)+i;
 const p=grid.getY(k+1),q=grid.getY(k+n+1);
 return a+b<=1?grid.getY(k)*(1-a-b)+p*a+q*b:
  grid.getY(k+n+2)*(a+b-1)+p*(1-b)+q*(1-a);
}
const cube=new THREE.BoxGeometry(),wheel=new THREE.CylinderGeometry(1,1,1,10);
const colors=new Map();
function part(group,geo,color,x,y,z,w,h,d,rx=0,ry=0,rz=0){
 if(!colors.has(color))colors.set(color,new THREE.MeshBasicMaterial({color}));
 const m=new THREE.Mesh(geo,colors.get(color));
 m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.set(rx,ry,rz);group.add(m);
 return m;
}
const box=(g,...args)=>part(g,cube,...args);
const dark=0x242324,iron=0x443c34,oxide=0x884729,ash=0x191919;
function hull(style,distant=false){
 const g=new THREE.Group(),paint=[0x596044,0x654937,0x363533,0x76664c][style];
 const shell=new THREE.BoxGeometry(4.9,.8,2.32);
 const p=shell.attributes.position;
 for(let i=0;i<p.count;i++)if(p.getY(i)>0)p.setX(i,p.getX(i)>0?1.6:-2.27);
 shell.computeVertexNormals();
 part(g,shell,paint,0,.86,0,1,1,1);
 box(g,iron,-.1,.45,0,3.9,.37,2);
 // Exposed turret race, dark interior, rivets and engine grille.
 part(g,wheel,ash,.39,1.27,0,.74,.045,.74);
 part(g,new THREE.TorusGeometry(.74,.082,5,18),iron,.39,1.29,0,1,1,1,Math.PI/2);
 if(!distant)for(let i=0;i<10;i++){
  const a=i*Math.PI/5;box(g,oxide,.39+.75*Math.cos(a),1.37,.75*Math.sin(a),.085,.055,.085);
 }
 box(g,ash,-1.34,1.27,0,1.37,.09,1.73);
 if(!distant)for(let i=0;i<8;i++)box(g,style===2?dark:iron,-1.92+i*.16,1.33,0,.08,.06,1.58);
 for(const side of [-1,1]){
  const z=side*1.35,broken=side===1&&style!==0;
  box(g,dark,0,.47,z,4.25,.63,.46);
  box(g,broken?oxide:paint,-.24,.95,z,4.58,.09,.68,broken?-.22:0,0,broken ? .08 : 0);
  if(!distant)for(let i=0;i<6;i++){
   if(broken&&i===4)continue;
   const x=-1.89+.75*i;
   part(g,wheel,style===2?dark:iron,x,.45,z,.36,.57,.36,Math.PI/2);
   part(g,wheel,i%2?oxide:paint,x,.45,z+side*.31,.19,.08,.19,Math.PI/2);
  }
  if(!distant)for(let i=0;i<15;i++){
   if(broken&&i>8)break;
   box(g,iron,-2.04+i*.29,.81,z,.21,.07,.58);
  }
  box(g,oxide,1.98,1.02,side*.7,.54,.05,.32,0,0,-.75);
 }
 if(style===1||style===2){
  box(g,iron,-1.98,1.63,.08,.09,.75,1.67,0,0,.36);
  for(let i=0;i<6;i++)box(g,i%2?oxide:dark,.7+i*.21,.075,1.72+i*.19,.33,.11,.53,0,-.53);
  part(g,wheel,iron,-.56,.19,2.02,.36,.26,.36,.36);
 }
 if(style===3){
  box(g,oxide,-.58,.22,0,1.24,.17,1.24);
  for(let i=0;i<5;i++)box(g,iron,-1.5+i*.72,.2,0,.12,.15,1.92);
 }
 if(!distant){
  // Torn engine covers, spalling and one exposed, twisted track.
  for(let i=0;i<7;i++){
   const x=rand()*3.4-1.9,z=(i%2?1:-1)*(.77+.36*rand());
   box(g,i%3?oxide:ash,x,1.27,z,.15+rand()*.36,.026,.08+rand()*.14,0,rand()*3);
  }
  if(style===2){
   for(let i=0;i<4;i++)box(g,i%2?ash:iron,1.28+i*.23,1.36-i*.14,.38,.4,.076,.9,rand()*.48,.18,-.75);
  }
 }
 const geo=copyModel(g).children[0].geometry;
 // Uneven scorch marks around the engine and exposed steel.
 const c=geo.attributes.color,pos=geo.attributes.position;
 for(let i=0;i<c.count;i++){
  const x=pos.getX(i),z=pos.getZ(i);
  const burn=style===2 ? .68 : .32;
  const k=(.8+.32*rand())*(1-burn*Math.exp(-((x+1.2)**2+z*z)*.55));
  c.setXYZ(i,c.getX(i)*k,c.getY(i)*k,c.getZ(i)*k);
 }
 return geo;
}
const metal=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.94,side:THREE.DoubleSide});
function instances(name,geometry,material,poses,parent=yard){
 const mesh=new THREE.InstancedMesh(geometry,material,poses.length);
 mesh.name=name;
 poses.forEach((m,i)=>mesh.setMatrixAt(i,m));
 mesh.computeBoundingSphere();parent.add(mesh);fixedInstances(mesh);return mesh;
}
function pose(x,z,yaw,scale,lift,roll=0,pitch=0){
 const m=new THREE.Object3D();
 m.position.set(x,height(x,z)+lift,z);
 const normal=new THREE.Vector3(height(x-1,z)-height(x+1,z),2,height(x,z-1)-height(x,z+1)).normalize();
 m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),normal);
 m.rotateY(yaw);m.rotateX(roll);m.rotateZ(pitch);
 m.scale.setScalar(scale);m.updateMatrix();return m.matrix;
}
const piles=[[],[],[],[]],mines=[],posts=[],boards=[];
for(let side=0;side<4;side++){
 const turn=side*Math.PI/2,s=Math.round(Math.sin(turn)),c=Math.round(Math.cos(turn));
 const point=(u,d)=>[c*u+s*d,c*d-s*u];
 for(let row=0;row<2;row++)for(let i=0;i<7;i++){
  const [x,z]=point((i-3)*8+rand()*1.9-1+row*2,36.5+row*7+rand()*1.7);
  const style=(side+i+row*2)%4,scale=.79+rand()*.27;
  const tilt=style===3?Math.PI:style===1 ? .29 : 0;
  piles[style].push(pose(x,z,rand()*6.28,scale,style===3?1.29*scale:style===1 ? .12 : -.14,tilt+rand()*.12-.06,rand()*.21-.105));
 }
 for(let i=0;i<24;i++){
  const [x,z]=point(-25+i*2.17+rand()*.73,30.6+rand()*1.74);
  mines.push(pose(x,z,rand()*6.28,.84+rand()*.22,-.018));
 }
 for(const u of [-21,-8,8,21]){
  const [x,z]=point(u,30.42);
  posts.push(pose(x,z,turn,1,0));
  boards.push(pose(x,z,turn+Math.PI,1,1.29));
 }
}
// The overview omits small wheels, individual track shoes and bolts.
const lod=new THREE.LOD();yard.add(lod);
for(const distant of [false,true]){
 const layer=new THREE.Group();
 piles.forEach((poses,i)=>instances((distant?'farHull':'hull')+i,hull(i,distant),metal,poses,layer));
 lod.addLevel(layer,distant?58:0);
}
// Blackened sand and flaking paint break up broad flat areas.
const grit=document.createElement('canvas');grit.width=grit.height=128;
const brush=grit.getContext('2d');
brush.fillStyle='#fcf9ef';brush.fillRect(0,0,128,128);
for(let i=0;i<1300;i++){
 brush.fillStyle=i%4?'#211c1544':'#90432f77';
 brush.fillRect(rand()*128,rand()*128,1+rand()*4,1+rand()*2);
}
const scuff=new THREE.CanvasTexture(grit);scuff.colorSpace=THREE.SRGBColorSpace;
scuff.wrapS=scuff.wrapT=THREE.RepeatWrapping;
metal.map=scuff;
lod.traverse(mesh=>{
 if(!mesh.isInstancedMesh)return;
 const geo=mesh.geometry,p=geo.attributes.position,uv=new Float32Array(p.count*2);
 for(let i=0;i<p.count;i++){
  uv[2*i]=.63*p.getX(i)+.31*p.getY(i);
  uv[2*i+1]=.55*p.getZ(i)+.43*p.getY(i);
 }
 geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));
});
const stain=document.createElement('canvas');stain.width=stain.height=64;
const ink=stain.getContext('2d'),fade=ink.createRadialGradient(32,32,6,32,32,32);
fade.addColorStop(0,'#24150dcc');fade.addColorStop(.65,'#3b210d78');fade.addColorStop(1,'#49281400');
ink.fillStyle=fade;ink.fillRect(0,0,64,64);
const shadows=piles.flat().map(matrix=>{
 const p=new THREE.Vector3().setFromMatrixPosition(matrix);
 return pose(p.x,p.z,Math.atan2(matrix.elements[8],matrix.elements[10]),1,.057);
});
instances('scorch',new THREE.PlaneGeometry(7.8,5.6).rotateX(-Math.PI/2),
 new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(stain),transparent:true,depthWrite:false}),shadows);
const mine=new THREE.Group();
part(mine,wheel,0x48493a,0,.09,0,.267,.16,.267);
part(mine,wheel,0x242923,0,.18,0,.19,.056,.19);
for(let i=0;i<4;i++)box(mine,0x83765a,.23*Math.cos(i*Math.PI/2),.159,.23*Math.sin(i*Math.PI/2),.049,.06,.049);
instances('mines',copyModel(mine).children[0].geometry,new THREE.MeshStandardMaterial({vertexColors:true}),mines);
const lamp=new THREE.MeshBasicMaterial({color:0x8c2016});
instances('mineLights',new THREE.SphereGeometry(.072,7,4).translate(0,.21,0),lamp,mines);
updaters.push(t=>lamp.color.setRGB(.25+.18*Math.sin(t*2*Math.PI/2.6),.012,.006));
instances('posts',new THREE.BoxGeometry(.09,.93,.09).translate(0,.43,0),new THREE.MeshStandardMaterial({color:iron}),posts);
const canvas=document.createElement('canvas');canvas.width=512;canvas.height=208;
const ctx=canvas.getContext('2d');
ctx.fillStyle='#4c211a';ctx.fillRect(0,0,512,208);
ctx.fillStyle='#efd9a5';ctx.fillRect(7,7,498,194);
ctx.fillStyle='#963329';ctx.fillRect(14,14,484,180);
ctx.fillStyle='#fff1bf';ctx.font='bold 112px sans-serif';ctx.textAlign='center';ctx.fillText('Мины!',256,145);
const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
const face=new THREE.PlaneGeometry(2.06,.84);
instances('warnings',face,new THREE.MeshBasicMaterial({map}),boards);
instances('warningsBack',face,new THREE.MeshBasicMaterial({map}),boards.map(m=>m.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI))));
