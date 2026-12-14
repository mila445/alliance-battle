// Исследовательский пункт: огромная спутниковая тарелка на опоре, лаборатория и мигающие огни.
import { THREE, scene, M, shadowed, updaters } from './core.js';

const RX = 22, RZ = -22; // положение пункта на площадке

const mDish = new THREE.MeshStandardMaterial({ color: 0xc4c9cc, metalness: 0.7, roughness: 0.35, side: THREE.DoubleSide });
const mDishRib = new THREE.MeshStandardMaterial({ color: 0x6f757a, metalness: 0.8, roughness: 0.4 });

const post = new THREE.Group();
post.position.set(RX, 0, RZ);
scene.add(post);

// ---------- бетонная площадка ----------
const slab = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(7, 7.4, 0.6, 24), M.concrete));
slab.position.y = 0.3;
post.add(slab);

const ring = new THREE.Mesh(
  new THREE.TorusGeometry(6.2, 0.08, 6, 48),
  new THREE.MeshBasicMaterial({ color: 0xe0b83a })
);
ring.rotation.x = Math.PI / 2;
ring.position.y = 0.62;
post.add(ring);

// ---------- опора и поворотная платформа ----------
const pedestal = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.6, 2.4, 14), M.darkSteel));
pedestal.position.y = 1.8;
post.add(pedestal);

const turntable = new THREE.Group();        // вращается вокруг вертикальной оси
turntable.position.y = 3.2;
post.add(turntable);

const turnBase = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.5, 16), M.steel));
turntable.add(turnBase);

// две стойки-вилки
for (const z of [-1.0, 1.0]) {
  const arm = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.4, 3.4, 0.4), M.yellow));
  arm.position.set(0, 1.9, z);
  turntable.add(arm);
}

// ---------- сама тарелка ----------
const tilt = new THREE.Group();             // наклоняется вверх-вниз
tilt.position.set(0, 3.4, 0);
turntable.add(tilt);

// параболоид: полусфера, повёрнутая раструбом вперёд
const dishBowl = shadowed(new THREE.Mesh(
  new THREE.SphereGeometry(5.6, 40, 20, 0, Math.PI * 2, 0, Math.PI / 3.1),
  mDish
));
dishBowl.rotation.z = -Math.PI / 2;           // раструб смотрит по +X
dishBowl.position.x = -4.5;
tilt.add(dishBowl);

// рёбра жёсткости: радиальные спицы по раструбу
for (let i = 0; i < 12; i++) {
  const rib = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 4.9), mDishRib);
  const a = (i / 12) * Math.PI * 2;
  rib.position.set(0.55, Math.sin(a) * 2.45, Math.cos(a) * 2.45);
  rib.rotation.x = -a;
  rib.rotation.y = Math.PI / 2;
  rib.scale.set(1, 1, 0.01);
  tilt.add(rib);
}

// обод тарелки
const rim = shadowed(new THREE.Mesh(new THREE.TorusGeometry(4.55, 0.12, 8, 48), mDishRib));
rim.rotation.y = Math.PI / 2;
rim.position.x = 0.7;
tilt.add(rim);

// штанга и приёмник в фокусе
const boom = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 5.4, 8), M.darkSteel));
boom.rotation.z = Math.PI / 2;
boom.position.x = 3.4;
tilt.add(boom);

const feed = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.18, 0.7, 10), M.orange));
feed.rotation.z = Math.PI / 2;
feed.position.x = 6.1;
tilt.add(feed);

const feedLight = new THREE.Mesh(
  new THREE.SphereGeometry(0.16, 8, 8),
  new THREE.MeshBasicMaterial({ color: 0x40ff80 })
);
feedLight.position.x = 6.55;
tilt.add(feedLight);

// ---------- здание-лаборатория рядом ----------
const lab = new THREE.Group();
lab.position.set(-3.8, 0, 5.2);
post.add(lab);

const labBody = shadowed(new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.6, 3.4), M.olive));
labBody.position.y = 1.9;
lab.add(labBody);

const labRoof = shadowed(new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.3, 3.8), M.darkSteel));
labRoof.position.y = 3.35;
lab.add(labRoof);

for (const x of [-1.6, 0, 1.6]) {
  const w = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.8, 0.1), M.glass);
  w.position.set(x, 2.2, 1.75);
  lab.add(w);
}

const labDoor = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.7, 0.15), M.darkSteel));
labDoor.position.set(2.0, 1.35, 1.75);
lab.add(labDoor);

// маленькая антенна на лаборатории с красным огнём
const labMast = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 2.4, 6), M.darkSteel));
labMast.position.set(-1.8, 4.7, 0);
lab.add(labMast);
const labBulb = new THREE.Mesh(
  new THREE.SphereGeometry(0.18, 8, 8),
  new THREE.MeshBasicMaterial({ color: 0xff2020 })
);
labBulb.position.set(-1.8, 5.95, 0);
lab.add(labBulb);

// ---------- движение: поворот и «раскрытие» ----------
updaters.push(t => {
  // медленный поворот платформы туда-сюда, как при поиске сигнала
  turntable.rotation.y = Math.sin(t * 0.25) * 1.6 + t * 0.12;

  // наклон: тарелка то опускается к горизонту, то поднимается к зениту
  tilt.rotation.z = 0.55 + Math.sin(t * 0.45) * 0.45;

  // приёмник мигает зелёным, как будто ловит сигнал
  feedLight.visible = Math.sin(t * 5) > -0.2;

  // красный огонь на лаборатории
  labBulb.visible = Math.sin(t * 2.4) > 0.1;
});
