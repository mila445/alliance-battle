import {winter,season} from './winter.js';
import {warmCards} from './delivery.js';
import {art} from './insignia.js';
import {startAudio,sound,audible,toggleSound,volume,setVolume,announce,voiced} from './sound.js';
import {tr,lang,languages,selectLanguage} from './i18n.js';
import {quality,setGraphics,autoLevel,scene} from './core.js';
import {sync,visitBase,preview,annotate,place,panelOpen,startEdit,autoPlace,thumb,naming} from './sector.js';
import {startTutor,replayTutor,teaching} from './tutor.js';
import {tryPickBuilding} from './labels.js';
import {connectMiniApp} from './mini-app.js';
import {wallThumb,lastPose} from './walls.js';
import {picture} from './vehicles.js';
import {siteBar,adviceBox,advise,defenseOf,verdictLine,tripCard,reportCard} from './battle.js';
import {disc,roll,tones,wheelModel,wheelButton} from './wheel.js';
import {chips,muster,carryNote} from './power.js';
import {inviteWindow,inviteFeast,inviteBadge,inviteReady,inviteLink,inviteText} from './invite.js';
import {vipBadge,vipWindow,vipFeast,vipTone} from './vip.js';
import {initData} from './topbar.js';
import {keepTidy} from './tidy.js';
if(winter)document.documentElement.classList.add('winter');
const css=document.createElement('link');css.rel='stylesheet';css.href='command.css'+(globalThis.BUILD||'');
const look=css.cloneNode();look.href='theme.css'+(globalThis.BUILD||'');document.head.append(css,look);
const root=document.createElement('div');root.id='ops';
root.innerHTML='<header></header><nav><button id="nav" aria-expanded="false">☰</button><div id="tools"></div></nav><button id="planet" data-c="map"></button><button id="fortune" data-c="go wheel" hidden></button><button id="comrades" data-c="go comrades" hidden></button><div id="shade"></div><div id="sheet" role="dialog" aria-modal="true" aria-labelledby="windowTitle"></div><output hidden></output>';
document.body.append(root);
keepTidy(root);
const $=sel=>root.querySelector(sel),sheet=$('#sheet'),header=$('header');
const plain=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const names=()=>({vip:tr('Мой VIP'),comrades:tr('Пригласи друга'),wheel:tr('Рулетка'),spin:tr('Прокрут рулетки'),cmd:tr('Командир'),allies:tr('Союзники'),aid:tr('Подкрепление'),places:tr('Точки рядом'),shield:tr('Щит'),turret:tr('Турель'),raid:tr('Атака базы'),relocate:tr('Переезд'),region:tr('Карта региона'),report:tr('Сводка'),hammer:tr('Стройка'),scouts:tr('Разведчики'),walls:tr('Стены и турели'),
 hq:tr('Штаб'),voenkomat:tr('Военкомат'),barracks:tr('Казарма'),pump:tr('Качалка'),tank:tr('Резервуар'),wind:tr('Ветрогенератор'),kitchen:tr('Полевая кухня'),warehouse:tr('Склад'),'warehouse:1':tr('Резервный склад'),factory:tr('Танковый завод'),hospital:tr('Госпиталь'),clan:tr('Альянс'),bunker:tr('Бункер'),gun:tr('Турель'),range:tr('Полигон'),airfield:tr('Аэродром'),hangar:tr('Ангар'),research:tr('Исследования'),intel:tr('Радар'),
 troops:tr('Пехота'),vehicles:tr('Техника'),air:tr('Авиация'),fuel:tr('Топливо'),energy:tr('Энергия'),food:tr('Еда'),tokens:tr('Жетоны'),steel:tr('Сталь'),army:tr('Армия'),bag:tr('Рюкзак'),tasks:tr('Задания'),login:tr('Ежедневный вход'),shop:tr('Магазин'),rank:tr('Рейтинг'),news:tr('Новости'),profile:tr('Настройки'),menu:tr('Командование'),construction:tr('Строительство'),march:tr('Скорость марша'),cargo:tr('Груз'),speed:tr('Скорость найма'),armor:tr('Защита'),damage:tr('Урон'),beds:tr('Полевая медицина'),tanks:tr('Топливные ёмкости'),storage:tr('Место на складе'),economy:tr('Экономика'),heal:tr('Лечение'),build:tr('Стройка'),any:tr('Общий'),builder:tr('Второй строитель'),study:tr('Завершить исследование'),collect:tr('Собрать ресурсы'),recruit:tr('Нанять бойцов'),assist:tr('Помочь союзнику'),boost:tr('Ускорить таймер'),upgrade:tr('Улучшить здание'),pump2:tr('Две качалки'),rifles:tr('Нанять 5 стрелков'),studyStart:tr('Начать исследование'),alliances:tr('Альянсы'),marches:tr('Марши'),hire:tr('Найм'),reserve:tr('Укрытие'),wounded:tr('Раненые'),info:tr('Обзор'),sites:tr('Здания'),invite:tr('Ваш альянс')
});
const desc=()=>({'warehouse:1':tr('Ещё один склад для еды и энергии. Его место прибавляется к основному складу.'),hq:tr('Задаёт предел уровней зданий и открывает новые участки базы.'),voenkomat:tr('Готовит бойцов. Места для них дают казармы.'),barracks:tr('Увеличивает численность пехоты.'),pump:tr('Добывает топливо для техники и строительства.'),wind:tr('Снабжает базу энергией.'),kitchen:tr('Готовит продовольствие для армии.'),tank:tr('Увеличивает запас топлива.'),warehouse:tr('Хранит еду и энергию.'),factory:tr('Выпускает транспорт и танки. Места даёт полигон.'),range:tr('Увеличивает лимит наземной техники.'),airfield:tr('Увеличивает число мест для авиации.'),hangar:tr('Выпускает самолёты, вертолёты и санитарную авиацию.'),gun:tr('Оборона периметра. Бои появятся с картой.'),hospital:tr('Возвращает раненых в строй. Ранения появятся с боями.'),research:tr('Усиливает производство и войска.'),intel:tr('Собирает данные о приближающихся отрядах.'),clan:tr('Вступайте в альянс и ускоряйте стройки друг друга.'),bunker:tr('Укрывает запасы и пехоту. Спрятанные бойцы остаются в лимите армии.')});
// Подробности по «Подробнее ▾»: одна строка видна сразу (desc), остальное раскрывается.
const more=()=>({
 hq:tr('Каждый уровень штаба открывает новые здания и поднимает предел уровней остальных построек. Для улучшения нужны склад, исследования и здания по очереди — список требований виден в окне.'),
 voenkomat:tr('На карточке бойца написано, куда его ставить: в атаку, домой, на точку или за добычей.')+' '+tr('Здесь нанимают пехоту и полевых медиков. Партия ограничена уровнем здания; военкоматов можно построить до четырёх, и каждый нанимает отдельно.'),
 barracks:tr('Казармы дают места для пехоты. Без свободных мест нанять бойцов нельзя.'),
 pump:tr('Качалка добывает топливо каждый час. Топливо тратится на технику, авиацию и улучшения. Собранное хранится в резервуарах.'),
 wind:tr('Ветрогенератор вырабатывает энергию для строительства, найма и исследований. Энергия хранится на складе.'),
 kitchen:tr('Кухня готовит еду. Еда нужна для найма и лечения раненых. Хранится на складе.'),
 tank:tr('Резервуары хранят топливо. Когда они полны, качалки простаивают.'),
 'warehouse:1':tr('Когда место заканчивается, кухни и ветрогенераторы останавливаются. С резервным складом они работают дольше, и вы не теряете добычу, пока вас нет в игре. Запасы у складов общие, перекладывать ничего не нужно. Резервный склад улучшается отдельно от основного, до 30 уровня, но не выше уровня штаба.'),
 warehouse:tr('Сюда попадают еда с кухонь, энергия с ветрогенераторов и добыча из походов. Когда склад полон, кухни и ветрогенераторы останавливаются, поэтому перед долгим отсутствием освободите место. Топливо хранится отдельно, в резервуарах. Чем больше склад, тем крупнее пачки ресурсов в магазине. Со штаба 15 можно построить ещё и резервный склад.'),
 factory:tr('Завод выпускает технику: броню, тягачи и танки. Нужна сталь. Места для техники дают полигоны.'),
 range:tr('Полигон даёт места для техники. Чем выше уровень, тем больше машин можно держать.'),
 airfield:tr('Аэродром даёт места для авиации.'),
 hangar:tr('Ангар выпускает самолёты, вертолёты и санавиацию. Авиация только атакует и не защищает базу. «Кабан» вывозит больше всего добычи.'),
 hospital:tr('После боя часть потерь — раненые, их можно вылечить за еду. На лечение есть 24 часа, потом раненые потеряны. Медики в отряде спасают больше бойцов.')+' '+(s?.strict?tr('В походе спасают только медики: без них павшие гибнут насовсем. Дома часть бойцов спасает сам госпиталь.')+' ':'')+tr('Ночной спецназ, Т-98Н, Санавиацию и «Титан» госпиталь возвращает сразу, но только за жетоны.'),
 clan:tr('Альянс объединяет игроков: союзники ускоряют вашу стройку, а вы — их.')+' '+tr('Одна помощь снимает 1% времени стройки, но не меньше минуты. Помощник получает ресурсы в рюкзак, до 10 раз в день. Чем выше уровень здания, тем больше союзников помогут.'),
 bunker:tr('Бункер прячет ресурсы и войска от ограбления. Вместимость растёт с уровнем.'),
 research:tr('Центр исследований даёт постоянные бонусы: добыча, урон, защита, скорость марша и найма. Следующий пункт открывается после 3 уровней предыдущего.'),
 intel:tr('Радар показывает марши на вашу базу и защищает от вражеской разведки. Чем выше уровень, тем больше видно о противнике.')
});
const why=()=>({
 pump2:tr('Топливо — основа всего: на него строятся здания и нанимаются войска.'),
 rifles:tr('Стрелки — первая армия. Они защищают базу и выполняют задания.'),
 hq:tr('Штаб открывает новые здания и уровни.'),
 kitchen:tr('Больше еды — больше бойцов и быстрее лечение.'),
 warehouse:tr('Больше места — ресурсы не пропадают, пока вас нет.'),
 clan:tr('Союзники помогают ускорять стройку.'),
 research:tr('Исследования дают постоянные бонусы.'),
 studyStart:tr('Первый узел экономики увеличит добычу.'),
 study:tr('Исследование идёт само, его можно ускорить.'),
 collect:tr('Заберите добычу со зданий.'),recruit:tr('Наймите бойцов в военкомате.'),study2:tr('Завершите исследование в лаборатории.'),
 assist:tr('Ускорьте стройку союзника в альянсе.'),upgrade:tr('Улучшите любое здание.'),boost:tr('Используйте любой ускоритель.'),
 goal:tr('Следующий уровень штаба откроет новые здания и награду.')
});
const detail=text=>text?'<details class="more"><summary>'+tr('Подробнее')+' ▾</summary><p>'+text+'</p></details>':'';
// Нажали на большую ёлку в городке Санты.
const treeGift=()=>{if(winter)import('./winter-gift.js').then(m=>m.treeGift())};
const errors=()=>({soldout:tr('Всё раскуплено'),owned:tr('Это у вас уже есть'),ended:tr('Продажа закончилась'),early:tr('Откроется 1 января'),waves:tr('К этой базе уже едут три твоих отряда'),spins:tr('Нет прокрутов'),off:tr('Рулетка сейчас закрыта'),closed:tr('Сначала постройте нужное здание'),occupied:tr('Клетка занята или слишком близко к соседям'),payment:tr("Ошибка оплаты"),terms:tr('Сначала примите условия'),rate:tr('Слишком часто. Подождите секунду'),limit:tr('Превышен лимит'),busy:tr('Уже занято'),builders:tr('Строители заняты'),funds:tr('Недостаточно ресурсов'),full:tr('Нет свободного места'),tokens:tr('Не хватает жетонов'),size:tr('Не помещается'),friend:tr('Союзников атаковать нельзя'),rejoin:tr('Новый альянс можно выбрать через 24 часа'),leader:tr('Это может только лидер'),wait:tr('Повторить можно через сутки'),banned:tr('Доступ закрыт'),again:tr('Эту базу вы уже грабили за последние 12 часов'),locked:tr('Пока недоступно'),taken:tr('Название занято'),name:tr('Введите от 2 до 22 букв или цифр'),unavailable:tr('Помощь уже недоступна')});
let previousLang,cached;
const labels=()=>{if(previousLang!==lang){previousLang=lang;cached=names()}return cached};
const site=k=>k==='warehouse:1'?k:kind(k);
const name=k=>labels()[k]||k,kind=k=>k.split(':')[0],fmt=n=>Math.floor(n).toLocaleString(lang);
const duration=(n,limit=2)=>{
 n=Math.max(0,Math.ceil(n));
 const parts=[[86400,'д'],[3600,'ч'],[60,'мин'],[1,'с']],out=[];
 for(const [scale,key] of parts){
  const value=Math.floor(n/scale);n%=scale;
  if(value)out.push(value+' '+tr(key));
  if(out.length===limit)break;
 }
 return out.join(' ')||'0 '+tr('с');
};
const item=id=>kind(id)==='squad'?tr(s.roster.find(u=>u.id===id.slice(6))?.name||id):name(kind(id))+(id.includes(':')?' '+duration(+id.split(':')[1]):'');
const entries=o=>Object.entries(o).map(([k,n])=>k==='squad'?'<span class="price"><img class="mini" alt="" src="'+picture(s.roster.find(u=>u.id===n.id))+'">'+tr(s.roster.find(u=>u.id===n.id).name)+' × '+n.n+'</span>':['fuel','food','energy','steel','tokens'].includes(k)?'<span class="price" title="'+name(k)+'" aria-label="'+name(k)+' '+fmt(n)+'">'+art(k)+fmt(n)+'</span>':'<span class="price goods" title="'+item(k)+'" aria-label="'+item(k)+' × '+fmt(n)+'"><i>'+art(k)+'</i><b>'+(k.includes(':')?duration(+k.split(':')[1]):name(k))+'</b><small>'+(k.includes(':')?name(kind(k)):'')+'</small><em>× '+fmt(n)+'</em></span>').join(' ');
let crestIndex=0;
const colors=['#b4bfc6','#da9166','#d4e4fa','#90df74','#4ee4b6','#60c8ff','#8e99ff','#c089ff','#ff80b8','#ffc24b','#ff6348'];
const motifs=[
 'M10 8L19 14L24 11L29 14L38 8L34 25L24 37L14 25ZM15 18L22 23L17 23ZM33 18L26 23L31 23ZM21 28H27L24 32Z',
 'M11 16L16 10L24 13L32 10L37 16L34 29L24 35L14 29ZM19 12L22 19L23 12H25L26 19L29 12M12 18L20 21L13 22M36 18L28 21L35 22M15 26L20 25L16 29M33 26L28 25L32 29M21 27H27L24 31Z',
 'M21 19L24 15L27 19L32 17L34 10L35 18L28 22L38 19L39 24L35 22L29 25L36 27L37 32L33 29L28 28L29 34L24 38L19 34L20 28L15 29L11 32L12 27L19 25L13 22L9 24L10 19L20 22L13 18L14 10L16 17Z',
 'M10 9L16 11L33 30L36 27L38 30L35 33L38 36L35 38L32 35L29 38L27 35L30 32L12 15ZM38 9L36 15L17 34L20 36L17 38L10 30L12 27L15 30L32 11Z',
 'M12 32L17 23L15 19Q14 11 23 11L29 16V19H23L24 22H36V20H39V24H32L29 29H26V25L20 30V36Z',
 'M8 13L21 18L24 11L27 18L40 13L36 20L29 23L37 22L32 27L28 26L24 37L20 26L16 27L11 22L19 23L12 20Z',
 'M13 18Q24 5 35 18L34 26L29 29L28 35H20L19 29L14 26ZM16 19L22 22L21 25H17ZM32 19L26 22L27 25H31ZM24 25L22 29H26Z',
 'M24 8L29 18L39 20L31 27L33 37L24 31L15 37L17 27L9 20L19 18ZM24 17L21 25L27 25Z',
 'M25 9L30 11L27 19H35L19 37L22 26H14Z',
 'M13 29V18L18 12H30L35 18V29L30 33V23L26 25V36H22V25L18 23V33ZM15 17L22 20V23L15 21ZM33 17L26 20V23L33 21Z'
];
function crest(index=0){
 const i=motifs[index]?index:0;
 const rim=i%2?'M24 2L46 23L24 46L2 23Z':'M4 5L24 2L44 5V22Q43 35 24 46Q5 35 4 22Z';
 return '<svg class="badge" viewBox="0 0 48 48"><path d="'+rim+'" fill="#151f26" stroke="#efce8d" stroke-width="2"/><path d="'+rim+'" transform="translate(3.6 3.6) scale(.85)" fill="'+colors[i+1]+'" fill-opacity=".24" stroke="'+colors[i+1]+'"/><path d="'+motifs[i]+'" fill-rule="evenodd" fill="#ffe3a7" stroke="#120f0b" stroke-width=".85"/><path d="M9 13L24 5L37 12L14 29Z" fill="#fff" opacity=".16"/></svg>';
}
const btn=(label,cmd,disabled=false)=>'<button data-c="'+cmd+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
const panel=(title,body)=>'<article><b>'+title+'</b>'+body+'</article>';
const qty=(id,max,val=1)=>'<div class="qty" data-id="'+id+'"><input type="range" min="0" max="'+max+'" value="'+val+'"><input aria-label="'+tr('Количество')+'" type="number" inputmode="numeric" min="0" max="'+max+'" value="'+val+'">'+btn(tr('Макс'),'max')+'</div>';
// Фото игрока поверх нашей картинки: не загрузилось — остаётся наша.
const face=photo=>'<i class="face">'+art('avatar')+(photo?'<img alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()" src="'+plain(photo)+'">':'')+'</i>';
const regionName=p=>p.type?tr(({steel:'Металлургический завод',food:'Столовая',energy:'Большой ветрогенератор',fuel:'Большая качалка',tokens:'Хранилище жетонов'})[p.type]):p.name;
const coord=p=>'X: '+p.x+' · Y: '+p.y;
function groupLink(map,x,y){
 const area=map.groups?.find(g=>Math.hypot(x-g.x,y-g.y)<=g.radius);
 return area&&/^https:\/\/t\.me\/[\w+_-]+$/.test(area.link)?'<p><a style="color:#ffdf9c" target="_blank" rel="noopener noreferrer" href="'+plain(area.link)+'">'+tr('Вступить в группу')+'</a></p>':'';
}
// Меню над чужой базой: атака, разведка, просмотр (только после удачной разведки).
function baseMenu(p){
 const icon={
  eye:'M2 12Q12-2 22 12Q12 26 2 12ZM16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12',
  scan:'M4 5L18 19Q7 23 4 5ZM11 12L16 7M15 3Q21 3 21 9M13 6Q18 6 18 11M9 18L7 22H16',
  attack:'M3 3L7 4L20 17L17 20L4 7ZM14 20L20 14M19 19L22 22M3 22L10 15M4 14L10 20M15 9L21 3L20 7L17 10',
  friend:'M8 11A4 4 0 1 1 8 3A4 4 0 1 1 8 11M1 21Q1 13 8 13Q15 13 15 21M18 8V16M14 12H22',
  home:'M2 12L12 3L22 12M5 10V21H10V14H14V21H19V10',
  back:'M9 3L2 10L9 17M3 10H15A6 6 0 0 1 15 22H10'
 };
 function action(key,label,cmd,disabled=false){
  const face='<i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="'+icon[key]+'"/></svg></i>';
  return btn(face+'<span>'+tr(label)+'</span>',cmd,disabled);
 }
 if(p.mine)return action('home','На базу','map')+action('eye','Штаб','go hq');
 const suffix=p.id,point=!!p.type;
 const info=action('eye','Обзор','go region:'+(point?'':'view:')+suffix,!point&&!s.seen?.[suffix]);
 const m=s.marches.find(m=>(m.to===p.id||m.target===p.id)&&!m.enemy&&m.kind!=='return');
 if(m)return info+action('back',m.kind==='camp'?'Вернуть войско':'Отменить марш','recall '+m.uid);
 if(!point&&relation(suffix))return action('eye','База','visit '+suffix)+action('attack','Помощь','go region:aid:'+suffix);
 const bond=point||s.sent?.includes(suffix)?'':action('friend','Дружба','friend ask '+suffix);
 return info+bond+action('scan','Разведка','go region:'+(point?'scan:':'')+suffix,p.shield>clock())+
  action('attack','Атаковать','go region:attack:'+suffix,!!(p.busy&&!p.contestable||point&&p.friend||p.occupied||p.shield>clock()||p.graceUntil>clock()));
}
const power=(u,n,site)=>chips(u,s,{fmt,tr},n,site);
const selection=u=>panel('<img loading="lazy" class="mini" alt="" src="'+picture(u)+'">'+tr(u.name)+' × '+fmt(s.army[u.id]),power(u,s.army[u.id])+qty(u.id,s.army[u.id],0));
const warKit=()=>({btn,face,plain,fmt,picture,clock,entries,duration,regionName,name,extra:tripActions});
const chosen=()=>Object.fromEntries([...sheet.querySelectorAll('.qty')].map(row=>[row.dataset.id,+row.firstChild.value]).filter(([,n])=>n>0));
// Под рукой всегда итог боя, а на карточках — сумма за выбранных бойцов (никто не выбран — за всех, кто дома).
function estimate(){
 const row=$('#forecast');if(!row||!s.estimate)return;
 const p=[...s.map.points,...s.map.bases].find(p=>p.id===row.dataset.id);
 for(const box of sheet.querySelectorAll('.qty')){
  const u=s.roster.find(u=>u.id===box.dataset.id),old=box.previousElementSibling,n=+box.firstChild.value;
  if(!u||!old?.classList.contains('stats')||+old.dataset.n===n)continue;
  old.outerHTML=power(u,n||s.army[u.id],p?.type?p:null).replace('<div','<div data-n="'+n+'"');
 }
 if(p){const army=chosen(),ids=Object.keys(army),bare=s.strict&&ids.length&&!ids.some(id=>s.roster.find(u=>u.id===id)?.med);row.innerHTML=verdictLine(s,p,army,{fmt})+(bare?'<small class="nomed">✚ '+tr('В отряде нет медиков: павшие погибнут насовсем.')+'</small>':'')}
}
// ---------- Союзники ----------
// Свой, союзник или враг: цвет табличек баз и захваченных точек.
function sides(){for(const b of [...s.map.bases,...s.map.points]){const pid=b.type?b.occupant&&b.owner:b.id;b.friend=!!pid&&!!relation(pid);b.foe=!!pid&&!b.friend&&!!s.foes?.[pid]}}
const relation=pid=>s.friends?.some(f=>f.pid===pid)?'friend':s.mates?.includes(pid)?'clan':null;
function aidCard(id){
 const p=s.map.bases.find(p=>p.id===id);
 if(!p)return tr('Цель недоступна');
 const units=s.roster.filter(u=>!u.scout&&s.army[u.id]>0);
 return '<h2>'+tr('Помощь')+' · '+plain(p.name)+'</h2><p>'+coord(p)+' · '+tr('Время марша')+' '+duration(p.eta,3)+'</p><p>'+tr('Войско встанет на базу союзника и поможет её защищать. Через 24 часа вернётся само, отозвать можно в любой момент.')+'</p>'+
  (units.length?units.map(selection).join('')+btn(tr('Отправить помощь'),'aid '+p.id).replace('<button','<button class="brass"'):'<p>'+tr('Нет войск дома.')+'</p>');
}
const inviteKit=()=>({btn,art,face,plain,fmt,unit:id=>{const u=s.roster.find(u=>u.id===id);return {name:u.name,image:picture(u)}}});
function allies(){
 const row=(f,extra)=>panel(face(f.photo)+plain(f.name)+' · <b class="bm">'+tr('БМ')+'</b> '+fmt(f.might||0),'<div class="allyButtons">'+extra+'</div>');
 const asks=(s.asks||[]).map(f=>row(f,btn(tr('Принять'),'friend yes '+f.pid).replace('<button','<button class="brass"')+btn(tr('Отклонить'),'friend no '+f.pid))).join('');
 const list=(s.friends||[]).map(f=>row(f,btn(tr('База'),'visit '+f.pid)+(f.until?'<small>'+tr('Дружба закончится через')+' <time data-end="'+f.until+'"></time></small>':btn(tr('Разорвать'),'friend break '+f.pid)))).join('');
 const guests=(s.aid||[]).map(g=>panel(tr('Отряд союзника')+' · '+plain(g.name),'<p>'+Object.entries(g.army).filter(([,n])=>n>0).map(([id,n])=>tr(s.roster.find(u=>u.id===id)?.name||id)+' × '+fmt(n)).join(' · ')+' · <time data-end="'+g.end+'"></time></p>')).join('');
 return (asks?'<h3>'+tr('Предлагают дружбу')+'</h3>'+asks:'')+'<h3>'+tr('Друзья')+' · '+(s.friends||[]).length+' / 20</h3>'+(list||'<p>'+tr('Пока никого. Нажмите на базу соседа на карте и выберите «Дружба».')+'</p>')+
  (guests?'<h3>'+tr('Охраняют вашу базу')+'</h3>'+guests:'')+'<p>'+tr('Друзья и соклановцы не могут атаковать друг друга.')+'</p>'+btn(tr('Пригласить друга'),'go comrades').replace('<button','<button class="brass"');
}
// Сколько ещё влезет на склад: лишнее из похода пропадает.
const roomFor=r=>Math.max(0,Math.floor(s.caps[r]-shown(r)));
function roomHint(p){
 const list=p.type?['fuel','energy','food'].filter(r=>r===p.type):['fuel','energy','food'];
 return s.strict&&list.length?'<p class="haulHint">'+tr('Сейчас на складе свободно')+' '+entries(Object.fromEntries(list.map(r=>[r,roomFor(r)])))+'. '+tr('Что не влезет, пропадёт.')+'</p>':'';
}
function strikeCard(id){
 const p=[...s.map.bases,...s.map.points].find(p=>p.id===id);
 if(!p)return tr('Цель недоступна');
 const base=!p.type,now=clock();
 const units=s.roster.filter(u=>(!u.scout||u.commander&&base)&&s.army[u.id]>0);
 const blocked=base?p.shield>now||p.graceUntil>now:p.going||p.friend||p.busy&&!p.contestable||p.occupied;
 const again=base&&(s.raidAt?.[p.id]||0)+s.againMs>now;
 const poor=again?'<p>⚠ '+tr('Эту базу вы уже грабили за последние 12 часов')+' · <time data-end="'+(s.raidAt[p.id]+s.againMs)+'"></time></p>':base&&p.dryUntil>now?'<p>⚠ '+tr('База уже разграблена за сутки')+' · '+tr('добычи не будет')+'</p>':'';
 const warn=poor+((base||p.busy)&&s.shield>now?'<p>⚠ '+tr('Атака снимет ваш щит навсегда.')+'</p>':'');
 return '<h2>⚔ '+plain(regionName(p))+'</h2><p>'+coord(p)+' · '+tr('Время марша')+' '+duration(p.eta,3)+'</p>'+warn+
  (p.going?'<p>'+tr('Ваш отряд уже едет сюда.')+'</p>':!base&&p.friend?'<p>'+tr('Здесь стоит ваш союзник.')+'</p>':blocked&&!base?'<p>'+tr('Занято')+'</p>':blocked&&p.graceUntil>now?'<p>🛡 '+tr('Передышка после налёта')+' · <time data-end="'+p.graceUntil+'"></time></p>':blocked?'<p>🛡 '+tr('База под щитом')+' · <time data-end="'+p.shield+'"></time></p>':'')+
  detail(tr(base?'Вне бункера можно забрать до 1/3, с 4-го по 14-й день до 1/6. Потеря 20% запасов даёт 2 ч без налётов. С намного более слабого игрока добыча меньше. Груз выживших ограничивает добычу.':'Охрану нужно разбить. Армия остаётся на точке и собирает добычу. Ехать может любой: кто приедет с вами в одну минуту, с тем сначала бой, а победитель бьётся с охраной. Занятую точку можно отжать. Союзники друг с другом не дерутся.'))+
  '<p class="rule">'+tr('Побеждает тот, у кого больше: ваш урон или защита цели. Чем больше перевес, тем меньше потерь. При равенстве устоит защитник.')+'</p>'+
  roomHint(p)+(blocked?'':adviceBox(s,p,warKit()))+(units.length?units.map(selection).join('')+'<div id="forecast" data-id="'+p.id+'"></div>'+btn('⚔ '+tr('Атаковать'),'strike '+p.id,blocked||again):'<p>'+tr('Нет войск дома.')+'</p>');
}
function viewCard(id){
 const v=s.seen?.[id];
 if(!v)return '<p>🔒 '+tr('Сначала сделайте разведку.')+'</p>';
 return '<h2>'+plain(v.name)+' · '+tr('Уровень')+' '+v.l+'</h2><p>'+tr('Разведка')+' · '+new Date(v.t).toLocaleString(lang)+'</p><p>'+plain(v.text)+'</p>'+
  (v.army?'<div class="cards">'+Object.entries(v.army).map(([id,n])=>{const u=s.roster.find(x=>x.id===id);return u?panel('<img loading="lazy" alt="" src="'+picture(u)+'">'+tr(u.name),'<br>× '+fmt(n)):''}).join('')+'</div>':'')+btn('⚔ '+tr('Атаковать'),'go region:attack:'+id);
}
function regionalCard(){
 const id=page.split(':')[1];
 if(id==='attack')return strikeCard(page.split(':')[2]);
 if(id==='aid')return aidCard(page.split(':')[2]);
 if(id==='view')return viewCard(page.split(':')[2]);
 const p=[...s.map.bases,...s.map.points].find(p=>p.id===(id==='scan'?page.split(':')[2]:id));
 if(id==='land'){
  const [, ,x,y]=page.split(':');
  const wait=s.map.moveAfter-clock();
  return '<h3>'+tr('Пустой участок')+' · '+coord({x,y})+'</h3><p>'+explain('relocate')+'</p>'+
   (wait>0?tr('Переезд доступен через')+' '+duration(wait/1000):s.marches.length?tr('Нельзя переехать сейчас'):
   s.bag.relocate?btn(tr('Перенести базу'),'relocate '+x+' '+y):btn(tr('Магазин')+' · '+tr('Переезд'),'relocationShop'))+groupLink(s.map,+x,+y);
 }
 if(!p)return tr('Точка выработана');
 const caption='<h2>'+plain(regionName(p))+'</h2><p>'+coord(p)+' · '+tr('Ярус')+' '+p.tier+'</p>'+groupLink(s.map,p.x,p.y);
 const travel='<p>'+tr('Расстояние')+' '+p.distance+' · '+tr('Время марша')+' '+duration(p.eta,3)+'</p>';
 if(p.type&&id!=='scan'){
  // До разведки видно, кто охраняет, но не сколько.
  const troops=(p.kinds||[]).map(k=>[s.roster.find(v=>v.id===k),p.guard?.[k]]).filter(([u])=>u);
  const guard=troops.length?(p.known?'':'<p>⚔ ≈'+fmt(p.strength)+' · '+tr('Точное число покажет разведка')+'</p>')+'<div class="cards">'+troops.map(([u,n])=>panel('<img loading="lazy" src="'+picture(u)+'" alt="">'+tr(u.name),' × '+(n==null?'?':fmt(n)))).join('')+'</div>':tr('Свободна');
  return caption+'<img class="siteArt" alt="" data-site="'+p.type+'">'+panel(tr('Осталось')+' '+entries({[p.type]:p.left}),'<p>'+tr('Всего на точке')+' '+entries({[p.type]:p.total})+'</p><p>'+tr('Время захвата')+' '+duration(p.normalHold)+(s.demo?' · '+tr('ТЕСТ')+' '+duration(p.hold):'')+'</p>')+
   travel+panel(p.occupied?tr('Занята вашей армией'):p.busy?face(p.occupantPhoto)+plain(p.occupant):tr(p.guarded?'Объект охраняется':'Охрана'),guard)+btn('⚔ '+tr(p.going?'Ваш отряд уже едет сюда.':'Атаковать'),'go region:attack:'+p.id,!!(p.going||p.friend||p.busy&&!p.contestable||p.occupied))+haulHint(p)+roomHint(p)+detail(tr('Отряд уйдёт домой, как только загрузится. Возвращаться можно, пока точка не опустеет. Если 12 часов никто не приходит, она наполнится заново.'));
 }
 const scouts=s.roster.filter(u=>u.scout&&s.army[u.id]>0);
 return caption+(p.type?'':'<p>'+tr('Уровень')+' '+p.l+' · '+tr('Сила')+' '+fmt(p.might)+'</p>')+travel+
  (s.shield>clock()&&(!p.type||p.busy)?'<p>⚠ '+tr('Разведка снимет ваш щит')+'</p>':'')+
  '<h3>'+tr('Разведка')+'</h3>'+detail(tr('Выберите дроны и БПЛА. Если разведка не удастся, часть техники будет потеряна.'))+
  (scouts.length?scouts.map(selection).join('')+btn(tr('Разведка'),'recon '+p.id):'<p>'+tr('Нет разведчиков. Нанимайте их в радаре или на заводе.')+'</p>'+btn(tr('Разведка'),'recon '+p.id,true));
}
// Сколько отсюда увезут войска, которые сейчас дома, и кого послать, чтобы забрать всё.
function haulHint(p){
 if(!s.estimate)return '';
 return siteBar(s,p,{fmt})+(p.type==='tokens'?'<p class="haulHint">'+tr('Сегодня с карты можно получить ещё')+' <b>'+fmt(s.estimate.today??0)+'</b> '+tr('из')+' '+fmt(s.estimate.day??0)+'</p>':'');
}
function mapSummary(){
 const own=s.marches.filter(m=>!m.enemy);
 const total=own.reduce((n,m)=>n+Object.values(m.army||{}).reduce((a,b)=>a+b,0),0);
 return (s.graceUntil>clock()?'<p>🛡 '+tr('Передышка после налёта')+' · <time data-end="'+s.graceUntil+'"></time></p>':'')+'<p>'+tr('Войска на карте')+' · '+fmt(total)+' / '+tr('Захваченные точки')+' · '+own.filter(m=>m.kind==='camp').length+'</p>';
}
// Что-то достроилось. Майор говорит «Стройка завершена», только когда больше ничего не строится:
// иначе фраза про готовый склад звучала под таймер штаба, который только что начался из очереди. Что именно готово, пишем всегда.
function finished(next){
 const since=s.log.at(-1)?.t||0,list=next.log.filter(j=>j.t>since),built=list.filter(j=>j.op==='build'),last=next.log.at(-1)?.op;
 const busy=next.jobs.some(j=>j.op==='build'),calm=!teaching();
 if(built.length)toast(tr('Построено')+' · '+[...new Map(built.map(j=>[j.k,j])).values()].slice(-3).map(j=>name(site(j.k))+' · '+tr('Ур.')+' '+j.n).join(', '));
 if(calm&&built.length&&!busy&&voiced[lang].includes('built'))return announce('built',lang);
 if(calm&&!built.length&&last==='study'&&voiced[lang].includes('studied'))return announce('studied',lang);
 sound(built.length||last==='study'?'finish':'confirmation');
}
let region,loadingMap=false;
let guest=localStorage.getItem('ab_guest');
if(!guest){guest=crypto.randomUUID().replaceAll('-','');localStorage.setItem('ab_guest',guest)}
let s,page='',tab='',pending=false,failures=0,stamp=0,timer,next=0,offline=false;
// Часы сервера без скачков: ответ в дороге бывает то быстрее, то дольше, и машины на карте дёргались бы на каждой сверке.
// Точнее всего самый быстрый ответ: на него и опираемся, понемногу отпуская, чтобы часы не ушли.
let lead=null;
// Украшение базы грузится, только если сервер его прислал: своё или чужое, когда мы в гостях.
// Новые склады: файл едет вместе с первым запросом к серверу, а экран загрузки ждёт его, чтобы облик не менялся на глазах.
let depotOn=false,wares=import('./depot.js').catch(()=>null);
function depot(){
 if(!s.depot||depotOn)return;depotOn=true;
 scene.userData.outfit=wares.then(m=>m||import('./depot.js?again')).then(m=>m.start()).catch(e=>{depotOn=false;console.warn('склады',e)});
}
let statueOn=false;
function statue(){
 if(!s.statue&&!guest2?.statues||statueOn)return;statueOn=true;
 // Собирается под экраном загрузки: на открытой базе это был бы рывок.
 import('./statue.js').then(m=>m.start(()=>s,{root,sound,toast,send,go,coin:n=>art('tokens')+'<b>'+fmt(n)+'</b>',shop:()=>{go('shop');tab='tags';render(false)},guest:()=>guest2,pulse:k=>pulse(k),panelOpen,clock,told,tell,busy:()=>!!(page||region||guest2||rolling||teaching()),calm:()=>!(page||region||guest2||rolling||teaching()||working()||root.querySelector('dialog[open],#grand,#tryStatue')||document.querySelector('#boot,#lesson:not([hidden])')||document.hidden)})).catch(()=>{statueOn=false});
}

function setClock(){const fresh=s.now-stamp;lead=lead===null||Math.abs(fresh-lead)>1500?fresh:Math.max(fresh,lead-4)}
const clock=()=>lead+performance.now();
annotate(name,clock,duration);
function toast(msg,ms=3000){const el=$('output');el.textContent=msg;el.hidden=false;clearTimeout(timer);timer=setTimeout(()=>el.hidden=true,ms)}
// Табличка после помощи союзнику: кому помогли, сколько времени сняли и что получили.
let thanks=null,thankTimer;
function thank(t,who){
 if(!t)return;
 let el=root.querySelector('#thanks');if(!el){el=document.createElement('div');el.id='thanks';el.setAttribute('role','status');el.onclick=()=>el.remove();root.append(el)}
 const each=t.each||0;
 el.innerHTML=art('alliances')+'<div><b>'+(who?tr('Вы помогли')+' · '+plain(who):tr('Помощь альянсу')+' · '+tr('строек')+' '+t.n)+'</b><p>−'+duration(t.ms/1000)+' '+tr('стройки')+'</p><p>'+(each?entries({fuel:each,energy:each,food:each})+' '+tr('в рюкзак'):tr('Награда за помощь на сегодня уже получена'))+'</p></div>';
 clearTimeout(thankTimer);thankTimer=setTimeout(()=>el.remove(),4500);sound('reward');
}
// Итог боя слышно сразу: фанфары за победу и отбитую атаку, литавры за поражение.
function verdict(list,since){
 const r=(list||[]).filter(r=>r.t>since).at(-1);if(!r)return;
 if(r.foe&&!r.foe.guard&&r.win!=null&&!teaching())toast(tr(r.win?'Ты разбил отряд':'Твой отряд разбил')+' '+r.foe.name);
 const has=k=>r.key===k||(r.text||'').startsWith(tr(k));
 if(has('Победа')||has('Атака отбита'))sound('win');else if(has('Поражение')||has('Оборона прорвана'))sound('lose');else if(has('Добыча доставлена'))sound('reward');
 const said=[['Атака отбита','held'],['Оборона прорвана','robbed'],['Победа','won'],['Поражение','lost'],['Добыча доставлена','home']].find(([k])=>has(k))?.[1];
 if(said&&!teaching())announce(said,lang);
}
// После запуска игра живёт только в Telegram: в обычном браузере показываем дорогу к боту, а не вечную загрузку.
function outside(old){
 if(root.querySelector('#outside'))return;
 offline=true;next=Infinity;
 const el=document.createElement('div');el.id='outside';el.setAttribute('role','alert');
 el.innerHTML='<h2>'+tr(old?'Открой игру заново':'Игра открывается в Telegram')+'</h2><p>'+tr(old?'Прошли сутки с прошлого входа. Закрой окно игры и снова нажми «Играть» в боте.':'Нажми кнопку, запусти бота и нажми «Играть».')+'</p><a href="https://t.me/AllianceBattleGameBot">'+tr('Открыть бота')+'</a>';
 document.body.append(el);
}
// Тихая сверка с сервером идёт сама по себе. Пока она в пути, нажатия не теряются: окна открываются сразу, а действие игрока ждёт её конца.
// Второе нажатие, пока едет само действие, по-прежнему не считается.
let flying=null;
const silent=a=>a.op==='state'||a.op==='window'||a.op==='squad'&&a.act==='chat'||a.act==='look'||a.op==='told';
async function send(action){
 while(pending&&flying&&!silent(action))await flying;
 if(pending)return false;
 pending=true;let landed;flying=silent(action)?new Promise(r=>landed=r):null;
 let data;
 try{
  const response=await fetch('https://alliance-battle.mi-la.workers.dev/v2',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({guest,initData,lang,arrival:!s,map:!!region||undefined,center:region?.center(),...action}),signal:AbortSignal.timeout(12000)});
  data=await response.json();
  if(response.status>=500)throw Error();
  if(data?.ok&&action.op==='claim'&&page==='tasks'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const card=[...sheet.querySelectorAll('[data-task]')].find(el=>el.dataset.task===action.id);
   if(card)await card.animate([{opacity:1,height:card.offsetHeight+'px'},{opacity:0,height:'0px',margin:0,padding:0}],{duration:240,easing:'ease-in',fill:'forwards'}).finished.catch(()=>{});
  }
 }catch{
  if(!failures)sound('error');++failures;offline=true;next=Date.now()+(failures>=3?30000:4000);
  if(data?.error==='maintenance'||failures>=3){
   failures=3;next=Date.now()+30000;
   sheet.classList.add('open');sheet.innerHTML='<h2>'+tr('БАЗА НА ОБСЛУЖИВАНИИ')+'</h2><p>'+tr('Штаб проводит работы. Скоро вернёмся')+'</p>'+btn(tr('Повторить'),'refresh');
  }else toast(tr('Нет связи с сервером'));
  return false;
 }finally{pending=false;flying=null;landed?.()}
 if(!data.ok&&!s&&['Вход не подтверждён','expired'].includes(data.error)){outside(data.error==='expired');return false}
 if(!data.ok){
  sound('error');offline=true;toast(errors()[data.error]||tr('Действие недоступно')+' · '+data.error);next=Date.now()+5000;
  // Не хватает ресурсов: сначала пачки из рюкзака, если их нет — магазин ресурсов.
  if(data.error==='funds'&&s){
   const own=['fuel','energy','food','steel'].find(r=>s.bag[r]>0);
   if(own){go('bag');tab=own}else{go('shop');tab='goods'}
   render(false);
  }
  return false;
 }
 if(['build','fence','turret','raid','march'].includes(action.op))pulse('medium');
 if(action.op==='window'&&s){
  if(region){s.map=data.state.map;sides();region.update(s)}
  return true;
 }
 // Время года сменилось: на экране загрузки начинаем заново, посреди игры только запоминаем до следующего входа.
 if(data.state&&season(!!data.state.winter,!s&&!data.thanks))return new Promise(()=>{});
 if(data.thanks)thanks=data.thanks;
 if(action.op==='erase')return !!data.ok;
 if(action.op==='visit'){enterBase(data.visit);return true}
 if(data.squad?.chat){
  // Чат обновляется на месте, чтобы не сбивать набор текста.
  const {chat:list,ids}=data.squad,known=new Map(chatLog.map(c=>[c.seq,c]));
  for(const c of list)known.set(c.seq,c);
  chatLog=[...known.values()].filter(c=>ids.includes(c.seq)).sort((a,b)=>a.seq-b.seq);
  chatSeen(data.state.chatSeq||chatLog.at(-1)?.seq);paintChat();return true;
 }
 const first=!s;
 if(first){startAudio();requestAnimationFrame(()=>warmCards(data.state.roster.filter(u=>!u.category&&!u.commander).map(picture)))}
 else if(data.state.log.at(-1)?.t!==s.log.at(-1)?.t)finished(data.state);
 else if(action.op==='boost')sound('maximize');
 else if(action.op==='buy')sound('token');
 else if(['claim','login','open'].includes(action.op))sound('reward');
 else if(['spin','pick'].includes(action.op));
 else if(action.op==='spins')sound('token');
 else if(['march','raid','aid'].includes(action.op))sound('march');
 else if(action.op==='scout')sound('intel');
 else if(['build','hire'].includes(action.op))sound(action.op);
 else if(['study','heal'].includes(action.op))sound(kind(action.k));
 else if(!['state','rank','alliances','told'].includes(action.op)&&action.act!=='look')sound('confirmation');
 if(!first&&data.state.marches.some(m=>m.enemy&&!s.marches.some(o=>o.uid===m.uid))){sound('raid');announce('raid',lang)}
 if(!first)verdict(data.state.reports,s.reports.at(-1)?.t||0);
 const inputs=action.op==='state'&&page?Array.from(sheet.querySelectorAll('.qty')).map(r=>[r.dataset.id,r.querySelector('input[type=number]').value]):[];
 failures=0;offline=false;stamp=performance.now();next=Date.now()+60000;const rank=s?.vip;s=data.state;scene.userData.mapView=s.map;setClock();statue();depot();queueMicrotask(drawStrip);
 sides();
 if(!first&&rank<s.vip)promote();
 // Подарок из чата: говорим и в игре, что он уже в рюкзаке.
 if(s.present){const key='present-'+s.pid;let old;try{old=+localStorage.getItem(key)||0}catch{}if(s.present.t>old){try{localStorage.setItem(key,s.present.t)}catch{}const g=s.present;setTimeout(()=>{toast('🎁 '+tr(g.from==='owner'?'Подарок от командования':'Подарок из чата')+(g.key==='tokens'||g.unit?'':' '+tr('в рюкзаке'))+': '+name(kind(g.key))+(g.key.includes(':')?' '+duration(+g.key.split(':')[1]):'')+' × '+g.n+(g.note?' · '+g.note:''),g.note?8000:3000);sound('reward')},first?3500:600)}}
 sync(s,send);region?.update(s);if(first)import('./boot.js').then(m=>m.revealBase()).then(()=>{let off;try{off=localStorage.getItem('ab_lesson')==='off'}catch{}if(!off)consent()});
 drawBar();
 status(first);
 render();
 offerFriend();
 if(data.link){
  const tg=window.Telegram?.WebApp;
  let opened=false;
  if(tg?.openInvoice)try{
   tg.openInvoice(data.link,()=>send({op:'state'}));opened=true;
  }catch{}
  if(!opened){
   const a=document.createElement('a');a.href=data.link;a.textContent=tr('Открыть счёт');
   a.target='_blank';a.rel='noopener';a.style.cssText='display:block;color:#ffe199;padding:14px';sheet.querySelector('.cap').after(a);sheet.scrollTop=0;
  }
 }
 for(const [id,n] of inputs){const row=Array.from(sheet.querySelectorAll('.qty')).find(r=>r.dataset.id===id);if(row)set(row,n)}
 return true;
}
const mustered=(u,note)=>muster(u,s,{fmt,tr,picture},note);
const held=u=>(s.army[u.id]||0)+(s.safe.army[u.id]||0)+(s.wounded[u.id]||0)+s.marches.reduce((n,m)=>n+(m.enemy?0:m.army?.[u.id]||0),0);
// Сила разведки складывается со всех разведчиков и сравнивается с радаром цели: 20 × уровень².
function scouting(){
 const power=Math.round(s.roster.filter(u=>u.scout).reduce((p,u)=>p+(s.army[u.id]||0)*u.scout,0)*(1+Math.min(.25,(s.army.cmdstealth||0)*.025)));
 return panel('📡 '+tr('Сила разведки')+' '+fmt(power),'<p>'+tr('Защита цели = 20 × (радар)². Сила ≥ защиты — видны ресурсы, ×2 — численность армии, ×4 — точный состав. Слабее защиты — теряется 20% разведчиков.')+'</p>'+detail(tr('Учебная цель имеет радар уровня вашего штаба. Для разведки соседей откройте карту.'))+btn(tr('Учебная разведка'),'scout',!power));
}
// Командиры стоят в штабе отдельно и мест в казармах не занимают.
const worth=u=>tr('Сила как у')+' '+u.worth+' × '+tr(u.like);
const talent=u=>({cmdtank:tr('Бьёт, держит удар и увозит добычу.'),cmdghost:tr('Бьёт, увозит много добычи и ускоряет марш. Защиты нет.'),cmdnuke:tr('Самый сильный удар в игре. Защиты нет.'),cmdstealth:tr('Усиливает всю разведку на 2,5%, вместе до 25%. В атаке прячет размер отряда от вражеского радара.')})[u.id];
function staff(){
 const list=s.roster.filter(u=>u.commander&&held(u)>0);
 return list.length?'<div class="staff"><h3>'+tr('Командиры')+'</h3>'+list.map(u=>mustered(u,'<p class="rankNote">'+worth(u)+'. '+talent(u)+(s.wounded[u.id]?' '+tr('Погиб, выкуп в госпитале')+'.':'')+'</p>')).join('')+'</div>':'';
}
// ---------- Рулетка ----------
let rolling=false,won=null;
const prizeUnit=k=>k.startsWith('squad:')?s.roster.find(u=>u.id===k.slice(6)):null;
const poolFace={troops:'rifle',medics:'10446',vehicles:'10467',scouts:'drone3',air:'10741'},poolName=k=>({troops:tr('Пехота'),medics:tr('Медики'),vehicles:tr('Техника'),scouts:tr('Разведка'),air:tr('Авиация')})[k];
const prizeIcon=k=>k.startsWith('pool:')?'<img alt="" src="'+picture(s.roster.find(u=>u.id===poolFace[k.slice(5)]))+'">':k==='cmd'?'<img alt="" src="img/commanders/all.webp">':prizeUnit(k)?'<img alt="" src="'+picture(prizeUnit(k))+'">':art(k);
const prizeName=k=>k.startsWith('pool:')?poolName(k.slice(5)):k==='cmd'?tr('Командиры на выбор'):item(k);
const short=n=>n>=10000?Math.floor(n/1000)+'K':n>=1000?Math.floor(n/100)/10+'K':n;
function closedBy(id){const need=s.closed?.[id];return need?tr('Откроется, когда построите')+': '+name(need[0])+(need[1]>1?' '+need[1]:''):''}
function wheel(){
 const w=s.wheel;if(!w?.open)return '<p>'+tr('Рулетка сейчас закрыта')+'</p>';
 const percent=v=>v.toLocaleString(lang,{maximumFractionDigits:4})+'%';
 const rows=[...w.prizes].sort((a,b)=>b.tier-a.tier||a.chance-b.chance);
 const odd=(p,tier)=>'<div style="--tone:'+tones[tier]+'"><i>'+prizeIcon(p.key)+'</i><span>'+prizeName(p.key)+(p.list?' ▾':' × '+fmt(p.n))+'</span><b>'+percent(p.chance)+'</b></div>';
 const all=Math.min(w.batch,w.have);
 return (w.hidden?'<p class="hint">'+tr('Рулетка выключена: её видишь только ты.')+'</p>':'')+(w.lucky?'<div class="luckyBar"><b>'+w.lucky.chance+'%</b><span>'+tr(luckyUnit().name)+'<small>'+tr('Час удачи')+' · '+luckyTime()+'</small></span></div>':'')+disc(w.prizes,p=>prizeIcon(p.key)+(p.list?'':'<b>'+(p.key==='cmd'?'★':short(p.n))+'</b>'))+
  '<p class="spinsLeft">'+tr('Прокрутов')+' · <b>'+fmt(w.have)+'</b></p><div class="spinRow">'+btn(tr('Крутить'),'spin 1',!w.have||rolling).replace('<button','<button class="brass"')+(all>1?btn(tr('Крутить')+' × '+all,'spin '+all,rolling).replace('<button','<button class="brass"'):'')+'</div>'+(w.picks?btn('★ '+tr('Выбрать командиров')+(w.picks>1?' · '+w.picks:''),'crown').replace('<button','<button class="brass buySpins"'):'')+
  (w.sale?'<h3>'+tr('Купить прокруты')+'</h3><div class="spinRow shelf">'+Object.entries(w.packs||{[w.pack]:w.price}).map(([n,price])=>btn('<b>× '+n+'</b><span>'+art('tokens')+' '+fmt(price)+'</span>','spins '+n,rolling)).join('')+'</div>':'')+
  (won?'<h3>'+tr('Выпало')+'</h3><div class="wonGrid">'+won.map(p=>{const u=prizeUnit(p.key),hero=u?.commander||p.key==='cmd';return '<article class="'+(hero?'hero':'')+'" style="--tone:'+tones[w.prizes[p.at]?.tier||0]+'">'+prizeIcon(p.key)+'<small>'+prizeName(p.key)+'</small><b>×'+fmt(p.n)+'</b>'+(p.kept?'<em>'+tr('в рюкзаке')+'</em>':'')+'</article>'}).join('')+'</div>':'')+
  '<article class="pity"><b>'+tr('Командир гарантирован')+'</b><progress max="'+w.sure+'" value="'+w.dry+'"></progress><p>'+tr('Самое позднее через')+' '+(w.sure-w.dry)+' '+tr('прокр.')+' '+tr('Повезёт раньше — отсчёт начнётся заново.')+'</p></article>'+
  '<p>'+tr('Бесплатно')+': '+w.free+' '+tr('прокр.')+' '+tr('на 7-й день ежедневного входа.')+'</p>'+
  '<h3>'+tr('Командиры')+'</h3><div class="cards duo">'+s.roster.filter(u=>u.commander).map(u=>panel('<img loading="lazy" decoding="async" src="'+picture(u)+'" alt="">'+tr(u.name),power(u,s.army[u.id])+'<p>'+worth(u)+'</p><p>'+talent(u)+'</p>'+(closedBy(u.id)?'<p>🔒 '+closedBy(u.id)+'</p>':''))).join('')+'</div>'+
  '<p>'+tr('В бою командир гибнет редко. Погибшего можно выкупить в госпитале.')+' '+entries({tokens:s.healing.cmdtank.tokens})+'</p><h3>'+tr('Шансы')+'</h3><div class="odds">'+rows.map(p=>p.list?'<details><summary>'+odd(p,p.tier)+'</summary>'+p.list.map(q=>odd(q,p.tier)).join('')+'</details>':odd(p,p.tier)).join('')+'</div><p>'+tr('Главный приз — пять командиров, каких именно, выбираешь сам. После него отсчёт до гарантии начинается заново. Что пока недоступно, ждёт в рюкзаке.')+'</p>';
}
async function turnWheel(n){
 if(rolling||!s.wheel?.have)return;
 rolling=true;won=null;
 for(const b of sheet.querySelectorAll('[data-c^=spin]'))b.disabled=true;
 sheet.scrollTo({top:0,behavior:'smooth'});
 try{
  if(!await send({op:'spin',n}))return;
  const list=s.wheel.last,prizes=s.wheel.prizes,best=list.reduce((a,p)=>prizes[p.at].tier>prizes[a.at].tier?p:a);
  await roll(sheet.querySelector('.wheelBox'),best.at,prizes.length,()=>sound('tick'));
  won=list;sound(best.key==='cmd'?'win':'reward');
 }finally{rolling=false;if(page==='wheel'){render();if(won&&s.wheel.picks)crown();else if(won)sheet.querySelector('.wonGrid')?.scrollIntoView({block:'center',behavior:'smooth'})}}
}
// Главный приз: сначала вылетает большая общая карточка, потом четыре командира на выбор.
let choice='';
function crown(quick=false){
 if($('#grand')||!s.wheel?.picks)return;
 const el=document.createElement('div');el.id='grand';el.className='crown';el.setAttribute('role','dialog');el.setAttribute('aria-label',tr('Главный приз!'));
 el.innerHTML='<i class="rays"></i><img class="trophy" alt="" src="img/commanders/all.webp"><h2>'+tr('Главный приз!')+'</h2><p>'+tr('Пять командиров на твой выбор')+'</p>';
 root.append(el);pulse('medium');
 choice=s.wheel.advice||'';
 const next=()=>{clearTimeout(timer);el.onclick=null;if(el.isConnected)crownPick()},timer=setTimeout(next,quick?0:2600);
 el.onclick=next;
}
function crownPick(){
 const el=$('#grand.crown');if(!el)return;
 const top=el.scrollTop,list=s.roster.filter(u=>u.commander),chosen=list.find(u=>u.id===choice);
 el.classList.add('pick');
 el.innerHTML='<i class="rays"></i><h2>'+tr('Выбери командиров')+'</h2><div class="four">'+list.map(u=>btn((u.id===s.wheel.advice?'<em>'+tr('Рекомендуем для твоего уровня')+'</em>':'')+'<img alt="" src="'+picture(u)+'"><strong>'+tr(u.name)+' <b>×'+s.wheel.reward+'</b></strong>'+power(u)+'<small>'+(closedBy(u.id)?'🔒 '+closedBy(u.id):'✓ '+tr('Сразу в строй'))+'</small>','crownset '+u.id).replace('<button','<button aria-pressed="'+(u.id===choice)+'"')).join('')+'</div>'+
  '<p class="why">'+(chosen?talent(chosen)+(chosen.id===s.wheel.advice?' '+tr('Этот род войск у тебя уже открыт, командиры сразу пойдут в бой.'):''):tr('Нажми на карточку'))+'</p>'+
  btn(chosen?tr('Забрать')+' '+tr(chosen.name)+' × '+s.wheel.reward:tr('Забрать'),'crownget',!chosen).replace('<button','<button class="brass"')+btn(tr('Позже'),'grand');
 el.scrollTop=top;
}
function army(){return panel(tr('Состав армии'),'<p class="figures">'+s.stats.map((v,i)=>'<span>'+name(['damage','armor','cargo','march'][i])+' <b>'+fmt(v)+'</b></span>').join('')+'</p>')+staff()+Object.entries(s.space).map(([k,m])=>{
 const list=s.roster.filter(u=>u.kind===k&&!u.commander&&held(u)>0);
 return '<article class="force"><b>'+name(k)+'<i>'+fmt(m.used)+' / '+fmt(m.max)+'</i></b><progress max="'+(m.max||1)+'" value="'+m.used+'"></progress>'+(s.percent?.[k]?.some(Boolean)?'<p class="boosts">'+tr('Исследования')+': '+['damage','armor','cargo'].map((x,i)=>s.percent[k][i]?name(x)+' +'+s.percent[k][i]+'%':'').filter(Boolean).join(' · ')+'</p>':'')+'</article>'+list.map(u=>mustered(u)).join('');
}).join('')}
// Для чего боец и куда его ставить. Метки: в атаку, оставить дома, держать точку, везти добычу, разведка.
const role=()=>({
 rifle:tr('Основа армии: стреляет и уносит добычу. Стоит дёшево, бери много.'),
 shield:tr('Лучшая защита среди пехоты. Оставляй дома или на захваченной точке. В атаке почти бесполезен.'),
 mg:tr('Бьёт втрое сильнее стрелка. Хорош в атаке, но защиты у него нет.'),
 sniper:tr('Очень сильный выстрел. Добычи несёт мало, отправляй вместе со стрелками.'),
 mortar:tr('Тяжёлый удар издалека. Добычу не несёт совсем.'),
 night:tr('Лучший боец пехоты: сильнее всех бьёт и больше всех несёт. Раненых госпиталь возвращает только за жетоны.'),
 10459:tr('Броня для обороны. Не стреляет. Ставь дома или на захваченной точке.'),
 10460:tr('Грузовик. Не стреляет, зато увозит больше всей техники и ускоряет марш.'),
 10468:tr('Вооружённый грузовик. Увозит много добычи и немного стреляет.'),
 10474:tr('Самый сильный танк: и атака, и защита. Раненые машины госпиталь возвращает только за жетоны.'),
 10743:tr('Транспортный самолёт. Не стреляет, но увозит больше всех добычи.'),
 10764:tr('Самый сильный удар в игре. Базу не защищает. Раненых госпиталь возвращает только за жетоны.')
});
const labelsOf=u=>u.scout?['scout']:u.med?['med']:({rifle:['attack','loot'],night:['attack','loot'],10460:['loot'],10468:['loot','attack'],10743:['loot'],shield:['home','hold'],10459:['home','hold']})[u.id]||(u.stats[1]?['attack','home','hold']:['attack']);
const purpose=u=>'<div class="purpose">'+labelsOf(u).map(k=>'<i class="'+k+'">'+tr(({attack:'В атаку',home:'Оставить дома',hold:'Держать точку',loot:'За добычей',scout:'Разведка',med:'Спасает раненых'})[k])+'</i>').join('')+'</div>';
const about=u=>u.med?tr('Бери в бой вместе с отрядом: каждый спасает от гибели до')+' '+Math.floor(u.healing*(s.strict?2:1))+' '+tr('бойцов')+'. '+tr('Спасённые попадут в госпиталь ранеными. Без госпиталя медики не помогут.'):u.scout?tr('Летит к цели и показывает, кто её охраняет и сколько там ресурсов. Чем больше сила разведки, тем точнее данные.'):role()[u.id]||(u.category?tr(u.role)+'. '+tr('Только атакует: базу и точки не защищает.'):tr('Танк: бьёт и держит удар. Годится и в атаку, и для обороны.'));
// Дроны в радаре — только начало: сильные разведчики строятся на заводе.
function uavHint(){
 const k=Object.keys(s.sites).find(x=>kind(x)==='factory');
 return '<p class="hint">'+tr('Нужны разведчики сильнее? На танковом заводе строят БПЛА: один заменяет несколько дронов.')+'</p>'+(k?btn(tr('Открыть БПЛА на заводе'),'uavs '+k):'');
}
// Кнопка найма серая — говорим почему: стройка, свой найм, нет мест или ресурсов.
function stuck(k,u,m,max){
 const job=s.jobs.find(j=>j.k===k),home={troops:'barracks',vehicles:'range',air:'airfield',scouts:'intel'}[u.kind];
 const lack=Object.fromEntries(Object.entries(u.price).filter(([r,v])=>v>s.res[r]).map(([r,v])=>[r,Math.ceil(v-s.res[r])]));
 const why=job?tr(job.op==='build'?'Здание строится. Нанимать можно, когда стройка закончится.':'Здесь уже идёт найм. Следующий можно начать, когда он закончится. Другие здания нанимают отдельно.'):max?'':
  m.used>=m.max?tr('Нет свободных мест. Их даёт')+' «'+name(home)+'».':Object.keys(lack).length?tr('Не хватает на одного')+': '+entries(lack):'';
 return why?'<p class="stuck">'+why+'</p>':'';
}
function hiring(k){
 const cards=s.catalog[k].filter(u=>tab==='medical'?u.med:tab==='rotor'?u.category==='rotor':tab==='scouts'?u.scout:!u.med&&u.category!=='rotor'&&!(u.scout&&kind(k)==='factory'));
 return '<div class="carousel'+(kind(k)==='hangar'?' aviation':'')+'">'+cards.map((u,i)=>{
  const m=s.space[u.kind],max=u.maxHire??Math.max(0,m.max-m.used);
  return '<article class="unit '+(u.available?'':'lock')+'"><div class="slide">'+btn('‹','slide '+(i-1),!i)+'<img loading="lazy" decoding="async" src="'+picture(u)+'" alt="'+plain(tr(u.name))+'">'+btn('›','slide '+(i+1),i===cards.length-1)+'</div><div><small>'+(i+1)+' / '+cards.length+'</small> <b>'+tr(u.name)+'</b><div class="brief">'+purpose(u)+power(u)+'</div><p>'+about(u)+'</p><p>'+(u.scout&&u.steel?name('steel')+' '+u.steel+' · ':'')+tr('Лимит партии')+' '+u.batch+'</p><p>'+entries(u.price)+' <span class="cost">· '+duration(u.seconds)+' '+tr('за 1')+'</span></p>'+
 (u.available?qty(u.id,max,Math.min(1,max))+btn(tr('Нанять')+' · '+tr('Макс')+' '+max,'hire '+u.id,!max||s.jobs.some(j=>j.k===k))+stuck(k,u,m,max):'🔒 '+tr('Откроется на уровне')+' '+u.vk)+carryNote(u,s,{fmt,tr})+'</div></article>';
 }).join('')+'</div>';
}
// Тип войск виден, только когда его здание построено (в режиме показа — всё).
const opened=k=>s.demo||k==='troops'||Object.keys(s.sites).some(x=>kind(x)===({vehicles:'factory',air:'hangar',scouts:'intel'})[k]);
function bunker(){
 return '<b id="capacity"></b><p>'+tr('На каждый ресурс до')+' '+fmt(s.hide.res)+' · '+tr('бойцов всего')+' '+s.hide.army+'</p><p>'+tr('Спрятанное не занимает склад, не тратится и не достанется врагу. Достать можно столько, сколько влезет на склад.')+'</p>'+
 Object.keys(s.safe.res).map(r=>panel(name(r),qty(r,Math.floor(Math.max(s.safe.res[r],Math.min(s.hide.res,s.res[r]+s.safe.res[r]))),s.safe.res[r]))).join('')+
 '<p>'+tr('Командиров можно прятать без ограничений, места они не занимают.')+'</p>'+s.roster.filter(u=>(u.commander||opened(u.kind))&&(s.army[u.id]||s.safe.army[u.id])).sort((a,b)=>!!b.commander-!!a.commander).map(u=>panel('<img class="mini" src="'+picture(u)+'">'+tr(u.name),qty(u.id,(s.army[u.id]||0)+(s.safe.army[u.id]||0),s.safe.army[u.id]||0))).join('')+btn(tr('Сохранить'),'reserve')+btn(tr('Вернуть всё'),'release');
}
const story=()=>({
 pump2:['pump:1',tr('Запускаем добычу. Постройте вторую качалку.')],
 rifles:['voenkomat',tr('Периметр открыт. Наймите пятерых стрелков.')],
 hq:['hq',tr('Возьмите командование. Поднимите штаб до уровня 2.')],
 kitchen:['kitchen:0',tr('Улучшите кухню до уровня 2.')],
 warehouse:['warehouse',tr('Улучшите склад до уровня 2.')],
 clan:['clan',tr('Найдите союзников. Вступите в альянс или просто улучшите штаб до уровня 3.')],
 research:['research',tr('Постройте центр исследований. Для него нужен штаб 7.')],
 studyStart:['research',tr('Выберите первую технологию и начните исследование.')],
 study:['research',tr('Дождитесь окончания исследования.')]
});
let branch='economy',summary='',unread=false;
const channel=document.createElement('aside');root.append(channel);
// Что игрок уже видел, помнит сервер: телефон Telegram иногда стирает память страницы, и баннеры всплывали заново.
const heard=new Set(),outbox=new Set();let telling;
const told=k=>heard.has(k)||!!s?.told?.includes(k);
function tell(...keys){for(const k of keys)if(!told(k)){heard.add(k);outbox.add(k)}if(outbox.size&&!telling)telling=setTimeout(post,1500)}
async function post(){
 telling=null;if(!outbox.size)return;const keys=[...outbox].slice(0,120);
 if(!offline&&!guest2&&await send({op:'told',keys}))keys.forEach(k=>outbox.delete(k));
 if(outbox.size&&!telling)telling=setTimeout(post,5000);
}
const digest=t=>{let h=5381;for(const c of t)h=(h*33^c.codePointAt(0))>>>0;return h.toString(36)};
let newsNow='';
// Час удачи: уведомление один раз на каждый такой час, у всех одинаковое. Прочитал — больше не появится, кончился час — исчезнет само.
let luckyTimer;
const luckyUnit=()=>s.roster.find(u=>u.id===s.wheel.lucky.unit);
const luckyTime=()=>'<time data-end="'+s.wheel.lucky.until+'">'+duration((s.wheel.lucky.until-clock())/1000)+'</time>';
function luckyBanner(){
 clearTimeout(luckyTimer);
 const until=s.wheel?.lucky?.until||0,key='lucky:'+until;
 if(!(until>clock())||told(key))return;
 if(page||region||rolling||teaching()||working()||root.querySelector('dialog[open],#grand')||document.querySelector('#boot,#lesson:not([hidden])')||document.hidden){luckyTimer=setTimeout(luckyBanner,3000);return}
 tell(key);
 const u=luckyUnit(),L=s.wheel.lucky,el=document.createElement('div');el.id='grand';el.className='luckyHour';el.dataset.until=until;el.setAttribute('role','dialog');el.setAttribute('aria-label',tr('Час удачи')+': '+tr(u.name)+' '+L.chance+'%');
 el.innerHTML='<div class="lhCard"><img class="lhArt" alt="" src="img/wheel/lucky-night.webp"><i class="lhSparks" aria-hidden="true">'+Array.from({length:14},(_,i)=>'<u style="--x:'+(i*37%97)+'%;--d:'+(i*.53%5).toFixed(2)+'s;--t:'+(5+i*1.7%4).toFixed(1)+'s;--s:'+(2+i%3)+'px"></u>').join('')+'</i><div class="lhText"><span class="lhLive">'+tr('Час удачи')+luckyTime()+'</span><strong>'+L.chance+'%</strong><h2>'+tr(u.name)+'</h2><p>'+tr('Такой шанс в рулетке сейчас у всех игроков.')+'</p>'+btn(tr('Крутить'),'grand wheel').replace('<button','<button class="lhGo"')+btn(tr('Понятно'),'grand').replace('<button','<button class="lhOk"')+'</div></div>';
 root.append(el);sound('win');
}
// Баннер открытия: один раз, когда рулетка впервые доступна и экран свободен от окон и обучения.
let bannerTimer;
function wheelBanner(){
 const key='wheel';
 if(!s.wheel?.open||told(key))return;
 clearTimeout(bannerTimer);
 // Занято окном, картой или обучением — подождём, пока освободится.
 if(page||region||rolling||teaching()||working()||root.querySelector('dialog[open],#grand')||document.querySelector('#boot,#lesson:not([hidden])')||document.hidden){bannerTimer=setTimeout(wheelBanner,3000);return}
 tell(key);
 const el=document.createElement('div');el.id='grand';el.setAttribute('role','dialog');el.setAttribute('aria-label',tr('Рулетка открыта!'));
 el.innerHTML='<i class="rays"></i><div class="fan">'+s.roster.filter(u=>u.commander).map((u,i)=>'<img alt="" style="--i:'+(i-1.5)+'" src="'+picture(u)+'">').join('')+'</div><div class="big">'+wheelModel()+'</div><h2>'+tr('Рулетка открыта!')+'</h2><p>'+tr('Крути колесо: войска, сталь, ускорители и четыре легендарных командира.')+'</p>'+(s.wheel.have?'<p class="present">'+tr('Дарим прокруты')+' × '+s.wheel.have+'</p>':'')+'<p><b>'+tr('Бесплатно')+': '+s.wheel.free+' '+tr('прокр.')+'</b> '+tr('на 7-й день ежедневного входа.')+'</p>'+btn(tr('К рулетке'),'grand wheel').replace('<button','<button class="brass"')+btn(tr('Позже'),'grand');
 root.append(el);sound('win');pulse('medium');
}
function status(first){
 setTimeout(luckyBanner,first?5000:600);
 setTimeout(wheelBanner,first?6000:900);
 if(first&&s.away){
  const earned=Object.fromEntries(Object.entries(s.away.gain).filter(([,n])=>n));
  const log=s.away.completed;
  if(log.length||Object.keys(earned).length)setTimeout(()=>{if(page!=='report'){summary='';status(false)}},12000);
  if(log.length||Object.keys(earned).length)summary=panel(tr('Пока вас не было'),'<p>'+entries(earned)+'</p>'+log.map(l=>'<p>'+name(site(l.k))+' · '+(tr(s.roster.find(u=>u.id===l.id)?.name)||name(l.op))+' × '+l.n+'</p>').join(''));
 }
 const task=s.steps.find(x=>x.i!=null);
 // Новость висит до конца того захода, в котором игрок её увидел. В следующий раз её уже нет.
 const tidings=s.news?'news:'+digest(s.news):'';
 if(page==='news')newsNow='';else if(tidings&&!teaching()&&!told(tidings)){newsNow=tidings;tell(tidings)}
 unread=!!tidings&&newsNow===tidings;
 const activeKey=tab==='invite'?'alliances':page;
 const revision=s[activeKey==='alliances'?'allianceRevision':activeKey+'Revision'];
 if(['bag','rank','alliances'].includes(activeKey)&&revision!=null)localStorage.setItem(activeKey+'-'+s.pid,String(revision));
 const changed=(key,value)=>localStorage.getItem(key+'-'+s.pid)!==String(value);
 const ready=s.steps.some(x=>x.done&&!x.claimed);
 const alerts={bag:!!s.bagRevision&&changed('bag',s.bagRevision),tasks:ready,allies:!!s.asks?.length,alliances:changed('alliances',s.allianceRevision)||!!s.chatSeq&&chatUnread(),news:unread,login:s.login,comrades:inviteReady(s)>0};
 const ribbon=task?(ready?tr('Забрать награду'):story()[task.id][1]):tr('Задания');
 channel.innerHTML=btn(art('login')+'<span>'+plain(ribbon)+'</span><b>⌄</b>','go tasks')+(unread?btn('<span class="brief2">'+plain(tr(s.news))+'</span>','read'):'')+(summary?btn(tr('Пока вас не было')+' →','go report'):'');
 $('#nav').innerHTML='☰'+mark(Object.values(alerts).some(Boolean));
 $('#nav').setAttribute('aria-label',name('menu'));
 $('#planet').innerHTML=region?'<svg aria-hidden="true" viewBox="0 0 48 48"><circle cx="24" cy="24" r="21" fill="#2a3b2c" stroke="#e6cf93" stroke-width="2.4"/><path d="M10 25L24 12L38 25" fill="none" stroke="#ffe3a6" stroke-width="3.2" stroke-linejoin="round"/><path d="M14 23V37H34V23L24 14Z" fill="#c98b4a" stroke="#2b1c10" stroke-width="1.4"/><path d="M21 37V29H27V37" fill="#4a2e18" stroke="#2b1c10" stroke-width="1.2"/><path d="M16 26H20V30H16ZM28 26H32V30H28Z" fill="#9fe0ff" stroke="#2b1c10"/><path d="M30 13V19M30 13L36 15L30 17" fill="#e44" stroke="#f3e6c4" stroke-width="1.2"/></svg>'+'<small>'+tr('База')+'</small>':'<i class="worldDisc" aria-hidden="true"></i><small>'+tr('Мир')+'</small>';
 const fw=$('#fortune');fw.hidden=!s.wheel?.open;
 if(!fw.hidden){
  if(!fw.firstChild)fw.innerHTML=wheelButton()+'<b></b>';
  fw.setAttribute('aria-label',name('wheel'));fw.querySelector('em').textContent=s.wheel.lucky?s.wheel.lucky.chance+'%':tr('Крутить');fw.classList.toggle('luckyNow',!!s.wheel.lucky);fw.lastChild.textContent=s.wheel.picks?'★':s.wheel.have>99?'99+':s.wheel.have||0;
 }
 const pals=$('#comrades'),gifts=inviteReady(s);pals.hidden=false;
 if(!pals.firstChild)pals.innerHTML=inviteBadge()+'<small></small><b></b>';
 pals.children[1].textContent=tr('Пригласить');pals.lastChild.textContent=gifts;pals.lastChild.hidden=!gifts;pals.setAttribute('aria-label',name('comrades'));
 $('#planet').setAttribute('aria-label',tr(region?'База':'Мир'));
 $('#planet').classList.toggle('home',!!region);
 $('#tools').innerHTML=['bag','shop','army','rank','alliances','allies','comrades','tasks','news','profile','sites','login'].map(k=>btn(art(k)+'<span>'+(k==='comrades'?tr('Пригласить'):name(k))+'</span>'+(Object.hasOwn(alerts,k)?mark(alerts[k]):''),'go '+k)).join('');
}
function details(b,plan){
 const space=s.space[({range:'vehicles',airfield:'air',barracks:'troops'})[b]];
 let note=space?tr('Занято')+' '+space.used+' '+tr('из')+' '+space.max:'';
 if(['warehouse','tank'].includes(b))note=(b==='warehouse'&&s.sites['warehouse:1']?tr('Всего на двух складах')+':<br>':'')+(b==='tank'?['fuel']:['energy','food']).map(k=>name(k)+' · '+fmt(s.res[k])+' / '+fmt(s.caps[k])).join('<br>');
 if(b==='hq')note=tr('Защита базы')+' · '+fmt(s.defense||0)+'<br>'+tr('Строители')+' · '+s.jobs.filter(j=>j.op==='build').length+' / '+s.builders;
 const metric=plan.output?tr('Добыча в час'):space?tr('Места'):b==='bunker'?tr('Запасы / пехота'):b==='hospital'?tr('Скидка на лечение, %'):['warehouse','tank'].includes(b)?tr('Вместимость'):tr('Мощь здания');
 return [note,metric];
}
const paths={
 fuel:'M12 3Q2 15 7 19Q12 23 17 19Q22 15 12 3Z',energy:'M13 2L5 14H11L10 22L19 9H13Z',food:'M4 7H20V20H4ZM8 7V4H16V7M8 12H16',
 storage:'M3 9L12 3L21 9V21H3ZM7 20V12H17V20',tanks:'M6 5Q12 1 18 5V19Q12 23 6 19ZM6 9H18M6 16H18',
 construction:'M4 19L14 9M6 7L12 2L22 12L17 17Z',damage:'M2 12H22M12 2V22M5 12A7 7 0 1 0 19 12A7 7 0 1 0 5 12',
 armor:'M4 5L12 2L20 5V12Q19 18 12 22Q5 18 4 12Z',march:'M4 5L11 12L4 19M13 5L20 12L13 19',cargo:'M3 7L12 3L21 7V17L12 21L3 17ZM3 7L12 11L21 7M12 11V21',speed:'M3 14A9 9 0 1 1 21 14M12 14L18 8M5 19H19',beds:'M9 3H15V9H21V15H15V21H9V15H3V9H9Z'
};
function tree(){
 const tabs='<div class="branches">'+['economy','troops','vehicles','air'].map(k=>btn(name(k),'branch '+k,k===branch)).join('')+'</div>';
 if(!s.branches[branch])return tabs;
 return tabs+'<div class="blueprint">'+s.branches[branch].map(id=>{
  const nodes=s.tech.filter(n=>n.id.startsWith(branch+':'+id+':'));
  const percent=nodes.reduce((sum,n)=>sum+n.l,0)*(s.techRules?.step||0)*100;
  const title='<div class="trackTitle"><b>'+name(id)+'</b><span>'+Math.round(percent)+'%</span></div>';
  const row=nodes.map((n,i)=>{
   const state=n.lock==='max'?'master':n.lock?'sealed':n.l?'lit':'available';
   const path=art(id,paths[id]);
   const badge=state==='sealed'?'🔒':state==='master'?'✓':n.l;
   return btn(path+'<small>'+['I','II','III','IV'][i]+'</small><b>'+badge+'</b>','node '+n.id)
    .replace('<button','<button aria-label="'+name(id)+' '+(i+1)+' · '+tr('Уровень')+' '+n.l+'" class="'+state+'"');
  }).join('');
  return '<section class="track">'+title+'<div class="line">'+row+'</div></section>';
 }).join('')+'</div>';
}
function techDetails(n){
 const [b,key]=n.id.split(':'),rules=s.techRules;
 const value=tr('Уровень')+' '+n.l+(rules?' / '+rules.levels:'');
 const reason=({previous:tr('Сначала')+' · '+name(n.wait||key)+' '+rules.row+' '+tr('ур.'),site:tr('Постройте')+' · '+name(n.place||'factory')+' ('+tr('Штаб')+' '+(b==='air'?rules.airHQ:rules.vehicleHQ)+')',max:tr('Максимальный уровень'),research:tr('Исследования')+' '+n.required})[n.lock];
 const sign=['construction','beds'].includes(key)?'−':'+';
 const label=tr(({fuel:'Добыча всех качалок',energy:'Выработка всех ветряков',food:'Производство всех кухонь',storage:'Запас еды и энергии',tanks:'Запас топлива',construction:'Время строительства',damage:'Урон отряда',armor:'Защита отряда',march:'Скорость марша',cargo:'Грузоподъёмность отряда',speed:'Скорость найма',beds:'Время лечения'})[key]);
 const step='</p><p>'+label+' · <b>'+sign+Math.round(n.current*100)+'%'+(n.lock==='max'?'':' → '+sign+Math.round(n.after*100)+'%')+'</b>';
 const action=reason?'<p>🔒 '+reason+'</p>':btn(tr('Изучить'),'study '+n.id);
 return '<article id="node"><b>'+name(b)+' · '+name(key)+'</b><p class="techHint">'+tr(({fuel:'Все качалки добывают больше топлива. Топливо идёт на технику, улучшения и найм.',energy:'Все ветряки дают больше энергии. Энергия нужна для улучшений, найма и исследований.',food:'Все кухни готовят больше еды. Еда нужна для найма и лечения бойцов.',storage:'Склад вмещает больше еды и энергии — добыча не останавливается, пока вас нет в игре.',tanks:'Резервуары вмещают больше топлива.',construction:'Все здания строятся и улучшаются быстрее.',damage:'Отряд наносит больше урона в бою.',armor:'Отряд получает меньше урона и теряет меньше бойцов.',march:'Отряд быстрее доходит до цели на карте.',cargo:'Отряд уносит больше ресурсов после победы.',speed:'Бойцы и техника этой ветки нанимаются быстрее.',beds:'Раненых лечат быстрее — больше бойцов успевают вернуться в строй.'})[key]||'')+'</p><p>'+value+step+'</p>'+
 (n.lock==='max'?'':'<p>'+tr('центр')+' '+n.required+' · '+duration(n.seconds)+'</p><p>'+entries(n.price)+'</p>')+action+'</article>';
}
function requirements(plan,p){
 if(plan.need.includes('max'))return '<p>✓ '+tr('Максимальный уровень')+'</p>';
 return '<p>'+tr('Требуется')+'</p>'+plan.need.map(id=>{
  const best=Object.values(s.sites).filter(site=>kind(site.k)===id).sort((a,b)=>b.l-a.l)[0];
  const goal=id==='hq'?plan.target:p.l;
  return btn(name(id)+' '+(best?.l||0)+' / '+goal+' · '+tr('Перейти')+' →',best?'go '+best.k:'go sites');
 }).join('');
}
let chatOpen=false,chatLog=[];
const chatLines=()=>chatLog.map(c=>'<div class="line'+(c.pid===s.pid?' own':'')+'">'+face(c.photo)+'<span><b>'+plain(c.name)+'</b> <i>'+new Date(c.at).toLocaleTimeString(lang,{hour:'2-digit',minute:'2-digit'})+'</i><br>'+plain(c.text)+'</span>'+(s.leader===s.pid?btn('✕','squad erase '+c.seq):'')+'</div>').join('')||'<p>'+tr('Пока тихо. Напишите первым.')+'</p>';
const chatBox=()=>'<div class="chatLog">'+chatLines()+'</div><div class="chatForm"><input id="say" maxlength="200" placeholder="'+tr('Сообщение')+'">'+btn('➤','squad say')+'</div>';
const ranked=(n,m,own)=>'<div class="ranked'+(n<4?' medal m'+n:'')+(own?' own':'')+'"><i>'+(n<4?'<svg viewBox="0 0 48 48" aria-hidden="true"><path class="leaf" d="M13 8Q2 20 8 34Q13 42 22 44M35 8Q46 20 40 34Q35 42 26 44M9 14L4 10M7 21L1 19M7 28L1 29M10 35L5 39M39 14L44 10M41 21L47 19M41 28L47 29M38 35L43 39"/></svg>':'')+'<b>'+n+'</b></i>'+face(m.photo)+(m.clan?crest(m.emblem):'')+'<span>'+plain(m.name)+'</span><b class="bm">'+tr('БМ')+'</b> <b>'+fmt(m.might||0)+'</b></div>';
function social(){
 const members=s.members||[],limit=s.clanLimit??60;
 if(s.clan)return '<div class="banner">'+crest(s.clan.emblem)+'<h3>'+plain(s.clan.name)+'</h3>'+members.length+' / '+limit+'</div>'+'<div class="switchTabs">'+btn(tr('Состав'),'chat off',!chatOpen)+btn(tr('Чат'),'chat on',chatOpen)+'</div>'+(chatOpen?chatBox():
  '<div class="allyButtons">'+btn(tr('Обновить'),'alliances')+btn(tr('Помочь всем'),'helpAll',!members.some(m=>m.pid!==s.pid&&m.builds.length)).replace('<button','<button class="brass"')+'</div>'+
  (members.map(m=>panel((m.pid===s.leader?'👑 ':'')+face(m.photo)+plain(m.name)+' · <b class="bm">'+tr('БМ')+'</b> '+m.might,m.pid===s.pid?'':'<div class="allyButtons">'+m.builds.map(j=>btn(tr('Помочь')+' · '+name(site(j.k)),'help '+m.pid+' '+j.uid)).join('')+btn(tr('База'),'visit '+m.pid)+(s.leader===s.pid?btn(tr('Исключить'),'squad kick '+m.pid)+btn(tr('Сделать лидером'),'squad lead '+m.pid):'')+'</div>')).join('')||tr('Пусто'))+btn(tr('Выйти из альянса'),'squad leave'));
 return '<div class="banner members">'+tr('Участники')+' · 0 / '+limit+'</div><div class="emblems">'+motifs.map((_,i)=>btn(crest(i),'emblem '+i).replace('<button','<button aria-label="'+tr('Эмблема')+' '+(i+1)+'" aria-pressed="'+(i===crestIndex)+'"')).join('')+'</div><input id="title" maxlength="22" placeholder="'+tr('Название альянса')+'">'+'<div class="pair">'+btn('↻ '+tr('Обновить'),'alliances')+btn('+ '+tr('Создать')+' <span class="cost">'+art('tokens')+fmt(s.clanPrice??100)+'</span>','create').replace('<button','<button class="brass"')+'</div><p>'+tr('Вступить в готовый альянс можно бесплатно.')+(s.tokens<(s.clanPrice??100)?' '+tr('На создание не хватает жетонов.'):'')+'</p>'+((s.alliances||[]).map(a=>'<article class="clanRow">'+crest(a.emblem)+'<b>'+plain(a.name)+'<small>'+a.n+' / '+limit+'</small></b>'+btn(tr('Вступить'),'join '+a.id,a.n>=limit)+'</article>').join('')||'<p>'+tr('Пусто')+'</p>');
}
// Кнопки под полоской похода: где он, вернуть, ускорить.
function tripActions(m){
 const own=!m.enemy,fast=own&&!['camp','guard'].includes(m.kind)&&Number.isSafeInteger(m.uid)&&m.end>s.now;
 const bags=fast?fitting(Object.keys(s.bag).filter(id=>id.startsWith('march:')&&s.bag[id]>0),m.end):[];
 return (m.at?btn(tr('На карте'),'locate '+m.uid):'')+
  (own&&['attack','raid','recon','aid','guard','camp'].includes(m.kind)&&!(m.kind==='attack'&&m.end<=clock())?btn(tr(['guard','camp'].includes(m.kind)?'Вернуть войско':'Отменить'),'recall '+m.uid).replace('<button','<button class="cancelMarch"'):'')+
  (fast?btn('» '+tr('Ускорить'),'hurry '+m.uid).replace('<button','<button class="brass" aria-expanded="'+(hurrying===m.uid)+'"'):'')+
  (fast&&hurrying===m.uid?'<div class="hurry">'+bags.map(id=>btn(item(id)+' × '+s.bag[id],'boost '+id+' '+m.uid)).join('')+btn(tr('Купить ускорители'),'speedShop march')+'</div>':'');
}
// Сервер не присылает то, чего радар ещё не видит.
let openReport=0,freshStory=0,hurrying=0;
function radar(){
 const kit=warKit(),trips=[...s.marches].sort((a,b)=>!!b.enemy-!!a.enemy||(a.kind==='camp')-(b.kind==='camp')||a.end-b.end).map(m=>tripCard(s,m,kit)).join('');
 const reports=s.reports.map((r,i,a)=>{const key=r.t+a.slice(0,i).filter(q=>q.t===r.t).length/8;return reportCard(s,r,key,openReport===key,freshStory===key,kit)}).reverse().join('');freshStory=0;
 return '<h3 class="warHead">'+tr('Походы')+'</h3>'+(trips||'<p>'+tr('Маршей нет')+'</p>')+
  '<h3 class="warHead"><span>'+tr('Отчёты')+'</span>'+(s.reports.length?btn(tr('Очистить историю'),'forget'):'')+'</h3>'+(reports||'<p>'+tr('Отчётов пока нет')+'</p>');
}
// Сначала то, что не перекрывает остаток таймера (крупнейшее), затем остальные по возрастанию.
function fitting(ids,end){
 const left=(end-clock())/1000,d=id=>+id.split(':')[1];
 return ids.sort((a,b)=>(d(a)>left)-(d(b)>left)||(d(a)>left?d(a)-d(b):d(b)-d(a))||(kind(a)==='any')-(kind(b)==='any'));
}
// Все раненые сразу: общая цена и время.
function ward(busy){
 const w=s.ward;if(!w?.n)return '';
 return panel(tr('Раненых')+' · '+fmt(w.n),'<p>'+entries(w.price)+' · '+duration(w.seconds)+'</p>'+btn(tr('Вылечить всех'),'healAll',busy||s.res.food<w.price.food).replace('<button','<button class="brass wide"'));
}
// Стройка и очередь: строители заняты — следующую работу можно поставить заранее.
function buildButton(plan,busy){
 const next=s.nextPlans?.[page],own=s.queue?.find(q=>q.k===page);
 if(own)return btn('✕ '+tr('Убрать из очереди'),'unqueue '+own.uid);
 const full=s.jobs.filter(j=>j.type==='build').length>=s.builders;
 if(!full)return btn(tr('Улучшить'),'build '+page,busy);
 return next&&!next.need.length?'<p>'+tr('В очередь')+' · '+tr('Ур.')+' '+next.target+' · '+entries(next.price)+' · '+duration(next.seconds)+'</p>'+btn(tr('Поставить в очередь'),'queue '+page):btn(tr('Строители заняты'),'',true);
}
const queueNote=()=>(s.queue||[]).map(q=>'<p class="queueNote">'+tr('Далее')+': '+name(site(q.k))+' '+tr('ур.')+' '+q.target+' '+btn('✕','unqueue '+q.uid)+'</p>').join('');
function building(){
 const b=kind(page),p=s.sites[page],plan=s.plans[page],job=s.jobs.find(j=>j.k===page);
 const second=s.catalog[page]?'hire':({hq:'army',bunker:'reserve',research:'research',hospital:'wounded',clan:'invite',intel:'marches'})[b];
 const list=s.catalog[page];
 const options=b==='hangar'?[['hire',tr('Авиация')],['rotor',tr('Вертолёты')],['medical',tr('Медики')]]:b==='intel'?[['info',tr('Обзор')],['marches',name('marches')],['hire',tr('Разведчики')]]:[['info',tr('Обзор')]];
 if(b!=='hangar'&&b!=='intel'&&list){
  if(list.some(u=>!u.med))options.push(['hire',tr(b==='factory'?'Боевая техника':'Бойцы')]);
  if(list.some(u=>u.med))options.push(['medical',tr('Медицина')]);
  if(list.some(u=>u.scout))options.push(['scouts',tr('Разведка')]);
 }else if(b!=='hangar'&&b!=='intel'&&second)options.push([second,name(second)]);
 const tabs=options.length>1?'<div class="switchTabs">'+options.map(([k,text])=>btn(text,'tab '+k,(tab||'info')===k)).join('')+'</div>':'';
 let out=b==='hq'?mapSummary():'';
 if(job){
  const boosts=fitting(Object.keys(s.bag).filter(k=>s.bag[k]&&k.includes(':')&&['any',job.type].includes(kind(k))),job.end);
  const actions=boosts.map(k=>btn(tr('Использовать')+' · '+item(k)+' × '+s.bag[k],'boost '+k+' '+job.uid)).join('');
  out+=panel(name(job.op)+' · <time data-end="'+job.end+'"></time>',actions+btn(tr('Купить ускорители'),'speedShop '+job.type)+(job.op==='build'?queueNote():''));
 }
 if(['hire','rotor','medical','scouts'].includes(tab))return tabs+out+(b==='intel'?scouting()+uavHint():'')+hiring(page)+(b==='hangar'?btn('‹ '+tr('Обзор'),'tab info'):'');
 if(tab==='army')return tabs+out+army();
 if(tab==='reserve')return tabs+out+bunker();
 if(tab==='research')return tabs+out+tree();
 if(tab==='invite')return tabs+out+social();
 if(tab==='marches')return tabs+out+radar();
 const down=u=>s.hurt.reduce((n,h)=>n+(h.id===u.id?h.n:0),0);
 if(tab==='wounded')return tabs+out+ward(!!job)+(s.roster.filter(u=>s.healing[u.id].tokens&&down(u)).map(u=>panel('<img class="mini" loading="lazy" alt="" src="'+picture(u)+'">'+tr(u.name)+' × '+fmt(down(u)),(u.commander?'<p>'+tr('Погиб в бою. Выкупить можно в любое время.')+'</p>':'<p>⏳ '+tr('Успеть за')+' <time data-end="'+Math.min(...s.hurt.filter(h=>h.id===u.id).map(h=>h.end))+'"></time></p>')+'<p>'+tr('Встаёт в строй сразу')+' · '+(s.healing[u.id].tokens<1?entries({tokens:1})+' '+tr('за')+' '+Math.round(1/s.healing[u.id].tokens):entries({tokens:s.healing[u.id].tokens})+' '+tr('за 1'))+'</p>'+qty(u.id,s.healing[u.id].maxHeal)+btn(tr(u.commander?'Выкупить':'Вернуть в строй'),'heal '+u.id,!s.healing[u.id].maxHeal).replace('<button','<button class="brass"'))).join('')+s.roster.filter(u=>s.ward?.list[u.id]).map(u=>panel('<img class="mini" loading="lazy" alt="" src="'+picture(u)+'">'+tr(u.name)+' × '+fmt(s.ward.list[u.id]),'<p>⏳ '+tr('Успеть за')+' <time data-end="'+Math.min(...s.hurt.filter(h=>h.id===u.id).map(h=>h.end))+'"></time></p><p>'+entries(s.healing[u.id].price)+' · '+duration(s.healing[u.id].seconds)+'</p>'+qty(u.id,s.healing[u.id].maxHeal)+btn(tr('Лечить'),'heal '+u.id,!!job||s.healing[u.id].maxHeal===0))).join('')||'<p>'+tr('Раненых нет. После боя часть бойцов попадёт сюда, на лечение есть 24 часа.')+'</p>');
 const locked=plan.need.length>0;
 const upcoming=s.catalog[page]?.find(u=>!u.available&&(b!=='hangar'||!u.med));
 const buildingJob=job?.op==='build'?job:null;
 const percent=buildingJob?Math.round(100*(clock()-job.start)/(job.end-job.start||1)):p.l/s.max*100;
 const guard=b==='hq'&&s.shield>clock()?'<div class="guard">'+art('shield:36000')+'<span>'+tr(s.newbie?'Щит новичка':'Щит')+' · <time data-end="'+s.shield+'"></time></span></div>':'';
 const plate='<div class="plate"><div id="model"><span class="level">'+tr('Ур.')+' <strong>'+p.l+'</strong></span></div><div class="facts">'+guard+'<p>'+desc()[site(page)]+'</p><div class="upgradeTrack"><small>'+(buildingJob?tr('Прогресс'):tr('Уровень'))+'</small><progress max="100" value="'+percent+'" '+(buildingJob?'data-start="'+job.start+'" data-end="'+job.end+'"':'')+'></progress><b>'+(buildingJob?tr('Ур.')+' '+plan.target:p.l+' / '+s.max)+'</b></div></div></div>';
 const last=plan.need.includes('max');
 const costs='<div class="costs">'+entries(plan.price)+'<span>◷ '+duration(plan.seconds)+'</span></div>';
 return tabs+(b==='hq'?'':out)+plate+(b==='hq'?out:'')+
 '<article class="next"><b>'+(last?tr('Уровень')+' '+p.l:tr('Следующий уровень'))+'</b><p>'+details(b,plan)[1]+' · '+plan.effect.join(' / ')+(last?'':' → '+plan.after.join(' / '))+'</p>'+(last?'':costs)+(locked?requirements(plan,p):'')+'</article>'+
 (locked?'':'<div class="upgradeRow">'+buildButton(plan,!!job)+'</div>')+(details(b,plan)[0]?'<p>'+details(b,plan)[0]+'</p>':'')+detail(more()[site(page)])+
 (plan.output?'<p>'+fmt(plan.output)+' '+tr('в час')+'</p>'+btn(tr('Собрать'),'collect'):'')+(upcoming?panel('<img class="mini" src="'+picture(upcoming)+'">'+tr(upcoming.name),' · '+tr('Ур.')+' '+upcoming.vk):'');
}

const mark=active=>'<i class="opsAlert '+(active?'lit':'')+'">!</i>';
const tabsFor=(items,active)=>'<div class="switchTabs">'+items.map(([id,label])=>btn(tr(label),'tab '+id,id===active)).join('')+'</div>';
function explain(id){
 const [k,seconds]=id.split(':');
 if(k==='spin')return tr('Один прокрут рулетки');
 if(k==='squad'&&closedBy(seconds))return '🔒 '+closedBy(seconds);
 if(k==='squad'&&seconds.startsWith('cmd'))return tr('Командир. Мест в казармах не занимает.');
 if(k==='squad')return tr('Отряд из награды. Встанет в строй, когда хватит мест.');
 if(k==='shield')return tr('Закрывает базу от атак и разведки');
 if(seconds)return tr(({build:'Сокращает стройку',research:'Сокращает исследование',air:'Ускоряет выпуск авиации',troops:'Ускоряет найм пехоты',vehicles:'Ускоряет выпуск техники',march:'Ускоряет марш',heal:'Ускоряет лечение',any:'Сокращает любой таймер'})[k])+' · '+duration(+seconds);
 if(k==='relocate')return tr('Не чаще раза в неделю. Нельзя во время похода, захвата или атаки на базу.');
 if(k==='builder')return tr('Вторая очередь стройки')+' · '+s.builderDays+' '+tr('дн.');
 return tr(({tokens:'Для покупок в магазине',steel:'Для техники, авиации и исследований',fuel:'Пополняет резервуары',food:'Еда для найма и лечения',energy:'Энергия для стройки и науки'})[k]);
}
function shop(){
 const q=s.shop,active=tab||'tags';
 const card=(id,title,price,cmd,locked=false)=>'<article>'+art(id)+'<b>'+title+'</b><p>'+explain(id)+'</p>'+btn(price,cmd,locked)+'</article>';
 const grid=items=>'<div class="products">'+items.join('')+'</div>';
 const paid=n=>art('tokens')+' '+fmt(n);
 const head=tabsFor([['tags','Жетоны'],['speedups','Ускорители'],['shields','Щит'],['goods','Ресурсы']],active)+'<div class="balance">'+paid(s.tokens)+' · '+tr('потрачено')+' '+fmt(s.spent)+'</div>';
 if(active==='goods'){
  const sizes=[tr('Малая'),tr('Средняя'),tr('Большая')];
  const pack=(id,title,n,price,cmd)=>'<article>'+art(id)+'<b>'+title+'</b><p>×\u00a0'+fmt(n)+'</p>'+btn(paid(price),cmd)+'</article>';
  // Один ресурс — один ряд, слева направо от маленькой пачки к большой.
  const row=(id,list)=>'<h3>'+name(id)+'</h3><div class="products trio">'+list.join('')+'</div>';
  let rows=['fuel','energy','food'].map(id=>row(id,(q.goods?.[id]||[]).map((p,i)=>pack(id,sizes[i],p.n,p.price,'buy '+id+' '+i)))).join('');
  if(s.steel&&q.steel)rows+=row('steel',q.steel.packs.map(([n,price],i)=>pack('steel',sizes[i],n,price,'buy steel '+i)));
  const items=q.movePrice?[card('relocate',tr('Переезд'),paid(q.movePrice),'buy relocate')]:[];
  return head+'<p>'+tr('Пачки растут вместе со складом')+'</p>'+rows+grid(items);
 }
 if(active==='shields'){
  const Q=s.shields;
  return head+'<p>'+tr('Щит закрывает базу от атак и разведки. Включается только когда нет маршей и атак на вас. Армию на точках щит не закрывает.')+'</p>'+grid(Q.durations.map((d,i)=>card('shield:'+d,duration(d)+(d>=259200?' · '+tr('только в магазине'):''),paid(Q.fees[i]),'buy shield:'+d)));
 }
 if(active==='speedups')return head+q.types.map(k=>'<h3 data-type="'+k+'">'+name(k)+'</h3>'+grid(q.durations.map((d,i)=>card(k+':'+d,duration(d),paid(q.fees[i]),'buy '+k+':'+d)))).join('');
 return head+'<p>Telegram Stars</p>'+grid(q.packs.map((n,i)=>{
  const total=Math.round(n*(100+q.bonus[i])/100),twice=q.first&&i===q.packs.length-1;
  return card('tokens',(twice?'<s>'+fmt(total)+'</s> '+fmt(2*total):fmt(total))+(twice?'<br>'+tr('×2 один раз'):q.bonus[i]?' · +'+q.bonus[i]+'%':''),q.prices?.[i]?'★ '+q.prices[i]:tr('скоро'),'invoice '+i,!q.prices?.[i]);
 }));
}
let bagGroup='all';
function inventory(){
 const groups=[['all','Все','tiles'],['resources','Ресурсы','boxes'],['speed','Ускорители','any:60'],['shield','Щиты','shield:36000']];
 const filters='<div class="bagFilters">'+groups.map(([key,title,img])=>btn(art(img)+'<span>'+tr(title)+'</span>','filter '+key).replace('<button','<button aria-pressed="'+(bagGroup===key)+'"')).join('')+'</div>';
 const groupOf=k=>kind(k)==='squad'?'other':kind(k)==='shield'?'shield':k.includes(':')?'speed':['fuel','steel','food','energy','tokens'].includes(k)?'resources':'other';
 const more=s.statue&&bagGroup==='all'?scene.userData.bagMore?.()||[]:[],ids=[...more.map(m=>m.id),...Object.keys(s.bag).filter(k=>s.bag[k]>0&&(bagGroup==='all'||groupOf(k)===bagGroup))],id=ids.includes(tab)?tab:ids[0];
 const extra=more.find(m=>m.id===id);
 const slots=ids.map(k=>more.some(m=>m.id===k)?btn(more.find(m=>m.id===k).slot,'tab '+k).replace('<button','<button aria-pressed="'+(k===id)+'"'):btn((kind(k)==='squad'?'<img alt="" src="'+picture(s.roster.find(u=>u.id===k.slice(6)))+'">':art(k))+'<small>'+(kind(k)==='shield'?tr('Щит')+' ':'')+(kind(k)==='squad'?item(k):k.includes(':')?duration(+k.split(':')[1]):name(k))+'</small><b>×'+fmt(s.bag[k])+'</b>','tab '+k).replace('<button','<button '+(kind(k)==='squad'&&s.closed?.[k.slice(6)]?'class="closed" ':'')+'aria-pressed="'+(k===id)+'" aria-label="'+item(k)+'"')).join('');
 const grid=filters+'<div class="slots">'+slots+'<i></i>'.repeat(Math.max(8,Math.ceil(ids.length/4)*4)-ids.length)+'</div>';
 if(!id)return grid+tr('Пусто');
 if(extra)return grid+extra.card;
 const use=tr('Использовать');
 const action=id==='spin'?(s.wheel?.open?btn(tr('К рулетке'),'go wheel'):'<p>'+tr('Рулетка сейчас закрыта')+'</p>'):kind(id)==='squad'&&s.closed?.[id.slice(6)]?'':id==='relocate'?btn(tr('Выберите свободную клетку на карте'),'chooseMove'):kind(id)==='shield'?btn(use+' · 🛡 '+duration(+id.split(':')[1]),'shieldOn '+id,s.marches.length>0)+(s.marches.length?'<p>'+tr('Щит включается, только когда нет маршей, захватов и атак на вас.')+'</p>':'')+(s.shield>clock()?'<p>'+tr('Щит активен')+' · <time data-end="'+s.shield+'"></time></p>':''):kind(id)==='squad'?qty(id,s.bag[id])+btn(tr('В строй'),'open '+id):id.includes(':')?(kind(id)==='march'?s.marches.filter(m=>!m.enemy&&m.kind!=='camp'&&Number.isSafeInteger(m.uid)&&m.end>s.now).map(m=>({...m,k:'marches',type:'march'})):s.jobs).filter(j=>['any',j.type].includes(kind(id))).map(j=>btn(use+' · '+name(site(j.k))+' <time data-end="'+j.end+'"></time>','boost '+id+' '+j.uid)).join('')||btn(tr('Нет подходящих таймеров'),'',true):qty(id,s.bag[id])+btn(use,'open '+id);
 return grid+'<article class="bagUse alloy"><div>'+(kind(id)==='squad'?'<img alt="" src="'+picture(s.roster.find(u=>u.id===id.slice(6)))+'">':art(id))+'<section><b>'+item(id)+' × '+fmt(s.bag[id])+'</b><span>'+explain(id)+'</span></section></div>'+action.replaceAll('<button data-c="open ','<button class="brass" data-c="open ').replaceAll('<button data-c="boost ','<button class="brass" data-c="boost ').replaceAll('<button data-c="shieldOn ','<button class="brass" data-c="shieldOn ')+'</article>';
}
function settings(){
 const toggle=(key,label,on)=>btn(tr(label)+'<i></i>',key).replace('<button','<button class="toggle" role="switch" aria-checked="'+on+'"');
 return '<div class="identity">'+art('avatar')+'<input id="title" maxlength="22" value="'+plain(s.name)+'">'+btn(tr('Сохранить'),'profile')+'</div><div class="rankLine">'+btn(vipBadge(s.vip)+'<span>VIP '+s.vip+' ›</span>','go vip')+'<span>'+tr('Мощь')+' '+fmt(s.might)+'</span></div>'+
 '<div class="toggleRow">'+toggle('sound','Звук',audible)+toggle('haptic','Вибрация',!globalThis.localStorage?.getItem?.('ab_haptic_off'))+toggle('notify','Уведомления',s.notify)+toggle('sure','Спрашивать перед дорогой стройкой',!globalThis.localStorage?.getItem?.('ab_sure_off'))+'</div>'+
 (s.notify?'<details class="more"><summary>'+tr('О чём писать в Telegram')+' ▾</summary><div class="toggleRow">'+[['attack','Нападения'],['build','Стройка и наука'],['army','Найм и лечение'],['full','Склад полон'],['friend','Дружба'],['invite','Приглашения'],['streak','Ежедневный вход']].map(([k,label])=>toggle('mute '+k,label,!(s.mute||[]).includes(k))).join('')+'</div></details>':'')+
 btn(tr('Пройти обучение заново'),'coach again').replace('<button','<button class="wide"')+
 '<div class="docs">'+[['terms','Условия'],['privacy','Мои данные'],['support','Поддержка'],['paysupport','Оплата и возврат']].map(([k,label])=>btn(tr(label),'doc '+k)).join('')+btn(tr('Удалить аккаунт'),'eraseMe').replace('<button','<button class="danger"')+'</div>'+
 ['music','fx','ui',...(voiced[lang].length?['voice']:[])].map(k=>'<label class="volume">'+tr(k==='music'?'Музыка':k==='fx'?'Эффекты':k==='voice'?'Голос командира':'Интерфейс')+'<input type="range" data-volume="'+k+'" value="'+volume[k]+'" min="0" max="100"><span>'+volume[k]+'%</span></label>').join('')+
 '<h3>'+tr('Графика')+'</h3><div class="quality">'+['auto','low','medium','high'].map((q,i)=>btn(tr(['Авто','Экономная','Средняя','Высокая'][i])+'<small>'+(q==='auto'&&quality==='auto'?tr('Сейчас')+': '+tr({low:'Экономная',medium:'Средняя',high:'Высокая'}[autoLevel()]):tr(['По устройству','Для слабых телефонов','Баланс','Для мощных телефонов'][i]))+'</small>','quality '+q,q===quality)).join('')+'</div><p>'+tr('«Авто» сам замеряет плавность и подбирает графику под твой телефон. На высокой — карточки в полном качестве и все анимации, на экономной их почти нет.')+'</p><h3>'+tr('Язык')+'</h3><div class="quality">'+Object.entries(languages).map(([code,title])=>btn(({ru:'🇷🇺',uk:'🇺🇦',en:'🇬🇧'})[code]+' '+title,'lang '+code,lang===code)).join('')+'</div>';
}
let lookAt='';
// Лента стройки: карточки листаются свайпом; нажатие ставит здание на свободную клетку, перетаскивание — на выбранную.
let stripTab='build';
function stripCards(tab){
 if(tab==='walls'){
  const f=s.fence||{at:[]},fenceOpen=s.sites.hq.l>=(f.unlock||4);
  return (s.turrets||[]).map(t=>{const open=s.sites.hq.l>=t.unlock,max=t.l>=s.sites.hq.l;
   return '<div class="card'+(open?'':' locked')+'">'+btn('<img class="thumb" data-thumb="tower" alt=""><span class="count">'+(t.l?tr('Ур.')+' '+t.l:tr('Не построена'))+'</span>',open&&!max?'tower '+t.slot:'locked '+(open?0:t.unlock))+'<b>'+tr('Вышка')+' '+(t.slot+1)+'</b><small>'+(!open?'🔒 '+tr('штаб')+' '+t.unlock:max?tr('Уровень не выше штаба'):(t.l?'⬆ ':'')+entries(t.price))+'</small></div>'}).join('')+
   '<div class="card'+(fenceOpen?'':' locked')+'">'+btn('<img class="thumb" data-thumb="fence" alt=""><span class="count">'+(f.at.length)+' / '+(f.slots||40)+'</span>',fenceOpen?'fence':'locked '+(f.unlock||4))+'<b>'+tr('Забор')+'</b><small>'+(fenceOpen?'+'+Math.round((f.bonus||0)*1000)/10+'% '+tr('защиты'):'🔒 '+tr('штаб')+' '+(f.unlock||4))+'</small></div>';
 }
 return Object.entries(s.limits||{}).filter(([b])=>b!=='hq').map(([b,[built,open,total]])=>{
  const offer=s.offers[b],ready=!!offer&&built<open;
  return '<div class="card'+(ready?'':' locked')+'"'+(ready?' data-drag="'+offer.k+'"':'')+'>'+btn('<img class="thumb" data-thumb="'+(offer?site(offer.k):b)+'" alt=""><span class="count">'+tr('Построено')+' '+built+'/'+total+'</span>',ready?'build '+offer.k:'go look:'+(offer?site(offer.k):b))+'<b>'+name(offer?site(offer.k):b)+'</b><small>'+(ready?entries(offer.price):offer?'🔒 '+tr('штаб')+' '+offer.level:tr('Все построены'))+'</small>'+btn('i','go look:'+(offer?site(offer.k):b))+'</div>'}).join('');
}
// Панель выбора места для вышки/забора вместо карточек.
let wallState=null;
function fenceCost(n){const f=s.fence||{};let sum=0;for(let i=0;i<n;i++)sum+=(f.base||1500)*(f.step||1.08)**((f.at||[]).length+i);const v=Math.round(sum/10)*10;return {fuel:v,energy:v,food:v}}
function wallPanel(){
 const w=wallState,t=w.kind==='fence'?null:s.turrets[w.slot];
 let text='',price=null;
 if(w.kind==='fence'){
  const max=s.fence.slots-s.fence.at.length;
  text=tr('Секций')+' <b>+'+w.n+'</b> / '+max;
  if(max>0)price=fenceCost(w.n);
 }else if(w.kind==='tower'){text=tr('Вышка')+' '+(w.slot+1)+' · '+tr('Защита')+' '+fmt(t.next.defense);price=t.price}
 else{text=tr('Вышка')+' '+(w.slot+1)+' · '+tr('Ур.')+' '+t.l+' → '+(t.l+1)+' · '+tr('Защита')+' '+fmt(t.defense)+' → '+fmt(t.next.defense);price=t.price}
 return '<div class="wallPanel"><p>'+text+'</p>'+(w.kind==='fence'?'<input aria-label="'+tr('Секций')+'" type="range" min="1" max="'+(s.fence.slots-s.fence.at.length)+'" value="'+w.n+'">':'')+(price?'<p class="cost">'+entries(price)+'</p>':'')+'<div class="wallButtons">'+btn(tr('Отмена'),'wallno')+btn(tr(w.kind==='fence'||w.kind==='tower'?'Построить':'Улучшить'),'wallok',!price)+'</div></div>';
}
function stripHtml(tab){if(wallState&&tab==='walls')return '<div class="tabs">'+btn(tr('Стены и вышки'),'strip walls')+'</div>'+wallPanel();return '<div class="tabs">'+btn(name('sites'),'strip build')+btn(tr('Стены и вышки'),'strip walls')+btn(tr('Перенос'),'move')+btn('✕','strip close')+'</div><p class="stripTip">'+(tab==='walls'?tr('Автоматическая установка'):tr('Перетащите на клетку или нажмите'))+'</p><div class="cards" data-tab="'+tab+'">'+stripCards(tab)+'</div>'}
function content(){
 if(s.sites[page])return building();
 switch(page.startsWith('region:')?'region':page.startsWith('look:')?'look':page){
 case 'region':return regionalCard();
 case 'report':return summary;

 case 'allies':return allies();
 case 'places':return places();
 case 'sites':return stripHtml('build');
 case 'look':{
  const b=lookAt,unitKind=({voenkomat:'troops',factory:'vehicles',hangar:'air'})[b];
  const offer=s.offers[kind(b)];
  return '<p>'+(desc()[b]||'')+'</p>'+detail(more()[b])+(offer?'<p>'+tr('Откроется при штабе')+' '+offer.level+'</p>':'')+(unitKind?'<div class="cards">'+s.roster.filter(u=>u.kind===unitKind).map(u=>panel('<img loading="lazy" decoding="async" src="'+picture(u)+'" alt="">'+tr(u.name),power(u)+'<p>'+tr('Ур.')+' '+u.vk+'</p>')).join('')+'</div>':'')+btn('‹ '+name('sites'),'go sites');
 }
 case 'hammer':return stripHtml(stripTab);
 case 'walls':return stripHtml('walls');
 case 'marches':return radar();
 case 'army':return army();
 case 'bag':return inventory();
 case 'login':return '<div class="week">'+s.dailyGifts.map((g,i)=>{
  const now=s.login?s.streak%7:-1,done=s.login?i<now:i<(s.streak-1)%7+1;
  return '<article class="day'+(i===now?' today':done?' done':'')+(i===6?' big':'')+'"><b>'+tr('День')+' '+(i+1)+(done?' ✓':'')+'</b><p>'+entries(g)+'</p>'+(i===now?btn(tr('Забрать'),'login').replace('<button','<button class="brass"'):'')+'</article>';
 }).join('')+'</div>'+(s.wheel?.open&&!s.wheel.hidden?'<article class="lure"><div>'+s.roster.filter(u=>u.commander).map(u=>'<img loading="lazy" alt="'+plain(tr(u.name))+'" src="'+picture(u)+'">').join('')+'</div><b>'+tr('На 7-й день')+' · '+s.wheel.free+' × '+name('spin')+'</b><p>'+tr('Главный приз — легендарный командир.')+'</p>'+btn(tr('К рулетке'),'go wheel').replace('<button','<button class="brass"')+'</article>':'<p>'+tr('Редкий командир')+' · '+tr('в разработке')+'</p>');
 case 'wheel':return wheel();
 case 'tasks':{
  const visible=s.steps.filter(x=>!x.claimed).sort((a,b)=>Number(b.done)-Number(a.done));
  const banner=visible.some(x=>x.done)?'<div class="available">'+art('login')+tr('Доступно к получению')+'</div>':'';
  return banner+(s.dailyBonus?'<p class="chain">'+tr('За все три задания дня')+' · '+entries(s.dailyBonus)+'</p>':'')+visible.map(x=>{
   const guide=x.i!=null?story()[x.id]:null;
   const building=guide?kind(guide[0]):({recruit:'voenkomat',study:'research',assist:'clan',collect:'pump',boost:'factory'})[x.key]||'hq';
   const summary=guide?guide[1].split('. '):[];
   const title=guide?summary[0].replace(/\.$/,''):x.goal?tr('Улучшите штаб до уровня')+' '+x.goal:name(x.key||x.id);
   const body=why()[x.key==='study'?'study2':x.key||(x.goal?'goal':x.id)];
   const objective=summary.slice(1).join('. ')||(x.need?x.n+' / '+x.need:x.goal?(x.done?tr('Штаб')+' '+s.sites.hq.l+' ✓':tr('Штаб')+' '+s.sites.hq.l+' → '+x.goal):name(building));
   const action=guide&&!x.done?btn(tr('Перейти'),'guide '+guide[0]):x.key==='assist'&&!x.done?btn(tr('К соклановцу'),'guideHelp'):btn(tr('Забрать'),'claim '+x.id,!x.done);
   const trail=x.done&&x.coming?.length?'<ol>'+x.coming.map((id,i)=>'<li>'+(i?'':tr('Далее')+' · ')+story()[id][1]+'</li>').join('')+'</ol>':'';
   return '<article class="mission alloy'+(x.done?' complete':'')+'" data-task="'+x.id+'"><img alt="" data-site-thumb="'+building+'"><div><b>'+title+'</b><p>'+objective+'</p><div class="loot">'+entries(x.reward)+'</div></div><footer>'+detail(body)+action.replace('<button','<button class="brass"')+'</footer>'+trail+'</article>';
  }).join('')||tr('Пусто');
 }
 case 'shop':return shop();
 case 'rank':return '<h3 class="topTitle">'+tr('Топ 100')+'</h3>'+(s.top||[]).map((m,i)=>ranked(i+1,m.pid===s.pid?{...m,might:s.might}:m,m.pid===s.pid)).join('')+ranked(s.rank||'…',{name:s.name,photo:s.photo,might:s.might},true).replace('class="ranked','class="ranked self')+'<h3>'+tr('Топ чатов')+'</h3>'+((s.chats||[]).map(c=>panel((c.photo?'<img class="mini" loading="lazy" alt="" referrerpolicy="no-referrer" src="'+plain(c.photo)+'">':'')+(plain(c.title)||tr('Чат')+' '+plain(c.tag)),' · '+c.players)).join('')||tr('Пусто'));
 case 'alliances':return s.sites.clan?.l?social():tr('Сначала постройте штаб альянса');
 case 'profile':return settings();
 case 'news':return s.news?'<article class="bulletin"><p>'+plain(tr(s.news))+'</p>'+(s.news.includes('друз')?btn(tr('Пригласить друга'),'go comrades').replace('<button','<button class="brass wide"'):'')+'</article>':tr('Новых сообщений нет');
 case 'vip':return vipWindow(s,vipPick??Math.min(s.shop.vip.length,s.vip+1),{btn,art,fmt});
 case 'comrades':return inviteWindow(s,inviteKit());
 }
 return '';
}
// Модели точек уже загружены вместе с картой, поэтому снимок делается сразу после открытия окна.
function fillSites(box){
 const list=[...box.querySelectorAll('[data-site]')];
 if(list.length)import('./site-thumb.js').then(({siteThumb})=>{for(const img of list)if(img.isConnected)siteThumb(img.dataset.site,url=>{if(url&&img.isConnected)img.src=url})}).catch(console.error);
}
let placesTab='free';
function places(){
 const own=p=>p.occupied||p.busy&&p.occupant,list=s.map.points.filter(p=>placesTab==='free'?!own(p):own(p)).sort((a,b)=>a.distance-b.distance);
 return '<div class="switchTabs">'+btn(tr('Свободные'),'places free',placesTab==='free')+btn(tr('Захваченные'),'places taken',placesTab==='taken')+'</div>'+
  (list.map(p=>'<button class="place" data-c="seek '+p.id+'"><img alt="" data-site="'+p.type+'"><span><b>'+regionName(p)+'</b><em>'+entries({[p.type]:p.left})+'</em><small>'+
   (p.occupied?tr('Ваша армия'):p.occupant?face(p.occupantPhoto)+plain(p.occupant):'⚔ ≈'+fmt(p.strength))+'</small></span><u>'+duration(p.eta,3)+'</u></button>').join('')||'<p>'+tr(placesTab==='free'?'Рядом нет свободных точек. Сдвиньте карту.':'Рядом никто не захватил точки.')+'</p>');
}
let closing;
$('#shade').onclick=()=>$('nav').classList.contains('expanded')?expand(false):go('');
addEventListener('keydown',e=>{if(e.key==='Escape'&&!root.querySelector('dialog[open]'))go('')});
function render(keep=true){
 if(rolling&&page==='wheel'&&sheet.dataset.screen==='wheel')return;
 clearTimeout(closing);
 sheet.classList.toggle('socialPanel',page==='alliances'||page==='clan');
 if(!page){
  sheet.classList.remove('open');
  closing=setTimeout(()=>{if(!page){sheet.replaceChildren();panelOpen(document.body.classList.contains('showroom'))}},180);
  return;
 }
 sheet.dataset.screen=page;
 const bagScroll=page==='bag'?sheet.querySelector('.slots')?.scrollTop:0;
 const strip=keep?sheet.querySelector('.vipStrip')?.scrollLeft:0;
 const top=keep?sheet.scrollTop:0,slide=keep?$('.carousel')?.scrollLeft:0;
 panelOpen(!!page||document.body.classList.contains('showroom'));sheet.classList.toggle('open',!!page);
 sheet.innerHTML=page?'<div class="cap">'+btn('☰','go menu')+'<b id="windowTitle">'+(page==='bag'?art('pack'):page==='tasks'?art('orders'):'')+(page==='vip'?name('vip').replace(/^(.*)VIP$/,'<span class="silver">$1</span><span class="goldy">VIP</span>'):name(page.startsWith('look:')?page.slice(5):site(page)))+'</b>'+btn('✕','close')+'</div>'+content():'';
 fillSites(sheet);
 if(strip&&page==='vip')sheet.querySelector('.vipStrip').scrollLeft=strip;
 if(page==='tasks')for(const img of sheet.querySelectorAll('[data-site-thumb]')){
  thumb(img.dataset.siteThumb,url=>url?img.src=url:thumb('hq',spare=>{if(spare)img.src=spare}));
 }
 if(bagScroll&&sheet.querySelector('.slots'))sheet.querySelector('.slots').scrollTop=bagScroll;
 if(slide&&$('.carousel'))$('.carousel').scrollLeft=slide;
 if($('#model')){const el=preview(page);if(el)$('#model').append(el)}
 sheet.querySelectorAll('.qty').forEach(total);bunkerLimits();sheet.scrollTop=top;times();estimate();
}
function go(k){if(!s||failures>=3)return;if(k==='hammer'||k==='sites'||k==='walls'){openStrip(k==='sites'?'build':k==='walls'?'walls':stripTab);return}region?.menu(null);if(k.startsWith('look:'))lookAt=k.slice(5);expand(false);sound(!k?'close':'open');if(s.sites[k])sound(kind(k)==='wind'?'gust':kind(k));if(page==='report'){summary='';status(false)}page=k;tab='';if(k==='vip')vipPick=null;if(k==='wheel')won=null;if(k==='bag')bagGroup='all';
 if(['rank','bag','alliances'].includes(k)){localStorage.setItem(k+'-'+s.pid,String(k==='rank'?s.rankRevision:k==='bag'?s.bagRevision:s.allianceRevision));status(false)}
 render(false);if(k==='vip')centerVip();if(k==='alliances'||k==='rank')send({op:k});if(k==='wheel'&&!s.wheel?.lucky)send({op:'state',wheel:1})}
function times(){
 for(const el of sheet.querySelectorAll('[data-camp]')){
  const m=s.marches.find(m=>m.uid===+el.dataset.camp),p=s.map.points.find(p=>p.id===m?.to);
  if(p)el.textContent=fmt(Math.min(m.max,p.total*(clock()-m.start)/(m.full||m.end-m.start)));
 }
 for(const lane of sheet.querySelectorAll('.lane[data-start]')){const f=Math.max(0,Math.min(1,(clock()-lane.dataset.start)/(lane.dataset.end-lane.dataset.start||1)));lane.style.setProperty('--p',lane.classList.contains('back')?1-f:f);lane.setAttribute('aria-valuenow',Math.round(f*100))}
 for(const bar of sheet.querySelectorAll('progress[data-load]')){const m=s.marches.find(m=>m.uid===+bar.dataset.load),p=s.map.points.find(p=>p.id===m?.to);if(m)bar.value=p?Math.min(m.max,p.total*(clock()-m.start)/(m.full||m.end-m.start)):m.gathered}
 for(const bar of sheet.querySelectorAll('progress[data-start]'))bar.value=100*(clock()-bar.dataset.start)/(bar.dataset.end-bar.dataset.start||1);
 if(s)[...sheet.querySelectorAll('time'),...root.querySelectorAll('#visit time,#grand time')].forEach(el=>el.textContent=duration((+el.dataset.end-clock())/1000))}
function total(row){
 if(!['hire','rotor','medical','scouts','wounded'].includes(tab))return;
 const id=row.dataset.id,unit=tab!=='wounded'?s.catalog[page]?.find(u=>u.id===id):s.healing[id];
 if(!unit)return;
 const n=+row.firstChild.value;
 let el=row.previousElementSibling;
 if(!el?.classList.contains('sum')){el=document.createElement('small');el.className='sum';row.before(el)}
 const cost=Object.fromEntries(Object.entries(unit.price).map(([r,v])=>[r,Math.max(0,Math.ceil(n*v-1e-9))]));
 const seconds=unit.percent?Math.ceil(n*unit.baseSeconds*100/unit.percent):n*unit.seconds;
 const demo=tab!=='wounded'&&s.hireLimit&&seconds>s.hireLimit?' · '+tr('ТЕСТ')+' '+duration(s.hireLimit):'';
 el.innerHTML=tr('Всего')+' · '+entries(cost)+(unit.tokens?'':' · '+duration(seconds,3)+demo);
 el.style.color=Object.entries(cost).some(([r,v])=>v>s.res[r])?'#ff957b':'#a4edce';
}
function bunkerLimits(){
 if(tab!=='reserve')return;
 const rows=Array.from(sheet.querySelectorAll('.qty')).filter(r=>!(r.dataset.id in s.safe.res)&&!r.dataset.id.startsWith('cmd'));
 const sum=rows.reduce((v,r)=>v+Number(r.firstChild.value),0);
 for(const row of rows){
  const id=row.dataset.id,current=+row.firstChild.value;
  const own=(s.army[id]||0)+(s.safe.army[id]||0);
  const max=Math.min(own,Math.max(current,s.hide.army-sum+current));
  row.querySelectorAll('input').forEach(i=>i.max=max);
 }
 const label=$('#capacity');
 if(label)label.textContent=tr('Занято')+' '+sum+' / '+s.hide.army;
}
function set(row,n){
 const slider=row.firstChild;slider.value=n;row.lastElementChild.previousElementSibling.value=slider.value;total(row);bunkerLimits();estimate();
}
root.oninput=e=>{
 if(e.target.dataset.volume){setVolume(e.target.dataset.volume,e.target.value);e.target.nextElementSibling.textContent=e.target.value+'%';return}
 if(e.target.type==='range')sound('tick');
 if(e.target.closest('.qty')&&e.target.value!=='')set(e.target.parentElement,e.target.value)};
// Игрок строит, двигает здания или листает меню: плакаты подождут.
const working=()=>!strip.hidden||!!root.querySelector('nav.expanded')||document.body.classList.contains('editing');
function expand(on){
 $('nav').classList.toggle('expanded',on);
 $('#nav').setAttribute('aria-expanded',String(on));
 if(on){closeStrip();region?.menu(null);sound('menu')}
}
$('#nav').onclick=()=>expand(!$('nav').classList.contains('expanded'));
root.onchange=e=>{if(e.target.dataset.volume)sound(({music:'intro',fx:'build',ui:'click'})[e.target.dataset.volume])};

root.addEventListener('click',async e=>{
 const photo=e.target.closest('#sheet img');
 if(photo&&!photo.closest('[data-c]')){
  const enlarged=document.createElement('dialog');enlarged.className='portraitZoom';
  const img=new Image();img.src=photo.src;img.alt=photo.alt;
  enlarged.append(img);const close=document.createElement('button');close.textContent='✕';
  enlarged.append(close);root.append(enlarged);
  enlarged.onclose=()=>enlarged.remove();enlarged.onclick=()=>enlarged.close();
  enlarged.showModal();sound('maximize');return;
 }
 const el=e.target.closest('[data-c]');if(!el||pending&&!flying)return;
 const [op,id,value]=el.dataset.c.split(' ');
 if(op==='slide'){
  const rail=$('.carousel');
  rail.scrollTo({left:Number(id)*rail.clientWidth,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});return
 }
 if(op==='emblem'){crestIndex=+id;sheet.querySelectorAll('.emblems button').forEach(b=>b.setAttribute('aria-pressed',String(b===el)));return}
 if(op==='refresh')return send({op:'state'});
 if(!s)return;
 if(op==='relocationShop'){go('shop');tab='goods';render(false);return}
 if(op==='relocate'){
  if(await send({op:'relocate',x:+id,y:+value})){go('');region?.focus(s.map.me);toast(tr('Готово'))}
  return;
 }
 if(op==='places'){placesTab=id;render(false);return}
 if(op==='friend'){
  if(id==='break'&&!await ask(tr('Разорвать дружбу?'),tr('Ещё 24 часа вы не сможете атаковать друг друга.'),tr('Разорвать')))return;
  if(await send({op,answer:id,target:value})){region?.menu(null);render();toast(tr(({ask:'Предложение отправлено',yes:'Теперь вы друзья',no:'Отклонено',break:'Дружба закончится через 24 часа'})[id]))}
  return;
 }
 if(op==='visit'){region?.menu(null);return send({op,target:id})}
 if(op==='aid'){
  const army=Object.fromEntries([...sheet.querySelectorAll('.qty')].map(row=>[row.dataset.id,+row.firstChild.value]).filter(([,n])=>n>0));
  if(!Object.keys(army).length)return toast(tr('Выберите войска'));
  if(await send({op,base:id,army})){go(s.sites.intel?'intel':'marches');tab='marches';render(false)}
  return;
 }
 if(op==='squad'){
  const words={leave:['Выйти из альянса?','Новый альянс можно выбрать через 24 часа.','Выйти'],kick:['Исключить игрока?','Он сможет вступить снова через 24 часа.','Исключить'],lead:['Передать лидерство?','Вы станете обычным участником.','Передать']}[id];
  if(words&&!await ask(...words.map(w=>tr(w))))return;
  if(id==='say'){const box=$('#say');if(!box.value.trim())return;const text=box.value;if(await send({op,act:id,text,after:chatLog.at(-1)?.seq}))box.value='';return}
  if(await send({op,act:id,...(id==='erase'?{seq:+value}:{target:value})})){if(id==='erase'){chatLog=chatLog.filter(c=>c.seq!==+value);paintChat()}else await send({op:'alliances'})}
  return;
 }
 if(op==='chat'){chatOpen=id==='on';render(false);if(chatOpen)send({op:'squad',act:'chat'});return}
 if(op==='helpAll'){if(await send({op})){const t=thanks;await send({op:'alliances'});thank(t)}return}
 if(op==='mute')return send({op,id,enabled:s.mute.includes(id)});
 if(op==='seek'){const p=s.map.points.find(p=>p.id===id);if(p&&region){go('');region.focus(p)}return}
 if(op==='map'||op==='locate'||op==='chooseMove'){
  e.preventDefault();
  if(loadingMap)return;
  const trip=op==='locate'?s.marches.find(m=>m.uid===+id):null;
  let at=trip?.at||null;
 if(at&&trip.kind!=='camp'&&Number.isFinite(trip.start)){
  const f=Math.max(0,Math.min(1,(clock()-trip.start)/Math.max(1,trip.end-trip.start)));
  const k=trip.enemy||trip.kind==='return'?1-f:f,home=s.map.me;
  at={x:home.x+k*(at.x-home.x),y:home.y+k*(at.y-home.y)};
 }
  go('');
  if(op==='chooseMove')toast(tr('Выберите свободную клетку на карте'));
  if(region&&op==='chooseMove')return;
  if(region&&!at){region.close();region=null;status(false);return}
  if(region)return region.focus(at);
  // Лента строительства на карте не нужна: раньше она пряталась и всплывала сама после возврата.
  closeStrip();loadingMap=true;
  try{
   const {openRegion}=await import('./worldmap.js');
   region=openRegion(root,s,at||s.map.me,regionName,p=>p.north?treeGift():p.id?region.menu(p,baseMenu(p)):go('region:land:'+p.x+':'+p.y),clock,
    center=>{if(!pending&&!page&&!offline)send({op:'window',center})},motifs);
   status(false);
   // Карта уже на экране, свежие точки и базы подтягиваются следом.
   send({op:'state',map:true});
  }catch(err){console.error(err);toast(tr('Не удалось загрузить карту'))}
  finally{loadingMap=false}
  return;
 }
 if(op==='strike'){
  const army=Object.fromEntries([...sheet.querySelectorAll('.qty')].map(row=>[row.dataset.id,+row.firstChild.value]).filter(([,n])=>n>0));
  if(!Object.keys(army).length)return toast(tr('Выберите войска'));
  const point=s.map.points.some(p=>p.id===id);
  if(await send(point?{op:'march',target:id,army}:{op:'raid',base:id,army})){go(s.sites.intel?'intel':'marches');tab='marches';render(false)}
  return;
 }
 if(op==='grand'){const el=$('#grand');el.classList.add('leave');setTimeout(()=>el.remove(),260);if(id)go(id);return}
 if(op==='inviteSend'){
  // Telegram сам открывает выбор чата. Вне Telegram — та же страница в браузере.
  const url='https://t.me/share/url?url='+encodeURIComponent(inviteLink(s))+'&text='+encodeURIComponent(inviteText()),app=window.Telegram?.WebApp;
  sound('click');try{if(app?.initData){app.openTelegramLink(url);return}}catch{}
  window.open(url,'_blank','noopener');return;
 }
 if(op==='inviteCopy'){
  const link=inviteLink(s);let ok=true;
  try{await navigator.clipboard.writeText(link)}catch{
   const t=document.createElement('textarea');t.value=link;t.style.cssText='position:fixed;opacity:0';document.body.append(t);t.select();try{ok=document.execCommand('copy')}catch{ok=false}t.remove();
  }
  sound('tick');toast(ok?tr('Ссылка скопирована'):link);return;
 }
 if(op==='inviteClaim'){
  if(!await send({op:'invite'}))return;
  $('#grand')?.remove();
  const el=document.createElement('div');el.id='grand';el.className='feast';el.setAttribute('role','dialog');el.setAttribute('aria-label',tr('Награда получена!'));
  el.innerHTML=inviteFeast(s,inviteKit());root.append(el);sound('win');pulse('medium');render();return;
 }
 if(op==='vipLook'){vipPick=+id;sound('tick');render();centerVip(true);return}
 if(op==='crown')return crown(true);
 if(op==='crownset'){choice=id;sound('tick');crownPick();return}
 if(op==='crownget'){
  const u=s.roster.find(u=>u.id===choice);if(!u||!s.wheel?.picks)return;
  el.disabled=true;
  if(!await send({op:'pick',id:choice})){crownPick();return}
  $('#grand')?.remove();sound('win');won=null;render();
  toast(tr(u.name)+' × '+s.wheel.reward+' · '+(s.wheel.picked?.kept?tr('в рюкзаке'):tr('В строю')));
  if(s.wheel.picks)crown(true);
  return;
 }
 if(op==='spin')return turnWheel(+id);
 if(op==='spins'){
  const n=+id||s.wheel.pack,price=s.wheel.packs?.[n]||s.wheel.price;
  if(!await ask(tr('Купить прокруты?'),n+' '+tr('прокр.')+' · '+fmt(price)+' '+tr('жетонов.')+' '+tr('Командир гарантирован на 150-м прокруте, шансы указаны ниже.'),tr('Купить')))return;
  if(await send({op,n})){won=null;render(false)}return;
 }
 if(op==='shieldOn'){if(await send({op:'shield',id}))render();return}
 if(op==='turret'){if(await send({op:'turret',slot:+id}))render();return}
 if(op==='advise'){
  const p=[...s.map.points,...s.map.bases].find(p=>p.id===id),d=p&&defenseOf(s,p);if(d==null)return;
  const {army}=advise(s,p,d);for(const row of sheet.querySelectorAll('.qty'))set(row,army[row.dataset.id]||0);
  sound('confirmation');$('#forecast').classList.add('pop');setTimeout(()=>$('#forecast')?.classList.remove('pop'),500);return;
 }
 if(op==='recruit'){go(id);tab='hire';render(false);return}
 if(op==='story'){openReport=openReport===+id?0:+id;freshStory=openReport;sound(openReport?'open':'close');render();if(openReport)sheet.querySelector('.story.open')?.scrollIntoView({block:'nearest',behavior:'smooth'});return}
 if(op==='hurry'){hurrying=hurrying===+id?0:+id;sound('tick');render();return}
 if(op==='forget'){
  if(!await ask(tr('Очистить историю?'),tr('Все отчёты пропадут. Отряды в пути останутся.'),tr('Очистить')))return;
  if(await send({op:'forget'})){openReport=0;render()}return;
 }
 if(op==='recon'){
  const army=Object.fromEntries([...sheet.querySelectorAll('.qty')].map(row=>[row.dataset.id,+row.firstChild.value]).filter(([,n])=>n>0));
  if(!Object.keys(army).length)return toast(tr('Выберите разведчиков'));
  if(await send({op:'scout',base:id,army})){go(s.sites.intel?'intel':'marches');tab='marches';render(false)}
  return;
 }
 if(op==='recall'){region?.menu(null);return send({op,uid:+id})}
 if(op==='go'&&id==='menu'){go('');expand(true);return}
 if(op==='quality'){
  const draft=$('#title').value;setGraphics(id);region?.graphics();render();$('#title').value=draft;return;
 }
 if(op==='sound'){
  toggleSound();el.setAttribute('aria-checked',String(audible));return;
 }
 if(op==='lang'){
  const draft=$('#title').value;
  selectLanguage(id);drawBar();status(true);render();$('#title').value=draft;
  if(initData)await send({op:'state'});
  if($('#title'))$('#title').value=draft;
  return;
 }
 if(op==='read'){newsNow='';status(false);go('news');return}
 if(op==='guide'){
  if(s.sites[id]){
   go(id);
   const step=s.steps.find(t=>t.i!=null)?.id;
   if(!s.jobs.some(j=>j.k===id)){
    if(step==='rifles')tab='hire';
    if(step==='studyStart'){tab='research';branch='economy'}
    if(step==='clan'){tab='invite';send({op:'alliances'})}
    render(false);
   }
  }
  else if(s.offers[kind(id)]&&!s.offers[kind(id)].need.length){go('');place(id)}
  else if(s.offers[kind(id)]?.need.includes('hq'))go('hq');else go('sites');
  return;
 }
 if(op==='branch'){branch=id;render(false);return}
 if(op==='res'&&id==='tokens')return go('shop');
 if(op==='speedShop'||(op==='res'&&id==='steel')){
  go('shop');tab=op==='speedShop'?'speedups':'goods';render(false);
  if(id)sheet.querySelector('[data-type="'+(['build','research','troops','vehicles','air','heal','march'].includes(id)?id:'any')+'"]')?.scrollIntoView({block:'start'});
  return;
 }
 if(op==='healAll'){if(await send({op}))render();return}
 if(op==='queue'){if(await send({op,k:id})){render();toast(tr('Поставлено в очередь'))}return}
 if(op==='unqueue'){if(await send({op,uid:+id}))render();return}
 if(op==='go')return go(id);
 if(op==='close')return go('');
 if(op==='move'){go('');closeStrip();startEdit();return}
 if(op==='doc')return openDoc(id);
 if(op==='eraseMe'){
  if(!await ask(tr('Удалить аккаунт?'),tr('База, войска и жетоны, в том числе купленные, пропадут навсегда. Вернуть их не получится.'),tr('Дальше')))return;
  if(!await ask(tr('Точно удалить?'),tr('Это последнее предупреждение.'),tr('Удалить навсегда')))return;
  if(await send({op:'erase',text:'erase'})){for(const k of Object.keys(localStorage))if(/^(ab_lesson_|chat-)/.test(k))localStorage.removeItem(k);location.reload()}
  return;
 }
 if(op==='coach'){go('');replayTutor();return}
 if(op==='filter'&&page==='bag'){bagGroup=id;tab='';sound('tick');render(false);return}
 if(op==='max')return set(el.parentElement,el.parentElement.firstChild.max);
 if(op==='res')return toast(name(id)+' · '+fmt(shown(id))+(s.income[id]?' / '+fmt(s.caps[id])+' · +'+fmt(s.income[id])+'/'+tr('ч'):''));
 if(op==='uavs'){go(id);tab='scouts';render(false);return}
 if(op==='tab'){sound('tick');if(id==='research')branch='economy';tab=id;render(false);if(id==='invite')send({op:'alliances'});return}
 if(op==='place'){go('');place(id);return}
 if(op==='strip'){sound('tick');if(wallState){wallState=null;}if(id==='close')closeStrip();else{stripTab=id;drawStrip()}return}
 if(op==='tower'){
  const t=s.turrets[+id];sound('click');
  wallState={kind:t.l?'upgrade':'tower',slot:t.l?t.slot:s.turrets.findIndex(v=>!v.l)};drawStrip();return;
 }
 if(op==='fence'){
  if(s.fence.at.length>=s.fence.slots){toast(tr('Все построены'));return}
  sound('click');wallState={kind:'fence',n:1};drawStrip();return;
 }
 if(op==='locked')return toast(+id?tr('Откроется при штабе')+' '+id:tr('Уровень не выше штаба'));
 if(op==='wallno'){sound('close');wallState=null;drawStrip();return}
 if(op==='wallok'){
  const w=wallState;if(!w)return;
  const what=w.kind==='fence'?tr('Забор')+' · '+w.n:tr('Вышка')+' '+(w.slot+1);
  if(!await sure(what))return;
  const ok=await send(w.kind==='fence'?{op:'fence',count:w.n,from:s.fence.at.length}:{op:'turret',slot:w.slot});
  if(ok){
   sound('build');wallState=null;drawStrip();toast(tr('Построено')+' · '+what);
   // Показать построенное: камера едет к последней секции или вышке.
   const pose=lastPose(w.kind==='fence'?{fence:s.fence.at.length}:{slot:w.slot});
   dispatchEvent(new CustomEvent('look-at',{detail:{x:pose.x,z:pose.z}}));
  }
  return;
 }
 if(op==='assist'){if(await send({op:'help',target:guest2.pid,uid:+id})){const j=guest2.jobs.find(j=>j.uid===+id);if(j)j.helped=true;drawVisit();thank(thanks,guest2.name)}return}
 if(op==='leaveBase')return leaveBase();
 if(op==='guideHelp'){
  if(!await send({op:'alliances'}))return;
  const m=s.members?.find(m=>m.pid!==s.pid&&m.builds.length);
  if(m)return send({op:'visit',target:m.pid});
  toast(tr('У соклановцев сейчас ничего не строится'));return;
 }
 if(op==='haptic'){if(localStorage.getItem('ab_haptic_off'))localStorage.removeItem('ab_haptic_off');else localStorage.setItem('ab_haptic_off','1');render();return}
 if(op==='sure'){localStorage.setItem('ab_sure_off',localStorage.getItem('ab_sure_off')?'':'1');if(!localStorage.getItem('ab_sure_off'))localStorage.removeItem('ab_sure_off');render();return}
 if(op==='build'&&!s.sites[id]?.l){if(strip.dataset.dragged)return;sound('click');autoPlace(id);return}
 if(op==='node'){
  const n=s.tech.find(x=>x.id===id);
  sheet.querySelector('#node')?.remove();
  sheet.querySelectorAll('.line button').forEach(button=>button.setAttribute('aria-pressed',String(button===el)));
  el.parentElement.insertAdjacentHTML('afterend',techDetails(n));
  sheet.querySelector('#node').scrollIntoView({block:'nearest'});return;
 }
 const a={op,id,k:op==='build'?id:page};
 if(op==='create')a.emblem=crestIndex;
 if(op==='join')a.key=id;
 if(op==='help')Object.assign(a,{target:id,uid:+value});
 if(op==='boost')a.uid=+value;
 if(op==='create'||op==='profile')a.name=$('#title').value;
 if(op==='create'&&a.name.trim().length>1&&s.tokens>=(s.clanPrice??100)&&!await ask(tr('Создать альянс?'),plain(a.name.trim())+' · '+fmt(s.clanPrice??100)+' '+tr('жетонов.'),tr('Создать')))return;
 if(op==='invoice'){a.index=Number(id);if(!s.agreed)await consent()}
 if(op==='buy'&&value!=null)a.size=Number(value);
 if(op==='buy'&&id.startsWith('shield:')){if(await send(a)){go('bag');tab=id;render(false);toast(tr('Щит в рюкзаке'))}return}
 if(op==='scout'){a.drill=true;if(await send(a)){tab='marches';render(false)}return}
 if(op==='notify')a.enabled=!s.notify;
 if(['hire','heal','open'].includes(op))a.n=+el.closest('article').querySelector('input[type=number]').value;
 if(op==='reserve'){
  a.choice={res:{},army:{}};
  sheet.querySelectorAll('.qty').forEach(row=>{const k=row.dataset.id;a.choice[k in s.safe.res?'res':'army'][k]=+row.querySelector('input[type=number]').value});
 }
 const mate=op==='help'&&s.members?.find(m=>m.pid===id)?.name;
 if(await send(a)){
  const gave=thanks;
  if(['join','create','help'].includes(op))await send({op:'alliances'});
  if(op==='help')return thank(gave,mate);
  if(['hire','heal','study'].includes(op)){tab='';render(false)}
  if(!['alliances','invoice'].includes(op))toast(tr('Готово'));
 }
});
// Страницы соглашения, политики и чат поддержки открываются поверх игры.
const SITE_DOCS={terms:'terms.html',privacy:'privacy.html'};
function openDoc(id){
 const app=window.Telegram?.WebApp,url=SITE_DOCS[id]?new URL(SITE_DOCS[id]+'?lang='+lang,document.baseURI).href:'https://t.me/AllianceBattleGameBot?start='+id;
 try{if(app?.initData){SITE_DOCS[id]?app.openLink(url):app.openTelegramLink(url);return}}catch{}
 window.open(url,'_blank','noopener');
}
// При первом входе и после изменения условий: галочка и кнопка. Без согласия игра и покупки закрыты.
let consenting=null;
function consent(){
 if(s.agreed||!s.terms||consenting)return consenting||Promise.resolve(true);
 return consenting=new Promise(done=>{
  const d=document.createElement('dialog');d.className='sure consent';
  d.innerHTML='<b>Alliance Battle</b><p>'+tr('Перед началом прочитайте два коротких документа.')+'</p><div class="docs"><button type="button" data-doc="terms">'+tr('Условия')+'</button><button type="button" data-doc="privacy">'+tr('Конфиденциальность')+'</button></div><label><input type="checkbox"><span>'+tr('Я прочитал условия и политику конфиденциальности и согласен с ними. Мне есть 13 лет.')+'</span></label><p class="fault" hidden></p><div><button class="yes" disabled>'+tr('Принимаю и играю')+'</button></div>';
  root.append(d);d.showModal();
  const yes=d.querySelector('.yes'),box=d.querySelector('input'),fault=d.querySelector('.fault');
  d.oncancel=e=>e.preventDefault();
  d.querySelectorAll('[data-doc]').forEach(b=>b.onclick=()=>openDoc(b.dataset.doc));
  box.onchange=()=>yes.disabled=!box.checked;
  yes.onclick=async()=>{
   yes.disabled=true;fault.hidden=true;let ok=false;
   for(let i=0;i<8&&!ok;i++){ok=await send({op:'agree',text:s.terms});if(!ok)await new Promise(r=>setTimeout(r,400))}
   if(!ok){fault.textContent=tr('Нет связи с сервером. Попробуйте ещё раз.');fault.hidden=false;yes.disabled=false;return}
   d.close();d.remove();consenting=null;done(true);
  };
 });
}
function ask(title,text,yes){
 return new Promise(done=>{
  const d=document.createElement('dialog');d.className='sure';
  d.innerHTML='<b>'+title+'</b><p>'+text+'</p><div><button class="no">'+tr('Отмена')+'</button><button class="yes">'+yes+'</button></div>';
  root.append(d);d.showModal();
  const end=v=>{d.close();d.remove();done(v)};
  d.querySelector('.yes').onclick=()=>end(true);d.querySelector('.no').onclick=()=>end(false);d.oncancel=()=>end(false);
 });
}
// ---------- Чат ----------
const chatSeen=n=>{if(n)localStorage.setItem('chat-'+s.pid,String(n))};
function chatUnread(){return Number(localStorage.getItem('chat-'+s.pid)||0)<s.chatSeq}
function paintChat(){
 const box=sheet.querySelector('.chatLog');if(!box)return;
 const low=box.scrollHeight-box.scrollTop-box.clientHeight<60;
 box.innerHTML=chatLines();if(low)box.scrollTop=box.scrollHeight;
}
setInterval(()=>{if(chatOpen&&!document.hidden&&!pending&&sheet.querySelector('.chatLog'))send({op:'squad',act:'chat',after:chatLog.at(-1)?.seq})},5000);
// ---------- В гостях у союзника ----------
let guest2=null;
async function offerFriend(){
 const f=(s.asks||[]).find(f=>!localStorage.getItem('ask-'+f.pid));
 if(!f||page||root.querySelector('dialog[open]')||s.coach&&!s.coach.skip&&s.steps.some(x=>x.i!=null))return;
 localStorage.setItem('ask-'+f.pid,'1');
 if(await ask(tr('Вам предложили дружбу'),plain(f.name)+'. '+tr('Друзья и соклановцы не могут атаковать друг друга.'),tr('Принять')))if(await send({op:'friend',answer:'yes',target:f.pid}))toast(tr('Теперь вы друзья'));
}
function enterBase(v){
 go('');if(region){region.close();region=null;status(false)}
 guest2=v;visitBase({...v,turrets:v.turrets,fence:v.fence});
 document.body.classList.add('visiting');drawVisit();statue();
}
function drawVisit(){
 let bar=root.querySelector('#visit');
 if(!guest2){bar?.remove();return}
 if(!bar){bar=document.createElement('div');bar.id='visit';root.append(bar)}
 bar.innerHTML='<b>'+tr('База')+' · '+plain(guest2.name)+'</b>'+(guest2.jobs.map(j=>'<p>'+name(site(j.k))+' · <time data-end="'+j.end+'"></time> '+(guest2.relation==='clan'?btn(tr(j.helped?'Вы помогли':'Помочь'),'assist '+j.uid,j.helped):'')+'</p>').join('')||'<p>'+tr('Сейчас ничего не строится')+'</p>')+btn(tr('Вернуться домой'),'leaveBase');
}
function leaveBase(){guest2=null;visitBase(null);document.body.classList.remove('visiting');drawVisit();sync(s,send)}
// «Вы точно уверены?» для дорогих вышек и забора; «Больше не спрашивать» включается обратно в настройках.
function sure(what){
 if(localStorage.getItem('ab_sure_off'))return Promise.resolve(true);
 return new Promise(done=>{
  const d=document.createElement('dialog');d.className='sure';
  d.innerHTML='<b>'+tr('Вы точно уверены?')+'</b><p>'+what+'</p><label><input type="checkbox"> '+tr('Больше не спрашивать')+'</label><div>'+'<button class="no">'+tr('Отмена')+'</button><button class="yes">'+tr('Да, строить')+'</button></div>';
  root.append(d);d.showModal();
  const end=v=>{if(v&&d.querySelector('input').checked)localStorage.setItem('ab_sure_off','1');d.close();d.remove();done(v)};
  d.querySelector('.yes').onclick=()=>end(true);d.querySelector('.no').onclick=()=>end(false);d.oncancel=()=>end(false);
 });
}
const strip=document.createElement('div');strip.id='strip';strip.hidden=true;root.append(strip);
const pulse=connectMiniApp(root,()=>{
 const d=root.querySelector('dialog[open]');
 if(d){const no=d.querySelector('.no');if(no)no.click();else d.close();return}
 const layer=$('.backable');if(layer){layer.back();return}
 if(guest2){leaveBase();return}
 if(page){go('');return}
 if($('nav').classList.contains('expanded')){expand(false);return}
 if(!strip.hidden){closeStrip();return}
 if(region&&!region.back()){region.close();region=null;status(false)}
},()=>!!(guest2||page||region||!strip.hidden||$('nav').classList.contains('expanded')||root.querySelector('dialog[open],.backable')));
strip.addEventListener('input',e=>{
 if(wallState?.kind!=='fence'||e.target.type!=='range')return;
 wallState.n=+e.target.value;
 strip.querySelector('.wallPanel b').textContent='+'+wallState.n;
 strip.querySelector('.wallPanel .cost').innerHTML=entries(fenceCost(wallState.n));
});
function drawStrip(){
 if(strip.hidden||!s)return;
 const rail=strip.querySelector('.cards'),left=rail?.dataset.tab===stripTab?rail.scrollLeft:0;
 strip.innerHTML=stripHtml(stripTab);
 strip.querySelectorAll('.tabs [data-c="strip '+stripTab+'"]').forEach(b=>b.classList.add('on'));
 for(const img of strip.querySelectorAll('[data-thumb]')){const k=img.dataset.thumb;(k==='tower'||k==='fence'?wallThumb:thumb)(k,url=>{if(url)img.src=url;else img.replaceWith(Object.assign(document.createElement('span'),{className:'thumb',innerHTML:art(k)}))})}
 const cards=strip.querySelector('.cards');if(cards)cards.scrollLeft=left;
}
function openStrip(tab=stripTab){expand(false);if(page)go('');stripTab=tab;strip.hidden=false;document.body.classList.add('stripOpen');sound('open');drawStrip()}
function closeStrip(){if(wallState){wallState=null;}strip.hidden=true;document.body.classList.remove('stripOpen')}
addEventListener('hammer',e=>{if(!strip.hidden&&!e.detail)closeStrip();else openStrip(e.detail||stripTab)});
addEventListener('built',()=>{sound('build');drawStrip()});
// Перетаскивание карточки вверх на карту.
let drag=null;
strip.addEventListener('pointerdown',e=>{const card=e.target.closest('[data-drag]');if(card&&!e.target.closest('[data-c^="go"]'))drag={k:card.dataset.drag,x:e.clientX,y:e.clientY,card,ghost:null}});
addEventListener('pointermove',e=>{
 if(!drag)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(!drag.ghost){if(dy>-18||Math.abs(dy)<Math.abs(dx))return;
  drag.ghost=drag.card.querySelector('.thumb').cloneNode(true);drag.ghost.className='dragGhost';document.body.append(drag.ghost);}
 drag.ghost.style.transform='translate('+e.clientX+'px,'+e.clientY+'px) translate(-50%,-50%)';
});
addEventListener('pointerup',e=>{
 const d=drag;drag=null;if(!d?.ghost)return;
 d.ghost.remove();strip.dataset.dragged='1';setTimeout(()=>delete strip.dataset.dragged,0);
 if(strip.contains(document.elementFromPoint(e.clientX,e.clientY)))return;
 place(d.k);tryPickBuilding(e.clientX,e.clientY);
 if(document.querySelector('#confirmBuild').hidden)autoPlace(d.k);
});
addEventListener('pointercancel',()=>{drag?.ghost?.remove();drag=null});
addEventListener('building',e=>{if(!guest2&&s?.sites[e.detail.key])go(e.detail.key)});
setInterval(()=>{
 if(document.hidden||pending)return;
 times();
 // Час удачи кончился: убираем уведомление и просим у сервера обычные шансы.
 if(s?.wheel?.lucky&&s.wheel.lucky.until<=clock()&&!rolling){s.wheel.lucky=0;$('#grand.luckyHour')?.remove();if(!offline){send({op:'state',wheel:1}).then(()=>{if(page==='wheel')render(false)});return}}
 if(s&&!offline)refreshCounters();
 if((Date.now()>=next&&(!page||offline))||(!offline&&s&&(s.jobs.some(j=>j.end<=clock())||s.marches.some(m=>m.kind&&!m.enemy&&m.end<=clock()))))send({op:page==='rank'||page==='alliances'?page:'state'});
},1000);
function refreshShop(){
 if(page==='shop'&&!document.hidden&&!pending)send({op:'state'});
}
addEventListener('focus',refreshShop);
document.addEventListener('visibilitychange',refreshShop);
send({op:'state'});


// Keep narrow counters within five glyphs. The resource sheet shows exact amounts.
function compact(n){
 if(n<10000)return String(Math.floor(n));
 const level=n>=1e9?3:n>=1e6?2:1;
 const scaled=n/1000**level;
 const value=scaled<10?Math.floor(scaled*10)/10:Math.floor(scaled);
 return String(value).replace('.',lang==='en'?'.':',')+['','K','M','B'][level];
}
function shown(r){
 if(r==='tokens')return s.tokens;
 if(!s.income[r])return s.res[r];
 const limit=s.caps[r];
 return Math.max(s.res[r],Math.min(limit,s.res[r]+s.income[r]*Math.max(0,clock()-s.now)/3600000));
}
function counter(r){
 const n=shown(r);
 return compact(n);
}
function refreshCounters(){
 for(const el of header.querySelectorAll('[data-stock]')){
  const text=counter(el.dataset.stock);
  if(el.textContent!==text)el.textContent=text;
 }
}
let barKey='';
// Новый VIP: праздник показываем, когда на экране нет другого большого окна и рулетка остановилась.
let vipPick=null;
function centerVip(smooth){const box=sheet.querySelector('.vipStrip'),el=box?.querySelector('.on');if(el)box.scrollTo({left:el.offsetLeft-box.offsetLeft-(box.clientWidth-el.offsetWidth)/2,behavior:smooth?'smooth':'auto'})}
function promote(tries=0){
 if($('#grand')||rolling){if(tries<60)setTimeout(promote,1000,tries+1);return}
 const el=document.createElement('div');el.id='grand';el.className='feast';el.setAttribute('role','dialog');el.setAttribute('aria-label',tr('Новый уровень')+': VIP '+s.vip);
 vipPick=null;el.innerHTML=vipFeast(s,{btn});root.append(el);sound('win');pulse('medium');
}
function drawBar(){
 const home=document.querySelector('#home');
 if(home)home.innerHTML=art('relocate')+'<span>'+tr('К штабу')+'</span>';
 document.querySelector('#build')?.setAttribute('aria-label',tr('Стройка'));
 const html='<div class="who">'+btn('<i class="portrait" style="--vip:'+vipTone[s.vip]+'">'+art('avatar')+(s.photo?'<img alt="" referrerpolicy="no-referrer" onerror="this.remove()" src="'+plain(s.photo)+'">':'')+'</i><b class="callname">'+plain(s.name)+'</b>','go profile')+btn(vipBadge(s.vip),'go vip').replace('<button','<button class="vipKey" aria-label="VIP '+s.vip+'"')+btn('<span>'+tr('Штаб')+' '+s.sites.hq.l+'</span><span><b class="bm">'+tr('БМ')+'</b> '+compact(s.might)+'</span>'+(s.demo?'<small>'+tr('ТЕСТ')+'</small>':''),'go profile').replace('<button','<button class="meters"')+'</div>'+
 '<section>'+['fuel','energy','food','steel','tokens'].map(r=>btn(art(r)+'<span data-stock="'+r+'">'+counter(r)+'</span>','res '+r).replace('<button','<button aria-label="'+name(r)+'"')).join('')+'</section>';
 // Не пересобираем панель, если поменялись только числа: иначе блеск жетонов и рамка VIP перезапускаются и мелькают.
 const key=html.replace(/(data-stock="\w+">)[^<]*/g,'$1').replace(/metal\d+/g,'m');
 if(key===barKey&&header.firstChild){refreshCounters();return}
 barKey=key;header.innerHTML=html;
}
naming(k=>name(site(k)));
startTutor({state:()=>s,tell,page:()=>page,tab:()=>tab,region:()=>region,busy:()=>!!guest2||failures>=3||document.body.classList.contains('visiting'),
 skip:()=>send({op:'coach',skip:true}),tidy:()=>{if(!strip.hidden)closeStrip()},
 amount:(id,n)=>{const row=[...sheet.querySelectorAll('.qty')].find(r=>r.dataset.id===id);if(row){const need=Math.min(n,+row.firstChild.max||n);set(row,need)}}});
if(winter){import('./winter-yard.js');import('./winter-lights.js');import('./winter-sky.js');import('./winter-elves.js');import('./winter-guard.js');import('./winter-gift.js').then(m=>m.start({state:()=>s,send,go,btn,art,fmt,root,sound,pulse,unit:id=>{const u=s.roster.find(u=>u.id===id);return {name:u.name,image:picture(u)}}}));import('./winter-hud.js')}
