// Объединяем только неподвижные детали одного материала в локальных координатах.
import { THREE, shadowed } from './core.js';
export function batchStatic(root, skip = []) {
  const groups = new Map();
  for (const m of root.children) {
    if (!m.isMesh || skip.includes(m) || !m.visible || m.material.transparent) continue;
    if (!groups.has(m.material)) groups.set(m.material, []);
    groups.get(m.material).push(m);
  }
  for (const [mat, parts] of groups) {
    if (parts.length < 2) continue;
    const positions = [], normals = [];
    for (const part of parts) {
      part.updateMatrix();
      const g = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry.clone();
      g.applyMatrix4(part.matrix);
      positions.push(...g.attributes.position.array);
      normals.push(...g.attributes.normal.array);
      root.remove(part);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    root.add(shadowed(new THREE.Mesh(geo, mat)));
  }
}
