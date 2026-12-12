import type {
  AdvanceOptions,
  BlockStyle,
  BuilderBlock,
  BuilderProject,
  CatalogCustomerField,
  CatalogProductType,
  CatalogShippingOptionConfig,
  GlobalCartCheckoutConfig,
  OrderButtonIconId,
  PageTheme,
  ShadowPreset,
  WhatsappCenterConfig,
  WhatsappCheckoutFormatConfig,
} from '../types/builder.ts';
import { renderButtonIconSvgString, resolveButtonIcon } from './buttonIcons.ts';
import { renderCategoryLineIconSvgHtml } from './categoryIcons.ts';
import { SOCIAL_PLATFORMS, resolveSocialMetrics } from './socialIcons.ts';
import {
  type VideoEmbedPlatform,
  extractInstagramInfo,
  extractTikTokId,
  extractYouTubeId,
  isDirectVideoUrl,
  isValidFacebookVideoUrl,
  isValidInstagramVideoUrl,
  isValidTikTokUrl,
  normalizeFacebookVideoUrl,
} from './videoHelpers.ts';
import { sanitizeExternalUrl } from './urlHelpers.ts';
import {
  resolveFnbItemImageGeometry,
  resolveOrderedFnbEntries,
} from './fnbHelpers.ts';
import {
  buildIndicatorContainerInlineCss,
  renderExportSlideIndicatorInnerHtml,
  resolveSlideIndicator,
  serializeSlideIndicatorAttrs,
} from './slideIndicatorStyle.ts';
import {
  GOSEND_DEFAULT_CHECKLISTS,
  buildTrainingWhatsappUrl,
  formatRupiah,
  normalizeWhatsappNumber,
  resolveCartButtonMetrics,
  resolveCatalogCustomerFields,
  resolveCatalogShippingOptions,
  resolveTrainingFormFields,
} from './cartHelpers.ts';
import { resolveProjectAds, resolveProjectPublishing } from './publishingHelpers.ts';
import { formatRichHtmlWithSpacing } from './richTextHelpers.ts';
import { resolveBottomNavbar, resolveNavbarMetrics } from '../data/presets.ts';
import { resolveCssFontFamily } from './fontHelpers.ts';
import { buildLinearGradientCss } from './gradientHelpers.ts';
import { sanitizeCssColor } from './htmlSanitizer.ts';
import {
  buildAdminCtaWhatsappUrl,
  buildLineClampCss,
  resolveBlockAction,
  resolveUniversalCartMeta,
  supportsUniversalCart,
} from './universalLayerHelpers.ts';
import { buildSectionDInlineCss } from './blockStyleCss.ts';
import { resolveFieldRequiredRule } from './formValidation.ts';
import { blockHasPopoutVisual, resolveImagePopoutMetrics } from './popoutHelpers.ts';
import { getBlockPrimaryItems, MULTI_ITEM_CONTENT_KEYS } from './treeHelpers.ts';
import { buildWaMeUrl, resolveWhatsappDispatch } from './whatsappBuilder.ts';
import {
  resolveBlockOrderButton,
  resolveButtonContrastText,
  resolveItemButtonStyle,
  resolveItemOrderButton,
  resolveItemWaContact,
} from './cartCheckoutCenter.ts';
import {
  buildDirectWaOrderMessage,
  isBlockAnyOrderButtonEnabled,
  resolveCenterDefaultButtonStyle,
  resolveStandaloneToolButtonStyle,
  resolveUnifiedCardButtons,
  type ResolvedExtraCardActionSpec,
} from './cardActionResolver.ts';
import {
  applyMergedHeaderContrastToBlock,
  findPrimaryMergedCardMatch,
  getStandardFooterTools,
  hasBlockSectionHeader,
  hasUnifiedBlockCardChrome,
  isContainerMergingInnerCard,
  isInnerCardBgMerged,
  isMergedContainerHeaderChild,
  isSectionHeaderRowBlock,
  isSelfCardedBlockType,
  resolveCardSurfaceStyle,
  resolveUnifiedCardSurface,
  resolveUnifiedDividerColor,
  isMergedCardPassthroughWrapper,
  resolveUnifiedHeaderLinkColor,
  resolveUnifiedHeaderTextColor,
} from './unifiedBlockCard.ts';
import {
  extractBlockSearchText,
  isShowAllCategoryButton,
  isStructuralCategoryBlock,
} from './categoryMatching.ts';
import {
  cssPropsToInlineStyle,
  isProductBlockType,
  resolveProductElementData,
  resolveProductElementsVisibility,
  resolveProductTypography,
  type RawProductItemLike,
} from './productElements.ts';

export { extractYouTubeId };

function renderOrderIconSvgHtml(
  iconId: OrderButtonIconId | undefined,
  color: string,
  size = 14
): string {
  if (iconId === 'none') return '';
  const stroke = sanitizeCssColor(color, 'currentColor');
  const common = `viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="${stroke}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;" aria-hidden="true"`;
  switch (iconId) {
    case 'shopping-cart':
      return `<svg ${common}><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>`;
    case 'message-circle':
      return `<svg ${common}><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>`;
    case 'utensils':
      return `<svg ${common}><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>`;
    case 'package':
      return `<svg ${common}><path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><path d="m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7"/></svg>`;
    case 'calendar':
      return `<svg ${common}><path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/></svg>`;
    case 'zap':
      return `<svg ${common}><path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/></svg>`;
    case 'plus':
      return `<svg ${common}><path d="M5 12h14"/><path d="M12 5v14"/></svg>`;
    case 'check-circle':
      return `<svg ${common}><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>`;
    case 'eye':
      return `<svg ${common}><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`;
    case 'external-link':
      return `<svg ${common}><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>`;
    case 'phone':
      return `<svg ${common}><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`;
    case 'info':
      return `<svg ${common}><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>`;
    case 'shopping-bag':
    default:
      return `<svg ${common}><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>`;
  }
}

function resolveToolButtonAlignCss(pos?: string): 'flex-start' | 'center' | 'flex-end' {
  if (pos === 'top-left' || pos === 'middle-left' || pos === 'bottom-left') return 'flex-start';
  if (pos === 'top-right' || pos === 'middle-right' || pos === 'bottom-right') return 'flex-end';
  return 'center';
}

interface ExportExtraBtn {
  id: string;
  on: boolean;
  kind: 'order_type' | 'whatsapp' | 'detail' | 'url' | 'call';
  label: string;
  bg: string;
  fg: string;
  iconColor: string;
  iconSvg: string;
  iconOnly: boolean;
  px: number | null;
  py: number | null;
  dest: 'loop_pesanan' | 'direct_wa';
  orderButtonId: string;
  waHref: string;
  url: string;
  phone: string;
}

interface ExportItemPrimaryBtn {
  on: boolean;
  label: string;
  bg: string;
  fg: string;
  iconColor: string;
  iconSvg: string;
  iconOnly: boolean;
  px: number | null;
  py: number | null;
  dest: 'loop_pesanan' | 'direct_wa';
  waHref: string;
  buttonsLayout?: 'row' | 'grid' | 'stack';
  extraBtns: ExportExtraBtn[];
}

function buildExportExtraBtnsFromResolved(
  extraButtons: ResolvedExtraCardActionSpec[] | undefined,
  opts: {
    itemTitle?: string;
    itemPrice?: string;
    fallbackWaNumber?: string;
    storeName?: string;
    iconSize?: number;
  }
): ExportExtraBtn[] {
  if (!Array.isArray(extraButtons) || extraButtons.length === 0) return [];
  return extraButtons
    .filter((b) => b.enabled)
    .slice(0, 3)
    .map((b) => {
      const bg = sanitizeCssColor(b.bgColor, '#17243D');
      const fg = sanitizeCssColor(b.textColor, '#FFFFFF');
      const iconColor = sanitizeCssColor(b.iconColor, fg);
      const iconOnly = Boolean(b.iconOnly);
      const iconSvg =
        b.icon !== 'none' || iconOnly
          ? renderOrderIconSvgHtml(
              b.icon === 'none' ? 'message-circle' : b.icon,
              iconColor,
              opts.iconSize ?? 13
            )
          : '';
      let waHref = '';
      if (b.kind === 'whatsapp' || (b.kind === 'order_type' && b.destination === 'direct_wa')) {
        const waDigits = normalizeWhatsappNumber(
          b.waPhone || b.phone || opts.fallbackWaNumber || '6281234567890'
        );
        if (waDigits) {
          const msg = buildDirectWaOrderMessage({
            template: b.waMessage || b.orderButton?.waMessageTemplate,
            orderTypeLabel: b.orderButton?.label || b.label,
            productTitle: opts.itemTitle,
            productPrice: opts.itemPrice,
            storeName: opts.storeName,
          });
          waHref = `https://wa.me/${waDigits}?text=${encodeURIComponent(msg)}`;
        }
      }
      return {
        id: b.id,
        on: b.enabled,
        kind: b.kind,
        label: b.label,
        bg,
        fg,
        iconColor,
        iconSvg,
        iconOnly,
        px: typeof b.paddingX === 'number' && Number.isFinite(b.paddingX) ? Math.round(b.paddingX) : null,
        py: typeof b.paddingY === 'number' && Number.isFinite(b.paddingY) ? Math.round(b.paddingY) : null,
        dest: b.destination,
        orderButtonId: b.orderButton?.id || '',
        waHref,
        url: b.url ? sanitizeExternalUrl(b.url, '') : '',
        phone: (b.phone || b.waPhone || '').replace(/[^\d+]/g, ''),
      };
    });
}

function renderExportExtraBtnElementHtml(
  btn: ExportExtraBtn,
  opts: {
    pairKey?: string;
    detailKey?: string;
    fontSize?: number;
    fullWidth?: boolean;
  }
): string {
  const fontSize = opts.fontSize ?? 11.5;
  const padY = btn.py ?? (btn.iconOnly ? 7 : 6);
  const padX = btn.px ?? (btn.iconOnly ? 7 : 12);
  const sizeCss = btn.iconOnly
    ? btn.px !== null || btn.py !== null
      ? `padding:${padY}px ${padX}px;`
      : 'width:34px; height:34px; padding:0;'
    : `${opts.fullWidth ? 'width:100%; ' : ''}padding:${padY}px ${padX}px;`;
  const baseCss = `display:inline-flex; align-items:center; justify-content:center; gap:5px; ${sizeCss} border-radius:9999px; border:0; background:${btn.bg}; color:${btn.fg}; font-size:${fontSize}px; font-weight:700; cursor:pointer; font-family:inherit; text-decoration:none; box-sizing:border-box;`;
  const inner = `${btn.iconSvg}${btn.iconOnly ? '' : `<span>${escapeHtml(btn.label)}</span>`}`;
  const aria = escapeHtml(btn.label);

  if (btn.kind === 'order_type' && btn.dest === 'loop_pesanan') {
    const orderAttr = btn.orderButtonId
      ? ` data-order-btn-id="${escapeHtml(btn.orderButtonId)}"`
      : '';
    if (opts.pairKey) {
      return `<button type="button" data-quick-add="${escapeHtml(opts.pairKey)}"${orderAttr} aria-label="${aria}" style="${baseCss}">${inner}</button>`;
    }
    return `<button type="button" data-open-cart="1"${orderAttr} aria-label="${aria}" style="${baseCss}">${inner}</button>`;
  }
  if (btn.kind === 'detail') {
    const dKey = opts.detailKey || opts.pairKey || '';
    return `<button type="button" data-open-detail="${escapeHtml(dKey)}" aria-label="${aria}" style="${baseCss}">${inner}</button>`;
  }
  if (btn.kind === 'url') {
    const safeUrl = escapeHtml(sanitizeExternalUrl(btn.url, '#'));
    return `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer" aria-label="${aria}" style="${baseCss}">${inner}</a>`;
  }
  if (btn.kind === 'call') {
    const telHref = btn.phone ? `tel:${escapeHtml(btn.phone)}` : '#';
    return `<a href="${telHref}" aria-label="${aria}" style="${baseCss}">${inner}</a>`;
  }
  const waHref = escapeHtml(btn.waHref || '#');
  return `<a href="${waHref}" target="_blank" rel="noopener noreferrer" aria-label="${aria}" style="${baseCss}">${inner}</a>`;
}

function renderExportMultiActionBarHtml(params: {
  primaryHtml: string;
  extraBtns: ExportExtraBtn[];
  buttonsLayout?: 'row' | 'grid' | 'stack';
  pairKey?: string;
  detailKey?: string;
  fontSize?: number;
  inline?: boolean;
}): string {
  const activeExtras = params.extraBtns.filter((b) => b.on);
  if (activeExtras.length === 0) return params.primaryHtml;
  const allIconOnly = activeExtras.every((b) => b.iconOnly);
  const mode = params.inline
    ? 'row'
    : params.buttonsLayout || (allIconOnly ? 'row' : 'grid');
  const fullWidth = mode === 'grid' || mode === 'stack';
  const extrasHtml = activeExtras
    .map((b) =>
      renderExportExtraBtnElementHtml(b, {
        pairKey: params.pairKey,
        detailKey: params.detailKey,
        fontSize: params.fontSize,
        fullWidth,
      })
    )
    .join('');

  if (mode === 'stack') {
    return `<div data-multi-action-bar="stack" style="display:flex; flex-direction:column; gap:6px; width:100%;">${params.primaryHtml}${extrasHtml}</div>`;
  }
  if (mode === 'row' || allIconOnly) {
    return `<div data-multi-action-bar="row" style="display:flex; flex-wrap:wrap; align-items:center; justify-content:${params.inline ? 'flex-end' : 'center'}; gap:6px;${params.inline ? '' : ' width:100%;'}">${params.primaryHtml}${extrasHtml}</div>`;
  }
  return `<div data-multi-action-bar="grid" style="display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:6px; width:100%; align-items:center;">${params.primaryHtml}${extrasHtml}</div>`;
}

function buildExportItemPrimaryBtn(params: {
  blockType: BuilderBlock['type'];
  blockId: string;
  itemId: string;
  itemTitle?: string;
  itemPrice?: string;
  content: BuilderBlock['content'];
  cartCheckout?: GlobalCartCheckoutConfig;
  themeAccent: string;
  fallbackWaNumber?: string;
  iconSize?: number;
}): ExportItemPrimaryBtn {
  const unified = resolveUnifiedCardButtons({
    blockType: params.blockType,
    blockId: params.blockId,
    itemId: params.itemId,
    content: params.content,
    cartCheckout: params.cartCheckout,
    themeAccent: params.themeAccent,
    fallbackWaNumber: params.fallbackWaNumber,
  });
  const p = unified.primary;
  const on = p.enabled && !unified.isCardClickMode;
  const bg = sanitizeCssColor(p.bgColor, params.themeAccent);
  const fg = sanitizeCssColor(p.textColor, '#FFFFFF');
  const iconColor = sanitizeCssColor(p.iconColor, fg);
  const iconOnly = Boolean(p.iconOnly);
  const iconSvg =
    p.icon !== 'none' || iconOnly
      ? renderOrderIconSvgHtml(
          p.icon === 'none' ? 'shopping-bag' : p.icon,
          iconColor,
          params.iconSize ?? 14
        )
      : '';
  let waHref = '';
  if (p.destination === 'direct_wa') {
    const waDigits = normalizeWhatsappNumber(
      p.waPhone || params.fallbackWaNumber || '6281234567890'
    );
    if (waDigits) {
      const msg = buildDirectWaOrderMessage({
        template: p.orderButton?.waMessageTemplate || p.waMessage,
        orderTypeLabel: p.orderButton?.label || p.label,
        productTitle: params.itemTitle,
        productPrice: params.itemPrice,
        storeName: params.cartCheckout?.storeName,
      });
      waHref = `https://wa.me/${waDigits}?text=${encodeURIComponent(msg)}`;
    }
  }
  const extraBtns = unified.isCardClickMode
    ? []
    : buildExportExtraBtnsFromResolved(unified.extraButtons, {
        itemTitle: params.itemTitle,
        itemPrice: params.itemPrice,
        fallbackWaNumber: params.fallbackWaNumber,
        storeName: params.cartCheckout?.storeName,
        iconSize: Math.max(12, (params.iconSize ?? 14) - 1),
      });
  return {
    on,
    label: p.label,
    bg,
    fg,
    iconColor,
    iconSvg,
    iconOnly,
    px: typeof p.paddingX === 'number' && Number.isFinite(p.paddingX) ? Math.round(p.paddingX) : null,
    py: typeof p.paddingY === 'number' && Number.isFinite(p.paddingY) ? Math.round(p.paddingY) : null,
    dest: p.destination,
    waHref,
    buttonsLayout: unified.buttonsLayout,
    extraBtns,
  };
}

function hexToRgb(hex?: string): { r: number; g: number; b: number } | null {
  if (!hex) return null;
  const clean = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

export function resolveShadowSizePx(shadow: ShadowPreset, shadowSize?: number): number {
  if (typeof shadowSize === 'number' && Number.isFinite(shadowSize)) {
    return Math.max(0, Math.min(48, Math.round(shadowSize)));
  }
  switch (shadow) {
    case 'sm':
      return 8;
    case 'md':
      return 24;
    case 'lg':
      return 36;
    default:
      return 0;
  }
}

export function shadowToCss(
  shadow: ShadowPreset,
  shadowColor?: string,
  shadowSize?: number
): string {
  const rgb = hexToRgb(shadowColor);
  const c = (alpha: number) =>
    rgb ? `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})` : `rgba(15, 23, 42, ${alpha})`;
  if (typeof shadowSize === 'number' && Number.isFinite(shadowSize)) {
    const px = Math.max(0, Math.min(48, Math.round(shadowSize)));
    if (px <= 0) return 'none';
    const y = Math.max(1, Math.round(px * 0.35));
    const alpha = Math.min(0.42, (rgb ? 0.16 : 0.07) + (px / 48) * (rgb ? 0.24 : 0.16));
    return `0 ${y}px ${px}px ${c(Number(alpha.toFixed(2)))}`;
  }
  switch (shadow) {
    case 'sm':
      return `0 2px 8px ${c(rgb ? 0.22 : 0.08)}`;
    case 'md':
      return `0 8px 24px ${c(rgb ? 0.30 : 0.14)}`;
    case 'lg':
      return `0 16px 36px ${c(rgb ? 0.38 : 0.22)}`;
    default:
      return 'none';
  }
}

export function resolveBlockTextColor(
  style: BlockStyle,
  theme: PageTheme,
  inheritedTextColor?: string
): string {
  if (style.useThemeTextColor === false) {
    return style.textColor || theme.textColor;
  }
  if (
    style.useThemeTextColor === undefined &&
    style.textColor &&
    style.textColor.trim().toLowerCase() !== theme.textColor.trim().toLowerCase()
  ) {
    return style.textColor;
  }
  return inheritedTextColor ?? theme.textColor;
}

export function escapeHtml(str?: string | number | null): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function styleObjectToCss(
  style: BlockStyle,
  resolvedTextColor?: string,
  options?: { isHeroBanner?: boolean; themeFontFamily?: string; inUnifiedCard?: boolean }
): string {
  const padX = style.paddingX ?? style.padding;
  const padTop = style.paddingTop ?? style.padding;
  const padBottom = style.paddingBottom ?? style.padding;
  const padLeft = style.paddingLeft ?? padX;
  const padRight = style.paddingRight ?? padX;
  const marginTop = style.marginTop ?? 0;
  const inUnified = Boolean(options?.inUnifiedCard);
  const radiusCss = inUnified
    ? '0px'
    : style.shapePreset === 'circle' || style.shapePreset === 'pill'
    ? '9999px'
    : style.shapePreset === 'square'
    ? '0px'
    : `${style.borderRadius}px`;
  const gradCss = options?.isHeroBanner ? null : buildLinearGradientCss(style);
  const parts: string[] = [
    `width: ${inUnified ? '100%' : `${style.widthPercent}%`}`,
    `margin: ${inUnified ? '0 auto' : `${marginTop}px auto ${style.marginBottom}px auto`}`,
    `padding: ${padTop}px ${padRight}px ${padBottom}px ${padLeft}px`,
    `min-height: ${style.minHeight}px`,
    `border-radius: ${radiusCss}`,
    `text-align: ${style.align}`,
    `color: ${resolvedTextColor ?? style.textColor}`,
    ...(options?.isHeroBanner || (inUnified && !gradCss)
      ? ['background-color: transparent']
      : gradCss
      ? [
          `background-color: ${style.gradientColor1 || style.backgroundColor || '#EA580C'}`,
          `background-image: ${gradCss}`,
        ]
      : [`background-color: ${style.backgroundColor}`]),
    `box-sizing: border-box`,
  ];

  const fontStack =
    resolveCssFontFamily(style.fontFamily) || resolveCssFontFamily(options?.themeFontFamily);
  if (fontStack) {
    parts.push(`font-family: ${fontStack}`);
  }
  if (style.fontSize && Number.isFinite(style.fontSize)) {
    parts.push(`font-size: ${Math.max(10, Math.min(48, Math.round(style.fontSize)))}px`);
  }
  if (style.fontWeightCss) {
    parts.push(`font-weight: ${style.fontWeightCss}`);
  }
  if (style.maxHeight && Number.isFinite(style.maxHeight) && style.maxHeight > 0) {
    parts.push(`max-height: ${Math.max(40, Math.min(800, Math.round(style.maxHeight)))}px`);
    parts.push(`overflow: hidden`);
  }
  if (style.lineHeight && Number.isFinite(style.lineHeight)) {
    parts.push(`line-height: ${style.lineHeight}`);
  }
  if (style.letterSpacing && Number.isFinite(style.letterSpacing)) {
    parts.push(`letter-spacing: ${style.letterSpacing}px`);
  }

  if (!options?.isHeroBanner && !inUnified) {
    if (style.borderWidth > 0) {
      const bStyle = style.borderStyle || 'solid';
      parts.push(`border: ${style.borderWidth}px ${bStyle} ${style.borderColor}`);
    }
    const resolvedShadow = shadowToCss(style.shadow, style.shadowColor, style.shadowSize);
    if (resolvedShadow !== 'none') {
      parts.push(`box-shadow: ${resolvedShadow}`);
    }
    if (style.blur > 0) {
      parts.push(`backdrop-filter: blur(${style.blur}px)`);
      parts.push(`-webkit-backdrop-filter: blur(${style.blur}px)`);
    }
  }

  const sectionDCss = buildSectionDInlineCss(style);
  if (sectionDCss) {
    parts.push(sectionDCss.replace(/;$/, ''));
  }

  return parts.join('; ');
}

function renderAdminCtaButtonHtml(
  block: BuilderBlock,
  firstTitle: string,
  firstPrice: string,
  indent: string,
  whatsappCenter?: WhatsappCenterConfig,
  blockFallbackWa?: string,
  defaultLabel = 'Tanya Admin',
  cartCheckout?: GlobalCartCheckoutConfig,
  themeAccent?: string
): string {
  const c = block.content;
  const cab = c.cardActionButtons;
  if (cab) {
    if (!cab.secondaryEnabled || cab.layout === 'card_click') return '';
    const resolved = resolveUnifiedCardButtons({
      blockType: block.type,
      blockId: block.id,
      content: c,
      cartCheckout,
      themeAccent: themeAccent || '#059669',
      fallbackWaNumber: whatsappCenter?.mainPhone || blockFallbackWa,
    });
    const sec = resolved.secondary;
    if (!sec.enabled) return '';
    const labelText = escapeHtml(sec.label || defaultLabel);
    const bg = sanitizeCssColor(sec.bgColor, '#F1F5F9');
    const fg = sanitizeCssColor(sec.textColor, '#17243D');
    const borderCol = sanitizeCssColor(sec.borderColor, 'rgba(15,23,42,0.14)');
    const btnStyle = `display:inline-flex; align-items:center; justify-content:center; gap:7px; padding:9px 18px; border-radius:9999px; border:1px solid ${borderCol}; background:${bg}; color:${fg}; font-size:12px; font-weight:700; text-decoration:none; cursor:pointer; font-family:inherit; box-shadow:0 4px 12px rgba(15,23,42,0.08);`;
    let innerBtn = '';
    if (sec.kind === 'url') {
      const safeUrl = sanitizeExternalUrl(sec.url, '#');
      innerBtn = `<a data-admin-cta-btn href="${escapeHtml(
        safeUrl
      )}" target="_blank" rel="noopener noreferrer" style="${btnStyle}"><span>${labelText}</span></a>`;
    } else if (sec.kind === 'detail') {
      return '';
    } else if (sec.destination === 'loop_pesanan') {
      innerBtn = `<button type="button" data-admin-cta-btn data-open-cart="1" style="${btnStyle}"><span>${labelText}</span></button>`;
    } else {
      const waNum =
        sec.waPhone?.trim() ||
        whatsappCenter?.mainPhone?.trim() ||
        blockFallbackWa?.trim() ||
        '6281234567890';
      const waDigits = normalizeWhatsappNumber(waNum);
      const waMsg = buildDirectWaOrderMessage({
        template: sec.waMessage,
        orderTypeLabel: sec.orderButton?.label || sec.label,
        productTitle: firstTitle,
        productPrice: firstPrice,
        storeName: cartCheckout?.storeName,
      });
      const waHref = waDigits
        ? `https://wa.me/${waDigits}?text=${encodeURIComponent(waMsg)}`
        : '#';
      innerBtn = `<a data-admin-cta-btn data-admin-cta-wa data-wa-num="${escapeHtml(
        waNum
      )}" data-wa-msg="${escapeHtml(sec.waMessage || '')}" href="${escapeHtml(
        waHref
      )}" target="_blank" rel="noopener noreferrer" style="${btnStyle}"><span>${labelText}</span></a>`;
    }
    return `${indent}<div data-admin-cta-wrap style="position:relative; z-index:20; display:flex; align-items:center; justify-content:center; padding-top:10px;">${innerBtn}</div>\n`;
  }

  if (!c.adminCtaEnabled) return '';
  const labelText = escapeHtml((c.adminCtaLabel ?? '').trim() || defaultLabel);
  const bg = sanitizeCssColor(c.adminCtaBgColor, '#16A34A');
  const fg = sanitizeCssColor(c.adminCtaTextColor, '#FFFFFF');
  const actionType = c.adminCtaActionType ?? 'whatsapp';
  const safeId = block.id.replace(/[^a-zA-Z0-9_-]/g, '');
  const iconSvg = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;" aria-hidden="true"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>`;
  const btnStyle = `display:inline-flex; align-items:center; justify-content:center; gap:7px; padding:9px 20px; border-radius:9999px; border:0; background:${bg}; color:${fg}; font-size:12px; font-weight:700; text-decoration:none; cursor:pointer; font-family:inherit; box-shadow:0 6px 16px rgba(15,23,42,0.14);`;

  let innerBtn = '';
  if (actionType === 'sheet') {
    innerBtn = `<button type="button" data-admin-cta-btn data-sheet-open="sheet_act_${safeId}" style="${btnStyle}">${iconSvg}<span>${labelText}</span></button>`;
  } else if (actionType === 'page') {
    const targetPage = (c.adminCtaTargetPageId ?? '').trim() || 'home';
    innerBtn = `<button type="button" data-admin-cta-btn data-open-page="${escapeHtml(targetPage)}" style="${btnStyle}">${iconSvg}<span>${labelText}</span></button>`;
  } else {
    const waNum =
      c.adminCtaWhatsappNumber?.trim() ||
      whatsappCenter?.mainPhone?.trim() ||
      blockFallbackWa?.trim() ||
      '6281234567890';
    const waMsg = (c.adminCtaWhatsappMessage ?? '').trim();
    const waHref = buildAdminCtaWhatsappUrl(waNum, waMsg, firstTitle, firstPrice);
    innerBtn = `<a data-admin-cta-btn data-admin-cta-wa data-wa-num="${escapeHtml(
      waNum
    )}" data-wa-msg="${escapeHtml(waMsg)}" href="${escapeHtml(
      waHref
    )}" target="_blank" rel="noopener noreferrer" style="${btnStyle}">${iconSvg}<span>${labelText}</span></a>`;
  }
  return `${indent}<div data-admin-cta-wrap style="position:relative; z-index:20; display:flex; align-items:center; justify-content:center; padding-top:12px;">${innerBtn}</div>\n`;
}

export function renderBlockHtml(
  block: BuilderBlock,
  theme: PageTheme,
  advance: AdvanceOptions,
  indent = '      ',
  inheritedTextColor?: string,
  whatsappCenter?: WhatsappCenterConfig,
  inMergedContainerCard = false,
  cartCheckout?: GlobalCartCheckoutConfig
): string {
  if (block.style?.visibility === 'hidden') {
    return '';
  }
  const hasUnifiedChrome = hasUnifiedBlockCardChrome(block);
  const rawHtml = renderBlockHtmlInner(
    block,
    theme,
    advance,
    indent,
    inheritedTextColor,
    whatsappCenter,
    hasUnifiedChrome,
    inMergedContainerCard,
    cartCheckout
  );
  if (!rawHtml) return rawHtml;
  const catSearchText = extractBlockSearchText(block);
  const structuralFlag = isStructuralCategoryBlock(block) ? '1' : '0';
  const rootOpenTagMatch = rawHtml.match(/^\s*<[^>]+>/);
  const hasRootJumpTitle = rootOpenTagMatch ? /\bdata-jump-title=/.test(rootOpenTagMatch[0]) : false;
  const extraCatAttrs = [
    `data-block-id="${escapeHtml(block.id)}"`,
    `data-block-type="${escapeHtml(block.type)}"`,
    `data-cat-structural="${structuralFlag}"`,
    catSearchText ? `data-cat-search="${escapeHtml(catSearchText)}"` : '',
    !hasRootJumpTitle && catSearchText ? `data-jump-title="${escapeHtml(catSearchText)}"` : '',
  ]
    .filter(Boolean)
    .join(' ');
  const html = rawHtml.replace(/^(\s*<[a-zA-Z0-9-]+)/, `$1 ${extraCatAttrs}`);

  const rawAction =
    block.type === 'menu_icon' || block.type === 'back_button'
      ? null
      : resolveBlockAction(block);
  const action = rawAction && rawAction.type !== 'none' ? rawAction : null;
  const isButtonHandledDirectly = block.type === 'button';
  const uc = resolveUniversalCartMeta(block, theme);
  const hasStandalonePe =
    !isProductBlockType(block.type) &&
    Boolean(
      block.content.productElements?.show &&
        Object.values(block.content.productElements.show).some((v) => v === true)
    );
  const hasProductBlockPeStrip =
    isProductBlockType(block.type) &&
    block.type !== 'catalog' &&
    block.type !== 'fnb_catalog' &&
    Boolean(block.content.productElements);
  const needsAdminSheet = Boolean(
    block.content.adminCtaEnabled &&
      block.content.adminCtaActionType === 'sheet' &&
      (block.type === 'interactive_box_showcase' ||
        block.type === 'product_box_reveal' ||
        block.type === 'orbit_menu_showcase' ||
        block.type === 'slide_mix_rasa' ||
        block.type === 'fnb_hero_slider' ||
        block.type === 'culinary_spin_slider' ||
        block.type === 'floating_product_studio')
  );

  const isMergedStandalone = hasUnifiedChrome && isInnerCardBgMerged(block);
  const standaloneMergedSurface = isMergedStandalone
    ? resolveCardSurfaceStyle(block, theme, {
        fallbackTextColor: inheritedTextColor || theme.textColor || '#0F172A',
      })
    : null;
  const unifiedSurfaceBg = hasUnifiedChrome
    ? sanitizeCssColor(
        standaloneMergedSurface?.cardBg ?? resolveUnifiedCardSurface(block, theme),
        theme.cardBg || '#FFFFFF'
      )
    : sanitizeCssColor(theme.cardBg, '#FFFFFF');
  const unifiedDividerCss =
    standaloneMergedSurface?.dividerColor ?? resolveUnifiedDividerColor(unifiedSurfaceBg);

  const sectionHeaderHtml = (() => {
    if (!hasBlockSectionHeader(block)) return '';
    const title = (block.content.sectionHeaderTitle ?? '').trim();
    const linkLabel = (block.content.sectionHeaderLinkLabel ?? '').trim();
    const linkUrl = sanitizeExternalUrl(block.content.sectionHeaderLinkUrl, '');
    if (!title && !linkLabel) return '';
    const align = block.content.sectionHeaderAlign ?? 'left';
    const color = sanitizeCssColor(
      standaloneMergedSurface?.headerTextColor ??
        resolveUnifiedHeaderTextColor(
          block,
          theme,
          inheritedTextColor || theme.textColor || '#0F172A',
          unifiedSurfaceBg
        ),
      '#0F172A'
    );
    const linkColor = sanitizeCssColor(
      standaloneMergedSurface?.headerLinkColor ??
        resolveUnifiedHeaderLinkColor(block, theme, unifiedSurfaceBg),
      '#0284C7'
    );
    const size = Math.max(11, Math.min(26, block.content.sectionHeaderSize ?? 15));
    const justify = align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'space-between';
    const headerBgCss = standaloneMergedSurface?.headerBgImage
      ? ` background-color:${sanitizeCssColor(standaloneMergedSurface.headerBg, unifiedSurfaceBg)}; background-image:${standaloneMergedSurface.headerBgImage};`
      : standaloneMergedSurface?.headerBg
      ? ` background-color:${sanitizeCssColor(standaloneMergedSurface.headerBg, unifiedSurfaceBg)};`
      : '';
    const headerPad = standaloneMergedSurface?.seamlessTopArch
      ? '14px 16px 6px 16px'
      : '14px 16px 10px 16px';
    const linkHtml = linkLabel
      ? linkUrl
        ? `<a href="${escapeHtml(linkUrl)}" target="_blank" rel="noopener noreferrer" style="font-size:12px; font-weight:700; color:${linkColor}; text-decoration:none; flex-shrink:0;">${escapeHtml(linkLabel)}</a>`
        : `<span style="font-size:12px; font-weight:700; color:${linkColor}; flex-shrink:0;">${escapeHtml(linkLabel)}</span>`
      : '';
    if (align === 'center') {
      return `${indent}  <div data-section-header="1" style="position:relative; z-index:35; padding:${headerPad}; display:flex; align-items:center; justify-content:center; gap:8px; text-align:center;${headerBgCss}">
${indent}    <div style="font-size:${size}px; font-weight:800; color:${color}; line-height:1.25;">${escapeHtml(title)}</div>${
        linkHtml ? `\n${indent}    <div style="position:absolute; right:16px;">${linkHtml}</div>` : ''
      }
${indent}  </div>\n`;
    }
    return `${indent}  <div data-section-header="1" style="position:relative; z-index:35; padding:${headerPad}; display:flex; align-items:center; justify-content:${justify}; gap:8px; text-align:${align};${headerBgCss}">
${indent}    <div style="font-size:${size}px; font-weight:800; color:${color}; line-height:1.25; min-width:0;">${escapeHtml(title)}</div>${
      linkHtml ? `\n${indent}    ${linkHtml}` : ''
    }
${indent}  </div>\n`;
  })();

  const standardFooterTools = getStandardFooterTools(block);
  const topSlotList = block.content?.topSlotBlocks ?? [];
  const nonStudioTopFlow =
    block.type !== 'floating_product_studio'
      ? topSlotList.filter((ch) => !ch.content?.freePosition?.enabled)
      : [];
  const primaryItems = getBlockPrimaryItems(block);
  const activePrimaryExtras = primaryItems[0]?.extraBlocks ?? [];
  const nonStudioItemFlow =
    block.type !== 'floating_product_studio'
      ? activePrimaryExtras.filter((ch) => !ch.content?.freePosition?.enabled)
      : [];
  const flowFooterTools = [
    ...nonStudioItemFlow,
    ...standardFooterTools.filter((ch) => !ch.content?.freePosition?.enabled),
  ];
  const freeFooterTools = [
    ...topSlotList.filter((ch) => Boolean(ch.content?.freePosition?.enabled)),
    ...activePrimaryExtras.filter((ch) => Boolean(ch.content?.freePosition?.enabled)),
    ...standardFooterTools.filter((ch) => Boolean(ch.content?.freePosition?.enabled)),
  ];
  const topSlotHtml =
    nonStudioTopFlow.length > 0
      ? (() => {
          const innerTop = nonStudioTopFlow
            .map((ch) =>
              renderBlockHtml(ch, theme, advance, indent + '    ', inheritedTextColor || theme.textColor, whatsappCenter, false, cartCheckout)
            )
            .filter(Boolean)
            .join('\n');
          if (!innerTop) return '';
          return `${indent}  <div data-block-top-slot="1" style="padding:10px 14px 8px 14px; border-bottom:1px solid ${unifiedDividerCss}; display:flex; flex-direction:column; gap:8px;">\n${innerTop}\n${indent}  </div>\n`;
        })()
      : '';
  const footerBlocksHtml =
    flowFooterTools.length > 0
      ? (() => {
          const innerFooter = flowFooterTools
            .map((ch) =>
              renderBlockHtml(ch, theme, advance, indent + '    ', inheritedTextColor || theme.textColor, whatsappCenter, false, cartCheckout)
            )
            .filter(Boolean)
            .join('\n');
          if (!innerFooter) return '';
          return `\n${indent}  <div data-block-footer-tools="1" style="padding:10px 14px 14px 14px; border-top:1px solid ${unifiedDividerCss}; display:flex; flex-direction:column; gap:8px;">
${innerFooter}
${indent}  </div>`;
        })()
      : '';
  const freeFooterBlocksHtml =
    freeFooterTools.length > 0
      ? freeFooterTools
          .map((ch) => {
            const inner = renderBlockHtml(
              ch,
              theme,
              advance,
              indent + '    ',
              inheritedTextColor || theme.textColor,
              whatsappCenter,
              false,
              cartCheckout
            );
            if (!inner) return '';
            const pos = ch.content?.freePosition;
            const x = Math.max(4, Math.min(96, pos?.x ?? 50));
            const y = Math.max(4, Math.min(96, pos?.y ?? 50));
            return `\n${indent}  <div data-free-footer-child="1" style="position:absolute; left:${x}%; top:${y}%; transform:translate(-50%,-50%); z-index:25; max-width:92%;">\n${inner}\n${indent}  </div>`;
          })
          .filter(Boolean)
          .join('')
      : '';

  const wrapWithStandardChrome = (coreHtml: string): string => {
    if (!sectionHeaderHtml && !topSlotHtml && !footerBlocksHtml && !freeFooterBlocksHtml) return coreHtml;
    const cardBorder =
      block.style.borderWidth > 0
        ? `${block.style.borderWidth}px ${block.style.borderStyle || 'solid'} ${sanitizeCssColor(block.style.borderColor, theme.borderColor || 'rgba(15,23,42,0.08)')}`
        : `1px solid ${sanitizeCssColor(theme.borderColor, 'rgba(15,23,42,0.08)')}`;
    const cardRadius = Math.max(16, block.style.borderRadius || 20);
    const mt = block.style.marginTop ?? 0;
    const mb = block.style.marginBottom ?? 12;
    const cardShadow = shadowToCss(block.style.shadow, block.style.shadowColor, block.style.shadowSize);
    const shadowCss = cardShadow !== 'none' ? cardShadow : '0 6px 22px rgba(15,23,42,0.06)';
    const posCss = freeFooterBlocksHtml ? ' position:relative; overflow:visible;' : ' overflow:hidden;';
    const cssVarsStr = standaloneMergedSurface?.cssVars
      ? Object.entries(standaloneMergedSurface.cssVars)
          .map(([k, v]) => ` ${k}:${v};`)
          .join('')
      : '';
    const bgImgCss = standaloneMergedSurface?.cardBgImage
      ? ` background-image:${standaloneMergedSurface.cardBgImage};`
      : '';
    const mergedAttr = standaloneMergedSurface ? ' data-merged-card-root="1"' : '';
    return `${indent}<div data-standard-block-wrap="${escapeHtml(block.id)}"${mergedAttr} style="width:${block.style.widthPercent}%; margin:${mt}px auto ${mb}px auto; background-color:${unifiedSurfaceBg};${bgImgCss}${cssVarsStr} border-radius:${cardRadius}px; border:${cardBorder}; box-shadow:${shadowCss};${posCss} box-sizing:border-box;">\n${sectionHeaderHtml}${topSlotHtml}${coreHtml}${footerBlocksHtml}${freeFooterBlocksHtml}\n${indent}</div>`;
  };

  if (!action && !uc && !hasStandalonePe && !hasProductBlockPeStrip && !needsAdminSheet) {
    return wrapWithStandardChrome(html);
  }
  if (
    isButtonHandledDirectly &&
    (!action || action.type !== 'sheet') &&
    !uc &&
    !hasStandalonePe
  ) {
    return wrapWithStandardChrome(html);
  }

  const safeId = block.id.replace(/[^a-zA-Z0-9_-]/g, '');
  let actionAttr = '';
  let actionSheetModalHtml = '';

  if (action) {
    if (action.type === 'sheet') {
      const sheetId = `sheet_act_${safeId}`;
      if (!isButtonHandledDirectly) {
        actionAttr = ` data-sheet-open="${sheetId}" style="cursor: pointer;"`;
      }
      const pos = action.sheetPosition;
      const sheetInner = action.sheetBlocks
        .map((ch) => renderBlockHtml(ch, theme, advance, indent + '        ', theme.textColor, whatsappCenter, false, cartCheckout))
        .filter(Boolean)
        .join('\n');
      const handleHtml =
        pos === 'bottom' || pos === 'top'
          ? `${indent}        <div class="lynk-sheet-handle"></div>\n`
          : '';
      actionSheetModalHtml = `\n${indent}<div id="${sheetId}" data-bottom-sheet data-sheet-pos="${escapeHtml(
        pos
      )}" class="lynk-sheet-backdrop" role="dialog" aria-modal="true" aria-label="${escapeHtml(
        action.sheetTitle
      )}">
${indent}  <div class="lynk-sheet-panel" style="background: ${theme.cardBg}; color: ${
        theme.textColor
      }; border-color: ${theme.borderColor};">
${indent}    <div class="lynk-sheet-header" style="border-color: ${theme.borderColor};">
${handleHtml}${indent}      <div class="lynk-sheet-header-row">
${indent}        <h3 class="lynk-sheet-title">${escapeHtml(action.sheetTitle)}</h3>
${indent}        <button type="button" data-sheet-close class="lynk-sheet-close" aria-label="Tutup">&times;</button>
${indent}      </div>
${indent}    </div>
${indent}    <div class="lynk-sheet-body">
${
        sheetInner ||
        `${indent}      <div style="padding: 20px 8px; text-align: center; font-size: 12px; opacity: 0.6;">Belum ada konten di panel ini.</div>`
      }
${indent}    </div>
${indent}  </div>
${indent}</div>`;
    } else if (!isButtonHandledDirectly) {
      if (action.type === 'url') {
        const safeUrl = sanitizeExternalUrl(action.url, '');
        if (safeUrl) {
          actionAttr = ` data-action-url="${escapeHtml(safeUrl)}" style="cursor: pointer;"`;
        }
      } else if (action.type === 'whatsapp') {
        const waDigits = normalizeWhatsappNumber(
          action.whatsappNumber || whatsappCenter?.mainPhone || ''
        );
        if (waDigits) {
          const waHref = buildWaMeUrl(waDigits, action.whatsappMessage || '');
          actionAttr = ` data-action-url="${escapeHtml(waHref)}" style="cursor: pointer;"`;
        }
      } else if (action.type === 'page') {
        actionAttr = ` data-open-page="${escapeHtml(action.targetPageId)}" style="cursor: pointer;"`;
      } else if (action.type === 'card') {
        actionAttr = ` data-jump-block="${escapeHtml(action.targetBlockId)}" style="cursor: pointer;"`;
      } else if (action.type === 'order_type') {
        const linkedBtn = resolveItemOrderButton(cartCheckout, block.id, action.orderButtonId);
        if (linkedBtn?.destination === 'direct_wa') {
          const waContact = resolveItemWaContact(
            cartCheckout,
            block.id,
            whatsappCenter?.mainPhone,
            block.id,
            linkedBtn.id
          );
          const waDigits = normalizeWhatsappNumber(
            waContact.phone || whatsappCenter?.mainPhone || '6281234567890'
          );
          if (waDigits) {
            const waMsg = buildDirectWaOrderMessage({
              template: action.orderMessage || linkedBtn.waMessageTemplate,
              orderTypeLabel: linkedBtn.label,
              productTitle: action.orderProductName || undefined,
              productPrice: action.orderProductPrice || undefined,
              storeName: cartCheckout?.storeName,
            });
            const waHref = `https://wa.me/${waDigits}?text=${encodeURIComponent(waMsg)}`;
            actionAttr = ` data-action-url="${escapeHtml(waHref)}" style="cursor: pointer;"`;
          }
        } else if (action.orderProductName?.trim()) {
          actionAttr = ` data-fnb-add="${escapeHtml(block.id)}::ord_${escapeHtml(
            block.id
          )}" data-open-cart-after="1" style="cursor: pointer;"`;
        } else {
          actionAttr = ` data-open-cart="1" style="cursor: pointer;"`;
        }
      } else if (action.type === 'cart') {
        actionAttr = ` data-fnb-add="${escapeHtml(block.id)}::act_${escapeHtml(
          block.id
        )}" style="cursor: pointer;"`;
      } else if (action.type === 'back') {
        actionAttr = ` data-page-back="1" data-back-target="${escapeHtml(
          action.targetPageId || ''
        )}" style="cursor: pointer;"`;
      }
    }
  }

  if (needsAdminSheet && !actionSheetModalHtml) {
    const sheetId = `sheet_act_${safeId}`;
    const pos = block.content.actionSheetPosition ?? 'bottom';
    const sheetTitle =
      block.content.actionSheetTitle?.trim() ||
      block.content.adminCtaLabel?.trim() ||
      'Tanya Admin';
    const sheetBlocks = block.content.actionSheetBlocks ?? [];
    const sheetInner = sheetBlocks
      .map((ch) =>
        renderBlockHtml(ch, theme, advance, indent + '        ', theme.textColor, whatsappCenter, false, cartCheckout)
      )
      .filter(Boolean)
      .join('\n');
    const handleHtml =
      pos === 'bottom' || pos === 'top'
        ? `${indent}        <div class="lynk-sheet-handle"></div>\n`
        : '';
    actionSheetModalHtml = `\n${indent}<div id="${sheetId}" data-bottom-sheet data-sheet-pos="${escapeHtml(
      pos
    )}" class="lynk-sheet-backdrop" role="dialog" aria-modal="true" aria-label="${escapeHtml(
      sheetTitle
    )}">
${indent}  <div class="lynk-sheet-panel" style="background: ${theme.cardBg}; color: ${
      theme.textColor
    }; border-color: ${theme.borderColor};">
${indent}    <div class="lynk-sheet-header" style="border-color: ${theme.borderColor};">
${handleHtml}${indent}      <div class="lynk-sheet-header-row">
${indent}        <h3 class="lynk-sheet-title">${escapeHtml(sheetTitle)}</h3>
${indent}        <button type="button" data-sheet-close class="lynk-sheet-close" aria-label="Tutup">&times;</button>
${indent}      </div>
${indent}    </div>
${indent}    <div class="lynk-sheet-body">
${
      sheetInner ||
      `${indent}      <div style="padding: 20px 8px; text-align: center; font-size: 12px; opacity: 0.6;">Belum ada konten di panel ini.</div>`
    }
${indent}    </div>
${indent}  </div>
${indent}</div>`;
  }

  let cartBarHtml = '';
  const peVisWrap = resolveProductElementsVisibility(block.content, block.type);
  const peTypoWrap = resolveProductTypography(block.style, block.content, theme);
  const peContainerCssWrap = cssPropsToInlineStyle(peTypoWrap.container);

  if (uc) {
    const ucPeData = resolveProductElementData(
      {
        title: uc.name,
        price: uc.price,
        image: uc.image,
        unitSold: uc.unitSold,
      },
      block.content,
      peVisWrap
    );
    const ucMetaHtml = renderExportProductMetaHtml(
      block,
      {
        title: uc.name,
        price: uc.price,
        image: uc.image,
        unitSold: uc.unitSold,
      },
      theme,
      uc.accentColor || theme.accentColor || '#059669',
      {
        skip: { rating: Boolean(uc.showUnitSold && !ucPeData.ratingText) },
      }
    );
    const ucBtn = resolveStandaloneToolButtonStyle({
      blockId: block.id,
      blockOrderButtonId: block.content.actionOrderButtonId,
      cartCheckout,
      theme,
      fallbackLabel: uc.buttonLabel,
      fallbackBg: uc.accentColor,
      preferBlockBgOverCenter: Boolean(block.content.universalCartAccentColor?.trim()),
      blockExtraButtons: block.content.cardActionButtons?.extraButtons,
      blockButtonsLayout: block.content.cardActionButtons?.buttonsLayout,
      fallbackWaPhone: whatsappCenter?.mainPhone || uc.whatsappNumber,
    });
    if (ucBtn.hasAnyVisibleButton || ucMetaHtml || peVisWrap.price) {
      const itemKey = escapeHtml(uc.compositeKey);
      const accent = sanitizeCssColor(ucBtn.bgColor, uc.accentColor || theme.accentColor || '#EA580C');
      const ucTextCol = sanitizeCssColor(ucBtn.textColor, '#FFFFFF');
      const ucIconCol = sanitizeCssColor(ucBtn.iconColor, ucTextCol);
      const ucIconOnly = ucBtn.iconOnly;
      const ucIconHtml =
        ucBtn.icon !== 'none' || ucIconOnly
          ? renderOrderIconSvgHtml(
              ucBtn.icon === 'none' ? 'shopping-bag' : ucBtn.icon,
              ucIconCol,
              13
            )
          : '';
      const ucPadY = ucBtn.paddingY ?? (ucIconOnly ? 7 : 5);
      const ucPadX = ucBtn.paddingX ?? (ucIconOnly ? 7 : 12);
      const ucBtnStyle = `display: inline-flex; align-items: center; justify-content: center; gap: 5px; padding: ${ucPadY}px ${ucPadX}px; border-radius: 9999px; border: 0; background: ${accent}; color: ${ucTextCol}; font-size: 11px; font-weight: 700; cursor: pointer; font-family: inherit; text-decoration: none;`;
      const ucBtnInner = `${ucIconHtml}${ucIconOnly ? '' : `<span>${escapeHtml(ucBtn.label)}</span>`}`;
      const soldHtml =
        uc.showUnitSold && peVisWrap.rating
          ? `<div style="font-size: 10px; color: #64748B; font-variant-numeric: tabular-nums;${cssPropsToInlineStyle(peTypoWrap.meta) ? ` ${cssPropsToInlineStyle(peTypoWrap.meta)};` : ''}">${escapeHtml(
              String(uc.unitSold)
            )} terjual</div>`
          : '';
      let ucActionHtml =
        peVisWrap.cta && ucBtn.enabled
          ? `<button type="button" data-fnb-add="${itemKey}" data-add-display="inline-flex" aria-label="${escapeHtml(ucBtn.label)}" style="${ucBtnStyle}">${ucBtnInner}</button>
${indent}      <div data-fnb-stepper="${itemKey}" style="display: none; align-items: center; gap: 6px; padding: 2px 6px; border-radius: 9999px; border: 1px solid ${accent}; background: #FFFFFF; color: #0F172A;">
${indent}        <button type="button" data-fnb-dec="${itemKey}" style="width: 22px; height: 22px; border-radius: 9999px; border: 0; background: #F1F5F9; color: #0F172A; font-weight: 700; cursor: pointer;">-</button>
${indent}        <span data-fnb-qty="${itemKey}" style="min-width: 16px; text-align: center; font-size: 11px; font-weight: 700;">0</span>
${indent}        <button type="button" data-fnb-inc="${itemKey}" style="width: 22px; height: 22px; border-radius: 9999px; border: 0; background: ${accent}; color: ${ucTextCol}; font-weight: 700; cursor: pointer;">+</button>
${indent}      </div>`
          : '';
      if (peVisWrap.cta && ucBtn.enabled && ucBtn.destination === 'direct_wa') {
        const waContact = resolveItemWaContact(
          cartCheckout,
          block.id,
          whatsappCenter?.mainPhone || uc.whatsappNumber,
          block.id,
          ucBtn.linkedOrderBtn?.id
        );
        const waDigits = normalizeWhatsappNumber(
          waContact.phone || whatsappCenter?.mainPhone || uc.whatsappNumber || '6281234567890'
        );
        const waMsg = buildDirectWaOrderMessage({
          template: ucBtn.linkedOrderBtn?.waMessageTemplate,
          orderTypeLabel: ucBtn.linkedOrderBtn?.label || ucBtn.label,
          productTitle: uc.name,
          productPrice: uc.price,
          storeName: cartCheckout?.storeName || uc.storeName,
        });
        const waHref = waDigits
          ? `https://wa.me/${waDigits}?text=${encodeURIComponent(waMsg)}`
          : '#';
        ucActionHtml = `<a href="${escapeHtml(waHref)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(ucBtn.label)}" style="${ucBtnStyle}">${ucBtnInner}</a>`;
      }
      const ucExtraExport = peVisWrap.cta
        ? buildExportExtraBtnsFromResolved(ucBtn.extraButtons, {
            itemTitle: uc.name,
            itemPrice: uc.price,
            fallbackWaNumber: whatsappCenter?.mainPhone || uc.whatsappNumber,
            storeName: cartCheckout?.storeName || uc.storeName,
            iconSize: 12,
          })
        : [];
      const ucFinalActions = peVisWrap.cta
        ? renderExportMultiActionBarHtml({
            primaryHtml: ucActionHtml,
            extraBtns: ucExtraExport,
            buttonsLayout: ucBtn.buttonsLayout,
            pairKey: uc.compositeKey,
            fontSize: 11,
            inline: true,
          })
        : '';
      const ucPriceCss = cssPropsToInlineStyle(peTypoWrap.price);
      cartBarHtml = `\n${indent}  <div data-universal-cart-box="1" style="width: ${
        block.style.widthPercent
      }%; margin: -4px auto 8px auto; padding: 8px 10px; border-radius: 0 0 12px 12px; border: 1px solid rgba(15,23,42,0.1); border-top: 0; background: rgba(255,255,255,0.96); color: #0F172A; display: flex; flex-direction: column; gap: 6px; box-sizing: border-box;${
        peContainerCssWrap ? ` ${peContainerCssWrap};` : ''
      }">
${ucMetaHtml ? `${indent}    ${ucMetaHtml}\n` : ''}${indent}    <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; width: 100%;">
${indent}      <div style="min-width: 0; text-align: left;">
${
        peVisWrap.price
          ? `${indent}        <div style="font-size: 12px; font-weight: 800; color: ${accent}; font-variant-numeric: tabular-nums;${
              ucPriceCss ? ` ${ucPriceCss};` : ''
            }">${escapeHtml(uc.price)}</div>`
          : ''
      }${soldHtml}
${indent}      </div>
${
        ucFinalActions
          ? `${indent}      <div style="display: inline-flex; flex-wrap: wrap; align-items: center; gap: 6px;">
${indent}        ${ucFinalActions}
${indent}      </div>`
          : ''
      }
${indent}    </div>
${indent}  </div>`;
    }
  } else if (hasStandalonePe) {
    const stData = resolveProductElementData(
      {
        title: block.content.universalCartName || block.content.text,
        price: block.content.universalCartPrice,
        image: block.content.universalCartImage || block.content.src,
      },
      block.content,
      peVisWrap
    );
    const stAccent = sanitizeCssColor(theme.accentColor, '#059669');
    const stMeta = renderExportProductMetaHtml(
      block,
      {
        title: stData.title,
        price: stData.price,
        image: stData.mediaUrl,
      },
      theme,
      stAccent
    );
    const stTitleHtml =
      peVisWrap.title && stData.title && block.type !== 'text'
        ? `<div style="font-size: 12.5px; font-weight: 700;${
            cssPropsToInlineStyle(peTypoWrap.title)
              ? ` ${cssPropsToInlineStyle(peTypoWrap.title)};`
              : ''
          }">${escapeHtml(stData.title)}</div>`
        : '';
    const stPriceHtml =
      peVisWrap.price && stData.price
        ? `<div style="font-size: 12.5px; font-weight: 800; color: ${stAccent}; font-variant-numeric: tabular-nums;${
            cssPropsToInlineStyle(peTypoWrap.price)
              ? ` ${cssPropsToInlineStyle(peTypoWrap.price)};`
              : ''
          }">${escapeHtml(stData.price)}</div>`
        : '';
    if (stTitleHtml || stPriceHtml || stMeta) {
      cartBarHtml = `\n${indent}  <div data-universal-product-meta="1" style="width: ${
        block.style.widthPercent
      }%; margin: -4px auto 8px auto; padding: 8px 10px; border-radius: 0 0 12px 12px; border: 1px solid rgba(15,23,42,0.1); border-top: 0; background: rgba(255,255,255,0.96); color: #0F172A; display: flex; flex-direction: column; gap: 5px; box-sizing: border-box;${
        peContainerCssWrap ? ` ${peContainerCssWrap};` : ''
      }">
${stTitleHtml ? `${indent}    ${stTitleHtml}\n` : ''}${stPriceHtml ? `${indent}    ${stPriceHtml}\n` : ''}${stMeta ? `${indent}    ${stMeta}\n` : ''}${indent}  </div>`;
    }
  } else if (hasProductBlockPeStrip) {
    const firstItem = primaryItems[0] as RawProductItemLike | undefined;
    const pbMeta = renderExportProductMetaHtml(
      block,
      firstItem || {
        title: block.content.cardTitle || block.content.trainingHeading,
        category: block.content.trainingBatch,
        description: block.content.cardSubtitle || block.content.trainingSubheading,
        price: block.content.cardPrice,
        promoBadge: block.content.cardBadge,
      },
      theme,
      sanitizeCssColor(theme.accentColor, '#059669'),
      {
        skip: {
          title: true,
          price: true,
          category: true,
          description: true,
        },
      }
    );
    if (pbMeta) {
      cartBarHtml = `\n${indent}  <div data-product-elements-meta="1" style="width: ${
        block.style.widthPercent
      }%; margin: -2px auto 8px auto; padding: 8px 12px; border-radius: 0 0 12px 12px; border: 1px solid rgba(15,23,42,0.08); border-top: 0; background: rgba(255,255,255,0.96); color: #0F172A; box-sizing: border-box;${
        peContainerCssWrap ? ` ${peContainerCssWrap};` : ''
      }">${pbMeta}</div>`;
    }
  }

  const finalCoreHtml =
    peContainerCssWrap && isProductBlockType(block.type)
      ? `${indent}<div data-pe-typo-scope="${escapeHtml(block.id)}" style="${peContainerCssWrap};">${html}</div>`
      : html;

  if (actionAttr || cartBarHtml) {
    return `${wrapWithStandardChrome(
      `${indent}<div data-universal-layer="${escapeHtml(block.id)}"${actionAttr}>\n${finalCoreHtml}${cartBarHtml}\n${indent}</div>`
    )}${actionSheetModalHtml}`;
  }
  if (actionSheetModalHtml) {
    return `${wrapWithStandardChrome(finalCoreHtml)}${actionSheetModalHtml}`;
  }
  return wrapWithStandardChrome(finalCoreHtml);
}

function renderExportProductMetaHtml(
  block: BuilderBlock,
  item: RawProductItemLike | null | undefined,
  theme: PageTheme,
  accentColor: string,
  opts?: {
    skip?: Partial<Record<'category' | 'promoBadge' | 'comparePrice' | 'description' | 'extraText' | 'rating' | 'stock' | 'shipping' | 'variants' | 'quantity' | 'wishlist' | 'title' | 'price', boolean>>;
    showUnitSold?: boolean;
  }
): string {
  const vis = resolveProductElementsVisibility(block.content, block.type, {
    showUnitSold: opts?.showUnitSold,
    hasItemData: {
      category: Boolean(item?.category?.trim()),
      extraText: Boolean(item?.extraText?.trim()),
      comparePrice: Boolean(item?.comparePrice?.trim() || item?.originalPrice?.trim()),
      promoBadge: Boolean(item?.promoBadge?.trim() || item?.badge?.trim() || item?.discountLabel?.trim()),
      stock: Boolean(item?.stockText?.trim()),
      shipping: Boolean(item?.shippingText?.trim()),
      rating: Boolean(item?.rating?.trim() || item?.ratingText?.trim() || item?.reviewCountText?.trim()),
    },
  });
  const data = resolveProductElementData(item, block.content, vis);
  const typo = resolveProductTypography(block.style, block.content, theme);
  const skip = opts?.skip ?? {};
  const safeAccent = sanitizeCssColor(accentColor, '#059669');
  const parts: string[] = [];

  const catCss = cssPropsToInlineStyle(typo.category);
  const badgeCss = cssPropsToInlineStyle(typo.promoBadge);
  const cpCss = cssPropsToInlineStyle(typo.comparePrice);
  const descCss = cssPropsToInlineStyle(typo.description);
  const extraTextCss = cssPropsToInlineStyle(typo.extraText);
  const metaCss = cssPropsToInlineStyle(typo.meta);

  const alignToJustifyCss = (a?: string): string => {
    const eff = a === 'left' || a === 'center' || a === 'right' ? a : typo.align;
    if (eff === 'center') return ' justify-content:center;';
    if (eff === 'right') return ' justify-content:flex-end;';
    return '';
  };

  const catJustify = alignToJustifyCss(typo.category.textAlign);
  const promoJustify = alignToJustifyCss(typo.promoBadge.textAlign);
  const metaJustify = alignToJustifyCss(typo.meta.textAlign);

  const showCat = !skip.category && vis.category && Boolean(data.category);
  const showPromo = !skip.promoBadge && vis.promoBadge && Boolean(data.promoBadge);
  if (showCat && showPromo && catJustify === promoJustify) {
    parts.push(
      `<div style="display:flex; flex-wrap:wrap; align-items:center; gap:5px;${catJustify}"><span style="display:inline-flex; align-items:center; padding:2px 8px; border-radius:9999px; background:#F1F5F9; color:#475569; font-size:10px; font-weight:700; letter-spacing:0.02em;${catCss ? ` ${catCss};` : ''}">${escapeHtml(data.category)}</span><span style="display:inline-flex; align-items:center; padding:2px 8px; border-radius:9999px; background:#EF4444; color:#FFFFFF; font-size:10px; font-weight:800;${badgeCss ? ` ${badgeCss};` : ''}">${escapeHtml(data.promoBadge)}</span></div>`
    );
  } else {
    if (showCat) {
      parts.push(
        `<div style="display:flex; flex-wrap:wrap; align-items:center; gap:5px;${catJustify}"><span style="display:inline-flex; align-items:center; padding:2px 8px; border-radius:9999px; background:#F1F5F9; color:#475569; font-size:10px; font-weight:700; letter-spacing:0.02em;${catCss ? ` ${catCss};` : ''}">${escapeHtml(data.category)}</span></div>`
      );
    }
    if (showPromo) {
      parts.push(
        `<div style="display:flex; flex-wrap:wrap; align-items:center; gap:5px;${promoJustify}"><span style="display:inline-flex; align-items:center; padding:2px 8px; border-radius:9999px; background:#EF4444; color:#FFFFFF; font-size:10px; font-weight:800;${badgeCss ? ` ${badgeCss};` : ''}">${escapeHtml(data.promoBadge)}</span></div>`
      );
    }
  }

  if (!skip.comparePrice && vis.comparePrice && data.comparePrice) {
    parts.push(
      `<div style="font-size:11px; color:#94A3B8; text-decoration:line-through; font-variant-numeric:tabular-nums;${cpCss ? ` ${cpCss};` : ''}">${escapeHtml(data.comparePrice)}</div>`
    );
  }

  if (!skip.description && vis.description && data.description) {
    parts.push(
      `<p style="margin:0; font-size:11.5px; line-height:1.45; opacity:0.8;${descCss ? ` ${descCss};` : ''}">${escapeHtml(data.description)}</p>`
    );
  }

  if (!skip.extraText && vis.extraText && data.extraText) {
    parts.push(
      `<p style="margin:0; font-size:11.5px; line-height:1.45; white-space:pre-line;${extraTextCss ? ` ${extraTextCss};` : ''}">${escapeHtml(data.extraText)}</p>`
    );
  }

  const chips: string[] = [];
  if (!skip.rating && vis.rating && (data.ratingText || data.reviewCountText)) {
    const rtText = [data.ratingText, data.reviewCountText ? `(${data.reviewCountText})` : '']
      .filter(Boolean)
      .join(' ');
    chips.push(
      `<span style="display:inline-flex; align-items:center; gap:3px; padding:2px 7px; border-radius:9999px; background:#FFFBEB; border:1px solid #FDE68A; color:#92400E; font-size:10px; font-weight:700;${metaCss ? ` ${metaCss};` : ''}">★ ${escapeHtml(rtText)}</span>`
    );
  }
  if (!skip.stock && vis.stock && data.stockText) {
    chips.push(
      `<span style="display:inline-flex; align-items:center; gap:3px; padding:2px 7px; border-radius:9999px; background:#ECFDF5; border:1px solid #A7F3D0; color:#047857; font-size:10px; font-weight:600;${metaCss ? ` ${metaCss};` : ''}">${escapeHtml(data.stockText)}</span>`
    );
  }
  if (!skip.shipping && vis.shipping && data.shippingText) {
    chips.push(
      `<span style="display:inline-flex; align-items:center; gap:3px; padding:2px 7px; border-radius:9999px; background:#F0F9FF; border:1px solid #BAE6FD; color:#0369A1; font-size:10px; font-weight:600;${metaCss ? ` ${metaCss};` : ''}">${escapeHtml(data.shippingText)}</span>`
    );
  }
  if (!skip.wishlist && vis.wishlist) {
    chips.push(
      `<button type="button" data-pe-wish="0" aria-label="Simpan favorit" style="display:inline-flex; align-items:center; gap:4px; padding:2px 8px; border-radius:9999px; background:#F8FAFC; border:1px solid #E2E8F0; color:#475569; font-size:10px; font-weight:600; cursor:pointer; font-family:inherit;">♡ <span>Favorit</span></button>`
    );
  }
  if (chips.length > 0) {
    parts.push(`<div style="display:flex; flex-wrap:wrap; align-items:center; gap:5px;${metaJustify}">${chips.join('')}</div>`);
  }

  if (!skip.variants && vis.variants && data.variants.length > 0) {
    const varBtns = data.variants
      .map((v, idx) => {
        const active = idx === 0;
        return `<button type="button" data-pe-variant="${escapeHtml(v)}" data-pe-accent="${safeAccent}" style="padding:2px 8px; border-radius:9999px; border:1px solid ${
          active ? safeAccent : '#CBD5E1'
        }; background:${active ? safeAccent : '#F8FAFC'}; color:${
          active ? '#FFFFFF' : '#334155'
        }; font-size:10px; font-weight:600; cursor:pointer; font-family:inherit;${
          metaCss ? ` ${metaCss};` : ''
        }">${escapeHtml(v)}</button>`;
      })
      .join('');
    parts.push(
      `<div data-pe-variants-group="1" style="display:flex; flex-wrap:wrap; align-items:center; gap:4px;${metaJustify}">${varBtns}</div>`
    );
  }

  if (!skip.quantity && vis.quantity) {
    parts.push(
      `<div data-pe-qty-box="1" style="display:inline-flex; align-items:center; gap:6px; padding:2px 6px; border-radius:9999px; border:1px solid #E2E8F0; background:#FFFFFF; width:fit-content;"><button type="button" data-pe-qty-dec="1" style="width:20px; height:20px; border-radius:9999px; border:0; background:#F1F5F9; color:#334155; font-weight:700; cursor:pointer;">-</button><span data-pe-qty-val="1" style="min-width:18px; text-align:center; font-size:11px; font-weight:800; font-variant-numeric:tabular-nums;">1</span><button type="button" data-pe-qty-inc="1" style="width:20px; height:20px; border-radius:9999px; border:0; background:${safeAccent}; color:#FFFFFF; font-weight:700; cursor:pointer;">+</button></div>`
    );
  }

  if (parts.length === 0) return '';
  const containerCss = cssPropsToInlineStyle(typo.container);
  return `<div data-pe-meta-supplement="1" style="display:flex; flex-direction:column; gap:5px; margin-top:4px;${containerCss ? ` ${containerCss};` : ''}">${parts.join('')}</div>`;
}

function renderBlockHtmlInner(
  block: BuilderBlock,
  theme: PageTheme,
  advance: AdvanceOptions,
  indent = '      ',
  inheritedTextColor?: string,
  whatsappCenter?: WhatsappCenterConfig,
  inUnifiedCard = false,
  inMergedContainerCard = false,
  cartCheckout?: GlobalCartCheckoutConfig
): string {
  const resolvedTextColor = resolveBlockTextColor(block.style, theme, inheritedTextColor);
  const nextInheritedTextColor =
    block.style.useThemeTextColor === false
      ? block.style.textColor
      : block.style.useThemeTextColor === undefined &&
        block.style.textColor &&
        block.style.textColor.trim().toLowerCase() !== theme.textColor.trim().toLowerCase()
      ? block.style.textColor
      : inheritedTextColor;
  const isHeroBanner =
    block.type === 'hero_profile' && block.content.heroVariant === 'banner';
  const isMergedSelfCarded =
    inMergedContainerCard ||
    (inUnifiedCard && isInnerCardBgMerged(block) && isSelfCardedBlockType(block.type));
  const css = styleObjectToCss(block.style, resolvedTextColor, {
    isHeroBanner,
    themeFontFamily: theme.fontFamily,
    inUnifiedCard: inUnifiedCard || inMergedContainerCard,
  });
  const hoverCls = block.style.hoverLift ? ' class="lynk-hover-lift"' : '';

  switch (block.type) {
    case 'container': {
      const children = block.children ?? [];
      const jumpAttr = block.label.trim()
        ? ` data-jump-title="${escapeHtml(block.label.trim().toLowerCase())}"`
        : '';
      const mode = block.content.containerLayoutMode || 'normal';

      if (mode === 'card_stack_3d') {
        const peekGap = Math.max(4, Math.min(64, Number(block.content.cardStackPeekGap ?? 16) || 16));
        const scaleStepPct = Math.max(
          3,
          Math.min(12, Number(block.content.cardStackScaleStep ?? 6) || 6)
        );
        const visibleCount = Math.max(
          2,
          Math.min(5, Math.round(Number(block.content.cardStackVisibleCount ?? 4) || 4))
        );
        const dir = block.content.cardStackDirection === 'bottom' ? 'bottom' : 'top';
        const isTop = dir === 'top';
        const swipeMode =
          block.content.cardStackSwipeMode === 'down_only' ||
          block.content.cardStackSwipeMode === 'up_only'
            ? block.content.cardStackSwipeMode
            : 'both';
        const allowDown = swipeMode !== 'up_only';
        const allowUp = swipeMode !== 'down_only';
        const cardWidthPct = Math.max(
          60,
          Math.min(100, Number(block.content.cardAnimCardWidthPct ?? 94) || 94)
        );
        const heightMode =
          block.content.cardAnimHeightMode === 'manual' ||
          block.content.cardAnimHeightMode === 'fit_screen'
            ? block.content.cardAnimHeightMode
            : 'auto';
        const cardHeightPx = Math.max(
          200,
          Math.min(760, Number(block.content.cardAnimHeightPx ?? 380) || 380)
        );
        const expandOverflow = block.content.cardStackExpandOverflow !== false;
        const expandLabel = (block.content.cardStackExpandLabel || '').trim() || 'Lihat Selengkapnya';
        // Scroll isi dalam card selalu dinonaktifkan pada Tumpukan Card 3D (slide atas/bawah)
        const speedMs = Math.max(
          180,
          Math.min(900, Number(block.content.sliderSpeedMs ?? 420) || 420)
        );
        const floatingShadow = block.content.cardAnimFloatingShadow !== false;
        const showDots = block.content.sliderShowDots !== false;
        const dotsPos = block.content.sliderDotsPosition ?? 'below';
        const isDotsOverlay = dotsPos === 'overlay';
        const showArrows = block.content.sliderShowArrows !== false;
        const loop = block.content.sliderLoop !== false ? '1' : '0';
        const autoplay = block.content.sliderAutoplay ? '1' : '0';
        const autoplayMs = Math.max(
          1500,
          Math.min(15000, Number(block.content.sliderAutoplayIntervalMs ?? 4200) || 4200)
        );
        const touchSwipe = block.content.sliderTouchSwipe !== false ? '1' : '0';
        const mouseDrag = block.content.sliderMouseDrag !== false ? '1' : '0';

        const computeOffset = (d: number) => {
          if (d <= 0) return 0;
          const comp = Math.max(0.74, 1 - Math.max(0, d - 1) * 0.06);
          const dist = peekGap * d * comp;
          return isTop ? -dist : dist;
        };
        const behindLayers = Math.min(Math.max(1, children.length - 1), visibleCount);
        const headroom = Math.ceil(Math.abs(computeOffset(behindLayers)) + 3);
        const scaleStep = scaleStepPct / 100;

        const cardsHtml = children
          .map((child, idx) => {
            const childHtml = renderBlockHtml(
              child,
              theme,
              advance,
              indent + '            ',
              nextInheritedTextColor,
              whatsappCenter
            );
            const isFront = idx === 0;
            const y = isFront ? 0 : computeOffset(Math.min(idx, visibleCount + 1));
            const sc = isFront ? 1 : Math.max(0.7, 1 - Math.min(idx, visibleCount + 1) * scaleStep);
            const op = isFront
              ? 1
              : idx > visibleCount
              ? 0
              : Math.max(0.22, 1 - idx * 0.14);
            const br = isFront ? 1 : Math.max(0.86, 1 - idx * 0.035);
            const z = Math.max(1, 30 - idx);
            const pe = idx <= visibleCount ? 'auto' : 'none';
            const sh = !floatingShadow
              ? ''
              : isFront
              ? 'box-shadow:0 20px 38px -12px rgba(15,23,42,0.24),0 4px 14px -4px rgba(15,23,42,0.10);'
              : 'box-shadow:0 10px 24px -10px rgba(15,23,42,0.18),0 2px 6px -2px rgba(15,23,42,0.08);';

            const shouldStretchToFill =
              heightMode !== 'auto' || (expandOverflow && idx > 0);
            const cardTitle = escapeHtml(child.label || `Card ${idx + 1}`);
            const expandOverlayHtml = expandOverflow
              ? `\n${indent}          <div class="lynk-stk3d-fade" aria-hidden="true" style="display:none;pointer-events:none;position:absolute;left:0;right:0;bottom:0;height:80px;z-index:32;background:linear-gradient(to bottom,rgba(15,23,42,0) 0%,rgba(15,23,42,0.12) 68%,rgba(15,23,42,0.24) 100%);"></div>` +
                `\n${indent}          <button type="button" class="lynk-stk3d-expand-btn" data-no-card-swipe="true" style="display:none;position:absolute;left:50%;transform:translateX(-50%);bottom:${
                  isDotsOverlay && showDots && children.length > 1 ? '42px' : '12px'
                };z-index:35;align-items:center;gap:6px;padding:6px 14px;border-radius:9999px;border:1px solid rgba(255,255,255,0.16);background:rgba(15,23,42,0.86);color:#FFFFFF;font-family:inherit;font-size:11px;font-weight:700;cursor:pointer;box-shadow:0 6px 18px rgba(15,23,42,0.24);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);white-space:nowrap;">&#x2922; ${escapeHtml(
                  expandLabel
                )}</button>`
              : '';

            return `${indent}      <div class="lynk-stk3d-card" data-stk-idx="${idx}" data-stk-label="${cardTitle}" style="position:absolute;inset:0;transform-origin:${
              isTop ? 'center top' : 'center bottom'
            };transform:translate3d(0,${y.toFixed(1)}px,0) scale(${sc.toFixed(
              4
            )});opacity:${op};${
              br < 0.995 ? `filter:brightness(${br.toFixed(3)});` : ''
            }z-index:${z};pointer-events:${pe};${
              !isFront ? 'cursor:pointer;' : ''
            }transition:transform ${speedMs}ms cubic-bezier(0.22,1,0.36,1),opacity ${Math.round(
              speedMs * 0.85
            )}ms ease,filter ${speedMs}ms ease;will-change:transform,opacity;">
${indent}        <div class="lynk-stk3d-shell" style="position:relative;width:100%;height:100%;border-radius:24px;${sh}overflow:hidden;">
${indent}          <div class="lynk-stk3d-body${
              shouldStretchToFill ? ' lynk-stk3d-body-fill' : ''
            }" style="width:100%;pointer-events:${isFront ? 'auto' : 'none'};">
${childHtml}
${indent}          </div>${expandOverlayHtml}
${indent}        </div>
${indent}      </div>`;
          })
          .join('\n');

        const arrowsHtml =
          showArrows && children.length > 1
            ? `\n${indent}    <div class="lynk-stk3d-arrows" style="position:absolute;right:8px;top:50%;transform:translateY(-50%);z-index:40;display:flex;flex-direction:column;gap:6px;">` +
              (allowUp
                ? `<button type="button" class="lynk-stk3d-prev" aria-label="${
                    swipeMode === 'up_only'
                      ? 'Card berikutnya (geser ke atas)'
                      : 'Card sebelumnya (ke atas)'
                  }" style="width:28px;height:28px;border-radius:9999px;border:1px solid rgba(15,23,42,0.14);background:rgba(255,255,255,0.92);color:#0F172A;font-size:13px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(15,23,42,0.14);">&#9650;</button>`
                : '') +
              (allowDown
                ? `<button type="button" class="lynk-stk3d-next" aria-label="Card berikutnya (ke bawah)" style="width:28px;height:28px;border-radius:9999px;border:1px solid rgba(15,23,42,0.14);background:rgba(255,255,255,0.92);color:#0F172A;font-size:13px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(15,23,42,0.14);">&#9660;</button>`
                : '') +
              `</div>`
            : '';

        const stkSi = resolveSlideIndicator(
          block.content.slideIndicator,
          dotsPos,
          isDotsOverlay ? '#FFFFFF' : theme.accentColor || '#17243D'
        );
        const stkSiAttrs = serializeSlideIndicatorAttrs(
          stkSi,
          'horizontal',
          Boolean(block.content.slideIndicator?.activeColor?.trim())
        );
        const stkContainerCss = buildIndicatorContainerInlineCss(stkSi, 'horizontal');
        const stkInnerHtml = renderExportSlideIndicatorInnerHtml(stkSi, {
          count: children.length,
          activeIndex: 0,
          orientation: 'horizontal',
          attrName: 'data-stk-dot',
          className: 'lynk-stk3d-dot',
          ariaPrefix: 'Card',
          extraAttrPerItem: () => (isDotsOverlay ? ' data-dot-overlay="1"' : ''),
        });
        const overlayDotsHtml =
          showDots && isDotsOverlay && children.length > 1
            ? `\n${indent}      <div class="lynk-stk3d-dots" ${stkSiAttrs} style="position:absolute;bottom:10px;left:50%;transform:translateX(-50%);z-index:45;${stkContainerCss};">${stkInnerHtml}</div>`
            : '';
        const belowDotsHtml =
          showDots && !isDotsOverlay && children.length > 1
            ? `\n${indent}  <div class="lynk-stk3d-dots" ${stkSiAttrs} style="${stkContainerCss};display:flex;width:fit-content;margin:0 auto 6px;">${stkInnerHtml}</div>`
            : '';

        return `${indent}<div${hoverCls}${jumpAttr} data-lb-stack3d="1" data-stk-gap="${peekGap}" data-stk-scale="${scaleStepPct}" data-stk-vis="${visibleCount}" data-stk-dir="${dir}" data-stk-swipe-mode="${swipeMode}" data-stk-height-mode="${heightMode}" data-stk-height="${cardHeightPx}" data-stk-expand="${
          expandOverflow ? '1' : '0'
        }" data-stk-speed="${speedMs}" data-stk-scroll="0" data-stk-shadow="${
          floatingShadow ? '1' : '0'
        }" data-stk-loop="${loop}" data-stk-autoplay="${autoplay}" data-stk-autoplay-interval="${autoplayMs}" data-stk-touch="${touchSwipe}" data-stk-mouse="${mouseDrag}" style="${css};position:relative;overflow:hidden;">
${indent}  <div class="lynk-stk3d-stage" data-stack-deck-stage="true" style="position:relative;width:100%;padding-top:${
          isTop ? headroom : 4
        }px;padding-bottom:${
          isTop ? (showDots && !isDotsOverlay ? 10 : 12) : headroom + 4
        }px;touch-action:${
          touchSwipe === '1' ? 'pan-x' : 'auto'
        };overflow:hidden;">
${indent}    <div class="lynk-stk3d-viewport" style="position:relative;margin:0 auto;width:${cardWidthPct}%;height:${cardHeightPx}px;perspective:1100px;${
          heightMode !== 'manual' ? 'transition:height 220ms ease;' : ''
        }">
${cardsHtml}${overlayDotsHtml}
${indent}    </div>${arrowsHtml}
${indent}  </div>${belowDotsHtml}
${indent}</div>`;
      }

      if (mode === 'widget_3d_slider' || mode === 'widget_3d_single') {
        const isSlider3D = mode === 'widget_3d_slider';
        const trigger = block.content.cardAnimTrigger ?? 'auto_interactive';
        const intensity = block.content.cardAnimIntensity ?? 'medium';
        const speed = block.content.cardAnimSpeed ?? 'normal';
        const defaultW = isSlider3D ? 56 : 58;
        const cardWidthPct = Math.max(
          40,
          Math.min(96, Number(block.content.cardAnimCardWidthPct ?? defaultW) || defaultW)
        );
        const floatingShadow = block.content.cardAnimFloatingShadow !== false;
        const sheen = block.content.cardAnimSheen !== false;
        const heightMode = block.content.cardAnimHeightMode ?? 'manual';
        const heightPx = Math.max(
          200,
          Math.min(760, Number(block.content.cardAnimHeightPx ?? 340) || 340)
        );
        const alignY = block.content.cardAnimAlignY ?? 'center';
        const innerScroll = block.content.cardAnimInnerScroll !== false;
        const gap = Math.max(4, Math.min(96, Number(block.content.sliderGap ?? 54)));
        const speedMs = Math.max(150, Math.min(1200, Number(block.content.sliderSpeedMs ?? 420) || 420));
        const loop = block.content.sliderLoop ? '1' : '0';
        const autoplay = block.content.sliderAutoplay ? '1' : '0';
        const autoplayMs = Math.max(
          1500,
          Math.min(15000, Number(block.content.sliderAutoplayIntervalMs ?? 4000) || 4000)
        );
        const showArrows = Boolean(block.content.sliderShowArrows);
        const showDots = block.content.sliderShowDots !== false;
        const dotsPos = block.content.sliderDotsPosition === 'overlay' ? 'overlay' : 'below';
        const touchSwipe = block.content.sliderTouchSwipe !== false ? '1' : '0';
        const mouseDrag = block.content.sliderMouseDrag !== false ? '1' : '0';

        const rxDeg = intensity === 'subtle' ? 3 : intensity === 'strong' ? 8 : 5;
        const ryDeg = intensity === 'subtle' ? 6.5 : intensity === 'strong' ? 15 : 11;
        const floatPx = intensity === 'subtle' ? 2.5 : intensity === 'strong' ? 6 : 4;
        const shadowShiftPx = intensity === 'subtle' ? 6 : intensity === 'strong' ? 15 : 10;
        const durSec = speed === 'slow' ? 7.4 : speed === 'fast' ? 3.4 : 5.2;
        const ambientOn = trigger === 'auto_interactive' || trigger === 'auto_only';
        const interactiveOn = trigger === 'auto_interactive' || trigger === 'interactive_only';

        const varsCss = `--w3d-rx-pos:${rxDeg}deg;--w3d-rx-neg:${-Math.round(rxDeg * 0.72 * 10) / 10}deg;--w3d-ry-pos:${ryDeg}deg;--w3d-ry-neg:${-ryDeg}deg;--w3d-float-up:${-floatPx}px;--w3d-float-dn:${Math.max(1, Math.round(floatPx * 0.5))}px;--w3d-sh-pos:${shadowShiftPx}px;--w3d-sh-neg:${-shadowShiftPx}px;--w3d-dur:${durSec}s;`;
        const stageJustify =
          alignY === 'top' ? 'flex-start' : alignY === 'stretch' ? 'stretch' : 'center';
        const stageAlign = stageJustify;
        const stageHeightCss =
          heightMode === 'manual'
            ? `min-height:${heightPx}px;display:flex;flex-direction:column;justify-content:${stageJustify};`
            : '';
        const innerMaxH =
          heightMode === 'manual' && innerScroll ? Math.max(150, heightPx - 56) : 0;

        const buildSceneSlot = (innerHtml: string, idx: number, isActive: boolean) => {
          const sideInitTransform =
            isSlider3D && !isActive ? 'perspective(840px) rotateY(-7deg) scale(0.92)' : '';
          const sheenEl =
            sheen && ambientOn
              ? `\n${indent}          <div class="lynk-w3d-sheen-wrap" style="pointer-events:none;position:absolute;inset:0;border-radius:26px;overflow:hidden;z-index:20;${isActive ? '' : 'display:none;'}"><div class="lynk-w3d-sheen-bar"></div></div>`
              : '';
          const slotStyle = isSlider3D
            ? `flex:0 0 ${cardWidthPct}%;width:${cardWidthPct}%;${idx < children.length - 1 ? `margin-right:${gap}px;` : ''}min-width:0;display:flex;align-items:${stageAlign};box-sizing:border-box;`
            : `width:100%;box-sizing:border-box;`;
          const baseShadow = !floatingShadow
            ? ''
            : isActive
            ? 'box-shadow:0 22px 38px -8px rgba(15,23,42,0.22),0 8px 18px -6px rgba(15,23,42,0.10);'
            : 'box-shadow:0 10px 24px -10px rgba(15,23,42,0.14);';
          const cardBoxCss = `position:relative;width:100%;border-radius:26px;${
            innerMaxH > 0 ? `max-height:${innerMaxH}px;overflow-y:auto;-webkit-overflow-scrolling:touch;` : ''
          }${sheen ? 'overflow-x:clip;' : ''}${baseShadow}transition:box-shadow 360ms ease;`;
          const shadowAnimCls = floatingShadow && isActive && ambientOn ? ' lynk-w3d-shadow-ambient' : '';

          return `${indent}    <div class="lynk-w3d-slot" data-w3d-idx="${idx}" style="${slotStyle}">
${indent}      <div class="lynk-w3d-scene" data-w3d-scene="${idx}" style="${varsCss}position:relative;width:100%;z-index:${isActive ? 5 : 2};opacity:${isActive ? 1 : 0.88};transition:transform ${speedMs}ms cubic-bezier(0.22,1,0.36,1),opacity ${speedMs}ms ease;${sideInitTransform ? `transform:${sideInitTransform};` : ''}">
${indent}        <div class="lynk-w3d-tilt${isActive && ambientOn ? ' lynk-w3d-tilt-ambient' : ''}" style="position:relative;z-index:10;width:100%;transform-style:preserve-3d;transition:transform 380ms cubic-bezier(0.22,1,0.36,1);">
${indent}          <div class="lynk-w3d-cardbox${shadowAnimCls}${innerMaxH > 0 ? ' lynk-hide-scrollbar' : ''}" style="${cardBoxCss}">
${innerHtml}${sheenEl}
${indent}          </div>
${indent}        </div>
${indent}      </div>
${indent}    </div>`;
        };

        const trackWrapHtml = isSlider3D
          ? `${indent}  <div class="lynk-w3d-track" style="display:flex;flex-direction:row;flex-wrap:nowrap;width:100%;align-items:${stageAlign};transform:translate3d(${(100 - cardWidthPct) / 2}%,0,0);transition:transform ${speedMs}ms cubic-bezier(0.22,1,0.36,1);will-change:transform;">
${children
  .map((child, idx) =>
    buildSceneSlot(
      renderBlockHtml(
        child,
        theme,
        advance,
        indent + '          ',
        nextInheritedTextColor,
        whatsappCenter
      ),
      idx,
      idx === 0
    )
  )
  .join('\n')}
${indent}  </div>`
          : `${indent}  <div class="lynk-w3d-single" style="width:${cardWidthPct}%;margin:0 auto;display:flex;flex-direction:column;">
${buildSceneSlot(
  `${indent}          <div style="width:100%;display:flex;flex-direction:column;gap:8px;">\n` +
    children
      .map((child) =>
        renderBlockHtml(
          child,
          theme,
          advance,
          indent + '            ',
          nextInheritedTextColor,
          whatsappCenter
        )
      )
      .join('\n') +
    `\n${indent}          </div>`,
  0,
  true
)}
${indent}  </div>`;

        const arrowsHtml =
          isSlider3D && showArrows && children.length > 1
            ? `\n${indent}  <button type="button" class="lynk-w3d-prev" aria-label="Card sebelumnya" style="position:absolute;left:6px;top:50%;transform:translateY(-50%);z-index:20;width:28px;height:28px;border-radius:9999px;border:1px solid rgba(15,23,42,0.14);background:rgba(255,255,255,0.92);color:#0F172A;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(15,23,42,0.14);">&lsaquo;</button>` +
              `\n${indent}  <button type="button" class="lynk-w3d-next" aria-label="Card berikutnya" style="position:absolute;right:6px;top:50%;transform:translateY(-50%);z-index:20;width:28px;height:28px;border-radius:9999px;border:1px solid rgba(15,23,42,0.14);background:rgba(255,255,255,0.92);color:#0F172A;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(15,23,42,0.14);">&rsaquo;</button>`
            : '';

        const isDotsOverlay = dotsPos === 'overlay';
        const w3dSi = resolveSlideIndicator(
          block.content.slideIndicator,
          dotsPos,
          isDotsOverlay ? '#FFFFFF' : theme.accentColor || '#17243D'
        );
        const w3dSiAttrs = serializeSlideIndicatorAttrs(
          w3dSi,
          'horizontal',
          Boolean(block.content.slideIndicator?.activeColor?.trim())
        );
        const w3dContainerCss = buildIndicatorContainerInlineCss(w3dSi, 'horizontal');
        const w3dInnerHtml = renderExportSlideIndicatorInnerHtml(w3dSi, {
          count: children.length,
          activeIndex: 0,
          orientation: 'horizontal',
          attrName: 'data-w3d-dot',
          className: 'lynk-w3d-dot',
          ariaPrefix: 'Card',
          extraAttrPerItem: () => (isDotsOverlay ? ' data-dot-overlay="1"' : ''),
        });
        const dotsHtml =
          isSlider3D && showDots && children.length > 1
            ? `\n${indent}  <div class="lynk-w3d-dots" ${w3dSiAttrs} style="${
                isDotsOverlay
                  ? `position:absolute;bottom:10px;left:50%;transform:translateX(-50%);z-index:20;${w3dContainerCss};`
                  : `${w3dContainerCss};display:flex;width:fit-content;margin:0 auto 8px;`
              }">${w3dInnerHtml}</div>`
            : '';

        return `${indent}<div${hoverCls}${jumpAttr} data-lb-widget3d="1" data-w3d-mode="${mode}" data-w3d-width="${cardWidthPct}" data-w3d-gap="${gap}" data-w3d-speed="${speedMs}" data-w3d-loop="${loop}" data-w3d-autoplay="${autoplay}" data-w3d-autoplay-interval="${autoplayMs}" data-w3d-touch="${touchSwipe}" data-w3d-mouse="${mouseDrag}" data-w3d-ambient="${ambientOn ? '1' : '0'}" data-w3d-interactive="${interactiveOn ? '1' : '0'}" data-w3d-rx="${rxDeg}" data-w3d-ry="${ryDeg}" data-w3d-sh="${shadowShiftPx}" data-w3d-shadow="${floatingShadow ? '1' : '0'}" style="${css};position:relative;overflow-x:clip;overflow-y:visible;">
${indent}  <div class="lynk-w3d-stage" data-w3d-outer-track="true" style="position:relative;width:100%;padding:28px 0;${stageHeightCss}touch-action:${isSlider3D ? 'pan-y' : 'auto'};overflow-x:clip;overflow-y:visible;">
${trackWrapHtml}${arrowsHtml}
${indent}  </div>${dotsHtml}
${indent}</div>`;
      }

      if ((mode === 'slider_horizontal' || mode === 'slider_vertical') && children.length > 0) {
        const isHoriz = mode === 'slider_horizontal';
        const visibleItems = Math.max(
          1,
          Math.min(6, Number(block.content.sliderVisibleItems || 1))
        );
        const gap = Math.max(0, Math.min(48, Number(block.content.sliderGap ?? 12)));
        const speedMs = Math.max(100, Math.min(3000, Number(block.content.sliderSpeedMs ?? 350)));
        const transition = block.content.sliderTransition || 'smooth';
        const loop = block.content.sliderLoop ? '1' : '0';
        const autoplay = block.content.sliderAutoplay ? '1' : '0';
        const autoplayMs = Math.max(
          1000,
          Math.min(20000, Number(block.content.sliderAutoplayIntervalMs ?? 3500))
        );
        const showArrows = block.content.sliderShowArrows !== false;
        const showDots = block.content.sliderShowDots !== false;
        const touchSwipe = block.content.sliderTouchSwipe !== false ? '1' : '0';
        const mouseDrag = block.content.sliderMouseDrag !== false ? '1' : '0';
        const snap = block.content.sliderSnap !== false ? '1' : '0';
        const overflowMode = block.content.sliderOverflow || 'hidden';

        const slideItemsHtml = children
          .map((child, idx) => {
            const childHtml = renderBlockHtml(
              child,
              theme,
              advance,
              indent + '      ',
              nextInheritedTextColor,
              whatsappCenter
            );
            const itemFlex = isHoriz
              ? `flex: 0 0 calc((100% - ${Math.max(0, visibleItems - 1) * gap}px) / ${visibleItems}); min-width: 0;`
              : `flex: 0 0 auto; width: 100%;`;
            const snapStyle = snap === '1' ? 'scroll-snap-align: start;' : '';
            return `${indent}    <div class="lynk-cslider-item" data-cslider-idx="${idx}" style="${itemFlex} ${snapStyle} box-sizing: border-box;">\n${childHtml}\n${indent}    </div>`;
          })
          .join('\n');

        const showScrollbar = Boolean(block.content.sliderShowScrollbar);
        const scrollbarTrackCss = showScrollbar ? '' : ' scrollbar-width: none;';
        const trackStyle = isHoriz
          ? `display: flex; flex-direction: row; gap: ${gap}px; overflow-x: auto; scroll-behavior: ${
              transition === 'instant' ? 'auto' : 'smooth'
            }; ${
              snap === '1' ? 'scroll-snap-type: x mandatory;' : ''
            }${scrollbarTrackCss} -webkit-overflow-scrolling: touch;`
          : `display: flex; flex-direction: column; gap: ${gap}px; overflow-y: auto; max-height: ${Math.max(
              240,
              block.style.maxHeight || 380
            )}px; scroll-behavior: ${transition === 'instant' ? 'auto' : 'smooth'}; ${
              snap === '1' ? 'scroll-snap-type: y mandatory;' : ''
            }${scrollbarTrackCss} -webkit-overflow-scrolling: touch;`;
        const trackClass = showScrollbar ? 'lynk-cslider-track' : 'lynk-cslider-track lynk-hide-scrollbar';

        const arrowsHtml =
          showArrows && children.length > 1
            ? `\n${indent}  <button type="button" class="lynk-cslider-prev" aria-label="Slide sebelumnya" style="position: absolute; ${
                isHoriz ? 'left: 6px; top: 50%; transform: translateY(-50%);' : 'right: 8px; top: 8px;'
              } z-index: 6; width: 28px; height: 28px; border-radius: 9999px; border: 1px solid rgba(15,23,42,0.14); background: rgba(255,255,255,0.92); color: #0F172A; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; box-shadow: 0 2px 6px rgba(15,23,42,0.12);">${
                isHoriz ? '&lsaquo;' : '&uarr;'
              }</button>` +
              `\n${indent}  <button type="button" class="lynk-cslider-next" aria-label="Slide berikutnya" style="position: absolute; ${
                isHoriz ? 'right: 6px; top: 50%; transform: translateY(-50%);' : 'right: 8px; bottom: 8px;'
              } z-index: 6; width: 28px; height: 28px; border-radius: 9999px; border: 1px solid rgba(15,23,42,0.14); background: rgba(255,255,255,0.92); color: #0F172A; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; box-shadow: 0 2px 6px rgba(15,23,42,0.12);">${
                isHoriz ? '&rsaquo;' : '&darr;'
              }</button>`
            : '';

        const dotsPosition = block.content.sliderDotsPosition ?? 'below';
        const isDotsOverlay = dotsPosition === 'overlay';
        const dotsAccent = theme.accentColor || '#00C98A';
        const csSi = resolveSlideIndicator(block.content.slideIndicator, dotsPosition, dotsAccent);
        const csSiAttrs = serializeSlideIndicatorAttrs(
          csSi,
          'horizontal',
          Boolean(block.content.slideIndicator?.activeColor?.trim())
        );
        const csContainerCss = buildIndicatorContainerInlineCss(csSi, 'horizontal');
        const csInnerHtml = renderExportSlideIndicatorInnerHtml(csSi, {
          count: children.length,
          activeIndex: 0,
          orientation: 'horizontal',
          attrName: 'data-cslider-dot',
          className: 'lynk-cslider-dot',
          ariaPrefix: 'Slide',
          extraAttrPerItem: () => (isDotsOverlay ? ' data-dot-overlay="1"' : ''),
        });
        const dotsHtml =
          showDots && children.length > 1
            ? `\n${indent}  <div class="lynk-cslider-dots" ${csSiAttrs} style="${
                isDotsOverlay
                  ? `position: absolute; bottom: 10px; left: 50%; transform: translateX(-50%); z-index: 8; ${csContainerCss};`
                  : `${csContainerCss}; display: flex; width: fit-content; margin: 8px auto 0;`
              }">${csInnerHtml}</div>`
            : '';

        return `${indent}<div${hoverCls}${jumpAttr} data-lb-cslider="1" data-slider-accent="${escapeHtml(
          dotsAccent
        )}" data-slider-mode="${mode}" data-visible-items="${visibleItems}" data-gap="${gap}" data-speed="${speedMs}" data-transition="${transition}" data-loop="${loop}" data-autoplay="${autoplay}" data-autoplay-interval="${autoplayMs}" data-touch-swipe="${touchSwipe}" data-mouse-drag="${mouseDrag}" data-snap="${snap}" data-overflow="${overflowMode}" style="${css}; position: relative; overflow: ${overflowMode};">
${indent}  <div class="${trackClass}" style="${trackStyle}">
${slideItemsHtml}
${indent}  </div>${arrowsHtml}${dotsHtml}
${indent}</div>`;
      }

      const containerMergeInfo = !inMergedContainerCard
        ? isContainerMergingInnerCard(block)
        : {
            merged: false,
            primaryChild: null,
            directChild: null,
            wrapperIds: [],
            flushInner: false,
            isInnerContainerCard: false,
          };
      if (
        containerMergeInfo.merged &&
        containerMergeInfo.primaryChild &&
        containerMergeInfo.directChild
      ) {
        const mergedSurface = resolveCardSurfaceStyle(containerMergeInfo.primaryChild, theme, {
          fallbackTextColor: resolvedTextColor,
          outerContainer: block,
        });
        const cssVarsStr = mergedSurface.cssVars
          ? Object.entries(mergedSurface.cssVars)
              .map(([k, v]) => ` ${k}:${v};`)
              .join('')
          : '';
        const bgImgCss = mergedSurface.cardBgImage
          ? ` background-image:${mergedSurface.cardBgImage};`
          : '';
        const primaryDirectIdx = children.findIndex(
          (c) => c.id === containerMergeInfo.directChild?.id
        );
        const mergedBodyInherited = mergedSurface.isDarkBody
          ? '#FFFFFF'
          : nextInheritedTextColor;
        const mergedInner = children
          .map((child, childIdx) => {
            if (isMergedContainerHeaderChild(child, childIdx, primaryDirectIdx)) {
              const adaptedHeader = applyMergedHeaderContrastToBlock(child, mergedSurface);
              const headerBgCss = containerMergeInfo.flushInner
                ? mergedSurface.headerBgImage
                  ? ` background-color:${sanitizeCssColor(mergedSurface.headerBg, mergedSurface.cardBg)}; background-image:${mergedSurface.headerBgImage};`
                  : mergedSurface.headerBg
                  ? ` background-color:${sanitizeCssColor(mergedSurface.headerBg, mergedSurface.cardBg)};`
                  : ''
                : '';
              const headerPad = containerMergeInfo.flushInner
                ? mergedSurface.seamlessTopArch
                  ? '14px 16px 4px 16px'
                  : '14px 16px 6px 16px'
                : '0px 0px 8px 0px';
              const rowHtml = renderBlockHtml(
                adaptedHeader,
                theme,
                advance,
                indent + '    ',
                mergedSurface.headerTextColor,
                whatsappCenter,
                false,
                cartCheckout
              );
              return `${indent}  <div style="position:relative; z-index:35; padding:${headerPad};${headerBgCss}">\n${rowHtml}\n${indent}  </div>`;
            }
            if (child.id === containerMergeInfo.directChild?.id) {
              return renderBlockHtml(
                child,
                theme,
                advance,
                indent + '  ',
                mergedBodyInherited,
                whatsappCenter,
                true,
                cartCheckout
              );
            }
            const extraHtml = renderBlockHtml(
              child,
              theme,
              advance,
              indent + '    ',
              mergedBodyInherited,
              whatsappCenter,
              false,
              cartCheckout
            );
            return extraHtml
              ? `${indent}  <div style="padding:${containerMergeInfo.flushInner ? '8px 14px' : '8px 0 0 0'};">\n${extraHtml}\n${indent}  </div>`
              : '';
          })
          .filter(Boolean)
          .join('\n');
        const outerPadCss = containerMergeInfo.flushInner ? ' padding:0;' : '';
        return `${indent}<div${hoverCls}${jumpAttr} data-merged-card-root="1" style="${css}; background-color:${sanitizeCssColor(
          mergedSurface.cardBg,
          '#FFFFFF'
        )};${bgImgCss}${cssVarsStr}${outerPadCss} overflow:hidden;">\n${mergedInner}\n${indent}</div>`;
      }

      const isPassthroughMergedWrapper =
        !inMergedContainerCard && isMergedCardPassthroughWrapper(block);
      if (isPassthroughMergedWrapper) {
        const innerFlush = children
          .map((child) =>
            renderBlockHtml(
              {
                ...child,
                style: {
                  ...child.style,
                  marginTop: 0,
                  marginBottom: 0,
                  widthPercent: 100,
                },
              },
              theme,
              advance,
              indent + '  ',
              nextInheritedTextColor,
              whatsappCenter,
              false,
              cartCheckout
            )
          )
          .filter(Boolean)
          .join('\n');
        return `${indent}<div${hoverCls}${jumpAttr} style="${css}; padding:0; background:transparent; border:none; box-shadow:none; min-height:0; overflow:hidden;">\n${innerFlush}\n${indent}</div>`;
      }

      const isIntermediateMergedWrapper =
        inMergedContainerCard &&
        children.length === 1 &&
        !children.some(isSectionHeaderRowBlock) &&
        Boolean(findPrimaryMergedCardMatch(block));
      const isMergedLeafContainerCard =
        inMergedContainerCard && !isIntermediateMergedWrapper;

      const inner = children
        .map((child) =>
          renderBlockHtml(
            child,
            theme,
            advance,
            indent + '  ',
            nextInheritedTextColor,
            whatsappCenter,
            isIntermediateMergedWrapper,
            cartCheckout
          )
        )
        .filter(Boolean)
        .join('\n');
      if (isMergedLeafContainerCard) {
        const s = block.style;
        const padX = s.paddingX ?? s.padding;
        const pt = s.paddingTop ?? s.padding;
        const pb = s.paddingBottom ?? s.padding;
        const pl = s.paddingLeft ?? padX;
        const pr = s.paddingRight ?? padX;
        const leafPad =
          pt === 0 && pb === 0 && pl === 0 && pr === 0
            ? '14px'
            : `${pt}px ${pr}px ${pb}px ${pl}px`;
        return `${indent}<div${hoverCls}${jumpAttr} style="${css}; padding:${leafPad};">\n${inner}\n${indent}</div>`;
      }
      return `${indent}<div${hoverCls}${jumpAttr} style="${css}">\n${inner}\n${indent}</div>`;
    }

    case 'toggle_container': {
      const defaultOpen = Boolean(block.content.toggleDefaultOpen);
      const showLabel = block.content.toggleShowLabel || 'Tampilkan Konten';
      const hideLabel = block.content.toggleHideLabel || showLabel;
      const btnBg = block.content.toggleButtonBg || theme.accentColor;
      const btnText = block.content.toggleButtonText || '#FFFFFF';
      const btnStyle = block.content.toggleButtonStyle ?? 'solid';
      const btnRadius = Math.min(block.style.borderRadius, 12);
      const btnCss =
        btnStyle === 'outline'
          ? `width: 100%; padding: 10px 14px; border-radius: ${btnRadius}px; border: 1.5px solid ${btnBg}; background: transparent; color: ${btnBg}; font-size: 14px; font-weight: 600; display: flex; align-items: center; justify-content: space-between; gap: 8px; cursor: pointer; font-family: inherit; box-sizing: border-box;`
          : `width: 100%; padding: 10px 14px; border-radius: ${btnRadius}px; border: 0; background: ${btnBg}; color: ${btnText}; font-size: 14px; font-weight: 600; display: flex; align-items: center; justify-content: space-between; gap: 8px; cursor: pointer; font-family: inherit; box-sizing: border-box;`;
      const inner = (block.children ?? [])
        .map((child) =>
          renderBlockHtml(child, theme, advance, indent + '    ', nextInheritedTextColor)
        )
        .filter(Boolean)
        .join('\n');
      const initialLabel = defaultOpen ? hideLabel : showLabel;
      const chevronRot = defaultOpen ? 'rotate(180deg)' : 'rotate(0deg)';
      const leftIconId = resolveButtonIcon(block.content.toggleButtonIcon, showLabel);
      const leftIconSvg = renderButtonIconSvgString(leftIconId, 16, block.content.toggleButtonIconUrl);
      return `${indent}<div data-toggle-box style="${css}">
${indent}  <button type="button" data-toggle-btn data-show-label="${escapeHtml(showLabel)}" data-hide-label="${escapeHtml(
        hideLabel
      )}" aria-expanded="${defaultOpen ? 'true' : 'false'}" style="${btnCss}">
${indent}    <span style="display: inline-flex; align-items: center; gap: 8px; min-width: 0;">${leftIconSvg}<span data-toggle-label style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${escapeHtml(
        initialLabel
      )}</span></span>
${indent}    <svg data-toggle-chevron viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink: 0; transition: transform 0.2s ease; transform: ${chevronRot};" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
${indent}  </button>
${indent}  <div data-toggle-panel style="display: ${defaultOpen ? 'block' : 'none'}; margin-top: 12px;">
${inner}
${indent}  </div>
${indent}</div>`;
    }

    case 'bottom_sheet': {
      const safeId = block.id.replace(/[^a-zA-Z0-9_-]/g, '');
      const sheetId = `sheet_${safeId}`;
      const triggerStyle = block.content.sheetTriggerStyle ?? 'icon';
      const triggerLabel = block.content.sheetTriggerLabel ?? 'Lokasi Maps';
      const triggerSublabel = block.content.sheetTriggerSublabel ?? '';
      const triggerBg = block.content.sheetTriggerBg || theme.accentColor;
      const triggerText = block.content.sheetTriggerText || '#FFFFFF';
      const iconSize = Math.max(36, Math.min(72, block.content.sheetIconSize ?? 52));
      const glyphSize = Math.round(iconSize * 0.44);
      const iconId = resolveButtonIcon(block.content.sheetTriggerIcon ?? 'map-pin', triggerLabel);
      const iconSvg =
        renderButtonIconSvgString(
          iconId,
          triggerStyle === 'icon' ? glyphSize : 16,
          block.content.sheetTriggerIconUrl
        ) ||
        `<svg viewBox="0 0 24 24" width="${
          triggerStyle === 'icon' ? glyphSize : 16
        }" height="${
          triggerStyle === 'icon' ? glyphSize : 16
        }" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 15h18"/><path d="m9 10 3-3 3 3"/></svg>`;
      const sheetTitle = block.content.sheetTitle?.trim() || 'Bottom Sheet';
      const align = block.style.align;
      const justify = align === 'left' ? 'flex-start' : align === 'right' ? 'flex-end' : 'center';
      const btnRadius = Math.min(block.style.borderRadius, 14);
      const inner = (block.children ?? [])
        .map((child) =>
          renderBlockHtml(child, theme, advance, indent + '        ', theme.textColor)
        )
        .filter(Boolean)
        .join('\n');

      let triggerHtml = '';
      if (triggerStyle === 'icon') {
        const labelHtml = triggerLabel.trim()
          ? `<span style="font-size: 12px; font-weight: 600; line-height: 1.25;">${escapeHtml(
              triggerLabel
            )}</span>`
          : '';
        const sublabelHtml = triggerSublabel.trim()
          ? `<span style="font-size: 11px; opacity: 0.72; line-height: 1.25;">${escapeHtml(
              triggerSublabel
            )}</span>`
          : '';
        triggerHtml = `<button type="button" data-sheet-open="${sheetId}" style="display: inline-flex; flex-direction: column; align-items: center; gap: 6px; border: 0; background: transparent; color: inherit; cursor: pointer; padding: 0; font-family: inherit;">
${indent}    <span style="width: ${iconSize}px; height: ${iconSize}px; border-radius: 9999px; background: ${triggerBg}; color: ${triggerText}; display: flex; align-items: center; justify-content: center; box-shadow: 0 6px 16px rgba(15, 23, 42, 0.16);">${iconSvg}</span>${labelHtml}${sublabelHtml}
${indent}  </button>`;
      } else if (triggerStyle === 'pill') {
        const sublabelHtml = triggerSublabel.trim()
          ? `<span style="display: block; font-size: 10px; opacity: 0.85; line-height: 1.2; margin-top: 2px;">${escapeHtml(
              triggerSublabel
            )}</span>`
          : '';
        triggerHtml = `<button type="button" data-sheet-open="${sheetId}" style="display: inline-flex; align-items: center; gap: 10px; padding: 10px 16px; border: 0; border-radius: 9999px; background: ${triggerBg}; color: ${triggerText}; cursor: pointer; font-family: inherit; box-shadow: 0 4px 12px rgba(15, 23, 42, 0.14);">
${indent}    ${iconSvg}<span style="text-align: left; min-width: 0;"><span style="display: block; font-size: 12px; font-weight: 700; line-height: 1.2;">${escapeHtml(
          triggerLabel || 'Buka Panel'
        )}</span>${sublabelHtml}</span>
${indent}  </button>`;
      } else {
        triggerHtml = `<button type="button" data-sheet-open="${sheetId}" style="width: 100%; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 11px 16px; border: 0; border-radius: ${btnRadius}px; background: ${triggerBg}; color: ${triggerText}; font-size: 14px; font-weight: 600; cursor: pointer; font-family: inherit; box-shadow: 0 4px 12px rgba(15, 23, 42, 0.12); box-sizing: border-box;">
${indent}    ${iconSvg}<span>${escapeHtml(triggerLabel || 'Buka Bottom Sheet')}</span>
${indent}  </button>`;
      }

      const sheetPos = block.content.sheetPosition ?? 'bottom';
      return `${indent}<div style="${css}; display: flex; justify-content: ${justify};">
${indent}  ${triggerHtml}
${indent}  <div id="${sheetId}" data-bottom-sheet data-sheet-pos="${sheetPos}" class="lynk-sheet-backdrop lynk-sheet-pos-${sheetPos}" role="dialog" aria-modal="true" aria-label="${escapeHtml(
        sheetTitle
      )}">
${indent}    <div class="lynk-sheet-panel" style="background-color: ${theme.cardBg}; color: ${
        theme.textColor
      }; border-top: 1px solid ${theme.borderColor};">
${indent}      <div class="lynk-sheet-header" style="border-bottom: 1px solid ${theme.borderColor};">
${indent}        <div class="lynk-sheet-handle"></div>
${indent}        <div style="width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 8px;">
${indent}          <div style="font-size: 15px; font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${escapeHtml(
        sheetTitle
      )}</div>
${indent}          <button type="button" data-sheet-close aria-label="Tutup Bottom Sheet" style="width: 30px; height: 30px; border-radius: 9999px; border: 0; background: rgba(148, 163, 184, 0.16); color: inherit; font-size: 14px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">&#10005;</button>
${indent}        </div>
${indent}      </div>
${indent}      <div class="lynk-sheet-body">
${inner || `${indent}        <div style="padding: 28px 0; text-align: center; font-size: 12px; opacity: 0.65;">Belum ada konten di dalam Bottom Sheet.</div>`}
${indent}      </div>
${indent}    </div>
${indent}  </div>
${indent}</div>`;
    }

    case 'menu_icon': {
      const c = block.content;
      const safeId = block.id.replace(/[^a-zA-Z0-9_-]/g, '');
      const sheetId = `sheet_mico_${safeId}`;
      const shape = c.menuIconShape ?? block.style.shapePreset ?? 'circle';
      const radiusCss =
        shape === 'circle' || shape === 'pill'
          ? '9999px'
          : shape === 'square'
          ? '0px'
          : `${Math.max(0, Math.min(48, c.menuIconRadius ?? block.style.borderRadius ?? 14))}px`;
      const size = Math.max(36, Math.min(160, c.menuIconSize ?? 64));
      const imgSize =
        typeof c.menuIconImageSize === 'number' && Number.isFinite(c.menuIconImageSize) && c.menuIconImageSize > 0
          ? Math.max(16, Math.min(160, Math.round(c.menuIconImageSize)))
          : null;
      const fit = c.menuIconImageFit ?? 'cover';
      const imgSrc = (c.menuIconImage ?? '').trim();
      const showLabel = c.menuIconShowLabel !== false;
      const iconLabel = c.menuIconLabel ?? 'Menu Icon';
      const bgColor = c.menuIconBg || theme.accentColor;
      const labelColor =
        block.style.useThemeTextColor === false
          ? block.style.textColor || c.menuIconTextColor || resolvedTextColor
          : c.menuIconTextColor || resolvedTextColor;
      const labelFontSize =
        block.style.fontSize && Number.isFinite(block.style.fontSize)
          ? Math.max(10, Math.min(42, Math.round(block.style.fontSize)))
          : c.variant === 'h1'
          ? 18
          : c.variant === 'h2'
          ? 15
          : 12;
      const labelFontWeight =
        block.style.fontWeightCss ||
        (c.fontWeight === 'bold' ? '700' : c.fontWeight === 'normal' ? '400' : '600');
      const labelLineHeight =
        block.style.lineHeight && Number.isFinite(block.style.lineHeight)
          ? String(block.style.lineHeight)
          : '1.25';
      const action = c.menuIconAction ?? 'sheet';
      const sheetPos = c.menuIconSheetPosition ?? 'bottom';
      const targetId = (c.menuIconTargetBlockId ?? '').trim();
      const sheetTitle = c.sheetTitle?.trim() || 'Menu Panel';
      const align = block.style.align;
      const justify = align === 'left' ? 'flex-start' : align === 'right' ? 'flex-end' : 'center';

      const iconZoom =
        typeof c.menuIconImageZoom === 'number' && Number.isFinite(c.menuIconImageZoom)
          ? Math.max(50, Math.min(250, c.menuIconImageZoom))
          : 100;
      const iconZoomCss =
        iconZoom !== 100
          ? ` transform: scale(${(iconZoom / 100).toFixed(2)}); transform-origin: center center;`
          : '';
      const imgStyle = imgSize
        ? `width: ${imgSize}px; height: ${imgSize}px; object-fit: ${fit}; display: block;${iconZoomCss}`
        : `width: 100%; height: 100%; object-fit: ${fit}; display: block;${iconZoomCss}`;

      const visualHtml = imgSrc
        ? `<img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(
            iconLabel
          )}" referrerpolicy="no-referrer" style="${imgStyle}" />`
        : `<svg viewBox="0 0 24 24" width="${Math.round(size * 0.44)}" height="${Math.round(
            size * 0.44
          )}" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.3 10a.7.7 0 0 1-.626-1.079L11.4 3a.7.7 0 0 1 1.198-.043L16.3 8.9a.7.7 0 0 1-.572 1.1Z"/><rect x="3" y="14" width="7" height="7" rx="1"/><circle cx="17.5" cy="17.5" r="3.5"/></svg>`;

      const labelHtml =
        showLabel && iconLabel.trim()
          ? `<span style="font-size: ${labelFontSize}px; font-weight: ${labelFontWeight}; line-height: ${labelLineHeight}; color: ${escapeHtml(
              labelColor
            )}; text-align: ${align};">${escapeHtml(iconLabel)}</span>`
          : '';

      const safeActionUrl = sanitizeExternalUrl(c.actionUrl, '');
      const triggerAttr =
        action === 'card'
          ? `data-jump-block="${escapeHtml(targetId)}"`
          : action === 'page'
          ? `data-open-page="${escapeHtml(c.actionTargetPageId || 'home')}"`
          : action === 'url'
          ? `data-action-url="${escapeHtml(safeActionUrl)}"`
          : action === 'back'
          ? `data-page-back="1" data-back-target="${escapeHtml(c.backTargetPageId || '')}"`
          : `data-sheet-open="${sheetId}"`;

      const iconWidthCss = shape === 'pill' ? `${Math.round(size * 1.45)}px` : `${size}px`;
      const triggerHtml = `<button type="button" ${triggerAttr} style="display: inline-flex; flex-direction: column; align-items: center; gap: 6px; border: 0; background: transparent; color: inherit; cursor: pointer; padding: 0; font-family: inherit;">
${indent}    <span style="width: ${iconWidthCss}; height: ${size}px; border-radius: ${radiusCss}; background: ${escapeHtml(
        bgColor
      )}; display: flex; align-items: center; justify-content: center; overflow: hidden; box-shadow: 0 6px 16px rgba(15, 23, 42, 0.16);">${visualHtml}</span>${labelHtml}
${indent}  </button>`;

      if (action !== 'sheet') {
        return `${indent}<div style="${css}; display: flex; justify-content: ${justify};">
${indent}  ${triggerHtml}
${indent}</div>`;
      }

      const inner = (block.children ?? [])
        .map((child) =>
          renderBlockHtml(child, theme, advance, indent + '        ', theme.textColor)
        )
        .filter(Boolean)
        .join('\n');
      const handleHtml =
        sheetPos === 'bottom' || sheetPos === 'top'
          ? `${indent}        <div class="lynk-sheet-handle"></div>\n`
          : '';

      return `${indent}<div style="${css}; display: flex; justify-content: ${justify};">
${indent}  ${triggerHtml}
${indent}  <div id="${sheetId}" data-bottom-sheet data-sheet-pos="${sheetPos}" class="lynk-sheet-backdrop lynk-sheet-pos-${sheetPos}" role="dialog" aria-modal="true" aria-label="${escapeHtml(
        sheetTitle
      )}">
${indent}    <div class="lynk-sheet-panel" style="background-color: ${theme.cardBg}; color: ${
        theme.textColor
      }; border: 1px solid ${theme.borderColor};">
${indent}      <div class="lynk-sheet-header" style="border-bottom: 1px solid ${theme.borderColor};">
${handleHtml}${indent}        <div style="width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 8px;">
${indent}          <div style="font-size: 15px; font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${escapeHtml(
        sheetTitle
      )}</div>
${indent}          <button type="button" data-sheet-close aria-label="Tutup Panel" style="width: 30px; height: 30px; border-radius: 9999px; border: 0; background: rgba(148, 163, 184, 0.16); color: inherit; font-size: 14px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">&#10005;</button>
${indent}        </div>
${indent}      </div>
${indent}      <div class="lynk-sheet-body">
${inner || `${indent}        <div style="padding: 28px 0; text-align: center; font-size: 12px; opacity: 0.65;">Belum ada konten di dalam panel ini.</div>`}
${indent}      </div>
${indent}    </div>
${indent}  </div>
${indent}</div>`;
    }

    case 'row': {
      const c = block.content;
      const rowMode = c.rowLayoutMode ?? 'grid';
      const rowCols = Math.max(1, Math.min(20, c.rowColumns ?? 2));
      const rowColWidth = Math.max(80, Math.min(340, c.rowColumnWidth ?? 156));
      const rowColMinH = Math.max(0, Math.min(360, c.rowColumnMinHeight ?? 0));
      const rowGap = Math.max(0, Math.min(32, c.rowGap ?? 12));
      const minHStyle = rowColMinH > 0 ? ` min-height: ${rowColMinH}px;` : '';
      const rowChildren = block.children ?? [];

      if (rowMode === 'horizontal') {
        const showDots = c.rowShowDots !== false;
        const showScrollbar = Boolean(c.rowShowScrollbar);
        const hasPopoutChild = rowChildren.some(blockHasPopoutVisual);
        const trackClass = showScrollbar ? 'lynk-row-track' : 'lynk-row-track lynk-hide-scrollbar';
        const cols = rowChildren
          .map(
            (child) =>
              `${indent}    <div style="flex: 0 0 ${rowColWidth}px; width: ${rowColWidth}px; min-width: ${rowColWidth}px;${minHStyle} scroll-snap-align: start; display: flex; flex-direction: column; overflow: visible;">\n${renderBlockHtml(
                child,
                theme,
                advance,
                indent + '      ',
                nextInheritedTextColor
              )}\n${indent}    </div>`
          )
          .join('\n');
        const rowDotsPosition = c.rowDotsPosition ?? 'below';
        const rowSi = resolveSlideIndicator(
          c.slideIndicator,
          rowDotsPosition,
          theme.accentColor || '#10B981'
        );
        const rowSiAttrs = serializeSlideIndicatorAttrs(
          rowSi,
          'horizontal',
          Boolean(c.slideIndicator?.activeColor?.trim())
        );
        const rowContainerCss = buildIndicatorContainerInlineCss(rowSi, 'horizontal');
        const rowInnerHtml = renderExportSlideIndicatorInnerHtml(rowSi, {
          count: 3,
          activeIndex: 0,
          orientation: 'horizontal',
          attrName: 'data-row-dot',
          className: 'lynk-row-dot',
          ariaPrefix: 'Slide',
          displayTotal: 3,
          displayActiveIndex: 0,
        });
        const dotsHtml =
          showDots && rowChildren.length > 1
            ? `\n${indent}  <div data-row-dots="3" ${rowSiAttrs} aria-label="Indikator progress slide" style="${
                rowDotsPosition === 'overlay'
                  ? `position: absolute; bottom: 10px; left: 50%; transform: translateX(-50%); z-index: 20; ${rowContainerCss};`
                  : `${rowContainerCss}; display: flex; width: fit-content; margin: 8px auto 0;`
              }">${rowInnerHtml}</div>`
            : '';
        const trackPadCss = hasPopoutChild
          ? `padding: 12px 18px ${showScrollbar ? '24px' : '20px'} 4px;`
          : `padding-bottom: ${showScrollbar ? '6px' : '4px'};`;
        return `${indent}<div${hoverCls} data-row-mode="horizontal" data-row-slider style="${css}; position: relative; overflow: visible;">\n${indent}  <div data-row-track class="${trackClass}" style="display: flex; flex-direction: row; flex-wrap: nowrap; overflow-x: auto; gap: ${rowGap}px; align-items: stretch; scroll-snap-type: x proximity; -webkit-overflow-scrolling: touch; ${trackPadCss}">\n${cols}\n${indent}  </div>${dotsHtml}\n${indent}</div>`;
      }

      if (rowMode === 'vertical') {
        const passMergedToSingleChild = inMergedContainerCard && rowChildren.length === 1;
        const cols = rowChildren
          .map(
            (child) =>
              `${indent}  <div style="width: 100%; min-width: 0;${minHStyle} display: flex; flex-direction: column;">\n${renderBlockHtml(
                child,
                theme,
                advance,
                indent + '    ',
                nextInheritedTextColor,
                whatsappCenter,
                passMergedToSingleChild,
                cartCheckout
              )}\n${indent}  </div>`
          )
          .join('\n');
        return `${indent}<div${hoverCls} data-row-mode="vertical" style="${css}; display: flex; flex-direction: column; gap: ${rowGap}px; align-items: stretch;">\n${cols}\n${indent}</div>`;
      }

      const rowGridRows =
        typeof c.rowGridRows === 'number' && c.rowGridRows > 0
          ? Math.max(1, Math.min(10, Math.round(c.rowGridRows)))
          : 0;
      const gridRowsCss =
        rowGridRows > 0
          ? ` grid-template-rows: repeat(${rowGridRows}, minmax(${rowColMinH > 0 ? `${rowColMinH}px` : 'auto'}, 1fr));`
          : '';
      const passMergedToSingleGridChild = inMergedContainerCard && rowChildren.length === 1;
      const cols = rowChildren
        .map(
          (child) =>
            `${indent}  <div style="min-width: 0;${minHStyle} display: flex; flex-direction: column;">\n${renderBlockHtml(
              child,
              theme,
              advance,
              indent + '    ',
              nextInheritedTextColor,
              whatsappCenter,
              passMergedToSingleGridChild,
              cartCheckout
            )}\n${indent}  </div>`
        )
        .join('\n');
      const gridColsCss = passMergedToSingleGridChild
        ? 'minmax(0, 1fr)'
        : `repeat(${rowCols}, minmax(0, 1fr))`;
      return `${indent}<div${hoverCls} data-row-mode="grid" style="${css}; display: grid; grid-template-columns: ${gridColsCss};${gridRowsCss} gap: ${rowGap}px; align-items: stretch;">\n${cols}\n${indent}</div>`;
    }

    case 'text': {
      const rawText = block.content.text ?? '';
      if (!rawText.trim()) return '';
      const tag = block.content.variant === 'h1' ? 'h1' : block.content.variant === 'h2' ? 'h2' : 'p';
      const fontSize = block.style.fontSize
        ? `${Math.max(10, Math.min(48, Math.round(block.style.fontSize)))}px`
        : block.content.variant === 'h1'
        ? '22px'
        : block.content.variant === 'h2'
        ? '18px'
        : '14px';
      const weight =
        block.style.fontWeightCss ||
        (block.content.fontWeight === 'bold'
          ? '700'
          : block.content.fontWeight === 'semibold'
          ? '600'
          : '400');
      const fontStyleCss = block.style.fontStyle === 'italic' ? ' font-style: italic;' : '';
      const lineHeight = block.style.lineHeight ? String(block.style.lineHeight) : '1.5';
      const clampCss = buildLineClampCss(block.style.maxLines);
      const paraGap = block.style.paragraphGap && block.style.paragraphGap > 0 ? block.style.paragraphGap : 0;
      const bodyHtml =
        paraGap > 0 && rawText.includes('\n')
          ? `<span style="display: flex; flex-direction: column; gap: ${paraGap}px;">${rawText
              .split('\n')
              .map((line) => `<span>${line ? escapeHtml(line) : '&nbsp;'}</span>`)
              .join('')}</span>`
          : escapeHtml(rawText);
      return `${indent}<${tag}${hoverCls} data-jump-title="${escapeHtml(
        rawText.trim().toLowerCase()
      )}" style="${css}; font-size: ${fontSize}; font-weight: ${weight};${fontStyleCss} line-height: ${lineHeight}; white-space: pre-line;${
        clampCss ? ` ${clampCss}` : ''
      }">${bodyHtml}</${tag}>`;
    }

    case 'image': {
      const src = escapeHtml(block.content.src ?? '');
      const alt = escapeHtml(block.content.alt ?? 'Gambar');
      const fit = block.content.objectFit ?? 'cover';
      const pos = block.content.objectPosition ?? 'center';

      if (block.content.imageShape === 'circle') {
        const s = block.style;
        const padX = s.paddingX ?? s.padding;
        const padTop = s.paddingTop ?? s.padding;
        const padBottom = s.paddingBottom ?? s.padding;
        const padLeft = s.paddingLeft ?? padX;
        const padRight = s.paddingRight ?? padX;
        const marginTop = s.marginTop ?? 0;
        const circleSize = Math.max(40, Math.min(280, block.content.circleSize ?? 112));
        const imageZoom = Math.max(40, Math.min(250, block.content.imageZoom ?? 100));
        const justify =
          s.align === 'left' ? 'flex-start' : s.align === 'right' ? 'flex-end' : 'center';
        const circleBg =
          s.backgroundColor && s.backgroundColor !== 'transparent'
            ? s.backgroundColor
            : '#F1F5F9';
        const circleBorder =
          s.borderWidth > 0 ? `border: ${s.borderWidth}px solid ${s.borderColor};` : '';
        const resolvedCircleShadow = shadowToCss(s.shadow, s.shadowColor, s.shadowSize);
        const circleShadow =
          resolvedCircleShadow !== 'none' ? `box-shadow: ${resolvedCircleShadow};` : '';
        const wrapCss = `width: ${s.widthPercent}%; margin: ${marginTop}px auto ${s.marginBottom}px auto; padding: ${padTop}px ${padRight}px ${padBottom}px ${padLeft}px; box-sizing: border-box; display: flex; justify-content: ${justify};`;

        return `${indent}<div style="${wrapCss}">\n${indent}  <div style="width: ${circleSize}px; height: ${circleSize}px; border-radius: 9999px; overflow: hidden; display: flex; align-items: center; justify-content: center; flex-shrink: 0; background-color: ${circleBg}; ${circleBorder} ${circleShadow}">\n${indent}    <img src="${src}" alt="${alt}" style="width: 100%; height: 100%; display: block; object-fit: ${fit}; object-position: ${pos}; transform: scale(${(
          imageZoom / 100
        ).toFixed(2)}); transform-origin: center center;" />\n${indent}  </div>\n${indent}</div>`;
      }

      const ratioCss =
        block.content.aspectRatio && block.content.aspectRatio !== 'auto'
          ? `aspect-ratio: ${block.content.aspectRatio};`
          : '';
      const isPngOrPopout = Boolean(
        block.content.imagePngMode ||
          block.content.imagePopoutEnabled ||
          block.content.imageDropShadowEnabled ||
          block.content.imageHoverFloat3D
      );
      if (isPngOrPopout) {
        const pop = resolveImagePopoutMetrics(block.content, {
          offsetX: 0,
          offsetY: 0,
          rotate: 0,
          scale: 100,
          dropShadowEnabled: Boolean(block.content.imagePngMode),
          hoverFloat3D: Boolean(block.content.imageHoverFloat3D),
          popoutEnabled: Boolean(block.content.imagePopoutEnabled || block.content.imagePngMode),
        });
        const overflowCss = pop.enabled ? 'visible' : 'hidden';
        const effectiveFit = block.content.objectFit ?? (block.content.imagePngMode ? 'contain' : 'cover');
        const radiusCss =
          block.style.borderRadius > 0 && !pop.enabled
            ? `border-radius: ${block.style.borderRadius}px;`
            : '';
        const floatCls = `lynk-png-float-wrap${pop.hoverFloat3D ? ' has-float-3d' : ''}`;
        const varCss = `--png-x:${pop.offsetX}px;--png-y:${pop.offsetY}px;--png-rot:${pop.rotate}deg;--png-scale:${pop.scale.toFixed(
          3
        )};--png-shadow:${pop.dropShadowCss};--png-shadow-hover:${pop.hoverDropShadowCss};`;
        return `${indent}<div class="${floatCls}" style="${css}; overflow: ${overflowCss};">\n${indent}  <div style="width: 100%; height: 100%; overflow: ${overflowCss}; display: flex; align-items: center; justify-content: center; ${radiusCss} ${ratioCss}">\n${indent}    <img src="${src}" alt="${alt}" class="lynk-png-float-img" style="width: 100%; height: 100%; display: block; object-fit: ${effectiveFit}; object-position: ${pos}; ${radiusCss} ${varCss}" />\n${indent}  </div>\n${indent}</div>`;
      }

      const rectZoom = Math.max(50, Math.min(250, block.content.imageZoom ?? 100));
      const zoomCss =
        rectZoom !== 100
          ? `transform: scale(${(rectZoom / 100).toFixed(2)}); transform-origin: center center;`
          : '';
      return `${indent}<div style="${css}">\n${indent}  <div style="width: 100%; height: 100%; overflow: hidden; border-radius: ${block.style.borderRadius}px; ${ratioCss}">\n${indent}    <img src="${src}" alt="${alt}" style="width: 100%; height: 100%; display: block; object-fit: ${fit}; object-position: ${pos}; border-radius: ${block.style.borderRadius}px; ${zoomCss}" />\n${indent}  </div>\n${indent}</div>`;
    }

    case 'button': {
      const action = resolveBlockAction(block);
      const isCartLinkedBtn = action.type === 'order_type' || action.type === 'cart';
      const syncCartStyle = isCartLinkedBtn && block.content.buttonSyncCartStyle !== false;
      const rawExtraBtnCfg = block.content.cardActionButtons?.extraButtons;
      const hasExplicitBtnExtras = Boolean(
        rawExtraBtnCfg && rawExtraBtnCfg.some((b) => b.enabled !== false)
      );
      const syncedCartBtn =
        syncCartStyle || hasExplicitBtnExtras
          ? resolveStandaloneToolButtonStyle({
              blockId: block.id,
              blockOrderButtonId: action.orderButtonId,
              cartCheckout,
              theme,
              fallbackLabel: block.content.label?.trim() || undefined,
              fallbackBg: block.content.buttonBg,
              fallbackTextColor: block.content.buttonText,
              preferBlockBgOverCenter: !syncCartStyle,
              blockExtraButtons: rawExtraBtnCfg,
              blockButtonsLayout: block.content.cardActionButtons?.buttonsLayout,
              fallbackWaPhone: whatsappCenter?.mainPhone,
            })
          : null;
      if (syncedCartBtn && !syncedCartBtn.hasAnyVisibleButton) {
        return '';
      }
      const btnExtraExport = syncedCartBtn
        ? buildExportExtraBtnsFromResolved(syncedCartBtn.extraButtons, {
            itemTitle: action.orderProductName || block.content.label || 'Produk',
            itemPrice: action.orderProductPrice || '',
            fallbackWaNumber: whatsappCenter?.mainPhone,
            storeName: cartCheckout?.storeName,
            iconSize: 13,
          })
        : [];
      const rawLabel = syncedCartBtn
        ? syncedCartBtn.label
        : block.content.label ?? 'Tautan';
      const label = escapeHtml(rawLabel);
      let resolvedHref = sanitizeExternalUrl(action.url || block.content.url, '#');
      let hasWaOverride = false;
      let waTrackAttrs = ` data-lynk-component-id="${escapeHtml(block.id)}" data-lynk-component-type="button" data-lynk-wa-source="${label}"`;

      const directWaDigits = normalizeWhatsappNumber(
        action.whatsappNumber || block.content.buttonWhatsappNumber || whatsappCenter?.mainPhone || ''
      );
      let orderTypeLoopAttr = '';
      if (action.type === 'order_type') {
        const linkedBtn =
          syncedCartBtn?.linkedOrderBtn ??
          resolveItemOrderButton(cartCheckout, block.id, action.orderButtonId);
        if (linkedBtn?.destination === 'direct_wa') {
          const waContact = resolveItemWaContact(
            cartCheckout,
            block.id,
            whatsappCenter?.mainPhone,
            block.id,
            linkedBtn.id
          );
          const waDigits = normalizeWhatsappNumber(
            waContact.phone || whatsappCenter?.mainPhone || '6281234567890'
          );
          if (waDigits) {
            const waMsg = buildDirectWaOrderMessage({
              template: action.orderMessage || linkedBtn.waMessageTemplate,
              orderTypeLabel: linkedBtn.label,
              productTitle: action.orderProductName || undefined,
              productPrice: action.orderProductPrice || undefined,
              storeName: cartCheckout?.storeName,
            });
            resolvedHref = `https://wa.me/${waDigits}?text=${encodeURIComponent(waMsg)}`;
            hasWaOverride = true;
          }
        } else if (action.orderProductName?.trim()) {
          orderTypeLoopAttr = ` data-fnb-add="${escapeHtml(block.id)}::ord_${escapeHtml(
            block.id
          )}" data-open-cart-after="1"`;
        } else {
          orderTypeLoopAttr = ' data-open-cart="1"';
        }
      } else if (action.type === 'cart') {
        orderTypeLoopAttr = ` data-fnb-add="${escapeHtml(block.id)}::act_${escapeHtml(
          block.id
        )}"`;
      } else if (action.type === 'whatsapp' && directWaDigits) {
        resolvedHref = buildWaMeUrl(
          directWaDigits,
          action.whatsappMessage || block.content.buttonWhatsappMessage || ''
        );
        hasWaOverride = true;
      } else if (
        whatsappCenter &&
        (block.content.whatsappLinkId || block.content.whatsappTemplateId)
      ) {
        const dispatch = resolveWhatsappDispatch({
          project: { whatsappCenter },
          waLinkId: block.content.whatsappLinkId,
          waTemplateId: block.content.whatsappTemplateId,
          context: {
            nama_usaha: whatsappCenter.businessName,
            info_usaha: whatsappCenter.businessInfo,
          },
        });
        if (dispatch.phone) {
          resolvedHref = buildWaMeUrl(dispatch.phone, dispatch.message);
          hasWaOverride = true;
        }
        if (dispatch.waLinkId) {
          waTrackAttrs += ` data-lynk-wa-link-id="${escapeHtml(dispatch.waLinkId)}"`;
        }
        if (dispatch.waTemplateId) {
          waTrackAttrs += ` data-lynk-wa-template-id="${escapeHtml(dispatch.waTemplateId)}"`;
        }
      }

      const hiddenSubs = block.content.hiddenSubLayers ?? [];
      const deletedSubs = block.content.deletedSubLayers ?? [];
      const isSyncedIconOnly = Boolean(syncedCartBtn?.iconOnly);
      const isIconVisible = syncedCartBtn
        ? syncedCartBtn.icon !== 'none' || isSyncedIconOnly
        : !block.content.buttonHideIcon &&
          !hiddenSubs.includes('button_icon') &&
          !deletedSubs.includes('button_icon');
      const isTextVisible = syncedCartBtn
        ? !isSyncedIconOnly &&
          !block.content.buttonHideText &&
          !hiddenSubs.includes('button_text') &&
          !deletedSubs.includes('button_text')
        : !block.content.buttonHideText &&
          !hiddenSubs.includes('button_text') &&
          !deletedSubs.includes('button_text');
      const isDisabled = Boolean(block.content.buttonDisabled);
      const disabledPatch = isDisabled ? block.content.buttonStateStyles?.disabled : undefined;

      const btnGrad = buildLinearGradientCss(block.style);
      const bg =
        disabledPatch?.bg ??
        (syncedCartBtn
          ? sanitizeCssColor(syncedCartBtn.bgColor, '#059669')
          : btnGrad
          ? block.style.gradientColor1 || '#2563EB'
          : block.content.buttonBg ?? '#2563EB');
      const fg =
        disabledPatch?.textColor ??
        (syncedCartBtn
          ? sanitizeCssColor(syncedCartBtn.textColor, '#FFFFFF')
          : block.content.buttonText ?? '#FFFFFF');
      const fontSize = block.style.fontSize
        ? `${Math.max(10, Math.min(32, Math.round(block.style.fontSize)))}px`
        : '14px';
      const weight = block.style.fontWeightCss || '600';
      const leftIconId = resolveButtonIcon(block.content.buttonIcon, rawLabel);
      const iconSizePx = Math.max(10, Math.min(40, block.content.buttonIconSize ?? 16));
      const rawIconSvg = isIconVisible
        ? syncedCartBtn
          ? renderOrderIconSvgHtml(
              syncedCartBtn.icon === 'none' ? 'shopping-bag' : syncedCartBtn.icon,
              syncedCartBtn.iconColor,
              iconSizePx
            )
          : renderButtonIconSvgString(leftIconId, iconSizePx, block.content.buttonIconUrl)
        : '';
      const iconSt = block.content.buttonIconStyle ?? block.content.subLayerStyles?.button_icon;
      const iconWrapParts: string[] = ['display:inline-flex', 'align-items:center', 'justify-content:center'];
      if (syncedCartBtn?.iconColor) {
        iconWrapParts.push(`color:${sanitizeCssColor(syncedCartBtn.iconColor, fg)}`);
      } else if (block.content.buttonIconColor || iconSt?.textColor) {
        iconWrapParts.push(`color:${sanitizeCssColor(block.content.buttonIconColor || iconSt?.textColor, fg)}`);
      }
      if (iconSt?.backgroundColor && iconSt.backgroundColor !== 'transparent') {
        iconWrapParts.push(`background-color:${sanitizeCssColor(iconSt.backgroundColor, 'transparent')}`);
      }
      if (typeof iconSt?.padding === 'number' && iconSt.padding > 0) iconWrapParts.push(`padding:${iconSt.padding}px`);
      if (iconSt?.borderRadius !== undefined) iconWrapParts.push(`border-radius:${iconSt.borderRadius}px`);
      if (iconSt?.opacity !== undefined) iconWrapParts.push(`opacity:${(iconSt.opacity / 100).toFixed(2)}`);
      if (iconSt?.transformRotate) iconWrapParts.push(`transform:rotate(${iconSt.transformRotate}deg)`);
      const leftIconHtml = rawIconSvg
        ? `<span style="${iconWrapParts.join(';')}">${rawIconSvg}</span>`
        : '';

      const textSt = block.content.buttonTextStyle ?? block.content.subLayerStyles?.button_text;
      const textStyleParts: string[] = [];
      if (textSt?.fontFamily) textStyleParts.push(`font-family:${resolveCssFontFamily(textSt.fontFamily)}`);
      if (textSt?.fontSize) textStyleParts.push(`font-size:${textSt.fontSize}px`);
      if (textSt?.fontWeightCss) textStyleParts.push(`font-weight:${textSt.fontWeightCss}`);
      if (textSt?.fontStyle) textStyleParts.push(`font-style:${textSt.fontStyle}`);
      if (textSt?.lineHeight) textStyleParts.push(`line-height:${textSt.lineHeight}`);
      if (textSt?.letterSpacing !== undefined) textStyleParts.push(`letter-spacing:${textSt.letterSpacing}px`);
      if (textSt?.textTransform) textStyleParts.push(`text-transform:${textSt.textTransform}`);
      if (textSt?.textDecoration) textStyleParts.push(`text-decoration:${textSt.textDecoration}`);
      if (textSt?.textColor) textStyleParts.push(`color:${sanitizeCssColor(textSt.textColor, fg)}`);
      if (textSt?.opacity !== undefined) textStyleParts.push(`opacity:${(textSt.opacity / 100).toFixed(2)}`);
      const textHtml = isTextVisible
        ? `<span${textStyleParts.length ? ` style="${textStyleParts.join(';')}"` : ''}>${label}</span>`
        : '';

      const tooltipAttr = block.content.buttonTooltip?.trim()
        ? ` title="${escapeHtml(block.content.buttonTooltip.trim())}"`
        : '';
      const disabledCss = isDisabled
        ? ` opacity: ${disabledPatch?.opacity !== undefined ? (disabledPatch.opacity / 100).toFixed(2) : '0.55'}; cursor: not-allowed;`
        : '';
      const btnJustifyCss = syncedCartBtn?.buttonPosition
        ? resolveToolButtonAlignCss(syncedCartBtn.buttonPosition)
        : block.style.align === 'left'
        ? 'flex-start'
        : block.style.align === 'right'
        ? 'flex-end'
        : 'center';
      const btnPadY = syncedCartBtn?.paddingY ?? 12;
      const btnPadX = syncedCartBtn?.paddingX ?? (isSyncedIconOnly ? 12 : 18);
      const btnSizeCss = isSyncedIconOnly
        ? `padding: ${btnPadY}px ${btnPadX}px; width: auto; align-self: ${btnJustifyCss};`
        : `padding: ${btnPadY}px ${btnPadX}px;`;
      const commonStyle = `${css}; display: flex; align-items: center; justify-content: ${btnJustifyCss}; gap: 8px; text-decoration: none; font-weight: ${weight}; font-size: ${fontSize}; background-color: ${bg};${
        !disabledPatch?.bg && !syncedCartBtn && btnGrad ? ` background-image: ${btnGrad};` : ''
      } color: ${fg}; ${btnSizeCss}${disabledCss}`;

      const wrapWithBtnExtras = (primaryElHtml: string): string => {
        if (btnExtraExport.length === 0) return `${indent}${primaryElHtml}`;
        const primaryPart = syncedCartBtn?.enabled === false ? '' : primaryElHtml;
        const barHtml = renderExportMultiActionBarHtml({
          primaryHtml: primaryPart,
          extraBtns: btnExtraExport,
          buttonsLayout: syncedCartBtn?.buttonsLayout,
          pairKey: action.orderProductName?.trim()
            ? `${block.id}::ord_${block.id}`
            : '',
          fontSize: 12.5,
        });
        return `${indent}<div style="${css}; padding:0; background:transparent; border:0; box-shadow:none;">${barHtml}</div>`;
      };

      if (isDisabled) {
        return wrapWithBtnExtras(
          `<button type="button" disabled${tooltipAttr}${waTrackAttrs} aria-label="${label}" style="${commonStyle} font-family: inherit;">${leftIconHtml}${textHtml}</button>`
        );
      }

      if (hasWaOverride || action.type === 'url') {
        const href = escapeHtml(resolvedHref);
        const targetAttr =
          hasWaOverride || action.openInNewTab ? ' target="_blank" rel="noopener noreferrer"' : '';
        return wrapWithBtnExtras(
          `<a href="${href}"${targetAttr}${tooltipAttr}${hoverCls}${waTrackAttrs} aria-label="${label}" style="${commonStyle}">${leftIconHtml}${textHtml}</a>`
        );
      }

      const safeId = block.id.replace(/[^a-zA-Z0-9_-]/g, '');
      let directActionAttr = orderTypeLoopAttr;
      if (!directActionAttr) {
        if (action.type === 'sheet') {
          directActionAttr = ` data-sheet-open="sheet_act_${safeId}"`;
        } else if (action.type === 'page') {
          directActionAttr = ` data-open-page="${escapeHtml(action.targetPageId)}"`;
        } else if (action.type === 'card') {
          directActionAttr = ` data-jump-block="${escapeHtml(action.targetBlockId)}"`;
        } else if (action.type === 'back') {
          directActionAttr = ` data-page-back="1" data-back-target="${escapeHtml(action.targetPageId || '')}"`;
        }
      }
      const cursorCss = action.type === 'none' ? 'cursor: default;' : 'cursor: pointer;';
      return wrapWithBtnExtras(
        `<button type="button"${tooltipAttr}${hoverCls}${waTrackAttrs}${directActionAttr} aria-label="${label}" style="${commonStyle} ${cursorCss} font-family: inherit;">${leftIconHtml}${textHtml}</button>`
      );
    }

    case 'form': {
      const title = escapeHtml(block.content.formTitle ?? 'Formulir');
      const formCategory = block.content.formCategory || 'konsultasi';
      const btnLabel = escapeHtml(block.content.submitLabel ?? 'Kirim Formulir');
      const btnBg = block.content.buttonColor ?? '#2563EB';
      const successMsg = escapeHtml(
        block.content.successMessage ?? 'Terima kasih! Data Anda telah berhasil dikirim.'
      );
      const fields: CatalogCustomerField[] =
        Array.isArray(block.content.formFields) && block.content.formFields.length > 0
          ? block.content.formFields
          : [
              {
                id: 'fld_nama',
                label: 'Nama Lengkap',
                placeholder: block.content.namePlaceholder ?? 'Nama Lengkap',
                type: 'name',
                required: block.content.formNameRequired !== false,
                requiredRule:
                  block.content.formNameRequired === false ? 'optional' : 'required_fill',
              },
              {
                id: 'fld_email',
                label: 'Email / WhatsApp',
                placeholder: block.content.emailPlaceholder ?? 'Email atau Nomor WhatsApp',
                type: 'text',
                required: block.content.formEmailRequired !== false,
                requiredRule:
                  block.content.formEmailRequired === false ? 'optional' : 'required_fill',
              },
            ];

      const fieldStyle =
        'width: 100%; padding: 10px 12px; border: 1px solid #CBD5E1; border-radius: 8px; box-sizing: border-box; font-size: 14px; font-family: inherit; background: #FFFFFF; color: #0F172A;';

      const fieldsHtml = fields
        .map((fld) => {
          const fid = escapeHtml(fld.id);
          const flabel = escapeHtml(fld.label || 'Kolom');
          const fph = escapeHtml(fld.placeholder || '');
          const fdef = escapeHtml(fld.defaultValue || '');
          const rule = resolveFieldRequiredRule(fld);
          const isReq = rule !== 'optional';
          const condAttrs = fld.conditionalFieldId
            ? ` data-cond-field="${escapeHtml(fld.conditionalFieldId)}" data-cond-val="${escapeHtml(
                fld.conditionalValue || ''
              )}"`
            : '';

          if (fld.type === 'section') {
            return `${indent}  <div data-form-field-wrap="${fid}"${condAttrs} style="margin: 12px 0 8px 0; padding-top: 8px; border-top: 1px solid #E2E8F0; text-align: left;">
${indent}    <div style="font-size: 13px; font-weight: 700;">${flabel}</div>${
              fld.description
                ? `\n${indent}    <div style="font-size: 12px; opacity: 0.78; margin-top: 2px;">${escapeHtml(
                    fld.description
                  )}</div>`
                : ''
            }
${indent}  </div>`;
          }

          const ruleAttrs =
            ` data-field-id="${fid}" data-field-type="${escapeHtml(fld.type)}" data-field-label="${flabel}" data-required-rule="${escapeHtml(
              rule
            )}"` +
            (fld.minChoices ? ` data-min-choices="${Math.max(1, fld.minChoices)}"` : '') +
            (fld.requiredOptionIndexes?.length
              ? ` data-req-idxs="${escapeHtml(fld.requiredOptionIndexes.join(','))}"`
              : '') +
            (fld.errorMessage ? ` data-err-msg="${escapeHtml(fld.errorMessage)}"` : '') +
            (typeof fld.minValue === 'number' ? ` data-min-val="${fld.minValue}"` : '') +
            (typeof fld.maxValue === 'number' ? ` data-max-val="${fld.maxValue}"` : '') +
            (typeof fld.minLength === 'number' ? ` data-min-len="${fld.minLength}"` : '') +
            (typeof fld.maxLength === 'number' ? ` data-max-len="${fld.maxLength}"` : '') +
            (fld.phoneFormat ? ` data-phone-format="${escapeHtml(fld.phoneFormat)}"` : '') +
            (fld.pattern ? ` data-pattern="${escapeHtml(fld.pattern)}"` : '');

          const reqAttr = isReq ? ' required' : '';
          let controlHtml = '';
          const opts = (fld.options ?? []).map((o) => o.trim()).filter(Boolean);

          if (fld.type === 'textarea' || fld.type === 'address') {
            controlHtml = `<textarea rows="3" data-form-input${ruleAttrs}${reqAttr} placeholder="${fph}" style="${fieldStyle} resize: vertical;">${fdef}</textarea>`;
          } else if (fld.type === 'select') {
            controlHtml =
              `<select data-form-input${ruleAttrs}${reqAttr} style="${fieldStyle}">` +
              `<option value="">${fph || '-- Pilih --'}</option>` +
              opts
                .map(
                  (o) =>
                    `<option value="${escapeHtml(o)}"${
                      o === fld.defaultValue ? ' selected' : ''
                    }>${escapeHtml(o)}</option>`
                )
                .join('') +
              `</select>`;
          } else if (fld.type === 'radio') {
            controlHtml =
              `<div data-form-radio-group${ruleAttrs} style="display: flex; flex-direction: column; gap: 6px; padding: 8px 10px; border: 1px solid #CBD5E1; border-radius: 8px; background: #FFFFFF; color: #0F172A;">` +
              (opts.length > 0 ? opts : ['Pilihan 1', 'Pilihan 2'])
                .map(
                  (o) =>
                    `<label style="display: flex; align-items: center; gap: 8px; font-size: 13px; cursor: pointer;"><input type="radio" name="fld_${escapeHtml(
                      block.id
                    )}_${fid}" value="${escapeHtml(o)}"${
                      o === fld.defaultValue ? ' checked' : ''
                    } style="accent-color: #059669;" /><span>${escapeHtml(o)}</span></label>`
                )
                .join('') +
              `</div>`;
          } else if (fld.type === 'checkbox_group') {
            controlHtml =
              `<div data-form-check-group${ruleAttrs} style="display: flex; flex-direction: column; gap: 6px; padding: 8px 10px; border: 1px solid #CBD5E1; border-radius: 8px; background: #FFFFFF; color: #0F172A;">` +
              (opts.length > 0 ? opts : ['Pilihan 1', 'Pilihan 2'])
                .map(
                  (o, idx) =>
                    `<label style="display: flex; align-items: flex-start; gap: 8px; font-size: 13px; cursor: pointer;"><input type="checkbox" data-check-idx="${idx}" value="${escapeHtml(
                      o
                    )}" style="margin-top: 2px; accent-color: #059669;" /><span>${escapeHtml(
                      o
                    )}</span></label>`
                )
                .join('') +
              `</div>`;
          } else if (fld.type === 'file') {
            controlHtml = `<input type="file" data-form-input${ruleAttrs}${reqAttr} style="${fieldStyle} padding: 8px;" />`;
          } else {
            const htmlType =
              fld.type === 'email'
                ? 'email'
                : fld.type === 'number'
                ? 'number'
                : fld.type === 'date'
                ? 'date'
                : fld.type === 'time'
                ? 'time'
                : fld.type === 'phone' || fld.type === 'tel'
                ? 'tel'
                : 'text';
            controlHtml = `<input type="${htmlType}" data-form-input${ruleAttrs}${reqAttr} value="${fdef}" placeholder="${fph}" style="${fieldStyle}" />`;
          }

          return `${indent}  <div data-form-field-wrap="${fid}"${condAttrs} style="margin-bottom: 10px; text-align: left;">
${indent}    <label style="display: block; font-size: 12px; font-weight: 700; margin-bottom: 4px;">${flabel}${
            isReq ? ' <span style="color: #E11D48;">*</span>' : ''
          }</label>
${indent}    ${controlHtml}${
            fld.helpText
              ? `\n${indent}    <div style="font-size: 11px; opacity: 0.72; margin-top: 3px;">${escapeHtml(
                  fld.helpText
                )}</div>`
              : ''
          }
${indent}    <div data-field-err="${fid}" style="display: none; font-size: 11px; color: #BE123C; font-weight: 600; margin-top: 3px;"></div>
${indent}  </div>`;
        })
        .join('\n');

      const chkEnabled = Boolean(block.content.formChecklistEnabled);
      const chkItems = (block.content.formChecklistItems ?? []).filter((x) => x.trim());
      const chkRule =
        block.content.formChecklistRule ||
        (block.content.formChecklistRequired ? 'required_consent_all' : 'optional');
      const chkReq = chkRule !== 'optional';
      const chkMin = Math.max(1, Number(block.content.formChecklistMinChoices || 1));
      const chkTitle = escapeHtml(
        (block.content.formChecklistTitle ?? 'Persetujuan & Konfirmasi').trim() +
          (chkReq ? ' *' : '')
      );
      const chkHtml =
        chkEnabled && chkItems.length > 0
          ? `\n${indent}  <div data-form-chk-group data-form-chk-required="${
              chkReq ? '1' : '0'
            }" data-form-chk-rule="${escapeHtml(chkRule)}" data-form-chk-min="${chkMin}" data-form-chk-title="${escapeHtml(
              block.content.formChecklistTitle ?? 'Persetujuan'
            )}" style="margin-bottom: 12px; padding: 10px; border: 1px solid #CBD5E1; border-radius: 8px; display: flex; flex-direction: column; gap: 6px; text-align: left;">` +
            `\n${indent}    <div style="font-size: 12px; font-weight: 700;">${chkTitle}</div>` +
            chkItems
              .map(
                (itemText, idx) =>
                  `\n${indent}    <label style="display: flex; align-items: flex-start; gap: 8px; font-size: 12px; cursor: pointer;"><input type="checkbox" data-form-chk data-chk-idx="${idx}" value="${escapeHtml(
                    itemText
                  )}" style="margin-top: 2px; accent-color: #059669; cursor: pointer;" /><span>${escapeHtml(
                    itemText
                  )}</span></label>`
              )
              .join('') +
            `\n${indent}  </div>`
          : '';

      const saveDb = block.content.formSaveToDatabase !== false ? '1' : '0';
      const waEnabled = block.content.formWhatsappEnabled ? '1' : '0';
      const waPhoneAttr = escapeHtml(
        normalizeWhatsappNumber(block.content.formWhatsappNumber || whatsappCenter?.mainPhone || '')
      );
      const waTplIdAttr = escapeHtml(
        block.content.formWhatsappTemplateId || block.content.whatsappTemplateId || ''
      );
      const waLinkIdAttr = escapeHtml(block.content.whatsappLinkId || '');

      return `${indent}<form data-lynk-form novalidate data-form-block-id="${escapeHtml(
        block.id
      )}" data-form-title="${title}" data-form-category="${escapeHtml(
        formCategory
      )}" data-form-save-db="${saveDb}" data-form-wa-enabled="${waEnabled}" data-form-wa-phone="${waPhoneAttr}" data-form-wa-template-id="${waTplIdAttr}" data-form-wa-link-id="${waLinkIdAttr}" style="${css}">
${indent}  <div style="font-weight: 700; font-size: 15px; margin-bottom: 12px; text-align: left;">${title}</div>
${fieldsHtml}${chkHtml}
${indent}  <div class="form-err" style="display: none; margin-bottom: 8px; padding: 8px 10px; border-radius: 8px; background: #FFF1F2; border: 1px solid #FECDD3; font-size: 12px; color: #BE123C; font-weight: 600; text-align: left;"></div>
${indent}  <button type="submit" style="width: 100%; padding: 11px 16px; border: none; border-radius: 8px; background-color: ${btnBg}; color: #FFFFFF; font-weight: 600; font-size: 14px; cursor: pointer; font-family: inherit;">${btnLabel}</button>
${indent}  <div class="form-msg" style="display: none; margin-top: 10px; font-size: 13px; color: #16A34A; font-weight: 600; text-align: left;">${successMsg}</div>
${indent}</form>`;
    }

    case 'divider': {
      const lineColor = block.content.lineColor ?? '#E2E8F0';
      const thickness = block.content.thickness ?? 1;
      const lineStyle = block.content.lineStyle ?? 'solid';
      return `${indent}<div style="${css}; display: flex; align-items: center;">\n${indent}  <hr style="width: 100%; border: none; border-top: ${thickness}px ${lineStyle} ${lineColor}; margin: 0;" />\n${indent}</div>`;
    }

    case 'youtube':
    case 'facebook_video':
    case 'tiktok_video':
    case 'instagram_video': {
      const platform: VideoEmbedPlatform =
        block.type === 'facebook_video'
          ? 'facebook'
          : block.type === 'tiktok_video'
          ? 'tiktok'
          : block.type === 'instagram_video'
          ? 'instagram'
          : 'youtube';
      const platformLabel =
        platform === 'facebook'
          ? 'Facebook'
          : platform === 'tiktok'
          ? 'TikTok'
          : platform === 'instagram'
          ? 'Instagram'
          : 'YouTube';
      const rawUrl =
        platform === 'youtube'
          ? block.content.youtubeUrl ?? block.content.videoUrl
          : block.content.videoUrl;
      const ratio =
        block.content.videoAspectRatio ??
        block.content.youtubeAspectRatio ??
        (platform === 'tiktok' || platform === 'instagram' ? '9/16' : '16/9');
      const autoPlay = block.content.videoAutoplay ?? block.content.youtubeAutoplay ?? true;
      const volume = block.content.videoVolume ?? block.content.youtubeVolume ?? 75;
      const muted = Boolean(block.content.videoMuted);
      const videoZoom =
        typeof block.content.videoZoom === 'number' && Number.isFinite(block.content.videoZoom)
          ? Math.max(50, Math.min(350, Math.round(block.content.videoZoom)))
          : 100;
      const zoomCss =
        videoZoom !== 100
          ? ` transform: scale(${(videoZoom / 100).toFixed(3)}); transform-origin: center center;`
          : '';
      const poster = block.content.videoPoster?.trim() ?? '';

      const trimmedRawUrl = rawUrl?.trim() ?? '';
      const directUrl = isDirectVideoUrl(trimmedRawUrl) ? trimmedRawUrl : null;
      const ytId = !directUrl && platform === 'youtube' ? extractYouTubeId(trimmedRawUrl) : null;
      const ttId = !directUrl && platform === 'tiktok' ? extractTikTokId(trimmedRawUrl) : null;
      const fbUrl =
        !directUrl && platform === 'facebook' && isValidFacebookVideoUrl(trimmedRawUrl)
          ? normalizeFacebookVideoUrl(trimmedRawUrl)
          : null;
      const igInfo = !directUrl && platform === 'instagram' ? extractInstagramInfo(trimmedRawUrl) : null;
      const igId = igInfo ? `${igInfo.kind}/${igInfo.code}` : null;
      const validShort =
        (platform === 'tiktok' && isValidTikTokUrl(trimmedRawUrl)) ||
        (platform === 'instagram' && isValidInstagramVideoUrl(trimmedRawUrl));

      const vidId = directUrl || ytId || ttId || fbUrl || igId || (validShort ? trimmedRawUrl : null);

      if (!vidId) {
        return `${indent}<div style="${css}; padding: 16px; background: #F1F5F9; font-size: 13px;">URL Video ${platformLabel} belum valid</div>`;
      }

      const initialPoster =
        poster || (ytId ? `https://i.ytimg.com/vi/${ytId}/maxresdefault.jpg` : '');
      const initialStageInner = initialPoster
        ? `<img src="${escapeHtml(initialPoster)}" alt="Video preview" referrerpolicy="no-referrer" style="width: 100%; height: 100%; object-fit: cover; display: block;" />`
        : `<div style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #0F172A, #020617); color: #CBD5E1; font-size: 12px; font-weight: 500;">Video siap diputar</div>`;

      return `${indent}<div data-vid-player data-vid-platform="${platform}" data-vid-id="${escapeHtml(
        vidId
      )}" data-vid-direct="${escapeHtml(directUrl ?? '')}" data-vid-url="${escapeHtml(
        trimmedRawUrl || vidId
      )}" data-vid-poster="${escapeHtml(poster)}" data-vid-autoplay="${
        autoPlay ? '1' : '0'
      }" data-vid-volume="${volume}" data-vid-muted="${muted ? '1' : '0'}" data-vid-zoom="${videoZoom}" data-vid-accent="${escapeHtml(
        theme.accentColor
      )}" style="${css}">
${indent}  <div data-vid-stage class="lynk-vid-stage" style="width: 100%; aspect-ratio: ${ratio}; border-radius: ${block.style.borderRadius}px; overflow: hidden; background: #020617; position: relative;">
${indent}    <div data-vid-media style="position: absolute; inset: 0;${zoomCss}">
${indent}      <div data-vid-cover style="position: absolute; inset: 0; z-index: 2; transition: opacity 0.3s ease; opacity: 1;">
${indent}        ${initialStageInner}
${indent}      </div>
${indent}    </div>
${indent}    <button type="button" data-vid-toggle data-vid-playing="0" aria-label="Putar video" style="position: absolute; inset: 0; z-index: 4; width: 100%; height: 100%; border: 0; padding: 0; background: transparent; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: opacity 0.3s ease; opacity: 1;">
${indent}      <span data-vid-icon-wrap style="width: 56px; height: 56px; border-radius: 9999px; background: rgba(15, 23, 42, 0.72); border: 1.5px solid rgba(255, 255, 255, 0.32); backdrop-filter: blur(4px); color: #FFFFFF; display: flex; align-items: center; justify-content: center; box-shadow: 0 10px 26px rgba(0, 0, 0, 0.35);">
${indent}        <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true" style="margin-left: 3px;"><polygon points="6 4 20 12 6 20 6 4"/></svg>
${indent}      </span>
${indent}    </button>
${indent}  </div>
${indent}  <div style="display: flex; align-items: center; justify-content: center; margin-top: 8px; padding: 6px 12px; border-radius: 12px; background: #F1F5F9; border: 1px solid #E2E8F0;">
${indent}    <div style="width: 100%; max-width: 240px; display: flex; align-items: center; justify-content: center; gap: 8px;">
${indent}      <button type="button" data-vid-mute aria-label="Toggle suara" style="padding: 4px; border: none; background: transparent; cursor: pointer; font-size: 13px; line-height: 1; flex-shrink: 0;">&#128266;</button>
${indent}      <input type="range" data-vid-vol min="0" max="100" value="${volume}" aria-label="Volume Audio" style="flex: 1; min-width: 80px; accent-color: ${theme.accentColor}; cursor: pointer;" />
${indent}      <span data-vid-vol-label style="font-size: 11px; font-weight: 600; color: #475569; min-width: 32px; text-align: right; flex-shrink: 0;">${volume}%</span>
${indent}    </div>
${indent}  </div>
${indent}</div>`;
    }

    case 'catalog': {
      const items = block.content.catalogItems ?? [];
      const layout = advance.blockLayout;
      const isGrid = layout === 'grid';
      const detailEnabled = block.content.catalogDetailEnabled ?? true;
      const cartEnabled = block.content.catalogCartEnabled ?? true;
      const cartBtn = resolveCartButtonMetrics(block.content.catalogCartButtonSize);
      const wrapperStyle = isGrid
        ? `${css}; display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; text-align: left;`
        : `${css}; display: flex; flex-direction: column; gap: 10px; text-align: left;`;

      const makeCartSvg = (sz: number) =>
        `<svg viewBox="0 0 24 24" width="${sz}" height="${sz}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>`;
      const gridCartSvg = makeCartSvg(cartBtn.gridIconSize);
      const iconCartSvg = makeCartSvg(cartBtn.iconOnlySize);
      const compactCartSvg = makeCartSvg(cartBtn.compactIconSize);

      const catalogZoom =
        typeof block.content.imageZoom === 'number' && Number.isFinite(block.content.imageZoom)
          ? Math.max(50, Math.min(250, block.content.imageZoom))
          : 100;
      const catalogZoomCss =
        catalogZoom !== 100
          ? ` transform: scale(${(catalogZoom / 100).toFixed(2)}); transform-origin: center center;`
          : '';

      const catPeTypo = resolveProductTypography(block.style, block.content, theme);
      const catTitleCss = cssPropsToInlineStyle(catPeTypo.title);
      const catPriceCss = cssPropsToInlineStyle(catPeTypo.price);
      const catDescCss = cssPropsToInlineStyle(catPeTypo.description);
      const catBadgeCss = cssPropsToInlineStyle(catPeTypo.promoBadge);

      const itemCards = items
        .map((item) => {
          const peVis = resolveProductElementsVisibility(block.content, 'catalog', {
            showUnitSold: advance.showUnitSold,
            hasItemData: {
              comparePrice: Boolean(item.comparePrice?.trim()),
              promoBadge: Boolean(item.promoBadge?.trim() || item.badge?.trim()),
              stock: Boolean(item.stockText?.trim()),
              shipping: Boolean(item.shippingText?.trim()),
              rating: Boolean(item.rating?.trim() || item.reviewCountText?.trim()),
            },
          });
          const peData = resolveProductElementData(item, block.content, peVis);
          const soldHtml =
            advance.showUnitSold && peVis.rating ? ` · ${item.unitSold} terjual` : '';
          const meta = `${escapeHtml(item.price)}${soldHtml}`;
          const cardBase = `background: ${theme.cardBg}; border: 1px solid ${theme.borderColor}; border-radius: 14px; overflow: hidden; text-decoration: none; color: ${theme.textColor};`;
          const fit = item.imageObjectFit ?? 'cover';
          const itemRawZoom = item.imageZoom ?? catalogZoom;
          const itemZoom =
            typeof itemRawZoom === 'number' && Number.isFinite(itemRawZoom)
              ? Math.max(50, Math.min(250, itemRawZoom))
              : 100;
          const itemZoomCss =
            itemZoom !== 100
              ? ` transform: scale(${(itemZoom / 100).toFixed(2)}); transform-origin: center center;`
              : '';
          const ratio = item.imageAspectRatio;
          const ratioCss = (fallback?: string) => {
            const eff = ratio === 'auto' ? undefined : ratio ?? fallback;
            return eff ? `aspect-ratio: ${eff};` : '';
          };
          const badgeText = peData.promoBadge || item.badge?.trim() || '';
          const badgeHtml =
            peVis.promoBadge && badgeText
              ? `<span style="display:inline-block; padding:2px 6px; border-radius:6px; font-size:9px; font-weight:700; color:#FFFFFF; background:${theme.accentColor};${catBadgeCss ? ` ${catBadgeCss};` : ''}">${escapeHtml(badgeText)}</span>`
              : '';
          const catMetaHtml = (skipDesc = false) =>
            renderExportProductMetaHtml(block, item, theme, theme.accentColor, {
              showUnitSold: advance.showUnitSold,
              skip: {
                promoBadge: Boolean(badgeHtml),
                description: skipDesc,
                rating: Boolean(soldHtml && !peData.ratingText),
              },
            });
          const detailAttr = detailEnabled
            ? `data-open-detail="${escapeHtml(block.id)}::${escapeHtml(item.id)}" role="button" tabindex="0"`
            : '';
          const quickBtnAttr = `data-quick-add="${escapeHtml(block.id)}::${escapeHtml(item.id)}"`;
          const itemBtn = buildExportItemPrimaryBtn({
            blockType: 'catalog',
            blockId: block.id,
            itemId: item.id,
            itemTitle: item.title,
            itemPrice: item.price,
            content: block.content,
            cartCheckout,
            themeAccent: theme.accentColor,
            fallbackWaNumber: whatsappCenter?.mainPhone || block.content.catalogWhatsappNumber,
            iconSize: isGrid ? cartBtn.gridIconSize : cartBtn.iconOnlySize,
          });
          const itemCartOn = peVis.cta && itemBtn.on;
          const itemHasExtras = peVis.cta && itemBtn.extraBtns.length > 0;
          const itemAnyBtnOn = peVis.cta && (itemCartOn || itemHasExtras);
          const itemPairRaw = `${block.id}::${item.id}`;
          const itemBtnLabel = escapeHtml(itemBtn.label || '+ Keranjang');
          const itemBtnIconHtml = itemBtn.iconSvg;
          const itemBtnInner = `${itemBtnIconHtml}${itemBtn.iconOnly ? '' : `<span>${itemBtnLabel}</span>`}`;
          const renderCatQuickAction = (
            styleCss: string,
            contentHtml: string,
            ariaLabel = itemBtnLabel,
            inlineMulti = false
          ) => {
            if (!itemAnyBtnOn) return '';
            let primaryHtml = '';
            if (itemCartOn) {
              if (itemBtn.dest === 'direct_wa' && itemBtn.waHref) {
                primaryHtml = `<a href="${escapeHtml(itemBtn.waHref)}" target="_blank" rel="noopener noreferrer" aria-label="${ariaLabel}" style="${styleCss} text-decoration:none;">${contentHtml}</a>`;
              } else {
                primaryHtml = `<button type="button" ${quickBtnAttr} aria-label="${ariaLabel}" style="${styleCss}">${contentHtml}</button>`;
              }
            }
            if (!itemHasExtras) return primaryHtml;
            return renderExportMultiActionBarHtml({
              primaryHtml,
              extraBtns: itemBtn.extraBtns,
              buttonsLayout: itemBtn.buttonsLayout,
              pairKey: itemPairRaw,
              detailKey: itemPairRaw,
              fontSize: isGrid ? cartBtn.gridFontSize : 11.5,
              inline: inlineMulti,
            });
          };

          const catCardAttrs = `data-cat-card-id="${escapeHtml(
            item.id
          )}" data-cat-card-text="${escapeHtml(
            `${item.title || ''} ${item.subtitle || ''} ${item.description || ''}`.toLowerCase()
          )}"`;

          if (layout === 'grid') {
            const safeItemUrl = escapeHtml(sanitizeExternalUrl(item.url, '#'));
            const gridPad =
              itemBtn.py !== null || itemBtn.px !== null
                ? `${itemBtn.py ?? 7}px ${itemBtn.px ?? 12}px`
                : itemBtn.iconOnly
                ? '7px 10px'
                : cartBtn.gridPadding;
            const gridStyle = `${itemBtn.iconOnly ? '' : 'width:100%; '}padding:${gridPad}; border:0; border-radius:${cartBtn.gridRadius}px; background:${itemBtn.bg}; color:${itemBtn.fg}; font-size:${cartBtn.gridFontSize}px; font-weight:600; display:inline-flex; align-items:center; justify-content:center; gap:${cartBtn.gridGap}px; cursor:pointer; box-sizing:border-box;`;
            const mediaAndText = `
${indent}    ${badgeHtml ? `<div style="position:absolute; top:8px; left:8px; z-index:2;">${badgeHtml}</div>` : ''}${
              peVis.media
                ? `\n${indent}    <div style="width: 100%; ${ratioCss('1/1')} overflow: hidden; background: #F1F5F9;">
${indent}      <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" style="width: 100%; height: 100%; object-fit: ${fit}; display: block;${itemZoomCss}" />
${indent}    </div>`
                : ''
            }
${indent}    <div style="padding: 10px 10px ${itemAnyBtnOn ? '8px' : '10px'} 10px;">
${
              peVis.title
                ? `${indent}      <div style="font-size: 13px; font-weight: 700; margin-bottom: 4px;${catTitleCss ? ` ${catTitleCss};` : ''}">${escapeHtml(item.title)}</div>\n`
                : ''
            }${
              peVis.price
                ? `${indent}      <div style="font-size: 11px; opacity: 0.75;${catPriceCss ? ` ${catPriceCss};` : ''}">${meta}</div>\n`
                : ''
            }${indent}      ${catMetaHtml(false)}
${indent}    </div>`;
            const quickBtnHtml = itemAnyBtnOn
              ? `\n${indent}    <div style="padding: 0 10px 10px 10px; margin-top: auto; display:flex; justify-content:center;">${renderCatQuickAction(gridStyle, itemBtnInner)}</div>`
              : '';
            if (detailEnabled) {
              return `${indent}  <div ${catCardAttrs} ${detailAttr} style="${cardBase} position: relative; display: flex; flex-direction: column; cursor: pointer;">${mediaAndText}${quickBtnHtml}\n${indent}  </div>`;
            }
            return `${indent}  <div ${catCardAttrs} style="${cardBase} position: relative; display: flex; flex-direction: column;">\n${indent}    <a href="${safeItemUrl}" target="_blank" rel="noopener noreferrer" style="display: flex; flex-direction: column; flex: 1; text-decoration: none; color: inherit;">${mediaAndText}\n${indent}    </a>${quickBtnHtml}\n${indent}  </div>`;
          }

          if (layout === 'large-image') {
            const safeItemUrl = escapeHtml(sanitizeExternalUrl(item.url, '#'));
            const largeSizeCss =
              !itemBtn.iconOnly
                ? `padding:${itemBtn.py ?? 6}px ${itemBtn.px ?? 12}px;`
                : itemBtn.px !== null || itemBtn.py !== null
                ? `padding:${itemBtn.py ?? 8}px ${itemBtn.px ?? 8}px;`
                : `width:${cartBtn.iconBoxSize}px; height:${cartBtn.iconBoxSize}px;`;
            const largeBtnStyle = `${largeSizeCss} border:0; border-radius:${cartBtn.iconBoxRadius}px; background:${itemBtn.bg}; color:${itemBtn.fg}; font-size:11.5px; font-weight:700; display:inline-flex; align-items:center; justify-content:center; gap:5px; flex-shrink:0; cursor:pointer;`;
            const quickBtnHtml = renderCatQuickAction(largeBtnStyle, itemBtnInner);
            if (detailEnabled) {
              const inner = `
${indent}    ${badgeHtml ? `<div style="position:absolute; top:10px; left:10px; z-index:2;">${badgeHtml}</div>` : ''}${
                peVis.media
                  ? `\n${indent}    <div style="width: 100%; ${ratioCss('16/10')} overflow: hidden; background: #F1F5F9;">
${indent}      <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" style="width: 100%; height: 100%; object-fit: ${fit}; display: block;${itemZoomCss}" />
${indent}    </div>`
                  : ''
              }
${indent}    <div style="padding: 12px 14px; display: flex; justify-content: space-between; align-items: center; gap: 8px;">
${indent}      <div style="min-width: 0; flex: 1;">
${
                peVis.title
                  ? `${indent}        <div style="font-size: 14px; font-weight: 700;${catTitleCss ? ` ${catTitleCss};` : ''}">${escapeHtml(item.title)}</div>\n`
                  : ''
              }${
                peVis.price
                  ? `${indent}        <div style="font-size: 12px; opacity: 0.75; margin-top: 2px;${catPriceCss ? ` ${catPriceCss};` : ''}">${meta}</div>\n`
                  : ''
              }${indent}        ${catMetaHtml(false)}
${indent}      </div>
${
                peVis.cta
                  ? `${indent}      <div style="display:flex; align-items:center; gap:6px; flex-shrink:0;">
${indent}        <span style="font-size: 12px; font-weight: 600; color: ${theme.accentColor}; white-space: nowrap;">${escapeHtml(item.ctaLabel)}</span>
${indent}        ${quickBtnHtml}
${indent}      </div>`
                  : ''
              }
${indent}    </div>`;
              return `${indent}  <div ${catCardAttrs} ${detailAttr} style="${cardBase} position: relative; display: block; cursor: pointer;">${inner}\n${indent}  </div>`;
            }
            return `${indent}  <div ${catCardAttrs} style="${cardBase} position: relative; display: block;">
${indent}    <a href="${safeItemUrl}" target="_blank" rel="noopener noreferrer" style="display: block; position: relative; text-decoration: none; color: inherit;">
${indent}      ${badgeHtml ? `<div style="position:absolute; top:10px; left:10px; z-index:2;">${badgeHtml}</div>` : ''}${
              peVis.media
                ? `\n${indent}      <div style="width: 100%; ${ratioCss('16/10')} overflow: hidden; background: #F1F5F9;">
${indent}        <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" style="width: 100%; height: 100%; object-fit: ${fit}; display: block;${itemZoomCss}" />
${indent}      </div>`
                : ''
            }
${indent}    </a>
${indent}    <div style="padding: 12px 14px; display: flex; justify-content: space-between; align-items: center; gap: 8px;">
${indent}      <a href="${safeItemUrl}" target="_blank" rel="noopener noreferrer" style="flex: 1; min-width: 0; display: flex; justify-content: space-between; align-items: center; gap: 8px; text-decoration: none; color: inherit;">
${indent}        <div style="min-width: 0; flex: 1;">
${
              peVis.title
                ? `${indent}          <div style="font-size: 14px; font-weight: 700;${catTitleCss ? ` ${catTitleCss};` : ''}">${escapeHtml(item.title)}</div>\n`
                : ''
            }${
              peVis.price
                ? `${indent}          <div style="font-size: 12px; opacity: 0.75; margin-top: 2px;${catPriceCss ? ` ${catPriceCss};` : ''}">${meta}</div>\n`
                : ''
            }${indent}          ${catMetaHtml(false)}
${indent}        </div>
${peVis.cta ? `${indent}        <span style="font-size: 12px; font-weight: 600; color: ${theme.accentColor}; white-space: nowrap;">${escapeHtml(item.ctaLabel)}</span>` : ''}
${indent}      </a>
${peVis.cta ? `${indent}      ${quickBtnHtml}` : ''}
${indent}    </div>
${indent}  </div>`;
          }

          if (layout === 'compact') {
            const thumbSize = ratio && ratio !== 'auto'
              ? `width: 56px; ${ratioCss()}`
              : 'width: 52px; height: 52px;';
            const safeItemUrl = escapeHtml(sanitizeExternalUrl(item.url, '#'));
            const primaryBtn = detailEnabled
              ? `<button type="button" ${detailAttr} style="flex:1; padding: 8px 12px; border:0; border-radius: 8px; background: ${theme.accentColor}; color: #FFFFFF; font-size: 12px; font-weight: 600; cursor: pointer;">${escapeHtml(item.ctaLabel)}</button>`
              : `<a href="${safeItemUrl}" target="_blank" rel="noopener noreferrer" style="flex:1; display: block; text-align: center; padding: 8px 12px; border-radius: 8px; background: ${theme.accentColor}; color: #FFFFFF; font-size: 12px; font-weight: 600; text-decoration: none;">${escapeHtml(item.ctaLabel)}</a>`;
            const compactPad =
              itemBtn.py !== null || itemBtn.px !== null
                ? `${itemBtn.py ?? 7}px ${itemBtn.px ?? 10}px`
                : cartBtn.compactPadding;
            const compactBtnStyle = `padding:${compactPad}; border-radius:${cartBtn.compactRadius}px; border:0; background:${itemBtn.bg}; color:${itemBtn.fg}; font-size:11.5px; font-weight:700; display:inline-flex; align-items:center; justify-content:center; gap:5px; flex-shrink:0; cursor:pointer;`;
            return `${indent}  <div ${catCardAttrs} style="${cardBase} padding: 12px;">
${indent}    <div ${detailAttr} style="display: flex; gap: 10px; align-items: center; margin-bottom: 8px; ${detailEnabled ? 'cursor: pointer;' : ''}">
${
              peVis.media
                ? `${indent}      <div style="${thumbSize} border-radius: 10px; overflow: hidden; flex-shrink: 0; background: #F1F5F9;">
${indent}        <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" style="width: 100%; height: 100%; object-fit: ${fit}; display: block;${itemZoomCss}" />
${indent}      </div>\n`
                : ''
            }${indent}      <div style="min-width: 0; flex: 1;">
${indent}        ${badgeHtml ? `<div style="margin-bottom: 3px;">${badgeHtml}</div>` : ''}
${
              peVis.title
                ? `${indent}        <div style="font-size: 13px; font-weight: 700;${catTitleCss ? ` ${catTitleCss};` : ''}">${escapeHtml(item.title)}</div>\n`
                : ''
            }${
              peVis.price
                ? `${indent}        <div style="font-size: 11px; opacity: 0.75; margin-top: 2px;${catPriceCss ? ` ${catPriceCss};` : ''}">${meta}</div>\n`
                : ''
            }${indent}      </div>
${indent}    </div>
${indent}    ${catMetaHtml(false)}
${
              peVis.cta
                ? `${indent}    <div style="display:flex; align-items:center; gap:6px; margin-top:8px;">
${indent}      ${primaryBtn}
${indent}      ${renderCatQuickAction(compactBtnStyle, itemBtnInner)}
${indent}    </div>`
                : ''
            }
${indent}  </div>`;
          }

          // default layout
          const defaultThumbSize = ratio && ratio !== 'auto'
            ? `width: 64px; ${ratioCss()}`
            : 'width: 56px; height: 56px;';
          const defaultBody = `${
            peVis.media
              ? `\n${indent}    <div style="${defaultThumbSize} border-radius: 10px; overflow: hidden; flex-shrink: 0; background: #F1F5F9;">
${indent}      <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" style="width: 100%; height: 100%; object-fit: ${fit}; display: block;${itemZoomCss}" />
${indent}    </div>`
              : ''
          }
${indent}    <div style="flex: 1; min-width: 0;">
${indent}      ${badgeHtml ? `<div style="margin-bottom: 3px;">${badgeHtml}</div>` : ''}
${
            peVis.title
              ? `${indent}      <div style="font-size: 13px; font-weight: 700;${catTitleCss ? ` ${catTitleCss};` : ''}">${escapeHtml(item.title)}</div>\n`
              : ''
          }${
            peVis.description && item.subtitle
              ? `${indent}      <div style="font-size: 11px; opacity: 0.72; margin-top: 2px;${catDescCss ? ` ${catDescCss};` : ''}">${escapeHtml(item.subtitle)}</div>\n`
              : ''
          }${
            peVis.price
              ? `${indent}      <div style="font-size: 12px; font-weight: 600; color: ${theme.accentColor}; margin-top: 4px;${catPriceCss ? ` ${catPriceCss};` : ''}">${meta}</div>\n`
              : ''
          }${indent}      ${catMetaHtml(Boolean(item.subtitle))}
${indent}    </div>`;
          const defSizeCss =
            !itemBtn.iconOnly
              ? `padding:${itemBtn.py ?? 6}px ${itemBtn.px ?? 12}px;`
              : itemBtn.px !== null || itemBtn.py !== null
              ? `padding:${itemBtn.py ?? 8}px ${itemBtn.px ?? 8}px;`
              : `width:${cartBtn.iconBoxSize}px; height:${cartBtn.iconBoxSize}px;`;
          const defBtnStyle = `${defSizeCss} border:0; border-radius:${cartBtn.iconBoxRadius}px; background:${itemBtn.bg}; color:${itemBtn.fg}; font-size:11.5px; font-weight:700; display:inline-flex; align-items:center; justify-content:center; gap:5px; flex-shrink:0; cursor:pointer;`;
          const defaultQuickBtn = itemAnyBtnOn
            ? `\n${indent}    ${renderCatQuickAction(defBtnStyle, itemBtnInner, itemBtnLabel, !itemHasExtras)}`
            : '';
          const safeItemUrl = escapeHtml(sanitizeExternalUrl(item.url, '#'));
          if (itemHasExtras) {
            const topRow = detailEnabled
              ? `<div ${detailAttr} style="display: flex; align-items: center; gap: 12px; cursor: pointer;">${defaultBody}</div>`
              : `<a href="${safeItemUrl}" target="_blank" rel="noopener noreferrer" style="display: flex; align-items: center; gap: 12px; text-decoration: none; color: inherit;">${defaultBody}</a>`;
            return `${indent}  <div ${catCardAttrs} style="${cardBase} display: flex; flex-direction: column; gap: 8px; padding: 10px 12px;">\n${indent}    ${topRow}${defaultQuickBtn}\n${indent}  </div>`;
          }
          if (detailEnabled) {
            return `${indent}  <div ${catCardAttrs} ${detailAttr} style="${cardBase} display: flex; align-items: center; gap: 12px; padding: 10px 12px; cursor: pointer;">${defaultBody}${defaultQuickBtn}\n${indent}  </div>`;
          }
          return `${indent}  <div ${catCardAttrs} style="${cardBase} display: flex; align-items: center; gap: 12px; padding: 10px 12px;">\n${indent}    <a href="${safeItemUrl}" target="_blank" rel="noopener noreferrer" style="flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px; text-decoration: none; color: inherit;">${defaultBody}\n${indent}    </a>${defaultQuickBtn}\n${indent}  </div>`;
        })
        .join('\n');

      return `${indent}<div style="${wrapperStyle}">\n${itemCards}\n${indent}</div>`;
    }

    case 'social': {
      const visibleItems = (block.content.socialItems ?? []).filter((item) => item.visible);
      if (visibleItems.length === 0) return '';

      const socialStyle = block.content.socialStyle ?? 'filled';
      const socialShape = block.content.socialShape ?? 'circle';
      const { boxSize, iconSize, gap } = resolveSocialMetrics(block.content);
      const useBrand = block.content.socialUseBrandColors ?? true;
      const customColor = block.content.socialColor ?? theme.accentColor;

      const justify =
        block.style.align === 'left'
          ? 'flex-start'
          : block.style.align === 'right'
          ? 'flex-end'
          : 'center';

      const radius = socialShape === 'rounded' ? '12px' : '9999px';

      const links = visibleItems
        .map((item) => {
          const meta = SOCIAL_PLATFORMS[item.platform];
          const activeColor = useBrand ? meta.brandColor : customColor;
          const visualCss =
            socialStyle === 'filled'
              ? `background-color: ${activeColor}; color: #FFFFFF;`
              : socialStyle === 'outline'
              ? `background-color: transparent; color: ${activeColor}; border: 1.5px solid ${activeColor};`
              : `background-color: transparent; color: ${activeColor};`;
          const href = escapeHtml(sanitizeExternalUrl(item.url, '#'));
          const label = escapeHtml(meta.label);

          return `${indent}  <a href="${href}" target="_blank" rel="noopener noreferrer" aria-label="${label}" title="${label}" style="width: ${boxSize}px; height: ${boxSize}px; border-radius: ${radius}; display: inline-flex; align-items: center; justify-content: center; text-decoration: none; box-sizing: border-box; flex-shrink: 0; ${visualCss}"><svg viewBox="${meta.viewBox}" width="${iconSize}" height="${iconSize}" aria-hidden="true">${meta.svgInner}</svg></a>`;
        })
        .join('\n');

      return `${indent}<div style="${css}; display: flex; flex-wrap: wrap; align-items: center; justify-content: ${justify}; gap: ${gap}px;">\n${links}\n${indent}</div>`;
    }

    case 'social_follower': {
      const accounts = block.content.socialFollowerAccounts ?? [];
      if (accounts.length === 0) return '';

      const gap = block.content.socialFollowerGap ?? 10;
      const radius = block.style.borderRadius;
      const cardBg =
        block.style.backgroundColor && block.style.backgroundColor !== 'transparent'
          ? block.style.backgroundColor
          : theme.cardBg;
      const borderCol =
        block.style.borderWidth > 0 ? block.style.borderColor : theme.borderColor;
      const textCol = resolvedTextColor;

      const cardsHtml = accounts
        .map((acc) => {
          const meta = SOCIAL_PLATFORMS[acc.platform] ?? SOCIAL_PLATFORMS.instagram;
          const avatar = acc.avatar?.trim() ?? '';
          const accountName = acc.accountName || 'Nama Akun Sosmed';
          const handle = acc.handle || '@username';
          const accountUrl = sanitizeExternalUrl(acc.accountUrl, meta.placeholderUrl);
          const followLabel = acc.followLabel?.trim() || 'Ikuti';

          const avatarHtml = avatar
            ? `<img src="${escapeHtml(avatar)}" alt="${escapeHtml(accountName)}" referrerpolicy="no-referrer" style="width: 44px; height: 44px; border-radius: 9999px; object-fit: cover; border: 1px solid ${borderCol}; display: block;" />`
            : `<div style="width: 44px; height: 44px; border-radius: 9999px; background: ${meta.brandColor}; color: #FFFFFF; display: flex; align-items: center; justify-content: center;"><svg viewBox="${meta.viewBox}" width="20" height="20" aria-hidden="true">${meta.svgInner}</svg></div>`;

          const verifiedHtml = acc.verified
            ? `<svg viewBox="0 0 24 24" width="14" height="14" fill="#3B82F6" aria-hidden="true" style="flex-shrink: 0;"><path d="M12 2l2.39 1.66 2.86-.42.98 2.72 2.48 1.52-.64 2.82 1.24 2.61-2.06 2.04.14 2.89-2.83.62-1.68 2.38L12 20.1l-2.88.74-1.68-2.38-2.83-.62.14-2.89L2.69 12.9l1.24-2.61-.64-2.82 2.48-1.52.98-2.72 2.86.42L12 2zm-1.1 13.1l5.1-5.1-1.4-1.4-3.7 3.7-1.7-1.7-1.4 1.4 3.1 3.1z"/></svg>`
            : '';

          const bioHtml = acc.bio?.trim()
            ? `\n${indent}    <p style="margin: 0; font-size: 11px; opacity: 0.82; line-height: 1.5; white-space: pre-line;">${escapeHtml(
                acc.bio
              )}</p>`
            : '';

          const stats = [
            { label: acc.postsLabel?.trim() || 'Postingan', val: acc.postsCount?.trim() ?? '' },
            { label: acc.followersLabel?.trim() || 'Follower', val: acc.followers?.trim() ?? '' },
            { label: acc.followingLabel?.trim() || 'Mengikuti', val: acc.following?.trim() ?? '' },
          ].filter((x) => Boolean(x.val));

          const statsHtml = stats.length
            ? `\n${indent}    <div style="display: grid; grid-template-columns: repeat(${stats.length}, 1fr); gap: 4px; padding: 8px; border-radius: 12px; border: 1px solid ${borderCol}; background: rgba(148, 163, 184, 0.06); text-align: center;">\n${stats
                .map(
                  (st) =>
                    `${indent}      <div><div style="font-size: 12px; font-weight: 700;">${escapeHtml(
                      st.val
                    )}</div><div style="font-size: 10px; opacity: 0.7;">${escapeHtml(
                      st.label
                    )}</div></div>`
                )
                .join('\n')}\n${indent}    </div>`
            : '';

          const accPosts = acc.posts ?? [];
          const hasDropdown = Boolean(acc.showPostsDropdown);
          const dropdownLabel = acc.postsDropdownLabel?.trim() || 'Lihat Postingan';
          const defaultOpen = Boolean(acc.postsDefaultOpen);
          const postRatio =
            acc.postsRatio && acc.postsRatio !== 'custom' ? acc.postsRatio : '4/5';

          const dropdownHtml = hasDropdown
            ? (() => {
                const slidesInner =
                  accPosts.length === 0
                    ? `<div style="padding: 16px 10px; border-radius: 10px; border: 1px dashed ${borderCol}; text-align: center; font-size: 11px; opacity: 0.72;">Belum ada postingan foto / video.</div>`
                    : accPosts
                        .map((post, pIdx) => {
                          const rawVid = post.videoUrl?.trim() ?? '';
                          const ytId = rawVid ? extractYouTubeId(rawVid) : null;
                          const isDirect =
                            isDirectVideoUrl(rawVid) || /^data:video\//i.test(rawVid);
                          const ttId =
                            !isDirect && rawVid && isValidTikTokUrl(rawVid)
                              ? extractTikTokId(rawVid) || rawVid
                              : null;
                          const igInfo =
                            !isDirect && rawVid && isValidInstagramVideoUrl(rawVid)
                              ? extractInstagramInfo(rawVid)
                              : null;
                          const fbUrl =
                            !isDirect && rawVid && isValidFacebookVideoUrl(rawVid)
                              ? normalizeFacebookVideoUrl(rawVid)
                              : null;
                          const vidKind = isDirect
                            ? 'direct'
                            : ytId
                            ? 'youtube'
                            : ttId
                            ? 'tiktok'
                            : igInfo || (rawVid && isValidInstagramVideoUrl(rawVid))
                            ? 'instagram'
                            : fbUrl
                            ? 'facebook'
                            : '';
                          const vidId = isDirect
                            ? rawVid
                            : ytId ||
                              ttId ||
                              (igInfo ? `${igInfo.kind}/${igInfo.code}` : rawVid) ||
                              fbUrl ||
                              '';
                          const poster =
                            post.imageUrl?.trim() ||
                            (ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : '');

                          const mediaPart =
                            post.mediaType === 'video'
                              ? `<div data-sf-video-box data-sf-kind="${escapeHtml(
                                  vidKind
                                )}" data-sf-id="${escapeHtml(vidId)}" data-sf-url="${escapeHtml(
                                  rawVid
                                )}" style="position: relative; width: 100%; aspect-ratio: ${postRatio}; background: #0F172A; overflow: hidden;">
${indent}            ${
                                  poster
                                    ? `<img src="${escapeHtml(poster)}" alt="${escapeHtml(
                                        post.caption || `Video ${pIdx + 1}`
                                      )}" draggable="false" referrerpolicy="no-referrer" style="width: 100%; height: 100%; object-fit: cover; display: block;" />`
                                    : `<div style="width: 100%; height: 100%; background: linear-gradient(135deg, #1E293B, #020617);"></div>`
                                }
${indent}            <div style="position: absolute; inset: 0; background: rgba(2, 6, 23, 0.25); pointer-events: none;"></div>
${indent}            <button type="button" data-sf-play aria-label="Putar video" style="position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); z-index: 3; width: 52px; height: 52px; border-radius: 9999px; border: none; background: rgba(255, 255, 255, 0.95); color: ${
                                  meta.brandColor
                                }; box-shadow: 0 8px 20px rgba(0,0,0,0.25); display: flex; align-items: center; justify-content: center; cursor: pointer; font-size: 18px; padding-left: 3px;">&#9654;</button>
${indent}          </div>`
                              : `<div style="position: relative; width: 100%; aspect-ratio: ${postRatio}; background: #F1F5F9; overflow: hidden;">
${indent}            <img src="${escapeHtml(post.imageUrl)}" alt="${escapeHtml(
                                  post.caption || `Postingan ${pIdx + 1}`
                                )}" draggable="false" referrerpolicy="no-referrer" style="width: 100%; height: 100%; object-fit: cover; display: block;" />
${indent}          </div>`;

                          const cleanPostUrl = sanitizeExternalUrl(post.url, '');
                          const postFooter =
                            post.caption?.trim() || cleanPostUrl
                              ? `<div style="padding: 8px 10px; font-size: 11px; line-height: 1.45; display: flex; flex-direction: column; gap: 4px;">${
                                  post.caption?.trim()
                                    ? `<div style="opacity: 0.85; white-space: pre-line;">${escapeHtml(
                                        post.caption
                                      )}</div>`
                                    : ''
                                }${
                                  cleanPostUrl
                                    ? `<a href="${escapeHtml(
                                        cleanPostUrl
                                      )}" target="_blank" rel="noopener noreferrer" style="color: ${
                                        meta.brandColor
                                      }; font-weight: 600; text-decoration: none; align-self: flex-start;">Buka Postingan &#8599;</a>`
                                    : ''
                                }</div>`
                              : '';

                          return `${indent}        <div data-sfa-slide="${pIdx}" style="display: ${
                            pIdx === 0 ? 'block' : 'none'
                          }; border: 1px solid ${borderCol}; border-radius: 10px; overflow: hidden; background: rgba(148, 163, 184, 0.05);">
${indent}          ${mediaPart}${postFooter}
${indent}        </div>`;
                        })
                        .join('\n');

                const navBar =
                  accPosts.length > 1
                    ? `\n${indent}      <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 8px;">
${indent}        <button type="button" data-sfa-prev style="padding: 4px 10px; border-radius: 8px; border: 1px solid ${borderCol}; background: transparent; color: ${textCol}; font-size: 11px; font-weight: 600; cursor: pointer;">&#8249; Sebelumnya</button>
${indent}        <span data-sfa-counter style="font-size: 10.5px; font-weight: 600; opacity: 0.72;">1 / ${accPosts.length}</span>
${indent}        <button type="button" data-sfa-next style="padding: 4px 10px; border-radius: 8px; border: 1px solid ${borderCol}; background: transparent; color: ${textCol}; font-size: 11px; font-weight: 600; cursor: pointer;">Berikutnya &#8250;</button>
${indent}      </div>`
                    : '';

                return `\n${indent}    <div style="padding-top: 2px;">
${indent}      <button type="button" data-sfa-toggle aria-expanded="${
                  defaultOpen ? 'true' : 'false'
                }" style="width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 10px; border-radius: 10px; border: 1px solid ${borderCol}; background: rgba(148, 163, 184, 0.08); color: ${textCol}; font-size: 11px; font-weight: 600; cursor: pointer;">
${indent}        <span style="display: inline-flex; align-items: center; gap: 6px;"><span>${escapeHtml(
                  dropdownLabel
                )}</span>${
                  accPosts.length > 0
                    ? `<span style="padding: 1px 6px; border-radius: 9999px; background: ${meta.brandColor}22; color: ${meta.brandColor}; font-size: 10px; font-weight: 700;">${accPosts.length}</span>`
                    : ''
                }</span>
${indent}        <svg data-sfa-chevron viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="transition: transform 0.2s ease; transform: rotate(${
                  defaultOpen ? '180deg' : '0deg'
                });"><polyline points="6 9 12 15 18 9"/></svg>
${indent}      </button>
${indent}      <div data-sfa-panel style="display: ${
                  defaultOpen ? 'block' : 'none'
                }; margin-top: 8px;">
${slidesInner}${navBar}
${indent}      </div>
${indent}    </div>`;
              })()
            : '';

          return `${indent}  <div data-sfa-card style="width: 100%; box-sizing: border-box; background: ${cardBg}; border: 1px solid ${borderCol}; border-radius: ${radius}px; color: ${textCol}; padding: 14px; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05); display: flex; flex-direction: column; gap: 10px; text-align: left;">
${indent}    <div style="display: flex; align-items: center; justify-content: space-between; gap: 10px;">
${indent}      <div style="display: flex; align-items: center; gap: 10px; min-width: 0;">
${indent}        <div style="position: relative; flex-shrink: 0;">
${indent}          ${avatarHtml}
${indent}          <span style="position: absolute; bottom: -2px; right: -2px; width: 18px; height: 18px; border-radius: 9999px; background: ${meta.brandColor}; color: #FFFFFF; display: flex; align-items: center; justify-content: center; box-shadow: 0 0 0 2px #FFFFFF;"><svg viewBox="${meta.viewBox}" width="10" height="10" aria-hidden="true">${meta.svgInner}</svg></span>
${indent}        </div>
${indent}        <div style="min-width: 0;">
${indent}          <div style="display: flex; align-items: center; gap: 4px; font-size: 12px; font-weight: 700;"><span>${escapeHtml(
            accountName
          )}</span>${verifiedHtml}</div>
${indent}          <div style="font-size: 11px; opacity: 0.7;">${escapeHtml(handle)} · ${escapeHtml(
            meta.label
          )}</div>
${indent}        </div>
${indent}      </div>
${indent}      <a href="${escapeHtml(
            accountUrl
          )}" target="_blank" rel="noopener noreferrer" style="padding: 6px 12px; border-radius: 8px; background: ${
            meta.brandColor
          }; color: #FFFFFF; font-size: 11px; font-weight: 600; text-decoration: none; flex-shrink: 0;">${escapeHtml(
            followLabel
          )}</a>
${indent}    </div>${bioHtml}${statsHtml}${dropdownHtml}
${indent}  </div>`;
        })
        .join('\n');

      return `${indent}<div style="${css}; display: flex; flex-direction: column; gap: ${gap}px; text-align: left;">\n${cardsHtml}\n${indent}</div>`;
    }

    case 'carousel': {
      const items = block.content.carouselItems ?? [];
      if (items.length === 0) return '';
      const ratio = block.content.carouselAspectRatio ?? '4/5';
      const customHeightPx = Math.max(120, Math.min(720, block.content.carouselHeightPx ?? 320));
      const customWidthPx =
        typeof block.content.carouselWidthPx === 'number' && block.content.carouselWidthPx > 0
          ? Math.max(160, Math.min(640, block.content.carouselWidthPx))
          : 0;
      const mediaBoxCss =
        ratio === 'custom' ? `height: ${customHeightPx}px;` : `aspect-ratio: ${ratio};`;
      const widthLimitCss = customWidthPx > 0 ? ` max-width: ${customWidthPx}px; margin-inline: auto;` : '';
      const fit = block.content.carouselObjectFit ?? 'cover';
      const radius = block.style.borderRadius;
      const align = block.style.align;

      const slidesHtml = items
        .map((item, idx) => {
          const cleanUrl = sanitizeExternalUrl(item.url, '');
          const titleHtml = item.title.trim()
            ? `<div style="font-size: 13px; font-weight: 700; line-height: 1.35;">${escapeHtml(item.title)}</div>`
            : '';
          const captionHtml = item.caption.trim()
            ? `<div style="font-size: 12px; opacity: 0.78; line-height: 1.45; margin-top: 4px; white-space: pre-line;">${escapeHtml(item.caption)}</div>`
            : '';
          const footerHtml =
            titleHtml || captionHtml
              ? `<div style="padding: 10px 14px; text-align: ${align};">${titleHtml}${captionHtml}</div>`
              : '';
          const carZoom =
            typeof block.content.imageZoom === 'number' && Number.isFinite(block.content.imageZoom)
              ? Math.max(50, Math.min(250, block.content.imageZoom))
              : 100;
          const carZoomCss =
            carZoom !== 100
              ? ` transform: scale(${(carZoom / 100).toFixed(2)}); transform-origin: center center;`
              : '';
          const cardHtml = `<div style="background: ${theme.cardBg}; border: 1px solid ${theme.borderColor}; border-radius: ${radius}px; overflow: hidden; color: ${resolvedTextColor};">
${indent}        <div style="position: relative; width: 100%; ${mediaBoxCss} background: #F1F5F9; overflow: hidden;">
${indent}          <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title || `Foto ${idx + 1}`)}" draggable="false" referrerpolicy="no-referrer" style="width: 100%; height: 100%; object-fit: ${fit}; display: block;${carZoomCss}" />
${indent}        </div>${footerHtml}
${indent}      </div>`;

          if (cleanUrl) {
            return `${indent}    <div style="flex: 0 0 100%; scroll-snap-align: start; box-sizing: border-box;">\n${indent}      <a href="${escapeHtml(cleanUrl)}" target="_blank" rel="noopener noreferrer" draggable="false" style="display: block; text-decoration: none; color: inherit;">${cardHtml}</a>\n${indent}    </div>`;
          }
          return `${indent}    <div style="flex: 0 0 100%; scroll-snap-align: start; box-sizing: border-box;">\n${indent}      ${cardHtml}\n${indent}    </div>`;
        })
        .join('\n');

      const showDots = block.content.carouselShowDots !== false;
      const dotsPosition = block.content.carouselDotsPosition ?? 'below';
      const isDotsOverlay = dotsPosition === 'overlay';
      const showArrows = block.content.carouselShowArrows !== false;
      const showScrollbar = Boolean(block.content.carouselShowScrollbar);
      const carTrackClass = showScrollbar ? '' : ' class="lynk-hide-scrollbar"';

      const carSi = resolveSlideIndicator(
        block.content.slideIndicator,
        dotsPosition,
        theme.accentColor || '#00C98A'
      );
      const carSiAttrs = serializeSlideIndicatorAttrs(
        carSi,
        'horizontal',
        Boolean(block.content.slideIndicator?.activeColor?.trim())
      );
      const carContainerCss = buildIndicatorContainerInlineCss(carSi, 'horizontal');
      const dotButtonsHtml = renderExportSlideIndicatorInnerHtml(carSi, {
        count: items.length,
        activeIndex: 0,
        orientation: 'horizontal',
        attrName: 'data-car-dot',
        ariaPrefix: 'Lihat foto',
        extraAttrPerItem: () => (isDotsOverlay ? ' data-dot-overlay="1"' : ''),
      });

      const overlayDotsHtml =
        showDots && isDotsOverlay && items.length > 1
          ? `\n${indent}    <div style="position: absolute; top: 0; left: 0; right: 0; ${mediaBoxCss} z-index: 4; pointer-events: none; display: flex; align-items: flex-end; justify-content: center; padding-bottom: 10px;">
${indent}      <div ${carSiAttrs} style="pointer-events: auto; ${carContainerCss};">${dotButtonsHtml}</div>
${indent}    </div>`
          : '';

      const belowDotsHtml =
        showDots && !isDotsOverlay && items.length > 1
          ? `\n${indent}  <div style="display: flex; align-items: center; justify-content: center; margin-top: 10px;">
${indent}    <div ${carSiAttrs} style="${carContainerCss};">${dotButtonsHtml}</div>
${indent}  </div>`
          : '';

      const navHtml =
        showArrows && items.length > 1
          ? `\n${indent}    <div data-car-counter style="position: absolute; top: 10px; right: 10px; z-index: 3; padding: 2px 8px; border-radius: 9999px; background: rgba(15, 23, 42, 0.65); color: #FFFFFF; font-size: 10px; font-weight: 600; pointer-events: none;">1 / ${items.length}</div>
${indent}    <button type="button" data-car-prev aria-label="Foto sebelumnya" style="position: absolute; left: 8px; top: 50%; transform: translateY(-50%); z-index: 3; width: 28px; height: 28px; border-radius: 9999px; border: 1px solid #E2E8F0; background: rgba(255, 255, 255, 0.92); color: #0F172A; font-size: 16px; line-height: 1; display: flex; align-items: center; justify-content: center; cursor: pointer; opacity: 0.3;">&#8249;</button>
${indent}    <button type="button" data-car-next aria-label="Foto berikutnya" style="position: absolute; right: 8px; top: 50%; transform: translateY(-50%); z-index: 3; width: 28px; height: 28px; border-radius: 9999px; border: 1px solid #E2E8F0; background: rgba(255, 255, 255, 0.92); color: #0F172A; font-size: 16px; line-height: 1; display: flex; align-items: center; justify-content: center; cursor: pointer;">&#8250;</button>`
          : '';

      return `${indent}<div data-carousel data-car-accent="${escapeHtml(theme.accentColor)}" style="${css};${widthLimitCss}">
${indent}  <div style="position: relative;">
${indent}    <div data-car-track${carTrackClass} style="display: flex; overflow-x: auto; scroll-snap-type: x mandatory; scroll-behavior: smooth; border-radius: ${radius}px; -webkit-overflow-scrolling: touch; cursor: grab;">
${slidesHtml}
${indent}    </div>${navHtml}${overlayDotsHtml}
${indent}  </div>${belowDotsHtml}
${indent}</div>`;
    }

    case 'social_feed': {
      const platform = block.content.socialFeedPlatform ?? 'instagram';
      const meta = SOCIAL_PLATFORMS[platform] ?? SOCIAL_PLATFORMS.instagram;
      const avatar = block.content.socialFeedAvatar?.trim() ?? '';
      const accountName = block.content.socialFeedAccountName ?? 'Nama Usaha Anda';
      const handle = block.content.socialFeedHandle ?? '@namausaha';
      const accountUrl = sanitizeExternalUrl(block.content.socialFeedAccountUrl, meta.placeholderUrl);
      const verified = block.content.socialFeedVerified ?? true;
      const followLabel = block.content.socialFeedFollowLabel ?? 'Ikuti';
      const ratio = block.content.socialFeedRatio ?? '4/5';
      const posts = block.content.socialFeedPosts ?? [];
      const mediaRadius = Math.max(8, Math.min(block.style.borderRadius, 14));

      const avatarHtml = avatar
        ? `<img src="${escapeHtml(avatar)}" alt="${escapeHtml(accountName)}" referrerpolicy="no-referrer" style="width: 44px; height: 44px; border-radius: 9999px; object-fit: cover; border: 1px solid ${theme.borderColor}; display: block;" />`
        : `<div style="width: 44px; height: 44px; border-radius: 9999px; background: ${meta.brandColor}; color: #FFFFFF; display: flex; align-items: center; justify-content: center;"><svg viewBox="${meta.viewBox}" width="20" height="20" aria-hidden="true">${meta.svgInner}</svg></div>`;

      const verifiedHtml = verified
        ? `<svg viewBox="0 0 24 24" width="14" height="14" fill="#3B82F6" aria-hidden="true" style="flex-shrink: 0;"><path d="M12 2l2.39 1.66 2.86-.42.98 2.72 2.48 1.52-.64 2.82 1.24 2.61-2.06 2.04.14 2.89-2.83.62-1.68 2.38L12 20.1l-2.88.74-1.68-2.38-2.83-.62.14-2.89L2.69 12.9l1.24-2.61-.64-2.82 2.48-1.52.98-2.72 2.86.42L12 2zm-1.1 13.1l5.1-5.1-1.4-1.4-3.7 3.7-1.7-1.7-1.4 1.4 3.1 3.1z"/></svg>`
        : '';

      const followersVal = block.content.socialFeedFollowers?.trim() ?? '';
      const followersLbl =
        block.content.socialFeedFollowersLabel?.trim() ||
        (platform === 'youtube' ? 'Subscriber' : 'Follower');
      const followerHtml = followersVal
        ? `<div style="padding: 4px 8px; border-radius: 8px; border: 1px solid ${theme.borderColor}; background: rgba(148, 163, 184, 0.06); text-align: center; line-height: 1.2; flex-shrink: 0;"><div style="font-size: 11px; font-weight: 700;">${escapeHtml(
            followersVal
          )}</div><div style="font-size: 9.5px; opacity: 0.7;">${escapeHtml(
            followersLbl
          )}</div></div>`
        : '';

      const bioHtml = block.content.socialFeedBio?.trim()
        ? `\n${indent}  <p style="margin: 0; font-size: 11px; opacity: 0.82; line-height: 1.5; white-space: pre-line;">${escapeHtml(
            block.content.socialFeedBio
          )}</p>`
        : '';

      const slidesHtml = posts
        .map((post, idx) => {
          const rawVid = post.videoUrl?.trim() ?? '';
          const ytId = rawVid ? extractYouTubeId(rawVid) : null;
          const isDirect =
            isDirectVideoUrl(rawVid) || /^data:video\//i.test(rawVid);
          const ttId = !isDirect && rawVid && isValidTikTokUrl(rawVid) ? extractTikTokId(rawVid) || rawVid : null;
          const igInfo = !isDirect && rawVid && isValidInstagramVideoUrl(rawVid) ? extractInstagramInfo(rawVid) : null;
          const fbUrl = !isDirect && rawVid && isValidFacebookVideoUrl(rawVid) ? normalizeFacebookVideoUrl(rawVid) : null;
          const vidKind = isDirect
            ? 'direct'
            : ytId
            ? 'youtube'
            : ttId
            ? 'tiktok'
            : igInfo || (rawVid && isValidInstagramVideoUrl(rawVid))
            ? 'instagram'
            : fbUrl
            ? 'facebook'
            : '';
          const vidId = isDirect
            ? rawVid
            : ytId || ttId || (igInfo ? `${igInfo.kind}/${igInfo.code}` : rawVid) || fbUrl || '';
          const poster =
            post.imageUrl?.trim() ||
            (ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : '');

          const sfZoom =
            typeof block.content.imageZoom === 'number' && Number.isFinite(block.content.imageZoom)
              ? Math.max(50, Math.min(250, block.content.imageZoom))
              : 100;
          const sfZoomCss =
            sfZoom !== 100
              ? ` transform: scale(${(sfZoom / 100).toFixed(2)}); transform-origin: center center;`
              : '';
          const mediaHtml =
            post.mediaType === 'video'
              ? `<div data-sf-video-box data-sf-kind="${escapeHtml(vidKind)}" data-sf-id="${escapeHtml(
                  vidId
                )}" data-sf-url="${escapeHtml(rawVid)}" style="position: relative; width: 100%; aspect-ratio: ${ratio}; background: #0F172A; overflow: hidden;">
${indent}          ${
                  poster
                    ? `<img src="${escapeHtml(poster)}" alt="${escapeHtml(
                        post.caption || `Video ${idx + 1}`
                      )}" draggable="false" referrerpolicy="no-referrer" style="width: 100%; height: 100%; object-fit: cover; display: block;${sfZoomCss}" />`
                    : `<div style="width: 100%; height: 100%; background: linear-gradient(135deg, #1E293B, #020617);"></div>`
                }
${indent}          <div style="position: absolute; inset: 0; background: rgba(2, 6, 23, 0.25); pointer-events: none;"></div>
${indent}          <button type="button" data-sf-play aria-label="Putar video" style="position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); z-index: 3; width: 56px; height: 56px; border-radius: 9999px; border: none; background: rgba(255, 255, 255, 0.95); color: ${theme.accentColor}; box-shadow: 0 10px 25px rgba(0,0,0,0.25); display: flex; align-items: center; justify-content: center; cursor: pointer; font-size: 20px; padding-left: 4px;">&#9654;</button>
${indent}        </div>`
              : `<div style="position: relative; width: 100%; aspect-ratio: ${ratio}; background: #F1F5F9; overflow: hidden;">
${indent}          <img src="${escapeHtml(post.imageUrl)}" alt="${escapeHtml(
                  post.caption || `Postingan ${idx + 1}`
                )}" draggable="false" referrerpolicy="no-referrer" style="width: 100%; height: 100%; object-fit: cover; display: block;${sfZoomCss}" />
${indent}        </div>`;

          const cleanUrl = sanitizeExternalUrl(post.url, '');
          const metaRow =
            post.likes?.trim() || post.comments?.trim() || cleanUrl
              ? `<div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 11px; margin-bottom: 4px;">
${indent}            <div style="display: flex; align-items: center; gap: 10px; opacity: 0.82;">
${indent}              ${post.likes?.trim() ? `<span>&#10084;&#65039; <strong>${escapeHtml(post.likes)}</strong></span>` : ''}
${indent}              ${post.comments?.trim() ? `<span>&#128172; <strong>${escapeHtml(post.comments)}</strong></span>` : ''}
${indent}            </div>
${indent}            ${cleanUrl ? `<a href="${escapeHtml(cleanUrl)}" target="_blank" rel="noopener noreferrer" style="color: ${theme.accentColor}; font-weight: 600; text-decoration: none;">Lihat Post &#8599;</a>` : ''}
${indent}          </div>`
              : '';
          const captionRow = post.caption.trim()
            ? `<div style="font-size: 11px; line-height: 1.45; opacity: 0.85; white-space: pre-line;">${escapeHtml(post.caption)}</div>`
            : '';
          const footerHtml =
            metaRow || captionRow
              ? `\n${indent}        <div style="padding: 10px 12px;">${metaRow}${captionRow}</div>`
              : '';

          return `${indent}    <div style="flex: 0 0 100%; scroll-snap-align: start; box-sizing: border-box;">
${indent}      <div style="border: 1px solid ${theme.borderColor}; border-radius: ${mediaRadius}px; overflow: hidden; background: rgba(148, 163, 184, 0.05);">
${indent}        ${mediaHtml}${footerHtml}
${indent}      </div>
${indent}    </div>`;
        })
        .join('\n');

      const navHtml =
        posts.length > 1
          ? `\n${indent}    <div data-car-counter style="position: absolute; top: 10px; right: 10px; z-index: 3; padding: 2px 8px; border-radius: 9999px; background: rgba(15, 23, 42, 0.65); color: #FFFFFF; font-size: 10px; font-weight: 600; pointer-events: none;">1 / ${posts.length}</div>
${indent}    <button type="button" data-car-prev aria-label="Postingan sebelumnya" style="position: absolute; left: 8px; top: 50%; transform: translateY(-50%); z-index: 3; width: 28px; height: 28px; border-radius: 9999px; border: 1px solid #E2E8F0; background: rgba(255, 255, 255, 0.92); color: #0F172A; font-size: 16px; line-height: 1; display: flex; align-items: center; justify-content: center; cursor: pointer; opacity: 0.3;">&#8249;</button>
${indent}    <button type="button" data-car-next aria-label="Postingan berikutnya" style="position: absolute; right: 8px; top: 50%; transform: translateY(-50%); z-index: 3; width: 28px; height: 28px; border-radius: 9999px; border: 1px solid #E2E8F0; background: rgba(255, 255, 255, 0.92); color: #0F172A; font-size: 16px; line-height: 1; display: flex; align-items: center; justify-content: center; cursor: pointer;">&#8250;</button>`
          : '';

      const feedShowDots = block.content.socialFeedShowDots !== false;
      const feedDotsPosition = block.content.socialFeedDotsPosition ?? 'below';
      const isFeedDotsOverlay = feedDotsPosition === 'overlay';
      const feedSi = resolveSlideIndicator(
        block.content.slideIndicator,
        feedDotsPosition,
        meta.brandColor
      );
      const feedSiAttrs = serializeSlideIndicatorAttrs(
        feedSi,
        'horizontal',
        Boolean(block.content.slideIndicator?.activeColor?.trim())
      );
      const feedContainerCss = buildIndicatorContainerInlineCss(feedSi, 'horizontal');
      const feedDotButtonsHtml = renderExportSlideIndicatorInnerHtml(feedSi, {
        count: posts.length,
        activeIndex: 0,
        orientation: 'horizontal',
        attrName: 'data-car-dot',
        ariaPrefix: 'Lihat postingan',
        extraAttrPerItem: () => (isFeedDotsOverlay ? ' data-dot-overlay="1"' : ''),
      });

      const feedOverlayDotsHtml =
        feedShowDots && isFeedDotsOverlay && posts.length > 1
          ? `\n${indent}      <div style="position: absolute; top: 0; left: 0; right: 0; aspect-ratio: ${ratio}; z-index: 4; pointer-events: none; display: flex; align-items: flex-end; justify-content: center; padding-bottom: 10px;">
${indent}        <div ${feedSiAttrs} style="pointer-events: auto; ${feedContainerCss};">${feedDotButtonsHtml}</div>
${indent}      </div>`
          : '';

      const feedBelowDotsHtml =
        feedShowDots && !isFeedDotsOverlay && posts.length > 1
          ? `\n${indent}  <div style="display: flex; align-items: center; justify-content: center; margin-top: 10px;">
${indent}    <div ${feedSiAttrs} style="${feedContainerCss};">${feedDotButtonsHtml}</div>
${indent}  </div>`
          : '';

      return `${indent}<div style="${css}; text-align: left; display: flex; flex-direction: column; gap: 12px;">
${indent}  <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
${indent}    <div style="display: flex; align-items: center; gap: 10px; min-width: 0;">
${indent}      <div style="position: relative; flex-shrink: 0;">
${indent}        ${avatarHtml}
${indent}        <span style="position: absolute; bottom: -2px; right: -2px; width: 18px; height: 18px; border-radius: 9999px; background: ${meta.brandColor}; color: #FFFFFF; display: flex; align-items: center; justify-content: center; box-shadow: 0 0 0 2px #FFFFFF;"><svg viewBox="${meta.viewBox}" width="10" height="10" aria-hidden="true">${meta.svgInner}</svg></span>
${indent}      </div>
${indent}      <div style="min-width: 0;">
${indent}        <div style="display: flex; align-items: center; gap: 4px; font-size: 13px; font-weight: 700;"><span>${escapeHtml(accountName)}</span>${verifiedHtml}</div>
${indent}        <div style="font-size: 11px; opacity: 0.7;">${escapeHtml(handle)} · ${escapeHtml(meta.label)}</div>
${indent}      </div>
${indent}    </div>
${indent}    <div style="display: flex; align-items: center; gap: 6px; flex-shrink: 0;">
${indent}      ${followerHtml}
${indent}      <a href="${escapeHtml(accountUrl)}" target="_blank" rel="noopener noreferrer" style="padding: 6px 12px; border-radius: 8px; background: ${meta.brandColor}; color: #FFFFFF; font-size: 11px; font-weight: 600; text-decoration: none; flex-shrink: 0;">${escapeHtml(followLabel)}</a>
${indent}    </div>
${indent}  </div>${bioHtml}
${indent}  <div data-carousel data-car-accent="${escapeHtml(meta.brandColor)}">
${indent}    <div style="position: relative;">
${indent}      <div data-car-track style="display: flex; overflow-x: auto; scroll-snap-type: x mandatory; scroll-behavior: smooth; border-radius: ${mediaRadius}px; -webkit-overflow-scrolling: touch; cursor: grab;">
${slidesHtml}
${indent}      </div>${navHtml}${feedOverlayDotsHtml}
${indent}    </div>${feedBelowDotsHtml}
${indent}  </div>
${indent}</div>`;
    }

    case 'maps_place': {
      const photoUrl = block.content.mapsPhotoUrl ?? '';
      const photoBadgeLabel = (block.content.mapsPhotoBadgeLabel ?? 'Lihat foto').trim();
      const photoRatio = block.content.mapsPhotoRatio ?? '16/9';
      const title = block.content.mapsTitle ?? 'Nama Lokasi';
      const rawRating = block.content.mapsRating ?? 4.9;
      const clampedRating = Math.max(0, Math.min(5, Number.isFinite(rawRating) ? rawRating : 4.9));
      const formattedRating = clampedRating.toFixed(1).replace('.', ',');
      const reviewCount = (block.content.mapsReviewCount ?? '1.643').trim();
      const service = (block.content.mapsService ?? 'Layanan Usaha').trim();
      const accessible = block.content.mapsAccessible ?? true;
      const servicesList = (block.content.mapsServicesList ?? '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const address = (block.content.mapsAddress ?? '').trim();
      const mapsUrl = sanitizeExternalUrl(block.content.mapsUrl, '');
      const buttonLabel = (block.content.mapsButtonLabel ?? 'Buka di Google Maps').trim();
      const topRadius = Math.max(0, block.style.borderRadius - 1);
      const align = block.style.align;
      const justify = align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start';
      const safeId = block.id.replace(/[^a-zA-Z0-9_-]/g, '');

      const starsHtml = [0, 1, 2, 3, 4]
        .map((idx) => {
          const fillPercent = Math.max(0, Math.min(1, clampedRating - idx)) * 100;
          const gradId = `mstar_${safeId}_${idx}`;
          return `<svg viewBox="0 0 20 20" width="14" height="14" style="flex-shrink:0;" aria-hidden="true"><defs><linearGradient id="${gradId}" x1="0" y1="0" x2="1" y2="0"><stop offset="${fillPercent}%" stop-color="#FBBF24"/><stop offset="${fillPercent}%" stop-color="#E2E8F0"/></linearGradient></defs><path fill="url(#${gradId})" d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.967a1 1 0 00.95.69h4.17c.969 0 1.371 1.24.588 1.81l-3.374 2.45a1 1 0 00-.364 1.118l1.287 3.966c.3.922-.755 1.688-1.54 1.118l-3.374-2.45a1 1 0 00-1.176 0l-3.374 2.45c-.784.57-1.838-.196-1.539-1.118l1.287-3.966a1 1 0 00-.364-1.118L2.05 9.394c-.783-.57-.38-1.81.588-1.81h4.17a1 1 0 00.95-.69l1.29-3.967z"/></svg>`;
        })
        .join('');

      const photoBadgeHtml =
        photoBadgeLabel && photoUrl
          ? `<button type="button" data-maps-photo-open="${escapeHtml(photoUrl)}" data-maps-photo-title="${escapeHtml(
              title
            )}" style="position: absolute; bottom: 12px; left: 12px; display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 8px; border: 0; background: rgba(15, 23, 42, 0.78); color: #FFFFFF; font-size: 12px; font-weight: 500; cursor: pointer; backdrop-filter: blur(4px); box-shadow: 0 2px 6px rgba(0,0,0,0.2);"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg><span>${escapeHtml(
              photoBadgeLabel
            )}</span></button>`
          : '';

      const reviewHtml = reviewCount
        ? `<span style="opacity: 0.7; font-variant-numeric: tabular-nums;">(${escapeHtml(reviewCount)})</span>`
        : '';

      const accessibleIconSvg = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#2563EB" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" title="Akses ramah kursi roda" aria-hidden="true"><circle cx="16" cy="4" r="1"/><path d="m18 19 1-7-6 1"/><path d="m5 8 3-3 5.5 3-2.36 3.5"/><path d="M4.24 14.5a5 5 0 0 0 6.88 6"/><path d="M13.76 17.5a5 5 0 0 0-6.88-6"/></svg>`;

      const serviceRowHtml =
        service || accessible
          ? `<div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: ${justify}; gap: 6px; font-size: 12px; opacity: 0.85;">${
              service ? `<span>${escapeHtml(service)}</span>` : ''
            }${service && accessible ? '<span>·</span>' : ''}${
              accessible ? `<span style="display:inline-flex;align-items:center;">${accessibleIconSvg}</span>` : ''
            }</div>`
          : '';

      const serviceTagsHtml = servicesList.length
        ? `<div style="display: flex; flex-wrap: wrap; justify-content: ${justify}; gap: 6px; padding-top: 4px;">${servicesList
            .map(
              (tag) =>
                `<span style="padding: 2px 8px; border-radius: 6px; border: 1px solid ${theme.borderColor}; background: rgba(100,116,139,0.06); font-size: 11px; font-weight: 500; opacity: 0.9;">${escapeHtml(
                  tag
                )}</span>`
            )
            .join('')}</div>`
        : '';

      const addressHtml = address
        ? `<div style="display: flex; align-items: flex-start; justify-content: ${justify}; gap: 6px; font-size: 11px; opacity: 0.75; padding-top: 2px;"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;margin-top:1px;" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg><span>${escapeHtml(
            address
          )}</span></div>`
        : '';

      const buttonHtml =
        mapsUrl && buttonLabel
          ? `<div style="width: 100%; padding-top: 8px;"><a href="${escapeHtml(
              mapsUrl
            )}" target="_blank" rel="noopener noreferrer" style="width: 100%; box-sizing: border-box; padding: 8px 12px; border-radius: 8px; background: ${
              theme.accentColor
            }; color: #FFFFFF; font-size: 12px; font-weight: 600; text-decoration: none; display: inline-flex; align-items: center; justify-content: center; gap: 6px;"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg><span>${escapeHtml(
              buttonLabel
            )}</span></a></div>`
          : '';

      const mapsZoom =
        typeof block.content.imageZoom === 'number' && Number.isFinite(block.content.imageZoom)
          ? Math.max(50, Math.min(250, block.content.imageZoom))
          : 100;
      const mapsZoomCss =
        mapsZoom !== 100
          ? ` transform: scale(${(mapsZoom / 100).toFixed(2)}); transform-origin: center center;`
          : '';
      const imgHtml = photoUrl
        ? `<img src="${escapeHtml(photoUrl)}" alt="${escapeHtml(
            title
          )}" referrerpolicy="no-referrer" style="width: 100%; height: 100%; object-fit: cover; display: block;${mapsZoomCss}" />`
        : `<div style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; color: #94A3B8; font-size: 12px;">Foto lokasi belum tersedia</div>`;

      return `${indent}<div${hoverCls} data-jump-title="${escapeHtml(
        title.trim().toLowerCase()
      )}" style="${css}; overflow: hidden;">
${indent}  <div style="position: relative; width: 100%; aspect-ratio: ${photoRatio}; background: #E2E8F0; overflow: hidden; border-top-left-radius: ${topRadius}px; border-top-right-radius: ${topRadius}px;">
${indent}    ${imgHtml}
${indent}    ${photoBadgeHtml}
${indent}  </div>
${indent}  <div style="padding: 14px 16px; display: flex; flex-direction: column; gap: 6px; text-align: ${align};">
${indent}    <div style="font-size: 16px; font-weight: 700; line-height: 1.35; letter-spacing: -0.01em;">${escapeHtml(
        title
      )}</div>
${indent}    <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: ${justify}; gap: 6px; font-size: 12px;">
${indent}      <span style="font-weight: 500; font-variant-numeric: tabular-nums; opacity: 0.85;">${escapeHtml(
        formattedRating
      )}</span>
${indent}      <span style="display: inline-flex; align-items: center; gap: 2px;">${starsHtml}</span>
${indent}      ${reviewHtml}
${indent}    </div>
${indent}    ${serviceRowHtml}
${indent}    ${serviceTagsHtml}
${indent}    ${addressHtml}
${indent}    ${buttonHtml}
${indent}  </div>
${indent}</div>`;
    }

    case 'training_catalog': {
      const heading = (block.content.trainingHeading ?? '').trim();
      const batch = (block.content.trainingBatch ?? '').trim();
      const schedule = (block.content.trainingSchedule ?? '').trim();
      const subheading = (block.content.trainingSubheading ?? '').trim();
      const expandLabel = (block.content.trainingExpandLabel ?? '').trim() || 'Selengkapnya';
      const collapseLabel =
        (block.content.trainingCollapseLabel ?? '').trim() || 'Tutup Detail';
      const defaultExpanded = Boolean(block.content.trainingDefaultExpanded);
      const programs = block.content.trainingPrograms ?? [];
      const customBoxes = block.content.trainingCustomBoxes ?? [];
      const mediaList = block.content.trainingMedia ?? [];
      const mediaRatio = block.content.trainingMediaRatio ?? '16/9';
      const checklistTitle =
        (block.content.trainingChecklistTitle ?? '').trim() || 'Checklist Syarat Berkas';
      const checklistItems = (block.content.trainingChecklistItems ?? [])
        .map((x) => x.trim())
        .filter(Boolean);
      const formTitle =
        (block.content.trainingFormTitle ?? '').trim() || 'Formulir Pendaftaran / Konsultasi';
      const formFields = resolveTrainingFormFields(block.content);
      const waNumber = block.content.trainingWaNumber ?? '6281234567890';
      const waLabel =
        (block.content.trainingWaButtonLabel ?? '').trim() || 'Konsultasi via WhatsApp';
      const waIntro =
        (block.content.trainingWaIntro ?? '').trim() ||
        'Halo, saya ingin konsultasi mengenai program pelatihan berikut:';
      const align = block.style.align;
      const innerRadius = Math.max(10, block.style.borderRadius - 4);
      const activeProg = programs[0] ?? null;
      const activeMedia = mediaList[0] ?? null;
      const initialWaHref = buildTrainingWhatsappUrl({
        phone: waNumber,
        heading,
        batch,
        schedule,
        intro: waIntro,
        program: activeProg,
        checklistStatus: checklistItems.map((it) => ({ label: it, checked: false })),
        formEntries: formFields.map((f) => ({ label: f.label, value: '' })),
      });

      const programsWithHtml = programs.map((p) => ({
        ...p,
        descriptionHtml: p.description ? formatRichHtmlWithSpacing(p.description, 4) : '',
      }));

      const cfgJson = JSON.stringify({
        heading,
        batch,
        schedule,
        expandLabel,
        collapseLabel,
        defaultExpanded,
        waNumber,
        waIntro,
        accentColor: theme.accentColor,
        borderColor: theme.borderColor,
        textColor: resolvedTextColor,
        programs: programsWithHtml,
        mediaList: mediaList.map((m) => ({
          id: m.id,
          imageUrl: m.imageUrl,
          caption: m.caption,
        })),
        checklistItems,
        checklistTitle,
        checklistRequired: Boolean(block.content.trainingChecklistRequired),
        formFields,
      }).replace(/</g, '\\u003c');

      const metaRowsHtml =
        batch || schedule
          ? `<div style="display:flex; flex-wrap:wrap; align-items:center; gap:6px 12px; font-size:11.5px; opacity:0.82;">${
              batch
                ? `<span style="display:inline-flex; align-items:center; gap:4px; font-weight:500;"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="${theme.accentColor}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg><span>${escapeHtml(
                    batch
                  )}</span></span>`
                : ''
            }${
              schedule
                ? `<span style="display:inline-flex; align-items:center; gap:4px;"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="${theme.accentColor}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 7.5V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.5"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h5"/><path d="M17.5 17.5 16 16.3V14"/><circle cx="16" cy="16" r="6"/></svg><span>${escapeHtml(
                    schedule
                  )}</span></span>`
                : ''
            }</div>`
          : '';

      const headerHtml =
        heading || batch || schedule
          ? `<div style="display:flex; flex-direction:column; gap:6px;">${
              heading
                ? `<div style="display:flex; align-items:center; gap:8px;"><span style="width:28px; height:28px; border-radius:8px; background:${theme.accentColor}1A; color:${theme.accentColor}; display:inline-flex; align-items:center; justify-content:center; flex-shrink:0;"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg></span><h3 style="margin:0; font-size:15px; font-weight:700; line-height:1.35;">${escapeHtml(
                    heading
                  )}</h3></div>`
                : ''
            }${metaRowsHtml}</div>`
          : '';

      const mediaNavHtml =
        mediaList.length > 1
          ? `<span data-trn-counter style="position:absolute; top:10px; right:10px; z-index:2; padding:2px 8px; border-radius:9999px; background:rgba(15,23,42,0.68); color:#FFFFFF; font-size:10px; font-weight:600; font-variant-numeric:tabular-nums;">1 / ${mediaList.length}</span>` +
            `<button type="button" data-trn-prev aria-label="Slide sebelumnya" style="position:absolute; left:8px; top:50%; transform:translateY(-50%); z-index:2; width:28px; height:28px; border-radius:9999px; border:1px solid #E2E8F0; background:rgba(255,255,255,0.92); color:#0F172A; font-size:16px; cursor:pointer; display:flex; align-items:center; justify-content:center;">&#8249;</button>` +
            `<button type="button" data-trn-next aria-label="Slide berikutnya" style="position:absolute; right:8px; top:50%; transform:translateY(-50%); z-index:2; width:28px; height:28px; border-radius:9999px; border:1px solid #E2E8F0; background:rgba(255,255,255,0.92); color:#0F172A; font-size:16px; cursor:pointer; display:flex; align-items:center; justify-content:center;">&#8250;</button>`
          : '';

      const trnZoom =
        typeof block.content.imageZoom === 'number' && Number.isFinite(block.content.imageZoom)
          ? Math.max(50, Math.min(250, block.content.imageZoom))
          : 100;
      const trnZoomCss =
        trnZoom !== 100
          ? ` transform: scale(${(trnZoom / 100).toFixed(2)}); transform-origin: center center;`
          : '';
      const mediaHtml = activeMedia
        ? `<div style="border:1px solid ${theme.borderColor}; border-radius:${innerRadius}px; overflow:hidden; background:${theme.cardBg};">
${indent}    <div style="position:relative; aspect-ratio:${mediaRatio}; background:#F1F5F9; overflow:hidden;">
${indent}      ${mediaNavHtml}
${indent}      <img data-trn-img src="${escapeHtml(activeMedia.imageUrl)}" alt="${escapeHtml(
            activeMedia.caption || 'Foto pelatihan'
          )}" referrerpolicy="no-referrer" style="width:100%; height:100%; object-fit:cover; display:block;${trnZoomCss}" />
${indent}    </div>
${indent}    <div data-trn-media-foot style="padding:10px 12px; border-top:1px solid ${
            theme.borderColor
          }; display:${activeMedia.caption?.trim() ? 'block' : 'none'};">
${indent}      <p data-trn-caption style="margin:0; font-size:11.5px; opacity:0.85; line-height:1.4;">${escapeHtml(
            activeMedia.caption || ''
          )}</p>
${indent}    </div>
${indent}  </div>`
        : '';

      const hasSummaryPrice = Boolean(
        activeProg &&
          (activeProg.price?.trim() ||
            activeProg.originalPrice?.trim() ||
            activeProg.discountLabel?.trim() ||
            activeProg.cashbackLabel?.trim())
      );

      const summaryPriceHtml = activeProg
        ? `<div data-trn-sum-price-box style="border:1px solid ${
            theme.borderColor
          }; background:${theme.accentColor}0E; border-radius:${innerRadius}px; padding:10px; display:${
            hasSummaryPrice ? 'flex' : 'none'
          }; flex-direction:column; gap:6px;">
${indent}    <div style="font-size:10.5px; font-weight:600; text-transform:uppercase; letter-spacing:0.04em; opacity:0.7;">Biaya Pelatihan</div>
${indent}    <div style="display:flex; flex-wrap:wrap; align-items:baseline; gap:8px;">
${indent}      <span data-trn-sum-orig style="display:${
            activeProg.originalPrice?.trim() ? 'inline' : 'none'
          }; font-size:12px; text-decoration:line-through; opacity:0.55; font-variant-numeric:tabular-nums;">${escapeHtml(
            activeProg.originalPrice?.trim() || ''
          )}</span>
${indent}      <span data-trn-sum-price style="display:${
            activeProg.price?.trim() ? 'inline' : 'none'
          }; font-size:16px; font-weight:800; color:${
            theme.accentColor
          }; font-variant-numeric:tabular-nums;">${escapeHtml(
            activeProg.price?.trim() || ''
          )}</span>
${indent}    </div>
${indent}    <div style="display:flex; flex-wrap:wrap; gap:6px;">
${indent}      <span data-trn-sum-disc style="display:${
            activeProg.discountLabel?.trim() ? 'inline-flex' : 'none'
          }; align-items:center; padding:2px 8px; border-radius:6px; background:rgba(244,63,94,0.12); color:#BE123C; font-size:11px; font-weight:700;">${escapeHtml(
            activeProg.discountLabel?.trim() || ''
          )}</span>
${indent}      <span data-trn-sum-cb style="display:${
            activeProg.cashbackLabel?.trim() ? 'inline-flex' : 'none'
          }; align-items:center; padding:2px 8px; border-radius:6px; background:rgba(16,185,129,0.14); color:#047857; font-size:11px; font-weight:700;">${escapeHtml(
            activeProg.cashbackLabel?.trim() || ''
          )}</span>
${indent}    </div>
${indent}  </div>`
        : '';

      const shortDescHtml = subheading
        ? `<p style="margin:0; font-size:12px; opacity:0.8; line-height:1.55; white-space:pre-line;">${escapeHtml(
            subheading
          )}</p>`
        : '';

      const toggleBtnHtml = `<button type="button" data-trn-toggle style="width:100%; box-sizing:border-box; padding:9px 14px; border-radius:${innerRadius}px; border:1px solid ${
        theme.accentColor
      }; background:${defaultExpanded ? theme.accentColor : 'transparent'}; color:${
        defaultExpanded ? '#FFFFFF' : theme.accentColor
      }; font-size:12px; font-weight:700; cursor:pointer; font-family:inherit; display:flex; align-items:center; justify-content:center; gap:6px; transition:all 0.18s;"><span data-trn-toggle-label>${escapeHtml(
        defaultExpanded ? collapseLabel : expandLabel
      )}</span><svg data-trn-toggle-icon viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="transition:transform 0.2s; transform:${
        defaultExpanded ? 'rotate(180deg)' : 'rotate(0deg)'
      };" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg></button>`;

      const progTabsHtml =
        programs.length > 1
          ? `<div style="display:flex; flex-wrap:wrap; gap:6px;">${programs
              .map((p, idx) => {
                const on = idx === 0;
                return `<button type="button" data-trn-prog-idx="${idx}" style="padding:6px 10px; border-radius:8px; border:1px solid ${
                  on ? theme.accentColor : theme.borderColor
                }; background:${on ? theme.accentColor : 'transparent'}; color:${
                  on ? '#FFFFFF' : resolvedTextColor
                }; font-size:11px; font-weight:600; cursor:pointer; font-family:inherit;">${escapeHtml(
                  p.title
                )}</button>`;
              })
              .join('')}</div>`
          : '';

      const activeDescFormatted = activeProg?.description
        ? formatRichHtmlWithSpacing(activeProg.description, 4)
        : '';

      const progHtml = activeProg
        ? `<div style="border:1px solid ${theme.borderColor}; border-radius:${innerRadius}px; padding:12px; display:flex; flex-direction:column; gap:10px;">
${indent}    <div style="display:flex; flex-direction:column; gap:4px;">
${indent}      <span data-trn-badge style="display:${
            activeProg.badge?.trim() ? 'inline-block' : 'none'
          }; align-self:flex-start; padding:2px 8px; border-radius:4px; background:${
            theme.accentColor
          }; color:#FFFFFF; font-size:10px; font-weight:700;">${escapeHtml(
            activeProg.badge?.trim() || ''
          )}</span>
${indent}      <div data-trn-title style="font-size:14px; font-weight:700; line-height:1.35;">${escapeHtml(
            activeProg.title
          )}</div>
${indent}      <div data-trn-subtitle style="display:${
            activeProg.subtitle?.trim() ? 'block' : 'none'
          }; font-size:12px; opacity:0.75; line-height:1.35;">${escapeHtml(
            activeProg.subtitle?.trim() || ''
          )}</div>
${indent}    </div>
${indent}    <div data-trn-desc style="display:${
            activeDescFormatted ? 'block' : 'none'
          }; font-size:12px; line-height:1.55; opacity:0.9;">${activeDescFormatted}</div>
${indent}    <div data-trn-price-box style="border:1px solid ${
            theme.borderColor
          }; background:${theme.accentColor}0E; border-radius:12px; padding:10px; display:${
            hasSummaryPrice ? 'flex' : 'none'
          }; flex-direction:column; gap:6px;">
${indent}      <div style="display:flex; flex-wrap:wrap; align-items:baseline; gap:8px;">
${indent}        <span data-trn-orig-price style="display:${
            activeProg.originalPrice?.trim() ? 'inline' : 'none'
          }; font-size:12px; text-decoration:line-through; opacity:0.55; font-variant-numeric:tabular-nums;">${escapeHtml(
            activeProg.originalPrice?.trim() || ''
          )}</span>
${indent}        <span data-trn-price style="display:${
            activeProg.price?.trim() ? 'inline' : 'none'
          }; font-size:16px; font-weight:800; color:${
            theme.accentColor
          }; font-variant-numeric:tabular-nums;">${escapeHtml(
            activeProg.price?.trim() || ''
          )}</span>
${indent}      </div>
${indent}      <div style="display:flex; flex-wrap:wrap; gap:6px;">
${indent}        <span data-trn-discount style="display:${
            activeProg.discountLabel?.trim() ? 'inline-flex' : 'none'
          }; align-items:center; padding:2px 8px; border-radius:6px; background:rgba(244,63,94,0.12); color:#BE123C; font-size:11px; font-weight:700;">${escapeHtml(
            activeProg.discountLabel?.trim() || ''
          )}</span>
${indent}        <span data-trn-cashback style="display:${
            activeProg.cashbackLabel?.trim() ? 'inline-flex' : 'none'
          }; align-items:center; padding:2px 8px; border-radius:6px; background:rgba(16,185,129,0.14); color:#047857; font-size:11px; font-weight:700;">${escapeHtml(
            activeProg.cashbackLabel?.trim() || ''
          )}</span>
${indent}      </div>
${indent}    </div>
${indent}  </div>`
        : '';

      const customBoxesHtml = customBoxes
        .map((cBox) => {
          const bodyHtml = formatRichHtmlWithSpacing(cBox.contentHtml, cBox.paragraphGap ?? 6);
          const boxTitle = (cBox.title ?? '').trim();
          if (!boxTitle && !bodyHtml) return '';
          const bordered = cBox.showBorder !== false;
          const wrapStyle = bordered
            ? `border:1px solid ${theme.borderColor}; border-radius:${innerRadius}px; padding:12px;`
            : `padding:4px 0;`;
          const boxColor = (cBox.textColor ?? '').trim() || resolvedTextColor;
          const boxWeight = cBox.defaultFontWeight === 'bold' ? 700 : 400;
          const boxFontStyle = cBox.defaultFontStyle === 'italic' ? 'italic' : 'normal';
          const boxLineHeight = cBox.lineHeight ?? 1.6;
          return `${indent}    <div style="${wrapStyle} display:flex; flex-direction:column; gap:6px;">${
            boxTitle
              ? `<div style="font-size:12px; font-weight:700; line-height:1.35;">${escapeHtml(
                  boxTitle
                )}</div>`
              : ''
          }${
            bodyHtml
              ? `<div style="font-size:12px; font-weight:${boxWeight}; font-style:${boxFontStyle}; color:${escapeHtml(
                  boxColor
                )}; line-height:${boxLineHeight};">${bodyHtml}</div>`
              : ''
          }</div>`;
        })
        .filter(Boolean)
        .join('\n');

      const chkHtml = checklistItems.length
        ? `<div style="border:1px solid ${theme.borderColor}; border-radius:${innerRadius}px; padding:12px; display:flex; flex-direction:column; gap:8px;">
${indent}    <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
${indent}      <div style="font-size:12px; font-weight:700;">${escapeHtml(
            checklistTitle + (block.content.trainingChecklistRequired ? ' *' : '')
          )}</div>
${indent}      <span data-trn-chk-count style="font-size:10.5px; font-weight:600; opacity:0.7; font-variant-numeric:tabular-nums;">0/${checklistItems.length} siap</span>
${indent}    </div>
${indent}    <div style="display:flex; flex-direction:column; gap:6px;">
${checklistItems
  .map(
    (itemText, idx) =>
      `${indent}      <label style="display:flex; align-items:flex-start; gap:8px; padding:8px; border-radius:8px; border:1px solid ${theme.borderColor}; cursor:pointer;"><input type="checkbox" data-trn-chk="${idx}" style="margin-top:2px; accent-color:#059669; cursor:pointer;" /><span style="font-size:12px; line-height:1.4;">${escapeHtml(
        itemText
      )}</span></label>`
  )
  .join('\n')}
${indent}    </div>
${indent}  </div>`
        : '';

      const inputStyle = `width:100%; box-sizing:border-box; padding:7px 10px; border-radius:8px; border:1px solid ${theme.borderColor}; background:transparent; color:${resolvedTextColor}; font-size:12px; font-family:inherit; outline:none;`;
      const fieldsHtml = formFields
        .map((f) => {
          const reqMark = f.required ? ' *' : '';
          const ctrl =
            f.type === 'textarea'
              ? `<textarea rows="2" data-trn-field="${escapeHtml(
                  f.id
                )}" placeholder="${escapeHtml(
                  f.placeholder || f.label
                )}" style="${inputStyle} resize:vertical;"></textarea>`
              : `<input type="${escapeHtml(f.type)}" data-trn-field="${escapeHtml(
                  f.id
                )}" placeholder="${escapeHtml(
                  f.placeholder || f.label
                )}" style="${inputStyle}" />`;
          return `${indent}      <div style="display:flex; flex-direction:column; gap:4px;"><label style="font-size:11px; font-weight:600; opacity:0.8;">${escapeHtml(
            f.label + reqMark
          )}</label>${ctrl}</div>`;
        })
        .join('\n');

      const trnBtn = resolveStandaloneToolButtonStyle({
        blockId: block.id,
        itemId: activeProg?.id,
        blockOrderButtonId: block.content.actionOrderButtonId,
        cartCheckout,
        theme,
        fallbackLabel: waLabel,
        fallbackBg: '#059669',
        fallbackIcon: 'message-circle',
      });
      const trnBg = sanitizeCssColor(trnBtn.bgColor, '#059669');
      const trnFg = sanitizeCssColor(trnBtn.textColor, '#FFFFFF');
      const trnIconCol = sanitizeCssColor(trnBtn.iconColor, trnFg);
      const trnIconOnly = trnBtn.iconOnly;
      const trnIconHtml =
        trnBtn.icon !== 'none' || trnIconOnly
          ? renderOrderIconSvgHtml(
              trnBtn.icon === 'none' ? 'message-circle' : trnBtn.icon,
              trnIconCol,
              16
            )
          : '';
      const trnPadY = trnBtn.paddingY ?? (trnIconOnly ? 10 : 10);
      const trnPadX = trnBtn.paddingX ?? (trnIconOnly ? 10 : 16);
      const trnJustify = resolveToolButtonAlignCss(trnBtn.buttonPosition);
      const trnCtaHtml = trnBtn.enabled
        ? `<div style="display:flex; width:100%; justify-content:${trnJustify};"><a data-trn-wa href="${escapeHtml(
            initialWaHref
          )}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(
            trnBtn.label
          )}" style="${
            trnIconOnly || trnBtn.paddingX !== undefined ? 'width:auto;' : 'width:100%;'
          } box-sizing:border-box; padding:${trnPadY}px ${trnPadX}px; border-radius:12px; background:${trnBg}; color:${trnFg}; font-size:12px; font-weight:700; text-decoration:none; display:inline-flex; align-items:center; justify-content:center; gap:8px;">${trnIconHtml}${
            trnIconOnly ? '' : `<span>${escapeHtml(trnBtn.label)}</span>`
          }</a></div>`
        : '';

      const formHtml = `<div style="border:1px solid ${theme.borderColor}; border-radius:${innerRadius}px; padding:12px; display:flex; flex-direction:column; gap:10px;">
${indent}    <div style="font-size:12px; font-weight:700;">${escapeHtml(formTitle)}</div>
${indent}    <div style="display:flex; flex-direction:column; gap:8px;">
${fieldsHtml}
${indent}    </div>
${indent}    <div data-trn-error style="display:none; padding:8px 10px; border-radius:8px; background:#FFF1F2; border:1px solid #FECDD3; color:#BE123C; font-size:11px; font-weight:600; line-height:1.4;"></div>
${trnCtaHtml ? `${indent}    ${trnCtaHtml}\n` : ''}${indent}  </div>`;

      const drawerHtml = `<div data-trn-drawer style="display:${
        defaultExpanded ? 'flex' : 'none'
      }; flex-direction:column; gap:12px; padding-top:12px; border-top:1px solid ${
        theme.borderColor
      };">
${progTabsHtml ? `${indent}    ${progTabsHtml}\n` : ''}${
        progHtml ? `${indent}    ${progHtml}\n` : ''
      }${customBoxesHtml ? `${customBoxesHtml}\n` : ''}${
        chkHtml ? `${indent}    ${chkHtml}\n` : ''
      }${indent}    ${formHtml}
${indent}  </div>`;

      return `${indent}<div data-training-catalog style="${css}; text-align:${align}; display:flex; flex-direction:column; gap:12px;">
${indent}  <script type="application/json" data-trn-config>${cfgJson}</script>
${headerHtml ? `${indent}  ${headerHtml}\n` : ''}${
        mediaHtml ? `${indent}  ${mediaHtml}\n` : ''
      }${summaryPriceHtml ? `${indent}  ${summaryPriceHtml}\n` : ''}${
        shortDescHtml ? `${indent}  ${shortDescHtml}\n` : ''
      }${indent}  ${toggleBtnHtml}
${indent}  ${drawerHtml}
${indent}</div>`;
    }

    case 'hero_profile': {
      const c = block.content;
      const s = block.style;
      const variant = c.heroVariant ?? 'compact';
      const logoSize = Math.max(
        40,
        Math.min(140, c.heroLogoSize ?? (variant === 'banner' ? 78 : 72))
      );
      const titleSize = Math.max(
        14,
        Math.min(38, c.heroTitleSize ?? (variant === 'banner' ? 22 : 20))
      );
      const subtitleSize = Math.max(11, Math.min(22, c.heroSubtitleSize ?? 13));
      const infoSize = Math.max(10, Math.min(18, c.heroInfoSize ?? 12));
      const cardRadius = Math.max(
        0,
        Math.min(36, c.heroCardRadius ?? (variant === 'banner' ? 24 : s.borderRadius))
      );
      const heroAlign: 'left' | 'center' | 'right' =
        c.heroTextAlign === 'center' || c.heroTextAlign === 'right' ? c.heroTextAlign : 'left';
      const coverTitleAlign: 'left' | 'center' | 'right' =
        c.heroTextAlign === 'left' || c.heroTextAlign === 'center' || c.heroTextAlign === 'right'
          ? c.heroTextAlign
          : 'center';
      const heroJustify =
        heroAlign === 'center' ? 'center' : heroAlign === 'right' ? 'flex-end' : 'flex-start';
      const heroAlignItems =
        heroAlign === 'center' ? 'center' : heroAlign === 'right' ? 'flex-end' : 'flex-start';
      const coverTitleJustify =
        coverTitleAlign === 'left'
          ? 'flex-start'
          : coverTitleAlign === 'right'
          ? 'flex-end'
          : 'center';

      const statusColor = sanitizeCssColor(c.heroStatusColor, '#16A34A');
      const statusTextColor = c.heroStatusTextColor
        ? sanitizeCssColor(c.heroStatusTextColor, statusColor)
        : statusColor;
      const statusBgColor =
        c.heroStatusBgColor === 'transparent'
          ? 'transparent'
          : c.heroStatusBgColor
          ? sanitizeCssColor(c.heroStatusBgColor, `${statusColor}16`)
          : `${statusColor}16`;
      const statusFontSize = Math.max(9, Math.min(22, c.heroStatusFontSize ?? 11));
      const statusShowDot = c.heroStatusShowDot !== false;
      const statusDotSize = Math.max(6, Math.min(12, Math.round(statusFontSize * 0.65)));
      const statusFontWeight = c.heroStatusFontStyle === 'normal' ? '400' : '700';
      const statusFontStyleCss = c.heroStatusFontStyle === 'italic-bold' ? 'italic' : 'normal';
      const statusRadius = typeof c.heroStatusRadius === 'number' ? c.heroStatusRadius : 9999;
      const statusPadding = statusBgColor === 'transparent' ? '0' : '2px 10px';
      const logoBg = c.heroLogoBg || '#FFEDD5';
      const logoColor = c.heroLogoColor || '#C2410C';
      const monogram =
        (c.heroLogoMonogram || c.heroTitle || 'WB').trim().slice(0, 2).toUpperCase() || 'WB';
      const fontStack =
        resolveCssFontFamily(s.fontFamily) || resolveCssFontFamily(theme.fontFamily);
      const coverFontStack = resolveCssFontFamily(c.heroCoverFontFamily) || fontStack;
      const titleWeight = s.fontWeightCss || '800';
      const heroTitle = c.heroTitle || 'Nama Usaha Anda';
      const pinSvg = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`;
      const clockSvg = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`;
      const starSvg = `<svg viewBox="0 0 24 24" width="14" height="14" fill="#FBBF24" stroke="#FBBF24" stroke-width="1.5" style="flex-shrink:0;" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`;

      const heroLogoZoom =
        typeof c.heroLogoZoom === 'number' && Number.isFinite(c.heroLogoZoom)
          ? Math.max(50, Math.min(250, c.heroLogoZoom))
          : 100;
      const heroLogoZoomCss =
        heroLogoZoom !== 100
          ? ` transform: scale(${(heroLogoZoom / 100).toFixed(2)}); transform-origin: center center;`
          : '';

      if (variant === 'brand_bar') {
        const barBg = sanitizeCssColor(
          c.heroBarBg || (s.backgroundColor && s.backgroundColor !== 'transparent' ? s.backgroundColor : '#000000'),
          '#000000'
        );
        const barTextColor = sanitizeCssColor(c.heroBarTextColor, '#FFFFFF');
        const barIconColor = sanitizeCssColor(c.heroBarIconColor, barTextColor);
        const barBadgeBg = sanitizeCssColor(c.heroBarBadgeBg, theme.accentColor || '#00C98A');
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
        const isSticky = !isSecondary && Boolean(c.heroBarSticky);
        const topOff = Math.max(0, c.heroBarTopOffset ?? 0);
        const threshold = Math.max(40, c.heroBarScrollThreshold ?? 120);
        const bgCss =
          s.backgroundMode === 'gradient'
            ? `background-image: ${buildLinearGradientCss(s)};`
            : `background-color: ${barBg};`;
        const shadowVal = shadowToCss(s.shadow, s.shadowColor, s.shadowSize);
        const boxShadowCss =
          shadowVal !== 'none'
            ? ` box-shadow: ${shadowVal};`
            : isSecondary
            ? ' box-shadow: 0 8px 24px rgba(0, 0, 0, 0.28);'
            : '';
        const borderCss =
          s.borderWidth > 0
            ? ` border: ${s.borderWidth}px solid ${sanitizeCssColor(s.borderColor, theme.borderColor)};`
            : '';
        const posCss = isSecondary
          ? `position: fixed; top: ${topOff}px; left: 50%; transform: translate(-50%, -120%); width: 100%; max-width: 576px; z-index: 9640; opacity: 0; pointer-events: none; transition: opacity 220ms ease, transform 220ms ease;`
          : isSticky
          ? `position: sticky; top: ${topOff}px; z-index: 9620; width: ${s.widthPercent}%; margin: ${s.marginTop}px auto ${s.marginBottom}px auto;`
          : `width: ${s.widthPercent}%; margin: ${s.marginTop}px auto ${s.marginBottom}px auto;`;

        const logoUrl = sanitizeExternalUrl(c.heroLogoImage, '');
        const brandHtml =
          displayMode === 'image_only' && logoUrl
            ? `<img src="${escapeHtml(logoUrl)}" alt="${escapeHtml(heroTitle)}" style="height: ${brandLogoSize}px; max-width: 220px; object-fit: contain; display: block; flex-shrink: 0;${heroLogoZoomCss}" />`
            : `${
                displayMode !== 'text_only'
                  ? `<div style="width: ${brandLogoSize}px; height: ${brandLogoSize}px; border-radius: 9999px; overflow: hidden; flex-shrink: 0; display: flex; align-items: center; justify-content: center; background: ${
                      logoUrl ? 'transparent' : sanitizeCssColor(c.heroLogoBg, '#FFFFFF')
                    }; color: ${sanitizeCssColor(c.heroLogoColor, '#000000')}; font-weight: 900; font-size: ${Math.max(
                      10,
                      Math.round(brandLogoSize * 0.44)
                    )}px;">${
                      logoUrl
                        ? `<img src="${escapeHtml(logoUrl)}" alt="${escapeHtml(heroTitle)}" style="width: 100%; height: 100%; object-fit: cover; display: block;${heroLogoZoomCss}" />`
                        : escapeHtml(monogram)
                    }</div>`
                  : ''
              }<span style="font-size: ${brandTitleSize}px; font-weight: 800; color: ${barTextColor}; letter-spacing: -0.02em; line-height: 1.2; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${escapeHtml(
                heroTitle
              )}</span>`;

        const hasExplicitWa = Boolean(c.heroBarWaNumber?.trim());
        const waNum = normalizeWhatsappNumber(
          c.heroBarWaNumber?.trim() || whatsappCenter?.mainPhone || '6281234567890'
        );
        const waMsg =
          c.heroBarWaMessage?.trim() || `Halo ${heroTitle}, saya ingin bertanya.`;
        const waHref = `https://wa.me/${waNum}?text=${encodeURIComponent(waMsg)}`;
        const isProfilePrimary =
          rightAction === 'profile' || (rightAction === 'auto' && !hasExplicitWa);
        const primaryIconId =
          c.heroBarRightIcon && c.heroBarRightIcon !== 'none'
            ? c.heroBarRightIcon
            : isProfilePrimary
            ? 'store'
            : 'message-circle';
        const cartIconId =
          c.heroBarCartIcon && c.heroBarCartIcon !== 'none'
            ? c.heroBarCartIcon
            : 'shopping-bag';
        const primarySvg =
          renderButtonIconSvgString(primaryIconId, 18) ||
          `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>`;
        const cartSvg =
          renderButtonIconSvgString(cartIconId, 18) ||
          `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>`;
        const btnCss = `width: 36px; height: 36px; border-radius: 9999px; border: 0; background: rgba(255,255,255,0.12); color: ${barIconColor}; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; text-decoration: none; position: relative; flex-shrink: 0;`;

        const showProfile =
          rightAction === 'profile' || (rightAction === 'auto' && !hasExplicitWa);
        const showWa =
          rightAction === 'wa' ||
          rightAction === 'both' ||
          rightAction === 'consult' ||
          (rightAction === 'auto' && hasExplicitWa);
        const showCart = rightAction === 'cart' || rightAction === 'both' || rightAction === 'auto';
        const profilePageId = (c.heroBarProfilePageId || '').trim();
        const profileDataAttrs = profilePageId
          ? `data-open-page="${escapeHtml(profilePageId)}"`
          : `data-open-business-profile="1" data-profile-title="${escapeHtml(
              heroTitle
            )}" data-profile-bio="${escapeHtml(
              (c.heroSubtitle || '').trim()
            )}" data-profile-logo="${escapeHtml(logoUrl)}" data-profile-monogram="${escapeHtml(
              monogram
            )}" data-profile-hours="${escapeHtml(
              (c.heroHours || '').trim()
            )}" data-profile-rating="${escapeHtml(
              (c.heroRating || '').trim()
            )}" data-profile-address="${escapeHtml(
              (c.heroLocation || '').trim()
            )}" data-profile-maps="${escapeHtml(
              c.heroLocation?.trim()
                ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    c.heroLocation.trim()
                  )}`
                : ''
            )}" data-profile-wa="${escapeHtml(waHref)}"`;
        const rightHtml =
          rightAction === 'none'
            ? ''
            : `<div data-hero-bar-right-wrap="1" data-hero-bar-right-mode="${escapeHtml(
                rightAction
              )}" data-hero-bar-only-active="${
                onlyWhenActive ? '1' : '0'
              }" style="display: ${onlyWhenActive ? 'none' : 'flex'}; align-items: center; gap: 8px; flex-shrink: 0;">${
                showProfile
                  ? `<button type="button" data-hero-bar-profile-btn="1" ${profileDataAttrs} aria-label="Profil Usaha" style="${btnCss}">${primarySvg}</button>`
                  : ''
              }${
                showWa
                  ? `<a data-hero-bar-wa-btn="1" href="${escapeHtml(
                      waHref
                    )}" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp Admin" style="${btnCss}">${primarySvg}</a>`
                  : ''
              }${
                showCart
                  ? `<button type="button" data-hero-bar-cart-btn="1" aria-label="Keranjang Belanja" style="${btnCss}${
                      rightAction === 'auto' ? ' display: none;' : ''
                    }">${cartSvg}<span data-hero-bar-cart-count="1" style="display: none; position: absolute; top: -2px; right: -2px; min-width: 17px; height: 17px; padding: 0 4px; border-radius: 9999px; background: ${barBadgeBg}; color: #FFFFFF; font-size: 10px; font-weight: 800; align-items: center; justify-content: center; line-height: 1; box-shadow: 0 1px 4px rgba(0,0,0,0.28);">0</span></button>`
                  : ''
              }</div>`;

        return `${indent}<div data-hero-brand-bar="1"${
          isSecondary
            ? ` data-secondary-hero-bar="1" data-scroll-threshold="${threshold}"`
            : ''
        } style="${posCss} ${bgCss} color: ${barTextColor}; font-family: ${fontStack}; padding: ${padY}px ${padX}px; border-radius: ${barRadius}px;${borderCss}${boxShadowCss} box-sizing: border-box;">
${indent}  <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px;">
${indent}    <div style="display: flex; align-items: center; justify-content: ${heroJustify}; gap: ${itemGap}px; min-width: 0; flex: 1;">${brandHtml}</div>
${rightHtml ? `${indent}    ${rightHtml}\n` : ''}${indent}  </div>
${indent}</div>`;
      }

      const heroCoverZoom =
        typeof c.heroCoverZoom === 'number' && Number.isFinite(c.heroCoverZoom)
          ? Math.max(50, Math.min(250, c.heroCoverZoom))
          : 100;
      const heroCoverZoomCss =
        heroCoverZoom !== 100
          ? ` transform: scale(${(heroCoverZoom / 100).toFixed(2)}); transform-origin: center center;`
          : '';

      const renderAvatar = (withShadow: boolean) => {
        const avatarBg = c.heroLogoImage ? '#FFFFFF' : logoBg;
        const avatarShadow = withShadow ? 'box-shadow: 0 8px 20px rgba(15, 23, 42, 0.14);' : '';
        const inner = c.heroLogoImage
          ? `<img src="${escapeHtml(c.heroLogoImage)}" alt="${escapeHtml(
              heroTitle
            )}" referrerpolicy="no-referrer" style="width:100%; height:100%; object-fit:cover; display:block;${heroLogoZoomCss}" />`
          : `<span style="font-size:${Math.round(logoSize * 0.34)}px; font-weight:800;">${escapeHtml(
              monogram
            )}</span>`;
        return `<div style="width:${logoSize}px; height:${logoSize}px; border-radius:9999px; flex-shrink:0; overflow:hidden; display:flex; align-items:center; justify-content:center; background-color:${avatarBg}; color:${logoColor}; border:2px solid #FFFFFF; ${avatarShadow}">${inner}</div>`;
      };

      const statusHtml =
        (variant === 'compact' ? c.heroStatusEnabled !== false : Boolean(c.heroStatusEnabled)) &&
        (c.heroStatusText || (variant === 'compact' ? 'Buka sekarang' : '')).trim()
          ? `<div style="display:inline-flex; align-items:center; gap:6px; padding:${statusPadding}; border-radius:${statusRadius}px; background:${statusBgColor}; color:${statusTextColor}; font-size:${statusFontSize}px; font-weight:${statusFontWeight}; font-style:${statusFontStyleCss}; line-height:1.3; width:fit-content;">${
              statusShowDot
                ? `<span style="width:${statusDotSize}px; height:${statusDotSize}px; border-radius:9999px; background:${statusColor}; flex-shrink:0;"></span>`
                : ''
            }<span>${escapeHtml(c.heroStatusText || 'Buka sekarang')}</span></div>`
          : '';

      const hideDefault = Boolean(c.heroHideDefaultContent);
      const rawChildrenPos = c.heroChildrenPosition ?? 'on_cover';
      const childrenPosition: 'on_cover' | 'inside_card' | 'below_card' =
        rawChildrenPos === 'overlap_cover' ? 'on_cover' : rawChildrenPos;
      const heroChildren = block.children ?? [];
      const childTextColor =
        variant === 'banner' && childrenPosition === 'on_cover' ? '#FFFFFF' : resolvedTextColor;
      const renderedHeroChildren = heroChildren
        .map((ch) =>
          renderBlockHtml(ch, theme, advance, indent + '      ', childTextColor, whatsappCenter)
        )
        .filter(Boolean)
        .join('\n');
      const hasHeroChildren = Boolean(renderedHeroChildren.trim());

      if (variant === 'banner') {
        const coverHeight = Math.max(100, Math.min(340, c.heroCoverHeight ?? 170));
        const overlapPx = Math.max(0, Math.min(80, c.heroOverlapPx ?? 34));
        const hMargin = s.fullBleed ? '14px' : '8px';
        const cardGrad = buildLinearGradientCss(s);
        const cardBgColor =
          cardGrad
            ? s.gradientColor1 || '#EFF6FF'
            : s.backgroundColor && s.backgroundColor !== 'transparent'
            ? s.backgroundColor
            : theme.cardBg;
        const cardShadow =
          s.shadow !== 'none'
            ? shadowToCss(s.shadow, s.shadowColor)
            : '0 10px 26px rgba(15, 23, 42, 0.12)';
        const cardBorderWidth = s.borderWidth > 0 ? s.borderWidth : 1;
        const cardBorderColor = s.borderColor || theme.borderColor;
        const coverImgHtml = c.heroCoverImage
          ? `<img src="${escapeHtml(c.heroCoverImage)}" alt="${escapeHtml(
              heroTitle
            )}" referrerpolicy="no-referrer" style="width:100%; height:100%; object-fit:cover; display:block;${heroCoverZoomCss}" />`
          : `<div style="width:100%; height:100%; background:linear-gradient(135deg, #78350F 0%, #431407 50%, #0F172A 100%);"></div>`;
        const showCoverTitle =
          c.heroCoverTitleEnabled !== false &&
          c.heroCoverFontFamily !== '__none__' &&
          Boolean((c.heroCoverTitle ?? '').trim());
        const coverTitleSize = Math.max(12, Math.min(48, c.heroCoverTitleSize ?? 26));
        const coverTitleColor = sanitizeCssColor(c.heroCoverTitleColor, '#FFFFFF');
        const hasOnCoverChildren = childrenPosition === 'on_cover' && hasHeroChildren;
        const showMainCard = !hideDefault || (childrenPosition === 'inside_card' && hasHeroChildren);

        const coverTitleHtml = showCoverTitle
          ? hasOnCoverChildren
            ? `<div style="position:relative; z-index:2; padding:0 16px 8px 16px; text-align:${coverTitleAlign}; pointer-events:none; ${
                coverFontStack ? `font-family:${coverFontStack};` : ''
              }"><span style="color:${coverTitleColor}; font-size:${coverTitleSize}px; font-weight:700; line-height:1.18; text-shadow:0 2px 10px rgba(0,0,0,0.65);">${escapeHtml(
                c.heroCoverTitle || ''
              )}</span></div>`
            : `<div style="position:absolute; inset:0 16px; z-index:2; display:flex; align-items:center; justify-content:${coverTitleJustify}; text-align:${coverTitleAlign}; padding-bottom:${Math.max(
                14,
                Math.round(overlapPx * 0.65)
              )}px; pointer-events:none; ${
                coverFontStack ? `font-family:${coverFontStack};` : ''
              }"><span style="color:${coverTitleColor}; font-size:${coverTitleSize}px; font-weight:700; line-height:1.18; text-shadow:0 2px 10px rgba(0,0,0,0.65);">${escapeHtml(
                c.heroCoverTitle || ''
              )}</span></div>`
          : '';
        const metaRow =
          (c.heroRating || '').trim() || (c.heroHours || '').trim()
            ? `<div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:${heroJustify}; gap:4px 12px; padding-top:2px; font-size:${infoSize}px; font-weight:500; opacity:0.85; font-variant-numeric:tabular-nums;">${
                (c.heroRating || '').trim()
                  ? `<span style="display:inline-flex; align-items:center; gap:4px;">${starSvg}<span>${escapeHtml(
                      c.heroRating || ''
                    )}</span></span>`
                  : ''
              }${
                (c.heroHours || '').trim()
                  ? `<span style="display:inline-flex; align-items:center; gap:4px;">${clockSvg}<span>${escapeHtml(
                      c.heroHours || ''
                    )}</span></span>`
                  : ''
              }</div>`
            : '';
        const locRow = (c.heroLocation || '').trim()
          ? `<div style="display:flex; align-items:flex-start; justify-content:${heroJustify}; gap:6px; font-size:${infoSize}px; line-height:1.4; opacity:0.8;">${pinSvg.replace(
              'style="flex-shrink:0;"',
              'style="flex-shrink:0; margin-top:2px;"'
            )}<span>${escapeHtml(c.heroLocation || '')}</span></div>`
          : '';

        const onCoverChildrenHtml = hasOnCoverChildren
          ? `\n${indent}    <div data-hero-layer="overlay-items" style="position:relative; z-index:2; width:100%; min-width:0; display:flex; flex-direction:column; gap:8px;">\n${renderedHeroChildren}\n${indent}    </div>`
          : '';

        const coverContainerStyle = hasOnCoverChildren
          ? `position:relative; width:100%; min-height:${coverHeight}px; padding-top:${
              showCoverTitle ? 12 : 16
            }px; padding-bottom:${
              showMainCard ? overlapPx + 18 : 16
            }px; overflow:hidden; background:#0F172A; display:flex; flex-direction:column; justify-content:center; box-sizing:border-box;`
          : `position:relative; width:100%; height:${coverHeight}px; overflow:hidden; background:#0F172A;`;

        const bannerRowStyle =
          heroAlign === 'center'
            ? 'display:flex; flex-direction:column; align-items:center; gap:10px; text-align:center;'
            : heroAlign === 'right'
            ? 'display:flex; flex-direction:row-reverse; align-items:flex-start; gap:14px; text-align:right;'
            : 'display:flex; align-items:flex-start; gap:14px; text-align:left;';

        const defaultProfileRowHtml = !hideDefault
          ? `${indent}    <div style="${bannerRowStyle}">
${indent}      ${renderAvatar(true)}
${indent}      <div style="min-width:0; flex:1; width:100%; display:flex; flex-direction:column; align-items:${heroAlignItems}; gap:6px; text-align:${heroAlign};">
${indent}        ${statusHtml}
${indent}        <h1 style="margin:0; width:100%; font-size:${titleSize}px; line-height:1.2; font-weight:${titleWeight}; letter-spacing:-0.02em;">${escapeHtml(
              heroTitle
            )}</h1>
${indent}        ${
              (c.heroSubtitle || '').trim()
                ? `<p style="margin:0; width:100%; font-size:${subtitleSize}px; line-height:1.4; opacity:0.8;">${escapeHtml(
                    c.heroSubtitle || ''
                  )}</p>`
                : ''
            }
${indent}        ${metaRow}
${indent}        ${locRow}
${indent}      </div>
${indent}    </div>`
          : '';

        const insideCardChildrenHtml =
          childrenPosition === 'inside_card' && hasHeroChildren
            ? `\n${indent}    <div style="${
                hideDefault
                  ? ''
                  : 'margin-top:14px; padding-top:12px; border-top:1px solid rgba(255,255,255,0.16); '
              }display:flex; flex-direction:column; gap:8px;">\n${renderedHeroChildren}\n${indent}    </div>`
            : '';

        const mainCardHtml = showMainCard
          ? `\n${indent}  <div style="position:relative; z-index:3; margin:-${overlapPx}px ${hMargin} 0 ${hMargin}; padding:18px; border-radius:${cardRadius}px; border:${cardBorderWidth}px solid ${cardBorderColor}; box-shadow:${cardShadow}; background-color:${cardBgColor};${
              cardGrad ? ` background-image:${cardGrad};` : ''
            } color:${resolvedTextColor}; text-align:${heroAlign};">\n${defaultProfileRowHtml}${insideCardChildrenHtml}\n${indent}  </div>`
          : '';

        const belowCardChildrenHtml =
          childrenPosition === 'below_card' && hasHeroChildren
            ? `\n${indent}  <div style="position:relative; z-index:2; margin:${
                showMainCard ? '10px' : `-${overlapPx}px`
              } ${hMargin} 0 ${hMargin}; display:flex; flex-direction:column; gap:8px;">\n${renderedHeroChildren}\n${indent}  </div>`
            : '';

        return `${indent}<div${hoverCls} data-jump-title="${escapeHtml(
          heroTitle.trim().toLowerCase()
        )}" style="${css}; padding: 0;">
${indent}  <div data-hero-layer="background-cover" style="${coverContainerStyle}">
${indent}    <div style="position:absolute; inset:0; z-index:0; pointer-events:none;">
${indent}      ${coverImgHtml}
${indent}      <div style="position:absolute; inset:0; background:linear-gradient(to top, rgba(0,0,0,0.55), rgba(0,0,0,0.20), rgba(0,0,0,0.15));"></div>
${indent}    </div>
${indent}    ${coverTitleHtml}${onCoverChildrenHtml}
${indent}  </div>${mainCardHtml}${belowCardChildrenHtml}
${indent}</div>`;
      }

      const compactLocRow =
        (c.heroLocation || '').trim() || (c.heroHours || '').trim()
          ? `<div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:${heroJustify}; gap:4px 12px; padding-top:2px; font-size:${infoSize}px; opacity:0.75; font-variant-numeric:tabular-nums;">${
              (c.heroLocation || '').trim()
                ? `<span style="display:inline-flex; align-items:center; gap:4px;">${pinSvg}<span>${escapeHtml(
                    c.heroLocation || ''
                  )}</span></span>`
                : ''
            }${
              (c.heroHours || '').trim()
                ? `<span style="display:inline-flex; align-items:center; gap:4px;">${clockSvg}<span>${escapeHtml(
                    c.heroHours || ''
                  )}</span></span>`
                : ''
            }</div>`
          : '';

      const compactRowStyle =
        heroAlign === 'center'
          ? 'display:flex; flex-direction:column; align-items:center; gap:10px; text-align:center;'
          : heroAlign === 'right'
          ? 'display:flex; flex-direction:row-reverse; align-items:center; gap:14px; text-align:right;'
          : 'display:flex; align-items:center; gap:14px; text-align:left;';

      const compactDefaultHtml = !hideDefault
        ? `${indent}  <div style="${compactRowStyle}">
${indent}    ${renderAvatar(false)}
${indent}    <div style="min-width:0; flex:1; width:100%; display:flex; flex-direction:column; align-items:${heroAlignItems}; gap:4px; text-align:${heroAlign};">
${indent}      ${statusHtml}
${indent}      <h1 style="margin:0; width:100%; font-size:${titleSize}px; line-height:1.2; font-weight:${titleWeight}; letter-spacing:-0.02em;">${escapeHtml(
            heroTitle
          )}</h1>
${indent}      ${
            (c.heroSubtitle || '').trim()
              ? `<p style="margin:0; width:100%; font-size:${subtitleSize}px; line-height:1.4; opacity:0.8;">${escapeHtml(
                  c.heroSubtitle || ''
                )}</p>`
              : ''
          }
${indent}      ${compactLocRow}
${indent}    </div>
${indent}  </div>`
        : '';

      const compactChildrenHtml = hasHeroChildren
        ? `\n${indent}  <div style="${
            hideDefault
              ? ''
              : 'margin-top:14px; padding-top:12px; border-top:1px solid rgba(15,23,42,0.12); '
          }display:flex; flex-direction:column; gap:8px;">\n${renderedHeroChildren}\n${indent}  </div>`
        : '';

      return `${indent}<div${hoverCls} data-jump-title="${escapeHtml(
        heroTitle.trim().toLowerCase()
      )}" style="${css}; border-radius:${cardRadius}px; padding:16px; text-align:${heroAlign};">
${compactDefaultHtml}${compactChildrenHtml}
${indent}</div>`;
    }

    case 'category_tabs': {
      const c = block.content;
      const items = c.categoryButtons ?? [];
      if (items.length === 0) return '';
      const variant = c.categoryVisualVariant ?? 'pill';
      const actionMode = c.categoryActionMode === 'jump' ? 'jump' : 'filter';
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
      const inactiveBg = c.categoryInactiveBg || (variant === 'pill' ? '#F1F5F9' : '#FFFFFF');
      const inactiveText =
        c.categoryInactiveText ||
        (variant === 'horizontal_icon_chip'
          ? '#4B5563'
          : variant === 'vertical_icon_card'
          ? '#374151'
          : '#334155');
      const iconBoxBg =
        c.categoryIconBoxBg || (variant === 'horizontal_icon_chip' ? '#F3F5F9' : '#FAFAFA');
      const activeIconBoxBg =
        c.categoryActiveIconBoxBg || (variant === 'horizontal_icon_chip' ? 'transparent' : '#FFFFFF');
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
      const weight = block.style.fontWeightCss || '700';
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
      const alignItemsCss =
        variant !== 'pill' && (labelLines === 2 || equalCardWidth) ? 'stretch' : 'center';
      const justify =
        mode === 'horizontal'
          ? 'flex-start'
          : block.style.align === 'center'
          ? 'center'
          : block.style.align === 'right'
          ? 'flex-end'
          : 'flex-start';
      const activeId = c.categoryActiveId ?? items[0]?.id ?? '';
      const shadowPadCss =
        variant === 'pill' ? '' : 'padding-top:3px; padding-bottom:6px; padding-left:2px; padding-right:2px;';
      const modeCss =
        mode === 'vertical'
          ? `flex-wrap:wrap; max-height:${maxHeight}px; overflow-y:auto; padding-right:2px; -webkit-overflow-scrolling:touch;`
          : mode === 'horizontal'
          ? `flex-wrap:nowrap; overflow-x:auto; padding-bottom:${variant === 'pill' ? 4 : 8}px; scroll-snap-type:x proximity; -webkit-overflow-scrolling:touch;`
          : 'flex-wrap:wrap;';

      const btnsHtml = items
        .map((btn) => {
          const isOn = btn.id === activeId;
          const targetHeading = (btn.targetTitle || btn.label || '').trim().toLowerCase();
          const showAllFlag = isShowAllCategoryButton(btn) ? '1' : '0';
          const targetIdsJson = JSON.stringify(Array.isArray(btn.targetIds) ? btn.targetIds : []);
          const safeImg = btn.image ? sanitizeExternalUrl(btn.image) : '';

          if (variant === 'vertical_icon_card') {
            const innerRadius = Math.max(8, Math.min(14, radius - 4));
            const iconInnerHtml = safeImg
              ? `<img src="${escapeHtml(safeImg)}" alt="" style="width:32px; height:32px; object-fit:contain; display:block;" />`
              : btn.emoji
              ? `<span style="font-size:25px; line-height:1;">${escapeHtml(btn.emoji)}</span>`
              : renderCategoryLineIconSvgHtml(btn.iconKey || 'flame', 28);
            const btnBorder =
              isOn && activeBorder && activeBorder !== 'transparent'
                ? `1.5px solid ${activeBorder}`
                : isOn
                ? '1px solid transparent'
                : '1px solid #F1F5F9';
            const btnShadow = isOn
              ? '0 6px 14px rgba(15,23,42,0.08)'
              : '0 3px 10px rgba(15,23,42,0.05)';
            const cardWidthCss = uniformVerticalCardWidth
              ? `width:${uniformVerticalCardWidth}px; min-width:${uniformVerticalCardWidth}px;`
              : labelLines === 2
              ? 'min-width:76px; max-width:104px;'
              : 'min-width:72px;';
            const labelWrapCss =
              labelLines === 2
                ? 'display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; white-space:normal; word-break:break-word; width:100%;'
                : 'white-space:nowrap;';
            return `${indent}    <button type="button" data-cat-jump-btn="${escapeHtml(
              btn.id
            )}" data-cat-label="${escapeHtml(btn.label)}" data-cat-target="${escapeHtml(
              targetHeading
            )}" data-cat-show-all="${showAllFlag}" data-cat-target-ids="${escapeHtml(
              targetIdsJson
            )}" style="flex-shrink:0; display:flex; flex-direction:column; align-items:center; justify-content:flex-start; ${cardWidthCss} padding:6px 6px 10px; border:${btnBorder}; box-shadow:${btnShadow}; cursor:pointer; font-family:inherit; border-radius:${radius}px; background-color:${
              isOn ? activeBg : inactiveBg
            }; color:${isOn ? activeText : inactiveText}; transition:all 0.16s ease;"><span data-cat-icon-box style="flex-shrink:0; width:54px; height:54px; border-radius:${innerRadius}px; background-color:${
              isOn ? activeIconBoxBg : iconBoxBg
            }; border:${
              isOn ? '1px solid rgba(15,23,42,0.04)' : '1px solid #F1F5F9'
            }; color:${
              isOn ? '#262626' : '#A3A3A3'
            }; display:flex; align-items:center; justify-content:center; overflow:hidden; transition:all 0.16s ease;">${iconInnerHtml}</span><span style="margin-top:8px; font-size:${fontSize}px; font-weight:${weight}; line-height:1.2; ${labelWrapCss} padding:0 2px; text-align:center;">${escapeHtml(
              btn.label
            )}</span></button>`;
          }

          if (variant === 'horizontal_icon_chip') {
            const innerRadius = Math.max(8, Math.min(12, radius - 4));
            const iconInnerHtml = safeImg
              ? `<img src="${escapeHtml(safeImg)}" alt="" style="width:24px; height:24px; object-fit:contain; display:block;" />`
              : btn.emoji
              ? `<span style="font-size:21px; line-height:1;">${escapeHtml(btn.emoji)}</span>`
              : renderCategoryLineIconSvgHtml(btn.iconKey || 'utensils', 20);
            const resolvedActiveBorder =
              activeBorder && activeBorder !== 'transparent' ? activeBorder : '#FB923C';
            const btnBorder = isOn ? `1.5px solid ${resolvedActiveBorder}` : '1px solid #F1F5F9';
            const btnShadow = isOn
              ? '0 3px 10px rgba(234,88,12,0.10)'
              : '0 2px 8px rgba(15,23,42,0.04)';
            const chipWidthCss = uniformHorizontalChipWidth
              ? `width:${uniformHorizontalChipWidth}px; min-width:${uniformHorizontalChipWidth}px;`
              : labelLines === 2
              ? 'max-width:176px;'
              : '';
            const chipLabelWrapCss =
              labelLines === 2
                ? 'display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; white-space:normal; word-break:break-word; text-align:left;'
                : 'white-space:nowrap;';
            return `${indent}    <button type="button" data-cat-jump-btn="${escapeHtml(
              btn.id
            )}" data-cat-label="${escapeHtml(btn.label)}" data-cat-target="${escapeHtml(
              targetHeading
            )}" data-cat-show-all="${showAllFlag}" data-cat-target-ids="${escapeHtml(
              targetIdsJson
            )}" style="flex-shrink:0; display:inline-flex; align-items:center; gap:9px; min-height:48px; ${chipWidthCss} padding:6px 14px 6px 7px; border:${btnBorder}; box-shadow:${btnShadow}; cursor:pointer; font-family:inherit; border-radius:${radius}px; background-color:${
              isOn ? activeBg : inactiveBg
            }; color:${isOn ? activeText : inactiveText}; transition:all 0.16s ease;"><span data-cat-icon-box style="width:36px; height:36px; border-radius:${innerRadius}px; background-color:${
              isOn ? activeIconBoxBg : iconBoxBg
            }; color:${
              isOn ? activeText : '#64748B'
            }; flex-shrink:0; display:flex; align-items:center; justify-content:center; overflow:hidden; transition:all 0.16s ease;">${iconInnerHtml}</span><span style="font-size:${fontSize}px; font-weight:${
              block.style.fontWeightCss || (isOn ? '700' : '600')
            }; line-height:1.2; ${chipLabelWrapCss}">${escapeHtml(btn.label)}</span></button>`;
          }

          return `${indent}    <button type="button" data-cat-jump-btn="${escapeHtml(
            btn.id
          )}" data-cat-label="${escapeHtml(btn.label)}" data-cat-target="${escapeHtml(
            targetHeading
          )}" data-cat-show-all="${showAllFlag}" data-cat-target-ids="${escapeHtml(
            targetIdsJson
          )}" style="flex-shrink:0; white-space:nowrap; border:0; cursor:pointer; font-family:inherit; border-radius:${radius}px; font-size:${fontSize}px; font-weight:${weight}; padding:${padY}px ${padX}px; background-color:${
            isOn ? activeBg : inactiveBg
          }; color:${isOn ? activeText : inactiveText}; transition:all 0.18s ease;">${
            btn.emoji ? `<span style="margin-right:4px;">${escapeHtml(btn.emoji)}</span>` : ''
          }${escapeHtml(btn.label)}</button>`;
        })
        .join('\n');

      const catScrollbarClass = c.categoryShowScrollbar ? '' : ' class="lynk-hide-scrollbar"';
      return `${indent}<div data-cat-tabs-root>
${indent}  <div${catScrollbarClass} data-cat-jump data-cat-mode="${actionMode}" data-cat-variant="${escapeHtml(
        variant
      )}" data-cat-active-bg="${escapeHtml(activeBg)}" data-cat-active-text="${escapeHtml(
        activeText
      )}" data-cat-active-border="${escapeHtml(activeBorder)}" data-cat-inactive-bg="${escapeHtml(
        inactiveBg
      )}" data-cat-inactive-text="${escapeHtml(inactiveText)}" data-cat-icon-bg="${escapeHtml(
        iconBoxBg
      )}" data-cat-active-icon-bg="${escapeHtml(
        activeIconBoxBg
      )}" style="${css}; ${shadowPadCss} display:flex; align-items:${alignItemsCss}; justify-content:${justify}; gap:${gap}px; ${modeCss}">
${btnsHtml}
${indent}  </div>
${indent}  <div data-cat-empty style="display:none; margin:10px auto 12px auto; width:${block.style.widthPercent}%; padding:18px 16px; border-radius:16px; border:1px solid rgba(15,23,42,0.1); background:rgba(255,255,255,0.92); color:#475569; text-align:center; box-sizing:border-box;">
${indent}    <div data-cat-empty-text style="font-size:12px; font-weight:600; margin-bottom:10px;">Belum ada card atau produk pada kategori ini.</div>
${indent}    <button type="button" data-cat-reset-btn style="border:0; border-radius:9999px; padding:7px 16px; background:${escapeHtml(
        activeBg
      )}; color:${escapeHtml(
        activeText
      )}; font-size:12px; font-weight:700; cursor:pointer; font-family:inherit;">Tampilkan Semua</button>
${indent}  </div>
${indent}</div>`;
    }

    case 'fnb_catalog': {
      const c = block.content;
      const hiddenSubSet = new Set(Array.isArray(c.hiddenSubLayers) ? c.hiddenSubLayers : []);
      const allItems = c.fnbItems ?? [];
      const items = allItems.filter((it, idx) => {
        if (it.hidden) return false;
        const key = String(it.id || idx);
        if (hiddenSubSet.has(`fnb_${key}`)) return false;
        return true;
      });
      const accent = c.fnbAccentColor || theme.accentColor || '#EA580C';
      const titleSize = Math.max(12, Math.min(24, c.fnbItemTitleSize ?? block.style.fontSize ?? 15));
      const descSize = Math.max(10, Math.min(18, c.fnbItemDescSize ?? 12));
      const showCats =
        Boolean(c.fnbShowCategories) &&
        !hiddenSubSet.has('fnb_categories');
      const showSearch = c.fnbShowSearch !== false && !hiddenSubSet.has('fnb_search');
      const groupByCat = c.fnbGroupByCategory !== false && !hiddenSubSet.has('fnb_section_heading');
      const searchPh = c.fnbSearchPlaceholder || 'Cari makanan dan minuman...';
      const catActiveBg = c.fnbCategoryActiveBg || accent;
      const catActiveText = c.fnbCategoryActiveText || '#FFFFFF';
      const catInactiveBg = c.fnbCategoryInactiveBg || '#F1F5F9';
      const catInactiveText = c.fnbCategoryInactiveText || '#334155';
      const catRadius = Math.max(4, Math.min(999, c.fnbCategoryRadius ?? 999));
      const catFontSize = Math.max(10, Math.min(16, c.fnbCategoryFontSize ?? 12));
      const searchBg = c.fnbSearchBg || theme.cardBg;
      const searchBorder = c.fnbSearchBorderColor || theme.borderColor;
      const searchTextColor = c.fnbSearchTextColor || theme.textColor;
      const searchRadius = Math.max(4, Math.min(32, c.fnbSearchRadius ?? 16));
      const headingSize = Math.max(12, Math.min(26, c.fnbHeadingSize ?? 16));
      const headingColor = c.fnbHeadingColor || theme.textColor;
      const cardBgDefault = c.fnbCardBg || theme.cardBg;
      const cardBorderDefault = c.fnbCardBorderColor || theme.borderColor;
      const cardRadius = Math.max(0, Math.min(32, c.fnbCardRadius ?? 16));
      const addButtonLabel = (c.fnbButtonLabel || 'Tambah').trim() || 'Tambah';

      const cats: string[] = [];
      for (const it of items) {
        const cat = (it.category || 'Menu').trim();
        if (cat && !cats.includes(cat)) cats.push(cat);
      }

      const catBarHtml =
        showCats && cats.length > 0
          ? `<div style="display:flex; align-items:center; gap:8px; overflow-x:auto; padding-bottom:4px;">${['Semua', ...cats]
              .map((cat, idx) => {
                const on = idx === 0;
                return `<button type="button" data-fnb-cat="${escapeHtml(
                  cat.toLowerCase()
                )}" style="padding:6px 14px; border-radius:${catRadius}px; border:0; font-size:${catFontSize}px; font-weight:700; cursor:pointer; flex-shrink:0; font-family:inherit; background:${
                  on ? catActiveBg : catInactiveBg
                }; color:${on ? catActiveText : catInactiveText};">${escapeHtml(cat)}</button>`;
              })
              .join('')}</div>`
          : '';

      const searchHtml = showSearch
        ? `<div style="display:flex; align-items:center; gap:10px; padding:10px 14px; border-radius:${searchRadius}px; border:1px solid ${searchBorder}; background:${searchBg}; box-shadow:0 1px 2px rgba(15,23,42,0.04);"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#94A3B8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg><input type="search" data-fnb-search placeholder="${escapeHtml(
            searchPh
          )}" style="width:100%; border:0; outline:none; background:transparent; color:${searchTextColor}; font-size:12px; font-family:inherit;" /></div>`
        : '';

      const hideDefaultMenu = Boolean(c.fnbHideDefaultMenu);
      const orderedEntries = resolveOrderedFnbEntries(block);

      type ExportFnbSegment =
        | { kind: 'menu_run'; heading: string; categoryKey: string; items: typeof items }
        | { kind: 'block'; block: BuilderBlock };

      const segments: ExportFnbSegment[] = [];
      let lastHeadingCatLower = '';

      for (const entry of orderedEntries) {
        if (entry.kind === 'menu') {
          if (hideDefaultMenu) continue;
          const it = entry.item;
          if (it.hidden) continue;
          if (hiddenSubSet.has(`fnb_${entry.id}`)) continue;
          const cat = (it.category || 'Menu').trim() || 'Menu';
          const catLower = cat.toLowerCase();
          const prevSeg = segments[segments.length - 1];
          if (
            prevSeg &&
            prevSeg.kind === 'menu_run' &&
            (!groupByCat || prevSeg.categoryKey === catLower)
          ) {
            prevSeg.items.push(it);
          } else {
            const shouldShowHeading = groupByCat && catLower !== lastHeadingCatLower;
            if (shouldShowHeading) {
              lastHeadingCatLower = catLower;
            }
            segments.push({
              kind: 'menu_run',
              heading: shouldShowHeading ? cat : '',
              categoryKey: catLower,
              items: [it],
            });
          }
        } else {
          segments.push({
            kind: 'block',
            block: entry.block,
          });
        }
      }

      const unifiedHtml = segments
        .map((seg) => {
          if (seg.kind === 'block') {
            const innerHtml = renderBlockHtml(
              seg.block,
              theme,
              advance,
              indent + '      ',
              nextInheritedTextColor,
              whatsappCenter
            );
            if (!innerHtml) return '';
            const childHaystack = extractBlockSearchText(seg.block);
            return `${indent}    <div data-fnb-child-card="1" data-fnb-child-haystack="${escapeHtml(
              childHaystack
            )}">\n${innerHtml}\n${indent}    </div>`;
          }

          const headingHtml = seg.heading
            ? `<h3 data-jump-title="${escapeHtml(
                seg.heading.toLowerCase()
              )}" style="margin:0; padding-top:4px; font-size:${headingSize}px; font-weight:800; letter-spacing:-0.01em; color:${
                headingColor
              };">${escapeHtml(seg.heading)}</h3>`
            : '';

          const fnbPeTypo = resolveProductTypography(block.style, c, theme);
          const fnbTitleCss = cssPropsToInlineStyle(fnbPeTypo.title);
          const fnbDescCss = cssPropsToInlineStyle(fnbPeTypo.description);
          const fnbPriceCss = cssPropsToInlineStyle(fnbPeTypo.price);
          const fnbBadgeCss = cssPropsToInlineStyle(fnbPeTypo.promoBadge);

          const cardsHtml = seg.items
            .map((item) => {
              const fnbPeVis = resolveProductElementsVisibility(c, 'fnb_catalog', {
                hasItemData: {
                  comparePrice: Boolean(item.comparePrice?.trim()),
                  promoBadge: Boolean(item.promoBadge?.trim() || item.badge?.trim()),
                  stock: Boolean(item.stockText?.trim()),
                  shipping: Boolean(item.shippingText?.trim()),
                  rating: Boolean(item.rating?.trim() || item.reviewCountText?.trim()),
                },
              });
              const fnbPeData = resolveProductElementData(item, c, fnbPeVis);
              const origIdx = allItems.indexOf(item);
              const itemKey = String(item.id || (origIdx >= 0 ? origIdx : 0));
              const itemAccent = item.accentColor || accent;
              const itemCardBg = item.cardBgColor || cardBgDefault;
              const geom = resolveFnbItemImageGeometry(item, c, itemAccent);
              const hideItemImg = !fnbPeVis.media || hiddenSubSet.has(`fnb_img_${itemKey}`);
              const mono =
                (item.monogram || item.title || 'MN').trim().slice(0, 2).toUpperCase() || 'MN';
              const fnbZoomCss =
                geom.zoom !== 100
                  ? ` transform: scale(${(geom.zoom / 100).toFixed(2)}); transform-origin: ${geom.posX}% ${geom.posY}%;`
                  : '';
              const borderCss =
                geom.borderWidth > 0 && geom.borderColor !== 'transparent'
                  ? ` border:${geom.borderWidth}px solid ${geom.borderColor};`
                  : '';
              const mediaInnerHtml = item.image
                ? `<img src="${escapeHtml(item.image)}" alt="${escapeHtml(
                    item.title
                  )}" referrerpolicy="no-referrer" style="width:100%; height:100%; object-fit:${geom.fit}; object-position:${geom.posX}% ${geom.posY}%; display:block;${fnbZoomCss}" />`
                : `<span style="font-size:${Math.round(geom.baseSize * 0.24)}px; font-weight:800;">${escapeHtml(
                    mono
                  )}</span>`;
              const mediaContainerHtml = hideItemImg
                ? ''
                : `\n${indent}        <div style="width:${geom.frameWidth}px; height:${geom.frameHeight}px; border-radius:${geom.radiusCss}; padding:${geom.padding}px; box-sizing:border-box; flex-shrink:0; overflow:hidden; display:flex; align-items:center; justify-content:center; align-self:center; background:${
                    geom.bgColor
                  }; color:${item.monogramColor || itemAccent};${borderCss}"><div style="width:100%; height:100%; border-radius:${geom.innerRadiusCss}; overflow:hidden; display:flex; align-items:center; justify-content:center;">${mediaInnerHtml}</div></div>`;
              const badgeBg = item.badgeBgColor || '#F1F5F9';
              const badgeColor = item.badgeTextColor || '#334155';
              const badgeText = fnbPeData.promoBadge || (item.badge || '').trim();
              const badgeHtml =
                fnbPeVis.promoBadge && badgeText
                  ? `<span style="display:inline-block; padding:2px 8px; border-radius:9999px; background:${badgeBg}; color:${badgeColor}; font-size:10px; font-weight:700; width:fit-content;${fnbBadgeCss ? ` ${fnbBadgeCss};` : ''}">${escapeHtml(
                      badgeText
                    )}</span>`
                  : '';
              const descHtml =
                fnbPeVis.description && (item.description || '').trim()
                  ? `<p style="margin:0; font-size:${descSize}px; line-height:1.4; opacity:0.7;${fnbDescCss ? ` ${fnbDescCss};` : ''}">${escapeHtml(
                      item.description || ''
                    )}</p>`
                  : '';
              const fnbMetaSupplementHtml = renderExportProductMetaHtml(
                block,
                item,
                theme,
                itemAccent,
                {
                  skip: {
                    promoBadge: Boolean(badgeHtml),
                    description: Boolean((item.description || '').trim()),
                    category: Boolean(seg.heading),
                  },
                }
              );
              const searchHaystack = `${item.title} ${item.description || ''} ${
                item.category || ''
              }`.toLowerCase();

              const itemUnified = resolveUnifiedCardButtons({
                blockType: 'fnb_catalog',
                blockId: block.id,
                itemId: item.id,
                content: c,
                cartCheckout,
                themeAccent: itemAccent,
                fallbackWaNumber: whatsappCenter?.mainPhone,
              });
              const pSpec = itemUnified.primary;
              const pPos = itemUnified.buttonPosition;
              const pBg = sanitizeCssColor(pSpec.bgColor, itemAccent);
              const pFg = sanitizeCssColor(pSpec.textColor, '#FFFFFF');
              const pIconColor = sanitizeCssColor(pSpec.iconColor, pFg);
              const pLabel = (pSpec.label || addButtonLabel || 'Tambah').trim();
              const isIconOnlyBtn = Boolean(pSpec.iconOnly);
              const isTextOnlyBtn = pSpec.icon === 'none' && !isIconOnlyBtn;
              const customPx = pSpec.paddingX;
              const customPy = pSpec.paddingY;
              const btnPadCss = isIconOnlyBtn
                ? customPx !== undefined || customPy !== undefined
                  ? `padding:${customPy ?? 8}px ${customPx ?? 8}px;`
                  : 'width:32px; height:32px; padding:0;'
                : `padding:${customPy ?? 6}px ${customPx ?? 14}px;`;
              const iconSvg = !isTextOnlyBtn
                ? renderOrderIconSvgHtml(
                    pSpec.icon === 'none' ? 'shopping-bag' : pSpec.icon,
                    pIconColor,
                    14
                  )
                : '';
              let actionControlHtml = '';
              if (pSpec.enabled && !itemUnified.isCardClickMode) {
                if (pSpec.destination === 'direct_wa') {
                  const waDigits = normalizeWhatsappNumber(
                    pSpec.waPhone || whatsappCenter?.mainPhone || '6281234567890'
                  );
                  const waMsg = buildDirectWaOrderMessage({
                    template: pSpec.orderButton?.waMessageTemplate || pSpec.waMessage,
                    orderTypeLabel: pSpec.orderButton?.label || pLabel,
                    productTitle: item.title,
                    productPrice: item.price,
                    storeName: cartCheckout?.storeName,
                  });
                  const waHref = waDigits
                    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(waMsg)}`
                    : '#';
                  actionControlHtml = `<div style="flex-shrink:0;"><a href="${escapeHtml(
                    waHref
                  )}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(
                    pLabel
                  )}" style="display:inline-flex; align-items:center; justify-content:center; gap:6px; ${btnPadCss} border-radius:9999px; border:0; background:${pBg}; color:${pFg}; font-size:12px; font-weight:700; cursor:pointer; font-family:inherit; text-decoration:none; box-shadow:0 2px 6px rgba(15,23,42,0.12);">${iconSvg}${
                    isIconOnlyBtn ? '' : `<span>${escapeHtml(pLabel)}</span>`
                  }</a></div>`;
                } else {
                  actionControlHtml = `<div style="flex-shrink:0;">
${indent}              <button type="button" data-fnb-add="${escapeHtml(block.id)}::${escapeHtml(
                    item.id
                  )}" data-add-display="inline-flex" aria-label="${escapeHtml(
                    pLabel
                  )}" style="display:inline-flex; align-items:center; justify-content:center; gap:6px; ${btnPadCss} border-radius:9999px; border:0; background:${pBg}; color:${pFg}; font-size:12px; font-weight:700; cursor:pointer; font-family:inherit; box-shadow:0 2px 6px rgba(15,23,42,0.12);">${iconSvg}${
                    isIconOnlyBtn ? '' : `<span>${escapeHtml(pLabel)}</span>`
                  }</button>
${indent}              <div data-fnb-stepper="${escapeHtml(block.id)}::${escapeHtml(
                    item.id
                  )}" style="display:none; align-items:center; gap:8px; padding:4px; border-radius:9999px; background:${pBg}18;">
${indent}                <button type="button" data-fnb-dec="${escapeHtml(
                    block.id
                  )}::${escapeHtml(
                    item.id
                  )}" aria-label="Kurangi" style="width:24px; height:24px; border-radius:9999px; border:0; background:#FFFFFF; color:${pBg}; font-size:14px; font-weight:700; cursor:pointer; display:flex; align-items:center; justify-content:center; box-shadow:0 1px 2px rgba(0,0,0,0.08);">-</button>
${indent}                <span data-fnb-qty="${escapeHtml(block.id)}::${escapeHtml(
                    item.id
                  )}" style="min-width:16px; text-align:center; font-size:12px; font-weight:800; font-variant-numeric:tabular-nums;">0</span>
${indent}                <button type="button" data-fnb-inc="${escapeHtml(
                    block.id
                  )}::${escapeHtml(
                    item.id
                  )}" aria-label="Tambah" style="width:24px; height:24px; border-radius:9999px; border:0; background:${pBg}; color:${pFg}; font-size:14px; font-weight:700; cursor:pointer; display:flex; align-items:center; justify-content:center;">+</button>
${indent}              </div>
${indent}            </div>`;
                }
              }
              const fnbExtraExport = itemUnified.isCardClickMode
                ? []
                : buildExportExtraBtnsFromResolved(itemUnified.extraButtons, {
                    itemTitle: item.title,
                    itemPrice: item.price,
                    fallbackWaNumber: whatsappCenter?.mainPhone,
                    storeName: cartCheckout?.storeName,
                    iconSize: 13,
                  });
              const fnbHasExtras = fnbExtraExport.length > 0;
              if (fnbHasExtras) {
                actionControlHtml = renderExportMultiActionBarHtml({
                  primaryHtml: actionControlHtml,
                  extraBtns: fnbExtraExport,
                  buttonsLayout: itemUnified.buttonsLayout,
                  pairKey: `${block.id}::${item.id}`,
                  detailKey: `${block.id}::${item.id}`,
                  fontSize: 11.5,
                });
              }
              const finalFnbActionHtml = fnbPeVis.cta ? actionControlHtml : '';
              const priceElHtml = fnbPeVis.price
                ? `<div style="font-size:14px; font-weight:800; color:${itemAccent}; font-variant-numeric:tabular-nums;${fnbPriceCss ? ` ${fnbPriceCss};` : ''}">${escapeHtml(
                    item.price || 'Rp 0'
                  )}</div>`
                : '<div></div>';
              const isTopPos =
                !fnbHasExtras &&
                (pPos === 'top-left' || pPos === 'top-center' || pPos === 'top-right');
              const isStackedBottomPos =
                fnbHasExtras ||
                pPos === 'middle-center' ||
                pPos === 'bottom-left' ||
                pPos === 'bottom-center';
              const isInlineLeftPos = !fnbHasExtras && pPos === 'middle-left';
              const stackedJustify =
                pPos === 'top-left' || pPos === 'bottom-left'
                  ? 'flex-start'
                  : pPos === 'top-right'
                  ? 'flex-end'
                  : 'center';
              const footerRowHtml = isTopPos
                ? `${indent}          <div style="display:flex; flex-direction:column; gap:6px; padding-top:2px;">
${indent}            <div style="display:flex; justify-content:${stackedJustify};">${finalFnbActionHtml}</div>
${indent}            ${priceElHtml}
${indent}          </div>`
                : isStackedBottomPos
                ? `${indent}          <div style="display:flex; flex-direction:column; gap:6px; padding-top:2px;">
${indent}            ${priceElHtml}
${indent}            <div style="display:flex; justify-content:${stackedJustify}; width:100%;">${finalFnbActionHtml}</div>
${indent}          </div>`
                : isInlineLeftPos
                ? `${indent}          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding-top:2px;">
${indent}            ${finalFnbActionHtml}
${indent}            ${priceElHtml}
${indent}          </div>`
                : `${indent}          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding-top:2px;">
${indent}            ${priceElHtml}
${indent}            ${finalFnbActionHtml}
${indent}          </div>`;

              return `${indent}      <div data-fnb-item="${escapeHtml(
                item.id
              )}" data-fnb-cat-val="${escapeHtml(
                (item.category || 'Menu').trim().toLowerCase()
              )}" data-fnb-haystack="${escapeHtml(
                searchHaystack
              )}" style="padding:12px; border-radius:${cardRadius}px; border:1px solid ${
                cardBorderDefault
              }; background:${itemCardBg}; color:${
                theme.textColor
              }; box-shadow:0 1px 2px rgba(15,23,42,0.04); display:flex; align-items:stretch; gap:12px;">${mediaContainerHtml}
${indent}        <div style="min-width:0; flex:1; display:flex; flex-direction:column; justify-content:space-between; gap:8px;">
${indent}          <div style="display:flex; flex-direction:column; gap:4px;">
${indent}            ${badgeHtml}
${
                fnbPeVis.title
                  ? `${indent}            <div style="font-size:${titleSize}px; line-height:1.25; font-weight:700;${fnbTitleCss ? ` ${fnbTitleCss};` : ''}">${escapeHtml(
                      item.title
                    )}</div>\n`
                  : ''
              }${indent}            ${descHtml}
${indent}            ${fnbMetaSupplementHtml}
${indent}          </div>
${footerRowHtml}
${indent}        </div>
${indent}      </div>`;
            })
            .join('\n');

          return `${indent}    <div data-fnb-section style="display:flex; flex-direction:column; gap:10px;">
${headingHtml ? `${indent}      ${headingHtml}\n` : ''}${cardsHtml}
${indent}    </div>`;
        })
        .filter(Boolean)
        .join('\n');

      const unifiedBlockHtml = unifiedHtml
        ? `${indent}  <div data-fnb-sections data-fnb-unified-list style="display:flex; flex-direction:column; gap:12px;">\n${unifiedHtml}\n${indent}  </div>\n`
        : '';

      return `${indent}<div data-fnb-catalog="${escapeHtml(
        block.id
      )}" data-fnb-accent="${escapeHtml(
        catActiveBg
      )}" style="${css}; display:flex; flex-direction:column; gap:14px; text-align:left;">
${catBarHtml ? `${indent}  ${catBarHtml}\n` : ''}${
        searchHtml ? `${indent}  ${searchHtml}\n` : ''
      }${unifiedBlockHtml}${indent}  <div data-fnb-empty style="display:none; padding:24px; border-radius:${cardRadius}px; border:1px solid ${cardBorderDefault}; background:${cardBgDefault}; text-align:center; font-size:12px; opacity:0.7;">Menu yang dicari tidak ditemukan.</div>
${indent}</div>`;
    }

    case 'fnb_hero_slider': {
      const c = block.content;
      const items = c.fnbSliderItems ?? [];
      if (items.length === 0) return '';
      const first = items[0];
      const radius = isMergedSelfCarded ? 0 : Math.max(0, block.style.borderRadius ?? 24);
      const archHeight = Math.max(140, Math.min(320, c.fnbSliderArchHeight ?? 205));
      const archCurve = Math.max(30, Math.min(140, c.fnbSliderArchCurve ?? 100));
      const productSize = Math.max(120, Math.min(300, c.fnbSliderProductSize ?? 215));
      const imageZoom = Math.max(60, Math.min(180, c.fnbSliderImageZoom ?? 100));
      const peekScale = Math.max(55, Math.min(92, c.fnbSliderPeekScale ?? 74));
      const hasShadow = c.fnbSliderDropShadow !== false;
      const lowerBg = sanitizeCssColor(c.fnbSliderCardBg, '#FFFFFF');
      const showHeader = c.fnbSliderShowHeader !== false;
      const showSearch = c.fnbSliderShowSearch !== false;
      const enableDetail = c.fnbSliderEnableDetail !== false;
      const showDots = c.fnbSliderShowDots !== false;
      const dotsPos = c.fnbSliderDotsPosition ?? 'below';
      const autoplay = c.fnbSliderAutoplay === true;
      const cardMinH = Math.max(380, archHeight + 175);
      const fhsItemsWithBtn = items.map((it) => ({
        id: it.id,
        title: it.title || 'Produk F&B',
        price: it.price || 'Rp 0',
        subtitle: it.subtitle || '',
        description: it.description || '',
        badge: it.badge || '',
        image:
          it.image && /^(data:image\/|https?:\/\/|\/)/i.test(it.image.trim())
            ? it.image.trim()
            : '',
        imageZoom:
          typeof it.imageZoom === 'number' && Number.isFinite(it.imageZoom)
            ? Math.max(50, Math.min(250, Math.round(it.imageZoom)))
            : undefined,
        gradientFrom: sanitizeCssColor(it.gradientFrom, '#FF9A7B'),
        gradientTo: sanitizeCssColor(it.gradientTo, '#FFB778'),
        titleColor: sanitizeCssColor(it.titleColor, '#B5836D'),
        variants: it.variants || '',
        btn: buildExportItemPrimaryBtn({
          blockType: 'fnb_hero_slider',
          blockId: block.id,
          itemId: it.id,
          itemTitle: it.title || 'Produk F&B',
          itemPrice: it.price || 'Rp 0',
          content: c,
          cartCheckout,
          themeAccent: theme.accentColor || '#EA580C',
          fallbackWaNumber: whatsappCenter?.mainPhone || c.fnbSliderWhatsappNumber,
        }),
      }));
      const fhsAnyPrimaryOn = fhsItemsWithBtn.some((it) => it.btn.on);
      const showCart = c.fnbSliderShowCart !== false && fhsAnyPrimaryOn;
      const safeItemsJson = escapeHtml(JSON.stringify(fhsItemsWithBtn));

      const headerHtml = showHeader
        ? `${indent}  <div style="position:relative; z-index:20; display:flex; align-items:center; justify-content:space-between; padding:${isMergedSelfCarded ? '4px 16px 4px' : '14px 16px 4px'}; color:#FFFFFF;">
${indent}    <button type="button" data-fhs-menu aria-label="Menu atau Kembali" style="width:32px; height:32px; border-radius:9999px; border:0; background:transparent; color:#FFFFFF; display:flex; align-items:center; justify-content:center; cursor:pointer;"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="16" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/></svg></button>
${indent}    <div data-fhs-detail-dots style="display:none; align-items:center; gap:6px;"></div>
${indent}    <div style="display:flex; align-items:center; gap:6px;">
${showSearch ? `${indent}      <button type="button" data-fhs-search-toggle aria-label="Cari menu" style="width:32px; height:32px; border-radius:9999px; border:0; background:transparent; color:#FFFFFF; display:flex; align-items:center; justify-content:center; cursor:pointer;"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg></button>\n` : ''}${showCart ? `${indent}      <button type="button" data-fhs-open-cart aria-label="Keranjang" style="position:relative; width:32px; height:32px; border-radius:9999px; border:0; background:transparent; color:#FFFFFF; display:flex; align-items:center; justify-content:center; cursor:pointer;"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg><span data-fhs-cart-badge style="display:none; position:absolute; top:-2px; right:-2px; min-width:16px; height:16px; padding:0 4px; border-radius:9999px; background:#FFFFFF; color:${sanitizeCssColor(first.gradientFrom, '#EA580C')}; font-size:9.5px; font-weight:800; align-items:center; justify-content:center;">0</span></button>\n` : ''}${indent}    </div>
${indent}  </div>`
        : '';

      const searchDrawerHtml = showSearch
        ? `${indent}  <div data-fhs-search-box style="display:none; position:relative; z-index:30; margin:4px 16px; padding:8px; border-radius:12px; background:rgba(255,255,255,0.96); box-shadow:0 6px 18px rgba(15,23,42,0.12);">
${indent}    <input type="search" data-fhs-search-input placeholder="Cari minuman / menu..." style="width:100%; padding:6px 10px; border-radius:8px; border:1px solid #E2E8F0; font-size:12px; outline:none; font-family:inherit;" />
${indent}    <div data-fhs-search-results style="margin-top:6px; max-height:128px; overflow-y:auto; display:flex; flex-direction:column; gap:4px;"></div>
${indent}  </div>`
        : '';

      const initialStageHtml = (() => {
        const wPx = Math.round(productSize * 0.84);
        const shadowCenter = hasShadow
          ? 'drop-shadow(0px 20px 20px rgba(15,23,42,0.24))'
          : 'none';
        const shadowSide = hasShadow
          ? 'drop-shadow(0px 10px 10px rgba(15,23,42,0.12))'
          : 'none';
        const ssrSlots =
          items.length === 1
            ? [{ off: 0, item: first }]
            : [
                { off: -1, item: items[items.length - 1] },
                { off: 0, item: first },
                { off: 1, item: items[1 % items.length] },
              ];
        return ssrSlots
          .map(({ off, item }) => {
            const isC = off === 0;
            const slotZoom =
              typeof item.imageZoom === 'number' && Number.isFinite(item.imageZoom)
                ? Math.max(50, Math.min(250, item.imageZoom))
                : imageZoom;
            const sc = ((isC ? 1 : peekScale / 100) * (slotZoom / 100)).toFixed(4);
            const tx = off * 165;
            const ty = isC ? 0 : 18;
            const op = isC ? 1 : 0.89;
            const safeImg =
              item.image && /^(data:image\/|https?:\/\/|\/)/i.test(item.image.trim())
                ? escapeHtml(item.image.trim())
                : '';
            return `<div style="position:absolute; left:50%; top:50%; width:${wPx}px; height:${productSize}px; transform:translate3d(-50%,-50%,0) translate3d(${tx}px,${ty}px,0) scale(${sc}); opacity:${op}; z-index:${isC ? 20 : 10}; display:flex; align-items:center; justify-content:center;"><img src="${safeImg}" alt="${escapeHtml(item.title || 'Produk F&B')}" draggable="false" referrerpolicy="no-referrer" style="width:100%; height:100%; object-fit:contain; filter:${isC ? shadowCenter : shadowSide}; pointer-events:none;" /></div>`;
          })
          .join('');
      })();

      const firstFhsBtn = fhsItemsWithBtn[0].btn;
      const fhsPrimaryOn = fhsAnyPrimaryOn;
      const fhsPrimaryAttrs = ` data-primary-label="${escapeHtml(
        firstFhsBtn.label
      )}" data-primary-bg="${escapeHtml(
        firstFhsBtn.bg
      )}" data-primary-fg="${escapeHtml(firstFhsBtn.fg)}"`;

      const fhsSi = resolveSlideIndicator(
        c.slideIndicator,
        dotsPos,
        dotsPos === 'overlay' ? '#FFFFFF' : sanitizeCssColor(first.gradientFrom, '#FF9A7B')
      );
      const fhsSiAttrs = serializeSlideIndicatorAttrs(
        fhsSi,
        'horizontal',
        Boolean(c.slideIndicator?.activeColor?.trim())
      );
      const fhsContainerCss = buildIndicatorContainerInlineCss(fhsSi, 'horizontal');

      return `${indent}<div data-fnb-hero-slider="${escapeHtml(block.id)}" data-fhs-items="${safeItemsJson}" data-fhs-arch-h="${archHeight}" data-fhs-arch-curve="${archCurve}" data-fhs-size="${productSize}" data-fhs-zoom="${imageZoom}" data-fhs-peek="${peekScale}" data-fhs-shadow="${hasShadow ? '1' : '0'}" data-fhs-detail="${enableDetail ? '1' : '0'}" data-fhs-cart="${fhsPrimaryOn ? '1' : '0'}" data-fhs-autoplay="${autoplay ? '1' : '0'}" data-fhs-dots="${showDots ? dotsPos : 'none'}"${fhsPrimaryAttrs} style="${css}; position:relative; overflow:hidden; background:${lowerBg}; border-radius:${radius}px; min-height:${cardMinH}px; display:flex; flex-direction:column; justify-content:space-between; touch-action:pan-y; user-select:none; padding:0; cursor:${items.length > 1 ? 'grab' : 'default'};">
${indent}  <div data-fhs-arch-base aria-hidden="true" style="position:absolute; top:0; left:-22%; width:144%; height:${archHeight}px; border-bottom-left-radius:50% ${archCurve}%; border-bottom-right-radius:50% ${archCurve}%; background:${isMergedSelfCarded ? `linear-gradient(180deg, ${sanitizeCssColor(first.gradientFrom, '#FF9A7B')} 0%, ${sanitizeCssColor(first.gradientTo, '#FFB778')} 100%)` : `linear-gradient(155deg, ${sanitizeCssColor(first.gradientFrom, '#FF9A7B')}, ${sanitizeCssColor(first.gradientTo, '#FFB778')})`}; transition:left 440ms cubic-bezier(0.22, 1, 0.36, 1), width 440ms cubic-bezier(0.22, 1, 0.36, 1), height 440ms cubic-bezier(0.22, 1, 0.36, 1), border-radius 440ms cubic-bezier(0.22, 1, 0.36, 1); will-change:height, border-radius; z-index:1;"></div>
${headerHtml}
${searchDrawerHtml}
${indent}  <div data-fhs-stage-wrap style="position:relative; z-index:10; width:100%; height:${productSize + 24}px; display:flex; align-items:center; justify-content:center; margin-top:4px;">
${indent}    <div data-fhs-stage style="position:absolute; inset:0;">${initialStageHtml}</div>
${showDots && dotsPos === 'overlay' ? `${indent}    <div data-fhs-dots-overlay ${fhsSiAttrs} style="position:absolute; bottom:6px; left:50%; transform:translateX(-50%); z-index:25; ${fhsContainerCss};"></div>\n` : ''}${indent}  </div>
${indent}  <div data-fhs-info style="position:relative; z-index:20; padding:4px 20px 24px; text-align:center;">
${indent}    <span data-fhs-badge style="display:none; margin-bottom:6px; padding:3px 10px; border-radius:9999px; background:rgba(255,255,255,0.22); font-size:10px; font-weight:700; color:#FFFFFF; text-transform:uppercase;"></span>
${indent}    <div style="position:relative; min-height:52px;">
${indent}      <div data-fhs-label-a style="will-change:transform, opacity;">
${indent}        <div data-fhs-title-a style="font-size:19px; font-weight:600; line-height:1.25; color:${sanitizeCssColor(first.titleColor, '#B5836D')}; transition:color 300ms ease;">${escapeHtml(first.title)}</div>
${indent}        <div data-fhs-price-a style="font-size:17px; font-weight:800; margin-top:2px; color:#1E293B; font-variant-numeric:tabular-nums; transition:color 300ms ease;">${escapeHtml(first.price)}</div>
${indent}      </div>
${indent}      <div data-fhs-label-b aria-hidden="true" style="position:absolute; inset:0; opacity:0; pointer-events:none; will-change:transform, opacity;">
${indent}        <div data-fhs-title-b style="font-size:19px; font-weight:600; line-height:1.25; color:${sanitizeCssColor(first.titleColor, '#B5836D')};"></div>
${indent}        <div data-fhs-price-b style="font-size:17px; font-weight:800; margin-top:2px; color:#1E293B; font-variant-numeric:tabular-nums;"></div>
${indent}      </div>
${indent}    </div>
${indent}    <div data-fhs-detail-panel style="display:none; margin-top:12px;">
${indent}      <p data-fhs-desc style="margin:0 0 10px; font-size:12px; line-height:1.5; color:rgba(255,255,255,0.92);"></p>
${indent}      <div data-fhs-variants style="display:flex; flex-wrap:wrap; align-items:center; justify-content:center; gap:6px; margin-bottom:12px;"></div>
${fhsPrimaryOn ? `${indent}      <div data-fhs-cart-actions style="display:flex; align-items:center; justify-content:center;"></div>\n` : ''}${indent}    </div>
${renderAdminCtaButtonHtml(block, first.title || 'Produk F&B', first.price || '', `${indent}    `, whatsappCenter, c.fnbSliderWhatsappNumber, 'Tanya Admin', cartCheckout, theme.accentColor)}${showDots && dotsPos === 'below' ? `${indent}    <div style="display:flex; align-items:center; justify-content:center; padding-top:12px;"><div data-fhs-dots-below ${fhsSiAttrs} style="${fhsContainerCss};"></div></div>\n` : ''}${indent}  </div>
${indent}</div>`;
    }

    case 'culinary_spin_slider': {
      const c = block.content;
      const items = c.culinarySpinItems ?? [];
      if (items.length === 0) return '';
      const first = items[0];
      const radius = isMergedSelfCarded ? 0 : Math.max(0, block.style.borderRadius ?? 24);
      const plateSize = Math.max(140, Math.min(290, c.culinaryPlateSize ?? 220));
      const imageZoom = Math.max(60, Math.min(180, c.culinaryImageZoom ?? 100));
      const spinAngle = Math.max(0, Math.min(120, c.culinarySpinAngle ?? 58));
      const blurOpacity = Math.max(10, Math.min(85, c.culinaryBlurOpacity ?? 45));
      const blurAmount = Math.max(4, Math.min(28, c.culinaryBlurAmount ?? 12));
      const hasShadow = c.culinaryDropShadow !== false;
      const cardBg = sanitizeCssColor(c.culinaryCardBg, '#FFFFFF');
      const accentColor = sanitizeCssColor(c.culinaryAccentColor, '#DC2626');
      const showHeader = c.culinaryShowHeader !== false;
      const showBackButton = showHeader && c.culinaryShowBackButton !== false;
      const showAmbientBlur = c.culinaryShowAmbientBlur !== false;
      const showInfo = c.culinaryShowInfo !== false;
      const showPrice = c.culinaryShowPrice !== false;
      const showDescription = c.culinaryShowDescription === true;
      const enableDetail = c.culinaryEnableDetail !== false;
      const showDots = c.culinaryShowDots !== false;
      const dotsPos = c.culinaryDotsPosition ?? 'below';
      const autoplay = c.culinaryAutoplay === true;
      const stageHeight = plateSize + 36;
      const safeItems = items.map((it) => ({
        id: it.id,
        title: it.title || 'Hidangan Spesial',
        price: it.price || 'Rp 0',
        subtitle: it.subtitle || '',
        description: it.description || '',
        badge: it.badge || '',
        image:
          it.image && /^(data:image\/|https?:\/\/|\/)/i.test(it.image.trim())
            ? it.image.trim()
            : '',
        imageZoom:
          typeof it.imageZoom === 'number' && Number.isFinite(it.imageZoom)
            ? Math.max(50, Math.min(250, Math.round(it.imageZoom)))
            : undefined,
        titleColor: sanitizeCssColor(it.titleColor, '#1E293B'),
        variants: it.variants || '',
        btn: buildExportItemPrimaryBtn({
          blockType: 'culinary_spin_slider',
          blockId: block.id,
          itemId: it.id,
          itemTitle: it.title || 'Hidangan Spesial',
          itemPrice: it.price || 'Rp 0',
          content: c,
          cartCheckout,
          themeAccent: accentColor,
          fallbackWaNumber: whatsappCenter?.mainPhone || c.culinaryWhatsappNumber,
        }),
      }));
      const cssPrimaryOn = safeItems.some((it) => it.btn.on);
      const cardMinH = Math.max(330, plateSize + (showInfo || cssPrimaryOn ? 160 : 110));
      const showCartBadge = showHeader && c.culinaryShowCartBadge !== false && cssPrimaryOn;
      const hasTopActionRow = showBackButton || showCartBadge;
      const safeItemsJson = escapeHtml(JSON.stringify(safeItems));
      const firstSafeImg = safeItems[0]?.image ? escapeHtml(safeItems[0].image) : '';

      const headerHtml = hasTopActionRow
        ? `${indent}  <div style="position:relative; z-index:25; display:flex; align-items:center; justify-content:space-between; padding:14px 16px 4px;">
${showBackButton ? `${indent}    <button type="button" data-css-back aria-label="Menu atau Kembali" style="width:36px; height:36px; border-radius:9999px; border:0; background:rgba(255,255,255,0.78); backdrop-filter:blur(6px); color:${accentColor}; display:flex; align-items:center; justify-content:center; cursor:pointer; box-shadow:0 4px 12px rgba(15,23,42,0.08);"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg></button>` : `${indent}    <span aria-hidden="true"></span>`}
${showCartBadge ? `${indent}    <button type="button" data-css-open-cart aria-label="Keranjang" style="position:relative; width:38px; height:38px; border-radius:9999px; border:0; background:${accentColor}; color:#FFFFFF; display:flex; align-items:center; justify-content:center; cursor:pointer; box-shadow:0 8px 18px rgba(15,23,42,0.18);"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg><span data-css-cart-badge style="display:none; position:absolute; top:-4px; right:-4px; min-width:17px; height:17px; padding:0 4px; border-radius:9999px; background:#0F172A; color:#FFFFFF; font-size:9.5px; font-weight:800; align-items:center; justify-content:center; border:2px solid #FFFFFF;">0</span></button>\n` : `${indent}    <span aria-hidden="true"></span>\n`}${indent}  </div>`
        : '';

      const ambientHtml = showAmbientBlur
        ? `${indent}  <div aria-hidden="true" style="position:absolute; ${
            isMergedSelfCarded ? 'top:-120px; left:0; right:0; bottom:0;' : 'inset:0; overflow:hidden;'
          } pointer-events:none; z-index:1;">
${indent}    <div style="position:absolute; top:${isMergedSelfCarded ? '120px' : '0px'}; left:0; right:0; bottom:0;">
${indent}      <img data-css-blur-a src="${firstSafeImg}" alt="" referrerpolicy="no-referrer" style="position:absolute; left:50%; top:26%; width:${Math.round(plateSize * 2.1)}px; height:${Math.round(plateSize * 2.1)}px; object-fit:contain; transform:translate3d(-50%,-50%,0) scale(1.02); filter:blur(${blurAmount}px) saturate(1.15); opacity:${(blurOpacity / 100).toFixed(3)}; will-change:opacity, transform;" />
${indent}      <img data-css-blur-b src="${firstSafeImg}" alt="" referrerpolicy="no-referrer" style="position:absolute; left:50%; top:26%; width:${Math.round(plateSize * 2.1)}px; height:${Math.round(plateSize * 2.1)}px; object-fit:contain; transform:translate3d(-50%,-50%,0) scale(1.02); filter:blur(${blurAmount}px) saturate(1.15); opacity:0; will-change:opacity, transform;" />
${indent}    </div>
${indent}    <div style="position:absolute; inset:0; background:linear-gradient(180deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.28) 62%, ${cardBg} 100%);"></div>
${indent}  </div>`
        : '';

      const initialStageHtml = (() => {
        const shadowCenter = hasShadow
          ? 'drop-shadow(0px 22px 24px rgba(15,23,42,0.26))'
          : 'none';
        const shadowSide = hasShadow
          ? 'drop-shadow(0px 12px 14px rgba(15,23,42,0.14))'
          : 'none';
        const ssrSlots =
          safeItems.length === 1
            ? [{ off: 0, item: safeItems[0] }]
            : [
                { off: -1, item: safeItems[safeItems.length - 1] },
                { off: 0, item: safeItems[0] },
                { off: 1, item: safeItems[1 % safeItems.length] },
              ];
        return ssrSlots
          .map(({ off, item }) => {
            const isC = off === 0;
            const slotZoom =
              typeof item.imageZoom === 'number' && Number.isFinite(item.imageZoom)
                ? Math.max(50, Math.min(250, item.imageZoom))
                : imageZoom;
            const sc = ((isC ? 1 : 0.68) * (slotZoom / 100)).toFixed(4);
            const tx = off * 188;
            const ty = isC ? 0 : 46;
            const rot = off * spinAngle;
            const op = isC ? 1 : 0.94;
            return `<div style="position:absolute; left:50%; top:50%; width:${plateSize}px; height:${plateSize}px; transform:translate3d(-50%,-50%,0) translate3d(${tx}px,${ty}px,0) rotate(${rot}deg) scale(${sc}); opacity:${op}; z-index:${isC ? 20 : 10}; display:flex; align-items:center; justify-content:center;"><img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" draggable="false" referrerpolicy="no-referrer" style="width:100%; height:100%; object-fit:contain; filter:${isC ? shadowCenter : shadowSide}; pointer-events:none;" /></div>`;
          })
          .join('');
      })();

      const firstCssBtn = safeItems[0].btn;
      const cssSecondaryHtml = renderAdminCtaButtonHtml(
        block,
        first.title || 'Hidangan Spesial',
        first.price || '',
        `${indent}    `,
        whatsappCenter,
        c.culinaryWhatsappNumber,
        'Tanya Admin',
        cartCheckout,
        accentColor
      );
      const hasBottomSection =
        showInfo ||
        showPrice ||
        showDescription ||
        cssPrimaryOn ||
        Boolean(cssSecondaryHtml) ||
        (showDots && dotsPos === 'below');

      const navArrowsHtml =
        items.length > 1
          ? `${indent}    <button type="button" data-css-prev aria-label="Menu sebelumnya" style="position:absolute; left:8px; top:50%; transform:translateY(-50%); z-index:25; width:32px; height:32px; border-radius:9999px; border:1px solid rgba(226,232,240,0.8); background:rgba(255,255,255,0.82); backdrop-filter:blur(4px); color:#334155; display:flex; align-items:center; justify-content:center; cursor:pointer; box-shadow:0 4px 12px rgba(15,23,42,0.08);"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg></button>
${indent}    <button type="button" data-css-next aria-label="Menu berikutnya" style="position:absolute; right:8px; top:50%; transform:translateY(-50%); z-index:25; width:32px; height:32px; border-radius:9999px; border:1px solid rgba(226,232,240,0.8); background:rgba(255,255,255,0.82); backdrop-filter:blur(4px); color:#334155; display:flex; align-items:center; justify-content:center; cursor:pointer; box-shadow:0 4px 12px rgba(15,23,42,0.08);"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg></button>\n`
          : '';
      const cssPrimaryAttrs = ` data-primary-label="${escapeHtml(
        firstCssBtn.label
      )}" data-primary-bg="${escapeHtml(
        firstCssBtn.bg
      )}" data-primary-fg="${escapeHtml(firstCssBtn.fg)}"`;

      const cssSi = resolveSlideIndicator(
        c.slideIndicator,
        dotsPos,
        dotsPos === 'overlay' ? '#FFFFFF' : accentColor
      );
      const cssSiAttrs = serializeSlideIndicatorAttrs(
        cssSi,
        'horizontal',
        Boolean(c.slideIndicator?.activeColor?.trim())
      );
      const cssContainerCss = buildIndicatorContainerInlineCss(cssSi, 'horizontal');

      return `${indent}<div data-culinary-spin-slider="${escapeHtml(block.id)}" data-css-items="${safeItemsJson}" data-css-size="${plateSize}" data-css-zoom="${imageZoom}" data-css-spin="${spinAngle}" data-css-blur-op="${blurOpacity}" data-css-shadow="${hasShadow ? '1' : '0'}" data-css-accent="${accentColor}" data-css-show-info="${showInfo ? '1' : '0'}" data-css-show-price="${showPrice ? '1' : '0'}" data-css-show-desc="${showDescription ? '1' : '0'}" data-css-show-cart="${cssPrimaryOn ? '1' : '0'}" data-css-detail="${enableDetail ? '1' : '0'}" data-css-autoplay="${autoplay ? '1' : '0'}" data-css-dots="${showDots ? dotsPos : 'none'}"${cssPrimaryAttrs} style="${css}; position:relative; ${
        isMergedSelfCarded ? 'overflow-x:clip; overflow-y:visible; background:transparent;' : `overflow:hidden; background:${cardBg};`
      } border-radius:${radius}px; min-height:${cardMinH}px; display:flex; flex-direction:column; justify-content:space-between; touch-action:pan-y; user-select:none; padding:0; cursor:${items.length > 1 ? 'grab' : 'default'};">
${ambientHtml}
${headerHtml}
${indent}  <div style="position:relative; z-index:15; width:100%; height:${stageHeight}px; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
${indent}    <div data-css-stage style="position:absolute; inset:0;">${initialStageHtml}</div>
${navArrowsHtml}${showDots && dotsPos === 'overlay' ? `${indent}    <div data-css-dots-overlay ${cssSiAttrs} style="position:absolute; bottom:6px; left:50%; transform:translateX(-50%); z-index:25; ${cssContainerCss};"></div>\n` : ''}${indent}  </div>
${hasBottomSection ? `${indent}  <div data-css-info style="position:relative; z-index:20; padding:4px 20px 22px; text-align:center;">
${indent}    <span data-css-badge style="display:${showInfo && first.badge ? 'inline-block' : 'none'}; margin-bottom:6px; padding:3px 10px; border-radius:9999px; background:${accentColor}1A; color:${accentColor}; font-size:10px; font-weight:700; text-transform:uppercase; letter-spacing:0.04em;">${escapeHtml(first.badge || '')}</span>
${showInfo || showPrice ? `${indent}    <div style="position:relative; min-height:${showInfo && showPrice ? 50 : 28}px;">
${indent}      <div data-css-label-a style="will-change:transform, opacity;">
${showInfo ? `${indent}        <div data-css-title-a style="font-size:19px; font-weight:700; line-height:1.25; color:${sanitizeCssColor(first.titleColor, '#1E293B')};">${escapeHtml(first.title)}</div>\n` : ''}${showPrice ? `${indent}        <div data-css-price-a style="font-size:16px; font-weight:800; margin-top:2px; color:${accentColor}; font-variant-numeric:tabular-nums;">${escapeHtml(first.price)}</div>\n` : ''}${indent}      </div>
${indent}      <div data-css-label-b aria-hidden="true" style="position:absolute; inset:0; opacity:0; pointer-events:none; will-change:transform, opacity;">
${showInfo ? `${indent}        <div data-css-title-b style="font-size:19px; font-weight:700; line-height:1.25; color:${sanitizeCssColor(first.titleColor, '#1E293B')};"></div>\n` : ''}${showPrice ? `${indent}        <div data-css-price-b style="font-size:16px; font-weight:800; margin-top:2px; color:${accentColor}; font-variant-numeric:tabular-nums;"></div>\n` : ''}${indent}      </div>
${indent}    </div>\n` : ''}${indent}    <div data-css-detail-panel style="display:${showDescription ? 'block' : 'none'}; margin-top:8px;">
${indent}      <p data-css-desc style="margin:0 0 8px; font-size:12px; line-height:1.5; color:#475569;">${escapeHtml(first.description || first.subtitle || '')}</p>
${indent}      <div data-css-variants style="display:flex; flex-wrap:wrap; align-items:center; justify-content:center; gap:6px; margin-bottom:10px;"></div>
${indent}    </div>
${cssPrimaryOn ? `${indent}    <div data-css-cart-actions style="display:flex; align-items:center; justify-content:center; margin-top:10px;"></div>\n` : ''}${cssSecondaryHtml}${showDots && dotsPos === 'below' ? `${indent}    <div style="display:flex; align-items:center; justify-content:center; padding-top:12px;"><div data-css-dots-below ${cssSiAttrs} style="${cssContainerCss};"></div></div>\n` : ''}${indent}  </div>\n` : ''}${indent}</div>`;
    }

    case 'floating_product_studio': {
      const c = block.content;
      const items = c.floatingStudioItems ?? [];
      if (items.length === 0) return '';
      const first = items[0];
      const nextPreviewItem = items.length > 1 ? items[1] : null;
      const radius = isMergedSelfCarded ? 0 : Math.max(0, block.style.borderRadius ?? 24);
      const productSize = Math.max(140, Math.min(290, c.studioProductSize ?? 224));
      const imageZoom = Math.max(60, Math.min(180, c.studioImageZoom ?? 100));
      const cornerSize = Math.max(56, Math.min(124, c.studioCornerSize ?? 86));
      const minHeight = Math.max(320, Math.min(580, c.studioMinHeight ?? 430));
      const textColor = sanitizeCssColor(c.studioTextColor, '#FFFFFF');
      const showHeader = Boolean(c.studioShowHeader);
      const showCorner = c.studioShowCornerPreview !== false && items.length > 1;
      const showInfo = c.studioShowInfo !== false;
      const showPrice = c.studioShowPrice !== false;
      const showSwatches = c.studioShowSwatches !== false && items.length > 1;
      const showDescription = Boolean(c.studioShowDescription);
      const showCartButton = c.studioShowCartButton !== false;
      const levitate = c.studioLevitateEnabled !== false;
      const groundShadow = c.studioGroundShadow !== false;
      const showDots = Boolean(c.studioShowDots);
      const dotsPos = c.studioDotsPosition ?? 'below';
      const autoplay = Boolean(c.studioAutoplay);
      const storeName = (c.studioStoreName || 'NORDIC STUDIO').trim();
      const stageHeight = Math.round(productSize + 64);

      const safeItems = items.map((it) => ({
        id: it.id,
        title: it.title || 'Produk Studio',
        price: it.price || 'Rp 0',
        subtitle: it.subtitle || '',
        description: it.description || '',
        badge: it.badge || '',
        image:
          it.image && /^(data:image\/|https?:\/\/|\/)/i.test(it.image.trim())
            ? it.image.trim()
            : '',
        imageZoom:
          typeof it.imageZoom === 'number' && Number.isFinite(it.imageZoom)
            ? Math.max(50, Math.min(250, Math.round(it.imageZoom)))
            : undefined,
        gradientFrom: sanitizeCssColor(it.gradientFrom, '#A3A8B2'),
        gradientTo: sanitizeCssColor(it.gradientTo, '#828894'),
        variants: it.variants || '',
        btn: buildExportItemPrimaryBtn({
          blockType: 'floating_product_studio',
          blockId: block.id,
          itemId: it.id,
          itemTitle: it.title || 'Produk Studio',
          itemPrice: it.price || 'Rp 0',
          content: c,
          cartCheckout,
          themeAccent: theme.accentColor || '#0F172A',
          fallbackWaNumber: whatsappCenter?.mainPhone || c.studioWhatsappNumber,
        }),
      }));
      const fpsPrimaryOn = safeItems.some((it) => it.btn.on);
      const firstFpsBtn = safeItems[0].btn;
      const safeItemsJson = escapeHtml(JSON.stringify(safeItems));
      const firstFrom = safeItems[0].gradientFrom;
      const firstTo = safeItems[0].gradientTo;
      const firstImg = escapeHtml(safeItems[0].image);
      const nextImg = nextPreviewItem ? escapeHtml(safeItems[1].image) : '';

      const headerHtml = showHeader
        ? `${indent}  <div style="position:relative; z-index:25; display:flex; align-items:center; justify-content:space-between; padding:14px 18px 2px; color:${textColor};">
${indent}    <span style="font-size:11px; font-weight:800; letter-spacing:0.14em; text-transform:uppercase; opacity:0.9;">${escapeHtml(storeName)}</span>
${fpsPrimaryOn ? `${indent}    <button type="button" data-fps-open-cart aria-label="Keranjang" style="position:relative; width:34px; height:34px; border-radius:9999px; border:1px solid rgba(255,255,255,0.28); background:rgba(255,255,255,0.14); backdrop-filter:blur(6px); color:${textColor}; display:flex; align-items:center; justify-content:center; cursor:pointer;"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg><span data-fps-cart-badge style="display:none; position:absolute; top:-4px; right:-4px; min-width:16px; height:16px; padding:0 4px; border-radius:9999px; background:#FFFFFF; color:#0F172A; font-size:9.5px; font-weight:800; align-items:center; justify-content:center;">0</span></button>\n` : ''}${indent}  </div>`
        : '';

      const cornerHtml = showCorner
        ? `${indent}    <button type="button" data-fps-corner aria-label="Produk berikutnya" style="position:absolute; right:10px; bottom:10px; z-index:24; width:${cornerSize}px; height:${Math.round(cornerSize * 1.15)}px; border:0; padding:0; background:transparent; cursor:pointer; display:flex; flex-direction:column; align-items:center; justify-content:center; transition:transform 260ms cubic-bezier(0.22,1,0.36,1);">
${indent}      <img data-fps-corner-img src="${nextImg}" alt="Produk berikutnya" draggable="false" referrerpolicy="no-referrer" style="width:${cornerSize}px; height:${cornerSize}px; object-fit:contain; filter:drop-shadow(0 8px 12px rgba(0,0,0,0.24)); pointer-events:none;${levitate ? ' animation:fpsLevitate 3.4s ease-in-out 0.6s infinite;' : ''}" />
${groundShadow ? `${indent}      <span aria-hidden="true" style="width:${Math.round(cornerSize * 0.56)}px; height:${Math.max(5, Math.round(cornerSize * 0.11))}px; border-radius:9999px; margin-top:4px; background:radial-gradient(ellipse at center, rgba(0,0,0,0.44) 0%, rgba(0,0,0,0.16) 54%, rgba(0,0,0,0) 76%); filter:blur(2px);${levitate ? ' animation:fpsShadowPulse 3.4s ease-in-out 0.6s infinite;' : ''}"></span>\n` : ''}${indent}    </button>`
        : '';

      const firstHeroZoom =
        typeof first.imageZoom === 'number' && Number.isFinite(first.imageZoom)
          ? Math.max(50, Math.min(250, first.imageZoom))
          : imageZoom;
      const ssrHeroHtml = `<div style="position:absolute; left:50%; top:46%; width:${productSize}px; height:${productSize + 24}px; transform:translate3d(-50%,-50%,0) scale(${(firstHeroZoom / 100).toFixed(4)}); z-index:20; display:flex; flex-direction:column; align-items:center; justify-content:center;"><img src="${firstImg}" alt="${escapeHtml(first.title)}" draggable="false" referrerpolicy="no-referrer" style="width:${productSize}px; height:${productSize}px; object-fit:contain; filter:drop-shadow(0 18px 22px rgba(0,0,0,0.22)); pointer-events:none;${levitate ? ' animation:fpsLevitate 3.4s ease-in-out infinite;' : ''}" />${groundShadow ? `<span aria-hidden="true" style="width:${Math.round(productSize * 0.58)}px; height:${Math.max(10, Math.round(productSize * 0.08))}px; border-radius:9999px; margin-top:12px; background:radial-gradient(ellipse at center, rgba(0,0,0,0.48) 0%, rgba(0,0,0,0.18) 54%, rgba(0,0,0,0) 76%); filter:blur(3px);${levitate ? ' animation:fpsShadowPulse 3.4s ease-in-out infinite;' : ''}"></span>` : ''}</div>`;

      const hiddenSubLayers = new Set(c.hiddenSubLayers ?? []);
      const adminCtaHtml = !hiddenSubLayers.has('fps_admin_cta')
        ? renderAdminCtaButtonHtml(
            block,
            first.title || 'Produk Studio',
            first.price || '',
            `${indent}    `,
            whatsappCenter,
            c.studioWhatsappNumber,
            'Konsultasi',
            cartCheckout,
            theme.accentColor
          )
        : '';

      const studioTopSlotFlow = (c.topSlotBlocks ?? []).filter(
        (ch) => !ch.content?.freePosition?.enabled
      );
      const studioTopSlotHtml =
        studioTopSlotFlow.length > 0
          ? (() => {
              const inner = studioTopSlotFlow
                .map((ch) =>
                  renderBlockHtml(ch, theme, advance, indent + '    ', textColor, whatsappCenter, false, cartCheckout)
                )
                .filter(Boolean)
                .join('\n');
              if (!inner) return '';
              return `${indent}  <div data-fps-top-slot="1" style="position:relative; z-index:24; padding:10px 18px 2px; display:flex; flex-direction:column; gap:6px; text-align:left;">\n${inner}\n${indent}  </div>\n`;
            })()
          : '';

      const studioItemExtrasHtml = items
        .map((it, idx) => {
          const itemFlow = (it.extraBlocks ?? []).filter(
            (ch) => !ch.content?.freePosition?.enabled
          );
          if (itemFlow.length === 0) return '';
          const inner = itemFlow
            .map((ch) =>
              renderBlockHtml(ch, theme, advance, indent + '      ', textColor, whatsappCenter, false, cartCheckout)
            )
            .filter(Boolean)
            .join('\n');
          if (!inner) return '';
          return `${indent}    <div data-fps-item-extras="${escapeHtml(it.id)}" style="display:${idx === 0 ? 'flex' : 'none'}; flex-direction:column; gap:6px; margin-bottom:10px; text-align:left;">\n${inner}\n${indent}    </div>\n`;
        })
        .filter(Boolean)
        .join('');

      const hasBottomSection =
        Boolean(studioItemExtrasHtml) ||
        showInfo ||
        showPrice ||
        showSwatches ||
        showDescription ||
        fpsPrimaryOn ||
        Boolean(adminCtaHtml) ||
        (showDots && dotsPos === 'below');
      const fpsPrimaryAttrs = ` data-primary-label="${escapeHtml(
        firstFpsBtn.label
      )}" data-primary-bg="${escapeHtml(
        firstFpsBtn.bg
      )}" data-primary-fg="${escapeHtml(firstFpsBtn.fg)}"`;

      const fpsSi = resolveSlideIndicator(c.slideIndicator, dotsPos, '#FFFFFF');
      const fpsSiAttrs = serializeSlideIndicatorAttrs(
        fpsSi,
        'horizontal',
        Boolean(c.slideIndicator?.activeColor?.trim())
      );
      const fpsContainerCss = buildIndicatorContainerInlineCss(fpsSi, 'horizontal');

      return `${indent}<div data-floating-product-studio="${escapeHtml(block.id)}" data-fps-items="${safeItemsJson}" data-fps-size="${productSize}" data-fps-zoom="${imageZoom}" data-fps-corner-size="${cornerSize}" data-fps-text="${textColor}" data-fps-levitate="${levitate ? '1' : '0'}" data-fps-shadow="${groundShadow ? '1' : '0'}" data-fps-show-info="${showInfo ? '1' : '0'}" data-fps-show-price="${showPrice ? '1' : '0'}" data-fps-show-swatches="${showSwatches ? '1' : '0'}" data-fps-show-desc="${showDescription ? '1' : '0'}" data-fps-show-cart="${fpsPrimaryOn ? '1' : '0'}" data-fps-autoplay="${autoplay ? '1' : '0'}" data-fps-dots="${showDots ? dotsPos : 'none'}"${fpsPrimaryAttrs} style="${css}; position:relative; overflow:hidden; background:${isMergedSelfCarded ? 'transparent' : `radial-gradient(circle at 50% 42%, ${firstFrom} 0%, ${firstTo} 78%)`}; border-radius:${radius}px; min-height:${minHeight}px; display:flex; flex-direction:column; justify-content:space-between; touch-action:pan-y; user-select:none; padding:0; cursor:${items.length > 1 ? 'grab' : 'default'};">
${indent}  <div aria-hidden="true" style="position:absolute; inset:0; pointer-events:none; background:radial-gradient(circle at 50% 34%, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 58%); z-index:1;"></div>
${headerHtml}
${studioTopSlotHtml}${indent}  <div style="position:relative; z-index:15; width:100%; height:${stageHeight}px; flex:1 1 auto; min-height:${stageHeight}px; display:flex; align-items:center; justify-content:center;">
${indent}    <div data-fps-stage style="position:absolute; inset:0;">${ssrHeroHtml}</div>
${cornerHtml}
${showDots && dotsPos === 'overlay' ? `${indent}    <div data-fps-dots-overlay ${fpsSiAttrs} style="position:absolute; bottom:10px; left:50%; transform:translateX(-50%); z-index:25; ${fpsContainerCss};"></div>\n` : ''}${indent}  </div>
${hasBottomSection ? `${indent}  <div data-fps-info style="position:relative; z-index:20; padding:0 20px 20px; text-align:center; color:${textColor};">
${studioItemExtrasHtml}${showSwatches ? `${indent}    <div data-fps-swatches style="display:flex; align-items:center; justify-content:center; gap:8px; margin-bottom:10px;"></div>\n` : ''}${indent}    <span data-fps-badge style="display:${showInfo && first.badge ? 'inline-block' : 'none'}; margin-bottom:5px; padding:2px 10px; border-radius:9999px; background:rgba(255,255,255,0.2); backdrop-filter:blur(4px); font-size:9.5px; font-weight:700; text-transform:uppercase; letter-spacing:0.06em;">${escapeHtml(first.badge || '')}</span>
${showInfo || showPrice ? `${indent}    <div style="position:relative; min-height:${showInfo && showPrice ? 48 : 26}px;">
${indent}      <div data-fps-label-a style="will-change:transform, opacity;">
${showInfo ? `${indent}        <div data-fps-title-a style="font-size:18px; font-weight:700; line-height:1.25;">${escapeHtml(first.title)}</div>\n` : ''}${showPrice ? `${indent}        <div data-fps-price-a style="font-size:15px; font-weight:800; margin-top:2px; opacity:0.94; font-variant-numeric:tabular-nums;">${escapeHtml(first.price)}</div>\n` : ''}${indent}      </div>
${indent}      <div data-fps-label-b aria-hidden="true" style="position:absolute; inset:0; opacity:0; pointer-events:none; will-change:transform, opacity;">
${showInfo ? `${indent}        <div data-fps-title-b style="font-size:18px; font-weight:700; line-height:1.25;"></div>\n` : ''}${showPrice ? `${indent}        <div data-fps-price-b style="font-size:15px; font-weight:800; margin-top:2px; opacity:0.94; font-variant-numeric:tabular-nums;"></div>\n` : ''}${indent}      </div>
${indent}    </div>\n` : ''}${showDescription ? `${indent}    <p data-fps-desc style="margin:6px auto 8px; max-width:290px; font-size:12px; line-height:1.45; opacity:0.88;">${escapeHtml(first.description || first.subtitle || '')}</p>
${indent}    <div data-fps-variants style="display:flex; flex-wrap:wrap; align-items:center; justify-content:center; gap:6px; margin-bottom:10px;"></div>\n` : ''}${fpsPrimaryOn ? `${indent}    <div data-fps-cart-actions style="display:flex; align-items:center; justify-content:center; margin-top:10px;"></div>\n` : ''}${adminCtaHtml}${showDots && dotsPos === 'below' ? `${indent}    <div style="display:flex; align-items:center; justify-content:center; padding-top:12px;"><div data-fps-dots-below ${fpsSiAttrs} style="${fpsContainerCss};"></div></div>\n` : ''}${indent}  </div>\n` : ''}${indent}</div>`;
    }

    case 'interactive_box_showcase': {
      const c = block.content;
      const items = c.boxShowcaseItems ?? [];
      if (items.length === 0) return '';
      const first = items[0];
      const radius = isMergedSelfCarded ? 0 : Math.max(0, block.style.borderRadius ?? 24);
      const slideMode = c.boxShowcaseSlideMode === 'auto' ? 'auto' : 'manual';
      const intervalMs = Math.round(
        Math.max(1.4, Math.min(8, c.boxShowcaseAutoIntervalSec ?? 2.5)) * 1000
      );
      const boxColor = sanitizeCssColor(c.boxShowcaseColor, '#F46A1F');
      const bgColor = sanitizeCssColor(c.boxShowcaseBgColor, '#F4F4F6');
      const brandLabel = (c.boxShowcaseBrandLabel ?? '').trim();
      const showRating = c.boxShowcaseShowRating !== false;
      const showFavorite = c.boxShowcaseShowFavorite !== false;
      const safeItems = items.map((it) => ({
        id: it.id,
        title: it.title || 'Produk',
        category: it.category || '',
        price: it.price || '',
        rating: it.rating || '',
        image:
          it.image && /^(data:image\/|https?:\/\/|\/)/i.test(it.image.trim())
            ? it.image.trim()
            : '',
        lidLogoImage:
          it.lidLogoImage && /^(data:image\/|https?:\/\/|\/)/i.test(it.lidLogoImage.trim())
            ? it.lidLogoImage.trim()
            : '',
        lidLogoSize:
          typeof it.lidLogoSize === 'number' && Number.isFinite(it.lidLogoSize)
            ? Math.max(10, Math.min(100, Math.round(it.lidLogoSize)))
            : undefined,
        lidLogoPadding:
          typeof it.lidLogoPadding === 'number' && Number.isFinite(it.lidLogoPadding)
            ? Math.max(0, Math.min(48, Math.round(it.lidLogoPadding)))
            : undefined,
        lidLogoFit: it.lidLogoFit === 'cover' || it.lidLogoFit === 'contain' ? it.lidLogoFit : undefined,
        boxColorOverride: it.boxColorOverride
          ? sanitizeCssColor(it.boxColorOverride, boxColor)
          : '',
        btn: buildExportItemPrimaryBtn({
          blockType: 'interactive_box_showcase',
          blockId: block.id,
          itemId: it.id,
          itemTitle: it.title || 'Produk',
          itemPrice: it.price || '',
          content: c,
          cartCheckout,
          themeAccent: boxColor,
          fallbackWaNumber: whatsappCenter?.mainPhone || c.boxShowcaseWhatsappNumber,
          iconSize: 16,
        }),
      }));
      const showCart = safeItems.some((it) => it.btn.on);
      const firstIbsBtn = safeItems[0].btn;
      const ibsBtnSizeCss = firstIbsBtn.iconOnly
        ? firstIbsBtn.px !== null || firstIbsBtn.py !== null
          ? `padding:${firstIbsBtn.py ?? 12}px ${firstIbsBtn.px ?? 12}px;`
          : 'width:48px; height:48px; padding:0;'
        : `padding:${firstIbsBtn.py ?? 10}px ${firstIbsBtn.px ?? 18}px;`;
      const ibsBtnInner = `${firstIbsBtn.iconSvg}${
        firstIbsBtn.iconOnly ? '' : `<span data-ibs-bag-label>${escapeHtml(firstIbsBtn.label)}</span>`
      }`;
      const ibsBtnCommonStyle = `position:relative; ${ibsBtnSizeCss} border-radius:9999px; border:0; background:${firstIbsBtn.bg}; color:${firstIbsBtn.fg}; box-shadow:0 8px 20px rgba(20,22,28,0.28); display:${
        firstIbsBtn.on ? 'inline-flex' : 'none'
      }; align-items:center; justify-content:center; gap:6px; font-size:12px; font-weight:700; font-family:inherit; cursor:pointer; transition:transform 150ms ease; text-decoration:none;`;
      const ibsBagControlHtml = showCart
        ? firstIbsBtn.dest === 'direct_wa' && firstIbsBtn.waHref
          ? `<a data-ibs-bag href="${escapeHtml(firstIbsBtn.waHref)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(
              firstIbsBtn.label
            )}" style="${ibsBtnCommonStyle}">${ibsBtnInner}</a>`
          : `<button type="button" data-ibs-bag data-fnb-add="${escapeHtml(block.id)}::${escapeHtml(
              first.id
            )}" data-fnb-keep-visible="1" data-add-display="inline-flex" aria-label="${escapeHtml(
              firstIbsBtn.label
            )}" style="${ibsBtnCommonStyle}">${ibsBtnInner}<span data-ibs-bag-badge data-fnb-badge="${escapeHtml(
              block.id
            )}::${escapeHtml(
              first.id
            )}" style="display:none; position:absolute; top:-4px; right:-4px; min-width:18px; height:18px; padding:0 4px; border-radius:9999px; background:#059669; color:#FFFFFF; font-size:10px; font-weight:800; align-items:center; justify-content:center; box-shadow:0 2px 6px rgba(0,0,0,0.25);">0</span></button>`
        : '';
      const safeItemsJson = escapeHtml(JSON.stringify(safeItems));
      const headerHtml = brandLabel
        ? `${indent}  <div style="position:relative; z-index:20; display:flex; align-items:center; justify-content:space-between; padding:0 16px 4px;">
${indent}    <button type="button" data-ibs-prev aria-label="Box sebelumnya" style="width:32px; height:32px; border-radius:9999px; border:0; background:transparent; color:#3A3D45; display:flex; align-items:center; justify-content:center; cursor:pointer;"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg></button>
${indent}    <div style="display:flex; align-items:center; justify-content:center; min-width:0; padding:0 8px;"><span style="font-size:11px; font-weight:800; letter-spacing:0.18em; text-transform:uppercase; color:#1D1F24; max-width:170px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(brandLabel)}</span></div>
${indent}    <button type="button" data-ibs-next aria-label="Box berikutnya" style="width:32px; height:32px; border-radius:9999px; border:0; background:transparent; color:rgba(58,61,69,0.45); display:flex; align-items:center; justify-content:center; cursor:pointer;"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg></button>
${indent}  </div>\n`
        : '';
      const actionsRowHtml =
        showRating || showCart || showFavorite
          ? `${indent}  <div style="position:relative; z-index:20; display:flex; align-items:center; justify-content:space-between; padding:4px 24px 0;">
${indent}    <div style="width:48px; display:flex; align-items:center; justify-content:flex-start;">${showRating ? `<div data-ibs-rating style="display:${first.rating ? 'inline-flex' : 'none'}; align-items:center; gap:4px; padding:4px 8px; border-radius:9999px; background:#FFFFFF; box-shadow:0 3px 10px rgba(15,23,42,0.08); border:1px solid rgba(0,0,0,0.04); font-size:10.5px; font-weight:700; color:#252830; font-variant-numeric:tabular-nums;"><span data-ibs-rating-val>${escapeHtml(first.rating || '')}</span><svg viewBox="0 0 24 24" width="10" height="10" fill="#252830" stroke="#252830" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg></div>` : ''}</div>
${indent}    <div data-ibs-bag-wrap style="display:flex; align-items:center; justify-content:center;">${ibsBagControlHtml}</div>
${indent}    <div style="width:48px; display:flex; align-items:center; justify-content:flex-end;">${showFavorite ? `<button type="button" data-ibs-fav aria-label="Simpan favorit" style="width:36px; height:36px; border-radius:9999px; border:1px solid rgba(0,0,0,0.04); background:#FFFFFF; color:#8B919C; box-shadow:0 3px 10px rgba(15,23,42,0.08); display:flex; align-items:center; justify-content:center; cursor:pointer; transition:all 150ms ease;"><svg data-ibs-fav-icon viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg></button>` : ''}</div>
${indent}  </div>\n`
          : '';
      const adminCtaHtml = renderAdminCtaButtonHtml(
        block,
        first.title || 'Produk',
        first.price || '',
        `${indent}  `,
        whatsappCenter,
        c.boxShowcaseWhatsappNumber,
        'Tanya Admin',
        cartCheckout,
        boxColor
      );

      const boxWAttr =
        typeof c.boxShowcaseBoxWidth === 'number' && Number.isFinite(c.boxShowcaseBoxWidth)
          ? ` data-ibs-box-w="${Math.max(100, Math.min(260, Math.round(c.boxShowcaseBoxWidth)))}"`
          : '';
      const boxHAttr =
        typeof c.boxShowcaseBoxHeight === 'number' && Number.isFinite(c.boxShowcaseBoxHeight)
          ? ` data-ibs-box-h="${Math.max(70, Math.min(240, Math.round(c.boxShowcaseBoxHeight)))}"`
          : '';
      const cardGapAttr =
        typeof c.boxShowcaseCardGap === 'number' && Number.isFinite(c.boxShowcaseCardGap)
          ? ` data-ibs-card-gap="${Math.max(8, Math.min(220, Math.round(c.boxShowcaseCardGap)))}"`
          : '';
      const imgScaleVal = Math.max(40, Math.min(180, Math.round(c.boxShowcaseImageScale ?? 100)));
      const globalLidLogoRaw = (c.boxShowcaseLidLogoImage || '').trim();
      const globalLidLogoSafe = /^(data:image\/|https?:\/\/|\/)/i.test(globalLidLogoRaw)
        ? globalLidLogoRaw
        : '';
      const globalLidLogoAttr = globalLidLogoSafe
        ? ` data-ibs-lid-logo="${escapeHtml(globalLidLogoSafe)}"`
        : '';
      const globalLidSizeVal = Math.max(10, Math.min(100, Math.round(c.boxShowcaseLidLogoSize ?? 44)));
      const globalLidPadVal = Math.max(0, Math.min(48, Math.round(c.boxShowcaseLidLogoPadding ?? 12)));
      const globalLidFitVal = c.boxShowcaseLidLogoFit === 'cover' ? 'cover' : 'contain';

      return `${indent}<div data-interactive-box-showcase="${escapeHtml(block.id)}" data-ibs-items="${safeItemsJson}" data-ibs-mode="${slideMode}" data-ibs-interval="${intervalMs}" data-ibs-color="${escapeHtml(boxColor)}"${boxWAttr}${boxHAttr}${cardGapAttr} data-ibs-img-scale="${imgScaleVal}"${globalLidLogoAttr} data-ibs-lid-logo-size="${globalLidSizeVal}" data-ibs-lid-logo-pad="${globalLidPadVal}" data-ibs-lid-logo-fit="${globalLidFitVal}" style="${css}; position:relative; overflow:hidden; background:linear-gradient(180deg, ${bgColor} 0%, #FFFFFF 100%); border-radius:${radius}px; padding:14px 0 18px; display:flex; flex-direction:column; justify-content:space-between; user-select:none;">
${headerHtml}${indent}  <div data-ibs-stage style="position:relative; width:100%; height:268px; overflow:hidden; touch-action:pan-y; perspective:1050px; perspective-origin:50% 62%; cursor:${items.length > 1 ? 'grab' : 'default'};"></div>
${indent}  <div data-ibs-info style="padding:4px 24px 12px; text-align:center; min-height:78px; display:flex; flex-direction:column; align-items:center; justify-content:center; will-change:transform, opacity;">
${indent}    <div data-ibs-cat style="font-size:9.5px; font-weight:600; letter-spacing:0.12em; text-transform:uppercase; color:#9AA0AA; margin-bottom:4px;">${escapeHtml(first.category || '')}</div>
${indent}    <div data-ibs-title style="font-size:14.5px; font-weight:600; color:#23262D; line-height:1.35; max-width:210px;">${escapeHtml(first.title || 'Produk')}</div>
${indent}    <div data-ibs-price style="font-size:18px; font-weight:800; color:#14161B; font-variant-numeric:tabular-nums; margin-top:6px;">${escapeHtml(first.price || '')}</div>
${indent}  </div>
${actionsRowHtml}${adminCtaHtml}${indent}</div>`;
    }

    case 'orbit_menu_showcase': {
      const c = block.content;
      const items = c.orbitMenuItems ?? [];
      if (items.length === 0) return '';
      const first = items[0];
      const radius = isMergedSelfCarded ? 0 : Math.max(0, block.style.borderRadius ?? 24);
      const backdropColor = sanitizeCssColor(c.orbitMenuBackdropColor, '#FBEAE0');
      const surfaceColor = sanitizeCssColor(c.orbitMenuSurfaceColor, '#FFFFFF');
      const trackColor = sanitizeCssColor(c.orbitMenuTrackColor, '#B8A398');
      const arrowColor = sanitizeCssColor(c.orbitMenuArrowColor, '#E16B8C');
      const accentColor = sanitizeCssColor(c.orbitMenuAccentColor, arrowColor);
      const heroSize = Math.max(120, Math.min(230, Math.round(c.orbitMenuHeroSize ?? 176)));
      const thumbSize = Math.max(34, Math.min(78, Math.round(c.orbitMenuThumbSize ?? 54)));
      const displayMode = c.orbitMenuDisplayMode === 'full_orbit' ? 'full_orbit' : 'screen_priority';
      const visibleSlots =
        c.orbitMenuVisibleSlots === 3 ||
        c.orbitMenuVisibleSlots === 4 ||
        c.orbitMenuVisibleSlots === 5
          ? String(c.orbitMenuVisibleSlots)
          : 'auto';
      const showTrack = c.orbitMenuShowTrack !== false;
      const showInfo = c.orbitMenuShowInfo !== false;
      const showPrice = c.orbitMenuShowPrice !== false;
      const showDescription = c.orbitMenuShowDescription !== false;
      const autoplay = Boolean(c.orbitMenuAutoplay);
      const autoplayMs = Math.round(
        Math.max(1.8, Math.min(10, c.orbitMenuAutoplaySec ?? 3.5)) * 1000
      );

      const safeItems = items.map((it) => ({
        id: it.id,
        title: it.title || 'Menu Pilihan',
        category: it.category || '',
        badge: it.badge || '',
        price: it.price || '',
        description: it.description || '',
        variants: it.variants || '',
        accentColor: it.accentColor ? sanitizeCssColor(it.accentColor, accentColor) : '',
        image:
          it.image && /^(data:image\/|https?:\/\/|\/)/i.test(it.image.trim())
            ? it.image.trim()
            : '',
        btn: buildExportItemPrimaryBtn({
          blockType: 'orbit_menu_showcase',
          blockId: block.id,
          itemId: it.id,
          itemTitle: it.title || 'Menu Pilihan',
          itemPrice: it.price || '',
          content: c,
          cartCheckout,
          themeAccent: it.accentColor ? sanitizeCssColor(it.accentColor, accentColor) : accentColor,
          fallbackWaNumber: whatsappCenter?.mainPhone || c.orbitMenuWhatsappNumber,
        }),
      }));
      const safeItemsJson = escapeHtml(JSON.stringify(safeItems));
      const omsPrimaryOn = safeItems.some((it) => it.btn.on);
      const firstOmsBtn = safeItems[0].btn;
      const omsSecondaryHtml = renderAdminCtaButtonHtml(
        block,
        first.title || 'Menu Pilihan',
        first.price || '',
        `${indent}    `,
        whatsappCenter,
        c.orbitMenuWhatsappNumber,
        'Tanya Admin',
        cartCheckout,
        accentColor
      );
      const omsPrimaryAttrs = ` data-primary-label="${escapeHtml(
        firstOmsBtn.label
      )}" data-primary-bg="${escapeHtml(
        firstOmsBtn.bg
      )}" data-primary-fg="${escapeHtml(firstOmsBtn.fg)}"${
        firstOmsBtn.px !== null
          ? ` data-primary-px="${firstOmsBtn.px}"`
          : ''
      }${
        firstOmsBtn.py !== null
          ? ` data-primary-py="${firstOmsBtn.py}"`
          : ''
      }`;

      const hasBottomSection =
        showInfo || showPrice || showDescription || omsPrimaryOn || Boolean(omsSecondaryHtml);
      const firstBadgeText = (first.badge || first.category || '').trim();
      const firstImg = safeItems[0]?.image || '';

      return `${indent}<div data-orbit-menu-showcase="${escapeHtml(block.id)}" data-oms-items="${safeItemsJson}" data-oms-backdrop="${escapeHtml(backdropColor)}" data-oms-surface="${escapeHtml(surfaceColor)}" data-oms-track="${escapeHtml(trackColor)}" data-oms-arrow="${escapeHtml(arrowColor)}" data-oms-accent="${escapeHtml(accentColor)}" data-oms-hero-size="${heroSize}" data-oms-thumb-size="${thumbSize}" data-oms-display-mode="${displayMode}" data-oms-visible-slots="${visibleSlots}" data-oms-show-track="${showTrack ? '1' : '0'}" data-oms-show-info="${showInfo ? '1' : '0'}" data-oms-show-price="${showPrice ? '1' : '0'}" data-oms-show-desc="${showDescription ? '1' : '0'}" data-oms-show-cart="${omsPrimaryOn ? '1' : '0'}" data-oms-autoplay="${autoplay ? '1' : '0'}" data-oms-interval="${autoplayMs}"${omsPrimaryAttrs} style="${css}; position:relative; overflow:hidden; background:${isMergedSelfCarded ? 'transparent' : surfaceColor}; border-radius:${radius}px; user-select:none; padding:0;">
${indent}  <div data-oms-stage style="position:relative; width:100%; height:316px; overflow:hidden; touch-action:pan-y; background:${backdropColor};">
${firstImg ? `${indent}    <img src="${escapeHtml(firstImg)}" alt="${escapeHtml(first.title || 'Menu')}" referrerpolicy="no-referrer" style="position:absolute; left:50%; bottom:12px; width:${heroSize}px; height:${heroSize}px; margin-left:${-Math.round(heroSize / 2)}px; object-fit:contain; border-radius:9999px; filter:drop-shadow(0 14px 20px rgba(30,22,18,0.2)); z-index:12; pointer-events:none;" />\n` : ''}${indent}  </div>
${hasBottomSection ? `${indent}  <div data-oms-info-wrap style="position:relative; z-index:14; background:${surfaceColor}; padding:8px 20px 22px; text-align:center; display:flex; flex-direction:column; align-items:center;">
${indent}    <div style="display:flex; flex-direction:column; align-items:center; max-width:270px;">
${showInfo ? `${indent}      <span data-oms-badge style="display:${firstBadgeText ? 'inline-block' : 'none'}; font-size:10px; font-weight:700; text-transform:uppercase; letter-spacing:0.14em; color:${accentColor}; margin-bottom:4px;">${escapeHtml(firstBadgeText)}</span>
${indent}      <div data-oms-title style="font-size:16.5px; font-weight:700; color:#1E2430; line-height:1.3;">${escapeHtml(first.title || 'Menu Pilihan')}</div>\n` : ''}${showPrice ? `${indent}      <div data-oms-price style="display:${first.price ? 'block' : 'none'}; margin-top:4px; font-size:16px; font-weight:800; color:#111827; font-variant-numeric:tabular-nums;">${escapeHtml(first.price || '')}</div>\n` : ''}${showDescription ? `${indent}      <p data-oms-desc style="display:${first.description ? 'block' : 'none'}; margin:6px 0 0; font-size:12px; color:#64748B; line-height:1.5;">${escapeHtml(first.description || '')}</p>\n` : ''}${indent}    </div>
${indent}    <div data-oms-variants style="display:none; flex-wrap:wrap; align-items:center; justify-content:center; gap:6px; margin-top:12px;"></div>
${omsPrimaryOn ? `${indent}    <div data-oms-cart-actions style="display:flex; align-items:center; justify-content:center; width:100%;${firstOmsBtn.px !== null ? '' : ' max-width:230px;'} margin-top:14px;"></div>\n` : ''}${omsSecondaryHtml}${indent}  </div>\n` : ''}${indent}</div>`;
    }

    case 'product_box_reveal': {
      const c = block.content;
      const items = c.boxRevealItems ?? [];
      if (items.length === 0) return '';
      const defaultBoxColor = sanitizeCssColor(c.boxRevealColor, '#5C3626');
      const stageBg = sanitizeCssColor(c.boxRevealBgColor, '#EFEFEF');
      const radius = isMergedSelfCarded ? 0 : Math.max(12, block.style.borderRadius || 24);
      const cartButtonBg = sanitizeCssColor(c.boxRevealFloatingCartBg, '#8E6D5B');
      const showDots = c.boxRevealShowDots !== false;
      const dotsPos = c.boxRevealDotsPosition || 'right';
      const verticalSwipe = c.boxRevealVerticalSwipeEnabled !== false;
      const slideMode = c.boxRevealSlideMode === 'auto' ? 'auto' : 'manual';
      const autoMs = Math.round(
        Math.max(2, Math.min(10, c.boxRevealAutoIntervalSec ?? 4)) * 1000
      );
      const zoomEnabled = c.boxRevealZoomEffectEnabled !== false;
      const zoomStart = Math.max(50, Math.min(180, Math.round(c.boxRevealProductZoomStart ?? 118)));
      const zoomEnd = Math.max(40, Math.min(160, Math.round(c.boxRevealProductZoomEnd ?? 100)));
      const boxSize = Math.max(140, Math.min(300, Math.round(c.boxRevealBoxSize ?? 220)));
      const borderThick = Math.max(1, Math.min(36, Math.round(c.boxRevealBorderThickness ?? 18)));
      const defaultBoxShape: 'square' | 'rounded' | 'circle' =
        c.boxRevealBoxShape === 'circle' || c.boxRevealBoxShape === 'rounded'
          ? c.boxRevealBoxShape
          : 'square';
      const boxCornerRadius = Math.max(0, Math.min(90, Math.round(c.boxRevealBoxCornerRadius ?? 24)));
      const lidOpenStyle: 'hinge_top' | 'hinge_left' | 'hinge_right' | 'lift' | 'spin_lift' =
        c.boxRevealLidOpenStyle === 'hinge_left' ||
        c.boxRevealLidOpenStyle === 'hinge_right' ||
        c.boxRevealLidOpenStyle === 'lift' ||
        c.boxRevealLidOpenStyle === 'spin_lift'
          ? c.boxRevealLidOpenStyle
          : 'hinge_top';
      const innerRimAccent = Boolean(c.boxRevealInnerRimAccent);
      const innerRimColor = sanitizeCssColor(c.boxRevealInnerRimColor, '#D4AF37');
      const shadowIntensity = Math.max(0, Math.min(100, Math.round(c.boxRevealShadowIntensity ?? 100)));
      const shadowFactor = shadowIntensity / 100;
      const globalLidLogo = (c.boxRevealLidLogoImage || '').trim();
      const globalLidSize = Math.max(10, Math.min(100, Math.round(c.boxRevealLidLogoSize ?? 44)));
      const globalLidPad = Math.max(0, Math.min(48, Math.round(c.boxRevealLidLogoPadding ?? 12)));
      const globalLidFit: 'contain' | 'cover' =
        c.boxRevealLidLogoFit === 'cover' ? 'cover' : 'contain';
      const transEffect = c.boxRevealTransitionEffect || 'slide_vertical';
      const transMs = Math.max(220, Math.min(1400, Math.round(c.boxRevealTransitionDurationMs ?? 520)));
      const first = items[0];
      const firstBoxColor = sanitizeCssColor(first.boxColorOverride, defaultBoxColor);
      const firstBoxShape: 'square' | 'rounded' | 'circle' =
        first.boxShapeOverride === 'square' ||
        first.boxShapeOverride === 'rounded' ||
        first.boxShapeOverride === 'circle'
          ? first.boxShapeOverride
          : defaultBoxShape;
      const isFirstCircle = firstBoxShape === 'circle';
      const outerRadiusCss = isFirstCircle
        ? '50%'
        : firstBoxShape === 'rounded'
        ? `${boxCornerRadius}px`
        : '7px';
      const cavityRadiusCss = isFirstCircle
        ? '50%'
        : firstBoxShape === 'rounded'
        ? `${Math.max(2, boxCornerRadius - Math.round(borderThick * 0.65))}px`
        : borderThick <= 4
        ? '5px'
        : '3px';
      const grooveRadiusCss = isFirstCircle
        ? '50%'
        : firstBoxShape === 'rounded'
        ? `${Math.max(2, boxCornerRadius - 6)}px`
        : '4px';
      const lidOriginCss =
        lidOpenStyle === 'hinge_left'
          ? '0% 50%'
          : lidOpenStyle === 'hinge_right'
          ? '100% 50%'
          : lidOpenStyle === 'lift' || lidOpenStyle === 'spin_lift'
          ? '50% 50%'
          : '50% 0%';
      const lidClosedTransformCss =
        lidOpenStyle === 'hinge_left' || lidOpenStyle === 'hinge_right'
          ? 'rotateY(0deg) translateX(0px)'
          : lidOpenStyle === 'lift'
          ? 'translateY(0px) scale(1)'
          : lidOpenStyle === 'spin_lift'
          ? 'translateY(0px) rotate(0deg) scale(1)'
          : 'rotateX(0deg) translateY(0px)';
      const firstLidLogo = (first.lidLogoImage || globalLidLogo).trim();
      const firstLidSize = Math.max(
        10,
        Math.min(100, Math.round(first.lidLogoSize ?? globalLidSize))
      );
      const firstLidPad = Math.max(
        0,
        Math.min(48, Math.round(first.lidLogoPadding ?? globalLidPad))
      );
      const firstLidFit: 'contain' | 'cover' =
        first.lidLogoFit === 'cover' || first.lidLogoFit === 'contain'
          ? first.lidLogoFit
          : globalLidFit;
      const firstVariants = (first.variants || '')
        .split(/[,|\n]+/)
        .map((s) => s.trim())
        .filter(Boolean);

      const parseHexRgb = (hex: string) => {
        const clean = hex.trim().replace('#', '');
        if (/^[0-9a-fA-F]{3}$/.test(clean)) {
          return {
            r: parseInt(clean[0] + clean[0], 16),
            g: parseInt(clean[1] + clean[1], 16),
            b: parseInt(clean[2] + clean[2], 16),
          };
        }
        if (/^[0-9a-fA-F]{6}$/.test(clean)) {
          return {
            r: parseInt(clean.slice(0, 2), 16),
            g: parseInt(clean.slice(2, 4), 16),
            b: parseInt(clean.slice(4, 6), 16),
          };
        }
        return { r: 92, g: 54, b: 38 };
      };
      const shadeHex = (rgb: { r: number; g: number; b: number }, delta: number) => {
        const cl = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
        return `rgb(${cl(rgb.r + delta)}, ${cl(rgb.g + delta)}, ${cl(rgb.b + delta)})`;
      };
      const rgb0 = parseHexRgb(firstBoxColor);
      const grainCss =
        'repeating-linear-gradient(2deg, rgba(255,255,255,0.05) 0px, rgba(255,255,255,0.05) 2px, rgba(0,0,0,0.09) 2px, rgba(0,0,0,0.09) 5px, rgba(255,255,255,0.02) 5px, rgba(255,255,255,0.02) 9px)';
      const lidBg = `${grainCss}, linear-gradient(155deg, ${shadeHex(rgb0, 26)} 0%, ${shadeHex(
        rgb0,
        0
      )} 48%, ${shadeHex(rgb0, -34)} 100%)`;
      const frameBg = `${grainCss}, linear-gradient(145deg, ${shadeHex(rgb0, 26)} 0%, ${shadeHex(
        rgb0,
        -14
      )} 55%, ${shadeHex(rgb0, -56)} 100%)`;
      const cavityBg = `radial-gradient(circle at 50% 46%, ${shadeHex(rgb0, -34)} 0%, ${shadeHex(
        rgb0,
        -68
      )} 62%, #110C0A 100%)`;

      const serializedItems = items.map((it) => ({
        id: it.id,
        title: it.title || 'Produk Eksklusif',
        price: it.price || '',
        description: it.description || '',
        variants: it.variants || '',
        image: it.image || '',
        imageZoom: typeof it.imageZoom === 'number' && Number.isFinite(it.imageZoom) ? Math.max(50, Math.min(250, Math.round(it.imageZoom))) : 100,
        lidLogoImage: (it.lidLogoImage || '').trim(),
        lidLogoSize: typeof it.lidLogoSize === 'number' ? Math.max(10, Math.min(100, Math.round(it.lidLogoSize))) : undefined,
        lidLogoPadding: typeof it.lidLogoPadding === 'number' ? Math.max(0, Math.min(48, Math.round(it.lidLogoPadding))) : undefined,
        lidLogoFit: it.lidLogoFit === 'cover' || it.lidLogoFit === 'contain' ? it.lidLogoFit : undefined,
        boxColor: sanitizeCssColor(it.boxColorOverride, defaultBoxColor),
        boxShape:
          it.boxShapeOverride === 'square' ||
          it.boxShapeOverride === 'rounded' ||
          it.boxShapeOverride === 'circle'
            ? it.boxShapeOverride
            : '',
        btn: buildExportItemPrimaryBtn({
          blockType: 'product_box_reveal',
          blockId: block.id,
          itemId: it.id,
          itemTitle: it.title || 'Produk Eksklusif',
          itemPrice: it.price || '',
          content: c,
          cartCheckout,
          themeAccent: cartButtonBg,
          fallbackWaNumber: whatsappCenter?.mainPhone || c.boxRevealWhatsappNumber,
        }),
      }));
      const showCart = serializedItems.some((it) => it.btn.on);
      const firstPbrBtn = serializedItems[0].btn;
      const safeItemsJson = escapeHtml(JSON.stringify(serializedItems));
      const firstKey = `${escapeHtml(block.id)}::${escapeHtml(first.id)}`;

      const isVertDots = dotsPos === 'right' || dotsPos === 'left';
      const upSvg = `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>`;
      const downSvg = `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>`;

      const buildDotsStripHtml = (placement: 'right' | 'left' | 'top' | 'bottom') => {
        if (!showDots || items.length <= 1) return '';
        const isV = placement === 'right' || placement === 'left';
        const pbrSi = resolveSlideIndicator(
          {
            showBackdrop: true,
            backdropColor: '#FFFFFF',
            backdropOpacity: 76,
            backdropBlur: 6,
            inactiveColor: 'rgba(92,75,66,0.32)',
            ...(c.slideIndicator ?? {}),
          },
          placement,
          firstBoxColor
        );
        const pbrSiAttrs = serializeSlideIndicatorAttrs(
          pbrSi,
          isV ? 'vertical' : 'horizontal',
          Boolean(c.slideIndicator?.activeColor?.trim())
        );
        const pbrInnerHtml = renderExportSlideIndicatorInnerHtml(pbrSi, {
          count: items.length,
          activeIndex: 0,
          orientation: isV ? 'vertical' : 'horizontal',
          attrName: 'data-pbr-vdot',
          ariaPrefix: 'Kotak',
          extraAttrPerItem: (idx) =>
            ` role="tab" aria-selected="${idx === 0 ? 'true' : 'false'}" data-pbr-vdot-orient="${
              isV ? 'v' : 'h'
            }" title="${escapeHtml(items[idx]?.title || `Kotak ${idx + 1}`)}"`,
        });
        const backdropCss =
          pbrSi.showBackdrop && pbrSi.backdropOpacityPct > 0
            ? `background:${pbrSi.backdropRgba};${
                pbrSi.backdropBlur > 0
                  ? ` backdrop-filter:blur(${pbrSi.backdropBlur}px); -webkit-backdrop-filter:blur(${pbrSi.backdropBlur}px);`
                  : ''
              } box-shadow:0 4px 14px rgba(35,29,26,0.09); border:1px solid rgba(92,54,38,0.1);`
            : 'background:transparent;';
        if (isV) {
          return `${indent}  <div data-pbr-vstrip style="position:absolute; top:50%; transform:translateY(-50%); ${
            placement === 'right' ? 'right:10px;' : 'left:10px;'
          } z-index:20; display:flex; flex-direction:column; align-items:center; gap:8px; padding:8px 6px; border-radius:9999px; opacity:${pbrSi.opacity.toFixed(
            2
          )}; ${backdropCss}" role="tablist" aria-label="Navigasi slide kotak vertikal">
${indent}    <button type="button" data-pbr-prev aria-label="Kotak sebelumnya" style="width:20px; height:20px; border-radius:9999px; border:0; background:transparent; color:${escapeHtml(
            pbrSi.textColor
          )}; display:flex; align-items:center; justify-content:center; cursor:pointer;">${upSvg}</button>
${indent}    <div data-pbr-si-box ${pbrSiAttrs} style="display:flex; flex-direction:column; align-items:center; gap:${pbrSi.gap}px; padding:2px 0;">${pbrInnerHtml}</div>
${indent}    <button type="button" data-pbr-next aria-label="Kotak berikutnya" style="width:20px; height:20px; border-radius:9999px; border:0; background:transparent; color:${escapeHtml(
            pbrSi.textColor
          )}; display:flex; align-items:center; justify-content:center; cursor:pointer;">${downSvg}</button>
${indent}  </div>\n`;
        }
        return `${indent}    <div data-pbr-vstrip style="display:flex; align-items:center; justify-content:center; gap:8px; opacity:${pbrSi.opacity.toFixed(
          2
        )}; ${
          placement === 'top' ? 'margin-bottom:20px;' : 'margin-top:16px;'
        }" role="tablist" aria-label="Navigasi slide kotak">
${indent}      <button type="button" data-pbr-prev aria-label="Kotak sebelumnya" style="width:24px; height:24px; border-radius:9999px; border:0; background:rgba(255,255,255,0.82); color:#5C4B42; display:flex; align-items:center; justify-content:center; cursor:pointer;">${upSvg}</button>
${indent}      <div data-pbr-si-box ${pbrSiAttrs} style="display:inline-flex; align-items:center; gap:${pbrSi.gap}px; padding:${pbrSi.padY}px ${pbrSi.padX}px; border-radius:9999px; ${backdropCss}">${pbrInnerHtml}</div>
${indent}      <button type="button" data-pbr-next aria-label="Kotak berikutnya" style="width:24px; height:24px; border-radius:9999px; border:0; background:rgba(255,255,255,0.82); color:#5C4B42; display:flex; align-items:center; justify-content:center; cursor:pointer;">${downSvg}</button>
${indent}    </div>\n`;
      };

      const swatchesHtml =
        items.length > 1
          ? `${indent}    <div data-pbr-swatches style="margin-top:16px; display:flex; align-items:center; justify-content:center; gap:12px;" role="tablist" aria-label="Pilih kotak produk">\n${items
              .map((it, idx) => {
                const col = sanitizeCssColor(it.boxColorOverride, defaultBoxColor);
                const isSel = idx === 0;
                return `${indent}      <button type="button" role="tab" aria-selected="${
                  isSel ? 'true' : 'false'
                }" data-pbr-dot="${idx}" title="${escapeHtml(
                  it.title || `Kotak ${idx + 1}`
                )}" style="width:${isSel ? 26 : 20}px; height:${
                  isSel ? 26 : 20
                }px; border-radius:9999px; border:0; cursor:pointer; background:radial-gradient(circle at 35% 30%, rgba(255,255,255,0.26) 0%, transparent 55%), ${col}; box-shadow:${
                  isSel
                    ? '0 0 0 2px #EFEFEF, 0 0 0 3.5px #5C3626, 0 4px 10px rgba(0,0,0,0.18)'
                    : '0 2px 6px rgba(0,0,0,0.16)'
                }; transition:all 180ms ease;"></button>`;
              })
              .join('\n')}\n${indent}    </div>\n`
          : '';

      const variantsHtml = `${indent}    <div data-pbr-variants style="margin-top:14px; display:${
        firstVariants.length ? 'flex' : 'none'
      }; flex-wrap:wrap; align-items:center; justify-content:center; gap:6px; max-width:280px;">${firstVariants
        .map(
          (v, vi) =>
            `<button type="button" data-pbr-variant-btn="${escapeHtml(
              v
            )}" style="padding:4px 10px; border-radius:9999px; font-size:11px; font-weight:600; cursor:pointer; background:${
              vi === 0 ? firstBoxColor : 'rgba(255,255,255,0.86)'
            }; color:${vi === 0 ? '#FFFFFF' : '#4A3D36'}; border:1px solid ${
              vi === 0 ? firstBoxColor : 'rgba(92,54,38,0.16)'
            };">${escapeHtml(v)}</button>`
        )
        .join('')}</div>\n`;

      const pbrPadY = firstPbrBtn.py ?? (firstPbrBtn.iconOnly ? 10 : 10);
      const pbrPadX = firstPbrBtn.px ?? (firstPbrBtn.iconOnly ? 10 : 20);
      const pbrBtnStyle = `display:${firstPbrBtn.on ? 'inline-flex' : 'none'}; align-items:center; justify-content:center; gap:7px; padding:${pbrPadY}px ${pbrPadX}px; border-radius:9999px; border:0; background:${firstPbrBtn.bg}; color:${firstPbrBtn.fg}; font-size:12px; font-weight:700; cursor:pointer; font-family:inherit; box-shadow:0 6px 16px rgba(92,54,38,0.24); white-space:nowrap; text-decoration:none;`;
      const pbrBtnInner = `${firstPbrBtn.iconSvg}${
        firstPbrBtn.iconOnly ? '' : `<span>${escapeHtml(firstPbrBtn.label)}</span>`
      }`;
      const cartBtnHtml = showCart
        ? `<div data-pbr-cart-wrap style="display:${firstPbrBtn.on ? 'flex' : 'none'}; align-items:center; justify-content:center;">
${indent}        ${
            firstPbrBtn.dest === 'direct_wa' && firstPbrBtn.waHref
              ? `<a data-pbr-add href="${escapeHtml(firstPbrBtn.waHref)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(
                  firstPbrBtn.label
                )}" style="${pbrBtnStyle}">${pbrBtnInner}</a>`
              : `<button type="button" data-pbr-add data-fnb-add="${firstKey}" data-add-display="inline-flex" aria-label="${escapeHtml(
                  firstPbrBtn.label
                )}" style="${pbrBtnStyle}">${pbrBtnInner}</button>`
          }
${indent}        <div data-pbr-stepper data-fnb-stepper="${firstKey}" style="display:none; align-items:center; gap:8px; padding:4px 8px; border-radius:9999px; background:#FFFFFF; border:1px solid rgba(92,54,38,0.14); box-shadow:0 4px 14px rgba(35,29,26,0.1);">
${indent}          <button type="button" data-pbr-dec data-fnb-dec="${firstKey}" aria-label="Kurangi jumlah" style="width:28px; height:28px; border-radius:9999px; border:0; background:#EFEAE6; color:#3B2B23; font-size:14px; font-weight:700; cursor:pointer; display:flex; align-items:center; justify-content:center;">-</button>
${indent}          <span data-pbr-qty data-fnb-qty="${firstKey}" style="min-width:22px; text-align:center; font-size:12px; font-weight:800; color:#231D1A; font-variant-numeric:tabular-nums;">0</span>
${indent}          <button type="button" data-pbr-inc data-fnb-inc="${firstKey}" aria-label="Tambah jumlah" style="width:28px; height:28px; border-radius:9999px; border:0; background:${firstPbrBtn.bg}; color:${firstPbrBtn.fg}; font-size:14px; font-weight:700; cursor:pointer; display:flex; align-items:center; justify-content:center;">+</button>
${indent}        </div>
${indent}      </div>`
        : '';

      const adminCtaRaw = renderAdminCtaButtonHtml(
        block,
        first.title || 'Produk Eksklusif',
        first.price || '',
        `${indent}      `,
        whatsappCenter,
        c.boxRevealWhatsappNumber,
        'Tanya Admin',
        cartCheckout,
        defaultBoxColor
      );
      const adminCtaInline = adminCtaRaw
        ? adminCtaRaw.replace('padding-top:12px;', 'padding-top:0;')
        : '';

      const actionsBarHtml =
        showCart || adminCtaInline
          ? `${indent}    <div style="margin-top:20px; width:100%; max-width:280px; display:flex; flex-wrap:wrap; align-items:center; justify-content:center; gap:10px;">
${cartBtnHtml ? `${indent}      ${cartBtnHtml}\n` : ''}${adminCtaInline}${indent}    </div>\n`
          : '';

      const firstImgZoom =
        typeof first.imageZoom === 'number' &&
        Number.isFinite(first.imageZoom) &&
        first.imageZoom !== 100
          ? `transform:scale(${(Math.max(50, Math.min(250, first.imageZoom)) / 100).toFixed(3)}); transform-origin:center center;`
          : '';
      const imgHtml = first.image
        ? `<img data-pbr-img src="${escapeHtml(first.image)}" alt="${escapeHtml(
            first.title || 'Foto Produk'
          )}" referrerpolicy="no-referrer" loading="eager" decoding="async" draggable="false" style="display:block; width:100%; height:100%; max-width:100%; max-height:100%; object-fit:contain; ${firstImgZoom}" />`
        : `<img data-pbr-img src="" alt="" referrerpolicy="no-referrer" loading="eager" decoding="async" draggable="false" style="display:none; width:100%; height:100%; max-width:100%; max-height:100%; object-fit:contain;" />`;

      const lidLogoHtml = `<div data-pbr-lid-logo-wrap style="pointer-events:none; position:absolute; inset:0; display:${
        firstLidLogo ? 'flex' : 'none'
      }; align-items:center; justify-content:center; overflow:hidden; border-radius:${outerRadiusCss}; padding:${firstLidPad}px; box-sizing:border-box;"><img data-pbr-lid-logo src="${escapeHtml(
        firstLidLogo
      )}" alt="Logo Tutup Kotak" referrerpolicy="no-referrer" draggable="false" style="display:${
        firstLidLogo ? 'block' : 'none'
      }; width:${firstLidSize}%; height:${firstLidSize}%; object-fit:${firstLidFit}; border-radius:${
        isFirstCircle
          ? '50%'
          : firstLidPad === 0 && firstLidSize >= 98
          ? outerRadiusCss
          : '2px'
      }; filter:${
        firstLidPad === 0 && firstLidFit === 'cover'
          ? 'none'
          : 'drop-shadow(0 2px 4px rgba(0,0,0,0.38))'
      }; pointer-events:none;" /></div>`;

      const emptyFallbackHtml = `<div data-pbr-empty style="display:${
        first.image ? 'none' : 'flex'
      }; flex-direction:column; align-items:center; justify-content:center; gap:6px; text-align:center; padding:12px;"><span style="font-size:11px; font-weight:600; color:rgba(255,255,255,0.62);">Produk</span></div>`;

      const initialProdScale = zoomEnabled ? (zoomStart / 100).toFixed(3) : (zoomEnd / 100).toFixed(3);
      const stagePadCss =
        isVertDots && showDots && items.length > 1
          ? dotsPos === 'right'
            ? '40px 44px 28px 20px'
            : '40px 20px 28px 44px'
          : '40px 20px 28px';

      return `${indent}<div data-product-box-reveal="${escapeHtml(
        block.id
      )}" data-pbr-items="${safeItemsJson}" data-pbr-color="${escapeHtml(
        defaultBoxColor
      )}" data-pbr-box-shape="${defaultBoxShape}" data-pbr-corner-radius="${boxCornerRadius}" data-pbr-border-thick="${borderThick}" data-pbr-lid-style="${lidOpenStyle}" data-pbr-rim-on="${
        innerRimAccent ? '1' : '0'
      }" data-pbr-rim-color="${escapeHtml(innerRimColor)}" data-pbr-shadow="${shadowIntensity}" data-pbr-zoom-on="${
        zoomEnabled ? '1' : '0'
      }" data-pbr-zoom-start="${zoomStart}" data-pbr-zoom-end="${zoomEnd}" data-pbr-trans="${escapeHtml(
        transEffect
      )}" data-pbr-trans-ms="${transMs}" data-pbr-vswipe="${
        verticalSwipe ? '1' : '0'
      }" data-pbr-slide-mode="${slideMode}" data-pbr-auto-ms="${autoMs}" data-pbr-global-lid-logo="${escapeHtml(
        globalLidLogo
      )}" data-pbr-global-lid-size="${globalLidSize}" data-pbr-global-lid-pad="${globalLidPad}" data-pbr-global-lid-fit="${globalLidFit}" data-pbr-state="closed" style="${css}; position:relative; overflow:hidden; background:${stageBg}; border-radius:${radius}px; color:#2A2421; user-select:none; touch-action:${
        verticalSwipe && items.length > 1 ? 'pan-x' : 'auto'
      };">
${indent}  <div aria-hidden="true" style="pointer-events:none; position:absolute; inset:0; background:${
        isMergedSelfCarded
          ? 'radial-gradient(circle at 50% 44%, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0) 70%)'
          : 'radial-gradient(circle at 50% 34%, rgba(255,255,255,0.68) 0%, rgba(235,233,230,0.22) 58%, rgba(210,206,202,0.24) 100%)'
      };"></div>
${indent}  <button type="button" data-pbr-replay title="Putar ulang animasi buka kotak" aria-label="Putar ulang animasi buka kotak" style="position:absolute; top:14px; right:14px; z-index:20; width:32px; height:32px; border-radius:9999px; border:0; background:rgba(255,255,255,0.8); color:#5C4B42; box-shadow:0 2px 8px rgba(0,0,0,0.08); display:flex; align-items:center; justify-content:center; cursor:pointer;"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg></button>
${isVertDots ? buildDotsStripHtml(dotsPos) : ''}${indent}  <div style="position:relative; z-index:10; display:flex; flex-direction:column; align-items:center; padding:${stagePadCss};">
${dotsPos === 'top' ? buildDotsStripHtml('top') : ''}${indent}    <div style="position:relative; width:min(${boxSize}px, 74vw); height:min(${boxSize}px, 74vw); aspect-ratio:1/1; flex-shrink:0; perspective:960px; -webkit-perspective:960px; display:flex; align-items:center; justify-content:center;">
${indent}      <div data-pbr-box-wrap style="position:relative; width:100%; height:100%; display:flex; align-items:center; justify-content:center;">
${indent}        <div data-pbr-shadow-el aria-hidden="true" style="pointer-events:none; position:absolute; inset:0; border-radius:${outerRadiusCss}; transform:translate(10px, 18px) scale(0.96); background:rgba(24,16,12,${(
        0.28 * shadowFactor
      ).toFixed(3)}); filter:blur(20px);"></div>
${indent}        <div data-pbr-frame style="position:relative; width:100%; height:100%; border-radius:${outerRadiusCss}; padding:${borderThick}px; box-sizing:border-box; background:${frameBg}; box-shadow:inset 0 2px 2px rgba(255,255,255,0.22), inset 0 -3px 6px rgba(0,0,0,0.45), 0 14px 28px -8px rgba(20,14,10,${(
        0.34 * shadowFactor
      ).toFixed(3)});">
${indent}          <div data-pbr-cavity style="position:relative; width:100%; height:100%; overflow:hidden; border-radius:${cavityRadiusCss}; background:${cavityBg}; border:${
        innerRimAccent ? `1.5px solid ${innerRimColor}` : 'none'
      }; box-shadow:inset 0 10px 22px rgba(0,0,0,0.78), inset 0 2px 6px rgba(0,0,0,0.65), 0 1px 0 rgba(255,255,255,0.14); display:flex; align-items:center; justify-content:center; isolation:isolate;">
${indent}            <div data-pbr-cushion aria-hidden="true" style="pointer-events:none; position:absolute; inset:8px; border-radius:${
        isFirstCircle ? '50%' : cavityRadiusCss
      }; border:1px solid rgba(255,255,255,0.04); background:radial-gradient(circle at 50% 48%, rgba(255,255,255,0.05) 0%, rgba(0,0,0,0.35) 100%);"></div>
${indent}            <div data-pbr-product style="position:absolute; inset:0; z-index:10; width:100%; height:100%; box-sizing:border-box; display:flex; align-items:center; justify-content:center; padding:10px; opacity:0; transform:translate3d(0,0,0) scale(${initialProdScale}); -webkit-transform:translate3d(0,0,0) scale(${initialProdScale}); transition:opacity 540ms cubic-bezier(0.16, 1, 0.3, 1) 240ms, transform 720ms cubic-bezier(0.16, 1, 0.3, 1) 200ms;">
${indent}              ${imgHtml}
${indent}              ${emptyFallbackHtml}
${indent}            </div>
${indent}          </div>
${indent}        </div>
${indent}        <div data-pbr-lid style="position:absolute; inset:0; z-index:20; display:flex; align-items:center; justify-content:center; border-radius:${outerRadiusCss}; background:${lidBg}; transform-origin:${lidOriginCss}; -webkit-transform-origin:${lidOriginCss}; transform:${lidClosedTransformCss}; -webkit-transform:${lidClosedTransformCss}; backface-visibility:hidden; -webkit-backface-visibility:hidden; opacity:1; visibility:visible; cursor:pointer; box-shadow:inset 0 2px 3px rgba(255,255,255,0.22), inset 0 -4px 8px rgba(0,0,0,0.44), 0 12px 24px -6px rgba(20,14,10,${(
        0.34 * shadowFactor
      ).toFixed(3)}); transition:transform 900ms cubic-bezier(0.22, 1, 0.36, 1), opacity 320ms ease 520ms, visibility 0s linear 840ms;">
${indent}          <div data-pbr-lid-groove style="pointer-events:none; position:absolute; inset:10px; border-radius:${grooveRadiusCss}; border:${
        innerRimAccent ? `1.5px solid ${innerRimColor}` : '1px solid rgba(255,255,255,0.09)'
      }; box-shadow:inset 0 1px 4px rgba(0,0,0,0.22);"></div>
${indent}          <div data-pbr-hinge-line style="display:${
        !isFirstCircle && lidOpenStyle === 'hinge_top' ? 'block' : 'none'
      }; pointer-events:none; position:absolute; top:0; left:12px; right:12px; height:2px; background:rgba(0,0,0,0.28);"></div>
${indent}          ${lidLogoHtml}
${indent}        </div>
${indent}      </div>
${indent}    </div>
${indent}    <div style="margin-top:24px; text-align:center; max-width:270px;">
${indent}      <div data-pbr-title style="font-size:15.5px; font-weight:700; letter-spacing:-0.01em; color:#231D1A; line-height:1.35;">${escapeHtml(
        first.title || 'Produk Eksklusif'
      )}</div>
${indent}      <div data-pbr-price style="margin-top:4px; font-size:14px; font-weight:700; color:#6B5A50; font-variant-numeric:tabular-nums;">${escapeHtml(
        first.price || ''
      )}</div>
${indent}      <div data-pbr-desc style="margin-top:8px; font-size:11.5px; line-height:1.5; color:#5D514A; white-space:pre-line; display:${
        first.description ? 'block' : 'none'
      };">${escapeHtml(first.description || '')}</div>
${indent}    </div>
${variantsHtml}${swatchesHtml}${dotsPos === 'bottom' ? buildDotsStripHtml('bottom') : ''}${actionsBarHtml}${indent}  </div>
${indent}</div>`;
    }

    case 'mix_rasa': {
      const c = block.content;
      const flavors = Array.isArray(c.mixRasaFlavors) ? c.mixRasaFlavors : [];
      const sliceCount: 2 | 3 | 4 =
        c.mixRasaSliceCount === 3 || c.mixRasaSliceCount === 4 ? c.mixRasaSliceCount : 2;
      const allowSliceSwitch = c.mixRasaAllowSliceSwitch !== false;
      const title = (c.mixRasaTitle || 'Pizza Mix Rasa').trim() || 'Pizza Mix Rasa';
      const showProductSize = c.mixRasaShowProductSize !== false;
      const productSize = (c.mixRasaProductSize || 'Pizza 35 cm').trim() || 'Pizza 35 cm';
      const effectiveProductSize = showProductSize ? productSize : '';
      const showDescription = Boolean(c.mixRasaShowDescription);
      const descriptionText = (c.mixRasaDescription || '').trim();
      const previewSize = Math.max(150, Math.min(320, Number(c.mixRasaPreviewSize ?? 232)));
      const dividerWidth = Math.max(0, Math.min(20, Number(c.mixRasaDividerWidth ?? 4)));
      const dividerColor = sanitizeCssColor(c.mixRasaDividerColor, '#FFFFFF');
      const miniDividerWidth =
        dividerWidth === 0 ? 0 : Math.max(1.5, Math.min(8, Number((dividerWidth * 0.6).toFixed(1))));
      const showBackButton = c.mixRasaShowBackButton !== false;
      const centerHeader = Boolean(c.mixRasaCenterHeader);
      const cardBg = sanitizeCssColor(c.mixRasaBgColor, '#FFFFFF');
      const accentColor = sanitizeCssColor(c.mixRasaAccentColor, '#EA6314');
      const radius = Math.max(0, Math.min(36, Number(block.style?.borderRadius ?? 24)));

      const floatingCartEnabled = c.mixRasaFloatingCartEnabled !== false;
      const cartButtonLabel =
        (c.mixRasaCartButtonLabel || 'Gabungkan Rasa').trim() || 'Gabungkan Rasa';
      const cartButtonBg = sanitizeCssColor(c.mixRasaFloatingCartBg, accentColor);

      const waEnabled = Boolean(c.mixRasaWaEnabled);
      const waLabel =
        (c.mixRasaWaLabel || 'Pesan via WhatsApp').trim() || 'Pesan via WhatsApp';
      const waNumber = normalizeWhatsappNumber(
        c.mixRasaWaNumber || c.catalogWhatsappNumber || '6281234567890'
      );
      const waIntro =
        (c.mixRasaWaIntro ?? 'Halo, saya ingin memesan:').trim() || 'Halo, saya ingin memesan:';
      const waIncludeDetails = c.mixRasaWaIncludeDetails !== false;

      const parseMrPrice = (raw?: string | number): number => {
        if (typeof raw === 'number' && Number.isFinite(raw)) return Math.max(0, Math.round(raw));
        const digits = String(raw || '').replace(/[^\d]/g, '');
        const parsed = Number(digits);
        return Number.isFinite(parsed) ? parsed : 0;
      };
      const formatMrRp = (amount: number): string => {
        const safe = Math.max(0, Math.round(Number.isFinite(amount) ? amount : 0));
        return 'Rp' + safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
      };
      const buildMrProductLabel = (t: string, sz: string): string => {
        const cleanTitle = t.trim() || 'Pizza Mix Rasa';
        const cleanSize = sz.trim();
        if (!cleanSize) return cleanTitle;
        if (cleanTitle.toLowerCase().includes(cleanSize.toLowerCase())) return cleanTitle;
        const firstWord = cleanTitle.split(/\s+/)[0]?.toLowerCase() || '';
        const sizeParts = cleanSize.split(/\s+/);
        if (firstWord && sizeParts.length > 1 && sizeParts[0].toLowerCase() === firstWord) {
          return `${cleanTitle} ${sizeParts.slice(1).join(' ')}`.trim();
        }
        return `${cleanTitle} ${cleanSize}`.trim();
      };
      const getClipPath = (sc: 2 | 3 | 4, idx: number): string => {
        if (sc === 2) return idx === 0 ? 'inset(0 50% 0 0)' : 'inset(0 0 0 50%)';
        if (sc === 3) {
          if (idx === 0) return 'polygon(50% 50%, 50% -150%, 223.2% -150%, 223.2% 150%)';
          if (idx === 1) return 'polygon(50% 50%, 223.2% 150%, 50% 250%, -123.2% 150%)';
          return 'polygon(50% 50%, -123.2% 150%, -123.2% -150%, 50% -150%)';
        }
        if (idx === 0) return 'inset(0 50% 50% 0)';
        if (idx === 1) return 'inset(0 0 50% 50%)';
        if (idx === 2) return 'inset(50% 50% 0 0)';
        return 'inset(50% 0 0 50%)';
      };

      if (flavors.length === 0) {
        return `${indent}<div style="${css}; background:${cardBg}; border-radius:${radius}px; padding:24px; text-align:center; border:1px dashed #CBD5E1; color:#334155;">
${indent}  <div style="font-size:14px; font-weight:700;">Mix Rasa</div>
${indent}  <div style="font-size:12px; color:#64748B; margin-top:4px;">Belum ada pilihan rasa yang ditambahkan.</div>
${indent}</div>`;
      }

      const rawDefaults = Array.isArray(c.mixRasaDefaultSelectionIds)
        ? c.mixRasaDefaultSelectionIds
        : [];
      const selectedFlavors: typeof flavors = [];
      for (let i = 0; i < sliceCount; i++) {
        const cand = rawDefaults[i];
        const found = flavors.find((f) => f.id === cand) || flavors[i % flavors.length];
        selectedFlavors.push(found);
      }

      const totalAmount = selectedFlavors.reduce((sum, f) => sum + parseMrPrice(f.price), 0);
      const combinedNames = selectedFlavors.map((f) => f.name).join(' + ');
      const productLabel = buildMrProductLabel(title, effectiveProductSize);

      const initialWaMessage = waIncludeDetails
        ? [
            waIntro,
            '',
            `Produk: ${productLabel}`,
            '',
            'Kombinasi Rasa:',
            selectedFlavors.map((f, i) => `${i + 1}. ${f.name || `Rasa ${i + 1}`}`).join('\n'),
            '',
            'Jumlah: 1',
            `Total: ${formatMrRp(totalAmount)}`,
            '',
            'Mohon informasi pemesanannya. Terima kasih.',
          ].join('\n')
        : waIntro;
      const initialWaUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(initialWaMessage)}`;

      const buildSeamsSvg = (strokeW: number): string => {
        if (strokeW <= 0) return '';
        if (sliceCount === 2) {
          return `<svg viewBox="0 0 200 200" aria-hidden="true" style="pointer-events:none; position:absolute; inset:0; width:100%; height:100%;"><line x1="100" y1="0" x2="100" y2="200" stroke="${dividerColor}" stroke-width="${strokeW}"/></svg>`;
        }
        if (sliceCount === 3) {
          return `<svg viewBox="0 0 200 200" aria-hidden="true" style="pointer-events:none; position:absolute; inset:0; width:100%; height:100%;"><line x1="100" y1="100" x2="100" y2="0" stroke="${dividerColor}" stroke-width="${strokeW}"/><line x1="100" y1="100" x2="186.6" y2="150" stroke="${dividerColor}" stroke-width="${strokeW}"/><line x1="100" y1="100" x2="13.4" y2="150" stroke="${dividerColor}" stroke-width="${strokeW}"/></svg>`;
        }
        return `<svg viewBox="0 0 200 200" aria-hidden="true" style="pointer-events:none; position:absolute; inset:0; width:100%; height:100%;"><line x1="100" y1="0" x2="100" y2="200" stroke="${dividerColor}" stroke-width="${strokeW}"/><line x1="0" y1="100" x2="200" y2="100" stroke="${dividerColor}" stroke-width="${strokeW}"/></svg>`;
      };

      const renderSplitSlices = (isMain: boolean): string =>
        selectedFlavors
          .map((flv, idx) => {
            const clip = getClipPath(sliceCount, idx);
            const scaleNum = Math.max(50, Math.min(200, Number(flv.imageScale ?? 100))) / 100;
            const scaleCss =
              scaleNum !== 1 ? ` transform:scale(${scaleNum}); transform-origin:center center;` : '';
            const inner = flv.image
              ? `<img src="${escapeHtml(flv.image)}" alt="${escapeHtml(flv.name)}" referrerpolicy="no-referrer" draggable="false" style="width:100%; height:100%; object-fit:cover; display:block; user-select:none;${scaleCss}" />`
              : `<div style="width:100%; height:100%; display:flex; align-items:center; justify-content:center; color:#FFFFFF; font-size:12px; font-weight:700; background:${sanitizeCssColor(
                  flv.accentColor,
                  accentColor
                )};">${escapeHtml(flv.name.slice(0, 2).toUpperCase())}</div>`;
            return `<div ${isMain ? `data-mr-slice="${idx}" role="button"` : `data-mr-mini-slice="${idx}"`} style="position:absolute; inset:0; clip-path:${clip}; -webkit-clip-path:${clip}; ${
              isMain ? 'cursor:pointer;' : ''
            }">${inner}</div>`;
          })
          .join('');

      const slotCardsHtml = selectedFlavors
        .map(
          (flv, idx) => `${indent}      <button type="button" data-mr-slot="${idx}" style="text-align:left; border-radius:16px; padding:10px 12px; border:1px solid #E2E8F0; background:#FFFFFF; box-shadow:0 2px 8px rgba(15,23,42,0.04); display:flex; align-items:center; justify-content:space-between; gap:6px; cursor:pointer; font-family:inherit; min-width:0; transition:border-color 0.16s, box-shadow 0.16s;">
${indent}        <div style="min-width:0; flex:1;">
${indent}          <div data-mr-slot-name="${idx}" style="font-size:12px; font-weight:700; color:#0F172A; line-height:1.3; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(
            flv.name
          )}</div>
${indent}          <div data-mr-slot-price="${idx}" style="font-size:11.5px; font-weight:800; color:#1E293B; margin-top:2px; font-variant-numeric:tabular-nums; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(
            formatMrRp(parseMrPrice(flv.price))
          )}</div>
${indent}        </div>
${indent}        <svg data-mr-slot-chev="${idx}" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#94A3B8" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0; transition:transform 0.16s;"><path d="m9 18 6-6-6-6"/></svg>
${indent}      </button>`
        )
        .join('\n');

      const backBtnHtml = showBackButton
        ? `${indent}      <button type="button" data-mr-back aria-label="Kembali" style="${
            centerHeader ? 'position:absolute; left:0; top:50%; transform:translateY(-50%); ' : ''
          }width:32px; height:32px; border-radius:9999px; border:0; background:transparent; color:#1E293B; display:flex; align-items:center; justify-content:center; cursor:pointer; flex-shrink:0;">
${indent}        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>
${indent}      </button>\n`
        : '';

      const sizeSubtitleHtml = showProductSize
        ? `${indent}        <p data-mr-size-subtitle style="margin:2px 0 0; font-size:11.5px; font-weight:500; color:#64748B; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(
            productSize
          )} (${sliceCount} Rasa)</p>\n`
        : '';

      const descriptionHtml =
        showDescription && descriptionText
          ? `${indent}    <p data-mr-description style="margin:-6px 0 0; font-size:12px; line-height:1.55; color:#475569; white-space:pre-line; text-align:${
              centerHeader ? 'center' : 'left'
            };">${escapeHtml(descriptionText)}</p>\n`
          : '';

      const sliceSwitchHtml = allowSliceSwitch
        ? `${indent}    <div data-mr-slice-switch style="display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:6px; padding:4px; border-radius:12px; background:#F1F5F9; border:1px solid #E2E8F0;">\n` +
          ([2, 3, 4] as const)
            .map((cnt) => {
              const isAct = sliceCount === cnt;
              return `${indent}      <button type="button" data-mr-slice-btn="${cnt}" style="padding:6px 4px; border:0; border-radius:8px; font-size:11.5px; font-weight:700; cursor:pointer; font-family:inherit; transition:all 0.16s; background:${
                isAct ? accentColor : 'transparent'
              }; color:${isAct ? '#FFFFFF' : '#475569'};${
                isAct ? ` box-shadow:0 4px 10px -4px ${accentColor}99;` : ''
              }">${cnt} Rasa</button>`;
            })
            .join('\n') +
          `\n${indent}    </div>\n`
        : '';

      const mrUnified = resolveUnifiedCardButtons({
        blockType: 'mix_rasa',
        blockId: block.id,
        itemId: selectedFlavors[0]?.id,
        content: c,
        cartCheckout,
        themeAccent: accentColor,
        fallbackWaNumber: whatsappCenter?.mainPhone || waNumber,
      });
      const mrPrimary = mrUnified.primary;
      const mrPrimaryOn = mrPrimary.enabled && !mrUnified.isCardClickMode;
      const mrBtnBg = sanitizeCssColor(mrPrimary.bgColor, cartButtonBg);
      const mrBtnFg = sanitizeCssColor(mrPrimary.textColor, '#FFFFFF');
      const mrBtnIconCol = sanitizeCssColor(mrPrimary.iconColor, mrBtnFg);
      const mrIconOnly = Boolean(mrPrimary.iconOnly);
      const mrIconHtml =
        mrPrimary.icon !== 'none' || mrIconOnly
          ? renderOrderIconSvgHtml(
              mrPrimary.icon === 'none' ? 'shopping-cart' : mrPrimary.icon,
              mrBtnIconCol,
              16
            )
          : '';
      const mrPadY = mrPrimary.paddingY ?? 12;
      const mrPadX = mrPrimary.paddingX ?? 16;
      const mrLabel = mrPrimary.label || cartButtonLabel;
      const mrJustify = resolveToolButtonAlignCss(mrUnified.buttonPosition);
      const mrPrimaryActionHtml = mrPrimaryOn
        ? mrPrimary.destination === 'direct_wa'
          ? `<div style="display:flex; width:100%; justify-content:${mrJustify};"><a data-mr-wa-link href="${escapeHtml(
              initialWaUrl
            )}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(
              mrLabel
            )}" style="${
              mrIconOnly || mrPrimary.paddingX !== undefined ? 'width:auto;' : 'width:100%;'
            } padding:${mrPadY}px ${mrPadX}px; border:0; border-radius:14px; background:${mrBtnBg}; color:${mrBtnFg}; font-size:13.5px; font-weight:800; display:inline-flex; align-items:center; justify-content:center; gap:8px; text-decoration:none; box-sizing:border-box; box-shadow:0 8px 18px -6px ${mrBtnBg}88;">${mrIconHtml}${
              mrIconOnly ? '' : `<span>${escapeHtml(mrLabel)}</span>`
            }</a></div>\n`
          : `<div style="display:flex; width:100%; justify-content:${mrJustify};"><button type="button" data-mr-add-cart aria-label="${escapeHtml(
              mrLabel
            )}" style="${
              mrIconOnly || mrPrimary.paddingX !== undefined ? 'width:auto;' : 'width:100%;'
            } padding:${mrPadY}px ${mrPadX}px; border:0; border-radius:14px; background:${mrBtnBg}; color:${mrBtnFg}; font-size:13.5px; font-weight:800; display:inline-flex; align-items:center; justify-content:center; gap:8px; cursor:pointer; font-family:inherit; box-shadow:0 8px 18px -6px ${mrBtnBg}88; transition:background-color 0.2s, transform 0.12s;">${mrIconHtml}${
              mrIconOnly ? '' : `<span data-mr-add-cart-label>${escapeHtml(mrLabel)}</span>`
            }</button></div>\n`
        : '';

      const actionsHtml =
        mrPrimaryOn || waEnabled
          ? `${indent}    <div style="display:flex; flex-direction:column; gap:10px; padding-top:4px;">\n` +
            mrPrimaryActionHtml +
            (waEnabled
              ? `${indent}      <a data-mr-wa-link href="${escapeHtml(
                  initialWaUrl
                )}" target="_blank" rel="noopener noreferrer" style="width:100%; padding:11px 16px; border-radius:14px; background:#16A34A; color:#FFFFFF; font-size:13px; font-weight:700; display:flex; align-items:center; justify-content:center; gap:8px; text-decoration:none; box-sizing:border-box; box-shadow:0 6px 16px -6px rgba(22,163,74,0.55);">
${indent}        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>
${indent}        <span>${escapeHtml(waLabel)}</span>
${indent}      </a>\n`
              : '') +
            `${indent}    </div>\n`
          : '';

      const mrPayload = JSON.stringify({
        blockId: block.id,
        title,
        productSize,
        showProductSize,
        sliceCount,
        allowSliceSwitch,
        accentColor,
        dividerWidth,
        dividerColor,
        cartButtonLabel,
        cartButtonBg,
        floatingCartEnabled,
        waEnabled,
        waNumber,
        waIntro,
        waIncludeDetails,
        backActionType: c.mixRasaBackActionType || 'back',
        backTargetPageId: c.mixRasaBackTargetPageId || '',
        backUrl: sanitizeExternalUrl(c.mixRasaBackUrl) || '',
        selectedIds: selectedFlavors.map((f) => f.id),
        flavors: flavors.map((f) => ({
          id: f.id,
          name: f.name,
          price: f.price,
          image: f.image || '',
          imageScale: Math.max(50, Math.min(200, Number(f.imageScale ?? 100))),
          accentColor: f.accentColor || accentColor,
        })),
      }).replace(/<\//g, '<\\/');

      return `${indent}<div data-mix-rasa="${escapeHtml(
        block.id
      )}" style="${css}; position:relative; overflow:hidden; background:${cardBg}; border-radius:${radius}px; color:#0F172A; user-select:none;">
${indent}  <script type="application/json" data-mr-config>${mrPayload}</script>
${indent}  <div style="padding:16px 16px 20px; display:flex; flex-direction:column; gap:16px;">
${indent}    <div style="position:relative; display:flex; align-items:center; min-height:40px; ${
        centerHeader ? 'justify-content:center;' : 'justify-content:flex-start; gap:10px;'
      }">
${backBtnHtml}${indent}      <div style="min-width:0; ${
        centerHeader
          ? `text-align:center; width:100%; padding:0 ${showBackButton ? '40px' : '8px'}; box-sizing:border-box;`
          : 'text-align:left; flex:1;'
      }">
${indent}        <h3 style="margin:0; font-size:16px; font-weight:800; line-height:1.25; letter-spacing:-0.01em; color:#0F172A; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(
        title
      )}</h3>
${sizeSubtitleHtml}${indent}      </div>
${indent}    </div>
${descriptionHtml}${sliceSwitchHtml}${indent}    <div style="width:100%; display:flex; align-items:center; justify-content:center; padding:4px 0;">
${indent}      <div data-mr-main-preview style="position:relative; width:min(${previewSize}px, 72vw); height:min(${previewSize}px, 72vw); border-radius:9999px; overflow:hidden; background:#F8FAFC; box-shadow:0 14px 32px -10px rgba(15,23,42,0.24), 0 4px 12px rgba(15,23,42,0.08); flex-shrink:0;">${renderSplitSlices(
        true
      )}${buildSeamsSvg(dividerWidth)}</div>
${indent}    </div>
${indent}    <div data-mr-slots style="display:grid; grid-template-columns:repeat(${
        sliceCount === 3 ? 3 : 2
      }, minmax(0, 1fr)); gap:10px;">
${slotCardsHtml}
${indent}    </div>
${indent}    <div data-mr-picker style="display:none; border-radius:16px; border:1px solid #E2E8F0; background:#F8FAFC; padding:12px;">
${indent}      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:10px;">
${indent}        <span data-mr-picker-title style="font-size:11px; font-weight:700; color:#334155;">Pilih Rasa</span>
${indent}        <button type="button" data-mr-picker-close aria-label="Tutup pilihan rasa" style="width:24px; height:24px; border-radius:9999px; border:1px solid #E2E8F0; background:#FFFFFF; color:#64748B; display:flex; align-items:center; justify-content:center; cursor:pointer; font-size:12px; font-weight:700;">✕</button>
${indent}      </div>
${indent}      <div data-mr-picker-grid style="display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:8px;"></div>
${indent}    </div>
${indent}    <div style="display:flex; align-items:center; gap:14px; padding:2px 4px 0;">
${indent}      <div data-mr-mini-preview style="position:relative; width:54px; height:54px; border-radius:9999px; overflow:hidden; background:#F8FAFC; box-shadow:0 4px 10px -2px rgba(15,23,42,0.16); flex-shrink:0;">${renderSplitSlices(
        false
      )}${buildSeamsSvg(miniDividerWidth)}</div>
${indent}      <div style="min-width:0; flex:1; text-align:left;">
${indent}        <div style="font-size:11px; font-weight:600; color:#64748B; line-height:1.25;">Kombinasi Pilihan</div>
${indent}        <div data-mr-combined style="font-size:12px; font-weight:700; color:#1E293B; line-height:1.35; margin-top:2px;">${escapeHtml(
        combinedNames
      )}</div>
${indent}        <div style="font-size:10.5px; font-weight:500; color:#64748B; margin-top:4px;">Total Harga</div>
${indent}        <div data-mr-total style="font-size:18px; font-weight:900; color:#0F172A; line-height:1.2; font-variant-numeric:tabular-nums; letter-spacing:-0.01em;">${escapeHtml(
        formatMrRp(totalAmount)
      )}</div>
${indent}      </div>
${indent}    </div>
${actionsHtml}${indent}  </div>
${indent}</div>`;
    }

    case 'slide_mix_rasa': {
      const c = block.content;
      const flavors = Array.isArray(c.slideMixFlavors) ? c.slideMixFlavors : [];
      const title = (c.slideMixTitle || 'Pizza Mix Rasa').trim() || 'Pizza Mix Rasa';
      const showProductSize = c.slideMixShowProductSize !== false;
      const productSize = (c.slideMixProductSize || '35 cm').trim() || '35 cm';
      const effectiveProductSize = showProductSize ? productSize : '';
      const showDescription = Boolean(c.slideMixShowDescription);
      const descriptionText = (c.slideMixDescription || '').trim();
      const showBackButton = c.slideMixShowBackButton !== false;
      const backLabel = (c.slideMixBackLabel ?? 'Menu').trim();
      const centerHeader = c.slideMixCenterHeader !== false;
      const showDice = c.slideMixShowDiceButton !== false;
      const enableLoop = c.slideMixLoop !== false;
      const autoSlide = Boolean(c.slideMixAutoSlide);
      const autoSlideMs = Math.max(1500, Math.min(10000, Number(c.slideMixAutoSlideMs ?? 3200)));

      const rawPreviewSize = Math.max(150, Math.min(320, Number(c.slideMixPreviewSize ?? 236)));
      const rawPeekSize = Math.max(56, Math.min(160, Number(c.slideMixPeekSize ?? 102)));
      const peekOpacity = Math.max(10, Math.min(100, Number(c.slideMixPeekOpacity ?? 58))) / 100;
      const itemGap = Math.max(0, Math.min(64, Number(c.slideMixItemGap ?? 22)));
      const transitionMs = Math.max(180, Math.min(900, Number(c.slideMixTransitionMs ?? 420)));
      const dividerWidth = Math.max(0, Math.min(20, Number(c.slideMixDividerWidth ?? 4)));
      const dividerColor = sanitizeCssColor(c.slideMixDividerColor, '#FFFFFF');
      const cardBg = sanitizeCssColor(c.slideMixBgColor, '#FFFFFF');
      const accentColor = sanitizeCssColor(c.slideMixAccentColor, '#EA6314');
      const pricePrefix = (c.slideMixPricePrefix ?? 'Harga').trim() || 'Harga';
      const radius = Math.max(0, Math.min(36, Number(block.style?.borderRadius ?? 24)));

      const buttonSize: 'sm' | 'md' | 'lg' =
        c.slideMixButtonSize === 'sm' || c.slideMixButtonSize === 'lg'
          ? c.slideMixButtonSize
          : 'md';
      const buttonDisplay: 'icon_text' | 'icon_only' =
        c.slideMixButtonDisplay === 'icon_only' ? 'icon_only' : 'icon_text';
      const buttonLayout: 'stack' | 'row' = c.slideMixButtonLayout === 'row' ? 'row' : 'stack';

      const floatingCartEnabled = c.slideMixFloatingCartEnabled !== false;
      const cartButtonLabel =
        (c.slideMixCartButtonLabel || 'Gabungkan Rasa').trim() || 'Gabungkan Rasa';
      const cartButtonBg = sanitizeCssColor(c.slideMixFloatingCartBg, accentColor);

      const waEnabled = Boolean(c.slideMixWaEnabled);
      const waLabel =
        (c.slideMixWaLabel || 'Pesan via WhatsApp').trim() || 'Pesan via WhatsApp';
      const waNumber = normalizeWhatsappNumber(
        c.slideMixWaNumber || c.catalogWhatsappNumber || '6281234567890'
      );
      const waIntro =
        (c.slideMixWaIntro ?? 'Halo, saya ingin memesan:').trim() || 'Halo, saya ingin memesan:';
      const waIncludeDetails = c.slideMixWaIncludeDetails !== false;

      const adminCtaEnabled = Boolean(c.adminCtaEnabled);
      const adminCtaLabel = (c.adminCtaLabel || 'Tanya Admin').trim() || 'Tanya Admin';
      const adminCtaActionType = c.adminCtaActionType ?? 'whatsapp';
      const adminCtaBg = sanitizeCssColor(c.adminCtaBgColor, '#1E293B');
      const adminCtaWaNumber = normalizeWhatsappNumber(
        c.adminCtaWhatsappNumber || waNumber || '6281234567890'
      );
      const adminCtaWaMessage = (
        c.adminCtaWhatsappMessage || 'Halo Admin, saya ingin bertanya tentang produk ini:'
      ).trim();

      const parseSmrPrice = (raw?: string | number): number => {
        if (typeof raw === 'number' && Number.isFinite(raw)) return Math.max(0, Math.round(raw));
        const digits = String(raw || '').replace(/[^\d]/g, '');
        const parsed = Number(digits);
        return Number.isFinite(parsed) ? parsed : 0;
      };
      const formatSmrRp = (amount: number): string => {
        const safe = Math.max(0, Math.round(Number.isFinite(amount) ? amount : 0));
        return 'Rp' + safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
      };
      const buildSmrProductLabel = (t: string, sz: string): string => {
        const cleanTitle = t.trim() || 'Pizza Mix Rasa';
        const cleanSize = sz.trim();
        if (!cleanSize) return cleanTitle;
        if (cleanTitle.toLowerCase().includes(cleanSize.toLowerCase())) return cleanTitle;
        return `${cleanTitle} ${cleanSize}`.trim();
      };
      const wrapIdx = (idx: number, len: number): number => {
        if (len <= 0) return 0;
        return ((idx % len) + len) % len;
      };

      if (flavors.length === 0) {
        return `${indent}<div style="${css}; background:${cardBg}; border-radius:${radius}px; padding:24px; text-align:center; border:1px dashed #CBD5E1; color:#334155;">
${indent}  <div style="font-size:14px; font-weight:700;">Slide Mix Rasa</div>
${indent}  <div style="font-size:12px; color:#64748B; margin-top:4px;">Belum ada pilihan rasa yang ditambahkan.</div>
${indent}</div>`;
      }

      const total = flavors.length;
      const resolveIdx = (preferredId: string | undefined, fallbackIdx: number): number => {
        if (preferredId) {
          const found = flavors.findIndex((f) => f.id === preferredId);
          if (found !== -1) return found;
        }
        return wrapIdx(fallbackIdx, total);
      };

      const leftIdx = resolveIdx(c.slideMixDefaultLeftId, 0);
      const rightIdx = resolveIdx(c.slideMixDefaultRightId, total > 1 ? 1 : 0);
      const leftFlavor = flavors[leftIdx];
      const rightFlavor = flavors[rightIdx];
      const isSameFlavor = leftFlavor.id === rightFlavor.id;
      const totalAmount = parseSmrPrice(leftFlavor.price) + parseSmrPrice(rightFlavor.price);
      const headerLine = showProductSize ? `${title}, ${productSize}` : title;
      const productLabel = buildSmrProductLabel(title, effectiveProductSize);

      // Symmetric 3-product stage geometry (exact match with SlideMixRasaBlock.tsx)
      const ssrStageW = 360;
      const maxMainFit = Math.max(140, ssrStageW - 12);
      const fitRatio = rawPreviewSize > maxMainFit ? maxMainFit / rawPreviewSize : 1;
      const mainD = Math.round(rawPreviewSize * fitRatio);
      const peekD = Math.min(Math.round(rawPeekSize * fitRatio), Math.round(mainD * 0.78));
      const gapPx = Math.round(itemGap * (fitRatio < 0.85 ? 0.85 : 1));
      const padY = 14;
      const centerY = padY + peekD + gapPx + mainD / 2;
      const stepDist = mainD / 2 + gapPx + peekD / 2;
      const stageH = padY + peekD + gapPx + mainD + gapPx + peekD + padY;
      const peekScale = mainD > 0 ? peekD / mainD : 0.43;
      const sideLabelMaxW = Math.max(68, Math.floor(ssrStageW / 2 - peekD / 2 - 10));

      const initialWaMessage = waIncludeDetails
        ? [
            waIntro,
            '',
            `Produk: ${productLabel}`,
            '',
            'Kombinasi Rasa:',
            `1. ${leftFlavor.name || 'Rasa Kiri'}`,
            `2. ${rightFlavor.name || 'Rasa Kanan'}`,
            '',
            'Jumlah: 1',
            `Total: ${formatSmrRp(totalAmount)}`,
            '',
            'Mohon informasi pemesanannya. Terima kasih.',
          ].join('\n')
        : waIntro;
      const initialWaUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(initialWaMessage)}`;

      const wheelOffsets = total <= 1 ? [0] : [-2, -1, 0, 1, 2];
      const renderWheelSlotsHtml = (side: 'left' | 'right', centerVirtual: number): string => {
        return wheelOffsets
          .map((k) => {
            const itemVirtual = centerVirtual + k;
            if (!enableLoop && (itemVirtual < 0 || itemVirtual >= total)) return '';
            const flvIdx = enableLoop ? wrapIdx(itemVirtual, total) : itemVirtual;
            const flv = flavors[flvIdx];
            if (!flv) return '';

            const absPos = Math.abs(k);
            const yOffset =
              absPos <= 1
                ? k * stepDist
                : Math.sign(k) * (stepDist + (absPos - 1) * (peekD * 0.85 + gapPx));
            const scale =
              absPos <= 1
                ? 1 - absPos * (1 - peekScale)
                : Math.max(0.24, peekScale * (1 - (absPos - 1) * 0.28));
            const opacity =
              absPos <= 1
                ? 1 - absPos * (1 - peekOpacity)
                : Math.max(0, peekOpacity * (1 - (absPos - 1)));
            const zIndex = Math.max(1, Math.round(40 - absPos * 25));
            const isDominant = absPos < 0.45;
            const imgScale = Math.max(50, Math.min(200, Number(flv.imageScale ?? 100))) / 100;
            const imgScaleCss =
              imgScale !== 1
                ? ` transform:scale(${imgScale}); transform-origin:center center;`
                : '';
            const shadowCss = isDominant
              ? '0 18px 36px -12px rgba(15,23,42,0.28), 0 6px 14px rgba(15,23,42,0.10)'
              : '0 4px 12px rgba(15,23,42,0.08)';
            const inner = flv.image
              ? `<img src="${escapeHtml(flv.image)}" alt="${escapeHtml(
                  flv.name
                )}" referrerpolicy="no-referrer" draggable="false" style="width:100%; height:100%; object-fit:cover; display:block; user-select:none; pointer-events:none;${imgScaleCss}" />`
              : `<div style="width:100%; height:100%; display:flex; align-items:center; justify-content:center; color:#FFFFFF; font-size:14px; font-weight:700; pointer-events:none; background:${sanitizeCssColor(
                  flv.accentColor,
                  accentColor
                )};">${escapeHtml(flv.name.slice(0, 2).toUpperCase())}</div>`;

            return `${indent}          <div data-smr-slot-v="${itemVirtual}" data-smr-slot-k="${k}" style="position:absolute; left:50%; top:${centerY}px; width:${mainD}px; height:${mainD}px; z-index:${zIndex}; opacity:${opacity.toFixed(
              4
            )}; transform:translate3d(-50%, calc(-50% + ${yOffset.toFixed(
              2
            )}px), 0) scale(${scale.toFixed(
              4
            )}); transition:transform ${transitionMs}ms cubic-bezier(0.22,1,0.36,1), opacity ${transitionMs}ms cubic-bezier(0.22,1,0.36,1), box-shadow ${transitionMs}ms ease; border-radius:9999px; overflow:hidden; background:#F8FAFC; box-shadow:${shadowCss}; will-change:transform, opacity; pointer-events:${
              absPos <= 1.25 ? 'auto' : 'none'
            };${k === -1 || k === 1 ? ' cursor:pointer;' : ''}">${inner}</div>`;
          })
          .filter(Boolean)
          .join('\n');
      };

      const labelsInnerHtml = isSameFlavor
        ? `<div style="pointer-events:none; position:absolute; left:50%; top:${
            padY + peekD + gapPx / 2
          }px; transform:translate(-50%, -50%); padding:4px 12px; border-radius:9999px; text-align:center; max-width:84%; border:1px solid rgba(226,232,240,0.75); box-shadow:0 1px 4px rgba(15,23,42,0.06); background:rgba(255,255,255,0.92); backdrop-filter:blur(6px); -webkit-backdrop-filter:blur(6px); box-sizing:border-box;">
              <div style="font-size:12.5px; font-weight:800; color:#0F172A; line-height:1.2; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(
                leftFlavor.name
              )}</div>
              <div style="font-size:10px; font-weight:500; color:#64748B; line-height:1.2; margin-top:2px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(
                leftFlavor.subtitle?.trim() || 'Resep asli'
              )}</div>
            </div>`
        : `<div style="pointer-events:none; position:absolute; left:2px; top:${
            padY + Math.round(peekD * 0.52)
          }px; transform:translateY(-50%); max-width:${sideLabelMaxW}px; text-align:left;">
              <div style="font-size:12.5px; font-weight:700; color:#0F172A; line-height:1.2; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; text-shadow:0 1px 4px rgba(255,255,255,0.9);">${escapeHtml(
                leftFlavor.name
              )}</div>
              <div style="font-size:11px; font-weight:600; color:#64748B; margin-top:2px; font-variant-numeric:tabular-nums; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; text-shadow:0 1px 4px rgba(255,255,255,0.9);">${escapeHtml(
                formatSmrRp(parseSmrPrice(leftFlavor.price))
              )}</div>
            </div>
            <div style="pointer-events:none; position:absolute; right:2px; top:${
              padY + Math.round(peekD * 0.52)
            }px; transform:translateY(-50%); max-width:${sideLabelMaxW}px; text-align:right;">
              <div style="font-size:12.5px; font-weight:700; color:#0F172A; line-height:1.2; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; text-shadow:0 1px 4px rgba(255,255,255,0.9);">${escapeHtml(
                rightFlavor.name
              )}</div>
              <div style="font-size:11px; font-weight:600; color:#64748B; margin-top:2px; font-variant-numeric:tabular-nums; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; text-shadow:0 1px 4px rgba(255,255,255,0.9);">${escapeHtml(
                formatSmrRp(parseSmrPrice(rightFlavor.price))
              )}</div>
            </div>`;

      const backBtnHtml = showBackButton
        ? `${indent}      <button type="button" data-smr-back aria-label="${escapeHtml(
            backLabel || 'Kembali'
          )}" style="${
            centerHeader ? 'position:absolute; left:0; top:50%; transform:translateY(-50%); ' : ''
          }border:0; background:transparent; color:${accentColor}; display:inline-flex; align-items:center; gap:2px; font-size:12.5px; font-weight:700; cursor:pointer; padding:4px 4px 4px 0; flex-shrink:0; font-family:inherit;">
${indent}        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>
${backLabel ? `${indent}        <span>${escapeHtml(backLabel)}</span>\n` : ''}${indent}      </button>\n`
        : '';

      const descriptionHtml =
        showDescription && descriptionText
          ? `${indent}    <p data-smr-description style="margin:0 0 2px; font-size:11.5px; line-height:1.5; color:#64748B; white-space:pre-line; text-align:${
              centerHeader ? 'center' : 'left'
            };${centerHeader ? ' padding:0 8px;' : ''}">${escapeHtml(descriptionText)}</p>\n`
          : '';

      // Dynamic button size, display mode (icon_only vs icon_text), and layout (stack vs row)
      const isIconOnly = buttonDisplay === 'icon_only';
      const useRowLayout = isIconOnly || buttonLayout === 'row';
      const iconPx = isIconOnly
        ? buttonSize === 'sm'
          ? 16
          : buttonSize === 'lg'
          ? 22
          : 19
        : buttonSize === 'sm'
        ? 14
        : buttonSize === 'lg'
        ? 18
        : 16;
      const btnBaseStyle = isIconOnly
        ? buttonSize === 'sm'
          ? 'width:40px; height:40px; padding:0; border-radius:9999px; flex-shrink:0;'
          : buttonSize === 'lg'
          ? 'width:56px; height:56px; padding:0; border-radius:9999px; flex-shrink:0;'
          : 'width:48px; height:48px; padding:0; border-radius:9999px; flex-shrink:0;'
        : (useRowLayout ? 'flex:1 1 120px; min-width:120px; ' : 'width:100%; ') +
          (buttonSize === 'sm'
            ? 'padding:8px 14px; font-size:12px; border-radius:12px; gap:6px;'
            : buttonSize === 'lg'
            ? 'padding:14px 20px; font-size:14.5px; border-radius:16px; gap:10px;'
            : 'padding:10px 16px; font-size:13px; border-radius:12px; gap:8px;');
      const actionsContainerStyle = isIconOnly
        ? 'display:flex; flex-wrap:wrap; align-items:center; justify-content:center; gap:12px; margin-top:6px;'
        : useRowLayout
        ? 'display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin-top:6px;'
        : 'display:flex; flex-direction:column; gap:8px; margin-top:6px;';

      const cartSvg = `<svg data-smr-add-cart-icon viewBox="0 0 24 24" width="${iconPx}" height="${iconPx}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>`;
      const msgSvg = `<svg viewBox="0 0 24 24" width="${iconPx}" height="${iconPx}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>`;

      const safeBlockId = block.id.replace(/[^a-zA-Z0-9_-]/g, '');
      let adminBtnHtml = '';
      if (adminCtaEnabled) {
        const adminCommonStyle = `${btnBaseStyle} border:0; background:${adminCtaBg}; color:#FFFFFF; font-weight:700; display:flex; align-items:center; justify-content:center; cursor:pointer; font-family:inherit; box-sizing:border-box; box-shadow:0 6px 14px -6px ${adminCtaBg}66;`;
        const adminLabelHtml = isIconOnly
          ? ''
          : `\n${indent}        <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(
              adminCtaLabel
            )}</span>`;
        if (adminCtaActionType === 'sheet') {
          adminBtnHtml = `${indent}      <button type="button" data-sheet-open="sheet_act_${safeBlockId}" title="${escapeHtml(
            adminCtaLabel
          )}" aria-label="${escapeHtml(adminCtaLabel)}" style="${adminCommonStyle}">
${indent}        ${msgSvg}${adminLabelHtml}
${indent}      </button>\n`;
        } else if (adminCtaActionType === 'page' && c.adminCtaTargetPageId) {
          adminBtnHtml = `${indent}      <button type="button" data-open-page="${escapeHtml(
            c.adminCtaTargetPageId
          )}" title="${escapeHtml(adminCtaLabel)}" aria-label="${escapeHtml(
            adminCtaLabel
          )}" style="${adminCommonStyle}">
${indent}        ${msgSvg}${adminLabelHtml}
${indent}      </button>\n`;
        } else {
          const initialAdminWa = `https://wa.me/${adminCtaWaNumber}?text=${encodeURIComponent(
            `${adminCtaWaMessage} ${productLabel} (${leftFlavor.name} + ${rightFlavor.name}) - ${formatSmrRp(
              totalAmount
            )}`
          )}`;
          adminBtnHtml = `${indent}      <a data-smr-admin-wa href="${escapeHtml(
            initialAdminWa
          )}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(
            adminCtaLabel
          )}" aria-label="${escapeHtml(
            adminCtaLabel
          )}" style="${adminCommonStyle} text-decoration:none;">
${indent}        ${msgSvg}${adminLabelHtml}
${indent}      </a>\n`;
        }
      }

      const smrUnified = resolveUnifiedCardButtons({
        blockType: 'slide_mix_rasa',
        blockId: block.id,
        itemId: leftFlavor?.id,
        content: c,
        cartCheckout,
        themeAccent: accentColor,
        fallbackWaNumber: whatsappCenter?.mainPhone || waNumber,
      });
      const smrPrimary = smrUnified.primary;
      const smrPrimaryOn = smrPrimary.enabled && !smrUnified.isCardClickMode;
      const smrBg = sanitizeCssColor(smrPrimary.bgColor, cartButtonBg);
      const smrFg = sanitizeCssColor(smrPrimary.textColor, '#FFFFFF');
      const smrIconCol = sanitizeCssColor(smrPrimary.iconColor, smrFg);
      const smrIconOnly = Boolean(smrPrimary.iconOnly) || isIconOnly;
      const smrIconHtml =
        smrPrimary.icon !== 'none' || smrIconOnly
          ? renderOrderIconSvgHtml(
              smrPrimary.icon === 'none' ? 'shopping-cart' : smrPrimary.icon,
              smrIconCol,
              iconPx
            )
          : '';
      const smrLabel = smrPrimary.label || cartButtonLabel;
      const smrCustomPad =
        smrPrimary.paddingX !== undefined || smrPrimary.paddingY !== undefined
          ? `padding:${smrPrimary.paddingY ?? 10}px ${smrPrimary.paddingX ?? 16}px;`
          : '';
      const smrPrimaryStyle = `${btnBaseStyle} ${smrCustomPad} border:0; background:${smrBg}; color:${smrFg}; font-weight:800; display:flex; align-items:center; justify-content:center; cursor:pointer; font-family:inherit; box-sizing:border-box; box-shadow:0 8px 18px -6px ${smrBg}88; transition:background-color 0.2s, transform 0.12s;`;
      const smrPrimaryHtml = smrPrimaryOn
        ? smrPrimary.destination === 'direct_wa'
          ? `${indent}      <a data-smr-wa-link href="${escapeHtml(
              initialWaUrl
            )}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(
              smrLabel
            )}" aria-label="${escapeHtml(
              smrLabel
            )}" style="${smrPrimaryStyle} text-decoration:none;">
${indent}        ${smrIconHtml}${
              smrIconOnly
                ? ''
                : `\n${indent}        <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(
                    smrLabel
                  )}</span>`
            }
${indent}      </a>\n`
          : `${indent}      <button type="button" data-smr-add-cart title="${escapeHtml(
              smrLabel
            )}" aria-label="${escapeHtml(
              smrLabel
            )}" style="${smrPrimaryStyle}">
${indent}        ${smrIconHtml}${
              smrIconOnly
                ? ''
                : `\n${indent}        <span data-smr-add-cart-label style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(
                    smrLabel
                  )}</span>`
            }
${indent}      </button>\n`
        : '';

      const actionsHtml =
        smrPrimaryOn || waEnabled || adminCtaEnabled
          ? `${indent}    <div style="${actionsContainerStyle}">\n` +
            smrPrimaryHtml +
            (waEnabled
              ? `${indent}      <a data-smr-wa-link href="${escapeHtml(
                  initialWaUrl
                )}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(
                  waLabel
                )}" aria-label="${escapeHtml(
                  waLabel
                )}" style="${btnBaseStyle} background:#16A34A; color:#FFFFFF; font-weight:700; display:flex; align-items:center; justify-content:center; text-decoration:none; box-sizing:border-box; box-shadow:0 6px 16px -6px rgba(22,163,74,0.55);">
${indent}        ${msgSvg}${
                  isIconOnly
                    ? ''
                    : `\n${indent}        <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(
                        waLabel
                      )}</span>`
                }
${indent}      </a>\n`
              : '') +
            adminBtnHtml +
            `${indent}    </div>\n`
          : '';

      const diceBottomPx = Math.max(6, padY + Math.round((peekD - 40) / 2));
      const diceBtnHtml =
        showDice && total > 1
          ? `${indent}      <button type="button" data-smr-dice title="Acak Kombinasi Rasa" aria-label="Acak Kombinasi Rasa" style="position:absolute; right:4px; bottom:${diceBottomPx}px; z-index:48; width:40px; height:40px; border-radius:9999px; border:1px solid rgba(226,232,240,0.9); background:#FFFFFF; color:#334155; display:flex; align-items:center; justify-content:center; cursor:pointer; box-shadow:0 6px 18px rgba(15,23,42,0.14), 0 2px 6px rgba(15,23,42,0.08); transition:transform 0.3s ease;">
${indent}        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="12" height="12" x="2" y="10" rx="2" ry="2"/><path d="m17.92 14 3.5-3.5a2.24 2.24 0 0 0 0-3l-5-4.92a2.24 2.24 0 0 0-3 0L10 6"/><path d="M6 18h.01"/><path d="M10 14h.01"/><path d="M15 6h.01"/><path d="M18 9h.01"/></svg>
${indent}      </button>\n`
          : '';

      const smrPayload = JSON.stringify({
        blockId: block.id,
        title,
        productSize,
        showProductSize,
        pricePrefix,
        accentColor,
        previewSize: rawPreviewSize,
        peekSize: rawPeekSize,
        peekOpacity,
        itemGap,
        transitionMs,
        dividerWidth,
        dividerColor,
        buttonSize,
        buttonDisplay,
        buttonLayout,
        iconPx,
        enableLoop,
        autoSlide,
        autoSlideMs,
        cartButtonLabel,
        cartButtonBg,
        floatingCartEnabled,
        waEnabled,
        waNumber,
        waIntro,
        waIncludeDetails,
        adminCtaWaNumber,
        adminCtaWaMessage,
        backActionType: c.slideMixBackActionType || 'back',
        backTargetPageId: c.slideMixBackTargetPageId || '',
        backUrl: sanitizeExternalUrl(c.slideMixBackUrl) || '',
        leftIdx,
        rightIdx,
        flavors: flavors.map((f) => ({
          id: f.id,
          name: f.name,
          subtitle: f.subtitle || '',
          price: f.price,
          image: f.image || '',
          imageScale: Math.max(50, Math.min(200, Number(f.imageScale ?? 100))),
          accentColor: f.accentColor || accentColor,
        })),
      }).replace(/<\//g, '<\\/');

      return `${indent}<div data-slide-mix-rasa="${escapeHtml(
        block.id
      )}" style="${css}; position:relative; overflow:hidden; background:${cardBg}; border-radius:${radius}px; color:#0F172A; user-select:none;">
${indent}  <script type="application/json" data-smr-config>${smrPayload}</script>
${indent}  <div style="padding:14px 14px 16px; display:flex; flex-direction:column; gap:8px;">
${indent}    <div style="position:relative; display:flex; align-items:center; min-height:34px; ${
        centerHeader ? 'justify-content:center;' : 'justify-content:flex-start; gap:8px;'
      }">
${backBtnHtml}${indent}      <div style="min-width:0; ${
        centerHeader
          ? `text-align:center; width:100%; padding:0 ${showBackButton ? '56px' : '8px'}; box-sizing:border-box;`
          : 'text-align:left; flex:1;'
      }">
${indent}        <h3 style="margin:0; font-size:14.5px; font-weight:800; line-height:1.25; letter-spacing:-0.01em; color:#0F172A; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(
        headerLine
      )}</h3>
${indent}      </div>
${indent}    </div>
${descriptionHtml}${indent}    <div data-smr-stage style="position:relative; width:100%; height:${stageH}px; overflow:visible;">
${indent}      <div data-smr-col="left" role="slider" aria-label="Geser rasa kiri: ${escapeHtml(
        leftFlavor.name
      )}" style="position:absolute; inset:0; touch-action:none; clip-path:polygon(-100% -100%, 50% -100%, 50% 200%, -100% 200%); -webkit-clip-path:polygon(-100% -100%, 50% -100%, 50% 200%, -100% 200%); cursor:${
        total > 1 ? 'grab' : 'default'
      };">
${renderWheelSlotsHtml('left', leftIdx)}
${indent}      </div>
${indent}      <div data-smr-col="right" role="slider" aria-label="Geser rasa kanan: ${escapeHtml(
        rightFlavor.name
      )}" style="position:absolute; inset:0; touch-action:none; clip-path:polygon(50% -100%, 200% -100%, 200% 200%, 50% 200%); -webkit-clip-path:polygon(50% -100%, 200% -100%, 200% 200%, 50% 200%); cursor:${
        total > 1 ? 'grab' : 'default'
      };">
${renderWheelSlotsHtml('right', rightIdx)}
${indent}      </div>
${
  dividerWidth > 0
    ? `${indent}      <div data-smr-divider aria-hidden="true" style="pointer-events:none; position:absolute; left:50%; transform:translateX(-50%); top:${padY}px; bottom:${padY}px; width:${dividerWidth}px; background:${dividerColor}; z-index:45;"></div>\n`
    : ''
}${indent}      <div data-smr-labels style="position:absolute; inset:0; pointer-events:none; z-index:48;">
${indent}        ${labelsInnerHtml}
${indent}      </div>
${diceBtnHtml}${indent}    </div>
${indent}    <div data-smr-price style="text-align:center; padding-top:2px; font-size:14px; font-weight:800; color:#0F172A; font-variant-numeric:tabular-nums; letter-spacing:-0.01em;">${escapeHtml(
        `${pricePrefix} ${formatSmrRp(totalAmount)}`
      )}</div>
${actionsHtml}${indent}  </div>
${indent}</div>`;
    }

    case 'cart_button': {
      const c = block.content;
      const itemKey = `${escapeHtml(block.id)}::cb_${escapeHtml(block.id)}`;
      const rawPairKey = `${block.id}::cb_${block.id}`;
      const resolvedBtn = resolveStandaloneToolButtonStyle({
        blockId: block.id,
        blockOrderButtonId: c.actionOrderButtonId,
        cartCheckout,
        theme,
        fallbackLabel: c.cartButtonLabel,
        fallbackBg: c.cartAccentColor,
        preferBlockBgOverCenter: Boolean(c.cartAccentColor?.trim()),
        blockExtraButtons: c.cardActionButtons?.extraButtons,
        blockButtonsLayout: c.cardActionButtons?.buttonsLayout,
        fallbackWaPhone: whatsappCenter?.mainPhone,
      });
      const linkedOrderBtn = resolvedBtn.linkedOrderBtn;
      const accent = sanitizeCssColor(resolvedBtn.bgColor, theme.accentColor || '#059669');
      const btnTextCol = sanitizeCssColor(resolvedBtn.textColor, '#FFFFFF');
      const btnIconCol = sanitizeCssColor(resolvedBtn.iconColor, btnTextCol);
      const showInfo = c.cartShowProductInfo !== false;
      const hasProductSpec = Boolean(c.cartProductName?.trim());
      const prodNameRaw = (c.cartProductName || 'Produk Pilihan').trim();
      const prodName = escapeHtml(prodNameRaw);
      const prodDesc = escapeHtml((c.cartProductDesc || '').trim());
      const prodPriceRaw = (c.cartProductPrice || 'Rp 0').trim();
      const prodPrice = escapeHtml(prodPriceRaw);
      const btnLabel = escapeHtml(resolvedBtn.label);
      const isIconOnly = resolvedBtn.iconOnly;
      const iconHtml =
        resolvedBtn.icon !== 'none' || isIconOnly
          ? renderOrderIconSvgHtml(
              resolvedBtn.icon === 'none' ? 'shopping-bag' : resolvedBtn.icon,
              btnIconCol,
              14
            )
          : '';
      const btnPadY = resolvedBtn.paddingY ?? (isIconOnly ? 9 : 8);
      const btnPadX = resolvedBtn.paddingX ?? (isIconOnly ? 9 : 14);
      const cartExtraExport = buildExportExtraBtnsFromResolved(resolvedBtn.extraButtons, {
        itemTitle: prodNameRaw,
        itemPrice: prodPriceRaw,
        fallbackWaNumber: whatsappCenter?.mainPhone,
        storeName: cartCheckout?.storeName,
        iconSize: 13,
      });
      const hasCartExtras = cartExtraExport.length > 0;
      const btnSizeCss = isIconOnly
        ? resolvedBtn.paddingX !== undefined || resolvedBtn.paddingY !== undefined
          ? `padding:${btnPadY}px ${btnPadX}px;`
          : 'width:36px; height:36px; padding:0;'
        : `${showInfo && !hasCartExtras ? '' : 'width:100%; '}padding:${btnPadY}px ${btnPadX}px;`;
      const standaloneJustify = resolveToolButtonAlignCss(resolvedBtn.buttonPosition);
      const imgHtml = c.cartProductImage
        ? `<img src="${escapeHtml(
            c.cartProductImage
          )}" alt="${prodName}" referrerpolicy="no-referrer" style="width:44px; height:44px; border-radius:8px; object-fit:cover; flex-shrink:0; border:1px solid rgba(148,163,184,0.3);" />`
        : '';
      const infoHtml = showInfo
        ? `<div style="display:flex; align-items:center; gap:10px; min-width:0; flex:1;">${imgHtml}<div style="min-width:0; flex:1;"><div style="font-size:12.5px; font-weight:700; line-height:1.3;">${prodName}</div>${
            prodDesc
              ? `<div style="font-size:11px; opacity:0.72; line-height:1.35; margin-top:2px;">${prodDesc}</div>`
              : ''
          }<div style="font-size:12.5px; font-weight:800; color:${accent}; margin-top:3px; font-variant-numeric:tabular-nums;">${prodPrice}</div></div></div>`
        : '';
      const btnInnerHtml = `${iconHtml}${isIconOnly ? '' : `<span>${btnLabel}</span>`}`;
      const btnBaseCss = `display:inline-flex; align-items:center; justify-content:center; gap:6px; ${btnSizeCss} border-radius:9999px; border:0; background:${accent}; color:${btnTextCol}; font-size:12px; font-weight:700; cursor:pointer; font-family:inherit; box-sizing:border-box;`;

      if (!resolvedBtn.hasAnyVisibleButton) {
        if (!showInfo) return '';
        return `${indent}<div data-cart-button="${escapeHtml(
          block.id
        )}" style="${css}; display:flex; align-items:center; justify-content:space-between; gap:10px; text-align:left;">
${indent}  ${infoHtml}
${indent}</div>`;
      }

      let primaryCartHtml = '';
      if (resolvedBtn.enabled) {
        if (linkedOrderBtn?.destination === 'direct_wa') {
          const waContact = resolveItemWaContact(
            cartCheckout,
            block.id,
            whatsappCenter?.mainPhone,
            block.id,
            linkedOrderBtn.id
          );
          const waDigits = normalizeWhatsappNumber(
            waContact.phone || whatsappCenter?.mainPhone || '6281234567890'
          );
          const waMsg = buildDirectWaOrderMessage({
            template: c.actionOrderMessage || linkedOrderBtn.waMessageTemplate,
            orderTypeLabel: linkedOrderBtn.label,
            productTitle: showInfo || hasProductSpec ? prodNameRaw : undefined,
            productPrice: showInfo || hasProductSpec ? prodPriceRaw : undefined,
            storeName: cartCheckout?.storeName,
          });
          const waHref = waDigits
            ? `https://wa.me/${waDigits}?text=${encodeURIComponent(waMsg)}`
            : '#';
          primaryCartHtml = `<a href="${escapeHtml(waHref)}" target="_blank" rel="noopener noreferrer" aria-label="${btnLabel}" style="${btnBaseCss} text-decoration:none;">${btnInnerHtml}</a>`;
        } else if (!showInfo && !hasProductSpec) {
          primaryCartHtml = `<button type="button" data-open-cart="1" aria-label="${btnLabel}" style="${btnBaseCss}">${btnInnerHtml}</button>`;
        } else {
          primaryCartHtml = `<button type="button" data-fnb-add="${itemKey}" data-add-display="inline-flex" aria-label="${btnLabel}" style="${btnBaseCss}">${btnInnerHtml}</button>
${indent}    <div data-fnb-stepper="${itemKey}" style="display:none; align-items:center; gap:8px; padding:4px 6px; border-radius:9999px; border:1px solid ${accent}; background:#FFFFFF;">
${indent}      <button type="button" data-fnb-dec="${itemKey}" aria-label="Kurangi" style="width:24px; height:24px; border-radius:9999px; border:0; background:#F1F5F9; color:#0F172A; font-size:14px; font-weight:700; cursor:pointer; display:flex; align-items:center; justify-content:center;">-</button>
${indent}      <span data-fnb-qty="${itemKey}" style="min-width:18px; text-align:center; font-size:12px; font-weight:800; color:#0F172A; font-variant-numeric:tabular-nums;">0</span>
${indent}      <button type="button" data-fnb-inc="${itemKey}" aria-label="Tambah" style="width:24px; height:24px; border-radius:9999px; border:0; background:${accent}; color:${btnTextCol}; font-size:14px; font-weight:700; cursor:pointer; display:flex; align-items:center; justify-content:center;">+</button>
${indent}    </div>`;
        }
      }

      if (hasCartExtras) {
        const multiHtml = renderExportMultiActionBarHtml({
          primaryHtml: primaryCartHtml,
          extraBtns: cartExtraExport,
          buttonsLayout: resolvedBtn.buttonsLayout,
          pairKey: showInfo || hasProductSpec ? rawPairKey : '',
          fontSize: 12,
        });
        return `${indent}<div data-cart-button="${escapeHtml(
          block.id
        )}" style="${css}; display:flex; flex-direction:column; gap:10px; text-align:left;">
${infoHtml ? `${indent}  ${infoHtml}\n` : ''}${indent}  <div style="width:100%;">
${indent}    ${multiHtml}
${indent}  </div>
${indent}</div>`;
      }

      return `${indent}<div data-cart-button="${escapeHtml(
        block.id
      )}" style="${css}; display:flex; align-items:center; justify-content:${
        showInfo ? 'space-between' : standaloneJustify
      }; gap:10px; text-align:left;">
${infoHtml ? `${indent}  ${infoHtml}\n` : ''}${indent}  <div style="flex-shrink:0;${
        showInfo ? '' : ` width:100%; display:flex; justify-content:${standaloneJustify};`
      }">
${indent}    ${primaryCartHtml}
${indent}  </div>
${indent}</div>`;
    }

    case 'consult_button': {
      const c = block.content;
      const explicitMappedId =
        cartCheckout?.itemOrderButtonMap?.[block.id] || c.actionOrderButtonId;
      const linkedOrderBtn = explicitMappedId
        ? resolveItemOrderButton(cartCheckout, block.id, c.actionOrderButtonId)
        : undefined;
      const resolvedConsult = resolveStandaloneToolButtonStyle({
        blockId: block.id,
        blockOrderButtonId: c.actionOrderButtonId,
        cartCheckout,
        theme,
        fallbackLabel: c.consultButtonLabel?.trim() || linkedOrderBtn?.label || 'Tanya Admin',
        fallbackBg: c.consultAccentColor,
        fallbackIcon: 'message-circle',
        preferBlockBgOverCenter: Boolean(c.consultAccentColor?.trim()),
        blockExtraButtons: c.cardActionButtons?.extraButtons,
        blockButtonsLayout: c.cardActionButtons?.buttonsLayout,
        fallbackWaPhone: whatsappCenter?.mainPhone,
      });
      const accent = sanitizeCssColor(resolvedConsult.bgColor, theme.accentColor || '#059669');
      const btnTextCol = sanitizeCssColor(resolvedConsult.textColor, '#FFFFFF');
      const btnIconCol = sanitizeCssColor(resolvedConsult.iconColor, btnTextCol);
      const showInfo = c.consultShowInfo !== false;
      const titleRaw = c.consultTitle?.trim() || 'Konsultasi Admin';
      const title = escapeHtml(titleRaw);
      const desc = escapeHtml(c.consultSubtitle?.trim() || '');
      const btnLabel = escapeHtml(
        resolvedConsult.hasCustomItemStyle
          ? resolvedConsult.label
          : c.consultButtonLabel?.trim() || linkedOrderBtn?.label || 'Tanya Admin'
      );
      const isIconOnly = resolvedConsult.iconOnly;
      const imgUrl = sanitizeExternalUrl(c.consultImage, '');
      const avatarChatSvg = renderOrderIconSvgHtml('message-circle', accent, 16);
      const btnIconHtml =
        resolvedConsult.icon !== 'none' || isIconOnly
          ? renderOrderIconSvgHtml(
              resolvedConsult.icon === 'none'
                ? 'message-circle'
                : resolvedConsult.hasCustomItemStyle || Boolean(explicitMappedId)
                ? resolvedConsult.icon
                : 'message-circle',
              btnIconCol,
              14
            )
          : '';
      const btnInnerHtml = `${btnIconHtml}${isIconOnly ? '' : `<span>${btnLabel}</span>`}`;
      const btnPadY = resolvedConsult.paddingY ?? (isIconOnly ? 9 : 8);
      const btnPadX = resolvedConsult.paddingX ?? (isIconOnly ? 9 : 14);
      const consultExtraExport = buildExportExtraBtnsFromResolved(resolvedConsult.extraButtons, {
        itemTitle: titleRaw,
        fallbackWaNumber: whatsappCenter?.mainPhone,
        storeName: cartCheckout?.storeName,
        iconSize: 13,
      });
      const hasConsultExtras = consultExtraExport.length > 0;
      const btnSizeCss = isIconOnly
        ? resolvedConsult.paddingX !== undefined || resolvedConsult.paddingY !== undefined
          ? `padding:${btnPadY}px ${btnPadX}px;`
          : 'width:36px; height:36px; padding:0;'
        : `${showInfo && !hasConsultExtras ? '' : 'width:100%; '}padding:${btnPadY}px ${btnPadX}px;`;
      const standaloneJustify = resolveToolButtonAlignCss(resolvedConsult.buttonPosition);
      const imgHtml = imgUrl
        ? `<img src="${escapeHtml(imgUrl)}" alt="${title}" style="width:44px; height:44px; border-radius:12px; object-fit:cover; flex-shrink:0;" />`
        : `<div style="width:44px; height:44px; border-radius:12px; background:${accent}18; color:${accent}; display:flex; align-items:center; justify-content:center; flex-shrink:0;">${avatarChatSvg}</div>`;
      const infoHtml = showInfo
        ? `<div style="display:flex; align-items:center; gap:10px; min-width:0; flex:1;">${imgHtml}<div style="min-width:0; flex:1;"><div style="font-size:13px; font-weight:700; line-height:1.3;">${title}</div>${
            desc
              ? `<div style="font-size:11px; opacity:0.75; line-height:1.35; margin-top:2px;">${desc}</div>`
              : ''
          }</div></div>`
        : '';
      const btnBaseCss = `display:inline-flex; align-items:center; justify-content:center; gap:6px; ${btnSizeCss} border-radius:9999px; border:0; background:${accent}; color:${btnTextCol}; font-size:12px; font-weight:700; cursor:pointer; font-family:inherit; box-sizing:border-box;`;

      let actionBtnHtml = resolvedConsult.enabled
        ? `<button type="button" data-consult-open="consult" aria-label="${btnLabel}" style="${btnBaseCss}">${btnInnerHtml}</button>`
        : '';

      if (resolvedConsult.enabled && linkedOrderBtn?.destination === 'direct_wa') {
        const waContact = resolveItemWaContact(
          cartCheckout,
          block.id,
          whatsappCenter?.mainPhone,
          block.id,
          linkedOrderBtn.id
        );
        const waDigits = normalizeWhatsappNumber(
          waContact.phone || whatsappCenter?.mainPhone || '6281234567890'
        );
        const waMsg = buildDirectWaOrderMessage({
          template: c.actionOrderMessage || linkedOrderBtn.waMessageTemplate,
          orderTypeLabel: linkedOrderBtn.label,
          storeName: cartCheckout?.storeName,
        });
        const waHref = waDigits
          ? `https://wa.me/${waDigits}?text=${encodeURIComponent(waMsg)}`
          : '#';
        actionBtnHtml = `<a href="${escapeHtml(waHref)}" target="_blank" rel="noopener noreferrer" aria-label="${btnLabel}" style="${btnBaseCss} text-decoration:none;">${btnInnerHtml}</a>`;
      } else if (resolvedConsult.enabled && linkedOrderBtn?.destination === 'loop_pesanan') {
        actionBtnHtml = `<button type="button" data-open-cart="1" aria-label="${btnLabel}" style="${btnBaseCss}">${btnInnerHtml}</button>`;
      }

      if (!resolvedConsult.hasAnyVisibleButton) {
        if (!showInfo) return '';
        return `${indent}<div data-consult-button="${escapeHtml(
          block.id
        )}" style="${css}; display:flex; align-items:center; justify-content:space-between; gap:10px; text-align:left;">
${indent}  ${infoHtml}
${indent}</div>`;
      }

      if (hasConsultExtras) {
        const multiConsultHtml = renderExportMultiActionBarHtml({
          primaryHtml: actionBtnHtml,
          extraBtns: consultExtraExport,
          buttonsLayout: resolvedConsult.buttonsLayout,
          fontSize: 12,
        });
        return `${indent}<div data-consult-button="${escapeHtml(block.id)}" style="${css}; display:flex; flex-direction:column; gap:10px; text-align:left;">
${infoHtml ? `${indent}  ${infoHtml}\n` : ''}${indent}  <div style="width:100%;">
${indent}    ${multiConsultHtml}
${indent}  </div>
${indent}</div>`;
      }

      return `${indent}<div data-consult-button="${escapeHtml(block.id)}" style="${css}; display:flex; align-items:center; justify-content:${
        showInfo ? 'space-between' : standaloneJustify
      }; gap:10px; text-align:left;">
${infoHtml ? `${indent}  ${infoHtml}\n` : ''}${indent}  <div style="flex-shrink:0;${
        showInfo ? '' : ` width:100%; display:flex; justify-content:${standaloneJustify};`
      }">
${indent}    ${actionBtnHtml}
${indent}  </div>
${indent}</div>`;
    }

    case 'showcase_card': {
      const c = block.content;
      const variant = c.cardVariant ?? 'news_banner';
      const gradFrom = sanitizeCssColor(c.cardGradientFrom, '#F59E0B');
      const gradTo = sanitizeCssColor(c.cardGradientTo, '#D97706');
      const accent = sanitizeCssColor(c.cardAccentColor, theme.accentColor || '#2563EB');
      const fg = sanitizeCssColor(c.cardTextColor, '#FFFFFF');
      const radius = inUnifiedCard ? 0 : Math.max(8, block.style.borderRadius || 14);
      const hiddenSubs = c.hiddenSubLayers ?? [];
      const deletedSubs = c.deletedSubLayers ?? [];
      const isSubOff = (id: string) => hiddenSubs.includes(id) || deletedSubs.includes(id);
      const scPeVis = resolveProductElementsVisibility(c, 'showcase_card');
      const hideDefaultContent = Boolean(c.cardHideDefaultContent) || isSubOff('card_body');
      const hideDefaultFooter = Boolean(c.cardHideDefaultFooter) || isSubOff('card_footer');
      const isMediaOff = isSubOff('card_media') || !scPeVis.media;
      const isHeaderOff = isSubOff('card_header');
      const headerSt = c.subLayerStyles?.card_header;
      const cardHeaderHtml =
        !isHeaderOff && c.cardHeaderTitle?.trim()
          ? `<div style="padding:${headerSt?.padding ?? 8}px 12px; font-size:${headerSt?.fontSize ?? 11}px; font-weight:${headerSt?.fontWeightCss ?? '700'};${
              headerSt?.fontStyle ? ` font-style:${headerSt.fontStyle};` : ''
            } background:${sanitizeCssColor(headerSt?.backgroundColor, 'rgba(15,23,42,0.12)')}; color:${sanitizeCssColor(headerSt?.textColor, fg)}; border-bottom:1px solid rgba(255,255,255,0.15);">${escapeHtml(c.cardHeaderTitle.trim())}</div>`
          : '';

      const bodyChildren = block.children ?? [];
      const footerChildren = c.cardFooterBlocks ?? [];
      const hasBodyChildren = bodyChildren.length > 0;
      const hasFooterChildren = footerChildren.length > 0;
      const bodyZoneTextColor =
        variant === 'membership_ticket' || variant === 'activity_post'
          ? theme.textColor
          : fg;

      const bodySlotHtml = hasBodyChildren
        ? `<div data-card-zone="body" style="width:100%; display:flex; flex-direction:column; gap:6px;">${bodyChildren
            .map((ch) => renderBlockHtml(ch, theme, advance, indent + '  ', bodyZoneTextColor))
            .join('\n')}</div>`
        : '';
      const footerSlotHtml = !isSubOff('card_footer') && hasFooterChildren
        ? `<div data-card-zone="footer" style="width:100%; display:flex; flex-direction:column; gap:6px;">${footerChildren
            .map((ch) => renderBlockHtml(ch, theme, advance, indent + '  ', fg))
            .join('\n')}</div>`
        : '';
      const optionalAccentStripHtml = footerSlotHtml
        ? `<div style="background:${accent}; color:${fg}; padding:10px 12px; width:100%;">${footerSlotHtml}</div>`
        : '';

      const hasUniversalAction = Boolean(c.actionType && c.actionType !== 'none');
      const actionUrl =
        hasUniversalAction || hasBodyChildren || hasFooterChildren
          ? ''
          : sanitizeExternalUrl(c.cardActionUrl, '');
      const wrapAnchor = (inner: string) =>
        actionUrl &&
        variant !== 'store_card' &&
        variant !== 'popout_product' &&
        variant !== 'activity_post'
          ? `<a href="${escapeHtml(actionUrl)}" target="_blank" rel="noopener noreferrer" style="display:block; text-decoration:none; color:inherit;">${inner}</a>`
          : inner;

      const imgZoom = Math.max(50, Math.min(250, c.cardImageZoom ?? 100));
      const imgFit =
        c.cardImageFit ??
        (variant === 'badge_tile' || variant === 'store_card' || variant === 'popout_product'
          ? 'contain'
          : 'cover');
      const imgRadius = Math.max(0, Math.min(48, c.cardImageRadius ?? 12));
      const imgTransformCss =
        imgZoom !== 100
          ? ` transform: scale(${(imgZoom / 100).toFixed(2)}); transform-origin: center center;`
          : '';

      const titleSize = c.cardTitleSize ?? block.style.fontSize;
      const subtitleSize = c.cardSubtitleSize;
      const titleClampCss = buildLineClampCss(c.cardTitleLines ?? block.style.maxLines);
      const subClampCss = buildLineClampCss(c.cardSubtitleLines);
      const textGap = Math.max(0, Math.min(20, c.cardTextGap ?? block.style.paragraphGap ?? 4));
      const lh = c.cardLineHeight ?? block.style.lineHeight;
      const ls = c.cardLetterSpacing ?? block.style.letterSpacing;
      const typoExtra = `${lh ? ` line-height: ${lh};` : ''}${ls ? ` letter-spacing: ${ls}px;` : ''}`;

      let cardHtml = '';
      if (variant === 'quote_banner') {
        const isLeft = c.cardImagePosition === 'left';
        const mediaW = Math.max(48, Math.min(180, c.cardMediaSize ?? 86));
        const mediaH = Math.max(64, Math.min(260, c.cardMediaHeight ?? 104));
        const imgHtml = !isMediaOff && c.cardImage
          ? `<div style="width:${mediaW}px; height:${mediaH}px; flex-shrink:0; border-radius:${imgRadius}px; overflow:hidden; background:rgba(255,255,255,0.15); border:1px solid rgba(255,255,255,0.2); align-self:flex-end;"><img src="${escapeHtml(
              c.cardImage
            )}" alt="${escapeHtml(c.cardTitle || 'Tokoh')}" referrerpolicy="no-referrer" style="width:100%; height:100%; object-fit:${imgFit}; object-position:top; display:block;${imgTransformCss}" /></div>`
          : '';
        const defaultRow = !hideDefaultContent
          ? `<div style="display:flex; flex-direction:${
              isLeft ? 'row-reverse' : 'row'
            }; align-items:flex-end; justify-content:space-between; gap:8px; text-align:${
              isLeft ? 'right' : 'left'
            }; width:100%;"><div style="flex:1; min-width:0; display:flex; flex-direction:column; justify-content:space-between; gap:${Math.max(
              6,
              textGap
            )}px;">${
              c.cardQuote?.trim()
                ? `<p style="margin:0; font-size:${subtitleSize ?? 11}px; line-height:${
                    lh ?? 1.38
                  }; font-weight:500;${ls ? ` letter-spacing:${ls}px;` : ''}${
                    subClampCss ? ` ${subClampCss}` : ''
                  }">${escapeHtml(c.cardQuote)}</p>`
                : ''
            }<div style="display:flex; flex-direction:column; gap:${textGap}px;">${
              c.cardTitle?.trim()
                ? `<div style="font-size:${titleSize ?? 11.5}px; font-weight:800; line-height:${
                    lh ?? 1.25
                  };${ls ? ` letter-spacing:${ls}px;` : ''}${
                    titleClampCss ? ` ${titleClampCss}` : ''
                  }">${escapeHtml(c.cardTitle)}</div>`
                : ''
            }${
              c.cardSubtitle?.trim()
                ? `<div style="font-size:${subtitleSize ?? 9.5}px; opacity:0.9; line-height:${
                    lh ?? 1.25
                  };${ls ? ` letter-spacing:${ls}px;` : ''}${
                    subClampCss ? ` ${subClampCss}` : ''
                  }">${escapeHtml(c.cardSubtitle)}</div>`
                : ''
            }</div></div>${imgHtml}</div>`
          : imgHtml;
        cardHtml = wrapAnchor(
          `<div style="background:linear-gradient(135deg, ${gradFrom}, ${gradTo}); border-radius:${radius}px; overflow:hidden; color:${fg}; display:flex; flex-direction:column; min-height:${Math.max(
            118,
            block.style.minHeight || 0
          )}px; box-shadow:0 2px 8px rgba(15,23,42,0.1);">${cardHeaderHtml}<div style="padding:12px 14px 10px; display:flex; flex-direction:column; gap:8px; flex:1;">${defaultRow}${bodySlotHtml}</div>${optionalAccentStripHtml}</div>`
        );
      } else if (variant === 'news_banner') {
        const boxHeightCss = c.cardMediaHeight
          ? `height:${Math.max(90, Math.min(360, c.cardMediaHeight))}px;`
          : 'aspect-ratio:16/9;';
        const mediaSection = !isMediaOff || !hideDefaultContent
          ? `<div style="position:relative; ${boxHeightCss} width:100%; background:#E2E8F0; overflow:hidden;">${
              !isMediaOff && c.cardImage
                ? `<img src="${escapeHtml(c.cardImage)}" alt="${escapeHtml(
                    c.cardTitle || 'Berita'
                  )}" referrerpolicy="no-referrer" style="width:100%; height:100%; object-fit:${imgFit}; display:block;${imgTransformCss}" />`
                : ''
            }${
              !hideDefaultContent
                ? `<div style="position:absolute; left:0; right:0; bottom:0; padding:20px 12px 8px; background:linear-gradient(180deg, rgba(0,0,0,0) 0%, ${accent}EE 62%, ${accent} 100%); color:${fg}; text-align:center; display:flex; flex-direction:column; gap:${textGap}px;"><div style="font-size:${
                    titleSize ?? 11.5
                  }px; font-weight:700;${typoExtra || ' line-height:1.35;'}${
                    titleClampCss ? ` ${titleClampCss}` : ''
                  }">${escapeHtml(c.cardTitle || 'Judul Informasi')}</div>${
                    c.cardSubtitle?.trim()
                      ? `<div style="font-size:${subtitleSize ?? 10}px; opacity:0.9;${typoExtra}${
                          subClampCss ? ` ${subClampCss}` : ''
                        }">${escapeHtml(c.cardSubtitle)}</div>`
                      : ''
                  }</div>`
                : ''
            }</div>`
          : '';
        const customBody = bodySlotHtml
          ? `<div style="padding:10px 12px;">${bodySlotHtml}</div>`
          : '';
        cardHtml = wrapAnchor(
          `<div style="position:relative; border-radius:${radius}px; overflow:hidden; background:#FFFFFF; box-shadow:0 2px 8px rgba(15,23,42,0.08); display:flex; flex-direction:column;">${cardHeaderHtml}${mediaSection}${customBody}${optionalAccentStripHtml}</div>`
        );
      } else if (variant === 'event_poster') {
        const boxHeightCss = c.cardMediaHeight
          ? `height:${Math.max(100, Math.min(360, c.cardMediaHeight))}px;`
          : 'aspect-ratio:3/4;';
        const trimmedEventTitle = (c.cardTitle ?? '').trim();
        const trimmedEventSubtitle = (c.cardSubtitle ?? '').trim();
        const footerSubSt = c.subLayerStyles?.card_footer;
        const bodySubSt = c.subLayerStyles?.card_body;
        const footerBgCss =
          footerSubSt?.backgroundColor && footerSubSt.backgroundColor !== 'transparent'
            ? sanitizeCssColor(footerSubSt.backgroundColor, accent)
            : accent;
        const footerFgCss = sanitizeCssColor(footerSubSt?.textColor, fg);
        const effTitleSize = bodySubSt?.fontSize ?? titleSize ?? 10.5;
        const posterMedia = !isMediaOff
          ? `<div style="${boxHeightCss} width:100%; background:#F1F5F9; overflow:hidden;">${
              c.cardImage
                ? `<img src="${escapeHtml(c.cardImage)}" alt="${escapeHtml(
                    trimmedEventTitle || 'Event'
                  )}" referrerpolicy="no-referrer" style="width:100%; height:100%; object-fit:${imgFit}; display:block;${imgTransformCss}" />`
                : ''
            }</div>`
          : '';
        const customBody = bodySlotHtml
          ? `<div style="padding:10px 12px; width:100%;">${bodySlotHtml}</div>`
          : '';
        const defaultFooter =
          !hideDefaultFooter && !hideDefaultContent && (trimmedEventTitle || trimmedEventSubtitle)
            ? `${
                trimmedEventTitle
                  ? `<div style="font-size:${effTitleSize}px; font-weight:700;${
                      typoExtra || ' line-height:1.3;'
                    }${titleClampCss ? ` ${titleClampCss}` : ''}">${escapeHtml(
                      trimmedEventTitle
                    )}</div>`
                  : ''
              }${
                trimmedEventSubtitle
                  ? `<div style="font-size:${subtitleSize ?? 9.5}px; opacity:0.9;${typoExtra}${
                      subClampCss ? ` ${subClampCss}` : ''
                    }">${escapeHtml(trimmedEventSubtitle)}</div>`
                  : ''
              }`
            : '';
        const footerBar =
          defaultFooter || footerSlotHtml
            ? `<div style="background:${footerBgCss}; color:${footerFgCss}; padding:8px; text-align:center; display:flex; flex-direction:column; gap:${Math.max(
                4,
                textGap
              )}px;">${defaultFooter}${footerSlotHtml}</div>`
            : '';
        cardHtml = wrapAnchor(
          `<div style="border-radius:${radius}px; border:2px solid ${accent}; overflow:hidden; background:#FFFFFF; box-shadow:0 2px 8px rgba(15,23,42,0.08); display:flex; flex-direction:column;">${cardHeaderHtml}${posterMedia}${customBody}${footerBar}</div>`
        );
      } else if (variant === 'badge_tile') {
        const boxSize = Math.max(32, Math.min(200, c.cardMediaSize ?? 52));
        const mediaEl =
          !isMediaOff && c.cardImage
            ? `<div style="width:${boxSize}px; height:${boxSize}px; border-radius:${imgRadius}px; overflow:hidden; background:rgba(255,255,255,0.15); border:1px solid rgba(255,255,255,0.25); flex-shrink:0;"><img src="${escapeHtml(
                c.cardImage
              )}" alt="${escapeHtml(
                c.cardTitle || 'Badge'
              )}" referrerpolicy="no-referrer" style="width:100%; height:100%; object-fit:${imgFit}; display:block;${imgTransformCss}" /></div>`
            : '';
        const defaultBody = !hideDefaultContent
          ? `<div style="width:100%; display:flex; flex-direction:column; gap:${textGap}px;"><div style="font-size:${
              titleSize ?? 11
            }px; font-weight:700; white-space:pre-line;${typoExtra || ' line-height:1.25;'}${
              titleClampCss ? ` ${titleClampCss}` : ''
            }">${escapeHtml(c.cardTitle || 'Sertifikasi')}</div>${
              c.cardSubtitle?.trim()
                ? `<div style="font-size:${subtitleSize ?? 9.5}px; opacity:0.9;${typoExtra}${
                    subClampCss ? ` ${subClampCss}` : ''
                  }">${escapeHtml(c.cardSubtitle)}</div>`
                : ''
            }</div>`
          : '';
        cardHtml = wrapAnchor(
          `<div style="background:linear-gradient(180deg, ${gradFrom} 0%, ${gradTo} 100%); border-radius:${radius}px; overflow:hidden; color:${fg}; min-height:${Math.max(
            124,
            block.style.minHeight || 0
          )}px; display:flex; flex-direction:column; text-align:center; box-shadow:0 2px 8px rgba(15,23,42,0.1);">${cardHeaderHtml}<div style="padding:12px 8px; flex:1; display:flex; flex-direction:column; align-items:center; justify-content:space-between; gap:8px;">${mediaEl}${defaultBody}${bodySlotHtml}</div>${optionalAccentStripHtml}</div>`
        );
      } else if (variant === 'store_card') {
        const boxSize = Math.max(36, Math.min(200, c.cardMediaSize ?? 72));
        const itemKey = `${escapeHtml(block.id)}::sc_${escapeHtml(block.id)}`;
        const playHtml =
          !hideDefaultContent && c.cardShowPlayIcon !== false
            ? `<span style="position:absolute; top:8px; right:8px; width:20px; height:20px; border-radius:9999px; background:rgba(255,255,255,0.3); display:flex; align-items:center; justify-content:center; color:#FFFFFF;"><svg viewBox="0 0 24 24" width="10" height="10" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg></span>`
            : '';
        const storeBtn = buildExportItemPrimaryBtn({
          blockType: 'showcase_card',
          blockId: block.id,
          itemId: block.id,
          itemTitle: c.cardTitle || 'Nama Produk',
          itemPrice: c.cardPrice || '',
          content: c,
          cartCheckout,
          themeAccent: theme.accentColor || '#059669',
          fallbackWaNumber: whatsappCenter?.mainPhone || c.cardWhatsappNumber,
          iconSize: 13,
        });
        const storePadY = storeBtn.py ?? (storeBtn.iconOnly ? 6 : 5);
        const storePadX = storeBtn.px ?? (storeBtn.iconOnly ? 6 : 11);
        const storeBtnStyle = `display:inline-flex; align-items:center; justify-content:center; gap:5px; padding:${storePadY}px ${storePadX}px; border-radius:9999px; border:0; background:${storeBtn.bg}; color:${storeBtn.fg}; font-size:10.5px; font-weight:700; cursor:pointer; font-family:inherit; text-decoration:none;`;
        const storeBtnInner = `${storeBtn.iconSvg}${
          storeBtn.iconOnly ? '' : `<span>${escapeHtml(storeBtn.label)}</span>`
        }`;
        const storePrimaryHtml = storeBtn.on
          ? storeBtn.dest === 'direct_wa' && storeBtn.waHref
            ? `<a href="${escapeHtml(storeBtn.waHref)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(
                storeBtn.label
              )}" style="${storeBtnStyle}">${storeBtnInner}</a>`
            : `<button type="button" data-fnb-add="${itemKey}" data-add-display="inline-flex" aria-label="${escapeHtml(
                storeBtn.label
              )}" style="${storeBtnStyle}">${storeBtnInner}</button><div data-fnb-stepper="${itemKey}" style="display:none; align-items:center; gap:6px; padding:2px 6px; border-radius:9999px; background:#FFFFFF; color:#0F172A;"><button type="button" data-fnb-dec="${itemKey}" style="width:20px; height:20px; border-radius:9999px; border:0; background:#F1F5F9; color:#0F172A; font-weight:700; cursor:pointer;">-</button><span data-fnb-qty="${itemKey}" style="min-width:14px; text-align:center; font-size:11px; font-weight:700;">0</span><button type="button" data-fnb-inc="${itemKey}" style="width:20px; height:20px; border-radius:9999px; border:0; background:${storeBtn.bg}; color:${storeBtn.fg}; font-weight:700; cursor:pointer;">+</button></div>`
          : '';
        const storeActionsInner = renderExportMultiActionBarHtml({
          primaryHtml: storePrimaryHtml,
          extraBtns: storeBtn.extraBtns,
          buttonsLayout: storeBtn.buttonsLayout,
          pairKey: `${block.id}::sc_${block.id}`,
          fontSize: 10.5,
        });
        const cartHtml =
          !hideDefaultContent && (storeBtn.on || storeBtn.extraBtns.length > 0) && !c.universalCartEnabled
            ? `<div style="width:100%; padding-top:4px; display:flex; justify-content:center;" data-cart-stop-link="1">${storeActionsInner}</div>`
            : '';
        const storeMediaEl =
          !isMediaOff && c.cardImage
            ? `<div style="width:${boxSize}px; height:${boxSize}px; margin-top:8px; border-radius:${imgRadius}px; overflow:hidden; background:rgba(255,255,255,0.15); border:1px solid rgba(255,255,255,0.25); flex-shrink:0;"><img src="${escapeHtml(
                c.cardImage
              )}" alt="${escapeHtml(
                c.cardTitle || 'Produk'
              )}" referrerpolicy="no-referrer" style="width:100%; height:100%; object-fit:${imgFit}; display:block;${imgTransformCss}" /></div>`
            : '';
        const defaultStoreBody = !hideDefaultContent
          ? `<div style="width:100%; display:flex; flex-direction:column; gap:${textGap}px;"><div style="font-size:${
              titleSize ?? 13
            }px; font-weight:800;${typoExtra || ' line-height:1.25;'}${
              titleClampCss ? ` ${titleClampCss}` : ''
            }">${escapeHtml(c.cardTitle || 'Nama Produk')}</div>${
              c.cardSubtitle?.trim()
                ? `<div style="font-size:${subtitleSize ?? 10}px; opacity:0.9;${typoExtra}${
                    subClampCss ? ` ${subClampCss}` : ''
                  }">${escapeHtml(c.cardSubtitle)}</div>`
                : ''
            }${
              c.cardPrice?.trim()
                ? `<div style="font-size:11px; font-weight:600; opacity:0.95; font-variant-numeric:tabular-nums;">${escapeHtml(
                    c.cardPrice
                  )}</div>`
                : ''
            }</div>${cartHtml}`
          : '';
        cardHtml = `<div style="position:relative; background:linear-gradient(180deg, ${gradFrom} 0%, ${gradTo} 100%); border-radius:${radius}px; overflow:hidden; color:${fg}; min-height:${Math.max(
          168,
          block.style.minHeight || 0
        )}px; display:flex; flex-direction:column; text-align:center; box-shadow:0 2px 8px rgba(15,23,42,0.1);">${cardHeaderHtml}${playHtml}<div style="padding:12px 10px; flex:1; display:flex; flex-direction:column; align-items:center; justify-content:space-between; gap:8px;">${storeMediaEl}${defaultStoreBody}${bodySlotHtml}</div>${optionalAccentStripHtml}</div>`;
      } else if (variant === 'popout_product') {
        const mediaW = Math.max(88, Math.min(240, c.cardMediaSize ?? 150));
        const mediaH = Math.round(mediaW * 0.78);
        const itemKey = `${escapeHtml(block.id)}::sc_${escapeHtml(block.id)}`;
        const showAccentLine = c.cardPopoutAccentLine !== false;
        const popUnified = resolveUnifiedCardButtons({
          blockType: 'showcase_card',
          blockId: block.id,
          itemId: block.id,
          content: c,
          cartCheckout,
          themeAccent: theme.accentColor || '#059669',
          fallbackWaNumber: whatsappCenter?.mainPhone || c.cardWhatsappNumber,
        });
        const popBtn = buildExportItemPrimaryBtn({
          blockType: 'showcase_card',
          blockId: block.id,
          itemId: block.id,
          itemTitle: c.cardTitle || 'Produk Pilihan',
          itemPrice: c.cardPrice || '',
          content: c,
          cartCheckout,
          themeAccent: theme.accentColor || '#059669',
          fallbackWaNumber: whatsappCenter?.mainPhone || c.cardWhatsappNumber,
          iconSize: 14,
        });
        const cartPos =
          popUnified.buttonPosition ||
          c.cardPopoutCartPosition ||
          'bottom-left';
        const cartLayout = c.cardPopoutCartLayout ?? 'horizontal';
        const isVerticalStepper = cartLayout === 'vertical';
        const pop = resolveImagePopoutMetrics(c, {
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
        const popVars = `--pop-x:${pop.offsetX}px;--pop-y:${pop.offsetY}px;--pop-rot:${pop.rotate}deg;--pop-scale:${pop.scale.toFixed(
          3
        )};--pop-shadow:${pop.dropShadowCss};--pop-shadow-hover:${pop.hoverDropShadowCss};`;
        const cartPosCss =
          cartPos === 'top-left'
            ? 'position:absolute; top:10px; left:10px; z-index:35;'
            : cartPos === 'top-center'
            ? 'position:absolute; top:10px; left:50%; transform:translateX(-50%); z-index:35;'
            : cartPos === 'top-right'
            ? 'position:absolute; top:10px; right:10px; z-index:35;'
            : cartPos === 'middle-left'
            ? 'position:absolute; top:50%; left:10px; transform:translateY(-50%); z-index:35;'
            : cartPos === 'middle-center'
            ? 'position:absolute; top:50%; left:50%; transform:translate(-50%,-50%); z-index:35;'
            : cartPos === 'middle-right'
            ? 'position:absolute; top:50%; right:10px; transform:translateY(-50%); z-index:35;'
            : cartPos === 'bottom-right'
            ? 'position:absolute; bottom:10px; right:10px; z-index:35;'
            : cartPos === 'bottom-center'
            ? 'position:relative; margin-top:auto; padding-top:12px; z-index:35; align-self:center;'
            : 'position:relative; margin-top:auto; padding-top:12px; z-index:35; align-self:flex-start;';
        const popBodyTopPad =
          cartPos === 'top-left' || cartPos === 'top-center' ? '48px' : '14px';
        const stepperLayoutCss = isVerticalStepper
          ? 'flex-direction:column; gap:4px; padding:6px 4px;'
          : 'flex-direction:row; gap:5px; padding:2px 6px;';
        const popSizeCss = popBtn.iconOnly
          ? popBtn.px !== null || popBtn.py !== null
            ? `padding:${popBtn.py ?? 8}px ${popBtn.px ?? 8}px;`
            : 'width:32px; height:32px; padding:0;'
          : `padding:${popBtn.py ?? 6}px ${popBtn.px ?? 12}px;`;
        const popBtnStyle = `display:inline-flex; align-items:center; justify-content:center; gap:5px; ${popSizeCss} border-radius:9999px; border:0; background:${popBtn.bg}; color:${popBtn.fg}; font-size:11px; font-weight:700; line-height:1; cursor:pointer; font-family:inherit; text-decoration:none; box-shadow:0 4px 10px rgba(15,23,42,0.18);`;
        const popBtnInner = `${popBtn.iconSvg}${
          popBtn.iconOnly ? '' : `<span>${escapeHtml(popBtn.label)}</span>`
        }`;
        const popPrimaryHtml = popBtn.on
          ? popBtn.dest === 'direct_wa' && popBtn.waHref
            ? `<a href="${escapeHtml(popBtn.waHref)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(
                popBtn.label
              )}" style="${popBtnStyle}">${popBtnInner}</a>`
            : `<button type="button" data-fnb-add="${itemKey}" data-add-display="inline-flex" aria-label="${escapeHtml(
                popBtn.label
              )}" style="${popBtnStyle}">${popBtnInner}</button><div data-fnb-stepper="${itemKey}" style="display:none; ${stepperLayoutCss} align-items:center; border-radius:9999px; background:rgba(255,255,255,0.96); color:#0F172A; box-shadow:0 4px 12px rgba(15,23,42,0.18);"><button type="button" data-fnb-dec="${itemKey}" style="width:20px; height:20px; border-radius:9999px; border:0; background:#F1F5F9; color:#0F172A; font-weight:700; cursor:pointer;">-</button><span data-fnb-qty="${itemKey}" style="min-width:14px; text-align:center; font-size:11px; font-weight:700;${isVerticalStepper ? ' line-height:1; padding:2px 0;' : ''}">0</span><button type="button" data-fnb-inc="${itemKey}" style="width:20px; height:20px; border-radius:9999px; border:0; background:${popBtn.bg}; color:${popBtn.fg}; font-weight:700; cursor:pointer;">+</button></div>`
          : '';
        const popActionsInner = renderExportMultiActionBarHtml({
          primaryHtml: popPrimaryHtml,
          extraBtns: popBtn.extraBtns,
          buttonsLayout: popBtn.buttonsLayout,
          pairKey: `${block.id}::sc_${block.id}`,
          fontSize: 11,
          inline: true,
        });
        const cartHtml =
          !hideDefaultContent && (popBtn.on || popBtn.extraBtns.length > 0) && !c.universalCartEnabled
            ? `<div style="${cartPosCss}" data-cart-stop-link="1">${popActionsInner}</div>`
            : '';
        const popMediaEl =
          !isMediaOff && c.cardImage
            ? `<div style="position:absolute; right:0; bottom:0; width:${mediaW}px; height:${mediaH}px; z-index:20; display:flex; align-items:center; justify-content:center; overflow:visible; pointer-events:none;"><img src="${escapeHtml(
                c.cardImage
              )}" alt="${escapeHtml(
                c.cardTitle || 'Produk 3D'
              )}" referrerpolicy="no-referrer" class="lynk-popout-card-img" style="width:100%; height:100%; object-fit:${imgFit}; display:block; ${popVars}" /></div>`
            : '';
        const accentLineHtml = showAccentLine
          ? `<span aria-hidden="true" style="display:block; margin-top:8px; width:1.5px; height:44px; border-radius:9999px; background:${fg}; opacity:0.28;"></span>`
          : '';
        const resolvePopTextCss = (
          mode: 'normal' | 'bold' | 'italic' | 'bold_italic' | undefined,
          fallbackWeight: number
        ) => {
          if (mode === 'normal') return 'font-weight:400; font-style:normal;';
          if (mode === 'bold') return `font-weight:${fallbackWeight >= 800 ? 800 : 700}; font-style:normal;`;
          if (mode === 'italic') return 'font-weight:400; font-style:italic;';
          if (mode === 'bold_italic') return `font-weight:${fallbackWeight >= 800 ? 800 : 700}; font-style:italic;`;
          return `font-weight:${fallbackWeight}; font-style:normal;`;
        };
        const popTitleCss = resolvePopTextCss(c.cardTitleStyle, 800);
        const popPriceCss = resolvePopTextCss(c.cardPriceStyle, 600);
        const popSubCss = resolvePopTextCss(c.cardSubtitleStyle, 400);
        const popPriceSize = c.cardPriceSize ?? subtitleSize ?? 12;
        const popSubSize = subtitleSize ?? 10.5;
        const defaultPopBody = !hideDefaultContent
          ? `<div style="position:relative; z-index:10; width:100%; display:flex; flex-direction:column; align-items:flex-start; text-align:left; gap:${Math.max(
              2,
              textGap
            )}px;"><div style="font-size:${
              titleSize ?? 15.5
            }px; ${popTitleCss} letter-spacing:-0.01em; padding-right:24px;${
              typoExtra || ' line-height:1.18;'
            }${titleClampCss ? ` ${titleClampCss}` : ''}">${escapeHtml(
              c.cardTitle || 'Produk Pilihan'
            )}</div>${
              c.cardPrice?.trim() && !c.universalCartEnabled
                ? `<div style="font-size:${popPriceSize}px; ${popPriceCss} opacity:0.85; font-variant-numeric:tabular-nums;">${escapeHtml(
                    c.cardPrice
                  )}</div>`
                : ''
            }${
              c.cardSubtitle?.trim()
                ? `<div style="font-size:${popSubSize}px; ${popSubCss} opacity:0.8; max-width:78%;${typoExtra}${
                    subClampCss ? ` ${subClampCss}` : ''
                  }">${escapeHtml(c.cardSubtitle)}</div>`
                : ''
            }${accentLineHtml}</div>`
          : '';
        const innerPopCard = `<div style="position:relative; padding-right:14px; padding-bottom:10px; overflow:visible;"><div class="lynk-popout-card${
          pop.hoverFloat3D ? ' has-float-3d' : ''
        }" style="position:relative; background:linear-gradient(160deg, ${gradFrom} 0%, ${gradTo} 100%); border-radius:${radius}px; overflow:visible; color:${fg}; min-height:${Math.max(
          208,
          block.style.minHeight || 0
        )}px; display:flex; flex-direction:column; justify-content:space-between; box-shadow:0 14px 26px -12px rgba(15,23,42,0.24);">${cardHeaderHtml}<div style="position:relative; padding:${popBodyTopPad} 14px 12px 14px; flex:1; display:flex; flex-direction:column; justify-content:space-between;">${defaultPopBody}${bodySlotHtml}${cartHtml}</div>${popMediaEl}${optionalAccentStripHtml}</div></div>`;
        cardHtml = actionUrl
          ? `<a href="${escapeHtml(actionUrl)}" target="_blank" rel="noopener noreferrer" style="display:block; text-decoration:none; color:inherit;">${innerPopCard}</a>`
          : innerPopCard;
      } else if (variant === 'activity_post') {
        const avatarSize = Math.max(32, Math.min(96, c.cardMediaSize ?? 42));
        const galH = c.cardMediaHeight
          ? `height:${Math.max(56, Math.min(200, c.cardMediaHeight))}px;`
          : 'aspect-ratio:1/1;';
        const gallery = (c.cardGalleryImages ?? []).filter(Boolean).slice(0, 6);
        const moreUrl = sanitizeExternalUrl(c.cardMoreUrl || c.cardActionUrl, '');
        const moreLabel = escapeHtml((c.cardMoreLabel || 'Selengkapnya').trim());
        const galHtml = !isMediaOff && gallery.length
          ? `<div style="display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:6px;">${gallery
              .map(
                (src, i) =>
                  `<div style="${galH} border-radius:${imgRadius}px; overflow:hidden; background:#F1F5F9;"><img src="${escapeHtml(
                    src
                  )}" alt="Foto ${i + 1}" referrerpolicy="no-referrer" style="width:100%; height:100%; object-fit:${imgFit}; display:block;${imgTransformCss}" /></div>`
              )
              .join('')}</div>`
          : '';
        const defaultActivityBody = !hideDefaultContent
          ? `<div style="display:flex; align-items:center; gap:10px;">${
              !isMediaOff && c.cardImage
                ? `<img src="${escapeHtml(c.cardImage)}" alt="${escapeHtml(
                    c.cardTitle || 'Profil'
                  )}" referrerpolicy="no-referrer" style="width:${avatarSize}px; height:${avatarSize}px; border-radius:9999px; object-fit:${imgFit}; flex-shrink:0; border:1px solid #E2E8F0;" />`
                : ''
            }<div style="min-width:0; flex:1; display:flex; flex-direction:column; gap:${textGap}px;"><div style="font-size:${
              titleSize ?? 13
            }px; font-weight:800;${typoExtra || ' line-height:1.25;'}${
              titleClampCss ? ` ${titleClampCss}` : ''
            }">${escapeHtml(c.cardTitle || 'Nama Pengurus')}</div>${
              c.cardSubtitle?.trim()
                ? `<div style="font-size:${subtitleSize ?? 11}px; opacity:0.7;${typoExtra}${
                    subClampCss ? ` ${subClampCss}` : ''
                  }">${escapeHtml(c.cardSubtitle)}</div>`
                : ''
            }</div></div><div style="display:flex; align-items:center; justify-content:space-between; gap:8px; font-size:11px; opacity:0.75;"><span>${escapeHtml(
              c.cardQuote?.trim() || c.cardHeaderTitle?.trim() || 'Judul Kegiatan'
            )}</span>${
              c.cardDate?.trim()
                ? `<span style="flex-shrink:0; font-variant-numeric:tabular-nums;">${escapeHtml(
                    c.cardDate
                  )}</span>`
                : ''
            }</div>${galHtml}<div style="display:flex; align-items:center; justify-content:space-between; font-size:11px; padding-top:2px;">${
              moreUrl
                ? `<a href="${escapeHtml(
                    moreUrl
                  )}" target="_blank" rel="noopener noreferrer" style="color:${accent}; font-weight:600; text-decoration:none;">${moreLabel}</a>`
                : `<span style="color:${accent}; font-weight:600;">${moreLabel}</span>`
            }${
              c.cardViews?.trim()
                ? `<span style="display:inline-flex; align-items:center; gap:4px; opacity:0.65; font-variant-numeric:tabular-nums;"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg><span>${escapeHtml(
                    c.cardViews
                  )}</span></span>`
                : ''
            }</div>`
          : '';
        cardHtml = `<div style="border-radius:${radius}px; overflow:hidden; border:1px solid ${theme.borderColor}; background:${theme.cardBg}; color:${theme.textColor}; display:flex; flex-direction:column; text-align:left; box-shadow:0 1px 4px rgba(15,23,42,0.06);">${cardHeaderHtml}<div style="padding:12px; display:flex; flex-direction:column; gap:10px;">${defaultActivityBody}${bodySlotHtml}</div>${optionalAccentStripHtml}</div>`;
      } else {
        // membership_ticket (Dual-Zone: White Upper Body + Colored Lower Strip)
        const feeRows = (c.cardFeeItems ?? [])
          .map(
            (fee) =>
              `<div style="display:flex; align-items:center; justify-content:space-between; gap:8px; font-size:11.5px; font-weight:600; color:#0284C7;"><span>${escapeHtml(
                fee.label
              )}</span><span style="flex-shrink:0; font-variant-numeric:tabular-nums;">: ${escapeHtml(
                fee.value
              )}</span></div>`
          )
          .join('');
        const totalLabel = escapeHtml((c.cardTotalLabel || 'Total :').trim());
        const totalValue = escapeHtml(
          (c.cardTotalValue || c.cardPrice || 'Rp. 500.000,-').trim()
        );
        const defaultUpperHtml = !hideDefaultContent
          ? `<div style="text-align:center; color:#0284C7; font-size:${
              titleSize ?? 13.5
            }px; font-weight:800;${typoExtra}${
              titleClampCss ? ` ${titleClampCss}` : ''
            }">${escapeHtml(c.cardTitle || 'Anggota Pratama')}</div>${
              c.cardSubtitle?.trim()
                ? `<div style="text-align:center; font-size:${
                    subtitleSize ?? 11
                  }px; color:#64748B;${typoExtra}${
                    subClampCss ? ` ${subClampCss}` : ''
                  }">${escapeHtml(c.cardSubtitle)}</div>`
                : ''
            }${feeRows}`
          : '';
        const defaultLowerHtml = !hideDefaultFooter
          ? `<div style="display:flex; align-items:center; justify-content:center; gap:8px; font-size:13.5px; font-weight:800;"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></svg><span>${totalLabel}</span><span style="font-variant-numeric:tabular-nums;">${totalValue}</span></div>`
          : '';
        const lowerStripHtml =
          !hideDefaultFooter || footerSlotHtml
            ? `<div style="position:relative;"><span aria-hidden="true" style="position:absolute; left:-10px; top:-10px; width:20px; height:20px; border-radius:9999px; background:#F1F5F9; border:1px solid #E2E8F0;"></span><span aria-hidden="true" style="position:absolute; right:-10px; top:-10px; width:20px; height:20px; border-radius:9999px; background:#F1F5F9; border:1px solid #E2E8F0;"></span><div style="background:${accent}; color:${fg}; padding:12px 16px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:8px;">${defaultLowerHtml}${footerSlotHtml}</div></div>`
            : '';
        cardHtml = wrapAnchor(
          `<div style="position:relative; border-radius:${radius}px; overflow:hidden; background:#FFFFFF; border:1px solid #E2E8F0; box-shadow:0 2px 8px rgba(15,23,42,0.08); text-align:left;">${cardHeaderHtml}<div style="padding:14px 16px 16px; display:flex; flex-direction:column; gap:${Math.max(
            6,
            textGap
          )}px;">${defaultUpperHtml}${bodySlotHtml}</div>${lowerStripHtml}</div>`
        );
      }

      return `${indent}<div data-showcase-card="${escapeHtml(variant)}" style="${css}">${cardHtml}</div>`;
    }

    case 'back_button': {
      const c = block.content;
      const s = block.style;
      const bg = sanitizeCssColor(c.backButtonBg, '#F1F5F9');
      const fg = sanitizeCssColor(c.backButtonText, '#0F172A');
      const iconColor = sanitizeCssColor(c.backButtonIconColor || c.backButtonText, fg);
      const label = escapeHtml((c.backButtonLabel || 'Kembali').trim());
      const target = escapeHtml((c.backTargetPageId || '').trim());
      const justify =
        s.align === 'center'
          ? 'center'
          : s.align === 'right'
          ? 'flex-end'
          : 'flex-start';
      const radius = Math.max(0, Math.min(9999, Math.round(s.borderRadius ?? 12)));
      const fontSize = Math.max(11, Math.min(24, Math.round(s.fontSize ?? 13)));
      const padTop = s.paddingTop ?? Math.max(6, Math.min(24, s.padding || 8));
      const padBottom = s.paddingBottom ?? Math.max(6, Math.min(24, s.padding || 8));
      const padLeft = s.paddingLeft ?? s.paddingX ?? 14;
      const padRight = s.paddingRight ?? s.paddingX ?? 14;
      const borderWidth = s.borderWidth > 0 ? s.borderWidth : 1;
      const borderStyle = s.borderStyle ?? 'solid';
      const borderColor =
        s.borderWidth > 0 ? sanitizeCssColor(s.borderColor, 'rgba(15,23,42,0.1)') : 'rgba(15,23,42,0.1)';
      const borderCss =
        borderStyle === 'none' ? 'border: none;' : `border: ${borderWidth}px ${borderStyle} ${borderColor};`;
      const iconId = c.backButtonIcon ?? 'arrow-left';
      const iconSvg =
        iconId === 'none' && !c.buttonIconUrl
          ? ''
          : `<span style="display: inline-flex; color: ${iconColor};">${renderButtonIconSvgString(
              iconId,
              Math.max(12, fontSize),
              c.buttonIconUrl
            )}</span>`;
      return `${indent}<div style="${css}; display: flex; justify-content: ${justify};">
${indent}  <button type="button" class="lynk-back-btn" data-page-back="1" data-back-target="${target}" style="display: inline-flex; align-items: center; gap: 6px; padding: ${padTop}px ${padRight}px ${padBottom}px ${padLeft}px; border-radius: ${radius}px; ${borderCss} background: ${bg}; color: ${fg}; font-size: ${fontSize}px; font-weight: 700; cursor: pointer; font-family: inherit;">${iconSvg}<span>${label}</span></button>
${indent}</div>`;
    }
  }
}

export interface ExportedCatalogConfig {
  productType: CatalogProductType;
  detailEnabled: boolean;
  cartEnabled: boolean;
  whatsappNumber: string;
  storeName: string;
  whatsappIntro: string;
  askCustomerInfo: boolean;
  customerFields: CatalogCustomerField[];
  shippingEnabled: boolean;
  shippingSectionTitle?: string;
  shippingOptions: CatalogShippingOptionConfig[];
  pickupNote: string;
  shippingNote: string;
  whatsappFormat?: WhatsappCheckoutFormatConfig;
  items: NonNullable<BuilderBlock['content']['catalogItems']>;
}

export function collectCatalogData(
  blocks: BuilderBlock[],
  out: Record<string, ExportedCatalogConfig>,
  cartCheckout?: GlobalCartCheckoutConfig,
  theme?: PageTheme
) {
  blocks.forEach((blk) => {
    const anyOrderBtnOn = isBlockAnyOrderButtonEnabled(blk, cartCheckout, theme);
    if (blk.type === 'catalog') {
      out[blk.id] = {
        productType: blk.content.catalogProductType ?? 'physical',
        detailEnabled: blk.content.catalogDetailEnabled ?? true,
        cartEnabled: anyOrderBtnOn,
        whatsappNumber: blk.content.catalogWhatsappNumber ?? '6281234567890',
        storeName: blk.content.catalogStoreName ?? '',
        whatsappIntro:
          blk.content.catalogWhatsappIntro ?? 'Halo, saya ingin memesan produk berikut:',
        askCustomerInfo: blk.content.catalogAskCustomerInfo ?? true,
        customerFields: resolveCatalogCustomerFields(blk.content),
        shippingEnabled: blk.content.catalogShippingEnabled ?? true,
        shippingOptions: resolveCatalogShippingOptions(blk.content),
        pickupNote: blk.content.catalogPickupNote ?? '',
        shippingNote:
          blk.content.catalogShippingNote?.trim() ||
          'Biaya makanan / pesanan tidak termasuk biaya kirim (kurir).',
        items: blk.content.catalogItems ?? [],
      };
    } else if (blk.type === 'fnb_catalog') {
      out[blk.id] = {
        productType: 'physical',
        detailEnabled: false,
        cartEnabled: true,
        whatsappNumber: blk.content.catalogWhatsappNumber ?? '6281234567890',
        storeName: blk.content.catalogStoreName ?? '',
        whatsappIntro:
          blk.content.catalogWhatsappIntro ?? 'Halo, saya ingin memesan menu berikut:',
        askCustomerInfo: blk.content.catalogAskCustomerInfo ?? true,
        customerFields: resolveCatalogCustomerFields({
          catalogProductType: 'physical',
          catalogCustomerFields: blk.content.catalogCustomerFields,
        }),
        shippingEnabled: blk.content.catalogShippingEnabled ?? true,
        shippingOptions: resolveCatalogShippingOptions(blk.content),
        pickupNote: '',
        shippingNote: 'Biaya makanan / pesanan tidak termasuk biaya kirim (kurir).',
        items: (blk.content.fnbItems ?? []).map((it) => ({
          id: it.id,
          title: it.title,
          subtitle: it.category || '',
          price: it.price,
          unitSold: 0,
          image: it.image || '',
          url: '#',
          ctaLabel: 'Tambah',
          badge: it.badge,
          description: it.description,
          productType: 'physical' as CatalogProductType,
        })),
      };
    } else if (blk.type === 'fnb_hero_slider' && anyOrderBtnOn) {
      out[blk.id] = {
        productType: 'physical',
        detailEnabled: false,
        cartEnabled: true,
        whatsappNumber:
          blk.content.fnbSliderWhatsappNumber ??
          blk.content.catalogWhatsappNumber ??
          '6281234567890',
        storeName: blk.content.fnbSliderStoreName ?? blk.content.catalogStoreName ?? '',
        whatsappIntro:
          blk.content.catalogWhatsappIntro ?? 'Halo, saya ingin memesan menu berikut:',
        askCustomerInfo: blk.content.catalogAskCustomerInfo ?? true,
        customerFields: resolveCatalogCustomerFields({
          catalogProductType: 'physical',
          catalogCustomerFields: blk.content.catalogCustomerFields,
        }),
        shippingEnabled: blk.content.catalogShippingEnabled ?? true,
        shippingOptions: resolveCatalogShippingOptions(blk.content),
        pickupNote: '',
        shippingNote: 'Biaya makanan / pesanan tidak termasuk biaya kirim (kurir).',
        items: (blk.content.fnbSliderItems ?? []).map((it) => ({
          id: it.id,
          title: it.title,
          subtitle: it.subtitle || '',
          price: it.price,
          unitSold: 0,
          image: it.image || '',
          url: it.url || '#',
          ctaLabel: 'Tambah',
          badge: it.badge,
          description: it.description || it.subtitle || '',
          variants: it.variants || '',
          productType: 'physical' as CatalogProductType,
        })),
      };
    } else if (blk.type === 'culinary_spin_slider' && anyOrderBtnOn) {
      out[blk.id] = {
        productType: 'physical',
        detailEnabled: false,
        cartEnabled: true,
        whatsappNumber:
          blk.content.culinaryWhatsappNumber ??
          blk.content.catalogWhatsappNumber ??
          '6281234567890',
        storeName: blk.content.culinaryStoreName ?? blk.content.catalogStoreName ?? '',
        whatsappIntro:
          blk.content.catalogWhatsappIntro ?? 'Halo, saya ingin memesan menu berikut:',
        askCustomerInfo: blk.content.catalogAskCustomerInfo ?? true,
        customerFields: resolveCatalogCustomerFields({
          catalogProductType: 'physical',
          catalogCustomerFields: blk.content.catalogCustomerFields,
        }),
        shippingEnabled: blk.content.catalogShippingEnabled ?? true,
        shippingOptions: resolveCatalogShippingOptions(blk.content),
        pickupNote: '',
        shippingNote: 'Biaya makanan / pesanan tidak termasuk biaya kirim (kurir).',
        items: (blk.content.culinarySpinItems ?? []).map((it) => ({
          id: it.id,
          title: it.title,
          subtitle: it.subtitle || '',
          price: it.price,
          unitSold: 0,
          image: it.image || '',
          url: it.url || '#',
          ctaLabel: 'Tambah',
          badge: it.badge,
          description: it.description || it.subtitle || '',
          variants: it.variants || '',
          productType: 'physical' as CatalogProductType,
        })),
      };
    } else if (blk.type === 'floating_product_studio' && anyOrderBtnOn) {
      out[blk.id] = {
        productType: 'physical',
        detailEnabled: false,
        cartEnabled: true,
        whatsappNumber:
          blk.content.studioWhatsappNumber ??
          blk.content.catalogWhatsappNumber ??
          '6281234567890',
        storeName: blk.content.studioStoreName ?? blk.content.catalogStoreName ?? '',
        whatsappIntro:
          blk.content.catalogWhatsappIntro ?? 'Halo, saya ingin memesan produk berikut:',
        askCustomerInfo: blk.content.catalogAskCustomerInfo ?? true,
        customerFields: resolveCatalogCustomerFields({
          catalogProductType: 'physical',
          catalogCustomerFields: blk.content.catalogCustomerFields,
        }),
        shippingEnabled: blk.content.catalogShippingEnabled ?? true,
        shippingOptions: resolveCatalogShippingOptions(blk.content),
        pickupNote: '',
        shippingNote: 'Biaya produk tidak termasuk ongkos kirim (kurir).',
        items: (blk.content.floatingStudioItems ?? []).map((it) => ({
          id: it.id,
          title: it.title,
          subtitle: it.subtitle || '',
          price: it.price,
          unitSold: 0,
          image: it.image || '',
          url: it.url || '#',
          ctaLabel: 'Tambah',
          badge: it.badge,
          description: it.description || it.subtitle || '',
          variants: it.variants || '',
          productType: 'physical' as CatalogProductType,
        })),
      };
    } else if (blk.type === 'interactive_box_showcase' && anyOrderBtnOn) {
      out[blk.id] = {
        productType: 'physical',
        detailEnabled: false,
        cartEnabled: true,
        whatsappNumber:
          blk.content.boxShowcaseWhatsappNumber ??
          blk.content.catalogWhatsappNumber ??
          '6281234567890',
        storeName: blk.content.boxShowcaseStoreName ?? blk.content.catalogStoreName ?? '',
        whatsappIntro:
          blk.content.catalogWhatsappIntro ?? 'Halo, saya ingin memesan produk berikut:',
        askCustomerInfo: blk.content.catalogAskCustomerInfo ?? true,
        customerFields: resolveCatalogCustomerFields({
          catalogProductType: 'physical',
          catalogCustomerFields: blk.content.catalogCustomerFields,
        }),
        shippingEnabled: blk.content.catalogShippingEnabled ?? true,
        shippingOptions: resolveCatalogShippingOptions(blk.content),
        pickupNote: '',
        shippingNote: 'Biaya produk tidak termasuk ongkos kirim (kurir).',
        items: (blk.content.boxShowcaseItems ?? []).map((it) => ({
          id: it.id,
          title: it.title,
          subtitle: it.category || '',
          price: it.price,
          unitSold: 0,
          image: it.image || '',
          url: '#',
          ctaLabel: 'Tambah',
          description: it.description || it.category || '',
          variants: it.variants || '',
          productType: 'physical' as CatalogProductType,
        })),
      };
    } else if (blk.type === 'orbit_menu_showcase' && anyOrderBtnOn) {
      out[blk.id] = {
        productType: 'physical',
        detailEnabled: false,
        cartEnabled: true,
        whatsappNumber:
          blk.content.orbitMenuWhatsappNumber ??
          blk.content.catalogWhatsappNumber ??
          '6281234567890',
        storeName: blk.content.orbitMenuStoreName ?? blk.content.catalogStoreName ?? '',
        whatsappIntro:
          blk.content.catalogWhatsappIntro ?? 'Halo, saya ingin memesan menu berikut:',
        askCustomerInfo: blk.content.catalogAskCustomerInfo ?? true,
        customerFields: resolveCatalogCustomerFields({
          catalogProductType: 'physical',
          catalogCustomerFields: blk.content.catalogCustomerFields,
        }),
        shippingEnabled: blk.content.catalogShippingEnabled ?? true,
        shippingOptions: resolveCatalogShippingOptions(blk.content),
        pickupNote: '',
        shippingNote: 'Biaya produk tidak termasuk ongkos kirim (kurir).',
        items: (blk.content.orbitMenuItems ?? []).map((it) => ({
          id: it.id,
          title: it.title,
          subtitle: it.category || it.badge || '',
          price: it.price,
          unitSold: 0,
          image: it.image || '',
          url: '#',
          ctaLabel: 'Pesan Menu',
          description: it.description || it.category || '',
          variants: it.variants || '',
          productType: 'physical' as CatalogProductType,
        })),
      };
    } else if (blk.type === 'product_box_reveal' && anyOrderBtnOn) {
      out[blk.id] = {
        productType: 'physical',
        detailEnabled: false,
        cartEnabled: true,
        whatsappNumber:
          blk.content.boxRevealWhatsappNumber ??
          blk.content.catalogWhatsappNumber ??
          '6281234567890',
        storeName: blk.content.boxRevealStoreName ?? blk.content.catalogStoreName ?? '',
        whatsappIntro:
          blk.content.catalogWhatsappIntro ?? 'Halo, saya ingin memesan produk berikut:',
        askCustomerInfo: blk.content.catalogAskCustomerInfo ?? true,
        customerFields: resolveCatalogCustomerFields({
          catalogProductType: 'physical',
          catalogCustomerFields: blk.content.catalogCustomerFields,
        }),
        shippingEnabled: blk.content.catalogShippingEnabled ?? true,
        shippingOptions: resolveCatalogShippingOptions(blk.content),
        pickupNote: '',
        shippingNote: 'Biaya produk tidak termasuk ongkos kirim (kurir).',
        items: (blk.content.boxRevealItems ?? []).map((it) => ({
          id: it.id,
          title: it.title,
          subtitle: '',
          price: it.price,
          unitSold: 0,
          image: it.image || '',
          url: '#',
          ctaLabel: 'Keranjang',
          description: it.description || '',
          variants: it.variants || '',
          productType: 'physical' as CatalogProductType,
        })),
      };
    } else if (blk.type === 'mix_rasa' && anyOrderBtnOn) {
      out[blk.id] = {
        productType: 'physical',
        detailEnabled: false,
        cartEnabled: true,
        whatsappNumber:
          blk.content.mixRasaWaNumber ??
          blk.content.catalogWhatsappNumber ??
          '6281234567890',
        storeName: blk.content.catalogStoreName ?? '',
        whatsappIntro:
          blk.content.mixRasaWaIntro ??
          blk.content.catalogWhatsappIntro ??
          'Halo, saya ingin memesan:',
        askCustomerInfo: blk.content.catalogAskCustomerInfo ?? true,
        customerFields: resolveCatalogCustomerFields({
          catalogProductType: 'physical',
          catalogCustomerFields: blk.content.catalogCustomerFields,
        }),
        shippingEnabled: blk.content.catalogShippingEnabled ?? true,
        shippingOptions: resolveCatalogShippingOptions(blk.content),
        pickupNote: '',
        shippingNote: 'Biaya produk tidak termasuk ongkos kirim (kurir).',
        items: (blk.content.mixRasaFlavors ?? []).map((it) => ({
          id: it.id,
          title: it.name,
          subtitle: blk.content.mixRasaProductSize || 'Pizza 35 cm',
          price: it.price,
          unitSold: 0,
          image: it.image || '',
          url: '#',
          ctaLabel: blk.content.mixRasaCartButtonLabel || 'Gabungkan Rasa',
          description: '',
          variants: '',
          productType: 'physical' as CatalogProductType,
        })),
      };
    } else if (blk.type === 'slide_mix_rasa' && anyOrderBtnOn) {
      out[blk.id] = {
        productType: 'physical',
        detailEnabled: false,
        cartEnabled: true,
        whatsappNumber:
          blk.content.slideMixWaNumber ??
          blk.content.catalogWhatsappNumber ??
          '6281234567890',
        storeName: blk.content.catalogStoreName ?? '',
        whatsappIntro:
          blk.content.slideMixWaIntro ??
          blk.content.catalogWhatsappIntro ??
          'Halo, saya ingin memesan:',
        askCustomerInfo: blk.content.catalogAskCustomerInfo ?? true,
        customerFields: resolveCatalogCustomerFields({
          catalogProductType: 'physical',
          catalogCustomerFields: blk.content.catalogCustomerFields,
        }),
        shippingEnabled: blk.content.catalogShippingEnabled ?? true,
        shippingOptions: resolveCatalogShippingOptions(blk.content),
        pickupNote: '',
        shippingNote: 'Biaya produk tidak termasuk ongkos kirim (kurir).',
        items: (blk.content.slideMixFlavors ?? []).map((it) => ({
          id: it.id,
          title: it.name,
          subtitle: blk.content.slideMixProductSize || '35 cm',
          price: it.price,
          unitSold: 0,
          image: it.image || '',
          url: '#',
          ctaLabel: blk.content.slideMixCartButtonLabel || 'Gabungkan Rasa',
          description: it.subtitle || '',
          variants: '',
          productType: 'physical' as CatalogProductType,
        })),
      };
    } else if (blk.type === 'cart_button') {
      out[blk.id] = {
        productType: 'physical',
        detailEnabled: false,
        cartEnabled: true,
        whatsappNumber: blk.content.cartWhatsappNumber ?? '6281234567890',
        storeName: blk.content.cartStoreName ?? '',
        whatsappIntro: 'Halo, saya ingin memesan produk berikut:',
        askCustomerInfo: true,
        customerFields: resolveCatalogCustomerFields({ catalogProductType: 'physical' }),
        shippingEnabled: true,
        shippingOptions: resolveCatalogShippingOptions(blk.content),
        pickupNote: '',
        shippingNote: 'Biaya makanan / pesanan tidak termasuk biaya kirim (kurir).',
        items: [
          {
            id: `cb_${blk.id}`,
            title: blk.content.cartProductName?.trim() || 'Produk Pilihan',
            subtitle: blk.content.cartProductDesc?.trim() || '',
            price: blk.content.cartProductPrice?.trim() || 'Rp 0',
            unitSold: 0,
            image: blk.content.cartProductImage || '',
            url: '#',
            ctaLabel: blk.content.cartButtonLabel?.trim() || 'Tambah',
            description: blk.content.cartProductDesc?.trim() || '',
            productType: 'physical' as CatalogProductType,
          },
        ],
      };
    } else if (
      blk.type === 'showcase_card' &&
      (blk.content.cardVariant === 'store_card' ||
        blk.content.cardVariant === 'popout_product') &&
      anyOrderBtnOn &&
      !blk.content.universalCartEnabled
    ) {
      out[blk.id] = {
        productType: 'physical',
        detailEnabled: false,
        cartEnabled: true,
        whatsappNumber: blk.content.cardWhatsappNumber ?? '6281234567890',
        storeName: blk.content.cardHeaderTitle?.trim() || '',
        whatsappIntro: 'Halo, saya ingin memesan produk berikut:',
        askCustomerInfo: true,
        customerFields: resolveCatalogCustomerFields({ catalogProductType: 'physical' }),
        shippingEnabled: true,
        shippingOptions: resolveCatalogShippingOptions(blk.content),
        pickupNote: '',
        shippingNote: 'Biaya makanan / pesanan tidak termasuk biaya kirim (kurir).',
        items: [
          {
            id: `sc_${blk.id}`,
            title: blk.content.cardTitle?.trim() || 'Produk Store',
            subtitle: blk.content.cardSubtitle?.trim() || '',
            price: blk.content.cardPrice?.trim() || 'Rp 0',
            unitSold: 0,
            image: blk.content.cardImage || '',
            url: blk.content.cardActionUrl || '#',
            ctaLabel: 'Tambah',
            description: blk.content.cardSubtitle?.trim() || '',
            productType: 'physical' as CatalogProductType,
          },
        ],
      };
    }

    if (supportsUniversalCart(blk.type) && Boolean(blk.content.universalCartEnabled)) {
      const ucName =
        blk.content.universalCartName?.trim() ||
        blk.content.cardTitle?.trim() ||
        blk.content.text?.trim() ||
        blk.label?.trim() ||
        'Produk Pilihan';
      const ucPrice =
        (typeof blk.content.universalCartPrice === 'string'
          ? blk.content.universalCartPrice.trim()
          : typeof blk.content.universalCartPrice === 'number'
          ? formatRupiah(blk.content.universalCartPrice)
          : '') ||
        blk.content.cardPrice?.trim() ||
        'Rp 50.000';
      out[blk.id] = {
        productType: 'physical',
        detailEnabled: false,
        cartEnabled: true,
        whatsappNumber: blk.content.universalCartWhatsappNumber ?? '6281234567890',
        storeName: blk.content.universalCartStoreName?.trim() || '',
        whatsappIntro: 'Halo, saya ingin memesan produk berikut:',
        askCustomerInfo: true,
        customerFields: resolveCatalogCustomerFields({ catalogProductType: 'physical' }),
        shippingEnabled: true,
        shippingOptions: resolveCatalogShippingOptions(blk.content),
        pickupNote: '',
        shippingNote: 'Biaya makanan / pesanan tidak termasuk biaya kirim (kurir).',
        items: [
          {
            id: `uc_${blk.id}`,
            title: ucName,
            subtitle: blk.content.cardSubtitle?.trim() || '',
            price: ucPrice,
            unitSold: Math.max(0, Math.round(blk.content.universalCartUnitSold ?? 0)),
            image: blk.content.universalCartImage || blk.content.cardImage || blk.content.src || '',
            url: '#',
            ctaLabel: blk.content.universalCartButtonLabel?.trim() || 'Tambah',
            description: blk.content.cardSubtitle?.trim() || '',
            productType: 'physical' as CatalogProductType,
          },
        ],
      };
    }

    if (
      blk.content.actionType === 'order_type' &&
      blk.content.actionOrderProductName?.trim() &&
      !out[blk.id]
    ) {
      out[blk.id] = {
        productType: 'physical',
        detailEnabled: false,
        cartEnabled: true,
        whatsappNumber: '6281234567890',
        storeName: '',
        whatsappIntro: 'Halo, saya ingin memesan produk berikut:',
        askCustomerInfo: true,
        customerFields: resolveCatalogCustomerFields({ catalogProductType: 'physical' }),
        shippingEnabled: true,
        shippingOptions: resolveCatalogShippingOptions(blk.content),
        pickupNote: '',
        shippingNote: 'Biaya makanan / pesanan tidak termasuk biaya kirim (kurir).',
        items: [
          {
            id: `ord_${blk.id}`,
            title: blk.content.actionOrderProductName.trim(),
            subtitle: '',
            price: blk.content.actionOrderProductPrice?.trim() || 'Rp 0',
            unitSold: 0,
            image: blk.content.cardImage || blk.content.src || '',
            url: '#',
            ctaLabel: blk.content.label?.trim() || 'Pesan',
            description: '',
            productType: 'physical' as CatalogProductType,
          },
        ],
      };
    }

    if (blk.content.actionType === 'cart' && !out[blk.id]) {
      const cartAct = resolveBlockAction(blk);
      out[blk.id] = {
        productType: 'physical',
        detailEnabled: false,
        cartEnabled: true,
        whatsappNumber: '6281234567890',
        storeName: '',
        whatsappIntro: 'Halo, saya ingin memesan produk berikut:',
        askCustomerInfo: true,
        customerFields: resolveCatalogCustomerFields({ catalogProductType: 'physical' }),
        shippingEnabled: true,
        shippingOptions: resolveCatalogShippingOptions(blk.content),
        pickupNote: '',
        shippingNote: 'Biaya makanan / pesanan tidak termasuk biaya kirim (kurir).',
        items: [
          {
            id: `act_${blk.id}`,
            title: cartAct.cartName || blk.content.label?.trim() || 'Produk Pilihan',
            subtitle: '',
            price: cartAct.cartPrice || 'Rp 0',
            unitSold: 0,
            image: cartAct.cartImage || blk.content.cardImage || blk.content.src || '',
            url: '#',
            ctaLabel: blk.content.label?.trim() || 'Tambah',
            description: '',
            productType: 'physical' as CatalogProductType,
          },
        ],
      };
    }

    if (blk.children?.length) {
      collectCatalogData(blk.children, out, cartCheckout, theme);
    }
    if (blk.content.actionSheetBlocks?.length) {
      collectCatalogData(blk.content.actionSheetBlocks, out, cartCheckout, theme);
    }
    if (blk.content.cardFooterBlocks?.length) {
      collectCatalogData(blk.content.cardFooterBlocks, out, cartCheckout, theme);
    }
    if (blk.content.topSlotBlocks?.length) {
      collectCatalogData(blk.content.topSlotBlocks, out, cartCheckout, theme);
    }
    for (const key of MULTI_ITEM_CONTENT_KEYS) {
      const arr = blk.content[key] as Array<{ extraBlocks?: BuilderBlock[] }> | undefined;
      if (!Array.isArray(arr)) continue;
      for (const item of arr) {
        if (item.extraBlocks?.length) {
          collectCatalogData(item.extraBlocks, out, cartCheckout, theme);
        }
      }
    }
  });
}
