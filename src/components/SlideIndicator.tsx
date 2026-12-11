import React from 'react';
import type { SlideDotsPosition, SlideIndicatorConfig } from '../types/builder';
import { resolveSlideIndicator } from '../utils/slideIndicatorStyle';

export interface SlideIndicatorProps {
  count: number;
  activeIndex: number;
  onSelect?: (index: number) => void;
  position?: SlideDotsPosition | 'left' | 'right' | 'top' | 'bottom';
  orientation?: 'horizontal' | 'vertical';
  config?: SlideIndicatorConfig;
  accentColor?: string;
  className?: string;
  style?: React.CSSProperties;
  ariaLabel?: string;
  itemLabelPrefix?: string;
  /** Optional custom total shown in number/bar model when dots are bucketed (e.g. 3 dots for 5 slides) */
  displayTotal?: number;
  displayActiveIndex?: number;
  dataAttributes?: Record<string, string>;
}

export function SlideIndicator({
  count,
  activeIndex,
  onSelect,
  position = 'below',
  orientation = 'horizontal',
  config,
  accentColor = '#00C98A',
  className = '',
  style,
  ariaLabel = 'Indikator slide',
  itemLabelPrefix = 'Slide',
  displayTotal,
  displayActiveIndex,
  dataAttributes,
}: SlideIndicatorProps) {
  const safeCount = Math.max(0, Math.floor(count));
  if (safeCount <= 1) return null;

  const safeActive = Math.max(0, Math.min(safeCount - 1, activeIndex));
  const resolved = resolveSlideIndicator(config, position, accentColor);
  const isVert = orientation === 'vertical';

  const hasBackdrop = resolved.showBackdrop && resolved.backdropOpacityPct > 0;
  const containerStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: isVert ? 'column' : 'row',
    gap: `${resolved.gap}px`,
    opacity: resolved.opacity,
    borderRadius: '9999px',
    ...(hasBackdrop
      ? {
          backgroundColor: resolved.backdropRgba,
          padding: isVert
            ? `${resolved.padX}px ${resolved.padY}px`
            : `${resolved.padY}px ${resolved.padX}px`,
          backdropFilter: resolved.backdropBlur > 0 ? `blur(${resolved.backdropBlur}px)` : undefined,
          WebkitBackdropFilter:
            resolved.backdropBlur > 0 ? `blur(${resolved.backdropBlur}px)` : undefined,
          boxShadow: '0 2px 8px rgba(15, 23, 42, 0.14)',
        }
      : {}),
    ...style,
  };

  const numTotal = Math.max(safeCount, displayTotal ?? safeCount);
  const numActive = Math.max(0, Math.min(numTotal - 1, displayActiveIndex ?? safeActive));

  if (resolved.model === 'number') {
    const numberBg = hasBackdrop
      ? resolved.backdropRgba
      : position === 'overlay'
        ? 'rgba(15, 23, 42, 0.35)'
        : 'rgba(15, 23, 42, 0.06)';
    return (
      <div
        {...dataAttributes}
        role="status"
        aria-label={ariaLabel}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        className={className}
        style={{
          ...containerStyle,
          backgroundColor: hasBackdrop ? resolved.backdropRgba : numberBg,
          padding: `${Math.max(2, resolved.padY - 1)}px ${resolved.padX}px`,
          color: resolved.textColor,
          fontSize: `${resolved.fontSize}px`,
          fontWeight: 700,
          lineHeight: 1.2,
          fontVariantNumeric: 'tabular-nums',
          letterSpacing: '0.02em',
        }}
      >
        <span style={{ color: resolved.activeColor }}>{numActive + 1}</span>
        <span style={{ opacity: 0.65 }}>/</span>
        <span>{numTotal}</span>
      </div>
    );
  }

  if (resolved.model === 'bar') {
    const pct = numTotal > 1 ? ((numActive + 1) / numTotal) * 100 : 100;
    return (
      <div
        {...dataAttributes}
        role="progressbar"
        aria-label={ariaLabel}
        aria-valuemin={1}
        aria-valuemax={numTotal}
        aria-valuenow={numActive + 1}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        className={className}
        style={containerStyle}
      >
        <div
          style={{
            width: isVert ? `${resolved.barHeight}px` : `${resolved.barWidth}px`,
            height: isVert ? `${resolved.barWidth}px` : `${resolved.barHeight}px`,
            borderRadius: '9999px',
            backgroundColor: resolved.inactiveColor,
            overflow: 'hidden',
            position: 'relative',
          }}
        >
          <div
            style={{
              width: isVert ? '100%' : `${pct}%`,
              height: isVert ? `${pct}%` : '100%',
              borderRadius: '9999px',
              backgroundColor: resolved.activeColor,
              transition: 'width 220ms ease, height 220ms ease',
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      {...dataAttributes}
      role="tablist"
      aria-label={ariaLabel}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className={className}
      style={containerStyle}
    >
      {Array.from({ length: safeCount }).map((_, idx) => {
        const isActive = idx === safeActive;
        let itemStyle: React.CSSProperties;

        if (resolved.model === 'dots') {
          itemStyle = {
            width: `${resolved.dotSize}px`,
            height: `${resolved.dotSize}px`,
            backgroundColor: isActive ? resolved.activeColor : resolved.inactiveColor,
          };
        } else if (resolved.model === 'dash') {
          itemStyle = {
            width: isVert
              ? `${resolved.dashHeight}px`
              : `${isActive ? resolved.dashActiveWidth : resolved.dashWidth}px`,
            height: isVert
              ? `${isActive ? resolved.dashActiveWidth : resolved.dashWidth}px`
              : `${resolved.dashHeight}px`,
            backgroundColor: isActive ? resolved.activeColor : resolved.inactiveColor,
          };
        } else if (resolved.model === 'ring') {
          const d = resolved.dotSize + 2;
          itemStyle = {
            width: `${d}px`,
            height: `${d}px`,
            backgroundColor: isActive ? resolved.activeColor : 'transparent',
            border: isActive
              ? `2px solid ${resolved.activeColor}`
              : `1.5px solid ${resolved.inactiveColor}`,
          };
        } else {
          // 'pill'
          itemStyle = {
            width: isVert
              ? `${resolved.dotSize}px`
              : `${isActive ? resolved.pillActiveWidth : resolved.dotSize}px`,
            height: isVert
              ? `${isActive ? resolved.pillActiveWidth : resolved.dotSize}px`
              : `${resolved.dotSize}px`,
            backgroundColor: isActive ? resolved.activeColor : resolved.inactiveColor,
          };
        }

        const Tag = onSelect ? 'button' : 'span';
        return (
          <Tag
            key={idx}
            {...(onSelect
              ? {
                  type: 'button' as const,
                  role: 'tab',
                  'aria-selected': isActive,
                  'aria-label': `${itemLabelPrefix} ${idx + 1}`,
                  onClick: (e: React.MouseEvent) => {
                    e.stopPropagation();
                    onSelect(idx);
                  },
                }
              : {})}
            style={itemStyle}
            className={`rounded-full transition-all duration-200 shrink-0 ${
              onSelect ? 'cursor-pointer hover:opacity-90' : ''
            }`}
          />
        );
      })}
    </div>
  );
}
