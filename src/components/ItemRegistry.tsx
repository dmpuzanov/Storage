import React, { useState } from 'react';
import { Download, Search, Filter, Printer, ExternalLink, RefreshCw, Eye } from 'lucide-react';
import { InventoryItem, ReferenceProduct, Seller, ItemState } from '../types';
import { STATE_NAMES, STATE_COLORS, getWeightTier, WEIGHT_TIER_NAMES } from '../constants';
import { BatchStickerPrintModal } from './BatchStickerPrintModal';

interface ItemRegistryProps {
  items: InventoryItem[];
  refProducts: ReferenceProduct[];
  sellers: Seller[];
  onSelectItem: (id: string) => void;
  onRefreshData: () => void;
  isAdmin: boolean;
}

export const ItemRegistry: React.FC<ItemRegistryProps> = ({
  items,
  refProducts,
  sellers,
  onSelectItem,
  onRefreshData,
  isAdmin,
}) => {
  const [search, setSearch] = useState('');
  const [sellerFilter, setSellerFilter] = useState('all');
  const [stateFilter, setStateFilter] = useState('all');
  const [printItem, setPrintItem] = useState<{ item: InventoryItem; ref?: ReferenceProduct } | null>(null);

  const filteredItems = items.filter(item => {
    if (sellerFilter !== 'all' && item.sellerId !== sellerFilter) return false;
    if (stateFilter !== 'all' && item.currentState !== stateFilter) return false;

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const ref = refProducts.find(r => r.id === item.referenceProductId);
      return (
        item.inventoryNumber.toLowerCase().includes(q) ||
        item.storageCell?.toLowerCase().includes(q) ||
        item.orderNumber?.toLowerCase().includes(q) ||
        item.wbBarcode?.toLowerCase().includes(q) ||
        ref?.sellerSku.toLowerCase().includes(q) ||
        ref?.title.toLowerCase().includes(q) ||
        ref?.wbArticle?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const exportCSV = () => {
    const headers = [
      'Инвентарный код',
      'Артикул SKU',
      'Артикул WB',
      'Наименование',
      'Селлер',
      'Текущий статус',
      'Ячейка',
      'Вес (кг)',
      'Накопл. мотивация (₽)',
      'Дата регистрации',
    ];

    const rows = filteredItems.map(item => {
      const ref = refProducts.find(r => r.id === item.referenceProductId);
      const seller = sellers.find(s => s.id === item.sellerId);
      return [
        item.inventoryNumber,
        ref?.sellerSku || '',
        ref?.wbArticle || '',
        `"${(ref?.title || '').replace(/"/g, '""')}"`,
        `"${(seller?.name || '').replace(/"/g, '""')}"`,
        STATE_NAMES[item.currentState] || item.currentState,
        item.storageCell || '',
        ref?.dimensions.weight || '',
        item.motivationAccumulated || 0,
        new Date(item.createdAt).toLocaleString('ru-RU'),
      ].join(';');
    });

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `pvz_items_registry_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Search & Filter Header Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-64">
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Поиск по коду, артикулу..."
              className="w-full text-sm font-medium pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:border-indigo-500 outline-none text-slate-900 placeholder:text-slate-400"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          </div>

          <select
            value={sellerFilter}
            onChange={e => setSellerFilter(e.target.value)}
            className="text-sm font-semibold px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:border-indigo-500 outline-none text-slate-900"
          >
            <option value="all">Все селлеры ({sellers.length})</option>
            {sellers.map(s => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            value={stateFilter}
            onChange={e => setStateFilter(e.target.value)}
            className="text-sm font-semibold px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:border-indigo-500 outline-none text-slate-900"
          >
            <option value="all">Все статусы ({items.length})</option>
            {Object.entries(STATE_NAMES).map(([key, name]) => (
              <option key={key} value={key}>
                {name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onRefreshData}
            className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg border border-slate-200 transition"
            title="Обновить данные"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          <button
            onClick={exportCSV}
            className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-800 font-bold border border-slate-200 rounded-lg flex items-center gap-2 text-sm shadow-xs transition"
          >
            <Download className="w-4 h-4 text-indigo-600" />
            <span>Экспорт в CSV</span>
          </button>
        </div>
      </div>

      {/* Table Container */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase font-mono font-bold tracking-wider">
                <th className="py-3 px-4">Инвентарный код</th>
                <th className="py-3 px-4">Артикул SKU / WB</th>
                <th className="py-3 px-4">Наименование</th>
                <th className="py-3 px-4">Селлер</th>
                <th className="py-3 px-4">Статус</th>
                <th className="py-3 px-4">Ячейка</th>
                <th className="py-3 px-4 text-right">Мотивация</th>
                <th className="py-3 px-4 text-center">Действия</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-zinc-400 font-medium">
                    Товары не найдены
                  </td>
                </tr>
              ) : (
                filteredItems.map(item => {
                  const ref = refProducts.find(r => r.id === item.referenceProductId);
                  const seller = sellers.find(s => s.id === item.sellerId);
                  const stateStyle = STATE_COLORS[item.currentState];

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition font-medium">
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900 text-xs">
                        {item.inventoryNumber}
                      </td>
                      <td className="py-3.5 px-4 font-mono">
                        <div className="font-bold text-indigo-600 text-xs">{ref?.sellerSku || '—'}</div>
                        <div className="text-[11px] text-slate-500">WB: {ref?.wbArticle || '—'}</div>
                      </td>
                      <td className="py-3.5 px-4 max-w-xs truncate text-xs text-slate-800">
                        {ref?.title || 'Без названия'}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-700 truncate">{seller?.name}</td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wide ${stateStyle.badge}`}
                        >
                          {STATE_NAMES[item.currentState]}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-xs text-slate-700">
                        {item.storageCell || '—'}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-emerald-600 text-right text-xs">
                        +{item.motivationAccumulated} ₽
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => onSelectItem(item.id)}
                            className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition"
                            title="Открыть в рабочем месте оператора"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setPrintItem({ item, ref })}
                            className="p-1.5 bg-indigo-50 hover:bg-indigo-600 text-indigo-600 hover:text-white rounded-lg transition"
                            title="Печать этикетки 58×40"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Summary */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600 font-mono">
          <span>Всего отображено: {filteredItems.length} из {items.length} единиц</span>
          <span>
            Суммарная мотивация выборки:{' '}
            <strong className="text-emerald-600 font-bold text-sm">
              {filteredItems.reduce((acc, i) => acc + (i.motivationAccumulated || 0), 0)} ₽
            </strong>
          </span>
        </div>
      </div>

      {printItem && (
        <BatchStickerPrintModal
          isOpen={true}
          onClose={() => setPrintItem(null)}
          items={[printItem]}
        />
      )}
    </div>
  );
};
