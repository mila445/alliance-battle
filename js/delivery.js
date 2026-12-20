// Never estimate a connection from the transfer size of a cached entry.
export function deliveryMode(connection,resources,elapsed){
 if(connection?.saveData||['slow-2g','2g'].includes(connection?.effectiveType))return 'demand';
 if(connection?.type==='wifi'||connection?.type==='ethernet')return 'wide';
 if(connection?.type==='cellular')return 'paced';
 const real=resources.filter(r=>r.transferSize>0&&r.responseEnd>r.requestStart);
 if(!real.length)return 'paced';
 const bytes=real.reduce((sum,r)=>sum+r.transferSize,0);
 const ms=Math.max(...real.map(r=>r.responseEnd))-Math.min(...real.map(r=>r.requestStart));
 return elapsed<3000&&bytes/Math.max(ms,1)>700?'wide':'paced';
}
export function warmCards(urls){
 const mode=deliveryMode(navigator.connection,performance.getEntriesByType('resource'),performance.now());
 if(mode==='demand')return;
 const queue=[...new Set(urls)];
 const load=()=>{
  if(!queue.length||navigator.connection?.saveData)return;
  if(document.hidden){document.addEventListener('visibilitychange',load,{once:true});return}
  const img=new Image();img.fetchPriority='low';img.decoding='async';
  img.onload=img.onerror=()=>setTimeout(load,mode==='wide'?0:1200);
  img.src=queue.shift();
 };
 if(mode==='wide')for(let i=0;i<4;i++)load();
 else setTimeout(load,2000);
}
