import type {
  BuilderBlock,
  BuilderProject,
  ExtraActionButtonConfig,
  ExtraActionButtonKind,
  MultiButtonLayoutMode,
  OrderButtonIconId,
  PageTheme,
  ProductElementKey,
  ProductElementTypoKey,
  ProductElementTypoOverride,
  ProductElementsConfig,
} from '../types/builder.ts';
import { sanitizeExternalUrl } from './urlHelpers.ts';
import { sanitizeFontFamily } from './fontHelpers.ts';

const ALLOWED_ORDER_BUTTON_ICONS = new Set<string>([
  'shopping-bag',
  'shopping-cart',
  'message-circle',
  'utensils',
  'package',
  'calendar',
  'zap',
  'plus',
  'check-circle',
  'eye',
  'external-link',
  'phone',
  'info',
  'none',
]);

const ALLOWED_EXTRA_BUTTON_KINDS = new Set<string>([
  'order_type',
  'whatsapp',
  'detail',
  'url',
  'call',
]);

function sanitizeButtonsLayout(raw: unknown): MultiButtonLayoutMode | undefined {
  return raw === 'row' || raw === 'grid' || raw === 'stack' ? raw : undefined;
}

function sanitizeExtraActionButtons(raw: unknown): ExtraActionButtonConfig[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const cleaned: ExtraActionButtonConfig[] = raw
    .slice(0, 3)
    .filter((entry) => entry && typeof entry === 'object')
    .map((entry: any, idx: number) => {
      const kind: ExtraActionButtonKind =
        typeof entry.kind === 'string' && ALLOWED_EXTRA_BUTTON_KINDS.has(entry.kind)
          ? (entry.kind as ExtraActionButtonKind)
          : 'whatsapp';
      const safeIcon =
        typeof entry.icon === 'string' && ALLOWED_ORDER_BUTTON_ICONS.has(entry.icon)
          ? (entry.icon as OrderButtonIconId)
          : undefined;
      const safeBg =
        typeof entry.bgColor === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(entry.bgColor.trim())
          ? entry.bgColor.trim()
          : undefined;
      const safeText =
        typeof entry.textColor === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(entry.textColor.trim())
          ? entry.textColor.trim()
          : undefined;
      const safeIconColor =
        typeof entry.iconColor === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(entry.iconColor.trim())
          ? entry.iconColor.trim()
          : undefined;
      const safePadX =
        typeof entry.paddingX === 'number' && Number.isFinite(entry.paddingX)
          ? Math.max(4, Math.min(80, Math.round(entry.paddingX)))
          : undefined;
      const safePadY =
        typeof entry.paddingY === 'number' && Number.isFinite(entry.paddingY)
          ? Math.max(2, Math.min(32, Math.round(entry.paddingY)))
          : undefined;
      return {
        id: String(entry.id || `extra_btn_${idx + 2}`)
          .replace(/[^\w-]/g, '')
          .slice(0, 48),
        enabled: entry.enabled !== false,
        kind,
        ...(typeof entry.orderButtonId === 'string' && entry.orderButtonId.trim()
          ? { orderButtonId: entry.orderButtonId.replace(/[^\w-]/g, '').slice(0, 80) }
          : {}),
        ...(typeof entry.label === 'string' && entry.label.trim()
          ? { label: entry.label.replace(/<[^>]+>/g, '').slice(0, 60) }
          : {}),
        ...(safeIcon ? { icon: safeIcon } : {}),
        ...(typeof entry.iconOnly === 'boolean' ? { iconOnly: entry.iconOnly } : {}),
        ...(safeBg ? { bgColor: safeBg } : {}),
        ...(safeText ? { textColor: safeText } : {}),
        ...(safeIconColor ? { iconColor: safeIconColor } : {}),
        ...(typeof entry.url === 'string' && entry.url.trim()
          ? { url: sanitizeExternalUrl(entry.url, '') }
          : {}),
        ...(typeof entry.phone === 'string' && entry.phone.trim()
          ? { phone: entry.phone.replace(/[^\d+\s-]/g, '').slice(0, 32) }
          : {}),
        ...(typeof entry.waMessage === 'string' && entry.waMessage.trim()
          ? { waMessage: entry.waMessage.replace(/<[^>]+>/g, '').slice(0, 300) }
          : {}),
        ...(safePadX !== undefined ? { paddingX: safePadX } : {}),
        ...(safePadY !== undefined ? { paddingY: safePadY } : {}),
      };
    });
  return cleaned.length > 0 ? cleaned : undefined;
}

const ALLOWED_PRODUCT_ELEMENT_KEYS: ProductElementKey[] = [
  'media',
  'title',
  'category',
  'description',
  'extraText',
  'price',
  'comparePrice',
  'promoBadge',
  'variants',
  'stock',
  'shipping',
  'rating',
  'quantity',
  'cta',
  'wishlist',
];

const ALLOWED_PRODUCT_TYPO_KEYS: ProductElementTypoKey[] = [
  'title',
  'category',
  'description',
  'extraText',
  'price',
  'comparePrice',
  'promoBadge',
  'meta',
];

function sanitizeProductElements(raw: unknown): ProductElementsConfig | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, any>;
  const cleanStr = (v: unknown, maxLen = 140): string | undefined => {
    if (typeof v !== 'string') return undefined;
    const trimmed = v.replace(/<[^>]+>/g, '').trim().slice(0, maxLen);
    return trimmed ? trimmed : undefined;
  };

  let show: Partial<Record<ProductElementKey, boolean>> | undefined;
  if (obj.show && typeof obj.show === 'object') {
    const nextShow: Partial<Record<ProductElementKey, boolean>> = {};
    for (const k of ALLOWED_PRODUCT_ELEMENT_KEYS) {
      if (typeof obj.show[k] === 'boolean') {
        nextShow[k] = obj.show[k];
      }
    }
    if (Object.keys(nextShow).length > 0) show = nextShow;
  }

  let defaults: ProductElementsConfig['defaults'];
  if (obj.defaults && typeof obj.defaults === 'object') {
    const d = obj.defaults as Record<string, unknown>;
    const nextDef: NonNullable<ProductElementsConfig['defaults']> = {};
    const cat = cleanStr(d.category, 80);
    if (cat) nextDef.category = cat;
    const desc = cleanStr(d.description, 400);
    if (desc) nextDef.description = desc;
    const ext = cleanStr(d.extraText, 400);
    if (ext) nextDef.extraText = ext;
    const cp = cleanStr(d.comparePrice, 40);
    if (cp) nextDef.comparePrice = cp;
    const pb = cleanStr(d.promoBadge, 48);
    if (pb) nextDef.promoBadge = pb;
    const vars = cleanStr(d.variants, 200);
    if (vars) nextDef.variants = vars;
    const st = cleanStr(d.stockText, 60);
    if (st) nextDef.stockText = st;
    const sh = cleanStr(d.shippingText, 80);
    if (sh) nextDef.shippingText = sh;
    const rt = cleanStr(d.ratingText, 40);
    if (rt) nextDef.ratingText = rt;
    const rv = cleanStr(d.reviewCountText, 48);
    if (rv) nextDef.reviewCountText = rv;
    if (Object.keys(nextDef).length > 0) defaults = nextDef;
  }

  let typography: Partial<Record<ProductElementTypoKey, ProductElementTypoOverride>> | undefined;
  if (obj.typography && typeof obj.typography === 'object') {
    const nextTypo: Partial<Record<ProductElementTypoKey, ProductElementTypoOverride>> = {};
    for (const k of ALLOWED_PRODUCT_TYPO_KEYS) {
      const entry = obj.typography[k];
      if (!entry || typeof entry !== 'object') continue;
      const ov: ProductElementTypoOverride = {};
      if (typeof entry.fontFamily === 'string' && entry.fontFamily.trim()) {
        const fam = sanitizeFontFamily(entry.fontFamily);
        if (fam) ov.fontFamily = fam;
      }
      if (typeof entry.fontSize === 'number' && Number.isFinite(entry.fontSize)) {
        ov.fontSize = Math.max(8, Math.min(48, Math.round(entry.fontSize)));
      }
      if (
        entry.fontWeightCss === '400' ||
        entry.fontWeightCss === '500' ||
        entry.fontWeightCss === '600' ||
        entry.fontWeightCss === '700' ||
        entry.fontWeightCss === '800'
      ) {
        ov.fontWeightCss = entry.fontWeightCss;
      }
      if (entry.fontStyle === 'normal' || entry.fontStyle === 'italic') {
        ov.fontStyle = entry.fontStyle;
      }
      if (typeof entry.color === 'string' && entry.color.trim()) {
        const safeCol = sanitizeOptionalCssColor(entry.color);
        if (safeCol) ov.color = safeCol;
      }
      if (typeof entry.lineHeight === 'number' && Number.isFinite(entry.lineHeight)) {
        ov.lineHeight = Math.max(0.9, Math.min(2.6, Math.round(entry.lineHeight * 100) / 100));
      }
      if (typeof entry.letterSpacing === 'number' && Number.isFinite(entry.letterSpacing)) {
        ov.letterSpacing = Math.max(-2, Math.min(12, Math.round(entry.letterSpacing * 10) / 10));
      }
      if (
        entry.textTransform === 'none' ||
        entry.textTransform === 'uppercase' ||
        entry.textTransform === 'lowercase' ||
        entry.textTransform === 'capitalize'
      ) {
        ov.textTransform = entry.textTransform;
      }
      if (entry.align === 'left' || entry.align === 'center' || entry.align === 'right') {
        ov.align = entry.align;
      }
      if (Object.keys(ov).length > 0) nextTypo[k] = ov;
    }
    if (Object.keys(nextTypo).length > 0) typography = nextTypo;
  }

  const connectBlockTypography =
    typeof obj.connectBlockTypography === 'boolean' ? obj.connectBlockTypography : undefined;

  if (!show && !defaults && !typography && connectBlockTypography === undefined) {
    return undefined;
  }
  return {
    ...(show ? { show } : {}),
    ...(defaults ? { defaults } : {}),
    ...(typography ? { typography } : {}),
    ...(connectBlockTypography !== undefined ? { connectBlockTypography } : {}),
  };
}

const SAFE_COLOR_REGEX =
  /^(#[0-9a-fA-F]{3,8}|rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\)|rgba\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*(0|1|1\.0+|0?\.\d+)\s*\)|transparent|inherit|[a-zA-Z]{3,20})$/;

const LEGACY_FONT_COLOR_MAP: Record<string, string> = {
  black: '#000000',
  white: '#FFFFFF',
  red: '#DC2626',
  blue: '#2563EB',
  green: '#059669',
};

const BLOCKED_TAGS = new Set([
  'script',
  'style',
  'iframe',
  'object',
  'embed',
  'applet',
  'svg',
  'math',
  'form',
  'input',
  'textarea',
  'select',
  'button',
  'meta',
  'link',
  'base',
  'noscript',
  'template',
]);

export function sanitizeCssColor(raw?: string | null, fallback = '#0F172A'): string {
  const val = (raw ?? '').trim();
  if (!val) return fallback;
  if (SAFE_COLOR_REGEX.test(val)) return val;
  return fallback;
}

export function sanitizeOptionalCssColor(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (SAFE_COLOR_REGEX.test(trimmed)) return trimmed;
  return null;
}

export function sanitizeInlineRichStyle(styleAttr: string | null): string {
  if (!styleAttr) return '';
  if (/expression\s*\(|javascript:|vbscript:|url\s*\(|-moz-binding|@import/i.test(styleAttr)) {
    return '';
  }
  const parts: string[] = [];
  const declarations = styleAttr.split(';');
  for (const decl of declarations) {
    const colon = decl.indexOf(':');
    if (colon === -1) continue;
    const prop = decl.slice(0, colon).trim().toLowerCase();
    const val = decl.slice(colon + 1).trim();
    if (prop === 'color') {
      const safe = sanitizeOptionalCssColor(val);
      if (safe) parts.push(`color:${safe}`);
    } else if (prop === 'font-weight') {
      if (val === 'bold' || val === '700' || val === '600' || val === 'normal' || val === '400') {
        parts.push(`font-weight:${val}`);
      }
    } else if (prop === 'font-style') {
      if (val === 'italic' || val === 'normal') {
        parts.push(`font-style:${val}`);
      }
    } else if (prop === 'margin-bottom') {
      const m = val.match(/^(\d{1,2})px$/i);
      if (m) {
        const px = Math.max(0, Math.min(40, Number(m[1])));
        parts.push(`margin-bottom:${px}px`);
      }
    }
  }
  return parts.join(';');
}

function escapeHtmlText(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function extractAttr(attrsRaw: string, attrName: string): string | null {
  const re = new RegExp(
    `(?:^|\\s)${attrName}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`,
    'i'
  );
  const match = attrsRaw.match(re);
  if (!match) return null;
  return match[1] ?? match[2] ?? match[3] ?? null;
}

/**
 * Isomorphic strict allowlist HTML sanitizer (no DOMParser dependency — runs identically in Node & Browser).
 */
export function sanitizeRichHtmlIsomorphic(rawInput?: string): string {
  const raw = (rawInput ?? '').trim();
  if (!raw) return '';

  if (!/[<>]/.test(raw)) {
    return raw
      .split('\n')
      .map((line) => `<div>${line ? escapeHtmlText(line) : '<br>'}</div>`)
      .join('');
  }

  // Remove HTML comments completely
  const cleanedRaw = raw.replace(/<!--[\s\S]*?-->/g, '');

  const tokenRe = /<(\/)?([a-zA-Z0-9:-]+)([^>]*)>/g;
  let out = '';
  let lastIdx = 0;
  const openStack: string[] = [];
  let blockedDepth = 0;
  let blockedTagName = '';

  const closeTag = (tag: string) => {
    const idx = openStack.lastIndexOf(tag);
    if (idx === -1) return;
    while (openStack.length > idx) {
      const popped = openStack.pop()!;
      out += `</${popped}>`;
    }
  };

  let match: RegExpExecArray | null;
  while ((match = tokenRe.exec(cleanedRaw)) !== null) {
    if (match.index > lastIdx) {
      const textChunk = cleanedRaw.slice(lastIdx, match.index);
      if (blockedDepth === 0) {
        out += escapeHtmlText(textChunk.replace(/&amp;|&lt;|&gt;|&quot;|&#39;|&nbsp;/gi, (ent) => {
          const low = ent.toLowerCase();
          if (low === '&amp;') return '&';
          if (low === '&lt;') return '<';
          if (low === '&gt;') return '>';
          if (low === '&quot;') return '"';
          if (low === '&#39;') return "'";
          return '\u00a0';
        })).replace(/\u00a0/g, '&nbsp;');
      }
    }
    lastIdx = tokenRe.lastIndex;

    const isClosing = Boolean(match[1]);
    const tag = match[2].toLowerCase();
    const attrsRaw = match[3] || '';
    const isSelfClosing = /\/\s*$/.test(attrsRaw);

    if (blockedDepth > 0) {
      if (!isClosing && tag === blockedTagName && !isSelfClosing) {
        blockedDepth += 1;
      } else if (isClosing && tag === blockedTagName) {
        blockedDepth -= 1;
        if (blockedDepth === 0) blockedTagName = '';
      }
      continue;
    }

    if (BLOCKED_TAGS.has(tag)) {
      if (!isClosing && !isSelfClosing) {
        blockedDepth = 1;
        blockedTagName = tag;
      }
      continue;
    }

    if (tag === 'br') {
      if (!isClosing) out += '<br>';
      continue;
    }

    if (tag === 'b' || tag === 'strong') {
      if (!isClosing) {
        out += '<strong>';
        openStack.push('strong');
      } else {
        closeTag('strong');
      }
      continue;
    }

    if (tag === 'i' || tag === 'em') {
      if (!isClosing) {
        out += '<em>';
        openStack.push('em');
      } else {
        closeTag('em');
      }
      continue;
    }

    if (tag === 'u') {
      if (!isClosing) {
        out += '<u>';
        openStack.push('u');
      } else {
        closeTag('u');
      }
      continue;
    }

    if (tag === 'font') {
      if (!isClosing) {
        const colorAttr = extractAttr(attrsRaw, 'color');
        const safeCol =
          sanitizeOptionalCssColor(colorAttr) ??
          (colorAttr ? LEGACY_FONT_COLOR_MAP[colorAttr.toLowerCase()] ?? null : null);
        if (safeCol) {
          out += `<span style="color:${safeCol}">`;
          openStack.push('span');
        }
      } else {
        closeTag('span');
      }
      continue;
    }

    if (tag === 'span') {
      if (!isClosing) {
        const safeStyle = sanitizeInlineRichStyle(extractAttr(attrsRaw, 'style'));
        if (safeStyle) {
          out += `<span style="${safeStyle}">`;
          openStack.push('span');
        }
      } else {
        closeTag('span');
      }
      continue;
    }

    if (tag === 'p' || tag === 'div' || tag === 'li') {
      if (!isClosing) {
        const safeStyle = sanitizeInlineRichStyle(extractAttr(attrsRaw, 'style'));
        const prefix = tag === 'li' ? '• ' : '';
        out += safeStyle ? `<div style="${safeStyle}">${prefix}` : `<div>${prefix}`;
        openStack.push('div');
      } else {
        closeTag('div');
      }
    }
  }

  if (lastIdx < cleanedRaw.length && blockedDepth === 0) {
    out += escapeHtmlText(cleanedRaw.slice(lastIdx));
  }

  while (openStack.length > 0) {
    out += `</${openStack.pop()!}>`;
  }

  return out;
}

export function sanitizeImageOrMediaUrl(raw?: string | null): string {
  const val = (raw ?? '').trim();
  if (!val) return '';
  if (val.startsWith('/api/media/') || val.startsWith('/assets/')) {
    return val;
  }
  // Allow existing inline raster data URLs (legacy data preserved); explicitly block SVG/HTML/JS data URLs
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-zA-Z0-9+/=]+$/i.test(val)) {
    return val;
  }
  if (/^data:image\/svg\+xml/i.test(val)) {
    // Reject potentially active SVG scripts inside data URIs
    if (/<script|on\w+\s*=|javascript:/i.test(val)) {
      return '';
    }
    return val;
  }
  if (/^data:video\/(mp4|webm|ogg);base64,[a-zA-Z0-9+/=]+$/i.test(val)) {
    return val;
  }
  return sanitizeExternalUrl(val, '');
}

function sanitizeBlockTree(block: BuilderBlock): BuilderBlock {
  const c = block.content || {};
  const sanitizeExtraBlocksField = (extra?: BuilderBlock[]) =>
    Array.isArray(extra) ? extra.map(sanitizeBlockTree) : extra;

  const sanitizedCatalogItems = Array.isArray(c.catalogItems)
    ? c.catalogItems.map((it) => ({
        ...it,
        url: it.url ? sanitizeExternalUrl(it.url, '#') : '',
        image: sanitizeImageOrMediaUrl(it.image),
        gallery: Array.isArray(it.gallery)
          ? it.gallery.map((g) => sanitizeImageOrMediaUrl(g)).filter(Boolean)
          : it.gallery,
        extraBlocks: sanitizeExtraBlocksField(it.extraBlocks),
      }))
    : c.catalogItems;

  const sanitizedCustomBoxes = Array.isArray(c.trainingCustomBoxes)
    ? c.trainingCustomBoxes.map((b) => ({
        ...b,
        contentHtml: sanitizeRichHtmlIsomorphic(b.contentHtml),
        textColor: b.textColor ? sanitizeCssColor(b.textColor, '#0F172A') : b.textColor,
      }))
    : c.trainingCustomBoxes;

  const sanitizedTrainingMedia = Array.isArray(c.trainingMedia)
    ? c.trainingMedia.map((m) => ({
        ...m,
        imageUrl: sanitizeImageOrMediaUrl(m.imageUrl),
        linkUrl: m.linkUrl ? sanitizeExternalUrl(m.linkUrl, '') : m.linkUrl,
      }))
    : c.trainingMedia;

  const sanitizedCarousel = Array.isArray(c.carouselItems)
    ? c.carouselItems.map((it) => ({
        ...it,
        image: sanitizeImageOrMediaUrl(it.image),
        url: it.url ? sanitizeExternalUrl(it.url, '') : it.url,
        extraBlocks: sanitizeExtraBlocksField(it.extraBlocks),
      }))
    : c.carouselItems;

  const sanitizedSocialItems = Array.isArray(c.socialItems)
    ? c.socialItems.map((it) => ({
        ...it,
        url: it.url ? sanitizeExternalUrl(it.url, '#') : '#',
      }))
    : c.socialItems;

  const sanitizedSocialFollowers = Array.isArray(c.socialFollowerAccounts)
    ? c.socialFollowerAccounts.map((acc) => ({
        ...acc,
        avatar: acc.avatar ? sanitizeImageOrMediaUrl(acc.avatar) : acc.avatar,
        accountUrl: acc.accountUrl ? sanitizeExternalUrl(acc.accountUrl, '') : acc.accountUrl,
      }))
    : c.socialFollowerAccounts;

  const sanitizedSocialPosts = Array.isArray(c.socialFeedPosts)
    ? c.socialFeedPosts.map((p) => ({
        ...p,
        imageUrl: sanitizeImageOrMediaUrl(p.imageUrl),
        videoUrl: p.videoUrl ? sanitizeImageOrMediaUrl(p.videoUrl) : p.videoUrl,
        url: p.url ? sanitizeExternalUrl(p.url, '') : p.url,
      }))
    : c.socialFeedPosts;

  const sanitizedFnbItems = Array.isArray(c.fnbItems)
    ? c.fnbItems.map((it) => ({
        ...it,
        image: it.image ? sanitizeImageOrMediaUrl(it.image) : '',
        monogramBg: it.monogramBg ? sanitizeCssColor(it.monogramBg, '#FFEDD5') : it.monogramBg,
        monogramColor: it.monogramColor
          ? sanitizeCssColor(it.monogramColor, '#C2410C')
          : it.monogramColor,
        imageBgColor: it.imageBgColor
          ? sanitizeCssColor(it.imageBgColor, '#F1F5F9')
          : it.imageBgColor,
        imageBorderColor: it.imageBorderColor
          ? sanitizeCssColor(it.imageBorderColor, '#E2E8F0')
          : it.imageBorderColor,
        cardBgColor: it.cardBgColor ? sanitizeCssColor(it.cardBgColor, '#FFFFFF') : it.cardBgColor,
        accentColor: it.accentColor ? sanitizeCssColor(it.accentColor, '#EA580C') : it.accentColor,
        badgeBgColor: it.badgeBgColor
          ? sanitizeCssColor(it.badgeBgColor, '#F1F5F9')
          : it.badgeBgColor,
        badgeTextColor: it.badgeTextColor
          ? sanitizeCssColor(it.badgeTextColor, '#334155')
          : it.badgeTextColor,
        imageSize:
          typeof it.imageSize === 'number' && Number.isFinite(it.imageSize)
            ? Math.max(44, Math.min(160, Math.round(it.imageSize)))
            : undefined,
        imageZoom:
          typeof it.imageZoom === 'number' && Number.isFinite(it.imageZoom)
            ? Math.max(40, Math.min(260, Math.round(it.imageZoom)))
            : undefined,
        imageRadius:
          typeof it.imageRadius === 'number' && Number.isFinite(it.imageRadius)
            ? Math.max(0, Math.min(48, Math.round(it.imageRadius)))
            : undefined,
        imagePadding:
          typeof it.imagePadding === 'number' && Number.isFinite(it.imagePadding)
            ? Math.max(0, Math.min(24, Math.round(it.imagePadding)))
            : undefined,
        imagePositionX:
          typeof it.imagePositionX === 'number' && Number.isFinite(it.imagePositionX)
            ? Math.max(0, Math.min(100, Math.round(it.imagePositionX)))
            : undefined,
        imagePositionY:
          typeof it.imagePositionY === 'number' && Number.isFinite(it.imagePositionY)
            ? Math.max(0, Math.min(100, Math.round(it.imagePositionY)))
            : undefined,
        imageBorderWidth:
          typeof it.imageBorderWidth === 'number' && Number.isFinite(it.imageBorderWidth)
            ? Math.max(0, Math.min(4, Math.round(it.imageBorderWidth)))
            : undefined,
        extraBlocks: sanitizeExtraBlocksField(it.extraBlocks),
      }))
    : c.fnbItems;

  const sanitizedBoxShowcaseItems = Array.isArray(c.boxShowcaseItems)
    ? c.boxShowcaseItems.map((it) => ({
        ...it,
        title: String(it.title || 'Produk').slice(0, 120),
        category: it.category ? String(it.category).slice(0, 60) : undefined,
        price: String(it.price || '').slice(0, 40),
        rating: it.rating ? String(it.rating).slice(0, 12) : undefined,
        image:
          it.image && /^(data:image\/|https?:\/\/|\/)/i.test(String(it.image).trim())
            ? String(it.image).trim()
            : '',
        boxColorOverride: it.boxColorOverride
          ? sanitizeOptionalCssColor(it.boxColorOverride) ?? undefined
          : undefined,
        extraBlocks: sanitizeExtraBlocksField(it.extraBlocks),
      }))
    : c.boxShowcaseItems;

  const sanitizedBoxRevealItems = Array.isArray(c.boxRevealItems)
    ? c.boxRevealItems.map((it) => ({
        ...it,
        title: String(it.title || 'Produk').slice(0, 120),
        price: String(it.price || '').slice(0, 40),
        description: it.description ? String(it.description).slice(0, 400) : undefined,
        variants: it.variants ? String(it.variants).slice(0, 180) : undefined,
        image:
          it.image && /^(data:image\/|https?:\/\/|\/)/i.test(String(it.image).trim())
            ? String(it.image).trim()
            : '',
        lidLogoImage:
          it.lidLogoImage && /^(data:image\/|https?:\/\/|\/)/i.test(String(it.lidLogoImage).trim())
            ? String(it.lidLogoImage).trim()
            : undefined,
        lidLogoSize:
          typeof it.lidLogoSize === 'number' && Number.isFinite(it.lidLogoSize)
            ? Math.max(10, Math.min(100, Math.round(it.lidLogoSize)))
            : undefined,
        lidLogoPadding:
          typeof it.lidLogoPadding === 'number' && Number.isFinite(it.lidLogoPadding)
            ? Math.max(0, Math.min(48, Math.round(it.lidLogoPadding)))
            : undefined,
        lidLogoFit: it.lidLogoFit === 'cover' || it.lidLogoFit === 'contain' ? it.lidLogoFit : undefined,
        boxShapeOverride:
          it.boxShapeOverride === 'square' ||
          it.boxShapeOverride === 'rounded' ||
          it.boxShapeOverride === 'circle'
            ? it.boxShapeOverride
            : undefined,
        boxColorOverride: it.boxColorOverride
          ? sanitizeOptionalCssColor(it.boxColorOverride) ?? undefined
          : undefined,
        extraBlocks: sanitizeExtraBlocksField(it.extraBlocks),
      }))
    : c.boxRevealItems;

  const sanitizedMixRasaFlavors = Array.isArray(c.mixRasaFlavors)
    ? c.mixRasaFlavors.map((flv) => ({
        ...flv,
        id: String(flv.id || 'mr_flv').slice(0, 60),
        name: String(flv.name || 'Rasa Pilihan').slice(0, 80),
        subtitle:
          typeof flv.subtitle === 'string' ? flv.subtitle.slice(0, 80) : flv.subtitle,
        price: String(flv.price || 'Rp0').slice(0, 40),
        image:
          flv.image && /^(data:image\/|https?:\/\/|\/)/i.test(String(flv.image).trim())
            ? String(flv.image).trim()
            : '',
        imageScale:
          typeof flv.imageScale === 'number' && Number.isFinite(flv.imageScale)
            ? Math.max(50, Math.min(200, Math.round(flv.imageScale)))
            : undefined,
        accentColor: flv.accentColor
          ? sanitizeOptionalCssColor(flv.accentColor) ?? undefined
          : undefined,
        extraBlocks: sanitizeExtraBlocksField(flv.extraBlocks),
      }))
    : c.mixRasaFlavors;

  const sanitizedSlideMixFlavors = Array.isArray(c.slideMixFlavors)
    ? c.slideMixFlavors.map((flv) => ({
        ...flv,
        id: String(flv.id || 'smr_flv').slice(0, 60),
        name: String(flv.name || 'Rasa Pilihan').slice(0, 80),
        subtitle:
          typeof flv.subtitle === 'string' ? flv.subtitle.slice(0, 80) : flv.subtitle,
        price: String(flv.price || 'Rp0').slice(0, 40),
        image:
          flv.image && /^(data:image\/|https?:\/\/|\/)/i.test(String(flv.image).trim())
            ? String(flv.image).trim()
            : '',
        imageScale:
          typeof flv.imageScale === 'number' && Number.isFinite(flv.imageScale)
            ? Math.max(50, Math.min(200, Math.round(flv.imageScale)))
            : undefined,
        accentColor: flv.accentColor
          ? sanitizeOptionalCssColor(flv.accentColor) ?? undefined
          : undefined,
        extraBlocks: sanitizeExtraBlocksField(flv.extraBlocks),
      }))
    : c.slideMixFlavors;

  const sanitizedFloatingStudioItems = Array.isArray(c.floatingStudioItems)
    ? c.floatingStudioItems.map((it) => ({
        ...it,
        extraBlocks: sanitizeExtraBlocksField(it.extraBlocks),
      }))
    : c.floatingStudioItems;

  const sanitizedFnbSliderItems = Array.isArray(c.fnbSliderItems)
    ? c.fnbSliderItems.map((it) => ({
        ...it,
        extraBlocks: sanitizeExtraBlocksField(it.extraBlocks),
      }))
    : c.fnbSliderItems;

  const sanitizedCulinarySpinItems = Array.isArray(c.culinarySpinItems)
    ? c.culinarySpinItems.map((it) => ({
        ...it,
        extraBlocks: sanitizeExtraBlocksField(it.extraBlocks),
      }))
    : c.culinarySpinItems;

  const sanitizedTrainingPrograms = Array.isArray(c.trainingPrograms)
    ? c.trainingPrograms.map((it) => ({
        ...it,
        extraBlocks: sanitizeExtraBlocksField(it.extraBlocks),
      }))
    : c.trainingPrograms;

  const sanitizedCategoryButtons = Array.isArray(c.categoryButtons)
    ? c.categoryButtons.map((btn) => ({
        ...btn,
        label: String(btn.label || 'Kategori').slice(0, 60),
        targetTitle: btn.targetTitle ? String(btn.targetTitle).slice(0, 120) : undefined,
        isShowAll: typeof btn.isShowAll === 'boolean' ? btn.isShowAll : undefined,
        iconKey: btn.iconKey ? String(btn.iconKey).slice(0, 24) as typeof btn.iconKey : undefined,
        emoji: typeof btn.emoji === 'string' ? btn.emoji.slice(0, 12) : undefined,
        image: btn.image ? sanitizeImageOrMediaUrl(btn.image) : undefined,
        targetIds: Array.isArray(btn.targetIds)
          ? btn.targetIds
              .map((id) => String(id || '').trim().slice(0, 140))
              .filter(Boolean)
              .slice(0, 120)
          : undefined,
      }))
    : c.categoryButtons;

  const rawAngle = Number(block.style?.gradientAngle);
  const safeAngle = Number.isFinite(rawAngle)
    ? Math.max(0, Math.min(360, Math.round(rawAngle)))
    : block.style?.gradientAngle;

  return {
    ...block,
    style: {
      ...block.style,
      backgroundColor: sanitizeCssColor(block.style?.backgroundColor, '#FFFFFF'),
      gradientColor1: block.style?.gradientColor1
        ? sanitizeCssColor(block.style.gradientColor1, '#EA580C')
        : block.style?.gradientColor1,
      gradientColor2: block.style?.gradientColor2
        ? sanitizeCssColor(block.style.gradientColor2, '#9A3412')
        : block.style?.gradientColor2,
      gradientColor3: block.style?.gradientColor3
        ? sanitizeCssColor(block.style.gradientColor3, '#7C2D12')
        : block.style?.gradientColor3,
      gradientAngle: safeAngle,
      fontFamily: sanitizeFontFamily(block.style?.fontFamily),
      textColor: sanitizeCssColor(block.style?.textColor, '#0F172A'),
      borderColor: sanitizeCssColor(block.style?.borderColor, '#E2E8F0'),
      shadowColor: block.style?.shadowColor
        ? sanitizeCssColor(block.style.shadowColor, '#0F172A')
        : block.style?.shadowColor,
      shadowSize:
        typeof block.style?.shadowSize === 'number' && Number.isFinite(block.style.shadowSize)
          ? Math.max(0, Math.min(48, Math.round(block.style.shadowSize)))
          : block.style?.shadowSize,
      shapePreset:
        block.style?.shapePreset === 'circle' ||
        block.style?.shapePreset === 'rounded' ||
        block.style?.shapePreset === 'square' ||
        block.style?.shapePreset === 'pill'
          ? block.style.shapePreset
          : block.style?.shapePreset,
      paddingTop:
        typeof block.style?.paddingTop === 'number' && Number.isFinite(block.style.paddingTop)
          ? Math.max(0, Math.min(80, Math.round(block.style.paddingTop)))
          : block.style?.paddingTop,
      paddingBottom:
        typeof block.style?.paddingBottom === 'number' && Number.isFinite(block.style.paddingBottom)
          ? Math.max(0, Math.min(80, Math.round(block.style.paddingBottom)))
          : block.style?.paddingBottom,
      paddingLeft:
        typeof block.style?.paddingLeft === 'number' && Number.isFinite(block.style.paddingLeft)
          ? Math.max(0, Math.min(80, Math.round(block.style.paddingLeft)))
          : block.style?.paddingLeft,
      paddingRight:
        typeof block.style?.paddingRight === 'number' && Number.isFinite(block.style.paddingRight)
          ? Math.max(0, Math.min(80, Math.round(block.style.paddingRight)))
          : block.style?.paddingRight,
      maxHeight:
        typeof block.style?.maxHeight === 'number' && Number.isFinite(block.style.maxHeight)
          ? Math.max(0, Math.min(1200, Math.round(block.style.maxHeight)))
          : block.style?.maxHeight,
      letterSpacing:
        typeof block.style?.letterSpacing === 'number' && Number.isFinite(block.style.letterSpacing)
          ? Math.max(-2, Math.min(12, Math.round(block.style.letterSpacing * 10) / 10))
          : block.style?.letterSpacing,
      paragraphGap:
        typeof block.style?.paragraphGap === 'number' && Number.isFinite(block.style.paragraphGap)
          ? Math.max(0, Math.min(40, Math.round(block.style.paragraphGap)))
          : block.style?.paragraphGap,
      maxLines:
        block.style?.maxLines === 0 ||
        block.style?.maxLines === 1 ||
        block.style?.maxLines === 2 ||
        block.style?.maxLines === 3 ||
        block.style?.maxLines === 4
          ? block.style.maxLines
          : block.style?.maxLines,
      marginTop:
        typeof block.style?.marginTop === 'number' && Number.isFinite(block.style.marginTop)
          ? Math.max(0, Math.min(80, Math.round(block.style.marginTop)))
          : block.style?.marginTop,
      minWidth:
        typeof block.style?.minWidth === 'number' && Number.isFinite(block.style.minWidth)
          ? Math.max(0, Math.min(576, Math.round(block.style.minWidth)))
          : block.style?.minWidth,
      maxWidth:
        typeof block.style?.maxWidth === 'number' && Number.isFinite(block.style.maxWidth)
          ? Math.max(0, Math.min(576, Math.round(block.style.maxWidth)))
          : block.style?.maxWidth,
      heightPx:
        typeof block.style?.heightPx === 'number' && Number.isFinite(block.style.heightPx)
          ? Math.max(0, Math.min(1600, Math.round(block.style.heightPx)))
          : block.style?.heightPx,
      gap:
        typeof block.style?.gap === 'number' && Number.isFinite(block.style.gap)
          ? Math.max(0, Math.min(64, Math.round(block.style.gap)))
          : block.style?.gap,
      zIndex:
        typeof block.style?.zIndex === 'number' && Number.isFinite(block.style.zIndex)
          ? Math.max(-10, Math.min(999, Math.round(block.style.zIndex)))
          : block.style?.zIndex,
      opacity:
        typeof block.style?.opacity === 'number' && Number.isFinite(block.style.opacity)
          ? Math.max(0, Math.min(100, Math.round(block.style.opacity)))
          : block.style?.opacity,
      transformScale:
        typeof block.style?.transformScale === 'number' && Number.isFinite(block.style.transformScale)
          ? Math.max(50, Math.min(150, Math.round(block.style.transformScale)))
          : block.style?.transformScale,
      transformRotate:
        typeof block.style?.transformRotate === 'number' && Number.isFinite(block.style.transformRotate)
          ? Math.max(-180, Math.min(180, Math.round(block.style.transformRotate)))
          : block.style?.transformRotate,
      transitionMs:
        typeof block.style?.transitionMs === 'number' && Number.isFinite(block.style.transitionMs)
          ? Math.max(0, Math.min(2000, Math.round(block.style.transitionMs)))
          : block.style?.transitionMs,
      bgImageUrl: block.style?.bgImageUrl
        ? sanitizeImageOrMediaUrl(block.style.bgImageUrl)
        : block.style?.bgImageUrl,
      bgImageScale:
        typeof block.style?.bgImageScale === 'number' && Number.isFinite(block.style.bgImageScale)
          ? Math.max(50, Math.min(250, Math.round(block.style.bgImageScale)))
          : block.style?.bgImageScale,
      themeOverrideMode:
        block.style?.themeOverrideMode === 'local'
          ? 'local'
          : block.style?.themeOverrideMode === 'global'
          ? 'global'
          : undefined,
      themeOverrideTokens: block.style?.themeOverrideTokens
        ? {
            textColor: Boolean(block.style.themeOverrideTokens.textColor),
            backgroundColor: Boolean(block.style.themeOverrideTokens.backgroundColor),
            borderColor: Boolean(block.style.themeOverrideTokens.borderColor),
            fontFamily: Boolean(block.style.themeOverrideTokens.fontFamily),
            accentColor: Boolean(block.style.themeOverrideTokens.accentColor),
          }
        : undefined,
      responsive: block.style?.responsive
        ? (() => {
            const sanitizeLayer = (
              raw?: NonNullable<BuilderBlock['style']['responsive']>['tablet']
            ) => {
              if (!raw || typeof raw !== 'object') return undefined;
              const out: NonNullable<BuilderBlock['style']['responsive']>['tablet'] = {};
              const clampNum = (v: unknown, min: number, max: number) =>
                typeof v === 'number' && Number.isFinite(v)
                  ? Math.max(min, Math.min(max, Math.round(v)))
                  : undefined;
              if (raw.widthPercent !== undefined) out.widthPercent = clampNum(raw.widthPercent, 10, 100);
              if (raw.minWidth !== undefined) out.minWidth = clampNum(raw.minWidth, 0, 1280);
              if (raw.maxWidth !== undefined) out.maxWidth = clampNum(raw.maxWidth, 0, 1280);
              if (raw.heightPx !== undefined) out.heightPx = clampNum(raw.heightPx, 0, 1600);
              if (raw.minHeight !== undefined) out.minHeight = clampNum(raw.minHeight, 0, 1200);
              if (raw.maxHeight !== undefined) out.maxHeight = clampNum(raw.maxHeight, 0, 1600);
              if (
                raw.displayMode === 'block' ||
                raw.displayMode === 'flex' ||
                raw.displayMode === 'grid' ||
                raw.displayMode === 'inline-flex'
              ) {
                out.displayMode = raw.displayMode;
              }
              if (
                raw.flexDirection === 'column' ||
                raw.flexDirection === 'row' ||
                raw.flexDirection === 'column-reverse' ||
                raw.flexDirection === 'row-reverse'
              ) {
                out.flexDirection = raw.flexDirection;
              }
              if (
                raw.alignItems === 'stretch' ||
                raw.alignItems === 'flex-start' ||
                raw.alignItems === 'center' ||
                raw.alignItems === 'flex-end'
              ) {
                out.alignItems = raw.alignItems;
              }
              if (
                raw.justifyContent === 'flex-start' ||
                raw.justifyContent === 'center' ||
                raw.justifyContent === 'flex-end' ||
                raw.justifyContent === 'space-between' ||
                raw.justifyContent === 'space-around'
              ) {
                out.justifyContent = raw.justifyContent;
              }
              if (raw.flexWrap === 'nowrap' || raw.flexWrap === 'wrap') {
                out.flexWrap = raw.flexWrap;
              }
              if (raw.gap !== undefined) out.gap = clampNum(raw.gap, 0, 64);
              if (raw.paddingTop !== undefined) out.paddingTop = clampNum(raw.paddingTop, 0, 96);
              if (raw.paddingRight !== undefined) out.paddingRight = clampNum(raw.paddingRight, 0, 96);
              if (raw.paddingBottom !== undefined) out.paddingBottom = clampNum(raw.paddingBottom, 0, 96);
              if (raw.paddingLeft !== undefined) out.paddingLeft = clampNum(raw.paddingLeft, 0, 96);
              if (raw.marginTop !== undefined) out.marginTop = clampNum(raw.marginTop, 0, 96);
              if (raw.marginBottom !== undefined) out.marginBottom = clampNum(raw.marginBottom, 0, 96);
              return Object.keys(out).length > 0 ? out : undefined;
            };
            const tablet = sanitizeLayer(block.style.responsive.tablet);
            const mobile = sanitizeLayer(block.style.responsive.mobile);
            return tablet || mobile ? { ...(tablet ? { tablet } : {}), ...(mobile ? { mobile } : {}) } : undefined;
          })()
        : undefined,
    },
    content: {
      ...c,
      videoMuted: typeof c.videoMuted === 'boolean' ? c.videoMuted : c.videoMuted,
      src: c.src ? sanitizeImageOrMediaUrl(c.src) : c.src,
      url: c.url ? sanitizeExternalUrl(c.url, '#') : c.url,
      heroLogoImage: c.heroLogoImage ? sanitizeImageOrMediaUrl(c.heroLogoImage) : c.heroLogoImage,
      heroCoverImage: c.heroCoverImage
        ? sanitizeImageOrMediaUrl(c.heroCoverImage)
        : c.heroCoverImage,
      heroCoverTitleEnabled:
        c.heroCoverTitleEnabled === false || c.heroCoverFontFamily === '__none__'
          ? false
          : c.heroCoverTitleEnabled,
      heroCoverFontFamily: sanitizeFontFamily(c.heroCoverFontFamily),
      heroCoverTitleSize:
        typeof c.heroCoverTitleSize === 'number' && Number.isFinite(c.heroCoverTitleSize)
          ? Math.max(12, Math.min(48, Math.round(c.heroCoverTitleSize)))
          : c.heroCoverTitleSize,
      heroCoverTitleColor: c.heroCoverTitleColor
        ? sanitizeCssColor(c.heroCoverTitleColor, '#FFFFFF')
        : c.heroCoverTitleColor,
      heroTextAlign:
        c.heroTextAlign === 'left' || c.heroTextAlign === 'center' || c.heroTextAlign === 'right'
          ? c.heroTextAlign
          : undefined,
      heroStatusColor: c.heroStatusColor
        ? sanitizeCssColor(c.heroStatusColor, '#16A34A')
        : c.heroStatusColor,
      heroStatusTextColor: c.heroStatusTextColor
        ? sanitizeCssColor(c.heroStatusTextColor, '#16A34A')
        : c.heroStatusTextColor,
      heroStatusBgColor:
        c.heroStatusBgColor === 'transparent' || c.heroStatusBgColor === ''
          ? c.heroStatusBgColor
          : c.heroStatusBgColor
          ? sanitizeCssColor(c.heroStatusBgColor, '#DCFCE7')
          : c.heroStatusBgColor,
      heroStatusFontSize:
        typeof c.heroStatusFontSize === 'number' && Number.isFinite(c.heroStatusFontSize)
          ? Math.max(9, Math.min(22, Math.round(c.heroStatusFontSize)))
          : c.heroStatusFontSize,
      heroStatusShowDot:
        typeof c.heroStatusShowDot === 'boolean' ? c.heroStatusShowDot : c.heroStatusShowDot,
      heroStatusFontStyle:
        c.heroStatusFontStyle === 'bold' ||
        c.heroStatusFontStyle === 'normal' ||
        c.heroStatusFontStyle === 'italic-bold'
          ? c.heroStatusFontStyle
          : undefined,
      heroStatusRadius:
        typeof c.heroStatusRadius === 'number' && Number.isFinite(c.heroStatusRadius)
          ? c.heroStatusRadius >= 24
            ? 9999
            : Math.max(0, Math.round(c.heroStatusRadius))
          : c.heroStatusRadius,
      heroLogoBg: c.heroLogoBg ? sanitizeCssColor(c.heroLogoBg, '#FFEDD5') : c.heroLogoBg,
      heroLogoColor: c.heroLogoColor
        ? sanitizeCssColor(c.heroLogoColor, '#C2410C')
        : c.heroLogoColor,
      heroBarBg: c.heroBarBg ? sanitizeCssColor(c.heroBarBg, '#000000') : c.heroBarBg,
      heroBarTextColor: c.heroBarTextColor
        ? sanitizeCssColor(c.heroBarTextColor, '#FFFFFF')
        : c.heroBarTextColor,
      heroBarIconColor: c.heroBarIconColor
        ? sanitizeCssColor(c.heroBarIconColor, '#FFFFFF')
        : c.heroBarIconColor,
      heroBarBadgeBg: c.heroBarBadgeBg
        ? sanitizeCssColor(c.heroBarBadgeBg, '#00C98A')
        : c.heroBarBadgeBg,
      fnbAccentColor: c.fnbAccentColor
        ? sanitizeCssColor(c.fnbAccentColor, '#EA580C')
        : c.fnbAccentColor,
      fnbFloatingCartBg: c.fnbFloatingCartBg
        ? sanitizeCssColor(c.fnbFloatingCartBg, '#EA580C')
        : c.fnbFloatingCartBg,
      fnbFloatingCartPosition:
        c.fnbFloatingCartPosition === 'bottom-floating' ||
        c.fnbFloatingCartPosition === 'bottom-docked' ||
        c.fnbFloatingCartPosition === 'top-floating' ||
        c.fnbFloatingCartPosition === 'bottom-left' ||
        c.fnbFloatingCartPosition === 'bottom-right' ||
        c.fnbFloatingCartPosition === 'top-left' ||
        c.fnbFloatingCartPosition === 'top-right'
          ? c.fnbFloatingCartPosition
          : c.fnbFloatingCartPosition,
      thickness:
        typeof c.thickness === 'number' && Number.isFinite(c.thickness)
          ? Math.max(1, Math.min(12, Math.round(c.thickness)))
          : c.thickness,
      categoryActiveBg: c.categoryActiveBg
        ? sanitizeCssColor(c.categoryActiveBg, '#EA580C')
        : c.categoryActiveBg,
      categoryActiveText: c.categoryActiveText
        ? sanitizeCssColor(c.categoryActiveText, '#FFFFFF')
        : c.categoryActiveText,
      categoryActiveBorderColor: c.categoryActiveBorderColor
        ? sanitizeCssColor(c.categoryActiveBorderColor, '#FB923C')
        : c.categoryActiveBorderColor,
      categoryInactiveBg: c.categoryInactiveBg
        ? sanitizeCssColor(c.categoryInactiveBg, '#F1F5F9')
        : c.categoryInactiveBg,
      categoryInactiveText: c.categoryInactiveText
        ? sanitizeCssColor(c.categoryInactiveText, '#334155')
        : c.categoryInactiveText,
      categoryIconBoxBg: c.categoryIconBoxBg
        ? sanitizeCssColor(c.categoryIconBoxBg, '#F3F5F9')
        : c.categoryIconBoxBg,
      categoryActiveIconBoxBg: c.categoryActiveIconBoxBg
        ? sanitizeCssColor(c.categoryActiveIconBoxBg, '#FFFFFF')
        : c.categoryActiveIconBoxBg,
      categoryEqualCardWidth:
        typeof c.categoryEqualCardWidth === 'boolean' ? c.categoryEqualCardWidth : undefined,
      categoryLabelLines:
        c.categoryLabelLines === 1 || c.categoryLabelLines === 2
          ? c.categoryLabelLines
          : undefined,
      buttonIconUrl: c.buttonIconUrl ? sanitizeImageOrMediaUrl(c.buttonIconUrl) : c.buttonIconUrl,
      toggleButtonIconUrl: c.toggleButtonIconUrl
        ? sanitizeImageOrMediaUrl(c.toggleButtonIconUrl)
        : c.toggleButtonIconUrl,
      sheetTriggerIconUrl: c.sheetTriggerIconUrl
        ? sanitizeImageOrMediaUrl(c.sheetTriggerIconUrl)
        : c.sheetTriggerIconUrl,
      videoUrl: c.videoUrl ? sanitizeImageOrMediaUrl(c.videoUrl) : c.videoUrl,
      videoPoster: c.videoPoster ? sanitizeImageOrMediaUrl(c.videoPoster) : c.videoPoster,
      youtubeUrl: c.youtubeUrl ? sanitizeExternalUrl(c.youtubeUrl, '') : c.youtubeUrl,
      mapsPhotoUrl: c.mapsPhotoUrl ? sanitizeImageOrMediaUrl(c.mapsPhotoUrl) : c.mapsPhotoUrl,
      mapsUrl: c.mapsUrl ? sanitizeExternalUrl(c.mapsUrl, '') : c.mapsUrl,
      socialFeedAvatar: c.socialFeedAvatar
        ? sanitizeImageOrMediaUrl(c.socialFeedAvatar)
        : c.socialFeedAvatar,
      socialFeedAccountUrl: c.socialFeedAccountUrl
        ? sanitizeExternalUrl(c.socialFeedAccountUrl, '')
        : c.socialFeedAccountUrl,
      catalogItems: sanitizedCatalogItems,
      trainingCustomBoxes: sanitizedCustomBoxes,
      trainingMedia: sanitizedTrainingMedia,
      carouselItems: sanitizedCarousel,
      carouselShowDots:
        typeof c.carouselShowDots === 'boolean' ? c.carouselShowDots : c.carouselShowDots,
      carouselShowArrows:
        typeof c.carouselShowArrows === 'boolean' ? c.carouselShowArrows : c.carouselShowArrows,
      carouselShowScrollbar:
        typeof c.carouselShowScrollbar === 'boolean'
          ? c.carouselShowScrollbar
          : c.carouselShowScrollbar,
      socialItems: sanitizedSocialItems,
      socialFollowerAccounts: sanitizedSocialFollowers,
      socialFeedPosts: sanitizedSocialPosts,
      fnbItems: sanitizedFnbItems,
      boxShowcaseItems: sanitizedBoxShowcaseItems,
      boxShowcaseColor: c.boxShowcaseColor
        ? sanitizeOptionalCssColor(c.boxShowcaseColor) ?? '#F46A1F'
        : c.boxShowcaseColor,
      boxShowcaseBgColor: c.boxShowcaseBgColor
        ? sanitizeOptionalCssColor(c.boxShowcaseBgColor) ?? '#F4F4F6'
        : c.boxShowcaseBgColor,
      boxShowcaseFloatingCartBg: c.boxShowcaseFloatingCartBg
        ? sanitizeOptionalCssColor(c.boxShowcaseFloatingCartBg) ?? '#25272D'
        : c.boxShowcaseFloatingCartBg,
      boxShowcaseSlideMode:
        c.boxShowcaseSlideMode === 'auto' || c.boxShowcaseSlideMode === 'manual'
          ? c.boxShowcaseSlideMode
          : c.boxShowcaseSlideMode,
      boxShowcaseAutoIntervalSec:
        typeof c.boxShowcaseAutoIntervalSec === 'number' &&
        Number.isFinite(c.boxShowcaseAutoIntervalSec)
          ? Math.max(1.4, Math.min(8, c.boxShowcaseAutoIntervalSec))
          : c.boxShowcaseAutoIntervalSec,
      boxShowcaseBoxWidth:
        typeof c.boxShowcaseBoxWidth === 'number' && Number.isFinite(c.boxShowcaseBoxWidth)
          ? Math.max(100, Math.min(260, Math.round(c.boxShowcaseBoxWidth)))
          : undefined,
      boxShowcaseBoxHeight:
        typeof c.boxShowcaseBoxHeight === 'number' && Number.isFinite(c.boxShowcaseBoxHeight)
          ? Math.max(70, Math.min(240, Math.round(c.boxShowcaseBoxHeight)))
          : undefined,
      boxShowcaseImageScale:
        typeof c.boxShowcaseImageScale === 'number' && Number.isFinite(c.boxShowcaseImageScale)
          ? Math.max(40, Math.min(180, Math.round(c.boxShowcaseImageScale)))
          : c.boxShowcaseImageScale,
      boxRevealItems: sanitizedBoxRevealItems,
      boxRevealColor: c.boxRevealColor
        ? sanitizeOptionalCssColor(c.boxRevealColor) ?? '#5C3626'
        : c.boxRevealColor,
      boxRevealBgColor: c.boxRevealBgColor
        ? sanitizeOptionalCssColor(c.boxRevealBgColor) ?? '#EFEFEF'
        : c.boxRevealBgColor,
      boxRevealFloatingCartBg: c.boxRevealFloatingCartBg
        ? sanitizeOptionalCssColor(c.boxRevealFloatingCartBg) ?? '#5C3626'
        : c.boxRevealFloatingCartBg,
      boxRevealShowCartButton:
        typeof c.boxRevealShowCartButton === 'boolean'
          ? c.boxRevealShowCartButton
          : c.boxRevealShowCartButton,
      boxRevealShowDots:
        typeof c.boxRevealShowDots === 'boolean' ? c.boxRevealShowDots : c.boxRevealShowDots,
      boxRevealDotsPosition:
        c.boxRevealDotsPosition === 'right' ||
        c.boxRevealDotsPosition === 'left' ||
        c.boxRevealDotsPosition === 'bottom' ||
        c.boxRevealDotsPosition === 'top'
          ? c.boxRevealDotsPosition
          : c.boxRevealDotsPosition,
      boxRevealVerticalSwipeEnabled:
        typeof c.boxRevealVerticalSwipeEnabled === 'boolean'
          ? c.boxRevealVerticalSwipeEnabled
          : c.boxRevealVerticalSwipeEnabled,
      boxRevealSlideMode:
        c.boxRevealSlideMode === 'auto' || c.boxRevealSlideMode === 'manual'
          ? c.boxRevealSlideMode
          : c.boxRevealSlideMode,
      boxRevealAutoIntervalSec:
        typeof c.boxRevealAutoIntervalSec === 'number' &&
        Number.isFinite(c.boxRevealAutoIntervalSec)
          ? Math.max(2, Math.min(10, Math.round(c.boxRevealAutoIntervalSec * 10) / 10))
          : c.boxRevealAutoIntervalSec,
      boxRevealZoomEffectEnabled:
        typeof c.boxRevealZoomEffectEnabled === 'boolean'
          ? c.boxRevealZoomEffectEnabled
          : c.boxRevealZoomEffectEnabled,
      boxRevealProductZoomStart:
        typeof c.boxRevealProductZoomStart === 'number' &&
        Number.isFinite(c.boxRevealProductZoomStart)
          ? Math.max(50, Math.min(180, Math.round(c.boxRevealProductZoomStart)))
          : c.boxRevealProductZoomStart,
      boxRevealProductZoomEnd:
        typeof c.boxRevealProductZoomEnd === 'number' && Number.isFinite(c.boxRevealProductZoomEnd)
          ? Math.max(40, Math.min(160, Math.round(c.boxRevealProductZoomEnd)))
          : c.boxRevealProductZoomEnd,
      boxRevealBoxSize:
        typeof c.boxRevealBoxSize === 'number' && Number.isFinite(c.boxRevealBoxSize)
          ? Math.max(140, Math.min(300, Math.round(c.boxRevealBoxSize)))
          : c.boxRevealBoxSize,
      boxRevealBorderThickness:
        typeof c.boxRevealBorderThickness === 'number' &&
        Number.isFinite(c.boxRevealBorderThickness)
          ? Math.max(1, Math.min(36, Math.round(c.boxRevealBorderThickness)))
          : c.boxRevealBorderThickness,
      boxRevealBoxShape:
        c.boxRevealBoxShape === 'square' ||
        c.boxRevealBoxShape === 'rounded' ||
        c.boxRevealBoxShape === 'circle'
          ? c.boxRevealBoxShape
          : c.boxRevealBoxShape,
      boxRevealBoxCornerRadius:
        typeof c.boxRevealBoxCornerRadius === 'number' &&
        Number.isFinite(c.boxRevealBoxCornerRadius)
          ? Math.max(0, Math.min(90, Math.round(c.boxRevealBoxCornerRadius)))
          : c.boxRevealBoxCornerRadius,
      boxRevealLidOpenStyle:
        c.boxRevealLidOpenStyle === 'hinge_top' ||
        c.boxRevealLidOpenStyle === 'hinge_left' ||
        c.boxRevealLidOpenStyle === 'hinge_right' ||
        c.boxRevealLidOpenStyle === 'lift' ||
        c.boxRevealLidOpenStyle === 'spin_lift'
          ? c.boxRevealLidOpenStyle
          : c.boxRevealLidOpenStyle,
      boxRevealInnerRimAccent:
        typeof c.boxRevealInnerRimAccent === 'boolean'
          ? c.boxRevealInnerRimAccent
          : c.boxRevealInnerRimAccent,
      boxRevealInnerRimColor: c.boxRevealInnerRimColor
        ? sanitizeOptionalCssColor(c.boxRevealInnerRimColor) ?? '#D4AF37'
        : c.boxRevealInnerRimColor,
      boxRevealShadowIntensity:
        typeof c.boxRevealShadowIntensity === 'number' &&
        Number.isFinite(c.boxRevealShadowIntensity)
          ? Math.max(0, Math.min(100, Math.round(c.boxRevealShadowIntensity)))
          : c.boxRevealShadowIntensity,
      boxRevealLidLogoImage:
        typeof c.boxRevealLidLogoImage === 'string' &&
        /^(data:image\/|https?:\/\/|\/)/i.test(c.boxRevealLidLogoImage.trim())
          ? c.boxRevealLidLogoImage.trim()
          : '',
      boxRevealLidLogoSize:
        typeof c.boxRevealLidLogoSize === 'number' && Number.isFinite(c.boxRevealLidLogoSize)
          ? Math.max(10, Math.min(100, Math.round(c.boxRevealLidLogoSize)))
          : c.boxRevealLidLogoSize,
      boxRevealLidLogoPadding:
        typeof c.boxRevealLidLogoPadding === 'number' && Number.isFinite(c.boxRevealLidLogoPadding)
          ? Math.max(0, Math.min(48, Math.round(c.boxRevealLidLogoPadding)))
          : c.boxRevealLidLogoPadding,
      boxRevealLidLogoFit:
        c.boxRevealLidLogoFit === 'cover' || c.boxRevealLidLogoFit === 'contain'
          ? c.boxRevealLidLogoFit
          : c.boxRevealLidLogoFit,
      boxRevealTransitionEffect:
        c.boxRevealTransitionEffect === 'slide_vertical' ||
        c.boxRevealTransitionEffect === 'fade' ||
        c.boxRevealTransitionEffect === 'zoom_out' ||
        c.boxRevealTransitionEffect === 'flip'
          ? c.boxRevealTransitionEffect
          : c.boxRevealTransitionEffect,
      boxRevealTransitionDurationMs:
        typeof c.boxRevealTransitionDurationMs === 'number' &&
        Number.isFinite(c.boxRevealTransitionDurationMs)
          ? Math.max(220, Math.min(1400, Math.round(c.boxRevealTransitionDurationMs)))
          : c.boxRevealTransitionDurationMs,
      mixRasaTitle:
        typeof c.mixRasaTitle === 'string' ? c.mixRasaTitle.slice(0, 120) : c.mixRasaTitle,
      mixRasaProductSize:
        typeof c.mixRasaProductSize === 'string'
          ? c.mixRasaProductSize.slice(0, 80)
          : c.mixRasaProductSize,
      mixRasaShowProductSize:
        typeof c.mixRasaShowProductSize === 'boolean'
          ? c.mixRasaShowProductSize
          : c.mixRasaShowProductSize,
      mixRasaShowDescription:
        typeof c.mixRasaShowDescription === 'boolean'
          ? c.mixRasaShowDescription
          : c.mixRasaShowDescription,
      mixRasaDescription:
        typeof c.mixRasaDescription === 'string'
          ? c.mixRasaDescription.slice(0, 320)
          : c.mixRasaDescription,
      mixRasaSliceCount:
        c.mixRasaSliceCount === 2 || c.mixRasaSliceCount === 3 || c.mixRasaSliceCount === 4
          ? c.mixRasaSliceCount
          : c.mixRasaSliceCount,
      mixRasaAllowSliceSwitch:
        typeof c.mixRasaAllowSliceSwitch === 'boolean'
          ? c.mixRasaAllowSliceSwitch
          : c.mixRasaAllowSliceSwitch,
      mixRasaPreviewSize:
        typeof c.mixRasaPreviewSize === 'number' && Number.isFinite(c.mixRasaPreviewSize)
          ? Math.max(150, Math.min(320, Math.round(c.mixRasaPreviewSize)))
          : c.mixRasaPreviewSize,
      mixRasaShowBackButton:
        typeof c.mixRasaShowBackButton === 'boolean'
          ? c.mixRasaShowBackButton
          : c.mixRasaShowBackButton,
      mixRasaCenterHeader:
        typeof c.mixRasaCenterHeader === 'boolean'
          ? c.mixRasaCenterHeader
          : c.mixRasaCenterHeader,
      mixRasaBackActionType:
        c.mixRasaBackActionType === 'back' ||
        c.mixRasaBackActionType === 'page' ||
        c.mixRasaBackActionType === 'url'
          ? c.mixRasaBackActionType
          : c.mixRasaBackActionType,
      mixRasaBackTargetPageId:
        typeof c.mixRasaBackTargetPageId === 'string'
          ? c.mixRasaBackTargetPageId.slice(0, 80)
          : c.mixRasaBackTargetPageId,
      mixRasaBackUrl: c.mixRasaBackUrl
        ? sanitizeExternalUrl(c.mixRasaBackUrl, '')
        : c.mixRasaBackUrl,
      mixRasaFlavors: sanitizedMixRasaFlavors,
      mixRasaDefaultSelectionIds: Array.isArray(c.mixRasaDefaultSelectionIds)
        ? c.mixRasaDefaultSelectionIds.slice(0, 4).map((id) => String(id).slice(0, 60))
        : c.mixRasaDefaultSelectionIds,
      mixRasaBgColor: c.mixRasaBgColor
        ? sanitizeOptionalCssColor(c.mixRasaBgColor) ?? '#FFFFFF'
        : c.mixRasaBgColor,
      mixRasaAccentColor: c.mixRasaAccentColor
        ? sanitizeOptionalCssColor(c.mixRasaAccentColor) ?? '#EA6314'
        : c.mixRasaAccentColor,
      mixRasaDividerWidth:
        typeof c.mixRasaDividerWidth === 'number' && Number.isFinite(c.mixRasaDividerWidth)
          ? Math.max(0, Math.min(20, Math.round(c.mixRasaDividerWidth)))
          : c.mixRasaDividerWidth,
      mixRasaDividerColor: c.mixRasaDividerColor
        ? sanitizeOptionalCssColor(c.mixRasaDividerColor) ?? '#FFFFFF'
        : c.mixRasaDividerColor,
      mixRasaFloatingCartEnabled:
        typeof c.mixRasaFloatingCartEnabled === 'boolean'
          ? c.mixRasaFloatingCartEnabled
          : c.mixRasaFloatingCartEnabled,
      mixRasaFloatingCartLabel:
        typeof c.mixRasaFloatingCartLabel === 'string'
          ? c.mixRasaFloatingCartLabel.slice(0, 60)
          : c.mixRasaFloatingCartLabel,
      mixRasaFloatingCartBg: c.mixRasaFloatingCartBg
        ? sanitizeOptionalCssColor(c.mixRasaFloatingCartBg) ?? '#EA6314'
        : c.mixRasaFloatingCartBg,
      mixRasaCartButtonLabel:
        typeof c.mixRasaCartButtonLabel === 'string'
          ? c.mixRasaCartButtonLabel.slice(0, 60)
          : c.mixRasaCartButtonLabel,
      mixRasaStoreName:
        typeof c.mixRasaStoreName === 'string'
          ? c.mixRasaStoreName.slice(0, 120)
          : c.mixRasaStoreName,
      mixRasaWaEnabled:
        typeof c.mixRasaWaEnabled === 'boolean' ? c.mixRasaWaEnabled : c.mixRasaWaEnabled,
      mixRasaWaNumber:
        typeof c.mixRasaWaNumber === 'string'
          ? c.mixRasaWaNumber.replace(/[^\d+]/g, '').slice(0, 24)
          : c.mixRasaWaNumber,
      mixRasaWaLabel:
        typeof c.mixRasaWaLabel === 'string'
          ? c.mixRasaWaLabel.slice(0, 60)
          : c.mixRasaWaLabel,
      mixRasaWaIntro:
        typeof c.mixRasaWaIntro === 'string'
          ? c.mixRasaWaIntro.slice(0, 400)
          : c.mixRasaWaIntro,
      mixRasaWaIncludeDetails:
        typeof c.mixRasaWaIncludeDetails === 'boolean'
          ? c.mixRasaWaIncludeDetails
          : c.mixRasaWaIncludeDetails,
      slideMixTitle:
        typeof c.slideMixTitle === 'string' ? c.slideMixTitle.slice(0, 120) : c.slideMixTitle,
      slideMixProductSize:
        typeof c.slideMixProductSize === 'string'
          ? c.slideMixProductSize.slice(0, 80)
          : c.slideMixProductSize,
      slideMixShowProductSize:
        typeof c.slideMixShowProductSize === 'boolean'
          ? c.slideMixShowProductSize
          : c.slideMixShowProductSize,
      slideMixShowDescription:
        typeof c.slideMixShowDescription === 'boolean'
          ? c.slideMixShowDescription
          : c.slideMixShowDescription,
      slideMixDescription:
        typeof c.slideMixDescription === 'string'
          ? c.slideMixDescription.slice(0, 320)
          : c.slideMixDescription,
      slideMixShowBackButton:
        typeof c.slideMixShowBackButton === 'boolean'
          ? c.slideMixShowBackButton
          : c.slideMixShowBackButton,
      slideMixBackLabel:
        typeof c.slideMixBackLabel === 'string'
          ? c.slideMixBackLabel.slice(0, 40)
          : c.slideMixBackLabel,
      slideMixCenterHeader:
        typeof c.slideMixCenterHeader === 'boolean'
          ? c.slideMixCenterHeader
          : c.slideMixCenterHeader,
      slideMixBackActionType:
        c.slideMixBackActionType === 'back' ||
        c.slideMixBackActionType === 'page' ||
        c.slideMixBackActionType === 'url'
          ? c.slideMixBackActionType
          : c.slideMixBackActionType,
      slideMixBackTargetPageId:
        typeof c.slideMixBackTargetPageId === 'string'
          ? c.slideMixBackTargetPageId.slice(0, 80)
          : c.slideMixBackTargetPageId,
      slideMixBackUrl: c.slideMixBackUrl
        ? sanitizeExternalUrl(c.slideMixBackUrl, '')
        : c.slideMixBackUrl,
      slideMixFlavors: sanitizedSlideMixFlavors,
      slideMixDefaultLeftId:
        typeof c.slideMixDefaultLeftId === 'string'
          ? c.slideMixDefaultLeftId.slice(0, 60)
          : c.slideMixDefaultLeftId,
      slideMixDefaultRightId:
        typeof c.slideMixDefaultRightId === 'string'
          ? c.slideMixDefaultRightId.slice(0, 60)
          : c.slideMixDefaultRightId,
      slideMixShowDiceButton:
        typeof c.slideMixShowDiceButton === 'boolean'
          ? c.slideMixShowDiceButton
          : c.slideMixShowDiceButton,
      slideMixLoop:
        typeof c.slideMixLoop === 'boolean' ? c.slideMixLoop : c.slideMixLoop,
      slideMixAutoSlide:
        typeof c.slideMixAutoSlide === 'boolean'
          ? c.slideMixAutoSlide
          : c.slideMixAutoSlide,
      slideMixAutoSlideMs:
        typeof c.slideMixAutoSlideMs === 'number' && Number.isFinite(c.slideMixAutoSlideMs)
          ? Math.max(1500, Math.min(10000, Math.round(c.slideMixAutoSlideMs)))
          : c.slideMixAutoSlideMs,
      slideMixPreviewSize:
        typeof c.slideMixPreviewSize === 'number' && Number.isFinite(c.slideMixPreviewSize)
          ? Math.max(150, Math.min(320, Math.round(c.slideMixPreviewSize)))
          : c.slideMixPreviewSize,
      slideMixPeekSize:
        typeof c.slideMixPeekSize === 'number' && Number.isFinite(c.slideMixPeekSize)
          ? Math.max(56, Math.min(160, Math.round(c.slideMixPeekSize)))
          : c.slideMixPeekSize,
      slideMixPeekOpacity:
        typeof c.slideMixPeekOpacity === 'number' && Number.isFinite(c.slideMixPeekOpacity)
          ? Math.max(10, Math.min(100, Math.round(c.slideMixPeekOpacity)))
          : c.slideMixPeekOpacity,
      slideMixItemGap:
        typeof c.slideMixItemGap === 'number' && Number.isFinite(c.slideMixItemGap)
          ? Math.max(0, Math.min(64, Math.round(c.slideMixItemGap)))
          : c.slideMixItemGap,
      slideMixTransitionMs:
        typeof c.slideMixTransitionMs === 'number' && Number.isFinite(c.slideMixTransitionMs)
          ? Math.max(180, Math.min(900, Math.round(c.slideMixTransitionMs)))
          : c.slideMixTransitionMs,
      slideMixDividerWidth:
        typeof c.slideMixDividerWidth === 'number' && Number.isFinite(c.slideMixDividerWidth)
          ? Math.max(0, Math.min(20, Math.round(c.slideMixDividerWidth)))
          : c.slideMixDividerWidth,
      slideMixDividerColor: c.slideMixDividerColor
        ? sanitizeOptionalCssColor(c.slideMixDividerColor) ?? '#FFFFFF'
        : c.slideMixDividerColor,
      slideMixBgColor: c.slideMixBgColor
        ? sanitizeOptionalCssColor(c.slideMixBgColor) ?? '#FFFFFF'
        : c.slideMixBgColor,
      slideMixAccentColor: c.slideMixAccentColor
        ? sanitizeOptionalCssColor(c.slideMixAccentColor) ?? '#EA6314'
        : c.slideMixAccentColor,
      slideMixPricePrefix:
        typeof c.slideMixPricePrefix === 'string'
          ? c.slideMixPricePrefix.slice(0, 40)
          : c.slideMixPricePrefix,
      slideMixButtonSize:
        c.slideMixButtonSize === 'sm' ||
        c.slideMixButtonSize === 'md' ||
        c.slideMixButtonSize === 'lg'
          ? c.slideMixButtonSize
          : c.slideMixButtonSize,
      slideMixButtonDisplay:
        c.slideMixButtonDisplay === 'icon_text' || c.slideMixButtonDisplay === 'icon_only'
          ? c.slideMixButtonDisplay
          : c.slideMixButtonDisplay,
      slideMixButtonLayout:
        c.slideMixButtonLayout === 'stack' || c.slideMixButtonLayout === 'row'
          ? c.slideMixButtonLayout
          : c.slideMixButtonLayout,
      slideMixFloatingCartEnabled:
        typeof c.slideMixFloatingCartEnabled === 'boolean'
          ? c.slideMixFloatingCartEnabled
          : c.slideMixFloatingCartEnabled,
      slideMixFloatingCartLabel:
        typeof c.slideMixFloatingCartLabel === 'string'
          ? c.slideMixFloatingCartLabel.slice(0, 60)
          : c.slideMixFloatingCartLabel,
      slideMixFloatingCartBg: c.slideMixFloatingCartBg
        ? sanitizeOptionalCssColor(c.slideMixFloatingCartBg) ?? '#EA6314'
        : c.slideMixFloatingCartBg,
      slideMixCartButtonLabel:
        typeof c.slideMixCartButtonLabel === 'string'
          ? c.slideMixCartButtonLabel.slice(0, 60)
          : c.slideMixCartButtonLabel,
      slideMixStoreName:
        typeof c.slideMixStoreName === 'string'
          ? c.slideMixStoreName.slice(0, 120)
          : c.slideMixStoreName,
      slideMixWaEnabled:
        typeof c.slideMixWaEnabled === 'boolean'
          ? c.slideMixWaEnabled
          : c.slideMixWaEnabled,
      slideMixWaNumber:
        typeof c.slideMixWaNumber === 'string'
          ? c.slideMixWaNumber.replace(/[^\d+]/g, '').slice(0, 24)
          : c.slideMixWaNumber,
      slideMixWaLabel:
        typeof c.slideMixWaLabel === 'string'
          ? c.slideMixWaLabel.slice(0, 60)
          : c.slideMixWaLabel,
      slideMixWaIntro:
        typeof c.slideMixWaIntro === 'string'
          ? c.slideMixWaIntro.slice(0, 400)
          : c.slideMixWaIntro,
      slideMixWaIncludeDetails:
        typeof c.slideMixWaIncludeDetails === 'boolean'
          ? c.slideMixWaIncludeDetails
          : c.slideMixWaIncludeDetails,
      adminCtaEnabled:
        typeof c.adminCtaEnabled === 'boolean' ? c.adminCtaEnabled : c.adminCtaEnabled,
      adminCtaLabel:
        typeof c.adminCtaLabel === 'string' ? c.adminCtaLabel.slice(0, 80) : c.adminCtaLabel,
      adminCtaActionType:
        c.adminCtaActionType === 'whatsapp' ||
        c.adminCtaActionType === 'page' ||
        c.adminCtaActionType === 'sheet'
          ? c.adminCtaActionType
          : c.adminCtaActionType,
      adminCtaWhatsappNumber:
        typeof c.adminCtaWhatsappNumber === 'string'
          ? c.adminCtaWhatsappNumber.slice(0, 32)
          : c.adminCtaWhatsappNumber,
      adminCtaWhatsappMessage:
        typeof c.adminCtaWhatsappMessage === 'string'
          ? c.adminCtaWhatsappMessage.slice(0, 400)
          : c.adminCtaWhatsappMessage,
      adminCtaTargetPageId:
        typeof c.adminCtaTargetPageId === 'string'
          ? c.adminCtaTargetPageId.slice(0, 100)
          : c.adminCtaTargetPageId,
      adminCtaBgColor: c.adminCtaBgColor
        ? sanitizeOptionalCssColor(c.adminCtaBgColor) ?? '#16A34A'
        : c.adminCtaBgColor,
      adminCtaTextColor: c.adminCtaTextColor
        ? sanitizeOptionalCssColor(c.adminCtaTextColor) ?? '#FFFFFF'
        : c.adminCtaTextColor,
      categoryButtons: sanitizedCategoryButtons,
      categoryActionMode:
        c.categoryActionMode === 'filter' || c.categoryActionMode === 'jump'
          ? c.categoryActionMode
          : c.categoryActionMode,
      categoryScrollMode:
        c.categoryScrollMode === 'horizontal' ||
        c.categoryScrollMode === 'vertical' ||
        c.categoryScrollMode === 'wrap'
          ? c.categoryScrollMode
          : c.categoryScrollMode,
      categoryShowScrollbar:
        typeof c.categoryShowScrollbar === 'boolean'
          ? c.categoryShowScrollbar
          : c.categoryShowScrollbar,
      categoryStickyHeader:
        typeof c.categoryStickyHeader === 'boolean'
          ? c.categoryStickyHeader
          : c.categoryStickyHeader,
      categoryStickyBg: c.categoryStickyBg
        ? sanitizeOptionalCssColor(c.categoryStickyBg) ?? '#FFFFFF'
        : c.categoryStickyBg,
      categoryStickyTopOffset:
        typeof c.categoryStickyTopOffset === 'number' && Number.isFinite(c.categoryStickyTopOffset)
          ? Math.max(0, Math.min(120, Math.round(c.categoryStickyTopOffset)))
          : c.categoryStickyTopOffset,
      fnbChildrenPosition:
        c.fnbChildrenPosition === 'above' || c.fnbChildrenPosition === 'below'
          ? c.fnbChildrenPosition
          : c.fnbChildrenPosition,
      fnbHideDefaultMenu:
        typeof c.fnbHideDefaultMenu === 'boolean'
          ? c.fnbHideDefaultMenu
          : c.fnbHideDefaultMenu,
      fnbItemOrder: Array.isArray(c.fnbItemOrder)
        ? c.fnbItemOrder
            .filter((k): k is string => typeof k === 'string' && k.trim().length > 0)
            .slice(0, 200)
            .map((k) => k.trim().slice(0, 140))
        : c.fnbItemOrder,
      rowLayoutMode:
        c.rowLayoutMode === 'horizontal' ||
        c.rowLayoutMode === 'vertical' ||
        c.rowLayoutMode === 'grid'
          ? c.rowLayoutMode
          : c.rowLayoutMode,
      rowColumns:
        typeof c.rowColumns === 'number' && Number.isFinite(c.rowColumns)
          ? Math.max(1, Math.min(20, Math.round(c.rowColumns)))
          : c.rowColumns,
      rowGridRows:
        typeof c.rowGridRows === 'number' && Number.isFinite(c.rowGridRows)
          ? Math.max(1, Math.min(10, Math.round(c.rowGridRows)))
          : c.rowGridRows,
      rowColumnWidth:
        typeof c.rowColumnWidth === 'number' && Number.isFinite(c.rowColumnWidth)
          ? Math.max(80, Math.min(340, Math.round(c.rowColumnWidth)))
          : c.rowColumnWidth,
      rowColumnMinHeight:
        typeof c.rowColumnMinHeight === 'number' && Number.isFinite(c.rowColumnMinHeight)
          ? Math.max(0, Math.min(360, Math.round(c.rowColumnMinHeight)))
          : c.rowColumnMinHeight,
      rowGap:
        typeof c.rowGap === 'number' && Number.isFinite(c.rowGap)
          ? Math.max(0, Math.min(32, Math.round(c.rowGap)))
          : c.rowGap,
      rowShowDots: typeof c.rowShowDots === 'boolean' ? c.rowShowDots : c.rowShowDots,
      rowShowScrollbar:
        typeof c.rowShowScrollbar === 'boolean' ? c.rowShowScrollbar : c.rowShowScrollbar,
      menuIconImage: c.menuIconImage ? sanitizeImageOrMediaUrl(c.menuIconImage) : c.menuIconImage,
      menuIconShape:
        c.menuIconShape === 'circle' ||
        c.menuIconShape === 'rounded' ||
        c.menuIconShape === 'square' ||
        c.menuIconShape === 'pill'
          ? c.menuIconShape
          : c.menuIconShape,
      menuIconRadius:
        typeof c.menuIconRadius === 'number' && Number.isFinite(c.menuIconRadius)
          ? Math.max(0, Math.min(48, Math.round(c.menuIconRadius)))
          : c.menuIconRadius,
      menuIconSize:
        typeof c.menuIconSize === 'number' && Number.isFinite(c.menuIconSize)
          ? Math.max(36, Math.min(160, Math.round(c.menuIconSize)))
          : c.menuIconSize,
      menuIconImageSize:
        typeof c.menuIconImageSize === 'number' && Number.isFinite(c.menuIconImageSize)
          ? Math.max(16, Math.min(160, Math.round(c.menuIconImageSize)))
          : c.menuIconImageSize,
      imageZoom:
        typeof c.imageZoom === 'number' && Number.isFinite(c.imageZoom)
          ? Math.max(50, Math.min(250, Math.round(c.imageZoom)))
          : c.imageZoom,
      heroLogoZoom:
        typeof c.heroLogoZoom === 'number' && Number.isFinite(c.heroLogoZoom)
          ? Math.max(50, Math.min(250, Math.round(c.heroLogoZoom)))
          : c.heroLogoZoom,
      heroCoverZoom:
        typeof c.heroCoverZoom === 'number' && Number.isFinite(c.heroCoverZoom)
          ? Math.max(50, Math.min(250, Math.round(c.heroCoverZoom)))
          : c.heroCoverZoom,
      menuIconImageFit:
        c.menuIconImageFit === 'cover' || c.menuIconImageFit === 'contain'
          ? c.menuIconImageFit
          : c.menuIconImageFit,
      menuIconImageZoom:
        typeof c.menuIconImageZoom === 'number' && Number.isFinite(c.menuIconImageZoom)
          ? Math.max(50, Math.min(250, Math.round(c.menuIconImageZoom)))
          : c.menuIconImageZoom,
      menuIconAction:
        c.menuIconAction === 'sheet' ||
        c.menuIconAction === 'card' ||
        c.menuIconAction === 'page' ||
        c.menuIconAction === 'url' ||
        c.menuIconAction === 'back'
          ? c.menuIconAction
          : c.menuIconAction,
      menuIconSheetPosition:
        c.menuIconSheetPosition === 'bottom' ||
        c.menuIconSheetPosition === 'right' ||
        c.menuIconSheetPosition === 'left' ||
        c.menuIconSheetPosition === 'top'
          ? c.menuIconSheetPosition
          : c.menuIconSheetPosition,
      sheetPosition:
        c.sheetPosition === 'bottom' ||
        c.sheetPosition === 'right' ||
        c.sheetPosition === 'left' ||
        c.sheetPosition === 'top'
          ? c.sheetPosition
          : undefined,
      menuIconBg: c.menuIconBg ? sanitizeCssColor(c.menuIconBg, '#F0F5FA') : c.menuIconBg,
      menuIconTextColor: c.menuIconTextColor
        ? sanitizeCssColor(c.menuIconTextColor, '#17243D')
        : c.menuIconTextColor,
      formChecklistItems: Array.isArray(c.formChecklistItems)
        ? c.formChecklistItems.map((it) => String(it || '').slice(0, 240))
        : c.formChecklistItems,
      cartProductImage: c.cartProductImage
        ? sanitizeImageOrMediaUrl(c.cartProductImage)
        : c.cartProductImage,
      cartAccentColor: c.cartAccentColor
        ? sanitizeCssColor(c.cartAccentColor, '#EA580C')
        : c.cartAccentColor,
      cartFloatingBg: c.cartFloatingBg
        ? sanitizeCssColor(c.cartFloatingBg, '#059669')
        : c.cartFloatingBg,
      cartFloatingPosition:
        c.cartFloatingPosition === 'bottom-floating' ||
        c.cartFloatingPosition === 'bottom-docked' ||
        c.cartFloatingPosition === 'top-floating' ||
        c.cartFloatingPosition === 'bottom-left' ||
        c.cartFloatingPosition === 'bottom-right' ||
        c.cartFloatingPosition === 'top-left' ||
        c.cartFloatingPosition === 'top-right'
          ? c.cartFloatingPosition
          : c.cartFloatingPosition,
      cardImage: c.cardImage ? sanitizeImageOrMediaUrl(c.cardImage) : c.cardImage,
      cardGalleryImages: Array.isArray(c.cardGalleryImages)
        ? c.cardGalleryImages.map((g) => sanitizeImageOrMediaUrl(g))
        : c.cardGalleryImages,
      cardMoreUrl: c.cardMoreUrl ? sanitizeExternalUrl(c.cardMoreUrl, '') : c.cardMoreUrl,
      cardActionUrl: c.cardActionUrl ? sanitizeExternalUrl(c.cardActionUrl, '') : c.cardActionUrl,
      cardGradientFrom: c.cardGradientFrom
        ? sanitizeCssColor(c.cardGradientFrom, '#F97316')
        : c.cardGradientFrom,
      cardGradientTo: c.cardGradientTo
        ? sanitizeCssColor(c.cardGradientTo, '#EA580C')
        : c.cardGradientTo,
      cardAccentColor: c.cardAccentColor
        ? sanitizeCssColor(c.cardAccentColor, '#2563EB')
        : c.cardAccentColor,
      cardTextColor: c.cardTextColor
        ? sanitizeCssColor(c.cardTextColor, '#FFFFFF')
        : c.cardTextColor,
      cardFeeItems: Array.isArray(c.cardFeeItems)
        ? c.cardFeeItems.map((fi) => ({
            id: String(fi.id || 'fee'),
            label: String(fi.label || '').slice(0, 80),
            value: String(fi.value || '').slice(0, 60),
          }))
        : c.cardFeeItems,
      cardMediaSize:
        typeof c.cardMediaSize === 'number' && Number.isFinite(c.cardMediaSize)
          ? Math.max(28, Math.min(260, Math.round(c.cardMediaSize)))
          : c.cardMediaSize,
      cardMediaHeight:
        typeof c.cardMediaHeight === 'number' && Number.isFinite(c.cardMediaHeight)
          ? Math.max(60, Math.min(480, Math.round(c.cardMediaHeight)))
          : c.cardMediaHeight,
      cardImageZoom:
        typeof c.cardImageZoom === 'number' && Number.isFinite(c.cardImageZoom)
          ? Math.max(50, Math.min(250, Math.round(c.cardImageZoom)))
          : c.cardImageZoom,
      cardImageFit:
        c.cardImageFit === 'cover' || c.cardImageFit === 'contain'
          ? c.cardImageFit
          : c.cardImageFit,
      cardImageRadius:
        typeof c.cardImageRadius === 'number' && Number.isFinite(c.cardImageRadius)
          ? Math.max(0, Math.min(999, Math.round(c.cardImageRadius)))
          : c.cardImageRadius,
      cardTitleSize:
        typeof c.cardTitleSize === 'number' && Number.isFinite(c.cardTitleSize)
          ? Math.max(9, Math.min(36, Math.round(c.cardTitleSize)))
          : c.cardTitleSize,
      cardTitleStyle:
        c.cardTitleStyle === 'normal' ||
        c.cardTitleStyle === 'bold' ||
        c.cardTitleStyle === 'italic' ||
        c.cardTitleStyle === 'bold_italic'
          ? c.cardTitleStyle
          : c.cardTitleStyle,
      cardPriceSize:
        typeof c.cardPriceSize === 'number' && Number.isFinite(c.cardPriceSize)
          ? Math.max(9, Math.min(32, Math.round(c.cardPriceSize)))
          : c.cardPriceSize,
      cardPriceStyle:
        c.cardPriceStyle === 'normal' ||
        c.cardPriceStyle === 'bold' ||
        c.cardPriceStyle === 'italic' ||
        c.cardPriceStyle === 'bold_italic'
          ? c.cardPriceStyle
          : c.cardPriceStyle,
      cardSubtitleSize:
        typeof c.cardSubtitleSize === 'number' && Number.isFinite(c.cardSubtitleSize)
          ? Math.max(9, Math.min(28, Math.round(c.cardSubtitleSize)))
          : c.cardSubtitleSize,
      cardSubtitleStyle:
        c.cardSubtitleStyle === 'normal' ||
        c.cardSubtitleStyle === 'bold' ||
        c.cardSubtitleStyle === 'italic' ||
        c.cardSubtitleStyle === 'bold_italic'
          ? c.cardSubtitleStyle
          : c.cardSubtitleStyle,
      cardTitleLines:
        c.cardTitleLines === 0 ||
        c.cardTitleLines === 1 ||
        c.cardTitleLines === 2 ||
        c.cardTitleLines === 3
          ? c.cardTitleLines
          : c.cardTitleLines,
      cardSubtitleLines:
        c.cardSubtitleLines === 0 ||
        c.cardSubtitleLines === 1 ||
        c.cardSubtitleLines === 2 ||
        c.cardSubtitleLines === 3
          ? c.cardSubtitleLines
          : c.cardSubtitleLines,
      cardTextGap:
        typeof c.cardTextGap === 'number' && Number.isFinite(c.cardTextGap)
          ? Math.max(0, Math.min(32, Math.round(c.cardTextGap)))
          : c.cardTextGap,
      cardLineHeight:
        typeof c.cardLineHeight === 'number' && Number.isFinite(c.cardLineHeight)
          ? Math.max(1, Math.min(2.6, Math.round(c.cardLineHeight * 100) / 100))
          : c.cardLineHeight,
      cardLetterSpacing:
        typeof c.cardLetterSpacing === 'number' && Number.isFinite(c.cardLetterSpacing)
          ? Math.max(-2, Math.min(10, Math.round(c.cardLetterSpacing * 10) / 10))
          : c.cardLetterSpacing,
      actionType:
        c.actionType === 'none' ||
        c.actionType === 'url' ||
        c.actionType === 'whatsapp' ||
        c.actionType === 'sheet' ||
        c.actionType === 'page' ||
        c.actionType === 'card' ||
        c.actionType === 'cart' ||
        c.actionType === 'back'
          ? c.actionType
          : c.actionType,
      actionUrl: c.actionUrl ? sanitizeExternalUrl(c.actionUrl, '') : c.actionUrl,
      actionWhatsappNumber:
        typeof c.actionWhatsappNumber === 'string'
          ? c.actionWhatsappNumber.replace(/[^\d+\s-]/g, '').slice(0, 32)
          : c.actionWhatsappNumber,
      actionWhatsappMessage:
        typeof c.actionWhatsappMessage === 'string'
          ? c.actionWhatsappMessage.slice(0, 1000)
          : c.actionWhatsappMessage,
      buttonOpenInNewTab:
        typeof c.buttonOpenInNewTab === 'boolean' ? c.buttonOpenInNewTab : c.buttonOpenInNewTab,
      actionSheetPosition:
        c.actionSheetPosition === 'bottom' ||
        c.actionSheetPosition === 'right' ||
        c.actionSheetPosition === 'left' ||
        c.actionSheetPosition === 'top'
          ? c.actionSheetPosition
          : c.actionSheetPosition,
      actionSheetTitle:
        typeof c.actionSheetTitle === 'string'
          ? c.actionSheetTitle.slice(0, 120)
          : c.actionSheetTitle,
      actionSheetBlocks: Array.isArray(c.actionSheetBlocks)
        ? c.actionSheetBlocks.map(sanitizeBlockTree)
        : c.actionSheetBlocks,
      cardHideDefaultContent:
        typeof c.cardHideDefaultContent === 'boolean'
          ? c.cardHideDefaultContent
          : c.cardHideDefaultContent,
      cardHideDefaultFooter:
        typeof c.cardHideDefaultFooter === 'boolean'
          ? c.cardHideDefaultFooter
          : c.cardHideDefaultFooter,
      heroHideDefaultContent:
        typeof c.heroHideDefaultContent === 'boolean'
          ? c.heroHideDefaultContent
          : c.heroHideDefaultContent,
      heroChildrenPosition:
        c.heroChildrenPosition === 'on_cover' ||
        c.heroChildrenPosition === 'inside_card' ||
        c.heroChildrenPosition === 'below_card' ||
        c.heroChildrenPosition === 'overlap_cover'
          ? c.heroChildrenPosition
          : c.heroChildrenPosition,
      floatingStudioItems: sanitizedFloatingStudioItems,
      fnbSliderItems: sanitizedFnbSliderItems,
      culinarySpinItems: sanitizedCulinarySpinItems,
      trainingPrograms: sanitizedTrainingPrograms,
      topSlotBlocks: Array.isArray(c.topSlotBlocks)
        ? c.topSlotBlocks.map(sanitizeBlockTree)
        : c.topSlotBlocks,
      cardFooterBlocks: Array.isArray(c.cardFooterBlocks)
        ? c.cardFooterBlocks.map(sanitizeBlockTree)
        : c.cardFooterBlocks,
      subLayerLayoutMode:
        c.subLayerLayoutMode === 'free' || c.subLayerLayoutMode === 'flow'
          ? c.subLayerLayoutMode
          : undefined,
      subLayerOrder: Array.isArray(c.subLayerOrder)
        ? c.subLayerOrder
            .filter((k): k is string => typeof k === 'string')
            .map((k) => k.replace(/[^\w:-]/g, '').slice(0, 64))
            .slice(0, 40)
        : undefined,
      subLayerPositions:
        c.subLayerPositions && typeof c.subLayerPositions === 'object'
          ? Object.fromEntries(
              Object.entries(c.subLayerPositions)
                .slice(0, 40)
                .map(([k, pos]) => {
                  const key = k.replace(/[^\w:-]/g, '').slice(0, 64);
                  const x =
                    typeof pos?.x === 'number' && Number.isFinite(pos.x)
                      ? Math.max(0, Math.min(100, Number(pos.x.toFixed(2))))
                      : 50;
                  const y =
                    typeof pos?.y === 'number' && Number.isFinite(pos.y)
                      ? Math.max(0, Math.min(100, Number(pos.y.toFixed(2))))
                      : 50;
                  const mode = pos?.mode === 'free' ? ('free' as const) : ('flow' as const);
                  const zIndex =
                    typeof pos?.zIndex === 'number' && Number.isFinite(pos.zIndex)
                      ? Math.max(1, Math.min(99, Math.round(pos.zIndex)))
                      : undefined;
                  return [key, { x, y, mode, ...(zIndex ? { zIndex } : {}) }];
                })
            )
          : undefined,
      freePosition:
        c.freePosition && typeof c.freePosition === 'object'
          ? {
              enabled: Boolean(c.freePosition.enabled),
              x:
                typeof c.freePosition.x === 'number' && Number.isFinite(c.freePosition.x)
                  ? Math.max(0, Math.min(100, Number(c.freePosition.x.toFixed(2))))
                  : 50,
              y:
                typeof c.freePosition.y === 'number' && Number.isFinite(c.freePosition.y)
                  ? Math.max(0, Math.min(100, Number(c.freePosition.y.toFixed(2))))
                  : 50,
              ...(typeof c.freePosition.zIndex === 'number' && Number.isFinite(c.freePosition.zIndex)
                ? { zIndex: Math.max(1, Math.min(99, Math.round(c.freePosition.zIndex))) }
                : {}),
            }
          : undefined,
      cardActionButtons:
        c.cardActionButtons && typeof c.cardActionButtons === 'object'
          ? {
              primaryEnabled:
                typeof c.cardActionButtons.primaryEnabled === 'boolean'
                  ? c.cardActionButtons.primaryEnabled
                  : undefined,
              primaryLabel:
                typeof c.cardActionButtons.primaryLabel === 'string'
                  ? c.cardActionButtons.primaryLabel.replace(/<[^>]+>/g, '').slice(0, 60)
                  : undefined,
              orderButtonId:
                typeof c.cardActionButtons.orderButtonId === 'string'
                  ? c.cardActionButtons.orderButtonId.replace(/[^\w-]/g, '').slice(0, 80)
                  : undefined,
              primaryStyleOverride:
                c.cardActionButtons.primaryStyleOverride &&
                typeof c.cardActionButtons.primaryStyleOverride === 'object'
                  ? {
                      label:
                        typeof c.cardActionButtons.primaryStyleOverride.label === 'string'
                          ? c.cardActionButtons.primaryStyleOverride.label
                              .replace(/<[^>]+>/g, '')
                              .slice(0, 60)
                          : undefined,
                      icon: c.cardActionButtons.primaryStyleOverride.icon,
                      iconOnly:
                        typeof c.cardActionButtons.primaryStyleOverride.iconOnly === 'boolean'
                          ? c.cardActionButtons.primaryStyleOverride.iconOnly
                          : undefined,
                      bgColor: c.cardActionButtons.primaryStyleOverride.bgColor
                        ? sanitizeCssColor(c.cardActionButtons.primaryStyleOverride.bgColor, '#059669')
                        : undefined,
                      textColor: c.cardActionButtons.primaryStyleOverride.textColor
                        ? sanitizeCssColor(c.cardActionButtons.primaryStyleOverride.textColor, '#FFFFFF')
                        : undefined,
                      iconColor: c.cardActionButtons.primaryStyleOverride.iconColor
                        ? sanitizeCssColor(c.cardActionButtons.primaryStyleOverride.iconColor, '#FFFFFF')
                        : undefined,
                      paddingX:
                        typeof c.cardActionButtons.primaryStyleOverride.paddingX === 'number' &&
                        Number.isFinite(c.cardActionButtons.primaryStyleOverride.paddingX)
                          ? Math.max(4, Math.min(80, Math.round(c.cardActionButtons.primaryStyleOverride.paddingX)))
                          : undefined,
                      paddingY:
                        typeof c.cardActionButtons.primaryStyleOverride.paddingY === 'number' &&
                        Number.isFinite(c.cardActionButtons.primaryStyleOverride.paddingY)
                          ? Math.max(2, Math.min(32, Math.round(c.cardActionButtons.primaryStyleOverride.paddingY)))
                          : undefined,
                    }
                  : undefined,
              secondaryEnabled:
                typeof c.cardActionButtons.secondaryEnabled === 'boolean'
                  ? c.cardActionButtons.secondaryEnabled
                  : undefined,
              secondaryKind:
                c.cardActionButtons.secondaryKind === 'order_type' ||
                c.cardActionButtons.secondaryKind === 'whatsapp' ||
                c.cardActionButtons.secondaryKind === 'detail' ||
                c.cardActionButtons.secondaryKind === 'url' ||
                c.cardActionButtons.secondaryKind === 'direct_wa'
                  ? c.cardActionButtons.secondaryKind
                  : undefined,
              secondaryOrderButtonId:
                typeof c.cardActionButtons.secondaryOrderButtonId === 'string'
                  ? c.cardActionButtons.secondaryOrderButtonId.replace(/[^\w-]/g, '').slice(0, 80)
                  : undefined,
              secondaryLabel:
                typeof c.cardActionButtons.secondaryLabel === 'string'
                  ? c.cardActionButtons.secondaryLabel.replace(/<[^>]+>/g, '').slice(0, 60)
                  : undefined,
              secondaryUrl: c.cardActionButtons.secondaryUrl
                ? sanitizeExternalUrl(c.cardActionButtons.secondaryUrl, '')
                : undefined,
              secondaryWhatsappMessage:
                typeof c.cardActionButtons.secondaryWhatsappMessage === 'string'
                  ? c.cardActionButtons.secondaryWhatsappMessage.replace(/<[^>]+>/g, '').slice(0, 300)
                  : undefined,
              secondaryStyleOverride:
                c.cardActionButtons.secondaryStyleOverride &&
                typeof c.cardActionButtons.secondaryStyleOverride === 'object'
                  ? {
                      label:
                        typeof c.cardActionButtons.secondaryStyleOverride.label === 'string'
                          ? c.cardActionButtons.secondaryStyleOverride.label
                              .replace(/<[^>]+>/g, '')
                              .slice(0, 60)
                          : undefined,
                      icon: c.cardActionButtons.secondaryStyleOverride.icon,
                      bgColor: c.cardActionButtons.secondaryStyleOverride.bgColor
                        ? sanitizeCssColor(
                            c.cardActionButtons.secondaryStyleOverride.bgColor,
                            '#17243D'
                          )
                        : undefined,
                      textColor: c.cardActionButtons.secondaryStyleOverride.textColor
                        ? sanitizeCssColor(
                            c.cardActionButtons.secondaryStyleOverride.textColor,
                            '#FFFFFF'
                          )
                        : undefined,
                      iconColor: c.cardActionButtons.secondaryStyleOverride.iconColor
                        ? sanitizeCssColor(
                            c.cardActionButtons.secondaryStyleOverride.iconColor,
                            '#FFFFFF'
                          )
                        : undefined,
                      iconOnly:
                        typeof c.cardActionButtons.secondaryStyleOverride.iconOnly === 'boolean'
                          ? c.cardActionButtons.secondaryStyleOverride.iconOnly
                          : undefined,
                      paddingX:
                        typeof c.cardActionButtons.secondaryStyleOverride.paddingX === 'number' &&
                        Number.isFinite(c.cardActionButtons.secondaryStyleOverride.paddingX)
                          ? Math.max(4, Math.min(80, Math.round(c.cardActionButtons.secondaryStyleOverride.paddingX)))
                          : undefined,
                      paddingY:
                        typeof c.cardActionButtons.secondaryStyleOverride.paddingY === 'number' &&
                        Number.isFinite(c.cardActionButtons.secondaryStyleOverride.paddingY)
                          ? Math.max(2, Math.min(32, Math.round(c.cardActionButtons.secondaryStyleOverride.paddingY)))
                          : undefined,
                    }
                  : undefined,
              extraButtons: sanitizeExtraActionButtons(c.cardActionButtons.extraButtons),
              buttonsLayout: sanitizeButtonsLayout(c.cardActionButtons.buttonsLayout),
              layout:
                c.cardActionButtons.layout === 'full' ||
                c.cardActionButtons.layout === 'side_by_side' ||
                c.cardActionButtons.layout === 'compact' ||
                c.cardActionButtons.layout === 'card_click'
                  ? c.cardActionButtons.layout
                  : undefined,
              buttonPosition:
                typeof c.cardActionButtons.buttonPosition === 'string' &&
                [
                  'top-left',
                  'top-center',
                  'top-right',
                  'middle-left',
                  'middle-center',
                  'middle-right',
                  'bottom-left',
                  'bottom-center',
                  'bottom-right',
                ].includes(c.cardActionButtons.buttonPosition)
                  ? c.cardActionButtons.buttonPosition
                  : undefined,
            }
          : undefined,
      productElements: sanitizeProductElements(c.productElements),
      actionOrderButtonId:
        typeof c.actionOrderButtonId === 'string'
          ? c.actionOrderButtonId.replace(/[^\w-]/g, '').slice(0, 80)
          : c.actionOrderButtonId,
      actionOrderProductName:
        typeof c.actionOrderProductName === 'string'
          ? c.actionOrderProductName.replace(/<[^>]+>/g, '').slice(0, 120)
          : c.actionOrderProductName,
      actionOrderProductPrice:
        typeof c.actionOrderProductPrice === 'string'
          ? c.actionOrderProductPrice.replace(/<[^>]+>/g, '').slice(0, 40)
          : c.actionOrderProductPrice,
      actionOrderMessage:
        typeof c.actionOrderMessage === 'string'
          ? c.actionOrderMessage.replace(/<[^>]+>/g, '').slice(0, 300)
          : c.actionOrderMessage,
      actionTargetPageId:
        typeof c.actionTargetPageId === 'string'
          ? c.actionTargetPageId.replace(/[^\w-]/g, '').slice(0, 80)
          : c.actionTargetPageId,
      actionTargetBlockId:
        typeof c.actionTargetBlockId === 'string'
          ? c.actionTargetBlockId.replace(/[^\w-]/g, '').slice(0, 80)
          : c.actionTargetBlockId,
      universalCartImage: c.universalCartImage
        ? sanitizeImageOrMediaUrl(c.universalCartImage)
        : c.universalCartImage,
      universalCartAccentColor: c.universalCartAccentColor
        ? sanitizeCssColor(c.universalCartAccentColor, '#059669')
        : c.universalCartAccentColor,
      universalCartFloatingBg: c.universalCartFloatingBg
        ? sanitizeCssColor(c.universalCartFloatingBg, '#059669')
        : c.universalCartFloatingBg,
      consultImage: c.consultImage
        ? sanitizeImageOrMediaUrl(c.consultImage)
        : c.consultImage,
      consultAccentColor: c.consultAccentColor
        ? sanitizeCssColor(c.consultAccentColor, '#059669')
        : c.consultAccentColor,
      consultFloatingBg: c.consultFloatingBg
        ? sanitizeCssColor(c.consultFloatingBg, '#059669')
        : c.consultFloatingBg,
      consultFloatingTextColor: c.consultFloatingTextColor
        ? sanitizeCssColor(c.consultFloatingTextColor, '#FFFFFF')
        : c.consultFloatingTextColor,
      sectionHeaderColor: c.sectionHeaderColor
        ? sanitizeCssColor(c.sectionHeaderColor, '#0F172A')
        : c.sectionHeaderColor,
      sectionHeaderLinkUrl: c.sectionHeaderLinkUrl
        ? sanitizeExternalUrl(c.sectionHeaderLinkUrl, '')
        : c.sectionHeaderLinkUrl,
      mergeInnerCardBg:
        typeof c.mergeInnerCardBg === 'boolean' ? c.mergeInnerCardBg : c.mergeInnerCardBg,
      universalCartFloatingPosition:
        c.universalCartFloatingPosition === 'bottom-floating' ||
        c.universalCartFloatingPosition === 'bottom-docked' ||
        c.universalCartFloatingPosition === 'top-floating' ||
        c.universalCartFloatingPosition === 'bottom-left' ||
        c.universalCartFloatingPosition === 'bottom-right' ||
        c.universalCartFloatingPosition === 'top-left' ||
        c.universalCartFloatingPosition === 'top-right'
          ? c.universalCartFloatingPosition
          : c.universalCartFloatingPosition,
      universalCartUnitSold:
        typeof c.universalCartUnitSold === 'number' && Number.isFinite(c.universalCartUnitSold)
          ? Math.max(0, Math.min(9999999, Math.round(c.universalCartUnitSold)))
          : c.universalCartUnitSold,
      backButtonLabel:
        typeof c.backButtonLabel === 'string'
          ? c.backButtonLabel.slice(0, 80)
          : c.backButtonLabel,
      backButtonBg: c.backButtonBg ? sanitizeCssColor(c.backButtonBg, '#FFFFFF') : c.backButtonBg,
      backButtonText: c.backButtonText
        ? sanitizeCssColor(c.backButtonText, '#0F172A')
        : c.backButtonText,
      backButtonIcon:
        typeof c.backButtonIcon === 'string'
          ? (c.backButtonIcon.replace(/[^\w-]/g, '').slice(0, 40) as BuilderBlock['content']['backButtonIcon'])
          : c.backButtonIcon,
      backButtonIconColor: c.backButtonIconColor
        ? sanitizeCssColor(c.backButtonIconColor, '#0F172A')
        : c.backButtonIconColor,
      backTargetPageId:
        typeof c.backTargetPageId === 'string'
          ? c.backTargetPageId.replace(/[^\w-]/g, '').slice(0, 80)
          : c.backTargetPageId,
      // Container Slider (Section G) & Pembungkus Animasi Card 3D
      containerLayoutMode:
        c.containerLayoutMode === 'normal' ||
        c.containerLayoutMode === 'slider_horizontal' ||
        c.containerLayoutMode === 'slider_vertical' ||
        c.containerLayoutMode === 'card_stack_3d' ||
        c.containerLayoutMode === 'widget_3d_slider' ||
        c.containerLayoutMode === 'widget_3d_single'
          ? c.containerLayoutMode
          : c.containerLayoutMode,
      sliderVisibleItems:
        typeof c.sliderVisibleItems === 'number' && Number.isFinite(c.sliderVisibleItems)
          ? Math.max(1, Math.min(6, Math.round(c.sliderVisibleItems)))
          : c.sliderVisibleItems,
      sliderGap:
        typeof c.sliderGap === 'number' && Number.isFinite(c.sliderGap)
          ? Math.max(0, Math.min(96, Math.round(c.sliderGap)))
          : c.sliderGap,
      sliderSpeedMs:
        typeof c.sliderSpeedMs === 'number' && Number.isFinite(c.sliderSpeedMs)
          ? Math.max(100, Math.min(2000, Math.round(c.sliderSpeedMs)))
          : c.sliderSpeedMs,
      sliderAutoplayIntervalMs:
        typeof c.sliderAutoplayIntervalMs === 'number' && Number.isFinite(c.sliderAutoplayIntervalMs)
          ? Math.max(1200, Math.min(15000, Math.round(c.sliderAutoplayIntervalMs)))
          : c.sliderAutoplayIntervalMs,
      sliderShowScrollbar:
        typeof c.sliderShowScrollbar === 'boolean'
          ? c.sliderShowScrollbar
          : c.sliderShowScrollbar,
      cardAnimTrigger:
        c.cardAnimTrigger === 'auto_interactive' ||
        c.cardAnimTrigger === 'auto_only' ||
        c.cardAnimTrigger === 'interactive_only'
          ? c.cardAnimTrigger
          : undefined,
      cardAnimIntensity:
        c.cardAnimIntensity === 'subtle' ||
        c.cardAnimIntensity === 'medium' ||
        c.cardAnimIntensity === 'strong'
          ? c.cardAnimIntensity
          : undefined,
      cardAnimSpeed:
        c.cardAnimSpeed === 'slow' ||
        c.cardAnimSpeed === 'normal' ||
        c.cardAnimSpeed === 'fast'
          ? c.cardAnimSpeed
          : undefined,
      cardAnimCardWidthPct:
        typeof c.cardAnimCardWidthPct === 'number' && Number.isFinite(c.cardAnimCardWidthPct)
          ? Math.max(40, Math.min(100, Math.round(c.cardAnimCardWidthPct)))
          : undefined,
      cardAnimFloatingShadow:
        typeof c.cardAnimFloatingShadow === 'boolean' ? c.cardAnimFloatingShadow : undefined,
      cardAnimSheen:
        typeof c.cardAnimSheen === 'boolean' ? c.cardAnimSheen : undefined,
      cardAnimHeightMode:
        c.cardAnimHeightMode === 'auto' ||
        c.cardAnimHeightMode === 'manual' ||
        c.cardAnimHeightMode === 'fit_screen'
          ? c.cardAnimHeightMode
          : undefined,
      cardAnimHeightPx:
        typeof c.cardAnimHeightPx === 'number' && Number.isFinite(c.cardAnimHeightPx)
          ? Math.max(200, Math.min(760, Math.round(c.cardAnimHeightPx)))
          : undefined,
      cardAnimAlignY:
        c.cardAnimAlignY === 'top' ||
        c.cardAnimAlignY === 'center' ||
        c.cardAnimAlignY === 'stretch'
          ? c.cardAnimAlignY
          : undefined,
      cardAnimInnerScroll:
        typeof c.cardAnimInnerScroll === 'boolean' ? c.cardAnimInnerScroll : undefined,
      cardStackPeekGap:
        typeof c.cardStackPeekGap === 'number' && Number.isFinite(c.cardStackPeekGap)
          ? Math.max(4, Math.min(64, Math.round(c.cardStackPeekGap)))
          : undefined,
      cardStackScaleStep:
        typeof c.cardStackScaleStep === 'number' && Number.isFinite(c.cardStackScaleStep)
          ? Math.max(3, Math.min(12, Math.round(c.cardStackScaleStep)))
          : undefined,
      cardStackVisibleCount:
        typeof c.cardStackVisibleCount === 'number' && Number.isFinite(c.cardStackVisibleCount)
          ? Math.max(2, Math.min(5, Math.round(c.cardStackVisibleCount)))
          : undefined,
      cardStackDirection:
        c.cardStackDirection === 'top' || c.cardStackDirection === 'bottom'
          ? c.cardStackDirection
          : undefined,
      cardStackSwipeMode:
        c.cardStackSwipeMode === 'both' ||
        c.cardStackSwipeMode === 'down_only' ||
        c.cardStackSwipeMode === 'up_only'
          ? c.cardStackSwipeMode
          : undefined,
      cardStackExpandOverflow:
        typeof c.cardStackExpandOverflow === 'boolean' ? c.cardStackExpandOverflow : undefined,
      cardStackExpandLabel:
        typeof c.cardStackExpandLabel === 'string'
          ? c.cardStackExpandLabel.replace(/<[^>]+>/g, '').slice(0, 60)
          : undefined,
      whatsappTemplateId:
        typeof c.whatsappTemplateId === 'string'
          ? c.whatsappTemplateId.replace(/[^\w-]/g, '').slice(0, 80)
          : c.whatsappTemplateId,
      whatsappLinkId:
        typeof c.whatsappLinkId === 'string'
          ? c.whatsappLinkId.replace(/[^\w-]/g, '').slice(0, 80)
          : c.whatsappLinkId,
      formWhatsappTemplateId:
        typeof c.formWhatsappTemplateId === 'string'
          ? c.formWhatsappTemplateId.replace(/[^\w-]/g, '').slice(0, 80)
          : c.formWhatsappTemplateId,
      formFields: Array.isArray(c.formFields)
        ? c.formFields.map((fld) => ({
            ...fld,
            id: String(fld.id || '').replace(/[^\w-]/g, '').slice(0, 64) || 'fld_1',
            label: String(fld.label || 'Kolom').slice(0, 120),
            placeholder: String(fld.placeholder || '').slice(0, 160),
            helpText: fld.helpText ? String(fld.helpText).slice(0, 200) : fld.helpText,
            errorMessage: fld.errorMessage ? String(fld.errorMessage).slice(0, 200) : fld.errorMessage,
            minLength:
              typeof fld.minLength === 'number' && Number.isFinite(fld.minLength) && fld.minLength > 0
                ? Math.min(2000, Math.round(fld.minLength))
                : undefined,
            maxLength:
              typeof fld.maxLength === 'number' && Number.isFinite(fld.maxLength) && fld.maxLength > 0
                ? Math.min(5000, Math.round(fld.maxLength))
                : undefined,
            phoneFormat:
              fld.phoneFormat === 'whatsapp'
                ? 'whatsapp'
                : fld.phoneFormat === 'general'
                ? 'general'
                : undefined,
            description: fld.description ? String(fld.description).slice(0, 400) : fld.description,
            options: Array.isArray(fld.options)
              ? fld.options.map((o) => String(o || '').slice(0, 120)).slice(0, 40)
              : fld.options,
          }))
        : c.formFields,
    },
    children: Array.isArray(block.children)
      ? block.children.map(sanitizeBlockTree)
      : undefined,
  };
}

function sanitizeTheme(theme: PageTheme): PageTheme {
  return {
    ...theme,
    canvasBg: sanitizeCssColor(theme?.canvasBg, '#F7F9F8'),
    cardBg: sanitizeCssColor(theme?.cardBg, '#FFFFFF'),
    textColor: sanitizeCssColor(theme?.textColor, '#0F172A'),
    accentColor: sanitizeCssColor(theme?.accentColor, '#10B981'),
    borderColor: sanitizeCssColor(theme?.borderColor, '#E2E8F0'),
    fontFamily: sanitizeFontFamily(theme?.fontFamily),
  };
}

export function sanitizeBuilderProject(raw: BuilderProject): BuilderProject {
  const safeBlocks = Array.isArray(raw.blocks) ? raw.blocks.map(sanitizeBlockTree) : [];
  const safeNav = raw.bottomNavbar
    ? {
        ...raw.bottomNavbar,
        barBg: sanitizeCssColor(raw.bottomNavbar.barBg, '#FFFFFF'),
        textColor: sanitizeCssColor(raw.bottomNavbar.textColor, '#0F172A'),
        accentColor: sanitizeCssColor(raw.bottomNavbar.accentColor, '#10B981'),
        borderColor: sanitizeCssColor(raw.bottomNavbar.borderColor, '#E2E8F0'),
        activeIconStyle:
          raw.bottomNavbar.activeIconStyle === 'outline' ||
          raw.bottomNavbar.activeIconStyle === 'fill'
            ? raw.bottomNavbar.activeIconStyle
            : undefined,
        inactiveIconStyle:
          raw.bottomNavbar.inactiveIconStyle === 'outline' ||
          raw.bottomNavbar.inactiveIconStyle === 'fill'
            ? raw.bottomNavbar.inactiveIconStyle
            : undefined,
        sheetGapBottom:
          typeof raw.bottomNavbar.sheetGapBottom === 'number' &&
          Number.isFinite(raw.bottomNavbar.sheetGapBottom)
            ? Math.max(0, Math.min(80, Math.round(raw.bottomNavbar.sheetGapBottom)))
            : undefined,
        sheetMarginX:
          typeof raw.bottomNavbar.sheetMarginX === 'number' &&
          Number.isFinite(raw.bottomNavbar.sheetMarginX)
            ? Math.max(0, Math.min(32, Math.round(raw.bottomNavbar.sheetMarginX)))
            : undefined,
        sheetPadding:
          typeof raw.bottomNavbar.sheetPadding === 'number' &&
          Number.isFinite(raw.bottomNavbar.sheetPadding)
            ? Math.max(8, Math.min(28, Math.round(raw.bottomNavbar.sheetPadding)))
            : undefined,
        items: Array.isArray(raw.bottomNavbar.items)
          ? raw.bottomNavbar.items.map((it) => ({
              ...it,
              iconUrl: it.iconUrl ? sanitizeImageOrMediaUrl(it.iconUrl) : it.iconUrl,
              iconStyle:
                it.iconStyle === 'outline' || it.iconStyle === 'fill' ? it.iconStyle : undefined,
              activeIcon: it.activeIcon && it.activeIcon !== 'none' ? it.activeIcon : undefined,
              activeIconUrl: it.activeIconUrl
                ? sanitizeImageOrMediaUrl(it.activeIconUrl)
                : it.activeIconUrl,
              activeIconStyle:
                it.activeIconStyle === 'outline' || it.activeIconStyle === 'fill'
                  ? it.activeIconStyle
                  : undefined,
              linkUrl: it.linkUrl ? sanitizeExternalUrl(it.linkUrl, '#') : it.linkUrl,
              categoryMode:
                it.categoryMode === 'jump' || it.categoryMode === 'filter'
                  ? it.categoryMode
                  : undefined,
              categoryShowAll:
                typeof it.categoryShowAll === 'boolean' ? it.categoryShowAll : undefined,
              categoryTargetTitle:
                typeof it.categoryTargetTitle === 'string'
                  ? it.categoryTargetTitle.replace(/<[^>]+>/g, '').trim().slice(0, 80)
                  : undefined,
              categoryTargetIds: Array.isArray(it.categoryTargetIds)
                ? it.categoryTargetIds
                    .filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
                    .map((id) => id.trim().slice(0, 120))
                    .slice(0, 100)
                : undefined,
              sheetPosition:
                it.sheetPosition === 'bottom' ||
                it.sheetPosition === 'right' ||
                it.sheetPosition === 'left' ||
                it.sheetPosition === 'top'
                  ? it.sheetPosition
                  : undefined,
              children: Array.isArray(it.children) ? it.children.map(sanitizeBlockTree) : [],
            }))
          : [],
      }
    : undefined;

  const ads = raw.adsConfig
    ? {
        ...raw.adsConfig,
        metaPixelId: String(raw.adsConfig.metaPixelId || '').replace(/[^\w-]/g, '').slice(0, 40),
        tiktokPixelId: String(raw.adsConfig.tiktokPixelId || '').replace(/[^\w-]/g, '').slice(0, 40),
        googleTagId: String(raw.adsConfig.googleTagId || '').replace(/[^\w-]/g, '').slice(0, 40),
        googleAdsConversionLabel: raw.adsConfig.googleAdsConversionLabel
          ? String(raw.adsConfig.googleAdsConversionLabel).replace(/[^\w-]/g, '').slice(0, 60)
          : raw.adsConfig.googleAdsConversionLabel,
        gtmContainerId: raw.adsConfig.gtmContainerId
          ? String(raw.adsConfig.gtmContainerId).replace(/[^\w-]/g, '').slice(0, 40)
          : raw.adsConfig.gtmContainerId,
      }
    : undefined;

  const publishing = raw.publishing
    ? {
        ...raw.publishing,
        seoTitle:
          typeof raw.publishing.seoTitle === 'string'
            ? raw.publishing.seoTitle.trim().slice(0, 120)
            : raw.publishing.seoTitle,
        seoDescription:
          typeof raw.publishing.seoDescription === 'string'
            ? raw.publishing.seoDescription.trim().slice(0, 300)
            : raw.publishing.seoDescription,
        seoImage: raw.publishing.seoImage
          ? sanitizeImageOrMediaUrl(raw.publishing.seoImage)
          : '',
        seoImageAlt:
          typeof raw.publishing.seoImageAlt === 'string'
            ? raw.publishing.seoImageAlt.trim().slice(0, 120)
            : raw.publishing.seoImageAlt,
        seoSiteName:
          typeof raw.publishing.seoSiteName === 'string'
            ? raw.publishing.seoSiteName.trim().slice(0, 80)
            : raw.publishing.seoSiteName,
        seoShareText:
          typeof raw.publishing.seoShareText === 'string'
            ? raw.publishing.seoShareText.trim().slice(0, 280)
            : raw.publishing.seoShareText,
      }
    : undefined;

  const safePages = Array.isArray(raw.pages)
    ? raw.pages.map((pg, idx) => ({
        id: String(pg.id || `pg_${idx + 1}`).replace(/[^\w-]/g, '').slice(0, 64),
        title: String(pg.title || `Halaman ${idx + 2}`).slice(0, 80),
        showBackButton: pg.showBackButton !== false,
        backButtonLabel:
          typeof pg.backButtonLabel === 'string'
            ? pg.backButtonLabel.slice(0, 60)
            : 'Kembali',
        blocks: Array.isArray(pg.blocks) ? pg.blocks.map(sanitizeBlockTree) : [],
      }))
    : undefined;

  const safeWhatsappCenter = raw.whatsappCenter
    ? {
        mainPhone: String(raw.whatsappCenter.mainPhone || '').replace(/[^\d+]/g, '').slice(0, 24),
        businessName: String(raw.whatsappCenter.businessName || raw.title || 'Usaha Aktif').slice(0, 120),
        businessInfo: String(raw.whatsappCenter.businessInfo || '').slice(0, 300),
        defaultTemplateByType: { ...(raw.whatsappCenter.defaultTemplateByType || {}) },
        templates: Array.isArray(raw.whatsappCenter.templates)
          ? raw.whatsappCenter.templates.slice(0, 60).map((t, idx) => ({
              id: String(t.id || `wa_tpl_${idx + 1}`).replace(/[^\w-]/g, '').slice(0, 64),
              name: String(t.name || `Templat ${idx + 1}`).slice(0, 100),
              type: t.type || 'templat_khusus',
              ...(t.purpose === 'belanja' || t.purpose === 'konsultasi'
                ? { purpose: t.purpose }
                : {}),
              ...(t.businessCategory &&
              [
                'fnb',
                'belanja_fisik',
                'produk_jasa',
                'produk_digital',
                'produk_pelatihan',
                'produk_layanan',
              ].includes(t.businessCategory)
                ? { businessCategory: t.businessCategory }
                : {}),
              body: String(t.body || '')
                .replace(/<[^>]+>/g, '')
                .slice(0, 4000),
              isDefault: Boolean(t.isDefault),
              updatedAt: typeof t.updatedAt === 'number' ? t.updatedAt : Date.now(),
            }))
          : [],
        links: Array.isArray(raw.whatsappCenter.links)
          ? raw.whatsappCenter.links.slice(0, 50).map((l, idx) => ({
              id: String(l.id || `wa_link_${idx + 1}`).replace(/[^\w-]/g, '').slice(0, 64),
              name: String(l.name || `Tautan WA ${idx + 1}`).slice(0, 100),
              functionType: l.functionType || 'konsultasi',
              phone: String(l.phone || '').replace(/[^\d+]/g, '').slice(0, 24),
              templateId: l.templateId ? String(l.templateId).replace(/[^\w-]/g, '').slice(0, 64) : undefined,
              customMessage: l.customMessage
                ? String(l.customMessage).replace(/<[^>]+>/g, '').slice(0, 2000)
                : undefined,
              active: l.active !== false,
              updatedAt: typeof l.updatedAt === 'number' ? l.updatedAt : Date.now(),
            }))
          : [],
        updatedAt: typeof raw.whatsappCenter.updatedAt === 'number' ? raw.whatsappCenter.updatedAt : Date.now(),
      }
    : undefined;

  const rawAdv = raw.advanceOptions ?? { showUnitSold: true, blockLayout: 'stacked' as const };
  const safeAdvanceOptions = {
    ...rawAdv,
    fullscreenButtonPosition:
      rawAdv.fullscreenButtonPosition === 'top_auto_hide' ||
      rawAdv.fullscreenButtonPosition === 'bottom_right' ||
      rawAdv.fullscreenButtonPosition === 'bottom_left' ||
      rawAdv.fullscreenButtonPosition === 'hidden'
        ? rawAdv.fullscreenButtonPosition
        : rawAdv.fullscreenButtonPosition,
    mobileFitMode:
      rawAdv.mobileFitMode === 'auto' ||
      rawAdv.mobileFitMode === 'compact' ||
      rawAdv.mobileFitMode === 'normal' ||
      rawAdv.mobileFitMode === 'custom'
        ? rawAdv.mobileFitMode
        : rawAdv.mobileFitMode,
    mobileFitScale:
      typeof rawAdv.mobileFitScale === 'number' && Number.isFinite(rawAdv.mobileFitScale)
        ? Math.max(75, Math.min(100, Math.round(rawAdv.mobileFitScale)))
        : rawAdv.mobileFitScale,
    pageViewportLock:
      typeof rawAdv.pageViewportLock === 'boolean' ? rawAdv.pageViewportLock : undefined,
  };

  const rawCheckout = raw.cartCheckout;
  const safeCartCheckout = rawCheckout
    ? {
        ...rawCheckout,
        enabled: rawCheckout.enabled !== false,
        productCategoriesEnabled:
          typeof rawCheckout.productCategoriesEnabled === 'boolean'
            ? rawCheckout.productCategoriesEnabled
            : undefined,
        businessCategory:
          rawCheckout.businessCategory === 'fnb' ||
          rawCheckout.businessCategory === 'belanja_fisik' ||
          rawCheckout.businessCategory === 'produk_jasa' ||
          rawCheckout.businessCategory === 'produk_digital' ||
          rawCheckout.businessCategory === 'produk_pelatihan' ||
          rawCheckout.businessCategory === 'produk_layanan'
            ? rawCheckout.businessCategory
            : undefined,
        storeLocation:
          rawCheckout.storeLocation && typeof rawCheckout.storeLocation === 'object'
            ? {
                enabled: rawCheckout.storeLocation.enabled !== false,
                shippingEstimatorEnabled:
                  rawCheckout.storeLocation.shippingEstimatorEnabled !== false,
                lat:
                  typeof rawCheckout.storeLocation.lat === 'number' &&
                  Number.isFinite(rawCheckout.storeLocation.lat)
                    ? Math.max(-90, Math.min(90, rawCheckout.storeLocation.lat))
                    : undefined,
                lng:
                  typeof rawCheckout.storeLocation.lng === 'number' &&
                  Number.isFinite(rawCheckout.storeLocation.lng)
                    ? Math.max(-180, Math.min(180, rawCheckout.storeLocation.lng))
                    : undefined,
                address:
                  typeof rawCheckout.storeLocation.address === 'string'
                    ? rawCheckout.storeLocation.address.replace(/<[^>]+>/g, '').slice(0, 260)
                    : undefined,
                label:
                  typeof rawCheckout.storeLocation.label === 'string'
                    ? rawCheckout.storeLocation.label.replace(/<[^>]+>/g, '').slice(0, 80)
                    : undefined,
                mapsUrl:
                  typeof rawCheckout.storeLocation.mapsUrl === 'string'
                    ? rawCheckout.storeLocation.mapsUrl.replace(/<[^>]+>/g, '').slice(0, 300)
                    : undefined,
                localCourierPhone:
                  typeof rawCheckout.storeLocation.localCourierPhone === 'string'
                    ? rawCheckout.storeLocation.localCourierPhone.replace(/[^\d+\s-]/g, '').slice(0, 24)
                    : undefined,
                localCourierName:
                  typeof rawCheckout.storeLocation.localCourierName === 'string'
                    ? rawCheckout.storeLocation.localCourierName.replace(/<[^>]+>/g, '').slice(0, 60)
                    : undefined,
                localCourierPricing:
                  rawCheckout.storeLocation.localCourierPricing &&
                  typeof rawCheckout.storeLocation.localCourierPricing === 'object'
                    ? {
                        pricingMode:
                          rawCheckout.storeLocation.localCourierPricing.pricingMode === 'per_kota'
                            ? ('per_kota' as const)
                            : ('per_kilo' as const),
                        regulerEnabled:
                          rawCheckout.storeLocation.localCourierPricing.regulerEnabled !== false,
                        regulerBaseFare:
                          typeof rawCheckout.storeLocation.localCourierPricing.regulerBaseFare ===
                            'number' &&
                          Number.isFinite(
                            rawCheckout.storeLocation.localCourierPricing.regulerBaseFare
                          )
                            ? Math.max(
                                0,
                                Math.round(
                                  rawCheckout.storeLocation.localCourierPricing.regulerBaseFare
                                )
                              )
                            : undefined,
                        regulerBaseKm:
                          typeof rawCheckout.storeLocation.localCourierPricing.regulerBaseKm ===
                            'number' &&
                          Number.isFinite(
                            rawCheckout.storeLocation.localCourierPricing.regulerBaseKm
                          )
                            ? Math.max(
                                0,
                                Math.min(
                                  50,
                                  Math.round(
                                    rawCheckout.storeLocation.localCourierPricing.regulerBaseKm
                                  )
                                )
                              )
                            : undefined,
                        regulerPerKmFare:
                          typeof rawCheckout.storeLocation.localCourierPricing.regulerPerKmFare ===
                            'number' &&
                          Number.isFinite(
                            rawCheckout.storeLocation.localCourierPricing.regulerPerKmFare
                          )
                            ? Math.max(
                                0,
                                Math.round(
                                  rawCheckout.storeLocation.localCourierPricing.regulerPerKmFare
                                )
                              )
                            : undefined,
                        regulerCityFare:
                          typeof rawCheckout.storeLocation.localCourierPricing.regulerCityFare ===
                            'number' &&
                          Number.isFinite(
                            rawCheckout.storeLocation.localCourierPricing.regulerCityFare
                          )
                            ? Math.max(
                                0,
                                Math.round(
                                  rawCheckout.storeLocation.localCourierPricing.regulerCityFare
                                )
                              )
                            : undefined,
                        expressEnabled:
                          rawCheckout.storeLocation.localCourierPricing.expressEnabled !== false,
                        expressBaseFare:
                          typeof rawCheckout.storeLocation.localCourierPricing.expressBaseFare ===
                            'number' &&
                          Number.isFinite(
                            rawCheckout.storeLocation.localCourierPricing.expressBaseFare
                          )
                            ? Math.max(
                                0,
                                Math.round(
                                  rawCheckout.storeLocation.localCourierPricing.expressBaseFare
                                )
                              )
                            : undefined,
                        expressBaseKm:
                          typeof rawCheckout.storeLocation.localCourierPricing.expressBaseKm ===
                            'number' &&
                          Number.isFinite(
                            rawCheckout.storeLocation.localCourierPricing.expressBaseKm
                          )
                            ? Math.max(
                                0,
                                Math.min(
                                  50,
                                  Math.round(
                                    rawCheckout.storeLocation.localCourierPricing.expressBaseKm
                                  )
                                )
                              )
                            : undefined,
                        expressPerKmFare:
                          typeof rawCheckout.storeLocation.localCourierPricing.expressPerKmFare ===
                            'number' &&
                          Number.isFinite(
                            rawCheckout.storeLocation.localCourierPricing.expressPerKmFare
                          )
                            ? Math.max(
                                0,
                                Math.round(
                                  rawCheckout.storeLocation.localCourierPricing.expressPerKmFare
                                )
                              )
                            : undefined,
                        expressCityFare:
                          typeof rawCheckout.storeLocation.localCourierPricing.expressCityFare ===
                            'number' &&
                          Number.isFinite(
                            rawCheckout.storeLocation.localCourierPricing.expressCityFare
                          )
                            ? Math.max(
                                0,
                                Math.round(
                                  rawCheckout.storeLocation.localCourierPricing.expressCityFare
                                )
                              )
                            : undefined,
                      }
                    : undefined,
                storeCourierEnabled:
                  typeof rawCheckout.storeLocation.storeCourierEnabled === 'boolean'
                    ? rawCheckout.storeLocation.storeCourierEnabled
                    : undefined,
                storeCourierPhone:
                  typeof rawCheckout.storeLocation.storeCourierPhone === 'string'
                    ? rawCheckout.storeLocation.storeCourierPhone
                        .replace(/[^\d+\s-]/g, '')
                        .slice(0, 24)
                    : undefined,
                storeCourierName:
                  typeof rawCheckout.storeLocation.storeCourierName === 'string'
                    ? rawCheckout.storeLocation.storeCourierName.replace(/<[^>]+>/g, '').slice(0, 60)
                    : undefined,
                storeCourierPricing:
                  rawCheckout.storeLocation.storeCourierPricing &&
                  typeof rawCheckout.storeLocation.storeCourierPricing === 'object'
                    ? {
                        pricingMode:
                          rawCheckout.storeLocation.storeCourierPricing.pricingMode === 'per_kota'
                            ? ('per_kota' as const)
                            : ('per_kilo' as const),
                        regulerEnabled:
                          rawCheckout.storeLocation.storeCourierPricing.regulerEnabled !== false,
                        regulerBaseFare:
                          typeof rawCheckout.storeLocation.storeCourierPricing.regulerBaseFare ===
                            'number' &&
                          Number.isFinite(
                            rawCheckout.storeLocation.storeCourierPricing.regulerBaseFare
                          )
                            ? Math.max(
                                0,
                                Math.round(
                                  rawCheckout.storeLocation.storeCourierPricing.regulerBaseFare
                                )
                              )
                            : undefined,
                        regulerBaseKm:
                          typeof rawCheckout.storeLocation.storeCourierPricing.regulerBaseKm ===
                            'number' &&
                          Number.isFinite(
                            rawCheckout.storeLocation.storeCourierPricing.regulerBaseKm
                          )
                            ? Math.max(
                                0,
                                Math.min(
                                  50,
                                  Math.round(
                                    rawCheckout.storeLocation.storeCourierPricing.regulerBaseKm
                                  )
                                )
                              )
                            : undefined,
                        regulerPerKmFare:
                          typeof rawCheckout.storeLocation.storeCourierPricing.regulerPerKmFare ===
                            'number' &&
                          Number.isFinite(
                            rawCheckout.storeLocation.storeCourierPricing.regulerPerKmFare
                          )
                            ? Math.max(
                                0,
                                Math.round(
                                  rawCheckout.storeLocation.storeCourierPricing.regulerPerKmFare
                                )
                              )
                            : undefined,
                        regulerCityFare:
                          typeof rawCheckout.storeLocation.storeCourierPricing.regulerCityFare ===
                            'number' &&
                          Number.isFinite(
                            rawCheckout.storeLocation.storeCourierPricing.regulerCityFare
                          )
                            ? Math.max(
                                0,
                                Math.round(
                                  rawCheckout.storeLocation.storeCourierPricing.regulerCityFare
                                )
                              )
                            : undefined,
                        expressEnabled:
                          rawCheckout.storeLocation.storeCourierPricing.expressEnabled !== false,
                        expressBaseFare:
                          typeof rawCheckout.storeLocation.storeCourierPricing.expressBaseFare ===
                            'number' &&
                          Number.isFinite(
                            rawCheckout.storeLocation.storeCourierPricing.expressBaseFare
                          )
                            ? Math.max(
                                0,
                                Math.round(
                                  rawCheckout.storeLocation.storeCourierPricing.expressBaseFare
                                )
                              )
                            : undefined,
                        expressBaseKm:
                          typeof rawCheckout.storeLocation.storeCourierPricing.expressBaseKm ===
                            'number' &&
                          Number.isFinite(
                            rawCheckout.storeLocation.storeCourierPricing.expressBaseKm
                          )
                            ? Math.max(
                                0,
                                Math.min(
                                  50,
                                  Math.round(
                                    rawCheckout.storeLocation.storeCourierPricing.expressBaseKm
                                  )
                                )
                              )
                            : undefined,
                        expressPerKmFare:
                          typeof rawCheckout.storeLocation.storeCourierPricing.expressPerKmFare ===
                            'number' &&
                          Number.isFinite(
                            rawCheckout.storeLocation.storeCourierPricing.expressPerKmFare
                          )
                            ? Math.max(
                                0,
                                Math.round(
                                  rawCheckout.storeLocation.storeCourierPricing.expressPerKmFare
                                )
                              )
                            : undefined,
                        expressCityFare:
                          typeof rawCheckout.storeLocation.storeCourierPricing.expressCityFare ===
                            'number' &&
                          Number.isFinite(
                            rawCheckout.storeLocation.storeCourierPricing.expressCityFare
                          )
                            ? Math.max(
                                0,
                                Math.round(
                                  rawCheckout.storeLocation.storeCourierPricing.expressCityFare
                                )
                              )
                            : undefined,
                      }
                    : undefined,
              }
            : undefined,
        orderButtons: Array.isArray(rawCheckout.orderButtons)
          ? rawCheckout.orderButtons.slice(0, 24).map((btn, idx) => ({
              id: String(btn?.id || `ob_${idx + 1}`).replace(/[^\w-]/g, '').slice(0, 64),
              orderTypeKey: String(btn?.orderTypeKey || 'custom').replace(/[^\w-]/g, '').slice(0, 64),
              label: String(btn?.label || `Tombol ${idx + 1}`).replace(/<[^>]+>/g, '').slice(0, 60),
              description:
                typeof btn?.description === 'string'
                  ? btn.description.replace(/<[^>]+>/g, '').slice(0, 160)
                  : undefined,
              enabled: btn?.enabled !== false,
              isPrimary: Boolean(btn?.isPrimary),
              destination:
                btn?.destination === 'direct_wa' ? ('direct_wa' as const) : ('loop_pesanan' as const),
              waMessageTemplate:
                typeof btn?.waMessageTemplate === 'string'
                  ? btn.waMessageTemplate.replace(/<[^>]+>/g, '').slice(0, 500)
                  : undefined,
              waContactTarget:
                typeof btn?.waContactTarget === 'string' && btn.waContactTarget.trim()
                  ? btn.waContactTarget.replace(/[^\w:+\s-]/g, '').slice(0, 80)
                  : undefined,
            }))
          : undefined,
        itemOrderButtonMap:
          rawCheckout.itemOrderButtonMap && typeof rawCheckout.itemOrderButtonMap === 'object'
            ? Object.fromEntries(
                Object.entries(rawCheckout.itemOrderButtonMap)
                  .slice(0, 300)
                  .filter(
                    ([k, v]) =>
                      typeof k === 'string' &&
                      k.trim().length > 0 &&
                      typeof v === 'string' &&
                      v.trim().length > 0
                  )
                  .map(([k, v]) => [
                    k.replace(/[^\w:-]/g, '').slice(0, 120),
                    String(v).replace(/[^\w-]/g, '').slice(0, 80),
                  ])
              )
            : undefined,
        itemButtonStyleMap:
          rawCheckout.itemButtonStyleMap && typeof rawCheckout.itemButtonStyleMap === 'object'
            ? Object.fromEntries(
                Object.entries(rawCheckout.itemButtonStyleMap)
                  .slice(0, 500)
                  .filter(
                    ([k, v]) =>
                      typeof k === 'string' && k.trim().length > 0 && v && typeof v === 'object'
                  )
                  .map(([k, v]: [string, any]) => {
                    const safeLabel =
                      typeof v.label === 'string' && v.label.trim()
                        ? v.label.replace(/<[^>]+>/g, '').slice(0, 60)
                        : undefined;
                    const safeIcon =
                      typeof v.icon === 'string' && ALLOWED_ORDER_BUTTON_ICONS.has(v.icon)
                        ? (v.icon as OrderButtonIconId)
                        : undefined;
                    const safeBg =
                      typeof v.bgColor === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(v.bgColor.trim())
                        ? v.bgColor.trim()
                        : undefined;
                    const safeText =
                      typeof v.textColor === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(v.textColor.trim())
                        ? v.textColor.trim()
                        : undefined;
                    const safeIconColor =
                      typeof v.iconColor === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(v.iconColor.trim())
                        ? v.iconColor.trim()
                        : undefined;
                    const safeEnabled =
                      typeof v.enabled === 'boolean' ? v.enabled : undefined;
                    const safeIconOnly =
                      typeof v.iconOnly === 'boolean' ? v.iconOnly : undefined;
                    const allowedPositions = new Set([
                      'top-left',
                      'top-center',
                      'top-right',
                      'middle-left',
                      'middle-center',
                      'middle-right',
                      'bottom-left',
                      'bottom-center',
                      'bottom-right',
                    ]);
                    const safeButtonPos =
                      typeof v.buttonPosition === 'string' && allowedPositions.has(v.buttonPosition)
                        ? (v.buttonPosition as any)
                        : undefined;
                    const safePadX =
                      typeof v.paddingX === 'number' && Number.isFinite(v.paddingX)
                        ? Math.max(4, Math.min(80, Math.round(v.paddingX)))
                        : undefined;
                    const safePadY =
                      typeof v.paddingY === 'number' && Number.isFinite(v.paddingY)
                        ? Math.max(2, Math.min(32, Math.round(v.paddingY)))
                        : undefined;
                    const safeExtraButtons = sanitizeExtraActionButtons(v.extraButtons);
                    const safeButtonsLayout = sanitizeButtonsLayout(v.buttonsLayout);
                    return [
                      k.replace(/[^\w:-]/g, '').slice(0, 120),
                      {
                        ...(safeEnabled !== undefined ? { enabled: safeEnabled } : {}),
                        ...(safeLabel ? { label: safeLabel } : {}),
                        ...(safeIcon ? { icon: safeIcon } : {}),
                        ...(safeIconOnly !== undefined ? { iconOnly: safeIconOnly } : {}),
                        ...(safeBg ? { bgColor: safeBg } : {}),
                        ...(safeText ? { textColor: safeText } : {}),
                        ...(safeIconColor ? { iconColor: safeIconColor } : {}),
                        ...(safeButtonPos ? { buttonPosition: safeButtonPos } : {}),
                        ...(safePadX !== undefined ? { paddingX: safePadX } : {}),
                        ...(safePadY !== undefined ? { paddingY: safePadY } : {}),
                        ...(safeExtraButtons ? { extraButtons: safeExtraButtons } : {}),
                        ...(safeButtonsLayout ? { buttonsLayout: safeButtonsLayout } : {}),
                      },
                    ];
                  })
                  .filter(([, obj]) => Object.keys(obj as object).length > 0)
              )
            : undefined,
        defaultOrderButtonStyle:
          rawCheckout.defaultOrderButtonStyle && typeof rawCheckout.defaultOrderButtonStyle === 'object'
            ? {
                ...(typeof rawCheckout.defaultOrderButtonStyle.enabled === 'boolean'
                  ? { enabled: rawCheckout.defaultOrderButtonStyle.enabled }
                  : {}),
                ...(typeof rawCheckout.defaultOrderButtonStyle.label === 'string' &&
                rawCheckout.defaultOrderButtonStyle.label.trim()
                  ? {
                      label: rawCheckout.defaultOrderButtonStyle.label
                        .replace(/<[^>]+>/g, '')
                        .slice(0, 60),
                    }
                  : {}),
                ...(typeof rawCheckout.defaultOrderButtonStyle.iconOnly === 'boolean'
                  ? { iconOnly: rawCheckout.defaultOrderButtonStyle.iconOnly }
                  : {}),
                ...(typeof rawCheckout.defaultOrderButtonStyle.bgColor === 'string' &&
                /^#[0-9a-fA-F]{3,8}$/.test(rawCheckout.defaultOrderButtonStyle.bgColor.trim())
                  ? { bgColor: rawCheckout.defaultOrderButtonStyle.bgColor.trim() }
                  : {}),
                ...(typeof rawCheckout.defaultOrderButtonStyle.textColor === 'string' &&
                /^#[0-9a-fA-F]{3,8}$/.test(rawCheckout.defaultOrderButtonStyle.textColor.trim())
                  ? { textColor: rawCheckout.defaultOrderButtonStyle.textColor.trim() }
                  : {}),
                ...(typeof rawCheckout.defaultOrderButtonStyle.iconColor === 'string' &&
                /^#[0-9a-fA-F]{3,8}$/.test(rawCheckout.defaultOrderButtonStyle.iconColor.trim())
                  ? { iconColor: rawCheckout.defaultOrderButtonStyle.iconColor.trim() }
                  : {}),
                ...(typeof rawCheckout.defaultOrderButtonStyle.icon === 'string'
                  ? { icon: rawCheckout.defaultOrderButtonStyle.icon as any }
                  : {}),
                ...(typeof rawCheckout.defaultOrderButtonStyle.buttonPosition === 'string' &&
                [
                  'top-left',
                  'top-center',
                  'top-right',
                  'middle-left',
                  'middle-center',
                  'middle-right',
                  'bottom-left',
                  'bottom-center',
                  'bottom-right',
                ].includes(rawCheckout.defaultOrderButtonStyle.buttonPosition)
                  ? { buttonPosition: rawCheckout.defaultOrderButtonStyle.buttonPosition as any }
                  : {}),
                ...(typeof rawCheckout.defaultOrderButtonStyle.paddingX === 'number' &&
                Number.isFinite(rawCheckout.defaultOrderButtonStyle.paddingX)
                  ? {
                      paddingX: Math.max(
                        4,
                        Math.min(80, Math.round(rawCheckout.defaultOrderButtonStyle.paddingX))
                      ),
                    }
                  : {}),
                ...(typeof rawCheckout.defaultOrderButtonStyle.paddingY === 'number' &&
                Number.isFinite(rawCheckout.defaultOrderButtonStyle.paddingY)
                  ? {
                      paddingY: Math.max(
                        2,
                        Math.min(32, Math.round(rawCheckout.defaultOrderButtonStyle.paddingY))
                      ),
                    }
                  : {}),
                ...(sanitizeExtraActionButtons(rawCheckout.defaultOrderButtonStyle.extraButtons)
                  ? {
                      extraButtons: sanitizeExtraActionButtons(
                        rawCheckout.defaultOrderButtonStyle.extraButtons
                      ),
                    }
                  : {}),
                ...(sanitizeButtonsLayout(rawCheckout.defaultOrderButtonStyle.buttonsLayout)
                  ? {
                      buttonsLayout: sanitizeButtonsLayout(
                        rawCheckout.defaultOrderButtonStyle.buttonsLayout
                      ),
                    }
                  : {}),
              }
            : undefined,
        waContacts: Array.isArray(rawCheckout.waContacts)
          ? rawCheckout.waContacts.slice(0, 30).map((c: any, idx: number) => ({
              id: String(c?.id || `wa_c_${idx + 1}`).replace(/[^\w-]/g, '').slice(0, 64),
              name: String(c?.name ?? '').replace(/<[^>]+>/g, '').slice(0, 60),
              phone: String(c?.phone ?? '').replace(/[^\d+\s-]/g, '').slice(0, 24),
              isPrimary: Boolean(c?.isPrimary),
            }))
          : undefined,
        itemWaPhoneMap:
          rawCheckout.itemWaPhoneMap && typeof rawCheckout.itemWaPhoneMap === 'object'
            ? Object.fromEntries(
                Object.entries(rawCheckout.itemWaPhoneMap)
                  .slice(0, 500)
                  .filter(
                    ([k, v]) =>
                      typeof k === 'string' &&
                      k.trim().length > 0 &&
                      typeof v === 'string' &&
                      v.trim().length > 0
                  )
                  .map(([k, v]) => [
                    k.replace(/[^\w:-]/g, '').slice(0, 120),
                    String(v).replace(/[^\w:+\s-]/g, '').slice(0, 80),
                  ])
              )
            : undefined,
        orderTypeCheckoutConfigs:
          rawCheckout.orderTypeCheckoutConfigs &&
          typeof rawCheckout.orderTypeCheckoutConfigs === 'object'
            ? Object.fromEntries(
                Object.entries(rawCheckout.orderTypeCheckoutConfigs)
                  .slice(0, 32)
                  .filter(
                    ([k, v]) => typeof k === 'string' && k.trim().length > 0 && v && typeof v === 'object'
                  )
                  .map(([k, v]: [string, any]) => [
                    k.replace(/[^\w-]/g, '').slice(0, 80),
                    {
                      shippingEnabled: typeof v.shippingEnabled === 'boolean' ? v.shippingEnabled : undefined,
                      shippingSectionTitle:
                        typeof v.shippingSectionTitle === 'string'
                          ? v.shippingSectionTitle.replace(/<[^>]+>/g, '').slice(0, 80)
                          : undefined,
                      shippingOptions: Array.isArray(v.shippingOptions)
                        ? v.shippingOptions.slice(0, 12).map((opt: any, oi: number) => ({
                            ...opt,
                            id: String(opt?.id || `opt_${oi + 1}`).replace(/[^\w-]/g, '').slice(0, 64),
                            enabled: opt?.enabled !== false,
                            label: String(opt?.label || `Pilihan ${oi + 1}`).replace(/<[^>]+>/g, '').slice(0, 100),
                            askArrivalTime: Boolean(opt?.askArrivalTime),
                            arrivalTimeRequired: Boolean(opt?.arrivalTimeRequired),
                            arrivalTimeLabel:
                              typeof opt?.arrivalTimeLabel === 'string'
                                ? opt.arrivalTimeLabel.replace(/<[^>]+>/g, '').slice(0, 60)
                                : undefined,
                            arrivalTimePlaceholder:
                              typeof opt?.arrivalTimePlaceholder === 'string'
                                ? opt.arrivalTimePlaceholder.replace(/<[^>]+>/g, '').slice(0, 80)
                                : undefined,
                            askGuestCount: Boolean(opt?.askGuestCount),
                            guestCountRequired: Boolean(opt?.guestCountRequired),
                            guestCountLabel:
                              typeof opt?.guestCountLabel === 'string'
                                ? opt.guestCountLabel.replace(/<[^>]+>/g, '').slice(0, 60)
                                : undefined,
                            guestCountPlaceholder:
                              typeof opt?.guestCountPlaceholder === 'string'
                                ? opt.guestCountPlaceholder.replace(/<[^>]+>/g, '').slice(0, 80)
                                : undefined,
                            checklistEnabled: Boolean(opt?.checklistEnabled),
                            checklistRequired: Boolean(opt?.checklistRequired),
                            checklistText:
                              typeof opt?.checklistText === 'string'
                                ? opt.checklistText.replace(/<[^>]+>/g, '').slice(0, 1000)
                                : undefined,
                            checklistItems: Array.isArray(opt?.checklistItems)
                              ? opt.checklistItems
                                  .slice(0, 16)
                                  .map((it: any) => String(it ?? '').replace(/<[^>]+>/g, '').slice(0, 200))
                              : undefined,
                            noteTitle:
                              typeof opt?.noteTitle === 'string'
                                ? opt.noteTitle.replace(/<[^>]+>/g, '').slice(0, 80)
                                : undefined,
                            noteText:
                              typeof opt?.noteText === 'string'
                                ? opt.noteText.replace(/<[^>]+>/g, '').slice(0, 500)
                                : undefined,
                            notes: Array.isArray(opt?.notes)
                              ? opt.notes.slice(0, 8).map((n: any, ni: number) => ({
                                  id: String(n?.id || `note_${ni + 1}`).replace(/[^\w-]/g, '').slice(0, 64),
                                  title: String(n?.title ?? 'Catatan:').replace(/<[^>]+>/g, '').slice(0, 80),
                                  items: Array.isArray(n?.items)
                                    ? n.items
                                        .slice(0, 12)
                                        .map((it: any) => String(it ?? '').replace(/<[^>]+>/g, '').slice(0, 240))
                                    : [],
                                }))
                              : undefined,
                            courierEstimator:
                              opt?.courierEstimator && typeof opt.courierEstimator === 'object'
                                ? {
                                    enabled: Boolean(opt.courierEstimator.enabled),
                                    feeLabelMode:
                                      opt.courierEstimator.feeLabelMode === 'ongkir' ||
                                      opt.courierEstimator.feeLabelMode === 'biaya_transport' ||
                                      opt.courierEstimator.feeLabelMode === 'auto'
                                        ? opt.courierEstimator.feeLabelMode
                                        : 'auto',
                                    bufferPercent:
                                      typeof opt.courierEstimator.bufferPercent === 'number' &&
                                      Number.isFinite(opt.courierEstimator.bufferPercent)
                                        ? Math.max(0, Math.min(50, Math.round(opt.courierEstimator.bufferPercent)))
                                        : 10,
                                    billingPolicy:
                                      opt.courierEstimator.billingPolicy === 'seller_billed' ||
                                      opt.courierEstimator.billingPolicy === 'seller_cod' ||
                                      opt.courierEstimator.billingPolicy === 'buyer_self' ||
                                      opt.courierEstimator.billingPolicy === 'buyer_choice'
                                        ? opt.courierEstimator.billingPolicy
                                        : 'buyer_choice',
                                    allowedBuyerBillingModes: Array.isArray(
                                      opt.courierEstimator.allowedBuyerBillingModes
                                    )
                                      ? opt.courierEstimator.allowedBuyerBillingModes.filter(
                                          (m: any) =>
                                            m === 'seller_billed' ||
                                            m === 'seller_cod' ||
                                            m === 'buyer_self'
                                        )
                                      : ['seller_billed', 'seller_cod', 'buyer_self'],
                                    services: Array.isArray(opt.courierEstimator.services)
                                        ? opt.courierEstimator.services.slice(0, 8).map((s: any) => ({
                                          id:
                                            s?.id === 'kurir_toko' ||
                                            s?.id === 'kurir_toko_express' ||
                                            s?.id === 'kurir_armada_toko' ||
                                            s?.id === 'kurir_armada_toko_express' ||
                                            s?.id === 'reguler' ||
                                            s?.id === 'maxim' ||
                                            s?.id === 'grab' ||
                                            s?.id === 'gosend'
                                              ? s.id
                                              : 'kurir_toko',
                                          enabled: s?.enabled !== false,
                                          label: String(s?.label || 'Kurir')
                                            .replace(/<[^>]+>/g, '')
                                            .slice(0, 60),
                                          subtitle:
                                            typeof s?.subtitle === 'string'
                                              ? s.subtitle.replace(/<[^>]+>/g, '').slice(0, 90)
                                              : undefined,
                                          baseFare:
                                            typeof s?.baseFare === 'number' && Number.isFinite(s.baseFare)
                                              ? Math.max(0, Math.round(s.baseFare))
                                              : 10000,
                                          baseKm:
                                            typeof s?.baseKm === 'number' && Number.isFinite(s.baseKm)
                                              ? Math.max(0, Math.min(50, s.baseKm))
                                              : 2,
                                          perKmFare:
                                            typeof s?.perKmFare === 'number' && Number.isFinite(s.perKmFare)
                                              ? Math.max(0, Math.round(s.perKmFare))
                                              : 2500,
                                          maxDistanceKm:
                                            typeof s?.maxDistanceKm === 'number' &&
                                            Number.isFinite(s.maxDistanceKm)
                                              ? Math.max(0, Math.round(s.maxDistanceKm))
                                              : undefined,
                                          freeShippingMinSubtotal:
                                            typeof s?.freeShippingMinSubtotal === 'number' &&
                                            Number.isFinite(s.freeShippingMinSubtotal)
                                              ? Math.max(0, Math.round(s.freeShippingMinSubtotal))
                                              : undefined,
                                          localWhatsappPhone:
                                            typeof s?.localWhatsappPhone === 'string'
                                              ? s.localWhatsappPhone.replace(/[^\d+\s-]/g, '').slice(0, 24)
                                              : undefined,
                                        }))
                                      : [],
                                  }
                                : undefined,
                          }))
                        : undefined,
                      itemNoteEnabled: typeof v.itemNoteEnabled === 'boolean' ? v.itemNoteEnabled : undefined,
                      itemNotePlaceholder:
                        typeof v.itemNotePlaceholder === 'string'
                          ? v.itemNotePlaceholder.replace(/<[^>]+>/g, '').slice(0, 140)
                          : undefined,
                      itemNoteRequired:
                        typeof v.itemNoteRequired === 'boolean' ? v.itemNoteRequired : undefined,
                      pricingMode:
                        v.pricingMode === 'confirm_admin' ||
                        v.pricingMode === 'estimate' ||
                        v.pricingMode === 'auto'
                          ? v.pricingMode
                          : undefined,
                      unitLabel:
                        typeof v.unitLabel === 'string'
                          ? v.unitLabel.replace(/<[^>]+>/g, '').slice(0, 30)
                          : undefined,
                      cardNoticeEnabled:
                        typeof v.cardNoticeEnabled === 'boolean' ? v.cardNoticeEnabled : undefined,
                      cardNoticeTitle:
                        typeof v.cardNoticeTitle === 'string'
                          ? v.cardNoticeTitle.replace(/<[^>]+>/g, '').slice(0, 80)
                          : undefined,
                      cardNoticeText:
                        typeof v.cardNoticeText === 'string'
                          ? v.cardNoticeText.replace(/<[^>]+>/g, '').slice(0, 400)
                          : undefined,
                    },
                  ])
              )
            : undefined,
        checkoutCardOrder: Array.isArray(rawCheckout.checkoutCardOrder)
          ? rawCheckout.checkoutCardOrder
              .slice(0, 40)
              .filter((k: any): k is string => typeof k === 'string' && k.trim().length > 0)
              .map((k: string) => k.replace(/[^\w:-]/g, '').slice(0, 100))
          : undefined,
        checkoutPageTitleEnabled:
          typeof rawCheckout.checkoutPageTitleEnabled === 'boolean'
            ? rawCheckout.checkoutPageTitleEnabled
            : undefined,
        checkoutPageTitle:
          typeof rawCheckout.checkoutPageTitle === 'string'
            ? rawCheckout.checkoutPageTitle.replace(/<[^>]+>/g, '').slice(0, 100)
            : undefined,
        checkoutSummaryTitleEnabled:
          typeof rawCheckout.checkoutSummaryTitleEnabled === 'boolean'
            ? rawCheckout.checkoutSummaryTitleEnabled
            : undefined,
        checkoutSummaryTitle:
          typeof rawCheckout.checkoutSummaryTitle === 'string'
            ? rawCheckout.checkoutSummaryTitle.replace(/<[^>]+>/g, '').slice(0, 100)
            : undefined,
        checkoutTotalEnabled:
          typeof rawCheckout.checkoutTotalEnabled === 'boolean'
            ? rawCheckout.checkoutTotalEnabled
            : undefined,
        checkoutTotalLabel:
          typeof rawCheckout.checkoutTotalLabel === 'string'
            ? rawCheckout.checkoutTotalLabel.replace(/<[^>]+>/g, '').slice(0, 80)
            : undefined,
        checkoutSummaryRows: Array.isArray(rawCheckout.checkoutSummaryRows)
          ? rawCheckout.checkoutSummaryRows
              .slice(0, 16)
              .filter((r: any) => r && typeof r === 'object')
              .map((r: any, idx: number) => ({
                id: String(r.id || `sum_row_${idx + 1}`).replace(/[^\w-]/g, '').slice(0, 64),
                label: String(r.label ?? '').replace(/<[^>]+>/g, '').slice(0, 80),
                value: String(r.value ?? '').replace(/<[^>]+>/g, '').slice(0, 120),
                enabled: r.enabled !== false,
              }))
          : undefined,
        checkoutTrack:
          rawCheckout.checkoutTrack === 'belanja_fisik' ||
          rawCheckout.checkoutTrack === 'kuliner_fnb' ||
          rawCheckout.checkoutTrack === 'produk_digital' ||
          rawCheckout.checkoutTrack === 'booking_reservasi' ||
          rawCheckout.checkoutTrack === 'konsultasi_admin' ||
          rawCheckout.checkoutTrack === 'kombinasi'
            ? rawCheckout.checkoutTrack
            : undefined,
        checkoutActionMode:
          rawCheckout.checkoutActionMode === 'direct_checkout' ||
          rawCheckout.checkoutActionMode === 'cart'
            ? rawCheckout.checkoutActionMode
            : undefined,
        whatsappNumber:
          typeof rawCheckout.whatsappNumber === 'string'
            ? rawCheckout.whatsappNumber.replace(/[^\d+\s-]/g, '').slice(0, 24)
            : '',
        storeName:
          typeof rawCheckout.storeName === 'string'
            ? rawCheckout.storeName.replace(/<[^>]+>/g, '').slice(0, 120)
            : undefined,
        whatsappIntro:
          typeof rawCheckout.whatsappIntro === 'string'
            ? rawCheckout.whatsappIntro.replace(/<[^>]+>/g, '').slice(0, 1000)
            : undefined,
        whatsappFormat:
          rawCheckout.whatsappFormat && typeof rawCheckout.whatsappFormat === 'object'
            ? {
                showStoreName:
                  typeof rawCheckout.whatsappFormat.showStoreName === 'boolean'
                    ? rawCheckout.whatsappFormat.showStoreName
                    : undefined,
                showItemPrice:
                  typeof rawCheckout.whatsappFormat.showItemPrice === 'boolean'
                    ? rawCheckout.whatsappFormat.showItemPrice
                    : undefined,
                showItemNotes:
                  typeof rawCheckout.whatsappFormat.showItemNotes === 'boolean'
                    ? rawCheckout.whatsappFormat.showItemNotes
                    : undefined,
                showShippingDetails:
                  typeof rawCheckout.whatsappFormat.showShippingDetails === 'boolean'
                    ? rawCheckout.whatsappFormat.showShippingDetails
                    : undefined,
                showSummary:
                  typeof rawCheckout.whatsappFormat.showSummary === 'boolean'
                    ? rawCheckout.whatsappFormat.showSummary
                    : undefined,
                showCustomerInfo:
                  typeof rawCheckout.whatsappFormat.showCustomerInfo === 'boolean'
                    ? rawCheckout.whatsappFormat.showCustomerInfo
                    : undefined,
                closingText:
                  typeof rawCheckout.whatsappFormat.closingText === 'string'
                    ? rawCheckout.whatsappFormat.closingText
                        .replace(/<[^>]+>/g, '')
                        .slice(0, 600)
                    : undefined,
              }
            : undefined,
        askCustomerInfo: rawCheckout.askCustomerInfo !== false,
        customerFields: Array.isArray(rawCheckout.customerFields)
          ? rawCheckout.customerFields.slice(0, 20).map((f, idx) => ({
              id: String(f.id || `cf_${idx + 1}`).replace(/[^\w-]/g, '').slice(0, 64),
              label: String(f.label || `Kolom ${idx + 1}`).replace(/<[^>]+>/g, '').slice(0, 80),
              placeholder: String(f.placeholder || '').replace(/<[^>]+>/g, '').slice(0, 140),
              type:
                f.type === 'tel' || f.type === 'email' || f.type === 'textarea' || f.type === 'text'
                  ? f.type
                  : ('text' as const),
              required: Boolean(f.required),
            }))
          : undefined,
        shippingEnabled: rawCheckout.shippingEnabled !== false,
        shippingSectionTitle:
          typeof rawCheckout.shippingSectionTitle === 'string'
            ? rawCheckout.shippingSectionTitle.replace(/<[^>]+>/g, '').slice(0, 80)
            : undefined,
        shippingNote:
          typeof rawCheckout.shippingNote === 'string'
            ? rawCheckout.shippingNote.replace(/<[^>]+>/g, '').slice(0, 500)
            : undefined,
        floatingCartEnabled: rawCheckout.floatingCartEnabled !== false,
        floatingCartOffsetY:
          typeof rawCheckout.floatingCartOffsetY === 'number' &&
          Number.isFinite(rawCheckout.floatingCartOffsetY)
            ? Math.max(0, Math.min(120, Math.round(rawCheckout.floatingCartOffsetY)))
            : undefined,
        floatingCartLabel:
          typeof rawCheckout.floatingCartLabel === 'string'
            ? rawCheckout.floatingCartLabel.replace(/<[^>]+>/g, '').slice(0, 60)
            : undefined,
        floatingCartBg: rawCheckout.floatingCartBg
          ? sanitizeCssColor(rawCheckout.floatingCartBg, '#059669')
          : undefined,
        floatingCartAlwaysShow: Boolean(rawCheckout.floatingCartAlwaysShow),
        floatingCartDisplay:
          rawCheckout.floatingCartDisplay &&
          typeof rawCheckout.floatingCartDisplay === 'object'
            ? (() => {
                const fd = rawCheckout.floatingCartDisplay;
                const validIcon = (val: unknown): OrderButtonIconId | undefined =>
                  typeof val === 'string' &&
                  [
                    'shopping-bag',
                    'shopping-cart',
                    'message-circle',
                    'utensils',
                    'package',
                    'calendar',
                    'zap',
                    'plus',
                    'check-circle',
                    'none',
                  ].includes(val)
                    ? (val as OrderButtonIconId)
                    : undefined;
                const validTotalMode = (
                  val: unknown
                ): 'auto' | 'total_only' | 'confirm_only' | 'custom' | 'hidden' =>
                  typeof val === 'string' &&
                  ['auto', 'total_only', 'confirm_only', 'custom', 'hidden'].includes(val)
                    ? (val as 'auto' | 'total_only' | 'confirm_only' | 'custom' | 'hidden')
                    : 'auto';
                const validPopupStyle = (
                  val: unknown
                ):
                  | 'capsule'
                  | 'modern_card'
                  | 'glass'
                  | 'compact_badge'
                  | 'neon_dark'
                  | 'outline_clean'
                  | undefined =>
                  typeof val === 'string' &&
                  [
                    'capsule',
                    'modern_card',
                    'glass',
                    'compact_badge',
                    'neon_dark',
                    'outline_clean',
                  ].includes(val)
                    ? (val as
                        | 'capsule'
                        | 'modern_card'
                        | 'glass'
                        | 'compact_badge'
                        | 'neon_dark'
                        | 'outline_clean')
                    : undefined;
                const cleanStr = (val: unknown, maxLen: number): string | undefined =>
                  typeof val === 'string'
                    ? val.replace(/<[^>]+>/g, '').slice(0, maxLen)
                    : undefined;
                return {
                  popupStyle: validPopupStyle(fd.popupStyle),
                  singleIcon: validIcon(fd.singleIcon),
                  singleItemUnit: cleanStr(fd.singleItemUnit, 24),
                  singleActionLabel: cleanStr(fd.singleActionLabel, 50),
                  singleActionIcon: validIcon(fd.singleActionIcon),
                  combinedIcon: validIcon(fd.combinedIcon),
                  combinedBadgeLabel: cleanStr(fd.combinedBadgeLabel, 50),
                  combinedItemUnit: cleanStr(fd.combinedItemUnit, 24),
                  combinedShowOrderTypes:
                    typeof fd.combinedShowOrderTypes === 'boolean'
                      ? fd.combinedShowOrderTypes
                      : undefined,
                  combinedTotalMode:
                    fd.combinedTotalMode !== undefined
                      ? validTotalMode(fd.combinedTotalMode)
                      : undefined,
                  combinedConfirmLabel: cleanStr(fd.combinedConfirmLabel, 40),
                  combinedTotalCustomText: cleanStr(fd.combinedTotalCustomText, 60),
                  combinedActionLabel: cleanStr(fd.combinedActionLabel, 50),
                  combinedActionIcon: validIcon(fd.combinedActionIcon),
                };
              })()
            : undefined,
        stockTypes: Array.isArray(rawCheckout.stockTypes)
          ? rawCheckout.stockTypes
              .slice(0, 32)
              .filter((st) => st && typeof st === 'object')
              .map((st, idx) => ({
                id: String(st.id || `stock_${idx + 1}`).replace(/[^\w-]/g, '').slice(0, 64),
                label: String(st.label || `Stok ${idx + 1}`)
                  .replace(/<[^>]+>/g, '')
                  .slice(0, 50),
                color: sanitizeCssColor(st.color, '#059669'),
                isOutOfStock: Boolean(st.isOutOfStock),
              }))
          : undefined,
        groupProductNotes:
          rawCheckout.groupProductNotes && typeof rawCheckout.groupProductNotes === 'object'
            ? Object.fromEntries(
                Object.entries(rawCheckout.groupProductNotes)
                  .slice(0, 300)
                  .filter(([k, v]) => typeof k === 'string' && k.trim().length > 0 && Array.isArray(v))
                  .map(([k, v]) => [
                    k.replace(/[^\w:-]/g, '').slice(0, 120),
                    (v as unknown[])
                      .slice(0, 12)
                      .filter((n): n is string => typeof n === 'string')
                      .map((n) => n.replace(/<[^>]+>/g, '').slice(0, 160)),
                  ])
              )
            : undefined,
        itemProductNotes:
          rawCheckout.itemProductNotes && typeof rawCheckout.itemProductNotes === 'object'
            ? Object.fromEntries(
                Object.entries(rawCheckout.itemProductNotes)
                  .slice(0, 600)
                  .filter(([k, v]) => typeof k === 'string' && k.trim().length > 0 && Array.isArray(v))
                  .map(([k, v]) => [
                    k.replace(/[^\w:-]/g, '').slice(0, 120),
                    (v as unknown[])
                      .slice(0, 12)
                      .filter((n): n is string => typeof n === 'string')
                      .map((n) => n.replace(/<[^>]+>/g, '').slice(0, 160)),
                  ])
              )
            : undefined,
        groupStockMap:
          rawCheckout.groupStockMap && typeof rawCheckout.groupStockMap === 'object'
            ? Object.fromEntries(
                Object.entries(rawCheckout.groupStockMap)
                  .slice(0, 300)
                  .filter(([k, v]) => typeof k === 'string' && k.trim().length > 0 && Array.isArray(v))
                  .map(([k, v]) => [
                    k.replace(/[^\w:-]/g, '').slice(0, 120),
                    (v as unknown[])
                      .slice(0, 16)
                      .filter((x): x is { stockTypeId?: unknown; quantity?: unknown } => Boolean(x && typeof x === 'object'))
                      .map((x) => ({
                        stockTypeId: String(x.stockTypeId || '')
                          .replace(/[^\w-]/g, '')
                          .slice(0, 64),
                        quantity:
                          typeof x.quantity === 'string' && x.quantity.trim()
                            ? x.quantity.replace(/<[^>]+>/g, '').slice(0, 40)
                            : undefined,
                      }))
                      .filter((x) => x.stockTypeId.length > 0),
                  ])
              )
            : undefined,
        itemStockMap:
          rawCheckout.itemStockMap && typeof rawCheckout.itemStockMap === 'object'
            ? Object.fromEntries(
                Object.entries(rawCheckout.itemStockMap)
                  .slice(0, 600)
                  .filter(([k, v]) => typeof k === 'string' && k.trim().length > 0 && Array.isArray(v))
                  .map(([k, v]) => [
                    k.replace(/[^\w:-]/g, '').slice(0, 120),
                    (v as unknown[])
                      .slice(0, 16)
                      .filter((x): x is { stockTypeId?: unknown; quantity?: unknown } => Boolean(x && typeof x === 'object'))
                      .map((x) => ({
                        stockTypeId: String(x.stockTypeId || '')
                          .replace(/[^\w-]/g, '')
                          .slice(0, 64),
                        quantity:
                          typeof x.quantity === 'string' && x.quantity.trim()
                            ? x.quantity.replace(/<[^>]+>/g, '').slice(0, 40)
                            : undefined,
                      }))
                      .filter((x) => x.stockTypeId.length > 0),
                  ])
              )
            : undefined,
        checkoutAccentColor: rawCheckout.checkoutAccentColor
          ? sanitizeCssColor(rawCheckout.checkoutAccentColor, '#059669')
          : undefined,
        checkoutButtonLabel:
          typeof rawCheckout.checkoutButtonLabel === 'string'
            ? rawCheckout.checkoutButtonLabel.replace(/<[^>]+>/g, '').slice(0, 80)
            : undefined,
        updatedAt:
          typeof rawCheckout.updatedAt === 'number' ? rawCheckout.updatedAt : Date.now(),
      }
    : undefined;

  const rawFlow = raw.flowConfig;
  const safeFlowConfig =
    rawFlow && typeof rawFlow === 'object'
      ? {
          ...rawFlow,
          method:
            rawFlow.method === 'wa_only' ||
            rawFlow.method === 'wa_courier' ||
            rawFlow.method === 'app_payment' ||
            rawFlow.method === 'flexible'
              ? rawFlow.method
              : ('wa_only' as const),
          screens:
            rawFlow.screens && typeof rawFlow.screens === 'object'
              ? {
                  splash: Boolean(rawFlow.screens.splash),
                  product_detail: Boolean(rawFlow.screens.product_detail),
                  subpages: Boolean(rawFlow.screens.subpages),
                  order_popup: Boolean(rawFlow.screens.order_popup),
                  checkout: Boolean(rawFlow.screens.checkout),
                  payment_method: Boolean(rawFlow.screens.payment_method),
                  payment_confirm: Boolean(rawFlow.screens.payment_confirm),
                  payment_success: Boolean(rawFlow.screens.payment_success),
                }
              : rawFlow.screens,
          splash:
            rawFlow.splash && typeof rawFlow.splash === 'object'
              ? {
                  ...rawFlow.splash,
                  enabled: Boolean(rawFlow.splash.enabled),
                  title: String(rawFlow.splash.title ?? '')
                    .replace(/<[^>]+>/g, '')
                    .slice(0, 120),
                  subtitle: String(rawFlow.splash.subtitle ?? '')
                    .replace(/<[^>]+>/g, '')
                    .slice(0, 240),
                  bgColor: sanitizeCssColor(rawFlow.splash.bgColor, '#1F9D97'),
                  bgGradientTo: rawFlow.splash.bgGradientTo
                    ? sanitizeCssColor(rawFlow.splash.bgGradientTo, '#0F766E')
                    : rawFlow.splash.bgGradientTo,
                  bgImageUrl: rawFlow.splash.bgImageUrl
                    ? sanitizeImageOrMediaUrl(rawFlow.splash.bgImageUrl)
                    : '',
                  textColor: sanitizeCssColor(rawFlow.splash.textColor, '#FFFFFF'),
                  logoUrl: rawFlow.splash.logoUrl
                    ? sanitizeImageOrMediaUrl(rawFlow.splash.logoUrl)
                    : '',
                  heroImageUrl: rawFlow.splash.heroImageUrl
                    ? sanitizeImageOrMediaUrl(rawFlow.splash.heroImageUrl)
                    : '',
                  nextButtonBg: rawFlow.splash.nextButtonBg
                    ? sanitizeCssColor(rawFlow.splash.nextButtonBg, '#FFFFFF')
                    : rawFlow.splash.nextButtonBg,
                  nextButtonTextColor: rawFlow.splash.nextButtonTextColor
                    ? sanitizeCssColor(rawFlow.splash.nextButtonTextColor, '#17243D')
                    : rawFlow.splash.nextButtonTextColor,
                }
              : rawFlow.splash,
          paymentMethods: Array.isArray(rawFlow.paymentMethods)
            ? rawFlow.paymentMethods.slice(0, 20).map((pm, idx) => ({
                ...pm,
                id: String(pm.id || `pay_${idx + 1}`)
                  .replace(/[^\w-]/g, '')
                  .slice(0, 64),
                label: String(pm.label || `Metode ${idx + 1}`)
                  .replace(/<[^>]+>/g, '')
                  .slice(0, 100),
                qrisImageUrl: pm.qrisImageUrl ? sanitizeImageOrMediaUrl(pm.qrisImageUrl) : '',
                enabled: Boolean(pm.enabled),
              }))
            : rawFlow.paymentMethods,
        }
      : undefined;

  return {
    ...raw,
    title: String(raw.title || 'Halaman Usaha').slice(0, 120),
    theme: sanitizeTheme(raw.theme),
    advanceOptions: safeAdvanceOptions,
    blocks: safeBlocks,
    pages: safePages,
    bottomNavbar: safeNav,
    publishing,
    adsConfig: ads,
    whatsappCenter: safeWhatsappCenter,
    cartCheckout: safeCartCheckout,
    ...(safeFlowConfig ? { flowConfig: safeFlowConfig } : {}),
  };
}
