import {steady,wrap} from './steady.js';
import {frostVertex,frostFragment} from './winter.js';
import {THREE as T} from './core.js';
import {modelKit} from './model-kit.js';
import {CONFIG as C} from './map-config.js';
import {tr,lang} from './i18n.js';
const {sin,cos,PI}=Math, tau=2*PI;
const ink=0x26272d,frame=0x434650,gray=0x86858a,silver=0xc9c7c1,stone=0xc6ad93,
 ivory=0xffeed1,gold=0xffb721,light=0xfff2a6,orange=0xec5818,rust=0xaf4924,copper=0xb06a3a,
 olive=0x616136,wood=0xb87a43,navy=0x4c5a70,red=0xde3820;
const signColor={energy:0xffbd0a,fuel:orange,food:orange,steel:0x254880,tokens:0x523216};
export const siteTypes=Object.keys(signColor);
const stacks={food:[[.04,2.86,-1.28],[.47,2.86,-1.28]],steel:[[-1.86,3.84,-1.61],[-1.16,3.84,-1.61]]};
const shapes=new Map(),steamColor=new T.Color(0xfff7e8),smokeColor=new T.Color(0xc9c6ce);
function build(type,detail){
 const k=modelKit(detail),{fine,mid,box:B,cyl:Y,rod:R,face:F,shell,local}=k;
 const fx=(id=0,a=0,b=0,c=0)=>k.fx=[id,a,b,c],both=[-1,1],n=fine?16:mid?10:7;
 const energy=type==='energy',fuel=type==='fuel',bank=type==='tokens',food=type==='food',steel=type==='steel';
 function panel(x,y,z,w,h,flag=false){
  const count=flag?(mid?12:4):1;
  for(let i=0;i<count;i++){
   const a=k.pos.length/3;
   for(const [j,v] of [[i,0],[i+1,0],[i+1,1],[i,1]]){
    const u=j/count;
    k.pos.push(x+w*u,y+h*v,z+(flag?.16*u:0));
    k.colors.push(1,1,1);k.motion.push(flag?5:6,u,v,0);
   }
   k.indices.push(a,a+1,a+2,a,a+2,a+3);
  }
 }
 function rail(x,y,z,w,c=gold,h=.29){
  B(c,x,y+h,z,w,.036,.036);
  if(fine)B(c,x,y+h*.5,z,w,.024,.024);
  for(const s of [-1,0,1])B(c,x+w*.48*s,y+h/2,z,.036,h,.036);
 }
 function hoop(x,y,z,r){
  if(!mid)return;
  for(let i=0;i<n;i++){
   const p=j=>[x+r*sin(j*tau/n),y+.24,z+r*cos(j*tau/n)];
   R(gold,p(i),p(i+1),.016,4);
   if(i%2===0)R(gold,p(i),[p(i)[0],y,p(i)[2]],.015,4);
  }
 }
 function ladder(x,y,z,h){
  if(!mid)return;
  for(const s of both)B(gold,x+s*.117,y+h/2,z,.03,h,.03);
  for(let i=.06;i<h;i+=.145)B(gold,x,y+i,z,.23,.025,.027);
 }
 function vent(x,y,z,w=.34){
  B(gray,x,y,z,w,.23,.31,.02);
  for(let i=-1;i<=1;i++)B(ink,x,y+i*.052,z+.158,w*.8,.028,.012);
 }
 function pipe(points,r=.07,c=gray){
  for(let i=1;i<points.length;i++)R(c,points[i-1],points[i],r,mid?8:5);
 }
 function lamp(x,y,z,w=.16){
  B(frame,x,y,z,w+.07,.13,.09);B(gold,x,y,z+.048,w+.02,.089,.025);B(light,x,y,z+.064,w,.058,.022);
 }
 function wheel(x,y,z,r,c,flat=false){
  const p=a=>[x+r*cos(a),y+(flat?0:r*sin(a)),z+(flat?r*sin(a):0)];
  for(let i=0;i<10;i++)R(c,p(i*tau/10),p((i+1)*tau/10),r*.13,4);
  for(let i=0;i<3;i++)R(c,p(i*PI/3),p(i*PI/3+PI),r*.09,4);
 }
 function drop(x,y,z,r){
  const P=(u,v)=>[x+u*r,y+v*r,z];
  F(ivory,[P(0,1.34),P(.62,.06),P(.56,-.49),P(.29,-.74),P(0,-.8),P(-.4,-.69),P(-.65,-.22),P(-.57,.17)]);
 }
 const edge=bank?0xe7a32f:gold;
 B(steel?frame:0x826d5c,0,-.44,0,4.66,1.2,4.66,fuel?.63:.14);
 B(fuel?gold:bank?ivory:gray,0,.169,0,4.65,.08,4.65,fuel?.63:.14);
 B(energy?0x989599:steel?0x76737a:bank?0xe2c8a8:0xb4a496,0,.211,0,4.59,.052,4.59,fuel?.61:.12);
 if(fine)for(let i=-2;i<=2;i++)for(const a of [0,PI/2]){
  local(0,0,a);B(steel?0x615e62:0x998574,i*.82,.238,0,.012,.004,4.18);
 }
 for(let i=0;i<4;i++){
  local(0,0,i*PI/2);
  const e=fuel?1.65:2.13;
  for(const s of both){
   const end=i?0:.64;
   for(const y of mid?[.38,.54]:[.45])B(bank?edge:frame,s*(end+e)/2,y,2.21,e-end,.048,.049);
   for(const j of mid?[end,(end+e)/2,e]:[e]){
    if(!j&&s<0)continue;
    B(food||energy?stone:frame,j*s,.441,2.21,.119,.446,.12,.018);
    if(mid&&!food)B(edge,j*s,.645,2.21,.128,.084,.13,.016);
    if(j===e&&mid)B(light,j*s,.692,2.21,.091,.027,.095);
   }
   if(fuel&&s===1)for(const y of [.38,.54])R(frame,[e,y,2.21],[2.21,y,e],.026);
  }
 }
 local(0,0);
 const flagZ=steel?-.358:-1.69,flagX=energy?-.42:food?-1.98:steel?1.944:1.64,flagY=energy?2.074:steel?3.07:food?2.43:bank?3.46:2.94;
 Y(frame,flagX,(flagY+.23)/2,flagZ,.036,flagY-.23);
 Y(gold,flagX,flagY,flagZ,.072,.11);
 panel(flagX+.03,flagY-.69,flagZ,.946,.63,true);
 if(energy){
  const white=0xfff9ed,blue=0x2ee6d0;
  function bolt(x,y,z,r){
   const p=(a,b)=>[x+a*r,y+b*r,z];
   F(gold,[p(-.12,1),p(.63,1),p(.1,.16),p(-.56,.16)]);
   F(gold,[p(-.56,.17),p(.62,.17),p(.1,-.16),p(-.73,-.16)]);
   F(gold,[p(-.02,0),p(.61,.16),p(-.43,-1)]);
  }
  for(const s of both){
   B(gold,s*1.98,.245,0,.043,.01,3.9);
   for(const z of [-1.94,1.94,.04])B(gold,s*1.36,.245,z,1.29,.009,.039);
   B(ink,s*.64,.45,2.28,.121,.42,.024);
   for(let i=0;i<3;i++)R(gold,[s*.64-.054,.31+i*.128,2.30],[s*.64+.054,.398+i*.128,2.30],.031,4);
  }
  for(let i=-2;i<=2;i++)B(gold,i*.185,.25,2.04,.093,.014,.29);
  for(const [x,y,r,id] of [[-1.16,3.62,1.15,13],[1.13,2.96,.91,14]]){
   const z=-1.19;
   Y(frame,x,.365,z,.51,.25,.54);Y(gray,x,.51,z,.442,.066,.51);
   Y(white,x,(y+.53)/2,z,.115,y-.53,.311);Y(gold,x,.939,z,.292,.147,.303);
   B(frame,x,.697,z+.284,.183,.315,.064,.025);B(gold,x+.036,.72,z+.32,.021,.095,.014);
   B(white,x,y,z,.42,.39,.83,.118);B(gold,x,y-.17,z,.405,.07,.779,.08);
   if(mid)for(const s of both)for(let i=-1;i<=1;i++)B(frame,x+s*.211,y+.059*i,z-.076,.018,.032,.346);
   R(gray,[x,y,z+.36],[x,y,z+.583],.16,10);
   R(white,[x,y,z+.58],[x,y,z+.64],.125,10);
   fx(id,x,y);
   for(let i=0;i<3;i++){
    const a=i*tau/3;
    const pt=(u,v,d)=>[x+r*(u*cos(a)-v*sin(a)),y+r*(u*sin(a)+v*cos(a)),z+.502+d];
    for(const [u,v,w,t,c] of [[.08,.32,.04,.094,white],[.32,.83,.094,.053,white],[.83,1,.053,.04,gold]]){
     F(c,[pt(u,-w,0),pt(v,-t,0),pt(v,t,0),pt(u,w,0)]);
     if(mid)for(const s of both)F(c,[pt(u,w*s,0),pt(v,t*s,0),pt(v,t*s,-.047),pt(u,w*s,-.047)],.72);
    }
   }
   fx();
   if(mid)for(const d of fine?[0,.085]:[0])pipe([[x,.28,z],[x*.56+d,.28,-.45],[x*.56+d,.28,.41],[x*.23,.28,.41]],.035,ink);
  }
  B(gray,0,.32,.68,1.48,.148,1.24,.075);
  B(frame,0,.778,.686,1.12,.756,.779,.054);
  for(const s of both){
   if(mid)for(let i=0;i<4;i++)B(gray,s*(.23+i*.085),.766,1.076,.04,.634,.111);
   if(fine)for(let i=0;i<6;i++)B(gray,s*.565,.761,.42+i*.103,.142,.624,.049);
   if(mid)rail(s*.49,.38,1.26,.44);
  }
  bolt(0,.771,1.082,.213);
  for(const x of [-.361,0,.361]){
   Y(ink,x,1.18,.676,.138,.103);Y(ivory,x,1.37,.676,.069,.333);
   if(mid)for(let i=0;i<5;i++)Y(white,x,1.254+i*.056,.676,.099,.032,.108);
   Y(frame,x,1.55,.676,.037,.133);
  }
  pipe([[-.36,1.54,.676],[-.36,1.62,.676],[.36,1.62,.676],[.36,1.54,.676]],.025,gold);
  B(white,-1.43,.642,1.047,.912,.805,1.248,.135);
  B(frame,-1.43,.361,1.047,.946,.239,1.26,.133);
  B(gold,-1.43,1.046,1.047,1,.083,1.34,.114);
  B(silver,-1.43,1.128,1.047,1,.108,1.34,.116);
  B(gold,-1.24,.594,1.683,.29,.51,.035);B(0x338da1,-1.24,.899,1.683,.296,.147,.034);
  B(0x338da1,-.968,.827,1,.023,.244,.714);bolt(-1.638,.72,1.682,.169);
  if(mid)for(let i=-2;i<=2;i++)B(frame,-1.43,1.188,1+i*.054,.327,.024,.035);
  for(const z of [.438,1.417]){
   B(frame,1.424,.586,z,.969,.674,.715,.076);
   for(const s of both)B(white,1.424+s*.413,.597,z,.14,.677,.732,.031);
   B(blue,1.269,.749,z+.363,.283,.047,.013);bolt(1.607,.596,z+.363,.168);
   if(fine)pipe([[1.408,.28,z],[.824,.28,z],[.824,.28,.651],[.514,.28,.651]],.038,ink);
  }
 }
 if(fuel){
  B(ink,0,.245,1.935,1.22,.014,.37);
  for(let i=0;i<7;i++){
   const x=-.6+i*.159;
   F(gold,[[x,.256,2.1],[x+.085,.256,2.1],[x+.24,.256,1.77],[x+.155,.256,1.77]]);
  }
  for(const x of [-.56,.56]){
   Y(gold,x,.428,2.19,.054,.38);
   for(const y of [.34,.5])Y(ink,x,y,2.19,.056,.078);
  }
  for(const x of [-1.14,.37]){
   const h=x<0?2.913:2.62,z=-1.35,r=x<0?.674:.588;
   Y(gray,x,.32,z,r+.07,.16,r+.12,n);
   Y(ink,x,(h+.36)/2,z,r,h-.36,r,n);
   Y(orange,x,h*.64,z,r+.012,.246,r+.012,n);
   drop(x+.079,h-.313,z+r+.009,.153);
   Y(frame,x,h,z,r+.025,.134,r+.025,n);
   Y(gray,x,h+.12,z,.182,.134,.213);
   hoop(x,h+.05,z,r-.03);ladder(x-.27,.37,z+r+.015,h-.11);
  }
  pipe([[-1.14,1.12,-1.35],[.37,1.12,-1.35],[1.11,1.12,-1.35],[1.29,.96,-1.35],[1.29,.35,-1.35],[1.7,.35,.26]],.108);
  for(const x of [-.416,-.302,1.068])R(orange,[x,1.12,-1.35],[x+.065,1.12,-1.35],.14,8);
  for(const z of [-.19,.47]){
   for(const s of both){
    const x=.1+s*.58;
    B(frame,x,.33,z,.31,.19,.32);B(gold,x,.43,z,.28,.05,.28);
    R(ink,[x,.44,z],[.1,2.35,z],.12,5);
    if(mid)R(frame,[x,.52,z],[.1-s*.295,1.36,z],.047);
   }
   B(frame,.1,1.31,z,.65,.085,.12);
  }
  B(ink,.1,2.27,.14,.42,.23,1.01,.06);
  fx(2);
  B(orange,.045,2.35,.14,2.81,.28,.33,.036);
  B(rust,.045,2.349,.311,2.53,.159,.018);
  const arc=(r,t,z)=>[.1+r*cos(t),2.35+r*sin(t),z];
  for(let i=0;i<8;i++){
   const a=-.44+i*.11,b=a+.11;
   for(const z of [-.094,.374])F(orange,[arc(1.24,a,z),arc(1.6,a,z),arc(1.6,b,z),arc(1.24,b,z)],1-(i-4)*.07);
   F(rust,[arc(1.6,a,-.094),arc(1.6,b,-.094),arc(1.6,b,.374),arc(1.6,a,.374)]);
   if(mid&&i%2===0)R(orange,arc(1.24,a,.39),arc(1.6,a,.39),.032);
  }
  for(const y of [2.24,2.46])R(silver,[1.37,y,.381],[1.37,y,.422],.037);
  fx();R(frame,[.1,2.35,-.31],[.1,2.35,.662],.16,10);R(orange,[.1,2.35,.66],[.1,2.35,.706],.112,10);
  fx(1);R(orange,[-1.18,.97,-.06],[-1.18,.97,.35],.566,n);
  R(frame,[-1.18,.97,.351],[-1.18,.97,.412],.529,n);
  R(orange,[-.84,.97,.412],[-.84,.97,.545],.131,8);
  fx(3);B(silver,0,.69,.483,.104,1.38,.08);fx();
  fx(4);Y(silver,1.7,1.57,.14,.046,1.56);fx();
  for(const [y,r,h] of [[.46,.16,.43],[.68,.2,.078],[.83,.105,.293],[1,.137,.087],[1.111,.074,.29]])Y(h>.12?frame:orange,1.7,y,.14,r,h);
  B(frame,-1.43,.405,.33,1.14,.318,1.05,.056);
  B(orange,-1.69,.734,.47,.45,.38,.611,.04);vent(-1.69,.714,.677);
  rail(-1.45,.57,.91,1.13);rail(1.69,.25,.56,.724);
  if(mid){
   pipe([[1.7,.42,.14],[1.7,.42,.92],[1.53,.42,1.07],[-.759,.42,1.07],[-.84,.35,.99]]);
   for(const x of [-.57,.87]){
    Y(frame,x,.471,1.07,.067,.43);wheel(x,.706,1.07,.116,red,true);
    for(const u of [-.104,.104])R(orange,[x+u,.42,1.07],[x+u+.045,.42,1.07],.104,8);
   }
   B(gray,.097,.476,1.07,.44,.431,.344,.026);lamp(.097,.52,1.25);
  }
  B(stone,-1.44,.624,1.518,.704,.765,.66,.036);
  if(fine)for(let i=0;i<9;i++)B(wood,-1.748+i*.077,.616,1.855,.012,.694,.012);
  B(ink,-1.44,.715,1.87,.42,.238,.032);B(ivory,-1.44,1.043,1.52,.794,.103,.764);
  B(orange,-.927,.95,1.51,.303,.082,.654);lamp(-1.049,.782,1.81,.06);
  for(let i=0;i<3;i++)B(gray,-.993+i*.085,.384-i*.041,1.596,.12,.25-i*.07,.36);
  B(wood,-.32,.288,1.56,.977,.099,.311);
  for(const x of [-.64,-.32,0]){
   Y(orange,x,.55,1.56,.137,.434,.137,n);Y(ink,x,.55,1.56,.14,.197,.14,n);
   if(mid)drop(x,.558,1.703,.058);
  }
 }
 if(food){
  const arch=(r,z)=>Array.from({length:n+1},(_,i)=>[-.255+r*cos(PI*i/n),1.257+r*sin(PI*i/n),z]);
  B(stone,-.255,.758,-.226,1.947,1.052,2.826);
  B(rust,-.255,.398,-.226,1.958,.317,2.845);
  shell(0xe4c69e,[arch(.977,-1.644),arch(.977,1.19)]);
  for(let i=0;i<4;i++){
   const z=1.219-i*.936;
   shell(olive,[arch(1.023,z-.073),arch(1.023,z)],false);
   if(!i)for(let j=0;j<n;j++)F(olive,[arch(.937,z)[j],arch(1.023,z)[j],arch(1.023,z)[j+1],arch(.937,z)[j+1]]);
  }
  for(const s of both){
   B(olive,-.255+s*.981,.76,1.19,.094,1.05,.081);
   B(frame,-.255+s*.158,.714,1.235,.319,.814,.09);
   B(0xffb84a,-.255+s*.157,.754,1.29,.256,.633,.028);
   B(frame,-.255+s*.068,.689,1.319,.03,.17,.024);
   lamp(-.255+s*.39,.913,1.232,.081);
   for(let j=0;j<2;j++){
    const x=-.255+s*(.586+j*.202);
    B(ink,x,.861,1.215,.215,.451,.06);B(0xffb84a,x,.864,1.253,.177,.378,.026);
   }
   for(let j=0;j<5;j++)B(gold,-.255+s*.988,.824,.7-j*.401,.036,.426,.305);
  }
  B(olive,-.255,1.149,1.325,.88,.095,.441,.022);
  B(wood,-.255,1.498,1.249,1.658,.431,.127,.043);
  B(0x8f411f,-.255,1.498,1.316,1.603,.383,.036);
  panel(-1.026,1.343,1.342,1.542,.31);
  for(let i=0;i<3;i++){
   B(gray,-.255,.365-i*.05,1.37+i*.109,1.044,.118,.134);
   for(const s of both)B(gold,-.255+s*.365,.426-i*.05,1.37+i*.109,.055,.009,.134);
   if(mid)vent(-.255,2.301,.853-i*.681);
  }
  B(gray,.223,2.156,-1.28,.911,.366,.46,.047);
  for(const [x,y,z] of stacks.food){
   Y(gray,x,2.573,z,.124,.564,.144,n);
   Y(orange,x,2.734,z,.133,.06);Y(frame,x,y-.048,z,.15,.105);Y(ink,x,y+.005,z,.104,.016);
  }
  for(const z of [-1.11,1.479]){
   B(wood,-2.066,.851,z,.071,1.279,.071);B(stone,-2.066,.372,z,.151,.244,.151);
   R(wood,[-2.1,1.499,z],[-1.038,1.871,z],.045);
   Y(ink,-1.616,1.462,z,.02,.378);Y(wood,-1.616,1.291,z,.067,.082,.152);Y(light,-1.616,1.23,z,.09,.057);
   if(fine)for(const x of [-2.06,-1.09])Y(rust,x,x<-2?1.545:1.868,z,.059,.099);
  }
  const cloth=(x,z)=>[x,1.515+(x+2.139)*.356-.096*sin((z+1.19)*PI/2.77),z];
  for(const [a,b,c] of [[-2.18,-1.402,stone],[-1.402,-1.294,rust],[-1.294,-.985,stone]])
   for(let i=0;i<6;i++){
    const z=-1.19+i*.46;
    F(c,[cloth(a,z),cloth(b,z),cloth(b,z+.46),cloth(a,z+.46)],1.24,.95);
   }
  for(const z of [-.705,.153,1.047])for(const s of [-1,0,1]){
   const h=s?.47:.679,Z=z+s*.292;
   B(wood,-1.666,h,Z,.731,.066,s?.122:.337,.013);
   if(mid)for(const u of both)B(frame,-1.666+u*.29,(h+.23)/2,Z,.041,h-.23,.062);
  }
  for(const [x,y,z,w,d] of [[1.387,1.513,-.923,1.234,1.622],[1.719,1.005,1.087,.677,.791]]){
   B(olive,x,(y+.238)/2,z,w,y-.238,d,.037);
   B(gray,x,y,z,w+.09,.115,d+.08,.021);
   const front=z+d/2;
   if(fine)for(let i=-.45;i<.5;i+=.083)B(0x494a2d,x+i*w,(y+.238)/2,front,.014,y-.238,.02);
   B(frame,x,.248+(y-.488)/2,front+.026,w*.54,y-.488,.068);
   lamp(x,y-.17,front+.065);
  }
  function snow(x,y,z,r){
   for(let i=0;i<3;i++)R(olive,[x-r*cos(PI*i/3),y-r*sin(PI*i/3),z],[x+r*cos(PI*i/3),y+r*sin(PI*i/3),z],.01,4);
  }
  B(ivory,1.387,.751,-.039,.563,.968,.066);snow(1.387,.808,.006,.154);
  for(const x of [1.048,1.726])B(gold,x,.247,.383,.046,.012,.769);
  B(gray,1.438,1.722,-.967,.705,.344,.626,.05);
  Y(ink,1.438,1.899,-.967,.239,.027,.239,n);
  fx(7);for(let i=0;i<3;i++){local(1.438,-.967,PI*i/3);B(silver,0,1.924,0,.434,.025,.061)}local(0,0);fx();
  pipe([[.9,1.56,-1],[.9,1.733,-1],[1.151,1.733,-1]],.05);
  if(mid)for(const x of [.91,1.257]){
   B(silver,x,.475,.371,.329,.459,.388,.021);snow(x,.472,.572,.086);
   B(olive,x,.463,1.19,.28,.442,.321,.02);
   Y(olive,x,.51,.828,.153,.477);
   for(const u of both)R(ivory,[x+.067*u,.414,.981],[x-.067*u,.583,.981],.01,4);
  }
  B(wood,1.057,.283,1.217,.808,.081,.52);
  for(const x of [.683,1.951])B(gold,x,.249,1.392,.032,.017,.72);
  B(gold,1.318,.249,1.749,1.29,.018,.034);
  if(mid)for(let i=0;i<3;i++)B(wood,1.48+.21*(i%2),.363+.242*Math.floor(i/2),1.604,.204,.238,.207,.016);
  if(mid)for(const x of [1.14,1.339]){
   Y(stone,x,.373,1.608,.079,.27,.11);Y(wood,x,.501,1.608,.041,.032);Y(stone,x,.542,1.608,.063,.061,.034);
  }
 }
 if(steel){
  B(silver,-.926,.958,-.183,2.172,1.429,2.323);
  for(let i=0;i<3;i++){
   const x=-2.046+i*.744;
   const row=z=>[[x,1.665,z],[x+.558,2.089,z],[x+.75,1.665,z]];
   F(silver,row(1.008));
   for(const [a,b] of [[0,1],[1,2]])F(navy,[row(1.056)[a],row(1.056)[b],row(-1.409)[b],row(-1.409)[a]],a?.68:1.3);
   for(let j=0;j<(mid?8:1);j++)B(0xffb84a,x+.68,1.859,mid?.851-j*.283:-.145,.059,.167,mid?.231:2.212);
   B(frame,x,.949,1.023,.111,1.436,.137);
  }
  if(mid)for(let j=0;j<22;j++)B(gray,-1.969+.097*j,1.478,.995,.022,.373,.046);
  B(frame,.16,.949,1.023,.112,1.436,.137);B(frame,-.91,1.278,1.045,2.28,.108,.156);
  for(const s of both){
   R(frame,[-.922+s*.679,1.233,1.116],[-.922+s*1.044,.824,1.116],.06);
   rail(-.932+s*.579,.341,1.517,.56);
   B(gold,1.106+s*.62,.251,.507,.034,.015,2.261);
  }
  B(frame,-.929,1.618,1.061,1.095,.452,.111,.077);
  panel(-1.431,1.425,1.124,1,.382);
  B(ink,-.927,.754,1.064,1.575,.994,.076);
  fx(8);
  for(let i=0;i<5;i++)B([0x7c2116,0xc33c0e,0xf25a03,0xff9106,0xffdf34][i],-.927,.703,1.115+i*.019,1.448-i*.224,.894-.156*i,.028);
  fx();
  for(const s of both)R(frame,[-.927+s*.175,.705,1.149],[-.927+s*.175,.372,1.777],.074);
  fx(9);F(0xffbf0a,[[-1.093,.718,1.148],[-.761,.718,1.148],[-.761,.389,1.8],[-1.093,.389,1.8]]);fx();
  B(frame,-.927,.319,1.885,1.724,.138,.462);
  const ingot=(x,y,z)=>B(0xe4e5ed,x,y,z,.262,.139,.426,.012,1.224);
  for(let i=-1;i<=1;i++)ingot(-.927+i*.422,.457,1.899);
  for(const [x,y,z] of stacks.steel){
   Y(frame,x,1.129,z,.325,1.818,.417);
   Y(gray,x,2.733,z,.153,2.14,.28,n);
   for(let j=0;j<2;j++)Y(rust,x,3.15+j*.371,z,.206-j*.021,.203,.218-j*.021,n);
   Y(ink,x,y-.073,z,.211,.155,.211,n);
  }
  const X=.629,Z=-1.198;
  Y(ink,X,1.251,Z,.402,2.01,.829,n);
  for(const [y,r] of [[.526,.782],[1.358,.628],[2.234,.512],[2.674,.422]])Y(copper,X,y,Z,r,.126,r+.029,n);
  for(let i=0;i<n;i++){
   const a=i*tau/n;local(X,Z,a);
   B(orange,0,.826,.718,.085,.335,.034);
   if(mid)B(0xd8834a,0,1.361,.641,.071,.085,.078);
  }
  local(0,0);Y(frame,X,2.012,Z,.714,.118,.714,n);hoop(X,2.062,Z,.695);ladder(.839,.648,-.454,1.68);
  Y(frame,X,2.38,Z,.364,.617,.388,n);
  const duct=[[X,2.677,Z],[X,3.116,Z],[.913,3.448,Z],[1.296,3.448,Z],[1.853,2.85,Z],[1.853,.36,Z]];
  pipe(duct,.227,frame);
  if(mid)for(const [j,a] of [[1,.29],[2,.54],[3,.48],[4,.31]]){
   const p=u=>duct[j].map((v,i)=>v+(duct[j+1][i]-v)*u);
   R(copper,p(a),p(a+(j===4?.06:.159)),.245,8);
  }
  if(mid)for(let i=0;i<3;i++)for(const s of both)R(frame,[1.42+s*.359,.57+i*.64,-1.42],[1.42-s*.359,1.21+i*.64,-1.42],.042);
  pipe([[X,.785,-.59],[1.58,.785,-.59],[1.722,.626,-.59],[1.722,.274,-.59]]);
  if(mid)for(const x of [-2.134,-1.9]){
   pipe([[x,.253,1.223],[x,.941,1.223],[x,1.063,1.1],[x,.991,.572]]);
   if(mid)wheel(x,.632,1.321,.086,gold);
  }
  vent(-1.826,1.382,1.148);
  for(const x of [.43,1.978]){
   for(const s of both){
    B(gray,x,.326,.575+s*.409,.219,.18,.198);
    R(gold,[x,.403,.575+s*.409],[x,1.773,.575],.085,4);
   }
   B(gold,x,1.734,.575,.211,.231,.259);
  }
  B(gold,1.207,1.743,.575,1.724,.157,.163);
  fx(10);B(frame,.813,1.646,.575,.367,.178,.272,.029);B(gold,.813,1.56,.731,.205,.114,.083);
  fx(11);B(ink,.813,1.306,.575,.036,.552,.035);
  fx(12);B(ink,.813,1.033,.575,.031,.148,.035);pipe([[.813,1.024,.575],[.891,.94,.575],[.833,.821,.575],[.759,.878,.575]],.026,ink);
  ingot(.813,.735,.575);fx();
  for(let i=0;i<3;i++)for(let j=0;j<3-i;j++)ingot(.813+(j+i*.5-1)*.33,.318+i*.143,.575);
  for(let i=0;i<3;i++){
   const y=.326+i*.173;
   for(const s of both)B(gray,1.652,y+s*.061,.586,.384,.031,.784);
   B(frame,1.652,y,.586,.061,.11,.784);
  }
  B(frame,1.636,.413,1.639,.778,.341,.764,.038);
  if(mid)for(let i=0;i<10;i++)Y(ink,1.41+(i%3)*.215,.599+.04*sin(i),1.41+.134*(i%5),.059,.173,.17,5);
  for(const s of both){
   local(s*.62,2.208,s*.49);B(frame,-s*.233,.45,0,.478,.414,.052);
   for(let i=0;i<3;i++)R(gold,[-s*(.04+i*.136),.299,.039],[-s*(.166+i*.136),.59,.039],.033,4);
  }
  local(0,0);
 }
 if(bank){
  const token=(x,y,z,r)=>{
   R(0xc17a1e,[x,y,z-.08],[x,y,z],r,8);R(gold,[x,y,z],[x,y,z+.03],r*.88,8);
   for(let i=0;i<10;i++){
    const p=j=>[x+r*(j%2?.344:.697)*sin(j*PI/5),y+r*(j%2?.344:.697)*cos(j*PI/5),z+.038];
    F(ivory,[[x,y,z+.038],p(i),p(i+1)]);
   }
  };
  for(let i=0;i<3;i++){
   const w=4.077-i*1.185,y=1.67+i*.48,z=.935+i*.101;
   B(stone,-.124,y/2+.119,-.29,w,y-.238,2*(z+.29),.134);
   B(gold,-.124,y,z-1.25,w+.062,.127,2.547,.139);
   B(frame,-.124,y+.108,z-1.25,w-.07,.135,2.466,.142);
   for(const s of both)B(ivory,-.124+s*(w*.5-.107),y+.176,z-1.246,.139,.127,2.572,.036);
  }
  B(ink,-.126,2.94,-.458,1.127,.713,1.568,.157);
  for(const s of [-1,0,1]){
   B(s?gold:stone,-.126+s*.227,3.314-.159*Math.abs(s),-.477,.211,.425,1.504,.052);
   token(-.126+s*.521,2.91-.209*Math.abs(s),1.221,s?.304:.43);
  }
  for(const s of both){
   const x=-.124+s*1.154;
   B(ivory,x,1.264,1.086,.384,2.075,.528,.06,1.075);
   B(ink,x,1.38,1.36,.154,1.575,.046);
   for(const j of both)B(gold,x+j*.042,1.38,1.395,.025,1.492,.033);
   B(gold,x,1.144,1.431,.13,.514,.118);B(light,x,1.144,1.492,.095,.409,.034);
   B(gold,x,2.338,1.069,.428,.108,.61,.031);
   B(frame,x,.472,1.692,.359,.565,.391,.049);
   B(gold,x,.888,1.692,.272,.408,.275,.021);B(light,x,.901,1.692,.283,.272,.286);
  }
  B(gold,-.124,1.232,1.23,1.986,1.875,.274,.179);
  B(ink,-.124,1.203,1.375,1.749,1.653,.094,.136);
  for(const [i,c] of [gold,gray,frame,ink,gold].entries())R(c,[-.124,1.139,1.411+i*.036],[-.124,1.139,1.456+i*.036],[.714,.658,.533,.413,.087][i],n);
  if(mid){
   wheel(-.124,1.139,1.673,.283,gold);
   for(let i=0;i<8;i++){
    const x=-.124+.592*sin(i*PI/4),y=1.139+.592*cos(i*PI/4);
    R(gold,[x,y,1.496],[x,y,1.576],.039);
   }
   for(const y of [.868,1.372])Y(gray,-.794,y,1.564,.064,.22);
  }
  B(gold,-.124,2.127,1.427,1.807,.535,.208,.118);
  B(ink,-.124,2.127,1.54,1.713,.449,.059,.092);
  panel(-.851,1.932,1.58,1.454,.39);
  for(let i=0;i<5;i++)B(stone,-.124,.437-i*.04,1.59+i*.124,1.495,.106,.137);
  B(frame,1.674,.871,1.023,.63,1.215,.166);
  for(let i=0;i<6;i++)B(gray,1.674,.619+i*.087,1.118,.53,.035,.034);
  token(1.674,1.352,1.172,.153);
  if(mid)for(let i=0;i<2;i++){
   const z=1.363+i*.463;
   B(ink,1.61,.435,z,.571,.374,.374,.024);B(gold,1.61,.504,z+.192,.204,.081,.04);
   for(let j=-1;j<=1;j++)token(1.61+j*.163,.647,z,.106);
  }
  if(mid)for(const x of [-1.798,-.876,.625,2.039]){
   const z=Math.abs(x)<1?1.911:1.571,y=Math.abs(x)<1?.414:.244;
   for(const s of both)B(ink,x+s*.049,y+.109,z,.078,.208,.106);
   B(olive,x,y+.271,z,.208,.206,.137,.024);
   Y(wood,x,y+.418,z,.083,.119);Y(olive,x,y+.499,z,.072,.111,.12);
   R(ink,[x-.108,y+.344,z+.084],[x+.19,y+.173,z+.084],.029);
  }
 }
 return k.finish();
}
// Solve the crank–pitman–beam triangle at the current crank pin.
export function drive(t){
 const a=t*1.87,x=-1.18+.34*cos(a),y=.97+.34*sin(a),d=Math.hypot(x-.1,y-2.35);
 const b=Math.atan2(y-2.35,x-.1)-Math.acos((d*d+1.28**2-1.38**2)/(2*d*1.28))+PI;
 const dx=.1-1.28*cos(b)-x,dy=2.35-1.28*sin(b)-y;
 return [a%(2*PI),b,Math.atan2(-dx,dy),1.6*b];
}
const vertexShader=steady(frostVertex(`
 attribute vec4 action;
 uniform float seconds;
 uniform vec4 motion;
 varying vec3 tint;
 varying vec3 uvCode;
 mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 void main(){
  vec3 p=position;
  float id=action.x;
  tint=color;
  uvCode=vec3(action.yz,id);
  vec2 hub=vec2(-1.18,.97),pivot=vec2(.1,2.35);
  if(id==1.)p.xy=hub+turn(motion.x)*(p.xy-hub);
  if(id==2.)p.xy=pivot+turn(motion.y)*(p.xy-pivot);
  if(id==3.)p.xy=hub+turn(motion.x)*vec2(.34,0.)+turn(motion.z)*p.xy;
  if(id==4.)p.y+=motion.w;
  if(id==5.){
   float a=action.y*7.4-seconds*7.6;
   p.z+=.098*action.y*sin(a);
   p.y+=action.y*(.035*cos(a)-.059);
   tint=vec3(.94+.12*cos(a));
  }
  if(id==7.)p.xz=vec2(1.438,-.967)+turn(seconds*5.)*(p.xz-vec2(1.438,-.967));
  if(id==8.)tint*=1.+.095*sin(seconds*4.);
  if(id==9.)uvCode.x=p.z;
  if(id==13.||id==14.)p.xy=action.yz+turn(seconds*(id==13.?1.37:1.81))*(p.xy-action.yz);
  if(id>=10.&&id<13.){
   float f=1.-abs(mod(seconds*.25,2.)-1.);
   p.x+=.839*smoothstep(.22,.78,f);
   float lift=.45*(smoothstep(.0,.22,f)-smoothstep(.78,1.,f));
   if(id==11.)p.y+=lift*clamp((1.582-p.y)/.552,0.,1.);
   if(id==12.)p.y+=lift;
  }
  gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
 }`));
const fragmentShader=steady(frostFragment(`
 varying vec3 tint;
 varying vec3 uvCode;
 uniform float seconds;
 uniform sampler2D atlas;
 void main(){
  vec3 c=tint;
  // Interpolated IDs can be off by one ULP at triangle edges.
  if(uvCode.z>4.5&&uvCode.z<6.5){
   vec4 decal=texture2D(atlas,vec2(uvCode.x,uvCode.y*.495+(uvCode.z<5.5?.503:.002)));
   if(decal.a<.4)discard;
   c*=decal.rgb;
  }
  if(abs(uvCode.z-9.)<.5)c=vec3(1.,.54+.29*sin(uvCode.x*24.-seconds*5.),.014);
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`,'!(uvCode.z>4.5&&uvCode.z<6.5)'));
function surface(type,name,photo,mine){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=384;
 const g=canvas.getContext('2d'),tex=new T.CanvasTexture(canvas);
 tex.colorSpace=T.SRGBColorSpace;
 // Do not sample neighbouring atlas cells at a distance.
 tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;
 g.textAlign='center';g.textBaseline='middle';
 function icon(x,y,r){
  g.save();g.translate(x,y);g.scale(r,r);g.fillStyle='white';g.strokeStyle='white';g.lineWidth=.105;g.lineCap='round';
  if(type==='energy'){
   const bolt=new Path2D('M-.13 -.91 L.62 -.91 L.13 -.18 L.59 -.18 L-.5 .99 L-.12 .17 L-.62 .17 Z');
   g.strokeStyle='#3c3330';g.stroke(bolt);g.fill(bolt);
  }else if(type==='food'){
   for(const x of [-.78,-.52,-.26])g.fillRect(x,-.88,.112,.637);
   g.fillRect(-.78,-.285,.632,.172);g.fillRect(-.532,-.143,.156,1.018);
   g.beginPath();g.ellipse(.524,-.414,.314,.49,0,0,tau);g.fill();g.fillRect(.454,-.08,.149,.956);
  }else if(type==='fuel')g.fill(new Path2D('M0 -1 Q.65 -.08 .65 .24 A.65 .65 0 1 1 -.65 .24 Q-.65 -.08 0 -1'));
  else if(type==='steel'){
   g.fill(new Path2D('M-1.38 .32 L-1 -.41 L.91 -.67 L1.4 .09 L-.48 .59Z'));
   g.fillStyle='#9cabbc';g.fill(new Path2D('M-.47 .48 L-.22 -.21 L.91 -.59 L1.25 .05Z'));
  }else{
   g.rotate(.33);g.stroke(new Path2D('M-.61 .85 V-.59 L-.31 -.89 H.31 L.61 -.59 V.85Z'));
   g.beginPath();for(let i=0;i<10;i++){const r=i%2?.21:.46;g.lineTo(r*sin(i*PI/5),.126-r*cos(i*PI/5))}g.fill();
  }
  g.restore();
 }
 g.fillStyle=name?(mine?'#009a8d':'#b93326'):'#'+signColor[type].toString(16).padStart(6,'0');
 g.fillRect(0,0,384,192);
 if(name){
  g.fillStyle='#fff';g.font='bold 145px sans-serif';g.fillText(Array.from(name)[0].toUpperCase(),192,103,181);
  if(/^https:\/\/(?:[a-z0-9-]+\.)*(?:t\.me|telegram\.org)\//i.test(photo)){
   const image=new Image();image.crossOrigin='anonymous';image.referrerPolicy='no-referrer';
   image.onload=()=>{g.drawImage(image,96,0,192,192);tex.needsUpdate=true};image.src=photo;
   tex.addEventListener('dispose',()=>image.onload=null);
  }
 }else{
  icon(192,96,79);
  if(type==='food'){g.save();g.globalCompositeOperation='destination-out';g.fill(new Path2D('M384 0 L312 96 L384 192Z'));g.restore()}
 }
 g.fillStyle=type==='food'?'#904321':'#282933';g.fillRect(0,192,384,192);
 if(type==='steel'||type==='energy')icon(192,288,94);
 else{
  if(type==='food')icon(46,288,47);
  g.fillStyle='#ffe3a5';g.font=type==='food'?'bold 119px sans-serif':'bold 123px sans-serif';
  g.fillText(tr(type==='food'?'СТОЛОВАЯ':'БАНК'),type==='food'?231:192,296,type==='food'?288:356);
 }
 return tex;
}
export function resourceSites(scene){
 const batches=new Map(),materials=new Map(),mat=new T.Matrix4(),time={value:0},motion={value:new T.Vector4()};
 let smoke=null,ticket=0;
 function plume(type,x,y,z,scale,detail){
  if(!stacks[type]||!detail)return;
  if(!smoke){
   smoke=new T.InstancedMesh(new T.IcosahedronGeometry(1),new T.MeshBasicMaterial({transparent:true,opacity:.54,depthWrite:false}),C.particles);
   smoke.count=0;smoke.name='site-smoke';smoke.frustumCulled=false;scene.add(smoke);
  }
  const N=detail===2?6:3;
  for(const [a,b,c] of stacks[type])for(let i=0;i<N&&smoke.count<C.particles;i++){
   const u=(time.value*.384+i/N+a+3)%1,r=scale*(.096+.178*sin(u*PI))*Math.min(1,(1-u)*5,u*9);
   mat.makeScale(r,r*.921,r).setPosition(x+scale*(a+.788*u*u),y+scale*(b+u*1.239),z+scale*(c+.045*sin(8*u)));
   smoke.setMatrixAt(smoke.count,mat);smoke.setColorAt(smoke.count++,type==='food'?steamColor:smokeColor);
  }
 }
 function show(p,x,y,z,scale,detail,me='',shadow=false){
  const {type}=p,name=p.occupied?me||'★':p.occupant||'',photo=p.occupied?globalThis.Telegram?.WebApp?.initDataUnsafe?.user?.photo_url||'':p.occupantPhoto||'';
  const paint=name?JSON.stringify([type,lang,name,photo,!!p.occupied]):type+lang,id=type+detail,key=paint+detail;
  let mesh=batches.get(key);
  if(!mesh||mesh.count===mesh.instanceMatrix.count){
   if(!shapes.has(id))shapes.set(id,build(type,detail));
   if(!materials.has(paint))materials.set(paint,new T.ShaderMaterial({uniforms:{seconds:time,motion,atlas:{value:surface(type,name,photo,p.occupied)}},vertexShader,fragmentShader,vertexColors:true,side:T.DoubleSide,extensions:{derivatives:true}}));
   const prev=mesh;
   mesh=new T.InstancedMesh(shapes.get(id),materials.get(paint),prev?prev.count*2:8);
   mesh.name='site-'+id;mesh.frustumCulled=false;mesh.count=0;
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
   if(prev){
    mesh.instanceMatrix.array.set(prev.instanceMatrix.array);mesh.count=prev.count;
    prev.removeFromParent();prev.dispose();
   }
   mesh.userData.paint=paint;batches.set(key,mesh);scene.add(mesh);
  }
  mesh.castShadow=shadow;
  mesh.setMatrixAt(mesh.count++,mat.makeScale(scale,scale,scale).setPosition(x,y,z));
  plume(type,x,y,z,scale,detail);
 }
 function drop(m){m.removeFromParent();m.dispose()}
 function clean(m){m.uniforms.atlas.value.dispose();m.dispose()}
 return {
  show,
  form(type,detail){const id=type+detail;if(!shapes.has(id))shapes.set(id,build(type,detail));return shapes.get(id)},
  prepare(detail){
   const tasks=[];
   for(let d=1;d<=detail;d++)for(const type of siteTypes)if(!shapes.has(type+d))tasks.push([type,d]);
   const next=()=>{
    while(tasks.length){
     const [type,d]=tasks.shift();
     if(shapes.has(type+d))continue;
     shapes.set(type+d,build(type,d));
     break;
    }
    if(tasks.length)ticket=requestAnimationFrame(next);
   };
   cancelAnimationFrame(ticket);
   if(tasks.length)ticket=requestAnimationFrame(next);
  },
  begin(t){
   time.value=wrap(t);motion.value.fromArray(drive(t));
   for(const m of batches.values())m.count=0;
   if(smoke)smoke.count=0;
  },
  end(){
   for(const m of batches.values()){
    m.visible=m.count>0;
    if(m.visible){m.instanceMatrix.needsUpdate=true;m.userData.last=time.value}
   }
   if(materials.size>24){
    const keep=new Set();
    for(const [key,m] of batches){
     if(time.value-m.userData.last>3){drop(m);batches.delete(key)}
     else keep.add(m.userData.paint);
    }
    for(const [key,m] of materials)if(!keep.has(key)){clean(m);materials.delete(key)}
   }
   if(smoke){smoke.visible=!!smoke.count;smoke.instanceMatrix.needsUpdate=true;smoke.instanceColor.needsUpdate=true}
  },
  dispose(){
   cancelAnimationFrame(ticket);
   for(const m of batches.values())drop(m);
   for(const m of materials.values())clean(m);
   if(smoke){drop(smoke);smoke.geometry.dispose();smoke.material.dispose()}
   batches.clear();materials.clear();
  }
 };
}
