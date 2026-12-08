import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Lock,
  MoreVertical,
  RotateCw,
  Share,
  BookOpen,
  Copy,
  Home,
} from 'lucide-react';
import { PhoneDeviceSpec, PhoneFrameFinish } from '../utils/phoneDeviceCatalog';
import { isDarkHexColor, parseCssColor } from '../utils/mobileBrowserChrome';

function hexToTranslucentRgba(color: string, alpha: number): string {
  const parsed = parseCssColor(color);
  if (!parsed) return `rgba(255, 255, 255, ${alpha})`;
  return `rgba(${Math.round(parsed.r)}, ${Math.round(parsed.g)}, ${Math.round(parsed.b)}, ${alpha})`;
}

export type IosUrlBarMode = 'bottom' | 'top' | 'hidden';
export type AndroidNavMode = 'buttons' | 'gesture';

const FINISH_STYLES: Record<
  PhoneFrameFinish,
  { shell: string; ring: string; sideBtn: string }
> = {
  midnight: {
    shell: 'bg-[#12161F]',
    ring: 'ring-1 ring-[#30384A]',
    sideBtn: 'bg-[#262E3F]',
  },
  titanium: {
    shell: 'bg-[#2B2D31]',
    ring: 'ring-1 ring-[#70737C]/70',
    sideBtn: 'bg-[#5A5D66]',
  },
  silver: {
    shell: 'bg-[#2C323B]',
    ring: 'ring-1 ring-[#B7C0CC]/80',
    sideBtn: 'bg-[#8F99A8]',
  },
  graphite: {
    shell: 'bg-[#1A1D24]',
    ring: 'ring-1 ring-[#484F5E]/80',
    sideBtn: 'bg-[#363C4A]',
  },
  desert: {
    shell: 'bg-[#2E2622]',
    ring: 'ring-1 ring-[#B3957D]/75',
    sideBtn: 'bg-[#8E735E]',
  },
};

/**
 * Miniature SVG silhouette used in the device catalog cards (matching the reference grid style)
 */
export function PhoneDeviceThumbnail({
  device,
  active = false,
}: {
  device: PhoneDeviceSpec;
  active?: boolean;
}) {
  const isDesktop = device.os === 'web' && device.brand === 'Web';
  const maxBoxW = isDesktop ? 24 : 20;
  const maxBoxH = 26;
  const ratio = device.width / device.height;
  let w = Math.round(maxBoxH * ratio);
  let h = maxBoxH;
  if (w > maxBoxW) {
    w = maxBoxW;
    h = Math.round(maxBoxW / ratio);
  }
  w = Math.max(12, w);
  h = Math.max(15, h);

  const rx = isDesktop
    ? 2
    : Math.max(1.5, Math.min(4.8, Number(((device.outerRadius / 50) * 4.2).toFixed(1))));
  const strokeColor = active
    ? '#0F766E'
    : device.finish === 'desert'
    ? '#9A6B5D'
    : '#475569';
  const fillBg = active ? '#F0FDFA' : '#FFFFFF';
  const svgW = 26;
  const svgH = 28;
  const offsetY = isDesktop ? (svgH - 4 - h) / 2 : (svgH - h) / 2;

  return (
    <svg
      width={svgW}
      height={svgH}
      viewBox={`0 0 ${svgW} ${svgH}`}
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <g transform={`translate(${(svgW - w) / 2}, ${offsetY})`}>
        {/* Device outer body */}
        <rect
          x="0.6"
          y="0.6"
          width={w - 1.2}
          height={h - 1.2}
          rx={rx}
          fill={fillBg}
          stroke={strokeColor}
          strokeWidth={active ? '1.35' : '1.05'}
        />

        {/* Desktop monitor stand */}
        {isDesktop && (
          <>
            <line
              x1={w / 2}
              y1={h - 0.6}
              x2={w / 2}
              y2={h + 2.4}
              stroke={strokeColor}
              strokeWidth="1.1"
            />
            <line
              x1={w / 2 - 4}
              y1={h + 2.4}
              x2={w / 2 + 4}
              y2={h + 2.4}
              stroke={strokeColor}
              strokeWidth="1.1"
              strokeLinecap="round"
            />
          </>
        )}

        {/* Classic Home-button bezels (iPhone 5 / SE) */}
        {device.cutout === 'classic_bezel' && (
          <>
            <line
              x1="1.2"
              y1="4.2"
              x2={w - 1.2}
              y2="4.2"
              stroke={strokeColor}
              strokeWidth="0.7"
              strokeOpacity="0.65"
            />
            <line
              x1="1.2"
              y1={h - 4.2}
              x2={w - 1.2}
              y2={h - 4.2}
              stroke={strokeColor}
              strokeWidth="0.7"
              strokeOpacity="0.65"
            />
            <circle
              cx={w / 2}
              cy={h - 2.1}
              r="1.15"
              stroke={strokeColor}
              strokeWidth="0.75"
              fill="none"
            />
          </>
        )}

        {/* Wide notch (iPhone X - 12) */}
        {device.cutout === 'wide_notch' && (
          <path
            d={`M ${w * 0.27} 1 H ${w * 0.73} V 2.4 C ${w * 0.73} 2.9 ${w * 0.7} 3.1 ${w * 0.65} 3.1 H ${w * 0.35} C ${w * 0.3} 3.1 ${w * 0.27} 2.9 ${w * 0.27} 2.4 Z`}
            fill={strokeColor}
            fillOpacity="0.82"
          />
        )}

        {/* Narrow notch (iPhone 13 - 14) */}
        {device.cutout === 'narrow_notch' && (
          <path
            d={`M ${w * 0.33} 1 H ${w * 0.67} V 2.3 C ${w * 0.67} 2.8 ${w * 0.64} 3 ${w * 0.6} 3 H ${w * 0.4} C ${w * 0.36} 3 ${w * 0.33} 2.8 ${w * 0.33} 2.3 Z`}
            fill={strokeColor}
            fillOpacity="0.82"
          />
        )}

        {/* Dynamic Island */}
        {(device.cutout === 'dynamic_island' || device.cutout === 'compact_island') && (
          <rect
            x={w / 2 - (device.cutout === 'compact_island' ? 2.1 : 2.7)}
            y="2.1"
            width={device.cutout === 'compact_island' ? 4.2 : 5.4}
            height="1.4"
            rx="0.7"
            fill={strokeColor}
            fillOpacity="0.88"
          />
        )}

        {/* Android Center Punch Hole */}
        {device.cutout === 'punch_center' && (
          <circle cx={w / 2} cy="2.6" r="0.85" fill={strokeColor} fillOpacity="0.85" />
        )}

        {/* Android Left Punch Hole */}
        {device.cutout === 'punch_left' && (
          <circle cx="3.1" cy="2.8" r="0.85" fill={strokeColor} fillOpacity="0.85" />
        )}

        {/* Android Teardrop Notch */}
        {device.cutout === 'teardrop' && (
          <path
            d={`M ${w / 2 - 1.7} 0.9 Q ${w / 2} 3.5 ${w / 2 + 1.7} 0.9 Z`}
            fill={strokeColor}
            fillOpacity="0.82"
          />
        )}

        {/* Android Center Pill */}
        {device.cutout === 'pill_center' && (
          <rect x={w / 2 - 2} y="2" width="4" height="1.3" rx="0.65" fill={strokeColor} fillOpacity="0.85" />
        )}

        {/* Unfolded foldable crease line */}
        {device.isFoldable === 'unfolded' && (
          <line
            x1={w / 2}
            y1="1.5"
            x2={w / 2}
            y2={h - 1.5}
            stroke={strokeColor}
            strokeWidth="0.6"
            strokeDasharray="1.5 1.5"
            strokeOpacity="0.45"
          />
        )}

        {/* Bottom indicator hint */}
        {!device.hasHomeButton && device.os !== 'web' && (
          <rect
            x={w / 2 - 2.6}
            y={h - 2.5}
            width="5.2"
            height="0.8"
            rx="0.4"
            fill={strokeColor}
            fillOpacity="0.45"
          />
        )}
      </g>
    </svg>
  );
}

/**
 * Crisp inline vector icons for iOS & Android Status Bars
 */
function IosSignalIcon({ color }: { color: string }) {
  return (
    <svg width="16" height="11" viewBox="0 0 16 11" fill="none" aria-hidden="true">
      <rect x="0.5" y="7.5" width="2.6" height="3.2" rx="0.7" fill={color} />
      <rect x="4.5" y="5.5" width="2.6" height="5.2" rx="0.7" fill={color} />
      <rect x="8.5" y="3" width="2.6" height="7.7" rx="0.7" fill={color} />
      <rect x="12.5" y="0.5" width="2.6" height="10.2" rx="0.7" fill={color} />
    </svg>
  );
}

function IosWifiIcon({ color }: { color: string }) {
  return (
    <svg width="15" height="11" viewBox="0 0 15 11" fill="none" aria-hidden="true">
      <path
        d="M7.5 8.7a1.15 1.15 0 1 0 0 2.3 1.15 1.15 0 0 0 0-2.3Z"
        fill={color}
      />
      <path
        d="M4.6 6.8a4.2 4.2 0 0 1 5.8 0"
        stroke={color}
        strokeWidth="1.45"
        strokeLinecap="round"
      />
      <path
        d="M2.3 4.5a7.4 7.4 0 0 1 10.4 0"
        stroke={color}
        strokeWidth="1.45"
        strokeLinecap="round"
      />
      <path
        d="M0.7 2.4a10.2 10.2 0 0 1 13.6 0"
        stroke={color}
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeOpacity="0.92"
      />
    </svg>
  );
}

function IosBatteryIcon({ color, classic = false }: { color: string; classic?: boolean }) {
  return (
    <svg width={classic ? '22' : '25'} height="12" viewBox="0 0 25 12" fill="none" aria-hidden="true">
      <rect
        x="0.75"
        y="1"
        width="20.5"
        height="10"
        rx="3"
        stroke={color}
        strokeOpacity="0.45"
        strokeWidth="1.2"
      />
      <rect x="2.4" y="2.6" width="16.5" height="6.8" rx="1.6" fill={color} />
      <path
        d="M22.8 4.2v3.6a1.5 1.5 0 0 0 1.2-1.8 1.5 1.5 0 0 0-1.2-1.8Z"
        fill={color}
        fillOpacity="0.5"
      />
    </svg>
  );
}

function AndroidSignalTriangle({ color }: { color: string }) {
  return (
    <svg width="13" height="12" viewBox="0 0 13 12" fill="none" aria-hidden="true">
      <path d="M1 11L12 1V11H1Z" fill={color} fillOpacity="0.28" />
      <path d="M1 11L10.2 2.6V11H1Z" fill={color} />
    </svg>
  );
}

function AndroidWifiIcon({ color }: { color: string }) {
  return (
    <svg width="14" height="11" viewBox="0 0 14 11" fill="none" aria-hidden="true">
      <path
        d="M7 10.3L13.3 3.2C11.6 1.7 9.4 0.8 7 0.8C4.6 0.8 2.4 1.7 0.7 3.2L7 10.3Z"
        fill={color}
      />
    </svg>
  );
}

function AndroidBatteryIcon({ color }: { color: string }) {
  return (
    <svg width="10" height="13" viewBox="0 0 10 13" fill="none" aria-hidden="true">
      <rect x="3" y="0.5" width="4" height="1.5" rx="0.5" fill={color} fillOpacity="0.7" />
      <rect
        x="1"
        y="2"
        width="8"
        height="10.5"
        rx="1.5"
        stroke={color}
        strokeWidth="1.15"
        strokeOpacity="0.55"
      />
      <rect x="2.2" y="3.8" width="5.6" height="7.4" rx="0.7" fill={color} />
    </svg>
  );
}

export interface PhoneDeviceFrameProps {
  device: PhoneDeviceSpec;
  rotated?: boolean;
  /** Dynamic color synced to top of active page (header or top-edge photo dominant color) */
  topChromeBg: string;
  /** Dynamic color synced to bottom of active page (bottom navbar / cart bar / canvas bg) */
  bottomChromeBg: string;
  /** Display host/path in URL bar, e.g. "idea.app/kopi-senja" */
  displayUrl: string;
  iosUrlBarMode: IosUrlBarMode;
  androidNavMode: AndroidNavMode;
  androidShowUrlBar: boolean;
  /** When true and no top URL bar is active, float status bar transparently over the page hero so gradients never break */
  seamlessTopOverlay?: boolean;
  /** True once user scrolls past top hero so floating status bar smoothly transitions to frosted scrolledChromeBg */
  topScrolledOverlay?: boolean;
  scrolledChromeBg?: string;
  canGoBack?: boolean;
  onBrowserBack?: () => void;
  onBrowserHome?: () => void;
  onBrowserReload?: () => void;
  children: React.ReactNode;
}

export function PhoneDeviceFrame({
  device,
  rotated = false,
  topChromeBg,
  bottomChromeBg,
  displayUrl,
  iosUrlBarMode,
  androidNavMode,
  androidShowUrlBar,
  seamlessTopOverlay = false,
  topScrolledOverlay = false,
  scrolledChromeBg,
  canGoBack = false,
  onBrowserBack,
  onBrowserHome,
  onBrowserReload,
  children,
}: PhoneDeviceFrameProps) {
  const screenWidth = rotated ? device.height : device.width;
  const screenHeight = rotated ? device.width : device.height;

  const isIos = device.os === 'ios';
  const isAndroid = device.os === 'android';
  const isWeb = device.os === 'web';
  const isClassicIos = isIos && device.cutout === 'classic_bezel';
  const finish = FINISH_STYLES[device.finish] ?? FINISH_STYLES.midnight;

  const topDark = isDarkHexColor(topChromeBg);
  const topFg = topDark ? '#FFFFFF' : '#0F172A';
  const topMutedFg = topDark ? 'rgba(255,255,255,0.68)' : 'rgba(15,23,42,0.58)';
  const topPillBg = topDark ? 'rgba(255,255,255,0.13)' : 'rgba(15,23,42,0.07)';
  const topBorder = topDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.08)';

  const bottomDark = isDarkHexColor(bottomChromeBg);
  const bottomFg = bottomDark ? '#FFFFFF' : '#0F172A';
  const bottomMutedFg = bottomDark ? 'rgba(255,255,255,0.62)' : 'rgba(15,23,42,0.52)';
  const bottomPillBg = bottomDark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.07)';
  const bottomBorder = bottomDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.08)';

  const cleanDisplayHost = displayUrl.replace(/^https?:\/\//i, '');
  const nowStr = '9:41';

  // Desktop / Web browser window mockup
  if (isWeb && device.brand === 'Web') {
    return (
      <div
        className="flex flex-col bg-white rounded-2xl shadow-[0_24px_70px_rgba(15,23,42,0.18)] border border-slate-300/90 overflow-hidden select-none"
        style={{ width: `${screenWidth}px`, height: `${screenHeight + 44}px` }}
      >
        {/* Minimal desktop browser bar */}
        <div className="h-11 px-3.5 bg-slate-100 border-b border-slate-200 flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400/90" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400/90" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/90" />
          </div>
          <div className="flex items-center gap-1 text-slate-500">
            <button
              type="button"
              onClick={onBrowserBack}
              disabled={!canGoBack}
              title="Kembali"
              className="p-1 rounded hover:bg-slate-200/80 disabled:opacity-35 cursor-pointer disabled:cursor-default"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onBrowserReload}
              title="Muat ulang pratinjau"
              className="p-1 rounded hover:bg-slate-200/80 cursor-pointer"
            >
              <RotateCw className="w-3 h-3" />
            </button>
          </div>
          <div className="flex-1 max-w-md mx-auto h-7 px-3 rounded-lg bg-white border border-slate-200/90 flex items-center gap-1.5 text-[11px] text-slate-600 font-medium">
            <Lock className="w-3 h-3 text-emerald-600 shrink-0" />
            <span className="truncate">{cleanDisplayHost}</span>
          </div>
          <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
            {screenWidth}×{screenHeight}
          </span>
        </div>
        <div className="flex-1 min-h-0 flex flex-col relative overflow-hidden select-text">
          {children}
        </div>
      </div>
    );
  }

  // Height of iOS top status bar varies by cutout type
  const iosStatusHeight = rotated
    ? 26
    : isClassicIos
    ? 22
    : device.cutout === 'dynamic_island' || device.cutout === 'compact_island'
    ? 50
    : device.cutout === 'wide_notch' || device.cutout === 'narrow_notch'
    ? 44
    : 28;

  // Height of Android status bar
  const androidStatusHeight = rotated ? 24 : 32;

  const showIosTopUrl = isIos && iosUrlBarMode === 'top';
  const showIosBottomUrl = isIos && iosUrlBarMode === 'bottom';
  const showAndroidTopUrl = isAndroid && androidShowUrlBar;

  const useSeamlessIosTop = Boolean(seamlessTopOverlay) && (isIos || isWeb) && !showIosTopUrl;
  const useSeamlessAndroidTop = Boolean(seamlessTopOverlay) && isAndroid && !showAndroidTopUrl;
  const effectiveScrolledBg = scrolledChromeBg || bottomChromeBg || '#FFFFFF';
  const scrolledIsDark = isDarkHexColor(effectiveScrolledBg);
  const overlayStatusBg = topScrolledOverlay
    ? hexToTranslucentRgba(effectiveScrolledBg, 0.9)
    : 'transparent';
  const overlayStatusFg = topScrolledOverlay
    ? scrolledIsDark
      ? '#FFFFFF'
      : '#0F172A'
    : topFg;
  const overlayStatusBorder = topScrolledOverlay
    ? scrolledIsDark
      ? 'rgba(255,255,255,0.12)'
      : 'rgba(15,23,42,0.07)'
    : 'transparent';

  const bezelPad = device.bezelWidth;
  const outerRadius = isWeb ? device.outerRadius : device.outerRadius;
  const innerRadius = isWeb ? device.screenRadius : device.screenRadius;

  // Classic iPhone 5 / SE extra physical top/bottom chin
  const classicTopChin = isClassicIos && !rotated ? 46 : 0;
  const classicBottomChin = isClassicIos && !rotated ? 52 : 0;

  return (
    <div
      className={`relative shrink-0 shadow-[0_28px_80px_rgba(15,23,42,0.28)] ${finish.shell} ${finish.ring}`}
      style={{
        padding: `${bezelPad}px`,
        borderRadius: `${outerRadius}px`,
        width: `${screenWidth + bezelPad * 2}px`,
      }}
    >
      {/* Side Hardware Buttons (Portrait) */}
      {!rotated && !isWeb && (
        <>
          {/* Left volume / mute rockers */}
          <span
            aria-hidden="true"
            className={`absolute -left-[3px] top-[96px] w-[3px] h-7 rounded-l-sm ${finish.sideBtn}`}
          />
          <span
            aria-hidden="true"
            className={`absolute -left-[3px] top-[140px] w-[3px] h-12 rounded-l-sm ${finish.sideBtn}`}
          />
          <span
            aria-hidden="true"
            className={`absolute -left-[3px] top-[198px] w-[3px] h-12 rounded-l-sm ${finish.sideBtn}`}
          />
          {/* Right power button */}
          <span
            aria-hidden="true"
            className={`absolute -right-[3px] top-[156px] w-[3px] h-16 rounded-r-sm ${finish.sideBtn}`}
          />
        </>
      )}

      {/* Classic iPhone Top Hardware Chin (Earpiece + Camera) */}
      {classicTopChin > 0 && (
        <div
          style={{ height: `${classicTopChin}px` }}
          className="flex flex-col items-center justify-center gap-2 select-none"
        >
          <span className="w-2 h-2 rounded-full bg-[#242938] ring-1 ring-[#3D465C]" />
          <div className="flex items-center gap-2.5">
            <span className="w-2 h-2 rounded-full bg-[#1C2333] ring-1 ring-[#384359]" />
            <span className="w-12 h-1.5 rounded-full bg-[#252B3B]" />
          </div>
        </div>
      )}

      {/* INNER DISPLAY GLASS */}
      <div
        className="relative flex flex-col overflow-hidden"
        style={{
          width: `${screenWidth}px`,
          height: `${screenHeight}px`,
          borderRadius: `${innerRadius}px`,
          backgroundColor: topChromeBg,
          backgroundImage: `linear-gradient(to bottom, ${topChromeBg} 0%, ${topChromeBg} 50%, ${bottomChromeBg} 50%, ${bottomChromeBg} 100%)`,
          isolation: 'isolate',
        }}
      >
        {/* Subtle center crease reflection for Unfolded Foldables */}
        {device.isFoldable === 'unfolded' && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-3 z-40 opacity-35"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(15,23,42,0.16) 50%, transparent 100%)',
            }}
          />
        )}

        {/* ==================== TOP STATUS BAR (iOS / iPadOS) ==================== */}
        {(isIos || isWeb) && (
          <div
            data-sim-chrome="top-status"
            style={{
              height: useSeamlessIosTop ? `${iosStatusHeight}px` : `${iosStatusHeight + 1}px`,
              paddingBottom: useSeamlessIosTop ? '0px' : '1px',
              marginBottom: useSeamlessIosTop ? '0px' : '-1px',
              backgroundColor: useSeamlessIosTop ? overlayStatusBg : topChromeBg,
              color: useSeamlessIosTop ? overlayStatusFg : topFg,
              borderBottom: useSeamlessIosTop ? `0.5px solid ${overlayStatusBorder}` : undefined,
              backdropFilter: useSeamlessIosTop && topScrolledOverlay ? 'blur(14px)' : undefined,
              WebkitBackdropFilter:
                useSeamlessIosTop && topScrolledOverlay ? 'blur(14px)' : undefined,
              filter:
                useSeamlessIosTop && !topScrolledOverlay
                  ? overlayStatusFg === '#FFFFFF'
                    ? 'drop-shadow(0 1px 2px rgba(0,0,0,0.45))'
                    : 'drop-shadow(0 1px 1.5px rgba(255,255,255,0.65))'
                  : undefined,
            }}
            className={`${
              useSeamlessIosTop
                ? 'absolute top-0 inset-x-0 pointer-events-none'
                : 'relative shrink-0'
            } flex items-center justify-between px-5 transition-[background-color,color,border-color] duration-200 select-none z-40`}
          >
            {/* Left: Time (or classic signal + carrier on iPhone 5/SE) */}
            {isClassicIos && !rotated ? (
              <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                <IosSignalIcon color={useSeamlessIosTop ? overlayStatusFg : topFg} />
                <span className="text-[10.5px] tracking-tight">4G</span>
                <IosWifiIcon color={useSeamlessIosTop ? overlayStatusFg : topFg} />
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <span className="text-[13px] font-semibold tracking-tight tabular-nums leading-none">
                  {nowStr}
                </span>
                {isWeb && (
                  <span className="text-[11px] opacity-75 font-medium ml-1">Sab 5 Des</span>
                )}
              </div>
            )}

            {/* Center: Classic Time / Notch / Dynamic Island */}
            {isClassicIos && !rotated && (
              <span className="text-[11.5px] font-semibold tabular-nums leading-none">
                {nowStr}
              </span>
            )}

            {!rotated && device.cutout === 'wide_notch' && (
              <div
                aria-hidden="true"
                className="absolute top-0 left-1/2 -translate-x-1/2 w-[164px] h-[27px] bg-[#0B0D12] rounded-b-[18px] flex items-center justify-center gap-2.5"
              >
                <span className="w-11 h-1 rounded-full bg-[#1E2330]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#151D2F] ring-1 ring-[#2B3754]" />
              </div>
            )}

            {!rotated && device.cutout === 'narrow_notch' && (
              <div
                aria-hidden="true"
                className="absolute top-0 left-1/2 -translate-x-1/2 w-[124px] h-[25px] bg-[#0B0D12] rounded-b-[16px] flex items-center justify-center gap-2"
              >
                <span className="w-9 h-1 rounded-full bg-[#1E2330]" />
                <span className="w-2 h-2 rounded-full bg-[#151D2F] ring-1 ring-[#2B3754]" />
              </div>
            )}

            {!rotated &&
              (device.cutout === 'dynamic_island' || device.cutout === 'compact_island') && (
                <div
                  aria-hidden="true"
                  className={`absolute top-[10px] left-1/2 -translate-x-1/2 bg-[#07090D] rounded-full flex items-center justify-end pr-2.5 shadow-inner ${
                    device.cutout === 'compact_island' ? 'w-[86px] h-[25px]' : 'w-[114px] h-[30px]'
                  }`}
                >
                  <span className="w-3 h-3 rounded-full bg-[#121C30] ring-1 ring-[#273859] flex items-center justify-center">
                    <span className="w-1 h-1 rounded-full bg-[#385898]/70" />
                  </span>
                </div>
              )}

            {/* Right: Signal + Wi-Fi + Battery */}
            <div className="flex items-center gap-1.5">
              {!(isClassicIos && !rotated) && (
                <>
                  <IosSignalIcon color={useSeamlessIosTop ? overlayStatusFg : topFg} />
                  <IosWifiIcon color={useSeamlessIosTop ? overlayStatusFg : topFg} />
                </>
              )}
              {isClassicIos && !rotated && (
                <span className="text-[10.5px] font-semibold tabular-nums">100%</span>
              )}
              <IosBatteryIcon
                color={useSeamlessIosTop ? overlayStatusFg : topFg}
                classic={isClassicIos}
              />
            </div>
          </div>
        )}

        {/* ==================== TOP STATUS BAR (ANDROID) ==================== */}
        {isAndroid && (
          <div
            data-sim-chrome="top-status"
            style={{
              height: useSeamlessAndroidTop
                ? `${androidStatusHeight}px`
                : `${androidStatusHeight + 1}px`,
              paddingBottom: useSeamlessAndroidTop ? '0px' : '1px',
              marginBottom: useSeamlessAndroidTop ? '0px' : '-1px',
              backgroundColor: useSeamlessAndroidTop ? overlayStatusBg : topChromeBg,
              color: useSeamlessAndroidTop ? overlayStatusFg : topFg,
              borderBottom: useSeamlessAndroidTop ? `0.5px solid ${overlayStatusBorder}` : undefined,
              backdropFilter:
                useSeamlessAndroidTop && topScrolledOverlay ? 'blur(14px)' : undefined,
              WebkitBackdropFilter:
                useSeamlessAndroidTop && topScrolledOverlay ? 'blur(14px)' : undefined,
            }}
            className={`${
              useSeamlessAndroidTop
                ? 'absolute top-0 inset-x-0 pointer-events-none'
                : 'relative shrink-0'
            } flex items-center justify-between px-4 transition-[background-color,color,border-color] duration-200 select-none z-30`}
          >
            {/* Left Punch-Hole Cutout */}
            {!rotated && device.cutout === 'punch_left' && (
              <span
                aria-hidden="true"
                className="absolute left-3.5 top-1/2 -translate-y-1/2 w-[13px] h-[13px] rounded-full bg-[#090B10] ring-1 ring-[#242B3D]"
              />
            )}

            {/* Left: Android Clock */}
            <div
              className={`flex items-center gap-1.5 ${
                !rotated && device.cutout === 'punch_left' ? 'pl-5' : ''
              }`}
            >
              <span className="text-[12px] font-semibold tracking-tight tabular-nums leading-none">
                09:41
              </span>
            </div>

            {/* Center Cutout: Punch-Hole / Teardrop / Pill */}
            {!rotated && device.cutout === 'punch_center' && (
              <span
                aria-hidden="true"
                className="absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 w-[12px] h-[12px] rounded-full bg-[#090B10] ring-1 ring-[#242B3D]"
              />
            )}

            {!rotated && device.cutout === 'teardrop' && (
              <div
                aria-hidden="true"
                className="absolute top-0 left-1/2 -translate-x-1/2 w-[30px] h-[22px] bg-[#090B10] rounded-b-full flex items-center justify-center"
              >
                <span className="w-2.5 h-2.5 rounded-full bg-[#182238] ring-1 ring-[#2C3A57]" />
              </div>
            )}

            {!rotated && device.cutout === 'pill_center' && (
              <div
                aria-hidden="true"
                className="absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 w-[48px] h-[15px] rounded-full bg-[#090B10] flex items-center justify-between px-2"
              >
                <span className="w-2 h-2 rounded-full bg-[#182238]" />
                <span className="w-2 h-2 rounded-full bg-[#182238]" />
              </div>
            )}

            {/* Right: 5G + Wi-Fi + Signal Triangle + Android Battery */}
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-bold tracking-tight leading-none opacity-90">
                5G
              </span>
              <AndroidWifiIcon color={useSeamlessAndroidTop ? overlayStatusFg : topFg} />
              <AndroidSignalTriangle color={useSeamlessAndroidTop ? overlayStatusFg : topFg} />
              <div className="flex items-center gap-0.5">
                <span className="text-[10.5px] font-semibold tabular-nums leading-none">94%</span>
                <AndroidBatteryIcon color={useSeamlessAndroidTop ? overlayStatusFg : topFg} />
              </div>
            </div>
          </div>
        )}

        {/* ==================== ANDROID CHROME TOP ADDRESS BAR ==================== */}
        {showAndroidTopUrl && (
          <div
            data-sim-chrome="android-url-bar"
            style={{
              backgroundColor: topChromeBg,
              color: topFg,
              borderBottomColor: topBorder,
            }}
            className="h-[44px] px-2.5 border-b flex items-center gap-2 shrink-0 transition-colors duration-200 select-none z-20"
          >
            <button
              type="button"
              onClick={onBrowserHome}
              title="Kembali ke Beranda"
              className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-black/10 transition-colors cursor-pointer shrink-0"
              style={{ color: topFg }}
            >
              <Home className="w-4 h-4" strokeWidth={2} />
            </button>

            <div
              style={{ backgroundColor: topPillBg, color: topFg }}
              className="flex-1 min-w-0 h-8 rounded-full px-3 flex items-center gap-1.5 text-[12px]"
            >
              <Lock className="w-3 h-3 shrink-0 opacity-75" />
              <span className="truncate font-medium">{cleanDisplayHost}</span>
            </div>

            <button
              type="button"
              onClick={onBrowserReload}
              title="Muat ulang halaman"
              className="w-6 h-6 rounded-[5px] border-[1.6px] flex items-center justify-center text-[10px] font-bold tabular-nums shrink-0 cursor-pointer hover:opacity-80"
              style={{ borderColor: topFg, color: topFg }}
            >
              1
            </button>

            <button
              type="button"
              onClick={onBrowserReload}
              title="Muat ulang pratinjau"
              className="w-6 h-7 rounded-full flex items-center justify-center hover:bg-black/10 transition-colors cursor-pointer shrink-0"
              style={{ color: topFg }}
            >
              <MoreVertical className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* ==================== iOS SAFARI TOP ADDRESS BAR (OPTIONAL CLASSIC MODE) ==================== */}
        {showIosTopUrl && (
          <div
            data-sim-chrome="ios-top-url"
            style={{
              backgroundColor: topChromeBg,
              color: topFg,
              borderBottomColor: topBorder,
            }}
            className="h-[42px] px-3 border-b flex items-center gap-2 shrink-0 transition-colors duration-200 select-none z-20"
          >
            <div
              style={{ backgroundColor: topPillBg, color: topFg }}
              className="flex-1 min-w-0 h-8 rounded-xl px-2.5 flex items-center justify-between gap-2 text-[12px]"
            >
              <span className="text-[11px] font-semibold opacity-75 shrink-0">aA</span>
              <span className="inline-flex items-center gap-1 min-w-0">
                <Lock className="w-3 h-3 shrink-0 opacity-70" />
                <span className="truncate font-medium">{cleanDisplayHost}</span>
              </span>
              <button
                type="button"
                onClick={onBrowserReload}
                title="Muat ulang"
                className="p-0.5 rounded hover:bg-black/10 cursor-pointer shrink-0"
                style={{ color: topFg }}
              >
                <RotateCw className="w-3.5 h-3.5 opacity-80" />
              </button>
            </div>
          </div>
        )}

        {/* ==================== LIVE WEBSITE VIEWPORT ==================== */}
        <div className="flex-1 min-h-0 flex flex-col relative overflow-hidden">
          {children}
        </div>

        {/* ==================== iOS BOTTOM SAFARI URL BAR & HOME INDICATOR ==================== */}
        {isIos && (
          <div
            data-sim-chrome="ios-bottom-chrome"
            style={{
              backgroundColor: bottomChromeBg,
              color: bottomFg,
              borderTopColor: showIosBottomUrl ? bottomBorder : 'transparent',
            }}
            className={`shrink-0 transition-colors duration-200 select-none z-30 ${
              showIosBottomUrl ? 'border-t pt-2 px-3' : ''
            }`}
          >
            {showIosBottomUrl && (
              <>
                {/* Safari Pill URL Bar */}
                <div
                  style={{ backgroundColor: bottomPillBg, color: bottomFg }}
                  className="h-[36px] rounded-[12px] px-3 flex items-center justify-between gap-2 text-[12.5px] shadow-[inset_0_0_0_0.5px_rgba(128,128,128,0.16)]"
                >
                  <span className="text-[11.5px] font-semibold opacity-75 shrink-0">aA</span>
                  <div className="flex items-center gap-1 min-w-0">
                    <Lock className="w-3 h-3 shrink-0 opacity-70" />
                    <span className="truncate font-medium">{cleanDisplayHost}</span>
                  </div>
                  <button
                    type="button"
                    onClick={onBrowserReload}
                    title="Muat ulang pratinjau"
                    className="p-1 -mr-1 rounded-lg hover:bg-black/10 transition-colors cursor-pointer shrink-0"
                    style={{ color: bottomFg }}
                  >
                    <RotateCw className="w-3.5 h-3.5 opacity-85" />
                  </button>
                </div>

                {/* Safari Bottom Action Icons Row */}
                <div className="h-[34px] px-2 flex items-center justify-between mt-0.5">
                  <button
                    type="button"
                    onClick={onBrowserBack}
                    disabled={!canGoBack}
                    title={canGoBack ? 'Kembali ke halaman sebelumnya' : 'Halaman awal'}
                    className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-black/10 disabled:opacity-30 transition-colors cursor-pointer disabled:cursor-default"
                    style={{ color: bottomFg }}
                  >
                    <ChevronLeft className="w-5 h-5" strokeWidth={1.9} />
                  </button>
                  <button
                    type="button"
                    disabled
                    aria-label="Maju"
                    className="w-8 h-8 rounded-lg flex items-center justify-center opacity-30 cursor-default"
                    style={{ color: bottomFg }}
                  >
                    <ChevronRight className="w-5 h-5" strokeWidth={1.9} />
                  </button>
                  <button
                    type="button"
                    onClick={onBrowserHome}
                    title="Ke Beranda"
                    className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-black/10 transition-colors cursor-pointer"
                    style={{ color: bottomFg }}
                  >
                    <Share className="w-4 h-4" strokeWidth={1.85} />
                  </button>
                  <button
                    type="button"
                    onClick={onBrowserHome}
                    title="Beranda"
                    className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-black/10 transition-colors cursor-pointer"
                    style={{ color: bottomFg }}
                  >
                    <BookOpen className="w-4 h-4" strokeWidth={1.85} />
                  </button>
                  <button
                    type="button"
                    onClick={onBrowserReload}
                    title="Muat ulang"
                    className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-black/10 transition-colors cursor-pointer"
                    style={{ color: bottomFg }}
                  >
                    <Copy className="w-4 h-4" strokeWidth={1.85} />
                  </button>
                </div>
              </>
            )}

            {/* iOS Home Indicator (non-classic models) */}
            {!device.hasHomeButton && (
              <div className="h-[20px] flex items-center justify-center">
                <button
                  type="button"
                  onClick={onBrowserHome}
                  title="Home Indicator · Kembali ke Beranda"
                  aria-label="Home Indicator"
                  className="w-[126px] h-[5px] rounded-full cursor-pointer transition-opacity hover:opacity-100 opacity-85"
                  style={{ backgroundColor: bottomFg }}
                />
              </div>
            )}
          </div>
        )}

        {/* ==================== ANDROID BOTTOM NAVIGATION BAR (3-BUTTON / GESTURE) ==================== */}
        {isAndroid && (
          <div
            data-sim-chrome="android-bottom-nav"
            style={{
              backgroundColor: bottomChromeBg,
              color: bottomFg,
              borderTopColor: androidNavMode === 'buttons' ? bottomBorder : 'transparent',
            }}
            className={`shrink-0 transition-colors duration-200 select-none z-30 ${
              androidNavMode === 'buttons'
                ? 'h-[44px] border-t flex items-center justify-around px-8'
                : 'h-[20px] flex items-center justify-center'
            }`}
          >
            {androidNavMode === 'buttons' ? (
              device.androidNavOrder === 'samsung' ? (
                <>
                  {/* Samsung OneUI: Recent (|||) | Home (○) | Back (<) */}
                  <button
                    type="button"
                    onClick={onBrowserReload}
                    title="Aplikasi Terbaru / Segarkan"
                    aria-label="Recent Apps"
                    className="w-12 h-9 rounded-full flex items-center justify-center hover:bg-black/10 transition-colors cursor-pointer"
                    style={{ color: bottomMutedFg }}
                  >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <line x1="3.5" y1="2.5" x2="3.5" y2="13.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                      <line x1="8" y1="2.5" x2="8" y2="13.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                      <line x1="12.5" y1="2.5" x2="12.5" y2="13.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={onBrowserHome}
                    title="Beranda (Home)"
                    aria-label="Home"
                    className="w-12 h-9 rounded-full flex items-center justify-center hover:bg-black/10 transition-colors cursor-pointer"
                    style={{ color: bottomFg }}
                  >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <rect x="2.2" y="2.2" width="11.6" height="11.6" rx="4.2" stroke="currentColor" strokeWidth="1.7" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={onBrowserBack}
                    title="Kembali (Back)"
                    aria-label="Back"
                    className="w-12 h-9 rounded-full flex items-center justify-center hover:bg-black/10 transition-colors cursor-pointer"
                    style={{ color: canGoBack ? bottomFg : bottomMutedFg }}
                  >
                    <ChevronLeft className="w-5 h-5" strokeWidth={2} />
                  </button>
                </>
              ) : (
                <>
                  {/* Standard Material Android: Back (◁) | Home (○) | Overview (□) */}
                  <button
                    type="button"
                    onClick={onBrowserBack}
                    title="Kembali (Back)"
                    aria-label="Back"
                    className="w-12 h-9 rounded-full flex items-center justify-center hover:bg-black/10 transition-colors cursor-pointer"
                    style={{ color: canGoBack ? bottomFg : bottomMutedFg }}
                  >
                    <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                      <path
                        d="M11.8 2.8L4.2 8L11.8 13.2V2.8Z"
                        stroke="currentColor"
                        strokeWidth="1.65"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={onBrowserHome}
                    title="Beranda (Home)"
                    aria-label="Home"
                    className="w-12 h-9 rounded-full flex items-center justify-center hover:bg-black/10 transition-colors cursor-pointer"
                    style={{ color: bottomFg }}
                  >
                    <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                      <circle cx="8" cy="8" r="5.6" stroke="currentColor" strokeWidth="1.65" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={onBrowserReload}
                    title="Ringkasan / Segarkan"
                    aria-label="Overview"
                    className="w-12 h-9 rounded-full flex items-center justify-center hover:bg-black/10 transition-colors cursor-pointer"
                    style={{ color: bottomMutedFg }}
                  >
                    <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                      <rect x="2.6" y="2.6" width="10.8" height="10.8" rx="1.8" stroke="currentColor" strokeWidth="1.65" />
                    </svg>
                  </button>
                </>
              )
            ) : (
              <button
                type="button"
                onClick={onBrowserHome}
                title="Gesture Bar · Kembali ke Beranda"
                aria-label="Gesture Bar"
                className="w-[104px] h-[4px] rounded-full cursor-pointer opacity-80 hover:opacity-100"
                style={{ backgroundColor: bottomFg }}
              />
            )}
          </div>
        )}

        {/* iPad Home Indicator */}
        {isWeb && device.brand === 'Apple' && (
          <div
            style={{ backgroundColor: bottomChromeBg }}
            className="h-[18px] flex items-center justify-center shrink-0"
          >
            <span
              className="w-[150px] h-[4.5px] rounded-full opacity-75"
              style={{ backgroundColor: bottomFg }}
            />
          </div>
        )}
      </div>

      {/* Classic iPhone Bottom Physical Chin + Touch ID Home Button */}
      {classicBottomChin > 0 && (
        <div
          style={{ height: `${classicBottomChin}px` }}
          className="flex items-center justify-center select-none"
        >
          <button
            type="button"
            onClick={onBrowserHome}
            title="Tombol Home · Kembali ke Beranda"
            aria-label="Home Button"
            className="w-10 h-10 rounded-full bg-[#161B26] border-[1.5px] border-[#4A5366] hover:border-[#7B88A1] transition-colors flex items-center justify-center cursor-pointer"
          >
            <span className="w-3.5 h-3.5 rounded-[3.5px] border border-[#5B6478]/80" />
          </button>
        </div>
      )}
    </div>
  );
}

export function AppleOsGlyph({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M16.365 1.43c0 1.14-.465 2.22-1.22 3.01-.78.82-2.04 1.45-3.13 1.36-.14-1.1.41-2.25 1.15-3.02.79-.82 2.13-1.42 3.2-1.35ZM20.52 17.16c-.53 1.22-.79 1.76-1.48 2.84-.96 1.49-2.32 3.34-4.01 3.36-1.5.02-1.88-.98-3.91-.96-2.03.01-2.46.98-3.96.96-1.69-.02-2.98-1.69-3.94-3.18-2.7-4.15-2.98-9.03-1.32-11.6 1.18-1.82 3.05-2.89 4.81-2.89 1.79 0 2.91.99 4.39.99 1.44 0 2.31-.99 4.38-.99 1.56 0 3.21.85 4.39 2.32-3.86 2.12-3.23 7.64.65 9.15Z" />
    </svg>
  );
}

export function AndroidOsGlyph({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M17.6 9.48l1.84-3.18a.48.48 0 0 0-.18-.65.48.48 0 0 0-.65.18l-1.87 3.24A11.4 11.4 0 0 0 12 8.02c-1.72 0-3.33.38-4.74 1.05L5.39 5.83a.48.48 0 0 0-.65-.18.48.48 0 0 0-.18.65L6.4 9.48C3.3 11.25 1.28 14.44 1 18h22c-.28-3.56-2.3-6.75-5.4-8.52ZM7.5 14.75a1 1 0 1 1 0-2 1 1 0 0 1 0 2Zm9 0a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z" />
    </svg>
  );
}

/**
 * Reusable native mobile TOP status bar (+ optional Chrome/Safari URL bar)
 * used inside Mode Editor so designers see authentic iOS & Android top chrome live while editing.
 */
export function PhoneNativeTopChrome({
  os,
  topChromeBg,
  displayUrl = 'halaman-anda.app',
  androidShowUrlBar = true,
  overlayMode = false,
  isScrolledPastHero = false,
  scrolledBg = '#FFFFFF',
}: {
  os: 'ios' | 'android';
  topChromeBg: string;
  displayUrl?: string;
  androidShowUrlBar?: boolean;
  overlayMode?: boolean;
  isScrolledPastHero?: boolean;
  scrolledBg?: string;
}) {
  const topDark = isDarkHexColor(topChromeBg);
  const topFg = topDark ? '#FFFFFF' : '#0F172A';
  const topPillBg = topDark ? 'rgba(255,255,255,0.13)' : 'rgba(15,23,42,0.07)';
  const topBorder = topDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.08)';
  const cleanHost = displayUrl.replace(/^https?:\/\//i, '');
  const scrolledDark = isDarkHexColor(scrolledBg);
  const overlayBg = isScrolledPastHero ? hexToTranslucentRgba(scrolledBg, 0.9) : 'transparent';
  const overlayFg = isScrolledPastHero ? (scrolledDark ? '#FFFFFF' : '#0F172A') : topFg;
  const overlayBorder = isScrolledPastHero
    ? scrolledDark
      ? 'rgba(255,255,255,0.12)'
      : 'rgba(15,23,42,0.07)'
    : 'transparent';

  if (os === 'ios') {
    const activeFg = overlayMode ? overlayFg : topFg;
    return (
      <div
        data-editor-phone-chrome="ios-top"
        style={{
          height: overlayMode ? '48px' : '49px',
          paddingBottom: overlayMode ? '0px' : '1px',
          marginBottom: overlayMode ? '0px' : '-1px',
          backgroundColor: overlayMode ? overlayBg : topChromeBg,
          color: activeFg,
          borderBottom: overlayMode ? `0.5px solid ${overlayBorder}` : undefined,
          backdropFilter: overlayMode && isScrolledPastHero ? 'blur(14px)' : undefined,
          WebkitBackdropFilter: overlayMode && isScrolledPastHero ? 'blur(14px)' : undefined,
          filter:
            overlayMode && !isScrolledPastHero
              ? activeFg === '#FFFFFF'
                ? 'drop-shadow(0 1px 2px rgba(0,0,0,0.45))'
                : 'drop-shadow(0 1px 1.5px rgba(255,255,255,0.65))'
              : undefined,
        }}
        className={`${
          overlayMode ? 'absolute top-0 inset-x-0 z-40' : 'relative shrink-0 z-40'
        } flex items-center justify-between px-6 transition-[background-color,color,border-color] duration-200 select-none pointer-events-none`}
      >
        <span className="text-[13px] font-semibold tracking-tight tabular-nums leading-none">
          9:41
        </span>

        {/* Dynamic Island */}
        <div
          aria-hidden="true"
          className="absolute top-[10px] left-1/2 -translate-x-1/2 w-[112px] h-[28px] bg-[#07090D] rounded-full flex items-center justify-end pr-2.5 shadow-inner"
        >
          <span className="w-3 h-3 rounded-full bg-[#121C30] ring-1 ring-[#273859] flex items-center justify-center">
            <span className="w-1 h-1 rounded-full bg-[#385898]/70" />
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <IosSignalIcon color={activeFg} />
          <IosWifiIcon color={activeFg} />
          <IosBatteryIcon color={activeFg} />
        </div>
      </div>
    );
  }

  return (
    <div
      data-editor-phone-chrome="android-top"
      style={!androidShowUrlBar ? { marginBottom: '-1px' } : undefined}
      className="shrink-0 select-none pointer-events-none z-40"
    >
      {/* Android Status Bar with Punch-Hole */}
      <div
        style={{
          height: '33px',
          paddingBottom: '1px',
          marginBottom: '-1px',
          backgroundColor: topChromeBg,
          color: topFg,
        }}
        className="relative flex items-center justify-between px-4 transition-colors duration-200"
      >
        <span className="text-[12px] font-semibold tracking-tight tabular-nums leading-none">
          09:41
        </span>

        <span
          aria-hidden="true"
          className="absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 w-[12px] h-[12px] rounded-full bg-[#090B10] ring-1 ring-[#242B3D]"
        />

        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-bold tracking-tight leading-none opacity-90">5G</span>
          <AndroidWifiIcon color={topFg} />
          <AndroidSignalTriangle color={topFg} />
          <div className="flex items-center gap-0.5">
            <span className="text-[10.5px] font-semibold tabular-nums leading-none">94%</span>
            <AndroidBatteryIcon color={topFg} />
          </div>
        </div>
      </div>

      {/* Android Chrome Address Bar */}
      {androidShowUrlBar && (
        <div
          style={{
            backgroundColor: topChromeBg,
            color: topFg,
            borderBottomColor: topBorder,
          }}
          className="h-[42px] px-2.5 border-b flex items-center gap-2 transition-colors duration-200"
        >
          <span className="w-7 h-7 rounded-full flex items-center justify-center opacity-85 shrink-0">
            <Home className="w-4 h-4" strokeWidth={2} />
          </span>

          <div
            style={{ backgroundColor: topPillBg, color: topFg }}
            className="flex-1 min-w-0 h-8 rounded-full px-3 flex items-center gap-1.5 text-[12px]"
          >
            <Lock className="w-3 h-3 shrink-0 opacity-75" />
            <span className="truncate font-medium">{cleanHost}</span>
          </div>

          <span
            className="w-5 h-5 rounded-[4.5px] border-[1.5px] flex items-center justify-center text-[9.5px] font-bold tabular-nums shrink-0"
            style={{ borderColor: topFg, color: topFg }}
          >
            1
          </span>

          <span className="w-5 h-6 flex items-center justify-center opacity-85 shrink-0">
            <MoreVertical className="w-4 h-4" />
          </span>
        </div>
      )}
    </div>
  );
}

/**
 * Reusable native mobile BOTTOM browser/system chrome
 * (iOS Safari Bottom URL Bar + Home Indicator, or Android 3-Button Navigation Bar)
 * used inside Mode Editor so designers see real bottom safe-area & navigation bars live.
 */
export function PhoneNativeBottomChrome({
  os,
  bottomChromeBg,
  displayUrl = 'halaman-anda.app',
}: {
  os: 'ios' | 'android';
  bottomChromeBg: string;
  displayUrl?: string;
}) {
  const bottomDark = isDarkHexColor(bottomChromeBg);
  const bottomFg = bottomDark ? '#FFFFFF' : '#0F172A';
  const bottomMutedFg = bottomDark ? 'rgba(255,255,255,0.62)' : 'rgba(15,23,42,0.52)';
  const bottomPillBg = bottomDark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.07)';
  const bottomBorder = bottomDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.08)';
  const cleanHost = displayUrl.replace(/^https?:\/\//i, '');

  if (os === 'ios') {
    return (
      <div
        data-editor-phone-chrome="ios-bottom"
        style={{
          backgroundColor: bottomChromeBg,
          color: bottomFg,
          borderTopColor: bottomBorder,
        }}
        className="shrink-0 border-t pt-2 px-3 transition-colors duration-200 select-none pointer-events-none z-20"
      >
        {/* Safari Bottom Pill URL Bar */}
        <div
          style={{ backgroundColor: bottomPillBg, color: bottomFg }}
          className="h-[34px] rounded-[11px] px-3 flex items-center justify-between gap-2 text-[12px] shadow-[inset_0_0_0_0.5px_rgba(128,128,128,0.16)]"
        >
          <span className="text-[11px] font-semibold opacity-75 shrink-0">aA</span>
          <div className="flex items-center gap-1 min-w-0">
            <Lock className="w-3 h-3 shrink-0 opacity-70" />
            <span className="truncate font-medium">{cleanHost}</span>
          </div>
          <RotateCw className="w-3.5 h-3.5 opacity-80 shrink-0" />
        </div>

        {/* Safari Action Row */}
        <div className="h-[32px] px-3 flex items-center justify-between mt-0.5 opacity-85">
          <ChevronLeft className="w-5 h-5 opacity-40" strokeWidth={1.9} />
          <ChevronRight className="w-5 h-5 opacity-35" strokeWidth={1.9} />
          <Share className="w-4 h-4" strokeWidth={1.85} />
          <BookOpen className="w-4 h-4" strokeWidth={1.85} />
          <Copy className="w-4 h-4" strokeWidth={1.85} />
        </div>

        {/* Home Indicator */}
        <div className="h-[18px] flex items-center justify-center">
          <span
            className="w-[126px] h-[4.5px] rounded-full opacity-80"
            style={{ backgroundColor: bottomFg }}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      data-editor-phone-chrome="android-bottom"
      style={{
        backgroundColor: bottomChromeBg,
        color: bottomFg,
        borderTopColor: bottomBorder,
      }}
      className="h-[44px] border-t flex items-center justify-around px-10 shrink-0 transition-colors duration-200 select-none pointer-events-none z-20"
    >
      {/* Back (◁) */}
      <span style={{ color: bottomMutedFg }} className="flex items-center justify-center">
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
          <path
            d="M11.8 2.8L4.2 8L11.8 13.2V2.8Z"
            stroke="currentColor"
            strokeWidth="1.65"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      {/* Home (○) */}
      <span style={{ color: bottomFg }} className="flex items-center justify-center">
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
          <circle cx="8" cy="8" r="5.6" stroke="currentColor" strokeWidth="1.65" />
        </svg>
      </span>
      {/* Overview (□) */}
      <span style={{ color: bottomMutedFg }} className="flex items-center justify-center">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
          <rect
            x="2.6"
            y="2.6"
            width="10.8"
            height="10.8"
            rx="1.8"
            stroke="currentColor"
            strokeWidth="1.65"
          />
        </svg>
      </span>
    </div>
  );
}
