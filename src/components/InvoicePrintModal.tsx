import React from 'react';
import { Printer, X, Download, ShieldCheck } from 'lucide-react';
import { Invoice, Seller } from '../types';
import { PVZ_INFO } from '../constants';

interface InvoicePrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: Invoice;
  seller?: Seller;
}

export const InvoicePrintModal: React.FC<InvoicePrintModalProps> = ({
  isOpen,
  onClose,
  invoice,
  seller,
}) => {
  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden border border-slate-200">
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between no-print border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-slate-800 rounded-lg text-indigo-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold">Акт выполненных работ и счёт на оплату</h2>
              <div className="text-xs text-slate-400 font-mono">
                {invoice.number} от {new Date(invoice.createdAt).toLocaleDateString('ru-RU')}
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Printable Document Body */}
        <div className="flex-1 overflow-y-auto p-8 bg-white text-slate-900 font-sans space-y-6 printable-invoice-area">
          {/* Official Letterhead Header */}
          <div className="border-b-2 border-indigo-600 pb-5 flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="text-2xl font-black tracking-tight text-indigo-600 flex items-center gap-2">
                <span>{PVZ_INFO.name}</span>
                <span className="text-sm font-semibold text-slate-500 uppercase tracking-widest">
                  · {PVZ_INFO.brandTitle}
                </span>
              </div>
              <div className="text-xs font-bold text-slate-700 mt-1">{PVZ_INFO.legalName}</div>
              <div className="text-xs text-slate-600 font-mono mt-0.5">
                ИНН: {PVZ_INFO.inn} · ОГРНИП: {PVZ_INFO.ogrnip}
              </div>
              <div className="text-xs text-slate-600 mt-0.5">Адрес ПВЗ: {PVZ_INFO.address}</div>
            </div>

            <div className="text-right text-xs font-mono text-slate-600 space-y-0.5">
              <div>Банк: {PVZ_INFO.bank}</div>
              <div>БИК: {PVZ_INFO.bik}</div>
              <div>Р/с: {PVZ_INFO.account}</div>
              <div>К/с: {PVZ_INFO.corrAccount}</div>
            </div>
          </div>

          {/* Document Title */}
          <div className="text-center py-2 space-y-1">
            <h1 className="text-xl font-bold tracking-tight uppercase text-slate-900">
              Акт выполненных работ и счёт № {invoice.number}
            </h1>
            <div className="text-xs text-slate-600 font-semibold">
              от {new Date(invoice.createdAt).toLocaleDateString('ru-RU')} г. за период с{' '}
              {new Date(invoice.periodStart).toLocaleDateString('ru-RU')} по{' '}
              {new Date(invoice.periodEnd).toLocaleDateString('ru-RU')}
            </div>
          </div>

          {/* Parties */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div>
              <span className="font-bold text-slate-400 block uppercase text-[10px]">Исполнитель:</span>
              <div className="font-bold text-slate-900 text-sm mt-0.5">{PVZ_INFO.legalName}</div>
              <div className="text-slate-600">ИНН {PVZ_INFO.inn}, ОГРНИП {PVZ_INFO.ogrnip}</div>
              <div className="text-slate-600">{PVZ_INFO.address}</div>
            </div>

            <div>
              <span className="font-bold text-slate-400 block uppercase text-[10px]">Заказчик (Селлер):</span>
              <div className="font-bold text-slate-900 text-sm mt-0.5">{seller?.name || 'ООО «Селлер»'}</div>
              <div className="text-slate-600">ИНН: {seller?.inn || '—'} · Контакт: {seller?.contactPerson || '—'}</div>
              <div className="text-slate-600">{seller?.address || '—'}</div>
            </div>
          </div>

          {/* Detailed Items Table */}
          <table className="w-full text-left text-xs border-collapse border border-slate-200">
            <thead>
              <tr className="bg-slate-100 font-bold text-slate-900 border-b border-slate-200">
                <th className="p-2.5 border-r border-slate-200 w-10 text-center">№</th>
                <th className="p-2.5 border-r border-slate-200">Наименование услуги / операции фулфилмента</th>
                <th className="p-2.5 border-r border-slate-200 text-center w-16">Кол-во</th>
                <th className="p-2.5 border-r border-slate-200 text-right w-24">Цена, ₽</th>
                <th className="p-2.5 text-right w-28">Сумма, ₽</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {invoice.items.map((item, idx) => (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="p-2.5 border-r border-slate-200 text-center font-mono">{idx + 1}</td>
                  <td className="p-2.5 border-r border-slate-200">
                    <div className="font-medium text-slate-900">{item.description}</div>
                    {item.details && <div className="text-[10px] text-slate-500">{item.details}</div>}
                  </td>
                  <td className="p-2.5 border-r border-slate-200 text-center font-mono">{item.quantity}</td>
                  <td className="p-2.5 border-r border-slate-200 text-right font-mono">
                    {item.unitRate.toFixed(2)}
                  </td>
                  <td className="p-2.5 text-right font-mono font-bold text-slate-900">
                    {item.total.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-900 bg-slate-50 font-bold text-sm">
                <td colSpan={4} className="p-3 text-right text-slate-900">
                  Итого к оплате:
                </td>
                <td className="p-3 text-right font-mono text-base text-indigo-600 font-black">
                  {invoice.grandTotal.toLocaleString('ru-RU', { minimumFractionDigits: 2 })} ₽
                </td>
              </tr>
            </tfoot>
          </table>

          {/* Terms & Notes */}
          <div className="text-xs text-slate-600 space-y-1">
            <p>
              Всего оказано услуг на сумму:{' '}
              <strong className="text-slate-900">
                {invoice.grandTotal.toLocaleString('ru-RU', { minimumFractionDigits: 2 })} рублей.
              </strong>{' '}
              Без НДС (в связи с применением Исполнителем Упрощённой системы налогообложения).
            </p>
            <p className="text-[11px] text-slate-500 italic">
              Вышеперечисленные услуги выполнены полностью и в срок. Заказчик претензий по объёму, качеству и срокам оказания услуг не имеет.
            </p>
          </div>

          {/* Signature and Seal Blocks */}
          <div className="pt-8 grid grid-cols-2 gap-8 text-xs border-t border-slate-200">
            <div>
              <div className="font-bold text-slate-800 uppercase text-[10px]">От Исполнителя:</div>
              <div className="mt-8 border-b border-slate-400 pb-1 flex justify-between">
                <span>ИП Пузанова Т.Ю.</span>
                <span className="font-mono text-slate-400">/ ________________ /</span>
              </div>
              <div className="text-[10px] text-slate-400 mt-1">М.П. (при наличии)</div>
            </div>

            <div>
              <div className="font-bold text-slate-800 uppercase text-[10px]">От Заказчика:</div>
              <div className="mt-8 border-b border-slate-400 pb-1 flex justify-between">
                <span>{seller?.contactPerson || 'Представитель'}</span>
                <span className="font-mono text-slate-400">/ ________________ /</span>
              </div>
              <div className="text-[10px] text-slate-400 mt-1">М.П.</div>
            </div>
          </div>
        </div>

        {/* Modal Footer (Hidden on print) */}
        <div className="bg-white px-6 py-4 border-t border-slate-200 flex items-center justify-between no-print">
          <div className="text-xs text-slate-500 font-mono">
            Статус счёта: <strong>{invoice.status.toUpperCase()}</strong>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-200 font-semibold text-xs sm:text-sm text-slate-700 hover:bg-slate-50 transition"
            >
              Закрыть
            </button>
            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm rounded-lg flex items-center gap-2 shadow-xs transition"
            >
              <Printer className="w-4 h-4" />
              <span>Печать / Сохранить в PDF</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
