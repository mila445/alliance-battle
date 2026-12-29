import {art} from '../js/insignia.js';
import {tr,lang,languages,selectLanguage,choose,dictionary} from '../js/i18n.js';
assert.equal(choose(null,'uk-UA'),'uk');
assert.equal(choose('en','uk-UA'),'en');
assert.equal(choose(null,'it'),'en');assert.equal(choose(null,undefined),'ru');
for(const pair of Object.values(dictionary))assert(pair.length===2&&pair.every(Boolean));
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {CONFIG,migrate,view,settle} from '../domain/engine.mjs';
// Rendering only, no WebGL or connection. Worker and real browser have separate tests.
let source=fs.readFileSync(new URL('../js/command.js',import.meta.url),'utf8');
Object.assign(globalThis,await import('../js/wheel.js'),await import('../js/power.js'),await import('../js/invite.js'),await import('../js/vip.js'),await import('../js/battle.js'));
globalThis.autoLevel=()=>'high';globalThis.vipPick=null;
globalThis.voiced={ru:[],uk:[],en:['hello']};
const section=(from,to)=>source.slice(source.indexOf(from),source.indexOf(to,source.indexOf(from)));
const run=new Function('art','volume','quality','audible','tr','lang','languages','s','page','tab','picture','clock',
 section('const plain=', 'let guest=')+
 section('const mustered=', 'const channel=')+
 section('function details(', 'let closing')+
 section('function shown(', 'function counter(')+
 'return content();');
// «Улучшить» в окне здания запускает стройку сразу, а не режим установки.
assert.match(source,/op==='build'&&!s\.sites\[id\]\?\.l/);
CONFIG.map.demoNeighbors=true;
for(const code of Object.keys(languages))for(const demo of [true,false]){
 selectLanguage(code);
 const state=migrate(null,Date.now(),demo);
 settle(state,state.t);
 const s={...view(state),pid:'test',name:'test'};
 function test(page,tab=''){
  const html=run(art,{music:80,fx:70,ui:65,voice:70},"auto",true,tr,lang,languages,s,page,tab,u=>u.id,()=>s.now);
  if(lang==='en')assert.doesNotMatch(html.replace(/Русский|Українська/g,''),/[а-яё]/i,page+' '+tab);
  assert(html.length>0&&!/NaN|undefined|\[object Object\]/.test(html),page+' '+tab);
  return html;
 }
 for(const k of Object.keys(s.sites))test(k);
 if(!demo){
  assert.match(test('barracks'),/data-c="go hq"/);
  s.plans.hq.need=['warehouse'];assert.match(test('hq'),/data-c="go warehouse"/);
  s.plans.hq.need=['max'];assert(test('hq').includes(tr('Максимальный уровень')));
 }
 for(const k of ['sites','login','tasks','bag','profile','news','shop','army','rank','alliances','hammer','walls','comrades'])test(k);
 assert.match(test('hammer'),/data-c="move"/);assert.match(test('hammer'),/strip walls/);
 assert.match(test('shop','shields'),/buy shield:604800/);assert.match(test("walls"),/data-thumb="tower"/);assert.match(test("walls"),/data-thumb="fence"/);assert.match(test('hammer','walls'),/strip build/);
 assert(test('tasks').includes('class="more"'));assert(test('hq').includes('class="more"'));
 assert.match(test("profile"),/data-c="go vip"/);assert.match(test("vip"),/VIP 1 /);assert.equal((test("vip").match(/vipLook/g)).length,s.shop.vip.length+1);
 assert.match(test('voenkomat','hire'),/class="price".*class="crest fuel"/);
 assert.match(test('shop','speedups'),/buy troops:300/);
 assert.match(test('shop','goods'),/buy fuel/);
 s.bag.food=3;assert.match(test('bag','food'),/open food/);
 for(const k of Object.keys(s.catalog))test(k,'hire');
 assert.match(test('shop','goods'),/buy steel/);
 assert(test('voenkomat','medical').includes(' '+(s.strict?4:2)+' '+tr('бойцов')));
 assert(test('tasks').includes('class="price"'));
 s.jobs.push({uid:91,k:'hq',op:'build',type:'build',start:s.now,end:s.now+60000});
 assert.match(test('hq'),/boost any:60 91/);
 assert.doesNotMatch(test('hq'),/boost tokens/);
 s.bag['any:60']=0;
 assert.match(test('hq'),/data-c="speedShop build"/);
 assert.match(test('shop','goods'),/buy fuel 2/);assert.match(test('shop','goods'),/buy steel 2/);
 assert.match(test('shop','speedups'),/buy march:86400/);
 if(!demo){assert.match(test('sites'),/go look:/);assert(test('look:hangar').length)}
 s.jobs.pop();
 s.ward={n:5,list:{rifle:5},price:{food:100},seconds:50};s.hurt=[{id:'rifle',n:5,end:s.now+1000}];
 if(s.sites.hospital)assert.match(test('hospital','wounded'),/healAll/);
 s.ward={n:0,list:{},price:{food:0},seconds:0};s.hurt=[];
 if(demo){
  const hangar=test('hangar');
  assert.match(hangar,/tab rotor/);
  assert.equal((test('hangar','hire').match(/class="unit /g)||[]).length,9);
  assert.match(test('hangar','hire'),/002/);
  assert.match(test('hangar','rotor'),/hire 10738/);
  assert.match(test('factory','scouts'),/hire uav1/);assert.doesNotMatch(test('factory','hire'),/hire uav1/);assert.match(test('factory','scouts'),/tab scouts/);assert.match(test('intel','hire'),/uavs factory/);
  assert.match(test('hangar','medical'),/hire 10453/);
  assert.doesNotMatch(test('hangar','medical'),/hire 107/);
  assert.equal((test('alliances').match(/class="badge"/g)||[]).length,10);
  assert(test('voenkomat','hire').includes('carousel'));
  assert(test('intel','marches').includes(tr('Маршей нет')));
  assert.match(test('intel','hire'),/data-c="scout"/);assert.match(test('intel'),/tab marches/);
  for(const p of s.map.points){
   if(p.owner)p.owner="Falcon-11";
   const card=test('region:'+p.id);
   assert(card.includes(tr('Время захвата'))&&!card.includes('data-c="march '));
  }
  s.army.rifle=20;s.army.drone1=4;
  const id=s.map.points[0].id;
  assert.match(test('region:scan:'+id),/recon /);
  assert.match(test('region:attack:'+id),/id="forecast"/);
  assert(test('region:attack:'+id).includes('class="mini"'));
  s.bag.relocate=1;s.map.groups=[{x:100,y:95,radius:5,link:'https://t.me/test'}];
  assert.match(test('region:land:100:95'),/relocate 100 95/);
  assert(test('region:land:100:95').includes(tr('Вступить в группу')));
  assert(test('shop','goods').includes('buy relocate'));
  const neighbor=s.map.bases[0];neighbor.name='Falcon-11';s.army.drone1=3;
  assert.match(test('region:'+neighbor.id),/data-c="recon b0"/);
  s.marches=[{kind:'camp',type:'steel',at:{x:14,y:7},uid:41,army:{rifle:8},start:s.now,end:s.now+120000,gathered:20,max:80}];
  s.bag['march:60']=1;
  const camp=test('intel','marches');
  assert(camp.includes('recall 41')&&camp.includes('locate 41')&&!camp.includes('boost march:60'));
  assert(test('hq').includes(tr('Войска на карте')));
  s.graceUntil=state.t+7200000;
  const shielded=test('hq');
  assert(shielded.includes(tr('Передышка после налёта'))&&shielded.includes('data-end="'+s.graceUntil+'"'));
  neighbor.graceUntil=s.graceUntil;
  assert(test('region:attack:'+neighbor.id).includes(tr('Передышка после налёта')));
  delete neighbor.graceUntil;delete s.graceUntil;
  s.marches=[{enemy:true,end:state.t+10000,army:{rifle:null},name:'<tag>'}];
  s.reports=[{t:state.t,title:'<tag>',army:{shield:3}}];
  s.marches.push({scout:true,end:state.t+120000,army:{}});
  const radar=test('intel','marches');
  assert(radar.includes('ride drone')&&radar.includes('class="lane"')&&radar.includes('forget'));
  assert(radar.includes('×?')&&!radar.includes('<tag>'));
  // Отчёт о бое: соперник по имени, уничтоженные, раненые отдельно от погибших, добыча. Все виды рисуются и без портретов.
  const {reportCard,tripCard,adviceBox,verdictLine,advise}=await import('../js/battle.js');
  const kit={btn:(l,c)=>'<button data-c="'+c+'">'+l+'</button>',face:p=>'<i class="face">'+(p||'')+'</i>',plain:v=>String(v??'').replaceAll('<','&lt;'),fmt:n=>String(Math.floor(n)),picture:u=>u.id,clock:()=>s.now,entries:o=>JSON.stringify(o),duration:n=>n+'s',regionName:p=>p.type,name:k=>k,extra:()=>''};
  const fight={t:5,key:'Победа',title:'Победа · Nick<b>',text:'Nick · 960 / 500',win:true,type:'food',losses:{rifle:10},saved:3,killed:{shield:7},foe:{name:'Nick<b>',photo:'p.jpg'}};
  const won=reportCard(s,fight,5,true,true,kit);
  assert(won.includes(tr('ПОБЕДА'))&&won.includes('Nick&lt;b>')&&!won.includes('Nick<b>')&&won.includes('×7')&&won.includes('−10')&&won.includes(tr('Ранены')+' 3')&&won.includes(tr('Погибли')+' 7')&&won.includes('960'));
  const beaten=reportCard(s,{...fight,win:false,saved:0},5,true,false,kit);
  assert(beaten.includes(tr('ПОРАЖЕНИЕ'))&&beaten.includes('×7')&&beaten.includes(tr('Ранены')+' 0')&&!beaten.includes('fresh'));
  for(const r of [{t:1,title:'Поражение · AB',text:'x',win:false,losses:{rifle:1}},{t:1,title:'Атака на базу · AB',text:'1 / 2',defense:true,raid:true,win:false,loot:{fuel:5},losses:{rifle:1}},{t:1,scout:true,title:'Разведка · AB',resources:[1,2,3],total:4,base:'AB'},{t:1,scout:true,title:'Разведка',lost:2},{t:1,title:'Добыча доставлена',type:'steel',delivered:8},{t:1,title:'Раненые потеряны',text:'y',losses:{rifle:2}}])for(const open of [true,false]){const h=reportCard(s,r,1,open,open,kit);assert(!/NaN|undefined|null|\[object/.test(h),h)}
  // Совет: набирает из своих с запасом, честно говорит, когда не хватает.
  const spot={id:'q',type:'food',tier:1,left:1000,total:1000,guarded:true,known:true,defense:900,guard:{rifle:40},kinds:[]},own={...s.army};
  s.army={rifle:200,shield:50};const each=s.estimate.units.rifle[0],plan=advise(s,spot,900);
  assert(plan.win&&plan.army.rifle*each>=900*1.25&&plan.army.rifle<200);
  assert(adviceBox(s,spot,kit).includes('advise q')&&verdictLine(s,spot,plan.army,kit).includes('class="win"')&&verdictLine(s,spot,{rifle:5},kit).includes('class="lose"'));
  s.army={rifle:3};assert(!advise(s,spot,900).win&&adviceBox(s,spot,kit).includes('weak'));
  assert(adviceBox(s,{...spot,known:false},kit).includes('region:scan:q')&&!adviceBox(s,{...spot,known:false},kit).includes('900'));
  s.army=own;
  assert.match(test('research','research'),/economy:fuel:0/);
  assert(test('hospital','wounded').includes(tr('Раненых нет. После боя часть бойцов попадёт сюда, на лечение есть 24 часа.')));
  assert.match(test('bunker','reserve'),/type="range"/);
  assert.match(test('voenkomat','hire'),/hire shield/);
  assert.match(test('bunker','reserve'),/capacity/);
  s.army={'10739':2};assert.match(test('bunker','reserve'),/10739/);s.army={};
  assert.match(test('research','research'),/data-c="branch vehicles"/);
  // Рулетка: закрыта, пока её не включили; открытая показывает все шансы и четырёх командиров.
  assert.doesNotMatch(test('wheel'),/wheelDisc/);assert.doesNotMatch(test('login'),/cmdghost/);
  s.wheel.open=true;assert.equal((test('wheel').match(/%<\/b>/g)||[]).length,17+6+3+11+8+10);assert.match(test('wheel'),/0,0001%|0\.0001%/);assert.equal(new Set(test('wheel').match(/src="cmd\w+/g)).size,4);assert.match(test('login'),/cmdghost/);
  s.army={cmdghost:1};assert.match(test('hq','army'),/class="staff"/);assert.match(test('bunker','reserve'),/data-id="cmdghost"/);assert.match(test('hq','army'),/class="force-row attack"/);s.army={};s.wheel.open=false;
 }
}
console.log('OK: panels for normal and showcase bases');

// Список файлов в index.html полный: пропущенный файл обновлялся бы с опозданием.
{const page=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8'),list=JSON.parse(/const MODULES=("[^"]+")/.exec(page)[1]).split(' ');
 assert.deepEqual(list.sort(),fs.readdirSync(new URL('../js/',import.meta.url)).filter(f=>f.endsWith('.js')).map(f=>f.slice(0,-3)).sort())}
import {siteBar,convoy} from '../js/battle.js';
{ // Груз на карточках: числа со скриншота игрока — 50 стрелков, наука +5%, второй ярус.
 const state=migrate(null,Date.now(),false);settle(state,state.t);state.tech={'troops:cargo:0':5};const s=view(state),kit={fmt:n=>String(Math.floor(n)),tr:x=>x},u=id=>s.roster.find(x=>x.id===id),at=(type,tier)=>({type,tier,left:300000});
 assert.match(chips(u('rifle'),s,kit,50,at('energy',2)),/<b>7560<\/b><small>151 за 1/);assert.match(chips(u('rifle'),s,kit,50,at('food',1)),/<b>14175<\/b><small>283 за 1/);assert.match(chips(u('rifle'),s,kit,50,at('steel',2)),/<b>157<\/b><small>3,1 за 1/);assert.match(chips(u('rifle'),s,kit,50),/<b>945<\/b>/);
 assert.match(chips(u('mortar'),s,kit,5,at('food',1)),/Добычу не возит/);assert.match(chips(u('rifle'),s,kit,5,at('tokens',1)),/cargo/);
 for(const x of s.roster){const t=carryNote(x,s,kit);assert.equal(!!t,!x.scout);if(!x.scout)assert.equal(/не возит/.test(t),!x.stats[2])}
 assert.match(carryNote(u('rifle'),s,kit),/283[\s\S]*151[\s\S]*151[\s\S]*Сталь[\s\S]*>18<[\s\S]*>3,1<[\s\S]*>1,3<[\s\S]*Жетоны[\s\S]*>1,8<[\s\S]*>0,4<[\s\S]*>0,1<[\s\S]*>18</);
 const p={...at('tokens',1),left:100};s.estimate.today=40;assert.match(verdictLine(s,p,{rifle:60},kit),/<b>40<\/b> \S+ 100/);
 // Шкала добычи: растёт с отрядом, при выбранном лимите жетонов говорит об этом, а не «0 из 150».
 const food={...at('food',1),left:9000},w=(army,q=food)=>+/class="lootBar[\s\S]*?width:([\d.]+)%/.exec(verdictLine(s,q,army,kit))[1];
 assert.equal(w({}),0);assert(w({10460:0,rifle:10})>0&&w({rifle:20})>w({rifle:10}));assert.equal(w({10460:4}),100);
 const base={id:'b',name:'b'};s.army={rifle:10,10460:2};assert(w({10460:1},base)>w({rifle:10},base));assert.equal(w({rifle:10,10460:2},base),100);
 s.estimate.today=0;s.estimate.day=300;const spent=verdictLine(s,p,{rifle:1},kit);assert.match(spent,/spent/);assert.doesNotMatch(spent,/<b>0<\/b>/);
 assert.equal(u('10460').stats[2],800);
 s.estimate.today=300;s.tech={};s.army={10460:3};s.estimate.units[10460][1]=800;const coin={...at('tokens',2),left:150},bar=siteBar(s,coin,kit);assert.match(bar,/<b>60<\/b> \S+ 150/);assert.match(bar,/-6 × 8/);assert.equal(convoy(s,coin)[0].n,8);
 console.log('OK: cargo on cards matches the site');
}
