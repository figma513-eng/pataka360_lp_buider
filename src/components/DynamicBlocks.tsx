import React, { useMemo, useState } from 'react';
import {
  Check,
  Clock,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  ShoppingCart,
  Star,
} from 'lucide-react';
import type {
  BuilderBlock,
  ButtonIconId,
  CategoryJumpItem,
  FloatingCartDisplayConfig,
  FloatingCartPopupStyle,
  FloatingCartPosition,
  FnbMenuItem,
  GlobalCartCheckoutConfig,
  ItemOrderButtonStyle,
  PageTheme,
} from '../types/builder';
import { ButtonGlyph } from './ButtonIcon';
import { OrderButtonIcon } from './OrderButtonIcon';
import { UnifiedCardActionBar } from './UnifiedCardActionBar';
import {
  resolveUnifiedCardButtons,
  type CardActionItemPayload,
  type ResolvedExtraCardActionSpec,
  type ResolvedUnifiedCardButtons,
} from '../utils/cardActionResolver';
import { resolveButtonContrastText } from '../utils/cartCheckoutCenter';
import { formatRupiah, parsePriceToNumber } from '../utils/cartHelpers';
import { resolveCssFontFamily } from '../utils/fontHelpers';
import { resolveBackgroundInlineProps } from '../utils/gradientHelpers';
import { shadowToCss } from '../utils/exporterBlocks';
import {
  resolveFnbItemImageGeometry,
  resolveOrderedFnbEntries,
} from '../utils/fnbHelpers';
import { isSubLayerHidden } from '../utils/layerStructure';
import { extractBlockSearchText } from '../utils/categoryMatching';
import { getCategoryLineIconMeta } from '../utils/categoryIcons';
import {
  resolveProductElementData,
  resolveProductElementsVisibility,
  resolveProductTypography,
} from '../utils/productElements';
import {
  ProductMetaSupplement,
  ProductPromoBadgeOverlay,
  ProductWishlistIconOverlay,
} from './ProductMetaSupplement';

export function HeroProfileCard({
  block,
  theme,
  resolvedTextColor,
  childrenSlot,
  cartCount = 0,
  onOpenCart,
  onOpenWa,
  onOpenConsult,
  onOpenProfile,
  isEditorPreview = false,
  topSafeInsetPx = 0,
}: {
  block: BuilderBlock;
  theme: PageTheme;
  resolvedTextColor: string;
  childrenSlot?: React.ReactNode;
  cartCount?: number;
  onOpenCart?: () => void;
  onOpenWa?: () => void;
  onOpenConsult?: () => void;
  onOpenProfile?: () => void;
  isEditorPreview?: boolean;
  topSafeInsetPx?: number;
}) {
  const c = block.content;
  const s = block.style;
  const variant = c.heroVariant ?? 'compact';
  const hideDefault = Boolean(c.heroHideDefaultContent);
  const rawChildrenPos = c.heroChildrenPosition ?? 'on_cover';
  const childrenPosition: 'on_cover' | 'inside_card' | 'below_card' =
    rawChildrenPos === 'overlap_cover' ? 'on_cover' : rawChildrenPos;
  const logoSize = Math.max(40, Math.min(140, c.heroLogoSize ?? (variant === 'banner' ? 78 : 72)));
  const titleSize = Math.max(14, Math.min(38, c.heroTitleSize ?? (variant === 'banner' ? 22 : 20)));
  const subtitleSize = Math.max(11, Math.min(22, c.heroSubtitleSize ?? 13));
  const infoSize = Math.max(10, Math.min(18, c.heroInfoSize ?? 12));
  const cardRadius = Math.max(0, Math.min(36, c.heroCardRadius ?? (variant === 'banner' ? 24 : s.borderRadius)));
  const heroAlign: 'left' | 'center' | 'right' =
    c.heroTextAlign === 'center' || c.heroTextAlign === 'right' ? c.heroTextAlign : 'left';
  const coverTitleAlign: 'left' | 'center' | 'right' =
    c.heroTextAlign === 'left' || c.heroTextAlign === 'center' || c.heroTextAlign === 'right'
      ? c.heroTextAlign
      : 'center';
  const statusColor = c.heroStatusColor || '#16A34A';
  const statusTextColor = c.heroStatusTextColor || statusColor;
  const statusBgColor =
    c.heroStatusBgColor === 'transparent'
      ? 'transparent'
      : c.heroStatusBgColor || `${statusColor}16`;
  const statusFontSize = Math.max(9, Math.min(22, c.heroStatusFontSize ?? 11));
  const statusShowDot = c.heroStatusShowDot !== false;
  const statusDotSize = Math.max(6, Math.min(12, Math.round(statusFontSize * 0.65)));
  const statusFontWeight = c.heroStatusFontStyle === 'normal' ? 400 : 700;
  const statusFontStyleCss: React.CSSProperties['fontStyle'] =
    c.heroStatusFontStyle === 'italic-bold' ? 'italic' : 'normal';
  const statusRadius = typeof c.heroStatusRadius === 'number' ? c.heroStatusRadius : 9999;
  const logoBg = c.heroLogoBg || '#FFEDD5';
  const logoColor = c.heroLogoColor || '#C2410C';
  const monogram =
    (c.heroLogoMonogram || c.heroTitle || 'WB').trim().slice(0, 2).toUpperCase() || 'WB';
  const blockFont = resolveCssFontFamily(s.fontFamily) || resolveCssFontFamily(theme.fontFamily);
  const coverTitleFont = resolveCssFontFamily(c.heroCoverFontFamily) || blockFont;
  const cardBgProps = resolveBackgroundInlineProps({
    ...s,
    backgroundColor: s.backgroundColor === 'transparent' ? theme.cardBg : s.backgroundColor,
  });

  const logoZoom =
    typeof c.heroLogoZoom === 'number' && Number.isFinite(c.heroLogoZoom)
      ? Math.max(50, Math.min(250, c.heroLogoZoom))
      : 100;
  const coverZoom =
    typeof c.heroCoverZoom === 'number' && Number.isFinite(c.heroCoverZoom)
      ? Math.max(50, Math.min(250, c.heroCoverZoom))
      : 100;

  const renderStatusBadge = (text: string) => (
    <div
      style={{
        backgroundColor: statusBgColor,
        color: statusTextColor,
        fontSize: `${statusFontSize}px`,
        fontWeight: statusFontWeight,
        fontStyle: statusFontStyleCss,
        borderRadius: `${statusRadius}px`,
        padding: statusBgColor === 'transparent' ? '0px' : '2px 10px',
      }}
      className="inline-flex items-center gap-1.5 leading-snug"
    >
      {statusShowDot && (
        <span
          style={{
            backgroundColor: statusColor,
            width: `${statusDotSize}px`,
            height: `${statusDotSize}px`,
          }}
          className="rounded-full shrink-0"
        />
      )}
      <span>{text}</span>
    </div>
  );

  const renderAvatar = (withShadow = false) => (
    <div
      style={{
        width: `${logoSize}px`,
        height: `${logoSize}px`,
        backgroundColor: c.heroLogoImage ? '#FFFFFF' : logoBg,
        color: logoColor,
        boxShadow: withShadow ? '0 8px 20px rgba(15, 23, 42, 0.14)' : undefined,
      }}
      className="rounded-full shrink-0 overflow-hidden flex items-center justify-center font-extrabold select-none border-2 border-white"
    >
      {c.heroLogoImage ? (
        <img
          src={c.heroLogoImage}
          alt={c.heroTitle || 'Logo Usaha'}
          referrerPolicy="no-referrer"
          style={
            logoZoom !== 100
              ? {
                  transform: `scale(${logoZoom / 100})`,
                  transformOrigin: 'center center',
                  transition: 'transform 160ms ease',
                }
              : undefined
          }
          className="w-full h-full object-cover block"
        />
      ) : (
        <span style={{ fontSize: `${Math.round(logoSize * 0.34)}px` }}>{monogram}</span>
      )}
    </div>
  );

  if (variant === 'brand_bar') {
    const barBg = c.heroBarBg || (s.backgroundColor && s.backgroundColor !== 'transparent' ? s.backgroundColor : '#000000');
    const barTextColor = c.heroBarTextColor || '#FFFFFF';
    const barIconColor = c.heroBarIconColor || barTextColor;
    const barBadgeBg = c.heroBarBadgeBg || theme.accentColor || '#00C98A';
    const padY = Math.max(4, Math.min(36, c.heroBarPaddingY ?? 12));
    const padX = Math.max(8, Math.min(36, c.heroBarPaddingX ?? 16));
    const itemGap = Math.max(4, Math.min(28, c.heroBarGap ?? 10));
    const brandLogoSize = Math.max(18, Math.min(72, c.heroLogoSize ?? 30));
    const brandTitleSize = Math.max(12, Math.min(36, c.heroTitleSize ?? 20));
    const barRadius = Math.max(0, Math.min(32, c.heroCardRadius ?? s.borderRadius ?? 0));
    const displayMode = c.heroBrandDisplay ?? 'logo_text';
    const rightAction = c.heroBarRightAction ?? 'auto';
    const onlyWhenActive = Boolean(c.heroBarRightOnlyWhenActive);
    const isSecondary = c.heroBarRole === 'secondary';
    const hasExplicitWa = Boolean((c.heroBarWaNumber || '').trim());
    const rightIconId: ButtonIconId =
      c.heroBarRightIcon || (rightAction === 'profile' ? 'store' : 'message-circle');
    const cartIconId: ButtonIconId = c.heroBarCartIcon || 'shopping-cart';
    const barBgProps =
      s.backgroundMode === 'gradient'
        ? resolveBackgroundInlineProps(s)
        : { backgroundColor: barBg };

    const showCartBtn =
      rightAction === 'cart' ||
      rightAction === 'both' ||
      (rightAction === 'auto' && cartCount > 0);
    const showProfileBtn =
      rightAction === 'profile' ||
      (rightAction === 'auto' && cartCount === 0 && !hasExplicitWa);
    const showWaBtn =
      rightAction === 'wa' ||
      rightAction === 'both' ||
      (rightAction === 'auto' && cartCount === 0 && hasExplicitWa);
    const showConsultBtn = rightAction === 'consult';
    const hideRightCompletely =
      rightAction === 'none' || (onlyWhenActive && cartCount <= 0 && !isEditorPreview);
    const dimRightPreview = onlyWhenActive && cartCount <= 0 && isEditorPreview;

    const brandAlignClass =
      heroAlign === 'center'
        ? 'justify-center flex-1'
        : heroAlign === 'right'
        ? 'justify-end flex-1'
        : 'justify-start flex-1';

    return (
      <div
        data-jump-title={(c.heroTitle || '').trim().toLowerCase() || undefined}
        style={{
          ...barBgProps,
          color: barTextColor,
          fontFamily: blockFont,
          paddingTop: `${padY + topSafeInsetPx}px`,
          paddingBottom: `${padY}px`,
          paddingLeft: `${padX}px`,
          paddingRight: `${padX}px`,
          borderRadius: `${barRadius}px`,
          borderWidth: s.borderWidth > 0 ? `${s.borderWidth}px` : undefined,
          borderStyle: s.borderWidth > 0 ? 'solid' : undefined,
          borderColor: s.borderWidth > 0 ? s.borderColor || theme.borderColor : undefined,
          boxShadow:
            shadowToCss(s.shadow, s.shadowColor, s.shadowSize) !== 'none'
              ? shadowToCss(s.shadow, s.shadowColor, s.shadowSize)
              : isSecondary
              ? '0 8px 24px rgba(0, 0, 0, 0.28)'
              : undefined,
        }}
        className="w-full relative"
      >
        {isEditorPreview && isSecondary && (
          <div className="mb-1.5 flex items-center justify-between gap-2 text-[9.5px] font-bold uppercase tracking-wide opacity-75">
            <span>Hero Sekunder · Muncul saat Scroll ({c.heroBarScrollThreshold ?? 120}px)</span>
          </div>
        )}
        <div className="flex items-center justify-between gap-3">
          {/* Logo & Nama Usaha */}
          <div
            style={{ gap: `${itemGap}px` }}
            className={`flex items-center min-w-0 ${brandAlignClass}`}
          >
            {displayMode === 'image_only' ? (
              c.heroLogoImage ? (
                <img
                  src={c.heroLogoImage}
                  alt={c.heroTitle || 'Logo Usaha'}
                  referrerPolicy="no-referrer"
                  style={{
                    height: `${brandLogoSize}px`,
                    maxWidth: '220px',
                    transform: logoZoom !== 100 ? `scale(${logoZoom / 100})` : undefined,
                  }}
                  className="object-contain block shrink-0"
                />
              ) : (
                <div className="flex items-center gap-2">
                  <span
                    style={{
                      width: `${brandLogoSize}px`,
                      height: `${brandLogoSize}px`,
                      backgroundColor: c.heroLogoBg || '#FFFFFF',
                      color: c.heroLogoColor || '#000000',
                      fontSize: `${Math.max(10, Math.round(brandLogoSize * 0.42))}px`,
                    }}
                    className="rounded-full flex items-center justify-center font-black shrink-0"
                  >
                    {monogram}
                  </span>
                  <span
                    style={{ fontSize: `${brandTitleSize}px`, color: barTextColor }}
                    className="font-extrabold tracking-tight truncate"
                  >
                    {c.heroTitle || 'Nama Usaha'}
                  </span>
                </div>
              )
            ) : (
              <>
                {displayMode === 'logo_text' && (
                  <div
                    style={{
                      width: `${brandLogoSize}px`,
                      height: `${brandLogoSize}px`,
                      backgroundColor: c.heroLogoImage ? 'transparent' : c.heroLogoBg || '#FFFFFF',
                      color: c.heroLogoColor || '#000000',
                    }}
                    className="rounded-full shrink-0 overflow-hidden flex items-center justify-center font-black select-none"
                  >
                    {c.heroLogoImage ? (
                      <img
                        src={c.heroLogoImage}
                        alt={c.heroTitle || 'Logo'}
                        referrerPolicy="no-referrer"
                        style={
                          logoZoom !== 100
                            ? { transform: `scale(${logoZoom / 100})`, transformOrigin: 'center' }
                            : undefined
                        }
                        className="w-full h-full object-cover block"
                      />
                    ) : (
                      <span style={{ fontSize: `${Math.max(10, Math.round(brandLogoSize * 0.44))}px` }}>
                        {monogram}
                      </span>
                    )}
                  </div>
                )}
                <span
                  style={{ fontSize: `${brandTitleSize}px`, color: barTextColor }}
                  className="font-extrabold tracking-tight leading-tight truncate"
                >
                  {c.heroTitle || 'Nama Usaha'}
                </span>
              </>
            )}
          </div>

          {/* Kanan: Ikon Profil Usaha / WA / Keranjang + Angka / Konsultasi */}
          {!hideRightCompletely && (
            <div
              className={`flex items-center gap-2 shrink-0 ${
                dimRightPreview ? 'opacity-45' : ''
              }`}
              title={
                dimRightPreview
                  ? 'Mode tampil hanya saat keranjang terisi (terlihat redup di editor)'
                  : undefined
              }
            >
              {showProfileBtn && (
                <button
                  type="button"
                  onClick={(e) => {
                    if (isEditorPreview) return;
                    e.stopPropagation();
                    if (onOpenProfile) {
                      onOpenProfile();
                    } else {
                      onOpenWa?.();
                    }
                  }}
                  style={{ color: barIconColor }}
                  className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
                  aria-label="Profil Usaha"
                  title="Buka Halaman Profil Usaha"
                >
                  <ButtonGlyph icon={rightIconId} className="w-[18px] h-[18px]" />
                </button>
              )}
              {showWaBtn && (
                <button
                  type="button"
                  onClick={(e) => {
                    if (isEditorPreview) return;
                    e.stopPropagation();
                    onOpenWa?.();
                  }}
                  style={{ color: barIconColor }}
                  className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
                  aria-label="WhatsApp Admin"
                  title="WhatsApp Admin"
                >
                  <ButtonGlyph icon={rightIconId} className="w-[18px] h-[18px]" />
                </button>
              )}
              {showConsultBtn && (
                <button
                  type="button"
                  onClick={(e) => {
                    if (isEditorPreview) return;
                    e.stopPropagation();
                    onOpenConsult?.();
                  }}
                  style={{ color: barIconColor }}
                  className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
                  aria-label="Konsultasi"
                  title="Konsultasi"
                >
                  <ButtonGlyph icon={rightIconId} className="w-[18px] h-[18px]" />
                </button>
              )}
              {showCartBtn && (
                <button
                  type="button"
                  onClick={(e) => {
                    if (isEditorPreview) return;
                    e.stopPropagation();
                    onOpenCart?.();
                  }}
                  style={{ color: barIconColor }}
                  className="relative w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
                  aria-label="Keranjang Belanja"
                  title="Buka Pop-up Keranjang Belanja"
                >
                  <ButtonGlyph icon={cartIconId} className="w-[18px] h-[18px]" />
                  {(cartCount > 0 || (isEditorPreview && rightAction === 'cart')) && (
                    <span
                      style={{ backgroundColor: barBadgeBg }}
                      className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full text-[10px] font-extrabold text-white flex items-center justify-center leading-none shadow-xs tabular-nums"
                    >
                      {cartCount}
                    </span>
                  )}
                </button>
              )}
            </div>
          )}
        </div>
        {childrenSlot && <div className="mt-2">{childrenSlot}</div>}
      </div>
    );
  }

  if (variant === 'banner') {
    const coverHeight = Math.max(100, Math.min(340, c.heroCoverHeight ?? 170));
    const overlapPx = Math.max(0, Math.min(80, c.heroOverlapPx ?? 34));
    const horizontalMargin = s.fullBleed ? '14px' : '8px';
    const showCoverTitle =
      c.heroCoverTitleEnabled !== false &&
      c.heroCoverFontFamily !== '__none__' &&
      Boolean((c.heroCoverTitle ?? '').trim());
    const coverTitleSize = Math.max(12, Math.min(48, c.heroCoverTitleSize ?? 26));
    const coverTitleColor = c.heroCoverTitleColor || '#FFFFFF';

    const hasOnCoverChildren = childrenPosition === 'on_cover' && Boolean(childrenSlot);
    const showMainCard = !hideDefault || (childrenPosition === 'inside_card' && Boolean(childrenSlot));

    const cardBoxStyle: React.CSSProperties = {
      marginTop: `-${overlapPx}px`,
      marginLeft: horizontalMargin,
      marginRight: horizontalMargin,
      borderRadius: `${cardRadius}px`,
      borderWidth: s.borderWidth > 0 ? `${s.borderWidth}px` : '1px',
      borderStyle: 'solid',
      borderColor: s.borderColor || theme.borderColor,
      boxShadow:
        shadowToCss(s.shadow, s.shadowColor, s.shadowSize) !== 'none'
          ? shadowToCss(s.shadow, s.shadowColor, s.shadowSize)
          : '0 10px 26px rgba(15, 23, 42, 0.12)',
      color: resolvedTextColor,
      ...cardBgProps,
    };

    return (
      <div
        data-jump-title={(c.heroTitle || '').trim().toLowerCase() || undefined}
        style={{ fontFamily: blockFont }}
        className="w-full"
      >
        {/* Lapisan 1 (Background Cover) + Lapisan 2 (Data & Daftar Item di atas Cover) */}
        <div
          data-hero-layer="background-cover"
          data-canvas-sublayer="hero_cover"
          style={
            hasOnCoverChildren
              ? {
                  minHeight: `${coverHeight + topSafeInsetPx}px`,
                  paddingTop: `${(showCoverTitle ? 12 : 16) + topSafeInsetPx}px`,
                  paddingBottom: showMainCard ? `${overlapPx + 18}px` : '16px',
                }
              : {
                  height: `${coverHeight + topSafeInsetPx}px`,
                  paddingTop: topSafeInsetPx > 0 ? `${topSafeInsetPx}px` : undefined,
                }
          }
          className="relative w-full overflow-hidden bg-slate-900 flex flex-col justify-center"
        >
          {/* Lapisan 1: Background Cover */}
          <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
            {c.heroCoverImage ? (
              <img
                src={c.heroCoverImage}
                alt={c.heroTitle || 'Banner Usaha'}
                referrerPolicy="no-referrer"
                style={
                  coverZoom !== 100
                    ? {
                        transform: `scale(${coverZoom / 100})`,
                        transformOrigin: 'center center',
                        transition: 'transform 160ms ease',
                      }
                    : undefined
                }
                className="w-full h-full object-cover block"
              />
            ) : (
              <div className="w-full h-full bg-linear-to-br from-amber-900 via-orange-950 to-slate-900" />
            )}
            <div className="absolute inset-0 bg-linear-to-t from-black/55 via-black/20 to-black/15" />
          </div>

          {showCoverTitle && (
            <div
              style={{
                fontFamily: coverTitleFont,
                paddingBottom: hasOnCoverChildren
                  ? '8px'
                  : `${Math.max(14, overlapPx * 0.65)}px`,
                textAlign: coverTitleAlign,
              }}
              className={
                hasOnCoverChildren
                  ? 'relative z-10 px-4 pointer-events-none'
                  : `absolute inset-x-4 inset-y-0 z-10 flex items-center pointer-events-none ${
                      coverTitleAlign === 'left'
                        ? 'justify-start'
                        : coverTitleAlign === 'right'
                        ? 'justify-end'
                        : 'justify-center'
                    }`
              }
            >
              <span
                style={{
                  fontSize: `${coverTitleSize}px`,
                  color: coverTitleColor,
                }}
                className="font-bold drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)] leading-tight"
              >
                {c.heroCoverTitle}
              </span>
            </div>
          )}

          {/* Lapisan 2: Data & Daftar Item di atas Cover */}
          {hasOnCoverChildren && (
            <div
              data-hero-layer="overlay-items"
              className="relative z-10 w-full min-w-0 [&>*:last-child]:mb-0"
            >
              {childrenSlot}
            </div>
          )}
        </div>

        {showMainCard && (
          <div
            data-canvas-sublayer="hero_profile_card"
            style={cardBoxStyle}
            className="relative z-20 p-4 sm:p-5"
          >
            {!hideDefault && (
              <div
                className={
                  heroAlign === 'center'
                    ? 'flex flex-col items-center gap-2.5 text-center'
                    : heroAlign === 'right'
                    ? 'flex flex-row-reverse items-start gap-3.5 text-right'
                    : 'flex items-start gap-3.5 text-left'
                }
              >
                {renderAvatar(true)}
                <div
                  className={`min-w-0 flex-1 space-y-1.5 flex flex-col ${
                    heroAlign === 'center'
                      ? 'items-center text-center w-full'
                      : heroAlign === 'right'
                      ? 'items-end text-right'
                      : 'items-start text-left'
                  }`}
                >
                  {c.heroStatusEnabled &&
                    (c.heroStatusText || '').trim() &&
                    renderStatusBadge(c.heroStatusText || '')}
                  <h1
                    style={{
                      fontSize: `${titleSize}px`,
                      lineHeight: 1.2,
                      fontWeight: s.fontWeightCss ? Number(s.fontWeightCss) : 800,
                    }}
                    className="m-0 tracking-tight break-words w-full"
                  >
                    {c.heroTitle || 'Nama Usaha Anda'}
                  </h1>
                  {(c.heroSubtitle || '').trim() && (
                    <p
                      style={{ fontSize: `${subtitleSize}px`, lineHeight: 1.4 }}
                      className="m-0 opacity-80 break-words w-full"
                    >
                      {c.heroSubtitle}
                    </p>
                  )}
                  {((c.heroRating || '').trim() || (c.heroHours || '').trim()) && (
                    <div
                      style={{ fontSize: `${infoSize}px` }}
                      className={`flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 opacity-85 font-medium tabular-nums ${
                        heroAlign === 'center'
                          ? 'justify-center'
                          : heroAlign === 'right'
                          ? 'justify-end'
                          : 'justify-start'
                      }`}
                    >
                      {(c.heroRating || '').trim() && (
                        <span className="inline-flex items-center gap-1">
                          <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0" />
                          <span>{c.heroRating}</span>
                        </span>
                      )}
                      {(c.heroHours || '').trim() && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 opacity-70 shrink-0" />
                          <span>{c.heroHours}</span>
                        </span>
                      )}
                    </div>
                  )}
                  {(c.heroLocation || '').trim() && (
                    <div
                      style={{ fontSize: `${infoSize}px`, lineHeight: 1.4 }}
                      className={`flex items-start gap-1.5 opacity-80 ${
                        heroAlign === 'center'
                          ? 'justify-center'
                          : heroAlign === 'right'
                          ? 'justify-end'
                          : 'justify-start'
                      }`}
                    >
                      <MapPin className="w-3.5 h-3.5 opacity-70 shrink-0 mt-0.5" />
                      <span className="break-words">{c.heroLocation}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {childrenPosition === 'inside_card' && childrenSlot && (
              <div
                className={
                  hideDefault
                    ? 'space-y-2'
                    : 'mt-3.5 pt-3 border-t border-current/15 space-y-2'
                }
              >
                {childrenSlot}
              </div>
            )}
          </div>
        )}

        {childrenPosition === 'below_card' && childrenSlot && (
          <div
            style={{
              marginTop: showMainCard ? '10px' : `-${overlapPx}px`,
              marginLeft: horizontalMargin,
              marginRight: horizontalMargin,
            }}
            className="relative z-10 space-y-2"
          >
            {childrenSlot}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      data-jump-title={(c.heroTitle || '').trim().toLowerCase() || undefined}
      style={{ fontFamily: blockFont, color: resolvedTextColor, textAlign: heroAlign }}
      className="p-4"
    >
      {!hideDefault && (
        <div
          className={
            heroAlign === 'center'
              ? 'flex flex-col items-center gap-2.5 text-center'
              : heroAlign === 'right'
              ? 'flex flex-row-reverse items-center gap-3.5 text-right'
              : 'flex items-center gap-3.5 text-left'
          }
        >
          <div data-canvas-sublayer="hero_avatar" className="shrink-0 rounded-full">
            {renderAvatar(false)}
          </div>
          <div
            data-canvas-sublayer="hero_profile_card"
            className={`min-w-0 flex-1 space-y-1 rounded-lg flex flex-col ${
              heroAlign === 'center'
                ? 'items-center text-center w-full'
                : heroAlign === 'right'
                ? 'items-end text-right'
                : 'items-start text-left'
            }`}
          >
            {c.heroStatusEnabled !== false &&
              (c.heroStatusText || 'Buka sekarang').trim() &&
              renderStatusBadge(c.heroStatusText || 'Buka sekarang')}
            <h1
              style={{
                fontSize: `${titleSize}px`,
                lineHeight: 1.2,
                fontWeight: s.fontWeightCss ? Number(s.fontWeightCss) : 800,
              }}
              className="m-0 tracking-tight break-words w-full"
            >
              {c.heroTitle || 'Nama Usaha Anda'}
            </h1>
            {(c.heroSubtitle || '').trim() && (
              <p
                style={{ fontSize: `${subtitleSize}px`, lineHeight: 1.4 }}
                className="m-0 opacity-80 break-words w-full"
              >
                {c.heroSubtitle}
              </p>
            )}
            {((c.heroLocation || '').trim() || (c.heroHours || '').trim()) && (
              <div
                style={{ fontSize: `${infoSize}px` }}
                className={`flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 opacity-75 tabular-nums ${
                  heroAlign === 'center'
                    ? 'justify-center'
                    : heroAlign === 'right'
                    ? 'justify-end'
                    : 'justify-start'
                }`}
              >
                {(c.heroLocation || '').trim() && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span>{c.heroLocation}</span>
                  </span>
                )}
                {(c.heroHours || '').trim() && (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span>{c.heroHours}</span>
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {childrenSlot && (
        <div
          className={
            hideDefault
              ? 'space-y-2'
              : 'mt-3.5 pt-3 border-t border-current/15 space-y-2'
          }
        >
          {childrenSlot}
        </div>
      )}
    </div>
  );
}

export function CategoryJumpTabs({
  block,
  theme,
  activeId,
  onSelect,
}: {
  block: BuilderBlock;
  theme: PageTheme;
  activeId: string | null;
  onSelect: (item: CategoryJumpItem, e: React.MouseEvent) => void;
}) {
  const c = block.content;
  const s = block.style;
  const items = c.categoryButtons ?? [];
  const variant = c.categoryVisualVariant ?? 'pill';
  const mode =
    c.categoryScrollMode ??
    (variant === 'vertical_icon_card'
      ? 'horizontal'
      : variant === 'horizontal_icon_chip'
      ? 'wrap'
      : 'vertical');
  const maxHeight = Math.max(48, Math.min(360, c.categoryMaxHeight ?? 112));
  const activeBg =
    c.categoryActiveBg ||
    (variant === 'vertical_icon_card'
      ? '#FCD35D'
      : variant === 'horizontal_icon_chip'
      ? '#FFF1EB'
      : theme.accentColor || '#EA580C');
  const activeText =
    c.categoryActiveText ||
    (variant === 'vertical_icon_card'
      ? '#1F2937'
      : variant === 'horizontal_icon_chip'
      ? '#EA580C'
      : '#FFFFFF');
  const activeBorder =
    c.categoryActiveBorderColor ||
    (variant === 'horizontal_icon_chip' ? '#FB923C' : 'transparent');
  const inactiveBg =
    c.categoryInactiveBg ||
    (variant === 'pill' ? '#F1F5F9' : '#FFFFFF');
  const inactiveText =
    c.categoryInactiveText ||
    (variant === 'horizontal_icon_chip'
      ? '#4B5563'
      : variant === 'vertical_icon_card'
      ? '#374151'
      : '#334155');
  const iconBoxBg =
    c.categoryIconBoxBg ||
    (variant === 'horizontal_icon_chip' ? '#F3F5F9' : '#FAFAFA');
  const activeIconBoxBg =
    c.categoryActiveIconBoxBg ||
    (variant === 'horizontal_icon_chip' ? 'transparent' : '#FFFFFF');
  const equalCardWidth = Boolean(c.categoryEqualCardWidth);
  const labelLines: 1 | 2 = c.categoryLabelLines === 2 ? 2 : 1;
  const radius =
    c.categoryRadius ??
    (variant === 'vertical_icon_card'
      ? 16
      : variant === 'horizontal_icon_chip'
      ? 14
      : 9999);
  const fontSize = Math.max(
    10,
    Math.min(20, c.categoryFontSize ?? (variant === 'pill' ? 13 : 12))
  );
  const padX = Math.max(8, Math.min(32, c.categoryButtonPaddingX ?? 16));
  const padY = Math.max(4, Math.min(18, c.categoryButtonPaddingY ?? 8));
  const gap = Math.max(4, Math.min(20, c.categoryGap ?? (variant === 'pill' ? 8 : 10)));
  const fontStack = resolveCssFontFamily(s.fontFamily) || resolveCssFontFamily(theme.fontFamily);
  const currentActiveId = activeId ?? c.categoryActiveId ?? items[0]?.id ?? null;

  const longestLabelChars = items.reduce(
    (max, it) => Math.max(max, (it.label || '').trim().length),
    0
  );
  const uniformVerticalCardWidth =
    variant === 'vertical_icon_card' && equalCardWidth
      ? labelLines === 2
        ? Math.max(76, Math.min(126, Math.ceil((longestLabelChars / 2) * fontSize * 0.68) + 24))
        : Math.max(74, Math.min(180, Math.ceil(longestLabelChars * fontSize * 0.62) + 22))
      : undefined;
  const uniformHorizontalChipWidth =
    variant === 'horizontal_icon_chip' && equalCardWidth
      ? labelLines === 2
        ? Math.max(118, Math.min(185, Math.ceil((longestLabelChars / 2) * fontSize * 0.68) + 68))
        : Math.max(112, Math.min(240, Math.ceil(longestLabelChars * fontSize * 0.62) + 68))
      : undefined;

  const justify =
    mode === 'horizontal'
      ? 'justify-start'
      : s.align === 'center'
      ? 'justify-center'
      : s.align === 'right'
      ? 'justify-end'
      : 'justify-start';

  if (items.length === 0) {
    return (
      <div className="py-2 text-xs text-slate-400">
        Belum ada tombol kategori. Tambahkan tombol di panel kanan.
      </div>
    );
  }

  const extraShadowPad = variant === 'pill' ? {} : { paddingTop: '3px', paddingBottom: '6px', paddingLeft: '2px', paddingRight: '2px' };

  const containerStyle: React.CSSProperties = {
    gap: `${gap}px`,
    fontFamily: fontStack,
    ...extraShadowPad,
    ...(mode === 'vertical'
      ? {
          maxHeight: `${maxHeight}px`,
          overflowY: 'auto',
          paddingRight: '2px',
          WebkitOverflowScrolling: 'touch',
        }
      : mode === 'horizontal'
      ? {
          overflowX: 'auto',
          paddingBottom: variant === 'pill' ? '4px' : '8px',
          scrollSnapType: 'x proximity',
          WebkitOverflowScrolling: 'touch',
        }
      : {}),
  };

  const alignItemsClass =
    variant !== 'pill' && (labelLines === 2 || equalCardWidth)
      ? 'items-stretch'
      : 'items-center';

  return (
    <div
      style={containerStyle}
      className={`flex ${
        mode === 'horizontal' ? 'flex-nowrap touch-pan-x' : 'flex-wrap'
      } ${alignItemsClass} ${justify}${!c.categoryShowScrollbar ? ' no-scrollbar' : ''}`}
    >
      {items.map((btn, idx) => {
        const isOn = btn.id === currentActiveId;

        if (variant === 'vertical_icon_card') {
          const iconMeta = getCategoryLineIconMeta(btn.iconKey || 'flame');
          const innerRadius = Math.max(8, Math.min(14, radius - 4));
          return (
            <button
              key={btn.id}
              type="button"
              data-canvas-sublayer={`cat_${btn.id || idx}`}
              onClick={(e) => onSelect(btn, e)}
              style={{
                backgroundColor: isOn ? activeBg : inactiveBg,
                color: isOn ? activeText : inactiveText,
                borderRadius: `${radius}px`,
                border:
                  isOn && activeBorder && activeBorder !== 'transparent'
                    ? `1.5px solid ${activeBorder}`
                    : isOn
                    ? '1px solid transparent'
                    : '1px solid #F1F5F9',
                boxShadow: isOn
                  ? '0 6px 14px rgba(15, 23, 42, 0.08)'
                  : '0 3px 10px rgba(15, 23, 42, 0.05)',
                padding: '6px 6px 10px',
                minWidth: uniformVerticalCardWidth
                  ? `${uniformVerticalCardWidth}px`
                  : labelLines === 2
                  ? '76px'
                  : '72px',
                ...(uniformVerticalCardWidth
                  ? { width: `${uniformVerticalCardWidth}px` }
                  : labelLines === 2
                  ? { maxWidth: '104px' }
                  : {}),
                fontFamily: fontStack,
              }}
              className="shrink-0 flex flex-col items-center justify-start cursor-pointer transition-all duration-150 hover:opacity-95 active:scale-[0.97]"
            >
              <span
                style={{
                  width: '54px',
                  height: '54px',
                  borderRadius: `${innerRadius}px`,
                  backgroundColor: isOn ? activeIconBoxBg : iconBoxBg,
                  border: isOn
                    ? '1px solid rgba(15, 23, 42, 0.04)'
                    : '1px solid #F1F5F9',
                  color: isOn ? '#262626' : '#A3A3A3',
                }}
                className="shrink-0 flex items-center justify-center transition-colors duration-150 overflow-hidden"
              >
                {btn.image ? (
                  <img
                    src={btn.image}
                    alt=""
                    className="w-8 h-8 object-contain"
                  />
                ) : btn.emoji ? (
                  <span style={{ fontSize: '25px', lineHeight: 1 }}>
                    {btn.emoji}
                  </span>
                ) : (
                  <svg
                    viewBox="0 0 24 24"
                    width="28"
                    height="28"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.65"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    dangerouslySetInnerHTML={{ __html: iconMeta.svgInner }}
                  />
                )}
              </span>
              <span
                style={{
                  marginTop: '8px',
                  fontSize: `${fontSize}px`,
                  fontWeight: s.fontWeightCss ? Number(s.fontWeightCss) : 700,
                  lineHeight: 1.2,
                  ...(labelLines === 2
                    ? {
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        whiteSpace: 'normal',
                        wordBreak: 'break-word',
                        width: '100%',
                      }
                    : {
                        whiteSpace: 'nowrap',
                      }),
                }}
                className="px-0.5 text-center"
              >
                {btn.label}
              </span>
            </button>
          );
        }

        if (variant === 'horizontal_icon_chip') {
          const iconMeta = getCategoryLineIconMeta(btn.iconKey || 'utensils');
          const innerRadius = Math.max(8, Math.min(12, radius - 4));
          return (
            <button
              key={btn.id}
              type="button"
              data-canvas-sublayer={`cat_${btn.id || idx}`}
              onClick={(e) => onSelect(btn, e)}
              style={{
                backgroundColor: isOn ? activeBg : inactiveBg,
                color: isOn ? activeText : inactiveText,
                borderRadius: `${radius}px`,
                border: isOn
                  ? `1.5px solid ${activeBorder !== 'transparent' ? activeBorder : '#FB923C'}`
                  : '1px solid #F1F5F9',
                boxShadow: isOn
                  ? '0 3px 10px rgba(234, 88, 12, 0.10)'
                  : '0 2px 8px rgba(15, 23, 42, 0.04)',
                padding: '6px 14px 6px 7px',
                minHeight: '48px',
                gap: '9px',
                ...(uniformHorizontalChipWidth
                  ? { width: `${uniformHorizontalChipWidth}px`, minWidth: `${uniformHorizontalChipWidth}px` }
                  : labelLines === 2
                  ? { maxWidth: '176px' }
                  : {}),
                fontFamily: fontStack,
              }}
              className="shrink-0 inline-flex items-center cursor-pointer transition-all duration-150 hover:opacity-95 active:scale-[0.97]"
            >
              <span
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: `${innerRadius}px`,
                  backgroundColor: isOn ? activeIconBoxBg : iconBoxBg,
                  color: isOn ? activeText : '#64748B',
                }}
                className="shrink-0 flex items-center justify-center transition-colors duration-150 overflow-hidden"
              >
                {btn.image ? (
                  <img
                    src={btn.image}
                    alt=""
                    className="w-6 h-6 object-contain"
                  />
                ) : btn.emoji ? (
                  <span style={{ fontSize: '21px', lineHeight: 1 }}>
                    {btn.emoji}
                  </span>
                ) : (
                  <svg
                    viewBox="0 0 24 24"
                    width="20"
                    height="20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    dangerouslySetInnerHTML={{ __html: iconMeta.svgInner }}
                  />
                )}
              </span>
              <span
                style={{
                  fontSize: `${fontSize}px`,
                  fontWeight: s.fontWeightCss
                    ? Number(s.fontWeightCss)
                    : isOn
                    ? 700
                    : 600,
                  lineHeight: 1.2,
                  ...(labelLines === 2
                    ? {
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        whiteSpace: 'normal',
                        wordBreak: 'break-word',
                        textAlign: 'left',
                      }
                    : {
                        whiteSpace: 'nowrap',
                      }),
                }}
              >
                {btn.label}
              </span>
            </button>
          );
        }

        return (
          <button
            key={btn.id}
            type="button"
            data-canvas-sublayer={`cat_${btn.id || idx}`}
            onClick={(e) => onSelect(btn, e)}
            style={{
              backgroundColor: isOn ? activeBg : inactiveBg,
              color: isOn ? activeText : inactiveText,
              borderRadius: `${radius}px`,
              fontSize: `${fontSize}px`,
              padding: `${padY}px ${padX}px`,
              fontWeight: s.fontWeightCss ? Number(s.fontWeightCss) : 700,
              fontFamily: fontStack,
            }}
            className="shrink-0 whitespace-nowrap border-0 cursor-pointer transition-all hover:opacity-90 active:scale-[0.98]"
          >
            {btn.emoji ? <span className="mr-1">{btn.emoji}</span> : null}
            {btn.label}
          </button>
        );
      })}
    </div>
  );
}

export function FnbCatalogCard({
  block,
  theme,
  cartCheckout,
  fallbackWaNumber,
  cartQtyLookup,
  externalCategoryFilter,
  onClearExternalFilter,
  onAddItem,
  onIncrementItem,
  onDecrementItem,
  onCardPrimaryAction,
  onCardSecondaryAction,
  getItemButtonStyle,
  renderChildNode,
  childrenSlot,
}: {
  block: BuilderBlock;
  theme: PageTheme;
  cartCheckout?: GlobalCartCheckoutConfig;
  fallbackWaNumber?: string;
  cartQtyLookup: Record<string, number>;
  externalCategoryFilter?: string | null;
  onClearExternalFilter?: () => void;
  onAddItem: (item: FnbMenuItem) => void;
  onIncrementItem: (item: FnbMenuItem) => void;
  onDecrementItem: (item: FnbMenuItem) => void;
  onCardPrimaryAction?: (payload: {
    item: CardActionItemPayload;
    buttons: ResolvedUnifiedCardButtons;
  }) => void;
  onCardSecondaryAction?: (payload: {
    item: CardActionItemPayload;
    buttons: ResolvedUnifiedCardButtons;
    extraButton?: ResolvedExtraCardActionSpec;
  }) => void;
  getItemButtonStyle?: (itemId: string) => ItemOrderButtonStyle | undefined;
  renderChildNode?: (child: BuilderBlock) => React.ReactNode;
  childrenSlot?: React.ReactNode;
}) {
  const c = block.content;
  const s = block.style;
  const items = c.fnbItems ?? [];
  const [searchQuery, setSearchQuery] = useState('');
  const [localCat, setLocalCat] = useState<string>('Semua');
  const [brokenImgMap, setBrokenImgMap] = useState<Record<string, boolean>>({});
  const [likedByItem, setLikedByItem] = useState<Record<string, boolean>>({});
  const [variantByItem, setVariantByItem] = useState<Record<string, string>>({});
  const [preQtyByItem, setPreQtyByItem] = useState<Record<string, number>>({});
  const peTypo = resolveProductTypography(s, c, theme);

  const accent = c.fnbAccentColor || theme.accentColor || '#EA580C';
  const titleSize = Math.max(12, Math.min(24, c.fnbItemTitleSize ?? s.fontSize ?? 15));
  const descSize = Math.max(10, Math.min(18, c.fnbItemDescSize ?? 12));
  const headingSize = Math.max(12, Math.min(26, c.fnbHeadingSize ?? 16));
  const headingColor = c.fnbHeadingColor || theme.textColor;
  const cardBgDefault = c.fnbCardBg || theme.cardBg;
  const cardBorderColor = c.fnbCardBorderColor || theme.borderColor;
  const cardRadius = Math.max(0, Math.min(32, c.fnbCardRadius ?? 16));
  const buttonLabel = (c.fnbButtonLabel || 'Tambah').trim() || 'Tambah';
  const fontStack = resolveCssFontFamily(s.fontFamily) || resolveCssFontFamily(theme.fontFamily);

  const showCategories =
    Boolean(c.fnbShowCategories) &&
    !isSubLayerHidden(block, 'fnb_categories');
  const showSearch =
    c.fnbShowSearch !== false && !isSubLayerHidden(block, 'fnb_search');
  const showSectionHeadings =
    c.fnbGroupByCategory !== false && !isSubLayerHidden(block, 'fnb_section_heading');

  const visibleItems = useMemo(
    () =>
      items.filter((it, idx) => {
        if (it.hidden) return false;
        const itemKey = String(it.id || idx);
        return !isSubLayerHidden(block, `fnb_${itemKey}`);
      }),
    [items, block]
  );

  const categories = useMemo(() => {
    const seen: string[] = [];
    for (const it of visibleItems) {
      const cat = (it.category || 'Menu').trim();
      if (cat && !seen.includes(cat)) seen.push(cat);
    }
    return seen;
  }, [visibleItems]);

  const effectiveCat = externalCategoryFilter || localCat;

  const catActiveBg = c.fnbCategoryActiveBg || accent;
  const catActiveText = c.fnbCategoryActiveText || '#FFFFFF';
  const catInactiveBg = c.fnbCategoryInactiveBg || '#F1F5F9';
  const catInactiveText = c.fnbCategoryInactiveText || '#334155';
  const catRadius = Math.max(4, Math.min(999, c.fnbCategoryRadius ?? 999));
  const catFontSize = Math.max(10, Math.min(16, c.fnbCategoryFontSize ?? 12));

  const searchBg = c.fnbSearchBg || theme.cardBg;
  const searchBorderColor = c.fnbSearchBorderColor || theme.borderColor;
  const searchTextColor = c.fnbSearchTextColor || theme.textColor;
  const searchRadius = Math.max(6, Math.min(32, c.fnbSearchRadius ?? 16));

  const hideDefaultMenu = Boolean(c.fnbHideDefaultMenu);
  const childrenPos = c.fnbChildrenPosition ?? 'below';

  type UnifiedRenderSegment =
    | { kind: 'menu_run'; key: string; heading: string; categoryKey: string; items: FnbMenuItem[] }
    | { kind: 'block'; key: string; block: BuilderBlock };

  const unifiedSegments = useMemo<UnifiedRenderSegment[]>(() => {
    const entries = resolveOrderedFnbEntries(block);
    const q = searchQuery.trim().toLowerCase();
    const catFilter = (effectiveCat || 'Semua').trim().toLowerCase();
    const segments: UnifiedRenderSegment[] = [];
    let lastHeadingCatLower = '';

    for (const entry of entries) {
      if (entry.kind === 'menu') {
        if (hideDefaultMenu) continue;
        const it = entry.item;
        if (it.hidden) continue;
        if (isSubLayerHidden(block, `fnb_${entry.id}`)) continue;
        const itCat = (it.category || 'Menu').trim() || 'Menu';
        const itCatLower = itCat.toLowerCase();
        const catMatch = !catFilter || catFilter === 'semua' || itCatLower === catFilter;
        if (!catMatch) continue;
        if (q) {
          const hit =
            it.title.toLowerCase().includes(q) ||
            (it.description || '').toLowerCase().includes(q) ||
            itCatLower.includes(q);
          if (!hit) continue;
        }
        const prevSeg = segments[segments.length - 1];
        if (
          prevSeg &&
          prevSeg.kind === 'menu_run' &&
          (!showSectionHeadings || prevSeg.categoryKey === itCatLower)
        ) {
          prevSeg.items.push(it);
        } else {
          const shouldShowHeading =
            showSectionHeadings && itCatLower !== lastHeadingCatLower;
          if (shouldShowHeading) {
            lastHeadingCatLower = itCatLower;
          }
          segments.push({
            kind: 'menu_run',
            key: `mrun_${segments.length}_${itCatLower}`,
            heading: shouldShowHeading ? itCat : '',
            categoryKey: itCatLower,
            items: [it],
          });
        }
      } else {
        if (!renderChildNode) continue;
        const ch = entry.block;
        if (q || (catFilter && catFilter !== 'semua')) {
          const haystack = extractBlockSearchText(ch);
          const okCat = !catFilter || catFilter === 'semua' || haystack.includes(catFilter);
          const okSearch = !q || haystack.includes(q);
          if (!okCat || !okSearch) continue;
        }
        segments.push({
          kind: 'block',
          key: `blk_${ch.id}`,
          block: ch,
        });
      }
    }
    return segments;
  }, [
    block,
    effectiveCat,
    hideDefaultMenu,
    renderChildNode,
    searchQuery,
    showSectionHeadings,
  ]);

  const hasAnyVisibleContent = unifiedSegments.length > 0 || Boolean(childrenSlot);

  return (
    <div style={{ fontFamily: fontStack }} className="space-y-3.5 text-left">
      {showCategories && categories.length > 0 && (
        <div
          data-canvas-sublayer="fnb_categories"
          className="flex items-center gap-2 overflow-x-auto pb-1"
        >
          {['Semua', ...categories].map((cat) => {
            const on = (effectiveCat || 'Semua').toLowerCase() === cat.toLowerCase();
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setLocalCat(cat);
                  onClearExternalFilter?.();
                }}
                style={{
                  backgroundColor: on ? catActiveBg : catInactiveBg,
                  color: on ? catActiveText : catInactiveText,
                  borderRadius: `${catRadius}px`,
                  fontSize: `${catFontSize}px`,
                }}
                className="px-3.5 py-1.5 font-bold shrink-0 cursor-pointer border-0 transition-colors"
              >
                {cat}
              </button>
            );
          })}
        </div>
      )}

      {showSearch && (
        <div
          data-canvas-sublayer="fnb_search"
          style={{
            backgroundColor: searchBg,
            borderColor: searchBorderColor,
            borderRadius: `${searchRadius}px`,
          }}
          className="flex items-center gap-2.5 px-3.5 py-2.5 border shadow-2xs"
        >
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={c.fnbSearchPlaceholder || 'Cari makanan dan minuman...'}
            style={{ color: searchTextColor }}
            className="w-full bg-transparent text-xs outline-none placeholder:text-slate-400"
          />
        </div>
      )}

      {childrenPos === 'above' && childrenSlot && <div>{childrenSlot}</div>}

      {!hasAnyVisibleContent ? (
        <div
          style={{
            backgroundColor: cardBgDefault,
            borderColor: cardBorderColor,
            borderRadius: `${cardRadius}px`,
          }}
          className="p-6 border text-center text-xs opacity-70"
        >
          Menu yang dicari tidak ditemukan.
        </div>
      ) : unifiedSegments.length > 0 ? (
        <div className="space-y-3">
          {unifiedSegments.map((seg) => {
            if (seg.kind === 'block') {
              return (
                <React.Fragment key={seg.key}>
                  {renderChildNode?.(seg.block)}
                </React.Fragment>
              );
            }
            return (
              <div key={seg.key} className="space-y-2.5">
                {seg.heading && showSectionHeadings && (
                  <h3
                    data-canvas-sublayer="fnb_section_heading"
                    data-jump-title={seg.heading.toLowerCase()}
                    style={{ color: headingColor, fontSize: `${headingSize}px` }}
                    className="font-extrabold tracking-tight m-0 pt-1"
                  >
                    {seg.heading}
                  </h3>
                )}
                <div className="space-y-2.5">
                  {seg.items.map((item) => {
                    const qty = cartQtyLookup[item.id] ?? 0;
                    const origIdx = items.indexOf(item);
                    const itemKey = String(item.id || (origIdx >= 0 ? origIdx : 0));
                  const mono =
                    (item.monogram || item.title || 'MN').trim().slice(0, 2).toUpperCase() || 'MN';
                  const itemAccent = item.accentColor || accent;
                  const itemCardBg = item.cardBgColor || cardBgDefault;
                  const itemBadgeBg = item.badgeBgColor || '#F1F5F9';
                  const itemBadgeText = item.badgeTextColor || '#334155';
                  const imgGeo = resolveFnbItemImageGeometry(item, c, itemAccent);
                  const imgSrc = (item.image || '').trim();
                  const showImage = Boolean(imgSrc) && !brokenImgMap[`${itemKey}::${imgSrc}`];
                  const peVis = resolveProductElementsVisibility(c, 'fnb_catalog', {
                    hasItemData: {
                      comparePrice: Boolean(item.comparePrice),
                      stock: Boolean(item.stockText),
                      shipping: Boolean(item.shippingText),
                      rating: Boolean(item.rating),
                      category: Boolean(item.category || item.badge),
                      promoBadge: Boolean(item.promoBadge),
                    },
                  });
                  const peData = resolveProductElementData(item, c, peVis);
                  const showImgLayer =
                    peVis.media && !isSubLayerHidden(block, `fnb_img_${itemKey}`);
                  const showInfoLayer = !isSubLayerHidden(block, `fnb_info_${itemKey}`);
                  const showActionLayer = !isSubLayerHidden(block, `fnb_action_${itemKey}`);

                  const customBtn = getItemButtonStyle?.(item.id);
                  const unifiedButtons = resolveUnifiedCardButtons({
                    blockType: 'fnb_catalog',
                    blockId: block.id,
                    itemId: item.id,
                    content: c,
                    cartCheckout,
                    themeAccent: itemAccent,
                    fallbackWaNumber,
                    legacyPrimaryLabel: customBtn?.label?.trim() || buttonLabel,
                    itemStyleOverride: customBtn,
                  });
                  const itemPayload: CardActionItemPayload = {
                    id: item.id,
                    title: item.title,
                    price: item.price || 'Rp 0',
                    image: item.image,
                    variant: variantByItem[itemKey] || peData.variants[0] || undefined,
                    description: item.description,
                  };
                  const triggerPrimary = () => {
                    if (onCardPrimaryAction) {
                      onCardPrimaryAction({ item: itemPayload, buttons: unifiedButtons });
                    } else {
                      onAddItem(item);
                    }
                  };
                  const triggerSecondary = (extraButton?: ResolvedExtraCardActionSpec) => {
                    if (onCardSecondaryAction) {
                      onCardSecondaryAction({
                        item: itemPayload,
                        buttons: unifiedButtons,
                        extraButton,
                      });
                    }
                  };

                  return (
                    <div
                      key={item.id || itemKey}
                      data-canvas-sublayer={`fnb_${itemKey}`}
                      onClick={unifiedButtons.isCardClickMode ? triggerPrimary : undefined}
                      style={{
                        backgroundColor: itemCardBg,
                        borderColor: cardBorderColor,
                        borderRadius: `${cardRadius}px`,
                        color: theme.textColor,
                        ...peTypo.container,
                      }}
                      className={`relative p-3 border shadow-2xs flex items-stretch gap-3 transition-transform hover:-translate-y-0.5${
                        unifiedButtons.isCardClickMode ? ' cursor-pointer' : ''
                      }`}
                    >
                      <ProductPromoBadgeOverlay
                        vis={peVis}
                        data={peData}
                        typo={peTypo}
                        accentColor={itemAccent}
                        position="top-left"
                      />
                      <ProductWishlistIconOverlay
                        vis={peVis}
                        isWishlisted={Boolean(likedByItem[itemKey])}
                        onToggleWishlist={() =>
                          setLikedByItem((prev) => ({ ...prev, [itemKey]: !prev[itemKey] }))
                        }
                        position="top-right"
                        compact
                      />
                      {showImgLayer && (
                        <div
                          data-canvas-sublayer={`fnb_img_${itemKey}`}
                          style={{
                            width: `${imgGeo.frameWidth}px`,
                            height: `${imgGeo.frameHeight}px`,
                            borderRadius: imgGeo.radiusCss,
                            padding: imgGeo.padding > 0 ? `${imgGeo.padding}px` : undefined,
                            backgroundColor: showImage
                              ? imgGeo.bgColor
                              : item.imageBgColor || item.monogramBg || '#FFEDD5',
                            color: item.monogramColor || itemAccent,
                            border:
                              imgGeo.borderWidth > 0 && imgGeo.borderColor !== 'transparent'
                                ? `${imgGeo.borderWidth}px solid ${imgGeo.borderColor}`
                                : undefined,
                          }}
                          className="shrink-0 overflow-hidden flex items-center justify-center font-extrabold select-none self-center box-border"
                        >
                          {showImage ? (
                            <div
                              style={{
                                width: '100%',
                                height: '100%',
                                borderRadius: imgGeo.innerRadiusCss,
                                overflow: 'hidden',
                              }}
                              className="flex items-center justify-center"
                            >
                              <img
                                src={imgSrc}
                                alt={item.title}
                                referrerPolicy="no-referrer"
                                onError={() =>
                                  setBrokenImgMap((prev) => ({
                                    ...prev,
                                    [`${itemKey}::${imgSrc}`]: true,
                                  }))
                                }
                                style={{
                                  width: '100%',
                                  height: '100%',
                                  objectFit: imgGeo.fit,
                                  objectPosition: `${imgGeo.posX}% ${imgGeo.posY}%`,
                                  transform:
                                    imgGeo.zoom !== 100
                                      ? `scale(${imgGeo.zoom / 100})`
                                      : undefined,
                                  transformOrigin: `${imgGeo.posX}% ${imgGeo.posY}%`,
                                  transition: 'transform 160ms ease',
                                }}
                                className="block"
                              />
                            </div>
                          ) : (
                            <span
                              style={{
                                fontSize: `${Math.max(12, Math.round(imgGeo.baseSize * 0.24))}px`,
                              }}
                            >
                              {mono}
                            </span>
                          )}
                        </div>
                      )}

                      <div className="min-w-0 flex-1 flex flex-col justify-between gap-2">
                        {(() => {
                          const hasActionBtns =
                            peVis.cta &&
                            !unifiedButtons.isCardClickMode &&
                            unifiedButtons.hasVisibleButtons;
                          const hasExtraBtns = unifiedButtons.extraButtons.some((b) => b.enabled);
                          const isSingleAction =
                            hasActionBtns && !unifiedButtons.secondary.enabled && !hasExtraBtns;
                          const btnPos = unifiedButtons.buttonPosition;
                          const isTopPos =
                            isSingleAction &&
                            (btnPos === 'top-left' ||
                              btnPos === 'top-center' ||
                              btnPos === 'top-right');
                          const isMiddleCenter = isSingleAction && btnPos === 'middle-center';
                          const isInlinePriceRight =
                            isSingleAction &&
                            (!btnPos ||
                              btnPos === 'middle-right' ||
                              btnPos === 'bottom-right');
                          const isInlinePriceLeft =
                            isSingleAction && btnPos === 'middle-left';
                          const isBelowPriceStacked =
                            hasActionBtns &&
                            !isTopPos &&
                            !isMiddleCenter &&
                            !isInlinePriceRight &&
                            !isInlinePriceLeft;

                          const renderActionBar = (inlineMode: boolean) => (
                            <UnifiedCardActionBar
                              buttons={unifiedButtons}
                              qty={qty}
                              dense
                              inline={inlineMode}
                              className={inlineMode ? 'shrink-0' : 'w-full'}
                              onPrimaryClick={triggerPrimary}
                              onIncrement={() => onIncrementItem(item)}
                              onDecrement={() => onDecrementItem(item)}
                              onSecondaryClick={() => triggerSecondary()}
                              onExtraButtonClick={(btn) => triggerSecondary(btn)}
                            />
                          );

                          return (
                            <>
                              {showInfoLayer && (
                                <div
                                  data-canvas-sublayer={`fnb_info_${itemKey}`}
                                  className="space-y-1"
                                >
                                  {showActionLayer &&
                                    isTopPos &&
                                    (btnPos === 'top-left' || btnPos === 'top-center') && (
                                      <div
                                        className={`flex mb-1 ${
                                          btnPos === 'top-center'
                                            ? 'justify-center'
                                            : 'justify-start'
                                        }`}
                                      >
                                        {renderActionBar(true)}
                                      </div>
                                    )}
                                  {peVis.category && ((item.badge || '').trim() || peData.category) && (
                                    <div style={{ textAlign: peTypo.category.textAlign }}>
                                      <span
                                        style={{
                                          backgroundColor: itemBadgeBg,
                                          color: itemBadgeText,
                                          ...peTypo.category,
                                        }}
                                        className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold"
                                      >
                                        {(item.badge || '').trim() || peData.category}
                                      </span>
                                    </div>
                                  )}
                                  {peVis.title && (
                                    <div
                                      className={
                                        showActionLayer && isTopPos && btnPos === 'top-right'
                                          ? 'flex items-start justify-between gap-2'
                                          : undefined
                                      }
                                    >
                                      <div
                                        style={{
                                          fontSize: `${titleSize}px`,
                                          lineHeight: 1.25,
                                          ...peTypo.title,
                                        }}
                                        className="font-bold break-words min-w-0 flex-1"
                                      >
                                        {item.title}
                                      </div>
                                      {showActionLayer && isTopPos && btnPos === 'top-right' && (
                                        <div className="shrink-0">{renderActionBar(true)}</div>
                                      )}
                                    </div>
                                  )}
                                  {peVis.description && peData.description && (
                                    <p
                                      style={{
                                        fontSize: `${descSize}px`,
                                        lineHeight: 1.4,
                                        ...peTypo.description,
                                      }}
                                      className="m-0 opacity-70 line-clamp-2 break-words"
                                    >
                                      {peData.description}
                                    </p>
                                  )}
                                  <ProductMetaSupplement
                                    vis={peVis}
                                    data={peData}
                                    typo={peTypo}
                                    accentColor={itemAccent}
                                    align={peTypo.align ?? 'left'}
                                    compact
                                    skip={{
                                      category: true,
                                      promoBadge: true,
                                      comparePrice: true,
                                      description: true,
                                      wishlist: true,
                                    }}
                                    selectedVariant={variantByItem[itemKey]}
                                    onSelectVariant={(v) =>
                                      setVariantByItem((prev) => ({ ...prev, [itemKey]: v }))
                                    }
                                    quantity={preQtyByItem[itemKey] ?? 1}
                                    onChangeQuantity={(next) =>
                                      setPreQtyByItem((prev) => ({ ...prev, [itemKey]: next }))
                                    }
                                  />
                                  {showActionLayer && isMiddleCenter && (
                                    <div className="flex justify-center pt-1">
                                      {renderActionBar(true)}
                                    </div>
                                  )}
                                </div>
                              )}

                              {showActionLayer &&
                                (peVis.price || peVis.comparePrice || hasActionBtns) && (
                                  <div
                                    data-canvas-sublayer={`fnb_action_${itemKey}`}
                                    className={`pt-0.5 ${
                                      isInlinePriceRight || isInlinePriceLeft
                                        ? 'flex items-center justify-between gap-2'
                                        : isBelowPriceStacked
                                        ? 'space-y-1.5'
                                        : 'flex items-center justify-between gap-2'
                                    }`}
                                  >
                                    {isInlinePriceLeft && renderActionBar(true)}
                                    {(peVis.price || peVis.comparePrice) && (
                                      <div className="flex flex-wrap items-baseline gap-1.5 min-w-0">
                                        {peVis.price && (
                                          <div
                                            style={{ color: itemAccent, ...peTypo.price }}
                                            className="text-sm font-extrabold tabular-nums truncate"
                                          >
                                            {item.price || 'Rp 0'}
                                          </div>
                                        )}
                                        {peVis.comparePrice && peData.comparePrice && (
                                          <span
                                            style={peTypo.comparePrice}
                                            className="text-[11px] font-medium text-slate-400 line-through tabular-nums"
                                          >
                                            {peData.comparePrice}
                                          </span>
                                        )}
                                      </div>
                                    )}
                                    {isInlinePriceRight && renderActionBar(true)}
                                    {isBelowPriceStacked && renderActionBar(false)}
                                  </div>
                                )}
                            </>
                          );
                        })()}
                      </div>
                    </div>
                  );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      {childrenPos !== 'above' && childrenSlot && <div>{childrenSlot}</div>}
    </div>
  );
}

export interface FloatingOrderTypeSummaryItem {
  id: string;
  label: string;
  count: number;
  amount: number;
  confirmOnly?: boolean;
}

export function resolveFloatingCartCombinedBadge(
  template: string | undefined,
  typeCount: number
): string {
  if (template === undefined) {
    return `Gabungan ${typeCount} Tipe`;
  }
  const trimmed = template.trim();
  if (!trimmed) return '';
  return trimmed.replace(/\{n\}/gi, String(typeCount));
}

export function resolveFloatingCartCombinedTotal(
  totalAmount: number,
  count: number,
  hasConfirmOnly: boolean,
  displayConfig?: FloatingCartDisplayConfig
): string | null {
  const mode = displayConfig?.combinedTotalMode ?? 'auto';
  const customConfirm = (displayConfig?.combinedConfirmLabel ?? '').trim();
  if (mode === 'hidden') return null;
  if (mode === 'confirm_only') return customConfirm || 'Konfirmasi Admin';
  if (mode === 'custom') {
    const custom = (displayConfig?.combinedTotalCustomText ?? '').trim();
    return custom || customConfirm || 'Konfirmasi Admin';
  }
  if (mode === 'total_only') {
    return totalAmount > 0 ? formatRupiah(totalAmount) : 'Rp 0';
  }
  // mode === 'auto'
  return totalAmount > 0
    ? hasConfirmOnly
      ? `${formatRupiah(totalAmount)} + ${customConfirm || 'Konfirmasi'}`
      : formatRupiah(totalAmount)
    : count === 0
    ? 'Rp 0'
    : hasConfirmOnly
    ? customConfirm || 'Konfirmasi Admin'
    : 'Siap pesan';
}

export function FnbFloatingCartCapsule({
  count,
  totalAmount,
  position = 'bottom-floating',
  offsetY = 16,
  extraBottomOffset = 0,
  positioning = 'sticky',
  bgColor = '#EA580C',
  actionLabel = 'Lihat Pesanan',
  alwaysShowWhenEmpty = false,
  orderTypeSummary,
  displayConfig,
  onClick,
}: {
  count: number;
  totalAmount: number;
  position?: FloatingCartPosition;
  offsetY?: number;
  extraBottomOffset?: number;
  positioning?: 'sticky' | 'absolute' | 'fixed';
  bgColor?: string;
  actionLabel?: string;
  alwaysShowWhenEmpty?: boolean;
  orderTypeSummary?: FloatingOrderTypeSummaryItem[];
  displayConfig?: FloatingCartDisplayConfig;
  onClick: () => void;
}) {
  if (count <= 0 && !alwaysShowWhenEmpty) return null;

  const activeOrderTypes = (orderTypeSummary ?? []).filter((t) => t.count > 0);
  const isCombinedTypes = activeOrderTypes.length > 1;
  const isSingleType = activeOrderTypes.length === 1;
  const hasConfirmOnly = activeOrderTypes.some((t) => t.confirmOnly);

  const isTop =
    position === 'top-floating' || position === 'top-left' || position === 'top-right';
  const isDocked = position === 'bottom-docked';
  const isLeft = position === 'bottom-left' || position === 'top-left';
  const isRight = position === 'bottom-right' || position === 'top-right';
  const safeOffset = Math.max(0, Math.min(120, offsetY));
  const safeExtraBottom = Math.max(0, Math.round(extraBottomOffset));
  const resolvedBottom = isDocked ? safeExtraBottom : safeExtraBottom + safeOffset;

  const popupStyle: FloatingCartPopupStyle = displayConfig?.popupStyle ?? 'capsule';
  const isCompactBadge = popupStyle === 'compact_badge';
  const isLightSurface = popupStyle === 'modern_card' || popupStyle === 'outline_clean';
  const isGlassSurface = popupStyle === 'glass';
  const isNeonDark = popupStyle === 'neon_dark';

  const isOverlay = positioning === 'absolute' || positioning === 'fixed';
  const wrapperStyle: React.CSSProperties = {
    position: positioning,
    ...(isOverlay ? { left: 0, right: 0 } : {}),
    zIndex: isOverlay ? 35 : 30,
    ...(isTop ? { top: `${safeOffset}px` } : { bottom: `${resolvedBottom}px` }),
    display: 'flex',
    justifyContent: isLeft
      ? 'flex-start'
      : isRight || (isCompactBadge && !isLeft)
      ? 'flex-end'
      : 'center',
    paddingLeft: isDocked ? 0 : '14px',
    paddingRight: isDocked ? 0 : '14px',
    pointerEvents: 'none',
  };

  const resolvedRadius = isDocked
    ? '0px'
    : popupStyle === 'modern_card' || popupStyle === 'glass' || popupStyle === 'neon_dark'
    ? '18px'
    : isCombinedTypes
    ? '18px'
    : '9999px';

  const buttonStyle: React.CSSProperties = {
    backgroundColor: isLightSurface
      ? '#FFFFFF'
      : isGlassSurface
      ? 'rgba(15, 23, 42, 0.78)'
      : isNeonDark
      ? '#0F172A'
      : bgColor,
    color: isLightSurface ? '#0F172A' : '#FFFFFF',
    borderRadius: resolvedRadius,
    border:
      popupStyle === 'outline_clean'
        ? `2px solid ${bgColor}`
        : popupStyle === 'modern_card'
        ? '1px solid #E2E8F0'
        : isGlassSurface
        ? '1px solid rgba(255, 255, 255, 0.2)'
        : isNeonDark
        ? '1px solid rgba(255, 255, 255, 0.12)'
        : '0',
    backdropFilter: isGlassSurface ? 'blur(14px)' : undefined,
    WebkitBackdropFilter: isGlassSurface ? 'blur(14px)' : undefined,
    width: isLeft || isRight || isCompactBadge ? 'auto' : '100%',
    maxWidth: isDocked ? '100%' : isLeft || isRight || isCompactBadge ? '320px' : '400px',
    pointerEvents: 'auto',
    boxShadow:
      popupStyle === 'modern_card'
        ? '0 12px 28px rgba(15, 23, 42, 0.14)'
        : popupStyle === 'outline_clean'
        ? '0 8px 22px rgba(15, 23, 42, 0.10)'
        : '0 10px 26px rgba(15, 23, 42, 0.24)',
  };

  const leadIcon = isCombinedTypes
    ? displayConfig?.combinedIcon ?? displayConfig?.singleIcon ?? 'shopping-bag'
    : displayConfig?.singleIcon ?? 'shopping-bag';

  const rawUnit = isCombinedTypes
    ? displayConfig?.combinedItemUnit
    : displayConfig?.singleItemUnit;
  const itemUnit = rawUnit !== undefined ? rawUnit.trim() : 'item';

  const combinedBadgeText = isCombinedTypes
    ? resolveFloatingCartCombinedBadge(displayConfig?.combinedBadgeLabel, activeOrderTypes.length)
    : '';
  const showCombinedOrderTypes = displayConfig?.combinedShowOrderTypes !== false;

  const customConfirmLabel = (displayConfig?.combinedConfirmLabel ?? '').trim();
  const headlineAmount = isCombinedTypes
    ? resolveFloatingCartCombinedTotal(totalAmount, count, hasConfirmOnly, displayConfig)
    : totalAmount > 0
    ? hasConfirmOnly
      ? `${formatRupiah(totalAmount)} + ${customConfirmLabel || 'Konfirmasi'}`
      : formatRupiah(totalAmount)
    : count === 0
    ? 'Rp 0'
    : hasConfirmOnly
    ? customConfirmLabel || 'Konfirmasi Admin'
    : 'Siap pesan';

  const resolvedActionLabel = isCombinedTypes
    ? displayConfig?.combinedActionLabel !== undefined
      ? displayConfig.combinedActionLabel
      : actionLabel || 'Lihat Pesanan'
    : displayConfig?.singleActionLabel !== undefined
    ? displayConfig.singleActionLabel
    : actionLabel || 'Lihat Pesanan';

  const resolvedActionIcon = isCombinedTypes
    ? displayConfig?.combinedActionIcon
    : displayConfig?.singleActionIcon;

  if (isCompactBadge) {
    return (
      <div style={wrapperStyle}>
        <button
          type="button"
          onClick={onClick}
          style={{
            backgroundColor: bgColor,
            color: '#FFFFFF',
            borderRadius: '9999px',
            pointerEvents: 'auto',
            boxShadow: '0 12px 28px rgba(15, 23, 42, 0.26)',
          }}
          className="pl-2.5 pr-3.5 py-2 flex items-center gap-2 border border-white/20 cursor-pointer transition-transform hover:scale-[1.02] active:scale-[0.98]"
        >
          <span className="relative w-8 h-8 rounded-full bg-white/20 flex items-center justify-center shrink-0">
            <OrderButtonIcon
              icon={leadIcon === 'none' ? 'shopping-bag' : leadIcon}
              className="w-4 h-4 text-white"
            />
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-white text-[#0F172A] text-[10px] font-black flex items-center justify-center leading-none tabular-nums shadow-xs">
              {count}
            </span>
          </span>
          <div className="text-left leading-tight">
            <div className="text-[10px] font-semibold text-white/85 whitespace-nowrap">
              {resolvedActionLabel.trim() || 'Keranjang'}
            </div>
            {headlineAmount !== null && (
              <div className="text-[12.5px] font-extrabold tabular-nums whitespace-nowrap">
                {headlineAmount}
              </div>
            )}
          </div>
        </button>
      </div>
    );
  }

  const iconWrapStyle: React.CSSProperties = isLightSurface
    ? { backgroundColor: `${bgColor}1A`, color: bgColor }
    : isGlassSurface || isNeonDark
    ? { backgroundColor: bgColor, color: '#FFFFFF' }
    : { backgroundColor: 'rgba(255,255,255,0.2)', color: '#FFFFFF' };

  const badgeTagStyle: React.CSSProperties = isLightSurface
    ? { backgroundColor: `${bgColor}18`, color: bgColor }
    : { backgroundColor: 'rgba(255,255,255,0.18)', color: '#FFFFFF' };

  const mutedTextClass = isLightSurface ? 'text-slate-500' : 'text-white/85';
  const usePillCta = isLightSurface || isGlassSurface || isNeonDark;

  return (
    <div style={wrapperStyle}>
      <button
        type="button"
        onClick={onClick}
        style={buttonStyle}
        className="px-3.5 py-2.5 flex items-center justify-between gap-2.5 cursor-pointer transition-transform hover:scale-[1.01] active:scale-[0.99]"
      >
        <div className="flex items-center gap-2.5 min-w-0 text-left">
          {leadIcon !== 'none' && (
            <span
              style={iconWrapStyle}
              className="relative w-8 h-8 rounded-full flex items-center justify-center shrink-0"
            >
              <OrderButtonIcon icon={leadIcon} className="w-4 h-4" />
              {usePillCta && count > 0 && (
                <span
                  style={{ backgroundColor: bgColor, color: '#FFFFFF' }}
                  className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full text-[9px] font-extrabold flex items-center justify-center leading-none tabular-nums ring-2 ring-white"
                >
                  {count}
                </span>
              )}
            </span>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap leading-tight">
              {isCombinedTypes ? (
                combinedBadgeText ? (
                  <span
                    style={badgeTagStyle}
                    className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold whitespace-nowrap"
                  >
                    {combinedBadgeText}
                  </span>
                ) : null
              ) : isSingleType ? (
                <span
                  style={badgeTagStyle}
                  className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold truncate max-w-[120px]"
                >
                  {activeOrderTypes[0].label}
                </span>
              ) : null}
              <span className={`text-[11px] font-semibold tabular-nums whitespace-nowrap ${mutedTextClass}`}>
                {itemUnit ? `${count} ${itemUnit}` : count}
              </span>
            </div>
            {isCombinedTypes && showCombinedOrderTypes && (
              <div className={`text-[10px] font-medium truncate mt-0.5 ${mutedTextClass}`}>
                {activeOrderTypes.map((t) => `${t.label} (${t.count})`).join(' · ')}
              </div>
            )}
            {headlineAmount !== null && (
              <div
                style={popupStyle === 'outline_clean' ? { color: bgColor } : undefined}
                className="text-[13px] font-extrabold leading-tight tabular-nums truncate mt-0.5"
              >
                {headlineAmount}
              </div>
            )}
          </div>
        </div>
        {(resolvedActionLabel.trim() !== '' || resolvedActionIcon !== 'none') && (
          <span
            style={
              usePillCta
                ? { backgroundColor: bgColor, color: '#FFFFFF' }
                : undefined
            }
            className={`inline-flex items-center gap-1 text-xs font-extrabold shrink-0 whitespace-nowrap ${
              usePillCta ? 'px-3 py-1.5 rounded-full shadow-xs' : ''
            }`}
          >
            {resolvedActionLabel.trim() !== '' && <span>{resolvedActionLabel}</span>}
            {resolvedActionIcon === undefined ? (
              <Check className="w-3.5 h-3.5 shrink-0" />
            ) : resolvedActionIcon !== 'none' ? (
              <OrderButtonIcon icon={resolvedActionIcon} className="w-3.5 h-3.5 shrink-0" />
            ) : null}
          </span>
        )}
      </button>
    </div>
  );
}

export function fnbPriceSum(items: { price: string; qty: number }[]): number {
  return items.reduce((sum, it) => sum + parsePriceToNumber(it.price) * it.qty, 0);
}
