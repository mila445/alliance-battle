// Тексты бота. Все сообщения игроку живут здесь, на трёх языках.
export const SITE='https://mila445.github.io/alliance-battle/';
export const GAME=SITE+'?base=2';
export const lang=code=>/^uk/.test(code||'')?'uk':/^ru/.test(code||'')?'ru':'en';
export const words={
 ru:{
  hello:'Командир, база ждёт!\n\nСтройте, захватывайте точки на карте и воюйте вместе с альянсом. Играть можно бесплатно.\n\nНачиная игру, вы принимаете условия и политику конфиденциальности.',
  play:'Играть',terms:'Условия',privacy:'Конфиденциальность',support:'Поддержка',
  help:'Как начать:\n1. Постройте вторую качалку и наймите стрелков.\n2. Улучшайте штаб: он открывает новые здания.\n3. На карте захватывайте точки с ресурсами.\n4. Вступите в альянс: союзники ускоряют стройку.\n\nКоманды:\n/bug — сообщить о баге\n/support — задать вопрос\n/paysupport — вопрос об оплате или возврат\n/terms — условия\n/privacy — какие данные мы храним\n/delete — удалить аккаунт',
  termsText:'Условия игры и покупок. Жетоны продаются только за звёзды Telegram. Возврат — командой /paysupport.',
  privacyText:'Какие данные мы храним, зачем и как их удалить.',
  ask:'Поддержка «Alliance Battle». Ответьте на это сообщение: опишите вопрос одним текстом, мы передадим его владельцу игры.',
  pay:'Вопрос об оплате «Alliance Battle». Ответьте на это сообщение: напишите, что случилось и когда была покупка. Отвечаем в течение 3 рабочих дней.\n\nПокупками в этой игре занимаемся мы. Поддержка Telegram и @BotSupport с ними помочь не смогут.',
  menuHint:'Кнопки меню — под полем ввода.',tapPlay:'Нажмите, чтобы открыть игру:',bugAsk:'Сообщить о баге. Ответьте на это сообщение: что вы делали и что пошло не так. Можно приложить снимок экрана с подписью.',bugSent:'Спасибо! Передали команде игры. Если понадобится уточнить, ответ придёт сюда.',
  sent:'Передали владельцу игры. Ответ придёт сюда.',wait:'Предыдущее сообщение уже передано. Следующее можно отправить через минуту.',off:'Поддержка сейчас недоступна. Попробуйте позже.',answer:'Ответ поддержки',
  erase:'Удалить аккаунт? База, войска и жетоны, в том числе купленные, пропадут навсегда. Вернуть их не получится.\n\nЕсли хотите вернуть звёзды за покупку, сначала напишите в /paysupport.',eraseYes:'Удалить навсегда',eraseNo:'Оставить',
  erased:'Аккаунт и данные игры удалены. Из резервных копий они исчезнут в течение 32 дней.',kept:'Аккаунт на месте.',failed:'Не получилось. Попробуйте ещё раз чуть позже.',
  about:'Военная стратегия в Telegram. Стройте базу, нанимайте войска, захватывайте точки с ресурсами на общей карте и воюйте вместе с альянсом.\n\nИграть можно бесплатно. Условия: /terms',
  short:'Военная стратегия: база, армия, альянсы. Играйте прямо в Telegram.',
  menu:['Играть','Как играть','Задать вопрос','Оплата и возврат','Условия','Конфиденциальность','Удалить аккаунт','Сообщить о баге','Язык']
 },
 uk:{
  hello:'Командире, база чекає!\n\nБудуйте, захоплюйте точки на мапі й воюйте разом з альянсом. Грати можна безкоштовно.\n\nПочинаючи гру, ви приймаєте умови й політику конфіденційності.',
  play:'Грати',terms:'Умови',privacy:'Конфіденційність',support:'Підтримка',
  help:'Як почати:\n1. Збудуйте другу качалку й найміть стрільців.\n2. Покращуйте штаб: він відкриває нові будівлі.\n3. На мапі захоплюйте точки з ресурсами.\n4. Вступіть до альянсу: союзники прискорюють будівництво.\n\nКоманди:\n/bug — повідомити про баг\n/support — поставити питання\n/paysupport — питання про оплату або повернення\n/terms — умови\n/privacy — які дані ми зберігаємо\n/delete — видалити акаунт',
  termsText:'Умови гри й покупок. Жетони продаються лише за зірки Telegram. Повернення — командою /paysupport.',
  privacyText:'Які дані ми зберігаємо, навіщо і як їх видалити.',
  ask:'Підтримка «Alliance Battle». Дайте відповідь на це повідомлення: опишіть питання одним текстом, ми передамо його власнику гри.',
  pay:'Питання про оплату «Alliance Battle». Дайте відповідь на це повідомлення: напишіть, що сталося й коли була покупка. Відповідаємо протягом 3 робочих днів.\n\nПокупками в цій грі займаємося ми. Підтримка Telegram і @BotSupport із ними допомогти не зможуть.',
  menuHint:'Кнопки меню — під полем введення.',tapPlay:'Натисніть, щоб відкрити гру:',bugAsk:'Повідомити про баг. Дайте відповідь на це повідомлення: що ви робили й що пішло не так. Можна додати знімок екрана з підписом.',bugSent:'Дякуємо! Передали команді гри. Якщо треба буде уточнити, відповідь надійде сюди.',
  sent:'Передали власнику гри. Відповідь надійде сюди.',wait:'Попереднє повідомлення вже передано. Наступне можна надіслати за хвилину.',off:'Підтримка зараз недоступна. Спробуйте пізніше.',answer:'Відповідь підтримки',
  erase:'Видалити акаунт? База, війська й жетони, зокрема куплені, зникнуть назавжди. Повернути їх не вийде.\n\nЯкщо хочете повернути зірки за покупку, спершу напишіть у /paysupport.',eraseYes:'Видалити назавжди',eraseNo:'Залишити',
  erased:'Акаунт і дані гри видалено. З резервних копій вони зникнуть протягом 32 днів.',kept:'Акаунт на місці.',failed:'Не вийшло. Спробуйте ще раз трохи згодом.',
  about:'Військова стратегія в Telegram. Будуйте базу, наймайте війська, захоплюйте точки з ресурсами на спільній мапі й воюйте разом з альянсом.\n\nГрати можна безкоштовно. Умови: /terms',
  short:'Військова стратегія: база, армія, альянси. Грайте просто в Telegram.',
  menu:['Грати','Як грати','Поставити питання','Оплата й повернення','Умови','Конфіденційність','Видалити акаунт','Повідомити про баг','Мова']
 },
 en:{
  hello:'Commander, your base awaits!\n\nBuild, capture points on the map and fight alongside your alliance. The game is free to play.\n\nBy starting the game you accept the terms and the privacy policy.',
  play:'Play',terms:'Terms',privacy:'Privacy',support:'Support',
  help:'How to start:\n1. Build a second pump and hire riflemen.\n2. Upgrade the HQ to unlock buildings.\n3. Capture resource points on the map.\n4. Join an alliance: allies speed up construction.\n\nCommands:\n/bug — report a bug\n/support — ask a question\n/paysupport — payments and refunds\n/terms — terms of use\n/privacy — what data we keep\n/delete — delete your account',
  termsText:'Terms of the game and purchases. Tokens are sold only for Telegram Stars. For refunds use /paysupport.',
  privacyText:'What data we keep, why, and how to delete it.',
  ask:'Alliance Battle support. Reply to this message and describe your question in one text. We will pass it to the game owner.',
  pay:'Alliance Battle payment support. Reply to this message: tell us what happened and when you made the purchase. We answer within 3 working days.\n\nWe handle purchases made in this game. Telegram support and @BotSupport cannot help with them.',
  menuHint:'The menu buttons are below the message field.',tapPlay:'Tap to open the game:',bugAsk:'Report a bug. Reply to this message: what were you doing and what went wrong? You can attach a screenshot with a caption.',bugSent:'Thank you! Passed to the game team. If we need details, we will write here.',
  sent:'Passed to the game owner. The answer will arrive here.',wait:'Your previous message has already been passed on. You can send the next one in a minute.',off:'Support is unavailable right now. Please try later.',answer:'Support reply',
  erase:'Delete your account? Your base, troops and tokens, including purchased ones, will be lost forever and cannot be restored.\n\nIf you want a refund, contact /paysupport first.',eraseYes:'Delete forever',eraseNo:'Keep it',
  erased:'Your account and game data have been deleted. They will disappear from backups within 32 days.',kept:'Your account is safe.',failed:'That did not work. Please try again a little later.',
  about:'A military strategy game in Telegram. Build a base, hire troops, capture resource points on a shared map and fight alongside your alliance.\n\nFree to play. Terms: /terms',
  short:'Military strategy: base, army, alliances. Play right in Telegram.',
  menu:['Play','How to play','Ask a question','Payments and refunds','Terms','Privacy','Delete account','Report a bug','Language']
 }
};
// Самое первое сообщение: язык ещё не известен, поэтому сразу на трёх.
export const chooser={text:'🇺🇦 Оберіть мову\n🇷🇺 Выберите язык\n🇬🇧 Choose your language',reply_markup:{inline_keyboard:[[{text:'🇺🇦 Українська',callback_data:'lang:uk'}],[{text:'🇷🇺 Русский',callback_data:'lang:ru'}],[{text:'🇬🇧 English',callback_data:'lang:en'}]]}};
// Игра открывается на языке, выбранном в боте.
export const game=l=>GAME+'&lang='+l;
export const commands=l=>['start','help','support','paysupport','terms','privacy','delete','bug','language'].map((command,i)=>({command,description:words[l].menu[i]}));
// Клавиатура под полем ввода. Кнопка присылает свою подпись, бот узнаёт по ней команду.
const icons=[['🎮','play',0],['🐞','bug',7],['💬','support',2],['📖','help',1],['⭐','paysupport',3],['📄','terms',4],['🔒','privacy',5],['🌐','language',8]];
const label=(l,[icon,,i])=>icon+' '+words[l].menu[i];
const ownerKeys=[['📌 Группа для багов','bugs'],['🛠 Команды владельца','admin']];
export const pressed=new Map([...Object.keys(words).flatMap(l=>icons.map(k=>[label(l,k),k[1]])),...ownerKeys]);
export const keyboard=(l,owner)=>{
 const k=icons.map(x=>({text:label(l,x)}));
 return {resize_keyboard:true,keyboard:[[k[0]],[k[1],k[2]],[k[3],k[4]],[k[5],k[6]],[k[7]],...(owner?[ownerKeys.map(([text])=>({text}))]:[])]};
};
export const adminCommands=[['bugs','Группа для сообщений о багах'],['stats','Сводка'],['player','Найти игрока: /player имя'],['gift','Выдать: /gift имя tokens 100'],['ban','Закрыть доступ: /ban имя'],['unban','Вернуть доступ: /unban имя'],['refund','Вернуть звёзды'],['news','Новость всем: /news текст'],['admin','Все команды владельца']].map(([command,description])=>({command,description}));
