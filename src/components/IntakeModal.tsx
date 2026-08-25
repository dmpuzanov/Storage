import React, { useState, useEffect } from 'react';
import { PackagePlus, X, Search, CheckCircle2, AlertCircle, ArrowRight, Layers, Sparkles, Box } from 'lucide-react';
import { ReferenceProduct, Seller, StorageCell, InventoryItem } from '../types';
import { storageService } from '../services/storageService';
import { getWeightTier, WEIGHT_TIER_NAMES } from '../constants';

interface IntakeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onIntakeCompleted: (items: InventoryItem[], ref: ReferenceProduct) => void;
  sellers: Seller[];
  refProducts: ReferenceProduct[];
  storageCells: StorageCell[];
}

export const IntakeModal: React.FC<IntakeModalProps> = ({
  isOpen,
  onClose,
  onIntakeCompleted,
  sellers,
  refProducts,
  storageCells,
}) => {
  const [skuQuery, setSkuQuery] = useState('');
  const [selectedRef, setSelectedRef] = useState<ReferenceProduct | null>(null);
  const [isCreatingNewRef, setIsCreatingNewRef] = useState(false);

  // New Reference Product Form
  const [newSellerId, setNewSellerId] = useState(sellers[0]?.id || '');
  const [newSellerSku, setNewSellerSku] = useState('');
  const [newWbArticle, setNewWbArticle] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newLength, setNewLength] = useState<number>(30);
  const [newWidth, setNewWidth] = useState<number>(20);
  const [newHeight, setNewHeight] = useState<number>(10);
  const [newWeight, setNewWeight] = useState<number>(1.2);
  const [newBrandingRequired, setNewBrandingRequired] = useState(true);
  const [newPackagingType, setNewPackagingType] = useState('Короб');
  const [newDefaultCell, setNewDefaultCell] = useState('A-01-01');

  // Intake batch settings
  const [quantity, setQuantity] = useState<number>(1);
  const [targetCell, setTargetCell] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSkuQuery('');
      setSelectedRef(null);
      setIsCreatingNewRef(false);
      setQuantity(1);
      setError(null);
    }
  }, [isOpen]);

  const handleSkuSearch = (query: string) => {
    setSkuQuery(query);
    setError(null);
    const clean = query.trim().toLowerCase();
    if (!clean) {
      setSelectedRef(null);
      setIsCreatingNewRef(false);
      return;
    }

    const matched = refProducts.find(
      r => r.sellerSku.toLowerCase() === clean || r.wbArticle?.toLowerCase() === clean || r.barcodeEan?.toLowerCase() === clean
    );

    if (matched) {
      setSelectedRef(matched);
      setIsCreatingNewRef(false);
      setTargetCell(matched.defaultStorageCell || 'A-01-01');
    } else {
      setSelectedRef(null);
    }
  };

  const handleStartNewRef = () => {
    setIsCreatingNewRef(true);
    setNewSellerSku(skuQuery.trim().toUpperCase() || 'АРТ-НОВЫЙ');
    setNewSellerId(sellers[0]?.id || '');
    setNewTitle('');
    setNewWbArticle('');
    setNewLength(30);
    setNewWidth(20);
    setNewHeight(10);
    setNewWeight(1.0);
    setNewBrandingRequired(true);
    setNewPackagingType('Короб');
    setNewDefaultCell('A-01-01');
    setTargetCell('A-01-01');
  };

  const calculatedVolumeLiters = ((newLength * newWidth * newHeight) / 1000) || 0;
  const calculatedWeightTier = getWeightTier(newWeight);

  const handleSaveNewRefAndSelect = async () => {
    if (!newSellerSku.trim() || !newTitle.trim()) {
      setError('Укажите артикул продавца и наименование товара');
      return;
    }

    try {
      const newRef: ReferenceProduct = {
        id: `ref-${Date.now()}`,
        sellerId: newSellerId,
        sellerSku: newSellerSku.trim().toUpperCase(),
        wbArticle: newWbArticle.trim() || undefined,
        title: newTitle.trim(),
        dimensions: {
          length: Number(newLength),
          width: Number(newWidth),
          height: Number(newHeight),
          weight: Number(newWeight),
          volumeLiters: Number(calculatedVolumeLiters.toFixed(2)),
          volumeM3: Number((calculatedVolumeLiters / 1000).toFixed(5)),
        },
        brandingRequired: newBrandingRequired,
        packagingType: newPackagingType,
        defaultStorageCell: newDefaultCell,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await storageService.saveReferenceProduct(newRef);
      setSelectedRef(newRef);
      setIsCreatingNewRef(false);
      setTargetCell(newDefaultCell);
      setError(null);
    } catch (err: any) {
      setError(err.message || 'Ошибка сохранения референтной записи');
    }
  };

  const handleSubmitIntake = async () => {
    if (!selectedRef) return;
    if (quantity < 1 || quantity > 500) {
      setError('Количество должно быть от 1 до 500 шт.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const items = await storageService.createIntakeItems(selectedRef, quantity, targetCell);
      onIntakeCompleted(items, selectedRef);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Ошибка выполнения приёмки');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  // Calculate required storage cells: e.g. quantity * volume / 40L
  const unitVolume = selectedRef?.dimensions.volumeLiters ?? calculatedVolumeLiters;
  const totalVolume = (quantity * unitVolume).toFixed(1);
  const requiredCells = Math.max(1, Math.ceil((quantity * unitVolume) / 40));

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden border border-slate-200">
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-slate-800 rounded-lg text-indigo-400">
              <PackagePlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold">Приёмка товара (Scan #1)</h2>
              <p className="text-xs text-slate-400">
                Модель двух сканирований с референтными записями артикулов
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50">
          {/* Step 1: SKU identification */}
          {!selectedRef && !isCreatingNewRef && (
            <div className="space-y-4">
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3">
                <label className="block text-sm font-bold text-slate-900">
                  1. Введите или отсканируйте артикул продавца (SKU):
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={skuQuery}
                    onChange={e => handleSkuSearch(e.target.value)}
                    placeholder="Например: ТД-1234567 или ЭКО-8821..."
                    className="w-full text-base font-mono font-bold px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 outline-none uppercase text-slate-900 transition"
                    autoFocus
                  />
                  <Search className="absolute right-3.5 top-3 w-5 h-5 text-slate-400" />
                </div>

                <div className="text-xs text-slate-500">
                  Система автоматически проверяет наличие референтной записи в базе.
                </div>
              </div>

              {/* Quick SKU select chips from existing catalog */}
              <div>
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Или выберите существующий артикул из каталога:
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {refProducts.map(ref => (
                    <button
                      key={ref.id}
                      onClick={() => {
                        setSelectedRef(ref);
                        setTargetCell(ref.defaultStorageCell || 'A-01-01');
                      }}
                      className="p-3 bg-white hover:bg-indigo-50/40 border border-slate-200 hover:border-indigo-400 rounded-xl text-left transition flex items-start justify-between group shadow-xs"
                    >
                      <div className="truncate">
                        <div className="font-mono font-bold text-xs sm:text-sm text-indigo-600 group-hover:text-indigo-700">
                          {ref.sellerSku}
                        </div>
                        <div className="text-xs text-slate-700 font-medium truncate mt-0.5">
                          {ref.title}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono mt-1">
                          WB: {ref.wbArticle || '—'} · {ref.dimensions.weight} кг ({WEIGHT_TIER_NAMES[getWeightTier(ref.dimensions.weight)]})
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 flex-shrink-0 mt-1" />
                    </button>
                  ))}
                </div>
              </div>

              {/* Button to Create New Reference Product */}
              {skuQuery.trim().length > 0 && !selectedRef && (
                <div className="p-4 bg-indigo-50/50 border border-indigo-200 rounded-xl flex items-center justify-between">
                  <div>
                    <div className="font-bold text-indigo-950 text-xs sm:text-sm">
                      Артикул «{skuQuery.toUpperCase()}» ещё не зарегистрирован
                    </div>
                    <div className="text-xs text-indigo-700">
                      Создайте карточку-образец один раз — все последующие приёмки будут мгновенными.
                    </div>
                  </div>
                  <button
                    onClick={handleStartNewRef}
                    className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg transition flex items-center gap-1.5 shadow-xs"
                  >
                    <Sparkles className="w-4 h-4 text-indigo-200" />
                    Создать запись
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Form: Create New Reference Product */}
          {isCreatingNewRef && (
            <div className="space-y-4 bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <h3 className="font-bold text-sm sm:text-base text-slate-900 flex items-center gap-2">
                  <Box className="w-4 h-4 text-indigo-600" />
                  Новая референтная запись (карточка товара-образца)
                </h3>
                <button
                  onClick={() => setIsCreatingNewRef(false)}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                >
                  Назад к поиску
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Селлер / Продавец *</label>
                  <select
                    value={newSellerId}
                    onChange={e => setNewSellerId(e.target.value)}
                    className="w-full text-xs sm:text-sm font-medium px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:border-indigo-500 outline-none text-slate-900"
                  >
                    {sellers.map(s => (
                      <option key={s.id} value={s.id}>
                        {s.name} (ИНН {s.inn})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Артикул продавца (SKU) *</label>
                  <input
                    type="text"
                    value={newSellerSku}
                    onChange={e => setNewSellerSku(e.target.value.toUpperCase())}
                    className="w-full text-xs sm:text-sm font-mono font-bold px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:border-indigo-500 outline-none text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Артикул WB (стикер)</label>
                  <input
                    type="text"
                    value={newWbArticle}
                    onChange={e => setNewWbArticle(e.target.value)}
                    placeholder="Например: 154-1"
                    className="w-full text-xs sm:text-sm font-mono px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:border-indigo-500 outline-none text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Тип упаковки по умолчанию</label>
                  <select
                    value={newPackagingType}
                    onChange={e => setNewPackagingType(e.target.value)}
                    className="w-full text-xs sm:text-sm px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:border-indigo-500 outline-none text-slate-900"
                  >
                    <option value="Короб">Короб</option>
                    <option value="Пупырка + скотч">Пупырка + скотч</option>
                    <option value="Сейф-пакет">Сейф-пакет</option>
                    <option value="Термоусадка">Термоусадка</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Наименование по карточке WB *</label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  placeholder="Например: Постельное бельё сатин 2-спальное..."
                  className="w-full text-xs sm:text-sm px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:border-indigo-500 outline-none text-slate-900"
                />
              </div>

              {/* Dimensions & Weight */}
              <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200">
                <div className="text-xs font-bold text-slate-700 mb-2">Габариты и вес (авто-расчёт объёма и категории):</div>
                <div className="grid grid-cols-4 gap-3">
                  <div>
                    <span className="text-[11px] text-slate-500">Длина (см)</span>
                    <input
                      type="number"
                      value={newLength}
                      onChange={e => setNewLength(parseFloat(e.target.value) || 0)}
                      className="w-full text-xs sm:text-sm font-mono px-2 py-1.5 bg-white border border-slate-200 rounded text-slate-900 focus:border-indigo-500 outline-none"
                    />
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500">Ширина (см)</span>
                    <input
                      type="number"
                      value={newWidth}
                      onChange={e => setNewWidth(parseFloat(e.target.value) || 0)}
                      className="w-full text-xs sm:text-sm font-mono px-2 py-1.5 bg-white border border-slate-200 rounded text-slate-900 focus:border-indigo-500 outline-none"
                    />
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500">Высота (см)</span>
                    <input
                      type="number"
                      value={newHeight}
                      onChange={e => setNewHeight(parseFloat(e.target.value) || 0)}
                      className="w-full text-xs sm:text-sm font-mono px-2 py-1.5 bg-white border border-slate-200 rounded text-slate-900 focus:border-indigo-500 outline-none"
                    />
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500">Вес (кг)</span>
                    <input
                      type="number"
                      step="0.1"
                      value={newWeight}
                      onChange={e => setNewWeight(parseFloat(e.target.value) || 0)}
                      className="w-full text-xs sm:text-sm font-mono font-bold px-2 py-1.5 bg-white border border-slate-200 rounded text-slate-900 focus:border-indigo-500 outline-none"
                    />
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between text-xs text-slate-700 font-medium">
                  <div>
                    Объём: <strong>{calculatedVolumeLiters.toFixed(2)} л</strong> ({((calculatedVolumeLiters / 40) * 100).toFixed(0)}% ячейки 40 л)
                  </div>
                  <div className="px-2 py-0.5 rounded bg-slate-200 font-mono text-[11px] text-slate-800">
                    Весовая категория: <strong>{WEIGHT_TIER_NAMES[calculatedWeightTier]}</strong>
                  </div>
                </div>
              </div>

              {/* Branding switch */}
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="branding-checkbox"
                  checked={newBrandingRequired}
                  onChange={e => setNewBrandingRequired(e.target.checked)}
                  className="w-4 h-4 text-indigo-600 rounded"
                />
                <label htmlFor="branding-checkbox" className="text-xs sm:text-sm font-semibold text-slate-800 cursor-pointer">
                  Требуется брендирование (нанесение фирменных этикеток / вложений селлера)
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreatingNewRef(false)}
                  className="px-3.5 py-1.5 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
                >
                  Отмена
                </button>
                <button
                  type="button"
                  onClick={handleSaveNewRefAndSelect}
                  className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold shadow-xs transition"
                >
                  Сохранить и выбрать
                </button>
              </div>
            </div>
          )}

          {/* Step 2: Selected Reference Product & Quantity Confirmation */}
          {selectedRef && (
            <div className="space-y-4">
              {/* Selected Ref Summary Card */}
              <div className="p-4 bg-white border border-emerald-300 rounded-xl shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-emerald-700 font-bold text-xs uppercase">
                    <CheckCircle2 className="w-4 h-4" />
                    Референтная запись выбрана
                  </div>
                  <button
                    onClick={() => setSelectedRef(null)}
                    className="text-xs text-slate-500 hover:text-slate-800 underline font-medium"
                  >
                    Сменить артикул
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div>
                    <span className="text-slate-500">Артикул SKU:</span>
                    <div className="font-mono font-bold text-sm text-slate-900">{selectedRef.sellerSku}</div>
                  </div>
                  <div>
                    <span className="text-slate-500">Артикул WB:</span>
                    <div className="font-mono font-bold text-sm text-slate-900">{selectedRef.wbArticle || '—'}</div>
                  </div>
                  <div>
                    <span className="text-slate-500">Вес / Категория:</span>
                    <div className="font-semibold text-slate-900">
                      {selectedRef.dimensions.weight} кг ({WEIGHT_TIER_NAMES[getWeightTier(selectedRef.dimensions.weight)]})
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-500">Брендирование:</span>
                    <div className="font-semibold text-slate-900">
                      {selectedRef.brandingRequired ? 'Да (обязательно)' : 'Нет (пропуск)'}
                    </div>
                  </div>
                </div>

                <div className="text-xs sm:text-sm font-medium text-slate-800 border-t border-slate-100 pt-2">
                  {selectedRef.title}
                </div>
              </div>

              {/* Quantity & Storage Cell Allocation */}
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs sm:text-sm font-bold text-slate-800 mb-1">
                      Количество единиц в партии (шт.) *
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="500"
                      value={quantity}
                      onChange={e => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                      className="w-full text-xl font-mono font-bold px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:border-indigo-500 focus:bg-white outline-none text-slate-900"
                    />
                    <div className="text-xs text-slate-500 mt-1">
                      Будет сгенерировано {quantity} инвентарных кодов
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs sm:text-sm font-bold text-slate-800 mb-1">
                      Ячейка размещения (40 л) *
                    </label>
                    <select
                      value={targetCell}
                      onChange={e => setTargetCell(e.target.value)}
                      className="w-full text-xs sm:text-sm font-mono font-bold px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:border-indigo-500 focus:bg-white outline-none text-slate-900"
                    >
                      {storageCells.map(c => (
                        <option key={c.id} value={c.code}>
                          {c.code} (Стеллаж {c.rackCode}, занято: {c.occupiedVolumeLiters.toFixed(1)}/40 л, {c.itemCount} шт.)
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Storage math breakdown according to Rule 2 & 3 */}
                <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-700 space-y-1">
                  <div className="flex items-center justify-between">
                    <span>Суммарный объём партии:</span>
                    <strong className="font-mono">{quantity} шт. × {unitVolume} л = {totalVolume} л</strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Требуемое количество ячеек (по 40 л):</span>
                    <strong className="font-mono">{requiredCells} {requiredCells === 1 ? 'ячейка' : 'ячейки'}</strong>
                  </div>
                  <div className="text-[11px] text-slate-400 italic mt-1">
                    * Первые 5 дней хранения на складе бесплатны. С 6-го дня тарифицируется по 15 ₽/сутки за ячейку.
                  </div>
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-lg text-xs sm:text-sm text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="bg-white px-6 py-4 border-t border-slate-200 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-200 font-semibold text-xs sm:text-sm text-slate-700 hover:bg-slate-50 transition"
          >
            Отмена
          </button>

          {selectedRef && (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleSubmitIntake}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm rounded-lg flex items-center gap-2 shadow-xs transition disabled:opacity-50"
            >
              <PackagePlus className="w-4 h-4" />
              <span>
                {isSubmitting ? 'Регистрация...' : `Принять ${quantity} шт. и напечатать этикетки`}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
