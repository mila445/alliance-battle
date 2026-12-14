// Главный файл: подключает модули, управляет камерой и крутит цикл анимации.
// Чтобы добавить новое здание, создай файл в js/ и подключи его ниже одной строкой.
import { THREE, scene, camera, renderer, updaters } from './core.js';
import { tryPickHQ } from './hq.js';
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

// ---------- камера: вращение и зум ----------
let angle = Math.PI / 4, pitch = 0.9, dist = 55;
let lastX = 0, lastY = 0, dragging = false, lastPinch = 0;
let moved = false, downX = 0, downY = 0;

const el = renderer.domElement;
el.addEventListener('pointerdown', e => {
  dragging = true; moved = false;
  lastX = downX = e.clientX; lastY = downY = e.clientY;
});
addEventListener('pointerup', e => {
  dragging = false;
  if (!moved) tryPickHQ(e.clientX, e.clientY);
});
addEventListener('pointermove', e => {
  if (!dragging) return;
  if (Math.hypot(e.clientX - downX, e.clientY - downY) > 8) moved = true;
  angle -= (e.clientX - lastX) * 0.006;
  pitch = Math.min(1.3, Math.max(0.35, pitch + (e.clientY - lastY) * 0.004));
  lastX = e.clientX; lastY = e.clientY;
});
el.addEventListener('touchmove', e => {
  if (e.touches.length === 2) {
    moved = true;
    const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    if (lastPinch) dist = Math.min(90, Math.max(25, dist - (d - lastPinch) * 0.15));
    lastPinch = d;
  }
}, { passive: true });
el.addEventListener('touchend', () => { lastPinch = 0; });
el.addEventListener('wheel', e => { dist = Math.min(90, Math.max(25, dist + e.deltaY * 0.05)); });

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
