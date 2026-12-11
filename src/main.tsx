import React, { Component, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import type { BuilderProject } from './types/builder';
import { normalizeProject } from './utils/projectStorage';
import { resolveProjectFlowConfig, shouldSkipSplashForLiveVisit } from './utils/flowConfig';
import { installGlobalImageFallback } from './utils/imageFallback';
import './index.css';

interface LiveHydrationPayload {
  projectId: string;
  slug: string;
  project: BuilderProject;
}

declare global {
  interface Window {
    __LYNK_LIVE_DATA__?: LiveHydrationPayload;
    gm_authFailure?: () => void;
  }
}

if (typeof window !== 'undefined') {
  installGlobalImageFallback();
  window.gm_authFailure = () => {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  };
  const origConsoleError = console.error;
  console.error = (...args: unknown[]) => {
    origConsoleError.apply(console, args);
    const msg = args.map((a) => String(a)).join(' ');
    if (msg.includes('OverQuotaMapError') || msg.includes('QuotaExceededError')) {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
  };
}

const RETRY_RELOAD_KEY = '__idea_dynamic_import_reloaded__';

function lazyWithRetry<T extends React.ComponentType<any>>(
  factory: () => Promise<{ default: T }>
): React.LazyExoticComponent<T> {
  return React.lazy(async () => {
    let lastError: unknown;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const mod = await factory();
        try {
          window.sessionStorage.removeItem(RETRY_RELOAD_KEY);
        } catch {
          // ignore storage access issues in restricted iframes
        }
        return mod;
      } catch (err) {
        lastError = err;
        if (attempt < 2) {
          await new Promise((resolve) => window.setTimeout(resolve, 350 * (attempt + 1)));
        }
      }
    }

    // If Vite re-optimized dependencies or served a stale chunk hash, reload once automatically.
    try {
      const alreadyReloaded = window.sessionStorage.getItem(RETRY_RELOAD_KEY) === '1';
      if (!alreadyReloaded) {
        window.sessionStorage.setItem(RETRY_RELOAD_KEY, '1');
        window.location.reload();
        return new Promise<{ default: T }>(() => {
          // Hold suspense fallback while page reloads
        });
      }
    } catch {
      // ignore storage errors
    }

    throw lastError;
  });
}

class RootErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full flex items-center justify-center bg-[#F0F5FA] p-6">
          <div className="max-w-sm w-full bg-white rounded-2xl border border-[#DCE5EF] p-5 text-center space-y-3 shadow-sm">
            <h2 className="text-sm font-bold text-[#17243D]">
              Gagal memuat modul aplikasi
            </h2>
            <p className="text-xs text-[#51637D] leading-relaxed">
              Terjadi pembaruan modul atau gangguan koneksi sementara. Silakan muat ulang halaman.
            </p>
            <button
              type="button"
              onClick={() => {
                try {
                  window.sessionStorage.removeItem(RETRY_RELOAD_KEY);
                } catch {
                  // ignore
                }
                window.location.reload();
              }}
              className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-[#00C98A] hover:bg-[#00B57C] text-white text-xs font-bold cursor-pointer transition-colors"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const liveData = typeof window !== 'undefined' ? window.__LYNK_LIVE_DATA__ : undefined;

const LazyApp = lazyWithRetry(() => import('./App.tsx'));
const LazyEcosystemLauncher = lazyWithRetry(
  () => import('./components/ecosystem/ProductSelectorPage.tsx')
);
const LazyControlCenter = lazyWithRetry(
  () => import('./components/control-center/IdeaControlCenterApp.tsx')
);
const LazyIdeaDesign = lazyWithRetry(
  () => import('./components/idea-design/IdeaDesignApp.tsx')
);
const LazyLiveRenderer = lazyWithRetry(() =>
  import('./components/PageRuntimeRenderer.tsx').then((m) => ({
    default: m.PageRuntimeRenderer,
  }))
);

if (
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator &&
  !liveData?.project
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Ignore SW registration failures in restricted sandbox frames
    });
  });
}

const upgradedLiveProject = liveData?.project ? normalizeProject(liveData.project) : undefined;

function LiveSplashFallback({
  projectId,
  project,
}: {
  projectId: string;
  project: BuilderProject;
}) {
  const flow = resolveProjectFlowConfig(project);
  const skipSplash = shouldSkipSplashForLiveVisit(projectId, flow.splash);
  if (!skipSplash && flow.splash.enabled) {
    const splash = flow.splash;
    return (
      <div
        className="min-h-[100dvh] w-full flex flex-col items-center justify-center px-6 text-center"
        style={{
          backgroundColor: splash.bgColor || '#1F9D97',
          backgroundImage: splash.bgGradientTo
            ? `linear-gradient(160deg, ${splash.bgColor || '#1F9D97'} 0%, ${splash.bgGradientTo} 100%)`
            : undefined,
          color: splash.textColor || '#FFFFFF',
        }}
      >
        {splash.logoUrl ? (
          <img
            src={splash.logoUrl}
            alt={splash.title}
            className="w-20 h-20 rounded-2xl object-cover shadow-lg ring-2 ring-white/25 mb-3 bg-white/15"
          />
        ) : (
          <div className="w-16 h-16 rounded-2xl bg-white/18 border border-white/25 flex items-center justify-center text-2xl font-extrabold mb-3">
            {(splash.title || 'ID').trim().slice(0, 2).toUpperCase()}
          </div>
        )}
        <div className="text-2xl font-extrabold tracking-tight">{splash.title}</div>
        {splash.subtitle && (
          <div className="text-xs opacity-90 mt-1.5 max-w-[240px]">{splash.subtitle}</div>
        )}
      </div>
    );
  }
  return (
    <div
      className="min-h-[100dvh] w-full flex items-center justify-center text-sm text-slate-500"
      style={{ backgroundColor: project.theme?.canvasBg || '#FFFFFF' }}
    >
      Memuat halaman…
    </div>
  );
}

function resolveEcosystemPathname(): 'ecosystem' | 'control_center' | 'idea_design' | 'idea_studio' {
  if (typeof window === 'undefined') return 'idea_studio';
  const pathname = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
  if (pathname === '/ecosystem' || pathname.startsWith('/ecosystem/')) {
    return 'ecosystem';
  }
  if (pathname === '/control-center' || pathname.startsWith('/control-center/')) {
    return 'control_center';
  }
  if (
    pathname === '/design' ||
    pathname.startsWith('/design/') ||
    pathname === '/idea-design' ||
    pathname.startsWith('/idea-design/')
  ) {
    return 'idea_design';
  }
  return 'idea_studio';
}

function RootBoot() {
  if (liveData?.project && upgradedLiveProject) {
    return (
      <Suspense
        fallback={
          <LiveSplashFallback
            projectId={liveData.projectId}
            project={upgradedLiveProject}
          />
        }
      >
        <LazyLiveRenderer
          projectId={liveData.projectId}
          project={upgradedLiveProject}
          mode="live"
        />
      </Suspense>
    );
  }

  const routeTarget = resolveEcosystemPathname();

  if (routeTarget === 'ecosystem') {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen w-full flex items-center justify-center bg-[#F4F7FA] text-xs text-slate-500">
            Memuat Pilihan Produk IDEA…
          </div>
        }
      >
        <LazyEcosystemLauncher />
      </Suspense>
    );
  }

  if (routeTarget === 'control_center') {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen w-full flex items-center justify-center bg-[#F8FAFC] text-xs text-slate-500">
            Memuat IDEA Control Center…
          </div>
        }
      >
        <LazyControlCenter />
      </Suspense>
    );
  }

  if (routeTarget === 'idea_design') {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen w-full flex items-center justify-center bg-[#F8FAFC] text-xs text-slate-500">
            Memuat IDEA Design…
          </div>
        }
      >
        <LazyIdeaDesign />
      </Suspense>
    );
  }

  return (
    <Suspense
      fallback={
        <div className="min-h-screen w-full flex items-center justify-center bg-[#F0F5FA] text-sm text-slate-500">
          Memuat IDEA Studio…
        </div>
      }
    >
      <LazyApp />
    </Suspense>
  );
}

createRoot(document.getElementById('root')!).render(
  <RootErrorBoundary>
    <RootBoot />
  </RootErrorBoundary>
);

