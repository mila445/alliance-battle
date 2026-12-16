// Настройки игры: ресурсы, здания, подразделения.
//
// ВАЖНО: сервера у игры пока нет. Всё состояние живёт здесь и пропадает при перезагрузке.
// Когда появится бот и база данных, менять надо только load() и save() внизу файла.

export const RES = {
  metal: { name: 'Металл', color: '#9aa3ad' },
  fuel: { name: 'Топливо', color: '#d9a52c' },
  food: { name: 'Паёк', color: '#7d9a45' }
};

// ---------- здания ----------
// cost(level) — сколько стоит подъём С этого уровня на следующий.
export const BUILDINGS = {
  barracks: {
    name: 'ВОЕНКОМАТ',
    about: 'Здесь набирают бойцов для армии альянса. Чем выше уровень, тем больше подразделений открыто для найма.',
    maxLevel: 10,
    next: lv => ({
      text: `Уровень ${lv + 1}: откроется новое подразделение, скорость найма выше на 10%.`
    }),
    cost: lv => ({
      metal: 200 * lv,
      fuel: 120 * lv,
      food: 80 * lv
    })
  }
};

// ---------- подразделения ----------
// unlock — на каком уровне военкомата открывается. Меняется одним числом.
// gather — сбор ресурсов, пока null: покажется, когда появятся добывающие подразделения.
export const UNITS = [
  {
    id: 'rifle', name: 'Стрелок', unlock: 1, icon: 'soldier',
    damage: 12, speed: 6, gather: null,
    cost: { metal: 40, food: 25 }
  },
  {
    id: 'mg', name: 'Пулемётчик', unlock: 1, icon: 'mg',
    damage: 26, speed: 4, gather: null,
    cost: { metal: 90, food: 40 }
  },
  {
    id: 'sniper', name: 'Снайпер', unlock: 2, icon: 'sniper',
    damage: 48, speed: 5, gather: null,
    cost: { metal: 140, food: 60 }
  },
  {
    id: 'rpg', name: 'Гранатомётчик', unlock: 3, icon: 'rpg',
    damage: 85, speed: 4, gather: null,
    cost: { metal: 220, fuel: 60, food: 70 }
  },
  {
    id: 'scout', name: 'Разведчик', unlock: 4, icon: 'scout',
    damage: 18, speed: 11, gather: null,
    cost: { metal: 160, fuel: 90, food: 50 }
  },
  {
    id: 'crew', name: 'Экипаж танка', unlock: 5, icon: 'crew',
    damage: 160, speed: 3, gather: null,
    cost: { metal: 480, fuel: 260, food: 120 }
  }
];

// ---------- состояние игрока ----------
// ЗАГЛУШКА. Числа взяты с потолка, чтобы было видно, как работает окно.
export const STATE = {
  levels: { barracks: 2 },
  resources: { metal: 350, fuel: 180, food: 300 },
  army: {}
};

export function canPay(cost) {
  for (const k in cost) if ((STATE.resources[k] || 0) < cost[k]) return false;
  return true;
}

export function missing(cost) {
  const out = {};
  for (const k in cost) {
    const need = cost[k] - (STATE.resources[k] || 0);
    if (need > 0) out[k] = need;
  }
  return out;
}

export function pay(cost) {
  if (!canPay(cost)) return false;
  for (const k in cost) STATE.resources[k] -= cost[k];
  save();
  return true;
}

export function hire(unitId) {
  const u = UNITS.find(x => x.id === unitId);
  if (!u || !pay(u.cost)) return false;
  STATE.army[unitId] = (STATE.army[unitId] || 0) + 1;
  save();
  return true;
}

export function upgrade(buildingId) {
  const b = BUILDINGS[buildingId];
  const lv = STATE.levels[buildingId] || 1;
  if (!b || lv >= b.maxLevel) return false;
  if (!pay(b.cost(lv))) return false;
  STATE.levels[buildingId] = lv + 1;
  save();
  return true;
}

// ---------- сохранение ----------
// Сейчас ничего не сохраняет: сервера нет, а localStorage внутри Телеграма
// ненадёжен. Когда появится бот — вся правка будет только в этих двух функциях.
export function save() {
  // TODO: отправка на сервер
}
export function load() {
  // TODO: загрузка с сервера
}
