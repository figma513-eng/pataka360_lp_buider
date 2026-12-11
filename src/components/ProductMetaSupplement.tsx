import React from 'react';
import { Heart, Minus, Package, Plus, Star, Tag, Truck } from 'lucide-react';
import type {
  ResolvedProductElementData,
  ResolvedProductElementVisibility,
  ResolvedProductTypography,
} from '../utils/productElements';

interface ProductMetaSupplementProps {
  vis: ResolvedProductElementVisibility;
  data: ResolvedProductElementData;
  typo: ResolvedProductTypography;
  accentColor?: string;
  darkSurface?: boolean;
  align?: 'left' | 'center' | 'right';
  compact?: boolean;
  /** Skip elements already rendered natively by the host block */
  skip?: Partial<Record<keyof ResolvedProductElementVisibility, boolean>>;
  /** Interactive state hooks */
  selectedVariant?: string;
  onSelectVariant?: (v: string) => void;
  quantity?: number;
  onChangeQuantity?: (next: number) => void;
  isWishlisted?: boolean;
  onToggleWishlist?: () => void;
}

export function ProductPromoBadgeOverlay({
  vis,
  data,
  typo,
  accentColor = '#EF4444',
  position = 'top-left',
}: {
  vis: ResolvedProductElementVisibility;
  data: ResolvedProductElementData;
  typo: ResolvedProductTypography;
  accentColor?: string;
  position?: 'top-left' | 'top-right';
}) {
  if (!vis.promoBadge || !data.promoBadge) return null;
  return (
    <span
      style={{
        backgroundColor: accentColor,
        color: '#FFFFFF',
        ...typo.promoBadge,
      }}
      className={`pointer-events-none absolute z-20 ${
        position === 'top-right' ? 'top-2 right-2' : 'top-2 left-2'
      } inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold tracking-wide shadow-sm`}
    >
      <Tag className="w-2.5 h-2.5 shrink-0" />
      <span className="truncate max-w-[120px]">{data.promoBadge}</span>
    </span>
  );
}

export function ProductWishlistIconOverlay({
  vis,
  isWishlisted = false,
  onToggleWishlist,
  position = 'top-right',
  compact = false,
}: {
  vis: ResolvedProductElementVisibility;
  isWishlisted?: boolean;
  onToggleWishlist?: () => void;
  position?: 'top-right' | 'top-left';
  compact?: boolean;
}) {
  if (!vis.wishlist) return null;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onToggleWishlist?.();
      }}
      aria-label="Simpan ke wishlist"
      className={`absolute z-20 ${
        position === 'top-left' ? 'top-2 left-2' : 'top-2 right-2'
      } ${
        compact ? 'w-7 h-7' : 'w-8 h-8'
      } rounded-full bg-white/95 backdrop-blur-xs shadow-sm border border-black/10 flex items-center justify-center text-slate-500 hover:text-rose-500 active:scale-95 transition-all cursor-pointer`}
    >
      <Heart
        className={`${compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} transition-colors ${
          isWishlisted ? 'fill-rose-500 text-rose-500' : ''
        }`}
        strokeWidth={2}
      />
    </button>
  );
}

export function ProductQuantityRow({
  vis,
  quantity = 1,
  onChangeQuantity,
  accentColor = '#059669',
  darkSurface = false,
  align = 'center',
  compact = false,
}: {
  vis: ResolvedProductElementVisibility;
  quantity?: number;
  onChangeQuantity?: (next: number) => void;
  accentColor?: string;
  darkSurface?: boolean;
  align?: 'left' | 'center' | 'right';
  compact?: boolean;
}) {
  if (!vis.quantity) return null;
  const justifyCls =
    align === 'left' ? 'justify-start' : align === 'right' ? 'justify-end' : 'justify-center';
  const safeQty = Math.max(1, Math.round(quantity || 1));
  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className={`flex items-center ${justifyCls} gap-2 ${compact ? 'mt-1' : 'mt-1.5'}`}
    >
      <div
        className={`inline-flex items-center gap-1.5 rounded-full border px-1.5 py-0.5 ${
          darkSurface
            ? 'bg-white/15 border-white/25 text-white'
            : 'bg-white border-slate-200 text-slate-800 shadow-2xs'
        }`}
      >
        <button
          type="button"
          aria-label="Kurangi jumlah"
          onClick={(e) => {
            e.stopPropagation();
            onChangeQuantity?.(Math.max(1, safeQty - 1));
          }}
          className={`${
            compact ? 'w-5 h-5' : 'w-6 h-6'
          } rounded-full flex items-center justify-center cursor-pointer transition-opacity hover:opacity-80 ${
            darkSurface ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
          }`}
        >
          <Minus className="w-3 h-3" />
        </button>
        <span
          className={`min-w-[20px] text-center font-extrabold tabular-nums ${
            compact ? 'text-[11px]' : 'text-xs'
          }`}
        >
          {safeQty}
        </span>
        <button
          type="button"
          aria-label="Tambah jumlah"
          onClick={(e) => {
            e.stopPropagation();
            onChangeQuantity?.(Math.min(99, safeQty + 1));
          }}
          style={{ backgroundColor: accentColor, color: '#FFFFFF' }}
          className={`${
            compact ? 'w-5 h-5' : 'w-6 h-6'
          } rounded-full flex items-center justify-center cursor-pointer transition-opacity hover:opacity-90`}
        >
          <Plus className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
}

/**
 * Renders any enabled product elements from the 14-element standard that aren't already
 * rendered natively by the host block (comparePrice, description, category, promoBadge,
 * variants, stock, shipping, rating, quantity, wishlist).
 */
export function ProductMetaSupplement({
  vis,
  data,
  typo,
  accentColor = '#059669',
  darkSurface = false,
  align,
  compact = false,
  skip = {},
  selectedVariant,
  onSelectVariant,
  quantity = 1,
  onChangeQuantity,
  isWishlisted = false,
  onToggleWishlist,
}: ProductMetaSupplementProps) {
  const effectiveAlign: 'left' | 'center' | 'right' = align ?? typo.align ?? 'left';
  const toAlign = (
    slotAlign: React.CSSProperties['textAlign'] | undefined
  ): 'left' | 'center' | 'right' => {
    if (slotAlign === 'left' || slotAlign === 'center' || slotAlign === 'right') {
      return slotAlign;
    }
    return effectiveAlign;
  };
  const justifyFor = (a: 'left' | 'center' | 'right') =>
    a === 'center'
      ? 'justify-center text-center'
      : a === 'right'
      ? 'justify-end text-right'
      : 'justify-start text-left';

  const catAlign = toAlign(typo.category.textAlign);
  const promoAlign = toAlign(typo.promoBadge.textAlign);
  const compareAlign = toAlign(typo.comparePrice.textAlign);
  const metaAlign = toAlign(typo.meta.textAlign);

  const showCategory = !skip.category && vis.category && Boolean(data.category);
  const showPromoInline = !skip.promoBadge && vis.promoBadge && Boolean(data.promoBadge);
  const showComparePrice = !skip.comparePrice && vis.comparePrice && Boolean(data.comparePrice);
  const showDescription = !skip.description && vis.description && Boolean(data.description);
  const showExtraText = !skip.extraText && vis.extraText && Boolean(data.extraText);
  const showVariants = !skip.variants && vis.variants && data.variants.length > 0;
  const showStock = !skip.stock && vis.stock && Boolean(data.stockText);
  const showShipping = !skip.shipping && vis.shipping && Boolean(data.shippingText);
  const showRating = !skip.rating && vis.rating && Boolean(data.ratingText || data.reviewCountText);
  const showWishlist = !skip.wishlist && vis.wishlist;
  const showQuantity = !skip.quantity && vis.quantity;

  const hasAnything =
    showCategory ||
    showPromoInline ||
    showComparePrice ||
    showDescription ||
    showExtraText ||
    showVariants ||
    showStock ||
    showShipping ||
    showRating ||
    showWishlist ||
    showQuantity;

  if (!hasAnything) return null;

  const activeVar = selectedVariant || data.variants[0] || '';
  const chipBg = darkSurface
    ? 'bg-white/15 border-white/25 text-white'
    : 'bg-slate-100 border-slate-200/80 text-slate-700';

  return (
    <div
      style={typo.container}
      className={`flex flex-col ${compact ? 'gap-1' : 'gap-1.5'} w-full`}
    >
      {showCategory && showPromoInline && catAlign === promoAlign && (
        <div className={`flex flex-wrap items-center gap-1.5 ${justifyFor(catAlign)}`}>
          <span
            style={typo.category}
            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide ${
              darkSurface ? 'bg-white/15 text-white/90' : 'bg-slate-100 text-slate-600'
            }`}
          >
            {data.category}
          </span>
          <span
            style={{
              backgroundColor: '#EF4444',
              color: '#FFFFFF',
              ...typo.promoBadge,
            }}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold"
          >
            <Tag className="w-2.5 h-2.5 shrink-0" />
            <span>{data.promoBadge}</span>
          </span>
        </div>
      )}

      {showCategory && (!showPromoInline || catAlign !== promoAlign) && (
        <div className={`flex flex-wrap items-center gap-1.5 ${justifyFor(catAlign)}`}>
          <span
            style={typo.category}
            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide ${
              darkSurface ? 'bg-white/15 text-white/90' : 'bg-slate-100 text-slate-600'
            }`}
          >
            {data.category}
          </span>
        </div>
      )}

      {showPromoInline && (!showCategory || catAlign !== promoAlign) && (
        <div className={`flex flex-wrap items-center gap-1.5 ${justifyFor(promoAlign)}`}>
          <span
            style={{
              backgroundColor: '#EF4444',
              color: '#FFFFFF',
              ...typo.promoBadge,
            }}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold"
          >
            <Tag className="w-2.5 h-2.5 shrink-0" />
            <span>{data.promoBadge}</span>
          </span>
        </div>
      )}

      {showComparePrice && (
        <div className={`flex items-center ${justifyFor(compareAlign)}`}>
          <span
            style={typo.comparePrice}
            className={`${compact ? 'text-[11px]' : 'text-xs'} font-medium line-through ${
              darkSurface ? 'text-white/65' : 'text-slate-400'
            }`}
          >
            {data.comparePrice}
          </span>
        </div>
      )}

      {showDescription && (
        <p
          style={{ textAlign: effectiveAlign, ...typo.description }}
          className={`m-0 w-full ${compact ? 'text-[11px]' : 'text-xs'} leading-relaxed line-clamp-3 ${
            darkSurface ? 'text-white/85' : 'text-slate-600'
          }`}
        >
          {data.description}
        </p>
      )}

      {showExtraText && (
        <p
          style={{ textAlign: effectiveAlign, ...typo.extraText }}
          className={`m-0 w-full ${compact ? 'text-[11px]' : 'text-xs'} leading-relaxed whitespace-pre-line ${
            darkSurface ? 'text-white/90' : 'text-slate-700'
          }`}
        >
          {data.extraText}
        </p>
      )}

      {(showStock || showShipping || showRating || showWishlist) && (
        <div className={`flex flex-wrap items-center gap-1.5 ${justifyFor(metaAlign)}`}>
          {showRating && (
            <span
              style={typo.meta}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold ${
                darkSurface
                  ? 'bg-amber-400/20 border-amber-300/35 text-amber-200'
                  : 'bg-amber-50 border-amber-200/80 text-amber-800'
              }`}
            >
              <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400 shrink-0" />
              <span>
                {[data.ratingText, data.reviewCountText ? `(${data.reviewCountText})` : '']
                  .filter(Boolean)
                  .join(' ')}
              </span>
            </span>
          )}
          {showStock && (
            <span
              style={typo.meta}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-semibold ${
                darkSurface
                  ? 'bg-emerald-400/20 border-emerald-300/35 text-emerald-100'
                  : 'bg-emerald-50 border-emerald-200/80 text-emerald-700'
              }`}
            >
              <Package className="w-2.5 h-2.5 shrink-0" />
              <span>{data.stockText}</span>
            </span>
          )}
          {showShipping && (
            <span
              style={typo.meta}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-semibold ${
                darkSurface
                  ? 'bg-sky-400/20 border-sky-300/35 text-sky-100'
                  : 'bg-sky-50 border-sky-200/80 text-sky-700'
              }`}
            >
              <Truck className="w-2.5 h-2.5 shrink-0" />
              <span>{data.shippingText}</span>
            </span>
          )}
          {showWishlist && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleWishlist?.();
              }}
              aria-label="Simpan favorit"
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-semibold cursor-pointer transition-colors ${chipBg}`}
            >
              <Heart
                className={`w-3 h-3 ${isWishlisted ? 'fill-rose-500 text-rose-500' : ''}`}
                strokeWidth={2}
              />
              <span>{isWishlisted ? 'Disimpan' : 'Favorit'}</span>
            </button>
          )}
        </div>
      )}

      {showVariants && (
        <div
          onClick={(e) => e.stopPropagation()}
          className={`flex flex-wrap items-center gap-1 ${justifyFor(metaAlign)}`}
        >
          {data.variants.map((v) => {
            const on = v === activeVar;
            return (
              <button
                key={v}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectVariant?.(v);
                }}
                style={{
                  ...typo.meta,
                  backgroundColor: on ? accentColor : undefined,
                  borderColor: on ? accentColor : undefined,
                  color: on ? '#FFFFFF' : undefined,
                }}
                className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold cursor-pointer transition-colors ${
                  on ? '' : chipBg
                }`}
              >
                {v}
              </button>
            );
          })}
        </div>
      )}

      {showQuantity && (
        <ProductQuantityRow
          vis={vis}
          quantity={quantity}
          onChangeQuantity={onChangeQuantity}
          accentColor={accentColor}
          darkSurface={darkSurface}
          align={effectiveAlign}
          compact={compact}
        />
      )}
    </div>
  );
}
