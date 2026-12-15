// Топливный резервуар: горизонтальная цистерна на седлах, на бетонной площадке.
// Торцы — оливковые купола с иллюминатором, в середине стекло и виден уровень топлива.
//
// ВАЖНО: в торцы нельзя ставить закрытый цилиндр — его донышко видно сквозь стекло
// чёрным блином. Все ободья делаются открытыми (последний аргумент TX = true).
import { THREE, scene, shadowed } from './core.js';

const olive = new THREE.MeshStandardMaterial({ color: 0x6f7a4c, roughness: 0.8, metalness: 0.2 });
const oliveD = new THREE.MeshStandardMaterial({ color: 0x57623c, roughness: 0.85, metalness: 0.2 });
const dark = new THREE.MeshStandardMaterial({ color: 0x4e545b, roughness: 0.6, metalness: 0.55 });
const darkD = new THREE.MeshStandardMaterial({ color: 0x3a4047, roughness: 0.65, metalness: 0.5 });
const steelG = new THREE.MeshStandardMaterial({ color: 0x8b9298, roughness: 0.45, metalness: 0.6 });
const warn = new THREE.MeshStandardMaterial({ color: 0xe6b724, roughness: 0.6, metalness: 0.2 });
const conc = new THREE.MeshStandardMaterial({ color: 0x9a948a, roughness: 0.95, metalness: 0.05 });
const concD = new THREE.MeshStandardMaterial({ color: 0x807b72, roughness: 0.95, metalness: 0.05 });
const glassMat = new THREE.MeshStandardMaterial({
  color: 0xe4f0f4, transparent: true, opacity: 0.18, roughness: 0.06, metalness: 0.1, side: THREE.DoubleSide
});
const sight = new THREE.MeshStandardMaterial({
  color: 0xa8d8d0, transparent: true, opacity: 0.6, roughness: 0.12, metalness: 0.3, side: THREE.DoubleSide
});
const fuelMat = new THREE.MeshStandardMaterial({ color: 0xcf9a22, roughness: 0.26, metalness: 0.2 });

export const tank = new THREE.Group();
tank.position.set(0, 0, 22);
scene.add(tank);

const B = (w, h, d, x, y, z, m, p = tank) => {
  const o = shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m));
  o.position.set(x, y, z); p.add(o); return o;
};
// цилиндр вдоль оси X
const TX = (r, len, x, y, z, m, seg = 24, open = false) => {
  const o = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg, 1, open), m));
  o.rotation.z = Math.PI / 2;
  o.position.set(x, y, z); tank.add(o); return o;
};

const R = 1.3, LEN = 4.0, CY = 2.2;
const BX = 1.3;            // где стоят бандажи
const PAD_Y = 0.22;        // верх бетонной площадки
const BOT = CY - R;        // низ бочки

// ---------- бетонная площадка ----------
B(4.9, PAD_Y, 3.6, 0, PAD_Y / 2, 0.3, conc);
B(5.06, 0.09, 3.76, 0, 0.045, 0.3, concD);
for (const cx of [-2.2, 2.2]) {
  for (const cz of [-1.2, 1.8]) {
    const st = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.5, 8), warn));
    st.position.set(cx, PAD_Y + 0.25, cz);
    tank.add(st);
    const cap = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.07, 8), darkD));
    cap.position.set(cx, PAD_Y + 0.52, cz);
    tank.add(cap);
  }
}

// ---------- топливо: сегмент с ровной поверхностью ----------
{
  const r = R - 0.1;
  const level = 0.45 * r;
  const phi = Math.asin(level / r);
  const shape = new THREE.Shape();
  shape.moveTo(-r * Math.cos(phi), level);
  shape.absarc(0, 0, r, Math.PI - phi, 2 * Math.PI + phi, false);
  shape.lineTo(-r * Math.cos(phi), level);
  const depth = LEN - 0.3;
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geo.rotateY(Math.PI / 2);
  geo.translate(-depth / 2, 0, 0);
  const fuel = shadowed(new THREE.Mesh(geo, fuelMat));
  fuel.position.set(0, CY, 0);
  tank.add(fuel);
}

// ---------- стеклянный корпус ----------
TX(R, LEN, 0, CY, 0, glassMat, 28, true);

// ---------- бандажи и стяжки ----------
for (const bx of [-BX, BX]) {
  TX(R + 0.05, 0.3, bx, CY, 0, olive, 24, true);
  TX(R + 0.09, 0.07, bx - 0.18, CY, 0, darkD, 24, true);
  TX(R + 0.09, 0.07, bx + 0.18, CY, 0, darkD, 24, true);
}
TX(R + 0.04, 0.18, 0, CY, 0, oliveD, 24, true);
for (let i = 0; i < 4; i++) {
  const a = Math.PI / 4 + i * Math.PI / 2;
  const s = B(LEN - 0.1, 0.1, 0.24, 0, CY + Math.sin(a) * (R + 0.03), Math.cos(a) * (R + 0.03), dark);
  s.rotation.x = -a;
}

// ---------- жёлто-чёрные полосы ----------
function hazard(bx, ang, w = 0.34, n = 4) {
  const g = new THREE.Group();
  g.position.set(bx, CY + Math.sin(ang) * (R + 0.1), Math.cos(ang) * (R + 0.1));
  g.rotation.x = -ang;
  B(w, 0.07, 0.92, 0, 0, 0, darkD, g);
  for (let i = 0; i < n; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w - 0.03, 0.05, 0.14), warn);
    bar.position.set(0, 0.05, -0.33 + i * 0.22);
    bar.rotation.x = 0.55;
    g.add(bar);
  }
  tank.add(g);
}
hazard(-BX, 1.0);
hazard(-BX, -1.0);
hazard(BX, 0.5);
hazard(BX, -1.4);

// ---------- торцы: купола с иллюминатором ----------
const DOME_K = 0.42;
const DOME_X = LEN / 2 - 0.02;
const DOME_TIP = DOME_X + (R + 0.02) * DOME_K;
for (const sx of [-1, 1]) {
  // обод на стыке (открытый, без донышка)
  TX(R + 0.1, 0.24, sx * (LEN / 2 - 0.1), CY, 0, dark, 26, true);

  const domeGeo = new THREE.SphereGeometry(R + 0.02, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  const dm = shadowed(new THREE.Mesh(domeGeo, olive));
  dm.scale.set(1, DOME_K, 1);
  dm.rotation.z = -sx * Math.PI / 2;
  dm.position.set(sx * DOME_X, CY, 0);
  tank.add(dm);

  // заклёпки по ободу
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    const rv = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 6), steelG));
    rv.rotation.z = Math.PI / 2;
    rv.position.set(sx * (LEN / 2 - 0.1), CY + Math.sin(a) * (R + 0.13), Math.cos(a) * (R + 0.13));
    tank.add(rv);
  }

  // иллюминатор на куполе
  TX(0.42, 0.3, sx * (DOME_TIP - 0.06), CY, 0, steelG, 18, true);
  TX(0.46, 0.08, sx * (DOME_TIP + 0.05), CY, 0, darkD, 18, true);
  const win = new THREE.Mesh(new THREE.CircleGeometry(0.38, 20), sight);
  win.rotation.y = sx * Math.PI / 2;
  win.position.set(sx * (DOME_TIP + 0.1), CY, 0);
  tank.add(win);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    const rv = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.08, 6), steelG));
    rv.rotation.z = Math.PI / 2;
    rv.position.set(sx * (DOME_TIP + 0.07), CY + Math.sin(a) * 0.47, Math.cos(a) * 0.47);
    tank.add(rv);
  }
}

// ---------- верхний кожух, люк и штурвал ----------
B(2.2, 0.5, 1.4, 0, CY + R + 0.1, 0, olive);
B(2.26, 0.09, 1.46, 0, CY + R + 0.37, 0, oliveD);
for (const sx of [-1, 1]) B(0.14, 0.48, 1.4, sx * 1.05, CY + R + 0.1, 0, oliveD);
for (const sx of [-1, 1]) {
  const hz = new THREE.Group();
  hz.position.set(sx * 0.8, CY + R + 0.1, 0.72);
  B(0.5, 0.3, 0.04, 0, 0, 0, darkD, hz);
  for (let i = 0; i < 3; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.26, 0.03), warn);
    bar.position.set(-0.16 + i * 0.16, 0, 0.02);
    bar.rotation.z = 0.5;
    hz.add(bar);
  }
  tank.add(hz);
}
const hatch = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.66, 0.24, 20), darkD));
hatch.position.set(0, CY + R + 0.5, 0);
tank.add(hatch);
const hatchTop = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.12, 20), dark));
hatchTop.position.set(0, CY + R + 0.66, 0);
tank.add(hatchTop);
for (let i = 0; i < 10; i++) {
  const a = i * Math.PI / 5;
  const rv = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.1, 6), steelG));
  rv.position.set(Math.cos(a) * 0.54, CY + R + 0.64, Math.sin(a) * 0.54);
  tank.add(rv);
}
const wheel = new THREE.Group();
wheel.position.set(0, CY + R + 0.78, 0);
tank.add(wheel);
const rim = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.055, 8, 20), steelG));
rim.rotation.x = Math.PI / 2;
wheel.add(rim);
for (let i = 0; i < 4; i++) {
  const sp = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.065, 0.085), steelG));
  sp.rotation.y = i * Math.PI / 4;
  wheel.add(sp);
}
wheel.add(shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.14, 10), darkD)));

// дыхательные патрубки
for (const [px, pz] of [[1.55, -0.5], [1.75, -0.12]]) {
  const p = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.55, 10), dark));
  p.position.set(px, CY + R + 0.08, pz);
  tank.add(p);
  const cap = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.11, 10), darkD));
  cap.position.set(px, CY + R + 0.4, pz);
  tank.add(cap);
}

// ---------- седла ----------
for (const lx of [-1.45, 0, 1.45]) {
  // стойки светлые, чтобы их было видно на фоне тёмной бочки
  for (const lz of [-0.6, 0.6]) {
    const h = BOT - PAD_Y + 0.12;
    const leg = B(0.2, h, 0.2, lx, PAD_Y + h / 2, lz, steelG);
    leg.rotation.x = lz > 0 ? -0.1 : 0.1;
  }
  // поперечина и седло под бочкой
  B(0.24, 0.14, 1.45, lx, PAD_Y + 0.4, 0, darkD);
  const sd = shadowed(new THREE.Mesh(
    new THREE.CylinderGeometry(R + 0.06, R + 0.06, 0.3, 20, 1, true, Math.PI * 0.72, Math.PI * 0.56), oliveD));
  sd.rotation.z = Math.PI / 2;
  sd.position.set(lx, CY, 0);
  tank.add(sd);
  B(0.5, 0.1, 1.7, lx, PAD_Y + 0.05, 0, concD);
}

// ---------- трубы и вентили спереди ----------
const HZ = 1.05, HY = 0.62;
for (const px of [-1.0, 0, 1.0]) {
  const h = BOT - HY + 0.1;
  const p = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, h, 10), dark));
  p.position.set(px, HY + h / 2, HZ);
  tank.add(p);
  const fl = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.11, 10), darkD));
  fl.position.set(px, BOT + 0.04, HZ);
  tank.add(fl);
}
const header = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.9, 12), dark));
header.rotation.z = Math.PI / 2;
header.position.set(0.15, HY, HZ);
tank.add(header);
function valve(px) {
  const v = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.038, 6, 14), steelG));
  v.position.set(px, HY + 0.3, HZ);
  v.rotation.x = Math.PI / 2;
  tank.add(v);
  const st = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.22, 8), steelG));
  st.position.set(px, HY + 0.2, HZ);
  tank.add(st);
  const bd = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.26, 10), darkD));
  bd.rotation.z = Math.PI / 2;
  bd.position.set(px, HY, HZ);
  tank.add(bd);
}
valve(-0.55);
valve(0.85);

// ---------- насосный блок и свёрнутый рукав ----------
B(0.86, 0.62, 0.7, 1.72, PAD_Y + 0.31, 1.62, olive);
B(0.92, 0.09, 0.76, 1.72, PAD_Y + 0.66, 1.62, oliveD);
const motor = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.5, 12), dark));
motor.rotation.z = Math.PI / 2;
motor.position.set(1.72, PAD_Y + 0.78, 1.62);
tank.add(motor);
const link = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.62, 10), dark));
link.rotation.x = Math.PI / 2;
link.position.set(1.6, HY, 1.35);
tank.add(link);

// рукав свёрнут кольцами на площадке, а не валяется по песку
for (let i = 0; i < 2; i++) {
  const coil = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.38 + i * 0.14, 0.075, 6, 22), darkD));
  coil.rotation.x = Math.PI / 2;
  coil.position.set(-1.5, PAD_Y + 0.09 + i * 0.03, 1.5);
  tank.add(coil);
}
const nozzle = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.42, 8), steelG));
nozzle.rotation.set(Math.PI / 2, 0, 0.5);
nozzle.position.set(-1.0, PAD_Y + 0.1, 1.62);
tank.add(nozzle);
