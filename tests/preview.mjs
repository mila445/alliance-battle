// Крупные планы отдельных объектов.
// Параметр w — прогрев анимации в секундах (чтобы поймать нужный момент цикла).
//
// ВАЖНО: держи список коротким (5–6 снимков). Каждый снимок — это полная
// загрузка сцены на виртуальной видеокарте; при длинном списке прогон не успевает.
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.glb': 'model/gltf-binary' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  const file = path.join(ROOT, p);
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(8081, r));

const browser = await chromium.launch({
  args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader']
});
fs.mkdirSync('test-results', { recursive: true });

const shots = [
  ['factory-tank-out', 'o=factory&a=2.4&d=23&h=0.42&w=9'],
  ['factory-closed', 'o=factory&a=1.0&d=23&h=0.5&w=0.6'],
  ['kitchen-front', 'o=kitchen&a=1.571&d=12&h=0.4&t=6'],
  ['hospital-corner', 'o=hospital&a=1.0&d=20&h=0.6&t=6'],
  ['hangar-open', 'o=hangar&a=1.2&d=26&t=12.5']
];

for (const [name, q] of shots) {
  const page = await browser.newPage({ viewport: { width: 1100, height: 760 } });
  const errs = [];
  page.on('pageerror', e => errs.push(String(e)));
  await page.goto('http://localhost:8081/preview.html?' + q, { waitUntil: 'load', timeout: 60000 });
  try { await page.waitForFunction(() => window.__ready, null, { timeout: 40000 }); } catch (e) { errs.push('timeout'); }
  await page.waitForTimeout(1800);
  await page.screenshot({ path: `test-results/${name}.jpg`, type: 'jpeg', quality: 72 });
  if (errs.length) console.log(name, errs);
  await page.close();
}

await browser.close();
server.close();
