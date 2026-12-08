import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Lock,
  LogOut,
  Plus,
  Trash2,
} from 'lucide-react';
import { LoginPage } from '../LoginPage';
import { fetchAuthMe, logoutUser, type AuthMeResponse } from '../../utils/authClient';
import type { AuthUser } from '../../types/builder';
import type {
  DesignProjectRecord,
  DesignTemplateRecord,
  EcosystemMeResponse,
  EcosystemPackageRecord,
} from '../../types/ecosystem';
import {
  createDesignProject,
  deleteDesignProject,
  fetchDesignProjects,
  fetchDesignTemplates,
  fetchEcosystemMe,
  fetchPublicDesignPackages,
  formatIdr,
  type DesignPlatformTarget,
} from '../../utils/ecosystemClient';
import {
  deleteLocalDesignProject,
  listLocalDesignProjects,
  saveLocalDesignProject,
} from '../../utils/designLocalStore';
import { OfflineIndicator, PWAInstallButton } from '../ecosystem/PWAInstallPrompt';
import { DesignWorkspaceView } from './DesignWorkspaceView';

const PLATFORMS: Array<{ id: DesignPlatformTarget; label: string }> = [
  { id: 'instagram', label: 'Instagram' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'whatsapp', label: 'WhatsApp' },
  { id: 'youtube', label: 'YouTube' },
  { id: 'website', label: 'Website' },
  { id: 'other', label: 'Lainnya' },
];

const SIZE_PRESETS: Array<{ label: string; width: number; height: number }> = [
  { label: '1:1', width: 1080, height: 1080 },
  { label: '4:5', width: 1080, height: 1350 },
  { label: '9:16', width: 1080, height: 1920 },
  { label: '16:9', width: 1920, height: 1080 },
];

const DESIGN_TYPES = [
  'Promosi produk',
  'Poster',
  'Konten edukasi',
  'Ucapan',
  'Pengumuman',
  'Lainnya',
];

const START_MODES = [
  { id: 'template', label: 'Gunakan template' },
  { id: 'background', label: 'Mulai dari background' },
  { id: 'blank', label: 'Kanvas kosong' },
  { id: 'recommend', label: 'Rekomendasi IDEA' },
] as const;

export const IdeaDesignApp: React.FC = () => {
  const [authState, setAuthState] = useState<AuthMeResponse | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [ecoMe, setEcoMe] = useState<EcosystemMeResponse | null>(null);
  const [packages, setPackages] = useState<EcosystemPackageRecord[]>([]);
  const [projects, setProjects] = useState<DesignProjectRecord[]>([]);
  const [readOnlyMode, setReadOnlyMode] = useState(false);
  const [templates, setTemplates] = useState<Array<DesignTemplateRecord & { locked?: boolean }>>([]);
  const [activeProject, setActiveProject] = useState<DesignProjectRecord | null>(null);
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Step-by-step Conversational Flow (Master Prompt V2 Section 7.4 & 18.2)
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedPlatform, setSelectedPlatform] = useState<DesignPlatformTarget>('instagram');
  const [selectedSize, setSelectedSize] = useState<{ label: string; width: number; height: number }>(
    SIZE_PRESETS[0]
  );
  const [customWidth, setCustomWidth] = useState(1200);
  const [customHeight, setCustomHeight] = useState(1200);
  const [useCustomSize, setUseCustomSize] = useState(false);
  const [selectedType, setSelectedType] = useState('Promosi produk');
  const [selectedBgColor, setSelectedBgColor] = useState('#0F172A');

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

  const loadWorkspaceData = useCallback(async () => {
    if (!authState?.authenticated) return;
    const localProjects = await listLocalDesignProjects();

    try {
      const [meRes, pkgRes, projRes, tplRes] = await Promise.all([
        fetchEcosystemMe(),
        fetchPublicDesignPackages(),
        fetchDesignProjects(),
        fetchDesignTemplates(),
      ]);
      setEcoMe(meRes);
      setPackages(pkgRes.packages);
      setReadOnlyMode(Boolean(projRes.readOnly));
      setTemplates(tplRes.templates);

      // Merge cloud projects with any local-only offline projects
      const mergedMap = new Map<string, DesignProjectRecord>();
      for (const lp of localProjects) mergedMap.set(lp.id, lp);
      for (const cp of projRes.projects) {
        mergedMap.set(cp.id, cp);
        void saveLocalDesignProject(cp);
      }
      setProjects(
        Array.from(mergedMap.values()).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
      );
    } catch {
      // Offline local-first fallback for authenticated users
      setProjects(localProjects);
    }
  }, [authState]);

  useEffect(() => {
    void loadWorkspaceData();
  }, [loadWorkspaceData]);

  const filteredTemplates = useMemo(() => {
    return templates.filter((t) => t.isActive !== false);
  }, [templates]);

  const startProject = async (opts: {
    startMode: 'template' | 'background' | 'blank' | 'recommend';
    template?: DesignTemplateRecord & { locked?: boolean };
  }) => {
    if (opts.template?.locked) {
      setNotice('Template ini khusus paket IDEA Plus Asisten atau IDEA Plus Setting API.');
      return;
    }

    setCreating(true);
    setNotice(null);
    const width = opts.template
      ? opts.template.dimensions.width
      : useCustomSize
      ? Math.max(200, customWidth)
      : selectedSize.width;
    const height = opts.template
      ? opts.template.dimensions.height
      : useCustomSize
      ? Math.max(200, customHeight)
      : selectedSize.height;
    const ratioLabel = opts.template
      ? opts.template.dimensions.aspectLabel || `${opts.template.dimensions.width}x${opts.template.dimensions.height}`
      : useCustomSize
      ? `${width}x${height}`
      : selectedSize.label;
    const bgColor =
      opts.template?.background ||
      (opts.startMode === 'background'
        ? selectedBgColor
        : opts.startMode === 'recommend'
        ? '#0F172A'
        : '#FFFFFF');
    const title = opts.template
      ? `${opts.template.name} — Edit`
      : `${selectedType} ${selectedPlatform.charAt(0).toUpperCase() + selectedPlatform.slice(1)}`;

    const starterFabricJson = opts.template
      ? undefined
      : {
          version: '6.0.0',
          background: bgColor,
          objects:
            opts.startMode === 'recommend'
              ? [
                  {
                    type: 'Textbox',
                    text: selectedType,
                    left: Math.round(width * 0.1),
                    top: Math.round(height * 0.16),
                    width: Math.round(width * 0.8),
                    fontSize: Math.round(width * 0.068),
                    fontWeight: '700',
                    fontFamily: 'Plus Jakarta Sans',
                    fill: '#FFFFFF',
                    textAlign: 'center',
                  },
                ]
              : [],
        };

    try {
      const res = await createDesignProject({
        title,
        platform: opts.template?.platform || selectedPlatform,
        designType: selectedType,
        dimensions: { width, height, aspectLabel: ratioLabel },
        sourceTemplateId: opts.template?.id,
        fabricJson: starterFabricJson,
      });
      await saveLocalDesignProject(res.project);
      setProjects((prev) => [res.project, ...prev.filter((p) => p.id !== res.project.id)]);
      setActiveProject(res.project);
    } catch (err) {
      // If offline or no active subscription yet, offer local-only draft fallback ONLY if network error
      const msg = err instanceof Error ? err.message : 'Gagal membuat proyek desain.';
      setNotice(msg);
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteProject = async (proj: DesignProjectRecord) => {
    try {
      if (navigator.onLine) {
        await deleteDesignProject(proj.id);
      }
      await deleteLocalDesignProject(proj.id);
      setProjects((prev) => prev.filter((p) => p.id !== proj.id));
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Gagal menghapus proyek.');
    }
  };

  if (authChecking) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-[#F8FAFC] text-xs text-slate-500">
        Memuat IDEA Design...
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

  if (activeProject) {
    return (
      <>
        <DesignWorkspaceView
          project={activeProject}
          effectivePackage={ecoMe?.ideaDesignAccess.effectivePackage || null}
          readOnly={readOnlyMode}
          onBack={() => {
            setActiveProject(null);
            void loadWorkspaceData();
          }}
          onProjectUpdated={(updated) => {
            setActiveProject(updated);
            setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
          }}
        />
        <OfflineIndicator />
      </>
    );
  }

  const effectivePkg = ecoMe?.ideaDesignAccess.effectivePackage;
  const isSuperAdmin = authState.user.role === 'super_admin';

  return (
    <div className="min-h-screen w-full bg-[#F8FAFC] text-slate-900">
      {/* Top Bar Contract: 3 clean zones (Brand — Nav Links — Primary Action) */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          <a
            href="/design"
            className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            IDEA Design
          </a>

          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-600">
            <a href="#mulai" className="hover:text-slate-900 whitespace-nowrap shrink-0">
              Mulai Desain
            </a>
            <a href="#terakhir" className="hover:text-slate-900 whitespace-nowrap shrink-0">
              Desain Terakhir
            </a>
            <a href="#template" className="hover:text-slate-900 whitespace-nowrap shrink-0">
              Template
            </a>
            <a href="/ecosystem" className="hover:text-slate-900 whitespace-nowrap shrink-0">
              Pilih Produk
            </a>
            <a href="/studio" className="hover:text-slate-900 whitespace-nowrap shrink-0">
              IDEA Studio
            </a>
            {isSuperAdmin && (
              <a
                href="/control-center"
                className="text-teal-700 hover:text-teal-800 whitespace-nowrap shrink-0"
              >
                Control Center
              </a>
            )}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href="/ecosystem"
              className="md:hidden inline-flex items-center px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              Produk
            </a>
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={async () => {
                await logoutUser();
                await refreshAuth();
              }}
              title={`Keluar (${authState.user.email})`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700 whitespace-nowrap cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
        {/* Hero & Step-by-step Conversational Flow (Master Prompt V2 Section 7.1, 7.4, 18.1, 18.2) */}
        <section id="mulai" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-4">
            <div className="text-xs font-semibold text-teal-700">
              Ide desain milikmu, AI jadi asisten.
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-tight [text-wrap:balance]">
              Bosan desain AI yang gitu-gitu aja?
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed max-w-lg">
              Kamu tetap memegang kendali penuh atas setiap teks, foto produk, dan tata letak.
              Asisten membantu mempercepat eksekusi langsung di kanvas Fabric.js — ringan, responsif
              di HP, dan tetap bisa disimpan lokal.
            </p>

            {/* Active Package Status (Clean unboxed metadata) */}
            <div className="pt-2 border-t border-slate-200 text-xs text-slate-600 space-y-1">
              <div>
                Paket aktif:{' '}
                <strong className="text-slate-900">
                  {effectivePkg ? effectivePkg.name : 'Akses Dasar / Belum Berlangganan'}
                </strong>
                {effectivePkg && (
                  <>
                    {' '}
                    · <span className="font-mono tabular-nums">{effectivePkg.storageLimitMb} MB</span> storage · maks.{' '}
                    <span className="font-mono tabular-nums">{effectivePkg.maxProjects}</span> proyek
                  </>
                )}
              </div>
              <div>
                Akun: <span className="font-medium text-slate-800">{authState.user.name}</span> ·{' '}
                {projects.length} proyek tersimpan
              </div>
              {readOnlyMode && (
                <div className="text-amber-700 font-medium">
                  Masa langganan berakhir — proyek lama tetap tersedia untuk dibaca & di-export.
                </div>
              )}
            </div>
          </div>

          {/* Interactive Conversational Assistant Card (Step-by-step, jumpable anytime) */}
          <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Halo kak! Mau IDEA desain apa hari ini?
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pilih bertahap atau klik langkah mana saja untuk mengubah tanpa mengulang.
                </p>
              </div>
              <div className="flex items-center gap-1 text-xs font-mono tabular-nums text-slate-500">
                {[1, 2, 3, 4].map((step) => (
                  <button
                    key={step}
                    type="button"
                    onClick={() => setWizardStep(step as 1 | 2 | 3 | 4)}
                    className={`w-7 h-7 rounded-lg font-semibold cursor-pointer ${
                      wizardStep === step
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {step}
                  </button>
                ))}
              </div>
            </div>

            {notice && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-800">
                {notice}
              </div>
            )}

            {/* Step 1: Platform */}
            {wizardStep === 1 && (
              <div className="space-y-3">
                <div className="text-xs font-semibold text-slate-700">
                  1. Pilih tujuan platform desain:
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {PLATFORMS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setSelectedPlatform(p.id);
                        setWizardStep(2);
                      }}
                      className={`min-h-[44px] px-4 py-2.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                        selectedPlatform === p.id
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-800 hover:border-slate-400'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Step 2: Ukuran */}
            {wizardStep === 2 && (
              <div className="space-y-3">
                <div className="text-xs font-semibold text-slate-700">
                  2. Ukuran kanvas untuk <span className="capitalize">{selectedPlatform}</span>:
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {SIZE_PRESETS.map((sz) => (
                    <button
                      key={sz.label}
                      type="button"
                      onClick={() => {
                        setUseCustomSize(false);
                        setSelectedSize(sz);
                        setWizardStep(3);
                      }}
                      className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                        !useCustomSize && selectedSize.label === sz.label
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 text-slate-800 hover:border-slate-400'
                      }`}
                    >
                      <div>{sz.label}</div>
                      <div className="text-[10px] opacity-75 font-mono tabular-nums">
                        {sz.width}×{sz.height}
                      </div>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setUseCustomSize(true)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                      useCustomSize
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 text-slate-800 hover:border-slate-400'
                    }`}
                  >
                    Ukuran khusus
                  </button>
                </div>

                {useCustomSize && (
                  <div className="flex flex-wrap items-end gap-3 pt-1">
                    <label className="text-xs space-y-1">
                      <span className="text-slate-600 font-semibold block">Lebar (px)</span>
                      <input
                        type="number"
                        min={200}
                        max={4000}
                        value={customWidth}
                        onChange={(e) => setCustomWidth(Number(e.target.value))}
                        className="w-28 rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                      />
                    </label>
                    <label className="text-xs space-y-1">
                      <span className="text-slate-600 font-semibold block">Tinggi (px)</span>
                      <input
                        type="number"
                        min={200}
                        max={4000}
                        value={customHeight}
                        onChange={(e) => setCustomHeight(Number(e.target.value))}
                        className="w-28 rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => setWizardStep(3)}
                      className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                    >
                      Lanjut
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Step 3: Jenis Desain */}
            {wizardStep === 3 && (
              <div className="space-y-3">
                <div className="text-xs font-semibold text-slate-700">
                  3. Jenis desain yang ingin dibuat:
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {DESIGN_TYPES.map((dt) => (
                    <button
                      key={dt}
                      type="button"
                      onClick={() => {
                        setSelectedType(dt);
                        setWizardStep(4);
                      }}
                      className={`min-h-[44px] px-3 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                        selectedType === dt
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 text-slate-800 hover:border-slate-400'
                      }`}
                    >
                      {dt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Step 4: Metode Memulai */}
            {wizardStep === 4 && (
              <div className="space-y-4">
                <div className="text-xs font-semibold text-slate-700">
                  4. Mulai dari mana, kak?
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {START_MODES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      disabled={creating}
                      onClick={() => {
                        if (m.id === 'template') {
                          document.getElementById('template')?.scrollIntoView({ behavior: 'smooth' });
                          return;
                        }
                        void startProject({ startMode: m.id });
                      }}
                      className="min-h-[46px] px-4 py-3 rounded-xl border border-slate-200 hover:border-teal-600 hover:bg-teal-50/40 flex items-center justify-between text-xs font-semibold text-slate-900 cursor-pointer"
                    >
                      <span>{m.label}</span>
                      <ArrowRight className="w-4 h-4 text-teal-600" />
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-3 pt-1 text-xs text-slate-600">
                  <span>Warna background awal:</span>
                  {['#FFFFFF', '#0F172A', '#0D9488', '#FEF3C7', '#1E293B'].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setSelectedBgColor(c)}
                      className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                        selectedBgColor === c ? 'border-teal-600 scale-110' : 'border-slate-300'
                      }`}
                      style={{ backgroundColor: c }}
                      aria-label={`Pilih warna ${c}`}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Live Selection Summary */}
            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>
                Pilihan aktif: <strong className="capitalize text-slate-800">{selectedPlatform}</strong> ·{' '}
                <strong className="font-mono tabular-nums text-slate-800">
                  {useCustomSize ? `${customWidth}×${customHeight}` : selectedSize.label}
                </strong>{' '}
                · <strong className="text-slate-800">{selectedType}</strong>
              </span>
              <button
                type="button"
                disabled={creating}
                onClick={() => void startProject({ startMode: 'blank' })}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-600 text-white font-semibold hover:bg-teal-700 disabled:opacity-50 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{creating ? 'Membuka Kanvas...' : 'Langsung Buka Kanvas'}</span>
              </button>
            </div>
          </div>
        </section>

        {/* Desain Terakhir (Cloud + IndexedDB Local-First) */}
        <section id="terakhir" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Desain Terakhir</h2>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              {projects.length} proyek
            </span>
          </div>

          {projects.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-2">
              <p className="text-sm font-semibold text-slate-800">Belum ada proyek desain</p>
              <p className="text-xs text-slate-500">
                Pilih platform di atas atau mulai dari salah satu template di bawah ini.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {projects.map((proj) => (
                <div
                  key={proj.id}
                  className="rounded-2xl border border-slate-200 bg-white overflow-hidden flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => setActiveProject(proj)}
                    className="h-36 w-full flex items-center justify-center overflow-hidden cursor-pointer relative"
                    style={{
                      backgroundColor:
                        typeof proj.fabricJson?.background === 'string'
                          ? proj.fabricJson.background
                          : '#F1F5F9',
                    }}
                  >
                    {proj.thumbnailDataUrl ? (
                      <img
                        src={proj.thumbnailDataUrl}
                        alt={proj.title}
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <span className="text-xs font-bold text-slate-400">
                        {proj.dimensions.aspectLabel}
                      </span>
                    )}
                  </button>
                  <div className="p-3.5 flex items-center justify-between gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setActiveProject(proj)}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <div className="font-bold text-slate-900 truncate">{proj.title}</div>
                      <div className="text-slate-500 mt-0.5 font-mono tabular-nums text-[11px]">
                        {proj.platform} · {proj.dimensions.width}×{proj.dimensions.height}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteProject(proj)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                      title="Hapus proyek"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Template Gallery (Master Prompt V2 Section 10) */}
        <section id="template" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Template Siap Pakai</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Dikelola Superadmin melalui IDEA Control Center dan langsung dimuat ke kanvas Fabric.js.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filteredTemplates.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                disabled={creating}
                onClick={() => void startProject({ startMode: 'template', template: tpl })}
                className="text-left rounded-2xl border border-slate-200 bg-white overflow-hidden hover:border-slate-400 transition-colors cursor-pointer flex flex-col"
              >
                <div
                  className="h-36 w-full p-4 flex flex-col justify-between"
                  style={{ backgroundColor: tpl.background || '#0F172A' }}
                >
                  <div className="flex items-center justify-between text-[11px] font-semibold text-white/80">
                    <span>{tpl.category}</span>
                    {tpl.locked && <Lock className="w-3.5 h-3.5" />}
                  </div>
                  <div className="text-base font-bold text-white leading-snug line-clamp-2">
                    {tpl.name}
                  </div>
                </div>
                <div className="p-3.5 text-xs">
                  <div className="font-bold text-slate-900 truncate">{tpl.name}</div>
                  <div className="text-slate-500 mt-0.5">
                    {tpl.platform} ·{' '}
                    <span className="font-mono tabular-nums">
                      {tpl.dimensions.width}×{tpl.dimensions.height}
                    </span>{' '}
                    · {tpl.tier === 'premium' ? 'Premium' : 'Free'}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Paket IDEA Design (Master Prompt V2 Section 14) */}
        {packages.length > 0 && (
          <section className="space-y-4 pb-8">
            <h2 className="text-lg font-bold text-slate-900">Paket IDEA Design</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {packages.map((pkg) => (
                <div
                  key={pkg.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 text-xs"
                >
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{pkg.name}</h3>
                    <div className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900">
                      {formatIdr(pkg.priceIdr)}{' '}
                      <span className="text-xs font-sans font-normal text-slate-500">
                        / {pkg.durationLabel}
                      </span>
                    </div>
                  </div>
                  <ul className="space-y-1 text-slate-600 border-t border-slate-100 pt-3">
                    {(pkg.featureLabels || []).slice(0, 7).map((f, i) => (
                      <li key={i}>— {f}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      <OfflineIndicator />
    </div>
  );
};

export default IdeaDesignApp;
