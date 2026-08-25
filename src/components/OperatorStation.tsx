import React, { useState, useEffect } from 'react';
import {
  Package,
  Printer,
  History,
  RotateCcw,
  CheckCircle,
  Clock,
  Trash2,
  Tag,
  ShieldAlert,
  Search,
  Filter,
  Layers,
  ArrowRight,
  Sparkles,
  Truck,
  RotateCw,
  Wrench,
  XCircle,
  HelpCircle,
  Box,
  MapPin,
  Calendar,
  AlertTriangle,
} from 'lucide-react';
import {
  InventoryItem,
  ReferenceProduct,
  Seller,
  StorageCell,
  ItemState,
  ReturnCategory,
} from '../types';
import { STATE_NAMES, STATE_COLORS, STATE_DESCRIPTIONS, getWeightTier, WEIGHT_TIER_NAMES } from '../constants';
import { storageService } from '../services/storageService';
import { BarcodeRenderer } from './BarcodeRenderer';
import { BatchStickerPrintModal } from './BatchStickerPrintModal';
import { ItemLifecycleModal } from './ItemLifecycleModal';

interface OperatorStationProps {
  items: InventoryItem[];
  refProducts: ReferenceProduct[];
  sellers: Seller[];
  storageCells: StorageCell[];
  onOpenIntake: () => void;
  onRefreshData: () => void;
  selectedItemId?: string;
  onSelectItem: (id: string) => void;
  isAdmin: boolean;
}

export const OperatorStation: React.FC<OperatorStationProps> = ({
  items,
  refProducts,
  sellers,
  storageCells,
  onOpenIntake,
  onRefreshData,
  selectedItemId,
  onSelectItem,
  isAdmin,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterState, setFilterState] = useState<string>('all');
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);

  // Active item specific inputs
  const [shippingOrderNumber, setShippingOrderNumber] = useState('');
  const [shippingWbBarcode, setShippingWbBarcode] = useState('');
  const [shippingWbMpSticker, setShippingWbMpSticker] = useState('');
  const [selectedCell, setSelectedCell] = useState('');
  const [packagingType, setPackagingType] = useState('Короб');
  const [returnReason, setReturnReason] = useState('Отказ покупателя / возврат WB');
  const [repairNotes, setRepairNotes] = useState('Замена пуговицы / пакета из запаса селлера');
  const [returnCategory, setReturnCategory] = useState<ReturnCategory>('A');

  const [storageInfo, setStorageInfo] = useState<{
    storageDays: number;
    chargeableDays: number;
    dailyRate: number;
    cellsUsed: number;
    totalFee: number;
    isRentedRack: boolean;
    isOverdue: boolean;
    freeDaysRemaining: number;
  } | null>(null);

  const [motivationNextSteps, setMotivationNextSteps] = useState<{ [key: string]: number }>({});

  // Get active item & reference product
  const activeItem = items.find(i => i.id === selectedItemId) || items[0];
  const activeRef = refProducts.find(r => r.id === activeItem?.referenceProductId);
  const activeSeller = sellers.find(s => s.id === activeItem?.sellerId);

  // Update storage info & preview motivation on item change
  useEffect(() => {
    if (activeItem) {
      storageService.calculateStorageFee(activeItem).then(setStorageInfo);
      setSelectedCell(activeItem.storageCell || activeRef?.defaultStorageCell || 'A-01-01');
      setPackagingType(activeItem.packagingType || activeRef?.packagingType || 'Короб');
      setShippingOrderNumber(activeItem.orderNumber || 'WB-789401');
      setShippingWbBarcode(activeItem.wbBarcode || `WB-MP-${activeRef?.barcodeEan || '4607000111'}`);
      setShippingWbMpSticker(activeItem.wbMpSticker || `${activeRef?.wbArticle || '154-1'}-001`);

      // Fetch potential motivations
      Promise.all([
        storageService.calculateMotivationForStep('branding', activeItem, activeRef),
        storageService.calculateMotivationForStep('packaging', activeItem, activeRef),
        storageService.calculateMotivationForStep('shipping', activeItem, activeRef),
        storageService.calculateMotivationForStep('return_intake', activeItem, activeRef),
        storageService.calculateMotivationForStep('inspection', activeItem, activeRef),
        storageService.calculateMotivationForStep('repair', activeItem, activeRef),
        storageService.calculateMotivationForStep('return_packaging', activeItem, activeRef),
      ]).then(([branding, packaging, shipping, retIntake, inspection, repair, retPackaging]) => {
        setMotivationNextSteps({
          branding,
          packaging,
          shipping,
          retIntake,
          inspection,
          repair,
          retPackaging,
        });
      });
    }
  }, [activeItem?.id, activeItem?.currentState, activeRef?.id]);

  // Filter items
  const filteredItems = items.filter(item => {
    const ref = refProducts.find(r => r.id === item.referenceProductId);
    const q = searchQuery.trim().toLowerCase();
    const matchSearch =
      !q ||
      item.inventoryNumber.toLowerCase().includes(q) ||
      item.storageCell?.toLowerCase().includes(q) ||
      item.orderNumber?.toLowerCase().includes(q) ||
      item.wbBarcode?.toLowerCase().includes(q) ||
      ref?.sellerSku.toLowerCase().includes(q) ||
      ref?.title.toLowerCase().includes(q) ||
      ref?.wbArticle?.toLowerCase().includes(q);

    if (!matchSearch) return false;

    if (filterState === 'direct_in_progress') {
      return item.currentState === 'REGISTERED' || item.currentState === 'BRANDING' || item.currentState === 'PACKAGING';
    }
    if (filterState === 'ready') {
      return item.currentState === 'READY';
    }
    if (filterState === 'shipped') {
      return item.currentState === 'SHIPPED';
    }
    if (filterState === 'returns') {
      return item.currentState.startsWith('RETURN_');
    }
    if (filterState === 'paid_storage') {
      if (!item.storageEnteredAt) return false;
      const days = Math.floor((Date.now() - new Date(item.storageEnteredAt).getTime()) / (1000 * 60 * 60 * 24));
      return days > 5 && item.currentState === 'READY';
    }
    return true;
  });

  // Action handlers
  const handleAdvance = async (targetState: ItemState, meta?: any) => {
    if (!activeItem) return;
    try {
      await storageService.advanceItemState(activeItem.id, targetState, {
        cell: selectedCell,
        orderNumber: shippingOrderNumber,
        wbBarcode: shippingWbBarcode,
        wbMpSticker: shippingWbMpSticker,
        returnReason,
        repairNotes,
        returnCategory,
        ...meta,
      });
      onRefreshData();
    } catch (err: any) {
      alert(err.message || 'Ошибка смены состояния');
    }
  };

  const handleRollback = async (itemId: string) => {
    try {
      await storageService.rollbackItemState(itemId);
      onRefreshData();
    } catch (err: any) {
      alert(err.message || 'Ошибка отмены действия');
    }
  };

  const handleDelete = async () => {
    if (!activeItem) return;
    if (confirm(`Вы уверены, что хотите удалить товар ${activeItem.inventoryNumber}? Это действие необратимо.`)) {
      await storageService.deleteItem(activeItem.id);
      onRefreshData();
    }
  };

  const weightTier = activeRef ? getWeightTier(activeRef.dimensions.weight) : 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* LEFT PANEL: Items List with Quick Filters (col-span-5) */}
      <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 shadow-xs flex flex-col h-[calc(100vh-190px)] min-h-[600px] overflow-hidden">
        {/* Top Action & Search Bar */}
        <div className="p-4 border-b border-slate-200 bg-slate-50/60 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <button
              onClick={onOpenIntake}
              className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg flex items-center justify-center gap-2 shadow-sm shadow-indigo-100 transition text-sm"
            >
              <Package className="w-4 h-4 text-indigo-200" />
              <span>Новая приёмка партии (Scan #1)</span>
            </button>
          </div>

          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Поиск по инвентарному коду, SKU, WB..."
              className="w-full text-xs sm:text-sm font-medium pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-lg focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none text-slate-900 placeholder:text-slate-400"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          </div>

          {/* Quick Filter Tabs */}
          <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
            {[
              { id: 'all', label: `Все (${items.length})` },
              { id: 'direct_in_progress', label: 'В обработке' },
              { id: 'ready', label: 'Готово к WB' },
              { id: 'returns', label: 'Возвраты' },
              { id: 'paid_storage', label: 'Платное хран.' },
              { id: 'shipped', label: 'Отгружено' },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setFilterState(tab.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs transition ${
                  filterState === tab.id
                    ? 'bg-indigo-600 text-white font-bold shadow-xs'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Items List */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 p-2 space-y-1">
          {filteredItems.length === 0 ? (
            <div className="text-center py-16 text-slate-400 text-sm">
              <Layers className="w-10 h-10 mx-auto mb-2 opacity-30" />
              Нет товаров, соответствующих фильтру
            </div>
          ) : (
            filteredItems.map(item => {
              const ref = refProducts.find(r => r.id === item.referenceProductId);
              const isSelected = item.id === activeItem?.id;
              const stateStyle = STATE_COLORS[item.currentState];

              return (
                <div
                  key={item.id}
                  onClick={() => onSelectItem(item.id)}
                  className={`p-3 rounded-lg cursor-pointer transition border text-left ${
                    isSelected
                      ? 'bg-indigo-50/70 border-indigo-300 shadow-xs ring-1 ring-indigo-400'
                      : 'bg-white hover:bg-slate-50 border-transparent hover:border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-mono font-bold text-xs sm:text-sm text-slate-900 tracking-tight">
                      {item.inventoryNumber}
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${stateStyle.badge}`}
                    >
                      {STATE_NAMES[item.currentState]}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-700 mt-1">
                    <span className="font-mono font-bold text-indigo-600">{ref?.sellerSku || '—'}</span>
                    <span className="text-slate-500 font-mono text-[11px]">Ячейка: {item.storageCell || '—'}</span>
                  </div>

                  <div className="text-xs text-slate-600 truncate mt-0.5">{ref?.title || 'Без названия'}</div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2 pt-1 border-t border-slate-100">
                    <span className="font-mono">WB: {ref?.wbArticle || '—'}</span>
                    <span className="font-mono font-bold text-emerald-600">
                      +{item.motivationAccumulated} ₽
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* RIGHT PANEL: Active Item Details & State Machine Actions (col-span-7) */}
      <div className="lg:col-span-7 space-y-6">
        {activeItem ? (
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            {/* Top Bar with Big Code & SKU */}
            <div className="bg-slate-900 text-white p-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-[11px] text-slate-400 uppercase tracking-widest font-mono font-semibold">
                  Инвентарный код единицы (XX-YYYYMMDD-NNNNN)
                </div>
                <div className="text-2xl sm:text-3xl font-mono font-black tracking-wider text-white mt-1">
                  {activeItem.inventoryNumber}
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm mt-2 font-mono">
                  <span className="text-indigo-400 font-bold">SKU: {activeRef?.sellerSku}</span>
                  <span className="text-slate-300">WB: {activeRef?.wbArticle || '—'}</span>
                  <span className="text-slate-400">Селлер: {activeSeller?.name}</span>
                </div>
              </div>

              {/* Status Badge & Storage Indicator */}
              <div className="flex flex-col items-end gap-2">
                <span
                  className={`text-xs font-bold px-3 py-1 rounded-md uppercase tracking-wider ${
                    STATE_COLORS[activeItem.currentState].badge
                  }`}
                >
                  {STATE_NAMES[activeItem.currentState]}
                </span>

                {storageInfo && (
                  <span
                    className={`text-xs font-mono px-2.5 py-1 rounded-md font-bold flex items-center gap-1.5 ${
                      storageInfo.isOverdue
                        ? 'bg-rose-500 text-white animate-pulse'
                        : storageInfo.chargeableDays > 0
                        ? 'bg-amber-400 text-amber-950'
                        : 'bg-emerald-500 text-white'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    {storageInfo.isRentedRack
                      ? 'Аренда стеллажа C'
                      : storageInfo.chargeableDays > 0
                      ? `Платное хран.: ${storageInfo.chargeableDays} дн. (${storageInfo.totalFee} ₽)`
                      : `Хранение бесплатно (${5 - storageInfo.freeDaysRemaining}/5 дн.)`}
                  </span>
                )}
              </div>
            </div>

            {/* Content Body */}
            <div className="p-6 space-y-6 bg-slate-50/50">
              {/* Product Specifications Card */}
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3">
                <h3 className="text-sm sm:text-base font-bold text-slate-900">{activeRef?.title || 'Карточка товара'}</h3>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                    <span className="text-slate-500 block text-[11px]">Вес / Категория:</span>
                    <span className="font-mono font-bold text-slate-900 text-sm">
                      {activeRef?.dimensions.weight} кг
                    </span>
                    <div className="text-[10px] text-slate-500 font-medium">{WEIGHT_TIER_NAMES[weightTier]}</div>
                  </div>

                  <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                    <span className="text-slate-500 block text-[11px]">Габариты / Объём:</span>
                    <span className="font-mono font-bold text-slate-900 text-sm">
                      {activeRef?.dimensions.volumeLiters} л
                    </span>
                    <div className="text-[10px] text-slate-500 font-medium">
                      {activeRef?.dimensions.length}×{activeRef?.dimensions.width}×{activeRef?.dimensions.height} см
                    </div>
                  </div>

                  <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                    <span className="text-slate-500 block text-[11px]">Брендирование:</span>
                    <span className="font-bold text-slate-900 text-sm">
                      {activeRef?.brandingRequired ? 'Обязательно' : 'Не требуется'}
                    </span>
                    <div className="text-[10px] text-slate-500 font-medium">
                      {activeItem.brandingCompletedAt ? 'Выполнено' : 'Ожидает'}
                    </div>
                  </div>

                  <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                    <span className="text-slate-500 block text-[11px]">Ячейка / Склад:</span>
                    <span className="font-mono font-bold text-indigo-600 text-sm">
                      {activeItem.storageCell || '—'}
                    </span>
                    <div className="text-[10px] text-slate-500 font-medium">Стеллаж {activeItem.storageCell?.split('-')[0] || '—'}</div>
                  </div>
                </div>
              </div>

              {/* DYNAMIC WORKFLOW ACTION SECTION ACCORDING TO STATE */}
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h4 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-indigo-600" />
                    <span>Следующий этап обработки: {STATE_NAMES[activeItem.currentState]}</span>
                  </h4>
                  <div className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
                    Начислено за единицу: +{activeItem.motivationAccumulated} ₽
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-slate-600">
                  {STATE_DESCRIPTIONS[activeItem.currentState]}
                </p>

                {/* 1. STATE: REGISTERED */}
                {activeItem.currentState === 'REGISTERED' && (
                  <div className="space-y-4">
                    {activeRef?.brandingRequired ? (
                      <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-xl space-y-3">
                        <div className="text-sm font-bold text-amber-950">
                          Этап: Нанесение фирменных лейблов и этикеток селлера
                        </div>
                        <p className="text-xs text-amber-800">
                          Наклейте фирменный стикер продавца и вложите промо-материалы по регламенту.
                        </p>
                        <button
                          onClick={() => handleAdvance('BRANDING')}
                          className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm sm:text-base rounded-lg flex items-center justify-center gap-2 shadow-sm shadow-indigo-100 transition"
                        >
                          <Tag className="w-5 h-5 text-indigo-200" />
                          <span>Завершить брендирование (+{motivationNextSteps.branding} ₽)</span>
                        </button>
                      </div>
                    ) : (
                      <div className="p-4 bg-indigo-50/70 border border-indigo-200 rounded-xl space-y-3">
                        <div className="text-sm font-bold text-indigo-950">
                          Брендирование не требуется — прямой переход к упаковке
                        </div>
                        <button
                          onClick={() => handleAdvance('PACKAGING')}
                          className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm sm:text-base rounded-lg flex items-center justify-center gap-2 shadow-sm shadow-indigo-100 transition"
                        >
                          <Box className="w-5 h-5 text-indigo-200" />
                          <span>Перейти к упаковке</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* 2. STATE: BRANDING */}
                {activeItem.currentState === 'BRANDING' && (
                  <div className="space-y-4">
                    <div className="p-4 bg-indigo-50/70 border border-indigo-200 rounded-xl space-y-3">
                      <div className="text-sm font-bold text-indigo-950">
                        Брендирование завершено. Переход к упаковке по техкарте.
                      </div>
                      <button
                        onClick={() => handleAdvance('PACKAGING')}
                        className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm sm:text-base rounded-lg flex items-center justify-center gap-2 shadow-sm shadow-indigo-100 transition"
                      >
                        <Box className="w-5 h-5 text-indigo-200" />
                        <span>Перейти к упаковке товара</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* 3. STATE: PACKAGING */}
                {activeItem.currentState === 'PACKAGING' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Тип упаковки по техкарте
                        </label>
                        <select
                          value={packagingType}
                          onChange={e => setPackagingType(e.target.value)}
                          className="w-full text-xs sm:text-sm font-bold px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:border-indigo-500 outline-none text-slate-900"
                        >
                          <option value="Короб">Короб (гофрокартон)</option>
                          <option value="Пупырка + скотч">Пупырка + скотч</option>
                          <option value="Сейф-пакет">Сейф-пакет</option>
                          <option value="Термоусадка">Термоусадка</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Ячейка размещения на полке готовности (40 л)
                        </label>
                        <select
                          value={selectedCell}
                          onChange={e => setSelectedCell(e.target.value)}
                          className="w-full text-xs sm:text-sm font-mono font-bold px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:border-indigo-500 outline-none text-slate-900"
                        >
                          {storageCells.map(c => (
                            <option key={c.id} value={c.code}>
                              {c.code} (Стеллаж {c.rackCode}, занято {c.occupiedVolumeLiters.toFixed(1)}/40 л)
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <button
                      onClick={() => handleAdvance('READY', { cell: selectedCell, packagingType })}
                      className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm sm:text-base rounded-lg flex items-center justify-center gap-2 shadow-sm shadow-emerald-200 transition"
                    >
                      <CheckCircle className="w-5 h-5 text-emerald-200" />
                      <span>
                        Завершить упаковку и разместить в {selectedCell} (+{motivationNextSteps.packaging} ₽)
                      </span>
                    </button>
                  </div>
                )}

                {/* 4. STATE: READY (Direct Shipping Scan #2) */}
                {activeItem.currentState === 'READY' && (
                  <div className="space-y-4">
                    <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-4">
                      <div className="text-sm font-bold text-emerald-950 flex items-center gap-2">
                        <Truck className="w-5 h-5 text-emerald-600" />
                        <span>Сборка под заказ Wildberries (Вторая точка сканирования — Scan #2)</span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Номер заказа WB
                          </label>
                          <input
                            type="text"
                            value={shippingOrderNumber}
                            onChange={e => setShippingOrderNumber(e.target.value)}
                            placeholder="WB-789401"
                            className="w-full text-xs sm:text-sm font-mono font-bold px-3 py-2 bg-white border border-slate-300 rounded-lg focus:border-emerald-500 outline-none text-slate-900"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            ШК WB / Стикер WB-MP (Scan #2)
                          </label>
                          <input
                            type="text"
                            value={shippingWbBarcode}
                            onChange={e => setShippingWbBarcode(e.target.value)}
                            placeholder="Отсканируйте ШК WB..."
                            className="w-full text-xs sm:text-sm font-mono font-bold px-3 py-2 bg-white border border-slate-300 rounded-lg focus:border-emerald-500 outline-none text-slate-900"
                          />
                        </div>
                      </div>

                      <button
                        onClick={() =>
                          handleAdvance('SHIPPED', {
                            orderNumber: shippingOrderNumber,
                            wbBarcode: shippingWbBarcode,
                            wbMpSticker: shippingWbMpSticker,
                          })
                        }
                        className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm sm:text-base rounded-lg flex items-center justify-center gap-2 shadow-sm shadow-emerald-200 transition"
                      >
                        <Truck className="w-5 h-5 text-emerald-200" />
                        <span>Отгрузить в логистику WB (Scan #2) (+{motivationNextSteps.shipping} ₽)</span>
                      </button>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex justify-end">
                      <button
                        onClick={() => handleAdvance('RETURN_INTAKE')}
                        className="text-xs font-semibold text-rose-600 hover:text-rose-800 flex items-center gap-1.5 p-1 transition"
                      >
                        <RotateCw className="w-3.5 h-3.5" />
                        <span>Поступил возврат по этой единице</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* 5. STATE: RETURN_INTAKE (Returns Expertise & Sorting) */}
                {activeItem.currentState === 'RETURN_INTAKE' && (
                  <div className="space-y-4">
                    <div className="p-4 bg-rose-50/70 border border-rose-200 rounded-xl space-y-3">
                      <div className="text-sm font-bold text-rose-950 flex items-center gap-2">
                        <RotateCw className="w-5 h-5 text-rose-600" />
                        <span>Приёмка и сортировка возврата (Экспертиза состояния)</span>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Причина возврата</label>
                        <input
                          type="text"
                          value={returnReason}
                          onChange={e => setReturnReason(e.target.value)}
                          className="w-full text-xs sm:text-sm px-3 py-2 bg-white border border-slate-300 rounded-lg focus:border-rose-500 outline-none text-slate-900"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                        <button
                          onClick={() => {
                            setReturnCategory('A');
                            handleAdvance('RETURN_A', { returnCategory: 'A', returnReason });
                          }}
                          className="p-3 bg-white hover:bg-teal-50/80 border border-teal-500/50 hover:border-teal-600 rounded-lg text-left transition shadow-xs group"
                        >
                          <div className="font-bold text-teal-900 text-sm">Категория А</div>
                          <div className="text-xs text-slate-600 mt-0.5">Годен без дефектов</div>
                          <div className="text-xs font-mono font-bold text-teal-700 mt-2">
                            Упаковка → READY (+{motivationNextSteps.inspection} ₽)
                          </div>
                        </button>

                        <button
                          onClick={() => {
                            setReturnCategory('B');
                            handleAdvance('RETURN_B', { returnCategory: 'B', returnReason });
                          }}
                          className="p-3 bg-white hover:bg-orange-50/80 border border-orange-500/50 hover:border-orange-600 rounded-lg text-left transition shadow-xs group"
                        >
                          <div className="font-bold text-orange-900 text-sm">Категория Б</div>
                          <div className="text-xs text-slate-600 mt-0.5">Устранимый дефект</div>
                          <div className="text-xs font-mono font-bold text-orange-700 mt-2">
                            Восстановление (+{motivationNextSteps.inspection} ₽)
                          </div>
                        </button>

                        <button
                          onClick={() => {
                            setReturnCategory('C');
                            handleAdvance('RETURN_C', { returnCategory: 'C', returnReason });
                          }}
                          className="p-3 bg-white hover:bg-red-50/80 border border-red-500/50 hover:border-red-600 rounded-lg text-left transition shadow-xs group"
                        >
                          <div className="font-bold text-red-900 text-sm">Категория В</div>
                          <div className="text-xs text-slate-600 mt-0.5">Брак / Подмена</div>
                          <div className="text-xs font-mono font-bold text-red-700 mt-2">
                            Возврат селлеру (+{motivationNextSteps.inspection} ₽)
                          </div>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* 6. STATE: RETURN_A */}
                {activeItem.currentState === 'RETURN_A' && (
                  <div className="space-y-4">
                    <div className="p-4 bg-teal-50/70 border border-teal-200 rounded-xl space-y-3">
                      <div className="text-sm font-bold text-teal-950">
                        Товар признан годным. Направьте на повторную упаковку.
                      </div>
                      <button
                        onClick={() => handleAdvance('PACKAGING')}
                        className="w-full py-3.5 bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm sm:text-base rounded-lg flex items-center justify-center gap-2 shadow-sm transition"
                      >
                        <Box className="w-5 h-5" />
                        <span>Перейти к повторной упаковке (+{motivationNextSteps.retPackaging} ₽)</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* 7. STATE: RETURN_B (Repair) */}
                {activeItem.currentState === 'RETURN_B' && (
                  <div className="space-y-4">
                    <div className="p-4 bg-orange-50/70 border border-orange-200 rounded-xl space-y-3">
                      <div className="text-sm font-bold text-orange-950 flex items-center gap-2">
                        <Wrench className="w-5 h-5 text-orange-600" />
                        <span>Восстановление товара за счёт запаса селлера</span>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Описание выполненного ремонта / заменённого элемента
                        </label>
                        <input
                          type="text"
                          value={repairNotes}
                          onChange={e => setRepairNotes(e.target.value)}
                          className="w-full text-xs sm:text-sm px-3 py-2 bg-white border border-slate-300 rounded-lg focus:border-orange-500 outline-none text-slate-900"
                        />
                      </div>

                      <button
                        onClick={() => handleAdvance('PACKAGING', { repairNotes })}
                        className="w-full py-3.5 bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm sm:text-base rounded-lg flex items-center justify-center gap-2 shadow-sm transition"
                      >
                        <CheckCircle className="w-5 h-5" />
                        <span>
                          Завершить ремонт и упаковать (+{motivationNextSteps.repair + motivationNextSteps.retPackaging} ₽)
                        </span>
                      </button>
                    </div>
                  </div>
                )}

                {/* 8. STATE: SHIPPED */}
                {activeItem.currentState === 'SHIPPED' && (
                  <div className="p-4 bg-slate-100 border border-slate-200 rounded-xl space-y-2">
                    <div className="text-sm font-bold text-slate-800 flex items-center gap-2">
                      <CheckCircle className="w-5 h-5 text-slate-600" />
                      <span>Товар успешно отгружен в логистику Wildberries</span>
                    </div>
                    <div className="text-xs text-slate-600 font-mono">
                      Заказ: {activeItem.orderNumber || '—'} · ШК: {activeItem.wbBarcode || '—'} · Отгружен:{' '}
                      {activeItem.shippedAt ? new Date(activeItem.shippedAt).toLocaleString('ru-RU') : '—'}
                    </div>
                  </div>
                )}

                {/* 9. STATE: RETURN_C */}
                {activeItem.currentState === 'RETURN_C' && (
                  <div className="p-4 bg-red-50/80 border border-red-200 rounded-xl space-y-2">
                    <div className="text-sm font-bold text-red-900 flex items-center gap-2">
                      <XCircle className="w-5 h-5 text-red-600" />
                      <span>Товар выведен из учёта (оформлен возврат селлеру)</span>
                    </div>
                    <div className="text-xs text-red-700">
                      Причина: {activeItem.returnReason || 'Неустранимый брак / подмена'}. Товар перемещён в зону возвратов.
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons Bar: Thermal Print (1-click), Chronology, Rollback */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="flex items-center gap-2.5">
                  <button
                    onClick={() => setIsPrintModalOpen(true)}
                    className="py-2.5 px-4 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-bold rounded-lg flex items-center gap-2 shadow-xs transition text-xs sm:text-sm"
                    title="Печать этикетки 58×40 мм на Xprinter 356B"
                  >
                    <Printer className="w-4 h-4 text-indigo-600" />
                    <span>Печать этикетки 58×40</span>
                  </button>

                  <button
                    onClick={() => setIsHistoryModalOpen(true)}
                    className="py-2.5 px-3.5 bg-slate-100 hover:bg-slate-200/80 text-slate-700 font-semibold rounded-lg flex items-center gap-2 transition text-xs sm:text-sm"
                  >
                    <History className="w-4 h-4 text-slate-500" />
                    <span>Хронология ({activeItem.history.length})</span>
                  </button>

                  {activeItem.history.length > 1 && (
                    <button
                      onClick={() => handleRollback(activeItem.id)}
                      className="py-2.5 px-3.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 font-semibold rounded-lg flex items-center gap-2 transition text-xs sm:text-sm"
                      title="Отменить последнее ошибочное действие"
                    >
                      <RotateCcw className="w-4 h-4 text-amber-700" />
                      <span>Отменить действие</span>
                    </button>
                  )}
                </div>

                {isAdmin && (
                  <button
                    onClick={handleDelete}
                    className="py-2.5 px-3.5 text-rose-600 hover:bg-rose-50 rounded-lg font-semibold flex items-center gap-1.5 transition text-xs"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Удалить</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-slate-200 p-16 text-center text-slate-400">
            <Package className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="text-sm font-semibold">Выберите товар из списка слева или выполните приёмку</p>
          </div>
        )}
      </div>

      {/* Print Modal for Active Item */}
      {activeItem && (
        <BatchStickerPrintModal
          isOpen={isPrintModalOpen}
          onClose={() => setIsPrintModalOpen(false)}
          items={[{ item: activeItem, ref: activeRef }]}
        />
      )}

      {/* History Chronology Modal */}
      {activeItem && (
        <ItemLifecycleModal
          isOpen={isHistoryModalOpen}
          onClose={() => setIsHistoryModalOpen(false)}
          item={activeItem}
          refProduct={activeRef}
          onRollback={handleRollback}
        />
      )}
    </div>
  );
};
