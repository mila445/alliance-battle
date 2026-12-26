import './press.js';
// Главный файл: подключает модули, управляет камерой и крутит цикл анимации.
// Чтобы добавить новое здание, создай файл в js/, подключи его ниже одной строкой и поставь его в клетку в js/arrange.js.
import { THREE, scene, camera, renderer, updaters, measured } from './core.js';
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
if(new URLSearchParams(location.search).get('base')==='2'){
  await import('./command.js');
}else{
  await import('./base-tools.js');
  await import('./hud.js');
}
import './depthfix.js';  // всегда последним: убирает мелькание поверхностей

// ==========================================================
// СВОБОДНАЯ КАМЕРА
// Палец — двигать базу. Два пальца — приближение.
// Возврат к штабу и режим перемещения зданий.
// Мышь: левая — двигать, правая или Shift — поворот и наклон, колёсо — зум.
// ==========================================================
const DIST_MIN = 12, DIST_MAX = 140;
const LIMIT = 26;
const PITCH_MIN = 0.14, PITCH_MAX = 1.45;

let angle = Math.PI / 4, pitch = 0.9, dist = 74;
const target = new THREE.Vector3(0, 0, 0);
let lookAt=null;
addEventListener('look-at',e=>{lookAt=e.detail});
addEventListener('pointerdown',()=>{lookAt=null},{passive:true});
let homing = false;

let lastX = 0, lastY = 0, dragging = false, rotating = false;
let lastPinch = 0, lastMid = null, lastTwist = null;
let moved = false, downX = 0, downY = 0, lastTap = -Infinity;
const pointers = new Map();

const el = renderer.domElement;
el.style.touchAction = 'none';
el.addEventListener('contextmenu', e => e.preventDefault());
// Айфон: двойное касание с удержанием на базе или карте включает лупу выделения текста, запрет выделения её не убирает.
// Гасим касание только на самой картинке, игра слушает pointer-события и работает как прежде.
document.addEventListener('touchstart', e => {
  if (e.target.closest?.('canvas') && e.cancelable) { document.activeElement?.blur?.(); e.preventDefault(); }
}, { passive: false });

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
      if(scene.userData.edit) tryPickBuilding(e.clientX,e.clientY);
      else if (!scene.userData.sectorV2 && now - lastTap < 350) {
        homing = true;
      } else {
        if(scene.userData.sectorV2||!tryPickHQ(e.clientX, e.clientY)) tryPickBuilding(e.clientX, e.clientY);
      }
      lastTap = winOpen() ? -Infinity : now;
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

  if (!dragging || scene.userData.paint) return;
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
const homeBtn = document.getElementById('home');
if (homeBtn) homeBtn.addEventListener('pointerdown', e => { e.preventDefault(); homing = true; });

// Размер картинки следит за экраном сам: fit() в js/core.js.

// ---------- цикл ----------
// Не чаще 60–90 кадров на быстрых экранах: ровный шаг важнее лишних кадров, и телефон не греется.
let begin=0;
const focus=target.clone();
let yaw=angle,tilt=pitch,distance=dist,previous=0;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let span=0,late=0,drawn=0,ticks=0;
let booting=true,rest=0;
function animate(stamp=performance.now()) {
  requestAnimationFrame(animate);
  // Время самого кадра, а не часов: движение не дрожит, даже если расчёт задержался.
  begin||=stamp;const t=(stamp-begin)/1000;

  if(document.hidden)return;
  if(scene.userData.region){previous=t;renderer.shadowMap.autoUpdate=true;return}
  if(scene.userData.panelOpen){
    // A preview has its own target. Hold the exact camera pose during the modal.
    previous=t;homing=false;target.copy(focus);angle=yaw;pitch=tilt;dist=distance;
    if(renderer.domElement.width!==scene.userData.modalWidth){
      scene.userData.modalWidth=renderer.domElement.width;renderer.render(scene,camera);
    }
    return;
  }
  scene.userData.modalWidth=0;
  const dt=t-previous;
  // Overlays still allow timers to advance independently on the server.
  // Под экраном загрузки рисуем редко: иначе на слабом телефоне кадры не дают обработать ответ сервера и вход зависает.
  if(booting){booting=!!document.querySelector('#boot:not([data-leaving])');if(booting&&performance.now()<rest)return}
  if(dt<(scene.userData.lowPower?.0150:.0105))return;
  previous=t;
  const ease=reduced.matches?1:1-Math.exp(-dt/.042);
  if(lookAt&&!homing){
    const follow=1-Math.exp(-dt/.16);
    target.x+=(lookAt.x-target.x)*follow;target.z+=(lookAt.z-target.z)*follow;
    if(Math.hypot(lookAt.x-target.x,lookAt.z-target.z)<.1)lookAt=null;
  }
  if(homing){
    const {x,z}=scene.userData.home;
    const follow=reduced.matches?1:1-Math.exp(-dt/.09);
    target.x+=(x-target.x)*follow;target.z+=(z-target.z)*follow;
    if(Math.hypot(x-target.x,z-target.z)<.05){target.set(x,0,z);homing=false;}
  }
  focus.lerp(target,ease);
  if(focus.distanceToSquared(target)<1e-8)focus.copy(target);
  yaw+=(angle-yaw)*ease;
  tilt+=(pitch-tilt)*ease;
  distance+=(dist-distance)*ease;
  camera.userData.range=distance;
  const radius=Math.cos(tilt)*distance;
  camera.position.set(
    focus.x+Math.cos(yaw)*radius,
    Math.max(1.5,focus.y+Math.sin(tilt)*distance),
    focus.z+Math.sin(yaw)*radius
  );
  camera.lookAt(focus.x,focus.y+1.2,focus.z);

  // Замер для «Авто»: спокойная база без открытого окна, первые секунды загрузки не в счёт.
  if(t>6&&dt<.25&&!document.querySelector('#sheet.open,#grand,#lesson:not([hidden])')){
    span+=dt;drawn++;if(dt>.045)late++;
    if(span>=3){measured(drawn/span,late/drawn);span=drawn=late=0}
  }else if(dt>=.25)span=drawn=late=0;
  for (const fn of updaters) fn(t);
  // Тени через кадр: глазу незаметно, а работы видеочипу вдвое меньше.
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=!(++ticks%2);
  renderer.render(scene, camera);
  // Отдых считаем от конца кадра: на медленном видео сам кадр длится дольше паузы.
  if(booting)rest=performance.now()+Math.min(1200,Math.max(250,2*dt*1000));
}
animate();

