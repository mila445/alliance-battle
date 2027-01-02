// Статистика владельца: игроки, покупки, прокачка, группы. Видит её только ADMIN_TELEGRAM_ID.
import {telegram} from './telegram.mjs';
import {CONFIG as C} from '../domain/engine.mjs';
import {invites} from './invites.mjs';
const day=86400000,hour=3600000;
// Игра сверяется с реестром раз в пять минут, поэтому «сейчас в игре» — кто был на связи за последние шесть.
const ONLINE=6*60000;
export const statsSchema=`CREATE TABLE IF NOT EXISTS tutor(pid TEXT PRIMARY KEY,step INTEGER,skip INTEGER);
 CREATE TABLE IF NOT EXISTS levels(pid TEXT,l INTEGER,at INTEGER,PRIMARY KEY(pid,l));
 CREATE TABLE IF NOT EXISTS sales(charge TEXT PRIMARY KEY,account TEXT,stars INTEGER,amount INTEGER,at INTEGER,refunded INTEGER);
 CREATE TABLE IF NOT EXISTS rooms(chat TEXT PRIMARY KEY,title TEXT,name TEXT,at INTEGER);
 `;
const seen=new WeakMap(); // в памяти: лишних записей в базу нет
const kyiv=t=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Kyiv'}).format(t);
function online(storage,t){
 const m=seen.get(storage);if(!m)return 0;
 for(const [pid,at] of m)if(at<t-ONLINE)m.delete(pid);
 return m.size;
}
// Отметка при обычной сверке: онлайн, рекорд дня и время, за которое игрок дошёл до уровня штаба.
export function track(storage,rows,exec,{pid,hq,id,tut,skip},t){
 // Гости из браузера без Telegram — это проверки, в статистику не идут.
 if(!id?.startsWith('tg:'))return;
 if(!seen.has(storage))seen.set(storage,new Map());
 seen.get(storage).set(pid,t);
 const n=online(storage,t),today=kyiv(t),old=JSON.parse(rows("SELECT value FROM settings WHERE key='peak'")[0]?.value||'{}');
 // Растущий онлайн не должен писать в базу на каждого вошедшего.
 if(old.day!==today||n>old.n&&(n<20||n>=old.n*1.05))exec("INSERT OR REPLACE INTO settings VALUES('peak',?)",JSON.stringify({day:today,n,ever:Math.max(n,old.ever||0)}));
 if(Number.isInteger(tut)){
  const old=rows('SELECT step,skip FROM tutor WHERE pid=?',pid)[0];
  if(!old||tut>old.step||skip&&!old.skip){
   exec('INSERT OR REPLACE INTO tutor VALUES(?,?,?)',pid,Math.max(tut,old?.step||0),skip||old?.skip?1:0);
   // С этого дня считаем: кто пришёл раньше, в «где уходят» не попадает.
   exec("INSERT OR IGNORE INTO settings VALUES('tutorFrom',?)",String(t));
  }
 }
 if(!Number.isInteger(hq))return;
 const top=rows('SELECT max(l) AS l FROM levels WHERE pid=?',pid)[0].l;
 // Первый увиденный уровень — точка отсчёта без времени: когда его взяли, неизвестно.
 if(top==null||hq>top)exec('INSERT OR IGNORE INTO levels VALUES(?,?,?)',pid,hq,top==null?null:t);
}
export function stats(storage,rows,exec,d,t){
 const n=(q,...a)=>rows(q,...a)[0].n||0;
 if(d.act==='sale'){exec('INSERT OR IGNORE INTO sales VALUES(?,?,?,?,?,NULL)',d.charge,d.account,d.stars,d.amount||0,t);return {}}
 if(d.act==='refund'){exec('UPDATE sales SET refunded=? WHERE charge=?',t,d.charge);return {}}
 if(d.act==='room'){exec('INSERT INTO rooms VALUES(?,?,?,?) ON CONFLICT(chat) DO UPDATE SET title=excluded.title,name=excluded.name',String(d.chat),(d.title||'').slice(0,80),d.name||null,t);return {}}
 if(d.act==='noroom'){for(const table of ['rooms','boxes'])exec('DELETE FROM '+table+' WHERE chat=?',String(d.chat));return {}}
 if(d.act==='moveroom'){exec('UPDATE OR REPLACE rooms SET chat=? WHERE chat=?',String(d.chat),String(d.from));return {}}
 if(d.act==='players'){
  const peak=JSON.parse(rows("SELECT value FROM settings WHERE key='peak'")[0]?.value||'{}');
  return {guests:n('SELECT count(*) AS n FROM users WHERE name IS NOT NULL AND account NOT LIKE \'tg:%\''),total:n('SELECT count(*) AS n FROM users WHERE name IS NOT NULL AND account LIKE \'tg:%\''),online:online(storage,t),peak:Math.max(online(storage,t),peak.day===kyiv(t)?peak.n:0),ever:Math.max(online(storage,t),peak.ever||0),
   fresh:n('SELECT count(*) AS n FROM visits WHERE pid IN (SELECT pid FROM users WHERE account LIKE \'tg:%\') AND first>?',t-day),fresh7:n('SELECT count(*) AS n FROM visits WHERE pid IN (SELECT pid FROM users WHERE account LIKE \'tg:%\') AND first>?',t-7*day),
   day:n('SELECT count(*) AS n FROM visits WHERE pid IN (SELECT pid FROM users WHERE account LIKE \'tg:%\') AND at>?',t-day),week:n('SELECT count(*) AS n FROM visits WHERE pid IN (SELECT pid FROM users WHERE account LIKE \'tg:%\') AND at>?',t-7*day),
   cohort:n('SELECT count(*) AS n FROM visits WHERE pid IN (SELECT pid FROM users WHERE account LIKE \'tg:%\') AND first BETWEEN ? AND ?',t-3*day,t-day),back:n('SELECT count(*) AS n FROM visits WHERE pid IN (SELECT pid FROM users WHERE account LIKE \'tg:%\') AND first BETWEEN ? AND ? AND at>first+?',t-3*day,t-day,.75*day),
   cohort7:n('SELECT count(*) AS n FROM visits WHERE pid IN (SELECT pid FROM users WHERE account LIKE \'tg:%\') AND first<?',t-7*day),back7:n('SELECT count(*) AS n FROM visits WHERE pid IN (SELECT pid FROM users WHERE account LIKE \'tg:%\') AND first<? AND at>first+?',t-7*day,6.75*day),
   lost:n('SELECT count(*) AS n FROM visits WHERE pid IN (SELECT pid FROM users WHERE account LIKE \'tg:%\') AND at<?',t-7*day),
   alliances:n('SELECT count(*) AS n FROM alliances'),allied:n('SELECT count(*) AS n FROM users WHERE clan IS NOT NULL AND account LIKE \'tg:%\''),
   invites:invites(rows,exec,t).sum(),
   langs:rows('SELECT lang,count(*) AS n FROM langs GROUP BY lang ORDER BY n DESC')};
 }
 if(d.act==='sales'){
  const since=x=>rows('SELECT count(*) AS n,coalesce(sum(stars),0) AS stars FROM sales WHERE refunded IS NULL AND at>?',x)[0];
  return {day:since(t-day),week:since(t-7*day),month:since(t-30*day),all:since(0),buyers:n('SELECT count(DISTINCT account) AS n FROM sales WHERE refunded IS NULL'),
   repeat:n('SELECT count(*) AS n FROM (SELECT account FROM sales WHERE refunded IS NULL GROUP BY account HAVING count(*)>1)'),
   refunds:rows('SELECT count(*) AS n,coalesce(sum(stars),0) AS stars FROM sales WHERE refunded IS NOT NULL')[0],total:n('SELECT count(*) AS n FROM users WHERE name IS NOT NULL AND account LIKE \'tg:%\''),
   packs:rows('SELECT stars,count(*) AS n FROM sales WHERE refunded IS NULL GROUP BY stars ORDER BY n DESC,stars DESC LIMIT 7'),
   last:rows('SELECT s.stars,s.at,s.refunded,u.name FROM sales s LEFT JOIN users u ON u.account=s.account ORDER BY s.at DESC LIMIT 5')};
 }
 if(d.act==='tutor'){
  const from=Number(rows("SELECT value FROM settings WHERE key='tutorFrom'")[0]?.value)||t;
  const list=rows('SELECT u.step,u.skip,v.at>? AS now FROM tutor u JOIN visits v ON v.pid=u.pid WHERE v.first>=? AND u.pid IN (SELECT pid FROM users WHERE account LIKE \'tg:%\')',t-day,from);
  return {from,total:list.length,skipped:list.filter(x=>x.skip).length,recent:list.filter(x=>x.now&&x.step<6).length,steps:[0,1,2,3,4,5,6].map(s=>list.filter(x=>x.step===s).length)};
 }
 if(d.act==='growth')return {
  now:rows('SELECT l,count(*) AS n FROM (SELECT max(l) AS l FROM levels WHERE pid IN (SELECT pid FROM users WHERE account LIKE \'tg:%\') GROUP BY pid) GROUP BY l ORDER BY l'),
  // Время считаем только там, где видели и старт игрока, и сам переход.
  speed:rows('SELECT l.l,count(*) AS n,avg(l.at-v.first) AS ms FROM levels l JOIN visits v ON v.pid=l.pid WHERE l.at IS NOT NULL AND l.pid IN (SELECT pid FROM users WHERE account LIKE \'tg:%\') AND EXISTS(SELECT 1 FROM levels b WHERE b.pid=l.pid AND b.l=1) GROUP BY l.l ORDER BY l.l')};
 if(d.act==='rooms'){
  const bugs=rows("SELECT value FROM settings WHERE key='bugs'")[0]?.value;
  // Группы, подключённые до появления этой вкладки, берём из ящиков и багов.
  const all=rows('SELECT chat,title,name FROM rooms UNION ALL SELECT chat,NULL,NULL FROM boxes WHERE chat NOT IN (SELECT chat FROM rooms) ORDER BY 1');
  if(bugs&&!all.some(r=>r.chat===bugs))all.push({chat:bugs});
  const page=Math.min(Math.max(0,d.page|0),Math.max(0,Math.ceil(all.length/8)-1));
  return {total:all.length,page,list:all.slice(page*8,page*8+8).map(r=>({...r,gifts:!!rows('SELECT chat FROM boxes WHERE chat=?',r.chat)[0],bugs:r.chat===bugs})),boxes:n('SELECT count(*) AS n FROM boxes'),taken:n("SELECT count(*) AS n FROM boxers WHERE at>? AND account NOT LIKE 'own:%'",t-day)};
 }
 return {};
}
const num=x=>Math.round(x).toLocaleString('ru-RU'),part=(a,b)=>b?Math.round(a/b*100)+'%':'—';
export const span=ms=>ms<hour?Math.max(1,Math.round(ms/60000))+' мин':ms<2*day?(ms/hour).toFixed(1).replace('.',',').replace(',0','')+' ч':(ms/day).toFixed(1).replace('.',',').replace(',0','')+' дн';
const clock=t=>new Date(t).toLocaleString('ru-RU',{timeZone:'Europe/Kyiv',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
const tabs=[['players','👥 Игроки'],['sales','⭐ Покупки'],['growth','📈 Прокачка'],['rooms','💬 Группы'],['wheel','🎡 Рулетка'],['winter','❄️ Зима'],['tutor','🎓 Обучение']];
const heroNames={cmdtank:'Танк «Цербер»',cmdghost:'«Фурия»',cmdnuke:'Бомбардировщик «Армагеддон»',cmdstealth:'Разведчик «Тень»'};
const stages=['Зашли и ничего не построили','Начали строить насос, награду не взяли','Взяли награду за насос, дальше бойцы','Наняли бойцов, дальше штаб 2','Подняли штаб, дальше кухня','Улучшили кухню, дальше склад','Прошли всё обучение'];
const text={
 tutor:r=>'🎓 Где уходят в обучении\n\nСчитаю новых игроков с '+clock(r.from)+': '+num(r.total)+(r.total?'\n\nДокуда дошли:\n'+stages.map((name,i)=>name+' — '+r.steps[i]+' ('+part(r.steps[i],r.total)+')').join('\n')+'\n\nВыключили подсказки: '+num(r.skipped)+'\nЗаходили за сутки и ещё проходят: '+num(r.recent):'\n\nПока никто новый не зашёл.'),
 winter:r=>'❄️ Зима\n\n'+(r.snow?'🟢 Включена для всех игроков':'🔴 Для игроков выключена')+'\n\nЛёд, снег, сугробы, ели и снеговики на базе и на общей карте, снегопад, снег на рамках. Меняется только вид, на бои и ресурсы зима не влияет.\n\nТы видишь зиму в игре всегда. Остальные увидят перемену, когда зайдут в игру заново.',
 wheel:r=>'🎡 Рулетка\n\n'+(r.on?'🟢 Включена':'🔴 Выключена, игроки её не видят')+(r.on&&r.since?' с '+clock(r.since):'')+'\nПродажа прокрутов: '+(r.sale?'🟢 включена: '+Object.entries(C.wheel.packs).map(([n,p])=>n+' за '+p).join(', ')+' жетонов':'🔴 выключена, только бесплатные на 7-й день входа')+
  '\n🍀 Час удачи: '+(r.lucky>Date.now()?'🟢 идёт до '+clock(r.lucky)+', ночной спецназ '+C.wheel.lucky.chance+'% для всех':'выключен')+
  '\n\nПрокрутов сделали: '+num(r.spins||0)+'\nКуплено прокрутов: '+num((r.sold||0)*10+(r.bought||0))+'\nГлавный приз выпал: '+num(r.prizes||0)+' (по 5 командиров на выбор)\nКого выбирают:'+(Object.keys(r.won||{}).length?'':' пока никого')+
  Object.entries(r.won||{}).map(([id,n])=>'\n    '+(heroNames[id]||id)+' — '+n).join('')+'\n\nРулетка открыта всем со штаба '+C.wheel.hq+'. При первом открытии каждый один раз получает прокрутов: '+C.wheel.gift+'. Перемену увидят в течение пяти минут. Ты видишь рулетку в игре всегда.',
 players:r=>'👥 Игроки\n\n🟢 Сейчас в игре: '+num(r.online)+'\nРекорд за сегодня: '+num(r.peak)+' · за всё время: '+num(r.ever)+
  '\n\nВсего игроков: '+num(r.total)+'\nНовых за сутки: '+num(r.fresh)+' · за неделю: '+num(r.fresh7)+'\nЗаходили за сутки: '+num(r.day)+' · за неделю: '+num(r.week)+
  '\n\nВернулись на другой день: '+part(r.back,r.cohort)+' ('+r.back+' из '+r.cohort+')\nИграют неделю и дольше: '+part(r.back7,r.cohort7)+' ('+r.back7+' из '+r.cohort7+')\nНе заходят больше недели: '+num(r.lost)+
  '\n\nАльянсов: '+num(r.alliances)+' · в них игроков: '+num(r.allied)+
  '\n\n🤝 По ссылкам друзей пришли: '+num(r.invites.total)+' · доросли до штаба '+C.invite.hq+': '+num(r.invites.done)+r.invites.top.map(x=>'\n    '+x.name+' — '+x.total+' (засчитано '+x.done+')').join('')+(r.guests?'\n\nГостевых баз из браузера, без Telegram: '+num(r.guests)+' (в счёт не входят)':'')+(r.langs.length?'\nЯзык в боте: '+r.langs.map(x=>x.lang+' '+x.n).join(' · '):''),
 sales:r=>'⭐ Покупки\n\nЗа сутки: '+num(r.day.stars)+' ⭐ · '+r.day.n+' шт.\nЗа неделю: '+num(r.week.stars)+' ⭐ · '+r.week.n+' шт.\nЗа 30 дней: '+num(r.month.stars)+' ⭐ · '+r.month.n+' шт.\nЗа всё время: '+num(r.all.stars)+' ⭐ · '+r.all.n+' шт.'+
  '\n\nПокупателей: '+num(r.buyers)+' ('+(r.total?(r.buyers/r.total*100).toFixed(1).replace('.',','):'0')+'% игроков)\nКупили больше одного раза: '+num(r.repeat)+'\nСредняя покупка: '+(r.all.n?num(r.all.stars/r.all.n)+' ⭐':'—')+'\nВозвраты: '+r.refunds.n+' на '+num(r.refunds.stars)+' ⭐'+
  (r.packs.length?'\n\nКакие пачки берут:\n'+r.packs.map(p=>p.stars+' ⭐ — '+p.n+' шт.').join('\n'):'')+
  (r.last.length?'\n\nПоследние:\n'+r.last.map(s=>clock(s.at)+' · '+(s.name||'удалён')+' · '+s.stars+' ⭐'+(s.refunded?' · возврат':'')).join('\n'):'\n\nПокупок пока нет.'),
 growth:r=>{
  const all=r.now.reduce((a,x)=>a+x.n,0),mean=all?r.now.reduce((a,x)=>a+x.n*x.l,0)/all:0;
  return '📈 Прокачка\n\nСредний уровень штаба: '+(all?mean.toFixed(1).replace('.',','):'—')+
   (all?'\n\nСколько игроков на каком уровне:\n'+r.now.map(x=>'Штаб '+x.l+' — '+x.n+' ('+part(x.n,all)+')').join('\n'):'')+
   '\n\nВ среднем от первого входа до уровня:\n'+(r.speed.length?r.speed.map(x=>'Штаб '+x.l+' — '+span(x.ms)+' (игроков: '+x.n+')').join('\n'):'Пока нет данных: считаю с сегодняшнего дня, по новым игрокам.');
 },
 rooms:r=>'💬 Группы\n\nБот стоит в группах: '+num(r.total)+'\nС подарками: '+num(r.boxes)+'\nПодарков забрали за сутки: '+num(r.taken)+
  (r.list.length?'\n\n'+r.list.map((g,i)=>(r.page*8+i+1)+'. '+(g.title||'Без названия')+(g.name?' · @'+g.name:'')+'\n    '+(g.members==null?'участников: неизвестно':'участников: '+num(g.members))+(g.gifts?' · 🎁 подарки':'')+(g.bugs?' · 🐞 баги':'')).join('\n'):'\n\nПока ни одной. Группа появится здесь, когда бота в неё добавят.')
};
const gone=/kicked|not a member|chat not found|deactivated|forbidden/i;
export async function panel(env,world,tab='players',page=0){
 const flip=({wheelon:{on:true},wheeloff:{on:false},luckyon:{lucky:true},luckyoff:{lucky:false},saleon:{sale:true},saleoff:{sale:false},snowon:{snow:true},snowoff:{snow:false}})[tab];
 if(flip)tab='snow' in flip?'winter':'wheel';
 if(!text[tab])tab='players';
 let r=['wheel','winter'].includes(tab)?await world({op:'wheel',act:flip?'set':'read',...flip}):await world({op:'stats',act:tab,page});
 if(tab==='rooms'){
  // Название и число людей спрашиваем у Telegram прямо сейчас.
  const live=await Promise.all(r.list.map(async g=>{
   try{
    const [info,members]=await Promise.all([telegram(env,'getChat',{chat_id:g.chat}),telegram(env,'getChatMemberCount',{chat_id:g.chat})]);
    await world({op:'stats',act:'room',chat:g.chat,title:info.title,name:info.username});
    return {...g,title:info.title,name:info.username,members};
   }catch(e){if(gone.test(e.message)){await world({op:'stats',act:'noroom',chat:g.chat});return null}return g}
  }));
  const list=live.filter(Boolean);r={...r,list,total:r.total-(live.length-list.length)};
 }
 const keys=[tabs.slice(0,2),tabs.slice(2,4),tabs.slice(4)].map(row=>row.map(([id,label])=>({text:label,callback_data:'st:'+id+':0',...(id===tab?{style:'success'}:{style:'primary'})})));
 if(tab==='rooms'&&r.total>8)keys.push([...(r.page?[{text:'◀️ Назад',callback_data:'st:rooms:'+(r.page-1)}]:[]),...(r.total>(r.page+1)*8?[{text:'Дальше ▶️',callback_data:'st:rooms:'+(r.page+1)}]:[])]);
 if(tab==='winter')keys.unshift([r.snow?{text:'☀️ Выключить зиму для всех',callback_data:'st:snowoff:0',style:'danger'}:{text:'❄️ Включить зиму для всех',callback_data:'st:snowon:0',style:'success'}]);
 if(tab==='wheel')keys.unshift([{text:'🎁 Выдать или забрать прокруты',callback_data:'sp:ask',style:'primary'}],...(r.on?[[r.lucky>Date.now()?{text:'⛔ Остановить час удачи',callback_data:'st:luckyoff:0',style:'danger'}:{text:'🍀 Час удачи: спецназ '+C.wheel.lucky.chance+'% на 1 час',callback_data:'st:luckyon:0',style:'success'}]]:[]),[{text:r.on?'⛔ Выключить рулетку':'✅ Включить рулетку',callback_data:'st:'+(r.on?'wheeloff':'wheelon')+':0',style:r.on?'danger':'success'}],[{text:r.sale?'⛔ Выключить продажу':'💰 Включить продажу',callback_data:'st:'+(r.sale?'saleoff':'saleon')+':0',style:r.sale?'danger':'success'}]);
 keys.push([{text:'🔄 Обновить',callback_data:'st:'+tab+':'+page}]);
 return {text:(text[tab](r)+'\n\nОбновлено: '+clock(Date.now())).slice(0,4000),reply_markup:{inline_keyboard:keys}};
}
