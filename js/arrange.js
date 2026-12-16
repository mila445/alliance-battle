// Раскладка зданий по клеткам. Подключается в main.js последним, когда все здания уже созданы.
// Каждое здание берётся с его старого места, вписывается в свои клетки 5 на 5 и разворачивается входом к штабу.
// Клетки задаются номерами колонки и ряда: центр клетки = (номер + 0.5) * 5. Штаб занимает 4 клетки в центре.
// Между зданиями остаются пустые клетки: это дорожки.
//
// РАЗМЕР СЧИТАЕТСЯ САМ: раскладка меряет здание целиком (габарит по x и z со всеми деталями)
// и масштабирует так, чтобы оно ЦЕЛИКОМ помещалось в свои клетки с запасом FIT. Ничего не выпирает.
// То, что двигается за габарит (выезд танка, лопасти ветряка, поворот стволов), добавляется через grow.
// Склад собран из догружаемых моделей: сначала ставится по примерному размеру, а когда модели
// загрузятся (warehouseReady) — перемеряется и вписывается заново.
//
// ПОДСТАВКА: под каждым строением одинаковая бетонная плита РОВНО на его клетки
// (как у топливного резервуара: светлый верх, тёмный кант, жёлтые столбики по углам).
// У штаба — на все его 4 клетки. Здания подняты на высоту подставки (PAD_H).
//
// СВОЯ ПЛИТА ЗДАНИЯ (strip): у многих зданий есть собственная плита с кантом — поверх общей подставки
// это выглядит как вторая подставка. strip = высота верха такой плиты: раскладка убирает у здания всё
// неподвижное, что лежит ЦЕЛИКОМ ниже этой высоты (плиту и кант), и опускает здание на подставку.
// Трогаются только детали, лежащие прямо в группе здания и непрозрачные: движущиеся части
// (солдаты, танк, дым) сидят во вложенных группах и не задеваются.
// Все подставки склеены в четыре детали на всю базу.
import { THREE, scene, CELL, shadowed } from './core.js';
import { hq } from './hq.js';
import { warehouseReady } from './warehouse.js';

const FIT = 0.9;   // доля клеток, которую занимает здание по габариту
const PAD_H = 0.2; // высота бетонной подставки

const cc = n => (n + 0.5) * CELL;
const snap = a => Math.round(a / (Math.PI / 2)) * (Math.PI / 2);

// ---------- бетонные подставки ----------
const pads = { top: [], rim: [], post: [], cap: [] };
function cellPad(cx, cz, w, d) {
  const add = (list, g, x, y, z) => { g.translate(x, y, z); list.push(g); };
  add(pads.top, new THREE.BoxGeometry(w, PAD_H, d), cx, PAD_H / 2, cz);
  add(pads.rim, new THREE.BoxGeometry(w + 0.16, 0.08, d + 0.16), cx, 0.04, cz);
  const ex = w / 2 - 0.3, ez = d / 2 - 0.3;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    add(pads.post, new THREE.CylinderGeometry(0.08, 0.1, 0.45, 8), cx + sx * ex, PAD_H + 0.225, cz + sz * ez);
    add(pads.cap, new THREE.CylinderGeometry(0.09, 0.09, 0.06, 8), cx + sx * ex, PAD_H + 0.48, cz + sz * ez);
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

// ---------- убрать собственную плиту здания (всё неподвижное целиком ниже yMax) ----------
const stripCache = new Map();   // одна геометрия может быть общей у нескольких зданий (ветряки)
function stripBelow(g, yMax) {
  const v = new THREE.Vector3();
  for (const m of [...g.children]) {
    if (!m.isMesh || !m.geometry || (m.material && m.material.transparent)) continue;
    const key = m.geometry.uuid + '|' + yMax + '|' + m.position.y;
    if (stripCache.has(key)) { applyStripped(m, stripCache.get(key)); continue; }
    m.updateMatrix();
    const src = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry;
    const pos = src.attributes.position;
    const keep = [];
    for (let t = 0; t < pos.count; t += 3) {
      let low = true;
      for (let i = 0; i < 3 && low; i++) {
        v.fromBufferAttribute(pos, t + i).applyMatrix4(m.matrix);
        if (v.y > yMax + 1e-4) low = false;
      }
      if (!low) keep.push(t);
    }
    let out = m.geometry;
    if (keep.length * 3 !== pos.count) {
      out = new THREE.BufferGeometry();
      for (const name of Object.keys(src.attributes)) {
        const a = src.attributes[name], n = a.itemSize;
        const arr = new Float32Array(keep.length * 3 * n);
        keep.forEach((t, j) => arr.set(a.array.subarray(t * n, (t + 3) * n), j * 3 * n));
        out.setAttribute(name, new THREE.BufferAttribute(arr, n));
      }
    }
    stripCache.set(key, out);
    applyStripped(m, out);
  }
}
function applyStripped(m, geo) {
  m.geometry = geo;
  if (!geo.attributes.position || geo.attributes.position.count === 0) m.visible = false;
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

// габарит здания в его собственных координатах: [x0, x1, z0, z1]
function footprint(g, o) {
  if (o.fixed) { const h = o.fp / 2; return [-h, h, -h, h]; }
  g.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(g);
  let r;
  if (b.isEmpty()) { const h = (o.fp || CELL) / 2; r = [-h, h, -h, h]; }
  else r = [b.min.x, b.max.x, b.min.z, b.max.z];
  if (o.grow) {
    r = [Math.min(r[0], o.grow[0]), Math.max(r[1], o.grow[1]), Math.min(r[2], o.grow[2]), Math.max(r[3], o.grow[3])];
  }
  return r;
}

// вписать здание g в клетки cells через держатель holder
function fitInto(g, holder, cells, o) {
  if (g.parent) g.parent.remove(g);
  g.position.set(0, 0, 0);
  g.rotation.set(0, 0, 0);
  if (o.strip && !g.userData.stripped) { stripBelow(g, o.strip); g.userData.stripped = true; }
  const [x0, x1, z0, z1] = footprint(g, o);

  const cols = cells.map(c => c[0]), rows = cells.map(c => c[1]);
  const c0 = Math.min(...cols), c1 = Math.max(...cols);
  const r0 = Math.min(...rows), r1 = Math.max(...rows);
  const cx = (cc(c0) + cc(c1)) / 2, cz = (cc(r0) + cc(r1)) / 2;
  const W = (c1 - c0 + 1) * CELL, D = (r1 - r0 + 1) * CELL;

  const th = o.rot !== undefined ? o.rot : snap(Math.atan2(-cx, -cz));
  const quarter = ((Math.round(th / (Math.PI / 2)) % 2) + 2) % 2;   // 1 — здание повёрнуто боком
  const ex = quarter ? z1 - z0 : x1 - x0;
  const ez = quarter ? x1 - x0 : z1 - z0;
  const k = Math.min((W * FIT) / ex, (D * FIT) / ez);

  // центр габарита после поворота
  const lx = (x0 + x1) / 2, lz = (z0 + z1) / 2;
  const s = Math.sin(th), co = Math.cos(th);
  const wx = lx * co + lz * s, wz = -lx * s + lz * co;

  g.rotation.set(0, th, 0);
  holder.add(g);
  holder.scale.setScalar(k);
  const sink = o.sink !== undefined ? o.sink : (o.strip || 0);
  holder.position.set(cx - wx * k, PAD_H - sink * k, cz - wz * k);
  return { cx, cz, W, D };
}

// (x, z) — старое место здания; cells — список клеток [[колонка, ряд], ...];
// o.rot — угол поворота (по умолчанию лицом к штабу), o.grow — добавка к габариту,
// o.strip — высота своей плиты здания (убрать и опустить), o.sink — опустить без удаления,
// o.fixed + o.fp — примерный размер для зданий из догружаемых моделей.
function arrange(x, z, cells, o = {}) {
  const g = find(x, z);
  if (!g) { console.warn('arrange: здание не найдено', x, z); return null; }
  const holder = new THREE.Group();
  scene.add(holder);
  const { cx, cz, W, D } = fitInto(g, holder, cells, o);
  cellPad(cx, cz, W, D);
  return { g, holder, cells, o };
}

// ---------- штаб: большой, на своих 4 клетках, тоже ничего не выпирает ----------
// (сам hq.position.y занят подпрыгиванием при нажатии, поэтому двигаем через держатель)
{
  scene.remove(hq);
  hq.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(hq);
  const size = CELL * 2;
  const ext = Math.max(b.max.x - b.min.x, b.max.z - b.min.z);
  const k = Math.min(1, (size * 0.94) / ext);
  const holder = new THREE.Group();
  holder.scale.setScalar(k);
  holder.position.set(-((b.min.x + b.max.x) / 2) * k, PAD_H, -((b.min.z + b.max.z) / 2) * k);
  holder.add(hq);
  scene.add(holder);
  cellPad(0, 0, size, size);
}

// ---------- крупные здания ----------
arrange(4, -33,    [[-1, -3]]);                                            // штаб клана
arrange(22, -22,   [[1, -3]], { strip: 0.4 });                             // исследовательский центр
arrange(-22, -20,  [[-3, -2]], { strip: 0.36 });                           // госпиталь
arrange(-22, -4,   [[-3, 0]], { strip: 0.3, grow: [0, 0, -5.6, 13.1] });   // танковый завод (+ выезд танка)
const wh = arrange(0, -8, [[-3, 2]], { fixed: true, fp: 10 });             // склад: модели догружаются позже
arrange(24, -4,    [[2, -2]], { strip: 0.5 });                             // разведка
arrange(30, 30,    [[2, 0]], { strip: 0.3 });                              // казарма с беговой площадкой
arrange(24, 12,    [[2, 2]], { rot: -Math.PI / 2, strip: 0.3 });           // ангар авиации
arrange(-30, 30,   [[-3, 4]], { strip: 0.3 });                             // военкомат
arrange(36, -36,   [[0, -4]]);                                             // военный бункер (своей плиты нет)

// склад: когда все модели загрузились — перемеряем и вписываем по настоящему размеру
if (wh) warehouseReady.then(() => fitInto(wh.g, wh.holder, wh.cells, {}));

// ---------- ресурсы ----------
arrange(-14, 20,   [[-1, 2]]);                                             // топливная качалка
arrange(14, 21,    [[1, 2]]);                                              // топливная качалка
arrange(-21, -2,   [[-1, 4]]);                                             // топливная качалка
arrange(0, 22,     [[1, 4]], { sink: 0.22 });                              // топливный резервуар (своя площадка убрана в tank.js)
arrange(20, 4,     [[4, 0]], { strip: 0.14 });                             // полевая кухня
arrange(20, -8,    [[4, -2]], { strip: 0.14 });                            // полевая кухня
arrange(-21, 10,   [[4, 2]], { strip: 0.14 });                             // полевая кухня

// ---------- энергия: лопасти крутятся по кругу радиусом ~4.8 ----------
const WIND = { strip: 0.25, grow: [-4.85, 4.85, -3.9, 3.9] };
arrange(-22, 22,   [[-5, 2]], WIND);                                       // ветрогенератор
arrange(24, 18,    [[-5, 0]], WIND);                                       // ветрогенератор
arrange(-24, -14,  [[-5, -2]], WIND);                                      // ветрогенератор

// ---------- оборона: орудия по углам (башня поворачивается — стволы описывают круг ~3) ----------
const GUN = { rot: 0, grow: [-3.1, 3.1, -3.1, 3.1] };
arrange(-12, 10,   [[-4, 3]], GUN);
arrange(12, 10,    [[3, 3]], GUN);
arrange(-12, -10,  [[-4, -4]], GUN);
arrange(12, -10,   [[3, -4]], GUN);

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
