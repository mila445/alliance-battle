// Автотест: поднимает локальный сервер, открывает игру в браузере,
// собирает ошибки консоли, делает скриншоты с разных сторон и пишет отчёт.
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const OUT = path.join(ROOT, 'test-results');
fs.mkdirSync(OUT, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css',
  '.png': 'image/png',
  '.json': 'application/json'
};

// простой статический сервер
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  const file = path.join(ROOT, p);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404); res.end('not found'); return;
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(8080, r));

const report = { startedAt: new Date().toISOString(), consoleErrors: [], pageErrors: [], failedRequests: [], checks: [] };

const browser = await chromium.launch({
  args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader']
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

page.on('console', msg => {
  if (msg.type() === 'error' || msg.type() === 'warning') {
    report.consoleErrors.push(`[${msg.type()}] ${msg.text()}`);
  }
});
page.on('pageerror', err => report.pageErrors.push(String(err && err.stack || err)));
page.on('requestfailed', req => report.failedRequests.push(`${req.url()} — ${req.failure() && req.failure().errorText}`));

await page.goto('http://localhost:8080/', { waitUntil: 'load', timeout: 60000 });

// ждём, пока three.js подгрузится с CDN и появится canvas
try {
  await page.waitForSelector('canvas', { timeout: 30000 });
  report.checks.push({ name: 'canvas appeared', ok: true });
} catch (e) {
  report.checks.push({ name: 'canvas appeared', ok: false, error: String(e) });
}

await page.waitForTimeout(3000);

// скриншоты с четырёх ракурсов: поворачиваем камеру мышью
const views = ['overview', 'right', 'back', 'left'];
for (let i = 0; i < views.length; i++) {
  await page.screenshot({ path: path.join(OUT, `view-${i + 1}-${views[i]}.png`) });
  await page.mouse.move(640, 400);
  await page.mouse.down();
  await page.mouse.move(640 + 260, 400, { steps: 12 });
  await page.mouse.up();
  await page.waitForTimeout(1200);
}

// клик по штабу в центре экрана — проверяем, что надпись появляется
await page.mouse.click(640, 430);
await page.waitForTimeout(500);
const labelOpacity = await page.evaluate(() => {
  const el = document.getElementById('label');
  return el ? getComputedStyle(el).opacity : null;
});
report.checks.push({ name: 'HQ click shows label', ok: labelOpacity !== null && Number(labelOpacity) > 0.3, value: labelOpacity });
await page.screenshot({ path: path.join(OUT, 'after-click.png') });

// приближаем
await page.mouse.wheel(0, -600);
await page.waitForTimeout(800);
await page.screenshot({ path: path.join(OUT, 'zoomed-in.png') });

await browser.close();
server.close();

report.finishedAt = new Date().toISOString();
report.ok = report.pageErrors.length === 0 && report.checks.every(c => c.ok);
fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 2));

console.log(JSON.stringify(report, null, 2));
process.exit(0);
