import React, { useState } from 'react';
import {
  Receipt,
  Plus,
  Printer,
  CheckCircle2,
  Clock,
  Send,
  Calendar,
  Layers,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import { Invoice, Seller, InventoryItem, TariffRates } from '../types';
import { storageService } from '../services/storageService';
import { InvoicePrintModal } from './InvoicePrintModal';

interface BillingViewProps {
  invoices: Invoice[];
  sellers: Seller[];
  items: InventoryItem[];
  tariffs: TariffRates;
  onRefreshData: () => void;
  isAdmin: boolean;
  activeSellerId?: string; // If viewed by a seller
}

export const BillingView: React.FC<BillingViewProps> = ({
  invoices,
  sellers,
  items,
  tariffs,
  onRefreshData,
  isAdmin,
  activeSellerId,
}) => {
  const [selectedSellerFilter, setSelectedSellerFilter] = useState<string>(activeSellerId || 'all');
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
  const [activePrintInvoice, setActivePrintInvoice] = useState<Invoice | null>(null);

  // Generation Wizard Form state
  const [genSellerId, setGenSellerId] = useState(sellers[0]?.id || '');
  const [genStart, setGenStart] = useState('2026-08-01');
  const [genEnd, setGenEnd] = useState('2026-08-25');
  const [markupCoef, setMarkupCoef] = useState(tariffs.billingMarkupCoefficient || 2.5);

  const filteredInvoices = invoices.filter(inv => {
    if (activeSellerId) return inv.sellerId === activeSellerId;
    if (selectedSellerFilter !== 'all') return inv.sellerId === selectedSellerFilter;
    return true;
  });

  const handleUpdateStatus = async (invoice: Invoice, newStatus: 'draft' | 'issued' | 'paid') => {
    invoice.status = newStatus;
    if (newStatus === 'issued') invoice.issuedAt = new Date().toISOString();
    if (newStatus === 'paid') invoice.paidAt = new Date().toISOString();
    await storageService.saveInvoice(invoice);
    onRefreshData();
  };

  const handleGenerateInvoice = async () => {
    const seller = sellers.find(s => s.id === genSellerId);
    if (!seller) return;

    // Filter items and logs for this seller in date range
    const sellerItems = items.filter(i => i.sellerId === genSellerId);
    let totalMotivation = 0;
    let intakeCount = 0;
    let brandingCount = 0;
    let packagingCount = 0;
    let shippingCount = 0;
    let returnsCount = 0;

    sellerItems.forEach(item => {
      item.history.forEach(log => {
        totalMotivation += log.motivationCost || 0;
        if (log.state === 'REGISTERED') intakeCount++;
        if (log.state === 'BRANDING') brandingCount++;
        if (log.state === 'PACKAGING') packagingCount++;
        if (log.state === 'SHIPPED') shippingCount++;
        if (log.state.startsWith('RETURN_')) returnsCount++;
      });
    });

    const operationsFulfillmentCost = totalMotivation * markupCoef;

    // Compute storage fees
    let totalStorageFee = 0;
    if (!seller.rackRentalActive) {
      for (const item of sellerItems) {
        const fee = await storageService.calculateStorageFee(item);
        totalStorageFee += fee.totalFee;
      }
    }

    const rackRentalCost = seller.rackRentalActive ? tariffs.storage.rackMonthlyRental : 0;
    const grandTotal = operationsFulfillmentCost + totalStorageFee + rackRentalCost;

    const newInvoice: Invoice = {
      id: `inv-${Date.now()}`,
      number: `СЧ-2026/08-${Math.floor(10 + Math.random() * 90)}`,
      sellerId: genSellerId,
      periodStart: genStart,
      periodEnd: genEnd,
      status: 'draft',
      createdAt: new Date().toISOString(),
      markupCoefficient: markupCoef,
      items: [
        {
          id: `item-op-intake`,
          description: `Приёмка и учёт товаров (${intakeCount} шт)`,
          type: 'operation',
          quantity: intakeCount || 1,
          unitRate: intakeCount ? ((intakeCount * 2 * markupCoef) / intakeCount) : 5,
          total: intakeCount * 2 * markupCoef,
        },
        {
          id: `item-op-pack`,
          description: `Упаковка и брендирование товаров (${packagingCount} шт)`,
          type: 'operation',
          quantity: packagingCount || 1,
          unitRate: packagingCount ? ((packagingCount * 20 * markupCoef) / packagingCount) : 50,
          total: packagingCount * 20 * markupCoef,
        },
        {
          id: `item-op-ship`,
          description: `Сборка под заказ WB и отгрузка (${shippingCount} шт)`,
          type: 'operation',
          quantity: shippingCount || 1,
          unitRate: shippingCount ? ((shippingCount * 2 * markupCoef) / shippingCount) : 5,
          total: shippingCount * 2 * markupCoef,
        },
        ...(seller.rackRentalActive
          ? [
              {
                id: `item-rack-rental`,
                description: `Аренда стеллажа ${seller.rentedRackCode || 'C'} (24 ячейки) за месяц`,
                type: 'rack_rental' as const,
                quantity: 1,
                unitRate: tariffs.storage.rackMonthlyRental,
                total: tariffs.storage.rackMonthlyRental,
                details: 'Абонентская плата 6500 ₽/мес. Посуточное хранение не начисляется.',
              },
            ]
          : [
              {
                id: `item-storage-daily`,
                description: `Платное хранение на складе (>5 бесплатных дней)`,
                type: 'storage' as const,
                quantity: Math.round(totalStorageFee / 15) || 1,
                unitRate: 15,
                total: totalStorageFee,
                details: '15 ₽/сутки за занятую ячейку 40 л',
              },
            ]),
      ],
      totalOperationsMotivation: totalMotivation,
      totalOperationsCost: operationsFulfillmentCost,
      totalStorageCost: totalStorageFee,
      rackRentalCost,
      additionalServicesCost: 0,
      grandTotal,
      notes: `Акт и счёт за период с ${new Date(genStart).toLocaleDateString('ru-RU')} по ${new Date(genEnd).toLocaleDateString('ru-RU')}. НДС не облагается (УСН).`,
    };

    await storageService.saveInvoice(newInvoice);
    setIsGenerateModalOpen(false);
    onRefreshData();
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-indigo-50 rounded-lg text-indigo-600">
            <Receipt className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Биллинг и счета селлерам</h2>
            <p className="text-xs text-slate-500">
              Формирование актов выполненных работ (мотивация × коэфф {tariffs.billingMarkupCoefficient} + хранение)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {!activeSellerId && (
            <select
              value={selectedSellerFilter}
              onChange={e => setSelectedSellerFilter(e.target.value)}
              className="text-xs sm:text-sm font-semibold px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:border-indigo-500 outline-none text-slate-900"
            >
              <option value="all">Все селлеры ({sellers.length})</option>
              {sellers.map(s => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          )}

          {isAdmin && (
            <button
              onClick={() => setIsGenerateModalOpen(true)}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg flex items-center gap-2 shadow-xs transition text-xs sm:text-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Сформировать счёт</span>
            </button>
          )}
        </div>
      </div>

      {/* Invoices List Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredInvoices.map(invoice => {
          const seller = sellers.find(s => s.id === invoice.sellerId);
          const isDraft = invoice.status === 'draft';
          const isIssued = invoice.status === 'issued';
          const isPaid = invoice.status === 'paid';

          return (
            <div
              key={invoice.id}
              className="bg-white rounded-xl border border-slate-200 hover:border-indigo-400 shadow-xs hover:shadow-sm transition p-5 flex flex-col justify-between space-y-4 text-left"
            >
              <div>
                <div className="flex items-start justify-between">
                  <span className="font-mono font-bold text-sm text-slate-900">
                    {invoice.number}
                  </span>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wide ${
                      isPaid
                        ? 'bg-emerald-100 text-emerald-800'
                        : isIssued
                        ? 'bg-amber-100 text-amber-900'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {isPaid ? 'Оплачен' : isIssued ? 'Выставлен' : 'Черновик'}
                  </span>
                </div>

                <div className="font-bold text-sm text-slate-900 mt-2">{seller?.name}</div>
                <div className="text-xs text-slate-500 font-mono">ИНН: {seller?.inn}</div>

                <div className="text-xs text-slate-600 mt-3 bg-slate-50 p-2.5 rounded-lg border border-slate-100 space-y-1">
                  <div>
                    Период:{' '}
                    <strong>
                      {new Date(invoice.periodStart).toLocaleDateString('ru-RU')} —{' '}
                      {new Date(invoice.periodEnd).toLocaleDateString('ru-RU')}
                    </strong>
                  </div>
                  <div>
                    Операции (с наценкой):{' '}
                    <strong>{invoice.totalOperationsCost.toLocaleString('ru-RU')} ₽</strong>
                  </div>
                  {invoice.rackRentalCost > 0 ? (
                    <div>
                      Аренда стеллажа: <strong>{invoice.rackRentalCost.toLocaleString('ru-RU')} ₽</strong>
                    </div>
                  ) : (
                    <div>
                      Платное хранение: <strong>{invoice.totalStorageCost.toLocaleString('ru-RU')} ₽</strong>
                    </div>
                  )}
                </div>
              </div>

              {/* Total & Action Buttons */}
              <div className="border-t border-slate-100 pt-3 space-y-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-semibold text-slate-500">Итого к оплате:</span>
                  <span className="font-mono text-lg font-bold text-indigo-600">
                    {invoice.grandTotal.toLocaleString('ru-RU', { minimumFractionDigits: 2 })} ₽
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setActivePrintInvoice(invoice)}
                    className="flex-1 py-2 bg-white hover:bg-slate-50 border border-slate-200 font-bold text-xs text-slate-700 rounded-lg flex items-center justify-center gap-1.5 transition shadow-xs"
                  >
                    <Printer className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Просмотр и печать</span>
                  </button>

                  {isAdmin && isDraft && (
                    <button
                      onClick={() => handleUpdateStatus(invoice, 'issued')}
                      className="py-2 px-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg flex items-center gap-1 transition"
                      title="Выставить счёт селлеру"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Выставить</span>
                    </button>
                  )}

                  {isAdmin && isIssued && (
                    <button
                      onClick={() => handleUpdateStatus(invoice, 'paid')}
                      className="py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg flex items-center gap-1 transition"
                      title="Отметить как оплаченный"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Оплачен</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Generation Modal */}
      {isGenerateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full overflow-hidden border border-slate-200">
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
              <h3 className="font-bold text-base flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-400" />
                Формирование счёта за период
              </h3>
              <button
                onClick={() => setIsGenerateModalOpen(false)}
                className="text-slate-400 hover:text-white font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-5 space-y-4 bg-slate-50">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Селлер *</label>
                <select
                  value={genSellerId}
                  onChange={e => setGenSellerId(e.target.value)}
                  className="w-full text-xs sm:text-sm font-semibold px-3 py-2 bg-white border border-slate-200 rounded-lg outline-none text-slate-900 focus:border-indigo-500"
                >
                  {sellers.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.name} (ИНН {s.inn}) {s.rackRentalActive ? '· Аренда стеллажа C' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Начало периода</label>
                  <input
                    type="date"
                    value={genStart}
                    onChange={e => setGenStart(e.target.value)}
                    className="w-full text-xs sm:text-sm px-3 py-2 bg-white border border-slate-200 rounded-lg outline-none text-slate-900 focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Конец периода</label>
                  <input
                    type="date"
                    value={genEnd}
                    onChange={e => setGenEnd(e.target.value)}
                    className="w-full text-xs sm:text-sm px-3 py-2 bg-white border border-slate-200 rounded-lg outline-none text-slate-900 focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Коэффициент наценки на операции (маржа фулфилмента)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={markupCoef}
                  onChange={e => setMarkupCoef(parseFloat(e.target.value) || 2.5)}
                  className="w-full text-xs sm:text-sm font-mono font-bold px-3 py-2 bg-white border border-slate-200 rounded-lg outline-none text-slate-900 focus:border-indigo-500"
                />
                <div className="text-[11px] text-slate-500 mt-1">
                  По умолчанию: 2.5 (тариф селлера = мотивация оператора × 2.5)
                </div>
              </div>
            </div>

            <div className="bg-white p-4 border-t border-slate-200 flex justify-end gap-2.5">
              <button
                onClick={() => setIsGenerateModalOpen(false)}
                className="px-4 py-2 border border-slate-200 rounded-lg font-semibold text-xs sm:text-sm text-slate-700 hover:bg-slate-50 transition"
              >
                Отмена
              </button>
              <button
                onClick={handleGenerateInvoice}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm rounded-lg shadow-xs transition"
              >
                Рассчитать и создать
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Invoice Print Modal */}
      {activePrintInvoice && (
        <InvoicePrintModal
          isOpen={true}
          onClose={() => setActivePrintInvoice(null)}
          invoice={activePrintInvoice}
          seller={sellers.find(s => s.id === activePrintInvoice.sellerId)}
        />
      )}
    </div>
  );
};
