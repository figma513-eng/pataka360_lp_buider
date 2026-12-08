import React from 'react';
import { Minus, Plus } from 'lucide-react';
import type { CardButtonPosition } from '../types/builder';
import type { ResolvedUnifiedCardButtons } from '../utils/cardActionResolver';
import { OrderButtonIcon } from './OrderButtonIcon';

export function isOverlayCardButtonPosition(pos?: CardButtonPosition): boolean {
  return Boolean(pos && (pos.startsWith('top-') || pos.startsWith('middle-')));
}

export function getCardButtonOverlayPositionClass(pos?: CardButtonPosition): string {
  switch (pos) {
    case 'top-left':
      return 'absolute top-3 left-3 z-30';
    case 'top-center':
      return 'absolute top-3 left-1/2 -translate-x-1/2 z-30';
    case 'top-right':
      return 'absolute top-3 right-3 z-30';
    case 'middle-left':
      return 'absolute top-1/2 -translate-y-1/2 left-3 z-30';
    case 'middle-center':
      return 'absolute top-1/2 -translate-y-1/2 left-1/2 -translate-x-1/2 z-30';
    case 'middle-right':
      return 'absolute top-1/2 -translate-y-1/2 right-3 z-30';
    case 'bottom-left':
      return 'absolute bottom-3 left-3 z-30';
    case 'bottom-center':
      return 'absolute bottom-3 left-1/2 -translate-x-1/2 z-30';
    case 'bottom-right':
      return 'absolute bottom-3 right-3 z-30';
    default:
      return '';
  }
}

interface UnifiedCardActionBarProps {
  buttons: ResolvedUnifiedCardButtons;
  activeQty?: number;
  qty?: number;
  isOutOfStock?: boolean;
  outOfStockLabel?: string;
  /** Optional dark-surface tuning (e.g. FloatingProductStudio dark backdrop) */
  darkSurface?: boolean;
  /** Compact padding variant for dense grids (catalog / fnb_catalog) */
  dense?: boolean;
  /** True when rendered inline beside a price/title on horizontal list cards */
  inline?: boolean;
  /** True when rendered inside the non-interactive builder canvas */
  isEditor?: boolean;
  className?: string;
  onPrimaryClick?: () => void;
  onIncQty?: () => void;
  onDecQty?: () => void;
  onIncrement?: () => void;
  onDecrement?: () => void;
  onSecondaryClick?: () => void;
}

/**
 * Shared uniform action bar for all 10 card blocks supporting:
 * - All 4 layouts: 'full' | 'side_by_side' | 'compact' | 'card_click'
 * - Live quantity stepper (- 1 +) when destination === 'loop_pesanan' and activeQty > 0
 * - Out-of-stock disablement synced with Catatan & Stok
 * - Default uniform color/icon/size from Pusat Atur Pesanan + optional per-card manual override
 */
export function UnifiedCardActionBar({
  buttons,
  activeQty,
  qty,
  isOutOfStock = false,
  outOfStockLabel = 'Stok Habis',
  darkSurface = false,
  dense = false,
  inline = false,
  isEditor = false,
  className = '',
  onPrimaryClick,
  onIncQty,
  onDecQty,
  onIncrement,
  onDecrement,
  onSecondaryClick,
}: UnifiedCardActionBarProps) {
  const { layout, primary, secondary } = buttons;
  const resolvedQty = activeQty ?? qty ?? 0;
  const handleInc = onIncQty ?? onIncrement;
  const handleDec = onDecQty ?? onDecrement;

  if (buttons.isCardClickMode || (!primary.enabled && !secondary.enabled)) {
    return null;
  }

  const showStepper =
    !isEditor &&
    primary.enabled &&
    primary.destination === 'loop_pesanan' &&
    resolvedQty > 0 &&
    !isOutOfStock &&
    Boolean(handleInc && handleDec);

  const stopProp = (e: React.SyntheticEvent) => {
    if (!isEditor) e.stopPropagation();
  };

  const renderPrimaryControl = (extraClass = '') => {
    if (!primary.enabled) return null;

    if (showStepper) {
      return (
        <div
          onClick={stopProp}
          onPointerDown={stopProp}
          className={`inline-flex items-center justify-between gap-2 rounded-full border shadow-sm ${
            darkSurface
              ? 'bg-white/95 border-white/40 text-slate-900'
              : 'bg-white border-slate-200 text-slate-900'
          } ${dense ? 'px-2 py-1' : 'px-3 py-1.5'} ${extraClass}`}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleDec?.();
            }}
            aria-label="Kurangi jumlah"
            className={`${
              dense ? 'w-6 h-6' : 'w-7 h-7'
            } rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer transition-colors`}
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="text-xs font-extrabold min-w-[20px] text-center tabular-nums">
            {resolvedQty}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleInc?.();
            }}
            aria-label="Tambah jumlah"
            style={{ backgroundColor: primary.bgColor, color: primary.textColor }}
            className={`${
              dense ? 'w-6 h-6' : 'w-7 h-7'
            } rounded-full flex items-center justify-center cursor-pointer hover:opacity-90 transition-opacity`}
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      );
    }

    const isPrimaryIconOnly = Boolean(primary.iconOnly) && !isOutOfStock;
    const hasCustomPadX = primary.paddingX !== undefined;
    const hasCustomPadY = primary.paddingY !== undefined;
    const primaryPaddingStyle: React.CSSProperties = {
      ...(hasCustomPadX
        ? { paddingLeft: `${primary.paddingX}px`, paddingRight: `${primary.paddingX}px` }
        : {}),
      ...(hasCustomPadY
        ? { paddingTop: `${primary.paddingY}px`, paddingBottom: `${primary.paddingY}px` }
        : {}),
    };

    if (isPrimaryIconOnly) {
      const iconOnlyStyle: React.CSSProperties = {
        backgroundColor: primary.bgColor,
        color: primary.textColor,
        ...(hasCustomPadX || hasCustomPadY
          ? {
              minWidth: `${Math.max(28, 16 + (primary.paddingX ?? (dense ? 8 : 10)) * 2)}px`,
              height: `${Math.max(28, 16 + (primary.paddingY ?? (dense ? 8 : 10)) * 2)}px`,
              paddingLeft: hasCustomPadX ? `${Math.max(4, Math.round(primary.paddingX! * 0.5))}px` : undefined,
              paddingRight: hasCustomPadX ? `${Math.max(4, Math.round(primary.paddingX! * 0.5))}px` : undefined,
            }
          : {}),
      };
      return (
        <button
          type="button"
          onClick={(e) => {
            if (isEditor) return;
            e.stopPropagation();
            onPrimaryClick?.();
          }}
          onPointerDown={stopProp}
          title={primary.label}
          aria-label={primary.label}
          style={iconOnlyStyle}
          className={`inline-flex items-center justify-center rounded-full font-bold shadow-sm transition-all active:scale-95 cursor-pointer hover:opacity-95 shrink-0 ${
            hasCustomPadX || hasCustomPadY ? '' : dense ? 'w-8 h-8' : 'w-9 h-9'
          }`}
        >
          <OrderButtonIcon
            icon={primary.icon === 'none' ? 'shopping-bag' : primary.icon}
            color={primary.iconColor}
            size={dense ? 15 : 16}
          />
        </button>
      );
    }

    if (layout === 'compact' || inline) {
      return (
        <button
          type="button"
          disabled={isOutOfStock}
          onClick={(e) => {
            if (isEditor) return;
            e.stopPropagation();
            if (!isOutOfStock) onPrimaryClick?.();
          }}
          onPointerDown={stopProp}
          title={isOutOfStock ? outOfStockLabel : primary.label}
          style={{
            backgroundColor: isOutOfStock ? '#94A3B8' : primary.bgColor,
            color: primary.textColor,
            ...primaryPaddingStyle,
          }}
          className={`inline-flex items-center justify-center gap-1.5 rounded-full font-bold shadow-sm transition-transform active:scale-95 whitespace-nowrap ${
            isOutOfStock ? 'opacity-65 cursor-not-allowed' : 'cursor-pointer hover:opacity-95'
          } ${dense ? 'px-3 py-1.5 text-[11px]' : 'px-3.5 py-1.5 text-xs'} ${extraClass}`}
        >
          {primary.icon !== 'none' && (
            <OrderButtonIcon
              icon={primary.icon}
              color={primary.iconColor}
              size={dense ? 12 : 13}
            />
          )}
          <span className="truncate max-w-[140px]">
            {isOutOfStock ? outOfStockLabel : primary.label}
          </span>
        </button>
      );
    }

    return (
      <button
        type="button"
        disabled={isOutOfStock}
        onClick={(e) => {
          if (isEditor) return;
          e.stopPropagation();
          if (!isOutOfStock) onPrimaryClick?.();
        }}
        onPointerDown={stopProp}
        style={{
          backgroundColor: isOutOfStock ? '#94A3B8' : primary.bgColor,
          color: primary.textColor,
          ...primaryPaddingStyle,
        }}
        className={`inline-flex items-center justify-center gap-1.5 rounded-full font-bold shadow-sm transition-all active:scale-[0.98] ${
          isOutOfStock ? 'opacity-65 cursor-not-allowed' : 'cursor-pointer hover:opacity-95'
        } ${dense ? 'px-3 py-1.5 text-[11px]' : 'px-4 py-2 text-xs'} ${extraClass}`}
      >
        {primary.icon !== 'none' && (
          <OrderButtonIcon
            icon={primary.icon}
            color={primary.iconColor}
            size={dense ? 13 : 14}
          />
        )}
        <span className="truncate">{isOutOfStock ? outOfStockLabel : primary.label}</span>
      </button>
    );
  };

  const renderSecondaryControl = (extraClass = '') => {
    if (!secondary.enabled) return null;
    const secHasPadX = secondary.paddingX !== undefined;
    const secHasPadY = secondary.paddingY !== undefined;
    const secondaryPaddingStyle: React.CSSProperties = {
      ...(secHasPadX
        ? { paddingLeft: `${secondary.paddingX}px`, paddingRight: `${secondary.paddingX}px` }
        : {}),
      ...(secHasPadY
        ? { paddingTop: `${secondary.paddingY}px`, paddingBottom: `${secondary.paddingY}px` }
        : {}),
    };
    if (secondary.iconOnly) {
      return (
        <button
          type="button"
          onClick={(e) => {
            if (isEditor) return;
            e.stopPropagation();
            onSecondaryClick?.();
          }}
          onPointerDown={stopProp}
          title={secondary.label}
          aria-label={secondary.label}
          style={{
            backgroundColor: secondary.bgColor,
            color: secondary.textColor,
            ...(secHasPadX || secHasPadY
              ? {
                  minWidth: `${Math.max(28, 16 + (secondary.paddingX ?? (dense ? 8 : 10)) * 2)}px`,
                  height: `${Math.max(28, 16 + (secondary.paddingY ?? (dense ? 8 : 10)) * 2)}px`,
                }
              : {}),
          }}
          className={`inline-flex items-center justify-center rounded-full font-semibold shadow-xs transition-all active:scale-95 cursor-pointer hover:opacity-95 shrink-0 ${
            secHasPadX || secHasPadY ? '' : dense ? 'w-8 h-8' : 'w-9 h-9'
          }`}
        >
          <OrderButtonIcon
            icon={secondary.icon === 'none' ? 'message-circle' : secondary.icon}
            color={secondary.iconColor}
            size={dense ? 14 : 15}
          />
        </button>
      );
    }
    return (
      <button
        type="button"
        onClick={(e) => {
          if (isEditor) return;
          e.stopPropagation();
          onSecondaryClick?.();
        }}
        onPointerDown={stopProp}
        style={{
          backgroundColor: secondary.bgColor,
          color: secondary.textColor,
          ...secondaryPaddingStyle,
        }}
        className={`inline-flex items-center justify-center gap-1.5 rounded-full font-semibold shadow-xs transition-all active:scale-[0.98] cursor-pointer hover:opacity-95 ${
          layout === 'compact' || inline
            ? dense
              ? 'px-2.5 py-1 text-[11px]'
              : 'px-3 py-1.5 text-xs'
            : dense
              ? 'px-3 py-1.5 text-[11px]'
              : 'px-4 py-2 text-xs'
        } ${extraClass}`}
      >
        {secondary.icon !== 'none' && (
          <OrderButtonIcon
            icon={secondary.icon}
            color={secondary.iconColor}
            size={dense ? 12 : 13}
          />
        )}
        <span className="truncate">{secondary.label}</span>
      </button>
    );
  };

  const pos = buttons.buttonPosition;
  const hAlign: 'left' | 'center' | 'right' = pos?.endsWith('-left')
    ? 'left'
    : pos?.endsWith('-right')
    ? 'right'
    : 'center';
  const justifyCls =
    hAlign === 'left'
      ? 'justify-start'
      : hAlign === 'right'
      ? 'justify-end'
      : 'justify-center';
  const itemsCls =
    hAlign === 'left'
      ? 'items-start'
      : hAlign === 'right'
      ? 'items-end'
      : 'items-center';

  if (inline) {
    return (
      <div
        onClick={stopProp}
        onPointerDown={stopProp}
        className={`inline-flex items-center gap-1.5 shrink-0 ${className}`}
      >
        {renderPrimaryControl()}
        {renderSecondaryControl()}
      </div>
    );
  }

  const useUniformCustomWidth = primary.paddingX !== undefined;

  if (layout === 'side_by_side') {
    const bothIconOnly = Boolean(primary.iconOnly && (!secondary.enabled || secondary.iconOnly));
    if (bothIconOnly || useUniformCustomWidth) {
      return (
        <div
          onClick={stopProp}
          onPointerDown={stopProp}
          className={`w-full flex flex-wrap items-center ${justifyCls} gap-2 ${dense ? 'pt-1' : 'pt-1.5'} ${className}`}
        >
          {renderPrimaryControl()}
          {renderSecondaryControl()}
        </div>
      );
    }
    return (
      <div
        onClick={stopProp}
        onPointerDown={stopProp}
        className={`w-full grid gap-1.5 items-center ${
          hAlign === 'left'
            ? 'justify-items-start'
            : hAlign === 'right'
            ? 'justify-items-end'
            : 'justify-items-center'
        } ${
          primary.enabled && secondary.enabled ? 'grid-cols-2' : 'grid-cols-1'
        } ${dense ? 'pt-1' : 'pt-1.5'} ${className}`}
      >
        {renderPrimaryControl('w-full')}
        {renderSecondaryControl('w-full')}
      </div>
    );
  }

  if (layout === 'compact') {
    return (
      <div
        onClick={stopProp}
        onPointerDown={stopProp}
        className={`flex flex-wrap items-center ${justifyCls} gap-1.5 ${
          dense ? 'pt-1' : 'pt-1.5'
        } ${className || 'w-full'}`}
      >
        {renderPrimaryControl()}
        {renderSecondaryControl()}
      </div>
    );
  }

  // Default: 'full' (1 Penuh — full-width primary button, or aligned auto-width button when iconOnly or custom uniform paddingX is set)
  const isSingleIconOnly = Boolean(primary.iconOnly && (!secondary.enabled || secondary.iconOnly));
  if (isSingleIconOnly) {
    return (
      <div
        onClick={stopProp}
        onPointerDown={stopProp}
        className={`w-full flex items-center ${justifyCls} gap-2 ${dense ? 'pt-1' : 'pt-1.5'} ${className}`}
      >
        {renderPrimaryControl()}
        {renderSecondaryControl()}
      </div>
    );
  }
  const widthCls = useUniformCustomWidth ? 'w-auto max-w-full' : 'w-full';
  return (
    <div
      onClick={stopProp}
      onPointerDown={stopProp}
      className={`w-full flex flex-col ${itemsCls} gap-1.5 ${dense ? 'pt-1' : 'pt-1.5'} ${className}`}
    >
      {renderPrimaryControl(widthCls)}
      {renderSecondaryControl(secondary.paddingX !== undefined ? 'w-auto max-w-full' : widthCls)}
    </div>
  );
}
