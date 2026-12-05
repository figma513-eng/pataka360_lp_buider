import type {
  BlockContent,
  BlockType,
  BuilderBlock,
  CardActionButtonsConfig,
  CardActionLayoutStyle,
  CardActionSecondaryKind,
  CardButtonPosition,
  GlobalCartCheckoutConfig,
  ItemOrderButtonStyle,
  OrderButtonDestination,
  OrderButtonIconId,
  OrderCanvasButton,
  PageTheme,
} from '../types/builder.ts';
import {
  formatOrderButtonWaMessage,
  resolveBlockOrderButton,
  resolveButtonContrastText,
  resolveItemButtonStyle,
  resolveItemOrderButton,
  resolveItemWaContact,
  resolveOrderButtonWaContact,
  resolveOrderCanvasButtons,
  resolveTrackPrimaryButtonDefaults,
} from './cartCheckoutCenter.ts';

export interface ResolvedCardActionButtonSpec {
  enabled: boolean;
  label: string;
  icon: OrderButtonIconId;
  iconOnly?: boolean;
  bgColor: string;
  textColor: string;
  iconColor: string;
  paddingX?: number;
  paddingY?: number;
  orderButton: OrderCanvasButton | null;
  destination: OrderButtonDestination;
  waPhone: string;
  waMessage: string;
}

export interface ResolvedSecondaryCardActionSpec extends ResolvedCardActionButtonSpec {
  kind: CardActionSecondaryKind;
  url: string;
  borderColor: string;
}

export interface ResolvedUnifiedCardButtons {
  layout: CardActionLayoutStyle;
  /** Resolved 9-direction button placement on the card (popout_product defaults to 'bottom-left') */
  buttonPosition?: CardButtonPosition;
  primary: ResolvedCardActionButtonSpec;
  secondary: ResolvedSecondaryCardActionSpec;
  /** True when card click itself should trigger primary action (layout === 'card_click') */
  isCardClickMode: boolean;
  /** True when at least one visible button bar should render below/inside card */
  hasVisibleButtons: boolean;
}

/**
 * Uniform default color & icon for all connected card buttons (controlled by Pusat Atur Pesanan,
 * with optional manual override per card or item).
 */
export function resolveCenterDefaultButtonStyle(
  cartCheckout: GlobalCartCheckoutConfig | undefined,
  theme?: PageTheme
): {
  bgColor: string;
  textColor: string;
  icon: OrderButtonIconId;
  iconColor: string;
  iconOnly?: boolean;
  buttonPosition?: CardButtonPosition;
  paddingX?: number;
  paddingY?: number;
} {
  const def = cartCheckout?.defaultOrderButtonStyle;
  const bgColor = def?.bgColor?.trim() || theme?.accentColor || '#059669';
  const textColor = def?.textColor?.trim() || resolveButtonContrastText(bgColor, '#FFFFFF');
  const icon: OrderButtonIconId = def?.icon || 'shopping-bag';
  const iconColor = def?.iconColor?.trim() || textColor;
  const iconOnly = def?.iconOnly;
  const buttonPosition = def?.buttonPosition;
  const paddingX =
    typeof def?.paddingX === 'number' && Number.isFinite(def.paddingX)
      ? Math.max(4, Math.min(80, Math.round(def.paddingX)))
      : undefined;
  const paddingY =
    typeof def?.paddingY === 'number' && Number.isFinite(def.paddingY)
      ? Math.max(2, Math.min(32, Math.round(def.paddingY)))
      : undefined;
  return { bgColor, textColor, icon, iconColor, iconOnly, buttonPosition, paddingX, paddingY };
}

/**
 * Creates a brand-new Tipe & Aksi Pesanan entry and appends it to GlobalCartCheckoutConfig.orderButtons
 * so creating an action from any card or button tool stays 100% two-way synced with Pusat Atur Pesanan.
 */
export function appendOrderCanvasButton(
  checkout: GlobalCartCheckoutConfig,
  input: {
    label: string;
    destination: OrderButtonDestination;
    waMessageTemplate?: string;
    waContactTarget?: string;
    description?: string;
  }
): { nextCheckout: GlobalCartCheckoutConfig; created: OrderCanvasButton } {
  const cleanLabel = input.label.trim().slice(0, 50) || 'Aksi Pesanan Baru';
  const slug =
    cleanLabel
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 24) || 'custom';
  const existing = resolveOrderCanvasButtons(checkout);
  const uniqueSuffix = Date.now().toString(36).slice(-4);
  const id = `ob_custom_${slug}_${uniqueSuffix}`;
  const created: OrderCanvasButton = {
    id,
    orderTypeKey: `${slug}_${uniqueSuffix}`,
    label: cleanLabel,
    description:
      input.description?.trim() ||
      (input.destination === 'loop_pesanan'
        ? 'Masuk ke Pop-Up Pesanan & Checkout'
        : 'Kirim pesan langsung ke WhatsApp'),
    enabled: true,
    isPrimary: existing.length === 0,
    destination: input.destination,
    waMessageTemplate:
      input.waMessageTemplate?.trim() ||
      (input.destination === 'direct_wa'
        ? `Halo Admin, saya ingin ${cleanLabel.toLowerCase()} untuk produk ini.`
        : undefined),
    waContactTarget: input.waContactTarget?.trim() || undefined,
  };
  return {
    created,
    nextCheckout: {
      ...checkout,
      orderButtons: [...existing, created],
      updatedAt: Date.now(),
    },
  };
}

export interface CardActionItemPayload {
  id: string;
  title: string;
  price: string;
  image?: string;
  variant?: string;
  description?: string;
  url?: string;
}

function resolveLegacyPrimaryEnabled(blockType: BlockType, c: BlockContent): boolean {
  switch (blockType) {
    case 'culinary_spin_slider':
      return c.culinaryShowCartButton !== false;
    case 'fnb_hero_slider':
      return c.fnbSliderEnableCart !== false;
    case 'floating_product_studio':
      return c.studioShowCartButton !== false;
    case 'interactive_box_showcase':
      return c.boxShowcaseShowCartButton !== false;
    case 'product_box_reveal':
      return c.boxRevealShowCartButton !== false && c.boxRevealFloatingCartEnabled !== false;
    case 'mix_rasa':
      return c.mixRasaFloatingCartEnabled !== false;
    case 'slide_mix_rasa':
      return c.slideMixFloatingCartEnabled !== false;
    case 'orbit_menu_showcase':
      return c.orbitMenuShowCartButton !== false;
    case 'catalog':
      return c.catalogCartEnabled !== false;
    case 'fnb_catalog':
      return true;
    case 'showcase_card':
      return Boolean(c.cardEnableCart);
    default:
      return true;
  }
}

function resolveLegacySecondaryEnabled(blockType: BlockType, c: BlockContent): boolean {
  if (blockType === 'mix_rasa') {
    return Boolean(c.mixRasaWaEnabled || c.adminCtaEnabled);
  }
  if (blockType === 'slide_mix_rasa') {
    return Boolean(c.slideMixWaEnabled || c.adminCtaEnabled);
  }
  return Boolean(c.adminCtaEnabled);
}

function getHiddenSubLayerIdForPrimary(blockType: BlockType): string | null {
  switch (blockType) {
    case 'floating_product_studio':
      return 'fps_cart';
    case 'culinary_spin_slider':
      return 'css_cart';
    case 'fnb_hero_slider':
      return 'fhs_cart';
    case 'interactive_box_showcase':
      return 'ibs_cart';
    case 'product_box_reveal':
      return 'pbr_cart_action';
    case 'orbit_menu_showcase':
      return 'oms_cart';
    default:
      return null;
  }
}

function getHiddenSubLayerIdForSecondary(blockType: BlockType): string | null {
  switch (blockType) {
    case 'floating_product_studio':
      return 'fps_admin_cta';
    case 'culinary_spin_slider':
      return 'css_admin_cta';
    case 'fnb_hero_slider':
      return 'fhs_admin_cta';
    case 'interactive_box_showcase':
      return 'ibs_admin_cta';
    case 'product_box_reveal':
      return 'pbr_admin_cta';
    case 'orbit_menu_showcase':
      return 'oms_admin_cta';
    default:
      return null;
  }
}

function defaultIconForSecondaryKind(
  kind: CardActionSecondaryKind,
  destination: OrderButtonDestination
): OrderButtonIconId {
  if (kind === 'detail') return 'check-circle';
  if (kind === 'url') return 'zap';
  if (kind === 'whatsapp' || kind === 'direct_wa') return 'message-circle';
  return destination === 'direct_wa' ? 'message-circle' : 'shopping-bag';
}

function defaultLabelForSecondaryKind(kind: CardActionSecondaryKind): string {
  if (kind === 'detail') return 'Lihat Detail';
  if (kind === 'url') return 'Selengkapnya';
  if (kind === 'direct_wa') return 'Pesan via WA';
  if (kind === 'whatsapp') return 'Tanya Admin';
  return 'Tanya Admin';
}

export interface ResolveUnifiedCardButtonsParams {
  blockType: BlockType;
  blockId: string;
  content: BlockContent;
  cartCheckout?: GlobalCartCheckoutConfig;
  theme?: PageTheme;
  themeAccent?: string;
  itemId?: string;
  fallbackWaNumber?: string;
  legacyPrimaryLabel?: string;
  itemStyleOverride?: ItemOrderButtonStyle;
}

/**
 * Single Source of Truth for card action buttons across ALL 10 product card block types,
 * Layer panel badges, Canvas, Preview, and HTML Export.
 */
export function resolveUnifiedCardButtons(
  params: ResolveUnifiedCardButtonsParams
): ResolvedUnifiedCardButtons;
export function resolveUnifiedCardButtons(
  block: Pick<BuilderBlock, 'id' | 'type' | 'content'>,
  theme: PageTheme,
  cartCheckout?: GlobalCartCheckoutConfig,
  options?: {
    itemId?: string;
    fallbackWaPhone?: string;
    defaultPrimaryBg?: string;
    legacyPrimaryLabel?: string;
    itemStyleOverride?: ItemOrderButtonStyle;
  }
): ResolvedUnifiedCardButtons;
export function resolveUnifiedCardButtons(
  blockOrParams: Pick<BuilderBlock, 'id' | 'type' | 'content'> | ResolveUnifiedCardButtonsParams,
  themeArg?: PageTheme,
  cartCheckoutArg?: GlobalCartCheckoutConfig,
  optionsArg?: {
    itemId?: string;
    fallbackWaPhone?: string;
    defaultPrimaryBg?: string;
    legacyPrimaryLabel?: string;
    itemStyleOverride?: ItemOrderButtonStyle;
  }
): ResolvedUnifiedCardButtons {
  const isParamsObj = 'blockType' in blockOrParams;
  const block: Pick<BuilderBlock, 'id' | 'type' | 'content'> = isParamsObj
    ? { id: blockOrParams.blockId, type: blockOrParams.blockType, content: blockOrParams.content }
    : blockOrParams;
  const theme: PageTheme = isParamsObj
    ? blockOrParams.theme ?? {
        id: 'default',
        name: 'Default',
        canvasBg: '#F8FAFC',
        cardBg: '#FFFFFF',
        textColor: '#0F172A',
        accentColor: blockOrParams.themeAccent || '#059669',
        borderColor: '#E2E8F0',
      }
    : themeArg!;
  const cartCheckout = isParamsObj ? blockOrParams.cartCheckout : cartCheckoutArg;
  const options = isParamsObj
    ? {
        itemId: blockOrParams.itemId,
        fallbackWaPhone: blockOrParams.fallbackWaNumber,
        defaultPrimaryBg: blockOrParams.themeAccent,
        legacyPrimaryLabel: blockOrParams.legacyPrimaryLabel,
        itemStyleOverride: blockOrParams.itemStyleOverride,
      }
    : optionsArg;

  const c = block.content ?? {};
  const cfg: CardActionButtonsConfig = c.cardActionButtons ?? {};
  const hiddenSet = new Set(c.hiddenSubLayers ?? []);
  const layout: CardActionLayoutStyle = cfg.layout ?? 'full';
  const isCardClickMode = layout === 'card_click';

  const itemId = options?.itemId;
  const itemKey = itemId ? `${block.id}::${itemId}` : block.id;
  const centerDefault = resolveCenterDefaultButtonStyle(cartCheckout, theme);
  const trackDefaults = resolveTrackPrimaryButtonDefaults(cartCheckout);

  // --- PRIMARY BUTTON ---
  const primaryHiddenKey = getHiddenSubLayerIdForPrimary(block.type);
  const isPrimaryHiddenSub = Boolean(primaryHiddenKey && hiddenSet.has(primaryHiddenKey));
  const rawPrimaryEnabled =
    cfg.primaryEnabled !== undefined
      ? cfg.primaryEnabled
      : resolveLegacyPrimaryEnabled(block.type, c);
  const primaryEnabled = !isCardClickMode && rawPrimaryEnabled && !isPrimaryHiddenSub;

  const primaryOrderButton = resolveItemOrderButton(cartCheckout, itemKey, cfg.orderButtonId);
  const primaryItemStyle =
    options?.itemStyleOverride ?? resolveItemButtonStyle(cartCheckout, itemKey, block.id);
  const primaryOverride = cfg.primaryStyleOverride;

  const primaryDest: OrderButtonDestination =
    primaryOrderButton?.destination ?? 'loop_pesanan';
  const primaryLabel =
    cfg.primaryLabel?.trim() ||
    primaryOverride?.label?.trim() ||
    primaryItemStyle?.label?.trim() ||
    primaryOrderButton?.label?.trim() ||
    options?.legacyPrimaryLabel?.trim() ||
    trackDefaults.label;

  const primaryBg =
    primaryOverride?.bgColor?.trim() ||
    primaryItemStyle?.bgColor?.trim() ||
    centerDefault.bgColor ||
    options?.defaultPrimaryBg ||
    '#059669';
  const primaryText =
    primaryOverride?.textColor?.trim() ||
    primaryItemStyle?.textColor?.trim() ||
    resolveButtonContrastText(primaryBg, '#FFFFFF');
  const primaryIconOnly = Boolean(
    primaryOverride?.iconOnly !== undefined
      ? primaryOverride.iconOnly
      : primaryItemStyle?.iconOnly
  );
  const rawPrimaryIcon: OrderButtonIconId =
    primaryOverride?.icon ??
    primaryItemStyle?.icon ??
    (primaryDest === 'direct_wa' ? 'message-circle' : centerDefault.icon);
  const primaryIcon: OrderButtonIconId =
    primaryIconOnly && rawPrimaryIcon === 'none'
      ? primaryDest === 'direct_wa'
        ? 'message-circle'
        : 'shopping-bag'
      : rawPrimaryIcon;
  const primaryIconColor =
    primaryOverride?.iconColor?.trim() || primaryItemStyle?.iconColor?.trim() || primaryText;
  const rawPrimaryPadX =
    primaryOverride?.paddingX ?? primaryItemStyle?.paddingX ?? centerDefault.paddingX;
  const rawPrimaryPadY =
    primaryOverride?.paddingY ?? primaryItemStyle?.paddingY ?? centerDefault.paddingY;
  const primaryPaddingX =
    typeof rawPrimaryPadX === 'number' && Number.isFinite(rawPrimaryPadX)
      ? Math.max(4, Math.min(80, Math.round(rawPrimaryPadX)))
      : undefined;
  const primaryPaddingY =
    typeof rawPrimaryPadY === 'number' && Number.isFinite(rawPrimaryPadY)
      ? Math.max(2, Math.min(32, Math.round(rawPrimaryPadY)))
      : undefined;

  const primaryWaDest = resolveItemWaContact(
    cartCheckout,
    itemKey,
    options?.fallbackWaPhone,
    block.id,
    primaryOrderButton?.id || cfg.orderButtonId
  );

  // --- SECONDARY BUTTON ---
  const secondaryHiddenKey = getHiddenSubLayerIdForSecondary(block.type);
  const isSecondaryHiddenSub = Boolean(secondaryHiddenKey && hiddenSet.has(secondaryHiddenKey));
  const rawSecondaryEnabled =
    cfg.secondaryEnabled !== undefined
      ? cfg.secondaryEnabled
      : resolveLegacySecondaryEnabled(block.type, c);
  const secondaryEnabled = !isCardClickMode && rawSecondaryEnabled && !isSecondaryHiddenSub;

  const secondaryKind: CardActionSecondaryKind =
    cfg.secondaryKind ??
    (cfg.secondaryOrderButtonId ? 'order_type' : 'whatsapp');

  const secondaryOrderButton =
    secondaryKind === 'order_type'
      ? resolveBlockOrderButton(cartCheckout, cfg.secondaryOrderButtonId)
      : secondaryKind === 'whatsapp' || secondaryKind === 'direct_wa'
        ? cfg.secondaryOrderButtonId
          ? resolveBlockOrderButton(cartCheckout, cfg.secondaryOrderButtonId)
          : null
        : null;

  const secondaryDest: OrderButtonDestination =
    secondaryKind === 'order_type'
      ? secondaryOrderButton?.destination ?? 'direct_wa'
      : 'direct_wa';

  const secondaryOverride = cfg.secondaryStyleOverride;
  const secondaryLabel =
    cfg.secondaryLabel?.trim() ||
    secondaryOverride?.label?.trim() ||
    (secondaryKind === 'order_type' && secondaryOrderButton?.label?.trim()
      ? secondaryOrderButton.label.trim()
      : '') ||
    (c.adminCtaLabel ?? '').trim() ||
    defaultLabelForSecondaryKind(secondaryKind);

  // Default secondary style: harmonious subtle outline/tinted or green WA when direct_wa
  const defaultSecBg =
    secondaryKind === 'whatsapp' || secondaryKind === 'direct_wa' || (secondaryKind === 'order_type' && secondaryDest === 'direct_wa')
      ? c.adminCtaBgColor?.trim() || '#16A34A'
      : '#17243D';
  const secondaryBg = secondaryOverride?.bgColor?.trim() || defaultSecBg;
  const secondaryText =
    secondaryOverride?.textColor?.trim() ||
    resolveButtonContrastText(secondaryBg, '#FFFFFF');
  const secondaryIconOnly = Boolean(secondaryOverride?.iconOnly);
  const rawSecondaryIcon: OrderButtonIconId =
    secondaryOverride?.icon ?? defaultIconForSecondaryKind(secondaryKind, secondaryDest);
  const secondaryIcon: OrderButtonIconId =
    secondaryIconOnly && rawSecondaryIcon === 'none'
      ? defaultIconForSecondaryKind(secondaryKind, secondaryDest)
      : rawSecondaryIcon;
  const secondaryIconColor = secondaryOverride?.iconColor?.trim() || secondaryText;
  const rawSecondaryPadX = secondaryOverride?.paddingX ?? centerDefault.paddingX;
  const rawSecondaryPadY = secondaryOverride?.paddingY ?? centerDefault.paddingY;
  const secondaryPaddingX =
    typeof rawSecondaryPadX === 'number' && Number.isFinite(rawSecondaryPadX)
      ? Math.max(4, Math.min(80, Math.round(rawSecondaryPadX)))
      : undefined;
  const secondaryPaddingY =
    typeof rawSecondaryPadY === 'number' && Number.isFinite(rawSecondaryPadY)
      ? Math.max(2, Math.min(32, Math.round(rawSecondaryPadY)))
      : undefined;

  const secondaryWaDest = secondaryOrderButton
    ? resolveOrderButtonWaContact(cartCheckout, secondaryOrderButton.id, options?.fallbackWaPhone)
    : resolveItemWaContact(cartCheckout, itemKey, options?.fallbackWaPhone, block.id);

  const secondaryWaMessage =
    cfg.secondaryWhatsappMessage?.trim() ||
    secondaryOrderButton?.waMessageTemplate?.trim() ||
    c.adminCtaWhatsappMessage?.trim() ||
    '';

  const resolvedButtonPosition: CardButtonPosition | undefined =
    cfg.buttonPosition ||
    primaryItemStyle?.buttonPosition ||
    c.cardPopoutCartPosition ||
    (block.type === 'showcase_card' && c.cardVariant === 'popout_product'
      ? 'bottom-left'
      : undefined);

  return {
    layout,
    buttonPosition: resolvedButtonPosition,
    isCardClickMode,
    hasVisibleButtons: primaryEnabled || secondaryEnabled,
    primary: {
      enabled: primaryEnabled,
      label: primaryLabel,
      icon: primaryIcon,
      iconOnly: primaryIconOnly,
      bgColor: primaryBg,
      textColor: primaryText,
      iconColor: primaryIconColor,
      paddingX: primaryPaddingX,
      paddingY: primaryPaddingY,
      orderButton: primaryOrderButton,
      destination: primaryDest,
      waPhone: primaryWaDest.phone,
      waMessage: primaryOrderButton?.waMessageTemplate?.trim() || '',
    },
    secondary: {
      enabled: secondaryEnabled,
      kind: secondaryKind,
      label: secondaryLabel,
      icon: secondaryIcon,
      iconOnly: secondaryIconOnly,
      bgColor: secondaryBg,
      textColor: secondaryText,
      iconColor: secondaryIconColor,
      paddingX: secondaryPaddingX,
      paddingY: secondaryPaddingY,
      borderColor: 'rgba(15,23,42,0.12)',
      orderButton: secondaryOrderButton,
      destination: secondaryDest,
      url: (cfg.secondaryUrl || '').trim(),
      waPhone: secondaryWaDest.phone,
      waMessage: secondaryWaMessage,
    },
  };
}

/**
 * Builds a clean WhatsApp message string for direct_wa order types with full dynamic variable substitution.
 */
export function buildDirectWaOrderMessage(params: {
  template?: string;
  orderTypeLabel?: string;
  productTitle?: string;
  productPrice?: string;
  variant?: string;
  qty?: number;
  note?: string;
  storeName?: string;
}): string {
  const custom = params.template?.trim();
  const title = params.productTitle?.trim() || '';
  const variant = params.variant?.trim() || '';
  const price = params.productPrice?.trim() || '';
  const itemDisplayTitle = title ? `${title}${variant ? ` (${variant})` : ''}` : '';
  const actionLabel = params.orderTypeLabel?.trim() || 'Pesan';

  if (custom) {
    const hasTemplateVars =
      /\{\{?\s*(produk|nama|nama_produk|nama_program|harga|harga_produk|total_harga|subtotal|usaha|nama_usaha|tipe_order|tipe|jenis_layanan|qty|jumlah|jumlah_produk|total_item|catatan|catatan_pesanan|varian|varian_produk|nama_pelanggan|nomor_hp|email|email_pelanggan|alamat|alamat_pelanggan|jadwal|jadwal_pendaftaran|pengiriman|metode_pengiriman|daftar_keranjang|ringkasan_formulir)\s*\}?\}/i.test(
        custom
      );

    const rendered = formatOrderButtonWaMessage(
      {
        id: 'direct_wa',
        orderTypeKey: 'direct_wa',
        label: actionLabel,
        enabled: true,
        destination: 'direct_wa',
        waMessageTemplate: custom,
      },
      {
        product: itemDisplayTitle,
        price,
        storeName: params.storeName,
        qty: params.qty,
        note: params.note,
        variant,
      }
    );

    if (hasTemplateVars) {
      return rendered;
    }

    const itemPart = itemDisplayTitle
      ? `${itemDisplayTitle}${price ? ` - ${price}` : ''}`
      : '';
    if (itemPart && !rendered.toLowerCase().includes(title.toLowerCase())) {
      return `${rendered}\nProduk: ${itemPart}`;
    }
    return rendered;
  }

  return formatOrderButtonWaMessage(
    {
      id: 'direct_wa',
      orderTypeKey: 'direct_wa',
      label: actionLabel,
      enabled: true,
      destination: 'direct_wa',
    },
    {
      product: itemDisplayTitle,
      price,
      storeName: params.storeName,
      qty: params.qty,
      note: params.note,
      variant,
    }
  );
}

export interface ResolvedToolCartButtonStyle {
  linkedOrderBtn: OrderCanvasButton | null;
  label: string;
  bgColor: string;
  textColor: string;
  iconColor: string;
  icon: OrderButtonIconId;
  iconOnly: boolean;
  buttonPosition?: CardButtonPosition;
  paddingX?: number;
  paddingY?: number;
  hasCustomItemStyle: boolean;
}

/**
 * Resolves unified Pengaturan Keranjang / Pusat Atur Pesanan button styling & order type
 * for standalone Alat button blocks (`cart_button`, `button`, `consult_button`).
 * Priority: itemButtonStyleMap[blockId] -> block override (if set) -> defaultOrderButtonStyle -> theme fallback.
 */
export function resolveStandaloneToolButtonStyle(params: {
  blockId: string;
  blockOrderButtonId?: string;
  cartCheckout?: GlobalCartCheckoutConfig;
  theme?: PageTheme;
  fallbackLabel?: string;
  fallbackBg?: string;
  fallbackTextColor?: string;
  fallbackIcon?: OrderButtonIconId;
  preferBlockBgOverCenter?: boolean;
}): ResolvedToolCartButtonStyle {
  const {
    blockId,
    blockOrderButtonId,
    cartCheckout,
    theme,
    fallbackLabel,
    fallbackBg,
    fallbackTextColor,
    fallbackIcon,
    preferBlockBgOverCenter = false,
  } = params;

  const linkedOrderBtn = resolveItemOrderButton(cartCheckout, blockId, blockOrderButtonId);
  const centerDef = resolveCenterDefaultButtonStyle(cartCheckout, theme);
  const itemStyle = resolveItemButtonStyle(cartCheckout, blockId);
  const cleanBlockBg = fallbackBg?.trim() || '';

  const bgColor =
    itemStyle?.bgColor?.trim() ||
    (preferBlockBgOverCenter && cleanBlockBg ? cleanBlockBg : '') ||
    centerDef.bgColor ||
    cleanBlockBg ||
    theme?.accentColor ||
    '#059669';

  const bgChangedFromCenter = Boolean(
    itemStyle?.bgColor?.trim() || (preferBlockBgOverCenter && cleanBlockBg)
  );
  const textColor =
    itemStyle?.textColor?.trim() ||
    (bgChangedFromCenter
      ? resolveButtonContrastText(bgColor, fallbackTextColor || '#FFFFFF')
      : centerDef.textColor || fallbackTextColor || '#FFFFFF');

  const iconColor =
    itemStyle?.iconColor?.trim() ||
    (itemStyle?.textColor?.trim()
      ? textColor
      : !bgChangedFromCenter && centerDef.iconColor
      ? centerDef.iconColor
      : textColor);

  const icon: OrderButtonIconId =
    itemStyle?.icon ?? centerDef.icon ?? fallbackIcon ?? 'shopping-bag';
  const iconOnly =
    itemStyle?.iconOnly !== undefined ? Boolean(itemStyle.iconOnly) : Boolean(centerDef.iconOnly);
  const label =
    itemStyle?.label?.trim() ||
    fallbackLabel?.trim() ||
    linkedOrderBtn?.label?.trim() ||
    'Order Sekarang';
  const paddingX = itemStyle?.paddingX ?? centerDef.paddingX;
  const paddingY = itemStyle?.paddingY ?? centerDef.paddingY;
  const buttonPosition = itemStyle?.buttonPosition ?? centerDef.buttonPosition;

  return {
    linkedOrderBtn,
    label,
    bgColor,
    textColor,
    iconColor,
    icon,
    iconOnly,
    buttonPosition,
    paddingX,
    paddingY,
    hasCustomItemStyle: Boolean(itemStyle),
  };
}

