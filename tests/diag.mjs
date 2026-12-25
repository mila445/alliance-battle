import {webkit} from 'playwright';import fs from 'node:fs';import http from 'node:http';
const f=[...fs.readFileSync('theme.css','utf8').matchAll(/--([\w-]+):url\("(data:image\/svg[^"]+)"\)/g)][0][2];
const html='<!doctype html><style>body{background:#456;--f:url("'+f+'")}div{margin:10px;width:300px;height:80px;border:18px solid transparent;border-image:var(--f) 40 fill/27px}</style><div>a</div>';
http.createServer((q,r)=>{r.setHeader('content-type','text/html');r.end(html)}).listen(9090);
fs.mkdirSync('device-shots',{recursive:true});const b=await webkit.launch();
for(const [n,o,route] of [['plain',{},0],['dsf2',{deviceScaleFactor:2},0],['mobile',{deviceScaleFactor:2,isMobile:true,hasTouch:true},0],['route',{},1],['jpeg',{},2]]){
 const c=await b.newContext({viewport:{width:400,height:200},...o}),p=await c.newPage();if(route===1)await p.route('https://example.org/**',r=>r.abort());
 await p.goto('http://localhost:9090/');await p.waitForTimeout(600);const s=await p.screenshot({path:'device-shots/'+b.version()+'-'+n+'.png'});
 console.log('RES',b.version(),n,s.length);await c.close()}
await b.close();process.exit(0);
