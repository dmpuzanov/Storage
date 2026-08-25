import React, { useState, useEffect, useCallback } from 'react';
import {
  Package,
  Layers,
  Receipt,
  BarChart3,
  Settings,
  Scan,
  User as UserIcon,
  ShieldCheck,
  Building2,
  Printer,
  Sparkles,
  HelpCircle,
  Clock,
  LogOut,
  ChevronDown,
} from 'lucide-react';
import {
  InventoryItem,
  ReferenceProduct,
  Seller,
  User,
  TariffRates,
  StorageCell,
  Invoice,
  AuditLog,
} from './types';
import { storageService } from './services/storageService';
import { PVZ_INFO } from './constants';
import { OperatorStation } from './components/OperatorStation';
import { KanbanBoard } from './components/KanbanBoard';
import { ItemRegistry } from './components/ItemRegistry';
import { BillingView } from './components/BillingView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { SellerPortal } from './components/SellerPortal';
import { IntakeModal } from './components/IntakeModal';
import { QuickScannerModal } from './components/QuickScannerModal';

export default function App() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [refProducts, setRefProducts] = useState<ReferenceProduct[]>([]);
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [tariffs, setTariffs] = useState<TariffRates | null>(null);
  const [storageCells, setStorageCells] = useState<StorageCell[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  // Navigation & User State
  const [activeTab, setActiveTab] = useState<'station' | 'kanban' | 'registry' | 'billing' | 'reports' | 'settings'>('station');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeSellerPortal, setActiveSellerPortal] = useState<Seller | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<string | undefined>(undefined);

  // Modals
  const [isIntakeOpen, setIsIntakeOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

  // Load all data
  const loadData = useCallback(async () => {
    const [
      loadedItems,
      loadedRefs,
      loadedSellers,
      loadedUsers,
      loadedTariffs,
      loadedCells,
      loadedInvoices,
      loadedAudit,
    ] = await Promise.all([
      storageService.getItems(),
      storageService.getReferenceProducts(),
      storageService.getSellers(),
      storageService.getUsers(),
      storageService.getTariffs(),
      storageService.getStorageCells(),
      storageService.getInvoices(),
      storageService.getAuditLogs(),
    ]);

    setItems(loadedItems);
    setRefProducts(loadedRefs);
    setSellers(loadedSellers);
    setUsers(loadedUsers);
    setTariffs(loadedTariffs);
    setStorageCells(loadedCells);
    setInvoices(loadedInvoices);
    setAuditLogs(loadedAudit);

    if (!currentUser && loadedUsers.length > 0) {
      setCurrentUser(loadedUsers[0]);
    }
    if (!selectedItemId && loadedItems.length > 0) {
      setSelectedItemId(loadedItems[0].id);
    }

    // Check URL token for Seller Portal direct access
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');
    if (token) {
      const matchedSeller = loadedSellers.find(s => s.accessToken === token);
      if (matchedSeller) {
        setActiveSellerPortal(matchedSeller);
      }
    }
  }, [currentUser, selectedItemId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Global Keyboard Shortcuts (F1 for Scanner, F3 for Intake)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F1') {
        e.preventDefault();
        setIsScannerOpen(true);
      } else if (e.key === 'F3') {
        e.preventDefault();
        setIsIntakeOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSwitchUser = (user: User) => {
    storageService.setCurrentUser(user);
    setCurrentUser(user);
    setActiveSellerPortal(null);
    setIsUserMenuOpen(false);
  };

  const handleLoginAsSeller = (seller: Seller) => {
    setActiveSellerPortal(seller);
    setIsUserMenuOpen(false);
  };

  // Calculate shift motivation for current user
  const shiftMotivation = items
    .flatMap(i => i.history)
    .filter(log => log.operatorId === currentUser?.id)
    .reduce((acc, log) => acc + (log.motivationCost || 0), 0);

  if (!tariffs || !currentUser) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <div className="font-mono text-sm text-indigo-600 font-bold tracking-widest">
            ЗАГРУЗКА PVZ.FLOW...
          </div>
        </div>
      </div>
    );
  }

  // Render Seller Portal if active
  if (activeSellerPortal) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 font-sans p-4 sm:p-6">
        <SellerPortal
          seller={activeSellerPortal}
          items={items}
          refProducts={refProducts}
          invoices={invoices}
          tariffs={tariffs}
          onRefreshData={loadData}
          onLogout={() => {
            setActiveSellerPortal(null);
            // Clear URL param
            window.history.replaceState({}, '', window.location.pathname);
          }}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col">
      {/* Top Header Bar */}
      <header className="h-16 bg-white border-b border-slate-200 sticky top-0 z-40 px-4 sm:px-8 flex items-center justify-between shrink-0 shadow-xs">
        <div className="max-w-7xl w-full mx-auto flex items-center justify-between gap-4">
          {/* Logo & Legal Entity */}
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-black text-xl font-mono shadow-sm">
              PF
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-slate-900">
                  PVZ.FLOW <span className="font-normal text-slate-500">TERMINAL</span>
                </h1>
                <span className="text-[10px] bg-indigo-50 border border-indigo-200 text-indigo-700 font-bold px-2 py-0.5 rounded uppercase tracking-wider">
                  WB Фулфилмент
                </span>
              </div>
              <p className="text-[10px] uppercase tracking-[0.15em] text-indigo-600 font-bold leading-none hidden sm:block">
                {PVZ_INFO.legalName} · ИНН {PVZ_INFO.inn}
              </p>
            </div>
          </div>

          {/* Center Quick Actions: Scanner Barcode Search & Shift Motivation */}
          <div className="flex items-center gap-3">
            <div className="hidden lg:flex items-center gap-2 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
              <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">СМЕНА АКТИВНА</span>
            </div>

            <button
              onClick={() => setIsScannerOpen(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-bold shadow-sm shadow-indigo-200 flex items-center gap-2 transition"
              title="Быстрый поиск / Сканирование (F1)"
            >
              <Scan className="w-4 h-4 text-indigo-200" />
              <span className="hidden sm:inline">Сканер ШК (F1)</span>
            </button>

            {/* Operator Shift Motivation Pill */}
            {currentUser.role === 'operator' && (
              <div
                className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs font-mono"
                title="Накопленная выработка за текущую смену"
              >
                <Clock className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-emerald-700 font-medium">За смену:</span>
                <span className="font-bold text-emerald-800 text-sm">{shiftMotivation} ₽</span>
              </div>
            )}
          </div>

          {/* Right User & Role Switcher */}
          <div className="relative">
            <button
              onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
              className="flex items-center gap-2.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200/80 border border-slate-200 rounded-lg transition text-xs text-left"
            >
              <div className="w-7 h-7 rounded-full bg-indigo-100 border border-indigo-200 text-indigo-700 flex items-center justify-center font-bold">
                {currentUser.displayName.charAt(0)}
              </div>
              <div className="hidden sm:block">
                <div className="font-bold text-slate-900 leading-tight">{currentUser.displayName}</div>
                <div className="text-[10px] text-slate-500 uppercase tracking-wider font-mono">
                  {currentUser.role === 'admin' ? 'Администратор' : 'Оператор ПВЗ'}
                </div>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {/* User Dropdown Menu */}
            {isUserMenuOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-white rounded-xl shadow-xl border border-slate-200 py-2 z-50 text-slate-800 text-xs">
                <div className="px-4 py-2.5 border-b border-slate-100 bg-slate-50/50">
                  <div className="font-bold text-slate-900">{currentUser.displayName}</div>
                  <div className="text-slate-500 font-mono text-[11px]">Роль: {currentUser.role}</div>
                </div>

                <div className="p-2 space-y-1">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 py-1">
                    Сменить пользователя (ПВЗ)
                  </div>
                  {users.map(u => (
                    <button
                      key={u.id}
                      onClick={() => handleSwitchUser(u)}
                      className={`w-full text-left px-3 py-2 rounded-lg font-semibold flex items-center justify-between transition ${
                        u.id === currentUser.id
                          ? 'bg-indigo-50 text-indigo-700 font-bold border border-indigo-100'
                          : 'hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <span>{u.displayName}</span>
                      <span className="text-[10px] font-mono uppercase bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded border border-slate-200">
                        {u.role}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="p-2 border-t border-slate-100 space-y-1">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 py-1">
                    Войти как Селлер
                  </div>
                  {sellers.map(s => (
                    <button
                      key={s.id}
                      onClick={() => handleLoginAsSeller(s)}
                      className="w-full text-left px-3 py-2 rounded-lg font-medium text-slate-700 hover:bg-slate-50 flex items-center justify-between transition"
                    >
                      <span className="truncate">{s.name}</span>
                      <Building2 className="w-3.5 h-3.5 text-slate-400" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Navigation Tabs */}
      <nav className="bg-white border-b border-slate-200 px-4 sm:px-8 shadow-xs">
        <div className="max-w-7xl mx-auto flex gap-1.5 overflow-x-auto py-2.5">
          {[
            { id: 'station', label: 'Рабочее место оператора', icon: Package },
            { id: 'kanban', label: 'Канбан (9 этапов)', icon: Layers },
            { id: 'registry', label: `Реестр товаров (${items.length})`, icon: Package },
            { id: 'billing', label: `Счета и биллинг (${invoices.length})`, icon: Receipt },
            { id: 'reports', label: 'Отчёты и аналитика', icon: BarChart3 },
            ...(currentUser.role === 'admin'
              ? [{ id: 'settings', label: 'Настройки и тарифы', icon: Settings }]
              : []),
          ].map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-3.5 py-2 rounded-lg font-semibold text-xs sm:text-sm flex items-center gap-2 whitespace-nowrap transition-colors ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700 border border-indigo-200 shadow-xs'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-indigo-600' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6">
        {activeTab === 'station' && (
          <OperatorStation
            items={items}
            refProducts={refProducts}
            sellers={sellers}
            storageCells={storageCells}
            onOpenIntake={() => setIsIntakeOpen(true)}
            onRefreshData={loadData}
            selectedItemId={selectedItemId}
            onSelectItem={id => setSelectedItemId(id)}
            isAdmin={currentUser.role === 'admin'}
          />
        )}

        {activeTab === 'kanban' && (
          <KanbanBoard
            items={items}
            refProducts={refProducts}
            sellers={sellers}
            onSelectItem={id => {
              setSelectedItemId(id);
              setActiveTab('station');
            }}
            onRefreshData={loadData}
          />
        )}

        {activeTab === 'registry' && (
          <ItemRegistry
            items={items}
            refProducts={refProducts}
            sellers={sellers}
            onSelectItem={id => {
              setSelectedItemId(id);
              setActiveTab('station');
            }}
            onRefreshData={loadData}
            isAdmin={currentUser.role === 'admin'}
          />
        )}

        {activeTab === 'billing' && (
          <BillingView
            invoices={invoices}
            sellers={sellers}
            items={items}
            tariffs={tariffs}
            onRefreshData={loadData}
            isAdmin={currentUser.role === 'admin'}
          />
        )}

        {activeTab === 'reports' && (
          <ReportsView
            items={items}
            refProducts={refProducts}
            sellers={sellers}
            users={users}
            storageCells={storageCells}
            auditLogs={auditLogs}
            currentUser={currentUser}
          />
        )}

        {activeTab === 'settings' && currentUser.role === 'admin' && (
          <SettingsView
            tariffs={tariffs}
            sellers={sellers}
            users={users}
            onRefreshData={loadData}
          />
        )}
      </main>

      {/* Modals */}
      <IntakeModal
        isOpen={isIntakeOpen}
        onClose={() => setIsIntakeOpen(false)}
        sellers={sellers}
        refProducts={refProducts}
        storageCells={storageCells}
        onSuccess={loadData}
      />

      <QuickScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        items={items}
        refProducts={refProducts}
        onSelectItem={item => {
          setSelectedItemId(item.id);
          setActiveTab('station');
        }}
      />
    </div>
  );
}
