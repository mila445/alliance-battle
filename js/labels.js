// Подписи зданий: нажми на здание, и появится его название.
// Здания определяются по положению на площадке (x, z) и радиусу. Чтобы добавить новое, допиши строку в BUILDINGS.
// Когда здание переносят в клетку (placeInCell), его строку здесь нужно обновить под центр клетки.
import { THREE, scene, camera } from './core.js';

const BUILDINGS = [
  { name: 'КОМАНДНЫЙ ЦЕНТР',          x: 0,    z: 0,   r: 9 },
  { name: 'КАЗАРМА',                  x: 12.5, z: 2.5, r: 4 },
  { name: 'СКЛАД',                    x: 0,    z: -8,  r: 11 },
  { name: 'ШТАБ КЛАНА',               x: 4,    z: -33, r: 11 },
  { name: 'ИССЛЕДОВАТЕЛЬСКИЙ ПУНКТ',  x: 22,   z: -22, r: 9 },
  { name: 'РАЗВЕДКА',                 x: 24,   z: -4,  r: 7 },
  { name: 'ТАНКОВЫЙ ЗАВОД',           x: -22,  z: -4,  r: 11 },
  { name: 'АНГАР АВИАЦИИ',            x: 24,   z: 12,  r: 11 },
  { name: 'ГОСПИТАЛЬ',                x: -22,  z: -20, r: 9 },
  { name: 'ТОПЛИВНАЯ КАЧАЛКА',        x: -14,  z: 20,  r: 5 },
  { name: 'ТОПЛИВНАЯ КАЧАЛКА',        x: 14,   z: 21,  r: 5 },
  { name: 'ТОПЛИВНАЯ КАЧАЛКА',        x: -21,  z: -2,  r: 4 },
  { name: 'ТОПЛИВНЫЙ РЕЗЕРВУАР',      x: 0,    z: 22,  r: 4 },
  { name: 'ПОЛЕВАЯ КУХНЯ',            x: 20,   z: 4,   r: 5 },
  { name: 'ПОЛЕВАЯ КУХНЯ',            x: 20,   z: -8,  r: 5 },
  { name: 'ПОЛЕВАЯ КУХНЯ',            x: -21,  z: 10,  r: 5 },
  { name: 'ВЕТРОГЕНЕРАТОР',           x: -22,  z: 22,  r: 4 },
  { name: 'ВЕТРОГЕНЕРАТОР',           x: 24,   z: 18,  r: 4 },
  { name: 'ВЕТРОГЕНЕРАТОР',           x: -24,  z: -14, r: 4 },
  { name: 'ОРУДИЕ ОБОРОНЫ',           x: -12,  z: 10,  r: 3 },
  { name: 'ОРУДИЕ ОБОРОНЫ',           x: 12,   z: 10,  r: 3 },
  { name: 'ОРУДИЕ ОБОРОНЫ',           x: -12,  z: -10, r: 3 },
  { name: 'ОРУДИЕ ОБОРОНЫ',           x: 12,   z: -10, r: 3 }
];

const label = document.getElementById('label');
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const hit = new THREE.Vector3();
let hideTimer = 0;

export function tryPickBuilding(clientX, clientY) {
  ndc.x = (clientX / innerWidth) * 2 - 1;
  ndc.y = -(clientY / innerHeight) * 2 + 1;
  ray.setFromCamera(ndc, camera);
  if (!ray.ray.intersectPlane(ground, hit)) return false;

  // ближайшее здание, в радиус которого попал палец
  let best = null, bestD = Infinity;
  for (const b of BUILDINGS) {
    const d = Math.hypot(hit.x - b.x, hit.z - b.z);
    if (d < b.r && d / b.r < bestD) { best = b; bestD = d / b.r; }
  }
  if (!best) return false;

  label.textContent = best.name;
  label.style.opacity = 1;
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => { label.style.opacity = 0; }, 2200);
  return true;
}
