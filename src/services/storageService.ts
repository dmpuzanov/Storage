import {
  InventoryItem,
  ReferenceProduct,
  Seller,
  User,
  TariffRates,
  Invoice,
  AuditLog,
  StorageCell,
  ItemState,
  OperationLog,
  ReturnCategory,
} from '../types';
import {
  INITIAL_USERS,
  INITIAL_SELLERS,
  INITIAL_REFERENCE_PRODUCTS,
  INITIAL_INVENTORY_ITEMS,
  INITIAL_STORAGE_CELLS,
  INITIAL_INVOICES,
  INITIAL_AUDIT_LOGS,
} from '../mockData';
import { DEFAULT_TARIFF_RATES, getWeightTier, STATE_NAMES } from '../constants';

const STORAGE_KEYS = {
  ITEMS: 'pvz_items_v2',
  REF_PRODUCTS: 'pvz_ref_products_v2',
  SELLERS: 'pvz_sellers_v2',
  USERS: 'pvz_users_v2',
  TARIFFS: 'pvz_tariffs_v2',
  CELLS: 'pvz_cells_v2',
  INVOICES: 'pvz_invoices_v2',
  AUDIT_LOGS: 'pvz_audit_logs_v2',
  CURRENT_USER: 'pvz_current_user_v2',
};

function getLocal<T>(key: string, defaultVal: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return defaultVal;
    return JSON.parse(raw);
  } catch (e) {
    console.error('LocalStorage read error', e);
    return defaultVal;
  }
}

function setLocal<T>(key: string, val: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch (e) {
    console.error('LocalStorage write error', e);
  }
}

class StorageService {
  // Current logged in user
  async getCurrentUser(): Promise<User> {
    const user = getLocal<User>(STORAGE_KEYS.CURRENT_USER, INITIAL_USERS[0]);
    return user;
  }

  async setCurrentUser(user: User): Promise<void> {
    setLocal(STORAGE_KEYS.CURRENT_USER, user);
    await this.logAudit(user.id, user.username, 'LOGIN', 'UserSession', `Вход под учётной записью: ${user.displayName} (${user.role})`);
  }

  async getUsers(): Promise<User[]> {
    return getLocal<User[]>(STORAGE_KEYS.USERS, INITIAL_USERS);
  }

  async saveUser(user: User): Promise<void> {
    const users = await this.getUsers();
    const idx = users.findIndex(u => u.id === user.id);
    if (idx >= 0) {
      users[idx] = user;
    } else {
      users.push(user);
    }
    setLocal(STORAGE_KEYS.USERS, users);
  }

  async getSellers(): Promise<Seller[]> {
    return getLocal<Seller[]>(STORAGE_KEYS.SELLERS, INITIAL_SELLERS);
  }

  async saveSeller(seller: Seller): Promise<void> {
    const sellers = await this.getSellers();
    const idx = sellers.findIndex(s => s.id === seller.id);
    if (idx >= 0) {
      sellers[idx] = seller;
    } else {
      sellers.push(seller);
    }
    setLocal(STORAGE_KEYS.SELLERS, sellers);
    const currentUser = await this.getCurrentUser();
    await this.logAudit(currentUser.id, currentUser.username, 'SAVE_SELLER', 'Seller', `Сохранение селлера ${seller.name}`);
  }

  async deleteSeller(sellerId: string): Promise<void> {
    let sellers = await this.getSellers();
    sellers = sellers.filter(s => s.id !== sellerId);
    setLocal(STORAGE_KEYS.SELLERS, sellers);
  }

  async getReferenceProducts(): Promise<ReferenceProduct[]> {
    return getLocal<ReferenceProduct[]>(STORAGE_KEYS.REF_PRODUCTS, INITIAL_REFERENCE_PRODUCTS);
  }

  async getReferenceProductBySku(sku: string): Promise<ReferenceProduct | undefined> {
    const refs = await this.getReferenceProducts();
    const cleanSku = sku.trim().toLowerCase();
    return refs.find(r => r.sellerSku.trim().toLowerCase() === cleanSku);
  }

  async saveReferenceProduct(ref: ReferenceProduct): Promise<void> {
    const refs = await this.getReferenceProducts();
    const idx = refs.findIndex(r => r.id === ref.id);
    if (idx >= 0) {
      refs[idx] = ref;
    } else {
      refs.push(ref);
    }
    setLocal(STORAGE_KEYS.REF_PRODUCTS, refs);
    const currentUser = await this.getCurrentUser();
    await this.logAudit(currentUser.id, currentUser.username, 'SAVE_REF_PRODUCT', 'ReferenceProduct', `Референтная запись артикула: ${ref.sellerSku}`);
  }

  async getItems(): Promise<InventoryItem[]> {
    return getLocal<InventoryItem[]>(STORAGE_KEYS.ITEMS, INITIAL_INVENTORY_ITEMS);
  }

  async getItemById(id: string): Promise<InventoryItem | undefined> {
    const items = await this.getItems();
    return items.find(i => i.id === id);
  }

  async getItemByInventoryNumber(code: string): Promise<InventoryItem | undefined> {
    const items = await this.getItems();
    const clean = code.trim().toLowerCase();
    return items.find(i =>
      i.inventoryNumber.toLowerCase() === clean ||
      i.orderNumber?.toLowerCase() === clean ||
      i.wbBarcode?.toLowerCase() === clean ||
      i.wbMpSticker?.toLowerCase() === clean
    );
  }

  async getTariffs(): Promise<TariffRates> {
    return getLocal<TariffRates>(STORAGE_KEYS.TARIFFS, DEFAULT_TARIFF_RATES);
  }

  async saveTariffs(tariffs: TariffRates): Promise<void> {
    setLocal(STORAGE_KEYS.TARIFFS, tariffs);
    const currentUser = await this.getCurrentUser();
    await this.logAudit(currentUser.id, currentUser.username, 'UPDATE_TARIFFS', 'TariffRates', 'Обновление таблиц мотивации и тарифов');
  }

  async getStorageCells(): Promise<StorageCell[]> {
    return getLocal<StorageCell[]>(STORAGE_KEYS.CELLS, INITIAL_STORAGE_CELLS);
  }

  async saveStorageCells(cells: StorageCell[]): Promise<void> {
    setLocal(STORAGE_KEYS.CELLS, cells);
  }

  async getInvoices(): Promise<Invoice[]> {
    return getLocal<Invoice[]>(STORAGE_KEYS.INVOICES, INITIAL_INVOICES);
  }

  async saveInvoice(invoice: Invoice): Promise<void> {
    const invoices = await this.getInvoices();
    const idx = invoices.findIndex(inv => inv.id === invoice.id);
    if (idx >= 0) {
      invoices[idx] = invoice;
    } else {
      invoices.unshift(invoice);
    }
    setLocal(STORAGE_KEYS.INVOICES, invoices);
  }

  async getAuditLogs(): Promise<AuditLog[]> {
    return getLocal<AuditLog[]>(STORAGE_KEYS.AUDIT_LOGS, INITIAL_AUDIT_LOGS);
  }

  async logAudit(userId: string, username: string, action: string, entity: string, details: string, entityId?: string): Promise<void> {
    const logs = await this.getAuditLogs();
    const entry: AuditLog = {
      id: `audit-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      timestamp: new Date().toISOString(),
      userId,
      username,
      action,
      entity,
      entityId,
      details,
    };
    logs.unshift(entry);
    setLocal(STORAGE_KEYS.AUDIT_LOGS, logs.slice(0, 500));
  }

  // Calculate motivation payout for specific action and item
  async calculateMotivationForStep(
    actionType: 'intake' | 'branding' | 'packaging' | 'shipping' | 'return_intake' | 'inspection' | 'repair' | 'return_packaging',
    item: InventoryItem,
    refProduct?: ReferenceProduct
  ): Promise<number> {
    const tariffs = await this.getTariffs();
    let ref = refProduct;
    if (!ref) {
      const refs = await this.getReferenceProducts();
      ref = refs.find(r => r.id === item.referenceProductId);
    }
    const weight = ref?.dimensions.weight ?? 1.0;
    const tier = getWeightTier(weight);

    switch (actionType) {
      case 'intake':
        return tariffs.directFlow.intake[tier];
      case 'branding':
        return tariffs.directFlow.branding[tier];
      case 'packaging':
        return tariffs.directFlow.packaging[tier];
      case 'shipping':
        return tariffs.directFlow.shipping[tier];
      case 'return_intake':
        return tariffs.returnFlow.intake[tier];
      case 'inspection':
        return tariffs.returnFlow.inspection[tier];
      case 'repair':
        return tariffs.returnFlow.repair[tier];
      case 'return_packaging':
        return tariffs.returnFlow.packaging[tier];
      default:
        return 0;
    }
  }

  // Calculate Storage duration & fee
  async calculateStorageFee(item: InventoryItem): Promise<{
    storageDays: number;
    chargeableDays: number;
    dailyRate: number;
    cellsUsed: number;
    totalFee: number;
    isRentedRack: boolean;
    isOverdue: boolean;
    freeDaysRemaining: number;
  }> {
    const tariffs = await this.getTariffs();
    const sellers = await this.getSellers();
    const seller = sellers.find(s => s.id === item.sellerId);

    const ref = (await this.getReferenceProducts()).find(r => r.id === item.referenceProductId);
    const volumeLiters = ref?.dimensions.volumeLiters ?? 2.5;
    const cellsUsed = Math.max(1, Math.ceil(volumeLiters / tariffs.storage.cellVolumeLiters));

    // If seller rents the entire rack (e.g. Rack C), storage fee is waived
    const cellRack = item.storageCell?.split('-')[0];
    const isRentedRack = Boolean(seller?.rackRentalActive && seller.rentedRackCode && seller.rentedRackCode === cellRack);

    if (!item.storageEnteredAt) {
      return {
        storageDays: 0,
        chargeableDays: 0,
        dailyRate: tariffs.storage.dailyRatePerCell,
        cellsUsed,
        totalFee: 0,
        isRentedRack,
        isOverdue: false,
        freeDaysRemaining: tariffs.storage.freeDays,
      };
    }

    const start = new Date(item.storageEnteredAt).getTime();
    const end = item.storageExitedAt ? new Date(item.storageExitedAt).getTime() : Date.now();
    const diffMs = Math.max(0, end - start);
    const storageDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const chargeableDays = Math.max(0, storageDays - tariffs.storage.freeDays);
    const freeDaysRemaining = Math.max(0, tariffs.storage.freeDays - storageDays);
    const isOverdue = storageDays >= 30;

    const totalFee = isRentedRack ? 0 : chargeableDays * tariffs.storage.dailyRatePerCell * cellsUsed;

    return {
      storageDays,
      chargeableDays,
      dailyRate: tariffs.storage.dailyRatePerCell,
      cellsUsed,
      totalFee,
      isRentedRack,
      isOverdue,
      freeDaysRemaining,
    };
  }

  // Generate unique sequential inventory code: XX-YYYYMMDD-NNNNN
  async generateInventoryCode(flowType: '00' | '01' | '02' = '00'): Promise<string> {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = (now.getMonth() + 1).toString().padStart(2, '0');
    const dd = now.getDate().toString().padStart(2, '0');
    const dateStr = `${yyyy}${mm}${dd}`;

    const items = await this.getItems();
    // Count items created today
    const prefix = `00-${dateStr}`;
    const returnPrefix = `01-${dateStr}`;
    const todayItems = items.filter(i =>
      i.inventoryNumber.includes(dateStr)
    );

    const nextSeq = 10001 + todayItems.length;
    return `${flowType}-${dateStr}-${nextSeq}`;
  }

  // Create Batch Intake Items
  async createIntakeItems(
    refProduct: ReferenceProduct,
    quantity: number,
    storageCell?: string,
    operator?: User
  ): Promise<InventoryItem[]> {
    const currentUser = operator || (await this.getCurrentUser());
    const items = await this.getItems();
    const now = new Date().toISOString();
    const tariffs = await this.getTariffs();
    const tier = getWeightTier(refProduct.dimensions.weight);
    const intakeMotivation = tariffs.directFlow.intake[tier];

    const newItems: InventoryItem[] = [];
    const dateStr = now.slice(0, 10).replace(/-/g, '');
    const todayCount = items.filter(i => i.inventoryNumber.includes(dateStr)).length;

    for (let i = 0; i < quantity; i++) {
      const seq = 10001 + todayCount + i;
      const invNum = `00-${dateStr}-${seq}`;
      const itemId = `item-${Date.now()}-${i}-${Math.random().toString(36).substr(2, 4)}`;

      const log: OperationLog = {
        id: `log-${Date.now()}-${i}`,
        itemId,
        inventoryNumber: invNum,
        state: 'REGISTERED',
        stateName: STATE_NAMES['REGISTERED'],
        timestamp: now,
        motivationCost: intakeMotivation,
        operatorId: currentUser.id,
        operatorName: currentUser.displayName,
        details: {
          stickerPrinted: true,
          cell: storageCell,
          weightKg: refProduct.dimensions.weight,
          weightCategory: `${tier === 0 ? 'до 1 кг' : tier === 1 ? '1–5 кг' : tier === 2 ? '5–10 кг' : 'свыше 10 кг'}`,
        },
      };

      const item: InventoryItem = {
        id: itemId,
        inventoryNumber: invNum,
        currentState: 'REGISTERED',
        referenceProductId: refProduct.id,
        sellerId: refProduct.sellerId,
        createdAt: now,
        updatedAt: now,
        storageCell: storageCell || refProduct.defaultStorageCell,
        brandingRequired: refProduct.brandingRequired,
        packagingType: refProduct.packagingType,
        motivationAccumulated: intakeMotivation,
        history: [log],
      };

      newItems.push(item);
    }

    const updated = [...newItems, ...items];
    setLocal(STORAGE_KEYS.ITEMS, updated);

    // Update user earned motivation
    if (currentUser.role === 'operator') {
      currentUser.shiftEarnedMotivation = (currentUser.shiftEarnedMotivation || 0) + (intakeMotivation * quantity);
      await this.saveUser(currentUser);
      await this.setCurrentUser(currentUser);
    }

    await this.logAudit(
      currentUser.id,
      currentUser.username,
      'INTAKE_BATCH',
      'InventoryItem',
      `Приёмка партии: артикул ${refProduct.sellerSku}, кол-во ${quantity} шт, оператор ${currentUser.displayName}`
    );

    return newItems;
  }

  // Advance Item State in Workflow
  async advanceItemState(
    itemId: string,
    targetState: ItemState,
    meta?: {
      orderNumber?: string;
      wbBarcode?: string;
      wbMpSticker?: string;
      returnCategory?: ReturnCategory;
      returnReason?: string;
      returnNumber?: string;
      repairNotes?: string;
      cell?: string;
      stickerPrinted?: boolean;
      stickerSkipped?: boolean;
    }
  ): Promise<InventoryItem> {
    const items = await this.getItems();
    const idx = items.findIndex(i => i.id === itemId);
    if (idx < 0) throw new Error('Товар не найден');

    const item = items[idx];
    const currentUser = await this.getCurrentUser();
    const refs = await this.getReferenceProducts();
    const ref = refs.find(r => r.id === item.referenceProductId);
    const now = new Date().toISOString();

    // Determine Motivation Cost
    let motivationDelta = 0;
    if (targetState === 'BRANDING') {
      motivationDelta = await this.calculateMotivationForStep('branding', item, ref);
    } else if (targetState === 'PACKAGING') {
      // If coming from RETURN_A/B, it is return packaging
      if (item.currentState === 'RETURN_A' || item.currentState === 'RETURN_B') {
        motivationDelta = await this.calculateMotivationForStep('return_packaging', item, ref);
      } else {
        motivationDelta = await this.calculateMotivationForStep('packaging', item, ref);
      }
    } else if (targetState === 'SHIPPED') {
      motivationDelta = await this.calculateMotivationForStep('shipping', item, ref);
    } else if (targetState === 'RETURN_INTAKE') {
      motivationDelta = await this.calculateMotivationForStep('return_intake', item, ref);
    } else if (targetState === 'RETURN_A' || targetState === 'RETURN_B' || targetState === 'RETURN_C') {
      motivationDelta = await this.calculateMotivationForStep('inspection', item, ref);
    }

    // If repair was performed in RETURN_B -> next
    if (item.currentState === 'RETURN_B' && targetState === 'PACKAGING') {
      const repairCost = await this.calculateMotivationForStep('repair', item, ref);
      motivationDelta += repairCost;
    }

    // Build log
    const log: OperationLog = {
      id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      itemId: item.id,
      inventoryNumber: item.inventoryNumber,
      state: targetState,
      stateName: STATE_NAMES[targetState],
      timestamp: now,
      motivationCost: motivationDelta,
      operatorId: currentUser.id,
      operatorName: currentUser.displayName,
      details: {
        ...meta,
        weightKg: ref?.dimensions.weight,
      },
    };

    // Update Item fields
    item.currentState = targetState;
    item.updatedAt = now;
    item.motivationAccumulated = (item.motivationAccumulated || 0) + motivationDelta;
    item.history.unshift(log);

    if (meta?.cell) item.storageCell = meta.cell;

    if (targetState === 'BRANDING') {
      item.brandingCompletedAt = now;
    } else if (targetState === 'PACKAGING') {
      item.packagingCompletedAt = now;
    } else if (targetState === 'READY') {
      item.storageEnteredAt = now;
      item.storageExitedAt = undefined;
    } else if (targetState === 'SHIPPED') {
      item.storageExitedAt = now;
      item.shippedAt = now;
      item.assembledAt = now;
      if (meta?.orderNumber) item.orderNumber = meta.orderNumber;
      if (meta?.wbBarcode) item.wbBarcode = meta.wbBarcode;
      if (meta?.wbMpSticker) item.wbMpSticker = meta.wbMpSticker;
    } else if (targetState === 'RETURN_INTAKE') {
      item.returnEnteredAt = now;
      if (meta?.returnReason) item.returnReason = meta.returnReason;
      if (meta?.returnNumber) item.returnNumber = meta.returnNumber;
    } else if (targetState === 'RETURN_A' || targetState === 'RETURN_B' || targetState === 'RETURN_C') {
      item.returnCategory = meta?.returnCategory || (targetState === 'RETURN_A' ? 'A' : targetState === 'RETURN_B' ? 'B' : 'C');
      if (targetState === 'RETURN_C') {
        item.returnedToSellerAt = now;
      }
    }

    if (meta?.repairNotes) {
      item.returnRepairedAt = now;
    }

    items[idx] = item;
    setLocal(STORAGE_KEYS.ITEMS, items);

    // Update Operator Shift Earnings
    if (currentUser.role === 'operator' && motivationDelta > 0) {
      currentUser.shiftEarnedMotivation = (currentUser.shiftEarnedMotivation || 0) + motivationDelta;
      await this.saveUser(currentUser);
      await this.setCurrentUser(currentUser);
    }

    await this.logAudit(
      currentUser.id,
      currentUser.username,
      'STATE_ADVANCE',
      'InventoryItem',
      `Товар ${item.inventoryNumber} переведён в статус "${STATE_NAMES[targetState]}" (+${motivationDelta} ₽)`,
      item.id
    );

    return item;
  }

  // Rollback Last Action (Свойство отмены ошибочных действий)
  async rollbackItemState(itemId: string): Promise<InventoryItem> {
    const items = await this.getItems();
    const idx = items.findIndex(i => i.id === itemId);
    if (idx < 0) throw new Error('Товар не найден');

    const item = items[idx];
    if (item.history.length <= 1) {
      throw new Error('Невозможно отменить начальное действие приёмки');
    }

    const currentUser = await this.getCurrentUser();
    const lastLog = item.history.shift()!; // remove last
    const prevLog = item.history[0]; // previous state

    item.currentState = prevLog.state;
    item.updatedAt = new Date().toISOString();
    item.motivationAccumulated = Math.max(0, (item.motivationAccumulated || 0) - (lastLog.motivationCost || 0));

    // Add rollback entry
    const rollbackLog: OperationLog = {
      id: `log-rb-${Date.now()}`,
      itemId: item.id,
      inventoryNumber: item.inventoryNumber,
      state: prevLog.state,
      stateName: `[ОТМЕНА] ${STATE_NAMES[prevLog.state]}`,
      timestamp: new Date().toISOString(),
      motivationCost: -(lastLog.motivationCost || 0),
      operatorId: currentUser.id,
      operatorName: currentUser.displayName,
      details: {
        rollbackNote: `Отмена действия "${lastLog.stateName}". Списана мотивация: ${lastLog.motivationCost} ₽`,
      },
    };
    item.history.unshift(rollbackLog);

    items[idx] = item;
    setLocal(STORAGE_KEYS.ITEMS, items);

    // Adjust user shift earnings
    if (currentUser.role === 'operator' && lastLog.motivationCost > 0) {
      currentUser.shiftEarnedMotivation = Math.max(0, (currentUser.shiftEarnedMotivation || 0) - lastLog.motivationCost);
      await this.saveUser(currentUser);
      await this.setCurrentUser(currentUser);
    }

    await this.logAudit(
      currentUser.id,
      currentUser.username,
      'ACTION_ROLLBACK',
      'InventoryItem',
      `Отмена ошибочного действия для товара ${item.inventoryNumber}: возврат в ${STATE_NAMES[prevLog.state]}`,
      item.id
    );

    return item;
  }

  // Delete Item (Admin only)
  async deleteItem(itemId: string): Promise<void> {
    let items = await this.getItems();
    const target = items.find(i => i.id === itemId);
    if (!target) return;
    items = items.filter(i => i.id !== itemId);
    setLocal(STORAGE_KEYS.ITEMS, items);
    const currentUser = await this.getCurrentUser();
    await this.logAudit(
      currentUser.id,
      currentUser.username,
      'DELETE_ITEM',
      'InventoryItem',
      `Удаление единицы товара: ${target.inventoryNumber} (артикул ${target.referenceProductId})`,
      itemId
    );
  }

  // Shift Management
  async startShift(operatorId: string): Promise<User> {
    const users = await this.getUsers();
    const user = users.find(u => u.id === operatorId);
    if (!user) throw new Error('Пользователь не найден');

    user.shiftStartAt = new Date().toISOString();
    user.shiftEarnedMotivation = 0;
    await this.saveUser(user);
    await this.setCurrentUser(user);
    await this.logAudit(user.id, user.username, 'SHIFT_START', 'OperatorShift', `Оператор ${user.displayName} начал смену`);
    return user;
  }

  async endShift(operatorId: string): Promise<{ user: User; totalEarned: number; durationMinutes: number }> {
    const users = await this.getUsers();
    const user = users.find(u => u.id === operatorId);
    if (!user) throw new Error('Пользователь не найден');

    const totalEarned = user.shiftEarnedMotivation || 0;
    const start = user.shiftStartAt ? new Date(user.shiftStartAt).getTime() : Date.now();
    const durationMinutes = Math.round((Date.now() - start) / (1000 * 60));

    user.shiftStartAt = undefined;
    await this.saveUser(user);
    await this.setCurrentUser(user);
    await this.logAudit(
      user.id,
      user.username,
      'SHIFT_END',
      'OperatorShift',
      `Оператор ${user.displayName} завершил смену. Заработано: ${totalEarned} ₽ за ${durationMinutes} мин.`
    );

    return { user, totalEarned, durationMinutes };
  }
}

export const storageService = new StorageService();
