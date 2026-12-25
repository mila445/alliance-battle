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
// n — сколько бойцов: крупно сумма за всех, мелко за одного. Без n — значения одного бойца с прибавкой исследований.
export function chips(u,s,{fmt,tr},n=0){
 const [atk,cargo,def]=s.estimate?.units?.[u.id]||[u.stats[0],u.stats[2],u.stats[1]],plus=s.percent?.[u.kind]||[0,0,0];
 if(n>1){
  const all=(k,v,title)=>v?chip(k,fmt(Math.round(v*n)),title,fmt(v)+' '+tr('за 1')):'';
  return '<div class="stats total">'+all('attack',atk,tr('Атака'))+all('armor',def,tr('Защита'))+all('cargo',cargo,tr('Груз'))+(u.stats[3]?chip('march','+'+fmt(u.stats[3]),tr('Скорость марша')):'')+all('scout',u.scout,tr('Разведка'))+all('heal',u.med?u.healing:0,tr('Лечение'))+'</div>';
 }
 const p=n=>n?'+'+n+'%':'';
 return '<div class="stats">'+(atk?chip('attack',fmt(atk),tr('Атака'),p(plus[0])):'')+(def?chip('armor',fmt(def),tr('Защита'),p(plus[1])):'')+(cargo?chip('cargo',fmt(cargo),tr('Груз'),p(plus[2])):'')+
  (u.stats[3]?chip('march','+'+fmt(u.stats[3]),tr('Скорость марша')):'')+(u.scout?chip('scout',fmt(u.scout),tr('Разведка'),u.id==='cmdstealth'?'+2,5%':''):'')+(u.med?chip('heal',fmt(u.healing),tr('Лечение')):'')+'</div>';
}
// Доля бойцов этого вида во всей армии на базе.
export function shares(u,s,{tr}){
 const n=s.army[u.id]||0;if(!n)return '';
 const e=s.estimate?.units?.[u.id];if(!e)return '';
 const scouts=s.roster.reduce((a,x)=>a+(x.scout||0)*(s.army[x.id]||0),0);
 const list=[['attack',e[0]*n,s.stats[0],tr('Атака')],['armor',e[2]*n,s.stats[1],tr('Защита')],['cargo',e[1]*n,s.stats[2],tr('Груз')],['scout',(u.scout||0)*n,scouts,tr('Разведка')]].filter(([,v,total])=>v>0&&total>0);
 if(!list.length)return '';
 return '<div class="shares"><small>'+tr('Вклад в армию')+'</small>'+list.map(([k,v,total,title])=>{const p=Math.min(100,v/total*100);return '<span class="'+k+'" title="'+title+'">'+statIcon(k)+'<i><u style="width:'+p.toFixed(1)+'%"></u></i><b>'+(p<1?'<1':Math.round(p))+'%</b></span>'}).join('')+'</div>';
}
