// Дополнения к штабу из моделей Mint (CC0, папка models). Сам штаб (hq.js) не меняется.
// Каждая модель подгоняется под заданный размер и ставится низом на указанную высоту.
import { THREE } from './core.js';
import { hq } from './hq.js';
import { loadGLB } from './models.js';

function addGLB(name, size, x, y, z, rotDeg = 0) {
  loadGLB(name).then(m => {
    const g = new THREE.Group();
    g.add(m);
    const b = new THREE.Box3().setFromObject(m);
    const sz = b.getSize(new THREE.Vector3());
    const c = b.getCenter(new THREE.Vector3());
    m.position.set(-c.x, -b.min.y, -c.z);
    g.scale.setScalar(size / Math.max(sz.x, sz.y, sz.z));
    g.position.set(x, y, z);
    g.rotation.y = THREE.MathUtils.degToRad(rotDeg);
    hq.add(g);
  }).catch(err => console.warn('штаб: модель не загрузилась', name, err));
}

// крыша нижнего яруса штаба на высоте ~2.0, сдвиг здания по z = 0.1
addGLB('low_poly_wooden_watchtower', 2.8, -3.8, 2.0, -0.6, 0);   // сторожевая вышка на левом крыле
 addGLB('security_guard_house', 1.4, 3.8, 2.0, -0.7, 180);       // будка охраны на правом крыле
