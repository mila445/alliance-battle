// Общее лечение мелькания (z-fighting) по всей сцене.
//
// Две причины, почему при повороте камеры поверхности мигают друг через друга:
// 1. Полупрозрачные вещи (дым, огонь, конус радара, стекло) пишут в буфер глубины
//    и при смене порядка отрисовки перекрывают то, что за ними.
// 2. Тонкие накладки (полосы, панели, разметка) лежат вплотную к стенам.
//
// Здесь проходим по всей сцене и лечим оба случая сразу.
import { scene } from './core.js';

const THIN = 0.17;

function fixMaterial(m, thin) {
  if (!m || m.userData.__depthFixed) return;
  if (m.transparent) {
    m.depthWrite = false;      // прозрачное больше не закрывает то, что за ним
  }
  if (thin) {
    m.polygonOffset = true;    // тонкую накладку чуть придвигаем к камере
    m.polygonOffsetFactor = -1;
    m.polygonOffsetUnits = -2;
  }
  m.userData.__depthFixed = true;
  m.needsUpdate = true;
}

function isThin(geo) {
  const p = geo && geo.parameters;
  if (!p) return false;
  if (p.width !== undefined && p.height !== undefined && p.depth !== undefined) {
    return Math.min(p.width, p.height, p.depth) < THIN;
  }
  if (p.radiusTop !== undefined && p.height !== undefined) {
    return p.height < THIN;
  }
  return false;
}

export function fixDepth() {
  scene.traverse(o => {
    if (!o.isMesh || !o.material) return;
    const thin = isThin(o.geometry);
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) fixMaterial(m, thin);
  });
}

// сразу и ещё пару раз — модели GLB приходят с задержкой
fixDepth();
setTimeout(fixDepth, 1500);
setTimeout(fixDepth, 5000);
