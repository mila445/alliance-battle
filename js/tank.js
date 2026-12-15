// Топливный резервуар: горизонтальная цистерна на ножках.
// Стеклянный корпус, внутри топливо с ровной поверхностью, сверху люк со штурвалом,
// снизу трубы с вентилями и гибкий рукав.
import { THREE, scene, shadowed } from './core.js';

const olive = new THREE.MeshStandardMaterial({ color: 0x6f7a4c, roughness: 0.8, metalness: 0.2 });
const oliveD = new THREE.MeshStandardMaterial({ color: 0x57623c, roughness: 0.85, metalness: 0.2 });
const dark = new THREE.MeshStandardMaterial({ color: 0x474c52, roughness: 0.6, metalness: 0.55 });
const darkD = new THREE.MeshStandardMaterial({ color: 0x343940, roughness: 0.65, metalness: 0.5 });
const steelG = new THREE.MeshStandardMaterial({ color: 0x8b9298, roughness: 0.45, metalness: 0.6 });
const warn = new THREE.MeshStandardMaterial({ color: 0xe6b724, roughness: 0.6, metalness: 0.2 });
const glassMat = new THREE.MeshStandardMaterial({
  color: 0xe4f0f4, transparent: true, opacity: 0.2, roughness: 0.06, metalness: 0.1, side: THREE.DoubleSide
});
const fuelMat = new THREE.MeshStandardMaterial({ color: 0xd9a52c, roughness: 0.28, metalness: 0.18 });

export const tank = new THREE.Group();
tank.position.set(0, 0, 22);
scene.add(tank);

const B = (w, h, d, x, y, z, m, p = tank) => {
  const o = shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m));
  o.position.set(x, y, z); p.add(o); return o;
};
const TX = (r, len, x, y, z, m, seg = 24, open = false) => {
  const o = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg, 1, open), m));
  o.rotation.z = Math.PI / 2;
  o.position.set(x, y, z); tank.add(o); return o;
};

const R = 1.3, LEN = 4.4, CY = 2.15;

// ---------- топливо: сегмент с ровной поверхностью ----------
{
  const r = R - 0.1;
  const level = 0.5 * r;
  const phi = Math.asin(level / r);
  const shape = new THREE.Shape();
  shape.moveTo(-r * Math.cos(phi), level);
  shape.absarc(0, 0, r, Math.PI - phi, 2 * Math.PI + phi, false);
  shape.lineTo(-r * Math.cos(phi), level);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: LEN - 0.25, bevelEnabled: false });
  geo.rotateY(Math.PI / 2);
  geo.translate(-(LEN - 0.25) / 2, 0, 0);
  const fuel = shadowed(new THREE.Mesh(geo, fuelMat));
  fuel.position.set(0, CY, 0);
  tank.add(fuel);
}

// ---------- стеклянный корпус ----------
TX(R, LEN, 0, CY, 0, glassMat, 28, true);

// ---------- бандажи и стяжки ----------
for (const bx of [-1.45, 1.45]) {
  TX(R + 0.05, 0.3, bx, CY, 0, olive, 24);
  TX(R + 0.09, 0.07, bx - 0.18, CY, 0, darkD, 24);
  TX(R + 0.09, 0.07, bx + 0.18, CY, 0, darkD, 24);
}
TX(R + 0.04, 0.18, 0, CY, 0, oliveD, 24);
for (let i = 0; i < 4; i++) {
  const a = Math.PI / 4 + i * Math.PI / 2;
  const s = B(LEN + 0.08, 0.1, 0.24, 0, CY + Math.sin(a) * (R + 0.03), Math.cos(a) * (R + 0.03), dark);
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
hazard(-1.45, 1.0);
hazard(-1.45, -1.0);
hazard(1.45, 0.5);
hazard(1.45, -1.4);

// ---------- торцы с иллюминаторами ----------
for (const sx of [-1, 1]) {
  const ex = sx * (LEN / 2 + 0.02);
  TX(R + 0.14, 0.26, ex, CY, 0, dark, 26);
  TX(R + 0.18, 0.09, ex + sx * 0.12, CY, 0, darkD, 26);
  const win = new THREE.Mesh(new THREE.CircleGeometry(R - 0.05, 26), glassMat);
  win.position.set(ex + sx * 0.18, CY, 0);
  win.rotation.y = sx * Math.PI / 2;
  tank.add(win);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    const rv = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 6), steelG));
    rv.rotation.z = Math.PI / 2;
    rv.position.set(ex + sx * 0.18, CY + Math.sin(a) * (R + 0.07), Math.cos(a) * (R + 0.07));
    tank.add(rv);
  }
}

// ---------- верхний кожух, люк и штурвал ----------
B(2.4, 0.5, 1.45, 0, CY + R + 0.1, 0, olive);
B(2.46, 0.09, 1.51, 0, CY + R + 0.37, 0, oliveD);
for (const sx of [-1, 1]) B(0.14, 0.48, 1.45, sx * 1.15, CY + R + 0.1, 0, oliveD);
for (const sx of [-1, 1]) {
  const hz = new THREE.Group();
  hz.position.set(sx * 0.88, CY + R + 0.1, 0.74);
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

for (const [px, pz] of [[1.7, -0.5], [1.95, -0.15]]) {
  const p = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.55, 10), dark));
  p.position.set(px, CY + R + 0.08, pz);
  tank.add(p);
  const cap = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.11, 10), darkD));
  cap.position.set(px, CY + R + 0.4, pz);
  tank.add(cap);
}

// ---------- ножки ----------
for (const lx of [-1.75, 0.1, 1.8]) {
  for (const lz of [-0.55, 0.55]) {
    const leg = B(0.26, CY - R + 0.2, 0.26, lx, (CY - R) / 2 + 0.1, lz, dark);
    leg.rotation.x = lz > 0 ? -0.12 : 0.12;
  }
  B(0.5, 0.14, 1.5, lx, 0.07, 0, darkD);
  B(0.3, 0.16, 1.3, lx, CY - R + 0.06, 0, dark);
}

// ---------- трубы снизу с вентилями ----------
function pipe(px, pz, len) {
  const p = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, len, 10), dark));
  p.position.set(px, CY - R - len / 2 + 0.1, pz);
  tank.add(p);
  const fl = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.11, 10), darkD));
  fl.position.set(px, CY - R + 0.06, pz);
  tank.add(fl);
}
function valve(px, py, pz) {
  const v = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.038, 6, 14), steelG));
  v.position.set(px, py, pz);
  v.rotation.y = Math.PI / 2;
  tank.add(v);
  const st = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.2, 8), steelG));
  st.rotation.z = Math.PI / 2;
  st.position.set(px - 0.09, py, pz);
  tank.add(st);
  const bd = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.24, 10), darkD));
  bd.position.set(px, py, pz);
  tank.add(bd);
}

pipe(-1.15, 1.0, 0.95);
valve(-1.15, CY - R - 0.52, 1.0);
pipe(-0.3, 1.05, 1.25);
pipe(0.7, 1.0, 0.8);
valve(0.7, CY - R - 0.45, 1.0);
pipe(1.55, 1.0, 1.1);
const header = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 3.1, 10), dark));
header.rotation.z = Math.PI / 2;
header.position.set(0.2, 0.32, 1.0);
tank.add(header);
for (const hx of [-1.15, 1.55]) {
  const fl = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.13, 10), darkD));
  fl.rotation.z = Math.PI / 2;
  fl.position.set(hx, 0.32, 1.0);
  tank.add(fl);
}
for (let i = 0; i < 7; i++) {
  const seg = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 10), darkD));
  seg.rotation.z = Math.PI / 2;
  seg.position.set(-1.95 - i * 0.16, 0.32 - i * i * 0.011, 1.0);
  tank.add(seg);
}
