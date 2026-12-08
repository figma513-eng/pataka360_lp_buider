import React from 'react';
import { Minus, Plus } from 'lucide-react';
import type { CardButtonPosition, MultiButtonLayoutMode } from '../types/builder';
import type {
  ResolvedExtraCardActionSpec,
  ResolvedToolCartButtonStyle,
  ResolvedUnifiedCardButtons,
} from '../utils/cardActionResolver';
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
  /** Click handler for Tombol 2, 3, 4 (cart, direct WA, WA chat, detail, URL, call) */
  onExtraButtonClick?: (btn: ResolvedExtraCardActionSpec) => void;
  /** Optional live cart qty lookup for an extra button connected to a Cart Tipe Order */
  getExtraButtonQty?: (btn: ResolvedExtraCardActionSpec) => number;
  onExtraButtonIncQty?: (btn: ResolvedExtraCardActionSpec) => void;
  onExtraButtonDecQty?: (btn: ResolvedExtraCardActionSpec) => void;
}

/**
 * Shared uniform action bar for all card blocks supporting:
 * - 1, 2, 3, or 4 buttons with distinct functions (Order/Cart, Direct WA, WhatsApp, Detail, URL, Call)
 * - Live quantity stepper (- 1 +) on ANY cart-connected button (Tombol 1..4)
 * - Out-of-stock disablement synced with Catatan & Stok
 * - Default uniform color/icon/size from Pusat Atur Pesanan + per-item / per-group / per-card overrides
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
  onExtraButtonClick,
  getExtraButtonQty,
  onExtraButtonIncQty,
  onExtraButtonDecQty,
}: UnifiedCardActionBarProps) {
  const { layout, primary, secondary } = buttons;
  const enabledExtras = (buttons.extraButtons ?? []).filter((b) => b.enabled);
  const hasExtras = enabledExtras.length > 0;
  const resolvedQty = activeQty ?? qty ?? 0;
  const handleInc = onIncQty ?? onIncrement;
  const handleDec = onDecQty ?? onDecrement;

  if (buttons.isCardClickMode || (!primary.enabled && !secondary.enabled && !hasExtras)) {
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

  const renderStepperPill = (
    count: number,
    bgColor: string,
    textColor: string,
    onDec: () => void,
    onInc: () => void,
    extraClass = ''
  ) => (
    <div
      onClick={stopProp}
      onPointerDown={stopProp}
      className={`inline-flex items-center justify-between gap-1.5 rounded-full border shadow-sm ${
        darkSurface
          ? 'bg-white/95 border-white/40 text-slate-900'
          : 'bg-white border-slate-200 text-slate-900'
      } ${dense ? 'px-1.5 py-0.5' : 'px-2.5 py-1'} ${extraClass}`}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onDec();
        }}
        aria-label="Kurangi jumlah"
        className={`${
          dense ? 'w-5 h-5' : 'w-6 h-6'
        } rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer transition-colors`}
      >
        <Minus className="w-3 h-3" />
      </button>
      <span className="text-xs font-extrabold min-w-[18px] text-center tabular-nums">
        {count}
      </span>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onInc();
        }}
        aria-label="Tambah jumlah"
        style={{ backgroundColor: bgColor, color: textColor }}
        className={`${
          dense ? 'w-5 h-5' : 'w-6 h-6'
        } rounded-full flex items-center justify-center cursor-pointer hover:opacity-90 transition-opacity`}
      >
        <Plus className="w-3 h-3" />
      </button>
    </div>
  );

  const renderPrimaryControl = (extraClass = '') => {
    if (!primary.enabled) return null;

    if (showStepper) {
      return renderStepperPill(
        resolvedQty,
        primary.bgColor,
        primary.textColor,
        () => handleDec?.(),
        () => handleInc?.(),
        extraClass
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

  const renderExtraControl = (btn: ResolvedExtraCardActionSpec, extraClass = '') => {
    const isCartExtra = btn.kind === 'order_type' && btn.destination === 'loop_pesanan';
    const extraQty = isCartExtra && getExtraButtonQty ? getExtraButtonQty(btn) : 0;
    const extraDisabled = isCartExtra && isOutOfStock;

    if (
      !isEditor &&
      isCartExtra &&
      extraQty > 0 &&
      !extraDisabled &&
      onExtraButtonIncQty &&
      onExtraButtonDecQty &&
      !btn.iconOnly
    ) {
      return (
        <React.Fragment key={btn.id}>
          {renderStepperPill(
            extraQty,
            btn.bgColor,
            btn.textColor,
            () => onExtraButtonDecQty(btn),
            () => onExtraButtonIncQty(btn),
            extraClass
          )}
        </React.Fragment>
      );
    }

    const hasPadX = btn.paddingX !== undefined;
    const hasPadY = btn.paddingY !== undefined;
    const padStyle: React.CSSProperties = {
      ...(hasPadX ? { paddingLeft: `${btn.paddingX}px`, paddingRight: `${btn.paddingX}px` } : {}),
      ...(hasPadY ? { paddingTop: `${btn.paddingY}px`, paddingBottom: `${btn.paddingY}px` } : {}),
    };

    const handleExtraPress = (e: React.MouseEvent) => {
      if (isEditor) return;
      e.stopPropagation();
      if (extraDisabled) return;
      if (onExtraButtonClick) {
        onExtraButtonClick(btn);
      } else if (btn.slotIndex === 1 && onSecondaryClick) {
        onSecondaryClick();
      }
    };

    if (btn.iconOnly) {
      return (
        <button
          key={btn.id}
          type="button"
          disabled={extraDisabled}
          onClick={handleExtraPress}
          onPointerDown={stopProp}
          title={btn.label}
          aria-label={btn.label}
          style={{
            backgroundColor: extraDisabled ? '#94A3B8' : btn.bgColor,
            color: btn.textColor,
            ...(hasPadX || hasPadY
              ? {
                  minWidth: `${Math.max(28, 16 + (btn.paddingX ?? (dense ? 8 : 10)) * 2)}px`,
                  height: `${Math.max(28, 16 + (btn.paddingY ?? (dense ? 8 : 10)) * 2)}px`,
                }
              : {}),
          }}
          className={`relative inline-flex items-center justify-center rounded-full font-semibold shadow-sm transition-all active:scale-95 shrink-0 ${
            extraDisabled ? 'opacity-65 cursor-not-allowed' : 'cursor-pointer hover:opacity-95'
          } ${hasPadX || hasPadY ? '' : dense ? 'w-8 h-8' : 'w-9 h-9'}`}
        >
          <OrderButtonIcon
            icon={btn.icon === 'none' ? 'message-circle' : btn.icon}
            color={btn.iconColor}
            size={dense ? 14 : 15}
          />
          {!isEditor && extraQty > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-slate-900 text-white text-[9px] font-extrabold inline-flex items-center justify-center border border-white tabular-nums">
              {extraQty}
            </span>
          )}
        </button>
      );
    }

    return (
      <button
        key={btn.id}
        type="button"
        disabled={extraDisabled}
        onClick={handleExtraPress}
        onPointerDown={stopProp}
        title={btn.label}
        style={{
          backgroundColor: extraDisabled ? '#94A3B8' : btn.bgColor,
          color: btn.textColor,
          ...padStyle,
        }}
        className={`relative inline-flex items-center justify-center gap-1.5 rounded-full font-bold shadow-sm transition-all active:scale-[0.98] ${
          extraDisabled ? 'opacity-65 cursor-not-allowed' : 'cursor-pointer hover:opacity-95'
        } ${
          layout === 'compact' || inline
            ? dense
              ? 'px-2.5 py-1.5 text-[11px] whitespace-nowrap'
              : 'px-3 py-1.5 text-xs whitespace-nowrap'
            : dense
              ? 'px-2.5 py-1.5 text-[11px]'
              : 'px-3.5 py-2 text-xs'
        } ${extraClass}`}
      >
        {btn.icon !== 'none' && (
          <OrderButtonIcon icon={btn.icon} color={btn.iconColor} size={dense ? 12 : 13} />
        )}
        <span className="truncate">{extraDisabled ? outOfStockLabel : btn.label}</span>
        {!isEditor && extraQty > 0 && (
          <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-white/25 text-[10px] font-extrabold tabular-nums">
            {extraQty}
          </span>
        )}
      </button>
    );
  };

  const renderSecondaryControl = (extraClass = '') => {
    if (!secondary.enabled || hasExtras) return null;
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
        className={`inline-flex flex-wrap items-center justify-end gap-1.5 shrink-0 ${className}`}
      >
        {renderPrimaryControl()}
        {hasExtras
          ? enabledExtras.map((btn) => renderExtraControl(btn))
          : renderSecondaryControl()}
      </div>
    );
  }

  // Multi-button layout (2, 3, or 4 buttons)
  if (hasExtras) {
    const totalCount = (primary.enabled ? 1 : 0) + enabledExtras.length;
    const allIconOnly =
      (!primary.enabled || Boolean(primary.iconOnly)) &&
      enabledExtras.every((b) => Boolean(b.iconOnly));
    const mode: MultiButtonLayoutMode =
      buttons.buttonsLayout || (allIconOnly ? 'row' : layout === 'compact' ? 'row' : 'grid');

    if (mode === 'row' || allIconOnly) {
      return (
        <div
          onClick={stopProp}
          onPointerDown={stopProp}
          className={`w-full flex flex-wrap items-center ${justifyCls} gap-1.5 ${
            dense ? 'pt-1' : 'pt-1.5'
          } ${className}`}
        >
          {renderPrimaryControl()}
          {enabledExtras.map((btn) => renderExtraControl(btn))}
        </div>
      );
    }

    if (mode === 'stack') {
      return (
        <div
          onClick={stopProp}
          onPointerDown={stopProp}
          className={`w-full flex flex-col ${itemsCls} gap-1.5 ${
            dense ? 'pt-1' : 'pt-1.5'
          } ${className}`}
        >
          {renderPrimaryControl('w-full')}
          {enabledExtras.map((btn) => renderExtraControl(btn, 'w-full'))}
        </div>
      );
    }

    // Default 'grid' for 2-4 buttons: crisp 2-col grid (for 3 text buttons, primary spans full width or 3-col if iconOnly)
    const gridColsCls =
      totalCount <= 1
        ? 'grid-cols-1'
        : totalCount === 3 && dense
        ? 'grid-cols-2'
        : 'grid-cols-2';
    const primarySpanCls = totalCount === 3 && primary.enabled ? 'col-span-2 w-full' : 'w-full';

    return (
      <div
        onClick={stopProp}
        onPointerDown={stopProp}
        className={`w-full grid ${gridColsCls} gap-1.5 items-center ${
          dense ? 'pt-1' : 'pt-1.5'
        } ${className}`}
      >
        {renderPrimaryControl(primarySpanCls)}
        {enabledExtras.map((btn) => renderExtraControl(btn, 'w-full'))}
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

  // Default: 'full'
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

/**
 * Reusable 1-4 multi-button renderer for standalone Alat blocks (`cart_button`, `consult_button`, `button`, `universalCart`).
 * Bridges `ResolvedToolCartButtonStyle` directly into `UnifiedCardActionBar` so standalone tools inherit
 * the exact same 1-4 button layouts, cart steppers, WA/Detail/URL/Call actions, and visual styling.
 */
export function StandaloneToolActionBar({
  synced,
  activeQty = 0,
  isEditor = false,
  dense = false,
  inline = false,
  className = '',
  onPrimaryClick,
  onIncQty,
  onDecQty,
  onExtraButtonClick,
  getExtraButtonQty,
  onExtraButtonIncQty,
  onExtraButtonDecQty,
}: {
  synced: ResolvedToolCartButtonStyle;
  activeQty?: number;
  isEditor?: boolean;
  dense?: boolean;
  inline?: boolean;
  className?: string;
  onPrimaryClick?: () => void;
  onIncQty?: () => void;
  onDecQty?: () => void;
  onExtraButtonClick?: (btn: ResolvedExtraCardActionSpec) => void;
  getExtraButtonQty?: (btn: ResolvedExtraCardActionSpec) => number;
  onExtraButtonIncQty?: (btn: ResolvedExtraCardActionSpec) => void;
  onExtraButtonDecQty?: (btn: ResolvedExtraCardActionSpec) => void;
}) {
  if (!synced.hasAnyVisibleButton) return null;
  const adapted: ResolvedUnifiedCardButtons = {
    layout: 'full',
    buttonsLayout: synced.buttonsLayout,
    buttonPosition: synced.buttonPosition,
    isCardClickMode: false,
    hasVisibleButtons: synced.hasAnyVisibleButton,
    primary: {
      enabled: synced.enabled,
      label: synced.label,
      icon: synced.icon,
      iconOnly: synced.iconOnly,
      bgColor: synced.bgColor,
      textColor: synced.textColor,
      iconColor: synced.iconColor,
      paddingX: synced.paddingX,
      paddingY: synced.paddingY,
      orderButton: synced.linkedOrderBtn,
      destination: synced.destination,
      waPhone: '',
      waMessage: synced.linkedOrderBtn?.waMessageTemplate?.trim() || '',
    },
    secondary: {
      enabled: false,
      kind: 'whatsapp',
      label: '',
      icon: 'none',
      bgColor: '#17243D',
      textColor: '#FFFFFF',
      iconColor: '#FFFFFF',
      borderColor: 'rgba(15,23,42,0.12)',
      orderButton: null,
      destination: 'direct_wa',
      url: '',
      waPhone: '',
      waMessage: '',
    },
    extraButtons: synced.extraButtons,
  };
  return (
    <UnifiedCardActionBar
      buttons={adapted}
      activeQty={activeQty}
      isEditor={isEditor}
      dense={dense}
      inline={inline}
      className={className}
      onPrimaryClick={onPrimaryClick}
      onIncQty={onIncQty}
      onDecQty={onDecQty}
      onExtraButtonClick={onExtraButtonClick}
      getExtraButtonQty={getExtraButtonQty}
      onExtraButtonIncQty={onExtraButtonIncQty}
      onExtraButtonDecQty={onExtraButtonDecQty}
    />
  );
}
