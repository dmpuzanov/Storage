export type UserRole = 'admin' | 'operator' | 'seller';

export interface User {
  id: string;
  role: UserRole;
  username: string;
  displayName: string;
  sellerId?: string; // only if role === 'seller'
  active: boolean;
  shiftStartAt?: string; // ISO string
  shiftEarnedMotivation?: number;
}

export type ItemState =
  | 'REGISTERED'     // Зарегистрирован
  | 'BRANDING'       // Брендируется
  | 'PACKAGING'      // Упаковывается
  | 'READY'          // Готов к отгрузке
  | 'SHIPPED'        // Отгружен (финал прямого потока)
  | 'RETURN_INTAKE'  // Принят возврат
  | 'RETURN_A'       // Возврат, кат. А (Годен)
  | 'RETURN_B'       // Возврат, кат. Б (Требует восстановления)
  | 'RETURN_C';      // Возврат, кат. В (Неустранимый брак / Селлеру)

export type ReturnCategory = 'A' | 'B' | 'C';

export interface Dimensions {
  length: number; // см
  width: number;  // см
  height: number; // см
  weight: number; // кг
  volumeLiters: number; // авто-расчёт: (l * w * h) / 1000
  volumeM3: number;     // volumeLiters / 1000
}

export interface ReferenceProduct {
  id: string;
  sellerId: string;
  sellerSku: string;      // Артикул продавца
  wbArticle?: string;     // Артикул WB
  title: string;          // Наименование по карточке WB
  barcodeEan?: string;    // EAN-13 производителя
  dimensions: Dimensions;
  brandingRequired: boolean;
  packagingType: string;  // по умолчанию: 'Пупырка + скотч' | 'Короб' | 'Сейф-пакет'
  defaultStorageCell?: string; // A-01-01
  createdAt: string;
  updatedAt: string;
}

export interface OperationLog {
  id: string;
  itemId: string;
  inventoryNumber: string;
  state: ItemState;
  stateName: string;
  timestamp: string; // ISO
  motivationCost: number; // Сумма мотивации за операцию (₽)
  operatorId: string;
  operatorName: string;
  details?: {
    cell?: string;
    orderNumber?: string;
    wbBarcode?: string;
    wbMpSticker?: string;
    returnReason?: string;
    returnNumber?: string;
    returnCategory?: ReturnCategory;
    repairNotes?: string;
    weightCategory?: string;
    weightKg?: number;
    stickerPrinted?: boolean;
    stickerSkipped?: boolean;
    rollbackNote?: string;
    [key: string]: any;
  };
}

export interface InventoryItem {
  id: string;
  inventoryNumber: string; // Формат: 00-YYYYMMDD-NNNNN
  currentState: ItemState;
  referenceProductId: string;
  sellerId: string;
  createdAt: string;
  updatedAt: string;

  // Хранение
  storageCell?: string;
  storageEnteredAt?: string;
  storageExitedAt?: string;

  // Брендирование
  brandingRequired: boolean;
  brandName?: string;
  brandingCompletedAt?: string;

  // Упаковка
  packagingType?: string;
  packagingCompletedAt?: string;

  // Сборка и отгрузка
  orderNumber?: string;
  wbBarcode?: string;
  wbMpSticker?: string;
  assembledAt?: string;
  shippedAt?: string;

  // Возврат
  returnEnteredAt?: string;
  returnReason?: string;
  returnNumber?: string;
  returnCategory?: ReturnCategory;
  returnRepairedAt?: string;
  returnedToSellerAt?: string;

  // Финансы
  motivationAccumulated: number; // Сумма всех выплат операторам за единицу

  // Журнал операций
  history: OperationLog[];
}

export interface Seller {
  id: string;
  name: string;
  inn: string;
  ogrnip?: string;
  contactPerson: string;
  phone: string;
  email: string;
  address?: string;
  bankDetails?: {
    account: string;
    bankName: string;
    bik: string;
    corrAccount: string;
  };
  rackRentalActive?: boolean; // Абонентская плата 6500 ₽/мес за стеллаж
  rentedRackCode?: string;    // 'C'
  accessToken: string;        // Токен для входа без логина/пароля
}

export interface TariffRates {
  id: string;
  // Весовые категории: [до 1 кг, 1–5 кг, 5–10 кг, свыше 10 кг]
  directFlow: {
    intake: [number, number, number, number];      // [1, 2, 3, 2]
    branding: [number, number, number, number];    // [3, 5, 10, 10]
    packaging: [number, number, number, number];   // [8, 16, 21, 25]
    shipping: [number, number, number, number];    // [1, 2, 3, 3]
  };
  returnFlow: {
    intake: [number, number, number, number];      // [1, 2, 3, 2]
    inspection: [number, number, number, number];  // [5, 8, 13, 15]
    repair: [number, number, number, number];      // [15, 15, 18, 20]
    packaging: [number, number, number, number];   // [9, 11, 13, 15]
  };
  storage: {
    freeDays: number;            // 5 дней
    dailyRatePerCell: number;    // 15 ₽/сут
    cellVolumeLiters: number;    // 40 L
    rackMonthlyRental: number;   // 6500 ₽/мес
  };
  billingMarkupCoefficient: number; // 2.5
  updatedAt: string;
}

export interface StorageCell {
  id: string;
  rackCode: string; // 'A', 'B', 'C', 'D'
  shelf: number;    // 1..6
  position: number; // 1..4
  code: string;     // 'A-01-01'
  maxVolumeLiters: number; // 40 L
  occupiedVolumeLiters: number;
  assignedSellerId?: string;
  assignedSku?: string;
  itemCount: number;
}

export interface InvoiceItem {
  id: string;
  description: string;
  type: 'operation' | 'storage' | 'rack_rental' | 'additional';
  quantity: number;
  unitRate: number;
  total: number;
  details?: string;
}

export interface Invoice {
  id: string;
  number: string; // 'INV-2026-08-001'
  sellerId: string;
  periodStart: string;
  periodEnd: string;
  status: 'draft' | 'issued' | 'paid';
  createdAt: string;
  issuedAt?: string;
  paidAt?: string;
  markupCoefficient: number;
  items: InvoiceItem[];
  totalOperationsMotivation: number;
  totalOperationsCost: number;
  totalStorageCost: number;
  rackRentalCost: number;
  additionalServicesCost: number;
  grandTotal: number;
  notes?: string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  userId: string;
  username: string;
  action: string;
  entity: string;
  entityId?: string;
  details: string;
}
