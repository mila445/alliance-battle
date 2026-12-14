// Казарма: длинное здание, а перед ним беговая дорожка, по которой бегают бойцы.
// Всё вместе занимает одну клетку: здание почти на всю ширину клетки, дорожка перед входом.
import { THREE, M, shadowed, updaters, placeInCell, CELL } from './core.js';

const TRACK_RX = 5.8, TRACK_RZ = 2.4; // радиусы овальной дорожки
const TRACK_W = 0.9;                   // половина ширины полотна дорожки
const TRACK_CZ = 6.7;                  // центр дорожки: прямо перед крыльцом здания

const mTrack = new THREE.MeshStandardMaterial({ color: 0x6a4a3a, roughness: 1 });
const mSkin = new THREE.MeshStandardMaterial({ color: 0xd2a77c, roughness: 0.8 });
const mUniform = new THREE.MeshStandardMaterial({ color: 0x55603f, roughness: 0.9 });
const mHelmet = new THREE.MeshStandardMaterial({ color: 0x3f4a30, roughness: 0.7, metalness: 0.2 });
const mBoots = new THREE.MeshStandardMaterial({ color: 0x25211c, roughness: 1 });

const barracks = new THREE.Group();

// ---------- беговая дорожка (овальное кольцо перед зданием) ----------
const ringShape = new THREE.Shape();
ringShape.absellipse(0, 0, TRACK_RX + TRACK_W, TRACK_RZ + TRACK_W, 0, Math.PI * 2, false);
const hole = new THREE.Path();
hole.absellipse(0, 0, TRACK_RX - TRACK_W, TRACK_RZ - TRACK_W, 0, Math.PI * 2, true);
ringShape.holes.push(hole);
const track = new THREE.Mesh(new THREE.ShapeGeometry(ringShape, 48), mTrack);
track.rotation.x = -Math.PI / 2;
track.position.set(0, 0.08, TRACK_CZ);
track.receiveShadow = true;
barracks.add(track);

// разметка полос
for (const k of [-0.5, 0.5]) {
  const pts = [];
  for (let i = 0; i <= 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    pts.push(new THREE.Vector3(
      Math.cos(a) * (TRACK_RX + k), 0.1, TRACK_CZ + Math.sin(a) * (TRACK_RZ + k)
    ));
  }
  barracks.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xd9d4c0 })));
}

// ---------- здание казармы ----------
const foundation = shadowed(new THREE.Mesh(new THREE.BoxGeometry(14, 0.5, 5.4), M.concrete));
foundation.position.y = 0.25;
barracks.add(foundation);

const body = shadowed(new THREE.Mesh(new THREE.BoxGeometry(13, 3.0, 4.6), M.olive));
body.position.y = 2.0;
barracks.add(body);

// двускатная крыша
const roofShape = new THREE.Shape();
roofShape.moveTo(-2.6, 0);
roofShape.lineTo(0, 1.4);
roofShape.lineTo(2.6, 0);
roofShape.lineTo(-2.6, 0);
const roof = shadowed(new THREE.Mesh(
  new THREE.ExtrudeGeometry(roofShape, { depth: 13.6, bevelEnabled: false }),
  M.darkSteel
));
roof.rotation.y = Math.PI / 2;
roof.position.set(-6.8, 3.5, 0);
barracks.add(roof);

// окна по обеим длинным сторонам
for (let i = -5; i <= 5; i += 2.2) {
  for (const z of [2.32, -2.32]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 0.1), M.glass);
    w.position.set(i, 2.3, z);
    barracks.add(w);
  }
}

// дверь и крыльцо
const door = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.0, 0.2), M.darkSteel));
door.position.set(0, 1.5, 2.4);
barracks.add(door);
const step = shadowed(new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.3, 1.0), M.concrete));
step.position.set(0, 0.5, 2.9);
barracks.add(step);

// звезда над входом
const star = new THREE.Mesh(
  new THREE.CylinderGeometry(0.4, 0.4, 0.1, 5),
  new THREE.MeshBasicMaterial({ color: 0xc9a24a })
);
star.rotation.x = Math.PI / 2;
star.position.set(0, 3.0, 2.4);
barracks.add(star);

// труба на крыше
const chimney = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.6, 0.7), M.concrete));
chimney.position.set(4, 4.6, -0.6);
barracks.add(chimney);

// ---------- бегущий боец ----------
function soldier() {
  const g = new THREE.Group();

  const torso = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.8, 0.32), mUniform));
  torso.position.y = 1.35;
  g.add(torso);

  const head = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), mSkin));
  head.position.y = 1.97;
  g.add(head);

  const helmet = shadowed(new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 10, 8, 0, Math.PI * 2, 0, Math.PI / 1.9), mHelmet
  ));
  helmet.position.y = 2.02;
  g.add(helmet);

  const limbs = {};
  for (const [name, x, y, len, mat] of [
    ['armL', -0.37, 1.7, 0.7, mUniform],
    ['armR', 0.37, 1.7, 0.7, mUniform],
    ['legL', -0.15, 0.95, 0.95, mUniform],
    ['legR', 0.15, 0.95, 0.95, mUniform]
  ]) {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, 0);
    const limb = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.2, len, 0.2), mat));
    limb.position.y = -len / 2;
    pivot.add(limb);
    if (name.startsWith('leg')) {
      const boot = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.36), mBoots));
      boot.position.set(0, -len + 0.05, 0.06);
      pivot.add(boot);
    }
    g.add(pivot);
    limbs[name] = pivot;
  }

  g.userData.limbs = limbs;
  g.scale.setScalar(0.85);
  return g;
}

const runners = [];
const RUNNERS = 8;
for (let i = 0; i < RUNNERS; i++) {
  const s = soldier();
  s.userData.offset = (i / RUNNERS) * Math.PI * 2;
  s.userData.lane = (i % 2 === 0 ? -0.5 : 0.5) * 0.9;
  // сразу ставим на дорожку, чтобы габарит считался правильно
  s.position.set(TRACK_RX, 0.08, TRACK_CZ);
  barracks.add(s);
  runners.push(s);
}

// Казарма занимает одну клетку: колонка 2, ряд 0 справа от штаба.
// Здание получается почти во всю ширину клетки, дорожка с бойцами лежит перед ним внутри клетки.
placeInCell(barracks, 12.5, 2.5, CELL * 1.08);

updaters.push(t => {
  const speed = 0.35; // скорость движения по дорожке, радиан в секунду
  for (const s of runners) {
    const a = s.userData.offset + t * speed;
    const rx = TRACK_RX + s.userData.lane;
    const rz = TRACK_RZ + s.userData.lane;
    const x = Math.cos(a) * rx;
    const z = TRACK_CZ + Math.sin(a) * rz;
    s.position.set(x, 0.08, z);

    // лицом по ходу движения
    const dx = -Math.sin(a) * rx;
    const dz = Math.cos(a) * rz;
    s.rotation.y = Math.atan2(dx, dz);

    // шаг: руки и ноги качаются в противофазе
    const swing = Math.sin(t * 9 + s.userData.offset * 3) * 0.9;
    const L = s.userData.limbs;
    L.legL.rotation.x = swing;
    L.legR.rotation.x = -swing;
    L.armL.rotation.x = -swing * 0.9;
    L.armR.rotation.x = swing * 0.9;
    s.position.y = 0.08 + Math.abs(Math.cos(t * 9 + s.userData.offset * 3)) * 0.06;
  }
  star.rotation.z = Math.sin(t * 1.5) * 0.15;
});
