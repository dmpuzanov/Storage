import React from 'react';
import { History, X, User, Clock, ArrowRight, RotateCcw, AlertTriangle } from 'lucide-react';
import { InventoryItem, ReferenceProduct } from '../types';
import { STATE_NAMES, STATE_COLORS } from '../constants';

interface ItemLifecycleModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: InventoryItem;
  refProduct?: ReferenceProduct;
  onRollback: (itemId: string) => void;
}

export const ItemLifecycleModal: React.FC<ItemLifecycleModalProps> = ({
  isOpen,
  onClose,
  item,
  refProduct,
  onRollback,
}) => {
  if (!isOpen) return null;

  const canRollback = item.history.length > 1;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden border border-slate-200">
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-slate-800 rounded-lg text-indigo-400">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold">Хронология операций (OperationLog)</h2>
              <div className="font-mono text-xs text-slate-400">
                Код: {item.inventoryNumber} · SKU: {refProduct?.sellerSku || '—'}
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

        {/* Info Banner */}
        <div className="bg-slate-50 px-6 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between text-xs text-slate-700">
          <div>
            Накопленная мотивация за единицу:{' '}
            <strong className="font-mono text-sm text-indigo-600 font-bold">
              {item.motivationAccumulated} ₽
            </strong>
          </div>
          <div>
            Текущий статус:{' '}
            <span
              className={`px-2 py-0.5 rounded font-bold uppercase text-[11px] ${
                STATE_COLORS[item.currentState].badge
              }`}
            >
              {STATE_NAMES[item.currentState]}
            </span>
          </div>
        </div>

        {/* Timeline list */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50">
          {item.history.map((log, idx) => {
            const isLatest = idx === 0;
            return (
              <div
                key={log.id}
                className={`relative pl-8 pb-4 border-l-2 ${
                  isLatest ? 'border-indigo-600' : 'border-slate-200'
                } last:border-transparent last:pb-0`}
              >
                {/* Timeline dot */}
                <div
                  className={`absolute -left-[9px] top-0 w-4 h-4 rounded-full border-2 border-white ${
                    isLatest ? 'bg-indigo-600 shadow-sm ring-2 ring-indigo-500/20' : 'bg-slate-300'
                  }`}
                />

                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-bold px-2.5 py-1 rounded uppercase tracking-wide ${
                        STATE_COLORS[log.state]?.badge || 'bg-slate-100 text-slate-800'
                      }`}
                    >
                      {log.stateName}
                    </span>
                    <span className="font-mono text-xs text-slate-400 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {new Date(log.timestamp).toLocaleString('ru-RU')}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-600 border-t border-slate-100 pt-2">
                    <div className="flex items-center gap-1.5 font-medium text-slate-800">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      {log.operatorName || 'Оператор'}
                    </div>

                    <div className="font-mono font-bold text-emerald-600">
                      {log.motivationCost > 0 ? `+${log.motivationCost} ₽` : log.motivationCost < 0 ? `${log.motivationCost} ₽` : '0 ₽'}
                    </div>
                  </div>

                  {log.details && Object.keys(log.details).length > 0 && (
                    <div className="text-xs text-slate-500 bg-slate-50 p-2 rounded border border-slate-200 font-mono space-y-0.5">
                      {log.details.cell && <div>Ячейка: {log.details.cell}</div>}
                      {log.details.orderNumber && <div>Заказ WB: {log.details.orderNumber}</div>}
                      {log.details.wbBarcode && <div>ШК WB: {log.details.wbBarcode}</div>}
                      {log.details.returnReason && <div>Причина возврата: {log.details.returnReason}</div>}
                      {log.details.returnCategory && <div>Категория возврата: {log.details.returnCategory}</div>}
                      {log.details.rollbackNote && <div className="text-amber-700 font-semibold">{log.details.rollbackNote}</div>}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer with Rollback Option */}
        <div className="bg-white px-6 py-4 border-t border-slate-200 flex items-center justify-between">
          <div>
            {canRollback && (
              <button
                type="button"
                onClick={() => {
                  if (confirm('Отменить последнее действие и вернуть товар в предыдущее состояние?')) {
                    onRollback(item.id);
                    onClose();
                  }
                }}
                className="px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold rounded-lg border border-amber-200 flex items-center gap-1.5 transition"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Отменить последнее действие</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm rounded-lg transition shadow-xs"
          >
            Закрыть
          </button>
        </div>
      </div>
    </div>
  );
};
