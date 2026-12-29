// Обучение: майор Грач ведёт новичка за руку. Экран темнеет, светится только нужная кнопка.
// Какую подсказку показать, каждый раз решается по состоянию игры, поэтому сбить обучение с пути нельзя.
import {tr,lang} from './i18n.js';
import {say,hush,canSpeak,speaking,hasVoice,preload,tryAudio} from './sound.js';
import {screenOf} from './sector.js';
import {winter} from './winter.js';
const box=document.createElement('div');box.id='lesson';box.hidden=true;
box.innerHTML='<i class="veil"></i><i class="veil"></i><i class="veil"></i><i class="veil"></i><div class="ring"></div><svg class="finger" viewBox="0 0 48 60" aria-hidden="true"><path d="M24 2L46 28H33V58H15V28H2Z"/></svg><img class="hero" src="img/'+(winter?'winter/':'')+'commander.webp" alt=""><section role="status"><img src="img/'+(winter?'winter/':'')+'commander-face.webp" alt=""><div><b></b><p></p></div><footer><button class="skip"></button><button class="next"></button></footer></section>';
document.body.append(box);
const veils=[...box.querySelectorAll('.veil')],ring=box.querySelector('.ring'),finger=box.querySelector('.finger'),card=box.querySelector('section'),hero=box.querySelector('.hero');
const next=box.querySelector('.next'),skip=box.querySelector('.skip');
let game=null,cue=null,tour=0,done=new Set(),owner='';
const q=s=>[...document.querySelectorAll(s)].find(e=>e.offsetWidth&&!e.disabled);
// Память и в телефоне, и на сервере: советы Майора не повторяются, даже если телефон всё забыл.
const store=()=>{try{localStorage.setItem('ab_lesson_'+owner,[...done].join())}catch{}if(done.size)game?.tell?.(...[...done].map(k=>'l:'+k))};
// Тексты совпадают с озвучкой слово в слово.
const lines=()=>({
 call:tr('Входящий вызов по рации. На связи майор Грач.'),
 hello:tr('Здравия желаю, новобранец! Я майор Грач. Теперь эта база твоя. Делай, что покажу, и скоро будешь командовать сам.'),
 goods:tr('Наверху твои запасы: топливо, энергия, еда и сталь. На них строится всё. Кончились запасы — встала и база.'),
 build1:tr('Начнём с топлива. Нажми на молот, это стройка.'),
 build2:tr('Вот качалка. Она качает топливо днём и ночью. Нажми на неё.'),
 build3:tr('Место я выбрал. Можешь поставить на любую другую зелёную клетку. Готов? Жми «Построить».'),
 wait:tr('Строители работают. Время видно над зданием.'),
 train:tr('Бойцы готовятся. Скоро встанут в строй.'),
 reward1:tr('Отличная работа! За каждое задание положена награда. Забирай.'),
 reward2:tr('Жми «Забрать». Награда ляжет в рюкзак.'),
 shut:tr('Закрой это окно, вернёмся на базу.'),
 hire1:tr('База без солдат — подарок врагу. Открой военкомат.'),
 hire2:tr('Здесь нанимают пехоту. Открой раздел «Бойцы».'),
 hire3:tr('Запомни главное. Стрелок идёт в атаку и несёт добычу. Щитовик держит оборону: дома и на захваченной точке. Остальные откроются с уровнем военкомата.'),
 hire4:tr('Для начала хватит пятерых стрелков. Жми «Нанять».'),
 map1:tr('Солдаты есть. Теперь посмотрим, что вокруг. Открой мир.'),
 map2:tr('Это карта мира. На ней твоя база, базы других игроков и точки с ресурсами. Точки охраняет противник.'),
 map3:tr('Сначала отправь дрон на разведку, потом отряд. Твой урон больше их защиты — ты победил. Меньше — потеряешь людей.'),
 map4:tr('Отряд держит точку и собирает добычу. Сколько унесёшь, зависит от груза: бери стрелков и грузовики. И добавь щитовиков, чтобы отряд не разбили.'),
 map5:tr('Возвращаемся на базу.'),
 hq1:tr('Теперь главное здание — штаб. Нажми на него.'),
 hq2:tr('Уровень штаба открывает новые здания, войска и землю. Улучшай его первым.'),
 kitchen1:tr('Армию надо кормить. Открой полевую кухню.'),
 kitchen2:tr('Еда идёт на найм и лечение раненых. Улучши кухню.'),
 warehouse1:tr('Открой склад.'),
 warehouse2:tr('Склад хранит еду и энергию. Полный склад — и добыча встала. Улучши его.'),
 clan1:tr('Один в пустыне долго не живёт. Нажми на здание альянса.'),
 clan2:tr('Поставь здание альянса.'),
 u3:tr('Открыт бункер. Он прячет часть ресурсов и бойцов: при налёте их не заберут. Не тяни, построй его.'),
 u4:tr('Теперь можно ставить забор. Забор и вышки усиливают защиту базы, даже когда тебя нет в игре.'),
 u5:tr('Штаб вырос, и земли стало больше. Открыты радар и госпиталь. Радар предупредит об атаке, госпиталь поднимет раненых.'),
 u7:tr('Открыт центр исследований. Исследования остаются с тобой навсегда: больше добычи, сильнее удар, быстрее марш.'),
 u10:tr('Открыты танковый завод и полигон. Завод выпускает технику, полигон даёт для неё места. Для брони нужна сталь, ищи её на карте мира.'),
 ranks:tr('Боец, предупреждаю. Со штаба одиннадцатого уровня точки на карте охраняют серьёзно: стрелки, щитовики и танки. С каждым уровнем охрана крепче. Качай пулемётчиков и технику, а перед атакой посылай разведку.'),
 u20:tr('Открыты ангар и аэродром. Авиация бьёт сильнее всех, но базу не защищает. Броню всегда оставляй дома.'),
 bag:tr('Это рюкзак, сюда падают награды. Ускорители сокращают время, пачки пополняют запасы. Большие ускорители береги для долгих строек.'),
 shop1:tr('Жетоны — особая валюта. Их покупают за звёзды Телеграма, но можно и добыть: на точках карты и за ежедневный вход.'),
 shop2:tr('За жетоны берут ускорители, щиты и ресурсы. Ими же возвращают в строй лучших раненых. Они экономят время, но играть можно и без покупок.'),
 shop3:tr('Потраченные жетоны поднимают твой ВИП. Он ускоряет стройку и найм, а с третьего уровня даёт второго строителя.'),
 hospital:tr('Здесь лежат раненые после боя. На лечение есть сутки, потом они потеряны. Обычных лечат за еду, лучших возвращают за жетоны.'),
 research:tr('Начни с экономики: больше добычи — быстрее всё остальное. Потом усиливай тех, кем воюешь.'),
 intel:tr('Радар видит, кто идёт на твою базу. Здесь же нанимают дронов для разведки. Чем выше уровень радара, тем труднее разведать тебя.'),
 factory:tr('Броня держит оборону, грузовики возят добычу, танки бьют. Смотри метки на карточке: там сказано, куда ставить машину.'),
 hangar:tr('Самолёты и вертолёты только атакуют. «Кабан» вывозит добычу, «Титан» бьёт сильнее всех.'),
 bunker:tr('Выбери, что спрятать, и нажми «Сохранить». Чем выше уровень бункера, тем больше он укроет.'),
 barracks:tr('Казармы дают места для пехоты. Кончились места — строй ещё одну казарму или улучшай эту.'),
 clan:tr('Помогай союзникам каждый день: у них быстрее стройка, у тебя ресурсы. Союзнику можно прислать и подкрепление.'),
 army:tr('Это твоя армия. Перед выходом из игры проверь, кто остался охранять базу.'),
 login:tr('Заходи каждый день, тебя ждёт новый подарок. На седьмой день получишь жетоны.'),
 tasks:tr('Каждый день тут три новых задания. Сделаешь все три — получишь ещё одну награду сверху.'),
 strike:tr('Выбери, кто пойдёт в бой. Внизу видно, сколько унесёшь и хватит ли силы. Сила неизвестна — сначала отправь разведку.'),
 calm:tr('Щит новичка скоро спадёт, и базу смогут атаковать. Найми щитовиков и спрячь лишнее в бункер.'),
 full:tr('Хранилище заполнено, добыча стоит. Трать запасы или улучшай склад и резервуары.'),
 hurt:tr('После боя есть раненые. Открой госпиталь, на лечение только сутки.'),
 point:tr('Захватить точку мало, её надо удержать. Отряд останется там собирать добычу, и на него могут напасть. Возьми щитовиков: на восемьдесят стрелков хватит двадцати.'),
 loot:tr('Идёшь грабить игрока — щитовики не нужны. Там решает урон, а добычу уносит груз. Бери стрелков и грузовики, а щитовиков оставь охранять базу.'),
 join:tr('Альянс — это твоя команда. Вместе вы быстрее строитесь и прикрываете друг друга. Вступи в готовый или собери свой.'),
 mates:tr('Соклановцы друг друга не атакуют. Загляни к любому на базу и ускорь ему стройку. Договаривайтесь в чате, кого прикрыть.'),
 allies:tr('Здесь твои друзья. Подружиться можно с любым соседом на карте, даже из чужого альянса. Свои на карте зелёные, на них нападать нельзя. Красные — те, с кем ты воевал.'),
 aid:tr('Подкрепление встанет на базу союзника и поможет ей выстоять. Сюда как раз нужны щитовики и броня. Через сутки отряд сам вернётся домой.'),
 invite:tr('Зови друзей в строй! Жми «Пригласить» и отправь ссылку. Дорастёт друг до шестого штаба — получишь десять жетонов. А за двадцать пять, пятьдесят, семьдесят пять и сотню друзей дам лучшие войска.'),
 pump:tr('Качалка добывает топливо, даже когда ты спишь. На топливе держится всё: стройка, техника, авиация. Чем выше её уровень, тем больше добыча.'),
 wind:tr('Ветряк даёт энергию. Без неё не построишь, не наймёшь и ничего не исследуешь. Энергия хранится на складе.'),
 tank:tr('В резервуаре хранится топливо. Наполнился до краёв — качалки встали. Строй ещё один или улучшай этот.'),
 spy:tr('А это глаза армии. БПЛА видят то, что простым дронам не по зубам: сколько у врага войск и какие. Сначала разведай, потом бей.'),
 medic:tr('В бой без медиков не ходи. Они вытащат с поля тех, кто иначе погибнет, и отправят в госпиталь. Там бойцов вылечат, и они вернутся в строй. Нет госпиталя — спасать некуда, сначала построй его.'),
 hqs:tr('Штаб — сердце базы. Выше его уровня ни одно здание не поднять. Что нужно для следующего уровня, написано ниже.'),
 kitchen:tr('Кухня кормит армию. Еда нужна на каждого нового бойца и на лечение раненых. Мало еды — улучшай кухню или строй ещё одну.'),
 warehouse:tr('Здесь хранятся еда и энергия. Склад заполнился — добыча встала. Чем выше его уровень, тем больше поместится.'),
 voenkomat:tr('В военкомате набирают пехоту. Новые бойцы открываются с его уровнем, а места для них дают казармы.'),
 range:tr('Полигон даёт места для техники. Нет мест — завод не выпустит новую машину. Строй ещё один полигон или улучшай этот.'),
 airfield:tr('Аэродром даёт места для авиации. Хочешь больше самолётов и вертолётов — улучшай его.'),
 rank:tr('Это рейтинг командиров. Место зависит от боевой мощи, а она растёт вместе с базой, армией и исследованиями.'),
 shields:tr('Щит закрывает базу от налётов. Включить его можно, только когда все отряды дома. Сам нападёшь на игрока — щит спадёт.'),
 scan:tr('Выбери, кого послать на разведку. Чем больше разведчиков, тем больше узнаешь: сначала запасы, потом численность, потом точный состав.'),
 mg:tr('Пулемётчик бьёт втрое сильнее стрелка, но в обороне бесполезен. Его место в атаке.'),
 sniper:tr('Снайпер — очень сильный выстрел. Добычи он несёт мало, поэтому отправляй его вместе со стрелками.'),
 mortar:tr('Миномётчик бьёт тяжело и издалека, но добычу не несёт совсем. Бери его, когда надо проломить оборону.'),
 night:tr('Ночной боец — лучший в пехоте. Сильнее всех бьёт и больше всех несёт. Береги его: раненых вернёшь только за жетоны.'),
 armor:tr('Этот броневик не стреляет, он держит удар. Ставь его дома или на захваченной точке.'),
 truck:tr('Грузовик нужен для добычи: увозит много и ускоряет марш. В одиночку не посылай, дай ему охрану.'),
 tanks:tr('Танк и пробивает оборону, и держит удар. Чем новее машина, тем она сильнее. На каждую уходит сталь.'),
 besttank:tr('Это сильнейший танк в игре: и пробьёт, и устоит. Подбитые машины госпиталь вернёт только за жетоны.'),
 evac:tr('Бронеэвакуация вытаскивает раненых прямо из-под огня. Одна такая машина спасает больше людей, чем полевой медик.'),
 plane:tr('Боевой самолёт бьёт сильнее любого танка. Но базу он не защищает, его дело — нападать.'),
 kaban:tr('«Кабан» не стреляет, зато вывозит больше всех. Бери его за большой добычей и обязательно дай прикрытие.'),
 heli:tr('Ударный вертолёт бьёт мощно, но добычи берёт мало. Отправляй его вместе с теми, кто её увезёт.'),
 titan:tr('«Титан» — самый сильный удар в игре. Базу он не прикроет, а раненых вернёшь только за жетоны.'),
 airmed:tr('Санавиация — лучшие медики в армии. Спасает больше всех, но сама возвращается из госпиталя только за жетоны.'),
 u15:tr('Штаб пятнадцатого уровня! Теперь можно построить резервный склад: запасов поместится больше. Открылись и новые места: качалка, ветряк, кухня, военкомат и казарма. Займи их сразу, добыча вырастет.'),
 u25:tr('Штаб двадцать пятого уровня, ты среди сильнейших. Открылись второй ангар, второй аэродром и последние места под добычу.'),
 u30:tr('Тридцатый уровень. Выше некуда, командир! Теперь держи базу, веди альянс и борись за первое место.'),
 xmas1:tr('Хо-хо-хо! С наступающим Новым годом, боец! Я тут подарочек тебе оставил. Но открыть его ты сможешь только первого января. Удачи тебе!'),
 xmas2:tr('С Новым годом, боец! Дождался! Открывай подарок: тут жетоны, сталь, припасы и отряд ночного спецназа. Пусть в новом году победа всегда будет за тобой!'),
 bye:tr('Дальше сам, командир. Не знаешь, что делать, — открой «Задания», там всегда есть дело. Удачи!')
});
const info=(key,target)=>({key,target,next:true});
const press=(key,target)=>({key,target});
const site=k=>()=>screenOf(k);
const el=s=>()=>q(s);
// Игрок ушёл смотреть другое окно или карту — не дёргаем. Зовём обратно, только если он там затих.
let touched=0,led='',taught='',where='';
const idle=()=>performance.now()-touched;
const FREE={free:true};
function home(){
 if(q('#strip')||q('#confirmBuild .yes')){if(idle()<20000)return FREE;game.tidy()}
 if(game.page())return led===game.page()||idle()>20000?press('shut',el('#sheet .cap [data-c="close"]')):later(game.state())||FREE;
 if(game.region())return led==='map'||idle()>20000?press('map5',el('#planet')):FREE;
 return null;
}
// Идёт стройка или найм: командир сказал пару слов и ушёл. Пока ждём, рассказывает про окна, которые игрок откроет сам.
const waiting=(key,id)=>done.has(key+':'+id)?(game.page()&&game.page()!==taught&&later(game.state())||FREE):{key,quiet:true,mark:key+':'+id,enter:()=>game.tidy()};
function construct(k,card){
 if(q('#confirmBuild .yes'))return {...press('build3',el('#confirmBuild .yes')),open:true};
 if(q('#strip'))return {...press('build2',()=>q('#strip '+card)?.querySelector('button')||null),enter:()=>q('#strip '+card)?.scrollIntoView({block:'nearest',inline:'center'})};
 return home()||press('build1',el('#build'));
}
function improve(k,s){
 const key=k.split(':')[0];
 if(s.jobs.some(j=>j.k===k))return waiting('wait',k);
 if(game.page()!==k)return home()||{...press(key+'1',site(k)),look:k};
 if(q('#sheet [data-c="build '+k+'"]'))return press(key+'2',el('#sheet [data-c="build '+k+'"]'));
 return q('#sheet .switchTabs [data-c="tab info"]')&&game.tab()&&game.tab()!=='info'?press(key+'2',el('#sheet [data-c="tab info"]')):null;
}
const mapTour=()=>{
 if(!done.has('map4')){
  if(!game.region())return game.page()?home():press('map1',el('#planet'));
  led='map';
  if(game.page())return null;
  return ['map2','map3','map4'].filter(k=>!done.has(k)).map(k=>info(k))[0];
 }
 if(game.region())return home();
 return null;
};
// С вызова начинается касание экрана: без него телефон не даст включить голос.
const firstTalk=()=>!done.has('hello')&&!done.has('call')&&hasVoice('hello',lang)&&!canSpeak()?info('call'):!done.has('hello')?info('hello'):!done.has('goods')?info('goods',el('#ops header section')):null;
// Повтор из настроек: то же самое, но без заданий, только рассказ.
function replay(s){
 const talk=firstTalk();if(talk)return home()||talk;
 if(!done.has('hire3')){
  if(game.page()!=='voenkomat')return home()||{...press('hire1',site('voenkomat')),look:'voenkomat'};
  return game.tab()==='hire'?info('hire3',el('#sheet .carousel article')):press('hire2',el('#sheet [data-c="tab hire"]'));
 }
 if(!done.has('hq2'))return game.page()==='hq'?info('hq2',el('#sheet .plate')):home()||{...press('hq1',site('hq')),look:'hq'};
 return mapTour()||home()||info('bye');
}
// После обучения майор остаётся рядом: один раз объясняет каждое новое здание, окно и событие.
const about={mg:'mg',sniper:'sniper',mortar:'mortar',night:'night',10459:'armor',10460:'truck',10468:'truck',10474:'besttank',10451:'evac',10743:'kaban',10738:'heli',10764:'titan',10453:'airmed',
 ...Object.fromEntries(['10466','10465','10469','10470','10471','10473'].map(id=>[id,'tanks'])),...Object.fromEntries(['10739','10740','10741','10742','10744','10761','10763'].map(id=>[id,'plane']))};
// Карточка, которая сейчас по центру ленты.
function viewed(){
 const list=[...document.querySelectorAll('#sheet .carousel article')],box=list[0]?.parentElement.getBoundingClientRect();if(!box)return null;
 const el=list.find(e=>{const r=e.getBoundingClientRect();return Math.abs(r.left+r.width/2-box.left-box.width/2)<r.width*.2});
 const id=el?.querySelector('img')?.getAttribute('src').match(/(\w+)\.\w+$/)?.[1];
 return id?{id,el}:null;
}
let calmAt=0,told='';
// О полном складе напоминаем не один раз навсегда, а раз в сутки.
const fullKey=()=>'ab_full_'+owner,daily=()=>{try{return Date.now()-(+localStorage.getItem(fullKey())||0)>86400000}catch{return !done.has('full')}};
const screens={hq:['hqs'],rank:['rank'],shop:['shop1','shop2','shop3'],alliances:['clan','mates'],clan:['clan','mates'],allies:['allies'],comrades:['invite']};
function later(s){
 if(done.has('mute'))return null;
 const page=game.page(),fresh=k=>!done.has(k);
 if(page){
  const outside=['clan','alliances'].includes(page)&&!s.clan;
  if(outside&&(!s.sites.clan?.l||page==='clan'&&game.tab()!=='invite'))return null;
  let own=outside?['join']:page.startsWith('region:aid:')?['aid']:page.startsWith('region:scan:')?['scan']:page.startsWith('region:attack:')?['strike',s.map.bases.some(b=>b.id===page.split(':')[2])?'loot':'point']:screens[page]||screens[page.split(':')[0]]||(['bag','hospital','research','intel','factory','hangar','bunker','barracks','pump','wind','tank','kitchen','warehouse','voenkomat','range','airfield','army','login','tasks'].includes(page.split(':')[0])?[page.split(':')[0]]:[]);
  // Про медиков — на их вкладке или при следующей атаке, чтобы не говорить всё сразу.
  if(game.tab()==='medical'||page.startsWith('region:attack:')&&(told!==page||cue?.key==='medic')&&!own.some(fresh)&&s.roster.some(u=>u.med&&u.kind==='troops'&&(s.army[u.id]>0||s.catalog.voenkomat?.find(c=>c.id===u.id)?.available)))own=['medic'];
  if(game.tab()==='scouts')own=['spy'];
  if(page==='shop'&&game.tab()==='shields'&&!own.slice(0,1).some(fresh))own=['shields'];
  // Род войск: рассказ о карточке, которую игрок листает. Не больше одного за одно открытие здания.
  if(!own.some(fresh)&&['hire','rotor','medical'].includes(game.tab())){
   const card=viewed(),k=card&&about[card.id],ok=k&&fresh(k)&&s.catalog[page]?.find(u=>u.id===card.id)?.available;
   if(ok&&(told!==page||cue?.key===k)){told=page;return {...info(k,()=>viewed()?.el),story:true}}
  }
  const k=own.find(fresh);if(k)told=page;
  return k?{...info(k,k==='shop1'?el('#sheet .balance'):k==='shop2'?el('#sheet .switchTabs'):null),story:true}:null;
 }
 told='';
 // На базе не чаще одного рассказа в минуту и только когда игрок ничем не занят.
 if(game.region()||q('#strip')||q('#confirmBuild .yes')||q('#ops nav.expanded')||performance.now()<calmAt)return null;
 const k=[[!s.demo&&s.hurt.length&&s.sites.hospital?.l,'hurt'],...[30,25,20,15,10,7,5,4,3].map(l=>[!s.demo&&s.sites.hq.l>=l,'u'+l]),
  [!s.demo&&s.sites.hq.l===10,'ranks'],[s.newbie&&s.shield>s.now&&s.shield-s.now<12*3600000,'calm'],[!s.demo&&['fuel','energy','food'].some(r=>s.res[r]>=s.caps[r]-1),'full']].find(([on,k])=>on&&(k==='full'?daily():fresh(k)))?.[1];
 if(!k)return null;
 return {...info(k,k==='hurt'?site('hospital'):/^u/.test(k)?el('#build'):null),story:true,look:k==='hurt'?'hospital':undefined};
}
// Разовая речь по делу (подарок на базе): вышел, сказал, дальше выполняется then.
let extra=null;
export function speech(key,then){extra={...info(key),story:true,solo:true,then};if(cue){hush();drop()}tick()}
function choose(){
 const s=game.state();
 if(!s||game.busy()||document.querySelector('#boot,#ops dialog[open]'))return null;
 if(tour)return replay(s);
 // Альянс — дело добровольное: это задание остаётся в списке, а обучение на нём не держит и прощается.
 const task=s.steps.find(x=>x.i!=null&&x.id!=='clan');
 if(skipped||s.coach?.skip)return later(s);
 if(!task)return done.has('hello')&&!done.has('bye')?home()||info('bye'):later(s);
 const talk=firstTalk();if(talk)return talk;
 if(task.done){
  if(game.page()==='tasks')return press('reward2',el('#sheet [data-c="claim '+task.id+'"]'));
  return home()||press('reward1',el('#ops aside [data-c="go tasks"]'));
 }
 if(!['pump2','rifles'].includes(task.id)){const way=mapTour();if(way)return way}
 if(task.id==='pump2'){
  if(s.jobs.some(j=>j.op==='build'&&j.k.startsWith('pump')))return waiting('wait','pump2');
  return construct('pump','[data-drag^="pump"]');
 }
 if(task.id==='rifles'){
  if(s.jobs.some(j=>j.op==='hire'))return waiting('train','rifles');
  if(game.page()!=='voenkomat')return home()||{...press('hire1',site('voenkomat')),look:'voenkomat'};
  if(game.tab()!=='hire')return press('hire2',el('#sheet [data-c="tab hire"]'));
  if(!done.has('hire3'))return info('hire3',el('#sheet .carousel article'));
  return {...press('hire4',el('#sheet [data-c="hire rifle"]')),enter:()=>game.amount('rifle',5)};
 }
 if(['hq','kitchen','warehouse'].includes(task.id))return improve(task.id==='kitchen'?'kitchen:0':task.id,s);
 return null;
}
// ---------- показ ----------
// Командир вышел, сказал и ушёл: остаётся только рамка у нужной кнопки, экран свободен.
// Место выбирается один раз на фразу, поэтому ничего не прыгает.
let leaving=0,plan=null,spot=null,seenAt=0,still=0,lost=0,pending='',repeat=0,frame=0;
const put=(e,x,y,w,h)=>{e.style.cssText='left:'+x+'px;top:'+y+'px;width:'+Math.max(0,w)+'px;height:'+Math.max(0,h)+'px'};
function hide(){
 clearTimeout(leaving);if(box.hidden)return;
 box.classList.add('leave');leaving=setTimeout(()=>{box.hidden=true;box.classList.remove('leave')},220);
}
// keep — голос договаривает, экран уже свободен.
function drop(keep){if(!cue)return;cue=null;spot=plan=null;hide();if(!keep)hush()}
function show(c){
 clearTimeout(leaving);
 cue=c;c.voice='wait';c.tries=0;c.born=performance.now();c.out=false;plan=spot=null;still=lost=0;repeat=0;
 if(c.look){const p=screenOf(c.look);if(p)dispatchEvent(new CustomEvent('look-at',{detail:p.at}))}
 c.enter?.();
 const e=c.target?.();if(e?.closest?.('#sheet')&&!c.next)e.scrollIntoView({block:'center'});
 box.hidden=true;box.classList.remove('leave');hush();
}
function fill(){
 const c=cue;box.className=c.quiet?'quiet':'';box.hidden=false;
 box.querySelector('b').textContent=tr('Майор Грач');
 box.querySelector('p').textContent=lines()[c.key];
 next.textContent=tr(c.key==='bye'?'Есть!':c.story?'Понятно':c.key==='call'?'Ответить':'Дальше');next.hidden=!c.next;skip.textContent=tr(c.story?'Больше не подсказывать':'Пропустить обучение');skip.hidden=!!c.quiet||c.solo||c.key==='bye';
 // Высоту таблички меряем в обоих видах заранее: с большим Грачом и с маленьким портретом.
 box.classList.add('stage');c.tall=card.offsetHeight;box.classList.remove('stage');c.low=card.offsetHeight;
 card.style.animation='none';void card.offsetWidth;card.style.animation='';
}
function rect(){
 const t=cue.target?.();
 if(t?.getBoundingClientRect){const b=t.getBoundingClientRect();return b.width?{x:b.left-6,y:b.top-6,w:b.width+12,h:b.height+12}:null}
 return t?{x:t.x-t.r,y:t.y-t.r,w:2*t.r,h:2*t.r}:null;
}
const near=(a,b,d)=>!a===!b&&(!a||Math.abs(a.x-b.x)<d&&Math.abs(a.y-b.y)<d&&Math.abs(a.w-b.w)<d&&Math.abs(a.h-b.h)<d);
// Куда встать: сначала большой Грач у таблички, не помещается — маленький портрет.
function decide(r){
 const W=document.documentElement.clientWidth,H=document.documentElement.clientHeight,edge=12,tall=Math.min(290,Math.round(H*.34)),wide=Math.round(tall*hero.naturalWidth/(hero.naturalHeight||1))||tall*.8,sink=14;
 const left=Math.max(4,(W-Math.min(W*.94,430))/2+10),right=W-left-wide,p={r,W,H,stand:null,below:true};
 if(cue.quiet)return {...p,top:H-cue.low-96};
 const place=h=>{
  if(!r)return Math.round((H-h)/2);
  p.below=H-(r.y+r.h)>h+76;const top=p.below?r.y+r.h+58:r.y-h-58;
  return top<edge?r.y+r.h/2>H/2?edge:H-h-edge:top;
 };
 const h=cue.tall,first=place(h),clear=(x,t)=>t-tall+sink>=4&&(!r||x+wide<r.x-4||x>r.x+r.w+4||t+sink<r.y-4||t-tall+sink>r.y+r.h+4);
 const tops=!r?[Math.max(first,Math.min(H-h-edge,Math.round((H+tall-h)/2)))]:p.below?[first,Math.round(r.y+r.h+tall+8)]:[first];
 for(const t of tops)for(const x of r&&r.x+r.w/2<W/2?[right,left]:[left,right])if(!p.stand&&t+h+edge<=H&&clear(x,t))p.stand={x,y:t-tall+sink,w:wide,h:tall,top:t};
 const top=p.stand?p.stand.top:place(cue.low),size=p.stand?h:cue.low;
 return {...p,top:Math.max(edge,Math.min(H-size-edge,top))};
}
function layout(){
 const W=document.documentElement.clientWidth,H=document.documentElement.clientHeight,now=performance.now();let r=rect();
 // Окно перерисовалось, кнопки мгновение нет — держим прежнее место.
 if(!r&&spot&&!lost)lost=now;if(r)lost=0;if(!r&&spot&&now-lost<500)r=spot;
 still=near(r,spot,3)?still+1:0;spot=r;
 // Выходим, когда камера доехала и кнопка встала на место: один раз и сразу куда надо.
 if(!plan){if(cue.target&&(still<2||!r)&&now-cue.born<1500)return;fill();seenAt=now}
 if(!plan||still===2&&!near(r,plan.r,28)||plan.W!==W||plan.H!==H){
  if(plan&&plan.W!==W&&!cue.out)fill();
  // Первое место — сразу, без проезда от прошлой фразы.
  const fresh=!plan;if(fresh){box.classList.add('snap');requestAnimationFrame(()=>requestAnimationFrame(()=>box.classList.remove('snap')))}
  plan=decide(r);box.classList.toggle('stage',!!plan.stand);if(plan.stand)put(hero,plan.stand.x,plan.stand.y,plan.stand.w,plan.stand.h);card.style.top=plan.top+'px';
 }
 mark(r,W,H);
}
// Рамка и стрелка едут за кнопкой плавно, каждый кадр.
function mark(r,W=document.documentElement.clientWidth,H=document.documentElement.clientHeight){
 ring.hidden=!r;finger.toggleAttribute('hidden',!r);
 box.classList.toggle('dark',!r&&!cue.quiet&&!cue.out);
 // Экран закрыт, только пока командир говорит. Там, где игрок выбирает место сам, открыт весь.
 const shut=!cue.quiet&&!cue.out&&!cue.open&&(cue.next||r);
 veils.forEach((v,i)=>v.hidden=!shut||cue.next&&i>0);
 if(shut){
  if(cue.next)put(veils[0],0,0,W,H);
  else{put(veils[0],0,0,W,r.y);put(veils[1],0,r.y+r.h,W,H-r.y-r.h);put(veils[2],0,r.y,r.x,r.h);put(veils[3],r.x+r.w,r.y,W-r.x-r.w,r.h)}
 }
 if(!r)return;
 put(ring,r.x,r.y,r.w,r.h);const below=cue.out?H-(r.y+r.h)>70:plan.below;
 finger.style.transform='translate('+Math.round(Math.max(4,Math.min(W-44,r.x+r.w/2-20)))+'px,'+Math.round(below?r.y+r.h+4:r.y-54)+'px)'+(below?'':' rotate(180deg)');
}
function follow(){frame=0;if(!cue||!plan||box.hidden)return;const r=rect();if(r)mark(r);frame=requestAnimationFrame(follow)}
// Фраза включается сама, как только командир вышел. Оборвалась или не загрузилась — начинаем её снова.
function talk(){
 const c=cue;
 if(c.out||!hasVoice(c.key,lang)||c.voice==='on'&&!c.cut||c.voice==='load'||c.tries>4)return;
 if(!canSpeak()){tryAudio();return}
 c.voice='load';c.cut=false;c.tries++;
 say(c.key,lang).then(ok=>{c.voice=ok?'on':'wait'});
}
// Сказал — ушёл. Со звуком ждём конца фразы, без звука — время на чтение.
function leave(){
 const c=cue,now=performance.now(),talking=c.voice==='load'||c.voice==='on'&&(speaking()||c.cut);
 if(talking)c.quietAt=0;else c.quietAt||=now;
 const read=c.voice==='on'?1200:2600+lines()[c.key].length*65;
 // Рассказы об окнах уходят сами чуть позже, вопросы с кнопкой «Дальше» ждут ответа.
 if(!talking&&now-Math.max(c.quietAt,c.voice==='on'?0:seenAt)>read+(c.story?3500:0)&&(!c.next||c.story))retire();
}
function retire(){
 const c=cue;if(!c||c.out)return;
 if(c.quiet){done.add(c.mark);store();led='';drop();return}
 if(c.story){next.onclick();return}
 if(c.next)return;
 c.out=true;c.outAt=performance.now();box.classList.add('free');veils.forEach(v=>v.hidden=true);box.classList.remove('dark');
}
// Нажал на стрелку — командир выходит и повторяет, там же и «Пропустить обучение».
finger.addEventListener('click',()=>{if(cue?.out){const n=repeat;show(cue);repeat=n}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&cue?.live)cue.cut=true});
addEventListener('pointerdown',()=>{touched=performance.now()},{capture:true,passive:true});
function tick(){
 if(!game?.state()||document.hidden)return;
 const pid=game.state().pid;
 if(owner!==pid){owner=pid;try{done=new Set((localStorage.getItem('ab_lesson_'+pid)||'').split(',').filter(Boolean))}catch{done=new Set()}for(const k of game.state().told||[])if(k.startsWith('l:'))done.add(k.slice(2));if(done.size)store()}
 // Открыл окно или карту — значит, занят делом.
 const now=game.page()+'/'+!!game.region();if(now!==where){where=now;touched=performance.now()}
 if(!game.page()&&!game.region())led='';
 // О здании, куда привёл сам, второй раз подряд не рассказываем.
 if(game.page()!==taught)taught='';
 let c=extra||(off||document.querySelector('#grand.xcard')?null:choose());if(c?.free)c=null;
 if(cue&&c?.key!==cue.key){
  // Окно перерисовывается: шаг меняем, только когда новый продержался два такта.
  const to=c?.key||'-';if(pending!==to){pending=to;return}
  if(cue.look&&game.page()===cue.look)led=taught=cue.look;
  if(cue.key.startsWith('reward')&&game.page()==='tasks')led='tasks';
  drop(true);
 }
 pending='';
 if(!c)return;
 // Прежняя фраза ещё звучит — даём договорить, экран при этом свободен.
 if(!cue&&speaking())return;
 if(!cue)show(c);else cue.target=c.target;
 layout();if(!cue||!plan)return;
 if(!frame)frame=requestAnimationFrame(follow);
 talk();cue.live=cue.voice==='on'&&speaking();
 if(!cue.out)leave();
 // Игрок надолго затих: командир напоминает ещё раз, не больше двух раз.
 else if(repeat<2&&idle()>35000&&performance.now()-cue.outAt>35000){const n=repeat+1;show(c);repeat=n}
}
let off=false,skipped=false;try{off=localStorage.getItem('ab_lesson')==='off'}catch{}
next.onclick=()=>{if(!cue)return;
 if(cue.solo){const f=cue.then;extra=null;drop();pending='';f?.();return}
 done.add(cue.key);if(cue.key==='full')try{localStorage.setItem(fullKey(),Date.now())}catch{}
 // Высокий штаб: сообщения о прежних уровнях уже не нужны.
 if(/^u\d/.test(cue.key))for(const l of [3,4,5,7,10,15,20,25,30])if(l<=+cue.key.slice(1))done.add('u'+l);
 if(cue.story&&!game.page())calmAt=performance.now()+60000;
 const last=cue.key==='bye';if(last)tour=0;store();drop();pending='';tick()};
// Нажал мимо — командир не держит: рассказ закрывается, у задания остаётся только рамка.
veils.forEach(v=>v.onclick=()=>{if(!cue||performance.now()-seenAt<700)return;if(cue.next&&!cue.story){card.classList.remove('nudge');void card.offsetWidth;card.classList.add('nudge')}else{hush();retire()}});
skip.onclick=()=>{
 if(cue?.story){done.add('mute');store();return drop()}
 if(tour){tour=0;for(const k of ['call','hello','goods','hire3','hq2','map2','map3','map4','bye'])done.add(k);store();return drop()}
 // Экран освобождается сразу; если сервер занят, отметка уйдёт чуть позже.
 skipped=true;calmAt=performance.now()+60000;drop();retry();
};
function retry(){if(skipped&&!game.state()?.coach?.skip)game.skip().then(ok=>{if(!ok)setTimeout(retry,2000)})}
export function startTutor(g){game=g;setInterval(tick,140);
 setTimeout(()=>{if(!off&&game.state()&&!game.state().coach?.skip&&!done.has('bye'))preload(['hello','goods','build1','build2','build3','reward1','reward2','shut','hire1','hire2','hire3','hire4','map1','map2','map3','map4','map5','hq1','hq2'],lang)},1500)}
export function replayTutor(){tour=1;done=new Set();store();tick()}
export const teaching=()=>!!cue&&!cue.quiet;
