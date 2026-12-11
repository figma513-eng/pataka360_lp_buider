import type { CSSProperties } from 'react';
import type {
  BlockContent,
  BlockStyle,
  BlockType,
  BuilderBlock,
  PageTheme,
  ProductElementKey,
  ProductElementTypoKey,
  ProductElementTypoOverride,
  ProductElementsConfig,
  TextAlign,
} from '../types/builder.ts';
import { resolveCssFontFamily } from './fontHelpers.ts';

export interface ProductElementDef {
  key: ProductElementKey;
  label: string;
  description: string;
  defaultField?: keyof NonNullable<ProductElementsConfig['defaults']>;
  defaultPlaceholder?: string;
  typoKey?: ProductElementTypoKey;
}

export interface ProductElementGroupDef {
  id: 'identity' | 'pricing' | 'options' | 'social' | 'actions';
  number: number;
  title: string;
  items: ProductElementDef[];
}

export const PRODUCT_ELEMENT_GROUPS: ProductElementGroupDef[] = [
  {
    id: 'identity',
    number: 1,
    title: 'Identitas & Informasi Utama',
    items: [
      {
        key: 'media',
        label: 'Gambar / Media',
        description: 'Foto utama, galeri carousel, atau visual produk.',
      },
      {
        key: 'title',
        label: 'Judul Produk',
        description: 'Nama utama produk.',
        typoKey: 'title',
      },
      {
        key: 'category',
        label: 'Kategori / Tag',
        description: 'Aktifkan untuk menampilkan kolom input Kategori di Detail Produk dan label default "Kategori" di preview.',
        typoKey: 'category',
      },
      {
        key: 'description',
        label: 'Keterangan / Deskripsi',
        description: 'Penjelasan singkat spesifikasi atau keunggulan produk.',
        defaultField: 'description',
        defaultPlaceholder: 'Penjelasan singkat keunggulan produk...',
        typoKey: 'description',
      },
      {
        key: 'extraText',
        label: '+ Teks',
        description: 'Teks tambahan bebas tepat di bawah keterangan produk.',
        defaultField: 'extraText',
        defaultPlaceholder: 'Tulis teks tambahan...',
        typoKey: 'extraText',
      },
    ],
  },
  {
    id: 'pricing',
    number: 2,
    title: 'Harga & Promo',
    items: [
      {
        key: 'price',
        label: 'Harga Utama',
        description: 'Nominal harga jual yang berlaku.',
        typoKey: 'price',
      },
      {
        key: 'comparePrice',
        label: 'Harga Coret',
        description: 'Harga asli sebelum diskon untuk menunjukkan perbandingan hemat.',
        defaultField: 'comparePrice',
        defaultPlaceholder: 'Misal: Rp 250.000',
        typoKey: 'comparePrice',
      },
      {
        key: 'promoBadge',
        label: 'Badge / Label Promo',
        description: 'Penanda khusus di sudut gambar (misal: Diskon 20%, Terlaris, Baru).',
        defaultField: 'promoBadge',
        defaultPlaceholder: 'Misal: Diskon 20% / Terlaris',
        typoKey: 'promoBadge',
      },
    ],
  },
  {
    id: 'options',
    number: 3,
    title: 'Opsi & Ketersediaan',
    items: [
      {
        key: 'variants',
        label: 'Varian',
        description: 'Pilihan atribut seperti ukuran, warna, rasa, atau tipe (pisah koma).',
        defaultField: 'variants',
        defaultPlaceholder: 'Misal: Reguler, Jumbo, Pedas',
        typoKey: 'meta',
      },
      {
        key: 'stock',
        label: 'Indikator Stok',
        description: 'Informasi sisa barang atau status ketersediaan (Tersedia, Sisa 3, Pre-Order).',
        defaultField: 'stockText',
        defaultPlaceholder: 'Misal: Tersedia / Sisa 3 / Pre-Order',
        typoKey: 'meta',
      },
      {
        key: 'shipping',
        label: 'Info Pengiriman',
        description: 'Label logistik singkat (misal: Gratis Ongkir, Pengiriman Instan).',
        defaultField: 'shippingText',
        defaultPlaceholder: 'Misal: Gratis Ongkir / Instan',
        typoKey: 'meta',
      },
    ],
  },
  {
    id: 'social',
    number: 4,
    title: 'Bukti Sosial (Social Proof)',
    items: [
      {
        key: 'rating',
        label: 'Rating & Ulasan',
        description: 'Skor bintang dan jumlah ulasan atau total produk terjual.',
        defaultField: 'ratingText',
        defaultPlaceholder: 'Misal: 4.9 (120 ulasan)',
        typoKey: 'meta',
      },
    ],
  },
  {
    id: 'actions',
    number: 5,
    title: 'Aksi & Interaksi Pembeli',
    items: [
      {
        key: 'quantity',
        label: 'Input Jumlah / Quantity',
        description: 'Pemilih angka (+ / -) sebelum menekan tombol beli.',
      },
      {
        key: 'cta',
        label: 'Tombol Utama / CTA',
        description: 'Tombol aksi seperti Beli Sekarang, Tambah ke Keranjang, atau Tanya Admin.',
      },
      {
        key: 'wishlist',
        label: 'Tombol Wishlist / Favorit',
        description: 'Ikon simpan produk untuk nanti.',
      },
    ],
  },
];

export const ALL_PRODUCT_ELEMENT_KEYS: ProductElementKey[] = PRODUCT_ELEMENT_GROUPS.flatMap((g) =>
  g.items.map((it) => it.key)
);

export const PRODUCT_TYPO_ELEMENT_OPTIONS: Array<{
  key: ProductElementTypoKey;
  label: string;
  sample: string;
  defaultSize: number;
  minSize: number;
  maxSize: number;
}> = [
  { key: 'title', label: 'Judul Produk', sample: 'Nama Produk', defaultSize: 15, minSize: 10, maxSize: 34 },
  { key: 'category', label: 'Kategori / Tag', sample: 'KATEGORI', defaultSize: 10, minSize: 8, maxSize: 20 },
  { key: 'description', label: 'Keterangan / Deskripsi', sample: 'Spesifikasi singkat produk', defaultSize: 12, minSize: 9, maxSize: 24 },
  { key: 'extraText', label: '+ Teks Tambahan', sample: 'Catatan atau info tambahan', defaultSize: 12, minSize: 9, maxSize: 24 },
  { key: 'price', label: 'Harga Utama', sample: 'Rp 150.000', defaultSize: 16, minSize: 10, maxSize: 34 },
  { key: 'comparePrice', label: 'Harga Coret', sample: 'Rp 200.000', defaultSize: 12, minSize: 9, maxSize: 24 },
  { key: 'promoBadge', label: 'Badge Promo', sample: 'Diskon 20%', defaultSize: 10, minSize: 8, maxSize: 18 },
  { key: 'meta', label: 'Stok / Ongkir / Rating / Varian', sample: 'Tersedia · 4.9 ★', defaultSize: 11, minSize: 8, maxSize: 18 },
];

export const PRODUCT_BLOCK_TYPES: BlockType[] = [
  'catalog',
  'fnb_catalog',
  'showcase_card',
  'fnb_hero_slider',
  'culinary_spin_slider',
  'floating_product_studio',
  'interactive_box_showcase',
  'product_box_reveal',
  'orbit_menu_showcase',
  'mix_rasa',
  'slide_mix_rasa',
  'training_catalog',
];

export function isProductBlockType(type: BlockType): boolean {
  return PRODUCT_BLOCK_TYPES.includes(type);
}

/**
 * Returns true if the block is a product block OR a standalone tool with cart/order/product features active.
 */
export function isProductCapableBlock(block: Pick<BuilderBlock, 'type' | 'content'>): boolean {
  if (isProductBlockType(block.type)) return true;
  const c = block.content ?? {};
  if (block.type === 'cart_button') return true;
  if (c.universalCartEnabled) return true;
  if (c.actionType === 'cart' || c.actionType === 'order_type') return true;
  if (c.productElements && (c.productElements.show || c.productElements.defaults || c.productElements.typography)) {
    return true;
  }
  return false;
}

/**
 * Almost any block or tool (except pure divider/back_button) can enable the 14 Product Elements rules.
 */
export function canConfigureProductElements(block: Pick<BuilderBlock, 'type' | 'content'>): boolean {
  if (block.type === 'divider' || block.type === 'back_button' || block.type === 'category_tabs') {
    return false;
  }
  return true;
}

export interface RawProductItemLike {
  id?: string;
  title?: string;
  name?: string;
  category?: string;
  subtitle?: string;
  description?: string;
  extraText?: string;
  price?: string;
  comparePrice?: string;
  originalPrice?: string;
  promoBadge?: string;
  badge?: string;
  discountLabel?: string;
  variants?: string;
  stockText?: string;
  shippingText?: string;
  rating?: string;
  ratingText?: string;
  reviewCountText?: string;
  unitSold?: number;
  image?: string;
}

export interface ResolvedProductElementData {
  title: string;
  category: string;
  description: string;
  extraText: string;
  price: string;
  comparePrice: string;
  promoBadge: string;
  variants: string[];
  stockText: string;
  shippingText: string;
  ratingText: string;
  reviewCountText: string;
  mediaUrl: string;
}

export type ResolvedProductElementVisibility = Record<ProductElementKey, boolean>;

export function resolveProductElementsVisibility(
  content: BlockContent | undefined,
  blockType: BlockType,
  opts?: {
    showUnitSold?: boolean;
    hasItemData?: Partial<Record<ProductElementKey, boolean>>;
  }
): ResolvedProductElementVisibility {
  const c = content ?? {};
  const pe = c.productElements;
  const explicit = pe?.show ?? {};
  const hiddenSet = new Set(c.hiddenSubLayers ?? []);
  const defs = pe?.defaults ?? {};
  const hasData = opts?.hasItemData ?? {};

  const pick = (key: ProductElementKey, fallback: boolean): boolean => {
    if (typeof explicit[key] === 'boolean') return explicit[key] as boolean;
    return fallback;
  };

  // Legacy CTA flag check per block type
  let legacyCta = true;
  if (c.cardActionButtons?.primaryEnabled === false && !c.cardActionButtons.extraButtons?.some((b) => b.enabled !== false)) {
    legacyCta = false;
  } else if (blockType === 'interactive_box_showcase') {
    legacyCta = c.boxShowcaseShowCartButton !== false && !hiddenSet.has('ibs_cart');
  } else if (blockType === 'product_box_reveal') {
    legacyCta = c.boxRevealShowCartButton !== false && !hiddenSet.has('pbr_cart_action');
  } else if (blockType === 'floating_product_studio') {
    legacyCta = c.studioShowCartButton !== false && !hiddenSet.has('fps_cart') && !hiddenSet.has('studio_cta');
  } else if (blockType === 'orbit_menu_showcase') {
    legacyCta = c.orbitMenuShowCartButton !== false && !hiddenSet.has('oms_cart');
  } else if (blockType === 'fnb_hero_slider') {
    legacyCta = c.fnbSliderEnableCart !== false && !hiddenSet.has('fhs_cart');
  } else if (blockType === 'culinary_spin_slider') {
    legacyCta = c.culinaryShowCartButton !== false && !hiddenSet.has('css_cart');
  } else if (blockType === 'showcase_card') {
    legacyCta = Boolean(c.cardEnableCart) || Boolean(c.cardActionUrl?.trim());
  }

  const legacyMedia =
    blockType === 'showcase_card'
      ? !hiddenSet.has('card_media')
      : blockType === 'interactive_box_showcase'
      ? !hiddenSet.has('ibs_stage')
      : blockType === 'floating_product_studio'
      ? !hiddenSet.has('fps_visual')
      : true;

  const legacyBodyVisible = blockType === 'showcase_card' ? !c.cardHideDefaultContent && !hiddenSet.has('card_body') : true;

  const legacyRating =
    blockType === 'interactive_box_showcase'
      ? c.boxShowcaseShowRating !== false
      : Boolean(defs.ratingText?.trim()) || Boolean(hasData.rating) || Boolean(opts?.showUnitSold && blockType === 'catalog');

  const legacyWishlist =
    blockType === 'interactive_box_showcase' ? c.boxShowcaseShowFavorite !== false : false;

  const hasOwnCategory = Boolean(
    defs.category?.trim() ||
      hasData.category ||
      c.fnbItems?.some((it) => Boolean(it.category?.trim())) ||
      c.catalogItems?.some((it) => Boolean(it.category?.trim())) ||
      c.orbitMenuItems?.some((it) => Boolean(it.category?.trim())) ||
      c.boxShowcaseItems?.some((it) => Boolean(it.category?.trim())) ||
      c.boxRevealItems?.some((it) => Boolean(it.category?.trim())) ||
      c.floatingStudioItems?.some((it) => Boolean(it.category?.trim())) ||
      c.fnbSliderItems?.some((it) => Boolean(it.category?.trim())) ||
      c.culinarySpinItems?.some((it) => Boolean(it.category?.trim())) ||
      c.mixRasaFlavors?.some((it) => Boolean(it.category?.trim())) ||
      c.slideMixFlavors?.some((it) => Boolean(it.category?.trim())) ||
      c.trainingPrograms?.some((it) => Boolean(it.category?.trim()))
  );

  return {
    media: pick('media', legacyMedia),
    title: pick('title', legacyBodyVisible),
    category: pick('category', hasOwnCategory),
    description: pick('description', legacyBodyVisible),
    extraText: pick('extraText', Boolean(defs.extraText?.trim()) || Boolean(hasData.extraText)),
    price: pick('price', legacyBodyVisible),
    comparePrice: pick('comparePrice', Boolean(defs.comparePrice?.trim()) || Boolean(hasData.comparePrice)),
    promoBadge: pick('promoBadge', true),
    variants: pick('variants', true),
    stock: pick('stock', Boolean(defs.stockText?.trim()) || Boolean(hasData.stock)),
    shipping: pick('shipping', Boolean(defs.shippingText?.trim()) || Boolean(hasData.shipping)),
    rating: pick('rating', legacyRating),
    quantity: pick('quantity', false),
    cta: pick('cta', legacyCta),
    wishlist: pick('wishlist', legacyWishlist),
  };
}

export function resolveProductElementData(
  item: RawProductItemLike | null | undefined,
  content: BlockContent | undefined,
  vis?: ResolvedProductElementVisibility
): ResolvedProductElementData {
  const pe = content?.productElements;
  const defs = pe?.defaults ?? {};
  const explicit = pe?.show ?? {};

  const pickText = (
    itemVal: string | undefined,
    defVal: string | undefined,
    key: ProductElementKey,
    explicitPlaceholder: string
  ): string => {
    const a = (itemVal ?? '').trim();
    if (a) return a;
    const b = (defVal ?? '').trim();
    if (b) return b;
    if (explicit[key] === true && (!vis || vis[key])) {
      return explicitPlaceholder;
    }
    return '';
  };

  const title =
    (item?.title ?? item?.name ?? content?.universalCartName ?? content?.cardTitle ?? '').trim() ||
    (explicit.title === true ? 'Nama Produk' : '');
  const category =
    (item?.category ?? '').trim() ||
    (defs.category ?? '').trim() ||
    ((explicit.category === true || vis?.category === true) && (!vis || vis.category)
      ? 'Kategori'
      : '');
  const description = pickText(
    item?.description || item?.subtitle || content?.cardSubtitle,
    defs.description,
    'description',
    'Keterangan singkat keunggulan produk.'
  );
  const extraText = pickText(item?.extraText, defs.extraText, 'extraText', 'Teks tambahan');
  const price =
    (item?.price ?? content?.universalCartPrice ?? content?.cardPrice ?? '').trim() ||
    (explicit.price === true ? 'Rp 99.000' : '');
  const comparePrice = pickText(
    item?.comparePrice || item?.originalPrice,
    defs.comparePrice,
    'comparePrice',
    'Rp 149.000'
  );
  const promoBadge = pickText(
    item?.promoBadge || item?.badge || item?.discountLabel || content?.cardBadge,
    defs.promoBadge,
    'promoBadge',
    'Promo'
  );
  const rawVariants = pickText(item?.variants, defs.variants, 'variants', 'Reguler, Besar');
  const variants = rawVariants
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
  const stockText = pickText(item?.stockText, defs.stockText, 'stock', 'Tersedia');
  const shippingText = pickText(item?.shippingText, defs.shippingText, 'shipping', 'Gratis Ongkir');

  const rawRating = (item?.ratingText || item?.rating || '').trim() || (defs.ratingText || '').trim();
  const rawReview =
    (item?.reviewCountText || '').trim() ||
    (defs.reviewCountText || '').trim() ||
    (typeof item?.unitSold === 'number' && item.unitSold > 0 ? `${item.unitSold} terjual` : '');
  const ratingText =
    rawRating || (explicit.rating === true && (!vis || vis.rating) ? '4.9' : '');
  const reviewCountText =
    rawReview ||
    (explicit.rating === true && !rawRating && (!vis || vis.rating) ? '120 ulasan' : '');

  const mediaUrl = (item?.image ?? content?.universalCartImage ?? content?.cardImage ?? content?.src ?? '').trim();

  return {
    title,
    category,
    description,
    extraText,
    price,
    comparePrice,
    promoBadge,
    variants,
    stockText,
    shippingText,
    ratingText,
    reviewCountText,
    mediaUrl,
  };
}

export interface ResolvedProductTypography {
  connected: boolean;
  align?: TextAlign;
  container: CSSProperties;
  title: CSSProperties;
  category: CSSProperties;
  description: CSSProperties;
  extraText: CSSProperties;
  price: CSSProperties;
  comparePrice: CSSProperties;
  promoBadge: CSSProperties;
  meta: CSSProperties;
}

function mapLegacyCardStyle(
  st?: 'normal' | 'bold' | 'italic' | 'bold_italic'
): { fontWeight?: number; fontStyle?: 'normal' | 'italic' } {
  if (st === 'bold') return { fontWeight: 700, fontStyle: 'normal' };
  if (st === 'italic') return { fontWeight: 400, fontStyle: 'italic' };
  if (st === 'bold_italic') return { fontWeight: 700, fontStyle: 'italic' };
  if (st === 'normal') return { fontWeight: 400, fontStyle: 'normal' };
  return {};
}

/**
 * Connects block-level Tipografi settings (BlockStyle) + per-element typography overrides (productElements.typography)
 * + legacy cardTitleSize/cardPriceSize/cardSubtitleSize into ready-to-apply CSSProperties for EVERY product block & tool.
 */
export function resolveProductTypography(
  blockStyle?: Partial<BlockStyle>,
  content?: BlockContent,
  theme?: PageTheme
): ResolvedProductTypography {
  const pe = content?.productElements;
  const connected = pe?.connectBlockTypography !== false;
  const typoMap = pe?.typography ?? {};

  const blockFontCss = connected
    ? resolveCssFontFamily(blockStyle?.fontFamily) || resolveCssFontFamily(theme?.fontFamily)
    : resolveCssFontFamily(theme?.fontFamily);
  const blockAlign: TextAlign | undefined = connected ? blockStyle?.align : undefined;
  const blockHasCustomColor =
    connected &&
    blockStyle?.useThemeTextColor === false &&
    Boolean(blockStyle?.textColor?.trim());
  const blockColor = blockHasCustomColor ? blockStyle?.textColor : undefined;
  const blockFontSize =
    connected && typeof blockStyle?.fontSize === 'number' && blockStyle.fontSize > 0
      ? blockStyle.fontSize
      : undefined;
  const blockWeight =
    connected && blockStyle?.fontWeightCss ? Number(blockStyle.fontWeightCss) : undefined;
  const blockFontStyle = connected ? blockStyle?.fontStyle : undefined;
  const blockLineHeight =
    connected && typeof blockStyle?.lineHeight === 'number' && blockStyle.lineHeight > 0
      ? blockStyle.lineHeight
      : undefined;
  const blockLetterSpacing =
    connected && typeof blockStyle?.letterSpacing === 'number' && blockStyle.letterSpacing !== 0
      ? blockStyle.letterSpacing
      : typeof content?.cardLetterSpacing === 'number' && content.cardLetterSpacing !== 0
      ? content.cardLetterSpacing
      : undefined;
  const blockTransform =
    connected && blockStyle?.textTransform && blockStyle.textTransform !== 'none'
      ? blockStyle.textTransform
      : undefined;
  const blockDecoration =
    connected && blockStyle?.textDecoration && blockStyle.textDecoration !== 'none'
      ? blockStyle.textDecoration
      : undefined;

  const buildSlot = (
    key: ProductElementTypoKey,
    opts?: {
      scaleFromBlock?: number;
      legacySize?: number;
      legacyStyle?: 'normal' | 'bold' | 'italic' | 'bold_italic';
      forceLineThrough?: boolean;
      inheritBlockColor?: boolean;
    }
  ): CSSProperties => {
    const ov: ProductElementTypoOverride | undefined = typoMap[key];
    const leg = mapLegacyCardStyle(opts?.legacyStyle);
    const out: CSSProperties = {};

    const fontFam = resolveCssFontFamily(ov?.fontFamily) || blockFontCss;
    if (fontFam) out.fontFamily = fontFam;

    if (typeof ov?.fontSize === 'number' && ov.fontSize > 0) {
      out.fontSize = `${ov.fontSize}px`;
    } else if (typeof opts?.legacySize === 'number' && opts.legacySize > 0) {
      out.fontSize = `${opts.legacySize}px`;
    } else if (blockFontSize && opts?.scaleFromBlock) {
      out.fontSize = `${Math.max(9, Math.round(blockFontSize * opts.scaleFromBlock))}px`;
    }

    if (ov?.fontWeightCss) {
      out.fontWeight = Number(ov.fontWeightCss);
    } else if (leg.fontWeight !== undefined) {
      out.fontWeight = leg.fontWeight;
    } else if (blockWeight !== undefined) {
      out.fontWeight = blockWeight;
    }

    if (ov?.fontStyle) {
      out.fontStyle = ov.fontStyle;
    } else if (leg.fontStyle !== undefined) {
      out.fontStyle = leg.fontStyle;
    } else if (blockFontStyle) {
      out.fontStyle = blockFontStyle;
    }

    if (ov?.color?.trim()) {
      out.color = ov.color.trim();
    } else if (opts?.inheritBlockColor !== false && blockColor) {
      out.color = blockColor;
    }

    const lh = ov?.lineHeight ?? blockLineHeight;
    if (typeof lh === 'number' && lh > 0) out.lineHeight = lh;

    const ls = ov?.letterSpacing ?? blockLetterSpacing;
    if (typeof ls === 'number' && ls !== 0) out.letterSpacing = `${ls}px`;

    const tt = ov?.textTransform ?? blockTransform;
    if (tt && tt !== 'none') out.textTransform = tt;

    const align = ov?.align ?? blockAlign;
    if (align) out.textAlign = align;

    if (opts?.forceLineThrough) {
      out.textDecoration = 'line-through';
    } else if (blockDecoration) {
      out.textDecoration = blockDecoration;
    }

    return out;
  };

  const container: CSSProperties = {};
  if (blockFontCss) container.fontFamily = blockFontCss;
  if (blockAlign) container.textAlign = blockAlign;
  if (blockLetterSpacing !== undefined) container.letterSpacing = `${blockLetterSpacing}px`;

  return {
    connected,
    align: blockAlign,
    container,
    title: buildSlot('title', {
      scaleFromBlock: 1.0,
      legacySize: content?.cardTitleSize,
      legacyStyle: content?.cardTitleStyle,
      inheritBlockColor: true,
    }),
    category: buildSlot('category', {
      scaleFromBlock: 0.72,
      inheritBlockColor: false,
    }),
    description: buildSlot('description', {
      scaleFromBlock: 0.82,
      legacySize: content?.cardSubtitleSize,
      legacyStyle: content?.cardSubtitleStyle,
      inheritBlockColor: true,
    }),
    extraText: buildSlot('extraText', {
      scaleFromBlock: 0.85,
      inheritBlockColor: true,
    }),
    price: buildSlot('price', {
      scaleFromBlock: 1.12,
      legacySize: content?.cardPriceSize,
      legacyStyle: content?.cardPriceStyle,
      inheritBlockColor: false,
    }),
    comparePrice: buildSlot('comparePrice', {
      scaleFromBlock: 0.78,
      forceLineThrough: true,
      inheritBlockColor: false,
    }),
    promoBadge: buildSlot('promoBadge', {
      scaleFromBlock: 0.72,
      inheritBlockColor: false,
    }),
    meta: buildSlot('meta', {
      scaleFromBlock: 0.76,
      inheritBlockColor: false,
    }),
  };
}

/**
 * Converts a CSSProperties object from resolveProductTypography into an inline CSS string for HTML export.
 */
export function cssPropsToInlineStyle(style: CSSProperties): string {
  const parts: string[] = [];
  if (style.fontFamily) parts.push(`font-family:${style.fontFamily}`);
  if (style.fontSize) parts.push(`font-size:${style.fontSize}`);
  if (style.fontWeight !== undefined) parts.push(`font-weight:${style.fontWeight}`);
  if (style.fontStyle) parts.push(`font-style:${style.fontStyle}`);
  if (style.color) parts.push(`color:${style.color}`);
  if (style.lineHeight !== undefined) parts.push(`line-height:${style.lineHeight}`);
  if (style.letterSpacing) parts.push(`letter-spacing:${style.letterSpacing}`);
  if (style.textTransform) parts.push(`text-transform:${style.textTransform}`);
  if (style.textDecoration) parts.push(`text-decoration:${style.textDecoration}`);
  if (style.textAlign) parts.push(`text-align:${style.textAlign}`);
  return parts.join('; ');
}

/**
 * Produces a BlockContent patch when toggling any of the 14 standard product elements ON/OFF,
 * keeping legacy block flags 100% synchronized.
 */
export function buildProductElementTogglePatch(
  block: Pick<BuilderBlock, 'type' | 'content'>,
  key: ProductElementKey,
  enabled: boolean
): Partial<BlockContent> {
  const c = block.content ?? {};
  const prevPe = c.productElements ?? {};
  const nextPe: ProductElementsConfig = {
    ...prevPe,
    connectBlockTypography: prevPe.connectBlockTypography ?? true,
    show: {
      ...(prevPe.show ?? {}),
      [key]: enabled,
    },
  };

  const patch: Partial<BlockContent> = {
    productElements: nextPe,
  };

  if (key === 'cta') {
    patch.cardActionButtons = {
      ...(c.cardActionButtons ?? {}),
      primaryEnabled: enabled,
    };
    if (block.type === 'interactive_box_showcase') patch.boxShowcaseShowCartButton = enabled;
    if (block.type === 'product_box_reveal') patch.boxRevealShowCartButton = enabled;
    if (block.type === 'floating_product_studio') patch.studioShowCartButton = enabled;
    if (block.type === 'orbit_menu_showcase') patch.orbitMenuShowCartButton = enabled;
    if (block.type === 'fnb_hero_slider') patch.fnbSliderEnableCart = enabled;
    if (block.type === 'culinary_spin_slider') patch.culinaryShowCartButton = enabled;
    if (block.type === 'showcase_card') patch.cardEnableCart = enabled;
  } else if (key === 'rating') {
    if (block.type === 'interactive_box_showcase') patch.boxShowcaseShowRating = enabled;
  } else if (key === 'wishlist') {
    if (block.type === 'interactive_box_showcase') patch.boxShowcaseShowFavorite = enabled;
  }

  return patch;
}
