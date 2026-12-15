// Главный файл: подключает модули, управляет камерой и крутит цикл анимации.
// Чтобы добавить новое здание, создай файл в js/, подключи его ниже одной строкой и поставь его в клетку в js/arrange.js.
import { THREE, scene, camera, renderer, updaters } from './core.js';
import { tryPickHQ } from './hq.js';
import { tryPickBuilding } from './labels.js';
import './hq-extra.js';
import './hq-bunker.js';
import './defense.js';
import './resources.js';
import './energy.js';
import './barracks.js';
import './research.js';
import './warehouse.js';
import './factories.js';
import './intel.js';
import './hospital.js';
import './clan.js';
import './arrange.js'; // всегда последним: раскладывает все здания по клеткам

// ---------- камера: вращение и зум ----------
const DIST_MIN = 35, DIST_MAX = 140;
let angle = Math.PI / 4, pitch = 0.9, dist = 95;   // стартовая дистанция больше прежней (было 55)
let lastX = 0, lastY = 0, dragging = false, lastPinch = 0;
let moved = false, downX = 0, downY = 0;
const pointers = new Map();

const el = renderer.domElement;
el.style.touchAction = 'none';

el.addEventListener('pointerdown', e => {
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 1) {
    dragging = true; moved = false;
    lastX = downX = e.clientX; lastY = downY = e.clientY;
  } else if (pointers.size === 2) {
    dragging = false; moved = true;
    const [a, b] = [...pointers.values()];
    lastPinch = Math.hypot(a.x - b.x, a.y - b.y);
  }
});

addEventListener('pointerup', e => {
  const wasOne = pointers.size === 1;
  pointers.delete(e.pointerId);
  if (pointers.size < 2) lastPinch = 0;
  if (pointers.size === 0) {
    dragging = false;
    if (wasOne && !moved) {
      tryPickHQ(e.clientX, e.clientY);       // штаб подпрыгивает
      tryPickBuilding(e.clientX, e.clientY); // подпись для любого здания
    }
  }
});
addEventListener('pointercancel', e => { pointers.delete(e.pointerId); dragging = false; lastPinch = 0; });

addEventListener('pointermove', e => {
  if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

  // два пальца: щипок приближает и отдаляет
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (lastPinch) dist = Math.min(DIST_MAX, Math.max(DIST_MIN, dist * (lastPinch / d)));
    lastPinch = d;
    return;
  }

  // один палец: поворот
  if (!dragging) return;
  if (Math.hypot(e.clientX - downX, e.clientY - downY) > 8) moved = true;
  angle -= (e.clientX - lastX) * 0.006;
  pitch = Math.min(1.3, Math.max(0.35, pitch + (e.clientY - lastY) * 0.004));
  lastX = e.clientX; lastY = e.clientY;
});

el.addEventListener('wheel', e => {
  dist = Math.min(DIST_MAX, Math.max(DIST_MIN, dist * (1 + e.deltaY * 0.001)));
}, { passive: true });

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// ---------- цикл ----------
const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const t = clock.getElapsedTime();

  camera.position.set(
    Math.cos(angle) * Math.cos(pitch) * dist,
    Math.sin(pitch) * dist,
    Math.sin(angle) * Math.cos(pitch) * dist
  );
  camera.lookAt(0, 0, 0);

  for (const fn of updaters) fn(t);
  renderer.render(scene, camera);
}
animate();
