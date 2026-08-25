import { ItemState, TariffRates } from './types';

export const PVZ_INFO = {
  name: 'PVZ.FLOW',
  brandTitle: 'priv. ent. Puzanova',
  legalName: 'ИП Пузанова Татьяна Юрьевна',
  inn: '502915830914',
  ogrnip: '319508100088921',
  address: 'г. Москва, ул. Люблинская, д. 39/2',
  phone: '+7 (926) 555-39-02',
  email: 'fulfillment@pvz-flow.ru',
  bank: 'АО «ТИНЬКОФФ БАНК»',
  bik: '044525974',
  account: '40802810900001234567',
  corrAccount: '30101810145250000974',
};

export const DEFAULT_TARIFF_RATES: TariffRates = {
  id: 'tariff-default',
  directFlow: {
    intake: [1, 2, 3, 2],
    branding: [3, 5, 10, 10],
    packaging: [8, 16, 21, 25],
    shipping: [1, 2, 3, 3],
  },
  returnFlow: {
    intake: [1, 2, 3, 2],
    inspection: [5, 8, 13, 15],
    repair: [15, 15, 18, 20],
    packaging: [9, 11, 13, 15],
  },
  storage: {
    freeDays: 5,
    dailyRatePerCell: 15,
    cellVolumeLiters: 40,
    rackMonthlyRental: 6500,
  },
  billingMarkupCoefficient: 2.5,
  updatedAt: '2026-08-25T00:00:00.000Z',
};

export const STATE_NAMES: Record<ItemState, string> = {
  REGISTERED: 'Зарегистрирован',
  BRANDING: 'Брендируется',
  PACKAGING: 'Упаковывается',
  READY: 'Готов к отгрузке',
  SHIPPED: 'Отгружен (WB)',
  RETURN_INTAKE: 'Принят возврат',
  RETURN_A: 'Возврат, кат. А (Годен)',
  RETURN_B: 'Возврат, кат. Б (Ремонт)',
  RETURN_C: 'Возврат, кат. В (Селлеру)',
};

export const STATE_DESCRIPTIONS: Record<ItemState, string> = {
  REGISTERED: 'Товар принят и зарегистрирован. Присвоен уникальный инвентарный код.',
  BRANDING: 'Нанесение фирменных этикеток, лейблов и вложений селлера.',
  PACKAGING: 'Упаковка по техкарте (пупырка, скотч, короб, сейф-пакет).',
  READY: 'Товар упакован и размещён на полке. Отсчёт бесплатных 5 дней хранения.',
  SHIPPED: 'Товар передан в логистику Wildberries (Scan #2 ШК WB).',
  RETURN_INTAKE: 'Возврат от покупателя WB поступил на ПВЗ. Ожидает проверки.',
  RETURN_A: 'Годен к повторной продаже. Маршрут: упаковка → READY.',
  RETURN_B: 'Требует восстановления за счёт запаса селлера → упаковка → READY.',
  RETURN_C: 'Неустранимый брак / подмена. Выход из учёта (возврат селлеру).',
};

export const STATE_COLORS: Record<ItemState, { bg: string; text: string; border: string; badge: string }> = {
  REGISTERED: {
    bg: 'bg-slate-50',
    text: 'text-slate-800',
    border: 'border-slate-300',
    badge: 'bg-slate-100 text-slate-700 border border-slate-200',
  },
  BRANDING: {
    bg: 'bg-amber-50/70',
    text: 'text-amber-900',
    border: 'border-amber-200',
    badge: 'bg-amber-50 text-amber-800 border border-amber-200',
  },
  PACKAGING: {
    bg: 'bg-indigo-50/70',
    text: 'text-indigo-900',
    border: 'border-indigo-200',
    badge: 'bg-indigo-50 text-indigo-700 border border-indigo-200',
  },
  READY: {
    bg: 'bg-emerald-50/70',
    text: 'text-emerald-900',
    border: 'border-emerald-200',
    badge: 'bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold',
  },
  SHIPPED: {
    bg: 'bg-slate-100',
    text: 'text-slate-600',
    border: 'border-slate-200',
    badge: 'bg-slate-100 text-slate-600 border border-slate-200',
  },
  RETURN_INTAKE: {
    bg: 'bg-rose-50/70',
    text: 'text-rose-900',
    border: 'border-rose-200',
    badge: 'bg-rose-50 text-rose-800 border border-rose-200',
  },
  RETURN_A: {
    bg: 'bg-teal-50/70',
    text: 'text-teal-900',
    border: 'border-teal-200',
    badge: 'bg-teal-50 text-teal-800 border border-teal-200',
  },
  RETURN_B: {
    bg: 'bg-orange-50/70',
    text: 'text-orange-900',
    border: 'border-orange-200',
    badge: 'bg-orange-50 text-orange-800 border border-orange-200',
  },
  RETURN_C: {
    bg: 'bg-red-50/80',
    text: 'text-red-900',
    border: 'border-red-300',
    badge: 'bg-red-50 text-red-800 border border-red-200 font-bold',
  },
};

/**
 * Returns weight category index:
 * 0 = до 1 кг
 * 1 = 1–5 кг
 * 2 = 5–10 кг
 * 3 = свыше 10 кг
 */
export function getWeightTier(weightKg: number): 0 | 1 | 2 | 3 {
  if (weightKg <= 1.0) return 0;
  if (weightKg <= 5.0) return 1;
  if (weightKg <= 10.0) return 2;
  return 3;
}

export const WEIGHT_TIER_NAMES = [
  'до 1 кг',
  '1–5 кг',
  '5–10 кг',
  'свыше 10 кг',
];

/**
 * Valid state transitions matrix
 */
export function canTransition(from: ItemState, to: ItemState, brandingRequired: boolean): boolean {
  if (from === 'REGISTERED') {
    if (to === 'BRANDING') return brandingRequired;
    if (to === 'PACKAGING') return !brandingRequired;
    return false;
  }
  if (from === 'BRANDING') return to === 'PACKAGING';
  if (from === 'PACKAGING') return to === 'READY';
  if (from === 'READY') return to === 'SHIPPED' || to === 'RETURN_INTAKE';
  if (from === 'SHIPPED') return to === 'RETURN_INTAKE';
  if (from === 'RETURN_INTAKE') return to === 'RETURN_A' || to === 'RETURN_B' || to === 'RETURN_C';
  if (from === 'RETURN_A') return to === 'PACKAGING';
  if (from === 'RETURN_B') return to === 'PACKAGING';
  if (from === 'RETURN_C') return false; // terminal
  return false;
}
