import type { BottomNavbarNotchAnimStyle } from '../types/builder.ts';

export interface CurvedNotchGeometry {
  svgWidth: number;
  svgHeight: number;
  shadowPadTop: number;
  cx: number;
  barHeight: number;
  orbSize: number;
  orbTopOffset: number;
  notchDepth: number;
  notchGap: number;
  fillPath: string;
  topStrokePath: string;
  transitionCss: string;
  transitionDurationMs: number;
  transitionEasing: string;
}

export function shouldShowCurvedNotchTopStroke(
  barBg?: string,
  borderColor?: string
): boolean {
  const b = (borderColor || '').trim().toLowerCase();
  if (!b || b === 'transparent' || b === 'none') return false;
  const bg = (barBg || '').trim().replace(/^#/, '');
  const full = bg.length === 3 ? bg.split('').map((c) => c + c).join('') : bg;
  if (!/^[0-9a-f]{6}$/i.test(full)) return false;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const bl = parseInt(full.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * bl) / 255;
  return luminance >= 0.88;
}

export function resolveNotchTransition(style?: BottomNavbarNotchAnimStyle): {
  durationMs: number;
  easing: string;
  css: string;
} {
  if (style === 'elastic') {
    return {
      durationMs: 500,
      easing: 'cubic-bezier(0.34, 1.38, 0.64, 1)',
      css: '500ms cubic-bezier(0.34, 1.38, 0.64, 1)',
    };
  }
  if (style === 'snappy') {
    return {
      durationMs: 260,
      easing: 'cubic-bezier(0.25, 0.9, 0.3, 1)',
      css: '260ms cubic-bezier(0.25, 0.9, 0.3, 1)',
    };
  }
  return {
    durationMs: 400,
    easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    css: '400ms cubic-bezier(0.22, 1, 0.36, 1)',
  };
}

/**
 * Generates exact concentric cubic-Bezier geometry for the liquid curved-notch bottom navbar.
 * Uses a 1600px wide fixed-coordinate SVG centered at x=800 with top shadow bleed space so
 * upward drop-shadows never clip into a straight horizontal line above the notch.
 */
export function computeCurvedNotchGeometry(params: {
  orbSize: number;
  notchDepth: number;
  notchGap: number;
  barPaddingY: number;
  iconSize: number;
  showLabels: boolean;
  labelSize: number;
  animStyle?: BottomNavbarNotchAnimStyle;
}): CurvedNotchGeometry {
  const svgWidth = 1600;
  const cx = svgWidth / 2;
  const shadowPadTop = 22;
  const orbSize = Math.max(40, Math.min(64, Math.round(params.orbSize)));
  const notchGap = Math.max(3, Math.min(12, Math.round(params.notchGap)));
  const rawDepth = Math.max(28, Math.min(48, Math.round(params.notchDepth)));
  const extraLabelH = params.showLabels ? Math.max(12, params.labelSize + 4) : 0;
  const minBarH = Math.max(
    56,
    rawDepth + 16 + Math.round(params.barPaddingY * 0.7) + Math.round(extraLabelH * 0.5)
  );
  const barHeight = Math.max(minBarH, params.iconSize + params.barPaddingY * 2 + 24 + extraLabelH);
  const notchDepth = Math.min(rawDepth, barHeight - 12);
  const svgHeight = barHeight + shadowPadTop;

  // Position the floating orb concentrically inside the curved cradle:
  // Bottom of orb sits `notchGap` above `notchDepth`.
  const orbBottomY = notchDepth - notchGap;
  const orbTopOffset = Math.round(orbBottomY - orbSize);

  const radius = orbSize / 2;
  const cradleHalf = radius + notchGap;
  const shoulder = Math.round(cradleHalf * 1.68);
  const cp1x = Math.round(shoulder * 0.54);
  const cp2x = Math.round(cradleHalf * 0.94);

  const y0 = shadowPadTop;
  const yBottom = y0 + notchDepth;
  const leftStart = cx - shoulder;
  const rightEnd = cx + shoulder;

  const topStrokePath = [
    `M 0 ${y0}`,
    `L ${leftStart} ${y0}`,
    `C ${cx - cp1x} ${y0}, ${cx - cp2x} ${yBottom}, ${cx} ${yBottom}`,
    `C ${cx + cp2x} ${yBottom}, ${cx + cp1x} ${y0}, ${rightEnd} ${y0}`,
    `L ${svgWidth} ${y0}`,
  ].join(' ');

  const fillPath = `${topStrokePath} L ${svgWidth} ${svgHeight} L 0 ${svgHeight} Z`;

  const tr = resolveNotchTransition(params.animStyle);

  return {
    svgWidth,
    svgHeight,
    shadowPadTop,
    cx,
    barHeight,
    orbSize,
    orbTopOffset,
    notchDepth,
    notchGap,
    fillPath,
    topStrokePath,
    transitionCss: tr.css,
    transitionDurationMs: tr.durationMs,
    transitionEasing: tr.easing,
  };
}

export function getCurvedNavActivePercent(activeIndex: number, totalCount: number): number {
  const safeTotal = Math.max(1, totalCount);
  const safeIdx = Math.max(0, Math.min(safeTotal - 1, activeIndex));
  return ((safeIdx + 0.5) / safeTotal) * 100;
}
