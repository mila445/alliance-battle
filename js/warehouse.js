// Склад: собран из моделей конструктора (пол, стены, окна, дверь, крыша, колонны по углам).
// Это бывшая первая версия штаба; радар, антенны и флаг с крыши убраны.
// Группа стоит в (0, -8): оттуда её берёт js/arrange.js и переносит в клетку.
import { THREE, scene } from './core.js';
import { place } from './models.js';

const warehouse = new THREE.Group();
warehouse.position.set(0, 0, -8);
scene.add(warehouse);

// Плитка в моделях 2 на 2, масштаб делает здание компактным.
const S = 1.6;          // масштаб одной модели
const T = 2 * S;        // сторона плитки в мире
const N = 3;            // здание 3 на 3 плитки
const H = 2.4 * S;      // высота стены
const half = (N * T) / 2;

// пол и крыша
for (let i = 0; i < N; i++) {
  for (let j = 0; j < N; j++) {
    const x = -half + T / 2 + i * T;
    const z = -half + T / 2 + j * T;
    place(warehouse, 'FloorTile_Basic', x, 0, z, 0, S);
    const roofName = (i + j) % 3 === 0 ? 'RoofTile_Vents' : (i + j) % 3 === 1 ? 'RoofTile_Pipes1' : 'RoofTile_Plate';
    place(warehouse, roofName, x, H, z, 0, S);
  }
}

// стены по периметру: на каждой стороне середина с окном, а на фасаде дверь
const wallNames = ['Wall_1', 'Window_Wall_SideA', 'Wall_2'];
for (let k = 0; k < N; k++) {
  const off = -half + T / 2 + k * T;
  const pick = (side) => (side === 'front' && k === 1) ? 'DoorSingle_Wall_SideA' : wallNames[k];
  place(warehouse, pick('front'), off, 0, half, 0, S);
  place(warehouse, wallNames[(k + 1) % 3], off, 0, -half, 180, S);
  place(warehouse, wallNames[(k + 2) % 3], half, 0, off, 90, S);
  place(warehouse, wallNames[k], -half, 0, off, -90, S);
}

// колонны по углам
for (const [cx, cz] of [[half, half], [-half, half], [half, -half], [-half, -half]]) {
  place(warehouse, 'Column_1', cx, 0, cz, 0, S);
}
