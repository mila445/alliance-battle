import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {CONFIG,migrate,settle,view,act} from '../../domain/engine.mjs'

const names=['Казуал','Обычный','Активный','Малый донат','Донатер','Придирчивый','Бросающий','Жертва фарма']
const rules={
 nothing:['Нечего делать',2,'Все строители и найм заняты, меньше двух жетонов, до ближайшего завершения более часа.'],
 wall:['Стена',4,'На визитах 24 ч не удаётся оплатить одну и ту же постройку.'],
 cap:['Переполнение',2,'В день с визитом потеряно более 25% возможной добычи.'],
 long:['Долгий таймер',1,'До штаба 10 стройка или найм дольше интервала до следующего входа.'],
 lab:['Замок науки',2,'Все ветки закрыты хотя бы 12 ч по наблюдениям, есть средства на узел с previous.'],
 bonus:['Бонус найма',2,'Полная партия нанятого типа при VIP ≥ 2 занимает столько же, сколько при VIP 0. В №12 сравнивали одного бойца, что давало ложные сигналы при округлении.'],
 bag:['Залежи щитов',1,'В конце игрового дня есть марш и минимум четыре одинаковых щита.'],
 task:['Нет доступа',2,'В последнюю сессию нужна помощь без альянса либо исследование без лаборатории.'],
 raid:['Ограбили',5,'Потеряно ≥20% запасов или состава дома, включая раненых.'],
 again:['Снова ограбили',7,'То же в течение трёх дней после ощутимого налёта.'],
 value:['Донат не окупился',4,'На срезе с 7-го дня донатер опережает парного активного меньше чем на два уровня штаба.'],
 unfair:['Нечестно',3,'Активный отстаёт от парного донатера на шесть уровней и более.'],
 bored:['Скука',1,'К концу сессий 24 ч без уровня, нового бойца, исследования или сводки боя и доставки.']
}
const levels=[5,10,15,20,25,30,'vip10']
const round=n=>Math.round(n*1000)/1000
function quant(arr){
 const a=arr.slice().sort((x,y)=>x-y)
 return [.5,.9].map(p=>Number.isFinite(a[Math.ceil(a.length*p)-1])?round(a[Math.ceil(a.length*p)-1]):null)
}
const pair=q=>q.map(x=>x==null?'—':+x.toFixed(2)).join(' / ')
const order=o=>Object.entries(o).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'en')).filter(x=>x[1])
const top=o=>order(o).slice(0,10).map(([k,n])=>rules[k][0]+' '+n).join(' · ')||'—'
function probe(){
 const t=Date.UTC(2026,0,1),s=migrate(null,t,false)
 s.day=null
 settle(s,t)
 const fuel=s.res.fuel,cap=view(s).caps.fuel
 settle(s,t+3600000)
 const after=s.res.fuel
 function hire(spent,speed){
  const x=structuredClone(s);x.spent=spent;x.tech['troops:speed:0']=speed
  act(x,{op:'hire',k:'voenkomat',id:'rifle',n:1},x.t)
  return (x.jobs[0].end-x.t)/1000
 }
 return {fuel,cap,after,seconds:[hire(0,0),hire(15000,0),hire(15000,10)]}
}
export function report(dir,{players,days,seed,limit}){
 const probes=probe()
 const all=Array.from({length:players},(_,i)=>JSON.parse(readFileSync(dir+'/'+i+'.json')))
 const dates=Object.keys(all[0].snap).map(Number)
 for(const p of all){
  const type=p.id%8,base=p.id-type
  let score=0,decayed=0
  const points={},halfLife=type===5?5:3
  p.fade=null
  p.drop=null
  const count={},weight={}
  for(const d of dates){
   const s=p.snap[d]
   const delta=all[base+4]?.snap[d].hq-all[base+2]?.snap[d].hq
   if(d>=7&&type===4&&delta<2)p.journal.push([d,'value'])
   if(d>=7&&(type===2||type===5)&&delta>=(type===5?3:6))p.journal.push([d,'unfair'])
   const previous=dates[dates.indexOf(d)-1]||0
   for(const [day,k] of p.journal.filter(([day])=>day>previous&&day<=d)){
    count[k]=(count[k]||0)+1
    weight[k]=(weight[k]||0)+rules[k][1]
    score+=rules[k][1]
    if(score>(type===5?50:100)&&!p.drop){p.drop=day;p.trigger=k}
   }
   for(let day=previous+1;day<=d;day++){
    const fresh=new Set(p.journal.filter(x=>x[0]===day).map(x=>x[1]))
    for(const k of fresh)points[k]=(points[k]||0)+rules[k][1]
    for(const k in points)if(!fresh.has(k))points[k]*=2**(-1/halfLife)
    decayed=Object.values(points).reduce((a,b)=>a+b,0)
    if(decayed>(type===5?50:100)&&!p.fade)p.fade=day
   }
   s.decayed=decayed
   for(const level of levels)s['time.'+level]=p.times[level]<=d?p.times[level]:Infinity
   s.score=score;s.count={...count};s.weight={...weight}
   for(const prefix of ['got','used','bag']){
    s[prefix+'Items']=Object.keys(s).filter(k=>k.startsWith(prefix+'.')&&(k.includes(':')||k.endsWith('.builder'))).reduce((n,k)=>n+s[k],0)
   }
   for(const op of ['restore','loot','hire','study','build','heal']){
    s[op]=['fuel','food','energy','steel'].reduce((n,r)=>n+(s[op+'.'+r]||0),0)
   }
  }
  if(process.env.KEEP_LOGS){
   p.journal=p.journal.filter(([day])=>day<=days).sort((a,b)=>a[0]-b[0])
   writeFileSync(dir+'/'+p.id+'.json',JSON.stringify(p))
  }
 }
 const groups=[]
 for(let i=0;i<Math.min(8,players);i++){
  const rows=all.filter(p=>p.id%8===i),n=rows.length
  const columns=[...new Set(rows.flatMap(p=>Object.values(p.snap).flatMap(x=>Object.keys(x))))].filter(k=>!['weight','count'].includes(k)).sort()
  const result={name:names[i],n,seed,days,limit,columns,levels,dates:{},players:[]}
  for(const p of rows){
   result.players.push([p.id,...levels.map(l=>p.times[l]?round(p.times[l]):null),p.final,p.stop,p.drop,p.trigger||null,p.fade])
  }
  for(const d of dates){
   const values=rows.map(p=>p.snap[d])
   const stats=columns.map(k=>quant(values.map(x=>x[k]||0)))
   const count={},weight={},trigger={}
   for(const v of values)for(const k in v.count){
    count[k]=(count[k]||0)+v.count[k]
    weight[k]=(weight[k]||0)+v.weight[k]
   }
   const drops=rows.filter(p=>p.drop&&p.drop<=d)
   for(const p of drops)trigger[p.trigger]=(trigger[p.trigger]||0)+1
   const reached=Object.fromEntries(levels.map(k=>[k,rows.filter(p=>p.times[k]<=d).length]))
   const faded=rows.filter(p=>p.fade&&p.fade<=d)
   result.dates[d]={fadePct:round(100*faded.length/n),fadeDay:quant(faded.map(p=>p.fade)),stats,count,weight,trigger,reached,dropPct:round(100*drops.length/n),dropDay:quant(drops.map(p=>p.drop))}
  }
  const recovery=rows.flatMap(p=>p.recovery||[])
  const gaps=rows.filter(p=>p.dailyHQ&&all[p.id-p.id%8+4]?.dailyHQ).map(p=>Math.max(...p.dailyHQ.map((l,j)=>all[p.id-p.id%8+4].dailyHQ[j]-l)))
  result.raidRecovery={hours:quant(recovery),observed:recovery.length,pending:rows.reduce((n,p)=>n+(p.pending||0),0)}
  result.gap={peak:gaps.length?Math.max(...gaps):null,six:gaps.filter(n=>n>=6).length}
  result.finish=Object.fromEntries(levels.map(k=>[k,quant(rows.map(p=>p.times[k]??Infinity))]))
  result.unfinished=rows.filter(p=>!p.times[30]).length
  if(!process.env.SUMMARY_ONLY)writeFileSync('sim-results/group-'+i+'.json',JSON.stringify(result)+'\n')
  groups.push(result)
 }
 if(process.env.SUMMARY_ONLY)return groups
 const sha=['engine','region'].map(k=>createHash('sha256').update(readFileSync('domain/'+k+'.mjs')).digest('hex'))
 const metric=(g,k,d=days)=>g?.dates[d]?.stats[g.columns.indexOf(k)]||[0,0]
 const fmt=(g,k,d)=>pair(metric(g,k,d))
 const md=[],line=(...args)=>md.push(...args,'')
 function table(head,rows){
  line('| '+head.join(' | ')+' |','|'+head.map(()=>'---').join('|')+'|',...rows.map(row=>'| '+row.join(' | ')+' |'))
 }
 const [cas,normal,free,small,donor,critic,fade,farm]=groups
 const med=(g,k)=>+metric(g,k)[0].toFixed(1)
 const goal=(g,k)=>g?pair(g.finish[k]):'—'
 
 const hit=(g,k)=>g.dates[days].reached[k]
 line('# Alliance Battle · экономика за '+days+' дней')
 line(`${players} игроков · seed ${seed} · режим запуска без витрины · продолжение до ${limit} суток`)

 const before=JSON.parse(readFileSync(new URL('./before14.json',import.meta.url)))
 const num=n=>n==null?'—':+n.toFixed(2)
 const change=(a,b)=>num(a)+' → '+num(b)
 const current=g=>g.dates[days]
 if(groups.length===8){
  const cohort=groups.filter(g=>g!==fade)
  const avg=cohort.reduce((s,g)=>s+current(g).fadePct,0)/7
  const paid=med(donor,'paid'),spent=med(donor,'spent.tokens')
  line('## Куну · №13 → №14',
   'Штаб 10 у обычного за '+num(normal.finish[10][0])+' дня при цели до 3, у активного за '+num(free.finish[10][0])+' при цели до 2.',
   'Штаб 30 у активного за '+num(free.finish[30][0])+' дня (цель 150–180), у донатера за '+num(donor.finish[30][0])+' (90–115). Простой после обучения '+med(free,'postPct')+'% и '+med(donor,'postPct')+'% при цели до 30%.',
   'Средний уход без бросающих '+num(avg)+'% при цели до 40%. Выше 70% — '+(cohort.filter(g=>current(g).fadePct>70).map(g=>g.name).join(', ')||'никто')+'.',
   'Расход донатера '+spent+' при покупке '+paid+'. Если сначала списывать бесплатные, оценка по медианам составляет '+num(100*Math.max(0,spent-med(donor,'earn.tokens'))/(paid||1))+'% оплаченных при цели 85%. После штаба 30 модель продолжает развивать инфраструктуру, склад и войска. Это также влияет на простой.')
  table(['Группа','Штаб 10, дни','Штаб 30, дни','Простой, %','Потери добычи, %','Списано жетонов','Уход, %'],groups.map((g,i)=>[g.name,...[g.finish[10][0],g.finish[30][0],med(g,'postPct'),med(g,'lostPct'),med(g,'spent.tokens'),current(g).fadePct].map((v,j)=>change(before[i][j],v))]))
 }
 line('## Сроки и критерии')
 line('В ячейках медиана / P90 по ближайшему рангу. Для сроков P90 означает, что не менее 90% достигли цели к этому времени. Для уровней и запасов это верхний квантиль. Отсчёт от 00:00 UTC, дроби в сутках. Недостигнутые цели идут в конец ряда как бесконечность, прочерк означает недоступный квантиль.')
 table(['Группа','N',...levels.map(l=>l==='vip10'?'VIP 10':'Ур. '+l),'Штаб 30 к срезу','Нет к концу продолжения'],groups.map(g=>[g.name,g.n,...levels.map(k=>goal(g,k)),hit(g,30),g.unfinished]))
 line('Квантиль сроков на любом промежуточном срезе равен числу из таблицы, если оно уже наступило. Иначе это прочерк. Точное число достигших каждой цели по дням есть в reached, квантиль в time.*. Уход по баллам не прерывает траекторию. У бросающего после контрольного возвращения нет следующих визитов, поэтому после окончания очереди его штаб уже не изменится.')
 line('## Где теряется время')
 table(['Группа','Стройка вне входа, ч','Нет средств, ч','Требования, ч','После обучения, %','Найм вне входа, ч','Лимит, ч','Бюджет, ч','Лаб. закрыта, ч','Узлов previous'],groups.map(g=>[g.name,...['builder.offline','builder.funds','builder.requirements','postPct','hire.offline','hire.full','hire.budget','lab.lock','locked.previous'].map(k=>fmt(g,k))]))
 line('Простой строителя измерен в часах свободных мест очереди, включая второе место. Знаменатель учитывает временного строителя. После обучения считаем от получения последней учебной награды до среза, включая ночь. Если обучение не окончено, postSlots равен нулю и postPct закодирован нулём. Причина относится к последней попытке, завершение работы между сессиями переводит очередь в ожидание входа. Для найма измеряем военкомат, включая время его улучшения. Лабораторию считаем с момента постройки, в простой входят её улучшения и резерв бюджета. previous включает все закрытые предыдущим узлом или рядом.')
 line('## Деньги, армия и возвращение')
 table(['Группа','Бесплатные жетоны','Оплачено','Списано','Остаток','Экспедиции / план¹','Патрули','Победы над охраной','Налёты','Восстановление²'],groups.map(g=>[g.name,...['earn.tokens','paid','spent.tokens','tokens'].map(k=>fmt(g,k)),med(g,'trips')+' / '+med(g,'planned'),...['patrols','wins','raids','restore'].map(k=>fmt(g,k))]))
 line('¹ Только здесь две медианы — факт и план. Патруль тоже считается экспедицией. Победы над охраной исключают пустые точки. ² Сумма фактически списанных ресурсов на лечение и замену погибших по числу мест, с момента потери и без пересчёта ценности разных типов ресурсов. Это включает вылазки и налёты. Состав замены может отличаться от погибшего.')
 if(fade)line(`У бросающего до контрольного входа проходит ${fmt(fade,'returnGap')} ч. Он видит штаб ${fmt(fade,'returnHQ')} и недополучает ${fmt(fade,'returnLost')} единиц добычи с конца последнего дня с визитами. Далее добыча доходит до потолка, награды за пропуски не забираются.`)
 line('## Жалобы и условный уход')
 table(['Группа','Выше порога, %','День среди ушедших','Последняя жалоба и число игроков'],groups.map(g=>{
  const a=g.dates[days]
  return [g.name,a.dropPct,pair(a.dropDay),order(a.trigger).map(([k,n])=>rules[k][0]+' '+n).join(' · ')||'—']
 }))
 line('В таблице выше и групповых срезах действует старое правило. Одна запись каждого вида за день. Баллы накапливаются без затухания. Первый день со счётом строго выше 100 считается риском ухода. У придирчивого предел 50 и половина числовых порогов для длительности, потерь, VIP, числа щитов и разрыва с донатером. Бинарные условия одинаковы. Последний повод не обязательно главная причина. Чем длиннее наблюдение, тем чаще пересекается порог. Баллы нельзя читать как прогноз реального оттока.')
 table(['Код','Жалоба','Вес','Правило'],Object.entries(rules).map(([k,row])=>[k,...row]))
 line('## Срезы по группам')
 line('Показатели накоплены с запуска, кроме уровней и остатков. В каждой строке пары P50 / P90. Часы стройки и найма — простой. Добыча — потерянная доля в процентах. Склад ограничивает производство, награды в рюкзаке учитываются отдельно. Топы содержат до десяти ненулевых категорий по всей группе, далее идёт сумма баллов по категориям.')
 for(const g of groups){
  const end=g.dates[days]
  line('### '+g.name+' · '+g.n)
  const byDay=keys=>dates.map(d=>[d,...keys.map(k=>fmt(g,k,d))])
  table(['День','Штаб','VIP','Стройка, ч','%','Найм, ч','%','Потеря, %','Наука, ур.','Лаб., ч','Ушли, %'],byDay(['hq','vip','idle','idlePct','hireIdle','hirePct','lostPct','tech','labIdle']).map(r=>[...r,g.dates[r[0]].dropPct]))
  table(['День','Нанято','Погибло','Вылечено','Цена замены и лечения','Жетоны получены¹','Потрачены','Предметы получены','Использованы','Остались'],byDay(['hired','dead','healed','restore','earn.tokens','spent.tokens','gotItems','usedItems','bagItems']))
  line('¹ Без платежей. Предметы — ускорители, щиты и строитель, без стопок сырья и жетонов.')
  table(['Ресурс','В запас поступило','Стройка','Найм','Лечение','Наука','Ограбления','Потеря добычи','Лежит в рюкзаке'],['fuel','energy','food','steel'].map((r,i)=>[['Топливо','Энергия','Еда','Сталь'][i],...['earn','build','hire','heal','study','loot','lost','bag'].map(k=>fmt(g,k+'.'+r))]))
  line('**По числу случаев** — '+top(end.count),'**По баллам** — '+top(end.weight))
  const stalls=g.columns.filter(k=>k.startsWith('short.')).map(k=>[k.slice(6),med(g,k)]).sort((a,b)=>b[1]-a[1]).filter(x=>x[1]).slice(0,3)
  if(stalls.length)line('Чаще всего не хватало ресурсов на следующие здания (медиана попыток) — '+stalls.map(x=>x.join(' × ')).join(', ')+'.')
 }
 line('## Расходы жетонов и остатки')
 table(['Группа','На стройку¹','На сырьё¹','На щиты¹','Ускорители марша 1 мин','Дни с потерями','Недополучено'],groups.map(g=>{
  const costs=['build:','resource','shield:'].map(kind=>{
   const keys=g.columns.filter(k=>kind==='resource'?/^shop[.](fuel|energy|food)[.]/.test(k):k.startsWith('shop.'+kind))
   return pair(quant(all.filter(p=>names[p.id%8]===g.name).map(p=>keys.reduce((a,k)=>a+(p.snap[days][k]||0),0))))
  })
  return [g.name,...costs,...['bag.march:60','overflowDays','lost'].map(k=>fmt(g,k))]
 }))
 line('¹ В жетонах. Накопление ускорителей марша связано с выбором бота и само по себе не доказывает бесполезность предметов.')
 line('## Допущения и границы')
 line(
 '- Node, локальные часы с 1 января 2026 UTC. Сброс дня выполняет движок по Киеву. В worker выключен SHOWCASE, новый migrate без демо. Точные окончания, цены, лимиты и награды даёт движок. Переходы идут по входам, таймерам и границам суток. Формулы дохода и боя не заменялись.',
 '- Группы распределены по остатку ID от деления на восемь. Внутри восьмёрки совпадают начальные последовательности случайных чисел. Визиты равномерно с 05 до 19 UTC со сдвигом 0–30 минут, сессия до 6 минут с ожиданием коротких работ. Казуал 2 входа без карты и трат, обычный и малый донат 4 и одна вылазка, остальные 6–8 и две вылазки. Бросающий после трёх дней пропускает день с вероятностью 25%, 50%, 75%, затем 100%, возвращается на 14-й день и перестаёт входить.',
 '- Всем доступны ежедневный вход, сбор и выполненные цели. Активным моделируется вступление после постройки альянса, одна помощь за визит и 2–8 немедленных ответов союзников на стройку через help. Придирчивый повторяет действия активного. Обычный копит жетоны. Активные и малый донат покупают ускорители стройки по остатку таймера и средствам, до 12 применений к новой работе. Малый получает 500 один раз. Донатеру начисляется 3 000 в дни 1, 8, 15, 22, 29 и каждые 14 дней далее. Он также берёт малые пакеты при дефиците и проверяет часовой щит каждые две недели. Денежных операций нет.',
 '- Порядок общий. По три производителя на ресурс, кухня 2, альянс и госпиталь, по одному основному производителю до уровня штаба минус два с пределом 15. Затем штаб и его требования, бак и склад по цене, подготовка следующего уровня, улучшения производства и армии. На стройку расходуются предметы по необходимости. VIP определяется тратами. Нет перестановок, PvP по инициативе бота, турелей, техники, авиации, бункерных резервов или торговли.',
 '- Бюджеты найма и науки пополняются на 13% потенциальной еды и 6% энергии, пределы 30 000 и 100 000, старт 500 и 0. Это ограничения поведения, все платежи идут из настоящего запаса. До 20 бойцов за заказ, сначала стрелки, затем медики и последний доступный немедицинский тип. Лечат при наличии еды и госпиталя. Исследуется первый доступный по средствам узел. Маршевые и научные ускорители не расходуются, их остаток отражает стратегию бота.',
 '- У каждого отдельный createRegion с реальной охраной и доставкой, без конкуренции людей. Цель — ближайшая свободная точка своего сектора. До 95 / 220 / 480 бойцов по секторам отправляется патруль до шести одного типа, иначе весь доступный отряд. При отсутствии бойцов попытка переносится в пределах дня. Это агрессивный сценарий с потерями даже при слабой армии. Статистика не предсказывает поведение осторожного игрока.',
 '- После трёх итераций устранено ещё одно условие недоступности ежедневной науки. На лаборатории 1–4 задание не выдаётся. На уровнях 5+ нужен открытый узел либо завершение текущей работы в этот день по Киеву. Контрольный прогон повторён без изменения коэффициентов.',
 '- Жертва не обновляет щит. С четвёртого дня через 1–2 дня в 04 UTC вызывается defend. Атакуют минимум 100 стрелков с расчётной атакой в 1,5 раза выше сопротивления, БМ для антифарма задана как 1,3 БМ жертвы. Нападающий внешний, без экономики и времени пути. Остальные группы не подвергаются налётам. Щиты у них показывают расход, но не эффект защиты.',
 '- Потеря добычи равна возможной выработке из view за интервал минус фактический прирост без доставок. Не включает урезанный груз карты, рюкзак и ограбления. Поступления отражают доступный запас без стартового остатка. Расход на восстановление пересекается с наймом и лечением. Пары квантилей по статьям не складываются. Нули для отсутствующих событий. Дни условного ухода считаются только до основного среза.')
 line('## Как повторить')
 line('~~~sh',`node tools/sim/run.mjs --players ${players} --days ${days} --seed ${seed}`+(limit===720?'':' --limit '+limit),'~~~')
 line('GitHub Actions → Economy simulation → Run workflow. Запуск только вручную. Для журналов отдельных игроков локально задайте KEEP_LOGS=1. Параметр --workers меняет параллельность. Для проверки редких задержек можно увеличить --limit.')
 line('В [sim-results](sim-results) по одному JSON на группу. В dates[день].stats пары соответствуют columns. В players идут ID, сроки из levels, последний штаб, день остановки, день ухода, причина и день ухода с затуханием. null означает отсутствие события. В dates находятся reached, count и weight, суммы по группе. Префиксы earn, spent, shop, loot, restore — приход, расход, покупки, грабёж и замена. got, used, bag — получено, использовано и осталось по предметам. short — неудачные попытки стройки, locked — число узлов по виду ограничения. Подробные журналы сохраняют снимки и дневные события включая парные жалобы.')
 line('SHA-256 исходных модулей engine и region соответственно — '+sha.join(' и ')+'.')
 writeFileSync('SIM-REPORT.md',md.join('\n'))
}
