import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const ROOT = process.cwd();
const MIME = {'.html':'text/html','.js':'text/javascript','.glb':'model/gltf-binary'};
const server = http.createServer((req,res)=>{
  let p = decodeURIComponent(req.url.split('?')[0]);
  const file = path.join(ROOT,p);
  if(!fs.existsSync(file)||fs.statSync(file).isDirectory()){res.writeHead(404);res.end();return;}
  res.writeHead(200,{'Content-Type':MIME[path.extname(file)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
});
await new Promise(r=>server.listen(8081,r));
const browser = await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
const page = await browser.newPage({viewport:{width:1600,height:900}});
await page.goto('http://localhost:8081/preview.html');
try{await page.waitForFunction(()=>window.__done,null,{timeout:60000});}catch(e){console.log('timeout')}
await page.waitForTimeout(1500);
fs.mkdirSync('test-results',{recursive:true});
await page.screenshot({path:'test-results/preview.png'});
await browser.close();server.close();
