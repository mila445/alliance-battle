import {region} from './region.mjs';
// Модель базы. Время и внешние события передаёт только Worker.
const UNITS = [
  { id: 'rifle',  name: 'Стрелок',        vk: 1,  cost: { food: 40,  fuel: 10,  energy: 10 } },
  { id: 'shield', name: 'Щитовик',        vk: 3,  cost: { food: 70,  fuel: 25,  energy: 15 } },
  { id: 'mg',     name: 'Пулемётчик',     vk: 6,  cost: { food: 100, fuel: 40,  energy: 25 } },
  { id: 'sniper', name: 'Снайпер',        vk: 10, cost: { food: 140, fuel: 40,  energy: 60 } },
  { id: 'mortar', name: 'Миномётчик',     vk: 15, cost: { food: 180, fuel: 120, energy: 60 } },
  { id: 'night',  name: 'Ночной спецназ', vk: 20, cost: { food: 250, fuel: 120, energy: 150 } }
];

// Урон, защита, груз, вклад в скорость марша
const stats=[[12,0,18,2],[4,32,12,0],[38,0,23,0],[62,0,14,0],[130,0,0,0],[178,0,65,0]];
UNITS.forEach((u,i)=>u.stats=stats[i]);
const fleet=[
 [10459,'БП-4',1,0,110,0,0,160],
 [10460,'ГС-6',2,0,0,300,12,220],
 [10468,'БТ-8',4,55,0,420,8,380],
 [10467,'Т-12',5,125,65,80,0,480],
 [10466,'Т-18Р',7,165,90,105,0,620],
 [10465,'Т-32',9,225,140,120,0,840],
 [10469,'Т-44П',12,310,190,165,0,1100],
 [10470,'Т-58Ш',15,440,250,195,0,1480],
 [10471,'Т-72Т',18,540,420,240,0,1980],
 [10473,'Т-86Н',22,825,500,310,0,2650],
 [10474,'Т-98Н',26,1100,780,400,0,3500]
].map(([id,name,vk,d,a,c,m,p])=>({id:String(id),name,vk,stats:[d,a,c,m],cost:{fuel:p,energy:Math.round(p*.75),food:Math.round(p*.25)}}));
const medical=[
 {id:'10446',name:'Полевой медик',vk:1,kind:'troops',role:'Первая помощь',cost:{food:60,fuel:15,energy:25}},
 {id:'10451',name:'Бронеэвакуация',vk:3,kind:'vehicles',role:'Санитарный броневик',cost:{food:90,fuel:180,energy:120}},
 {id:'10453',name:'Санавиация',vk:6,kind:'vehicles',role:'Медицинский вертолёт',cost:{food:180,fuel:480,energy:320}}
];

// Разведчики: дроны в радаре (без стали), БПЛА на танковом заводе (со сталью). scout — очки разведки.
const drones=[
 ['drone1','Д-1 «Муха»',1,5,30],['drone2','Д-2 «Оса»',5,10,60],['drone3','Д-3 «Сокол»',10,18,120],['drone4','Д-4 «Орлан»',15,28,200],['drone5','Д-5 «Сова»',20,40,320]
].map(([id,name,vk,scout,p])=>({id,name,vk,scout,role:'Дрон-разведчик',cost:{fuel:p,energy:p,food:Math.round(p/2)}}));
const uavs=[
 ['uav1','БПЛА-1 «Разведчик»',14,100,60,900],['uav2','БПЛА-2 «Глаз»',18,200,100,1500],['uav3','БПЛА-3 «Страж»',22,300,150,2200]
].map(([id,name,vk,scout,steel,p])=>({id,name,vk,scout,fixedSteel:steel,role:'БПЛА-разведчик',cost:{fuel:p,energy:Math.round(p*.75),food:Math.round(p*.25)}}));
const infantry=[UNITS[0],UNITS[1],medical[0],...UNITS.slice(2)];
const vehicles=[...fleet,medical[1],...uavs],air=[medical[2]];
const goods=['fuel','energy','food'],prod={pump:'fuel',wind:'energy',kitchen:'food'};
const start={"hq":[0,0],"barracks":[2.5,0.5],"voenkomat":[-2.5,4.5],"bunker":[0.5,-3.5],"warehouse":[-2.5,2.5],"clan":[-0.5,-2.5],"research":[1.5,-2.5],"intel":[2.5,-1.5],"factory":[-2.5,0.5],"hangar":[2.5,2.5],"hospital":[-2.5,-1.5],"pump:0":[-0.5,2.5],"pump:1":[1.5,2.5],"pump:2":[-0.5,4.5],"tank":[1.5,4.5],"kitchen:0":[4.5,0.5],"kitchen:1":[4.5,-1.5],"kitchen:2":[4.5,2.5],"wind:0":[-4.5,2.5],"wind:1":[-4.5,0.5],"wind:2":[-4.5,-1.5]};
const kinds=['hq','warehouse','tank','pump','wind','kitchen','voenkomat','barracks','clan','bunker','gun','intel','hospital','research','factory','range','hangar','airfield'];
const cycle=['barracks','voenkomat','intel','clan','hospital','warehouse','factory','bunker'];
const sources={voenkomat:infantry,factory:vehicles,hangar:air,intel:drones};
const branches={economy:['fuel','energy','food','storage','tanks','construction'],troops:['damage','armor','march','cargo','speed','beds'],vehicles:['damage','armor','march','cargo','speed'],air:['damage','cargo','speed']};
const dayMs=86400000;
export const CONFIG={
 // id, уровень ангара, модель, роль, атака, груз, базовое топливо (до unitScale).
 aviation:[
  ['10739',20,'ВП-07 «Стриж»','Винтовой истребитель',1650,300,4200],
  ['10740',21,'ВП-17 «Акула»','Винтовой истребитель',1950,350,4800],
  ['10743',22,'Т-703 «Кабан»','Берут в атаку, когда нужно вывезти много добычи',0,2100,5300],
  ['10738',23,'УВ-32 «Шершень»','Ударный вертолёт',2250,160,5600,'rotor'],
  ['10741',24,'Ск-37 «Беркут»','Реактивный истребитель',2600,180,6400],
  ['10742',25,'Ск-37М «Кречет»','Реактивный истребитель',2950,200,7200],
  ['10744',26,'Б-47 «Гроза»','Бомбардировщик',3300,240,8100],
  ['10761',27,'НИ-1 «Филин»','Ночной истребитель № 001',3650,260,9100],
  ['10763',28,'НИ-2 «Призрак»','Ночной истребитель № 002',4000,280,10200],
  ['10764',30,'СБ-992 «Титан»','Стратегический бомбардировщик',4400,320,11500]
 ],
 airCost:{energy:.75,food:.25},
 clanLimit:60,emblems:10,
 // Только Кун включает LAUNCH вручную. Новый слот без импорта демо, BOT_TOKEN его не включает.
 LAUNCH:false,SHOWCASE:true,STEEL_ENABLED:true,MAINTENANCE:false,NEWS:'',schema:2,max:30,rps:5,
 start,goods,prod,kinds,cycle,branches,sources,
 // Пачки ресурсов: доля текущей вместимости склада, цена в жетонах растёт со штабом (×2 с 10, ×4 с 20).
 resourcePacks:{share:[.2,.45,.85],price:[40,90,160],tiers:[[10,2],[20,4]]},collectDelay:60,builderDays:2,shieldIntro:320,
 // Награды сталью временно до карты.
 steel:{hq:10,daily:50,goal:200,packs:[[500,500],[2000,1800],[10000,8000]]},
 healOrder:['troops','vehicles','air'],coachLevels:[5,7,10,20],
 hireTime:{troops:[25,60],vehicles:[60,180],air:[180,300],scouts:[25,60]},
 batch:{voenkomat:[20,10],factory:[4,2],hangar:[1,1],airMedic:[10,5],intel:[5,2]},
 // Разведка: защита цели = radar × (уровень радара)²; отношение сил открывает ресурсы, численность, состав; провал — потеря доли разведчиков.
 map:{
  reveal:1,demoNeighbors:false,window:60,growth:50,baseGap:6,near:10,dailyTokens:300,movePrice:10,moveDays:7,groups:[],
  size:200,secPerCoord:300,demoMarch:40,demoHold:120,npc:26,tiers:[10,20,30],
  centers:[[50,60],[140,70],[100,150]],baseRadius:[6,32],pointRadius:[8,48],gap:7,siteGap:12,siteBase:8,approx:10,equalBand:.1,
  perResource:4,perToken:6.5,npcPower:100,neighbor:{res:5000,rifle:40,shield:20,factory:10,vehicle:3},
  hold:{res:10800,tokens:21600},respawn:1800,depleted:.02,
  yields:[[600,30000,100],[1000,300000,150],[1500,1500000,200]].map(([steel,res,tokens])=>({steel,food:res,energy:res,fuel:res,tokens})),
  guardChance:1,variance:.4,guardAttack:.5,loss:.5,
  guards:[{rifle:60,shield:30},{rifle:400,shield:200,'10465':20},{rifle:1500,shield:800,'10473':80}]
 },
 scout:{radar:20,reveal:[1,2,4],loss:.2},
 // Щиты: новичок 3 дня; в магазине 10 мин…неделя; 3 дня и неделя только за жетоны. Ставится только в полном покое.
 shield:{newbie:259200,durations:[600,3600,36000,86400,259200,604800],fees:[20,60,300,500,1200,2500]},
 // Атака базы: грабёж только вне бункера, не больше трети; анти-ферма по соотношению БМ.
 raid:{earlyShare:1/6,earlyUntil:14,graceThreshold:.2,graceMs:14400000,pairMs:43200000,dailyShare:.4,retryMs:5000,share:1/3,loss:.5,farm:[[.25,0],[.5,.25]]},
 // Турели: 4 гнезда на периметре, открываются при штабе 4/4/10/15, уровень не выше штаба.
 // Пулемётные вышки: 4 шт. (штаб 4/4/10/15), 100 защиты на 1 уровне и рост с уровнем, строятся сразу (без таймера), но дорого.
 turret:{unlock:[4,4,10,15],attack:150,defense:100,growth:1.16,price:6000,priceGrowth:1.3,seconds:0},
 // Забор: 40 секций по периметру (позиции в долях периметра — после расширения базы забор едет вместе с краем).
 // Каждая следующая секция дороже; +0,25% к защите базы за секцию, потолок +10%. Не улучшается. Открывается со штабом 4.
 fence:{slots:40,unlock:4,price:1500,growth:1.08,bonus:.0025,cap:.1},
 medical:{base:2,growth:1.6,maxFraction:.5},
 // Сталь за юнит и узел исследования: от первого к последнему, «Кабан» отдельно.
 steelUnit:{vehicles:[50,200],air:[100,400],kaban:150},healDivisor:[4,3],recruitGrowth:1.1,
 pace:{earlyCost:.55,early:.35,middle:.75,late:.70,output:1.15},
 timeNew:30,minBuild:30,unitScale:2,constructionFactor:.5,techCostGrowth:1.24,techTimeGrowth:1.36,
 progressGift:100,progressGrowth:1.25,longJob:[14400,86400],bonusEvery:5,goalGift:150,goalTokens:2,builderGoal:10,
 beginnerGift:{food:150,'any:60':1},dailyReward:{'march:60':1,fuel:300,energy:300,food:300,'any:60':1,tokens:2},
 startBag:{'any:60':2},boostMinute:60,
 unlock:{hq:[1],warehouse:[1],tank:[1,5,15,25],pump:[1,1,1,5,15,25],wind:[1,1,1,5,15,25],kitchen:[1,1,1,5,15,25],voenkomat:[1,5,15,25],barracks:[1,5,15],clan:[2],bunker:[3,15],gun:[4,4,10,15],intel:[5],hospital:[5],research:[7],factory:[10,15,25],range:[10,15,25],hangar:[20,25,30],airfield:[20,25]},
 starter:['hq','pump:0','wind:0','kitchen:0','warehouse','tank','voenkomat','barracks'],
 // Время в секундах до целевого уровня штаба.
 hqTime:[0,60,120,240,660,1920,3900,7920,15960,24300,32760,41460,50340,63660,77340,95580,114240,142200,179760,218100,275580,334260,394140,455220,517500,580980,704280,830040,958140,1209600],
 hqNeeds:Array.from({length:30},(_,i)=>i===0?[]:i<7?['warehouse']:['research',cycle[(i-7)%cycle.length]]),
 slots:{troops:['barracks',100,1.2],vehicles:['range',10,1.18],air:['airfield',6,1.18],scouts:['intel',20,1.15]},
 levels:{voenkomat:[1,3,4,5,7,9,10],factory:[10,11,12,13,14,15,16,17,18,19,20,12,14,18,22],hangar:[20],intel:[1,5,10,15,20]},
 price:{hq:1000,barracks:600,warehouse:800,voenkomat:800,bunker:800,factory:900,default:600,production:400},
 growth:{production:1.27,building:1.28},storage:[3000,1.28],tankStorage:[2000,1.237],output:[100,1.213],beds:[60,1.2],hide:[[1000,1.269],[10,1.267]],
 initial:2500,demoStock:5000000,demoTokens:5000,demoTime:30,
 vip:[100,200,400,750,1400,2500,4200,7000,10500,15000],vipBoost:.02,second:3,
 packs:[50,100,250,500,1000,2500,5000],bonus:[0,2,5,8,12,16,20],durations:[60,300,3600,28800,86400],fees:[2,7,70,480,1150],types:['any','build','research','troops','vehicles','air','heal','march'],
 daily:{collect:3,recruit:10,study:1,assist:1,upgrade:1,boost:1},
 tutorial:['pump2','rifles','hq','kitchen','warehouse','clan'],
 power:[10,0.5,50],rate:[2,10,10,4],maxHelp:15,helpPart:.01,minHelp:60,
 tech:{labs:[5,15,25],row:10,tiers:3,levels:10,bonus:.01,price:90,seconds:45},protected:.1,
 blocked:['-5,-5','1,-5','4,-4','-5,3','3,4','4,4'],
 dailyGifts:[{food:200},{'any:60':1,'shield:600':1},{tokens:3},{energy:500,'shield:3600':1},{'build:300':1},{fuel:800,'shield:36000':1},{'any:28800':1,tokens:20,'shield:86400':1}]
};
if(CONFIG.LAUNCH){CONFIG.SHOWCASE=false;CONFIG.map.demoNeighbors=false}
const C=CONFIG,entry=Object.entries,vals=Object.values,round=Math.round,floor=Math.floor;
// Keep the ambulance first in the internal list to preserve its treatment time.
for(const [id,level,name,role,attack,cargo,fuel,category='plane'] of C.aviation){
 C.levels.hangar.push(level);
 air.push({id,name,role,category,stats:[attack,0,cargo,0],
  cost:{fuel,energy:round(fuel*C.airCost.energy),food:round(fuel*C.airCost.food)}});
}
const lerp=([a,b],f)=>round((a+(b-a)*Math.min(1,Math.max(0,f)))/5)*5;
function steelCost(kind,f){return lerp(C.steelUnit[kind],f)}
for(const [b,list] of entry(sources))list.forEach((u,i)=>{
 u.vk=C.levels[b][i];u.kind=({voenkomat:'troops',factory:'vehicles',hangar:'air',intel:'scouts'})[b];
 const first=Math.min(...C.levels[b]),last=Math.max(...C.levels[b]);
 u.seconds=lerp(C.hireTime[u.kind],(u.vk-first)/Math.max(1,last-first));
 u.treatmentBase=C.rate[Object.keys(sources).indexOf(b)]*(i+1);
 u.stats??=[0,0,0,0];u.med=medical.includes(u);
 if(u.med)u.healing=C.medical.base*C.medical.growth**medical.indexOf(u);
 if(b==='voenkomat'||b==='intel'||u.med)u.steel=0;
 else if(u.fixedSteel)u.steel=u.fixedSteel;
 else if(u.id==='10743')u.steel=C.steelUnit.kaban;
 else{const combat=list.filter(x=>!medical.includes(x)&&!x.scout);u.steel=steelCost(b==='hangar'?'air':'vehicles',combat.indexOf(u)/(combat.length-1))}
});
const units=Object.values(sources).flat(),byId=Object.fromEntries(units.map(u=>[u.id,u]));
const key=(b,i)=>i||Object.hasOwn(prod,b)?b+':'+i:b;
const type=k=>k.split(':')[0];
const all=kinds.filter(b=>b!=="gun").flatMap(b=>C.unlock[b].map((level,i)=>({k:key(b,i),b,level})));
const rect=(k,r)=>k==='hq'?[2,2]:[1,1];
export function cells(site,dimensions=rect(site.k)){
 let [w,h]=dimensions;if(site.r%2)[w,h]=[h,w];
 return Array.from({length:w*h},(_,i)=>[site.x-w/2+i%w,site.z-h/2+floor(i/w)]);
}
const radius=s=>s.demo||s.legacy?5:!s.sites.hq?3:s.sites.hq.l>=10?5:s.sites.hq.l>=5?4:3;
export function fits(s,p){
 if(!Number.isFinite(p.x)||!Number.isFinite(p.z)||!Number.isInteger(p.r)||p.r<0||p.r>3)return false;
 const used=new Set(C.blocked),n=radius(s);
 for(const b of vals(s.sites))if(b.k!==p.k)for(const c of cells(b))used.add(String(c));
 return cells(p).every(c=>c.every(x=>Number.isInteger(x)&&x>=-n&&x<n)&&!used.has(String(c)));
}
function place(s,k,l,xy){
 const p={k,l,r:0,x:xy?.[0],z:xy?.[1]};
 if(!fits(s,p)){
  let ok=false;
  outer:for(let z=-5;z<5;z++)for(let x=-5;x<5;x++){p.x=x+.5;p.z=z+.5;if(fits(s,p)){ok=true;break outer}}
  if(!ok)throw Error('grid');
 }
 s.sites[k]=p;
}
const kyiv=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Kyiv',year:'numeric',month:'2-digit',day:'2-digit'});
const date=t=>{const m=Object.fromEntries(kyiv.formatToParts(t).map(p=>[p.type,p.value]));return Date.UTC(+m.year,+m.month-1,+m.day)/dayMs};
const stock=n=>Object.fromEntries(goods.map(r=>[r,n]));
export function migrate(old,t,demo=C.SHOWCASE){
 if(old?.schemaVersion===C.schema){
  // Park turrets and their pending jobs without consuming cells or losing their levels.
  for(const k of Object.keys(old.sites))if(type(k)==='gun'){
   old.parked??={};old.parked[k]={...old.sites[k],job:old.jobs.find(j=>j.k===k)||null};
   delete old.sites[k];old.jobs=old.jobs.filter(j=>j.k!==k);
  }
  old.res.steel??=0;old.shield??=0;old.registeredAt??=old.newbie&&old.shield?old.shield-C.shield.newbie*1000:null;old.graceUntil??=0;
  old.turrets??=[0,0,0,0];old.towerAt??=[0,10,20,30];old.fence??=[];
  return old;
 }
 const s={schemaVersion:C.schema,demo,legacy:!!old,t:old?.t??t,sites:{},res:{...stock(C.initial),...old?.res,steel:old?.res?.steel??0},army:{...old?.army},safe:old?.safe||{army:{},res:stock(0)},clan:old?.clan||null,wounded:old?.wounded||{},marches:[],reports:[],jobs:[],seq:0,tech:{},bag:{...C.startBag},tokens:demo?C.demoTokens:0,spent:0,stars:old?.stars||0,progress:{},claims:{},day:null,streak:0,notices:[],notify:true,receipts:{},orders:{},log:[]};
 const small={warehouse:[-1.5,-1.5],'pump:0':[-1.5,1.5],'wind:0':[-2.5,-.5],'kitchen:0':[2.5,-1.5],tank:[1.5,2.5],voenkomat:[-2.5,2.5]};
 for(const {k,b} of [...all].sort((a,b)=>Number(!!start[b.k])-Number(!!start[a.k]))){
  const ix=Number(k.split(':')[1]||0);
  const l=Array.isArray(old?.lv[b])?old.lv[b][ix]:!ix&&old?.lv[b];
  if(demo||l||C.starter.includes(k))place(s,k,l||1,(demo||old?start:small)[k]||start[k]);
 }
 if(old&&!demo){
  for(const [b,other] of [['range','barracks'],['airfield','hangar']])if(s.sites[other])place(s,b,s.sites[other].l);
  s.sites.hq.l=Math.max(...vals(s.sites).map(p=>p.l),...all.filter(o=>s.sites[o.k]).map(o=>o.level));
 }
 if(demo){s.t=t;for(const r of goods)s.res[r]=Math.max(s.res[r],C.demoStock)}
 // Щит новичка: 3 дня с начала игры, снимается навсегда первой разведкой или атакой на игрока.
 s.registeredAt=old?null:t;s.graceUntil=0;
 s.shield=old?0:t+C.shield.newbie*1000;s.newbie=!old;s.turrets=[0,0,0,0];s.towerAt=[0,10,20,30];s.fence=[];
 return s;
}
const sum=(s,b,fn)=>vals(s.sites).reduce((n,p)=>n+(p.l&&type(p.k)===b?fn(p.l):0),0);
const highest=(s,b)=>Math.max(0,...vals(s.sites).filter(p=>type(p.k)===b).map(p=>p.l));
const curve=([a,g],l)=>a*g**(l-1);
const vip=s=>C.vip.filter(v=>s.spent>=v).length;
// Each research node has one key per tier. Keep the order of per-tier additions.
const bonus=(s,b,id)=>{
 const prefix=b+':'+id+':';
 let total=0;
 for(let i=0;i<C.tech.tiers;i++)total+=(s.tech[prefix+i]||0)*C.tech.bonus;
 return total;
};
const boost=(s,k)=>1+bonus(s,'economy',k);
const rate=(s,b,l)=>curve(C.output,l)*(l<=15?C.pace.output:1)*boost(s,prod[b]);
const store=(s,b,l)=>round((b==='tank'?curve(C.tankStorage,l)+500+400*(l-1):curve(C.storage,l)+500*(l-1))/100)*100*boost(s,b==='tank'?'tanks':'storage');
const maxSlots=(kind,l)=>Math.max(round(curve(C.slots[kind].slice(1),l)),C.slots[kind][1]+l-1);
const hidden=(l,i)=>round(curve(C.hide[i],l)/(i?1:10))*(i?1:10);
const beds=(s,l)=>round(curve(C.beds,l)*(1+bonus(s,'troops','beds')));
function metrics(s){
 const caps={},income={},space={},stats=[0,0,0,0];
 let might=vals(s.sites).reduce((n,p)=>n+p.l*p.l*C.power[0],0)+(s.turrets||[]).reduce((n,l)=>n+l*l*C.power[0],0)+vals(s.tech).reduce((n,l)=>n+l*C.power[2],0);
 for(const [b,r] of entry(prod)){
  const k=r==='fuel'?'tank':'warehouse';
  caps[r]=Math.max(s.demo?C.demoStock:0,round(sum(s,k,l=>store(s,k,l))));
  income[r]=sum(s,b,l=>rate(s,b,l));
 }
 for(const [k,[b]] of entry(C.slots))space[k]={used:0,max:sum(s,b,l=>maxSlots(k,l))};
 for(const u of units){
  const active=s.army[u.id]||0,total=active+(s.safe.army[u.id]||0)+(s.wounded[u.id]||0)+s.marches.reduce((n,m)=>n+(!m.enemy?m.army?.[u.id]||0:0),0);
  space[u.kind].used+=total;
  const values=u.stats.map((v,i)=>v*(1+bonus(s,u.kind,['damage','armor','cargo','march'][i])));
  values.forEach((v,i)=>stats[i]+=v*active);
  might+=total*(values[0]+values[1])*C.power[1];
 }
 for(const j of s.jobs)if(j.op==='hire')space[j.type].used+=j.n;
 stats[3]=60*stats[3]/(100+stats[3]);
 return {income,caps,space,stats:stats.map(round),might:round(might),beds:sum(s,'hospital',l=>beds(s,l)),hide:{army:sum(s,'bunker',l=>hidden(l,1)),res:sum(s,'bunker',l=>hidden(l,0))}};
}

const count=(obj,k,n=1)=>obj[k]=(obj[k]||0)+n;
const gift=(s,items)=>{for(const [k,n] of entry(items))count(s.bag,k,n)};
const event=(s,k,n=1)=>{count(s.progress,k,n);count(s.daily.count,k,n)};
function reset(s,t){
 const d=date(t);if(s.day===d)return;
 // A newly built laboratory has no usable nodes until its first tier.
 const running=s.jobs.find(j=>j.op==='study');
 const study=running?date(running.end)===d:s.sites.research?.l>=C.tech.labs[0]&&trees.some(id=>!node(s,id).lock);
 const available=Object.keys(C.daily).filter(k=>(k!=='study'||study)&&(k!=='assist'||s.clan)),tasks=[];
 // Два задания без расхода предметов, затем случайное доступное.
 while(tasks.length<3){
  const pool=tasks.length<2?available.filter(k=>k!=='boost'):available;
  const k=pool[floor(Math.random()*pool.length)];
  tasks.push(k);available.splice(available.indexOf(k),1);
 }
 s.day=d;s.mapTokens={day:d,amount:0};s.daily={tasks,count:{},claimed:[]};
 if(s.lastDay!==d-1)s.streak=0;
}
function notify(s,kind,t){
 if(s.notify&&!s.notices.some(n=>n.kind===kind&&n.t>t-600000))
 s.notices=[...s.notices.slice(-15),{kind,t}];
}
function accrue(s,t){
 if(t<=s.t)return;
 const {income,caps}=metrics(s);
 for(const r of goods){
  const limit=caps[r]-s.safe.res[r];
  if(s.res[r]>=limit)continue;
  s.res[r]=Math.min(limit,s.res[r]+income[r]*(t-s.t)/3600000);
  if(s.res[r]>=limit)notify(s,r==='fuel'?'tank':'warehouse',t);
 }
 s.t=t;
}
function complete(s,j){
 if(j.next){
  const {price,duration,...q}=j.next;
  s.jobs.push({...q,start:j.end,end:j.end+duration,helpers:[]});
  s.jobs.sort((a,b)=>a.end-b.end);
 }
 const b=type(j.k);
 if(j.op==='build'){
  s.sites[j.k].l=j.target;
  event(s,'upgrade');event(s,b);
  if(b==='pump'&&sum(s,b,()=>1)>=2)event(s,'pump2');
  const g=round(C.progressGift*C.progressGrowth**(s.sites.hq.l-1)/10)*10,long=(j.end-j.start)/1000;
  gift(s,{...stock(g),...(long>=C.longJob[1]?{'build:28800':1}:long>=C.longJob[0]?{'build:3600':1}:{}),...(j.target%C.bonusEvery===0?{tokens:1}:{})});
 }else if(j.op==='turret'){
  s.turrets[j.slot]=j.target;event(s,'upgrade');
 }else if(j.op==='hire'){
  count(s.army,j.id,j.n);event(s,'recruit',j.n);
  if(j.id==='rifle')event(s,'rifles',j.n);
 }else if(j.op==='heal'){
  s.wounded[j.id]-=j.n;count(s.army,j.id,j.n);
 }else{
  count(s.tech,j.id);event(s,'study');gift(s,{energy:100,...(s.tech[j.id]===10?{'research:60':1}:{})});
 }
 s.log=[...s.log.slice(-39),{k:j.k,id:j.id,op:j.op,n:j.n||j.target||1,t:s.t}];
 notify(s,j.op,s.t);
}
// Split accrual at Kyiv midnight even when the defender has been offline.
function resetLoot(s,t){
 s.lootDay=date(t);
 s.lootLeft=floor(vals(s.res).reduce((a,b)=>a+b,0)*C.raid.dailyShare);
}
export function settle(s,t){
 if(s.lootDay==null)resetLoot(s,s.t);
 const d=date(t);
 if(d!==s.lootDay){
  const midnight=d*dayMs-(date(d*dayMs-10800000)===d?10800000:7200000);
  if(s.t<midnight)advanceUntil(s,midnight-1);
  if(s.t<=midnight){accrue(s,midnight);resetLoot(s,midnight)}
  else resetLoot(s,t);
 }
 advanceUntil(s,t);
}
function advanceUntil(s,t){
 s.jobs.sort((a,b)=>a.end-b.end);
 world.ensure(s);
 for(;;){
  const m=world.next(s),j=s.jobs[0];
  const end=Math.min(m?.end??Infinity,j?.end??Infinity);
  if(end>t)break;
  reset(s,end);accrue(s,end);
  if(j?.end===end){complete(s,s.jobs.shift());world.ensure(s)}
  else world.advance(s,m);
 }
 reset(s,t);accrue(s,t);
 // Режим показа: ресурсы, сталь и жетоны не кончаются.
 if(s.demo){for(const r of goods)s.res[r]=Math.max(s.res[r],C.demoStock);s.res.steel=Math.max(s.res.steel||0,C.demoStock);s.tokens=Math.max(s.tokens,C.demoTokens)}
}
// Resolve one side once, sharing the rescue budget across every unit type.
// Pass the actual marching army for an attack. Defenders exclude reserves and marches.
export function battleLosses(s,losses,army=s.army){
 const order=s.healOrder||C.healOrder;
 const rows=entry(losses).sort(([a],[b])=>order.indexOf(byId[a]?.kind)-order.indexOf(byId[b]?.kind));
 for(const [id,n] of rows)check(own(byId,id)&&positive(n)&&n<=(army[id]||0));
 const points=medical.reduce((sum,u)=>sum+u.healing*(army[u.id]||0),0);
 const total=rows.reduce((sum,[,n])=>sum+n,0);
 // Раненым нужны свободные койки госпиталя; при нехватке первыми ложатся типы из s.healOrder.
 const free=Math.max(0,metrics(s).beds-vals(s.wounded).reduce((a,b)=>a+b,0));
 let remaining=floor(Math.min(total*C.medical.maxFraction,points,free));
 const saved=remaining;
 for(const [id,n] of rows){
  const wounded=Math.min(n,remaining);
  army[id]-=n;
  if(wounded)count(s.wounded,id,wounded);
  remaining-=wounded;
 }
 return saved;
}
// Разведка цели: sent — {id:число} разведчиков из армии. Цель — состояние другой базы (или учебная).
export function scout(s,target,sent,t){
 const rows=entry(sent).filter(([,n])=>n>0);
 check(rows.length>0);
 for(const [id,n] of rows)check(own(byId,id)&&byId[id].scout&&positive(n)&&n<=(s.army[id]||0),'limit');
 const power=rows.reduce((p,[id,n])=>p+n*byId[id].scout,0);
 const radar=Math.max(1,highest(target,'intel'));
 const defense=C.scout.radar*radar*radar,ratio=power/defense;
 const report={t,title:'Разведка',power,defense,ratio:Math.round(ratio*100)/100,scout:true};
 if(ratio<C.scout.reveal[0]){
  let lost=0;
  for(const [id,n] of rows){const k=Math.max(1,floor(n*C.scout.loss));s.army[id]-=k;lost+=k}
  report.lost=lost;report.text='Разведка не удалась · потеряно '+lost;
 }else{
  report.resources=goods.map(r=>round(target.res?.[r]||0));
  const parts=['Ресурсы: '+report.resources.join(' / ')];
  const total=vals(target.army||{}).reduce((a,b)=>a+b,0);
  if(ratio>=C.scout.reveal[1]){report.total=total;parts.push('Армия: '+total)}
  if(ratio>=C.scout.reveal[2])report.army={...target.army};
  report.text=parts.join(' · ');
 }
 s.reports=[...s.reports.slice(-19),report];
 return report;
}
export function casualties(s,id,n,army=s.army){
 if(!own(byId,id)||!positive(n)||n>(army[id]||0))return 0;
 return battleLosses(s,{[id]:n},army);
}
function requirements(s,k){
 const b=type(k),level=s.sites[k]?.l||0,h=s.sites.hq.l;
 if(level>=C.max)return ['max'];
 if(s.demo)return [];
 if(!level)return all.find(o=>o.k===k).level>h?['hq']:[];
 if(b!=='hq')return level>=h?['hq']:[];
 return C.hqNeeds[level].filter(id=>highest(s,id)<level);
}
function time(s,sec,category){
 let factor=1;
 if(category==='build'||C.slots[category]){
  factor=(1-(category==='build'?bonus(s,'economy','construction'):bonus(s,category,'speed')))/(1+vip(s)*C.vipBoost);
 }
 return Math.max(1,Math.ceil(Math.min(s.demo?C.demoTime:Infinity,sec*factor)));
}
function plan(s,k){
 const b=type(k),l=s.sites[k]?.l||0,target=l+1;
 const production=Object.hasOwn(prod,b);
 const base=production?C.price.production:b==='voenkomat'&&l<3?C.shieldIntro:C.price[b]||C.price.default;
 const cost=round(base*C.growth[production?'production':'building']**(l-1)/10)*10;
 const paced=b==='hq'||C.hqNeeds.some(row=>row.includes(b));
 const early=paced&&target>=2&&target<=10;
 const price=stock(early?round(cost*C.pace.earlyCost):cost);if(production)delete price[prod[b]];
 const factor=early?C.pace.early:target<=10?1:target<=20?C.pace.middle:C.pace.late;
 const seconds=time(s,factor*(b==='hq'?C.hqTime[l]||0:l?Math.max(C.minBuild,C.hqTime[l]*C.constructionFactor||0):C.timeNew),'build');
 function effect(v){
  if(!v)return [];
  if(production)return [round(rate(s,b,v))];
  if(b==='warehouse'||b==='tank')return [round(store(s,b,v))];
  if(b==='hospital')return [beds(s,v)];
  if(b==='bunker')return [hidden(v,0),hidden(v,1)];
  const kind=Object.keys(C.slots).find(kind=>C.slots[kind][0]===b);
  return [kind?maxSlots(kind,v):v*v*C.power[0]];
 }
 return {k,target,price,seconds,need:requirements(s,k),effect:effect(l),after:effect(target)};
}
const trees=Object.entries(branches).flatMap(([b,ids])=>ids.flatMap(id=>Array.from({length:C.tech.tiers},(_,tier)=>b+':'+id+':'+tier)));
function node(s,id){
 const [b,name,i]=id.split(':'),l=s.tech[id]||0,tier=Number(i);
 const required=C.tech.labs[tier],rank=tier*C.tech.levels+Math.min(C.tech.levels,l+1);
 const previous=tier?b+':'+name+':'+(tier-1):null;
 // Узлы идут рядами: следующий в ряду открывается на половине предыдущего, следующий ряд — после десяти уровней ряда выше.
 const row=branches[b].indexOf(name),above=row>0?branches[b][row-1]:null;
 const order=(previous&&(s.tech[previous]||0)<C.tech.levels/2)||(above&&Array.from({length:C.tech.tiers},(_,t)=>s.tech[b+':'+above+':'+t]||0).reduce((a,b)=>a+b,0)<C.tech.row);
 const lock=l>=C.tech.levels?'max':order?'previous':s.demo?'':((b==='vehicles'&&s.sites.hq.l<C.unlock.factory[0])||(b==='air'&&s.sites.hq.l<C.unlock.hangar[0]))?'hq':highest(s,'research')<required?'research':'';
 const current=bonus(s,b,name);
 const price=stock(round(C.tech.price*C.techCostGrowth**(rank-1)));
 if(C.STEEL_ENABLED&&['vehicles','air'].includes(b))price.steel=steelCost(b,(rank-1)/(C.tech.tiers*C.tech.levels-1));
 return {id,l,required,lock,current,after:current+(lock==='max'?0:C.tech.bonus),price,seconds:time(s,C.tech.seconds*C.techTimeGrowth**(rank-1),'research')};
}
const hireSeconds=(u,n)=>Math.ceil(u.baseSeconds*n*100/u.percent);
function recruit(s,k,u){
 const available=s.demo||s.sites[k].l>=u.vk;
 const price=Object.fromEntries(entry(u.cost).map(([r,v])=>[r,v*C.unitScale]));if(C.STEEL_ENABLED&&u.steel)price.steel=u.steel;
 const b=type(k),[base,step]=C.batch[b==='hangar'&&u.med?'airMedic':b];
 const branch=u.kind==='scouts'?'troops':u.kind;
 const percent=100+round(100*(vip(s)*C.vipBoost+bonus(s,branch,'speed')));
 const timing={baseSeconds:u.seconds,percent};
 return {...u,...timing,seconds:hireSeconds(timing,1),available,price,batch:base+step*s.sites[k].l};
}
const treatment=u=>({price:{food:Math.ceil(u.cost.food*C.unitScale/C.healDivisor[0])},seconds:Math.ceil(u.treatmentBase*C.recruitGrowth**(u.vk-1)/C.healDivisor[1])});
const builders=s=>vip(s)>=C.second||s.builderUntil>s.t?2:1;
const own=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k);
const check=(ok,error='invalid')=>{if(!ok)throw new Error(error)};
const positive=n=>Number.isSafeInteger(n)&&n>0;
function pay(s,price,n=1){
 for(const [r,c] of entry(price))check(s.res[r]>=c*n,'funds');
 for(const [r,c] of entry(price))s.res[r]-=c*n;
}
function resourcePacks(s){
 const P=C.resourcePacks,caps=metrics(s).caps,h=s.sites.hq?.l||1;
 const factor=P.tiers.reduce((f,[level,x])=>h>=level?x:f,1);
 return Object.fromEntries(goods.map(r=>[r,P.share.map((share,i)=>({n:Math.max(100,round(caps[r]*share/100)*100),price:P.price[i]*factor}))]));
}
function spend(s,n){check(positive(n)&&s.tokens>=n,'tokens');s.tokens-=n;s.spent+=n}
function reserve(s,input){
 const cap=metrics(s).hide;
 const safe={army:{},res:{}};
 for(const r of goods){
  const v=input?.res?.[r],total=s.res[r]+s.safe.res[r];
  check(Number.isSafeInteger(v)&&v>=0&&v<=total&&v<=Math.max(cap.res,s.safe.res[r]),'limit');
  safe.res[r]=v;
 }
 for(const {id} of units){
  const v=input?.army?.[id]??0;
  check(Number.isSafeInteger(v)&&v>=0&&v<=(s.army[id]||0)+(s.safe.army[id]||0),'limit');
  safe.army[id]=v;
 }
 const total=o=>vals(o).reduce((a,b)=>a+b,0);
 check(total(safe.army)<=Math.max(cap.army,total(s.safe.army)),'limit');
 for(const r of goods)s.res[r]+=s.safe.res[r]-safe.res[r];
 for(const [id,n] of entry(safe.army))count(s.army,id,(s.safe.army[id]||0)-n);
 s.safe=safe;
}
export function assisted(s){
 if((s.daily.count.assist||0)<10)s.helpPoints=(s.helpPoints||0)+1;
 event(s,"assist")
}
const helpLimit=s=>Math.min(C.maxHelp,5+Math.floor(((s.sites.clan?.l||1)-1)/2));
export function help(s,job,ally,t){
 const j=s.jobs.find(j=>j.uid===job&&j.type==='build');
 if(!j?.requested||!ally||j.end<=t||j.helpers.includes(ally)||j.helpers.length>=helpLimit(s))return false;
 j.helpers.push(ally);j.end=Math.max(t,j.end-Math.max(C.minHelp*1000,round((j.end-t)*C.helpPart)));
 settle(s,t);return true;
}
function tasks(s){
 const i=C.tutorial.findIndex(k=>!s.claims[k]),steps=[];
 if(i>=0){
  const k=C.tutorial[i];
  steps.push({id:k,i,coming:C.tutorial.slice(i+1,i+3),done:k==='rifles'?s.progress.rifles>=5:k==='hq'?s.sites.hq.l>=2:k==='clan'?!!s.clan||s.sites.hq.l>=3:k==='pump2'?sum(s,'pump',()=>1)>=2:k==='research'?!!s.sites.research?.l:k==='kitchen'||k==='warehouse'?highest(s,k)>=2:!!s.progress[k],reward:C.beginnerGift});
 }
 const goal=(s.goal||1)+1;
 if(goal<=C.max)steps.push({id:'hq'+goal,goal,done:s.sites.hq.l>=goal,reward:{...stock(round(goal*C.goalGift*C.progressGrowth**(goal-1)/10)*10),tokens:C.goalTokens,...(goal===C.builderGoal?{builder:1}:{})}});
 for(const k of s.daily.tasks)steps.push({id:'daily:'+k,key:k,n:s.daily.count[k]||0,need:C.daily[k],done:(s.daily.count[k]||0)>=C.daily[k],claimed:s.daily.claimed.includes(k),reward:C.dailyReward});
 // Временно до карты. Награда за штаб зависит от достигнутой цели, без доплаты за старые уровни.
 if(C.STEEL_ENABLED&&s.sites.hq.l>=C.steel.hq)for(const task of steps){
  if(task.key||task.goal>=C.steel.hq)task.reward={...task.reward,steel:task.key?C.steel.daily:C.steel.goal};
 }
 return steps;
}
const world=region(C.map,{byId,bonus,metrics,battleLosses,check,scout});
export const siteBattle=world.battle;
export const projectTrip=(s,m)=>world.project(s,m);
export const basePower=s=>metrics(s).might;
export function act(s,a,t){
 const {op,k,id,n}=a;const site=own(s.sites,k)?s.sites[k]:null;
 if(op==='state'||op==='window')return;
 if(op==='requestHelp'){
  const j=s.jobs.find(j=>j.uid===a.uid&&j.type==='build');
  check(s.clan&&j&&!j.requested,'unavailable');j.requested=true;return
 }
 if(op==='cancelQueue'){
  const j=s.jobs.find(q=>q.next&&q.next.uid===a.uid);
  check(j,'locked');
  const q=j.next;
  for(const [r,n] of entry(q.price))s.res[r]+=n;
  if(!s.sites[q.k].l)delete s.sites[q.k];
  delete j.next;return;
 }
 if(op==='relocate'){
  check(s.bag.relocate>0,'locked');check(!s.marches.length,'busy');
  check(!s.moved||t>=s.moved+C.map.moveDays*dayMs,'busy');
  check(Number.isInteger(a.x)&&Number.isInteger(a.y));
  s.bag.relocate--;s.moved=t;return;
 }

 if(op==='march'||op==='recall'||(op==='scout'&&a.base!=null))return world.act(s,a,t);
 if(op==='shield'){
  // Щит из рюкзака: только когда нет своих маршей, захватов и входящих атак.
  check(typeof id==='string'&&id.startsWith('shield:')&&s.bag[id]>0,'locked');
  const sec=+id.split(':')[1];check(C.shield.durations.includes(sec));
  check(!s.marches.length,'busy');
  s.bag[id]--;s.shield=Math.max(s.shield||0,t)+sec*1000;return;
 }
 if(op==='turret'){
  const slot=a.slot,l=(s.turrets??=[0,0,0,0])[slot];s.towerAt??=[0,10,20,30];s.fence??=[];
  check(Number.isInteger(slot)&&slot>=0&&slot<4&&s.sites.hq.l>=C.turret.unlock[slot],'locked');
  check(l<s.sites.hq.l&&l<C.max,'locked');
  check(!s.jobs.some(j=>j.k==='turret:'+slot),'busy');
  check(!s.marches.some(m=>m.enemy),'busy');
  if(!l&&a.at!==undefined){
   const at=a.at;check(Number.isInteger(at)&&at>=0&&at<C.fence.slots&&!s.fence.includes(at)&&!s.towerAt.some((p,i)=>i!==slot&&s.turrets[i]>0&&p===at),'busy');
   s.towerAt[slot]=at;
  }
  const offer=turretPlan(s,slot);pay(s,offer.price);
  s.turrets[slot]=l+1;event(s,'upgrade');return;
 }
 if(op==='fence'){
  s.fence??=[];s.towerAt??=[0,10,20,30];
  check(s.sites.hq.l>=C.fence.unlock,'locked');
  check(!s.marches.some(m=>m.enemy),'busy');
  const list=[...new Set(Array.isArray(a.at)?a.at:[])];
  check(list.length&&list.length<=C.fence.slots&&list.every(at=>Number.isInteger(at)&&at>=0&&at<C.fence.slots&&!s.fence.includes(at)&&!s.towerAt.some((p,i)=>s.turrets[i]>0&&p===at)),'busy');
  pay(s,fencePrice(s,list.length));
  s.fence.push(...list);s.fence.sort((x,y)=>x-y);event(s,'upgrade');return;
 }
 if(op==='move'||op==='build'||op==='hire'||op==='study'||op==='heal'){
  const spec=all.find(o=>o.k===k);check(spec);
  const b=spec.b;
  const p={k,x:a.x,z:a.z,r:a.r};
  if(op==='move'){
   check(site&&fits(s,p),'occupied');Object.assign(site,p);return;
  }
  check(!s.jobs.some(j=>j.k===k||j.next?.k===k),'busy');
  let job={op,k,type:op},offer,amount=1,parent;
  if(op==='build'){
   offer=plan(s,k);check(!offer.need.length,'locked');
   if(a.after!=null){
    parent=s.jobs.find(j=>j.type==='build'&&j.uid===a.after);
    check(parent&&!parent.next,'builders');
   }else check(s.jobs.filter(j=>j.type==='build').length<builders(s),'builders');
   if(!site)check(fits(s,p),'occupied');
   job.target=offer.target;job.helpers=[];
  }else{
   check(site?.l);
   if(op==='study'){
    check(b==='research'&&trees.includes(id));offer=node(s,id);check(!offer.lock,'locked');
    job.type='research';job.id=id;
   }else{
    check(positive(n)&&own(byId,id));
    const u=byId[id];amount=n;job.id=id;job.n=n;
    if(op==='hire'){
     check(sources[b]?.includes(u));offer=recruit(s,k,u);check(offer.available,'locked');
     job.type=u.kind;const space=metrics(s).space[u.kind];check(n<=offer.batch&&space.used+n<=space.max,'limit');
    }else{
     check(b==='hospital'&&n<=s.wounded[id],'limit');offer=treatment(u);
    }
   }
  }
  pay(s,offer.price,amount);
  if(!site)s.sites[k]={...p,l:0};
  if(op==='study')event(s,'studyStart');
  const seconds=op==='hire'?hireSeconds(offer,amount):offer.seconds*amount;
  const duration=op==='hire'&&s.demo?Math.min(C.demoTime,seconds):seconds;
  if(parent){parent.next={...job,duration:duration*1000,uid:++s.seq,price:offer.price};return}
  s.jobs.push({...job,start:t,end:t+1000*duration,uid:++s.seq});return;
 }
 if(op==='reserve'){reserve(s,a.choice);return}
 if(op==='release'){reserve(s,{res:stock(0)});return}
 if(op==='collect'){check(t>=(s.collectAt||0),'busy');event(s,'collect');s.collectAt=t+C.collectDelay*1000;return}
 if(op==='claim'){
  const task=tasks(s).find(x=>x.id===id);check(task?.done&&!task.claimed,'locked');
  if(task.key)s.daily.claimed.push(task.key);else if(task.goal)s.goal=task.goal;else s.claims[id]=true;
  gift(s,task.reward);return;
 }
 if(op==='login'){
  check(s.lastDay!==s.day,'claimed');
  s.streak=s.streak%7+1;s.lastDay=s.day;gift(s,C.dailyGifts[s.streak-1]);return;
 }
 if(op==='open'){
  check(own(s.bag,id)&&positive(n)&&s.bag[id]>=n);
  let used=n;
  if(goods.includes(id)){
   used=Math.min(n,Math.max(0,metrics(s).caps[id]-s.safe.res[id]-Math.ceil(s.res[id])));
   check(used>0,'full');s.res[id]+=used;
  }else if(id==='steel'&&C.STEEL_ENABLED)s.res.steel+=n;
  else if(id==='tokens')s.tokens+=n;
  else if(id==='builder')s.builderUntil=Math.max(t,s.builderUntil||0)+C.builderDays*dayMs*n;
  else check(false);
  s.bag[id]-=used;return;
 }
 if(op==='buy'){
  if(id==='relocate'){spend(s,C.map.movePrice);count(s.bag,id);return}
  const size=a.size??0;check(Number.isInteger(size));
  if(typeof id==='string'&&id.startsWith('shield:')){
   const i=C.shield.durations.indexOf(+id.split(':')[1]);check(i>=0);
   spend(s,C.shield.fees[i]);count(s.bag,id);return;
  }
  if(id==='steel'&&C.STEEL_ENABLED){
   const pack=C.steel.packs[size];check(pack);
   spend(s,pack[1]);count(s.bag,id,pack[0]);return;
  }
  if(goods.includes(id)){
   const pack=resourcePacks(s)[id]?.[size];check(pack);
   spend(s,pack.price);count(s.bag,id,pack.n);return;
  }
  check(typeof id==='string');const [kind,d]=id.split(':');const index=C.durations.indexOf(+d);
  check(C.types.includes(kind)&&index>=0&&id===kind+':'+Number(d));
  spend(s,C.fees[index]);count(s.bag,id);return;
 }
 if(op==='boost'){
  if(typeof id==='string'&&id.startsWith('march:')){
   const m=s.marches.find(x=>!x.enemy&&x.kind!=='camp'&&Number.isSafeInteger(x.uid)&&x.uid===a.uid&&x.end>t);
   const seconds=Number(id.slice(6));
   check(m&&C.durations.includes(seconds)&&id==='march:'+seconds&&own(s.bag,id)&&s.bag[id]>0);
   s.bag[id]--;m.end=Math.max(m.challenge&&m.kind==='attack'?t+1:t,m.end-seconds*1000);event(s,'boost');settle(s,t);return;
  }
  const j=s.jobs.find(x=>x.uid===a.uid);check(j&&j.end>t);
  check(own(s.bag,id)&&s.bag[id]>0);
  const [kind,d]=id.split(':');
  check(id===kind+':'+Number(d)&&(kind==='any'||kind===j.type)&&C.durations.includes(+d));
  s.bag[id]--;j.end=Math.max(t,j.end-Number(d)*1000);
  event(s,'boost');settle(s,t);return;
 }
 if(op==='scout'){
  // Учебная цель: радар на уровне штаба игрока.
  check(a.drill===true);
  const l=s.sites.hq.l,target={sites:{intel:{k:'intel',l}},res:stock(l*5000),army:{rifle:l*40,shield:l*20,...(l>=10?{'10459':l*3}:{})}};
  const sent=Object.fromEntries(units.filter(u=>u.scout&&s.army[u.id]>0).map(u=>[u.id,s.army[u.id]]));
  scout(s,target,sent,t);return;
 }
 if(op==='coach'){
  // Обучение: skip выключает подсказки, seen отмечает показанное открытие новых зданий.
  s.coach??={skip:false,seen:[]};
  if(a.skip===true)s.coach.skip=true;
  else{
   // Отметка уровня закрывает и все более ранние открытия, чтобы опытному игроку не сыпались старые подсказки.
   const fresh=C.coachLevels.filter(l=>l<=a.seen&&!s.coach.seen.includes(l));
   check(C.coachLevels.includes(a.seen)&&fresh.length);s.coach.seen.push(...fresh);
  }
  return;
 }
 if(op==='priority'){
  const order=a.order;
  check(Array.isArray(order)&&order.length===C.healOrder.length&&C.healOrder.every(k=>order.includes(k)));
  s.healOrder=[...order];return;
 }
 if(op==='preference'){
  check(['build','hire','storage','attack','capture'].includes(a.id)&&typeof a.enabled==='boolean');
  (s.noticePrefs??={})[a.id]=a.enabled;return
 }
 if(op==='notify'){s.notify=!!a.enabled;if(!s.notify)s.notices=[];return}
 check(false);
}
export function fencePrice(s,n){
 const F=C.fence,have=(s.fence||[]).length;let sum=0;
 for(let i=0;i<n;i++)sum+=F.price*F.growth**(have+i);
 return stock(round(sum/10)*10);
}
function turretPlan(s,slot){
 const l=(s.turrets||[])[slot]||0,T=C.turret;
 return {slot,l,target:l+1,at:(s.towerAt||[0,10,20,30])[slot],unlock:T.unlock[slot],price:stock(round(T.price*T.priceGrowth**l/10)*10),
  seconds:0,
  attack:round(T.attack*T.growth**Math.max(0,l-1))*Number(l>0),defense:round(T.defense*T.growth**Math.max(0,l-1))*Number(l>0),
  next:{attack:round(T.attack*T.growth**l),defense:round(T.defense*T.growth**l)}};
}
// ---------- Атака базы (PvP) ----------
const fightStat=(tech,army,i)=>entry(army).reduce((n,[id,k])=>{const u=byId[id];return u?n+k*u.stats[i]*(1+bonus({tech},u.kind,['damage','armor','cargo'][i])):n},0);
export function raidStart(s,a,t,target){
 check(target&&target.id!==s.pid,'locked');
 check(!(target.shield>t||target.graceUntil>t),'shield');
 const army={};
 for(const [id,n] of entry(a.army||{})){
  if(!n)continue;
  check(own(byId,id)&&!byId[id].scout&&Number.isSafeInteger(n)&&n>0&&n<=(s.army[id]||0),'limit');army[id]=n;
 }
 check(Object.keys(army).length&&entry(army).some(([id])=>!byId[id].med),'limit');
 s.shield=0;s.newbie=false;
 const sec=Math.max(1,Math.ceil(Math.min(s.demo?C.map.demoMarch:Infinity,Math.hypot(target.x-s.map.me.x,target.y-s.map.me.y)*C.map.secPerCoord*(1-metrics(s).stats[3]/100))));
 for(const [id,n] of entry(army))s.army[id]-=n;
 const m={uid:++s.seq,kind:'raid',target:target.id,name:target.name,at:{x:target.x,y:target.y},army,tech:{...s.tech},might:metrics(s).might,eta:sec,start:t,end:t+sec*1000};
 s.marches.push(m);return m;
}
// Защитник считает бой у себя: армия дома + турели против отряда. Добыча — треть того, что вне бункера.
export function resistance(s){
 const base=fightStat(s.tech,s.army,1)+fightStat(s.tech,s.army,0)/2+(s.turrets||[]).reduce((n,l,i)=>{
  const gun=turretPlan(s,i);return n+gun.defense+gun.attack/2;
 },0);
 return base*(1+Math.min(C.fence.cap,(s.fence||[]).length*C.fence.bonus));
}
export function defend(s,raid,t){
 s.raided??={};
 const key=raid.from+':'+raid.uid;
 if(s.raided[key])return s.raided[key];
 let result;
 if(s.shield>t||s.graceUntil>t)result={shielded:true};
 else{
  const A=fightStat(raid.tech||{},raid.army,0);
  const D=resistance(s);
  const win=A>D,R=C.raid;
  const own=win?Math.min(R.loss,R.loss*D/(A||1)):R.loss,theirs=win?R.loss:Math.min(R.loss,R.loss*A/(D||1));
  const cut=(army,f)=>Object.fromEntries(entry(army).map(([id,n])=>[id,floor(n*f)]).filter(([,n])=>n>0));
  const attackerLosses=cut(raid.army,own),defenderLosses=cut(s.army,theirs);
  const saved=Object.keys(defenderLosses).length?battleLosses(s,defenderLosses):0;
  const survivors=Object.fromEntries(entry(raid.army).map(([id,n])=>[id,n-(attackerLosses[id]||0)]).filter(([,n])=>n>0));
  let loot={},limits=[];
  if(win){
   const ratio=metrics(s).might/(raid.might||1),farm=R.farm.find(([limit])=>ratio<limit);
   const factor=farm?farm[1]:1;
   const cargo=fightStat(raid.tech||{},survivors,2);
   const age=s.registeredAt==null?Infinity:t-s.registeredAt;
   const share=age>=3*dayMs&&age<R.earlyUntil*dayMs?R.earlyShare:R.share;
   const resources=['fuel','energy','food','steel'];
   const stock=resources.reduce((n,r)=>n+(s.res[r]||0),0);
   const want=Object.fromEntries(resources.map(r=>[r,floor((s.res[r]||0)*share*factor)]));
   if(s.lootDay!==date(t))resetLoot(s,t);
   const log=s.recentLoot??={};
   for(const pid in log)if(log[pid]+R.pairMs<=t)delete log[pid];
   const repeated=Object.hasOwn(log,raid.from);
   const total=vals(want).reduce((a,b)=>a+b,0);
   if(repeated)limits.push('Один грабёж за 12 ч');
   if(!s.lootLeft||total>s.lootLeft)limits.push('Суточный предел добычи');
   if(share<R.share)limits.push('Льгота новичка');
   if(factor<1)limits.push('Разница сил');
   if(total>cargo)limits.push('Грузоподъёмность');
   const k=repeated?0:Math.min(1,cargo/(total||1),s.lootLeft/(total||1));
   loot=Object.fromEntries(entry(want).map(([r,n])=>[r,floor(n*k)]).filter(([,n])=>n>0));
   for(const [r,n] of entry(loot))s.res[r]-=n;
   const taken=vals(loot).reduce((a,b)=>a+b,0);
   if(taken){log[raid.from]=t;s.lootLeft-=taken}
   if(stock>0&&vals(loot).reduce((a,b)=>a+b,0)>=stock*R.graceThreshold)s.graceUntil=t+R.graceMs;
  }
  result={win,limits,attack:round(A),defense:round(D),attackerLosses,defenderLosses,saved,survivors,loot};
  s.reports=[...s.reports.slice(-19),{t,key:'Атака на базу',title:'Атака на базу · '+raid.name,text:(win?'Оборона прорвана':'Атака отбита')+' · '+round(A)+' / '+round(D)+(Object.keys(loot).length?' · потеряно '+entry(loot).map(([r,n])=>r+' '+n).join(' '):''),defense:true,win:!win,loot,saved,losses:defenderLosses}];
 }
 s.raided[key]=result;
 const keys=Object.keys(s.raided);if(keys.length>50)delete s.raided[keys[0]];
 return result;
}
export function raidEnd(s,m,result,t){
 if(result.shielded){
  s.reports=[...s.reports.slice(-19),{t,title:'База под щитом · '+m.name,text:'Отряд вернулся без боя'}];
  Object.assign(m,{kind:'return',start:t,end:t+m.eta*1000,recalled:true,type:null});return;
 }
 const losses=result.attackerLosses||{};
 const saved=Object.keys(losses).length?battleLosses(s,losses,m.army):0;
 m.army=Object.fromEntries(entry(m.army).filter(([,n])=>n>0));
 s.reports=[...s.reports.slice(-19),{t,title:(result.win?'Победа':'Поражение')+' · '+m.name,text:result.attack+' / '+result.defense+' · спасено '+saved+(Object.keys(result.loot||{}).length?' · добыча '+entry(result.loot).map(([r,n])=>r+' '+n).join(' '):''),limits:result.limits,win:result.win,loot:result.loot,saved,losses}];
 if(!Object.keys(m.army).length){s.marches=s.marches.filter(x=>x!==m);return}
 Object.assign(m,{kind:'return',start:t,end:t+m.eta*1000,raidLoot:result.loot||{}});
}
function detect(s,m){
 if(!m.enemy){const {brief,...publicMarch}=world.summary(s,m);return publicMarch}
 const l=highest(s,'intel'),data={enemy:true,bearing:m.from?Math.atan2(m.from.x-s.map.me.x,m.from.y-s.map.me.y):null,start:m.start,end:m.end,scout:!!m.scout};
 const total=vals(m.army||{}).reduce((a,b)=>a+b,0);
 if(l>=10)data.approx=Math.ceil(total/10)*10;
 if(l>=20)data.army=Object.fromEntries(entry(m.army||{}).map(([k,n])=>[k,l>=C.max?n:null]));
 if(l>=20)Object.assign(data,{from:m.from,name:m.name});
 return data;
}
export function view(s){
 const m=metrics(s);
 const offers={},plans={},catalog={};
 for(const p of vals(s.sites)){
  plans[p.k]=plan(s,p.k);
  const b=type(p.k);
  if(prod[b])plans[p.k].output=rate(s,b,p.l);
  if(sources[b])catalog[p.k]=sources[b].map(u=>{
   const offer=recruit(s,p.k,u),space=m.space[u.kind];
   const funds=Math.min(...entry(offer.price).filter(([,v])=>v>0).map(([r,v])=>floor(s.res[r]/v)));
   offer.maxHire=offer.available?Math.max(0,Math.min(offer.batch,space.max-space.used,funds)):0;
   return offer;
  });
 }
 for(const {k,b,level} of all)if(!s.sites[k]&&!offers[b])offers[b]={...plan(s,k),level};
 return {...m,looted:s.lootLeft===0,now:s.t,sites:s.sites,demo:s.demo,hireLimit:s.demo?C.demoTime:null,radius:radius(s),blocked:C.blocked,plans,catalog,offers,builders:builders(s),builderUntil:s.builderUntil,
 limits:Object.fromEntries(kinds.filter(b=>b!=='gun').map(b=>{const list=all.filter(a=>a.b===b);return [b,[list.filter(a=>s.sites[a.k]).length,list.filter(a=>s.demo||a.level<=s.sites.hq.l).length,list.length]]})),
 res:s.res,army:s.army,wounded:s.wounded,safe:s.safe,healing:Object.fromEntries(units.map(u=>{
  const offer=treatment(u);
  return [u.id,{...offer,maxHeal:Math.min(s.wounded[u.id]||0,floor(s.res.food/offer.price.food))}];
 })),
 jobs:s.jobs.map(({helpers,...j})=>({...j,helps:helpers?.length})),log:s.log,tech:trees.map(k=>node(s,k)),branches,clan:s.clan,helpLimit:helpLimit(s),helpPoints:s.helpPoints||0,clanLimit:C.clanLimit,
 map:world.view(s),marches:s.marches.map(m=>detect(s,m)),reports:s.reports,bag:s.bag,steps:tasks(s),login:s.lastDay!==s.day,streak:s.streak,
 builderDays:C.builderDays,dailyGifts:C.dailyGifts,vip:vip(s),spent:s.spent,tokens:s.tokens,notify:s.notify,noticePrefs:s.noticePrefs||{},news:C.NEWS,
 shop:{movePrice:C.map.movePrice,moveDays:C.map.moveDays,steel:{packs:C.steel.packs},goods:resourcePacks(s),types:C.types,fees:C.fees,durations:C.durations,packs:C.packs,bonus:C.bonus,first:!s.paid,vip:C.vip},healOrder:s.healOrder||C.healOrder,shield:s.shield||0,graceUntil:s.graceUntil||0,newbie:!!s.newbie,seen:s.seen||{},turrets:[0,1,2,3].map(i=>turretPlan(s,i)),fence:{at:s.fence||[],slots:C.fence.slots,unlock:C.fence.unlock,one:fencePrice(s,1),bonus:Math.min(C.fence.cap,(s.fence||[]).length*C.fence.bonus),cap:C.fence.cap,base:C.fence.price,step:C.fence.growth},shields:C.shield,coach:s.coach||{skip:false,seen:[]},
 estimate:{band:C.map.equalBand,units:Object.fromEntries(units.map(u=>[u.id,[fightStat(s.tech,{[u.id]:1},0),fightStat(s.tech,{[u.id]:1},2)]]))},
 techRules:{levels:C.tech.levels,step:C.tech.bonus,vehicleHQ:C.unlock.factory[0],airHQ:C.unlock.hangar[0]},roster:units,steel:C.STEEL_ENABLED,max:C.max,protected:C.protected};
}
