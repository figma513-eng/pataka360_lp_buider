import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Boxes,
  Cpu,
  CreditCard,
  FileClock,
  HardDrive,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Menu,
  Package,
  RefreshCw,
  Repeat,
  Settings,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';
import { LoginPage } from '../LoginPage';
import { fetchAuthMe, logoutUser, type AuthMeResponse } from '../../utils/authClient';
import type { AuthUser } from '../../types/builder';
import type {
  DesignTemplateRecord,
  EcosystemAiProviderRecord,
  EcosystemAuditLogRecord,
  EcosystemPackageRecord,
  EcosystemPaymentRecord,
  EcosystemProductRecord,
  EcosystemSettingsRecord,
  EcosystemSubscriptionRecord,
} from '../../types/ecosystem';
import {
  fetchAdminDesignTemplates,
  fetchControlCenterAiProviders,
  fetchControlCenterAnalytics,
  fetchControlCenterAuditLogs,
  fetchControlCenterDashboard,
  fetchControlCenterPackages,
  fetchControlCenterPayments,
  fetchControlCenterProducts,
  fetchControlCenterSettings,
  fetchControlCenterStorage,
  fetchControlCenterSubscriptions,
  fetchControlCenterUsers,
  type ControlCenterAnalyticsPayload,
  type ControlCenterDashboardData,
  type ControlCenterStorageData,
  type ControlCenterUserSummary,
} from '../../utils/ecosystemClient';
import {
  DashboardPanel,
  PackagesPanel,
  PaymentsPanel,
  ProductsPanel,
  SubscriptionsPanel,
  UsersPanel,
} from './ControlCenterOperationsPanels';
import {
  AiProvidersPanel,
  AnalyticsPanel,
  AuditLogPanel,
  SettingsPanel,
  StoragePanel,
  TemplatesPanel,
} from './ControlCenterSystemPanels';

type ControlTabId =
  | 'dashboard'
  | 'products'
  | 'users'
  | 'packages'
  | 'subscriptions'
  | 'payments'
  | 'ai'
  | 'storage'
  | 'analytics'
  | 'audit'
  | 'settings'
  | 'templates';

const SIDEBAR_ITEMS: Array<{
  id: ControlTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'products', label: 'Products', icon: Boxes },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'packages', label: 'Packages', icon: Package },
  { id: 'subscriptions', label: 'Subscriptions', icon: Repeat },
  { id: 'payments', label: 'Payments', icon: CreditCard },
  { id: 'ai', label: 'AI & API', icon: Cpu },
  { id: 'storage', label: 'Storage', icon: HardDrive },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'audit', label: 'Audit Log', icon: FileClock },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'templates', label: 'Templates', icon: LayoutTemplate },
];

export const IdeaControlCenterApp: React.FC = () => {
  const [authState, setAuthState] = useState<AuthMeResponse | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [activeTab, setActiveTab] = useState<ControlTabId>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [loadingData, setLoadingData] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [dashboard, setDashboard] = useState<ControlCenterDashboardData | null>(null);
  const [products, setProducts] = useState<EcosystemProductRecord[]>([]);
  const [users, setUsers] = useState<ControlCenterUserSummary[]>([]);
  const [packages, setPackages] = useState<EcosystemPackageRecord[]>([]);
  const [subscriptions, setSubscriptions] = useState<EcosystemSubscriptionRecord[]>([]);
  const [payments, setPayments] = useState<EcosystemPaymentRecord[]>([]);
  const [providers, setProviders] = useState<EcosystemAiProviderRecord[]>([]);
  const [storage, setStorage] = useState<ControlCenterStorageData | null>(null);
  const [analytics, setAnalytics] = useState<ControlCenterAnalyticsPayload | null>(null);
  const [auditLogs, setAuditLogs] = useState<EcosystemAuditLogRecord[]>([]);
  const [settings, setSettings] = useState<EcosystemSettingsRecord | null>(null);
  const [templates, setTemplates] = useState<DesignTemplateRecord[]>([]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3500);
  }, []);

  const refreshAuth = useCallback(async () => {
    setAuthChecking(true);
    try {
      const me = await fetchAuthMe();
      setAuthState(me);
    } finally {
      setAuthChecking(false);
    }
  }, []);

  useEffect(() => {
    void refreshAuth();
  }, [refreshAuth]);

  const loadAllAdminData = useCallback(async () => {
    if (!authState?.authenticated || authState.user?.role !== 'super_admin') return;
    setLoadingData(true);
    setErrorMsg(null);
    try {
      const [
        dashRes,
        prodRes,
        usersRes,
        pkgRes,
        subRes,
        payRes,
        aiRes,
        storRes,
        anaRes,
        logRes,
        setRes,
        tplRes,
      ] = await Promise.all([
        fetchControlCenterDashboard(),
        fetchControlCenterProducts(),
        fetchControlCenterUsers(),
        fetchControlCenterPackages(),
        fetchControlCenterSubscriptions(),
        fetchControlCenterPayments(),
        fetchControlCenterAiProviders(),
        fetchControlCenterStorage(),
        fetchControlCenterAnalytics(),
        fetchControlCenterAuditLogs(100),
        fetchControlCenterSettings(),
        fetchAdminDesignTemplates(),
      ]);
      setDashboard({
        summary: dashRes.summary,
        productOverview: dashRes.productOverview,
        transactionSummary: dashRes.transactionSummary,
        recentActivities: dashRes.recentActivities,
      });
      setProducts(prodRes.products);
      setUsers(usersRes.users);
      setPackages(pkgRes.packages);
      setSubscriptions(subRes.subscriptions);
      setPayments(payRes.payments);
      setProviders(aiRes.providers);
      setStorage({
        limits: storRes.limits,
        usageByProduct: storRes.usageByProduct,
        usageByUser: storRes.usageByUser,
        assets: storRes.assets,
      });
      setAnalytics(anaRes.analytics);
      setAuditLogs(logRes.logs);
      setSettings(setRes.settings);
      setTemplates(tplRes.templates);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memuat data Control Center.');
    } finally {
      setLoadingData(false);
    }
  }, [authState]);

  useEffect(() => {
    void loadAllAdminData();
  }, [loadAllAdminData]);

  const navigatePath = (href: string) => {
    window.location.href = href;
  };

  if (authChecking) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-slate-50 text-xs text-slate-500">
        Memeriksa sesi akun...
      </div>
    );
  }

  // Reuse existing IDEA Studio LoginPage verbatim (Master Prompt V2 Section 2)
  if (!authState?.authenticated || !authState.user) {
    return (
      <LoginPage
        needsSetup={Boolean(authState?.needsSetup)}
        demoModeAvailable={Boolean(authState?.demoModeAvailable)}
        demoAccountsSeeded={Boolean(authState?.demoAccountsSeeded)}
        onSuccess={(_user: AuthUser) => {
          void refreshAuth();
        }}
      />
    );
  }

  if (authState.user.role !== 'super_admin') {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 space-y-4 text-center">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="text-base font-bold text-slate-900">
            Akses IDEA Control Center Terbatas
          </h1>
          <p className="text-xs text-slate-600 leading-relaxed">
            Akun <strong>{authState.user.email}</strong> (role {authState.user.role}) tidak memiliki
            otorisasi Super Admin ekosistem. Role IDEA Studio Anda tetap berjalan seperti biasa.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => navigatePath('/studio')}
              className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
            >
              Kembali ke IDEA Studio
            </button>
            <button
              type="button"
              onClick={() => navigatePath('/design')}
              className="px-4 py-2 rounded-lg border border-slate-200 text-slate-800 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
            >
              Buka IDEA Design
            </button>
            <button
              type="button"
              onClick={() => navigatePath('/ecosystem')}
              className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
            >
              Pilih Produk
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeMeta = SIDEBAR_ITEMS.find((item) => item.id === activeTab) || SIDEBAR_ITEMS[0];

  const handleLogout = async () => {
    await logoutUser();
    await refreshAuth();
  };

  return (
    <div className="min-h-screen w-full bg-[#F8FAFC] text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-white border-r border-slate-200">
        <div className="h-14 px-5 border-b border-slate-200 flex items-center justify-between">
          <span className="text-sm font-bold tracking-tight text-slate-900 whitespace-nowrap">
            IDEA Control Center
          </span>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200 space-y-1.5">
          <div className="px-3 py-1 text-[11px] font-medium text-slate-500">Produk Ekosistem</div>
          <button
            type="button"
            onClick={() => navigatePath('/ecosystem')}
            className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            Halaman Pilih Produk
          </button>
          <button
            type="button"
            onClick={() => navigatePath('/studio')}
            className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            Buka IDEA Studio
          </button>
          <button
            type="button"
            onClick={() => navigatePath('/design')}
            className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-teal-700 hover:bg-teal-50 cursor-pointer"
          >
            Buka IDEA Design
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/40"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] bg-white h-full flex flex-col border-r border-slate-200">
            <div className="h-14 px-4 border-b border-slate-200 flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900">IDEA Control Center</span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
              {SIDEBAR_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      isActive ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-slate-200 space-y-1">
              <button
                type="button"
                onClick={() => navigatePath('/ecosystem')}
                className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Halaman Pilih Produk
              </button>
              <button
                type="button"
                onClick={() => navigatePath('/studio')}
                className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Buka IDEA Studio
              </button>
              <button
                type="button"
                onClick={() => navigatePath('/design')}
                className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-teal-700 hover:bg-teal-50 cursor-pointer"
              >
                Buka IDEA Design
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb on left, clean primary actions on right */}
        <header className="h-14 sticky top-0 z-30 bg-white border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-xs min-w-0">
              <span className="text-slate-400 hidden sm:inline whitespace-nowrap">
                Control Center
              </span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <h1 className="text-sm font-bold text-slate-900 truncate">{activeMeta.label}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => void loadAllAdminData()}
              disabled={loadingData}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Muat Ulang</span>
            </button>
            <span className="hidden md:inline text-xs text-slate-600 whitespace-nowrap">
              {authState.user.name}
            </span>
            <button
              type="button"
              onClick={() => void handleLogout()}
              title="Keluar"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 whitespace-nowrap cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-7xl w-full mx-auto space-y-5">
          {errorMsg && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 flex items-center justify-between">
              <span>{errorMsg}</span>
              <button
                type="button"
                onClick={() => setErrorMsg(null)}
                className="text-rose-700 font-semibold hover:underline cursor-pointer"
              >
                Tutup
              </button>
            </div>
          )}

          {activeTab === 'dashboard' && (
            <DashboardPanel
              dashboard={dashboard}
              loading={loadingData}
              onNavigate={(tab) => setActiveTab(tab as ControlTabId)}
            />
          )}
          {activeTab === 'products' && (
            <ProductsPanel
              products={products}
              onReload={loadAllAdminData}
              onToast={showToast}
            />
          )}
          {activeTab === 'users' && <UsersPanel users={users} onToast={showToast} />}
          {activeTab === 'packages' && (
            <PackagesPanel
              packages={packages}
              onReload={loadAllAdminData}
              onToast={showToast}
            />
          )}
          {activeTab === 'subscriptions' && (
            <SubscriptionsPanel
              subscriptions={subscriptions}
              users={users}
              packages={packages}
              onReload={loadAllAdminData}
              onToast={showToast}
            />
          )}
          {activeTab === 'payments' && (
            <PaymentsPanel
              payments={payments}
              users={users}
              packages={packages}
              onReload={loadAllAdminData}
              onToast={showToast}
            />
          )}
          {activeTab === 'ai' && (
            <AiProvidersPanel
              providers={providers}
              onReload={loadAllAdminData}
              onToast={showToast}
            />
          )}
          {activeTab === 'storage' && (
            <StoragePanel
              storage={storage}
              onReload={loadAllAdminData}
              onToast={showToast}
            />
          )}
          {activeTab === 'analytics' && <AnalyticsPanel analytics={analytics} />}
          {activeTab === 'audit' && <AuditLogPanel logs={auditLogs} />}
          {activeTab === 'settings' && (
            <SettingsPanel
              settings={settings}
              onReload={loadAllAdminData}
              onToast={showToast}
            />
          )}
          {activeTab === 'templates' && (
            <TemplatesPanel
              templates={templates}
              onReload={loadAllAdminData}
              onToast={showToast}
            />
          )}
        </main>
      </div>

      {toast && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-50 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg"
        >
          <Activity className="w-3.5 h-3.5 text-teal-400" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
};

export default IdeaControlCenterApp;
