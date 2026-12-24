// Decode controls up front and fetch each building on first use.
function savedLevel(key,fallback){
 try{
  const value=localStorage.getItem('ab_'+key);
  if(value!==null&&+value>=0&&+value<=100)return +value;
 }catch{}
 return fallback;
}
const fx=savedLevel('fx',80);
export const volume={music:savedLevel('music',72),fx,ui:savedLevel('ui',fx),voice:savedLevel('voice',70)};
// Записанные фразы командира: audio/voice/<язык>/<ключ>.mp3. Без записи фраза показывается только текстом.
export const voiced=Object.fromEntries(['ru','uk','en'].map(l=>[l,'hello goods build1 build2 build3 wait train reward1 reward2 shut hire1 hire2 hire3 hire4 map1 map2 map3 map4 map5 hq1 hq2 kitchen1 kitchen2 warehouse1 warehouse2 clan1 clan2 u3 u4 u5 u7 u10 u20 bag shop1 shop2 shop3 hospital research intel factory hangar bunker barracks clan army login tasks strike calm full hurt point loot join mates allies aid pump wind tank spy medic hqs kitchen warehouse voenkomat range airfield rank shields scan mg sniper mortar night armor truck tanks besttank evac plane kaban heli titan airmed u15 u25 u30 bye built raid won lost held robbed home studied'.split(' ')]));
// Записи, пришедшие не на всех языках сразу.
voiced.en.push('invite');
const ui=new Set('click tick open close maximize menu confirmation error reward token'.split(' '));
const cues=['finish','build','hire','march','win','lose','raid'];
const buses={};
export function setVolume(k,v){
 if(!Object.hasOwn(volume,k))return;
 volume[k]=Math.max(0,Math.min(100,+v));
 try{localStorage.setItem('ab_'+k,volume[k])}catch{}
 if(buses[k])buses[k].gain.setTargetAtTime(volume[k]/100,context.currentTime,.01);
}
let context,master,welcomed=false,ready=false;
export let audible=true;
try{audible=localStorage.getItem('ab_sound')!=='off'}catch{}
const cache=new Map(),playing=new Set();
function prepare(key){
 if(!cache.has(key)){
  const clip=fetch(new URL('../audio/'+key+'.mp3',import.meta.url))
   .then(r=>{if(!r.ok)throw Error(key);return r.arrayBuffer()})
   .then(bytes=>context.decodeAudioData(bytes))
   .catch(()=>{cache.delete(key);return null});
  cache.set(key,clip);
 }
 return cache.get(key);
}
let breeze,epoch=0,siteRequest=0;
const levels={wind:.06,intro:.6,tick:.3,click:.5,open:.5,close:.5,menu:.5,error:.55,confirmation:.5,maximize:.7,reward:.7,token:.8,gun:.4,raid:.6,win:.8};
export async function sound(key){
 if(!key||(key==='wind'&&breeze))return;
 const loop=key==='wind',music=loop||key==='intro',isUI=ui.has(key);
 const site=!music&&!isUI&&!cues.includes(key);
 if(site||key==='close'||key==='open')siteRequest++;
 const request=siteRequest,session=epoch;
 if(!audible||!context||context.state!=='running'||document.hidden)return;
 const clip=await prepare(key);
 if(session!==epoch||(site&&request!==siteRequest)||(loop&&breeze)||!clip||!audible||document.hidden||context.state!=='running')return;
 if(!loop&&playing.size>=5){
  const oldest=playing.values().next().value;
  playing.delete(oldest);oldest.stop();
 }
 const player=context.createBufferSource(),gain=context.createGain();
 player.buffer=clip;
 player.loop=loop;
 gain.gain.value=levels[key]??(isUI ? .56 : .9);
 player.connect(gain).connect(buses[music?'music':isUI?'ui':'fx']);
 if(loop){
  breeze=player;
  gain.gain.setValueAtTime(0,context.currentTime);
  gain.gain.linearRampToValueAtTime(levels.wind,context.currentTime+.45);
 }else playing.add(player);
 player.onended=()=>{if(breeze===player)breeze=null;playing.delete(player);player.disconnect();gain.disconnect()};
 player.start();
}
// Голос. Одновременно звучит одна фраза; на это время музыка становится тише.
let speaker=null,loading=false,asked=0;
const duck=on=>{if(context)buses.music.gain.setTargetAtTime(volume.music/(on?300:100),context.currentTime,on?.1:.3)};
export const speaking=()=>!!speaker||loading;
export const hasVoice=(key,lang)=>audible&&volume.voice>0&&!!voiced[lang]?.includes(key);
export function hush(){asked++;loading=false;if(speaker){speaker.onended=null;try{speaker.stop()}catch{}speaker=null;duck(false)}}
// Возвращает true, когда фраза зазвучала. Не вышло (сеть, звонок, свёрнутая игра) — false, и командир попробует снова.
export async function say(key,lang){
 if(!hasVoice(key,lang)||context?.state!=='running'||document.hidden)return false;
 hush();
 const turn=asked;loading=true;
 const clip=await Promise.race([prepare('voice/'+lang+'/'+key),new Promise(r=>setTimeout(r,8000,null))]);
 if(turn!==asked)return false;
 loading=false;
 if(!clip||!audible||document.hidden||context.state!=='running')return false;
 const player=speaker=context.createBufferSource(),loud=context.createGain();
 loud.gain.value=1.8;player.buffer=clip;player.connect(loud).connect(buses.voice);duck(true);
 player.onended=()=>{if(speaker===player){speaker=null;duck(false)}};
 player.start();return true;
}
// Короткое сообщение о событии командира не перебивает.
export const announce=(key,lang)=>speaking()?false:say(key,lang);
// Заранее кладём записи в кэш браузера, чтобы фраза начиналась сразу.
export async function preload(keys,lang){for(const k of keys)if(hasVoice(k,lang))await fetch(new URL('../audio/voice/'+lang+'/'+k+'.mp3',import.meta.url)).then(r=>r.arrayBuffer()).catch(()=>{})}
// Браузер разрешает звук только после первого касания.
export const canSpeak=()=>context?.state==='running';
// Где телефон разрешает звук без касания, он включится сам.
export function tryAudio(){if(ready&&audible&&context?.state!=='running')wake()}
function silence(){
 epoch++;hush();
 breeze?.stop();breeze=null;
 for(const player of playing)player.stop();
 playing.clear();
}
function wake(){
 if(!audible||document.hidden)return;
 try{
  if(!context){
   context=new (window.AudioContext||window.webkitAudioContext)();
   master=context.createGain();master.gain.value=.32;master.connect(context.destination);
   for(const k in volume){const bus=buses[k]=context.createGain();bus.gain.value=volume[k]/100;bus.connect(master)}
   for(const key of [...ui,'finish','build','hire','intro'])prepare(key);
  }
  if(context.state==='running'){
   if(ready&&!breeze)sound('wind');
   if(ready&&!welcomed){welcomed=true;sound('intro')}
  }else if(ready)context.resume().then(()=>{if(context.state==='running')wake()}).catch(()=>{});
 }catch{} // Audio restrictions should never block the game.
}
export function startAudio(){ready=true;wake()}
export function toggleSound(){
 audible=!audible;
 try{localStorage.setItem('ab_sound',audible?'on':'off')}catch{}
 if(audible){wake();sound('click')}
 else silence();
}
for(const e of ['pointerdown','keydown','touchend'])addEventListener(e,()=>{if(context?.state!=='running'||!welcomed||!breeze)wake()},{capture:true,passive:true});
addEventListener('click',e=>{
 const button=e.target.closest('button');
 if(button&&button.id!=='nav'&&!['go','close','sound','tab'].includes(button.dataset.c?.split(' ')[0]))sound('click');
},true);
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)silence();else wake();
});
wake();
