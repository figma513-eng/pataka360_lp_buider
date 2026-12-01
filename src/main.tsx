import React, { Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import type { BuilderProject } from './types/builder';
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

const liveData = typeof window !== 'undefined' ? window.__LYNK_LIVE_DATA__ : undefined;

const LazyApp = React.lazy(() => import('./App.tsx'));
const LazyLiveRenderer = React.lazy(() =>
  import('./components/PageRuntimeRenderer.tsx').then((m) => ({
    default: m.PageRuntimeRenderer,
  }))
);

function RootBoot() {
  if (liveData?.project) {
    return (
      <Suspense
        fallback={
          <div
            className="min-h-screen w-full flex items-center justify-center text-sm text-slate-500"
            style={{ backgroundColor: liveData.project.theme?.canvasBg || '#FFFFFF' }}
          >
            Memuat halaman…
          </div>
        }
      >
        <LazyLiveRenderer
          projectId={liveData.projectId}
          project={liveData.project}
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

createRoot(document.getElementById('root')!).render(<RootBoot />);

