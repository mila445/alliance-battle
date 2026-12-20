// Deterministic camera path with overlapping server-sized windows. No writes to a player.
export async function mapMotion({preset,seconds,map,baseline,longFrameMs}){
 const core=await import('/js/core.js'),{openRegion}=await import(baseline?'/js/before-worldmap.js':'/js/worldmap.js');
 const {renderer,scene,quality,setGraphics}=core,render=renderer.render;
 setGraphics(preset,false);
 const tick=()=>new Promise(requestAnimationFrame);
 const memory=()=>({...renderer.info.memory});
 const frame=[],calls=[],triangles=[];
 let last=0,windows=0,measuring=false,region,queued;
 renderer.render=function(world,...rest){
  const value=render.call(this,world,...rest);
  if(measuring&&world!==scene&&world.isScene){
   const now=performance.now();
   if(last)frame.push(now-last);
   last=now;calls.push(renderer.info.render.calls);triangles.push(renderer.info.render.triangles);
  }
  return value;
 };
 const sample=center=>{
  const inside=p=>Math.max(Math.abs(p.x-center.x),Math.abs(p.y-center.y))<=30;
  return {map:{...map,me:{...map.me,x:50,y:60},center,window:60,bases:map.bases.filter(inside),points:map.points.filter(inside)},marches:[]};
 };
 const start={x:50,y:60},host=document.querySelector('#ops');
 try{
  const first=sample(start);first.map.me={...first.map.me,...start};
  region=openRegion(host,first,first.map.me,p=>p.type||p.name||'HQ',()=>{},Date.now,center=>{
   if(!queued)queued=setTimeout(()=>{windows++;region.update(sample(center));queued=null},90);
  });
  const el=host.querySelector('#atlas');
  const finger=(type,x,y,id=1)=>el.dispatchEvent(new PointerEvent('pointer'+type,{pointerId:id,pointerType:'touch',clientX:x,clientY:y}));
  // Synthetic browser events have no OS-level pointer capture.
  el.setPointerCapture=()=>{};
  region.focus(start);
  await new Promise(r=>setTimeout(r,1600));
  const before=memory(),begin=performance.now();measuring=true;
  for(let cycle=0;cycle<seconds/6;cycle++){
   const direction=cycle%2?-1:1;
   let t=performance.now();
   for(let swipe=0;swipe<4;swipe++){
    const origin=180+direction*132;
    finger('down',origin,390);
    let f=0;
    do{
     await tick();f=Math.min(1,(performance.now()-t)/750-swipe);
     finger('move',origin-direction*132*(1-Math.cos(Math.PI*f)),390+direction*44*f);
    }while(f<1);
    finger('up',origin-direction*264,390+direction*44);
   }
   finger('down',180,300);finger('down',180,440,2);
   t=performance.now();let f=0;
   do{
    await tick();f=Math.min(1,(performance.now()-t)/3000);
    const d=70-39*Math.sin(f*Math.PI);
    finger('move',180,370-d);finger('move',180,370+d,2);
   }while(f<1);
   finger('up',180,300);finger('up',180,440,2);
  }
  measuring=false;
  const after=memory();region.focus(start);
  await new Promise(r=>setTimeout(r,1800));
  frame.sort((a,b)=>a-b);
  return {preset,windows,frames:frame.length,calls:Math.max(...calls),triangles:Math.max(...triangles),
   mean:+(frame.reduce((a,b)=>a+b,0)/frame.length).toFixed(2),p95:+frame[Math.ceil(frame.length*.95)-1]?.toFixed(2),
   long:frame.filter(v=>v>longFrameMs).length,before,after,returned:memory()};
 }finally{
  clearTimeout(queued);region?.close();renderer.render=render;setGraphics(quality,false);
 }
}
