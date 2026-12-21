// Map fortress. Build indexed, vertex-coloured geometry directly, without
// creating several hundred temporary meshes per building or per window.
import {THREE as T} from './core.js';
import {CONFIG as C} from './map-config.js';
const {sin,cos,PI}=Math,tau=2*PI;
const stone=0xb9ae98,cap=0x6d7a45,olive=0x5b6b3e,slate=0x3a3d3f,
 iron=0x63635e,steel=0x92928b,black=0x22272c,gold=0xf2b72e,white=0xfff4da,
 cyan=0x2ee6d0,glass=0x087981,amber=0xffc13d,lamp=0xfff2a6,red=0xff3445;
const shapes=new Map(),rgb=new Map();
function geometry(rank,detail){
 const cacheKey=rank*3+detail;
 if(shapes.has(cacheKey))return shapes.get(cacheKey);
 const fine=detail===2,mid=detail>0;
 const pos=[],colors=[],motion=[],indices=[];
 let fx=[0,0,0,0],turn=0,ox=0,oz=0;
 const local=(x,z,a=0)=>{ox=x;oz=z;turn=a};
 const pt=(x,y,z)=>[ox+x*cos(turn)+z*sin(turn),y,oz+z*cos(turn)-x*sin(turn)];
 const lit=c=>[cyan,lamp,amber,red].includes(c);
 function face(c,points,light=1,fade=1){
  const first=pos.length/3;
  if(!rgb.has(c))rgb.set(c,new T.Color(c));
  const color=rgb.get(c);
  for(let i=0;i<points.length;i++){
   const v=points[i],f=(lit(c)?1:light)*(i<2?fade:1);
   pos.push(...v);colors.push(f*color.r,f*color.g,f*color.b);motion.push(...fx);
   if(i>=2)indices.push(first,first+i-1,first+i);
  }
 }
 // Successive polygons form sloped sides, chamfered corners and a lit lip.
 function shell(c,rings,top=true){
  for(let n=1;n<rings.length;n++){
   const a=rings[n-1],b=rings[n];
   for(let i=0;i<a.length;i++){
    const j=(i+1)%a.length,dx=a[j][0]-a[i][0],dz=a[j][2]-a[i][2];
    const light=.77+.35*(dz*.79+dx*.55)/Math.max(.0001,Math.hypot(dx,dz));
    face(c,[a[i],a[j],b[j],b[i]],n>1?1.26:light,n>1?1:.76);
   }
  }
  if(top)face(c,rings.at(-1),1.13);
 }
 function box(c,x,y,z,w,h,d,bevel=0,base=1){
  const cham=mid?Math.min(bevel,w*.32,d*.32):0;
  function ring(Y,k){
   const X=w*k/2,Z=d*k/2,b=cham*k;
   const a=b?[[-X+b,Z],[X-b,Z],[X,Z-b],[X,-Z+b],[X-b,-Z],[-X+b,-Z],[-X,-Z+b],[-X,Z-b]]:
    [[-X,Z],[X,Z],[X,-Z],[-X,-Z]];
   return a.map(([i,j])=>pt(x+i,Y,z+j));
  }
  const lip=fine&&cham?Math.min(.038,h*.25):0;
  const levels=[ring(y-h/2,base),ring(y+h/2-lip,1)];
  if(lip)levels.push(ring(y+h/2,1-2*lip/Math.max(w,d)));
  shell(c,levels);
 }
 function cyl(c,x,y,z,r,h,bottom=r,n=8){
  const circle=(Y,R)=>Array.from({length:n},(_,i)=>{const a=(i-.5)*tau/n;return pt(x+R*sin(a),Y,z+R*cos(a))});
  shell(c,[circle(y-h/2,bottom),circle(y+h/2,r)]);
 }
 function rod(c,a,b,r,n=5){
  const A=new T.Vector3(...pt(...a)),B=new T.Vector3(...pt(...b)),v=B.clone().sub(A).normalize();
  const u=new T.Vector3(0,Math.abs(v.y)>.95?0:1,Math.abs(v.y)>.95?1:0).cross(v).normalize();
  const w=v.clone().cross(u);
  const ring=p=>Array.from({length:n},(_,i)=>p.clone().addScaledVector(u,r*cos(tau*i/n)).addScaledVector(w,r*sin(tau*i/n)).toArray());
  shell(c,[ring(A),ring(B)]);
 }
 function railing(x,y,z,w){
  box(gold,x,y+.16,z,w,.03,.03);
  for(const s of [-1,0,1])box(gold,x+s*w*.49,y+.08,z,.028,.17,.028);
  if(fine)box(gold,x,y+.075,z,w,.018,.024);
 }
 function light(x,y,z,w=.115){
  box(iron,x,y,z,w+.06,.106,.058);
  box(amber,x,y,z+.032,w,.062,.022);
  if(fine)box(lamp,x,y,z+.046,w*.8,.031,.009);
 }
 box(0x745944,0,-.56,0,5.06,1.35,5.06,.26);
 box(slate,0,.15,0,5.1,.19,5.1,.24);
 if(fine)for(let i=-3;i<=3;i++)for(let j=0;j<=3;j++)
  box((i+j)%2?0x69635d:0x736d65,i*.48,.25,.42+j*.48,.473,.016,.473);
 box(slate,0,.16,2.77,1.1,.19,.83);
 for(const s of [-1,1])box(gold,.43*s,.267,1.82,.034,.012,2.73);
 for(let i=0;i<4;i++)box(white,0,.27,2.54+i*.187,.04,.012,.105);
 // Four sections, split front wall and buttresses.
 for(let q=0;q<4;q++){
  const a=q*PI/2;
  const wallStart=pos.length;
  local(2.29*sin(a),2.29*cos(a),a);
  for(const s of [-1,1]){
   const x=s*(q?1.08:1.43),w=q?2.16:1.37;
   box(stone,x,.625,0,w,.84,.24,0,1.03);
   box(olive,x,1.052,0,w,.15,.35,.04);
   box(slate,x,.969,.16,w,.048,.05);
   if(fine)railing(x,1.13,-.14,w-.05);
   if(mid){
    const count=q?4:2;
    for(let i=0;i<count;i++){
     const u=x-w/2+w*(i+.5)/count;
     box(iron,u,.62,.165,.077,.89,.12,0,1.32);
     light(u,.875,.22,.057);
     box(black,u+.15*s,.71,.14,.19,.12,.05);
     box(cyan,u+.15*s,.715,.17,.142,.037,.025);
    }
   }
  }
  // Lower the entrance curtain to keep the service yard visible.
  if(!q)for(let j=wallStart+1;j<pos.length;j+=3)pos[j]=.205+(pos[j]-.205)*.68;
 }
 local(0,0);
 // Octagonal turrets with battered footings and continuous glazing.
 for(const s of [-1,1])for(const j of [-1,1]){
  const X=s*2.29,Z=j*2.29;
  local(X,Z);
  cyl(slate,0,.29,0,.415,.52,.51);
  cyl(stone,0,.8,0,.304,.83,.408);
  cyl(iron,0,1.21,0,.43,.18,.318);
  cyl(black,0,1.34,0,.417,.112);
  cyl(glass,0,1.48,0,.355,.22);
  cyl(olive,0,1.68,0,.292,.2,.46);
  cyl(cap,0,1.79,0,.297,.044);
  box(slate,0,1.86,0,.27,.14,.23,.036);
  fx=[1,0,0,0];box(amber,0,1.937,0,.224,.04,.18);
  box(lamp,0,1.961,0,.175,.015,.132);fx=[0,0,0,0];
  if(mid)for(let i=0;i<8;i++){
   local(X,Z,i*PI/4);
   box(cyan,0,1.481,.331,.226,.146,.012);
   if(i%2===0){
    box(black,0,.825,.351,.094,.375,.046);
    box(cyan,0,.83,.38,.039,.27,.02);
    box(amber,0,1.287,.389,.113,.049,.038);
   }else if(fine){
    box(olive,0,.44,.393,.14,.51,.11,0,1.37);
    box(iron,0,1.69,.367,.058,.16,.047);
   }
  }
 }
 local(0,0);
 box(black,0,.65,2.29,1.27,.81,.23);
 if(mid)for(let i=0;i<6;i++)box(slate,0,.37+i*.105,2.412,.94,.087,.024);
 box(iron,0,1.074,2.31,1.35,.23,.41,.058);
 box(black,0,1.08,2.526,.82,.115,.023);
 fx=[6,0,0,0];box(white,0,1.09,2.55,.68,.06,.028);fx=[0,0,0,0];
 box(black,0,.4,2.56,1.08,.115,.064);
 for(let i=0;i<7;i++){
  const x=i*.147-.535;
  face(gold,[[x,.35,2.595],[x+.075,.35,2.595],[x+.17,.45,2.595],[x+.095,.45,2.595]]);
 }
 for(const s of [-1,1]){
  const x=s*.69;
  box(slate,x,.38,2.31,.39,.45,.55,.064,1.26);
  box(stone,x,.786,2.32,.32,.77,.46,.05,1.31);
  box(olive,x,1.232,2.32,.407,.219,.52,.077);
  box(black,x,.76,2.588,.112,.47,.081);
  box(cyan,x,.76,2.64,.05,.367,.025);
  light(x,1.2,2.58);
 }
 // Motor pool and matching service annex.
 for(const s of [-1,1]){
  box(stone,1.55*s,.7,-.19,1.24,.92,1.94,.095,1.075);
  box(olive,1.55*s,1.206,-.19,1.42,.204,2.065,.11);
  box(iron,1.55*s,1.321,-.19,1.29,.056,1.93,.091);
  for(const x of [1.25,1.85]){
   box(black,x*s,.62,.813,.485,.72,.09);
   light(x*s,1.119,.835);
   if(fine)for(let i=0;i<7;i++)box(iron,x*s,.34+i*.086,.866,.417,.044,.022);
  }
 }
 if(mid){
  for(const s of [-1,1])railing(s*1.56,1.35,-1.08,1.14);
  for(let i=0;i<4;i++){
   const x=-.85-(i%2)*.29,z=1.19+Math.floor(i/2)*.275;
   box(olive,x,.381,z,.284,.235,.259,.02);
   box(i?slate:gold,x,.386,z,.051,.241,.266);
  }
  box(cap,-.91,.585,1.33,.346,.2,.249,.026);
  box(gold,-.91,.59,1.33,.048,.212,.26);
  box(slate,1,.33,1.25,.69,.14,.36);
  rod(olive,[.68,.53,1.25],[1.32,.53,1.25],.185,12);
  for(const i of [.73,.86,1.17,1.29])rod(i<.8||i>1.2?iron:gold,[i,.53,1.25],[i+.032,.53,1.25],.197,12);
  box(steel,1,.353,1.59,.53,.18,.24);
  for(let i=0;i<6;i++)box(slate,.8+i*.08,.356,1.716,.03,.146,.012);
  for(let i=0;i<9;i++)box(iron,1.76,.31+i*.119,1.59-i*.092,.33,.095,.141);
  for(const x of [1.594,1.926]){
   rod(gold,[x,.52,1.64],[x,1.49,.855],.02);
   for(let i=0;i<3;i++)box(gold,x,.392+i*.48,1.632-i*.39,.025,.245,.025);
  }
  for(const s of [-1,1]){
   const x=2.062*s;
   rod(steel,[x,1.411,-.66],[x,1.411,.51],.055,8);
   rod(steel,[x,1.411,.51],[x-.28*s,1.411,.51],.055,8);
   for(let i=0;i<3;i++)rod(gold,[x,1.411,.1*i],[x,1.411,.1*i+.04],.067);
  }
 }
 // Keep the original supply vehicle in the left service lane.
 box(olive,-1.62,.428,1.46,.67,.211,.35,.035);
 box(cap,-1.4,.59,1.46,.239,.177,.353,.02);
 box(glass,-1.401,.616,1.645,.19,.077,.016);
 for(const x of [-1.815,-1.418])rod(black,[x,.36,1.265],[x,.36,1.669],.113,8);
 // Stepped command centre. Each ribbon wraps around the two chamfered shoulders.
 const top=1.62+rank*.135;
 box(slate,0,.89,-.81,2.24,1.3,1.88,.27,1.06);
 box(stone,0,(top+.28)/2,-.83,2.11,top-.28,1.81,.24,1.1);
 box(iron,0,top-.05,-.83,2.22,.15,1.93,.33);
 for(let i=0;i<7;i++){
  box(stone,0,.296+.05*i,.79-i*.084,.70,.058,.096);
  if(fine)box(iron,0,.31+.05*i,.84-i*.084,.67,.018,.008);
 }
 box(black,0,.97,.138,.72,.702,.21,.04);
 for(const s of [-1,1]){
  box(iron,s*.13,.936,.26,.235,.562,.088);
  box(gold,s*.021,.923,.313,.018,.51,.028);
  box(slate,s*.523,.86,.169,.304,1.194,.453,.043,1.18);
  box(stone,s*.52,.91,.2,.223,1.078,.43,.04);
  light(s*.52,1.014,.426,.108);
  box(olive,s*.52,1.45,.211,.285,.35,.494,.046);
  box(cyan,s*.52,1.452,.47,.048,.198,.029);
  if(mid)rod(stone,[s*.35,.418,.826],[s*.35,.72,.274],.049);
 }
 box(olive,0,1.319,.27,.863,.212,.51,.08,1.14);
 box(cyan,0,1.282,.531,.436,.042,.036);
 function ribbon(y,w,h){
  const N=mid?10:5,front=i=>{
   const u=2*i/N-1;return [u*w,.247-.43*Math.pow(Math.abs(u),2.6)-(1.15-w)*.53];
  };
  const arc=Y=>[...Array.from({length:N+1},(_,i)=>{const [x,z]=front(i);return [x,Y,z]}),[w,Y,-1.71],[-w,Y,-1.71]];
  shell(black,[arc(y),arc(y+h)]);
  for(let i=0;i<N;i++){
   const [a,b]=front(i),[x,z]=front(i+1);
   const p=(t,u,offset=.009)=>[a+t*(x-a),y+u*h,b+t*(z-b)+offset];
   face(glass,[p(.04,.07),p(.96,.07),p(.96,.92),p(.04,.92)],.45);
   face(0x21decd,[p(.047,.09,.014),p(.953,.09,.014),p(.953,.89,.014),p(.047,.89,.014)],.19,4.2);
   if(fine)face(0x48eadb,[p(.08,.16,.019),p(.28,.16,.019),p(.89,.84,.019),p(.68,.84,.019)],.47);
  }
  shell(olive,[arc(y+h),arc(y+h+.097)]);
  shell(iron,[arc(y-.078),arc(y)]);
  if(mid)for(const s of [-1,1])for(let i=0;i<5;i++)
   box(glass,s*w,y+h*.5,-.36-i*.27,.032,h*.72,.244);
 }
 ribbon(top,1.146,.339);
 box(olive,0,top+.465,-.795,2.15,.15,1.676,.21,1.065);
 if(rank===3){
  // Armoured brow and the gold centre stripe on the command deck.
  for(let i=-1;i<=1;i++){
   const x=i*.376;
   const q=(a,v)=>[x+a,top+.421+v*.123,.305-v*.268];
   face(i===0?cap:olive,[q(-.186,0),q(.186,0),q(.186,1),q(-.186,1)],1.13,.71);
   face(black,[q(-.186,0),q(.186,0),[x+.186,top+.366,.273],[x-.186,top+.366,.273]]);
   if(!i)face(gold,[q(-.05,.001),q(.05,.001),q(.05,1),q(-.05,1)].map(([x,y,z])=>[x,y+.009,z]));
  }
 }
 box(gold,0,top+.474,.062,1.786,.051,.035);
 const roof=top+(rank? .982:.54);
 if(rank){
  ribbon(top+.536,.908,.24);
  box(stone,0,roof-.084,-.859,1.77,.153,1.297,.176,1.06);
  box(iron,0,roof,-.868,1.611,.056,1.176,.12);
 }
 if(mid){
  for(let i=0;i<3;i++){
   const x=-.55+i*.216;
   box(steel,x,roof+.122,-.826,.206,.22,.287,.023);
   for(let j=0;j<4;j++)box(black,x,roof+.059+j*.043,-.677,.165,.024,.01);
  }
  railing(-.324,roof+.038,-.487,.784);
  for(const s of [-1,1]){
   box(cap,s*.855,top-.29,-.05,.217,.424,.368,.043);
   box(cyan,s*.855,top-.281,.144,.067,.206,.02);
  }
 }
 // Revolving panel and twin roof fans. The pivot is encoded in the vertex stream.
 if(rank>=2){
  cyl(black,.545,roof+.079,-.766,.16,.116,.194);
  cyl(steel,.545,roof+.196,-.766,.051,.214);
  fx=[2,.545,-.766,0];
  box(slate,.545,roof+.409,-.766,.654,.322,.092,.027);
  for(const s of [-1,1])for(let i=0;i<3;i++)
   box(cyan,.545+s*.165,roof+.329+i*.078,-.705,.24,.021,.017);
  fx=[0,0,0,0];
 }
 function vent(x,z,y){
  box(steel,x,y+.079,z,.295,.156,.297,.016);
  cyl(black,x,y+.164,z,.124,.025);
  if(fine){
   fx=[3,x,z,0];
   for(let i=0;i<5;i++){
    const a=tau*i/5;
    face(steel,[[x,y+.19,z],[x+.113*sin(a),y+.19,z+.113*cos(a)],[x+.093*sin(a+.77),y+.19,z+.093*cos(a+.77)]]);
   }
   fx=[0,0,0,0];cyl(iron,x,y+.19,z,.029,.027);
  }
 }
 if(mid){vent(-1.596,.494,1.356);vent(-1.28,.494,1.356)}
 function dish(x,z,y,r){
  cyl(slate,x,y+.101,z,r*.46,.201,r*.63);
  cyl(steel,x,y+.214,z,r*.36,.048);
  fx=[4,x,z,0];
  const center=[x,y+.375,z],n=new T.Vector3(.49,.72,.49).normalize();
  const u=new T.Vector3(.707,0,-.707),v=n.clone().cross(u);
  const rim=(R,h)=>Array.from({length:fine?18:9},(_,i)=>{
   const a=tau*i/(fine?18:9);
   return center.map((c,k)=>c+r*(n.getComponent(k)*h+R*(cos(a)*u.getComponent(k)+sin(a)*v.getComponent(k))));
  });
  const outer=rim(1,.39);
  shell(iron,[rim(.31,-.08),outer],false);
  shell(white,[rim(.04,0),rim(.58,.12),rim(.96,.395),outer],false);
  const focus=center.map((c,k)=>c+n.getComponent(k)*r*.94);
  if(mid)for(let i=0;i<3;i++)rod(slate,rim(.64,.13)[i*(fine?6:3)],focus,.014);
  cyl(gold,focus[0],focus[1],focus[2],.053,.091);
  fx=[0,0,0,0];
 }
 if(rank>0) dish(-1.643,-.269,1.351,.47);
 for(let i=0;i<Math.min(3,rank+1);i++){
  const x=-1.166+i*.144,y=top+.73+i*.19;
  cyl(slate,x,(1.24+y)/2,-1.363,.028,y-1.24);
  if(mid)cyl(iron,x,1.851,-1.363,.057,.84);
  fx=[1,0,0,0];cyl(red,x,y,-1.363,.049,.11);fx=[0,0,0,0];
 }
 if(rank>=2){
  const X=1.48,Z=-1.41;
  box(slate,X,.994,Z,.575,1.52,.635,.077);
  for(const s of [-1,1]){
   for(const d of [-1,1])rod(iron,[X+s*.145,1.73,Z+d*.145],[X+s*.084,2.83,Z+d*.084],.027);
   if(fine)for(let i=0;i<4;i++){
    const y=1.74+i*.269;
    rod(slate,[X+s*.128,y,Z+.12],[X-s*.128,y+.27,Z+.118],.017);
    rod(slate,[X+.12,y,Z+s*.128],[X+.12,y+.27,Z-s*.128],.017);
   }
  }
  if(fine)rod(steel,[X,2.53,Z+.095],[X+.1,2.545,Z+.217],.124,10);
  fx=[1,0,0,0];cyl(red,X,2.88,Z,.059,.123);fx=[0,0,0,0];
  // Elevated octagonal landing deck and painted ring.
  const x=1.64,z=.004;
  cyl(olive,x,1.426,z,.845,.19,.767);
  cyl(steel,x,1.547,z,.818,.071);
  cyl(slate,x,1.593,z,.779,.026);
  for(const s of [-1,1])box(white,x+s*.139,1.62,z,.079,.017,.465);
  box(white,x,1.62,z,.28,.017,.081);
  if(mid){
   const ring=(i,r)=>[x+r*sin(i*PI/16),1.619,z+r*cos(i*PI/16)];
   for(let i=0;i<32;i++)face(white,[ring(i,.4),ring(i+1,.4),ring(i+1,.427),ring(i,.427)]);
   for(let i=0;i<8;i++){
    local(x,z,i*PI/4);box(gold,0,1.617,.642,.206,.015,.06);
    if(i%2){
     cyl(black,0,1.657,.771,.061,.126);
     fx=[1,0,0,0];cyl(cyan,0,1.777,.771,.039,.133);fx=[0,0,0,0];
    }
   }
   local(0,0);vent(1.925,-.935,1.353);
  }
 }
 const peak=roof+1.096;
 cyl(slate,-.096,peak-.55,-1.16,.038,1.12);
 cyl(gold,-.096,peak,-1.16,.076,.091,.073);
 cyl(gold,-.096,peak+.067,-1.16,.024,.057,.075);
 // Flag vertices carry local UVs so the badge follows the cloth exactly.
 const segments=mid?14:5;
 for(let i=0;i<segments;i++){
  const k=pos.length/3;
  for(const [j,v] of [[i,0],[i+1,0],[i+1,1],[i,1]]){
   const u=j/segments;
   pos.push(-.073+.917*u,peak-.647+.574*v,-1.16+.128*u);
   motion.push(5,u,v,0);colors.push(1,1,1);
  }
  indices.push(k,k+1,k+2,k,k+2,k+3);
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geo.setAttribute('action',new T.Float32BufferAttribute(motion,4));
 geo.setIndex(indices);geo.computeBoundingSphere();
 shapes.set(cacheKey,geo);
 return geo;
}

// One colour pass per visible rank/detail pair. Owner colours travel with
// the instance, so the same geometry serves both friendly and enemy bases.
const vertexShader=`
 attribute vec4 action;
 uniform float seconds,period;
 varying vec3 tint;
 varying vec2 flagUV;
 void main(){
  vec3 p=position;
  tint=color;
  flagUV=vec2(-1.);
  float code=action.x;
  if(code==1.)tint*=.79+.21*sin(seconds*6.283185/period);
  if(code>=2.&&code<=4.){
   float a=code==2.?seconds*.71:code==3.?seconds*4.6:.49*sin(seconds*.54);
   p.xz=action.yz+mat2(cos(a),-sin(a),sin(a),cos(a))*(p.xz-action.yz);
  }
  if(code==5.){
   flagUV=action.yz;
   float wave=action.y*7.4-seconds*7.6;
   p.z+=.081*action.y*sin(wave);
   p.y+=action.y*(.03*cos(wave)-.056);
   tint=instanceColor*(.89+.16*cos(wave));
  }
  if(code==6.)tint=instanceColor;
  gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
 }`;
const fragmentShader=`
 uniform sampler2D badge;
 varying vec3 tint;
 varying vec2 flagUV;
 void main(){
  vec3 rgb=tint;
  if(flagUV.x>=0.){
   float ink=texture2D(badge,flagUV).a;
   rgb=mix(rgb,vec3(1.),ink);
  }
  gl_FragColor=vec4(rgb,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`;
function emblem(path){
 const c=document.createElement('canvas');c.width=192;c.height=128;
 const ctx=c.getContext('2d');ctx.fillStyle='white';
 if(path){
  ctx.translate(20,-12);ctx.scale(3.17,3.17);ctx.fill(new Path2D(path),'evenodd');
 }else{
  for(const y of [19,57]){
   ctx.beginPath();ctx.moveTo(51,y+27);ctx.lineTo(96,y);ctx.lineTo(141,y+27);
   ctx.lineTo(141,y+47);ctx.lineTo(96,y+20);ctx.lineTo(51,y+47);ctx.fill();
  }
 }
 return new T.CanvasTexture(c);
}
export function fortresses(world){
 const batches=new Map(),paints=new Map(),matrix=new T.Matrix4(),color=new T.Color();
 const seconds={value:0};
 function material(path){
  if(!paints.has(path))paints.set(path,new T.ShaderMaterial({
   vertexColors:true,side:T.DoubleSide,vertexShader,fragmentShader,
   uniforms:{seconds,period:{value:C.beaconSeconds},badge:{value:emblem(path)}}
  }));
  return paints.get(path);
 }
 function create(key,rank,detail,path,capacity){
  const prev=batches.get(key);
  const m=new T.InstancedMesh(geometry(rank,detail),material(path),capacity);
  m.name='fortress-'+rank+'-'+detail;m.count=0;m.frustumCulled=false;
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  if(prev){
   m.instanceMatrix.array.set(prev.instanceMatrix.array);
   m.setColorAt(0,color);m.instanceColor.array.set(prev.instanceColor.array);m.count=prev.count;
   prev.removeFromParent();prev.dispose();
  }
  batches.set(key,m);world.add(m);
  return m;
 }
 function show(p,x,y,z,scale,detail,path='',shadow=false){
  const rank=C.stages.filter(l=>p.l>=l).length;
  const key=rank+'/'+detail+'/'+path;
  let m=batches.get(key)||create(key,rank,detail,path,C.fortBatch);
  if(m.count===m.instanceMatrix.count)m=create(key,rank,detail,path,m.count*2);
  m.castShadow=shadow;
  matrix.makeScale(scale,scale,scale).setPosition(x,y,z);
  m.setMatrixAt(m.count,matrix);
  color.setHex(p.mine?0x12dfcb:p.color||[0xdb6044,0xe3893b,0xcf4453][(p.tier||1)-1]||0xd45139);
  m.setColorAt(m.count++,color);
 }
 return {
  begin(t){seconds.value=t;for(const m of batches.values())m.count=0},
  show,
  end(){
   for(const m of batches.values()){
    m.visible=m.count>0;
    if(m.visible){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}
   }
  },
  dispose(){
   for(const m of batches.values()){m.removeFromParent();m.dispose()}
   for(const mat of paints.values()){mat.uniforms.badge.value.dispose();mat.dispose()}
   paints.clear();batches.clear();
  }
 };
}
