import React, { useState } from 'react';
import { Eye, Minus, Play, Plus, ShoppingCart, Wallet } from 'lucide-react';
import {
  BlockContent,
  BlockStyle,
  GlobalCartCheckoutConfig,
  ItemOrderButtonStyle,
  PageTheme,
} from '../types/builder';
import { buildLineClampStyle } from '../utils/universalLayerHelpers';
import { resolveImagePopoutMetrics } from '../utils/popoutHelpers';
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
import {
  type CardActionItemPayload,
  type ResolvedExtraCardActionSpec,
  type ResolvedUnifiedCardButtons,
  resolveUnifiedCardButtons,
} from '../utils/cardActionResolver';
import { UnifiedCardActionBar } from './UnifiedCardActionBar';

interface ShowcaseCardViewProps {
  blockId?: string;
  content: BlockContent;
  theme: PageTheme;
  borderRadius: number;
  blockStyle?: BlockStyle;
  isEditor?: boolean;
  cartCheckout?: GlobalCartCheckoutConfig;
  fallbackWaNumber?: string;
  enableSubLayerClick?: boolean;
  selectedSubLayerId?: string | null;
  onSelectSubLayer?: (subLayerId: string) => void;
  cartQty?: number;
  onAddCart?: () => void;
  onIncCart?: () => void;
  onDecCart?: () => void;
  onCardPrimaryAction?: (payload: {
    item: CardActionItemPayload;
    buttons: ResolvedUnifiedCardButtons;
  }) => void;
  onCardSecondaryAction?: (payload: {
    item: CardActionItemPayload;
    buttons: ResolvedUnifiedCardButtons;
    extraButton?: ResolvedExtraCardActionSpec;
  }) => void;
  buttonStyle?: ItemOrderButtonStyle;
  bodySlot?: React.ReactNode;
  footerSlot?: React.ReactNode;
  unifiedOrder?: string[];
  renderChildById?: (childId: string) => React.ReactNode;
}

export function ShowcaseCardView({
  blockId,
  content,
  theme,
  borderRadius,
  blockStyle,
  isEditor = false,
  cartCheckout,
  fallbackWaNumber,
  enableSubLayerClick = true,
  selectedSubLayerId = null,
  onSelectSubLayer,
  cartQty = 0,
  onAddCart,
  onIncCart,
  onDecCart,
  onCardPrimaryAction,
  onCardSecondaryAction,
  buttonStyle,
  bodySlot,
  footerSlot,
  unifiedOrder,
  renderChildById,
}: ShowcaseCardViewProps) {
  const variant = content.cardVariant ?? 'news_banner';
  const gradFrom = content.cardGradientFrom || '#F59E0B';
  const gradTo = content.cardGradientTo || '#D97706';
  const accent = content.cardAccentColor || theme.accentColor || '#2563EB';
  const textColor = content.cardTextColor || '#FFFFFF';
  const radius = Math.max(0, borderRadius ?? 14);
  const actionUrl = content.cardActionUrl?.trim() || '';
  const hasUniversalAction = Boolean(content.actionType && content.actionType !== 'none');

  const [isWishlisted, setIsWishlisted] = useState(false);
  const [selectedVariant, setSelectedVariant] = useState('');
  const [preQty, setPreQty] = useState(1);

  const peVis = resolveProductElementsVisibility(content, 'showcase_card');
  const peData = resolveProductElementData(
    {
      title: content.cardTitle,
      price: content.cardPrice || content.cardTotalValue,
      description: content.cardSubtitle || content.cardQuote,
      category: content.productElements?.defaults?.category || content.cardHeaderTitle,
      image: content.cardImage,
    },
    content,
    peVis
  );
  const peTypo = resolveProductTypography(blockStyle, content, theme);

  const unifiedButtons = resolveUnifiedCardButtons(
    { id: blockId || 'showcase_card', type: 'showcase_card', content },
    theme,
    cartCheckout,
    { fallbackWaPhone: fallbackWaNumber, itemStyleOverride: buttonStyle }
  );
  const showUnifiedButtons =
    peVis.cta && !content.universalCartEnabled && unifiedButtons.hasVisibleButtons;
  const isUnifiedIconOnly = Boolean(
    unifiedButtons.primary.iconOnly &&
      (!unifiedButtons.secondary.enabled || unifiedButtons.secondary.iconOnly)
  );
  const cardPayload: CardActionItemPayload = {
    id: blockId || 'showcase_card',
    title: (content.cardTitle || 'Produk').trim(),
    price: (content.cardPrice || content.cardTotalValue || '').trim(),
    image: content.cardImage,
    variant: selectedVariant || peData.variants[0] || undefined,
  };
  const triggerPrimaryAction = () => {
    if (isEditor) return;
    if (onCardPrimaryAction) {
      onCardPrimaryAction({ item: cardPayload, buttons: unifiedButtons });
    } else {
      onAddCart?.();
    }
  };
  const triggerSecondaryAction = (extraButton?: ResolvedExtraCardActionSpec) => {
    if (isEditor) return;
    if (onCardSecondaryAction) {
      onCardSecondaryAction({ item: cardPayload, buttons: unifiedButtons, extraButton });
    }
  };
  const renderUnifiedCardBar = (darkSurface = false, extraClass = '', shrinkWrap = false) => {
    if (!showUnifiedButtons) return null;
    return (
      <div
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        className={`${shrinkWrap ? 'inline-flex' : 'w-full'} ${extraClass}`}
      >
        <UnifiedCardActionBar
          buttons={unifiedButtons}
          dense
          darkSurface={darkSurface}
          isEditor={isEditor}
          activeQty={cartQty}
          onPrimaryClick={triggerPrimaryAction}
          onIncQty={onIncCart}
          onDecQty={onDecCart}
          onSecondaryClick={() => triggerSecondaryAction()}
          onExtraButtonClick={(btn) => triggerSecondaryAction(btn)}
        />
      </div>
    );
  };

  const renderPeOverlays = () => (
    <>
      <ProductPromoBadgeOverlay
        vis={peVis}
        data={peData}
        typo={peTypo}
        accentColor={accent}
        position="top-left"
      />
      <ProductWishlistIconOverlay
        vis={peVis}
        isWishlisted={isWishlisted}
        onToggleWishlist={() => setIsWishlisted((v) => !v)}
        position="top-right"
        compact
      />
    </>
  );

  const renderPeSupplement = (
    darkSurface: boolean,
    align: 'left' | 'center' | 'right' = 'left'
  ) => (
    <ProductMetaSupplement
      vis={peVis}
      data={peData}
      typo={peTypo}
      accentColor={accent}
      darkSurface={darkSurface}
      align={peTypo.align ?? align}
      compact
      skip={{
        promoBadge: true,
        wishlist: true,
        description: Boolean(content.cardSubtitle?.trim()),
      }}
      selectedVariant={selectedVariant}
      onSelectVariant={setSelectedVariant}
      quantity={preQty}
      onChangeQuantity={setPreQty}
    />
  );

  const hiddenSet = new Set(content.hiddenSubLayers ?? []);
  const deletedSet = new Set(content.deletedSubLayers ?? []);
  const isHeaderRemoved = deletedSet.has('card_header') || hiddenSet.has('card_header');
  const isMediaRemoved = deletedSet.has('card_media') || hiddenSet.has('card_media') || !peVis.media;
  const hideDefaultContent =
    Boolean(content.cardHideDefaultContent) ||
    deletedSet.has('card_body') ||
    hiddenSet.has('card_body');
  const hideDefaultFooter =
    Boolean(content.cardHideDefaultFooter) ||
    deletedSet.has('card_footer') ||
    hiddenSet.has('card_footer');
  const hasInteractiveSlots = Boolean(bodySlot || footerSlot);

  const subStyles = content.subLayerStyles ?? {};
  const headerSubStyle = subStyles.card_header;
  const mediaSubStyle = subStyles.card_media;
  const bodySubStyle = subStyles.card_body;
  const footerSubStyle = subStyles.card_footer;

  const subSelectProps = (subId: string) =>
    isEditor
      ? {
          'data-canvas-sublayer': subId,
          'data-card-sublayer': subId,
          ...(enableSubLayerClick && onSelectSubLayer
            ? {
                onClick: (e: React.MouseEvent) => {
                  e.stopPropagation();
                  onSelectSubLayer(subId);
                },
              }
            : {}),
        }
      : {};

  const subOutlineClass = (subId: string) =>
    isEditor && selectedSubLayerId === subId
      ? 'ring-2 ring-[#00C98A] ring-offset-1 rounded-md'
      : '';

  const renderCardHeaderBar = (darkSurface = false) => {
    if (isHeaderRemoved) return null;
    const hTitle = content.cardHeaderTitle?.trim();
    const hMore = content.cardMoreLabel?.trim();
    if (!hTitle && !hMore) return null;
    const hUrl = content.cardMoreUrl?.trim() || actionUrl;
    return (
      <div
        {...subSelectProps('card_header')}
        style={{
          backgroundColor:
            headerSubStyle?.backgroundColor && headerSubStyle.backgroundColor !== 'transparent'
              ? headerSubStyle.backgroundColor
              : undefined,
          color: headerSubStyle?.textColor || (darkSurface ? textColor : theme.textColor || '#17243D'),
          fontSize: headerSubStyle?.fontSize ? `${headerSubStyle.fontSize}px` : '12px',
          fontWeight: headerSubStyle?.fontWeightCss ? Number(headerSubStyle.fontWeightCss) : 700,
          fontStyle: headerSubStyle?.fontStyle,
          letterSpacing:
            typeof headerSubStyle?.letterSpacing === 'number'
              ? `${headerSubStyle.letterSpacing}px`
              : undefined,
          paddingTop: headerSubStyle?.paddingTop ?? 8,
          paddingBottom: headerSubStyle?.paddingBottom ?? 6,
          paddingLeft: headerSubStyle?.paddingLeft ?? 12,
          paddingRight: headerSubStyle?.paddingRight ?? 12,
          opacity: typeof headerSubStyle?.opacity === 'number' ? headerSubStyle.opacity / 100 : undefined,
        }}
        className={`w-full flex items-center justify-between gap-2 border-b ${
          darkSurface ? 'border-white/15' : 'border-slate-200/70'
        } ${subOutlineClass('card_header')}`}
      >
        <span className="truncate">{hTitle || 'Header Kartu'}</span>
        {hMore &&
          (!isEditor && hUrl ? (
            <a
              href={hUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: darkSurface ? textColor : accent }}
              className="text-[10.5px] font-semibold shrink-0 hover:underline"
            >
              {hMore}
            </a>
          ) : (
            <span
              style={{ color: darkSurface ? textColor : accent }}
              className="text-[10.5px] font-semibold shrink-0"
            >
              {hMore}
            </span>
          ))}
      </div>
    );
  };

  const zoom =
    typeof content.cardImageZoom === 'number' && Number.isFinite(content.cardImageZoom)
      ? Math.max(50, Math.min(250, content.cardImageZoom))
      : 100;
  const imgFit = content.cardImageFit === 'contain' ? 'contain' : 'cover';
  const imgStyle: React.CSSProperties = {
    width: '100%',
    height: '100%',
    objectFit: imgFit,
    display: 'block',
    transform: zoom !== 100 ? `scale(${zoom / 100})` : undefined,
    transformOrigin: 'center center',
    transition: 'transform 160ms ease',
    opacity: typeof mediaSubStyle?.opacity === 'number' ? mediaSubStyle.opacity / 100 : undefined,
  };

  const titleLines =
    typeof content.cardTitleLines === 'number'
      ? content.cardTitleLines
      : typeof blockStyle?.maxLines === 'number'
      ? blockStyle.maxLines
      : 0;
  const subtitleLines =
    typeof content.cardSubtitleLines === 'number' ? content.cardSubtitleLines : 0;
  const textGap =
    typeof content.cardTextGap === 'number'
      ? content.cardTextGap
      : typeof blockStyle?.paragraphGap === 'number'
      ? blockStyle.paragraphGap
      : 4;
  const lineHeight = content.cardLineHeight ?? blockStyle?.lineHeight ?? 1.28;
  const letterSpacing =
    typeof content.cardLetterSpacing === 'number'
      ? `${content.cardLetterSpacing}px`
      : typeof blockStyle?.letterSpacing === 'number'
      ? `${blockStyle.letterSpacing}px`
      : undefined;
  const minHStyle =
    typeof blockStyle?.minHeight === 'number' && blockStyle.minHeight > 0
      ? `${blockStyle.minHeight}px`
      : undefined;
  const maxHStyle =
    typeof blockStyle?.maxHeight === 'number' && blockStyle.maxHeight > 0
      ? `${blockStyle.maxHeight}px`
      : undefined;

  const wrapLink = (node: React.ReactNode) => {
    if (!isEditor && unifiedButtons.isCardClickMode) {
      return (
        <div
          role="button"
          tabIndex={0}
          onClick={(e) => {
            e.stopPropagation();
            triggerPrimaryAction();
          }}
          className="block cursor-pointer"
        >
          {node}
        </div>
      );
    }
    if (
      !isEditor &&
      !hasUniversalAction &&
      !hasInteractiveSlots &&
      actionUrl &&
      variant !== 'store_card' &&
      variant !== 'popout_product' &&
      variant !== 'activity_post'
    ) {
      return (
        <a
          href={actionUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="block no-underline"
        >
          {node}
        </a>
      );
    }
    return node;
  };

  const renderOptionalFooterStrip = () =>
    !hideDefaultFooter && footerSlot ? (
      <div
        {...subSelectProps('card_footer')}
        style={{
          backgroundColor:
            footerSubStyle?.backgroundColor && footerSubStyle.backgroundColor !== 'transparent'
              ? footerSubStyle.backgroundColor
              : accent,
          color: footerSubStyle?.textColor || textColor,
          opacity: typeof footerSubStyle?.opacity === 'number' ? footerSubStyle.opacity / 100 : undefined,
        }}
        className={`w-full px-3 py-2.5 flex flex-col gap-1.5 ${subOutlineClass('card_footer')}`}
      >
        {footerSlot}
      </div>
    ) : null;

  const bodyTextStyleOverride: React.CSSProperties = {
    ...peTypo.container,
    color: bodySubStyle?.textColor || peTypo.container.color || undefined,
    fontStyle: bodySubStyle?.fontStyle ?? peTypo.container.fontStyle,
    fontWeight: bodySubStyle?.fontWeightCss
      ? Number(bodySubStyle.fontWeightCss)
      : peTypo.container.fontWeight,
    textAlign: bodySubStyle?.align ?? peTypo.container.textAlign,
    textTransform: bodySubStyle?.textTransform ?? peTypo.container.textTransform,
    textDecoration: bodySubStyle?.textDecoration ?? peTypo.container.textDecoration,
    opacity: typeof bodySubStyle?.opacity === 'number' ? bodySubStyle.opacity / 100 : undefined,
  };

  // Unified dynamic order renderer when user has customized cardLayerOrder
  const hasCustomOrder =
    Array.isArray(content.cardLayerOrder) &&
    content.cardLayerOrder.length > 0 &&
    Array.isArray(unifiedOrder) &&
    unifiedOrder.length > 0;

  if (hasCustomOrder) {
    const isDarkSurface =
      variant === 'quote_banner' ||
      variant === 'badge_tile' ||
      variant === 'store_card' ||
      variant === 'popout_product';
    const outerStyle: React.CSSProperties = isDarkSurface
      ? {
          backgroundImage: `linear-gradient(160deg, ${gradFrom} 0%, ${gradTo} 100%)`,
          borderRadius: `${radius}px`,
          color: textColor,
          minHeight: minHStyle,
          maxHeight: maxHStyle,
          letterSpacing,
        }
      : {
          borderRadius: `${radius}px`,
          backgroundColor: theme.cardBg || '#FFFFFF',
          borderColor: variant === 'event_poster' ? accent : theme.borderColor || '#E2E8F0',
          color: theme.textColor || '#17243D',
          minHeight: minHStyle,
          maxHeight: maxHStyle,
          letterSpacing,
        };

    const titleSize = bodySubStyle?.fontSize ?? content.cardTitleSize ?? blockStyle?.fontSize ?? 13;
    const subtitleSize = content.cardSubtitleSize ?? 10.5;
    const mediaHeight = content.cardMediaHeight;
    const mediaRadius = mediaSubStyle?.borderRadius ?? content.cardImageRadius ?? 10;
    const feeItems = content.cardFeeItems ?? [];
    const totalLabel = content.cardTotalLabel?.trim() || 'Total :';
    const totalValue = content.cardTotalValue?.trim() || content.cardPrice?.trim() || '';

    return wrapLink(
      <div
        style={outerStyle}
        className={`relative overflow-hidden shadow-sm flex flex-col ${
          variant === 'event_poster' ? 'border-2' : isDarkSurface ? '' : 'border'
        }`}
      >
        {renderPeOverlays()}
        {unifiedOrder!.map((entryKey) => {
          if (entryKey === 'card_header') {
            return <React.Fragment key={entryKey}>{renderCardHeaderBar(isDarkSurface)}</React.Fragment>;
          }

          if (entryKey === 'card_media') {
            if (isMediaRemoved) return null;
            const gallery = (content.cardGalleryImages ?? []).filter(Boolean).slice(0, 6);
            if (!content.cardImage && gallery.length === 0) return null;
            return (
              <div
                key={entryKey}
                {...subSelectProps('card_media')}
                className={`w-full ${subOutlineClass('card_media')}`}
              >
                {content.cardImage && (
                  <div
                    style={{
                      height: mediaHeight ? `${mediaHeight}px` : undefined,
                      borderRadius: isDarkSurface ? `${mediaRadius}px` : undefined,
                    }}
                    className={`w-full overflow-hidden bg-slate-100/20 ${
                      mediaHeight ? '' : variant === 'event_poster' ? 'aspect-[3/4]' : 'aspect-[16/9]'
                    }`}
                  >
                    <img
                      src={content.cardImage}
                      alt={content.cardTitle || 'Media Kartu'}
                      referrerPolicy="no-referrer"
                      style={imgStyle}
                    />
                  </div>
                )}
                {variant === 'activity_post' && gallery.length > 0 && (
                  <div className="grid grid-cols-3 gap-1.5 px-3 py-2">
                    {gallery.map((imgUrl, idx) => (
                      <div
                        key={`gal_${idx}`}
                        style={{ borderRadius: `${mediaRadius}px` }}
                        className="aspect-square overflow-hidden bg-slate-100"
                      >
                        <img
                          src={imgUrl}
                          alt={`Foto ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          style={imgStyle}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          }

          if (entryKey === 'card_body') {
            if (hideDefaultContent) return null;
            return (
              <div
                key={entryKey}
                {...subSelectProps('card_body')}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: `${Math.max(4, textGap)}px`,
                  ...bodyTextStyleOverride,
                }}
                className={`w-full px-3.5 py-2.5 ${subOutlineClass('card_body')}`}
              >
                {content.cardQuote?.trim() && (
                  <p
                    style={{
                      fontSize: `${Math.max(10, titleSize - 0.5)}px`,
                      lineHeight,
                      ...buildLineClampStyle(titleLines),
                    }}
                    className="font-medium opacity-95"
                  >
                    {content.cardQuote}
                  </p>
                )}
                {peVis.title && content.cardTitle?.trim() && (
                  <div
                    style={{
                      fontSize: `${titleSize}px`,
                      lineHeight,
                      ...buildLineClampStyle(titleLines || 2),
                      ...peTypo.title,
                    }}
                    className="font-extrabold"
                  >
                    {content.cardTitle}
                  </div>
                )}
                {peVis.description && content.cardSubtitle?.trim() && (
                  <div
                    style={{
                      fontSize: `${subtitleSize}px`,
                      lineHeight,
                      ...buildLineClampStyle(subtitleLines || 2),
                      ...peTypo.description,
                    }}
                    className="opacity-85"
                  >
                    {content.cardSubtitle}
                  </div>
                )}
                {peVis.price && content.cardPrice?.trim() && !content.universalCartEnabled && (
                  <div
                    style={peTypo.price}
                    className="text-[12px] font-bold opacity-95 tabular-nums"
                  >
                    {content.cardPrice}
                  </div>
                )}
                {renderPeSupplement(isDarkSurface, 'left')}
                {variant === 'membership_ticket' && feeItems.length > 0 && (
                  <div
                    style={{ display: 'flex', flexDirection: 'column', gap: `${Math.max(3, textGap)}px` }}
                    className="pt-0.5"
                  >
                    {feeItems.map((fee, feeIdx) => (
                      <div
                        key={fee.id}
                        {...subSelectProps(`card_fee_${fee.id || feeIdx}`)}
                        style={{ color: '#0284C7', fontSize: `${subtitleSize}px`, lineHeight }}
                        className={`flex items-center justify-between gap-2 font-semibold ${subOutlineClass(
                          `card_fee_${fee.id || feeIdx}`
                        )}`}
                      >
                        <span className="truncate">{fee.label}</span>
                        <span className="shrink-0 tabular-nums">: {fee.value}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          }

          if (entryKey === 'card_footer') {
            if (hideDefaultFooter) return null;
            if (!totalValue && variant !== 'membership_ticket' && variant !== 'event_poster') return null;
            return (
              <div
                key={entryKey}
                {...subSelectProps('card_footer')}
                style={{
                  backgroundColor:
                    footerSubStyle?.backgroundColor && footerSubStyle.backgroundColor !== 'transparent'
                      ? footerSubStyle.backgroundColor
                      : accent,
                  color: footerSubStyle?.textColor || textColor,
                }}
                className={`w-full px-3.5 py-2.5 flex flex-col gap-1.5 ${subOutlineClass('card_footer')}`}
              >
                {(totalValue || variant === 'membership_ticket') && (
                  <div className="flex items-center justify-center gap-2 font-extrabold text-[13px]">
                    {variant === 'membership_ticket' && <Wallet className="w-4 h-4 shrink-0" />}
                    <span>{totalLabel}</span>
                    <span className="tabular-nums">{totalValue || 'Rp. 500.000,-'}</span>
                  </div>
                )}
              </div>
            );
          }

          if (entryKey.startsWith('child:') && renderChildById) {
            const childId = entryKey.slice('child:'.length);
            const rendered = renderChildById(childId);
            if (!rendered) return null;
            return (
              <div key={entryKey} className="w-full px-3 py-1.5">
                {rendered}
              </div>
            );
          }

          return null;
        })}
        {showUnifiedButtons && (
          <div className="w-full px-3.5 pb-3 pt-1">
            {renderUnifiedCardBar(false)}
          </div>
        )}
      </div>
    );
  }

  if (variant === 'quote_banner') {
    const imgPos = content.cardImagePosition === 'left' ? 'left' : 'right';
    const mediaW = content.cardMediaSize ?? 82;
    const mediaH = content.cardMediaHeight ?? Math.round(mediaW * 1.14);
    const mediaRadius = mediaSubStyle?.borderRadius ?? content.cardImageRadius ?? 10;
    const titleSize = bodySubStyle?.fontSize ?? content.cardTitleSize ?? blockStyle?.fontSize ?? 11.5;
    const subtitleSize = content.cardSubtitleSize ?? 9.5;
    return wrapLink(
      <div
        style={{
          backgroundImage: `linear-gradient(135deg, ${gradFrom}, ${gradTo})`,
          borderRadius: `${radius}px`,
          color: textColor,
          minHeight: minHStyle ?? '118px',
          maxHeight: maxHStyle,
          letterSpacing,
        }}
        className="relative overflow-hidden shadow-sm flex flex-col"
      >
        {renderCardHeaderBar(true)}
        {(!hideDefaultContent || (!isMediaRemoved && content.cardImage)) && (
          <div
            className={`flex items-end justify-between gap-2 px-3.5 pt-3 pb-2.5 flex-1 ${
              imgPos === 'left' ? 'flex-row-reverse text-right' : 'flex-row text-left'
            }`}
          >
            {!hideDefaultContent && (
              <div
                {...subSelectProps('card_body')}
                className={`flex-1 min-w-0 flex flex-col justify-between z-10 ${subOutlineClass('card_body')}`}
                style={{ gap: `${Math.max(4, textGap)}px`, ...bodyTextStyleOverride }}
              >
                {content.cardQuote?.trim() && (
                  <p
                    style={{
                      fontSize: `${Math.max(10, titleSize - 0.5)}px`,
                      lineHeight,
                      ...buildLineClampStyle(titleLines),
                    }}
                    className="font-medium opacity-95"
                  >
                    {content.cardQuote}
                  </p>
                )}
                <div style={{ display: 'flex', flexDirection: 'column', gap: `${Math.max(1, textGap / 2)}px` }}>
                  {content.cardTitle?.trim() && (
                    <div
                      style={{
                        fontSize: `${titleSize}px`,
                        lineHeight,
                        ...buildLineClampStyle(titleLines || 2),
                      }}
                      className="font-extrabold"
                    >
                      {content.cardTitle}
                    </div>
                  )}
                  {content.cardSubtitle?.trim() && (
                    <div
                      style={{
                        fontSize: `${subtitleSize}px`,
                        lineHeight,
                        ...buildLineClampStyle(subtitleLines || 2),
                      }}
                      className="opacity-90"
                    >
                      {content.cardSubtitle}
                    </div>
                  )}
                </div>
              </div>
            )}
            {!isMediaRemoved && content.cardImage && (
              <div
                {...subSelectProps('card_media')}
                style={{
                  width: `${mediaW}px`,
                  height: `${mediaH}px`,
                  borderRadius: `${mediaRadius}px`,
                }}
                className={`shrink-0 overflow-hidden bg-white/15 border border-white/20 self-end ${subOutlineClass('card_media')}`}
              >
                <img
                  src={content.cardImage}
                  alt={content.cardTitle || 'Tokoh'}
                  referrerPolicy="no-referrer"
                  style={{ ...imgStyle, objectPosition: 'top center' }}
                />
              </div>
            )}
          </div>
        )}
        {bodySlot && <div className="w-full px-3 py-2">{bodySlot}</div>}
        {renderOptionalFooterStrip()}
      </div>
    );
  }

  if (variant === 'news_banner') {
    const mediaHeight = content.cardMediaHeight;
    const titleSize = bodySubStyle?.fontSize ?? content.cardTitleSize ?? blockStyle?.fontSize ?? 12;
    const subtitleSize = content.cardSubtitleSize ?? 10;
    return wrapLink(
      <div
        style={{
          borderRadius: `${radius}px`,
          minHeight: minHStyle,
          maxHeight: maxHStyle,
          letterSpacing,
        }}
        className="relative overflow-hidden bg-white shadow-sm flex flex-col"
      >
        {renderCardHeaderBar(false)}
        {(!isMediaRemoved || !hideDefaultContent) && (
          <div
            style={{ height: mediaHeight ? `${mediaHeight}px` : undefined }}
            className={`relative overflow-hidden bg-slate-200 ${
              isMediaRemoved ? 'min-h-[72px]' : mediaHeight ? '' : 'aspect-[16/9]'
            }`}
          >
            {!isMediaRemoved && content.cardImage && (
              <div
                {...subSelectProps('card_media')}
                className={`w-full h-full ${subOutlineClass('card_media')}`}
              >
                <img
                  src={content.cardImage}
                  alt={content.cardTitle || 'Berita'}
                  referrerPolicy="no-referrer"
                  style={imgStyle}
                />
              </div>
            )}
            {!hideDefaultContent && (
              <div
                {...subSelectProps('card_body')}
                style={{
                  backgroundImage: `linear-gradient(180deg, rgba(0,0,0,0) 0%, ${accent}EE 62%, ${accent} 100%)`,
                  color: bodySubStyle?.textColor || textColor,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: `${textGap}px`,
                  ...bodyTextStyleOverride,
                }}
                className={`${isMediaRemoved ? 'relative py-3' : 'absolute inset-x-0 bottom-0 py-2 pt-5'} px-3 text-center ${subOutlineClass('card_body')}`}
              >
                <div
                  style={{
                    fontSize: `${titleSize}px`,
                    lineHeight,
                    ...buildLineClampStyle(titleLines || 2),
                  }}
                  className="font-bold drop-shadow-sm"
                >
                  {content.cardTitle || 'Judul Informasi'}
                </div>
                {content.cardSubtitle?.trim() && (
                  <div
                    style={{
                      fontSize: `${subtitleSize}px`,
                      lineHeight,
                      ...buildLineClampStyle(subtitleLines || 2),
                    }}
                    className="opacity-90"
                  >
                    {content.cardSubtitle}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
        {bodySlot && <div className="w-full p-2.5 bg-white text-[#17243D]">{bodySlot}</div>}
        {renderOptionalFooterStrip()}
      </div>
    );
  }

  if (variant === 'event_poster') {
    const mediaHeight = content.cardMediaHeight;
    const titleSize = bodySubStyle?.fontSize ?? content.cardTitleSize ?? blockStyle?.fontSize ?? 11;
    const subtitleSize = content.cardSubtitleSize ?? 9.5;
    const trimmedTitle = (content.cardTitle ?? '').trim();
    const trimmedSubtitle = (content.cardSubtitle ?? '').trim();
    const hasDefaultFooterText =
      !hideDefaultFooter && !hideDefaultContent && Boolean(trimmedTitle || trimmedSubtitle);
    return wrapLink(
      <div
        style={{
          borderRadius: `${radius}px`,
          borderColor: accent,
          minHeight: minHStyle,
          maxHeight: maxHStyle,
          letterSpacing,
        }}
        className="overflow-hidden border-2 bg-white shadow-sm flex flex-col"
      >
        {renderCardHeaderBar(false)}
        {!isMediaRemoved && content.cardImage && (
          <div
            {...subSelectProps('card_media')}
            style={{ height: mediaHeight ? `${mediaHeight}px` : undefined }}
            className={`w-full bg-slate-100 overflow-hidden ${mediaHeight ? '' : 'aspect-[3/4]'} ${subOutlineClass('card_media')}`}
          >
            <img
              src={content.cardImage}
              alt={trimmedTitle || 'Poster Event'}
              referrerPolicy="no-referrer"
              style={imgStyle}
            />
          </div>
        )}
        {bodySlot && <div className="w-full p-2.5 bg-white text-[#17243D]">{bodySlot}</div>}
        {(hasDefaultFooterText || footerSlot) && (
          <div
            {...subSelectProps('card_footer')}
            style={{
              backgroundColor:
                footerSubStyle?.backgroundColor && footerSubStyle.backgroundColor !== 'transparent'
                  ? footerSubStyle.backgroundColor
                  : accent,
              color: footerSubStyle?.textColor || textColor,
              display: 'flex',
              flexDirection: 'column',
              gap: `${textGap}px`,
            }}
            className={`px-2 py-2 text-center ${subOutlineClass('card_footer')}`}
          >
            {hasDefaultFooterText && (
              <div {...subSelectProps('card_body')} style={bodyTextStyleOverride} className={subOutlineClass('card_body')}>
                {trimmedTitle && (
                  <div
                    style={{
                      fontSize: `${titleSize}px`,
                      lineHeight,
                      ...buildLineClampStyle(titleLines || 2),
                    }}
                    className="font-bold"
                  >
                    {trimmedTitle}
                  </div>
                )}
                {trimmedSubtitle && (
                  <div
                    style={{
                      fontSize: `${subtitleSize}px`,
                      lineHeight,
                      ...buildLineClampStyle(subtitleLines || 2),
                    }}
                    className="opacity-90"
                  >
                    {trimmedSubtitle}
                  </div>
                )}
              </div>
            )}
            {footerSlot}
          </div>
        )}
      </div>
    );
  }

  if (variant === 'badge_tile') {
    const boxSize = content.cardMediaSize ?? 52;
    const boxRadius = content.cardImageRadius ?? 12;
    const titleSize = content.cardTitleSize ?? blockStyle?.fontSize ?? 11.5;
    const subtitleSize = content.cardSubtitleSize ?? 9.5;
    return wrapLink(
      <div
        style={{
          backgroundImage: `linear-gradient(180deg, ${gradFrom} 0%, ${gradTo} 100%)`,
          borderRadius: `${radius}px`,
          color: textColor,
          minHeight: minHStyle ?? '124px',
          maxHeight: maxHStyle,
          gap: `${Math.max(4, textGap + 2)}px`,
          letterSpacing,
        }}
        className="overflow-hidden flex flex-col shadow-sm"
      >
        <div
          style={{ gap: `${Math.max(4, textGap + 2)}px` }}
          className="px-2.5 py-3 flex flex-col items-center justify-between text-center flex-1"
        >
          {renderCardHeaderBar(true)}
          {!isMediaRemoved && content.cardImage && (
            <div
              {...subSelectProps('card_media')}
              style={{
                width: `${boxSize}px`,
                height: `${boxSize}px`,
                borderRadius: `${mediaSubStyle?.borderRadius ?? boxRadius}px`,
              }}
              className={`overflow-hidden bg-white/15 border border-white/25 flex items-center justify-center shrink-0 ${subOutlineClass('card_media')}`}
            >
              <img
                src={content.cardImage}
                alt={content.cardTitle || 'Badge'}
                referrerPolicy="no-referrer"
                style={imgStyle}
              />
            </div>
          )}
          {!hideDefaultContent && (
            <div
              {...subSelectProps('card_body')}
              className={`w-full flex flex-col items-center ${subOutlineClass('card_body')}`}
              style={{ gap: `${textGap}px`, ...bodyTextStyleOverride }}
            >
              <div
                style={{
                  fontSize: `${bodySubStyle?.fontSize ?? titleSize}px`,
                  lineHeight,
                  ...buildLineClampStyle(titleLines),
                }}
                className="font-bold whitespace-pre-line"
              >
                {content.cardTitle || 'Sertifikasi'}
              </div>
              {content.cardSubtitle?.trim() && (
                <div
                  style={{
                    fontSize: `${subtitleSize}px`,
                    lineHeight,
                    ...buildLineClampStyle(subtitleLines || 2),
                  }}
                  className="opacity-90 whitespace-pre-line"
                >
                  {content.cardSubtitle}
                </div>
              )}
            </div>
          )}
          {bodySlot && <div className="w-full">{bodySlot}</div>}
        </div>
        {renderOptionalFooterStrip()}
      </div>
    );
  }

  if (variant === 'store_card') {
    const cartEnabled = Boolean(content.cardEnableCart) && !content.universalCartEnabled;
    const boxSize = content.cardMediaSize ?? 68;
    const boxRadius = content.cardImageRadius ?? 12;
    const titleSize = content.cardTitleSize ?? blockStyle?.fontSize ?? 13;
    const subtitleSize = content.cardSubtitleSize ?? 10.5;
    return (
      <div
        style={{
          backgroundImage: `linear-gradient(180deg, ${gradFrom} 0%, ${gradTo} 100%)`,
          borderRadius: `${radius}px`,
          color: textColor,
          minHeight: minHStyle ?? '168px',
          maxHeight: maxHStyle,
          letterSpacing,
          ...peTypo.container,
        }}
        className="relative overflow-hidden flex flex-col shadow-sm"
      >
        {renderPeOverlays()}
        {renderCardHeaderBar(true)}
        <div className="px-2.5 pt-3 pb-3 flex flex-col items-center text-center justify-between gap-2 flex-1">
          {!isMediaRemoved && content.cardImage && (
            <div
              {...subSelectProps('card_media')}
              style={{
                width: `${boxSize}px`,
                height: `${boxSize}px`,
                borderRadius: `${mediaSubStyle?.borderRadius ?? boxRadius}px`,
              }}
              className={`mt-2 overflow-hidden bg-white/15 border border-white/25 shadow-sm flex items-center justify-center shrink-0 ${subOutlineClass('card_media')}`}
            >
              <img
                src={content.cardImage}
                alt={content.cardTitle || 'Produk'}
                referrerPolicy="no-referrer"
                style={imgStyle}
              />
            </div>
          )}
          {!hideDefaultContent && (
            <>
              {content.cardShowPlayIcon !== false && !peVis.wishlist && (
                <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-white/30 backdrop-blur-sm flex items-center justify-center text-white">
                  <Play className="w-2.5 h-2.5 fill-current ml-0.5" />
                </span>
              )}
              <div
                {...subSelectProps('card_body')}
                className={`w-full flex flex-col items-center ${subOutlineClass('card_body')}`}
                style={{ gap: `${textGap}px`, ...bodyTextStyleOverride }}
              >
                {peVis.title && (
                  <div
                    style={{
                      fontSize: `${bodySubStyle?.fontSize ?? titleSize}px`,
                      lineHeight,
                      ...buildLineClampStyle(titleLines || 2),
                      ...peTypo.title,
                    }}
                    className="font-extrabold w-full"
                  >
                    {content.cardTitle || 'Nama Produk'}
                  </div>
                )}
                {peVis.description && content.cardSubtitle?.trim() && (
                  <div
                    style={{
                      fontSize: `${subtitleSize}px`,
                      lineHeight,
                      ...buildLineClampStyle(subtitleLines || 2),
                      ...peTypo.description,
                    }}
                    className="opacity-85 w-full"
                  >
                    {content.cardSubtitle}
                  </div>
                )}
                {peVis.price && content.cardPrice?.trim() && !content.universalCartEnabled && (
                  <div
                    style={peTypo.price}
                    className="text-[11px] font-semibold opacity-95 tabular-nums"
                  >
                    {content.cardPrice}
                  </div>
                )}
                {renderPeSupplement(true, 'center')}
              </div>

              {(!unifiedButtons.buttonPosition ||
                unifiedButtons.buttonPosition.startsWith('bottom-')) &&
                renderUnifiedCardBar(true, 'pt-1')}
            </>
          )}
          {bodySlot && <div className="w-full">{bodySlot}</div>}
          {showUnifiedButtons &&
            unifiedButtons.buttonPosition &&
            !unifiedButtons.buttonPosition.startsWith('bottom-') && (
              <div
                className={
                  unifiedButtons.buttonPosition === 'top-left'
                    ? 'absolute top-2 left-2 z-30'
                    : unifiedButtons.buttonPosition === 'top-center'
                    ? 'absolute top-2 left-1/2 -translate-x-1/2 z-30'
                    : unifiedButtons.buttonPosition === 'top-right'
                    ? 'absolute top-2 right-2 z-30'
                    : unifiedButtons.buttonPosition === 'middle-left'
                    ? 'absolute top-1/2 left-2 -translate-y-1/2 z-30'
                    : unifiedButtons.buttonPosition === 'middle-right'
                    ? 'absolute top-1/2 right-2 -translate-y-1/2 z-30'
                    : 'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-30'
                }
              >
                {renderUnifiedCardBar(true, '', true)}
              </div>
            )}
        </div>
        {renderOptionalFooterStrip()}
      </div>
    );
  }

  if (variant === 'popout_product') {
    const cartPos = unifiedButtons.buttonPosition ?? content.cardPopoutCartPosition ?? 'bottom-left';
    const isTopLeftOrCenterOverlay =
      showUnifiedButtons && (cartPos === 'top-left' || cartPos === 'top-center');
    const isOverlayPosition =
      cartPos !== 'bottom-left' && cartPos !== 'bottom-center';
    const getPopoutPosClass = () => {
      switch (cartPos) {
        case 'top-left':
          return 'absolute top-2.5 left-2.5 z-35';
        case 'top-center':
          return 'absolute top-2.5 left-1/2 -translate-x-1/2 z-35';
        case 'top-right':
          return 'absolute top-2.5 right-2.5 z-35';
        case 'middle-left':
          return 'absolute top-1/2 left-2.5 -translate-y-1/2 z-35';
        case 'middle-center':
          return 'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-35';
        case 'middle-right':
          return 'absolute top-1/2 right-2.5 -translate-y-1/2 z-35';
        case 'bottom-right':
          return 'absolute bottom-2.5 right-2.5 z-35';
        case 'bottom-center':
          return isUnifiedIconOnly
            ? 'relative mt-auto pt-2 z-35 self-center'
            : 'relative mt-auto pt-3 z-35 self-center w-full max-w-[180px]';
        case 'bottom-left':
        default:
          return isUnifiedIconOnly
            ? 'relative mt-auto pt-2 z-35 self-start'
            : 'relative mt-auto pt-3 z-35 self-start w-full max-w-[168px]';
      }
    };
    const showAccentLine = content.cardPopoutAccentLine !== false;
    const mediaW = Math.max(88, Math.min(240, content.cardMediaSize ?? 150));
    const titleSize = content.cardTitleSize ?? blockStyle?.fontSize ?? 15.5;
    const priceSize = content.cardPriceSize ?? content.cardSubtitleSize ?? 12;
    const subtitleSize = content.cardSubtitleSize ?? 10.5;
    const resolveCardTextStyle = (
      mode: 'normal' | 'bold' | 'italic' | 'bold_italic' | undefined,
      fallbackWeight: number
    ): { fontWeight: number; fontStyle: 'normal' | 'italic' } => {
      if (mode === 'normal') return { fontWeight: 400, fontStyle: 'normal' };
      if (mode === 'bold') return { fontWeight: fallbackWeight >= 800 ? 800 : 700, fontStyle: 'normal' };
      if (mode === 'italic') return { fontWeight: 400, fontStyle: 'italic' };
      if (mode === 'bold_italic') return { fontWeight: fallbackWeight >= 800 ? 800 : 700, fontStyle: 'italic' };
      return { fontWeight: fallbackWeight, fontStyle: 'normal' };
    };
    const titleTypo = resolveCardTextStyle(content.cardTitleStyle, 800);
    const priceTypo = resolveCardTextStyle(content.cardPriceStyle, 600);
    const subtitleTypo = resolveCardTextStyle(content.cardSubtitleStyle, 400);
    const pop = resolveImagePopoutMetrics(content, {
      offsetX: 16,
      offsetY: 10,
      rotate: -24,
      scale: 108,
      dropShadowEnabled: true,
      dropShadowX: 8,
      dropShadowY: 18,
      dropShadowBlur: 20,
      dropShadowColor: 'rgba(15, 23, 42, 0.35)',
      hoverFloat3D: true,
      popoutEnabled: true,
    });
    const cardSurfaceStyle: React.CSSProperties = {
      backgroundImage: `linear-gradient(160deg, ${gradFrom} 0%, ${gradTo} 100%)`,
      borderRadius: `${radius}px`,
      color: textColor,
      minHeight: minHStyle ?? '208px',
      maxHeight: maxHStyle,
      letterSpacing,
      overflow: 'visible',
      boxShadow: '0 14px 26px -12px rgba(15, 23, 42, 0.24)',
    };
    const imgVarsStyle = {
      '--pop-x': `${pop.offsetX}px`,
      '--pop-y': `${pop.offsetY}px`,
      '--pop-rot': `${pop.rotate}deg`,
      '--pop-scale': `${pop.scale}`,
      '--pop-shadow': pop.dropShadowCss,
      '--pop-shadow-hover': pop.hoverDropShadowCss,
    } as React.CSSProperties;

    const cardNode = (
      <div className="relative pr-3.5 pb-2.5 overflow-visible">
        <div
          style={{ ...cardSurfaceStyle, ...peTypo.container }}
          className={`lynk-popout-card ${pop.hoverFloat3D ? 'has-float-3d' : ''} relative flex flex-col justify-between`}
        >
          {renderPeOverlays()}
          {renderCardHeaderBar(true)}

          <div
            className={`relative px-3.5 pb-3 flex flex-col justify-between flex-1 ${
              isTopLeftOrCenterOverlay ? 'pt-12' : 'pt-3.5'
            }`}
          >
            {!hideDefaultContent && (
              <div
                {...subSelectProps('card_body')}
                className={`relative z-10 w-full flex flex-col items-start text-left ${subOutlineClass('card_body')}`}
                style={{ gap: `${Math.max(2, textGap)}px`, ...bodyTextStyleOverride }}
              >
                {peVis.title && (
                  <div
                    style={{
                      fontSize: `${content.cardTitleSize ?? bodySubStyle?.fontSize ?? titleSize}px`,
                      fontWeight: titleTypo.fontWeight,
                      fontStyle: titleTypo.fontStyle,
                      lineHeight: lineHeight || 1.18,
                      ...buildLineClampStyle(titleLines || 2),
                      ...peTypo.title,
                    }}
                    className="tracking-tight w-full pr-6"
                  >
                    {content.cardTitle || 'Produk Pilihan'}
                  </div>
                )}

                {peVis.price && content.cardPrice?.trim() && !content.universalCartEnabled && (
                  <div
                    style={{
                      fontSize: `${priceSize}px`,
                      fontWeight: priceTypo.fontWeight,
                      fontStyle: priceTypo.fontStyle,
                      ...peTypo.price,
                    }}
                    className="opacity-85 tabular-nums"
                  >
                    {content.cardPrice}
                  </div>
                )}

                {peVis.description && content.cardSubtitle?.trim() && (
                  <div
                    style={{
                      fontSize: `${subtitleSize}px`,
                      fontWeight: subtitleTypo.fontWeight,
                      fontStyle: subtitleTypo.fontStyle,
                      lineHeight,
                      ...buildLineClampStyle(subtitleLines || 2),
                      ...peTypo.description,
                    }}
                    className="opacity-80 max-w-[78%]"
                  >
                    {content.cardSubtitle}
                  </div>
                )}

                <div className="max-w-[78%] w-full">
                  {renderPeSupplement(true, 'left')}
                </div>

                {showAccentLine && (
                  <span
                    aria-hidden="true"
                    className="block mt-2 w-[1.5px] h-11 rounded-full"
                    style={{ backgroundColor: textColor, opacity: 0.28 }}
                  />
                )}
              </div>
            )}

            {bodySlot && <div className="w-full relative z-20 mt-2">{bodySlot}</div>}

            {showUnifiedButtons && (
              <div className={getPopoutPosClass()}>
                {renderUnifiedCardBar(true, '', isOverlayPosition || isUnifiedIconOnly)}
              </div>
            )}
          </div>

          {/* Floating Pop-Out PNG Image */}
          {!isMediaRemoved && content.cardImage && (
            <div
              {...subSelectProps('card_media')}
              style={{
                width: `${mediaW}px`,
                height: `${Math.round(mediaW * 0.78)}px`,
              }}
              className={`absolute right-0 bottom-0 z-20 flex items-center justify-center overflow-visible ${
                isEditor ? 'cursor-pointer' : 'pointer-events-none'
              } ${subOutlineClass('card_media')}`}
            >
              <img
                src={content.cardImage}
                alt={content.cardTitle || 'Produk 3D'}
                referrerPolicy="no-referrer"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: content.cardImageFit ?? 'contain',
                  display: 'block',
                  opacity:
                    typeof mediaSubStyle?.opacity === 'number'
                      ? mediaSubStyle.opacity / 100
                      : undefined,
                  ...imgVarsStyle,
                }}
                className="lynk-popout-card-img select-none"
              />
            </div>
          )}

          {renderOptionalFooterStrip()}
        </div>
      </div>
    );

    if (!isEditor && !hasUniversalAction && !hasInteractiveSlots && actionUrl) {
      return (
        <a
          href={actionUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="block no-underline"
        >
          {cardNode}
        </a>
      );
    }
    return cardNode;
  }

  if (variant === 'activity_post') {
    const gallery = (content.cardGalleryImages ?? []).filter(Boolean).slice(0, 6);
    const moreLabel = content.cardMoreLabel?.trim() || 'Selengkapnya';
    const moreUrl = content.cardMoreUrl?.trim() || actionUrl;
    const avatarSize = content.cardMediaSize ?? 40;
    const titleSize = content.cardTitleSize ?? blockStyle?.fontSize ?? 13;
    const subtitleSize = content.cardSubtitleSize ?? 11;
    const galleryRadius = content.cardImageRadius ?? 8;
    return (
      <div
        style={{
          borderRadius: `${radius}px`,
          backgroundColor: theme.cardBg || '#FFFFFF',
          borderColor: theme.borderColor || '#E2E8F0',
          color: theme.textColor || '#1E293B',
          minHeight: minHStyle,
          maxHeight: maxHStyle,
          letterSpacing,
        }}
        className="border overflow-hidden shadow-sm text-left flex flex-col"
      >
        {renderCardHeaderBar(false)}
        <div className="p-3 space-y-2.5">
          {!hideDefaultContent && (
            <>
              <div
                {...subSelectProps('card_body')}
                style={bodyTextStyleOverride}
                className={`flex items-center gap-2.5 ${subOutlineClass('card_body')}`}
              >
                {!isMediaRemoved && content.cardImage && (
                  <div
                    {...subSelectProps('card_media')}
                    style={{ width: `${avatarSize}px`, height: `${avatarSize}px` }}
                    className={`rounded-full overflow-hidden shrink-0 border border-slate-200 ${subOutlineClass('card_media')}`}
                  >
                    <img
                      src={content.cardImage}
                      alt={content.cardTitle || 'Profil'}
                      referrerPolicy="no-referrer"
                      style={imgStyle}
                    />
                  </div>
                )}
                <div className="min-w-0 flex-1 flex flex-col" style={{ gap: `${textGap}px` }}>
                  <div
                    style={{
                      fontSize: `${bodySubStyle?.fontSize ?? titleSize}px`,
                      lineHeight,
                      ...buildLineClampStyle(titleLines || 2),
                    }}
                    className="font-extrabold"
                  >
                    {content.cardTitle || 'Nama Pengurus'}
                  </div>
                  {content.cardSubtitle?.trim() && (
                    <div
                      style={{
                        fontSize: `${subtitleSize}px`,
                        lineHeight,
                        ...buildLineClampStyle(subtitleLines || 2),
                      }}
                      className="opacity-70"
                    >
                      {content.cardSubtitle}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 text-[11px] opacity-75">
                <span className="font-medium truncate">
                  {content.cardQuote?.trim() || content.cardHeaderTitle?.trim() || 'Judul Kegiatan'}
                </span>
                {content.cardDate?.trim() && (
                  <span className="shrink-0 tabular-nums">{content.cardDate}</span>
                )}
              </div>

              {!isMediaRemoved && gallery.length > 0 && (
                <div
                  {...subSelectProps('card_media')}
                  className={`grid grid-cols-3 gap-1.5 ${subOutlineClass('card_media')}`}
                >
                  {gallery.map((imgUrl, idx) => (
                    <div
                      key={`gal_${idx}`}
                      style={{
                        borderRadius: `${mediaSubStyle?.borderRadius ?? galleryRadius}px`,
                        height: content.cardMediaHeight ? `${content.cardMediaHeight}px` : undefined,
                      }}
                      className={`${content.cardMediaHeight ? '' : 'aspect-square'} overflow-hidden bg-slate-100`}
                    >
                      <img
                        src={imgUrl}
                        alt={`Foto ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        style={imgStyle}
                      />
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between pt-1 text-[11px]">
                {!isEditor && !hasUniversalAction && moreUrl ? (
                  <a
                    href={moreUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: accent }}
                    className="font-semibold hover:underline"
                  >
                    {moreLabel}
                  </a>
                ) : (
                  <span style={{ color: accent }} className="font-semibold">
                    {moreLabel}
                  </span>
                )}
                {content.cardViews?.trim() && (
                  <span className="inline-flex items-center gap-1 opacity-65 tabular-nums">
                    <Eye className="w-3.5 h-3.5" />
                    <span>{content.cardViews}</span>
                  </span>
                )}
              </div>
            </>
          )}
          {bodySlot && <div className="w-full">{bodySlot}</div>}
        </div>
        {renderOptionalFooterStrip()}
      </div>
    );
  }

  // membership_ticket (Dual-Zone Composable Card: Bagian Atas Putih + Bagian Bawah Strip Warna)
  const feeItems = content.cardFeeItems ?? [];
  const totalLabel = content.cardTotalLabel?.trim() || 'Total :';
  const totalValue = content.cardTotalValue?.trim() || content.cardPrice?.trim() || 'Rp. 500.000,-';
  const titleSize = content.cardTitleSize ?? blockStyle?.fontSize ?? 13.5;
  const subtitleSize = content.cardSubtitleSize ?? 11.5;
  return wrapLink(
    <div
      style={{
        borderRadius: `${radius}px`,
        minHeight: minHStyle,
        maxHeight: maxHStyle,
        letterSpacing,
      }}
      className="relative overflow-hidden bg-white border border-slate-200 shadow-sm text-left"
    >
      {renderCardHeaderBar(false)}
      {/* Zona Atas (Putih): Konten Bawaan (Opsional) + Drop-Zone Komponen Bebas */}
      <div
        className="px-3.5 pt-3.5 pb-4"
        style={{ display: 'flex', flexDirection: 'column', gap: `${Math.max(6, textGap)}px` }}
      >
        {!hideDefaultContent && (
          <div
            {...subSelectProps('card_body')}
            style={{ display: 'flex', flexDirection: 'column', gap: `${Math.max(6, textGap)}px`, ...bodyTextStyleOverride }}
            className={subOutlineClass('card_body')}
          >
            <div
              style={{
                color: bodySubStyle?.textColor || '#0284C7',
                fontSize: `${bodySubStyle?.fontSize ?? titleSize}px`,
                lineHeight,
                ...buildLineClampStyle(titleLines),
              }}
              className="text-center font-extrabold"
            >
              {content.cardTitle || 'Anggota Pratama'}
            </div>
            {content.cardSubtitle?.trim() && (
              <div
                style={{
                  color: '#475569',
                  fontSize: `${Math.max(10, subtitleSize - 1)}px`,
                  lineHeight,
                  ...buildLineClampStyle(subtitleLines),
                }}
                className="text-center"
              >
                {content.cardSubtitle}
              </div>
            )}
            {feeItems.length > 0 && (
              <div
                style={{ display: 'flex', flexDirection: 'column', gap: `${Math.max(3, textGap)}px` }}
                className="pt-0.5"
              >
                {feeItems.map((fee, feeIdx) => (
                  <div
                    key={fee.id}
                    {...subSelectProps(`card_fee_${fee.id || feeIdx}`)}
                    style={{ color: '#0284C7', fontSize: `${subtitleSize}px`, lineHeight }}
                    className={`flex items-center justify-between gap-2 font-semibold ${subOutlineClass(
                      `card_fee_${fee.id || feeIdx}`
                    )}`}
                  >
                    <span className="truncate">{fee.label}</span>
                    <span className="shrink-0 tabular-nums">: {fee.value}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        {bodySlot}
      </div>

      {/* Perforated ticket notches + Zona Bawah Strip Warna (Total Bawaan Opsional + Drop-Zone Aksi/Keranjang/Tombol/Icon) */}
      {(!hideDefaultFooter || footerSlot) && (
        <div className="relative">
          <span
            aria-hidden="true"
            className="absolute -left-2.5 -top-2.5 w-5 h-5 rounded-full bg-slate-100 border border-slate-200 z-10 pointer-events-none"
          />
          <span
            aria-hidden="true"
            className="absolute -right-2.5 -top-2.5 w-5 h-5 rounded-full bg-slate-100 border border-slate-200 z-10 pointer-events-none"
          />
          <div
            {...subSelectProps('card_footer')}
            style={{
              backgroundColor:
                footerSubStyle?.backgroundColor && footerSubStyle.backgroundColor !== 'transparent'
                  ? footerSubStyle.backgroundColor
                  : accent,
              color: footerSubStyle?.textColor || textColor,
            }}
            className={`px-3.5 py-3 flex flex-col gap-2 ${subOutlineClass('card_footer')}`}
          >
            {!hideDefaultFooter && (
              <div className="flex items-center justify-center gap-2 font-extrabold text-[13.5px]">
                <Wallet className="w-4 h-4 shrink-0" />
                <span>{totalLabel}</span>
                <span className="tabular-nums">{totalValue}</span>
              </div>
            )}
            {footerSlot}
          </div>
        </div>
      )}
    </div>
  );
}
