import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {
  EcosystemPackageFeatures,
  EcosystemPackageRecord,
  EcosystemPaymentRecord,
  EcosystemProductId,
  EcosystemProductRecord,
  EcosystemSubscriptionRecord,
  EcosystemSubscriptionStatus,
} from '../../types/ecosystem';
import {
  confirmControlCenterPayment,
  createControlCenterPackage,
  createControlCenterPayment,
  createControlCenterSubscription,
  deleteControlCenterPackage,
  fetchControlCenterUserDetail,
  formatBytes,
  formatIdr,
  reconcileControlCenterPayment,
  updateControlCenterPackage,
  updateControlCenterProduct,
  updateControlCenterSubscription,
  type ControlCenterDashboardData,
  type ControlCenterUserDetail,
  type ControlCenterUserSummary,
} from '../../utils/ecosystemClient';

function formatDateTime(ts?: number | null): string {
  if (!ts) return '—';
  return new Date(ts).toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function statusTextColor(status: string): string {
  switch (status) {
    case 'active':
    case 'paid':
    case 'connected':
      return 'text-emerald-700 font-semibold';
    case 'trial':
    case 'pending':
    case 'maintenance':
    case 'untested':
      return 'text-amber-700 font-semibold';
    case 'expired':
    case 'suspended':
    case 'cancelled':
    case 'failed':
    case 'error':
      return 'text-rose-700 font-semibold';
    default:
      return 'text-slate-600 font-medium';
  }
}

// ============================================================
// 1. DASHBOARD
// ============================================================

export const DashboardPanel: React.FC<{
  dashboard: ControlCenterDashboardData | null;
  loading: boolean;
  onNavigate: (tab: string) => void;
}> = ({ dashboard, loading, onNavigate }) => {
  if (loading && !dashboard) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((idx) => (
            <div key={idx} className="h-24 rounded-xl border border-slate-200 bg-white animate-pulse" />
          ))}
        </div>
        <div className="h-64 rounded-xl border border-slate-200 bg-white animate-pulse" />
      </div>
    );
  }

  if (!dashboard) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Ringkasan ekosistem belum tersedia.
      </div>
    );
  }

  const kpis = [
    {
      label: 'Total Pengguna',
      value: String(dashboard.summary.totalUsers),
      detail: `${dashboard.summary.activeUsers} akun berstatus aktif`,
      target: 'users',
    },
    {
      label: 'Langganan Aktif',
      value: String(dashboard.summary.activeSubscriptions),
      detail: 'Status aktif & masa trial',
      target: 'subscriptions',
    },
    {
      label: 'Total Pendapatan',
      value: formatIdr(dashboard.summary.totalRevenueIdr),
      detail: `${dashboard.transactionSummary.paidCount} lunas · ${dashboard.transactionSummary.pendingCount} tertunda`,
      target: 'payments',
    },
    {
      label: 'Produk Aktif',
      value: String(dashboard.summary.activeProducts),
      detail: 'IDEA Design & IDEA Studio terisolasi',
      target: 'products',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <button
            key={kpi.label}
            type="button"
            onClick={() => onNavigate(kpi.target)}
            className="text-left rounded-xl border border-slate-200 bg-white p-5 hover:border-slate-300 transition-colors cursor-pointer"
          >
            <div className="text-xs font-medium text-slate-500">{kpi.label}</div>
            <div className="mt-2 text-2xl font-bold tracking-tight text-slate-900 font-mono tabular-nums">
              {kpi.value}
            </div>
            <div className="mt-1.5 text-xs text-slate-500">{kpi.detail}</div>
          </button>
        ))}
      </div>

      {/* Product Overview */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Ringkasan Produk Ekosistem</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Setiap produk berjalan dengan data, workspace, dan aturan akses yang terpisah.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('products')}
            className="text-xs font-semibold text-teal-700 hover:underline whitespace-nowrap cursor-pointer"
          >
            Kelola Produk
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-5">Produk</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4 text-right">Metrik Utama</th>
                <th className="py-2.5 px-5 text-right">Total Proyek</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {dashboard.productOverview.map((item) => (
                <tr key={item.productId} className="hover:bg-slate-50/70">
                  <td className="py-3 px-5 font-semibold text-slate-900">{item.name}</td>
                  <td className={`py-3 px-4 capitalize ${statusTextColor(item.status)}`}>
                    {item.status}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                    {item.productId === 'idea_studio'
                      ? `${item.publishedSites ?? 0} situs terbit`
                      : `${item.activeSubscriptions ?? 0} langganan aktif`}
                  </td>
                  <td className="py-3 px-5 text-right font-mono tabular-nums text-slate-800">
                    {item.totalProjects}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Two-column activity & transaction summaries */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Ringkasan Transaksi Terbaru</h2>
            <button
              type="button"
              onClick={() => onNavigate('payments')}
              className="text-xs font-semibold text-teal-700 hover:underline whitespace-nowrap cursor-pointer"
            >
              Semua Pembayaran
            </button>
          </div>
          {dashboard.transactionSummary.recentPayments.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              Belum ada transaksi pembayaran tercatat.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {dashboard.transactionSummary.recentPayments.slice(0, 6).map((tx) => (
                <div key={tx.id} className="px-5 py-3 flex items-center justify-between gap-4 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 truncate">
                      {tx.invoiceCode}
                    </div>
                    <div className="text-slate-500 mt-0.5">
                      {tx.packageName} · {tx.paymentMethod} · {formatDateTime(tx.createdAt)}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono tabular-nums font-semibold text-slate-900">
                      {formatIdr(tx.amountIdr)}
                    </div>
                    <div className={`capitalize text-[11px] ${statusTextColor(tx.status)}`}>
                      {tx.status}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Aktivitas Administrator Terbaru</h2>
            <button
              type="button"
              onClick={() => onNavigate('audit')}
              className="text-xs font-semibold text-teal-700 hover:underline whitespace-nowrap cursor-pointer"
            >
              Lihat Audit Log
            </button>
          </div>
          {dashboard.recentActivities.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              Belum ada aktivitas administrator tercatat.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {dashboard.recentActivities.slice(0, 6).map((log) => (
                <div key={log.id} className="px-5 py-3 text-xs">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-semibold text-slate-900 truncate">{log.summary}</span>
                    <span className="font-mono tabular-nums text-[11px] text-slate-500 shrink-0">
                      {formatDateTime(log.createdAt)}
                    </span>
                  </div>
                  <div className="text-slate-500 mt-0.5">
                    {log.actorEmail} · {log.targetType} · {log.action}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

// ============================================================
// 2. PRODUCTS
// ============================================================

export const ProductsPanel: React.FC<{
  products: EcosystemProductRecord[];
  onReload: () => Promise<void>;
  onToast: (msg: string) => void;
}> = ({ products, onReload, onToast }) => {
  const [editing, setEditing] = useState<EcosystemProductRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await updateControlCenterProduct(editing.id, {
        name: editing.name,
        tagline: editing.tagline,
        description: editing.description,
        frontendUrl: editing.frontendUrl,
        status: editing.status,
        modules: editing.modules,
        integrationConfig: editing.integrationConfig,
      });
      onToast(`Produk ${editing.name} diperbarui.`);
      setEditing(null);
      await onReload();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal memperbarui produk.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {products.map((prod) => (
          <div key={prod.id} className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">{prod.name}</h3>
                <p className="text-xs text-slate-500 mt-0.5">{prod.tagline}</p>
              </div>
              <span className={`text-xs capitalize ${statusTextColor(prod.status)}`}>
                {prod.status}
              </span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">{prod.description}</p>
            <div className="border-t border-slate-100 pt-3 space-y-1.5 text-xs text-slate-600">
              <div>
                <span className="text-slate-500">Modul aktif:</span>{' '}
                <span className="font-medium text-slate-800">{prod.modules.join(' · ')}</span>
              </div>
              <div>
                <span className="text-slate-500">URL Frontend:</span>{' '}
                <span className="font-mono text-slate-800">
                  {prod.frontendUrl || '—'}
                </span>
              </div>
              <div>
                <span className="text-slate-500">Mode Integrasi:</span>{' '}
                <span className="font-medium text-slate-800">
                  {prod.id === 'idea_studio'
                    ? 'Lapisan Kompatibilitas (SaaS Existing Dipertahankan)'
                    : 'Ekosistem Terisolasi (PWA + Fabric.js)'}
                </span>
              </div>
            </div>
            <div className="pt-2 flex items-center justify-between">
              <span className="text-[11px] font-mono text-slate-400">ID: {prod.id}</span>
              <button
                type="button"
                onClick={() => setEditing({ ...prod, integrationConfig: { ...prod.integrationConfig } })}
                className="px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                Edit Pengaturan Produk
              </button>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={handleSave}
            className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Edit Produk — {editing.name}</h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1 text-xs">
                <span className="font-semibold text-slate-700">Nama Produk</span>
                <input
                  type="text"
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  required
                />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="font-semibold text-slate-700">Status</span>
                <select
                  value={editing.status}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      status: e.target.value as EcosystemProductRecord['status'],
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
                >
                  <option value="active">Active</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="disabled">Disabled</option>
                </select>
              </label>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="font-semibold text-slate-700">Tagline</span>
              <input
                type="text"
                value={editing.tagline}
                onChange={(e) => setEditing({ ...editing, tagline: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </label>

            <label className="block space-y-1 text-xs">
              <span className="font-semibold text-slate-700">Deskripsi</span>
              <textarea
                rows={3}
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </label>

            <label className="block space-y-1 text-xs">
              <span className="font-semibold text-slate-700">URL Frontend / Subdomain</span>
              <input
                type="text"
                value={editing.frontendUrl || ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    frontendUrl: e.target.value,
                  })
                }
                placeholder="https://design.idea.id"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
              />
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

// ============================================================
// 3. USERS (Read-Only terhadap role IDEA Studio)
// ============================================================

export const UsersPanel: React.FC<{
  users: ControlCenterUserSummary[];
  onToast: (msg: string) => void;
}> = ({ users, onToast }) => {
  const [query, setQuery] = useState('');
  const [selectedDetail, setSelectedDetail] = useState<ControlCenterUserDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.ideaStudioRoleReadOnly.toLowerCase().includes(q)
    );
  }, [users, query]);

  const openDetail = async (userId: string) => {
    setLoadingDetail(true);
    try {
      const res = await fetchControlCenterUserDetail(userId);
      setSelectedDetail({
        user: res.user,
        subscriptions: res.subscriptions,
        payments: res.payments,
        designProjectsCount: res.designProjectsCount,
        designStorageBytes: res.designStorageBytes,
        recentActivities: res.recentActivities,
      });
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal memuat detail pengguna.');
    } finally {
      setLoadingDetail(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Daftar Pengguna Ekosistem</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Role dan hak akses IDEA Studio ditampilkan secara read-only agar mekanisme SaaS existing tetap terjaga.
          </p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama, email, role..."
            className="w-full rounded-lg border border-slate-200 pl-8 pr-3 py-2 text-xs outline-none focus:border-teal-600"
          />
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-4">Pengguna</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4">Role IDEA Studio (Read-Only)</th>
                <th className="py-2.5 px-4">Paket IDEA Design</th>
                <th className="py-2.5 px-4 text-right">Proyek</th>
                <th className="py-2.5 px-4 text-right">Total Transaksi</th>
                <th className="py-2.5 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    Tidak ada pengguna yang cocok dengan pencarian.
                  </td>
                </tr>
              ) : (
                filtered.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{u.name}</div>
                      <div className="text-slate-500">{u.email}</div>
                    </td>
                    <td className={`py-3 px-4 ${u.isActive ? 'text-emerald-700 font-semibold' : 'text-rose-700 font-semibold'}`}>
                      {u.isActive ? 'Aktif' : 'Nonaktif'}
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      {u.ideaStudioRoleReadOnly} · {u.ideaStudioPlanTierReadOnly}
                    </td>
                    <td className="py-3 px-4 text-slate-800">
                      {u.activeDesignSubscription?.packageName || 'Belum berlangganan'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {u.designProjectCount}D / {u.studioProjectCount}S
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-800">
                      {formatIdr(u.totalPaidIdr)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => void openDetail(u.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Detail
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {(selectedDetail || loadingDetail) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl bg-white border border-slate-200 p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                {selectedDetail ? `Detail Akun — ${selectedDetail.user.name}` : 'Memuat detail...'}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedDetail(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {selectedDetail && (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 border-b border-slate-200 pb-4">
                  <div>
                    <div className="text-slate-500">Email</div>
                    <div className="font-semibold text-slate-900 mt-0.5">{selectedDetail.user.email}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Role IDEA Studio (Read-Only)</div>
                    <div className="font-semibold text-slate-900 mt-0.5">
                      {selectedDetail.user.ideaStudioRoleReadOnly} ({selectedDetail.user.ideaStudioPlanTierReadOnly})
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Storage IDEA Design</div>
                    <div className="font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                      {formatBytes(selectedDetail.designStorageBytes)} · {selectedDetail.designProjectsCount} proyek
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="font-bold text-slate-900 mb-2">
                    Riwayat Subscription ({selectedDetail.subscriptions.length})
                  </h4>
                  {selectedDetail.subscriptions.length === 0 ? (
                    <div className="text-slate-500">Belum ada langganan IDEA Design.</div>
                  ) : (
                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                      {selectedDetail.subscriptions.map((sub) => (
                        <div key={sub.id} className="px-3 py-2 flex items-center justify-between">
                          <span>
                            {sub.packageName} · {sub.productId}
                          </span>
                          <span className={`capitalize ${statusTextColor(sub.status)}`}>
                            {sub.status} · berakhir {formatDateTime(sub.expiresAt)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <h4 className="font-bold text-slate-900 mb-2">
                    Riwayat Transaksi ({selectedDetail.payments.length})
                  </h4>
                  {selectedDetail.payments.length === 0 ? (
                    <div className="text-slate-500">Belum ada transaksi.</div>
                  ) : (
                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                      {selectedDetail.payments.map((pay) => (
                        <div key={pay.id} className="px-3 py-2 flex items-center justify-between">
                          <span>
                            {pay.invoiceCode} · {pay.paymentMethod}
                          </span>
                          <span className="font-mono tabular-nums">
                            {formatIdr(pay.amountIdr)} · {pay.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================
// 4. PACKAGES
// ============================================================

export const PackagesPanel: React.FC<{
  packages: EcosystemPackageRecord[];
  onReload: () => Promise<void>;
  onToast: (msg: string) => void;
}> = ({ packages, onReload, onToast }) => {
  const [productFilter, setProductFilter] = useState<'all' | EcosystemProductId>('idea_design');
  const [modalPkg, setModalPkg] = useState<Partial<EcosystemPackageRecord> | null>(null);
  const [featuresText, setFeaturesText] = useState('');
  const [saving, setSaving] = useState(false);

  const visiblePackages = useMemo(
    () =>
      productFilter === 'all'
        ? packages
        : packages.filter((p) => p.productId === productFilter),
    [packages, productFilter]
  );

  const defaultFeatures: EcosystemPackageFeatures = {
    fullEditor: true,
    templates: true,
    premiumTemplates: false,
    basicRemoveBg: true,
    cloudRemoveBg: false,
    conversationalAssistant: false,
    chatEditorCommands: false,
    byoApiEnabled: false,
    aiGenerateImage: false,
    aiGenerateBackground: false,
    aiImageEditing: false,
    aiImageEnhancement: false,
    aiImageVariations: false,
    pinterestExplore: true,
    offlinePwa: true,
  };

  const openEditor = (pkg?: EcosystemPackageRecord) => {
    if (pkg) {
      setModalPkg({ ...pkg, features: { ...pkg.features } });
      setFeaturesText((pkg.featureLabels || []).join('\n'));
    } else {
      setModalPkg({
        productId: productFilter === 'all' ? 'idea_design' : productFilter,
        name: '',
        code: 'idea_custom',
        priceIdr: 305000,
        durationDays: 90,
        durationLabel: '3 bulan',
        maxProjects: 50,
        storageLimitMb: 500,
        aiMonthlyQuota: 0,
        trialDays: 0,
        isActive: true,
        description: '',
        features: { ...defaultFeatures },
      });
      setFeaturesText('Full editor\nTemplate\nExport PNG & JPG');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalPkg) return;
    setSaving(true);
    try {
      const payload: Partial<EcosystemPackageRecord> = {
        ...modalPkg,
        featureLabels: featuresText
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean),
      };
      if (modalPkg.id) {
        await updateControlCenterPackage(modalPkg.id, payload);
        onToast(`Paket ${modalPkg.name} diperbarui.`);
      } else {
        await createControlCenterPackage(payload);
        onToast(`Paket baru ${modalPkg.name} ditambahkan.`);
      }
      setModalPkg(null);
      await onReload();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal menyimpan paket.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (pkg: EcosystemPackageRecord) => {
    try {
      await deleteControlCenterPackage(pkg.id);
      onToast(`Paket ${pkg.name} dihapus.`);
      await onReload();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal menghapus paket.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {[
            { id: 'idea_design', label: 'IDEA Design' },
            { id: 'idea_studio', label: 'IDEA Studio' },
            { id: 'all', label: 'Semua Produk' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setProductFilter(tab.id as 'all' | EcosystemProductId)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                productFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => openEditor()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Tambah Paket
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {visiblePackages.map((pkg) => (
          <div key={pkg.id} className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{pkg.name}</h3>
                  <div className="text-xs text-slate-500 mt-0.5 font-mono">
                    {pkg.productId} · {pkg.code}
                  </div>
                </div>
                <span className={`text-xs ${pkg.isActive ? 'text-emerald-700 font-semibold' : 'text-slate-400'}`}>
                  {pkg.isActive ? 'Aktif' : 'Nonaktif'}
                </span>
              </div>

              <div className="text-xl font-bold text-slate-900 font-mono tabular-nums">
                {formatIdr(pkg.priceIdr)}{' '}
                <span className="text-xs font-sans font-normal text-slate-500">
                  / {pkg.durationLabel}
                </span>
              </div>

              <div className="text-xs text-slate-600 space-y-1 border-t border-slate-100 pt-3">
                <div>
                  Batas proyek: <strong className="font-mono tabular-nums">{pkg.maxProjects}</strong> · Storage:{' '}
                  <strong className="font-mono tabular-nums">{pkg.storageLimitMb} MB</strong>
                </div>
                <div>
                  Asisten Chat: <strong>{pkg.features.conversationalAssistant ? 'Aktif' : 'Tidak'}</strong> · BYO AI API:{' '}
                  <strong>{pkg.features.byoApiEnabled ? 'Aktif' : 'Tidak'}</strong>
                </div>
                <div>
                  Template Premium: <strong>{pkg.features.premiumTemplates ? 'Aktif' : 'Tidak'}</strong> · Masa Trial:{' '}
                  <strong className="font-mono tabular-nums">{pkg.trialDays} hari</strong>
                </div>
              </div>

              <ul className="text-xs text-slate-600 space-y-1 border-t border-slate-100 pt-3">
                {(pkg.featureLabels || []).slice(0, 6).map((feat, i) => (
                  <li key={i}>— {feat}</li>
                ))}
                {(pkg.featureLabels || []).length > 6 && (
                  <li className="text-slate-400">+{(pkg.featureLabels || []).length - 6} fitur lainnya</li>
                )}
              </ul>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => openEditor(pkg)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                Edit Paket
              </button>
              <button
                type="button"
                onClick={() => void handleDelete(pkg)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                title="Hapus paket"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {modalPkg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={handleSave}
            className="w-full max-w-xl max-h-[88vh] overflow-y-auto rounded-2xl bg-white border border-slate-200 p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                {modalPkg.id ? `Edit Paket — ${modalPkg.name}` : 'Buat Paket Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setModalPkg(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Nama Paket</span>
                <input
                  type="text"
                  value={modalPkg.name || ''}
                  onChange={(e) => setModalPkg({ ...modalPkg, name: e.target.value })}
                  required
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Kode Paket</span>
                <input
                  type="text"
                  value={modalPkg.code || ''}
                  onChange={(e) => setModalPkg({ ...modalPkg, code: e.target.value })}
                  disabled={Boolean(modalPkg.id)}
                  required
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono disabled:bg-slate-50"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Produk</span>
                <select
                  value={modalPkg.productId || 'idea_design'}
                  onChange={(e) =>
                    setModalPkg({ ...modalPkg, productId: e.target.value as EcosystemProductId })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
                >
                  <option value="idea_design">IDEA Design</option>
                  <option value="idea_studio">IDEA Studio</option>
                </select>
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Harga (IDR)</span>
                <input
                  type="number"
                  min={0}
                  value={modalPkg.priceIdr ?? 0}
                  onChange={(e) => setModalPkg({ ...modalPkg, priceIdr: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Durasi (hari)</span>
                <input
                  type="number"
                  min={1}
                  value={modalPkg.durationDays ?? 90}
                  onChange={(e) =>
                    setModalPkg({ ...modalPkg, durationDays: Number(e.target.value) })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Label Durasi</span>
                <input
                  type="text"
                  value={modalPkg.durationLabel || ''}
                  onChange={(e) => setModalPkg({ ...modalPkg, durationLabel: e.target.value })}
                  placeholder="3 bulan"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Maks. Proyek</span>
                <input
                  type="number"
                  min={1}
                  value={modalPkg.maxProjects ?? 50}
                  onChange={(e) =>
                    setModalPkg({ ...modalPkg, maxProjects: Number(e.target.value) })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Kapasitas Storage (MB)</span>
                <input
                  type="number"
                  min={10}
                  value={modalPkg.storageLimitMb ?? 500}
                  onChange={(e) =>
                    setModalPkg({ ...modalPkg, storageLimitMb: Number(e.target.value) })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Masa Trial (hari)</span>
                <input
                  type="number"
                  min={0}
                  value={modalPkg.trialDays ?? 0}
                  onChange={(e) => setModalPkg({ ...modalPkg, trialDays: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
                />
              </label>
              <label className="flex items-center gap-2 text-slate-700 cursor-pointer pt-4">
                <input
                  type="checkbox"
                  checked={modalPkg.isActive !== false}
                  onChange={(e) => setModalPkg({ ...modalPkg, isActive: e.target.checked })}
                />
                <span className="font-semibold">Paket Aktif</span>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs pt-1">
              {(
                [
                  { key: 'conversationalAssistant', label: 'Akses Conversational Assistant' },
                  { key: 'chatEditorCommands', label: 'Perintah Chat ke Editor' },
                  { key: 'byoApiEnabled', label: 'Setting AI API Sendiri (BYO Key)' },
                  { key: 'premiumTemplates', label: 'Akses Template Premium' },
                  { key: 'cloudRemoveBg', label: 'Remove Background Cloud' },
                  { key: 'aiGenerateImage', label: 'AI Generate Image & Background' },
                ] as Array<{ key: keyof EcosystemPackageFeatures; label: string }>
              ).map((flag) => (
                <label key={flag.key} className="flex items-center gap-2 text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(modalPkg.features?.[flag.key])}
                    onChange={(e) =>
                      setModalPkg({
                        ...modalPkg,
                        features: {
                          ...(modalPkg.features || defaultFeatures),
                          [flag.key]: e.target.checked,
                        },
                      })
                    }
                    className="rounded border-slate-300"
                  />
                  <span>{flag.label}</span>
                </label>
              ))}
            </div>

            <label className="block space-y-1 text-xs">
              <span className="font-semibold text-slate-700">Daftar Label Fitur (1 baris per fitur)</span>
              <textarea
                rows={4}
                value={featuresText}
                onChange={(e) => setFeaturesText(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalPkg(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'Menyimpan...' : 'Simpan Paket'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

// ============================================================
// 5. SUBSCRIPTIONS
// ============================================================

export const SubscriptionsPanel: React.FC<{
  subscriptions: EcosystemSubscriptionRecord[];
  users: ControlCenterUserSummary[];
  packages: EcosystemPackageRecord[];
  onReload: () => Promise<void>;
  onToast: (msg: string) => void;
}> = ({ subscriptions, users, packages, onReload, onToast }) => {
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    userId: users[0]?.id || '',
    packageId: packages.find((p) => p.productId === 'idea_design')?.id || packages[0]?.id || '',
    status: 'active' as EcosystemSubscriptionStatus,
    graceDays: 3,
    notes: '',
  });
  const [busyId, setBusyId] = useState<string | null>(null);

  const userMap = useMemo(() => new Map(users.map((u) => [u.id, u])), [users]);
  const pkgMap = useMemo(() => new Map(packages.map((p) => [p.id, p])), [packages]);

  const filtered = useMemo(
    () =>
      statusFilter === 'all'
        ? subscriptions
        : subscriptions.filter((s) => s.status === statusFilter),
    [subscriptions, statusFilter]
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createControlCenterSubscription({
        userId: form.userId || users[0]?.id || '',
        packageId: form.packageId || packages[0]?.id || '',
        status: form.status,
        graceDays: form.graceDays,
        notes: form.notes,
      });
      onToast('Langganan baru berhasil dibuat.');
      setCreateOpen(false);
      await onReload();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal membuat langganan.');
    }
  };

  const runAction = async (
    subId: string,
    patch: Parameters<typeof updateControlCenterSubscription>[1],
    label: string
  ) => {
    setBusyId(subId);
    try {
      await updateControlCenterSubscription(subId, patch);
      onToast(label);
      await onReload();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal memperbarui langganan.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {['all', 'active', 'trial', 'pending', 'expired', 'suspended', 'cancelled'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-2.5 py-1.5 text-xs font-semibold rounded-md capitalize transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === st
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {st === 'all' ? 'Semua' : st}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            setForm((prev) => ({
              ...prev,
              userId: prev.userId || users[0]?.id || '',
              packageId:
                prev.packageId ||
                packages.find((p) => p.productId === 'idea_design')?.id ||
                packages[0]?.id ||
                '',
            }));
            setCreateOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Aktifkan Langganan
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-4">Pengguna</th>
                <th className="py-2.5 px-4">Paket</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4">Berakhir</th>
                <th className="py-2.5 px-4">Ubah Paket</th>
                <th className="py-2.5 px-4 text-right">Aksi Cepat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    Belum ada langganan pada filter ini.
                  </td>
                </tr>
              ) : (
                filtered.map((sub) => {
                  const u = userMap.get(sub.userId);
                  const pkg = pkgMap.get(sub.packageId);
                  return (
                    <tr key={sub.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{u?.name || sub.userId}</div>
                        <div className="text-slate-500">{u?.email || sub.productId}</div>
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-800">
                        {pkg?.name || sub.packageId}
                      </td>
                      <td className={`py-3 px-4 capitalize ${statusTextColor(sub.status)}`}>
                        {sub.status}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-600">
                        {formatDateTime(sub.expiresAt)}
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={sub.packageId}
                          disabled={busyId === sub.id}
                          onChange={(e) =>
                            void runAction(
                              sub.id,
                              { packageId: e.target.value },
                              'Paket langganan diperbarui.'
                            )
                          }
                          className="rounded-lg border border-slate-200 px-2 py-1 text-xs bg-white"
                        >
                          {packages
                            .filter((p) => p.productId === sub.productId)
                            .map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name}
                              </option>
                            ))}
                        </select>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {sub.status !== 'active' && (
                            <button
                              type="button"
                              disabled={busyId === sub.id}
                              onClick={() =>
                                void runAction(sub.id, { action: 'activate' }, 'Langganan diaktifkan.')
                              }
                              className="px-2.5 py-1 rounded-md bg-teal-600 text-white font-semibold hover:bg-teal-700 cursor-pointer"
                            >
                              Aktifkan
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busyId === sub.id}
                            onClick={() =>
                              void runAction(sub.id, { action: 'renew' }, 'Langganan diperpanjang.')
                            }
                            className="px-2.5 py-1 rounded-md border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer"
                          >
                            Perpanjang
                          </button>
                          {sub.status === 'active' && (
                            <button
                              type="button"
                              disabled={busyId === sub.id}
                              onClick={() =>
                                void runAction(sub.id, { action: 'suspend' }, 'Langganan ditangguhkan.')
                              }
                              className="px-2.5 py-1 rounded-md border border-rose-200 text-rose-700 font-semibold hover:bg-rose-50 cursor-pointer"
                            >
                              Suspend
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 shadow-xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Aktifkan Langganan IDEA Design</h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <label className="block space-y-1">
              <span className="font-semibold text-slate-700">Pengguna</span>
              <select
                value={form.userId}
                onChange={(e) => setForm({ ...form, userId: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
                required
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.email})
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1">
              <span className="font-semibold text-slate-700">Paket IDEA Design</span>
              <select
                value={form.packageId}
                onChange={(e) => setForm({ ...form, packageId: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
                required
              >
                {packages
                  .filter((p) => p.productId === 'idea_design')
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {formatIdr(p.priceIdr)} / {p.durationLabel}
                    </option>
                  ))}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Status Awal</span>
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value as EcosystemSubscriptionStatus })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
                >
                  <option value="active">Active</option>
                  <option value="trial">Trial</option>
                  <option value="pending">Pending</option>
                </select>
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Grace Period (hari)</span>
                <input
                  type="number"
                  min={0}
                  value={form.graceDays}
                  onChange={(e) => setForm({ ...form, graceDays: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
                />
              </label>
            </div>
            <label className="block space-y-1">
              <span className="font-semibold text-slate-700">Catatan</span>
              <input
                type="text"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Opsional..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 font-semibold text-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800 cursor-pointer"
              >
                Simpan Langganan
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

// ============================================================
// 6. PAYMENTS
// ============================================================

export const PaymentsPanel: React.FC<{
  payments: EcosystemPaymentRecord[];
  users: ControlCenterUserSummary[];
  packages: EcosystemPackageRecord[];
  onReload: () => Promise<void>;
  onToast: (msg: string) => void;
}> = ({ payments, users, packages, onReload, onToast }) => {
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    userId: users[0]?.id || '',
    packageId: packages.find((p) => p.productId === 'idea_design')?.id || '',
    amountIdr: 305000,
    paymentMethod: 'bank_transfer',
    referenceNote: '',
  });
  const [busyId, setBusyId] = useState<string | null>(null);

  const userMap = useMemo(() => new Map(users.map((u) => [u.id, u])), [users]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createControlCenterPayment({
        userId: form.userId || users[0]?.id || '',
        packageId: form.packageId || packages.find((p) => p.productId === 'idea_design')?.id || '',
        amountIdr: form.amountIdr,
        paymentMethod: form.paymentMethod,
        referenceNote: form.referenceNote || undefined,
      });
      onToast('Transaksi pembayaran dicatat.');
      setCreateOpen(false);
      await onReload();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal mencatat pembayaran.');
    }
  };

  const handleConfirm = async (id: string) => {
    setBusyId(id);
    try {
      await confirmControlCenterPayment(id);
      onToast('Pembayaran dikonfirmasi & langganan otomatis diaktifkan.');
      await onReload();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal mengonfirmasi pembayaran.');
    } finally {
      setBusyId(null);
    }
  };

  const handleReconcile = async (id: string) => {
    setBusyId(id);
    try {
      await reconcileControlCenterPayment(id);
      onToast('Transaksi berhasil direkonsiliasi.');
      await onReload();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal rekonsiliasi.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Manajemen Pembayaran & Rekonsiliasi</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Konfirmasi pembayaran akan mengaktifkan atau memperpanjang paket terkait secara otomatis.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            const defaultPkg = packages.find((p) => p.productId === 'idea_design');
            setForm((prev) => ({
              ...prev,
              userId: prev.userId || users[0]?.id || '',
              packageId: prev.packageId || defaultPkg?.id || '',
              amountIdr: defaultPkg?.priceIdr || prev.amountIdr,
            }));
            setCreateOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Catat Transaksi
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-4">Invoice</th>
                <th className="py-2.5 px-4">Pengguna</th>
                <th className="py-2.5 px-4">Metode</th>
                <th className="py-2.5 px-4 text-right">Nominal</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4">Rekonsiliasi</th>
                <th className="py-2.5 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {payments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    Belum ada catatan pembayaran.
                  </td>
                </tr>
              ) : (
                payments.map((pay) => {
                  const u = userMap.get(pay.userId);
                  return (
                    <tr key={pay.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono font-semibold text-slate-900">
                        {pay.invoiceCode}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">{u?.name || pay.userName || pay.userId}</div>
                        <div className="text-slate-500">{formatDateTime(pay.createdAt)}</div>
                      </td>
                      <td className="py-3 px-4 text-slate-700">{pay.paymentMethod}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {formatIdr(pay.amountIdr)}
                      </td>
                      <td className={`py-3 px-4 capitalize ${statusTextColor(pay.status)}`}>
                        {pay.status}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {pay.reconciled ? 'Sudah direkonsiliasi' : 'Belum'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {pay.status === 'pending' && (
                            <button
                              type="button"
                              disabled={busyId === pay.id}
                              onClick={() => void handleConfirm(pay.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-teal-600 text-white font-semibold hover:bg-teal-700 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Konfirmasi
                            </button>
                          )}
                          {pay.status === 'paid' && !pay.reconciled && (
                            <button
                              type="button"
                              disabled={busyId === pay.id}
                              onClick={() => void handleReconcile(pay.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer"
                            >
                              <RefreshCw className="w-3 h-3" />
                              Rekonsiliasi
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 shadow-xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Catat Transaksi Pembayaran</h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <label className="block space-y-1">
              <span className="font-semibold text-slate-700">Pengguna</span>
              <select
                value={form.userId}
                onChange={(e) => setForm({ ...form, userId: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.email})
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1">
              <span className="font-semibold text-slate-700">Paket</span>
              <select
                value={form.packageId}
                onChange={(e) => {
                  const chosen = packages.find((p) => p.id === e.target.value);
                  setForm({
                    ...form,
                    packageId: e.target.value,
                    amountIdr: chosen ? chosen.priceIdr : form.amountIdr,
                  });
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
              >
                {packages
                  .filter((p) => p.productId === 'idea_design')
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({formatIdr(p.priceIdr)})
                    </option>
                  ))}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Nominal (IDR)</span>
                <input
                  type="number"
                  min={0}
                  value={form.amountIdr}
                  onChange={(e) => setForm({ ...form, amountIdr: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
                  required
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Metode</span>
                <select
                  value={form.paymentMethod}
                  onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
                >
                  <option value="bank_transfer">Transfer Bank</option>
                  <option value="qris">QRIS</option>
                  <option value="va_manual">Virtual Account</option>
                  <option value="ewallet">E-Wallet</option>
                </select>
              </label>
            </div>
            <label className="block space-y-1">
              <span className="font-semibold text-slate-700">Kode Referensi / Catatan Transfer</span>
              <input
                type="text"
                value={form.referenceNote}
                onChange={(e) => setForm({ ...form, referenceNote: e.target.value })}
                placeholder="TRF-2026-001"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 font-semibold text-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800 cursor-pointer"
              >
                Simpan Transaksi
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
