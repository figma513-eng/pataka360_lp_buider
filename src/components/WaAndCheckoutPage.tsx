import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Bold,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Code,
  Copy,
  CornerDownLeft,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  HelpCircle,
  Home,
  Italic,
  Layers,
  LayoutDashboard,
  LayoutTemplate,
  Link2,
  List,
  ListChecks,
  ListOrdered,
  Loader2,
  MessageCircle,
  Minus,
  Monitor,
  Navigation,
  Package,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Repeat,
  RotateCcw,
  Save,
  Search,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Smile,
  Sparkles,
  Star,
  StickyNote,
  Store,
  Strikethrough,
  Tag,
  Trash2,
  Truck,
  UserCheck,
  Users,
  X,
  Zap,
} from 'lucide-react';
import type {
  BlockContent,
  BuilderBlock,
  BuilderProject,
  BusinessCategoryId,
  CatalogCustomerField,
  CatalogShippingOptionConfig,
  CheckoutTrackId,
  FloatingCartPosition,
  GlobalCartCheckoutConfig,
  FloatingCartCombinedTotalMode,
  FloatingCartDisplayConfig,
  FloatingCartPopupStyle,
  GlobalCombinedCenterConfig,
  GlobalConsultCenterConfig,
  ItemOrderButtonStyle,
  OrderButtonDestination,
  OrderButtonIconId,
  OrderCanvasButton,
  OrderTypeCheckoutConfig,
  OrderWaContact,
  ProductStockAssignment,
  ProductStockTypeConfig,
  ProjectRecord,
  SavedWebTemplate,
  ShippingNoteGroup,
  WhatsappCenterConfig,
  WhatsappCheckoutFormatConfig,
  WhatsappLinkItem,
  WhatsappTemplate,
  WhatsappTemplateType,
} from '../types/builder';
import { MultiButtonConfigPanel } from './MultiButtonConfigPanel';
import {
  CheckoutWhatsappOrderGroup,
  buildWhatsappOrderMessage,
  cloneDefaultCatalogShippingOptions,
  formatRupiah,
  normalizeWhatsappNumber,
  parsePriceToNumber,
  resolveShippingOptionChecklistItems,
  resolveShippingOptionNotes,
} from '../utils/cartHelpers';
import {
  BuyerCourierSelection,
  formatCourierSelectionWaLines,
  formatRpCourier,
  getBillingModeMeta,
  resolveCourierEstimatorConfig,
  resolveCourierFeeLabel,
} from '../utils/courierEstimator';
import {
  BuyerCourierEstimatorWidget,
  CustomerShippingLocationCard,
  INITIAL_CUSTOMER_SHIPPING_STATE,
  LocalCourierCard,
  MerchantCourierOptionEditor,
  OjolRateCheckCard,
  SharedCustomerShippingState,
  ShippingServiceEstimatesCard,
  StoreCourierCard,
  StoreLocationPickerCard,
  ViewRouteMapsCard,
} from './CourierMapComponents';
import { syncMobileBrowserChrome } from '../utils/mobileBrowserChrome';
import { useUiLabel } from '../contexts/UiLabelsContext';
import { copyTextToClipboard } from '../utils/clipboardHelpers';
import {
  WHATSAPP_EMOJI_SHORTCUTS,
  WHATSAPP_TEMPLATE_TYPE_LABELS,
  WHATSAPP_VARIABLE_GROUPS,
  WhatsappFormatAction,
  applyWhatsappFormat,
  buildWhatsappSampleContext,
  getPresetWhatsappTemplatesForCategory,
  renderWhatsappTemplate,
  resolveCategoryWhatsappTemplates,
  resolveWhatsappCenter,
} from '../utils/whatsappBuilder';
import {
  BUSINESS_CATEGORIES,
  CUSTOMER_INFO_CARD_KEY,
  CanvasWaItemEntry,
  applyBlockWaPatch,
  applyBusinessCategoryPreset,
  applySocialWaPatch,
  buildFocusedRealCardProject,
  buildPreviewWaMessageForItem,
  buildWaMeUrl,
  extractCanvasWaItems,
  extractOrderableCanvasItems,
  extractSampleCartItems,
  formatOrderButtonWaMessage,
  getBusinessCategoryMeta,
  getCheckoutTrackMeta,
  getOrderButtonPresetsForCategory,
  inferDefaultOrderTypeCheckoutConfig,
  makeOrderTypeCardKey,
  parseOrderTypeCardKey,
  resolveBusinessCategory,
  resolveButtonContrastText,
  resolveCheckoutCardOrder,
  resolveCheckoutTrack,
  resolveGlobalCartCheckout,
  resolveGlobalCombinedCenter,
  resolveGlobalConsultCenter,
  resolveItemButtonStyle,
  resolveItemOrderButton,
  resolveItemWaContact,
  resolveOrderButtonWaContact,
  resolveOrderCanvasButtons,
  resolveOrderTypeCheckoutConfig,
  resolveOrderWaContacts,
  resolvePrimaryOrderButton,
  resolvePrimaryOrderWaContact,
  resolveProductStockTypes,
  resolveEffectiveProductNotes,
  resolveEffectiveProductStocks,
  syncAllWaNumbersToMain,
  syncCartCheckoutFromOrderButtons,
  syncConsultationWaNumbers,
  syncShoppingWaNumbers,
} from '../utils/cartCheckoutCenter';
import { ToggleSwitch } from './inspector/InspectorPrimitives';
import {
  ORDER_BUTTON_COLOR_PRESETS,
  ORDER_BUTTON_FG_COLOR_PRESETS,
  ORDER_BUTTON_ICON_OPTIONS,
  OrderButtonIcon,
} from './OrderButtonIcon';
import { CardButtonPositionPicker } from './CardButtonPositionPicker';
import {
  OrderHubShell,
  type OrderHubKpiItem,
  type OrderHubNavItem,
  type OrderHubReadinessSummary,
} from './OrderHubShell';
import { IconTooltipButton } from './IconTooltipButton';
import {
  CombinedCenterSettingsPanel,
  ConsultCenterSettingsPanel,
} from './WaConsultCombinedPanels';
import {
  CombinedFullPageView,
  ConsultFullPageView,
} from './ConsultFloatingWidget';
import { PageRuntimeRenderer } from './PageRuntimeRenderer';
import {
  resolveOrderableItemButtonVisible,
  resolveStandaloneToolButtonStyle,
  resolveUnifiedCardButtons,
  syncBlockPrimaryVisibilityPatch,
} from '../utils/cardActionResolver';
import {
  resolveFloatingCartCombinedBadge,
  resolveFloatingCartCombinedTotal,
  type FloatingOrderTypeSummaryItem,
} from './DynamicBlocks';
import {
  TemplateWebHubLeft,
  TemplateWebHubPreview,
} from './waCenter/TemplateWebHubPanel';
import {
  CanvasProductsHubLeft,
  CanvasProductsHubPreview,
} from './waCenter/CanvasProductsHubPanel';
import {
  analyzeWhatsappMessageMetrics,
  formatCurrentWaTime,
  renderWhatsappFormattedText,
} from '../utils/whatsappFormatRenderer';

export type WaCheckoutHubTab =
  | 'dashboard'
  | 'usaha'
  | 'template_web'
  | 'produk'
  | 'item_tipe'
  | 'catatan_stok'
  | 'jalur'
  | 'kapsul'
  | 'checkout'
  | 'template_wa'
  | 'terhubung'
  | 'wa'
  | 'kombinasi';
type CanonicalHubTab =
  | 'dashboard'
  | 'usaha'
  | 'template_web'
  | 'produk'
  | 'catatan_stok'
  | 'jalur'
  | 'kapsul'
  | 'checkout'
  | 'terhubung';
type JalurSubTab = 'tipe' | 'tombol';
type HubSubTab = 'format' | 'simulasi' | 'pengaturan' | 'tautan';
type MerchantDisplayMode = 'web' | 'mobile';
type MobileNavGroup = 'beranda' | 'produk' | 'order' | 'checkout' | 'pesan_wa';
type LivePreviewMode =
  | 'bisnis'
  | 'template_web'
  | 'produk'
  | 'catatan_stok'
  | 'tombol'
  | 'capsule'
  | 'checkout'
  | 'template_wa'
  | 'wa';

const BUSINESS_TYPE_GUIDE_ROWS: Array<{
  no: number;
  id: BusinessCategoryId;
  category: string;
  examples: string;
  orderTypes: string;
}> = [
  {
    no: 1,
    id: 'fnb',
    category: 'F&B (Food & Beverage)',
    examples: 'Kafe, restoran, kedai kopi, katering, bakery, frozen food',
    orderTypes: 'Dine-in, Takeaway, Delivery, Pre-Order (PO), Reservasi Meja',
  },
  {
    no: 2,
    id: 'belanja_fisik',
    category: 'Belanja Fisik / Toko',
    examples: 'Toko ritel, online shop (fashion, elektronik, kosmetik, alat rumah tangga)',
    orderTypes: 'Order Sekarang (Ready Stock), Pre-Order (PO), Grosir / Reseller, Tanya Ongkir',
  },
  {
    no: 3,
    id: 'produk_jasa',
    category: 'Produk Jasa',
    examples: 'Desain grafis, percetakan, fotografi, kontraktor, renovasi, event organizer',
    orderTypes: 'Custom Order, Konsultasi Proyek, Tanya Biaya / Penawaran Harga, Booking Survei',
  },
  {
    no: 4,
    id: 'produk_digital',
    category: 'Produk Digital',
    examples: 'E-book, template, software, aplikasi, voucher, aset digital',
    orderTypes: 'Beli Sekarang (akses instan), Lisensi / Langganan, Tanya Fitur / Demo',
  },
  {
    no: 5,
    id: 'produk_pelatihan',
    category: 'Produk Pelatihan / Pendidikan',
    examples: 'Kursus, bimbel, workshop, seminar, webinar, kelas online/offline',
    orderTypes: 'Daftar Kelas / Batch Baru, Booking Privat, Tanya Jadwal & Kurikulum, Tanya Biaya',
  },
  {
    no: 6,
    id: 'produk_layanan',
    category: 'Produk Layanan',
    examples: 'Bengkel, salon, klinik kecantikan, laundry, cuci mobil, servis AC',
    orderTypes: 'Booking / Reservasi Jadwal, Home Service, Tanya Jadwal / Antrean, Cek Estimasi Biaya',
  },
];

function normalizeHubTab(tab?: WaCheckoutHubTab): CanonicalHubTab {
  if (tab === 'dashboard') return 'dashboard';
  if (tab === 'usaha') return 'usaha';
  if (tab === 'template_web') return 'template_web';
  if (tab === 'produk') return 'produk';
  if (tab === 'catatan_stok') return 'catatan_stok';
  if (tab === 'jalur' || tab === 'item_tipe') return 'jalur';
  if (tab === 'kapsul' || tab === 'kombinasi') return 'kapsul';
  if (tab === 'checkout') return 'checkout';
  if (tab === 'template_wa' || tab === 'terhubung' || tab === 'wa') return 'terhubung';
  return 'dashboard';
}

function defaultSubTabForInitialTab(tab?: WaCheckoutHubTab): HubSubTab {
  if (tab === 'terhubung' || tab === 'wa') return 'simulasi';
  return 'format';
}

function previewModeForTab(tab: CanonicalHubTab, sub: HubSubTab = 'format'): LivePreviewMode {
  if (tab === 'dashboard' || tab === 'usaha') return 'bisnis';
  if (tab === 'template_web') return 'template_web';
  if (tab === 'produk') return 'produk';
  if (tab === 'catatan_stok') return 'catatan_stok';
  if (tab === 'jalur') return 'tombol';
  if (tab === 'kapsul') return 'capsule';
  if (tab === 'checkout') return 'checkout';
  return sub === 'format' ? 'template_wa' : 'wa';
}

function inferWaPurpose(
  purpose?: 'belanja' | 'konsultasi',
  fnType?: WhatsappTemplateType
): 'belanja' | 'konsultasi' {
  if (purpose === 'belanja' || purpose === 'konsultasi') return purpose;
  if (fnType === 'pesanan_baru' || fnType === 'checkout_keranjang') return 'belanja';
  return 'konsultasi';
}

const TEMPLATE_TYPES: WhatsappTemplateType[] = [
  'pesanan_baru',
  'pendaftaran',
  'booking',
  'konsultasi',
  'templat_khusus',
];

const DEFAULT_MAPPING_TYPES: WhatsappTemplateType[] = [
  'pesanan_baru',
  'pendaftaran',
  'booking',
  'konsultasi',
];

interface WaAndCheckoutPageProps {
  project: BuilderProject;
  projects?: ProjectRecord[];
  activeProjectId?: string;
  onSelectProject?: (projectId: string) => void;
  initialTab?: WaCheckoutHubTab;
  onUpdateProject: (updater: (prev: BuilderProject) => BuilderProject) => void;
  onSaveProject?: () => Promise<{ ok: boolean; error?: string } | void>;
  isSavingProject?: boolean;
  onBackToEditor?: () => void;
  onJumpToBlock: (blockId: string) => void;
  webTemplates?: SavedWebTemplate[];
  webTemplatesLoading?: boolean;
  canEditCanvas?: boolean;
  canCreateProject?: boolean;
  onApplyWebTemplate?: (tpl: SavedWebTemplate) => void;
  onCreateProjectFromWebTemplate?: (tpl: SavedWebTemplate) => void;
  onOpenSaveWebTemplate?: () => void;
  onRefreshWebTemplates?: () => void;
}

type CanvasEntryFilter = 'all' | 'belanja' | 'konsultasi' | 'form';

function makeLocalId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function findBlockByIdInProject(project: BuilderProject, blockId: string): BuilderBlock | null {
  const walk = (list?: BuilderBlock[]): BuilderBlock | null => {
    if (!Array.isArray(list)) return null;
    for (const blk of list) {
      if (blk.id === blockId) return blk;
      const inChild = walk(blk.children);
      if (inChild) return inChild;
      const inTop = walk(blk.content?.topSlotBlocks);
      if (inTop) return inTop;
      const inFooter = walk(blk.content?.cardFooterBlocks);
      if (inFooter) return inFooter;
      const inSheet = walk(blk.content?.actionSheetBlocks);
      if (inSheet) return inSheet;
    }
    return null;
  };
  const foundMain = walk(project.blocks);
  if (foundMain) return foundMain;
  for (const pg of project.pages ?? []) {
    const foundPg = walk(pg.blocks);
    if (foundPg) return foundPg;
  }
  if (project.bottomNavbar?.enabled) {
    for (const nav of project.bottomNavbar.items ?? []) {
      const foundNav = walk(nav.children);
      if (foundNav) return foundNav;
    }
  }
  return null;
}

export function WaAndCheckoutPage({
  project,
  projects = [],
  activeProjectId = '',
  onSelectProject,
  initialTab = 'dashboard',
  onUpdateProject,
  onJumpToBlock,
  webTemplates = [],
  webTemplatesLoading = false,
  canEditCanvas = true,
  canCreateProject = true,
  onApplyWebTemplate,
  onCreateProjectFromWebTemplate,
  onOpenSaveWebTemplate,
  onRefreshWebTemplates,
  onSaveProject,
  isSavingProject = false,
}: WaAndCheckoutPageProps) {
  const [activeTab, setActiveTab] = useState<CanonicalHubTab>(() => normalizeHubTab(initialTab));
  const [jalurSubTab, setJalurSubTab] = useState<JalurSubTab>('tombol');
  const [subTab, setSubTab] = useState<HubSubTab>(() => defaultSubTabForInitialTab(initialTab));
  const [previewMode, setPreviewMode] = useState<LivePreviewMode>(() =>
    previewModeForTab(normalizeHubTab(initialTab), defaultSubTabForInitialTab(initialTab))
  );
  const [merchantViewMode, setMerchantViewMode] = useState<MerchantDisplayMode>('web');
  const [isCompactViewport, setIsCompactViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 1023px)').matches : false
  );
  const [mobileBerandaPanel, setMobileBerandaPanel] = useState<'usaha' | 'wa'>('usaha');
  const [mobileCatatanPanel, setMobileCatatanPanel] = useState<'catatan' | 'stok'>('catatan');
  const [mobilePreviewSheetOpen, setMobilePreviewSheetOpen] = useState(false);
  const { showInspectorGuide: showGuides, toggleInspectorGuide: toggleHubGuides } = useUiLabel();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 1023px)');
    const handleChange = () => setIsCompactViewport(mq.matches);
    handleChange();
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', handleChange);
      return () => mq.removeEventListener('change', handleChange);
    }
    mq.addListener(handleChange);
    return () => mq.removeListener(handleChange);
  }, []);

  const [formatSectionMode, setFormatSectionMode] = useState<'editor' | 'library'>('editor');
  const [waPreviewRenderMode, setWaPreviewRenderMode] = useState<'formatted' | 'raw'>('formatted');
  const [selectedWebTemplateId, setSelectedWebTemplateId] = useState<string>('');
  const [selectedEditProductKey, setSelectedEditProductKey] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [catatanStokSearchQuery, setCatatanStokSearchQuery] = useState('');
  const [expandedCatatanStokGroups, setExpandedCatatanStokGroups] = useState<Record<string, boolean>>({});
  const [catatanStokFocus, setCatatanStokFocus] = useState<
    | { type: 'group'; groupId: string }
    | { type: 'item'; groupId: string; itemKey: string }
    | null
  >(null);
  const [tombolSearchQuery, setTombolSearchQuery] = useState('');
  const [tombolFilterOrderBtnId, setTombolFilterOrderBtnId] = useState<string>('all');
  const [canvasFilter, setCanvasFilter] = useState<CanvasEntryFilter>('all');
  const [selectedWaEntryId, setSelectedWaEntryId] = useState<string | null>(null);
  const [selectedLinkId, setSelectedLinkId] = useState<string | null>(null);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [selectedVarGroup, setSelectedVarGroup] = useState<string>(
    WHATSAPP_VARIABLE_GROUPS[0].id
  );
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showOrderTypeEmojiPicker, setShowOrderTypeEmojiPicker] = useState(false);
  const [copiedLinkId, setCopiedLinkId] = useState<string | null>(null);
  const [copiedWaPreview, setCopiedWaPreview] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [trackNotice, setTrackNotice] = useState<string | null>(null);
  const [previewShipIdx, setPreviewShipIdx] = useState(0);
  const [previewShipIdxByType, setPreviewShipIdxByType] = useState<Record<string, number>>({});
  const [previewShipPickerOpenByType, setPreviewShipPickerOpenByType] = useState<Record<string, boolean>>({});
  const [previewCourierByType, setPreviewCourierByType] = useState<
    Record<string, BuyerCourierSelection | null>
  >({});
  const [profileShippingState, setProfileShippingState] = useState<SharedCustomerShippingState>(
    INITIAL_CUSTOMER_SHIPPING_STATE
  );
  const [previewItemNotes, setPreviewItemNotes] = useState<Record<string, string>>({});
  const [expandedCheckoutCards, setExpandedCheckoutCards] = useState<Record<string, boolean>>({});
  const [editingShippingTitleId, setEditingShippingTitleId] = useState<string | null>(null);
  const [confirmDeleteShipOptKey, setConfirmDeleteShipOptKey] = useState<string | null>(null);
  const [previewCheckedMap, setPreviewCheckedMap] = useState<Record<string, boolean>>({});
  const [sampleQtyMap, setSampleQtyMap] = useState<Record<string, number>>({});
  const [capsuleConditionMode, setCapsuleConditionMode] = useState<'single' | 'combined'>('combined');
  const [capsuleSingleTypeId, setCapsuleSingleTypeId] = useState<string>('');
  const [capsuleCombinedTypeIds, setCapsuleCombinedTypeIds] = useState<string[]>([]);
  const [showBusinessGuideModal, setShowBusinessGuideModal] = useState(false);
  const [libraryTargetOrderBtnId, setLibraryTargetOrderBtnId] = useState<string>('');
  const [libraryApplyFeedback, setLibraryApplyFeedback] = useState<string | null>(null);
  const [showInactiveFormatOrderTypes, setShowInactiveFormatOrderTypes] = useState(false);
  const [formatActionNotice, setFormatActionNotice] = useState<string | null>(null);
  const [waConnectionNotice, setWaConnectionNotice] = useState<string | null>(null);
  const [selectedTemplateOrderBtnId, setSelectedTemplateOrderBtnId] = useState<string>('__checkout_combined__');
  const [selectedTemplateProductKey, setSelectedTemplateProductKey] = useState<string>('');
  const [waSimMode, setWaSimMode] = useState<'single' | 'combined'>('single');
  const [waSimSingleItemKey, setWaSimSingleItemKey] = useState<string>('');
  const [waSimCombinedSelectedKeys, setWaSimCombinedSelectedKeys] = useState<Record<string, boolean>>({});
  const [waSimQtyMap, setWaSimQtyMap] = useState<Record<string, number>>({});
  const [waSimNoteMap, setWaSimNoteMap] = useState<Record<string, string>>({});
  const [waSimActiveRoutePhone, setWaSimActiveRoutePhone] = useState<string>('');
  const templateTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const orderTypeTemplateTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const librarySectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const normalized = normalizeHubTab(initialTab);
    const nextSub = defaultSubTabForInitialTab(initialTab);
    setActiveTab(normalized);
    if (normalized === 'terhubung') {
      setSubTab(nextSub);
    }
    setPreviewMode(previewModeForTab(normalized, nextSub));
  }, [initialTab]);

  const waCenter = useMemo(() => resolveWhatsappCenter(project), [project]);
  const checkout = useMemo(() => resolveGlobalCartCheckout(project), [project]);
  const consultCenter = useMemo(() => resolveGlobalConsultCenter(project), [project]);
  const combinedCenter = useMemo(() => resolveGlobalCombinedCenter(project), [project]);
  const sampleContext = useMemo(() => buildWhatsappSampleContext(waCenter), [waCenter]);

  const activeCategory: BusinessCategoryId = useMemo(
    () => resolveBusinessCategory(checkout),
    [checkout]
  );
  const activeCategoryMeta = useMemo(
    () => getBusinessCategoryMeta(activeCategory),
    [activeCategory]
  );
  const profileCourierConfig = useMemo(() => {
    const opts = checkout.shippingOptions || [];
    const configuredOpt =
      opts.find((o) => o.courierEstimator?.enabled) || opts.find((o) => o.courierEstimator);
    return {
      ...resolveCourierEstimatorConfig(configuredOpt, activeCategory),
      enabled: true,
    };
  }, [checkout.shippingOptions, activeCategory]);
  const handleSelectProfileService = useCallback((sel: BuyerCourierSelection) => {
    setProfileShippingState((prev) => {
      const cur = prev.selection;
      if (
        cur &&
        cur.serviceId === sel.serviceId &&
        cur.fee === sel.fee &&
        cur.billedKm === sel.billedKm &&
        cur.bufferedKm === sel.bufferedKm &&
        cur.buyerLat === sel.buyerLat &&
        cur.buyerLng === sel.buyerLng &&
        cur.buyerAddress === sel.buyerAddress &&
        cur.storeLat === sel.storeLat &&
        cur.storeLng === sel.storeLng
      ) {
        return prev;
      }
      return { ...prev, selection: sel };
    });
  }, []);
  const activeTrack: CheckoutTrackId = useMemo(() => resolveCheckoutTrack(checkout), [checkout]);
  const activeTrackMeta = useMemo(() => getCheckoutTrackMeta(activeTrack), [activeTrack]);
  const orderButtons: OrderCanvasButton[] = useMemo(
    () => resolveOrderCanvasButtons(checkout),
    [checkout]
  );
  const activeOrderButtons = useMemo(
    () => orderButtons.filter((b) => b.enabled),
    [orderButtons]
  );
  const loopOrderButtons = useMemo(
    () => activeOrderButtons.filter((b) => b.destination === 'loop_pesanan'),
    [activeOrderButtons]
  );
  const primaryOrderButton = useMemo(
    () => resolvePrimaryOrderButton(checkout),
    [checkout]
  );
  const orderableItems = useMemo(
    () => extractOrderableCanvasItems(project),
    [project]
  );
  const waContacts = useMemo(
    () => resolveOrderWaContacts(checkout, waCenter.mainPhone),
    [checkout, waCenter.mainPhone]
  );
  const primaryWaContact = useMemo(
    () => resolvePrimaryOrderWaContact(checkout, waCenter.mainPhone),
    [checkout, waCenter.mainPhone]
  );
  const [expandedTombolGroups, setExpandedTombolGroups] = useState<Record<string, boolean>>({});
  const [expandedTombolBulk, setExpandedTombolBulk] = useState<Record<string, boolean>>({});
  const [expandedTombolItems, setExpandedTombolItems] = useState<Record<string, boolean>>({});
  const [tombolPreviewFocus, setTombolPreviewFocus] = useState<
    | { type: 'all' }
    | { type: 'group'; groupId: string }
    | { type: 'item'; groupId: string; itemKey: string }
  >({ type: 'all' });
  const isConsultOnly = activeTrack === 'konsultasi_admin' && loopOrderButtons.length === 0;
  const isCombinedTrack = activeTrack === 'kombinasi' && combinedCenter.mode === 'always';

  const currentPurpose: 'belanja' | 'konsultasi' = isConsultOnly ? 'konsultasi' : 'belanja';

  const shoppingLinks = useMemo(
    () =>
      waCenter.links.filter((l) => inferWaPurpose(l.purpose, l.functionType) === 'belanja'),
    [waCenter.links]
  );
  const consultLinks = useMemo(
    () =>
      waCenter.links.filter((l) => inferWaPurpose(l.purpose, l.functionType) === 'konsultasi'),
    [waCenter.links]
  );
  const scopedLinks = waCenter.links;

  const shoppingTemplates = useMemo(
    () =>
      waCenter.templates.filter((t) => inferWaPurpose(t.purpose, t.type) === 'belanja'),
    [waCenter.templates]
  );
  const consultTemplates = useMemo(
    () =>
      waCenter.templates.filter((t) => inferWaPurpose(t.purpose, t.type) === 'konsultasi'),
    [waCenter.templates]
  );
  const scopedTemplates = useMemo(
    () => resolveCategoryWhatsappTemplates(waCenter.templates, activeCategory),
    [waCenter.templates, activeCategory]
  );

  useEffect(() => {
    if (!scopedTemplates.some((t) => t.id === selectedTemplateId)) {
      setSelectedTemplateId(scopedTemplates[0]?.id || '');
    }
  }, [scopedTemplates, selectedTemplateId]);

  useEffect(() => {
    if (selectedLinkId && !scopedLinks.some((l) => l.id === selectedLinkId)) {
      setSelectedLinkId(scopedLinks[0]?.id || null);
    }
  }, [scopedLinks, selectedLinkId]);

  const allWaEntries = useMemo(() => extractCanvasWaItems(project), [project]);
  const consultationEntries = useMemo(
    () => allWaEntries.filter((e) => e.waCategory === 'konsultasi'),
    [allWaEntries]
  );
  const shoppingEntries = useMemo(
    () => allWaEntries.filter((e) => e.waCategory === 'belanja'),
    [allWaEntries]
  );
  const sampleItems = useMemo(() => extractSampleCartItems(project), [project]);

  const filteredCanvasEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allWaEntries.filter((entry) => {
      if (canvasFilter === 'belanja' && entry.waCategory !== 'belanja') return false;
      if (canvasFilter === 'konsultasi' && entry.waCategory !== 'konsultasi') return false;
      if (canvasFilter === 'form' && entry.waKind !== 'form') return false;
      if (!q) return true;
      return (
        entry.itemName.toLowerCase().includes(q) ||
        entry.blockTypeLabel.toLowerCase().includes(q) ||
        entry.waKindLabel.toLowerCase().includes(q) ||
        entry.label.toLowerCase().includes(q) ||
        entry.locationLabel.toLowerCase().includes(q)
      );
    });
  }, [allWaEntries, searchQuery, canvasFilter]);

  const activePreviewWaEntry = useMemo(() => {
    if (selectedWaEntryId) {
      const found = allWaEntries.find((e) => e.entryId === selectedWaEntryId);
      if (found) return found;
    }
    return filteredCanvasEntries[0] ?? consultationEntries[0] ?? null;
  }, [selectedWaEntryId, allWaEntries, filteredCanvasEntries, consultationEntries]);

  const updateCheckout = (patch: Partial<GlobalCartCheckoutConfig>) => {
    onUpdateProject((prev) => {
      const current = resolveGlobalCartCheckout(prev);
      return {
        ...prev,
        cartCheckout: {
          ...current,
          enabled: patch.enabled !== undefined ? patch.enabled : current.enabled,
          ...patch,
          updatedAt: Date.now(),
        },
      };
    });
  };

  const updateConsultCenter = (patch: Partial<GlobalConsultCenterConfig>) => {
    onUpdateProject((prev) => {
      const currentCart = resolveGlobalCartCheckout(prev);
      const currentConsult = resolveGlobalConsultCenter(prev);
      return {
        ...prev,
        cartCheckout: {
          ...currentCart,
          consultCenter: {
            ...currentConsult,
            ...patch,
          },
          updatedAt: Date.now(),
        },
      };
    });
  };

  const updateCombinedCenter = (patch: Partial<GlobalCombinedCenterConfig>) => {
    onUpdateProject((prev) => {
      const currentCart = resolveGlobalCartCheckout(prev);
      const currentCombined = resolveGlobalCombinedCenter(prev);
      return {
        ...prev,
        cartCheckout: {
          ...currentCart,
          combinedCenter: {
            ...currentCombined,
            ...patch,
          },
          updatedAt: Date.now(),
        },
      };
    });
  };

  const updateWaCenter = (
    updater: (prev: WhatsappCenterConfig) => WhatsappCenterConfig
  ) => {
    onUpdateProject((prev) => {
      const current = resolveWhatsappCenter(prev);
      return {
        ...prev,
        whatsappCenter: {
          ...updater(current),
          updatedAt: Date.now(),
        },
      };
    });
  };

  const updateWaMain = (patch: {
    mainPhone?: string;
    businessName?: string;
    businessInfo?: string;
  }) => {
    updateWaCenter((prev) => ({
      ...prev,
      ...patch,
    }));
  };

  // --- Daftar Tautan WA CRUD (dipisah fungsi Belanja vs Konsultasi) ---
  const handleAddWaLink = (purpose: 'belanja' | 'konsultasi' = currentPurpose) => {
    const id = makeLocalId('wa_link');
    const isShop = purpose === 'belanja';
    const fnType: WhatsappTemplateType = isShop ? 'pesanan_baru' : 'konsultasi';
    const nextItem: WhatsappLinkItem = {
      id,
      name: isShop
        ? `Tautan Order Belanja ${shoppingLinks.length + 1}`
        : `Tautan Konsultasi ${consultLinks.length + 1}`,
      functionType: fnType,
      purpose,
      phone: isShop ? checkout.whatsappNumber || waCenter.mainPhone || '' : waCenter.mainPhone || '',
      templateId:
        waCenter.defaultTemplateByType[fnType] ||
        (isShop ? shoppingTemplates[0]?.id : consultTemplates[0]?.id) ||
        waCenter.templates[0]?.id,
      active: true,
      updatedAt: Date.now(),
    };
    updateWaCenter((prev) => ({
      ...prev,
      links: [...prev.links, nextItem],
    }));
    setSelectedLinkId(id);
  };

  const handleUpdateWaLink = (id: string, patch: Partial<WhatsappLinkItem>) => {
    updateWaCenter((prev) => ({
      ...prev,
      links: prev.links.map((item) =>
        item.id === id ? { ...item, ...patch, updatedAt: Date.now() } : item
      ),
    }));
  };

  const handleDuplicateWaLink = (link: WhatsappLinkItem) => {
    const id = makeLocalId('wa_link');
    updateWaCenter((prev) => ({
      ...prev,
      links: [
        ...prev.links,
        {
          ...link,
          id,
          name: `${link.name} (Salinan)`,
          updatedAt: Date.now(),
        },
      ],
    }));
    setSelectedLinkId(id);
  };

  const handleDeleteWaLink = (id: string) => {
    updateWaCenter((prev) => ({
      ...prev,
      links: prev.links.filter((l) => l.id !== id),
    }));
  };

  const handleCopyWaLinkUrl = async (id: string, url: string) => {
    const ok = await copyTextToClipboard(url);
    if (ok) {
      setCopiedLinkId(id);
      window.setTimeout(() => setCopiedLinkId((cur) => (cur === id ? null : cur)), 1800);
    }
  };

  // --- Pembuat Templat CRUD (dipisah fungsi Belanja vs Konsultasi) ---
  const activeTemplate = useMemo(
    () =>
      scopedTemplates.find((t) => t.id === selectedTemplateId) ||
      scopedTemplates[0] ||
      null,
    [scopedTemplates, selectedTemplateId]
  );

  const activeVarGroupObj = useMemo(
    () =>
      WHATSAPP_VARIABLE_GROUPS.find((g) => g.id === selectedVarGroup) ||
      WHATSAPP_VARIABLE_GROUPS[0],
    [selectedVarGroup]
  );

  const activePreviewLink = useMemo(() => {
    if (selectedLinkId) {
      const found = scopedLinks.find((l) => l.id === selectedLinkId);
      if (found) return found;
    }
    return scopedLinks[0] || null;
  }, [selectedLinkId, scopedLinks]);

  const activeLinkPreviewData = useMemo(() => {
    if (!activePreviewLink) return null;
    const tpl =
      waCenter.templates.find((t) => t.id === activePreviewLink.templateId) ||
      waCenter.templates.find(
        (t) => t.id === waCenter.defaultTemplateByType[activePreviewLink.functionType]
      );
    const message = renderWhatsappTemplate(
      activePreviewLink.customMessage?.trim() || tpl?.body || '',
      sampleContext,
      { useSampleFallback: true }
    );
    const phone = normalizeWhatsappNumber(activePreviewLink.phone || waCenter.mainPhone);
    return {
      link: activePreviewLink,
      phone,
      message,
      url: buildWaMeUrl(activePreviewLink.phone || waCenter.mainPhone, message),
    };
  }, [activePreviewLink, waCenter, sampleContext]);

  const renderedActiveTemplatePreview = useMemo(() => {
    if (!activeTemplate) return '';
    return renderWhatsappTemplate(activeTemplate.body, sampleContext, {
      useSampleFallback: true,
    });
  }, [activeTemplate, sampleContext]);

  const ensureCategoryTemplatesInStore = (prev: WhatsappCenterConfig): WhatsappTemplate[] => {
    if (prev.templates.some((t) => t.businessCategory === activeCategory)) {
      return prev.templates;
    }
    return [...prev.templates, ...getPresetWhatsappTemplatesForCategory(activeCategory)];
  };

  const handleAddTemplate = (purpose: 'belanja' | 'konsultasi' = currentPurpose) => {
    const id = makeLocalId('wa_tpl');
    const isShop = purpose === 'belanja';
    const nextTpl: WhatsappTemplate = {
      id,
      name: `Templat ${activeCategoryMeta.label.split(' ')[0]} ${scopedTemplates.length + 1}`,
      type: isShop ? 'pesanan_baru' : 'konsultasi',
      purpose,
      businessCategory: activeCategory,
      body: isShop
        ? 'Halo *{{nama_usaha}}* 🛍️\nSaya ingin memesan:\n• Produk: *{{nama_produk}}*\n• Harga: {{harga_produk}}\nMohon info total dan pembayaran.'
        : 'Halo Admin *{{nama_usaha}}* 👋\nSaya ingin berkonsultasi mengenai *{{nama_produk}}*.\nMohon dibantu ya.',
      updatedAt: Date.now(),
    };
    updateWaCenter((prev) => ({
      ...prev,
      templates: [...ensureCategoryTemplatesInStore(prev), nextTpl],
    }));
    setSelectedTemplateId(id);
  };

  const handleDuplicateTemplate = (tpl: WhatsappTemplate) => {
    const id = makeLocalId('wa_tpl');
    const copy: WhatsappTemplate = {
      ...tpl,
      id,
      businessCategory: activeCategory,
      name: `${tpl.name} (Salinan)`,
      isDefault: false,
      updatedAt: Date.now(),
    };
    updateWaCenter((prev) => ({
      ...prev,
      templates: [...ensureCategoryTemplatesInStore(prev), copy],
    }));
    setSelectedTemplateId(id);
  };

  const handleUpdateTemplate = (id: string, patch: Partial<WhatsappTemplate>) => {
    updateWaCenter((prev) => ({
      ...prev,
      templates: ensureCategoryTemplatesInStore(prev).map((t) =>
        t.id === id ? { ...t, ...patch, businessCategory: activeCategory, updatedAt: Date.now() } : t
      ),
    }));
  };

  const handleDeleteTemplate = (id: string) => {
    if (scopedTemplates.length <= 1) return;
    updateWaCenter((prev) => ({
      ...prev,
      templates: ensureCategoryTemplatesInStore(prev).filter((t) => t.id !== id),
    }));
  };

  const handleResetCategoryTemplates = () => {
    const freshPresets = getPresetWhatsappTemplatesForCategory(activeCategory);
    updateWaCenter((prev) => ({
      ...prev,
      templates: [
        ...prev.templates.filter((t) => t.businessCategory !== activeCategory),
        ...freshPresets,
      ],
    }));
    setSelectedTemplateId(freshPresets[0]?.id || '');
  };

  const handleApplyLibraryTemplateToOrderButton = (orderBtnId: string, body: string) => {
    const targetBtn = orderButtons.find((b) => b.id === orderBtnId);
    if (!targetBtn) return;
    handleUpdateOrderButton(targetBtn.id, { waMessageTemplate: body });
    setSelectedTemplateOrderBtnId(targetBtn.id);
    setLibraryApplyFeedback(`Diterapkan ke "${targetBtn.label}"`);
    window.setTimeout(() => setLibraryApplyFeedback(null), 2600);
  };

  const triggerFormatActionNotice = (msg: string) => {
    setFormatActionNotice(msg);
    window.setTimeout(() => setFormatActionNotice(null), 2800);
  };

  const updateWhatsappFormat = (patch: Partial<WhatsappCheckoutFormatConfig>) => {
    updateCheckout({
      whatsappFormat: {
        ...(checkout.whatsappFormat ?? {}),
        ...patch,
      },
    });
  };

  const handleResetOrderButtonWaTemplate = (btn: OrderCanvasButton) => {
    const presets = getOrderButtonPresetsForCategory(activeCategory);
    const matchedPreset = presets.find(
      (p) => p.id === btn.id || p.orderTypeKey === btn.orderTypeKey
    );
    const fallbackBody =
      btn.destination === 'direct_wa'
        ? matchedPreset?.waMessageTemplate ||
          `Halo {usaha}, saya ingin *${btn.label}* untuk:\n• Produk: *{produk}*\n• Harga: {harga}\nMohon informasinya ya.`
        : matchedPreset?.waMessageTemplate || '';
    handleUpdateOrderButton(btn.id, { waMessageTemplate: fallbackBody });
    triggerFormatActionNotice(`Format "${btn.label}" dikembalikan ke bawaan.`);
  };

  const handleSaveOrderButtonTemplateToLibrary = (btn: OrderCanvasButton) => {
    const body = (btn.waMessageTemplate ?? '').trim();
    if (!body) {
      triggerFormatActionNotice('Tulis isi format pesan terlebih dahulu sebelum menyimpan.');
      return;
    }
    const id = makeLocalId('wa_tpl');
    const nextTpl: WhatsappTemplate = {
      id,
      name: `Format ${btn.label}`,
      type: btn.destination === 'direct_wa' ? 'konsultasi' : 'pesanan_baru',
      purpose: btn.destination === 'direct_wa' ? 'konsultasi' : 'belanja',
      businessCategory: activeCategory,
      body,
      updatedAt: Date.now(),
    };
    updateWaCenter((prev) => ({
      ...prev,
      templates: [...ensureCategoryTemplatesInStore(prev), nextTpl],
    }));
    setSelectedTemplateId(id);
    triggerFormatActionNotice(`"${nextTpl.name}" disimpan ke Perpustakaan Templat Pesan WA.`);
  };

  const handleApplyOrderButtonTemplateToAll = (sourceBtn: OrderCanvasButton) => {
    const sameModeTargets = orderButtons.filter(
      (b) => b.enabled && b.destination === sourceBtn.destination && b.id !== sourceBtn.id
    );
    if (sameModeTargets.length === 0) {
      triggerFormatActionNotice('Tidak ada tipe pesanan aktif lain dengan mode yang sama.');
      return;
    }
    const nextButtons = orderButtons.map((b) =>
      b.enabled && b.destination === sourceBtn.destination
        ? { ...b, waMessageTemplate: sourceBtn.waMessageTemplate ?? '' }
        : b
    );
    commitOrderButtons(nextButtons);
    triggerFormatActionNotice(
      `Format disalin ke ${sameModeTargets.length + 1} tipe pesanan ${
        sourceBtn.destination === 'direct_wa' ? 'Langsung WA' : 'Pop-Up Pesanan'
      }.`
    );
  };

  const applyFormatToActiveTemplate = (action: WhatsappFormatAction) => {
    if (!activeTemplate) return;
    const el = templateTextareaRef.current;
    const start = el ? el.selectionStart : activeTemplate.body.length;
    const end = el ? el.selectionEnd : activeTemplate.body.length;
    const { nextText, nextCursor } = applyWhatsappFormat(activeTemplate.body, start, end, action);
    handleUpdateTemplate(activeTemplate.id, { body: nextText });
    window.requestAnimationFrame(() => {
      if (templateTextareaRef.current) {
        templateTextareaRef.current.focus();
        templateTextareaRef.current.setSelectionRange(nextCursor, nextCursor);
      }
    });
  };

  const insertSnippetIntoActiveTemplate = (snippet: string) => {
    if (!activeTemplate) return;
    const el = templateTextareaRef.current;
    const start = el ? el.selectionStart : activeTemplate.body.length;
    const end = el ? el.selectionEnd : activeTemplate.body.length;
    const before = activeTemplate.body.slice(0, start);
    const after = activeTemplate.body.slice(end);
    const nextText = `${before}${snippet}${after}`;
    const nextCursor = before.length + snippet.length;
    handleUpdateTemplate(activeTemplate.id, { body: nextText });
    window.requestAnimationFrame(() => {
      if (templateTextareaRef.current) {
        templateTextareaRef.current.focus();
        templateTextareaRef.current.setSelectionRange(nextCursor, nextCursor);
      }
    });
  };

  const commitOrderButtons = (nextButtons: OrderCanvasButton[], notice?: string) => {
    onUpdateProject((prev) => {
      const current = resolveGlobalCartCheckout(prev);
      return {
        ...prev,
        cartCheckout: syncCartCheckoutFromOrderButtons(current, nextButtons),
      };
    });
    if (notice) {
      setTrackNotice(notice);
      window.setTimeout(() => setTrackNotice(null), 3200);
    }
  };

  const handleSelectBusinessCategory = (categoryId: BusinessCategoryId) => {
    const meta = getBusinessCategoryMeta(categoryId);
    onUpdateProject((prev) => {
      const current = resolveGlobalCartCheckout(prev);
      return {
        ...prev,
        cartCheckout: applyBusinessCategoryPreset(current, categoryId, prev),
      };
    });
    setPreviewShipIdx(0);
    setTrackNotice(
      `Kategori "${meta.label}" aktif — daftar Tombol di Canvas & form Checkout otomatis disesuaikan. Nomor WA tetap aman.`
    );
    window.setTimeout(() => setTrackNotice(null), 3800);
  };

  const handleSelectPrimaryOrderButton = (buttonId: string) => {
    const target = orderButtons.find((b) => b.id === buttonId);
    if (!target) return;
    const next = orderButtons.map((b) =>
      b.id === buttonId
        ? { ...b, enabled: true, isPrimary: true }
        : { ...b, isPrimary: false }
    );
    commitOrderButtons(
      next,
      `Tipe pesanan utama diubah ke "${target.label}" (${
        target.destination === 'loop_pesanan' ? 'Pop-Up Pesanan' : 'Langsung ke WA'
      }).`
    );
  };

  const handleUpdateOrderButton = (
    buttonId: string,
    patch: Partial<
      Pick<OrderCanvasButton, 'label' | 'description' | 'destination' | 'waMessageTemplate' | 'waContactTarget'>
    >
  ) => {
    const next = orderButtons.map((b) => (b.id === buttonId ? { ...b, ...patch } : b));
    commitOrderButtons(next);
  };

  const handleConnectOrderButtonWa = (buttonId: string, nextTarget: string) => {
    const targetBtn = orderButtons.find((b) => b.id === buttonId);
    const cleaned = nextTarget.trim();
    const next = orderButtons.map((b) =>
      b.id === buttonId ? { ...b, waContactTarget: cleaned || undefined } : b
    );
    commitOrderButtons(next);
    if (targetBtn) {
      let targetDesc = `${primaryWaContact.name || 'WA Utama'}`;
      if (cleaned.startsWith('contact:')) {
        const cid = cleaned.slice('contact:'.length);
        const matched = waContacts.find((c) => c.id === cid);
        if (matched) {
          targetDesc = `${matched.name || 'Admin WA'}${matched.phone ? ` (${matched.phone})` : ''}`;
        }
      }
      setWaConnectionNotice(`"${targetBtn.label}" terhubung ke ${targetDesc}.`);
      window.setTimeout(() => setWaConnectionNotice(null), 2800);
    }
  };

  const handleResetAllWaConnections = () => {
    const hasCustom = orderButtons.some((b) => Boolean(b.waContactTarget?.trim()));
    if (!hasCustom) return;
    const next = orderButtons.map((b) => ({ ...b, waContactTarget: undefined }));
    commitOrderButtons(next);
    setWaConnectionNotice('Semua tipe pesanan disamakan kembali ke WA Utama.');
    window.setTimeout(() => setWaConnectionNotice(null), 2800);
  };

  const handleAddCustomOrderButton = () => {
    const newBtn: OrderCanvasButton = {
      id: makeLocalId('ob_custom'),
      orderTypeKey: 'custom',
      label: `Tipe Pesanan ${orderButtons.length + 1}`,
      description: 'Tipe pesanan khusus untuk Pop-Up Pesanan atau Langsung ke WA.',
      enabled: true,
      isPrimary: false,
      destination: 'loop_pesanan',
      waMessageTemplate: 'Halo {usaha}, saya ingin memesan {produk} ({harga}).',
    };
    commitOrderButtons(
      [...orderButtons, newBtn],
      `Tipe pesanan baru "${newBtn.label}" ditambahkan.`
    );
  };

  const handleDeleteOrderButton = (buttonId: string) => {
    if (orderButtons.length <= 1) return;
    const next = orderButtons.filter((b) => b.id !== buttonId);
    commitOrderButtons(next);
  };

  const handleResetCategoryOrderButtons = () => {
    const presets = getOrderButtonPresetsForCategory(activeCategory);
    commitOrderButtons(
      presets,
      `Daftar Tipe Pesanan dikembalikan ke preset bawaan "${activeCategoryMeta.label}".`
    );
  };

  const commitWaContacts = (
    updaterOrNext: OrderWaContact[] | ((currentContacts: OrderWaContact[]) => OrderWaContact[])
  ) => {
    onUpdateProject((prev) => {
      const currentCart = resolveGlobalCartCheckout(prev);
      const currentWa = resolveWhatsappCenter(prev);
      const existingContacts = resolveOrderWaContacts(currentCart, currentWa.mainPhone);
      const nextContacts =
        typeof updaterOrNext === 'function' ? updaterOrNext(existingContacts) : updaterOrNext;
      const normalized =
        nextContacts.length > 0
          ? nextContacts
          : [{ id: 'wa_primary', name: 'Admin Utama', phone: '', isPrimary: true }];
      const hasPrimary = normalized.some((c) => c.isPrimary);
      const finalized = normalized.map((c, idx) => ({
        ...c,
        isPrimary: hasPrimary ? Boolean(c.isPrimary) : idx === 0,
      }));
      const primary = finalized.find((c) => c.isPrimary) || finalized[0];
      const primaryPhone = primary.phone ?? '';
      return {
        ...prev,
        cartCheckout: {
          ...currentCart,
          waContacts: finalized,
          whatsappNumber: primaryPhone,
          updatedAt: Date.now(),
        },
        whatsappCenter: {
          ...currentWa,
          mainPhone: primaryPhone,
          updatedAt: Date.now(),
        },
      };
    });
  };

  const handleAddWaContact = () => {
    commitWaContacts((prevContacts) => [
      ...prevContacts,
      {
        id: makeLocalId('wa_c'),
        name: `Admin ${prevContacts.length + 1}`,
        phone: '',
        isPrimary: false,
      },
    ]);
  };

  const [isSavingWaAdmin, setIsSavingWaAdmin] = useState(false);
  const [waSavedJustNow, setWaSavedJustNow] = useState(false);

  const handleSaveWaContactsToDb = async () => {
    if (!onSaveProject || isSavingWaAdmin || isSavingProject) return;
    setIsSavingWaAdmin(true);
    setWaSavedJustNow(false);
    try {
      // Pastikan daftar waContacts, whatsappNumber, dan whatsappCenter.mainPhone
      // untuk profil usaha aktif selalu tersinkron sebelum dikirim ke database.
      commitWaContacts((prevContacts) => prevContacts.map((c) => ({ ...c })));
      const res = await onSaveProject();
      if (!res || res.ok) {
        setWaSavedJustNow(true);
        setWaConnectionNotice(
          `Nomor WhatsApp profil "${project.title || 'Toko Aktif'}" berhasil disimpan ke database.`
        );
        window.setTimeout(() => setWaSavedJustNow(false), 2600);
      } else {
        setWaConnectionNotice(res.error || 'Gagal menyimpan ke database, perubahan tersimpan lokal.');
      }
    } finally {
      setIsSavingWaAdmin(false);
    }
  };

  const handleUpdateWaContact = (
    contactId: string,
    patch: Partial<Pick<OrderWaContact, 'name' | 'phone'>>
  ) => {
    commitWaContacts((prevContacts) =>
      prevContacts.map((c) => (c.id === contactId ? { ...c, ...patch } : c))
    );
  };

  const handleSetPrimaryWaContact = (contactId: string) => {
    commitWaContacts((prevContacts) =>
      prevContacts.map((c) => ({ ...c, isPrimary: c.id === contactId }))
    );
  };

  const handleDeleteWaContact = (contactId: string) => {
    const targetToken = `contact:${contactId}`;
    const hasLinkedOrderButton = orderButtons.some((b) => b.waContactTarget === targetToken);
    commitWaContacts((prevContacts) => {
      if (prevContacts.length <= 1) return prevContacts;
      return prevContacts.filter((c) => c.id !== contactId);
    });
    if (hasLinkedOrderButton) {
      commitOrderButtons(
        orderButtons.map((b) =>
          b.waContactTarget === targetToken ? { ...b, waContactTarget: undefined } : b
        )
      );
    }
  };

  const handleUpdateItemButtonStyle = (
    itemKey: string,
    patch: Partial<ItemOrderButtonStyle>,
    blockId?: string
  ) => {
    onUpdateProject((prev) => {
      const current = resolveGlobalCartCheckout(prev);
      const nextMap = { ...(current.itemButtonStyleMap ?? {}) };
      const existing = nextMap[itemKey] ?? {};
      const merged: ItemOrderButtonStyle = {
        ...existing,
        ...patch,
      };
      if (merged.label !== undefined && !merged.label.trim()) delete merged.label;
      if (!merged.icon) delete merged.icon;
      if (typeof merged.iconOnly !== 'boolean') delete merged.iconOnly;
      if (typeof merged.enabled !== 'boolean') delete merged.enabled;
      if (!merged.buttonPosition) delete merged.buttonPosition;
      if (merged.bgColor !== undefined && !merged.bgColor.trim()) delete merged.bgColor;
      if (merged.textColor !== undefined && !merged.textColor.trim()) delete merged.textColor;
      if (merged.iconColor !== undefined && !merged.iconColor.trim()) delete merged.iconColor;
      if (merged.paddingX === undefined || !Number.isFinite(merged.paddingX)) delete merged.paddingX;
      if (merged.paddingY === undefined || !Number.isFinite(merged.paddingY)) delete merged.paddingY;
      if (!Array.isArray(merged.extraButtons) || merged.extraButtons.length === 0) {
        delete merged.extraButtons;
      }
      if (!merged.buttonsLayout) delete merged.buttonsLayout;

      if (Object.keys(merged).length === 0) {
        delete nextMap[itemKey];
      } else {
        nextMap[itemKey] = merged;
      }
      let nextProject: BuilderProject = {
        ...prev,
        cartCheckout: {
          ...current,
          itemButtonStyleMap: nextMap,
          updatedAt: Date.now(),
        },
      };
      const resolvedBlkId = blockId || (itemKey.includes('::') ? itemKey.split('::')[0] : itemKey);
      if (typeof patch.enabled === 'boolean' && !itemKey.includes('::') && resolvedBlkId) {
        const blk = findBlockByIdInProject(nextProject, resolvedBlkId);
        if (blk) {
          nextProject = applyBlockWaPatch(
            nextProject,
            resolvedBlkId,
            syncBlockPrimaryVisibilityPatch(blk, patch.enabled)
          );
        }
      }
      return nextProject;
    });
  };

  const handleResetItemButtonStyle = (itemKey: string) => {
    onUpdateProject((prev) => {
      const current = resolveGlobalCartCheckout(prev);
      const nextMap = { ...(current.itemButtonStyleMap ?? {}) };
      delete nextMap[itemKey];
      return {
        ...prev,
        cartCheckout: {
          ...current,
          itemButtonStyleMap: nextMap,
          updatedAt: Date.now(),
        },
      };
    });
  };

  const handleUpdateGroupButtonStyle = (
    itemKeys: string[],
    patch: Partial<ItemOrderButtonStyle>,
    blockIds?: string[]
  ) => {
    if (itemKeys.length === 0) return;
    onUpdateProject((prev) => {
      const current = resolveGlobalCartCheckout(prev);
      const nextMap = { ...(current.itemButtonStyleMap ?? {}) };
      for (const k of itemKeys) {
        const merged: ItemOrderButtonStyle = {
          ...(nextMap[k] ?? {}),
          ...patch,
        };
        if (merged.label !== undefined && !merged.label.trim()) delete merged.label;
        if (!merged.icon) delete merged.icon;
        if (typeof merged.iconOnly !== 'boolean') delete merged.iconOnly;
        if (typeof merged.enabled !== 'boolean') delete merged.enabled;
        if (!merged.buttonPosition) delete merged.buttonPosition;
        if (merged.bgColor !== undefined && !merged.bgColor.trim()) delete merged.bgColor;
        if (merged.textColor !== undefined && !merged.textColor.trim()) delete merged.textColor;
        if (merged.iconColor !== undefined && !merged.iconColor.trim()) delete merged.iconColor;
        if (merged.paddingX === undefined || !Number.isFinite(merged.paddingX)) delete merged.paddingX;
        if (merged.paddingY === undefined || !Number.isFinite(merged.paddingY)) delete merged.paddingY;
        if (!Array.isArray(merged.extraButtons) || merged.extraButtons.length === 0) {
          delete merged.extraButtons;
        }
        if (!merged.buttonsLayout) delete merged.buttonsLayout;
        if (Object.keys(merged).length === 0) {
          delete nextMap[k];
        } else {
          nextMap[k] = merged;
        }
      }
      let nextProject: BuilderProject = {
        ...prev,
        cartCheckout: {
          ...current,
          itemButtonStyleMap: nextMap,
          updatedAt: Date.now(),
        },
      };
      if (typeof patch.enabled === 'boolean') {
        const targetBlockIds = Array.from(
          new Set([
            ...(blockIds ?? []),
            ...itemKeys.map((k) => (k.includes('::') ? k.split('::')[0] : k)),
          ])
        );
        for (const bid of targetBlockIds) {
          const blk = findBlockByIdInProject(nextProject, bid);
          if (blk) {
            nextProject = applyBlockWaPatch(
              nextProject,
              bid,
              syncBlockPrimaryVisibilityPatch(blk, patch.enabled)
            );
          }
        }
      }
      return nextProject;
    });
  };

  const handleUpdateDefaultButtonSize = (
    patch: { paddingX?: number; paddingY?: number },
    applyUniformToAll = true
  ) => {
    onUpdateProject((prev) => {
      const current = resolveGlobalCartCheckout(prev);
      const nextDefault: ItemOrderButtonStyle = {
        ...(current.defaultOrderButtonStyle ?? {}),
        ...patch,
      };
      if (nextDefault.paddingX === undefined || !Number.isFinite(nextDefault.paddingX)) {
        delete nextDefault.paddingX;
      }
      if (nextDefault.paddingY === undefined || !Number.isFinite(nextDefault.paddingY)) {
        delete nextDefault.paddingY;
      }

      let nextItemMap = current.itemButtonStyleMap;
      if (applyUniformToAll && current.itemButtonStyleMap) {
        const cleaned: Record<string, ItemOrderButtonStyle> = {};
        for (const [k, st] of Object.entries(current.itemButtonStyleMap)) {
          if (!st) continue;
          const copy: ItemOrderButtonStyle = { ...st };
          if ('paddingX' in patch) delete copy.paddingX;
          if ('paddingY' in patch) delete copy.paddingY;
          if (Object.keys(copy).length > 0) cleaned[k] = copy;
        }
        nextItemMap = cleaned;
      }

      const nextBlocks = applyUniformToAll
        ? prev.blocks.map((b) => {
            const ov = b.content.cardActionButtons?.primaryStyleOverride;
            if (!ov || (ov.paddingX === undefined && ov.paddingY === undefined)) return b;
            const nextOv: ItemOrderButtonStyle = { ...ov };
            if ('paddingX' in patch) delete nextOv.paddingX;
            if ('paddingY' in patch) delete nextOv.paddingY;
            return {
              ...b,
              content: {
                ...b.content,
                cardActionButtons: {
                  ...b.content.cardActionButtons,
                  primaryStyleOverride:
                    Object.keys(nextOv).length > 0 ? nextOv : undefined,
                },
              },
            };
          })
        : prev.blocks;

      return {
        ...prev,
        blocks: nextBlocks,
        cartCheckout: {
          ...current,
          defaultOrderButtonStyle:
            Object.keys(nextDefault).length > 0 ? nextDefault : undefined,
          itemButtonStyleMap: nextItemMap,
          updatedAt: Date.now(),
        },
      };
    });
  };

  const handleResetGroupButtonStyle = (itemKeys: string[]) => {
    if (itemKeys.length === 0) return;
    onUpdateProject((prev) => {
      const current = resolveGlobalCartCheckout(prev);
      const nextMap = { ...(current.itemButtonStyleMap ?? {}) };
      for (const k of itemKeys) {
        delete nextMap[k];
      }
      return {
        ...prev,
        cartCheckout: {
          ...current,
          itemButtonStyleMap: nextMap,
          updatedAt: Date.now(),
        },
      };
    });
  };

  const handleAssignItemOrderButton = (itemKey: string, blockId: string, nextButtonId: string) => {
    onUpdateProject((prev) => {
      const current = resolveGlobalCartCheckout(prev);
      const nextMap = { ...(current.itemOrderButtonMap ?? {}) };
      if (nextButtonId) {
        nextMap[itemKey] = nextButtonId;
      } else {
        delete nextMap[itemKey];
      }
      let nextProject: BuilderProject = {
        ...prev,
        cartCheckout: {
          ...current,
          itemOrderButtonMap: nextMap,
          updatedAt: Date.now(),
        },
      };
      if (!itemKey.includes('::')) {
        const blk = findBlockByIdInProject(nextProject, blockId);
        const prevCfg = blk?.content?.cardActionButtons ?? {};
        nextProject = applyBlockWaPatch(nextProject, blockId, {
          cardActionButtons: {
            ...prevCfg,
            orderButtonId: nextButtonId || undefined,
          },
        });
      }
      return nextProject;
    });
  };

  const handleAssignGroupOrderButton = (
    blockIds: string[],
    itemKeys: string[],
    nextButtonId: string
  ) => {
    onUpdateProject((prev) => {
      const current = resolveGlobalCartCheckout(prev);
      const nextMap = { ...(current.itemOrderButtonMap ?? {}) };
      for (const itemKey of itemKeys) {
        if (nextButtonId) {
          nextMap[itemKey] = nextButtonId;
        } else {
          delete nextMap[itemKey];
        }
      }
      let nextProject: BuilderProject = {
        ...prev,
        cartCheckout: {
          ...current,
          itemOrderButtonMap: nextMap,
          updatedAt: Date.now(),
        },
      };
      const uniqueBlockIds = Array.from(new Set(blockIds));
      for (const bid of uniqueBlockIds) {
        const blk = findBlockByIdInProject(nextProject, bid);
        if (blk) {
          const prevCfg = blk.content?.cardActionButtons ?? {};
          nextProject = applyBlockWaPatch(nextProject, bid, {
            cardActionButtons: {
              ...prevCfg,
              orderButtonId: nextButtonId || undefined,
            },
          });
        }
      }
      return nextProject;
    });
  };

  const handleAssignItemWaContact = (itemKey: string, nextContactTarget: string) => {
    onUpdateProject((prev) => {
      const current = resolveGlobalCartCheckout(prev);
      const nextMap = { ...(current.itemWaPhoneMap ?? {}) };
      if (nextContactTarget.trim()) {
        nextMap[itemKey] = nextContactTarget.trim();
      } else {
        delete nextMap[itemKey];
      }
      return {
        ...prev,
        cartCheckout: {
          ...current,
          itemWaPhoneMap: nextMap,
          updatedAt: Date.now(),
        },
      };
    });
  };

  const handleSyncAllWaToCenter = () => {
    const target =
      (primaryWaContact?.phone || '').trim() ||
      (checkout.whatsappNumber || '').trim() ||
      waCenter.mainPhone.trim();
    if (!target) {
      setSyncNotice('Isi Nomor WhatsApp Utama terlebih dahulu sebelum menyamakan semua komponen.');
      return;
    }
    const normalizedTarget = normalizeWhatsappNumber(target);
    onUpdateProject((prev) => {
      const synced = syncAllWaNumbersToMain(prev, normalizedTarget);
      const curCart = resolveGlobalCartCheckout(synced);
      const curConsult = resolveGlobalConsultCenter(synced);
      const curWa = resolveWhatsappCenter(synced);
      const curContacts = resolveOrderWaContacts(curCart, normalizedTarget).map((c, idx, arr) =>
        c.isPrimary || (!arr.some((x) => x.isPrimary) && idx === 0)
          ? { ...c, phone: normalizedTarget, isPrimary: true }
          : c
      );
      return {
        ...synced,
        whatsappCenter: {
          ...curWa,
          mainPhone: normalizedTarget,
          updatedAt: Date.now(),
        },
        cartCheckout: {
          ...curCart,
          waContacts: curContacts,
          whatsappNumber: normalizedTarget,
          consultCenter: {
            ...curConsult,
            whatsappNumber: normalizedTarget,
          },
          updatedAt: Date.now(),
        },
      };
    });
    setWaConnectionNotice(
      `Semua tombol & item WA di profil "${project.title || 'Toko Aktif'}" disamakan ke +${normalizedTarget}.`
    );
    setSyncNotice(`Semua tombol & item WA di kanvas disamakan ke +${normalizedTarget}.`);
    window.setTimeout(() => setSyncNotice(null), 3500);
  };

  const handleSyncConsultationWa = () => {
    const target = waCenter.mainPhone.trim() || (checkout.whatsappNumber || '').trim();
    if (!target) {
      setSyncNotice('Isi Nomor WhatsApp Konsultasi terlebih dahulu.');
      return;
    }
    onUpdateProject((prev) => syncConsultationWaNumbers(prev, target));
    setSyncNotice(`Semua item konsultasi & ikon WA disamakan ke +${normalizeWhatsappNumber(target)}.`);
    window.setTimeout(() => setSyncNotice(null), 3500);
  };

  const handleSyncShoppingWa = () => {
    const target = (checkout.whatsappNumber || '').trim() || waCenter.mainPhone.trim();
    if (!target) {
      setSyncNotice('Isi Nomor WhatsApp Tujuan Belanja terlebih dahulu.');
      return;
    }
    onUpdateProject((prev) => syncShoppingWaNumbers(prev, target));
    setSyncNotice(`Semua komponen belanja disamakan ke +${normalizeWhatsappNumber(target)}.`);
    window.setTimeout(() => setSyncNotice(null), 3500);
  };

  const updateWaEntry = (entry: CanvasWaItemEntry, patch: Partial<BlockContent>) => {
    onUpdateProject((prev) => applyBlockWaPatch(prev, entry.blockId, patch));
  };

  const updateRawWaUrlEntry = (entry: CanvasWaItemEntry, nextPhone: string, nextMsg: string) => {
    const url = buildWaMeUrl(nextPhone || waCenter.mainPhone, nextMsg);
    if (entry.socialLinkId) {
      onUpdateProject((prev) => applySocialWaPatch(prev, entry.blockId, entry.socialLinkId!, url));
      return;
    }
    const targetField = entry.phoneField === 'actionUrl' ? 'actionUrl' : 'url';
    updateWaEntry(entry, { [targetField]: url });
  };

  const customerFields = checkout.customerFields ?? [];

  const resolvedCheckoutCardOrder = useMemo(
    () => resolveCheckoutCardOrder(checkout, loopOrderButtons),
    [checkout, loopOrderButtons]
  );

  const ATUR_TOTAL_CARD_KEY = '__atur_total__';

  const isCheckoutCardExpanded = (cardKey: string, _idx?: number): boolean => {
    return Boolean(expandedCheckoutCards[cardKey]);
  };

  const toggleCheckoutCardExpanded = (cardKey: string, idx?: number) => {
    setExpandedCheckoutCards((prev) => ({
      ...prev,
      [cardKey]: !isCheckoutCardExpanded(cardKey, idx),
    }));
  };

  const handleMoveCheckoutCard = (cardKey: string, direction: -1 | 1) => {
    const currentOrder = [...resolvedCheckoutCardOrder];
    const idx = currentOrder.indexOf(cardKey);
    if (idx < 0) return;
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= currentOrder.length) return;
    const [moved] = currentOrder.splice(idx, 1);
    currentOrder.splice(targetIdx, 0, moved);
    updateCheckout({ checkoutCardOrder: currentOrder });
  };

  const connectedProductCountByOrderBtnId = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of orderableItems) {
      const resolvedBtn = resolveItemOrderButton(checkout, item.key, item.blockOrderButtonId);
      if (!resolvedBtn) continue;
      counts[resolvedBtn.id] = (counts[resolvedBtn.id] ?? 0) + 1;
    }
    return counts;
  }, [checkout, orderableItems]);

  const updateOrderTypeCheckoutConfig = (
    orderButtonId: string,
    patch: Partial<OrderTypeCheckoutConfig>
  ) => {
    onUpdateProject((prev) => {
      const current = resolveGlobalCartCheckout(prev);
      const btn =
        resolveOrderCanvasButtons(current).find((b) => b.id === orderButtonId) ?? {
          id: orderButtonId,
          label: orderButtonId,
        };
      const resolved = resolveOrderTypeCheckoutConfig(current, btn);
      const nextCfg: OrderTypeCheckoutConfig = {
        shippingEnabled: resolved.shippingEnabled,
        shippingSectionTitle: resolved.shippingSectionTitle,
        shippingOptions: resolved.shippingOptions,
        itemNoteEnabled: resolved.itemNoteEnabled,
        itemNotePlaceholder: resolved.itemNotePlaceholder,
        itemNoteRequired: resolved.itemNoteRequired,
        pricingMode: resolved.pricingMode,
        unitLabel: resolved.unitLabel,
        cardNoticeEnabled: resolved.cardNoticeEnabled,
        cardNoticeTitle: resolved.cardNoticeTitle,
        cardNoticeText: resolved.cardNoticeText,
        ...patch,
      };
      return {
        ...prev,
        cartCheckout: {
          ...current,
          orderTypeCheckoutConfigs: {
            ...(current.orderTypeCheckoutConfigs ?? {}),
            [orderButtonId]: nextCfg,
          },
          updatedAt: Date.now(),
        },
      };
    });
  };

  const previewCartLines = sampleItems.map((it) => {
    const qty = sampleQtyMap[it.id] ?? 1;
    return { ...it, qty };
  });

  // Build per-Tipe-Order preview items for Checkout Live Preview & WA simulator
  const previewGroupsByOrderButtonId = useMemo(() => {
    const map: Record<
      string,
      Array<{
        id: string;
        sourceItemKey?: string;
        groupId?: string;
        blockId?: string;
        title: string;
        price: string;
        unitPrice: number;
        image?: string;
        qty: number;
      }>
    > = {};

    const realItemsByBtnId: Record<string, typeof orderableItems> = {};
    for (const item of orderableItems) {
      const resolvedBtn = resolveItemOrderButton(checkout, item.key, item.blockOrderButtonId);
      if (!resolvedBtn || resolvedBtn.destination !== 'loop_pesanan') continue;
      if (!realItemsByBtnId[resolvedBtn.id]) realItemsByBtnId[resolvedBtn.id] = [];
      realItemsByBtnId[resolvedBtn.id].push(item);
    }

    loopOrderButtons.forEach((btn, btnIdx) => {
      const assigned = realItemsByBtnId[btn.id] ?? [];
      if (assigned.length > 0) {
        map[btn.id] = assigned.slice(0, 3).map((it) => {
          const itemKey = `${btn.id}::${it.key}`;
          const unitPrice = parsePriceToNumber(it.price || '');
          return {
            id: itemKey,
            sourceItemKey: it.key,
            groupId: it.layerGroupId || it.blockId,
            blockId: it.blockId,
            title: it.title,
            price: it.price || (unitPrice > 0 ? formatRupiah(unitPrice) : ''),
            unitPrice,
            image: it.image,
            qty: sampleQtyMap[itemKey] ?? 1,
          };
        });
      } else {
        const lower = `${btn.id} ${btn.label}`.toLowerCase();
        const fallbackImage = sampleItems[btnIdx % Math.max(1, sampleItems.length)]?.image;
        if (lower.includes('pre_order') || lower.includes('pre-order') || /\bpo\b/.test(lower)) {
          const id1 = `${btn.id}::sample_po_1`;
          const id2 = `${btn.id}::sample_po_2`;
          map[btn.id] = [
            {
              id: id1,
              title: 'Paket Pre-Order Spesial',
              price: '',
              unitPrice: 0,
              image: fallbackImage,
              qty: sampleQtyMap[id1] ?? 2,
            },
            {
              id: id2,
              title: 'Paket Tampah / Hampers',
              price: '',
              unitPrice: 0,
              image: sampleItems[(btnIdx + 1) % Math.max(1, sampleItems.length)]?.image,
              qty: sampleQtyMap[id2] ?? 1,
            },
          ];
        } else if (lower.includes('reservasi') || lower.includes('booking')) {
          const id1 = `${btn.id}::sample_res_1`;
          map[btn.id] = [
            {
              id: id1,
              title: 'Paket Meja VIP / Reservasi',
              price: '',
              unitPrice: 0,
              image: fallbackImage,
              qty: sampleQtyMap[id1] ?? 1,
            },
          ];
        } else {
          const slice = sampleItems.slice(0, 2);
          map[btn.id] = slice.map((it) => {
            const itemKey = `${btn.id}::${it.id}`;
            return {
              id: itemKey,
              title: it.title,
              price: it.price,
              unitPrice: it.unitPrice,
              image: it.image,
              qty: sampleQtyMap[itemKey] ?? 1,
            };
          });
        }
      }
    });

    return map;
  }, [checkout, loopOrderButtons, orderableItems, sampleItems, sampleQtyMap]);

  const checkoutEffectivePhone =
    checkout.whatsappNumber?.trim() || waCenter.mainPhone?.trim() || '6281234567890';

  const checkoutPreviewWaMessage = useMemo(() => {
    const orderedGroups: CheckoutWhatsappOrderGroup[] = [];
    for (const cardKey of resolvedCheckoutCardOrder) {
      const btnId = parseOrderTypeCardKey(cardKey);
      if (!btnId) continue;
      const btn = loopOrderButtons.find((b) => b.id === btnId);
      if (!btn) continue;
      const cfg = resolveOrderTypeCheckoutConfig(checkout, btn);
      const groupItems = (previewGroupsByOrderButtonId[btn.id] ?? []).filter((it) => it.qty > 0);
      if (groupItems.length === 0) continue;

      const enabledOpts = cfg.shippingOptions.filter((o) => o.enabled !== false);
      const rawIdx = previewShipIdxByType[btn.id] ?? previewShipIdx;
      const safeIdx = Math.min(rawIdx, Math.max(0, enabledOpts.length - 1));
      const activeOpt = cfg.shippingEnabled ? enabledOpts[safeIdx] ?? null : null;
      const activeChecks = activeOpt ? resolveShippingOptionChecklistItems(activeOpt) : [];
      const activeNotes = activeOpt
        ? resolveShippingOptionNotes(activeOpt)
            .map((n) => ({
              ...n,
              items: n.items.map((x) => x.trim()).filter(Boolean),
            }))
            .filter((n) => n.items.length > 0)
        : [];

      orderedGroups.push({
        orderButtonId: btn.id,
        label: btn.label,
        pricingMode: cfg.pricingMode,
        unitLabel: cfg.unitLabel,
        items: groupItems.map((it) => ({
          title: it.title,
          priceText: it.price,
          unitPrice: it.unitPrice,
          qty: it.qty,
          itemNote: cfg.itemNoteEnabled
            ? (previewItemNotes[it.id] ?? '').trim() || undefined
            : undefined,
        })),
        ...(activeOpt
          ? (() => {
              const courierSel =
                activeOpt.courierEstimator?.enabled
                  ? previewCourierByType[btn.id] || null
                  : null;
              const billingMeta = courierSel
                ? getBillingModeMeta(courierSel.billingMode, courierSel.feeLabel)
                : null;
              const courierSummaryLine = courierSel && billingMeta
                ? courierSel.isFree
                  ? `${courierSel.feeLabel} (${courierSel.serviceLabel}): GRATIS`
                  : billingMeta.includeInTotal
                  ? `Estimasi ${courierSel.feeLabel} (${courierSel.serviceLabel}): ${formatRpCourier(courierSel.fee)}`
                  : `Estimasi ${courierSel.feeLabel} (${courierSel.serviceLabel}): ${formatRpCourier(courierSel.fee)} (${
                      courierSel.billingMode === 'seller_cod' ? 'Bayar ke Kurir' : 'Pesan Sendiri'
                    })`
                : undefined;
              return {
                shippingOptionNumber: safeIdx + 1,
                shippingOptionLabel: activeOpt.label,
                arrivalTimeLabel: activeOpt.askArrivalTime
                  ? activeOpt.arrivalTimeLabel || 'Waktu'
                  : undefined,
                arrivalTime: activeOpt.askArrivalTime ? '18:30 WIB' : undefined,
                guestCountLabel: activeOpt.askGuestCount
                  ? activeOpt.guestCountLabel || 'Jumlah Orang'
                  : undefined,
                guestCount: activeOpt.askGuestCount ? '4 orang' : undefined,
                checklistCheckedItems:
                  activeOpt.checklistEnabled && activeChecks.length > 0
                    ? activeChecks
                    : undefined,
                shippingNotes: activeNotes,
                ...(courierSel
                  ? {
                      courierLines: formatCourierSelectionWaLines(courierSel),
                      courierFeeLabel: courierSel.feeLabel,
                      courierBilledFee:
                        billingMeta?.includeInTotal && !courierSel.isFree ? courierSel.fee : 0,
                      courierSummaryLine,
                    }
                  : {}),
              };
            })()
          : {}),
      });
    }

    return buildWhatsappOrderMessage({
      storeName: checkout.storeName?.trim() || project.title,
      intro: checkout.whatsappIntro,
      formatOptions: checkout.whatsappFormat,
      items: previewCartLines
        .filter((it) => it.qty > 0)
        .map((it) => ({
          title: it.title,
          priceText: it.price,
          unitPrice: it.unitPrice,
          qty: it.qty,
        })),
      orderGroups: orderedGroups.length > 0 ? orderedGroups : undefined,
      customer:
        checkout.askCustomerInfo !== false
          ? {
              customFields: customerFields.map((f) => ({
                label: f.label,
                value: f.placeholder?.replace(/^Contoh:\s*/i, '') || `Contoh ${f.label}`,
              })),
            }
          : undefined,
    });
  }, [
    resolvedCheckoutCardOrder,
    loopOrderButtons,
    checkout,
    previewGroupsByOrderButtonId,
    previewShipIdxByType,
    previewShipIdx,
    previewItemNotes,
    previewCourierByType,
    project.title,
    previewCartLines,
    customerFields,
  ]);

  const itemWaPreview = useMemo(() => {
    if (!activePreviewWaEntry) return null;
    return buildPreviewWaMessageForItem(activePreviewWaEntry, waCenter.mainPhone);
  }, [activePreviewWaEntry, waCenter.mainPhone]);

  // --- Pop-Up Pesanan: Kondisi Satu-satu vs Gabungan ---
  const effectiveCapsuleSingleTypeId = useMemo(() => {
    if (capsuleSingleTypeId && loopOrderButtons.some((b) => b.id === capsuleSingleTypeId)) {
      return capsuleSingleTypeId;
    }
    return loopOrderButtons[0]?.id ?? '';
  }, [capsuleSingleTypeId, loopOrderButtons]);

  const effectiveCapsuleCombinedTypeIds = useMemo(() => {
    const valid = capsuleCombinedTypeIds.filter((id) =>
      loopOrderButtons.some((b) => b.id === id)
    );
    if (valid.length >= 2) return valid;
    return loopOrderButtons.slice(0, 3).map((b) => b.id);
  }, [capsuleCombinedTypeIds, loopOrderButtons]);

  const capsuleSingleSummary = useMemo(() => {
    const btn = loopOrderButtons.find((b) => b.id === effectiveCapsuleSingleTypeId);
    if (!btn) {
      return {
        count: 0,
        totalAmount: 0,
        orderTypeSummary: [] as FloatingOrderTypeSummaryItem[],
      };
    }
    const cfg = resolveOrderTypeCheckoutConfig(checkout, btn);
    const items = (previewGroupsByOrderButtonId[btn.id] ?? []).filter((it) => it.qty > 0);
    const count = items.reduce((s, it) => s + it.qty, 0) || 1;
    const rawTotal = items.reduce((s, it) => s + it.unitPrice * it.qty, 0);
    const confirmOnly = cfg.pricingMode !== 'auto' || rawTotal <= 0;
    const amount = confirmOnly ? 0 : rawTotal;
    return {
      count,
      totalAmount: amount,
      orderTypeSummary: [
        {
          id: btn.id,
          label: btn.label,
          count,
          amount,
          confirmOnly,
        },
      ],
    };
  }, [loopOrderButtons, effectiveCapsuleSingleTypeId, checkout, previewGroupsByOrderButtonId]);

  const capsuleCombinedSummary = useMemo(() => {
    const chosenButtons = effectiveCapsuleCombinedTypeIds
      .map((id) => loopOrderButtons.find((b) => b.id === id))
      .filter((b): b is OrderCanvasButton => Boolean(b));
    const list: FloatingOrderTypeSummaryItem[] = chosenButtons.map((btn) => {
      const cfg = resolveOrderTypeCheckoutConfig(checkout, btn);
      const items = (previewGroupsByOrderButtonId[btn.id] ?? []).filter((it) => it.qty > 0);
      const count = items.reduce((s, it) => s + it.qty, 0) || 1;
      const rawTotal = items.reduce((s, it) => s + it.unitPrice * it.qty, 0);
      const confirmOnly = cfg.pricingMode !== 'auto' || rawTotal <= 0;
      const amount = confirmOnly ? 0 : rawTotal;
      return {
        id: btn.id,
        label: btn.label,
        count,
        amount,
        confirmOnly,
      };
    });
    return {
      count: list.reduce((s, t) => s + t.count, 0),
      totalAmount: list.reduce((s, t) => s + t.amount, 0),
      orderTypeSummary: list,
    };
  }, [loopOrderButtons, effectiveCapsuleCombinedTypeIds, checkout, previewGroupsByOrderButtonId]);

  const activeCapsulePreviewOverride = useMemo(() => {
    const useCombined =
      capsuleConditionMode === 'combined' && capsuleCombinedSummary.orderTypeSummary.length > 1;
    return useCombined ? capsuleCombinedSummary : capsuleSingleSummary;
  }, [capsuleConditionMode, capsuleCombinedSummary, capsuleSingleSummary]);

  // --- Product Groups & Stock Types for Tab Catatan & Stok ---
  const stockTypes = useMemo(() => resolveProductStockTypes(checkout), [checkout]);

  const catatanStokGroups = useMemo(() => {
    const q = catatanStokSearchQuery.trim().toLowerCase();
    const map = new Map<
      string,
      {
        groupId: string;
        layerBlockId: string;
        groupTitle: string;
        groupTypeLabel: string;
        locationLabel: string;
        allItems: typeof orderableItems;
        items: typeof orderableItems;
      }
    >();

    for (const item of orderableItems) {
      const gid = item.layerGroupId || item.blockId;
      let group = map.get(gid);
      if (!group) {
        group = {
          groupId: gid,
          layerBlockId: gid,
          groupTitle: item.layerGroupTitle || item.groupTitle || item.blockTypeLabel,
          groupTypeLabel: item.layerGroupTypeLabel || item.blockTypeLabel,
          locationLabel: item.locationLabel,
          allItems: [],
          items: [],
        };
        map.set(gid, group);
      }
      group.allItems.push(item);
      if (q) {
        const groupNotes = (checkout.groupProductNotes?.[gid] ?? []).join(' ').toLowerCase();
        const itemNotes = (checkout.itemProductNotes?.[item.key] ?? []).join(' ').toLowerCase();
        const matches =
          item.title.toLowerCase().includes(q) ||
          (item.price || '').toLowerCase().includes(q) ||
          (item.layerGroupTitle || '').toLowerCase().includes(q) ||
          (item.groupTitle || '').toLowerCase().includes(q) ||
          groupNotes.includes(q) ||
          itemNotes.includes(q);
        if (!matches) continue;
      }
      group.items.push(item);
    }

    return Array.from(map.values()).filter((g) => g.items.length > 0);
  }, [orderableItems, catatanStokSearchQuery, checkout.groupProductNotes, checkout.itemProductNotes]);

  const stockTypeColorPalette = ['#059669', '#D97706', '#2563EB', '#DC2626', '#7C3AED', '#0891B2', '#DB2777'];

  const handleAddStockType = () => {
    const nextColor = stockTypeColorPalette[stockTypes.length % stockTypeColorPalette.length];
    const nextType: ProductStockTypeConfig = {
      id: `stock_${Date.now().toString(36)}`,
      label: `Tipe Stok ${stockTypes.length + 1}`,
      color: nextColor,
      isOutOfStock: false,
    };
    updateCheckout({ stockTypes: [...stockTypes, nextType] });
  };

  const handleUpdateStockType = (id: string, patch: Partial<ProductStockTypeConfig>) => {
    updateCheckout({
      stockTypes: stockTypes.map((st) => (st.id === id ? { ...st, ...patch } : st)),
    });
  };

  const handleDeleteStockType = (id: string) => {
    if (stockTypes.length <= 1) return;
    const nextTypes = stockTypes.filter((st) => st.id !== id);
    const pruneMap = (src?: Record<string, ProductStockAssignment[]>) => {
      if (!src) return src;
      const out: Record<string, ProductStockAssignment[]> = {};
      for (const [k, list] of Object.entries(src)) {
        const filtered = (list ?? []).filter((a) => a.stockTypeId !== id);
        if (filtered.length > 0) out[k] = filtered;
      }
      return out;
    };
    updateCheckout({
      stockTypes: nextTypes,
      groupStockMap: pruneMap(checkout.groupStockMap),
      itemStockMap: pruneMap(checkout.itemStockMap),
    });
  };

  const handleAddGroupProductNote = (groupId: string) => {
    const current = checkout.groupProductNotes?.[groupId] ?? [];
    updateCheckout({
      groupProductNotes: {
        ...(checkout.groupProductNotes ?? {}),
        [groupId]: [...current, ''],
      },
    });
  };

  const handleUpdateGroupProductNote = (groupId: string, idx: number, value: string) => {
    const current = [...(checkout.groupProductNotes?.[groupId] ?? [])];
    current[idx] = value;
    updateCheckout({
      groupProductNotes: {
        ...(checkout.groupProductNotes ?? {}),
        [groupId]: current,
      },
    });
  };

  const handleRemoveGroupProductNote = (groupId: string, idx: number) => {
    const nextList = (checkout.groupProductNotes?.[groupId] ?? []).filter((_, i) => i !== idx);
    const nextMap = { ...(checkout.groupProductNotes ?? {}) };
    if (nextList.length > 0) {
      nextMap[groupId] = nextList;
    } else {
      delete nextMap[groupId];
    }
    updateCheckout({ groupProductNotes: nextMap });
  };

  const handleAddItemProductNote = (itemKey: string) => {
    const current = checkout.itemProductNotes?.[itemKey] ?? [];
    updateCheckout({
      itemProductNotes: {
        ...(checkout.itemProductNotes ?? {}),
        [itemKey]: [...current, ''],
      },
    });
  };

  const handleUpdateItemProductNote = (itemKey: string, idx: number, value: string) => {
    const current = [...(checkout.itemProductNotes?.[itemKey] ?? [])];
    current[idx] = value;
    updateCheckout({
      itemProductNotes: {
        ...(checkout.itemProductNotes ?? {}),
        [itemKey]: current,
      },
    });
  };

  const handleRemoveItemProductNote = (itemKey: string, idx: number) => {
    const nextList = (checkout.itemProductNotes?.[itemKey] ?? []).filter((_, i) => i !== idx);
    const nextMap = { ...(checkout.itemProductNotes ?? {}) };
    if (nextList.length > 0) {
      nextMap[itemKey] = nextList;
    } else {
      delete nextMap[itemKey];
    }
    updateCheckout({ itemProductNotes: nextMap });
  };

  const handleToggleStockAssignment = (
    target: 'group' | 'item',
    targetKey: string,
    stockTypeId: string
  ) => {
    const mapKey = target === 'group' ? 'groupStockMap' : 'itemStockMap';
    const currentMap = { ...(checkout[mapKey] ?? {}) };
    const currentList = currentMap[targetKey] ?? [];
    const exists = currentList.some((a) => a.stockTypeId === stockTypeId);
    const nextList = exists
      ? currentList.filter((a) => a.stockTypeId !== stockTypeId)
      : [...currentList, { stockTypeId }];
    if (nextList.length > 0) {
      currentMap[targetKey] = nextList;
    } else {
      delete currentMap[targetKey];
    }
    updateCheckout({ [mapKey]: currentMap });
  };

  const handleUpdateStockAssignmentQty = (
    target: 'group' | 'item',
    targetKey: string,
    stockTypeId: string,
    quantity: string
  ) => {
    const mapKey = target === 'group' ? 'groupStockMap' : 'itemStockMap';
    const currentMap = { ...(checkout[mapKey] ?? {}) };
    const currentList = currentMap[targetKey] ?? [];
    currentMap[targetKey] = currentList.map((a) =>
      a.stockTypeId === stockTypeId ? { ...a, quantity } : a
    );
    updateCheckout({ [mapKey]: currentMap });
  };

  // --- Grouped products Per-Layer Card for Tab Tipe & Tombol Pesan ---
  const tombolGroupCards = useMemo(() => {
    const q = tombolSearchQuery.trim().toLowerCase();
    const map = new Map<
      string,
      {
        groupId: string;
        layerBlockId: string;
        groupTitle: string;
        groupTypeLabel: string;
        locationLabel: string;
        childBlockIds: string[];
        allItems: typeof orderableItems;
        items: typeof orderableItems;
      }
    >();

    for (const item of orderableItems) {
      const gid = item.layerGroupId || item.blockId;
      let group = map.get(gid);
      if (!group) {
        group = {
          groupId: gid,
          layerBlockId: gid,
          groupTitle: item.layerGroupTitle || item.groupTitle || item.blockTypeLabel,
          groupTypeLabel: item.layerGroupTypeLabel || item.blockTypeLabel,
          locationLabel: item.locationLabel,
          childBlockIds: [],
          allItems: [],
          items: [],
        };
        map.set(gid, group);
      }
      if (!group.childBlockIds.includes(item.blockId)) {
        group.childBlockIds.push(item.blockId);
      }
      group.allItems.push(item);

      if (tombolFilterOrderBtnId !== 'all') {
        const resolved = resolveItemOrderButton(checkout, item.key, item.blockOrderButtonId);
        if (resolved?.id !== tombolFilterOrderBtnId) continue;
      }
      if (q) {
        const matches =
          item.title.toLowerCase().includes(q) ||
          (item.price || '').toLowerCase().includes(q) ||
          (item.description || '').toLowerCase().includes(q) ||
          (item.category || '').toLowerCase().includes(q) ||
          (item.layerGroupTitle || '').toLowerCase().includes(q) ||
          (item.groupTitle || '').toLowerCase().includes(q) ||
          item.blockTypeLabel.toLowerCase().includes(q);
        if (!matches) continue;
      }
      group.items.push(item);
    }

    return Array.from(map.values()).filter((g) => g.items.length > 0);
  }, [orderableItems, tombolSearchQuery, tombolFilterOrderBtnId, checkout]);

  // --- Real Card Live Preview Projection for Tombol Pesanan (All / Focused Group / Focused Item) ---
  const tombolRealCardPreview = useMemo(() => {
    const hasFilter =
      tombolSearchQuery.trim().length > 0 || tombolFilterOrderBtnId !== 'all';

    if (tombolPreviewFocus.type === 'item') {
      const grp = tombolGroupCards.find((g) => g.groupId === tombolPreviewFocus.groupId);
      const itm = grp?.items.find((it) => it.key === tombolPreviewFocus.itemKey);
      if (grp && itm) {
        return {
          resolvedFocus: tombolPreviewFocus,
          focusedGroup: grp,
          focusedItem: itm,
          focusKey: `item-${grp.groupId}-${itm.key}`,
          previewProject: buildFocusedRealCardProject(project, {
            type: 'item',
            groupId: grp.layerBlockId,
            item: itm,
          }),
        };
      }
      if (grp) {
        const allowedKeys = hasFilter ? new Set(grp.items.map((it) => it.key)) : undefined;
        return {
          resolvedFocus: { type: 'group' as const, groupId: grp.groupId },
          focusedGroup: grp,
          focusedItem: null,
          focusKey: `group-${grp.groupId}-${hasFilter ? grp.items.length : 'all'}`,
          previewProject: buildFocusedRealCardProject(project, {
            type: 'group',
            groupId: grp.layerBlockId,
            allowedItemKeys: allowedKeys,
          }),
        };
      }
    }

    if (tombolPreviewFocus.type === 'group') {
      const grp = tombolGroupCards.find((g) => g.groupId === tombolPreviewFocus.groupId);
      if (grp) {
        const allowedKeys = hasFilter ? new Set(grp.items.map((it) => it.key)) : undefined;
        return {
          resolvedFocus: tombolPreviewFocus,
          focusedGroup: grp,
          focusedItem: null,
          focusKey: `group-${grp.groupId}-${hasFilter ? grp.items.length : 'all'}`,
          previewProject: buildFocusedRealCardProject(project, {
            type: 'group',
            groupId: grp.layerBlockId,
            allowedItemKeys: allowedKeys,
          }),
        };
      }
    }

    const allowedKeys = hasFilter
      ? new Set(tombolGroupCards.flatMap((g) => g.items.map((it) => it.key)))
      : undefined;

    return {
      resolvedFocus: { type: 'all' as const },
      focusedGroup: null,
      focusedItem: null,
      focusKey: `all-${tombolGroupCards.length}-${tombolFilterOrderBtnId}-${tombolSearchQuery.trim()}`,
      previewProject: buildFocusedRealCardProject(project, {
        type: 'all',
        groupIds: tombolGroupCards.map((g) => g.layerBlockId),
        allowedItemKeys: allowedKeys,
      }),
    };
  }, [
    project,
    tombolGroupCards,
    tombolPreviewFocus,
    tombolSearchQuery,
    tombolFilterOrderBtnId,
  ]);

  // --- Template WA: Produk + Tipe Order ---
  const effectiveTemplateOrderBtnId = useMemo(() => {
    if (selectedTemplateOrderBtnId === '__checkout_combined__') {
      return '__checkout_combined__';
    }
    if (
      selectedTemplateOrderBtnId &&
      orderButtons.some((b) => b.id === selectedTemplateOrderBtnId)
    ) {
      return selectedTemplateOrderBtnId;
    }
    return activeOrderButtons[0]?.id ?? orderButtons[0]?.id ?? '__checkout_combined__';
  }, [selectedTemplateOrderBtnId, orderButtons, activeOrderButtons]);

  const activeTemplateOrderButton = useMemo(
    () =>
      effectiveTemplateOrderBtnId === '__checkout_combined__'
        ? null
        : orderButtons.find((b) => b.id === effectiveTemplateOrderBtnId) ?? null,
    [effectiveTemplateOrderBtnId, orderButtons]
  );

  const effectiveTemplateProduct = useMemo(() => {
    if (selectedTemplateProductKey) {
      const found = orderableItems.find((it) => it.key === selectedTemplateProductKey);
      if (found) return found;
    }
    if (activeTemplateOrderButton) {
      const matched = orderableItems.find((it) => {
        const resolved = resolveItemOrderButton(checkout, it.key, it.blockOrderButtonId);
        return resolved?.id === activeTemplateOrderButton.id;
      });
      if (matched) return matched;
    }
    return orderableItems[0] ?? null;
  }, [selectedTemplateProductKey, orderableItems, activeTemplateOrderButton, checkout]);

  const templateWaSampleContext = useMemo(() => {
    const base = { ...sampleContext };
    const storeName = checkout.storeName?.trim() || waCenter.businessName || project.title;
    base.nama_usaha = storeName;
    if (effectiveTemplateProduct) {
      base.nama_produk = effectiveTemplateProduct.title;
      base.harga_produk = effectiveTemplateProduct.price || 'Konfirmasi Admin';
      base.subtotal = effectiveTemplateProduct.price || 'Konfirmasi Admin';
      base.total_bayar = effectiveTemplateProduct.price || 'Konfirmasi Admin';
    }
    if (activeTemplateOrderButton) {
      base.tipe_order = activeTemplateOrderButton.label;
      base.jenis_layanan = activeTemplateOrderButton.label;
    }
    return base;
  }, [
    sampleContext,
    checkout.storeName,
    waCenter.businessName,
    project.title,
    effectiveTemplateProduct,
    activeTemplateOrderButton,
  ]);

  const renderedActiveTemplateWithProduct = useMemo(() => {
    if (!activeTemplate) return '';
    return renderWhatsappTemplate(activeTemplate.body, templateWaSampleContext, {
      useSampleFallback: true,
    });
  }, [activeTemplate, templateWaSampleContext]);

  const templateWaPreviewData = useMemo(() => {
    const storeName = checkout.storeName?.trim() || waCenter.businessName || project.title;
    const targetWa = activeTemplateOrderButton
      ? resolveOrderButtonWaContact(checkout, activeTemplateOrderButton.id, waCenter.mainPhone)
      : effectiveTemplateProduct
      ? resolveItemWaContact(checkout, effectiveTemplateProduct.key, waCenter.mainPhone)
      : {
          phone: normalizeWhatsappNumber(checkoutEffectivePhone),
          label: primaryWaContact.name || 'Admin Utama',
        };
    const phone = normalizeWhatsappNumber(targetWa.phone || checkoutEffectivePhone);

    if (effectiveTemplateOrderBtnId === '__checkout_combined__' || !activeTemplateOrderButton) {
      return {
        phone: normalizeWhatsappNumber(checkoutEffectivePhone),
        recipientLabel: primaryWaContact.name || 'Admin Utama',
        badge: `Checkout Gabungan · ${activeCategoryMeta.label}`,
        message: checkoutPreviewWaMessage,
        url: buildWaMeUrl(checkoutEffectivePhone, checkoutPreviewWaMessage),
      };
    }

    const prodTitle = effectiveTemplateProduct?.title || sampleItems[0]?.title || 'Produk Pilihan';
    const prodPrice =
      effectiveTemplateProduct?.price || sampleItems[0]?.price || 'Rp 45.000';
    const isDirect = activeTemplateOrderButton.destination === 'direct_wa';

    if (isDirect) {
      const msg = formatOrderButtonWaMessage(activeTemplateOrderButton, {
        product: prodTitle,
        price: prodPrice,
        storeName,
        qty: 1,
        note: 'Contoh catatan pelanggan',
      });
      return {
        phone,
        recipientLabel: targetWa.label,
        badge: `${activeTemplateOrderButton.label} (Langsung WA) · ${prodTitle}`,
        message: msg,
        url: buildWaMeUrl(phone, msg),
      };
    }

    // Pop-Up Pesanan single-type preview using Tipe Order custom intro/template or checkout format
    const cfg = resolveOrderTypeCheckoutConfig(checkout, activeTemplateOrderButton);
    const unitPrice = parsePriceToNumber(prodPrice);
    const enabledOpts = cfg.shippingOptions.filter((o) => o.enabled !== false);
    const activeOpt = cfg.shippingEnabled ? enabledOpts[0] ?? null : null;
    const customIntro = activeTemplateOrderButton.waMessageTemplate?.trim()
      ? formatOrderButtonWaMessage(activeTemplateOrderButton, {
          product: prodTitle,
          price: prodPrice,
          storeName,
          qty: 1,
        })
      : checkout.whatsappIntro;

    const msg = buildWhatsappOrderMessage({
      storeName,
      intro: customIntro,
      formatOptions: checkout.whatsappFormat,
      items: [{ title: prodTitle, priceText: prodPrice, unitPrice, qty: 1 }],
      orderGroups: [
        {
          orderButtonId: activeTemplateOrderButton.id,
          label: activeTemplateOrderButton.label,
          pricingMode: cfg.pricingMode,
          unitLabel: cfg.unitLabel,
          items: [{ title: prodTitle, priceText: prodPrice, unitPrice, qty: 1 }],
          ...(activeOpt
            ? {
                shippingOptionNumber: 1,
                shippingOptionLabel: activeOpt.label,
                arrivalTimeLabel: activeOpt.askArrivalTime
                  ? activeOpt.arrivalTimeLabel || 'Waktu'
                  : undefined,
                arrivalTime: activeOpt.askArrivalTime ? '18:30 WIB' : undefined,
                guestCountLabel: activeOpt.askGuestCount
                  ? activeOpt.guestCountLabel || 'Jumlah Orang'
                  : undefined,
                guestCount: activeOpt.askGuestCount ? '4 orang' : undefined,
              }
            : {}),
        },
      ],
      customer:
        checkout.askCustomerInfo !== false
          ? {
              customFields: customerFields.map((f) => ({
                label: f.label,
                value: f.placeholder?.replace(/^Contoh:\s*/i, '') || `Contoh ${f.label}`,
              })),
            }
          : undefined,
    });

    return {
      phone,
      recipientLabel: targetWa.label,
      badge: `${activeTemplateOrderButton.label} (Pop-Up Pesanan) · ${prodTitle}`,
      message: msg,
      url: buildWaMeUrl(phone, msg),
    };
  }, [
    checkout,
    waCenter.businessName,
    waCenter.mainPhone,
    project.title,
    effectiveTemplateProduct,
    checkoutEffectivePhone,
    primaryWaContact.name,
    effectiveTemplateOrderBtnId,
    activeTemplateOrderButton,
    activeCategoryMeta.label,
    checkoutPreviewWaMessage,
    sampleItems,
    customerFields,
  ]);

  const applyFormatToOrderTypeTemplate = (action: WhatsappFormatAction) => {
    if (!activeTemplateOrderButton) return;
    const currentText = activeTemplateOrderButton.waMessageTemplate ?? '';
    const el = orderTypeTemplateTextareaRef.current;
    const start = el ? el.selectionStart : currentText.length;
    const end = el ? el.selectionEnd : currentText.length;
    const { nextText, nextCursor } = applyWhatsappFormat(currentText, start, end, action);
    handleUpdateOrderButton(activeTemplateOrderButton.id, { waMessageTemplate: nextText });
    window.requestAnimationFrame(() => {
      if (orderTypeTemplateTextareaRef.current) {
        orderTypeTemplateTextareaRef.current.focus();
        orderTypeTemplateTextareaRef.current.setSelectionRange(nextCursor, nextCursor);
      }
    });
  };

  const insertSnippetIntoOrderTypeTemplate = (snippet: string) => {
    if (!activeTemplateOrderButton) return;
    const currentText = activeTemplateOrderButton.waMessageTemplate ?? '';
    const el = orderTypeTemplateTextareaRef.current;
    const start = el ? el.selectionStart : currentText.length;
    const end = el ? el.selectionEnd : currentText.length;
    const before = currentText.slice(0, start);
    const after = currentText.slice(end);
    const nextText = `${before}${snippet}${after}`;
    const nextCursor = before.length + snippet.length;
    handleUpdateOrderButton(activeTemplateOrderButton.id, { waMessageTemplate: nextText });
    window.requestAnimationFrame(() => {
      if (orderTypeTemplateTextareaRef.current) {
        orderTypeTemplateTextareaRef.current.focus();
        orderTypeTemplateTextareaRef.current.setSelectionRange(nextCursor, nextCursor);
      }
    });
  };

  // --- Tampilan Wa Pesanan: Simulasi Semua Produk ke WA (Satu-satu & Gabungan) ---
  const effectiveWaSimSingleItem = useMemo(() => {
    if (waSimSingleItemKey) {
      const found = orderableItems.find((it) => it.key === waSimSingleItemKey);
      if (found) return found;
    }
    return orderableItems[0] ?? null;
  }, [waSimSingleItemKey, orderableItems]);

  const effectiveWaSimCombinedKeys = useMemo(() => {
    const explicitEntries = Object.entries(waSimCombinedSelectedKeys);
    if (explicitEntries.length > 0) {
      return orderableItems
        .filter((it) => Boolean(waSimCombinedSelectedKeys[it.key]))
        .map((it) => it.key);
    }
    // Default: pick up to 3 items (preferring diverse Tipe Order)
    const picked: string[] = [];
    const seenTypes = new Set<string>();
    for (const item of orderableItems) {
      const btn = resolveItemOrderButton(checkout, item.key, item.blockOrderButtonId);
      const typeId = btn?.id || 'default';
      if (!seenTypes.has(typeId) && picked.length < 4) {
        seenTypes.add(typeId);
        picked.push(item.key);
      }
    }
    for (const item of orderableItems) {
      if (picked.length >= Math.min(3, orderableItems.length)) break;
      if (!picked.includes(item.key)) picked.push(item.key);
    }
    return picked;
  }, [waSimCombinedSelectedKeys, orderableItems, checkout]);

  const waSimResult = useMemo(() => {
    const storeName = checkout.storeName?.trim() || waCenter.businessName || project.title;

    if (waSimMode === 'single') {
      const item = effectiveWaSimSingleItem;
      if (!item) {
        return {
          routes: [
            {
              phone: normalizeWhatsappNumber(checkoutEffectivePhone),
              recipientLabel: primaryWaContact.name || 'Admin Utama',
              badge: `Simulasi WA · ${activeCategoryMeta.label}`,
              itemCount: 0,
              orderTypeLabels: [] as string[],
              message:
                'Belum ada produk di kanvas. Tambahkan Katalog Menu atau Kartu Produk di Editor untuk mensimulasikan pesan WA.',
              url: buildWaMeUrl(checkoutEffectivePhone),
            },
          ],
        };
      }

      const resolvedBtn =
        resolveItemOrderButton(checkout, item.key, item.blockOrderButtonId) ??
        primaryOrderButton ??
        orderButtons[0];
      const resolvedWa = resolveItemWaContact(checkout, item.key, waCenter.mainPhone);
      const phone = normalizeWhatsappNumber(resolvedWa.phone || checkoutEffectivePhone);
      const qty = Math.max(1, waSimQtyMap[item.key] ?? 1);
      const note = (waSimNoteMap[item.key] ?? '').trim();
      const unitPrice = parsePriceToNumber(item.price || '');
      const isDirect = resolvedBtn?.destination === 'direct_wa';

      let message = '';
      if (resolvedBtn && isDirect) {
        message = formatOrderButtonWaMessage(resolvedBtn, {
          product: item.title,
          price: item.price || (unitPrice > 0 ? formatRupiah(unitPrice) : 'Konfirmasi Admin'),
          storeName,
          qty,
          note: note || undefined,
        });
        if (qty > 1 && !/\{qty\}|\{jumlah\}|\{\{jumlah\}\}/i.test(resolvedBtn.waMessageTemplate || '')) {
          message = `${message}\nJumlah: ${qty}`;
        }
        if (note && !/\{catatan\}|\{\{catatan\}\}/i.test(resolvedBtn.waMessageTemplate || '')) {
          message = `${message}\nCatatan: ${note}`;
        }
      } else {
        const btn = resolvedBtn ?? {
          id: 'default',
          orderTypeKey: 'default',
          label: 'Pesanan',
          enabled: true,
          destination: 'loop_pesanan' as const,
        };
        const cfg = resolveOrderTypeCheckoutConfig(checkout, btn);
        const enabledOpts = cfg.shippingOptions.filter((o) => o.enabled !== false);
        const rawIdx = previewShipIdxByType[btn.id] ?? previewShipIdx;
        const safeIdx = Math.min(rawIdx, Math.max(0, enabledOpts.length - 1));
        const activeOpt = cfg.shippingEnabled ? enabledOpts[safeIdx] ?? null : null;
        const activeChecks = activeOpt ? resolveShippingOptionChecklistItems(activeOpt) : [];
        const activeNotes = activeOpt
          ? resolveShippingOptionNotes(activeOpt)
              .map((n) => ({
                ...n,
                items: n.items.map((x) => x.trim()).filter(Boolean),
              }))
              .filter((n) => n.items.length > 0)
          : [];
        const customIntro = btn.waMessageTemplate?.trim()
          ? formatOrderButtonWaMessage(btn, {
              product: item.title,
              price: item.price || (unitPrice > 0 ? formatRupiah(unitPrice) : 'Konfirmasi Admin'),
              storeName,
              qty,
              note: note || undefined,
            })
          : checkout.whatsappIntro;

        message = buildWhatsappOrderMessage({
          storeName,
          intro: customIntro,
          formatOptions: checkout.whatsappFormat,
          items: [
            {
              title: item.title,
              priceText: item.price || (unitPrice > 0 ? formatRupiah(unitPrice) : ''),
              unitPrice,
              qty,
              itemNote: note || undefined,
            },
          ],
          orderGroups: [
            {
              orderButtonId: btn.id,
              label: btn.label,
              pricingMode: cfg.pricingMode,
              unitLabel: cfg.unitLabel,
              items: [
                {
                  title: item.title,
                  priceText: item.price || (unitPrice > 0 ? formatRupiah(unitPrice) : ''),
                  unitPrice,
                  qty,
                  itemNote: note || undefined,
                },
              ],
              ...(activeOpt
                ? {
                    shippingOptionNumber: safeIdx + 1,
                    shippingOptionLabel: activeOpt.label,
                    arrivalTimeLabel: activeOpt.askArrivalTime
                      ? activeOpt.arrivalTimeLabel || 'Waktu'
                      : undefined,
                    arrivalTime: activeOpt.askArrivalTime ? '18:30 WIB' : undefined,
                    guestCountLabel: activeOpt.askGuestCount
                      ? activeOpt.guestCountLabel || 'Jumlah Orang'
                      : undefined,
                    guestCount: activeOpt.askGuestCount ? '4 orang' : undefined,
                    checklistCheckedItems:
                      activeOpt.checklistEnabled && activeChecks.length > 0
                        ? activeChecks
                        : undefined,
                    shippingNotes: activeNotes,
                  }
                : {}),
            },
          ],
          customer:
            checkout.askCustomerInfo !== false
              ? {
                  customFields: customerFields.map((f) => ({
                    label: f.label,
                    value: f.placeholder?.replace(/^Contoh:\s*/i, '') || `Contoh ${f.label}`,
                  })),
                }
              : undefined,
        });
      }

      return {
        routes: [
          {
            phone,
            recipientLabel: resolvedWa.label || primaryWaContact.name || 'Admin Utama',
            badge: `Satu-satu · ${item.title} (${resolvedBtn?.label || 'Pesanan'})`,
            itemCount: qty,
            orderTypeLabels: [resolvedBtn?.label || 'Pesanan'],
            message,
            url: buildWaMeUrl(phone, message),
          },
        ],
      };
    }

    // Combined mode: group selected products by WA recipient phone, then by Tipe Order
    const selectedItems = orderableItems.filter((it) =>
      effectiveWaSimCombinedKeys.includes(it.key)
    );
    if (selectedItems.length === 0) {
      return {
        routes: [
          {
            phone: normalizeWhatsappNumber(checkoutEffectivePhone),
            recipientLabel: primaryWaContact.name || 'Admin Utama',
            badge: 'Simulasi Gabungan · Pilih produk di kiri',
            itemCount: 0,
            orderTypeLabels: [] as string[],
            message:
              'Centang minimal 1 produk di daftar sebelah kiri untuk melihat simulasi pesan WA gabungan.',
            url: buildWaMeUrl(checkoutEffectivePhone),
          },
        ],
      };
    }

    const byPhone = new Map<
      string,
      {
        phone: string;
        recipientLabel: string;
        items: typeof selectedItems;
      }
    >();

    for (const item of selectedItems) {
      const resolvedWa = resolveItemWaContact(checkout, item.key, waCenter.mainPhone);
      const phone = normalizeWhatsappNumber(resolvedWa.phone || checkoutEffectivePhone);
      const existing = byPhone.get(phone);
      if (existing) {
        existing.items.push(item);
      } else {
        byPhone.set(phone, {
          phone,
          recipientLabel: resolvedWa.label || primaryWaContact.name || 'Admin Utama',
          items: [item],
        });
      }
    }

    const routes = Array.from(byPhone.values()).map((bucket) => {
      const byBtnId = new Map<
        string,
        {
          btn: OrderCanvasButton;
          items: typeof selectedItems;
        }
      >();

      for (const item of bucket.items) {
        const resolvedBtn =
          resolveItemOrderButton(checkout, item.key, item.blockOrderButtonId) ??
          primaryOrderButton ??
          orderButtons[0] ?? {
            id: 'default',
            orderTypeKey: 'default',
            label: 'Pesanan',
            enabled: true,
            destination: 'loop_pesanan' as const,
          };
        const grp = byBtnId.get(resolvedBtn.id);
        if (grp) {
          grp.items.push(item);
        } else {
          byBtnId.set(resolvedBtn.id, { btn: resolvedBtn, items: [item] });
        }
      }

      // Follow resolvedCheckoutCardOrder first, then append any remaining order types (e.g. direct_wa)
      const orderedEntries: Array<{ btn: OrderCanvasButton; items: typeof selectedItems }> = [];
      const seenBtnIds = new Set<string>();
      for (const cardKey of resolvedCheckoutCardOrder) {
        const bId = parseOrderTypeCardKey(cardKey);
        if (!bId) continue;
        const entry = byBtnId.get(bId);
        if (entry) {
          seenBtnIds.add(bId);
          orderedEntries.push(entry);
        }
      }
      for (const [bId, entry] of byBtnId.entries()) {
        if (!seenBtnIds.has(bId)) orderedEntries.push(entry);
      }

      const orderGroups: CheckoutWhatsappOrderGroup[] = orderedEntries.map(({ btn, items }) => {
        const cfg = resolveOrderTypeCheckoutConfig(checkout, btn);
        const enabledOpts = cfg.shippingOptions.filter((o) => o.enabled !== false);
        const rawIdx = previewShipIdxByType[btn.id] ?? previewShipIdx;
        const safeIdx = Math.min(rawIdx, Math.max(0, enabledOpts.length - 1));
        const activeOpt = cfg.shippingEnabled ? enabledOpts[safeIdx] ?? null : null;
        const activeChecks = activeOpt ? resolveShippingOptionChecklistItems(activeOpt) : [];
        const activeNotes = activeOpt
          ? resolveShippingOptionNotes(activeOpt)
              .map((n) => ({
                ...n,
                items: n.items.map((x) => x.trim()).filter(Boolean),
              }))
              .filter((n) => n.items.length > 0)
          : [];

        return {
          orderButtonId: btn.id,
          label: btn.label,
          pricingMode: cfg.pricingMode,
          unitLabel: cfg.unitLabel,
          items: items.map((it) => {
            const unitPrice = parsePriceToNumber(it.price || '');
            const qty = Math.max(1, waSimQtyMap[it.key] ?? 1);
            const note = (waSimNoteMap[it.key] ?? '').trim();
            return {
              title: it.title,
              priceText: it.price || (unitPrice > 0 ? formatRupiah(unitPrice) : ''),
              unitPrice,
              qty,
              itemNote: note || undefined,
            };
          }),
          ...(activeOpt
            ? {
                shippingOptionNumber: safeIdx + 1,
                shippingOptionLabel: activeOpt.label,
                arrivalTimeLabel: activeOpt.askArrivalTime
                  ? activeOpt.arrivalTimeLabel || 'Waktu'
                  : undefined,
                arrivalTime: activeOpt.askArrivalTime ? '18:30 WIB' : undefined,
                guestCountLabel: activeOpt.askGuestCount
                  ? activeOpt.guestCountLabel || 'Jumlah Orang'
                  : undefined,
                guestCount: activeOpt.askGuestCount ? '4 orang' : undefined,
                checklistCheckedItems:
                  activeOpt.checklistEnabled && activeChecks.length > 0
                    ? activeChecks
                    : undefined,
                shippingNotes: activeNotes,
              }
            : {}),
        };
      });

      const flatItems = bucket.items.map((it) => {
        const unitPrice = parsePriceToNumber(it.price || '');
        const qty = Math.max(1, waSimQtyMap[it.key] ?? 1);
        return {
          title: it.title,
          priceText: it.price || (unitPrice > 0 ? formatRupiah(unitPrice) : ''),
          unitPrice,
          qty,
        };
      });

      let combinedIntro = checkout.whatsappIntro;
      if (orderedEntries.length === 1 && orderedEntries[0].btn.waMessageTemplate?.trim()) {
        const singleBtn = orderedEntries[0].btn;
        const firstIt = orderedEntries[0].items[0];
        combinedIntro = formatOrderButtonWaMessage(singleBtn, {
          product: firstIt?.title,
          price: firstIt?.price,
          storeName,
          qty: flatItems.reduce((s, it) => s + it.qty, 0),
        });
      }

      const message = buildWhatsappOrderMessage({
        storeName,
        intro: combinedIntro,
        formatOptions: checkout.whatsappFormat,
        items: flatItems,
        orderGroups,
        customer:
          checkout.askCustomerInfo !== false
            ? {
                customFields: customerFields.map((f) => ({
                  label: f.label,
                  value: f.placeholder?.replace(/^Contoh:\s*/i, '') || `Contoh ${f.label}`,
                })),
              }
            : undefined,
      });

      const totalQty = flatItems.reduce((s, it) => s + it.qty, 0);
      const typeLabels = orderedEntries.map((e) => e.btn.label);
      return {
        phone: bucket.phone,
        recipientLabel: bucket.recipientLabel,
        badge: `Gabungan · ${bucket.items.length} produk (${typeLabels.join(' + ')})`,
        itemCount: totalQty,
        orderTypeLabels: typeLabels,
        message,
        url: buildWaMeUrl(bucket.phone, message),
      };
    });

    return { routes };
  }, [
    checkout,
    waCenter.businessName,
    waCenter.mainPhone,
    project.title,
    waSimMode,
    effectiveWaSimSingleItem,
    checkoutEffectivePhone,
    primaryWaContact.name,
    activeCategoryMeta.label,
    primaryOrderButton,
    orderButtons,
    waSimQtyMap,
    waSimNoteMap,
    previewShipIdxByType,
    previewShipIdx,
    customerFields,
    orderableItems,
    effectiveWaSimCombinedKeys,
    resolvedCheckoutCardOrder,
  ]);

  const activeWaSimRoute = useMemo(() => {
    if (waSimActiveRoutePhone) {
      const found = waSimResult.routes.find((r) => r.phone === waSimActiveRoutePhone);
      if (found) return found;
    }
    return waSimResult.routes[0];
  }, [waSimActiveRoutePhone, waSimResult.routes]);

  const handleCopyWaMessage = async (msg: string) => {
    const ok = await copyTextToClipboard(msg);
    if (ok) {
      setCopiedWaPreview(true);
      window.setTimeout(() => setCopiedWaPreview(false), 1800);
    }
  };

  const handleTabSwitch = (next: WaCheckoutHubTab, targetSubTab?: HubSubTab) => {
    const canonical = normalizeHubTab(next);
    setActiveTab(canonical);
    if (next === 'item_tipe') {
      setJalurSubTab('tombol');
    }
    if (canonical === 'terhubung') {
      const nextSub: HubSubTab =
        targetSubTab ?? (next === 'template_wa' ? 'format' : subTab || 'format');
      setSubTab(nextSub);
      setPreviewMode(previewModeForTab(canonical, nextSub));
    } else {
      setPreviewMode(previewModeForTab(canonical));
    }
  };

  // Helpers to manage per-Tipe-Order shipping options cleanly
  const updateOrderTypeShippingNotes = (
    orderButtonId: string,
    currentOptions: CatalogShippingOptionConfig[],
    optIdx: number,
    nextNotes: ShippingNoteGroup[]
  ) => {
    const first = nextNotes[0];
    const nextList = currentOptions.map((o, i) =>
      i === optIdx
        ? {
            ...o,
            notes: nextNotes,
            noteTitle: first ? first.title : '',
            noteText: first ? first.items.map((x) => x.trim()).filter(Boolean).join('\n') : '',
          }
        : o
    );
    updateOrderTypeCheckoutConfig(orderButtonId, { shippingOptions: nextList });
  };

  const handleAddOrderTypeShippingOption = (
    orderButtonId: string,
    currentOptions: CatalogShippingOptionConfig[]
  ) => {
    const newOpt: CatalogShippingOptionConfig = {
      id: makeLocalId('opsi'),
      enabled: true,
      label: `Pilihan Layanan ${currentOptions.length + 1}`,
      askArrivalTime: false,
      arrivalTimeLabel: 'Waktu',
      arrivalTimePlaceholder: 'Contoh: 18:00 WIB',
      askGuestCount: false,
      guestCountLabel: 'Jumlah Orang',
      guestCountPlaceholder: 'Contoh: 2 orang',
      checklistEnabled: false,
      checklistItems: [],
      checklistText: '',
      noteTitle: '',
      noteText: '',
      notes: [],
    };
    const nextList = [...currentOptions, newOpt];
    updateOrderTypeCheckoutConfig(orderButtonId, {
      shippingOptions: nextList,
    });
    const enabledCount = nextList.filter((o) => o.enabled !== false).length;
    setPreviewShipIdxByType((prev) => ({
      ...prev,
      [orderButtonId]: Math.max(0, enabledCount - 1),
    }));
  };

  const handleMoveOrderTypeShippingOption = (
    orderButtonId: string,
    currentOptions: CatalogShippingOptionConfig[],
    optIdx: number,
    direction: -1 | 1
  ) => {
    const targetIdx = optIdx + direction;
    if (targetIdx < 0 || targetIdx >= currentOptions.length) return;
    const next = [...currentOptions];
    const [moved] = next.splice(optIdx, 1);
    next.splice(targetIdx, 0, moved);
    updateOrderTypeCheckoutConfig(orderButtonId, { shippingOptions: next });
    const nextEnabledIdx = next
      .filter((o) => o.enabled !== false)
      .findIndex((o) => o.id === moved.id);
    if (nextEnabledIdx >= 0) {
      setPreviewShipIdxByType((prev) => ({
        ...prev,
        [orderButtonId]: nextEnabledIdx,
      }));
    }
  };

  const handleDeleteOrderTypeShippingOption = (
    orderButtonId: string,
    currentOptions: CatalogShippingOptionConfig[],
    optIdx: number
  ) => {
    const next = currentOptions.filter((_, i) => i !== optIdx);
    updateOrderTypeCheckoutConfig(orderButtonId, { shippingOptions: next });
    setConfirmDeleteShipOptKey(null);
    setPreviewShipIdxByType((prev) => ({
      ...prev,
      [orderButtonId]: Math.min(prev[orderButtonId] ?? 0, Math.max(0, next.length - 1)),
    }));
  };

  const activeWebTemplate = useMemo(
    () =>
      webTemplates.find((tpl) => tpl.id === selectedWebTemplateId) ??
      webTemplates[0] ??
      null,
    [webTemplates, selectedWebTemplateId]
  );

  const showQuickSyncNotice = (msg: string) => {
    setSyncNotice(msg);
    window.setTimeout(() => setSyncNotice(null), 3500);
  };

  const isMobileShell = isCompactViewport || merchantViewMode === 'mobile';

  const activeMobileGroup: MobileNavGroup =
    activeTab === 'dashboard' || activeTab === 'usaha' || activeTab === 'template_web'
      ? 'beranda'
      : activeTab === 'produk' || activeTab === 'catatan_stok'
      ? 'produk'
      : activeTab === 'jalur' || activeTab === 'kapsul'
      ? 'order'
      : activeTab === 'checkout'
      ? 'checkout'
      : 'pesan_wa';

  const openWaAdminPanel = () => {
    setMobileBerandaPanel('wa');
    handleTabSwitch('usaha');
  };

  const handleMobileGroupSelect = (group: MobileNavGroup) => {
    if (group === 'beranda') {
      if (activeTab !== 'dashboard' && activeTab !== 'usaha' && activeTab !== 'template_web') {
        handleTabSwitch('dashboard');
      }
      return;
    }
    if (group === 'produk') {
      if (activeTab !== 'produk' && activeTab !== 'catatan_stok') {
        handleTabSwitch('produk');
      }
      return;
    }
    if (group === 'order') {
      if (activeTab !== 'jalur' && activeTab !== 'kapsul') {
        handleTabSwitch('jalur');
      }
      return;
    }
    if (group === 'checkout') {
      handleTabSwitch('checkout');
      return;
    }
    handleTabSwitch('terhubung');
  };

  const mobileBuyerPreviewMode: LivePreviewMode =
    previewMode === 'bisnis' || previewMode === 'catatan_stok' ? 'produk' : previewMode;

  const mobilePreviewTitle =
    mobileBuyerPreviewMode === 'template_web'
      ? 'Template Web'
      : mobileBuyerPreviewMode === 'produk'
      ? 'Etalase Produk'
      : mobileBuyerPreviewMode === 'tombol'
      ? 'Tampilan Real Card'
      : mobileBuyerPreviewMode === 'capsule'
      ? 'Pop-Up Pesanan'
      : mobileBuyerPreviewMode === 'checkout'
      ? 'Checkout Pembeli'
      : 'Chat WhatsApp';

  const leftWorkspaceNode = (
    <>
            {syncNotice && (
              <div className="shrink-0 flex items-center gap-2 px-3 py-2 rounded-xl bg-[#ECFDF6] border border-[#00C98A]/40 text-[#17243D] text-[11px] font-medium">
                <Check className="w-3.5 h-3.5 text-[#00A873] shrink-0" />
                <span>{syncNotice}</span>
              </div>
            )}

            {/* Sub-tab terpadu Pesan & Simulasi WA: Format Pesan | Simulasi Produk | Titik WA Kanvas | Tautan WA */}
            {activeTab === 'terhubung' && (
              <div className="shrink-0 bg-white rounded-2xl border border-[#C5DCDC] shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] p-1 flex items-center gap-1 overflow-x-auto no-scrollbar">
                <button
                  type="button"
                  onClick={() => {
                    setSubTab('format');
                    setPreviewMode('template_wa');
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    subTab === 'format'
                      ? 'bg-[#1F9D97] text-white shadow-[0_2px_4px_-1px_rgba(31,29,72,0.12)]'
                      : 'bg-transparent text-[#1F1D48]/75 hover:bg-[#DCEAEA]/60 hover:text-[#1F1D48]'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5 shrink-0" />
                  <span>Format Pesan</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSubTab('simulasi');
                    setPreviewMode('wa');
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    subTab === 'simulasi'
                      ? 'bg-[#1F9D97] text-white shadow-[0_2px_4px_-1px_rgba(31,29,72,0.12)]'
                      : 'bg-transparent text-[#1F1D48]/75 hover:bg-[#DCEAEA]/60 hover:text-[#1F1D48]'
                  }`}
                >
                  <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>Simulasi Produk ({orderableItems.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSubTab('pengaturan');
                    setPreviewMode('wa');
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    subTab === 'pengaturan'
                      ? 'bg-[#1F9D97] text-white shadow-[0_2px_4px_-1px_rgba(31,29,72,0.12)]'
                      : 'bg-transparent text-[#1F1D48]/75 hover:bg-[#DCEAEA]/60 hover:text-[#1F1D48]'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5 shrink-0" />
                  <span>Titik WA Kanvas ({allWaEntries.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSubTab('tautan');
                    setPreviewMode('wa');
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    subTab === 'tautan'
                      ? 'bg-[#1F9D97] text-white shadow-[0_2px_4px_-1px_rgba(31,29,72,0.12)]'
                      : 'bg-transparent text-[#1F1D48]/75 hover:bg-[#DCEAEA]/60 hover:text-[#1F1D48]'
                  }`}
                >
                  <Link2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Tautan WA ({scopedLinks.length})</span>
                </button>
              </div>
            )}

            {activeTab === 'usaha' ? (
              <section className="flex flex-col lg:flex-1 min-h-0 overflow-hidden">
                {/* Header Profil Usaha — Ringkas di atas kanvas Soft Aqua (#EFF6F6) */}
                <div className="px-0.5 pb-3 shrink-0">
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-8 h-8 rounded-xl bg-white border border-[#C5DCDC] shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] text-[#1F9D97] flex items-center justify-center shrink-0">
                        <Store className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <h2 className="text-[12.5px] font-bold text-[#1F1D48] tracking-[-0.01em] truncate leading-tight">
                          Profil Usaha
                        </h2>
                        <p
                          data-hub-guide="true"
                          className="text-[11px] text-[#5A7575] mt-0.5 truncate"
                        >
                          Pilih toko &amp; jenis jualanmu biar alur order langsung pas.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowBusinessGuideModal(true)}
                      className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-white border border-[#C5DCDC] shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] hover:border-[#1F9D97] hover:bg-[#E4F7F6] text-[12px] font-semibold text-[#1F1D48] hover:text-[#1F9D97] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-[#1F9D97]" />
                      <span>Panduan Usaha</span>
                    </button>
                  </div>
                </div>

                {/* Daftar Kartu Mandiri 2 Kolom (Kiri & Kanan Scroll Independen) di Atas Kanvas (#DCEAEA) */}
                {trackNotice && (
                  <div className="mb-3 shrink-0 flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-white border border-[#1F9D97]/40 shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] text-[#1F1D48] text-[12px] font-semibold">
                    <Check className="w-3.5 h-3.5 text-[#1F9D97] shrink-0" />
                    <span>{trackNotice}</span>
                  </div>
                )}

                <div className="flex-1 min-h-0 overflow-y-auto md:overflow-hidden grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {/* Kolom Kiri — Scroll Independen */}
                  <div className="min-w-0 md:h-full md:overflow-y-auto overscroll-contain pr-1 pb-2 space-y-3.5">
                    {/* 1. Toko Aktif */}
                    <div className="rounded-2xl border border-[#C5DCDC] bg-white shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] p-4 space-y-2.5">
                      <label
                        htmlFor="order-center-select-business"
                        className="flex items-center gap-1.5 text-[12px] font-bold text-[#1F1D48]"
                      >
                        <span className="w-4.5 h-4.5 rounded-full bg-[#1F9D97] text-white text-[9.5px] font-bold inline-flex items-center justify-center shrink-0 tabular-nums">
                          1
                        </span>
                        <span>Toko Aktif</span>
                      </label>
                      {projects.length > 0 && onSelectProject ? (
                        <select
                          id="order-center-select-business"
                          value={activeProjectId}
                          onChange={(e) => {
                            if (e.target.value && e.target.value !== activeProjectId) {
                              onSelectProject(e.target.value);
                            }
                          }}
                          className="w-full h-9 px-3 rounded-xl border border-[#C5DCDC] bg-[#F4FAFA] focus:bg-white text-[12px] font-semibold text-[#1F1D48] focus:outline-none focus:border-[#1F9D97] cursor-pointer"
                        >
                          {projects.map((rec) => (
                            <option key={rec.id} value={rec.id}>
                              {rec.project.title || 'Toko Kamu'}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <div className="w-full h-9 px-3 flex items-center rounded-xl border border-[#C5DCDC] bg-[#F4FAFA] text-[12px] font-semibold text-[#1F1D48] truncate">
                          {project.title || 'Toko Kamu'}
                        </div>
                      )}
                      <p data-hub-guide="true" className="text-[11px] text-[#5A7575] leading-snug">
                        Produk, nomor WA, dan format pesan otomatis ngikut toko yang lagi dipilih.
                      </p>
                    </div>

                    {/* A. 3. Titik Lokasi Toko */}
                    <StoreLocationPickerCard
                      businessCategory={activeCategory}
                      storeName={checkout.storeName?.trim() || project.title}
                      value={checkout.storeLocation}
                      onChange={(nextLoc) => updateCheckout({ storeLocation: nextLoc })}
                    />

                    {/* C. Estimasi Ongkir per Layanan */}
                    {checkout.storeLocation?.shippingEstimatorEnabled !== false && (
                      <ShippingServiceEstimatesCard
                        businessCategory={activeCategory}
                        storeLocation={checkout.storeLocation}
                        courierConfig={profileCourierConfig}
                        accentColor={checkout.checkoutAccentColor || '#1F9D97'}
                        shippingState={profileShippingState}
                        onSelectService={handleSelectProfileService}
                        onOpenCourierSettings={() => handleTabSwitch('checkout')}
                      />
                    )}

                    {/* D2. Setting Kurir Toko */}
                    <StoreCourierCard
                      businessCategory={activeCategory}
                      storeName={checkout.storeName?.trim() || project.title}
                      storeLocation={checkout.storeLocation}
                      buyerSelection={profileShippingState.selection}
                      onUpdateStoreLocation={(nextLoc) => updateCheckout({ storeLocation: nextLoc })}
                    />

                    {/* E. Lihat Rute di Maps */}
                    <ViewRouteMapsCard
                      businessCategory={activeCategory}
                      storeLocation={checkout.storeLocation}
                      buyerSelection={profileShippingState.selection}
                    />
                  </div>

                  {/* Kolom Kanan — Scroll Independen */}
                  <div className="min-w-0 md:h-full md:overflow-y-auto overscroll-contain pr-1 pb-2 space-y-3.5">
                    {/* 2. Kategori Usaha */}
                    <div className="rounded-2xl border border-[#C5DCDC] bg-white shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] p-4 space-y-2.5">
                      <label
                        htmlFor="order-center-select-category"
                        className="flex items-center gap-1.5 text-[12px] font-bold text-[#1F1D48]"
                      >
                        <span className="w-4.5 h-4.5 rounded-full bg-[#1F9D97] text-white text-[9.5px] font-bold inline-flex items-center justify-center shrink-0 tabular-nums">
                          2
                        </span>
                        <span>Jenis Usaha</span>
                      </label>
                      <select
                        id="order-center-select-category"
                        value={activeCategory}
                        onChange={(e) =>
                          handleSelectBusinessCategory(e.target.value as BusinessCategoryId)
                        }
                        className="w-full h-9 px-3 rounded-xl border border-[#C5DCDC] bg-[#F4FAFA] focus:bg-white text-[12px] font-semibold text-[#1F1D48] focus:outline-none focus:border-[#1F9D97] cursor-pointer"
                      >
                        {BUSINESS_CATEGORIES.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.label}
                          </option>
                        ))}
                      </select>
                      <p
                        data-hub-guide="true"
                        className="text-[11px] text-[#5A7575] truncate leading-snug"
                      >
                        {activeCategoryMeta.suitableFor}
                      </p>
                    </div>

                    {/* B. 4. Cek Estimasi Ongkir */}
                    <CustomerShippingLocationCard
                      businessCategory={activeCategory}
                      storeLocation={checkout.storeLocation}
                      courierConfig={profileCourierConfig}
                      accentColor={checkout.checkoutAccentColor || '#1F9D97'}
                      enabled={checkout.storeLocation?.shippingEstimatorEnabled !== false}
                      onToggleEnabled={(nextEnabled) =>
                        updateCheckout({
                          storeLocation: {
                            ...(checkout.storeLocation || {}),
                            shippingEstimatorEnabled: nextEnabled,
                          },
                        })
                      }
                      shippingState={profileShippingState}
                      onShippingStateChange={setProfileShippingState}
                    />

                    {/* D. Kurir Lokal */}
                    <LocalCourierCard
                      businessCategory={activeCategory}
                      storeName={checkout.storeName?.trim() || project.title}
                      storeLocation={checkout.storeLocation}
                      buyerSelection={profileShippingState.selection}
                      onUpdateStoreLocation={(nextLoc) => updateCheckout({ storeLocation: nextLoc })}
                    />

                    {/* F. Cek Harga Ongkir — Klik Gojek, Grab, atau Maxim */}
                    <OjolRateCheckCard
                      businessCategory={activeCategory}
                      storeName={checkout.storeName?.trim() || project.title}
                      storeLocation={checkout.storeLocation}
                      buyerSelection={profileShippingState.selection}
                    />
                  </div>
                </div>
              </section>
            ) : activeTab === 'template_web' ? (
              <TemplateWebHubLeft
                templates={webTemplates}
                loading={webTemplatesLoading}
                selectedTemplateId={activeWebTemplate?.id ?? ''}
                onSelectTemplate={(id) => setSelectedWebTemplateId(id)}
                canEditCanvas={canEditCanvas}
                canCreateProject={canCreateProject}
                onApplyTemplate={(tpl) => {
                  onApplyWebTemplate?.(tpl);
                  showQuickSyncNotice(`Template Web "${tpl.name}" diterapkan ke usaha aktif.`);
                }}
                onCreateProjectFromTemplate={onCreateProjectFromWebTemplate}
                onOpenSaveTemplate={onOpenSaveWebTemplate}
                onRefreshTemplates={onRefreshWebTemplates}
              />
            ) : activeTab === 'produk' ? (
              <CanvasProductsHubLeft
                project={project}
                selectedProductKey={selectedEditProductKey}
                onSelectProductKey={(key) => setSelectedEditProductKey(key)}
                onUpdateProject={onUpdateProject}
                onJumpToBlock={onJumpToBlock}
                onSaveProject={onSaveProject}
                isSavingProject={isSavingProject}
                onNotify={showQuickSyncNotice}
                onOpenOrderTypesTab={() => {
                  setJalurSubTab('tipe');
                  handleTabSwitch('jalur');
                }}
                onOpenWaContactsTab={openWaAdminPanel}
                onOpenOrderHubTab={(tab) => {
                  if (tab === 'jalur') setJalurSubTab('tipe');
                  handleTabSwitch(tab);
                }}
              />
            ) : activeTab === 'catatan_stok' ? (
              /* TAB: CATATAN & STOK — Profil Usaha Floating Card Style */
              <section className="flex flex-col lg:flex-1 min-h-0 overflow-hidden gap-3">
                <div className="px-1 pt-0.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-xl bg-white border border-[#C5DCDC] shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] text-[#1F9D97] flex items-center justify-center shrink-0">
                      <StickyNote className="w-4 h-4" />
                    </span>
                    <h2 className="text-[12.5px] font-bold text-[#1F1D48] truncate">
                      Catatan &amp; Stok
                    </h2>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-white border border-[#C5DCDC] text-[11px] font-semibold text-[#1F9D97] tabular-nums">
                    {catatanStokGroups.length} grup · {orderableItems.length} produk
                  </span>
                </div>

                <div className="bg-white rounded-2xl border border-[#C5DCDC] shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] flex flex-col lg:flex-1 min-h-0 overflow-hidden">

                {orderableItems.length > 0 && (
                  <div className="px-3.5 py-2 bg-[#F8FBFE] border-b border-[#EEF3F8] flex flex-wrap items-center gap-2 shrink-0">
                    <div className="relative flex-1 min-w-[160px]">
                      <Search className="w-3.5 h-3.5 text-[#8FA4BF] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={catatanStokSearchQuery}
                        onChange={(e) => setCatatanStokSearchQuery(e.target.value)}
                        placeholder="Cari grup, produk, atau catatan..."
                        className="w-full h-7 pl-8 pr-2.5 rounded-md border border-[#DCE5EF] bg-white text-[11px] text-[#17243D] placeholder:text-[#8FA4BF] outline-none focus:border-[#00C98A]"
                      />
                    </div>
                    {catatanStokGroups.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          const allExpanded = catatanStokGroups.every((g) =>
                            Boolean(expandedCatatanStokGroups[g.groupId])
                          );
                          if (allExpanded) {
                            setExpandedCatatanStokGroups({});
                          } else {
                            const next: Record<string, boolean> = {};
                            catatanStokGroups.forEach((g) => {
                              next[g.groupId] = true;
                            });
                            setExpandedCatatanStokGroups(next);
                          }
                        }}
                        className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md border border-[#DCE5EF] bg-white hover:bg-[#F8FBFE] text-[11px] font-semibold text-[#17243D] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        <span>
                          {catatanStokGroups.every((g) =>
                            Boolean(expandedCatatanStokGroups[g.groupId])
                          )
                            ? 'Tutup Semua'
                            : 'Buka Semua'}
                        </span>
                      </button>
                    )}
                  </div>
                )}

                <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5">
                  {orderableItems.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FBFE] p-6 text-center space-y-1.5">
                      <StickyNote className="w-5 h-5 text-[#8FA4BF] mx-auto" />
                      <div className="text-[12px] font-bold text-[#17243D]">
                        Belum ada produk nih
                      </div>
                      <p className="text-[11px] text-[#8FA4BF] leading-relaxed">
                        Tambahkan Katalog Menu, Kartu Produk, atau Slider Produk di Editor agar grup &amp; item produk tampil di sini.
                      </p>
                    </div>
                  ) : catatanStokGroups.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FBFE] p-5 text-center text-[11.5px] text-[#5B708B]">
                      Tidak ada grup atau produk yang cocok dengan pencarian.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {catatanStokGroups.map((group) => {
                        const isExpanded =
                          Boolean(expandedCatatanStokGroups[group.groupId]) ||
                          catatanStokSearchQuery.trim().length > 0;
                        const isGroupFocused =
                          catatanStokFocus?.type === 'group' &&
                          catatanStokFocus.groupId === group.groupId;
                        const hasFocusedItemInGroup =
                          catatanStokFocus?.type === 'item' &&
                          catatanStokFocus.groupId === group.groupId;
                        const groupNotes = checkout.groupProductNotes?.[group.groupId] ?? [];
                        const groupAssignedStocks = (checkout.groupStockMap?.[group.groupId] ?? [])
                          .map((a) => ({
                            ...a,
                            type: stockTypes.find((st) => st.id === a.stockTypeId),
                          }))
                          .filter((x): x is ProductStockAssignment & { type: ProductStockTypeConfig } =>
                            Boolean(x.type)
                          );

                        return (
                          <div
                            key={group.groupId}
                            className={`rounded-xl border transition-colors overflow-hidden ${
                              isGroupFocused
                                ? 'border-[#00C98A] ring-1 ring-[#00C98A]/25 bg-white shadow-2xs'
                                : hasFocusedItemInGroup || isExpanded
                                ? 'border-[#00C98A]/50 bg-white shadow-2xs'
                                : 'border-[#DCE5EF] bg-white hover:border-[#BFD0E2]'
                            }`}
                          >
                            {/* Group Header */}
                            <div
                              className={`px-3 py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 transition-colors ${
                                isGroupFocused ? 'bg-[#ECFDF6]/45' : ''
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0 flex-1">
                                <button
                                  type="button"
                                  aria-expanded={isExpanded}
                                  aria-label={isExpanded ? 'Tutup grup' : 'Buka grup'}
                                  onClick={() => {
                                    const nextOpen = !expandedCatatanStokGroups[group.groupId];
                                    setExpandedCatatanStokGroups((prev) => ({
                                      ...prev,
                                      [group.groupId]: nextOpen,
                                    }));
                                    setCatatanStokFocus({
                                      type: 'group',
                                      groupId: group.groupId,
                                    });
                                  }}
                                  className={`w-5 h-5 rounded flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                                    isExpanded
                                      ? 'bg-[#00C98A] text-white'
                                      : 'bg-[#F0F5FA] text-[#51637D] hover:bg-[#E2EBF4]'
                                  }`}
                                >
                                  <ChevronDown
                                    className={`w-3 h-3 transition-transform duration-150 ${
                                      isExpanded ? 'rotate-0' : '-rotate-90'
                                    }`}
                                  />
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setExpandedCatatanStokGroups((prev) => ({
                                      ...prev,
                                      [group.groupId]: true,
                                    }));
                                    setCatatanStokFocus({
                                      type: 'group',
                                      groupId: group.groupId,
                                    });
                                  }}
                                  className="min-w-0 flex-1 text-left cursor-pointer"
                                >
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="text-[12px] font-bold text-[#17243D] truncate">
                                      {group.groupTitle}
                                    </span>
                                    <span className="px-1.5 py-0.5 rounded bg-[#F0F5FA] text-[9.5px] font-semibold text-[#5B708B] tabular-nums shrink-0">
                                      {group.allItems.length} produk
                                    </span>
                                    {groupAssignedStocks.map((st) => (
                                      <span
                                        key={`g-st-${group.groupId}-${st.stockTypeId}`}
                                        style={{
                                          backgroundColor: `${st.type.color}18`,
                                          color: st.type.color,
                                          borderColor: `${st.type.color}40`,
                                        }}
                                        className="px-1.5 py-0.5 rounded border text-[9.5px] font-bold whitespace-nowrap"
                                      >
                                        {st.type.label}
                                        {st.quantity?.trim() ? ` · ${st.quantity.trim()}` : ''}
                                      </span>
                                    ))}
                                  </div>
                                </button>
                              </div>

                              <button
                                type="button"
                                onClick={() => {
                                  setCatatanStokFocus({
                                    type: 'group',
                                    groupId: group.groupId,
                                  });
                                  handleAddGroupProductNote(group.groupId);
                                }}
                                className="inline-flex items-center gap-1 h-6 px-2 rounded-md border border-[#DCE5EF] bg-[#F8FBFE] hover:bg-[#ECFDF6] hover:border-[#00C98A] text-[10px] font-semibold text-[#17243D] hover:text-[#059669] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                              >
                                <Plus className="w-2.5 h-2.5" />
                                <span>Catatan Produk</span>
                              </button>
                            </div>

                            {/* Group-level Catatan Produk inputs */}
                            {groupNotes.length > 0 && (
                              <div className="px-3 py-2 bg-[#FFFBEB]/65 border-t border-[#FDE68A]/70 space-y-1.5">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[10px] font-bold text-[#92400E] flex items-center gap-1">
                                    <StickyNote className="w-3 h-3" />
                                    <span>Catatan Produk Grup (tampil di Checkout)</span>
                                  </span>
                                </div>
                                {groupNotes.map((note, nIdx) => (
                                  <div
                                    key={`g-note-${group.groupId}-${nIdx}`}
                                    className="flex items-center gap-1.5"
                                  >
                                    <input
                                      type="text"
                                      value={note}
                                      onChange={(e) =>
                                        handleUpdateGroupProductNote(
                                          group.groupId,
                                          nIdx,
                                          e.target.value
                                        )
                                      }
                                      placeholder="Contoh: Durasi masak ±15 menit, disajikan hangat..."
                                      className="flex-1 min-w-0 h-7 px-2.5 rounded-md border border-[#FCD34D] bg-white text-[11px] text-[#17243D] placeholder:text-[#94A3B8] outline-none focus:border-[#00C98A]"
                                    />
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleRemoveGroupProductNote(group.groupId, nIdx)
                                      }
                                      title="Hapus catatan produk"
                                      className="w-6 h-6 rounded-md border border-[#FDE68A] bg-white text-[#92400E]/70 hover:text-rose-600 hover:border-rose-200 flex items-center justify-center shrink-0 cursor-pointer"
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}

                            {/* Expanded List Item Produk */}
                            {isExpanded && (
                              <div className="border-t border-[#EEF3F8] divide-y divide-[#EEF3F8] bg-[#FAFBFD]/60">
                                {group.items.map((item) => {
                                  const isItemFocused =
                                    catatanStokFocus?.type === 'item' &&
                                    catatanStokFocus.itemKey === item.key;
                                  const itemNotes = checkout.itemProductNotes?.[item.key] ?? [];
                                  const itemEffectiveStocks = resolveEffectiveProductStocks(
                                    checkout,
                                    item.key,
                                    group.groupId,
                                    item.blockId
                                  );

                                  return (
                                    <div
                                      key={item.key}
                                      onClick={() =>
                                        setCatatanStokFocus({
                                          type: 'item',
                                          groupId: group.groupId,
                                          itemKey: item.key,
                                        })
                                      }
                                      className={`px-3 py-2 space-y-1.5 cursor-pointer transition-colors ${
                                        isItemFocused
                                          ? 'bg-[#ECFDF6]/70 ring-1 ring-inset ring-[#00C98A]/35'
                                          : 'hover:bg-white'
                                      }`}
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-2 min-w-0 flex-1">
                                          {item.image ? (
                                            <img
                                              src={item.image}
                                              alt={item.title}
                                              className="w-8 h-8 rounded-lg object-cover border border-[#DCE5EF] shrink-0"
                                            />
                                          ) : (
                                            <div className="w-8 h-8 rounded-lg bg-[#EEF4FA] border border-[#DCE5EF] flex items-center justify-center text-[#5B708B] shrink-0">
                                              <ShoppingBag className="w-3.5 h-3.5" />
                                            </div>
                                          )}
                                          <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-1.5 flex-wrap">
                                              <span className="text-[11.5px] font-bold text-[#17243D] truncate">
                                                {item.title}
                                              </span>
                                              {item.price && (
                                                <span className="text-[10px] font-semibold text-[#059669] tabular-nums shrink-0">
                                                  {item.price}
                                                </span>
                                              )}
                                            </div>
                                            {itemEffectiveStocks.length > 0 && (
                                              <div className="flex flex-wrap items-center gap-1 mt-0.5">
                                                {itemEffectiveStocks.map((badge) => (
                                                  <span
                                                    key={`it-st-${item.key}-${badge.stockType.id}`}
                                                    style={{
                                                      backgroundColor: `${badge.stockType.color}16`,
                                                      color: badge.stockType.color,
                                                      borderColor: `${badge.stockType.color}38`,
                                                    }}
                                                    className="px-1.5 py-0.5 rounded border text-[9px] font-bold leading-none whitespace-nowrap"
                                                  >
                                                    {badge.stockType.label}
                                                    {badge.quantity ? ` · ${badge.quantity}` : ''}
                                                    {badge.source === 'group' ? ' (Grup)' : ''}
                                                  </span>
                                                ))}
                                              </div>
                                            )}
                                          </div>
                                        </div>

                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setCatatanStokFocus({
                                              type: 'item',
                                              groupId: group.groupId,
                                              itemKey: item.key,
                                            });
                                            handleAddItemProductNote(item.key);
                                          }}
                                          className="inline-flex items-center gap-1 h-6 px-2 rounded-md border border-[#DCE5EF] bg-white hover:bg-[#ECFDF6] hover:border-[#00C98A] text-[10px] font-semibold text-[#51637D] hover:text-[#059669] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                                        >
                                          <Plus className="w-2.5 h-2.5" />
                                          <span>Catatan Produk</span>
                                        </button>
                                      </div>

                                      {/* Item-level Catatan Produk inputs */}
                                      {itemNotes.length > 0 && (
                                        <div
                                          className="pl-10 space-y-1"
                                          onClick={(e) => e.stopPropagation()}
                                        >
                                          {itemNotes.map((note, nIdx) => (
                                            <div
                                              key={`i-note-${item.key}-${nIdx}`}
                                              className="flex items-center gap-1.5"
                                            >
                                              <input
                                                type="text"
                                                value={note}
                                                onChange={(e) =>
                                                  handleUpdateItemProductNote(
                                                    item.key,
                                                    nIdx,
                                                    e.target.value
                                                  )
                                                }
                                                placeholder="Catatan produk (mis. Durasi masak 15 menit)..."
                                                className="flex-1 min-w-0 h-6 px-2 rounded-md border border-[#DCE5EF] bg-white text-[10.5px] text-[#17243D] placeholder:text-[#94A3B8] outline-none focus:border-[#00C98A]"
                                              />
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  handleRemoveItemProductNote(item.key, nIdx)
                                                }
                                                title="Hapus catatan produk"
                                                className="w-6 h-6 rounded-md border border-[#DCE5EF] bg-white text-[#8FA4BF] hover:text-rose-600 hover:border-rose-200 flex items-center justify-center shrink-0 cursor-pointer"
                                              >
                                                <X className="w-3 h-3" />
                                              </button>
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
                </div>
              </section>
            ) : activeTab === 'jalur' ? (
              /* TAB TIPE & TOMBOL PESAN — Profil Usaha Floating Card Style */
              <section className="flex flex-col lg:flex-1 min-h-0 overflow-hidden gap-3">
                {/* Header Utama + 2 Sub-Tab Clean Switcher di atas kanvas */}
                <div className="px-1 pt-0.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-xl bg-white border border-[#C5DCDC] shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] text-[#1F9D97] flex items-center justify-center shrink-0">
                      <Zap className="w-4 h-4" />
                    </span>
                    <h2 className="text-[12.5px] font-bold text-[#1F1D48] truncate">
                      Tipe &amp; Tombol Pesan
                    </h2>
                  </div>

                  {!isMobileShell && (
                  <div className="inline-flex items-center p-0.5 rounded-xl bg-white border border-[#C5DCDC] shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setJalurSubTab('tipe')}
                      className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        jalurSubTab === 'tipe'
                          ? 'bg-[#17243D] text-white shadow-2xs'
                          : 'text-[#51637D] hover:text-[#17243D]'
                      }`}
                    >
                      <span>Daftar Tipe Order</span>
                      <span
                        className={`text-[10px] font-bold tabular-nums ${
                          jalurSubTab === 'tipe' ? 'text-[#00C98A]' : 'text-[#8FA4BF]'
                        }`}
                      >
                        {orderButtons.length}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setJalurSubTab('tombol')}
                      className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        jalurSubTab === 'tombol'
                          ? 'bg-[#17243D] text-white shadow-2xs'
                          : 'text-[#51637D] hover:text-[#17243D]'
                      }`}
                    >
                      <span>Pasang &amp; Gaya Tombol</span>
                      <span
                        className={`text-[10px] font-bold tabular-nums ${
                          jalurSubTab === 'tombol' ? 'text-[#00C98A]' : 'text-[#8FA4BF]'
                        }`}
                      >
                        {orderableItems.length}
                      </span>
                    </button>
                  </div>
                  )}
                </div>
                <div
                  className={
                    jalurSubTab === 'tipe'
                      ? 'flex flex-col lg:flex-1 min-h-0 overflow-hidden gap-3'
                      : 'bg-white rounded-2xl border border-[#C5DCDC] shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] flex flex-col lg:flex-1 min-h-0 overflow-hidden'
                  }
                >

                {jalurSubTab === 'tipe' ? (
                  <>
                    {/* Toolbar Daftar Tipe Order — Kartu Putih Melayang di Atas Kanvas */}
                    <div className="rounded-2xl border border-[#C5DCDC] bg-white shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <label
                          htmlFor="order-center-select-order-type"
                          className="text-[12px] font-semibold text-[#5A7575] shrink-0 whitespace-nowrap"
                        >
                          Tipe Utama:
                        </label>
                        <select
                          id="order-center-select-order-type"
                          value={primaryOrderButton?.id ?? orderButtons[0]?.id ?? ''}
                          onChange={(e) => handleSelectPrimaryOrderButton(e.target.value)}
                          className="h-8 max-w-[200px] px-2.5 rounded-xl border border-[#C5DCDC] bg-[#F4FAFA] focus:bg-white text-[12px] font-semibold text-[#1F1D48] outline-none focus:border-[#1F9D97] cursor-pointer"
                        >
                          {orderButtons.map((btn) => (
                            <option key={btn.id} value={btn.id}>
                              {btn.label} · {btn.destination === 'loop_pesanan' ? 'Pop-Up' : 'WA'}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {orderButtons.some((b) => Boolean(b.waContactTarget?.trim())) && (
                          <button
                            type="button"
                            onClick={handleResetAllWaConnections}
                            title="Kembalikan semua tipe pesanan ke WA Utama"
                            className="inline-flex items-center gap-1 h-8 px-2.5 rounded-xl border border-[#C5DCDC] bg-white hover:bg-[#F4FAFA] text-[11px] font-semibold text-[#1F1D48] hover:border-[#1F9D97] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <span>Samain WA Utama</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={handleResetCategoryOrderButtons}
                          title="Reset Preset Tipe Pesanan"
                          aria-label="Reset Preset Tipe Pesanan"
                          className="inline-flex items-center justify-center w-8 h-8 rounded-xl border border-[#C5DCDC] bg-white hover:bg-[#F4FAFA] text-[#5A7575] hover:text-[#1F1D48] hover:border-[#1F9D97] transition-colors cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={handleAddCustomOrderButton}
                          className="inline-flex items-center gap-1 h-8 px-3 rounded-xl bg-[#1F9D97] hover:bg-[#19827D] text-white text-[12px] font-semibold transition-colors cursor-pointer whitespace-nowrap shadow-[0_2px_4px_-1px_rgba(31,29,72,0.10)]"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Tambah Tipe</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain pr-1 pb-2 space-y-3">
                      {trackNotice && (
                        <div className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white border border-[#1F9D97]/40 shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] text-[#1F1D48] text-[12px] font-medium">
                          <Check className="w-3.5 h-3.5 text-[#1F9D97] shrink-0" />
                          <span>{trackNotice}</span>
                        </div>
                      )}
                      {waConnectionNotice && (
                        <div className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white border border-[#1F9D97]/40 shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] text-[#1F9D97] text-[12px] font-semibold">
                          <Check className="w-3.5 h-3.5 shrink-0" />
                          <span>{waConnectionNotice}</span>
                        </div>
                      )}

                      {/* Grid 2 Kolom Kanan-Kiri */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-start">
                        {orderButtons.map((btn) => {
                          const isLoop = btn.destination === 'loop_pesanan';
                          const isPrimary = Boolean(btn.isPrimary);
                          const connectedCount = connectedProductCountByOrderBtnId[btn.id] ?? 0;
                          const cleanDesc = (
                            btn.description || 'Tipe pesanan untuk tombol produk di kanvas.'
                          ).replace(/Bar Pesanan Melayang|Bar Pesanan/gi, 'Pop-Up Pesanan');
                          const resolvedDest = resolveOrderButtonWaContact(
                            checkout,
                            btn.id,
                            waCenter.mainPhone
                          );
                          const currentWaSelectVal =
                            btn.waContactTarget?.trim() &&
                            waContacts.some(
                              (c) => `contact:${c.id}` === btn.waContactTarget?.trim()
                            )
                              ? btn.waContactTarget.trim()
                              : '';
                          const isCustomWaAssigned =
                            Boolean(currentWaSelectVal) && resolvedDest.mode !== 'primary';
                          const resolvedWaPhoneClean = resolvedDest.phone?.trim()
                            ? normalizeWhatsappNumber(resolvedDest.phone)
                            : '';
                          return (
                            <div
                              key={btn.id}
                              className={`rounded-2xl border bg-white transition-all overflow-hidden ${
                                isPrimary
                                  ? 'border-[#1F9D97]/70 shadow-[0_2px_5px_-1px_rgba(31,157,151,0.14)]'
                                  : 'border-[#C5DCDC] shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] hover:border-[#9EC4C4]'
                              }`}
                            >
                              {/* Row 1: Nama Tipe + Utama + Hapus */}
                              <div className="px-3 py-2.5 flex items-center gap-1.5">
                                <input
                                  type="text"
                                  value={btn.label}
                                  onChange={(e) =>
                                    handleUpdateOrderButton(btn.id, { label: e.target.value })
                                  }
                                  placeholder="Nama tipe pesanan..."
                                  className="flex-1 min-w-0 h-8 px-2.5 text-[12px] font-semibold text-[#1F1D48] rounded-xl border border-[#C5DCDC] bg-[#F4FAFA] focus:bg-white outline-none focus:border-[#1F9D97] transition-colors"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleSelectPrimaryOrderButton(btn.id)}
                                  title={isPrimary ? 'Tipe Pesanan Utama' : 'Jadikan Tipe Utama'}
                                  className={`inline-flex items-center justify-center gap-1 h-8 px-2.5 rounded-xl text-[11px] font-semibold border transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                                    isPrimary
                                      ? 'bg-[#1F1D48] text-[#FDE068] border-[#1F1D48]'
                                      : 'bg-white text-[#5A7575] border-[#C5DCDC] hover:border-[#1F9D97] hover:text-[#1F1D48]'
                                  }`}
                                >
                                  <Star className={`w-3 h-3 ${isPrimary ? 'fill-current' : ''}`} />
                                  <span>{isPrimary ? 'Utama' : 'Jadikan Utama'}</span>
                                </button>
                                {orderButtons.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteOrderButton(btn.id)}
                                    title="Hapus tipe pesanan"
                                    className="inline-flex items-center justify-center w-8 h-8 rounded-xl border border-[#C5DCDC] bg-white text-[#7A9494] hover:text-red-500 hover:border-red-200 transition-colors cursor-pointer shrink-0"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>

                              {/* Row 2: Deskripsi Ringkas + Aksi Segmented Control */}
                              <div className="px-3 py-2 bg-[#F4FAFA]/80 border-t border-[#D5E6E6] space-y-2">
                                <div className="flex items-center justify-between gap-2 min-w-0">
                                  <p className="text-[11px] text-[#5A7575] truncate min-w-0 flex-1">
                                    {cleanDesc}
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setTombolFilterOrderBtnId(btn.id);
                                      setJalurSubTab('tombol');
                                    }}
                                    className="text-[11px] font-semibold text-[#1F9D97] hover:underline cursor-pointer shrink-0 whitespace-nowrap tabular-nums"
                                  >
                                    {connectedCount} produk →
                                  </button>
                                </div>
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                  <span className="text-[11px] font-semibold text-[#5A7575]">
                                    Aksi
                                  </span>
                                  <div className="inline-flex items-center p-0.5 rounded-xl bg-white border border-[#C5DCDC] gap-0.5">
                                    {(
                                      [
                                        {
                                          id: 'loop_pesanan' as OrderButtonDestination,
                                          label: 'Pop-Up Pesanan',
                                          hint: 'Kumpulkan pesanan di Pop-Up Pesanan lalu Checkout',
                                        },
                                        {
                                          id: 'direct_wa' as OrderButtonDestination,
                                          label: 'Langsung ke WA',
                                          hint: 'Sekali klik langsung buka chat WhatsApp',
                                        },
                                      ] as const
                                    ).map((dest) => {
                                      const selected = btn.destination === dest.id;
                                      return (
                                        <button
                                          key={dest.id}
                                          type="button"
                                          title={dest.hint}
                                          onClick={() =>
                                            handleUpdateOrderButton(btn.id, { destination: dest.id })
                                          }
                                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                                            selected
                                              ? dest.id === 'loop_pesanan'
                                                ? 'bg-[#1F9D97] text-white'
                                                : 'bg-[#1F1D48] text-white'
                                              : 'text-[#5A7575] hover:text-[#1F1D48]'
                                          }`}
                                        >
                                          {dest.id === 'loop_pesanan' ? (
                                            <Repeat className="w-2.5 h-2.5" />
                                          ) : (
                                            <MessageCircle className="w-2.5 h-2.5" />
                                          )}
                                          <span>{dest.label}</span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              </div>

                              {/* Row 3: WA Tujuan per Tipe Order */}
                              <div className="px-3 py-2 bg-white border-t border-[#D5E6E6] flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 min-w-0 flex-1">
                                  <span className="text-[11px] font-semibold text-[#1F1D48] shrink-0">
                                    WA Tujuan
                                  </span>
                                  {waContacts.length <= 1 && (
                                    <span className="text-[11px] text-[#5A7575] truncate">
                                      · {resolvedDest.label || 'WA Utama'}
                                      {resolvedWaPhoneClean ? (
                                        <span className="ml-1 font-mono text-[#1F9D97] tabular-nums">
                                          (+{resolvedWaPhoneClean})
                                        </span>
                                      ) : (
                                        ' (belum diisi)'
                                      )}
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  {waContacts.length > 1 && (
                                    <select
                                      aria-label={`Nomor WhatsApp Tujuan untuk ${btn.label}`}
                                      value={currentWaSelectVal}
                                      onChange={(e) =>
                                        handleConnectOrderButtonWa(btn.id, e.target.value)
                                      }
                                      className={`h-7 max-w-[175px] px-2 rounded-lg border text-[11px] font-semibold outline-none focus:border-[#1F9D97] cursor-pointer transition-colors ${
                                        isCustomWaAssigned
                                          ? 'border-[#1F9D97]/60 bg-[#E4F7F6]/60 text-[#1F1D48]'
                                          : 'border-[#C5DCDC] bg-[#F4FAFA] hover:bg-white text-[#1F1D48]'
                                      }`}
                                    >
                                      <option value="">
                                        WA Utama ({primaryWaContact.name || 'Admin Utama'})
                                      </option>
                                      {waContacts.map((c) => (
                                        <option key={c.id} value={`contact:${c.id}`}>
                                          {c.name?.trim() || 'Admin WA'}
                                          {c.phone?.trim() ? ` · ${c.phone.trim()}` : ''}
                                          {c.isPrimary ? ' (Utama)' : ''}
                                        </option>
                                      ))}
                                    </select>
                                  )}
                                  <button
                                    type="button"
                                    onClick={openWaAdminPanel}
                                    className="text-[11px] font-semibold text-[#1F9D97] hover:underline cursor-pointer whitespace-nowrap"
                                  >
                                    {waContacts.length > 1 ? 'Kelola WA' : '+ Admin WA'}
                                  </button>
                                </div>
                              </div>

                              {/* Row 4 (Khusus Langsung ke WA): Template Pesan WA */}
                              {!isLoop && (
                                <div className="px-3 py-2.5 bg-white border-t border-[#D5E6E6] space-y-1.5">
                                  <div className="flex items-center justify-between gap-2 text-[11px]">
                                    <label className="font-semibold text-[#1F1D48]">
                                      Pesan WA Otomatis
                                    </label>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedTemplateOrderBtnId(btn.id);
                                        handleTabSwitch('template_wa');
                                      }}
                                      className="text-[11px] font-semibold text-[#1F9D97] hover:underline cursor-pointer whitespace-nowrap"
                                    >
                                      Atur di Pesan WA →
                                    </button>
                                  </div>
                                  <input
                                    type="text"
                                    value={btn.waMessageTemplate ?? ''}
                                    onChange={(e) =>
                                      handleUpdateOrderButton(btn.id, {
                                        waMessageTemplate: e.target.value,
                                      })
                                    }
                                    placeholder={`Halo {usaha}, saya ingin ${btn.label} untuk {produk} ({harga}).`}
                                    className="w-full h-8 px-2.5 text-[11.5px] rounded-xl border border-[#C5DCDC] bg-[#F4FAFA] focus:bg-white text-[#1F1D48] outline-none focus:border-[#1F9D97]"
                                  />
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    {/* Filter Tipe Pesanan + Pencarian + Buka/Tutup Semua */}
                    <div className="px-3.5 py-2 bg-[#F8FBFE] border-b border-[#EEF3F8] space-y-2 shrink-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setTombolFilterOrderBtnId('all')}
                          className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                            tombolFilterOrderBtnId === 'all'
                              ? 'bg-[#17243D] text-white border-[#17243D]'
                              : 'bg-white text-[#17243D] border-[#DCE5EF] hover:border-[#BFD0E2]'
                          }`}
                        >
                          <span>Semua</span>
                          <span
                            className={`text-[10px] font-bold tabular-nums ${
                              tombolFilterOrderBtnId === 'all' ? 'text-[#00C98A]' : 'text-[#8FA4BF]'
                            }`}
                          >
                            {orderableItems.length}
                          </span>
                        </button>

                        {activeOrderButtons.map((btn) => {
                          const isLoop = btn.destination === 'loop_pesanan';
                          const isFilterSelected = tombolFilterOrderBtnId === btn.id;
                          const connectedCount = connectedProductCountByOrderBtnId[btn.id] ?? 0;

                          return (
                            <button
                              key={btn.id}
                              type="button"
                              onClick={() =>
                                setTombolFilterOrderBtnId((prev) =>
                                  prev === btn.id ? 'all' : btn.id
                                )
                              }
                              title={`${btn.label} (${isLoop ? 'Pop-Up Pesanan' : 'Langsung ke WA'}) · ${connectedCount} produk terhubung`}
                              className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                                isFilterSelected
                                  ? 'bg-[#ECFDF6] text-[#17243D] border-[#00C98A]'
                                  : 'bg-white text-[#17243D] border-[#DCE5EF] hover:border-[#00C98A]/60'
                              }`}
                            >
                              {isLoop ? (
                                <Repeat
                                  className={`w-3 h-3 shrink-0 ${
                                    isFilterSelected ? 'text-[#00A873]' : 'text-[#5B708B]'
                                  }`}
                                />
                              ) : (
                                <MessageCircle
                                  className={`w-3 h-3 shrink-0 ${
                                    isFilterSelected ? 'text-[#00A873]' : 'text-[#5B708B]'
                                  }`}
                                />
                              )}
                              <span>{btn.label}</span>
                              <span
                                className={`text-[10px] font-bold tabular-nums ${
                                  isFilterSelected || connectedCount > 0
                                    ? 'text-[#059669]'
                                    : 'text-[#8FA4BF]'
                                }`}
                              >
                                {connectedCount}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      {orderableItems.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2">
                          <div className="relative flex-1 min-w-[160px]">
                            <Search className="w-3.5 h-3.5 text-[#8FA4BF] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              type="text"
                              value={tombolSearchQuery}
                              onChange={(e) => setTombolSearchQuery(e.target.value)}
                              placeholder="Cari nama layer, grup, produk, atau harga..."
                              className="w-full h-7 pl-8 pr-2.5 rounded-md border border-[#DCE5EF] bg-white text-[11px] text-[#17243D] placeholder:text-[#8FA4BF] outline-none focus:border-[#00C98A]"
                            />
                          </div>
                          {tombolGroupCards.length > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                const allExpanded = tombolGroupCards.every((g) =>
                                  Boolean(expandedTombolGroups[g.groupId])
                                );
                                if (allExpanded) {
                                  setExpandedTombolGroups({});
                                  setTombolPreviewFocus({ type: 'all' });
                                } else {
                                  const next: Record<string, boolean> = {};
                                  tombolGroupCards.forEach((g) => {
                                    next[g.groupId] = true;
                                  });
                                  setExpandedTombolGroups(next);
                                }
                              }}
                              className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md border border-[#DCE5EF] bg-white hover:bg-[#F8FBFE] text-[11px] font-semibold text-[#17243D] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                            >
                              <span>
                                {tombolGroupCards.every((g) =>
                                  Boolean(expandedTombolGroups[g.groupId])
                                )
                                  ? 'Tutup Semua'
                                  : 'Buka Semua'}
                              </span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5">
                  {orderableItems.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FBFE] p-6 text-center space-y-1.5">
                      <ShoppingBag className="w-5 h-5 text-[#8FA4BF] mx-auto" />
                      <div className="text-[12px] font-bold text-[#17243D]">
                        Belum ada produk di kanvas
                      </div>
                      <p className="text-[11px] text-[#8FA4BF] leading-relaxed">
                        Tambahkan Katalog Menu, Kartu Produk, Slider Produk, atau Tombol Keranjang di Editor agar tampil per-group Layer di sini.
                      </p>
                    </div>
                  ) : tombolGroupCards.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FBFE] p-5 text-center text-[11.5px] text-[#5B708B]">
                      Tidak ada grup Layer atau produk yang cocok dengan filter pencarian.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {/* Global Visibility (ON/OFF) & Uniform Button Size Control */}
                      {(() => {
                        const globalPx = checkout.defaultOrderButtonStyle?.paddingX;
                        const globalPy = checkout.defaultOrderButtonStyle?.paddingY;
                        const hasGlobalSize = globalPx !== undefined || globalPy !== undefined;
                        const allOrderableKeys = orderableItems.map((it) => it.key);
                        const allOrderableBlockIds = Array.from(
                          new Set(orderableItems.map((it) => it.blockId))
                        );
                        const visibleTotal = orderableItems.filter((it) =>
                          resolveOrderableItemButtonVisible(
                            findBlockByIdInProject(project, it.blockId) ?? undefined,
                            it.key,
                            checkout,
                            project.theme
                          )
                        ).length;
                        const hiddenTotal = orderableItems.length - visibleTotal;
                        return (
                          <div className="rounded-xl border border-[#DCE5EF] bg-[#F8FBFE] px-3 py-2.5 space-y-2.5">
                            {/* Global ON/OFF Status & Quick Sync for Pre-Update Designs */}
                            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E6EEF6]">
                              <div className="flex items-center gap-1.5 min-w-0">
                                {hiddenTotal > 0 ? (
                                  <EyeOff className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                                ) : (
                                  <Eye className="w-3.5 h-3.5 text-[#059669] shrink-0" />
                                )}
                                <div className="text-[11px] font-bold text-[#17243D]">
                                  Tampil Tombol:{' '}
                                  <span
                                    className={`tabular-nums ${
                                      hiddenTotal > 0 ? 'text-[#D97706]' : 'text-[#059669]'
                                    }`}
                                  >
                                    {visibleTotal}/{orderableItems.length}
                                  </span>
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setTombolPreviewFocus({ type: 'all' });
                                    handleUpdateGroupButtonStyle(
                                      allOrderableKeys,
                                      { enabled: true },
                                      allOrderableBlockIds
                                    );
                                  }}
                                  className={`inline-flex items-center gap-1 h-6 px-2 rounded-md border text-[10px] font-bold transition-colors cursor-pointer ${
                                    hiddenTotal > 0
                                      ? 'border-[#00C98A] bg-[#00C98A] text-white hover:bg-[#00B27A]'
                                      : 'border-[#DCE5EF] bg-white text-[#51637D] hover:border-[#00C98A] hover:text-[#17243D]'
                                  }`}
                                >
                                  <Eye className="w-3 h-3" />
                                  <span>Tampilkan Semua</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setTombolPreviewFocus({ type: 'all' });
                                    handleUpdateGroupButtonStyle(
                                      allOrderableKeys,
                                      { enabled: false },
                                      allOrderableBlockIds
                                    );
                                  }}
                                  className="inline-flex items-center gap-1 h-6 px-2 rounded-md border border-[#DCE5EF] bg-white hover:bg-[#FEF2F2] hover:border-[#FCA5A5] hover:text-[#DC2626] text-[10px] font-semibold text-[#5B708B] transition-colors cursor-pointer"
                                >
                                  <EyeOff className="w-3 h-3" />
                                  <span>Sembunyikan</span>
                                </button>
                              </div>
                            </div>

                            <div className="flex items-center justify-between gap-2">
                              <div className="text-[11px] font-bold text-[#17243D]">
                                Seragamkan Ukuran Semua Tombol
                              </div>
                              {hasGlobalSize && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setTombolPreviewFocus({ type: 'all' });
                                    handleUpdateDefaultButtonSize(
                                      { paddingX: undefined, paddingY: undefined },
                                      true
                                    );
                                  }}
                                  className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#5B708B] hover:text-[#17243D] cursor-pointer"
                                >
                                  <RotateCcw className="w-2.5 h-2.5" />
                                  <span>Reset</span>
                                </button>
                              )}
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <div className="space-y-1">
                                <div className="flex items-center justify-between text-[10px] font-semibold text-[#5B708B]">
                                  <span>Lebar Kiri / Kanan</span>
                                  <span className="font-mono text-[#17243D]">
                                    {globalPx !== undefined ? `${globalPx}px` : 'Otomatis'}
                                  </span>
                                </div>
                                <input
                                  type="range"
                                  min={4}
                                  max={72}
                                  step={1}
                                  value={globalPx ?? 24}
                                  onChange={(e) => {
                                    setTombolPreviewFocus({ type: 'all' });
                                    handleUpdateDefaultButtonSize(
                                      { paddingX: Number(e.target.value) },
                                      true
                                    );
                                  }}
                                  className="w-full h-1.5 accent-[#00C98A] cursor-pointer"
                                />
                              </div>
                              <div className="space-y-1">
                                <div className="flex items-center justify-between text-[10px] font-semibold text-[#5B708B]">
                                  <span>Tinggi Atas / Bawah</span>
                                  <span className="font-mono text-[#17243D]">
                                    {globalPy !== undefined ? `${globalPy}px` : 'Otomatis'}
                                  </span>
                                </div>
                                <input
                                  type="range"
                                  min={2}
                                  max={24}
                                  step={1}
                                  value={globalPy ?? 9}
                                  onChange={(e) => {
                                    setTombolPreviewFocus({ type: 'all' });
                                    handleUpdateDefaultButtonSize(
                                      { paddingY: Number(e.target.value) },
                                      true
                                    );
                                  }}
                                  className="w-full h-1.5 accent-[#00C98A] cursor-pointer"
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })()}

                    {tombolGroupCards.map((group) => {
                      const isExpanded =
                        Boolean(expandedTombolGroups[group.groupId]) ||
                        tombolSearchQuery.trim().length > 0;
                      const isGroupFocused =
                        tombolRealCardPreview.resolvedFocus.type === 'group' &&
                        tombolRealCardPreview.resolvedFocus.groupId === group.groupId;
                      const hasFocusedItemInGroup =
                        tombolRealCardPreview.resolvedFocus.type === 'item' &&
                        tombolRealCardPreview.resolvedFocus.groupId === group.groupId;
                      const groupKeys = group.items.map((it) => it.key);

                      // Read-only summary of Tipe Pesanan & WA Tujuan across items in this group
                      const groupTypeLabels = Array.from(
                        new Set(
                          group.items.map(
                            (it) =>
                              resolveItemOrderButton(checkout, it.key, it.blockOrderButtonId)
                                ?.label ||
                              primaryOrderButton?.label ||
                              'Pesan'
                          )
                        )
                      );
                      const groupWaSummaries = Array.from(
                        new Set(
                          group.items.map((it) => {
                            const rWa = resolveItemWaContact(
                              checkout,
                              it.key,
                              waCenter.mainPhone,
                              it.blockId,
                              it.blockOrderButtonId
                            );
                            const ph = rWa.phone?.trim()
                              ? `+${normalizeWhatsappNumber(rWa.phone)}`
                              : '';
                            return ph ? `${rWa.label} (${ph})` : rWa.label || 'WA Utama';
                          })
                        )
                      );

                      const firstItemStyle = resolveItemButtonStyle(
                        checkout,
                        group.items[0]?.key || '',
                        group.items[0]?.blockId
                      );
                      const groupHasCustomStyle = group.items.some((it) =>
                        Boolean(checkout.itemButtonStyleMap?.[it.key])
                      );
                      const groupVisibleCount = group.items.filter((it) =>
                        resolveOrderableItemButtonVisible(
                          findBlockByIdInProject(project, it.blockId) ?? undefined,
                          it.key,
                          checkout,
                          project.theme
                        )
                      ).length;
                      const isGroupAllVisible = groupVisibleCount === group.items.length;
                      const isGroupAnyVisible = groupVisibleCount > 0;

                      return (
                        <div
                          key={group.groupId}
                          className={`rounded-xl border transition-colors overflow-hidden ${
                            isGroupFocused
                              ? 'border-[#00C98A] ring-1 ring-[#00C98A]/25 bg-white shadow-2xs'
                              : hasFocusedItemInGroup || isExpanded
                              ? 'border-[#00C98A]/50 bg-white shadow-2xs'
                              : 'border-[#DCE5EF] bg-white hover:border-[#BFD0E2]'
                          }`}
                        >
                          {/* Layer-style Group Card Header (Default Closed — matching Categori Pesanan) */}
                          <div
                            className={`px-3 py-2.5 flex items-center justify-between gap-2 transition-colors ${
                              isGroupFocused ? 'bg-[#ECFDF6]/45' : ''
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                              <button
                                type="button"
                                aria-expanded={isExpanded}
                                aria-label={isExpanded ? 'Tutup rincian grup' : 'Buka rincian grup'}
                                onClick={() => {
                                  const nextOpen = !expandedTombolGroups[group.groupId];
                                  setExpandedTombolGroups((prev) => ({
                                    ...prev,
                                    [group.groupId]: nextOpen,
                                  }));
                                  if (nextOpen) {
                                    setTombolPreviewFocus({
                                      type: 'group',
                                      groupId: group.groupId,
                                    });
                                  } else if (
                                    tombolPreviewFocus.type !== 'all' &&
                                    tombolPreviewFocus.groupId === group.groupId
                                  ) {
                                    setTombolPreviewFocus({ type: 'all' });
                                  }
                                }}
                                className={`w-5 h-5 rounded flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                                  isExpanded
                                    ? 'bg-[#00C98A] text-white'
                                    : 'bg-[#F0F5FA] text-[#51637D] hover:bg-[#E2EBF4]'
                                }`}
                              >
                                <ChevronDown
                                  className={`w-3 h-3 transition-transform duration-150 ${
                                    isExpanded ? 'rotate-0' : '-rotate-90'
                                  }`}
                                />
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  if (!isExpanded) {
                                    setExpandedTombolGroups((prev) => ({
                                      ...prev,
                                      [group.groupId]: true,
                                    }));
                                    setTombolPreviewFocus({
                                      type: 'group',
                                      groupId: group.groupId,
                                    });
                                  } else if (isGroupFocused) {
                                    setExpandedTombolGroups((prev) => ({
                                      ...prev,
                                      [group.groupId]: false,
                                    }));
                                    setTombolPreviewFocus({ type: 'all' });
                                  } else {
                                    setTombolPreviewFocus({
                                      type: 'group',
                                      groupId: group.groupId,
                                    });
                                  }
                                }}
                                className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                              >
                                <span
                                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                                    isGroupFocused || isExpanded
                                      ? 'bg-[#00C98A]/15 text-[#008F63]'
                                      : 'bg-[#F0F5FA] text-[#51637D]'
                                  }`}
                                >
                                  <Tag className="w-3.5 h-3.5" strokeWidth={1.85} />
                                </span>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    <span className="text-[12px] font-semibold text-[#17243D] truncate">
                                      {group.groupTitle}
                                    </span>
                                    <span
                                      className={`px-1.5 py-0 rounded text-[11px] font-bold tabular-nums shrink-0 ${
                                        isGroupFocused || isExpanded
                                          ? 'bg-[#00C98A]/15 text-[#059669]'
                                          : 'bg-[#F0F5FA] text-[#51637D]'
                                      }`}
                                    >
                                      {group.items.length}
                                    </span>
                                    {isGroupFocused && (
                                      <span className="text-[10px] font-semibold text-[#00A873] shrink-0">
                                        · Fokus Grup
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[10.5px] text-[#5B708B] truncate leading-tight mt-0.5">
                                    {groupTypeLabels.length === 1
                                      ? groupTypeLabels[0]
                                      : `${groupTypeLabels.length} tipe pesanan`}
                                    {' · '}
                                    <span className="font-mono text-[#059669] tabular-nums">
                                      {groupWaSummaries.length === 1
                                        ? groupWaSummaries[0]
                                        : `${groupWaSummaries.length} nomor WA`}
                                    </span>
                                  </div>
                                </div>
                              </button>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              {(() => {
                                const grpResolvedIds = Array.from(
                                  new Set(
                                    group.items.map(
                                      (it) =>
                                        resolveItemOrderButton(
                                          checkout,
                                          it.key,
                                          it.blockOrderButtonId
                                        )?.id || ''
                                    )
                                  )
                                );
                                const grpExplicitIds = Array.from(
                                  new Set(
                                    group.items.map(
                                      (it) =>
                                        checkout.itemOrderButtonMap?.[it.key] ||
                                        it.blockOrderButtonId ||
                                        ''
                                    )
                                  )
                                );
                                const grpSelectVal =
                                  grpExplicitIds.length === 1
                                    ? grpExplicitIds[0]
                                    : grpResolvedIds.length === 1
                                    ? grpResolvedIds[0]
                                    : '__mixed__';
                                return (
                                  <select
                                    aria-label={`Atur Tipe Order seluruh produk di ${group.groupTitle}`}
                                    value={grpSelectVal}
                                    onFocus={() =>
                                      setTombolPreviewFocus({
                                        type: 'group',
                                        groupId: group.groupId,
                                      })
                                    }
                                    onChange={(e) => {
                                      if (e.target.value === '__mixed__') return;
                                      setTombolPreviewFocus({
                                        type: 'group',
                                        groupId: group.groupId,
                                      });
                                      handleAssignGroupOrderButton(
                                        group.childBlockIds,
                                        groupKeys,
                                        e.target.value
                                      );
                                    }}
                                    className="h-7 max-w-[155px] px-2 rounded-md border border-[#DCE5EF] bg-[#F8FBFE] hover:bg-white text-[10.5px] font-semibold text-[#17243D] outline-none focus:border-[#00C98A] cursor-pointer"
                                  >
                                    {grpSelectVal === '__mixed__' && (
                                      <option value="__mixed__" disabled>
                                        Campuran (Ubah Semua)
                                      </option>
                                    )}
                                    <option value="">
                                      Ikuti Utama ({primaryOrderButton?.label || 'Bawaan'})
                                    </option>
                                    {activeOrderButtons.map((btn) => (
                                      <option key={btn.id} value={btn.id}>
                                        {btn.label} ({btn.destination === 'loop_pesanan' ? 'Pop-Up' : 'WA'})
                                      </option>
                                    ))}
                                  </select>
                                );
                              })()}

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setTombolPreviewFocus({
                                    type: 'group',
                                    groupId: group.groupId,
                                  });
                                  handleUpdateGroupButtonStyle(
                                    groupKeys,
                                    { enabled: !isGroupAnyVisible },
                                    group.childBlockIds
                                  );
                                }}
                                title={
                                  isGroupAllVisible
                                    ? 'Sembunyikan tombol pesan di grup ini'
                                    : 'Tampilkan tombol pesan di grup ini'
                                }
                                className={`inline-flex items-center gap-1 h-7 px-2 rounded-md border text-[10px] font-bold transition-colors cursor-pointer shrink-0 ${
                                  isGroupAllVisible
                                    ? 'border-[#A7F3D0] bg-[#ECFDF6] text-[#059669] hover:bg-[#D1FAE5]'
                                    : isGroupAnyVisible
                                    ? 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309] hover:bg-[#FEF3C7]'
                                    : 'border-[#DCE5EF] bg-[#F1F5F9] text-[#64748B] hover:border-[#00C98A] hover:text-[#059669]'
                                }`}
                              >
                                {isGroupAnyVisible ? (
                                  <Eye className="w-3 h-3 shrink-0" />
                                ) : (
                                  <EyeOff className="w-3 h-3 shrink-0" />
                                )}
                                <span>
                                  {isGroupAllVisible
                                    ? 'ON'
                                    : isGroupAnyVisible
                                    ? `${groupVisibleCount}/${group.items.length}`
                                    : 'OFF'}
                                </span>
                              </button>

                              <button
                                type="button"
                                onClick={() => onJumpToBlock(group.layerBlockId)}
                                title="Buka grup Layer ini di Editor Kanvas"
                                className="inline-flex items-center justify-center w-7 h-7 rounded-md border border-[#DCE5EF] bg-white text-[#5B708B] hover:text-[#17243D] hover:border-[#00C98A] cursor-pointer shrink-0"
                              >
                                <ExternalLink className="w-3 h-3" />
                              </button>
                            </div>
                          </div>

                          {/* Expanded Body: Clean Collapsible Group Quick Style + Tidy Product Cards */}
                          {isExpanded && (
                            <div className="border-t border-[#EEF3F8]">
                              {/* Quick Group Button Styler (Collapsible & Tidy) */}
                              {group.items.length > 1 && (() => {
                                const isBulkOpen = Boolean(expandedTombolBulk[group.groupId]);
                                const groupDisplayMode: 'icon_text' | 'icon_only' | 'text_only' =
                                  firstItemStyle?.iconOnly
                                    ? 'icon_only'
                                    : firstItemStyle?.icon === 'none'
                                    ? 'text_only'
                                    : 'icon_text';
                                const iconOptionsWithoutNone = ORDER_BUTTON_ICON_OPTIONS.filter(
                                  (o) => o.id !== 'none'
                                );

                                return (
                                  <div className="bg-[#F8FBFE] border-b border-[#EEF3F8]">
                                    <div className="px-3.5 py-2 flex items-center justify-between gap-2">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setTombolPreviewFocus({
                                            type: 'group',
                                            groupId: group.groupId,
                                          });
                                          setExpandedTombolBulk((prev) => ({
                                            ...prev,
                                            [group.groupId]: !prev[group.groupId],
                                          }));
                                        }}
                                        className="flex items-center gap-1.5 text-[11px] font-bold text-[#17243D] hover:text-[#059669] transition-colors cursor-pointer"
                                      >
                                        <span>Atur Serentak ({group.items.length} produk)</span>
                                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-white border border-[#DCE5EF] text-[10px] font-semibold text-[#51637D]">
                                          <span>{isBulkOpen ? 'Tutup' : 'Ubah Semua'}</span>
                                          {isBulkOpen ? (
                                            <ChevronUp className="w-3 h-3" />
                                          ) : (
                                            <ChevronDown className="w-3 h-3" />
                                          )}
                                        </span>
                                      </button>
                                      {groupHasCustomStyle && (
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setTombolPreviewFocus({
                                              type: 'group',
                                              groupId: group.groupId,
                                            });
                                            handleResetGroupButtonStyle(groupKeys);
                                          }}
                                          className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#5B708B] hover:text-[#17243D] cursor-pointer"
                                        >
                                          <RotateCcw className="w-2.5 h-2.5" />
                                          <span>Reset Grup</span>
                                        </button>
                                      )}
                                    </div>

                                    {isBulkOpen && (
                                      <div
                                        onClick={(e) => e.stopPropagation()}
                                        className="px-3.5 pb-3 pt-1 space-y-2.5 border-t border-[#E6EEF6]"
                                      >
                                        {/* Step 0: ON/OFF Tampil Tombol Grup */}
                                        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E6EEF6]">
                                          <div>
                                            <div className="text-[10.5px] font-bold text-[#17243D]">
                                              Tombol Grup
                                            </div>
                                            <div data-guide-desc="true" className="text-[9.5px] text-[#5B708B]">
                                              {isGroupAllVisible
                                                ? `Semua ${group.items.length} tombol sedang aktif tampil`
                                                : isGroupAnyVisible
                                                ? `${groupVisibleCount} dari ${group.items.length} tombol tampil`
                                                : 'Semua tombol grup sedang disembunyikan (OFF)'}
                                            </div>
                                          </div>
                                          <ToggleSwitch
                                            checked={isGroupAnyVisible}
                                            onChange={(nextVal) => {
                                              setTombolPreviewFocus({
                                                type: 'group',
                                                groupId: group.groupId,
                                              });
                                              handleUpdateGroupButtonStyle(
                                                groupKeys,
                                                { enabled: nextVal },
                                                group.childBlockIds
                                              );
                                            }}
                                            label="Tombol Grup"
                                          />
                                        </div>

                                        {/* Step 1: Mode Tampilan Tombol */}
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                          <span className="text-[10px] font-semibold text-[#5B708B]">
                                            Tampilan Tombol
                                          </span>
                                          <div className="inline-flex items-center p-0.5 rounded-lg bg-white border border-[#DCE5EF] gap-0.5">
                                            {(
                                              [
                                                { id: 'icon_text', label: 'Ikon + Teks' },
                                                { id: 'icon_only', label: 'Hanya Tombol' },
                                                { id: 'text_only', label: 'Teks Saja' },
                                              ] as const
                                            ).map((mode) => (
                                              <button
                                                key={mode.id}
                                                type="button"
                                                onClick={() => {
                                                  setTombolPreviewFocus({
                                                    type: 'group',
                                                    groupId: group.groupId,
                                                  });
                                                  if (mode.id === 'icon_only') {
                                                    handleUpdateGroupButtonStyle(groupKeys, {
                                                      iconOnly: true,
                                                      icon:
                                                        firstItemStyle?.icon &&
                                                        firstItemStyle.icon !== 'none'
                                                          ? firstItemStyle.icon
                                                          : 'shopping-bag',
                                                    });
                                                  } else if (mode.id === 'text_only') {
                                                    handleUpdateGroupButtonStyle(groupKeys, {
                                                      iconOnly: false,
                                                      icon: 'none',
                                                    });
                                                  } else {
                                                    handleUpdateGroupButtonStyle(groupKeys, {
                                                      iconOnly: false,
                                                      icon:
                                                        firstItemStyle?.icon &&
                                                        firstItemStyle.icon !== 'none'
                                                          ? firstItemStyle.icon
                                                          : 'shopping-bag',
                                                    });
                                                  }
                                                }}
                                                className={`px-2 py-1 rounded-md text-[10px] font-semibold transition-colors cursor-pointer ${
                                                  groupDisplayMode === mode.id
                                                    ? 'bg-[#17243D] text-white'
                                                    : 'text-[#51637D] hover:text-[#17243D]'
                                                }`}
                                              >
                                                {mode.label}
                                              </button>
                                            ))}
                                          </div>
                                        </div>

                                        {/* Opsi 1, 2, 3, 4 Tombol Serentak Grup */}
                                        <MultiButtonConfigPanel
                                          title="Jumlah & Fungsi Tombol Grup (1–4)"
                                          extraButtons={firstItemStyle?.extraButtons}
                                          buttonsLayout={firstItemStyle?.buttonsLayout}
                                          orderButtons={orderButtons}
                                          primaryOrderButtonId={
                                            group.items[0]
                                              ? checkout.itemOrderButtonMap?.[group.items[0].key] ||
                                                group.items[0].blockOrderButtonId
                                              : undefined
                                          }
                                          onChange={(multiPatch) => {
                                            setTombolPreviewFocus({
                                              type: 'group',
                                              groupId: group.groupId,
                                            });
                                            handleUpdateGroupButtonStyle(groupKeys, multiPatch);
                                          }}
                                        />

                                        {/* Posisi Tombol Grup (9 arah) */}
                                        <CardButtonPositionPicker
                                          compact
                                          label="Posisi Tombol Grup"
                                          value={firstItemStyle?.buttonPosition}
                                          onChange={(pos) => {
                                            setTombolPreviewFocus({
                                              type: 'group',
                                              groupId: group.groupId,
                                            });
                                            handleUpdateGroupButtonStyle(groupKeys, {
                                              buttonPosition: pos,
                                            });
                                          }}
                                          onReset={() => {
                                            setTombolPreviewFocus({
                                              type: 'group',
                                              groupId: group.groupId,
                                            });
                                            handleUpdateGroupButtonStyle(groupKeys, {
                                              buttonPosition: undefined,
                                            });
                                          }}
                                        />

                                        {/* Step 2: Ikon + Teks (kondisional sesuai mode) */}
                                        <div className="grid grid-cols-1 gap-2">
                                          {groupDisplayMode !== 'text_only' && (
                                            <div className="flex flex-wrap items-center gap-1">
                                              {iconOptionsWithoutNone.map((opt) => (
                                                <button
                                                  key={opt.id}
                                                  type="button"
                                                  title={`Terapkan ikon "${opt.label}" ke semua produk grup`}
                                                  onClick={() => {
                                                    setTombolPreviewFocus({
                                                      type: 'group',
                                                      groupId: group.groupId,
                                                    });
                                                    handleUpdateGroupButtonStyle(groupKeys, {
                                                      icon: opt.id,
                                                    });
                                                  }}
                                                  className={`w-7 h-7 rounded-md border inline-flex items-center justify-center transition-colors cursor-pointer ${
                                                    firstItemStyle?.icon === opt.id
                                                      ? 'border-[#00C98A] bg-[#ECFDF6] text-[#059669]'
                                                      : 'border-[#DCE5EF] bg-white text-[#51637D] hover:border-[#8FA4BF] hover:text-[#17243D]'
                                                  }`}
                                                >
                                                  <OrderButtonIcon icon={opt.id} className="w-3.5 h-3.5" />
                                                </button>
                                              ))}
                                            </div>
                                          )}

                                          {groupDisplayMode !== 'icon_only' && (
                                            <input
                                              type="text"
                                              defaultValue=""
                                              placeholder="Ubah teks semua tombol grup lalu tekan Enter..."
                                              onFocus={() =>
                                                setTombolPreviewFocus({
                                                  type: 'group',
                                                  groupId: group.groupId,
                                                })
                                              }
                                              onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                  e.preventDefault();
                                                  const val = (e.currentTarget.value || '').trim();
                                                  handleUpdateGroupButtonStyle(groupKeys, { label: val });
                                                  e.currentTarget.value = '';
                                                }
                                              }}
                                              onBlur={(e) => {
                                                const val = e.currentTarget.value.trim();
                                                if (val) {
                                                  handleUpdateGroupButtonStyle(groupKeys, { label: val });
                                                  e.currentTarget.value = '';
                                                }
                                              }}
                                              className="w-full h-7 px-2.5 rounded-md border border-[#DCE5EF] bg-white text-[11px] text-[#17243D] placeholder:text-[#8FA4BF] outline-none focus:border-[#00C98A]"
                                            />
                                          )}
                                        </div>

                                        {/* Step 3: Warna dalam kartu rapi */}
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                          <div className="rounded-lg border border-[#DCE5EF] bg-white p-2 space-y-1.5">
                                            <div className="text-[10px] font-semibold text-[#5B708B]">
                                              Warna Tombol
                                            </div>
                                            <div className="flex items-center gap-1 flex-wrap">
                                              <label
                                                title="Pilih warna tombol kustom"
                                                className="w-6 h-6 rounded border border-[#DCE5EF] bg-white p-0.5 flex items-center justify-center cursor-pointer shrink-0"
                                              >
                                                <input
                                                  type="color"
                                                  value={firstItemStyle?.bgColor || '#00C98A'}
                                                  onChange={(e) => {
                                                    setTombolPreviewFocus({
                                                      type: 'group',
                                                      groupId: group.groupId,
                                                    });
                                                    handleUpdateGroupButtonStyle(groupKeys, {
                                                      bgColor: e.target.value,
                                                    });
                                                  }}
                                                  className="w-full h-full border-0 bg-transparent cursor-pointer"
                                                />
                                              </label>
                                              {ORDER_BUTTON_COLOR_PRESETS.map((preset) => (
                                                <button
                                                  key={preset.hex}
                                                  type="button"
                                                  title={`Warna tombol ${preset.label}`}
                                                  onClick={() => {
                                                    setTombolPreviewFocus({
                                                      type: 'group',
                                                      groupId: group.groupId,
                                                    });
                                                    handleUpdateGroupButtonStyle(groupKeys, {
                                                      bgColor: preset.hex,
                                                    });
                                                  }}
                                                  style={{ backgroundColor: preset.hex }}
                                                  className="w-4 h-4 rounded-full border border-black/15 hover:scale-110 transition-transform cursor-pointer shrink-0"
                                                />
                                              ))}
                                            </div>
                                          </div>

                                          {groupDisplayMode !== 'text_only' && (
                                            <div className="rounded-lg border border-[#DCE5EF] bg-white p-2 space-y-1.5">
                                              <div className="text-[10px] font-semibold text-[#5B708B]">
                                                Warna Ikon
                                              </div>
                                              <div className="flex items-center gap-1 flex-wrap">
                                                <label
                                                  title="Pilih warna ikon kustom"
                                                  className="w-6 h-6 rounded border border-[#DCE5EF] bg-white p-0.5 flex items-center justify-center cursor-pointer shrink-0"
                                                >
                                                  <input
                                                    type="color"
                                                    value={
                                                      firstItemStyle?.iconColor ||
                                                      firstItemStyle?.textColor ||
                                                      '#FFFFFF'
                                                    }
                                                    onChange={(e) => {
                                                      setTombolPreviewFocus({
                                                        type: 'group',
                                                        groupId: group.groupId,
                                                      });
                                                      handleUpdateGroupButtonStyle(groupKeys, {
                                                        iconColor: e.target.value,
                                                      });
                                                    }}
                                                    className="w-full h-full border-0 bg-transparent cursor-pointer"
                                                  />
                                                </label>
                                                {ORDER_BUTTON_FG_COLOR_PRESETS.map((preset) => (
                                                  <button
                                                    key={preset.hex}
                                                    type="button"
                                                    title={`Warna ikon ${preset.label}`}
                                                    onClick={() => {
                                                      setTombolPreviewFocus({
                                                        type: 'group',
                                                        groupId: group.groupId,
                                                      });
                                                      handleUpdateGroupButtonStyle(groupKeys, {
                                                        iconColor: preset.hex,
                                                      });
                                                    }}
                                                    style={{ backgroundColor: preset.hex }}
                                                    className="w-4 h-4 rounded-full border border-slate-300 hover:scale-110 transition-transform cursor-pointer shrink-0"
                                                  />
                                                ))}
                                              </div>
                                            </div>
                                          )}

                                          {groupDisplayMode !== 'icon_only' && (
                                            <div className="rounded-lg border border-[#DCE5EF] bg-white p-2 space-y-1.5">
                                              <div className="text-[10px] font-semibold text-[#5B708B]">
                                                Warna Teks
                                              </div>
                                              <div className="flex items-center gap-1 flex-wrap">
                                                <label
                                                  title="Pilih warna teks kustom"
                                                  className="w-6 h-6 rounded border border-[#DCE5EF] bg-white p-0.5 flex items-center justify-center cursor-pointer shrink-0"
                                                >
                                                  <input
                                                    type="color"
                                                    value={firstItemStyle?.textColor || '#FFFFFF'}
                                                    onChange={(e) => {
                                                      setTombolPreviewFocus({
                                                        type: 'group',
                                                        groupId: group.groupId,
                                                      });
                                                      handleUpdateGroupButtonStyle(groupKeys, {
                                                        textColor: e.target.value,
                                                      });
                                                    }}
                                                    className="w-full h-full border-0 bg-transparent cursor-pointer"
                                                  />
                                                </label>
                                                {ORDER_BUTTON_FG_COLOR_PRESETS.map((preset) => (
                                                  <button
                                                    key={preset.hex}
                                                    type="button"
                                                    title={`Warna teks ${preset.label}`}
                                                    onClick={() => {
                                                      setTombolPreviewFocus({
                                                        type: 'group',
                                                        groupId: group.groupId,
                                                      });
                                                      handleUpdateGroupButtonStyle(groupKeys, {
                                                        textColor: preset.hex,
                                                      });
                                                    }}
                                                    style={{ backgroundColor: preset.hex }}
                                                    className="w-4 h-4 rounded-full border border-slate-300 hover:scale-110 transition-transform cursor-pointer shrink-0"
                                                  />
                                                ))}
                                              </div>
                                            </div>
                                          )}
                                        </div>

                                        {/* Ukuran Tombol Grup (Lebar Kiri/Kanan & Tinggi Atas/Bawah) */}
                                        <div className="rounded-lg border border-[#DCE5EF] bg-white p-2 space-y-1.5">
                                          <div className="flex items-center justify-between gap-2">
                                            <span className="text-[10px] font-semibold text-[#5B708B]">
                                              Ukuran Tombol Grup
                                            </span>
                                            {(firstItemStyle?.paddingX !== undefined ||
                                              firstItemStyle?.paddingY !== undefined) && (
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setTombolPreviewFocus({
                                                    type: 'group',
                                                    groupId: group.groupId,
                                                  });
                                                  handleUpdateGroupButtonStyle(groupKeys, {
                                                    paddingX: undefined,
                                                    paddingY: undefined,
                                                  });
                                                }}
                                                className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#5B708B] hover:text-[#17243D] cursor-pointer"
                                              >
                                                <RotateCcw className="w-2.5 h-2.5" />
                                                <span>Ikuti Global</span>
                                              </button>
                                            )}
                                          </div>
                                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                            <div className="space-y-1">
                                              <div className="flex items-center justify-between text-[10px] font-medium text-[#5B708B]">
                                                <span>Kiri / Kanan</span>
                                                <span className="font-mono text-[#17243D]">
                                                  {firstItemStyle?.paddingX !== undefined
                                                    ? `${firstItemStyle.paddingX}px`
                                                    : checkout.defaultOrderButtonStyle?.paddingX !== undefined
                                                    ? `${checkout.defaultOrderButtonStyle.paddingX}px (Global)`
                                                    : 'Otomatis'}
                                                </span>
                                              </div>
                                              <input
                                                type="range"
                                                min={4}
                                                max={72}
                                                step={1}
                                                value={
                                                  firstItemStyle?.paddingX ??
                                                  checkout.defaultOrderButtonStyle?.paddingX ??
                                                  16
                                                }
                                                onChange={(e) => {
                                                  setTombolPreviewFocus({
                                                    type: 'group',
                                                    groupId: group.groupId,
                                                  });
                                                  handleUpdateGroupButtonStyle(groupKeys, {
                                                    paddingX: Number(e.target.value),
                                                  });
                                                }}
                                                className="w-full h-1.5 accent-[#00C98A] cursor-pointer"
                                              />
                                            </div>
                                            <div className="space-y-1">
                                              <div className="flex items-center justify-between text-[10px] font-medium text-[#5B708B]">
                                                <span>Atas / Bawah</span>
                                                <span className="font-mono text-[#17243D]">
                                                  {firstItemStyle?.paddingY !== undefined
                                                    ? `${firstItemStyle.paddingY}px`
                                                    : checkout.defaultOrderButtonStyle?.paddingY !== undefined
                                                    ? `${checkout.defaultOrderButtonStyle.paddingY}px (Global)`
                                                    : 'Otomatis'}
                                                </span>
                                              </div>
                                              <input
                                                type="range"
                                                min={2}
                                                max={24}
                                                step={1}
                                                value={
                                                  firstItemStyle?.paddingY ??
                                                  checkout.defaultOrderButtonStyle?.paddingY ??
                                                  8
                                                }
                                                onChange={(e) => {
                                                  setTombolPreviewFocus({
                                                    type: 'group',
                                                    groupId: group.groupId,
                                                  });
                                                  handleUpdateGroupButtonStyle(groupKeys, {
                                                    paddingY: Number(e.target.value),
                                                  });
                                                }}
                                                className="w-full h-1.5 accent-[#00C98A] cursor-pointer"
                                              />
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                );
                              })()}

                              {/* Product Rows inside Group (Clean Scannable Summary + Collapsible Editor) */}
                              <div className="divide-y divide-[#EEF3F8] bg-white">
                                {group.items.map((item) => {
                                  const isItemFocused =
                                    tombolRealCardPreview.resolvedFocus.type === 'item' &&
                                    tombolRealCardPreview.resolvedFocus.itemKey === item.key;
                                  const isItemEditorOpen = Boolean(expandedTombolItems[item.key]);
                                  const resolvedBtn = resolveItemOrderButton(
                                    checkout,
                                    item.key,
                                    item.blockOrderButtonId
                                  );
                                  const isLoop =
                                    (resolvedBtn?.destination ?? 'loop_pesanan') === 'loop_pesanan';
                                  const defaultBtnLabel =
                                    resolvedBtn?.label || primaryOrderButton?.label || 'Pesan';
                                  const resolvedWa = resolveItemWaContact(
                                    checkout,
                                    item.key,
                                    waCenter.mainPhone,
                                    item.blockId,
                                    item.blockOrderButtonId
                                  );
                                  const resolvedPhoneClean = resolvedWa.phone?.trim()
                                    ? normalizeWhatsappNumber(resolvedWa.phone)
                                    : '';
                                  const customStyle = checkout.itemButtonStyleMap?.[item.key];
                                  const targetBlock = findBlockByIdInProject(project, item.blockId);
                                  const isStandaloneToolItem = Boolean(
                                    targetBlock &&
                                      (targetBlock.type === 'cart_button' ||
                                        targetBlock.type === 'consult_button' ||
                                        targetBlock.type === 'button' ||
                                        targetBlock.type === 'training_catalog' ||
                                        targetBlock.content?.universalCartEnabled)
                                  );
                                  const liveResolved = targetBlock
                                    ? isStandaloneToolItem
                                      ? (() => {
                                          const st = resolveStandaloneToolButtonStyle({
                                            blockId: targetBlock.id,
                                            itemId: item.itemId,
                                            blockOrderButtonId: item.blockOrderButtonId,
                                            cartCheckout: checkout,
                                            theme: project.theme,
                                            fallbackLabel: defaultBtnLabel,
                                          });
                                          return {
                                            enabled: st.enabled,
                                            iconOnly: st.iconOnly,
                                            icon: st.icon,
                                            bgColor: st.bgColor,
                                            textColor: st.textColor,
                                            iconColor: st.iconColor,
                                            label: st.label,
                                          };
                                        })()
                                      : (() => {
                                          const ub = resolveUnifiedCardButtons({
                                            blockType: targetBlock.type,
                                            blockId: targetBlock.id,
                                            content: targetBlock.content,
                                            cartCheckout: checkout,
                                            theme: project.theme,
                                            itemId: item.itemId,
                                            legacyPrimaryLabel: defaultBtnLabel,
                                          });
                                          return {
                                            enabled: ub.primary.enabled,
                                            iconOnly: Boolean(ub.primary.iconOnly),
                                            icon: ub.primary.icon,
                                            bgColor: ub.primary.bgColor,
                                            textColor: ub.primary.textColor,
                                            iconColor: ub.primary.iconColor,
                                            label: ub.primary.label,
                                          };
                                        })()
                                    : null;
                                  const isItemVisible = liveResolved
                                    ? liveResolved.enabled
                                    : customStyle?.enabled !== false;
                                  const isIconOnly = liveResolved
                                    ? liveResolved.iconOnly
                                    : Boolean(customStyle?.iconOnly);
                                  const activeIcon: OrderButtonIconId = liveResolved
                                    ? liveResolved.icon
                                    : customStyle?.icon ??
                                      (isLoop ? 'shopping-bag' : 'message-circle');
                                  const itemDisplayMode: 'icon_text' | 'icon_only' | 'text_only' =
                                    isIconOnly
                                      ? 'icon_only'
                                      : activeIcon === 'none'
                                      ? 'text_only'
                                      : 'icon_text';
                                  const activeBg = liveResolved
                                    ? liveResolved.bgColor
                                    : customStyle?.bgColor ||
                                      (isLoop
                                        ? checkout.floatingCartBg || '#00C98A'
                                        : '#17243D');
                                  const activeText = liveResolved
                                    ? liveResolved.textColor
                                    : customStyle?.textColor?.trim() ||
                                      resolveButtonContrastText(activeBg, '#FFFFFF');
                                  const activeIconColor = liveResolved
                                    ? liveResolved.iconColor
                                    : customStyle?.iconColor?.trim() || activeText;
                                  const activeLabel = liveResolved
                                    ? liveResolved.label
                                    : customStyle?.label?.trim() || defaultBtnLabel;
                                  const hasCustom = Boolean(customStyle);
                                  const iconOptionsWithoutNone = ORDER_BUTTON_ICON_OPTIONS.filter(
                                    (o) => o.id !== 'none'
                                  );

                                  return (
                                    <div
                                      key={item.key}
                                      className={`transition-colors border-l-[3px] ${
                                        isItemFocused
                                          ? 'bg-[#ECFDF6]/45 border-l-[#00C98A]'
                                          : 'bg-white hover:bg-[#FAFBFD] border-l-transparent'
                                      }`}
                                    >
                                      {/* Compact Scannable Header Row */}
                                      <div
                                        onClick={() => {
                                          setTombolPreviewFocus({
                                            type: 'item',
                                            groupId: group.groupId,
                                            itemKey: item.key,
                                          });
                                          setExpandedTombolItems((prev) => ({
                                            ...prev,
                                            [item.key]: !prev[item.key],
                                          }));
                                        }}
                                        className="px-3.5 py-2.5 flex items-center gap-2.5 cursor-pointer"
                                      >
                                        {item.image ? (
                                          <img
                                            src={item.image}
                                            alt={item.title}
                                            className="w-8 h-8 rounded-md object-cover border border-[#EEF3F8] shrink-0 bg-[#F8FBFE]"
                                          />
                                        ) : (
                                          <div className="w-8 h-8 rounded-md bg-[#F0F5FA] border border-[#DCE5EF] flex items-center justify-center shrink-0">
                                            <ShoppingBag className="w-3.5 h-3.5 text-[#8FA4BF]" />
                                          </div>
                                        )}

                                        <div className="flex-1 min-w-0">
                                          <div className="flex items-center gap-1.5 min-w-0">
                                            <span className="text-[11.5px] font-bold text-[#17243D] truncate">
                                              {item.title}
                                            </span>
                                            {item.price && (
                                              <span className="text-[10.5px] font-bold text-[#059669] tabular-nums shrink-0">
                                                {item.price}
                                              </span>
                                            )}
                                          </div>
                                          <div className="text-[10px] text-[#64748B] truncate mt-0.5">
                                            {defaultBtnLabel} ({isLoop ? 'Pop-Up' : 'WA'}) ·{' '}
                                            <span
                                              className={
                                                resolvedPhoneClean
                                                  ? 'font-mono text-[#059669]'
                                                  : 'text-[#D97706]'
                                              }
                                            >
                                              {resolvedPhoneClean
                                                ? `+${resolvedPhoneClean}`
                                                : 'WA belum diisi'}
                                            </span>
                                          </div>
                                        </div>

                                        {/* Live Mini Button Preview + Extra Buttons Indicator + Quick ON/OFF Switch */}
                                        {isItemVisible ? (
                                          <div className="inline-flex items-center gap-1 shrink-0">
                                            <span
                                              style={{
                                                backgroundColor: activeBg,
                                                color: activeText,
                                              }}
                                              title={activeLabel}
                                              className={`inline-flex items-center justify-center shadow-2xs shrink-0 ${
                                                isIconOnly
                                                  ? 'w-7 h-7 rounded-full'
                                                  : 'gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-bold max-w-[130px]'
                                              }`}
                                            >
                                              {itemDisplayMode !== 'text_only' && (
                                                <OrderButtonIcon
                                                  icon={
                                                    activeIcon === 'none'
                                                      ? isLoop
                                                        ? 'shopping-bag'
                                                        : 'message-circle'
                                                      : activeIcon
                                                  }
                                                  className="w-3 h-3 shrink-0"
                                                  style={{ color: activeIconColor }}
                                                />
                                              )}
                                              {!isIconOnly && (
                                                <span className="truncate">{activeLabel}</span>
                                              )}
                                            </span>
                                            {Array.isArray(customStyle?.extraButtons) &&
                                              customStyle.extraButtons
                                                .filter((eb) => eb.enabled !== false)
                                                .map((eb, eIdx) => (
                                                  <span
                                                    key={eb.id || eIdx}
                                                    title={`Tombol ${eIdx + 2}: ${eb.label || eb.kind}`}
                                                    style={{
                                                      backgroundColor: eb.bgColor || '#17243D',
                                                      color: eb.textColor || '#FFFFFF',
                                                    }}
                                                    className="w-6 h-6 rounded-full inline-flex items-center justify-center shadow-2xs shrink-0"
                                                  >
                                                    <OrderButtonIcon
                                                      icon={
                                                        !eb.icon || eb.icon === 'none'
                                                          ? 'message-circle'
                                                          : eb.icon
                                                      }
                                                      className="w-2.5 h-2.5 shrink-0"
                                                      style={{
                                                        color:
                                                          eb.iconColor || eb.textColor || '#FFFFFF',
                                                      }}
                                                    />
                                                  </span>
                                                ))}
                                          </div>
                                        ) : (
                                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-[#DCE5EF] bg-[#F1F5F9] text-[#64748B] text-[10px] font-bold shrink-0">
                                            <EyeOff className="w-3 h-3 shrink-0" />
                                            <span>Sembunyi</span>
                                          </span>
                                        )}

                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setTombolPreviewFocus({
                                              type: 'item',
                                              groupId: group.groupId,
                                              itemKey: item.key,
                                            });
                                            handleUpdateItemButtonStyle(
                                              item.key,
                                              { enabled: !isItemVisible },
                                              item.blockId
                                            );
                                          }}
                                          title={
                                            isItemVisible
                                              ? `Sembunyikan tombol ${item.title}`
                                              : `Tampilkan tombol ${item.title}`
                                          }
                                          aria-label={
                                            isItemVisible
                                              ? `Sembunyikan tombol ${item.title}`
                                              : `Tampilkan tombol ${item.title}`
                                          }
                                          className={`inline-flex items-center justify-center w-7 h-7 rounded-md border transition-colors cursor-pointer shrink-0 ${
                                            isItemVisible
                                              ? 'border-[#A7F3D0] bg-[#ECFDF6] text-[#059669] hover:bg-[#D1FAE5]'
                                              : 'border-[#DCE5EF] bg-[#F1F5F9] text-[#64748B] hover:border-[#00C98A] hover:text-[#059669]'
                                          }`}
                                        >
                                          {isItemVisible ? (
                                            <Eye className="w-3.5 h-3.5" />
                                          ) : (
                                            <EyeOff className="w-3.5 h-3.5" />
                                          )}
                                        </button>

                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setTombolPreviewFocus({
                                              type: 'item',
                                              groupId: group.groupId,
                                              itemKey: item.key,
                                            });
                                            setExpandedTombolItems((prev) => ({
                                              ...prev,
                                              [item.key]: !prev[item.key],
                                            }));
                                          }}
                                          aria-label={
                                            isItemEditorOpen
                                              ? `Tutup pengaturan tombol ${item.title}`
                                              : `Atur tombol ${item.title}`
                                          }
                                          className={`inline-flex items-center gap-0.5 h-7 px-2 rounded-md border text-[10px] font-semibold transition-colors cursor-pointer shrink-0 ${
                                            isItemEditorOpen
                                              ? 'border-[#17243D] bg-[#17243D] text-white'
                                              : 'border-[#DCE5EF] bg-white text-[#51637D] hover:border-[#00C98A] hover:text-[#17243D]'
                                          }`}
                                        >
                                          <span>{isItemEditorOpen ? 'Tutup' : 'Atur'}</span>
                                          {isItemEditorOpen ? (
                                            <ChevronUp className="w-3 h-3" />
                                          ) : (
                                            <ChevronDown className="w-3 h-3" />
                                          )}
                                        </button>
                                      </div>

                                      {/* Expanded Clean Product Button Editor */}
                                      {isItemEditorOpen && (
                                        <div
                                          onClick={(e) => e.stopPropagation()}
                                          className="mx-3.5 mb-3 p-2.5 rounded-lg border border-[#DCE5EF] bg-[#F8FBFE] space-y-2.5"
                                        >
                                          {/* Row 0: Tipe Order & WA Tujuan Produk (Terpadu) */}
                                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pb-2 border-b border-[#E2EBF4]">
                                            <div className="space-y-1">
                                              <label className="block text-[10px] font-semibold text-[#5B708B]">
                                                Tipe Order Produk
                                              </label>
                                              <select
                                                aria-label={`Tipe Order untuk ${item.title}`}
                                                value={
                                                  checkout.itemOrderButtonMap?.[item.key] ||
                                                  item.blockOrderButtonId ||
                                                  ''
                                                }
                                                onFocus={() =>
                                                  setTombolPreviewFocus({
                                                    type: 'item',
                                                    groupId: group.groupId,
                                                    itemKey: item.key,
                                                  })
                                                }
                                                onChange={(e) => {
                                                  setTombolPreviewFocus({
                                                    type: 'item',
                                                    groupId: group.groupId,
                                                    itemKey: item.key,
                                                  });
                                                  handleAssignItemOrderButton(
                                                    item.key,
                                                    item.blockId,
                                                    e.target.value
                                                  );
                                                }}
                                                className="w-full h-7 px-2 rounded-md border border-[#DCE5EF] bg-white text-[10.5px] font-semibold text-[#17243D] outline-none focus:border-[#00C98A] cursor-pointer"
                                              >
                                                <option value="">
                                                  Ikuti Utama ({primaryOrderButton?.label || 'Bawaan'})
                                                </option>
                                                {activeOrderButtons.map((btn) => (
                                                  <option key={btn.id} value={btn.id}>
                                                    {btn.label} ({btn.destination === 'loop_pesanan' ? 'Pop-Up' : 'WA'})
                                                  </option>
                                                ))}
                                              </select>
                                            </div>

                                            <div className="space-y-1">
                                              <div className="flex items-center justify-between gap-1">
                                                <label className="text-[10px] font-semibold text-[#5B708B]">
                                                  WA Tujuan
                                                </label>
                                                <button
                                                  type="button"
                                                  onClick={openWaAdminPanel}
                                                  className="text-[10px] font-semibold text-[#00A873] hover:underline cursor-pointer"
                                                >
                                                  {waContacts.length > 1 ? 'Kelola WA' : '+ Admin WA'}
                                                </button>
                                              </div>
                                              {waContacts.length > 1 ? (
                                                <select
                                                  aria-label={`WA Tujuan untuk ${item.title}`}
                                                  value={checkout.itemWaPhoneMap?.[item.key] || ''}
                                                  onFocus={() =>
                                                    setTombolPreviewFocus({
                                                      type: 'item',
                                                      groupId: group.groupId,
                                                      itemKey: item.key,
                                                    })
                                                  }
                                                  onChange={(e) => {
                                                    setTombolPreviewFocus({
                                                      type: 'item',
                                                      groupId: group.groupId,
                                                      itemKey: item.key,
                                                    });
                                                    handleAssignItemWaContact(
                                                      item.key,
                                                      e.target.value
                                                    );
                                                  }}
                                                  className="w-full h-7 px-2 rounded-md border border-[#DCE5EF] bg-white text-[10.5px] font-semibold text-[#17243D] outline-none focus:border-[#00C98A] cursor-pointer"
                                                >
                                                  <option value="">
                                                    Ikuti Tipe Order ({resolvedWa.label})
                                                  </option>
                                                  {waContacts.map((c) => (
                                                    <option key={c.id} value={`contact:${c.id}`}>
                                                      {c.name?.trim() || 'Admin WA'}
                                                      {c.phone?.trim() ? ` · ${c.phone.trim()}` : ''}
                                                    </option>
                                                  ))}
                                                </select>
                                              ) : (
                                                <div className="h-7 px-2 rounded-md border border-[#E2EBF4] bg-white flex items-center text-[10.5px] text-[#5B708B] truncate">
                                                  <span className="font-semibold text-[#17243D] truncate">
                                                    {resolvedWa.label || 'WA Utama'}
                                                  </span>
                                                  {resolvedPhoneClean && (
                                                    <span className="ml-1 font-mono text-[#059669] tabular-nums shrink-0">
                                                      (+{resolvedPhoneClean})
                                                    </span>
                                                  )}
                                                </div>
                                              )}
                                            </div>
                                          </div>

                                          {/* Row 0.5: ON/OFF Tampil Tombol Item */}
                                          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E2EBF4]">
                                            <div>
                                              <div className="text-[10.5px] font-bold text-[#17243D]">
                                                Tombol Pesan
                                              </div>
                                              <div data-guide-desc="true" className="text-[9.5px] text-[#5B708B]">
                                                {isItemVisible
                                                  ? 'Tombol aktif tampil pada kartu produk'
                                                  : 'Tombol disembunyikan (ON untuk memunculkan)'}
                                              </div>
                                            </div>
                                            <ToggleSwitch
                                              checked={isItemVisible}
                                              onChange={(nextVal) => {
                                                setTombolPreviewFocus({
                                                  type: 'item',
                                                  groupId: group.groupId,
                                                  itemKey: item.key,
                                                });
                                                handleUpdateItemButtonStyle(
                                                  item.key,
                                                  { enabled: nextVal },
                                                  item.blockId
                                                );
                                              }}
                                              label={`Tombol ${item.title}`}
                                            />
                                          </div>

                                          {/* Row 0.75: Opsi 1, 2, 3, 4 Tombol dengan Fungsi Berbeda */}
                                          <MultiButtonConfigPanel
                                            title="Atur Tombol (1–4)"
                                            extraButtons={customStyle?.extraButtons}
                                            buttonsLayout={customStyle?.buttonsLayout}
                                            orderButtons={orderButtons}
                                            primaryOrderButtonId={
                                              checkout.itemOrderButtonMap?.[item.key] ||
                                              item.blockOrderButtonId
                                            }
                                            onChange={(multiPatch) => {
                                              setTombolPreviewFocus({
                                                type: 'item',
                                                groupId: group.groupId,
                                                itemKey: item.key,
                                              });
                                              handleUpdateItemButtonStyle(
                                                item.key,
                                                multiPatch,
                                                item.blockId
                                              );
                                            }}
                                          />

                                          {/* Row 1: Mode Tampilan + Reset */}
                                          <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div className="inline-flex items-center p-0.5 rounded-lg bg-white border border-[#DCE5EF] gap-0.5">
                                              {(
                                                [
                                                  { id: 'icon_text', label: 'Ikon + Teks' },
                                                  { id: 'icon_only', label: 'Hanya Tombol' },
                                                  { id: 'text_only', label: 'Teks Saja' },
                                                ] as const
                                              ).map((mode) => (
                                                <button
                                                  key={mode.id}
                                                  type="button"
                                                  onClick={() => {
                                                    setTombolPreviewFocus({
                                                      type: 'item',
                                                      groupId: group.groupId,
                                                      itemKey: item.key,
                                                    });
                                                    const fallbackIc: OrderButtonIconId = isLoop
                                                      ? 'shopping-bag'
                                                      : 'message-circle';
                                                    if (mode.id === 'icon_only') {
                                                      handleUpdateItemButtonStyle(item.key, {
                                                        iconOnly: true,
                                                        icon:
                                                          activeIcon === 'none'
                                                            ? fallbackIc
                                                            : activeIcon,
                                                      });
                                                    } else if (mode.id === 'text_only') {
                                                      handleUpdateItemButtonStyle(item.key, {
                                                        iconOnly: false,
                                                        icon: 'none',
                                                      });
                                                    } else {
                                                      handleUpdateItemButtonStyle(item.key, {
                                                        iconOnly: false,
                                                        icon:
                                                          activeIcon === 'none'
                                                            ? fallbackIc
                                                            : activeIcon,
                                                      });
                                                    }
                                                  }}
                                                  className={`px-2 py-1 rounded-md text-[10px] font-semibold transition-colors cursor-pointer ${
                                                    itemDisplayMode === mode.id
                                                      ? 'bg-[#17243D] text-white'
                                                      : 'text-[#51637D] hover:text-[#17243D]'
                                                  }`}
                                                >
                                                  {mode.label}
                                                </button>
                                              ))}
                                            </div>
                                            {hasCustom && (
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setTombolPreviewFocus({
                                                    type: 'item',
                                                    groupId: group.groupId,
                                                    itemKey: item.key,
                                                  });
                                                  handleResetItemButtonStyle(item.key);
                                                }}
                                                className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#5B708B] hover:text-[#17243D] cursor-pointer"
                                              >
                                                <RotateCcw className="w-2.5 h-2.5" />
                                                <span>Reset</span>
                                              </button>
                                            )}
                                          </div>

                                          {/* Posisi Tombol / Ikon di Kartu (9 arah) */}
                                          <CardButtonPositionPicker
                                            compact
                                            label="Posisi Tombol / Ikon"
                                            value={customStyle?.buttonPosition}
                                            onChange={(pos) => {
                                              setTombolPreviewFocus({
                                                type: 'item',
                                                groupId: group.groupId,
                                                itemKey: item.key,
                                              });
                                              handleUpdateItemButtonStyle(item.key, {
                                                buttonPosition: pos,
                                              });
                                            }}
                                            onReset={() => {
                                              setTombolPreviewFocus({
                                                type: 'item',
                                                groupId: group.groupId,
                                                itemKey: item.key,
                                              });
                                              handleUpdateItemButtonStyle(item.key, {
                                                buttonPosition: undefined,
                                              });
                                            }}
                                          />

                                          {/* Row 2: Ikon & Teks (hanya tampil sesuai mode) */}
                                          {itemDisplayMode !== 'text_only' && (
                                            <div className="space-y-1">
                                              <div className="text-[10px] font-semibold text-[#5B708B]">
                                                Ikon
                                              </div>
                                              <div className="flex flex-wrap items-center gap-1">
                                                {iconOptionsWithoutNone.map((opt) => {
                                                  const isSelectedIcon = activeIcon === opt.id;
                                                  return (
                                                    <button
                                                      key={opt.id}
                                                      type="button"
                                                      title={opt.label}
                                                      onClick={() => {
                                                        setTombolPreviewFocus({
                                                          type: 'item',
                                                          groupId: group.groupId,
                                                          itemKey: item.key,
                                                        });
                                                        handleUpdateItemButtonStyle(item.key, {
                                                          icon: opt.id,
                                                        });
                                                      }}
                                                      className={`w-7 h-7 rounded-md border inline-flex items-center justify-center transition-colors cursor-pointer ${
                                                        isSelectedIcon
                                                          ? 'border-[#17243D] bg-[#17243D] text-white'
                                                          : 'border-[#DCE5EF] bg-white text-[#51637D] hover:border-[#8FA4BF] hover:text-[#17243D]'
                                                      }`}
                                                    >
                                                      <OrderButtonIcon
                                                        icon={opt.id}
                                                        className="w-3.5 h-3.5 shrink-0"
                                                      />
                                                    </button>
                                                  );
                                                })}
                                              </div>
                                            </div>
                                          )}

                                          {itemDisplayMode !== 'icon_only' && (
                                            <div className="space-y-1">
                                              <label className="block text-[10px] font-semibold text-[#5B708B]">
                                                Teks Tombol
                                              </label>
                                              <input
                                                type="text"
                                                value={customStyle?.label ?? ''}
                                                onFocus={() =>
                                                  setTombolPreviewFocus({
                                                    type: 'item',
                                                    groupId: group.groupId,
                                                    itemKey: item.key,
                                                  })
                                                }
                                                onChange={(e) => {
                                                  setTombolPreviewFocus({
                                                    type: 'item',
                                                    groupId: group.groupId,
                                                    itemKey: item.key,
                                                  });
                                                  handleUpdateItemButtonStyle(item.key, {
                                                    label: e.target.value,
                                                  });
                                                }}
                                                placeholder={defaultBtnLabel}
                                                className="w-full h-7 px-2.5 rounded-md border border-[#DCE5EF] bg-white text-[11px] font-semibold text-[#17243D] placeholder:text-[#8FA4BF] outline-none focus:border-[#00C98A]"
                                              />
                                            </div>
                                          )}

                                          {/* Row 3: Kartu Warna Terpisah & Rapi */}
                                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                            <div className="rounded-lg border border-[#DCE5EF] bg-white p-2 space-y-1.5">
                                              <div className="text-[10px] font-semibold text-[#5B708B]">
                                                Warna Tombol
                                              </div>
                                              <div className="flex items-center gap-1 flex-wrap">
                                                <label
                                                  title="Pilih warna tombol kustom"
                                                  className="w-6 h-6 rounded border border-[#DCE5EF] bg-white p-0.5 flex items-center justify-center cursor-pointer shrink-0"
                                                >
                                                  <input
                                                    type="color"
                                                    value={activeBg}
                                                    onChange={(e) => {
                                                      setTombolPreviewFocus({
                                                        type: 'item',
                                                        groupId: group.groupId,
                                                        itemKey: item.key,
                                                      });
                                                      handleUpdateItemButtonStyle(item.key, {
                                                        bgColor: e.target.value,
                                                      });
                                                    }}
                                                    className="w-full h-full border-0 bg-transparent cursor-pointer"
                                                  />
                                                </label>
                                                {ORDER_BUTTON_COLOR_PRESETS.map((preset) => {
                                                  const isCurrColor =
                                                    activeBg.toLowerCase() ===
                                                    preset.hex.toLowerCase();
                                                  return (
                                                    <button
                                                      key={preset.hex}
                                                      type="button"
                                                      title={preset.label}
                                                      onClick={() => {
                                                        setTombolPreviewFocus({
                                                          type: 'item',
                                                          groupId: group.groupId,
                                                          itemKey: item.key,
                                                        });
                                                        handleUpdateItemButtonStyle(item.key, {
                                                          bgColor: preset.hex,
                                                        });
                                                      }}
                                                      style={{ backgroundColor: preset.hex }}
                                                      className={`w-4 h-4 rounded-full transition-transform cursor-pointer shrink-0 ${
                                                        isCurrColor
                                                          ? 'ring-2 ring-offset-1 ring-[#17243D] scale-110'
                                                          : 'border border-black/15 hover:scale-110'
                                                      }`}
                                                    />
                                                  );
                                                })}
                                              </div>
                                            </div>

                                            {itemDisplayMode !== 'text_only' && (
                                              <div className="rounded-lg border border-[#DCE5EF] bg-white p-2 space-y-1.5">
                                                <div className="text-[10px] font-semibold text-[#5B708B]">
                                                  Warna Ikon
                                                </div>
                                                <div className="flex items-center gap-1 flex-wrap">
                                                  <label
                                                    title="Pilih warna ikon kustom"
                                                    className="w-6 h-6 rounded border border-[#DCE5EF] bg-white p-0.5 flex items-center justify-center cursor-pointer shrink-0"
                                                  >
                                                    <input
                                                      type="color"
                                                      value={activeIconColor}
                                                      onChange={(e) => {
                                                        setTombolPreviewFocus({
                                                          type: 'item',
                                                          groupId: group.groupId,
                                                          itemKey: item.key,
                                                        });
                                                        handleUpdateItemButtonStyle(item.key, {
                                                          iconColor: e.target.value,
                                                        });
                                                      }}
                                                      className="w-full h-full border-0 bg-transparent cursor-pointer"
                                                    />
                                                  </label>
                                                  {ORDER_BUTTON_FG_COLOR_PRESETS.map((preset) => {
                                                    const isCurrIconColor =
                                                      activeIconColor.toLowerCase() ===
                                                      preset.hex.toLowerCase();
                                                    return (
                                                      <button
                                                        key={preset.hex}
                                                        type="button"
                                                        title={`Warna ikon ${preset.label}`}
                                                        onClick={() => {
                                                          setTombolPreviewFocus({
                                                            type: 'item',
                                                            groupId: group.groupId,
                                                            itemKey: item.key,
                                                          });
                                                          handleUpdateItemButtonStyle(item.key, {
                                                            iconColor: preset.hex,
                                                          });
                                                        }}
                                                        style={{ backgroundColor: preset.hex }}
                                                        className={`w-4 h-4 rounded-full transition-transform cursor-pointer shrink-0 ${
                                                          isCurrIconColor
                                                            ? 'ring-2 ring-offset-1 ring-[#17243D] scale-110 border border-slate-300'
                                                            : 'border border-slate-300 hover:scale-110'
                                                        }`}
                                                      />
                                                    );
                                                  })}
                                                </div>
                                              </div>
                                            )}

                                            {itemDisplayMode !== 'icon_only' && (
                                              <div className="rounded-lg border border-[#DCE5EF] bg-white p-2 space-y-1.5">
                                                <div className="text-[10px] font-semibold text-[#5B708B]">
                                                  Warna Teks
                                                </div>
                                                <div className="flex items-center gap-1 flex-wrap">
                                                  <label
                                                    title="Pilih warna teks kustom"
                                                    className="w-6 h-6 rounded border border-[#DCE5EF] bg-white p-0.5 flex items-center justify-center cursor-pointer shrink-0"
                                                  >
                                                    <input
                                                      type="color"
                                                      value={activeText}
                                                      onChange={(e) => {
                                                        setTombolPreviewFocus({
                                                          type: 'item',
                                                          groupId: group.groupId,
                                                          itemKey: item.key,
                                                        });
                                                        handleUpdateItemButtonStyle(item.key, {
                                                          textColor: e.target.value,
                                                        });
                                                      }}
                                                      className="w-full h-full border-0 bg-transparent cursor-pointer"
                                                    />
                                                  </label>
                                                  {ORDER_BUTTON_FG_COLOR_PRESETS.map((preset) => {
                                                    const isCurrTextColor =
                                                      activeText.toLowerCase() ===
                                                      preset.hex.toLowerCase();
                                                    return (
                                                      <button
                                                        key={preset.hex}
                                                        type="button"
                                                        title={`Warna teks ${preset.label}`}
                                                        onClick={() => {
                                                          setTombolPreviewFocus({
                                                            type: 'item',
                                                            groupId: group.groupId,
                                                            itemKey: item.key,
                                                          });
                                                          handleUpdateItemButtonStyle(item.key, {
                                                            textColor: preset.hex,
                                                          });
                                                        }}
                                                        style={{ backgroundColor: preset.hex }}
                                                        className={`w-4 h-4 rounded-full transition-transform cursor-pointer shrink-0 ${
                                                          isCurrTextColor
                                                            ? 'ring-2 ring-offset-1 ring-[#17243D] scale-110 border border-slate-300'
                                                            : 'border border-slate-300 hover:scale-110'
                                                        }`}
                                                      />
                                                    );
                                                  })}
                                                </div>
                                              </div>
                                            )}
                                          </div>

                                          {/* Row 4: Ukuran Tombol (Kiri/Kanan & Atas/Bawah) */}
                                          <div className="rounded-lg border border-[#DCE5EF] bg-white p-2 space-y-1.5">
                                            <div className="flex items-center justify-between gap-2">
                                              <span className="text-[10px] font-semibold text-[#5B708B]">
                                                Ukuran Tombol
                                              </span>
                                              {(customStyle?.paddingX !== undefined ||
                                                customStyle?.paddingY !== undefined) && (
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    setTombolPreviewFocus({
                                                      type: 'item',
                                                      groupId: group.groupId,
                                                      itemKey: item.key,
                                                    });
                                                    handleUpdateItemButtonStyle(item.key, {
                                                      paddingX: undefined,
                                                      paddingY: undefined,
                                                    });
                                                  }}
                                                  className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#5B708B] hover:text-[#17243D] cursor-pointer"
                                                >
                                                  <RotateCcw className="w-2.5 h-2.5" />
                                                  <span>Reset Ukuran</span>
                                                </button>
                                              )}
                                            </div>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                              <div className="space-y-1">
                                                <div className="flex items-center justify-between text-[10px] font-medium text-[#5B708B]">
                                                  <span>Kiri / Kanan</span>
                                                  <span className="font-mono text-[#17243D]">
                                                    {customStyle?.paddingX !== undefined
                                                      ? `${customStyle.paddingX}px`
                                                      : checkout.defaultOrderButtonStyle?.paddingX !== undefined
                                                      ? `${checkout.defaultOrderButtonStyle.paddingX}px`
                                                      : 'Otomatis'}
                                                  </span>
                                                </div>
                                                <input
                                                  type="range"
                                                  min={4}
                                                  max={72}
                                                  step={1}
                                                  value={
                                                    customStyle?.paddingX ??
                                                    checkout.defaultOrderButtonStyle?.paddingX ??
                                                    16
                                                  }
                                                  onChange={(e) => {
                                                    setTombolPreviewFocus({
                                                      type: 'item',
                                                      groupId: group.groupId,
                                                      itemKey: item.key,
                                                    });
                                                    handleUpdateItemButtonStyle(item.key, {
                                                      paddingX: Number(e.target.value),
                                                    });
                                                  }}
                                                  className="w-full h-1.5 accent-[#00C98A] cursor-pointer"
                                                />
                                              </div>
                                              <div className="space-y-1">
                                                <div className="flex items-center justify-between text-[10px] font-medium text-[#5B708B]">
                                                  <span>Atas / Bawah</span>
                                                  <span className="font-mono text-[#17243D]">
                                                    {customStyle?.paddingY !== undefined
                                                      ? `${customStyle.paddingY}px`
                                                      : checkout.defaultOrderButtonStyle?.paddingY !== undefined
                                                      ? `${checkout.defaultOrderButtonStyle.paddingY}px`
                                                      : 'Otomatis'}
                                                  </span>
                                                </div>
                                                <input
                                                  type="range"
                                                  min={2}
                                                  max={24}
                                                  step={1}
                                                  value={
                                                    customStyle?.paddingY ??
                                                    checkout.defaultOrderButtonStyle?.paddingY ??
                                                    8
                                                  }
                                                  onChange={(e) => {
                                                    setTombolPreviewFocus({
                                                      type: 'item',
                                                      groupId: group.groupId,
                                                      itemKey: item.key,
                                                    });
                                                    handleUpdateItemButtonStyle(item.key, {
                                                      paddingY: Number(e.target.value),
                                                    });
                                                  }}
                                                  className="w-full h-1.5 accent-[#00C98A] cursor-pointer"
                                                />
                                              </div>
                                            </div>
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                    </div>
                  )}
                    </div>
                  </>
                )}
                </div>
              </section>
            ) : activeTab === 'terhubung' && subTab === 'simulasi' ? (
              /* TAB 6 (Default): TAMPILAN WA PESANAN — Profil Usaha Floating Card Style */
              <section className="bg-white rounded-2xl border border-[#C5DCDC] shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] flex flex-col lg:flex-1 min-h-0 overflow-hidden">
                <div className="px-4 py-3 border-b border-[#D5E6E6] flex flex-wrap items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-xl bg-[#E4F7F6] text-[#1F9D97] flex items-center justify-center shrink-0">
                      <MessageCircle className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-[12.5px] font-bold text-[#1F1D48] truncate">
                        Tes Pesan WhatsApp ({orderableItems.length} Produk)
                      </h2>
                      <p data-hub-guide="true" className="text-[11px] text-[#5A7575] mt-0.5">
                        Cobain kirim pesan kayak pembeli beneran — bisa tes satu produk atau gabungin beberapa sekaligus.
                      </p>
                    </div>
                  </div>

                  {/* Quick edit format + Mode Switcher: Satu-satu vs Gabungan */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setSubTab('format');
                        setPreviewMode('template_wa');
                      }}
                      className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg border border-[#DCE5EF] bg-white hover:bg-[#F8FBFE] text-[11px] font-semibold text-[#17243D] cursor-pointer whitespace-nowrap"
                    >
                      <FileText className="w-3 h-3 text-[#00A873]" />
                      <span>Atur Format</span>
                    </button>
                    <div className="inline-flex items-center p-0.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] gap-0.5">
                      <button
                        type="button"
                        onClick={() => setWaSimMode('single')}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          waSimMode === 'single'
                            ? 'bg-[#17243D] text-white'
                            : 'text-[#51637D] hover:text-[#17243D]'
                        }`}
                      >
                        Satu-satu
                      </button>
                      <button
                        type="button"
                        onClick={() => setWaSimMode('combined')}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          waSimMode === 'combined'
                            ? 'bg-[#00C98A] text-white'
                            : 'text-[#51637D] hover:text-[#17243D]'
                        }`}
                      >
                        Gabungan ({effectiveWaSimCombinedKeys.length})
                      </button>
                    </div>
                  </div>
                </div>

                {/* Combined quick controls + multi-WA route info */}
                {waSimMode === 'combined' && orderableItems.length > 0 && (
                  <div className="px-3.5 py-2 bg-[#F8FBFE] border-b border-[#EEF3F8] flex flex-wrap items-center justify-between gap-2 shrink-0">
                    <div className="text-[11px] text-[#51637D]">
                      <span className="font-bold text-[#17243D]">
                        {effectiveWaSimCombinedKeys.length} produk
                      </span>{' '}
                      dipilih ·{' '}
                      <span className="font-semibold text-[#059669]">
                        {waSimResult.routes.length} tujuan WA
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          const allMap: Record<string, boolean> = {};
                          orderableItems.forEach((it) => {
                            allMap[it.key] = true;
                          });
                          setWaSimCombinedSelectedKeys(allMap);
                        }}
                        className="px-2 py-1 rounded-md bg-white border border-[#DCE5EF] hover:border-[#00C98A] text-[10.5px] font-semibold text-[#17243D] cursor-pointer"
                      >
                        Pilih Semua
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const byType: Record<string, boolean> = {};
                          const seen = new Set<string>();
                          orderableItems.forEach((it) => {
                            const b = resolveItemOrderButton(
                              checkout,
                              it.key,
                              it.blockOrderButtonId
                            );
                            const tid = b?.id || 'default';
                            if (!seen.has(tid)) {
                              seen.add(tid);
                              byType[it.key] = true;
                            } else {
                              byType[it.key] = false;
                            }
                          });
                          setWaSimCombinedSelectedKeys(byType);
                        }}
                        className="px-2 py-1 rounded-md bg-white border border-[#DCE5EF] hover:border-[#00C98A] text-[10.5px] font-semibold text-[#17243D] cursor-pointer"
                      >
                        1 per Tipe Pesanan
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const noneMap: Record<string, boolean> = {};
                          orderableItems.forEach((it) => {
                            noneMap[it.key] = false;
                          });
                          setWaSimCombinedSelectedKeys(noneMap);
                        }}
                        className="px-2 py-1 rounded-md bg-white border border-[#DCE5EF] hover:border-rose-300 text-[10.5px] font-semibold text-[#5B708B] hover:text-rose-600 cursor-pointer"
                      >
                        Reset
                      </button>
                    </div>
                  </div>
                )}

                {/* Multi-WA Route Switcher if combined items go to multiple WA numbers */}
                {waSimMode === 'combined' && waSimResult.routes.length > 1 && (
                  <div className="px-3.5 py-2 bg-[#ECFDF6]/60 border-b border-[#00C98A]/30 flex flex-wrap items-center gap-1.5 shrink-0">
                    <span className="text-[10.5px] font-bold text-[#059669]">
                      Pecah per No. WA Tujuan:
                    </span>
                    {waSimResult.routes.map((route) => {
                      const isSelRoute = activeWaSimRoute?.phone === route.phone;
                      return (
                        <button
                          key={route.phone}
                          type="button"
                          onClick={() => setWaSimActiveRoutePhone(route.phone)}
                          className={`px-2 py-0.5 rounded-md text-[10.5px] font-semibold border cursor-pointer transition-colors ${
                            isSelRoute
                              ? 'bg-[#17243D] text-white border-[#17243D]'
                              : 'bg-white text-[#17243D] border-[#DCE5EF] hover:border-[#00C98A]'
                          }`}
                        >
                          {route.recipientLabel} (+{route.phone}) · {route.itemCount} item
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 space-y-2">
                  {orderableItems.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FBFE] p-6 text-center space-y-1.5">
                      <MessageCircle className="w-5 h-5 text-[#8FA4BF] mx-auto" />
                      <div className="text-[12px] font-bold text-[#17243D]">
                        Belum ada produk untuk disimulasikan
                      </div>
                      <p className="text-[11px] text-[#8FA4BF]">
                        Tambahkan Katalog Menu atau Kartu Produk di Editor agar bisa disimulasikan ke WhatsApp.
                      </p>
                    </div>
                  ) : (
                    orderableItems.map((item) => {
                      const resolvedBtn =
                        resolveItemOrderButton(checkout, item.key, item.blockOrderButtonId) ??
                        primaryOrderButton;
                      const isLoop =
                        (resolvedBtn?.destination ?? 'loop_pesanan') === 'loop_pesanan';
                      const resolvedWa = resolveItemWaContact(
                        checkout,
                        item.key,
                        waCenter.mainPhone
                      );
                      const qty = Math.max(1, waSimQtyMap[item.key] ?? 1);
                      const isSelected =
                        waSimMode === 'single'
                          ? effectiveWaSimSingleItem?.key === item.key
                          : effectiveWaSimCombinedKeys.includes(item.key);

                      return (
                        <div
                          key={item.key}
                          onClick={() => {
                            if (waSimMode === 'single') {
                              setWaSimSingleItemKey(item.key);
                            } else {
                              setWaSimCombinedSelectedKeys(() => {
                                const next: Record<string, boolean> = {};
                                orderableItems.forEach((it) => {
                                  next[it.key] = effectiveWaSimCombinedKeys.includes(it.key);
                                });
                                next[item.key] = !next[item.key];
                                return next;
                              });
                            }
                          }}
                          className={`rounded-lg border p-2.5 transition-all cursor-pointer space-y-2 ${
                            isSelected
                              ? 'border-[#00C98A] bg-[#ECFDF6]/45'
                              : 'border-[#DCE5EF] bg-white hover:border-[#BFD0E2]'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            {waSimMode === 'combined' ? (
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => {}}
                                className="w-3.5 h-3.5 accent-[#00A873] shrink-0 cursor-pointer"
                              />
                            ) : (
                              <span
                                className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                                  isSelected
                                    ? 'border-[#00A873] bg-white'
                                    : 'border-[#CBD5E1] bg-white'
                                }`}
                              >
                                {isSelected && (
                                  <span className="w-2 h-2 rounded-full bg-[#00A873]" />
                                )}
                              </span>
                            )}

                            {item.image ? (
                              <img
                                src={item.image}
                                alt={item.title}
                                className="w-9 h-9 rounded-md object-cover border border-[#EEF3F8] shrink-0"
                              />
                            ) : (
                              <div className="w-9 h-9 rounded-md bg-[#F0F5FA] border border-[#DCE5EF] flex items-center justify-center shrink-0">
                                <ShoppingBag className="w-3.5 h-3.5 text-[#8FA4BF]" />
                              </div>
                            )}

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11.5px] font-bold text-[#17243D] truncate">
                                  {item.title}
                                </span>
                                {item.price && (
                                  <span className="text-[11px] font-bold text-[#059669] tabular-nums shrink-0">
                                    {item.price}
                                  </span>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                                <span
                                  style={{
                                    backgroundColor: isLoop
                                      ? checkout.floatingCartBg || '#00C98A'
                                      : '#17243D',
                                  }}
                                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-white text-[10px] font-semibold"
                                >
                                  {isLoop ? (
                                    <Repeat className="w-2.5 h-2.5" />
                                  ) : (
                                    <MessageCircle className="w-2.5 h-2.5" />
                                  )}
                                  <span>{resolvedBtn?.label || 'Pesanan'}</span>
                                </span>
                                <span className="text-[10px] text-[#5B708B] font-mono">
                                  → {resolvedWa.label} (+{resolvedWa.phone})
                                </span>
                              </div>
                            </div>

                            {/* Qty Stepper */}
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 bg-white border border-[#DCE5EF] rounded-md px-1 py-0.5 shrink-0"
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  setWaSimQtyMap((prev) => ({
                                    ...prev,
                                    [item.key]: Math.max(1, (prev[item.key] ?? 1) - 1),
                                  }))
                                }
                                className="w-5 h-5 rounded flex items-center justify-center text-[#51637D] hover:bg-[#F0F5FA] cursor-pointer"
                              >
                                <Minus className="w-2.5 h-2.5" />
                              </button>
                              <span className="text-[11px] font-bold min-w-[16px] text-center tabular-nums text-[#17243D]">
                                {qty}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setWaSimQtyMap((prev) => ({
                                    ...prev,
                                    [item.key]: (prev[item.key] ?? 1) + 1,
                                  }))
                                }
                                className="w-5 h-5 rounded flex items-center justify-center text-[#51637D] hover:bg-[#F0F5FA] cursor-pointer"
                              >
                                <Plus className="w-2.5 h-2.5" />
                              </button>
                            </div>
                          </div>

                          {isSelected && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="pt-1.5 border-t border-[#DCE5EF]/70"
                            >
                              <input
                                type="text"
                                value={waSimNoteMap[item.key] ?? ''}
                                onChange={(e) =>
                                  setWaSimNoteMap((prev) => ({
                                    ...prev,
                                    [item.key]: e.target.value,
                                  }))
                                }
                                placeholder="Catatan simulasi item (opsional, mis. tidak pedas / kirim jam 17.00)..."
                                className="w-full h-7 px-2.5 rounded-md border border-[#DCE5EF] bg-white text-[10.5px] text-[#17243D] placeholder:text-[#8FA4BF] outline-none focus:border-[#00C98A]"
                              />
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </section>
            ) : activeTab === 'terhubung' && subTab === 'pengaturan' ? (
              <>
                {/* TAB 4: TAMPILAN WA PESANAN — Titik WA di Kanvas */}
                <section className="bg-white rounded-2xl border border-[#C5DCDC] shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] flex flex-col lg:flex-1 min-h-0 overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#D5E6E6] flex flex-wrap items-center justify-between gap-3 shrink-0">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-8 h-8 rounded-xl bg-[#E4F7F6] text-[#1F9D97] flex items-center justify-center shrink-0">
                        <Layers className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <h2 className="text-[12.5px] font-bold text-[#1F1D48] truncate">
                          Titik WA di Kanvas ({allWaEntries.length})
                        </h2>
                        <p data-hub-guide="true" className="text-[11px] text-[#5A7575] mt-0.5">
                          {shoppingEntries.length} tombol belanja &amp; kartu · {consultationEntries.length} tombol konsultasi, ikon WA &amp; form.
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {shoppingEntries.length > 0 && (
                        <button
                          type="button"
                          onClick={handleSyncShoppingWa}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#DCE5EF] bg-[#F8FBFE] hover:bg-[#ECFDF6] text-[#17243D] text-[11px] font-semibold transition-colors cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3 text-[#00A873]" />
                          <span>Samain WA Belanja</span>
                        </button>
                      )}
                      {consultationEntries.length > 0 && (
                        <button
                          type="button"
                          onClick={handleSyncConsultationWa}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#DCE5EF] bg-[#F8FBFE] hover:bg-[#ECFDF6] text-[#17243D] text-[11px] font-semibold transition-colors cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3 text-[#00A873]" />
                          <span>Samain WA Konsultasi</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-3.5">
                  {/* Search & Filter */}
                  {allWaEntries.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <div className="relative flex-1 min-w-[200px]">
                        <Search className="w-3.5 h-3.5 text-[#8FA4BF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Cari kartu produk, katalog, tombol WA, atau formulir..."
                          className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-[#DCE5EF] bg-[#F8FBFE] text-[#17243D] placeholder:text-[#8FA4BF] outline-none focus:border-[#00C98A] focus:bg-white"
                        />
                      </div>
                      <div className="inline-flex items-center gap-1 bg-[#F0F5FA] p-1 rounded-xl border border-[#DCE5EF]">
                        {(
                          [
                            { id: 'all', label: `Semua (${allWaEntries.length})` },
                            { id: 'belanja', label: `Belanja (${shoppingEntries.length})` },
                            { id: 'konsultasi', label: `Konsultasi (${consultationEntries.length})` },
                            { id: 'form', label: 'Formulir' },
                          ] as const
                        ).map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => setCanvasFilter(f.id)}
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                              canvasFilter === f.id
                                ? 'bg-[#17243D] text-white'
                                : 'text-[#51637D] hover:bg-white'
                            }`}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {filteredCanvasEntries.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FBFE] p-8 text-center space-y-2">
                      <Layers className="w-7 h-7 text-[#8FA4BF] mx-auto" />
                      <div className="text-sm font-bold text-[#17243D]">
                        {allWaEntries.length === 0
                          ? 'Belum ada kartu produk, tombol WA, atau formulir di kanvas'
                          : 'Tidak ada komponen yang cocok dengan pencarian'}
                      </div>
                      <p className="text-xs text-[#8FA4BF] max-w-md mx-auto leading-relaxed">
                        {allWaEntries.length === 0
                          ? 'Tambahkan Kartu Produk, Katalog, Slider, Tombol WA, atau Formulir di Editor agar otomatis terhubung dan bisa dikelola dari sini.'
                          : 'Coba ubah kata kunci pencarian atau pilih filter Semua.'}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredCanvasEntries.map((entry) => {
                        const isSelectedPreview = activePreviewWaEntry?.entryId === entry.entryId;
                        const isShopping = entry.waCategory === 'belanja';
                        const refPhone = isShopping
                          ? checkoutEffectivePhone
                          : waCenter.mainPhone || checkoutEffectivePhone;
                        const followsMain =
                          !entry.phone.trim() ||
                          (refPhone.trim() !== '' &&
                            normalizeWhatsappNumber(entry.phone) ===
                              normalizeWhatsappNumber(refPhone));
                        const usesGlobalTrack =
                          isShopping && entry.waKind !== 'mix_wa' && checkout.enabled;
                        const entryBlock = usesGlobalTrack
                          ? findBlockByIdInProject(project, entry.blockId)
                          : null;
                        const assignedOrderBtnId =
                          entryBlock?.content?.cardActionButtons?.orderButtonId ?? '';
                        const effectiveOrderBtn =
                          activeOrderButtons.find((b) => b.id === assignedOrderBtnId) ??
                          primaryOrderButton;

                        return (
                          <div
                            key={entry.entryId}
                            onClick={() => {
                              setSelectedWaEntryId(entry.entryId);
                              setPreviewMode('wa');
                            }}
                            className={`rounded-xl border p-4 transition-colors space-y-3 cursor-pointer ${
                              isSelectedPreview
                                ? 'border-[#00C98A] bg-[#ECFDF6]/30 ring-2 ring-[#00C98A]/15'
                                : 'border-[#DCE5EF] bg-[#F8FBFE] hover:border-[#8FA4BF]'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-xs font-bold text-[#17243D] truncate">
                                    {entry.itemName}
                                  </span>
                                  <span
                                    className={`text-[11px] font-bold px-2 py-0.5 rounded-md border ${
                                      usesGlobalTrack && effectiveOrderBtn?.destination === 'loop_pesanan'
                                        ? 'bg-[#ECFDF6] text-[#059669] border-[#00C98A]/30'
                                        : 'bg-[#EFF6FF] text-[#1D4ED8] border-[#93C5FD]/50'
                                    }`}
                                  >
                                    {usesGlobalTrack && effectiveOrderBtn
                                      ? `${effectiveOrderBtn.label} · ${
                                          effectiveOrderBtn.destination === 'loop_pesanan'
                                            ? 'Pop-Up Pesanan'
                                            : 'Langsung WA'
                                        }`
                                      : isShopping
                                      ? 'Order Langsung'
                                      : 'Langsung WA'}
                                  </span>
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#51637D] mt-0.5">
                                  <span className="font-semibold text-[#00A873]">
                                    {entry.waKindLabel}
                                  </span>
                                  <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                                  <span>{entry.blockTypeLabel}</span>
                                  <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
                                  <span className="text-[#8FA4BF]">{entry.locationLabel}</span>
                                </div>
                              </div>

                              <div
                                className="flex items-center gap-2 shrink-0"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {entry.enabledField && (
                                  <ToggleSwitch
                                    checked={entry.enabled}
                                    onChange={(val) =>
                                      updateWaEntry(entry, { [entry.enabledField!]: val })
                                    }
                                    label={`Aktifkan ${entry.waKindLabel}`}
                                  />
                                )}
                                <button
                                  type="button"
                                  onClick={() => onJumpToBlock(entry.blockId)}
                                  title="Buka dan sorot komponen ini di Editor"
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DCE5EF] bg-white hover:bg-[#F0F5FA] text-[11px] font-semibold text-[#17243D] transition-colors cursor-pointer"
                                >
                                  <span>Edit di Kanvas</span>
                                  <ExternalLink className="w-3 h-3 text-[#8FA4BF]" />
                                </button>
                              </div>
                            </div>

                            {usesGlobalTrack && activeOrderButtons.length > 0 && (
                              <div
                                className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[#DCE5EF]/70"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <label className="text-[11px] font-semibold text-[#51637D]">
                                  Hubungkan ke Tombol Order:
                                </label>
                                <select
                                  value={assignedOrderBtnId}
                                  onChange={(e) => {
                                    const nextId = e.target.value || undefined;
                                    const prevCfg = entryBlock?.content?.cardActionButtons ?? {};
                                    updateWaEntry(entry, {
                                      cardActionButtons: {
                                        ...prevCfg,
                                        orderButtonId: nextId,
                                      },
                                    });
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg border border-[#DCE5EF] bg-white text-[11px] font-semibold text-[#17243D] outline-none focus:border-[#00C98A] cursor-pointer"
                                >
                                  <option value="">
                                    Ikuti Tombol Utama ({primaryOrderButton?.label || 'Bawaan'})
                                  </option>
                                  {activeOrderButtons.map((btn) => (
                                    <option key={btn.id} value={btn.id}>
                                      {btn.label} →{' '}
                                      {btn.destination === 'loop_pesanan'
                                        ? 'Pop-Up Pesanan'
                                        : 'Langsung ke WA'}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            )}

                            {!usesGlobalTrack && (
                              <div
                                className={`grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#DCE5EF]/70 ${
                                  !entry.enabled ? 'opacity-50' : ''
                                }`}
                                onClick={(e) => e.stopPropagation()}
                              >
                                {entry.labelField && (
                                  <div>
                                    <label className="block text-[11px] font-semibold text-[#51637D] mb-1">
                                      Teks Tombol
                                    </label>
                                    <input
                                      type="text"
                                      value={entry.label}
                                      onChange={(e) =>
                                        updateWaEntry(entry, {
                                          [entry.labelField!]: e.target.value,
                                        })
                                      }
                                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                                    />
                                  </div>
                                )}

                                <div className={entry.labelField ? '' : 'sm:col-span-2'}>
                                  <div className="flex items-center justify-between gap-2 mb-1">
                                    <label className="text-[11px] font-semibold text-[#51637D]">
                                      Nomor WhatsApp Tujuan
                                    </label>
                                    <span
                                      className={`text-[11px] font-semibold ${
                                        followsMain ? 'text-[#00A873]' : 'text-amber-600'
                                      }`}
                                    >
                                      {followsMain ? 'Ikut WA Pusat' : 'Nomor Khusus'}
                                    </span>
                                  </div>
                                  <input
                                    type="text"
                                    value={entry.phone}
                                    placeholder={
                                      refPhone ? `Ikut WA Pusat (${refPhone})` : '6281234567890'
                                    }
                                    onChange={(e) => {
                                      const nextPhone = e.target.value;
                                      if (entry.usesRawUrl) {
                                        updateRawWaUrlEntry(entry, nextPhone, entry.message);
                                      } else {
                                        updateWaEntry(entry, { [entry.phoneField]: nextPhone });
                                      }
                                    }}
                                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A] tabular-nums"
                                  />
                                </div>

                                {entry.messageField && (
                                  <div className="sm:col-span-2">
                                    <div className="flex items-center justify-between gap-2 mb-1">
                                      <label className="text-[11px] font-semibold text-[#51637D]">
                                        Pesan WhatsApp Otomatis
                                      </label>
                                      {entry.supportsPlaceholder && (
                                        <div className="flex items-center gap-1.5">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              updateWaEntry(entry, {
                                                [entry.messageField!]: `${
                                                  entry.message || entry.defaultMessage
                                                } {produk}`.trim(),
                                              })
                                            }
                                            className="px-2 py-0.5 rounded-md border border-[#DCE5EF] bg-white hover:border-[#00C98A] text-[11px] font-mono font-semibold text-[#17243D] cursor-pointer"
                                          >
                                            + {'{produk}'}
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              updateWaEntry(entry, {
                                                [entry.messageField!]: `${
                                                  entry.message || entry.defaultMessage
                                                } {harga}`.trim(),
                                              })
                                            }
                                            className="px-2 py-0.5 rounded-md border border-[#DCE5EF] bg-white hover:border-[#00C98A] text-[11px] font-mono font-semibold text-[#17243D] cursor-pointer"
                                          >
                                            + {'{harga}'}
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                    <textarea
                                      rows={2}
                                      value={entry.message}
                                      placeholder={entry.defaultMessage}
                                      onChange={(e) => {
                                        const nextMsg = e.target.value;
                                        if (entry.usesRawUrl) {
                                          updateRawWaUrlEntry(entry, entry.phone, nextMsg);
                                        } else {
                                          updateWaEntry(entry, { [entry.messageField!]: nextMsg });
                                        }
                                      }}
                                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                                    />
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                  </div>
                </section>
              </>
            ) : activeTab === 'terhubung' && subTab === 'tautan' ? (
              <>
                <section className="bg-white rounded-2xl border border-[#C5DCDC] shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] flex flex-col lg:flex-1 min-h-0 overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#D5E6E6] flex flex-wrap items-center justify-between gap-3 shrink-0">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-8 h-8 rounded-xl bg-[#E4F7F6] text-[#1F9D97] flex items-center justify-center shrink-0">
                        <Link2 className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <h2 className="text-[12.5px] font-bold text-[#1F1D48] truncate">
                          {currentPurpose === 'belanja'
                            ? 'Tautan WA Belanja & Order'
                            : 'Tautan WA Konsultasi & Tanya Admin'}
                        </h2>
                        <p data-hub-guide="true" className="text-[11px] text-[#5A7575] mt-0.5">
                          {currentPurpose === 'belanja'
                            ? 'Link WA cepat buat order produk, katalog, dan promo jualanmu.'
                            : 'Link WA cepat buat konsultasi, tanya admin, booking, atau daftar.'}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAddWaLink(currentPurpose)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#00C98A] hover:bg-[#00B37B] text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>
                        Bikin Tautan {currentPurpose === 'belanja' ? 'Belanja' : 'Konsultasi'}
                      </span>
                    </button>
                  </div>

                  <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-3.5">

                  {scopedLinks.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FBFE] p-8 text-center space-y-2">
                      <Link2 className="w-6 h-6 text-[#8FA4BF] mx-auto" />
                      <div className="text-xs font-bold text-[#17243D]">
                        Belum ada tautan {currentPurpose === 'belanja' ? 'belanja' : 'konsultasi'} nih
                      </div>
                      <p className="text-[11px] text-[#8FA4BF] max-w-md mx-auto">
                        Klik tombol Bikin Tautan di atas buat bikin link WA siap sebar buat {currentPurpose === 'belanja' ? 'order produk' : 'tanya admin & konsultasi'}.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {scopedLinks.map((lk) => {
                        const isSelected = activePreviewLink?.id === lk.id;
                        const chosenTpl =
                          waCenter.templates.find((t) => t.id === lk.templateId) ||
                          waCenter.templates.find(
                            (t) => t.id === waCenter.defaultTemplateByType[lk.functionType]
                          );
                        const previewText = renderWhatsappTemplate(
                          lk.customMessage?.trim() || chosenTpl?.body || '',
                          sampleContext,
                          { useSampleFallback: true }
                        );
                        const previewUrl = buildWaMeUrl(lk.phone || waCenter.mainPhone, previewText);

                        return (
                          <div
                            key={lk.id}
                            onClick={() => setSelectedLinkId(lk.id)}
                            className={`p-4 rounded-xl border transition-colors space-y-3 cursor-pointer ${
                              isSelected
                                ? 'border-[#00C98A] bg-[#ECFDF6]/30 ring-2 ring-[#00C98A]/15'
                                : 'border-[#DCE5EF] bg-[#FAFBFD] hover:border-[#8FA4BF]'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <Link2 className="w-3.5 h-3.5 text-[#00A873] shrink-0" />
                                <span className="text-xs font-bold text-[#17243D] truncate">
                                  {lk.name}
                                </span>
                              </div>
                              <div
                                className="flex items-center gap-1.5 shrink-0"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  onClick={() => void handleCopyWaLinkUrl(lk.id, previewUrl)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#DCE5EF] bg-white hover:bg-[#F0F5FA] text-[11px] font-semibold text-[#17243D] cursor-pointer"
                                >
                                  {copiedLinkId === lk.id ? (
                                    <Check className="w-3 h-3 text-[#00A873]" />
                                  ) : (
                                    <Copy className="w-3 h-3 text-[#51637D]" />
                                  )}
                                  <span>{copiedLinkId === lk.id ? 'Tersalin' : 'Salin Link'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateWaLink(lk.id, { active: !lk.active })}
                                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer border ${
                                    lk.active
                                      ? 'bg-[#ECFDF6] border-[#00C98A]/40 text-[#059669]'
                                      : 'bg-white border-[#DCE5EF] text-[#51637D]'
                                  }`}
                                >
                                  {lk.active ? 'Aktif' : 'Tidak Aktif'}
                                </button>
                                <button
                                  type="button"
                                  title="Duplikat tautan"
                                  onClick={() => handleDuplicateWaLink(lk)}
                                  className="p-1.5 rounded-lg border border-[#DCE5EF] bg-white text-[#51637D] hover:text-[#17243D] cursor-pointer"
                                >
                                  <Copy className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  title="Hapus tautan"
                                  onClick={() => handleDeleteWaLink(lk.id)}
                                  className="p-1.5 rounded-lg border border-red-200 bg-white text-red-500 hover:bg-red-50 cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>

                            <div
                              className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div>
                                <label className="block text-xs font-semibold text-[#51637D] mb-1">
                                  Nama Tautan
                                </label>
                                <input
                                  type="text"
                                  value={lk.name}
                                  onChange={(e) =>
                                    handleUpdateWaLink(lk.id, { name: e.target.value })
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#DCE5EF] bg-white text-xs text-[#17243D] outline-none focus:border-[#00C98A]"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-semibold text-[#51637D] mb-1">
                                  Fungsi
                                </label>
                                <select
                                  value={lk.functionType}
                                  onChange={(e) =>
                                    handleUpdateWaLink(lk.id, {
                                      functionType: e.target.value as WhatsappTemplateType,
                                    })
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#DCE5EF] bg-white text-xs text-[#17243D] outline-none focus:border-[#00C98A]"
                                >
                                  {TEMPLATE_TYPES.map((t) => (
                                    <option key={t} value={t}>
                                      {WHATSAPP_TEMPLATE_TYPE_LABELS[t]}
                                    </option>
                                  ))}
                                  {lk.functionType === 'checkout_keranjang' && (
                                    <option value="checkout_keranjang">
                                      {WHATSAPP_TEMPLATE_TYPE_LABELS.checkout_keranjang}
                                    </option>
                                  )}
                                </select>
                              </div>
                              <div>
                                <label className="block text-xs font-semibold text-[#51637D] mb-1">
                                  Nomor Tujuan (WA)
                                </label>
                                <input
                                  type="text"
                                  value={lk.phone}
                                  placeholder={
                                    waCenter.mainPhone
                                      ? `Ikut WA Konsultasi (${waCenter.mainPhone})`
                                      : '6281234567890'
                                  }
                                  onChange={(e) =>
                                    handleUpdateWaLink(lk.id, { phone: e.target.value })
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#DCE5EF] bg-white text-xs font-mono text-[#17243D] outline-none focus:border-[#00C98A]"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-semibold text-[#51637D] mb-1">
                                  Templat Pesan
                                </label>
                                <select
                                  value={lk.templateId || ''}
                                  onChange={(e) =>
                                    handleUpdateWaLink(lk.id, {
                                      templateId: e.target.value || undefined,
                                    })
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#DCE5EF] bg-white text-xs text-[#17243D] outline-none focus:border-[#00C98A]"
                                >
                                  <option value="">Ikuti Bawaan Fungsi</option>
                                  {waCenter.templates.map((tpl) => (
                                    <option key={tpl.id} value={tpl.id}>
                                      {tpl.name}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  </div>
                </section>
              </>
            ) : activeTab === 'terhubung' && subTab === 'format' ? (
              /* SUB-TAB FORMAT PESAN — Fokus penuh antara Editor Format & Perpustakaan Templat */
              (() => {
                const visibleOrderButtons = showInactiveFormatOrderTypes
                  ? orderButtons
                  : orderButtons.filter((b) => b.enabled);
                const inactiveOrderCount = orderButtons.filter((b) => !b.enabled).length;
                const popupOrderTypes = visibleOrderButtons.filter(
                  (b) => b.destination === 'loop_pesanan'
                );
                const directWaOrderTypes = visibleOrderButtons.filter(
                  (b) => b.destination === 'direct_wa'
                );
                const fmt = checkout.whatsappFormat ?? {};
                const closingPresets = [
                  'Terima kasih, mohon info total & rekening pembayaran ya Admin 🙏',
                  'Mohon konfirmasi ketersediaan pesanan saya ya.',
                  'Pembayaran via transfer / QRIS setelah dikonfirmasi.',
                ];

                return (
                  <div className="flex flex-col gap-3 lg:flex-1 min-h-0 lg:overflow-hidden">
                    {formatSectionMode === 'editor' ? (
                    <section className="bg-white rounded-2xl border border-[#C5DCDC] shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] flex flex-col lg:flex-1 min-h-0 overflow-hidden">
                      <div className="px-4 py-3 border-b border-[#D5E6E6] flex flex-wrap items-center justify-between gap-2 shrink-0">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-8 h-8 rounded-xl bg-[#E4F7F6] text-[#1F9D97] flex items-center justify-center shrink-0">
                            <FileText className="w-4 h-4" />
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h2 className="text-[12.5px] font-bold text-[#1F1D48]">
                                Format Pesan WA
                              </h2>
                              <span className="px-2 py-0.5 rounded-full bg-[#E4F7F6] text-[10.5px] font-semibold text-[#1F9D97]">
                                {activeCategoryMeta.label}
                              </span>
                            </div>
                            <p data-hub-guide="true" className="text-[11px] text-[#5A7575] mt-0.5">
                              Atur susunan chat Checkout &amp; pesan otomatis per tipe order biar makin rapi.
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          {orderableItems.length > 0 && (
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10.5px] font-semibold text-[#5B708B]">
                                Contoh:
                              </span>
                              <select
                                value={effectiveTemplateProduct?.key ?? ''}
                                onChange={(e) => setSelectedTemplateProductKey(e.target.value)}
                                className="h-7 px-2 rounded-md border border-[#DCE5EF] bg-[#F8FBFE] focus:bg-white text-[11px] font-semibold text-[#17243D] outline-none focus:border-[#00C98A] max-w-[150px] cursor-pointer"
                              >
                                {orderableItems.map((it) => (
                                  <option key={it.key} value={it.key}>
                                    {it.title} {it.price ? `(${it.price})` : ''}
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}
                          <div className="inline-flex items-center p-0.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] gap-0.5">
                            <button
                              type="button"
                              onClick={() => setFormatSectionMode('editor')}
                              className="px-2.5 py-1 rounded-md text-[10.5px] font-semibold bg-[#17243D] text-white cursor-pointer whitespace-nowrap"
                            >
                              Editor
                            </button>
                            <button
                              type="button"
                              onClick={() => setFormatSectionMode('library')}
                              className="px-2.5 py-1 rounded-md text-[10.5px] font-semibold text-[#51637D] hover:text-[#17243D] cursor-pointer whitespace-nowrap"
                            >
                              Perpustakaan ({scopedTemplates.length})
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setSubTab('simulasi');
                              setPreviewMode('wa');
                            }}
                            className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md border border-[#DCE5EF] bg-[#ECFDF6] hover:bg-[#D1FAE5] text-[11px] font-semibold text-[#059669] cursor-pointer whitespace-nowrap"
                          >
                            <MessageCircle className="w-3 h-3" />
                            <span>Uji Produk →</span>
                          </button>
                        </div>
                      </div>

                      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-3.5">
                      {formatActionNotice && (
                        <div className="px-3 py-2 rounded-lg bg-[#ECFDF6] border border-[#00C98A]/40 text-[11px] font-semibold text-[#059669] flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 shrink-0" />
                          <span>{formatActionNotice}</span>
                        </div>
                      )}

                      {/* Selector Block 1: Pesan Checkout / Pop-Up Pesanan */}
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-[#17243D] flex items-center gap-1.5">
                            <ShoppingBag className="w-3.5 h-3.5 text-[#00A873]" />
                            <span>Pesan Checkout / Pop-Up Pesanan</span>
                          </span>
                          {inactiveOrderCount > 0 && (
                            <label className="inline-flex items-center gap-1.5 text-[10.5px] font-medium text-[#5B708B] cursor-pointer select-none">
                              <input
                                type="checkbox"
                                checked={showInactiveFormatOrderTypes}
                                onChange={(e) => setShowInactiveFormatOrderTypes(e.target.checked)}
                                className="rounded accent-[#00C98A] cursor-pointer"
                              />
                              <span>Tampilkan tipe nonaktif ({inactiveOrderCount})</span>
                            </label>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {/* Master Checkout Structure Card */}
                          <button
                            type="button"
                            onClick={() => setSelectedTemplateOrderBtnId('__checkout_combined__')}
                            className={`text-left p-2.5 rounded-lg border transition-colors cursor-pointer sm:col-span-2 ${
                              effectiveTemplateOrderBtnId === '__checkout_combined__'
                                ? 'border-[#00C98A] bg-[#ECFDF6]/70 ring-1 ring-[#00C98A]/25'
                                : 'border-[#DCE5EF] bg-[#FAFBFD] hover:bg-white'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11.5px] font-bold text-[#17243D]">
                                Struktur Utama Pesan Checkout (Pembuka, Elemen Rincian &amp; Penutup)
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-[#00C98A]/15 text-[#059669] text-[10px] font-semibold shrink-0">
                                Global Checkout
                              </span>
                            </div>
                            <p className="mt-0.5 text-[10.5px] text-[#5B708B]">
                              Berlaku untuk semua pesanan via Pop-Up Pesanan (baik 1 tipe maupun gabungan multi tipe).
                            </p>
                          </button>

                          {popupOrderTypes.map((btn) => {
                            const isSel = effectiveTemplateOrderBtnId === btn.id;
                            const linkedCount = orderableItems.filter((it) => {
                              const r = resolveItemOrderButton(
                                checkout,
                                it.key,
                                it.blockOrderButtonId
                              );
                              return r?.id === btn.id;
                            }).length;
                            return (
                              <button
                                key={btn.id}
                                type="button"
                                onClick={() => setSelectedTemplateOrderBtnId(btn.id)}
                                className={`text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                                  isSel
                                    ? 'border-[#00C98A] bg-[#ECFDF6]/70 ring-1 ring-[#00C98A]/25'
                                    : 'border-[#DCE5EF] bg-[#FAFBFD] hover:bg-white'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-1.5">
                                  <span className="text-[11.5px] font-bold text-[#17243D] truncate">
                                    {btn.label}
                                  </span>
                                  <span className="px-1.5 py-0.5 rounded bg-[#ECFDF6] text-[#059669] text-[10px] font-semibold shrink-0">
                                    Pembuka Khusus
                                  </span>
                                </div>
                                <div className="flex items-center justify-between gap-2 mt-1 text-[10.5px] text-[#5B708B]">
                                  <span>{linkedCount} produk terhubung</span>
                                  {!btn.enabled ? (
                                    <span className="text-amber-600 font-semibold">Nonaktif</span>
                                  ) : btn.waMessageTemplate?.trim() ? (
                                    <span className="text-[#059669] font-semibold">Custom</span>
                                  ) : (
                                    <span>Ikut Global</span>
                                  )}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Selector Block 2: Pesan Langsung WA */}
                      <div className="space-y-2 pt-2 border-t border-[#EEF3F8]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-[#17243D] flex items-center gap-1.5">
                            <MessageCircle className="w-3.5 h-3.5 text-[#17243D]" />
                            <span>Pesan Langsung WA (Pesan Penuh saat Tombol Diklik)</span>
                          </span>
                        </div>

                        {directWaOrderTypes.length === 0 ? (
                          <div className="px-3 py-2.5 rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FBFE] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5B708B]">
                            <span>
                              Belum ada tipe pesanan aktif beraksi <strong>Langsung ke WA</strong>.
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setJalurSubTab('tipe');
                                handleTabSwitch('jalur');
                              }}
                              className="text-[10.5px] font-semibold text-[#00A873] hover:underline cursor-pointer"
                            >
                              Atur aksi di Tipe &amp; Tombol Pesan →
                            </button>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {directWaOrderTypes.map((btn) => {
                              const isSel = effectiveTemplateOrderBtnId === btn.id;
                              const linkedCount = orderableItems.filter((it) => {
                                const r = resolveItemOrderButton(
                                  checkout,
                                  it.key,
                                  it.blockOrderButtonId
                                );
                                return r?.id === btn.id;
                              }).length;
                              return (
                                <button
                                  key={btn.id}
                                  type="button"
                                  onClick={() => setSelectedTemplateOrderBtnId(btn.id)}
                                  className={`text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                                    isSel
                                      ? 'border-[#00C98A] bg-[#ECFDF6]/70 ring-1 ring-[#00C98A]/25'
                                      : 'border-[#DCE5EF] bg-[#FAFBFD] hover:bg-white'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-1.5">
                                    <span className="text-[11.5px] font-bold text-[#17243D] truncate">
                                      {btn.label}
                                    </span>
                                    <span className="px-1.5 py-0.5 rounded bg-[#17243D]/10 text-[#17243D] text-[10px] font-semibold shrink-0">
                                      Langsung WA
                                    </span>
                                  </div>
                                  <div className="flex items-center justify-between gap-2 mt-1 text-[10.5px] text-[#5B708B]">
                                    <span>{linkedCount} produk terhubung</span>
                                    {!btn.enabled && (
                                      <span className="text-amber-600 font-semibold">Nonaktif</span>
                                    )}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* ACTIVE EDITOR AREA */}
                      {effectiveTemplateOrderBtnId === '__checkout_combined__' ||
                      !activeTemplateOrderButton ? (
                        <div className="pt-3 border-t border-[#EEF3F8] space-y-3.5">
                          {/* 1. Kalimat Pembuka Checkout */}
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <label className="block text-[11.5px] font-bold text-[#17243D]">
                                  1. Kalimat Pembuka Pesan Checkout
                                </label>
                                <p data-hub-guide="true" className="text-[10.5px] text-[#5B708B]">
                                  Muncul di awal chat WA sebelum daftar produk &amp; tipe pesanan.
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  updateCheckout({
                                    whatsappIntro: 'Halo, saya ingin memesan produk berikut:',
                                  });
                                  triggerFormatActionNotice('Kalimat pembuka dikembalikan ke bawaan.');
                                }}
                                className="inline-flex items-center gap-1 h-6 px-2 rounded-md border border-[#DCE5EF] bg-white hover:bg-[#F8FBFE] text-[10px] font-semibold text-[#51637D] cursor-pointer"
                              >
                                <RotateCcw className="w-2.5 h-2.5" />
                                <span>Reset</span>
                              </button>
                            </div>
                            <textarea
                              rows={2}
                              value={checkout.whatsappIntro ?? 'Halo, saya ingin memesan produk berikut:'}
                              onChange={(e) => updateCheckout({ whatsappIntro: e.target.value })}
                              placeholder="Halo, saya ingin memesan produk berikut:"
                              className="w-full p-2.5 text-[11.5px] font-mono rounded-lg border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                            />
                          </div>

                          {/* 2. Elemen Rincian Pesan WA (Toggle Tampil / Sembunyi) */}
                          <div className="p-3 rounded-lg bg-[#F8FBFE] border border-[#DCE5EF] space-y-2">
                            <div>
                              <div className="text-[11.5px] font-bold text-[#17243D]">
                                2. Elemen Rincian yang Ditampilkan di Pesan WA
                              </div>
                              <p data-hub-guide="true" className="text-[10.5px] text-[#5B708B]">
                                Aktifkan atau sembunyikan bagian pesan Checkout sesuai kebutuhan usaha Anda.
                              </p>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {(
                                [
                                  {
                                    key: 'showStoreName',
                                    label: 'Nama Usaha (Header)',
                                    desc: 'Judul usaha cetak tebal di baris paling atas',
                                  },
                                  {
                                    key: 'showItemPrice',
                                    label: 'Harga per-Item',
                                    desc: 'Nominal Rp / Est. di samping tiap produk',
                                  },
                                  {
                                    key: 'showItemNotes',
                                    label: 'Catatan per-Item',
                                    desc: 'Catatan khusus pembeli di bawah item',
                                  },
                                  {
                                    key: 'showShippingDetails',
                                    label: 'Opsi Layanan / Pengiriman',
                                    desc: 'Pilihan layanan, jam datang, checklist & catatan',
                                  },
                                  {
                                    key: 'showSummary',
                                    label: 'Ringkasan & Total',
                                    desc: 'Blok Ringkasan Pesanan & Total Estimasi',
                                  },
                                  {
                                    key: 'showCustomerInfo',
                                    label: 'Data Pemesan',
                                    desc: 'Nama, No. WA, alamat, dan kolom pemesan',
                                  },
                                ] as const
                              ).map((item) => {
                                const isChecked = fmt[item.key] !== false;
                                return (
                                  <div
                                    key={item.key}
                                    className="px-2.5 py-2 rounded-lg bg-white border border-[#DCE5EF] flex items-center justify-between gap-2"
                                  >
                                    <div className="min-w-0">
                                      <div className="text-[11px] font-bold text-[#17243D] truncate">
                                        {item.label}
                                      </div>
                                      <div data-hub-guide="true" className="text-[10px] text-[#64748B] truncate">
                                        {item.desc}
                                      </div>
                                    </div>
                                    <ToggleSwitch
                                      checked={isChecked}
                                      onChange={(val) =>
                                        updateWhatsappFormat({ [item.key]: val })
                                      }
                                      label={`Tampilkan ${item.label}`}
                                    />
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          {/* 3. Kalimat Penutup / Info Pembayaran */}
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <label className="block text-[11.5px] font-bold text-[#17243D]">
                                  3. Kalimat Penutup / Info Pembayaran (Opsional)
                                </label>
                                <p data-hub-guide="true" className="text-[10.5px] text-[#5B708B]">
                                  Ditambahkan di bagian paling bawah pesan WA setelah Data Pemesan.
                                </p>
                              </div>
                              {fmt.closingText?.trim() && (
                                <button
                                  type="button"
                                  onClick={() => updateWhatsappFormat({ closingText: '' })}
                                  className="text-[10px] font-semibold text-rose-500 hover:underline cursor-pointer"
                                >
                                  Hapus Penutup
                                </button>
                              )}
                            </div>
                            <textarea
                              rows={2}
                              value={fmt.closingText ?? ''}
                              onChange={(e) =>
                                updateWhatsappFormat({ closingText: e.target.value })
                              }
                              placeholder="Contoh: Terima kasih, mohon info total & rekening pembayaran ya Admin 🙏"
                              className="w-full p-2.5 text-[11.5px] font-mono rounded-lg border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                            />
                            <div className="flex flex-wrap gap-1.5">
                              {closingPresets.map((preset) => (
                                <button
                                  key={preset}
                                  type="button"
                                  onClick={() => updateWhatsappFormat({ closingText: preset })}
                                  className="px-2 py-0.5 rounded-md bg-[#F8FBFE] border border-[#DCE5EF] hover:border-[#00C98A] hover:bg-[#ECFDF6] text-[10px] font-medium text-[#51637D] hover:text-[#17243D] cursor-pointer text-left"
                                >
                                  + {preset}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="pt-3 border-t border-[#EEF3F8] space-y-3">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-[12px] font-bold text-[#17243D]">
                                  {activeTemplateOrderButton.label}
                                </span>
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                    activeTemplateOrderButton.destination === 'direct_wa'
                                      ? 'bg-[#17243D] text-white'
                                      : 'bg-[#ECFDF6] text-[#059669]'
                                  }`}
                                >
                                  {activeTemplateOrderButton.destination === 'direct_wa'
                                    ? 'Mode Pesan Penuh (Langsung WA)'
                                    : 'Mode Pembuka Khusus (Checkout)'}
                                </span>
                              </div>
                              <p data-hub-guide="true" className="text-[10.5px] text-[#5B708B] mt-0.5">
                                {activeTemplateOrderButton.destination === 'direct_wa'
                                  ? 'Seluruh teks di bawah langsung dikirim ke WA saat pembeli klik produk bertipe ini.'
                                  : 'Dipakai sebagai kalimat pembuka khusus untuk tipe ini, lalu otomatis diikuti rincian Checkout. Kosongkan untuk ikut pembuka Global.'}
                              </p>
                            </div>

                            {activeTemplateOrderButton.destination === 'loop_pesanan' && (
                              <button
                                type="button"
                                onClick={() =>
                                  setSelectedTemplateOrderBtnId('__checkout_combined__')
                                }
                                className="text-[10.5px] font-semibold text-[#00A873] hover:underline cursor-pointer shrink-0"
                              >
                                Atur Elemen Rincian &amp; Penutup →
                              </button>
                            )}
                          </div>

                          {/* Complete Action Bar */}
                          <div className="flex flex-wrap items-center gap-1.5">
                            {scopedTemplates.length > 0 && (
                              <select
                                value=""
                                onChange={(e) => {
                                  const tpl = scopedTemplates.find((t) => t.id === e.target.value);
                                  if (tpl) {
                                    handleUpdateOrderButton(activeTemplateOrderButton.id, {
                                      waMessageTemplate: tpl.body,
                                    });
                                    triggerFormatActionNotice(
                                      `Templat "${tpl.name}" diterapkan ke "${activeTemplateOrderButton.label}".`
                                    );
                                  }
                                }}
                                className="h-7 px-2 rounded-md border border-[#DCE5EF] bg-[#F8FBFE] text-[10.5px] font-semibold text-[#17243D] outline-none focus:border-[#00C98A] cursor-pointer"
                              >
                                <option value="">Ambil dari Perpustakaan...</option>
                                {scopedTemplates.map((tpl) => (
                                  <option key={tpl.id} value={tpl.id}>
                                    {tpl.name}
                                  </option>
                                ))}
                              </select>
                            )}

                            <button
                              type="button"
                              onClick={() =>
                                handleSaveOrderButtonTemplateToLibrary(activeTemplateOrderButton)
                              }
                              className="inline-flex items-center gap-1 h-7 px-2 rounded-md border border-[#DCE5EF] bg-white hover:bg-[#ECFDF6] hover:border-[#00C98A] text-[10.5px] font-semibold text-[#17243D] cursor-pointer"
                            >
                              <Plus className="w-3 h-3 text-[#00A873]" />
                              <span>Simpan ke Perpustakaan</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                handleApplyOrderButtonTemplateToAll(activeTemplateOrderButton)
                              }
                              className="inline-flex items-center gap-1 h-7 px-2 rounded-md border border-[#DCE5EF] bg-white hover:bg-[#F8FBFE] text-[10.5px] font-semibold text-[#51637D] hover:text-[#17243D] cursor-pointer"
                            >
                              <Copy className="w-3 h-3" />
                              <span>Terapkan ke Tipe Lain</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                handleResetOrderButtonWaTemplate(activeTemplateOrderButton)
                              }
                              className="inline-flex items-center gap-1 h-7 px-2 rounded-md border border-[#DCE5EF] bg-white hover:bg-[#F8FBFE] text-[10.5px] font-semibold text-[#51637D] hover:text-[#17243D] cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Reset Bawaan</span>
                            </button>
                          </div>

                          {/* Formatting Toolbar */}
                          <div className="rounded-lg border border-[#DCE5EF] overflow-hidden bg-white">
                            <div className="px-2 py-1.5 bg-[#F8FAFC] border-b border-[#DCE5EF] flex flex-wrap items-center gap-1">
                              {(
                                [
                                  { id: 'bold', label: 'Tebal', icon: <Bold className="w-3 h-3" /> },
                                  { id: 'italic', label: 'Miring', icon: <Italic className="w-3 h-3" /> },
                                  { id: 'strike', label: 'Coret', icon: <Strikethrough className="w-3 h-3" /> },
                                  { id: 'monospace', label: 'Mono', icon: <Code className="w-3 h-3" /> },
                                  { id: 'bullet_list', label: 'Poin', icon: <List className="w-3 h-3" /> },
                                  { id: 'numbered_list', label: 'Nomor', icon: <ListOrdered className="w-3 h-3" /> },
                                  { id: 'newline', label: 'Baris', icon: <CornerDownLeft className="w-3 h-3" /> },
                                  { id: 'divider', label: 'Garis', icon: <Minus className="w-3 h-3" /> },
                                ] as const
                              ).map((act) => (
                                <button
                                  key={act.id}
                                  type="button"
                                  onClick={() => applyFormatToOrderTypeTemplate(act.id)}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded hover:bg-white border border-transparent hover:border-[#DCE5EF] text-[10.5px] font-semibold text-[#17243D] cursor-pointer"
                                >
                                  {act.icon}
                                  <span>{act.label}</span>
                                </button>
                              ))}
                              <button
                                type="button"
                                onClick={() => setShowOrderTypeEmojiPicker((v) => !v)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded hover:bg-white border border-transparent hover:border-[#DCE5EF] text-[10.5px] font-semibold text-[#17243D] cursor-pointer"
                              >
                                <Smile className="w-3 h-3" />
                                <span>Emoji</span>
                              </button>
                            </div>

                            {showOrderTypeEmojiPicker && (
                              <div className="px-2.5 py-2 bg-[#FAFBFD] border-b border-[#DCE5EF] flex flex-wrap gap-1">
                                {WHATSAPP_EMOJI_SHORTCUTS.map((em) => (
                                  <button
                                    key={em}
                                    type="button"
                                    onClick={() => {
                                      insertSnippetIntoOrderTypeTemplate(em);
                                      setShowOrderTypeEmojiPicker(false);
                                    }}
                                    className="w-6 h-6 rounded bg-white border border-[#DCE5EF] hover:border-[#00C98A] text-xs cursor-pointer"
                                  >
                                    {em}
                                  </button>
                                ))}
                              </div>
                            )}

                            <textarea
                              ref={orderTypeTemplateTextareaRef}
                              rows={5}
                              value={activeTemplateOrderButton.waMessageTemplate ?? ''}
                              onChange={(e) =>
                                handleUpdateOrderButton(activeTemplateOrderButton.id, {
                                  waMessageTemplate: e.target.value,
                                })
                              }
                              placeholder={
                                activeTemplateOrderButton.destination === 'direct_wa'
                                  ? `Halo {usaha}, saya ingin *${activeTemplateOrderButton.label}* untuk:\n• Produk: *{produk}*\n• Harga: {harga}\nMohon informasinya ya.`
                                  : `Kosongkan untuk memakai pembuka Global, atau tulis pembuka khusus untuk ${activeTemplateOrderButton.label}...`
                              }
                              className="w-full p-2.5 text-[11.5px] font-mono text-[#17243D] outline-none resize-y leading-relaxed"
                            />
                          </div>

                          {/* Quick Variable Chips */}
                          <div className="p-2.5 rounded-lg border border-[#DCE5EF] bg-[#F8FAFC] space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-1">
                              <span className="text-[10.5px] font-bold text-[#17243D]">
                                Sisipkan Variabel Dinamis
                              </span>
                              <span className="text-[10px] text-[#64748B]">
                                Baris variabel kosong otomatis dirapikan saat terkirim
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {[
                                { label: 'Nama Usaha', token: '{usaha}' },
                                { label: 'Nama Produk', token: '{produk}' },
                                { label: 'Harga Produk', token: '{harga}' },
                                { label: 'Varian', token: '{varian}' },
                                { label: 'Tipe Pesanan', token: '{tipe_order}' },
                                { label: 'Jumlah', token: '{qty}' },
                                { label: 'Catatan', token: '{catatan}' },
                              ].map((v) => (
                                <button
                                  key={v.token}
                                  type="button"
                                  onClick={() => insertSnippetIntoOrderTypeTemplate(v.token)}
                                  className="px-2 py-1 rounded-md bg-white border border-[#DCE5EF] hover:border-[#00C98A] hover:bg-[#ECFDF6] text-[10.5px] font-medium text-[#17243D] cursor-pointer"
                                >
                                  + {v.label}{' '}
                                  <span className="font-mono text-[#059669]">{v.token}</span>
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                      </div>
                    </section>
                    ) : (
                    /* Perpustakaan Templat Pesan WA — penuh 1 layar agar lega saat mengedit */
                    <section
                      ref={librarySectionRef}
                      className="bg-white rounded-2xl border border-[#C5DCDC] shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] flex flex-col lg:flex-1 min-h-0 overflow-hidden"
                    >
                      <div className="px-4 py-3 border-b border-[#D5E6E6] flex flex-wrap items-center justify-between gap-2 shrink-0">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-8 h-8 rounded-xl bg-[#E4F7F6] text-[#1F9D97] flex items-center justify-center shrink-0">
                            <BookOpen className="w-4 h-4" />
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h2 className="text-[12.5px] font-bold text-[#1F1D48] truncate">
                                Perpustakaan Templat Pesan WA
                              </h2>
                              <span className="px-2 py-0.5 rounded-full bg-[#E4F7F6] text-[10.5px] font-semibold text-[#1F9D97] tabular-nums">
                                {activeCategoryMeta.label} · {scopedTemplates.length} templat
                              </span>
                            </div>
                            <p data-hub-guide="true" className="text-[11px] text-[#5A7575] mt-0.5">
                              Simpan, edit, dan terapkan templat siap pakai ke tipe pesanan di Editor Format.
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <div className="inline-flex items-center p-0.5 rounded-lg bg-[#F0F5FA] border border-[#DCE5EF] gap-0.5">
                            <button
                              type="button"
                              onClick={() => setFormatSectionMode('editor')}
                              className="px-2.5 py-1 rounded-md text-[10.5px] font-semibold text-[#51637D] hover:text-[#17243D] cursor-pointer whitespace-nowrap"
                            >
                              Editor
                            </button>
                            <button
                              type="button"
                              onClick={() => setFormatSectionMode('library')}
                              className="px-2.5 py-1 rounded-md text-[10.5px] font-semibold bg-[#17243D] text-white cursor-pointer whitespace-nowrap"
                            >
                              Perpustakaan ({scopedTemplates.length})
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={handleResetCategoryTemplates}
                            title="Reset ke preset bawaan kategori ini"
                            className="inline-flex items-center justify-center w-7 h-7 rounded-md border border-[#DCE5EF] bg-white hover:bg-[#F8FBFE] text-[#51637D] hover:text-[#17243D] cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAddTemplate(currentPurpose)}
                            className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md bg-[#00C98A] hover:bg-[#00B37B] text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Templat Baru</span>
                          </button>
                        </div>
                      </div>

                      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-3">
                        {/* Selectable Template Cards for Active Category */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {scopedTemplates.map((tpl) => {
                            const isSel = activeTemplate?.id === tpl.id;
                            return (
                              <div
                                key={tpl.id}
                                onClick={() => setSelectedTemplateId(tpl.id)}
                                className={`p-2.5 rounded-lg border cursor-pointer transition-colors flex items-center justify-between gap-2 ${
                                  isSel
                                    ? 'border-[#00C98A] bg-[#ECFDF6]/70 ring-1 ring-[#00C98A]/20'
                                    : 'border-[#DCE5EF] bg-[#FAFBFD] hover:bg-white'
                                }`}
                              >
                                <div className="min-w-0">
                                  <div className="text-[11.5px] font-bold text-[#17243D] truncate">
                                    {tpl.name}
                                  </div>
                                  <div className="text-[10.5px] text-[#51637D] truncate">
                                    {WHATSAPP_TEMPLATE_TYPE_LABELS[tpl.type]}
                                  </div>
                                </div>
                                <div
                                  className="flex items-center gap-0.5 shrink-0"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <button
                                    type="button"
                                    title="Duplikat templat"
                                    onClick={() => handleDuplicateTemplate(tpl)}
                                    className="p-1 rounded hover:bg-white text-[#51637D] hover:text-[#17243D] cursor-pointer"
                                  >
                                    <Copy className="w-3.5 h-3.5" />
                                  </button>
                                  {scopedTemplates.length > 1 && (
                                    <button
                                      type="button"
                                      title="Hapus templat"
                                      onClick={() => handleDeleteTemplate(tpl.id)}
                                      className="p-1 rounded hover:bg-red-50 text-red-500 cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {activeTemplate && (
                          <div className="pt-3 border-t border-[#EEF3F8] space-y-3">
                            {/* Name & Type */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <div>
                                <label className="block text-[10.5px] font-semibold text-[#51637D] mb-1">
                                  Nama Templat
                                </label>
                                <input
                                  type="text"
                                  value={activeTemplate.name}
                                  onChange={(e) =>
                                    handleUpdateTemplate(activeTemplate.id, { name: e.target.value })
                                  }
                                  className="w-full h-8 px-2.5 rounded-md border border-[#DCE5EF] bg-white text-[11.5px] font-semibold text-[#17243D] outline-none focus:border-[#00C98A]"
                                />
                              </div>
                              <div>
                                <label className="block text-[10.5px] font-semibold text-[#51637D] mb-1">
                                  Jenis Templat
                                </label>
                                <select
                                  value={activeTemplate.type}
                                  onChange={(e) =>
                                    handleUpdateTemplate(activeTemplate.id, {
                                      type: e.target.value as WhatsappTemplateType,
                                    })
                                  }
                                  className="w-full h-8 px-2.5 rounded-md border border-[#DCE5EF] bg-white text-[11.5px] text-[#17243D] outline-none focus:border-[#00C98A] cursor-pointer"
                                >
                                  {TEMPLATE_TYPES.map((t) => (
                                    <option key={t} value={t}>
                                      {WHATSAPP_TEMPLATE_TYPE_LABELS[t]}
                                    </option>
                                  ))}
                                  {activeTemplate.type === 'checkout_keranjang' && (
                                    <option value="checkout_keranjang">
                                      {WHATSAPP_TEMPLATE_TYPE_LABELS.checkout_keranjang}
                                    </option>
                                  )}
                                </select>
                              </div>
                            </div>

                            {/* Quick Apply to Tipe Pesanan */}
                            {orderButtons.length > 0 && (
                              <div className="p-2.5 rounded-lg bg-[#F8FBFE] border border-[#DCE5EF] flex flex-wrap items-center justify-between gap-2">
                                <span className="text-[11px] font-semibold text-[#51637D]">
                                  Terapkan ke Tipe Pesanan:
                                </span>
                                <div className="flex items-center gap-1.5 flex-1 justify-end min-w-[180px]">
                                  <select
                                    value={libraryTargetOrderBtnId || orderButtons[0]?.id || ''}
                                    onChange={(e) => setLibraryTargetOrderBtnId(e.target.value)}
                                    className="h-7 px-2 rounded-md border border-[#DCE5EF] bg-white text-[11px] font-semibold text-[#17243D] outline-none focus:border-[#00C98A] max-w-[190px] cursor-pointer"
                                  >
                                    {orderButtons.map((btn) => (
                                      <option key={btn.id} value={btn.id}>
                                        {btn.label}
                                      </option>
                                    ))}
                                  </select>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleApplyLibraryTemplateToOrderButton(
                                        libraryTargetOrderBtnId || orderButtons[0]?.id || '',
                                        activeTemplate.body
                                      )
                                    }
                                    className="h-7 px-3 rounded-md bg-[#17243D] hover:bg-[#233659] text-white text-[10.5px] font-semibold cursor-pointer shrink-0"
                                  >
                                    Terapkan
                                  </button>
                                </div>
                                {libraryApplyFeedback && (
                                  <div className="w-full text-[10.5px] font-semibold text-[#059669] flex items-center gap-1">
                                    <Check className="w-3 h-3" />
                                    <span>{libraryApplyFeedback}</span>
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Compact Formatting Toolbar + Textarea */}
                            <div className="rounded-lg border border-[#DCE5EF] overflow-hidden bg-white">
                              <div className="px-2 py-1.5 bg-[#F8FAFC] border-b border-[#DCE5EF] flex flex-wrap items-center gap-1">
                                {(
                                  [
                                    { id: 'bold', label: 'Tebal', title: 'Tebal (*teks*)', icon: <Bold className="w-3 h-3" /> },
                                    { id: 'italic', label: 'Miring', title: 'Miring (_teks_)', icon: <Italic className="w-3 h-3" /> },
                                    { id: 'strike', label: 'Coret', title: 'Coret (~teks~)', icon: <Strikethrough className="w-3 h-3" /> },
                                    { id: 'bullet_list', label: 'Poin', title: 'Daftar Poin', icon: <List className="w-3 h-3" /> },
                                    { id: 'numbered_list', label: 'Nomor', title: 'Daftar Nomor', icon: <ListOrdered className="w-3 h-3" /> },
                                    { id: 'divider', label: 'Garis', title: 'Garis Pemisah', icon: <Minus className="w-3 h-3" /> },
                                  ] as const
                                ).map((act) => (
                                  <button
                                    key={act.id}
                                    type="button"
                                    title={act.title}
                                    onClick={() => applyFormatToActiveTemplate(act.id)}
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded hover:bg-white border border-transparent hover:border-[#DCE5EF] text-[10.5px] font-semibold text-[#17243D] cursor-pointer"
                                  >
                                    {act.icon}
                                    <span>{act.label}</span>
                                  </button>
                                ))}
                                <button
                                  type="button"
                                  title="Sisipkan Emoji"
                                  onClick={() => setShowEmojiPicker((v) => !v)}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded hover:bg-white border border-transparent hover:border-[#DCE5EF] text-[10.5px] font-semibold text-[#17243D] cursor-pointer"
                                >
                                  <Smile className="w-3 h-3" />
                                  <span>Emoji</span>
                                </button>
                              </div>

                              {showEmojiPicker && (
                                <div className="px-2.5 py-2 bg-[#FAFBFD] border-b border-[#DCE5EF] flex flex-wrap gap-1">
                                  {WHATSAPP_EMOJI_SHORTCUTS.map((em) => (
                                    <button
                                      key={em}
                                      type="button"
                                      onClick={() => {
                                        insertSnippetIntoActiveTemplate(em);
                                        setShowEmojiPicker(false);
                                      }}
                                      className="w-6 h-6 rounded bg-white border border-[#DCE5EF] hover:border-[#00C98A] text-xs cursor-pointer"
                                    >
                                      {em}
                                    </button>
                                  ))}
                                </div>
                              )}

                              <textarea
                                ref={templateTextareaRef}
                                rows={5}
                                value={activeTemplate.body}
                                onChange={(e) =>
                                  handleUpdateTemplate(activeTemplate.id, { body: e.target.value })
                                }
                                placeholder="Tulis templat pesan WhatsApp di sini..."
                                className="w-full p-2.5 text-[11.5px] font-mono text-[#17243D] outline-none resize-y leading-relaxed"
                              />
                            </div>

                            {/* Compact Dynamic Variable Picker */}
                            <div className="p-2.5 rounded-lg border border-[#DCE5EF] bg-[#F8FAFC] space-y-1.5">
                              <div className="flex flex-wrap items-center justify-between gap-1.5">
                                <span className="text-[10.5px] font-bold text-[#17243D]">
                                  Variabel Dinamis
                                </span>
                                <div className="flex flex-wrap gap-1">
                                  {WHATSAPP_VARIABLE_GROUPS.map((grp) => (
                                    <button
                                      key={grp.id}
                                      type="button"
                                      onClick={() => setSelectedVarGroup(grp.id)}
                                      className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                                        selectedVarGroup === grp.id
                                          ? 'bg-[#17243D] text-white'
                                          : 'bg-white border border-[#DCE5EF] text-[#51637D] hover:text-[#17243D]'
                                      }`}
                                    >
                                      {grp.label}
                                    </button>
                                  ))}
                                </div>
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {activeVarGroupObj.items.map((item) => (
                                  <button
                                    key={item.key}
                                    type="button"
                                    onClick={() => insertSnippetIntoActiveTemplate(item.token)}
                                    className="px-2 py-0.5 rounded-md bg-white border border-[#DCE5EF] hover:border-[#00C98A] hover:bg-[#ECFDF6] text-[10.5px] font-medium text-[#17243D] cursor-pointer"
                                    title={`Sisipkan ${item.token}`}
                                  >
                                    + {item.label}
                                  </button>
                                ))}
                              </div>
                            </div>

                            {/* Compact Rendered Preview */}
                            <div className="rounded-lg border border-[#DCE5EF] bg-[#E5DDD5] p-3 space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10.5px] font-bold text-[#075E54]">
                                  Pratinjau Templat
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleCopyWaMessage(renderedActiveTemplatePreview)}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/90 hover:bg-white border border-[#CBD5E1] text-[10px] font-semibold text-[#17243D] cursor-pointer"
                                >
                                  {copiedWaPreview ? (
                                    <>
                                      <Check className="w-2.5 h-2.5 text-[#00A873]" />
                                      <span>Tersalin</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-2.5 h-2.5" />
                                      <span>Salin</span>
                                    </>
                                  )}
                                </button>
                              </div>
                              <div className="bg-[#DCF8C6] text-[#111827] rounded-xl rounded-tr-xs px-3 py-2 text-[11px] leading-relaxed whitespace-pre-wrap break-words shadow-2xs">
                                {renderedActiveTemplatePreview
                                  ? renderWhatsappFormattedText(renderedActiveTemplatePreview)
                                  : 'Isi templat untuk melihat pratinjau.'}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </section>
                    )}
                  </div>
                );
              })()
            ) : activeTab === 'kapsul' ? (
              isConsultOnly ? (
                <div className="lg:flex-1 min-h-0 overflow-y-auto overscroll-contain">
                  <ConsultCenterSettingsPanel
                    consult={consultCenter}
                    onChange={updateConsultCenter}
                  />
                </div>
              ) : (
                <>
                  {isCombinedTrack && (
                    <div className="shrink-0">
                      <CombinedCenterSettingsPanel
                        combined={combinedCenter}
                        shoppingCount={shoppingEntries.length}
                        consultCount={consultationEntries.length}
                        onChange={updateCombinedCenter}
                      />
                    </div>
                  )}

                  <div className="lg:flex-1 min-h-0 flex flex-col gap-3 lg:overflow-hidden">
                    {/* Card Gabungan: Tampilan Pop-Up (Profil Usaha Floating Card Style) */}
                    <div className="px-1 pt-0.5 flex items-center justify-between gap-3 shrink-0">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-8 h-8 rounded-xl bg-white border border-[#C5DCDC] shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] text-[#1F9D97] flex items-center justify-center shrink-0">
                          <ShoppingBag className="w-4 h-4" />
                        </span>
                        <h2 className="text-[12.5px] font-bold text-[#1F1D48] truncate">
                          Tampilan Pop-Up
                        </h2>
                      </div>
                      <ToggleSwitch
                        checked={checkout.floatingCartEnabled !== false}
                        onChange={(val) => updateCheckout({ floatingCartEnabled: val })}
                        label="Aktifkan Pop-Up Pesanan"
                      />
                    </div>
                    <section className="bg-white rounded-2xl border border-[#C5DCDC] shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] flex flex-col lg:flex-1 min-h-0 overflow-hidden">

                      {checkout.floatingCartEnabled !== false && (
                        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 space-y-3">
                          {/* Simulasi Pop-Up: header kiri + tipe order di kanan */}
                          <div className="space-y-2 pb-3 border-b border-[#EEF3F8]">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-[11.5px] font-bold text-[#17243D] shrink-0">
                                Simulasi Pop-Up
                              </span>

                              {loopOrderButtons.length > 0 && (
                                <div className="flex flex-wrap items-center justify-end gap-1">
                                  {capsuleConditionMode === 'single'
                                    ? loopOrderButtons.map((btn) => {
                                        const sel = effectiveCapsuleSingleTypeId === btn.id;
                                        return (
                                          <button
                                            key={btn.id}
                                            type="button"
                                            onClick={() => setCapsuleSingleTypeId(btn.id)}
                                            className={`h-6 px-2 rounded-md text-[10.5px] font-semibold border transition-colors cursor-pointer ${
                                              sel
                                                ? 'bg-[#17243D] text-white border-[#17243D]'
                                                : 'bg-[#F8FBFE] text-[#51637D] border-[#DCE5EF] hover:border-[#00C98A]'
                                            }`}
                                          >
                                            {btn.label}
                                          </button>
                                        );
                                      })
                                    : loopOrderButtons.map((btn) => {
                                        const checked = effectiveCapsuleCombinedTypeIds.includes(
                                          btn.id
                                        );
                                        return (
                                          <button
                                            key={btn.id}
                                            type="button"
                                            onClick={() => {
                                              const cur = effectiveCapsuleCombinedTypeIds;
                                              if (checked) {
                                                if (cur.length <= 1) return;
                                                setCapsuleCombinedTypeIds(
                                                  cur.filter((id) => id !== btn.id)
                                                );
                                              } else {
                                                setCapsuleCombinedTypeIds([...cur, btn.id]);
                                              }
                                            }}
                                            className={`inline-flex items-center gap-1 h-6 px-2 rounded-md text-[10.5px] font-semibold border transition-colors cursor-pointer ${
                                              checked
                                                ? 'bg-[#ECFDF6] text-[#059669] border-[#00C98A]'
                                                : 'bg-white text-[#51637D] border-[#DCE5EF] hover:border-[#8FA4BF]'
                                            }`}
                                          >
                                            <Check
                                              className={`w-2.5 h-2.5 ${
                                                checked ? 'text-[#00A873]' : 'text-transparent'
                                              }`}
                                            />
                                            <span>{btn.label}</span>
                                          </button>
                                        );
                                      })}
                                </div>
                              )}
                            </div>

                            {loopOrderButtons.length === 0 ? (
                              <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FBFE] p-3 text-center space-y-1">
                                <div className="text-[11px] font-bold text-[#17243D]">
                                  Belum ada tipe order yang pakai Pop-Up Pesanan nih
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setJalurSubTab('tipe');
                                    handleTabSwitch('jalur');
                                  }}
                                  className="text-[10.5px] font-semibold text-[#00A873] hover:underline cursor-pointer"
                                >
                                  Atur dulu di Tipe &amp; Tombol →
                                </button>
                              </div>
                            ) : (
                              (() => {
                                const fd = checkout.floatingCartDisplay;
                                const fallbackActionLabel =
                                  checkout.floatingCartLabel || 'Lihat Pesanan';

                                const singleIcon = fd?.singleIcon ?? 'shopping-bag';
                                const singleUnit =
                                  fd?.singleItemUnit !== undefined
                                    ? fd.singleItemUnit.trim()
                                    : 'item';
                                const singleActionLabel =
                                  fd?.singleActionLabel !== undefined
                                    ? fd.singleActionLabel
                                    : fallbackActionLabel;
                                const singleActionIcon = fd?.singleActionIcon;

                                const combinedIcon =
                                  fd?.combinedIcon ?? fd?.singleIcon ?? 'shopping-bag';
                                const combinedBadgeText = resolveFloatingCartCombinedBadge(
                                  fd?.combinedBadgeLabel,
                                  capsuleCombinedSummary.orderTypeSummary.length
                                );
                                const combinedUnit =
                                  fd?.combinedItemUnit !== undefined
                                    ? fd.combinedItemUnit.trim()
                                    : 'item';
                                const showCombinedOrderTypes =
                                  fd?.combinedShowOrderTypes !== false;
                                const combinedHasConfirm =
                                  capsuleCombinedSummary.orderTypeSummary.some(
                                    (t) => t.confirmOnly
                                  );
                                const combinedTotalText = resolveFloatingCartCombinedTotal(
                                  capsuleCombinedSummary.totalAmount,
                                  capsuleCombinedSummary.count,
                                  combinedHasConfirm,
                                  fd
                                );
                                const combinedActionLabel =
                                  fd?.combinedActionLabel !== undefined
                                    ? fd.combinedActionLabel
                                    : fallbackActionLabel;
                                const combinedActionIcon = fd?.combinedActionIcon;

                                return (
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    {/* Mini Card 1: Tunggal */}
                                    <div
                                      onClick={() => setCapsuleConditionMode('single')}
                                      className={`rounded-lg border p-1.5 space-y-1.5 cursor-pointer transition-all ${
                                        capsuleConditionMode === 'single'
                                          ? 'border-[#17243D] bg-[#F8FBFE] ring-1 ring-[#17243D]/15'
                                          : 'border-[#DCE5EF] bg-white hover:border-[#BFD0E2]'
                                      }`}
                                    >
                                      <div className="flex items-center justify-between gap-1 px-0.5">
                                        <span className="text-[10px] font-bold text-[#17243D]">
                                          Tunggal
                                        </span>
                                        <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-[#EEF4FA] text-[#51637D]">
                                          1 Tipe
                                        </span>
                                      </div>
                                      {(() => {
                                        const st = fd?.popupStyle ?? 'capsule';
                                        const accent = checkout.floatingCartBg || '#059669';
                                        const light = st === 'modern_card' || st === 'outline_clean';
                                        const glass = st === 'glass';
                                        const dark = st === 'neon_dark';
                                        const compact = st === 'compact_badge';
                                        return (
                                      <div
                                        style={{
                                          backgroundColor: light
                                            ? '#FFFFFF'
                                            : glass
                                            ? 'rgba(15,23,42,0.78)'
                                            : dark
                                            ? '#0F172A'
                                            : accent,
                                          color: light ? '#0F172A' : '#FFFFFF',
                                          border:
                                            st === 'outline_clean'
                                              ? `1.5px solid ${accent}`
                                              : st === 'modern_card'
                                              ? '1px solid #E2E8F0'
                                              : glass
                                              ? '1px solid rgba(255,255,255,0.22)'
                                              : undefined,
                                        }}
                                        className={`${
                                          st === 'modern_card' || glass || dark
                                            ? 'rounded-xl'
                                            : 'rounded-full'
                                        } px-2 py-1 flex items-center justify-between gap-1.5 shadow-xs ${
                                          compact ? 'max-w-[155px] ml-auto' : ''
                                        }`}
                                      >
                                        <div className="flex items-center gap-1.5 min-w-0">
                                          {singleIcon !== 'none' && (
                                            <span
                                              style={{
                                                backgroundColor: light
                                                  ? `${accent}1A`
                                                  : glass || dark
                                                  ? accent
                                                  : 'rgba(255,255,255,0.2)',
                                                color: light ? accent : '#FFFFFF',
                                              }}
                                              className="relative w-5 h-5 rounded-full flex items-center justify-center shrink-0"
                                            >
                                              <OrderButtonIcon
                                                icon={singleIcon}
                                                className="w-2.5 h-2.5"
                                              />
                                              {compact && (
                                                <span className="absolute -top-1 -right-1 min-w-[12px] h-[12px] px-0.5 rounded-full bg-white text-[#0F172A] text-[7.5px] font-black flex items-center justify-center leading-none">
                                                  {capsuleSingleSummary.count}
                                                </span>
                                              )}
                                            </span>
                                          )}
                                          <div className="min-w-0 leading-tight">
                                            <div className="flex items-center gap-1">
                                              <span className="px-1 py-0.5 rounded bg-white/20 text-[8.5px] font-bold truncate max-w-[78px] leading-none">
                                                {capsuleSingleSummary.orderTypeSummary[0]?.label ||
                                                  'Pesanan'}
                                              </span>
                                              <span className="text-[8.5px] text-white/90 tabular-nums whitespace-nowrap leading-none">
                                                {singleUnit
                                                  ? `${capsuleSingleSummary.count} ${singleUnit}`
                                                  : capsuleSingleSummary.count}
                                              </span>
                                            </div>
                                            <div className="text-[10px] font-bold tabular-nums truncate mt-0.5">
                                              {capsuleSingleSummary.totalAmount > 0
                                                ? formatRupiah(capsuleSingleSummary.totalAmount)
                                                : (fd?.combinedConfirmLabel ?? '').trim() ||
                                                  'Konfirmasi Admin'}
                                            </div>
                                          </div>
                                        </div>
                                        {(singleActionLabel.trim() !== '' ||
                                          singleActionIcon !== 'none') && (
                                          <span className="inline-flex items-center gap-0.5 text-[9px] font-bold shrink-0 whitespace-nowrap">
                                            {singleActionLabel.trim() !== '' && (
                                              <span>{singleActionLabel}</span>
                                            )}
                                            {singleActionIcon === undefined ? (
                                              <Check className="w-2.5 h-2.5 shrink-0" />
                                            ) : singleActionIcon !== 'none' ? (
                                              <OrderButtonIcon
                                                icon={singleActionIcon}
                                                className="w-2.5 h-2.5 shrink-0"
                                              />
                                            ) : null}
                                          </span>
                                        )}
                                      </div>
                                        );
                                      })()}
                                    </div>

                                    {/* Mini Card 2: Gabungan */}
                                    <div
                                      onClick={() => setCapsuleConditionMode('combined')}
                                      className={`rounded-lg border p-1.5 space-y-1.5 cursor-pointer transition-all ${
                                        capsuleConditionMode === 'combined'
                                          ? 'border-[#00C98A] bg-[#ECFDF6]/40 ring-1 ring-[#00C98A]/25'
                                          : 'border-[#DCE5EF] bg-white hover:border-[#BFD0E2]'
                                      }`}
                                    >
                                      <div className="flex items-center justify-between gap-1 px-0.5">
                                        <span className="text-[10px] font-bold text-[#17243D]">
                                          Gabungan
                                        </span>
                                        <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-[#ECFDF6] text-[#059669]">
                                          {capsuleCombinedSummary.orderTypeSummary.length} Tipe
                                        </span>
                                      </div>
                                      <div
                                        style={{
                                          backgroundColor: checkout.floatingCartBg || '#059669',
                                        }}
                                        className="rounded-xl px-2 py-1 text-white flex items-center justify-between gap-1.5 shadow-xs"
                                      >
                                        <div className="flex items-center gap-1.5 min-w-0">
                                          {combinedIcon !== 'none' && (
                                            <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                                              <OrderButtonIcon
                                                icon={combinedIcon}
                                                className="w-2.5 h-2.5 text-white"
                                              />
                                            </span>
                                          )}
                                          <div className="min-w-0 leading-tight">
                                            <div className="flex items-center gap-1">
                                              {combinedBadgeText && (
                                                <span className="px-1 py-0.5 rounded bg-white/20 text-[8.5px] font-bold whitespace-nowrap truncate max-w-[92px] leading-none">
                                                  {combinedBadgeText}
                                                </span>
                                              )}
                                              <span className="text-[8.5px] text-white/90 tabular-nums whitespace-nowrap leading-none">
                                                {combinedUnit
                                                  ? `${capsuleCombinedSummary.count} ${combinedUnit}`
                                                  : capsuleCombinedSummary.count}
                                              </span>
                                            </div>
                                            {showCombinedOrderTypes && (
                                              <div className="text-[8.5px] text-white/85 truncate mt-0.5 leading-tight">
                                                {capsuleCombinedSummary.orderTypeSummary
                                                  .map((t) => `${t.label} (${t.count})`)
                                                  .join(' · ')}
                                              </div>
                                            )}
                                            {combinedTotalText !== null && (
                                              <div className="text-[10px] font-bold tabular-nums truncate">
                                                {combinedTotalText}
                                              </div>
                                            )}
                                          </div>
                                        </div>
                                        {(combinedActionLabel.trim() !== '' ||
                                          combinedActionIcon !== 'none') && (
                                          <span className="inline-flex items-center gap-0.5 text-[9px] font-bold shrink-0 whitespace-nowrap">
                                            {combinedActionLabel.trim() !== '' && (
                                              <span>{combinedActionLabel}</span>
                                            )}
                                            {combinedActionIcon === undefined ? (
                                              <Check className="w-2.5 h-2.5 shrink-0" />
                                            ) : combinedActionIcon !== 'none' ? (
                                              <OrderButtonIcon
                                                icon={combinedActionIcon}
                                                className="w-2.5 h-2.5 shrink-0"
                                              />
                                            ) : null}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                );
                              })()
                            )}
                          </div>

                          {/* Pengaturan Tampilan Tombol Pop-Up (Tunggal & Gabungan) */}
                          {(() => {
                            const fd: FloatingCartDisplayConfig =
                              checkout.floatingCartDisplay ?? {};
                            const updateFloatingDisplay = (
                              patch: Partial<FloatingCartDisplayConfig>
                            ) =>
                              updateCheckout({
                                floatingCartDisplay: {
                                  ...fd,
                                  ...patch,
                                },
                              });
                            const unitPresets = ['item', 'menu', 'porsi', 'produk'];
                            const fallbackActionLabel =
                              checkout.floatingCartLabel ?? 'Lihat Pesanan';
                            const singleIconVal: OrderButtonIconId =
                              fd.singleIcon ?? 'shopping-bag';
                            const singleUnitVal =
                              fd.singleItemUnit !== undefined ? fd.singleItemUnit : 'item';
                            const singleActionLabelVal =
                              fd.singleActionLabel !== undefined
                                ? fd.singleActionLabel
                                : fallbackActionLabel;
                            const singleActionIconVal: OrderButtonIconId =
                              fd.singleActionIcon ?? 'check-circle';

                            const combinedIconVal: OrderButtonIconId =
                              fd.combinedIcon ?? fd.singleIcon ?? 'shopping-bag';
                            const combinedBadgeVal =
                              fd.combinedBadgeLabel !== undefined
                                ? fd.combinedBadgeLabel
                                : 'Gabungan {n} Tipe';
                            const combinedUnitVal =
                              fd.combinedItemUnit !== undefined ? fd.combinedItemUnit : 'item';
                            const combinedShowTypesVal = fd.combinedShowOrderTypes !== false;
                            const combinedTotalModeVal: FloatingCartCombinedTotalMode =
                              fd.combinedTotalMode ?? 'auto';
                            const combinedConfirmLabelVal = fd.combinedConfirmLabel ?? '';
                            const confirmLabelPresets = [
                              'Konfirmasi',
                              'List Pertanyaan',
                              'Tanya Admin',
                              'Konsultasi',
                              'Cek Jadwal',
                            ];
                            const combinedActionLabelVal =
                              fd.combinedActionLabel !== undefined
                                ? fd.combinedActionLabel
                                : fallbackActionLabel;
                            const combinedActionIconVal: OrderButtonIconId =
                              fd.combinedActionIcon ?? 'check-circle';

                            const resolvedConfirmSuffix =
                              combinedConfirmLabelVal.trim() || 'Konfirmasi';
                            const totalModeOptions: Array<{
                              id: FloatingCartCombinedTotalMode;
                              label: string;
                            }> = [
                              { id: 'auto', label: `Rp + ${resolvedConfirmSuffix}` },
                              { id: 'total_only', label: 'Total Rp Saja' },
                              {
                                id: 'confirm_only',
                                label:
                                  combinedConfirmLabelVal.trim() || 'Konfirmasi Admin',
                              },
                              { id: 'custom', label: 'Teks Kustom' },
                              { id: 'hidden', label: 'Sembunyikan' },
                            ];

                            return (
                              <div className="rounded-lg border border-[#DCE5EF] bg-[#F8FBFE] overflow-hidden">
                                <div className="px-3 py-2 border-b border-[#DCE5EF] bg-white flex flex-wrap items-center justify-between gap-2">
                                  <span className="text-[11.5px] font-bold text-[#17243D]">
                                    Tampilan Tombol Pop-Up
                                  </span>
                                  <div className="inline-flex items-center p-0.5 rounded-md bg-[#F0F5FA] border border-[#DCE5EF] gap-0.5">
                                    <button
                                      type="button"
                                      onClick={() => setCapsuleConditionMode('single')}
                                      className={`h-6 px-2.5 rounded text-[10.5px] font-semibold transition-colors cursor-pointer ${
                                        capsuleConditionMode === 'single'
                                          ? 'bg-[#17243D] text-white'
                                          : 'text-[#51637D] hover:text-[#17243D]'
                                      }`}
                                    >
                                      Tunggal
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setCapsuleConditionMode('combined')}
                                      className={`h-6 px-2.5 rounded text-[10.5px] font-semibold transition-colors cursor-pointer ${
                                        capsuleConditionMode === 'combined'
                                          ? 'bg-[#00C98A] text-white'
                                          : 'text-[#51637D] hover:text-[#17243D]'
                                      }`}
                                    >
                                      Gabungan
                                    </button>
                                  </div>
                                </div>

                                {/* Pilihan Style Pop-up */}
                                <div className="px-3 py-2.5 border-b border-[#DCE5EF] bg-white/70 space-y-1.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <label className="text-[10.5px] font-bold text-[#17243D]">
                                      Style Pop-up
                                    </label>
                                    <span className="text-[9.5px] font-semibold text-[#64748B]">
                                      6 gaya tampilan
                                    </span>
                                  </div>
                                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                                    {(
                                      [
                                        { id: 'capsule', label: 'Kapsul Solid' },
                                        { id: 'modern_card', label: 'Kartu Modern' },
                                        { id: 'glass', label: 'Glass Elegan' },
                                        { id: 'compact_badge', label: 'Ikon + Angka' },
                                        { id: 'neon_dark', label: 'Gelap Kontras' },
                                        { id: 'outline_clean', label: 'Garis Minimalis' },
                                      ] as Array<{ id: FloatingCartPopupStyle; label: string }>
                                    ).map((styleOpt) => {
                                      const activeStyle = (fd.popupStyle ?? 'capsule') === styleOpt.id;
                                      const accent = checkout.floatingCartBg || '#059669';
                                      return (
                                        <button
                                          key={styleOpt.id}
                                          type="button"
                                          onClick={() =>
                                            updateFloatingDisplay({ popupStyle: styleOpt.id })
                                          }
                                          className={`p-1.5 rounded-lg border text-left transition-all cursor-pointer space-y-1.5 ${
                                            activeStyle
                                              ? 'border-[#00A873] bg-[#ECFDF6]/70 ring-1 ring-[#00A873]/25'
                                              : 'border-[#DCE5EF] bg-white hover:border-[#BFD0E2]'
                                          }`}
                                        >
                                          {/* Mini visual preview of each Style Pop-up */}
                                          <div className="h-6 flex items-center justify-center px-0.5">
                                            {styleOpt.id === 'capsule' && (
                                              <div
                                                style={{ backgroundColor: accent }}
                                                className="w-full h-4.5 rounded-full px-1.5 flex items-center justify-between"
                                              >
                                                <span className="w-2.5 h-2.5 rounded-full bg-white/30" />
                                                <span className="w-7 h-1.5 rounded-full bg-white/80" />
                                              </div>
                                            )}
                                            {styleOpt.id === 'modern_card' && (
                                              <div className="w-full h-5 rounded-md bg-white border border-slate-200 px-1 flex items-center justify-between shadow-2xs">
                                                <span
                                                  style={{ backgroundColor: `${accent}25` }}
                                                  className="w-2.5 h-2.5 rounded-full"
                                                />
                                                <span
                                                  style={{ backgroundColor: accent }}
                                                  className="w-6 h-2.5 rounded-full"
                                                />
                                              </div>
                                            )}
                                            {styleOpt.id === 'glass' && (
                                              <div className="w-full h-5 rounded-md bg-slate-900/75 border border-white/25 px-1 flex items-center justify-between">
                                                <span
                                                  style={{ backgroundColor: accent }}
                                                  className="w-2.5 h-2.5 rounded-full"
                                                />
                                                <span
                                                  style={{ backgroundColor: accent }}
                                                  className="w-6 h-2.5 rounded-full"
                                                />
                                              </div>
                                            )}
                                            {styleOpt.id === 'compact_badge' && (
                                              <div
                                                style={{ backgroundColor: accent }}
                                                className="h-5 px-2 rounded-full flex items-center gap-1 ml-auto"
                                              >
                                                <span className="w-2.5 h-2.5 rounded-full bg-white text-[7px] font-black text-slate-900 flex items-center justify-center">
                                                  2
                                                </span>
                                                <span className="w-5 h-1.5 rounded-full bg-white/85" />
                                              </div>
                                            )}
                                            {styleOpt.id === 'neon_dark' && (
                                              <div className="w-full h-5 rounded-md bg-[#0F172A] px-1 flex items-center justify-between">
                                                <span
                                                  style={{ backgroundColor: accent }}
                                                  className="w-2.5 h-2.5 rounded-full"
                                                />
                                                <span
                                                  style={{ backgroundColor: accent }}
                                                  className="w-6 h-2.5 rounded-full"
                                                />
                                              </div>
                                            )}
                                            {styleOpt.id === 'outline_clean' && (
                                              <div
                                                style={{ borderColor: accent }}
                                                className="w-full h-4.5 rounded-full bg-white border-[1.5px] px-1 flex items-center justify-between"
                                              >
                                                <span
                                                  style={{ backgroundColor: `${accent}25` }}
                                                  className="w-2.5 h-2.5 rounded-full"
                                                />
                                                <span
                                                  style={{ backgroundColor: accent }}
                                                  className="w-6 h-2.5 rounded-full"
                                                />
                                              </div>
                                            )}
                                          </div>
                                          <div className="flex items-center justify-between gap-1">
                                            <span
                                              className={`text-[10px] font-bold truncate ${
                                                activeStyle ? 'text-[#047857]' : 'text-[#17243D]'
                                              }`}
                                            >
                                              {styleOpt.label}
                                            </span>
                                            {activeStyle && (
                                              <Check className="w-3 h-3 text-[#00A873] shrink-0" />
                                            )}
                                          </div>
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>

                                {capsuleConditionMode === 'single' ? (
                                  <div className="p-3 space-y-2.5">
                                    {/* 1. Ikon Utama */}
                                    <div className="space-y-1">
                                      <label className="block text-[10.5px] font-semibold text-[#51637D]">
                                        Ikon Tombol
                                      </label>
                                      <div className="flex flex-wrap items-center gap-1">
                                        {ORDER_BUTTON_ICON_OPTIONS.map((opt) => {
                                          const active = singleIconVal === opt.id;
                                          const isNone = opt.id === 'none';
                                          return (
                                            <button
                                              key={`popup-single-icon-${opt.id}`}
                                              type="button"
                                              onClick={() =>
                                                updateFloatingDisplay({ singleIcon: opt.id })
                                              }
                                              title={opt.label}
                                              aria-label={opt.label}
                                              className={`inline-flex items-center justify-center rounded-md border transition-colors cursor-pointer ${
                                                isNone
                                                  ? 'h-6 px-1.5 text-[9.5px] font-semibold'
                                                  : 'w-6 h-6'
                                              } ${
                                                active
                                                  ? 'bg-[#17243D] text-white border-[#17243D]'
                                                  : 'bg-white text-[#51637D] border-[#DCE5EF] hover:border-[#00C98A] hover:text-[#17243D]'
                                              }`}
                                            >
                                              {isNone ? (
                                                <span>Tanpa</span>
                                              ) : (
                                                <OrderButtonIcon
                                                  icon={opt.id}
                                                  className="w-3 h-3 shrink-0"
                                                />
                                              )}
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </div>

                                    {/* 2. Label Satuan Item & Teks Lihat Pesanan */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                      <div className="space-y-1">
                                        <label className="block text-[10.5px] font-semibold text-[#51637D]">
                                          Teks Satuan Item (3 {singleUnitVal || 'item'})
                                        </label>
                                        <input
                                          type="text"
                                          value={singleUnitVal}
                                          onChange={(e) =>
                                            updateFloatingDisplay({
                                              singleItemUnit: e.target.value,
                                            })
                                          }
                                          placeholder="Contoh: item, menu, porsi"
                                          className="w-full h-7 px-2 text-[11px] rounded-md border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                                        />
                                        <div className="flex flex-wrap gap-1">
                                          {unitPresets.map((u) => (
                                            <button
                                              key={`su-${u}`}
                                              type="button"
                                              onClick={() =>
                                                updateFloatingDisplay({ singleItemUnit: u })
                                              }
                                              className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border cursor-pointer ${
                                                singleUnitVal.trim().toLowerCase() === u
                                                  ? 'bg-[#ECFDF6] border-[#00C98A] text-[#059669]'
                                                  : 'bg-white border-[#DCE5EF] text-[#64748B] hover:text-[#17243D]'
                                              }`}
                                            >
                                              {u}
                                            </button>
                                          ))}
                                        </div>
                                      </div>

                                      <div className="space-y-1">
                                        <label className="block text-[10.5px] font-semibold text-[#51637D]">
                                          Teks Lihat Pesanan
                                        </label>
                                        <input
                                          type="text"
                                          value={singleActionLabelVal}
                                          onChange={(e) =>
                                            updateFloatingDisplay({
                                              singleActionLabel: e.target.value,
                                            })
                                          }
                                          placeholder="Lihat Pesanan (kosongkan jika hanya ikon)"
                                          className="w-full h-7 px-2 text-[11px] rounded-md border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                                        />
                                      </div>
                                    </div>

                                    {/* 3. Ikon Lihat Pesanan */}
                                    <div className="space-y-1">
                                      <label className="block text-[10.5px] font-semibold text-[#51637D]">
                                        Ikon Lihat Pesanan
                                      </label>
                                      <div className="flex flex-wrap items-center gap-1">
                                        {ORDER_BUTTON_ICON_OPTIONS.map((opt) => {
                                          const active = singleActionIconVal === opt.id;
                                          const isNone = opt.id === 'none';
                                          return (
                                            <button
                                              key={`popup-single-act-icon-${opt.id}`}
                                              type="button"
                                              onClick={() =>
                                                updateFloatingDisplay({ singleActionIcon: opt.id })
                                              }
                                              title={opt.label}
                                              aria-label={opt.label}
                                              className={`inline-flex items-center justify-center rounded-md border transition-colors cursor-pointer ${
                                                isNone
                                                  ? 'h-6 px-1.5 text-[9.5px] font-semibold'
                                                  : 'w-6 h-6'
                                              } ${
                                                active
                                                  ? 'bg-[#17243D] text-white border-[#17243D]'
                                                  : 'bg-white text-[#51637D] border-[#DCE5EF] hover:border-[#00C98A] hover:text-[#17243D]'
                                              }`}
                                            >
                                              {isNone ? (
                                                <span>Tanpa</span>
                                              ) : (
                                                <OrderButtonIcon
                                                  icon={opt.id}
                                                  className="w-3 h-3 shrink-0"
                                                />
                                              )}
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="p-3 space-y-2.5">
                                    {/* 1. Ikon Utama */}
                                    <div className="space-y-1">
                                      <label className="block text-[10.5px] font-semibold text-[#51637D]">
                                        Ikon Tombol
                                      </label>
                                      <div className="flex flex-wrap items-center gap-1">
                                        {ORDER_BUTTON_ICON_OPTIONS.map((opt) => {
                                          const active = combinedIconVal === opt.id;
                                          const isNone = opt.id === 'none';
                                          return (
                                            <button
                                              key={`popup-comb-icon-${opt.id}`}
                                              type="button"
                                              onClick={() =>
                                                updateFloatingDisplay({ combinedIcon: opt.id })
                                              }
                                              title={opt.label}
                                              aria-label={opt.label}
                                              className={`inline-flex items-center justify-center rounded-md border transition-colors cursor-pointer ${
                                                isNone
                                                  ? 'h-6 px-1.5 text-[9.5px] font-semibold'
                                                  : 'w-6 h-6'
                                              } ${
                                                active
                                                  ? 'bg-[#17243D] text-white border-[#17243D]'
                                                  : 'bg-white text-[#51637D] border-[#DCE5EF] hover:border-[#00C98A] hover:text-[#17243D]'
                                              }`}
                                            >
                                              {isNone ? (
                                                <span>Tanpa</span>
                                              ) : (
                                                <OrderButtonIcon
                                                  icon={opt.id}
                                                  className="w-3 h-3 shrink-0"
                                                />
                                              )}
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </div>

                                    {/* 2. Gabungan Tipe & Satuan Item */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                      <div className="space-y-1">
                                        <div className="flex items-center justify-between gap-1">
                                          <label className="text-[10.5px] font-semibold text-[#51637D]">
                                            Label Gabungan Tipe
                                          </label>
                                          <span className="text-[9.5px] font-mono text-[#8FA4BF]">
                                            {'{n}'} = jml tipe
                                          </span>
                                        </div>
                                        <input
                                          type="text"
                                          value={combinedBadgeVal}
                                          onChange={(e) =>
                                            updateFloatingDisplay({
                                              combinedBadgeLabel: e.target.value,
                                            })
                                          }
                                          placeholder="Gabungan {n} Tipe"
                                          className="w-full h-7 px-2 text-[11px] rounded-md border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                                        />
                                      </div>

                                      <div className="space-y-1">
                                        <label className="block text-[10.5px] font-semibold text-[#51637D]">
                                          Teks Satuan Item (3 {combinedUnitVal || 'item'})
                                        </label>
                                        <input
                                          type="text"
                                          value={combinedUnitVal}
                                          onChange={(e) =>
                                            updateFloatingDisplay({
                                              combinedItemUnit: e.target.value,
                                            })
                                          }
                                          placeholder="Contoh: item, menu, porsi"
                                          className="w-full h-7 px-2 text-[11px] rounded-md border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                                        />
                                        <div className="flex flex-wrap gap-1">
                                          {unitPresets.map((u) => (
                                            <button
                                              key={`cu-${u}`}
                                              type="button"
                                              onClick={() =>
                                                updateFloatingDisplay({ combinedItemUnit: u })
                                              }
                                              className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border cursor-pointer ${
                                                combinedUnitVal.trim().toLowerCase() === u
                                                  ? 'bg-[#ECFDF6] border-[#00C98A] text-[#059669]'
                                                  : 'bg-white border-[#DCE5EF] text-[#64748B] hover:text-[#17243D]'
                                              }`}
                                            >
                                              {u}
                                            </button>
                                          ))}
                                        </div>
                                      </div>
                                    </div>

                                    {/* 3. Tipe Pesanan (Tampil / Sembunyikan) */}
                                    <div className="flex items-center justify-between gap-2 bg-white border border-[#DCE5EF] rounded-md px-2.5 py-1.5">
                                      <span className="text-[11px] font-semibold text-[#17243D]">
                                        Daftar Tipe
                                      </span>
                                      <ToggleSwitch
                                        checked={combinedShowTypesVal}
                                        onChange={(val) =>
                                          updateFloatingDisplay({ combinedShowOrderTypes: val })
                                        }
                                        label="Daftar Tipe"
                                      />
                                    </div>

                                    {/* 4. Jumlah + Konfirmasi */}
                                    <div className="space-y-1.5">
                                      <label className="block text-[10.5px] font-semibold text-[#51637D]">
                                        Jumlah + Konfirmasi
                                      </label>
                                      <div className="flex flex-wrap items-center gap-1">
                                        {totalModeOptions.map((opt) => {
                                          const active = combinedTotalModeVal === opt.id;
                                          return (
                                            <button
                                              key={`comb-total-${opt.id}`}
                                              type="button"
                                              onClick={() =>
                                                updateFloatingDisplay({
                                                  combinedTotalMode: opt.id,
                                                })
                                              }
                                              className={`h-6 px-2 rounded-md border text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                                                active
                                                  ? 'bg-[#17243D] text-white border-[#17243D]'
                                                  : 'bg-white text-[#51637D] border-[#DCE5EF] hover:border-[#00C98A] hover:text-[#17243D]'
                                              }`}
                                            >
                                              {opt.label}
                                            </button>
                                          );
                                        })}
                                      </div>
                                      {(combinedTotalModeVal === 'auto' ||
                                        combinedTotalModeVal === 'confirm_only') && (
                                        <div className="space-y-1.5 pt-1">
                                          <div className="flex items-center justify-between gap-2">
                                            <label className="text-[10px] font-semibold text-[#51637D]">
                                              {combinedTotalModeVal === 'auto'
                                                ? 'Teks Pengganti "Konfirmasi" (Rp + ...)'
                                                : 'Teks Label Konfirmasi'}
                                            </label>
                                            <span className="text-[9.5px] text-[#64748B] truncate max-w-[180px]">
                                              {combinedTotalModeVal === 'auto'
                                                ? `Rp 50.000 + ${resolvedConfirmSuffix}`
                                                : combinedConfirmLabelVal.trim() ||
                                                  'Konfirmasi Admin'}
                                            </span>
                                          </div>
                                          <input
                                            type="text"
                                            value={combinedConfirmLabelVal}
                                            onChange={(e) =>
                                              updateFloatingDisplay({
                                                combinedConfirmLabel: e.target.value,
                                              })
                                            }
                                            placeholder="Konfirmasi (mis. List Pertanyaan, Tanya Admin)"
                                            className="w-full h-7 px-2 text-[11px] rounded-md border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                                          />
                                          <div className="flex flex-wrap gap-1">
                                            {confirmLabelPresets.map((preset) => {
                                              const isSelected =
                                                (combinedConfirmLabelVal.trim() ||
                                                  'Konfirmasi') === preset;
                                              return (
                                                <button
                                                  key={`confirm-preset-${preset}`}
                                                  type="button"
                                                  onClick={() =>
                                                    updateFloatingDisplay({
                                                      combinedConfirmLabel:
                                                        preset === 'Konfirmasi' ? '' : preset,
                                                    })
                                                  }
                                                  className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border cursor-pointer ${
                                                    isSelected
                                                      ? 'bg-[#ECFDF6] border-[#00C98A] text-[#059669]'
                                                      : 'bg-white border-[#DCE5EF] text-[#64748B] hover:text-[#17243D]'
                                                  }`}
                                                >
                                                  {preset}
                                                </button>
                                              );
                                            })}
                                          </div>
                                        </div>
                                      )}
                                      {combinedTotalModeVal === 'custom' && (
                                        <input
                                          type="text"
                                          value={fd.combinedTotalCustomText ?? ''}
                                          onChange={(e) =>
                                            updateFloatingDisplay({
                                              combinedTotalCustomText: e.target.value,
                                            })
                                          }
                                          placeholder="Contoh: Cek Total di Checkout / Estimasi Admin"
                                          className="w-full h-7 px-2 text-[11px] rounded-md border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                                        />
                                      )}
                                    </div>

                                    {/* 5. Lihat Pesanan (Edit Teks + Pilih Ikon) */}
                                    <div className="space-y-1.5">
                                      <label className="block text-[10.5px] font-semibold text-[#51637D]">
                                        Teks Lihat Pesanan
                                      </label>
                                      <input
                                        type="text"
                                        value={combinedActionLabelVal}
                                        onChange={(e) =>
                                          updateFloatingDisplay({
                                            combinedActionLabel: e.target.value,
                                          })
                                        }
                                        placeholder="Lihat Pesanan (kosongkan jika hanya ikon)"
                                        className="w-full h-7 px-2 text-[11px] rounded-md border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                                      />
                                      <div className="space-y-1">
                                        <label className="block text-[10.5px] font-semibold text-[#51637D]">
                                          Ikon Lihat Pesanan
                                        </label>
                                        <div className="flex flex-wrap items-center gap-1">
                                          {ORDER_BUTTON_ICON_OPTIONS.map((opt) => {
                                            const active = combinedActionIconVal === opt.id;
                                            const isNone = opt.id === 'none';
                                            return (
                                              <button
                                                key={`popup-comb-act-icon-${opt.id}`}
                                                type="button"
                                                onClick={() =>
                                                  updateFloatingDisplay({
                                                    combinedActionIcon: opt.id,
                                                  })
                                                }
                                                title={opt.label}
                                                aria-label={opt.label}
                                                className={`inline-flex items-center justify-center rounded-md border transition-colors cursor-pointer ${
                                                  isNone
                                                    ? 'h-6 px-1.5 text-[9.5px] font-semibold'
                                                    : 'w-6 h-6'
                                                } ${
                                                  active
                                                    ? 'bg-[#17243D] text-white border-[#17243D]'
                                                    : 'bg-white text-[#51637D] border-[#DCE5EF] hover:border-[#00C98A] hover:text-[#17243D]'
                                                }`}
                                              >
                                                {isNone ? (
                                                  <span>Tanpa</span>
                                                ) : (
                                                  <OrderButtonIcon
                                                    icon={opt.id}
                                                    className="w-3 h-3 shrink-0"
                                                  />
                                                )}
                                              </button>
                                            );
                                          })}
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })()}

                          <div>
                            <label className="block text-[11px] font-semibold text-[#17243D] mb-1.5">
                              Posisi
                            </label>
                            <div className="flex flex-wrap items-center gap-1">
                              {(
                                [
                                  { id: 'bottom-floating', label: 'Bawah Penuh' },
                                  { id: 'bottom-docked', label: 'Menempel Bawah' },
                                  { id: 'bottom-left', label: 'Kiri Bawah' },
                                  { id: 'bottom-right', label: 'Kanan Bawah' },
                                  { id: 'top-floating', label: 'Atas Penuh' },
                                  { id: 'top-left', label: 'Kiri Atas' },
                                  { id: 'top-right', label: 'Kanan Atas' },
                                ] as { id: FloatingCartPosition; label: string }[]
                              ).map((pos) => (
                                <button
                                  key={pos.id}
                                  type="button"
                                  onClick={() => updateCheckout({ floatingCartPosition: pos.id })}
                                  className={`h-6 px-2 rounded-md text-[10.5px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                                    (checkout.floatingCartPosition ?? 'bottom-floating') === pos.id
                                      ? 'bg-[#17243D] text-white border-[#17243D]'
                                      : 'bg-white text-[#51637D] border-[#DCE5EF] hover:bg-[#F0F5FA]'
                                  }`}
                                >
                                  {pos.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                            <div>
                              <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                                Warna Bar
                              </label>
                              <div className="flex items-center gap-2 h-8 px-2.5 rounded-lg border border-[#DCE5EF] bg-white">
                                <input
                                  type="color"
                                  value={checkout.floatingCartBg || '#059669'}
                                  onChange={(e) => updateCheckout({ floatingCartBg: e.target.value })}
                                  className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer"
                                />
                                <span className="text-[11px] font-mono text-[#51637D] uppercase">
                                  {checkout.floatingCartBg || '#059669'}
                                </span>
                              </div>
                            </div>
                            <div>
                              <div className="flex items-center justify-between text-[11px] font-semibold text-[#17243D] mb-1">
                                <span>Jarak dari Tepi</span>
                                <span className="font-mono text-[#8FA4BF]">
                                  {checkout.floatingCartOffsetY ?? 16}px
                                </span>
                              </div>
                              <input
                                type="range"
                                min={0}
                                max={100}
                                value={checkout.floatingCartOffsetY ?? 16}
                                onChange={(e) =>
                                  updateCheckout({ floatingCartOffsetY: Number(e.target.value) })
                                }
                                className="w-full accent-[#00C98A]"
                              />
                            </div>
                            <div className="flex items-center justify-between gap-2 bg-[#F8FBFE] border border-[#DCE5EF] rounded-lg px-2.5 h-8">
                              <span className="text-[10.5px] font-medium text-[#17243D] truncate">
                                Tampil saat kosong
                              </span>
                              <ToggleSwitch
                                checked={Boolean(checkout.floatingCartAlwaysShow)}
                                onChange={(val) => updateCheckout({ floatingCartAlwaysShow: val })}
                                label="Tampil meski kosong"
                              />
                            </div>
                          </div>
                        </div>
                      )}
                    </section>
                  </div>
                </>
              )
            ) : (
              /* TAB 4: CHECKOUT — Profil Usaha Floating Card Style */
              <div className={`flex flex-col gap-3 lg:flex-1 min-h-0 lg:overflow-y-auto overscroll-contain pr-1 pb-2 ${!checkout.enabled ? 'opacity-60' : ''}`}>
                <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-1 pt-0.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-xl bg-white border border-[#C5DCDC] shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] text-[#1F9D97] flex items-center justify-center shrink-0">
                      <ShoppingCart className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-[12.5px] font-bold text-[#1F1D48] truncate">
                        Checkout &amp; Pengiriman
                      </h2>
                      <p data-hub-guide="true" className="text-[11px] text-[#5A7575]">
                        Atur urutan kartu Checkout pakai panah <span className="font-semibold text-[#1F1D48]">▲ / ▼</span>. Bagian Atur Total selalu di paling bawah ya.
                      </p>
                    </div>
                  </div>
                  {loopOrderButtons.length === 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setJalurSubTab('tipe');
                        handleTabSwitch('jalur');
                      }}
                      className="text-[12px] font-semibold text-[#1F9D97] hover:underline shrink-0 cursor-pointer"
                    >
                      Atur dulu di Tipe &amp; Tombol →
                    </button>
                  )}
                </div>

                {/* Dynamic Reorderable Cards (Per-Tipe Order + Data Pemesan) */}
                {resolvedCheckoutCardOrder.map((cardKey, cardIdx) => {
                  const isFirst = cardIdx === 0;
                  const isLast = cardIdx === resolvedCheckoutCardOrder.length - 1;
                  const isExpanded = isCheckoutCardExpanded(cardKey, cardIdx);

                  if (cardKey === CUSTOMER_INFO_CARD_KEY) {
                    return (
                      <section
                        key={cardKey}
                        className="bg-white rounded-2xl border border-[#C5DCDC] shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] flex flex-col shrink-0 overflow-hidden"
                      >
                        <div className="px-4 py-3 flex items-center justify-between gap-2 bg-white shrink-0">
                          <button
                            type="button"
                            onClick={() => toggleCheckoutCardExpanded(cardKey, cardIdx)}
                            className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                          >
                            <span className="w-5 h-5 rounded-full bg-[#1F9D97] text-white text-[10px] font-bold flex items-center justify-center shrink-0 tabular-nums">
                              {cardIdx + 1}
                            </span>
                            <UserCheck className="w-3.5 h-3.5 text-[#1F9D97] shrink-0" />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <h3 className="text-[12px] font-bold text-[#1F1D48] truncate">
                                  Data Pemesan
                                </h3>
                                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#E4F7F6] text-[#1F9D97]">
                                  {customerFields.length} kolom
                                </span>
                              </div>
                            </div>
                          </button>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <ToggleSwitch
                              checked={checkout.askCustomerInfo !== false}
                              onChange={(val) => updateCheckout({ askCustomerInfo: val })}
                              label="Aktifkan Form Data Pemesan"
                            />
                            <div className="flex items-center border border-[#DCE5EF] rounded-md bg-white overflow-hidden">
                              <button
                                type="button"
                                disabled={isFirst}
                                onClick={() => handleMoveCheckoutCard(cardKey, -1)}
                                title="Geser card ke atas"
                                className="p-1 text-[#51637D] hover:bg-[#F0F5FA] hover:text-[#17243D] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                disabled={isLast}
                                onClick={() => handleMoveCheckoutCard(cardKey, 1)}
                                title="Geser card ke bawah"
                                className="p-1 text-[#51637D] hover:bg-[#F0F5FA] hover:text-[#17243D] border-l border-[#DCE5EF] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => toggleCheckoutCardExpanded(cardKey, cardIdx)}
                              aria-label={isExpanded ? 'Tutup card' : 'Buka card'}
                              className="p-1 rounded-md text-[#51637D] hover:bg-[#EEF4FA] cursor-pointer"
                            >
                              {isExpanded ? (
                                <ChevronDown className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronRight className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </div>

                        {isExpanded && checkout.askCustomerInfo !== false && (
                          <div className="p-3.5 border-t border-[#DCE5EF] space-y-2">
                            {customerFields.map((field, idx) => (
                              <div
                                key={field.id}
                                className="p-2.5 rounded-lg bg-[#F8FBFE] border border-[#DCE5EF]"
                              >
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                                  <input
                                    type="text"
                                    value={field.label}
                                    placeholder="Label kolom"
                                    onChange={(e) => {
                                      const next = customerFields.map((f, i) =>
                                        i === idx ? { ...f, label: e.target.value } : f
                                      );
                                      updateCheckout({ customerFields: next });
                                    }}
                                    className="h-7 px-2 text-[11.5px] rounded-md border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A] font-semibold"
                                  />
                                  <input
                                    type="text"
                                    value={field.placeholder}
                                    placeholder="Placeholder bantuan"
                                    onChange={(e) => {
                                      const next = customerFields.map((f, i) =>
                                        i === idx ? { ...f, placeholder: e.target.value } : f
                                      );
                                      updateCheckout({ customerFields: next });
                                    }}
                                    className="h-7 px-2 text-[11.5px] rounded-md border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                                  />
                                  <div className="flex items-center gap-1">
                                    <select
                                      value={field.type}
                                      onChange={(e) => {
                                        const next = customerFields.map((f, i) =>
                                          i === idx
                                            ? {
                                                ...f,
                                                type: e.target
                                                  .value as CatalogCustomerField['type'],
                                              }
                                            : f
                                        );
                                        updateCheckout({ customerFields: next });
                                      }}
                                      className="flex-1 h-7 px-1.5 text-[11px] rounded-md border border-[#DCE5EF] bg-white text-[#17243D] outline-none"
                                    >
                                      <option value="text">Teks</option>
                                      <option value="tel">No. HP / WA</option>
                                      <option value="email">Email</option>
                                      <option value="textarea">Paragraf</option>
                                    </select>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const next = customerFields.map((f, i) =>
                                          i === idx ? { ...f, required: !f.required } : f
                                        );
                                        updateCheckout({ customerFields: next });
                                      }}
                                      className={`h-7 px-2 rounded-md text-[10.5px] font-semibold border cursor-pointer ${
                                        field.required
                                          ? 'bg-[#17243D] text-white border-[#17243D]'
                                          : 'bg-white text-[#51637D] border-[#DCE5EF]'
                                      }`}
                                    >
                                      {field.required ? 'Wajib' : 'Opsional'}
                                    </button>
                                    <button
                                      type="button"
                                      aria-label="Hapus kolom"
                                      onClick={() =>
                                        updateCheckout({
                                          customerFields: customerFields.filter(
                                            (_, i) => i !== idx
                                          ),
                                        })
                                      }
                                      className="p-1 rounded-md text-[#8FA4BF] hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            ))}

                            <button
                              type="button"
                              onClick={() =>
                                updateCheckout({
                                  customerFields: [
                                    ...customerFields,
                                    {
                                      id: makeLocalId('cf'),
                                      label: 'Informasi Tambahan',
                                      placeholder: 'Masukkan informasi...',
                                      type: 'text',
                                      required: false,
                                    },
                                  ],
                                })
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-dashed border-[#00C98A] text-[#00A873] hover:bg-[#ECFDF6] text-[11px] font-semibold cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                              <span>Tambah Kolom Pemesan</span>
                            </button>
                          </div>
                        )}
                      </section>
                    );
                  }

                  const orderBtnId = parseOrderTypeCardKey(cardKey);
                  const orderBtn = orderBtnId
                    ? loopOrderButtons.find((b) => b.id === orderBtnId)
                    : null;
                  if (!orderBtn) return null;

                  const cfg = resolveOrderTypeCheckoutConfig(checkout, orderBtn);
                  const optList = cfg.shippingOptions;
                  const connectedCount = connectedProductCountByOrderBtnId[orderBtn.id] ?? 0;
                  const isEditingShippingTitle = editingShippingTitleId === orderBtn.id;
                  const unitPresets = ['produk', 'menu', 'porsi', 'paket', 'meja', 'peserta', 'unit'];
                  const shippingCardKey = `${cardKey}::shipping`;
                  const isShippingCardExpanded = isCheckoutCardExpanded(shippingCardKey);
                  const enabledShippingCount = optList.filter((o) => o.enabled !== false).length;

                  return (
                    <Fragment key={cardKey}>
                    <section
                      className="bg-white rounded-2xl border border-[#C5DCDC] shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] flex flex-col shrink-0 overflow-hidden"
                    >
                      {/* Card Header */}
                      <div className="px-4 py-3 flex items-center justify-between gap-2 bg-white shrink-0">
                        <button
                          type="button"
                          onClick={() => toggleCheckoutCardExpanded(cardKey, cardIdx)}
                          className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <span className="w-5 h-5 rounded-full bg-[#1F9D97] text-white text-[10px] font-bold flex items-center justify-center shrink-0 tabular-nums">
                            {cardIdx + 1}
                          </span>
                          <ShoppingBag className="w-3.5 h-3.5 text-[#1F9D97] shrink-0" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <h3 className="text-[12px] font-bold text-[#1F1D48] truncate">
                                {orderBtn.label}
                              </h3>
                              <span
                                className={`text-[10px] font-semibold px-1.5 py-0.5 rounded tabular-nums ${
                                  connectedCount > 0
                                    ? 'bg-[#ECFDF6] text-[#00A873]'
                                    : 'bg-[#F1F5F9] text-[#8FA4BF]'
                                }`}
                              >
                                {connectedCount} produk
                              </span>
                              <span
                                className={`text-[10px] font-medium px-1.5 py-0.5 rounded border ${
                                  cfg.pricingMode === 'estimate'
                                    ? 'bg-amber-50 border-amber-200 text-amber-800'
                                    : cfg.pricingMode === 'confirm_admin'
                                      ? 'bg-[#F1F5F9] border-[#DCE5EF] text-[#17243D]'
                                      : 'bg-white border-[#DCE5EF] text-[#51637D]'
                                }`}
                              >
                                {cfg.pricingMode === 'confirm_admin'
                                  ? 'Konfirmasi Admin'
                                  : cfg.pricingMode === 'estimate'
                                    ? 'Estimasi Rp'
                                    : 'Hitung Rp'}
                              </span>
                              {cfg.cardNoticeEnabled && cfg.cardNoticeText.trim() && (
                                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-50 text-amber-700">
                                  Catatan untuk Pelanggan
                                </span>
                              )}
                              {cfg.itemNoteEnabled && (
                                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#EEF4FA] text-[#51637D]">
                                  {cfg.itemNoteRequired
                                    ? 'Catatan dari Pelanggan (Wajib)'
                                    : 'Catatan dari Pelanggan'}
                                </span>
                              )}
                            </div>
                          </div>
                        </button>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <div className="flex items-center border border-[#DCE5EF] rounded-md bg-white overflow-hidden">
                            <button
                              type="button"
                              disabled={isFirst}
                              onClick={() => handleMoveCheckoutCard(cardKey, -1)}
                              title="Geser card ke atas"
                              className="p-1 text-[#51637D] hover:bg-[#F0F5FA] hover:text-[#17243D] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={isLast}
                              onClick={() => handleMoveCheckoutCard(cardKey, 1)}
                              title="Geser card ke bawah"
                              className="p-1 text-[#51637D] hover:bg-[#F0F5FA] hover:text-[#17243D] border-l border-[#DCE5EF] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleCheckoutCardExpanded(cardKey, cardIdx)}
                            aria-label={isExpanded ? 'Tutup card' : 'Buka card'}
                            className="p-1 rounded-md text-[#51637D] hover:bg-[#EEF4FA] cursor-pointer"
                          >
                            {isExpanded ? (
                              <ChevronDown className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Card Body */}
                      {isExpanded && (
                        <div className="p-3.5 border-t border-[#DCE5EF] space-y-3">
                          {connectedCount === 0 && (
                            <div className="px-2.5 py-2 rounded-lg bg-[#F8FBFE] border border-dashed border-[#CBD5E1] flex items-center justify-between gap-2">
                              <span className="text-[11px] text-[#51637D]">
                                Belum ada produk kanvas yang memakai tipe pesanan <strong className="text-[#17243D]">{orderBtn.label}</strong>.
                              </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setJalurSubTab('tombol');
                                    setActiveTab('jalur');
                                    setPreviewMode('tombol');
                                  }}
                                  className="shrink-0 inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#00A873] hover:underline cursor-pointer"
                                >
                                  <span>Atur di Tipe &amp; Tombol Pesan</span>
                                  <ArrowRight className="w-3 h-3" />
                                </button>
                            </div>
                          )}

                          {/* Row 1: Tampilan Harga di Ringkasan (3 mode) & Satuan Ringkasan */}
                          <div className="p-2.5 rounded-lg bg-[#F8FBFE] border border-[#DCE5EF] space-y-2.5">
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-start">
                              <div className="lg:col-span-7 space-y-1">
                                <label className="block text-[10.5px] font-semibold text-[#51637D]">
                                  Tampilan Harga di Ringkasan
                                </label>
                                <div className="inline-flex flex-wrap rounded-lg border border-[#DCE5EF] bg-white p-0.5 gap-0.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateOrderTypeCheckoutConfig(orderBtn.id, {
                                        pricingMode: 'auto',
                                      })
                                    }
                                    className={`px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer transition-colors ${
                                      cfg.pricingMode === 'auto'
                                        ? 'bg-[#00C98A] text-white'
                                        : 'text-[#51637D] hover:text-[#17243D]'
                                    }`}
                                  >
                                    Hitung Total Rp
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateOrderTypeCheckoutConfig(orderBtn.id, {
                                        pricingMode: 'estimate',
                                      })
                                    }
                                    className={`px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer transition-colors ${
                                      cfg.pricingMode === 'estimate'
                                        ? 'bg-amber-500 text-white'
                                        : 'text-[#51637D] hover:text-[#17243D]'
                                    }`}
                                  >
                                    Estimasi Harga
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateOrderTypeCheckoutConfig(orderBtn.id, {
                                        pricingMode: 'confirm_admin',
                                      })
                                    }
                                    className={`px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer transition-colors ${
                                      cfg.pricingMode === 'confirm_admin'
                                        ? 'bg-[#17243D] text-white'
                                        : 'text-[#51637D] hover:text-[#17243D]'
                                    }`}
                                  >
                                    Konfirmasi Admin
                                  </button>
                                </div>
                                <p data-hub-guide="true" className="text-[10px] text-[#64748B] leading-snug">
                                  {cfg.pricingMode === 'auto'
                                    ? 'Harga tiap item dan subtotal Rp dihitung otomatis.'
                                    : cfg.pricingMode === 'estimate'
                                      ? 'Menampilkan Est. Rp per item & Est. Rp (Konfirmasi Admin) di ringkasan.'
                                      : 'Harga disembunyikan — ringkasan menampilkan jumlah satuan & Konfirmasi Admin.'}
                                </p>
                              </div>

                              <div className="lg:col-span-5 space-y-1.5">
                                <label className="block text-[10.5px] font-semibold text-[#51637D]">
                                  Satuan Ringkasan
                                </label>
                                <input
                                  type="text"
                                  value={cfg.unitLabel}
                                  placeholder="produk / menu / porsi"
                                  onChange={(e) =>
                                    updateOrderTypeCheckoutConfig(orderBtn.id, {
                                      unitLabel: e.target.value,
                                    })
                                  }
                                  className="w-full h-7 px-2 text-[11.5px] rounded-md border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                                />
                                <div className="flex flex-wrap gap-1">
                                  {unitPresets.map((preset) => {
                                    const active =
                                      cfg.unitLabel.trim().toLowerCase() === preset;
                                    return (
                                      <button
                                        key={preset}
                                        type="button"
                                        onClick={() =>
                                          updateOrderTypeCheckoutConfig(orderBtn.id, {
                                            unitLabel: preset,
                                          })
                                        }
                                        className={`px-1.5 py-0.5 rounded text-[10px] font-medium border cursor-pointer transition-colors ${
                                          active
                                            ? 'bg-[#ECFDF6] border-[#00C98A] text-[#00A873] font-semibold'
                                            : 'bg-white border-[#DCE5EF] text-[#64748B] hover:border-[#94A3B8] hover:text-[#17243D]'
                                        }`}
                                      >
                                        {preset}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Row 2: Pisah 2 Kolom Catatan — Kiri: Catatan untuk Pelanggan | Kanan: Catatan dari Pelanggan */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                            {/* Kolom 1: Catatan untuk Pelanggan (Dari Usaha → Dibaca Pelanggan) */}
                            <div className="p-2.5 rounded-lg bg-[#F8FBFE] border border-[#DCE5EF] space-y-2 flex flex-col">
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-start gap-2 min-w-0">
                                  <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                                  <div className="min-w-0">
                                    <div className="text-[11.5px] font-bold text-[#17243D]">
                                      Catatan untuk Pelanggan
                                    </div>
                                    <p data-hub-guide="true" className="text-[10px] text-[#64748B] leading-snug">
                                      Info dari usaha untuk dibaca pelanggan.
                                    </p>
                                  </div>
                                </div>
                                <ToggleSwitch
                                  checked={cfg.cardNoticeEnabled}
                                  onChange={(val) =>
                                    updateOrderTypeCheckoutConfig(orderBtn.id, {
                                      cardNoticeEnabled: val,
                                    })
                                  }
                                  label={`Aktifkan catatan untuk pelanggan pada ${orderBtn.label}`}
                                />
                              </div>
                              {cfg.cardNoticeEnabled && (
                                <div className="p-2 rounded-lg bg-amber-50/70 border border-amber-200 space-y-1.5">
                                  <input
                                    type="text"
                                    value={cfg.cardNoticeTitle}
                                    placeholder="Judul (mis. Catatan untuk Pelanggan:)"
                                    onChange={(e) =>
                                      updateOrderTypeCheckoutConfig(orderBtn.id, {
                                        cardNoticeTitle: e.target.value,
                                      })
                                    }
                                    className="w-full h-7 px-2 text-[11px] font-bold text-amber-950 rounded-md border border-amber-200 bg-white outline-none focus:border-amber-400"
                                  />
                                  <textarea
                                    rows={2}
                                    value={cfg.cardNoticeText}
                                    placeholder="Contoh: Durasi masak ± 30 menit / Minimal pemesanan H-1"
                                    onChange={(e) =>
                                      updateOrderTypeCheckoutConfig(orderBtn.id, {
                                        cardNoticeText: e.target.value,
                                      })
                                    }
                                    className="w-full px-2 py-1.5 text-[11px] text-[#17243D] rounded-md border border-amber-200 bg-white outline-none focus:border-amber-400 resize-none"
                                  />
                                </div>
                              )}
                            </div>

                            {/* Kolom 2: Catatan dari Pelanggan (Diisi Pelanggan → Dikirim ke Usaha) */}
                            <div className="p-2.5 rounded-lg bg-[#F8FBFE] border border-[#DCE5EF] space-y-2 flex flex-col">
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-start gap-2 min-w-0">
                                  <StickyNote className="w-3.5 h-3.5 text-[#00A873] shrink-0 mt-0.5" />
                                  <div className="min-w-0">
                                    <div className="text-[11.5px] font-bold text-[#17243D]">
                                      Catatan dari Pelanggan
                                    </div>
                                    <p data-hub-guide="true" className="text-[10px] text-[#64748B] leading-snug">
                                      Kolom isian catatan oleh pelanggan per item.
                                    </p>
                                  </div>
                                </div>
                                <ToggleSwitch
                                  checked={cfg.itemNoteEnabled}
                                  onChange={(val) =>
                                    updateOrderTypeCheckoutConfig(orderBtn.id, {
                                      itemNoteEnabled: val,
                                    })
                                  }
                                  label={`Aktifkan catatan dari pelanggan pada ${orderBtn.label}`}
                                />
                              </div>
                              {cfg.itemNoteEnabled && (
                                <div className="space-y-1.5 pt-0.5">
                                  <input
                                    type="text"
                                    value={cfg.itemNotePlaceholder}
                                    placeholder="Placeholder (mis. Level pedas, tanggal kirim, ukuran...)"
                                    onChange={(e) =>
                                      updateOrderTypeCheckoutConfig(orderBtn.id, {
                                        itemNotePlaceholder: e.target.value,
                                      })
                                    }
                                    className="w-full h-7 px-2.5 text-[11px] rounded-md border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                                  />
                                  <div className="inline-flex rounded-md border border-[#DCE5EF] bg-white p-0.5">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateOrderTypeCheckoutConfig(orderBtn.id, {
                                          itemNoteRequired: false,
                                        })
                                      }
                                      className={`px-2 py-0.5 rounded text-[10.5px] font-semibold cursor-pointer transition-colors ${
                                        !cfg.itemNoteRequired
                                          ? 'bg-[#EEF4FA] text-[#17243D]'
                                          : 'text-[#64748B] hover:text-[#17243D]'
                                      }`}
                                    >
                                      Opsional
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateOrderTypeCheckoutConfig(orderBtn.id, {
                                          itemNoteRequired: true,
                                        })
                                      }
                                      className={`px-2 py-0.5 rounded text-[10.5px] font-semibold cursor-pointer transition-colors ${
                                        cfg.itemNoteRequired
                                          ? 'bg-rose-500 text-white'
                                          : 'text-[#64748B] hover:text-[#17243D]'
                                      }`}
                                    >
                                      Wajib diisi
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </section>

                    {/* Card Sub-Bagian Menjorok ke Kanan: Opsi Pengiriman & Layanan */}
                    <div className="relative pl-6 sm:pl-8 -mt-1.5 shrink-0">
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute left-3 sm:left-4 -top-2 w-3 sm:w-4 h-7 border-l-2 border-b-2 border-[#B3CECE] rounded-bl-xl"
                      />
                      <section className="bg-white rounded-2xl border border-[#C5DCDC] shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] flex flex-col shrink-0 overflow-hidden">
                      <div className="px-4 py-3 bg-white flex items-center justify-between gap-2 shrink-0">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <Truck className="w-3.5 h-3.5 text-[#1F9D97] shrink-0" />
                          <div className="min-w-0 flex-1">
                            {isEditingShippingTitle ? (
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <input
                                  type="text"
                                  autoFocus
                                  value={cfg.shippingSectionTitle}
                                  onChange={(e) =>
                                    updateOrderTypeCheckoutConfig(orderBtn.id, {
                                      shippingSectionTitle: e.target.value,
                                    })
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === 'Escape') {
                                      setEditingShippingTitleId(null);
                                    }
                                  }}
                                  aria-label={`Judul opsi layanan ${orderBtn.label}`}
                                  placeholder="Opsi Layanan / Pengiriman"
                                  className="flex-1 min-w-[140px] max-w-[240px] h-7 px-2 text-[11.5px] font-bold text-[#17243D] rounded-md border border-[#00C98A] bg-white outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => setEditingShippingTitleId(null)}
                                  className="inline-flex items-center gap-1 h-7 px-2 rounded-md bg-[#00C98A] text-white text-[10.5px] font-semibold cursor-pointer"
                                >
                                  <Check className="w-3 h-3" />
                                  <span>Selesai</span>
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <button
                                  type="button"
                                  onClick={() => toggleCheckoutCardExpanded(shippingCardKey)}
                                  className="text-[12px] font-bold text-[#17243D] truncate hover:text-[#00A873] transition-colors cursor-pointer text-left"
                                >
                                  {cfg.shippingSectionTitle || 'Opsi Layanan / Pengiriman'}
                                </button>
                                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#EEF4FA] text-[#51637D] truncate max-w-[130px]">
                                  {orderBtn.label}
                                </span>
                                {cfg.shippingEnabled && (
                                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#ECFDF6] text-[#00A873] tabular-nums">
                                    {enabledShippingCount} opsi
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setEditingShippingTitleId(orderBtn.id)}
                                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium text-[#51637D] hover:text-[#17243D] hover:bg-[#E7EFF7] transition-colors cursor-pointer"
                                >
                                  <Pencil className="w-2.5 h-2.5" />
                                  <span>Ubah Judul</span>
                                </button>
                              </div>
                            )}
                            {!cfg.shippingEnabled && (
                              <p data-hub-guide="true" className="text-[10px] text-[#64748B] leading-snug mt-0.5">
                                Aktifkan jika pembeli perlu memilih cara layanan, jam kedatangan, atau kurir.
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {cfg.shippingEnabled && isShippingCardExpanded && (
                            <button
                              type="button"
                              onClick={() => {
                                const defaults = inferDefaultOrderTypeCheckoutConfig(
                                  checkout,
                                  orderBtn
                                );
                                updateOrderTypeCheckoutConfig(orderBtn.id, {
                                  shippingSectionTitle: defaults.shippingSectionTitle,
                                  shippingOptions: cloneDefaultCatalogShippingOptions(),
                                });
                              }}
                              title="Kembalikan opsi bawaan"
                              className="inline-flex items-center gap-1 h-6 px-2 rounded-md border border-[#DCE5EF] bg-white hover:bg-[#F0F5FA] text-[10.5px] font-semibold text-[#51637D] cursor-pointer"
                            >
                              <RotateCcw className="w-2.5 h-2.5" />
                              <span>Reset</span>
                            </button>
                          )}
                          <ToggleSwitch
                            checked={cfg.shippingEnabled}
                            onChange={(val) => {
                              updateOrderTypeCheckoutConfig(orderBtn.id, {
                                shippingEnabled: val,
                              });
                              if (val && !isShippingCardExpanded) {
                                toggleCheckoutCardExpanded(shippingCardKey);
                              }
                            }}
                            label={`Aktifkan opsi layanan untuk ${orderBtn.label}`}
                          />
                          {cfg.shippingEnabled && (
                            <button
                              type="button"
                              onClick={() => toggleCheckoutCardExpanded(shippingCardKey)}
                              aria-label={isShippingCardExpanded ? 'Tutup card opsi layanan' : 'Buka card opsi layanan'}
                              className="p-1 rounded-md text-[#51637D] hover:bg-[#EEF4FA] cursor-pointer"
                            >
                              {isShippingCardExpanded ? (
                                <ChevronDown className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronRight className="w-3.5 h-3.5" />
                              )}
                            </button>
                          )}
                        </div>
                      </div>

                      {cfg.shippingEnabled && isShippingCardExpanded && (
                        <div className="p-3 border-t border-[#DCE5EF] space-y-2.5">
                                {optList.map((opt, idx) => {
                                  const patchOpt = (
                                    patch: Partial<CatalogShippingOptionConfig>
                                  ) => {
                                    const next = optList.map((o, i) =>
                                      i === idx ? { ...o, ...patch } : o
                                    );
                                    updateOrderTypeCheckoutConfig(orderBtn.id, {
                                      shippingOptions: next,
                                    });
                                  };
                                  const isOn = opt.enabled !== false;
                                  const optDeleteKey = `${orderBtn.id}::${opt.id}`;
                                  const isConfirmingDelete = confirmDeleteShipOptKey === optDeleteKey;
                                  const enabledOptIdx = optList
                                    .filter((o) => o.enabled !== false)
                                    .findIndex((o) => o.id === opt.id);
                                  const isPreviewSelected =
                                    isOn &&
                                    enabledOptIdx >= 0 &&
                                    (previewShipIdxByType[orderBtn.id] ?? previewShipIdx) ===
                                      enabledOptIdx;
                                  const syncOptionPreview = () => {
                                    if (enabledOptIdx >= 0) {
                                      setPreviewShipIdxByType((prev) => ({
                                        ...prev,
                                        [orderBtn.id]: enabledOptIdx,
                                      }));
                                    }
                                  };

                                  const checklistItems = Array.isArray(opt.checklistItems)
                                    ? opt.checklistItems
                                    : resolveShippingOptionChecklistItems(opt);
                                  const noteGroups = resolveShippingOptionNotes(opt);

                                  const setChecklistItems = (nextItems: string[]) => {
                                    patchOpt({
                                      checklistItems: nextItems,
                                      checklistText: nextItems
                                        .filter((x) => x.trim())
                                        .join('\n'),
                                    });
                                  };

                                  const moveChecklistItem = (fromIdx: number, dir: -1 | 1) => {
                                    const toIdx = fromIdx + dir;
                                    if (toIdx < 0 || toIdx >= checklistItems.length) return;
                                    const next = [...checklistItems];
                                    const [moved] = next.splice(fromIdx, 1);
                                    next.splice(toIdx, 0, moved);
                                    setChecklistItems(next);
                                  };

                                  return (
                                    <div
                                      key={opt.id}
                                      onFocusCapture={syncOptionPreview}
                                      className={`p-3 rounded-xl border space-y-2.5 transition-all ${
                                        !isOn
                                          ? 'bg-[#F8FBFE]/50 border-[#EFF4F9] opacity-65'
                                          : isPreviewSelected
                                          ? 'bg-white border-[#00C98A]/70 shadow-2xs ring-1 ring-[#00C98A]/15'
                                          : 'bg-[#F8FBFE] border-[#DCE5EF] hover:border-[#BFD0E2]'
                                      }`}
                                    >
                                      {/* Option Header: Number + Editable Name + Reorder + Active Toggle + Safe Delete */}
                                      <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap">
                                        <span
                                          className={`w-5 h-5 rounded-md text-[10.5px] font-bold flex items-center justify-center tabular-nums shrink-0 ${
                                            isOn
                                              ? 'bg-[#17243D] text-white'
                                              : 'bg-[#E2E8F0] text-[#64748B]'
                                          }`}
                                        >
                                          {idx + 1}
                                        </span>
                                        <input
                                          type="text"
                                          value={opt.label}
                                          placeholder="Nama pilihan layanan (mis. Makan di Tempat)..."
                                          onChange={(e) => patchOpt({ label: e.target.value })}
                                          className="flex-1 min-w-[140px] h-8 px-2.5 text-[12px] font-bold text-[#17243D] rounded-lg border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                                        />

                                        <div className="flex items-center gap-1 shrink-0 ml-auto">
                                          {optList.length > 1 && (
                                            <div className="inline-flex items-center rounded-lg border border-[#DCE5EF] bg-white overflow-hidden">
                                              <button
                                                type="button"
                                                disabled={idx === 0}
                                                onClick={() =>
                                                  handleMoveOrderTypeShippingOption(
                                                    orderBtn.id,
                                                    optList,
                                                    idx,
                                                    -1
                                                  )
                                                }
                                                title="Geser pilihan ke atas"
                                                aria-label={`Geser ${opt.label} ke atas`}
                                                className="w-7 h-7 flex items-center justify-center text-[#51637D] hover:bg-[#F0F5FA] hover:text-[#17243D] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                                              >
                                                <ArrowUp className="w-3 h-3" />
                                              </button>
                                              <button
                                                type="button"
                                                disabled={idx === optList.length - 1}
                                                onClick={() =>
                                                  handleMoveOrderTypeShippingOption(
                                                    orderBtn.id,
                                                    optList,
                                                    idx,
                                                    1
                                                  )
                                                }
                                                title="Geser pilihan ke bawah"
                                                aria-label={`Geser ${opt.label} ke bawah`}
                                                className="w-7 h-7 flex items-center justify-center text-[#51637D] hover:bg-[#F0F5FA] hover:text-[#17243D] border-l border-[#DCE5EF] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                                              >
                                                <ArrowDown className="w-3 h-3" />
                                              </button>
                                            </div>
                                          )}

                                          <ToggleSwitch
                                            checked={isOn}
                                            onChange={(val) => {
                                              patchOpt({ enabled: val });
                                              if (val) syncOptionPreview();
                                            }}
                                            label={`Aktifkan ${opt.label}`}
                                          />

                                          {isConfirmingDelete ? (
                                            <div className="inline-flex items-center gap-1 bg-rose-50 border border-rose-200 rounded-lg px-1.5 py-0.5">
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  handleDeleteOrderTypeShippingOption(
                                                    orderBtn.id,
                                                    optList,
                                                    idx
                                                  )
                                                }
                                                className="h-6 px-2 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-bold cursor-pointer"
                                              >
                                                Hapus
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => setConfirmDeleteShipOptKey(null)}
                                                className="h-6 px-1.5 rounded-md bg-white border border-rose-200 text-[#51637D] hover:text-[#17243D] text-[10px] font-semibold cursor-pointer"
                                              >
                                                Batal
                                              </button>
                                            </div>
                                          ) : (
                                            <button
                                              type="button"
                                              aria-label={`Hapus pilihan ${opt.label}`}
                                              title={
                                                optList.length <= 1
                                                  ? 'Minimal harus ada 1 pilihan layanan'
                                                  : 'Hapus pilihan ini'
                                              }
                                              disabled={optList.length <= 1}
                                              onClick={() => {
                                                const hasContent =
                                                  Boolean(opt.askArrivalTime) ||
                                                  Boolean(opt.askGuestCount) ||
                                                  checklistItems.some((c) => c.trim()) ||
                                                  noteGroups.some((g) =>
                                                    g.items.some((it) => it.trim())
                                                  );
                                                if (hasContent) {
                                                  setConfirmDeleteShipOptKey(optDeleteKey);
                                                } else {
                                                  handleDeleteOrderTypeShippingOption(
                                                    orderBtn.id,
                                                    optList,
                                                    idx
                                                  );
                                                }
                                              }}
                                              className="w-7 h-7 rounded-lg border border-transparent hover:border-rose-200 flex items-center justify-center text-[#8FA4BF] hover:text-rose-600 hover:bg-rose-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
                                            >
                                              <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                          )}
                                        </div>
                                      </div>

                                      {isOn && (
                                        <div className="space-y-2.5 pt-0.5">
                                          {/* Tactile Feature Toggle Chips */}
                                          <div className="space-y-1">
                                            <div className="text-[10px] font-semibold text-[#64748B]">
                                              Form tambahan saat pembeli memilih opsi ini:
                                            </div>
                                            <div className="flex flex-wrap items-center gap-1.5">
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  const nextVal = !opt.askArrivalTime;
                                                  patchOpt({
                                                    askArrivalTime: nextVal,
                                                    arrivalTimeLabel:
                                                      opt.arrivalTimeLabel || 'Waktu Kedatangan',
                                                    arrivalTimePlaceholder:
                                                      opt.arrivalTimePlaceholder ||
                                                      'Contoh: 18:30 WIB',
                                                  });
                                                  syncOptionPreview();
                                                }}
                                                className={`inline-flex items-center gap-1.5 min-h-[32px] px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-all cursor-pointer ${
                                                  opt.askArrivalTime
                                                    ? 'bg-[#ECFDF6] border-[#00C98A] text-[#059669] shadow-2xs'
                                                    : 'bg-white border-[#DCE5EF] text-[#51637D] hover:border-[#94A3B8] hover:text-[#17243D]'
                                                }`}
                                              >
                                                <Clock className="w-3.5 h-3.5 shrink-0" />
                                                <span>Tanya Jam / Waktu</span>
                                                {opt.askArrivalTime && (
                                                  <Check className="w-3 h-3 shrink-0" />
                                                )}
                                              </button>

                                              <button
                                                type="button"
                                                onClick={() => {
                                                  const nextVal = !opt.askGuestCount;
                                                  patchOpt({
                                                    askGuestCount: nextVal,
                                                    guestCountLabel:
                                                      opt.guestCountLabel || 'Jumlah Orang',
                                                    guestCountPlaceholder:
                                                      opt.guestCountPlaceholder ||
                                                      'Contoh: 4 orang',
                                                  });
                                                  syncOptionPreview();
                                                }}
                                                className={`inline-flex items-center gap-1.5 min-h-[32px] px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-all cursor-pointer ${
                                                  opt.askGuestCount
                                                    ? 'bg-[#ECFDF6] border-[#00C98A] text-[#059669] shadow-2xs'
                                                    : 'bg-white border-[#DCE5EF] text-[#51637D] hover:border-[#94A3B8] hover:text-[#17243D]'
                                                }`}
                                              >
                                                <Users className="w-3.5 h-3.5 shrink-0" />
                                                <span>Tanya Jumlah Orang</span>
                                                {opt.askGuestCount && (
                                                  <Check className="w-3 h-3 shrink-0" />
                                                )}
                                              </button>

                                              <button
                                                type="button"
                                                onClick={() => {
                                                  const enabledNext = !opt.checklistEnabled;
                                                  if (enabledNext && checklistItems.length === 0) {
                                                    patchOpt({
                                                      checklistEnabled: true,
                                                      checklistItems: [''],
                                                      checklistText: '',
                                                    });
                                                  } else {
                                                    patchOpt({ checklistEnabled: enabledNext });
                                                  }
                                                  syncOptionPreview();
                                                }}
                                                className={`inline-flex items-center gap-1.5 min-h-[32px] px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-all cursor-pointer ${
                                                  opt.checklistEnabled
                                                    ? 'bg-[#ECFDF6] border-[#00C98A] text-[#059669] shadow-2xs'
                                                    : 'bg-white border-[#DCE5EF] text-[#51637D] hover:border-[#94A3B8] hover:text-[#17243D]'
                                                }`}
                                              >
                                                <ListChecks className="w-3.5 h-3.5 shrink-0" />
                                                <span>Checklist Syarat</span>
                                                {opt.checklistEnabled && (
                                                  <span className="px-1.5 py-0.2 rounded bg-[#00A873] text-white text-[9.5px] font-bold tabular-nums">
                                                    {checklistItems.filter((c) => c.trim()).length}
                                                  </span>
                                                )}
                                              </button>

                                              <button
                                                type="button"
                                                onClick={() => {
                                                  const resolvedEst = resolveCourierEstimatorConfig(
                                                    opt,
                                                    activeCategory
                                                  );
                                                  patchOpt({
                                                    courierEstimator: {
                                                      ...resolvedEst,
                                                      enabled: !resolvedEst.enabled,
                                                    },
                                                  });
                                                  syncOptionPreview();
                                                }}
                                                className={`inline-flex items-center gap-1.5 min-h-[32px] px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-all cursor-pointer ${
                                                  opt.courierEstimator?.enabled
                                                    ? 'bg-[#ECFDF6] border-[#00C98A] text-[#059669] shadow-2xs'
                                                    : 'bg-white border-[#DCE5EF] text-[#51637D] hover:border-[#94A3B8] hover:text-[#17243D]'
                                                }`}
                                              >
                                                <Navigation className="w-3.5 h-3.5 shrink-0" />
                                                <span>
                                                  Estimasi{' '}
                                                  {resolveCourierFeeLabel(
                                                    opt.courierEstimator?.feeLabelMode,
                                                    activeCategory
                                                  )}{' '}
                                                  &amp; Peta
                                                </span>
                                                {opt.courierEstimator?.enabled && (
                                                  <Check className="w-3 h-3 shrink-0" />
                                                )}
                                              </button>
                                            </div>
                                          </div>

                                          {/* Config Mini-Card: Tanya Jam / Waktu */}
                                          {opt.askArrivalTime && (
                                            <div className="p-2.5 rounded-lg bg-[#F8FBFE] border border-[#DCE5EF] space-y-2">
                                              <div className="flex items-center justify-between gap-2 flex-wrap">
                                                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#17243D]">
                                                  <Clock className="w-3.5 h-3.5 text-[#00A873]" />
                                                  <span>Kolom Jam / Waktu</span>
                                                </div>
                                                <div className="flex items-center gap-1.5">
                                                  <div className="inline-flex rounded-md border border-[#DCE5EF] bg-white p-0.5">
                                                    <button
                                                      type="button"
                                                      onClick={() =>
                                                        patchOpt({ arrivalTimeRequired: false })
                                                      }
                                                      className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer transition-colors ${
                                                        !opt.arrivalTimeRequired
                                                          ? 'bg-[#EEF4FA] text-[#17243D]'
                                                          : 'text-[#64748B] hover:text-[#17243D]'
                                                      }`}
                                                    >
                                                      Opsional
                                                    </button>
                                                    <button
                                                      type="button"
                                                      onClick={() =>
                                                        patchOpt({ arrivalTimeRequired: true })
                                                      }
                                                      className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer transition-colors ${
                                                        opt.arrivalTimeRequired
                                                          ? 'bg-rose-500 text-white'
                                                          : 'text-[#64748B] hover:text-[#17243D]'
                                                      }`}
                                                    >
                                                      Wajib
                                                    </button>
                                                  </div>
                                                  <button
                                                    type="button"
                                                    aria-label="Nonaktifkan kolom jam/waktu"
                                                    title="Matikan kolom ini"
                                                    onClick={() =>
                                                      patchOpt({ askArrivalTime: false })
                                                    }
                                                    className="w-6 h-6 rounded-md text-[#8FA4BF] hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center cursor-pointer"
                                                  >
                                                    <X className="w-3 h-3" />
                                                  </button>
                                                </div>
                                              </div>
                                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                                <div className="space-y-0.5">
                                                  <label className="block text-[10px] font-semibold text-[#5B708B]">
                                                    Judul Kolom
                                                  </label>
                                                  <input
                                                    type="text"
                                                    value={opt.arrivalTimeLabel ?? ''}
                                                    placeholder="Waktu Kedatangan / Jam Ambil"
                                                    onChange={(e) =>
                                                      patchOpt({
                                                        arrivalTimeLabel: e.target.value,
                                                      })
                                                    }
                                                    className="w-full h-8 px-2.5 text-[11px] rounded-md border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                                                  />
                                                </div>
                                                <div className="space-y-0.5">
                                                  <label className="block text-[10px] font-semibold text-[#5B708B]">
                                                    Contoh Isian (Placeholder)
                                                  </label>
                                                  <input
                                                    type="text"
                                                    value={opt.arrivalTimePlaceholder ?? ''}
                                                    placeholder="Contoh: 18:30 WIB"
                                                    onChange={(e) =>
                                                      patchOpt({
                                                        arrivalTimePlaceholder: e.target.value,
                                                      })
                                                    }
                                                    className="w-full h-8 px-2.5 text-[11px] rounded-md border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                                                  />
                                                </div>
                                              </div>
                                            </div>
                                          )}

                                          {/* Config Mini-Card: Tanya Jumlah Orang */}
                                          {opt.askGuestCount && (
                                            <div className="p-2.5 rounded-lg bg-[#F8FBFE] border border-[#DCE5EF] space-y-2">
                                              <div className="flex items-center justify-between gap-2 flex-wrap">
                                                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#17243D]">
                                                  <Users className="w-3.5 h-3.5 text-[#00A873]" />
                                                  <span>Kolom Jumlah Orang</span>
                                                </div>
                                                <div className="flex items-center gap-1.5">
                                                  <div className="inline-flex rounded-md border border-[#DCE5EF] bg-white p-0.5">
                                                    <button
                                                      type="button"
                                                      onClick={() =>
                                                        patchOpt({ guestCountRequired: false })
                                                      }
                                                      className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer transition-colors ${
                                                        !opt.guestCountRequired
                                                          ? 'bg-[#EEF4FA] text-[#17243D]'
                                                          : 'text-[#64748B] hover:text-[#17243D]'
                                                      }`}
                                                    >
                                                      Opsional
                                                    </button>
                                                    <button
                                                      type="button"
                                                      onClick={() =>
                                                        patchOpt({ guestCountRequired: true })
                                                      }
                                                      className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer transition-colors ${
                                                        opt.guestCountRequired
                                                          ? 'bg-rose-500 text-white'
                                                          : 'text-[#64748B] hover:text-[#17243D]'
                                                      }`}
                                                    >
                                                      Wajib
                                                    </button>
                                                  </div>
                                                  <button
                                                    type="button"
                                                    aria-label="Nonaktifkan kolom jumlah orang"
                                                    title="Matikan kolom ini"
                                                    onClick={() =>
                                                      patchOpt({ askGuestCount: false })
                                                    }
                                                    className="w-6 h-6 rounded-md text-[#8FA4BF] hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center cursor-pointer"
                                                  >
                                                    <X className="w-3 h-3" />
                                                  </button>
                                                </div>
                                              </div>
                                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                                <div className="space-y-0.5">
                                                  <label className="block text-[10px] font-semibold text-[#5B708B]">
                                                    Judul Kolom
                                                  </label>
                                                  <input
                                                    type="text"
                                                    value={opt.guestCountLabel ?? ''}
                                                    placeholder="Jumlah Orang / Tamu"
                                                    onChange={(e) =>
                                                      patchOpt({
                                                        guestCountLabel: e.target.value,
                                                      })
                                                    }
                                                    className="w-full h-8 px-2.5 text-[11px] rounded-md border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                                                  />
                                                </div>
                                                <div className="space-y-0.5">
                                                  <label className="block text-[10px] font-semibold text-[#5B708B]">
                                                    Contoh Isian (Placeholder)
                                                  </label>
                                                  <input
                                                    type="text"
                                                    value={opt.guestCountPlaceholder ?? ''}
                                                    placeholder="Contoh: 4 orang"
                                                    onChange={(e) =>
                                                      patchOpt({
                                                        guestCountPlaceholder: e.target.value,
                                                      })
                                                    }
                                                    className="w-full h-8 px-2.5 text-[11px] rounded-md border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                                                  />
                                                </div>
                                              </div>
                                            </div>
                                          )}

                                          {/* Config Mini-Card: Checklist Syarat */}
                                          {opt.checklistEnabled && (
                                            <div className="p-2.5 rounded-lg bg-[#F8FBFE] border border-[#DCE5EF] space-y-2">
                                              <div className="flex items-center justify-between gap-2 flex-wrap">
                                                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#17243D]">
                                                  <ListChecks className="w-3.5 h-3.5 text-[#00A873]" />
                                                  <span>
                                                    Checklist Syarat ({checklistItems.length})
                                                  </span>
                                                </div>
                                                <div className="flex items-center gap-1.5">
                                                  <div className="inline-flex rounded-md border border-[#DCE5EF] bg-white p-0.5">
                                                    <button
                                                      type="button"
                                                      onClick={() =>
                                                        patchOpt({ checklistRequired: false })
                                                      }
                                                      className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer transition-colors ${
                                                        !opt.checklistRequired
                                                          ? 'bg-[#EEF4FA] text-[#17243D]'
                                                          : 'text-[#64748B] hover:text-[#17243D]'
                                                      }`}
                                                    >
                                                      Opsional
                                                    </button>
                                                    <button
                                                      type="button"
                                                      onClick={() =>
                                                        patchOpt({ checklistRequired: true })
                                                      }
                                                      className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer transition-colors ${
                                                        opt.checklistRequired
                                                          ? 'bg-rose-500 text-white'
                                                          : 'text-[#64748B] hover:text-[#17243D]'
                                                      }`}
                                                    >
                                                      Wajib Centang
                                                    </button>
                                                  </div>
                                                  <button
                                                    type="button"
                                                    aria-label="Nonaktifkan checklist syarat"
                                                    title="Matikan checklist syarat"
                                                    onClick={() =>
                                                      patchOpt({ checklistEnabled: false })
                                                    }
                                                    className="w-6 h-6 rounded-md text-[#8FA4BF] hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center cursor-pointer"
                                                  >
                                                    <X className="w-3 h-3" />
                                                  </button>
                                                </div>
                                              </div>

                                              {checklistItems.length === 0 ? (
                                                <div className="py-3 px-2 rounded-lg border border-dashed border-[#CBD5E1] bg-white text-center space-y-1.5">
                                                  <p className="text-[10.5px] text-[#64748B]">
                                                    Belum ada poin syarat yang harus dicentang pembeli.
                                                  </p>
                                                  <button
                                                    type="button"
                                                    onClick={() => setChecklistItems([''])}
                                                    className="inline-flex items-center gap-1 h-7 px-3 rounded-lg bg-[#00C98A] hover:bg-[#00B37B] text-white text-[11px] font-semibold cursor-pointer"
                                                  >
                                                    <Plus className="w-3 h-3" />
                                                    <span>Tambah Syarat Pertama</span>
                                                  </button>
                                                </div>
                                              ) : (
                                                <div className="space-y-1.5">
                                                  {checklistItems.map((chk, chkIdx) => (
                                                    <div
                                                      key={chkIdx}
                                                      className="flex items-center gap-1.5"
                                                    >
                                                      <span className="w-5 h-5 rounded-md bg-white border border-[#DCE5EF] text-[10px] font-bold text-[#5B708B] flex items-center justify-center tabular-nums shrink-0">
                                                        {chkIdx + 1}
                                                      </span>
                                                      <input
                                                        type="text"
                                                        value={chk}
                                                        placeholder={`Tulis syarat ${chkIdx + 1} (mis. Saya setuju pesanan diproses sesuai antrean)...`}
                                                        onChange={(e) => {
                                                          const next = checklistItems.map(
                                                            (c, ci) =>
                                                              ci === chkIdx ? e.target.value : c
                                                          );
                                                          setChecklistItems(next);
                                                        }}
                                                        onKeyDown={(e) => {
                                                          if (e.key === 'Enter') {
                                                            e.preventDefault();
                                                            const next = [...checklistItems];
                                                            next.splice(chkIdx + 1, 0, '');
                                                            setChecklistItems(next);
                                                          }
                                                        }}
                                                        className="flex-1 min-w-0 h-8 px-2.5 text-[11px] rounded-lg border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                                                      />
                                                      {checklistItems.length > 1 && (
                                                        <div className="inline-flex items-center rounded-md border border-[#DCE5EF] bg-white overflow-hidden shrink-0">
                                                          <button
                                                            type="button"
                                                            disabled={chkIdx === 0}
                                                            onClick={() =>
                                                              moveChecklistItem(chkIdx, -1)
                                                            }
                                                            aria-label="Geser syarat ke atas"
                                                            className="w-6 h-7 flex items-center justify-center text-[#64748B] hover:bg-[#F0F5FA] hover:text-[#17243D] disabled:opacity-30 cursor-pointer"
                                                          >
                                                            <ArrowUp className="w-2.5 h-2.5" />
                                                          </button>
                                                          <button
                                                            type="button"
                                                            disabled={
                                                              chkIdx === checklistItems.length - 1
                                                            }
                                                            onClick={() =>
                                                              moveChecklistItem(chkIdx, 1)
                                                            }
                                                            aria-label="Geser syarat ke bawah"
                                                            className="w-6 h-7 flex items-center justify-center text-[#64748B] hover:bg-[#F0F5FA] hover:text-[#17243D] border-l border-[#DCE5EF] disabled:opacity-30 cursor-pointer"
                                                          >
                                                            <ArrowDown className="w-2.5 h-2.5" />
                                                          </button>
                                                        </div>
                                                      )}
                                                      <button
                                                        type="button"
                                                        aria-label={`Hapus syarat ${chkIdx + 1}`}
                                                        title="Hapus poin syarat ini"
                                                        onClick={() =>
                                                          setChecklistItems(
                                                            checklistItems.filter(
                                                              (_, ci) => ci !== chkIdx
                                                            )
                                                          )
                                                        }
                                                        className="w-7 h-7 rounded-lg border border-transparent hover:border-rose-200 flex items-center justify-center text-[#8FA4BF] hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0 transition-colors"
                                                      >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                      </button>
                                                    </div>
                                                  ))}
                                                  <div className="flex items-center justify-between gap-2 pt-0.5">
                                                    <button
                                                      type="button"
                                                      onClick={() =>
                                                        setChecklistItems([...checklistItems, ''])
                                                      }
                                                      className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg border border-dashed border-[#00C98A] bg-white hover:bg-[#ECFDF6] text-[10.5px] font-semibold text-[#059669] cursor-pointer transition-colors"
                                                    >
                                                      <Plus className="w-3 h-3" />
                                                      <span>Tambah Poin Checklist</span>
                                                    </button>
                                                    <span className="text-[9.5px] text-[#8FA4BF] hidden sm:inline">
                                                      Tekan Enter untuk baris baru
                                                    </span>
                                                  </div>
                                                </div>
                                              )}
                                            </div>
                                          )}

                                          {/* Config Panel: Kalkulator Jarak & Estimasi Ongkir / Biaya Transport */}
                                          {opt.courierEstimator?.enabled && (
                                            <MerchantCourierOptionEditor
                                              config={resolveCourierEstimatorConfig(
                                                opt,
                                                activeCategory
                                              )}
                                              businessCategory={activeCategory}
                                              storeName={checkout.storeName?.trim() || project.title}
                                              storeLocation={checkout.storeLocation}
                                              onChange={(nextCfg) => {
                                                patchOpt({ courierEstimator: nextCfg });
                                                syncOptionPreview();
                                              }}
                                              onDisable={() =>
                                                patchOpt({
                                                  courierEstimator: {
                                                    ...resolveCourierEstimatorConfig(
                                                      opt,
                                                      activeCategory
                                                    ),
                                                    enabled: false,
                                                  },
                                                })
                                              }
                                              onOpenStoreLocation={() => handleTabSwitch('usaha')}
                                            />
                                          )}

                                          {/* Catatan Pilihan untuk Pelanggan */}
                                          <div className="pt-2 border-t border-[#DCE5EF]/70 space-y-2">
                                            <div className="flex items-center justify-between gap-2">
                                              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#17243D]">
                                                <StickyNote className="w-3.5 h-3.5 text-amber-500" />
                                                <span>
                                                  Catatan Pilihan ({noteGroups.length})
                                                </span>
                                              </div>
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  updateOrderTypeShippingNotes(
                                                    orderBtn.id,
                                                    optList,
                                                    idx,
                                                    [
                                                      ...noteGroups,
                                                      {
                                                        id: makeLocalId('note'),
                                                        title: 'Catatan:',
                                                        items: [''],
                                                      },
                                                    ]
                                                  );
                                                  syncOptionPreview();
                                                }}
                                                className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg border border-[#DCE5EF] bg-white hover:border-[#00C98A] hover:text-[#00A873] text-[10.5px] font-semibold text-[#17243D] cursor-pointer transition-colors"
                                              >
                                                <Plus className="w-3 h-3" />
                                                <span>Tambah Catatan</span>
                                              </button>
                                            </div>

                                            {noteGroups.length === 0 ? (
                                              <p className="text-[10px] text-[#8FA4BF] leading-snug">
                                                Opsional — tambahkan info khusus yang muncul saat pembeli memilih <strong>{opt.label || 'opsi ini'}</strong>.
                                              </p>
                                            ) : (
                                              noteGroups.map((noteGrp, nIdx) => (
                                                <div
                                                  key={noteGrp.id}
                                                  className="p-2.5 rounded-lg bg-white border border-[#DCE5EF] border-l-[3px] border-l-amber-400 space-y-2"
                                                >
                                                  <div className="flex items-center gap-1.5">
                                                    <input
                                                      type="text"
                                                      value={noteGrp.title}
                                                      placeholder="Judul catatan (misal: Catatan Pengiriman:)"
                                                      onChange={(e) => {
                                                        const nextNotes = noteGroups.map(
                                                          (ng, ni) =>
                                                            ni === nIdx
                                                              ? { ...ng, title: e.target.value }
                                                              : ng
                                                        );
                                                        updateOrderTypeShippingNotes(
                                                          orderBtn.id,
                                                          optList,
                                                          idx,
                                                          nextNotes
                                                        );
                                                      }}
                                                      className="flex-1 h-8 px-2.5 text-[11px] font-bold text-[#17243D] rounded-lg border border-[#DCE5EF] bg-[#FFFBEB]/60 focus:bg-white outline-none focus:border-amber-400"
                                                    />
                                                    <button
                                                      type="button"
                                                      aria-label="Hapus blok catatan"
                                                      title="Hapus blok catatan ini"
                                                      onClick={() =>
                                                        updateOrderTypeShippingNotes(
                                                          orderBtn.id,
                                                          optList,
                                                          idx,
                                                          noteGroups.filter((_, ni) => ni !== nIdx)
                                                        )
                                                      }
                                                      className="w-7 h-7 rounded-lg border border-transparent hover:border-rose-200 flex items-center justify-center text-[#8FA4BF] hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0 transition-colors"
                                                    >
                                                      <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                  </div>
                                                  <div className="space-y-1.5 pl-1">
                                                    {noteGrp.items.map((itemText, itemIdx) => (
                                                      <div
                                                        key={itemIdx}
                                                        className="flex items-center gap-1.5"
                                                      >
                                                        <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />
                                                        <input
                                                          type="text"
                                                          value={itemText}
                                                          placeholder="Contoh: Durasi masak ± 30 menit"
                                                          onChange={(e) => {
                                                            const nextNotes = noteGroups.map(
                                                              (ng, ni) =>
                                                                ni === nIdx
                                                                  ? {
                                                                      ...ng,
                                                                      items: ng.items.map(
                                                                        (it, ii) =>
                                                                          ii === itemIdx
                                                                            ? e.target.value
                                                                            : it
                                                                      ),
                                                                    }
                                                                  : ng
                                                            );
                                                            updateOrderTypeShippingNotes(
                                                              orderBtn.id,
                                                              optList,
                                                              idx,
                                                              nextNotes
                                                            );
                                                          }}
                                                          onKeyDown={(e) => {
                                                            if (e.key === 'Enter') {
                                                              e.preventDefault();
                                                              const nextItems = [...noteGrp.items];
                                                              nextItems.splice(itemIdx + 1, 0, '');
                                                              const nextNotes = noteGroups.map(
                                                                (ng, ni) =>
                                                                  ni === nIdx
                                                                    ? { ...ng, items: nextItems }
                                                                    : ng
                                                              );
                                                              updateOrderTypeShippingNotes(
                                                                orderBtn.id,
                                                                optList,
                                                                idx,
                                                                nextNotes
                                                              );
                                                            }
                                                          }}
                                                          className="flex-1 h-8 px-2.5 text-[11px] rounded-lg border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                                                        />
                                                        <button
                                                          type="button"
                                                          aria-label="Hapus poin catatan"
                                                          title="Hapus baris catatan ini"
                                                          onClick={() => {
                                                            const nextItems = noteGrp.items.filter(
                                                              (_, ii) => ii !== itemIdx
                                                            );
                                                            const nextNotes =
                                                              nextItems.length === 0
                                                                ? noteGroups.filter(
                                                                    (_, ni) => ni !== nIdx
                                                                  )
                                                                : noteGroups.map((ng, ni) =>
                                                                    ni === nIdx
                                                                      ? { ...ng, items: nextItems }
                                                                      : ng
                                                                  );
                                                            updateOrderTypeShippingNotes(
                                                              orderBtn.id,
                                                              optList,
                                                              idx,
                                                              nextNotes
                                                            );
                                                          }}
                                                          className="w-7 h-7 rounded-lg text-[#8FA4BF] hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
                                                        >
                                                          <X className="w-3.5 h-3.5" />
                                                        </button>
                                                      </div>
                                                    ))}
                                                    <button
                                                      type="button"
                                                      onClick={() => {
                                                        const nextNotes = noteGroups.map(
                                                          (ng, ni) =>
                                                            ni === nIdx
                                                              ? { ...ng, items: [...ng.items, ''] }
                                                              : ng
                                                        );
                                                        updateOrderTypeShippingNotes(
                                                          orderBtn.id,
                                                          optList,
                                                          idx,
                                                          nextNotes
                                                        );
                                                      }}
                                                      className="inline-flex items-center gap-1 h-7 px-2 rounded-md text-[10.5px] font-semibold text-[#00A873] hover:bg-[#ECFDF6] cursor-pointer transition-colors"
                                                    >
                                                      <Plus className="w-3 h-3" />
                                                      <span>Tambah Poin Catatan</span>
                                                    </button>
                                                  </div>
                                                </div>
                                              ))
                                            )}
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}

                                <button
                                  type="button"
                                  onClick={() =>
                                    handleAddOrderTypeShippingOption(orderBtn.id, optList)
                                  }
                                  className="w-full h-9 inline-flex items-center justify-center gap-1.5 px-3 rounded-xl border border-dashed border-[#00C98A] bg-[#ECFDF6]/40 hover:bg-[#ECFDF6] text-[#059669] text-[11.5px] font-bold cursor-pointer transition-colors"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                  <span>Tambah Pilihan Layanan Baru</span>
                                </button>
                        </div>
                      )}
                      </section>
                    </div>
                    </Fragment>
                  );
                })}

                {/* Pinned Bottom Section: Atur Total */}
                {(() => {
                  const isAturTotalExpanded = isCheckoutCardExpanded(ATUR_TOTAL_CARD_KEY);

                  return (
                <section className="bg-white rounded-2xl border border-[#C5DCDC] shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] flex flex-col shrink-0 overflow-hidden">
                  <div className="px-4 py-3 flex items-center justify-between gap-2 bg-white shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleCheckoutCardExpanded(ATUR_TOTAL_CARD_KEY)}
                      className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <ShoppingCart className="w-3.5 h-3.5 text-[#1F9D97] shrink-0" />
                      <h3 className="text-[12px] font-bold text-[#1F1D48] truncate">
                        Atur Total
                      </h3>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleCheckoutCardExpanded(ATUR_TOTAL_CARD_KEY)}
                      aria-label={isAturTotalExpanded ? 'Tutup card' : 'Buka card'}
                      className="p-1 rounded-md text-[#51637D] hover:bg-[#EEF4FA] cursor-pointer shrink-0"
                    >
                      {isAturTotalExpanded ? (
                        <ChevronDown className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>

                  {isAturTotalExpanded && (
                  <div className="p-3.5 border-t border-[#DCE5EF] space-y-3">
                  {/* 1. Judul Laman Checkout (Toggle aktif/tidak + buat/edit/hapus) */}
                  {(() => {
                    const pageTitleEnabled = checkout.checkoutPageTitleEnabled !== false;
                    const pageTitleVal =
                      checkout.checkoutPageTitle !== undefined
                        ? checkout.checkoutPageTitle
                        : 'Checkout Pesanan';
                    const hasPageTitle = pageTitleVal !== '';
                    return (
                      <div className="p-2.5 rounded-lg bg-[#F8FBFE] border border-[#DCE5EF] space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-[11.5px] font-bold text-[#17243D] min-w-0 truncate">
                            1. Judul Laman Checkout
                          </div>
                          <ToggleSwitch
                            checked={pageTitleEnabled}
                            onChange={(val) => updateCheckout({ checkoutPageTitleEnabled: val })}
                            label="Aktifkan Judul Laman Checkout"
                          />
                        </div>

                        {pageTitleEnabled &&
                          (hasPageTitle ? (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={pageTitleVal}
                                placeholder="Contoh: Checkout Pesanan / Formulir Booking..."
                                onChange={(e) =>
                                  updateCheckout({ checkoutPageTitle: e.target.value })
                                }
                                className="flex-1 h-7 px-2.5 text-[11.5px] font-semibold rounded-md border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                              />
                              <button
                                type="button"
                                aria-label="Hapus judul laman"
                                title="Hapus judul laman"
                                onClick={() => updateCheckout({ checkoutPageTitle: '' })}
                                className="p-1.5 rounded-md text-[#8FA4BF] hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                updateCheckout({ checkoutPageTitle: 'Checkout Pesanan' })
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-dashed border-[#00C98A] text-[#00A873] hover:bg-[#ECFDF6] text-[11px] font-semibold cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                              <span>Buat Judul Laman</span>
                            </button>
                          ))}
                      </div>
                    );
                  })()}

                  {/* 2. Ringkasan Total & CTA (Edit nama judul, label total & buat/edit/hapus opsi) */}
                  {(() => {
                    const summaryTitleEnabled = checkout.checkoutSummaryTitleEnabled !== false;
                    const summaryTitleVal =
                      checkout.checkoutSummaryTitle !== undefined
                        ? checkout.checkoutSummaryTitle
                        : 'Ringkasan Pesanan';
                    const hasSummaryTitle = summaryTitleVal !== '';

                    const totalEnabled = checkout.checkoutTotalEnabled !== false;
                    const totalLabelVal =
                      checkout.checkoutTotalLabel !== undefined
                        ? checkout.checkoutTotalLabel
                        : 'Total Pesanan';
                    const hasTotalLabel = totalLabelVal !== '';

                    const summaryRows = checkout.checkoutSummaryRows ?? [];
                    const optionPresets = [
                      'Total Pesanan',
                      'Total Bayar',
                      'List Tanya',
                      'Ringkasan Pesanan',
                    ];

                    return (
                      <div className="p-2.5 rounded-lg bg-[#F8FBFE] border border-[#DCE5EF] space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-[11.5px] font-bold text-[#17243D] min-w-0 truncate">
                            2. Ringkasan Total &amp; CTA
                          </div>
                        </div>

                        {/* Sub-item A: Judul Card Ringkasan */}
                        <div className="p-2 rounded-md bg-white border border-[#DCE5EF] space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold text-[#17243D]">
                              Judul Card Ringkasan
                            </span>
                            <ToggleSwitch
                              checked={summaryTitleEnabled}
                              onChange={(val) =>
                                updateCheckout({ checkoutSummaryTitleEnabled: val })
                              }
                              label="Tampilkan Judul Card Ringkasan"
                            />
                          </div>
                          {summaryTitleEnabled &&
                            (hasSummaryTitle ? (
                              <div className="space-y-1.5">
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="text"
                                    value={summaryTitleVal}
                                    placeholder="Contoh: Ringkasan Pesanan / Total Bayar / List Tanya"
                                    onChange={(e) =>
                                      updateCheckout({ checkoutSummaryTitle: e.target.value })
                                    }
                                    className="flex-1 h-7 px-2 text-[11.5px] font-semibold rounded-md border border-[#DCE5EF] bg-[#F8FBFE] focus:bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                                  />
                                  <button
                                    type="button"
                                    aria-label="Hapus judul ringkasan"
                                    title="Hapus judul ringkasan"
                                    onClick={() => updateCheckout({ checkoutSummaryTitle: '' })}
                                    className="p-1.5 rounded-md text-[#8FA4BF] hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                                <div className="flex flex-wrap items-center gap-1">
                                  {optionPresets.map((preset) => (
                                    <button
                                      key={`st_${preset}`}
                                      type="button"
                                      onClick={() =>
                                        updateCheckout({ checkoutSummaryTitle: preset })
                                      }
                                      className={`px-2 py-0.5 rounded text-[10px] font-semibold border cursor-pointer transition-colors ${
                                        summaryTitleVal === preset
                                          ? 'bg-[#17243D] text-white border-[#17243D]'
                                          : 'bg-[#F8FBFE] text-[#51637D] border-[#DCE5EF] hover:border-[#00C98A] hover:text-[#00A873]'
                                      }`}
                                    >
                                      {preset}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  updateCheckout({ checkoutSummaryTitle: 'Ringkasan Pesanan' })
                                }
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-dashed border-[#00C98A] text-[#00A873] hover:bg-[#ECFDF6] text-[10.5px] font-semibold cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                                <span>Buat Judul Ringkasan</span>
                              </button>
                            ))}
                        </div>

                        {/* Sub-item B: Label Opsi Total Utama */}
                        <div className="p-2 rounded-md bg-white border border-[#DCE5EF] space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold text-[#17243D]">
                              Label Baris Total Utama
                            </span>
                            <ToggleSwitch
                              checked={totalEnabled}
                              onChange={(val) => updateCheckout({ checkoutTotalEnabled: val })}
                              label="Tampilkan Baris Total Utama"
                            />
                          </div>
                          {totalEnabled &&
                            (hasTotalLabel ? (
                              <div className="space-y-1.5">
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="text"
                                    value={totalLabelVal}
                                    placeholder="Contoh: Total Pesanan / Total Bayar / List Tanya"
                                    onChange={(e) =>
                                      updateCheckout({ checkoutTotalLabel: e.target.value })
                                    }
                                    className="flex-1 h-7 px-2 text-[11.5px] font-semibold rounded-md border border-[#DCE5EF] bg-[#F8FBFE] focus:bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                                  />
                                  <button
                                    type="button"
                                    aria-label="Hapus label total"
                                    title="Hapus label total"
                                    onClick={() => updateCheckout({ checkoutTotalLabel: '' })}
                                    className="p-1.5 rounded-md text-[#8FA4BF] hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                                <div className="flex flex-wrap items-center gap-1">
                                  {['Total Pesanan', 'Total Bayar', 'Total Estimasi', 'List Tanya'].map(
                                    (preset) => (
                                      <button
                                        key={`tl_${preset}`}
                                        type="button"
                                        onClick={() =>
                                          updateCheckout({ checkoutTotalLabel: preset })
                                        }
                                        className={`px-2 py-0.5 rounded text-[10px] font-semibold border cursor-pointer transition-colors ${
                                          totalLabelVal === preset
                                            ? 'bg-[#00C98A] text-white border-[#00C98A]'
                                            : 'bg-[#F8FBFE] text-[#51637D] border-[#DCE5EF] hover:border-[#00C98A] hover:text-[#00A873]'
                                        }`}
                                      >
                                        {preset}
                                      </button>
                                    )
                                  )}
                                </div>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  updateCheckout({ checkoutTotalLabel: 'Total Pesanan' })
                                }
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-dashed border-[#00C98A] text-[#00A873] hover:bg-[#ECFDF6] text-[10.5px] font-semibold cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                                <span>Buat Label Total</span>
                              </button>
                            ))}
                        </div>

                        {/* Sub-item C: Opsi Baris Ringkasan Tambahan (Buat / Edit / Hapus) */}
                        <div className="p-2 rounded-md bg-white border border-[#DCE5EF] space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold text-[#17243D]">
                              Opsi Tambahan di Ringkasan ({summaryRows.length})
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateCheckout({
                                  checkoutSummaryRows: [
                                    ...summaryRows,
                                    {
                                      id: makeLocalId('sumrow'),
                                      label: 'Ongkir / Biaya Layanan',
                                      value: 'Konfirmasi Admin',
                                      enabled: true,
                                    },
                                  ],
                                })
                              }
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[#DCE5EF] bg-[#F8FBFE] hover:border-[#00C98A] hover:text-[#00A873] text-[10.5px] font-semibold text-[#17243D] cursor-pointer"
                            >
                              <Plus className="w-2.5 h-2.5" />
                              <span>Tambah Opsi</span>
                            </button>
                          </div>

                          {summaryRows.length > 0 && (
                            <div className="space-y-1.5">
                              {summaryRows.map((row, rIdx) => (
                                <div
                                  key={row.id}
                                  className="grid grid-cols-1 sm:grid-cols-12 gap-1.5 items-center"
                                >
                                  <div className="sm:col-span-5 flex items-center gap-1.5">
                                    <input
                                      type="checkbox"
                                      checked={row.enabled !== false}
                                      onChange={(e) => {
                                        const next = summaryRows.map((r, i) =>
                                          i === rIdx ? { ...r, enabled: e.target.checked } : r
                                        );
                                        updateCheckout({ checkoutSummaryRows: next });
                                      }}
                                      className="w-3.5 h-3.5 rounded accent-[#00C98A] shrink-0 cursor-pointer"
                                    />
                                    <input
                                      type="text"
                                      value={row.label}
                                      placeholder="Nama opsi (misal: Ongkir)"
                                      onChange={(e) => {
                                        const next = summaryRows.map((r, i) =>
                                          i === rIdx ? { ...r, label: e.target.value } : r
                                        );
                                        updateCheckout({ checkoutSummaryRows: next });
                                      }}
                                      className="flex-1 min-w-0 h-7 px-2 text-[11px] font-semibold rounded-md border border-[#DCE5EF] bg-[#F8FBFE] focus:bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                                    />
                                  </div>
                                  <div className="sm:col-span-7 flex items-center gap-1">
                                    <input
                                      type="text"
                                      value={row.value}
                                      placeholder="Keterangan / nilai (misal: Konfirmasi Admin)"
                                      onChange={(e) => {
                                        const next = summaryRows.map((r, i) =>
                                          i === rIdx ? { ...r, value: e.target.value } : r
                                        );
                                        updateCheckout({ checkoutSummaryRows: next });
                                      }}
                                      className="flex-1 min-w-0 h-7 px-2 text-[11px] rounded-md border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                                    />
                                    <button
                                      type="button"
                                      aria-label="Hapus opsi ringkasan"
                                      onClick={() =>
                                        updateCheckout({
                                          checkoutSummaryRows: summaryRows.filter(
                                            (_, i) => i !== rIdx
                                          ),
                                        })
                                      }
                                      className="p-1 rounded-md text-[#8FA4BF] hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })()}

                  {/* 3. Tombol CTA & Kalimat Pembuka WA */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                        Teks Tombol Kirim Pesanan
                      </label>
                      <input
                        type="text"
                        value={checkout.checkoutButtonLabel ?? 'Kirim Pesanan via WhatsApp'}
                        onChange={(e) => updateCheckout({ checkoutButtonLabel: e.target.value })}
                        className="w-full h-8 px-2.5 text-[11.5px] rounded-lg border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                        Warna Tombol WA
                      </label>
                      <div className="flex items-center gap-2 h-8 px-2 rounded-lg border border-[#DCE5EF] bg-white">
                        <input
                          type="color"
                          value={checkout.checkoutAccentColor || '#059669'}
                          onChange={(e) => updateCheckout({ checkoutAccentColor: e.target.value })}
                          className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer"
                        />
                        <span className="text-[11px] font-mono text-[#51637D] uppercase">
                          {checkout.checkoutAccentColor || '#059669'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#17243D] mb-1">
                      Kalimat Pembuka Pesan WA Checkout
                    </label>
                    <textarea
                      rows={2}
                      value={checkout.whatsappIntro ?? 'Halo, saya ingin memesan produk berikut:'}
                      onChange={(e) => updateCheckout({ whatsappIntro: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-[11.5px] rounded-lg border border-[#DCE5EF] bg-white text-[#17243D] outline-none focus:border-[#00C98A]"
                    />
                  </div>
                  </div>
                  )}
                </section>
                  );
                })()}

                {isCombinedTrack && (
                  <ConsultCenterSettingsPanel
                    consult={consultCenter}
                    onChange={updateConsultCenter}
                  />
                )}
              </div>
            )}
    </>
  );

  const renderRightPanelInner = (activePreviewMode: LivePreviewMode) => (
              activePreviewMode === 'template_web' ? (
                <TemplateWebHubPreview
                  template={activeWebTemplate}
                  canEditCanvas={canEditCanvas}
                  onApplyTemplate={(tpl) => {
                    onApplyWebTemplate?.(tpl);
                    showQuickSyncNotice(`Template Web "${tpl.name}" diterapkan ke usaha aktif.`);
                  }}
                />
              ) : activePreviewMode === 'produk' ? (
                <CanvasProductsHubPreview
                  project={project}
                  activeProjectId={activeProjectId}
                  selectedProductKey={selectedEditProductKey}
                />
              ) : activePreviewMode === 'bisnis' ? (
                /* MODE 0: Daftar Nomor WhatsApp Admin — Profil Usaha Floating Card Style */
                <div className="order-hub-admin-panel flex-1 min-h-0 flex flex-col">
                  {/* Header: Nomor WhatsApp Admin di atas kanvas */}
                  <div className="px-1 pt-0.5 pb-3 shrink-0 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-8 h-8 rounded-xl bg-white border border-[#C5DCDC] shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] text-[#1F9D97] flex items-center justify-center shrink-0">
                        <MessageCircle className="w-4 h-4" />
                      </span>
                      <div className="min-w-0 flex items-center gap-2 flex-wrap">
                        <h3 className="text-[12.5px] font-bold text-[#1F1D48] truncate">
                          Nomor WhatsApp Admin
                        </h3>
                        <span className="px-2 py-0.5 rounded-full bg-white border border-[#C5DCDC] text-[#1F9D97] text-[10.5px] font-bold tabular-nums shrink-0">
                          {waContacts.length}
                        </span>
                        {project.title?.trim() && (
                          <span className="px-2 py-0.5 rounded-full bg-[#E4F7F6] border border-[#1F9D97]/30 text-[#1F1D48] text-[10px] font-semibold truncate max-w-[140px]">
                            {project.title}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <IconTooltipButton
                        label="Samain semua WA ke nomor utama"
                        tooltipAlign="right"
                        onClick={handleSyncAllWaToCenter}
                        className="w-8 h-8 rounded-full bg-white border border-[#C5DCDC] shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] hover:border-[#1F9D97] text-[#1F1D48] hover:text-[#1F9D97] transition-colors"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </IconTooltipButton>
                      <button
                        type="button"
                        onClick={handleAddWaContact}
                        className="inline-flex items-center gap-1 h-8 px-3 rounded-full bg-white border border-[#C5DCDC] hover:border-[#1F9D97] text-[#1F1D48] hover:text-[#1F9D97] text-[12px] font-semibold cursor-pointer shrink-0 whitespace-nowrap shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] active:scale-[0.98] transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Tambah WA</span>
                      </button>
                      {onSaveProject && (
                        <button
                          type="button"
                          onClick={() => void handleSaveWaContactsToDb()}
                          disabled={isSavingWaAdmin || isSavingProject}
                          className="inline-flex items-center gap-1.5 h-8 px-3.5 order-hub-btn-teal text-[12px] font-semibold cursor-pointer shrink-0 whitespace-nowrap shadow-[0_2px_4px_-1px_rgba(31,29,72,0.10)] active:scale-[0.98] disabled:opacity-65 disabled:cursor-not-allowed"
                        >
                          {isSavingWaAdmin || isSavingProject ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : waSavedJustNow ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Save className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {isSavingWaAdmin || isSavingProject
                              ? 'Menyimpan...'
                              : waSavedJustNow
                              ? 'Tersimpan'
                              : 'Simpan'}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain pr-1 pb-2 space-y-3">
                    {waConnectionNotice && (
                      <div className="px-3 py-2 rounded-xl bg-[#E4F7F6] border border-[#1F9D97]/35 text-[11px] font-semibold text-[#1F1D48] flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5 text-[#1F9D97] shrink-0" />
                        <span>{waConnectionNotice}</span>
                      </div>
                    )}

                    {/* Daftar Kartu Admin WhatsApp */}
                    <div className="space-y-2.5">
                      {waContacts.map((contact, idx) => {
                        const cleanNum = contact.phone?.trim()
                          ? normalizeWhatsappNumber(contact.phone)
                          : '';
                        const routedProductCount = orderableItems.filter((it) => {
                          const r = resolveItemWaContact(
                            checkout,
                            it.key,
                            waCenter.mainPhone,
                            it.blockId,
                            it.blockOrderButtonId
                          );
                          return r.contactId === contact.id || (contact.isPrimary && r.mode === 'primary');
                        }).length;

                        return (
                          <div
                            key={contact.id}
                            className={`rounded-2xl border p-3.5 space-y-2.5 transition-all bg-white ${
                              contact.isPrimary
                                ? 'border-[#1F9D97]/65 shadow-[0_2px_5px_-1px_rgba(31,157,151,0.14)]'
                                : 'border-[#C5DCDC] shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span
                                  className={`w-2 h-2 rounded-full shrink-0 ${
                                    cleanNum ? 'bg-[#1F9D97]' : 'bg-[#D4950B]'
                                  }`}
                                />
                                <span className="text-[11px] font-semibold text-[#1F1D48] truncate">
                                  {contact.name?.trim() ||
                                    (idx === 0 ? 'Admin Utama' : `Admin ${idx + 1}`)}
                                </span>
                                {contact.isPrimary && (
                                  <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#FDE068] text-[#1F1D48] text-[9.5px] font-bold shrink-0">
                                    <Star className="w-2.5 h-2.5 fill-current" />
                                    <span>Utama</span>
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                {!contact.isPrimary && (
                                  <button
                                    type="button"
                                    onClick={() => handleSetPrimaryWaContact(contact.id)}
                                    className="inline-flex items-center gap-1 h-7 px-2.5 rounded-full text-[10.5px] font-semibold border border-[#C5DCDC] bg-[#EFF6F6] text-[#1F1D48] hover:border-[#1F9D97] hover:text-[#1F9D97] transition-colors cursor-pointer whitespace-nowrap"
                                  >
                                    <Star className="w-3 h-3" />
                                    <span>Jadikan Utama</span>
                                  </button>
                                )}
                                {waContacts.length > 1 && (
                                  <IconTooltipButton
                                    label="Hapus nomor WA"
                                    tooltipAlign="right"
                                    onClick={() => handleDeleteWaContact(contact.id)}
                                    className="w-7 h-7 rounded-full border border-[#C5DCDC] bg-white text-slate-400 hover:text-red-600 hover:border-red-200 hover:bg-red-50 transition-colors"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </IconTooltipButton>
                                )}
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <input
                                type="text"
                                value={contact.name}
                                onChange={(e) =>
                                  handleUpdateWaContact(contact.id, { name: e.target.value })
                                }
                                placeholder={
                                  idx === 0 ? 'Nama (mis. Admin Utama)' : `Nama Admin ${idx + 1}`
                                }
                                className="w-full h-8 px-2.5 rounded-xl border border-[#C5DCDC] bg-[#F4FAFA] focus:bg-white text-[11.5px] font-medium text-[#1F1D48] outline-none"
                              />
                              <input
                                type="text"
                                value={contact.phone}
                                onChange={(e) =>
                                  handleUpdateWaContact(contact.id, { phone: e.target.value })
                                }
                                placeholder="No. WA (6281234567890)"
                                className="w-full h-8 px-2.5 rounded-xl border border-[#C5DCDC] bg-[#F4FAFA] focus:bg-white text-[11.5px] font-mono text-[#1F1D48] outline-none tabular-nums"
                              />
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#EFF6F6] text-[10.5px] tabular-nums">
                              <span
                                className={
                                  cleanNum
                                    ? 'font-mono font-semibold text-[#1F9D97]'
                                    : 'text-[#D4950B] font-semibold'
                                }
                              >
                                {cleanNum ? `Siap terima chat · +${cleanNum}` : 'Nomor WA belum diisi nih'}
                              </span>
                              <span className="text-slate-500">
                                {routedProductCount} produk nyambung
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div
                      data-hub-guide="true"
                      className="rounded-xl border border-[#C5DCDC] bg-white px-3.5 py-2.5 text-[11px] text-slate-600 leading-relaxed"
                    >
                      Mau bagi nomor WA beda-beda per <strong className="text-[#1F1D48]">Tipe Order</strong>? Atur di menu{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setJalurSubTab('tipe');
                          handleTabSwitch('jalur');
                        }}
                        className="font-semibold text-[#1F9D97] hover:underline cursor-pointer"
                      >
                        Tipe &amp; Tombol
                      </button>
                      , atau khusus per <strong className="text-[#1F1D48]">Produk</strong> di menu{' '}
                      <button
                        type="button"
                        onClick={() => handleTabSwitch('produk')}
                        className="font-semibold text-[#1F9D97] hover:underline cursor-pointer"
                      >
                        Produk
                      </button>
                      .
                    </div>
                  </div>
                </div>
              ) : activePreviewMode === 'catatan_stok' ? (
                /* MODE: CATATAN & STOK — Atas: Atur Jenis Stok (+ Tipe), Bawah: Stok Grup/Item yang diklik di kiri */
                (() => {
                  const focusedGroup =
                    catatanStokFocus
                      ? catatanStokGroups.find((g) => g.groupId === catatanStokFocus.groupId) ??
                        null
                      : null;
                  const focusedItem =
                    catatanStokFocus?.type === 'item'
                      ? orderableItems.find((it) => it.key === catatanStokFocus.itemKey) ?? null
                      : null;
                  const activeTargetType: 'group' | 'item' | null = focusedItem
                    ? 'item'
                    : focusedGroup
                    ? 'group'
                    : null;
                  const activeTargetKey =
                    activeTargetType === 'item' && focusedItem
                      ? focusedItem.key
                      : activeTargetType === 'group' && focusedGroup
                      ? focusedGroup.groupId
                      : '';
                  const activeAssignments: ProductStockAssignment[] =
                    activeTargetType === 'item'
                      ? checkout.itemStockMap?.[activeTargetKey] ?? []
                      : activeTargetType === 'group'
                      ? checkout.groupStockMap?.[activeTargetKey] ?? []
                      : [];
                  const inheritedGroupAssignments: ProductStockAssignment[] =
                    activeTargetType === 'item' && focusedGroup
                      ? checkout.groupStockMap?.[focusedGroup.groupId] ?? []
                      : [];

                  return (
                    <div className="flex-1 min-h-0 flex flex-col gap-3 overflow-hidden">
                      {/* KANAN ATAS: Atur Jenis Stok (+ Tipe) */}
                      <section className="bg-white rounded-2xl border border-[#C5DCDC] shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] flex flex-col lg:max-h-[44%] min-h-0 overflow-hidden shrink-0">
                        <div className="px-4 py-2.5 border-b border-[#D5E6E6] flex items-center justify-between gap-2 shrink-0">
                          <div className="flex items-center gap-2 min-w-0">
                            <h3 className="text-[12px] font-bold text-[#1F1D48] truncate">
                              Atur Jenis Stok
                            </h3>
                            <span className="px-2 py-0.5 rounded-full bg-[#E4F7F6] text-[10.5px] font-semibold text-[#1F9D97] tabular-nums shrink-0">
                              {stockTypes.length}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={handleAddStockType}
                            className="inline-flex items-center gap-1 h-7 px-3 rounded-full bg-[#1F9D97] hover:bg-[#17827D] text-white text-[11.5px] font-semibold transition-colors cursor-pointer shrink-0"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Tipe</span>
                          </button>
                        </div>

                        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 space-y-1.5">
                          {stockTypes.map((st) => (
                            <div
                              key={st.id}
                              className="flex items-center gap-1.5 p-1.5 rounded-lg border border-[#DCE5EF] bg-[#F8FBFE]"
                            >
                              <input
                                type="color"
                                value={st.color || '#059669'}
                                onChange={(e) =>
                                  handleUpdateStockType(st.id, { color: e.target.value })
                                }
                                title="Warna label stok"
                                className="w-6 h-6 rounded border-0 bg-transparent cursor-pointer shrink-0"
                              />
                              <input
                                type="text"
                                value={st.label}
                                onChange={(e) =>
                                  handleUpdateStockType(st.id, { label: e.target.value })
                                }
                                placeholder="Nama jenis stok..."
                                className="flex-1 min-w-0 h-7 px-2 rounded-md border border-[#DCE5EF] bg-white text-[11px] font-semibold text-[#17243D] outline-none focus:border-[#00C98A]"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateStockType(st.id, {
                                    isOutOfStock: !st.isOutOfStock,
                                  })
                                }
                                title="Status ketersediaan tipe stok ini"
                                className={`h-7 px-2 rounded-md border text-[10px] font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                                  st.isOutOfStock
                                    ? 'bg-rose-50 text-rose-600 border-rose-200'
                                    : 'bg-[#ECFDF6] text-[#059669] border-[#00C98A]/40'
                                }`}
                              >
                                {st.isOutOfStock ? 'Habis' : 'Bisa Pesan'}
                              </button>
                              {stockTypes.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteStockType(st.id)}
                                  title="Hapus tipe stok"
                                  className="w-7 h-7 rounded-md border border-[#DCE5EF] bg-white text-[#8FA4BF] hover:text-rose-500 hover:border-rose-200 flex items-center justify-center shrink-0 cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      </section>

                      {/* KANAN BAWAH: Tambahkan Jenis Stok untuk Grup / Item yang diklik di kiri */}
                      <section className="bg-white rounded-2xl border border-[#C5DCDC] shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] flex flex-col flex-1 min-h-0 overflow-hidden">
                        <div className="px-4 py-2.5 border-b border-[#D5E6E6] flex items-center justify-between gap-2 shrink-0">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <h3 className="text-[12px] font-bold text-[#1F1D48] truncate">
                                {activeTargetType === 'item' && focusedItem
                                  ? focusedItem.title
                                  : activeTargetType === 'group' && focusedGroup
                                  ? focusedGroup.groupTitle
                                  : 'Stok Grup & Item'}
                              </h3>
                              {activeTargetType && (
                                <span className="px-1.5 py-0.5 rounded bg-[#ECFDF6] text-[#059669] text-[9.5px] font-bold shrink-0">
                                  {activeTargetType === 'item' ? 'Item' : 'Grup'}
                                </span>
                              )}
                            </div>
                          </div>
                          {activeTargetType === 'item' && focusedGroup && (
                            <button
                              type="button"
                              onClick={() =>
                                setCatatanStokFocus({
                                  type: 'group',
                                  groupId: focusedGroup.groupId,
                                })
                              }
                              className="h-6 px-2 rounded-md border border-[#DCE5EF] bg-[#F8FBFE] hover:bg-white text-[10px] font-semibold text-[#51637D] hover:text-[#17243D] cursor-pointer shrink-0"
                            >
                              ← Ke Grup
                            </button>
                          )}
                        </div>

                        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 space-y-3">
                          {!activeTargetType ? (
                            <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FBFE] p-4 text-center space-y-2.5">
                              <div className="text-[11.5px] font-bold text-[#17243D]">
                                Pilih Grup atau Item di Kolom Kiri
                              </div>
                              <p className="text-[10.5px] text-[#5B708B] leading-relaxed">
                                Klik salah satu grup atau item produk di sebelah kiri untuk menambahkan jenis stok.
                              </p>
                              {catatanStokGroups.length > 0 && (
                                <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                                  {catatanStokGroups.map((g) => (
                                    <button
                                      key={`quick-grp-${g.groupId}`}
                                      type="button"
                                      onClick={() => {
                                        setExpandedCatatanStokGroups((prev) => ({
                                          ...prev,
                                          [g.groupId]: true,
                                        }));
                                        setCatatanStokFocus({
                                          type: 'group',
                                          groupId: g.groupId,
                                        });
                                      }}
                                      className="h-6 px-2.5 rounded-md border border-[#DCE5EF] bg-white hover:border-[#00C98A] text-[10.5px] font-semibold text-[#17243D] cursor-pointer"
                                    >
                                      {g.groupTitle}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          ) : (
                            <>
                              {/* Tambah / Pilih Jenis Stok */}
                              <div className="space-y-1.5">
                                <div className="text-[11px] font-bold text-[#17243D]">
                                  Tambahkan Jenis Stok
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                  {stockTypes.map((st) => {
                                    const selected = activeAssignments.some(
                                      (a) => a.stockTypeId === st.id
                                    );
                                    return (
                                      <button
                                        key={`pick-st-${st.id}`}
                                        type="button"
                                        onClick={() =>
                                          handleToggleStockAssignment(
                                            activeTargetType,
                                            activeTargetKey,
                                            st.id
                                          )
                                        }
                                        style={
                                          selected
                                            ? {
                                                backgroundColor: st.color,
                                                borderColor: st.color,
                                                color: '#FFFFFF',
                                              }
                                            : {
                                                borderColor: `${st.color}45`,
                                                color: '#17243D',
                                              }
                                        }
                                        className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                                          selected ? 'shadow-2xs' : 'bg-white hover:bg-[#F8FBFE]'
                                        }`}
                                      >
                                        {selected ? (
                                          <Check className="w-3 h-3 shrink-0" />
                                        ) : (
                                          <span
                                            style={{ backgroundColor: st.color }}
                                            className="w-2 h-2 rounded-full shrink-0"
                                          />
                                        )}
                                        <span>{st.label}</span>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>

                              {/* Jenis Stok Terpasang + Jumlah/Info Opsional */}
                              <div className="space-y-1.5">
                                <div className="text-[11px] font-bold text-[#17243D]">
                                  Jenis Stok Terpasang ({activeAssignments.length})
                                </div>
                                {activeAssignments.length === 0 ? (
                                  <div className="rounded-lg border border-dashed border-[#DCE5EF] bg-[#F8FBFE] px-3 py-2.5 text-[10.5px] text-[#5B708B]">
                                    Belum ada jenis stok ditambahkan pada{' '}
                                    {activeTargetType === 'item' ? 'item' : 'grup'} ini. Klik salah satu tipe di atas untuk menambahkan.
                                  </div>
                                ) : (
                                  <div className="space-y-1.5">
                                    {activeAssignments.map((assign) => {
                                      const st = stockTypes.find(
                                        (t) => t.id === assign.stockTypeId
                                      );
                                      if (!st) return null;
                                      return (
                                        <div
                                          key={`assigned-${st.id}`}
                                          className="flex items-center gap-2 p-2 rounded-lg border border-[#DCE5EF] bg-[#F8FBFE]"
                                        >
                                          <span
                                            style={{
                                              backgroundColor: `${st.color}18`,
                                              color: st.color,
                                              borderColor: `${st.color}40`,
                                            }}
                                            className="px-2 py-0.5 rounded-md border text-[10.5px] font-bold shrink-0 whitespace-nowrap"
                                          >
                                            {st.label}
                                          </span>
                                          <input
                                            type="text"
                                            value={assign.quantity ?? ''}
                                            onChange={(e) =>
                                              handleUpdateStockAssignmentQty(
                                                activeTargetType,
                                                activeTargetKey,
                                                st.id,
                                                e.target.value
                                              )
                                            }
                                            placeholder="Jumlah / info (opsional, mis. Sisa 5)"
                                            className="flex-1 min-w-0 h-7 px-2 rounded-md border border-[#DCE5EF] bg-white text-[10.5px] text-[#17243D] placeholder:text-[#94A3B8] outline-none focus:border-[#00C98A]"
                                          />
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleToggleStockAssignment(
                                                activeTargetType,
                                                activeTargetKey,
                                                st.id
                                              )
                                            }
                                            title="Hapus stok ini"
                                            className="w-6 h-6 rounded-md border border-[#DCE5EF] bg-white text-[#8FA4BF] hover:text-rose-500 hover:border-rose-200 flex items-center justify-center shrink-0 cursor-pointer"
                                          >
                                            <X className="w-3 h-3" />
                                          </button>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>

                              {/* Inherited Group Stocks when editing an Item */}
                              {activeTargetType === 'item' &&
                                inheritedGroupAssignments.length > 0 && (
                                  <div className="rounded-lg border border-[#EEF3F8] bg-[#FAFBFD] p-2.5 space-y-1">
                                    <div className="text-[10px] font-semibold text-[#5B708B]">
                                      Diwarisi dari Grup ({focusedGroup?.groupTitle}):
                                    </div>
                                    <div className="flex flex-wrap gap-1">
                                      {inheritedGroupAssignments.map((a) => {
                                        const st = stockTypes.find(
                                          (t) => t.id === a.stockTypeId
                                        );
                                        if (!st) return null;
                                        return (
                                          <span
                                            key={`inh-${st.id}`}
                                            style={{
                                              backgroundColor: `${st.color}16`,
                                              color: st.color,
                                              borderColor: `${st.color}38`,
                                            }}
                                            className="px-1.5 py-0.5 rounded border text-[9.5px] font-bold"
                                          >
                                            {st.label}
                                            {a.quantity?.trim() ? ` · ${a.quantity.trim()}` : ''}
                                          </span>
                                        );
                                      })}
                                    </div>
                                  </div>
                                )}

                              {/* Item list shortcut when a Group is focused */}
                              {activeTargetType === 'group' &&
                                focusedGroup &&
                                focusedGroup.allItems.length > 0 && (
                                  <div className="pt-2 border-t border-[#EEF3F8] space-y-1.5">
                                    <div className="text-[10.5px] font-semibold text-[#5B708B]">
                                      Item dalam grup ({focusedGroup.allItems.length}) — klik untuk atur khusus:
                                    </div>
                                    <div className="divide-y divide-[#EEF3F8] rounded-lg border border-[#DCE5EF] bg-white overflow-hidden">
                                      {focusedGroup.allItems.map((it) => {
                                        const effStocks = resolveEffectiveProductStocks(
                                          checkout,
                                          it.key,
                                          focusedGroup.groupId,
                                          it.blockId
                                        );
                                        return (
                                          <button
                                            key={`grp-it-link-${it.key}`}
                                            type="button"
                                            onClick={() =>
                                              setCatatanStokFocus({
                                                type: 'item',
                                                groupId: focusedGroup.groupId,
                                                itemKey: it.key,
                                              })
                                            }
                                            className="w-full px-2.5 py-1.5 flex items-center justify-between gap-2 text-left hover:bg-[#F8FBFE] transition-colors cursor-pointer"
                                          >
                                            <span className="text-[11px] font-semibold text-[#17243D] truncate">
                                              {it.title}
                                            </span>
                                            <div className="flex items-center gap-1 shrink-0">
                                              {effStocks.slice(0, 2).map((b) => (
                                                <span
                                                  key={`glink-b-${it.key}-${b.stockType.id}`}
                                                  style={{
                                                    backgroundColor: `${b.stockType.color}18`,
                                                    color: b.stockType.color,
                                                  }}
                                                  className="px-1.5 py-0.5 rounded text-[9px] font-bold whitespace-nowrap"
                                                >
                                                  {b.stockType.label}
                                                </span>
                                              ))}
                                              <ChevronRight className="w-3 h-3 text-[#8FA4BF]" />
                                            </div>
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>
                                )}
                            </>
                          )}
                        </div>
                      </section>
                    </div>
                  );
                })()
              ) : activePreviewMode === 'tombol' ? (
                /* MODE 1: Tampilan Real Card — Seragam dengan Categori Pesanan (Fokus Semua / 1 Grup / 1 Item, sinkron langsung saat edit ikon, teks & warna tombol) */
                <div className="flex-1 min-h-0 flex flex-col bg-white">
                  <div className="px-4 py-3 border-b border-[#EEF3F8] bg-white shrink-0 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <h3 className="text-[13px] font-bold text-[#17243D] truncate">
                          Tampilan Real Card
                        </h3>
                        <span className="text-[11px] font-semibold text-[#00A873] shrink-0">
                          {tombolRealCardPreview.resolvedFocus.type === 'item'
                            ? '· Item'
                            : tombolRealCardPreview.resolvedFocus.type === 'group'
                            ? '· Grup'
                            : '· Semua'}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#5B708B] truncate mt-0.5">
                        {tombolRealCardPreview.resolvedFocus.type === 'item' &&
                        tombolRealCardPreview.focusedItem
                          ? `${tombolRealCardPreview.focusedItem.title}${
                              tombolRealCardPreview.focusedGroup
                                ? ` · ${tombolRealCardPreview.focusedGroup.groupTitle}`
                                : ''
                            }`
                          : tombolRealCardPreview.resolvedFocus.type === 'group' &&
                            tombolRealCardPreview.focusedGroup
                          ? `${tombolRealCardPreview.focusedGroup.groupTitle} (${tombolRealCardPreview.focusedGroup.items.length} produk)`
                          : `${tombolGroupCards.length} grup produk${
                              tombolFilterOrderBtnId !== 'all'
                                ? ` · ${
                                    activeOrderButtons.find(
                                      (b) => b.id === tombolFilterOrderBtnId
                                    )?.label || 'Terfilter'
                                  }`
                                : ''
                            }`}
                      </p>
                    </div>

                    {tombolRealCardPreview.resolvedFocus.type !== 'all' && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        {tombolRealCardPreview.resolvedFocus.type === 'item' &&
                          tombolRealCardPreview.focusedGroup && (
                            <button
                              type="button"
                              onClick={() =>
                                setTombolPreviewFocus({
                                  type: 'group',
                                  groupId: tombolRealCardPreview.focusedGroup!.groupId,
                                })
                              }
                              className="inline-flex items-center h-7 px-2 rounded-md border border-[#DCE5EF] bg-[#F8FBFE] hover:bg-white text-[10.5px] font-semibold text-[#17243D] transition-colors cursor-pointer whitespace-nowrap"
                            >
                              Lihat Grup
                            </button>
                          )}
                        <button
                          type="button"
                          onClick={() => setTombolPreviewFocus({ type: 'all' })}
                          className="inline-flex items-center h-7 px-2 rounded-md border border-[#DCE5EF] bg-[#F8FBFE] hover:bg-white text-[10.5px] font-semibold text-[#51637D] hover:text-[#17243D] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Semua
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-h-0 bg-[#F8FBFE] p-3 flex flex-col items-center justify-center overflow-hidden">
                    {tombolRealCardPreview.previewProject.blocks.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white px-5 py-8 text-center max-w-[280px] space-y-1.5">
                        <ShoppingBag className="w-5 h-5 text-[#8FA4BF] mx-auto" />
                        <div className="text-[12px] font-bold text-[#17243D]">
                          Belum ada real card
                        </div>
                        <p className="text-[11px] text-[#5B708B] leading-relaxed">
                          Tambahkan produk di Editor atau ubah filter pencarian untuk melihat tampilan real card di sini.
                        </p>
                      </div>
                    ) : (
                      <div className="w-full max-w-[380px] h-full rounded-2xl border border-[#DCE5EF] bg-white shadow-xs overflow-hidden flex flex-col relative">
                        <PageRuntimeRenderer
                          key={`tombol-real-${activeProjectId || 'preview'}-${tombolRealCardPreview.focusKey}`}
                          projectId={activeProjectId || 'preview'}
                          project={tombolRealCardPreview.previewProject}
                          mode="item_preview"
                          viewportWidth={370}
                        />
                      </div>
                    )}
                  </div>

                  {/* Live Footer Summary Strip untuk Fokus Item */}
                  {tombolRealCardPreview.resolvedFocus.type === 'item' &&
                    tombolRealCardPreview.focusedItem && (() => {
                      const fItem = tombolRealCardPreview.focusedItem!;
                      const fBtn = resolveItemOrderButton(
                        checkout,
                        fItem.key,
                        fItem.blockOrderButtonId
                      );
                      const fWa = resolveItemWaContact(
                        checkout,
                        fItem.key,
                        waCenter.mainPhone,
                        fItem.blockId,
                        fItem.blockOrderButtonId
                      );
                      const fPhone = fWa.phone?.trim()
                        ? `+${normalizeWhatsappNumber(fWa.phone)}`
                        : 'WA belum diisi';
                      return (
                        <div className="px-4 py-2 border-t border-[#EEF3F8] bg-white shrink-0 flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-[#5B708B]">
                          <span className="truncate">
                            <strong className="text-[#17243D]">
                              {fBtn?.label || primaryOrderButton?.label || 'Pesan'}
                            </strong>
                            {' · '}
                            {fBtn?.destination === 'direct_wa' ? 'Langsung WA' : 'Pop-Up Pesanan'}
                          </span>
                          <span className="font-mono text-[#059669] tabular-nums truncate">
                            {fWa.label || 'WA Utama'} ({fPhone})
                          </span>
                        </div>
                      );
                    })()}
                </div>
              ) : activePreviewMode === 'capsule' ? (
                /* MODE 2: Hasil Asli Canvas + Pop-Up Pesanan (Interaktif — Satu-satu vs Gabungan) */
                <div className="flex-1 min-h-0 flex flex-col relative overflow-hidden">
                  <PageRuntimeRenderer
                    key={`capsule-${activeProjectId || 'live-canvas-preview'}`}
                    projectId={activeProjectId || 'preview'}
                    project={project}
                    mode="item_preview"
                    viewportWidth={370}
                    alwaysShowFloatingPreview
                    previewFloatingCapsuleOverride={activeCapsulePreviewOverride}
                  />
                </div>
              ) : activePreviewMode === 'checkout' && isCombinedTrack ? (
                <div className="flex-1 min-h-0 flex flex-col bg-[#F4FBF8]">
                  <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 space-y-3">
                    <CombinedFullPageView
                      cartItems={previewCartLines.map((it) => ({
                        key: it.id,
                        title: it.title,
                        price: it.unitPrice,
                        qty: it.qty,
                        image: it.image,
                      }))}
                      combinedConfig={combinedCenter}
                      consultConfig={consultCenter}
                      cartCheckout={checkout}
                      fallbackWaNumber={checkoutEffectivePhone}
                      businessName={checkout.storeName?.trim() || project.title}
                      shopIntro={checkout.whatsappIntro}
                      isItemPreview
                      onBack={() => setPreviewMode('capsule')}
                    />
                  </div>
                </div>
              ) : activePreviewMode === 'checkout' && isConsultOnly ? (
                <div className="flex-1 min-h-0 flex flex-col bg-[#F4FBF8]">
                  <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 space-y-3">
                    <ConsultFullPageView
                      globalConsult={consultCenter}
                      fallbackWaNumber={waCenter.mainPhone || checkoutEffectivePhone}
                      businessName={checkout.storeName?.trim() || project.title}
                      onBack={() => setPreviewMode('capsule')}
                    />
                  </div>
                </div>
              ) : activePreviewMode === 'checkout' ? (
                <div className="flex-1 min-h-0 flex flex-col bg-[#EBF7F2]">
                  {/* Fixed phone top bar */}
                  <div className="bg-white border-b border-[#DCE5EF] px-3 py-2 flex items-center justify-between shrink-0">
                    <button
                      type="button"
                      onClick={() => setPreviewMode('capsule')}
                      className="text-[11.5px] font-bold text-[#17243D] truncate cursor-pointer"
                    >
                      ← {checkout.storeName?.trim() || project.title}
                    </button>
                    <span className="text-[10.5px] font-semibold text-rose-600 shrink-0">
                      Kosongkan
                    </span>
                  </div>

                  {/* Scrollable Dynamic Per-Tipe-Order Checkout Cards + Bottom Summary */}
                  <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-2.5 space-y-2.5">
                    {checkout.checkoutPageTitleEnabled !== false &&
                      (checkout.checkoutPageTitle !== undefined
                        ? checkout.checkoutPageTitle
                        : 'Checkout Pesanan'
                      ).trim() && (
                        <div className="px-1 pt-0.5">
                          <h4 className="text-[13px] font-bold text-[#17243D] tracking-tight">
                            {(checkout.checkoutPageTitle !== undefined
                              ? checkout.checkoutPageTitle
                              : 'Checkout Pesanan'
                            ).trim()}
                          </h4>
                        </div>
                      )}
                    {resolvedCheckoutCardOrder.map((cardKey) => {
                      if (cardKey === CUSTOMER_INFO_CARD_KEY) {
                        if (checkout.askCustomerInfo === false || customerFields.length === 0) {
                          return null;
                        }
                        return (
                          <div
                            key={cardKey}
                            className="bg-white rounded-2xl border border-[#DCE5EF] p-3 space-y-2 shadow-2xs"
                          >
                            <div className="text-[12px] font-bold text-[#17243D]">
                              Data Pemesan
                            </div>
                            {customerFields.map((f) => (
                              <div key={f.id}>
                                <div className="text-[10.5px] font-semibold text-[#17243D] mb-0.5">
                                  {f.label}{' '}
                                  {f.required && <span className="text-rose-500">*</span>}
                                </div>
                                <div className="px-2.5 py-1.5 rounded-lg border border-[#DCE5EF] bg-[#F8FBFE] text-[10.5px] text-[#8FA4BF] truncate">
                                  {f.placeholder || f.label}
                                </div>
                              </div>
                            ))}
                          </div>
                        );
                      }

                      const orderBtnId = parseOrderTypeCardKey(cardKey);
                      const orderBtn = orderBtnId
                        ? loopOrderButtons.find((b) => b.id === orderBtnId)
                        : null;
                      if (!orderBtn) return null;

                      const cfg = resolveOrderTypeCheckoutConfig(checkout, orderBtn);
                      const itemsForCard = previewGroupsByOrderButtonId[orderBtn.id] ?? [];
                      const enabledOpts = cfg.shippingOptions.filter((o) => o.enabled !== false);
                      const rawIdx = previewShipIdxByType[orderBtn.id] ?? previewShipIdx;
                      const safeIdx = Math.min(rawIdx, Math.max(0, enabledOpts.length - 1));
                      const activeOpt = cfg.shippingEnabled ? enabledOpts[safeIdx] ?? null : null;
                      const activeNotes = activeOpt
                        ? resolveShippingOptionNotes(activeOpt)
                            .map((n) => ({
                              ...n,
                              items: n.items.map((x) => x.trim()).filter(Boolean),
                            }))
                            .filter((n) => n.items.length > 0)
                        : [];

                      return (
                        <Fragment key={cardKey}>
                        <div
                          className="bg-white rounded-2xl border border-[#DCE5EF] p-3 space-y-2.5 shadow-2xs"
                        >
                          <div className="text-[12px] font-bold text-[#17243D]">
                            {orderBtn.label}
                          </div>

                          {/* Items list inside this Tipe Order card */}
                          <div className="space-y-2">
                            {itemsForCard.map((item) => {
                              const productNotes = item.sourceItemKey
                                ? resolveEffectiveProductNotes(
                                    checkout,
                                    item.sourceItemKey,
                                    item.groupId,
                                    item.blockId
                                  )
                                : [];
                              const productStocks = item.sourceItemKey
                                ? resolveEffectiveProductStocks(
                                    checkout,
                                    item.sourceItemKey,
                                    item.groupId,
                                    item.blockId
                                  )
                                : [];
                              return (
                              <div key={item.id} className="space-y-1.5">
                                <div className="flex items-center gap-2">
                                  {item.image ? (
                                    <img
                                      src={item.image}
                                      alt={item.title}
                                      className="w-10 h-10 rounded-lg object-cover border border-[#DCE5EF] shrink-0"
                                    />
                                  ) : (
                                    <div className="w-10 h-10 rounded-lg bg-[#ECFDF6] border border-[#DCE5EF] flex items-center justify-center text-[#00A873] shrink-0">
                                      <ShoppingBag className="w-4 h-4" />
                                    </div>
                                  )}
                                  <div className="min-w-0 flex-1">
                                    <div className="text-[11px] font-bold text-[#17243D] truncate">
                                      {item.title}
                                    </div>
                                    <div
                                      className={`text-[10.5px] font-semibold tabular-nums ${
                                        cfg.pricingMode === 'auto' && item.unitPrice > 0
                                          ? 'text-[#059669]'
                                          : cfg.pricingMode === 'estimate' && item.unitPrice > 0
                                            ? 'text-amber-700'
                                            : 'text-[#64748B]'
                                      }`}
                                    >
                                      {cfg.pricingMode === 'auto' && item.unitPrice > 0
                                        ? formatRupiah(item.unitPrice)
                                        : cfg.pricingMode === 'estimate' && item.unitPrice > 0
                                          ? `Est. ${formatRupiah(item.unitPrice)}`
                                          : orderBtn.label}
                                    </div>
                                    {productStocks.length > 0 && (
                                      <div className="flex flex-wrap items-center gap-1 mt-0.5">
                                        {productStocks.map((st) => (
                                          <span
                                            key={`chk-st-${item.id}-${st.stockType.id}`}
                                            style={{
                                              backgroundColor: `${st.stockType.color}18`,
                                              color: st.stockType.color,
                                            }}
                                            className="px-1.5 py-0.5 rounded text-[9px] font-bold leading-none"
                                          >
                                            {st.stockType.label}
                                            {st.quantity ? ` · ${st.quantity}` : ''}
                                          </span>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                  <div className="flex flex-col items-end gap-0.5 shrink-0">
                                    <button
                                      type="button"
                                      aria-label="Hapus item"
                                      onClick={() =>
                                        setSampleQtyMap((prev) => ({
                                          ...prev,
                                          [item.id]: 0,
                                        }))
                                      }
                                      className="text-[#8FA4BF] hover:text-rose-500 cursor-pointer"
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                    <div className="inline-flex items-center gap-1 bg-white border border-[#DCE5EF] rounded-md px-1 py-0.5">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setSampleQtyMap((prev) => ({
                                            ...prev,
                                            [item.id]: Math.max(0, (prev[item.id] ?? item.qty) - 1),
                                          }))
                                        }
                                        className="w-4 h-4 rounded flex items-center justify-center text-[#51637D] hover:bg-[#F0F5FA] cursor-pointer"
                                      >
                                        <Minus className="w-2.5 h-2.5" />
                                      </button>
                                      <span className="text-[10.5px] font-bold min-w-[14px] text-center tabular-nums text-[#17243D]">
                                        {item.qty}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setSampleQtyMap((prev) => ({
                                            ...prev,
                                            [item.id]: (prev[item.id] ?? item.qty) + 1,
                                          }))
                                        }
                                        className="w-4 h-4 rounded flex items-center justify-center text-[#51637D] hover:bg-[#F0F5FA] cursor-pointer"
                                      >
                                        <Plus className="w-2.5 h-2.5" />
                                      </button>
                                    </div>
                                  </div>
                                </div>

                                {productNotes.length > 0 && (
                                  <div className="rounded-lg bg-[#FFFBEB] border border-[#FDE68A] px-2 py-1 space-y-0.5">
                                    {productNotes.map((pn, pIdx) => (
                                      <div
                                        key={`chk-pn-${item.id}-${pIdx}`}
                                        className="text-[9.5px] font-medium text-[#92400E] flex items-start gap-1 leading-snug"
                                      >
                                        <StickyNote className="w-2.5 h-2.5 shrink-0 mt-0.5 text-[#D97706]" />
                                        <span>{pn}</span>
                                      </div>
                                    ))}
                                  </div>
                                )}

                                {cfg.itemNoteEnabled && (
                                  <div className="space-y-0.5">
                                    {cfg.itemNoteRequired && (
                                      <div className="flex items-center gap-1 text-[9.5px] font-semibold text-rose-600">
                                        <span>Catatan item</span>
                                        <span>* (Wajib diisi)</span>
                                      </div>
                                    )}
                                    <input
                                      type="text"
                                      value={previewItemNotes[item.id] ?? ''}
                                      placeholder={
                                        cfg.itemNoteRequired
                                          ? `${cfg.itemNotePlaceholder} *`
                                          : cfg.itemNotePlaceholder
                                      }
                                      onChange={(e) =>
                                        setPreviewItemNotes((prev) => ({
                                          ...prev,
                                          [item.id]: e.target.value,
                                        }))
                                      }
                                      className={`w-full h-7 px-2.5 text-[10.5px] rounded-lg border bg-[#F8FBFE] focus:bg-white text-[#17243D] placeholder:text-[#8FA4BF] outline-none focus:border-[#00C98A] ${
                                        cfg.itemNoteRequired && !(previewItemNotes[item.id] ?? '').trim()
                                          ? 'border-rose-300'
                                          : 'border-[#DCE5EF]'
                                      }`}
                                    />
                                  </div>
                                )}
                              </div>
                              );
                            })}
                          </div>

                          {/* Independent Card Notice Box */}
                          {cfg.cardNoticeEnabled && cfg.cardNoticeText.trim() && (
                            <div className="rounded-xl bg-amber-50 border border-amber-300 px-2.5 py-2 text-amber-950 space-y-0.5">
                              <div className="flex items-center gap-1 text-[10.5px] font-bold text-amber-900">
                                <AlertCircle className="w-3 h-3 text-amber-600 shrink-0" />
                                <span>{cfg.cardNoticeTitle?.trim() || 'Catatan:'}</span>
                              </div>
                              <p className="text-[10.5px] font-medium leading-snug text-amber-950 whitespace-pre-line">
                                {cfg.cardNoticeText}
                              </p>
                            </div>
                          )}
                        </div>

                        {/* Card Terpisah Tepat di Bawahnya: Opsi Pengiriman / Layanan (Gaya A: Opsi Terpilih + Ganti) */}
                        {cfg.shippingEnabled && enabledOpts.length > 0 && activeOpt && (() => {
                          const isPickerOpen = Boolean(previewShipPickerOpenByType[orderBtn.id]);
                          const activeChecks = resolveShippingOptionChecklistItems(activeOpt);
                          return (
                            <div className="bg-white rounded-2xl border border-[#DCE5EF] p-3 space-y-2.5 shadow-2xs">
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <Truck className="w-3.5 h-3.5 text-[#00A873] shrink-0" />
                                  <span className="text-[11.5px] font-bold text-[#17243D] truncate">
                                    {cfg.shippingSectionTitle}
                                  </span>
                                </div>
                                {loopOrderButtons.length > 1 && (
                                  <span className="text-[9.5px] font-semibold px-1.5 py-0.5 rounded bg-[#F0F5FA] text-[#51637D] shrink-0">
                                    {orderBtn.label}
                                  </span>
                                )}
                              </div>

                              {/* Selected Option Summary Row + Tombol Ganti */}
                              <div className="rounded-xl border border-[#00A873] bg-[#ECFDF6]/70 px-2.5 py-2 flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="w-4 h-4 rounded-full bg-[#00A873] text-white flex items-center justify-center shrink-0">
                                    <Check className="w-2.5 h-2.5" />
                                  </span>
                                  <div className="min-w-0">
                                    <div className="text-[11px] font-bold text-[#17243D] leading-snug truncate">
                                      {activeOpt.label}
                                    </div>
                                    {enabledOpts.length > 1 && (
                                      <div className="text-[9.5px] text-[#059669] font-medium">
                                        Pilihan aktif · {enabledOpts.length} opsi tersedia
                                      </div>
                                    )}
                                  </div>
                                </div>
                                {enabledOpts.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPreviewShipPickerOpenByType((prev) => ({
                                        ...prev,
                                        [orderBtn.id]: !prev[orderBtn.id],
                                      }))
                                    }
                                    className="inline-flex items-center gap-1 h-6 px-2.5 rounded-lg bg-white border border-[#00A873]/40 hover:border-[#00A873] text-[10px] font-bold text-[#059669] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                                  >
                                    <span>{isPickerOpen ? 'Tutup' : 'Ganti'}</span>
                                    {isPickerOpen ? (
                                      <ChevronUp className="w-3 h-3" />
                                    ) : (
                                      <ChevronDown className="w-3 h-3" />
                                    )}
                                  </button>
                                )}
                              </div>

                              {/* Daftar Pilihan saat klik "Ganti" */}
                              {isPickerOpen && enabledOpts.length > 1 && (
                                <div className="rounded-xl border border-[#DCE5EF] bg-[#F8FBFE] p-1.5 space-y-1">
                                  <div className="px-1.5 pt-0.5 text-[9.5px] font-semibold text-[#64748B]">
                                    Pilih salah satu layanan:
                                  </div>
                                  {enabledOpts.map((opt, idx) => {
                                    const active = idx === safeIdx;
                                    return (
                                      <button
                                        key={opt.id}
                                        type="button"
                                        onClick={() => {
                                          setPreviewShipIdxByType((prev) => ({
                                            ...prev,
                                            [orderBtn.id]: idx,
                                          }));
                                          setPreviewShipPickerOpenByType((prev) => ({
                                            ...prev,
                                            [orderBtn.id]: false,
                                          }));
                                        }}
                                        className={`w-full text-left px-2.5 py-2 rounded-lg border flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                          active
                                            ? 'border-[#00A873] bg-[#ECFDF6] text-[#17243D]'
                                            : 'border-transparent bg-white hover:border-[#DCE5EF] text-[#334155]'
                                        }`}
                                      >
                                        <div className="flex items-center gap-2 min-w-0">
                                          <span
                                            className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                                              active
                                                ? 'border-[#00A873] bg-white'
                                                : 'border-[#CBD5E1] bg-white'
                                            }`}
                                          >
                                            {active && (
                                              <span className="w-2 h-2 rounded-full bg-[#00A873]" />
                                            )}
                                          </span>
                                          <span className="text-[10.5px] font-semibold truncate">
                                            {idx + 1}. {opt.label}
                                          </span>
                                        </div>
                                        {active && (
                                          <span className="text-[9.5px] font-bold text-[#059669] shrink-0">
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
                                <>
                                  {activeNotes.length > 0 && (
                                    <div className="space-y-1.5">
                                      {activeNotes.map((noteGrp) => (
                                        <div
                                          key={noteGrp.id}
                                          className="rounded-xl bg-amber-50 border border-amber-300 px-2.5 py-2 text-amber-950 space-y-0.5"
                                        >
                                          <div className="flex items-center gap-1 text-[10.5px] font-bold text-amber-900">
                                            <AlertCircle className="w-3 h-3 text-amber-600 shrink-0" />
                                            <span>{noteGrp.title?.trim() || 'Catatan:'}</span>
                                          </div>
                                          {noteGrp.items.length === 1 ? (
                                            <p className="text-[10.5px] font-medium leading-snug text-amber-950">
                                              {noteGrp.items[0]}
                                            </p>
                                          ) : (
                                            <ul className="list-disc pl-3.5 space-y-0.5 text-[10.5px] font-medium leading-snug text-amber-950">
                                              {noteGrp.items.map((it, ii) => (
                                                <li key={ii}>{it}</li>
                                              ))}
                                            </ul>
                                          )}
                                        </div>
                                      ))}
                                    </div>
                                  )}

                                  {(activeOpt.askArrivalTime || activeOpt.askGuestCount) && (
                                    <div
                                      className={`grid gap-1.5 ${
                                        activeOpt.askArrivalTime && activeOpt.askGuestCount
                                          ? 'grid-cols-2'
                                          : 'grid-cols-1'
                                      }`}
                                    >
                                      {activeOpt.askArrivalTime && (
                                        <div>
                                          <div className="text-[10px] font-semibold text-[#17243D] mb-0.5 truncate">
                                            {activeOpt.arrivalTimeLabel || 'Waktu Kedatangan'}
                                            {activeOpt.arrivalTimeRequired && (
                                              <span className="text-rose-500 ml-0.5">*</span>
                                            )}
                                          </div>
                                          <div className="px-2 py-1.5 rounded-lg border border-[#DCE5EF] bg-[#F8FBFE] text-[10px] text-[#8FA4BF] truncate">
                                            {activeOpt.arrivalTimePlaceholder || 'Contoh: 18:30 WIB'}
                                          </div>
                                        </div>
                                      )}
                                      {activeOpt.askGuestCount && (
                                        <div>
                                          <div className="text-[10px] font-semibold text-[#17243D] mb-0.5 truncate">
                                            {activeOpt.guestCountLabel || 'Jumlah Orang'}
                                            {activeOpt.guestCountRequired && (
                                              <span className="text-rose-500 ml-0.5">*</span>
                                            )}
                                          </div>
                                          <div className="px-2 py-1.5 rounded-lg border border-[#DCE5EF] bg-[#F8FBFE] text-[10px] text-[#8FA4BF] truncate">
                                            {activeOpt.guestCountPlaceholder || 'Contoh: 4 orang'}
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  )}

                                  {activeOpt.checklistEnabled && activeChecks.length > 0 && (
                                    <div className="space-y-1">
                                      {activeOpt.checklistRequired && (
                                        <div className="text-[9.5px] font-semibold text-rose-600">
                                          Checklist Wajib Dicentang *
                                        </div>
                                      )}
                                      {activeChecks.map((ch, ci) => {
                                        const key = `${orderBtn.id}_${activeOpt.id}_${ci}`;
                                        const isChecked = previewCheckedMap[key] !== false;
                                        return (
                                          <label
                                            key={key}
                                            className="flex items-start gap-1.5 p-1.5 rounded-lg bg-[#F8FBFE] border border-[#DCE5EF] text-[10px] text-[#17243D] leading-snug cursor-pointer"
                                          >
                                            <input
                                              type="checkbox"
                                              checked={isChecked}
                                              onChange={(e) =>
                                                setPreviewCheckedMap((prev) => ({
                                                  ...prev,
                                                  [key]: e.target.checked,
                                                }))
                                              }
                                              className="mt-0.5 accent-[#00A873] shrink-0"
                                            />
                                            <span>{ch}</span>
                                          </label>
                                        );
                                      })}
                                    </div>
                                  )}

                                  {checkout.storeLocation?.enabled !== false &&
                                    checkout.storeLocation?.shippingEstimatorEnabled !== false &&
                                    activeOpt.courierEstimator?.enabled && (
                                    <BuyerCourierEstimatorWidget
                                      config={resolveCourierEstimatorConfig(
                                        activeOpt,
                                        activeCategory
                                      )}
                                      businessCategory={activeCategory}
                                      storeLocation={checkout.storeLocation}
                                      subtotal={itemsForCard.reduce(
                                        (s, it) => s + it.unitPrice * it.qty,
                                        0
                                      )}
                                      accentColor={checkout.checkoutAccentColor || '#059669'}
                                      compact
                                      selection={previewCourierByType[orderBtn.id] || null}
                                      onSelectionChange={(nextSel) =>
                                        setPreviewCourierByType((prev) => ({
                                          ...prev,
                                          [orderBtn.id]: nextSel,
                                        }))
                                      }
                                    />
                                  )}
                                </>
                              )}
                            </div>
                          );
                        })()}
                        </Fragment>
                      );
                    })}

                    {/* Pinned Bottom Card: Ringkasan Total & CTA */}
                    {(() => {
                      const summaryTitleEnabled = checkout.checkoutSummaryTitleEnabled !== false;
                      const summaryTitleText = (
                        checkout.checkoutSummaryTitle !== undefined
                          ? checkout.checkoutSummaryTitle
                          : 'Ringkasan Pesanan'
                      ).trim();
                      const totalEnabled = checkout.checkoutTotalEnabled !== false;
                      const totalLabelText = (
                        checkout.checkoutTotalLabel !== undefined
                          ? checkout.checkoutTotalLabel
                          : 'Total Pesanan'
                      ).trim();
                      const activeSummaryRows = (checkout.checkoutSummaryRows ?? []).filter(
                        (r) => r.enabled !== false && (r.label.trim() || r.value.trim())
                      );

                      let previewGrandNumericTotal = 0;
                      let previewGrandEstimateTotal = 0;
                      const courierSummaryEntries: Array<{
                        key: string;
                        label: string;
                        valueText: string;
                        tone: 'green' | 'amber' | 'muted';
                      }> = [];

                      const groupSummaryEntries = resolvedCheckoutCardOrder
                        .map((cardKey) => {
                          const btnId = parseOrderTypeCardKey(cardKey);
                          if (!btnId) return null;
                          const btn = loopOrderButtons.find((b) => b.id === btnId);
                          if (!btn) return null;
                          const cfg = resolveOrderTypeCheckoutConfig(checkout, btn);
                          const items = (previewGroupsByOrderButtonId[btn.id] ?? []).filter(
                            (it) => it.qty > 0
                          );
                          const groupQty = items.reduce((s, it) => s + it.qty, 0);
                          if (groupQty === 0) return null;
                          const groupTotal = items.reduce(
                            (s, it) => s + it.unitPrice * it.qty,
                            0
                          );
                          const showNumeric = cfg.pricingMode === 'auto' && groupTotal > 0;
                          const showEstimate = cfg.pricingMode === 'estimate' && groupTotal > 0;
                          if (showNumeric) previewGrandNumericTotal += groupTotal;
                          if (showEstimate) previewGrandEstimateTotal += groupTotal;

                          const enabledShipOpts = cfg.shippingOptions.filter((o) => o.enabled);
                          const selShipIdx = previewShipIdxByType[btn.id] ?? 0;
                          const curShipOpt =
                            enabledShipOpts[
                              Math.min(selShipIdx, Math.max(0, enabledShipOpts.length - 1))
                            ];
                          const courierSel =
                            cfg.shippingEnabled && curShipOpt?.courierEstimator?.enabled
                              ? previewCourierByType[btn.id] || null
                              : null;
                          if (courierSel) {
                            const bMeta = getBillingModeMeta(
                              courierSel.billingMode,
                              courierSel.feeLabel
                            );
                            if (courierSel.isFree) {
                              courierSummaryEntries.push({
                                key: `${btn.id}_courier`,
                                label: `${courierSel.feeLabel} (${courierSel.serviceLabel})`,
                                valueText: 'GRATIS',
                                tone: 'green',
                              });
                            } else if (bMeta.includeInTotal) {
                              previewGrandNumericTotal += courierSel.fee;
                              courierSummaryEntries.push({
                                key: `${btn.id}_courier`,
                                label: `Est. ${courierSel.feeLabel} (${courierSel.serviceLabel})`,
                                valueText: formatRpCourier(courierSel.fee),
                                tone: 'green',
                              });
                            } else {
                              courierSummaryEntries.push({
                                key: `${btn.id}_courier`,
                                label: `Est. ${courierSel.feeLabel} (${courierSel.serviceLabel})`,
                                valueText: `${formatRpCourier(courierSel.fee)} (${
                                  courierSel.billingMode === 'seller_cod'
                                    ? 'Bayar ke Kurir'
                                    : 'Pesan Sendiri'
                                })`,
                                tone: 'muted',
                              });
                            }
                          }
                          return { btn, cfg, groupQty, groupTotal, showNumeric, showEstimate };
                        })
                        .filter((x): x is NonNullable<typeof x> => Boolean(x));

                      return (
                        <div className="bg-white rounded-2xl border border-[#DCE5EF] p-3 space-y-2.5 shadow-2xs">
                          {summaryTitleEnabled && summaryTitleText && (
                            <div className="text-[12px] font-bold text-[#17243D]">
                              {summaryTitleText}
                            </div>
                          )}

                          <div className="space-y-1.5">
                            {groupSummaryEntries.map(
                              ({ btn, cfg, groupQty, groupTotal, showNumeric, showEstimate }) => (
                                <div
                                  key={btn.id}
                                  className="flex items-center justify-between gap-2 text-[11px]"
                                >
                                  <span className="font-semibold text-[#17243D] truncate">
                                    {showNumeric || showEstimate
                                      ? `${btn.label} (${groupQty} ${cfg.unitLabel})`
                                      : btn.label}
                                  </span>
                                  <span
                                    className={`shrink-0 tabular-nums ${
                                      showNumeric
                                        ? 'font-bold text-[#059669]'
                                        : showEstimate
                                          ? 'font-semibold text-amber-700'
                                          : 'font-medium text-[#51637D]'
                                    }`}
                                  >
                                    {showNumeric
                                      ? formatRupiah(groupTotal)
                                      : showEstimate
                                        ? `Est. ${formatRupiah(groupTotal)} (Konfirmasi Admin)`
                                        : `${groupQty} ${cfg.unitLabel} (Konfirmasi Admin)`}
                                  </span>
                                </div>
                              )
                            )}

                            {courierSummaryEntries.map((ce) => (
                              <div
                                key={ce.key}
                                className="flex items-center justify-between gap-2 text-[11px]"
                              >
                                <span className="font-medium text-[#51637D] truncate">
                                  {ce.label}
                                </span>
                                <span
                                  className={`shrink-0 tabular-nums ${
                                    ce.tone === 'green'
                                      ? 'font-bold text-[#059669]'
                                      : ce.tone === 'amber'
                                      ? 'font-semibold text-amber-700'
                                      : 'font-medium text-[#51637D]'
                                  }`}
                                >
                                  {ce.valueText}
                                </span>
                              </div>
                            ))}

                            {activeSummaryRows.map((row) => (
                              <div
                                key={row.id}
                                className="flex items-center justify-between gap-2 text-[11px]"
                              >
                                <span className="font-medium text-[#51637D] truncate">
                                  {row.label}
                                </span>
                                <span className="shrink-0 font-semibold text-[#17243D]">
                                  {row.value}
                                </span>
                              </div>
                            ))}

                            {totalEnabled && totalLabelText && (
                              <div className="pt-1.5 mt-1 border-t border-[#EFF4F9] flex items-center justify-between gap-2 text-[11.5px]">
                                <span className="font-bold text-[#17243D] truncate">
                                  {totalLabelText}
                                </span>
                                <span
                                  className={`shrink-0 font-bold tabular-nums ${
                                    previewGrandNumericTotal > 0
                                      ? 'text-[#059669]'
                                      : previewGrandEstimateTotal > 0
                                        ? 'text-amber-700'
                                        : 'text-[#51637D]'
                                  }`}
                                >
                                  {previewGrandNumericTotal > 0
                                    ? previewGrandEstimateTotal > 0
                                      ? `${formatRupiah(previewGrandNumericTotal)} + Est.`
                                      : formatRupiah(previewGrandNumericTotal)
                                    : previewGrandEstimateTotal > 0
                                      ? `Est. ${formatRupiah(previewGrandEstimateTotal)}`
                                      : 'Konfirmasi Admin'}
                                </span>
                              </div>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => setPreviewMode('wa')}
                            style={{
                              backgroundColor: checkout.checkoutAccentColor || '#059669',
                            }}
                            className="w-full py-2 px-3 rounded-xl text-white text-[11.5px] font-bold flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span className="truncate">
                              {checkout.checkoutButtonLabel || 'Kirim Pesanan via WhatsApp'}
                            </span>
                          </button>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              ) : (
                /* Scrollable WhatsApp Chat Simulator (Terpadu: Format Pesan + Simulasi Produk + Multi-Admin + Titik WA + Tautan) */
                (() => {
                  let waPhone = normalizeWhatsappNumber(checkoutEffectivePhone);
                  let waRecipient =
                    checkout.storeName?.trim() || waCenter.businessName || project.title;
                  let waSourceLabel = 'Pratinjau Contoh';
                  let waBadge = `${activeCategoryMeta.label}`;
                  let waMessage = checkoutPreviewWaMessage;
                  let waHref = buildWaMeUrl(checkoutEffectivePhone, checkoutPreviewWaMessage);
                  const showMultiAdminTabs =
                    activeTab === 'terhubung' &&
                    subTab === 'simulasi' &&
                    waSimResult.routes.length > 1;

                  if (
                    activePreviewMode === 'template_wa' ||
                    (activeTab === 'terhubung' && subTab === 'format')
                  ) {
                    waPhone = templateWaPreviewData.phone;
                    waRecipient = `${waRecipient}${
                      templateWaPreviewData.recipientLabel
                        ? ` (${templateWaPreviewData.recipientLabel})`
                        : ''
                    }`;
                    waSourceLabel =
                      formatSectionMode === 'library'
                        ? 'Pratinjau Perpustakaan'
                        : 'Pratinjau Format';
                    waBadge = templateWaPreviewData.badge;
                    waMessage =
                      formatSectionMode === 'library' && renderedActiveTemplatePreview
                        ? renderedActiveTemplatePreview
                        : templateWaPreviewData.message;
                    waHref = buildWaMeUrl(waPhone, waMessage);
                  } else if (activeTab === 'terhubung' && subTab === 'simulasi') {
                    waSourceLabel = 'Simulasi Produk Asli';
                    if (activeWaSimRoute) {
                      waPhone = activeWaSimRoute.phone;
                      waRecipient = `${waRecipient}${
                        activeWaSimRoute.recipientLabel
                          ? ` (${activeWaSimRoute.recipientLabel})`
                          : ''
                      }`;
                      waBadge = activeWaSimRoute.badge;
                      waMessage = activeWaSimRoute.message;
                      waHref = activeWaSimRoute.url;
                    }
                  } else if (activeTab === 'terhubung' && subTab === 'tautan') {
                    waSourceLabel = 'Pratinjau Tautan WA';
                    waPhone =
                      activeLinkPreviewData?.phone ||
                      normalizeWhatsappNumber(checkoutEffectivePhone);
                    waBadge = activeLinkPreviewData
                      ? `${activeLinkPreviewData.link.name} · ${
                          WHATSAPP_TEMPLATE_TYPE_LABELS[activeLinkPreviewData.link.functionType]
                        }`
                      : 'Pilih atau tambah tautan di kiri';
                    waMessage =
                      activeLinkPreviewData?.message ||
                      'Pilih atau tambah tautan di sebelah kiri untuk melihat simulasi pesan.';
                    waHref = activeLinkPreviewData?.url || buildWaMeUrl(checkoutEffectivePhone);
                  } else if (activeTab === 'terhubung' && itemWaPreview) {
                    waSourceLabel = 'Titik WA Kanvas';
                    waPhone = itemWaPreview.phone;
                    waBadge = activePreviewWaEntry
                      ? `${activePreviewWaEntry.itemName} · ${activePreviewWaEntry.waKindLabel}`
                      : waBadge;
                    waMessage = itemWaPreview.message;
                    waHref = itemWaPreview.url;
                  } else if (isCombinedTrack) {
                    waSourceLabel = 'Pratinjau Gabungan';
                    waMessage = `${checkoutPreviewWaMessage}\n\n*Topik Konsultasi:*\n1. ${
                      consultCenter.questions[0]?.text || 'Tanya ketersediaan'
                    }`;
                    waHref = buildWaMeUrl(checkoutEffectivePhone, waMessage);
                  } else if (isConsultOnly) {
                    waSourceLabel = 'Pratinjau Konsultasi';
                    waPhone = normalizeWhatsappNumber(
                      consultCenter.whatsappNumber || waCenter.mainPhone || checkoutEffectivePhone
                    );
                    waMessage = `${consultCenter.whatsappIntro}\n\n*Topik Pertanyaan:*\n1. ${
                      consultCenter.questions[0]?.text || 'Tanya harga & daftar paket'
                    }`;
                    waHref = buildWaMeUrl(waPhone, waMessage);
                  }

                  const waMetrics = analyzeWhatsappMessageMetrics(waMessage);
                  const currentClock = formatCurrentWaTime();

                  return (
                    <div className="flex-1 min-h-0 flex flex-col bg-[#ECE5DD]">
                      {/* WhatsApp Phone Header */}
                      <div className="bg-[#075E54] text-white px-3.5 py-2.5 flex items-center gap-2.5 shrink-0">
                        <div className="w-8 h-8 rounded-full bg-[#128C7E] flex items-center justify-center text-xs font-bold shrink-0">
                          {(checkout.storeName || waCenter.businessName || project.title || 'ID')
                            .slice(0, 2)
                            .toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold truncate">{waRecipient}</div>
                          <div className="text-[10.5px] text-emerald-100 font-mono truncate tabular-nums">
                            +{waPhone}
                          </div>
                        </div>
                        {/* Render Mode Toggle: Tampilan WA Asli vs Teks Mentah */}
                        <div className="inline-flex items-center p-0.5 rounded-md bg-black/20 shrink-0">
                          <button
                            type="button"
                            onClick={() => setWaPreviewRenderMode('formatted')}
                            title="Tampilkan format asli WhatsApp (tebal, miring, coret)"
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                              waPreviewRenderMode === 'formatted'
                                ? 'bg-white text-[#075E54]'
                                : 'text-emerald-100 hover:text-white'
                            }`}
                          >
                            WA
                          </button>
                          <button
                            type="button"
                            onClick={() => setWaPreviewRenderMode('raw')}
                            title="Tampilkan teks mentah (*tebal*, _miring_)"
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                              waPreviewRenderMode === 'raw'
                                ? 'bg-white text-[#075E54]'
                                : 'text-emerald-100 hover:text-white'
                            }`}
                          >
                            Mentah
                          </button>
                        </div>
                      </div>

                      {/* Multi-Admin Route Switcher inside Phone Screen */}
                      {showMultiAdminTabs && (
                        <div className="bg-[#054C44] px-2.5 py-1.5 flex items-center gap-1 overflow-x-auto shrink-0 border-t border-white/10">
                          {waSimResult.routes.map((rt) => {
                            const isRouteActive = activeWaSimRoute?.phone === rt.phone;
                            return (
                              <button
                                key={rt.phone}
                                type="button"
                                onClick={() => setWaSimActiveRoutePhone(rt.phone)}
                                className={`px-2 py-1 rounded-md text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                                  isRouteActive
                                    ? 'bg-[#DCF8C6] text-[#075E54]'
                                    : 'bg-white/10 text-emerald-100 hover:bg-white/20'
                                }`}
                              >
                                {rt.recipientLabel} ({rt.itemCount})
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {/* Chat Canvas */}
                      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 flex flex-col gap-2">
                        <div className="mt-auto self-center text-[10px] font-semibold text-[#51637D] bg-white/90 px-2.5 py-0.5 rounded-md text-center max-w-full truncate">
                          {waSourceLabel} · {waBadge}
                        </div>
                        <div className="self-end max-w-[93%] bg-[#DCF8C6] text-[#111827] rounded-2xl rounded-tr-xs px-3 py-2.5 shadow-xs text-[11px] leading-relaxed whitespace-pre-wrap break-words">
                          {waPreviewRenderMode === 'formatted'
                            ? renderWhatsappFormattedText(waMessage)
                            : waMessage}
                          <div className="text-[10px] text-[#64748B] text-right mt-1 tabular-nums">
                            {currentClock} ✓✓
                          </div>
                        </div>
                      </div>

                      {/* Footer: Char Safety Metrics + Copy & Test WA */}
                      <div className="bg-[#F0F0F0] px-3 py-2 border-t border-[#DCDCDC] flex items-center justify-between gap-2 shrink-0">
                        <div className="min-w-0 flex-1 flex flex-col">
                          <span
                            className={`text-[10.5px] font-semibold truncate tabular-nums ${
                              waMetrics.status === 'berisiko'
                                ? 'text-red-600'
                                : waMetrics.status === 'panjang'
                                  ? 'text-amber-700'
                                  : 'text-[#059669]'
                            }`}
                          >
                            {waMetrics.charCount} karakter ·{' '}
                            {waMetrics.status === 'berisiko'
                              ? 'Rawan terpotong'
                              : waMetrics.status === 'panjang'
                                ? 'Cukup panjang'
                                : 'Siap kirim'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleCopyWaMessage(waMessage)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#CBD5E1] text-[#17243D] text-[11px] font-semibold hover:bg-[#F8FBFE] cursor-pointer whitespace-nowrap"
                          >
                            {copiedWaPreview ? (
                              <>
                                <Check className="w-3 h-3 text-[#00A873]" />
                                <span>Tersalin</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>Salin</span>
                              </>
                            )}
                          </button>
                          <a
                            href={waHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1 rounded-lg bg-[#075E54] text-white text-[11px] font-semibold shrink-0 hover:opacity-90 whitespace-nowrap"
                          >
                            Uji WA
                          </a>
                        </div>
                      </div>
                    </div>
                  );
                })()
              )
  );

  useEffect(() => {
    if (!isCompactViewport && merchantViewMode !== 'mobile') return;
    syncMobileBrowserChrome({
      fallbackTop: '#FFFFFF',
      fallbackBottom: '#FFFFFF',
      sampleTopPhoto: false,
    });
  }, [isCompactViewport, merchantViewMode, activeMobileGroup, activeTab, mobilePreviewSheetOpen]);

  // Executive Clean Teal App Shell Navigation, Readiness Pulse, KPI Summary & Dashboard View
  const hubStoreName =
    checkout.storeName?.trim() || waCenter.businessName?.trim() || project.title || 'Toko Merchant';
  const hasWaReady = Boolean(
    (primaryWaContact && normalizeWhatsappNumber(primaryWaContact.phone).length >= 8) ||
      normalizeWhatsappNumber(waCenter.mainPhone).length >= 8
  );
  const hasProductsReady = orderableItems.length > 0;
  const hasStorePinReady = Boolean(
    checkout.storeLocation?.lat != null &&
      checkout.storeLocation?.lng != null &&
      Number.isFinite(checkout.storeLocation.lat) &&
      Number.isFinite(checkout.storeLocation.lng)
  );
  const activeShippingCount = (checkout.shippingOptions || []).filter(
    (o) => o.enabled !== false
  ).length;
  const hasCheckoutReady = activeShippingCount > 0 && orderButtons.length > 0;

  const readinessSteps = [
    {
      id: 'wa',
      label: 'Pasang Nomor WA Admin',
      actionLabel: 'Isi WA',
      done: hasWaReady,
      onClick: () => handleTabSwitch('usaha'),
    },
    {
      id: 'produk',
      label: 'Tambah Produk Jualan',
      actionLabel: 'Atur Produk',
      done: hasProductsReady,
      onClick: () => handleTabSwitch('produk'),
    },
    {
      id: 'lokasi',
      label: 'Pasang Pin Lokasi Toko',
      actionLabel: 'Pasang Pin',
      done: hasStorePinReady,
      onClick: () => handleTabSwitch('usaha'),
    },
    {
      id: 'checkout',
      label: 'Aktifin Opsi Checkout',
      actionLabel: 'Atur Checkout',
      done: hasCheckoutReady,
      onClick: () => handleTabSwitch('checkout'),
    },
  ];
  const completedStepsCount = readinessSteps.filter((s) => s.done).length;
  const readinessPercent = Math.round((completedStepsCount / readinessSteps.length) * 100);
  const nextIncompleteStep = readinessSteps.find((s) => !s.done);

  const hubReadiness: OrderHubReadinessSummary = {
    percent: readinessPercent,
    completedCount: completedStepsCount,
    totalCount: readinessSteps.length,
    nextLabel: nextIncompleteStep ? nextIncompleteStep.label : 'Siap terima order!',
    nextActionLabel: nextIncompleteStep ? nextIncompleteStep.actionLabel : 'Tes Kirim WA',
    onNextAction: nextIncompleteStep
      ? nextIncompleteStep.onClick
      : () => handleTabSwitch('terhubung'),
  };

  const hubNavItems: OrderHubNavItem[] = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      description: 'Cek produk siap jual, admin WA, ongkir, sampai kesiapan tokomu di satu layar.',
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      id: 'usaha',
      label: 'Usaha & WA',
      description: 'Atur profil toko, nomor WA admin, pin lokasi, dan tarif kurirmu.',
      icon: <Store className="w-4 h-4" />,
    },
    {
      id: 'template_web',
      label: 'Template',
      description: 'Pilih atau simpan tampilan halaman jualan biar langsung siap pakai.',
      badge: webTemplates.length,
      icon: <LayoutTemplate className="w-4 h-4" />,
    },
    {
      id: 'produk',
      label: 'Produk',
      description: 'Atur produk & layanan yang siap dipesan langsung sama pembeli.',
      badge: orderableItems.length,
      icon: <Package className="w-4 h-4" />,
    },
    {
      id: 'catatan_stok',
      label: 'Catatan & Stok',
      description: 'Bikin catatan pembeli dan label stok biar pembeli nggak bingung.',
      icon: <StickyNote className="w-4 h-4" />,
    },
    {
      id: 'jalur',
      label: 'Tipe & Tombol',
      description: 'Atur cara pesan dan gaya tombol order di setiap produkmu.',
      badge: orderButtons.length,
      icon: <Zap className="w-4 h-4" />,
    },
    {
      id: 'kapsul',
      label: 'Pop-Up Pesanan',
      description: 'Atur keranjang melayang & pop-up ringkasan belanja pembeli.',
      icon: <ShoppingBag className="w-4 h-4" />,
    },
    {
      id: 'checkout',
      label: 'Checkout',
      description: 'Atur form pemesan, pilihan kirim, estimasi ongkir, dan kurir lokal.',
      icon: <ShoppingCart className="w-4 h-4" />,
    },
    {
      id: 'terhubung',
      label: 'Pesan & WA',
      description: 'Atur format chat WA otomatis & tes kirim orderan sebelum tayang.',
      icon: <MessageCircle className="w-4 h-4" />,
    },
  ];

  const primaryPhoneDisplay =
    primaryWaContact?.phone?.trim() || waCenter.mainPhone?.trim() || 'Belum diisi nih';

  const hubKpiItems: OrderHubKpiItem[] = [
    {
      id: 'kpi-produk',
      label: 'Produk Siap Jual',
      value: `${orderableItems.length} Item`,
      shortValue: String(orderableItems.length),
      sub: `${orderButtons.length} tombol order aktif`,
      icon: <Package className="w-3.5 h-3.5" />,
      accentClass: 'border-t-[#1F9D97]',
      onClick: () => handleTabSwitch('produk'),
    },
    {
      id: 'kpi-wa',
      label: 'Admin WhatsApp',
      value: `${waContacts.length} Nomor`,
      shortValue: String(waContacts.length),
      sub: primaryPhoneDisplay,
      icon: <Phone className="w-3.5 h-3.5" />,
      accentClass: 'border-t-[#10B981]',
      onClick: () => handleTabSwitch('usaha'),
    },
    {
      id: 'kpi-checkout',
      label: 'Ongkir & Kirim',
      value: `${activeShippingCount} Opsi Kirim`,
      shortValue: String(activeShippingCount),
      sub: hasStorePinReady ? 'Pin toko udah pas' : 'Pin toko belum dipasang',
      icon: <Truck className="w-3.5 h-3.5" />,
      accentClass: 'border-t-[#0EA5E9]',
      onClick: () => handleTabSwitch('checkout'),
    },
    {
      id: 'kpi-readiness',
      label: 'Siap Jualan',
      value: `${readinessPercent}%`,
      shortValue: `${readinessPercent}%`,
      sub: `${completedStepsCount}/${readinessSteps.length} langkah beres`,
      icon: <Sparkles className="w-3.5 h-3.5" />,
      accentClass: 'border-t-[#FDE068]',
      highlight: true,
      onClick: hubReadiness.onNextAction,
    },
  ];

  const dashboardShortcutModules: Array<{
    id: CanonicalHubTab;
    label: string;
    meta: string;
    icon: React.ReactNode;
    tileClass: string;
  }> = [
    {
      id: 'usaha',
      label: 'Usaha & WA',
      meta: `${waContacts.length} nomor WA · ${hasStorePinReady ? 'Pin toko udah pas' : 'Pin toko belum dipasang'}`,
      icon: <Store className="w-4 h-4" />,
      tileClass: 'bg-[#E4F7F6] text-[#1F9D97]',
    },
    {
      id: 'produk',
      label: 'Produk Siap Jual',
      meta: `${orderableItems.length} item lagi tayang di katalog`,
      icon: <Package className="w-4 h-4" />,
      tileClass: 'bg-[#ECFDF5] text-[#059669]',
    },
    {
      id: 'catatan_stok',
      label: 'Catatan & Stok',
      meta: 'Atur catatan pembeli & status stok',
      icon: <StickyNote className="w-4 h-4" />,
      tileClass: 'bg-[#FEF3C7] text-[#B45309]',
    },
    {
      id: 'jalur',
      label: 'Tipe & Tombol Order',
      meta: `${orderButtons.length} cara pesan lagi aktif`,
      icon: <Zap className="w-4 h-4" />,
      tileClass: 'bg-[#E0F2FE] text-[#0284C7]',
    },
    {
      id: 'kapsul',
      label: 'Pop-Up Pesanan',
      meta: 'Keranjang melayang & ringkasan order',
      icon: <ShoppingBag className="w-4 h-4" />,
      tileClass: 'bg-[#EEF2FF] text-[#4F46E5]',
    },
    {
      id: 'checkout',
      label: 'Checkout & Kirim',
      meta: `${activeShippingCount} pilihan kirim siap dipakai`,
      icon: <ShoppingCart className="w-4 h-4" />,
      tileClass: 'bg-[#E4F7F6] text-[#1F9D97]',
    },
    {
      id: 'terhubung',
      label: 'Pesan & Tes WA',
      meta: 'Atur format chat & tes kirim ke WA',
      icon: <MessageCircle className="w-4 h-4" />,
      tileClass: 'bg-[#ECFDF5] text-[#059669]',
    },
    {
      id: 'template_web',
      label: 'Template Web',
      meta: `${webTemplates.length} template siap pakai`,
      icon: <LayoutTemplate className="w-4 h-4" />,
      tileClass: 'bg-[#F1F5F9] text-[#1F1D48]',
    },
  ];

  const dashboardWorkspaceNode = (
    <div className="space-y-4">
      {/* 4 Kartu Ringkasan Utama: Produk Siap Jual sampai Siap Jualan */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {hubKpiItems.map((kpi) => {
          const iconTileClass =
            kpi.id === 'kpi-produk'
              ? 'bg-[#E4F7F6] text-[#1F9D97]'
              : kpi.id === 'kpi-wa'
              ? 'bg-[#ECFDF5] text-[#059669]'
              : kpi.id === 'kpi-checkout'
              ? 'bg-[#E0F2FE] text-[#0284C7]'
              : 'bg-[#FEF9C3] text-[#1F1D48]';
          return (
            <button
              key={kpi.id}
              type="button"
              onClick={kpi.onClick}
              className="group text-left rounded-2xl border border-[#C5DCDC] bg-white px-4 py-3.5 shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] hover:border-[#1F9D97] transition-all cursor-pointer flex flex-col justify-between gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.04em] text-[#5A7575]">
                  {kpi.label}
                </span>
                <span
                  className={`w-7 h-7 rounded-xl inline-flex items-center justify-center shrink-0 ${iconTileClass}`}
                >
                  {kpi.icon}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="order-hub-kpi-value text-[20px] font-bold text-[#1F1D48] leading-tight tabular-nums">
                  {kpi.value}
                </span>
                <ChevronRight className="w-4 h-4 text-[#5A7575] group-hover:text-[#1F9D97] group-hover:translate-x-0.5 transition-all shrink-0" />
              </div>
              <p className="text-[11px] text-[#5A7575] truncate">{kpi.sub}</p>
            </button>
          );
        })}
      </div>

      {/* Baris Kedua: Biar Makin Siap Terima Order (Kiri 3/5) + Langsung ke Menu (Kanan 2/5) */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 items-start">
        {/* Progres Siap Jualan */}
        <section className="lg:col-span-3 rounded-2xl border border-[#C5DCDC] bg-white shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] overflow-hidden">
          <div className="px-4 py-3.5 border-b border-[#D5E6E6] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-[#E4F7F6] text-[#1F9D97] flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-[12.5px] font-bold text-[#1F1D48] truncate">
                  Biar Makin Siap Terima Order · {hubStoreName}
                </h2>
                <p className="text-[11px] text-[#5A7575] truncate">
                  {activeCategoryMeta.label} · {completedStepsCount} dari {readinessSteps.length} langkah udah beres
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-[#FDE068] text-[#1F1D48] text-[12px] font-bold tabular-nums shrink-0">
              {readinessPercent}%
            </span>
          </div>

          <div className="p-4 space-y-3.5">
            <div className="h-2.5 w-full rounded-full bg-[#DCEAEA] overflow-hidden border border-[#C5DCDC]/70">
              <div
                className="h-full rounded-full bg-[#1F9D97] transition-all duration-300"
                style={{ width: `${Math.max(6, Math.min(100, readinessPercent))}%` }}
              />
            </div>

            <div className="divide-y divide-[#E4EFEF] rounded-xl border border-[#D5E6E6] overflow-hidden">
              {readinessSteps.map((step, idx) => (
                <div
                  key={step.id}
                  className="px-3.5 py-2.5 bg-white hover:bg-[#F4FAFA] transition-colors flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-full inline-flex items-center justify-center text-[11px] font-bold shrink-0 ${
                        step.done
                          ? 'bg-[#E4F7F6] text-[#1F9D97]'
                          : 'bg-[#FEF9C3] text-[#1F1D48]'
                      }`}
                    >
                      {step.done ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[12px] font-semibold text-[#1F1D48] truncate">
                        {step.label}
                      </div>
                      <div className="text-[11px] text-[#5A7575]">
                        {step.done ? 'Udah beres & siap dipakai!' : 'Yuk beresin dulu biar orderan makin lancar'}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={step.onClick}
                    className={`px-3 py-1.5 rounded-full text-[11.5px] font-semibold shrink-0 cursor-pointer transition-colors ${
                      step.done
                        ? 'bg-[#DCEAEA]/60 hover:bg-[#E4F7F6] text-[#1F1D48] border border-[#C5DCDC]'
                        : 'bg-[#1F9D97] hover:bg-[#178580] text-white'
                    }`}
                  >
                    {step.done ? 'Cek' : step.actionLabel}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Pintasan Cepat Modul Pusat Pesanan */}
        <section className="lg:col-span-2 rounded-2xl border border-[#C5DCDC] bg-white shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)] overflow-hidden">
          <div className="px-4 py-3 border-b border-[#D5E6E6] flex items-center justify-between gap-2">
            <span className="text-[12px] font-bold text-[#1F1D48]">
              Langsung ke Menu
            </span>
            <span className="text-[11px] font-semibold text-[#5A7575]">
              {dashboardShortcutModules.length} menu
            </span>
          </div>
          <div className="divide-y divide-[#E4EFEF]">
            {dashboardShortcutModules.map((mod) => (
              <button
                key={mod.id}
                type="button"
                onClick={() => handleTabSwitch(mod.id)}
                className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-left hover:bg-[#F4FAFA] transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-8 h-8 rounded-xl inline-flex items-center justify-center shrink-0 ${mod.tileClass}`}
                  >
                    {mod.icon}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[12px] font-semibold text-[#1F1D48] truncate">
                      {mod.label}
                    </div>
                    <div className="text-[11px] text-[#5A7575] truncate">{mod.meta}</div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#5A7575] group-hover:text-[#1F9D97] shrink-0 transition-colors" />
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );

  const mobileMerchantAppContent = (
    <div
      data-hub-guides={showGuides ? 'visible' : 'hidden'}
      className="order-hub-shell flex-1 min-h-0 flex flex-col bg-[#DCEAEA] overflow-hidden merchant-mobile-shell"
    >
      {/* Sticky Mobile Top App Bar (54px + safe-area-inset-top) */}
      <header
        data-chrome-top="merchant-mobile-header"
        className="min-h-[calc(54px+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] shrink-0 bg-white border-b border-[#D5E6E6] px-3 flex items-center justify-between gap-2"
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="w-8 h-8 rounded-xl bg-[#1F9D97] text-white flex items-center justify-center shrink-0 shadow-2xs">
            <Store className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            {projects.length > 1 && onSelectProject ? (
              <div className="relative flex items-center max-w-full">
                <select
                  aria-label="Pilih unit usaha aktif"
                  value={activeProjectId}
                  onChange={(e) => {
                    if (e.target.value && e.target.value !== activeProjectId) {
                      onSelectProject(e.target.value);
                    }
                  }}
                  className="appearance-none bg-transparent pr-5 text-[13px] font-bold text-[#1F1D48] truncate max-w-full outline-none cursor-pointer leading-tight"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.project.title || 'Unit Usaha'}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-[#1F9D97] pointer-events-none -ml-4 shrink-0" />
              </div>
            ) : (
              <div className="text-[13px] font-bold text-[#1F1D48] truncate leading-tight">
                {checkout.storeName?.trim() || project.title || 'Toko Merchant'}
              </div>
            )}
            <div className="text-[10.5px] font-medium text-slate-500 truncate leading-tight mt-0.5">
              {activeCategoryMeta.label}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={toggleHubGuides}
            aria-label={showGuides ? 'Sembunyikan Panduan' : 'Tampilkan Panduan'}
            aria-pressed={showGuides}
            className={`w-9 h-9 rounded-full border flex items-center justify-center cursor-pointer transition-colors ${
              showGuides
                ? 'bg-[#E4F7F6] border-[#1F9D97]/50 text-[#1F9D97]'
                : 'bg-white border-[#D5E6E6] text-[#1F1D48]/70 hover:text-[#1F9D97]'
            }`}
          >
            <HelpCircle className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setMobilePreviewSheetOpen(true)}
            className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-full bg-[#1F9D97] hover:bg-[#178580] text-white text-[11.5px] font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap active:scale-[0.98]"
          >
            <Eye className="w-3.5 h-3.5 shrink-0" />
            <span>Pratinjau</span>
          </button>
        </div>
      </header>

      {/* Contextual Mobile Sub-Tab Strip (hanya untuk grup dengan sub-halaman) */}
      {activeMobileGroup === 'beranda' && (
        <div className="shrink-0 bg-white border-b border-[#D5E6E6] px-3 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => handleTabSwitch('dashboard')}
            className={`min-h-[34px] px-3 rounded-full text-[11.5px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              activeTab === 'dashboard'
                ? 'bg-[#1F9D97] text-white shadow-[0_2px_4px_-1px_rgba(31,29,72,0.12)]'
                : 'bg-[#EFF6F6] text-[#1F1D48]/75 hover:text-[#1F1D48]'
            }`}
          >
            Dashboard
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileBerandaPanel('usaha');
              handleTabSwitch('usaha');
            }}
            className={`min-h-[34px] px-3 rounded-full text-[11.5px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              activeTab === 'usaha' && mobileBerandaPanel === 'usaha'
                ? 'bg-[#1F9D97] text-white shadow-[0_2px_4px_-1px_rgba(31,29,72,0.12)]'
                : 'bg-[#EFF6F6] text-[#1F1D48]/75 hover:text-[#1F1D48]'
            }`}
          >
            Profil Usaha
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileBerandaPanel('wa');
              handleTabSwitch('usaha');
            }}
            className={`min-h-[34px] px-3 rounded-full text-[11.5px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              activeTab === 'usaha' && mobileBerandaPanel === 'wa'
                ? 'bg-[#1F9D97] text-white shadow-2xs'
                : 'bg-[#EFF6F6] text-[#1F1D48]/75 hover:text-[#1F1D48]'
            }`}
          >
            Admin WA ({waContacts.length})
          </button>
          <button
            type="button"
            onClick={() => handleTabSwitch('template_web')}
            className={`min-h-[34px] px-3 rounded-full text-[11.5px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              activeTab === 'template_web'
                ? 'bg-[#1F9D97] text-white shadow-2xs'
                : 'bg-[#EFF6F6] text-[#1F1D48]/75 hover:text-[#1F1D48]'
            }`}
          >
            Template ({webTemplates.length})
          </button>
        </div>
      )}

      {activeMobileGroup === 'produk' && (
        <div className="shrink-0 bg-white border-b border-[#D5E6E6] px-3 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => handleTabSwitch('produk')}
            className={`min-h-[34px] px-3 rounded-full text-[11.5px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              activeTab === 'produk'
                ? 'bg-[#1F9D97] text-white shadow-2xs'
                : 'bg-[#EFF6F6] text-[#1F1D48]/75 hover:text-[#1F1D48]'
            }`}
          >
            Katalog ({orderableItems.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileCatatanPanel('catatan');
              handleTabSwitch('catatan_stok');
            }}
            className={`min-h-[34px] px-3 rounded-full text-[11.5px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              activeTab === 'catatan_stok' && mobileCatatanPanel === 'catatan'
                ? 'bg-[#1F9D97] text-white shadow-2xs'
                : 'bg-[#EFF6F6] text-[#1F1D48]/75 hover:text-[#1F1D48]'
            }`}
          >
            Catatan Produk
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileCatatanPanel('stok');
              handleTabSwitch('catatan_stok');
            }}
            className={`min-h-[34px] px-3 rounded-full text-[11.5px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              activeTab === 'catatan_stok' && mobileCatatanPanel === 'stok'
                ? 'bg-[#1F9D97] text-white shadow-2xs'
                : 'bg-[#EFF6F6] text-[#1F1D48]/75 hover:text-[#1F1D48]'
            }`}
          >
            Jenis Stok
          </button>
        </div>
      )}

      {activeMobileGroup === 'order' && (
        <div className="shrink-0 bg-white border-b border-[#D5E6E6] px-3 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => {
              setJalurSubTab('tipe');
              handleTabSwitch('jalur');
            }}
            className={`min-h-[34px] px-3 rounded-full text-[11.5px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              activeTab === 'jalur' && jalurSubTab === 'tipe'
                ? 'bg-[#1F9D97] text-white shadow-2xs'
                : 'bg-[#EFF6F6] text-[#1F1D48]/75 hover:text-[#1F1D48]'
            }`}
          >
            Tipe Order ({orderButtons.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setJalurSubTab('tombol');
              handleTabSwitch('jalur');
            }}
            className={`min-h-[34px] px-3 rounded-full text-[11.5px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              activeTab === 'jalur' && jalurSubTab === 'tombol'
                ? 'bg-[#1F9D97] text-white shadow-2xs'
                : 'bg-[#EFF6F6] text-[#1F1D48]/75 hover:text-[#1F1D48]'
            }`}
          >
            Tombol ({orderableItems.length})
          </button>
          <button
            type="button"
            onClick={() => handleTabSwitch('kapsul')}
            className={`min-h-[34px] px-3 rounded-full text-[11.5px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              activeTab === 'kapsul'
                ? 'bg-[#1F9D97] text-white shadow-2xs'
                : 'bg-[#EFF6F6] text-[#1F1D48]/75 hover:text-[#1F1D48]'
            }`}
          >
            Pop-Up
          </button>
        </div>
      )}

      {/* Scrollable Mobile Content Feed */}
      <main className="order-hub-editor-pane order-hub-admin-panel flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 space-y-3 merchant-mobile-feed">
        {activeTab === 'dashboard' ? (
          dashboardWorkspaceNode
        ) : activeTab === 'usaha' && mobileBerandaPanel === 'wa' ? (
          <div className="bg-white rounded-xl border border-[#C5DCDC] overflow-hidden shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)]">
            {renderRightPanelInner('bisnis')}
          </div>
        ) : activeTab === 'catatan_stok' && mobileCatatanPanel === 'stok' ? (
          <div className="space-y-3">{renderRightPanelInner('catatan_stok')}</div>
        ) : (
          leftWorkspaceNode
        )}
      </main>

      {/* Fixed 5-Tab Mobile Bottom Navigation Bar (64px + safe-area-inset-bottom) */}
      <nav
        data-chrome-bottom="merchant-mobile-nav"
        aria-label="Navigasi utama merchant mobile"
        className="shrink-0 min-h-[calc(64px+env(safe-area-inset-bottom))] pb-[env(safe-area-inset-bottom)] bg-white/95 backdrop-blur-md border-t border-[#D5E6E6] grid grid-cols-5 items-stretch px-1"
      >
        {(
          [
            { id: 'beranda' as MobileNavGroup, label: 'Beranda', icon: Home },
            { id: 'produk' as MobileNavGroup, label: 'Produk', icon: Package },
            { id: 'order' as MobileNavGroup, label: 'Order', icon: Zap },
            { id: 'checkout' as MobileNavGroup, label: 'Checkout', icon: ShoppingCart },
            { id: 'pesan_wa' as MobileNavGroup, label: 'Pesan WA', icon: MessageCircle },
          ] as const
        ).map((item) => {
          const isActive = activeMobileGroup === item.id;
          const IconComp = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleMobileGroupSelect(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className="relative flex flex-col items-center justify-center gap-0.5 min-h-[48px] cursor-pointer transition-colors select-none"
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-7 h-[2.5px] rounded-b-full bg-[#1F9D97]"
                />
              )}
              <IconComp
                className={`w-5 h-5 transition-colors ${
                  isActive ? 'text-[#1F9D97]' : 'text-slate-400'
                }`}
              />
              <span
                className={`text-[10.5px] leading-tight transition-colors ${
                  isActive ? 'font-bold text-[#1F1D48]' : 'font-medium text-slate-500'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );

  const desktopWorkspaceBody = !isMobileShell ? (
    activeTab === 'dashboard' ? (
      /* WEB MODE — Dashboard Ringkasan Toko Default (Full Fluid Width) */
      <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-4">
        <div className="w-full order-hub-admin-panel">
          {dashboardWorkspaceNode}
        </div>
      </div>
    ) : (
      /* WEB MODE — Full-Width Left / Right Workspace inside #DCEAEA canvas */
      <div className="flex-1 min-h-0 overflow-y-auto lg:overflow-hidden px-4 sm:px-5 lg:px-6 py-3">
        <div className="w-full h-full grid grid-cols-1 lg:grid-cols-5 2xl:grid-cols-12 gap-4 xl:gap-5 min-h-0">
          {/* LEFT WORKSPACE — 60% on lg (3/5), 67% on 2xl (8/12) */}
          <div className="order-hub-editor-pane order-hub-admin-panel lg:col-span-3 2xl:col-span-8 min-h-0 lg:h-full flex flex-col gap-3 lg:overflow-hidden">
            {leftWorkspaceNode}
          </div>

          {/* RIGHT WORKSPACE — 40% on lg (2/5), 33% on 2xl (4/12) */}
          <aside
            className={`lg:col-span-2 2xl:col-span-4 flex flex-col min-h-[500px] lg:min-h-0 lg:h-full overflow-hidden ${
              previewMode === 'catatan_stok' || previewMode === 'bisnis'
                ? 'order-hub-admin-panel gap-3'
                : previewMode === 'template_web' ||
                  previewMode === 'produk' ||
                  previewMode === 'tombol'
                ? 'rounded-2xl border border-[#C5DCDC] bg-white shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)]'
                : 'rounded-2xl border border-[#C5DCDC] bg-white/85 items-center justify-center p-4 shadow-[0_2px_4px_-1px_rgba(31,29,72,0.06)]'
            }`}
          >
            <div
              className={
                previewMode === 'bisnis' ||
                previewMode === 'catatan_stok'
                  ? 'w-full h-full flex flex-col min-h-0 overflow-hidden'
                  : previewMode === 'template_web' ||
                    previewMode === 'produk' ||
                    previewMode === 'tombol'
                  ? 'w-full h-full flex flex-col min-h-0 overflow-hidden'
                  : 'order-hub-preview-isolation w-full max-w-[356px] h-full max-h-[720px] min-h-[460px] rounded-[26px] border-[5px] border-[#1F1D48] bg-[#F8FAFC] shadow-[0_4px_8px_-3px_rgba(31,29,72,0.14)] overflow-hidden flex flex-col'
              }
            >
              {renderRightPanelInner(previewMode)}
            </div>
          </aside>
        </div>
      </div>
    )
  ) : (
    /* DESKTOP MOBILE MODE — Twin Symmetrical Phone Bezels: Left Merchant App · Right Live Buyer Preview */
    <div className="flex-1 min-h-0 overflow-hidden px-5 py-3.5">
      <div className="w-full max-w-[920px] mx-auto h-full flex items-stretch justify-center gap-7 min-h-0">
        {/* Left Phone: Aplikasi Merchant */}
        <div className="w-[404px] shrink-0 h-full max-h-[820px] self-center flex flex-col gap-2 min-h-0">
          <div className="px-1 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <Smartphone className="w-3.5 h-3.5 text-[#1F9D97] shrink-0" />
              <span className="text-[12px] font-bold text-[#1F1D48] truncate">
                Aplikasi Merchant
              </span>
            </div>
            <span className="text-[10px] font-semibold text-[#1F1D48] bg-white border border-[#C5DCDC] px-2 py-0.5 rounded-full shrink-0">
              Admin
            </span>
          </div>
          <div className="flex-1 min-h-0 rounded-[32px] border-[6px] border-[#1F1D48] bg-[#DCEAEA] shadow-[0_4px_8px_-3px_rgba(31,29,72,0.16)] overflow-hidden flex flex-col">
            {mobileMerchantAppContent}
          </div>
        </div>

        {/* Right Phone: Live Buyer Preview (Bingkai HP identik) */}
        <aside className="w-[404px] shrink-0 h-full max-h-[820px] self-center flex flex-col gap-2 min-h-0">
          <div className="px-1 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <Eye className="w-3.5 h-3.5 text-[#1F9D97] shrink-0" />
              <span className="text-[12px] font-bold text-[#1F1D48] truncate">
                Pratinjau Pembeli · {mobilePreviewTitle}
              </span>
            </div>
            <span className="text-[10px] font-semibold text-[#1F9D97] bg-[#E4F7F6] border border-[#C5DCDC] px-2 py-0.5 rounded-full shrink-0">
              Live
            </span>
          </div>
          <div className="order-hub-preview-isolation flex-1 min-h-0 rounded-[32px] border-[6px] border-[#1F1D48] bg-[#F8FAFC] shadow-[0_4px_8px_-3px_rgba(31,29,72,0.16)] overflow-hidden flex flex-col">
            {renderRightPanelInner(mobileBuyerPreviewMode)}
          </div>
        </aside>
      </div>
    </div>
  );

  return (
    <div className="flex-1 flex flex-col overflow-hidden min-h-0">
      {isCompactViewport ? (
        /* REAL PHONE VIEWPORT (<1024px) — Edge-to-edge full-screen Real Mobile Web App */
        <div
          className="order-hub-shell flex-1 min-h-0 flex flex-col overflow-hidden"
          data-hub-guides={showGuides ? 'visible' : 'hidden'}
        >
          {mobileMerchantAppContent}
        </div>
      ) : (
        /* DESKTOP EXECUTIVE CLEAN TEAL APP SHELL (Collapsible Sidebar + Cutout + Rounded Workspace) */
        <OrderHubShell
          activeTab={activeTab}
          onSelectTab={(tabId) => handleTabSwitch(tabId as CanonicalHubTab)}
          navItems={hubNavItems}
          storeName={hubStoreName}
          categoryLabel={activeCategoryMeta.label}
          projects={projects}
          activeProjectId={activeProjectId}
          onSelectProject={onSelectProject}
          readiness={hubReadiness}
          kpiItems={hubKpiItems}
          merchantViewMode={merchantViewMode}
          onChangeMerchantViewMode={setMerchantViewMode}
          showGuides={showGuides}
          onToggleGuides={toggleHubGuides}
          onOpenBusinessGuide={() => setShowBusinessGuideModal(true)}
          syncNotice={syncNotice}
          lastActivityText={`Tersimpan otomatis · ${orderableItems.length} produk · ${waContacts.length} admin WA`}
        >
          {desktopWorkspaceBody}
        </OrderHubShell>
      )}

      {/* Slide-Up Bottom Sheet: Live Buyer Preview (Mobile App "Pratinjau") */}
      {mobilePreviewSheetOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0F172A]/50 backdrop-blur-[2px] flex items-end justify-center"
          onClick={() => setMobilePreviewSheetOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Pratinjau Pembeli - ${mobilePreviewTitle}`}
            className="w-full max-w-[460px] h-[88dvh] bg-white rounded-t-3xl shadow-2xl flex flex-col overflow-hidden merchant-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drag Handle */}
            <div className="pt-2.5 pb-1 flex justify-center shrink-0">
              <div className="w-10 h-1.5 rounded-full bg-[#CBD5E1]" />
            </div>

            {/* Sheet Header */}
            <div className="px-4 py-2.5 border-b border-[#D5E6E6] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-[#E4F7F6] text-[#1F9D97] flex items-center justify-center shrink-0">
                  <Eye className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-[13px] font-bold text-[#1F1D48] truncate">
                    Pratinjau Pembeli · {mobilePreviewTitle}
                  </h3>
                  <p className="text-[10.5px] text-[#5A7575] truncate">
                    Perubahan yang Anda ubah langsung terlihat di sini
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobilePreviewSheetOpen(false)}
                aria-label="Tutup pratinjau"
                className="w-9 h-9 rounded-full bg-[#EFF6F6] hover:bg-[#E4F7F6] text-[#1F1D48]/70 hover:text-[#1F9D97] flex items-center justify-center cursor-pointer shrink-0 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Sheet Live Preview Body */}
            <div className="order-hub-preview-isolation flex-1 min-h-0 flex flex-col overflow-hidden bg-[#F8FBFE]">
              {renderRightPanelInner(mobileBuyerPreviewMode)}
            </div>
          </div>
        </div>
      )}

      {/* Modal Petunjuk: Panduan Kategori Bisnis & Tipe Order */}
      {showBusinessGuideModal && (
        <div
          className="fixed inset-0 z-50 bg-[#0F172A]/45 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setShowBusinessGuideModal(false)}
        >
          <div
            className="w-full max-w-3xl max-h-[85vh] bg-white rounded-2xl border border-[#DCE5EF] shadow-[0_6px_14px_-4px_rgba(31,29,72,0.16)] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-[#EEF3F8] flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-[#ECFDF6] text-[#00A873] flex items-center justify-center shrink-0">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-[13px] font-bold text-[#17243D] truncate">
                    Panduan Kategori Bisnis &amp; Tipe Pesanan
                  </h3>
                  <p className="text-[11px] text-[#5B708B]">
                    Klik baris mana saja untuk langsung menerapkan kategori usaha, tipe pesanan, dan templat WA bawaannya.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowBusinessGuideModal(false)}
                aria-label="Tutup petunjuk"
                className="p-1.5 rounded-lg text-[#51637D] hover:bg-[#F0F5FA] hover:text-[#17243D] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-auto">
              <table className="w-full border-collapse text-left">
                <thead className="sticky top-0 z-10 bg-[#17243D] text-white">
                  <tr>
                    <th className="px-3 py-2.5 text-[11px] font-semibold text-center w-10 border-r border-white/10">
                      No
                    </th>
                    <th className="px-3 py-2.5 text-[11px] font-semibold w-[24%] border-r border-white/10">
                      Kategori
                    </th>
                    <th className="px-3 py-2.5 text-[11px] font-semibold w-[34%] border-r border-white/10">
                      Contoh Bisnis
                    </th>
                    <th className="px-3 py-2.5 text-[11px] font-semibold">
                      Tipe Pesanan Cocok
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF3F8]">
                  {BUSINESS_TYPE_GUIDE_ROWS.map((row) => {
                    const isSelected = activeCategory === row.id;
                    return (
                      <tr
                        key={row.id}
                        onClick={() => {
                          handleSelectBusinessCategory(row.id);
                          setShowBusinessGuideModal(false);
                        }}
                        title={`Klik untuk memilih kategori ${row.category}`}
                        className={`transition-colors cursor-pointer align-top ${
                          isSelected
                            ? 'bg-[#ECFDF6]'
                            : 'bg-white hover:bg-[#F8FBFE]'
                        }`}
                      >
                        <td className="px-3 py-3 text-[11px] font-bold text-center text-[#5B708B] border-r border-[#EFF4F9] tabular-nums">
                          {row.no}
                        </td>
                        <td className="px-3 py-3 text-[11.5px] font-bold text-[#17243D] leading-snug border-r border-[#EFF4F9]">
                          <div>{row.category}</div>
                          {isSelected && (
                            <span className="inline-flex items-center gap-0.5 mt-1 px-1.5 py-0.5 rounded bg-[#00C98A]/15 text-[#059669] text-[10px] font-semibold">
                              <Check className="w-2.5 h-2.5" />
                              Aktif
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-3 text-[11px] text-[#334155] leading-relaxed border-r border-[#EFF4F9]">
                          {row.examples}
                        </td>
                        <td className="px-3 py-3 text-[11px] text-[#334155] leading-relaxed">
                          {row.orderTypes}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
