export const CITIES = [
  { code: 'chiang_mai',  name: 'Chiang Mai',   nameTh: 'เชียงใหม่', nameZh: '清迈' },
  { code: 'chiang_rai',  name: 'Chiang Rai',   nameTh: 'เชียงราย',  nameZh: '清莱' },
  { code: 'pai',         name: 'Pai',          nameTh: 'ปาย',       nameZh: '拜县' },
  { code: 'mae_hong_son',name: 'Mae Hong Son', nameTh: 'แม่ฮ่องสอน',nameZh: '夜丰颂' },
] as const;

export type CityCode = (typeof CITIES)[number]['code'];

export const VEHICLE_CATEGORIES = [
  { code: 'motorcycle', name: 'Motorcycle', nameTh: 'รถจักรยานยนต์', nameZh: '摩托车' },
  { code: 'car',        name: 'Car',        nameTh: 'รถยนต์',        nameZh: '汽车' },
] as const;

export const MOTORCYCLE_SUBCATEGORIES = ['scooter', 'adv', 'cruiser', 'sport'] as const;
export const CAR_SUBCATEGORIES = ['sedan', 'suv', 'pickup', 'van', 'hatchback'] as const;

export const CANCELLATION_POLICY = {
  freeBeforeHours: 24,
  partialRefundRate: 0.5,
  noShowRefundRate: 0,
} as const;

export const DEFAULT_COMMISSION = { motorcycle: 0.15, car: 0.12 } as const;

export const INVENTORY_LOCK_MINUTES = 15;

export const REFERRAL = { referrerReward: 200, refereeReward: 150 } as const;
