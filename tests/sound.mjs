import assert from 'node:assert/strict';
const listeners={},requests=[],voices=new Set(),prefs={ab_fx:'61'};
globalThis.addEventListener=(name,fn)=>{listeners[name]=fn};
globalThis.document={hidden:false,addEventListener};
globalThis.localStorage={getItem:k=>prefs[k]??null,setItem:(k,v)=>prefs[k]=String(v)};
globalThis.fetch=async url=>{
 const key=url.pathname.split('/').pop().split('.')[0];
 requests.push(key);
 return {ok:true,arrayBuffer:async()=>key};
};
class AudioNode{
 connect(to){this.to=to;return to}
 disconnect(){}
 start(){voices.add(this)}
 stop(){voices.delete(this);this.onended()}
}
globalThis.window={AudioContext:class{
 state='running';
 currentTime=0;
 createGain(){return Object.assign(new AudioNode(),{gain:{
  setTargetAtTime(v){this.value=v},setValueAtTime(){},linearRampToValueAtTime(){}
 }})}
 createBufferSource(){return Object.assign(new AudioNode(),{playbackRate:{}})}
 async decodeAudioData(key){return key==="wind"?{id:key,duration:6}:key}
}};
const {volume,setVolume,startAudio,sound,toggleSound}=await import('../js/sound.js');
const settle=()=>new Promise(resolve=>setImmediate(resolve));
const loops=()=>[...voices].filter(v=>v.loop).length;
assert.equal(volume.ui,61);
assert.deepEqual(requests.slice().sort(),'build click close confirmation error finish hire intro maximize menu open reward tick'.split(' '));
startAudio();startAudio();await settle();
assert.equal(loops(),1);
assert.equal(voices.size,2);
assert.equal([...voices].find(v=>v.loop).playbackRate.value,2/3);
assert(!requests.includes('hq'));
await sound('hq');await sound('hq');await sound('click');
assert.equal(requests.filter(k=>k==='hq').length,1);
setVolume('ui',20);
assert.equal(prefs.ab_ui,'20');
const bus=key=>[...voices].find(v=>(v.buffer.id??v.buffer)===key).to.to.gain.value;
assert.equal(bus('click'),.2);
assert.equal(bus('hq'),.61);
assert.equal(bus('wind'),.72);
await Promise.all([sound('tank'),sound('close')]);
assert(![...voices].some(v=>v.buffer==='tank'));
document.hidden=true;listeners.visibilitychange();
assert.equal(voices.size,0);
document.hidden=false;listeners.visibilitychange();await settle();
assert.equal(loops(),1);
toggleSound();assert.equal(voices.size,0);
toggleSound();await settle();assert.equal(loops(),1);
console.log('OK: preload, building cache, stale requests, volume migration, buses, mute and loop');
