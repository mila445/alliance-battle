import {sync,preview,annotate,place} from './sector.js';
import {picture} from './vehicles.js';
import {initData,icon} from './topbar.js';
const css=document.createElement('link');css.rel='stylesheet';css.href='command.css';document.head.append(css);
const root=document.createElement('div');root.id='ops';
root.innerHTML='<header></header><button id="nav">☰</button><div id="sheet"></div><output hidden></output>';
document.body.append(root);
const $=sel=>root.querySelector(sel),sheet=$('#sheet'),header=$('header');
const names={report:"Сводка",
 hq:'Штаб',voenkomat:'Военкомат',barracks:'Казарма',pump:'Качалка',tank:'Резервуар',wind:'Ветрогенератор',kitchen:'Полевая кухня',warehouse:'Склад',factory:'Танковый завод',hospital:'Госпиталь',clan:'Альянс',bunker:'Бункер',gun:'Турель',range:'Полигон',airfield:'Аэродром',hangar:'Ангар',research:'Исследования',intel:'Радар',
 troops:'Пехота',vehicles:'Техника',air:'Авиация',fuel:'Топливо',energy:'Энергия',food:'Еда',tokens:'Жетоны',steel:'Сталь',army:'Армия',bag:'Рюкзак',tasks:'Задания',login:'Ежедневный вход',shop:'Магазин',rank:'Рейтинг',news:'Новости',profile:'Настройки',menu:'Командование',construction:'Строительство',march:'Скорость марша',cargo:'Груз',speed:'Скорость найма',armor:'Защита',damage:'Урон',beds:'Койки',tanks:'Топливные ёмкости',storage:'Место на складе',economy:'Экономика',heal:'Лечение',build:'Стройка',any:'Общий',builder:'Второй строитель',study:'Завершить исследование',collect:'Собрать ресурсы',recruit:'Нанять бойцов',assist:'Помочь союзнику',boost:'Ускорить таймер',upgrade:'Улучшить здание',pump2:'Две качалки',rifles:'Нанять 5 стрелков',studyStart:'Начать исследование',alliances:'Альянсы',marches:'Марши',hire:'Найм',reserve:'Укрытие',wounded:'Раненые',info:'Обзор',sites:'Здания',invite:'Ваш альянс'
};
const desc={hq:'Задаёт предел уровней зданий и открывает новые участки базы.',voenkomat:'Готовит бойцов. Места для них дают казармы.',barracks:'Увеличивает численность пехоты.',pump:'Добывает топливо для техники и строительства.',wind:'Снабжает базу энергией.',kitchen:'Готовит продовольствие для армии.',tank:'Увеличивает запас топлива.',warehouse:'Хранит еду и энергию.',factory:'Выпускает транспорт и танки. Места даёт полигон.',range:'Увеличивает лимит наземной техники.',airfield:'Увеличивает число мест для авиации.',hangar:'Готовит санитарную авиацию. Боевые самолёты появятся позже.',gun:'Оборона периметра. Бои появятся с картой.',hospital:'Возвращает раненых в строй. Ранения появятся с боями.',research:'Усиливает производство и войска.',intel:'Собирает данные о приближающихся отрядах.',clan:'Вступайте в альянс и ускоряйте стройки друг друга.',bunker:'Укрывает запасы и пехоту. Спрятанные бойцы остаются в лимите армии.'};
const errors={rate:'Слишком часто. Подождите секунду',limit:'Превышен лимит',busy:'Уже занято',builders:'Строители заняты',funds:'Недостаточно ресурсов',full:'Нет свободного места',tokens:'Не хватает жетонов',occupied:'Клетка занята',locked:'Пока недоступно',taken:'Название занято',name:'Введите от 2 до 22 букв или цифр',unavailable:'Помощь уже недоступна'};
const name=k=>names[k]||k,kind=k=>k.split(':')[0],fmt=n=>Math.floor(n).toLocaleString('ru');
const duration=n=>{n=Math.max(0,Math.ceil(n));return n>=3600?Math.floor(n/3600)+' ч '+Math.floor(n%3600/60)+' мин':Math.floor(n/60)+':'+String(n%60).padStart(2,'0')};
const item=id=>name(kind(id))+(id.includes(':')?' '+duration(+id.split(':')[1]):'');
const entries=o=>Object.entries(o).map(([k,n])=>item(k)+' '+fmt(n)).join(' · ');
const btn=(label,cmd,disabled=false)=>'<button data-c="'+cmd+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
const panel=(title,body)=>'<article><b>'+title+'</b>'+body+'</article>';
const qty=(id,max,val=1)=>'<div class="qty" data-id="'+id+'"><input type="range" min="0" max="'+max+'" value="'+val+'"><input aria-label="Количество" type="number" inputmode="numeric" min="0" max="'+max+'" value="'+val+'">'+btn('Макс','max')+'</div>';
let guest=localStorage.getItem('ab_guest');
if(!guest){guest=crypto.randomUUID().replaceAll('-','');localStorage.setItem('ab_guest',guest)}
let s,page='',tab='',pending=false,failures=0,stamp=0,timer,next=0,offline=false;
const clock=()=>s.now+performance.now()-stamp;
annotate(name,clock,duration);
function toast(msg){const el=$('output');el.textContent=msg;el.hidden=false;clearTimeout(timer);timer=setTimeout(()=>el.hidden=true,3000)}
async function send(action){
 if(pending)return false;
 pending=true;
 let data;
 try{
  const response=await fetch('https://alliance-battle.mi-la.workers.dev/v2',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({guest,initData,arrival:!s,...action}),signal:AbortSignal.timeout(12000)});
  data=await response.json();
  if(response.status>=500)throw Error();
 }catch{
  ++failures;offline=true;next=Date.now()+(failures>=3?30000:4000);
  if(data?.error==='maintenance'||failures>=3){
   failures=3;next=Date.now()+30000;
   sheet.classList.add('open');sheet.innerHTML='<h2>БАЗА НА ОБСЛУЖИВАНИИ</h2><p>Штаб проводит работы. Скоро вернёмся</p>'+btn('Повторить','refresh');
  }else toast('Нет связи с сервером');
  return false;
 }finally{pending=false}
 if(!data.ok){offline=true;toast(errors[data.error]||'Действие недоступно · '+data.error);next=Date.now()+5000;return false}
 const first=!s;
 const inputs=action.op==='state'&&page?Array.from(sheet.querySelectorAll('.qty')).map(r=>[r.dataset.id,r.querySelector('input[type=number]').value]):[];
 failures=0;offline=false;stamp=performance.now();next=Date.now()+60000;s=data.state;
 sync(s,send);
 header.innerHTML=btn('<b>'+s.name+'</b> · <strong style="color:'+['#aaa','#ccc','#ccc','#93db8f','#93db8f','#7acfff','#7acfff','#da99ff','#da99ff','#ffcb64','#ff7d72'][s.vip]+'">VIP '+s.vip+'</strong>'+' · Штаб '+s.sites.hq.l+' · ⚔ '+fmt(s.might)+(s.demo?' · ТЕСТ':''),'go profile')+
 '<section>'+['fuel','energy','food','steel','tokens'].map(r=>btn((r==='steel'?'▰':r==='tokens'?'◈':icon(r))+fmt(s.res[r]??s.tokens),'res '+r)).join('')+'</section>';
 status(first);
 render();
 for(const [id,n] of inputs){const row=Array.from(sheet.querySelectorAll('.qty')).find(r=>r.dataset.id===id);if(row)set(row,n)}
 return true;
}
const group=(title,units)=>'<h3>'+title+'</h3><div class="cards">'+units.map(u=>panel('<img loading="lazy" src="'+picture(u)+'" alt="">'+u.name,'<p>В строю '+(s.army[u.id]||0)+'<br>Бункер '+(s.safe.army[u.id]||0)+'<br>Ранено '+(s.wounded[u.id]||0)+'<br>В походе '+s.marches.reduce((n,m)=>n+(m.enemy?0:m.army[u.id]||0),0)+'</p>')).join('')+'</div>';
function army(){return panel('Состав армии','<p>'+s.stats.map((v,i)=>name(['damage','armor','cargo','march'][i])+' '+fmt(v)).join(' · ')+'</p>')+Object.entries(s.space).map(([k,m])=>group(name(k)+' · '+m.used+' / '+m.max,s.roster.filter(u=>u.kind===k))).join('')}
const role={rifle:'Пехота с грузом и бонусом марша.',shield:'Прикрывает отряд в пути и на базе.',mg:'Огневая поддержка пехоты.',sniper:'Высокий урон по цели.',mortar:'Тяжёлая огневая поддержка без груза.',night:'Ударный отряд с большим грузом.',10459:'Защищает базу и колонну.',10460:'Ускоряет марш и везёт припасы.',10468:'Вооружённая машина снабжения.'};
function hiring(k){
 return [...s.catalog[k]].sort((a,b)=>Number(a.med)-Number(b.med)).map(u=>{
  const m=s.space[u.kind],max=Math.max(0,m.max-m.used);
  return (u.med?'<h3>Медицина</h3>':'')+'<article class="unit '+(u.available?'':'lock')+'"><img loading="lazy" src="'+picture(u)+'" alt=""><div><b>'+u.name+'</b><p>'+(u.role||role[u.id]||'Броня, урон и перевозка груза.')+'</p><p>'+u.stats.map((n,i)=>n?name(['damage','armor','cargo','march'][i])+' +'+n:'').filter(Boolean).join(' · ')+'</p><p>'+entries(u.price)+' · '+duration(u.seconds)+' за 1</p>'+
 (u.available?qty(u.id,max,Math.min(1,max))+btn('Нанять · мест '+max,'hire '+u.id,!max):'🔒 Ур. '+u.vk)+'</div></article>';
 }).join('');
}
function bunker(){
 return '<p>На каждый ресурс до '+fmt(s.hide.res)+' · бойцов всего '+s.hide.army+'</p>'+
 Object.keys(s.safe.res).map(r=>panel(name(r),qty(r,Math.floor(Math.max(s.safe.res[r],Math.min(s.hide.res,s.res[r]+s.safe.res[r]))),s.safe.res[r]))).join('')+
 s.roster.filter(u=>u.kind==='troops'&&(s.army[u.id]||s.safe.army[u.id])).map(u=>panel('<img class="mini" src="'+picture(u)+'">'+u.name,qty(u.id,(s.army[u.id]||0)+(s.safe.army[u.id]||0),s.safe.army[u.id]||0))).join('')+btn('Сохранить','reserve')+btn('Вернуть всё','release');
}
const story={
 pump2:['pump:1','Запускаем добычу. Постройте вторую качалку.'],
 rifles:['voenkomat','Периметр открыт. Наймите пятерых стрелков.'],
 hq:['hq','Возьмите командование. Поднимите штаб до уровня 2.'],
 kitchen:['kitchen:0','Отряду нужен паёк. Улучшите кухню.'],
 warehouse:['warehouse','Пора сделать запасы. Улучшите склад.'],
 clan:['clan','Найдите союзников. Создайте альянс или вступите в него.'],
 research:['research','Постройте центр исследований. Для него нужен штаб 7.'],
 studyStart:['research','Выберите первую технологию и начните исследование.'],
 study:['research','Дождитесь окончания исследования.']
};
let branch='economy',summary='',unread=false;
const channel=document.createElement('aside');root.append(channel);
function status(first){
 if(first&&s.away){
  const earned=Object.fromEntries(Object.entries(s.away.gain).filter(([,n])=>n));
  const log=s.away.completed;
  if(log.length||Object.keys(earned).length)summary=panel('Пока вас не было','<p>'+entries(earned)+'</p>'+log.map(l=>'<p>'+name(kind(l.k))+' · '+(s.roster.find(u=>u.id===l.id)?.name||name(l.op))+' × '+l.n+'</p>').join(''));
 }
 const task=s.steps.find(x=>x.i!=null);
 unread=!!s.news&&localStorage.getItem('news-'+s.pid)!==s.news;
 channel.innerHTML=(unread?btn(s.news+'  ✕','read'):'')+(summary?btn('Пока вас не было →','go report'):'')+
 (task?btn('◆ '+(task.i+1)+' · '+(task.done?'Забрать награду':story[task.id][1]),task.done?'claim '+task.id:'guide '+story[task.id][0]):'');
 $('#nav').textContent=s.login||s.steps.some(x=>x.done&&!x.claimed)||unread?'☰ 🔴':'☰';
}
function details(b,plan){
 const space=s.space[({range:'vehicles',airfield:'air',barracks:'troops'})[b]];
 let note=space?'Занято '+space.used+' из '+space.max:'';
 if(['warehouse','tank'].includes(b))note=(b==='tank'?['fuel']:['energy','food']).map(k=>name(k)+' · '+fmt(s.res[k]+s.safe.res[k])+' / '+fmt(s.caps[k])).join('<br>');
 if(b==='hq')note='Строители · '+s.jobs.filter(j=>j.op==='build').length+' / '+s.builders;
 const metric=plan.output?'Добыча в час':space?'Места':b==='bunker'?'Запасы / пехота':b==='hospital'?'Койки':['warehouse','tank'].includes(b)?'Вместимость':'Мощь здания';
 return '<p>'+note+'</p><small>'+metric+'</small>';
}
const paths={
 fuel:'M12 3Q2 15 7 19Q12 23 17 19Q22 15 12 3Z',energy:'M13 2L5 14H11L10 22L19 9H13Z',food:'M4 7H20V20H4ZM8 7V4H16V7M8 12H16',
 storage:'M3 9L12 3L21 9V21H3ZM7 20V12H17V20',tanks:'M6 5Q12 1 18 5V19Q12 23 6 19ZM6 9H18M6 16H18',
 construction:'M4 19L14 9M6 7L12 2L22 12L17 17Z',damage:'M2 12H22M12 2V22M5 12A7 7 0 1 0 19 12A7 7 0 1 0 5 12',
 armor:'M4 5L12 2L20 5V12Q19 18 12 22Q5 18 4 12Z',march:'M4 5L11 12L4 19M13 5L20 12L13 19',cargo:'M3 7L12 3L21 7V17L12 21L3 17ZM3 7L12 11L21 7M12 11V21',speed:'M3 14A9 9 0 1 1 21 14M12 14L18 8M5 19H19',beds:'M9 3H15V9H21V15H15V21H9V15H3V9H9Z'
};
function tree(){
 const tabs=['economy','troops','vehicles','air'].map(k=>btn(name(k),'branch '+k,k===branch)).join('');
 if(branch==='air')return tabs+'<p>🔒 Авиация · скоро</p>';
 return tabs+s.branches[branch].map(id=>'<p>'+name(id)+'</p><div class="line">'+s.tech.filter(n=>n.id.startsWith(branch+':'+id+':')).map(n=>btn('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="'+paths[id]+'"/></svg> '+n.l+' '+(n.lock&&n.lock!=='max'?'🔒':n.l?'✓':'↑'),'node '+n.id).replace('<button','<button class="'+(n.l?'lit':n.lock?'lock':'')+'"')).join('')+'</div>').join('');
}
function social(){
 if(s.clan)return '<h3>'+s.clan.name+'</h3>'+btn('Обновить','alliances')+(s.members||[]).map(m=>panel(m.name+' · ⚔ '+m.might,m.pid===s.pid?'':m.builds.map(j=>btn('Помочь · '+name(kind(j.k)),'help '+m.pid+' '+j.uid)).join(''))).join('');
 return '<input id="title" maxlength="22" placeholder="Название альянса">'+btn('Создать','create')+btn('Обновить','alliances')+(s.alliances||[]).map(a=>panel(a.name+' · '+a.n,btn('Вступить','join '+a.id))).join('');
}
function building(){
 const b=kind(page),p=s.sites[page],plan=s.plans[page],job=s.jobs.find(j=>j.k===page);
 const second=s.catalog[page]?'hire':({hq:'army',bunker:'reserve',research:'research',hospital:'wounded',clan:'invite',intel:'marches'})[b];
 const tabs=second?btn('Обзор','tab info')+btn(name(second),'tab '+second):'';
 let out='';
 if(job)out+=panel(name(job.op)+' · <time data-end="'+job.end+'"></time>',Object.keys(s.bag).filter(k=>s.bag[k]&&k.includes(':')&&['any',job.type].includes(kind(k))).map(k=>btn(item(k),'boost '+k+' '+job.uid)).join('')+btn('Завершить · ◈ '+job.cost,'boost tokens '+job.uid));
 if(tab==='hire')return tabs+out+hiring(page);
 if(tab==='army')return tabs+out+army();
 if(tab==='reserve')return tabs+out+bunker();
 if(tab==='research')return tabs+out+tree();
 if(tab==='invite')return tabs+out+social();
 if(tab==='marches')return tabs+out+'<p>Маршей нет</p>';
 if(tab==='wounded')return tabs+out+'<p>Коек '+s.beds+'</p>'+(s.roster.filter(u=>s.wounded[u.id]).map(u=>panel(u.name,'<p>'+entries(s.healing[u.id].price)+' · '+duration(s.healing[u.id].seconds)+'</p>'+qty(u.id,s.wounded[u.id])+btn('Лечить','heal '+u.id))).join('')||'Пусто');
 const locked=plan.need.length>0;
 const upcoming=s.catalog[page]?.find(u=>!u.available);
 return tabs+out+'<div id="model"></div><p>'+desc[b]+'</p>'+details(b,plan)+panel('Уровень '+p.l+' · '+plan.effect.join(' / ')+' → '+plan.after.join(' / '),locked?'<p>🔒 '+plan.need.map(name).join(', ')+'</p>':'<p>'+entries(plan.price)+' · '+duration(plan.seconds)+'</p>'+btn('Улучшить','build '+page,!!job))+
 (plan.output?'<p>'+fmt(plan.output)+' в час</p>'+btn('Собрать','collect'):'')+(upcoming?panel('<img class="mini" src="'+picture(upcoming)+'">'+upcoming.name,' · Ур. '+upcoming.vk):'')+(b==='hangar'?'<p>🔒 Боевая авиация · скоро</p>':'');
}

function content(){
 if(s.sites[page])return building();
 switch(page){
 case 'report':return summary;
 case 'menu':return '<div class="tiles">'+['sites','bag','tasks','login','shop','army','rank','alliances','news','profile'].map(k=>btn(name(k)+((k==='login'&&s.login||k==='tasks'&&s.steps.some(x=>x.done&&!x.claimed))?' 🔴':''),'go '+k)).join('')+btn('🔒 Карта · скоро','',true)+'</div>';
 case 'sites':return '<div class="tiles">'+Object.values(s.sites).map(p=>btn(name(kind(p.k))+' · '+p.l,'go '+p.k)).join('')+'</div>'+Object.values(s.offers).map(p=>panel(name(kind(p.k))+' · штаб '+p.level,'<p>'+entries(p.price)+'</p>'+btn('Разместить','place '+p.k,!!p.need.length))).join('');
 case 'army':return army();
 case 'bag':return Object.entries(s.bag).filter(([,n])=>n>0).map(([id,n])=>panel(item(id)+' × '+fmt(n),id.includes(':')?'<p>Выберите таймер здания</p>':qty(id,n)+btn('Открыть','open '+id))).join('')||'Пусто';
 case 'login':return s.dailyGifts.map((g,i)=>panel('День '+(i+1),'<p>'+entries(g)+'</p>'+(s.login&&i===s.streak%7?btn('Забрать','login'):i<s.streak?'✓':''))).join('')+'<p>Редкий командир · в разработке</p>';
 case 'tasks':return s.steps.map(x=>panel(x.goal?'Штаб '+x.goal:name(x.key||x.id),'<p>'+(x.need?x.n+' / '+x.need+' · ':'')+entries(x.reward)+'</p>'+btn(x.claimed?'Получено':'Забрать','claim '+x.id,!x.done||x.claimed))).join('');
 case 'shop':return '<p>Жетоны · '+s.tokens+' · потрачено '+s.spent+'</p>'+['fuel','energy','food'].map(id=>btn(name(id)+' × '+s.shop.resource+' · ◈ '+s.shop.price,'buy '+id)).join('')+s.shop.types.map(t=>panel(name(t),'<div class="tiles">'+s.shop.durations.map((d,i)=>btn(duration(d)+' · ◈ '+s.shop.fees[i],'buy '+t+':'+d)).join('')+'</div>')).join('')+'<h3>Telegram Stars · скоро</h3><p>'+(s.shop.first?'Первая покупка ×2':'')+'</p><div class="tiles">'+s.shop.packs.map((v,i)=>btn('◈ '+v+' +'+s.shop.bonus[i]+'%','',true)).join('')+'</div>';
 case 'rank':return '<p>Место · '+(s.rank||'…')+'</p>'+(s.top||[]).map((m,i)=>panel((i+1)+'. '+m.name,' · ⚔ '+m.might)).join('')+'<h3>Топ чатов</h3>'+((s.chats||[]).map(c=>panel('Чат '+c.tag,' · '+c.players)).join('')||'Пусто');
 case 'alliances':return s.sites.clan?.l?social():'Сначала постройте штаб альянса';
 case 'profile':return '<input id="title" maxlength="22" value="'+s.name+'">'+btn('Сохранить','profile')+btn('Уведомления · '+(s.notify?'Вкл':'Выкл'),'notify')+'<p>VIP '+s.vip+' · ⚔ '+fmt(s.might)+'</p>';
 case 'news':return s.news||'Новых сообщений нет';
 }
 return '';
}
function render(keep=true){
 const top=keep?sheet.scrollTop:0;
 sheet.classList.toggle('open',!!page);
 sheet.innerHTML=page?'<div class="cap">'+btn('☰','go menu')+'<b>'+name(kind(page))+'</b>'+btn('✕','close')+'</div>'+content():'';
 if($('#model')){const el=preview(page);if(el)$('#model').append(el)}
 sheet.querySelectorAll('.qty').forEach(total);sheet.scrollTop=top;times();
}
function go(k){if(page==='report'){summary='';status(false)}page=k;tab='';render(false);if(k==='alliances'||k==='rank')send({op:k})}
function times(){if(s)sheet.querySelectorAll('time').forEach(el=>el.textContent=duration((+el.dataset.end-clock())/1000))}
function total(row){
 if(tab!=='hire'&&tab!=='wounded')return;
 const id=row.dataset.id,unit=tab==='hire'?s.catalog[page]?.find(u=>u.id===id):s.healing[id];
 if(!unit)return;
 const n=+row.firstChild.value;
 let el=row.previousElementSibling;
 if(!el?.classList.contains('sum')){el=document.createElement('small');el.className='sum';row.before(el)}
 const cost=Object.fromEntries(Object.entries(unit.price).map(([r,v])=>[r,n*v]));
 el.textContent='Всего · '+entries(cost)+' · '+duration(n*unit.seconds);
 el.style.color=Object.entries(cost).some(([r,v])=>v>s.res[r])?'#ff957b':'#a4edce';
}
function set(row,n){
 const slider=row.firstChild;slider.value=n;row.lastElementChild.previousElementSibling.value=slider.value;total(row);
}
root.oninput=e=>{if(e.target.closest('.qty')&&e.target.value!=='')set(e.target.parentElement,e.target.value)};
$('#nav').onclick=()=>go(page?'':'menu');
root.addEventListener('click',async e=>{
 const el=e.target.closest('[data-c]');if(!el||pending)return;
 const [op,id,value]=el.dataset.c.split(' ');
 if(op==='refresh')return send({op:'state'});
 if(!s)return;
 if(op==='read'){localStorage.setItem('news-'+s.pid,s.news);status(false);return}
 if(op==='guide'){
  if(s.sites[id])go(id);
  else if(s.offers[kind(id)]&&!s.offers[kind(id)].need.length){go('');place(id)}
  else go('sites');
  return;
 }
 if(op==='branch'){branch=id;render(false);return}
 if(op==='res'&&id==='tokens')return go('shop');
 if(op==='res'&&id==='steel')return toast('Сталь добывается на карте · скоро');
 if(op==='go')return go(id);
 if(op==='close')return go('');
 if(op==='max')return set(el.parentElement,el.parentElement.firstChild.max);
 if(op==='res')return toast(name(id)+' · '+fmt(s.res[id]??s.tokens)+(s.income[id]?' / '+fmt(s.caps[id])+' · +'+fmt(s.income[id])+'/ч':''));
 if(op==='tab'){if(id==='research')branch='economy';tab=id;render(false);if(id==='invite')send({op:'alliances'});return}
 if(op==='place'){go('');place(id);return}
 if(op==='node'){
  const n=s.tech.find(x=>x.id===id);
  sheet.querySelector('#node')?.remove();
  el.parentElement.insertAdjacentHTML('afterend','<article id="node">Уровень '+n.l+' · центр '+n.required+'<p>'+entries(n.price)+' · '+duration(n.seconds)+'</p>'+btn(n.lock?'🔒 Закрыто':'Изучить','study '+n.id,!!n.lock)+'</article>');return;
 }
 const a={op,id,k:page};
 if(op==='join')a.key=id;
 if(op==='help')Object.assign(a,{target:id,uid:+value});
 if(op==='boost')a.uid=+value;
 if(op==='create'||op==='profile')a.name=$('#title').value;
 if(op==='notify')a.enabled=!s.notify;
 if(['hire','heal','open'].includes(op))a.n=+el.closest('article').querySelector('input[type=number]').value;
 if(op==='reserve'){
  a.choice={res:{},army:{}};
  sheet.querySelectorAll('.qty').forEach(row=>{const k=row.dataset.id;a.choice[k in s.safe.res?'res':'army'][k]=+row.querySelector('input[type=number]').value});
 }
 if(await send(a)){
  if(['join','create','help'].includes(op))await send({op:'alliances'});
  if(['hire','heal','study'].includes(op)){tab='';render(false)}
  if(op!=='alliances')toast('Готово');
 }
});
addEventListener('building',e=>{if(s?.sites[e.detail.key])go(e.detail.key)});
setInterval(()=>{
 if(document.hidden||pending)return;
 times();
 if((Date.now()>=next&&(!page||offline))||(!offline&&s?.jobs.some(j=>j.end<=clock())))send({op:page==='rank'||page==='alliances'?page:'state'});
},1000);
send({op:'state'});
