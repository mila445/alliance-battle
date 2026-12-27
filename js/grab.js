// Снимок модели из видеочипа без остановки игры: заказали кадр, а забираем его, когда чип закончил.
// Прямое чтение заставляло процессор ждать чип, и окно со зданием или лента стройки открывались рывком.
import {THREE as T,renderer,keepPrograms} from './core.js';
const gl=renderer.getContext(),soft=renderer.capabilities.isWebGL2;
// Телефон отобрал и вернул видеочип: старые буферы больше не годятся.
let era=0;addEventListener('ab-gpu',()=>{era++});
export class Reader{
 constructor(W,H,samples=4){
  this.W=W;this.H=H;this.target=new T.WebGLRenderTarget(W,H,{colorSpace:T.SRGBColorSpace,samples});
  this.pixels=new Uint8Array(W*H*4);this.sync=null;this.done=false;this.tries=0;
 }
 get busy(){return !!this.sync}
 shoot(world,camera){
  if(this.era!==era){this.era=era;this.store=this.sync=null}
  const {W,H,target}=this,old=renderer.getRenderTarget(),color=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha();
  try{
   renderer.setRenderTarget(target);renderer.setClearColor(0,0);renderer.render(world,camera);
   if(!soft||gl.isContextLost()){renderer.readRenderTargetPixels(target,0,0,W,H,this.pixels);this.done=true;return}
   renderer.state.bindFramebuffer(gl.FRAMEBUFFER,renderer.properties.get(target).__webglFramebuffer);
   if(!this.store){this.store=gl.createBuffer();gl.bindBuffer(gl.PIXEL_PACK_BUFFER,this.store);gl.bufferData(gl.PIXEL_PACK_BUFFER,W*H*4,gl.STREAM_READ)}
   else gl.bindBuffer(gl.PIXEL_PACK_BUFFER,this.store);
   gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,0);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
   this.sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);this.tries=0;gl.flush();
  }finally{renderer.setRenderTarget(old);renderer.setClearColor(color,alpha)}
 }
 // Готов ли заказанный кадр. Спрашиваем раз в кадр экрана и никогда не ждём.
 ready(){
  if(this.done){this.done=false;return true}
  if(!this.sync)return false;
  const state=gl.clientWaitSync(this.sync,0,0);
  if(state===gl.TIMEOUT_EXPIRED&&++this.tries<240)return false;
  gl.deleteSync(this.sync);this.sync=null;
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER,this.store);gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,this.pixels);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
  return true;
 }
 paint(g){
  const {W,H,pixels}=this,image=this.image??=g.createImageData(W,H);
  for(let i=0;i<H;i++)image.data.set(pixels.subarray(i*W*4,(i+1)*W*4),(H-1-i)*W*4);
  g.putImageData(image,0,0);
 }
 dispose(){if(this.sync)gl.deleteSync(this.sync);if(this.store)gl.deleteBuffer(this.store);this.sync=this.store=null;this.target.dispose()}
}
// Миниатюры делаются по одной, с перерывом в пару кадров, и хранятся до закрытия игры.
const queue=[],shots=new Map();let running=false;
const frame=()=>new Promise(r=>requestAnimationFrame(()=>r()));
async function run(){
 running=true;await frame();
 while(queue.length){
  const job=queue.shift(),entry=shots.get(job.id);
  try{
   const scene=job.make();
   if(scene){
    const r=new Reader(job.W,job.H);r.shoot(scene.world,scene.camera);keepPrograms();
    do await frame();while(!r.ready()&&r.sync);
    const c=document.createElement('canvas');c.width=job.W;c.height=job.H;r.paint(c.getContext('2d'));r.dispose();scene.free?.();
    const blob=await new Promise(done=>c.toBlob(done,'image/webp',.85));entry.url=blob?URL.createObjectURL(blob):c.toDataURL();
   }else entry.url='';
  }catch(e){console.warn('снимок',job.id,e);entry.url=''}
  const wait=entry.wait;entry.wait=null;for(const f of wait)f(entry.url);
  await frame();
 }
 running=false;
}
// then(url) вызовется сразу, если снимок уже есть; пустая строка — модели нет.
export function snapshot(id,W,H,make,then){
 const had=shots.get(id);
 if(had){if(had.wait)had.wait.push(then);else then(had.url);return}
 shots.set(id,{wait:[then],url:''});queue.push({id,W,H,make});if(!running)run();
}
