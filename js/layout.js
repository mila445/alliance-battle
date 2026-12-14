// Раскладка по клеткам. Площадка 50 на 50, клетка 5 на 5, всего 10 на 10 клеток.
// Каждое здание занимает одну клетку, штаб занимает четыре (10 на 10) в центре.
// Здания автоматически уменьшаются под размер клетки.
import { THREE, scene, updaters } from './core.js';

export const CELL = 5;
const FIT = 0.84; // доля клетки, которую занимает здание (остальное зазор)

// Клетки задаются номерами колонки и ряда от -5 до 4 (центр базы между клетками -1 и 0).
// Центр клетки в мире: (колонка + 0.5) * CELL.
export function cellCenter(col, row) {
  return new THREE.Vector3((col + 0.5) * CELL, 0, (row + 0.5) * CELL);
}

// Подгоняет группу под клетку: масштабирует так, чтобы габарит по плоскости не превышал side,
// ставит основанием на землю и центрирует. Анимации внутри группы не страдают.
export function fitToCell(group, side, centerX, centerZ) {
  // обёртка, чтобы не трогать внутренние координаты
  const holder = new THREE.Group();
  scene.add(holder);
  holder.add(group);
  group.position.set(0, 0, 0);
  group.rotation.set(0, group.rotation.y, 0);
  group.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(group);
  const size = new THREE.Vector3();
  box.getSize(size);
  const k = (side * FIT) / Math.max(size.x, size.z, 0.001);
  holder.scale.setScalar(k);

  // центрируем по габариту и опускаем на землю
  const c = new THREE.Vector3();
  box.getCenter(c);
  holder.position.set(centerX - c.x * k, -box.min.y * k, centerZ - c.z * k);
  return holder;
}
