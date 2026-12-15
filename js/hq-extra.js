// Дополнения к штабу: модели Mint (CC0) и детали «настоящего командного центра»:
// светящиеся экраны в окнах поста, звёзда на фасаде, флаги. Сам штаб (hq.js) не меняется.
import { THREE, M, shadowed, updaters } from './core.js';
import { hq } from './hq.js';
import { loadGLB } from './models.js';

const DZ = 0.1;   // сдвиг здания штаба по z

function addGLB(name, size, x, y, z, rotDeg = 0) {
  loadGLB(name).then(m => {
    const g = new THREE.Group();
    g.add(m);
    const b = new THREE.Box3().setFromObject(m);
    const sz = b.getSize(new THREE.Vector3());
    const c = b.getCenter(new THREE.Vector3());
    m.position.set(-c.x, -b.min.y, -c.z);
    g.scale.setScalar(size / Math.max(sz.x, sz.y, sz.z));
    g.position.set(x, y, z + DZ);
    g.rotation.y = THREE.MathUtils.degToRad(rotDeg);
    hq.add(g);
  }).catch(err => console.warn('штаб: модель не загрузилась', name, err));
}

addGLB('low_poly_wooden_watchtower', 2.8, -3.8, 2.0, -0.6, 0);   // сторожевая вышка на левом крыле
adgLBPlaceholder();
function adgLBPlaceholder() {}
addGLB('security_guard_house', 1.4, 3.8, 2.0, -0.7, 180);       // будка охраны на правом крыле

// ---------- светящиеся экраны командного поста ----------
const screenMat = new THREE.MeshBasicMaterial({ color: 0x55c8ff, transparent: true, opacity: 0.55 });
function screen(w, h, d, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), screenMat);
  m.position.set(x, y, z + DZ);
  hq.add(m);
}
screen(4.6, 0.45, 0.04, 0, 2.95, 1.88);    // фронт
screen(0.04, 0.45, 3.6, 2.88, 2.95, -0.8); // правый бок
screen(0.04, 0.45, 3.6, -2.88, 2.95, -0.8);// левый бок

// ---------- золотая звезда на фасаде поста ----------
const goldMat = new THREE.MeshStandardMaterial({ color: 0xe0b020, metalness: 0.6, roughness: 0.35, emissive: 0x3a2a00 });
const star = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 5), goldMat));
star.rotation.x = Math.PI / 2;
star.position.set(0, 3.75, 1.88 + DZ);
hq.add(star);

// ---------- флаги на крыше низнего яруса ----------
const flags = [];
for (const sx of [-1, 1]) {
  const pole = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.6, 6), M.steel));
  pole.position.set(sx * 4.3, 3.3, 3.4 + DZ);
  hq.add(pole);
  const flag = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 0.55),
    new THREE.MeshBasicMaterial({ color: sx < 0 ? 0x56603a : 0xe0b020, side: THREE.DoubleSide })
  );
  flag.position.set(sx * 4.3 + 0.48, 4.3, 3.4 + DZ);
  hq.add(flag);
  flags.push(flag);
}

updaters.push(t => {
  screenMat.opacity = 0.45 + Math.sin(t * 2.2) * 0.15;
  for (const f of flags) f.rotation.y = Math.sin(t * 3) * 0.3;
  star.rotation.z = Math.sin(t * 0.8) * 0.08;
});
