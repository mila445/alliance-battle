// Главный файл: подключает модули, управляет камерой и крутит цикл анимации.
// Чтобы добавить новое здание, создай файл в js/, подключи его ниже одной строкой и поставь его в клетку в js/arrange.js.
import { THREE, scene, camera, renderer, updaters } from './core.js';
import './terrain.js';
import { tryPickHQ } from './hq.js';
import { tryPickBuilding } from './labels.js';
import './defense.js';
import './pumpjack.js';
import './resources.js';
import './energy.js';
import './barracks.js';
import './research.js';
import './warehouse.js';
import './factories.js';
import './hangar.js';
import './intel.js';
import './hospital.js';
import './clan.js';
import './arrange.js';   // раскладывает все здания по клеткам
import './depthfix.js';  // всегда последним: убирает мелькание поверхностей

// ==========================================================
// СВОБОДНАЯ КАМЕРА
// Один палец — поворот. Два пальца — сдвиг и приближение.
// Двойное нажатие — вернуться к штабу. Мышь: левая — поворот, правая или Shift — сдвиг, колёсо — зум.
// Центр обзора не выходит за пределы базы.
// ==========================================================
const DIST_MIN = 14, DIST_MAX = 140;
const LIMIT = 26;                 // дальше края базы не уйти

let angle = Math.PI / 4, pitch = 0.9, dist = 95;
const target = new THREE.Vector3(0, 0, 0);
let homing = false;

let lastX = 0, lastY = 0, dragging = false, panning = false;
let lastPinch = 0, lastMid = null;
let moved = false, downX = 0, downY = 0, lastTap = 0;
const pointers = new Map();

const el = renderer.domElement;
el.style.touchAction = 'none';
el.addEventListener('contextmenu', e => e.preventDefault());

const clampDist = d => Math.min(DIST_MAX, Math.max(DIST_MIN, d));

// сдвиг центра обзора по земле, в пикселях экрана
function panBy(dxPix, dyPix) {
  const k = dist * 0.0016;
  const rx = Math.sin(angle), rz = -Math.cos(angle);   // вправо на экране
  const fx = -Math.cos(angle), fz = -Math.sin(angle);  // вглубь экрана
  target.x += (-rx * dxPix + fx * dyPix) * k;
  target.z += (-rz * dxPix + fz * dyPix) * k;
  target.x = Math.max(-LIMIT, Math.min(LIMIT, target.x));
  target.z = Math.max(-LIMIT, Math.min(LIMIT, target.z));
  homing = false;
}

el.addEventListener('pointerdown', e => {
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  homing = false;
  if (pointers.size === 1) {
    dragging = true;
    panning = (e.button === 2 || e.shiftKey);
    moved = false;
    lastX = downX = e.clientX; lastY = downY = e.clientY;
  } else if (pointers.size === 2) {
    dragging = false; panning = false; moved = true;
    const [a, b] = [...pointers.values()];
    lastPinch = Math.hypot(a.x - b.x, a.y - b.y);
    lastMid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }
});

addEventListener('pointerup', e => {
  const wasOne = pointers.size === 1;
  pointers.delete(e.pointerId);
  if (pointers.size < 2) { lastPinch = 0; lastMid = null; }
  if (pointers.size === 0) {
    dragging = false; panning = false;
    if (wasOne && !moved) {
      const now = performance.now();
      if (now - lastTap < 350) {
        homing = true;                     // двойное нажатие — назад к штабу
      } else {
        tryPickHQ(e.clientX, e.clientY);
        tryPickBuilding(e.clientX, e.clientY);
      }
      lastTap = now;
    }
  }
});
addEventListener('pointercancel', e => {
  pointers.delete(e.pointerId);
  dragging = false; panning = false; lastPinch = 0; lastMid = null;
});

addEventListener('pointermove', e => {
  if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

  // два пальца: сдвиг и приближение одновременно
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    if (lastPinch && d > 0) dist = clampDist(dist * (lastPinch / d));
    if (lastMid) panBy(mx - lastMid.x, my - lastMid.y);
    lastPinch = d;
    lastMid = { x: mx, y: my };
    return;
  }

  if (!dragging) return;
  const dx = e.clientX - lastX, dy = e.clientY - lastY;
  if (Math.hypot(e.clientX - downX, e.clientY - downY) > 8) moved = true;

  if (panning) {
    panBy(dx, dy);
  } else {
    angle -= dx * 0.006;
    pitch = Math.min(1.35, Math.max(0.3, pitch + dy * 0.004));
  }
  lastX = e.clientX; lastY = e.clientY;
});

el.addEventListener('wheel', e => {
  dist = clampDist(dist * (1 + e.deltaY * 0.001));
}, { passive: true });

// клавиши со стрелками — тоже сдвиг
addEventListener('keydown', e => {
  const step = 26;
  if (e.key === 'ArrowLeft') panBy(step, 0);
  else if (e.key === 'ArrowRight') panBy(-step, 0);
  else if (e.key === 'ArrowUp') panBy(0, step);
  else if (e.key === 'ArrowDown') panBy(0, -step);
  else if (e.key === ' ') homing = true;
});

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

  if (homing) {
    target.x += (0 - target.x) * 0.12;
    target.z += (0 - target.z) * 0.12;
    if (Math.abs(target.x) < 0.05 && Math.abs(target.z) < 0.05) {
      target.set(0, 0, 0);
      homing = false;
    }
  }

  camera.position.set(
    target.x + Math.cos(angle) * Math.cos(pitch) * dist,
    target.y + Math.sin(pitch) * dist,
    target.z + Math.sin(angle) * Math.cos(pitch) * dist
  );
  camera.lookAt(target);

  for (const fn of updaters) fn(t);
  renderer.render(scene, camera);
}
animate();
