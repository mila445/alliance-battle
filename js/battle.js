// Окна боя: совет перед атакой, полоски походов в радаре и отчёты. Числа приходят с сервера, здесь только показ и подбор отряда.
import {tr,lang} from './i18n.js';
import {trips} from './power.js';
const sum=o=>Object.values(o||{}).reduce((a,b)=>a+(b||0),0);
const site=t=>['food','energy','fuel','steel','tokens'].includes(t);
const sitePic=t=>'<img class="ridePic" alt="" loading="lazy" src="img/ride/'+t+'.webp">';
// Защита цели по разведке. null — неизвестна.
export function defenseOf(s,p){
 if(!p.type)return s.seen?.[p.id]?.defense??null;
 if(!p.guarded)return 0;
 return p.known?p.defense??s.seen?.[p.id]?.defense??null:null;
}
const fighter=u=>!u.scout&&!u.med;
export const strength=(s,army)=>Object.entries(army).reduce((n,[id,k])=>n+k*(s.estimate.units[id]?.[0]||0),0);
// Подбор из того, что стоит дома: сначала самые сильные удары, командиров бережём до последнего. Запас 25%, чтобы потерять меньше.
export function advise(s,p,defense){
 const home=s.roster.filter(u=>fighter(u)&&s.army[u.id]>0&&s.estimate.units[u.id][0]>0);
 const army={},total=home.reduce((n,u)=>n+s.army[u.id]*s.estimate.units[u.id][0],0);
 const i=defense?0:1,haul=trips(s,p);
 let need=defense?defense*1.25+1:(p.left||1)/haul;
 for(const u of home.sort((a,b)=>!!a.commander-!!b.commander||s.estimate.units[b.id][i]-s.estimate.units[a.id][i])){
  if(need<=0)break;
  const each=s.estimate.units[u.id][i];if(!each)continue;
  const n=Math.min(s.army[u.id],Math.ceil(need/each));army[u.id]=n;need-=n*each;
 }
 // Победить мало: добираем тех, кто вывезет всё, что лежит на точке. Лимит жетонов на день больше брать не даст.
 if(defense&&p.type&&total>defense){
  let load=Math.min(p.left||0,p.type==='tokens'?s.estimate.today??Infinity:Infinity)/haul-cargoOf(s,army);
  for(const u of s.roster.filter(u=>fighter(u)&&!u.commander&&s.army[u.id]>(army[u.id]||0)&&s.estimate.units[u.id][1]>0).sort((a,b)=>s.estimate.units[b.id][1]-s.estimate.units[a.id][1])){
   if(load<=0)break;
   const each=s.estimate.units[u.id][1],n=Math.min(s.army[u.id]-(army[u.id]||0),Math.ceil(load/each));army[u.id]=(army[u.id]||0)+n;load-=n*each;
  }
 }
 return {army,total,win:total>defense,lack:Math.max(0,Math.floor(defense-total)+1)};
}
// Кого нанять, если войск не хватает: сильнейший открытый боец военкомата.
export function recruit(s){
 const k=Object.keys(s.catalog).find(k=>k.split(':')[0]==='voenkomat');
 const u=(s.catalog[k]||[]).filter(u=>u.available&&fighter(u)&&!u.commander).sort((a,b)=>s.estimate.units[b.id][0]-s.estimate.units[a.id][0])[0];
 return u&&{k,u,each:s.estimate.units[u.id][0]};
}
export const squad=(s,army,{picture,fmt},sign='×',cls='')=>'<div class="squad '+cls+'">'+Object.entries(army||{}).filter(([,n])=>n===null||n>0).map(([id,n])=>{
 const u=s.roster.find(x=>x.id===id);
 return u?'<span title="'+tr(u.name)+'"><img alt="'+tr(u.name)+'" loading="lazy" src="'+picture(u)+'"><b>'+sign+(n==null?'?':fmt(n))+'</b></span>':'';
}).join('')+'</div>';
export function adviceBox(s,p,kit){
 const {btn,fmt,plain,clock}=kit,d=defenseOf(s,p);
 const rivals=(s.map.movers||[]).filter(m=>!m.back&&m.end>clock()&&m.at.x===p.x&&m.at.y===p.y);
 const race=rivals.length?'<p class="race">⚠ '+tr('Сюда уже едет')+': '+rivals.slice(0,3).map(m=>'<b>'+plain(m.name)+'</b>').join(', ')+(rivals.length>3?' +'+(rivals.length-3):'')+'. '+tr('Встретитесь — будет бой.')+'</p>':'';
 if(d==null)return race+'<div class="advice blind"><b>🔭 '+tr('Сначала сделай разведку')+'</b><p>'+tr('Тогда подскажу, какой отряд победит.')+'</p>'+btn(tr('Разведка'),'go region:'+(p.type?'scan:':'')+p.id)+'</div>';
 const enemy=p.type?p.guard:s.seen?.[p.id]?.army,a=advise(s,p,d);
 const foe=d?'<div class="adviceFoe"><small>'+tr(p.occupant?'Отряд на точке':p.type?'Охрана точки':'Войско на базе')+' · 🛡 '+fmt(d)+'</small>'+(enemy?squad(s,enemy,kit):'')+'</div>':'';
 if(!a.win){
  const r=recruit(s);
  return race+'<div class="advice weak">'+foe+'<b>'+tr('Войск пока не хватает')+'</b><p>'+tr('Не хватает урона')+': '+fmt(a.lack)+(r?'. '+tr('Найми ещё')+': '+tr(r.u.name)+' × '+fmt(Math.ceil(a.lack/r.each)):'')+'</p>'+(r?btn(tr('В военкомат'),'recruit '+r.k).replace('<button','<button class="brass"'):'')+'</div>';
 }
 return race+'<div class="advice">'+foe+'<div class="adviceOwn"><small>'+tr('Рекомендуемый отряд')+' · ⚔ '+fmt(Math.round(strength(s,a.army)))+'</small>'+squad(s,a.army,kit)+'</div>'+btn(tr('Взять рекомендованный отряд'),'advise '+p.id).replace('<button','<button class="brass"')+'</div>';
}
const cargoOf=(s,a)=>Object.entries(a).reduce((n,[id,k])=>n+k*(s.estimate.units[id]?.[1]||0),0);
const meter=(cls,text,got,all,fmt,note='')=>'<div class="lootBar '+cls+'"><span>'+text+' <b>'+fmt(got)+'</b> '+tr('из')+' '+fmt(all)+'</span><i><u style="width:'+(all>0?Math.min(100,got/all*100):0).toFixed(1)+'%"></u></i>'+(note?'<small>'+note+'</small>':'')+'</div>';
// Чем вывезти всё, что лежит: до трёх вариантов из тех, кто игроку уже открыт. Одного вида хватит.
const haulers=['10460','10468','10743','rifle'];
export function convoy(s,p,left=p.left){
 const open=new Set(Object.values(s.catalog).flat().filter(u=>u.available).map(u=>u.id));
 return haulers.filter(id=>open.has(id)||s.army[id]>0).slice(0,3).map(id=>({id,n:Math.ceil(left/(s.estimate.units[id][1]*trips(s,p))-1e-6)}));
}
const convoyText=(s,p,left,fmt)=>convoy(s,p,left).map(({id,n})=>tr(s.roster.find(u=>u.id===id).name)+' × '+fmt(n)).join(' '+tr('или')+' ');
// Полоса на карточке точки: сколько отсюда увезут войска, которые сейчас дома, и кого послать, чтобы забрать всё.
export function siteBar(s,p,{fmt}){
 const got=Math.min(p.left,Math.floor(cargoOf(s,s.army)*trips(s,p)+1e-6));
 return meter('big'+(got?'':' none'),tr('Ваши войска дома увезут'),got,p.left,fmt,tr('Забрать всё')+': '+convoyText(s,p,p.left,fmt));
}
// Шкала добычи под итогом боя: сколько увезёт выбранный отряд и сколько здесь лежит.
// У жетонов ещё и дневной лимит: о нём говорим прямо, а не «0 из 150».
function lootBar(s,p,army,{fmt}){
 const cargo=cargoOf(s,army);
 // База врага: сколько там лежит, без разведки неизвестно, поэтому сравниваем со всем своим грузом.
 if(!p.type){const all=cargoOf(s,s.army);return meter(cargo?'':'none',tr('Груз отряда'),Math.floor(cargo+1e-6),Math.floor(all+1e-6),fmt,cargo?'':tr('Добавь тех, кто возит добычу'))}
 const day=s.estimate.day??0,today=p.type==='tokens'?s.estimate.today??p.left:Infinity;
 if(today<=0)return meter('spent',tr('Жетоны с карты за сегодня'),day,day,fmt,tr('Дневной лимит выбран, сегодня жетонов отсюда не будет. Завтра снова можно.'));
 const room=Math.min(p.left,Math.floor(cargo*trips(s,p)+1e-6)),got=Math.min(room,today);
 return meter(got?'':'none',tr('Унесёте'),got,p.left,fmt,room>today?tr('Больше не даст дневной лимит жетонов')+' · '+fmt(day):room>=p.left?tr('Груза хватает на всё'):tr('Забрать всё')+': '+convoyText(s,p,p.left,fmt));
}
// Итог под рукой, пока двигают ползунки: свой урон против защиты и что добавить.
export function verdictLine(s,p,army,{fmt}){
 const d=defenseOf(s,p),power=strength(s,army);
 const part=d==null?(power?1:0):Math.min(1,power/Math.max(1,d*1.25)),win=d!=null&&power>d;
 let word='',cls='unknown';
 if(d==null)word=tr('Исход неизвестен: нет разведки');
 else if(!power)word=tr('Выберите войска');
 else if(win){cls='win';const rate=(s.estimate.loss?.[p.type?0:1]||0)*Math.min(1,d/power);word=tr('Победа')+(d?' · '+tr('потери около')+' '+fmt(Math.max(1,Math.round(rate*sum(army)))):'')}
 else{
  cls='lose';const lack=Math.floor(d-power)+1;
  const spare=s.roster.filter(u=>fighter(u)&&(s.army[u.id]||0)>(army[u.id]||0)&&s.estimate.units[u.id][0]>0).sort((a,b)=>!!a.commander-!!b.commander||s.estimate.units[b.id][0]-s.estimate.units[a.id][0]);
  const one=spare.find(u=>(s.army[u.id]-(army[u.id]||0))*s.estimate.units[u.id][0]>=lack),r=recruit(s);
  word=tr('Отряд разобьют')+'. '+tr('Не хватает урона')+': '+fmt(lack)+(one?'. '+tr('Добавь')+': '+tr(one.name)+' × '+fmt(Math.ceil(lack/s.estimate.units[one.id][0])):!spare.length&&r?'. '+tr('Найми ещё')+': '+tr(r.u.name)+' × '+fmt(Math.ceil(lack/r.each)):'');
 }
 return '<div class="duelBar '+cls+'"><span>⚔ '+fmt(Math.round(power))+'</span><i><u style="width:'+(part*100).toFixed(1)+'%"></u>'+(d?'<em></em>':'')+'</i><span>🛡 '+(d==null?tr('Неизвестно'):fmt(d))+'</span></div><b class="'+cls+'">'+word+'</b>'+lootBar(s,p,army,{fmt});
}
// ---------- Радар: каждый поход своей полоской ----------
export function tripCard(s,m,kit){
 const {btn,face,plain,fmt,duration,regionName,extra}=kit,me={name:s.name,photo:s.photo};
 const back=m.kind==='return',camp=m.kind==='camp',stay=camp||m.kind==='guard';
 const id=m.target??m.to,spot=s.map.points.find(p=>p.id===id),base=s.map.bases.find(b=>b.id===id)||(m.at&&s.map.bases.find(b=>b.x===m.at.x&&b.y===m.at.y));
 const type=[m.type,spot?.type].find(site);
 const end=(pic,name,cls='')=>'<span class="tripEnd '+cls+'">'+pic+'<small>'+plain(name).replace(/[^\s&;]{12,}/g,w=>w.slice(0,10)+'&shy;'+w.slice(10))+'</small></span>';
 const own=end(face(me.photo),me.name||tr('Моя база'),'me');
 const goal=type&&!m.raidLoot&&m.kind!=='raid'?end(sitePic(type),regionName({type}),'spot'):end(face(m.photo||base?.photo),m.name||base?.name||tr('Цель'),m.kind==='raid'?'foe':'');
 const left=m.enemy?end(face(m.photo),m.name||tr('Неизвестный'),'foe'):own,right=m.enemy?own:goal;
 const title=m.enemy?tr(m.scout?'Разведка на вас':'Марш на вас'):back?tr('Едет домой'):camp?tr('На точке'):m.scout?tr('Разведка'):({raid:tr('Атака базы'),aid:tr('Помощь союзнику'),guard:tr('Охраняет союзника'),attack:tr('Захват точки')})[m.kind]||tr('Ваш марш');
 const wait=m.kind==='attack'&&m.end<=kit.clock();
 const road=stay?'<div class="lane parked"><img class="ride" alt="" src="img/ride/truck.webp"></div>':
  '<div class="lane'+(back?' back':'')+'" role="progressbar" aria-label="'+title+'" data-start="'+Number(m.start??s.now)+'" data-end="'+Number(m.end)+'"><img class="ride'+(m.scout?' drone':'')+'" alt="" src="img/ride/'+(m.scout?'drone':'truck')+'.webp"></div>';
 const load=camp?'<div class="tripLoad"><progress max="'+m.max+'" data-load="'+m.uid+'"></progress><small>'+tr('Собрано')+' <span data-camp="'+m.uid+'">'+fmt(m.gathered)+'</span> / '+fmt(m.max)+'</small></div>':'';
 const got=back&&m.raidLoot&&sum(m.raidLoot)?m.raidLoot:back&&m.loot&&type?{[type]:m.loot}:null;
 const men=m.army&&Object.keys(m.army).length?squad(s,m.army,kit):'<p class="hush">'+(m.approx!=null?tr('Примерно')+' '+fmt(m.approx):tr('Состав скрыт'))+'</p>';
 return '<article class="trip'+(m.enemy?' foe':'')+(back?' home':'')+(stay?' stay':'')+'"><div class="tripTop"><b>'+title+'</b>'+(wait?'<em>'+tr('Бой начинается')+'</em>':'<time data-end="'+Number(m.end)+'"></time>')+'</div><div class="tripRoad">'+left+road+right+'</div>'+load+
  (got?'<p class="tripGot">'+tr('Везёт')+' '+kit.entries(got)+(m.why?'<small> · '+tr(m.why)+'</small>':'')+'</p>':'')+men+'<div class="tripActs">'+extra(m)+'</div></article>';
}
// ---------- Отчёты ----------
const when=t=>new Date(t).toLocaleString(lang,{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
// Чем закончилось: gold — победа, red — поражение, blue — разведка, green — добыча.
export function outcome(r){
 if(r.scout)return r.lost!=null?'red':'blue';
 if(r.win!=null)return r.win?'gold':'red';
 return (r.delivered||sum(r.goods))?'green':'gray';
}
export function reportCard(s,r,key,open,fresh,kit){
 const {btn,face,plain,fmt,entries,regionName,name,picture}=kit,tone=outcome(r),battle=!r.scout&&r.win!=null;
 const [head,...rest]=String(r.title||'').split(' · '),type=site(r.type)?r.type:null;
 const foe=r.foe||(battle&&rest.length?{name:rest.join(' · ')}:null);
 const loot=sum(r.goods)?r.goods:(r.delivered&&type?{[type]:r.delivered}:r.loot&&sum(r.loot)?r.loot:null);
 const dead=sum(r.losses),wounded=Math.min(dead,r.saved||0),killed=sum(r.killed);
 const portrait=r.raid||foe&&!foe.guard&&foe.photo?face(foe?.photo):type?sitePic(type):r.scout?'<img class="ridePic" alt="" src="img/ride/drone.webp">':face(foe?.photo);
 const title=battle?tr(r.win?'Победа':'Поражение'):r.scout?tr('Разведка'):(r.goods||r.delivered!=null)&&tone==='gray'?tr('Отряд вернулся'):plain(head)||tr('Сводка');
 const about=[foe&&!foe.guard||r.raid?foe?.name:r.scout&&!type?r.base:'',battle&&r.defense?tr('Атака на вашу базу'):type?regionName({type}):''].filter(Boolean).map(plain).join(' · ');
 const brief=[killed?'<i class="kill">☠ '+fmt(killed)+'</i>':'',dead?'<i class="dead">−'+fmt(dead)+'</i>':'',loot?'<i class="gain">+'+fmt(sum(loot))+'</i>':''].join('');
 const line='<button class="storyLine" data-c="story '+key+'" aria-expanded="'+open+'">'+portrait+'<span><b>'+title+'</b>'+(about?'<small>'+about+'</small>':'')+'<small class="when">'+when(r.t)+'</small></span><em>'+brief+'</em><u aria-hidden="true"></u></button>';
 if(!open)return '<article class="story '+tone+'">'+line+'</article>';
 let body='';
 if(battle){
  const nums=/([\d.]+) \/ ([\d.]+)/.exec(r.text||''),mine=nums&&(r.defense||r.held&&!r.clash?nums[2]:nums[1]),his=nums&&(r.defense||r.held&&!r.clash?nums[1]:nums[2]);
  const main=Object.entries(r.killed||{}).sort((a,b)=>b[1]-a[1])[0]?.[0],guardFace=foe?.guard&&s.roster.find(u=>u.id===(main||'rifle'));
  const side=(pic,who,n,cls)=>'<figure class="'+cls+'">'+pic+'<figcaption>'+plain(who||'?')+'</figcaption>'+(n?'<b>'+fmt(+n)+'</b>':'')+'</figure>';
  const block=(k,t,inner)=>'<div class="spoils '+k+'"><h4>'+t+'</h4>'+inner+'</div>';
  body='<div class="verdictBanner"><i></i><b>'+tr(r.win?'ПОБЕДА':'ПОРАЖЕНИЕ')+'</b></div>'+
   '<div class="versus">'+side(face(s.photo),s.name||tr('Моя база'),mine,'me')+'<strong>VS</strong>'+side(guardFace?'<i class="face"><img alt="" src="'+picture(guardFace)+'"></i>':face(foe?.photo),foe?.guard?tr('Охрана')+' · '+foe.name:foe?.name,his,'foe')+'</div>'+
   (foe&&!foe.guard?'<p class="who">'+tr(r.win?'Ты разбил отряд':'Твой отряд разбил')+' <b>'+plain(foe.name)+'</b></p>':'')+
   block('killed',tr('Уничтожено'),killed?squad(s,r.killed,kit):'<p>'+tr(r.killed?'Никого':'Нет данных')+'</p>')+
   block('lost',tr('Потери'),dead?squad(s,r.losses,kit,'−')+'<p class="fate"><span class="hurt">✚ '+tr('Ранены')+' '+fmt(wounded)+'</span><span class="gone">☠ '+tr('Погибли')+' '+fmt(dead-wounded)+'</span></p>'+(!wounded?'<p class="hush">'+tr(s.strict&&!r.defense?'Без медиков в отряде павших не спасти.':'Раненых спасает госпиталь, а медики в отряде — ещё больше.')+'</p>':''):'<p>'+tr('Без потерь')+'</p>')+
   (loot?block('loot',tr(r.defense?'Унесли с базы':'Добыча'),'<p class="chest">'+entries(loot)+'</p>'):r.win&&type?block('loot',tr('Добыча'),'<p>'+tr(r.held?'Точка осталась за вами.':'Точка ваша: отряд собирает груз.')+'</p>'):'')+
   (r.note?'<p class="hush">'+tr(r.note)+'</p>':'');
 }else if(r.scout){
  body=r.lost!=null?'<p class="gone">'+tr('Разведка не удалась · потеряно')+' '+fmt(r.lost)+'</p>':
   (r.resources?'<p class="chest">'+entries(Object.fromEntries(['fuel','energy','food'].map((k,i)=>[k,r.resources[i]])))+'</p>':'')+(r.army?squad(s,r.army,kit):r.total!=null?'<p>'+tr('Армия')+': '+fmt(r.total)+'</p>':'');
 }else body=loot?'<p class="chest">'+entries(loot)+'</p>':r.goods||r.delivered!=null?'<p>'+tr('Без добычи')+'</p>':'<p>'+plain(r.text||'')+'</p>'+(r.losses?squad(s,r.losses,kit,'−','red'):r.army?squad(s,r.army,kit):'');
 if(sum(r.over))body+='<p class="gone overflow">'+tr('Не поместилось на склад и пропало')+': '+entries(r.over)+'</p>';
 return '<article class="story open '+tone+(fresh?' fresh':'')+'">'+line+'<div class="storyBody"><div>'+body+'</div></div></article>';
}
