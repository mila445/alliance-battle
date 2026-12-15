// Белый бетонный бункер-модель на крыше нижнего яруса штаба (перед командным постом).
import { THREE } from './core.js';
import { hq } from './hq.js';
import { loadGLB } from './models.js';

loadGLB('concrete_bunker').then(m => {
  const g = new THREE.Group();
  g.add(m);
  const b = new THREE.Box3().setFromObject(m);
  const sz = b.getSize(new THREE.Vector3());
  const c = b.getCenter(new THREE.Vector3());
  m.position.set(-c.x, -b.min.y, -c.z);
  g.scale.setScalar(3.3 / Math.max(sz.x, sz.z));
  g.position.set(0, 2.02, 2.75);
  g.rotation.y = 0;
  hq.add(g);
}).catch(() => {});
