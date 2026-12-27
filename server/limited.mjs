// Пост о статуэтках: /limit присылает владельцу готовый пост на трёх языках, кнопка под последним рассылает его всем.
import {telegram} from './telegram.mjs';
import {STATUES} from './statues.mjs';
import {game,SITE} from './bot-texts.mjs';
const {gold,silver,bronze}=STATUES.price,n=STATUES.size;
export const POST={
 uk:'🏆 Обмежена серія: статуетки Грача!\n\nПостав майора на своїй базі:\n🥇 Золото з діамантовою рукавицею — '+gold+' жетонів\n🥈 Срібло — '+silver+' жетонів\n🥉 Бронза — '+bronze+' жетонів\n\nУсього по '+n+' штук кожної. У кожної свій номер, і дістається він випадково.\n\n⏳ Продаж до кінця 10 січня. Потім вітрина зникне назавжди, а куплені статуетки залишаться у своїх власників.\n\nШукай кнопку «Ліміт» на базі!',
 ru:'🏆 Ограниченная серия: статуэтки Грача!\n\nПоставь майора на своей базе:\n🥇 Золото с алмазной перчаткой — '+gold+' жетонов\n🥈 Серебро — '+silver+' жетонов\n🥉 Бронза — '+bronze+' жетонов\n\nВсего по '+n+' штук каждой. У каждой свой номер, и достаётся он случайно.\n\n⏳ Продажа до конца 10 января. Потом витрина исчезнет навсегда, а купленные статуэтки останутся у владельцев.\n\nИщи кнопку «Лимит» на базе!',
 en:'🏆 Limited series: Grach statues!\n\nPut the Major on your own base:\n🥇 Gold with a diamond glove — '+gold+' tokens\n🥈 Silver — '+silver+' tokens\n🥉 Bronze — '+bronze+' tokens\n\nOnly '+n+' of each. Every statue has its own number, given at random.\n\n⏳ On sale until the end of January 10 (Kyiv time). Then the showcase is gone for good, and the statues stay with their owners.\n\nLook for the “Limited” button on your base!'
};
// /sklad — предупреждение о новых правилах склада и медиков (CONFIG.rules.at).
export const RULES={
 uk:'📦 Нові правила походів — з 28 грудня, 18:00 за Києвом\n\nСклад: здобич із точок і з атак іде одразу на склад. Що не вмістилося, пропадає, у рюкзак зайве більше не падає. Перед походом звільни місце або покращ склад і резервуари.\n\n✅ Усе, що вже лежить у рюкзаку, залишається твоїм. Нагороди за завдання, як і раніше, йдуть у рюкзак.\n\n🚑 Медики: у поході полеглих рятують лише медики. Немає медиків у загоні — полеглі гинуть назавжди. Є медики і збудований шпиталь — частина поїде на лікування. Удома, коли на тебе напали, шпиталь рятує бійців, як і раніше.\n\nЗагони, що вирушили до 18:00, повернуться за старими правилами.',
 ru:'📦 Новые правила походов — с 28 декабря, 18:00 по Киеву\n\nСклад: добыча с точек и из атак идёт сразу на склад. Что не поместилось, пропадает, в рюкзак лишнее больше не падает. Перед походом освободи место или улучши склад и резервуары.\n\n✅ Всё, что уже лежит в рюкзаке, остаётся твоим. Награды за задания, как и раньше, идут в рюкзак.\n\n🚑 Медики: в походе павших спасают только медики. Нет медиков в отряде — павшие гибнут насовсем. Есть медики и построен госпиталь — часть поедет на лечение. Дома, когда на тебя напали, госпиталь спасает бойцов, как и раньше.\n\nОтряды, которые вышли до 18:00, вернутся по старым правилам.',
 en:'📦 New march rules — from December 28, 18:00 Kyiv time\n\nStorage: loot from map points and attacks goes straight to storage. Anything that does not fit is lost and no longer drops into the backpack. Free up space or upgrade the warehouse and tanks before a march.\n\n✅ Everything already in your backpack stays yours. Quest rewards still go to the backpack.\n\n🚑 Medics: on a march only medics save the fallen. No medics in the squad — the fallen are lost for good. With medics and a hospital, some are sent for treatment. At home, when you are attacked, the hospital saves troops as before.\n\nSquads that left before 18:00 return under the old rules.'
};
const PLAY={uk:'🎮 Грати',ru:'🎮 Играть',en:'🎮 Play'};
export const playKey=l=>[{text:PLAY[l],web_app:{url:game(l)}}];
const open=now=>STATUES.stage==='sale'&&now<STATUES.until;
export async function draft(env,chat,now){
 if(!open(now))return telegram(env,'sendMessage',{chat_id:chat,text:'Продажа статуэток сейчас закрыта, рассылать нечего.'});
 let photo=SITE+'img/statue/post.jpg';
 for(const l of ['en','uk','ru']){
  const sent=await telegram(env,'sendPhoto',{chat_id:chat,photo,caption:POST[l],reply_markup:{inline_keyboard:[playKey(l),...(l==='ru'?[[{text:'📣 Разослать всем',callback_data:'limit'}]]:[])]}});
  photo=sent?.photo?.at(-1)?.file_id||photo;
 }
 await telegram(env,'sendMessage',{chat_id:chat,text:'Так увидят пост игроки, каждый на своём языке. Пока никому не ушло.\nНажми «📣 Разослать всем» под последним постом, и бот разошлёт сам.'});
}
export async function warn(env,chat){
 for(const l of ['en','uk','ru'])await telegram(env,'sendMessage',{chat_id:chat,text:RULES[l],reply_markup:{inline_keyboard:[playKey(l),...(l==='ru'?[[{text:'📣 Разослать всем',callback_data:'sklad'}]]:[])]}});
 await telegram(env,'sendMessage',{chat_id:chat,text:'Так увидят пост игроки, каждый на своём языке. Пока никому не ушло.\nНажми «📣 Разослать всем» под последним постом. Правила включатся сами 28 декабря в 18:00.'});
}
export async function send(env,press,seq,publish,now){
 const chat=press.from.id,m=press.message,say=text=>telegram(env,'sendMessage',{chat_id:chat,text}).catch(()=>{});
 await telegram(env,'answerCallbackQuery',{callback_query_id:press.id}).catch(()=>{});
 const rules=press.data==='sklad';
 if(!rules&&!open(now))return say('Продажа уже закрыта, не рассылаю.');
 const photo=m.photo?.at(-1)?.file_id;if(!rules&&!photo)return say('Не вышло. Пришли /limit ещё раз.');
 // key — второе нажатие той же кнопки рассылку заново не начинает.
 const r=await publish({texts:rules?RULES:POST,...(rules?{}:{photo}),seq,key:press.data+m.message_id});if(r&&r.ok===false)throw Error('publish');
 await telegram(env,'editMessageReplyMarkup',{chat_id:chat,message_id:m.message_id,reply_markup:{inline_keyboard:[playKey('ru')]}}).catch(()=>{});
 await say('Рассылка пошла. Когда закончу, напишу, скольким дошло.');
}
