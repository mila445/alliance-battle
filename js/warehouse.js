// Склад: собран из моделей конструктора (пол, стены, окна, дверь, крыша, колонны по углам).
// Это бывшая первая версия штаба; радар, антенны и флаг с крыши убраны.
// Перед входом стоит робот-рука, которая перекладывает ящики между двумя стопками.
// Группа стоит в (0, -8): оттуда её берёт js/arrange.js и переносит в клетку.
import { THREE, scene, M, shadowed, updaters } from './core.js';
import { place } from './models.js';

const warehouse = new THREE.Group();
warehouse.position.set(0, 0, -8);
scene.add(warehouse);

// Плитка в моделях 2 на 2, масштаб делает здание компактным.
const S = 1.6;          // масштаб одной модели
const T = 2 * S;        // сторона плитки в мире
const N = 3;            // здание 3 на 3 плитки
const H = 2.4 * S;      // высота стены
const half = (N * T) / 2;

// пол и крыша
for (let i = 0; i < N; i++) {
  for (let j = 0; j < N; j++) {
    const x = -half + T / 2 + i * T;
    const z = -half + T / 2 + j * T;
    place(warehouse, 'FloorTile_Basic', x, 0, z, 0, S);
    const roofName = (i + j) % 3 === 0 ? 'RoofTile_Vents' : (i + j) % 3 === 1 ? 'RoofTile_Pipes1' : 'RoofTile_Plate';
    place(warehouse, roofName, x, H, z, 0, S);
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

// ---------- робот-рука перед входом ----------
const ARM_Z = 7.4;          // где стоит рука (перед фасадом)
const REACH = 2.8;          // вылет руки до стопок
const BEAM_Y = 3.0;         // высота горизонтальной балки
const CARRY = 1.1;          // на сколько ниже руки висит ящик
const CRATE = 0.9;          // размер ящика

const armGroup = new THREE.Group();
armGroup.position.set(0, 0, ARM_Z);
warehouse.add(armGroup);

const armBase = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.9, 0.4, 14), M.concrete));
armBase.position.y = 0.2;
armGroup.add(armBase);

const turret = new THREE.Group();     // поворачивается вокруг вертикальной оси
armGroup.add(turret);

const column = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.5, BEAM_Y, 0.5), M.yellow));
column.position.y = 0.4 + BEAM_Y / 2;
turret.add(column);

const beam = shadowed(new THREE.Mesh(new THREE.BoxGeometry(REACH + 0.6, 0.4, 0.5), M.yellow));
beam.position.set(REACH / 2, BEAM_Y + 0.2, 0);
turret.add(beam);

const joint = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 10), M.darkSteel));
joint.position.set(0, BEAM_Y + 0.2, 0);
turret.add(joint);

// рука-захват на конце балки: ее высота меняется, когда она опускается к ящику
const hand = new THREE.Group();
hand.position.set(REACH, BEAM_Y + 0.2, 0);
turret.add(hand);
const rod = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.9, 0.16), M.darkSteel));
rod.position.y = -0.45;
hand.add(rod);
const palm = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.18, 0.7), M.darkSteel));
palm.position.y = -0.9;
hand.add(palm);
const clawL = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 0.5), M.orange));
clawL.position.set(-0.5, -1.15, 0);
hand.add(clawL);
const clawR = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 0.5), M.orange));
clawR.position.set(0.5, -1.15, 0);
hand.add(clawR);

// ящики и две стопки: слева (L) и справа (R)
const crateColors = [0xb04a2c, 0x2f5f8a, 0x4a7a3a, 0xc29a30];
function makeCrate(i) {
  const g = new THREE.Group();
  const body = shadowed(new THREE.Mesh(
    new THREE.BoxGeometry(CRATE, CRATE, CRATE),
    new THREE.MeshStandardMaterial({ color: crateColors[i % crateColors.length], metalness: 0.3, roughness: 0.7 })
  ));
  g.add(body);
  const band = new THREE.Mesh(new THREE.BoxGeometry(CRATE + 0.04, 0.12, CRATE + 0.04), M.darkSteel);
  g.add(band);
  return g;
}

const spots = {
  L: { x: -REACH, angle: Math.PI, stack: [] },
  R: { x: REACH, angle: 0, stack: [] }
};
let ci = 0;
function putCrate(side) {
  const s = spots[side];
  const c = makeCrate(ci++);
  c.position.set(s.x, CRATE * s.stack.length + CRATE / 2, ARM_Z);
  warehouse.add(c);
  s.stack.push(c);
}
putCrate('L'); putCrate('L'); putCrate('R');

// ---------- цикл: повернуться, опустить, взять, поднять, перенести, поставить ----------
function ease(k) { return k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; }

const STAGES = [
  { name: 'toSrc', dur: 1.3 },
  { name: 'lowerSrc', dur: 1.0 },
  { name: 'grab', dur: 0.4 },
  { name: 'lift', dur: 1.0 },
  { name: 'toDst', dur: 1.5 },
  { name: 'lowerDst', dur: 1.0 },
  { name: 'release', dur: 0.4 },
  { name: 'raise', dur: 1.0 }
];

let stage = 0, stageT = 0, lastT = 0;
let src = 'L', dst = 'R';
let carried = null;
let ang = 0, angFrom = 0;
let drop = 0, dropFrom = 0, dropTo = 0;
let claw = 1;

// на сколько нужно опустить руку, чтобы ящик с центром на высоте centerY оказался в захвате
function dropFor(centerY) { return Math.max(0, BEAM_Y + 0.2 - CARRY - centerY); }

function chooseSides() {
  // берём из той стопки, где ящиков больше, и складываем в другую
  if (spots.L.stack.length >= spots.R.stack.length) { src = 'L'; dst = 'R'; }
  else { src = 'R'; dst = 'L'; }
}

updaters.push(t => {
  const dt = Math.min(0.05, t - lastT || 0.016);
  lastT = t;
  stageT += dt;

  const st = STAGES[stage];
  const k = Math.min(1, stageT / st.dur);
  const e = ease(k);

  switch (st.name) {
    case 'toSrc':
      ang = angFrom + (spots[src].angle - angFrom) * e;
      break;
    case 'lowerSrc': {
      const centerY = CRATE * (spots[src].stack.length - 1) + CRATE / 2;
      drop = dropFor(centerY) * e;
      break;
    }
    case 'grab':
      claw = 1 - k;
      if (k >= 1 && !carried) {
        carried = spots[src].stack.pop();
        warehouse.remove(carried);
        hand.add(carried);
        carried.position.set(0, -CARRY - 0.2 + 0.2, 0);
        carried.rotation.set(0, 0, 0);
      }
      break;
    case 'lift': {
      const centerY = CRATE * spots[src].stack.length + CRATE / 2;
      drop = dropFor(centerY) * (1 - e);
      break;
    }
    case 'toDst':
      ang = spots[src].angle + (spots[dst].angle - spots[src].angle) * e;
      break;
    case 'lowerDst': {
      const centerY = CRATE * spots[dst].stack.length + CRATE / 2;
      drop = dropFor(centerY) * e;
      break;
    }
    case 'release':
      claw = k;
      if (k >= 1 && carried) {
        const s = spots[dst];
        hand.remove(carried);
        carried.position.set(s.x, CRATE * s.stack.length + CRATE / 2, ARM_Z);
        carried.rotation.set(0, 0, 0);
        warehouse.add(carried);
        s.stack.push(carried);
        carried = null;
      }
      break;
    case 'raise': {
      const centerY = CRATE * (spots[dst].stack.length - 1) + CRATE / 2;
      drop = dropFor(centerY) * (1 - e);
      break;
    }
  }

  if (stageT >= st.dur) {
    stageT = 0;
    stage++;
    if (stage >= STAGES.length) {
      stage = 0;
      angFrom = ang;
      chooseSides();
    }
  }

  turret.rotation.y = ang;
  hand.position.y = BEAM_Y + 0.2 - drop;
  const gap = 0.32 + claw * 0.2;
  clawL.position.x = -gap - 0.12;
  clawR.position.x = gap + 0.12;
});
