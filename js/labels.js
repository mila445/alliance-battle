// Подписи зданий: нажми на здание, и появится его название.
// Здания определяются по центру их клетки (x, z) и радиусу. Центр клетки = (номер клетки + 0.5) * 5.
// Чтобы добавить новое здание, допиши строку в BUILDINGS и поставь его в js/arrange.js.
// key — ключ здания для экономики (панель в js/hud.js): pump:0, wind:2, warehouse, voenkomat …
import { THREE, scene, camera } from './core.js';

const BUILDINGS = [
  { name: 'КОМАНДНЫЙ ЦЕНТР',          x: 0,     z: 0,     r: 7 },
  { name: 'КАЗАРМА',                  x: 12.5,  z: 2.5,   r: 2.8 },
  { name: 'СКЛАД',                    x: -12.5, z: 12.5,  r: 2.8 , key: 'warehouse' },
  { name: 'ШТАБ КЛАНА',               x: -2.5,  z: -12.5, r: 2.8 },
  { name: 'ИССЛЕДОВАТЕЛЬСКИЙ ЦЕНТР',  x: 7.5,   z: -12.5, r: 2.8 },
  { name: 'РАЗВЕДКА',                 x: 12.5,  z: -7.5,  r: 2.8 },
  { name: 'ТАНКОВЫЙ ЗАВОД',           x: -12.5, z: 2.5,   r: 2.8 },
  { name: 'АНГАР АВИАЦИИ',            x: 12.5,  z: 12.5,  r: 2.8 },
  { name: 'ГОСПИТАЛЬ',                x: -12.5, z: -7.5,  r: 2.8 },
  { name: 'БУНКЕР',                   x: 2.5,   z: -17.5, r: 2.8 },
  { name: 'ВОЕНКОМАТ',                x: -12.5, z: 22.5,  r: 2.8 , key: 'voenkomat' },
  { name: 'ТОПЛИВНАЯ КАЧАЛКА',        x: -2.5,  z: 12.5,  r: 2.8 , key: 'pump:0' },
  { name: 'ТОПЛИВНАЯ КАЧАЛКА',        x: 7.5,   z: 12.5,  r: 2.8 , key: 'pump:1' },
  { name: 'ТОПЛИВНАЯ КАЧАЛКА',        x: -2.5,  z: 22.5,  r: 2.8 , key: 'pump:2' },
  { name: 'ТОПЛИВНЫЙ РЕЗЕРВУАР',      x: 7.5,   z: 22.5,  r: 2.8 },
  { name: 'ПОЛЕВАЯ КУХНЯ',            x: 22.5,  z: 2.5,   r: 2.8 , key: 'kitchen:0' },
  { name: 'ПОЛЕВАЯ КУХНЯ',            x: 22.5,  z: -7.5,  r: 2.8 , key: 'kitchen:1' },
  { name: 'ПОЛЕВАЯ КУХНЯ',            x: 22.5,  z: 12.5,  r: 2.8 , key: 'kitchen:2' },
  { name: 'ВЕТРОГЕНЕРАТОР',           x: -22.5, z: 12.5,  r: 2.8 , key: 'wind:0' },
  { name: 'ВЕТРОГЕНЕРАТОР',           x: -22.5, z: 2.5,   r: 2.8 , key: 'wind:1' },
  { name: 'ВЕТРОГЕНЕРАТОР',           x: -22.5, z: -7.5,  r: 2.8 , key: 'wind:2' },
  { name: 'ОРУДИЕ ОБОРОНЫ',           x: -17.5, z: 17.5,  r: 2.5 },
  { name: 'ОРУДИЕ ОБОРОНЫ',           x: 17.5,  z: 17.5,  r: 2.5 },
  { name: 'ОРУДИЕ ОБОРОНЫ',           x: -17.5, z: -17.5, r: 2.5 },
  { name: 'ОРУДИЕ ОБОРОНЫ',           x: 17.5,  z: -17.5, r: 2.5 }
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
  // экономика (js/hud.js): открыть панель здания или закрыть, если нажали мимо
  window.dispatchEvent(new CustomEvent('building', { detail: best }));
  if (!best) return false;

  label.textContent = best.name;
  label.style.opacity = 1;
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => { label.style.opacity = 0; }, 2200);
  return true;
}
