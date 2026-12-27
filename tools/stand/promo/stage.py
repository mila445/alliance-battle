import sys,json,os;sys.path.insert(0,'/home/claude/dev/promo')
from cam import *
import cam
PORT=int(os.environ.get('PORT','8080'))
_d,_a=cam.dev,cam.api
dev=lambda c,g='player0001':_d(c,g,PORT)
api=lambda g,**a:_a(g,PORT,**a)
# Радиус базы 30 штаба и заготовки соседей
G=['player000%d'%i for i in range(1,8)]
ORDER=['warehouse','tank:0','pump:0','wind:0','kitchen:0','voenkomat:0','barracks:0','clan','bunker:0','intel','hospital','research','factory:0','range:0','hangar:0','airfield:0','pump:1','wind:1','kitchen:1','pump:2','wind:2','kitchen:2','factory:1','voenkomat:1','barracks:1','tank:1','airfield:1','hangar:1','pump:3','wind:3','kitchen:3','bunker:1','range:1']
def layout(l,guest,name,seed=0,fence=40):
    r=api(guest,op='state',map=True)['state']
    code="""
const C=E.CONFIG,l=%d,keys=%s,F={'tank:0':'tank','voenkomat:0':'voenkomat','barracks:0':'barracks','bunker:0':'bunker','factory:0':'factory','range:0':'range','hangar:0':'hangar','airfield:0':'airfield'};
s.sites.hq.l=l;s.sites.hq.x=0;s.sites.hq.z=0;const hq=s.sites.hq;s.sites={hq};s.name=%s;s.tgName=null;
const R=l>=10?5:l>=5?4:3,bl=new Set(C.blocked);const free=[];
for(let x=-R+.5;x<R;x++)for(let z=-R+.5;z<R;z++)if(Math.max(Math.abs(x),Math.abs(z))>1&&(Math.floor(x)+Math.floor(z)+20)%%2===0&&!bl.has([x-.5,z-.5].join(',')))free.push([x,z]);
const spread=free.map(p=>[p,Math.max(Math.abs(p[0]),Math.abs(p[1]))]).sort((a,b)=>a[1]-b[1]||Math.atan2(a[0][1],a[0][0])-Math.atan2(b[0][1],b[0][0])).map(p=>p[0]);
let i=0;for(const k0 of keys){const [b,n=0]=k0.split(':'),need=C.unlock[b]?.[+n];if(need==null||need>l||l===1&&(+n>0||b==='clan'))continue;const k=C.unlock[b].length>1&&['pump','wind','kitchen'].includes(b)?b+':'+n:(+n?b+':'+n:b);const p=spread[i++];if(!p)break;s.sites[k]={k,l:Math.min(l,30),x:p[0],z:p[1],r:0}}
s.jobs=[];s.coach={skip:true};s.newbie=false;s.shield=0;s.spent=%d;s.tokens=5000;for(const r in s.res)s.res[r]=90000;
s.army=l>9?{rifle:900,shield:300,mg:200,sniper:120,mortar:60,night:150,'10474':20,'10465':12,'10744':5}:{rifle:30};
s.turrets=l>=15?[l,l,l,l]:l>=4?[l,l,0,0]:[0,0,0,0];s.towerAt=[0,10,20,30];s.fence=l>=4?[...Array(40).keys()].filter(n=>![0,10,20,30].some((q,j)=>s.turrets[j]>0&&q===n)).slice(0,%d):[];
return [R,Object.keys(s.sites).length,i,free.length]"""%(l,json.dumps(ORDER),json.dumps(name),{'Командир':1500,'Сокол':300,'Рысь':60,'Барс':900,'Вихрь':0,'Мороз':2500,'Танкист':120}.get(name,0),fence)
    return dev(code,guest)

def world():
    return dev("""const q=objects.get('region:base2').ctx.storage.sql,me=q.exec("SELECT * FROM bases WHERE name='Командир'").toArray()[0];
const at=[[18,-9],[-17,-12],[-18,10],[15,14],[-3,22],[2,-23],[30,3]],names=['Сокол','Рысь','Барс','Вихрь','Мороз','Танкист'];
q.exec('UPDATE bases SET x=?,y=? WHERE name=?',me.x,me.y,'Командир');
names.forEach((n,i)=>q.exec('UPDATE bases SET x=?,y=? WHERE name=?',me.x+at[i][0],me.y+at[i][1],n));
const pts=[[11,2],[-10,-1],[7,-12],[-10,18],[27,-3],[-27,0],[14,-22],[-9,-23]];
const sites=q.exec("SELECT id,type FROM sites WHERE tier=3 ORDER BY type").toArray();
const pick=[];for(const t of ['energy','fuel','steel','tokens','food','energy','fuel','food']){const i=sites.findIndex(s=>s.type===t);if(i>=0)pick.push(sites.splice(i,1)[0])}
if(me.x<34||me.y<34||me.x>166||me.y>166){me.x=48;me.y=140;q.exec('UPDATE bases SET x=?,y=? WHERE name=?',me.x,me.y,'Командир');names.forEach((n,i)=>q.exec('UPDATE bases SET x=?,y=? WHERE name=?',me.x+at[i][0],me.y+at[i][1],n))}pick.forEach((p,i)=>q.exec('UPDATE sites SET x=?,y=? WHERE id=?',me.x+pts[i][0],me.y+pts[i][1],p.id));
sites.forEach((p,i)=>q.exec('UPDATE sites SET x=?,y=? WHERE id=?',me.x+(i%2?-1:1)*(30+i*3),me.y+(i%3-1)*28,p.id));
return {me:[me.x,me.y,me.tier],size:q.exec('SELECT size FROM land').toArray(),pick,north:q.exec('SELECT * FROM north').toArray()}""")
if __name__=='__main__':
    for g,l,n in zip(G,[30,25,28,26,30,24,29],['Командир','Сокол','Рысь','Барс','Вихрь','Мороз','Танкист']):print(n,layout(l,g,n));api(g,op='state',map=True)
    print(world()['me']);dev('E.CONFIG.map.secPerCoord=3.6;return 1')
