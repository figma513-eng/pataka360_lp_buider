import React, { Component, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import type { BuilderProject } from './types/builder';
import { normalizeProject } from './utils/projectStorage';
import './index.css';

interface LiveHydrationPayload {
  projectId: string;
  slug: string;
  project: BuilderProject;
}

declare global {
  interface Window {
    __LYNK_LIVE_DATA__?: LiveHydrationPayload;
  }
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
const LazyLiveRenderer = lazyWithRetry(() =>
  import('./components/PageRuntimeRenderer.tsx').then((m) => ({
    default: m.PageRuntimeRenderer,
  }))
);

const upgradedLiveProject = liveData?.project ? normalizeProject(liveData.project) : undefined;

function RootBoot() {
  if (liveData?.project && upgradedLiveProject) {
    return (
      <Suspense
        fallback={
          <div
            className="min-h-screen w-full flex items-center justify-center text-sm text-slate-500"
            style={{ backgroundColor: upgradedLiveProject.theme?.canvasBg || '#FFFFFF' }}
          >
            Memuat halaman…
          </div>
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

