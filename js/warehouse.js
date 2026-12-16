// Склад: собран из моделей конструктора (пол, стены, окна, дверь, крыша, колонны по углам).
// На крыше стоит робот-рука, собранная из деталей пользователя (Props_Base, Details_*),
// и ящики Props_Crate по углам. Рука вытягивает плитку крыши (как ящик), кладёт на соседнюю,
// плитка телепортируется назад на своё место. По кругу бесконечно.
// Группа стоит в (0, -8): оттуда её берёт js/arrange.js и переносит в клетку.
import { THREE, scene, M, shadowed, updaters } from './core.js';
import { place, loadModel } from './models.js';

const warehouse = new THREE.Group();
warehouse.position.set(0, 0, -8);
scene.add(warehouse);

const S = 1.6;          // масштаб одной модели
const T = 2 * S;        // сторона плитки (3.2)
const N = 3;            // здание 3 на 3 плитки
const H = 2.4 * S;      // высота стены
const half = (N * T) / 2;

// все модели корпуса собираются в список: когда загрузятся, arrange.js перемерит склад и впишет в клетку
const all = [];
const P = (...a) => { const p = place(...a); all.push(p); return p; };

// Загружает модель и подгоняет под нужный размер.
// length: нужная длина самой длинной стороны; along: 'x' или 'y' - куда повернуть длинную сторону;
// center: true - центр по высоте в нуле, иначе низ в нуле.
async function fit(name, length, along = null, center = false) {
  const m = await loadModel(name);
  const g = new THREE.Group();
  g.add(m);
  let box = new THREE.Box3().setFromObject(m);
  const size = box.getSize(new THREE.Vector3());
  const longest = size.x >= size.y && size.x >= size.z ? 'x' : (size.y >= size.z ? 'y' : 'z');
  if (along === 'y') {
    if (longest === 'x') m.rotation.z = Math.PI / 2;
    else if (longest === 'z') m.rotation.x = Math.PI / 2;
  } else if (along === 'x') {
    if (longest === 'y') m.rotation.z = Math.PI / 2;
    else if (longest === 'z') m.rotation.y = Math.PI / 2;
  }
  m.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(m);
  const c = box.getCenter(new THREE.Vector3());
  m.position.x -= c.x;
  m.position.z -= c.z;
  m.position.y -= center ? c.y : box.min.y;
  const s = length / Math.max(size.x, size.y, size.z);
  g.scale.setScalar(s);
  return g;
}

const roofTiles = [];   // индекс = i * N + j
const pending = [];
for (let i = 0; i < N; i++) {
  for (let j = 0; j < N; j++) {
    const x = -half + T / 2 + i * T;
    const z = -half + T / 2 + j * T;
    P(warehouse, 'FloorTile_Basic', x, 0, z, 0, S);
    const roofName = (i + j) % 3 === 0 ? 'RoofTile_Vents' : (i + j) % 3 === 1 ? 'RoofTile_Pipes1' : 'RoofTile_Plate';
    pending.push(
      P(warehouse, roofName, x, H, z, 0, S).then(m => {
        m.userData.home = m.position.clone();
        roofTiles[i * N + j] = m;
      })
    );
  }
}

const wallNames = ['Wall_1', 'Window_Wall_SideA', 'Wall_2'];
for (let k = 0; k < N; k++) {
  const off = -half + T / 2 + k * T;
  const pick = (side) => (side === 'front' && k === 1) ? 'DoorSingle_Wall_SideA' : wallNames[k];
  P(warehouse, pick('front'), off, 0, half, 0, S);
  P(warehouse, wallNames[(k + 1) % 3], off, 0, -half, 180, S);
  P(warehouse, wallNames[(k + 2) % 3], half, 0, off, 90, S);
  P(warehouse, wallNames[k], -half, 0, off, -90, S);
}

for (const [cx, cz] of [[half, half], [-half, half], [half, -half], [-half, -half]]) {
  P(warehouse, 'Column_1', cx, 0, cz, 0, S);
}

export const warehouseReady = Promise.allSettled(all);

// ---------- робот-рука на крыше ----------
Promise.all([Promise.all(pending), loadModel('RoofTile_Plate')])
  .then(([, sample]) => {
    const box = new THREE.Box3().setFromObject(sample);
    startArm(box.min.y * S, box.max.y * S);
  })
  .catch(err => console.warn('склад: рука не запущена', err));

function startArm(minS, maxS) {
  const top = H + maxS;
  const th = maxS - minS;
  const HAND_Y0 = 3.0;
  const PALM = 0.9;

  // ящики из моделей на углах крыши
  for (const [cx, cz, r] of [[T, T, 20], [-T, T, -15], [T, -T, 40], [-T, -T, -30]]) {
    fit('Props_Crate', 1.3).then(g => {
      g.position.set(cx, top, cz);
      g.rotation.y = THREE.MathUtils.degToRad(r);
      warehouse.add(g);
    }).catch(() => {});
  }

  const armGroup = new THREE.Group();
  armGroup.position.set(0, top, 0);
  warehouse.add(armGroup);

  const turret = new THREE.Group();
  armGroup.add(turret);

  const add = (parent, promise, x, y, z) => promise.then(g => {
    g.position.set(x, y, z);
    parent.add(g);
  }).catch(err => console.warn('склад: деталь руки не загрузилась', err));

  // основание не вращается, остальное вращается
  add(armGroup, fit('Props_Base', 2.0), 0, 0, 0);
  add(turret, fit('Details_Cylinder_Long', 3.3, 'y'), 0, 0.2, 0);
  add(turret, fit('Details_Pipes_Long', T + 0.8, 'x', true), T / 2, 3.2, 0);
  add(turret, fit('Details_Hexagon', 0.9, null, true), 0, 3.2, 0);

  const hand = new THREE.Group();
  hand.position.set(T, HAND_Y0, 0);
  turret.add(hand);
  add(hand, fit('Details_Cylinder', 0.8, 'y'), 0, -0.7, 0);
  add(hand, fit('Details_Plate_Small', 1.1, null, true), 0, -PALM + 0.09, 0);
  const clawL = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.45, 0.6), M.orange));
  clawL.position.set(-0.6, -PALM - 0.1, 0);
  hand.add(clawL);
  const clawR = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.45, 0.6), M.orange));
  clawR.position.set(0.6, -PALM - 0.1, 0);
  hand.add(clawR);

  const SIDES = [7, 5, 1, 3];
  const sideAngle = k => -k * Math.PI / 2;

  function ease(k) { return k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; }

  const STAGES = [
    { name: 'toSrc', dur: 1.4 },
    { name: 'lowerSrc', dur: 1.0 },
    { name: 'grab', dur: 0.4 },
    { name: 'lift', dur: 1.0 },
    { name: 'toDst', dur: 1.3 },
    { name: 'lowerDst', dur: 1.0 },
    { name: 'release', dur: 0.5 },
    { name: 'raise', dur: 1.1 }
  ];

  let stage = 0, stageT = 0, lastT = 0;
  let srcK = 0, dstK = 1;
  let ang = 0, angFrom = 0, angTo = 0;
  let drop = 0;
  let claw = 1;
  let tile = null;
  let returned = true;
  let placedTile = null;

  function nearestAngle(k, from) {
    const base = sideAngle(k);
    return base + Math.PI * 2 * Math.round((from - base) / (Math.PI * 2));
  }

  angTo = nearestAngle(srcK, 0);

  updaters.push(t => {
    const dt = Math.min(0.05, t - lastT || 0.016);
    lastT = t;
    stageT += dt;

    const st = STAGES[stage];
    const k = Math.min(1, stageT / st.dur);
    const e = ease(k);

    switch (st.name) {
      case 'toSrc':
        ang = angFrom + (angTo - angFrom) * e;
        break;

      case 'lowerSrc':
        drop = (HAND_Y0 - PALM) * e;
        break;

      case 'grab':
        claw = 1 - k;
        if (k >= 1 && !tile) {
          tile = roofTiles[SIDES[srcK]];
          if (tile) {
            warehouse.remove(tile);
            hand.add(tile);
            tile.position.set(0, -PALM - maxS, 0);
            tile.rotation.set(0, 0, 0);
            returned = false;
          }
        }
        break;

      case 'lift':
        drop = (HAND_Y0 - PALM) * (1 - e);
        break;

      case 'toDst':
        ang = angTo + (sideAngle(dstK) + (angTo - sideAngle(srcK)) - angTo) * e;
        break;

      case 'lowerDst':
        drop = (HAND_Y0 - PALM - th) * e;
        break;

      case 'release':
        claw = k;
        if (k >= 1 && tile) {
          const dstTile = roofTiles[SIDES[dstK]];
          hand.remove(tile);
          const p = dstTile ? dstTile.userData.home : new THREE.Vector3();
          tile.position.set(p.x, top - minS, p.z);
          tile.rotation.set(0, 0, 0);
          warehouse.add(tile);
          placedTile = tile;
          tile = null;
        }
        break;

      case 'raise': {
        drop = (HAND_Y0 - PALM - th) * (1 - e);
        if (!returned && placedTile && k > 0.35) {
          placedTile.position.copy(placedTile.userData.home);
          placedTile = null;
          returned = true;
        }
        break;
      }
    }

    if (stageT >= st.dur) {
      stageT = 0;
      stage++;
      if (stage >= STAGES.length) {
        stage = 0;
        srcK = (srcK + 1) % 4;
        dstK = (srcK + 1) % 4;
        angFrom = ang;
        angTo = nearestAngle(srcK, ang);
      }
    }

    turret.rotation.y = ang;
    hand.position.y = HAND_Y0 - drop;
    const gap = 0.45 + claw * 0.2;
    clawL.position.x = -gap - 0.12;
    clawR.position.x = gap + 0.12;
  });
}
