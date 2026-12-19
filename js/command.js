import {sync,preview,annotate,place} from './sector.js';
import {picture} from './vehicles.js';
import {initData,icon} from './topbar.js';
const css=document.createElement('link');css.rel='stylesheet';css.href='command.css';document.head.append(css);
const root=document.createElement('div');root.id='ops';
root.innerHTML='<header></header><button id="nav">☰</button><div id="sheet"></div><output hidden></output>';
document.body.append(root);
const $=sel=>root.querySelector(sel),sheet=$('#sheet'),header=$('header');
const names={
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
  const response=await fetch('https://alliance-battle.mi-la.workers.dev/v2',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({guest,initData,...action}),signal:AbortSignal.timeout(12000)});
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
 failures=0;offline=false;stamp=performance.now();next=Date.now()+60000;s=data.state;
 sync(s,send);
 header.innerHTML=btn('<b>'+s.name+'</b> · VIP '+s.vip+' · Штаб '+s.sites.hq.l+' · ⚔ '+fmt(s.might)+(s.demo?' · ТЕСТ':''),'go profile')+
 '<section>'+['fuel','energy','food','steel','tokens'].map(r=>btn((r==='steel'?'▰':r==='tokens'?'◈':icon(r))+fmt(s.res[r]??s.tokens),'res '+r)).join('')+'</section>';
 $('#nav').textContent=s.login||s.steps.some(x=>x.done&&!x.claimed)||s.news?'☰ 🔴':'☰';
 if(first&&s.news)toast(s.news);
 if(first&&s.log.length)toast('Последнее завершение · '+name(kind(s.log.at(-1).k)));
 render();return true;
}
const group=(title,units)=>'<h3>'+title+'</h3><div class="cards">'+units.map(u=>panel('<img loading="lazy" src="'+picture(u)+'" alt="">'+u.name,'<p>В строю '+(s.army[u.id]||0)+'<br>Бункер '+(s.safe.army[u.id]||0)+'<br>Ранено '+(s.wounded[u.id]||0)+'<br>В походе '+s.marches.reduce((n,m)=>n+(m.enemy?0:m.army[u.id]||0),0)+'</p>')).join('')+'</div>';
function army(){return Object.entries(s.space).map(([k,m])=>group(name(k)+' · '+m.used+' / '+m.max,s.roster.filter(u=>u.kind===k))).join('')}
function hiring(k){
 return s.catalog[k].map(u=>{
  const m=s.space[u.kind],max=Math.max(0,m.max-m.used);
  return '<article class="unit '+(u.available?'':'lock')+'"><img loading="lazy" src="'+picture(u)+'" alt=""><div><b>'+u.name+'</b><p>'+u.stats.map((n,i)=>n?name(['damage','armor','cargo','march'][i])+' +'+n:'').filter(Boolean).join(' · ')+'</p><p>'+entries(u.price)+' · '+duration(u.seconds)+' за 1</p>'+
 (u.available?qty(u.id,max,Math.min(1,max))+btn('Нанять · мест '+max,'hire '+u.id,!max):'🔒 Ур. '+u.vk)+'</div></article>';
 }).join('');
}
function bunker(){
 return '<p>На каждый ресурс до '+fmt(s.hide.res)+' · бойцов всего '+s.hide.army+'</p>'+
 Object.keys(s.safe.res).map(r=>panel(name(r),qty(r,Math.floor(Math.max(s.safe.res[r],Math.min(s.hide.res,s.res[r]+s.safe.res[r]))),s.safe.res[r]))).join('')+
 s.roster.filter(u=>u.kind==='troops'&&(s.army[u.id]||s.safe.army[u.id])).map(u=>panel('<img class="mini" src="'+picture(u)+'">'+u.name,qty(u.id,(s.army[u.id]||0)+(s.safe.army[u.id]||0),s.safe.army[u.id]||0))).join('')+btn('Сохранить','reserve')+btn('Вернуть всё','release');
}
function tree(){
 return Object.entries(s.branches).map(([b,ids])=>'<h3>'+name(b)+'</h3>'+ids.map(id=>'<p>'+name(id)+'</p><div class="line">'+s.tech.filter(n=>n.id.startsWith(b+':'+id+':')).map(n=>btn('⬡ '+n.l+' '+(n.lock?'🔒':'↑'),'node '+n.id)).join('')+'</div>').join('')).join('');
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
 if(job)out+=panel(name(job.op)+' · <time data-end="'+job.end+'"></time>',btn('Завершить · ◈ '+job.cost,'boost tokens '+job.uid)+Object.keys(s.bag).filter(k=>s.bag[k]&&k.includes(':')&&['any',job.type].includes(kind(k))).map(k=>btn(item(k),'boost '+k+' '+job.uid)).join(''));
 if(tab==='hire')return tabs+out+hiring(page);
 if(tab==='army')return tabs+out+army();
 if(tab==='reserve')return tabs+out+bunker();
 if(tab==='research')return tabs+out+tree();
 if(tab==='invite')return tabs+out+social();
 if(tab==='marches')return tabs+out+'<p>Маршей нет</p>';
 if(tab==='wounded')return tabs+out+'<p>Коек '+s.beds+'</p>'+(s.roster.filter(u=>s.wounded[u.id]).map(u=>panel(u.name,'<p>'+entries(s.healing[u.id].price)+' · '+duration(s.healing[u.id].seconds)+'</p>'+qty(u.id,s.wounded[u.id])+btn('Лечить','heal '+u.id))).join('')||'Пусто');
 const locked=plan.need.length>0;
 const upcoming=s.catalog[page]?.find(u=>!u.available);
 return tabs+out+'<div id="model"></div><p>'+desc[b]+'</p>'+panel('Уровень '+p.l+' · '+plan.effect.join(' / ')+' → '+plan.after.join(' / '),locked?'<p>🔒 '+plan.need.map(name).join(', ')+'</p>':'<p>'+entries(plan.price)+' · '+duration(plan.seconds)+'</p>'+btn('Улучшить','build '+page,!!job))+
 (plan.output?'<p>'+fmt(plan.output)+' в час</p>'+btn('Собрать','collect'):'')+(upcoming?panel('<img class="mini" src="'+picture(upcoming)+'">'+upcoming.name,' · Ур. '+upcoming.vk):'')+(b==='hangar'?'<p>🔒 Боевая авиация · скоро</p>':'');
}

function content(){
 if(s.sites[page])return building();
 switch(page){
 case 'menu':return '<div class="tiles">'+['sites','bag','tasks','login','shop','army','rank','alliances','news','profile'].map(k=>btn(name(k)+((k==='login'&&s.login||k==='tasks'&&s.steps.some(x=>x.done&&!x.claimed))?' 🔴':''),'go '+k)).join('')+btn('🔒 Карта · скоро','',true)+'</div>';
 case 'sites':return '<div class="tiles">'+Object.values(s.sites).map(p=>btn(name(kind(p.k))+' · '+p.l,'go '+p.k)).join('')+'</div>'+Object.values(s.offers).map(p=>panel(name(kind(p.k))+' · штаб '+p.level,'<p>'+entries(p.price)+'</p>'+btn('Разместить','place '+p.k,!!p.need.length))).join('');
 case 'army':return army();
 case 'bag':return Object.entries(s.bag).filter(([,n])=>n>0).map(([id,n])=>panel(item(id)+' × '+fmt(n),id.includes(':')?'<p>Выберите таймер здания</p>':qty(id,n)+btn('Открыть','open '+id))).join('')||'Пусто';
 case 'login':return s.dailyGifts.map((g,i)=>panel('День '+(i+1),'<p>'+entries(g)+'</p>'+(s.login&&i===s.streak%7?btn('Забрать','login'):i<s.streak?'✓':''))).join('')+'<p>Редкий командир · в разработке</p>';
 case 'tasks':return s.steps.map(x=>panel(x.goal?'Штаб '+x.goal:name(x.key||x.id),'<p>'+(x.need?x.n+' / '+x.need+' · ':'')+entries(x.reward)+'</p>'+btn(x.claimed?'Получено':'Забрать','claim '+x.id,!x.done||x.claimed))).join('');
 case 'shop':return '<p>Жетоны · '+s.tokens+' · потрачено '+s.spent+'</p>'+['fuel','energy','food'].map(id=>btn(name(id)+' × '+s.shop.resource+' · ◈ '+s.shop.price,'buy '+id)).join('')+s.shop.types.map(t=>panel(name(t),'<div class="tiles">'+s.shop.durations.map((d,i)=>btn(duration(d)+' · ◈ '+s.shop.fees[i],'buy '+t+':'+d)).join('')+'</div>')).join('')+btn('Звёзды Telegram · скоро','',true);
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
 sheet.scrollTop=top;times();
}
function go(k){page=k;tab='';render(false);if(k==='alliances'||k==='rank')send({op:k})}
function times(){if(s)sheet.querySelectorAll('time').forEach(el=>el.textContent=duration((+el.dataset.end-clock())/1000))}
function set(row,n){
 const slider=row.firstChild;slider.value=n;row.lastElementChild.previousElementSibling.value=slider.value;
}
root.oninput=e=>{if(e.target.closest('.qty')&&e.target.value!=='')set(e.target.parentElement,e.target.value)};
$('#nav').onclick=()=>go(page?'':'menu');
root.addEventListener('click',async e=>{
 const el=e.target.closest('[data-c]');if(!el||pending)return;
 const [op,id,value]=el.dataset.c.split(' ');
 if(op==='refresh')return send({op:'state'});
 if(!s)return;
 if(op==='go')return go(id);
 if(op==='close')return go('');
 if(op==='max')return set(el.parentElement,el.parentElement.firstChild.max);
 if(op==='res')return toast(name(id)+' · '+fmt(s.res[id]??s.tokens)+(s.income[id]?' / '+fmt(s.caps[id])+' · +'+fmt(s.income[id])+'/ч':''));
 if(op==='tab'){tab=id;render(false);if(id==='invite')send({op:'alliances'});return}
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
