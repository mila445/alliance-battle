// Telegram is optional. Never send real invoices from the showcase slot.
import {CONFIG as C,unitName} from '../domain/engine.mjs';
import {translate} from '../js/i18n.js';
import {answerWho,pressSpins} from './spins.mjs';
import {panel} from './stats.mjs';
import {draft,warn,send as sendLimit} from './limited.mjs';
import {takeBox,enough,creator,ownerBonus,RULES} from './boxes.mjs';
import {refOf} from './invites.mjs';
import {guard,setGate,admit,pitch,chatOf} from './gate.mjs';
import {keyboard,pressed,chooser,game,giftWords,commandList,BOT,words,lang,commands,adminCommands,GAME,SITE} from './bot-texts.mjs';
// До запуска пробную покупку самой маленькой пачки может сделать только владелец.
const owner=(env,id)=>!!env.ADMIN_TELEGRAM_ID&&id==='tg:'+env.ADMIN_TELEGRAM_ID;
export function prices(env,id){
 if(C.SHOWCASE&&!owner(env,id)||!env.BOT_TOKEN||!env.WEBHOOK_SECRET||!env.ADMIN_TELEGRAM_ID)return null;
 let a;
 try{a=JSON.parse(env.XTR_PRICES)}catch{return null}
 return Array.isArray(a)&&a.length===C.packs.length&&a.every(n=>Number.isSafeInteger(n)&&n>0)?C.SHOWCASE?a.map((n,i)=>i?0:n):a:null;
}
export async function telegram(env,method,params){
 const res=await fetch('https://api.telegram.org/bot'+env.BOT_TOKEN+'/'+method,{
  method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(params),
  signal:AbortSignal.timeout(5000)
 });
 const data=await res.json();
 if(!res.ok||!data.ok)throw Error('telegram '+(data.description||''));
 return data.result;
}
export async function invoice(s,id,index,env,now){
 const list=prices(env,id);
 if(!list||s.demo&&!C.SHOWCASE||!/^tg:[0-9]+$/.test(id)||!Number.isInteger(index)||!list[index])return null;
 for(const [k,o] of Object.entries(s.orders))if(!o.approved&&o.until<now)delete s.orders[k];
 // Keep approved payments redeemable even if Telegram retries delivery hours later.
 if(Object.values(s.orders).filter(o=>o.until>now).length>=10)return null;
 const stars=list[index],payload=crypto.randomUUID(),qty=Math.round(C.packs[index]*(100+C.bonus[index])/100);
 const top=index===C.packs.length-1,label=translate('Жетоны',s.language);
 const link=await telegram(env,'createInvoiceLink',{title:label+' × '+qty,
  description:label+' × '+qty+(top&&!s.doubled?' ×2':''),payload,
  provider_token:'',currency:'XTR',prices:[{label,amount:stars}]});
 if(typeof link!=='string'||!link.startsWith('https://t.me/'))return null;
 s.orders[payload]={stars,qty,until:now+900000,id,...(top?{top}:{}),...(s.demo?{trial:true}:{})};
 return link;
}
export function payment(s,id,p,check,now){
 const key=p.invoice_payload,charge=p.telegram_payment_charge_id;
 if(!s||p.currency!=='XTR'||typeof key!=='string')return false;
 if(!check&&charge&&Object.hasOwn(s.receipts,charge))return s.receipts[charge].key===key;
 if(!Object.hasOwn(s.orders,key))return false;
 const o=s.orders[key];
 if(s.demo&&!o.trial||o.id!==id||p.total_amount!==o.stars)return false;
 if(check){
  if(now>=o.until||!p.id||o.approved&&o.approved!==p.id)return false;
  o.approved=p.id;return true;
 }
 if(!o.approved||!charge||typeof charge!=='string'||charge==='__proto__')return false;
 // Удваивается только самая большая пачка и только один раз на игрока.
 const amount=o.qty*(o.top&&!s.doubled?2:1);
 // На тестовой базе жетоны доливаются до 5000. Доливаем до зачисления, иначе покупку не будет видно.
 if(s.demo)s.tokens=Math.max(s.tokens,C.demoTokens);
 const before=s.tokens;
 s.tokens+=amount;s.paid=true;if(o.top)s.doubled=true;
 s.receipts[charge]={key,amount,t:now,stars:o.stars,before};delete s.orders[key];
 return true;
}
// Возврат звёзд: сначала Telegram, потом списание. Повтор уже возвращённой оплаты ничего не списывает дважды.
export async function refund(s,id,charge,env,now){
 const r=s&&typeof charge==='string'&&Object.hasOwn(s.receipts,charge)?s.receipts[charge]:null;
 if(!r)return {error:'Оплата не найдена'};
 if(r.refunded)return {error:'Уже возвращено'};
 try{await telegram(env,'refundStarPayment',{user_id:Number(id.slice(3)),telegram_payment_charge_id:charge})}
 catch(e){if(!/ALREADY_REFUNDED/.test(e.message))return {error:'Telegram не принял возврат'}}
 const taken=Math.min(s.tokens,r.amount);
 s.tokens-=taken;r.refunded=now;
 return {ok:true,stars:r.stars,taken,amount:r.amount};
}
// Поменялись команды или тексты — увеличить, тогда бот обновит меню, не дожидаясь суток.
const HOOK=10;
// Адрес для сообщений бота регистрирует сам сервер, когда в игру заходит владелец. Не чаще раза в сутки.
export async function hook(env,db,origin,now){
 if(!env.BOT_TOKEN||!env.WEBHOOK_SECRET||!/^https:/.test(origin||'')||(await db.get('hookAt')||0)>now-86400000&&await db.get('hookV')===HOOK)return;
 try{
  await telegram(env,'setWebhook',{url:origin+'/telegram',secret_token:env.WEBHOOK_SECRET,allowed_updates:['message','callback_query','pre_checkout_query','my_chat_member']});
  // Меню команд, описание и кнопка «Играть» рядом с полем ввода. Язык по умолчанию — английский, для ru и uk свои.
  for(const l of ['en','ru','uk']){
   const code=l==='en'?{}:{language_code:l};
   await telegram(env,'setMyCommands',{commands:commands(l),...code});
   await telegram(env,'setMyDescription',{description:words[l].about,...code});
   await telegram(env,'setMyShortDescription',{short_description:words[l].short,...code});
  }
  await telegram(env,'setChatMenuButton',{menu_button:{type:'web_app',text:'Alliance Battle',web_app:{url:GAME}}});
  if(env.ADMIN_TELEGRAM_ID)await telegram(env,'setMyCommands',{commands:[...adminCommands,...commands('ru')],scope:{type:'chat',chat_id:Number(env.ADMIN_TELEGRAM_ID)}});
  await db.put('hookAt',now);await db.put('hookV',HOOK);
 }catch(e){console.log('setWebhook',e.message)}
}
// Подсказка по каждой команде: что делает, как писать и живой пример. Команда без слов после неё показывает свою.
const hints={
 player:'/player ник — кто это, когда заходил, сколько жетонов, что купил\nПример: /player Вася',
 troops:'/troops ник — где войска, последние бои, запасы и траты\nПример: /troops Вася',
 gift:'/gift ник что сколько подпись — подарок игроку\nПример: /gift Вася жетоны 50\nС подписью: /gift Вася стрелки 30 Извини за неудобства\nПодпись можно и с новой строки. Её игрок увидит в игре и в личке от бота. Без подписи подарок придёт молча.\n\nЧто можно выдать:\n• жетоны, сталь, еда, топливо, энергия, прокруты\n• бойцы: стрелки, щитовики, медики, пулемётчики, снайперы, миномётчики, спецназ\n• техника по имени: Т-32, БП-4, Стриж, Д-2\n• ускорение на час: any:3600, щит на час: shield:3600',
 ban:'/ban ник — закрыть вход в игру\nПример: /ban Вася',
 unban:'/unban ник — вернуть вход\nПример: /unban Вася',
 move:'♻️ Восстановление аккаунта\n/move старый | новый — перенести базу игрока на его новый Telegram\nПример: /move @staryi | @novyi\n\n1. Игрок один раз открывает игру с нового аккаунта.\n2. Ты пишешь команду. Старый ник можно взять из игры, хватит и его кусочка.\n3. Бот покажет оба аккаунта. Проверь их и нажми кнопку, до неё ничего не меняется.\n\nСначала убедись, что это хозяин: спроси, что он покупал и в каком был альянсе. Сверить: /player ник',
 rename:'/rename ник | новый ник — сменить имя игроку\nПример: /rename Вася | Василий',
 renameclan:'/renameclan название | новое — сменить имя альянсу\nПример: /renameclan Волки | Степные волки'};
const helpText='Команды владельца.\nВместо ника подойдут @ник, номер Telegram или кусочек имени.\n\n👤 ИГРОКИ\n\n'+hints.player+'\n\n'+hints.move+'\n\n'+hints.troops+'\n\n/gift ник что сколько подпись — подарок игроку\nПример: /gift Вася жетоны 50 Извини за неудобства\nЧто можно выдать: нажми /gift\n\n'+hints.ban+'\n\n'+hints.unban+'\n\n'+hints.rename+'\n\n'+hints.renameclan+'\n\n📢 ВСЕМ СРАЗУ\n\n/news текст — рассылка всем игрокам. С картинкой: прикрепи её и впиши команду в подпись\nПример: /news Сегодня вышло обновление\n\n/winter — включить или выключить зиму для всех\n\n/wheel — рулетка: включить, выключить, итоги\n\n📊 ОСТАЛЬНОЕ\n\n/stats — сколько игроков, покупок, групп\n\n/refund номер чек — вернуть звёзды. Готовая команда приходит с каждой покупкой, просто скопируй\n\n/bugs — выбрать группу, куда падают баги\n\n/gate — пишется в группе: писать там смогут только игроки. Выключить: /gateoff';
// Что выдать: по-русски, как владелец говорит, или ключом игры.
const plain=t=>t.toLowerCase().replace(/ё/g,'е').replace(/[«»"\s-]/g,'');
const spoken=[['tokens',/^жетон(ы|ов|а)?$/],['steel',/^стал[ьи]$/],['food',/^ед[аыу]$/],['fuel',/^топлив[оа]$/],['energy',/^энерги[яию]$/],['spin',/^(прокрут(ы|ов|а|ки|ок)?|spins)$/],
 ['rifle',/^стрел(ок|ки|ков|ка)$/],['shield',/^щитовик(и|ов|а)?$/],['10446',/^(полев(ой|ые|ых))?медик(и|ов|а)?$/],['mg',/^пулеметчик(и|ов|а)?$/],['sniper',/^снайпер(ы|ов|а)?$/],['mortar',/^минометчик(и|ов|а)?$/],['night',/^(ночн(ой|ые|ых|ого))?спецназ(а|овец|овцы|овцев)?$/]];
const things=Object.values(C.sources).flat();
function thing(text){
 const p=plain(text),said=spoken.find(([,r])=>r.test(p));if(said)return {key:said[0],unit:things.some(u=>u.id===said[0])};
 const [kind,sec]=text.split(':');
 if(sec?C.types.includes(kind)&&C.durations.includes(+sec)||kind==='shield'&&C.shield.durations.includes(+sec):['tokens','steel','food','fuel','energy','spin'].includes(text))return {key:text};
 const u=things.find(u=>plain(u.name)===p||p.length>3&&plain(/«(.+)»/.exec(u.name)?.[1]||'')===p||u.id===text&&!/^\d+$/.test(text));return u&&{key:u.id,unit:true};
}
// «ник что сколько подпись»: в нике бывают пробелы и числа, поэтому ищем первое место, где названа настоящая вещь и число.
export function giftParts(rest){
 const w=[...rest.matchAll(/\S+/g)];
 for(let i=1;i<w.length-1;i++)for(let k=Math.min(3,w.length-1-i);k>0;k--){
  const n=w[i+k][0];if(!/^\d{1,7}$/.test(n)||+n<1)continue;
  const what=thing(w.slice(i,i+k).map(x=>x[0]).join(' '));if(!what)continue;
  return {who:rest.slice(0,w[i].index).trim(),...what,n:+n,note:rest.slice(w[i+k].index+n.length).replace(/\s+/g,' ').trim().slice(0,200)};
 }
 return null;
}
const thingName=(g)=>g.unit?unitName(g.key):({tokens:'жетоны',steel:'сталь',food:'еда',fuel:'топливо',energy:'энергия',spin:'прокруты'})[g.key]||g.key;
const giftNote={ru:'🎁 Подарок от командования',uk:'🎁 Подарунок від командування',en:'🎁 A gift from command'};
// Перенос базы. Каждый шаг повторяем при сбое связи: сервер помнит, что уже сделано.
async function transfer(from,to,call,world){
 const step=async f=>{for(let i=0;;i++)try{const r=await f();if(r?.ok||i>2)return r;throw Error(r?.error||'again')}catch(e){if(i>2)return {error:e.message};await new Promise(r=>setTimeout(r,400*(i+1)))}};
 const old=await step(()=>call(from,'release',{to}));if(!old?.ok)return false;
 if(!(await step(()=>call(to,'adopt',{id:to,state:old.state})))?.ok)return false;
 return !!(await step(()=>world({op:'transfer',from,to,pid:old.state.pid})))?.ok;
}
async function move(env,rest,send,call,world,confirmed){
 const [a,b]=rest.split('|').map(x=>x.trim());
 if(!a||!b)return send(hints.move);
 const tg=x=>/^tg:\d{1,16}$/.test(x),boss='tg:'+env.ADMIN_TELEGRAM_ID;
 if(confirmed&&tg(a)&&tg(b)){
  if(!await transfer(a,b,call,world))return send('Перенос не закончен: не ответил сервер. База цела. Нажми ещё раз.','/move '+a+' | '+b);
  const l=(await world({op:'lang',account:b})).lang||'ru';
  const told=await telegram(env,'sendMessage',{chat_id:Number(b.slice(3)),text:({ru:'✅ Твоя база перенесена на этот аккаунт. Закрой игру и открой заново.',uk:'✅ Твою базу перенесено на цей акаунт. Закрий гру й відкрий знову.',en:'✅ Your base is now on this account. Close the game and open it again.'})[l]}).then(()=>true,()=>false);
  return send('Готово: база теперь на новом аккаунте.'+(told?' Игроку написал.':' Игроку написать не смог, скажи ему сам: пусть закроет игру и откроет заново.'));
 }
 const seek=async who=>{
  const list=(await world({op:'admin',act:'search',name:who.slice(0,64)})).list||[];
  return list.length===1?(await world({op:'admin',act:'find',name:list[0].account})):{list};
 };
 const from=await seek(a),to=await seek(b),many=(x,label)=>label+': похожих несколько. Повтори команду с номером вместо ника:\n\n'+x.list.map(u=>u.name+' · БМ '+u.might+' · '+u.account.slice(3)).join('\n');
 if(from.list?.length)return send(many(from,'Старый аккаунт'));
 if(!from.user)return send('Старого игрока не нашёл. Попробуй ник, который был в игре, или кусочек ника.');
 if(to.list?.length)return send(many(to,'Новый аккаунт'));
 const fresh=to.user?.account||(/^\d{5,16}$/.test(b)?'tg:'+b:null);
 if(!fresh)return send('Новый аккаунт не нашёл. Пусть игрок откроет игру с нового аккаунта, и повтори команду.');
 const old=from.user;
 if(!tg(old.account)||!tg(fresh)||[old.account,fresh].includes(boss)||old.account===fresh)return send('Так перенести нельзя: нужны два разных аккаунта игроков, не твой.');
 if(to.user&&to.user.might>old.might)return send('Стоп: на новом аккаунте база сильнее (БМ '+to.user.might+') старой (БМ '+old.might+'). Похоже, аккаунты перепутаны местами: сначала старый, потом новый.');
 const day=t=>t?new Date(t).toLocaleString('ru-RU',{timeZone:'Europe/Kyiv'}):'—';
 return send('Перенести базу?\n\nСтарый: '+old.name+' · БМ '+old.might+'\nномер '+old.account.slice(3)+', последний вход '+day(old.at)+(from.banned?'\n⚠️ заблокирован, блокировка перейдёт вместе с базой':'')+
  '\n\nНовый: '+(to.user?to.user.name+' · БМ '+to.user.might+'\n':'ещё не играл\n')+'номер '+fresh.slice(3)+(to.user?'\n⚠️ база на новом аккаунте удалится, на её место встанет старая':'')+
  '\n\nПереедет всё: здания, войска, жетоны, VIP, альянс, друзья. Убедись, что это правда тот же человек.','/move '+old.account+' | '+fresh);
}
// Команды владельца. Выдача, бан и переименование сначала показывают, что будет сделано, и ждут кнопку.
async function command(env,text,send,call,world,confirmed,once,shown=''){
 const [,cmd,rest='']=/^\/(\w+)\s*([\s\S]*)$/.exec(text)||[];
 const day=t=>t?new Date(t).toLocaleString('ru-RU',{timeZone:'Europe/Kyiv'}):'—';
 if(cmd==='admin')return send(helpText);

 if(cmd==='move')return move(env,rest,send,call,world,confirmed);
 if(!['player','troops','gift','ban','unban','rename','renameclan'].includes(cmd))return false;
 if(cmd==='renameclan'){
  const [from,to]=rest.split('|').map(x=>x.trim());
  if(!from||!/^[\p{L}\p{N} _.-]{2,22}$/u.test(to||''))return send(hints.renameclan);
  if(!confirmed)return send('Переименовать альянс «'+from+'» в «'+to+'»?',text);
  const r=await world({op:'admin',act:'renameClan',name:from,target:to});return send(r.ok?'Готово':'Альянс не найден');
 }
 const gift=cmd==='gift'&&giftParts(rest);
 const [who,fresh]=cmd==='rename'?rest.split('|').map(x=>x.trim()):[gift?gift.who:rest.trim()];
 if(!who||cmd==='gift'&&!gift||cmd==='rename'&&!/^[\p{L}\p{N} _.-]{2,22}$/u.test(fresh||''))return send((rest.trim()?'Не понял. Пишется так:\n\n':'')+hints[cmd]);
 let {user,banned}=await world({op:'admin',act:'find',name:who});
 if(!user){
  const {list=[]}=await world({op:'admin',act:'search',name:who.slice(0,64)});
  if(list.length===1)({user,banned}=await world({op:'admin',act:'find',name:list[0].account}));
  else if(list.length)return send('Похожих несколько. Повтори команду с номером:\n\n'+list.map(u=>u.name+' · БМ '+u.might+'\n/'+cmd+' '+u.account.replace(/^tg:/,'')).join('\n\n'));
 }
 if(!user)return send('Игрок не найден. Можно искать по номеру Telegram, @нику или кусочку имени из игры.');
 const card=user.name+' · БМ '+user.might;
 if(cmd==='player'){
  const w=await call(user.account,'wallet',{}).catch(()=>({}));
  return send(card+(w.ok?'\nЖетонов сейчас: '+w.tokens:'')+'\n'+user.account+'\nПервый вход: '+day(user.first)+'\nПоследний вход: '+day(user.at)+(banned?'\nЗаблокирован':'')+(w.bought?.length?'\n\nПокупки:\n'+w.bought.map(r=>day(r.t)+' · '+r.stars+' ⭐ → '+r.amount+' жетонов'+(Number.isFinite(r.before)?' (было '+r.before+')':'')+(r.refunded?' · возвращено':'')).join('\n'):''));
 }
 if(cmd==='troops'){
  const w=await call(user.account,'troops',{}).catch(()=>({}));if(!w.ok)return send('Не получилось прочитать');
  await send(troopCard(card,w));return send(purseCard(card,w));
 }
 if(cmd==='gift'){
  const {key,n,unit}=gift;if(unit&&n>5000)return send('Бойцов и техники за раз можно выдать до 5000');
  const what=thingName(gift)+' × '+n;
  // На кнопку помещается 64 байта, поэтому подпись едет в самом сообщении и читается из него при нажатии.
  if(!confirmed||once?.startsWith('m:'))return send('Выдать «'+card+'»: '+what+'?'+(gift.note?'\n\nПодпись: '+gift.note:'\n\nБез подписи: игрок не получит сообщения.'),'/gift '+user.account+' '+(unit&&/^\d+$/.test(key)?plain(unitName(key)):key==='shield'?'щитовик':key)+' '+n);
  const note=gift.note||/\n\nПодпись: ([\s\S]+)$/.exec(shown)?.[1]?.trim()||'';
  const r=await call(user.account,'gift',{key,n,...(unit?{unit:true}:{}),...(once?{once,...(note?{from:'owner',note}:{quiet:true})}:{})});
  if(!r.ok)return send('Не получилось');
  let told='';
  if(note&&/^tg:\d+$/.test(user.account)&&!r.again)try{
   const l=(await world({op:'lang',account:user.account})).lang||'ru',label=translate(unit?unitName(key):({tokens:'Жетоны',steel:'Сталь',food:'Еда',fuel:'Топливо',energy:'Энергия',spin:'Рулетка'})[key]||(key.startsWith('shield')?'Щит':'Ускорение'),l)+' × '+n;
   await telegram(env,'sendMessage',{chat_id:Number(user.account.slice(3)),text:(giftNote[l]||giftNote.ru)+'\n'+label+'\n\n'+note});told='\nПодпись отправлена игроку.';
  }catch{told='\nВ личку не дошло: игрок закрыл бота. Подпись увидит в игре.'}
  return send('Выдано: '+what+told);
 }
 if(!confirmed)return send(({ban:'Заблокировать',unban:'Разблокировать',rename:'Переименовать'})[cmd]+' «'+card+'»'+(fresh?' в «'+fresh+'»':'')+'?',text);
 if(cmd==='rename'){const r=await call(user.account,'rename',{name:fresh});return send(r.ok?'Готово':'Не получилось')}
 await world({op:'admin',act:cmd,name:user.account});return send('Готово');
}
// Карточка войск: коротко, чтобы владелец мог переслать целиком.
const armyLine=a=>Object.entries(a||{}).filter(([,n])=>n>0).map(([id,n])=>unitName(id)+' '+n).join(', ')||'пусто';
const goodNames={fuel:'топливо',energy:'энергия',food:'еда',steel:'сталь',tokens:'жетоны'},deeds={build:'стройка',queue:'в очередь',unqueue:'снял с очереди',hire:'найм',study:'исследование',buy:'магазин',statue:'статуэтка',boost:'ускорение',heal:'лечение',healAll:'лечение всех',open:'открыл рюкзак',claim:'награда',login:'ежедневный вход',collect:'сбор',reserve:'спрятал в бункер',release:'достал из бункера',spin:'рулетка',spins:'купил прокруты',create:'создал альянс',relocate:'переезд',shield:'щит',turret:'вышка',fence:'забор',invite:'приглашения',xmas:'новогодний подарок',xtree:'подарок с ёлки',helpAll:'помощь союзникам',help:'помощь союзнику'};
const goodsLine=o=>Object.entries(o||{}).filter(([k,n])=>goodNames[k]&&n).map(([k,n])=>goodNames[k]+' '+Math.round(n)).join(', ')||'пусто';
// Вторая карточка: деньги. Сколько есть, что спрятано и на что уходило.
export function purseCard(card,w){
 const at=t=>new Intl.DateTimeFormat('ru-RU',{timeZone:'Europe/Kyiv',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}).format(t);
 const list=(w.purse||[]).map(p=>'• '+at(p.t)+' '+(deeds[p.op]||p.op)+(p.id?' '+(unitName(p.id)||p.id):'')+(p.n>1?' × '+p.n:'')+': '+Object.entries(p.d).map(([k,n])=>goodNames[k]+' '+(n>0?'+':'−')+Math.abs(n)).join(', ')+(p.d.tokens?' (осталось '+p.left+')':''));
 const head=['💰 '+card,'','На складе: '+goodsLine(w.have),'В бункере: '+goodsLine(w.hidden),'В рюкзаке: '+goodsLine(w.bag),'Жетонов с карты за сегодня: '+w.mapTokens,'Потрачено жетонов за всё время: '+w.spent,'',list.length?'Последние траты и получения:':'Журнал трат пока пуст: он ведётся с вечера 26 декабря.'];
 while(list.length&&[...head,...list].join('\n').length>4000)list.shift();
 return [...head,...list].join('\n');
}
export function troopCard(card,w){
 const at=t=>new Intl.DateTimeFormat('ru-RU',{timeZone:'Europe/Kyiv',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}).format(t),kinds={attack:'едет на точку',camp:'стоит на точке',return:'едет домой',raid:'атакует базу',aid:'едет на помощь',guard:'стоит у друга',recon:'разведка'};
 const known=new Set(w.marches.map(m=>m.uid)),lost=(w.world?.trips||[]).filter(t=>!known.has(t.uid)&&t.home>w.now);
 return [card+' · штаб '+w.hq,'','Дома: '+armyLine(w.army),'В бункере: '+armyLine(w.safe),'Раненые: '+armyLine(w.wounded),'','Походы ('+w.marches.length+'):',
  ...w.marches.map(m=>'• '+(kinds[m.kind]||m.kind)+(m.type?' '+m.type:'')+' до '+at(m.end)+(m.end<w.now?' (просрочен)':'')+': '+armyLine(m.army)+(m.loot!=null?' · везёт '+m.loot+(m.why?' ('+m.why+')':''):'')),
  ...(w.pending?['⚠️ есть незаконченное действие']:[]),...(w.world?[]:['⚠️ карта не ответила']),...lost.map(t=>'⚠️ карта помнит отряд, а база нет: '+(t.type||'?')+', '+armyLine(t.army)+', домой '+at(t.home)),...(w.world?.unread?['Непрочитанных итогов боёв: '+w.world.unread]:[]),
  '','Последние события:',...w.reports.map(r=>'• '+at(r.t)+' '+r.title+' · '+r.text+(r.note?' · '+r.note:'')+(r.losses&&Object.keys(r.losses).length?' · потери: '+armyLine(r.losses)+(r.saved?' (спасено '+r.saved+')':''):'')+(r.held?' · на его точку напали':''))].join('\n').slice(0,4000);
}
// Поддержка: игрок отвечает на вопрос бота, владелец — на пересланное сообщение. Бот узнаёт обращение по номеру в тексте.
const asked=new Map(),opened=new Map();
const page=(l,name)=>SITE+name+'.html?lang='+l;
const groupHelp='Куда присылать баги?\n\n1. Нажмите кнопку ниже и выберите свою группу.\n2. Подтвердите добавление бота. Он сам напишет там, что всё готово.\n\nЕсли бот уже в группе, напишите в ней:\n/bugs@AllianceBattleGameBot\n\nПо ссылке на группу бот войти не может, Telegram это запрещает.';
const askGroup=(env,chat)=>telegram(env,'sendMessage',{chat_id:chat,text:groupHelp,reply_markup:{inline_keyboard:[[{text:'Выбрать группу',url:'https://t.me/AllianceBattleGameBot?startgroup=bugs',style:'primary'}]]}});
// Баг уходит в группу владельца. Группы нет или бота оттуда убрали — владельцу лично.
async function report(env,m,l,text,world){
 const {n,chat}=await world({op:'bugs',act:'add',account:'tg:'+m.from.id,lang:l});
 const body='🐞 Баг №'+n+'\nИгрок: '+(m.from.username?'@'+m.from.username:m.from.first_name||'без имени')+'\n\n'+(text||'Без описания')+'\n\nОтветьте на это сообщение, и бот передаст ответ игроку.';
 const photo=m.photo?.at(-1)?.file_id,video=m.video?.file_id;
 const post=(to,note='')=>photo||video?telegram(env,photo?'sendPhoto':'sendVideo',{chat_id:to,...(photo?{photo}:{video}),caption:(body.length>1000?body.slice(0,850)+'…':body)+note}):telegram(env,'sendMessage',{chat_id:to,text:body.slice(0,3900)+note});
 if(chat)try{return await post(chat)}catch(e){console.log('bugs',e.message)}
 return post(env.ADMIN_TELEGRAM_ID,chat?'\n\n⚠️ Не смог написать в группу. Выберите её заново: /bugs':'\n\nГруппа для багов не выбрана: /bugs');
}
const ticketNo=m=>+(/^🐞 Баг №(\d+)/.exec(m?.text||m?.caption||'')?.[1]||0);
async function answerBug(env,n,text,world){
 const t=await world({op:'bugs',act:'get',n});
 if(!t.account)return 'Обращение не найдено: старше полугода или аккаунт удалён';
 try{await telegram(env,'sendMessage',{chat_id:Number(t.account.slice(3)),text:words[t.lang].answer+':\n\n'+text.slice(0,3500)});return 'Ответ отправлен'}
 catch{return 'Не дошло: игрок закрыл бота'}
}
const isAdmin=async(env,chat,user)=>['creator','administrator'].includes((await telegram(env,'getChatMember',{chat_id:chat,user_id:user}).catch(()=>null))?.status);
// Кто написал в группе. Анонимного узнаём, только если анонимный администратор там один; иначе null.
async function author(env,m){
 const chat=m.chat.id,list=await telegram(env,'getChatAdministrators',{chat_id:chat}).catch(()=>[]);
 const of=a=>({id:a.user.id,admin:true,creator:a.status==='creator'});
 if(m.sender_chat){const hidden=m.sender_chat.id===chat?list.filter(a=>a.is_anonymous):[];return hidden.length===1?of(hidden[0]):null}
 const seat=list.find(a=>a.user?.id===m.from.id);return seat?of(seat):{id:m.from.id};
}
// Группа: назначает её только владелец, отвечают игрокам владелец и администраторы.
async function groupTalk(env,m,world){
 const chat=m.chat.id,text=(m.text||'').trim(),owner=String(m.from.id)===env.ADMIN_TELEGRAM_ID,anonymous=m.sender_chat?.id===chat;
 const send=text=>telegram(env,'sendMessage',{chat_id:chat,text,reply_parameters:{message_id:m.message_id,allow_sending_without_reply:true}});
 if(m.migrate_to_chat_id){const to={act:'move',from:chat,chat:m.migrate_to_chat_id};await world({op:'bugs',...to});await world({op:'stats',...to,act:'moveroom'});await world({op:'gate',...to});return world({op:'boxes',...to})}
 const pass=/^\/(?:start(?:@\w+)? (gate)|(gate|gateoff)(?:@\w+)?)$/i.exec(text);
 if(pass){
  // Пропуском распоряжается только владелец игры. Остальным бот не отвечает.
  const me=await author(env,m);
  if(String(me?.id)!==env.ADMIN_TELEGRAM_ID)return me?undefined:send(giftWords.ru.anon);
  const l=(await world({op:'lang',account:'tg:'+me.id})).lang||lang(m.from.language_code);
  // Команда и ответ на неё тоже исчезают через минуту.
  const answer=await send(await setGate(env,m,pass[2]?.toLowerCase()!=='gateoff',l,world));
  return world({op:'sweep',act:'add',chat,list:[m.message_id,answer.message_id]});
 }
 const boxed=/^\/(?:start(?:@\w+)? (gifts)|(gifts|giftsoff)(?:@\w+)?)$/i.exec(text);
 if(boxed){
  // Подарками распоряжается только создатель чата (и владелец игры): администраторы не включают и не выключают.
  const me=await author(env,m),l=(await world({op:'lang',account:'tg:'+(me?.id||m.from.id)})).lang||lang(m.from.language_code),w=giftWords[l];
  if(!me)return send(w.anon);
  const boss=String(me.id)===env.ADMIN_TELEGRAM_ID;
  if(!me.creator&&!boss)return me.admin||boxed[1]?send(w.admin):undefined;
  if(boxed[2]?.toLowerCase()==='giftsoff'){await world({op:'boxes',act:'off',chat});return send(w.off)}
  const big=await enough(env,chat);
  // Владелец игры может проверить ящики в маленькой группе.
  if(!big&&!boss)return send(w.few);
  await world({op:'boxes',act:'on',chat,lang:l,owner:await creator(env,chat),free:!big});return send(w.on+(big?'':'\n\nГруппа меньше '+RULES.members+' человек: включил как проверочную, только для вас как владельца игры.'));
 }
 if(/^\/(start(@\w+)? bugs|bugs(@\w+)?)$/i.test(text)){
  if(owner){await world({op:'bugs',act:'set',chat});return send('Готово! Сообщения о багах будут приходить сюда. Чтобы ответить игроку, ответьте на сообщение бота. Отвечать могут владелец и администраторы группы.')}
  if(anonymous)return send('Вы пишете от имени группы, и я не вижу, кто вы. Выключите анонимность в правах администратора и повторите /bugs');
  return;
 }
 const n=m.reply_to_message?.from?.is_bot&&text&&!text.startsWith('/')?ticketNo(m.reply_to_message):0;
 if(!n||(await world({op:'bugs'})).chat!==String(chat))return;
 if(!owner&&!anonymous&&!await isAdmin(env,chat,m.from.id))return;
 return send(await answerBug(env,n,text,world));
}
// Приветствие после выбора языка: картинка, условия, меню.
async function greet(env,id,l,world){
 const w=words[l],admin=String(id)===env.ADMIN_TELEGRAM_ID,send=(text,extra)=>telegram(env,'sendMessage',{chat_id:id,text,...extra});
 const keys={inline_keyboard:[[{text:'🎮 '+w.play,web_app:{url:game(l)},style:'success'}],[{text:'📄 '+w.terms,url:page(l,'terms')},{text:'🔒 '+w.privacy,url:page(l,'privacy')}]]};
 try{await telegram(env,'sendPhoto',{chat_id:id,photo:SITE+'img/bot-start.jpg',caption:w.hello,reply_markup:keys})}
 catch{await send(w.hello,{reply_markup:keys})}
 await send(w.menuHint,{reply_markup:keyboard(l,admin)});
 if(admin&&!(await world({op:'bugs'})).chat)await askGroup(env,id);
}
async function talk(env,m,call,world,now=Date.now()){
 const id=m.from.id,chosen=(await world({op:'lang',account:'tg:'+id})).lang,l=chosen||lang(m.from.language_code),w=words[l],text=(m.text||m.caption||'').trim(),admin=String(id)===env.ADMIN_TELEGRAM_ID;
 const send=(text,extra)=>telegram(env,'sendMessage',{chat_id:id,text,...extra});
 const cmd=/^\/([a-z]+)(?:@\w+)?(?:\s+(\S+))?/i.exec(text),name=cmd?.[1].toLowerCase()==='start'&&['support','paysupport','terms','privacy','delete','bug'].includes(cmd[2])?cmd[2]:cmd?cmd[1].toLowerCase():pressed.get(text);
 if(name==='wheel'){if(admin){const p=await panel(env,world,'wheel');await send(p.text,{reply_markup:p.reply_markup})}return true}
 if(name==='winter'){if(admin){const p=await panel(env,world,'winter');await send(p.text,{reply_markup:p.reply_markup})}return true}
 if(name==='stats'){if(admin){const p=await panel(env,world);await send(p.text,{reply_markup:p.reply_markup})}return true}
 if(['bugs','admin'].includes(name)){if(!admin)return true;await(name==='bugs'?askGroup(env,id):send(helpText));return true}
 const doc=(label,file)=>({text:label,url:page(l,file)}),play={text:'🎮 '+w.play,web_app:{url:game(l)},style:'success'};
 if(name==='play'){await send(w.tapPlay,{reply_markup:{inline_keyboard:[[play]]}});return true}
 if(name==='gate'&&owner(env,'tg:'+id)){const p=pitch(l);await send(p.text,{reply_markup:p.reply_markup});return true}
 if(name==='start'){
  // Пришёл по ссылке друга. Не записалось — игра всё равно открывается.
  const host=refOf(cmd?.[2]);if(host)await world({op:'invite',act:'mark',account:'tg:'+id,host}).catch(()=>{});
  if(chosen)await greet(env,id,l,world);else await send(chooser.text,{reply_markup:chooser.reply_markup});
  // Пришёл из чата за пропуском: объяснение идёт последним, чтобы было на виду.
  await admit(env,id,chatOf(cmd?.[2]),world).catch(e=>console.log('gate',e.message));
  return true;
 }
 if(name==='help'){await send(w.help,{reply_markup:{inline_keyboard:[[play]]}});return true}
 if(name==='terms'||name==='privacy'){await send(w[name+'Text'],{reply_markup:{inline_keyboard:[[doc(w[name],name)]]}});return true}
 if(name==='support'||name==='paysupport'){if(opened.size>2000)opened.clear();opened.set(id,{at:now,kind:name==='support'?'Вопрос':'Оплата'});await send(name==='support'?w.ask:w.pay+(env.PAY_SUPPORT?'\n\n'+env.PAY_SUPPORT:''),{reply_markup:{force_reply:true}});return true}
 if(name==='commands'){await send(commandList(l)+(admin?'\n\n'+helpText:''));return true}
 if(name==='gifts'){await send(giftWords[l].pitch.replace('{prizes}',RULES.prizes.map(([key])=>giftWords[l].icon[key]+' '+giftWords[l].prize[key]).join('\n')),{reply_markup:{inline_keyboard:[[{text:giftWords[l].add,url:BOT+'?startgroup=gifts',style:'success'}],[{text:giftWords[l].bonus,callback_data:'bonus',style:'primary'}]]}});return true}
 if(name==='language'){await send(chooser.text,{reply_markup:chooser.reply_markup});return true}
 if(name==='bug'){if(opened.size>2000)opened.clear();opened.set(id,{at:now,kind:'Баг'});await send(w.bugAsk,{reply_markup:{force_reply:true}});return true}
 if(name==='delete'){await send(w.erase,{reply_markup:{inline_keyboard:[[{text:'🗑 '+w.eraseYes,callback_data:'erase',style:'danger'}],[{text:'✅ '+w.eraseNo,callback_data:'keep',style:'success'}]]}});return true}
 const back=m.reply_to_message;
 if(cmd)return false;
 if(admin&&!m.reply_to_message&&/^(https?:\/\/)?t\.me\/\S+$/i.test(text)){await askGroup(env,id);return true}
 // Многие пишут просто в чат, без «Ответить»: час после /support это тоже обращение, иначе бот сам задаёт вопрос.
 const media=!!(m.photo||m.video),open=opened.get(id),plain=!back&&(text||media&&open?.kind==='Баг')&&open&&open.at>now-3600000?open.kind:null;
 if(!back&&!plain){if(!(text||m.photo||m.video||m.voice||m.document))return false;await send(w.ask,{reply_markup:{force_reply:true}});return true}
 const bug=plain==='Баг'||!!back?.from?.is_bot&&Object.values(words).some(v=>back.text===v.bugAsk);
 if(!plain&&(!back?.from?.is_bot||!text&&!(bug&&media)))return false;
 if(admin&&ticketNo(back)&&text){await send(await answerBug(env,ticketNo(back),text,world));return true}
 const ticket=/#(\d{1,16})-(ru|uk|en)$/.exec(back?.text||'');
 if(admin&&ticket){
  try{await telegram(env,'sendMessage',{chat_id:Number(ticket[1]),text:words[ticket[2]].answer+':\n\n'+text.slice(0,3500)});await send('Ответ отправлен')}
  catch{await send('Не дошло: игрок закрыл бота')}
  return true;
 }
 const kind=bug?'Баг':plain||(Object.values(words).some(v=>back.text===v.ask||back.text?.startsWith(v.answer+':'))?'Вопрос':Object.values(words).some(v=>back.text?.startsWith(v.pay))?'Оплата':null);
 if(!kind)return false;
 if(!env.ADMIN_TELEGRAM_ID){await send(w.off);return true}
 if((asked.get(id)||0)>now-60000){await send(w.wait);return true}
 if(asked.size>2000)asked.clear();asked.set(id,now);opened.delete(id);
 if(bug){await report(env,m,l,text,world);await send(w.bugSent,{reply_markup:keyboard(l,admin)});return true}
 await telegram(env,'sendMessage',{chat_id:env.ADMIN_TELEGRAM_ID,text:kind+' от игрока '+(m.from.username?'@'+m.from.username:m.from.first_name||'')+'\n\n'+text.slice(0,3000)+'\n\nЧтобы ответить, ответьте на это сообщение.\n#'+id+'-'+l});
 await send(w.sent,{reply_markup:keyboard(l,admin)});return true;
}
export async function webhook(req,env,rpc,publish,call,world=async()=>({}),later=null){
 if(req.method!=='POST'||!env.BOT_TOKEN||!env.WEBHOOK_SECRET||
    req.headers.get('X-Telegram-Bot-Api-Secret-Token')!==env.WEBHOOK_SECRET)return new Response(null,{status:403});
 try{
  const update=await req.json(),m=update.message,q=update.pre_checkout_query,press=update.callback_query;
  const reply=chat=>(text,confirm)=>telegram(env,'sendMessage',{chat_id:chat,text:text+(confirm&&new TextEncoder().encode(confirm).length>=63?'\nДля подтверждения пришлите ту же команду со словом «да» в конце.':''),...(confirm&&new TextEncoder().encode(confirm).length<63?{reply_markup:{inline_keyboard:[[{text:'✅ Да, выполнить',callback_data:'y'+confirm,style:'success'}]]}}:{})});
  const seat=update.my_chat_member;
  if(seat){
   // Пропуск из группы не удаляем: вернут бота — продолжит работать сам.
   if(['group','supergroup'].includes(seat.chat?.type))await world({op:'stats',act:['left','kicked'].includes(seat.new_chat_member?.status)?'noroom':'room',chat:seat.chat.id,title:seat.chat.title,name:seat.chat.username});
   return new Response('ok');
  }
  if(press?.data==='box'&&press.message?.chat&&press.message.chat.type!=='private'){await takeBox(env,press,world,call);return new Response('ok')}
  if(press?.data?.startsWith('st:')){
   await telegram(env,'answerCallbackQuery',{callback_query_id:press.id}).catch(()=>{});
   if(String(press.from?.id)===env.ADMIN_TELEGRAM_ID&&press.message?.chat?.type==='private'){
    const [,tab,page]=press.data.split(':');
    // «Не изменилось» — не ошибка: владелец просто нажал ту же вкладку.
    await telegram(env,'editMessageText',{chat_id:press.from.id,message_id:press.message.message_id,...await panel(env,world,tab,+page||0)}).catch(e=>console.log('stats',e.message));
   }
   return new Response('ok');
  }
  if(['limit','sklad'].includes(press?.data)){
   if(String(press.from?.id)===env.ADMIN_TELEGRAM_ID&&press.message?.chat?.type==='private')await sendLimit(env,press,update.update_id,publish,Date.now());
   return new Response('ok');
  }
  if(press?.data?.startsWith('sp:')){
   if(String(press.from?.id)===env.ADMIN_TELEGRAM_ID&&press.message?.chat?.type==='private')await pressSpins(env,press,world,call);
   return new Response('ok');
  }
  if(press?.data==='bonus'&&press.message?.chat?.type==='private'){
   await ownerBonus(env,press,(await world({op:'lang',account:'tg:'+press.from.id})).lang||lang(press.from.language_code),world,call);return new Response('ok');
  }
  if(press&&/^lang:(uk|ru|en)$/.test(press.data)&&press.message?.chat?.type==='private'){
   const id=press.from.id,l=press.data.slice(5),quiet=(method,data)=>telegram(env,method,{chat_id:id,...data}).catch(()=>{});
   await quiet('answerCallbackQuery',{callback_query_id:press.id});
   await world({op:'lang',account:'tg:'+id,set:l});
   await quiet('deleteMessage',{message_id:press.message.message_id});
   await quiet('setChatMenuButton',{menu_button:{type:'web_app',text:'Alliance Battle',web_app:{url:game(l)}}});
   if(String(id)!==env.ADMIN_TELEGRAM_ID)await quiet('setMyCommands',{commands:commands(l),scope:{type:'chat',chat_id:id}});
   await greet(env,id,l,world);
   return new Response('ok');
  }
  if(press&&['erase','keep'].includes(press.data)&&press.message?.chat?.type==='private'){
   const chat=press.from.id,w=words[(await world({op:'lang',account:'tg:'+chat})).lang||lang(press.from.language_code)];
   await telegram(env,'answerCallbackQuery',{callback_query_id:press.id}).catch(()=>{});
   await telegram(env,'editMessageReplyMarkup',{chat_id:chat,message_id:press.message.message_id}).catch(()=>{});
   let done=true;if(press.data==='erase')try{done=(await call('tg:'+chat,'erase',{id:'tg:'+chat})).ok}catch{done=false}
   await telegram(env,'sendMessage',{chat_id:chat,text:press.data==='keep'?w.kept:done?w.erased:w.failed});
   return new Response('ok');
  }
  if(press){
   if(String(press.from?.id)===env.ADMIN_TELEGRAM_ID&&press.data?.startsWith('y/')&&world){
    await telegram(env,'answerCallbackQuery',{callback_query_id:press.id}).catch(()=>{});
    // Кнопка срабатывает один раз.
    await telegram(env,'editMessageReplyMarkup',{chat_id:press.from.id,message_id:press.message?.message_id}).catch(()=>{});
    await command(env,press.data.slice(1),reply(press.from.id),call,world,true,'y:'+press.message?.message_id,press.message?.text||'');
   }
   return new Response('ok');
  }
  const sender=(q||m)?.from?.id;
  if(!Number.isSafeInteger(sender))return new Response('ok');
  if(q||m?.successful_payment){
   const res=q&&(!prices(env,'tg:'+sender)||C.MAINTENANCE)?{ok:false}:await rpc('tg:'+sender,{check:!!q,p:q||m.successful_payment});
   if(q){
    const ok=res.ok&&!!prices(env,'tg:'+sender)&&!C.MAINTENANCE;
    await telegram(env,'answerPreCheckoutQuery',{pre_checkout_query_id:q.id,ok,...(ok?{}:{error_message:translate('Действие недоступно',q.from.language_code)})});
   }else if(!res.ok)return new Response('payment pending',{status:503});
   else{
    const paid=m.successful_payment;
    // Для статистики. Не записалось — Telegram повторит, а жетоны второй раз не начислятся.
    await world({op:'stats',act:'sale',charge:paid.telegram_payment_charge_id,account:'tg:'+sender,stars:paid.total_amount,amount:res.amount});
    if(env.ADMIN_TELEGRAM_ID)try{await telegram(env,'sendMessage',{chat_id:env.ADMIN_TELEGRAM_ID,text:'Покупка ★'+paid.total_amount+' · игрок '+sender+(Number.isFinite(res.before)?'\nЖетонов было '+res.before+', стало '+(res.before+res.amount):'')+'\nВернуть звёзды:\n/refund '+sender+' '+paid.telegram_payment_charge_id})}catch{/* сообщение владельцу не должно мешать начислению */}
   }
  }else if(['group','supergroup'].includes(m?.chat?.type)){if(world&&!await guard(env,m,world,later).catch(e=>{console.log('gate',e.message);return false}))await groupTalk(env,m,world);
  }else if(m?.chat?.type==='private'){
   if(String(sender)===env.ADMIN_TELEGRAM_ID&&await answerWho(env,m,world,call)){/* выдача прокрутов */}
   else if(await talk(env,m,call,world)){/* ответили */}
   else if(String(sender)===env.ADMIN_TELEGRAM_ID&&m.text?.startsWith('/')&&world)await command(env,m.text.replace(/ да$/,''),reply(sender),call,world,/ да$/.test(m.text),'m:'+m.message_id);
   const back=/^\/refund (\d{1,16}) (\S{1,200})$/.exec(m.text||'');
   if(back&&String(sender)===env.ADMIN_TELEGRAM_ID){
    const r=await rpc('tg:'+back[1],{refund:back[2]});
    if(r.ok||r.error==='Уже возвращено')await world({op:'stats',act:'refund',charge:back[2]});
    await telegram(env,'sendMessage',{chat_id:sender,text:r.ok?'Возвращено ★'+r.stars+'. Списано жетонов: '+r.taken+' из '+r.amount:r.error||'Не получилось'});
   }
   if(m.text?.trim()==='/limit'&&String(sender)===env.ADMIN_TELEGRAM_ID)await draft(env,sender,Date.now());
   if(m.text?.trim()==='/sklad'&&String(sender)===env.ADMIN_TELEGRAM_ID)await warn(env,sender);
   // Новость всем: просто текстом или подписью к картинке.
   const word=m.text||m.caption||'';
   if(/^\/news(\s|$)/.test(word)&&String(sender)===env.ADMIN_TELEGRAM_ID&&Number.isInteger(update.update_id)){
    const text=word.slice(5).trim().slice(0,900),photo=m.photo?.at(-1)?.file_id,say=t=>telegram(env,'sendMessage',{chat_id:sender,text:t}).catch(e=>console.log('news',e.message));
    if(!text)await say('Нужен текст: /news и дальше новость. Картинку прикрепи к тому же сообщению.');
    else if(!m.text&&!photo)await say('Не разослал: пришли картинку как фото, а не файлом.');
    else{await publish({text,...(photo?{photo}:{}),seq:update.update_id});await say('Рассылка пошла'+(photo?' с картинкой':'')+'.')}
   }
  }
  return new Response('ok');
 }catch(e){
  // Игрок закрыл бота или сообщение устарело: повтор ничего не изменит, а очередь бота встанет.
  if(/^telegram .*(Forbidden|Bad Request)/i.test(e.message)){console.log('webhook',e.message);return new Response('ok')}
  return new Response('retry',{status:503});
 }
}
const messages={beat:'Ты разбил отряд',beaten:'Твой отряд разбил',friend:'Вам предложили дружбу',invite:'Твой друг дорос до нужного штаба. Забери награду!',lost:'Оборона прорвана',repelled:'Атака отбита',protected:'Щит защитил базу',build:'Стройка завершена',hire:'Войска наняты',tank:'Резервуары заполнены',warehouse:'Склад заполнен',streak:'До сброса серии осталось 3 часа',study:'Исследование завершено',heal:'Лечение завершено'};
const kyiv=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Kyiv',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
export function remind(s,now){
 if(s.notify&&s.streak&&s.lastDay===s.day-1&&s.warned!==s.day&&kyiv.format(now)>='21:00'){
  s.warned=s.day;s.notices.push({kind:'streak',t:now});
 }
}
function quiet(now){
 const hour=+kyiv.format(now).slice(0,2);
 return hour>=22||hour<8;
}
// Что можно выключить по отдельности.
const group=k=>['incoming','lost','repelled','protected','beat','beaten'].includes(k)?'attack':['tank','warehouse'].includes(k)?'full':['build','study'].includes(k)?'build':['hire','heal'].includes(k)?'army':k;
export async function deliver(s,env,now){
 if(!s.notify||!s.recipient||!env.BOT_TOKEN||env.SEND_NOTICES!=='true')return;
 const muted=s.mute||[],live=s.notices.filter(n=>!muted.includes(group(n.kind))&&(n.kind==='incoming'?n.end>now:now-n.t<12*3600000&&messages[n.kind]));
 const lines=[...new Set(live.map(n=>n.kind==='incoming'?translate('До атаки на базу, мин',s.language)+' · '+Math.ceil((n.end-now)/60000):translate(messages[n.kind],s.language)+(n.who?' '+n.who+(n.place?' · '+translate(({steel:'Металлургический завод',food:'Столовая',energy:'Большой ветрогенератор',fuel:'Большая качалка',tokens:'Хранилище жетонов'})[n.place]||'',s.language):''):'')))];
 const urgent=live.some(n=>['incoming','lost','repelled','protected','beat','beaten'].includes(n.kind));
 if(!lines.length||(!urgent&&quiet(now))||now-(s.lastSent||0)<(urgent?30000:600000))return;
 try{await telegram(env,'sendMessage',{chat_id:s.recipient,text:lines.join('\n'),disable_notification:quiet(now)})}
 catch(e){
  // Игрок закрыл бота: молчим до его следующего захода в игру.
  if(!/blocked|deactivated|not found|initiate/i.test(e.message))throw e;
  s.notices=[];s.recipient=null;return;
 }
 s.notices=[];s.lastSent=now;
}
export function nextAlert(s,state,now){
 const next=s.jobs.map(j=>j.end);
 for(const [k,rate] of Object.entries(state.income)){
  const free=state.caps[k]-s.res[k];
  if(rate>0&&free>0)next.push(now+Math.ceil(free/rate*3600000));
 }
 if(s.streak&&(s.lastDay===s.day||s.warned!==s.day)){
  const [h,m]=kyiv.format(now).split(':').map(Number);
  let minutes=21*60-h*60-m+(s.lastDay===s.day?1440:0);
  if(minutes>0){
   // Re-evaluate on the following day if the UTC offset changes overnight.
   const target=now+minutes*60000;
   const hour=Number(kyiv.format(target).split(':')[0]);
   next.push(target+(21-hour)*3600000);
  }
 }
 for(const n of s.notices){
  const urgent=['incoming','lost','repelled','protected','beat','beaten'].includes(n.kind);
  if(n.kind==='incoming'?n.end<=now:now-n.t>=12*3600000)continue;
  let due=Math.max(now+15000,(s.lastSent||0)+(urgent?30000:600000));
  if(!urgent&&quiet(due)){
   const [h,m]=kyiv.format(due).split(':').map(Number);
   due+=(((8-h+24)%24)*60-m)*60000;
  }
  next.push(due);
 }
 return next.length?Math.max(now+15000,Math.min(...next)):null;
}
