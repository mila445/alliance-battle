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
// /sklad — общий пост об обновлении 28 декабря: новые склады, правила походов (CONFIG.rules.at) и остальные перемены. Картинка — превью ссылки над текстом.
export const COVER=SITE+'img/news-depot.jpg';
export const RULES={
 uk:'📦 Велике оновлення: нові склади та правила походів\n\n🏗 НОВІ СКЛАДИ\nСклад тепер працює сам: роборуки знімають контейнери, стрічка везе коробки всередину.\nЗі штабу 15 відкривається резервний склад із краном, ліфтом і дроном. Він додає місце для їжі та енергії. Будується через молоток.\n\n⚠️ НОВІ ПРАВИЛА ПОХОДІВ — з 28 грудня, 18:00 за Києвом\n\nЗдобич іде одразу на склад. Що не вмістилося, пропадає, у рюкзак більше не падає. Перед походом звільни місце або покращ склад і резервуари.\n✅ Усе, що вже лежить у рюкзаку, залишається твоїм. Нагороди за завдання, як і раніше, йдуть у рюкзак.\n\nПолеглих у поході рятують лише медики. Немає медиків — полеглі гинуть назавжди.\n🚑 Польовий медик рятує 4 бійців, броньована евакуація — близько 6, санітарна авіація — близько 10.\nНа кожні 100 бійців бери 8 польових медиків. Більше ніж 60% полеглих урятувати не можна.\nПотрібен шпиталь, він відкривається зі штабу 5. Урятованих вилікуй за добу, інакше вони загинуть.\nКоли напали на твою базу, шпиталь рятує бійців, як і раніше.\nЗагони, що вирушили до 18:00, повернуться за старими правилами.\n\n✨ ЩЕ ЗМІНИЛОСЯ\n• Гра працює плавніше: база, карта і вікна.\n• Будівлі зручніше переставляти: вибрав і рухаєш, доки не натиснеш «Готово».\n• Вступати в альянс більше не обов’язково, навчання на цьому не зупиняється.\n• Виправили профіль, який іноді зникав згори.\n• До кінця 10 січня можна купити статуетку Грача: кнопка «Ліміт» на базі.\n\nБережи бійців і бери медиків!',
 ru:'📦 Большое обновление: новые склады и правила походов\n\n🏗 НОВЫЕ СКЛАДЫ\nСклад теперь работает сам: роборуки снимают контейнеры, лента везёт коробки внутрь.\nСо штаба 15 открывается резервный склад с краном, лифтом и дроном. Он добавляет место для еды и энергии. Строится через молоток.\n\n⚠️ НОВЫЕ ПРАВИЛА ПОХОДОВ — с 28 декабря, 18:00 по Киеву\n\nДобыча идёт сразу на склад. Что не поместилось, пропадает, в рюкзак больше не падает. Перед походом освободи место или улучши склад и резервуары.\n✅ Всё, что уже лежит в рюкзаке, остаётся твоим. Награды за задания, как и раньше, идут в рюкзак.\n\nПавших в походе спасают только медики. Нет медиков — павшие гибнут насовсем.\n🚑 Полевой медик спасает 4 бойцов, бронеэвакуация — около 6, санавиация — около 10.\nНа каждые 100 бойцов бери 8 полевых медиков. Больше 60% павших спасти нельзя.\nНужен госпиталь, он открывается со штаба 5. Спасённых вылечи за сутки, иначе они погибнут.\nКогда напали на твою базу, госпиталь спасает бойцов, как и раньше.\nОтряды, которые вышли до 18:00, вернутся по старым правилам.\n\n✨ ЕЩЁ ИЗМЕНИЛОСЬ\n• Игра работает плавнее: база, карта и окна.\n• Здания удобнее переставлять: выбрал и двигаешь, пока не нажмёшь «Готово».\n• Вступать в альянс больше не обязательно, обучение на этом не останавливается.\n• Починили профиль, который иногда пропадал сверху.\n• До конца 10 января можно купить статуэтку Грача: кнопка «Лимит» на базе.\n\nБереги бойцов и бери медиков!',
 en:'📦 Big update: new warehouses and march rules\n\n🏗 NEW WAREHOUSES\nThe warehouse now works on its own: robot arms unload containers and a belt carries boxes inside.\nFrom HQ 15 you can build a reserve warehouse with a crane, a lift and a drone. It adds room for food and energy. Build it with the hammer.\n\n⚠️ NEW MARCH RULES — from December 28, 18:00 Kyiv time\n\nLoot goes straight to storage. Anything that does not fit is lost and no longer drops into the backpack. Free up space or upgrade the warehouse and tanks before a march.\n✅ Everything already in your backpack stays yours. Quest rewards still go to the backpack.\n\nOn a march only medics save the fallen. No medics — the fallen are lost for good.\n🚑 A field medic saves 4 soldiers, an armored ambulance about 6, an air ambulance about 10.\nTake 8 field medics for every 100 soldiers. No more than 60% of the fallen can be saved.\nYou need a hospital, it opens at HQ 5. Heal the rescued within a day or they are lost.\nWhen your base is attacked, the hospital saves troops as before.\nSquads that left before 18:00 return under the old rules.\n\n✨ ALSO NEW\n• The game runs smoother: base, map and windows.\n• Moving buildings is easier: pick one and keep moving until you tap “Done”.\n• Joining an alliance is no longer required, the tutorial does not stop there.\n• Fixed the profile that sometimes disappeared from the top.\n• Grach statues are on sale until the end of January 10: the “Limited” button on your base.\n\nTake care of your soldiers and bring medics!'
};
const PLAY={uk:'🎮 Грати',ru:'🎮 Играть',en:'🎮 Play'};
export const above=url=>({url,prefer_large_media:true,show_above_text:true});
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
 for(const l of ['en','uk','ru'])await telegram(env,'sendMessage',{chat_id:chat,text:RULES[l],link_preview_options:above(COVER),reply_markup:{inline_keyboard:[playKey(l),...(l==='ru'?[[{text:'📣 Разослать всем',callback_data:'sklad'}]]:[])]}});
 await telegram(env,'sendMessage',{chat_id:chat,text:'Так увидят пост игроки, каждый на своём языке. Пока никому не ушло.\nНажми «📣 Разослать всем» под последним постом. Правила включатся сами 28 декабря в 18:00.'});
}
export async function send(env,press,seq,publish,now){
 const chat=press.from.id,m=press.message,say=text=>telegram(env,'sendMessage',{chat_id:chat,text}).catch(()=>{});
 await telegram(env,'answerCallbackQuery',{callback_query_id:press.id}).catch(()=>{});
 const rules=press.data==='sklad';
 if(!rules&&!open(now))return say('Продажа уже закрыта, не рассылаю.');
 const photo=m.photo?.at(-1)?.file_id;if(!rules&&!photo)return say('Не вышло. Пришли /limit ещё раз.');
 // key — второе нажатие той же кнопки рассылку заново не начинает.
 const r=await publish({texts:rules?RULES:POST,...(rules?{cover:COVER}:{photo}),seq,key:press.data+m.message_id});if(r&&r.ok===false)throw Error('publish');
 await telegram(env,'editMessageReplyMarkup',{chat_id:chat,message_id:m.message_id,reply_markup:{inline_keyboard:[playKey('ru')]}}).catch(()=>{});
 await say('Рассылка пошла. Когда закончу, напишу, скольким дошло.');
}
