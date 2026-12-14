// Энергия базы: военные ветряки.
import { THREE, scene, shadowed, updaters } from './core.js';

const mTower = new THREE.MeshStandardMaterial({ color: 0x5d6552, metalness: 0.5, roughness: 0.7 });
const mBlade = new THREE.MeshStandardMaterial({ color: 0x2f342b, metalness: 0.3, roughness: 0.6 });
const mBand = new THREE.MeshStandardMaterial({ color: 0xb8892b, roughness: 0.6 });
const mNacelle = new THREE.MeshStandardMaterial({ color: 0x40463a, metalness: 0.6, roughness: 0.5 });
const mBase = new THREE.MeshStandardMaterial({ color: 0x8a8c88, roughness: 0.9 });

const turbines = [];
const blinkers = [];

function makeTurbine() {
  const g = new THREE.Group();

  const base = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 0.8, 12), mBase));
  base.position.y = 0.4;
  g.add(base);

  const tower = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.65, 11, 12), mTower));
  tower.position.y = 6.3;
  g.add(tower);

  for (const y of [3, 6, 9]) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.5 - y * 0.018, 0.54 - y * 0.018, 0.3, 12), mBand);
    band.position.y = y;
    g.add(band);
  }

  const nacelle = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.8, 2.2), mNacelle));
  nacelle.position.set(0, 12, 0);
  g.add(nacelle);

  const rotor = new THREE.Group();
  rotor.position.set(0, 12, 1.25);
  rotor.add(shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 10), mNacelle)));
  for (let i = 0; i < 3; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = (i * Math.PI * 2) / 3;
    const blade = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.35, 4.6, 0.08), mBlade));
    blade.position.y = 2.5;
    blade.rotation.y = 0.25;
    arm.add(blade);
    rotor.add(arm);
  }
  g.add(rotor);
  g.userData.rotor = rotor;

  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff2020 }));
  bulb.position.set(0, 12.55, -0.6);
  g.add(bulb);
  blinkers.push({ bulb, phase: Math.random() * 6 });

  return g;
}

// места для ветряков: [x, z, поворот]
for (const [x, z, ry] of [[-22, 22, 0.4], [24, 18, -0.3], [-24, -14, 0.8]]) {
  const t = makeTurbine();
  t.position.set(x, 0, z);
  t.rotation.y = ry;
  t.userData.speed = 0.9 + Math.random() * 0.4;
  scene.add(t);
  turbines.push(t);
}

updaters.push(time => {
  for (const t of turbines) t.userData.rotor.rotation.z = time * t.userData.speed;
  for (const b of blinkers) b.bulb.visible = Math.sin(time * 2.6 + b.phase) > 0.1;
});
