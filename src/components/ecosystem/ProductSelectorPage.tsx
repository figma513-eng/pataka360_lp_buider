import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Layers,
  LogOut,
  PenTool,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import type { AccessRole, AuthUser } from '../../types/builder';
import type { EcosystemMeResponse, EcosystemProductRecord } from '../../types/ecosystem';
import { fetchEcosystemMe, formatBytes } from '../../utils/ecosystemClient';
import { fetchAuthMe, logoutUser, type AuthMeResponse } from '../../utils/authClient';
import { LoginPage } from '../LoginPage';

interface ProductSelectorPageProps {
  authUser: AuthUser;
  studioProjectCount?: number;
  initialEcosystemMe?: EcosystemMeResponse | null;
  onSelectStudio: () => void;
  onSelectDesign?: (targetUrl: string) => void;
  onSelectControlCenter?: () => void;
  onLogout: () => Promise<void> | void;
}

const ROLE_LABELS: Record<AccessRole, string> = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  editor: 'Editor',
  viewer: 'Viewer',
};

const PLAN_LABELS: Record<string, string> = {
  free: 'Free',
  starter: 'Starter',
  pro: 'Pro',
  enterprise: 'Enterprise',
};

const STATUS_LABELS: Record<EcosystemProductRecord['status'], string> = {
  active: 'Tersedia',
  maintenance: 'Pemeliharaan',
  disabled: 'Nonaktif',
};

function resolveProductUrl(
  product: EcosystemProductRecord | undefined,
  fallbackPath: string
): string {
  const configured = (product?.frontendUrl || '').trim();
  if (!configured) return fallbackPath;
  if (/^https?:\/\//i.test(configured)) {
    try {
      const parsed = new URL(configured);
      if (
        typeof window !== 'undefined' &&
        parsed.origin === window.location.origin &&
        (parsed.pathname === '/' || parsed.pathname === '')
      ) {
        return fallbackPath;
      }
      return configured;
    } catch {
      return fallbackPath;
    }
  }
  if (configured.startsWith('/')) {
    return configured;
  }
  return fallbackPath;
}

export const ProductSelectorPage: React.FC<ProductSelectorPageProps> = ({
  authUser,
  studioProjectCount,
  initialEcosystemMe = null,
  onSelectStudio,
  onSelectDesign,
  onSelectControlCenter,
  onLogout,
}) => {
  const [ecoMe, setEcoMe] = useState<EcosystemMeResponse | null>(initialEcosystemMe);
  const [loading, setLoading] = useState(!initialEcosystemMe);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  const loadEcosystemProfile = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetchEcosystemMe();
      setEcoMe(res);
    } catch {
      setLoadError('Ringkasan paket gagal dimuat dari server. Anda tetap dapat langsung membuka produk.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!initialEcosystemMe) {
      void loadEcosystemProfile();
    }
  }, [initialEcosystemMe, loadEcosystemProfile]);

  const studioProduct = useMemo(
    () => ecoMe?.products.find((p) => p.id === 'idea_studio'),
    [ecoMe]
  );
  const designProduct = useMemo(
    () => ecoMe?.products.find((p) => p.id === 'idea_design'),
    [ecoMe]
  );

  const isSuperAdmin =
    ecoMe?.controlCenterAccess.enabled ?? authUser.role === 'super_admin';
  const studioEnabled = ecoMe ? ecoMe.ideaStudioAccess.enabled : true;
  const designEnabled = ecoMe ? ecoMe.ideaDesignAccess.enabled : true;

  const studioStatus = studioProduct?.status ?? 'active';
  const designStatus = designProduct?.status ?? 'active';

  const roleLabel = ROLE_LABELS[authUser.role] || authUser.role;
  const studioPlanLabel =
    PLAN_LABELS[ecoMe?.ideaStudioAccess.planTier || authUser.planTier || 'free'] ||
    (ecoMe?.ideaStudioAccess.planTier || authUser.planTier || 'Free');
  const studioMaxSites = ecoMe?.ideaStudioAccess.maxSites ?? authUser.maxSites ?? 3;

  const designPackageName =
    ecoMe?.ideaDesignAccess.effectivePackage.name || 'IDEA Basic';
  const designProjectCount = ecoMe?.ideaDesignAccess.projectCount;
  const designStorageText = ecoMe
    ? `${formatBytes(ecoMe.ideaDesignAccess.storageUsedBytes)} / ${ecoMe.ideaDesignAccess.effectivePackage.storageLimitMb} MB`
    : 'Penyimpanan siap dipakai';

  const designTargetUrl = resolveProductUrl(designProduct, '/design');

  const handleOpenDesign = () => {
    if (onSelectDesign) {
      onSelectDesign(designTargetUrl);
      return;
    }
    window.location.assign(designTargetUrl);
  };

  const handleOpenControlCenter = () => {
    if (onSelectControlCenter) {
      onSelectControlCenter();
      return;
    }
    window.location.assign('/control-center');
  };

  const handleSignOut = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await onLogout();
    } finally {
      setLoggingOut(false);
    }
  };

  const firstName = (authUser.name || 'Pengguna').trim().split(/\s+/)[0] || 'Pengguna';
  const gridColsClass = isSuperAdmin
    ? 'grid-cols-1 md:grid-cols-3'
    : 'grid-cols-1 md:grid-cols-2 max-w-4xl mx-auto';

  return (
    <div className="min-h-screen bg-[#F4F7FA] text-[#17243D] flex flex-col">
      {/* Top Bar — 3-Zone Contract */}
      <header className="w-full bg-white border-b border-[#DCE5EF] sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-6">
          {/* Zone 1: Brand wordmark */}
          <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <span className="w-7 h-7 rounded-lg bg-[#17243D] text-white text-[11px] font-extrabold tracking-tight flex items-center justify-center shrink-0">
              <span className="text-[#00C98A]">I</span>D
            </span>
            <span className="text-sm font-bold tracking-tight text-[#17243D]">
              IDEA Ecosystem
            </span>
          </div>

          {/* Zone 2: Quiet account context */}
          <div className="hidden sm:flex items-center gap-2 text-xs text-[#5B708B] min-w-0 truncate">
            <span className="font-medium text-[#17243D] truncate">{authUser.name}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{authUser.email}</span>
          </div>

          {/* Zone 3: Primary exit action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => void handleSignOut()}
              disabled={loggingOut}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg border border-[#DCE5EF] bg-white hover:bg-[#F4F7FA] text-xs font-semibold text-[#17243D] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <LogOut className="w-3.5 h-3.5 text-[#5B708B]" />
              <span>{loggingOut ? 'Keluar…' : 'Keluar'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-14 flex flex-col justify-center">
        {/* Heading Block */}
        <section className="max-w-2xl mb-8 sm:mb-10">
          <p className="text-xs font-semibold text-[#008F63] mb-2">
            Selamat datang kembali, {firstName}
          </p>
          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#17243D] leading-tight [text-wrap:balance]">
            Pilih ruang kerja IDEA yang ingin Anda buka
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-[#5B708B]">
            <span>Akun: {authUser.name}</span>
            <span aria-hidden="true">·</span>
            <span>Role Studio: {roleLabel}</span>
            <span aria-hidden="true">·</span>
            <span>Paket Design: {loading ? 'Memuat…' : designPackageName}</span>
          </div>
        </section>

        {/* Non-blocking error banner with retry */}
        {loadError && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-white border border-amber-200 text-xs text-amber-900">
            <span>{loadError}</span>
            <button
              type="button"
              onClick={() => void loadEcosystemProfile()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 font-semibold text-amber-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Muat Ulang</span>
            </button>
          </div>
        )}

        {/* Product Cards Grid */}
        <section
          aria-label="Daftar produk IDEA Ecosystem"
          className={`grid gap-5 sm:gap-6 w-full ${gridColsClass}`}
        >
          {/* 1. IDEA Studio */}
          <article className="bg-white border border-[#DCE5EF] rounded-2xl p-6 sm:p-7 flex flex-col justify-between transition-colors duration-150 hover:border-[#17243D]/40">
            <div>
              <div className="flex items-start justify-between gap-4 mb-5">
                <div className="w-11 h-11 rounded-xl bg-[#17243D] text-white flex items-center justify-center shrink-0">
                  <Layers className="w-5 h-5 text-[#00C98A]" />
                </div>
                <span className="text-xs font-medium text-[#5B708B] whitespace-nowrap">
                  {STATUS_LABELS[studioStatus]}
                </span>
              </div>

              <h2 className="text-lg font-bold tracking-tight text-[#17243D]">
                {studioProduct?.name || 'IDEA Studio'}
              </h2>
              <p className="text-xs font-medium text-[#5B708B] mt-0.5">
                Website &amp; App Builder
              </p>
              <p className="mt-3 text-sm text-[#51637D] leading-relaxed">
                {studioProduct?.description ||
                  'Susun microsite bisnis, katalog produk, alur transaksi WhatsApp, analitik kunjungan, dan publikasi domain kustom.'}
              </p>

              <dl className="mt-6 pt-4 border-t border-[#EEF3F8] grid grid-cols-2 gap-4 text-xs">
                <div>
                  <dt className="text-[#5B708B]">Role &amp; Paket</dt>
                  <dd className="mt-1 font-semibold text-[#17243D]">
                    {roleLabel} · {studioPlanLabel}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#5B708B]">Kapasitas Situs</dt>
                  <dd className="mt-1 font-semibold text-[#17243D] tabular-nums">
                    {typeof studioProjectCount === 'number'
                      ? `${studioProjectCount} / ${studioMaxSites} situs`
                      : `Hingga ${studioMaxSites} situs`}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-6 pt-1">
              <button
                type="button"
                onClick={onSelectStudio}
                disabled={!studioEnabled || studioStatus === 'disabled'}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#17243D] hover:bg-[#223456] text-white text-sm font-semibold inline-flex items-center justify-between transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span className="whitespace-nowrap">Buka IDEA Studio</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </div>
          </article>

          {/* 2. IDEA Design */}
          <article className="bg-white border border-[#DCE5EF] rounded-2xl p-6 sm:p-7 flex flex-col justify-between transition-colors duration-150 hover:border-[#0F766E]/45">
            <div>
              <div className="flex items-start justify-between gap-4 mb-5">
                <div className="w-11 h-11 rounded-xl bg-[#0F766E] text-white flex items-center justify-center shrink-0">
                  <PenTool className="w-5 h-5" />
                </div>
                <span className="text-xs font-medium text-[#5B708B] whitespace-nowrap">
                  {STATUS_LABELS[designStatus]}
                </span>
              </div>

              <h2 className="text-lg font-bold tracking-tight text-[#17243D]">
                {designProduct?.name || 'IDEA Design'}
              </h2>
              <p className="text-xs font-medium text-[#5B708B] mt-0.5">
                Aplikasi Desain Grafis &amp; AI Asisten
              </p>
              <p className="mt-3 text-sm text-[#51637D] leading-relaxed">
                {designProduct?.description ||
                  'Ide desain milikmu, AI jadi asisten. Editor kanvas Fabric.js mobile-first, template siap pakai, hapus latar transparan, dan dukungan PWA.'}
              </p>

              <dl className="mt-6 pt-4 border-t border-[#EEF3F8] grid grid-cols-2 gap-4 text-xs">
                <div>
                  <dt className="text-[#5B708B]">Paket Aktif</dt>
                  <dd className="mt-1 font-semibold text-[#17243D]">
                    {loading ? 'Memeriksa…' : designPackageName}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#5B708B]">Proyek &amp; Storage</dt>
                  <dd className="mt-1 font-semibold text-[#17243D] tabular-nums">
                    {loading
                      ? 'Memuat…'
                      : typeof designProjectCount === 'number'
                      ? `${designProjectCount} proyek · ${designStorageText}`
                      : designStorageText}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-6 pt-1">
              <button
                type="button"
                onClick={handleOpenDesign}
                disabled={!designEnabled || designStatus === 'disabled'}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#00C98A] hover:bg-[#00B37B] text-[#0E2433] text-sm font-semibold inline-flex items-center justify-between transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span className="whitespace-nowrap">Buka IDEA Design</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </div>
          </article>

          {/* 3. IDEA Control Center (Super Admin Only) */}
          {isSuperAdmin && (
            <article className="bg-white border border-[#DCE5EF] rounded-2xl p-6 sm:p-7 flex flex-col justify-between transition-colors duration-150 hover:border-slate-500/45">
              <div>
                <div className="flex items-start justify-between gap-4 mb-5">
                  <div className="w-11 h-11 rounded-xl bg-slate-800 text-white flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5 text-emerald-400" />
                  </div>
                  <span className="text-xs font-medium text-[#5B708B] whitespace-nowrap">
                    Super Admin
                  </span>
                </div>

                <h2 className="text-lg font-bold tracking-tight text-[#17243D]">
                  IDEA Control Center
                </h2>
                <p className="text-xs font-medium text-[#5B708B] mt-0.5">
                  Pusat Administrasi Ekosistem
                </p>
                <p className="mt-3 text-sm text-[#51637D] leading-relaxed">
                  Kelola daftar produk, paket langganan, pembayaran, template desain, penyedia AI &amp; API, kapasitas penyimpanan, domain CORS, dan audit log.
                </p>

                <dl className="mt-6 pt-4 border-t border-[#EEF3F8] grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <dt className="text-[#5B708B]">Otorisasi</dt>
                    <dd className="mt-1 font-semibold text-[#17243D]">
                      Administrator Ekosistem
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#5B708B]">Modul</dt>
                    <dd className="mt-1 font-semibold text-[#17243D] tabular-nums">
                      11 modul + Template
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="mt-6 pt-1">
                <button
                  type="button"
                  onClick={handleOpenControlCenter}
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-white hover:bg-[#F4F7FA] border border-[#17243D] text-[#17243D] text-sm font-semibold inline-flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span className="whitespace-nowrap">Buka Control Center</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </div>
            </article>
          )}
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="w-full border-t border-[#E6EDF5] bg-white/70">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5B708B]">
          <span>IDEA Ecosystem · Satu akun untuk ruang kerja terpisah</span>
          <span>Data proyek IDEA Studio dan IDEA Design disimpan terpisah</span>
        </div>
      </footer>
    </div>
  );
};

/**
 * Standalone entry wrapper for /ecosystem route.
 * Reuses existing IDEA Studio LoginPage verbatim when unauthenticated.
 */
export const EcosystemLauncherApp: React.FC = () => {
  const [authState, setAuthState] = useState<AuthMeResponse | null>(null);
  const [checking, setChecking] = useState(true);

  const refreshAuth = useCallback(async () => {
    setChecking(true);
    try {
      const me = await fetchAuthMe();
      setAuthState(me);
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    void refreshAuth();
  }, [refreshAuth]);

  if (checking) {
    return (
      <div className="min-h-screen w-full bg-[#F4F7FA] flex items-center justify-center px-4">
        <div className="bg-white border border-[#DCE5EF] rounded-xl px-5 py-3.5 text-xs font-semibold text-[#5B708B]">
          Memeriksa sesi akun IDEA…
        </div>
      </div>
    );
  }

  if (!authState?.authenticated || !authState.user) {
    return (
      <LoginPage
        needsSetup={Boolean(authState?.needsSetup)}
        demoModeAvailable={Boolean(authState?.demoModeAvailable)}
        demoAccountsSeeded={Boolean(authState?.demoAccountsSeeded)}
        roleSummary={authState?.roleSummary}
        onDemoSeeded={async () => {
          await refreshAuth();
        }}
        onSuccess={(user) => {
          setAuthState((prev) => ({
            ok: true,
            authenticated: true,
            user,
            needsSetup: false,
            requireAuthForBuilder: prev?.requireAuthForBuilder ?? true,
            demoModeAvailable: prev?.demoModeAvailable ?? false,
            demoAccountsSeeded: prev?.demoAccountsSeeded ?? false,
            roleSummary: prev?.roleSummary,
          }));
        }}
      />
    );
  }

  return (
    <ProductSelectorPage
      authUser={authState.user}
      onSelectStudio={() => {
        window.location.assign('/studio');
      }}
      onSelectDesign={(url) => {
        window.location.assign(url);
      }}
      onSelectControlCenter={() => {
        window.location.assign('/control-center');
      }}
      onLogout={async () => {
        await logoutUser();
        await refreshAuth();
      }}
    />
  );
};

export default EcosystemLauncherApp;
