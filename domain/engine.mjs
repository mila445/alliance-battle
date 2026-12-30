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
 [10460,'ГС-6',2,0,0,800,12,220],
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
// Командиры: вне найма и магазина, только из рулетки и событий. Места в казармах не занимают, живут в штабе.
// Сила задана в бойцах своего рода войск: [id, имя, чей, сколько, род, что добавить].
const commanders=[
 ['cmdtank','ТК-1 «Цербер»','10474',15,'vehicles'],
 ['cmdghost','Командир «Фурия»','night',150,'troops',10],
 ['cmdnuke','СБ-1 «Армагеддон»','10764',7,'air'],
 ['cmdstealth','НР-1 «Тень»','uav3',10,'scouts']
];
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
 clanLimit:60,clanPrice:100,emblems:10, // clanPrice — жетоны за создание альянса, вступление бесплатно
 // Друзья и альянс: пределы и паузы в миллисекундах.
 // Версия соглашения. Меняешь текст в terms.html — меняй дату, и игроки примут его заново.
 terms:'2026-12-23',
 social:{friends:20,askAgain:86400000,breakDelay:86400000,rejoin:86400000,leaderIdle:14*86400000,visitEvery:3*3600000,chatLength:200,chatKeep:100,chatPause:3000,foeDays:7,aidMax:3,aidHours:24},
 // Последний боец каждого рода войск возвращается из госпиталя сразу, но за жетоны: штук × цена, вверх до целого.
 healTokens:{night:.1,10474:5,10453:5,10764:5},
 // Командир гибнет редко: шанс = доля потерь боя × death (проигрыш — 10%, победа — от 0 до 10%, чем больше перевес, тем меньше).
 // Погибший ждёт выкупа в госпитале сколько угодно, heal — цена в жетонах за каждого.
 commander:{death:.2,heal:20,scoutBonus:.025,scoutCap:.25,until:4102444800000},
 // Рулетка. Включает и выключает её владелец в боте. Бесплатные прокруты — на 7-й день входа, шансы видны игроку.
 // sure — на каком прокруте без командира он выпадает точно. Призы: [предмет, сколько, шанс в %, ценность 0–3].
 // Сырьё: число — часы добычи игрока. squad — лучший боец рода войск, выпадает, если есть здание, где его нанимают.
 // Шансы закрытых призов достаются сырью, поэтому сумма всегда 100.
 // hq — с какого уровня штаба рулетка появляется у игрока.
 // gift — подарок при открытии рулетки. reward — сколько командиров даёт главный приз, какого именно, выбирает игрок.
 // lucky — «Час удачи»: владелец включает в боте, шанс на бойца unit поднимается до chance для всех и сразу виден в списке шансов.
 wheel:{lucky:{unit:'night',chance:50,ms:3600000},hq:1,gift:3,reward:5,free:10,packs:{1:50,3:150,10:500},sure:150,batch:10,
  // Чей командир: какое здание и какого уровня нужно.
  heroes:{cmdtank:['factory',1],cmdghost:['voenkomat',1],cmdnuke:['hangar',1],cmdstealth:['intel',1]},
  // pool — любой боец рода войск. Сколько штук — в pools, от слабого к сильному, каждый следующий реже предыдущего (fall).
  fall:.75,
  pools:{troops:{rifle:30,shield:20,mg:12,sniper:10,mortar:8,night:5},medics:{10446:10,10451:2,10453:1},
   vehicles:{10459:5,10460:5,10468:4,10467:4,10466:3,10465:3,10469:2,10470:2,10471:2,10473:1,10474:1},
   scouts:{drone1:10,drone2:8,drone3:6,drone4:4,drone5:3,uav1:2,uav2:1,uav3:1},
   air:Object.fromEntries(['10739','10740','10743','10738','10741','10742','10744','10761','10763','10764'].map(id=>['p'+id,1]))},
  prizes:[['cmd',5,.0001,3],['fuel',2,18.9999,0],['pool:troops',0,5,1],['any:3600',1,7,1],['energy',2,19,0],['pool:medics',0,2,1],['tokens',50,4,1],['any:28800',1,.8,2],['pool:vehicles',0,3,2],['any:300',3,11,0],
   ['steel',100,4.5,1],['pool:scouts',0,3,1],['tokens',250,.2,2],['food',2,19,0],['pool:air',0,1.2,2],['steel',500,.6,2],['tokens',100,.7,2]]},
 // Как часто сервер сверяет игрока с картой и общим списком, если ничего не изменилось.
 sync:{map:300000,list:300000,rank:60000},
 // Запуск включает только Кун: GitHub → Actions → «🚀 РУБИЛЬНИК». Боевой слот live1 пустой, тестовые базы (show2) лежат нетронутыми: выключить — вернуть их.
 LAUNCH:true,SHOWCASE:true,STEEL_ENABLED:true,MAINTENANCE:false,
 // Новость на экране «Новости»; перевод лежит в js/i18n.js. Сообщение владельца /news показывается вместо неё.
 NEWS:'Жетоны и сталь на карте теперь имеют вес: чтобы увезти всё, нужен отряд с грузом. На первом ярусе хватит пары грузовиков, на втором и третьем бери колонну. На карточке точки видно, сколько увезут твои войска и кого послать. Грузовик ГС-6 теперь везёт 800 вместо 300, а запасы в бункере больше не занимают склад.',
 // Приглашения: за каждого друга, доросшего до hq, each жетонов, не больше max друзей; steps — [друзей, боец, сколько].
 // Новогодний подарок на базе: стоит у всех со штабом hq, открывается 1 января по Киеву, один раз.
 // Ёлка на общей карте: раз в день случайный из трёх ресурсов.
 xtree:{n:1000},
 xmas:{hq:5,at:Date.UTC(2026,11,31,22),year:2027,tokens:100,steel:500,goods:5000,squad:['night',25]},
 invite:{hq:6,each:10,max:100,steps:[[25,'night',100],[50,'10743',10],[75,'10474',10],[100,'10764',5]]},
 schema:2,max:30,rps:5,perMinute:150,
 start,goods,prod,kinds,cycle,branches,sources,
 // Пачки ресурсов: доля текущей вместимости склада, цена в жетонах растёт со штабом (×2 с 10, ×4 с 20).
 peerMs:6000,
 resourcePacks:{share:[.2,.45,.85],price:[40,80,140],tiers:[[10,2],[20,4]]},collectDelay:60,builderDays:2,shieldIntro:320,
 // Награды сталью временно до карты.
 steel:{hq:10,daily:50,goal:200,packs:[[500,500],[2000,1800],[10000,8000]]},
 coachLevels:[5,7,10,20],
 hireTime:{troops:[25,60],vehicles:[60,180],air:[180,300],scouts:[25,60]},
 batch:{voenkomat:[20,10],factory:[4,2],hangar:[1,1],airMedic:[10,5],intel:[5,2]},
 // Разведка: защита цели = radar × (уровень радара)²; отношение сил открывает ресурсы, численность, состав; провал — потеря доли разведчиков.
 map:{
  reveal:1,demoNeighbors:false,window:60,growth:50,baseGap:8,near:12,dailyTokens:300,movePrice:10,moveDays:7,groups:[],
  size:200,secPerCoord:120,longest:43200,demoMarch:40,demoHold:120,npc:26,tiers:[10,20,30],
  centers:[[50,60],[140,70],[100,150]],baseRadius:[6,32],pointRadius:[8,48],gap:9,siteGap:15,tierGap:22,siteBase:10,approx:10,equalBand:.1,
  north:{r:30,margin:4},
  perResource:4,perToken:6.5,
  // Второй и третий ярус: пока игроков мало, точек всё равно не меньше этого, а дальше одна на троих.
  few:[null,{res:4,tokens:2,per:3},{res:4,tokens:2,per:3}],
  npcPower:100,neighbor:{res:5000,rifle:40,shield:20,factory:10,vehicle:3},
  hold:{res:10800,tokens:21600},loadMin:60,respawn:1800,depleted:.02,refill:{ms:43200000},
  haul:[15,8,8],
  // Сколько груза занимает один слиток и один жетон на точке своего яруса. Налёт на базу считает сталь как обычный груз.
  weight:{steel:[1,6,14],tokens:[10,40,100]},
  yields:[[600,30000,100],[1000,300000,150],[1500,1500000,200]].map(([steel,res,tokens])=>({steel,food:res,energy:res,fuel:res,tokens})),
  guardChance:1,variance:[.1,.4,.4],meet:60000,guardAttack:.5,loss:.5,
  // С какой доли полной охраны ярус начинается: штаб 11 и 21. К штабу 20 и 30 охрана растёт до полной.
  guardStart:[null,{rifle:.3,shield:.3,'10465':.1},{rifle:.32,shield:.32,'10473':.15}],
  guards:[{rifle:40,shield:20},{rifle:400,shield:200,'10465':20},{rifle:1500,shield:800,'10473':80}]
 },
 scout:{radar:20,reveal:[1,2,4],loss:.2},
 // Щиты: новичок 3 дня; в магазине 10 мин…неделя; 3 дня и неделя только за жетоны. Ставится только в полном покое.
 shield:{newbie:259200,durations:[600,3600,36000,86400,259200,604800],fees:[20,60,300,500,1200,2500]},
 // Атака базы: грабёж только вне бункера, не больше трети; анти-ферма по соотношению БМ.
 // Один и тот же нападающий грабит базу раз в 12 часов, все вместе уносят за сутки не больше 40% запасов вне бункера.
 raid:{againMs:43200000,dayShare:.4,earlyShare:1/6,earlyUntil:14,graceThreshold:.2,graceMs:14400000,retryMs:5000,waves:3,share:1/3,loss:.5,farm:[[.25,0],[.5,.25]]},
 // Турели: 4 гнезда на периметре, открываются при штабе 4/4/10/15, уровень не выше штаба.
 // Пулемётные вышки: 4 шт. (штаб 4/4/10/15), 100 защиты на 1 уровне и рост с уровнем, строятся сразу (без таймера), но дорого.
 // Гарнизон штаба: база без войск не беззащитна.
 garrison:[100,1.2],
 turret:{unlock:[4,4,10,15],attack:150,defense:100,growth:1.16,price:6000,priceGrowth:1.3,seconds:0},
 // Забор: 40 секций по периметру (позиции в долях периметра — после расширения базы забор едет вместе с краем).
 // Каждая следующая секция дороже; +0,375% к защите базы за секцию, потолок +15%. Не улучшается. Открывается со штабом 4.
 fence:{slots:40,unlock:4,price:1500,growth:1.08,bonus:.00375,cap:.15},
 // С госпиталем 30% потерь всегда ранены, медики поднимают долю до 60%. Раненых можно лечить сутки, потом они потеряны.
 // С этого времени отряды выходят по строгим правилам: не влезло на склад — пропало, без медиков в походе павшие гибнут насовсем.
 rules:{at:Date.UTC(2026,11,28,16)},
 medical:{base:2,growth:1.6,share:.3,maxFraction:.6,hours:24,discount:.3},
 // Сталь за юнит и узел исследования: от первого к последнему, «Кабан» отдельно.
 steelUnit:{vehicles:[50,200],air:[100,400],kaban:150},healDivisor:[4,3],recruitGrowth:1.1,
 pace:{earlyCost:.55,early:.35,middle:.9,late:1.12,output:1.15},
 timeNew:30,minBuild:30,unitScale:2,constructionFactor:.5,techCostGrowth:1.24,techTimeGrowth:1.36,
 progressGift:100,progressGrowth:1.25,longJob:[14400,86400],bonusEvery:5,goalGift:150,goalTokens:2,builderGoal:10,
 beginnerGift:{food:150,'any:60':1},dailyReward:{'march:60':1,fuel:300,energy:300,food:300,'any:60':1,tokens:2},
 startBag:{'any:60':2},boostMinute:60,
 unlock:{hq:[1],warehouse:[1,15],tank:[1,5,15,25],pump:[1,1,1,5,15,25],wind:[1,1,1,5,15,25],kitchen:[1,1,1,5,15,25],voenkomat:[1,5,15,25],barracks:[1,5,15],clan:[2],bunker:[3,15],gun:[4,4,10,15],intel:[5],hospital:[5],research:[7],factory:[10,15,25],range:[10,15,25],hangar:[20,25,30],airfield:[20,25]},
 // Новый облик складов и «Резервный склад» (warehouse:1, со штаба 15). Кун открыл всем 28.12.2026; назад не закрывать: у игроков уже стоят такие здания.
 depot:{open:true},
 starter:['hq','pump:0','wind:0','kitchen:0','warehouse','tank','voenkomat','barracks'],
 // Время в секундах до целевого уровня штаба.
 hqTime:[0,60,120,240,660,1920,3900,7920,15960,24300,32760,41460,50340,63660,77340,95580,114240,142200,179760,218100,275580,334260,394140,455220,517500,580980,704280,830040,958140,1209600],
 hqNeeds:Array.from({length:30},(_,i)=>i===0?[]:i<7?['warehouse']:['research',cycle[(i-7)%cycle.length]]),
 slots:{troops:['barracks',100,1.2],vehicles:['range',10,1.18],air:['airfield',6,1.18],scouts:['intel',20,1.15]},
 levels:{voenkomat:[1,3,4,5,7,9,10],factory:[10,11,12,13,14,15,16,17,18,19,20,12,14,18,22],hangar:[20],intel:[1,5,10,15,20]},
 price:{hq:1000,barracks:600,warehouse:800,voenkomat:800,bunker:800,factory:900,default:600,production:400},
 growth:{production:1.27,building:1.28},storage:[3000,1.28],tankStorage:[2000,1.237],output:[100,1.213],hide:[[1000,1.269],[10,1.267]],
 initial:2500,demoStock:5000000,demoTokens:5000,demoTime:30,
 vip:[100,200,400,750,1400,2500,4200,7000,10500,15000],vipBoost:.02,second:3,
 packs:[50,100,250,500,1000,2500,5000],bonus:[0,2,5,8,12,16,20],durations:[60,300,3600,28800,86400],fees:[2,7,70,480,1150],types:['any','build','research','troops','vehicles','air','heal','march'],
 daily:{collect:3,recruit:10,study:1,assist:1,upgrade:1,boost:1},
 tutorial:['pump2','rifles','hq','kitchen','warehouse','clan'],
 power:[10,0.5,50],rate:[2,10,10,4],maxHelp:[5,15],helpGift:[50,1.25,10],helpPart:.01,minHelp:60,
 tech:{labs:[5,15,25],row:3,tiers:3,levels:10,bonus:.01,price:90,seconds:45,
  // Что от чего зависит по смыслу: достаточно 3 уровней предыдущего пункта.
  parents:{economy:{storage:'food',tanks:'fuel',construction:'energy'},troops:{armor:'damage',speed:'damage',cargo:'march',beds:'armor'},vehicles:{armor:'damage',speed:'damage',cargo:'march'},air:{cargo:'damage',speed:'damage'}}},protected:.1,
 // Закрытых клеток нет: раньше здесь стояли помехи, их давно убрали, а клетки оставались красными без причины.
 blocked:[],
 // Ежедневный вход: дни 1–5 — часы добычи игрока, день 6 — сталь, день 7 — отряд и жетоны.
 dailyGifts:{hours:[2,2.5,3,3.5,4],share:.3,min:200,steel:[100,20],early:{'build:3600':2,'any:300':2},squadHours:6,tokens:20},
 // За все три задания дня. Щиты и ускорители из прежнего календаря живут здесь.
 dailyChain:[{'any:60':1,'shield:600':1},{'shield:3600':1},{'build:300':1,'any:300':1},{tokens:3},{'shield:36000':1},{'any:28800':1},{'shield:86400':1}]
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
const heroes=commanders.map(([id,name,like,n,kind,march=0])=>{
 const base=Object.values(sources).flat().find(u=>u.id===like);
 C.healTokens[id]=C.commander.heal;
 return {id,name,kind,commander:true,like:base.name,worth:n,vk:1,steel:0,seconds:0,treatmentBase:0,med:false,
  ...(base.scout?{scout:base.scout*n}:{}),stats:base.stats.map((v,i)=>i===3?march:v*n),cost:{food:0,fuel:0,energy:0}};
});
const units=[...Object.values(sources).flat(),...heroes],byId=Object.fromEntries(units.map(u=>[u.id,u]));
export const unitName=id=>byId[id]?.name||id;
const key=(b,i)=>i||Object.hasOwn(prod,b)?b+':'+i:b;
const type=k=>k.split(':')[0];
const all=kinds.filter(b=>b!=="gun").flatMap(b=>C.unlock[b].map((level,i)=>({k:key(b,i),b,level})));
// Резервный склад до открытия существует только у владельца: s.depot ставит server/worker.js.
export const depotSeen=s=>C.depot.open||!!s.depot;
const exists=(s,k)=>k!=='warehouse:1'||depotSeen(s);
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
// Свободна ли одна клетка с центром (x,z): внутри базы, без здания и помех.
export const vacant=(s,x,z)=>{const c=[x-.5,z-.5],n=radius(s);return c.every(v=>Number.isInteger(v)&&v>=-n&&v<n)&&!C.blocked.includes(String(c))&&!vals(s.sites).some(b=>cells(b).some(q=>String(q)===String(c)))};
function place(s,k,l,xy){
 const p={k,l,r:0,x:xy?.[0],z:xy?.[1]};
 if(!fits(s,p)){
  let ok=false;
  outer:for(let z=-5;z<5;z++)for(let x=-5;x<5;x++){p.x=x+.5;p.z=z+.5;if(fits(s,p)){ok=true;break outer}}
  if(!ok)throw Error('grid');
 }
 s.sites[k]=p;
}
// Забрать у владельца подаренный на пробу резервный склад (один раз). Начатое улучшение возвращает ресурсы.
export function depotTake(s){
 if(s.depotGift!==true)return false;const k='warehouse:1';s.depotGift='back';if(!s.sites[k])return false;
 for(const j of s.jobs)if(j.k===k)for(const [r,n] of entry(plan(s,k).price))s.res[r]+=n;
 s.jobs=s.jobs.filter(j=>j.k!==k);s.queue=(s.queue||[]).filter(q=>q.k!==k);delete s.sites[k];return true;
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
  // Что игрок уже видел (баннеры, новость, советы Майора). У старых игроков колесо и статуэтки считаем показанными.
  old.told??=['wheel','series:'+Date.UTC(2027,0,10,22)];
  old.turrets??=[0,0,0,0];old.towerAt??=[0,10,20,30];old.fence??=[];
  return old;
 }
 const s={schemaVersion:C.schema,demo,legacy:!!old,told:old?['wheel','series:'+Date.UTC(2027,0,10,22)]:[],t:old?.t??t,sites:{},res:{...stock(C.initial),...old?.res,steel:old?.res?.steel??0},army:{...old?.army},safe:old?.safe||{army:{},res:stock(0)},clan:old?.clan||null,wounded:old?.wounded||{},marches:[],reports:[],jobs:[],seq:0,tech:{},bag:{...C.startBag},tokens:demo?C.demoTokens:0,spent:0,stars:old?.stars||0,progress:{},claims:{},day:null,streak:0,notices:[],notify:true,receipts:{},orders:{},log:[],queue:[],hurt:[]};
 const small={warehouse:[-1.5,-1.5],'pump:0':[-1.5,1.5],'wind:0':[-2.5,-.5],'kitchen:0':[2.5,-1.5],tank:[1.5,2.5],voenkomat:[-2.5,2.5]};
 for(const {k,b} of [...all].sort((a,b)=>Number(!!start[b.k])-Number(!!start[a.k]))){
  const ix=Number(k.split(':')[1]||0);
  const l=Array.isArray(old?.lv[b])?old.lv[b][ix]:!ix&&old?.lv[b];
  if((demo&&(C.depot.open||k!=='warehouse:1'))||l||C.starter.includes(k))place(s,k,l||1,(demo||old?start:small)[k]||start[k]);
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
export const vip=s=>C.vip.filter(v=>s.spent>=v).length;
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
// Госпиталь удешевляет и ускоряет лечение до 30% на последнем уровне, наука «Полевая медицина» только ускоряет.
const care=l=>C.medical.discount*Math.max(0,l-1)/(C.max-1);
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
  if(!u.commander)space[u.kind].used+=total;
  const values=u.stats.map((v,i)=>v*(1+bonus(s,u.kind,['damage','armor','cargo','march'][i])));
  values.forEach((v,i)=>stats[i]+=v*active);
  might+=total*(values[0]+values[1])*C.power[1];
 }
 for(const j of s.jobs)if(j.op==='hire')space[j.type].used+=j.n;
 stats[3]=60*stats[3]/(100+stats[3]);
 return {income,caps,space,stats:stats.map(round),might:round(might),hide:{army:sum(s,'bunker',l=>hidden(l,1)),res:sum(s,'bunker',l=>hidden(l,0))}};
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
  const limit=caps[r];
  if(s.res[r]>=limit)continue;
  s.res[r]=Math.min(limit,s.res[r]+income[r]*(t-s.t)/3600000);
  if(s.res[r]>=limit)notify(s,r==='fuel'?'tank':'warehouse',t);
 }
 s.t=t;
}
function complete(s,j){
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
  for(const [id,n] of entry(j.list||{[j.id]:j.n})){s.wounded[id]-=n;count(s.army,id,n)}
 }else{
  count(s.tech,j.id);event(s,'study');gift(s,{energy:100,...(s.tech[j.id]===10?{'research:60':1}:{})});
 }
 s.log=[...s.log.slice(-39),{k:j.k,id:j.id,op:j.op,n:j.n||j.target||1,t:s.t}];
 notify(s,j.op,s.t);
}
// ---------- Раненые: сутки на лечение ----------
const treated=(s,id)=>s.jobs.reduce((n,j)=>n+(j.op==='heal'?(j.list||{[j.id]:j.n})[id]||0:0),0);
const waiting=(s,id)=>s.hurt.reduce((n,h)=>n+(h.id===id?h.n:0),0);
function injure(s,id,n,end=s.t+C.medical.hours*3600000){s.hurt.push({id,n,end})}
function expire(s,t){
 s.hurt??=[];
 // Раненые из прежних сохранений получают полный срок.
 for(const [id,n] of entry(s.wounded)){const extra=n-treated(s,id)-waiting(s,id);if(extra>0)injure(s,id,extra,t+C.medical.hours*3600000)}
 const dead=s.hurt.filter(h=>h.end<=t);if(!dead.length)return;
 s.hurt=s.hurt.filter(h=>h.end>t);
 const losses={};
 for(const h of dead){s.wounded[h.id]=Math.max(0,s.wounded[h.id]-h.n);count(losses,h.id,h.n)}
 s.reports=[...s.reports.slice(-19),{t,title:'Раненые потеряны',text:'Не вылечены за 24 часа',losses}];
}
// ---------- Очередь стройки ----------
function ahead(s,k){
 const sites={...s.sites};
 for(const j of [...s.jobs.filter(j=>j.op==='build'),...s.queue])if(sites[j.k])sites[j.k]={...sites[j.k],l:j.target};
 return plan({...s,sites},k);
}
const building=s=>s.jobs.filter(j=>j.type==='build').length;
// До штаба 10 в очередь входит на одну работу больше: кто заходит редко, не простаивает.
const queueSize=s=>builders(s)+(s.sites.hq.l<10?1:0);
function startQueue(s){
 for(const q of [...s.queue]){
  if(building(s)>=builders(s))return;
  const l=s.sites[q.k]?.l||0;
  if(l>=q.target){s.queue.splice(s.queue.indexOf(q),1);refund(s,q);continue}
  if(l+1!==q.target||s.jobs.some(j=>j.k===q.k))continue;
  const offer=plan(s,q.k);if(offer.need.length)continue;
  s.queue.splice(s.queue.indexOf(q),1);
  s.jobs.push({op:'build',type:'build',k:q.k,target:q.target,helpers:[],start:s.t,end:s.t+1000*offer.seconds,uid:q.uid});
 }
}
function refund(s,q){for(const [r,n] of entry(q.price))s.res[r]+=n}
export function settle(s,t){
 s.queue??=[];expire(s,s.t);
 world.ensure(s);
 for(;;){
  s.jobs.sort((a,b)=>a.end-b.end);
  const m=world.next(s),j=s.jobs[0];
  const end=Math.min(m?.end??Infinity,j?.end??Infinity);
  if(end>t)break;
  reset(s,end);accrue(s,end);
  expire(s,end);
  if(j?.end===end){complete(s,s.jobs.shift());startQueue(s);world.ensure(s)}
  else world.advance(s,m);
 }
 reset(s,t);accrue(s,t);expire(s,t);startQueue(s);
 wheelWelcome(s);
 // Режим показа: ресурсы, сталь и жетоны не кончаются.
 if(s.demo){for(const r of goods)s.res[r]=Math.max(s.res[r],C.demoStock);s.res.steel=Math.max(s.res.steel||0,C.demoStock);s.tokens=Math.max(s.tokens,C.demoTokens)}
}
// Resolve one side once, sharing the rescue budget across every unit type.
// Pass the actual marching army for an attack. Defenders exclude reserves and marches.
export const strictAt=t=>t>=C.rules.at;
export function battleLosses(s,losses,army=s.army,strict=false){
 const rows=entry(losses);
 for(const [id,n] of rows)check(own(byId,id)&&positive(n)&&n<=(army[id]||0));
 const points=medical.reduce((sum,u)=>sum+u.healing*(army[u.id]||0),0);
 const total=rows.reduce((sum,[id,n])=>sum+(byId[id].commander?0:n),0);
 // Без госпиталя раненых нет. Места в нём не ограничены, доля одинакова для всех видов войск.
 // В строгом походе спасают только медики: первая треть спасённых тоже зависит от них, одним медиком всех не вытащить.
 const each=points/Math.max(1,total),base=strict?Math.min(C.medical.share,each):C.medical.share;
 const share=highest(s,'hospital')?Math.min(C.medical.maxFraction,base+each):0;
 const saved=floor(total*share);
 let remaining=saved;
 const part=rows.filter(([id])=>!byId[id].commander).map(([id,n])=>[id,n,Math.min(remaining,floor(n*share))]);
 for(const row of part)remaining-=row[2];
 for(const row of part){const extra=Math.min(remaining,row[1]-row[2]);row[2]+=extra;remaining-=extra}
 s.hurt??=[];
 for(const [id,n] of rows)if(byId[id].commander){army[id]-=n;count(s.wounded,id,n);injure(s,id,n,C.commander.until)}
 for(const [id,n,wounded] of part){
  army[id]-=n;
  if(wounded){count(s.wounded,id,wounded);injure(s,id,wounded)}
 }
 return saved;
}
// Разведка цели: sent — {id:число} разведчиков из армии. Цель — состояние другой базы (или учебная).
export function scout(s,target,sent,t){
 const rows=entry(sent).filter(([,n])=>n>0);
 check(rows.length>0);
 for(const [id,n] of rows)check(own(byId,id)&&byId[id].scout&&positive(n)&&n<=(s.army[id]||0),'limit');
 const power=round(rows.reduce((p,[id,n])=>p+n*byId[id].scout,0)*(1+Math.min(C.commander.scoutCap,(sent.cmdstealth||0)*C.commander.scoutBonus)));
 const radar=Math.max(1,highest(target,'intel'));
 const defense=C.scout.radar*radar*radar,ratio=power/defense;
 const report={t,title:'Разведка',power,defense,ratio:Math.round(ratio*100)/100,scout:true};
 if(ratio<C.scout.reveal[0]){
  let lost=0;
  for(const [id,n] of rows)if(!byId[id].commander){const k=Math.max(1,floor(n*C.scout.loss));s.army[id]-=k;lost+=k}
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
  if(b==='hospital')return [round(100*care(v))];
  if(b==='bunker')return [hidden(v,0),hidden(v,1)];
  const kind=Object.keys(C.slots).find(kind=>C.slots[kind][0]===b);
  return [kind?maxSlots(kind,v):v*v*C.power[0]];
 }
 return {k,target,price,seconds,need:requirements(s,k),effect:effect(l),after:effect(target)};
}
const trees=Object.entries(branches).flatMap(([b,ids])=>ids.flatMap(id=>Array.from({length:C.tech.tiers},(_,tier)=>b+':'+id+':'+tier)));
function take(s,id,n){
 for(const h of s.hurt.filter(h=>h.id===id).sort((a,b)=>a.end-b.end)){const k=Math.min(n,h.n);h.n-=k;n-=k;if(!n)break}
 s.hurt=s.hurt.filter(h=>h.n>0);
}
function wardOf(s){
 const out={list:{},price:{food:0},seconds:0,n:0};
 for(const u of units){
  const n=own(C.healTokens,u.id)?0:waiting(s,u.id);if(!n)continue;
  const offer=treatment(s,u);out.list[u.id]=n;out.n+=n;out.seconds+=offer.seconds*n;out.price.food+=offer.price.food*n;
 }
 return out;
}
// Отряд встаёт в строй, если хватает мест в казармах, на полигоне или аэродроме.
function enlist(s,id,n){
 const u=own(byId,id)&&byId[id];if(!u||!unitOpen(s,u))return false;
 if(u.commander){count(s.army,id,n);return true}
 const space=metrics(s).space[u.kind];
 if(space.used+n>space.max)return false;
 count(s.army,id,n);return true;
}
function dailyGift(s,i){
 const G=C.dailyGifts,{income,caps}=metrics(s),h=s.sites.hq.l;
 if(i<5)return Object.fromEntries(goods.map(r=>[r,Math.max(10,round(Math.min(caps[r]*G.share,Math.max(G.min,income[r]*G.hours[i]))/10)*10)]));
 if(i===5)return h>=C.steel.hq&&C.STEEL_ENABLED?{steel:G.steel[0]+G.steel[1]*(h-C.steel.hq)}:{...G.early};
 // Самый сильный боец из старшего открытого рода войск, на несколько часов добычи, не больше одной партии найма.
 const b=['hangar','factory','voenkomat'].find(b=>highest(s,b));
 const level=highest(s,b),u=sources[b].filter(u=>u.vk<=level&&!u.med&&!u.scout&&u.stats[0]>0).sort((a,b)=>b.stats[0]-a.stats[0])[0];
 const spin=wheelReady(s)?{spin:C.wheel.free}:{};
 if(!u)return {tokens:G.tokens,...spin};
 const cost=vals(u.cost).reduce((a,b)=>a+b,0)*C.unitScale,[base,step]=C.batch[b];
 const n=Math.max(1,Math.min(base+step*level,floor(G.squadHours*vals(income).reduce((a,b)=>a+b,0)/cost)));
 return {tokens:G.tokens,...spin,squad:{id:u.id,n}};
}
// ---------- Рулетка ----------
// Где нанимают бойца и какой нужен уровень. Недоступный приз лежит в рюкзаке закрытым, пока игрок не построит здание.
export const wheelReady=s=>!!s.wheelOn&&(s.demo||s.sites.hq.l>=C.wheel.hq);
const homeOf=u=>C.wheel.heroes[u.id]||[Object.keys(sources).find(b=>sources[b].includes(u)),1];
const unitOpen=(s,u)=>{const [b,l]=homeOf(u);return s.demo||highest(s,b)>=l};
// Список упорядочен явно: ключи-числа объект сам пересортировал бы, поэтому порядок берём по силе из каталога.
const poolOf=kind=>{
 const own=C.wheel.pools[kind],order=[...units].filter(u=>own[u.id]||own['p'+u.id]);
 if(kind==='air')order.sort((a,b)=>C.aviation.findIndex(x=>x[0]===a.id)-C.aviation.findIndex(x=>x[0]===b.id));
 const total=order.reduce((a,_,i)=>a+C.wheel.fall**i,0);
 return order.map((u,i)=>({key:'squad:'+u.id,n:own[u.id]||own['p'+u.id],part:C.wheel.fall**i/total}));
};
const pools=Object.fromEntries(Object.keys(C.wheel.pools).map(k=>['pool:'+k,poolOf(k)]));
const luckyNow=s=>wheelReady(s)&&s.wheelLucky>s.t?s.wheelLucky:0;
// Час удачи: у бойца ровно chance процентов, командир не меняется, остальные призы сжимаются поровну, сумма остаётся 100.
function luckyPrizes(list){
 const L=C.wheel.lucky,key='squad:'+L.unit,home=list.find(p=>p.list?.some(q=>q.key===key)),was=home.list.find(q=>q.key===key).chance,fixed=list.find(p=>p.key==='cmd').chance,k=(100-L.chance-fixed)/(100-was-fixed);
 return list.map(p=>{
  if(p.key==='cmd')return p;
  if(!p.list)return {...p,chance:p.chance*k};
  const own=p.list.map(q=>({...q,chance:q.key===key?L.chance:q.chance*k}));
  return {...p,list:own,chance:own.reduce((a,q)=>a+q.chance,0)};
 });
}
function wheelPrizes(s){
 const list=usualPrizes(s);return luckyNow(s)?luckyPrizes(list):list;
}
function usualPrizes(s){
 const {income}=metrics(s);
 return C.wheel.prizes.map(([key,n,chance,tier])=>({key,n:goods.includes(key)?Math.max(200,round(income[key]*n/10)*10):n,chance,tier,...(pools[key]?{list:pools[key].map(({part,...p})=>({...p,chance:chance*part}))}:{})}));
}
export function spin(s,n,random=Math.random){
 check(positive(n)&&n<=C.wheel.batch&&s.bag.spin>=n,'spins');
 const W=s.wheel??={dry:0,seq:0},list=wheelPrizes(s),won=[],hero=list.findIndex(p=>p.key==='cmd');
 for(let i=0;i<n;i++){
  let x=random()*100,at=list.findIndex(p=>(x-=p.chance)<0);if(at<0)at=list.findIndex(p=>p.key==='food');
  if(W.dry+1>=C.wheel.sure)at=hero;
  const prize={at,key:list[at].key,n:list[at].n};
  // Главный приз: гарантия начинает отсчёт заново, командира игрок выберет сам, выбор ждёт его и после выхода из игры.
  if(at===hero){W.picks=(W.picks||0)+1;W.dry=0}else W.dry++;
  const pool=list[at].list;
  if(pool){let y=random()*list[at].chance;const p=pool.find(q=>(y-=q.chance)<0)||pool[0];prize.key=p.key;prize.n=p.n}
  // Нет здания или места — отряд ждёт в рюкзаке.
  if(prize.key!=='cmd'&&(!prize.key.startsWith('squad:')||!enlist(s,prize.key.slice(6),prize.n))){gift(s,{[prize.key]:prize.n});if(prize.key.startsWith('squad:'))prize.kept=true}
  won.push(prize);
 }
 s.bag.spin-=n;W.seq++;W.last=won;return won;
}
// Подарок при первом открытии рулетки.
export function wheelWelcome(s,force=false){if((force||wheelReady(s))&&!s.wheelGift){s.wheelGift=true;count(s.bag,'spin',C.wheel.gift)}}
function pick(s,id){
 check(s.wheel?.picks>0&&heroes.some(u=>u.id===id),'locked');
 s.wheel.picks--;const kept=!enlist(s,id,C.wheel.reward);
 if(kept)count(s.bag,'squad:'+id,C.wheel.reward);
 s.wheel.picked={id,kept};
}
// Кого советовать: род войск, который у игрока уже открыт, и командира, которых у него пока меньше.
function advise(s){
 const owned=u=>(s.army[u.id]||0)+(s.safe.army[u.id]||0)+(s.wounded[u.id]||0)+(s.bag['squad:'+u.id]||0)+s.marches.reduce((n,m)=>n+(m.enemy?0:m.army?.[u.id]||0),0);
 const order=['cmdnuke','cmdtank','cmdghost','cmdstealth'];
 return heroes.filter(u=>unitOpen(s,u)).sort((a,b)=>owned(a)-owned(b)||order.indexOf(a.id)-order.indexOf(b.id))[0]?.id;
}
function node(s,id){
 const [b,name,i]=id.split(':'),l=s.tech[id]||0,tier=Number(i);
 const required=C.tech.labs[tier],rank=tier*C.tech.levels+Math.min(C.tech.levels,l+1);
 // Следующая ступень — после 3 уровней прошлой, связанный пункт — после 3 уровней того, от чего он зависит. Начатое не закрывается.
 const parent=C.tech.parents[b][name];
 const sumOf=k=>Array.from({length:C.tech.tiers},(_,t)=>s.tech[b+':'+k+':'+t]||0).reduce((a,b)=>a+b,0);
 const wait=l?null:tier&&(s.tech[b+':'+name+':'+(tier-1)]||0)<C.tech.row?name:parent&&sumOf(parent)<C.tech.row?parent:null;
 // Техника ждёт танковый завод, авиация — ангар.
 const place=({vehicles:'factory',air:'hangar'})[b];
 const lock=l>=C.tech.levels?'max':place&&!highest(s,place)?'site':wait?'previous':s.demo?'':highest(s,'research')<required?'research':'';
 const current=bonus(s,b,name);
 const price=stock(round(C.tech.price*C.techCostGrowth**(rank-1)));
 if(C.STEEL_ENABLED&&['vehicles','air'].includes(b))price.steel=steelCost(b,(rank-1)/(C.tech.tiers*C.tech.levels-1));
 return {id,l,required,lock,wait,place,current,after:current+(lock==='max'?0:C.tech.bonus),price,seconds:time(s,C.tech.seconds*C.techTimeGrowth**(rank-1),'research')};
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
const treatment=(s,u)=>{
 const cut=1-care(highest(s,'hospital'));
 return {price:{food:Math.max(1,Math.ceil(cut*u.cost.food*C.unitScale/C.healDivisor[0]))},seconds:Math.max(1,Math.ceil(cut*(1-bonus(s,'troops','beds'))*u.treatmentBase*C.recruitGrowth**(u.vk-1)/C.healDivisor[1]))};
};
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
// Награда за друзей. Число засчитанных даёт общий реестр, база помнит, за скольких уже заплачено.
export function inviteClaim(s,done){
 const I=C.invite,got=s.invited||0,now=Math.min(I.max,floor(done)||0);
 check(now>got,'locked');
 const squads=I.steps.filter(([at])=>at>got&&at<=now).map(([,id,n])=>{const kept=!enlist(s,id,n);if(kept)count(s.bag,'squad:'+id,n);return {id,n,kept}});
 const tokens=(now-got)*I.each;s.tokens+=tokens;s.invited=now;
 s.inviteLast={n:now-got,tokens,squads};
}
export function spend(s,n){check(positive(n)&&s.tokens>=n,'tokens');s.tokens-=n;s.spent+=n}
function reserve(s,input){
 const {hide:cap,caps}=metrics(s);
 const safe={army:{},res:{}};
 for(const r of goods){
  let v=input?.res?.[r];const total=s.res[r]+s.safe.res[r];
  check(Number.isSafeInteger(v)&&v>=0&&v<=total&&v<=Math.max(cap.res,s.safe.res[r]),'limit');
  // Спрятанное на складе места не занимает, поэтому достать можно не больше, чем туда влезет. Остаток ждёт в бункере.
  v=Math.max(v,s.safe.res[r]-Math.max(0,floor(caps[r]-s.res[r])));
  safe.res[r]=v;
 }
 for(const {id} of units){
  const v=input?.army?.[id]??0;
  check(Number.isSafeInteger(v)&&v>=0&&v<=(s.army[id]||0)+(s.safe.army[id]||0),'limit');
  safe.army[id]=v;
 }
 // Командиры прячутся в бункер без ограничений и мест там не занимают.
 const total=o=>entry(o).reduce((a,[id,n])=>a+(byId[id]?.commander?0:n),0);
 check(total(safe.army)<=Math.max(cap.army,total(s.safe.army)),'limit');
 for(const r of goods)s.res[r]+=s.safe.res[r]-safe.res[r];
 for(const [id,n] of entry(safe.army))count(s.army,id,(s.safe.army[id]||0)-n);
 s.safe=safe;
}
export const helpLimit=s=>Math.min(C.maxHelp[1],C.maxHelp[0]+floor(Math.max(0,highest(s,'clan')-1)/2));
// Помощнику — немного ресурсов, до 10 раз в день.
export function assisted(s){
 event(s,'assist');
 if(s.assist?.day!==s.day)s.assist={day:s.day,n:0};
 if(s.assist.n++>=C.helpGift[2])return 0;
 const each=round(C.helpGift[0]*C.helpGift[1]**(s.sites.hq.l-1)/10)*10;
 gift(s,stock(each));return each;
}
export function help(s,job,ally,t){
 const j=s.jobs.find(j=>j.uid===job&&j.type==='build');
 if(!j||!ally||j.end<=t||j.helpers.includes(ally)||j.helpers.length>=helpLimit(s))return false;
 const end=j.end;
 j.helpers.push(ally);j.end=Math.max(t,j.end-Math.max(C.minHelp*1000,round((j.end-j.start)*C.helpPart)));
 const saved=Math.max(1,end-j.end);
 settle(s,t);return saved;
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
const world=region(C.map,{byId,fallen:(...a)=>fallen(...a),toll:(...a)=>toll(...a),bonus,metrics,battleLosses,check,scout,strictAt});
export const siteBattle=world.battle;
export const siteClash=world.clash;
export const projectTrip=(s,m)=>world.project(s,m);
export const basePower=s=>metrics(s).might;
export function act(s,a,t){
 const {op,k,id,n}=a;const site=own(s.sites,k)?s.sites[k]:null;
 if(op==='state'||op==='window')return;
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
 if(op==='heal'&&own(C.healTokens,id)){
  check(k==='hospital'&&site?.l,'locked');check(positive(n)&&n<=waiting(s,id),'limit');
  spend(s,Math.ceil(n*C.healTokens[id]-1e-9));take(s,id,n);s.wounded[id]-=n;count(s.army,id,n);return;
 }
 if(op==='move'||op==='build'||op==='hire'||op==='study'||op==='heal'){
  const spec=all.find(o=>o.k===k);check(spec&&(site||exists(s,k)),'locked');
  const b=spec.b;
  const p={k,x:a.x,z:a.z,r:a.r};
  if(op==='move'){
   check(site,'occupied');
   if(fits(s,p)){Object.assign(site,p);return}
   // Клетка занята зданием того же размера: меняем их местами. Уровни, работы и таймеры привязаны к зданию и не меняются.
   const other=vals(s.sites).find(q=>q.k!==k&&q.x===p.x&&q.z===p.z);
   check(other,'occupied');check(String(rect(k))===String(rect(other.k)),'size');
   check(Number.isInteger(p.r)&&p.r>=0&&p.r<=3,'occupied');
   [other.x,other.z]=[site.x,site.z];Object.assign(site,p);return;
  }
  check(!s.jobs.some(j=>j.k===k),'busy');
  let job={op,k,type:op},offer,amount=1;
  if(op==='build'){
   offer=plan(s,k);check(!offer.need.length,'locked');
   check(s.jobs.filter(j=>j.type==='build').length<builders(s),'builders');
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
     check(b==='hospital'&&n<=waiting(s,id),'limit');offer=treatment(s,u);take(s,id,n);
    }
   }
  }
  pay(s,offer.price,amount);
  if(!site)s.sites[k]={...p,l:0};
  if(op==='study')event(s,'studyStart');
  const seconds=op==='hire'?hireSeconds(offer,amount):offer.seconds*amount;
  const duration=op==='hire'&&s.demo?Math.min(C.demoTime,seconds):seconds;
  s.jobs.push({...job,start:t,end:t+1000*duration,uid:++s.seq});return;
 }
 if(op==='healAll'){
  // Все раненые одной работой: цена и время складываются.
  const spot=s.sites.hospital;check(spot?.l,'locked');check(!s.jobs.some(j=>j.k==='hospital'),'busy');
  const all=wardOf(s);check(all.n>0,'limit');
  pay(s,all.price);
  for(const [id,n] of entry(all.list))take(s,id,n);
  s.jobs.push({op:'heal',type:'heal',k:'hospital',id:Object.keys(all.list)[0],n:all.n,list:all.list,start:t,end:t+1000*all.seconds,uid:++s.seq});return;
 }
 if(op==='queue'){
  check(site,'locked');check(building(s)>=builders(s),'invalid');
  check(s.queue.length<queueSize(s)&&!s.queue.some(q=>q.k===k),'busy');
  const offer=ahead(s,k);check(!offer.need.length,'locked');
  pay(s,offer.price);s.queue.push({uid:++s.seq,k,target:offer.target,price:offer.price});return;
 }
 // Очистить историю: пропадают только отчёты, отряды в пути не трогаем.
 if(op==='forget'){s.reports=[];return}
 if(op==='unqueue'){
  const i=s.queue.findIndex(q=>q.uid===a.uid);check(i>=0,'locked');
  refund(s,s.queue.splice(i,1)[0]);return;
 }
 if(op==='reserve'){reserve(s,a.choice);return}
 if(op==='release'){reserve(s,{res:stock(0)});return}
 if(op==='collect'){check(t>=(s.collectAt||0),'busy');event(s,'collect');s.collectAt=t+C.collectDelay*1000;return}
 if(op==='claim'){
  const task=tasks(s).find(x=>x.id===id);check(task?.done&&!task.claimed,'locked');
  if(task.key){s.daily.claimed.push(task.key);if(s.daily.claimed.length===s.daily.tasks.length)gift(s,C.dailyChain[s.day%7])}else if(task.goal)s.goal=task.goal;else s.claims[id]=true;
  gift(s,task.reward);return;
 }
 if(op==='login'){
  check(s.lastDay!==s.day,'claimed');
  s.streak=s.streak%7+1;s.lastDay=s.day;
  const {squad,...items}=dailyGift(s,s.streak-1);gift(s,items);
  if(squad&&!enlist(s,squad.id,squad.n))count(s.bag,'squad:'+squad.id,squad.n);
  return;
 }
 if(op==='xtree'){
  check(s.xtree?.day!==s.day,'claimed');
  const r=goods[Math.min(goods.length-1,floor(Math.random()*goods.length))],n=C.xtree.n,kept=metrics(s).caps[r]-Math.ceil(s.res[r])<n;
  // На складе нет места — подарок ждёт в рюкзаке.
  if(kept)gift(s,{[r]:n});else s.res[r]+=n;
  s.xtree={day:s.day,r,n,kept};return;
 }
 if(op==='xmas'){
  const X=C.xmas;check(s.sites.hq.l>=X.hq,'locked');check(t>=X.at,'early');check(s.xmas?.year!==X.year,'claimed');
  const [id,n]=X.squad,kept=!enlist(s,id,n);if(kept)count(s.bag,'squad:'+id,n);
  // Припасы кладём в рюкзак: на складе они могли бы не поместиться и пропасть.
  s.tokens+=X.tokens;s.res.steel+=X.steel;gift(s,stock(X.goods));s.xmas={year:X.year,t,kept};return;
 }
 if(op==='spin'){spin(s,n);return}
 if(op==='pick'){pick(s,id);return}
 if(op==='spins'){const k=n??10,price=positive(k)&&C.wheel.packs[k];check(price);spend(s,price);count(s.bag,'spin',k);return}
 if(op==='open'){
  check(own(s.bag,id)&&positive(n)&&s.bag[id]>=n);
  let used=n;
  if(goods.includes(id)){
   used=Math.min(n,Math.max(0,metrics(s).caps[id]-Math.ceil(s.res[id])));
   check(used>0,'full');s.res[id]+=used;
  }else if(id==='steel'&&C.STEEL_ENABLED)s.res.steel+=n;
  else if(id==='tokens')s.tokens+=n;
  else if(id.startsWith('squad:')&&own(byId,id.slice(6))&&!unitOpen(s,byId[id.slice(6)]))check(false,'closed');
  else if(id.startsWith('squad:'))check(enlist(s,id.slice(6),n),'full');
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
 if(op==='told'){
  const keys=a.keys;check(Array.isArray(keys)&&keys.length>0&&keys.length<=120&&keys.every(k=>typeof k==='string'&&/^[a-z]{1,8}(:[\w-]{1,20})?$/.test(k)));
  // Новость, час удачи и серия статуэток: помним только последнюю.
  for(const k of keys){const one=/^(news|lucky|series):/.exec(k)?.[0];s.told=[...s.told.filter(x=>x!==k&&!(one&&x.startsWith(one))),k].slice(-160)}
  return;
 }
 if(op==='notify'){s.notify=!!a.enabled;if(!s.notify)s.notices=[];return}
 if(op==='mute'){
  check(['build','army','full','attack','friend','invite','streak'].includes(id));
  const set=new Set(s.mute||[]);if(a.enabled)set.delete(id);else set.add(id);s.mute=[...set];return;
 }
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
// Враждуем неделю после последней атаки в любую сторону.
export function foe(s,pid,t){s.foes={...Object.fromEntries(entry(s.foes||{}).filter(([,at])=>at>t-C.social.foeDays*dayMs)),[pid]:t}}
// Подкрепление другу: войско уходит, стоит у него и само возвращается.
export function aidStart(s,a,t,target){
 check(target&&target.id!==s.pid,'locked');
 const army={};
 for(const [id,n] of entry(a.army||{})){
  if(!n)continue;
  check(own(byId,id)&&!byId[id].scout&&Number.isSafeInteger(n)&&n>0&&n<=(s.army[id]||0),'limit');army[id]=n;
 }
 check(Object.keys(army).length,'limit');
 const sec=Math.max(1,Math.ceil(Math.min(s.demo?C.map.demoMarch:C.map.longest,Math.hypot(target.x-s.map.me.x,target.y-s.map.me.y)*C.map.secPerCoord*(1-metrics(s).stats[3]/100))));
 for(const [id,n] of entry(army))s.army[id]-=n;
 const m={uid:++s.seq,kind:'aid',...(strictAt(t)?{strict:true}:{}),target:target.id,name:target.name,at:{x:target.x,y:target.y},army,tech:{...s.tech},eta:sec,start:t,end:t+sec*1000};
 s.marches.push(m);return m;
}
// Отряд вернулся в подчинение владельца: потери считаются у него, раненые едут в его госпиталь.
export function aidEnd(s,m,left,t){
 if(left){
  const losses=Object.fromEntries(entry(m.army).map(([id,n])=>[id,n-(left[id]||0)]).filter(([,n])=>n>0));
  if(Object.keys(losses).length){
   const saved=battleLosses(s,losses,m.army,m.strict);
   s.reports=[...s.reports.slice(-19),{t,title:'Подкрепление · '+m.name,text:'спасено '+saved,losses,saved}];
  }
  m.army=Object.fromEntries(entry(m.army).filter(([,n])=>n>0));
 }
 if(!Object.keys(m.army).length){s.marches=s.marches.filter(x=>x!==m);return}
 Object.assign(m,{kind:'return',start:t,end:t+m.eta*1000,recalled:true,type:null});
}
export function raidStart(s,a,t,target){
 check(target&&target.id!==s.pid,'locked');
 check(!(target.shield>t||target.graceUntil>t),'shield');
 check(!(s.raidAt?.[target.id]>t-C.raid.againMs),'again');
 // Не больше трёх отрядов сразу к одной базе: иначе одиночными бойцами можно вечно держать соседа под тревогой без щита.
 check(s.marches.filter(m=>m.kind==='raid'&&m.target===target.id).length<C.raid.waves,'waves');
 const army={};
 for(const [id,n] of entry(a.army||{})){
  if(!n)continue;
  check(own(byId,id)&&(!byId[id].scout||byId[id].commander)&&Number.isSafeInteger(n)&&n>0&&n<=(s.army[id]||0),'limit');army[id]=n;
 }
 check(Object.keys(army).length&&entry(army).some(([id])=>!byId[id].med&&!byId[id].scout),'limit');
 s.shield=0;s.newbie=false;foe(s,target.id,t);
 const sec=Math.max(1,Math.ceil(Math.min(s.demo?C.map.demoMarch:C.map.longest,Math.hypot(target.x-s.map.me.x,target.y-s.map.me.y)*C.map.secPerCoord*(1-metrics(s).stats[3]/100))));
 for(const [id,n] of entry(army))s.army[id]-=n;
 const m={uid:++s.seq,kind:'raid',...(strictAt(t)?{strict:true}:{}),target:target.id,name:target.name,...(target.photo?{photo:target.photo}:{}),at:{x:target.x,y:target.y},army,tech:{...s.tech},might:metrics(s).might,eta:sec,start:t,end:t+sec*1000};
 s.marches.push(m);return m;
}
// Защитник считает бой у себя: армия дома + турели против отряда. Добыча — треть того, что вне бункера.
export function resistance(s){
 const base=curve(C.garrison,s.sites.hq?.l||1)+fightStat(s.tech,s.army,1)+fightStat(s.tech,s.army,0)/2+(s.turrets||[]).reduce((n,l,i)=>{
  const gun=turretPlan(s,i);return n+gun.defense+gun.attack/2;
 },0);
 const guests=(s.aid||[]).reduce((n,g)=>n+fightStat(g.tech,g.army,1)+fightStat(g.tech,g.army,0)/2,0);
 return (base+guests)*(1+Math.min(C.fence.cap,(s.fence||[]).length*C.fence.bonus));
}
// Потери вниз до целого, у командиров — шанс на каждого. seed нужен там, где бой просчитывают заранее и потом повторяют.
// Проиграл — без потерь не уходят: половина от одного бойца округлялась до нуля, и одиночек слали без риска.
// Командир гибнет только по своему редкому правилу.
function toll(army,losses){
 if(!Object.keys(losses).length){const id=entry(army).filter(([id,n])=>n>0&&!byId[id]?.commander).sort((a,b)=>b[1]-a[1])[0]?.[0];if(id)losses[id]=1}
 return losses;
}
function fallen(id,n,f,seed){
 if(!byId[id]?.commander)return floor(n*f);
 let x=floor((seed??Math.random())*4294967296)^[...id].reduce((a,c)=>Math.imul(a,31)+c.charCodeAt(0)|0,7),dead=0;
 for(let i=0;i<n;i++){
  x=x+0x6D2B79F5|0;let y=Math.imul(x^x>>>15,1|x);y=y+Math.imul(y^y>>>7,61|y)^y;
  if(((y^y>>>14)>>>0)/4294967296<f*C.commander.death)dead++;
 }
 return dead;
}
export function defend(s,raid,t){
 s.raided??={};if(raid.from)foe(s,raid.from,t);
 const key=raid.from+':'+raid.uid;
 if(s.raided[key])return s.raided[key];
 let result;
 if(s.shield>t||s.graceUntil>t)result={shielded:true};
 else{
  const A=fightStat(raid.tech||{},raid.army,0);
  const D=resistance(s);
  const win=A>D,R=C.raid;
  const own=win?Math.min(R.loss,R.loss*D/(A||1)):R.loss,theirs=win?R.loss:Math.min(R.loss,R.loss*A/(D||1));
  const cut=(army,f)=>Object.fromEntries(entry(army).map(([id,n])=>[id,fallen(id,n,f)]).filter(([,n])=>n>0));
  const attackerLosses=win?cut(raid.army,own):toll(raid.army,cut(raid.army,own)),defenderLosses=cut(s.army,theirs);
  const saved=Object.keys(defenderLosses).length?battleLosses(s,defenderLosses):0;
  for(const g of s.aid||[])for(const [id,n] of entry(cut(g.army,theirs)))g.army[id]-=n;
  const survivors=Object.fromEntries(entry(raid.army).map(([id,n])=>[id,n-(attackerLosses[id]||0)]).filter(([,n])=>n>0));
  let loot={},reason='';
  if(win){
   const ratio=metrics(s).might/(raid.might||1),farm=R.farm.find(([limit])=>ratio<limit);
   const factor=farm?farm[1]:1;
   const cargo=fightStat(raid.tech||{},survivors,2);
   const age=s.registeredAt==null?Infinity:t-s.registeredAt;
   const share=age>=3*dayMs&&age<R.earlyUntil*dayMs?R.earlyShare:R.share;
   const resources=['fuel','energy','food','steel'];
   const stock=resources.reduce((n,r)=>n+(s.res[r]||0),0);
   const want=Object.fromEntries(resources.map(r=>[r,floor((s.res[r]||0)*share*factor)]));
   if(!s.plunder||t-s.plunder.start>=dayMs)s.plunder={start:t,base:stock,taken:0};
   const P=s.plunder,left=Math.max(0,floor(P.base*R.dayShare-P.taken));
   s.raidLog=Object.fromEntries(entry(s.raidLog||{}).filter(([,at])=>at>t-R.againMs));
   const again=s.raidLog[raid.from]>0,total=vals(want).reduce((a,b)=>a+b,0);
   const allowed=again?0:Math.min(cargo,left),k=total>allowed?allowed/total:1;
   reason=again?'Эту базу вы уже грабили за последние 12 часов':left<total&&left<=cargo?'База уже разграблена за сутки':farm?'Противник намного слабее':cargo<total?'Груз ограничен отрядом':'';
   loot=Object.fromEntries(entry(want).map(([r,n])=>[r,floor(n*k)]).filter(([,n])=>n>0));
   for(const [r,n] of entry(loot)){s.res[r]-=n;P.taken+=n}
   if(entry(loot).length)s.raidLog[raid.from]=t;
   if(P.taken>=P.base*R.dayShare*.98)s.dryUntil=P.start+dayMs;
   if(stock>0&&vals(loot).reduce((a,b)=>a+b,0)>=stock*R.graceThreshold)s.graceUntil=t+R.graceMs;
  }
  result={win,reason,attack:round(A),defense:round(D),attackerLosses,defenderLosses,saved,survivors,loot};
  s.reports=[...s.reports.slice(-19),{t,key:'Атака на базу',title:'Атака на базу · '+raid.name,text:(win?'Оборона прорвана':'Атака отбита')+' · '+round(A)+' / '+round(D)+(Object.keys(loot).length?' · потеряно '+entry(loot).map(([r,n])=>r+' '+n).join(' '):''),killed:attackerLosses,raid:true,foe:{name:raid.name,...(raid.photo?{photo:raid.photo}:{})},defense:true,win:!win,loot,saved,losses:defenderLosses}];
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
 const losses=result.attackerLosses||{},sent={...m.army};
 const saved=Object.keys(losses).length?battleLosses(s,losses,m.army,m.strict):0;
 m.army=Object.fromEntries(entry(m.army).filter(([,n])=>n>0));
 if(result.win)s.raidAt={...Object.fromEntries(entry(s.raidAt||{}).filter(([,at])=>at>t-C.raid.againMs)),[m.target]:t};
 s.reports=[...s.reports.slice(-19),{t,note:result.reason||'',title:(result.win?'Победа':'Поражение')+' · '+m.name,text:result.attack+' / '+result.defense+' · спасено '+saved+(Object.keys(result.loot||{}).length?' · добыча '+entry(result.loot).map(([r,n])=>r+' '+n).join(' '):''),win:result.win,loot:result.loot,saved,losses,killed:result.defenderLosses||{},sent,raid:true,foe:{name:m.name,...(m.photo?{photo:m.photo}:{})}}];
 if(!Object.keys(m.army).length){s.marches=s.marches.filter(x=>x!==m);return}
 Object.assign(m,{kind:'return',start:t,end:t+m.eta*1000,raidLoot:result.loot||{}});
}
function detect(s,m){
 if(!m.enemy){const {brief,luck,...publicMarch}=world.summary(s,m);return publicMarch}
 const l=highest(s,'intel'),data={enemy:true,bearing:m.from?Math.atan2(m.from.x-s.map.me.x,m.from.y-s.map.me.y):null,start:m.start,end:m.end,scout:!!m.scout};
 const total=vals(m.army||{}).reduce((a,b)=>a+b,0);
 // «Тень» прячет размер отряда от радара.
 if(m.hidden)return {...data,hidden:true};
 if(l>=10)data.approx=Math.ceil(total/10)*10;
 if(l>=20)data.army=Object.fromEntries(entry(m.army||{}).map(([k,n])=>[k,l>=C.max?n:null]));
 if(l>=20)Object.assign(data,{from:m.from,name:m.name,photo:m.photo});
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
 for(const {k,b,level} of all)if(!s.sites[k]&&!offers[b]&&exists(s,k))offers[b]={...plan(s,k),level};
 return {...m,now:s.t,...(depotSeen(s)?{depot:true}:{}),strict:strictAt(s.t),xtree:s.xtree?.day===s.day?{taken:true,...s.xtree}:{n:C.xtree.n},xmas:s.sites.hq?.l>=C.xmas.hq?{...C.xmas,taken:s.xmas?.year===C.xmas.year,kept:!!s.xmas?.kept}:null,sites:s.sites,demo:s.demo,hireLimit:s.demo?C.demoTime:null,radius:radius(s),blocked:C.blocked,plans,catalog,offers,builders:builders(s),builderUntil:s.builderUntil,
 limits:Object.fromEntries(kinds.filter(b=>b!=='gun').map(b=>{const list=all.filter(a=>a.b===b&&(s.sites[a.k]||exists(s,a.k)));return [b,[list.filter(a=>s.sites[a.k]).length,list.filter(a=>s.demo||a.level<=s.sites.hq.l).length,list.length]]})),
 res:s.res,army:s.army,wounded:s.wounded,safe:s.safe,healing:Object.fromEntries(units.map(u=>{
  const offer=treatment(s,u),rate=C.healTokens[u.id];
  if(rate)return [u.id,{tokens:rate,price:{tokens:rate},seconds:0,maxHeal:Math.min(waiting(s,u.id),floor(s.tokens/rate+1e-9))}];
  return [u.id,{...offer,maxHeal:Math.min(waiting(s,u.id),floor(s.res.food/offer.price.food))}];
 })),
 foes:s.foes||{},aid:(s.aid||[]).map(({tech,...g})=>g),helpLimit:helpLimit(s),ward:wardOf(s),hurt:s.hurt||[],queue:(s.queue||[]).map(q=>({...q})),nextPlans:building(s)>=builders(s)&&(s.queue||[]).length<queueSize(s)?Object.fromEntries(Object.keys(s.sites).filter(k=>!s.queue?.some(q=>q.k===k)).map(k=>[k,ahead(s,k)])):{},defense:round(resistance(s)),raidAt:s.raidAt||{},againMs:C.raid.againMs,dailyBonus:C.dailyChain[s.day%7],
 jobs:s.jobs.map(({helpers,...j})=>({...j,helps:helpers?.length})),log:s.log,tech:trees.map(k=>node(s,k)),branches,clan:s.clan,clanPrice:C.clanPrice,clanLimit:C.clanLimit,
 map:world.view(s),marches:s.marches.map(m=>detect(s,m)),reports:s.reports,bag:s.bag,steps:tasks(s),login:s.lastDay!==s.day,streak:s.streak,
 builderDays:C.builderDays,dailyGifts:Array.from({length:7},(_,i)=>dailyGift(s,i)),vip:vip(s),vipGives:{speed:C.vipBoost,builder:C.second},spent:s.spent,tokens:s.tokens,notify:s.notify,mute:s.mute||[],news:C.NEWS,told:s.told,invite:{...C.invite,got:s.invited||0,last:s.inviteLast},
 wheel:{open:wheelReady(s),sale:!!s.wheelSale,lucky:luckyNow(s)&&{until:luckyNow(s),unit:C.wheel.lucky.unit,chance:C.wheel.lucky.chance},have:s.bag.spin||0,dry:s.wheel?.dry||0,seq:s.wheel?.seq||0,last:s.wheel?.last||[],picks:s.wheel?.picks||0,picked:s.wheel?.picked||null,reward:C.wheel.reward,advice:advise(s),free:C.wheel.free,pack:10,price:C.wheel.packs[10],packs:C.wheel.packs,sure:C.wheel.sure,batch:C.wheel.batch,prizes:wheelPrizes(s)},
 closed:Object.fromEntries(units.filter(u=>!unitOpen(s,u)).map(u=>[u.id,homeOf(u)])),
 shop:{movePrice:C.map.movePrice,moveDays:C.map.moveDays,steel:{packs:C.steel.packs},goods:resourcePacks(s),types:C.types,fees:C.fees,durations:C.durations,packs:C.packs,bonus:C.bonus,first:!s.doubled,vip:C.vip},shield:s.shield||0,graceUntil:s.graceUntil||0,newbie:!!s.newbie,seen:s.seen||{},turrets:[0,1,2,3].map(i=>turretPlan(s,i)),fence:{at:s.fence||[],slots:C.fence.slots,unlock:C.fence.unlock,one:fencePrice(s,1),bonus:Math.min(C.fence.cap,(s.fence||[]).length*C.fence.bonus),cap:C.fence.cap,base:C.fence.price,step:C.fence.growth},shields:C.shield,coach:s.coach||{skip:false,seen:[]},
 percent:Object.fromEntries(['troops','vehicles','air'].map(k=>[k,['damage','armor','cargo'].map(x=>round(bonus(s,k,x)*100))])),
 estimate:{band:C.map.equalBand,loss:[C.map.loss,C.raid.loss],haul:C.map.haul,weight:C.map.weight,day:C.map.dailyTokens,today:Math.max(0,C.map.dailyTokens-(s.mapTokens?.amount||0)),units:Object.fromEntries(units.map(u=>[u.id,[fightStat(s.tech,{[u.id]:1},0),fightStat(s.tech,{[u.id]:1},2),fightStat(s.tech,{[u.id]:1},1)]]))},
 techRules:{levels:C.tech.levels,step:C.tech.bonus,row:C.tech.row,vehicleHQ:C.unlock.factory[0],airHQ:C.unlock.hangar[0]},roster:units,steel:C.STEEL_ENABLED,max:C.max,protected:C.protected};
}
