// Сила бойца значками: атака, защита, груз, марш, разведка, лечение. Числа приходят с сервера уже с исследованиями.
const shapes={
 attack:'<path d="M3 2L7 3L16 13L18 11L20 13L18 15L21 19L19 21L15 18L13 20L11 18L13 16L3 7Z"/><path d="M21 2L17 3L13.500 7L16 9.700L21 6ZM8 13L4 17L3 21L7 20L10.500 16Z"/>',
 armor:'<path d="M12 1L21 4V11Q21 19 12 23Q3 19 3 11V4Z"/>',
 cargo:'<path d="M12 1L22 6V17L12 23L2 17V6ZM4.500 7.500L12 11.500L19.500 7.500M12 11.500V21"/>',
 march:'<path d="M3 4H8L15 12L8 20H3L10 12ZM11 4H16L23 12L16 20H11L18 12Z"/>',
 scout:'<path d="M12 9A3 3 0 1 1 12 15A3 3 0 1 1 12 9ZM12 4Q20 4 23 12Q20 20 12 20Q4 20 1 12Q4 4 12 4ZM12 6.500A5.500 5.500 0 1 0 12 17.500A5.500 5.500 0 1 0 12 6.500Z" fill-rule="evenodd"/>',
 heal:'<path d="M9 2H15V9H22V15H15V22H9V15H2V9H9Z"/>'
};
export const statIcon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24">'+shapes[k]+'</svg>';
const chip=(k,value,title,extra='')=>'<i class="stat '+k+'" title="'+title+'" aria-label="'+title+' '+value+'">'+statIcon(k)+'<b>'+value+'</b>'+(extra?'<small>'+extra+'</small>':'')+'</i>';
// Во сколько раз больше обычного груза увозят с этой точки: там отряд ходит за сырьём несколько раз. Слиток и жетон тяжёлые: там множитель меньше единицы.
export const trips=(s,p)=>{const w=s.estimate?.weight?.[p?.type];return !p?.type?1:w?1/w[p.tier-1]:s.estimate?.haul?.[p.tier-1]||1};
const down=n=>Math.floor(n+1e-6);
// Меньше десяти — с десятой долей: «один стрелок увезёт 1,8 жетона» понятнее нуля.
const fine=(n,fmt)=>n>=10||Math.abs(n-Math.round(n))<.05?fmt(Math.round(n)>n?down(n+.05):down(n)):(Math.max(.1,Math.floor(n*10+1e-6)/10)).toFixed(1).replace('.',',');
// Памятка на карточке: сколько увезёт один такой боец с каждого яруса, со сталью и при налёте на игрока.
export function carryNote(u,s,{fmt,tr}){
 const each=s.estimate?.units?.[u.id]?.[1],haul=s.estimate?.haul;if(u.scout||each==null||!haul)return '';
 if(!each)return '<p class="carryNone">'+statIcon('cargo')+tr('Добычу не возит')+'</p>';
 const cell=(title,n)=>'<span><small>'+title+'</small><b>'+fine(n,fmt)+'</b></span>';
 return '<div class="carry"><p>'+statIcon('cargo')+tr('Сколько увезёт один с точки')+'</p><div>'+[['Сырьё',...haul],...['steel','tokens'].map(r=>[r==='steel'?'Сталь':'Жетоны',...(s.estimate.weight?.[r]||[]).map(w=>1/w)])].map(([title,...ks])=>'<em>'+tr(title)+'</em>'+ks.map((k,i)=>cell(tr('Ярус')+' '+(i+1),each*k)).join('')).join('')+'</div><p>'+tr('Налёт на базу')+' <b>'+fmt(down(each))+'</b></p></div>';
}
// n — сколько бойцов: крупно сумма за всех, мелко за одного. Без n — значения одного бойца с прибавкой исследований.
// site — точка, на которую идут: тогда груз сразу с учётом ходок. На жетонах и стали — сколько штук увезут.
export function chips(u,s,{fmt,tr},n=0,site=null){
 const [atk,base,def]=s.estimate?.units?.[u.id]||[u.stats[0],u.stats[2],u.stats[1]],cargo=base*(site&&trips(s,site)||1),load=!u.scout&&!u.med?0:null,plus=s.percent?.[u.kind]||[0,0,0];
 if(n>1){
  const all=(k,v,title)=>v?chip(k,fmt(Math.round(v*n)),title,fmt(v)+' '+tr('за 1')):'';
  return '<div class="stats total">'+all('attack',atk,tr('Атака'))+all('armor',def,tr('Защита'))+(cargo?chip('cargo',fmt(down(cargo*n)),tr('Груз'),fine(cargo,fmt)+' '+tr('за 1')):load===0?chip('cargo','0',tr('Добычу не возит')):'')+(u.stats[3]?chip('march','+'+fmt(u.stats[3]),tr('Скорость марша')):'')+all('scout',u.scout,tr('Разведка'))+all('heal',u.med?u.healing:0,tr('Лечение'))+'</div>';
 }
 const p=n=>n?'+'+n+'%':'';
 return '<div class="stats">'+(atk?chip('attack',fmt(atk),tr('Атака'),p(plus[0])):'')+(def?chip('armor',fmt(def),tr('Защита'),p(plus[1])):'')+(cargo?chip('cargo',fine(cargo,fmt),tr('Груз'),p(plus[2])):load===0?chip('cargo','0',tr('Добычу не возит')):'')+
  (u.stats[3]?chip('march','+'+fmt(u.stats[3]),tr('Скорость марша')):'')+(u.scout?chip('scout',fmt(u.scout),tr('Разведка'),u.id==='cmdstealth'?'+2,5%':''):'')+(u.med?chip('heal',fmt(u.healing),tr('Лечение')):'')+'</div>';
}
// Карточка войск в штабе: портрет с числом, рядом сумма за всех, цена одного бойца и доля во всей армии, снизу — где кто находится.
export function muster(u,s,{fmt,tr,picture},note=''){
 const n=s.army[u.id]||0,k=Math.max(1,n),[atk,cargo,def]=s.estimate?.units?.[u.id]||[u.stats[0],u.stats[2],u.stats[1]];
 const scouts=s.roster.reduce((a,x)=>a+(x.scout||0)*(s.army[x.id]||0),0),away=s.marches.reduce((a,m)=>a+(m.enemy?0:m.army?.[u.id]||0),0);
 const rows=[['attack',atk,s.stats[0],tr('Атака')],['armor',def,s.stats[1],tr('Защита')],['cargo',cargo,s.stats[2],tr('Груз')],['scout',u.scout||0,scouts,tr('Разведка')],['heal',u.med?u.healing:0,0,tr('Лечение')]].filter(([,v])=>v>0).map(([key,v,total,title])=>{
  const part=n&&total?Math.min(100,v*n/total*100):0;
  return '<div class="force-row '+key+'">'+statIcon(key)+'<span>'+title+'</span><b>'+fmt(Math.round(v*k))+'</b><small>'+(n>1?fmt(v)+' '+tr('за 1'):'')+'</small>'+(total?'<i title="'+tr('Вклад в армию')+'"><u style="width:'+part.toFixed(1)+'%"></u></i><em>'+(part>0&&part<1?'<1':Math.round(part))+'%</em>':'')+'</div>';
 }).join('')+(u.stats[3]?'<div class="force-row march">'+statIcon('march')+'<span>'+tr('Скорость марша')+'</span><b>+'+fmt(u.stats[3])+'</b></div>':'');
 const cell=(title,v,cls)=>'<span class="'+cls+(v?'':' none')+'"><b>'+fmt(v)+'</b>'+title+'</span>';
 return '<article class="rankCard"><div class="rankFace"><img loading="lazy" decoding="async" src="'+picture(u)+'" alt=""><b>×'+fmt(n)+'</b></div><div class="rankInfo"><h4>'+tr(u.name)+'</h4>'+rows+'</div>'+
  '<div class="rankWhere">'+cell(tr('В строю'),n,'home')+cell(tr('Бункер'),s.safe.army[u.id]||0,'safe')+cell(tr(u.commander?'Погиб':'Ранено'),s.wounded[u.id]||0,'hurtCell')+cell(tr('В походе'),away,'away')+'</div>'+carryNote(u,s,{fmt,tr})+note+'</article>';
}
