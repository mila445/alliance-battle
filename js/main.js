// Главный файл: подключает модули, управляет камерой и крутит цикл анимации.
// Чтобы добавить новое здание, создай файл в js/, подключи его ниже одной строкой и поставь его в клетку в js/arrange.js.
import { THREE, scene, camera, renderer, updaters } from './core.js';
import './terrain.js';
import { tryPickHQ } from './hq.js';
import { tryPickBuilding } from './labels.js';
import './defense.js';
import './pumpjack.js';
import './tank.js';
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
import './voenkomat.js';
import './bunker.js';
import './arrange.js';   // раскладывает все здания по клеткам
import './hud.js';
import './depthfix.js';  // всегда последним: убирает мелькание поверхностей

// ==========================================================
// СВОБОДНАЯ КАМЕРА
// Палец — двигать базу. Два пальца — приближение.
// Кнопки справа — поворот, наклон, зум и возврат к штабу.
// Мышь: левая — двигать, правая или Shift — поворот и наклон, колёсо — зум.
// ==========================================================
const DIST_MIN = 12, DIST_MAX = 140;
const LIMIT = 26;
const PITCH_MIN = 0.14, PITCH_MAX = 1.45;

let angle = Math.PI / 4, pitch = 0.9, dist = 74;
const target = new THREE.Vector3(0, 0, 0);
let homing = false;

let lastX = 0, lastY = 0, dragging = false, rotating = false;
let lastPinch = 0, lastMid = null, lastTwist = null;
let moved = false, downX = 0, downY = 0, lastTap = 0;
const pointers = new Map();

const el = renderer.domElement;
el.style.touchAction = 'none';
el.addEventListener('contextmenu', e => e.preventDefault());

const clampDist = d => Math.min(DIST_MAX, Math.max(DIST_MIN, d));
const clampPitch = p => Math.min(PITCH_MAX, Math.max(PITCH_MIN, p));

// пока открыто окно здания, камера не должна реагировать на касания
const winOpen = () => {
  const w = document.getElementById('sheet');
  return document.getElementById('profile')?.open || (!!w && w.classList.contains('open'));
};

function panBy(dxPix, dyPix) {
  const k = dist * 0.0017 / Math.max(0.3, Math.sin(pitch) + 0.25);
  const rx = Math.sin(angle), rz = -Math.cos(angle);
  const fx = -Math.cos(angle), fz = -Math.sin(angle);
  target.x += (-rx * dxPix + fx * dyPix) * k;
  target.z += (-rz * dxPix + fz * dyPix) * k;
  target.x = Math.max(-LIMIT, Math.min(LIMIT, target.x));
  target.z = Math.max(-LIMIT, Math.min(LIMIT, target.z));
  homing = false;
}

el.addEventListener('pointerdown', e => {
  if (winOpen()) return;
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  homing = false;
  if (pointers.size === 1) {
    dragging = true;
    rotating = (e.button === 2 || e.shiftKey);
    moved = false;
    lastX = downX = e.clientX; lastY = downY = e.clientY;
  } else if (pointers.size === 2) {
    dragging = false; rotating = false; moved = true;
    const [a, b] = [...pointers.values()];
    lastPinch = Math.hypot(a.x - b.x, a.y - b.y);
    lastMid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    lastTwist = Math.atan2(b.y - a.y, b.x - a.x);
  }
});

addEventListener('pointerup', e => {
  const wasOne = pointers.size === 1;
  pointers.delete(e.pointerId);
  if (pointers.size < 2) { lastPinch = 0; lastMid = null; lastTwist = null; }
  if (pointers.size === 0) {
    dragging = false; rotating = false;
    if (wasOne && !moved && !winOpen()) {
      const now = performance.now();
      if (now - lastTap < 350) {
        homing = true;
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
  dragging = false; rotating = false;
  lastPinch = 0; lastMid = null; lastTwist = null;
});

addEventListener('pointermove', e => {
  if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    const tw = Math.atan2(b.y - a.y, b.x - a.x);

    if (lastPinch && d > 0) dist = clampDist(dist * (lastPinch / d));
    if (lastTwist !== null) {
      let dd = tw - lastTwist;
      while (dd > Math.PI) dd -= Math.PI * 2;
      while (dd < -Math.PI) dd += Math.PI * 2;
      angle += dd;
    }
    if (lastMid) pitch = clampPitch(pitch + (my - lastMid.y) * 0.004);

    lastPinch = d;
    lastMid = { x: mx, y: my };
    lastTwist = tw;
    return;
  }

  if (!dragging) return;
  const dx = e.clientX - lastX, dy = e.clientY - lastY;
  if (Math.hypot(e.clientX - downX, e.clientY - downY) > 8) moved = true;

  if (rotating) {
    angle -= dx * 0.006;
    pitch = clampPitch(pitch + dy * 0.004);
  } else {
    panBy(dx, dy);
  }
  lastX = e.clientX; lastY = e.clientY;
});

// колесо: через exp, иначе резкий прокрут давал отрицательный множитель
el.addEventListener('wheel', e => {
  if (winOpen()) return;
  dist = clampDist(dist * Math.exp(e.deltaY * 0.0012));
}, { passive: true });

addEventListener('keydown', e => {
  if (winOpen()) return;
  const step = 26;
  if (e.key === 'ArrowLeft') panBy(step, 0);
  else if (e.key === 'ArrowRight') panBy(-step, 0);
  else if (e.key === 'ArrowUp') panBy(0, step);
  else if (e.key === 'ArrowDown') panBy(0, -step);
  else if (e.key === 'q' || e.key === 'Q') angle += 0.12;
  else if (e.key === 'e' || e.key === 'E') angle -= 0.12;
  else if (e.key === ' ') homing = true;
});

// ---------- кнопки на экране ----------
function hold(id, fn) {
  const b = document.getElementById(id);
  if (!b) return;
  let iv = null;
  const stop = () => { if (iv) { clearInterval(iv); iv = null; } };
  b.addEventListener('pointerdown', e => {
    e.preventDefault();
    e.stopPropagation();
    homing = false;
    fn();
    stop();
    iv = setInterval(fn, 40);
  });
  addEventListener('pointerup', stop);
  addEventListener('pointercancel', stop);
  b.addEventListener('pointerleave', stop);
}
hold('rotL', () => { angle += 0.035; });
hold('rotR', () => { angle -= 0.035; });
hold('tiltU', () => { pitch = clampPitch(pitch + 0.02); });
hold('tiltD', () => { pitch = clampPitch(pitch - 0.02); });
hold('zIn', () => { dist = clampDist(dist * 0.975); });
hold('zOut', () => { dist = clampDist(dist * 1.025); });
const homeBtn = document.getElementById('home');
if (homeBtn) homeBtn.addEventListener('pointerdown', e => { e.preventDefault(); homing = true; });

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

  const camY = Math.max(1.5, target.y + Math.sin(pitch) * dist);
  camera.position.set(
    target.x + Math.cos(angle) * Math.cos(pitch) * dist,
    camY,
    target.z + Math.sin(angle) * Math.cos(pitch) * dist
  );
  camera.lookAt(target.x, target.y + 1.2, target.z);

  for (const fn of updaters) fn(t);
  renderer.render(scene, camera);
}
animate();
