// Открытие игры: ждём модели, компилируем шейдеры, рисуем несколько кадров и только потом убираем экран загрузки.
import { scene, camera, renderer } from './core.js';
import { whenLoaded } from './models.js';
const mark = s => { document.documentElement.dataset.step = (document.documentElement.dataset.step || '') + s + ' ' + Math.round(performance.now()) + ' · '; };
const frame = () => new Promise(r => requestAnimationFrame(() => r()));
let done = false;
export async function revealBase() {
  if (done) return; done = true;
  mark('модели');
  await whenLoaded();
  if (scene.userData.outfit) await Promise.race([scene.userData.outfit, new Promise(r => setTimeout(r, 6000))]);
  mark('шейдеры');
  try { renderer.compile(scene, camera); } catch {}
  // Всё тяжёлое делаем под экраном загрузки, чтобы первые секунды игры не дёргались.
  mark('карта');
  if (scene.userData.sectorV2) {
    try { await (await import('./worldmap.js')).prepare(scene.userData.mapView); } catch (e) { console.warn(e); }
    mark('кадры');
    const until = performance.now() + 1200;
    for (let i = 0; i < 60 && performance.now() < until; i++) await frame();
    mark('наборы');
    (await import('./base-batches.js')).settleBatches();
  }
  for (let i = 0; i < 6; i++) { mark('к' + i); await frame(); }
  mark('готово');
  dispatchEvent(new Event('base-ready'));
}
