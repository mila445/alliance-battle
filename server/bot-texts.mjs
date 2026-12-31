// Тексты бота. Все сообщения игроку живут здесь, на трёх языках.
export const SITE='https://mila445.github.io/alliance-battle/';
export const GAME=SITE+'?base=2';
export const lang=code=>/^uk/.test(code||'')?'uk':/^ru/.test(code||'')?'ru':'en';
export const words={
 ru:{
  hello:'Командир, база ждёт!\n\nСтройте, захватывайте точки на карте и воюйте вместе с альянсом. Играть можно бесплатно.\n\nНачиная игру, вы принимаете условия и политику конфиденциальности.',
  play:'Играть',terms:'Условия',privacy:'Конфиденциальность',support:'Поддержка',
  help:'Как начать:\n1. Постройте вторую качалку и наймите стрелков.\n2. Улучшайте штаб: он открывает новые здания.\n3. На карте захватывайте точки с ресурсами.\n4. Вступите в альянс: союзники ускоряют стройку.\n\nВсе команды: /commands',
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
  menu:['Играть','Как играть','Задать вопрос','Оплата и возврат','Условия','Конфиденциальность','Удалить аккаунт','Сообщить о баге','Язык','Подарки для чата','Список команд']
 },
 uk:{
  hello:'Командире, база чекає!\n\nБудуйте, захоплюйте точки на мапі й воюйте разом з альянсом. Грати можна безкоштовно.\n\nПочинаючи гру, ви приймаєте умови й політику конфіденційності.',
  play:'Грати',terms:'Умови',privacy:'Конфіденційність',support:'Підтримка',
  help:'Як почати:\n1. Збудуйте другу качалку й найміть стрільців.\n2. Покращуйте штаб: він відкриває нові будівлі.\n3. На мапі захоплюйте точки з ресурсами.\n4. Вступіть до альянсу: союзники прискорюють будівництво.\n\nУсі команди: /commands',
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
  menu:['Грати','Як грати','Поставити питання','Оплата й повернення','Умови','Конфіденційність','Видалити акаунт','Повідомити про баг','Мова','Подарунки для чату','Список команд']
 },
 en:{
  hello:'Commander, your base awaits!\n\nBuild, capture points on the map and fight alongside your alliance. The game is free to play.\n\nBy starting the game you accept the terms and the privacy policy.',
  play:'Play',terms:'Terms',privacy:'Privacy',support:'Support',
  help:'How to start:\n1. Build a second pump and hire riflemen.\n2. Upgrade the HQ to unlock buildings.\n3. Capture resource points on the map.\n4. Join an alliance: allies speed up construction.\n\nAll commands: /commands',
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
  menu:['Play','How to play','Ask a question','Payments and refunds','Terms','Privacy','Delete account','Report a bug','Language','Gifts for your chat','All commands']
 }
};
// Самое первое сообщение: язык ещё не известен, поэтому сразу на трёх.
export const chooser={text:'🇺🇦 Оберіть мову\n🇷🇺 Выберите язык\n🇬🇧 Choose your language',reply_markup:{inline_keyboard:[[{text:'🇺🇦 Українська',callback_data:'lang:uk',style:'primary'}],[{text:'🇷🇺 Русский',callback_data:'lang:ru',style:'primary'}],[{text:'🇬🇧 English',callback_data:'lang:en',style:'primary'}]]}};
// Игра открывается на языке, выбранном в боте.
export const game=l=>GAME+'&lang='+l;
export const BOT='https://t.me/AllianceBattleGameBot';
const icon={'any:300':'⚡','any:3600':'🚀','shield:3600':'🛡','shield:36000':'🛡','relocate':'🚚','tokens':'💎','steel':'🔩'};
// Подарки для чата: объявления, окошки и объяснение, зачем добавлять бота.
export const giftWords={
 ru:{icon,play:'🎮 Играть',take:'🎁 ЗАБРАТЬ',add:'➕ Добавить бота в группу',bonus:'👑 Мой подарок владельца чата',
  notOwner:'Этот подарок — для создателя группы от 500 человек, где включены ящики. Добавьте бота в свою группу и напишите там /gifts',ownGuest:'Сначала зайдите в игру: нажмите «Играть» в меню бота и возвращайтесь за подарком.',ownWait:(h,m)=>'Сегодня вы свой подарок уже получили. Следующий — через '+h+' ч '+m+' мин.',ownRetry:'Не получилось. Попробуйте ещё раз чуть позже.',
  prize:{'any:300':'3 общих ускорителя по 5 минут','any:3600':'Общий ускоритель на 1 час','shield:3600':'Щит на 1 час','shield:36000':'Щит на 10 часов',relocate:'Переезд базы',tokens:'20 жетонов',steel:'250 стали'},
  ads:['💥 ЯЩИК УПАЛ!','🔥 Хватай, пока не увели!','⚡ Кто быстрее?','🎁 Подарок ждёт одного из вас!'],rare:['💎 РЕДКИЙ ЯЩИК! Такое выпадает нечасто!','🚨 ВОТ ЭТО УЛОВ! Забери первым!'],
  rule:'Один ящик. Один счастливчик. Жми! 👇',
  late:who=>'Извини, ты не успел! 😔 '+(who?who+' забрал ящик чуть раньше.':'Ящик уже забрали.')+' Следующий будет через час, лови!',mineAlready:'Этот ящик уже твой: подарок лежит в рюкзаке.',inBag:p=>'Подарок у тебя в рюкзаке: '+p+'.\n\nОткрой игру → меню → «Рюкзак».',openGame:'🎒 Открыть игру',guest:'Вы получите подарок после регистрации в игре. Это просто: нажмите «Играть» под этим постом, зайдите в игру и возвращайтесь за ящиком.',
  retry:'Не получилось. Нажмите ещё раз: ящик пока за вами.',wait:(h,m)=>'Вы уже брали подарок. Следующий можно взять через '+h+' ч '+m+' мин. Пусть повезёт и другим!',
  won:p=>'Ваше! '+p+'. Подарок уже в рюкзаке: игра → меню → «Рюкзак».',taken:(name,p)=>name+' забирает: '+p+'!\nСледующий ящик — через час.',
  pitch:'🎁 Оживите свой чат!\n\nДобавьте бота в группу, и каждый час в ней будет появляться подарок. Кто первым нажал, тот и забрал.\n\n👑 А вам, создателю чата, — личный подарок каждый день, без гонки.\n\nЧто это даёт чату:\n• повод заглядывать каждый час;\n• азарт: успеть раньше других;\n• никакой работы для вас, бот всё делает сам;\n• бесплатно и без лишнего шума: посты приходят без звука, старый ящик бот убирает.\n\nЧто может выпасть:\n{prizes}\n\nУсловия:\n• в группе от 500 участников;\n• подарок получает тот, кто уже играет;\n• один человек берёт подарок раз в сутки, чтобы досталось и другим.\n\nКак включить: нажмите кнопку ниже и выберите группу. Если бот уже там, владелец группы пишет /gifts. Выключить: /giftsoff',
  on:'Готово! Раз в час здесь будет падать ящик с подарком. Первый нажавший забирает.\nВыключить: /giftsoff',few:'Подарки работают в группах от 500 участников. Когда вас станет больше, владелец группы может написать /gifts',admin:'Включать и выключать подарки может только владелец группы',anon:'Вы пишете от имени группы, и я не вижу, кто вы. Владелец, выключите на минуту анонимность в правах администратора и повторите команду',off:'Подарки в этой группе выключены. Включить снова: /gifts'},
 uk:{icon,play:'🎮 Грати',take:'🎁 ЗАБРАТИ',add:'➕ Додати бота до групи',bonus:'👑 Мій подарунок власника чату',
  notOwner:'Цей подарунок — для творця групи від 500 людей, де ввімкнено ящики. Додайте бота до своєї групи й напишіть там /gifts',ownGuest:'Спершу зайдіть у гру: натисніть «Грати» в меню бота й повертайтеся по подарунок.',ownWait:(h,m)=>'Сьогодні ви свій подарунок уже отримали. Наступний — за '+h+' год '+m+' хв.',ownRetry:'Не вийшло. Спробуйте ще раз трохи згодом.',
  prize:{'any:300':'3 загальні прискорення по 5 хвилин','any:3600':'Загальне прискорення на 1 годину','shield:3600':'Щит на 1 годину','shield:36000':'Щит на 10 годин',relocate:'Переїзд бази',tokens:'20 жетонів',steel:'250 сталі'},
  ads:['💥 ЯЩИК УПАВ!','🔥 Хапай, поки не забрали!','⚡ Хто швидший?','🎁 Подарунок чекає на одного з вас!'],rare:['💎 РІДКІСНИЙ ЯЩИК! Таке випадає нечасто!','🚨 ОЦЕ ТАК УЛОВ! Забери першим!'],
  rule:'Один ящик. Один щасливчик. Тисни! 👇',
  late:who=>'Вибач, ти не встиг! 😔 '+(who?who+' забрав ящик трохи раніше.':'Ящик уже забрали.')+' Наступний буде за годину, лови!',mineAlready:'Цей ящик уже твій: подарунок лежить у рюкзаку.',inBag:p=>'Подарунок у тебе в рюкзаку: '+p+'.\n\nВідкрий гру → меню → «Рюкзак».',openGame:'🎒 Відкрити гру',guest:'Ви отримаєте подарунок після реєстрації в грі. Це просто: натисніть «Грати» під цим постом, зайдіть у гру й повертайтеся по ящик.',
  retry:'Не вийшло. Натисніть ще раз: ящик поки за вами.',wait:(h,m)=>'Ви вже брали подарунок. Наступний можна взяти за '+h+' год '+m+' хв. Нехай пощастить й іншим!',
  won:p=>'Ваше! '+p+'. Подарунок уже в рюкзаку: гра → меню → «Рюкзак».',taken:(name,p)=>name+' забирає: '+p+'!\nНаступний ящик — за годину.',
  pitch:'🎁 Оживіть свій чат!\n\nДодайте бота до групи, і щогодини в ній з’являтиметься подарунок. Хто перший натиснув, той і забрав.\n\n👑 А вам, творцеві чату, — особистий подарунок щодня, без перегонів.\n\nЩо це дає чату:\n• привід зазирати щогодини;\n• азарт: встигнути раніше за інших;\n• жодної роботи для вас, бот усе робить сам;\n• безкоштовно й без зайвого шуму: дописи надходять без звуку, старий ящик бот прибирає.\n\nЩо може випасти:\n{prizes}\n\nУмови:\n• у групі від 500 учасників;\n• подарунок отримує той, хто вже грає;\n• одна людина бере подарунок раз на добу, щоб дісталося й іншим.\n\nЯк увімкнути: натисніть кнопку нижче й виберіть групу. Якщо бот уже там, власник групи пише /gifts. Вимкнути: /giftsoff',
  on:'Готово! Раз на годину тут падатиме ящик із подарунком. Хто перший натиснув, той і забирає.\nВимкнути: /giftsoff',few:'Подарунки працюють у групах від 500 учасників. Коли вас стане більше, власник групи може написати /gifts',admin:'Вмикати й вимикати подарунки може лише власник групи',anon:'Ви пишете від імені групи, і я не бачу, хто ви. Власнику, вимкніть на хвилину анонімність у правах адміністратора й повторіть команду',off:'Подарунки в цій групі вимкнено. Увімкнути знову: /gifts'},
 en:{icon,play:'🎮 Play',take:'🎁 GRAB IT',add:'➕ Add the bot to a group',bonus:'👑 My chat owner gift',
  notOwner:'This gift is for the creator of a group with 500+ members where crates are on. Add the bot to your group and write /gifts there',ownGuest:'Open the game first: tap Play in the bot menu, then come back for your gift.',ownWait:(h,m)=>'You already took your gift today. The next one is in '+h+' h '+m+' min.',ownRetry:'That did not work. Please try again a little later.',
  prize:{'any:300':'three 5-minute universal speed-ups','any:3600':'1-hour universal speed-up','shield:3600':'1-hour shield','shield:36000':'10-hour shield',relocate:'Base relocation',tokens:'20 tokens',steel:'250 steel'},
  ads:['💥 CRATE DROP!','🔥 Grab it before someone else does!','⚡ Who is the fastest?','🎁 A gift is waiting for one of you!'],rare:['💎 RARE CRATE! You do not see this often!','🚨 WHAT A CATCH! Be the first!'],
  rule:'One crate. One lucky winner. Tap! 👇',
  late:who=>'Sorry, you were too late! 😔 '+(who?who+' grabbed the crate a bit earlier.':'The crate is gone.')+' The next one drops in an hour, catch it!',mineAlready:'This crate is already yours: the gift is in your backpack.',inBag:p=>'The gift is in your backpack: '+p+'.\n\nOpen the game → menu → “Backpack”.',openGame:'🎒 Open the game',guest:'You will get a gift after you register in the game. It is easy: tap "Play" under this post, open the game and come back for a crate.',
  retry:'That did not work. Tap again: the crate is still yours.',wait:(h,m)=>'You already took a gift. The next one is available in '+h+' h '+m+' min. Let others get lucky too!',
  won:p=>'Yours: '+p+'. It is already in your backpack: game → menu → Backpack.',taken:(name,p)=>name+' grabs: '+p+'!\nNext crate in an hour.',
  pitch:'🎁 Bring your chat to life!\n\nAdd the bot to your group and a gift will appear there every hour. The first to tap takes it.\n\n👑 And you, the chat creator, get a personal gift every day, no racing.\n\nWhat your chat gets:\n• a reason to check in every hour;\n• the thrill of being faster than everyone else;\n• no work for you, the bot does everything;\n• free and quiet: posts arrive without sound and the bot removes old crates.\n\nWhat you can get:\n{prizes}\n\nConditions:\n• the group has 500 members or more;\n• gifts go to people who already play;\n• one gift per person per day, so others get a chance too.\n\nHow to turn on: tap the button below and choose a group. If the bot is already there, the group owner writes /gifts. To turn off: /giftsoff',
  on:'Done! A gift crate will drop here once an hour. The first to tap takes it.\nTurn off: /giftsoff',few:'Gifts work in groups of 500 members or more. When there are more of you, the group owner can write /gifts',admin:'Only the group owner can turn gifts on or off',anon:'You are writing as the group, so I cannot see who you are. Owner, turn off anonymity in your admin rights for a minute and repeat the command',off:'Gifts are off in this group. Turn on again: /gifts'}
};
export const commandList=l=>({ru:'Все команды',uk:'Усі команди',en:'All commands'})[l]+':\n\n'+commands(l).map(c=>'/'+c.command+' — '+c.description).join('\n')+'\n\n'+({ru:'В группе, для её владельца',uk:'У групі, для її власника',en:'In a group, for its owner'})[l]+':\n/gifts, /giftsoff';
export const commands=l=>['start','help','support','paysupport','terms','privacy','delete','bug','language','gifts','commands'].map((command,i)=>({command,description:words[l].menu[i]}));
// Клавиатура под полем ввода. Кнопка присылает свою подпись, бот узнаёт по ней команду.
// Последнее поле — цвет: success зелёный, primary синий, danger красный. Старые версии Telegram покажут обычную кнопку.
const icons=[['🎮','play',0,'success'],['🐞','bug',7,'danger'],['💬','support',2,'primary'],['📖','help',1,'primary'],['⭐','paysupport',3,'success'],['📄','terms',4],['🔒','privacy',5],['🌐','language',8],['🎁','gifts',9,'primary'],['📋','commands',10]];
const label=(l,[icon,,i])=>icon+' '+words[l].menu[i];
const ownerKeys=[['📊 Статистика','stats'],['🎡 Рулетка','wheel'],['📌 Группа для багов','bugs'],['🛠 Команды владельца','admin']];
export const pressed=new Map([...Object.keys(words).flatMap(l=>icons.map(k=>[label(l,k),k[1]])),...ownerKeys]);
export const keyboard=(l,owner)=>{
 const k=icons.map(x=>({text:label(l,x),...(x[3]?{style:x[3]}:{})}));
 return {resize_keyboard:true,keyboard:[[k[0]],[k[8]],[k[1],k[2]],[k[3],k[4]],[k[5],k[6]],[k[7],k[9]],...(owner?[ownerKeys.slice(0,2).map(([text])=>({text,style:'success'})),ownerKeys.slice(2).map(([text])=>({text,style:'primary'}))]:[])]};
};
// Пропуск в чат: приглашение для тех, кто ещё не нажал «Старт».
export const gateWords={
 ru:{ask:n=>'🚧 Стой, боец! '+n+', в этом чате пишут только командиры со своей базой.\n\nПолучить её просто и бесплатно:\n1️⃣ Нажми кнопку ниже, потом «Старт».\n2️⃣ В боте нажми «🎮 Играть».\n3️⃣ Увидел свою базу? Готово, возвращайся и пиши!',key:'🎖 Получить базу',
  steps:'🎖 Остался один шаг!\n\nНажми «🎮 Играть» под этим сообщением и дождись, пока появится твоя база. После этого я сразу пущу тебя в чат.',open:'🎮 Играть',done:'✅ База построена, командир! Теперь ты можешь писать в чат.',back:'💬 Вернуться в чат',
  on:'Готово! Теперь писать здесь могут только те, у кого есть база в игре. Остальным я объясню, как её получить, и уберу их сообщение.\nАдминистраторов это не касается. Выключить может только владелец игры: /gateoff',off:'Выключено: писать в чат снова могут все.',wasOff:'Пропуск в этом чате и так выключен.',
  rights:'Мне нужны права администратора с галочкой «Удаление сообщений». Дайте их и напишите /gate ещё раз.',lost:'У меня забрали право удалять сообщения, поэтому сейчас писать могут все. Верните право, и пропуск снова заработает сам.',
  add:'➕ Добавить бота в группу',pitch:'🎫 Пропуск в чат\n\nДобавьте бота в группу администратором с правом удалять сообщения и напишите там /gate. Писать смогут только те, у кого есть база в игре.\n\nВыключить: /gateoff'},
 uk:{ask:n=>'🚧 Стій, бійцю! '+n+', у цьому чаті пишуть лише командири зі своєю базою.\n\nОтримати її просто й безкоштовно:\n1️⃣ Натисни кнопку нижче, потім «Старт».\n2️⃣ У боті натисни «🎮 Грати».\n3️⃣ Бачиш свою базу? Готово, повертайся й пиши!',key:'🎖 Отримати базу',
  steps:'🎖 Залишився один крок!\n\nНатисни «🎮 Грати» під цим повідомленням і дочекайся, доки з’явиться твоя база. Після цього я одразу пущу тебе в чат.',open:'🎮 Грати',done:'✅ Базу збудовано, командире! Тепер ти можеш писати в чат.',back:'💬 Повернутися в чат',
  on:'Готово! Тепер писати тут можуть лише ті, хто має базу в грі. Іншим я поясню, як її отримати, і приберу їхнє повідомлення.\nАдміністраторів це не стосується. Вимкнути може лише власник гри: /gateoff',off:'Вимкнено: писати в чат знову можуть усі.',wasOff:'Перепустка в цьому чаті й так вимкнена.',
  rights:'Мені потрібні права адміністратора з галочкою «Видалення повідомлень». Дайте їх і напишіть /gate ще раз.',lost:'У мене забрали право видаляти повідомлення, тому зараз писати можуть усі. Поверніть право, і перепустка знову запрацює сама.',
  add:'➕ Додати бота до групи',pitch:'🎫 Перепустка в чат\n\nДодайте бота до групи адміністратором із правом видаляти повідомлення й напишіть там /gate. Писати зможуть лише ті, хто має базу в грі.\n\nВимкнути: /gateoff'},
 en:{ask:n=>'🚧 Halt, soldier! '+n+', only commanders with their own base can write in this chat.\n\nGetting one is easy and free:\n1️⃣ Tap the button below, then Start.\n2️⃣ In the bot tap “🎮 Play”.\n3️⃣ See your base? Done, come back and write!',key:'🎖 Get a base',
  steps:'🎖 One step left!\n\nTap “🎮 Play” under this message and wait until your base appears. Then I will let you into the chat right away.',open:'🎮 Play',done:'✅ Your base is built, commander! You can write in the chat now.',back:'💬 Back to the chat',
  on:'Done! Now only people who have a base in the game can write here. I will explain to the others how to get one and remove their message.\nAdmins are not affected. Only the game owner can turn it off: /gateoff',off:'Turned off: everyone can write in the chat again.',wasOff:'The chat pass is already off here.',
  rights:'I need admin rights with “Delete messages” enabled. Grant them and send /gate again.',lost:'My right to delete messages was taken away, so everyone can write for now. Return the right and the chat pass will resume by itself.',
  add:'➕ Add the bot to a group',pitch:'🎫 Chat pass\n\nAdd the bot to your group as an admin with the right to delete messages and send /gate there. Only people who have a base in the game will be able to write.\n\nTurn off: /gateoff'}
};
export const adminCommands=[['gate','Пропуск в чат: писать могут только те, у кого есть база'],['bugs','Группа для сообщений о багах'],['stats','Статистика: игроки, покупки, прокачка, группы'],['wheel','Рулетка: включить, выключить, итоги'],['move','Восстановление аккаунта: перенести базу на новый Telegram'],['player','Найти игрока: /player имя'],['troops','Войска и траты игрока: /troops имя'],['gift','Подарок: /gift имя жетоны 50 подпись'],['ban','Закрыть доступ: /ban имя'],['unban','Вернуть доступ: /unban имя'],['refund','Вернуть звёзды'],['news','Новость всем: /news текст'],['limit','Разослать пост о статуэтках'],['sklad','Пост об обновлении: склады, медики, все перемены'],['admin','Все команды владельца']].map(([command,description])=>({command,description}));
