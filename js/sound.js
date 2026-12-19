// One context, lazy decoded buffers. A short voice limit keeps rapid taps cheap.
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
export async function sound(key){
 if(!audible||!context||context.state!=='running'||document.hidden)return;
 const clip=await prepare(key);
 if(!clip||!audible||document.hidden||context.state!=='running')return;
 if(playing.size>=5)playing.values().next().value.stop();
 const player=context.createBufferSource(),gain=context.createGain();
 player.buffer=clip;gain.gain.value=key==='click'?.23:key==='intro'?.48:.72;
 player.connect(gain).connect(master);
 playing.add(player);
 player.onended=()=>{playing.delete(player);player.disconnect();gain.disconnect()};
 player.start();
}
function wake(){
 if(!audible)return;
 try{
  if(!context){
   context=new (window.AudioContext||window.webkitAudioContext)();
   master=context.createGain();master.gain.value=.32;master.connect(context.destination);
   prepare('click');prepare('intro');
  }
  if(context.state==='running'){
   if(ready&&!welcomed){welcomed=true;sound('intro')}
  }else if(ready)context.resume().then(()=>{if(context.state==='running')wake()}).catch(()=>{});
 }catch{} // Audio restrictions should never block the game.
}
export function startAudio(){ready=true;wake()}
export function toggleSound(){
 audible=!audible;
 try{localStorage.setItem('ab_sound',audible?'on':'off')}catch{}
 if(audible){wake();sound('click')}
 else for(const source of playing)source.stop();
}
for(const e of ['pointerdown','keydown','touchend'])addEventListener(e,()=>{if(context?.state!=='running'||!welcomed)wake()},{capture:true,passive:true});
addEventListener('click',e=>{
 if(e.target.closest('button')&&!e.target.closest('[data-c="sound"]'))sound('click');
},true);
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){for(const source of playing)source.stop()}
});
wake();
