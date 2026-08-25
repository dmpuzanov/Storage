import React, { useState } from 'react';
import {
  BarChart3,
  Users,
  Grid,
  TrendingUp,
  RotateCw,
  AlertTriangle,
  History,
  Printer,
  Download,
  Calendar,
  CheckCircle2,
} from 'lucide-react';
import { InventoryItem, ReferenceProduct, Seller, User, StorageCell, AuditLog } from '../types';
import { STATE_NAMES, STATE_COLORS, PVZ_INFO } from '../constants';

interface ReportsViewProps {
  items: InventoryItem[];
  refProducts: ReferenceProduct[];
  sellers: Seller[];
  users: User[];
  storageCells: StorageCell[];
  auditLogs: AuditLog[];
  currentUser: User;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  items,
  refProducts,
  sellers,
  users,
  storageCells,
  auditLogs,
  currentUser,
}) => {
  const [activeTab, setActiveTab] = useState<'shift' | 'cells' | 'turnover' | 'returns' | 'overdue' | 'audit'>('shift');
  const [selectedOperatorId, setSelectedOperatorId] = useState<string>(
    currentUser.role === 'operator' ? currentUser.id : users.find(u => u.role === 'operator')?.id || 'user-op1'
  );

  const selectedOperator = users.find(u => u.id === selectedOperatorId) || currentUser;

  // Calculate shift breakdown for selected operator
  const operatorLogs = items.flatMap(i => i.history).filter(log => log.operatorId === selectedOperatorId);

  const shiftStats = {
    intakeCount: operatorLogs.filter(l => l.state === 'REGISTERED' && l.motivationCost > 0).length,
    intakeSum: operatorLogs.filter(l => l.state === 'REGISTERED' && l.motivationCost > 0).reduce((a, b) => a + b.motivationCost, 0),

    brandingCount: operatorLogs.filter(l => l.state === 'BRANDING').length,
    brandingSum: operatorLogs.filter(l => l.state === 'BRANDING').reduce((a, b) => a + b.motivationCost, 0),

    packagingCount: operatorLogs.filter(l => l.state === 'PACKAGING').length,
    packagingSum: operatorLogs.filter(l => l.state === 'PACKAGING').reduce((a, b) => a + b.motivationCost, 0),

    shippingCount: operatorLogs.filter(l => l.state === 'SHIPPED').length,
    shippingSum: operatorLogs.filter(l => l.state === 'SHIPPED').reduce((a, b) => a + b.motivationCost, 0),

    retIntakeCount: operatorLogs.filter(l => l.state === 'RETURN_INTAKE').length,
    retIntakeSum: operatorLogs.filter(l => l.state === 'RETURN_INTAKE').reduce((a, b) => a + b.motivationCost, 0),

    inspectionCount: operatorLogs.filter(l => l.state === 'RETURN_A' || l.state === 'RETURN_B' || l.state === 'RETURN_C').length,
    inspectionSum: operatorLogs.filter(l => l.state === 'RETURN_A' || l.state === 'RETURN_B' || l.state === 'RETURN_C').reduce((a, b) => a + b.motivationCost, 0),

    repairCount: operatorLogs.filter(l => l.details?.repairNotes).length,
    repairSum: operatorLogs.filter(l => l.details?.repairNotes).reduce((a, b) => a + b.motivationCost, 0),
  };

  const totalShiftOps =
    shiftStats.intakeCount +
    shiftStats.brandingCount +
    shiftStats.packagingCount +
    shiftStats.shippingCount +
    shiftStats.retIntakeCount +
    shiftStats.inspectionCount +
    shiftStats.repairCount;

  const totalShiftSum =
    shiftStats.intakeSum +
    shiftStats.brandingSum +
    shiftStats.packagingSum +
    shiftStats.shippingSum +
    shiftStats.retIntakeSum +
    shiftStats.inspectionSum +
    shiftStats.repairSum;

  // Warehouse occupancy metrics
  const rackStats = ['A', 'B', 'C', 'D'].map(rack => {
    const rackCells = storageCells.filter(c => c.rackCode === rack);
    const occupied = rackCells.filter(c => c.occupiedVolumeLiters > 0).length;
    const isRented = rack === 'C';
    return {
      rack,
      total: 24,
      occupied,
      free: 24 - occupied,
      isRented,
      sellerName: isRented ? 'ООО «ТканиМосква»' : undefined,
    };
  });

  // Overdue items (>30 days)
  const overdueItems = items.filter(i => {
    if (!i.storageEnteredAt || i.currentState === 'SHIPPED' || i.currentState === 'RETURN_C') return false;
    const days = Math.floor((Date.now() - new Date(i.storageEnteredAt).getTime()) / (1000 * 60 * 60 * 24));
    return days >= 30;
  });

  // Returns breakdown
  const returnItems = items.filter(i => i.currentState.startsWith('RETURN_'));
  const catA = returnItems.filter(i => i.currentState === 'RETURN_A' || i.returnCategory === 'A').length;
  const catB = returnItems.filter(i => i.currentState === 'RETURN_B' || i.returnCategory === 'B').length;
  const catC = returnItems.filter(i => i.currentState === 'RETURN_C' || i.returnCategory === 'C').length;

  return (
    <div className="space-y-6">
      {/* Top Nav Tabs */}
      <div className="bg-white p-2 rounded-xl border border-slate-200 shadow-xs flex flex-wrap gap-1.5">
        {[
          { id: 'shift', label: 'Выработка оператора', icon: Users },
          { id: 'cells', label: 'Занятость ячеек склада', icon: Grid },
          { id: 'turnover', label: 'Движение товаров', icon: TrendingUp },
          { id: 'returns', label: 'Возвраты (А/Б/В)', icon: RotateCw },
          { id: 'overdue', label: `Просрочка (${overdueItems.length})`, icon: AlertTriangle },
          ...(currentUser.role === 'admin' ? [{ id: 'audit', label: 'Журнал аудита', icon: History }] : []),
        ].map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3.5 py-2 rounded-lg font-bold text-xs sm:text-sm flex items-center gap-2 transition ${
                activeTab === tab.id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: SHIFT REPORT */}
      {activeTab === 'shift' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 sm:p-8 space-y-6 max-w-4xl mx-auto">
          {/* Header Controls */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900 uppercase">
                Выработка оператора за смену
              </h3>
              <p className="text-xs text-slate-500 font-mono mt-0.5">
                Пункт выдачи заказов: {PVZ_INFO.address}
              </p>
            </div>

            <div className="flex items-center gap-3">
              {currentUser.role === 'admin' && (
                <select
                  value={selectedOperatorId}
                  onChange={e => setSelectedOperatorId(e.target.value)}
                  className="text-xs font-bold px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none text-slate-900 focus:border-indigo-500"
                >
                  {users
                    .filter(u => u.role === 'operator' || u.role === 'admin')
                    .map(u => (
                      <option key={u.id} value={u.id}>
                        {u.displayName} ({u.role})
                      </option>
                    ))}
                </select>
              )}

              <button
                onClick={() => window.print()}
                className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg flex items-center gap-1.5 transition"
              >
                <Printer className="w-4 h-4 text-indigo-600" />
                <span>Печать</span>
              </button>
            </div>
          </div>

          {/* Shift Metadata Box */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div>
              <div className="text-slate-700">Оператор: <strong className="text-slate-900">{selectedOperator.displayName}</strong></div>
              <div className="mt-1 text-slate-700">Идентификатор: <strong className="text-slate-900">{selectedOperator.id}</strong></div>
            </div>
            <div>
              <div className="text-slate-700">Дата отчёта: <strong className="text-slate-900">{new Date().toLocaleDateString('ru-RU')}</strong></div>
              <div className="mt-1 text-slate-700">Время смены: <strong className="text-slate-900">09:00 – 21:00 (Активна)</strong></div>
            </div>
          </div>

          {/* Table of operations */}
          <table className="w-full text-left text-xs font-mono border-collapse border border-slate-200">
            <thead>
              <tr className="bg-slate-900 text-white font-bold">
                <th className="p-3 border-r border-slate-800">Технологическая операция</th>
                <th className="p-3 border-r border-slate-800 text-center w-24">Кол-во</th>
                <th className="p-3 text-right w-36">Сумма мотивации, ₽</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              <tr className="hover:bg-slate-50">
                <td className="p-3 border-r border-slate-200 font-sans font-medium text-slate-800">Приёмка и учёт товара</td>
                <td className="p-3 border-r border-slate-200 text-center font-bold text-slate-900">{shiftStats.intakeCount}</td>
                <td className="p-3 text-right font-bold text-slate-900">{shiftStats.intakeSum.toFixed(2)}</td>
              </tr>
              <tr className="hover:bg-slate-50">
                <td className="p-3 border-r border-slate-200 font-sans font-medium text-slate-800">Брендирование товара</td>
                <td className="p-3 border-r border-slate-200 text-center font-bold text-slate-900">{shiftStats.brandingCount}</td>
                <td className="p-3 text-right font-bold text-slate-900">{shiftStats.brandingSum.toFixed(2)}</td>
              </tr>
              <tr className="hover:bg-slate-50">
                <td className="p-3 border-r border-slate-200 font-sans font-medium text-slate-800">Упаковка и размещение</td>
                <td className="p-3 border-r border-slate-200 text-center font-bold text-slate-900">{shiftStats.packagingCount}</td>
                <td className="p-3 text-right font-bold text-slate-900">{shiftStats.packagingSum.toFixed(2)}</td>
              </tr>
              <tr className="hover:bg-slate-50">
                <td className="p-3 border-r border-slate-200 font-sans font-medium text-slate-800">Сборка и стикерование под заказ WB</td>
                <td className="p-3 border-r border-slate-200 text-center font-bold text-slate-900">{shiftStats.shippingCount}</td>
                <td className="p-3 text-right font-bold text-slate-900">{shiftStats.shippingSum.toFixed(2)}</td>
              </tr>
              <tr className="hover:bg-slate-50">
                <td className="p-3 border-r border-slate-200 font-sans font-medium text-slate-800">Приёмка возвратов WB</td>
                <td className="p-3 border-r border-slate-200 text-center font-bold text-slate-900">{shiftStats.retIntakeCount}</td>
                <td className="p-3 text-right font-bold text-slate-900">{shiftStats.retIntakeSum.toFixed(2)}</td>
              </tr>
              <tr className="hover:bg-slate-50">
                <td className="p-3 border-r border-slate-200 font-sans font-medium text-slate-800">Проверка и сортировка возвратов (А/Б/В)</td>
                <td className="p-3 border-r border-slate-200 text-center font-bold text-slate-900">{shiftStats.inspectionCount}</td>
                <td className="p-3 text-right font-bold text-slate-900">{shiftStats.inspectionSum.toFixed(2)}</td>
              </tr>
              <tr className="hover:bg-slate-50">
                <td className="p-3 border-r border-slate-200 font-sans font-medium text-slate-800">Восстановление (ремонт)</td>
                <td className="p-3 border-r border-slate-200 text-center font-bold text-slate-900">{shiftStats.repairCount}</td>
                <td className="p-3 text-right font-bold text-slate-900">{shiftStats.repairSum.toFixed(2)}</td>
              </tr>
            </tbody>
            <tfoot>
              <tr className="bg-slate-100 font-bold text-sm border-t-2 border-slate-800">
                <td className="p-3.5 border-r border-slate-200 uppercase font-sans text-slate-900">ИТОГО за смену:</td>
                <td className="p-3.5 border-r border-slate-200 text-center text-slate-900">{totalShiftOps}</td>
                <td className="p-3.5 text-right text-emerald-600 text-base font-bold">
                  +{totalShiftSum.toFixed(2)} ₽
                </td>
              </tr>
            </tfoot>
          </table>

          {/* Signatures */}
          <div className="grid grid-cols-2 gap-8 pt-6 text-xs font-mono text-slate-600">
            <div>
              <span>Подпись оператора: ________________ / {selectedOperator.displayName}</span>
            </div>
            <div>
              <span>Подпись администратора: ________________ / ИП Пузанова Т.Ю.</span>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: WAREHOUSE MAP */}
      {activeTab === 'cells' && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Карта занятости склада (4 стеллажа · 96 ячеек по 40 л)
                </h3>
                <p className="text-xs text-slate-500">
                  Правило однородности: 1 SKU на ячейку · Макс 40 л
                </p>
              </div>

              {/* Legend */}
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="flex items-center gap-1.5 text-slate-700">
                  <span className="w-3 h-3 rounded bg-emerald-500"></span> Свободно
                </span>
                <span className="flex items-center gap-1.5 text-slate-700">
                  <span className="w-3 h-3 rounded bg-blue-500"></span> Бесплатное (&le;5 дн)
                </span>
                <span className="flex items-center gap-1.5 text-slate-700">
                  <span className="w-3 h-3 rounded bg-amber-500"></span> Платное (&gt;5 дн)
                </span>
                <span className="flex items-center gap-1.5 text-slate-700">
                  <span className="w-3 h-3 rounded bg-indigo-500"></span> Аренда стеллажа
                </span>
                <span className="flex items-center gap-1.5 text-slate-700">
                  <span className="w-3 h-3 rounded bg-red-500"></span> Просрочка (&gt;30 дн)
                </span>
              </div>
            </div>

            {/* Racks Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 pt-2">
              {['A', 'B', 'C', 'D'].map(rack => {
                const rackCells = storageCells.filter(c => c.rackCode === rack);
                const isRented = rack === 'C';

                return (
                  <div key={rack} className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                      <span className="font-bold text-base text-indigo-600">Стеллаж {rack}</span>
                      <span className="text-xs font-mono font-bold text-slate-500">
                        {isRented ? 'Аренда (6500 ₽/мес)' : '24 ячейки'}
                      </span>
                    </div>

                    {/* Shelf Matrix (6 shelves x 4 positions) */}
                    <div className="grid grid-cols-4 gap-2">
                      {rackCells.map(cell => {
                        const occupied = cell.occupiedVolumeLiters > 0;
                        const isRackC = cell.rackCode === 'C';
                        let cellBg = 'bg-emerald-50 border-emerald-200 text-emerald-800';

                        if (occupied) {
                          if (isRackC) cellBg = 'bg-indigo-50 border-indigo-200 text-indigo-800';
                          else if (cell.shelf === 3 && cell.rackCode === 'B') cellBg = 'bg-amber-50 border-amber-300 text-amber-900 font-bold';
                          else cellBg = 'bg-blue-50 border-blue-200 text-blue-800';
                        }

                        return (
                          <div
                            key={cell.id}
                            className={`p-2 rounded-lg border text-center transition shadow-xs hover:border-indigo-400 cursor-pointer ${cellBg}`}
                            title={`Ячейка ${cell.code}: занято ${cell.occupiedVolumeLiters.toFixed(1)}/40 л (${cell.itemCount} шт)`}
                          >
                            <div className="font-mono text-[11px] font-bold">{cell.shelf}-{cell.position}</div>
                            <div className="text-[9px] font-mono opacity-80 mt-0.5">
                              {occupied ? `${cell.occupiedVolumeLiters.toFixed(0)}л` : 'пусто'}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: TURNOVER & STATS */}
      {activeTab === 'turnover' && (
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-6">
          <h3 className="text-base font-bold text-slate-900">Движение товаров и показатели фулфилмента</h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
              <span className="text-xs text-slate-500 font-medium">Всего зарегистрировано</span>
              <div className="text-2xl font-mono font-bold text-slate-900 mt-1">{items.length} шт.</div>
            </div>
            <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100">
              <span className="text-xs text-emerald-700 font-medium">Отгружено в WB</span>
              <div className="text-2xl font-mono font-bold text-emerald-800 mt-1">
                {items.filter(i => i.currentState === 'SHIPPED').length} шт.
              </div>
            </div>
            <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
              <span className="text-xs text-blue-700 font-medium">На полках готовности (READY)</span>
              <div className="text-2xl font-mono font-bold text-blue-800 mt-1">
                {items.filter(i => i.currentState === 'READY').length} шт.
              </div>
            </div>
            <div className="bg-rose-50 p-4 rounded-xl border border-rose-100">
              <span className="text-xs text-rose-700 font-medium">Возвраты в обработке</span>
              <div className="text-2xl font-mono font-bold text-rose-800 mt-1">{returnItems.length} шт.</div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: RETURNS ANALYSIS */}
      {activeTab === 'returns' && (
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-6">
          <h3 className="text-base font-bold text-slate-900">Структура возвратов по категориям (А / Б / В)</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 bg-teal-50 border border-teal-200 rounded-xl space-y-2">
              <span className="text-xs font-bold text-teal-900 uppercase">Категория А (Годен)</span>
              <div className="text-2xl font-mono font-bold text-teal-900">{catA} шт.</div>
              <p className="text-xs text-teal-700">Идеальное состояние, переупаковка и возврат в продажу</p>
            </div>
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-2">
              <span className="text-xs font-bold text-amber-900 uppercase">Категория Б (Ремонт)</span>
              <div className="text-2xl font-mono font-bold text-amber-900">{catB} шт.</div>
              <p className="text-xs text-amber-700">Устранимый дефект, замена пуговицы/пакета из запаса селлера</p>
            </div>
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl space-y-2">
              <span className="text-xs font-bold text-rose-900 uppercase">Категория В (Брак / Подмена)</span>
              <div className="text-2xl font-mono font-bold text-rose-900">{catC} шт.</div>
              <p className="text-xs text-rose-700">Неустранимый брак, оформлен возврат селлеру</p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: OVERDUE STORAGE */}
      {activeTab === 'overdue' && (
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-rose-500" />
            Товары с длительным хранением (&gt;30 дней)
          </h3>
          {overdueItems.length === 0 ? (
            <div className="text-center py-8 text-slate-400 text-sm">
              Нет просроченных товаров. Все позиции на складе в пределах нормативного срока.
            </div>
          ) : (
            <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
              {overdueItems.map(item => {
                const ref = refProducts.find(r => r.id === item.referenceProductId);
                const seller = sellers.find(s => s.id === item.sellerId);
                const days = Math.floor(
                  (Date.now() - new Date(item.storageEnteredAt!).getTime()) / (1000 * 60 * 60 * 24)
                );

                return (
                  <div key={item.id} className="p-4 flex items-center justify-between hover:bg-slate-50">
                    <div>
                      <div className="font-mono font-bold text-sm text-slate-900">{item.inventoryNumber}</div>
                      <div className="text-xs text-slate-700 font-semibold">{ref?.title}</div>
                      <div className="text-xs text-slate-500 font-mono">
                        Селлер: {seller?.name} · Ячейка: {item.storageCell}
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="px-2.5 py-1 bg-rose-100 text-rose-800 text-xs font-mono font-bold rounded-full">
                        {days} дней на хранении
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 6: AUDIT LOG */}
      {activeTab === 'audit' && (
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
          <h3 className="text-base font-bold text-slate-900">Журнал аудита действий (AuditLog)</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
                  <th className="p-2.5">Время</th>
                  <th className="p-2.5">Пользователь</th>
                  <th className="p-2.5">Действие</th>
                  <th className="p-2.5">Сущность</th>
                  <th className="p-2.5">Детали</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.map(log => (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="p-2.5 text-slate-500 whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleString('ru-RU')}
                    </td>
                    <td className="p-2.5 font-bold text-slate-900">{log.username}</td>
                    <td className="p-2.5 text-indigo-600 font-bold">{log.action}</td>
                    <td className="p-2.5 text-slate-600">{log.entity}</td>
                    <td className="p-2.5 text-slate-800 font-sans text-xs">{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
