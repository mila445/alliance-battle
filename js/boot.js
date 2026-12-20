// Открытие игры: ждём модели, компилируем шейдеры, рисуем несколько кадров и только потом убираем экран загрузки.
import { scene, camera, renderer } from './core.js';
import { whenLoaded } from './models.js';
const frame = () => new Promise(r => requestAnimationFrame(() => r()));
let done = false;
export async function revealBase() {
  if (done) return; done = true;
  await whenLoaded();
  try { renderer.compile(scene, camera); } catch {}
  for (let i = 0; i < 4; i++) await frame();
  dispatchEvent(new Event('base-ready'));
}
