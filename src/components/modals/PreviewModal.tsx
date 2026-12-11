import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BarChart3,
  Check,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  Globe,
  Heart,
  MessageCircle,
  Minus,
  PanelBottomOpen,
  Plus,
  Shapes,
  ShoppingBag,
  ShoppingCart,
  Star,
  StickyNote,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import {
  BottomNavbarItem,
  BuilderBlock,
  BuilderProject,
  CatalogItem,
  CategoryJumpItem,
  FnbHeroSlideItem,
  FnbMenuItem,
  InteractiveBoxItem,
  MenuIconSheetPosition,
  OrbitMenuItem,
  ProductBoxRevealItem,
} from '../../types/builder';
import { resolveBottomNavbar, resolveNavbarMetrics } from '../../data/presets';
import { AnimatedCardWrapper3D } from '../AnimatedCardWrapper3D';
import { CurvedNotchNavbar } from '../CurvedNotchNavbar';
import { SlideIndicator } from '../SlideIndicator';
import { StackedCardDeck3D } from '../StackedCardDeck3D';
import { generateProjectHtml, resolveBlockTextColor, shadowToCss } from '../../utils/htmlExporter';
import { SOCIAL_PLATFORMS, resolveSocialMetrics } from '../../utils/socialIcons';
import { resolveButtonIcon, sanitizeIconUrl } from '../../utils/buttonIcons';
import {
  CartEntry,
  CatalogShippingOptionConfig,
  CheckoutWhatsappOrderGroup,
  CustomerOrderInfo,
  DEFAULT_SHIPPING_NOTE,
  ShippingMethodId,
  buildWhatsappOrderMessage,
  buildWhatsappOrderUrl,
  collectCartPickupNotes,
  createCartEntry,
  formatRupiah,
  hasConfiguredWhatsappNumber,
  isPhysicalProductType,
  normalizeWhatsappNumber,
  parseVariants,
  resolveCartButtonMetrics,
  resolveCatalogCustomerFields,
  resolveCatalogShippingOptions,
  resolveShippingOptionChecklistItems,
  resolveShippingOptionNotes,
  validateCheckoutSubmission,
} from '../../utils/cartHelpers';
import {
  BuyerCourierSelection,
  formatCourierSelectionWaLines,
  formatRpCourier,
  getBillingModeMeta,
  resolveCourierEstimatorConfig,
} from '../../utils/courierEstimator';
import { BuyerCourierEstimatorWidget } from '../CourierMapComponents';
import { sanitizeExternalUrl } from '../../utils/urlHelpers';
import { DevicePreset } from '../../utils/devicePresets';
import { FlowScreenId } from '../../types/builder';
import {
  BuyerTransactionSession,
  clearTransactionSession,
  generateOrderCode,
  getSplashSeenSessionKey,
  loadTransactionSession,
  resolveProductDetailConfig,
  resolveProjectFlowConfig,
  saveTransactionSession,
  shouldSkipSplashForLiveVisit,
} from '../../utils/flowConfig';
import {
  FlowPaymentConfirmScreen,
  FlowPaymentMethodScreen,
  FlowPaymentSuccessScreen,
  FlowPendingTransactionBanner,
  FlowSplashOverlay,
} from '../FlowRuntimeScreens';
import { trackAnalyticsEvent } from '../../utils/analyticsClient';
import {
  extractBlockSearchText,
  filterBlockCardsForCategory,
  findCategoryJumpTarget,
  isShowAllCategoryButton,
  isStructuralCategoryBlock,
  matchesCategoryFilter,
} from '../../utils/categoryMatching';
import {
  extractWhatsappPhoneFromUrl,
  isWhatsappHref,
  resolveProjectAds,
  resolveProjectPublishing,
} from '../../utils/publishingHelpers';
import { resolveCssFontFamily } from '../../utils/fontHelpers';
import { buildLinearGradientCss, resolveBackgroundInlineProps } from '../../utils/gradientHelpers';
import {
  VIEWPORT_PRESET_HEIGHTS,
  VIEWPORT_PRESET_WIDTHS,
  resolveEffectiveBlockStyle,
  resolveViewportBreakpoint,
} from '../../utils/responsiveStyle';
import {
  DynamicFormValues,
  isDynamicFormFieldVisible,
  resolveFieldRequiredRule,
  validateDynamicForm,
  validateDynamicFormField,
} from '../../utils/formValidation';
import { hydrateDefaultFormFields } from '../inspector/DynamicFormBuilderEditor';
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
} from '../../utils/unifiedBlockCard';
import { ButtonGlyph } from '../ButtonIcon';
import { CleanVideoEmbed } from '../CleanVideoEmbed';
import { DeviceViewportSelector } from '../DeviceViewportSelector';
import {
  CategoryJumpTabs,
  FnbCatalogCard,
  FnbFloatingCartCapsule,
  type FloatingOrderTypeSummaryItem,
  HeroProfileCard,
} from '../DynamicBlocks';
import { CulinarySpinSlider } from '../CulinarySpinSlider';
import { FloatingProductStudio } from '../FloatingProductStudio';
import { InteractiveBoxShowcase } from '../InteractiveBoxShowcase';
import { ProductBoxReveal } from '../ProductBoxReveal';
import { MixRasaConfigurator, MixRasaCartPayload } from '../MixRasaConfigurator';
import { SlideMixRasaBlock } from '../SlideMixRasaBlock';
import { OrbitMenuShowcase } from '../OrbitMenuShowcase';
import { FnbHeroSlider } from '../FnbHeroSlider';
import { MapsPlaceCard } from '../MapsPlaceCard';
import { PhotoCarousel } from '../PhotoCarousel';
import { SocialFeedCard } from '../SocialFeedCard';
import { SocialFollowerList } from '../SocialFollowerList';
import { SocialGlyph } from '../SocialIcon';
import { ShowcaseCardView } from '../ShowcaseCardView';
import { TrainingCatalogCard } from '../TrainingCatalogCard';
import {
  CombinedFloatingCapsule,
  CombinedFullPageView,
  ConsultButtonCard,
  ConsultFloatingCapsule,
  ConsultFullPageView,
  resolveProjectFloatingConsultConfig,
} from '../ConsultFloatingWidget';
import {
  buildAdminCtaWhatsappUrl,
  buildLineClampStyle,
  isTopFloatingCartPosition,
  resolveBlockAction,
  resolveProjectFloatingCartConfig,
  resolveUniversalCartMeta,
  supportsUniversalCart,
} from '../../utils/universalLayerHelpers';
import { resolveWhatsappCenter } from '../../utils/whatsappBuilder';
import { OrderButtonIcon } from '../OrderButtonIcon';
import { StandaloneToolActionBar, UnifiedCardActionBar } from '../UnifiedCardActionBar';
import {
  isProductBlockType,
  resolveProductElementData,
  resolveProductElementsVisibility,
  resolveProductTypography,
} from '../../utils/productElements';
import {
  ProductMetaSupplement,
  ProductWishlistIconOverlay,
} from '../ProductMetaSupplement';
import {
  buildDirectWaOrderMessage,
  resolveCenterDefaultButtonStyle,
  resolveStandaloneToolButtonStyle,
  resolveUnifiedCardButtons,
  type CardActionItemPayload,
  type ResolvedExtraCardActionSpec,
  type ResolvedUnifiedCardButtons,
} from '../../utils/cardActionResolver';
import {
  CUSTOMER_INFO_CARD_KEY,
  extractOrderableCanvasItems,
  formatOrderButtonWaMessage,
  parseOrderTypeCardKey,
  resolveBlockOrderButton,
  resolveButtonContrastText,
  resolveCheckoutCardOrder,
  resolveCheckoutTrack,
  resolveEffectiveProductNotes,
  resolveEffectiveProductStocks,
  resolveGlobalCartCheckout,
  resolveGlobalCombinedCenter,
  resolveGlobalConsultCenter,
  resolveCartWhatsappRouting,
  resolveItemButtonStyle,
  resolveItemOrderButton,
  resolveItemWaContact,
  resolveOrderCanvasButtons,
  resolveOrderTypeCheckoutConfig,
  resolvePrimaryOrderWaContact,
  resolveTrackPrimaryButtonDefaults,
} from '../../utils/cartCheckoutCenter';
import {
  isSubLayerDeleted,
  isSubLayerHidden,
  resolveShowcaseCardUnifiedOrder,
} from '../../utils/layerStructure';
import { blockHasPopoutVisual, resolveImagePopoutMetrics } from '../../utils/popoutHelpers';
import { getBlockPrimaryItems, MULTI_ITEM_CONTENT_KEYS } from '../../utils/treeHelpers';
import {
  analyzeWhatsappMessageMetrics,
  formatCurrentWaTime,
  renderWhatsappFormattedText,
} from '../../utils/whatsappFormatRenderer';
import type { BuilderSubPage } from '../../types/builder';
import {
  deepScanTopEdgeColor,
  resolveTopSurfaceHexFromBlockConfig,
  sampleTopEdgePhotoColor,
} from '../../utils/mobileBrowserChrome';

type PreviewSubPage =
  | { type: 'home' }
  | { type: 'detail'; blockId: string; itemId: string }
  | { type: 'cart'; blockId?: string }
  | { type: 'payment_method' }
  | { type: 'payment_confirm' }
  | { type: 'payment_success' }
  | { type: 'consult'; block?: BuilderBlock | null }
  | { type: 'combined'; focus?: 'belanja' | 'konsultasi' }
  | { type: 'business_profile'; blockId?: string };

function findBlockById(
  blocks: BuilderBlock[],
  id: string,
  navItems?: BottomNavbarItem[],
  pages?: BuilderSubPage[]
): BuilderBlock | null {
  for (const blk of blocks) {
    if (blk.id === id) return blk;
    if (blk.children?.length) {
      const found = findBlockById(blk.children, id);
      if (found) return found;
    }
    if (blk.content.actionSheetBlocks?.length) {
      const found = findBlockById(blk.content.actionSheetBlocks, id);
      if (found) return found;
    }
    if (blk.content.cardFooterBlocks?.length) {
      const found = findBlockById(blk.content.cardFooterBlocks, id);
      if (found) return found;
    }
    if (blk.content.topSlotBlocks?.length) {
      const found = findBlockById(blk.content.topSlotBlocks, id);
      if (found) return found;
    }
    for (const key of MULTI_ITEM_CONTENT_KEYS) {
      const arr = blk.content[key] as Array<{ extraBlocks?: BuilderBlock[] }> | undefined;
      if (!Array.isArray(arr)) continue;
      for (const item of arr) {
        if (item.extraBlocks?.length) {
          const found = findBlockById(item.extraBlocks, id);
          if (found) return found;
        }
      }
    }
  }
  if (navItems?.length) {
    for (const item of navItems) {
      const found = findBlockById(item.children, id);
      if (found) return found;
    }
  }
  if (pages?.length) {
    for (const pg of pages) {
      const found = findBlockById(pg.blocks, id);
      if (found) return found;
    }
  }
  return null;
}

function findFirstCatalogBlock(
  blocks: BuilderBlock[],
  navItems?: BottomNavbarItem[],
  pages?: BuilderSubPage[]
): BuilderBlock | null {
  for (const blk of blocks) {
    if (
      (blk.type === 'catalog' && blk.content.catalogCartEnabled !== false) ||
      blk.type === 'fnb_catalog' ||
      (blk.type === 'fnb_hero_slider' && blk.content.fnbSliderEnableCart !== false) ||
      (blk.type === 'culinary_spin_slider' && blk.content.culinaryShowCartButton !== false) ||
      (blk.type === 'floating_product_studio' && blk.content.studioShowCartButton !== false) ||
      (blk.type === 'interactive_box_showcase' && blk.content.boxShowcaseShowCartButton !== false) ||
      (blk.type === 'product_box_reveal' && blk.content.boxRevealShowCartButton !== false) ||
      blk.type === 'mix_rasa' ||
      blk.type === 'slide_mix_rasa' ||
      (blk.type === 'orbit_menu_showcase' && blk.content.orbitMenuShowCartButton !== false) ||
      blk.type === 'cart_button' ||
      (blk.type === 'showcase_card' &&
        (blk.content.cardVariant === 'store_card' ||
          blk.content.cardVariant === 'popout_product') &&
        Boolean(blk.content.cardEnableCart)) ||
      (supportsUniversalCart(blk.type) && Boolean(blk.content.universalCartEnabled)) ||
      resolveBlockAction(blk).type === 'cart'
    ) {
      return blk;
    }
    if (blk.children?.length) {
      const found = findFirstCatalogBlock(blk.children);
      if (found) return found;
    }
    if (blk.content.actionSheetBlocks?.length) {
      const found = findFirstCatalogBlock(blk.content.actionSheetBlocks);
      if (found) return found;
    }
    if (blk.content.cardFooterBlocks?.length) {
      const found = findFirstCatalogBlock(blk.content.cardFooterBlocks);
      if (found) return found;
    }
    if (blk.content.topSlotBlocks?.length) {
      const found = findFirstCatalogBlock(blk.content.topSlotBlocks);
      if (found) return found;
    }
    for (const key of MULTI_ITEM_CONTENT_KEYS) {
      const arr = blk.content[key] as Array<{ extraBlocks?: BuilderBlock[] }> | undefined;
      if (!Array.isArray(arr)) continue;
      for (const item of arr) {
        if (item.extraBlocks?.length) {
          const found = findFirstCatalogBlock(item.extraBlocks);
          if (found) return found;
        }
      }
    }
  }
  if (navItems?.length) {
    for (const item of navItems) {
      const found = findFirstCatalogBlock(item.children);
      if (found) return found;
    }
  }
  if (pages?.length) {
    for (const pg of pages) {
      const found = findFirstCatalogBlock(pg.blocks);
      if (found) return found;
    }
  }
  return null;
}

function resolveBlockCartMeta(
  blk: BuilderBlock | null | undefined,
  fallbackTitle: string
): { phone?: string; storeName: string; intro?: string } {
  const c = blk?.content;
  if (!blk || !c) {
    return { phone: undefined, storeName: fallbackTitle, intro: undefined };
  }
  if (blk.type === 'fnb_hero_slider') {
    return {
      phone: c.fnbSliderWhatsappNumber?.trim() || c.catalogWhatsappNumber?.trim() || undefined,
      storeName: c.fnbSliderStoreName?.trim() || fallbackTitle,
      intro: c.catalogWhatsappIntro,
    };
  }
  if (blk.type === 'culinary_spin_slider') {
    return {
      phone: c.culinaryWhatsappNumber?.trim() || c.catalogWhatsappNumber?.trim() || undefined,
      storeName: c.culinaryStoreName?.trim() || fallbackTitle,
      intro: c.catalogWhatsappIntro,
    };
  }
  if (blk.type === 'floating_product_studio') {
    return {
      phone: c.studioWhatsappNumber?.trim() || c.catalogWhatsappNumber?.trim() || undefined,
      storeName: c.studioStoreName?.trim() || fallbackTitle,
      intro: c.catalogWhatsappIntro,
    };
  }
  if (blk.type === 'interactive_box_showcase') {
    return {
      phone: c.boxShowcaseWhatsappNumber?.trim() || c.catalogWhatsappNumber?.trim() || undefined,
      storeName: c.boxShowcaseStoreName?.trim() || fallbackTitle,
      intro: c.catalogWhatsappIntro,
    };
  }
  if (blk.type === 'product_box_reveal') {
    return {
      phone: c.boxRevealWhatsappNumber?.trim() || c.catalogWhatsappNumber?.trim() || undefined,
      storeName: c.boxRevealStoreName?.trim() || fallbackTitle,
      intro: c.catalogWhatsappIntro,
    };
  }
  if (blk.type === 'mix_rasa') {
    return {
      phone: c.mixRasaWaNumber?.trim() || c.catalogWhatsappNumber?.trim() || undefined,
      storeName: c.mixRasaStoreName?.trim() || fallbackTitle,
      intro: c.mixRasaWaIntro || c.catalogWhatsappIntro,
    };
  }
  if (blk.type === 'slide_mix_rasa') {
    return {
      phone: c.slideMixWaNumber?.trim() || c.catalogWhatsappNumber?.trim() || undefined,
      storeName: c.slideMixStoreName?.trim() || fallbackTitle,
      intro: c.slideMixWaIntro || c.catalogWhatsappIntro,
    };
  }
  if (blk.type === 'orbit_menu_showcase') {
    return {
      phone: c.orbitMenuWhatsappNumber?.trim() || c.catalogWhatsappNumber?.trim() || undefined,
      storeName: c.orbitMenuStoreName?.trim() || fallbackTitle,
      intro: c.catalogWhatsappIntro,
    };
  }
  if (blk.type === 'cart_button') {
    return {
      phone: c.cartWhatsappNumber?.trim() || c.catalogWhatsappNumber?.trim() || undefined,
      storeName: c.cartStoreName?.trim() || fallbackTitle,
      intro: c.catalogWhatsappIntro,
    };
  }
  if (blk.type === 'showcase_card') {
    return {
      phone:
        c.cardWhatsappNumber?.trim() ||
        c.universalCartWhatsappNumber?.trim() ||
        c.catalogWhatsappNumber?.trim() ||
        undefined,
      storeName:
        c.cardHeaderTitle?.trim() ||
        c.universalCartStoreName?.trim() ||
        c.catalogStoreName?.trim() ||
        fallbackTitle,
      intro: c.catalogWhatsappIntro,
    };
  }
  return {
    phone:
      c.catalogWhatsappNumber?.trim() ||
      c.universalCartWhatsappNumber?.trim() ||
      c.cartWhatsappNumber?.trim() ||
      c.cardWhatsappNumber?.trim() ||
      undefined,
    storeName:
      c.catalogStoreName?.trim() ||
      c.universalCartStoreName?.trim() ||
      c.cartStoreName?.trim() ||
      fallbackTitle,
    intro: c.catalogWhatsappIntro,
  };
}



export type PageRuntimeMode = 'preview' | 'item_preview' | 'embedded_preview' | 'live';

export interface PreviewChromeColors {
  topBg: string;
  bottomBg: string;
  scrolledPastHero?: boolean;
}

export interface PreviewNavigationSnapshot {
  canGoBack: boolean;
  pageLabel: string;
  cartCount: number;
  hasCartFeature: boolean;
}

export interface PageRuntimeRendererProps {
  projectId: string;
  project: BuilderProject;
  mode?: PageRuntimeMode;
  onClose?: () => void;
  viewportWidth?: number;
  viewportHeight?: number;
  /** Top status bar overlay height (px) when phone frame floats status bar seamlessly over hero */
  topSafeInsetPx?: number;
  /** Hide desktop scrollbar gutter */
  mobileTouchScroll?: boolean;
  browserBackNonce?: number;
  browserHomeNonce?: number;
  openCartNonce?: number;
  onChromeColorsChange?: (colors: PreviewChromeColors) => void;
  onNavigationStateChange?: (snapshot: PreviewNavigationSnapshot) => void;
  alwaysShowFloatingPreview?: boolean;
  previewFloatingCapsuleOverride?: {
    count: number;
    totalAmount: number;
    orderTypeSummary: FloatingOrderTypeSummaryItem[];
  };
  /** Optional initial sub-page ID for multi-screen Flow Board rendering */
  initialSubPageId?: string | null;
  /** Optional Flow screen lock/jump for Flow Board & Editor iOS/Android interactive preview */
  previewFlowScreen?: FlowScreenId | null;
  /** Increment to replay Splash Screen transition in iOS/Android/Preview */
  replaySplashNonce?: number;
}

export function PageRuntimeRenderer({
  projectId,
  project,
  mode = 'preview',
  onClose,
  viewportWidth,
  viewportHeight,
  topSafeInsetPx = 0,
  mobileTouchScroll = false,
  browserBackNonce = 0,
  browserHomeNonce = 0,
  openCartNonce = 0,
  onChromeColorsChange,
  onNavigationStateChange,
  alwaysShowFloatingPreview = false,
  previewFloatingCapsuleOverride,
  initialSubPageId = null,
  previewFlowScreen = null,
  replaySplashNonce = 0,
}: PageRuntimeRendererProps) {
  const isLive = mode === 'live';
  const isItemPreview = mode === 'item_preview';
  const isEmbeddedPreview = mode === 'embedded_preview';
  const isPreviewModal = mode === 'preview' || isEmbeddedPreview;
  const overlayPos = isLive ? 'fixed' : 'absolute';
  const flowConfig = useMemo(() => resolveProjectFlowConfig(project), [project]);
  const [activeTxSession, setActiveTxSession] = useState<BuyerTransactionSession | null>(() => {
    if (!isLive) return null;
    return loadTransactionSession(projectId);
  });
  const [selectedFlowPaymentId, setSelectedFlowPaymentId] = useState<string>(() => {
    const enabled = flowConfig.paymentMethods.filter((m) => m.enabled);
    return enabled[0]?.id || flowConfig.paymentMethods[0]?.id || 'pay_bank_bca';
  });
  const [splashVisible, setSplashVisible] = useState<boolean>(() => {
    if (previewFlowScreen === 'splash') return true;
    if (previewFlowScreen) return false;
    if (!flowConfig.splash.enabled) return false;
    if (isLive) {
      return !shouldSkipSplashForLiveVisit(projectId, flowConfig.splash);
    }
    return false;
  });
  const [splashFading, setSplashFading] = useState(false);
  const [submittedForms, setSubmittedForms] = useState<Record<string, boolean>>({});
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('mobile-440');
  const [previewSize, setPreviewSize] = useState<{ width: number; height: number }>(() => {
    if (isLive && typeof window !== 'undefined') {
      return { width: window.innerWidth, height: window.innerHeight };
    }
    if (isEmbeddedPreview && viewportWidth) {
      return { width: viewportWidth, height: viewportHeight ?? 852 };
    }
    if (isItemPreview && viewportWidth) {
      return { width: viewportWidth, height: 640 };
    }
    return { width: 440, height: 844 };
  });
  const [rotated, setRotated] = useState(false);
  const [customDevices, setCustomDevices] = useState<DevicePreset[]>([]);
  const [openToggles, setOpenToggles] = useState<Record<string, boolean>>({});
  const [peLikedMap, setPeLikedMap] = useState<Record<string, boolean>>({});
  const [peVariantMap, setPeVariantMap] = useState<Record<string, string>>({});
  const [peQtyMap, setPeQtyMap] = useState<Record<string, number>>({});
  const [activeSheetBlockId, setActiveSheetBlockId] = useState<string | null>(null);
  const [activeNavSheetId, setActiveNavSheetId] = useState<string | null>(null);
  const [activeCurvedNavId, setActiveCurvedNavId] = useState<string | null>(null);
  const [sheetEntered, setSheetEntered] = useState(false);
  const [subPage, setSubPage] = useState<PreviewSubPage>(() => {
    if (previewFlowScreen === 'product_detail') {
      return { type: 'detail', blockId: '__flow_preview__', itemId: '__flow_preview__' };
    }
    if (previewFlowScreen === 'checkout') return { type: 'cart' };
    if (previewFlowScreen === 'payment_method') return { type: 'payment_method' };
    if (previewFlowScreen === 'payment_confirm') return { type: 'payment_confirm' };
    if (previewFlowScreen === 'payment_success') return { type: 'payment_success' };
    if (isLive) {
      const savedTx = loadTransactionSession(projectId);
      if (savedTx && (savedTx.step === 'payment_method' || savedTx.step === 'payment_confirm')) {
        return { type: savedTx.step };
      }
    }
    return { type: 'home' };
  });
  const [pageHistory, setPageHistory] = useState<string[]>(() =>
    initialSubPageId ? ['home', initialSubPageId] : ['home']
  );
  const cartStorageKey = `idea_cart_v1_${projectId || 'default'}`;
  const [activeItemIdByBlockId, setActiveItemIdByBlockId] = useState<Record<string, string>>({});
  const buildFlowSampleCart = (): CartEntry[] => {
    const orderables = extractOrderableCanvasItems(project);
    const resolvedGlobal = resolveGlobalCartCheckout(project);
    const firstOrderBtn =
      (resolvedGlobal.orderButtons ?? []).find((b) => b.enabled !== false) ??
      resolvedGlobal.orderButtons?.[0];
    if (orderables.length > 0) {
      return orderables.slice(0, 2).map((entry, idx) => {
        const parsedDigits = parseInt((entry.price || '').replace(/[^\d]/g, ''), 10);
        const unitPrice = Number.isFinite(parsedDigits) && parsedDigits > 0 ? parsedDigits : 35000;
        const resolvedBtn =
          resolveItemOrderButton(resolvedGlobal, entry.key, entry.blockOrderButtonId) ??
          firstOrderBtn;
        return {
          key: `flow_sample_${entry.key}_${idx}`,
          blockId: entry.blockId,
          itemId: entry.itemId || entry.blockId,
          title: entry.title || 'Produk Unggulan',
          variant: '',
          priceText: entry.price || formatRupiah(unitPrice),
          unitPrice,
          image: entry.image || '',
          qty: 1,
          productType: 'physical',
          orderButtonId: resolvedBtn?.id,
          orderButtonLabel: resolvedBtn?.label || 'Order Sekarang',
        };
      });
    }
    return [
      {
        key: 'flow_sample_default_1',
        blockId: project.blocks[0]?.id || 'sample_blk',
        itemId: 'sample_item_1',
        title: 'Paket Favorit',
        variant: 'Reguler',
        priceText: 'Rp 45.000',
        unitPrice: 45000,
        image: '',
        qty: 1,
        productType: 'physical',
        orderButtonId: firstOrderBtn?.id,
        orderButtonLabel: firstOrderBtn?.label || 'Order Sekarang',
      },
      {
        key: 'flow_sample_default_2',
        blockId: project.blocks[0]?.id || 'sample_blk',
        itemId: 'sample_item_2',
        title: 'Menu Spesial',
        variant: '',
        priceText: 'Rp 20.000',
        unitPrice: 20000,
        image: '',
        qty: 1,
        productType: 'physical',
        orderButtonId: firstOrderBtn?.id,
        orderButtonLabel: firstOrderBtn?.label || 'Order Sekarang',
      },
    ];
  };

  const [cart, setCart] = useState<CartEntry[]>(() => {
    if (previewFlowScreen === 'checkout') {
      return buildFlowSampleCart();
    }
    if (!isLive || typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(cartStorageKey);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [activeCategoryTabs, setActiveCategoryTabs] = useState<Record<string, string>>({});
  const [activePreviewCategoryFilter, setActivePreviewCategoryFilter] = useState<{
    tabBlockId: string;
    button: CategoryJumpItem;
  } | null>(null);
  const [detailVariant, setDetailVariant] = useState('');
  const [detailQty, setDetailQty] = useState(1);
  const [detailPhotoIdx, setDetailPhotoIdx] = useState(0);
  const [toastText, setToastText] = useState<string | null>(null);
  const [customer, setCustomer] = useState<CustomerOrderInfo>({
    name: '',
    phone: '',
    address: '',
    notes: '',
    shippingMethod: 'makan_ditempat',
    arrivalTime: '',
    guestCount: '',
    checklistConfirmed: false,
  });
  const [customFieldValues, setCustomFieldValues] = useState<Record<string, string>>({});
  const [checklistCheckedMap, setChecklistCheckedMap] = useState<Record<number, boolean>>({});
  const [cartItemNotes, setCartItemNotes] = useState<Record<string, string>>({});
  const [orderTypeShipState, setOrderTypeShipState] = useState<
    Record<
      string,
      {
        optionId?: string;
        arrivalTime?: string;
        guestCount?: string;
        checklistCheckedMap?: Record<number, boolean>;
      }
    >
  >({});
  const [shipPickerOpenByType, setShipPickerOpenByType] = useState<Record<string, boolean>>({});
  const [courierSelectionByType, setCourierSelectionByType] = useState<
    Record<string, BuyerCourierSelection | null>
  >({});
  const [formChecklistMap, setFormChecklistMap] = useState<Record<string, Record<number, boolean>>>({});
  const [formValuesMap, setFormValuesMap] = useState<Record<string, DynamicFormValues>>({});
  const [formFieldErrorsMap, setFormFieldErrorsMap] = useState<Record<string, Record<string, string>>>({});
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [cartCheckoutError, setCartCheckoutError] = useState<string>('');
  const [cartCopiedKey, setCartCopiedKey] = useState<string | null>(null);
  const [expandedWaPreviewKey, setExpandedWaPreviewKey] = useState<string | null>(null);
  const [cartOrderSent, setCartOrderSent] = useState<boolean>(false);

  useEffect(() => {
    if (!isLive || typeof window === 'undefined') return;
    try {
      if (cart.length === 0) {
        window.localStorage.removeItem(cartStorageKey);
      } else {
        window.localStorage.setItem(cartStorageKey, JSON.stringify(cart));
      }
    } catch {
      // Ignore storage quota or private mode restrictions
    }
  }, [cart, isLive, cartStorageKey]);
  const scrollBodyRef = useRef<HTMLDivElement>(null);
  const [isScrolledPastHero, setIsScrolledPastHero] = useState(false);
  const sheetCloseTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const pub = useMemo(() => resolveProjectPublishing(project), [project]);
  const ads = useMemo(() => resolveProjectAds(project), [project]);
  const bottomNavbar = useMemo(() => resolveBottomNavbar(project), [project]);
  const enabledNavItems = useMemo(
    () => bottomNavbar.items.filter((it) => it.enabled !== false),
    [bottomNavbar.items]
  );

  // Sync Splash Screen lifecycle (Auto Next timer vs Tombol Next manual advance)
  useEffect(() => {
    if (previewFlowScreen === 'splash') {
      setSplashVisible(true);
      setSplashFading(false);
      return;
    }
    if (!splashVisible) return;
    if (flowConfig.splash.transitionMode === 'button') {
      return;
    }
    const duration = Math.max(500, Math.min(4000, flowConfig.splash.durationMs || 1200));
    const fadeTimer = window.setTimeout(() => setSplashFading(true), duration);
    const hideTimer = window.setTimeout(() => {
      setSplashVisible(false);
      setSplashFading(false);
      if (isLive && flowConfig.splash.oncePerSession) {
        try {
          window.sessionStorage.setItem(getSplashSeenSessionKey(projectId), '1');
        } catch {
          // ignore
        }
      }
    }, duration + 320);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, [
    splashVisible,
    previewFlowScreen,
    flowConfig.splash.transitionMode,
    flowConfig.splash.durationMs,
    flowConfig.splash.oncePerSession,
    isLive,
    projectId,
  ]);

  const lastReplaySplashRef = useRef(replaySplashNonce);
  useEffect(() => {
    if (replaySplashNonce === lastReplaySplashRef.current) return;
    lastReplaySplashRef.current = replaySplashNonce;
    setSplashFading(false);
    setSplashVisible(true);
  }, [replaySplashNonce]);

  // Sync external previewFlowScreen & initialSubPageId changes (Flow Board & Editor iOS/Android switcher)
  useEffect(() => {
    if (!previewFlowScreen) return;
    if (previewFlowScreen === 'splash') {
      setSubPage({ type: 'home' });
      setSplashVisible(true);
      setSplashFading(false);
      return;
    }
    setSplashVisible(false);
    setSplashFading(false);
    if (previewFlowScreen === 'product_detail') {
      setSubPage({ type: 'detail', blockId: '__flow_preview__', itemId: '__flow_preview__' });
    } else if (previewFlowScreen === 'checkout') {
      setCart((prev) => (prev.length > 0 ? prev : buildFlowSampleCart()));
      setSubPage({ type: 'cart' });
    } else if (previewFlowScreen === 'payment_method') {
      setSubPage({ type: 'payment_method' });
    } else if (previewFlowScreen === 'payment_confirm') {
      setSubPage({ type: 'payment_confirm' });
    } else if (previewFlowScreen === 'payment_success') {
      setSubPage({ type: 'payment_success' });
    } else {
      setSubPage({ type: 'home' });
    }
  }, [previewFlowScreen]);

  useEffect(() => {
    if (initialSubPageId) {
      setPageHistory(['home', initialSubPageId]);
    } else if (previewFlowScreen && previewFlowScreen !== 'subpages') {
      setPageHistory(['home']);
    }
  }, [initialSubPageId, previewFlowScreen]);

  const persistTxSession = (next: BuyerTransactionSession | null) => {
    setActiveTxSession(next);
    if (!isLive) return;
    if (next) {
      saveTransactionSession(projectId, next);
    } else {
      clearTransactionSession(projectId);
    }
  };

  useEffect(() => {
    return () => {
      if (sheetCloseTimerRef.current !== null) {
        window.clearTimeout(sheetCloseTimerRef.current);
      }
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if ((isItemPreview || isEmbeddedPreview) && viewportWidth) {
      const nextH = isEmbeddedPreview ? viewportHeight ?? 852 : 640;
      setPreviewSize((prev) =>
        prev.width === viewportWidth && prev.height === nextH
          ? prev
          : { width: viewportWidth, height: nextH }
      );
    }
  }, [isItemPreview, isEmbeddedPreview, viewportWidth, viewportHeight]);

  useEffect(() => {
    if (!isLive || typeof window === 'undefined') return;
    const syncViewport = () => {
      setPreviewSize({ width: window.innerWidth, height: window.innerHeight });
    };
    const syncScroll = () => {
      setPreviewScrollTop(window.scrollY || document.documentElement.scrollTop || 0);
    };
    syncViewport();
    syncScroll();
    window.addEventListener('resize', syncViewport);
    window.addEventListener('scroll', syncScroll, { passive: true });
    return () => {
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('scroll', syncScroll);
    };
  }, [isLive]);

  useEffect(() => {
    if (isItemPreview) return;
    void trackAnalyticsEvent({
      projectId,
      projectTitle: project.title,
      slug: pub.slug,
      eventType: 'page_view',
      channel: 'organic',
      isTest: !isLive,
    });
  }, [projectId, project.title, pub.slug, isItemPreview, isLive]);

  useEffect(() => {
    if (!activeSheetBlockId && !activeNavSheetId) {
      setSheetEntered(false);
      return;
    }
    const raf = requestAnimationFrame(() => setSheetEntered(true));
    return () => cancelAnimationFrame(raf);
  }, [activeSheetBlockId, activeNavSheetId]);

  const projectPages = project.pages ?? [];
  const currentCustomPageId = pageHistory[pageHistory.length - 1] ?? 'home';
  const currentCustomPage =
    currentCustomPageId !== 'home'
      ? projectPages.find((p) => p.id === currentCustomPageId) ?? null
      : null;

  useEffect(() => {
    setIsScrolledPastHero(false);
  }, [subPage.type, currentCustomPageId, topSafeInsetPx]);

  const openCustomPage = (targetPageId: string) => {
    const clean = (targetPageId || 'home').trim();
    closeBottomSheet();
    setSubPage({ type: 'home' });
    if (clean === 'home' || !flowConfig.screens.subpages) {
      setPageHistory(['home']);
    } else if (projectPages.some((p) => p.id === clean)) {
      setPageHistory((prev) =>
        prev[prev.length - 1] === clean ? prev : [...prev, clean]
      );
    }
    setTimeout(scrollToTop, 10);
  };

  const goBackPage = (explicitTarget?: string) => {
    closeBottomSheet();
    setSubPage({ type: 'home' });
    const target = (explicitTarget ?? '').trim();
    if (target === 'home') {
      setPageHistory(['home']);
      setTimeout(scrollToTop, 10);
      return;
    }
    if (target && projectPages.some((p) => p.id === target)) {
      setPageHistory((prev) => [...prev, target]);
      setTimeout(scrollToTop, 10);
      return;
    }
    setPageHistory((prev) => (prev.length > 1 ? prev.slice(0, -1) : ['home']));
    setTimeout(scrollToTop, 10);
  };

  const activeSheetBlock = useMemo(
    () =>
      activeSheetBlockId
        ? findBlockById(project.blocks, activeSheetBlockId, bottomNavbar.items, projectPages)
        : null,
    [activeSheetBlockId, project.blocks, bottomNavbar.items, projectPages]
  );

  const activeNavSheetItem = useMemo(
    () =>
      activeNavSheetId
        ? bottomNavbar.items.find((it) => it.id === activeNavSheetId) ?? null
        : null,
    [activeNavSheetId, bottomNavbar.items]
  );

  const [rowActiveDots, setRowActiveDots] = useState<Record<string, number>>({});
  const rowTrackRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const activeSheetContent: {
    title: string;
    children: BuilderBlock[];
    position: MenuIconSheetPosition;
    isNavSheet?: boolean;
  } | null = activeSheetBlock
    ? activeSheetBlock.type === 'bottom_sheet' || activeSheetBlock.type === 'menu_icon'
      ? {
          title:
            activeSheetBlock.content.sheetTitle?.trim() ||
            (activeSheetBlock.type === 'menu_icon' ? 'Menu Panel' : 'Bottom Sheet'),
          children: activeSheetBlock.children ?? [],
          position:
            activeSheetBlock.type === 'menu_icon'
              ? activeSheetBlock.content.menuIconSheetPosition ?? 'bottom'
              : activeSheetBlock.content.sheetPosition ?? 'bottom',
        }
      : {
          title:
            activeSheetBlock.content.actionSheetTitle?.trim() ||
            activeSheetBlock.content.cardTitle?.trim() ||
            activeSheetBlock.label ||
            'Detail Panel',
          children: activeSheetBlock.content.actionSheetBlocks ?? [],
          position: activeSheetBlock.content.actionSheetPosition ?? 'bottom',
        }
    : activeNavSheetItem
    ? {
        title:
          activeNavSheetItem.sheetTitle?.trim() || activeNavSheetItem.label || 'Menu',
        children: activeNavSheetItem.children,
        position: activeNavSheetItem.sheetPosition ?? 'bottom',
        isNavSheet: true,
      }
    : null;

  const clearSheetCloseTimer = () => {
    if (sheetCloseTimerRef.current !== null) {
      window.clearTimeout(sheetCloseTimerRef.current);
      sheetCloseTimerRef.current = null;
    }
  };

  const openBottomSheet = (blockId: string) => {
    clearSheetCloseTimer();
    setSheetEntered(false);
    setActiveNavSheetId(null);
    setActiveSheetBlockId(blockId);
  };

  const openNavBottomSheet = (navItemId: string) => {
    clearSheetCloseTimer();
    setSheetEntered(false);
    setActiveSheetBlockId(null);
    setActiveNavSheetId(navItemId);
  };

  const closeBottomSheet = () => {
    clearSheetCloseTimer();
    setSheetEntered(false);
    sheetCloseTimerRef.current = window.setTimeout(() => {
      sheetCloseTimerRef.current = null;
      setActiveSheetBlockId(null);
      setActiveNavSheetId(null);
    }, 200);
  };

  const scrollToTop = () => {
    if (isLive && typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    scrollBodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    setActivePreviewCategoryFilter(null);
  }, [subPage, currentCustomPageId]);

  const pulsePreviewHighlight = (targetEl: HTMLElement) => {
    targetEl.style.outline = `2px solid ${project.theme.accentColor}`;
    targetEl.style.outlineOffset = '3px';
    window.setTimeout(() => {
      targetEl.style.outline = '';
      targetEl.style.outlineOffset = '';
    }, 1200);
  };

  const jumpToCategoryTarget = (catItem: CategoryJumpItem) => {
    if (!scrollBodyRef.current) return;
    const activePageBlocks = currentCustomPage ? currentCustomPage.blocks : project.blocks;
    const hit = findCategoryJumpTarget(activePageBlocks, catItem);
    if (hit) {
      const byId = scrollBodyRef.current.querySelector<HTMLElement>(
        `[data-block-id="${CSS.escape(hit.blockId)}"]`
      );
      if (byId) {
        byId.scrollIntoView({ behavior: 'smooth', block: 'center' });
        pulsePreviewHighlight(byId);
        return;
      }
    }
    const query = (catItem.targetTitle || catItem.label || '').trim().toLowerCase();
    if (!query) return;
    const candidates = Array.from(
      scrollBodyRef.current.querySelectorAll<HTMLElement>('[data-jump-title]')
    );
    const exact = candidates.find(
      (el) => (el.getAttribute('data-jump-title') || '').trim().toLowerCase() === query
    );
    const partial =
      exact ??
      candidates.find((el) =>
        (el.getAttribute('data-jump-title') || '').trim().toLowerCase().includes(query)
      );
    if (partial) {
      partial.scrollIntoView({ behavior: 'smooth', block: 'center' });
      pulsePreviewHighlight(partial);
    }
  };

  const handlePreviewCategorySelect = (
    tabBlock: BuilderBlock,
    catItem: CategoryJumpItem
  ) => {
    const actionMode = tabBlock.content.categoryActionMode ?? 'filter';
    if (actionMode === 'filter') {
      const isSameActive =
        activePreviewCategoryFilter?.tabBlockId === tabBlock.id &&
        activePreviewCategoryFilter.button.id === catItem.id;
      if (isShowAllCategoryButton(catItem)) {
        setActivePreviewCategoryFilter(null);
        setActiveCategoryTabs((prev) => ({ ...prev, [tabBlock.id]: catItem.id }));
      } else if (isSameActive) {
        setActivePreviewCategoryFilter(null);
        setActiveCategoryTabs((prev) => ({ ...prev, [tabBlock.id]: '' }));
      } else {
        setActivePreviewCategoryFilter({ tabBlockId: tabBlock.id, button: catItem });
        setActiveCategoryTabs((prev) => ({ ...prev, [tabBlock.id]: catItem.id }));
      }
      return;
    }

    setActivePreviewCategoryFilter(null);
    setActiveCategoryTabs((prev) => ({ ...prev, [tabBlock.id]: catItem.id }));
    jumpToCategoryTarget(catItem);
  };

  const jumpToBlockId = (targetBlockId: string) => {
    const cleanId = targetBlockId.trim();
    if (!cleanId) return;
    closeBottomSheet();
    setSubPage({ type: 'home' });
    window.setTimeout(() => {
      if (!scrollBodyRef.current) return;
      const targetEl = scrollBodyRef.current.querySelector<HTMLElement>(
        `[data-block-id="${CSS.escape(cleanId)}"]`
      );
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        targetEl.style.outline = `2px solid ${project.theme.accentColor}`;
        targetEl.style.outlineOffset = '3px';
        window.setTimeout(() => {
          targetEl.style.outline = '';
          targetEl.style.outlineOffset = '';
        }, 1200);
      }
    }, 30);
  };

  const showToast = (msg: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToastText(msg);
    toastTimerRef.current = window.setTimeout(() => {
      toastTimerRef.current = null;
      setToastText((prev) => (prev === msg ? null : prev));
    }, 1800);
  };

  const openExternalLinkSafe = (
    rawUrl: string | undefined,
    emptyMessage = 'Tautan belum diisi',
    openInNewTab = true
  ) => {
    const safe = sanitizeExternalUrl(rawUrl, '');
    if (!safe || safe === '#') {
      showToast(emptyMessage);
      return;
    }
    const a = document.createElement('a');
    a.href = safe;
    if (openInNewTab) {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    }
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const recordPreviewWaClick = (ctaLabel: string, href: string, orderValue?: number) => {
    if (isItemPreview) {
      showToast('Klik WhatsApp aktif (Pratinjau Item)');
      return;
    }
    void trackAnalyticsEvent({
      projectId,
      projectTitle: project.title,
      slug: pub.slug,
      eventType: 'wa_click',
      channel: ads.waAddonEnabled && ctaLabel.includes('Add-On') ? 'meta_wa_addon' : 'organic',
      ctaLabel,
      waPhone: extractWhatsappPhoneFromUrl(href),
      orderValue,
      isTest: !isLive,
    });
    if (isPreviewModal) {
      showToast('Klik WA tercatat di Dashboard (Uji Preview)');
    }
  };

  const openProductDetail = (block: BuilderBlock, item: CatalogItem) => {
    if (!flowConfig.screens.product_detail && previewFlowScreen !== 'product_detail') {
      return;
    }
    const variants = parseVariants(item.variants);
    setDetailVariant(variants[0] ?? '');
    setDetailQty(1);
    setDetailPhotoIdx(0);
    setSheetEntered(false);
    setActiveSheetBlockId(null);
    setActiveNavSheetId(null);
    setSubPage({ type: 'detail', blockId: block.id, itemId: item.id });
    scrollToTop();
  };

  const openCartPage = (blockId?: string) => {
    setSheetEntered(false);
    setActiveSheetBlockId(null);
    setActiveNavSheetId(null);
    if (!flowConfig.screens.checkout && previewFlowScreen !== 'checkout') {
      if (flowConfig.screens.payment_method) {
        setSubPage({ type: 'payment_method' });
        scrollToTop();
        return;
      }
      if (flowConfig.screens.payment_confirm) {
        setSubPage({ type: 'payment_confirm' });
        scrollToTop();
        return;
      }
      showToast('Flow Checkout sedang nonaktif');
      return;
    }
    setSubPage({ type: 'cart', blockId });
    scrollToTop();
  };

  const addToCart = (
    blockId: string,
    item: CatalogItem,
    variant: string,
    qty: number,
    orderButtonIdOverride?: string
  ) => {
    const resolvedGlobal = resolveGlobalCartCheckout(project);
    const activeTrack = resolveCheckoutTrack(resolvedGlobal);
    const btnDefaults = resolveTrackPrimaryButtonDefaults(resolvedGlobal);
    const blk = findBlockById(project.blocks, blockId, bottomNavbar.items, projectPages);

    const itemLookupKey = item.id ? `${blockId}::${item.id}` : blockId;
    const hasConfiguredOrderButtons =
      Array.isArray(resolvedGlobal.orderButtons) && resolvedGlobal.orderButtons.length > 0;
    const hasItemOverride = Boolean(
      resolvedGlobal.itemOrderButtonMap?.[itemLookupKey] ||
        resolvedGlobal.itemOrderButtonMap?.[blockId]
    );
    const explicitOrderBtnId =
      orderButtonIdOverride || blk?.content?.cardActionButtons?.orderButtonId;
    const boundOrderBtn = orderButtonIdOverride
      ? resolveBlockOrderButton(resolvedGlobal, orderButtonIdOverride)
      : hasConfiguredOrderButtons || hasItemOverride || explicitOrderBtnId
      ? resolveItemOrderButton(
          resolvedGlobal,
          resolvedGlobal.itemOrderButtonMap?.[itemLookupKey] ? itemLookupKey : blockId,
          explicitOrderBtnId
        )
      : null;

    if (boundOrderBtn && boundOrderBtn.destination === 'direct_wa') {
      const resolvedWaDest = resolveItemWaContact(
        resolvedGlobal,
        itemLookupKey,
        resolveWhatsappCenter(project).mainPhone,
        blockId,
        boundOrderBtn.id
      );
      const rawPhone = resolvedWaDest.phone?.trim() || '6281234567890';
      const num = normalizeWhatsappNumber(rawPhone);
      const msg = formatOrderButtonWaMessage(boundOrderBtn, {
        product: variant ? `${item.title} (${variant})` : item.title,
        price: item.price,
        storeName: resolvedGlobal.storeName?.trim() || project.title,
      });
      const href = `https://wa.me/${num}?text=${encodeURIComponent(msg)}`;
      recordPreviewWaClick(`${boundOrderBtn.label} · ${item.title}`, href);
      const a = document.createElement('a');
      a.href = href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      a.remove();
      showToast(`Membuka WhatsApp (${boundOrderBtn.label})...`);
      return;
    }

    if (activeTrack === 'konsultasi_admin' && !boundOrderBtn) {
      const consultCfg = resolveProjectFloatingConsultConfig(
        project.blocks,
        bottomNavbar.enabled ? enabledNavItems.filter((it) => it.action === 'sheet') : [],
        projectPages,
        resolveGlobalConsultCenter(project)
      );
      setSubPage({ type: 'consult', block: consultCfg?.block ?? null });
      scrollToTop();
      return;
    }

    const blockProductType = blk?.content.catalogProductType ?? 'physical';
    const baseEntry = createCartEntry(blockId, item, variant, qty, blockProductType);
    const defaultItemOrderBtn = resolveItemOrderButton(
      resolvedGlobal,
      resolvedGlobal.itemOrderButtonMap?.[itemLookupKey] ? itemLookupKey : blockId,
      blk?.content?.cardActionButtons?.orderButtonId
    );
    const isAlternateOrderBtn =
      Boolean(orderButtonIdOverride) &&
      Boolean(boundOrderBtn?.id) &&
      boundOrderBtn!.id !== defaultItemOrderBtn?.id;
    const entry: CartEntry = {
      ...baseEntry,
      key: isAlternateOrderBtn ? `${baseEntry.key}@@${boundOrderBtn!.id}` : baseEntry.key,
      orderButtonId: boundOrderBtn?.id,
      orderButtonLabel: boundOrderBtn?.label,
    };
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.key === entry.key);
      if (idx === -1) return [...prev, entry];
      return prev.map((c, i) => (i === idx ? { ...c, qty: c.qty + entry.qty } : c));
    });

    if (
      (!boundOrderBtn && btnDefaults.actionMode === 'direct_checkout') ||
      (!flowConfig.screens.order_popup && flowConfig.screens.checkout)
    ) {
      if (activeTrack === 'kombinasi') {
        setSubPage({ type: 'combined', focus: 'belanja' });
        scrollToTop();
      } else {
        openCartPage(blockId);
      }
      return;
    }

    showToast(`"${item.title}" masuk ke Pop-Up Pesanan`);
  };

  const updateCartQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.key === key ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0)
    );
  };

  const removeFromCart = (key: string) => {
    setCart((prev) => prev.filter((c) => c.key !== key));
  };

  const [previewScrollTop, setPreviewScrollTop] = useState(0);
  const totalCartCount = useMemo(
    () => cart.reduce((sum, entry) => sum + entry.qty, 0),
    [cart]
  );

  const openHeroBarWa = (heroBlk: BuilderBlock) => {
    const rawNum =
      heroBlk.content.heroBarWaNumber?.trim() ||
      resolveWhatsappCenter(project).mainPhone ||
      '6281234567890';
    const num = normalizeWhatsappNumber(rawNum);
    const msg =
      heroBlk.content.heroBarWaMessage?.trim() ||
      `Halo ${heroBlk.content.heroTitle || project.title || 'Admin'}, saya ingin bertanya.`;
    const href = `https://wa.me/${num}?text=${encodeURIComponent(msg)}`;
    recordPreviewWaClick(`Hero Bar · ${heroBlk.content.heroTitle || 'WA'}`, href);
    const a = document.createElement('a');
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const openHeroBarProfile = (heroBlk: BuilderBlock) => {
    const customPageId = (heroBlk.content.heroBarProfilePageId || '').trim();
    if (customPageId && projectPages.some((p) => p.id === customPageId)) {
      openCustomPage(customPageId);
      return;
    }
    closeBottomSheet();
    setSubPage({ type: 'business_profile', blockId: heroBlk.id });
    setTimeout(scrollToTop, 10);
  };

  const totalCartAmount = useMemo(
    () => cart.reduce((sum, entry) => sum + entry.unitPrice * entry.qty, 0),
    [cart]
  );

  const activeNavSheetItems = useMemo(
    () => (bottomNavbar.enabled ? enabledNavItems.filter((it) => it.action === 'sheet') : []),
    [bottomNavbar.enabled, enabledNavItems]
  );
  const firstCatalog = useMemo(
    () => findFirstCatalogBlock(project.blocks, activeNavSheetItems, projectPages),
    [project.blocks, activeNavSheetItems, projectPages]
  );
  const hasCartFeature = Boolean(firstCatalog);
  const globalCartCheckout = useMemo(
    () => resolveGlobalCartCheckout(project),
    [project]
  );
  const globalConsultCenter = useMemo(
    () => resolveGlobalConsultCenter(project),
    [project]
  );
  const globalCombinedCenter = useMemo(
    () => resolveGlobalCombinedCenter(project),
    [project]
  );

  const activeCheckoutTrack = useMemo(
    () => resolveCheckoutTrack(globalCartCheckout),
    [globalCartCheckout]
  );
  const trackButtonDefaults = useMemo(
    () => resolveTrackPrimaryButtonDefaults(globalCartCheckout),
    [globalCartCheckout]
  );

  const openFirstConsultOrWa = (heroBlk: BuilderBlock) => {
    const consultCfg = resolveProjectFloatingConsultConfig(
      project.blocks,
      activeNavSheetItems,
      projectPages,
      globalConsultCenter
    );
    if (consultCfg) {
      setSubPage({ type: 'consult', block: consultCfg.block });
      scrollToTop();
      return;
    }
    openHeroBarWa(heroBlk);
  };
  const floatingCartConfig = useMemo(() => {
    if (activeCheckoutTrack === 'konsultasi_admin') return null;
    const resolved = resolveProjectFloatingCartConfig(
      project.blocks,
      activeNavSheetItems,
      projectPages
    );
    if (globalCartCheckout.enabled) {
      if (globalCartCheckout.floatingCartEnabled === false) return null;
      if (!resolved && !hasCartFeature && cart.length === 0) return null;
      if (!resolved && !globalCartCheckout.floatingCartAlwaysShow && cart.length === 0) {
        return null;
      }
      return {
        position: globalCartCheckout.floatingCartPosition ?? resolved?.position ?? 'bottom-floating',
        offsetY: globalCartCheckout.floatingCartOffsetY ?? resolved?.offsetY ?? 16,
        bgColor:
          globalCartCheckout.floatingCartBg ||
          resolved?.bg ||
          project.theme.accentColor ||
          '#059669',
        actionLabel: globalCartCheckout.floatingCartLabel || resolved?.label || 'Lihat Pesanan',
        alwaysShowWhenEmpty: Boolean(globalCartCheckout.floatingCartAlwaysShow),
        displayConfig: globalCartCheckout.floatingCartDisplay,
      };
    }
    if (!resolved) return null;
    return {
      position: resolved.position,
      offsetY: resolved.offsetY,
      bgColor: resolved.bg || project.theme.accentColor || '#059669',
      actionLabel: resolved.label,
      alwaysShowWhenEmpty: Boolean(resolved.alwaysShowWhenEmpty),
      displayConfig: undefined,
    };
  }, [
    project.blocks,
    activeNavSheetItems,
    projectPages,
    project.theme.accentColor,
    globalCartCheckout,
    hasCartFeature,
    cart.length,
  ]);
  const previewNavReservedHeight = useMemo(() => {
    if (!bottomNavbar.enabled || enabledNavItems.length === 0) return 0;
    const nm = resolveNavbarMetrics(bottomNavbar);
    return nm.bottomOffset + nm.barPaddingY * 2 + nm.iconSize + nm.labelSize + 24;
  }, [bottomNavbar, enabledNavItems.length]);

  const toCatalogLikeItem = (item: FnbMenuItem): CatalogItem => ({
    id: item.id,
    title: item.title,
    subtitle: item.category || '',
    description: item.description,
    badge: item.badge,
    price: item.price,
    ctaLabel: 'Tambah',
    url: '',
    image: item.image || '',
    unitSold: 0,
  });

  const triggerUniversalBlockAction = (block: BuilderBlock, e?: React.MouseEvent) => {
    const action = resolveBlockAction(block);
    if (!action || action.type === 'none') return;
    if (e) {
      const target = e.target as HTMLElement | null;
      if (
        block.type !== 'button' &&
        block.type !== 'menu_icon' &&
        block.type !== 'back_button' &&
        target &&
        target.closest('button, a, input, textarea, select, [data-universal-cart-box]')
      ) {
        return;
      }
    }
    if (action.type === 'url') {
      openExternalLinkSafe(action.url, 'Tautan tujuan belum diisi', action.openInNewTab);
    } else if (action.type === 'whatsapp') {
      const rawPhone =
        action.whatsappNumber ||
        resolveWhatsappCenter(project).mainPhone ||
        '6281234567890';
      const digits = normalizeWhatsappNumber(rawPhone);
      if (!digits) {
        showToast('Nomor WhatsApp belum diisi');
        return;
      }
      const msg =
        action.whatsappMessage ||
        `Halo ${project.title || 'Admin'}, saya tertarik dengan ${block.content.label || block.label || 'penawaran Anda'}.`;
      const waHref = `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`;
      recordPreviewWaClick(block.content.label || block.label || 'Chat WhatsApp', waHref);
      openExternalLinkSafe(waHref, 'Nomor WhatsApp belum diisi', true);
    } else if (action.type === 'sheet') {
      openBottomSheet(block.id);
    } else if (action.type === 'page') {
      openCustomPage(action.targetPageId || 'home');
    } else if (action.type === 'card') {
      if (action.targetBlockId) {
        jumpToBlockId(action.targetBlockId);
      } else {
        showToast('Bagian tujuan belum dipilih');
      }
    } else if (action.type === 'cart') {
      const cartItem: CatalogItem = {
        id: `act_${block.id}`,
        title: action.cartName,
        subtitle: '',
        description: '',
        price: action.cartPrice,
        ctaLabel: 'Tambah',
        url: '',
        image: action.cartImage,
        unitSold: 0,
      };
      addToCart(block.id, cartItem, '', 1);
    } else if (action.type === 'order_type') {
      const linkedBtn = resolveItemOrderButton(
        globalCartCheckout,
        block.id,
        action.orderButtonId
      );
      const waContact = resolveItemWaContact(
        globalCartCheckout,
        block.id,
        resolveWhatsappCenter(project).mainPhone,
        block.id,
        linkedBtn?.id
      );
      if (linkedBtn?.destination === 'direct_wa') {
        const rawPhone =
          waContact.phone?.trim() ||
          resolveWhatsappCenter(project).mainPhone ||
          '6281234567890';
        const digits = normalizeWhatsappNumber(rawPhone);
        if (!digits) {
          showToast('Nomor WhatsApp belum diisi');
          return;
        }
        const msg = buildDirectWaOrderMessage({
          template: action.orderMessage || linkedBtn.waMessageTemplate,
          orderTypeLabel: linkedBtn.label,
          productTitle: action.orderProductName || undefined,
          productPrice: action.orderProductPrice || undefined,
          storeName: globalCartCheckout.storeName?.trim() || project.title,
        });
        const waHref = `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`;
        recordPreviewWaClick(
          `${linkedBtn.label}${action.orderProductName ? ` · ${action.orderProductName}` : ''}`,
          waHref
        );
        openExternalLinkSafe(waHref, 'Nomor WhatsApp belum diisi', true);
      } else {
        if (action.orderProductName?.trim()) {
          const quickItem: CatalogItem = {
            id: `ord_${block.id}`,
            title: action.orderProductName.trim(),
            subtitle: '',
            description: '',
            price: action.orderProductPrice?.trim() || 'Rp 0',
            ctaLabel: linkedBtn?.label || 'Pesan',
            url: '',
            image: action.cartImage || '',
            unitSold: 0,
          };
          addToCart(block.id, quickItem, '', 1, linkedBtn?.id);
        }
        openCartPage(block.id);
      }
    } else if (action.type === 'back') {
      goBackPage(action.targetPageId);
    }
  };

  const handleAdminCtaClick = (
    block: BuilderBlock,
    productTitle?: string,
    productPrice?: string
  ) => {
    const c = block.content;
    const actionType = c.adminCtaActionType ?? 'whatsapp';
    if (actionType === 'sheet') {
      openBottomSheet(block.id);
      return;
    }
    if (actionType === 'page') {
      const target = (c.adminCtaTargetPageId ?? '').trim();
      if (target) openCustomPage(target);
      return;
    }
    const waCenter = resolveWhatsappCenter(project);
    const fallbackWa =
      c.adminCtaWhatsappNumber?.trim() ||
      waCenter.mainPhone?.trim() ||
      c.boxShowcaseWhatsappNumber?.trim() ||
      c.boxRevealWhatsappNumber?.trim() ||
      c.fnbSliderWhatsappNumber?.trim() ||
      c.culinaryWhatsappNumber?.trim() ||
      c.studioWhatsappNumber?.trim() ||
      '6281234567890';
    const waUrl = buildAdminCtaWhatsappUrl(
      fallbackWa,
      c.adminCtaWhatsappMessage,
      productTitle,
      productPrice
    );
    recordPreviewWaClick(`Admin CTA · ${productTitle || block.label || 'WA'}`, waUrl);
    openExternalLinkSafe(waUrl, 'Nomor WhatsApp admin belum diisi');
  };

  const handleUnifiedCardPrimaryAction = (
    block: BuilderBlock,
    payload: { item: CardActionItemPayload; buttons: ResolvedUnifiedCardButtons }
  ) => {
    const { item, buttons } = payload;
    const spec = buttons.primary;
    if (spec.destination === 'direct_wa') {
      const rawPhone =
        spec.waPhone?.trim() ||
        resolveWhatsappCenter(project).mainPhone ||
        '6281234567890';
      const digits = normalizeWhatsappNumber(rawPhone);
      if (!digits) {
        showToast('Nomor WhatsApp belum diisi');
        return;
      }
      const msg = buildDirectWaOrderMessage({
        template: spec.waMessage,
        orderTypeLabel: spec.orderButton?.label || spec.label,
        productTitle: item.title,
        productPrice: item.price,
        variant: item.variant,
        storeName: globalCartCheckout.storeName?.trim() || project.title,
      });
      const waHref = `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`;
      recordPreviewWaClick(`${spec.label} · ${item.title}`, waHref);
      openExternalLinkSafe(waHref, 'Nomor WhatsApp belum diisi', true);
      showToast(`Membuka WhatsApp (${spec.label})...`);
      return;
    }

    const catItem: CatalogItem = {
      id: item.id,
      title: item.title,
      subtitle: item.variant || '',
      description: item.description || '',
      price: item.price || 'Rp 0',
      ctaLabel: spec.label,
      url: item.url || '',
      image: item.image || '',
      unitSold: 0,
      variants: item.variant || '',
    };
    addToCart(block.id, catItem, item.variant || '', 1, spec.orderButton?.id);
  };

  const getExtraActionButtonQty = (
    blockId: string,
    itemId: string,
    btn: ResolvedExtraCardActionSpec
  ): number => {
    if (btn.kind !== 'order_type' || btn.destination !== 'loop_pesanan') return 0;
    const targetOrderId = btn.orderButton?.id;
    return cart.reduce((sum, entry) => {
      if (entry.blockId !== blockId || entry.itemId !== itemId) return sum;
      if (targetOrderId) {
        return entry.orderButtonId === targetOrderId ? sum + entry.qty : sum;
      }
      return sum + entry.qty;
    }, 0);
  };

  const decExtraActionButtonQty = (
    blockId: string,
    itemId: string,
    btn: ResolvedExtraCardActionSpec
  ) => {
    const targetOrderId = btn.orderButton?.id;
    const match = cart.find(
      (e) =>
        e.blockId === blockId &&
        e.itemId === itemId &&
        (!targetOrderId || e.orderButtonId === targetOrderId)
    );
    if (match) updateCartQty(match.key, -1);
  };

  const executeExtraActionButton = (
    block: BuilderBlock,
    item: CardActionItemPayload,
    btn: ResolvedExtraCardActionSpec
  ) => {
    if (btn.kind === 'url') {
      openExternalLinkSafe(btn.url || item.url, 'Tautan tombol belum diisi', true);
      return;
    }
    if (btn.kind === 'call') {
      const rawTel = (btn.phone || btn.waPhone || resolveWhatsappCenter(project).mainPhone || '').replace(
        /[^\d+]/g,
        ''
      );
      if (!rawTel) {
        showToast('Nomor telepon belum diisi');
        return;
      }
      openExternalLinkSafe(`tel:${rawTel}`, 'Nomor telepon belum diisi', false);
      return;
    }
    if (btn.kind === 'detail') {
      setSubPage({ type: 'detail', blockId: block.id, itemId: item.id });
      scrollToTop();
      return;
    }
    if (btn.kind === 'order_type' && btn.destination === 'loop_pesanan') {
      const catItem: CatalogItem = {
        id: item.id,
        title: item.title,
        subtitle: item.variant || '',
        description: item.description || '',
        price: item.price || 'Rp 0',
        ctaLabel: btn.label,
        url: item.url || '',
        image: item.image || '',
        unitSold: 0,
        variants: item.variant || '',
      };
      addToCart(block.id, catItem, item.variant || '', 1, btn.orderButton?.id);
      return;
    }
    const rawPhone =
      btn.waPhone?.trim() ||
      btn.phone?.trim() ||
      resolveWhatsappCenter(project).mainPhone ||
      '6281234567890';
    const digits = normalizeWhatsappNumber(rawPhone);
    if (!digits) {
      showToast('Nomor WhatsApp belum diisi');
      return;
    }
    const msg = buildDirectWaOrderMessage({
      template: btn.waMessage,
      orderTypeLabel: btn.orderButton?.label || btn.label,
      productTitle: item.title,
      productPrice: item.price,
      variant: item.variant,
      storeName: globalCartCheckout.storeName?.trim() || project.title,
    });
    const waHref = `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`;
    recordPreviewWaClick(`${btn.label} · ${item.title}`, waHref);
    openExternalLinkSafe(waHref, 'Nomor WhatsApp belum diisi', true);
    showToast(`Membuka WhatsApp (${btn.label})...`);
  };

  const handleUnifiedCardSecondaryAction = (
    block: BuilderBlock,
    payload: {
      item: CardActionItemPayload;
      buttons: ResolvedUnifiedCardButtons;
      extraButton?: ResolvedExtraCardActionSpec;
    }
  ) => {
    const { item, buttons, extraButton } = payload;
    if (extraButton) {
      executeExtraActionButton(block, item, extraButton);
      return;
    }
    const spec = buttons.secondary;
    if (spec.kind === 'url') {
      openExternalLinkSafe(spec.url || item.url, 'Tautan tombol belum diisi', true);
      return;
    }
    if (spec.kind === 'detail') {
      setSubPage({ type: 'detail', blockId: block.id, itemId: item.id });
      scrollToTop();
      return;
    }
    if (spec.destination === 'loop_pesanan') {
      const catItem: CatalogItem = {
        id: item.id,
        title: item.title,
        subtitle: item.variant || '',
        description: item.description || '',
        price: item.price || 'Rp 0',
        ctaLabel: spec.label,
        url: item.url || '',
        image: item.image || '',
        unitSold: 0,
        variants: item.variant || '',
      };
      addToCart(block.id, catItem, item.variant || '', 1, spec.orderButton?.id);
      return;
    }
    const rawPhone =
      spec.waPhone?.trim() ||
      resolveWhatsappCenter(project).mainPhone ||
      '6281234567890';
    const digits = normalizeWhatsappNumber(rawPhone);
    if (!digits) {
      showToast('Nomor WhatsApp belum diisi');
      return;
    }
    const msg = buildDirectWaOrderMessage({
      template: spec.waMessage,
      orderTypeLabel: spec.orderButton?.label || spec.label,
      productTitle: item.title,
      productPrice: item.price,
      variant: item.variant,
      storeName: globalCartCheckout.storeName?.trim() || project.title,
    });
    const waHref = `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`;
    recordPreviewWaClick(`${spec.label} · ${item.title}`, waHref);
    openExternalLinkSafe(waHref, 'Nomor WhatsApp belum diisi', true);
    showToast(`Membuka WhatsApp (${spec.label})...`);
  };

  const renderPreviewBlock = (
    block: BuilderBlock,
    depth = 0,
    inheritedTextColor?: string,
    inMergedContainerCard = false,
    extraTopInsetPx = 0
  ): React.ReactNode => {
    if (block.style?.visibility === 'hidden') return null;
    const hasSectionHeader = hasBlockSectionHeader(block);
    const standardFooterTools = getStandardFooterTools(block);
    const topSlotList = block.content.topSlotBlocks ?? [];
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
    const allFloatingSlotTools: BuilderBlock[] = [
      ...topSlotList.filter((ch) => Boolean(ch.content?.freePosition?.enabled)),
      ...activePrimaryExtras.filter((ch) => Boolean(ch.content?.freePosition?.enabled)),
      ...standardFooterTools.filter((ch) => Boolean(ch.content?.freePosition?.enabled)),
    ];
    const hasStandardFooterTools =
      standardFooterTools.length > 0 ||
      nonStudioTopFlow.length > 0 ||
      nonStudioItemFlow.length > 0 ||
      allFloatingSlotTools.length > 0;
    const shouldFrameUnifiedCard = hasUnifiedBlockCardChrome(block);

    const rendered = renderPreviewBlockInner(
      block,
      depth,
      inheritedTextColor,
      shouldFrameUnifiedCard,
      inMergedContainerCard,
      extraTopInsetPx
    );
    const rawAction =
      block.type === 'menu_icon' || block.type === 'back_button' || block.type === 'button'
        ? null
        : resolveBlockAction(block);
    const action = rawAction && rawAction.type !== 'none' ? rawAction : null;
    const uc = resolveUniversalCartMeta(block, project.theme);
    const hasStandalonePe =
      !isProductBlockType(block.type) &&
      Boolean(
        block.content.productElements?.show &&
          Object.values(block.content.productElements.show).some((v) => v === true)
      );

    const jumpSearchText = extractBlockSearchText(block) || undefined;

    let node: React.ReactNode = rendered;
    if (React.isValidElement(rendered)) {
      const existingJump = (rendered.props as Record<string, unknown>)['data-jump-title'];
      node = React.cloneElement(rendered as React.ReactElement<Record<string, unknown>>, {
        'data-block-id': block.id,
        'data-jump-title':
          typeof existingJump === 'string' && existingJump.trim()
            ? existingJump
            : jumpSearchText,
      });
    }

    if (!action && !uc && !hasStandalonePe && !hasSectionHeader && !hasStandardFooterTools) return node;

    const ucQty = uc
      ? cart.reduce(
          (sum, entry) =>
            entry.blockId === block.id && entry.itemId === uc.itemId ? sum + entry.qty : sum,
          0
        )
      : 0;
    const ucCatalogItem: CatalogItem | null = uc
      ? {
          id: uc.itemId,
          title: uc.name,
          subtitle: '',
          description: '',
          price: uc.price,
          ctaLabel: uc.buttonLabel,
          url: '',
          image: uc.image,
          unitSold: uc.unitSold,
        }
      : null;

    const effStyle = resolveEffectiveBlockStyle(block.style, activePreviewBreakpoint);
    const isMergedStandalone = shouldFrameUnifiedCard && isInnerCardBgMerged(block);
    const standaloneMergedSurface = isMergedStandalone
      ? resolveCardSurfaceStyle(block, project.theme, {
          activeItemId: activeItemIdByBlockId[block.id],
          fallbackTextColor: inheritedTextColor || project.theme.textColor || '#0F172A',
        })
      : null;
    const unifiedCardBg =
      standaloneMergedSurface?.cardBg ??
      resolveUnifiedCardSurface(
        block,
        project.theme,
        undefined,
        activeItemIdByBlockId[block.id]
      );
    const unifiedDividerColor =
      standaloneMergedSurface?.dividerColor ?? resolveUnifiedDividerColor(unifiedCardBg);
    const unifiedCardRadius = Math.max(16, effStyle.borderRadius || 20);
    const unifiedShadow =
      shadowToCss(effStyle.shadow, effStyle.shadowColor, effStyle.shadowSize);
    const headerAlign = block.content.sectionHeaderAlign ?? 'left';
    const headerColor =
      standaloneMergedSurface?.headerTextColor ??
      resolveUnifiedHeaderTextColor(
        block,
        project.theme,
        inheritedTextColor || project.theme.textColor || '#0F172A',
        unifiedCardBg,
        activeItemIdByBlockId[block.id]
      );
    const headerLinkColor =
      standaloneMergedSurface?.headerLinkColor ??
      resolveUnifiedHeaderLinkColor(
        block,
        project.theme,
        unifiedCardBg,
        activeItemIdByBlockId[block.id]
      );
    const headerSize = Math.max(12, Math.min(26, block.content.sectionHeaderSize ?? 15));
    const headerLinkLabel = block.content.sectionHeaderLinkLabel?.trim() || '';
    const headerLinkHref = sanitizeExternalUrl(block.content.sectionHeaderLinkUrl, '');

    const flowFooterTools = [
      ...nonStudioItemFlow,
      ...standardFooterTools.filter((fc) => !fc.content?.freePosition?.enabled),
    ];
    const freeFooterTools = allFloatingSlotTools;

    return (
      <div
        key={block.id}
        data-block-id={block.id}
        data-merged-card-root={standaloneMergedSurface ? '1' : undefined}
        data-jump-title={jumpSearchText}
        onClick={action ? (e) => triggerUniversalBlockAction(block, e) : undefined}
        style={
          shouldFrameUnifiedCard
            ? {
                width: `${effStyle.widthPercent}%`,
                marginLeft: 'auto',
                marginRight: 'auto',
                marginTop: `${effStyle.marginTop ?? 0}px`,
                marginBottom: `${effStyle.marginBottom ?? 12}px`,
                backgroundColor: unifiedCardBg,
                ...(standaloneMergedSurface?.cardBgImage
                  ? { backgroundImage: standaloneMergedSurface.cardBgImage }
                  : {}),
                ...(standaloneMergedSurface?.cssVars
                  ? (standaloneMergedSurface.cssVars as React.CSSProperties)
                  : {}),
                borderRadius: `${unifiedCardRadius}px`,
                border:
                  effStyle.borderWidth > 0
                    ? `${effStyle.borderWidth}px ${effStyle.borderStyle || 'solid'} ${effStyle.borderColor}`
                    : `1px solid ${project.theme.borderColor || 'rgba(15,23,42,0.08)'}`,
                boxShadow:
                  unifiedShadow && unifiedShadow !== 'none'
                    ? unifiedShadow
                    : '0 6px 22px rgba(15, 23, 42, 0.06)',
                overflow: freeFooterTools.length > 0 ? 'visible' : 'hidden',
                position: freeFooterTools.length > 0 ? 'relative' : undefined,
                transition: 'background-color 280ms ease',
              }
            : freeFooterTools.length > 0
            ? { position: 'relative' }
            : undefined
        }
        className={action ? 'cursor-pointer' : undefined}
      >
        {hasSectionHeader && (
          <div
            style={{
              position: 'relative',
              zIndex: 35,
              borderBottomColor: unifiedDividerColor,
              backgroundColor: standaloneMergedSurface?.headerBg,
              backgroundImage: standaloneMergedSurface?.headerBgImage,
              transition: 'background-color 280ms ease',
            }}
            className={`${
              standaloneMergedSurface?.seamlessTopArch
                ? 'px-4 pt-3.5 pb-1.5'
                : 'px-4 pt-3.5 pb-2.5'
            } flex items-center gap-2 ${
              headerAlign === 'center'
                ? 'flex-col text-center'
                : headerAlign === 'right'
                ? 'flex-row-reverse justify-between text-right'
                : 'justify-between text-left'
            }`}
          >
            {block.content.sectionHeaderTitle?.trim() && (
              <div
                style={{ color: headerColor, fontSize: `${headerSize}px` }}
                className="font-extrabold leading-snug tracking-tight"
              >
                {block.content.sectionHeaderTitle.trim()}
              </div>
            )}
            {headerLinkLabel &&
              (headerLinkHref && headerLinkHref !== '#' ? (
                <a
                  href={headerLinkHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  style={{ color: headerLinkColor }}
                  className="text-xs font-semibold shrink-0 hover:underline"
                >
                  {headerLinkLabel}
                </a>
              ) : (
                <span
                  style={{ color: headerLinkColor }}
                  className="text-xs font-semibold shrink-0"
                >
                  {headerLinkLabel}
                </span>
              ))}
          </div>
        )}
        {nonStudioTopFlow.length > 0 && (
          <div
            data-block-top-slot="1"
            onClick={(e) => e.stopPropagation()}
            style={
              shouldFrameUnifiedCard
                ? { borderBottomColor: unifiedDividerColor }
                : { width: `${effStyle.widthPercent}%` }
            }
            className={
              shouldFrameUnifiedCard
                ? 'px-3.5 pt-2.5 pb-2 border-b space-y-2'
                : 'mx-auto mb-1.5 space-y-2'
            }
          >
            {nonStudioTopFlow.map((topChild) =>
              renderPreviewBlock(topChild, depth + 1, inheritedTextColor)
            )}
          </div>
        )}
        {node}
        {(uc && ucCatalogItem) || hasStandalonePe ? (() => {
          const ucPeVis = resolveProductElementsVisibility(block.content, block.type);
          const ucPeData = resolveProductElementData(
            {
              title: uc?.name || block.content.universalCartName || block.content.text,
              price: uc?.price || block.content.universalCartPrice,
              image: uc?.image || block.content.universalCartImage || block.content.src,
              unitSold: uc?.unitSold,
            },
            block.content,
            ucPeVis
          );
          const ucPeTypo = resolveProductTypography(effStyle, block.content, project.theme);
          const ucPeKey = `uc_${block.id}`;
          const ucSelectedVar = peVariantMap[ucPeKey] || ucPeData.variants[0] || '';
          const ucPreQty = peQtyMap[ucPeKey] ?? 1;
          const ucLiked = Boolean(peLikedMap[ucPeKey]);

          if (!uc || !ucCatalogItem) {
            return (
              <div
                data-universal-product-meta="1"
                onClick={(e) => e.stopPropagation()}
                style={{
                  ...(shouldFrameUnifiedCard
                    ? { borderTopColor: unifiedDividerColor }
                    : { width: `${effStyle.widthPercent}%` }),
                  ...ucPeTypo.container,
                }}
                className={`${
                  shouldFrameUnifiedCard
                    ? 'px-3.5 py-2.5 border-t'
                    : 'mx-auto -mt-1 mb-2 px-2.5 py-2 rounded-b-xl border border-t-0 border-black/10 shadow-xs'
                } bg-white/95 text-[#0F172A] space-y-1.5`}
              >
                {ucPeVis.title && ucPeData.title && block.type !== 'text' && (
                  <div style={ucPeTypo.title} className="text-xs font-bold leading-snug">
                    {ucPeData.title}
                  </div>
                )}
                {ucPeVis.price && ucPeData.price && (
                  <div
                    style={{ color: project.theme.accentColor, ...ucPeTypo.price }}
                    className="text-xs font-extrabold tabular-nums"
                  >
                    {ucPeData.price}
                  </div>
                )}
                <ProductMetaSupplement
                  vis={ucPeVis}
                  data={ucPeData}
                  typo={ucPeTypo}
                  accentColor={project.theme.accentColor}
                  compact
                  selectedVariant={ucSelectedVar}
                  onSelectVariant={(v) => setPeVariantMap((p) => ({ ...p, [ucPeKey]: v }))}
                  quantity={ucPreQty}
                  onChangeQuantity={(q) => setPeQtyMap((p) => ({ ...p, [ucPeKey]: q }))}
                  isWishlisted={ucLiked}
                  onToggleWishlist={() =>
                    setPeLikedMap((p) => ({ ...p, [ucPeKey]: !p[ucPeKey] }))
                  }
                />
              </div>
            );
          }

          return (
            <div
              data-universal-cart-box="1"
              onClick={(e) => e.stopPropagation()}
              style={{
                ...(shouldFrameUnifiedCard
                  ? { borderTopColor: unifiedDividerColor }
                  : { width: `${effStyle.widthPercent}%` }),
                ...ucPeTypo.container,
              }}
              className={`${
                shouldFrameUnifiedCard
                  ? 'px-3.5 py-2.5 border-t'
                  : 'mx-auto -mt-1 mb-2 px-2.5 py-2 rounded-b-xl border border-t-0 border-black/10 shadow-xs'
              } bg-white/95 text-[#0F172A] space-y-1.5`}
            >
              <ProductMetaSupplement
                vis={ucPeVis}
                data={ucPeData}
                typo={ucPeTypo}
                accentColor={uc.accentColor}
                compact
                skip={{ rating: Boolean(uc.showUnitSold && !ucPeData.ratingText) }}
                selectedVariant={ucSelectedVar}
                onSelectVariant={(v) => setPeVariantMap((p) => ({ ...p, [ucPeKey]: v }))}
                quantity={ucPreQty}
                onChangeQuantity={(q) => setPeQtyMap((p) => ({ ...p, [ucPeKey]: q }))}
                isWishlisted={ucLiked}
                onToggleWishlist={() =>
                  setPeLikedMap((p) => ({ ...p, [ucPeKey]: !p[ucPeKey] }))
                }
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0 text-left">
                  {ucPeVis.price && (
                    <div
                      className="text-xs font-extrabold tabular-nums"
                      style={{ color: uc.accentColor, ...ucPeTypo.price }}
                    >
                      {uc.price}
                    </div>
                  )}
                  {uc.showUnitSold && ucPeVis.rating && (
                    <div style={ucPeTypo.meta} className="text-[10px] text-slate-500 tabular-nums">
                      {uc.unitSold} terjual
                    </div>
                  )}
                </div>
                {ucPeVis.cta &&
                  (() => {
                    const ucSynced = resolveStandaloneToolButtonStyle({
                      blockId: block.id,
                      blockOrderButtonId: block.content.actionOrderButtonId,
                      cartCheckout: globalCartCheckout,
                      theme: project.theme,
                      fallbackLabel: uc.buttonLabel,
                      fallbackBg: uc.accentColor,
                      fallbackIcon: 'shopping-cart',
                      preferBlockBgOverCenter: Boolean(block.content.universalCartAccentColor?.trim()),
                      blockExtraButtons: block.content.cardActionButtons?.extraButtons,
                      blockButtonsLayout: block.content.cardActionButtons?.buttonsLayout,
                      fallbackWaPhone: resolveWhatsappCenter(project).mainPhone,
                    });
                    if (!ucSynced.hasAnyVisibleButton) return null;
                    const ucPayload: CardActionItemPayload = {
                      id: uc.itemId,
                      title: uc.name,
                      price: uc.price || 'Rp 0',
                      image: uc.image,
                      description: block.content.text || '',
                      variant: ucSelectedVar,
                    };
                    const addQty = ucPeVis.quantity ? ucPreQty : 1;
                    const triggerUniversalCartAction = () => {
                      if (ucSynced.destination === 'direct_wa') {
                        const waContact = resolveItemWaContact(
                          globalCartCheckout,
                          block.id,
                          resolveWhatsappCenter(project).mainPhone,
                          block.id,
                          ucSynced.linkedOrderBtn?.id
                        );
                        const rawPhone =
                          waContact.phone?.trim() ||
                          resolveWhatsappCenter(project).mainPhone ||
                          '6281234567890';
                        const digits = normalizeWhatsappNumber(rawPhone);
                        const msg = buildDirectWaOrderMessage({
                          template:
                            block.content.actionOrderMessage ||
                            ucSynced.linkedOrderBtn?.waMessageTemplate,
                          orderTypeLabel: ucSynced.linkedOrderBtn?.label || ucSynced.label,
                          productTitle: ucSelectedVar ? `${uc.name} (${ucSelectedVar})` : uc.name,
                          productPrice: uc.price,
                          storeName: globalCartCheckout.storeName?.trim() || project.title,
                        });
                        const waHref = `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`;
                        const numericPrice =
                          Number(String(uc.price || '').replace(/[^\d]/g, '')) || undefined;
                        recordPreviewWaClick(`${ucSynced.label} · ${uc.name}`, waHref, numericPrice);
                        const a = document.createElement('a');
                        a.href = waHref;
                        a.target = '_blank';
                        a.rel = 'noopener noreferrer';
                        a.click();
                        return;
                      }
                      addToCart(block.id, ucCatalogItem, ucSelectedVar, addQty, ucSynced.linkedOrderBtn?.id);
                    };
                    if (ucSynced.extraButtons.some((b) => b.enabled)) {
                      return (
                        <StandaloneToolActionBar
                          synced={ucSynced}
                          activeQty={ucQty}
                          dense
                          inline
                          onPrimaryClick={triggerUniversalCartAction}
                          onIncQty={triggerUniversalCartAction}
                          onDecQty={() =>
                            updateCartQty(`${block.id}::${uc.itemId}::${ucSelectedVar}`, -1)
                          }
                          onExtraButtonClick={(btn) => executeExtraActionButton(block, ucPayload, btn)}
                          getExtraButtonQty={(btn) => getExtraActionButtonQty(block.id, uc.itemId, btn)}
                          onExtraButtonIncQty={(btn) => executeExtraActionButton(block, ucPayload, btn)}
                          onExtraButtonDecQty={(btn) => decExtraActionButtonQty(block.id, uc.itemId, btn)}
                        />
                      );
                    }
                    if (ucQty > 0 && ucSynced.destination !== 'direct_wa') {
                      return (
                        <div
                          style={{ borderColor: ucSynced.bgColor }}
                          className="inline-flex items-center gap-1 rounded-full border bg-white px-1 py-0.5 shadow-xs"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              updateCartQty(`${block.id}::${uc.itemId}::${ucSelectedVar}`, -1)
                            }
                            className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-xs font-bold min-w-[18px] text-center tabular-nums">
                            {ucQty}
                          </span>
                          <button
                            type="button"
                            onClick={triggerUniversalCartAction}
                            style={{ backgroundColor: ucSynced.bgColor, color: ucSynced.textColor }}
                            className="w-6 h-6 rounded-full flex items-center justify-center cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    }
                    const ucHasPad =
                      ucSynced.paddingX !== undefined || ucSynced.paddingY !== undefined;
                    const ucBtnStyle: React.CSSProperties = {
                      backgroundColor: ucSynced.bgColor,
                      color: ucSynced.textColor,
                      ...(ucSynced.iconOnly
                        ? ucHasPad
                          ? {
                              paddingLeft: ucSynced.paddingX ?? 10,
                              paddingRight: ucSynced.paddingX ?? 10,
                              paddingTop: ucSynced.paddingY ?? 10,
                              paddingBottom: ucSynced.paddingY ?? 10,
                            }
                          : { width: 34, height: 34, padding: 0 }
                        : {
                            paddingLeft: ucSynced.paddingX ?? 12,
                            paddingRight: ucSynced.paddingX ?? 12,
                            paddingTop: ucSynced.paddingY ?? 6,
                            paddingBottom: ucSynced.paddingY ?? 6,
                          }),
                    };
                    return (
                      <button
                        type="button"
                        aria-label={ucSynced.label}
                        onClick={triggerUniversalCartAction}
                        style={ucBtnStyle}
                        className="inline-flex items-center justify-center gap-1 rounded-full text-xs font-bold shadow-xs cursor-pointer"
                      >
                        {ucSynced.icon !== 'none' && (
                          <OrderButtonIcon
                            icon={ucSynced.icon}
                            className="w-3.5 h-3.5 shrink-0"
                            style={{ color: ucSynced.iconColor }}
                          />
                        )}
                        {!ucSynced.iconOnly && <span>{ucSynced.label}</span>}
                      </button>
                    );
                  })()}
              </div>
            </div>
          );
        })() : null}
        {flowFooterTools.length > 0 && (
          <div
            data-block-footer-tools="1"
            onClick={(e) => e.stopPropagation()}
            style={
              shouldFrameUnifiedCard
                ? { borderTopColor: unifiedDividerColor }
                : { width: `${effStyle.widthPercent}%` }
            }
            className={
              shouldFrameUnifiedCard
                ? 'px-3.5 pb-3.5 pt-2.5 border-t space-y-2'
                : 'mx-auto mt-1.5 mb-2 space-y-2'
            }
          >
            {flowFooterTools.map((footerChild) =>
              renderPreviewBlock(footerChild, depth + 1, inheritedTextColor)
            )}
          </div>
        )}
        {freeFooterTools.map((footerChild) => {
          const pos = footerChild.content?.freePosition;
          const x = Math.max(4, Math.min(96, pos?.x ?? 50));
          const y = Math.max(4, Math.min(96, pos?.y ?? 50));
          return (
            <div
              key={footerChild.id}
              data-free-footer-child="1"
              onClick={(e) => e.stopPropagation()}
              style={{
                position: 'absolute',
                left: `${x}%`,
                top: `${y}%`,
                transform: 'translate(-50%, -50%)',
                zIndex: 25,
                maxWidth: '92%',
              }}
            >
              {renderPreviewBlock(footerChild, depth + 1, inheritedTextColor)}
            </div>
          );
        })}
      </div>
    );
  };

  const activePreviewBreakpoint = resolveViewportBreakpoint(previewSize.width);

  const renderPreviewBlockInner = (
    block: BuilderBlock,
    depth = 0,
    inheritedTextColor?: string,
    inUnifiedCard = false,
    inMergedContainerCard = false,
    extraTopInsetPx = 0
  ): React.ReactNode => {
    const s = resolveEffectiveBlockStyle(block.style, activePreviewBreakpoint);
    const isMergedInUnified = inUnifiedCard && isInnerCardBgMerged(block);
    const isMergedSelfCarded =
      inMergedContainerCard || (isMergedInUnified && isSelfCardedBlockType(block.type));
    const innerCardRadius = isMergedSelfCarded
      ? 0
      : inUnifiedCard && !isMergedInUnified
      ? Math.max(12, s.borderRadius || 16)
      : s.borderRadius;
    const useSeamlessInnerSurface =
      inMergedContainerCard ||
      (isMergedInUnified &&
        (block.type === 'floating_product_studio' || block.type === 'culinary_spin_slider'));
    const useSeamlessTopArch =
      inMergedContainerCard ||
      (isMergedInUnified && block.type === 'fnb_hero_slider');
    const padX = s.paddingX ?? s.padding;
    const padTop = s.paddingTop ?? s.padding;
    const padBottom = s.paddingBottom ?? s.padding;
    const padLeft = s.paddingLeft ?? padX;
    const padRight = s.paddingRight ?? padX;
    const marginTop = s.marginTop ?? 0;
    const isCircleImage = block.type === 'image' && block.content.imageShape === 'circle';
    const isHeroBanner = block.type === 'hero_profile' && (block.content.heroVariant ?? 'compact') === 'banner';
    const isHeroBrandBar = block.type === 'hero_profile' && block.content.heroVariant === 'brand_bar';
    const isHeroCompact = block.type === 'hero_profile' && !isHeroBanner;
    const outerTopInsetAdd =
      extraTopInsetPx > 0 &&
      !isHeroBanner &&
      !isHeroBrandBar &&
      !isMergedSelfCarded &&
      block.type !== 'image'
        ? extraTopInsetPx
        : 0;
    const resolvedTextColor = resolveBlockTextColor(s, project.theme, inheritedTextColor);
    const nextInheritedTextColor =
      s.useThemeTextColor === false
        ? s.textColor
        : s.useThemeTextColor === undefined &&
          s.textColor &&
          s.textColor.trim().toLowerCase() !== project.theme.textColor.trim().toLowerCase()
        ? s.textColor
        : inheritedTextColor;
    const resolvedFontFamily =
      resolveCssFontFamily(s.fontFamily) || resolveCssFontFamily(project.theme.fontFamily);
    const bgProps =
      isCircleImage || isHeroBanner
        ? { backgroundColor: 'transparent' }
        : resolveBackgroundInlineProps(s);
    const resolvedRadius =
      inUnifiedCard || inMergedContainerCard
        ? '0px'
        : isHeroCompact
        ? `${block.content.heroCardRadius ?? s.borderRadius}px`
        : isHeroBanner
        ? '0px'
        : s.shapePreset === 'circle' || s.shapePreset === 'pill'
        ? '9999px'
        : s.shapePreset === 'square'
        ? '0px'
        : `${s.borderRadius}px`;
    const isUnmergedFramedUnified =
      inUnifiedCard &&
      !isMergedInUnified &&
      isSelfCardedBlockType(block.type) &&
      padTop === 0 &&
      padBottom === 0 &&
      padLeft === 0 &&
      padRight === 0;
    const style: React.CSSProperties = {
      width: inUnifiedCard || inMergedContainerCard ? '100%' : `${s.widthPercent}%`,
      minHeight: isCircleImage ? '0px' : `${s.minHeight}px`,
      maxHeight: !isCircleImage && s.maxHeight && s.maxHeight > 0 ? `${s.maxHeight}px` : undefined,
      overflow: inMergedContainerCard
        ? 'visible'
        : !isCircleImage && s.maxHeight && s.maxHeight > 0
        ? 'hidden'
        : undefined,
      borderRadius: resolvedRadius,
      padding:
        isHeroBanner || isMergedSelfCarded
          ? '0px'
          : isUnmergedFramedUnified
          ? `${12 + outerTopInsetAdd}px 12px 12px 12px`
          : `${padTop + outerTopInsetAdd}px ${padRight}px ${padBottom}px ${padLeft}px`,
      marginTop: inUnifiedCard || inMergedContainerCard ? '0px' : `${marginTop}px`,
      marginBottom: inUnifiedCard || inMergedContainerCard ? '0px' : `${s.marginBottom}px`,
      textAlign: s.align,
      ...(inMergedContainerCard || (inUnifiedCard && !buildLinearGradientCss(s))
        ? { backgroundColor: 'transparent', backgroundImage: undefined }
        : bgProps),
      color: resolvedTextColor,
      fontFamily: resolvedFontFamily,
      fontSize: s.fontSize ? `${s.fontSize}px` : undefined,
      fontWeight: s.fontWeightCss ? Number(s.fontWeightCss) : undefined,
      lineHeight: s.lineHeight ? String(s.lineHeight) : undefined,
      letterSpacing: s.letterSpacing ? `${s.letterSpacing}px` : undefined,
      borderWidth:
        inUnifiedCard || inMergedContainerCard || isCircleImage || isHeroBanner
          ? '0px'
          : `${s.borderWidth}px`,
      borderStyle:
        !inUnifiedCard &&
        !inMergedContainerCard &&
        !isCircleImage &&
        !isHeroBanner &&
        s.borderWidth > 0
          ? 'solid'
          : 'none',
      borderColor: s.borderColor,
      boxShadow:
        inUnifiedCard || inMergedContainerCard || isCircleImage || isHeroBanner
          ? 'none'
          : shadowToCss(s.shadow, s.shadowColor, s.shadowSize),
      backdropFilter: !isCircleImage && s.blur > 0 ? `blur(${s.blur}px)` : undefined,
      boxSizing: 'border-box',
      marginLeft: 'auto',
      marginRight: 'auto',
    };

    if (block.type === 'container') {
      const layoutMode = block.content.containerLayoutMode || 'normal';
      const isCardStack3D = layoutMode === 'card_stack_3d';
      const isWidget3D =
        layoutMode === 'widget_3d_slider' || layoutMode === 'widget_3d_single';
      const isHSlider = layoutMode === 'slider_horizontal';
      const isVSlider = layoutMode === 'slider_vertical';
      const isSlider = isHSlider || isVSlider;
      const visibleItems = Math.max(1, Math.min(6, Number(block.content.sliderVisibleItems || 1)));
      const sliderGap = Math.max(0, Math.min(48, Number(block.content.sliderGap ?? 12)));
      const children = block.children ?? [];
      const showDots = block.content.sliderShowDots !== false;
      const sliderDotsPosition = block.content.sliderDotsPosition ?? 'below';
      const showScrollbar = Boolean(block.content.sliderShowScrollbar);
      const dotCount = Math.min(children.length, 6);

      if (isCardStack3D || isWidget3D) {
        const deckItems = children.map((child) => ({
          id: child.id,
          label: child.label,
          node: renderPreviewBlock(child, depth + 1, nextInheritedTextColor),
        }));
        const emptyFallback = isItemPreview ? (
          <div className="rounded-xl border-2 border-dashed border-slate-300/80 bg-slate-50/70 px-4 py-6 text-center text-xs font-medium text-slate-500">
            Pembungkus Animasi 3D · Tarik blok atau alat apa saja ke sini
          </div>
        ) : undefined;

        return (
          <div
            key={block.id}
            data-jump-title={block.label?.trim().toLowerCase() || undefined}
            data-container-mode={layoutMode}
            style={{
              ...style,
              overflowX: 'clip',
              overflowY: isCardStack3D ? 'hidden' : 'visible',
            }}
            className={`relative ${
              s.hoverLift ? 'transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg' : ''
            }`}
          >
            {isCardStack3D ? (
              <StackedCardDeck3D
                content={block.content}
                accentColor={project.theme.accentColor}
                items={deckItems}
                emptyNode={emptyFallback}
              />
            ) : (
              <AnimatedCardWrapper3D
                mode={layoutMode as 'widget_3d_slider' | 'widget_3d_single'}
                content={block.content}
                accentColor={project.theme.accentColor}
                items={deckItems}
                emptyNode={emptyFallback}
              />
            )}
          </div>
        );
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
      const isContainerMerged =
        !isSlider &&
        containerMergeInfo.merged &&
        Boolean(containerMergeInfo.primaryChild) &&
        Boolean(containerMergeInfo.directChild);
      const isPassthroughMergedWrapper =
        !isSlider &&
        !inMergedContainerCard &&
        !isContainerMerged &&
        isMergedCardPassthroughWrapper(block);
      const isIntermediateMergedWrapper =
        inMergedContainerCard &&
        !isSlider &&
        children.length === 1 &&
        !children.some(isSectionHeaderRowBlock) &&
        Boolean(findPrimaryMergedCardMatch(block));
      const isMergedLeafContainerCard =
        inMergedContainerCard && !isSlider && !isIntermediateMergedWrapper;
      const containerMergedSurface =
        isContainerMerged && containerMergeInfo.primaryChild
          ? resolveCardSurfaceStyle(containerMergeInfo.primaryChild, project.theme, {
              activeItemId: activeItemIdByBlockId[containerMergeInfo.primaryChild.id],
              fallbackTextColor: resolvedTextColor,
              outerContainer: block,
            })
          : null;
      const containerStyle: React.CSSProperties =
        isContainerMerged && containerMergedSurface
          ? {
              ...style,
              backgroundColor: containerMergedSurface.cardBg,
              backgroundImage: containerMergedSurface.cardBgImage,
              ...(containerMergedSurface.cssVars
                ? (containerMergedSurface.cssVars as React.CSSProperties)
                : {}),
              padding: containerMergeInfo.flushInner
                ? '0px'
                : padTop === 0 && padBottom === 0 && padLeft === 0 && padRight === 0
                ? '12px'
                : style.padding,
              overflow: 'hidden',
              transition: 'background-color 280ms ease',
            }
          : isPassthroughMergedWrapper
          ? {
              ...style,
              padding: '0px',
              backgroundColor: 'transparent',
              backgroundImage: undefined,
              border: 'none',
              boxShadow: 'none',
              minHeight: '0px',
              overflow: 'hidden',
            }
          : isMergedLeafContainerCard
          ? {
              ...style,
              padding:
                padTop === 0 && padBottom === 0 && padLeft === 0 && padRight === 0
                  ? '14px'
                  : `${padTop}px ${padRight}px ${padBottom}px ${padLeft}px`,
            }
          : style;

      return (
        <div
          key={block.id}
          data-merged-card-root={isContainerMerged ? '1' : undefined}
          data-jump-title={block.label?.trim().toLowerCase() || undefined}
          style={containerStyle}
          className={`relative ${
            s.hoverLift ? 'transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg' : ''
          }`}
        >
          {isHSlider ? (
            <div
              className={`flex flex-row overflow-x-auto touch-pan-x ${
                showScrollbar ? 'pb-1.5' : 'pb-0.5 no-scrollbar'
              }`}
              style={{
                gap: `${sliderGap}px`,
                scrollSnapType: block.content.sliderSnap !== false ? 'x mandatory' : undefined,
                WebkitOverflowScrolling: 'touch',
              }}
            >
              {children.map((child) => (
                <div
                  key={child.id}
                  style={{
                    flex: `0 0 calc((100% - ${Math.max(0, visibleItems - 1) * sliderGap}px) / ${visibleItems})`,
                    scrollSnapAlign: block.content.sliderSnap !== false ? 'start' : undefined,
                    minWidth: 0,
                  }}
                >
                  {renderPreviewBlock(child, depth + 1, nextInheritedTextColor)}
                </div>
              ))}
            </div>
          ) : isVSlider ? (
            <div
              className={`flex flex-col overflow-y-auto ${showScrollbar ? 'pr-1' : 'no-scrollbar'}`}
              style={{
                gap: `${sliderGap}px`,
                maxHeight: `${Math.max(220, s.maxHeight || 340)}px`,
                scrollSnapType: block.content.sliderSnap !== false ? 'y mandatory' : undefined,
              }}
            >
              {children.map((child) => (
                <div
                  key={child.id}
                  style={{
                    flexShrink: 0,
                    scrollSnapAlign: block.content.sliderSnap !== false ? 'start' : undefined,
                  }}
                >
                  {renderPreviewBlock(child, depth + 1, nextInheritedTextColor)}
                </div>
              ))}
            </div>
          ) : children.length === 0 && isItemPreview ? (
            <div className="rounded-xl border-2 border-dashed border-slate-300/80 bg-slate-50/70 px-4 py-6 text-center text-xs font-medium text-slate-500">
              Kotak Isi · Tarik teks, gambar, atau tombol ke sini
            </div>
          ) : isContainerMerged && containerMergedSurface && containerMergeInfo.directChild ? (
            (() => {
              const primaryDirectIdx = children.findIndex(
                (c) => c.id === containerMergeInfo.directChild?.id
              );
              const mergedBodyInherited = containerMergedSurface.isDarkBody
                ? '#FFFFFF'
                : nextInheritedTextColor;
              return children.map((child, childIdx) => {
                if (isMergedContainerHeaderChild(child, childIdx, primaryDirectIdx)) {
                  const adaptedHeader = applyMergedHeaderContrastToBlock(
                    child,
                    containerMergedSurface
                  );
                  return (
                    <div
                      key={child.id}
                      style={
                        containerMergeInfo.flushInner
                          ? {
                              position: 'relative',
                              zIndex: 35,
                              padding: containerMergedSurface.seamlessTopArch
                                ? '14px 16px 4px 16px'
                                : '14px 16px 6px 16px',
                              backgroundColor: containerMergedSurface.headerBg,
                              backgroundImage: containerMergedSurface.headerBgImage,
                              transition: 'background-color 280ms ease',
                            }
                          : {
                              position: 'relative',
                              zIndex: 35,
                              paddingBottom: '8px',
                            }
                      }
                    >
                      {renderPreviewBlock(
                        adaptedHeader,
                        depth + 1,
                        containerMergedSurface.headerTextColor
                      )}
                    </div>
                  );
                }
                if (child.id === containerMergeInfo.directChild?.id) {
                  return renderPreviewBlock(child, depth + 1, mergedBodyInherited, true);
                }
                return (
                  <div
                    key={child.id}
                    className={containerMergeInfo.flushInner ? 'px-3.5 py-2' : 'pt-2'}
                  >
                    {renderPreviewBlock(child, depth + 1, mergedBodyInherited)}
                  </div>
                );
              });
            })()
          ) : isIntermediateMergedWrapper ? (
            children.map((child) =>
              renderPreviewBlock(child, depth + 1, nextInheritedTextColor, true)
            )
          ) : isPassthroughMergedWrapper ? (
            children.map((child) =>
              renderPreviewBlock(
                {
                  ...child,
                  style: {
                    ...child.style,
                    marginTop: 0,
                    marginBottom: 0,
                    widthPercent: 100,
                  },
                },
                depth + 1,
                nextInheritedTextColor,
                false
              )
            )
          ) : (
            children.map((child) =>
              renderPreviewBlock(child, depth + 1, nextInheritedTextColor)
            )
          )}
          {isSlider && showDots && dotCount > 1 && (
            <div
              className={
                sliderDotsPosition === 'overlay'
                  ? 'absolute bottom-2.5 left-1/2 -translate-x-1/2 z-20 flex justify-center'
                  : 'mt-2 flex justify-center'
              }
            >
              <SlideIndicator
                count={dotCount}
                activeIndex={0}
                position={sliderDotsPosition}
                config={block.content.slideIndicator}
                accentColor={project.theme.accentColor}
                ariaLabel="Indikator slide wadah"
              />
            </div>
          )}
        </div>
      );
    }

    if (block.type === 'toggle_container') {
      const defaultOpen = Boolean(block.content.toggleDefaultOpen);
      const isOpen = openToggles[block.id] ?? defaultOpen;
      const showLabel = block.content.toggleShowLabel || 'Tampilkan Konten';
      const hideLabel = block.content.toggleHideLabel || showLabel;
      const btnBg = block.content.toggleButtonBg || project.theme.accentColor;
      const btnText = block.content.toggleButtonText || '#FFFFFF';
      const btnStyle = block.content.toggleButtonStyle ?? 'solid';
      const leftIcon = resolveButtonIcon(block.content.toggleButtonIcon, showLabel);

      return (
        <div key={block.id} style={style}>
          <button
            type="button"
            aria-expanded={isOpen}
            onClick={() => setOpenToggles((prev) => ({ ...prev, [block.id]: !isOpen }))}
            style={
              btnStyle === 'outline'
                ? {
                    backgroundColor: 'transparent',
                    color: btnBg,
                    border: `1.5px solid ${btnBg}`,
                    borderRadius: `${Math.min(s.borderRadius, 12)}px`,
                  }
                : {
                    backgroundColor: btnBg,
                    color: btnText,
                    borderRadius: `${Math.min(s.borderRadius, 12)}px`,
                  }
            }
            className="w-full py-2.5 px-3.5 text-sm font-semibold flex items-center justify-between gap-2 cursor-pointer transition-opacity hover:opacity-95"
          >
            <span className="inline-flex items-center gap-2 min-w-0">
              {(leftIcon !== 'none' || Boolean(sanitizeIconUrl(block.content.toggleButtonIconUrl))) && (
                <ButtonGlyph
                  icon={leftIcon}
                  iconUrl={block.content.toggleButtonIconUrl}
                  className="w-4 h-4 shrink-0"
                />
              )}
              <span className="truncate">{isOpen ? hideLabel : showLabel}</span>
            </span>
            <ChevronDown
              className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                isOpen ? 'rotate-180' : ''
              }`}
            />
          </button>
          {isOpen && (
            <div className="mt-3">
              {(block.children ?? []).map((child) =>
                renderPreviewBlock(child, depth + 1, nextInheritedTextColor)
              )}
            </div>
          )}
        </div>
      );
    }

    if (block.type === 'bottom_sheet') {
      const triggerStyle = block.content.sheetTriggerStyle ?? 'icon';
      const triggerLabel = block.content.sheetTriggerLabel ?? 'Lokasi Maps';
      const triggerSublabel = block.content.sheetTriggerSublabel ?? '';
      const triggerBg = block.content.sheetTriggerBg || project.theme.accentColor;
      const triggerText = block.content.sheetTriggerText || '#FFFFFF';
      const iconSize = Math.max(36, Math.min(72, block.content.sheetIconSize ?? 52));
      const glyphSize = Math.round(iconSize * 0.44);
      const triggerIcon = resolveButtonIcon(
        block.content.sheetTriggerIcon ?? 'map-pin',
        triggerLabel
      );
      const hasTriggerGlyph =
        triggerIcon !== 'none' || Boolean(sanitizeIconUrl(block.content.sheetTriggerIconUrl));
      const justifyClass =
        s.align === 'left'
          ? 'justify-start'
          : s.align === 'right'
          ? 'justify-end'
          : 'justify-center';

      return (
        <div key={block.id} style={style} className={`flex ${justifyClass}`}>
          {triggerStyle === 'icon' && (
            <button
              type="button"
              onClick={() => openBottomSheet(block.id)}
              className="inline-flex flex-col items-center gap-1.5 cursor-pointer group"
            >
              <span
                style={{
                  width: `${iconSize}px`,
                  height: `${iconSize}px`,
                  backgroundColor: triggerBg,
                  color: triggerText,
                }}
                className="rounded-full flex items-center justify-center shadow-md transition-transform group-hover:scale-105"
              >
                {hasTriggerGlyph ? (
                  <ButtonGlyph
                    icon={triggerIcon}
                    iconUrl={block.content.sheetTriggerIconUrl}
                    style={{ width: `${glyphSize}px`, height: `${glyphSize}px` }}
                  />
                ) : (
                  <PanelBottomOpen
                    style={{ width: `${glyphSize}px`, height: `${glyphSize}px` }}
                  />
                )}
              </span>
              {triggerLabel.trim() && (
                <span className="text-xs font-semibold leading-tight">{triggerLabel}</span>
              )}
              {triggerSublabel.trim() && (
                <span className="text-[11px] opacity-70 leading-tight">{triggerSublabel}</span>
              )}
            </button>
          )}

          {triggerStyle === 'pill' && (
            <button
              type="button"
              onClick={() => openBottomSheet(block.id)}
              style={{
                backgroundColor: triggerBg,
                color: triggerText,
              }}
              className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-full shadow-sm cursor-pointer transition-opacity hover:opacity-95"
            >
              {hasTriggerGlyph && (
                <ButtonGlyph
                  icon={triggerIcon}
                  iconUrl={block.content.sheetTriggerIconUrl}
                  className="w-4 h-4 shrink-0"
                />
              )}
              <span className="text-left min-w-0">
                <span className="block text-xs font-bold leading-tight truncate">
                  {triggerLabel || 'Buka Panel'}
                </span>
                {triggerSublabel.trim() && (
                  <span className="block text-[10px] opacity-85 leading-tight truncate mt-0.5">
                    {triggerSublabel}
                  </span>
                )}
              </span>
            </button>
          )}

          {triggerStyle === 'button' && (
            <button
              type="button"
              onClick={() => openBottomSheet(block.id)}
              style={{
                backgroundColor: triggerBg,
                color: triggerText,
                borderRadius: `${Math.min(s.borderRadius, 14)}px`,
              }}
              className="w-full py-2.5 px-4 text-sm font-semibold flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-opacity hover:opacity-95"
            >
              {hasTriggerGlyph && (
                <ButtonGlyph
                  icon={triggerIcon}
                  iconUrl={block.content.sheetTriggerIconUrl}
                  className="w-4 h-4 shrink-0"
                />
              )}
              <span className="truncate">{triggerLabel || 'Buka Bottom Sheet'}</span>
            </button>
          )}
        </div>
      );
    }

    if (block.type === 'menu_icon') {
      const shape = block.content.menuIconShape ?? s.shapePreset ?? 'circle';
      const radius =
        shape === 'circle' || shape === 'pill'
          ? '9999px'
          : shape === 'square'
          ? '0px'
          : `${Math.max(0, Math.min(48, block.content.menuIconRadius ?? s.borderRadius ?? 14))}px`;
      const size = Math.max(36, Math.min(160, block.content.menuIconSize ?? 64));
      const imgSize =
        typeof block.content.menuIconImageSize === 'number' &&
        Number.isFinite(block.content.menuIconImageSize) &&
        block.content.menuIconImageSize > 0
          ? Math.max(16, Math.min(160, Math.round(block.content.menuIconImageSize)))
          : null;
      const iconWidth = shape === 'pill' ? Math.round(size * 1.45) : size;
      const fit = block.content.menuIconImageFit ?? 'cover';
      const imgSrc = (block.content.menuIconImage ?? '').trim();
      const showLabel = block.content.menuIconShowLabel !== false;
      const iconLabel = block.content.menuIconLabel ?? 'Menu Icon';
      const bgColor = block.content.menuIconBg || project.theme.accentColor;
      const labelColor =
        s.useThemeTextColor === false
          ? s.textColor || block.content.menuIconTextColor || resolvedTextColor
          : block.content.menuIconTextColor || resolvedTextColor;
      const labelFontSize = s.fontSize
        ? s.fontSize
        : block.content.variant === 'h1'
        ? 18
        : block.content.variant === 'h2'
        ? 15
        : 12;
      const labelFontWeight = s.fontWeightCss
        ? Number(s.fontWeightCss)
        : block.content.fontWeight === 'bold'
        ? 700
        : block.content.fontWeight === 'normal'
        ? 400
        : 600;
      const resolvedMenuAction = resolveBlockAction(block);
      const isMenuPassive = resolvedMenuAction.type === 'none';
      const justifyClass =
        s.align === 'left'
          ? 'justify-start'
          : s.align === 'right'
          ? 'justify-end'
          : 'justify-center';

      return (
        <div key={block.id} style={style} className={`flex ${justifyClass}`}>
          <button
            type="button"
            onClick={() => {
              if (!isMenuPassive) triggerUniversalBlockAction(block);
            }}
            className={`inline-flex flex-col items-center gap-1.5 group ${
              isMenuPassive ? 'cursor-default' : 'cursor-pointer'
            }`}
          >
            <span
              style={{
                width: `${iconWidth}px`,
                height: `${size}px`,
                borderRadius: radius,
                backgroundColor: bgColor,
              }}
              className="flex items-center justify-center overflow-hidden shadow-md transition-transform group-hover:scale-105"
            >
              {imgSrc ? (
                <img
                  src={imgSrc}
                  alt={iconLabel}
                  referrerPolicy="no-referrer"
                  style={{
                    objectFit: fit,
                    width: imgSize ? `${imgSize}px` : '100%',
                    height: imgSize ? `${imgSize}px` : '100%',
                    transform:
                      typeof block.content.menuIconImageZoom === 'number' &&
                      Number.isFinite(block.content.menuIconImageZoom) &&
                      block.content.menuIconImageZoom !== 100
                        ? `scale(${Math.max(50, Math.min(250, block.content.menuIconImageZoom)) / 100})`
                        : undefined,
                    transformOrigin: 'center center',
                    transition: 'transform 160ms ease',
                  }}
                  className="block"
                />
              ) : (
                <Shapes
                  style={{
                    width: `${Math.round(size * 0.44)}px`,
                    height: `${Math.round(size * 0.44)}px`,
                    color: '#FFFFFF',
                  }}
                />
              )}
            </span>
            {showLabel && iconLabel.trim() && (
              <span
                style={{
                  color: labelColor,
                  fontSize: `${labelFontSize}px`,
                  fontWeight: labelFontWeight,
                  lineHeight: s.lineHeight ? String(s.lineHeight) : '1.25',
                  textAlign: s.align,
                }}
                className="leading-tight"
              >
                {iconLabel}
              </span>
            )}
          </button>
        </div>
      );
    }

    if (block.type === 'row') {
      const rowMode = block.content.rowLayoutMode ?? 'grid';
      const rowCols = Math.max(1, Math.min(20, block.content.rowColumns ?? 2));
      const rowColWidth = Math.max(80, Math.min(340, block.content.rowColumnWidth ?? 156));
      const rowColMinH = Math.max(0, Math.min(360, block.content.rowColumnMinHeight ?? 0));
      const rowGap = Math.max(0, Math.min(32, block.content.rowGap ?? 12));
      const rowChildren = block.children ?? [];

      if (rowMode === 'horizontal') {
        const activeDot = rowActiveDots[block.id] ?? 0;
        const showScrollbar = Boolean(block.content.rowShowScrollbar);
        const showDots = block.content.rowShowDots !== false;
        const hasPopoutChild = rowChildren.some(blockHasPopoutVisual);
        return (
          <div key={block.id} style={style} className="relative">
            <div
              ref={(el) => {
                rowTrackRefs.current[block.id] = el;
              }}
              onScroll={(e) => {
                const el = e.currentTarget;
                const maxScroll = Math.max(1, el.scrollWidth - el.clientWidth);
                const ratio = el.scrollLeft / maxScroll;
                const nextDot = ratio < 0.33 ? 0 : ratio <= 0.67 ? 1 : 2;
                setRowActiveDots((prev) =>
                  prev[block.id] === nextDot ? prev : { ...prev, [block.id]: nextDot }
                );
              }}
              style={{
                display: 'flex',
                flexDirection: 'row',
                flexWrap: 'nowrap',
                overflowX: 'auto',
                gap: `${rowGap}px`,
                alignItems: 'stretch',
                scrollSnapType: 'x proximity',
                WebkitOverflowScrolling: 'touch',
              }}
              className={`touch-pan-x ${
                hasPopoutChild
                  ? `pt-3 pr-5 pl-1 ${showScrollbar ? 'pb-6' : 'pb-5 no-scrollbar'}`
                  : showScrollbar
                  ? 'pb-2'
                  : 'pb-1 no-scrollbar'
              }`}
            >
              {rowChildren.map((child) => (
                <div
                  key={child.id}
                  style={{
                    flex: `0 0 ${rowColWidth}px`,
                    width: `${rowColWidth}px`,
                    minWidth: `${rowColWidth}px`,
                    minHeight: rowColMinH > 0 ? `${rowColMinH}px` : undefined,
                    scrollSnapAlign: 'start',
                    overflow: hasPopoutChild ? 'visible' : undefined,
                  }}
                  className="flex flex-col [&>*]:h-full"
                >
                  {renderPreviewBlock(child, depth + 1, nextInheritedTextColor)}
                </div>
              ))}
            </div>
            {showDots && rowChildren.length > 1 && (() => {
              const rowDotsPosition = block.content.rowDotsPosition ?? 'below';
              return (
                <div
                  className={
                    rowDotsPosition === 'overlay'
                      ? 'absolute bottom-2.5 left-1/2 -translate-x-1/2 z-20 flex justify-center'
                      : 'flex justify-center pt-2'
                  }
                >
                  <SlideIndicator
                    count={3}
                    activeIndex={activeDot}
                    displayTotal={rowChildren.length}
                    displayActiveIndex={Math.min(
                      rowChildren.length - 1,
                      activeDot === 0 ? 0 : activeDot === 2 ? rowChildren.length - 1 : Math.floor(rowChildren.length / 2)
                    )}
                    onSelect={(dotIdx) => {
                      const track = rowTrackRefs.current[block.id];
                      if (!track) return;
                      const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
                      const targetLeft =
                        dotIdx === 0 ? 0 : dotIdx === 1 ? maxScroll / 2 : maxScroll;
                      track.scrollTo({ left: targetLeft, behavior: 'smooth' });
                      setRowActiveDots((prev) => ({ ...prev, [block.id]: dotIdx }));
                    }}
                    position={rowDotsPosition}
                    config={block.content.slideIndicator}
                    accentColor={project.theme.accentColor}
                    ariaLabel="Indikator progress slide"
                    itemLabelPrefix="Slide posisi"
                    dataAttributes={{ 'data-row-dots': '3' }}
                  />
                </div>
              );
            })()}
          </div>
        );
      }

      if (rowMode === 'vertical') {
        const passMergedToSingleChild = inMergedContainerCard && rowChildren.length === 1;
        return (
          <div
            key={block.id}
            style={{
              ...style,
              display: 'flex',
              flexDirection: 'column',
              gap: `${rowGap}px`,
              alignItems: 'stretch',
            }}
          >
            {rowChildren.map((child) => (
              <div
                key={child.id}
                style={{ minHeight: rowColMinH > 0 ? `${rowColMinH}px` : undefined }}
                className="w-full min-w-0 flex flex-col [&>*]:h-full"
              >
                {renderPreviewBlock(
                  child,
                  depth + 1,
                  nextInheritedTextColor,
                  passMergedToSingleChild
                )}
              </div>
            ))}
          </div>
        );
      }

      const rowGridRows =
        typeof block.content.rowGridRows === 'number' && block.content.rowGridRows > 0
          ? Math.max(1, Math.min(10, Math.round(block.content.rowGridRows)))
          : 0;
      const passMergedToSingleGridChild = inMergedContainerCard && rowChildren.length === 1;
      return (
        <div
          key={block.id}
          style={{
            ...style,
            display: 'grid',
            gridTemplateColumns: passMergedToSingleGridChild
              ? 'minmax(0, 1fr)'
              : `repeat(${rowCols}, minmax(0, 1fr))`,
            gridTemplateRows:
              rowGridRows > 0
                ? `repeat(${rowGridRows}, minmax(${rowColMinH > 0 ? `${rowColMinH}px` : 'auto'}, 1fr))`
                : undefined,
            gap: `${rowGap}px`,
            alignItems: 'stretch',
          }}
        >
          {rowChildren.length === 0 && isItemPreview
            ? Array.from({ length: Math.min(rowCols, 4) }).map((_, colIdx) => (
                <div
                  key={`empty-col-${colIdx}`}
                  className="min-w-0 rounded-xl border-2 border-dashed border-slate-300/80 bg-slate-50/70 px-3 py-5 text-center text-[11px] font-medium text-slate-500"
                >
                  Kolom {colIdx + 1}
                </div>
              ))
            : rowChildren.map((child) => (
                <div
                  key={child.id}
                  style={{ minHeight: rowColMinH > 0 ? `${rowColMinH}px` : undefined }}
                  className="min-w-0 flex flex-col [&>*]:h-full"
                >
                  {renderPreviewBlock(
                    child,
                    depth + 1,
                    nextInheritedTextColor,
                    passMergedToSingleGridChild
                  )}
                </div>
              ))}
        </div>
      );
    }

    if (block.type === 'text') {
      if (!(block.content.text ?? '').trim()) return null;
      return (
        <div
          key={block.id}
          data-jump-title={(block.content.text ?? '').trim().toLowerCase()}
          style={{
            ...style,
            fontStyle: s.fontStyle ?? 'normal',
            ...buildLineClampStyle(s.maxLines),
          }}
          className={`leading-relaxed break-words whitespace-pre-line ${
            !s.fontSize
              ? block.content.variant === 'h1'
                ? 'text-xl'
                : block.content.variant === 'h2'
                ? 'text-base'
                : 'text-sm'
              : ''
          } ${
            !s.fontWeightCss
              ? block.content.fontWeight === 'bold'
                ? 'font-bold'
                : block.content.fontWeight === 'semibold'
                ? 'font-semibold'
                : 'font-normal'
              : ''
          }`}
        >
          {s.paragraphGap && s.paragraphGap > 0 && (block.content.text ?? '').includes('\n') ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: `${s.paragraphGap}px` }}>
              {(block.content.text ?? '').split('\n').map((line, i) => (
                <span key={i}>{line || '\u00A0'}</span>
              ))}
            </div>
          ) : (
            block.content.text
          )}
        </div>
      );
    }

    if (block.type === 'image') {
      const objPos = block.content.objectPosition ?? 'center';
      if (block.content.imageShape === 'circle') {
        const circleSize = Math.max(40, Math.min(280, block.content.circleSize ?? 112));
        const imageZoom = Math.max(40, Math.min(250, block.content.imageZoom ?? 100));
        const justifyClass =
          s.align === 'left'
            ? 'justify-start'
            : s.align === 'right'
            ? 'justify-end'
            : 'justify-center';
        return (
          <div key={block.id} style={style} className={`flex ${justifyClass}`}>
            <div
              className="overflow-hidden flex items-center justify-center shrink-0"
              style={{
                width: `${circleSize}px`,
                height: `${circleSize}px`,
                borderRadius: '9999px',
                backgroundColor:
                  s.backgroundColor && s.backgroundColor !== 'transparent'
                    ? s.backgroundColor
                    : '#F1F5F9',
                borderWidth: s.borderWidth > 0 ? `${s.borderWidth}px` : undefined,
                borderStyle: s.borderWidth > 0 ? 'solid' : undefined,
                borderColor: s.borderWidth > 0 ? s.borderColor : undefined,
                boxShadow: shadowToCss(s.shadow, s.shadowColor, s.shadowSize),
              }}
            >
              <img
                src={block.content.src}
                alt={block.content.alt || 'Foto Profil'}
                referrerPolicy="no-referrer"
                className="w-full h-full block"
                style={{
                  objectFit: block.content.objectFit ?? 'cover',
                  objectPosition: objPos,
                  transform: `scale(${imageZoom / 100})`,
                  transformOrigin: 'center center',
                }}
              />
            </div>
          </div>
        );
      }

      const rectZoom = Math.max(40, Math.min(250, block.content.imageZoom ?? 100));
      const isPngOrPopout = Boolean(
        block.content.imagePngMode ||
          block.content.imagePopoutEnabled ||
          block.content.imageDropShadowEnabled ||
          block.content.imageHoverFloat3D
      );
      if (isPngOrPopout) {
        const pop = resolveImagePopoutMetrics(block.content);
        return (
          <div
            key={block.id}
            style={{
              ...style,
              overflow: pop.enabled ? 'visible' : style.overflow,
            }}
          >
            <div
              className={`w-full h-full flex items-center justify-center lynk-png-float-wrap${
                pop.hoverFloat3D ? ' has-float-3d' : ''
              }`}
              style={{
                overflow: pop.enabled ? 'visible' : 'hidden',
                borderRadius: pop.enabled ? undefined : `${s.borderRadius}px`,
                aspectRatio:
                  block.content.aspectRatio && block.content.aspectRatio !== 'auto'
                    ? block.content.aspectRatio
                    : undefined,
                backgroundColor: 'transparent',
              }}
            >
              <img
                src={block.content.src}
                alt={block.content.alt || 'Gambar PNG'}
                referrerPolicy="no-referrer"
                className="w-full h-full block lynk-png-float-img"
                style={
                  {
                    objectFit: block.content.objectFit ?? 'contain',
                    objectPosition: objPos,
                    borderRadius: pop.enabled ? undefined : `${s.borderRadius}px`,
                    '--png-x': `${pop.offsetX}px`,
                    '--png-y': `${pop.offsetY}px`,
                    '--png-rot': `${pop.rotate}deg`,
                    '--png-scale': String(pop.scale),
                    '--png-shadow': pop.dropShadowCss,
                    '--png-shadow-hover': pop.hoverDropShadowCss,
                  } as React.CSSProperties
                }
              />
            </div>
          </div>
        );
      }
      return (
        <div key={block.id} style={style}>
          <div
            className="overflow-hidden w-full h-full flex items-center justify-center bg-slate-100/70"
            style={{
              borderRadius: `${s.borderRadius}px`,
              aspectRatio:
                block.content.aspectRatio && block.content.aspectRatio !== 'auto'
                  ? block.content.aspectRatio
                  : undefined,
            }}
          >
            <img
              src={block.content.src}
              alt={block.content.alt || 'Gambar'}
              referrerPolicy="no-referrer"
              className="w-full h-full block"
              style={{
                objectFit: block.content.objectFit ?? 'cover',
                objectPosition: objPos,
                borderRadius: `${s.borderRadius}px`,
                transform: rectZoom !== 100 ? `scale(${rectZoom / 100})` : undefined,
                transformOrigin: 'center center',
              }}
            />
          </div>
        </div>
      );
    }

    if (block.type === 'button') {
      const action = resolveBlockAction(block);
      const isCartLinkedBtn =
        (action.type === 'order_type' || action.type === 'cart') &&
        block.content.buttonSyncCartStyle !== false;
      const rawExtraButtons = block.content.cardActionButtons?.extraButtons;
      const hasExplicitExtraBtns = Boolean(
        rawExtraButtons && rawExtraButtons.some((b) => b.enabled !== false)
      );
      const cartSync =
        isCartLinkedBtn || hasExplicitExtraBtns
          ? resolveStandaloneToolButtonStyle({
              blockId: block.id,
              blockOrderButtonId: action.orderButtonId,
              cartCheckout: globalCartCheckout,
              theme: project.theme,
              fallbackLabel: block.content.label?.trim() || undefined,
              fallbackBg: block.content.buttonBg || project.theme.accentColor,
              fallbackTextColor: block.content.buttonText || '#FFFFFF',
              fallbackIcon: 'shopping-bag',
              preferBlockBgOverCenter: !isCartLinkedBtn,
              blockExtraButtons: rawExtraButtons,
              blockButtonsLayout: block.content.cardActionButtons?.buttonsLayout,
              fallbackWaPhone: resolveWhatsappCenter(project).mainPhone,
            })
          : null;
      if (cartSync && !cartSync.hasAnyVisibleButton) {
        return null;
      }
      if (cartSync && cartSync.extraButtons.some((b) => b.enabled)) {
        const btnItemId = `btn_${block.id}`;
        const btnPayload: CardActionItemPayload = {
          id: btnItemId,
          title:
            block.content.universalCartName?.trim() ||
            block.content.label?.trim() ||
            'Produk Pilihan',
          price: block.content.universalCartPrice?.trim() || 'Rp 0',
          url: action.url || '',
        };
        const btnPrimaryQty = cart.reduce(
          (sum, entry) =>
            entry.blockId === block.id &&
            entry.itemId === btnItemId &&
            (!cartSync.linkedOrderBtn?.id || entry.orderButtonId === cartSync.linkedOrderBtn.id)
              ? sum + entry.qty
              : sum,
          0
        );
        return (
          <div key={block.id} style={style}>
            <StandaloneToolActionBar
              synced={cartSync}
              activeQty={btnPrimaryQty}
              onPrimaryClick={() => {
                if (action.type !== 'none') triggerUniversalBlockAction(block);
              }}
              onIncQty={() => {
                if (action.type !== 'none') triggerUniversalBlockAction(block);
              }}
              onDecQty={() => {
                const match = cart.find(
                  (e) =>
                    e.blockId === block.id &&
                    e.itemId === btnItemId &&
                    (!cartSync.linkedOrderBtn?.id || e.orderButtonId === cartSync.linkedOrderBtn.id)
                );
                if (match) updateCartQty(match.key, -1);
              }}
              onExtraButtonClick={(btn) => executeExtraActionButton(block, btnPayload, btn)}
              getExtraButtonQty={(btn) => getExtraActionButtonQty(block.id, btnItemId, btn)}
              onExtraButtonIncQty={(btn) => executeExtraActionButton(block, btnPayload, btn)}
              onExtraButtonDecQty={(btn) => decExtraActionButtonQty(block.id, btnItemId, btn)}
            />
          </div>
        );
      }
      const btnLabel =
        cartSync && (cartSync.hasCustomItemStyle || !block.content.label?.trim())
          ? cartSync.label
          : block.content.label || cartSync?.label || 'Tautan';
      const leftIcon = resolveButtonIcon(block.content.buttonIcon, btnLabel);
      const btnGrad = buildLinearGradientCss(s);
      const isDisabled = Boolean(block.content.buttonDisabled);
      const disabledState = isDisabled ? block.content.buttonStateStyles?.disabled : undefined;
      const iconVisible = cartSync
        ? cartSync.icon !== 'none' &&
          !isSubLayerHidden(block, 'button_icon') &&
          !isSubLayerDeleted(block, 'button_icon')
        : !block.content.buttonHideIcon &&
          !isSubLayerHidden(block, 'button_icon') &&
          !isSubLayerDeleted(block, 'button_icon') &&
          (leftIcon !== 'none' || Boolean(sanitizeIconUrl(block.content.buttonIconUrl)));
      const textVisible = cartSync
        ? !cartSync.iconOnly &&
          !isSubLayerHidden(block, 'button_text') &&
          !isSubLayerDeleted(block, 'button_text')
        : !block.content.buttonHideText &&
          !isSubLayerHidden(block, 'button_text') &&
          !isSubLayerDeleted(block, 'button_text');

      const iconSizePx = Math.max(10, Math.min(40, block.content.buttonIconSize ?? 16));
      const iconSt = block.content.buttonIconStyle ?? block.content.subLayerStyles?.button_icon;
      const textSt = block.content.buttonTextStyle ?? block.content.subLayerStyles?.button_text;
      const btnJustifyContent: React.CSSProperties['justifyContent'] = cartSync?.iconOnly
        ? 'center'
        : s.align === 'left'
        ? 'flex-start'
        : s.align === 'right'
        ? 'flex-end'
        : 'center';
      const hasCartPad = Boolean(
        cartSync && (cartSync.paddingX !== undefined || cartSync.paddingY !== undefined)
      );
      const cartWrapJustify =
        cartSync?.buttonPosition === 'top-left' ||
        cartSync?.buttonPosition === 'middle-left' ||
        cartSync?.buttonPosition === 'bottom-left'
          ? 'justify-start'
          : cartSync?.buttonPosition === 'top-right' ||
            cartSync?.buttonPosition === 'middle-right' ||
            cartSync?.buttonPosition === 'bottom-right'
          ? 'justify-end'
          : 'justify-center';

      const btnInlineStyle: React.CSSProperties = {
        ...style,
        justifyContent: btnJustifyContent,
        backgroundColor:
          disabledState?.bg ??
          (cartSync
            ? cartSync.bgColor
            : btnGrad
            ? s.gradientColor1 || '#EA580C'
            : block.content.buttonBg ?? project.theme.accentColor),
        backgroundImage: disabledState?.bg || cartSync ? undefined : btnGrad || undefined,
        color:
          disabledState?.textColor ??
          (cartSync ? cartSync.textColor : textSt?.textColor ?? block.content.buttonText ?? '#FFFFFF'),
        borderColor: disabledState?.borderColor ?? style.borderColor,
        ...(cartSync?.iconOnly
          ? {
              borderRadius: '9999px',
              width: hasCartPad ? 'auto' : 40,
              height: hasCartPad ? 'auto' : 40,
              paddingLeft: hasCartPad ? cartSync.paddingX ?? 10 : 0,
              paddingRight: hasCartPad ? cartSync.paddingX ?? 10 : 0,
              paddingTop: hasCartPad ? cartSync.paddingY ?? 10 : 0,
              paddingBottom: hasCartPad ? cartSync.paddingY ?? 10 : 0,
            }
          : hasCartPad
          ? {
              width: cartSync?.paddingX !== undefined ? 'auto' : style.width,
              maxWidth: '100%',
              paddingLeft: cartSync?.paddingX ?? 18,
              paddingRight: cartSync?.paddingX ?? 18,
              paddingTop: cartSync?.paddingY ?? 10,
              paddingBottom: cartSync?.paddingY ?? 10,
            }
          : {}),
        opacity:
          disabledState?.opacity !== undefined
            ? disabledState.opacity / 100
            : isDisabled
            ? 0.55
            : style.opacity,
        transform:
          typeof disabledState?.scale === 'number' && disabledState.scale !== 100
            ? `scale(${disabledState.scale / 100})`
            : style.transform,
      };

      const iconNode = iconVisible && (
        <span
          title={block.content.buttonIconTooltip || undefined}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: cartSync
              ? cartSync.iconColor
              : block.content.buttonIconColor || iconSt?.textColor || undefined,
            backgroundColor:
              iconSt?.backgroundColor && iconSt.backgroundColor !== 'transparent'
                ? iconSt.backgroundColor
                : undefined,
            padding:
              typeof iconSt?.padding === 'number' && iconSt.padding > 0
                ? `${iconSt.padding}px`
                : undefined,
            borderRadius: iconSt?.borderRadius !== undefined ? `${iconSt.borderRadius}px` : undefined,
            opacity: iconSt?.opacity !== undefined ? iconSt.opacity / 100 : undefined,
            transform:
              iconSt?.transformRotate && iconSt.transformRotate !== 0
                ? `rotate(${iconSt.transformRotate}deg)`
                : undefined,
          }}
        >
          {cartSync ? (
            <OrderButtonIcon
              icon={cartSync.icon}
              style={{ width: `${iconSizePx}px`, height: `${iconSizePx}px`, color: cartSync.iconColor }}
              className="shrink-0"
            />
          ) : (
            <ButtonGlyph
              icon={leftIcon}
              iconUrl={block.content.buttonIconUrl}
              strokeWidth={block.content.buttonIconStrokeWidth ?? 2}
              style={{ width: `${iconSizePx}px`, height: `${iconSizePx}px` }}
              className="shrink-0"
            />
          )}
        </span>
      );

      const textNode = textVisible && (
        <span
          style={{
            fontFamily: textSt?.fontFamily ? resolveCssFontFamily(textSt.fontFamily) : undefined,
            fontSize: textSt?.fontSize ? `${textSt.fontSize}px` : undefined,
            fontWeight: textSt?.fontWeightCss ?? undefined,
            fontStyle: textSt?.fontStyle ?? undefined,
            lineHeight: textSt?.lineHeight ?? undefined,
            letterSpacing:
              textSt?.letterSpacing !== undefined ? `${textSt.letterSpacing}px` : undefined,
            textTransform: textSt?.textTransform ?? undefined,
            textDecoration: textSt?.textDecoration ?? undefined,
            color: cartSync ? cartSync.textColor : textSt?.textColor || undefined,
            opacity: textSt?.opacity !== undefined ? textSt.opacity / 100 : undefined,
          }}
        >
          {btnLabel}
        </span>
      );

      if (isDisabled) {
        return (
          <button
            key={block.id}
            type="button"
            disabled
            title={block.content.buttonTooltip || undefined}
            style={btnInlineStyle}
            className="flex items-center gap-2 py-3 px-4 font-semibold text-sm cursor-not-allowed"
          >
            {iconNode}
            {textNode}
          </button>
        );
      }

      if (action.type === 'url') {
        const safeHref = sanitizeExternalUrl(action.url, '');
        if (safeHref && safeHref !== '#') {
          return (
            <a
              key={block.id}
              href={safeHref}
              target={action.openInNewTab ? '_blank' : undefined}
              rel={action.openInNewTab ? 'noopener noreferrer' : undefined}
              title={block.content.buttonTooltip || undefined}
              style={btnInlineStyle}
              className="flex items-center gap-2 py-3 px-4 font-semibold text-sm hover:opacity-90 transition-opacity"
            >
              {iconNode}
              {textNode}
            </a>
          );
        }
      }

      const btnEl = (
        <button
          key={cartSync ? undefined : block.id}
          type="button"
          aria-label={btnLabel}
          title={block.content.buttonTooltip || undefined}
          onClick={() => {
            if (action.type !== 'none') triggerUniversalBlockAction(block);
          }}
          style={btnInlineStyle}
          className={`${
            cartSync && (cartSync.iconOnly || cartSync.paddingX !== undefined)
              ? 'inline-flex'
              : 'flex w-full'
          } items-center gap-2 ${
            hasCartPad || cartSync?.iconOnly ? '' : 'py-3 px-4'
          } font-semibold text-sm transition-opacity ${
            action.type === 'none' ? 'cursor-default' : 'cursor-pointer hover:opacity-90'
          }`}
        >
          {iconNode}
          {textNode}
        </button>
      );

      return cartSync ? (
        <div key={block.id} className={`w-full flex ${cartWrapJustify}`}>
          {btnEl}
        </div>
      ) : (
        btnEl
      );
    }

    if (block.type === 'form') {
      const done = submittedForms[block.id];
      const fields = hydrateDefaultFormFields(block);
      const blockValues: DynamicFormValues = formValuesMap[block.id] ?? (() => {
        const init: DynamicFormValues = {};
        fields.forEach((f) => {
          if (f.type === 'section') return;
          if (f.type === 'checkbox_group') init[f.id] = [];
          else if (f.defaultValue) init[f.id] = f.defaultValue;
        });
        return init;
      })();
      const blockFieldErrors = formFieldErrorsMap[block.id] ?? {};
      const chkEnabled = Boolean(block.content.formChecklistEnabled);
      const chkItems = (block.content.formChecklistItems ?? []).filter((x) => x.trim());
      const chkRule =
        block.content.formChecklistRule ||
        (block.content.formChecklistRequired ? 'required_consent_all' : 'optional');
      const chkReq = chkRule !== 'optional';
      const chkMin = Math.max(1, Number(block.content.formChecklistMinChoices || 1));
      const blockChkMap = formChecklistMap[block.id] ?? {};
      const blockErr = formErrors[block.id] ?? '';

      const setFieldVal = (fldId: string, val: string | string[]) => {
        const nextVals: DynamicFormValues = { ...blockValues, [fldId]: val };
        setFormValuesMap((prev) => ({ ...prev, [block.id]: nextVals }));
        const fldObj = fields.find((f) => f.id === fldId);
        if (fldObj) {
          const singleErr = validateDynamicFormField(fldObj, val, nextVals);
          setFormFieldErrorsMap((prev) => {
            const cur = { ...(prev[block.id] ?? {}) };
            if (singleErr) cur[fldId] = singleErr;
            else delete cur[fldId];
            return { ...prev, [block.id]: cur };
          });
        }
      };

      return (
        <form
          key={block.id}
          style={style}
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            const validation = validateDynamicForm(fields, blockValues);
            setFormFieldErrorsMap((prev) => ({
              ...prev,
              [block.id]: validation.fieldErrors,
            }));
            let firstErr = validation.firstError || '';
            if (!firstErr && chkEnabled && chkReq && chkItems.length > 0) {
              const checkedCount = chkItems.filter((_, idx) => Boolean(blockChkMap[idx])).length;
              const chkTitle = block.content.formChecklistTitle?.trim() || 'Persetujuan';
              if (chkRule === 'required_consent_all' && checkedCount < chkItems.length) {
                firstErr = `Wajib mencentang seluruh persetujuan pada "${chkTitle}".`;
              } else if (chkRule === 'required_multi' && checkedCount === 0) {
                firstErr = `Wajib memilih minimal satu item pada "${chkTitle}".`;
              } else if (chkRule === 'required_min_choices' && checkedCount < chkMin) {
                firstErr = `"${chkTitle}" wajib memilih minimal ${chkMin} pilihan.`;
              }
            }
            if (firstErr) {
              setFormErrors((prev) => ({ ...prev, [block.id]: firstErr }));
              setSubmittedForms((prev) => ({ ...prev, [block.id]: false }));
              return;
            }
            setFormErrors((prev) => ({ ...prev, [block.id]: '' }));
            setSubmittedForms((prev) => ({ ...prev, [block.id]: true }));
            if (!isItemPreview) {
              void trackAnalyticsEvent({
                projectId,
                projectTitle: project.title,
                slug: pub.slug,
                eventType: 'form_submit',
                ctaLabel: block.content.formTitle || 'Form Isian',
                isTest: !isLive,
              });
            }
          }}
          className="space-y-2.5 text-left"
        >
          {block.content.formTitle && (
            <div className="font-bold text-sm">{block.content.formTitle}</div>
          )}
          {fields.map((fld) => {
            if (!isDynamicFormFieldVisible(fld, blockValues)) return null;
            const rule = resolveFieldRequiredRule(fld);
            const isReq = rule !== 'optional';
            const fErr = blockFieldErrors[fld.id];
            const opts = (fld.options ?? []).map((o) => o.trim()).filter(Boolean);

            if (fld.type === 'section') {
              return (
                <div key={fld.id} className="pt-2 border-t border-slate-200/80 space-y-0.5">
                  <div className="text-xs font-bold">{fld.label || 'Bagian'}</div>
                  {fld.description && (
                    <div className="text-[11px] opacity-75">{fld.description}</div>
                  )}
                </div>
              );
            }

            const rawVal = blockValues[fld.id];
            const strVal = typeof rawVal === 'string' ? rawVal : '';
            const arrVal = Array.isArray(rawVal) ? rawVal : [];

            return (
              <div key={fld.id} className="space-y-1">
                <label className="block text-[11px] font-bold">
                  {fld.label || 'Kolom'}
                  {isReq && <span className="text-rose-600 ml-0.5">*</span>}
                </label>

                {fld.type === 'textarea' || fld.type === 'address' ? (
                  <textarea
                    rows={3}
                    value={strVal}
                    onChange={(e) => setFieldVal(fld.id, e.target.value)}
                    placeholder={fld.placeholder || ''}
                    className={`w-full px-3 py-2 rounded-lg border bg-white text-slate-900 text-xs outline-none resize-y ${
                      fErr ? 'border-rose-400 focus:border-rose-500' : 'border-slate-300 focus:border-blue-500'
                    }`}
                  />
                ) : fld.type === 'select' ? (
                  <select
                    value={strVal}
                    onChange={(e) => setFieldVal(fld.id, e.target.value)}
                    className={`w-full px-3 py-2 rounded-lg border bg-white text-slate-900 text-xs outline-none ${
                      fErr ? 'border-rose-400 focus:border-rose-500' : 'border-slate-300 focus:border-blue-500'
                    }`}
                  >
                    <option value="">{fld.placeholder || '-- Pilih --'}</option>
                    {opts.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : fld.type === 'radio' ? (
                  <div
                    className={`rounded-lg border p-2 space-y-1.5 bg-white text-slate-900 ${
                      fErr ? 'border-rose-400' : 'border-slate-300'
                    }`}
                  >
                    {(opts.length > 0 ? opts : ['Pilihan 1', 'Pilihan 2']).map((opt) => (
                      <label key={opt} className="flex items-center gap-2 text-xs cursor-pointer">
                        <input
                          type="radio"
                          name={`prev_${block.id}_${fld.id}`}
                          checked={strVal === opt}
                          onChange={() => setFieldVal(fld.id, opt)}
                          className="accent-emerald-600 cursor-pointer"
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                ) : fld.type === 'checkbox_group' ? (
                  <div
                    className={`rounded-lg border p-2 space-y-1.5 bg-white text-slate-900 ${
                      fErr ? 'border-rose-400' : 'border-slate-300'
                    }`}
                  >
                    {(opts.length > 0 ? opts : ['Pilihan 1', 'Pilihan 2']).map((opt) => {
                      const checked = arrVal.includes(opt);
                      return (
                        <label key={opt} className="flex items-start gap-2 text-xs cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              const next = e.target.checked
                                ? [...arrVal, opt]
                                : arrVal.filter((x) => x !== opt);
                              setFieldVal(fld.id, next);
                            }}
                            className="mt-0.5 accent-emerald-600 cursor-pointer"
                          />
                          <span>{opt}</span>
                        </label>
                      );
                    })}
                  </div>
                ) : fld.type === 'file' ? (
                  <input
                    type="file"
                    onChange={(e) => {
                      const fileName = e.target.files?.[0]?.name || '';
                      setFieldVal(fld.id, fileName);
                    }}
                    className={`w-full px-2.5 py-1.5 rounded-lg border bg-white text-slate-900 text-xs ${
                      fErr ? 'border-rose-400' : 'border-slate-300'
                    }`}
                  />
                ) : (
                  <input
                    type={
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
                        : 'text'
                    }
                    value={strVal}
                    onChange={(e) => setFieldVal(fld.id, e.target.value)}
                    placeholder={fld.placeholder || ''}
                    className={`w-full px-3 py-2 rounded-lg border bg-white text-slate-900 text-xs outline-none ${
                      fErr ? 'border-rose-400 focus:border-rose-500' : 'border-slate-300 focus:border-blue-500'
                    }`}
                  />
                )}

                {fld.helpText && (
                  <div className="text-[10.5px] opacity-70">{fld.helpText}</div>
                )}
                {fErr && (
                  <div className="text-[10.5px] font-semibold text-rose-600">{fErr}</div>
                )}
              </div>
            );
          })}
          {chkEnabled && chkItems.length > 0 && (
            <div
              style={{ borderColor: project.theme.borderColor }}
              className="rounded-lg border p-2.5 space-y-1.5"
            >
              <div className="text-[11px] font-bold">
                {block.content.formChecklistTitle?.trim() || 'Persetujuan / Checklist'}
                {chkReq ? ' *' : ''}
              </div>
              {chkItems.map((itemText, idx) => (
                <label key={`pchk_${idx}`} className="flex items-start gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(blockChkMap[idx])}
                    onChange={(e) => {
                      const nextChecked = e.target.checked;
                      setFormChecklistMap((prev) => ({
                        ...prev,
                        [block.id]: { ...(prev[block.id] ?? {}), [idx]: nextChecked },
                      }));
                    }}
                    className="mt-0.5 shrink-0 accent-emerald-600 cursor-pointer"
                  />
                  <span className="leading-snug">{itemText}</span>
                </label>
              ))}
            </div>
          )}
          {blockErr && (
            <div className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-[11px] font-semibold text-rose-700">
              {blockErr}
            </div>
          )}
          <button
            type="submit"
            style={{ backgroundColor: block.content.buttonColor ?? project.theme.accentColor }}
            className="w-full py-2.5 px-4 rounded-lg text-white text-xs font-semibold cursor-pointer hover:opacity-90"
          >
            {block.content.submitLabel || 'Kirim Formulir'}
          </button>
          {done && (
            <div className="text-xs font-medium text-emerald-600 pt-1">
              {block.content.successMessage || 'Data berhasil dikirim!'}
            </div>
          )}
        </form>
      );
    }

    if (block.type === 'divider') {
      return (
        <div key={block.id} style={style}>
          <hr
            style={{
              border: 'none',
              borderTopWidth: `${block.content.thickness ?? 1}px`,
              borderTopStyle: block.content.lineStyle ?? 'solid',
              borderTopColor: block.content.lineColor ?? project.theme.borderColor,
            }}
          />
        </div>
      );
    }

    if (
      block.type === 'youtube' ||
      block.type === 'facebook_video' ||
      block.type === 'tiktok_video' ||
      block.type === 'instagram_video'
    ) {
      return (
        <div key={block.id} style={style}>
          <CleanVideoEmbed
            platform={
              block.type === 'facebook_video'
                ? 'facebook'
                : block.type === 'tiktok_video'
                ? 'tiktok'
                : block.type === 'instagram_video'
                ? 'instagram'
                : 'youtube'
            }
            videoUrl={
              block.type === 'youtube'
                ? block.content.youtubeUrl
                : block.content.videoUrl
            }
            posterUrl={block.content.videoPoster}
            aspectRatio={
              block.content.videoAspectRatio ??
              block.content.youtubeAspectRatio ??
              (block.type === 'tiktok_video' || block.type === 'instagram_video' ? '9/16' : '16/9')
            }
            autoPlay={block.content.videoAutoplay ?? block.content.youtubeAutoplay ?? true}
            volume={block.content.videoVolume ?? block.content.youtubeVolume ?? 75}
            videoZoom={block.content.videoZoom ?? 100}
            muted={Boolean(block.content.videoMuted)}
            borderRadius={s.borderRadius}
            accentColor={project.theme.accentColor}
          />
        </div>
      );
    }

    if (block.type === 'catalog') {
      const layout = project.advanceOptions.blockLayout;
      const showSold = project.advanceOptions.showUnitSold;
      const detailEnabled =
        flowConfig.screens.product_detail && (block.content.catalogDetailEnabled ?? true);
      const peTypo = resolveProductTypography(s, block.content, project.theme);

      return (
        <div
          key={block.id}
          style={{ ...style, ...peTypo.container }}
          className={
            layout === 'grid'
              ? 'grid grid-cols-2 gap-2.5 text-left'
              : 'flex flex-col gap-2.5 text-left'
          }
        >
          {(block.content.catalogItems ?? []).map((item) => {
            const peVis = resolveProductElementsVisibility(block.content, 'catalog', {
              showUnitSold: showSold,
              hasItemData: {
                comparePrice: Boolean(item.comparePrice?.trim()),
                promoBadge: Boolean(item.promoBadge?.trim() || item.badge?.trim()),
                stock: Boolean(item.stockText?.trim()),
                shipping: Boolean(item.shippingText?.trim()),
                rating: Boolean(item.rating?.trim() || item.reviewCountText?.trim()),
              },
            });
            const peData = resolveProductElementData(item, block.content, peVis);
            const itemStateKey = `${block.id}::${item.id}`;
            const selectedVar = peVariantMap[itemStateKey] || peData.variants[0] || parseVariants(item.variants)[0] || '';
            const preQty = peQtyMap[itemStateKey] ?? 1;
            const liked = Boolean(peLikedMap[itemStateKey]);
            const soldText = showSold && peVis.rating ? ` · ${item.unitSold} terjual` : '';
            const fit = item.imageObjectFit ?? 'cover';
            const ratio = item.imageAspectRatio;
            const rawCatalogZoom = item.imageZoom ?? block.content.imageZoom;
            const catalogZoom =
              typeof rawCatalogZoom === 'number' &&
              Number.isFinite(rawCatalogZoom)
                ? Math.max(50, Math.min(250, rawCatalogZoom))
                : 100;
            const frameRatioStyle = (fallback?: string): React.CSSProperties => ({
              aspectRatio: ratio === 'auto' ? undefined : ratio ?? fallback,
            });
            const thumbImgStyle: React.CSSProperties = {
              objectFit: fit,
              transform: catalogZoom !== 100 ? `scale(${catalogZoom / 100})` : undefined,
              transformOrigin: 'center center',
              transition: 'transform 160ms ease',
            };
            const itemBtnStyle = resolveItemButtonStyle(
              globalCartCheckout,
              `${block.id}::${item.id}`,
              block.id
            );
            const itemButtons = resolveUnifiedCardButtons({
              blockType: 'catalog',
              blockId: block.id,
              itemId: item.id,
              content: block.content,
              cartCheckout: globalCartCheckout,
              themeAccent: project.theme.accentColor,
              fallbackWaNumber: resolveWhatsappCenter(project).mainPhone,
              legacyPrimaryLabel: itemBtnStyle?.label?.trim() || item.ctaLabel || '+ Keranjang',
              itemStyleOverride: itemBtnStyle,
            });
            const primaryOrderId = itemButtons.primary.orderButton?.id;
            const itemQty = cart.reduce((sum, entry) => {
              if (entry.blockId !== block.id || entry.itemId !== item.id) return sum;
              if (primaryOrderId && entry.orderButtonId) {
                return entry.orderButtonId === primaryOrderId ? sum + entry.qty : sum;
              }
              return entry.key.includes('@@') ? sum : sum + entry.qty;
            }, 0);
            const itemPayload: CardActionItemPayload = {
              id: item.id,
              title: item.title,
              price: item.price || 'Rp 0',
              image: item.image,
              description: item.description || item.subtitle,
              variant: selectedVar,
              url: item.url,
            };
            const effectiveAddQty = peVis.quantity ? preQty : 1;
            const triggerPrimary = () => {
              if (itemButtons.primary.destination === 'loop_pesanan' && effectiveAddQty > 1) {
                addToCart(block.id, item, selectedVar, effectiveAddQty, itemButtons.primary.orderButton?.id);
                return;
              }
              handleUnifiedCardPrimaryAction(block, { item: itemPayload, buttons: itemButtons });
            };
            const triggerSecondary = () =>
              handleUnifiedCardSecondaryAction(block, { item: itemPayload, buttons: itemButtons });
            const triggerExtra = (btn: ResolvedExtraCardActionSpec) =>
              executeExtraActionButton(block, itemPayload, btn);
            const getExtraQty = (btn: ResolvedExtraCardActionSpec) =>
              getExtraActionButtonQty(block.id, item.id, btn);
            const incExtraQty = (btn: ResolvedExtraCardActionSpec) =>
              executeExtraActionButton(block, itemPayload, btn);
            const decExtraQty = (btn: ResolvedExtraCardActionSpec) =>
              decExtraActionButtonQty(block.id, item.id, btn);
            const triggerInc = () =>
              addToCart(block.id, item, selectedVar, 1, itemButtons.primary.orderButton?.id);
            const triggerDec = () => {
              const match = cart.find(
                (e) =>
                  e.blockId === block.id &&
                  e.itemId === item.id &&
                  (primaryOrderId && e.orderButtonId
                    ? e.orderButtonId === primaryOrderId
                    : !e.key.includes('@@'))
              );
              if (match) updateCartQty(match.key, -1);
            };
            const showCatalogBar =
              peVis.cta && !itemButtons.isCardClickMode && itemButtons.hasVisibleButtons;
            const handleCardSurfaceClick = () => {
              if (itemButtons.isCardClickMode) {
                triggerPrimary();
              } else if (detailEnabled) {
                openProductDetail(block, item);
              }
            };
            const isCardClickable = itemButtons.isCardClickMode || detailEnabled;

            const badgeText = peData.promoBadge || item.badge?.trim() || '';
            const badgeNode =
              peVis.promoBadge && badgeText ? (
                <span
                  className="inline-block px-1.5 py-0.5 rounded text-[9px] font-bold text-white"
                  style={{ backgroundColor: project.theme.accentColor, ...peTypo.promoBadge }}
                >
                  {badgeText}
                </span>
              ) : null;

            const renderCatalogMeta = (opts: {
              skipPromo?: boolean;
              skipWishlist?: boolean;
              skipDescription?: boolean;
            }) => (
              <ProductMetaSupplement
                vis={peVis}
                data={peData}
                typo={peTypo}
                accentColor={project.theme.accentColor}
                compact
                skip={{
                  promoBadge: opts.skipPromo,
                  wishlist: opts.skipWishlist,
                  description: opts.skipDescription,
                  rating: Boolean(soldText && !peData.ratingText),
                }}
                selectedVariant={selectedVar}
                onSelectVariant={(v) => setPeVariantMap((p) => ({ ...p, [itemStateKey]: v }))}
                quantity={preQty}
                onChangeQuantity={(q) => setPeQtyMap((p) => ({ ...p, [itemStateKey]: q }))}
                isWishlisted={liked}
                onToggleWishlist={() =>
                  setPeLikedMap((p) => ({ ...p, [itemStateKey]: !p[itemStateKey] }))
                }
              />
            );

            if (layout === 'grid') {
              const cardContent = (
                <>
                  {badgeNode && (
                    <div className="absolute top-2 left-2 z-10">{badgeNode}</div>
                  )}
                  {peVis.media && (
                    <ProductWishlistIconOverlay
                      vis={peVis}
                      isWishlisted={liked}
                      onToggleWishlist={() =>
                        setPeLikedMap((p) => ({ ...p, [itemStateKey]: !p[itemStateKey] }))
                      }
                      compact
                      position="top-right"
                    />
                  )}
                  {peVis.media && (
                    <div
                      style={frameRatioStyle('1/1')}
                      className="w-full bg-slate-100 overflow-hidden"
                    >
                      <img
                        src={item.image}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        style={thumbImgStyle}
                        className="w-full h-full block"
                      />
                    </div>
                  )}
                  <div className="p-2.5 space-y-1.5 flex-1 flex flex-col justify-between">
                    <div className="space-y-1">
                      {peVis.title && (
                        <div style={peTypo.title} className="text-xs font-bold line-clamp-2">
                          {item.title}
                        </div>
                      )}
                      {peVis.price && (
                        <div
                          className="text-[11px] font-semibold tabular-nums mt-0.5"
                          style={{ color: project.theme.accentColor, ...peTypo.price }}
                        >
                          {item.price}
                          <span className="opacity-70 font-normal">{soldText}</span>
                        </div>
                      )}
                      {renderCatalogMeta({ skipPromo: Boolean(badgeNode), skipWishlist: peVis.media })}
                    </div>
                    {showCatalogBar && (
                      <UnifiedCardActionBar
                        buttons={itemButtons}
                        qty={itemQty}
                        dense
                        className="w-full"
                        onPrimaryClick={triggerPrimary}
                        onIncrement={triggerInc}
                        onDecrement={triggerDec}
                        onSecondaryClick={triggerSecondary}
                        onExtraButtonClick={triggerExtra}
                        getExtraButtonQty={getExtraQty}
                        onExtraButtonIncQty={incExtraQty}
                        onExtraButtonDecQty={decExtraQty}
                      />
                    )}
                  </div>
                </>
              );

              if (isCardClickable) {
                return (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    onClick={handleCardSurfaceClick}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleCardSurfaceClick();
                      }
                    }}
                    style={{
                      backgroundColor: project.theme.cardBg,
                      borderColor: project.theme.borderColor,
                    }}
                    className="rounded-xl border overflow-hidden flex flex-col relative hover:opacity-95 cursor-pointer text-left"
                  >
                    {cardContent}
                  </div>
                );
              }

              return (
                <a
                  key={item.id}
                  href={sanitizeExternalUrl(item.url, '#')}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    backgroundColor: project.theme.cardBg,
                    borderColor: project.theme.borderColor,
                  }}
                  className="rounded-xl border overflow-hidden flex flex-col relative hover:opacity-95"
                >
                  {cardContent}
                </a>
              );
            }

            if (layout === 'large-image') {
              const largeContent = (
                <>
                  {badgeNode && (
                    <div className="absolute top-2.5 left-2.5 z-10">{badgeNode}</div>
                  )}
                  {peVis.media && (
                    <ProductWishlistIconOverlay
                      vis={peVis}
                      isWishlisted={liked}
                      onToggleWishlist={() =>
                        setPeLikedMap((p) => ({ ...p, [itemStateKey]: !p[itemStateKey] }))
                      }
                      compact
                      position="top-right"
                    />
                  )}
                  {peVis.media && (
                    <div
                      style={frameRatioStyle('16/10')}
                      className="w-full bg-slate-100 overflow-hidden"
                    >
                      <img
                        src={item.image}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        style={thumbImgStyle}
                        className="w-full h-full block"
                      />
                    </div>
                  )}
                  <div className="p-3 space-y-2">
                    <div className="min-w-0 space-y-1">
                      {peVis.title && (
                        <div style={peTypo.title} className="text-xs font-bold truncate">
                          {item.title}
                        </div>
                      )}
                      {peVis.price && (
                        <div style={peTypo.price} className="text-[11px] opacity-75 tabular-nums">
                          {item.price}
                          {soldText}
                        </div>
                      )}
                      {renderCatalogMeta({ skipPromo: Boolean(badgeNode), skipWishlist: peVis.media })}
                    </div>
                    {showCatalogBar && (
                      <UnifiedCardActionBar
                        buttons={itemButtons}
                        qty={itemQty}
                        dense
                        className="w-full"
                        onPrimaryClick={triggerPrimary}
                        onIncrement={triggerInc}
                        onDecrement={triggerDec}
                        onSecondaryClick={triggerSecondary}
                        onExtraButtonClick={triggerExtra}
                        getExtraButtonQty={getExtraQty}
                        onExtraButtonIncQty={incExtraQty}
                        onExtraButtonDecQty={decExtraQty}
                      />
                    )}
                  </div>
                </>
              );

              if (isCardClickable) {
                return (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    onClick={handleCardSurfaceClick}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleCardSurfaceClick();
                      }
                    }}
                    style={{
                      backgroundColor: project.theme.cardBg,
                      borderColor: project.theme.borderColor,
                    }}
                    className="rounded-2xl border overflow-hidden block relative hover:opacity-95 cursor-pointer text-left"
                  >
                    {largeContent}
                  </div>
                );
              }

              return (
                <a
                  key={item.id}
                  href={sanitizeExternalUrl(item.url, '#')}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    backgroundColor: project.theme.cardBg,
                    borderColor: project.theme.borderColor,
                  }}
                  className="rounded-2xl border overflow-hidden block relative hover:opacity-95"
                >
                  {largeContent}
                </a>
              );
            }

            if (layout === 'compact') {
              return (
                <div
                  key={item.id}
                  onClick={itemButtons.isCardClickMode ? triggerPrimary : undefined}
                  style={{
                    backgroundColor: project.theme.cardBg,
                    borderColor: project.theme.borderColor,
                  }}
                  className={`rounded-xl border p-3 space-y-2.5${
                    itemButtons.isCardClickMode ? ' cursor-pointer' : ''
                  }`}
                >
                  <div
                    className={`flex items-center gap-2.5 ${detailEnabled ? 'cursor-pointer' : ''}`}
                    onClick={
                      !itemButtons.isCardClickMode && detailEnabled
                        ? () => openProductDetail(block, item)
                        : undefined
                    }
                  >
                    {peVis.media && (
                      <div
                        style={frameRatioStyle()}
                        className={
                          ratio && ratio !== 'auto'
                            ? 'w-14 rounded-lg bg-slate-100 shrink-0 overflow-hidden'
                            : 'w-12 h-12 rounded-lg bg-slate-100 shrink-0 overflow-hidden'
                        }
                      >
                        <img
                          src={item.image}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          style={thumbImgStyle}
                          className="w-full h-full block"
                        />
                      </div>
                    )}
                    <div className="min-w-0 flex-1 space-y-0.5">
                      {badgeNode && (
                        <div className="mb-0.5" style={{ textAlign: peTypo.promoBadge.textAlign }}>
                          {badgeNode}
                        </div>
                      )}
                      {peVis.title && (
                        <div style={peTypo.title} className="text-xs font-bold truncate">
                          {item.title}
                        </div>
                      )}
                      {peVis.price && (
                        <div style={peTypo.price} className="text-[11px] opacity-75 tabular-nums">
                          {item.price}
                          {soldText}
                        </div>
                      )}
                    </div>
                  </div>
                  {renderCatalogMeta({ skipPromo: Boolean(badgeNode) })}
                  {showCatalogBar && (
                    <UnifiedCardActionBar
                      buttons={itemButtons}
                      qty={itemQty}
                      dense
                      className="w-full"
                      onPrimaryClick={triggerPrimary}
                      onIncrement={triggerInc}
                      onDecrement={triggerDec}
                      onSecondaryClick={triggerSecondary}
                      onExtraButtonClick={triggerExtra}
                      getExtraButtonQty={getExtraQty}
                      onExtraButtonIncQty={incExtraQty}
                      onExtraButtonDecQty={decExtraQty}
                    />
                  )}
                </div>
              );
            }

            // default layout
            const catPos = itemButtons.buttonPosition;
            const catHasExtras = itemButtons.extraButtons.some((b) => b.enabled);
            const catSingleInline =
              showCatalogBar &&
              !itemButtons.secondary.enabled &&
              !catHasExtras &&
              (itemButtons.layout === 'compact' ||
                Boolean(itemButtons.primary.iconOnly) ||
                catPos === 'middle-right' ||
                catPos === 'bottom-right' ||
                catPos === 'middle-left');
            const defaultBody = (
              <div className="w-full space-y-2">
                <div className="flex items-center gap-3">
                  {peVis.media && (
                    <div
                      style={frameRatioStyle()}
                      className={
                        ratio && ratio !== 'auto'
                          ? 'w-16 rounded-lg bg-slate-100 shrink-0 overflow-hidden'
                          : 'w-14 h-14 rounded-lg bg-slate-100 shrink-0 overflow-hidden'
                      }
                    >
                      <img
                        src={item.image}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        style={thumbImgStyle}
                        className="w-full h-full block"
                      />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    {badgeNode && (
                      <div className="mb-0.5" style={{ textAlign: peTypo.promoBadge.textAlign }}>
                        {badgeNode}
                      </div>
                    )}
                    {peVis.title && (
                      <div style={peTypo.title} className="text-xs font-bold truncate">
                        {item.title}
                      </div>
                    )}
                    {peVis.description && item.subtitle && (
                      <div style={peTypo.description} className="text-[11px] opacity-70 truncate">
                        {item.subtitle}
                      </div>
                    )}
                    <div
                      className={`mt-1 ${
                        catSingleInline ? 'flex items-center justify-between gap-2' : ''
                      }`}
                    >
                      {catSingleInline && catPos === 'middle-left' && (
                        <UnifiedCardActionBar
                          buttons={itemButtons}
                          qty={itemQty}
                          dense
                          inline
                          className="shrink-0"
                          onPrimaryClick={triggerPrimary}
                          onIncrement={triggerInc}
                          onDecrement={triggerDec}
                          onSecondaryClick={triggerSecondary}
                          onExtraButtonClick={triggerExtra}
                          getExtraButtonQty={getExtraQty}
                          onExtraButtonIncQty={incExtraQty}
                          onExtraButtonDecQty={decExtraQty}
                        />
                      )}
                      {peVis.price && (
                        <div
                          className="text-[11px] font-semibold tabular-nums truncate"
                          style={{ color: project.theme.accentColor, ...peTypo.price }}
                        >
                          {item.price}
                          <span className="opacity-70 font-normal">{soldText}</span>
                        </div>
                      )}
                      {catSingleInline && catPos !== 'middle-left' && (
                        <UnifiedCardActionBar
                          buttons={itemButtons}
                          qty={itemQty}
                          dense
                          inline
                          className="shrink-0"
                          onPrimaryClick={triggerPrimary}
                          onIncrement={triggerInc}
                          onDecrement={triggerDec}
                          onSecondaryClick={triggerSecondary}
                          onExtraButtonClick={triggerExtra}
                          getExtraButtonQty={getExtraQty}
                          onExtraButtonIncQty={incExtraQty}
                          onExtraButtonDecQty={decExtraQty}
                        />
                      )}
                    </div>
                  </div>
                </div>
                {renderCatalogMeta({
                  skipPromo: Boolean(badgeNode),
                  skipDescription: Boolean(item.subtitle),
                })}
                {showCatalogBar && !catSingleInline && (
                  <UnifiedCardActionBar
                    buttons={itemButtons}
                    qty={itemQty}
                    dense
                    className="w-full"
                    onPrimaryClick={triggerPrimary}
                    onIncrement={triggerInc}
                    onDecrement={triggerDec}
                    onSecondaryClick={triggerSecondary}
                    onExtraButtonClick={triggerExtra}
                    getExtraButtonQty={getExtraQty}
                    onExtraButtonIncQty={incExtraQty}
                    onExtraButtonDecQty={decExtraQty}
                  />
                )}
              </div>
            );

            if (isCardClickable) {
              return (
                <div
                  key={item.id}
                  role="button"
                  tabIndex={0}
                  onClick={handleCardSurfaceClick}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleCardSurfaceClick();
                    }
                  }}
                  style={{
                    backgroundColor: project.theme.cardBg,
                    borderColor: project.theme.borderColor,
                  }}
                  className="rounded-xl border p-2.5 hover:opacity-95 cursor-pointer text-left"
                >
                  {defaultBody}
                </div>
              );
            }

            return (
              <a
                key={item.id}
                href={sanitizeExternalUrl(item.url, '#')}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  backgroundColor: project.theme.cardBg,
                  borderColor: project.theme.borderColor,
                }}
                className="rounded-xl border p-2.5 block hover:opacity-95"
              >
                {defaultBody}
              </a>
            );
          })}
        </div>
      );
    }

    if (block.type === 'social') {
      const visibleItems = (block.content.socialItems ?? []).filter((item) => item.visible);
      if (visibleItems.length === 0) return null;

      const socialStyle = block.content.socialStyle ?? 'filled';
      const socialShape = block.content.socialShape ?? 'circle';
      const { boxSize, iconSize, gap } = resolveSocialMetrics(block.content);
      const useBrand = block.content.socialUseBrandColors ?? true;
      const customColor = block.content.socialColor ?? project.theme.accentColor;

      const justifyClass =
        s.align === 'left'
          ? 'justify-start'
          : s.align === 'right'
          ? 'justify-end'
          : 'justify-center';

      const shapeClass = socialShape === 'rounded' ? 'rounded-xl' : 'rounded-full';

      return (
        <div
          key={block.id}
          style={{ ...style, gap: `${gap}px` }}
          className={`flex flex-wrap items-center ${justifyClass}`}
        >
          {visibleItems.map((item) => {
            const meta = SOCIAL_PLATFORMS[item.platform];
            const activeColor = useBrand ? meta.brandColor : customColor;
            const itemStyle: React.CSSProperties = {
              width: `${boxSize}px`,
              height: `${boxSize}px`,
              ...(socialStyle === 'filled'
                ? { backgroundColor: activeColor, color: '#FFFFFF' }
                : socialStyle === 'outline'
                ? {
                    backgroundColor: 'transparent',
                    color: activeColor,
                    border: `1.5px solid ${activeColor}`,
                  }
                : { backgroundColor: 'transparent', color: activeColor }),
            };

            return (
              <a
                key={item.id}
                href={sanitizeExternalUrl(item.url, '#')}
                target="_blank"
                rel="noopener noreferrer"
                title={meta.label}
                aria-label={meta.label}
                style={itemStyle}
                className={`${shapeClass} inline-flex items-center justify-center hover:opacity-85 transition-opacity shrink-0`}
              >
                <SocialGlyph
                  platform={item.platform}
                  className=""
                  style={{ width: `${iconSize}px`, height: `${iconSize}px` }}
                />
              </a>
            );
          })}
        </div>
      );
    }

    if (block.type === 'social_follower') {
      return (
        <div key={block.id} style={style}>
          <SocialFollowerList
            accounts={block.content.socialFollowerAccounts ?? []}
            gap={block.content.socialFollowerGap ?? 10}
            borderRadius={s.borderRadius}
            cardBg={
              s.backgroundColor && s.backgroundColor !== 'transparent'
                ? s.backgroundColor
                : project.theme.cardBg
            }
            borderColor={s.borderWidth > 0 ? s.borderColor : project.theme.borderColor}
            textColor={resolvedTextColor}
            accentColor={project.theme.accentColor}
          />
        </div>
      );
    }

    if (block.type === 'carousel') {
      return (
        <div key={block.id} style={style}>
          <PhotoCarousel
            items={block.content.carouselItems ?? []}
            aspectRatio={block.content.carouselAspectRatio ?? '4/5'}
            heightPx={block.content.carouselHeightPx}
            widthPx={block.content.carouselWidthPx}
            objectFit={block.content.carouselObjectFit ?? 'cover'}
            borderRadius={s.borderRadius}
            cardBg={project.theme.cardBg}
            borderColor={project.theme.borderColor}
            textColor={resolvedTextColor}
            accentColor={project.theme.accentColor}
            align={s.align}
            showDots={block.content.carouselShowDots !== false}
            dotsPosition={block.content.carouselDotsPosition ?? 'below'}
            slideIndicator={block.content.slideIndicator}
            showArrows={block.content.carouselShowArrows !== false}
            showScrollbar={Boolean(block.content.carouselShowScrollbar)}
            imageZoom={block.content.imageZoom}
          />
        </div>
      );
    }

    if (block.type === 'social_feed') {
      return (
        <div key={block.id} style={style}>
          <SocialFeedCard
            platform={block.content.socialFeedPlatform ?? 'instagram'}
            avatar={block.content.socialFeedAvatar}
            accountName={block.content.socialFeedAccountName ?? 'Nama Usaha Anda'}
            handle={block.content.socialFeedHandle ?? '@namausaha'}
            accountUrl={block.content.socialFeedAccountUrl}
            verified={block.content.socialFeedVerified ?? true}
            followers={block.content.socialFeedFollowers}
            followersLabel={block.content.socialFeedFollowersLabel}
            bio={block.content.socialFeedBio}
            followLabel={block.content.socialFeedFollowLabel}
            aspectRatio={block.content.socialFeedRatio ?? '4/5'}
            posts={block.content.socialFeedPosts ?? []}
            borderRadius={s.borderRadius}
            borderColor={project.theme.borderColor}
            textColor={resolvedTextColor}
            accentColor={project.theme.accentColor}
            showDots={block.content.socialFeedShowDots !== false}
            dotsPosition={block.content.socialFeedDotsPosition ?? 'below'}
            slideIndicator={block.content.slideIndicator}
            imageZoom={block.content.imageZoom}
          />
        </div>
      );
    }

    if (block.type === 'maps_place') {
      return (
        <div key={block.id} style={style}>
          <MapsPlaceCard
            photoUrl={block.content.mapsPhotoUrl ?? ''}
            photoBadgeLabel={block.content.mapsPhotoBadgeLabel}
            photoRatio={block.content.mapsPhotoRatio}
            title={block.content.mapsTitle ?? 'Nama Lokasi'}
            rating={block.content.mapsRating}
            reviewCount={block.content.mapsReviewCount}
            service={block.content.mapsService}
            accessible={block.content.mapsAccessible}
            servicesList={block.content.mapsServicesList}
            address={block.content.mapsAddress}
            mapsUrl={block.content.mapsUrl}
            buttonLabel={block.content.mapsButtonLabel}
            borderRadius={s.borderRadius}
            textColor={resolvedTextColor}
            borderColor={project.theme.borderColor}
            accentColor={project.theme.accentColor}
            align={s.align}
            imageZoom={block.content.imageZoom}
          />
        </div>
      );
    }

    if (block.type === 'training_catalog') {
      return (
        <div key={block.id} style={style}>
          <TrainingCatalogCard
            blockId={block.id}
            content={block.content}
            blockStyle={s}
            borderRadius={s.borderRadius}
            cardBg={project.theme.cardBg}
            borderColor={project.theme.borderColor}
            textColor={resolvedTextColor}
            accentColor={project.theme.accentColor}
            align={s.align}
            cartCheckout={globalCartCheckout}
            theme={project.theme}
            onTrackWaClick={(label, href, orderVal) =>
              recordPreviewWaClick(label, href, orderVal)
            }
          />
        </div>
      );
    }

    if (block.type === 'hero_profile') {
      const heroChildren = block.children ?? [];
      const heroPos = block.content.heroChildrenPosition ?? 'on_cover';
      const isOnCover =
        (block.content.heroVariant ?? 'compact') === 'banner' &&
        (heroPos === 'on_cover' || heroPos === 'overlap_cover');
      const childInheritedColor = isOnCover ? '#FFFFFF' : resolvedTextColor;
      const heroChildrenSlot =
        heroChildren.length > 0 ? (
          <div className="space-y-1.5">
            {heroChildren.map((ch) => renderPreviewBlock(ch, depth + 1, childInheritedColor))}
          </div>
        ) : undefined;
      if (block.content.heroVariant === 'brand_bar' && block.content.heroBarRole === 'secondary') {
        return null;
      }
      const isStickyPrimaryBar =
        block.content.heroVariant === 'brand_bar' && Boolean(block.content.heroBarSticky);
      return (
        <div
          key={block.id}
          style={{
            ...style,
            ...(isStickyPrimaryBar
              ? {
                  position: 'sticky',
                  top: `${Math.max(0, block.content.heroBarTopOffset ?? 0)}px`,
                  zIndex: 25,
                }
              : undefined),
          }}
        >
          <HeroProfileCard
            block={block}
            theme={project.theme}
            resolvedTextColor={resolvedTextColor}
            childrenSlot={heroChildrenSlot}
            cartCount={totalCartCount}
            topSafeInsetPx={isHeroBanner || isHeroBrandBar ? extraTopInsetPx : 0}
            onOpenCart={() => setSubPage({ type: 'cart' })}
            onOpenWa={() => openHeroBarWa(block)}
            onOpenConsult={() => openFirstConsultOrWa(block)}
            onOpenProfile={() => openHeroBarProfile(block)}
          />
        </div>
      );
    }

    if (block.type === 'category_tabs') {
      return (
        <div key={block.id} style={style}>
          <CategoryJumpTabs
            block={block}
            theme={project.theme}
            activeId={
              Object.prototype.hasOwnProperty.call(activeCategoryTabs, block.id)
                ? activeCategoryTabs[block.id]
                : null
            }
            onSelect={(catItem: CategoryJumpItem) => {
              handlePreviewCategorySelect(block, catItem);
            }}
          />
        </div>
      );
    }

    if (block.type === 'fnb_catalog') {
      const fnbBlockQtyMap: Record<string, number> = {};
      for (const entry of cart) {
        if (entry.blockId === block.id) {
          fnbBlockQtyMap[entry.itemId] = (fnbBlockQtyMap[entry.itemId] ?? 0) + entry.qty;
        }
      }
      const fallbackWa = resolveWhatsappCenter(project).mainPhone;
      return (
        <div key={block.id} style={style}>
          <FnbCatalogCard
            block={block}
            theme={project.theme}
            cartCheckout={globalCartCheckout}
            fallbackWaNumber={fallbackWa}
            cartQtyLookup={fnbBlockQtyMap}
            getItemButtonStyle={(itemId) =>
              resolveItemButtonStyle(globalCartCheckout, `${block.id}::${itemId}`, block.id)
            }
            renderChildNode={(ch) => renderPreviewBlock(ch, depth + 1, resolvedTextColor)}
            onAddItem={(item: FnbMenuItem) => {
              addToCart(block.id, toCatalogLikeItem(item), '', 1);
            }}
            onIncrementItem={(item: FnbMenuItem) => {
              addToCart(block.id, toCatalogLikeItem(item), '', 1);
            }}
            onDecrementItem={(item: FnbMenuItem) => {
              const targetKey = `${block.id}::${item.id}::`;
              updateCartQty(targetKey, -1);
            }}
            onCardPrimaryAction={(p) => handleUnifiedCardPrimaryAction(block, p)}
            onCardSecondaryAction={(p) => handleUnifiedCardSecondaryAction(block, p)}
          />
        </div>
      );
    }

    if (block.type === 'fnb_hero_slider') {
      const toSliderCatalogItem = (it: FnbHeroSlideItem): CatalogItem => ({
        id: it.id,
        title: it.title,
        subtitle: it.subtitle || '',
        description: it.description || it.subtitle || '',
        price: it.price || 'Rp 0',
        ctaLabel: 'Tambah',
        url: it.url || '',
        image: it.image || '',
        unitSold: 0,
      });
      const sliderQtyMap: Record<string, number> = {};
      for (const entry of cart) {
        if (entry.blockId === block.id) {
          sliderQtyMap[`${entry.itemId}::${entry.variant}`] =
            (sliderQtyMap[`${entry.itemId}::${entry.variant}`] ?? 0) + entry.qty;
          sliderQtyMap[entry.itemId] = (sliderQtyMap[entry.itemId] ?? 0) + entry.qty;
        }
      }
      const totalCartBadge = cart.reduce((sum, e) => sum + e.qty, 0);
      return (
        <div key={block.id} style={style}>
          <FnbHeroSlider
            blockId={block.id}
            content={block.content}
            blockStyle={s}
            theme={project.theme}
            cartCheckout={globalCartCheckout}
            fallbackWaNumber={resolveWhatsappCenter(project).mainPhone}
            borderRadius={innerCardRadius}
            seamlessTopArch={useSeamlessTopArch}
            getItemButtonStyle={(itemId) =>
              resolveItemButtonStyle(globalCartCheckout, `${block.id}::${itemId}`, block.id)
            }
            cartQtyMap={sliderQtyMap}
            totalCartCount={totalCartBadge}
            onActiveItemChange={(itemId) => {
              setActiveItemIdByBlockId((prev) =>
                prev[block.id] === itemId ? prev : { ...prev, [block.id]: itemId }
              );
            }}
            onAddCart={(item, variant) => {
              addToCart(block.id, toSliderCatalogItem(item), variant, 1);
            }}
            onIncCart={(item, variant) => {
              addToCart(block.id, toSliderCatalogItem(item), variant, 1);
            }}
            onDecCart={(item, variant) => {
              const targetKey = `${block.id}::${item.id}::${variant}`;
              updateCartQty(targetKey, -1);
            }}
            onOpenCart={() => setSubPage({ type: 'cart', blockId: block.id })}
            onAdminCtaClick={(item) => handleAdminCtaClick(block, item.title, item.price)}
            onCardPrimaryAction={(p) => handleUnifiedCardPrimaryAction(block, p)}
            onCardSecondaryAction={(p) => handleUnifiedCardSecondaryAction(block, p)}
          />
        </div>
      );
    }

    if (block.type === 'culinary_spin_slider') {
      const toCulinaryCatalogItem = (it: FnbHeroSlideItem): CatalogItem => ({
        id: it.id,
        title: it.title,
        subtitle: it.subtitle || '',
        description: it.description || it.subtitle || '',
        price: it.price || 'Rp 0',
        ctaLabel: 'Tambah',
        url: it.url || '',
        image: it.image || '',
        unitSold: 0,
      });
      const sliderQtyMap: Record<string, number> = {};
      for (const entry of cart) {
        if (entry.blockId === block.id) {
          sliderQtyMap[`${entry.itemId}::${entry.variant}`] =
            (sliderQtyMap[`${entry.itemId}::${entry.variant}`] ?? 0) + entry.qty;
          sliderQtyMap[entry.itemId] = (sliderQtyMap[entry.itemId] ?? 0) + entry.qty;
        }
      }
      const totalCartBadge = cart.reduce((sum, e) => sum + e.qty, 0);
      return (
        <div key={block.id} style={style}>
          <CulinarySpinSlider
            blockId={block.id}
            content={block.content}
            blockStyle={s}
            theme={project.theme}
            cartCheckout={globalCartCheckout}
            fallbackWaNumber={resolveWhatsappCenter(project).mainPhone}
            borderRadius={innerCardRadius}
            seamlessSurface={useSeamlessInnerSurface}
            getItemButtonStyle={(itemId) =>
              resolveItemButtonStyle(globalCartCheckout, `${block.id}::${itemId}`, block.id)
            }
            cartQtyMap={sliderQtyMap}
            totalCartCount={totalCartBadge}
            onActiveItemChange={(itemId) => {
              setActiveItemIdByBlockId((prev) =>
                prev[block.id] === itemId ? prev : { ...prev, [block.id]: itemId }
              );
            }}
            onAddCart={(item, variant) => {
              addToCart(block.id, toCulinaryCatalogItem(item), variant, 1);
            }}
            onIncCart={(item, variant) => {
              addToCart(block.id, toCulinaryCatalogItem(item), variant, 1);
            }}
            onDecCart={(item, variant) => {
              const targetKey = `${block.id}::${item.id}::${variant}`;
              updateCartQty(targetKey, -1);
            }}
            onOpenCart={() => setSubPage({ type: 'cart', blockId: block.id })}
            onAdminCtaClick={(item) => handleAdminCtaClick(block, item.title, item.price)}
            onCardPrimaryAction={(p) => handleUnifiedCardPrimaryAction(block, p)}
            onCardSecondaryAction={(p) => handleUnifiedCardSecondaryAction(block, p)}
          />
        </div>
      );
    }

    if (block.type === 'floating_product_studio') {
      const toStudioCatalogItem = (it: FnbHeroSlideItem): CatalogItem => ({
        id: it.id,
        title: it.title,
        subtitle: it.subtitle || '',
        description: it.description || it.subtitle || '',
        price: it.price || 'Rp 0',
        ctaLabel: 'Tambah',
        url: it.url || '',
        image: it.image || '',
        unitSold: 0,
      });
      const sliderQtyMap: Record<string, number> = {};
      for (const entry of cart) {
        if (entry.blockId === block.id) {
          sliderQtyMap[`${entry.itemId}::${entry.variant}`] =
            (sliderQtyMap[`${entry.itemId}::${entry.variant}`] ?? 0) + entry.qty;
          sliderQtyMap[entry.itemId] = (sliderQtyMap[entry.itemId] ?? 0) + entry.qty;
        }
      }
      const totalCartBadge = cart.reduce((sum, e) => sum + e.qty, 0);
      return (
        <div key={block.id} style={style}>
          <FloatingProductStudio
            blockId={block.id}
            content={block.content}
            blockStyle={s}
            theme={project.theme}
            cartCheckout={globalCartCheckout}
            fallbackWaNumber={resolveWhatsappCenter(project).mainPhone}
            borderRadius={innerCardRadius}
            seamlessSurface={useSeamlessInnerSurface}
            defaultPrimaryLabel={
              resolveBlockOrderButton(
                globalCartCheckout,
                block.content.cardActionButtons?.orderButtonId
              )?.label || trackButtonDefaults.label
            }
            getItemButtonStyle={(itemId) =>
              resolveItemButtonStyle(globalCartCheckout, `${block.id}::${itemId}`, block.id)
            }
            cartQtyMap={sliderQtyMap}
            totalCartCount={totalCartBadge}
            onActiveItemChange={(itemId) => {
              setActiveItemIdByBlockId((prev) =>
                prev[block.id] === itemId ? prev : { ...prev, [block.id]: itemId }
              );
            }}
            renderExtraBlock={(ch) =>
              renderPreviewBlock(ch, depth + 1, block.content.studioTextColor || '#FFFFFF')
            }
            onAddCart={(item, variant) => {
              addToCart(block.id, toStudioCatalogItem(item), variant, 1);
            }}
            onIncCart={(item, variant) => {
              addToCart(block.id, toStudioCatalogItem(item), variant, 1);
            }}
            onDecCart={(item, variant) => {
              const targetKey = `${block.id}::${item.id}::${variant}`;
              updateCartQty(targetKey, -1);
            }}
            onOpenCart={() => setSubPage({ type: 'cart', blockId: block.id })}
            onAdminCtaClick={(item) => handleAdminCtaClick(block, item.title, item.price)}
            onCardPrimaryAction={(p) => handleUnifiedCardPrimaryAction(block, p)}
            onCardSecondaryAction={(p) => handleUnifiedCardSecondaryAction(block, p)}
          />
        </div>
      );
    }

    if (block.type === 'interactive_box_showcase') {
      const toBoxCatalogItem = (it: InteractiveBoxItem): CatalogItem => ({
        id: it.id,
        title: it.title,
        subtitle: it.category || '',
        description: it.description || it.category || '',
        price: it.price || 'Rp 0',
        ctaLabel: 'Tambah',
        url: '',
        image: it.image || '',
        unitSold: 0,
      });
      const boxQtyMap: Record<string, number> = {};
      for (const entry of cart) {
        if (entry.blockId === block.id) {
          boxQtyMap[entry.itemId] = (boxQtyMap[entry.itemId] ?? 0) + entry.qty;
        }
      }
      return (
        <div key={block.id} style={style}>
          <InteractiveBoxShowcase
            blockId={block.id}
            content={block.content}
            blockStyle={s}
            theme={project.theme}
            cartCheckout={globalCartCheckout}
            fallbackWaNumber={resolveWhatsappCenter(project).mainPhone}
            borderRadius={innerCardRadius}
            cartQtyMap={boxQtyMap}
            onActiveItemChange={(itemId) => {
              setActiveItemIdByBlockId((prev) =>
                prev[block.id] === itemId ? prev : { ...prev, [block.id]: itemId }
              );
            }}
            onAddCart={(item) => {
              addToCart(block.id, toBoxCatalogItem(item), '', 1);
            }}
            onIncCart={(item) => {
              addToCart(block.id, toBoxCatalogItem(item), '', 1);
            }}
            onDecCart={(item) => {
              const match = cart.find((e) => e.blockId === block.id && e.itemId === item.id);
              if (match) updateCartQty(match.key, -1);
            }}
            onOpenCart={() => setSubPage({ type: 'cart', blockId: block.id })}
            onAdminCtaClick={(item) => handleAdminCtaClick(block, item.title, item.price)}
            onCardPrimaryAction={(p) => handleUnifiedCardPrimaryAction(block, p)}
            onCardSecondaryAction={(p) => handleUnifiedCardSecondaryAction(block, p)}
          />
        </div>
      );
    }

    if (block.type === 'orbit_menu_showcase') {
      const toOrbitCatalogItem = (it: OrbitMenuItem): CatalogItem => ({
        id: it.id,
        title: it.title,
        subtitle: it.category || it.badge || '',
        description: it.description || it.category || '',
        price: it.price || 'Rp 0',
        ctaLabel: 'Tambah',
        url: '',
        image: it.image || '',
        unitSold: 0,
        variants: it.variants || '',
      });
      const orbitQtyMap: Record<string, number> = {};
      for (const entry of cart) {
        if (entry.blockId === block.id) {
          if (entry.variant) {
            const varKey = `${entry.itemId}::${entry.variant}`;
            orbitQtyMap[varKey] = (orbitQtyMap[varKey] ?? 0) + entry.qty;
          }
          orbitQtyMap[entry.itemId] = (orbitQtyMap[entry.itemId] ?? 0) + entry.qty;
        }
      }
      return (
        <div key={block.id} style={style}>
          <OrbitMenuShowcase
            blockId={block.id}
            content={block.content}
            blockStyle={s}
            theme={project.theme}
            cartCheckout={globalCartCheckout}
            fallbackWaNumber={resolveWhatsappCenter(project).mainPhone}
            borderRadius={innerCardRadius}
            getItemButtonStyle={(itemId) =>
              resolveItemButtonStyle(globalCartCheckout, `${block.id}::${itemId}`, block.id)
            }
            cartQtyMap={orbitQtyMap}
            onActiveItemChange={(itemId) => {
              setActiveItemIdByBlockId((prev) =>
                prev[block.id] === itemId ? prev : { ...prev, [block.id]: itemId }
              );
            }}
            onAddCart={(item, variant) => {
              addToCart(block.id, toOrbitCatalogItem(item), variant, 1);
            }}
            onIncCart={(item, variant) => {
              addToCart(block.id, toOrbitCatalogItem(item), variant, 1);
            }}
            onDecCart={(item, variant) => {
              const match = cart.find(
                (e) =>
                  e.blockId === block.id &&
                  e.itemId === item.id &&
                  (variant ? e.variant === variant : true)
              );
              if (match) updateCartQty(match.key, -1);
            }}
            onOpenCart={() => setSubPage({ type: 'cart', blockId: block.id })}
            onAdminCtaClick={(item) => handleAdminCtaClick(block, item.title, item.price)}
            onCardPrimaryAction={(p) => handleUnifiedCardPrimaryAction(block, p)}
            onCardSecondaryAction={(p) => handleUnifiedCardSecondaryAction(block, p)}
          />
        </div>
      );
    }

    if (block.type === 'product_box_reveal') {
      const toRevealCatalogItem = (it: ProductBoxRevealItem): CatalogItem => ({
        id: it.id,
        title: it.title,
        subtitle: '',
        description: it.description || '',
        price: it.price || 'Rp 0',
        ctaLabel: 'Keranjang',
        url: '',
        image: it.image || '',
        unitSold: 0,
        variants: it.variants || '',
      });
      const revealQtyMap: Record<string, number> = {};
      for (const entry of cart) {
        if (entry.blockId === block.id) {
          if (entry.variant) {
            const varKey = `${entry.itemId}::${entry.variant}`;
            revealQtyMap[varKey] = (revealQtyMap[varKey] ?? 0) + entry.qty;
          }
          revealQtyMap[entry.itemId] = (revealQtyMap[entry.itemId] ?? 0) + entry.qty;
        }
      }
      return (
        <div key={block.id} style={style}>
          <ProductBoxReveal
            blockId={block.id}
            content={block.content}
            blockStyle={s}
            theme={project.theme}
            cartCheckout={globalCartCheckout}
            fallbackWaNumber={resolveWhatsappCenter(project).mainPhone}
            borderRadius={innerCardRadius}
            getItemButtonStyle={(itemId) =>
              resolveItemButtonStyle(globalCartCheckout, `${block.id}::${itemId}`, block.id)
            }
            cartQtyMap={revealQtyMap}
            onActiveItemChange={(itemId) => {
              setActiveItemIdByBlockId((prev) =>
                prev[block.id] === itemId ? prev : { ...prev, [block.id]: itemId }
              );
            }}
            onAddCart={(item, selectedVariant) => {
              addToCart(block.id, toRevealCatalogItem(item), selectedVariant || '', 1);
            }}
            onIncCart={(item, selectedVariant) => {
              const variantStr = selectedVariant || '';
              const entryKey = createCartEntry(block.id, toRevealCatalogItem(item), variantStr, 1, 'physical').key;
              const exists = cart.some((e) => e.key === entryKey);
              if (exists) {
                updateCartQty(entryKey, 1);
              } else {
                addToCart(block.id, toRevealCatalogItem(item), variantStr, 1);
              }
            }}
            onDecCart={(item, selectedVariant) => {
              const variantStr = selectedVariant || '';
              const exactKey = createCartEntry(block.id, toRevealCatalogItem(item), variantStr, 1, 'physical').key;
              const match =
                cart.find((e) => e.key === exactKey) ??
                cart.find((e) => e.blockId === block.id && e.itemId === item.id);
              if (match) updateCartQty(match.key, -1);
            }}
            onOpenCart={() => setSubPage({ type: 'cart', blockId: block.id })}
            onAdminCtaClick={(item, selectedVariant) => {
              const labelTitle = selectedVariant ? `${item.title} (${selectedVariant})` : item.title;
              handleAdminCtaClick(block, labelTitle, item.price);
            }}
            onCardPrimaryAction={(p) => handleUnifiedCardPrimaryAction(block, p)}
            onCardSecondaryAction={(p) => handleUnifiedCardSecondaryAction(block, p)}
          />
        </div>
      );
    }

    if (block.type === 'mix_rasa') {
      return (
        <div key={block.id} style={style}>
          <MixRasaConfigurator
            blockId={block.id}
            content={block.content}
            blockStyle={s}
            theme={project.theme}
            cartCheckout={globalCartCheckout}
            fallbackWaNumber={resolveWhatsappCenter(project).mainPhone}
            borderRadius={innerCardRadius}
            onAddMixToCart={(payload: MixRasaCartPayload) => {
              const catalogLikeItem: CatalogItem = {
                id: payload.itemId,
                title: payload.title,
                subtitle: `${payload.sliceCount} Bagian · ${payload.productSize}`,
                description: `Kombinasi Rasa: ${payload.flavors.join(' + ')}`,
                price: payload.price,
                ctaLabel: block.content.mixRasaCartButtonLabel || 'Gabungkan Rasa',
                url: '',
                image: payload.image,
                unitSold: 0,
                variants: payload.variant,
              };
              addToCart(block.id, catalogLikeItem, payload.variant, 1);
            }}
            onCardPrimaryAction={(p) => handleUnifiedCardPrimaryAction(block, p)}
            onCardSecondaryAction={(p) => handleUnifiedCardSecondaryAction(block, p)}
            onBackClick={() => {
              const backType = block.content.mixRasaBackActionType || 'back';
              if (backType === 'page' && block.content.mixRasaBackTargetPageId) {
                openCustomPage(block.content.mixRasaBackTargetPageId);
              } else if (backType === 'url' && block.content.mixRasaBackUrl) {
                const safe = sanitizeExternalUrl(block.content.mixRasaBackUrl, '');
                if (safe) {
                  const a = document.createElement('a');
                  a.href = safe;
                  a.target = '_blank';
                  a.rel = 'noopener noreferrer';
                  a.click();
                }
              } else {
                goBackPage();
              }
            }}
          />
        </div>
      );
    }

    if (block.type === 'slide_mix_rasa') {
      return (
        <div key={block.id} style={style}>
          <SlideMixRasaBlock
            blockId={block.id}
            content={block.content}
            blockStyle={s}
            theme={project.theme}
            cartCheckout={globalCartCheckout}
            fallbackWaNumber={resolveWhatsappCenter(project).mainPhone}
            borderRadius={innerCardRadius}
            onAddMixToCart={(payload: MixRasaCartPayload) => {
              const catalogLikeItem: CatalogItem = {
                id: payload.itemId,
                title: payload.title,
                subtitle: `${payload.sliceCount} Bagian${payload.productSize ? ` · ${payload.productSize}` : ''}`,
                description: `Kombinasi Rasa: ${payload.flavors.join(' + ')}`,
                price: payload.price,
                ctaLabel: block.content.slideMixCartButtonLabel || 'Gabungkan Rasa',
                url: '',
                image: payload.image,
                unitSold: 0,
                variants: payload.variant,
              };
              addToCart(block.id, catalogLikeItem, payload.variant, 1);
            }}
            onCardPrimaryAction={(p) => handleUnifiedCardPrimaryAction(block, p)}
            onCardSecondaryAction={(p) => handleUnifiedCardSecondaryAction(block, p)}
            onBackClick={() => {
              const backType = block.content.slideMixBackActionType || 'back';
              if (backType === 'page' && block.content.slideMixBackTargetPageId) {
                openCustomPage(block.content.slideMixBackTargetPageId);
              } else if (backType === 'url' && block.content.slideMixBackUrl) {
                const safe = sanitizeExternalUrl(block.content.slideMixBackUrl, '');
                if (safe) {
                  const a = document.createElement('a');
                  a.href = safe;
                  a.target = '_blank';
                  a.rel = 'noopener noreferrer';
                  a.click();
                }
              } else {
                goBackPage();
              }
            }}
            onAdminCtaClick={(productTitle, productPrice) => {
              handleAdminCtaClick(block, productTitle, productPrice);
            }}
          />
        </div>
      );
    }

    if (block.type === 'cart_button') {
      const itemId = `cb_${block.id}`;
      const qty = cart.reduce(
        (sum, entry) =>
          entry.blockId === block.id && entry.itemId === itemId ? sum + entry.qty : sum,
        0
      );
      const synced = resolveStandaloneToolButtonStyle({
        blockId: block.id,
        blockOrderButtonId: block.content.actionOrderButtonId,
        cartCheckout: globalCartCheckout,
        theme: project.theme,
        fallbackLabel: block.content.cartButtonLabel?.trim() || undefined,
        fallbackBg: block.content.cartAccentColor?.trim() || undefined,
        fallbackIcon: 'shopping-bag',
        preferBlockBgOverCenter: Boolean(block.content.cartAccentColor?.trim()),
        blockExtraButtons: block.content.cardActionButtons?.extraButtons,
        blockButtonsLayout: block.content.cardActionButtons?.buttonsLayout,
        fallbackWaPhone: resolveWhatsappCenter(project).mainPhone,
      });
      const linkedOrderBtn = synced.linkedOrderBtn;
      const primaryCartQty = cart.reduce((sum, entry) => {
        if (entry.blockId !== block.id || entry.itemId !== itemId) return sum;
        if (linkedOrderBtn?.id && entry.orderButtonId) {
          return entry.orderButtonId === linkedOrderBtn.id ? sum + entry.qty : sum;
        }
        return entry.key.includes('@@') ? sum : sum + entry.qty;
      }, 0);
      const accent = synced.bgColor;
      const showInfo = block.content.cartShowProductInfo !== false;
      const hasProductSpec = Boolean(block.content.cartProductName?.trim());
      const prodName = block.content.cartProductName?.trim() || 'Produk Pilihan';
      const prodDesc = block.content.cartProductDesc?.trim() || '';
      const prodPrice = block.content.cartProductPrice?.trim() || 'Rp 0';
      const btnLabel = synced.label;
      const cartItemObj: CatalogItem = {
        id: itemId,
        title: prodName,
        subtitle: prodDesc,
        description: prodDesc,
        price: prodPrice,
        ctaLabel: btnLabel,
        url: '',
        image: block.content.cartProductImage || '',
        unitSold: 0,
      };
      const triggerCartButtonAction = () => {
        if (linkedOrderBtn?.destination === 'direct_wa') {
          const waContact = resolveItemWaContact(
            globalCartCheckout,
            block.id,
            resolveWhatsappCenter(project).mainPhone,
            block.id,
            linkedOrderBtn.id
          );
          const rawPhone =
            waContact.phone?.trim() ||
            resolveWhatsappCenter(project).mainPhone ||
            '6281234567890';
          const digits = normalizeWhatsappNumber(rawPhone);
          const msg = buildDirectWaOrderMessage({
            template: block.content.actionOrderMessage || linkedOrderBtn.waMessageTemplate,
            orderTypeLabel: linkedOrderBtn.label,
            productTitle: hasProductSpec ? prodName : undefined,
            productPrice: hasProductSpec ? prodPrice : undefined,
            storeName: globalCartCheckout.storeName?.trim() || project.title,
          });
          const waHref = `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`;
          recordPreviewWaClick(`${linkedOrderBtn.label} · ${hasProductSpec ? prodName : btnLabel}`, waHref);
          openExternalLinkSafe(waHref, 'Nomor WhatsApp belum diisi', true);
          return;
        }
        if (!showInfo && !hasProductSpec) {
          openCartPage(block.id);
          return;
        }
        addToCart(block.id, cartItemObj, '', 1, linkedOrderBtn?.id);
      };
      const hasCustomPad = synced.paddingX !== undefined || synced.paddingY !== undefined;
      const actionBtnStyle: React.CSSProperties = {
        backgroundColor: synced.bgColor,
        color: synced.textColor,
        ...(synced.iconOnly
          ? hasCustomPad
            ? {
                paddingLeft: synced.paddingX ?? 10,
                paddingRight: synced.paddingX ?? 10,
                paddingTop: synced.paddingY ?? 10,
                paddingBottom: synced.paddingY ?? 10,
              }
            : { width: 34, height: 34, padding: 0 }
          : {
              paddingLeft: synced.paddingX ?? 14,
              paddingRight: synced.paddingX ?? 14,
              paddingTop: synced.paddingY ?? 8,
              paddingBottom: synced.paddingY ?? 8,
            }),
      };
      const standaloneJustify =
        synced.buttonPosition === 'top-left' ||
        synced.buttonPosition === 'middle-left' ||
        synced.buttonPosition === 'bottom-left'
          ? 'justify-start'
          : synced.buttonPosition === 'top-right' ||
            synced.buttonPosition === 'middle-right' ||
            synced.buttonPosition === 'bottom-right'
          ? 'justify-end'
          : 'justify-center';

      const hasExtraCartBtns = synced.extraButtons.some((b) => b.enabled);
      const cartBtnPayload: CardActionItemPayload = {
        id: itemId,
        title: prodName,
        price: prodPrice,
        description: prodDesc,
        image: block.content.cartProductImage || '',
      };

      return (
        <div key={block.id} style={style}>
          <div className={hasExtraCartBtns && showInfo ? 'space-y-2.5 text-left' : 'flex items-center justify-between gap-2.5 text-left'}>
            {showInfo && (
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                {block.content.cartProductImage && (
                  <img
                    src={block.content.cartProductImage}
                    alt={prodName}
                    referrerPolicy="no-referrer"
                    className="w-11 h-11 rounded-lg object-cover shrink-0 border border-slate-200/70"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold leading-snug truncate">{prodName}</div>
                  {prodDesc && (
                    <div className="text-[10.5px] opacity-70 leading-snug line-clamp-2">
                      {prodDesc}
                    </div>
                  )}
                  <div
                    style={{ color: accent }}
                    className="text-xs font-extrabold tabular-nums mt-0.5"
                  >
                    {prodPrice}
                  </div>
                </div>
              </div>
            )}
            {synced.hasAnyVisibleButton && hasExtraCartBtns ? (
              <div className="w-full">
                <StandaloneToolActionBar
                  synced={synced}
                  activeQty={primaryCartQty}
                  onPrimaryClick={triggerCartButtonAction}
                  onIncQty={triggerCartButtonAction}
                  onDecQty={() => {
                    const match = cart.find(
                      (e) =>
                        e.blockId === block.id &&
                        e.itemId === itemId &&
                        (linkedOrderBtn?.id && e.orderButtonId
                          ? e.orderButtonId === linkedOrderBtn.id
                          : !e.key.includes('@@'))
                    );
                    if (match) updateCartQty(match.key, -1);
                  }}
                  onExtraButtonClick={(btn) => executeExtraActionButton(block, cartBtnPayload, btn)}
                  getExtraButtonQty={(btn) => getExtraActionButtonQty(block.id, itemId, btn)}
                  onExtraButtonIncQty={(btn) => executeExtraActionButton(block, cartBtnPayload, btn)}
                  onExtraButtonDecQty={(btn) => decExtraActionButtonQty(block.id, itemId, btn)}
                />
              </div>
            ) : synced.enabled ? (
              <div
                className={`shrink-0 flex items-center ${
                  !showInfo ? `w-full ${standaloneJustify}` : ''
                }`}
              >
                {qty > 0 && linkedOrderBtn?.destination !== 'direct_wa' ? (
                  <div
                    style={{ borderColor: accent }}
                    className="inline-flex items-center gap-1.5 rounded-full border bg-white px-1.5 py-1 shadow-xs"
                  >
                    <button
                      type="button"
                      onClick={() => updateCartQty(`${block.id}::${itemId}::`, -1)}
                      className="w-6 h-6 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 flex items-center justify-center cursor-pointer"
                      aria-label="Kurangi"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-xs font-bold text-slate-900 min-w-[18px] text-center tabular-nums">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={triggerCartButtonAction}
                      style={{ backgroundColor: accent, color: synced.textColor }}
                      className="w-6 h-6 rounded-full flex items-center justify-center cursor-pointer"
                      aria-label="Tambah"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    aria-label={btnLabel}
                    onClick={triggerCartButtonAction}
                    style={actionBtnStyle}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-full text-xs font-bold shadow-xs cursor-pointer hover:opacity-95 ${
                      !showInfo && !synced.iconOnly && synced.paddingX === undefined ? 'w-full' : ''
                    }`}
                  >
                    {synced.icon !== 'none' && (
                      <OrderButtonIcon
                        icon={synced.icon}
                        className="w-3.5 h-3.5 shrink-0"
                        style={{ color: synced.iconColor }}
                      />
                    )}
                    {!synced.iconOnly && <span>{btnLabel}</span>}
                  </button>
                )}
              </div>
            ) : null}
          </div>
        </div>
      );
    }

    if (block.type === 'consult_button') {
      const explicitMappedId =
        globalCartCheckout.itemOrderButtonMap?.[block.id] || block.content.actionOrderButtonId;
      return (
        <div key={block.id} style={style}>
          <ConsultButtonCard
            block={block}
            accentFallback={project.theme.accentColor || '#059669'}
            cartCheckout={globalCartCheckout}
            theme={project.theme}
            onOpenConsult={(blk) => {
              if (explicitMappedId) {
                const linkedBtn = resolveItemOrderButton(
                  globalCartCheckout,
                  blk.id,
                  blk.content.actionOrderButtonId
                );
                if (linkedBtn?.destination === 'direct_wa') {
                  const waContact = resolveItemWaContact(
                    globalCartCheckout,
                    blk.id,
                    resolveWhatsappCenter(project).mainPhone,
                    blk.id,
                    linkedBtn.id
                  );
                  const rawPhone =
                    waContact.phone?.trim() ||
                    resolveWhatsappCenter(project).mainPhone ||
                    '6281234567890';
                  const digits = normalizeWhatsappNumber(rawPhone);
                  const msg = buildDirectWaOrderMessage({
                    template: blk.content.actionOrderMessage || linkedBtn.waMessageTemplate,
                    orderTypeLabel: linkedBtn.label,
                    storeName: globalCartCheckout.storeName?.trim() || project.title,
                  });
                  const waHref = `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`;
                  recordPreviewWaClick(`${linkedBtn.label} · Konsultasi`, waHref);
                  openExternalLinkSafe(waHref, 'Nomor WhatsApp belum diisi', true);
                  return;
                }
                if (linkedBtn?.destination === 'loop_pesanan') {
                  openCartPage(blk.id);
                  return;
                }
              }
              setSubPage({ type: 'consult', block: blk });
              scrollToTop();
            }}
            onExtraButtonClick={(btn) => {
              const cItemId = `cs_${block.id}`;
              executeExtraActionButton(
                block,
                {
                  id: cItemId,
                  title: block.content.consultButtonLabel?.trim() || block.label || 'Konsultasi',
                  price: 'Rp 0',
                },
                btn
              );
            }}
            getExtraButtonQty={(btn) => getExtraActionButtonQty(block.id, `cs_${block.id}`, btn)}
            onExtraButtonIncQty={(btn) =>
              executeExtraActionButton(
                block,
                {
                  id: `cs_${block.id}`,
                  title: block.content.consultButtonLabel?.trim() || block.label || 'Konsultasi',
                  price: 'Rp 0',
                },
                btn
              )
            }
            onExtraButtonDecQty={(btn) => decExtraActionButtonQty(block.id, `cs_${block.id}`, btn)}
          />
        </div>
      );
    }

    if (block.type === 'showcase_card') {
      const cardItemId = `sc_${block.id}`;
      const cardQty = cart.reduce(
        (sum, entry) =>
          entry.blockId === block.id && entry.itemId === cardItemId ? sum + entry.qty : sum,
        0
      );
      const cardVariant = block.content.cardVariant ?? 'news_banner';
      const cardItemObj: CatalogItem = {
        id: cardItemId,
        title: block.content.cardTitle?.trim() || 'Produk Store',
        subtitle: block.content.cardSubtitle?.trim() || '',
        description: block.content.cardSubtitle?.trim() || '',
        price: block.content.cardPrice?.trim() || 'Rp 0',
        ctaLabel: 'Tambah',
        url: block.content.cardActionUrl || '',
        image: block.content.cardImage || '',
        unitSold: 0,
      };
      const bodyChildren = block.children ?? [];
      const footerChildren = block.content.cardFooterBlocks ?? [];
      const bodyZoneTextColor =
        cardVariant === 'membership_ticket' || cardVariant === 'activity_post'
          ? project.theme.textColor
          : block.content.cardTextColor || '#FFFFFF';
      const footerZoneTextColor = block.content.cardTextColor || '#FFFFFF';

      const allCardChildrenMap = new Map<string, { block: BuilderBlock; textColor: string }>();
      for (const ch of bodyChildren) {
        allCardChildrenMap.set(ch.id, { block: ch, textColor: bodyZoneTextColor });
      }
      for (const ch of footerChildren) {
        allCardChildrenMap.set(ch.id, { block: ch, textColor: footerZoneTextColor });
      }
      const unifiedCardOrder = resolveShowcaseCardUnifiedOrder(block);

      const bodySlotNode =
        bodyChildren.length > 0 ? (
          <div className="w-full space-y-1.5">
            {bodyChildren.map((ch) => renderPreviewBlock(ch, depth + 1, bodyZoneTextColor))}
          </div>
        ) : undefined;
      const footerSlotNode =
        footerChildren.length > 0 ? (
          <div className="w-full space-y-1.5">
            {footerChildren.map((ch) => renderPreviewBlock(ch, depth + 1, footerZoneTextColor))}
          </div>
        ) : undefined;

      return (
        <div key={block.id} style={style}>
          <ShowcaseCardView
            blockId={block.id}
            content={block.content}
            theme={project.theme}
            cartCheckout={globalCartCheckout}
            fallbackWaNumber={resolveWhatsappCenter(project).mainPhone}
            borderRadius={innerCardRadius}
            blockStyle={s}
            cartQty={cardQty}
            onAddCart={() => addToCart(block.id, cardItemObj, '', 1)}
            onIncCart={() => addToCart(block.id, cardItemObj, '', 1)}
            onDecCart={() => updateCartQty(`${block.id}::${cardItemId}::`, -1)}
            onCardPrimaryAction={(p) => handleUnifiedCardPrimaryAction(block, p)}
            onCardSecondaryAction={(p) => handleUnifiedCardSecondaryAction(block, p)}
            buttonStyle={resolveItemButtonStyle(globalCartCheckout, block.id)}
            bodySlot={bodySlotNode}
            footerSlot={footerSlotNode}
            unifiedOrder={unifiedCardOrder}
            renderChildById={(childId) => {
              const found = allCardChildrenMap.get(childId);
              if (!found) return null;
              return renderPreviewBlock(found.block, depth + 1, found.textColor);
            }}
          />
        </div>
      );
    }

    if (block.type === 'back_button') {
      const backRadius = Math.max(0, Math.min(9999, Math.round(s.borderRadius ?? 12)));
      const backFontSize = Math.max(11, Math.min(24, Math.round(s.fontSize ?? 13)));
      const backIconId = block.content.backButtonIcon ?? 'arrow-left';
      const backTextColor = block.content.backButtonText || '#0F172A';
      const backIconColor = block.content.backButtonIconColor || backTextColor;
      const backBorderWidth = s.borderWidth > 0 ? s.borderWidth : 1;
      const backBorderStyle = s.borderStyle ?? 'solid';
      const backBorderColor = s.borderWidth > 0 ? s.borderColor : 'rgba(15, 23, 42, 0.1)';
      const padTop = s.paddingTop ?? Math.max(6, Math.min(24, s.padding || 8));
      const padBottom = s.paddingBottom ?? Math.max(6, Math.min(24, s.padding || 8));
      const padLeft = s.paddingLeft ?? s.paddingX ?? 14;
      const padRight = s.paddingRight ?? s.paddingX ?? 14;
      return (
        <div
          key={block.id}
          style={{
            ...style,
            display: 'flex',
            justifyContent:
              s.align === 'center' ? 'center' : s.align === 'right' ? 'flex-end' : 'flex-start',
          }}
        >
          <button
            type="button"
            onClick={() => {
              const resolvedBack = resolveBlockAction(block);
              if (resolvedBack.type !== 'none') triggerUniversalBlockAction(block);
            }}
            style={{
              backgroundColor: block.content.backButtonBg || '#F1F5F9',
              color: backTextColor,
              borderRadius: `${backRadius}px`,
              fontSize: `${backFontSize}px`,
              padding: `${padTop}px ${padRight}px ${padBottom}px ${padLeft}px`,
              borderWidth: backBorderStyle === 'none' ? 0 : `${backBorderWidth}px`,
              borderStyle: backBorderStyle,
              borderColor: backBorderColor,
            }}
            className="inline-flex items-center gap-1.5 font-bold shadow-xs cursor-pointer hover:opacity-90"
          >
            {(backIconId !== 'none' || Boolean(block.content.buttonIconUrl)) && (
              <span style={{ color: backIconColor }} className="inline-flex shrink-0">
                <ButtonGlyph
                  icon={backIconId}
                  iconUrl={block.content.buttonIconUrl}
                  className="shrink-0"
                  style={{ width: `${Math.max(12, backFontSize)}px`, height: `${Math.max(12, backFontSize)}px` }}
                />
              </span>
            )}
            <span>{block.content.backButtonLabel || 'Kembali'}</span>
          </button>
        </div>
      );
    }

    return null;
  };

  const detailContext = useMemo(() => {
    if (subPage.type !== 'detail') return null;
    if (subPage.blockId !== '__flow_preview__') {
      const blk = findBlockById(project.blocks, subPage.blockId, bottomNavbar.items, projectPages);
      const item = blk?.content.catalogItems?.find((it) => it.id === subPage.itemId);
      if (blk && item) return { block: blk, item };
    }
    // Universal Detail Produk fallback (Flow preview or non-catalog product blocks)
    const firstOrderable = extractOrderableCanvasItems(project)[0];
    if (firstOrderable) {
      const matchedBlk =
        findBlockById(project.blocks, firstOrderable.blockId, bottomNavbar.items, projectPages) ??
        project.blocks[0];
      const existingCatalogItem = matchedBlk?.content.catalogItems?.find(
        (it) => it.id === firstOrderable.itemId
      );
      if (matchedBlk && existingCatalogItem) {
        return { block: matchedBlk, item: existingCatalogItem };
      }
      if (matchedBlk) {
        const syntheticItem: CatalogItem = {
          id: firstOrderable.itemId || matchedBlk.id,
          title:
            firstOrderable.title ||
            matchedBlk.content.cardTitle ||
            matchedBlk.label ||
            'Produk Unggulan',
          subtitle: firstOrderable.category || firstOrderable.blockTypeLabel || '',
          price: firstOrderable.price || matchedBlk.content.cardPrice || 'Rp 45.000',
          comparePrice: matchedBlk.content.productElements?.defaults?.comparePrice || 'Rp 55.000',
          badge: matchedBlk.content.cardBadge || 'Terlaris',
          description:
            firstOrderable.description ||
            matchedBlk.content.cardSubtitle ||
            matchedBlk.content.text ||
            'Produk pilihan dengan kualitas terbaik dan siap kirim langsung ke lokasi Anda.',
          variants: matchedBlk.content.cardVariant || 'Reguler, Besar',
          image: firstOrderable.image || matchedBlk.content.cardImage || '',
          stockText: matchedBlk.content.productElements?.defaults?.stockText || 'Tersedia',
          shippingText: matchedBlk.content.productElements?.defaults?.shippingText || 'Siap Kirim',
          rating: matchedBlk.content.productElements?.defaults?.ratingText || '4.9',
          unitSold: 120,
          url: '',
          ctaLabel: 'Pesan',
        };
        return { block: matchedBlk, item: syntheticItem };
      }
    }
    const fallbackBlk: BuilderBlock = project.blocks[0] ?? {
      id: '__sample_detail_blk',
      type: 'product_catalog',
      label: 'Produk',
      content: {},
      style: {},
    };
    const fallbackItem: CatalogItem = {
      id: '__sample_detail_item',
      title: 'Paket Favorit Spesial',
      subtitle: 'Menu Pilihan',
      price: 'Rp 45.000',
      comparePrice: 'Rp 55.000',
      badge: 'Terlaris',
      description:
        'Disiapkan segar setiap hari dengan bahan berkualitas tinggi. Cocok untuk pesanan harian maupun acara.',
      variants: 'Reguler, Jumbo',
      image: '',
      stockText: 'Tersedia',
      shippingText: 'Siap Kirim',
      rating: '4.9',
      unitSold: 128,
      url: '',
      ctaLabel: 'Pesan',
    };
    return {
      block: fallbackBlk,
      item: fallbackItem,
    };
  }, [project, bottomNavbar.items, projectPages, subPage]);

  const activeCartBlock = useMemo(() => {
    const refBlockId =
      (subPage.type === 'cart' ? subPage.blockId : undefined) ?? cart[0]?.blockId;
    if (refBlockId) {
      const found = findBlockById(project.blocks, refBlockId, bottomNavbar.items, projectPages);
      if (found) return found;
    }
    return firstCatalog;
  }, [subPage, cart, project.blocks, bottomNavbar.items, projectPages, firstCatalog]);

  const useGlobalCheckout = globalCartCheckout.enabled;
  const orderableGroupIdLookup = useMemo(() => {
    const map = new Map<string, string>();
    for (const it of extractOrderableCanvasItems(project)) {
      const gid = it.layerGroupId || it.blockId;
      map.set(it.key, gid);
      if (!map.has(it.blockId)) map.set(it.blockId, gid);
    }
    return map;
  }, [project]);
  const cartWaRouting = useMemo(
    () =>
      resolveCartWhatsappRouting(
        globalCartCheckout,
        cart,
        resolveWhatsappCenter(project).mainPhone
      ),
    [cart, globalCartCheckout, project]
  );
  const primaryOrderWa = resolvePrimaryOrderWaContact(
    globalCartCheckout,
    resolveWhatsappCenter(project).mainPhone
  );
  const hasExplicitGlobalPhone = Boolean(
    cartWaRouting.targetPhone?.trim() ||
      primaryOrderWa?.phone?.trim() ||
      project.cartCheckout?.whatsappNumber?.trim() ||
      project.whatsappCenter?.mainPhone?.trim()
  );
  const hasExplicitGlobalStore = Boolean(project.cartCheckout?.storeName?.trim());
  const globalWaFallback =
    cartWaRouting.targetPhone?.trim() ||
    primaryOrderWa?.phone?.trim() ||
    globalCartCheckout.whatsappNumber?.trim() ||
    resolveWhatsappCenter(project).mainPhone?.trim() ||
    ads.waAddonNumber?.trim() ||
    '';
  const activeAskCustomerInfo = useGlobalCheckout
    ? globalCartCheckout.askCustomerInfo ?? true
    : activeCartBlock?.content.catalogAskCustomerInfo ?? true;
  const activeShippingEnabled = useGlobalCheckout
    ? globalCartCheckout.shippingEnabled ?? true
    : activeCartBlock?.content.catalogShippingEnabled ?? true;
  const resolvedShippingOptions = useMemo(
    () =>
      useGlobalCheckout && globalCartCheckout.shippingOptions?.length
        ? resolveCatalogShippingOptions({
            catalogShippingOptions: globalCartCheckout.shippingOptions,
          })
        : resolveCatalogShippingOptions(activeCartBlock?.content),
    [useGlobalCheckout, globalCartCheckout.shippingOptions, activeCartBlock]
  );
  const enabledShippingOptions = useMemo(
    () => resolvedShippingOptions.filter((opt) => opt.enabled !== false),
    [resolvedShippingOptions]
  );
  const activeSelectedShipIdx = useMemo(() => {
    const idx = enabledShippingOptions.findIndex(
      (o) => o.id === (customer.shippingMethod ?? 'makan_ditempat')
    );
    return idx >= 0 ? idx : 0;
  }, [enabledShippingOptions, customer.shippingMethod]);
  const activeSelectedShipOpt = enabledShippingOptions[activeSelectedShipIdx];

  const activeCustomerFields = useMemo(
    () =>
      useGlobalCheckout && globalCartCheckout.customerFields?.length
        ? globalCartCheckout.customerFields
        : resolveCatalogCustomerFields(activeCartBlock?.content),
    [useGlobalCheckout, globalCartCheckout.customerFields, activeCartBlock]
  );

  const hasPhysicalItemInCart = useMemo(
    () => cart.some((entry) => isPhysicalProductType(entry.productType)),
    [cart]
  );
  const shouldShowChoices =
    activeShippingEnabled && hasPhysicalItemInCart && enabledShippingOptions.length > 0;
  const combinedPickupNote = useMemo(
    () => collectCartPickupNotes(cart).join('; '),
    [cart]
  );

  const globalLoopOrderButtons = useMemo(
    () =>
      resolveOrderCanvasButtons(globalCartCheckout).filter(
        (b) => b.enabled && b.destination === 'loop_pesanan'
      ),
    [globalCartCheckout]
  );

  const globalCheckoutCardOrder = useMemo(
    () => resolveCheckoutCardOrder(globalCartCheckout, globalLoopOrderButtons),
    [globalCartCheckout, globalLoopOrderButtons]
  );

  const globalOrderTypeBuckets = useMemo(() => {
    if (!useGlobalCheckout || cart.length === 0) return [];
    const byBtnId = new Map<
      string,
      {
        btn: { id: string; label: string };
        entries: CartEntry[];
      }
    >();

    for (const entry of cart) {
      const blk = findBlockById(project.blocks, entry.blockId, bottomNavbar.items, projectPages);
      const itemKey =
        entry.itemId && entry.itemId !== entry.blockId
          ? `${entry.blockId}::${entry.itemId}`
          : entry.blockId;
      const resolvedBtn = entry.orderButtonId
        ? resolveBlockOrderButton(globalCartCheckout, entry.orderButtonId)
        : resolveItemOrderButton(
            globalCartCheckout,
            itemKey,
            blk?.content.cardActionButtons?.orderButtonId
          );
      const bucketBtn =
        (resolvedBtn ? globalLoopOrderButtons.find((b) => b.id === resolvedBtn.id) : undefined) ??
        (resolvedBtn && resolvedBtn.destination === 'loop_pesanan' ? resolvedBtn : undefined) ??
        globalLoopOrderButtons[0] ?? {
          id: resolvedBtn?.id || 'default_order',
          label: resolvedBtn?.label || 'Pesanan',
        };

      const existing = byBtnId.get(bucketBtn.id);
      if (existing) {
        existing.entries.push(entry);
      } else {
        byBtnId.set(bucketBtn.id, {
          btn: { id: bucketBtn.id, label: bucketBtn.label },
          entries: [entry],
        });
      }
    }

    // Order buckets following globalCheckoutCardOrder, appending any unexpected bucket at end
    const ordered: Array<{
      btn: { id: string; label: string };
      entries: CartEntry[];
      cfg: ReturnType<typeof resolveOrderTypeCheckoutConfig>;
    }> = [];
    const seen = new Set<string>();
    for (const cardKey of globalCheckoutCardOrder) {
      const btnId = parseOrderTypeCardKey(cardKey);
      if (!btnId) continue;
      const bucket = byBtnId.get(btnId);
      if (!bucket) continue;
      seen.add(btnId);
      ordered.push({
        ...bucket,
        cfg: resolveOrderTypeCheckoutConfig(globalCartCheckout, bucket.btn),
      });
    }
    for (const [btnId, bucket] of byBtnId.entries()) {
      if (seen.has(btnId)) continue;
      ordered.push({
        ...bucket,
        cfg: resolveOrderTypeCheckoutConfig(globalCartCheckout, bucket.btn),
      });
    }
    return ordered;
  }, [
    useGlobalCheckout,
    cart,
    project.blocks,
    bottomNavbar.items,
    projectPages,
    globalCartCheckout,
    globalLoopOrderButtons,
    globalCheckoutCardOrder,
  ]);

  const cartStoreGroups = useMemo(() => {
    if (cart.length === 0) return [];
    const allOrderButtons = resolveOrderCanvasButtons(globalCartCheckout);
    const groupsMap = new Map<
      string,
      {
        normalizedPhone: string;
        rawPhone?: string;
        recipientLabel?: string;
        storeName: string;
        intro?: string;
        askCustomerInfo: boolean;
        customerFields: ReturnType<typeof resolveCatalogCustomerFields>;
        shippingEnabled: boolean;
        shippingOptions: CatalogShippingOptionConfig[];
        shippingNote: string;
        pickupNote?: string;
        entries: CartEntry[];
      }
    >();

    for (const entry of cart) {
      const blk = findBlockById(project.blocks, entry.blockId, bottomNavbar.items, projectPages) ?? firstCatalog;
      const blkMeta = resolveBlockCartMeta(blk, project.title);
      const baseFallbackPhone = useGlobalCheckout
        ? hasExplicitGlobalPhone
          ? globalWaFallback || blkMeta.phone
          : blkMeta.phone || globalWaFallback
        : blkMeta.phone;
      let rawPhone = baseFallbackPhone;
      let recipientLabel: string | undefined;
      if (useGlobalCheckout) {
        const itemKey =
          entry.itemId && entry.itemId !== entry.blockId
            ? `${entry.blockId}::${entry.itemId}`
            : entry.blockId;
        const resolvedWa = resolveItemWaContact(
          globalCartCheckout,
          itemKey,
          baseFallbackPhone,
          entry.blockId,
          entry.orderButtonId || blk?.content.cardActionButtons?.orderButtonId
        );
        if (resolvedWa.phone?.trim()) {
          rawPhone = resolvedWa.phone.trim();
        }
        recipientLabel = resolvedWa.label?.trim() || undefined;
      }
      const normalizedPhone = normalizeWhatsappNumber(rawPhone);
      const existing = groupsMap.get(normalizedPhone);
      if (existing) {
        existing.entries.push(entry);
      } else {
        groupsMap.set(normalizedPhone, {
          normalizedPhone,
          rawPhone,
          recipientLabel,
          storeName: useGlobalCheckout
            ? hasExplicitGlobalStore
              ? globalCartCheckout.storeName?.trim() || blkMeta.storeName
              : blkMeta.storeName || globalCartCheckout.storeName?.trim() || project.title
            : blkMeta.storeName,
          intro: useGlobalCheckout
            ? project.cartCheckout?.whatsappIntro
              ? globalCartCheckout.whatsappIntro
              : blkMeta.intro || globalCartCheckout.whatsappIntro
            : blkMeta.intro,
          askCustomerInfo: useGlobalCheckout
            ? globalCartCheckout.askCustomerInfo ?? true
            : blk?.content.catalogAskCustomerInfo ?? true,
          customerFields: useGlobalCheckout
            ? activeCustomerFields
            : resolveCatalogCustomerFields(blk?.content),
          shippingEnabled: useGlobalCheckout
            ? globalCartCheckout.shippingEnabled ?? true
            : blk?.content.catalogShippingEnabled ?? true,
          shippingOptions: useGlobalCheckout
            ? resolvedShippingOptions
            : resolveCatalogShippingOptions(blk?.content),
          shippingNote: useGlobalCheckout
            ? globalCartCheckout.shippingNote?.trim() || DEFAULT_SHIPPING_NOTE
            : blk?.content.catalogShippingNote?.trim() || DEFAULT_SHIPPING_NOTE,
          pickupNote: blk?.content.catalogPickupNote,
          entries: [entry],
        });
      }
    }

    const isSplitByWaPhone = groupsMap.size > 1;

    return Array.from(groupsMap.values()).map((grp) => {
      const hasPhysical = grp.entries.some((e) => isPhysicalProductType(e.productType));
      const grpEnabledOpts = grp.shippingOptions.filter((o) => o.enabled !== false);
      const showChoices = grp.shippingEnabled && hasPhysical && grpEnabledOpts.length > 0;
      const selIdxRaw = grpEnabledOpts.findIndex(
        (o) => o.id === (customer.shippingMethod ?? 'makan_ditempat')
      );
      const selIdx = selIdxRaw >= 0 ? selIdxRaw : 0;
      const selOpt = grpEnabledOpts[selIdx];
      const grpPickupNote = collectCartPickupNotes(grp.entries).join('; ');
      const optChecklists = selOpt ? resolveShippingOptionChecklistItems(selOpt) : [];
      const checkedChecklistItems = optChecklists.filter((_, idx) =>
        Boolean(checklistCheckedMap[idx])
      );
      const customFieldsPayload = grp.customerFields.map((cf) => ({
        label: cf.label,
        value: customFieldValues[cf.id] ?? '',
      }));

      const customerPayload: Partial<CustomerOrderInfo> | undefined =
        grp.askCustomerInfo || showChoices
          ? {
              ...(grp.askCustomerInfo
                ? {
                    name: customer.name,
                    phone: customer.phone,
                    address: customer.address,
                    notes: customer.notes,
                    customFields: customFieldsPayload,
                  }
                : {}),
              ...(showChoices && selOpt
                ? {
                    shippingMethod: selOpt.id,
                    shippingOptionNumber: selIdx + 1,
                    shippingOptionLabel: selOpt.label,
                    arrivalTimeLabel: selOpt.askArrivalTime
                      ? selOpt.arrivalTimeLabel || 'Waktu'
                      : undefined,
                    arrivalTime: selOpt.askArrivalTime ? customer.arrivalTime : undefined,
                    guestCountLabel: selOpt.askGuestCount
                      ? selOpt.guestCountLabel || 'Jumlah Orang'
                      : undefined,
                    guestCount: selOpt.askGuestCount ? customer.guestCount : undefined,
                    checklistConfirmed: selOpt.checklistEnabled
                      ? checkedChecklistItems.length > 0
                      : undefined,
                    checklistText: selOpt.checklistEnabled ? optChecklists[0] : undefined,
                    checklistCheckedItems: selOpt.checklistEnabled
                      ? checkedChecklistItems
                      : undefined,
                    pickupNote:
                      selOpt.id === 'ambil_sendiri' ? grpPickupNote || undefined : undefined,
                    shippingNoteTitle: selOpt.noteTitle || 'Catatan:',
                    shippingNote: selOpt.noteText?.trim() || undefined,
                    shippingNotes: resolveShippingOptionNotes(selOpt),
                  }
                : {}),
            }
          : undefined;
      const annotatedEntries = grp.entries.map((e) => ({
        ...e,
        waDestinationLabel:
          !isSplitByWaPhone && cartWaRouting.isMixed ? cartWaRouting.entryLabels[e.key] : undefined,
        itemNote: (cartItemNotes[e.key] ?? '').trim() || undefined,
      }));

      let groupedWaPayload: CheckoutWhatsappOrderGroup[] | undefined;
      let effectiveIntro = grp.intro;
      if (useGlobalCheckout && globalOrderTypeBuckets.length > 0) {
        const entryKeySet = new Set(grp.entries.map((e) => e.key));
        const builtGroups: CheckoutWhatsappOrderGroup[] = [];
        for (const bucket of globalOrderTypeBuckets) {
          const matchedEntries = bucket.entries.filter((e) => entryKeySet.has(e.key));
          if (matchedEntries.length === 0) continue;
          const bucketHasPhysical = matchedEntries.some((e) =>
            isPhysicalProductType(e.productType)
          );
          const bucketEnabledOpts = bucket.cfg.shippingOptions.filter(
            (o) => o.enabled !== false
          );
          const bucketShowChoices =
            bucket.cfg.shippingEnabled && bucketHasPhysical && bucketEnabledOpts.length > 0;
          const shipState = orderTypeShipState[bucket.btn.id] ?? {};
          const optIdxRaw = bucketEnabledOpts.findIndex((o) => o.id === shipState.optionId);
          const optIdx = optIdxRaw >= 0 ? optIdxRaw : 0;
          const activeOpt = bucketShowChoices ? bucketEnabledOpts[optIdx] : undefined;
          const activeOptChecklists = activeOpt
            ? resolveShippingOptionChecklistItems(activeOpt)
            : [];
          const activeCheckedItems = activeOptChecklists.filter((_, ci) =>
            Boolean(shipState.checklistCheckedMap?.[ci])
          );

          builtGroups.push({
            orderButtonId: bucket.btn.id,
            label: bucket.btn.label,
            pricingMode: bucket.cfg.pricingMode,
            unitLabel: bucket.cfg.unitLabel,
            items: matchedEntries.map((e) => ({
              title: e.title,
              priceText: e.priceText,
              unitPrice: e.unitPrice,
              qty: e.qty,
              variant: e.variant,
              productType: e.productType,
              waDestinationLabel:
                !isSplitByWaPhone && cartWaRouting.isMixed
                  ? cartWaRouting.entryLabels[e.key]
                  : undefined,
              itemNote: bucket.cfg.itemNoteEnabled
                ? (cartItemNotes[e.key] ?? '').trim() || undefined
                : undefined,
            })),
            ...(activeOpt
              ? (() => {
                  const courierSel = activeOpt.courierEstimator?.enabled
                    ? courierSelectionByType[bucket.btn.id] || null
                    : null;
                  const bMeta = courierSel
                    ? getBillingModeMeta(courierSel.billingMode, courierSel.feeLabel)
                    : null;
                  const courierSummaryLine =
                    courierSel && bMeta
                      ? courierSel.isFree
                        ? `${courierSel.feeLabel} (${courierSel.serviceLabel}): GRATIS`
                        : bMeta.includeInTotal
                        ? `Estimasi ${courierSel.feeLabel} (${courierSel.serviceLabel}): ${formatRpCourier(courierSel.fee)}`
                        : `Estimasi ${courierSel.feeLabel} (${courierSel.serviceLabel}): ${formatRpCourier(courierSel.fee)} (${
                            courierSel.billingMode === 'seller_cod'
                              ? 'Bayar ke Kurir'
                              : 'Pesan Sendiri'
                          })`
                      : undefined;
                  return {
                    shippingOptionNumber: optIdx + 1,
                    shippingOptionLabel: activeOpt.label,
                    arrivalTimeLabel: activeOpt.askArrivalTime
                      ? activeOpt.arrivalTimeLabel || 'Waktu'
                      : undefined,
                    arrivalTime: activeOpt.askArrivalTime ? shipState.arrivalTime : undefined,
                    guestCountLabel: activeOpt.askGuestCount
                      ? activeOpt.guestCountLabel || 'Jumlah Orang'
                      : undefined,
                    guestCount: activeOpt.askGuestCount ? shipState.guestCount : undefined,
                    checklistCheckedItems:
                      activeOpt.checklistEnabled && activeCheckedItems.length > 0
                        ? activeCheckedItems
                        : undefined,
                    shippingNotes: resolveShippingOptionNotes(activeOpt),
                    ...(courierSel
                      ? {
                          courierLines: formatCourierSelectionWaLines(courierSel),
                          courierFeeLabel: courierSel.feeLabel,
                          courierBilledFee:
                            bMeta?.includeInTotal && !courierSel.isFree ? courierSel.fee : 0,
                          courierSummaryLine,
                        }
                      : {}),
                  };
                })()
              : {}),
          });
        }
        if (builtGroups.length > 0) {
          groupedWaPayload = builtGroups;
          // Apply custom per-order-type intro when all items in this WA route share 1 order type
          if (builtGroups.length === 1) {
            const matchedOrderBtn = allOrderButtons.find(
              (b) => b.id === builtGroups[0].orderButtonId
            );
            if (matchedOrderBtn?.waMessageTemplate?.trim()) {
              const firstIt = builtGroups[0].items[0];
              effectiveIntro = formatOrderButtonWaMessage(matchedOrderBtn, {
                product: firstIt?.title,
                price: firstIt?.priceText,
                storeName: grp.storeName,
                qty: builtGroups[0].items.reduce((s, it) => s + it.qty, 0),
                variant: firstIt?.variant,
              });
            }
          }
        }
      }

      const activeFormatOptions = useGlobalCheckout
        ? globalCartCheckout.whatsappFormat
        : undefined;

      const waMessage = buildWhatsappOrderMessage({
        storeName: grp.storeName,
        intro: effectiveIntro,
        items: annotatedEntries,
        customer: customerPayload,
        orderGroups: groupedWaPayload,
        formatOptions: activeFormatOptions,
      });
      return {
        ...grp,
        waMessage,
        waUrl: buildWhatsappOrderUrl({
          phone: grp.rawPhone,
          storeName: grp.storeName,
          intro: effectiveIntro,
          items: annotatedEntries,
          customer: customerPayload,
          orderGroups: groupedWaPayload,
          formatOptions: activeFormatOptions,
        }),
      };
    });
  }, [
    cart,
    cartWaRouting,
    project.blocks,
    bottomNavbar.items,
    projectPages,
    project.title,
    firstCatalog,
    useGlobalCheckout,
    hasExplicitGlobalPhone,
    hasExplicitGlobalStore,
    globalWaFallback,
    globalCartCheckout,
    globalOrderTypeBuckets,
    project.cartCheckout?.whatsappIntro,
    activeCustomerFields,
    resolvedShippingOptions,
    customer,
    customFieldValues,
    checklistCheckedMap,
    cartItemNotes,
    orderTypeShipState,
    courierSelectionByType,
  ]);

  const cartWaUrl = cartStoreGroups[0]?.waUrl ?? '#';

  const isWidePreview = previewSize.width >= 576;
  const containerPaddingClass = 'px-4';

  const secondaryHeroBarNode =
    subPage.type === 'home'
      ? (() => {
          const rawBlocks = currentCustomPage ? currentCustomPage.blocks : project.blocks;
          const secondaryHeroBar = rawBlocks.find(
            (blk) =>
              blk.style?.visibility !== 'hidden' &&
              blk.type === 'hero_profile' &&
              blk.content.heroVariant === 'brand_bar' &&
              blk.content.heroBarRole === 'secondary'
          );
          if (!secondaryHeroBar) return null;
          const threshold = Math.max(40, secondaryHeroBar.content.heroBarScrollThreshold ?? 120);
          const visible = isItemPreview ? true : previewScrollTop >= threshold;
          const topOff = Math.max(0, secondaryHeroBar.content.heroBarTopOffset ?? 0);
          if (isItemPreview) {
            return (
              <div className="w-full mx-auto max-w-[576px] z-30">
                <HeroProfileCard
                  block={secondaryHeroBar}
                  theme={project.theme}
                  resolvedTextColor={secondaryHeroBar.content.heroBarTextColor || '#FFFFFF'}
                  cartCount={totalCartCount}
                  onOpenCart={() => setSubPage({ type: 'cart' })}
                  onOpenWa={() => openHeroBarWa(secondaryHeroBar)}
                  onOpenConsult={() => openFirstConsultOrWa(secondaryHeroBar)}
                  onOpenProfile={() => openHeroBarProfile(secondaryHeroBar)}
                />
              </div>
            );
          }
          return (
            <div
              style={{
                top: `${topOff}px`,
                opacity: visible ? 1 : 0,
                transform: visible ? 'translateY(0)' : 'translateY(-110%)',
                transition: 'opacity 220ms ease, transform 220ms ease',
              }}
              className={`${overlayPos} inset-x-0 z-30 flex justify-center pointer-events-none`}
            >
              <div
                style={{ pointerEvents: visible ? 'auto' : 'none' }}
                className="w-full max-w-[576px]"
              >
                <HeroProfileCard
                  block={secondaryHeroBar}
                  theme={project.theme}
                  resolvedTextColor={secondaryHeroBar.content.heroBarTextColor || '#FFFFFF'}
                  cartCount={totalCartCount}
                  onOpenCart={() => setSubPage({ type: 'cart' })}
                  onOpenWa={() => openHeroBarWa(secondaryHeroBar)}
                  onOpenConsult={() => openFirstConsultOrWa(secondaryHeroBar)}
                  onOpenProfile={() => openHeroBarProfile(secondaryHeroBar)}
                />
              </div>
            </div>
          );
        })()
      : null;

  const firstVisibleHomeBlock =
    subPage.type === 'home' && !currentCustomPage
      ? project.blocks.find((b) => b.style?.visibility !== 'hidden') ?? null
      : null;
  const basePageTopPad =
    project.advanceOptions.pageTopPadding ??
    (firstVisibleHomeBlock?.style.fullBleed ? 0 : 12);
  const firstBlockAbsorbsTopInset = Boolean(
    !isLive &&
      topSafeInsetPx > 0 &&
      firstVisibleHomeBlock &&
      basePageTopPad <= 6 &&
      (firstVisibleHomeBlock.style.fullBleed ||
        firstVisibleHomeBlock.type === 'hero_profile' ||
        firstVisibleHomeBlock.type === 'fnb_hero_slider')
  );

  const viewportCore = (
    <div
      className={
        isLive
          ? 'flex-1 min-h-[100dvh] relative flex flex-col'
          : `flex-1 min-h-0 relative overflow-hidden flex flex-col rounded-b-[inherit]${
              mobileTouchScroll ? ' mobile-sim-viewport' : ''
            }`
      }
    >
      {!isItemPreview && secondaryHeroBarNode}
      <div
        ref={scrollBodyRef}
        onClickCapture={(e) => {
          const target = e.target as HTMLElement | null;
          const anchor = target?.closest?.('a[href]') as HTMLAnchorElement | null;
          if (!anchor) return;
          const href = anchor.getAttribute('href') || '';
          if (!isWhatsappHref(href)) return;
          if (anchor.dataset.waTracked === '1') return;
          const label =
            anchor.getAttribute('data-wa-label') ||
            anchor.textContent?.trim().slice(0, 60) ||
            'Tombol WhatsApp';
          recordPreviewWaClick(label, href);
        }}
        onScroll={
          isLive
            ? undefined
            : (e) => {
                const el = e.currentTarget;
                const st = el.scrollTop;
                setPreviewScrollTop(st);
                if (topSafeInsetPx > 0) {
                  let threshold = 10;
                  if (firstBlockAbsorbsTopInset) {
                    const firstEl = el.querySelector<HTMLElement>('[data-preview-first-block="1"]');
                    if (firstEl) {
                      threshold = Math.max(16, firstEl.offsetHeight - topSafeInsetPx - 8);
                    }
                  }
                  const nextPast = st > threshold;
                  setIsScrolledPastHero((prev) => (prev === nextPast ? prev : nextPast));
                }
              }
        }
        className={
          Boolean(project.advanceOptions.pageViewportLock) &&
          subPage.type === 'home' &&
          !currentCustomPage
            ? 'flex-1 min-h-0 h-full overflow-hidden flex flex-col relative'
            : isLive
            ? 'flex-1 relative'
            : `flex-1 overflow-y-auto overflow-x-clip relative${mobileTouchScroll ? ' no-scrollbar' : ''}`
        }
        style={{
          backgroundColor: project.theme.canvasBg,
          color: project.theme.textColor,
          fontFamily: resolveCssFontFamily(project.theme.fontFamily),
          paddingTop: `${
            firstBlockAbsorbsTopInset ? basePageTopPad : basePageTopPad + (isLive ? 0 : topSafeInsetPx)
          }px`,
          paddingBottom:
            bottomNavbar.enabled && enabledNavItems.length > 0
              ? `${(() => {
                  const nm = resolveNavbarMetrics(bottomNavbar);
                  const isLock =
                    Boolean(project.advanceOptions.pageViewportLock) &&
                    subPage.type === 'home' &&
                    !currentCustomPage;
                  return (
                    nm.bottomOffset +
                    nm.barPaddingY * 2 +
                    nm.iconSize +
                    nm.labelSize +
                    (isLock ? 16 : 36)
                  );
                })()}px`
              : Boolean(project.advanceOptions.pageViewportLock) &&
                subPage.type === 'home' &&
                !currentCustomPage
              ? '12px'
              : isWidePreview
              ? '32px'
              : '24px',
        }}
      >
        {isItemPreview && secondaryHeroBarNode}
          {subPage.type === 'home' && (() => {
            const isViewportLockHome =
              Boolean(project.advanceOptions.pageViewportLock) && !currentCustomPage;
            return (
            <div
              data-viewport-lock={isViewportLockHome ? '1' : undefined}
              className={`app-container w-full mx-auto box-border ${
                previewSize.width >= 768 ? 'max-w-full' : 'max-w-[576px]'
              } ${
                isViewportLockHome ? 'flex-1 min-h-0 h-full flex flex-col' : ''
              } ${
                !isViewportLockHome &&
                (totalCartCount > 0 || floatingCartConfig?.alwaysShowWhenEmpty) &&
                (hasCartFeature || Boolean(floatingCartConfig))
                  ? 'pb-20'
                  : ''
              }`}
            >
              {activeTxSession &&
                (activeTxSession.step === 'payment_method' ||
                  activeTxSession.step === 'payment_confirm') &&
                !previewFlowScreen && (
                  <FlowPendingTransactionBanner
                    session={activeTxSession}
                    accentColor={project.theme.accentColor}
                    onResume={() => setSubPage({ type: activeTxSession.step })}
                    onDismiss={() => persistTxSession(null)}
                  />
                )}
              {currentCustomPage && currentCustomPage.showBackButton !== false && (
                <div
                  style={{ top: !isLive && topSafeInsetPx > 0 ? `${topSafeInsetPx}px` : '0px' }}
                  className="px-4 py-2.5 mb-2 border-b border-black/10 flex items-center justify-between gap-2 bg-white/85 backdrop-blur-xs sticky z-10"
                >
                  <button
                    type="button"
                    onClick={() => goBackPage()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#0F172A] text-xs font-bold cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>{currentCustomPage.backButtonLabel || 'Kembali'}</span>
                  </button>
                  <span className="text-xs font-bold truncate opacity-80">
                    {currentCustomPage.title}
                  </span>
                </div>
              )}
              {(() => {
                const rawPageBlocks = currentCustomPage
                  ? currentCustomPage.blocks
                  : project.blocks;
                const activeFilterBtn = activePreviewCategoryFilter?.button ?? null;
                const visiblePageBlocks = activeFilterBtn
                  ? rawPageBlocks
                      .filter((blk) => matchesCategoryFilter(blk, activeFilterBtn))
                      .map((blk) => filterBlockCardsForCategory(blk, activeFilterBtn))
                  : rawPageBlocks;
                const matchedContentCount = activeFilterBtn
                  ? visiblePageBlocks.filter((blk) => !isStructuralCategoryBlock(blk)).length
                  : 1;
                const firstRenderedVisibleId =
                  visiblePageBlocks.find((b) => b.style?.visibility !== 'hidden')?.id ?? null;
                const hasRootCardStack = visiblePageBlocks.some(
                  (b) =>
                    b.style?.visibility !== 'hidden' &&
                    b.type === 'container' &&
                    b.content.containerLayoutMode === 'card_stack_3d'
                );

                return (
                  <div
                    className={
                      isViewportLockHome
                        ? `flex-1 min-h-0 flex flex-col${
                            !hasRootCardStack && visiblePageBlocks.length > 0
                              ? ' justify-center'
                              : ''
                          }`
                        : undefined
                    }
                  >
                    {visiblePageBlocks.map((block) => {
                      const isFirstAbsorbingBlock =
                        firstBlockAbsorbsTopInset && block.id === firstRenderedVisibleId;
                      const isStickyCat =
                        block.type === 'category_tabs' &&
                        Boolean(block.content.categoryStickyHeader);
                      const hasSubpageBackBar = Boolean(
                        currentCustomPage && currentCustomPage.showBackButton !== false
                      );
                      const stickyBaseTop =
                        block.content.categoryStickyTopOffset !== undefined
                          ? Math.max(0, Math.min(120, block.content.categoryStickyTopOffset))
                          : hasSubpageBackBar
                          ? 45
                          : 0;
                      const stickyTopPx = stickyBaseTop + (isLive ? 0 : topSafeInsetPx);
                      const stickyBg =
                        block.content.categoryStickyBg?.trim() ||
                        (block.style.backgroundColor &&
                        block.style.backgroundColor !== 'transparent'
                          ? block.style.backgroundColor
                          : project.theme.cardBg || '#FFFFFF');
                      const isStackRoot =
                        block.type === 'container' &&
                        block.content.containerLayoutMode === 'card_stack_3d';

                      return (
                        <div
                          key={block.id}
                          data-preview-first-block={isFirstAbsorbingBlock ? '1' : undefined}
                          style={
                            isStickyCat
                              ? {
                                  position: 'sticky',
                                  top: `${stickyTopPx}px`,
                                  zIndex: 40,
                                  backgroundColor: stickyBg,
                                  backdropFilter: 'blur(12px)',
                                  WebkitBackdropFilter: 'blur(12px)',
                                  paddingTop: '6px',
                                  paddingBottom: '6px',
                                  borderBottom: '1px solid rgba(15, 23, 42, 0.08)',
                                  boxShadow: '0 6px 18px rgba(15, 23, 42, 0.08)',
                                }
                              : undefined
                          }
                          className={`${
                            block.style.fullBleed
                              ? isLive
                                ? 'w-full px-0'
                                : 'w-[calc(100%+2px)] -mx-px px-0'
                              : containerPaddingClass
                          }${
                            isViewportLockHome
                              ? hasRootCardStack && isStackRoot
                                ? ' my-auto shrink-0'
                                : ' shrink-0'
                              : ''
                          }`}
                        >
                          {renderPreviewBlock(
                            block,
                            0,
                            undefined,
                            false,
                            isFirstAbsorbingBlock ? topSafeInsetPx : 0
                          )}
                        </div>
                      );
                    })}
                    {activeFilterBtn && matchedContentCount === 0 && (
                      <div className={containerPaddingClass}>
                        <div className="my-3 p-5 rounded-2xl border border-black/10 bg-white/90 text-center shadow-xs space-y-2.5">
                          <p className="text-xs font-semibold text-slate-600">
                            Belum ada card atau produk pada kategori{' '}
                            <span className="font-bold text-slate-900">
                              &ldquo;{activeFilterBtn.label}&rdquo;
                            </span>
                            .
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              const tabId = activePreviewCategoryFilter?.tabBlockId;
                              setActivePreviewCategoryFilter(null);
                              if (tabId) {
                                setActiveCategoryTabs((prev) => ({ ...prev, [tabId]: '' }));
                              }
                            }}
                            style={{ backgroundColor: project.theme.accentColor }}
                            className="inline-flex items-center justify-center px-4 py-1.5 rounded-full text-white text-xs font-bold shadow-xs cursor-pointer"
                          >
                            Tampilkan Semua
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
            );
          })()}

          {subPage.type === 'detail' && detailContext && (() => {
            const { block, item } = detailContext;
            const detailCfg = resolveProductDetailConfig(flowConfig.productDetail);
            const cartEnabled = block.content.catalogCartEnabled ?? true;
            const variants = parseVariants(item.variants);
            const activeVariant =
              variants.includes(detailVariant) ? detailVariant : variants[0] ?? '';
            const photos = [item.image, ...(item.gallery ?? [])].filter(Boolean);
            const safePhotoIdx = Math.min(detailPhotoIdx, Math.max(0, photos.length - 1));
            const blockProductType = block.content.catalogProductType ?? 'physical';
            const singleEntry = createCartEntry(
              block.id,
              item,
              activeVariant,
              detailQty,
              blockProductType
            );
            const detailMeta = resolveBlockCartMeta(block, project.title);
            const detailTargetPhone = useGlobalCheckout
              ? hasExplicitGlobalPhone
                ? globalWaFallback || detailMeta.phone
                : detailMeta.phone || globalWaFallback
              : detailMeta.phone || globalWaFallback;
            const directWaUrl = buildWhatsappOrderUrl({
              phone: detailTargetPhone,
              storeName: useGlobalCheckout
                ? hasExplicitGlobalStore
                  ? globalCartCheckout.storeName?.trim() || detailMeta.storeName
                  : detailMeta.storeName || globalCartCheckout.storeName?.trim() || project.title
                : detailMeta.storeName,
              intro: useGlobalCheckout
                ? project.cartCheckout?.whatsappIntro
                  ? globalCartCheckout.whatsappIntro
                  : detailMeta.intro || globalCartCheckout.whatsappIntro
                : detailMeta.intro,
              items: [singleEntry],
            });
            const detailWishKey = `${block.id}::${item.id}`;
            const isDetailLiked = Boolean(peLikedMap[detailWishKey]);
            const aspectClass =
              detailCfg.photoAspect === '1/1'
                ? 'aspect-square'
                : detailCfg.photoAspect === '16/10'
                ? 'aspect-[16/10]'
                : 'aspect-4/3';
            const stockStatusLabel =
              item.stockText?.trim() ||
              block.content.productElements?.defaults?.stockText?.trim() ||
              'Tersedia';
            const shippingLabel =
              item.shippingText?.trim() ||
              block.content.productElements?.defaults?.shippingText?.trim() ||
              globalCartCheckout.shippingOptions?.find((o) => o.enabled)?.label ||
              'Siap Kirim';
            const ratingValue =
              item.rating?.trim() ||
              block.content.productElements?.defaults?.ratingText?.trim() ||
              '4.9';

            return (
              <div className={`app-container w-full max-w-[576px] mx-auto box-border ${containerPaddingClass} ${totalCartCount > 0 && cartEnabled ? 'pb-20' : 'pb-6'} space-y-4`}>
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSubPage({ type: 'home' });
                      scrollToTop();
                    }}
                    style={{
                      backgroundColor: project.theme.cardBg,
                      borderColor: project.theme.borderColor,
                      color: project.theme.textColor,
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer hover:opacity-90"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Kembali</span>
                  </button>

                  {cartEnabled && (
                    <button
                      type="button"
                      onClick={() => openCartPage(block.id)}
                      style={{
                        backgroundColor: project.theme.cardBg,
                        borderColor: project.theme.borderColor,
                        color: project.theme.textColor,
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer hover:opacity-90"
                    >
                      <ShoppingCart className="w-3.5 h-3.5" />
                      <span>Keranjang ({totalCartCount})</span>
                    </button>
                  )}
                </div>

                {/* Product Photo & Gallery */}
                <div
                  style={{
                    backgroundColor: project.theme.cardBg,
                    borderColor: project.theme.borderColor,
                  }}
                  className="rounded-2xl border overflow-hidden"
                >
                  <div className="relative bg-slate-100">
                    {detailCfg.showBadge && item.badge?.trim() && (
                      <span
                        className="absolute top-3 left-3 z-10 px-2.5 py-1 rounded-lg text-[11px] font-bold text-white shadow-xs"
                        style={{ backgroundColor: project.theme.accentColor }}
                      >
                        {item.badge.trim()}
                      </span>
                    )}
                    {detailCfg.showWishlist && (
                      <button
                        type="button"
                        onClick={() =>
                          setPeLikedMap((prev) => ({
                            ...prev,
                            [detailWishKey]: !prev[detailWishKey],
                          }))
                        }
                        aria-label="Simpan produk"
                        className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-white/90 backdrop-blur-xs shadow-sm flex items-center justify-center cursor-pointer hover:scale-105 transition-transform"
                      >
                        <Heart
                          className={`w-4 h-4 ${
                            isDetailLiked ? 'fill-rose-500 text-rose-500' : 'text-slate-600'
                          }`}
                        />
                      </button>
                    )}
                    {photos[safePhotoIdx] || item.image ? (
                      <img
                        src={photos[safePhotoIdx] || item.image}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className={`w-full ${aspectClass} object-cover block`}
                      />
                    ) : (
                      <div
                        className={`w-full ${aspectClass} flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-400 gap-1.5`}
                      >
                        <ShoppingBag className="w-10 h-10 opacity-50" />
                        <span className="text-[11px] font-semibold">Foto Produk</span>
                      </div>
                    )}
                  </div>
                  {detailCfg.showGallery && photos.length > 1 && (
                    <div className="p-2.5 flex items-center gap-2 overflow-x-auto border-t" style={{ borderColor: project.theme.borderColor }}>
                      {photos.map((pSrc, pIdx) => (
                        <button
                          key={`${item.id}_p_${pIdx}`}
                          type="button"
                          onClick={() => setDetailPhotoIdx(pIdx)}
                          style={{
                            borderColor:
                              pIdx === safePhotoIdx
                                ? project.theme.accentColor
                                : project.theme.borderColor,
                          }}
                          className={`w-14 h-14 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer transition-opacity ${
                            pIdx === safePhotoIdx ? 'opacity-100' : 'opacity-65 hover:opacity-100'
                          }`}
                        >
                          <img src={pSrc} alt="" className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Product Info */}
                <div
                  style={{
                    backgroundColor: project.theme.cardBg,
                    borderColor: project.theme.borderColor,
                  }}
                  className="rounded-2xl border p-4 space-y-3.5"
                >
                  <div>
                    {detailCfg.showCategory && item.subtitle && (
                      <div
                        className="inline-block text-[10.5px] font-bold uppercase tracking-wide mb-1 opacity-75"
                        style={{ color: project.theme.accentColor }}
                      >
                        {item.subtitle}
                      </div>
                    )}
                    <h2 className="text-lg font-bold leading-snug">{item.title}</h2>

                    <div className="flex items-baseline flex-wrap gap-2 mt-2">
                      <span
                        className="text-lg font-extrabold tabular-nums"
                        style={{ color: project.theme.accentColor }}
                      >
                        {item.price}
                      </span>
                      {detailCfg.showPriceStrike && item.comparePrice?.trim() && (
                        <span className="text-xs line-through opacity-55 tabular-nums">
                          {item.comparePrice.trim()}
                        </span>
                      )}
                      {detailCfg.showRating && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold opacity-80 ml-auto">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          <span>{ratingValue}</span>
                          {item.unitSold && (
                            <span className="opacity-70 font-normal">
                              · {item.unitSold} terjual
                            </span>
                          )}
                        </span>
                      )}
                    </div>

                    {(detailCfg.showStock || detailCfg.showShipping) && (
                      <div className="flex items-center flex-wrap gap-1.5 mt-2.5">
                        {detailCfg.showStock && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/12 text-emerald-700 text-[10.5px] font-semibold">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            <span>{stockStatusLabel}</span>
                          </span>
                        )}
                        {detailCfg.showShipping && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-500/10 text-[10.5px] font-semibold opacity-85">
                            <Truck className="w-3 h-3" />
                            <span>{shippingLabel}</span>
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {detailCfg.showVariants && variants.length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t" style={{ borderColor: project.theme.borderColor }}>
                      <div className="text-xs font-semibold opacity-80">Varian</div>
                      <div className="flex flex-wrap gap-1.5">
                        {variants.map((v) => {
                          const selected = v === activeVariant;
                          return (
                            <button
                              key={v}
                              type="button"
                              onClick={() => setDetailVariant(v)}
                              style={
                                selected
                                  ? {
                                      backgroundColor: project.theme.accentColor,
                                      borderColor: project.theme.accentColor,
                                      color: '#FFFFFF',
                                    }
                                  : {
                                      backgroundColor: 'transparent',
                                      borderColor: project.theme.borderColor,
                                      color: project.theme.textColor,
                                    }
                              }
                              className="px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors"
                            >
                              {v}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {cartEnabled && detailCfg.showQty && (
                    <div className="flex items-center justify-between pt-2 border-t" style={{ borderColor: project.theme.borderColor }}>
                      <span className="text-xs font-semibold opacity-80">Jumlah</span>
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setDetailQty((q) => Math.max(1, q - 1))}
                          style={{ borderColor: project.theme.borderColor }}
                          className="w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer hover:opacity-80"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-8 text-center text-sm font-bold tabular-nums">
                          {detailQty}
                        </span>
                        <button
                          type="button"
                          onClick={() => setDetailQty((q) => q + 1)}
                          style={{ borderColor: project.theme.borderColor }}
                          className="w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer hover:opacity-80"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  {detailCfg.showDescription && item.description?.trim() && (
                    <div className="pt-2 border-t space-y-1" style={{ borderColor: project.theme.borderColor }}>
                      <div className="text-xs font-semibold opacity-80">Deskripsi</div>
                      <div className="text-xs leading-relaxed opacity-90 whitespace-pre-line">
                        {item.description}
                      </div>
                    </div>
                  )}

                  <div className="pt-2 space-y-2">
                    {cartEnabled && (
                      <>
                        <button
                          type="button"
                          onClick={() => addToCart(block.id, item, activeVariant, detailQty)}
                          style={{ backgroundColor: project.theme.accentColor }}
                          className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-2 cursor-pointer hover:opacity-95"
                        >
                          <ShoppingCart className="w-4 h-4" />
                          <span>{detailCfg.ctaLabel || 'Tambah ke Keranjang'}</span>
                        </button>
                        <a
                          href={directWaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-wa-tracked="1"
                          onClick={(e) => {
                            if (!hasConfiguredWhatsappNumber(detailTargetPhone)) {
                              e.preventDefault();
                              showToast(
                                isLive
                                  ? 'Nomor WhatsApp toko belum tersedia'
                                  : 'Nomor WhatsApp tujuan belum diatur di Pusat Atur Pesanan'
                              );
                              return;
                            }
                            if (isItemPreview) {
                              e.preventDefault();
                              showToast('Pesan langsung WhatsApp aktif (Pratinjau Item)');
                              return;
                            }
                            recordPreviewWaClick(
                              `Pesan Langsung: ${item.title} x${detailQty}`,
                              directWaUrl,
                              singleEntry.unitPrice * detailQty
                            );
                          }}
                          className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 flex items-center justify-center gap-2 transition-colors"
                        >
                          <MessageCircle className="w-4 h-4" />
                          <span>Pesan Langsung via WhatsApp</span>
                        </a>
                      </>
                    )}

                    {item.url && !item.url.startsWith('https://example.com') && sanitizeExternalUrl(item.url, '') && (
                      <a
                        href={sanitizeExternalUrl(item.url, '#')}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          borderColor: project.theme.borderColor,
                          color: project.theme.textColor,
                        }}
                        className="w-full py-2.5 px-4 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 hover:opacity-85"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>{cartEnabled ? 'Kunjungi Tautan Produk' : item.ctaLabel || 'Buka Tautan'}</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}

          {subPage.type === 'business_profile' && (() => {
            const heroBlk = subPage.blockId
              ? findBlockById(project.blocks, subPage.blockId, bottomNavbar.items, projectPages)
              : project.blocks.find((b) => b.type === 'hero_profile') ?? null;
            const storeName =
              globalCartCheckout.storeName?.trim() ||
              heroBlk?.content.heroTitle?.trim() ||
              project.title ||
              'Profil Usaha';
            const logoUrl = heroBlk?.content.heroLogoImage?.trim() || '';
            const monogram = storeName
              .split(/\s+/)
              .filter(Boolean)
              .slice(0, 2)
              .map((w) => w[0]?.toUpperCase() || '')
              .join('') || 'PU';
            const subtitle =
              heroBlk?.content.heroSubtitle?.trim() ||
              'Informasi lengkap usaha, jam operasional, lokasi, dan kontak resmi kami.';
            const hours = heroBlk?.content.heroHours?.trim() || '';
            const rating = heroBlk?.content.heroRating?.trim() || '';
            const storeLoc = globalCartCheckout.storeLocation;
            const address =
              storeLoc?.address?.trim() ||
              storeLoc?.label?.trim() ||
              heroBlk?.content.heroLocation?.trim() ||
              '';
            const mapHref =
              storeLoc && typeof storeLoc.lat === 'number' && typeof storeLoc.lng === 'number'
                ? `https://www.google.com/maps/search/?api=1&query=${storeLoc.lat},${storeLoc.lng}`
                : address
                ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`
                : '';
            const accent = project.theme.accentColor || '#00A873';
            const waCenter = resolveWhatsappCenter(project);
            const primaryWa =
              heroBlk?.content.heroBarWaNumber?.trim() ||
              globalCartCheckout.whatsappNumber?.trim() ||
              waCenter.mainPhone ||
              '';
            const waContacts = (globalCartCheckout.waContacts ?? []).filter((w) =>
              Boolean(w.phone?.trim())
            );

            return (
              <div className={`app-container w-full max-w-[576px] mx-auto box-border ${containerPaddingClass} pb-10 space-y-4`}>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSubPage({ type: 'home' });
                      scrollToTop();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-2xs cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Kembali</span>
                  </button>
                  <span className="text-xs font-bold text-slate-500">Profil Usaha</span>
                </div>

                {/* Kartu Profil Utama */}
                <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs overflow-hidden">
                  <div
                    style={{ backgroundColor: heroBlk?.content.heroBarBg || accent }}
                    className="h-20 relative"
                  />
                  <div className="px-4 pb-5 -mt-9 relative">
                    <div
                      style={{
                        backgroundColor: logoUrl ? '#FFFFFF' : heroBlk?.content.heroLogoBg || '#0F172A',
                        color: heroBlk?.content.heroLogoColor || '#FFFFFF',
                      }}
                      className="w-16 h-16 rounded-2xl border-4 border-white shadow-md overflow-hidden flex items-center justify-center font-black text-lg"
                    >
                      {logoUrl ? (
                        <img
                          src={logoUrl}
                          alt={storeName}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span>{monogram}</span>
                      )}
                    </div>

                    <div className="mt-3 space-y-1">
                      <h2 className="text-lg font-extrabold text-slate-900 leading-tight">
                        {storeName}
                      </h2>
                      <p className="text-xs text-slate-600 leading-relaxed">{subtitle}</p>
                    </div>

                    {(hours || rating) && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {rating && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200/80 text-[11px] font-bold text-amber-700">
                            ★ {rating}
                          </span>
                        )}
                        {hours && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-[11px] font-semibold text-emerald-700">
                            {hours}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Lokasi & Alamat Usaha */}
                {address && (
                  <div className="rounded-2xl bg-white border border-slate-200/80 p-4 space-y-2.5 shadow-2xs">
                    <div className="text-xs font-extrabold text-slate-800 uppercase tracking-wide">
                      Lokasi Usaha
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{address}</p>
                    {mapHref && (
                      <a
                        href={mapHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: accent, borderColor: `${accent}44`, backgroundColor: `${accent}10` }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold"
                      >
                        <span>Buka di Google Maps →</span>
                      </a>
                    )}
                  </div>
                )}

                {/* Kontak Resmi / Admin WhatsApp */}
                {(primaryWa || waContacts.length > 0) && (
                  <div className="rounded-2xl bg-white border border-slate-200/80 p-4 space-y-2.5 shadow-2xs">
                    <div className="text-xs font-extrabold text-slate-800 uppercase tracking-wide">
                      Hubungi Kami
                    </div>
                    <div className="space-y-2">
                      {waContacts.length > 0 ? (
                        waContacts.map((ct) => {
                          const cleanPhone = normalizeWhatsappNumber(ct.phone);
                          const waHref = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
                            `Halo ${storeName}, saya ingin bertanya.`
                          )}`;
                          return (
                            <a
                              key={ct.id}
                              href={waHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ backgroundColor: accent }}
                              className="w-full py-2.5 px-3.5 rounded-xl text-white text-xs font-bold flex items-center justify-between gap-2 shadow-xs"
                            >
                              <span className="truncate">{ct.name || 'Admin WhatsApp'}</span>
                              <span className="text-[11px] opacity-90 shrink-0">Chat WA →</span>
                            </a>
                          );
                        })
                      ) : (
                        <a
                          href={`https://wa.me/${normalizeWhatsappNumber(primaryWa)}?text=${encodeURIComponent(
                            `Halo ${storeName}, saya ingin bertanya.`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ backgroundColor: accent }}
                          className="w-full py-2.5 px-3.5 rounded-xl text-white text-xs font-bold flex items-center justify-center gap-2 shadow-xs"
                        >
                          <span>Hubungi via WhatsApp</span>
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {subPage.type === 'consult' && (
            <div className={`app-container w-full max-w-[576px] mx-auto box-border ${containerPaddingClass} pb-10`}>
              <ConsultFullPageView
                block={subPage.block ?? null}
                globalConsult={globalConsultCenter}
                fallbackWaNumber={globalWaFallback || ads.waAddonNumber}
                businessName={project.title}
                onBack={() => {
                  setSubPage({ type: 'home' });
                  scrollToTop();
                }}
                onWaSent={(lbl, href) => recordPreviewWaClick(lbl, href)}
              />
            </div>
          )}

          {subPage.type === 'combined' && (
            <div className={`app-container w-full max-w-[576px] mx-auto box-border ${containerPaddingClass} pb-10`}>
              <CombinedFullPageView
                cartItems={cart.map((entry) => ({
                  key: entry.key,
                  title: entry.title,
                  variant: entry.variant,
                  price: entry.unitPrice,
                  qty: entry.qty,
                  image: entry.image,
                }))}
                onUpdateQty={(key, delta) => updateCartQty(key, delta)}
                onRemoveItem={(key) => removeFromCart(key)}
                onClearCart={() => setCart([])}
                combinedConfig={globalCombinedCenter}
                consultConfig={globalConsultCenter}
                cartCheckout={globalCartCheckout}
                fallbackWaNumber={globalWaFallback || ads.waAddonNumber}
                businessName={project.title}
                shopIntro={globalCartCheckout.whatsappIntro}
                isLive={isLive}
                isItemPreview={isItemPreview}
                onBack={() => {
                  setSubPage({ type: 'home' });
                  scrollToTop();
                }}
                onWaSent={(lbl, href, orderVal) => recordPreviewWaClick(lbl, href, orderVal)}
              />
            </div>
          )}

          {subPage.type === 'cart' && (
            <div className={`app-container w-full max-w-[576px] mx-auto box-border ${containerPaddingClass} pb-8 space-y-4`}>
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSubPage({ type: 'home' });
                    scrollToTop();
                  }}
                  style={{
                    backgroundColor: project.theme.cardBg,
                    borderColor: project.theme.borderColor,
                    color: project.theme.textColor,
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer hover:opacity-90"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Kembali</span>
                </button>
                {cart.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setCart([])}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-red-600 hover:bg-red-500/10 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Kosongkan</span>
                  </button>
                )}
              </div>

              {useGlobalCheckout &&
                globalCartCheckout.checkoutPageTitleEnabled !== false &&
                (globalCartCheckout.checkoutPageTitle !== undefined
                  ? globalCartCheckout.checkoutPageTitle
                  : 'Checkout Pesanan'
                ).trim() && (
                  <h2 className="text-base font-bold tracking-tight px-0.5">
                    {(globalCartCheckout.checkoutPageTitle !== undefined
                      ? globalCartCheckout.checkoutPageTitle
                      : 'Checkout Pesanan'
                    ).trim()}
                  </h2>
                )}

              {cart.length === 0 ? (
                <div
                  style={{
                    backgroundColor: project.theme.cardBg,
                    borderColor: project.theme.borderColor,
                  }}
                  className="rounded-2xl border p-8 text-center space-y-3"
                >
                  <div className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center bg-slate-500/10">
                    <ShoppingBag className="w-6 h-6 opacity-60" />
                  </div>
                  <div className="text-sm font-bold">Keranjang masih kosong</div>
                  <p className="text-xs opacity-70">
                    Pilih produk dari katalog terlebih dahulu untuk memesan via WhatsApp.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubPage({ type: 'home' })}
                    style={{ backgroundColor: project.theme.accentColor }}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer hover:opacity-95"
                  >
                    Lihat Katalog Produk
                  </button>
                </div>
              ) : (
                <>
                  {useGlobalCheckout && globalOrderTypeBuckets.length > 0 ? (
                    /* Dynamic Per-Tipe-Order Checkout Cards + Data Pemesan in exact checkoutCardOrder */
                    <>
                      {(() => {
                        const bucketMap = new Map(
                          globalOrderTypeBuckets.map((b) => [b.btn.id, b])
                        );
                        const orderedRenderKeys: string[] = [];
                        const renderedBucketIds = new Set<string>();
                        for (const cardKey of globalCheckoutCardOrder) {
                          if (cardKey === CUSTOMER_INFO_CARD_KEY) {
                            orderedRenderKeys.push(cardKey);
                          } else {
                            const btnId = parseOrderTypeCardKey(cardKey);
                            if (btnId && bucketMap.has(btnId)) {
                              renderedBucketIds.add(btnId);
                              orderedRenderKeys.push(cardKey);
                            }
                          }
                        }
                        for (const b of globalOrderTypeBuckets) {
                          if (!renderedBucketIds.has(b.btn.id)) {
                            const custIdx = orderedRenderKeys.indexOf(CUSTOMER_INFO_CARD_KEY);
                            const key = `order_type:${b.btn.id}`;
                            if (custIdx >= 0) orderedRenderKeys.splice(custIdx, 0, key);
                            else orderedRenderKeys.push(key);
                          }
                        }

                        return orderedRenderKeys.map((cardKey) => {
                          if (cardKey === CUSTOMER_INFO_CARD_KEY) {
                            if (!activeAskCustomerInfo || activeCustomerFields.length === 0) {
                              return null;
                            }
                            return (
                              <div
                                key={cardKey}
                                style={{
                                  backgroundColor: project.theme.cardBg,
                                  borderColor: project.theme.borderColor,
                                }}
                                className="rounded-2xl border p-4 space-y-2.5"
                              >
                                <div className="text-xs font-bold">Data Pemesan</div>
                                {activeCustomerFields.map((field) => (
                                  <div key={field.id} className="space-y-1">
                                    <label className="block text-[11px] font-semibold opacity-80">
                                      {field.label}
                                      {field.required ? ' *' : ''}
                                    </label>
                                    {field.type === 'textarea' ? (
                                      <textarea
                                        rows={2}
                                        value={customFieldValues[field.id] ?? ''}
                                        placeholder={field.placeholder || field.label}
                                        onChange={(e) => {
                                          setCustomFieldValues((prev) => ({
                                            ...prev,
                                            [field.id]: e.target.value,
                                          }));
                                          if (cartCheckoutError) setCartCheckoutError('');
                                        }}
                                        style={{ borderColor: project.theme.borderColor }}
                                        className="w-full px-3 py-2 rounded-xl border bg-transparent text-xs outline-none resize-none"
                                      />
                                    ) : (
                                      <input
                                        type={field.type}
                                        value={customFieldValues[field.id] ?? ''}
                                        placeholder={field.placeholder || field.label}
                                        onChange={(e) => {
                                          setCustomFieldValues((prev) => ({
                                            ...prev,
                                            [field.id]: e.target.value,
                                          }));
                                          if (cartCheckoutError) setCartCheckoutError('');
                                        }}
                                        style={{ borderColor: project.theme.borderColor }}
                                        className="w-full px-3 py-2 rounded-xl border bg-transparent text-xs outline-none"
                                      />
                                    )}
                                  </div>
                                ))}
                              </div>
                            );
                          }

                          const btnId = parseOrderTypeCardKey(cardKey);
                          const bucket = btnId ? bucketMap.get(btnId) : undefined;
                          if (!bucket) return null;

                          const { btn, entries, cfg } = bucket;
                          const bucketHasPhysical = entries.some((e) =>
                            isPhysicalProductType(e.productType)
                          );
                          const bucketEnabledOpts = cfg.shippingOptions.filter(
                            (o) => o.enabled !== false
                          );
                          const bucketShowChoices =
                            cfg.shippingEnabled &&
                            bucketHasPhysical &&
                            bucketEnabledOpts.length > 0;
                          const shipState = orderTypeShipState[btn.id] ?? {};
                          const selIdxRaw = bucketEnabledOpts.findIndex(
                            (o) => o.id === shipState.optionId
                          );
                          const selIdx = selIdxRaw >= 0 ? selIdxRaw : 0;
                          const activeOpt = bucketEnabledOpts[selIdx];
                          const bucketPickupNote = collectCartPickupNotes(entries).join('; ');

                          const patchShipState = (
                            patch: Partial<{
                              optionId?: string;
                              arrivalTime?: string;
                              guestCount?: string;
                              checklistCheckedMap?: Record<number, boolean>;
                            }>
                          ) => {
                            setOrderTypeShipState((prev) => ({
                              ...prev,
                              [btn.id]: {
                                ...(prev[btn.id] ?? {}),
                                ...patch,
                              },
                            }));
                            if (cartCheckoutError) setCartCheckoutError('');
                          };

                          return (
                            <React.Fragment key={cardKey}>
                            <div
                              style={{
                                backgroundColor: project.theme.cardBg,
                                borderColor: project.theme.borderColor,
                              }}
                              className="rounded-2xl border p-4 space-y-3"
                            >
                              <div className="text-sm font-bold">{btn.label}</div>

                              {/* Items belonging to this Tipe Order */}
                              <div className="space-y-3">
                                {entries.map((entry) => {
                                  const lookupKey = entry.itemId
                                    ? `${entry.blockId}::${entry.itemId}`
                                    : entry.blockId;
                                  const entryGroupId =
                                    orderableGroupIdLookup.get(lookupKey) ||
                                    orderableGroupIdLookup.get(entry.blockId) ||
                                    entry.blockId;
                                  const productNotes = resolveEffectiveProductNotes(
                                    globalCartCheckout,
                                    lookupKey,
                                    entryGroupId,
                                    entry.blockId
                                  );
                                  const productStocks = resolveEffectiveProductStocks(
                                    globalCartCheckout,
                                    lookupKey,
                                    entryGroupId,
                                    entry.blockId
                                  );

                                  return (
                                  <div key={entry.key} className="space-y-2">
                                    <div className="flex items-start gap-3">
                                      {entry.image ? (
                                        <img
                                          src={entry.image}
                                          alt={entry.title}
                                          referrerPolicy="no-referrer"
                                          className="w-12 h-12 rounded-xl object-cover bg-slate-100 shrink-0"
                                        />
                                      ) : (
                                        <div className="w-12 h-12 rounded-xl bg-slate-500/10 flex items-center justify-center shrink-0">
                                          <ShoppingBag className="w-5 h-5 opacity-50" />
                                        </div>
                                      )}
                                      <div className="min-w-0 flex-1 space-y-1">
                                        <div className="flex items-start justify-between gap-2">
                                          <div className="min-w-0">
                                            <div className="text-xs font-bold leading-snug">
                                              {entry.title}
                                            </div>
                                            {entry.variant && (
                                              <div className="text-[11px] opacity-70">
                                                Varian: {entry.variant}
                                              </div>
                                            )}
                                            {productStocks.length > 0 && (
                                              <div className="flex flex-wrap items-center gap-1 mt-1">
                                                {productStocks.map((st) => (
                                                  <span
                                                    key={`rt-st-${entry.key}-${st.stockType.id}`}
                                                    style={{
                                                      backgroundColor: `${st.stockType.color}18`,
                                                      color: st.stockType.color,
                                                    }}
                                                    className="px-1.5 py-0.5 rounded text-[10px] font-bold leading-none"
                                                  >
                                                    {st.stockType.label}
                                                    {st.quantity ? ` · ${st.quantity}` : ''}
                                                  </span>
                                                ))}
                                              </div>
                                            )}
                                          </div>
                                          <button
                                            type="button"
                                            onClick={() => removeFromCart(entry.key)}
                                            title="Hapus item"
                                            className="p-0.5 rounded-md text-slate-400 hover:text-red-500 cursor-pointer shrink-0"
                                          >
                                            <X className="w-3.5 h-3.5" />
                                          </button>
                                        </div>

                                        <div className="flex items-center justify-between gap-2">
                                          <div
                                            className={`text-xs font-bold tabular-nums ${
                                              cfg.pricingMode === 'estimate' && entry.unitPrice > 0
                                                ? 'text-amber-700'
                                                : ''
                                            }`}
                                            style={
                                              cfg.pricingMode === 'auto' && entry.unitPrice > 0
                                                ? { color: project.theme.accentColor }
                                                : undefined
                                            }
                                          >
                                            {cfg.pricingMode === 'auto' && entry.unitPrice > 0 ? (
                                              formatRupiah(entry.unitPrice * entry.qty)
                                            ) : cfg.pricingMode === 'estimate' &&
                                              entry.unitPrice > 0 ? (
                                              `Est. ${formatRupiah(entry.unitPrice * entry.qty)}`
                                            ) : (
                                              <span className="font-medium opacity-70">
                                                {btn.label}
                                              </span>
                                            )}
                                          </div>

                                          <div className="inline-flex items-center gap-1.5">
                                            <button
                                              type="button"
                                              onClick={() => updateCartQty(entry.key, -1)}
                                              style={{ borderColor: project.theme.borderColor }}
                                              className="w-6 h-6 rounded-md border flex items-center justify-center cursor-pointer"
                                            >
                                              <Minus className="w-3 h-3" />
                                            </button>
                                            <span className="w-5 text-center text-xs font-bold tabular-nums">
                                              {entry.qty}
                                            </span>
                                            <button
                                              type="button"
                                              onClick={() => updateCartQty(entry.key, 1)}
                                              style={{ borderColor: project.theme.borderColor }}
                                              className="w-6 h-6 rounded-md border flex items-center justify-center cursor-pointer"
                                            >
                                              <Plus className="w-3 h-3" />
                                            </button>
                                          </div>
                                        </div>
                                      </div>
                                    </div>

                                    {productNotes.length > 0 && (
                                      <div className="rounded-xl bg-amber-50/90 border border-amber-200 px-2.5 py-1.5 space-y-0.5">
                                        {productNotes.map((pn, pIdx) => (
                                          <div
                                            key={`rt-pn-${entry.key}-${pIdx}`}
                                            className="text-[11px] font-medium text-amber-900 flex items-start gap-1.5 leading-snug"
                                          >
                                            <StickyNote className="w-3 h-3 shrink-0 mt-0.5 text-amber-600" />
                                            <span>{pn}</span>
                                          </div>
                                        ))}
                                      </div>
                                    )}

                                    {cfg.itemNoteEnabled && (
                                      <div className="space-y-1">
                                        {cfg.itemNoteRequired && (
                                          <div className="text-[10.5px] font-semibold text-rose-600">
                                            Catatan item * (Wajib diisi)
                                          </div>
                                        )}
                                        <input
                                          type="text"
                                          value={cartItemNotes[entry.key] ?? ''}
                                          placeholder={
                                            cfg.itemNoteRequired
                                              ? `${cfg.itemNotePlaceholder} *`
                                              : cfg.itemNotePlaceholder
                                          }
                                          onChange={(e) => {
                                            setCartItemNotes((prev) => ({
                                              ...prev,
                                              [entry.key]: e.target.value,
                                            }));
                                            if (cartCheckoutError) setCartCheckoutError('');
                                          }}
                                          style={{
                                            borderColor:
                                              cfg.itemNoteRequired &&
                                              !(cartItemNotes[entry.key] ?? '').trim()
                                                ? '#FDA4AF'
                                                : project.theme.borderColor,
                                          }}
                                          className="w-full px-3 py-1.5 rounded-xl border bg-transparent text-xs outline-none"
                                        />
                                      </div>
                                    )}
                                  </div>
                                  );
                                })}
                              </div>

                              {/* Independent Card Notice Box */}
                              {cfg.cardNoticeEnabled && cfg.cardNoticeText.trim() && (
                                <div className="rounded-xl bg-amber-50 border-2 border-amber-300 p-3 text-amber-950 space-y-1">
                                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                                    <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                    <span>{cfg.cardNoticeTitle?.trim() || 'Catatan:'}</span>
                                  </div>
                                  <p className="text-xs font-bold leading-relaxed text-amber-950 whitespace-pre-line">
                                    {cfg.cardNoticeText}
                                  </p>
                                </div>
                              )}
                            </div>

                            {/* Card Terpisah Tepat di Bawahnya: Opsi Pengiriman / Layanan (Gaya A: Opsi Terpilih + Ganti) */}
                            {bucketShowChoices && activeOpt && (() => {
                              const isPickerOpen = Boolean(shipPickerOpenByType[btn.id]);
                              const optChecklists = resolveShippingOptionChecklistItems(activeOpt);
                              const hasExtraInputs = Boolean(
                                activeOpt.askArrivalTime || activeOpt.askGuestCount
                              );
                              const activeNotes = resolveShippingOptionNotes(activeOpt)
                                .map((n) => ({
                                  ...n,
                                  items: n.items.map((it) => it.trim()).filter(Boolean),
                                }))
                                .filter((n) => n.items.length > 0);

                              return (
                                <div
                                  style={{
                                    backgroundColor: project.theme.cardBg,
                                    borderColor: project.theme.borderColor,
                                  }}
                                  className="rounded-2xl border p-4 space-y-3"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="text-xs font-bold">
                                      {cfg.shippingSectionTitle}
                                    </div>
                                    {bucketMap.size > 1 && (
                                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-500/10 opacity-80 shrink-0">
                                        {btn.label}
                                      </span>
                                    )}
                                  </div>

                                  {/* Selected Option Bar + Tombol Ganti */}
                                  <div
                                    style={{
                                      borderColor: project.theme.accentColor,
                                      backgroundColor: `${project.theme.accentColor}12`,
                                    }}
                                    className="rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2"
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <span
                                        style={{ backgroundColor: project.theme.accentColor }}
                                        className="w-5 h-5 rounded-full text-white flex items-center justify-center shrink-0"
                                      >
                                        <Check className="w-3 h-3" />
                                      </span>
                                      <div className="min-w-0">
                                        <div className="text-xs font-bold leading-snug truncate">
                                          {activeOpt.label}
                                        </div>
                                        {bucketEnabledOpts.length > 1 && (
                                          <div className="text-[10.5px] opacity-70">
                                            Pilihan aktif · {bucketEnabledOpts.length} opsi tersedia
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                    {bucketEnabledOpts.length > 1 && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setShipPickerOpenByType((prev) => ({
                                            ...prev,
                                            [btn.id]: !prev[btn.id],
                                          }))
                                        }
                                        style={{
                                          borderColor: project.theme.accentColor,
                                          color: project.theme.accentColor,
                                          backgroundColor: project.theme.cardBg,
                                        }}
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer shrink-0 whitespace-nowrap"
                                      >
                                        <span>{isPickerOpen ? 'Tutup' : 'Ganti'}</span>
                                        <ChevronDown
                                          className={`w-3.5 h-3.5 transition-transform ${
                                            isPickerOpen ? 'rotate-180' : ''
                                          }`}
                                        />
                                      </button>
                                    )}
                                  </div>

                                  {/* Daftar Pilihan saat klik "Ganti" */}
                                  {isPickerOpen && bucketEnabledOpts.length > 1 && (
                                    <div
                                      style={{ borderColor: project.theme.borderColor }}
                                      className="rounded-xl border p-2 space-y-1.5"
                                    >
                                      <div className="px-1 text-[10.5px] font-semibold opacity-65">
                                        Pilih salah satu layanan:
                                      </div>
                                      {bucketEnabledOpts.map((opt, idx) => {
                                        const isSelected = activeOpt.id === opt.id;
                                        return (
                                          <button
                                            key={opt.id}
                                            type="button"
                                            onClick={() => {
                                              if (activeOpt.id !== opt.id) {
                                                patchShipState({
                                                  optionId: opt.id,
                                                  checklistCheckedMap: {},
                                                });
                                              } else {
                                                patchShipState({ optionId: opt.id });
                                              }
                                              setShipPickerOpenByType((prev) => ({
                                                ...prev,
                                                [btn.id]: false,
                                              }));
                                            }}
                                            style={
                                              isSelected
                                                ? {
                                                    borderColor: project.theme.accentColor,
                                                    backgroundColor: `${project.theme.accentColor}14`,
                                                  }
                                                : { borderColor: project.theme.borderColor }
                                            }
                                            className="w-full text-left flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border transition-colors cursor-pointer"
                                          >
                                            <div className="flex items-center gap-2.5 min-w-0">
                                              <input
                                                type="radio"
                                                name={`lynk_ship_${btn.id}`}
                                                checked={isSelected}
                                                readOnly
                                                className="shrink-0 pointer-events-none"
                                              />
                                              <span className="text-xs font-semibold leading-snug truncate">
                                                {idx + 1}. {opt.label}
                                              </span>
                                            </div>
                                            {isSelected && (
                                              <span
                                                style={{ color: project.theme.accentColor }}
                                                className="text-[10.5px] font-bold shrink-0"
                                              >
                                                Terpilih
                                              </span>
                                            )}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  )}

                                  {/* Keterangan, Form & Checklist khusus Opsi Terpilih */}
                                  {!isPickerOpen && (
                                    <div className="space-y-2.5">
                                      {activeNotes.length > 0 && (
                                        <div className="space-y-2">
                                          {activeNotes.map((noteGrp) => (
                                            <div
                                              key={noteGrp.id}
                                              className="rounded-xl bg-amber-50 border-2 border-amber-300 p-3 text-amber-950 space-y-1"
                                            >
                                              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                                                <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                                <span>{noteGrp.title?.trim() || 'Catatan:'}</span>
                                              </div>
                                              {noteGrp.items.length === 1 ? (
                                                <p className="text-xs font-bold leading-relaxed text-amber-950 whitespace-pre-line">
                                                  {noteGrp.items[0]}
                                                </p>
                                              ) : (
                                                <ul className="space-y-1 text-xs font-bold leading-relaxed text-amber-950 list-disc pl-4">
                                                  {noteGrp.items.map((item, itemIdx) => (
                                                    <li key={itemIdx}>{item}</li>
                                                  ))}
                                                </ul>
                                              )}
                                            </div>
                                          ))}
                                        </div>
                                      )}

                                      {activeOpt.id === 'ambil_sendiri' && bucketPickupNote && (
                                        <div className="text-[11px] font-semibold text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 leading-snug">
                                          Info Produk: {bucketPickupNote}
                                        </div>
                                      )}

                                      {hasExtraInputs && (
                                        <div
                                          className={`grid gap-2 ${
                                            activeOpt.askArrivalTime && activeOpt.askGuestCount
                                              ? 'grid-cols-2'
                                              : 'grid-cols-1'
                                          }`}
                                        >
                                          {activeOpt.askArrivalTime && (
                                            <div>
                                              <label className="block text-[11px] font-semibold opacity-80 mb-1">
                                                {activeOpt.arrivalTimeLabel || 'Waktu'}
                                                {activeOpt.arrivalTimeRequired ? ' *' : ''}
                                              </label>
                                              <input
                                                type="text"
                                                value={shipState.arrivalTime ?? ''}
                                                placeholder={
                                                  activeOpt.arrivalTimePlaceholder ||
                                                  'Contoh: 18:30 WIB'
                                                }
                                                onChange={(e) =>
                                                  patchShipState({
                                                    arrivalTime: e.target.value,
                                                  })
                                                }
                                                style={{
                                                  borderColor: project.theme.borderColor,
                                                  backgroundColor: project.theme.cardBg,
                                                }}
                                                className="w-full px-2.5 py-1.5 rounded-lg border text-xs outline-none"
                                              />
                                            </div>
                                          )}
                                          {activeOpt.askGuestCount && (
                                            <div>
                                              <label className="block text-[11px] font-semibold opacity-80 mb-1">
                                                {activeOpt.guestCountLabel || 'Jumlah Orang'}
                                                {activeOpt.guestCountRequired ? ' *' : ''}
                                              </label>
                                              <input
                                                type="text"
                                                value={shipState.guestCount ?? ''}
                                                placeholder={
                                                  activeOpt.guestCountPlaceholder ||
                                                  'Contoh: 4 orang'
                                                }
                                                onChange={(e) =>
                                                  patchShipState({
                                                    guestCount: e.target.value,
                                                  })
                                                }
                                                style={{
                                                  borderColor: project.theme.borderColor,
                                                  backgroundColor: project.theme.cardBg,
                                                }}
                                                className="w-full px-2.5 py-1.5 rounded-lg border text-xs outline-none"
                                              />
                                            </div>
                                          )}
                                        </div>
                                      )}

                                      {activeOpt.checklistEnabled && optChecklists.length > 0 && (
                                        <div className="space-y-1.5">
                                          {activeOpt.checklistRequired && (
                                            <div className="text-[10.5px] font-semibold text-rose-600">
                                              Checklist Wajib Dicentang *
                                            </div>
                                          )}
                                          {optChecklists.map((chkText, cIdx) => {
                                            const checked = Boolean(
                                              shipState.checklistCheckedMap?.[cIdx]
                                            );
                                            return (
                                              <label
                                                key={`${btn.id}_${activeOpt.id}_chk_${cIdx}`}
                                                style={{
                                                  borderColor: checked
                                                    ? '#10B981'
                                                    : project.theme.borderColor,
                                                  backgroundColor: project.theme.cardBg,
                                                }}
                                                className="flex items-start gap-2 p-2.5 rounded-lg border cursor-pointer"
                                              >
                                                <input
                                                  type="checkbox"
                                                  checked={checked}
                                                  onChange={(e) =>
                                                    patchShipState({
                                                      checklistCheckedMap: {
                                                        ...(shipState.checklistCheckedMap ?? {}),
                                                        [cIdx]: e.target.checked,
                                                      },
                                                    })
                                                  }
                                                  className="mt-0.5 shrink-0 accent-emerald-600 cursor-pointer"
                                                />
                                                <span className="text-[11px] font-medium leading-relaxed">
                                                  {chkText}
                                                </span>
                                              </label>
                                            );
                                          })}
                                        </div>
                                      )}

                                      {globalCartCheckout.storeLocation?.enabled !== false &&
                                        globalCartCheckout.storeLocation?.shippingEstimatorEnabled !== false &&
                                        activeOpt.courierEstimator?.enabled && (
                                        <BuyerCourierEstimatorWidget
                                          config={resolveCourierEstimatorConfig(
                                            activeOpt,
                                            globalCartCheckout.businessCategory
                                          )}
                                          businessCategory={globalCartCheckout.businessCategory}
                                          storeLocation={globalCartCheckout.storeLocation}
                                          subtotal={entries.reduce(
                                            (s, e) => s + e.unitPrice * e.qty,
                                            0
                                          )}
                                          accentColor={
                                            globalCartCheckout.checkoutAccentColor ||
                                            project.theme.accentColor ||
                                            '#059669'
                                          }
                                          selection={courierSelectionByType[btn.id] || null}
                                          onSelectionChange={(nextSel) =>
                                            setCourierSelectionByType((prev) => ({
                                              ...prev,
                                              [btn.id]: nextSel,
                                            }))
                                          }
                                        />
                                      )}
                                    </div>
                                  )}
                                </div>
                              );
                            })()}
                            </React.Fragment>
                          );
                        });
                      })()}
                    </>
                  ) : (
                    <>
                      {/* Legacy Block-Level Checkout */}
                      <div
                        style={{
                          backgroundColor: project.theme.cardBg,
                          borderColor: project.theme.borderColor,
                        }}
                        className="rounded-2xl border divide-y"
                      >
                        {cart.map((entry) => (
                          <div
                            key={entry.key}
                            style={{ borderColor: project.theme.borderColor }}
                            className="p-3 flex items-start gap-3"
                          >
                            {entry.image ? (
                              <img
                                src={entry.image}
                                alt={entry.title}
                                referrerPolicy="no-referrer"
                                className="w-14 h-14 rounded-xl object-cover bg-slate-100 shrink-0"
                              />
                            ) : (
                              <div className="w-14 h-14 rounded-xl bg-slate-500/10 flex items-center justify-center shrink-0">
                                <ShoppingBag className="w-5 h-5 opacity-50" />
                              </div>
                            )}
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="text-xs font-bold leading-snug">{entry.title}</div>
                                  {entry.variant && (
                                    <div className="text-[11px] opacity-70">
                                      Varian: {entry.variant}
                                    </div>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => removeFromCart(entry.key)}
                                  title="Hapus item"
                                  className="p-1 rounded-md text-slate-400 hover:text-red-500 cursor-pointer shrink-0"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              <div className="flex items-center justify-between gap-2 pt-1">
                                <div
                                  className="text-xs font-bold tabular-nums"
                                  style={{ color: project.theme.accentColor }}
                                >
                                  {entry.unitPrice > 0
                                    ? entry.qty > 1
                                      ? `${entry.qty} × ${formatRupiah(entry.unitPrice)} = ${formatRupiah(
                                          entry.unitPrice * entry.qty
                                        )}`
                                      : formatRupiah(entry.unitPrice * entry.qty)
                                    : entry.priceText || 'Sesuai konfirmasi WA'}
                                </div>

                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => updateCartQty(entry.key, -1)}
                                    style={{ borderColor: project.theme.borderColor }}
                                    className="w-6 h-6 rounded-md border flex items-center justify-center cursor-pointer"
                                  >
                                    <Minus className="w-3 h-3" />
                                  </button>
                                  <span className="w-6 text-center text-xs font-bold tabular-nums">
                                    {entry.qty}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => updateCartQty(entry.key, 1)}
                                    style={{ borderColor: project.theme.borderColor }}
                                    className="w-6 h-6 rounded-md border flex items-center justify-center cursor-pointer"
                                  >
                                    <Plus className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      {activeAskCustomerInfo && activeCustomerFields.length > 0 && (
                        <div
                          style={{
                            backgroundColor: project.theme.cardBg,
                            borderColor: project.theme.borderColor,
                          }}
                          className="rounded-2xl border p-4 space-y-2.5"
                        >
                          <div className="text-xs font-bold">Data Pemesan</div>
                          {activeCustomerFields.map((field) => (
                            <div key={field.id} className="space-y-1">
                              <label className="block text-[11px] font-semibold opacity-80">
                                {field.label}
                                {field.required ? ' *' : ''}
                              </label>
                              {field.type === 'textarea' ? (
                                <textarea
                                  rows={2}
                                  value={customFieldValues[field.id] ?? ''}
                                  placeholder={field.placeholder || field.label}
                                  onChange={(e) => {
                                    setCustomFieldValues((prev) => ({
                                      ...prev,
                                      [field.id]: e.target.value,
                                    }));
                                    if (cartCheckoutError) setCartCheckoutError('');
                                  }}
                                  style={{ borderColor: project.theme.borderColor }}
                                  className="w-full px-3 py-2 rounded-xl border bg-transparent text-xs outline-none resize-none"
                                />
                              ) : (
                                <input
                                  type={field.type}
                                  value={customFieldValues[field.id] ?? ''}
                                  placeholder={field.placeholder || field.label}
                                  onChange={(e) => {
                                    setCustomFieldValues((prev) => ({
                                      ...prev,
                                      [field.id]: e.target.value,
                                    }));
                                    if (cartCheckoutError) setCartCheckoutError('');
                                  }}
                                  style={{ borderColor: project.theme.borderColor }}
                                  className="w-full px-3 py-2 rounded-xl border bg-transparent text-xs outline-none"
                                />
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {shouldShowChoices && (
                        <div
                          style={{
                            backgroundColor: project.theme.cardBg,
                            borderColor: project.theme.borderColor,
                          }}
                          className="rounded-2xl border p-4 space-y-3"
                        >
                          <div className="text-xs font-bold">Pilihan</div>
                          <div className="space-y-2">
                            {enabledShippingOptions.map((opt, idx) => {
                              const isSelected = activeSelectedShipOpt?.id === opt.id;
                              const optChecklists = resolveShippingOptionChecklistItems(opt);
                              const selectOption = () => {
                                if (activeSelectedShipOpt?.id !== opt.id) {
                                  setChecklistCheckedMap({});
                                }
                                setCustomer((prev) => ({
                                  ...prev,
                                  shippingMethod: opt.id as ShippingMethodId,
                                  checklistConfirmed:
                                    activeSelectedShipOpt?.id === opt.id
                                      ? prev.checklistConfirmed
                                      : false,
                                }));
                              };
                              const hasExtraInputs = Boolean(
                                opt.askArrivalTime || opt.askGuestCount
                              );

                              return (
                                <div
                                  key={opt.id}
                                  style={
                                    isSelected
                                      ? {
                                          borderColor: project.theme.accentColor,
                                          backgroundColor: `${project.theme.accentColor}12`,
                                        }
                                      : { borderColor: project.theme.borderColor }
                                  }
                                  className="rounded-xl border transition-colors overflow-hidden"
                                >
                                  <label
                                    onClick={selectOption}
                                    className="flex items-start gap-2.5 p-2.5 cursor-pointer"
                                  >
                                    <input
                                      type="radio"
                                      name="lynk_shipping_method"
                                      checked={isSelected}
                                      onChange={selectOption}
                                      className="mt-0.5 shrink-0 cursor-pointer"
                                    />
                                    <div className="min-w-0 flex-1">
                                      <div className="text-xs font-semibold leading-snug">
                                        {idx + 1}. {opt.label}
                                      </div>
                                    </div>
                                  </label>

                                  {isSelected &&
                                    (hasExtraInputs ||
                                      (opt.checklistEnabled && optChecklists.length > 0) ||
                                      (opt.id === 'ambil_sendiri' && combinedPickupNote)) && (
                                      <div className="px-3 pb-3 pt-0.5 space-y-2">
                                        {hasExtraInputs && (
                                          <div
                                            className={`grid gap-2 ${
                                              opt.askArrivalTime && opt.askGuestCount
                                                ? 'grid-cols-2'
                                                : 'grid-cols-1'
                                            }`}
                                          >
                                            {opt.askArrivalTime && (
                                              <div>
                                                <label className="block text-[11px] font-semibold opacity-80 mb-1">
                                                  {opt.arrivalTimeLabel || 'Waktu'}
                                                  {opt.arrivalTimeRequired ? ' *' : ''}
                                                </label>
                                                <input
                                                  type="text"
                                                  value={customer.arrivalTime ?? ''}
                                                  placeholder={
                                                    opt.arrivalTimePlaceholder || 'Contoh: 18:30 WIB'
                                                  }
                                                  onChange={(e) =>
                                                    setCustomer((prev) => ({
                                                      ...prev,
                                                      arrivalTime: e.target.value,
                                                    }))
                                                  }
                                                  style={{
                                                    borderColor: project.theme.borderColor,
                                                    backgroundColor: project.theme.cardBg,
                                                  }}
                                                  className="w-full px-2.5 py-1.5 rounded-lg border text-xs outline-none"
                                                />
                                              </div>
                                            )}
                                            {opt.askGuestCount && (
                                              <div>
                                                <label className="block text-[11px] font-semibold opacity-80 mb-1">
                                                  {opt.guestCountLabel || 'Jumlah Orang'}
                                                  {opt.guestCountRequired ? ' *' : ''}
                                                </label>
                                                <input
                                                  type="text"
                                                  value={customer.guestCount ?? ''}
                                                  placeholder={
                                                    opt.guestCountPlaceholder || 'Contoh: 4 orang'
                                                  }
                                                  onChange={(e) =>
                                                    setCustomer((prev) => ({
                                                      ...prev,
                                                      guestCount: e.target.value,
                                                    }))
                                                  }
                                                  style={{
                                                    borderColor: project.theme.borderColor,
                                                    backgroundColor: project.theme.cardBg,
                                                  }}
                                                  className="w-full px-2.5 py-1.5 rounded-lg border text-xs outline-none"
                                                />
                                              </div>
                                            )}
                                          </div>
                                        )}

                                        {opt.checklistEnabled && optChecklists.length > 0 && (
                                          <div className="space-y-1.5">
                                            {opt.checklistRequired && (
                                              <div className="text-[10.5px] font-semibold text-rose-600">
                                                Checklist Wajib Dicentang *
                                              </div>
                                            )}
                                            {optChecklists.map((chkText, cIdx) => {
                                              const checked = Boolean(checklistCheckedMap[cIdx]);
                                              return (
                                                <label
                                                  key={`${opt.id}_chk_${cIdx}`}
                                                  style={{
                                                    borderColor: checked
                                                      ? '#10B981'
                                                      : project.theme.borderColor,
                                                    backgroundColor: project.theme.cardBg,
                                                  }}
                                                  className="flex items-start gap-2 p-2.5 rounded-lg border cursor-pointer"
                                                >
                                                  <input
                                                    type="checkbox"
                                                    checked={checked}
                                                    onChange={(e) =>
                                                      setChecklistCheckedMap((prev) => ({
                                                        ...prev,
                                                        [cIdx]: e.target.checked,
                                                      }))
                                                    }
                                                    className="mt-0.5 shrink-0 accent-emerald-600 cursor-pointer"
                                                  />
                                                  <span className="text-[11px] font-medium leading-relaxed">
                                                    {chkText}
                                                  </span>
                                                </label>
                                              );
                                            })}
                                          </div>
                                        )}

                                        {opt.id === 'ambil_sendiri' && combinedPickupNote && (
                                          <div className="text-[11px] font-semibold text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 leading-snug">
                                            Info Produk: {combinedPickupNote}
                                          </div>
                                        )}
                                      </div>
                                    )}
                                </div>
                              );
                            })}
                          </div>

                          {activeSelectedShipOpt &&
                            (() => {
                              const activeNotes = resolveShippingOptionNotes(activeSelectedShipOpt)
                                .map((n) => ({
                                  ...n,
                                  items: n.items.map((it) => it.trim()).filter(Boolean),
                                }))
                                .filter((n) => n.items.length > 0);
                              if (activeNotes.length === 0) return null;
                              return (
                                <div className="space-y-2">
                                  {activeNotes.map((noteGrp) => (
                                    <div
                                      key={noteGrp.id}
                                      className="rounded-xl bg-amber-50 border-2 border-amber-300 p-3.5 text-amber-950 space-y-1.5"
                                    >
                                      <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                                        <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                                        <span>{noteGrp.title?.trim() || 'Catatan:'}</span>
                                      </div>
                                      {noteGrp.items.length === 1 ? (
                                        <p className="text-xs font-bold leading-relaxed text-amber-950 whitespace-pre-line">
                                          {noteGrp.items[0]}
                                        </p>
                                      ) : (
                                        <ul className="space-y-1 text-xs font-bold leading-relaxed text-amber-950 list-disc pl-4">
                                          {noteGrp.items.map((item, itemIdx) => (
                                            <li key={itemIdx}>{item}</li>
                                          ))}
                                        </ul>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              );
                            })()}
                        </div>
                      )}
                    </>
                  )}

                  {/* Ringkasan Total & CTA (Selalu di Paling Bawah) */}
                  <div
                    style={{
                      backgroundColor: project.theme.cardBg,
                      borderColor: project.theme.borderColor,
                    }}
                    className="rounded-2xl border p-4 space-y-3"
                  >
                    {useGlobalCheckout && globalOrderTypeBuckets.length > 0 ? (
                      (() => {
                        const summaryTitleEnabled =
                          globalCartCheckout.checkoutSummaryTitleEnabled !== false;
                        const summaryTitleText = (
                          globalCartCheckout.checkoutSummaryTitle !== undefined
                            ? globalCartCheckout.checkoutSummaryTitle
                            : 'Ringkasan Pesanan'
                        ).trim();
                        const totalEnabled =
                          globalCartCheckout.checkoutTotalEnabled !== false;
                        const totalLabelText = (
                          globalCartCheckout.checkoutTotalLabel !== undefined
                            ? globalCartCheckout.checkoutTotalLabel
                            : 'Total Pesanan'
                        ).trim();
                        const activeSummaryRows = (
                          globalCartCheckout.checkoutSummaryRows ?? []
                        ).filter(
                          (r) => r.enabled !== false && (r.label.trim() || r.value.trim())
                        );

                        let grandNumericTotal = 0;
                        let grandEstimateTotal = 0;
                        const modalCourierRows: Array<{
                          key: string;
                          label: string;
                          valueText: string;
                          isBilled: boolean;
                          isFree: boolean;
                        }> = [];
                        const summaryEntries = globalOrderTypeBuckets.map(
                          ({ btn, entries, cfg }) => {
                            const grpQty = entries.reduce((s, e) => s + e.qty, 0);
                            const grpTotal = entries.reduce(
                              (s, e) => s + e.unitPrice * e.qty,
                              0
                            );
                            const showNumeric = cfg.pricingMode === 'auto' && grpTotal > 0;
                            const showEstimate = cfg.pricingMode === 'estimate' && grpTotal > 0;
                            if (showNumeric) grandNumericTotal += grpTotal;
                            if (showEstimate) grandEstimateTotal += grpTotal;

                            const bShipOpts = cfg.shippingOptions.filter((o) => o.enabled);
                            const bShipState = orderTypeShipState[btn.id] || {};
                            const bActiveOpt =
                              bShipOpts.find((o) => o.id === bShipState.optionId) || bShipOpts[0];
                            const cSel =
                              cfg.shippingEnabled && bActiveOpt?.courierEstimator?.enabled
                                ? courierSelectionByType[btn.id] || null
                                : null;
                            if (cSel) {
                              const bMeta = getBillingModeMeta(cSel.billingMode, cSel.feeLabel);
                              if (cSel.isFree) {
                                modalCourierRows.push({
                                  key: `${btn.id}_courier`,
                                  label: `${cSel.feeLabel} (${cSel.serviceLabel})`,
                                  valueText: 'GRATIS',
                                  isBilled: true,
                                  isFree: true,
                                });
                              } else if (bMeta.includeInTotal) {
                                grandNumericTotal += cSel.fee;
                                modalCourierRows.push({
                                  key: `${btn.id}_courier`,
                                  label: `Est. ${cSel.feeLabel} (${cSel.serviceLabel})`,
                                  valueText: formatRpCourier(cSel.fee),
                                  isBilled: true,
                                  isFree: false,
                                });
                              } else {
                                modalCourierRows.push({
                                  key: `${btn.id}_courier`,
                                  label: `Est. ${cSel.feeLabel} (${cSel.serviceLabel})`,
                                  valueText: `${formatRpCourier(cSel.fee)} (${
                                    cSel.billingMode === 'seller_cod'
                                      ? 'Bayar ke Kurir'
                                      : 'Pesan Sendiri'
                                  })`,
                                  isBilled: false,
                                  isFree: false,
                                });
                              }
                            }
                            return { btn, cfg, grpQty, grpTotal, showNumeric, showEstimate };
                          }
                        );

                        return (
                          <>
                            {summaryTitleEnabled && summaryTitleText && (
                              <div className="text-xs font-bold">{summaryTitleText}</div>
                            )}
                            <div className="space-y-1.5">
                              {summaryEntries.map(
                                ({ btn, cfg, grpQty, grpTotal, showNumeric, showEstimate }) => (
                                  <div
                                    key={btn.id}
                                    className="flex items-center justify-between gap-2 text-xs"
                                  >
                                    <span className="font-semibold truncate">
                                      {showNumeric || showEstimate
                                        ? `${btn.label} (${grpQty} ${cfg.unitLabel})`
                                        : btn.label}
                                    </span>
                                    <span
                                      className={`shrink-0 tabular-nums ${
                                        showNumeric
                                          ? 'font-bold'
                                          : showEstimate
                                            ? 'font-semibold text-amber-700'
                                            : 'font-medium opacity-75'
                                      }`}
                                      style={
                                        showNumeric
                                          ? { color: project.theme.accentColor }
                                          : undefined
                                      }
                                    >
                                      {showNumeric
                                        ? formatRupiah(grpTotal)
                                        : showEstimate
                                          ? `Est. ${formatRupiah(grpTotal)} (Konfirmasi Admin)`
                                          : `${grpQty} ${cfg.unitLabel} (Konfirmasi Admin)`}
                                    </span>
                                  </div>
                                )
                              )}

                              {modalCourierRows.map((cr) => (
                                <div
                                  key={cr.key}
                                  className="flex items-center justify-between gap-2 text-xs"
                                >
                                  <span className="opacity-80 truncate">{cr.label}</span>
                                  <span
                                    className={`shrink-0 tabular-nums ${
                                      cr.isFree
                                        ? 'font-bold text-emerald-600'
                                        : cr.isBilled
                                        ? 'font-bold'
                                        : 'font-medium opacity-75'
                                    }`}
                                    style={
                                      cr.isBilled && !cr.isFree
                                        ? { color: project.theme.accentColor }
                                        : undefined
                                    }
                                  >
                                    {cr.valueText}
                                  </span>
                                </div>
                              ))}

                              {activeSummaryRows.map((row) => (
                                <div
                                  key={row.id}
                                  className="flex items-center justify-between gap-2 text-xs"
                                >
                                  <span className="opacity-80 truncate">{row.label}</span>
                                  <span className="shrink-0 font-semibold">{row.value}</span>
                                </div>
                              ))}

                              {totalEnabled && totalLabelText && (
                                <div
                                  style={{ borderColor: project.theme.borderColor }}
                                  className="pt-2 mt-1 border-t flex items-center justify-between gap-2 text-xs"
                                >
                                  <span className="font-bold truncate">{totalLabelText}</span>
                                  <span
                                    className={`shrink-0 text-sm font-bold tabular-nums ${
                                      grandNumericTotal === 0 && grandEstimateTotal > 0
                                        ? 'text-amber-700'
                                        : ''
                                    }`}
                                    style={
                                      grandNumericTotal > 0
                                        ? { color: project.theme.accentColor }
                                        : undefined
                                    }
                                  >
                                    {grandNumericTotal > 0
                                      ? grandEstimateTotal > 0
                                        ? `${formatRupiah(grandNumericTotal)} + Est.`
                                        : formatRupiah(grandNumericTotal)
                                      : grandEstimateTotal > 0
                                        ? `Est. ${formatRupiah(grandEstimateTotal)}`
                                        : 'Konfirmasi Admin'}
                                  </span>
                                </div>
                              )}
                            </div>
                          </>
                        );
                      })()
                    ) : (
                      <>
                        <div className="flex items-center justify-between text-xs opacity-75">
                          <span>Total Item</span>
                          <span className="font-semibold tabular-nums">{totalCartCount} produk</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold">Total Estimasi</span>
                          <span
                            className="text-base font-bold tabular-nums"
                            style={{ color: project.theme.accentColor }}
                          >
                            {totalCartAmount > 0 ? formatRupiah(totalCartAmount) : 'Sesuai konfirmasi WA'}
                          </span>
                        </div>
                      </>
                    )}
                    {cartCheckoutError && (
                      <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-[11px] font-semibold text-rose-700 leading-snug">
                        {cartCheckoutError}
                      </div>
                    )}
                    {cartOrderSent && (
                      <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-900 flex items-center justify-between gap-2">
                        <span className="font-semibold">
                          Pesan pesanan siap dikirim via WhatsApp.
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setCart([]);
                            setCartOrderSent(false);
                          }}
                          className="px-2 py-1 rounded-lg bg-white border border-emerald-300 text-emerald-800 font-bold hover:bg-emerald-100 cursor-pointer shrink-0"
                        >
                          Kosongkan Keranjang
                        </button>
                      </div>
                    )}
                    {(() => {
                      const validateCheckout = (targetPhone?: string): boolean => {
                        if (useGlobalCheckout && globalOrderTypeBuckets.length > 0) {
                          const baseErr = validateCheckoutSubmission({
                            askCustomerInfo: activeAskCustomerInfo,
                            customerFields: activeCustomerFields,
                            customFieldValues,
                            shouldShowChoices: false,
                            targetPhone,
                            isLive,
                          });
                          if (baseErr) {
                            setCartCheckoutError(baseErr);
                            return false;
                          }
                          for (const bucket of globalOrderTypeBuckets) {
                            if (bucket.cfg.itemNoteEnabled && bucket.cfg.itemNoteRequired) {
                              const missingNoteEntry = bucket.entries.find(
                                (e) => !(cartItemNotes[e.key] ?? '').trim()
                              );
                              if (missingNoteEntry) {
                                setCartCheckoutError(
                                  `[${bucket.btn.label}] Mohon lengkapi catatan wajib pada produk "${missingNoteEntry.title}".`
                                );
                                return false;
                              }
                            }
                            const hasPhys = bucket.entries.some((e) =>
                              isPhysicalProductType(e.productType)
                            );
                            const enabledOpts = bucket.cfg.shippingOptions.filter(
                              (o) => o.enabled !== false
                            );
                            if (
                              !bucket.cfg.shippingEnabled ||
                              !hasPhys ||
                              enabledOpts.length === 0
                            ) {
                              continue;
                            }
                            const shipState = orderTypeShipState[bucket.btn.id] ?? {};
                            const selIdxRaw = enabledOpts.findIndex(
                              (o) => o.id === shipState.optionId
                            );
                            const selOpt = enabledOpts[selIdxRaw >= 0 ? selIdxRaw : 0];
                            const shipErr = validateCheckoutSubmission({
                              askCustomerInfo: false,
                              customerFields: [],
                              customFieldValues: {},
                              shouldShowChoices: true,
                              selectedShippingOption: selOpt,
                              arrivalTime: shipState.arrivalTime,
                              guestCount: shipState.guestCount,
                              checklistCheckedMap: shipState.checklistCheckedMap,
                              targetPhone,
                              isLive,
                            });
                            if (shipErr) {
                              setCartCheckoutError(`[${bucket.btn.label}] ${shipErr}`);
                              return false;
                            }
                          }
                          setCartCheckoutError('');
                          return true;
                        }

                        const err = validateCheckoutSubmission({
                          askCustomerInfo: activeAskCustomerInfo,
                          customerFields: activeCustomerFields,
                          customFieldValues,
                          shouldShowChoices,
                          selectedShippingOption: activeSelectedShipOpt,
                          arrivalTime: customer.arrivalTime,
                          guestCount: customer.guestCount,
                          checklistCheckedMap,
                          targetPhone,
                          isLive,
                        });
                        if (err) {
                          setCartCheckoutError(err);
                          return false;
                        }
                        setCartCheckoutError('');
                        return true;
                      };

                      const copyOrderSummary = async (key: string, message: string) => {
                        try {
                          await navigator.clipboard.writeText(message);
                          setCartCopiedKey(key);
                          showToast('Ringkasan pesanan disalin');
                          window.setTimeout(() => setCartCopiedKey(null), 2200);
                        } catch {
                          showToast('Gagal menyalin ringkasan pesanan');
                        }
                      };

                      const primaryGroup = cartStoreGroups[0];
                      const needsAppPaymentStep =
                        flowConfig.screens.payment_method || flowConfig.screens.payment_confirm;
                      const enabledPayMethods = flowConfig.paymentMethods.filter((m) => m.enabled);
                      const chosenPayMethod =
                        enabledPayMethods.find((m) => m.id === selectedFlowPaymentId) ??
                        enabledPayMethods[0];

                      const buildOrderSession = (
                        step: BuyerTransactionSession['step']
                      ): BuyerTransactionSession => ({
                        orderId: activeTxSession?.orderId || generateOrderCode(),
                        step,
                        totalAmount: totalCartAmount,
                        itemCount: totalCartCount,
                        selectedPaymentId: chosenPayMethod?.id || 'pay_bank_bca',
                        selectedPaymentLabel: chosenPayMethod?.label || 'Transfer Bank',
                        customerName:
                          customFieldValues.name ||
                          customFieldValues.nama ||
                          customer.name ||
                          '',
                        senderName:
                          activeTxSession?.senderName ||
                          customFieldValues.name ||
                          customFieldValues.nama ||
                          customer.name ||
                          '',
                        waUrl: cartWaUrl,
                        waMessage: primaryGroup?.waMessage || '',
                        createdAt: activeTxSession?.createdAt || Date.now(),
                        updatedAt: Date.now(),
                      });

                      return cartStoreGroups.length <= 1 ? (
                        <div className="space-y-2">
                          {/* Inline Payment Method selector in Checkout when app_payment is ON and dedicated payment_method screen is OFF */}
                          {flowConfig.screens.payment_confirm &&
                            !flowConfig.screens.payment_method &&
                            enabledPayMethods.length > 0 && (
                              <div className="space-y-1.5 pb-1">
                                <div className="text-[11px] font-bold opacity-80">
                                  Metode Pembayaran
                                </div>
                                <div className="grid grid-cols-1 gap-1.5">
                                  {enabledPayMethods.map((m) => {
                                    const active = m.id === chosenPayMethod?.id;
                                    return (
                                      <button
                                        key={m.id}
                                        type="button"
                                        onClick={() => setSelectedFlowPaymentId(m.id)}
                                        style={{
                                          borderColor: active
                                            ? project.theme.accentColor
                                            : project.theme.borderColor,
                                        }}
                                        className={`w-full px-2.5 py-2 rounded-xl border text-left flex items-center justify-between gap-2 text-[11px] cursor-pointer transition-all ${
                                          active
                                            ? 'bg-emerald-50/70 font-bold text-slate-900'
                                            : 'bg-white/60 opacity-85 hover:opacity-100'
                                        }`}
                                      >
                                        <span className="truncate">{m.label}</span>
                                        {m.bankOrProvider && (
                                          <span className="text-[10px] opacity-65 shrink-0">
                                            {m.bankOrProvider}
                                          </span>
                                        )}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            )}

                          {needsAppPaymentStep ? (
                            <button
                              type="button"
                              onClick={() => {
                                if (!validateCheckout(primaryGroup?.rawPhone)) return;
                                if (isItemPreview) {
                                  showToast('Alur pembayaran siap digunakan (Pratinjau Item)');
                                  return;
                                }
                                if (flowConfig.screens.payment_method) {
                                  const nextTx = buildOrderSession('payment_method');
                                  persistTxSession(nextTx);
                                  setSubPage({ type: 'payment_method' });
                                  scrollToTop();
                                  return;
                                }
                                if (
                                  chosenPayMethod?.type === 'cod' ||
                                  chosenPayMethod?.type === 'wa_confirm'
                                ) {
                                  const nextTx = buildOrderSession('payment_success');
                                  persistTxSession(nextTx);
                                  recordPreviewWaClick(
                                    `Order ${chosenPayMethod.label} (${totalCartCount} item)`,
                                    cartWaUrl,
                                    totalCartAmount
                                  );
                                  setCartOrderSent(true);
                                  if (flowConfig.screens.payment_success) {
                                    setSubPage({ type: 'payment_success' });
                                    scrollToTop();
                                  }
                                  return;
                                }
                                const nextTx = buildOrderSession('payment_confirm');
                                persistTxSession(nextTx);
                                setSubPage({ type: 'payment_confirm' });
                                scrollToTop();
                              }}
                              style={
                                useGlobalCheckout && globalCartCheckout.checkoutAccentColor
                                  ? { backgroundColor: globalCartCheckout.checkoutAccentColor }
                                  : { backgroundColor: project.theme.accentColor }
                              }
                              className="w-full py-3 px-4 rounded-xl text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm hover:opacity-95 transition-all cursor-pointer"
                            >
                              <ShoppingCart className="w-4 h-4" />
                              <span>
                                {flowConfig.screens.payment_method
                                  ? 'Pilih Metode Pembayaran'
                                  : chosenPayMethod?.type === 'cod'
                                  ? 'Pesan Sekarang (Bayar di Tempat)'
                                  : 'Lanjut ke Pembayaran'}
                              </span>
                            </button>
                          ) : (
                          <a
                            href={cartWaUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            data-wa-tracked="1"
                            onClick={(e) => {
                              if (!validateCheckout(primaryGroup?.rawPhone)) {
                                e.preventDefault();
                                return;
                              }
                              if (isItemPreview) {
                                e.preventDefault();
                                showToast('Checkout WhatsApp siap digunakan (Pratinjau Item)');
                                return;
                              }
                              recordPreviewWaClick(
                                `Keranjang WA (${totalCartCount} item)`,
                                cartWaUrl,
                                totalCartAmount
                              );
                              setCartOrderSent(true);
                              if (flowConfig.screens.payment_success) {
                                const nextTx = buildOrderSession('payment_success');
                                persistTxSession(nextTx);
                                setSubPage({ type: 'payment_success' });
                                scrollToTop();
                              }
                            }}
                            style={
                              useGlobalCheckout && globalCartCheckout.checkoutAccentColor
                                ? { backgroundColor: globalCartCheckout.checkoutAccentColor }
                                : undefined
                            }
                            className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:opacity-95 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-all"
                          >
                            <MessageCircle className="w-4 h-4" />
                            <span>
                              {useGlobalCheckout && globalCartCheckout.checkoutButtonLabel?.trim()
                                ? globalCartCheckout.checkoutButtonLabel
                                : 'Kirim Pesanan via WhatsApp'}
                            </span>
                          </a>
                          )}
                          {primaryGroup && (() => {
                            const isPreviewOpen = expandedWaPreviewKey === 'single';
                            const waMetrics = analyzeWhatsappMessageMetrics(primaryGroup.waMessage);
                            return (
                              <div className="space-y-1.5">
                                <div className="grid grid-cols-2 gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedWaPreviewKey(isPreviewOpen ? null : 'single')
                                    }
                                    style={{
                                      borderColor: project.theme.borderColor,
                                      color: project.theme.textColor,
                                    }}
                                    className="py-2 px-2.5 rounded-xl border text-[11px] font-semibold flex items-center justify-center gap-1.5 opacity-85 hover:opacity-100 cursor-pointer transition-opacity whitespace-nowrap"
                                  >
                                    <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                                    <span className="truncate">
                                      {isPreviewOpen ? 'Tutup Pratinjau' : 'Lihat Pesan WA'}
                                    </span>
                                    <ChevronDown
                                      className={`w-3 h-3 shrink-0 transition-transform ${
                                        isPreviewOpen ? 'rotate-180' : ''
                                      }`}
                                    />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void copyOrderSummary('single', primaryGroup.waMessage)
                                    }
                                    style={{
                                      borderColor: project.theme.borderColor,
                                      color: project.theme.textColor,
                                    }}
                                    className="py-2 px-2.5 rounded-xl border text-[11px] font-semibold flex items-center justify-center gap-1.5 opacity-85 hover:opacity-100 cursor-pointer transition-opacity whitespace-nowrap"
                                  >
                                    {cartCopiedKey === 'single' ? (
                                      <>
                                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                        <span className="text-emerald-600 truncate">Tersalin</span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="w-3.5 h-3.5 shrink-0" />
                                        <span className="truncate">Salin Pesan</span>
                                      </>
                                    )}
                                  </button>
                                </div>

                                {isPreviewOpen && (
                                  <div className="rounded-xl overflow-hidden border border-[#DCE5EF] bg-[#ECE5DD]">
                                    <div className="bg-[#075E54] text-white px-3 py-1.5 flex items-center justify-between gap-2 text-[10.5px]">
                                      <span className="font-semibold truncate">
                                        {primaryGroup.storeName}
                                        {primaryGroup.recipientLabel
                                          ? ` (${primaryGroup.recipientLabel})`
                                          : ''}
                                      </span>
                                      <span className="font-mono text-emerald-100 shrink-0">
                                        +{primaryGroup.normalizedPhone}
                                      </span>
                                    </div>
                                    <div className="p-2.5 flex flex-col">
                                      <div className="self-end max-w-[96%] bg-[#DCF8C6] text-[#111827] rounded-2xl rounded-tr-xs px-3 py-2 shadow-2xs text-[11px] leading-relaxed whitespace-pre-wrap break-words">
                                        {renderWhatsappFormattedText(primaryGroup.waMessage)}
                                        <div className="text-[9.5px] text-[#64748B] text-right mt-1 tabular-nums">
                                          {formatCurrentWaTime()} ✓✓
                                        </div>
                                      </div>
                                      {waMetrics.status === 'berisiko' && (
                                        <div className="mt-2 px-2 py-1 rounded-lg bg-amber-50 border border-amber-200 text-[10px] text-amber-800">
                                          Pesan cukup panjang ({waMetrics.charCount} karakter). Jika terpotong di WhatsApp, gunakan tombol Salin Pesan.
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })()}
                        </div>
                      ) : (
                        <div className="space-y-2.5 pt-1">
                          <div className="text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-2 leading-snug">
                            Keranjang berisi produk untuk {cartStoreGroups.length} nomor WhatsApp admin berbeda. Kirim pesanan masing-masing di bawah ini:
                          </div>
                          {cartStoreGroups.map((grp) => {
                            const grpCount = grp.entries.reduce((s, e) => s + e.qty, 0);
                            const grpTotal = grp.entries.reduce(
                              (s, e) => s + e.unitPrice * e.qty,
                              0
                            );
                            const grpTargetLabel = grp.recipientLabel
                              ? `${grp.recipientLabel}`
                              : grp.storeName;
                            const isPreviewOpen = expandedWaPreviewKey === grp.normalizedPhone;
                            return (
                              <div key={grp.normalizedPhone} className="space-y-1.5">
                                <a
                                  href={grp.waUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  data-wa-tracked="1"
                                  onClick={(e) => {
                                    if (!validateCheckout(grp.rawPhone)) {
                                      e.preventDefault();
                                      return;
                                    }
                                    if (isItemPreview) {
                                      e.preventDefault();
                                      showToast('Checkout WhatsApp siap digunakan (Pratinjau Item)');
                                      return;
                                    }
                                    recordPreviewWaClick(
                                      `Keranjang ${grpTargetLabel} (${grpCount} item)`,
                                      grp.waUrl,
                                      grpTotal
                                    );
                                    setCartOrderSent(true);
                                  }}
                                  style={
                                    useGlobalCheckout && globalCartCheckout.checkoutAccentColor
                                      ? { backgroundColor: globalCartCheckout.checkoutAccentColor }
                                      : undefined
                                  }
                                  className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:opacity-95 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-all"
                                >
                                  <MessageCircle className="w-4 h-4 shrink-0" />
                                  <span className="truncate">
                                    Kirim ke {grpTargetLabel} ({grpCount} item)
                                  </span>
                                </a>
                                <div className="grid grid-cols-2 gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedWaPreviewKey(
                                        isPreviewOpen ? null : grp.normalizedPhone
                                      )
                                    }
                                    style={{
                                      borderColor: project.theme.borderColor,
                                      color: project.theme.textColor,
                                    }}
                                    className="py-1.5 px-2.5 rounded-lg border text-[10.5px] font-semibold flex items-center justify-center gap-1 opacity-80 hover:opacity-100 cursor-pointer whitespace-nowrap"
                                  >
                                    <MessageCircle className="w-3 h-3 shrink-0" />
                                    <span className="truncate">
                                      {isPreviewOpen ? 'Tutup Pratinjau' : 'Lihat Pesan'}
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void copyOrderSummary(grp.normalizedPhone, grp.waMessage)
                                    }
                                    style={{
                                      borderColor: project.theme.borderColor,
                                      color: project.theme.textColor,
                                    }}
                                    className="py-1.5 px-2.5 rounded-lg border text-[10.5px] font-semibold flex items-center justify-center gap-1 opacity-80 hover:opacity-100 cursor-pointer whitespace-nowrap"
                                  >
                                    {cartCopiedKey === grp.normalizedPhone ? (
                                      <>
                                        <Check className="w-3 h-3 text-emerald-600 shrink-0" />
                                        <span className="text-emerald-600 truncate">Tersalin</span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="w-3 h-3 shrink-0" />
                                        <span className="truncate">Salin Pesan</span>
                                      </>
                                    )}
                                  </button>
                                </div>
                                {isPreviewOpen && (
                                  <div className="rounded-xl overflow-hidden border border-[#DCE5EF] bg-[#ECE5DD]">
                                    <div className="bg-[#075E54] text-white px-3 py-1.5 flex items-center justify-between gap-2 text-[10px]">
                                      <span className="font-semibold truncate">
                                        {grpTargetLabel}
                                      </span>
                                      <span className="font-mono text-emerald-100 shrink-0">
                                        +{grp.normalizedPhone}
                                      </span>
                                    </div>
                                    <div className="p-2.5 flex flex-col">
                                      <div className="self-end max-w-[96%] bg-[#DCF8C6] text-[#111827] rounded-2xl rounded-tr-xs px-3 py-2 shadow-2xs text-[11px] leading-relaxed whitespace-pre-wrap break-words">
                                        {renderWhatsappFormattedText(grp.waMessage)}
                                        <div className="text-[9.5px] text-[#64748B] text-right mt-1 tabular-nums">
                                          {formatCurrentWaTime()} ✓✓
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>
                </>
              )}
            </div>
          )}

          {/* Dedicated Payment Method Screen (when enabled in Flow) */}
          {subPage.type === 'payment_method' && (
            <div className="app-container w-full max-w-[576px] mx-auto">
              <FlowPaymentMethodScreen
                theme={project.theme}
                flowConfig={flowConfig}
                totalAmount={activeTxSession?.totalAmount ?? totalCartAmount}
                itemCount={activeTxSession?.itemCount ?? (totalCartCount || 1)}
                selectedMethodId={selectedFlowPaymentId}
                onSelectMethod={(id) => {
                  setSelectedFlowPaymentId(id);
                  const chosen = flowConfig.paymentMethods.find((m) => m.id === id);
                  if (activeTxSession && chosen) {
                    persistTxSession({
                      ...activeTxSession,
                      selectedPaymentId: chosen.id,
                      selectedPaymentLabel: chosen.label,
                    });
                  }
                }}
                onBack={() => {
                  setSubPage(flowConfig.screens.checkout ? { type: 'cart' } : { type: 'home' });
                  scrollToTop();
                }}
                onContinue={() => {
                  const enabled = flowConfig.paymentMethods.filter((m) => m.enabled);
                  const chosen =
                    enabled.find((m) => m.id === selectedFlowPaymentId) ?? enabled[0];
                  const baseSession: BuyerTransactionSession = activeTxSession ?? {
                    orderId: generateOrderCode(),
                    step: 'payment_confirm',
                    totalAmount: totalCartAmount || 50000,
                    itemCount: totalCartCount || 1,
                    selectedPaymentId: chosen?.id || 'pay_bank_bca',
                    selectedPaymentLabel: chosen?.label || 'Transfer Bank',
                    waUrl: cartWaUrl,
                    waMessage: '',
                    createdAt: Date.now(),
                    updatedAt: Date.now(),
                  };
                  if (chosen?.type === 'cod' || chosen?.type === 'wa_confirm') {
                    persistTxSession({
                      ...baseSession,
                      step: 'payment_success',
                      selectedPaymentId: chosen.id,
                      selectedPaymentLabel: chosen.label,
                    });
                    setSubPage({ type: 'payment_success' });
                    scrollToTop();
                    return;
                  }
                  persistTxSession({
                    ...baseSession,
                    step: 'payment_confirm',
                    selectedPaymentId: chosen?.id || baseSession.selectedPaymentId,
                    selectedPaymentLabel: chosen?.label || baseSession.selectedPaymentLabel,
                  });
                  setSubPage({ type: 'payment_confirm' });
                  scrollToTop();
                }}
              />
            </div>
          )}

          {/* Resilient Payment & Confirmation Screen (auto-persisted across reload / m-Banking) */}
          {subPage.type === 'payment_confirm' && (() => {
            const enabled = flowConfig.paymentMethods.filter((m) => m.enabled);
            const fallbackMethod =
              enabled.find((m) => m.id === selectedFlowPaymentId) ?? enabled[0];
            const sessionForRender: BuyerTransactionSession = activeTxSession ?? {
              orderId: 'INV-DEMO-01',
              step: 'payment_confirm',
              totalAmount: totalCartAmount || 45000,
              itemCount: totalCartCount || 1,
              selectedPaymentId: fallbackMethod?.id || 'pay_bank_bca',
              selectedPaymentLabel: fallbackMethod?.label || 'Transfer Bank',
              customerName: customer.name || '',
              senderName: '',
              waUrl: cartWaUrl,
              waMessage: '',
              createdAt: Date.now(),
              updatedAt: Date.now(),
            };
            return (
              <div className="app-container w-full max-w-[576px] mx-auto">
                <FlowPaymentConfirmScreen
                  theme={project.theme}
                  flowConfig={flowConfig}
                  session={sessionForRender}
                  onChangeSession={(patch) => {
                    const merged = { ...sessionForRender, ...patch, updatedAt: Date.now() };
                    if (patch.selectedPaymentId) {
                      setSelectedFlowPaymentId(patch.selectedPaymentId);
                    }
                    persistTxSession(merged);
                  }}
                  onBack={() => {
                    setSubPage(
                      flowConfig.screens.payment_method
                        ? { type: 'payment_method' }
                        : flowConfig.screens.checkout
                        ? { type: 'cart' }
                        : { type: 'home' }
                    );
                    scrollToTop();
                  }}
                  onConfirmAndSendWa={() => {
                    const confirmLines = [
                      `Konfirmasi Pembayaran ${sessionForRender.orderId}`,
                      `Metode: ${sessionForRender.selectedPaymentLabel}`,
                      sessionForRender.totalAmount > 0
                        ? `Total: ${formatRupiah(sessionForRender.totalAmount)}`
                        : '',
                      sessionForRender.senderName?.trim()
                        ? `Pengirim: ${sessionForRender.senderName.trim()}`
                        : '',
                      sessionForRender.proofFileName
                        ? `Bukti: ${sessionForRender.proofFileName}`
                        : '',
                    ]
                      .filter(Boolean)
                      .join('\n');
                    const finalMsg = sessionForRender.waMessage
                      ? `${sessionForRender.waMessage}\n\n---\n${confirmLines}`
                      : confirmLines;
                    const primaryPhone =
                      cartStoreGroups[0]?.normalizedPhone ||
                      normalizeWhatsappNumber(
                        project.whatsappCenter?.mainPhone || globalCartCheckout.whatsappNumber || ''
                      );
                    const finalWaUrl = primaryPhone
                      ? `https://wa.me/${primaryPhone}?text=${encodeURIComponent(finalMsg)}`
                      : sessionForRender.waUrl;
                    const nextTx: BuyerTransactionSession = {
                      ...sessionForRender,
                      step: 'payment_success',
                      waUrl: finalWaUrl,
                      waMessage: finalMsg,
                      updatedAt: Date.now(),
                    };
                    persistTxSession(nextTx);
                    if (finalWaUrl && isLive) {
                      const anchor = document.createElement('a');
                      anchor.href = finalWaUrl;
                      anchor.target = '_blank';
                      anchor.rel = 'noopener noreferrer';
                      anchor.click();
                    }
                    setCartOrderSent(true);
                    if (flowConfig.screens.payment_success) {
                      setSubPage({ type: 'payment_success' });
                      scrollToTop();
                    } else {
                      showToast('Konfirmasi pembayaran siap dikirim ke WA');
                    }
                  }}
                  onCancelOrder={() => {
                    persistTxSession(null);
                    setSubPage({ type: 'home' });
                    scrollToTop();
                  }}
                />
              </div>
            );
          })()}

          {/* Payment / Order Success Screen */}
          {subPage.type === 'payment_success' && (
            <div className="app-container w-full max-w-[576px] mx-auto">
              <FlowPaymentSuccessScreen
                theme={project.theme}
                flowConfig={flowConfig}
                session={
                  activeTxSession ?? {
                    orderId: 'INV-DEMO-01',
                    step: 'payment_success',
                    totalAmount: totalCartAmount || 45000,
                    itemCount: totalCartCount || 1,
                    selectedPaymentId: selectedFlowPaymentId,
                    selectedPaymentLabel:
                      flowConfig.paymentMethods.find((m) => m.id === selectedFlowPaymentId)
                        ?.label || 'WhatsApp / Transfer',
                    waUrl: cartWaUrl,
                    waMessage: '',
                    createdAt: Date.now(),
                    updatedAt: Date.now(),
                  }
                }
                onOpenWa={
                  activeTxSession?.waUrl || cartWaUrl
                    ? () => {
                        const targetUrl = activeTxSession?.waUrl || cartWaUrl;
                        if (!targetUrl) return;
                        const anchor = document.createElement('a');
                        anchor.href = targetUrl;
                        anchor.target = '_blank';
                        anchor.rel = 'noopener noreferrer';
                        anchor.click();
                      }
                    : undefined
                }
                onBackHome={() => {
                  persistTxSession(null);
                  setCart([]);
                  setCartOrderSent(false);
                  setSubPage({ type: 'home' });
                  scrollToTop();
                }}
              />
            </div>
          )}
          </div>

          {activeSheetContent && (() => {
            const pos = activeSheetContent.position;
            const isNavSheet = Boolean(activeSheetContent.isNavSheet);
            const navMetrics = isNavSheet ? resolveNavbarMetrics(bottomNavbar) : null;
            const isNavBottom = Boolean(isNavSheet && navMetrics && pos === 'bottom');
            const isNavTop = Boolean(isNavSheet && navMetrics && pos === 'top');
            const isFloatingCard = Boolean(
              navMetrics && (navMetrics.sheetGapBottom > 0 || navMetrics.sheetMarginX > 0)
            );
            const backdropAlign =
              pos === 'top'
                ? 'items-start justify-center'
                : pos === 'right'
                ? 'items-stretch justify-end'
                : pos === 'left'
                ? 'items-stretch justify-start'
                : 'items-end justify-center';
            const panelShape =
              pos === 'top'
                ? isNavTop && isFloatingCard
                  ? 'w-full max-w-[576px] max-h-[80%] rounded-[20px] border'
                  : 'w-full max-h-[84%] rounded-b-[22px] border-b'
                : pos === 'right'
                ? 'w-[86%] max-w-[360px] h-full rounded-l-[22px] border-l'
                : pos === 'left'
                ? 'w-[86%] max-w-[360px] h-full rounded-r-[22px] border-r'
                : isNavBottom && isFloatingCard
                ? 'w-full max-w-[576px] max-h-[72%] rounded-[20px] border'
                : isNavBottom
                ? 'w-full max-w-[576px] max-h-[72%] rounded-t-[22px] border-t'
                : 'w-full max-h-[84%] rounded-t-[22px] border-t';
            const panelTransform = sheetEntered
              ? 'translate-x-0 translate-y-0'
              : pos === 'top'
              ? '-translate-y-full'
              : pos === 'right'
              ? 'translate-x-full'
              : pos === 'left'
              ? '-translate-x-full'
              : 'translate-y-full';
            const backdropSpacingStyle: React.CSSProperties | undefined =
              isNavBottom && navMetrics
                ? {
                    paddingBottom: `${
                      navMetrics.navBarVisualHeight +
                      navMetrics.bottomOffset +
                      navMetrics.sheetGapBottom
                    }px`,
                    paddingLeft: `${navMetrics.sheetMarginX}px`,
                    paddingRight: `${navMetrics.sheetMarginX}px`,
                  }
                : isNavTop && navMetrics
                ? {
                    paddingTop: `${
                      navMetrics.sheetGapBottom > 0 ? Math.min(32, navMetrics.sheetGapBottom) : 0
                    }px`,
                    paddingLeft: `${navMetrics.sheetMarginX}px`,
                    paddingRight: `${navMetrics.sheetMarginX}px`,
                  }
                : undefined;

            return (
              <div
                onClick={closeBottomSheet}
                data-preview-sheet-pos={pos}
                style={backdropSpacingStyle}
                className={`${overlayPos} inset-0 ${isNavBottom ? 'z-[25]' : 'z-30'} flex ${backdropAlign} transition-colors duration-200 ${
                  sheetEntered ? 'bg-slate-950/55 backdrop-blur-[2px]' : 'bg-slate-950/0'
                }`}
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    backgroundColor: project.theme.cardBg,
                    color: project.theme.textColor,
                    borderColor: project.theme.borderColor,
                  }}
                  className={`${panelShape} shadow-2xl flex flex-col overflow-hidden transition-transform duration-200 ease-out ${panelTransform}`}
                >
                  <div
                    className="pt-2.5 pb-2.5 px-4 border-b flex flex-col items-center gap-2 shrink-0"
                    style={{ borderColor: project.theme.borderColor }}
                  >
                    {(pos === 'bottom' || pos === 'top') && (
                      <div className="w-10 h-1 rounded-full bg-slate-300/80" />
                    )}
                    <div className="w-full flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold truncate">{activeSheetContent.title}</h3>
                      <button
                        type="button"
                        onClick={closeBottomSheet}
                        aria-label="Tutup Panel"
                        className="p-1.5 rounded-full hover:bg-slate-200/60 opacity-70 hover:opacity-100 cursor-pointer transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div
                    style={navMetrics ? { padding: `${navMetrics.sheetPadding}px` } : undefined}
                    className={`flex-1 overflow-y-auto ${navMetrics ? '' : 'p-4'}`}
                  >
                    {activeSheetContent.children.length > 0 ? (
                      activeSheetContent.children.map((child) =>
                        renderPreviewBlock(child, 1)
                      )
                    ) : (
                      <div className="py-8 text-center text-xs opacity-60">
                        Belum ada konten di dalam panel ini.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Floating / Pinned Bottom Navbar */}
          {bottomNavbar.enabled && enabledNavItems.length > 0 && (() => {
            const navMetrics = resolveNavbarMetrics(bottomNavbar);
            const isRoundedOrFloating = navMetrics.floating || navMetrics.borderRadius > 0;
            const handleNavItemAction = (item: (typeof enabledNavItems)[number]) => {
              setActiveCurvedNavId(item.id);
              if (item.action === 'scroll_top') {
                closeBottomSheet();
                if (activePreviewCategoryFilter?.tabBlockId === '__bottom_navbar__') {
                  setActivePreviewCategoryFilter(null);
                }
                setSubPage({ type: 'home' });
                setTimeout(scrollToTop, 10);
              } else if (item.action === 'category') {
                closeBottomSheet();
                const navCatItem: CategoryJumpItem = {
                  id: item.id,
                  label: item.label || 'Kategori',
                  targetTitle: item.categoryTargetTitle?.trim() || item.label || '',
                  targetIds: item.categoryTargetIds,
                  isShowAll: Boolean(item.categoryShowAll),
                };
                if (subPage.type !== 'home') {
                  setSubPage({ type: 'home' });
                }
                const catMode = item.categoryMode === 'jump' ? 'jump' : 'filter';
                if (catMode === 'filter') {
                  const isSameActive =
                    activePreviewCategoryFilter?.tabBlockId === '__bottom_navbar__' &&
                    activePreviewCategoryFilter.button.id === item.id;
                  if (isShowAllCategoryButton(navCatItem) || isSameActive) {
                    setActivePreviewCategoryFilter(null);
                  } else {
                    setActivePreviewCategoryFilter({
                      tabBlockId: '__bottom_navbar__',
                      button: navCatItem,
                    });
                    setTimeout(scrollToTop, 20);
                  }
                } else {
                  setActivePreviewCategoryFilter(null);
                  setTimeout(() => jumpToCategoryTarget(navCatItem), 40);
                }
              } else if (item.action === 'page') {
                openCustomPage(item.targetPageId || 'home');
              } else if (item.action === 'cart') {
                openCartPage();
              } else if (item.action === 'card') {
                closeBottomSheet();
                if (item.targetBlockId) {
                  jumpToBlockId(item.targetBlockId);
                } else {
                  showToast('Bagian tujuan belum dipilih');
                }
              } else if (item.action === 'sheet') {
                if (activeNavSheetId === item.id) {
                  closeBottomSheet();
                } else {
                  openNavBottomSheet(item.id);
                }
              }
            };
            const resolvedActiveCurvedId =
              (activeCurvedNavId &&
                enabledNavItems.some((i) => i.id === activeCurvedNavId) &&
                activeCurvedNavId) ||
              (currentCustomPageId &&
                enabledNavItems.find(
                  (i) => i.action === 'page' && i.targetPageId === currentCustomPageId
                )?.id) ||
              (subPage.type === 'cart' &&
                enabledNavItems.find((i) => i.action === 'cart')?.id) ||
              (bottomNavbar.activeItemId &&
                enabledNavItems.some((i) => i.id === bottomNavbar.activeItemId) &&
                bottomNavbar.activeItemId) ||
              enabledNavItems.find((i) => i.action === 'scroll_top' || i.id === 'nav_home')?.id ||
              enabledNavItems[0].id;
            return (
              <div
                data-live-bottom-nav="1"
                style={{ paddingBottom: `${navMetrics.bottomOffset}px` }}
                className={`pointer-events-none ${overlayPos} inset-x-0 bottom-0 ${
                  activeSheetContent?.isNavSheet && activeSheetContent.position === 'bottom'
                    ? 'z-[28]'
                    : 'z-20'
                } flex justify-center`}
              >
                {navMetrics.layoutStyle === 'icon_tiles' ? (
                  <nav
                    style={{ gap: `${navMetrics.tileGap}px` }}
                    className="pointer-events-none flex items-center justify-center flex-wrap px-2 max-w-[576px]"
                  >
                    {enabledNavItems.map((item) => {
                      const isSheetOpen =
                        activeNavSheetId === item.id && item.action === 'sheet';
                      const isItemActive =
                        isSheetOpen || resolvedActiveCurvedId === item.id;
                      const baseIconId = resolveButtonIcon(item.icon, item.label);
                      const passiveIcon = baseIconId === 'none' ? 'info' : baseIconId;
                      const hasExplicitActive = Boolean(
                        item.activeIcon && item.activeIcon !== 'none'
                      );
                      const displayIcon =
                        isItemActive && hasExplicitActive ? item.activeIcon! : passiveIcon;
                      const displayIconUrl = isItemActive
                        ? item.activeIconUrl || (hasExplicitActive ? '' : item.iconUrl)
                        : item.iconUrl;
                      const displayVariant = isItemActive
                        ? item.activeIconStyle ?? navMetrics.activeIconStyle
                        : item.iconStyle ?? navMetrics.inactiveIconStyle;
                      const tileStyle: React.CSSProperties = {
                        minWidth: `${navMetrics.tileSize}px`,
                        minHeight: `${navMetrics.tileSize}px`,
                        padding: navMetrics.showLabels ? '6px 10px' : '0px',
                        borderRadius: `${navMetrics.borderRadius}px`,
                        backgroundColor: bottomNavbar.barBg,
                        color: isItemActive ? bottomNavbar.accentColor : bottomNavbar.textColor,
                        border: `1px solid ${bottomNavbar.borderColor}`,
                        boxShadow: navMetrics.shadowCss,
                      };
                      const tileInner = (
                        <>
                          <ButtonGlyph
                            icon={displayIcon}
                            iconUrl={displayIconUrl}
                            variant={displayVariant}
                            style={{
                              width: `${navMetrics.iconSize}px`,
                              height: `${navMetrics.iconSize}px`,
                            }}
                            className="shrink-0"
                          />
                          {navMetrics.showLabels && (
                            <span
                              style={{ fontSize: `${navMetrics.labelSize}px` }}
                              className="leading-tight font-semibold truncate max-w-[68px]"
                            >
                              {item.label || 'Menu'}
                            </span>
                          )}
                        </>
                      );

                      if (item.action === 'link') {
                        return (
                          <a
                            key={item.id}
                            href={sanitizeExternalUrl(item.linkUrl, '#')}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={item.label || 'Menu'}
                            aria-label={item.label || 'Menu'}
                            style={tileStyle}
                            className="pointer-events-auto flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-transform hover:scale-[1.04] active:scale-95"
                          >
                            {tileInner}
                          </a>
                        );
                      }

                      return (
                        <button
                          key={item.id}
                          type="button"
                          title={item.label || 'Menu'}
                          aria-label={item.label || 'Menu'}
                          style={tileStyle}
                          onClick={() => handleNavItemAction(item)}
                          className="pointer-events-auto flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-transform hover:scale-[1.04] active:scale-95"
                        >
                          {tileInner}
                        </button>
                      );
                    })}
                  </nav>
                ) : navMetrics.layoutStyle === 'curved_notch' ? (
                  <CurvedNotchNavbar
                    bottomNavbar={bottomNavbar}
                    navMetrics={navMetrics}
                    items={enabledNavItems}
                    activeItemId={resolvedActiveCurvedId}
                    widthStyle={`min(${navMetrics.barWidthPercent}%, ${Math.round(
                      (576 * navMetrics.barWidthPercent) / 100
                    )}px)`}
                    maxWidthStyle="576px"
                    asLiveLinks
                    onItemClick={(item) => handleNavItemAction(item)}
                  />
                ) : (
                  <nav
                    style={{
                      width: `min(${navMetrics.barWidthPercent}%, ${Math.round((576 * navMetrics.barWidthPercent) / 100)}px)`,
                      maxWidth: '576px',
                      backgroundColor: bottomNavbar.barBg,
                      color: bottomNavbar.textColor,
                      paddingTop: `${navMetrics.barPaddingY}px`,
                      paddingBottom: `${navMetrics.barPaddingY}px`,
                      borderRadius: `${navMetrics.borderRadius}px`,
                      boxShadow: navMetrics.shadowCss,
                      ...(isRoundedOrFloating
                        ? { border: `1px solid ${bottomNavbar.borderColor}` }
                        : { borderTop: `1px solid ${bottomNavbar.borderColor}` }),
                    }}
                    className="pointer-events-auto px-1.5 transition-all"
                  >
                    <div
                      style={{
                        gridTemplateColumns: `repeat(${enabledNavItems.length}, minmax(0, 1fr))`,
                      }}
                      className="grid items-end gap-0.5 max-w-[576px] mx-auto"
                    >
                      {enabledNavItems.map((item) => {
                        const isCenterHome =
                          bottomNavbar.centerStyle === 'elevated' &&
                          (item.action === 'scroll_top' || item.id === 'nav_home');
                        const isSheetOpen =
                          activeNavSheetId === item.id && item.action === 'sheet';
                        const isItemActive =
                          isSheetOpen || isCenterHome || resolvedActiveCurvedId === item.id;
                        const baseIconId = resolveButtonIcon(item.icon, item.label);
                        const passiveIcon = baseIconId === 'none' ? 'info' : baseIconId;
                        const hasExplicitActive = Boolean(
                          item.activeIcon && item.activeIcon !== 'none'
                        );
                        const displayIcon =
                          isItemActive && hasExplicitActive ? item.activeIcon! : passiveIcon;
                        const displayIconUrl = isItemActive
                          ? item.activeIconUrl || (hasExplicitActive ? '' : item.iconUrl)
                          : item.iconUrl;
                        const displayVariant = isItemActive
                          ? item.activeIconStyle ?? navMetrics.activeIconStyle
                          : item.iconStyle ?? navMetrics.inactiveIconStyle;

                        const innerContent = (
                          <>
                            {isCenterHome ? (
                              <span
                                style={{
                                  backgroundColor: bottomNavbar.accentColor,
                                  borderColor: bottomNavbar.barBg,
                                  width: `${navMetrics.fabBoxSize}px`,
                                  height: `${navMetrics.fabBoxSize}px`,
                                  marginTop: `${navMetrics.fabMarginTop}px`,
                                }}
                                className="rounded-full border-4 text-white flex items-center justify-center shadow-md shrink-0"
                              >
                                <ButtonGlyph
                                  icon={displayIcon}
                                  iconUrl={displayIconUrl}
                                  variant={displayVariant}
                                  style={{
                                    width: `${navMetrics.fabIconSize}px`,
                                    height: `${navMetrics.fabIconSize}px`,
                                  }}
                                  className="shrink-0"
                                />
                              </span>
                            ) : (
                              <span
                                style={{
                                  ...(isItemActive ? { color: bottomNavbar.accentColor } : undefined),
                                  width: `${Math.max(20, navMetrics.iconSize + 6)}px`,
                                  height: `${Math.max(20, navMetrics.iconSize + 6)}px`,
                                }}
                                className="flex items-center justify-center shrink-0"
                              >
                                <ButtonGlyph
                                  icon={displayIcon}
                                  iconUrl={displayIconUrl}
                                  variant={displayVariant}
                                  style={{
                                    width: `${navMetrics.iconSize}px`,
                                    height: `${navMetrics.iconSize}px`,
                                  }}
                                  className="shrink-0"
                                />
                              </span>
                            )}
                            {navMetrics.showLabels && (
                              <span
                                style={{
                                  ...(isItemActive
                                    ? { color: bottomNavbar.accentColor }
                                    : undefined),
                                  fontSize: `${navMetrics.labelSize}px`,
                                }}
                                className={`leading-tight truncate max-w-full ${
                                  isSheetOpen || isCenterHome
                                    ? 'font-bold'
                                    : 'font-medium opacity-80'
                                }`}
                              >
                                {item.label || 'Menu'}
                              </span>
                            )}
                          </>
                        );

                        if (item.action === 'link') {
                          return (
                            <a
                              key={item.id}
                              href={sanitizeExternalUrl(item.linkUrl, '#')}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={item.label || 'Menu'}
                              className="flex flex-col items-center justify-end gap-0.5 py-0.5 px-1 rounded-xl cursor-pointer transition-opacity hover:opacity-90 min-w-0"
                            >
                              {innerContent}
                            </a>
                          );
                        }

                        return (
                          <button
                            key={item.id}
                            type="button"
                            title={item.label || 'Menu'}
                            onClick={() => handleNavItemAction(item)}
                            className="flex flex-col items-center justify-end gap-0.5 py-0.5 px-1 rounded-xl cursor-pointer transition-opacity hover:opacity-90 min-w-0"
                          >
                            {innerContent}
                          </button>
                        );
                      })}
                    </div>
                  </nav>
                )}
              </div>
            );
          })()}
          {/* Floating Capsules: Kombinasi (Atas Belanja + Bawah Konsultasi), atau Konsultasi (Gambar 2), atau Belanja */}
          {subPage.type === 'home' && (() => {
            const consultFloat = resolveProjectFloatingConsultConfig(
              project.blocks,
              activeNavSheetItems,
              projectPages,
              globalConsultCenter
            );
            const showShopFloat =
              Boolean(floatingCartConfig) &&
              (totalCartCount > 0 ||
                Boolean(floatingCartConfig?.alwaysShowWhenEmpty) ||
                alwaysShowFloatingPreview);
            const navPad = activeSheetContent ? 0 : previewNavReservedHeight;
            const hasAnyShopFeature = Boolean(floatingCartConfig || hasCartFeature || totalCartCount > 0);
            const useCombinedFloat =
              activeCheckoutTrack === 'kombinasi' ||
              globalCombinedCenter.mode === 'always' ||
              (globalCombinedCenter.mode !== 'off' &&
                Boolean(consultFloat) &&
                (showShopFloat || hasAnyShopFeature));

            if (useCombinedFloat) {
              return (
                <CombinedFloatingCapsule
                  cartCount={totalCartCount}
                  cartTotal={totalCartAmount}
                  config={globalCombinedCenter}
                  extraBottomOffset={navPad}
                  positioning={overlayPos}
                  onOpenCombined={(focus) => {
                    setSubPage({ type: 'combined', focus });
                    scrollToTop();
                  }}
                />
              );
            }

            const cartVisibleAtBottom =
              showShopFloat && !isTopFloatingCartPosition(floatingCartConfig?.position);
            const consultExtraBottom = navPad + (cartVisibleAtBottom ? 64 : 0);

            return (
              <>
                {consultFloat && (
                  <ConsultFloatingCapsule
                    label={consultFloat.label}
                    subtitle={consultFloat.subtitle}
                    actionLabel={consultFloat.actionLabel}
                    bgColor={consultFloat.bgColor}
                    textColor={consultFloat.textColor}
                    position={consultFloat.position}
                    offsetY={consultFloat.offsetY}
                    questionCount={consultFloat.questionCount}
                    extraBottomOffset={consultExtraBottom}
                    positioning={overlayPos}
                    onClick={() => {
                      setSubPage({ type: 'consult', block: consultFloat.block });
                      scrollToTop();
                    }}
                  />
                )}
                {showShopFloat &&
                  floatingCartConfig &&
                  (flowConfig.screens.order_popup || alwaysShowFloatingPreview) &&
                  (() => {
                  const liveOrderTypeSummary: FloatingOrderTypeSummaryItem[] =
                    globalOrderTypeBuckets.map((bucket) => {
                      const bCount = bucket.entries.reduce((s, e) => s + e.qty, 0);
                      const bAmount = bucket.entries.reduce(
                        (s, e) => s + e.unitPrice * e.qty,
                        0
                      );
                      const confirmOnly = bucket.cfg.pricingMode !== 'auto' || bAmount <= 0;
                      return {
                        id: bucket.btn.id,
                        label: bucket.btn.label,
                        count: bCount,
                        amount: confirmOnly ? 0 : bAmount,
                        confirmOnly,
                      };
                    });
                  const usePreviewOverride =
                    totalCartCount === 0 && Boolean(previewFloatingCapsuleOverride);
                  const displayCount = usePreviewOverride
                    ? previewFloatingCapsuleOverride!.count
                    : totalCartCount;
                  const displayTotal = usePreviewOverride
                    ? previewFloatingCapsuleOverride!.totalAmount
                    : liveOrderTypeSummary.length > 0
                    ? liveOrderTypeSummary.reduce((s, t) => s + t.amount, 0)
                    : totalCartAmount;
                  const displaySummary = usePreviewOverride
                    ? previewFloatingCapsuleOverride!.orderTypeSummary
                    : liveOrderTypeSummary;

                  return (
                    <FnbFloatingCartCapsule
                      count={displayCount}
                      totalAmount={displayTotal}
                      position={floatingCartConfig.position}
                      offsetY={floatingCartConfig.offsetY}
                      extraBottomOffset={navPad}
                      positioning={overlayPos}
                      bgColor={floatingCartConfig.bgColor}
                      actionLabel={floatingCartConfig.actionLabel}
                      alwaysShowWhenEmpty={
                        Boolean(floatingCartConfig.alwaysShowWhenEmpty) || alwaysShowFloatingPreview
                      }
                      orderTypeSummary={displaySummary}
                      displayConfig={floatingCartConfig.displayConfig}
                      onClick={() => openCartPage()}
                    />
                  );
                })()}
              </>
            );
          })()}

      {/* Floating Add-On WA Meta */}
      {ads.waAddonEnabled && !isItemPreview && (() => {
        const waPhone = normalizeWhatsappNumber(ads.waAddonNumber);
        const msg =
          (ads.waAddonGreeting ?? '').trim() ||
          `Halo ${project.title}, saya tertarik dengan penawaran di halaman ini.`;
        const waHref = `https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`;
        const hasNav = bottomNavbar.enabled && enabledNavItems.length > 0;
        const hasCart = subPage.type !== 'cart' && hasCartFeature && totalCartCount > 0;
        const nm = resolveNavbarMetrics(bottomNavbar);
        const navReservedHeight = hasNav
          ? nm.bottomOffset + nm.barPaddingY * 2 + nm.iconSize + nm.labelSize + 24
          : 0;
        const floatBottomPx = (hasCart ? 64 : 16) + navReservedHeight;
        return (
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            data-wa-tracked="1"
            onClick={() => recordPreviewWaClick('Add-On WA Meta (Floating)', waHref)}
            style={{ bottom: `${floatBottomPx}px` }}
            className={`${overlayPos} right-4 z-20 inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-lg transition-all`}
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span>Chat WhatsApp</span>
          </a>
        );
      })()}

      {/* Toast Notifikasi */}
      {toastText && (
        <div
          className={`pointer-events-none ${overlayPos} bottom-20 left-1/2 -translate-x-1/2 z-40 px-3.5 py-1.5 rounded-full bg-slate-900/90 text-white text-[11px] font-semibold shadow-lg whitespace-nowrap`}
        >
          {toastText}
        </div>
      )}

      {/* Floating Keranjang Bar (Standard catalog, hidden when Floating Cart Capsule or payment screens active) */}
      {subPage.type !== 'cart' &&
        subPage.type !== 'payment_method' &&
        subPage.type !== 'payment_confirm' &&
        subPage.type !== 'payment_success' &&
        flowConfig.screens.order_popup &&
        hasCartFeature &&
        totalCartCount > 0 &&
        !floatingCartConfig && (
          <div
            className={`${
              isLive ? 'sticky bottom-0 z-20' : ''
            } px-4 py-2.5 border-t border-slate-200 bg-white flex items-center justify-between gap-3 shrink-0 shadow-sm`}
          >
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-slate-500 tabular-nums">
                {totalCartCount} item di keranjang
              </div>
              <div className="text-sm font-bold text-slate-900 tabular-nums truncate">
                {totalCartAmount > 0 ? formatRupiah(totalCartAmount) : 'Siap pesan via WA'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => openCartPage()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer shrink-0 transition-colors"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>Lihat Keranjang</span>
            </button>
          </div>
        )}

      {/* Branded Splash Screen Overlay (instant loading cover on Live Web & previewable in Flow/iOS/Android) */}
      {(splashVisible || previewFlowScreen === 'splash') && (
        <FlowSplashOverlay
          splash={flowConfig.splash}
          fadingOut={previewFlowScreen === 'splash' ? false : splashFading}
          positionMode={isLive ? 'fixed' : 'absolute'}
          compactPreview={isEmbeddedPreview && (viewportWidth ?? 400) < 320}
          onSkip={
            previewFlowScreen === 'splash'
              ? undefined
              : () => {
                  setSplashFading(true);
                  window.setTimeout(() => {
                    setSplashVisible(false);
                    setSplashFading(false);
                    if (isLive && flowConfig.splash.oncePerSession) {
                      try {
                        window.sessionStorage.setItem(getSplashSeenSessionKey(projectId), '1');
                      } catch {
                        // ignore
                      }
                    }
                  }, 220);
                }
          }
        />
      )}
    </div>
  );

  // Embedded Preview: expose navigation state & live dynamic top/bottom chrome color sync
  const lastBackNonceRef = useRef(browserBackNonce);
  const lastHomeNonceRef = useRef(browserHomeNonce);
  const lastCartNonceRef = useRef(openCartNonce);

  useEffect(() => {
    if (!isEmbeddedPreview) return;
    if (browserBackNonce === lastBackNonceRef.current) return;
    lastBackNonceRef.current = browserBackNonce;
    if (activeSheetBlockId || activeNavSheetId) {
      closeBottomSheet();
      return;
    }
    if (subPage.type !== 'home') {
      setSubPage({ type: 'home' });
      scrollToTop();
      return;
    }
    if (pageHistory.length > 1) {
      goBackPage();
      return;
    }
    scrollToTop();
  }, [isEmbeddedPreview, browserBackNonce]);

  useEffect(() => {
    if (!isEmbeddedPreview) return;
    if (browserHomeNonce === lastHomeNonceRef.current) return;
    lastHomeNonceRef.current = browserHomeNonce;
    closeBottomSheet();
    setSubPage({ type: 'home' });
    setPageHistory(['home']);
    setTimeout(scrollToTop, 10);
  }, [isEmbeddedPreview, browserHomeNonce]);

  useEffect(() => {
    if (!isEmbeddedPreview) return;
    if (openCartNonce === lastCartNonceRef.current) return;
    lastCartNonceRef.current = openCartNonce;
    openCartPage();
  }, [isEmbeddedPreview, openCartNonce]);

  useEffect(() => {
    if (!isEmbeddedPreview || !onNavigationStateChange) return;
    const canGoBack =
      Boolean(activeSheetBlockId || activeNavSheetId) ||
      subPage.type !== 'home' ||
      pageHistory.length > 1;
    const pageLabel =
      subPage.type === 'detail'
        ? 'Detail Produk'
        : subPage.type === 'cart'
        ? 'Checkout'
        : subPage.type === 'payment_method'
        ? 'Metode Pembayaran'
        : subPage.type === 'payment_confirm'
        ? 'Pembayaran & Konfirmasi'
        : subPage.type === 'payment_success'
        ? 'Pesanan Berhasil'
        : subPage.type === 'business_profile'
        ? 'Profil Usaha'
        : subPage.type === 'consult'
        ? globalConsultCenter.pageTitle || 'Konsultasi'
        : subPage.type === 'combined'
        ? globalCombinedCenter.pageTitle || 'Pesanan & Konsultasi'
        : currentCustomPage
        ? currentCustomPage.title
        : project.title || 'Beranda';
    onNavigationStateChange({
      canGoBack,
      pageLabel,
      cartCount: totalCartCount,
      hasCartFeature,
    });
  }, [
    isEmbeddedPreview,
    onNavigationStateChange,
    activeSheetBlockId,
    activeNavSheetId,
    subPage.type,
    pageHistory.length,
    currentCustomPage,
    project.title,
    globalConsultCenter.pageTitle,
    globalCombinedCenter.pageTitle,
    totalCartCount,
    hasCartFeature,
  ]);

  useEffect(() => {
    if (!isEmbeddedPreview || !onChromeColorsChange) return;
    let cancelled = false;
    const canvasFallback = project.theme.canvasBg || '#FFFFFF';

    const resolveTopHex = async (): Promise<string> => {
      if (subPage.type !== 'home') {
        return project.theme.cardBg || '#FFFFFF';
      }
      if (currentCustomPage && currentCustomPage.showBackButton !== false) {
        return project.theme.cardBg || '#FFFFFF';
      }
      const firstHomeBlk = !currentCustomPage
        ? project.blocks.find(
            (b) =>
              b.style?.visibility !== 'hidden' &&
              !(
                b.type === 'hero_profile' &&
                b.content.heroVariant === 'brand_bar' &&
                b.content.heroBarRole === 'secondary'
              )
          ) ?? null
        : currentCustomPage.blocks.find((b) => b.style?.visibility !== 'hidden') ?? null;
      const topPad = project.advanceOptions.pageTopPadding ?? (firstHomeBlk?.style.fullBleed ? 0 : 12);
      const configTopHex = resolveTopSurfaceHexFromBlockConfig(firstHomeBlk, topPad);
      if (configTopHex) return configTopHex;

      const container = scrollBodyRef.current;
      if (!container) return canvasFallback;
      const cRect = container.getBoundingClientRect();
      // Check if top edge is a photo/banner (img or background-image)
      const imgs = Array.from(container.querySelectorAll<HTMLImageElement>('img'));
      for (const img of imgs) {
        const src = img.currentSrc || img.src;
        if (!src) continue;
        const r = img.getBoundingClientRect();
        if (r.width >= cRect.width * 0.55 && r.height >= 48 && r.top - cRect.top <= 28 && r.bottom > cRect.top + 10) {
          const sampled = await sampleTopEdgePhotoColor(src);
          if (sampled) return sampled;
          break;
        }
      }
      // Deep DOM scan of topmost visible surface inside scroll container
      const deepTop = deepScanTopEdgeColor(container, 7);
      if (deepTop) return deepTop;
      return canvasFallback;
    };

    const resolveBottomHex = (): string => {
      if (activeSheetContent) {
        return project.theme.cardBg || '#FFFFFF';
      }
      const showStandardCartBar =
        subPage.type !== 'cart' && hasCartFeature && totalCartCount > 0 && !floatingCartConfig;
      if (showStandardCartBar) {
        return '#FFFFFF';
      }
      if (
        subPage.type === 'home' &&
        bottomNavbar.enabled &&
        enabledNavItems.length > 0
      ) {
        const navMetrics = resolveNavbarMetrics(bottomNavbar);
        if (!navMetrics.floating && navMetrics.layoutStyle !== 'icon_tiles') {
          return bottomNavbar.barBg || '#FFFFFF';
        }
      }
      return canvasFallback;
    };

    const raf = requestAnimationFrame(() => {
      void resolveTopHex().then((topBg) => {
        if (cancelled) return;
        onChromeColorsChange({
          topBg,
          bottomBg: resolveBottomHex(),
          scrolledPastHero: isScrolledPastHero,
        });
      });
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [
    isEmbeddedPreview,
    onChromeColorsChange,
    subPage.type,
    currentCustomPageId,
    currentCustomPage,
    activeSheetContent,
    bottomNavbar,
    enabledNavItems.length,
    hasCartFeature,
    totalCartCount,
    floatingCartConfig,
    project.theme.canvasBg,
    project.theme.cardBg,
    project.blocks,
    viewportWidth,
    viewportHeight,
    isScrolledPastHero,
  ]);

  // Live mobile browser UX guard: prevent accidental pull-to-refresh, edge-swipe back/forward,
  // and handle virtual keyboard visibility smoothly across Safari, Chrome, and In-App WebViews.
  useEffect(() => {
    if (!isLive || typeof window === 'undefined' || typeof document === 'undefined') return;
    document.documentElement.setAttribute('data-live-site', '1');

    let touchStartX = 0;
    let touchStartY = 0;
    let startedNearEdge = false;
    let isInteractiveInput = false;

    const hasScrolledAncestorY = (el: HTMLElement | null): boolean => {
      let cur: HTMLElement | null = el;
      while (cur && cur !== document.body && cur !== document.documentElement) {
        if (cur.scrollTop > 0) {
          const ov = window.getComputedStyle(cur).overflowY;
          if (ov === 'auto' || ov === 'scroll') return true;
        }
        cur = cur.parentElement;
      }
      return false;
    };

    const hasScrollableAncestorX = (el: HTMLElement | null, dx: number): boolean => {
      let cur: HTMLElement | null = el;
      while (cur && cur !== document.body && cur !== document.documentElement) {
        if (cur.scrollWidth > cur.clientWidth + 2) {
          const ov = window.getComputedStyle(cur).overflowX;
          if (ov === 'auto' || ov === 'scroll') {
            if (dx > 0 && cur.scrollLeft > 0) return true;
            if (dx < 0 && cur.scrollLeft + cur.clientWidth < cur.scrollWidth - 1) return true;
          }
        }
        cur = cur.parentElement;
      }
      return false;
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      touchStartX = t.clientX;
      touchStartY = t.clientY;
      const target = e.target as HTMLElement | null;
      isInteractiveInput = Boolean(target?.closest?.('input, textarea, select'));
      const edgePx = 16;
      startedNearEdge =
        touchStartX <= edgePx || touchStartX >= window.innerWidth - edgePx;

      // Block iOS Safari / WebView screen-edge swipe navigation when starting on blank edge gutter
      if (
        (touchStartX <= 12 || touchStartX >= window.innerWidth - 12) &&
        !target?.closest?.('button, a, input, textarea, select, [role="button"]') &&
        e.cancelable
      ) {
        e.preventDefault();
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 1 || isInteractiveInput || !e.cancelable) return;
      const t = e.touches[0];
      const dx = t.clientX - touchStartX;
      const dy = t.clientY - touchStartY;
      const target = e.target as HTMLElement | null;

      // 1. Pull-to-refresh guard at very top of document
      if (
        dy > 8 &&
        Math.abs(dy) > Math.abs(dx) &&
        window.scrollY <= 0 &&
        !hasScrolledAncestorY(target)
      ) {
        e.preventDefault();
        return;
      }

      // 2. Edge swipe history navigation guard when swiping horizontally from left/right edge
      if (
        startedNearEdge &&
        Math.abs(dx) > 8 &&
        Math.abs(dx) > Math.abs(dy) &&
        !hasScrollableAncestorX(target, dx)
      ) {
        e.preventDefault();
      }
    };

    const syncKeyboardState = () => {
      const vv = window.visualViewport;
      const active = document.activeElement as HTMLElement | null;
      const isFieldFocused = Boolean(
        active &&
          (active.tagName === 'INPUT' ||
            active.tagName === 'TEXTAREA' ||
            active.tagName === 'SELECT')
      );
      const isShrunk = vv ? vv.height < window.innerHeight * 0.78 : false;
      if (isFieldFocused && isShrunk) {
        document.documentElement.setAttribute('data-kb-open', '1');
      } else {
        document.documentElement.removeAttribute('data-kb-open');
      }
    };

    let focusTimer: number | null = null;
    const onFocusIn = (e: FocusEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        !target ||
        (target.tagName !== 'INPUT' &&
          target.tagName !== 'TEXTAREA' &&
          target.tagName !== 'SELECT')
      ) {
        return;
      }
      if (focusTimer) window.clearTimeout(focusTimer);
      focusTimer = window.setTimeout(() => {
        syncKeyboardState();
        const vv = window.visualViewport;
        const rect = target.getBoundingClientRect();
        const visibleBottom = vv ? vv.height : window.innerHeight;
        if (rect.bottom > visibleBottom - 24 || rect.top < 24) {
          target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 260);
    };

    const onFocusOut = () => {
      window.setTimeout(syncKeyboardState, 120);
    };

    document.addEventListener('touchstart', onTouchStart, { passive: false });
    document.addEventListener('touchmove', onTouchMove, { passive: false });
    document.addEventListener('focusin', onFocusIn, true);
    document.addEventListener('focusout', onFocusOut, true);
    window.visualViewport?.addEventListener('resize', syncKeyboardState);

    return () => {
      if (focusTimer) window.clearTimeout(focusTimer);
      document.removeEventListener('touchstart', onTouchStart);
      document.removeEventListener('touchmove', onTouchMove);
      document.removeEventListener('focusin', onFocusIn, true);
      document.removeEventListener('focusout', onFocusOut, true);
      window.visualViewport?.removeEventListener('resize', syncKeyboardState);
      document.documentElement.removeAttribute('data-kb-open');
      document.documentElement.removeAttribute('data-live-site');
    };
  }, [isLive]);

  if (isItemPreview || isEmbeddedPreview) {
    return (
      <div className="w-full h-full flex flex-col relative overflow-hidden">
        {viewportCore}
      </div>
    );
  }

  if (isLive) {
    const isLiveViewportLock =
      Boolean(project.advanceOptions.pageViewportLock) &&
      subPage.type === 'home' &&
      !currentCustomPage;
    return (
      <div
        className={
          isLiveViewportLock
            ? 'h-[100dvh] overflow-hidden w-full flex flex-col relative live-mobile-surface'
            : 'min-h-[100dvh] w-full flex flex-col relative live-mobile-surface'
        }
        style={{
          backgroundColor: project.theme.canvasBg,
          color: project.theme.textColor,
          fontFamily: resolveCssFontFamily(project.theme.fontFamily),
        }}
      >
        {viewportCore}
      </div>
    );
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ width: `min(${previewSize.width}px, 96vw)`, height: `min(${previewSize.height}px, 90vh)` }}
        className={`flex flex-col bg-white shadow-2xl border border-slate-200 transition-all relative ${
          isWidePreview ? 'rounded-2xl' : 'rounded-3xl'
        }`}
      >
        <div className="px-3 sm:px-4 py-2 border-b border-slate-200 flex items-center justify-between gap-2 bg-slate-50 shrink-0 flex-wrap rounded-t-[inherit] relative z-20">
          <div className="flex items-center gap-2 min-w-0">
            {subPage.type !== 'home' && (
              <button
                type="button"
                onClick={() => {
                  setSubPage({ type: 'home' });
                  scrollToTop();
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-3 h-3" />
                <span>Halaman Utama</span>
              </button>
            )}
            <div className="text-xs font-bold text-slate-700 truncate">
              {subPage.type === 'detail'
                ? 'Detail Produk'
                : subPage.type === 'cart'
                ? 'Keranjang WA'
                : subPage.type === 'consult'
                ? globalConsultCenter.pageTitle || 'Konsultasi & Tanya Admin'
                : subPage.type === 'combined'
                ? globalCombinedCenter.pageTitle || 'Pesanan & Konsultasi'
                : `Pratinjau · ${project.title}`}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
            {hasCartFeature && (
              <button
                type="button"
                onClick={() => openCartPage()}
                title="Buka Keranjang Belanja"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold cursor-pointer transition-colors"
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                <span className="tabular-nums">{totalCartCount}</span>
              </button>
            )}

            <div className="inline-flex items-center gap-1 bg-slate-100 border border-slate-200 rounded-lg p-0.5">
              {(
                [
                  { id: 'mobile-440', bp: 'mobile' as const, label: 'Mobile 440' },
                  { id: 'tablet-768', bp: 'tablet' as const, label: 'Tablet 768' },
                  { id: 'desktop-1024', bp: 'desktop' as const, label: 'Desktop 1024' },
                ] as const
              ).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setSelectedDeviceId(preset.id);
                    setRotated(false);
                    setPreviewSize({
                      width: VIEWPORT_PRESET_WIDTHS[preset.bp],
                      height: VIEWPORT_PRESET_HEIGHTS[preset.bp],
                    });
                  }}
                  className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    activePreviewBreakpoint === preset.bp
                      ? 'bg-[#17243D] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <DeviceViewportSelector
              selectedDeviceId={selectedDeviceId}
              width={previewSize.width}
              height={previewSize.height}
              rotated={rotated}
              customDevices={customDevices}
              onSelectDevice={(dev) => {
                setSelectedDeviceId(dev.id);
                setRotated(false);
                setPreviewSize({ width: dev.width, height: dev.height });
              }}
              onChangeDimensions={(w, h) => {
                setSelectedDeviceId('responsive');
                setPreviewSize({ width: w, height: h });
              }}
              onToggleRotate={() => {
                setRotated((prev) => !prev);
                setPreviewSize((prev) => ({ width: prev.height, height: prev.width }));
              }}
              onAddCustomDevice={(dev) => setCustomDevices((prev) => [...prev, dev])}
              compact
              menuAlign="right"
            />

            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg hover:bg-slate-200 text-slate-500 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {viewportCore}
      </div>
    </div>
  );
}

export function PreviewModal({
  projectId,
  project,
  onClose,
}: {
  projectId: string;
  project: BuilderProject;
  onClose: () => void;
}) {
  return (
    <PageRuntimeRenderer
      projectId={projectId}
      project={project}
      mode="preview"
      onClose={onClose}
    />
  );
}
