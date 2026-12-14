// Склад: большой ангар с широким проёмом, контейнеры во дворе и робот-рука на рельсах,
// которая берёт контейнер и переносит его с места на место или в проём.
import { THREE, scene, M, shadowed, updaters } from './core.js';

const WX = 0, WZ = -8;   // положение склада на площадке (перед бараками)

const mArm = new THREE.MeshStandardMaterial({ color: 0xe0b83a, metalness: 0.5, roughness: 0.5 });
const mRail = new THREE.MeshStandardMaterial({ color: 0x2c3036, metalness: 0.8, roughness: 0.4 });
const mHangar = new THREE.MeshStandardMaterial({ color: 0x6a7260, metalness: 0.5, roughness: 0.7 });

const yard = new THREE.Group();
yard.position.set(WX, 0, WZ);
scene.add(yard);

// ---------- ангар ----------
const hangarBody = shadowed(new THREE.Mesh(new THREE.BoxGeometry(14, 5.6, 8), mHangar));
hangarBody.position.set(0, 2.8, -6);
yard.add(hangarBody);

// волнистая крыша-арка
const hangarRoof = shadowed(new THREE.Mesh(
  new THREE.CylinderGeometry(4.2, 4.2, 14.4, 20, 1, false, 0, Math.PI),
  M.darkSteel
));
hangarRoof.rotation.z = Math.PI / 2;
hangarRoof.rotation.y = Math.PI / 2;
hangarRoof.position.set(0, 5.6, -6);
yard.add(hangarRoof);

// вертикальные рёбра на стене
for (let x = -6; x <= 6; x += 2) {
  const rib = new THREE.Mesh(new THREE.BoxGeometry(0.12, 5.4, 0.1), M.darkSteel);
  rib.position.set(x, 2.8, -1.96);
  yard.add(rib);
}

// большой проём («дырка») в передней стене — тёмное отверстие с рамкой
const openingFrame = shadowed(new THREE.Mesh(new THREE.BoxGeometry(6.2, 4.4, 0.4), M.yellow));
openingFrame.position.set(0, 2.2, -1.9);
yard.add(openingFrame);
const opening = new THREE.Mesh(
  new THREE.BoxGeometry(5.4, 3.8, 0.5),
  new THREE.MeshBasicMaterial({ color: 0x07080a })
);
opening.position.set(0, 1.9, -1.85);
yard.add(opening);

// свет внутри ангара — тёплое свечение из проёма
const glow = new THREE.PointLight(0xffb060, 1.1, 10);
glow.position.set(0, 2.2, -3);
yard.add(glow);

// моргающая жёлтая маячок-лампа над проёмом
const beacon = new THREE.Mesh(
  new THREE.SphereGeometry(0.25, 8, 8),
  new THREE.MeshBasicMaterial({ color: 0xffa020 })
);
beacon.position.set(0, 5.0, -1.7);
yard.add(beacon);

// ---------- контейнеры ----------
const containerColors = [0xb04a2c, 0x2f5f8a, 0x4a7a3a, 0xc29a30, 0x7a3a5a, 0x5a5f66];
function makeContainer(colorHex) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: colorHex, metalness: 0.4, roughness: 0.65 });
  const box = shadowed(new THREE.Mesh(new THREE.BoxGeometry(3.0, 1.4, 1.4), mat));
  g.add(box);
  // гофра на стенках
  for (let i = -1.2; i <= 1.2; i += 0.4) {
    for (const z of [0.71, -0.71]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.3, 0.04), M.darkSteel);
      rib.position.set(i, 0, z);
      g.add(rib);
    }
  }
  return g;
}

// места для контейнеров: сетка слотов во дворе перед ангаром
// слот = { x, z, level }  (level 0 — на земле, level 1 — на первом ярусе)
const SLOT_X = [-5.5, -2.0, 1.5, 5.0];
const SLOT_Z = [3.2, 6.0];
const slots = [];
for (const z of SLOT_Z) {
  for (const x of SLOT_X) slots.push({ x, z, stack: [] });
}

// начальная расстановка: первые слоты занятые, один-два пустые
let ci = 0;
for (let i = 0; i < slots.length; i++) {
  if (i === 2 || i === 6) continue;   // пустые места, куда рука будет ставить
  const c = makeContainer(containerColors[ci++ % containerColors.length]);
  c.position.set(slots[i].x, 0.7, slots[i].z);
  yard.add(c);
  slots[i].stack.push(c);
  if (i % 3 === 0) {              // над некоторыми — второй ярус
    const c2 = makeContainer(containerColors[ci++ % containerColors.length]);
    c2.position.set(slots[i].x, 2.1, slots[i].z);
    yard.add(c2);
    slots[i].stack.push(c2);
  }
}

// ---------- рельсы и робот-рука ----------
// две рельсы вдоль двора (по оси X) по бокам
for (const z of [1.2, 8.0]) {
  const rail = shadowed(new THREE.Mesh(new THREE.BoxGeometry(15, 0.15, 0.3), mRail));
  rail.position.set(0, 0.08, z);
  yard.add(rail);
  for (let x = -7; x <= 7; x += 1.2) {
    const sleeper = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.9), M.wood);
    sleeper.position.set(x, 0.04, z);
    yard.add(sleeper);
  }
}

// станина-портал: две ножки на рельсах и поперечная балка поверх
const gantry = new THREE.Group();
yard.add(gantry);

for (const z of [1.2, 8.0]) {
  const leg = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.6, 6.0, 0.6), mArm));
  leg.position.set(0, 3.0, z);
  gantry.add(leg);
  const foot = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.3, 0.9), M.darkSteel));
  foot.position.set(0, 0.2, z);
  gantry.add(foot);
}
const crossBeam = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 7.6), mArm));
crossBeam.position.set(0, 6.0, 4.6);
gantry.add(crossBeam);

// тележка на поперечной балке (едет по Z)
const trolley = new THREE.Group();
trolley.position.set(0, 6.0, 4.6);
gantry.add(trolley);
trolley.add(shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.6, 1.4), M.darkSteel)));

// выдвижная рука: плечо + локтевой шарнир + предплечье + захват
const shoulder = new THREE.Group();
shoulder.position.set(0, -0.3, 0);
trolley.add(shoulder);
const upper = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.6, 0.4), mArm));
upper.position.y = -1.3;
shoulder.add(upper);

const elbow = new THREE.Group();
elbow.position.set(0, -2.6, 0);
shoulder.add(elbow);
elbow.add(shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 10), M.darkSteel)));
const fore = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.8, 0.34), mArm));
fore.position.y = -0.9;
elbow.add(fore);

const wrist = new THREE.Group();
wrist.position.set(0, -1.8, 0);
elbow.add(wrist);
wrist.add(shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.25, 0.9), M.darkSteel)));
// две «клешни» манипулятора
const clawL = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.9, 0.5), M.orange));
clawL.position.set(-0.55, -0.45, 0);
wrist.add(clawL);
const clawR = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.9, 0.5), M.orange));
clawR.position.set(0.55, -0.45, 0);
wrist.add(clawR);

// кабина оператора рядом с рельсом
const cab = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), M.darkSteel));
cab.position.set(-2.4, 0.7, 4.6);
yard.add(cab);
const cabWindow = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.6, 0.1), M.glass);
cabWindow.position.set(-2.4, 0.95, 5.32);
yard.add(cabWindow);

// ---------- цикл работы: взять -> поднять -> перенести -> поставить ----------
// рука последовательно переносит контейнеры из одного слота в другой, порой заносит в проём
const STATE = { IDLE: 0, MOVE_TO_PICK: 1, LOWER: 2, GRAB: 3, LIFT: 4, MOVE_TO_DROP: 5, LOWER_DROP: 6, RELEASE: 7, RAISE: 8 };
let state = STATE.IDLE;
let stateT = 0;
let carried = null;
let pickSlot = null, dropSlot = null, dropIsHangar = false;
let lastTime = 0;

const HOME = { x: 0, z: 4.6 };
let cur = { x: HOME.x, z: HOME.z };
let target = { x: HOME.x, z: HOME.z };

function ease(k) { return k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; }

function choosePair() {
  const occupied = slots.filter(s => s.stack.length > 0);
  const free = slots.filter(s => s.stack.length < 2);
  pickSlot = occupied[Math.floor(Math.random() * occupied.length)];
  const options = free.filter(s => s !== pickSlot);
  dropIsHangar = Math.random() < 0.3;
  dropSlot = options[Math.floor(Math.random() * options.length)];
}

function startMove(x, z) { target = { x, z }; }

let armReach = 0;       // высота опускания руки (0 = поднята, 1 = опущена)
let clawOpen = 1;     // 1 = открыты, 0 = сжаты

updaters.push(t => {
  const dt = Math.min(0.05, t - lastTime || 0.016);
  lastTime = t;
  stateT += dt;

  // плавное движение тележки к цели
  const speed = 3.4;
  const dx = target.x - cur.x, dz = target.z - cur.z;
  const dist = Math.hypot(dx, dz);
  if (dist > 0.02) {
    const step = Math.min(dist, speed * dt);
    cur.x += (dx / dist) * step;
    cur.z += (dz / dist) * step;
  }
  gantry.position.x = cur.x;
  trolley.position.z = cur.z;

  switch (state) {
    case STATE.IDLE:
      if (stateT > 1.2) {
        choosePair();
        startMove(pickSlot.x, pickSlot.z);
        state = STATE.MOVE_TO_PICK; stateT = 0;
      }
      break;

    case STATE.MOVE_TO_PICK:
      if (dist < 0.06) { state = STATE.LOWER; stateT = 0; }
      break;

    case STATE.LOWER: {
      const top = pickSlot.stack.length;
      const depth = top === 2 ? 0.55 : 1.0;
      armReach = ease(Math.min(1, stateT / 1.3)) * depth;
      if (stateT > 1.3) { state = STATE.GRAB; stateT = 0; }
      break;
    }

    case STATE.GRAB:
      clawOpen = 1 - Math.min(1, stateT / 0.5);
      if (stateT > 0.6) {
        carried = pickSlot.stack.pop();
        wrist.add(carried);
        carried.position.set(0, -1.1, 0);
        carried.rotation.set(0, Math.PI / 2, 0);
        state = STATE.LIFT; stateT = 0;
      }
      break;

    case STATE.LIFT: {
      const from = pickSlot.stack.length === 1 ? 0.55 : 1.0;
      armReach = (1 - ease(Math.min(1, stateT / 1.2))) * from;
      if (stateT > 1.2) {
        if (dropIsHangar) startMove(0, -0.6);
        else startMove(dropSlot.x, dropSlot.z);
        state = STATE.MOVE_TO_DROP; stateT = 0;
      }
      break;
    }

    case STATE.MOVE_TO_DROP:
      if (dist < 0.06) { state = STATE.LOWER_DROP; stateT = 0; }
      break;

    case STATE.LOWER_DROP: {
      const depth = dropIsHangar ? 0.7 : (dropSlot.stack.length === 1 ? 0.55 : 1.0);
      armReach = ease(Math.min(1, stateT / 1.3)) * depth;
      if (stateT > 1.3) { state = STATE.RELEASE; stateT = 0; }
      break;
    }

    case STATE.RELEASE:
      clawOpen = Math.min(1, stateT / 0.5);
      if (stateT > 0.6) {
        const c = carried;
        wrist.remove(c);
        carried = null;
        if (dropIsHangar) {
          // контейнер «уезжает» в ангар: просто убираем и возвращаем в любой свободный слот позже
          const back = slots.filter(s => s.stack.length < 1);
          const s = (back.length ? back : [pickSlot])[Math.floor(Math.random() * (back.length || 1))];
          c.position.set(s.x, 0.7, s.z);
          c.rotation.set(0, 0, 0);
          yard.add(c);
          s.stack.push(c);
        } else {
          const level = dropSlot.stack.length;
          c.position.set(dropSlot.x, 0.7 + level * 1.4, dropSlot.z);
          c.rotation.set(0, 0, 0);
          yard.add(c);
          dropSlot.stack.push(c);
        }
        state = STATE.RAISE; stateT = 0;
      }
      break;

    case STATE.RAISE: {
      armReach = (1 - ease(Math.min(1, stateT / 1.0))) * (dropIsHangar ? 0.7 : 1.0);
      if (stateT > 1.0) {
        armReach = 0;
        startMove(HOME.x, HOME.z);
        state = STATE.IDLE; stateT = 0;
      }
      break;
    }
  }

  // поза руки: плечо и локоть сгибаются по мере опускания
  const pose = armReach;
  shoulder.position.y = -0.3 - pose * 1.0;
  elbow.rotation.x = Math.sin(t * 1.4) * 0.03 + (1 - pose) * 0.15;

  // клешни расходятся и сходятся
  const gap = 0.35 + clawOpen * 0.35;
  clawL.position.x = -gap - 0.2;
  clawR.position.x = gap + 0.2;

  // мигание маячка над проёмом
  beacon.visible = Math.sin(t * 4) > -0.1;
  glow.intensity = 1.0 + Math.sin(t * 6) * 0.15;
});
