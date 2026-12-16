// Раскладка зданий по клеткам. Подключается в main.js последним, когда все здания уже созданы.
// Каждое здание берётся с его старого места, вписывается в свою клетку 5 на 5 и разворачивается входом к штабу.
// Клетки задаются номерами колонки и ряда: центр клетки = (номер + 0.5) * 5. Штаб занимает 4 клетки в центре.
// Между зданиями остаются пустые клетки: это дорожки.
//
// ПОДСТАВКА: под каждым строением лежит одинаковая бетонная плита РОВНО на всю клетку
// (как у топливного резервуара: светлый верх, тёмный кант, жёлтые столбики по углам).
// У штаба — на все его 4 клетки. Здания подняты на высоту подставки (PAD_H).
// Все подставки склеены в четыре детали на всю базу.
import { THREE, scene, CELL, shadowed } from './core.js';
import { hq } from './hq.js';

const FIT = 0.9;   // доля клетки, которую занимает основное здание
const PAD_H = 0.2; // высота бетонной подставки

const cc = n => (n + 0.5) * CELL;
const snap = a => Math.round(a / (Math.PI / 2)) * (Math.PI / 2);

// ---------- бетонные подставки на всю клетку ----------
const pads = { top: [], rim: [], post: [], cap: [] };
function cellPad(cx, cz, size) {
  const add = (list, g, x, y, z) => { g.translate(x, y, z); list.push(g); };
  add(pads.top, new THREE.BoxGeometry(size, PAD_H, size), cx, PAD_H / 2, cz);
  add(pads.rim, new THREE.BoxGeometry(size + 0.16, 0.08, size + 0.16), cx, 0.04, cz);
  const e = size / 2 - 0.3;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    add(pads.post, new THREE.CylinderGeometry(0.08, 0.1, 0.45, 8), cx + sx * e, PAD_H + 0.225, cz + sz * e);
    add(pads.cap, new THREE.CylinderGeometry(0.09, 0.09, 0.06, 8), cx + sx * e, PAD_H + 0.48, cz + sz * e);
  }
}
function merge(list) {
  const parts = list.map(g => (g.index ? g.toNonIndexed() : g));
  let n = 0;
  for (const g of parts) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  let o = 0;
  for (const g of parts) {
    pos.set(g.attributes.position.array, o * 3);
    nor.set(g.attributes.normal.array, o * 3);
    o += g.attributes.position.count;
  }
  for (const g of list) g.dispose();
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return out;
}

// ищем группу, которая раньше стояла в точке (x, z)
function find(x, z) {
  return scene.children.find(o =>
    o.isGroup &&
    Math.abs(o.position.x - x) < 1e-6 &&
    Math.abs(o.position.z - z) < 1e-6 &&
    Math.abs(o.position.y) < 1e-6
  );
}

// (x, z)  старое место; (col, row) новая клетка; fp размер основной части здания;
// c смещение центра основной части в координатах здания; rot угол поворота (по умолчанию лицом к штабу).
function arrange(x, z, col, row, fp, c = [0, 0], rot) {
  const g = find(x, z);
  if (!g) { console.warn('arrange: здание не найдено', x, z); return; }
  const cx = cc(col), cz = cc(row);
  scene.remove(g);
  const th = rot !== undefined ? rot : snap(Math.atan2(-cx, -cz));
  g.position.set(0, 0, 0);
  g.rotation.set(0, th, 0);
  const holder = new THREE.Group();
  holder.add(g);
  const k = (CELL * FIT) / fp;
  holder.scale.setScalar(k);
  const s = Math.sin(th), co = Math.cos(th);
  const rx = c[0] * co + c[1] * s;
  const rz = -c[0] * s + c[1] * co;
  holder.position.set(cx - rx * k, PAD_H, cz - rz * k);
  scene.add(holder);
  cellPad(cx, cz, CELL);
}

// ---------- штаб: стоит в центре на 4 клетках, поднимаем его на подставку ----------
// (сам hq.position.y занят подпрыгиванием при нажатии, поэтому поднимаем через держатель)
{
  scene.remove(hq);
  const holder = new THREE.Group();
  holder.position.y = PAD_H;
  holder.add(hq);
  scene.add(holder);
  cellPad(0, 0, CELL * 2);
}

// ---------- крупные здания ----------
arrange(4, -33,    -1, -3, 17);                              // штаб клана
arrange(22, -22,    1, -3, 14.8);                            // исследовательский центр
arrange(-22, -20,  -3, -2, 12);                              // госпиталь
arrange(-22, -4,   -3,  0, 15);                              // танковый завод
arrange(0, -8,     -3,  2, 10);                              // склад (из моделей конструктора, 3 на 3 плитки)
arrange(24, -4,     2, -2, 11);                              // разведка
arrange(30, 30,     2,  0, 14.4);                            // казарма (беговая площадка лежит между ней и штабом)
arrange(24, 12,     2,  2, 17, [0, 0], -Math.PI / 2);        // ангар авиации
arrange(-30, 30,   -3,  4, 12.4);                            // военкомат (свободная клетка, соседние тоже пустые)

// ---------- ресурсы ----------
arrange(-14, 20,   -1,  2, 6.5);                             // топливная качалка
arrange(14, 21,     1,  2, 6.5);                             // топливная качалка
arrange(-21, -2,   -1,  4, 6.5);                             // топливная качалка
arrange(0, 22,      1,  4, 5);                               // топливный резервуар
arrange(20, 4,      4,  0, 7.8);                             // полевая кухня
arrange(20, -8,     4, -2, 7.8);                             // полевая кухня
arrange(-21, 10,    4,  2, 7.8);                             // полевая кухня

// ---------- энергия ----------
arrange(-22, 22,   -5,  2, 7);                               // ветрогенератор
arrange(24, 18,    -5,  0, 7);                               // ветрогенератор
arrange(-24, -14,  -5, -2, 7);                               // ветрогенератор

// ---------- оборона: орудия по углам ----------
arrange(-12, 10,   -4,  3, 4.5, [0.75, 0], 0);
arrange(12, 10,     3,  3, 4.5, [0.75, 0], 0);
arrange(-12, -10,  -4, -4, 4.5, [0.75, 0], 0);
arrange(12, -10,    3, -4, 4.5, [0.75, 0], 0);

// ---------- все подставки — четырьмя деталями на всю базу ----------
{
  const conc = new THREE.MeshStandardMaterial({ color: 0x9a948a, roughness: 0.95, metalness: 0.05 });
  const concD = new THREE.MeshStandardMaterial({ color: 0x807b72, roughness: 0.95, metalness: 0.05 });
  const warn = new THREE.MeshStandardMaterial({ color: 0xe6b724, roughness: 0.6, metalness: 0.2 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x3a4047, roughness: 0.65, metalness: 0.5 });
  const top = new THREE.Mesh(merge(pads.top), conc);
  top.receiveShadow = true;
  const rim = new THREE.Mesh(merge(pads.rim), concD);
  rim.receiveShadow = true;
  scene.add(top, rim);
  scene.add(shadowed(new THREE.Mesh(merge(pads.post), warn)));
  scene.add(shadowed(new THREE.Mesh(merge(pads.cap), dark)));
}
