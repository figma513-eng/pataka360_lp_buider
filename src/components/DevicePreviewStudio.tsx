import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  Eye,
  ExternalLink,
  Monitor,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  PenTool,
  RotateCw,
  Search,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Tablet,
  X,
} from 'lucide-react';
import { BuilderProject } from '../types/builder';
import {
  ANDROID_PHONE_DEVICES,
  DEFAULT_PREVIEW_DEVICE_ID,
  IOS_PHONE_DEVICES,
  PhoneDeviceSpec,
  WEB_VIEWPORT_DEVICES,
  getCutoutLabel,
  getPhoneDeviceById,
} from '../utils/phoneDeviceCatalog';
import {
  AndroidNavMode,
  IosUrlBarMode,
  PhoneDeviceFrame,
  PhoneDeviceThumbnail,
} from './PhoneDeviceFrame';
import {
  PageRuntimeRenderer,
  PreviewChromeColors,
  PreviewNavigationSnapshot,
} from './modals/PreviewModal';
import { resolveProjectPublishing } from '../utils/publishingHelpers';
import { resolveProjectFlowConfig } from '../utils/flowConfig';

function AppleBrandMark({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M16.365 1.43c0 1.14-.465 2.22-1.22 3.01-.78.82-2.04 1.45-3.13 1.36-.14-1.1.41-2.25 1.15-3.02.79-.82 2.13-1.42 3.2-1.35ZM20.52 17.16c-.53 1.22-.79 1.76-1.48 2.84-.96 1.49-2.32 3.34-4.01 3.36-1.5.02-1.88-.98-3.91-.96-2.03.01-2.46.98-3.96.96-1.69-.02-2.98-1.69-3.94-3.18-2.7-4.15-2.98-9.03-1.32-11.6 1.18-1.82 3.05-2.89 4.81-2.89 1.79 0 2.91.99 4.39.99 1.44 0 2.31-.99 4.38-.99 1.56 0 3.21.85 4.39 2.32-3.86 2.12-3.23 7.64.65 9.15Z" />
    </svg>
  );
}

function AndroidBrandMark({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M17.6 9.48l1.84-3.18a.48.48 0 0 0-.18-.65.48.48 0 0 0-.65.18l-1.87 3.24A11.4 11.4 0 0 0 12 8.02c-1.72 0-3.33.38-4.74 1.05L5.39 5.83a.48.48 0 0 0-.65-.18.48.48 0 0 0-.18.65L6.4 9.48C3.3 11.25 1.28 14.44 1 18h22c-.28-3.56-2.3-6.75-5.4-8.52ZM7.5 14.75a1 1 0 1 1 0-2 1 1 0 0 1 0 2Zm9 0a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z" />
    </svg>
  );
}

const TABLET_DEVICES = WEB_VIEWPORT_DEVICES.filter((d) => d.brand === 'Apple');
const PC_DEVICES = WEB_VIEWPORT_DEVICES.filter((d) => d.brand === 'Web');

export interface DevicePreviewStudioProps {
  projectId: string;
  project: BuilderProject;
  /** Called when switching back to Mode Edit (or closing modal) */
  onExitPreview: () => void;
  /** Optional persisted selected device id */
  selectedDeviceId?: string;
  onSelectDeviceId?: (id: string) => void;
  /** Render variant: inline fills editor main workspace; modal wraps in overlay */
  variant?: 'inline' | 'modal';
}

export function DevicePreviewStudio({
  projectId,
  project,
  onExitPreview,
  selectedDeviceId: controlledDeviceId,
  onSelectDeviceId,
  variant = 'inline',
}: DevicePreviewStudioProps) {
  const [internalDeviceId, setInternalDeviceId] = useState<string>(
    controlledDeviceId || DEFAULT_PREVIEW_DEVICE_ID
  );
  const activeDeviceId = controlledDeviceId ?? internalDeviceId;

  const activeDevice: PhoneDeviceSpec = useMemo(
    () => getPhoneDeviceById(activeDeviceId),
    [activeDeviceId]
  );

  // Split sidebars: Left = iOS & Tablet, Right = Android & PC
  const [leftPanelOpen, setLeftPanelOpen] = useState(true);
  const [rightPanelOpen, setRightPanelOpen] = useState(true);
  const [leftFilter, setLeftFilter] = useState<'all' | 'ios' | 'tablet'>('all');
  const [rightFilter, setRightFilter] = useState<'all' | 'android' | 'pc'>('all');
  const [leftSearch, setLeftSearch] = useState('');
  const [rightSearch, setRightSearch] = useState('');

  // Mobile/small-screen drawer fallback
  const [mobileDrawerSide, setMobileDrawerSide] = useState<'left' | 'right' | null>(null);

  const [rotated, setRotated] = useState(false);
  const [scaleMode, setScaleMode] = useState<'auto' | 0.75 | 1>('auto');
  const [iosUrlBarMode, setIosUrlBarMode] = useState<IosUrlBarMode>('bottom');
  const [androidNavMode, setAndroidNavMode] = useState<AndroidNavMode>('buttons');
  const [androidShowUrlBar, setAndroidShowUrlBar] = useState<boolean>(true);

  // Live synced browser chrome colors from the rendered microsite
  const [chromeColors, setChromeColors] = useState<PreviewChromeColors>({
    topBg: project.theme.canvasBg || '#FFFFFF',
    bottomBg: project.theme.canvasBg || '#FFFFFF',
  });

  // Live navigation state from PageRuntimeRenderer
  const [navSnapshot, setNavSnapshot] = useState<PreviewNavigationSnapshot>({
    canGoBack: false,
    pageLabel: project.title || 'Beranda',
    cartCount: 0,
    hasCartFeature: false,
  });

  // Imperative browser action nonces
  const [browserBackNonce, setBrowserBackNonce] = useState(0);
  const [browserHomeNonce, setBrowserHomeNonce] = useState(0);
  const [openCartNonce, setOpenCartNonce] = useState(0);
  const [replaySplashNonce, setReplaySplashNonce] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);
  const resolvedFlowConfig = useMemo(() => resolveProjectFlowConfig(project), [project]);

  // Auto-fit stage measurement
  const stageRef = useRef<HTMLDivElement>(null);
  const [stageSize, setStageSize] = useState<{ w: number; h: number }>({ w: 680, h: 740 });

  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect) return;
      setStageSize({ w: Math.max(280, rect.width), h: Math.max(360, rect.height) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const handleChooseDevice = useCallback(
    (device: PhoneDeviceSpec) => {
      if (onSelectDeviceId) {
        onSelectDeviceId(device.id);
      } else {
        setInternalDeviceId(device.id);
      }
      setRotated(false);
      setMobileDrawerSide(null);
    },
    [onSelectDeviceId]
  );

  const filterList = useCallback((list: PhoneDeviceSpec[], query: string) => {
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.brand.toLowerCase().includes(q) ||
        (d.sublabel || '').toLowerCase().includes(q) ||
        getCutoutLabel(d.cutout).toLowerCase().includes(q)
    );
  }, []);

  const filteredIos = useMemo(
    () => (leftFilter === 'tablet' ? [] : filterList(IOS_PHONE_DEVICES, leftSearch)),
    [leftFilter, leftSearch, filterList]
  );
  const filteredTablets = useMemo(
    () => (leftFilter === 'ios' ? [] : filterList(TABLET_DEVICES, leftSearch)),
    [leftFilter, leftSearch, filterList]
  );

  const filteredAndroid = useMemo(
    () => (rightFilter === 'pc' ? [] : filterList(ANDROID_PHONE_DEVICES, rightSearch)),
    [rightFilter, rightSearch, filterList]
  );
  const filteredPcs = useMemo(
    () => (rightFilter === 'android' ? [] : filterList(PC_DEVICES, rightSearch)),
    [rightFilter, rightSearch, filterList]
  );

  const pub = useMemo(() => resolveProjectPublishing(project), [project]);
  const displayUrl = useMemo(() => {
    const host =
      typeof window !== 'undefined' && window.location.host
        ? window.location.host.replace(/^www\./, '')
        : 'idea.web.id';
    const slug = pub.slug ? `/${pub.slug}` : '/toko';
    return `${host}${slug}`;
  }, [pub.slug]);
  const publicHref = pub.slug
    ? pub.isPublished
      ? `/${pub.slug}`
      : `/${pub.slug}?preview=1`
    : undefined;

  // Compute physical frame total dimensions to auto-fit smoothly in stage
  const frameScreenW = rotated ? activeDevice.height : activeDevice.width;
  const frameScreenH = rotated ? activeDevice.width : activeDevice.height;
  const isClassicIos =
    activeDevice.os === 'ios' && activeDevice.cutout === 'classic_bezel' && !rotated;
  const totalFrameW =
    activeDevice.os === 'web' && activeDevice.brand === 'Web'
      ? frameScreenW
      : frameScreenW + activeDevice.bezelWidth * 2;
  const totalFrameH =
    activeDevice.os === 'web' && activeDevice.brand === 'Web'
      ? frameScreenH + 44
      : frameScreenH + activeDevice.bezelWidth * 2 + (isClassicIos ? 98 : 0);

  const effectiveScale = useMemo(() => {
    if (scaleMode !== 'auto') return scaleMode;
    const availW = Math.max(220, stageSize.w - 40);
    // Reserve space above phone for the URL / Nav control strip + metadata
    const availH = Math.max(300, stageSize.h - 104);
    const fitW = availW / totalFrameW;
    const fitH = availH / totalFrameH;
    return Math.min(1, Math.max(0.38, Number(Math.min(fitW, fitH).toFixed(3))));
  }, [scaleMode, stageSize.w, stageSize.h, totalFrameW, totalFrameH]);

  const handleChromeColorsChange = useCallback((colors: PreviewChromeColors) => {
    setChromeColors((prev) =>
      prev.topBg === colors.topBg &&
      prev.bottomBg === colors.bottomBg &&
      Boolean(prev.scrolledPastHero) === Boolean(colors.scrolledPastHero)
        ? prev
        : colors
    );
  }, []);

  const handleNavSnapshotChange = useCallback((snap: PreviewNavigationSnapshot) => {
    setNavSnapshot((prev) =>
      prev.canGoBack === snap.canGoBack &&
      prev.pageLabel === snap.pageLabel &&
      prev.cartCount === snap.cartCount &&
      prev.hasCartFeature === snap.hasCartFeature
        ? prev
        : snap
    );
  }, []);

  const renderDeviceCard = (dev: PhoneDeviceSpec) => {
    const isSelected = dev.id === activeDevice.id;
    return (
      <button
        key={dev.id}
        type="button"
        onClick={() => handleChooseDevice(dev)}
        aria-pressed={isSelected}
        title={`${dev.name}${dev.sublabel ? ` (${dev.sublabel})` : ''} · ${dev.width}×${dev.height} px · ${getCutoutLabel(dev.cutout)}`}
        className={`group flex flex-col items-center justify-start text-center px-1 py-1.5 rounded-lg border transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 ${
          isSelected
            ? 'bg-[#ECFDF6] border-[#00A873] ring-1 ring-[#00A873]/40 shadow-2xs'
            : 'bg-white border-slate-200/85 hover:border-slate-300 hover:bg-slate-50/80'
        }`}
      >
        <PhoneDeviceThumbnail device={dev} active={isSelected} />
        <span
          className={`mt-1 text-[10px] leading-[1.2] font-semibold line-clamp-2 ${
            isSelected ? 'text-[#065F46]' : 'text-[#17243D]'
          }`}
        >
          {dev.name}
        </span>
        {dev.sublabel ? (
          <span className="mt-0.5 text-[9px] text-slate-400 font-medium leading-tight">
            {dev.sublabel}
          </span>
        ) : (
          <span className="mt-0.5 text-[9px] text-slate-400 tabular-nums leading-tight">
            {dev.width}×{dev.height}
          </span>
        )}
      </button>
    );
  };

  const renderLeftIosTabletPanel = () => {
    const totalCount = filteredIos.length + filteredTablets.length;
    return (
      <div className="flex flex-col h-full bg-white">
        <div className="px-3 pt-2.5 pb-2 border-b border-slate-200/80 space-y-2 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#17243D]">
              <AppleBrandMark className="w-3.5 h-3.5 text-[#17243D]" />
              <span>iOS &amp; Tablet</span>
            </div>
            <span className="text-[10.5px] font-medium text-slate-400 tabular-nums">
              {totalCount} tipe
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-slate-100 border border-slate-200/70">
            {(
              [
                { id: 'all', label: 'Semua' },
                { id: 'ios', label: 'iOS' },
                { id: 'tablet', label: 'Tablet' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setLeftFilter(tab.id)}
                className={`h-6.5 rounded-md text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  leftFilter === tab.id
                    ? 'bg-white text-[#17243D] shadow-2xs ring-1 ring-slate-200/80'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-3 h-3 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={leftSearch}
              onChange={(e) => setLeftSearch(e.target.value)}
              placeholder="Cari iPhone, iPad..."
              className="w-full h-7 pl-7 pr-6 rounded-lg bg-slate-50 border border-slate-200 text-[11.5px] text-[#17243D] placeholder:text-slate-400 outline-none focus:bg-white focus:border-[#00C98A] transition-colors"
            />
            {leftSearch && (
              <button
                type="button"
                onClick={() => setLeftSearch('')}
                aria-label="Hapus pencarian iOS"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2.5 space-y-3">
          {totalCount === 0 ? (
            <div className="py-8 text-center space-y-1.5">
              <p className="text-[11.5px] text-slate-500">Perangkat tidak ditemukan.</p>
              <button
                type="button"
                onClick={() => {
                  setLeftSearch('');
                  setLeftFilter('all');
                }}
                className="text-[11px] font-semibold text-emerald-700 hover:underline cursor-pointer"
              >
                Reset filter
              </button>
            </div>
          ) : (
            <>
              {filteredTablets.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between px-0.5">
                    <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-slate-500">
                      <Tablet className="w-3 h-3" />
                      <span>Tablet</span>
                    </span>
                    <span className="text-[10px] text-slate-400 tabular-nums">
                      {filteredTablets.length}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {filteredTablets.map(renderDeviceCard)}
                  </div>
                </div>
              )}

              {filteredIos.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between px-0.5">
                    <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-slate-500">
                      <AppleBrandMark className="w-3 h-3" />
                      <span>Apple iPhone</span>
                    </span>
                    <span className="text-[10px] text-slate-400 tabular-nums">
                      {filteredIos.length}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {filteredIos.map(renderDeviceCard)}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    );
  };

  const renderRightAndroidPcPanel = () => {
    const totalCount = filteredAndroid.length + filteredPcs.length;
    return (
      <div className="flex flex-col h-full bg-white">
        <div className="px-3 pt-2.5 pb-2 border-b border-slate-200/80 space-y-2 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#17243D]">
              <AndroidBrandMark className="w-3.5 h-3.5 text-emerald-600" />
              <span>Android &amp; PC</span>
            </div>
            <span className="text-[10.5px] font-medium text-slate-400 tabular-nums">
              {totalCount} tipe
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-slate-100 border border-slate-200/70">
            {(
              [
                { id: 'all', label: 'Semua' },
                { id: 'android', label: 'Android' },
                { id: 'pc', label: 'PC' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRightFilter(tab.id)}
                className={`h-6.5 rounded-md text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  rightFilter === tab.id
                    ? 'bg-white text-[#17243D] shadow-2xs ring-1 ring-slate-200/80'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-3 h-3 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={rightSearch}
              onChange={(e) => setRightSearch(e.target.value)}
              placeholder="Cari Galaxy, Pixel, PC..."
              className="w-full h-7 pl-7 pr-6 rounded-lg bg-slate-50 border border-slate-200 text-[11.5px] text-[#17243D] placeholder:text-slate-400 outline-none focus:bg-white focus:border-[#00C98A] transition-colors"
            />
            {rightSearch && (
              <button
                type="button"
                onClick={() => setRightSearch('')}
                aria-label="Hapus pencarian Android"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2.5 space-y-3">
          {totalCount === 0 ? (
            <div className="py-8 text-center space-y-1.5">
              <p className="text-[11.5px] text-slate-500">Perangkat tidak ditemukan.</p>
              <button
                type="button"
                onClick={() => {
                  setRightSearch('');
                  setRightFilter('all');
                }}
                className="text-[11px] font-semibold text-emerald-700 hover:underline cursor-pointer"
              >
                Reset filter
              </button>
            </div>
          ) : (
            <>
              {filteredPcs.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between px-0.5">
                    <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-slate-500">
                      <Monitor className="w-3 h-3" />
                      <span>PC / Desktop</span>
                    </span>
                    <span className="text-[10px] text-slate-400 tabular-nums">
                      {filteredPcs.length}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {filteredPcs.map(renderDeviceCard)}
                  </div>
                </div>
              )}

              {filteredAndroid.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between px-0.5">
                    <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-slate-500">
                      <AndroidBrandMark className="w-3 h-3 text-emerald-600" />
                      <span>Android Phones</span>
                    </span>
                    <span className="text-[10px] text-slate-400 tabular-nums">
                      {filteredAndroid.length}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {filteredAndroid.map(renderDeviceCard)}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    );
  };

  const studioBody = (
    <div className="flex-1 flex flex-col min-h-0 bg-[#EEF3F8] overflow-hidden">
      {/* ==================== TOP MODE & VIEWPORT BAR ==================== */}
      <div className="h-12 px-3 sm:px-4 bg-white border-b border-[#DCE5EF] flex items-center justify-between gap-2 shrink-0 z-20 overflow-x-auto">
        {/* Left: Toggle Nav Kiri (iOS & Tablet) */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setLeftPanelOpen((o) => !o)}
            title={leftPanelOpen ? 'Sembunyikan panel iOS & Tablet' : 'Tampilkan panel iOS & Tablet'}
            className="hidden lg:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#17243D] transition-colors cursor-pointer whitespace-nowrap"
          >
            {leftPanelOpen ? (
              <PanelLeftClose className="w-3.5 h-3.5 text-slate-500" />
            ) : (
              <PanelLeftOpen className="w-3.5 h-3.5 text-emerald-600" />
            )}
            <AppleBrandMark className="w-3 h-3" />
            <span>iOS &amp; Tablet</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileDrawerSide('left')}
            className="lg:hidden inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-[#17243D] transition-colors cursor-pointer whitespace-nowrap"
          >
            <AppleBrandMark className="w-3 h-3" />
            <span>iOS &amp; Tablet</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>
        </div>

        {/* Center (A): Switcher Mode Edit & Mode Preview + Rotate + Scale */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div
            role="tablist"
            aria-label="Mode Editor"
            className="inline-flex items-center gap-1 bg-slate-100/85 border border-slate-200/60 rounded-xl p-1"
          >
            <button
              type="button"
              role="tab"
              data-editor-mode="edit"
              aria-selected={false}
              aria-label="Mode Edit"
              onClick={onExitPreview}
              title="Kembali ke Mode Edit"
              className="w-8 h-7 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-800 hover:bg-white/60 transition-all duration-150 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40"
            >
              <PenTool className="w-4 h-4 shrink-0" />
            </button>
            <button
              type="button"
              role="tab"
              data-editor-mode="preview"
              aria-selected={true}
              aria-label="Mode Preview"
              title="Mode Preview (aktif)"
              className="w-8 h-7 inline-flex items-center justify-center rounded-lg bg-white text-emerald-600 shadow-[0_1px_2px_rgba(15,23,42,0.06)] ring-1 ring-slate-200/70 transition-all duration-150 shrink-0 cursor-default"
            >
              <Eye className="w-4 h-4 shrink-0" />
            </button>
          </div>

          <span className="hidden md:inline-block w-px h-5 bg-slate-200 shrink-0" aria-hidden="true" />

          {/* Scale selector */}
          <div className="hidden md:inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-100 border border-slate-200/80">
            {(
              [
                { id: 'auto', label: 'Auto' },
                { id: 0.75, label: '75%' },
                { id: 1, label: '100%' },
              ] as const
            ).map((sc) => (
              <button
                key={String(sc.id)}
                type="button"
                onClick={() => setScaleMode(sc.id)}
                className={`h-7 px-2 rounded-md text-[11px] font-semibold tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                  scaleMode === sc.id
                    ? 'bg-white text-[#17243D] shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {sc.label}
              </button>
            ))}
          </div>
        </div>

        {/* Right: Cart + Public Link + Toggle Nav Kanan (Android & PC) */}
        <div className="flex items-center gap-1.5 shrink-0">
          {navSnapshot.hasCartFeature && (
            <button
              type="button"
              onClick={() => setOpenCartNonce((n) => n + 1)}
              title="Buka Keranjang Belanja di pratinjau"
              className="h-8 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span className="tabular-nums">{navSnapshot.cartCount}</span>
            </button>
          )}
          {publicHref && (
            <a
              href={publicHref}
              target="_blank"
              rel="noopener noreferrer"
              title="Buka halaman di tab browser baru"
              className="hidden xl:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#17243D] transition-colors whitespace-nowrap"
            >
              <span>Buka Tab</span>
              <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
            </a>
          )}

          <button
            type="button"
            onClick={() => setRightPanelOpen((o) => !o)}
            title={
              rightPanelOpen ? 'Sembunyikan panel Android & PC' : 'Tampilkan panel Android & PC'
            }
            className="hidden lg:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#17243D] transition-colors cursor-pointer whitespace-nowrap"
          >
            <AndroidBrandMark className="w-3.5 h-3.5 text-emerald-600" />
            <span>Android &amp; PC</span>
            {rightPanelOpen ? (
              <PanelRightClose className="w-3.5 h-3.5 text-slate-500" />
            ) : (
              <PanelRightOpen className="w-3.5 h-3.5 text-emerald-600" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileDrawerSide('right')}
            className="lg:hidden inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-[#17243D] transition-colors cursor-pointer whitespace-nowrap"
          >
            <AndroidBrandMark className="w-3.5 h-3.5 text-emerald-600" />
            <span>Android &amp; PC</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {variant === 'modal' && (
            <button
              type="button"
              onClick={onExitPreview}
              aria-label="Tutup Pratinjau"
              className="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 inline-flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* ==================== 3-COLUMN SPLIT: NAV KIRI (iOS & Tablet) | STAGE HP | NAV KANAN (Android & PC) ==================== */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        {/* NAV KIRI: iOS & Tablet */}
        {leftPanelOpen && (
          <aside
            aria-label="Daftar Perangkat iOS dan Tablet"
            className="hidden lg:flex flex-col w-[264px] xl:w-[288px] shrink-0 border-r border-[#DCE5EF] bg-white min-h-0"
          >
            {renderLeftIosTabletPanel()}
          </aside>
        )}

        {/* Mobile/Tablet Slide-Over Drawer */}
        {mobileDrawerSide && (
          <div
            onClick={() => setMobileDrawerSide(null)}
            className={`lg:hidden fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-xs flex ${
              mobileDrawerSide === 'right' ? 'justify-end' : 'justify-start'
            }`}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-[min(320px,88vw)] h-full bg-white shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="h-11 px-3 border-b border-slate-200 flex items-center justify-between shrink-0">
                <span className="text-xs font-bold text-[#17243D] inline-flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{mobileDrawerSide === 'left' ? 'iOS & Tablet' : 'Android & PC'}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setMobileDrawerSide(null)}
                  className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 min-h-0 overflow-hidden">
                {mobileDrawerSide === 'left'
                  ? renderLeftIosTabletPanel()
                  : renderRightAndroidPcPanel()}
              </div>
            </div>
          </div>
        )}

        {/* CENTER LIVE STAGE */}
        <div
          ref={stageRef}
          className="flex-1 min-w-0 min-h-0 overflow-auto flex flex-col items-center justify-start px-4 py-4"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, rgba(148,163,184,0.22) 1px, transparent 0)',
            backgroundSize: '20px 20px',
          }}
        >
          {/* (B) CONTROLS RIGHT ABOVE THE PHONE: Device Title + URL Bawah/Atas/Penuh or Android Nav Controls */}
          <div className="mb-3 flex flex-col items-center gap-1.5 shrink-0 select-none">
            <div className="flex items-center justify-center gap-2 text-[11.5px] text-slate-500 flex-wrap">
              <span className="font-semibold text-[#17243D]">
                {activeDevice.name}
                {activeDevice.sublabel ? ` (${activeDevice.sublabel})` : ''}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {frameScreenW} × {frameScreenH} px
              </span>
              <span aria-hidden="true">·</span>
              <span>{getCutoutLabel(activeDevice.cutout)}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{Math.round(effectiveScale * 100)}%</span>
            </div>

            <div className="inline-flex items-center gap-1.5 flex-wrap justify-center">
              {activeDevice.os === 'ios' && (
                <div
                  className="inline-flex items-center gap-0.5 p-1 rounded-xl bg-white/95 border border-slate-200/90 shadow-2xs"
                  role="group"
                  aria-label="Posisi Kolom URL Safari iOS"
                >
                  {(
                    [
                      { id: 'bottom', label: 'URL Bawah' },
                      { id: 'top', label: 'URL Atas' },
                      { id: 'hidden', label: 'Penuh' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setIosUrlBarMode(opt.id)}
                      className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        iosUrlBarMode === opt.id
                          ? 'bg-[#17243D] text-white shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}

              {activeDevice.os === 'android' && (
                <>
                  <div
                    className="inline-flex items-center gap-0.5 p-1 rounded-xl bg-white/95 border border-slate-200/90 shadow-2xs"
                    role="group"
                    aria-label="Navigasi Bawah Android"
                  >
                    <button
                      type="button"
                      onClick={() => setAndroidNavMode('buttons')}
                      className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        androidNavMode === 'buttons'
                          ? 'bg-[#17243D] text-white shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                      }`}
                    >
                      3 Tombol
                    </button>
                    <button
                      type="button"
                      onClick={() => setAndroidNavMode('gesture')}
                      className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        androidNavMode === 'gesture'
                          ? 'bg-[#17243D] text-white shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                      }`}
                    >
                      Gesture
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setAndroidShowUrlBar((v) => !v)}
                    aria-pressed={androidShowUrlBar}
                    className={`h-9 px-3 rounded-xl border text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shadow-2xs ${
                      androidShowUrlBar
                        ? 'bg-[#ECFDF6] border-[#00C98A]/60 text-[#065F46]'
                        : 'bg-white/95 border-slate-200/90 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    Bar URL Chrome
                  </button>
                </>
              )}

              {resolvedFlowConfig.screens.splash && resolvedFlowConfig.splash.enabled && (
                <button
                  type="button"
                  onClick={() => setReplaySplashNonce((n) => n + 1)}
                  title="Putar ulang Splash Screen di perangkat ini"
                  className="h-9 px-3 rounded-xl border border-emerald-200 bg-emerald-50/95 hover:bg-emerald-100 text-emerald-700 inline-flex items-center gap-1.5 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shadow-2xs"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Splash</span>
                </button>
              )}

              {/* Orientation Rotate tepat di sebelah tombol Penuh / kontrol OS */}
              <button
                type="button"
                onClick={() => setRotated((r) => !r)}
                title={rotated ? 'Putar ke Portrait' : 'Putar ke Landscape'}
                className={`h-9 px-3 rounded-xl border inline-flex items-center gap-1.5 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shadow-2xs ${
                  rotated
                    ? 'bg-[#17243D] border-[#17243D] text-white'
                    : 'bg-white/95 border-slate-200/90 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>{rotated ? 'Landscape' : 'Portrait'}</span>
              </button>
            </div>
          </div>

          {/* Scaled Phone Wrapper */}
          <div
            style={{
              width: `${Math.round(totalFrameW * effectiveScale)}px`,
              height: `${Math.round(totalFrameH * effectiveScale)}px`,
            }}
            className="relative shrink-0 my-auto"
          >
            <div
              style={{
                transform: `scale(${effectiveScale})`,
                transformOrigin: 'top left',
                width: `${totalFrameW}px`,
                height: `${totalFrameH}px`,
              }}
            >
              {(() => {
                const seamlessTopInsetPx = (() => {
                  if (activeDevice.os === 'web' && activeDevice.brand === 'Web') return 0;
                  if (activeDevice.os === 'ios') {
                    if (iosUrlBarMode === 'top') return 0;
                    if (rotated) return 26;
                    if (activeDevice.cutout === 'classic_bezel') return 22;
                    if (
                      activeDevice.cutout === 'dynamic_island' ||
                      activeDevice.cutout === 'compact_island'
                    ) {
                      return 50;
                    }
                    if (
                      activeDevice.cutout === 'wide_notch' ||
                      activeDevice.cutout === 'narrow_notch'
                    ) {
                      return 44;
                    }
                    return 28;
                  }
                  if (activeDevice.os === 'android') {
                    if (androidShowUrlBar) return 0;
                    return rotated ? 24 : 32;
                  }
                  if (activeDevice.os === 'web' && activeDevice.brand === 'Apple') {
                    return rotated ? 26 : 28;
                  }
                  return 0;
                })();

                return (
                  <PhoneDeviceFrame
                    device={activeDevice}
                    rotated={rotated}
                    topChromeBg={chromeColors.topBg}
                    bottomChromeBg={chromeColors.bottomBg}
                    displayUrl={displayUrl}
                    iosUrlBarMode={iosUrlBarMode}
                    androidNavMode={androidNavMode}
                    androidShowUrlBar={androidShowUrlBar}
                    seamlessTopOverlay={seamlessTopInsetPx > 0}
                    topScrolledOverlay={Boolean(chromeColors.scrolledPastHero)}
                    scrolledChromeBg={project.theme.canvasBg || '#FFFFFF'}
                    canGoBack={navSnapshot.canGoBack}
                    onBrowserBack={() => setBrowserBackNonce((n) => n + 1)}
                    onBrowserHome={() => setBrowserHomeNonce((n) => n + 1)}
                    onBrowserReload={() => setReloadKey((k) => k + 1)}
                  >
                    <PageRuntimeRenderer
                      key={`${projectId}-${reloadKey}`}
                      projectId={projectId}
                      project={project}
                      mode="embedded_preview"
                      viewportWidth={frameScreenW}
                      viewportHeight={frameScreenH}
                      topSafeInsetPx={seamlessTopInsetPx}
                      mobileTouchScroll={!(activeDevice.os === 'web' && activeDevice.brand === 'Web')}
                      browserBackNonce={browserBackNonce}
                      browserHomeNonce={browserHomeNonce}
                      openCartNonce={openCartNonce}
                      replaySplashNonce={replaySplashNonce}
                      onChromeColorsChange={handleChromeColorsChange}
                      onNavigationStateChange={handleNavSnapshotChange}
                    />
                  </PhoneDeviceFrame>
                );
              })()}
            </div>
          </div>
        </div>

        {/* NAV KANAN: Android & PC */}
        {rightPanelOpen && (
          <aside
            aria-label="Daftar Perangkat Android dan PC"
            className="hidden lg:flex flex-col w-[264px] xl:w-[288px] shrink-0 border-l border-[#DCE5EF] bg-white min-h-0"
          >
            {renderRightAndroidPcPanel()}
          </aside>
        )}
      </div>
    </div>
  );

  if (variant === 'modal') {
    return (
      <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex flex-col">
        {studioBody}
      </div>
    );
  }

  return studioBody;
}
