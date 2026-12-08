import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  KeyRound,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AiProviderType,
  DesignTemplateRecord,
  EcosystemAiProviderRecord,
  EcosystemAuditLogRecord,
  EcosystemSettingsRecord,
} from '../../types/ecosystem';
import {
  createAdminDesignTemplate,
  createControlCenterAiProvider,
  deleteAdminDesignTemplate,
  deleteControlCenterAiProvider,
  deleteControlCenterAsset,
  fetchCuratedPinterestEmbeds,
  formatBytes,
  formatIdr,
  saveCuratedPinterestEmbeds,
  testControlCenterAiProvider,
  updateAdminDesignTemplate,
  updateControlCenterAiProvider,
  updateControlCenterSettings,
  updateControlCenterStorageLimits,
  type ControlCenterAnalyticsPayload,
  type ControlCenterStorageData,
  type CuratedPinterestItem,
  type DesignPlatformTarget,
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

// ============================================================
// 7. AI & API PROVIDERS
// ============================================================

export const AiProvidersPanel: React.FC<{
  providers: EcosystemAiProviderRecord[];
  onReload: () => Promise<void>;
  onToast: (msg: string) => void;
}> = ({ providers, onReload, onToast }) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    providerType: 'gemini' as AiProviderType,
    name: 'Google Gemini',
    baseUrl: '',
    defaultModel: 'gemini-2.5-flash',
    availableModels: 'gemini-2.5-flash, gemini-2.5-pro',
    monthlyRequestLimit: 10000,
    apiKey: '',
    enabled: false,
  });
  const [busyId, setBusyId] = useState<string | null>(null);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      providerType: 'gemini',
      name: 'Google Gemini',
      baseUrl: '',
      defaultModel: 'gemini-2.5-flash',
      availableModels: 'gemini-2.5-flash, gemini-2.5-pro',
      monthlyRequestLimit: 10000,
      apiKey: '',
      enabled: false,
    });
    setModalOpen(true);
  };

  const openEdit = (p: EcosystemAiProviderRecord) => {
    setEditingId(p.id);
    setForm({
      providerType: p.providerType,
      name: p.name,
      baseUrl: p.baseUrl || '',
      defaultModel: p.defaultModel,
      availableModels: p.availableModels.join(', '),
      monthlyRequestLimit: p.monthlyRequestLimit,
      apiKey: '',
      enabled: p.enabled,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const models = form.availableModels
        .split(',')
        .map((m) => m.trim())
        .filter(Boolean);
      if (editingId) {
        await updateControlCenterAiProvider(editingId, {
          name: form.name,
          baseUrl: form.baseUrl || undefined,
          defaultModel: form.defaultModel,
          availableModels: models,
          monthlyRequestLimit: form.monthlyRequestLimit,
          enabled: form.enabled,
          ...(form.apiKey.trim() ? { apiKey: form.apiKey.trim() } : {}),
        });
        onToast(`Provider ${form.name} diperbarui.`);
      } else {
        await createControlCenterAiProvider({
          providerType: form.providerType,
          name: form.name,
          baseUrl: form.baseUrl || undefined,
          defaultModel: form.defaultModel,
          availableModels: models,
          monthlyRequestLimit: form.monthlyRequestLimit,
          apiKey: form.apiKey.trim() || undefined,
        });
        onToast(`Provider ${form.name} ditambahkan.`);
      }
      setModalOpen(false);
      await onReload();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal menyimpan provider AI.');
    }
  };

  const handleTest = async (id: string) => {
    setBusyId(id);
    try {
      const res = await testControlCenterAiProvider(id);
      onToast(res.message || 'Uji koneksi provider selesai.');
      await onReload();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Uji koneksi gagal.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteControlCenterAiProvider(id);
      onToast('Provider AI dihapus.');
      await onReload();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal menghapus provider.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900">AI & API Management</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Kredensial API disimpan terenkripsi AES-256-GCM di server dan tidak pernah dikembalikan sebagai plaintext.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Tambah Provider AI
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {providers.map((p) => (
          <div key={p.id} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 text-xs">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">{p.name}</h3>
                <div className="text-slate-500 mt-0.5 font-mono">
                  {p.providerType} · {p.defaultModel}
                </div>
              </div>
              <span
                className={
                  p.lastTestStatus === 'ok'
                    ? 'text-emerald-700 font-semibold'
                    : p.lastTestStatus === 'failed'
                    ? 'text-rose-700 font-semibold'
                    : 'text-amber-700 font-semibold'
                }
              >
                {p.lastTestStatus === 'ok'
                  ? 'Terhubung'
                  : p.lastTestStatus === 'failed'
                  ? 'Gagal'
                  : 'Belum diuji'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
              <div>
                <span className="text-slate-500">Status:</span>{' '}
                <strong className="text-slate-900">{p.enabled ? 'Aktif' : 'Nonaktif'}</strong>
              </div>
              <div>
                <span className="text-slate-500">Kunci API:</span>{' '}
                <strong className="font-mono text-slate-800">
                  {p.hasApiKey ? p.maskedApiKey || 'Tersimpan' : 'Belum diisi'}
                </strong>
              </div>
              <div>
                <span className="text-slate-500">Penggunaan:</span>{' '}
                <strong className="font-mono tabular-nums text-slate-900">
                  {p.requestsUsed} / {p.monthlyRequestLimit}
                </strong>
              </div>
              <div>
                <span className="text-slate-500">Cek terakhir:</span>{' '}
                <span className="font-mono tabular-nums text-slate-700">
                  {formatDateTime(p.lastTestedAt)}
                </span>
              </div>
            </div>

            {p.lastError && <div className="text-rose-700 text-[11px]">{p.lastError}</div>}

            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(p)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                >
                  Konfigurasi
                </button>
                <button
                  type="button"
                  disabled={busyId === p.id || !p.hasApiKey}
                  onClick={() => void handleTest(p.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-600 text-white font-semibold hover:bg-teal-700 disabled:opacity-40 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {busyId === p.id ? 'Menguji...' : 'Test Koneksi'}
                </button>
              </div>
              <button
                type="button"
                onClick={() => void handleDelete(p.id)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                title="Hapus provider"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={handleSave}
            className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 shadow-xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                {editingId ? 'Edit Provider AI' : 'Tambah Provider AI'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {!editingId && (
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Provider</span>
                <select
                  value={form.providerType}
                  onChange={(e) =>
                    setForm({ ...form, providerType: e.target.value as AiProviderType })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
                >
                  <option value="gemini">Google Gemini</option>
                  <option value="openai">OpenAI</option>
                  <option value="anthropic">Anthropic</option>
                  <option value="openrouter">OpenRouter</option>
                  <option value="custom">Custom Compatible</option>
                </select>
              </label>
            )}
            <label className="block space-y-1">
              <span className="font-semibold text-slate-700">Nama Tampilan</span>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                required
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Model Default</span>
                <input
                  type="text"
                  value={form.defaultModel}
                  onChange={(e) => setForm({ ...form, defaultModel: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
                  required
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Batas Request / Bulan</span>
                <input
                  type="number"
                  min={10}
                  value={form.monthlyRequestLimit}
                  onChange={(e) =>
                    setForm({ ...form, monthlyRequestLimit: Number(e.target.value) })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
                />
              </label>
            </div>
            <label className="block space-y-1">
              <span className="font-semibold text-slate-700">
                API Key {editingId ? '(kosongkan jika tidak mengubah)' : ''}
              </span>
              <div className="relative">
                <KeyRound className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={form.apiKey}
                  onChange={(e) => setForm({ ...form, apiKey: e.target.value })}
                  placeholder="Masukkan API key..."
                  className="w-full rounded-lg border border-slate-300 pl-8 pr-3 py-2 font-mono"
                />
              </div>
            </label>
            {editingId && (
              <label className="flex items-center gap-2 text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.enabled}
                  onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
                />
                <span>Aktifkan provider ini</span>
              </label>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 font-semibold text-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800 cursor-pointer"
              >
                Simpan Provider
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

// ============================================================
// 8. STORAGE
// ============================================================

export const StoragePanel: React.FC<{
  storage: ControlCenterStorageData | null;
  onReload: () => Promise<void>;
  onToast: (msg: string) => void;
}> = ({ storage, onReload, onToast }) => {
  const [designLimitMb, setDesignLimitMb] = useState(
    storage?.limits.defaultDesignStorageLimitMb || 500
  );
  const [studioLimitMb, setStudioLimitMb] = useState(
    storage?.limits.defaultStudioStorageLimitMb || 500
  );
  const [saving, setSaving] = useState(false);

  const handleSaveLimits = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateControlCenterStorageLimits({
        defaultDesignStorageLimitMb: designLimitMb,
        defaultStudioStorageLimitMb: studioLimitMb,
      });
      onToast('Batas penyimpanan diperbarui.');
      await onReload();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal memperbarui batas penyimpanan.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAsset = async (assetId: string) => {
    try {
      await deleteControlCenterAsset(assetId);
      onToast('Aset berhasil dihapus.');
      await onReload();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal menghapus aset.');
    }
  };

  if (!storage) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
        Memuat data penyimpanan...
      </div>
    );
  }

  const totalUsedBytes = storage.usageByProduct.idea_design.totalBytes;
  const designLimitBytes = storage.limits.defaultDesignStorageLimitMb * 1024 * 1024;
  const usedPercent = Math.min(
    100,
    designLimitBytes > 0 ? (totalUsedBytes / designLimitBytes) * 100 : 0
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <h2 className="text-sm font-bold text-slate-900">Kapasitas Penyimpanan IDEA Design</h2>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">
              {formatBytes(totalUsedBytes)}
            </span>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {storage.usageByProduct.idea_design.fileCount} file terunggah
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
            <div className="h-full bg-teal-600" style={{ width: `${Math.max(1, usedPercent)}%` }} />
          </div>
          <div className="pt-2 space-y-1.5 text-xs text-slate-600">
            <div className="font-semibold text-slate-800">Penggunaan per Pengguna</div>
            {storage.usageByUser.length === 0 ? (
              <div className="text-slate-500">Belum ada pengguna yang mengunggah aset.</div>
            ) : (
              storage.usageByUser.slice(0, 5).map((u) => (
                <div key={u.userId} className="flex items-center justify-between">
                  <span className="truncate">{u.name} ({u.email})</span>
                  <span className="font-mono tabular-nums shrink-0">
                    {formatBytes(u.bytes)} · {u.files} file
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <form onSubmit={handleSaveLimits} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 text-xs">
          <h2 className="text-sm font-bold text-slate-900">Pengaturan Batas Penyimpanan Default</h2>
          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="font-semibold text-slate-700">IDEA Design (MB / user)</span>
              <input
                type="number"
                min={50}
                value={designLimitMb}
                onChange={(e) => setDesignLimitMb(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-semibold text-slate-700">IDEA Studio (MB / user)</span>
              <input
                type="number"
                min={50}
                value={studioLimitMb}
                onChange={(e) => setStudioLimitMb(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
              />
            </label>
          </div>
          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Menyimpan...' : 'Simpan Batas'}
            </button>
          </div>
        </form>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h3 className="text-sm font-bold text-slate-900">Pengelolaan Aset ({storage.assets.length})</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-4">Nama File</th>
                <th className="py-2.5 px-4">Tipe</th>
                <th className="py-2.5 px-4 text-right">Ukuran</th>
                <th className="py-2.5 px-4">Diunggah</th>
                <th className="py-2.5 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {storage.assets.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    Belum ada aset gambar terunggah di IDEA Design.
                  </td>
                </tr>
              ) : (
                storage.assets.map((asset) => (
                  <tr key={asset.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 font-medium text-slate-900">{asset.originalName || asset.filename}</td>
                    <td className="py-2.5 px-4 font-mono text-slate-600">{asset.mimeType}</td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-800">
                      {formatBytes(asset.sizeBytes)}
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-slate-500">
                      {formatDateTime(asset.createdAt)}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => void handleDeleteAsset(asset.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="Hapus aset"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

// ============================================================
// 9. ANALYTICS
// ============================================================

export const AnalyticsPanel: React.FC<{
  analytics: ControlCenterAnalyticsPayload | null;
}> = ({ analytics }) => {
  if (!analytics) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
        Memuat laporan analitik...
      </div>
    );
  }

  const pkgEntries = Object.entries(analytics.subscriptionsByPackage);
  const statusEntries = Object.entries(analytics.subscriptionsByStatus);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Pendapatan Lunas', val: formatIdr(analytics.revenuePaidIdr) },
          { label: 'Proyek IDEA Studio', val: String(analytics.ideaStudioProjects) },
          { label: 'Proyek IDEA Design', val: String(analytics.ideaDesignProjects) },
          { label: 'Template Aktif', val: String(analytics.ideaDesignTemplates) },
        ].map((card) => (
          <div key={card.label} className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-xs text-slate-500">{card.label}</div>
            <div className="mt-1.5 text-xl font-bold font-mono tabular-nums text-slate-900">
              {card.val}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Distribusi Langganan per Paket</h3>
          {pkgEntries.length === 0 ? (
            <div className="text-xs text-slate-500">Belum ada langganan tercatat.</div>
          ) : (
            <div className="space-y-2.5 text-xs">
              {pkgEntries.map(([code, count]) => (
                <div key={code} className="flex items-center justify-between">
                  <span className="text-slate-700 font-medium font-mono">{code}</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {count} langganan
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Status Langganan Ekosistem</h3>
          <div className="space-y-2.5 text-xs">
            {statusEntries.map(([st, count]) => (
              <div key={st} className="flex items-center justify-between">
                <span className="capitalize text-slate-700 font-medium">{st}</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {count}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================
// 10. AUDIT LOG
// ============================================================

export const AuditLogPanel: React.FC<{
  logs: EcosystemAuditLogRecord[];
}> = ({ logs }) => {
  const [query, setQuery] = useState('');
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter(
      (l) =>
        l.summary.toLowerCase().includes(q) ||
        l.actorEmail.toLowerCase().includes(q) ||
        l.action.toLowerCase().includes(q) ||
        l.targetType.toLowerCase().includes(q)
    );
  }, [logs, query]);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Audit Log Ekosistem</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Mencatat aktor, waktu, objek, dan perubahan administratif.
          </p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter aktor atau aksi..."
            className="w-full rounded-lg border border-slate-200 pl-8 pr-3 py-2 text-xs outline-none focus:border-teal-600"
          />
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-4">Waktu</th>
                <th className="py-2.5 px-4">Aktor</th>
                <th className="py-2.5 px-4">Objek</th>
                <th className="py-2.5 px-4">Aksi</th>
                <th className="py-2.5 px-4">Ringkasan Perubahan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    Tidak ada log aktivitas ditemukan.
                  </td>
                </tr>
              ) : (
                filtered.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td className="py-2.5 px-4 text-slate-800">{log.actorEmail}</td>
                    <td className="py-2.5 px-4 font-mono text-slate-600">{log.targetType}</td>
                    <td className="py-2.5 px-4 font-mono text-slate-700">{log.action}</td>
                    <td className="py-2.5 px-4 text-slate-900">{log.summary}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// ============================================================
// 11. SETTINGS (termasuk Allowed Origins untuk Cross-Subdomain/Domain)
// ============================================================

export const SettingsPanel: React.FC<{
  settings: EcosystemSettingsRecord | null;
  onReload: () => Promise<void>;
  onToast: (msg: string) => void;
}> = ({ settings, onReload, onToast }) => {
  const [ecosystemName, setEcosystemName] = useState(settings?.ecosystemName || 'IDEA Ecosystem');
  const [enableProductSelector, setEnableProductSelector] = useState(
    settings?.enableProductSelector !== false
  );
  const [originsText, setOriginsText] = useState((settings?.allowedOrigins || []).join('\n'));
  const [saving, setSaving] = useState(false);

  // Curated Pinterest Explore Gallery (Official Board/Pin URLs)
  const [curatedItems, setCuratedItems] = useState<CuratedPinterestItem[]>([]);
  const [pinTitle, setPinTitle] = useState('');
  const [pinUrl, setPinUrl] = useState('');
  const [pinCategory, setPinCategory] = useState('Poster');
  const [pinNotes, setPinNotes] = useState('');
  const [savingCurated, setSavingCurated] = useState(false);

  useEffect(() => {
    void fetchCuratedPinterestEmbeds()
      .then((res) => setCuratedItems(res.items || []))
      .catch(() => {
        // ignore
      });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const allowedOrigins = originsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      await updateControlCenterSettings({
        ecosystemName,
        enableProductSelector,
        allowedOrigins,
      });
      onToast('Pengaturan ekosistem & daftar domain frontend disimpan.');
      await onReload();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddCuratedPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinUrl.trim()) return;
    setSavingCurated(true);
    try {
      const nextList = [
        ...curatedItems,
        {
          title: pinTitle.trim() || `Inspirasi ${pinCategory}`,
          url: pinUrl.trim(),
          category: pinCategory,
          notes: pinNotes.trim(),
        },
      ];
      const res = await saveCuratedPinterestEmbeds(nextList);
      setCuratedItems(res.items || []);
      setPinTitle('');
      setPinUrl('');
      setPinNotes('');
      onToast('Embed kurasi Pinterest Explore berhasil ditambahkan.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal menyimpan kurasi Pinterest.');
    } finally {
      setSavingCurated(false);
    }
  };

  const handleDeleteCuratedPin = async (id: string) => {
    setSavingCurated(true);
    try {
      const nextList = curatedItems.filter((item) => item.id !== id);
      const res = await saveCuratedPinterestEmbeds(nextList);
      setCuratedItems(res.items || []);
      onToast('Item kurasi Pinterest dihapus.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal menghapus kurasi Pinterest.');
    } finally {
      setSavingCurated(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl text-xs">
      <form onSubmit={handleSave} className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Pengaturan Sistem &amp; Akses Lintas Domain</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Daftarkan domain atau subdomain frontend terpisah yang diizinkan mengakses Backend IDEA Ecosystem.
          </p>
        </div>

        <label className="block space-y-1">
          <span className="font-semibold text-slate-700">Nama Ekosistem</span>
          <input
            type="text"
            value={ecosystemName}
            onChange={(e) => setEcosystemName(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
            required
          />
        </label>

        <label className="block space-y-1">
          <span className="font-semibold text-slate-700">
            Daftar Domain / Subdomain Frontend Diizinkan (1 origin per baris)
          </span>
          <textarea
            rows={5}
            value={originsText}
            onChange={(e) => setOriginsText(e.target.value)}
            placeholder={'https://design.idea.id\nhttps://admin.idea.id\nhttps://*.idea.id'}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
          />
          <span className="text-[11px] text-slate-500">
            Wildcard polos (*) ditolak demi keamanan sesi. Gunakan origin persis atau pola subdomain seperti https://*.idea.id.
          </span>
        </label>

        <label className="flex items-center gap-2 text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={enableProductSelector}
            onChange={(e) => setEnableProductSelector(e.target.checked)}
          />
          <span>Aktifkan Product Selector bagi pengguna dengan akses lebih dari satu produk</span>
        </label>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
          >
            {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
          </button>
        </div>
      </form>

      {/* Curated Pinterest Explore Official Embeds */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            Galeri Kurasi Pinterest Explore (Embed Resmi)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Tambahkan tautan Board (<span className="font-mono">pinterest.com/user/board/</span>) atau
            Pin (<span className="font-mono">pinterest.com/pin/...</span>) resmi agar tampil visual di
            tab Galeri Kurasi IDEA Design.
          </p>
        </div>

        <form onSubmit={handleAddCuratedPin} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={pinTitle}
              onChange={(e) => setPinTitle(e.target.value)}
              placeholder="Judul inspirasi (misal: Board Poster Kuliner)"
              className="rounded-lg border border-slate-300 px-3 py-2"
              required
            />
            <select
              value={pinCategory}
              onChange={(e) => setPinCategory(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 bg-white"
            >
              {['Poster', 'Produk', 'Minimalis', 'Warna', 'Layout', 'Konten Edukasi'].map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <input
            type="url"
            value={pinUrl}
            onChange={(e) => setPinUrl(e.target.value)}
            placeholder="https://www.pinterest.com/username/nama-board/ atau /pin/123456789/"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
            required
          />
          <input
            type="text"
            value={pinNotes}
            onChange={(e) => setPinNotes(e.target.value)}
            placeholder="Catatan singkat (opsional)"
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingCurated}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-600 text-white font-semibold hover:bg-teal-700 disabled:opacity-50 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{savingCurated ? 'Menyimpan...' : 'Tambah ke Galeri Kurasi'}</span>
            </button>
          </div>
        </form>

        {curatedItems.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-slate-500">
            Belum ada Board atau Pin kurasi terdaftar.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
            {curatedItems.map((item) => (
              <div key={item.id} className="p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-semibold text-slate-900 truncate">
                    {item.title} · <span className="text-slate-500 font-normal">{item.category}</span>
                  </div>
                  <div className="font-mono text-[11px] text-teal-700 truncate mt-0.5">{item.url}</div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDeleteCuratedPin(item.id)}
                  disabled={savingCurated}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                  title="Hapus kurasi"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

// ============================================================
// 12. SUPERADMIN TEMPLATE ENGINE
// ============================================================

export const TemplatesPanel: React.FC<{
  templates: DesignTemplateRecord[];
  onReload: () => Promise<void>;
  onToast: (msg: string) => void;
}> = ({ templates, onReload, onToast }) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Partial<DesignTemplateRecord>>({});

  const openCreate = () => {
    setEditing({
      name: '',
      description: '',
      category: 'Promosi produk',
      platform: 'instagram',
      tier: 'free',
      isActive: true,
      dimensions: { width: 1080, height: 1080, aspectLabel: '1:1' },
      background: '#0F172A',
    });
    setModalOpen(true);
  };

  const openEdit = (tpl: DesignTemplateRecord) => {
    setEditing({ ...tpl, dimensions: { ...tpl.dimensions } });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const w = editing.dimensions?.width || 1080;
      const h = editing.dimensions?.height || 1080;
      const bg = editing.background || '#0F172A';
      const starterFabric = editing.fabricJson || {
        version: '6.0.0',
        background: bg,
        objects: [
          {
            type: 'Textbox',
            text: editing.name || 'Judul Promo',
            left: 80,
            top: 140,
            width: Math.max(300, w - 160),
            fontSize: 64,
            fontWeight: '700',
            fontFamily: 'Plus Jakarta Sans',
            fill: '#FFFFFF',
          },
        ],
      };

      if (editing.id) {
        await updateAdminDesignTemplate(editing.id, {
          name: editing.name,
          description: editing.description,
          category: editing.category,
          platform: editing.platform,
          tier: editing.tier,
          isActive: editing.isActive,
          background: bg,
        });
        onToast(`Template ${editing.name} diperbarui.`);
      } else {
        await createAdminDesignTemplate({
          ...editing,
          dimensions: { width: w, height: h, aspectLabel: `${w}x${h}` },
          background: bg,
          fabricJson: starterFabric,
        });
        onToast(`Template ${editing.name} ditambahkan.`);
      }
      setModalOpen(false);
      await onReload();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal menyimpan template.');
    }
  };

  const handleDelete = async (tpl: DesignTemplateRecord) => {
    try {
      await deleteAdminDesignTemplate(tpl.id);
      onToast(`Template ${tpl.name} dihapus.`);
      await onReload();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal menghapus template.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Template Engine IDEA Design</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Kelola struktur template Fabric.js, kategori, akses Free/Premium, dan status aktif.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Buat Template
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {templates.map((tpl) => (
          <div key={tpl.id} className="rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col">
            <div
              className="h-32 flex items-center justify-center p-4 text-center"
              style={{ backgroundColor: tpl.background || '#0F172A' }}
            >
              <span className="text-sm font-bold text-white drop-shadow-xs line-clamp-2">
                {tpl.name}
              </span>
            </div>
            <div className="p-4 flex-1 flex flex-col justify-between gap-3 text-xs">
              <div>
                <div className="font-bold text-slate-900">{tpl.name}</div>
                <div className="text-slate-500 mt-0.5">
                  {tpl.category} · {tpl.platform} ·{' '}
                  <span className="font-mono tabular-nums">
                    {tpl.dimensions.width}×{tpl.dimensions.height}
                  </span>
                </div>
                <div className="mt-1 text-slate-600">
                  Tier: <strong className="capitalize">{tpl.tier}</strong> · Status:{' '}
                  <strong className={tpl.isActive ? 'text-emerald-700' : 'text-slate-400'}>
                    {tpl.isActive ? 'Aktif' : 'Nonaktif'}
                  </strong>
                </div>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => openEdit(tpl)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(tpl)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                  title="Hapus template"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={handleSave}
            className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 shadow-xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                {editing.id ? 'Edit Template' : 'Buat Template Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <label className="block space-y-1">
              <span className="font-semibold text-slate-700">Nama Template</span>
              <input
                type="text"
                value={editing.name || ''}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                required
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Kategori</span>
                <input
                  type="text"
                  value={editing.category || ''}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Platform</span>
                <select
                  value={editing.platform || 'instagram'}
                  onChange={(e) =>
                    setEditing({ ...editing, platform: e.target.value as DesignPlatformTarget })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
                >
                  <option value="instagram">Instagram</option>
                  <option value="facebook">Facebook</option>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="youtube">YouTube</option>
                  <option value="website">Website</option>
                  <option value="other">Lainnya</option>
                </select>
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Lebar (px)</span>
                <input
                  type="number"
                  min={200}
                  value={editing.dimensions?.width ?? 1080}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      dimensions: {
                        width: Number(e.target.value),
                        height: editing.dimensions?.height ?? 1080,
                        aspectLabel: editing.dimensions?.aspectLabel || '1:1',
                      },
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Tinggi (px)</span>
                <input
                  type="number"
                  min={200}
                  value={editing.dimensions?.height ?? 1080}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      dimensions: {
                        width: editing.dimensions?.width ?? 1080,
                        height: Number(e.target.value),
                        aspectLabel: editing.dimensions?.aspectLabel || '1:1',
                      },
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Tier</span>
                <select
                  value={editing.tier || 'free'}
                  onChange={(e) =>
                    setEditing({ ...editing, tier: e.target.value as 'free' | 'premium' })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
                >
                  <option value="free">Free</option>
                  <option value="premium">Premium</option>
                </select>
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Warna Latar</span>
                <input
                  type="color"
                  value={editing.background || '#0F172A'}
                  onChange={(e) => setEditing({ ...editing, background: e.target.value })}
                  className="w-full h-9 rounded-lg border border-slate-300 p-1 cursor-pointer"
                />
              </label>
            </div>
            <label className="flex items-center gap-2 text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={editing.isActive !== false}
                onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })}
              />
              <span>Aktifkan template di katalog IDEA Design</span>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 font-semibold text-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800 cursor-pointer"
              >
                Simpan Template
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
