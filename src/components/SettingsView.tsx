import React, { useState } from 'react';
import {
  Settings,
  Save,
  Users,
  Building2,
  Database,
  Download,
  Upload,
  Check,
  RotateCcw,
  Copy,
  Plus,
  Trash2,
} from 'lucide-react';
import { TariffRates, Seller, User } from '../types';
import { storageService } from '../services/storageService';
import { DEFAULT_TARIFF_RATES, WEIGHT_TIER_NAMES } from '../constants';

interface SettingsViewProps {
  tariffs: TariffRates;
  sellers: Seller[];
  users: User[];
  onRefreshData: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  tariffs,
  sellers,
  users,
  onRefreshData,
}) => {
  const [activeTab, setActiveTab] = useState<'tariffs' | 'sellers' | 'users' | 'backup'>('tariffs');
  const [editableTariffs, setEditableTariffs] = useState<TariffRates>(JSON.parse(JSON.stringify(tariffs)));
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  // New Seller state
  const [isAddingSeller, setIsAddingSeller] = useState(false);
  const [newSellerName, setNewSellerName] = useState('');
  const [newSellerInn, setNewSellerInn] = useState('');
  const [newSellerContact, setNewSellerContact] = useState('');
  const [newSellerPhone, setNewSellerPhone] = useState('');
  const [newSellerEmail, setNewSellerEmail] = useState('');
  const [newSellerRackRental, setNewSellerRackRental] = useState(false);
  const [newSellerRackCode, setNewSellerRackCode] = useState('C');

  const handleSaveTariffs = async () => {
    editableTariffs.updatedAt = new Date().toISOString();
    await storageService.saveTariffs(editableTariffs);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
    onRefreshData();
  };

  const handleResetTariffsToDefault = async () => {
    if (confirm('Сбросить все таблицы мотивации и тарифы хранения к утверждённым в ТЗ от 25.08.2026?')) {
      setEditableTariffs(JSON.parse(JSON.stringify(DEFAULT_TARIFF_RATES)));
      await storageService.saveTariffs(DEFAULT_TARIFF_RATES);
      onRefreshData();
    }
  };

  const handleSaveNewSeller = async () => {
    if (!newSellerName.trim() || !newSellerInn.trim()) {
      alert('Укажите наименование и ИНН селлера');
      return;
    }

    const token = `seller-${newSellerInn}-${Math.random().toString(36).substr(2, 6)}`;
    const seller: Seller = {
      id: `seller-${Date.now()}`,
      name: newSellerName.trim(),
      inn: newSellerInn.trim(),
      contactPerson: newSellerContact.trim(),
      phone: newSellerPhone.trim(),
      email: newSellerEmail.trim(),
      rackRentalActive: newSellerRackRental,
      rentedRackCode: newSellerRackRental ? newSellerRackCode : undefined,
      accessToken: token,
    };

    await storageService.saveSeller(seller);
    setIsAddingSeller(false);
    setNewSellerName('');
    setNewSellerInn('');
    setNewSellerContact('');
    onRefreshData();
  };

  const handleCopyTokenLink = (token: string) => {
    const url = `${window.location.origin}/?token=${token}`;
    navigator.clipboard.writeText(url);
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(null), 2000);
  };

  const handleExportBackup = async () => {
    const backupData = {
      items: await storageService.getItems(),
      referenceProducts: await storageService.getReferenceProducts(),
      sellers: await storageService.getSellers(),
      users: await storageService.getUsers(),
      tariffs: await storageService.getTariffs(),
      cells: await storageService.getStorageCells(),
      invoices: await storageService.getInvoices(),
      exportedAt: new Date().toISOString(),
      version: '2.0',
    };

    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `pvz_flow_backup_${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Tab Navigation */}
      <div className="bg-white p-2 rounded-xl border border-slate-200 shadow-xs flex flex-wrap gap-1.5">
        {[
          { id: 'tariffs', label: 'Таблицы мотивации и тарифов', icon: Settings },
          { id: 'sellers', label: `Селлеры (${sellers.length})`, icon: Building2 },
          { id: 'users', label: `Персонал и операторы (${users.length})`, icon: Users },
          { id: 'backup', label: 'Бэкап и экспорт БД', icon: Database },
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

      {/* TAB 1: TARIFF RATES & MOTIVATION TABLES */}
      {activeTab === 'tariffs' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 sm:p-8 space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Таблицы мотивации персонала (выплаты операторам)
              </h3>
              <p className="text-xs text-slate-500">
                Суммы выплат операторам за выполнение операций по весовым категориям (в рублях за единицу)
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={handleResetTariffsToDefault}
                className="px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-lg transition"
              >
                Сбросить к ТЗ
              </button>

              <button
                onClick={handleSaveTariffs}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm rounded-lg flex items-center gap-2 shadow-xs transition"
              >
                {savedSuccess ? <Check className="w-4 h-4 text-emerald-300" /> : <Save className="w-4 h-4" />}
                <span>{savedSuccess ? 'Сохранено!' : 'Сохранить изменения'}</span>
              </button>
            </div>
          </div>

          {/* Table A: Direct Flow */}
          <div className="space-y-3">
            <h4 className="font-bold text-xs sm:text-sm text-indigo-600 uppercase tracking-wider">
              1. Прямой поток (от приёмки до отгрузки в WB)
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono border-collapse border border-slate-200">
                <thead>
                  <tr className="bg-slate-900 text-white font-bold">
                    <th className="p-3 border-r border-slate-800">Технологическая операция</th>
                    {WEIGHT_TIER_NAMES.map((tierName, idx) => (
                      <th key={idx} className="p-3 border-r border-slate-800 text-center w-28">
                        {tierName}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  <tr className="hover:bg-slate-50">
                    <td className="p-3 border-r border-slate-200 font-sans font-medium text-slate-800">
                      Приёмка и учёт товара
                    </td>
                    {[0, 1, 2, 3].map(t => (
                      <td key={t} className="p-2 border-r border-slate-200 text-center">
                        <input
                          type="number"
                          value={editableTariffs.directFlow.intake[t]}
                          onChange={e => {
                            const val = parseFloat(e.target.value) || 0;
                            const copy = { ...editableTariffs };
                            copy.directFlow.intake[t] = val;
                            setEditableTariffs(copy);
                          }}
                          className="w-16 text-center font-bold px-2 py-1 bg-slate-50 border border-slate-200 rounded focus:bg-white text-slate-900 focus:border-indigo-500 outline-none"
                        />
                      </td>
                    ))}
                  </tr>

                  <tr className="hover:bg-slate-50">
                    <td className="p-3 border-r border-slate-200 font-sans font-medium text-slate-800">
                      Брендирование товара
                    </td>
                    {[0, 1, 2, 3].map(t => (
                      <td key={t} className="p-2 border-r border-slate-200 text-center">
                        <input
                          type="number"
                          value={editableTariffs.directFlow.branding[t]}
                          onChange={e => {
                            const val = parseFloat(e.target.value) || 0;
                            const copy = { ...editableTariffs };
                            copy.directFlow.branding[t] = val;
                            setEditableTariffs(copy);
                          }}
                          className="w-16 text-center font-bold px-2 py-1 bg-slate-50 border border-slate-200 rounded focus:bg-white text-slate-900 focus:border-indigo-500 outline-none"
                        />
                      </td>
                    ))}
                  </tr>

                  <tr className="hover:bg-slate-50">
                    <td className="p-3 border-r border-slate-200 font-sans font-medium text-slate-800">
                      Упаковка и размещение
                    </td>
                    {[0, 1, 2, 3].map(t => (
                      <td key={t} className="p-2 border-r border-slate-200 text-center">
                        <input
                          type="number"
                          value={editableTariffs.directFlow.packaging[t]}
                          onChange={e => {
                            const val = parseFloat(e.target.value) || 0;
                            const copy = { ...editableTariffs };
                            copy.directFlow.packaging[t] = val;
                            setEditableTariffs(copy);
                          }}
                          className="w-16 text-center font-bold px-2 py-1 bg-slate-50 border border-slate-200 rounded focus:bg-white text-slate-900 focus:border-indigo-500 outline-none"
                        />
                      </td>
                    ))}
                  </tr>

                  <tr className="hover:bg-slate-50">
                    <td className="p-3 border-r border-slate-200 font-sans font-medium text-slate-800">
                      Сборка и стикерование (Scan #2)
                    </td>
                    {[0, 1, 2, 3].map(t => (
                      <td key={t} className="p-2 border-r border-slate-200 text-center">
                        <input
                          type="number"
                          value={editableTariffs.directFlow.shipping[t]}
                          onChange={e => {
                            const val = parseFloat(e.target.value) || 0;
                            const copy = { ...editableTariffs };
                            copy.directFlow.shipping[t] = val;
                            setEditableTariffs(copy);
                          }}
                          className="w-16 text-center font-bold px-2 py-1 bg-slate-50 border border-slate-200 rounded focus:bg-white text-slate-900 focus:border-indigo-500 outline-none"
                        />
                      </td>
                    ))}
                  </tr>
                </tbody>
                <tfoot>
                  <tr className="bg-slate-100 font-bold border-t-2 border-slate-800">
                    <td className="p-3 border-r border-slate-200 font-sans text-slate-900">ИТОГО за прямой цикл:</td>
                    {[0, 1, 2, 3].map(t => (
                      <td key={t} className="p-3 border-r border-slate-200 text-center font-bold text-emerald-600">
                        +{editableTariffs.directFlow.intake[t] +
                          editableTariffs.directFlow.branding[t] +
                          editableTariffs.directFlow.packaging[t] +
                          editableTariffs.directFlow.shipping[t]}{' '}
                        ₽
                      </td>
                    ))}
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Table B: Return Flow */}
          <div className="space-y-3">
            <h4 className="font-bold text-xs sm:text-sm text-indigo-600 uppercase tracking-wider">
              2. Обратный поток (обработка возвратов WB)
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono border-collapse border border-slate-200">
                <thead>
                  <tr className="bg-slate-900 text-white font-bold">
                    <th className="p-3 border-r border-slate-800">Технологическая операция</th>
                    {WEIGHT_TIER_NAMES.map((tierName, idx) => (
                      <th key={idx} className="p-3 border-r border-slate-800 text-center w-28">
                        {tierName}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  <tr className="hover:bg-slate-50">
                    <td className="p-3 border-r border-slate-200 font-sans font-medium text-slate-800">
                      Приёмка и осмотр возврата
                    </td>
                    {[0, 1, 2, 3].map(t => (
                      <td key={t} className="p-2 border-r border-slate-200 text-center">
                        <input
                          type="number"
                          value={editableTariffs.returnFlow.intake[t]}
                          onChange={e => {
                            const val = parseFloat(e.target.value) || 0;
                            const copy = { ...editableTariffs };
                            copy.returnFlow.intake[t] = val;
                            setEditableTariffs(copy);
                          }}
                          className="w-16 text-center font-bold px-2 py-1 bg-slate-50 border border-slate-200 rounded focus:bg-white text-slate-900 focus:border-indigo-500 outline-none"
                        />
                      </td>
                    ))}
                  </tr>

                  <tr className="hover:bg-slate-50">
                    <td className="p-3 border-r border-slate-200 font-sans font-medium text-slate-800">
                      Проверка (сортировка А/Б/В)
                    </td>
                    {[0, 1, 2, 3].map(t => (
                      <td key={t} className="p-2 border-r border-slate-200 text-center">
                        <input
                          type="number"
                          value={editableTariffs.returnFlow.inspection[t]}
                          onChange={e => {
                            const val = parseFloat(e.target.value) || 0;
                            const copy = { ...editableTariffs };
                            copy.returnFlow.inspection[t] = val;
                            setEditableTariffs(copy);
                          }}
                          className="w-16 text-center font-bold px-2 py-1 bg-slate-50 border border-slate-200 rounded focus:bg-white text-slate-900 focus:border-indigo-500 outline-none"
                        />
                      </td>
                    ))}
                  </tr>

                  <tr className="hover:bg-slate-50">
                    <td className="p-3 border-r border-slate-200 font-sans font-medium text-slate-800">
                      Восстановление (ремонт из запаса селлера)
                    </td>
                    {[0, 1, 2, 3].map(t => (
                      <td key={t} className="p-2 border-r border-slate-200 text-center">
                        <input
                          type="number"
                          value={editableTariffs.returnFlow.repair[t]}
                          onChange={e => {
                            const val = parseFloat(e.target.value) || 0;
                            const copy = { ...editableTariffs };
                            copy.returnFlow.repair[t] = val;
                            setEditableTariffs(copy);
                          }}
                          className="w-16 text-center font-bold px-2 py-1 bg-slate-50 border border-slate-200 rounded focus:bg-white text-slate-900 focus:border-indigo-500 outline-none"
                        />
                      </td>
                    ))}
                  </tr>

                  <tr className="hover:bg-slate-50">
                    <td className="p-3 border-r border-slate-200 font-sans font-medium text-slate-800">
                      Повторная упаковка и стикерование
                    </td>
                    {[0, 1, 2, 3].map(t => (
                      <td key={t} className="p-2 border-r border-slate-200 text-center">
                        <input
                          type="number"
                          value={editableTariffs.returnFlow.packaging[t]}
                          onChange={e => {
                            const val = parseFloat(e.target.value) || 0;
                            const copy = { ...editableTariffs };
                            copy.returnFlow.packaging[t] = val;
                            setEditableTariffs(copy);
                          }}
                          className="w-16 text-center font-bold px-2 py-1 bg-slate-50 border border-slate-200 rounded focus:bg-white text-slate-900 focus:border-indigo-500 outline-none"
                        />
                      </td>
                    ))}
                  </tr>
                </tbody>
                <tfoot>
                  <tr className="bg-slate-100 font-bold border-t-2 border-slate-800">
                    <td className="p-3 border-r border-slate-200 font-sans text-slate-900">ИТОГО обратный цикл (кат. Б):</td>
                    {[0, 1, 2, 3].map(t => (
                      <td key={t} className="p-3 border-r border-slate-200 text-center font-bold text-emerald-600">
                        +{editableTariffs.returnFlow.intake[t] +
                          editableTariffs.returnFlow.inspection[t] +
                          editableTariffs.returnFlow.repair[t] +
                          editableTariffs.returnFlow.packaging[t]}{' '}
                        ₽
                      </td>
                    ))}
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Storage Rules Parameters */}
          <div className="space-y-4 pt-4 border-t border-slate-200">
            <h4 className="font-bold text-xs sm:text-sm text-indigo-600 uppercase tracking-wider">
              3. Параметры тарификации хранения и биллинга
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Бесплатный период хранения
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={editableTariffs.storage.freeDays}
                    onChange={e => {
                      const copy = { ...editableTariffs };
                      copy.storage.freeDays = parseInt(e.target.value) || 5;
                      setEditableTariffs(copy);
                    }}
                    className="w-20 font-mono font-bold text-sm px-2 py-1 bg-white border border-slate-200 rounded text-slate-900 focus:border-indigo-500 outline-none"
                  />
                  <span className="text-xs text-slate-600 font-medium">дней</span>
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Посуточная ставка (с 6-го дня)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={editableTariffs.storage.dailyRatePerCell}
                    onChange={e => {
                      const copy = { ...editableTariffs };
                      copy.storage.dailyRatePerCell = parseFloat(e.target.value) || 15;
                      setEditableTariffs(copy);
                    }}
                    className="w-20 font-mono font-bold text-sm px-2 py-1 bg-white border border-slate-200 rounded text-slate-900 focus:border-indigo-500 outline-none"
                  />
                  <span className="text-xs text-slate-600 font-medium">₽/сутки за ячейку 40 л</span>
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Аренда стеллажа (24 ячейки)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={editableTariffs.storage.rackMonthlyRental}
                    onChange={e => {
                      const copy = { ...editableTariffs };
                      copy.storage.rackMonthlyRental = parseFloat(e.target.value) || 6500;
                      setEditableTariffs(copy);
                    }}
                    className="w-24 font-mono font-bold text-sm px-2 py-1 bg-white border border-slate-200 rounded text-slate-900 focus:border-indigo-500 outline-none"
                  />
                  <span className="text-xs text-slate-600 font-medium">₽/мес</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SELLERS MANAGEMENT */}
      {activeTab === 'sellers' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Управление селлерами</h3>
              <p className="text-xs text-slate-500">
                Генерация токенов доступа для личного кабинета селлера (вход без пароля)
              </p>
            </div>

            <button
              onClick={() => setIsAddingSeller(true)}
              className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg flex items-center gap-1.5 transition shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>Добавить селлера</span>
            </button>
          </div>

          {/* Add Seller Form */}
          {isAddingSeller && (
            <div className="p-5 bg-slate-50 border border-slate-200 rounded-xl space-y-4">
              <h4 className="font-bold text-xs sm:text-sm text-slate-900">Новый продавец (Селлер Wildberries)</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Наименование юр. лица *</label>
                  <input
                    type="text"
                    value={newSellerName}
                    onChange={e => setNewSellerName(e.target.value)}
                    placeholder="ООО «Пример»"
                    className="w-full text-xs sm:text-sm px-3 py-2 bg-white border border-slate-200 rounded-lg outline-none text-slate-900 focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">ИНН *</label>
                  <input
                    type="text"
                    value={newSellerInn}
                    onChange={e => setNewSellerInn(e.target.value)}
                    placeholder="7701234567"
                    className="w-full text-xs sm:text-sm font-mono px-3 py-2 bg-white border border-slate-200 rounded-lg outline-none text-slate-900 focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Контактное лицо</label>
                  <input
                    type="text"
                    value={newSellerContact}
                    onChange={e => setNewSellerContact(e.target.value)}
                    placeholder="Иванов И.И."
                    className="w-full text-xs sm:text-sm px-3 py-2 bg-white border border-slate-200 rounded-lg outline-none text-slate-900 focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="rack-rental-check"
                  checked={newSellerRackRental}
                  onChange={e => setNewSellerRackRental(e.target.checked)}
                  className="w-4 h-4 text-indigo-600 rounded"
                />
                <label htmlFor="rack-rental-check" className="text-xs font-bold text-slate-800">
                  Абонентская аренда стеллажа (6500 ₽/мес)
                </label>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setIsAddingSeller(false)}
                  className="px-3.5 py-1.5 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
                >
                  Отмена
                </button>
                <button
                  onClick={handleSaveNewSeller}
                  className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg transition shadow-xs"
                >
                  Сохранить
                </button>
              </div>
            </div>
          )}

          {/* Sellers Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sellers.map(seller => (
              <div key={seller.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3 text-left">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-bold text-slate-900 text-sm">{seller.name}</div>
                    <div className="text-xs font-mono text-slate-500">ИНН: {seller.inn}</div>
                  </div>
                  {seller.rackRentalActive && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-100 text-indigo-800">
                      Стеллаж {seller.rentedRackCode || 'C'}
                    </span>
                  )}
                </div>

                <div className="text-xs text-slate-600 space-y-0.5">
                  <div>Контакт: {seller.contactPerson || '—'}</div>
                  <div>Телефон: {seller.phone || '—'}</div>
                  <div>Email: {seller.email || '—'}</div>
                </div>

                {/* Token link box */}
                <div className="p-2.5 bg-white rounded-lg border border-slate-200 flex items-center justify-between text-xs">
                  <span className="font-mono text-slate-500 truncate max-w-[200px]">
                    token: {seller.accessToken}
                  </span>
                  <button
                    onClick={() => handleCopyTokenLink(seller.accessToken)}
                    className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded flex items-center gap-1 transition text-[11px]"
                  >
                    {copiedToken === seller.accessToken ? (
                      <Check className="w-3 h-3 text-emerald-600" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>{copiedToken === seller.accessToken ? 'Скопировано!' : 'Копировать ссылку'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: USERS & OPERATORS */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-6">
          <h3 className="text-base font-bold text-slate-900">Учётные записи персонала</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {users.map(user => (
              <div key={user.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-left">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 text-sm">{user.displayName}</span>
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded uppercase bg-slate-200 text-slate-800">
                    {user.role}
                  </span>
                </div>
                <div className="text-xs font-mono text-slate-500">Логин: {user.username}</div>
                {user.shiftEarnedMotivation !== undefined && (
                  <div className="text-xs font-mono font-bold text-emerald-600">
                    Заработано за текущую смену: +{user.shiftEarnedMotivation} ₽
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: BACKUP & EXPORT */}
      {activeTab === 'backup' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 sm:p-8 space-y-6 text-left">
          <div>
            <h3 className="text-base font-bold text-slate-900">Резервное копирование и экспорт</h3>
            <p className="text-xs text-slate-500 mt-1">
              Стратегия 3-2-1: Выгрузка полного снимка БД (товары, референтные записи, журнал операций, биллинг)
            </p>
          </div>

          <div className="p-5 bg-slate-50 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="font-bold text-slate-900 text-sm">Экспорт базы данных PVZ.FLOW</div>
              <div className="text-xs text-slate-500 mt-0.5">
                Формат JSON со всеми связанными таблицами и журналом операций
              </div>
            </div>

            <button
              onClick={handleExportBackup}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm rounded-lg flex items-center gap-2 shadow-xs transition"
            >
              <Download className="w-4 h-4" />
              <span>Скачать резервную копию</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
