import type {
  BlockContent,
  BlockType,
  BuilderBlock,
  CardActionButtonsConfig,
  CardActionLayoutStyle,
  CardActionSecondaryKind,
  CardButtonPosition,
  ExtraActionButtonConfig,
  ExtraActionButtonKind,
  GlobalCartCheckoutConfig,
  ItemOrderButtonStyle,
  MultiButtonLayoutMode,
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

export interface ResolvedExtraCardActionSpec extends ResolvedCardActionButtonSpec {
  id: string;
  /** 1 = Tombol 2, 2 = Tombol 3, 3 = Tombol 4 */
  slotIndex: number;
  kind: ExtraActionButtonKind;
  url: string;
  phone: string;
  borderColor: string;
}

export interface ResolvedUnifiedCardButtons {
  layout: CardActionLayoutStyle;
  /** Multi-button arrangement ('row' | 'grid' | 'stack') when 2-4 buttons are configured */
  buttonsLayout?: MultiButtonLayoutMode;
  /** Resolved 9-direction button placement on the card (popout_product defaults to 'bottom-left') */
  buttonPosition?: CardButtonPosition;
  primary: ResolvedCardActionButtonSpec;
  secondary: ResolvedSecondaryCardActionSpec;
  /** Resolved extra buttons (Tombol 2, 3, 4) with distinct actions & cart/WA bindings */
  extraButtons: ResolvedExtraCardActionSpec[];
  /** True when card click itself should trigger primary action (layout === 'card_click') */
  isCardClickMode: boolean;
  /** True when at least one visible button bar should render below/inside card */
  hasVisibleButtons: boolean;
}

const EXTRA_SLOT_DEFAULT_COLORS = ['#17243D', '#2563EB', '#EA580C'];

/**
 * Generates a sensible default configuration for an extra button slot (Tombol 2, 3, or 4)
 * that automatically connects to distinct Tipe Order entries when available.
 */
export function createDefaultExtraActionButton(
  slotIndex: 1 | 2 | 3,
  orderButtons: OrderCanvasButton[] = [],
  usedOrderButtonIds: string[] = []
): ExtraActionButtonConfig {
  const id = `extra_btn_${slotIndex + 1}`;
  const unusedOrderBtns = orderButtons.filter(
    (b) => b.enabled && !usedOrderButtonIds.includes(b.id)
  );
  if (slotIndex === 1) {
    if (unusedOrderBtns[0]) {
      const ob = unusedOrderBtns[0];
      return {
        id,
        enabled: true,
        kind: 'order_type',
        orderButtonId: ob.id,
        label: ob.label,
        icon: ob.destination === 'direct_wa' ? 'message-circle' : 'shopping-cart',
        bgColor: EXTRA_SLOT_DEFAULT_COLORS[0],
        textColor: '#FFFFFF',
      };
    }
    return {
      id,
      enabled: true,
      kind: 'whatsapp',
      label: 'Tanya WA',
      icon: 'message-circle',
      bgColor: EXTRA_SLOT_DEFAULT_COLORS[0],
      textColor: '#FFFFFF',
    };
  }
  if (slotIndex === 2) {
    if (unusedOrderBtns[0]) {
      const ob = unusedOrderBtns[0];
      return {
        id,
        enabled: true,
        kind: 'order_type',
        orderButtonId: ob.id,
        label: ob.label,
        icon: ob.destination === 'direct_wa' ? 'message-circle' : 'calendar',
        bgColor: EXTRA_SLOT_DEFAULT_COLORS[1],
        textColor: '#FFFFFF',
      };
    }
    return {
      id,
      enabled: true,
      kind: 'detail',
      label: 'Detail',
      icon: 'eye',
      bgColor: EXTRA_SLOT_DEFAULT_COLORS[1],
      textColor: '#FFFFFF',
    };
  }
  return {
    id,
    enabled: true,
    kind: 'url',
    label: 'Lihat Link',
    icon: 'external-link',
    bgColor: EXTRA_SLOT_DEFAULT_COLORS[2],
    textColor: '#FFFFFF',
  };
}

/**
 * Resolves up to 3 extra action buttons (Tombol 2, 3, 4) into full actionable button specs
 * integrated with Daftar Tipe Order (cart pop-up & direct WA), WhatsApp, Detail, URL, and Call.
 */
export function resolveExtraActionButtonsList(params: {
  rawExtraButtons?: ExtraActionButtonConfig[];
  cartCheckout?: GlobalCartCheckoutConfig;
  itemKey: string;
  blockId?: string;
  fallbackWaPhone?: string;
  defaultPaddingX?: number;
  defaultPaddingY?: number;
  fallbackIconOnly?: boolean;
}): ResolvedExtraCardActionSpec[] {
  const {
    rawExtraButtons,
    cartCheckout,
    itemKey,
    blockId,
    fallbackWaPhone,
    defaultPaddingX,
    defaultPaddingY,
    fallbackIconOnly = false,
  } = params;
  if (!Array.isArray(rawExtraButtons) || rawExtraButtons.length === 0) return [];
  const allOrderButtons = resolveOrderCanvasButtons(cartCheckout);
  const itemWaDest = resolveItemWaContact(cartCheckout, itemKey, fallbackWaPhone, blockId);

  return rawExtraButtons.slice(0, 3).map((entry, idx) => {
    const slotIndex = idx + 1;
    const kind: ExtraActionButtonKind = entry.kind || 'whatsapp';
    const enabled = entry.enabled !== false;
    const defaultSlotBg = EXTRA_SLOT_DEFAULT_COLORS[idx] || '#17243D';

    let linkedOrderBtn: OrderCanvasButton | null = null;
    if (kind === 'order_type') {
      linkedOrderBtn =
        (entry.orderButtonId
          ? allOrderButtons.find((b) => b.id === entry.orderButtonId && b.enabled)
          : null) ||
        allOrderButtons.find((b) => b.enabled && !b.isPrimary) ||
        allOrderButtons.find((b) => b.enabled) ||
        null;
    }

    const destination: OrderButtonDestination =
      kind === 'order_type'
        ? linkedOrderBtn?.destination ?? 'loop_pesanan'
        : 'direct_wa';

    const defaultLabel =
      kind === 'order_type'
        ? linkedOrderBtn?.label || `Tombol ${slotIndex + 1}`
        : kind === 'detail'
        ? 'Detail'
        : kind === 'url'
        ? 'Lihat Link'
        : kind === 'call'
        ? 'Telepon'
        : 'Tanya WA';

    const label = entry.label?.trim() || defaultLabel;

    const defaultIcon: OrderButtonIconId =
      kind === 'order_type'
        ? destination === 'direct_wa'
          ? 'message-circle'
          : 'shopping-cart'
        : kind === 'detail'
        ? 'eye'
        : kind === 'url'
        ? 'external-link'
        : kind === 'call'
        ? 'phone'
        : 'message-circle';

    const iconOnly =
      entry.iconOnly !== undefined ? Boolean(entry.iconOnly) : Boolean(fallbackIconOnly);
    const rawIcon: OrderButtonIconId = entry.icon ?? defaultIcon;
    const icon: OrderButtonIconId =
      iconOnly && rawIcon === 'none' ? defaultIcon : rawIcon;

    const bgColor = entry.bgColor?.trim() || defaultSlotBg;
    const textColor =
      entry.textColor?.trim() || resolveButtonContrastText(bgColor, '#FFFFFF');
    const iconColor = entry.iconColor?.trim() || textColor;

    const waDest =
      kind === 'order_type' && linkedOrderBtn
        ? resolveOrderButtonWaContact(cartCheckout, linkedOrderBtn.id, fallbackWaPhone)
        : itemWaDest;
    const resolvedPhone = entry.phone?.trim() || waDest.phone;
    const waMessage =
      entry.waMessage?.trim() ||
      (kind === 'order_type' ? linkedOrderBtn?.waMessageTemplate?.trim() || '' : '');

    const rawPadX = entry.paddingX ?? defaultPaddingX;
    const rawPadY = entry.paddingY ?? defaultPaddingY;
    const paddingX =
      typeof rawPadX === 'number' && Number.isFinite(rawPadX)
        ? Math.max(4, Math.min(80, Math.round(rawPadX)))
        : undefined;
    const paddingY =
      typeof rawPadY === 'number' && Number.isFinite(rawPadY)
        ? Math.max(2, Math.min(32, Math.round(rawPadY)))
        : undefined;

    return {
      id: entry.id || `extra_btn_${slotIndex + 1}`,
      slotIndex,
      kind,
      enabled,
      label,
      icon,
      iconOnly,
      bgColor,
      textColor,
      iconColor,
      paddingX,
      paddingY,
      orderButton: linkedOrderBtn,
      destination,
      waPhone: resolvedPhone,
      waMessage,
      url: (entry.url || '').trim(),
      phone: resolvedPhone,
      borderColor: 'rgba(15,23,42,0.12)',
    };
  });
}

/**
 * Uniform default color & icon for all connected card buttons (controlled by Pusat Atur Pesanan,
 * with optional manual override per card or item).
 */
export function resolveCenterDefaultButtonStyle(
  cartCheckout: GlobalCartCheckoutConfig | undefined,
  theme?: PageTheme
): {
  enabled?: boolean;
  label?: string;
  bgColor: string;
  textColor: string;
  icon: OrderButtonIconId;
  iconColor: string;
  iconOnly?: boolean;
  buttonPosition?: CardButtonPosition;
  paddingX?: number;
  paddingY?: number;
  extraButtons?: ExtraActionButtonConfig[];
  buttonsLayout?: MultiButtonLayoutMode;
  hasExplicitBg: boolean;
} {
  const def = cartCheckout?.defaultOrderButtonStyle;
  const hasExplicitBg = Boolean(def?.bgColor?.trim());
  const bgColor = def?.bgColor?.trim() || theme?.accentColor || '#059669';
  const textColor = def?.textColor?.trim() || resolveButtonContrastText(bgColor, '#FFFFFF');
  const icon: OrderButtonIconId = def?.icon || 'shopping-bag';
  const iconColor = def?.iconColor?.trim() || textColor;
  const iconOnly = def?.iconOnly;
  const enabled = typeof def?.enabled === 'boolean' ? def.enabled : undefined;
  const label = def?.label?.trim() || undefined;
  const buttonPosition = def?.buttonPosition;
  const paddingX =
    typeof def?.paddingX === 'number' && Number.isFinite(def.paddingX)
      ? Math.max(4, Math.min(80, Math.round(def.paddingX)))
      : undefined;
  const paddingY =
    typeof def?.paddingY === 'number' && Number.isFinite(def.paddingY)
      ? Math.max(2, Math.min(32, Math.round(def.paddingY)))
      : undefined;
  return {
    enabled,
    label,
    bgColor,
    textColor,
    icon,
    iconColor,
    iconOnly,
    buttonPosition,
    paddingX,
    paddingY,
    extraButtons: def?.extraButtons,
    buttonsLayout: def?.buttonsLayout,
    hasExplicitBg,
  };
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
      return c.boxRevealShowCartButton !== false;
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
    case 'training_catalog':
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

  // Resolve itemId fallback for multi-flavor blocks (mix_rasa / slide_mix_rasa) when caller didn't pass itemId
  const fallbackFlavorId =
    !options?.itemId && block.type === 'mix_rasa'
      ? c.mixRasaFlavors?.[0]?.id
      : !options?.itemId && block.type === 'slide_mix_rasa'
      ? c.slideMixFlavors?.[0]?.id
      : undefined;
  const itemId = options?.itemId || fallbackFlavorId;
  const itemKey = itemId ? `${block.id}::${itemId}` : block.id;
  const centerDefault = resolveCenterDefaultButtonStyle(cartCheckout, theme);
  const trackDefaults = resolveTrackPrimaryButtonDefaults(cartCheckout);

  const primaryOrderButton = resolveItemOrderButton(cartCheckout, itemKey, cfg.orderButtonId);
  const primaryItemStyle =
    options?.itemStyleOverride ?? resolveItemButtonStyle(cartCheckout, itemKey, block.id);
  const primaryOverride = cfg.primaryStyleOverride;

  // --- PRIMARY BUTTON ---
  // Priority for ON/OFF visibility:
  // 1) Explicit Pusat Atur Pesanan item/group override (primaryItemStyle.enabled) ALWAYS wins (fixes pre-update designs!)
  // 2) Block cardActionButtons.primaryEnabled / legacy *ShowCartButton flags & hiddenSubLayers
  // 3) Global defaultOrderButtonStyle.enabled when block has no explicit cfg.primaryEnabled
  const primaryHiddenKey = getHiddenSubLayerIdForPrimary(block.type);
  const isPrimaryHiddenSub = Boolean(primaryHiddenKey && hiddenSet.has(primaryHiddenKey));
  const rawPrimaryEnabled =
    cfg.primaryEnabled !== undefined
      ? cfg.primaryEnabled
      : centerDefault.enabled !== undefined
      ? centerDefault.enabled
      : resolveLegacyPrimaryEnabled(block.type, c);
  const primaryEnabled =
    typeof primaryItemStyle?.enabled === 'boolean'
      ? primaryItemStyle.enabled
      : !isCardClickMode && rawPrimaryEnabled && !isPrimaryHiddenSub;

  const primaryDest: OrderButtonDestination =
    primaryOrderButton?.destination ?? 'loop_pesanan';

  // Priority for style attributes:
  // 1) Pusat Atur Pesanan per-item/group style (primaryItemStyle) -> ALWAYS reflects edits in Pusat Atur Pesanan
  // 2) Block-level inspector override (cfg.primaryLabel / primaryOverride)
  // 3) Pusat Atur Pesanan global default (centerDefault) -> orderButton label -> legacy/theme fallback
  const primaryLabel =
    primaryItemStyle?.label?.trim() ||
    cfg.primaryLabel?.trim() ||
    primaryOverride?.label?.trim() ||
    centerDefault.label ||
    primaryOrderButton?.label?.trim() ||
    options?.legacyPrimaryLabel?.trim() ||
    trackDefaults.label;

  const primaryBg =
    primaryItemStyle?.bgColor?.trim() ||
    primaryOverride?.bgColor?.trim() ||
    centerDefault.bgColor ||
    options?.defaultPrimaryBg ||
    '#059669';
  const primaryText =
    primaryItemStyle?.textColor?.trim() ||
    primaryOverride?.textColor?.trim() ||
    (!primaryItemStyle?.bgColor?.trim() && !primaryOverride?.bgColor?.trim()
      ? centerDefault.textColor
      : resolveButtonContrastText(primaryBg, '#FFFFFF'));
  const primaryIconOnly =
    primaryItemStyle?.iconOnly !== undefined
      ? Boolean(primaryItemStyle.iconOnly)
      : primaryOverride?.iconOnly !== undefined
      ? Boolean(primaryOverride.iconOnly)
      : Boolean(centerDefault.iconOnly);
  const rawPrimaryIcon: OrderButtonIconId =
    primaryItemStyle?.icon ??
    primaryOverride?.icon ??
    (primaryDest === 'direct_wa' ? 'message-circle' : centerDefault.icon);
  const primaryIcon: OrderButtonIconId =
    primaryIconOnly && rawPrimaryIcon === 'none'
      ? primaryDest === 'direct_wa'
        ? 'message-circle'
        : 'shopping-bag'
      : rawPrimaryIcon;
  const primaryIconColor =
    primaryItemStyle?.iconColor?.trim() ||
    primaryOverride?.iconColor?.trim() ||
    (primaryItemStyle?.textColor?.trim() || primaryOverride?.textColor?.trim()
      ? primaryText
      : !primaryItemStyle?.bgColor?.trim() && !primaryOverride?.bgColor?.trim() && centerDefault.iconColor
      ? centerDefault.iconColor
      : primaryText);
  const rawPrimaryPadX =
    primaryItemStyle?.paddingX ?? primaryOverride?.paddingX ?? centerDefault.paddingX;
  const rawPrimaryPadY =
    primaryItemStyle?.paddingY ?? primaryOverride?.paddingY ?? centerDefault.paddingY;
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
    primaryItemStyle?.buttonPosition ||
    cfg.buttonPosition ||
    centerDefault.buttonPosition ||
    c.cardPopoutCartPosition ||
    (block.type === 'showcase_card' && c.cardVariant === 'popout_product'
      ? 'bottom-left'
      : undefined);

  const rawExtraButtons =
    primaryItemStyle?.extraButtons && primaryItemStyle.extraButtons.length > 0
      ? primaryItemStyle.extraButtons
      : cfg.extraButtons && cfg.extraButtons.length > 0
      ? cfg.extraButtons
      : centerDefault.extraButtons && centerDefault.extraButtons.length > 0
      ? centerDefault.extraButtons
      : undefined;

  const extraButtons = resolveExtraActionButtonsList({
    rawExtraButtons,
    cartCheckout,
    itemKey,
    blockId: block.id,
    fallbackWaPhone: options?.fallbackWaPhone,
    defaultPaddingX: centerDefault.paddingX,
    defaultPaddingY: centerDefault.paddingY,
    fallbackIconOnly: primaryIconOnly,
  });

  const buttonsLayout: MultiButtonLayoutMode | undefined =
    primaryItemStyle?.buttonsLayout || cfg.buttonsLayout || centerDefault.buttonsLayout;

  // When explicit multi-button extraButtons (Tombol 2-4) are configured, suppress legacy secondary to prevent duplicate buttons
  const effectiveSecondaryEnabled = extraButtons.length > 0 ? false : secondaryEnabled;
  const hasEnabledExtra = extraButtons.some((b) => b.enabled);

  return {
    layout,
    buttonsLayout,
    buttonPosition: resolvedButtonPosition,
    isCardClickMode:
      isCardClickMode && primaryItemStyle?.enabled !== true && !hasEnabledExtra,
    hasVisibleButtons: primaryEnabled || effectiveSecondaryEnabled || hasEnabledExtra,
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
      enabled: effectiveSecondaryEnabled,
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
    extraButtons,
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
  enabled: boolean;
  linkedOrderBtn: OrderCanvasButton | null;
  destination: OrderButtonDestination;
  label: string;
  bgColor: string;
  textColor: string;
  iconColor: string;
  icon: OrderButtonIconId;
  iconOnly: boolean;
  buttonPosition?: CardButtonPosition;
  paddingX?: number;
  paddingY?: number;
  extraButtons: ResolvedExtraCardActionSpec[];
  buttonsLayout?: MultiButtonLayoutMode;
  hasAnyVisibleButton: boolean;
  hasCustomItemStyle: boolean;
}

/**
 * Resolves unified Pengaturan Keranjang / Pusat Atur Pesanan button styling & order type
 * for standalone Alat button blocks (`cart_button`, `button`, `consult_button`, `universalCart`, `training_catalog`).
 * Priority: itemButtonStyleMap[itemKey|blockId] -> defaultOrderButtonStyle (when explicitly set) -> block fallback -> theme fallback.
 */
export function resolveStandaloneToolButtonStyle(params: {
  blockId: string;
  itemId?: string;
  blockOrderButtonId?: string;
  cartCheckout?: GlobalCartCheckoutConfig;
  theme?: PageTheme;
  fallbackLabel?: string;
  fallbackBg?: string;
  fallbackTextColor?: string;
  fallbackIcon?: OrderButtonIconId;
  preferBlockBgOverCenter?: boolean;
  blockExtraButtons?: ExtraActionButtonConfig[];
  blockButtonsLayout?: MultiButtonLayoutMode;
  fallbackWaPhone?: string;
}): ResolvedToolCartButtonStyle {
  const {
    blockId,
    itemId,
    blockOrderButtonId,
    cartCheckout,
    theme,
    fallbackLabel,
    fallbackBg,
    fallbackTextColor,
    fallbackIcon,
    preferBlockBgOverCenter = false,
    blockExtraButtons,
    blockButtonsLayout,
    fallbackWaPhone,
  } = params;

  const lookupKey = itemId ? `${blockId}::${itemId}` : blockId;
  const linkedOrderBtn = resolveItemOrderButton(cartCheckout, lookupKey, blockOrderButtonId);
  const destination: OrderButtonDestination = linkedOrderBtn?.destination ?? 'loop_pesanan';
  const centerDef = resolveCenterDefaultButtonStyle(cartCheckout, theme);
  const itemStyle = resolveItemButtonStyle(cartCheckout, lookupKey, blockId);
  const cleanBlockBg = fallbackBg?.trim() || '';

  const enabled =
    typeof itemStyle?.enabled === 'boolean'
      ? itemStyle.enabled
      : typeof centerDef.enabled === 'boolean'
      ? centerDef.enabled
      : true;

  // Explicit center default bgColor wins over legacy block accent when user configured default style in Pusat Atur Pesanan
  const bgColor =
    itemStyle?.bgColor?.trim() ||
    (centerDef.hasExplicitBg ? centerDef.bgColor : '') ||
    (preferBlockBgOverCenter && cleanBlockBg ? cleanBlockBg : '') ||
    centerDef.bgColor ||
    cleanBlockBg ||
    theme?.accentColor ||
    '#059669';

  const bgChangedFromCenter = Boolean(
    itemStyle?.bgColor?.trim() || (!centerDef.hasExplicitBg && preferBlockBgOverCenter && cleanBlockBg)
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

  const rawIcon: OrderButtonIconId =
    itemStyle?.icon ??
    (destination === 'direct_wa' && !cartCheckout?.defaultOrderButtonStyle?.icon
      ? 'message-circle'
      : centerDef.icon) ??
    fallbackIcon ??
    'shopping-bag';
  const iconOnly =
    itemStyle?.iconOnly !== undefined ? Boolean(itemStyle.iconOnly) : Boolean(centerDef.iconOnly);
  const icon: OrderButtonIconId =
    iconOnly && rawIcon === 'none'
      ? destination === 'direct_wa'
        ? 'message-circle'
        : fallbackIcon && fallbackIcon !== 'none'
        ? fallbackIcon
        : 'shopping-bag'
      : rawIcon;
  const label =
    itemStyle?.label?.trim() ||
    centerDef.label ||
    fallbackLabel?.trim() ||
    linkedOrderBtn?.label?.trim() ||
    'Order Sekarang';
  const paddingX = itemStyle?.paddingX ?? centerDef.paddingX;
  const paddingY = itemStyle?.paddingY ?? centerDef.paddingY;
  const buttonPosition = itemStyle?.buttonPosition ?? centerDef.buttonPosition;

  const rawExtraButtons =
    itemStyle?.extraButtons && itemStyle.extraButtons.length > 0
      ? itemStyle.extraButtons
      : blockExtraButtons && blockExtraButtons.length > 0
      ? blockExtraButtons
      : centerDef.extraButtons && centerDef.extraButtons.length > 0
      ? centerDef.extraButtons
      : undefined;

  const extraButtons = resolveExtraActionButtonsList({
    rawExtraButtons,
    cartCheckout,
    itemKey: lookupKey,
    blockId,
    fallbackWaPhone,
    defaultPaddingX: centerDef.paddingX,
    defaultPaddingY: centerDef.paddingY,
    fallbackIconOnly: iconOnly,
  });

  const buttonsLayout: MultiButtonLayoutMode | undefined =
    itemStyle?.buttonsLayout || blockButtonsLayout || centerDef.buttonsLayout;

  const hasAnyVisibleButton = enabled || extraButtons.some((b) => b.enabled);

  return {
    enabled,
    linkedOrderBtn,
    destination,
    label,
    bgColor,
    textColor,
    iconColor,
    icon,
    iconOnly,
    buttonPosition,
    paddingX,
    paddingY,
    extraButtons,
    buttonsLayout,
    hasAnyVisibleButton,
    hasCustomItemStyle: Boolean(itemStyle),
  };
}

/**
 * Produces a BlockContent patch that synchronizes legacy per-block cart visibility flags,
 * `cardActionButtons.primaryEnabled`, `cardActionButtons.layout` (exiting `card_click` when enabling),
 * and `hiddenSubLayers` so pre-update designs immediately respond to ON/OFF toggles from Pusat Atur Pesanan.
 */
export function syncBlockPrimaryVisibilityPatch(
  block: Pick<BuilderBlock, 'type' | 'content'>,
  enabled: boolean
): Partial<BlockContent> {
  const c = block.content ?? {};
  const primaryHiddenKey = getHiddenSubLayerIdForPrimary(block.type);
  const legacyHiddenAliases =
    block.type === 'floating_product_studio'
      ? ['studio_cta', 'fps_cart']
      : block.type === 'interactive_box_showcase'
      ? ['ibs_cta', 'ibs_cart']
      : primaryHiddenKey
      ? [primaryHiddenKey]
      : [];
  const currentHidden = Array.isArray(c.hiddenSubLayers) ? c.hiddenSubLayers : [];
  const nextHidden = primaryHiddenKey
    ? enabled
      ? currentHidden.filter((k) => !legacyHiddenAliases.includes(k))
      : currentHidden.includes(primaryHiddenKey)
      ? currentHidden
      : [...currentHidden, primaryHiddenKey]
    : currentHidden;

  const nextCab: CardActionButtonsConfig = {
    ...(c.cardActionButtons ?? {}),
    primaryEnabled: enabled,
    ...(enabled && c.cardActionButtons?.layout === 'card_click' ? { layout: 'full' } : {}),
  };

  const patch: Partial<BlockContent> = {
    cardActionButtons: nextCab,
    ...(primaryHiddenKey ? { hiddenSubLayers: nextHidden } : {}),
  };

  switch (block.type) {
    case 'floating_product_studio':
      patch.studioShowCartButton = enabled;
      break;
    case 'interactive_box_showcase':
      patch.boxShowcaseShowCartButton = enabled;
      break;
    case 'product_box_reveal':
      patch.boxRevealShowCartButton = enabled;
      if (enabled) patch.boxRevealFloatingCartEnabled = true;
      break;
    case 'culinary_spin_slider':
      patch.culinaryShowCartButton = enabled;
      break;
    case 'fnb_hero_slider':
      patch.fnbSliderEnableCart = enabled;
      break;
    case 'orbit_menu_showcase':
      patch.orbitMenuShowCartButton = enabled;
      if (enabled) patch.orbitMenuFloatingCartEnabled = true;
      break;
    case 'mix_rasa':
      patch.mixRasaFloatingCartEnabled = enabled;
      break;
    case 'slide_mix_rasa':
      patch.slideMixFloatingCartEnabled = enabled;
      break;
    case 'catalog':
      patch.catalogCartEnabled = enabled;
      break;
    case 'showcase_card':
      patch.cardEnableCart = enabled;
      break;
    default:
      break;
  }

  return patch;
}

/**
 * Resolves whether a given orderable item (card item OR standalone tool) currently has its
 * primary order button visible, accounting for Pusat Atur Pesanan overrides AND legacy pre-update flags.
 */
export function resolveOrderableItemButtonVisible(
  block: Pick<BuilderBlock, 'id' | 'type' | 'content'> | undefined,
  itemKey: string,
  cartCheckout: GlobalCartCheckoutConfig | undefined,
  theme?: PageTheme
): boolean {
  const itemId = itemKey.includes('::') ? itemKey.split('::').slice(1).join('::') : undefined;
  if (!block) {
    const st = resolveItemButtonStyle(cartCheckout, itemKey);
    if (typeof st?.enabled === 'boolean') return st.enabled;
    return cartCheckout?.defaultOrderButtonStyle?.enabled !== false;
  }
  if (
    block.type === 'cart_button' ||
    block.type === 'consult_button' ||
    block.type === 'button' ||
    block.type === 'training_catalog' ||
    Boolean(block.content?.universalCartEnabled)
  ) {
    return resolveStandaloneToolButtonStyle({
      blockId: block.id,
      itemId,
      blockOrderButtonId: block.content?.actionOrderButtonId || block.content?.cardActionButtons?.orderButtonId,
      cartCheckout,
      theme,
      blockExtraButtons: block.content?.cardActionButtons?.extraButtons,
      blockButtonsLayout: block.content?.cardActionButtons?.buttonsLayout,
    }).hasAnyVisibleButton;
  }
  const resolved = resolveUnifiedCardButtons({
    blockType: block.type,
    blockId: block.id,
    content: block.content,
    cartCheckout,
    theme,
    itemId,
  });
  return resolved.primary.enabled || resolved.extraButtons.some((b) => b.enabled);
}

/**
 * Checks whether a product block has at least one visible primary order button
 * across all its items (used by exporter catalog config collector & floating cart checks).
 */
export function isBlockAnyOrderButtonEnabled(
  block: BuilderBlock,
  cartCheckout?: GlobalCartCheckoutConfig,
  theme?: PageTheme
): boolean {
  const c = block.content ?? {};
  const extractIds = (): string[] => {
    switch (block.type) {
      case 'floating_product_studio':
        return (c.floatingStudioItems ?? []).map((it) => it.id);
      case 'interactive_box_showcase':
        return (c.boxShowcaseItems ?? []).map((it) => it.id);
      case 'product_box_reveal':
        return (c.boxRevealItems ?? []).map((it) => it.id);
      case 'culinary_spin_slider':
        return (c.culinarySpinItems ?? []).map((it) => it.id);
      case 'fnb_hero_slider':
        return (c.fnbSliderItems ?? []).map((it) => it.id);
      case 'orbit_menu_showcase':
        return (c.orbitMenuItems ?? []).map((it) => it.id);
      case 'mix_rasa':
        return (c.mixRasaFlavors ?? []).map((it) => it.id);
      case 'slide_mix_rasa':
        return (c.slideMixFlavors ?? []).map((it) => it.id);
      case 'catalog':
        return (c.catalogItems ?? []).map((it) => it.id);
      case 'fnb_catalog':
        return (c.fnbItems ?? []).map((it) => it.id);
      case 'training_catalog':
        return (c.trainingPrograms ?? []).map((it) => it.id);
      default:
        return [];
    }
  };
  const ids = extractIds();
  if (ids.length === 0) {
    return resolveOrderableItemButtonVisible(block, block.id, cartCheckout, theme);
  }
  return ids.some((id) =>
    resolveOrderableItemButtonVisible(block, `${block.id}::${id}`, cartCheckout, theme)
  );
}

