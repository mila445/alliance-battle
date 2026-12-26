// Какие гирлянды на какой постройке карты. Крыши находит garland.js, остальное поставлено руками по размерам моделей.
import {still,eaves,coil,tones} from './garland.js';
const {sin,cos,abs,PI}=Math;
const ring=(x,z,r,y,n=8)=>({tier:0,closed:true,line:[...Array(n)].map((_,i)=>[x+r*cos(i*2*PI/n+PI/n),y,z+r*sin(i*2*PI/n+PI/n)])});
const rect=(x,z,w,d,y)=>({tier:0,closed:true,line:[[-1,1],[1,1],[1,-1],[-1,-1]].map(([a,b])=>[x+a*w/2,y,z+b*d/2])});
const line=(taut,...p)=>({tier:0,taut,line:p});
const roof=(sites,type,low)=>eaves(still(sites.form(type,1),a=>a>0),{tiers:1,low});
const SITE={
 // Крыши баков и будка.
 fuel:()=>[ring(-1.14,-1.35,.78,2.86),ring(.37,-1.35,.69,2.57),rect(-1.69,.47,.56,.72,.96)],
 // Нити вьются по мачтам ветряков и перекинуты между ними.
 energy:s=>[coil(-1.16,-1.19,.33,.17,1,3.25,4),coil(1.13,-1.19,.33,.17,1,2.6,3),line(false,[-1.16,3.2,-1.32],[1.13,2.56,-1.32]),...roof(s,'energy',.6)],
 food:s=>roof(s,'food',.6),
 // Зубцы крыши, площадка печи и кран.
 steel:()=>[line(true,...[0,1,2].flatMap(i=>[[-2.046+i*.744,1.72,1.12],[-1.488+i*.744,2.15,1.12]]),[.19,1.72,1.12]),ring(.629,-1.198,.8,2.02),line(false,[.43,1.72,.71],[1.978,1.72,.71])],
 tokens:s=>roof(s,'tokens',.6)
};
function fort(forts,rank){
 const wall=eaves(still(forts.form(rank,1),a=>a>1&&a<6),{tiers:1,low:.7}),top=1.62+rank*.135+.46;
 const deck=[...Array(7)].map((_,i)=>{const u=i/3-1;return [u*1.22,top,.33-.43*abs(u)**2.6]});
 return [...wall,{tier:0,closed:true,line:[...deck,[1.24,top,-.8],[1.24,top,-1.76],[0,top,-1.76],[-1.24,top,-1.76],[-1.24,top,-.8]]}];
}
export function festive(lamps,forts,sites,p,rank,x,y,z,scale){
 const o={step:p.l?.4:.29,tone:()=>tones.party};
 if(p.l)lamps.show('f'+rank,()=>fort(forts,rank),o,x,y,z,scale);
 else if(SITE[p.type])lamps.show(p.type,()=>SITE[p.type](sites),o,x,y,z,scale);
}
