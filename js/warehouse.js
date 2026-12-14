// Склад: собран из моделей конструктора (пол, стены, окна, дверь, крыша, колонны по углам).
// Это бывшая первая версия штаба; радар, антенны и флаг с крыши убраны.
// На крыше стоит робот-рука: плитки крыши похожи на ящики, рука вытягивает одну (на её месте остаётся пустота),
// кладёт на соседнюю, и плитка телепортируется обратно на своё место. Так по кругу бесконечно.
// Группа стоит в (0, -8): оттуда её берёт js/arrange.js и переносит в клетку.
import { THREE, scene, M, shadowed, updaters } from './core.js';
import { place, loadModel } from './models.js';

const warehouse = new THREE.Group();
warehouse.position.set(0, 0, -8);
scene.add(warehouse);

// Плитка в моделях 2 на 2, масштаб делает здание компактным.
const S = 1.6;          // масштаб одной модели
const T = 2 * S;        // сторона плитки в мире (3.2)
const N = 3;            // здание 3 на 3 плитки
const H = 2.4 * S;      // высота стены
const half = (N * T) / 2;

// пол и крыша; плитки крыши запоминаем, чтобы рука могла их брать
const roofTiles = [];   // индекс = i * N + j
const pending = [];
for (let i = 0; i < N; i++) {
  for (let j = 0; j < N; j++) {
    const x = -half + T / 2 + i * T;
    const z = -half + T / 2 + j * T;
    place(warehouse, 'FloorTile_Basic', x, 0, z, 0, S);
    const roofName = (i + j) % 3 === 0 ? 'RoofTile_Vents' : (i + j) % 3 === 1 ? 'RoofTile_Pipes1' : 'RoofTile_Plate';
    pending.push(
      place(warehouse, roofName, x, H, z, 0, S).then(m => {
        m.userData.home = m.position.clone();
        roofTiles[i * N + j] = m;
      })
    );
  }
}

// стены по периметру: на каждой стороне середина с окном, а на фасаде дверь
const wallNames = ['Wall_1', 'Window_Wall_SideA', 'Wall_2'];
for (let k = 0; k < N; k++) {
  const off = -half + T / 2 + k * T;
  const pick = (side) => (side === 'front' && k === 1) ? 'DoorSingle_Wall_SideA' : wallNames[k];
  place(warehouse, pick('front'), off, 0, half, 0, S);
  place(warehouse, wallNames[(k + 1) % 3], off, 0, -half, 180, S);
  place(warehouse, wallNames[(k + 2) % 3], half, 0, off, 90, S);
  place(warehouse, wallNames[k], -half, 0, off, -90, S);
}

// колонны по углам
for (const [cx, cz] of [[half, half], [-half, half], [half, -half], [-half, -half]]) {
  place(warehouse, 'Column_1', cx, 0, cz, 0, S);
}

// ---------- робот-рука на крыше ----------
// Две вещи ждём: плитки крыши загружены и известна их толщина (по модели RoofTile_Plate).
Promise.all([Promise.all(pending), loadModel('RoofTile_Plate')])
  .then(([, sample]) => {
    const box = new THREE.Box3().setFromObject(sample);
    startArm(box.min.y * S, box.max.y * S);
  })
  .catch(err => console.warn('склад: рука не запущена', err));

function startArm(minS, maxS) {
  const top = H + maxS;          // высота верха крыши
  const th = maxS - minS;        // толщина одной плитки
  const HAND_Y0 = 3.0;           // высота кисти руки в покое (отсчёт от крыши)
  const PALM = 0.9;              // на сколько ниже кисти ладонь захвата

  const armGroup = new THREE.Group();
  armGroup.position.set(0, top, 0);   // стоит посередине крыши
  warehouse.add(armGroup);

  const base = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.0, 0.5, 14), M.darkSteel));
  base.position.y = 0.25;
  armGroup.add(base);

  const turret = new THREE.Group();   // поворачивается вокруг вертикальной оси
  armGroup.add(turret);

  const column = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.55, 3.2, 0.55), M.yellow));
  column.position.y = 1.6;
  turret.add(column);

  const beam = shadowed(new THREE.Mesh(new THREE.BoxGeometry(T + 0.6, 0.4, 0.5), M.yellow));
  beam.position.set(T / 2, 3.2, 0);
  turret.add(beam);

  const joint = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 10), M.darkSteel));
  joint.position.set(0, 3.2, 0);
  turret.add(joint);

  // кисть на конце балки: опускается к плитке и поднимается
  const hand = new THREE.Group();
  hand.position.set(T, HAND_Y0, 0);
  turret.add(hand);
  const rod = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.7, 0.16), M.darkSteel));
  rod.position.y = -0.35 + 0.2;
  hand.add(rod);
  const palm = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.18, 0.8), M.darkSteel));
  palm.position.y = -PALM + 0.09;
  hand.add(palm);
  const clawL = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.45, 0.6), M.orange));
  clawL.position.set(-0.6, -PALM - 0.1, 0);
  hand.add(clawL);
  const clawR = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.45, 0.6), M.orange));
  clawR.position.set(0.6, -PALM - 0.1, 0);
  hand.add(clawR);

  // четыре плитки, доступные руке: по сторонам от центра (+x, +z, -x, -z)
  // угол поворота башни для k-й стороны = -k * π/2
  const SIDES = [7, 5, 1, 3];   // индексы плиток i * N + j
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
  let tile = null;          // плитка, которую рука держит
  let returned = true;      // вернулась ли плитка на своё место
  let placedTile = null;    // плитка, лежащая сейчас на соседней

  // ближайший к текущему углу эквивалентный угол для стороны k (чтобы башня не крутилась лишнее)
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
        // опускаемся, пока ладонь не коснётся верха плитки
        drop = (HAND_Y0 - PALM) * e;
        break;

      case 'grab':
        claw = 1 - k;
        if (k >= 1 && !tile) {
          tile = roofTiles[SIDES[srcK]];
          if (tile) {
            warehouse.remove(tile);
            hand.add(tile);
            // плитка висит под ладонью: её верх касается ладони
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
        // кладём на соседнюю плитку: над ней уже лежит полотно, поэтому опускаемся на толщину меньше
        drop = (HAND_Y0 - PALM - th) * e;
        break;

      case 'release':
        claw = k;
        if (k >= 1 && tile) {
          const dstTile = roofTiles[SIDES[dstK]];
          hand.remove(tile);
          const p = dstTile ? dstTile.userData.home : new THREE.Vector3();
          // плитка лежит на соседней, основанием на её верхе
          tile.position.set(p.x, top - minS, p.z);
          tile.rotation.set(0, 0, 0);
          warehouse.add(tile);
          placedTile = tile;
          tile = null;
        }
        break;

      case 'raise': {
        drop = (HAND_Y0 - PALM - th) * (1 - e);
        // когда рука отошла, плитка телепортируется на своё место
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
        // следующая плитка: следующая сторона по кругу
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
