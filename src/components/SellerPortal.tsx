import React, { useState } from 'react';
import {
  Building2,
  Package,
  Clock,
  Receipt,
  Download,
  Search,
  Eye,
  CheckCircle2,
  AlertTriangle,
  Layers,
} from 'lucide-react';
import { InventoryItem, ReferenceProduct, Seller, Invoice, TariffRates } from '../types';
import { STATE_NAMES, STATE_COLORS, PVZ_INFO } from '../constants';
import { BillingView } from './BillingView';

interface SellerPortalProps {
  seller: Seller;
  items: InventoryItem[];
  refProducts: ReferenceProduct[];
  invoices: Invoice[];
  tariffs: TariffRates;
  onRefreshData: () => void;
  onLogout?: () => void;
}

export const SellerPortal: React.FC<SellerPortalProps> = ({
  seller,
  items,
  refProducts,
  invoices,
  tariffs,
  onRefreshData,
  onLogout,
}) => {
  const [activeTab, setActiveTab] = useState<'inventory' | 'billing'>('inventory');
  const [search, setSearch] = useState('');

  // Seller's items
  const sellerItems = items.filter(i => i.sellerId === seller.id);
  const sellerInvoices = invoices.filter(inv => inv.sellerId === seller.id);

  const filteredItems = sellerItems.filter(item => {
    const ref = refProducts.find(r => r.id === item.referenceProductId);
    const q = search.trim().toLowerCase();
    return (
      !q ||
      item.inventoryNumber.toLowerCase().includes(q) ||
      ref?.sellerSku.toLowerCase().includes(q) ||
      ref?.title.toLowerCase().includes(q) ||
      ref?.wbArticle?.toLowerCase().includes(q)
    );
  });

  const readyCount = sellerItems.filter(i => i.currentState === 'READY').length;
  const inProgressCount = sellerItems.filter(
    i => i.currentState === 'REGISTERED' || i.currentState === 'BRANDING' || i.currentState === 'PACKAGING'
  ).length;
  const shippedCount = sellerItems.filter(i => i.currentState === 'SHIPPED').length;
  const returnsCount = sellerItems.filter(i => i.currentState.startsWith('RETURN_')).length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Seller Header */}
      <div className="bg-slate-900 text-white p-6 sm:p-7 rounded-2xl shadow-xs flex flex-wrap items-center justify-between gap-6 border border-slate-800">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-indigo-400 uppercase tracking-wider">
            <Building2 className="w-4 h-4" />
            <span>Личный кабинет продавца</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold mt-1 text-white">{seller.name}</h1>
          <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-slate-300 mt-2">
            <span>ИНН: {seller.inn}</span>
            <span>Контакт: {seller.contactPerson || '—'}</span>
            {seller.rackRentalActive && (
              <span className="bg-indigo-500 text-white font-bold px-2 py-0.5 rounded">
                Стеллаж {seller.rentedRackCode || 'C'} (Аренда 6500 ₽/мес)
              </span>
            )}
          </div>
        </div>

        {onLogout && (
          <button
            onClick={onLogout}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-bold transition border border-slate-700 shadow-xs"
          >
            Выйти в общий режим
          </button>
        )}
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs text-left">
          <span className="text-xs text-slate-500 font-medium">Готово к заказу (READY)</span>
          <div className="text-2xl font-mono font-bold text-emerald-600 mt-1">{readyCount} шт.</div>
          <div className="text-[11px] text-slate-400 mt-0.5">На складе ПВЗ</div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs text-left">
          <span className="text-xs text-slate-500 font-medium">В обработке</span>
          <div className="text-2xl font-mono font-bold text-amber-600 mt-1">{inProgressCount} шт.</div>
          <div className="text-[11px] text-slate-400 mt-0.5">Приёмка, брендинг, упаковка</div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs text-left">
          <span className="text-xs text-slate-500 font-medium">Отгружено в WB</span>
          <div className="text-2xl font-mono font-bold text-slate-900 mt-1">{shippedCount} шт.</div>
          <div className="text-[11px] text-slate-400 mt-0.5">Заказы переданы в доставку</div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs text-left">
          <span className="text-xs text-slate-500 font-medium">Возвраты в обработке</span>
          <div className="text-2xl font-mono font-bold text-rose-600 mt-1">{returnsCount} шт.</div>
          <div className="text-[11px] text-slate-400 mt-0.5">Категории А / Б / В</div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white p-1.5 rounded-xl border border-slate-200 shadow-xs flex gap-2">
        <button
          onClick={() => setActiveTab('inventory')}
          className={`px-4 py-2 rounded-lg font-bold text-xs sm:text-sm flex items-center gap-2 transition ${
            activeTab === 'inventory'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>Остатки на складе ({sellerItems.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('billing')}
          className={`px-4 py-2 rounded-lg font-bold text-xs sm:text-sm flex items-center gap-2 transition ${
            activeTab === 'billing'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Receipt className="w-4 h-4" />
          <span>Счета и акты выполненных работ ({sellerInvoices.length})</span>
        </button>
      </div>

      {/* TAB 1: INVENTORY */}
      {activeTab === 'inventory' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="relative w-72">
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Поиск по артикулу, коду..."
                className="w-full text-xs sm:text-sm font-medium pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-indigo-500 focus:bg-white text-slate-900 transition"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            </div>

            <div className="text-xs text-slate-500 font-mono">
              Тариф хранения: {seller.rackRentalActive ? 'Аренда стеллажа C (6500 ₽/мес)' : '5 дней бесплатно, далее 15 ₽/сутки'}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
                  <th className="p-3">Инвентарный код</th>
                  <th className="p-3">Артикул SKU / WB</th>
                  <th className="p-3">Наименование товара</th>
                  <th className="p-3">Текущий статус</th>
                  <th className="p-3">Ячейка</th>
                  <th className="p-3">Дата приёмки</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredItems.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-400">
                      Товары не найдены
                    </td>
                  </tr>
                ) : (
                  filteredItems.map(item => {
                    const ref = refProducts.find(r => r.id === item.referenceProductId);
                    const stateStyle = STATE_COLORS[item.currentState];

                    return (
                      <tr key={item.id} className="hover:bg-slate-50 transition">
                        <td className="p-3 font-bold text-slate-900">{item.inventoryNumber}</td>
                        <td className="p-3">
                          <span className="font-bold text-indigo-600">{ref?.sellerSku || '—'}</span>
                          <span className="text-slate-400 block text-[10px]">WB: {ref?.wbArticle || '—'}</span>
                        </td>
                        <td className="p-3 font-sans text-xs text-slate-800">{ref?.title}</td>
                        <td className="p-3">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${stateStyle.badge}`}
                          >
                            {STATE_NAMES[item.currentState]}
                          </span>
                        </td>
                        <td className="p-3 font-bold text-slate-700">{item.storageCell || '—'}</td>
                        <td className="p-3 text-slate-500">
                          {new Date(item.createdAt).toLocaleDateString('ru-RU')}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: BILLING & INVOICES */}
      {activeTab === 'billing' && (
        <BillingView
          invoices={invoices}
          sellers={[seller]}
          items={items}
          tariffs={tariffs}
          onRefreshData={onRefreshData}
          isAdmin={false}
          activeSellerId={seller.id}
        />
      )}
    </div>
  );
};
