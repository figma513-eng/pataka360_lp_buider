import type {
  SlideDotsPosition,
  SlideIndicatorConfig,
  SlideIndicatorModel,
  SlideIndicatorSize,
} from '../types/builder';

export interface ResolvedSlideIndicator {
  model: SlideIndicatorModel;
  opacity: number; // 0.1..1
  opacityPct: number; // 10..100
  showBackdrop: boolean;
  backdropColor: string;
  backdropOpacityPct: number; // 0..100
  backdropRgba: string;
  backdropBlur: number; // 0..16
  activeColor: string;
  inactiveColor: string;
  textColor: string;
  size: SlideIndicatorSize;
  gap: number;
  dotSize: number;
  pillActiveWidth: number;
  dashWidth: number;
  dashActiveWidth: number;
  dashHeight: number;
  barWidth: number;
  barHeight: number;
  fontSize: number;
  padY: number;
  padX: number;
}

export function hexToRgbaColor(color: string, alpha: number): string {
  const a = Math.max(0, Math.min(1, Number.isFinite(alpha) ? alpha : 1));
  const raw = (color || '').trim();
  if (!raw) return `rgba(15, 23, 42, ${a.toFixed(3)})`;
  if (raw.startsWith('rgba(') || raw.startsWith('rgb(')) {
    const nums = raw.match(/[\d.]+/g);
    if (nums && nums.length >= 3) {
      return `rgba(${nums[0]}, ${nums[1]}, ${nums[2]}, ${a.toFixed(3)})`;
    }
    return raw;
  }
  const hex = raw.replace(/^#/, '');
  if (hex.length === 3) {
    const r = parseInt(hex[0] + hex[0], 16);
    const g = parseInt(hex[1] + hex[1], 16);
    const b = parseInt(hex[2] + hex[2], 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
    }
  } else if (hex.length === 6) {
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
    }
  }
  return `rgba(15, 23, 42, ${a.toFixed(3)})`;
}

function isLightHex(color: string): boolean {
  const hex = (color || '').trim().replace(/^#/, '');
  let r = 15;
  let g = 23;
  let b = 42;
  if (hex.length === 3) {
    r = parseInt(hex[0] + hex[0], 16);
    g = parseInt(hex[1] + hex[1], 16);
    b = parseInt(hex[2] + hex[2], 16);
  } else if (hex.length === 6) {
    r = parseInt(hex.slice(0, 2), 16);
    g = parseInt(hex.slice(2, 4), 16);
    b = parseInt(hex.slice(4, 6), 16);
  }
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return false;
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62;
}

const SIZE_METRICS: Record<
  SlideIndicatorSize,
  {
    dotSize: number;
    pillActiveWidth: number;
    dashWidth: number;
    dashActiveWidth: number;
    dashHeight: number;
    barWidth: number;
    barHeight: number;
    fontSize: number;
    padY: number;
    padX: number;
  }
> = {
  sm: {
    dotSize: 5,
    pillActiveWidth: 14,
    dashWidth: 10,
    dashActiveWidth: 18,
    dashHeight: 3,
    barWidth: 64,
    barHeight: 3,
    fontSize: 9.5,
    padY: 3,
    padX: 8,
  },
  md: {
    dotSize: 6,
    pillActiveWidth: 18,
    dashWidth: 14,
    dashActiveWidth: 24,
    dashHeight: 4,
    barWidth: 86,
    barHeight: 4,
    fontSize: 10.5,
    padY: 4,
    padX: 10,
  },
  lg: {
    dotSize: 8,
    pillActiveWidth: 24,
    dashWidth: 18,
    dashActiveWidth: 30,
    dashHeight: 5,
    barWidth: 112,
    barHeight: 5,
    fontSize: 11.5,
    padY: 5,
    padX: 12,
  },
};

export function resolveSlideIndicator(
  config: SlideIndicatorConfig | undefined,
  position: SlideDotsPosition | 'left' | 'right' | 'top' | 'bottom' = 'below',
  defaultActiveColor = '#00C98A'
): ResolvedSlideIndicator {
  const isOverlayLike = position === 'overlay';
  const model: SlideIndicatorModel = config?.model ?? 'pill';
  const opacityPct =
    typeof config?.opacity === 'number' && Number.isFinite(config.opacity)
      ? Math.max(10, Math.min(100, Math.round(config.opacity)))
      : 100;

  const showBackdrop =
    typeof config?.showBackdrop === 'boolean' ? config.showBackdrop : isOverlayLike;

  const backdropColor = config?.backdropColor?.trim() || '#0F172A';
  const backdropOpacityPct =
    typeof config?.backdropOpacity === 'number' && Number.isFinite(config.backdropOpacity)
      ? Math.max(0, Math.min(100, Math.round(config.backdropOpacity)))
      : showBackdrop
        ? 45
        : 0;

  const backdropBlur =
    typeof config?.backdropBlur === 'number' && Number.isFinite(config.backdropBlur)
      ? Math.max(0, Math.min(16, Math.round(config.backdropBlur)))
      : showBackdrop && backdropOpacityPct > 0
        ? 4
        : 0;

  const hasVisibleBackdrop = showBackdrop && backdropOpacityPct > 0;
  const lightBackdrop = hasVisibleBackdrop && isLightHex(backdropColor);

  const activeColor = config?.activeColor?.trim() || defaultActiveColor || '#00C98A';
  const inactiveColor =
    config?.inactiveColor?.trim() ||
    (hasVisibleBackdrop
      ? lightBackdrop
        ? 'rgba(15, 23, 42, 0.28)'
        : 'rgba(255, 255, 255, 0.55)'
      : isOverlayLike
        ? 'rgba(255, 255, 255, 0.62)'
        : '#CBD5E1');

  const textColor = hasVisibleBackdrop
    ? lightBackdrop
      ? '#0F172A'
      : '#FFFFFF'
    : isOverlayLike
      ? '#FFFFFF'
      : '#334155';

  const size: SlideIndicatorSize = config?.size ?? 'md';
  const metrics = SIZE_METRICS[size] ?? SIZE_METRICS.md;
  const gap =
    typeof config?.gap === 'number' && Number.isFinite(config.gap)
      ? Math.max(3, Math.min(14, Math.round(config.gap)))
      : 6;

  return {
    model,
    opacity: opacityPct / 100,
    opacityPct,
    showBackdrop,
    backdropColor,
    backdropOpacityPct,
    backdropRgba: hasVisibleBackdrop
      ? hexToRgbaColor(backdropColor, backdropOpacityPct / 100)
      : 'transparent',
    backdropBlur: hasVisibleBackdrop ? backdropBlur : 0,
    activeColor,
    inactiveColor,
    textColor,
    size,
    gap,
    ...metrics,
  };
}

export function buildIndicatorContainerInlineCss(
  resolved: ResolvedSlideIndicator,
  orientation: 'horizontal' | 'vertical' = 'horizontal'
): string {
  const parts: string[] = [
    'display:inline-flex',
    'align-items:center',
    'justify-content:center',
    `flex-direction:${orientation === 'vertical' ? 'column' : 'row'}`,
    `gap:${resolved.gap}px`,
    `opacity:${resolved.opacity.toFixed(2)}`,
    'border-radius:9999px',
  ];
  if (resolved.showBackdrop && resolved.backdropOpacityPct > 0) {
    parts.push(`background:${resolved.backdropRgba}`);
    parts.push(
      orientation === 'vertical'
        ? `padding:${resolved.padX}px ${resolved.padY}px`
        : `padding:${resolved.padY}px ${resolved.padX}px`
    );
    if (resolved.backdropBlur > 0) {
      parts.push(`backdrop-filter:blur(${resolved.backdropBlur}px)`);
      parts.push(`-webkit-backdrop-filter:blur(${resolved.backdropBlur}px)`);
    }
    parts.push('box-shadow:0 2px 8px rgba(15,23,42,0.14)');
  }
  return parts.join('; ');
}

export function buildIndicatorItemInlineCss(
  resolved: ResolvedSlideIndicator,
  isActive: boolean,
  orientation: 'horizontal' | 'vertical' = 'horizontal'
): string {
  const vert = orientation === 'vertical';
  if (resolved.model === 'dots') {
    const d = resolved.dotSize;
    return `width:${d}px; height:${d}px; border-radius:9999px; border:none; padding:0; background:${
      isActive ? resolved.activeColor : resolved.inactiveColor
    }; transition:all 0.2s ease; cursor:pointer;`;
  }
  if (resolved.model === 'dash') {
    const w = vert
      ? resolved.dashHeight
      : isActive
        ? resolved.dashActiveWidth
        : resolved.dashWidth;
    const h = vert
      ? isActive
        ? resolved.dashActiveWidth
        : resolved.dashWidth
      : resolved.dashHeight;
    return `width:${w}px; height:${h}px; border-radius:9999px; border:none; padding:0; background:${
      isActive ? resolved.activeColor : resolved.inactiveColor
    }; transition:all 0.2s ease; cursor:pointer;`;
  }
  if (resolved.model === 'ring') {
    const d = resolved.dotSize + 2;
    return `width:${d}px; height:${d}px; border-radius:9999px; padding:0; box-sizing:border-box; border:${
      isActive ? `2px solid ${resolved.activeColor}` : `1.5px solid ${resolved.inactiveColor}`
    }; background:${isActive ? resolved.activeColor : 'transparent'}; transition:all 0.2s ease; cursor:pointer;`;
  }
  // default: 'pill'
  const w = vert ? resolved.dotSize : isActive ? resolved.pillActiveWidth : resolved.dotSize;
  const h = vert ? (isActive ? resolved.pillActiveWidth : resolved.dotSize) : resolved.dotSize;
  return `width:${w}px; height:${h}px; border-radius:9999px; border:none; padding:0; background:${
    isActive ? resolved.activeColor : resolved.inactiveColor
  }; transition:all 0.2s ease; cursor:pointer;`;
}

function escapeAttr(val: string): string {
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function serializeSlideIndicatorAttrs(
  resolved: ResolvedSlideIndicator,
  orientation: 'horizontal' | 'vertical' = 'horizontal',
  hasCustomActiveColor = false
): string {
  return [
    `data-si-box="1"`,
    `data-si-model="${escapeAttr(resolved.model)}"`,
    `data-si-active="${escapeAttr(resolved.activeColor)}"`,
    `data-si-custom-active="${hasCustomActiveColor ? '1' : '0'}"`,
    `data-si-inactive="${escapeAttr(resolved.inactiveColor)}"`,
    `data-si-text="${escapeAttr(resolved.textColor)}"`,
    `data-si-dot="${resolved.dotSize}"`,
    `data-si-pill="${resolved.pillActiveWidth}"`,
    `data-si-dash="${resolved.dashWidth}"`,
    `data-si-dash-active="${resolved.dashActiveWidth}"`,
    `data-si-dash-h="${resolved.dashHeight}"`,
    `data-si-bar-w="${resolved.barWidth}"`,
    `data-si-bar-h="${resolved.barHeight}"`,
    `data-si-font="${resolved.fontSize}"`,
    `data-si-orient="${orientation === 'vertical' ? 'v' : 'h'}"`,
  ].join(' ');
}

export function renderExportSlideIndicatorInnerHtml(
  resolved: ResolvedSlideIndicator,
  opts: {
    count: number;
    activeIndex?: number;
    orientation?: 'horizontal' | 'vertical';
    attrName: string;
    className?: string;
    ariaPrefix?: string;
    displayTotal?: number;
    displayActiveIndex?: number;
    extraAttrPerItem?: (idx: number) => string;
  }
): string {
  const safeCount = Math.max(1, opts.count);
  const activeIdx = Math.max(0, Math.min(safeCount - 1, opts.activeIndex ?? 0));
  const orientation = opts.orientation ?? 'horizontal';
  const vert = orientation === 'vertical';
  const displayTotal = Math.max(1, opts.displayTotal ?? safeCount);
  const displayActive = Math.max(0, Math.min(displayTotal - 1, opts.displayActiveIndex ?? activeIdx));

  if (resolved.model === 'number') {
    return `<span data-si-num style="font-size:${resolved.fontSize}px; font-weight:700; line-height:1; letter-spacing:0.03em; font-variant-numeric:tabular-nums; color:${escapeAttr(
      resolved.textColor
    )}; user-select:none;"><span data-si-num-cur style="color:${escapeAttr(
      resolved.activeColor
    )};">${displayActive + 1}</span><span style="opacity:0.55; margin:0 2px;">/</span><span data-si-num-tot>${displayTotal}</span></span>`;
  }

  if (resolved.model === 'bar') {
    const pct = (((displayActive + 1) / displayTotal) * 100).toFixed(2);
    const fillDim = vert ? `width:100%; height:${pct}%;` : `height:100%; width:${pct}%;`;
    return `<div data-si-bar-track style="position:relative; width:${
      vert ? resolved.barHeight : resolved.barWidth
    }px; height:${
      vert ? resolved.barWidth : resolved.barHeight
    }px; border-radius:9999px; background:${escapeAttr(
      resolved.inactiveColor
    )}; overflow:hidden;"><div data-si-bar-fill style="position:absolute; left:0; top:0; ${fillDim} border-radius:9999px; background:${escapeAttr(
      resolved.activeColor
    )}; transition:width 0.25s ease, height 0.25s ease;"></div></div>`;
  }

  const clsAttr = opts.className ? ` class="${escapeAttr(opts.className)}"` : '';
  const ariaPrefix = opts.ariaPrefix || 'Slide';
  return Array.from({ length: safeCount })
    .map((_, idx) => {
      const extra = opts.extraAttrPerItem ? opts.extraAttrPerItem(idx) : '';
      return `<button type="button"${clsAttr} ${opts.attrName}="${idx}"${extra} aria-label="${escapeAttr(
        `${ariaPrefix} ${idx + 1}`
      )}" style="${buildIndicatorItemInlineCss(resolved, idx === activeIdx, orientation)}"></button>`;
    })
    .join('');
}

