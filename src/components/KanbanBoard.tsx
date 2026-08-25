import React, { useState } from 'react';
import { InventoryItem, ReferenceProduct, Seller, ItemState } from '../types';
import { STATE_NAMES, STATE_COLORS, canTransition } from '../constants';
import { storageService } from '../services/storageService';
import { ArrowRight, Tag, Box, CheckCircle, Truck, RotateCw, Filter, Search } from 'lucide-react';

interface KanbanBoardProps {
  items: InventoryItem[];
  refProducts: ReferenceProduct[];
  sellers: Seller[];
  onSelectItem: (id: string) => void;
  onRefreshData: () => void;
}

const KANBAN_COLUMNS: ItemState[] = [
  'REGISTERED',
  'BRANDING',
  'PACKAGING',
  'READY',
  'SHIPPED',
  'RETURN_INTAKE',
  'RETURN_A',
  'RETURN_B',
  'RETURN_C',
];

export const KanbanBoard: React.FC<KanbanBoardProps> = ({
  items,
  refProducts,
  sellers,
  onSelectItem,
  onRefreshData,
}) => {
  const [selectedSellerId, setSelectedSellerId] = useState<string>('all');
  const [search, setSearch] = useState('');

  const filteredItems = items.filter(item => {
    if (selectedSellerId !== 'all' && item.sellerId !== selectedSellerId) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const ref = refProducts.find(r => r.id === item.referenceProductId);
      return (
        item.inventoryNumber.toLowerCase().includes(q) ||
        ref?.sellerSku.toLowerCase().includes(q) ||
        ref?.title.toLowerCase().includes(q) ||
        item.storageCell?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleQuickAdvance = async (item: InventoryItem, nextState: ItemState, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await storageService.advanceItemState(item.id, nextState);
      onRefreshData();
    } catch (err: any) {
      alert(err.message || 'Ошибка смены статуса');
    }
  };

  return (
    <div className="space-y-4">
      {/* Controls Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-700">
            <Filter className="w-4 h-4 text-indigo-600" />
            <span>Селлер:</span>
          </div>
          <select
            value={selectedSellerId}
            onChange={e => setSelectedSellerId(e.target.value)}
            className="text-xs sm:text-sm font-semibold px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg focus:border-indigo-500 outline-none text-slate-900"
          >
            <option value="all">Все селлеры ({sellers.length})</option>
            {sellers.map(s => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="relative w-72">
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Поиск по доске..."
            className="w-full text-xs sm:text-sm font-medium pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg focus:border-indigo-500 outline-none text-slate-900 placeholder:text-slate-400"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2" />
        </div>
      </div>

      {/* Kanban Horizontal Scroll Container */}
      <div className="flex gap-3.5 overflow-x-auto pb-6 pt-1 min-h-[calc(100vh-270px)]">
        {KANBAN_COLUMNS.map(state => {
          const colItems = filteredItems.filter(i => i.currentState === state);
          const stateStyle = STATE_COLORS[state];

          return (
            <div
              key={state}
              className="w-72 flex-shrink-0 bg-slate-100/90 rounded-xl border border-slate-200/80 flex flex-col max-h-[calc(100vh-280px)] overflow-hidden shadow-xs"
            >
              {/* Column Header */}
              <div className="p-3 bg-white border-b border-slate-200 flex items-center justify-between">
                <span className={`text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${stateStyle.badge}`}>
                  {STATE_NAMES[state]}
                </span>
                <span className="font-mono text-xs font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
                  {colItems.length}
                </span>
              </div>

              {/* Column Items Scroll */}
              <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
                {colItems.length === 0 ? (
                  <div className="text-center py-10 text-xs text-slate-400 font-medium">
                    Нет товаров
                  </div>
                ) : (
                  colItems.map(item => {
                    const ref = refProducts.find(r => r.id === item.referenceProductId);
                    const seller = sellers.find(s => s.id === item.sellerId);

                    return (
                      <div
                        key={item.id}
                        onClick={() => onSelectItem(item.id)}
                        className="bg-white p-3 rounded-lg border border-slate-200 hover:border-indigo-400 shadow-xs hover:shadow-sm transition cursor-pointer space-y-1.5 text-left group"
                      >
                        <div className="flex items-start justify-between gap-1">
                          <span className="font-mono font-bold text-xs text-slate-900">
                            {item.inventoryNumber}
                          </span>
                          <span className="font-mono font-bold text-[11px] text-indigo-600">
                            {item.storageCell || '—'}
                          </span>
                        </div>

                        <div className="font-bold text-xs text-slate-800 truncate">
                          {ref?.sellerSku || '—'}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">{ref?.title}</div>

                        <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-100 font-mono">
                          <span className="truncate">{seller?.name}</span>
                          <span className="font-bold text-emerald-600">+{item.motivationAccumulated} ₽</span>
                        </div>

                        {/* Quick action buttons per state */}
                        {state === 'REGISTERED' && (
                          <button
                            onClick={e => handleQuickAdvance(item, item.brandingRequired ? 'BRANDING' : 'PACKAGING', e)}
                            className="w-full mt-1 py-1 bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold rounded-md flex items-center justify-center gap-1 transition"
                          >
                            <span>{item.brandingRequired ? 'Брендинг' : 'Упаковка'}</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        )}

                        {state === 'BRANDING' && (
                          <button
                            onClick={e => handleQuickAdvance(item, 'PACKAGING', e)}
                            className="w-full mt-1 py-1 bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold rounded-md flex items-center justify-center gap-1 transition"
                          >
                            <span>Упаковка</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        )}

                        {state === 'PACKAGING' && (
                          <button
                            onClick={e => handleQuickAdvance(item, 'READY', e)}
                            className="w-full mt-1 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold rounded-md flex items-center justify-center gap-1 transition"
                          >
                            <span>Готов к отгрузке</span>
                            <CheckCircle className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
