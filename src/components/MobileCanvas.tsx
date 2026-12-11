import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowLeftRight,
  ArrowUp,
  BookmarkPlus,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCopy,
  ClipboardPaste,
  Copy,
  GitBranch,
  GripVertical,
  Home,
  ImageOff,
  Lock,
  Minus,
  Monitor,
  MousePointer2,
  Move,
  PanelBottomOpen,
  Plus,
  RotateCcw,
  Shapes,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Tablet,
  Trash2,
  X,
} from 'lucide-react';
import {
  AdvanceOptions,
  BlockType,
  BottomNavbarConfig,
  BuilderBlock,
  BuilderProject,
  BuilderSubPage,
  CategoryJumpItem,
  FlowScreenId,
  FnbHeroSlideItem,
  FnbMenuItem,
  InteractiveBoxItem,
  OrbitMenuItem,
  PageTheme,
  ProductBoxRevealItem,
  ProjectFlowConfig,
  ViewportBreakpoint,
} from '../types/builder';
import { BLOCK_TYPE_NAMES, resolveNavbarMetrics } from '../data/presets';
import { AnimatedCardWrapper3D } from './AnimatedCardWrapper3D';
import { CurvedNotchNavbar } from './CurvedNotchNavbar';
import { SlideIndicator } from './SlideIndicator';
import { StackedCardDeck3D } from './StackedCardDeck3D';
import { resolveBlockTextColor, shadowToCss } from '../utils/htmlExporter';
import { SOCIAL_PLATFORMS, resolveSocialMetrics } from '../utils/socialIcons';
import { resolveButtonIcon, sanitizeIconUrl } from '../utils/buttonIcons';
import { formatRupiah, resolveCartButtonMetrics } from '../utils/cartHelpers';
import { resolveCssFontFamily } from '../utils/fontHelpers';
import { buildLinearGradientCss, resolveBackgroundInlineProps } from '../utils/gradientHelpers';
import { clampDimension } from '../utils/devicePresets';
import {
  extractBlockSearchText,
  findCategoryJumpTarget,
  isShowAllCategoryButton,
  isStructuralCategoryBlock,
  matchesCategoryFilter,
} from '../utils/categoryMatching';
import {
  VIEWPORT_PRESET_HEIGHTS,
  VIEWPORT_PRESET_WIDTHS,
  resolveEffectiveBlockStyle,
  resolveViewportBreakpoint,
} from '../utils/responsiveStyle';
import {
  buildLineClampStyle,
  getActionBadgeLabel,
  isTopFloatingCartPosition,
  resolveBlockAction,
  resolveProjectFloatingCartConfig,
  resolveUniversalCartMeta,
} from '../utils/universalLayerHelpers';
import { blockHasPopoutVisual, resolveImagePopoutMetrics } from '../utils/popoutHelpers';
import { getDefaultImageFallbackUri } from '../utils/imageFallback';
import { ButtonGlyph } from './ButtonIcon';
import { CleanVideoEmbed } from './CleanVideoEmbed';
import {
  CategoryJumpTabs,
  FnbCatalogCard,
  FnbFloatingCartCapsule,
  HeroProfileCard,
  fnbPriceSum,
} from './DynamicBlocks';
import {
  CombinedFloatingCapsule,
  CombinedFullPageView,
  ConsultButtonCard,
  ConsultFloatingCapsule,
  ConsultFullPageView,
  resolveProjectFloatingConsultConfig,
} from './ConsultFloatingWidget';
import {
  AndroidOsGlyph,
  AppleOsGlyph,
  PhoneNativeBottomChrome,
  PhoneNativeTopChrome,
} from './PhoneDeviceFrame';
import {
  deepScanTopEdgeColor,
  resolveTopSurfaceHexFromBlockConfig,
  sampleTopEdgePhotoColor,
} from '../utils/mobileBrowserChrome';
import {
  resolveBlockOrderButton,
  resolveButtonContrastText,
  resolveCheckoutTrack,
  resolveGlobalCombinedCenter,
  resolveGlobalConsultCenter,
  resolveTrackPrimaryButtonDefaults,
} from '../utils/cartCheckoutCenter';
import { OrderButtonIcon } from './OrderButtonIcon';
import { StandaloneToolActionBar, UnifiedCardActionBar } from './UnifiedCardActionBar';
import {
  resolveCenterDefaultButtonStyle,
  resolveStandaloneToolButtonStyle,
  resolveUnifiedCardButtons,
} from '../utils/cardActionResolver';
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
} from '../utils/unifiedBlockCard';
import {
  DropPosition,
  LONG_PRESS_DRAG_MS,
  LONG_PRESS_MOVE_TOLERANCE_PX,
  ToolBlockPreset,
  autoScrollEdgeContainer,
  clearActiveDragSession,
  computeSmartDropPosition,
  computeSnapPercentage,
  formatDropIndicatorLabel,
  getActiveDragSession,
  isInteractiveDragTarget,
  isTargetInsideDragged,
  isToolBlockPreset,
  readUnifiedDragPayload,
  writeExistingBlockDrag,
} from '../utils/dragHelpers';
import {
  MULTI_ITEM_CONTENT_KEYS,
  getBlockPrimaryItems,
  getPrimaryItemArrayKey,
  isContainerBlockType,
} from '../utils/treeHelpers';
import type { GlobalCartCheckoutConfig } from '../types/builder';
import { CulinarySpinSlider } from './CulinarySpinSlider';
import { FloatingProductStudio } from './FloatingProductStudio';
import { InteractiveBoxShowcase } from './InteractiveBoxShowcase';
import { ProductBoxReveal } from './ProductBoxReveal';
import { MixRasaConfigurator, parseMixRasaPrice } from './MixRasaConfigurator';
import { SlideMixRasaBlock } from './SlideMixRasaBlock';
import { OrbitMenuShowcase } from './OrbitMenuShowcase';
import { FnbHeroSlider } from './FnbHeroSlider';
import { MapsPlaceCard } from './MapsPlaceCard';
import { PhotoCarousel } from './PhotoCarousel';
import { SocialFeedCard } from './SocialFeedCard';
import { SocialFollowerList } from './SocialFollowerList';
import { SocialGlyph } from './SocialIcon';
import { ShowcaseCardView } from './ShowcaseCardView';
import { TrainingCatalogCard } from './TrainingCatalogCard';
import { CollabPeer, RemoteCursorEntry } from '../utils/collabClient';
import { buildSectionDReactStyle } from '../utils/blockStyleCss';
import {
  DYNAMIC_FORM_FIELD_TYPE_LABELS,
  resolveFieldRequiredRule,
} from '../utils/formValidation';
import { hydrateDefaultFormFields } from './inspector/DynamicFormBuilderEditor';
import { useUiLabel } from '../contexts/UiLabelsContext';
import { resolveShowcaseCardUnifiedOrder } from '../utils/layerStructure';
import { resolveProjectFlowConfig } from '../utils/flowConfig';
import { CanvasFlowView } from './CanvasFlowView';
import { PageRuntimeRenderer } from './PageRuntimeRenderer';
import {
  isProductBlockType,
  resolveProductElementData,
  resolveProductElementsVisibility,
  resolveProductTypography,
} from '../utils/productElements';
import {
  ProductMetaSupplement,
  ProductWishlistIconOverlay,
} from './ProductMetaSupplement';

interface MobileCanvasProps {
  projectId?: string;
  project?: BuilderProject;
  onUpdateFlowConfig?: (updater: (prev: ProjectFlowConfig) => ProjectFlowConfig) => void;
  onOpenOrderHubTab?: (
    tab: 'dashboard' | 'produk' | 'catatan_stok' | 'jalur' | 'kapsul' | 'checkout' | 'template_wa'
  ) => void;
  blocks: BuilderBlock[];
  homeBlocks?: BuilderBlock[];
  pages?: BuilderSubPage[];
  activeSubPageId?: string | null;
  onSelectSubPage?: (pageId: string | null) => void;
  onAddSubPage?: () => string | null;
  theme: PageTheme;
  advanceOptions: AdvanceOptions;
  bottomNavbar: BottomNavbarConfig;
  cartCheckout?: GlobalCartCheckoutConfig;
  projectTitle?: string;
  fallbackWaNumber?: string;
  inspectorMode: 'element' | 'navbar';
  selectedId: string | null;
  selectedSubLayerId?: string | null;
  selectedSubLayerLabel?: string | null;
  onSelectSubLayer?: (blockId: string, subLayerId: string | null) => void;
  interactionMode?: 'pointer' | 'drag';
  onChangeInteractionMode?: (mode: 'pointer' | 'drag') => void;
  canvasScrollNonce?: number;
  remotePeersByBlock?: Record<string, CollabPeer[]>;
  remoteCursors?: RemoteCursorEntry[];
  onCursorMove?: (pos: { xRatio: number; yPx: number; subPageId: string | null }) => void;
  onCursorLeave?: () => void;
  canUndo?: boolean;
  onUndo?: () => void;
  canRedo?: boolean;
  onRedo?: () => void;
  canPaste?: boolean;
  onCopyBlock?: (id: string) => void;
  onPasteBlock?: () => void;
  onOpenPreview: () => void;
  viewportBreakpoint?: ViewportBreakpoint;
  onViewportBreakpointChange?: (bp: ViewportBreakpoint) => void;
  onSelectBlock: (id: string | null) => void;
  onOpenNavbarSettings: (itemId?: string) => void;
  onMoveBlock: (id: string, dir: 'up' | 'down') => void;
  onDuplicateBlock: (id: string) => void;
  onSaveAsItemTemplate?: (id: string) => void;
  onDeleteBlock: (id: string) => void;
  onToggleFullBleed?: (id: string) => void;
  onDropNewBlock: (
    type: BlockType,
    targetId?: string,
    position?: 'before' | 'after' | 'inside',
    toolPreset?: ToolBlockPreset
  ) => void;
  onDropSection: (
    sectionId: string,
    targetId?: string,
    position?: 'before' | 'after' | 'inside'
  ) => void;
  onDropItemTemplate?: (
    templateId: string,
    targetId?: string,
    position?: 'before' | 'after' | 'inside'
  ) => void;
  onReorderBlock: (
    draggedId: string,
    targetId: string,
    position: 'before' | 'after' | 'inside'
  ) => void;
  onDropNewBlockToCardFooter?: (
    cardId: string,
    type: BlockType,
    toolPreset?: ToolBlockPreset
  ) => void;
  onDropSectionToCardFooter?: (sectionId: string, cardId: string) => void;
  onDropItemTemplateToCardFooter?: (templateId: string, cardId: string) => void;
  onMoveBlockToCardFooter?: (draggedId: string, cardId: string) => void;
  onAddBlockToZone?: (
    targetBlockId: string,
    zone: 'top' | 'item',
    itemId: string | null,
    type: BlockType,
    toolPreset?: ToolBlockPreset
  ) => void;
  onMoveBlockToZone?: (
    draggedId: string,
    targetBlockId: string,
    zone: 'top' | 'item',
    itemId: string | null
  ) => void;
  onDropSectionToZone?: (
    sectionId: string,
    targetBlockId: string,
    zone: 'top' | 'item',
    itemId: string | null
  ) => void;
  onDropItemTemplateToZone?: (
    templateId: string,
    targetBlockId: string,
    zone: 'top' | 'item',
    itemId: string | null
  ) => void;
  onUpdateBlock?: (id: string, updater: (block: BuilderBlock) => BuilderBlock) => void;
  onMoveBlockToRoot?: (draggedId: string) => void;
}

export function MobileCanvas({
  projectId = '',
  project,
  onUpdateFlowConfig,
  onOpenOrderHubTab,
  blocks,
  homeBlocks,
  pages = [],
  activeSubPageId = null,
  onSelectSubPage,
  onAddSubPage,
  theme,
  advanceOptions,
  bottomNavbar,
  cartCheckout,
  projectTitle,
  fallbackWaNumber,
  inspectorMode,
  selectedId,
  selectedSubLayerId = null,
  selectedSubLayerLabel = null,
  onSelectSubLayer,
  interactionMode = 'pointer',
  onChangeInteractionMode,
  canvasScrollNonce = 0,
  remotePeersByBlock = {},
  remoteCursors = [],
  onCursorMove,
  onCursorLeave,
  canUndo = false,
  onUndo,
  canRedo = false,
  onRedo,
  canPaste = false,
  onCopyBlock,
  onPasteBlock,
  onOpenPreview,
  viewportBreakpoint,
  onViewportBreakpointChange,
  onSelectBlock,
  onOpenNavbarSettings,
  onMoveBlock,
  onDuplicateBlock,
  onSaveAsItemTemplate,
  onDeleteBlock,
  onToggleFullBleed,
  onDropNewBlock,
  onDropSection,
  onDropItemTemplate,
  onReorderBlock,
  onDropNewBlockToCardFooter,
  onDropSectionToCardFooter,
  onDropItemTemplateToCardFooter,
  onMoveBlockToCardFooter,
  onAddBlockToZone,
  onMoveBlockToZone,
  onDropSectionToZone,
  onDropItemTemplateToZone,
  onUpdateBlock,
  onMoveBlockToRoot,
}: MobileCanvasProps) {
  const { label, isVisible } = useUiLabel();
  const activeSubPage = activeSubPageId
    ? pages.find((p) => p.id === activeSubPageId) ?? null
    : null;
  const [viewportSize, setViewportSize] = useState<{ width: number; height: number }>({
    width: 440,
    height: 844,
  });
  const [editorCanvasView, setEditorCanvasView] = useState<'design' | 'flow' | 'ios' | 'android'>(() => {
    try {
      const saved = window.localStorage.getItem('editor_canvas_view_mode');
      if (saved === 'ios' || saved === 'android' || saved === 'design' || saved === 'flow') {
        return saved;
      }
      return 'design';
    } catch {
      return 'design';
    }
  });
  const [editorChromeColors, setEditorChromeColors] = useState<{
    topBg: string;
    bottomBg: string;
  }>({
    topBg: theme.canvasBg || '#FFFFFF',
    bottomBg: theme.canvasBg || '#FFFFFF',
  });
  const [editorScrolledPastHero, setEditorScrolledPastHero] = useState(false);
  const [activeDeviceFlowScreen, setActiveDeviceFlowScreen] = useState<FlowScreenId | null>(null);
  const [deviceFlowSubPageId, setDeviceFlowSubPageId] = useState<string | null>(null);
  const [replaySplashNonce, setReplaySplashNonce] = useState(0);
  const resolvedFlowConfig = useMemo(
    () => (project ? resolveProjectFlowConfig(project) : null),
    [project]
  );
  const [zoomMode, setZoomMode] = useState<'auto' | 'manual'>('auto');
  const [manualZoom, setManualZoom] = useState<number>(1);
  const [canvasAreaSize, setCanvasAreaSize] = useState<{ w: number; h: number }>({
    w: 720,
    h: 740,
  });
  const isFixedEditorPhone =
    viewportSize.width < 576 && (editorCanvasView === 'ios' || editorCanvasView === 'android');
  const isDesignFixedTopPhone = viewportSize.width < 576 && editorCanvasView === 'design';
  const isInnerScrollPhone = viewportSize.width < 576;
  const hideSelectionIndicators = isFixedEditorPhone;
  const editorIosOverlayInset =
    viewportSize.width < 576 && editorCanvasView === 'ios' ? 48 : 0;

  useEffect(() => {
    setEditorScrolledPastHero(false);
    if (editorCanvasView === 'design') {
      setActiveDeviceFlowScreen(null);
      setDeviceFlowSubPageId(null);
    }
  }, [editorCanvasView, activeSubPageId]);
  const autoFitZoom = (() => {
    const padX = 28;
    const padY = isFixedEditorPhone ? 20 : 28;
    const availW = Math.max(240, canvasAreaSize.w - padX);
    const availH = Math.max(280, canvasAreaSize.h - padY);
    if (isFixedEditorPhone) {
      const fit = Math.min(1, availW / viewportSize.width, availH / viewportSize.height);
      return Math.max(0.42, Math.min(1, Number(fit.toFixed(3))));
    }
    const fitW = Math.min(1, availW / viewportSize.width);
    return Math.max(0.5, Math.min(1, Number(fitW.toFixed(3))));
  })();
  const zoom = zoomMode === 'auto' ? autoFitZoom : manualZoom;
  const designPhoneHeight = Math.max(
    640,
    Math.floor((canvasAreaSize.h - 20) / Math.max(0.45, zoom))
  );
  const applyManualZoom = (next: number) => {
    const clamped = Math.max(0.45, Math.min(2.5, Number(next.toFixed(2))));
    setZoomMode('manual');
    setManualZoom(clamped);
  };
  const [measuredFrameHeight, setMeasuredFrameHeight] = useState<number>(844);
  const [dragOverRoot, setDragOverRoot] = useState(false);
  const lastCursorEmitRef = useRef<number>(0);
  const [dragState, setDragState] = useState<{
    draggedId: string | null;
    targetId: string | null;
    position: DropPosition | null;
    isHorizontal?: boolean;
  }>({ draggedId: null, targetId: null, position: null, isHorizontal: false });
  const [pointerBlockDrag, setPointerBlockDrag] = useState<{
    blockId: string;
    label: string;
    x: number;
    y: number;
  } | null>(null);
  const suppressNextBlockClickUntilRef = useRef<number>(0);
  const [activeItemIdByBlockId, setActiveItemIdByBlockId] = useState<Record<string, string>>({});
  const [freeChildDrag, setFreeChildDrag] = useState<{
    parentId: string;
    childId: string;
    x: number;
    y: number;
    snapX: number | null;
    snapY: number | null;
  } | null>(null);
  const [dragOverCardZone, setDragOverCardZone] = useState<{
    cardId: string;
    zone: 'body' | 'footer';
  } | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [openToggles, setOpenToggles] = useState<Record<string, boolean>>({});
  const [openSheets, setOpenSheets] = useState<Record<string, boolean>>({});
  const [openNavSheetId, setOpenNavSheetId] = useState<string | null>(null);
  const [activeCurvedNavId, setActiveCurvedNavId] = useState<string | null>(null);
  const [activeCategoryTabIds, setActiveCategoryTabIds] = useState<Record<string, string>>({});
  const [activeCanvasCategoryFilter, setActiveCanvasCategoryFilter] = useState<{
    tabBlockId: string;
    button: CategoryJumpItem;
  } | null>(null);
  const [fnbPreviewQtys, setFnbPreviewQtys] = useState<Record<string, number>>({});
  const editorTotalCartCount = useMemo(
    () =>
      Object.entries(fnbPreviewQtys).reduce(
        (sum, [k, v]) => (k.startsWith('mr_amt_') ? sum : sum + (Number(v) > 0 ? Number(v) : 0)),
        0
      ),
    [fnbPreviewQtys]
  );
  const [activeConsultView, setActiveConsultView] = useState<
    null | { mode: 'consult'; block: BuilderBlock | null } | { mode: 'combined' }
  >(null);
  const [rowActiveDots, setRowActiveDots] = useState<Record<string, number>>({});
  const [hoveredBlockId, setHoveredBlockId] = useState<string | null>(null);
  const [isZoomMenuOpen, setIsZoomMenuOpen] = useState(false);
  const zoomMenuRef = useRef<HTMLDivElement>(null);
  const rowTrackRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const zoomStageRef = useRef<HTMLDivElement>(null);
  const canvasFrameRef = useRef<HTMLDivElement>(null);
  const canvasRootRef = useRef<HTMLDivElement>(null);
  const floatingBarRef = useRef<HTMLDivElement>(null);
  const [floatingBarWidth, setFloatingBarWidth] = useState<number>(280);
  const [selectedOverlayRect, setSelectedOverlayRect] = useState<{
    top: number;
    left: number;
    width: number;
    height: number;
    stageWidth: number;
  } | null>(null);
  const [hoveredOverlayRect, setHoveredOverlayRect] = useState<{
    top: number;
    left: number;
    width: number;
    height: number;
    stageWidth: number;
  } | null>(null);

  const findBlockByIdInCanvas = (
    list: BuilderBlock[] | undefined,
    targetId: string
  ): BuilderBlock | null => {
    if (!Array.isArray(list) || !targetId) return null;
    for (const item of list) {
      if (item.id === targetId) return item;
      const inChildren = findBlockByIdInCanvas(item.children, targetId);
      if (inChildren) return inChildren;
      const inTop = findBlockByIdInCanvas(item.content?.topSlotBlocks, targetId);
      if (inTop) return inTop;
      const inSheet = findBlockByIdInCanvas(item.content?.actionSheetBlocks, targetId);
      if (inSheet) return inSheet;
      const inFooter = findBlockByIdInCanvas(item.content?.cardFooterBlocks, targetId);
      if (inFooter) return inFooter;
      const rec = item.content as Record<string, unknown> | undefined;
      if (rec) {
        for (const key of MULTI_ITEM_CONTENT_KEYS) {
          const arr = rec[key];
          if (!Array.isArray(arr)) continue;
          for (const entry of arr as { extraBlocks?: BuilderBlock[] }[]) {
            const inExtra = findBlockByIdInCanvas(entry?.extraBlocks, targetId);
            if (inExtra) return inExtra;
          }
        }
      }
    }
    return null;
  };

  const navSheetAllChildren = bottomNavbar.items.flatMap((it) => it.children ?? []);
  const selectedBlockObj = selectedId
    ? findBlockByIdInCanvas(blocks, selectedId) ??
      findBlockByIdInCanvas(navSheetAllChildren, selectedId)
    : null;
  const hoveredBlockObj =
    hoveredBlockId && hoveredBlockId !== selectedId
      ? findBlockByIdInCanvas(blocks, hoveredBlockId) ??
        findBlockByIdInCanvas(navSheetAllChildren, hoveredBlockId)
      : null;

  useEffect(() => {
    if (!isZoomMenuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (zoomMenuRef.current && !zoomMenuRef.current.contains(e.target as Node)) {
        setIsZoomMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsZoomMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isZoomMenuOpen]);

  // Measure available canvas container so Auto zoom fits the entire phone cleanly inside the browser
  useEffect(() => {
    const el = scrollAreaRef.current;
    if (!el) return;
    const syncSize = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w > 0 && h > 0) {
        setCanvasAreaSize((prev) =>
          Math.abs(prev.w - w) < 2 && Math.abs(prev.h - h) < 2 ? prev : { w, h }
        );
      }
    };
    syncSize();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(syncSize);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', syncSize);
    return () => window.removeEventListener('resize', syncSize);
  }, []);

  useEffect(() => {
    if (!selectedId || canvasScrollNonce <= 0) return;
    const isFixedMode = viewportSize.width < 576;
    const container =
      isFixedMode && canvasRootRef.current ? canvasRootRef.current : scrollAreaRef.current;
    if (!container) return;
    const nodes = container.querySelectorAll<HTMLElement>('[data-block-id]');
    let targetEl: HTMLElement | null = null;
    for (let i = 0; i < nodes.length; i += 1) {
      if (nodes[i].getAttribute('data-block-id') === selectedId) {
        targetEl = nodes[i];
        break;
      }
    }
    if (!targetEl) return;
    const cRect = container.getBoundingClientRect();
    const tRect = targetEl.getBoundingClientRect();
    const isVisibleInView = tRect.top >= cRect.top + 12 && tRect.bottom <= cRect.bottom - 12;
    if (!isVisibleInView) {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
    }
  }, [selectedId, canvasScrollNonce, editorCanvasView, viewportSize.width]);

  useEffect(() => {
    const el = canvasFrameRef.current;
    if (!el) return;
    const syncHeight = () => {
      const nextH = Math.max(640, el.offsetHeight || viewportSize.height);
      setMeasuredFrameHeight(nextH);
    };
    syncHeight();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(syncHeight);
      ro.observe(el);
      return () => ro.disconnect();
    }
  }, [blocks, viewportSize.height, bottomNavbar.enabled, editorCanvasView]);

  // Sync Mode Editor native phone top & bottom chrome colors dynamically to active canvas design
  useEffect(() => {
    if (editorCanvasView === 'design' || editorCanvasView === 'flow') return;
    let cancelled = false;
    const fallbackTop = theme.canvasBg || '#FFFFFF';
    const navMetrics = resolveNavbarMetrics(bottomNavbar);
    const hasDockedNavbar =
      bottomNavbar.enabled &&
      bottomNavbar.items.some((it) => it.enabled !== false) &&
      !navMetrics.floating &&
      navMetrics.borderRadius === 0;
    const resolvedBottom =
      hasDockedNavbar && bottomNavbar.barBg ? bottomNavbar.barBg : theme.canvasBg || '#FFFFFF';

    const firstVisibleBlock =
      blocks.find(
        (b) =>
          b.style?.visibility !== 'hidden' &&
          !(b.type === 'hero_profile' && b.content.heroVariant === 'brand_bar' && b.content.heroBarRole === 'secondary')
      ) ?? null;
    const topPad = advanceOptions.pageTopPadding ?? (firstVisibleBlock?.style.fullBleed ? 0 : 12);
    const configTopHex = resolveTopSurfaceHexFromBlockConfig(firstVisibleBlock, topPad);

    if (configTopHex) {
      setEditorChromeColors((prev) =>
        prev.topBg === configTopHex && prev.bottomBg === resolvedBottom
          ? prev
          : { topBg: configTopHex, bottomBg: resolvedBottom }
      );
    }

    const detectFromDom = () => {
      if (cancelled) return;
      const root = canvasRootRef.current;
      let detectedTop: string | null = configTopHex;
      let topPhotoSrc: string | null = null;

      if (root) {
        const rootRect = root.getBoundingClientRect();
        if (!detectedTop && topPad <= 10) {
          // Check if a hero/banner image touches the top edge of the canvas
          const imgs = Array.from(root.querySelectorAll<HTMLImageElement>('img')).filter((img) => {
            const r = img.getBoundingClientRect();
            return (
              r.width >= rootRect.width * 0.55 &&
              r.height >= 48 &&
              r.top - rootRect.top <= 24
            );
          });
          if (imgs.length > 0 && (imgs[0].currentSrc || imgs[0].src)) {
            topPhotoSrc = imgs[0].currentSrc || imgs[0].src;
          }
        }

        if (!detectedTop && !topPhotoSrc) {
          detectedTop = deepScanTopEdgeColor(root, 7);
        }
      }

      const immediateTop = detectedTop || fallbackTop;
      setEditorChromeColors((prev) =>
        prev.topBg === immediateTop && prev.bottomBg === resolvedBottom
          ? prev
          : { topBg: immediateTop, bottomBg: resolvedBottom }
      );

      if (topPhotoSrc) {
        void sampleTopEdgePhotoColor(topPhotoSrc).then((sampledHex) => {
          if (cancelled || !sampledHex) return;
          setEditorChromeColors((prev) =>
            prev.topBg === sampledHex && prev.bottomBg === resolvedBottom
              ? prev
              : { topBg: sampledHex, bottomBg: resolvedBottom }
          );
        });
      }
    };

    const rafId = window.requestAnimationFrame(detectFromDom);
    const lateTimer = window.setTimeout(detectFromDom, 140);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(lateTimer);
    };
  }, [
    blocks,
    theme.canvasBg,
    bottomNavbar,
    activeSubPageId,
    advanceOptions.pageTopPadding,
    editorCanvasView,
  ]);

  // Sinkronkan highlight visual [data-canvas-sublayer-active="true"] pada kanvas untuk sub-layer aktif
  useEffect(() => {
    const root = canvasRootRef.current;
    if (!root) return;
    root.querySelectorAll<HTMLElement>('[data-canvas-sublayer-active="true"]').forEach((el) => {
      el.removeAttribute('data-canvas-sublayer-active');
    });
    if (hideSelectionIndicators || !selectedId || !selectedSubLayerId) return;
    const blockNodes = root.querySelectorAll<HTMLElement>('[data-block-id]');
    let ownerBlockEl: HTMLElement | null = null;
    for (let i = 0; i < blockNodes.length; i += 1) {
      if (blockNodes[i].getAttribute('data-block-id') === selectedId) {
        ownerBlockEl = blockNodes[i];
        break;
      }
    }
    if (!ownerBlockEl) return;
    const subNodes = ownerBlockEl.querySelectorAll<HTMLElement>('[data-canvas-sublayer]');
    for (let i = 0; i < subNodes.length; i += 1) {
      const node = subNodes[i];
      if (
        node.getAttribute('data-canvas-sublayer') === selectedSubLayerId &&
        node.closest('[data-block-id]') === ownerBlockEl
      ) {
        node.setAttribute('data-canvas-sublayer-active', 'true');
      }
    }
  }, [selectedId, selectedSubLayerId, blocks, interactionMode, hideSelectionIndicators]);

  // Ukur posisi objek terpilih & hovered relatif terhadap stage zoom agar floating bar selalu berada di atasnya tanpa menutupi objek/shadow/outline
  useEffect(() => {
    const findBlockDomEl = (targetId: string | null): HTMLElement | null => {
      if (!targetId) return null;
      const scope = canvasFrameRef.current;
      if (!scope) return null;
      const nodes = scope.querySelectorAll<HTMLElement>('[data-block-id]');
      for (let i = 0; i < nodes.length; i += 1) {
        if (nodes[i].getAttribute('data-block-id') === targetId) {
          return nodes[i];
        }
      }
      return null;
    };

    const measure = () => {
      const stageEl = zoomStageRef.current;
      if (!stageEl) {
        setSelectedOverlayRect(null);
        setHoveredOverlayRect(null);
        return;
      }
      const stageRect = stageEl.getBoundingClientRect();
      const isFixedScroll = viewportSize.width < 576;
      const clipRect =
        isFixedScroll && canvasRootRef.current
          ? canvasRootRef.current.getBoundingClientRect()
          : null;

      const selEl = findBlockDomEl(selectedId);
      if (selEl) {
        const r = selEl.getBoundingClientRect();
        const isOutOfClip = clipRect && (r.bottom < clipRect.top + 8 || r.top > clipRect.bottom - 8);
        if (isOutOfClip) {
          setSelectedOverlayRect(null);
        } else {
          const clampedVisTop = clipRect ? Math.max(r.top, clipRect.top) : r.top;
          setSelectedOverlayRect({
            top: clampedVisTop - stageRect.top,
            left: r.left - stageRect.left,
            width: r.width,
            height: r.height,
            stageWidth: stageRect.width,
          });
        }
      } else {
        setSelectedOverlayRect(null);
      }

      const hovEl =
        hoveredBlockId && hoveredBlockId !== selectedId
          ? findBlockDomEl(hoveredBlockId)
          : null;
      if (hovEl) {
        const r = hovEl.getBoundingClientRect();
        const isOutOfClip = clipRect && (r.bottom < clipRect.top + 8 || r.top > clipRect.bottom - 8);
        if (isOutOfClip) {
          setHoveredOverlayRect(null);
        } else {
          const clampedVisTop = clipRect ? Math.max(r.top, clipRect.top) : r.top;
          setHoveredOverlayRect({
            top: clampedVisTop - stageRect.top,
            left: r.left - stageRect.left,
            width: r.width,
            height: r.height,
            stageWidth: stageRect.width,
          });
        }
      } else {
        setHoveredOverlayRect(null);
      }
    };

    const rafId = window.requestAnimationFrame(measure);
    const frameEl = canvasFrameRef.current;
    const selEl = findBlockDomEl(selectedId);
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => measure())
        : null;
    if (ro && frameEl) ro.observe(frameEl);
    if (ro && selEl) ro.observe(selEl);

    const handleScrollCapture = () => measure();
    frameEl?.addEventListener('scroll', handleScrollCapture, true);
    window.addEventListener('resize', measure);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      frameEl?.removeEventListener('scroll', handleScrollCapture, true);
      window.removeEventListener('resize', measure);
    };
  }, [
    selectedId,
    hoveredBlockId,
    blocks,
    zoom,
    viewportSize.width,
    viewportSize.height,
    measuredFrameHeight,
    activeSubPageId,
    openNavSheetId,
    openToggles,
    openSheets,
    bottomNavbar,
    selectedSubLayerLabel,
    editorCanvasView,
  ]);

  useEffect(() => {
    const barEl = floatingBarRef.current;
    if (!barEl) return;
    const syncBarWidth = () => {
      const w = barEl.offsetWidth;
      if (w > 0) setFloatingBarWidth(w);
    };
    syncBarWidth();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(syncBarWidth);
      ro.observe(barEl);
      return () => ro.disconnect();
    }
  }, [selectedId, selectedSubLayerLabel, blocks, interactionMode]);

  useEffect(() => {
    setActiveCanvasCategoryFilter(null);
  }, [activeSubPageId]);

  const pulseHighlightElement = (el: HTMLElement) => {
    const prevOutline = el.style.outline;
    const prevOffset = el.style.outlineOffset;
    el.style.outline = `2px solid ${theme.accentColor || '#EA580C'}`;
    el.style.outlineOffset = '4px';
    window.setTimeout(() => {
      el.style.outline = prevOutline;
      el.style.outlineOffset = prevOffset;
    }, 1100);
  };

  const jumpToCategoryTargetInCanvas = (catItem: CategoryJumpItem) => {
    if (!canvasRootRef.current) return;
    const hit = findCategoryJumpTarget(blocks, catItem);
    if (hit) {
      const byId = canvasRootRef.current.querySelector<HTMLElement>(
        `[data-block-id="${CSS.escape(hit.blockId)}"]`
      );
      if (byId) {
        byId.scrollIntoView({ behavior: 'smooth', block: 'center' });
        pulseHighlightElement(byId);
        return;
      }
    }
    const query = (catItem.targetTitle || catItem.label || '').trim().toLowerCase();
    if (!query) return;
    const candidates = Array.from(
      canvasRootRef.current.querySelectorAll<HTMLElement>('[data-jump-title]')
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
      pulseHighlightElement(partial);
    }
  };

  const handleCategoryTabSelectInCanvas = (
    tabBlock: BuilderBlock,
    catItem: CategoryJumpItem
  ) => {
    const actionMode = tabBlock.content.categoryActionMode ?? 'filter';
    if (actionMode === 'filter') {
      const isSameActive =
        activeCanvasCategoryFilter?.tabBlockId === tabBlock.id &&
        activeCanvasCategoryFilter.button.id === catItem.id;
      if (isShowAllCategoryButton(catItem)) {
        setActiveCanvasCategoryFilter(null);
        setActiveCategoryTabIds((prev) => ({ ...prev, [tabBlock.id]: catItem.id }));
      } else if (isSameActive) {
        setActiveCanvasCategoryFilter(null);
        setActiveCategoryTabIds((prev) => ({ ...prev, [tabBlock.id]: '' }));
      } else {
        setActiveCanvasCategoryFilter({ tabBlockId: tabBlock.id, button: catItem });
        setActiveCategoryTabIds((prev) => ({ ...prev, [tabBlock.id]: catItem.id }));
      }
      return;
    }

    setActiveCanvasCategoryFilter(null);
    setActiveCategoryTabIds((prev) => ({ ...prev, [tabBlock.id]: catItem.id }));
    jumpToCategoryTargetInCanvas(catItem);
  };

  const handleNavbarCategorySelectInCanvas = (item: (typeof bottomNavbar.items)[number]) => {
    const navCatItem: CategoryJumpItem = {
      id: item.id,
      label: item.label || 'Kategori',
      targetTitle: item.categoryTargetTitle?.trim() || item.label || '',
      targetIds: item.categoryTargetIds,
      isShowAll: Boolean(item.categoryShowAll),
    };
    const catMode = item.categoryMode === 'jump' ? 'jump' : 'filter';
    if (catMode === 'filter') {
      const isSameActive =
        activeCanvasCategoryFilter?.tabBlockId === '__bottom_navbar__' &&
        activeCanvasCategoryFilter.button.id === item.id;
      if (isShowAllCategoryButton(navCatItem) || isSameActive) {
        setActiveCanvasCategoryFilter(null);
      } else {
        setActiveCanvasCategoryFilter({ tabBlockId: '__bottom_navbar__', button: navCatItem });
      }
      return;
    }
    setActiveCanvasCategoryFilter(null);
    jumpToCategoryTargetInCanvas(navCatItem);
  };

  const hasDescendantId = (node: BuilderBlock, targetId: string): boolean => {
    if (node.children?.some((ch) => ch.id === targetId || hasDescendantId(ch, targetId))) {
      return true;
    }
    if (
      node.content?.cardFooterBlocks?.some(
        (ch) => ch.id === targetId || hasDescendantId(ch, targetId)
      )
    ) {
      return true;
    }
    if (
      node.content?.actionSheetBlocks?.some(
        (ch) => ch.id === targetId || hasDescendantId(ch, targetId)
      )
    ) {
      return true;
    }
    return false;
  };

  const navIdWithSelectedChild = (() => {
    if (!selectedId) return null;
    for (const navItem of bottomNavbar.items) {
      if (navItem.children.some((ch) => ch.id === selectedId || hasDescendantId(ch, selectedId))) {
        return navItem.id;
      }
    }
    return null;
  })();

  const activeEditorNavSheetId =
    navIdWithSelectedChild ??
    (inspectorMode === 'navbar' || selectedId === null ? openNavSheetId : null);
  const enabledNavItems = bottomNavbar.items.filter((it) => it.enabled !== false);
  const activeEditorNavItem = bottomNavbar.enabled
    ? enabledNavItems.find((it) => it.id === activeEditorNavSheetId && it.action === 'sheet') ?? null
    : null;

  const frameWidth = viewportSize.width;
  const frameHeight = viewportSize.height;
  const activeBreakpoint = resolveViewportBreakpoint(frameWidth);
  const isWideViewport = frameWidth >= 576;

  useEffect(() => {
    if (!viewportBreakpoint) return;
    if (resolveViewportBreakpoint(viewportSize.width) === viewportBreakpoint) return;
    setViewportSize({
      width: VIEWPORT_PRESET_WIDTHS[viewportBreakpoint],
      height: VIEWPORT_PRESET_HEIGHTS[viewportBreakpoint],
    });
  }, [viewportBreakpoint]);

  const handleSelectPresetWidth = (mode: ViewportBreakpoint) => {
    setViewportSize({
      width: VIEWPORT_PRESET_WIDTHS[mode],
      height: VIEWPORT_PRESET_HEIGHTS[mode],
    });
    onViewportBreakpointChange?.(mode);
  };

  const handleStartResizeResponsive = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startW = viewportSize.width;
    const startH = viewportSize.height;
    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - startX) / zoom;
      const nextW = clampDimension(startW + dx * 2, 320, 1280);
      setViewportSize({ width: nextW, height: startH });
      onViewportBreakpointChange?.(resolveViewportBreakpoint(nextW));
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const startFreeChildPointerDrag = (
    parentId: string,
    child: BuilderBlock,
    e: React.PointerEvent<HTMLElement>
  ) => {
    if (!onUpdateBlock) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const parentEl = (e.currentTarget.closest(`[data-block-id="${parentId}"]`) as HTMLElement | null);
    if (!parentEl) return;
    e.stopPropagation();

    const targetRect = e.currentTarget.getBoundingClientRect();
    const startX = e.clientX;
    const startY = e.clientY;
    const offsetX = e.clientX - (targetRect.left + targetRect.width / 2);
    const offsetY = e.clientY - (targetRect.top + targetRect.height / 2);
    let started = false;
    let latest: { x: number; y: number } | null = null;

    const onMove = (ev: PointerEvent) => {
      if (!started && Math.hypot(ev.clientX - startX, ev.clientY - startY) < 5) return;
      started = true;
      const parentRect = parentEl.getBoundingClientRect();
      const rawX = ((ev.clientX - offsetX - parentRect.left) / Math.max(1, parentRect.width)) * 100;
      const rawY = ((ev.clientY - offsetY - parentRect.top) / Math.max(1, parentRect.height)) * 100;
      const snapped = computeSnapPercentage(rawX, rawY);
      latest = { x: snapped.x, y: snapped.y };
      setFreeChildDrag({
        parentId,
        childId: child.id,
        x: snapped.x,
        y: snapped.y,
        snapX: snapped.snappedX,
        snapY: snapped.snappedY,
      });
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      setFreeChildDrag(null);
      if (started && latest) {
        const finalPos = latest;
        onUpdateBlock(child.id, (prev) => ({
          ...prev,
          content: {
            ...prev.content,
            freePosition: {
              enabled: true,
              x: finalPos.x,
              y: finalPos.y,
              zIndex: Math.max(28, prev.content.freePosition?.zIndex ?? 30),
            },
          },
        }));
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  /**
   * 350ms Long-Press Pointer Drag untuk semua blok di Kanvas:
   * - Klik cepat (< 350ms) → langsung memilih blok / sub-layer & buka Inspektor.
   * - Tahan ≥ 350ms (gerak < 8px) → aktifkan seret blok (mendukung mouse & sentuh).
   * - Gerak > 8px sebelum 350ms → batal timer agar scroll & swipe slider tetap mulus.
   */
  const startBlockLongPressDrag = (
    block: BuilderBlock,
    isLocked: boolean,
    e: React.PointerEvent<HTMLElement>
  ) => {
    if (isLocked) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (isInteractiveDragTarget(e.target)) return;
    const targetEl = e.target as HTMLElement | null;
    if (
      targetEl?.closest('[data-sub-draggable="true"]') ||
      targetEl?.closest('[data-free-child-id]')
    ) {
      return;
    }
    e.stopPropagation();

    const startX = e.clientX;
    const startY = e.clientY;
    const dragLabel = block.label?.trim() || BLOCK_TYPE_NAMES[block.type] || 'Blok';
    let armed = false;
    let latestTarget: { id: string; pos: DropPosition; isHorizontal: boolean } | null = null;
    let latestOverRoot = false;

    const holdTimer = window.setTimeout(() => {
      armed = true;
      setPointerBlockDrag({
        blockId: block.id,
        label: dragLabel,
        x: startX,
        y: startY,
      });
      setDragState({
        draggedId: block.id,
        targetId: null,
        position: null,
        isHorizontal: false,
      });
    }, LONG_PRESS_DRAG_MS);

    const onMove = (ev: PointerEvent) => {
      if (!armed) {
        if (Math.hypot(ev.clientX - startX, ev.clientY - startY) > LONG_PRESS_MOVE_TOLERANCE_PX) {
          window.clearTimeout(holdTimer);
          cleanup();
        }
        return;
      }

      autoScrollEdgeContainer(scrollAreaRef.current, ev.clientY);
      setPointerBlockDrag({
        blockId: block.id,
        label: dragLabel,
        x: ev.clientX,
        y: ev.clientY,
      });

      const hits = document.elementsFromPoint(ev.clientX, ev.clientY);
      let hitRoot = false;
      let hitBlockEl: HTMLElement | null = null;
      let hitBlockId: string | null = null;

      for (const el of hits) {
        if (el.closest('[data-canvas-root-drop="1"]')) {
          hitRoot = true;
          break;
        }
        const bEl = el.closest<HTMLElement>('[data-block-id]');
        if (bEl) {
          const cid = bEl.getAttribute('data-block-id');
          if (cid && cid !== block.id && !isTargetInsideDragged(blocks, block.id, cid)) {
            hitBlockEl = bEl;
            hitBlockId = cid;
            break;
          }
        }
      }

      if (hitRoot) {
        latestOverRoot = true;
        latestTarget = null;
        setDragOverRoot(true);
        setDragState({ draggedId: block.id, targetId: null, position: null, isHorizontal: false });
        return;
      }

      latestOverRoot = false;
      setDragOverRoot(false);

      if (hitBlockEl && hitBlockId) {
        const targetObj = findBlockByIdInCanvas(blocks, hitBlockId);
        const isHoriz = hitBlockEl.getAttribute('data-parent-horizontal') === '1';
        const allowDualZones = targetObj ? !isContainerBlockType(targetObj.type) : false;
        const pos = computeSmartDropPosition(
          hitBlockEl.getBoundingClientRect(),
          ev.clientX,
          ev.clientY,
          {
            isHorizontalParent: isHoriz,
            allowInside: true,
            allowDualZones,
            insideRatio: targetObj?.type === 'fnb_catalog' ? 0.14 : allowDualZones ? 0.18 : 0.24,
          }
        );
        latestTarget = { id: hitBlockId, pos, isHorizontal: isHoriz };
        setDragState((prev) =>
          prev.draggedId === block.id &&
          prev.targetId === hitBlockId &&
          prev.position === pos &&
          prev.isHorizontal === isHoriz
            ? prev
            : { draggedId: block.id, targetId: hitBlockId, position: pos, isHorizontal: isHoriz }
        );
      } else {
        latestTarget = null;
        setDragState((prev) =>
          prev.targetId === null ? prev : { draggedId: block.id, targetId: null, position: null, isHorizontal: false }
        );
      }
    };

    const cleanup = () => {
      window.clearTimeout(holdTimer);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    const onUp = () => {
      cleanup();
      if (!armed) return;
      suppressNextBlockClickUntilRef.current = Date.now() + 280;
      setPointerBlockDrag(null);
      setDragState({ draggedId: null, targetId: null, position: null, isHorizontal: false });
      setDragOverRoot(false);

      if (latestOverRoot) {
        if (onMoveBlockToRoot) {
          onMoveBlockToRoot(block.id);
        } else if (blocks.length > 0) {
          const lastId = blocks[blocks.length - 1].id;
          if (block.id !== lastId) onReorderBlock(block.id, lastId, 'after');
        }
        return;
      }

      if (latestTarget) {
        const { id: targetId, pos } = latestTarget;
        if (pos === 'inside_top' && onMoveBlockToZone) {
          onMoveBlockToZone(block.id, targetId, 'top', null);
        } else if (pos === 'inside_item' && onMoveBlockToZone) {
          const targetObj = findBlockByIdInCanvas(blocks, targetId);
          const firstItemId = targetObj ? getBlockPrimaryItems(targetObj)[0]?.id ?? null : null;
          const resolvedItemId = activeItemIdByBlockId[targetId] ?? firstItemId;
          onMoveBlockToZone(block.id, targetId, 'item', resolvedItemId);
        } else {
          const normalizedPos: 'before' | 'after' | 'inside' =
            pos === 'before' || pos === 'after' ? pos : 'inside';
          onReorderBlock(block.id, targetId, normalizedPos);
        }
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const renderBlockContent = (
    block: BuilderBlock,
    depth = 0,
    inheritedTextColor?: string,
    isHorizontalParent = false,
    inMergedContainerCard = false,
    extraTopInsetPx = 0
  ) => {
    const s = resolveEffectiveBlockStyle(block.style, activeBreakpoint);
    const isSelected = block.id === selectedId;
    const isEmptyText = block.type === 'text' && !(block.content.text ?? '').trim();
    const isCircleImage = block.type === 'image' && block.content.imageShape === 'circle';
    const resolvedTextColor = resolveBlockTextColor(s, theme, inheritedTextColor);
    const nextInheritedTextColor =
      s.useThemeTextColor === false
        ? s.textColor
        : s.useThemeTextColor === undefined &&
          s.textColor &&
          s.textColor.trim().toLowerCase() !== theme.textColor.trim().toLowerCase()
        ? s.textColor
        : inheritedTextColor;
    const padX = s.paddingX ?? s.padding;
    const padTop = s.paddingTop ?? s.padding;
    const padBottom = s.paddingBottom ?? s.padding;
    const padLeft = s.paddingLeft ?? padX;
    const padRight = s.paddingRight ?? padX;
    const marginTop = s.marginTop ?? 0;
    const isHeroBanner = block.type === 'hero_profile' && (block.content.heroVariant ?? 'compact') === 'banner';
    const isHeroBrandBar = block.type === 'hero_profile' && block.content.heroVariant === 'brand_bar';
    const isHeroCompact = block.type === 'hero_profile' && !isHeroBanner;
    const outerTopInsetAdd =
      extraTopInsetPx > 0 && !isHeroBanner && !isHeroBrandBar && block.type !== 'image'
        ? extraTopInsetPx
        : 0;
    const bgProps =
      isEmptyText || isCircleImage || isHeroBanner
        ? { backgroundColor: 'transparent' }
        : resolveBackgroundInlineProps(s);
    const resolvedFontFamily =
      resolveCssFontFamily(s.fontFamily) || resolveCssFontFamily(theme.fontFamily);
    const resolvedRadius = isHeroCompact
      ? `${block.content.heroCardRadius ?? s.borderRadius}px`
      : isHeroBanner
      ? '0px'
      : s.shapePreset === 'circle' || s.shapePreset === 'pill'
      ? '9999px'
      : s.shapePreset === 'square'
      ? '0px'
      : `${s.borderRadius}px`;
    const sectionDStyle = buildSectionDReactStyle(s);
    const hasPopoutOverflow = blockHasPopoutVisual(block);
    const inlineStyle: React.CSSProperties = {
      ...sectionDStyle,
      width: `${s.widthPercent}%`,
      minHeight: isEmptyText || isCircleImage ? '0px' : `${s.minHeight}px`,
      maxHeight: !isEmptyText && !isCircleImage && s.maxHeight && s.maxHeight > 0 ? `${s.maxHeight}px` : sectionDStyle.maxHeight,
      overflow:
        hasPopoutOverflow
          ? 'visible'
          : !isEmptyText && !isCircleImage && s.maxHeight && s.maxHeight > 0
          ? 'hidden'
          : sectionDStyle.overflow,
      borderRadius: resolvedRadius,
      padding: isEmptyText
        ? isSelected
          ? '6px 8px'
          : '0px'
        : isHeroBanner
        ? '0px'
        : `${padTop + outerTopInsetAdd}px ${padRight}px ${padBottom}px ${padLeft}px`,
      marginTop: isEmptyText ? '0px' : `${marginTop}px`,
      marginBottom: isEmptyText ? (isSelected ? '4px' : '0px') : `${s.marginBottom}px`,
      textAlign: s.align,
      ...bgProps,
      ...(sectionDStyle.backgroundImage
        ? {
            backgroundImage: sectionDStyle.backgroundImage,
            backgroundPosition: sectionDStyle.backgroundPosition,
            backgroundSize: sectionDStyle.backgroundSize,
            backgroundRepeat: sectionDStyle.backgroundRepeat,
          }
        : {}),
      color: resolvedTextColor,
      fontFamily: resolvedFontFamily,
      fontSize: s.fontSize ? `${s.fontSize}px` : undefined,
      fontWeight: s.fontWeightCss ? Number(s.fontWeightCss) : undefined,
      lineHeight: s.lineHeight ? String(s.lineHeight) : undefined,
      letterSpacing: s.letterSpacing ? `${s.letterSpacing}px` : undefined,
      borderWidth: isEmptyText || isCircleImage || isHeroBanner ? '0px' : `${s.borderWidth}px`,
      borderStyle:
        !isEmptyText && !isCircleImage && !isHeroBanner && s.borderWidth > 0
          ? s.borderStyle || 'solid'
          : 'none',
      borderColor: s.borderColor,
      boxShadow:
        isEmptyText || isCircleImage || isHeroBanner
          ? 'none'
          : shadowToCss(s.shadow, s.shadowColor, s.shadowSize),
      backdropFilter:
        !isEmptyText && !isCircleImage && s.blur > 0 ? `blur(${s.blur}px)` : undefined,
      WebkitBackdropFilter:
        !isEmptyText && !isCircleImage && s.blur > 0 ? `blur(${s.blur}px)` : undefined,
      boxSizing: 'border-box',
      marginLeft: 'auto',
      marginRight: 'auto',
    };

    const isDraggingThis = dragState.draggedId === block.id;
    const isDropTarget = dragState.targetId === block.id;
    const remoteEditors = Array.from(
      new Map((remotePeersByBlock[block.id] ?? []).map((p) => [p.userId, p])).values()
    );
    const primaryRemoteEditor = remoteEditors[0] ?? null;
    const topLevelPadClass =
      depth === 0
        ? s.fullBleed
          ? 'w-[calc(100%+2px)] -mx-px px-0'
          : 'w-full px-4'
        : '';

    const handleBlockDrop = (
      e: React.DragEvent,
      targetId: string,
      pos: DropPosition
    ) => {
      e.preventDefault();
      e.stopPropagation();

      const payload = readUnifiedDragPayload(e.dataTransfer);
      const existingId = payload.existingBlockId;
      const targetObj = findBlockByIdInCanvas(blocks, targetId);
      const firstPrimaryItemId = targetObj ? getBlockPrimaryItems(targetObj)[0]?.id ?? null : null;
      const resolvedItemId = activeItemIdByBlockId[targetId] ?? firstPrimaryItemId;

      if (pos === 'inside_top' || pos === 'inside_item') {
        const zone: 'top' | 'item' = pos === 'inside_top' ? 'top' : 'item';
        const targetItemId = zone === 'item' ? resolvedItemId : null;
        if (
          existingId &&
          existingId !== targetId &&
          !isTargetInsideDragged(blocks, existingId, targetId) &&
          onMoveBlockToZone
        ) {
          onMoveBlockToZone(existingId, targetId, zone, targetItemId);
        } else if (payload.newBlockType && onAddBlockToZone) {
          onAddBlockToZone(
            targetId,
            zone,
            targetItemId,
            payload.newBlockType,
            isToolBlockPreset(payload.blockPreset) ? payload.blockPreset : undefined
          );
        } else if (payload.sectionId && onDropSectionToZone) {
          onDropSectionToZone(payload.sectionId, targetId, zone, targetItemId);
        } else if (payload.itemTemplateId && onDropItemTemplateToZone) {
          onDropItemTemplateToZone(payload.itemTemplateId, targetId, zone, targetItemId);
        }
        clearActiveDragSession();
        setDragState({ draggedId: null, targetId: null, position: null, isHorizontal: false });
        setDragOverRoot(false);
        return;
      }

      if (existingId && existingId !== targetId && !isTargetInsideDragged(blocks, existingId, targetId)) {
        onReorderBlock(existingId, targetId, pos);
      } else if (payload.newBlockType) {
        onDropNewBlock(
          payload.newBlockType,
          targetId,
          pos,
          isToolBlockPreset(payload.blockPreset) ? payload.blockPreset : undefined
        );
      } else if (payload.sectionId) {
        onDropSection(payload.sectionId, targetId, pos);
      } else if (payload.itemTemplateId) {
        onDropItemTemplate?.(payload.itemTemplateId, targetId, pos);
      }

      clearActiveDragSession();
      setDragState({ draggedId: null, targetId: null, position: null, isHorizontal: false });
      setDragOverRoot(false);
    };

    const isDimmedByCategoryFilter = Boolean(
      activeCanvasCategoryFilter &&
        depth === 0 &&
        !isStructuralCategoryBlock(block) &&
        !matchesCategoryFilter(block, activeCanvasCategoryFilter.button)
    );
    const jumpSearchText = extractBlockSearchText(block);
    const isStickyCategoryHeader =
      depth === 0 &&
      block.type === 'category_tabs' &&
      Boolean(block.content.categoryStickyHeader);
    const stickyTopOffset =
      Math.max(0, Math.min(120, block.content.categoryStickyTopOffset ?? 0)) +
      editorIosOverlayInset;
    const stickyHeaderBg =
      block.content.categoryStickyBg?.trim() ||
      (s.backgroundColor && s.backgroundColor !== 'transparent'
        ? s.backgroundColor
        : theme.cardBg || '#FFFFFF');

    const hasUnifiedSectionHeader = hasBlockSectionHeader(block);
    const standardFooterTools = getStandardFooterTools(block);
    const hasUnifiedCardChrome = hasUnifiedBlockCardChrome(block);
    const isMergedStandalone = hasUnifiedCardChrome && isInnerCardBgMerged(block);
    const containerMergeInfo =
      block.type === 'container' && !inMergedContainerCard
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
      containerMergeInfo.merged &&
      Boolean(containerMergeInfo.primaryChild) &&
      Boolean(containerMergeInfo.directChild);
    const isPassthroughMergedWrapper =
      block.type === 'container' &&
      !inMergedContainerCard &&
      !isContainerMerged &&
      isMergedCardPassthroughWrapper(block);
    const isIntermediateMergedContainerWrapper =
      inMergedContainerCard &&
      block.type === 'container' &&
      (block.children ?? []).length === 1 &&
      !(block.children ?? []).some(isSectionHeaderRowBlock) &&
      Boolean(findPrimaryMergedCardMatch(block));
    const isMergedLeafContainerCard =
      inMergedContainerCard && block.type === 'container' && !isIntermediateMergedContainerWrapper;
    const containerMergedSurface =
      isContainerMerged && containerMergeInfo.primaryChild
        ? resolveCardSurfaceStyle(containerMergeInfo.primaryChild, theme, {
            activeItemId: activeItemIdByBlockId[containerMergeInfo.primaryChild.id],
            fallbackTextColor: resolvedTextColor,
            outerContainer: block,
          })
        : null;
    const standaloneMergedSurface = isMergedStandalone
      ? resolveCardSurfaceStyle(block, theme, {
          resolvedInlineBg:
            typeof inlineStyle.backgroundColor === 'string'
              ? inlineStyle.backgroundColor
              : undefined,
          activeItemId: activeItemIdByBlockId[block.id],
          fallbackTextColor: resolvedTextColor,
        })
      : null;
    const unifiedCardSurfaceBg = hasUnifiedCardChrome
      ? standaloneMergedSurface?.cardBg ??
        resolveUnifiedCardSurface(
          block,
          theme,
          typeof inlineStyle.backgroundColor === 'string'
            ? inlineStyle.backgroundColor
            : undefined,
          activeItemIdByBlockId[block.id]
        )
      : undefined;
    const unifiedDividerColor =
      standaloneMergedSurface?.dividerColor ??
      resolveUnifiedDividerColor(unifiedCardSurfaceBg);
    const isSelfCardedMergedInChrome =
      inMergedContainerCard || (isMergedStandalone && isSelfCardedBlockType(block.type));
    const innerCardRadius = isSelfCardedMergedInChrome
      ? 0
      : hasUnifiedCardChrome && !isMergedStandalone
      ? Math.max(12, s.borderRadius || 16)
      : s.borderRadius;
    const useSeamlessInnerSurface =
      inMergedContainerCard || Boolean(standaloneMergedSurface?.transparentInnerSurface);
    const useSeamlessTopArch =
      inMergedContainerCard || Boolean(standaloneMergedSurface?.seamlessTopArch);
    const isZeroPadCard =
      isSelfCardedMergedInChrome ||
      (padTop === 0 && padBottom === 0 && padLeft === 0 && padRight === 0);

    const isHiddenBlock = s.visibility === 'hidden';
    return (
      <div
        key={block.id}
        data-block-hidden={isHiddenBlock ? 'true' : undefined}
        style={
          isStickyCategoryHeader
            ? {
                position: 'sticky',
                top: `${stickyTopOffset}px`,
                zIndex: isSelected ? 45 : 35,
                backgroundColor: stickyHeaderBg,
                backdropFilter: 'blur(10px)',
                WebkitBackdropFilter: 'blur(10px)',
                paddingTop: '4px',
                paddingBottom: '4px',
                borderBottom: '1px solid rgba(15, 23, 42, 0.08)',
                boxShadow: '0 6px 16px rgba(15, 23, 42, 0.07)',
              }
            : undefined
        }
        className={`relative ${topLevelPadClass} ${isHiddenBlock ? 'opacity-35 grayscale-[45%]' : ''}`}
      >
        {isHiddenBlock && (
          <div className="pointer-events-none absolute top-1 right-2 z-20 px-1.5 py-0.5 rounded bg-slate-900/75 text-white text-[9px] font-bold tracking-wide">
            Tersembunyi
          </div>
        )}
        {isDropTarget && dragState.position === 'before' && (
          isHorizontalParent ? (
            <div className="pointer-events-none absolute top-0 bottom-0 -left-1.5 z-40 flex flex-col items-center justify-center">
              <div className="w-1 h-full bg-[#00C98A] rounded-full shadow-sm" />
              <span className="absolute -top-5 left-0 px-1.5 py-0.5 rounded bg-[#17243D] text-white text-[9px] font-bold whitespace-nowrap shadow-md">
                {formatDropIndicatorLabel('before', block.label || BLOCK_TYPE_NAMES[block.type] || 'Blok', true)}
              </span>
            </div>
          ) : (
            <div className="relative mb-1.5 pointer-events-none z-40">
              <div className="h-1 bg-[#00C98A] rounded-full shadow-xs transition-all" />
              <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded bg-[#17243D] text-white text-[9px] font-bold whitespace-nowrap shadow-md">
                {formatDropIndicatorLabel('before', block.label || BLOCK_TYPE_NAMES[block.type] || 'Blok', false)}
              </span>
            </div>
          )
        )}

        <div
          data-block-id={block.id}
          data-merged-card-root={
            isContainerMerged || Boolean(standaloneMergedSurface) ? '1' : undefined
          }
          data-parent-horizontal={isHorizontalParent ? '1' : undefined}
          data-jump-title={jumpSearchText || undefined}
          onPointerDown={(e) => startBlockLongPressDrag(block, Boolean(s.locked), e)}
          onDragOver={(e) => {
            e.preventDefault();
            e.stopPropagation();
            autoScrollEdgeContainer(scrollAreaRef.current, e.clientY);

            const activeDraggedId = dragState.draggedId || getActiveDragSession().blockId;
            if (activeDraggedId && isTargetInsideDragged(blocks, activeDraggedId, block.id)) {
              if (dragState.targetId === block.id) {
                setDragState((prev) => ({ ...prev, targetId: null, position: null }));
              }
              return;
            }

            const rect = e.currentTarget.getBoundingClientRect();
            const allowDualZones = !isContainerBlockType(block.type);
            const insideRatio =
              block.type === 'fnb_catalog' ? 0.14 : allowDualZones ? 0.18 : 0.24;
            const pos = computeSmartDropPosition(rect, e.clientX, e.clientY, {
              isHorizontalParent,
              allowInside: true,
              allowDualZones,
              insideRatio,
            });

            if (
              dragState.targetId !== block.id ||
              dragState.position !== pos ||
              dragState.isHorizontal !== isHorizontalParent
            ) {
              setDragState((prev) => ({
                ...prev,
                targetId: block.id,
                position: pos,
                isHorizontal: isHorizontalParent,
              }));
            }
          }}
          onDrop={(e) => {
            const pos =
              dragState.targetId === block.id && dragState.position
                ? dragState.position
                : 'after';
            setDragOverCardZone(null);
            handleBlockDrop(e, block.id, pos);
          }}
          onDragEnd={() => {
            clearActiveDragSession();
            setDragState({ draggedId: null, targetId: null, position: null, isHorizontal: false });
            setDragOverRoot(false);
            setDragOverCardZone(null);
          }}
          onMouseOver={(e) => {
            e.stopPropagation();
            if (hoveredBlockId !== block.id) {
              setHoveredBlockId(block.id);
            }
          }}
          onClick={(e) => {
            e.stopPropagation();
            if (Date.now() < suppressNextBlockClickUntilRef.current) {
              e.preventDefault();
              return;
            }
            if (onSelectSubLayer) {
              const targetEl = e.target as HTMLElement | null;
              const subEl = targetEl?.closest<HTMLElement>('[data-canvas-sublayer]');
              if (subEl) {
                const ownerBlock = subEl.closest<HTMLElement>('[data-block-id]');
                const subId = subEl.getAttribute('data-canvas-sublayer');
                if (ownerBlock?.getAttribute('data-block-id') === block.id && subId) {
                  onSelectSubLayer(block.id, subId);
                  return;
                }
              }
            }
            onSelectBlock(block.id);
          }}
          style={(() => {
            const isInsideHighlight =
              isDropTarget &&
              (dragState.position === 'inside' ||
                dragState.position === 'inside_top' ||
                dragState.position === 'inside_item');
            const unifiedCardStyle: React.CSSProperties = hasUnifiedCardChrome
              ? {
                  backgroundColor: unifiedCardSurfaceBg,
                  ...(standaloneMergedSurface?.cardBgImage
                    ? { backgroundImage: standaloneMergedSurface.cardBgImage }
                    : {}),
                  ...(standaloneMergedSurface?.cssVars
                    ? (standaloneMergedSurface.cssVars as React.CSSProperties)
                    : {}),
                  ...(isMergedStandalone && isSelfCardedBlockType(block.type)
                    ? { padding: '0px' }
                    : !isMergedStandalone &&
                      isSelfCardedBlockType(block.type) &&
                      padTop === 0 &&
                      padBottom === 0 &&
                      padLeft === 0 &&
                      padRight === 0
                    ? { padding: '12px' }
                    : {}),
                  borderRadius: `${Math.max(16, s.borderRadius || 20)}px`,
                  border:
                    inlineStyle.borderStyle && inlineStyle.borderStyle !== 'none'
                      ? undefined
                      : `1px solid ${theme.borderColor || 'rgba(15,23,42,0.08)'}`,
                  boxShadow:
                    inlineStyle.boxShadow && inlineStyle.boxShadow !== 'none'
                      ? inlineStyle.boxShadow
                      : '0 6px 22px rgba(15, 23, 42, 0.06)',
                  overflow: 'hidden',
                  transition: 'background-color 280ms ease',
                }
              : isContainerMerged && containerMergedSurface
              ? {
                  backgroundColor: containerMergedSurface.cardBg,
                  backgroundImage: containerMergedSurface.cardBgImage,
                  ...(containerMergedSurface.cssVars
                    ? (containerMergedSurface.cssVars as React.CSSProperties)
                    : {}),
                  ...(containerMergeInfo.flushInner
                    ? { padding: '0px' }
                    : padTop === 0 && padBottom === 0 && padLeft === 0 && padRight === 0
                    ? { padding: '12px' }
                    : {}),
                  overflow: 'hidden',
                  transition: 'background-color 280ms ease',
                }
              : isPassthroughMergedWrapper
              ? {
                  padding: '0px',
                  backgroundColor: 'transparent',
                  backgroundImage: undefined,
                  borderWidth: '0px',
                  borderStyle: 'none',
                  boxShadow: 'none',
                  minHeight: '0px',
                  overflow: 'hidden',
                }
              : inMergedContainerCard
              ? {
                  padding: isMergedLeafContainerCard
                    ? padTop === 0 && padBottom === 0 && padLeft === 0 && padRight === 0
                      ? '14px'
                      : `${padTop}px ${padRight}px ${padBottom}px ${padLeft}px`
                    : '0px',
                  marginTop: '0px',
                  marginBottom: '0px',
                  borderRadius: '0px',
                  borderWidth: '0px',
                  borderStyle: 'none',
                  boxShadow: 'none',
                  backgroundColor: 'transparent',
                  backgroundImage: undefined,
                  overflow: 'visible',
                }
              : {};
            return {
              ...inlineStyle,
              ...unifiedCardStyle,
              outline:
                pointerBlockDrag?.blockId === block.id
                  ? '2.5px solid #00C98A'
                  : isInsideHighlight
                  ? '2px dashed #00C98A'
                  : !hideSelectionIndicators && isSelected
                  ? '2px solid #2563EB'
                  : !hideSelectionIndicators && hoveredBlockId === block.id
                  ? '1.5px solid rgba(59, 130, 246, 0.7)'
                  : !hideSelectionIndicators && primaryRemoteEditor
                  ? `2px dashed ${primaryRemoteEditor.color}`
                  : inlineStyle.outline,
              outlineOffset:
                isInsideHighlight
                  ? '5px'
                  : !hideSelectionIndicators && isSelected
                  ? s.fullBleed
                    ? '2px'
                    : '6px'
                  : !hideSelectionIndicators && hoveredBlockId === block.id
                  ? s.fullBleed
                    ? '1px'
                    : '5px'
                  : !hideSelectionIndicators && primaryRemoteEditor
                  ? '5px'
                  : undefined,
            };
          })()}
          className={`relative transition-all ${
            pointerBlockDrag?.blockId === block.id
              ? 'cursor-grabbing opacity-60 scale-[0.985]'
              : 'cursor-pointer'
          } ${
            isSelected ? 'z-30' : hoveredBlockId === block.id ? 'z-20' : 'z-0'
          } ${
            s.hoverLift ? 'hover:-translate-y-0.5 hover:shadow-lg' : ''
          } ${isDraggingThis ? 'opacity-40 scale-[0.99]' : isDimmedByCategoryFilter ? 'opacity-25' : ''} ${
            isDropTarget &&
            (dragState.position === 'inside' ||
              dragState.position === 'inside_top' ||
              dragState.position === 'inside_item')
              ? 'bg-emerald-50/15'
              : ''
          }`}
        >
          {isDropTarget &&
            (dragState.position === 'inside' ||
              dragState.position === 'inside_top' ||
              dragState.position === 'inside_item') && (
              <div
                className={`pointer-events-none absolute inset-x-0 z-40 rounded-inherit border-2 border-dashed border-[#00C98A] bg-[#00C98A]/12 flex justify-center ${
                  dragState.position === 'inside_top'
                    ? 'top-0 h-[44%] items-start pt-1.5'
                    : dragState.position === 'inside_item'
                    ? 'bottom-0 h-[56%] items-end pb-1.5'
                    : 'inset-y-0 items-start pt-1.5'
                }`}
              >
                <span className="px-2 py-0.5 rounded bg-[#17243D] text-white text-[9.5px] font-bold shadow-md">
                  {formatDropIndicatorLabel(
                    dragState.position,
                    block.label || BLOCK_TYPE_NAMES[block.type] || 'Blok',
                    false,
                    Boolean(getPrimaryItemArrayKey(block.type))
                  )}
                </span>
              </div>
            )}

          {freeChildDrag?.parentId === block.id && (
            <div className="pointer-events-none absolute inset-0 z-45">
              {freeChildDrag.snapX !== null && (
                <div
                  style={{ left: `${freeChildDrag.snapX}%` }}
                  className="absolute top-0 bottom-0 w-px border-l border-dashed border-[#00C98A]"
                />
              )}
              {freeChildDrag.snapY !== null && (
                <div
                  style={{ top: `${freeChildDrag.snapY}%` }}
                  className="absolute left-0 right-0 h-px border-t border-dashed border-[#00C98A]"
                />
              )}
              <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-[#17243D]/90 text-white text-[9.5px] font-mono tabular-nums">
                X {Math.round(freeChildDrag.x)}% · Y {Math.round(freeChildDrag.y)}%
              </div>
            </div>
          )}

          {primaryRemoteEditor && !isSelected && (
            <div
              style={{ backgroundColor: primaryRemoteEditor.color }}
              className="absolute -top-7 right-0 z-30 px-1.5 py-0.5 rounded-md text-white text-[10px] font-semibold shadow-sm pointer-events-none whitespace-nowrap"
            >
              Sedang diedit: {primaryRemoteEditor.name}
              {remoteEditors.length > 1 ? ` +${remoteEditors.length - 1}` : ''}
            </div>
          )}

          {/* UI Standar Semua Card & Blok: Judul Bagian Menyatu di Dalam Kartu */}
          {hasUnifiedSectionHeader && (() => {
              const headerAlign = block.content.sectionHeaderAlign ?? 'left';
              const headerColor =
                standaloneMergedSurface?.headerTextColor ??
                resolveUnifiedHeaderTextColor(
                  block,
                  theme,
                  resolvedTextColor,
                  unifiedCardSurfaceBg,
                  activeItemIdByBlockId[block.id]
                );
              const headerLinkColor =
                standaloneMergedSurface?.headerLinkColor ??
                resolveUnifiedHeaderLinkColor(
                  block,
                  theme,
                  unifiedCardSurfaceBg,
                  activeItemIdByBlockId[block.id]
                );
              const headerSize = Math.max(12, Math.min(26, block.content.sectionHeaderSize ?? 15));
              const linkLabel = block.content.sectionHeaderLinkLabel?.trim() || '';
              const isHeaderSelected =
                !hideSelectionIndicators && isSelected && selectedSubLayerId === 'section_header';
              return (
                <div
                  data-canvas-sublayer="section_header"
                  style={{
                    position: 'relative',
                    zIndex: 35,
                    borderBottomColor: unifiedDividerColor,
                    backgroundColor: standaloneMergedSurface?.headerBg,
                    backgroundImage: standaloneMergedSurface?.headerBgImage,
                    transition: 'background-color 280ms ease',
                  }}
                  className={`${
                    isZeroPadCard
                      ? standaloneMergedSurface?.seamlessTopArch
                        ? 'px-4 pt-3.5 pb-1.5'
                        : 'px-4 pt-3.5 pb-2.5'
                      : 'pb-2.5 mb-1'
                  } flex items-center gap-2 transition-all ${
                    isHeaderSelected ? 'ring-2 ring-[#00C98A] ring-inset rounded-t-xl' : ''
                  } ${
                    headerAlign === 'center'
                      ? 'flex-col text-center'
                      : headerAlign === 'right'
                      ? 'flex-row-reverse justify-between text-right'
                      : 'justify-between text-left'
                  }`}
                >
                  {block.content.sectionHeaderTitle?.trim() && (
                    <div
                      style={{
                        color: headerColor,
                        fontSize: `${headerSize}px`,
                      }}
                      className="font-extrabold leading-snug tracking-tight"
                    >
                      {block.content.sectionHeaderTitle.trim()}
                    </div>
                  )}
                  {linkLabel && (
                    <span
                      style={{ color: headerLinkColor }}
                      className="text-xs font-semibold shrink-0"
                    >
                      {linkLabel}
                    </span>
                  )}
                </div>
              );
            })()}

          {/* Zona A Universal (Atas Visual) untuk semua blok selain floating_product_studio (yang merendernya di dalam panggung warna) */}
          {block.type !== 'floating_product_studio' &&
            Array.isArray(block.content.topSlotBlocks) &&
            block.content.topSlotBlocks.some((ch) => !ch.content.freePosition?.enabled) && (
              <div
                data-block-top-slot="1"
                className={`${isZeroPadCard ? 'px-3.5 pt-3 pb-1' : 'mb-2'} space-y-1.5`}
              >
                {block.content.topSlotBlocks
                  .filter((ch) => !ch.content.freePosition?.enabled)
                  .map((topChild) => (
                    <div key={topChild.id} className="relative group/extra">
                      {renderBlockContent(topChild, depth + 1, nextInheritedTextColor)}
                      {onUpdateBlock && (isSelected || selectedId === topChild.id) && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onUpdateBlock(topChild.id, (prev) => ({
                              ...prev,
                              content: {
                                ...prev.content,
                                freePosition: { enabled: true, x: 50, y: 18, zIndex: 30 },
                              },
                            }));
                          }}
                          title="Ubah elemen Atas Visual ini menjadi Melayang (Bebas X/Y)"
                          className="absolute -top-2 right-1 z-35 px-1.5 py-0.5 rounded bg-[#17243D] text-white text-[9px] font-semibold opacity-0 group-hover/extra:opacity-100 transition-opacity shadow-sm cursor-pointer"
                        >
                          Bebas X/Y
                        </button>
                      )}
                    </div>
                  ))}
              </div>
            )}

          {block.type === 'container' && (() => {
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
            const showArrows = block.content.sliderShowArrows !== false;
            const showDots = block.content.sliderShowDots !== false;
            const sliderDotsPosition = block.content.sliderDotsPosition ?? 'below';
            const dotCount = Math.min(children.length, 6);

            if (isCardStack3D || isWidget3D) {
              const containsId = (node: BuilderBlock, target: string | null): boolean => {
                if (!target) return false;
                if (node.id === target) return true;
                return (node.children ?? []).some((ch) => containsId(ch, target));
              };
              const focusedDirectChild =
                children.find((ch) => containsId(ch, selectedId))?.id ?? null;
              const deckItems = children.map((child) => ({
                id: child.id,
                label: child.label,
                node: renderBlockContent(child, depth + 1, nextInheritedTextColor),
              }));

              return (
                <div
                  data-jump-title={block.label?.trim().toLowerCase() || undefined}
                  data-container-mode={layoutMode}
                  onDragOver={(e) => {
                    e.preventDefault();
                  }}
                  onDrop={(e) => {
                    if (e.defaultPrevented) return;
                    handleBlockDrop(e, block.id, 'inside');
                  }}
                  className="relative"
                >
                  {isCardStack3D ? (
                    <StackedCardDeck3D
                      content={block.content}
                      accentColor={theme.accentColor}
                      isEditor
                      selectedChildId={focusedDirectChild}
                      items={deckItems}
                    />
                  ) : (
                    <AnimatedCardWrapper3D
                      mode={layoutMode as 'widget_3d_slider' | 'widget_3d_single'}
                      content={block.content}
                      accentColor={theme.accentColor}
                      isEditor
                      selectedChildId={focusedDirectChild}
                      items={deckItems}
                    />
                  )}
                </div>
              );
            }

            return (
              <div
                data-jump-title={block.label?.trim().toLowerCase() || undefined}
                data-container-mode={layoutMode}
                onDragOver={(e) => {
                  e.preventDefault();
                }}
                onDrop={(e) => {
                  if (children.length > 0) return;
                  handleBlockDrop(e, block.id, 'inside');
                }}
                className="relative"
              >
                {isSlider && (
                  <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md px-2 py-0.5 select-none">
                    <span>
                      {isHSlider ? 'Slider Horizontal' : 'Slider Vertikal'} ({children.length} item · tampil {visibleItems})
                    </span>
                    {showArrows && (
                      <span className="inline-flex items-center gap-0.5 text-slate-500">
                        <ChevronLeft className="w-3 h-3" />
                        <ChevronRight className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                )}

                {children.length > 0 ? (
                  isHSlider ? (
                    <div
                      className={`flex flex-row overflow-x-auto ${
                        block.content.sliderShowScrollbar ? 'pb-1.5' : 'pb-0.5 no-scrollbar'
                      }`}
                      style={{
                        gap: `${sliderGap}px`,
                        scrollSnapType: block.content.sliderSnap !== false ? 'x mandatory' : undefined,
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
                          {renderBlockContent(child, depth + 1, nextInheritedTextColor)}
                        </div>
                      ))}
                    </div>
                  ) : isVSlider ? (
                    <div
                      className={`flex flex-col overflow-y-auto ${
                        block.content.sliderShowScrollbar ? 'pr-1' : 'no-scrollbar'
                      }`}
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
                          {renderBlockContent(child, depth + 1, nextInheritedTextColor)}
                        </div>
                      ))}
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
                              {renderBlockContent(
                                adaptedHeader,
                                depth + 1,
                                containerMergedSurface.headerTextColor
                              )}
                            </div>
                          );
                        }
                        if (child.id === containerMergeInfo.directChild?.id) {
                          return renderBlockContent(
                            child,
                            depth + 1,
                            mergedBodyInherited,
                            false,
                            true
                          );
                        }
                        return (
                          <div
                            key={child.id}
                            className={containerMergeInfo.flushInner ? 'px-3.5 py-2' : 'pt-2'}
                          >
                            {renderBlockContent(child, depth + 1, mergedBodyInherited)}
                          </div>
                        );
                      });
                    })()
                  ) : isIntermediateMergedContainerWrapper ? (
                    children.map((child) =>
                      renderBlockContent(child, depth + 1, nextInheritedTextColor, false, true)
                    )
                  ) : isPassthroughMergedWrapper ? (
                    children.map((child) =>
                      renderBlockContent(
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
                        false,
                        false
                      )
                    )
                  ) : (
                    children.map((child) =>
                      renderBlockContent(child, depth + 1, nextInheritedTextColor)
                    )
                  )
                ) : (
                  <div className="py-5 text-center text-xs text-slate-400 border border-dashed border-slate-300 rounded-lg">
                    Wadah kosong — tarik &amp; lepas komponen ke sini
                  </div>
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
                      accentColor={theme.accentColor}
                      ariaLabel="Indikator slide wadah"
                    />
                  </div>
                )}
              </div>
            );
          })()}

          {block.type === 'toggle_container' && (() => {
            const defaultOpen = Boolean(block.content.toggleDefaultOpen);
            const hasSelectedChild =
              selectedId !== null && selectedId !== block.id && hasDescendantId(block, selectedId);
            const isDragInside = isDropTarget && dragState.position === 'inside';
            const isOpen = (openToggles[block.id] ?? defaultOpen) || hasSelectedChild || isDragInside;
            const showLabel = block.content.toggleShowLabel || 'Tampilkan Konten';
            const hideLabel = block.content.toggleHideLabel || showLabel;
            const btnBg = block.content.toggleButtonBg || theme.accentColor;
            const btnText = block.content.toggleButtonText || '#FFFFFF';
            const btnStyle = block.content.toggleButtonStyle ?? 'solid';
            const childCount = (block.children ?? []).length;
            const activeLabel = isOpen ? hideLabel : showLabel;
            const leftIcon = resolveButtonIcon(block.content.toggleButtonIcon, showLabel);

            return (
              <div>
                <button
                  type="button"
                  data-canvas-sublayer="toggle_trigger"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (interactionMode === 'pointer' && onSelectSubLayer) {
                      onSelectSubLayer(block.id, 'toggle_trigger');
                    } else {
                      onSelectBlock(block.id);
                    }
                    setOpenToggles((prev) => ({ ...prev, [block.id]: !isOpen }));
                  }}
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
                    <span className="truncate">{activeLabel}</span>
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                <div className="mt-1.5 text-[10px] text-slate-400 text-center select-none">
                  {isOpen
                    ? 'Terbuka di editor · Klik tombol untuk tutup kembali'
                    : `${defaultOpen ? 'Default: Tampil' : 'Default: Sembunyi (Hide)'} · ${childCount} elemen (klik tombol untuk buka)`}
                </div>
                {isOpen && (
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                    }}
                    onDrop={(e) => {
                      if (block.children && block.children.length > 0) return;
                      handleBlockDrop(e, block.id, 'inside');
                    }}
                    className="mt-3 pt-3 border-t border-slate-200/70"
                  >
                    {block.children && block.children.length > 0 ? (
                      block.children.map((child) =>
                        renderBlockContent(child, depth + 1, nextInheritedTextColor)
                      )
                    ) : (
                      <div className="py-5 text-center text-xs text-slate-400 border border-dashed border-slate-300 rounded-lg">
                        Wadah show/hide kosong — tarik &amp; lepas komponen ke sini
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })()}

          {block.type === 'bottom_sheet' && (() => {
            const hasSelectedChild =
              selectedId !== null && selectedId !== block.id && hasDescendantId(block, selectedId);
            const isDragInside = isDropTarget && dragState.position === 'inside';
            const isOpen = Boolean(openSheets[block.id]) || hasSelectedChild || isDragInside;
            const triggerStyle = block.content.sheetTriggerStyle ?? 'icon';
            const triggerLabel = block.content.sheetTriggerLabel ?? 'Lokasi Maps';
            const triggerSublabel = block.content.sheetTriggerSublabel ?? '';
            const triggerBg = block.content.sheetTriggerBg || theme.accentColor;
            const triggerText = block.content.sheetTriggerText || '#FFFFFF';
            const iconSize = Math.max(36, Math.min(72, block.content.sheetIconSize ?? 52));
            const glyphSize = Math.round(iconSize * 0.44);
            const triggerIcon = resolveButtonIcon(
              block.content.sheetTriggerIcon ?? 'map-pin',
              triggerLabel
            );
            const hasTriggerGlyph =
              triggerIcon !== 'none' || Boolean(sanitizeIconUrl(block.content.sheetTriggerIconUrl));
            const sheetTitle = block.content.sheetTitle ?? 'Lokasi & Ulasan';
            const childCount = (block.children ?? []).length;
            const justifyClass =
              s.align === 'left'
                ? 'justify-start'
                : s.align === 'right'
                ? 'justify-end'
                : 'justify-center';

            return (
              <div>
                <div className={`flex ${justifyClass}`}>
                  {triggerStyle === 'icon' && (
                    <button
                      type="button"
                      data-canvas-sublayer="sheet_trigger"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (interactionMode === 'pointer' && onSelectSubLayer) {
                          onSelectSubLayer(block.id, 'sheet_trigger');
                        } else {
                          onSelectBlock(block.id);
                        }
                        setOpenSheets((prev) => ({ ...prev, [block.id]: !isOpen }));
                      }}
                      className="inline-flex flex-col items-center gap-1.5 cursor-pointer group/trig rounded-xl"
                    >
                      <span
                        style={{
                          width: `${iconSize}px`,
                          height: `${iconSize}px`,
                          backgroundColor: triggerBg,
                          color: triggerText,
                        }}
                        className="rounded-full flex items-center justify-center shadow-md transition-transform group-hover/trig:scale-105"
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
                        <span className="text-xs font-semibold leading-tight">
                          {triggerLabel}
                        </span>
                      )}
                      {triggerSublabel.trim() && (
                        <span className="text-[11px] opacity-70 leading-tight">
                          {triggerSublabel}
                        </span>
                      )}
                    </button>
                  )}

                  {triggerStyle === 'pill' && (
                    <button
                      type="button"
                      data-canvas-sublayer="sheet_trigger"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (interactionMode === 'pointer' && onSelectSubLayer) {
                          onSelectSubLayer(block.id, 'sheet_trigger');
                        } else {
                          onSelectBlock(block.id);
                        }
                        setOpenSheets((prev) => ({ ...prev, [block.id]: !isOpen }));
                      }}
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
                      data-canvas-sublayer="sheet_trigger"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (interactionMode === 'pointer' && onSelectSubLayer) {
                          onSelectSubLayer(block.id, 'sheet_trigger');
                        } else {
                          onSelectBlock(block.id);
                        }
                        setOpenSheets((prev) => ({ ...prev, [block.id]: !isOpen }));
                      }}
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

                <div className="mt-1.5 text-[10px] text-slate-400 text-center select-none">
                  {isOpen
                    ? 'Editor Bottom Sheet terbuka · Klik pemicu untuk tutup'
                    : `Bottom Sheet (${childCount} elemen) · Klik untuk lihat & edit isi`}
                </div>

                {isOpen && (
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                    }}
                    onDrop={(e) => {
                      if (block.children && block.children.length > 0) return;
                      handleBlockDrop(e, block.id, 'inside');
                    }}
                    style={{
                      backgroundColor: theme.cardBg,
                      borderColor: theme.borderColor,
                      color: theme.textColor,
                    }}
                    className="mt-3 rounded-t-2xl rounded-b-xl border shadow-lg overflow-hidden"
                  >
                    <div
                      data-canvas-sublayer="sheet_header"
                      className="pt-2 pb-2 px-3.5 border-b flex flex-col items-center gap-1.5"
                      style={{ borderColor: theme.borderColor }}
                    >
                      <div className="w-9 h-1 rounded-full bg-slate-300/80" />
                      <div className="w-full flex items-center justify-between gap-2">
                        <span className="text-xs font-bold truncate">
                          {sheetTitle || 'Bottom Sheet'}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenSheets((prev) => ({ ...prev, [block.id]: false }));
                          }}
                          title="Tutup preview sheet di editor"
                          className="p-1 rounded-lg hover:bg-slate-200/60 opacity-70 hover:opacity-100 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="p-3">
                      {block.children && block.children.length > 0 ? (
                        block.children.map((child) =>
                          renderBlockContent(child, depth + 1, nextInheritedTextColor)
                        )
                      ) : (
                        <div className="py-5 text-center text-xs text-slate-400 border border-dashed border-slate-300 rounded-lg">
                          Bottom Sheet kosong — tarik elemen ke sini atau tambah dari panel kanan
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {block.type === 'menu_icon' && (() => {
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
            const bgColor = block.content.menuIconBg || theme.accentColor;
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
            const action = block.content.menuIconAction ?? 'sheet';
            const sheetPos = block.content.menuIconSheetPosition ?? 'bottom';
            const targetId = (block.content.menuIconTargetBlockId ?? '').trim();
            const sheetTitle = block.content.sheetTitle ?? 'Menu Panel';
            const childCount = (block.children ?? []).length;
            const hasSelectedChild =
              selectedId !== null && selectedId !== block.id && hasDescendantId(block, selectedId);
            const isDragInside = isDropTarget && dragState.position === 'inside';
            const isOpen =
              action === 'sheet' &&
              (Boolean(openSheets[block.id]) || hasSelectedChild || isDragInside);
            const posLabelMap: Record<string, string> = {
              bottom: 'Bawah',
              right: 'Kanan',
              left: 'Kiri',
              top: 'Atas',
            };
            const justifyClass =
              s.align === 'left'
                ? 'justify-start'
                : s.align === 'right'
                ? 'justify-end'
                : 'justify-center';

            return (
              <div>
                <div className={`flex ${justifyClass}`}>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      const hitSub =
                        interactionMode === 'pointer' && onSelectSubLayer
                          ? (e.target as HTMLElement | null)
                              ?.closest<HTMLElement>('[data-canvas-sublayer]')
                              ?.getAttribute('data-canvas-sublayer') ?? null
                          : null;
                      if (hitSub && onSelectSubLayer) {
                        onSelectSubLayer(block.id, hitSub);
                      } else {
                        onSelectBlock(block.id);
                      }
                      if (action === 'sheet') {
                        setOpenSheets((prev) => ({ ...prev, [block.id]: !isOpen }));
                      } else if (targetId && canvasRootRef.current) {
                        const targetEl = canvasRootRef.current.querySelector<HTMLElement>(
                          `[data-block-id="${CSS.escape(targetId)}"]`
                        );
                        if (targetEl) {
                          targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }
                      }
                    }}
                    className="inline-flex flex-col items-center gap-1.5 cursor-pointer group/mico"
                  >
                    <span
                      data-canvas-sublayer="menu_icon_visual"
                      style={{
                        width: `${iconWidth}px`,
                        height: `${size}px`,
                        borderRadius: radius,
                        backgroundColor: bgColor,
                      }}
                      className="flex items-center justify-center overflow-hidden shadow-md transition-transform group-hover/mico:scale-105"
                    >
                      {imgSrc && !brokenImages[`mico_${block.id}`] ? (
                        <img
                          src={imgSrc}
                          alt={iconLabel}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenImages((prev) => ({ ...prev, [`mico_${block.id}`]: true }))
                          }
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
                        data-canvas-sublayer="menu_icon_label"
                        style={{
                          color: labelColor,
                          fontSize: `${labelFontSize}px`,
                          fontWeight: labelFontWeight,
                          lineHeight: s.lineHeight ? String(s.lineHeight) : '1.25',
                          textAlign: s.align,
                        }}
                        className="leading-tight rounded px-0.5"
                      >
                        {iconLabel}
                      </span>
                    )}
                  </button>
                </div>

                <div className="mt-1.5 text-[10px] text-slate-400 text-center select-none">
                  {action === 'sheet'
                    ? isOpen
                      ? `Sheet (${posLabelMap[sheetPos] || 'Bawah'}) terbuka · Klik ikon untuk tutup`
                      : `Sheet ${posLabelMap[sheetPos] || 'Bawah'} (${childCount} elemen) · Klik ikon untuk edit isi`
                    : targetId
                    ? 'Aksi: Menuju card tujuan · Klik ikon untuk uji lompat'
                    : 'Aksi: Menuju card lain (pilih tujuan di panel Konten)'}
                </div>

                {isOpen && (
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      if (block.children && block.children.length > 0) return;
                      handleBlockDrop(e, block.id, 'inside');
                    }}
                    style={{
                      backgroundColor: theme.cardBg,
                      borderColor: theme.borderColor,
                      color: theme.textColor,
                    }}
                    className="mt-3 rounded-2xl border shadow-lg overflow-hidden"
                  >
                    <div
                      className="pt-2 pb-2 px-3.5 border-b flex items-center justify-between gap-2"
                      style={{ borderColor: theme.borderColor }}
                    >
                      <span className="text-xs font-bold truncate">
                        {sheetTitle || 'Menu Panel'} · {posLabelMap[sheetPos] || 'Bawah'}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenSheets((prev) => ({ ...prev, [block.id]: false }));
                        }}
                        title="Tutup preview sheet di editor"
                        className="p-1 rounded-lg hover:bg-slate-200/60 opacity-70 hover:opacity-100 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="p-3">
                      {block.children && block.children.length > 0 ? (
                        block.children.map((child) =>
                          renderBlockContent(child, depth + 1, nextInheritedTextColor)
                        )
                      ) : (
                        <div className="py-5 text-center text-xs text-slate-400 border border-dashed border-slate-300 rounded-lg">
                          Panel Menu Icon kosong — tarik elemen ke sini atau tambah dari panel kanan
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

        {block.type === 'row' && (() => {
          const rowMode = block.content.rowLayoutMode ?? 'grid';
          const rowCols = Math.max(1, Math.min(20, block.content.rowColumns ?? 2));
          const rowColWidth = Math.max(80, Math.min(340, block.content.rowColumnWidth ?? 156));
          const rowColMinH = Math.max(0, Math.min(360, block.content.rowColumnMinHeight ?? 0));
          const rowGap = Math.max(0, Math.min(32, block.content.rowGap ?? 12));
          const rowChildren = block.children ?? [];

          if (rowChildren.length === 0) {
            return (
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => handleBlockDrop(e, block.id, 'inside')}
                className="py-5 text-center text-xs text-slate-400 border border-dashed border-slate-300 rounded-lg"
              >
                Row kosong — tambah kolom / slide lewat panel kanan atau tarik elemen ke sini
              </div>
            );
          }

          if (rowMode === 'horizontal') {
            const activeDot = rowActiveDots[block.id] ?? 0;
            const showScrollbar = Boolean(block.content.rowShowScrollbar);
            const showDots = block.content.rowShowDots !== false;
            const rowDotsPosition = block.content.rowDotsPosition ?? 'below';
            const hasPopoutChild = rowChildren.some(blockHasPopoutVisual);
            return (
              <div className="relative">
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
                    gap: `${rowGap}px`,
                    WebkitOverflowScrolling: 'touch',
                    scrollSnapType: 'x proximity',
                  }}
                  className={`flex flex-row flex-nowrap items-stretch overflow-x-auto touch-pan-x ${
                    hasPopoutChild
                      ? `pt-3 pr-5 pl-1 ${showScrollbar ? 'pb-6' : 'pb-5 no-scrollbar'}`
                      : `pt-1 px-0.5 ${showScrollbar ? 'pb-2' : 'pb-1 no-scrollbar'}`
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
                      className="flex flex-col [&>*]:flex-1"
                    >
                      {renderBlockContent(child, depth + 1, nextInheritedTextColor, true)}
                    </div>
                  ))}
                </div>
                {showDots && rowChildren.length > 1 && (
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
                      accentColor={theme.accentColor}
                      ariaLabel="Indikator progress slide"
                      itemLabelPrefix="Slide posisi"
                      dataAttributes={{ 'data-row-dots': '3' }}
                    />
                  </div>
                )}
              </div>
            );
          }

          if (rowMode === 'vertical') {
            const passMergedToSingleChild = inMergedContainerCard && rowChildren.length === 1;
            return (
              <div
                style={{
                  gap: `${rowGap}px`,
                }}
                className="flex flex-col items-stretch"
              >
                {rowChildren.map((child) => (
                  <div
                    key={child.id}
                    style={{
                      minHeight: rowColMinH > 0 ? `${rowColMinH}px` : undefined,
                    }}
                    className="w-full min-w-0 flex flex-col [&>*]:flex-1"
                  >
                    {renderBlockContent(
                      child,
                      depth + 1,
                      nextInheritedTextColor,
                      false,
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
              style={{
                display: 'grid',
                gridTemplateColumns: passMergedToSingleGridChild
                  ? 'minmax(0, 1fr)'
                  : `repeat(${rowCols}, minmax(0, 1fr))`,
                gridTemplateRows:
                  rowGridRows > 0
                    ? `repeat(${rowGridRows}, minmax(${rowColMinH > 0 ? `${rowColMinH}px` : 'auto'}, 1fr))`
                    : undefined,
                gap: `${rowGap}px`,
              }}
              className="items-stretch"
            >
              {rowChildren.map((child) => (
                <div
                  key={child.id}
                  style={{
                    minHeight: rowColMinH > 0 ? `${rowColMinH}px` : undefined,
                  }}
                  className="min-w-0 flex flex-col [&>*]:flex-1"
                >
                  {renderBlockContent(
                    child,
                    depth + 1,
                    nextInheritedTextColor,
                    !passMergedToSingleGridChild && rowCols > 1,
                    passMergedToSingleGridChild
                  )}
                </div>
              ))}
            </div>
          );
        })()}

        {block.type === 'text' && (
          isEmptyText ? (
            isSelected ? (
              <div className="py-1.5 px-2.5 rounded-lg border border-dashed border-slate-300 bg-slate-50/80 text-[11px] italic text-slate-400 text-center">
                Teks kosong — tidak tampil di halaman (isi teks atau klik hapus)
              </div>
            ) : (
              <div className="h-1.5 w-full group-hover:h-5 flex items-center justify-center overflow-hidden transition-all">
                <span className="hidden group-hover:inline text-[10px] italic text-slate-400">
                  Teks kosong (tersembunyi)
                </span>
              </div>
            )
          ) : (
            <div
              data-jump-title={(block.content.text ?? '').trim().toLowerCase() || undefined}
              style={{
                fontSize: s.fontSize ? `${s.fontSize}px` : undefined,
                fontFamily: resolvedFontFamily,
                fontWeight: s.fontWeightCss ? Number(s.fontWeightCss) : undefined,
                fontStyle: s.fontStyle,
                lineHeight: s.lineHeight ? String(s.lineHeight) : undefined,
                letterSpacing: s.letterSpacing ? `${s.letterSpacing}px` : undefined,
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
          )
        )}

        {block.type === 'image' &&
          (block.content.imageShape === 'circle' ? (() => {
            const circleSize = Math.max(40, Math.min(280, block.content.circleSize ?? 112));
            const imageZoom = Math.max(40, Math.min(250, block.content.imageZoom ?? 100));
            const justifyClass =
              s.align === 'left'
                ? 'justify-start'
                : s.align === 'right'
                ? 'justify-end'
                : 'justify-center';
            return (
              <div className={`w-full flex ${justifyClass}`}>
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
                  {!block.content.src || brokenImages[block.id] ? (
                    <img
                      src={getDefaultImageFallbackUri(block.content.src, false)}
                      alt={block.content.alt || 'Foto Profil'}
                      data-fallback-mode="opaque"
                      className="w-full h-full block object-cover"
                    />
                  ) : (
                    <img
                      src={block.content.src}
                      alt={block.content.alt || 'Foto Profil'}
                      referrerPolicy="no-referrer"
                      data-fallback-mode={block.content.imagePngMode ? 'png' : undefined}
                      onError={() => setBrokenImages((prev) => ({ ...prev, [block.id]: true }))}
                      className="w-full h-full block"
                      style={{
                        objectFit: block.content.objectFit ?? 'cover',
                        objectPosition: block.content.objectPosition || 'center',
                        transform: `scale(${imageZoom / 100})`,
                        transformOrigin: 'center center',
                      }}
                    />
                  )}
                </div>
              </div>
            );
          })() : (() => {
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
                  className={`w-full h-full flex items-center justify-center lynk-png-float-wrap${
                    pop.hoverFloat3D ? ' has-float-3d' : ''
                  }`}
                  data-png-mode="true"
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
                  {!block.content.src || brokenImages[block.id] ? (
                    <img
                      src={getDefaultImageFallbackUri(block.content.src, true)}
                      alt={block.content.alt || 'Gambar PNG'}
                      data-fallback-mode="png"
                      className="w-full h-full max-h-[160px] block object-contain p-2"
                    />
                  ) : (
                    <img
                      src={block.content.src}
                      alt={block.content.alt || 'Gambar PNG'}
                      referrerPolicy="no-referrer"
                      data-fallback-mode="png"
                      onError={() => setBrokenImages((prev) => ({ ...prev, [block.id]: true }))}
                      className="w-full h-full block lynk-png-float-img"
                      style={
                        {
                          objectFit: block.content.objectFit ?? 'contain',
                          objectPosition: block.content.objectPosition || 'center',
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
                  )}
                </div>
              );
            }
            return (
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
                {!block.content.src || brokenImages[block.id] ? (
                  <img
                    src={getDefaultImageFallbackUri(block.content.src, false)}
                    alt={block.content.alt || 'Gambar'}
                    data-fallback-mode="opaque"
                    className="w-full h-full min-h-[120px] block object-cover"
                    style={{ borderRadius: `${s.borderRadius}px` }}
                  />
                ) : (
                  <img
                    src={block.content.src}
                    alt={block.content.alt || 'Gambar'}
                    referrerPolicy="no-referrer"
                    onError={() => setBrokenImages((prev) => ({ ...prev, [block.id]: true }))}
                    className="w-full h-full block"
                    style={{
                      objectFit: block.content.objectFit ?? 'cover',
                      objectPosition: block.content.objectPosition || 'center',
                      borderRadius: `${s.borderRadius}px`,
                      transform: rectZoom !== 100 ? `scale(${rectZoom / 100})` : undefined,
                      transformOrigin: 'center center',
                    }}
                  />
                )}
              </div>
            );
          })())}

        {block.type === 'button' && (() => {
          const btnAction = resolveBlockAction(block);
          const isCartLinkedBtn =
            (btnAction.type === 'order_type' || btnAction.type === 'cart') &&
            block.content.buttonSyncCartStyle !== false;
          const rawExtraButtons = block.content.cardActionButtons?.extraButtons;
          const hasExplicitExtraBtns = Boolean(
            rawExtraButtons && rawExtraButtons.some((b) => b.enabled !== false)
          );
          const cartSync =
            isCartLinkedBtn || hasExplicitExtraBtns
              ? resolveStandaloneToolButtonStyle({
                  blockId: block.id,
                  blockOrderButtonId: btnAction.orderButtonId,
                  cartCheckout,
                  theme,
                  fallbackLabel: block.content.label?.trim() || undefined,
                  fallbackBg: block.content.buttonBg || theme.accentColor,
                  fallbackTextColor: block.content.buttonText || '#FFFFFF',
                  fallbackIcon: 'shopping-bag',
                  preferBlockBgOverCenter: !isCartLinkedBtn,
                  blockExtraButtons: rawExtraButtons,
                  blockButtonsLayout: block.content.cardActionButtons?.buttonsLayout,
                })
              : null;
          if (cartSync && !cartSync.hasAnyVisibleButton) {
            return (
              <div className="w-full py-2 px-3 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 text-[10.5px] font-semibold text-slate-400 text-center">
                Tombol Pesan disembunyikan (OFF di Pusat Atur Pesanan)
              </div>
            );
          }
          if (cartSync && cartSync.extraButtons.some((b) => b.enabled)) {
            return (
              <div className="w-full">
                <StandaloneToolActionBar synced={cartSync} isEditor />
              </div>
            );
          }
          const btnLabel =
            cartSync && (cartSync.hasCustomItemStyle || !block.content.label?.trim())
              ? cartSync.label
              : block.content.label || cartSync?.label || 'Tombol Link';
          const leftIcon = resolveButtonIcon(block.content.buttonIcon, btnLabel);
          const btnGrad = buildLinearGradientCss(s);
          const hiddenSubs = new Set(block.content.hiddenSubLayers ?? []);
          const deletedSubs = new Set(block.content.deletedSubLayers ?? []);
          const showIconLayer = cartSync
            ? cartSync.icon !== 'none' && !hiddenSubs.has('button_icon') && !deletedSubs.has('button_icon')
            : !block.content.buttonHideIcon &&
              !hiddenSubs.has('button_icon') &&
              !deletedSubs.has('button_icon') &&
              (leftIcon !== 'none' || Boolean(sanitizeIconUrl(block.content.buttonIconUrl)));
          const showTextLayer = cartSync
            ? !cartSync.iconOnly && !hiddenSubs.has('button_text') && !deletedSubs.has('button_text')
            : !block.content.buttonHideText &&
              !hiddenSubs.has('button_text') &&
              !deletedSubs.has('button_text');

          const activeStateKey = block.content.buttonDisabled
            ? 'disabled'
            : block.content.buttonVisualState || 'normal';
          const statePatch = block.content.buttonStateStyles?.[activeStateKey];
          const iconSubStyle = block.content.buttonIconStyle ?? block.content.subLayerStyles?.button_icon;
          const textSubStyle = block.content.buttonTextStyle ?? block.content.subLayerStyles?.button_text;
          const iconPx = Math.max(10, Math.min(48, block.content.buttonIconSize ?? 16));
          const resolvedBtnBg =
            statePatch?.bg ||
            (cartSync
              ? cartSync.bgColor
              : btnGrad
              ? s.gradientColor1 || '#EA580C'
              : block.content.buttonBg ?? theme.accentColor);
          const resolvedBtnText =
            statePatch?.textColor ||
            (cartSync ? cartSync.textColor : textSubStyle?.textColor || block.content.buttonText || '#FFFFFF');
          const resolvedIconColor = cartSync
            ? cartSync.iconColor
            : block.content.buttonIconColor || iconSubStyle?.textColor || resolvedBtnText;
          const isIconSelected =
            !hideSelectionIndicators && isSelected && selectedSubLayerId === 'button_icon';
          const isTextSelected =
            !hideSelectionIndicators && isSelected && selectedSubLayerId === 'button_text';
          const hasCartPad = Boolean(
            cartSync && (cartSync.paddingX !== undefined || cartSync.paddingY !== undefined)
          );
          const cartAlignJustify =
            cartSync?.buttonPosition === 'top-left' ||
            cartSync?.buttonPosition === 'middle-left' ||
            cartSync?.buttonPosition === 'bottom-left'
              ? 'justify-start'
              : cartSync?.buttonPosition === 'top-right' ||
                cartSync?.buttonPosition === 'middle-right' ||
                cartSync?.buttonPosition === 'bottom-right'
              ? 'justify-end'
              : 'justify-center';

          return (
            <div className={cartSync ? `w-full flex ${cartAlignJustify}` : 'w-full'}>
              <div
                title={block.content.buttonTooltip || undefined}
                className={`${
                  cartSync && (cartSync.iconOnly || cartSync.paddingX !== undefined)
                    ? 'inline-flex max-w-full'
                    : 'w-full flex'
                } ${hasCartPad || cartSync?.iconOnly ? '' : 'py-3 px-4'} font-semibold text-sm items-center justify-center gap-2 transition-all ${
                  block.content.buttonDisabled ? 'opacity-55 cursor-not-allowed' : ''
                }`}
                style={{
                  backgroundColor: resolvedBtnBg,
                  backgroundImage: statePatch?.bg || cartSync ? undefined : btnGrad || undefined,
                  color: resolvedBtnText,
                  borderRadius: cartSync?.iconOnly ? '9999px' : `${s.borderRadius}px`,
                  borderColor: statePatch?.borderColor || undefined,
                  borderWidth: statePatch?.borderColor ? '1px' : undefined,
                  borderStyle: statePatch?.borderColor ? 'solid' : undefined,
                  ...(cartSync?.iconOnly
                    ? hasCartPad
                      ? {
                          paddingLeft: cartSync.paddingX ?? 10,
                          paddingRight: cartSync.paddingX ?? 10,
                          paddingTop: cartSync.paddingY ?? 10,
                          paddingBottom: cartSync.paddingY ?? 10,
                        }
                      : { width: 40, height: 40, padding: 0 }
                    : hasCartPad
                    ? {
                        paddingLeft: cartSync?.paddingX ?? 18,
                        paddingRight: cartSync?.paddingX ?? 18,
                        paddingTop: cartSync?.paddingY ?? 10,
                        paddingBottom: cartSync?.paddingY ?? 10,
                      }
                    : {}),
                  opacity:
                    typeof statePatch?.opacity === 'number'
                      ? statePatch.opacity / 100
                      : undefined,
                  transform:
                    typeof statePatch?.scale === 'number' && statePatch.scale !== 100
                      ? `scale(${statePatch.scale / 100})`
                      : undefined,
                  justifyContent:
                    cartSync?.iconOnly
                      ? 'center'
                      : s.align === 'left'
                      ? 'flex-start'
                      : s.align === 'right'
                      ? 'flex-end'
                      : 'center',
                }}
              >
                {showIconLayer && (
                  <span
                    data-canvas-sublayer="button_icon"
                    data-button-sublayer="button_icon"
                    title={block.content.buttonIconTooltip || undefined}
                    style={{
                      color: resolvedIconColor,
                      backgroundColor:
                        iconSubStyle?.backgroundColor && iconSubStyle.backgroundColor !== 'transparent'
                          ? iconSubStyle.backgroundColor
                          : undefined,
                      borderRadius:
                        typeof iconSubStyle?.borderRadius === 'number'
                          ? `${iconSubStyle.borderRadius}px`
                          : undefined,
                      padding:
                        typeof iconSubStyle?.padding === 'number' && iconSubStyle.padding > 0
                          ? `${iconSubStyle.padding}px`
                          : undefined,
                      opacity:
                        typeof iconSubStyle?.opacity === 'number'
                          ? iconSubStyle.opacity / 100
                          : undefined,
                      transform:
                        typeof iconSubStyle?.transformRotate === 'number' && iconSubStyle.transformRotate !== 0
                          ? `rotate(${iconSubStyle.transformRotate}deg)`
                          : undefined,
                    }}
                    className={`inline-flex items-center justify-center shrink-0 transition-all ${
                      isIconSelected ? 'outline-2 outline-[#00C98A] outline-offset-2 rounded' : ''
                    }`}
                  >
                    {cartSync ? (
                      <OrderButtonIcon
                        icon={cartSync.icon}
                        className="shrink-0"
                        style={{ width: `${iconPx}px`, height: `${iconPx}px`, color: resolvedIconColor }}
                      />
                    ) : (
                      <ButtonGlyph
                        icon={leftIcon}
                        iconUrl={block.content.buttonIconUrl}
                        strokeWidth={block.content.buttonIconStrokeWidth ?? 2}
                        className="shrink-0"
                        style={{ width: `${iconPx}px`, height: `${iconPx}px`, color: resolvedIconColor }}
                      />
                    )}
                  </span>
                )}
                {showTextLayer && (
                <span
                  data-canvas-sublayer="button_text"
                  data-button-sublayer="button_text"
                  style={{
                    color: resolvedBtnText,
                    fontFamily: textSubStyle?.fontFamily
                      ? resolveCssFontFamily(textSubStyle.fontFamily)
                      : resolvedFontFamily,
                    fontSize: textSubStyle?.fontSize
                      ? `${textSubStyle.fontSize}px`
                      : s.fontSize
                      ? `${s.fontSize}px`
                      : undefined,
                    fontWeight: textSubStyle?.fontWeightCss
                      ? Number(textSubStyle.fontWeightCss)
                      : s.fontWeightCss
                      ? Number(s.fontWeightCss)
                      : undefined,
                    fontStyle: textSubStyle?.fontStyle ?? s.fontStyle,
                    lineHeight: textSubStyle?.lineHeight
                      ? String(textSubStyle.lineHeight)
                      : s.lineHeight
                      ? String(s.lineHeight)
                      : undefined,
                    letterSpacing:
                      typeof textSubStyle?.letterSpacing === 'number'
                        ? `${textSubStyle.letterSpacing}px`
                        : typeof s.letterSpacing === 'number' && s.letterSpacing !== 0
                        ? `${s.letterSpacing}px`
                        : undefined,
                    textTransform: textSubStyle?.textTransform ?? s.textTransform,
                    textDecoration: textSubStyle?.textDecoration ?? s.textDecoration,
                    opacity:
                      typeof textSubStyle?.opacity === 'number'
                        ? textSubStyle.opacity / 100
                        : undefined,
                  }}
                  className={`truncate transition-all ${
                    isTextSelected ? 'outline-2 outline-[#00C98A] outline-offset-2 rounded px-0.5' : ''
                  }`}
                >
                  {btnLabel}
                </span>
              )}
              </div>
            </div>
          );
        })()}

        {block.type === 'form' && (() => {
          const dynFields = hydrateDefaultFormFields(block);
          const chkEnabled = Boolean(block.content.formChecklistEnabled);
          const chkItems = (block.content.formChecklistItems ?? []).filter((x) => x.trim());
          const chkRule =
            block.content.formChecklistRule ||
            (block.content.formChecklistRequired ? 'required_consent_all' : 'optional');
          return (
            <div className="space-y-2.5 text-left">
              <div
                data-canvas-sublayer="form_header"
                className="flex items-center justify-between gap-2 rounded-md"
              >
                <div className="font-bold text-sm">{block.content.formTitle || 'Formulir'}</div>
                {block.content.formWhatsappEnabled && (
                  <span className="text-[9.5px] font-semibold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Terhubung WA
                  </span>
                )}
              </div>
              {dynFields.map((fld, fldIdx) => {
                const rule = resolveFieldRequiredRule(fld);
                if (fld.type === 'section') {
                  return (
                    <div
                      key={fld.id}
                      data-canvas-sublayer={`form_field_${fld.id || fldIdx}`}
                      className="pt-1.5 border-t border-slate-200 rounded"
                    >
                      <div className="text-xs font-bold text-slate-800">{fld.label}</div>
                      {fld.description && (
                        <div className="text-[11px] text-slate-500 mt-0.5">{fld.description}</div>
                      )}
                    </div>
                  );
                }
                return (
                  <div
                    key={fld.id}
                    data-canvas-sublayer={`form_field_${fld.id || fldIdx}`}
                    className="space-y-1 rounded-md"
                  >
                    <div className="flex items-center justify-between gap-1 text-[11px]">
                      <span className="font-semibold text-slate-700 truncate">
                        {fld.label || 'Kolom'}
                      </span>
                      <span
                        className={`text-[9.5px] font-semibold shrink-0 ${
                          rule !== 'optional' ? 'text-rose-500' : 'text-slate-400'
                        }`}
                      >
                        {rule !== 'optional' ? 'Wajib *' : 'Opsional'}
                      </span>
                    </div>
                    {fld.type === 'radio' || fld.type === 'checkbox_group' ? (
                      <div className="rounded-lg border border-slate-200 bg-white/85 p-2 space-y-1">
                        {(fld.options && fld.options.length > 0
                          ? fld.options
                          : ['Pilihan 1', 'Pilihan 2']
                        )
                          .slice(0, 4)
                          .map((opt, idx) => (
                            <div
                              key={idx}
                              className="flex items-center gap-1.5 text-[11px] text-slate-600"
                            >
                              <span
                                className={`w-3.5 h-3.5 border border-slate-300 bg-white shrink-0 ${
                                  fld.type === 'radio' ? 'rounded-full' : 'rounded'
                                }`}
                              />
                              <span className="truncate">{opt}</span>
                            </div>
                          ))}
                      </div>
                    ) : fld.type === 'textarea' || fld.type === 'address' ? (
                      <div className="w-full px-3 py-2.5 rounded-lg border border-slate-300 bg-white/90 text-slate-400 text-xs min-h-[54px]">
                        {fld.placeholder || DYNAMIC_FORM_FIELD_TYPE_LABELS[fld.type]}
                      </div>
                    ) : (
                      <div className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white/90 text-slate-400 text-xs flex items-center justify-between gap-2">
                        <span className="truncate">
                          {fld.placeholder || DYNAMIC_FORM_FIELD_TYPE_LABELS[fld.type]}
                        </span>
                        <span className="text-[9px] text-slate-400 shrink-0">
                          {DYNAMIC_FORM_FIELD_TYPE_LABELS[fld.type]}
                        </span>
                      </div>
                    )}
                    {fld.helpText && (
                      <div className="text-[10px] text-slate-400">{fld.helpText}</div>
                    )}
                  </div>
                );
              })}
              {chkEnabled && chkItems.length > 0 && (
                <div className="rounded-lg border border-slate-200 bg-white/75 p-2 space-y-1">
                  <div className="text-[11px] font-semibold text-slate-700 flex items-center justify-between">
                    <span>{block.content.formChecklistTitle?.trim() || 'Persetujuan & Konfirmasi'}</span>
                    <span className={`text-[9.5px] font-semibold ${chkRule !== 'optional' ? 'text-rose-500' : 'text-slate-400'}`}>
                      {chkRule !== 'optional' ? 'Wajib *' : 'Opsional'}
                    </span>
                  </div>
                  {chkItems.map((itemText, idx) => (
                    <div key={`fchk_${idx}`} className="flex items-start gap-1.5 text-[11px] text-slate-600">
                      <span className="w-3.5 h-3.5 mt-0.5 rounded border border-slate-300 bg-white shrink-0" />
                      <span className="leading-snug">{itemText}</span>
                    </div>
                  ))}
                </div>
              )}
              <div
                className="w-full py-2.5 px-4 rounded-lg text-white text-xs font-semibold text-center"
                style={{ backgroundColor: block.content.buttonColor ?? theme.accentColor }}
              >
                {block.content.submitLabel || 'Kirim Formulir'}
              </div>
            </div>
          );
        })()}

        {block.type === 'divider' && (
          <div className="w-full flex items-center py-1">
            <hr
              className="w-full"
              style={{
                border: 'none',
                borderTopWidth: `${block.content.thickness ?? 1}px`,
                borderTopStyle: block.content.lineStyle ?? 'solid',
                borderTopColor: block.content.lineColor ?? theme.borderColor,
              }}
            />
          </div>
        )}

        {(block.type === 'youtube' ||
          block.type === 'facebook_video' ||
          block.type === 'tiktok_video' ||
          block.type === 'instagram_video') && (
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
            accentColor={theme.accentColor}
            isEditor
          />
        )}

        {block.type === 'catalog' && (() => {
          const detailEnabled = block.content.catalogDetailEnabled ?? true;
          const cartEnabled = block.content.catalogCartEnabled ?? true;
          const peTypo = resolveProductTypography(s, block.content, theme);
          return (
            <div style={peTypo.container} className="space-y-2">
              <div
                className={
                  advanceOptions.blockLayout === 'grid'
                    ? 'grid grid-cols-2 gap-2.5 text-left'
                    : 'flex flex-col gap-2.5 text-left'
                }
              >
                {(block.content.catalogItems ?? []).map((item, itemIdx) => {
                  const peVis = resolveProductElementsVisibility(block.content, 'catalog', {
                    showUnitSold: advanceOptions.showUnitSold,
                    hasItemData: {
                      comparePrice: Boolean(item.comparePrice?.trim()),
                      promoBadge: Boolean(item.promoBadge?.trim() || item.badge?.trim()),
                      stock: Boolean(item.stockText?.trim()),
                      shipping: Boolean(item.shippingText?.trim()),
                      rating: Boolean(item.rating?.trim() || item.reviewCountText?.trim()),
                    },
                  });
                  const peData = resolveProductElementData(item, block.content, peVis);
                  const unitSoldText =
                    advanceOptions.showUnitSold && peVis.rating
                      ? ` · ${item.unitSold} terjual`
                      : '';
                  const imgKey = `${block.id}_${item.id}_${item.image}`;
                  const hasImgError = brokenImages[imgKey];
                  const fit = item.imageObjectFit ?? 'cover';
                  const ratio = item.imageAspectRatio;
                  const catalogSubId = `catalog_${item.id || itemIdx}`;

                  const rawCatalogZoom = item.imageZoom ?? block.content.imageZoom;
                  const catalogImgZoom =
                    typeof rawCatalogZoom === 'number' &&
                    Number.isFinite(rawCatalogZoom)
                      ? Math.max(50, Math.min(250, rawCatalogZoom))
                      : 100;

                  const renderThumb = (
                    className: string,
                    fallbackRatio?: string
                  ) => {
                    if (!peVis.media) return null;
                    const effectiveRatio =
                      ratio === 'auto' ? undefined : ratio ?? fallbackRatio;
                    const frameStyle: React.CSSProperties = {
                      aspectRatio: effectiveRatio,
                    };
                    return !item.image || hasImgError ? (
                      <div
                        style={frameStyle}
                        className={`${className} flex items-center justify-center bg-slate-100 text-slate-400`}
                      >
                        <ImageOff className="w-4 h-4" />
                      </div>
                    ) : (
                      <div
                        style={frameStyle}
                        className={`${className} overflow-hidden`}
                      >
                        <img
                          src={item.image}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          onError={() => setBrokenImages((prev) => ({ ...prev, [imgKey]: true }))}
                          style={{
                            objectFit: fit,
                            transform:
                              catalogImgZoom !== 100
                                ? `scale(${catalogImgZoom / 100})`
                                : undefined,
                            transformOrigin: 'center center',
                            transition: 'transform 160ms ease',
                          }}
                          className="w-full h-full block"
                        />
                      </div>
                    );
                  };

                  const badgeText = peData.promoBadge || item.badge?.trim() || '';
                  const badgeEl =
                    peVis.promoBadge && badgeText ? (
                      <span
                        className="inline-block px-1.5 py-0.5 rounded text-[9px] font-bold text-white"
                        style={{ backgroundColor: theme.accentColor, ...peTypo.promoBadge }}
                      >
                        {badgeText}
                      </span>
                    ) : null;

                  const itemButtons = resolveUnifiedCardButtons({
                    blockType: 'catalog',
                    blockId: block.id,
                    itemId: item.id,
                    content: block.content,
                    cartCheckout,
                    themeAccent: theme.accentColor,
                    legacyPrimaryLabel: item.ctaLabel || '+ Keranjang',
                  });
                  const showCatalogBar =
                    peVis.cta && !itemButtons.isCardClickMode && itemButtons.hasVisibleButtons;

                  const renderCatalogMeta = (opts: {
                    skipPromo?: boolean;
                    skipWishlist?: boolean;
                    skipDescription?: boolean;
                  }) => (
                    <ProductMetaSupplement
                      vis={peVis}
                      data={peData}
                      typo={peTypo}
                      accentColor={theme.accentColor}
                      compact
                      skip={{
                        promoBadge: opts.skipPromo,
                        wishlist: opts.skipWishlist,
                        description: opts.skipDescription,
                        rating: Boolean(unitSoldText && !peData.ratingText),
                      }}
                    />
                  );

                  if (advanceOptions.blockLayout === 'grid') {
                    return (
                      <div
                        key={item.id}
                        data-canvas-sublayer={catalogSubId}
                        style={{
                          backgroundColor: theme.cardBg,
                          borderColor: theme.borderColor,
                        }}
                        className="rounded-xl border overflow-hidden flex flex-col relative"
                      >
                        {badgeEl && <div className="absolute top-2 left-2 z-10">{badgeEl}</div>}
                        {peVis.media && (
                          <ProductWishlistIconOverlay vis={peVis} compact position="top-right" />
                        )}
                        {renderThumb('w-full bg-slate-100', '1/1')}
                        <div className="p-2.5 space-y-1.5 flex-1 flex flex-col justify-between">
                          <div className="space-y-1">
                            {peVis.title && (
                              <div style={peTypo.title} className="text-xs font-bold leading-snug line-clamp-2">
                                {item.title}
                              </div>
                            )}
                            {peVis.price && (
                              <div
                                className="text-[11px] font-semibold tabular-nums mt-0.5"
                                style={{ color: theme.accentColor, ...peTypo.price }}
                              >
                                {item.price}
                                <span className="opacity-70 font-normal">{unitSoldText}</span>
                              </div>
                            )}
                            {renderCatalogMeta({ skipPromo: Boolean(badgeEl), skipWishlist: peVis.media })}
                          </div>
                          {showCatalogBar && (
                            <UnifiedCardActionBar
                              buttons={itemButtons}
                              dense
                              isEditor
                              className="w-full"
                            />
                          )}
                        </div>
                      </div>
                    );
                  }

                  if (advanceOptions.blockLayout === 'large-image') {
                    return (
                      <div
                        key={item.id}
                        data-canvas-sublayer={catalogSubId}
                        style={{
                          backgroundColor: theme.cardBg,
                          borderColor: theme.borderColor,
                        }}
                        className="rounded-2xl border overflow-hidden relative"
                      >
                        {badgeEl && <div className="absolute top-2.5 left-2.5 z-10">{badgeEl}</div>}
                        {peVis.media && (
                          <ProductWishlistIconOverlay vis={peVis} compact position="top-right" />
                        )}
                        {renderThumb('w-full bg-slate-100', '16/10')}
                        <div className="p-3 space-y-2">
                          <div className="min-w-0 space-y-1">
                            {peVis.title && (
                              <div style={peTypo.title} className="text-xs font-bold truncate">
                                {item.title}
                              </div>
                            )}
                            {peVis.price && (
                              <div
                                style={peTypo.price}
                                className="text-[11px] opacity-75 mt-0.5 tabular-nums"
                              >
                                {item.price}
                                {unitSoldText}
                              </div>
                            )}
                            {renderCatalogMeta({ skipPromo: Boolean(badgeEl), skipWishlist: peVis.media })}
                          </div>
                          {showCatalogBar && (
                            <UnifiedCardActionBar
                              buttons={itemButtons}
                              dense
                              isEditor
                              className="w-full"
                            />
                          )}
                        </div>
                      </div>
                    );
                  }

                  if (advanceOptions.blockLayout === 'compact') {
                    return (
                      <div
                        key={item.id}
                        data-canvas-sublayer={catalogSubId}
                        style={{
                          backgroundColor: theme.cardBg,
                          borderColor: theme.borderColor,
                        }}
                        className="rounded-xl border p-3 space-y-2.5"
                      >
                        <div className="flex items-center gap-2.5">
                          {renderThumb(
                            ratio && ratio !== 'auto'
                              ? 'w-14 rounded-lg bg-slate-100 shrink-0'
                              : 'w-12 h-12 rounded-lg bg-slate-100 shrink-0'
                          )}
                          <div className="min-w-0 flex-1 space-y-0.5">
                            {badgeEl && (
                              <div className="mb-0.5" style={{ textAlign: peTypo.promoBadge.textAlign }}>
                                {badgeEl}
                              </div>
                            )}
                            {peVis.title && (
                              <div style={peTypo.title} className="text-xs font-bold leading-snug truncate">
                                {item.title}
                              </div>
                            )}
                            {peVis.price && (
                              <div style={peTypo.price} className="text-[11px] opacity-75 mt-0.5 tabular-nums">
                                {item.price}
                                {unitSoldText}
                              </div>
                            )}
                          </div>
                        </div>
                        {renderCatalogMeta({ skipPromo: Boolean(badgeEl) })}
                        {showCatalogBar && (
                          <UnifiedCardActionBar
                            buttons={itemButtons}
                            dense
                            isEditor
                            className="w-full"
                          />
                        )}
                      </div>
                    );
                  }

                  // default horizontal list layout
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
                  return (
                    <div
                      key={item.id}
                      data-canvas-sublayer={catalogSubId}
                      style={{
                        backgroundColor: theme.cardBg,
                        borderColor: theme.borderColor,
                      }}
                      className="rounded-xl border p-2.5 space-y-2"
                    >
                      <div className="flex items-center gap-3">
                        {renderThumb(
                          ratio && ratio !== 'auto'
                            ? 'w-16 rounded-lg bg-slate-100 shrink-0'
                            : 'w-14 h-14 rounded-lg bg-slate-100 shrink-0'
                        )}
                        <div className="min-w-0 flex-1">
                          {badgeEl && (
                            <div className="mb-0.5" style={{ textAlign: peTypo.promoBadge.textAlign }}>
                              {badgeEl}
                            </div>
                          )}
                          {peVis.title && (
                            <div style={peTypo.title} className="text-xs font-bold truncate">
                              {item.title}
                            </div>
                          )}
                          {peVis.description && item.subtitle && (
                            <div style={peTypo.description} className="text-[11px] opacity-70 truncate mt-0.5">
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
                                dense
                                inline
                                isEditor
                                className="shrink-0"
                              />
                            )}
                            {peVis.price && (
                              <div
                                className="text-[11px] font-semibold tabular-nums truncate"
                                style={{ color: theme.accentColor, ...peTypo.price }}
                              >
                                {item.price}
                                <span className="opacity-70 font-normal">{unitSoldText}</span>
                              </div>
                            )}
                            {catSingleInline && catPos !== 'middle-left' && (
                              <UnifiedCardActionBar
                                buttons={itemButtons}
                                dense
                                inline
                                isEditor
                                className="shrink-0"
                              />
                            )}
                          </div>
                        </div>
                      </div>
                      {renderCatalogMeta({
                        skipPromo: Boolean(badgeEl),
                        skipDescription: Boolean(item.subtitle),
                      })}
                      {showCatalogBar && !catSingleInline && (
                        <UnifiedCardActionBar
                          buttons={itemButtons}
                          dense
                          isEditor
                          className="w-full"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
              {(detailEnabled || cartEnabled) && (
                <div className="text-[10px] text-center opacity-60 pt-0.5">
                  {detailEnabled && cartEnabled
                    ? 'Sub-Page Detail & Keranjang WA aktif (uji di Pratinjau)'
                    : detailEnabled
                    ? 'Sub-Page Detail Produk aktif (uji di Pratinjau)'
                    : 'Keranjang Pesan WA aktif (uji di Pratinjau)'}
                </div>
              )}
            </div>
          );
        })()}

        {block.type === 'social' && (() => {
          const allItems = block.content.socialItems ?? [];
          const visibleItems = allItems.filter((item) => item.visible);
          const socialStyle = block.content.socialStyle ?? 'filled';
          const socialShape = block.content.socialShape ?? 'circle';
          const { boxSize, iconSize, gap } = resolveSocialMetrics(block.content);
          const useBrand = block.content.socialUseBrandColors ?? true;
          const customColor = block.content.socialColor ?? theme.accentColor;

          const justifyClass =
            s.align === 'left'
              ? 'justify-start'
              : s.align === 'right'
              ? 'justify-end'
              : 'justify-center';

          const shapeClass = socialShape === 'rounded' ? 'rounded-xl' : 'rounded-full';

          if (visibleItems.length === 0) {
            return (
              <div className="py-3 px-4 rounded-xl border border-dashed border-slate-300 text-center text-xs text-slate-400">
                Belum ada ikon sosial media yang ditampilkan. Aktifkan atau tambah ikon di panel Pengaturan.
              </div>
            );
          }

          return (
            <div
              style={{ gap: `${gap}px` }}
              className={`flex flex-wrap items-center ${justifyClass}`}
            >
              {visibleItems.map((item) => {
                const origIdx = allItems.indexOf(item);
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
                  <div
                    key={item.id}
                    data-canvas-sublayer={`soc_${item.id || (origIdx >= 0 ? origIdx : 0)}`}
                    title={meta.label}
                    style={itemStyle}
                    className={`${shapeClass} inline-flex items-center justify-center transition-transform shrink-0`}
                  >
                    <SocialGlyph
                      platform={item.platform}
                      className=""
                      style={{ width: `${iconSize}px`, height: `${iconSize}px` }}
                    />
                  </div>
                );
              })}
            </div>
          );
        })()}

        {block.type === 'social_follower' && (
          <SocialFollowerList
            accounts={block.content.socialFollowerAccounts ?? []}
            gap={block.content.socialFollowerGap ?? 10}
            borderRadius={s.borderRadius}
            cardBg={
              s.backgroundColor && s.backgroundColor !== 'transparent'
                ? s.backgroundColor
                : theme.cardBg
            }
            borderColor={s.borderWidth > 0 ? s.borderColor : theme.borderColor}
            textColor={resolvedTextColor}
            accentColor={theme.accentColor}
            isEditor
          />
        )}

        {block.type === 'carousel' && (
          <PhotoCarousel
            items={block.content.carouselItems ?? []}
            aspectRatio={block.content.carouselAspectRatio ?? '4/5'}
            heightPx={block.content.carouselHeightPx}
            widthPx={block.content.carouselWidthPx}
            objectFit={block.content.carouselObjectFit ?? 'cover'}
            borderRadius={s.borderRadius}
            cardBg={theme.cardBg}
            borderColor={theme.borderColor}
            textColor={resolvedTextColor}
            accentColor={theme.accentColor}
            align={s.align}
            showDots={block.content.carouselShowDots !== false}
            dotsPosition={block.content.carouselDotsPosition ?? 'below'}
            slideIndicator={block.content.slideIndicator}
            showArrows={block.content.carouselShowArrows !== false}
            showScrollbar={Boolean(block.content.carouselShowScrollbar)}
            imageZoom={block.content.imageZoom}
            isEditor
          />
        )}

        {block.type === 'social_feed' && (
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
            borderColor={theme.borderColor}
            textColor={resolvedTextColor}
            accentColor={theme.accentColor}
            showDots={block.content.socialFeedShowDots !== false}
            dotsPosition={block.content.socialFeedDotsPosition ?? 'below'}
            slideIndicator={block.content.slideIndicator}
            imageZoom={block.content.imageZoom}
            isEditor
          />
        )}

        {block.type === 'maps_place' && (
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
            borderColor={theme.borderColor}
            accentColor={theme.accentColor}
            align={s.align}
            imageZoom={block.content.imageZoom}
            isEditor
          />
        )}

        {block.type === 'training_catalog' && (
          <TrainingCatalogCard
            blockId={block.id}
            content={block.content}
            blockStyle={s}
            borderRadius={s.borderRadius}
            cardBg={
              s.backgroundColor && s.backgroundColor !== 'transparent'
                ? s.backgroundColor
                : theme.cardBg
            }
            borderColor={s.borderWidth > 0 ? s.borderColor : theme.borderColor}
            textColor={resolvedTextColor}
            accentColor={theme.accentColor}
            align={s.align}
            cartCheckout={cartCheckout}
            theme={theme}
            isEditor
          />
        )}

        {block.type === 'hero_profile' && (() => {
          const heroChildren = block.children ?? [];
          const heroPos = block.content.heroChildrenPosition ?? 'on_cover';
          const isOnCover =
            (block.content.heroVariant ?? 'compact') === 'banner' &&
            (heroPos === 'on_cover' || heroPos === 'overlap_cover');
          const childInheritedColor = isOnCover ? '#FFFFFF' : nextInheritedTextColor;
          const showEmptyDropHint =
            heroChildren.length === 0 &&
            (Boolean(block.content.heroHideDefaultContent) ||
              (isDropTarget && dragState.position === 'inside'));
          const heroChildrenSlot =
            heroChildren.length > 0 ? (
              <div className="space-y-1.5">
                {heroChildren.map((ch) =>
                  renderBlockContent(ch, depth + 1, childInheritedColor)
                )}
              </div>
            ) : showEmptyDropHint ? (
              <div className="mx-3 rounded-lg border border-dashed border-[#00C98A] bg-[#ECFDF6]/90 px-3 py-3 text-center text-[11px] font-medium text-[#008F63]">
                Lepas komponen di sini (Lapisan 2 di atas Cover) atau tambah lewat Data &amp; Daftar Item
              </div>
            ) : undefined;
          return (
            <HeroProfileCard
              block={block}
              theme={theme}
              resolvedTextColor={resolvedTextColor}
              childrenSlot={heroChildrenSlot}
              cartCount={editorTotalCartCount}
              topSafeInsetPx={isHeroBanner || isHeroBrandBar ? extraTopInsetPx : 0}
              isEditorPreview
            />
          );
        })()}

        {block.type === 'category_tabs' && (
          <div>
            <CategoryJumpTabs
              block={block}
              theme={theme}
              activeId={
                Object.prototype.hasOwnProperty.call(activeCategoryTabIds, block.id)
                  ? activeCategoryTabIds[block.id]
                  : null
              }
              onSelect={(catItem: CategoryJumpItem, e) => {
                e.stopPropagation();
                if (interactionMode === 'pointer' && onSelectSubLayer) {
                  const catIdx = (block.content.categoryButtons ?? []).indexOf(catItem);
                  onSelectSubLayer(block.id, `cat_${catItem.id || (catIdx >= 0 ? catIdx : 0)}`);
                } else {
                  onSelectBlock(block.id);
                }
                handleCategoryTabSelectInCanvas(block, catItem);
              }}
            />
            {activeCanvasCategoryFilter?.tabBlockId === block.id && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="mt-1.5 px-2.5 py-1 rounded-lg bg-slate-900/5 border border-slate-900/10 flex items-center justify-between gap-2 text-[10.5px] text-slate-600"
              >
                <span className="truncate">
                  Filter aktif:{' '}
                  <strong className="text-slate-900">
                    {activeCanvasCategoryFilter.button.label}
                  </strong>{' '}
                  (blok lain diredupkan di editor)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setActiveCanvasCategoryFilter(null);
                    setActiveCategoryTabIds((prev) => ({ ...prev, [block.id]: '' }));
                  }}
                  className="font-bold text-slate-900 underline shrink-0 cursor-pointer"
                >
                  Reset
                </button>
              </div>
            )}
          </div>
        )}

        {block.type === 'fnb_catalog' && (
          <FnbCatalogCard
            block={block}
            theme={theme}
            cartCheckout={cartCheckout}
            cartQtyLookup={fnbPreviewQtys}
            renderChildNode={(ch) => renderBlockContent(ch, depth + 1, nextInheritedTextColor)}
            childrenSlot={
              isDropTarget && dragState.position === 'inside' ? (
                <div className="rounded-xl border-2 border-dashed border-[#00C98A] bg-[#ECFDF6]/95 px-3 py-3.5 text-center text-[11px] font-bold text-[#008F63] shadow-2xs">
                  Lepas card atau blok di sini untuk masuk ke Daftar Item Katalog Menu F&amp;B
                </div>
              ) : undefined
            }
            onAddItem={(item: FnbMenuItem) => {
              setFnbPreviewQtys((prev) => ({ ...prev, [item.id]: (prev[item.id] ?? 0) + 1 }));
            }}
            onIncrementItem={(item: FnbMenuItem) => {
              setFnbPreviewQtys((prev) => ({ ...prev, [item.id]: (prev[item.id] ?? 0) + 1 }));
            }}
            onDecrementItem={(item: FnbMenuItem) => {
              setFnbPreviewQtys((prev) => {
                const next = Math.max(0, (prev[item.id] ?? 0) - 1);
                return { ...prev, [item.id]: next };
              });
            }}
          />
        )}

        {block.type === 'fnb_hero_slider' && (
          <FnbHeroSlider
            blockId={block.id}
            content={block.content}
            blockStyle={s}
            theme={theme}
            cartCheckout={cartCheckout}
            borderRadius={innerCardRadius}
            seamlessTopArch={useSeamlessTopArch}
            isEditor
            cartQtyMap={fnbPreviewQtys}
            onActiveItemChange={(itemId) => {
              setActiveItemIdByBlockId((prev) =>
                prev[block.id] === itemId ? prev : { ...prev, [block.id]: itemId }
              );
            }}
            onAddCart={(item: FnbHeroSlideItem) => {
              setFnbPreviewQtys((prev) => ({ ...prev, [item.id]: (prev[item.id] ?? 0) + 1 }));
            }}
            onIncCart={(item: FnbHeroSlideItem) => {
              setFnbPreviewQtys((prev) => ({ ...prev, [item.id]: (prev[item.id] ?? 0) + 1 }));
            }}
            onDecCart={(item: FnbHeroSlideItem) => {
              setFnbPreviewQtys((prev) => ({
                ...prev,
                [item.id]: Math.max(0, (prev[item.id] ?? 0) - 1),
              }));
            }}
            onOpenCart={onOpenPreview}
          />
        )}

        {block.type === 'culinary_spin_slider' && (
          <CulinarySpinSlider
            blockId={block.id}
            content={block.content}
            blockStyle={s}
            theme={theme}
            cartCheckout={cartCheckout}
            borderRadius={innerCardRadius}
            seamlessSurface={useSeamlessInnerSurface}
            isEditor
            cartQtyMap={fnbPreviewQtys}
            onActiveItemChange={(itemId) => {
              setActiveItemIdByBlockId((prev) =>
                prev[block.id] === itemId ? prev : { ...prev, [block.id]: itemId }
              );
            }}
            onAddCart={(item: FnbHeroSlideItem) => {
              setFnbPreviewQtys((prev) => ({ ...prev, [item.id]: (prev[item.id] ?? 0) + 1 }));
            }}
            onIncCart={(item: FnbHeroSlideItem) => {
              setFnbPreviewQtys((prev) => ({ ...prev, [item.id]: (prev[item.id] ?? 0) + 1 }));
            }}
            onDecCart={(item: FnbHeroSlideItem) => {
              setFnbPreviewQtys((prev) => ({
                ...prev,
                [item.id]: Math.max(0, (prev[item.id] ?? 0) - 1),
              }));
            }}
            onOpenCart={onOpenPreview}
          />
        )}

        {block.type === 'floating_product_studio' && (
          <FloatingProductStudio
            blockId={block.id}
            content={block.content}
            blockStyle={s}
            theme={theme}
            cartCheckout={cartCheckout}
            borderRadius={innerCardRadius}
            seamlessSurface={useSeamlessInnerSurface}
            isEditor
            isSelected={isSelected}
            defaultPrimaryLabel={
              resolveBlockOrderButton(
                cartCheckout,
                block.content.cardActionButtons?.orderButtonId
              )?.label || resolveTrackPrimaryButtonDefaults(cartCheckout).label
            }
            cartQtyMap={fnbPreviewQtys}
            onActiveItemChange={(itemId) => {
              setActiveItemIdByBlockId((prev) =>
                prev[block.id] === itemId ? prev : { ...prev, [block.id]: itemId }
              );
            }}
            renderExtraBlock={(extraChild) => (
              <div className="relative group/extra">
                {renderBlockContent(
                  extraChild,
                  depth + 1,
                  block.content.studioTextColor || '#FFFFFF'
                )}
                {onUpdateBlock && (isSelected || selectedId === extraChild.id) && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onUpdateBlock(extraChild.id, (prev) => ({
                        ...prev,
                        content: {
                          ...prev.content,
                          freePosition: { enabled: true, x: 50, y: 50, zIndex: 32 },
                        },
                      }));
                    }}
                    title="Ubah elemen ini menjadi Melayang (Bebas X/Y)"
                    className="absolute -top-2 right-1 z-35 px-1.5 py-0.5 rounded bg-[#17243D] text-white text-[9px] font-semibold opacity-0 group-hover/extra:opacity-100 transition-opacity shadow-sm cursor-pointer"
                  >
                    Bebas X/Y
                  </button>
                )}
              </div>
            )}
            onAddCart={(item: FnbHeroSlideItem) => {
              setFnbPreviewQtys((prev) => ({ ...prev, [item.id]: (prev[item.id] ?? 0) + 1 }));
            }}
            onIncCart={(item: FnbHeroSlideItem) => {
              setFnbPreviewQtys((prev) => ({ ...prev, [item.id]: (prev[item.id] ?? 0) + 1 }));
            }}
            onDecCart={(item: FnbHeroSlideItem) => {
              setFnbPreviewQtys((prev) => ({
                ...prev,
                [item.id]: Math.max(0, (prev[item.id] ?? 0) - 1),
              }));
            }}
            onOpenCart={onOpenPreview}
            onUpdateSubLayerLayout={
              onUpdateBlock
                ? (patch) =>
                    onUpdateBlock(block.id, (prev) => ({
                      ...prev,
                      content: {
                        ...prev.content,
                        ...patch,
                      },
                    }))
                : undefined
            }
          />
        )}

        {block.type === 'interactive_box_showcase' && (
          <InteractiveBoxShowcase
            blockId={block.id}
            content={block.content}
            blockStyle={s}
            theme={theme}
            cartCheckout={cartCheckout}
            borderRadius={innerCardRadius}
            isEditor
            cartQtyMap={fnbPreviewQtys}
            onActiveItemChange={(itemId) => {
              setActiveItemIdByBlockId((prev) =>
                prev[block.id] === itemId ? prev : { ...prev, [block.id]: itemId }
              );
            }}
            onAddCart={(item: InteractiveBoxItem) => {
              setFnbPreviewQtys((prev) => ({ ...prev, [item.id]: (prev[item.id] ?? 0) + 1 }));
            }}
            onIncCart={(item: InteractiveBoxItem) => {
              setFnbPreviewQtys((prev) => ({ ...prev, [item.id]: (prev[item.id] ?? 0) + 1 }));
            }}
            onDecCart={(item: InteractiveBoxItem) => {
              setFnbPreviewQtys((prev) => ({
                ...prev,
                [item.id]: Math.max(0, (prev[item.id] ?? 0) - 1),
              }));
            }}
            onOpenCart={onOpenPreview}
          />
        )}

        {block.type === 'product_box_reveal' && (
          <ProductBoxReveal
            blockId={block.id}
            content={block.content}
            blockStyle={s}
            theme={theme}
            cartCheckout={cartCheckout}
            borderRadius={innerCardRadius}
            isEditor
            cartQtyMap={fnbPreviewQtys}
            onActiveItemChange={(itemId) => {
              setActiveItemIdByBlockId((prev) =>
                prev[block.id] === itemId ? prev : { ...prev, [block.id]: itemId }
              );
            }}
            onAddCart={(item: ProductBoxRevealItem) => {
              setFnbPreviewQtys((prev) => ({ ...prev, [item.id]: (prev[item.id] ?? 0) + 1 }));
            }}
            onIncCart={(item: ProductBoxRevealItem) => {
              setFnbPreviewQtys((prev) => ({ ...prev, [item.id]: (prev[item.id] ?? 0) + 1 }));
            }}
            onDecCart={(item: ProductBoxRevealItem) => {
              setFnbPreviewQtys((prev) => ({
                ...prev,
                [item.id]: Math.max(0, (prev[item.id] ?? 0) - 1),
              }));
            }}
            onOpenCart={onOpenPreview}
          />
        )}

        {block.type === 'mix_rasa' && (
          <MixRasaConfigurator
            blockId={block.id}
            content={block.content}
            blockStyle={s}
            theme={theme}
            cartCheckout={cartCheckout}
            borderRadius={innerCardRadius}
            isEditor
            onAddMixToCart={(payload) => {
              setFnbPreviewQtys((prev) => ({
                ...prev,
                [`mr_${block.id}`]: (prev[`mr_${block.id}`] ?? 0) + 1,
                [`mr_amt_${block.id}`]: (prev[`mr_amt_${block.id}`] ?? 0) + payload.unitPrice,
              }));
            }}
          />
        )}

        {block.type === 'orbit_menu_showcase' && (
          <OrbitMenuShowcase
            blockId={block.id}
            content={block.content}
            blockStyle={s}
            theme={theme}
            cartCheckout={cartCheckout}
            borderRadius={innerCardRadius}
            isEditor
            cartQtyMap={fnbPreviewQtys}
            onActiveItemChange={(itemId) => {
              setActiveItemIdByBlockId((prev) =>
                prev[block.id] === itemId ? prev : { ...prev, [block.id]: itemId }
              );
            }}
            onAddCart={(item: OrbitMenuItem) => {
              setFnbPreviewQtys((prev) => ({ ...prev, [item.id]: (prev[item.id] ?? 0) + 1 }));
            }}
            onIncCart={(item: OrbitMenuItem) => {
              setFnbPreviewQtys((prev) => ({ ...prev, [item.id]: (prev[item.id] ?? 0) + 1 }));
            }}
            onDecCart={(item: OrbitMenuItem) => {
              setFnbPreviewQtys((prev) => ({
                ...prev,
                [item.id]: Math.max(0, (prev[item.id] ?? 0) - 1),
              }));
            }}
            onOpenCart={onOpenPreview}
          />
        )}

        {block.type === 'slide_mix_rasa' && (
          <SlideMixRasaBlock
            blockId={block.id}
            content={block.content}
            blockStyle={s}
            theme={theme}
            cartCheckout={cartCheckout}
            borderRadius={innerCardRadius}
            isEditor
            onAddMixToCart={(payload) => {
              setFnbPreviewQtys((prev) => ({
                ...prev,
                [`mr_${block.id}`]: (prev[`mr_${block.id}`] ?? 0) + 1,
                [`mr_amt_${block.id}`]: (prev[`mr_amt_${block.id}`] ?? 0) + payload.unitPrice,
              }));
            }}
          />
        )}

        {block.type === 'cart_button' && (() => {
          const itemKey = `cb_${block.id}`;
          const qty = fnbPreviewQtys[itemKey] ?? 0;
          const synced = resolveStandaloneToolButtonStyle({
            blockId: block.id,
            blockOrderButtonId: block.content.actionOrderButtonId,
            cartCheckout,
            theme,
            fallbackLabel: block.content.cartButtonLabel?.trim() || undefined,
            fallbackBg: block.content.cartAccentColor?.trim() || undefined,
            fallbackIcon: 'shopping-bag',
            preferBlockBgOverCenter: Boolean(block.content.cartAccentColor?.trim()),
            blockExtraButtons: block.content.cardActionButtons?.extraButtons,
            blockButtonsLayout: block.content.cardActionButtons?.buttonsLayout,
          });
          const hasExtraCartBtns = synced.extraButtons.some((b) => b.enabled);
          const accent = synced.bgColor;
          const btnText = synced.textColor;
          const btnIcon = synced.icon;
          const showInfo = block.content.cartShowProductInfo !== false;
          const prodName = block.content.cartProductName?.trim() || 'Produk Pilihan';
          const prodDesc = block.content.cartProductDesc?.trim() || '';
          const prodPrice = block.content.cartProductPrice?.trim() || 'Rp 0';
          const btnLabel = synced.label;
          const hasCustomPad = synced.paddingX !== undefined || synced.paddingY !== undefined;
          const actionBtnStyle: React.CSSProperties = {
            backgroundColor: accent,
            color: btnText,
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

          return (
            <div className={hasExtraCartBtns && showInfo ? 'space-y-2.5 text-left' : 'flex items-center justify-between gap-2.5 text-left'}>
              {showInfo && (
                <div
                  data-canvas-sublayer="cart_product"
                  className="flex items-center gap-2.5 min-w-0 flex-1 rounded-lg"
                >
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
                <div
                  data-canvas-sublayer="cart_action"
                  className="w-full"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (interactionMode === 'pointer' && onSelectSubLayer) {
                      onSelectSubLayer(block.id, 'cart_action');
                    } else {
                      onSelectBlock(block.id);
                    }
                  }}
                >
                  <StandaloneToolActionBar synced={synced} isEditor />
                </div>
              ) : synced.enabled ? (
                <div
                  data-canvas-sublayer="cart_action"
                  className={`shrink-0 flex items-center rounded-full ${
                    !showInfo ? `w-full ${standaloneJustify}` : ''
                  }`}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (interactionMode === 'pointer' && onSelectSubLayer) {
                      onSelectSubLayer(block.id, 'cart_action');
                    } else {
                      onSelectBlock(block.id);
                    }
                  }}
                >
                  {qty > 0 && synced.linkedOrderBtn?.destination !== 'direct_wa' ? (
                    <div
                      style={{ borderColor: accent }}
                      className="inline-flex items-center gap-1.5 rounded-full border bg-white px-1.5 py-1 shadow-xs"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setFnbPreviewQtys((prev) => ({
                            ...prev,
                            [itemKey]: Math.max(0, (prev[itemKey] ?? 0) - 1),
                          }))
                        }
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
                        onClick={() =>
                          setFnbPreviewQtys((prev) => ({
                            ...prev,
                            [itemKey]: (prev[itemKey] ?? 0) + 1,
                          }))
                        }
                        style={{ backgroundColor: accent, color: btnText }}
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
                      onClick={() =>
                        setFnbPreviewQtys((prev) => ({
                          ...prev,
                          [itemKey]: (prev[itemKey] ?? 0) + 1,
                        }))
                      }
                      style={actionBtnStyle}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-full text-xs font-bold shadow-xs cursor-pointer hover:opacity-95 ${
                        !showInfo && !synced.iconOnly && synced.paddingX === undefined ? 'w-full' : ''
                      }`}
                    >
                      {btnIcon !== 'none' && (
                        <OrderButtonIcon
                          icon={btnIcon}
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
          );
        })()}

        {block.type === 'consult_button' && (
          <ConsultButtonCard
            block={block}
            accentFallback={theme.accentColor || '#059669'}
            cartCheckout={cartCheckout}
            theme={theme}
            onOpenConsult={(blk) => {
              onSelectBlock(blk.id);
              setActiveConsultView({ mode: 'consult', block: blk });
            }}
          />
        )}

        {block.type === 'showcase_card' && (() => {
          const cardVariant = block.content.cardVariant ?? 'news_banner';
          const bodyChildren = block.children ?? [];
          const footerChildren = block.content.cardFooterBlocks ?? [];
          const isDragOverBody =
            dragOverCardZone?.cardId === block.id && dragOverCardZone.zone === 'body';
          const isDragOverFooter =
            dragOverCardZone?.cardId === block.id && dragOverCardZone.zone === 'footer';
          const isDraggingAny =
            Boolean(dragState.draggedId && dragState.draggedId !== block.id) ||
            isDropTarget ||
            isDragOverBody ||
            isDragOverFooter;

          const showBodyDropZone =
            bodyChildren.length > 0 ||
            Boolean(block.content.cardHideDefaultContent) ||
            isDraggingAny;
          const isDualZoneVariant =
            cardVariant === 'membership_ticket' || cardVariant === 'event_poster';
          const showFooterDropZone =
            footerChildren.length > 0 ||
            (isDualZoneVariant &&
              (Boolean(block.content.cardHideDefaultFooter) || isDraggingAny)) ||
            (!isDualZoneVariant && (isDragOverFooter || Boolean(block.content.cardHideDefaultFooter)));

          const handleFooterZoneDrop = (e: React.DragEvent) => {
            e.preventDefault();
            e.stopPropagation();
            const existingId = e.dataTransfer.getData('application/lynk-existing-block');
            const newBlockType = e.dataTransfer.getData('application/lynk-block-type') as BlockType;
            const blockPreset = e.dataTransfer.getData('application/lynk-block-preset');
            const sectionId = e.dataTransfer.getData('application/lynk-section-id');
            const itemTemplateId = e.dataTransfer.getData('application/lynk-item-template-id');
            if (existingId && existingId !== block.id) {
              onMoveBlockToCardFooter?.(existingId, block.id);
            } else if (newBlockType) {
              onDropNewBlockToCardFooter?.(
                block.id,
                newBlockType,
                isToolBlockPreset(blockPreset) ? blockPreset : undefined
              );
            } else if (sectionId) {
              onDropSectionToCardFooter?.(sectionId, block.id);
            } else if (itemTemplateId) {
              onDropItemTemplateToCardFooter?.(itemTemplateId, block.id);
            }
            setDragState({ draggedId: null, targetId: null, position: null });
            setDragOverRoot(false);
            setDragOverCardZone(null);
          };

          const handleBodyZoneDrop = (e: React.DragEvent) => {
            e.preventDefault();
            e.stopPropagation();
            setDragOverCardZone(null);
            handleBlockDrop(e, block.id, 'inside');
          };

          const bodyZoneTextColor =
            cardVariant === 'membership_ticket' || cardVariant === 'activity_post'
              ? theme.textColor
              : block.content.cardTextColor || '#FFFFFF';
          const footerZoneTextColor = block.content.cardTextColor || '#FFFFFF';

          const bodySlotNode = showBodyDropZone ? (
            <div
              data-card-drop-zone="body"
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (dragState.draggedId === block.id) return;
                if (!isDragOverBody) {
                  setDragOverCardZone({ cardId: block.id, zone: 'body' });
                }
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                  setDragOverCardZone((prev) =>
                    prev?.cardId === block.id && prev.zone === 'body' ? null : prev
                  );
                }
              }}
              onDrop={handleBodyZoneDrop}
              className={`w-full space-y-1.5 rounded-lg transition-all ${
                isDragOverBody
                  ? 'ring-2 ring-dashed ring-emerald-500 bg-emerald-500/10 p-1.5'
                  : bodyChildren.length === 0
                  ? 'mt-1'
                  : 'pt-1'
              }`}
            >
              {bodyChildren.map((child) =>
                renderBlockContent(child, depth + 1, bodyZoneTextColor)
              )}
              {(bodyChildren.length === 0 || isDragOverBody) && (
                <div
                  className={`py-2 px-2 text-center text-[10px] font-medium rounded-lg border border-dashed select-none transition-colors ${
                    isDragOverBody
                      ? 'border-emerald-500 text-emerald-700 bg-emerald-50/90'
                      : cardVariant === 'membership_ticket' || cardVariant === 'activity_post'
                      ? 'border-slate-300 text-slate-400 bg-slate-50/60'
                      : 'border-white/45 text-white/80 bg-black/10'
                  }`}
                >
                  {isDragOverBody
                    ? 'Lepas komponen ke Zona Atas kartu'
                    : 'Tarik & lepas komponen ke Zona Atas (gambar, teks, icon...)'}
                </div>
              )}
            </div>
          ) : undefined;

          const footerSlotNode = showFooterDropZone ? (
            <div
              data-card-drop-zone="footer"
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (dragState.draggedId === block.id) return;
                if (!isDragOverFooter) {
                  setDragOverCardZone({ cardId: block.id, zone: 'footer' });
                }
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                  setDragOverCardZone((prev) =>
                    prev?.cardId === block.id && prev.zone === 'footer' ? null : prev
                  );
                }
              }}
              onDrop={handleFooterZoneDrop}
              className={`w-full space-y-1.5 rounded-lg transition-all ${
                isDragOverFooter
                  ? 'ring-2 ring-dashed ring-white bg-white/15 p-1'
                  : ''
              }`}
            >
              {footerChildren.map((child) =>
                renderBlockContent(child, depth + 1, footerZoneTextColor)
              )}
              {(footerChildren.length === 0 || isDragOverFooter) && (
                <div
                  className={`py-1.5 px-2 text-center text-[10px] font-medium rounded-md border border-dashed select-none transition-colors ${
                    isDragOverFooter
                      ? 'border-white text-white bg-white/20'
                      : 'border-white/45 text-white/85 bg-black/10'
                  }`}
                >
                  {isDragOverFooter
                    ? 'Lepas komponen ke Strip Bawah'
                    : '+ Tarik keranjang / tombol / icon ke Strip Bawah'}
                </div>
              )}
            </div>
          ) : undefined;

          const scKey = `sc_${block.id}`;
          const allCardChildrenMap = new Map<string, BuilderBlock>();
          for (const ch of bodyChildren) allCardChildrenMap.set(ch.id, ch);
          for (const ch of footerChildren) allCardChildrenMap.set(ch.id, ch);
          const unifiedOrder = resolveShowcaseCardUnifiedOrder(block);
          return (
            <ShowcaseCardView
              blockId={block.id}
              content={block.content}
              theme={theme}
              cartCheckout={cartCheckout}
              borderRadius={innerCardRadius}
              blockStyle={s}
              isEditor
              cartQty={fnbPreviewQtys[scKey] ?? 0}
              onAddCart={() => {
                setFnbPreviewQtys((prev) => ({ ...prev, [scKey]: (prev[scKey] ?? 0) + 1 }));
              }}
              onIncCart={() => {
                setFnbPreviewQtys((prev) => ({ ...prev, [scKey]: (prev[scKey] ?? 0) + 1 }));
              }}
              onDecCart={() => {
                setFnbPreviewQtys((prev) => ({
                  ...prev,
                  [scKey]: Math.max(0, (prev[scKey] ?? 0) - 1),
                }));
              }}
              enableSubLayerClick={interactionMode === 'pointer'}
              selectedSubLayerId={!hideSelectionIndicators && isSelected ? selectedSubLayerId : null}
              onSelectSubLayer={(subId) => onSelectSubLayer?.(block.id, subId)}
              bodySlot={bodySlotNode}
              footerSlot={footerSlotNode}
              unifiedOrder={unifiedOrder}
              renderChildById={(childId) => {
                const ch = allCardChildrenMap.get(childId);
                if (!ch) return null;
                return renderBlockContent(ch, depth + 1, bodyZoneTextColor);
              }}
            />
          );
        })()}

        {block.type === 'back_button' && (() => {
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
              className="w-full flex"
              style={{
                justifyContent:
                  s.align === 'center' ? 'center' : s.align === 'right' ? 'flex-end' : 'flex-start',
              }}
            >
              <button
                type="button"
                data-canvas-sublayer="back_label"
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
                className="inline-flex items-center gap-1.5 font-bold shadow-xs cursor-pointer"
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
        })()}

        {/* Universal Product Elements & Cart Overlay on ANY Standalone Tool/Card */}
        {(() => {
          const uc = resolveUniversalCartMeta(block, theme);
          const hasStandalonePe =
            !isProductBlockType(block.type) &&
            Boolean(
              block.content.productElements?.show &&
                Object.values(block.content.productElements.show).some((v) => v === true)
            );
          if (!uc && !hasStandalonePe) return null;

          const peVis = resolveProductElementsVisibility(block.content, block.type);
          const peData = resolveProductElementData(
            {
              title: uc?.name || block.content.universalCartName || block.content.text,
              price: uc?.price || block.content.universalCartPrice,
              image: uc?.image || block.content.universalCartImage || block.content.src,
              unitSold: uc?.unitSold,
            },
            block.content,
            peVis
          );
          const peTypo = resolveProductTypography(s, block.content, theme);
          const accent = uc?.accentColor || theme.accentColor;

          if (!uc) {
            return (
              <div
                data-canvas-sublayer="universal_product_meta"
                style={peTypo.container}
                className="mt-2 pt-2 border-t border-black/10 space-y-1.5 px-1 rounded-md"
              >
                {peVis.title && peData.title && block.type !== 'text' && (
                  <div style={peTypo.title} className="text-xs font-bold leading-snug">
                    {peData.title}
                  </div>
                )}
                {peVis.price && peData.price && (
                  <div style={{ color: accent, ...peTypo.price }} className="text-xs font-extrabold tabular-nums">
                    {peData.price}
                  </div>
                )}
                <ProductMetaSupplement
                  vis={peVis}
                  data={peData}
                  typo={peTypo}
                  accentColor={accent}
                  compact
                />
              </div>
            );
          }

          const ucSynced = resolveStandaloneToolButtonStyle({
            blockId: block.id,
            blockOrderButtonId: block.content.actionOrderButtonId,
            cartCheckout,
            theme,
            fallbackLabel: uc.buttonLabel,
            fallbackBg: uc.accentColor,
            fallbackIcon: 'shopping-cart',
            preferBlockBgOverCenter: Boolean(block.content.universalCartAccentColor?.trim()),
            blockExtraButtons: block.content.cardActionButtons?.extraButtons,
            blockButtonsLayout: block.content.cardActionButtons?.buttonsLayout,
          });
          const ucHasExtras = ucSynced.extraButtons.some((b) => b.enabled);
          const qty = fnbPreviewQtys[uc.compositeKey] ?? 0;
          const ucHasPad = ucSynced.paddingX !== undefined || ucSynced.paddingY !== undefined;
          const ucBtnStyle: React.CSSProperties = {
            backgroundColor: ucSynced.bgColor,
            color: ucSynced.textColor,
            ...(ucSynced.iconOnly
              ? ucHasPad
                ? {
                    paddingLeft: ucSynced.paddingX ?? 8,
                    paddingRight: ucSynced.paddingX ?? 8,
                    paddingTop: ucSynced.paddingY ?? 8,
                    paddingBottom: ucSynced.paddingY ?? 8,
                  }
                : { width: 32, height: 32, padding: 0 }
              : {
                  paddingLeft: ucSynced.paddingX ?? 10,
                  paddingRight: ucSynced.paddingX ?? 10,
                  paddingTop: ucSynced.paddingY ?? 4,
                  paddingBottom: ucSynced.paddingY ?? 4,
                }),
          };
          return (
            <div
              data-canvas-sublayer="universal_cart"
              style={peTypo.container}
              onClick={(e) => {
                e.stopPropagation();
                if (onSelectSubLayer) {
                  onSelectSubLayer(block.id, 'universal_cart');
                } else {
                  onSelectBlock(block.id);
                }
              }}
              className="mt-2 pt-2 border-t border-black/10 space-y-1.5 px-1 rounded-md"
            >
              <ProductMetaSupplement
                vis={peVis}
                data={peData}
                typo={peTypo}
                accentColor={ucSynced.bgColor}
                compact
                skip={{ rating: Boolean(uc.showUnitSold && !peData.ratingText) }}
              />
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="min-w-0 text-left">
                  {peVis.price && (
                    <div
                      className="text-xs font-extrabold tabular-nums"
                      style={{ color: ucSynced.bgColor, ...peTypo.price }}
                    >
                      {uc.price}
                    </div>
                  )}
                  {uc.showUnitSold && peVis.rating && (
                    <div style={peTypo.meta} className="text-[10px] opacity-70 tabular-nums">
                      {uc.unitSold} terjual
                    </div>
                  )}
                </div>
                {peVis.cta &&
                  (ucSynced.hasAnyVisibleButton && ucHasExtras ? (
                    <StandaloneToolActionBar synced={ucSynced} isEditor dense inline />
                  ) : ucSynced.enabled ? (
                    qty > 0 && ucSynced.destination !== 'direct_wa' ? (
                      <div
                        style={{ borderColor: ucSynced.bgColor }}
                        className="inline-flex items-center gap-1 rounded-full border bg-white px-1 py-0.5 text-[#0F172A] shadow-xs"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setFnbPreviewQtys((prev) => ({
                              ...prev,
                              [uc.compositeKey]: Math.max(0, (prev[uc.compositeKey] ?? 0) - 1),
                            }))
                          }
                          className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-[11px] font-bold min-w-[16px] text-center tabular-nums">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setFnbPreviewQtys((prev) => ({
                              ...prev,
                              [uc.compositeKey]: (prev[uc.compositeKey] ?? 0) + 1,
                            }))
                          }
                          style={{ backgroundColor: ucSynced.bgColor, color: ucSynced.textColor }}
                          className="w-5 h-5 rounded-full flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        aria-label={ucSynced.label}
                        onClick={() =>
                          setFnbPreviewQtys((prev) => ({
                            ...prev,
                            [uc.compositeKey]: (prev[uc.compositeKey] ?? 0) + 1,
                          }))
                        }
                        style={ucBtnStyle}
                        className="inline-flex items-center justify-center gap-1 rounded-full text-[11px] font-bold shadow-xs cursor-pointer"
                      >
                        {ucSynced.icon !== 'none' && (
                          <OrderButtonIcon
                            icon={ucSynced.icon}
                            className="w-3 h-3 shrink-0"
                            style={{ color: ucSynced.iconColor }}
                          />
                        )}
                        {!ucSynced.iconOnly && <span>{ucSynced.label}</span>}
                      </button>
                    )
                  ) : null)}
              </div>
            </div>
          );
        })()}

        {/* UI Standar Semua Card & Blok: Alat Bawah / Zona B (non-studio multi-item) & Bebas X/Y */}
        {(() => {
          const primaryItems = getBlockPrimaryItems(block);
          const activeItemId = activeItemIdByBlockId[block.id] ?? primaryItems[0]?.id;
          const activePrimaryItem =
            primaryItems.find((it, idx) => String(it.id || idx) === String(activeItemId)) ??
            primaryItems[0];
          const nonStudioItemExtras: BuilderBlock[] =
            block.type !== 'floating_product_studio' && Array.isArray(activePrimaryItem?.extraBlocks)
              ? activePrimaryItem.extraBlocks
              : [];
          const studioActiveItemExtras: BuilderBlock[] =
            block.type === 'floating_product_studio' && Array.isArray(activePrimaryItem?.extraBlocks)
              ? activePrimaryItem.extraBlocks
              : [];
          const topSlotList = Array.isArray(block.content.topSlotBlocks)
            ? block.content.topSlotBlocks
            : [];

          const flowExtras = [
            ...nonStudioItemExtras.filter((ch) => !ch.content.freePosition?.enabled),
            ...standardFooterTools.filter((ch) => !ch.content.freePosition?.enabled),
          ];
          const freeExtras = [
            ...topSlotList.filter((ch) => Boolean(ch.content.freePosition?.enabled)),
            ...studioActiveItemExtras.filter((ch) => Boolean(ch.content.freePosition?.enabled)),
            ...nonStudioItemExtras.filter((ch) => Boolean(ch.content.freePosition?.enabled)),
            ...standardFooterTools.filter((ch) => Boolean(ch.content.freePosition?.enabled)),
          ];
          return (
            <>
              {flowExtras.length > 0 && (
                <div
                  data-block-footer-tools="1"
                  style={{ borderTopColor: unifiedDividerColor }}
                  className={`${
                    isZeroPadCard ? 'px-3.5 pb-3.5 pt-2.5' : 'mt-2.5 pt-2.5'
                  } border-t space-y-2`}
                >
                  {flowExtras.map((footerChild) => (
                    <div key={footerChild.id} className="relative group/extra">
                      {renderBlockContent(footerChild, depth + 1, nextInheritedTextColor)}
                      {onUpdateBlock && (isSelected || selectedId === footerChild.id) && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onUpdateBlock(footerChild.id, (prev) => ({
                              ...prev,
                              content: {
                                ...prev.content,
                                freePosition: { enabled: true, x: 50, y: 80, zIndex: 30 },
                              },
                            }));
                          }}
                          title="Ubah elemen tambahan ini menjadi Melayang (Bebas X/Y) di dalam kartu"
                          className="absolute -top-2 right-1 z-35 px-1.5 py-0.5 rounded bg-[#17243D] text-white text-[9px] font-semibold opacity-0 group-hover/extra:opacity-100 transition-opacity shadow-sm cursor-pointer"
                        >
                          Bebas X/Y
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {freeExtras.map((freeChild) => {
                const isDraggingFree =
                  freeChildDrag?.parentId === block.id && freeChildDrag.childId === freeChild.id;
                const posX = isDraggingFree
                  ? freeChildDrag.x
                  : freeChild.content.freePosition?.x ?? 50;
                const posY = isDraggingFree
                  ? freeChildDrag.y
                  : freeChild.content.freePosition?.y ?? 50;
                const posZ = isDraggingFree
                  ? 48
                  : freeChild.content.freePosition?.zIndex ?? 30;
                return (
                  <div
                    key={freeChild.id}
                    data-free-child-id={freeChild.id}
                    onPointerDown={(e) => startFreeChildPointerDrag(block.id, freeChild, e)}
                    style={{
                      position: 'absolute',
                      left: `${posX}%`,
                      top: `${posY}%`,
                      transform: 'translate(-50%, -50%)',
                      zIndex: posZ,
                      maxWidth: '92%',
                    }}
                    className={`group/free cursor-grab active:cursor-grabbing ${
                      isDraggingFree ? 'ring-2 ring-[#00C98A] rounded-lg' : ''
                    }`}
                  >
                    {onUpdateBlock && (isSelected || selectedId === freeChild.id) && (
                      <div
                        onPointerDown={(e) => e.stopPropagation()}
                        className="absolute -top-5 left-1/2 -translate-x-1/2 z-40 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#17243D] text-white text-[9px] font-semibold whitespace-nowrap opacity-0 group-hover/free:opacity-100 transition-opacity shadow-md"
                      >
                        <Move className="w-2.5 h-2.5 text-[#00C98A]" />
                        <span>Geser Bebas</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onUpdateBlock(freeChild.id, (prev) => ({
                              ...prev,
                              content: {
                                ...prev.content,
                                freePosition: {
                                  ...(prev.content.freePosition ?? { x: 50, y: 80 }),
                                  enabled: false,
                                },
                              },
                            }));
                          }}
                          className="ml-1 px-1 rounded bg-white/15 hover:bg-white/25 text-emerald-300 cursor-pointer"
                        >
                          Susun Rapi
                        </button>
                      </div>
                    )}
                    {renderBlockContent(freeChild, depth + 1, nextInheritedTextColor)}
                  </div>
                );
              })}
            </>
          );
        })()}

        </div>

        {isDropTarget && dragState.position === 'after' && (
          isHorizontalParent ? (
            <div className="pointer-events-none absolute top-0 bottom-0 -right-1.5 z-40 flex flex-col items-center justify-center">
              <div className="w-1 h-full bg-[#00C98A] rounded-full shadow-sm" />
              <span className="absolute -top-5 right-0 px-1.5 py-0.5 rounded bg-[#17243D] text-white text-[9px] font-bold whitespace-nowrap shadow-md">
                {formatDropIndicatorLabel('after', block.label || BLOCK_TYPE_NAMES[block.type] || 'Blok', true)}
              </span>
            </div>
          ) : (
            <div className="relative mt-1.5 pointer-events-none z-40">
              <div className="h-1 bg-[#00C98A] rounded-full shadow-xs transition-all" />
              <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded bg-[#17243D] text-white text-[9px] font-bold whitespace-nowrap shadow-md">
                {formatDropIndicatorLabel('after', block.label || BLOCK_TYPE_NAMES[block.type] || 'Blok', false)}
              </span>
            </div>
          )
        )}
      </div>
    );
  };

  return (
    <main
      onClick={() => onSelectBlock(null)}
      className="flex-1 bg-[#F0F5FA] flex flex-col overflow-hidden relative"
    >
      {/* Workspace Toolbar: Kiri (Halaman) | Tengah (Desain · Flow) | Kanan (iOS · Android) */}
      <div
        onClick={(e) => e.stopPropagation()}
        data-canvas-toolbar="1"
        className="h-12 px-4 sm:px-5 bg-white border-b border-[#DCE5EF] grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-[12px] text-slate-700 shrink-0 relative z-20"
      >
        {/* Kiri: Navigasi Halaman (+ aksi Salin/Tempel kontekstual bila aktif) */}
        <div
          data-canvas-page-bar="1"
          role="group"
          aria-label="Navigasi Halaman"
          className="flex items-center gap-1.5 min-w-0 max-w-full overflow-x-auto no-scrollbar justify-self-start"
        >
          <div className="inline-flex items-center gap-1 bg-slate-100/85 border border-slate-200/60 rounded-xl p-1 shrink-0">
            <button
              type="button"
              onClick={() => onSelectSubPage?.(null)}
              title={label('canvas.toolbar.home', 'Beranda')}
              aria-label={label('canvas.toolbar.home', 'Beranda')}
              aria-pressed={activeSubPageId === null}
              className={`h-7 px-2.5 inline-flex items-center justify-center gap-1.5 rounded-lg text-[11.5px] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 ${
                activeSubPageId === null
                  ? 'bg-white text-slate-900 font-semibold shadow-[0_1px_2px_rgba(15,23,42,0.06)] ring-1 ring-slate-200/70'
                  : 'text-slate-500 font-medium hover:text-slate-800 hover:bg-white/60'
              }`}
            >
              <Home
                className={`w-3.5 h-3.5 shrink-0 ${
                  activeSubPageId === null ? 'text-emerald-600' : 'text-current'
                }`}
              />
              <span className="hidden xl:inline">{label('canvas.toolbar.home', 'Beranda')}</span>
            </button>
            {pages.map((pg) => (
              <button
                key={pg.id}
                type="button"
                onClick={() => onSelectSubPage?.(pg.id)}
                className={`inline-flex items-center gap-1.5 px-3 h-7 rounded-lg text-[11.5px] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 ${
                  activeSubPageId === pg.id
                    ? 'bg-white text-slate-900 font-semibold shadow-[0_1px_2px_rgba(15,23,42,0.06)] ring-1 ring-slate-200/70'
                    : 'text-slate-500 font-medium hover:text-slate-800 hover:bg-white/60'
                }`}
              >
                <span className="max-w-[120px] truncate">{pg.title}</span>
              </button>
            ))}
          </div>

          {((onCopyBlock && selectedId) || (onPasteBlock && canPaste)) && (
            <div className="flex items-center gap-1 shrink-0">
              {onCopyBlock && selectedId && (
                <button
                  type="button"
                  onClick={() => onCopyBlock(selectedId)}
                  title="Salin komponen terpilih (Ctrl+C)"
                  aria-label="Salin"
                  className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors duration-150 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40"
                >
                  <ClipboardCopy className="w-4 h-4" />
                </button>
              )}

              {onPasteBlock && canPaste && (
                <button
                  type="button"
                  onClick={onPasteBlock}
                  title="Tempel komponen (Ctrl+V)"
                  aria-label="Tempel"
                  className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition-colors duration-150 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40"
                >
                  <ClipboardPaste className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Tengah: Switcher Desain | Flow */}
        <div
          role="group"
          aria-label="Mode Kerja Kanvas (Desain & Flow)"
          className="inline-flex items-center gap-1 bg-slate-100/85 border border-slate-200/60 rounded-xl p-1 shrink-0 justify-self-center"
        >
          <button
            type="button"
            data-editor-phone-os="design"
            aria-pressed={!isWideViewport && editorCanvasView === 'design'}
            onClick={() => {
              setEditorCanvasView('design');
              try {
                window.localStorage.setItem('editor_canvas_view_mode', 'design');
              } catch {
                // ignore storage errors
              }
              if (isWideViewport) handleSelectPresetWidth('mobile');
            }}
            title="Mode Desain (kanvas memanjang ke bawah agar mudah menyusun seluruh halaman)"
            className={`h-7 px-3 inline-flex items-center justify-center gap-1.5 rounded-lg text-[11.5px] font-semibold transition-all duration-150 shrink-0 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 ${
              !isWideViewport && editorCanvasView === 'design'
                ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.06)] ring-1 ring-slate-200/70'
                : 'text-slate-500 hover:text-slate-800 hover:bg-white/60'
            }`}
          >
            <Smartphone
              className={`w-3.5 h-3.5 shrink-0 ${
                !isWideViewport && editorCanvasView === 'design'
                  ? 'text-emerald-600'
                  : 'text-current'
              }`}
            />
            <span>Desain</span>
          </button>

          <button
            type="button"
            data-editor-phone-os="flow"
            aria-pressed={editorCanvasView === 'flow'}
            onClick={() => {
              setEditorCanvasView('flow');
              try {
                window.localStorage.setItem('editor_canvas_view_mode', 'flow');
              } catch {
                // ignore storage errors
              }
            }}
            title="Mode Flow (peta alur halaman, navigasi, dan order WhatsApp)"
            className={`h-7 px-3 inline-flex items-center justify-center gap-1.5 rounded-lg text-[11.5px] font-semibold transition-all duration-150 shrink-0 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 ${
              editorCanvasView === 'flow'
                ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.06)] ring-1 ring-slate-200/70'
                : 'text-slate-500 hover:text-slate-800 hover:bg-white/60'
            }`}
          >
            <GitBranch
              className={`w-3.5 h-3.5 shrink-0 ${
                editorCanvasView === 'flow' ? 'text-emerald-600' : 'text-current'
              }`}
            />
            <span>Flow</span>
          </button>
        </div>

        {/* Kanan: Simulasi Perangkat iOS & Android (menggantikan posisi Auto 100%) */}
        <div
          role="group"
          aria-label="Simulasi Perangkat (iOS & Android)"
          className="inline-flex items-center gap-1 bg-slate-100/85 border border-slate-200/60 rounded-xl p-1 shrink-0 justify-self-end"
        >
          <button
            type="button"
            data-editor-phone-os="ios"
            aria-pressed={!isWideViewport && editorCanvasView === 'ios'}
            onClick={() => {
              setEditorCanvasView('ios');
              try {
                window.localStorage.setItem('editor_canvas_view_mode', 'ios');
              } catch {
                // ignore storage errors
              }
              if (isWideViewport) handleSelectPresetWidth('mobile');
            }}
            title="Mode iOS (tinggi HP iPhone tetap, hanya isi halaman yang di-scroll)"
            className={`h-7 px-2.5 inline-flex items-center justify-center gap-1.5 rounded-lg text-[11.5px] font-semibold transition-all duration-150 shrink-0 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 ${
              !isWideViewport && editorCanvasView === 'ios'
                ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.06)] ring-1 ring-slate-200/70'
                : 'text-slate-500 hover:text-slate-800 hover:bg-white/60'
            }`}
          >
            <AppleOsGlyph className="w-3.5 h-3.5 shrink-0" />
            <span>iOS</span>
          </button>

          <button
            type="button"
            data-editor-phone-os="android"
            aria-pressed={!isWideViewport && editorCanvasView === 'android'}
            onClick={() => {
              setEditorCanvasView('android');
              try {
                window.localStorage.setItem('editor_canvas_view_mode', 'android');
              } catch {
                // ignore storage errors
              }
              if (isWideViewport) handleSelectPresetWidth('mobile');
            }}
            title="Mode Android (tinggi HP Android tetap, hanya isi halaman yang di-scroll)"
            className={`h-7 px-2.5 inline-flex items-center justify-center gap-1.5 rounded-lg text-[11.5px] font-semibold transition-all duration-150 shrink-0 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 ${
              !isWideViewport && editorCanvasView === 'android'
                ? 'bg-white text-emerald-700 shadow-[0_1px_2px_rgba(15,23,42,0.06)] ring-1 ring-slate-200/70'
                : 'text-slate-500 hover:text-slate-800 hover:bg-white/60'
            }`}
          >
            <AndroidOsGlyph
              className={`w-3.5 h-3.5 shrink-0 ${
                !isWideViewport && editorCanvasView === 'android'
                  ? 'text-emerald-600'
                  : 'text-current'
              }`}
            />
            <span>Android</span>
          </button>
        </div>
      </div>

      {/* Canvas Viewport Wrapper (non-scrolling anchor untuk Zoom mengambang di kanan HP) */}
      <div className="relative flex-1 min-h-0 flex overflow-hidden">
      {/* Scrollable Canvas Area (Zoom scales Canvas only; tight top gap so full phone fits cleanly) */}
      <div
        ref={scrollAreaRef}
        className={`flex-1 overflow-auto px-4 ${
          editorCanvasView === 'flow'
            ? 'p-0'
            : isInnerScrollPhone
            ? 'pt-2.5 pb-2.5'
            : 'pt-3 pb-10'
        }`}
      >
        {editorCanvasView === 'flow' && project ? (
          <CanvasFlowView
            projectId={projectId || 'editor'}
            project={project}
            activeSubPageId={activeSubPageId}
            zoom={zoom}
            onUpdateFlowConfig={onUpdateFlowConfig}
            onOpenOrderHubTab={onOpenOrderHubTab}
            onOpenPageDesign={(pageId) => {
              onSelectSubPage?.(pageId);
              setActiveDeviceFlowScreen(null);
              setDeviceFlowSubPageId(null);
              setEditorCanvasView('design');
              try {
                window.localStorage.setItem('editor_canvas_view_mode', 'design');
              } catch {
                // ignore storage errors
              }
            }}
            onInspectScreenInDevice={(os, screenId, subPageId) => {
              if (screenId === 'subpages' && subPageId) {
                onSelectSubPage?.(subPageId);
                setDeviceFlowSubPageId(subPageId);
              } else {
                setDeviceFlowSubPageId(null);
              }
              setActiveDeviceFlowScreen(screenId);
              if (screenId === 'splash') {
                setReplaySplashNonce((n) => n + 1);
              }
              setEditorCanvasView(os);
              try {
                window.localStorage.setItem('editor_canvas_view_mode', os);
              } catch {
                // ignore storage errors
              }
              if (isWideViewport) handleSelectPresetWidth('mobile');
            }}
            onAddSubPage={onAddSubPage}
          />
        ) : (
        <div
          ref={zoomStageRef}
          data-canvas-zoom-stage
          data-canvas-zoom={Math.round(zoom * 100)}
          style={{
            width: `${Math.round(frameWidth * zoom)}px`,
            height: `${Math.round(
              (isFixedEditorPhone
                ? frameHeight
                : isDesignFixedTopPhone
                ? designPhoneHeight
                : measuredFrameHeight) * zoom
            )}px`,
            margin: '0 auto',
          }}
          className="relative shrink-0"
        >
        <div
          ref={canvasFrameRef}
          data-canvas-frame
          data-canvas-mode={hideSelectionIndicators ? 'clean' : interactionMode}
          data-canvas-view={isWideViewport ? 'wide' : editorCanvasView}
          style={{
            width: `${frameWidth}px`,
            ...(!isWideViewport && (editorCanvasView === 'ios' || editorCanvasView === 'android')
              ? { height: `${frameHeight}px` }
              : isDesignFixedTopPhone
              ? { height: `${designPhoneHeight}px` }
              : { minHeight: `${Math.max(640, frameHeight)}px` }),
            transform: `scale(${zoom})`,
            transformOrigin: 'top left',
            backgroundColor: isWideViewport ? theme.canvasBg : '#0F172A',
            color: theme.textColor,
          }}
          onDragOver={(e) => {
            e.preventDefault();
            autoScrollEdgeContainer(
              !isWideViewport ? canvasRootRef.current : scrollAreaRef.current,
              e.clientY
            );
            setDragOverRoot(true);
          }}
          onDragLeave={(e) => {
            if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
            setDragOverRoot(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            setDragOverRoot(false);
            setDragState({ draggedId: null, targetId: null, position: null, isHorizontal: false });

            const payload = readUnifiedDragPayload(e.dataTransfer);
            clearActiveDragSession();

            if (payload.existingBlockId) {
              if (onMoveBlockToRoot) {
                onMoveBlockToRoot(payload.existingBlockId);
              } else if (blocks.length > 0) {
                const lastId = blocks[blocks.length - 1].id;
                if (payload.existingBlockId !== lastId) {
                  onReorderBlock(payload.existingBlockId, lastId, 'after');
                }
              }
            } else if (payload.newBlockType) {
              onDropNewBlock(
                payload.newBlockType,
                undefined,
                'inside',
                isToolBlockPreset(payload.blockPreset) ? payload.blockPreset : undefined
              );
            } else if (payload.sectionId) {
              onDropSection(payload.sectionId);
            } else if (payload.itemTemplateId) {
              onDropItemTemplate?.(payload.itemTemplateId);
            }
          }}
          className={`shadow-[0_24px_65px_rgba(15,23,42,0.22)] transition-all shrink-0 overflow-clip ${
            isWideViewport
              ? 'rounded-2xl border border-[#DCE5EF] bg-white'
              : editorCanvasView === 'ios'
              ? 'rounded-[46px] bg-[#141821] p-[8px] border border-[#2D3548] flex flex-col'
              : editorCanvasView === 'android'
              ? 'rounded-[32px] bg-[#14171E] p-[7px] border border-[#2C3342] flex flex-col'
              : 'rounded-[36px] bg-[#17243D] p-[7px] border border-[#223456] flex flex-col'
          } ${dragOverRoot ? 'ring-4 ring-[#00C98A]/40' : ''}`}
        >
          {/* Device Header: Desktop/Wide Browser Bar, or Fixed Top Bezel for Tall Desain mode */}
          {isWideViewport ? (
            <div className="h-9 px-4 bg-[#F0F5FA] border-b border-[#DCE5EF] flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#00C98A]" />
              </div>
              <div className="flex-1 max-w-sm mx-auto px-3 py-1 rounded-md bg-white border border-[#DCE5EF] text-[11px] text-[#5B708B] text-center truncate font-mono">
                halaman-anda.lynk.id
              </div>
              <span className="text-[10px] font-medium text-[#8FA4BF] font-mono tabular-nums shrink-0">
                {frameWidth}×{frameHeight}
              </span>
            </div>
          ) : editorCanvasView === 'design' ? (
            <div className="pt-1.5 pb-2 flex items-center justify-center gap-2 bg-[#17243D] shrink-0">
              <div className="w-12 h-1 rounded-full bg-[#2B3F66]" />
              <div className="w-1.5 h-1.5 rounded-full bg-[#2B3F66]" />
            </div>
          ) : null}

          {/* Inner Page Content */}
          {(() => {
            const resolvedTopPad =
              advanceOptions.pageTopPadding ?? (blocks[0]?.style.fullBleed ? 0 : 12);
            const showNavbar = bottomNavbar.enabled && enabledNavItems.length > 0;
            const navMetrics = resolveNavbarMetrics(bottomNavbar);
            const isRoundedOrFloating = navMetrics.floating || navMetrics.borderRadius > 0;

            const collectNestedBlocks = (list: BuilderBlock[]): BuilderBlock[] => {
              const acc: BuilderBlock[] = [];
              list.forEach((b) => {
                acc.push(b);
                if (b.children?.length) acc.push(...collectNestedBlocks(b.children));
                if (b.content.topSlotBlocks?.length) {
                  acc.push(...collectNestedBlocks(b.content.topSlotBlocks));
                }
                if (b.content.actionSheetBlocks?.length) {
                  acc.push(...collectNestedBlocks(b.content.actionSheetBlocks));
                }
                if (b.content.cardFooterBlocks?.length) {
                  acc.push(...collectNestedBlocks(b.content.cardFooterBlocks));
                }
                const rec = b.content as Record<string, unknown>;
                for (const key of MULTI_ITEM_CONTENT_KEYS) {
                  const arr = rec[key];
                  if (!Array.isArray(arr)) continue;
                  for (const entry of arr as { extraBlocks?: BuilderBlock[] }[]) {
                    if (Array.isArray(entry?.extraBlocks) && entry.extraBlocks.length) {
                      acc.push(...collectNestedBlocks(entry.extraBlocks));
                    }
                  }
                }
              });
              return acc;
            };
            const allFlatCanvasBlocks = collectNestedBlocks(blocks);
            const canvasFloatingCart = resolveProjectFloatingCartConfig(
              blocks,
              bottomNavbar.items,
              pages
            );
            const floatingCartRenderData = (() => {
              if (!canvasFloatingCart) return null;
              const fnbBlocks = allFlatCanvasBlocks.filter((b) => b.type === 'fnb_catalog');
              const fnbSliderBlocks = allFlatCanvasBlocks.filter(
                (b) => b.type === 'fnb_hero_slider' && b.content.fnbSliderEnableCart !== false
              );
              const culinarySliderBlocks = allFlatCanvasBlocks.filter(
                (b) =>
                  b.type === 'culinary_spin_slider' &&
                  b.content.culinaryShowCartButton !== false
              );
              const studioSliderBlocks = allFlatCanvasBlocks.filter(
                (b) =>
                  b.type === 'floating_product_studio' &&
                  b.content.studioShowCartButton !== false
              );
              const boxShowcaseBlocks = allFlatCanvasBlocks.filter(
                (b) =>
                  b.type === 'interactive_box_showcase' &&
                  b.content.boxShowcaseShowCartButton !== false
              );
              const boxRevealBlocks = allFlatCanvasBlocks.filter(
                (b) =>
                  b.type === 'product_box_reveal' &&
                  b.content.boxRevealShowCartButton !== false &&
                  b.content.boxRevealFloatingCartEnabled !== false
              );
              const mixRasaBlocks = allFlatCanvasBlocks.filter(
                (b) =>
                  (b.type === 'mix_rasa' && b.content.mixRasaFloatingCartEnabled !== false) ||
                  (b.type === 'slide_mix_rasa' && b.content.slideMixFloatingCartEnabled !== false)
              );
              const orbitMenuBlocks = allFlatCanvasBlocks.filter(
                (b) =>
                  b.type === 'orbit_menu_showcase' &&
                  b.content.orbitMenuShowCartButton !== false &&
                  b.content.orbitMenuFloatingCartEnabled !== false
              );
              const cartBtnBlocks = allFlatCanvasBlocks.filter((b) => b.type === 'cart_button');
              const showcaseCartBlocks = allFlatCanvasBlocks.filter(
                (b) =>
                  b.type === 'showcase_card' &&
                  (b.content.cardVariant === 'popout_product' ||
                    b.content.cardVariant === 'store_card') &&
                  Boolean(b.content.cardEnableCart) &&
                  !b.content.universalCartEnabled
              );
              const universalCartBlocks = allFlatCanvasBlocks.filter(
                (b) => resolveUniversalCartMeta(b, theme) !== null
              );
              const fnbItems = fnbBlocks.flatMap((b) => b.content.fnbItems ?? []);
              const fnbSliderItems = fnbSliderBlocks.flatMap(
                (b) => b.content.fnbSliderItems ?? []
              );
              const culinarySliderItems = culinarySliderBlocks.flatMap(
                (b) => b.content.culinarySpinItems ?? []
              );
              const studioSliderItems = studioSliderBlocks.flatMap(
                (b) => b.content.floatingStudioItems ?? []
              );
              const boxShowcaseItems = boxShowcaseBlocks.flatMap(
                (b) => b.content.boxShowcaseItems ?? []
              );
              const boxRevealItems = boxRevealBlocks.flatMap(
                (b) => b.content.boxRevealItems ?? []
              );
              const orbitMenuItems = orbitMenuBlocks.flatMap(
                (b) => b.content.orbitMenuItems ?? []
              );
              const fnbCount = fnbItems.reduce(
                (sum, it) => sum + (fnbPreviewQtys[it.id] ?? 0),
                0
              );
              const fnbSliderCount = fnbSliderItems.reduce(
                (sum, it) => sum + (fnbPreviewQtys[it.id] ?? 0),
                0
              );
              const culinaryCount = culinarySliderItems.reduce(
                (sum, it) => sum + (fnbPreviewQtys[it.id] ?? 0),
                0
              );
              const studioCount = studioSliderItems.reduce(
                (sum, it) => sum + (fnbPreviewQtys[it.id] ?? 0),
                0
              );
              const boxShowcaseCount = boxShowcaseItems.reduce(
                (sum, it) => sum + (fnbPreviewQtys[it.id] ?? 0),
                0
              );
              const boxRevealCount = boxRevealItems.reduce(
                (sum, it) => sum + (fnbPreviewQtys[it.id] ?? 0),
                0
              );
              const orbitMenuCount = orbitMenuItems.reduce(
                (sum, it) => sum + (fnbPreviewQtys[it.id] ?? 0),
                0
              );
              const mixRasaCount = mixRasaBlocks.reduce(
                (sum, mb) => sum + (fnbPreviewQtys[`mr_${mb.id}`] ?? 0),
                0
              );
              const mixRasaAmount = mixRasaBlocks.reduce(
                (sum, mb) => sum + (fnbPreviewQtys[`mr_amt_${mb.id}`] ?? 0),
                0
              );
              const cbCount = cartBtnBlocks.reduce(
                (sum, cb) => sum + (fnbPreviewQtys[`cb_${cb.id}`] ?? 0),
                0
              );
              const scCount = showcaseCartBlocks.reduce(
                (sum, sc) => sum + (fnbPreviewQtys[`sc_${sc.id}`] ?? 0),
                0
              );
              const ucCount = universalCartBlocks.reduce(
                (sum, ub) => sum + (fnbPreviewQtys[`uc_${ub.id}`] ?? 0),
                0
              );
              const activeCount =
                fnbCount +
                fnbSliderCount +
                culinaryCount +
                studioCount +
                boxShowcaseCount +
                boxRevealCount +
                orbitMenuCount +
                mixRasaCount +
                cbCount +
                scCount +
                ucCount;
              const pricedEntries: Array<{ price: string; qty: number }> = [
                ...fnbItems.map((it) => ({ price: it.price, qty: fnbPreviewQtys[it.id] ?? 0 })),
                ...fnbSliderItems.map((it) => ({
                  price: it.price,
                  qty: fnbPreviewQtys[it.id] ?? 0,
                })),
                ...culinarySliderItems.map((it) => ({
                  price: it.price,
                  qty: fnbPreviewQtys[it.id] ?? 0,
                })),
                ...studioSliderItems.map((it) => ({
                  price: it.price,
                  qty: fnbPreviewQtys[it.id] ?? 0,
                })),
                ...boxShowcaseItems.map((it) => ({
                  price: it.price,
                  qty: fnbPreviewQtys[it.id] ?? 0,
                })),
                ...boxRevealItems.map((it) => ({
                  price: it.price,
                  qty: fnbPreviewQtys[it.id] ?? 0,
                })),
                ...orbitMenuItems.map((it) => ({
                  price: it.price,
                  qty: fnbPreviewQtys[it.id] ?? 0,
                })),
                ...cartBtnBlocks.map((cb) => ({
                  price: cb.content.cartProductPrice || '0',
                  qty: fnbPreviewQtys[`cb_${cb.id}`] ?? 0,
                })),
                ...showcaseCartBlocks.map((sc) => ({
                  price: sc.content.cardPrice || '0',
                  qty: fnbPreviewQtys[`sc_${sc.id}`] ?? 0,
                })),
                ...universalCartBlocks.map((ub) => ({
                  price: String(resolveUniversalCartMeta(ub, theme)?.price ?? 0),
                  qty: fnbPreviewQtys[`uc_${ub.id}`] ?? 0,
                })),
              ];
              const activeAmount = fnbPriceSum(pricedEntries) + mixRasaAmount;

              const sourceBlk = allFlatCanvasBlocks.find(
                (b) => b.id === canvasFloatingCart.sourceBlockId
              );
              const isPosPreview =
                activeCount === 0 &&
                Boolean(
                  selectedId &&
                    (selectedId === canvasFloatingCart.sourceBlockId ||
                      fnbBlocks.some((b) => b.id === selectedId) ||
                      fnbSliderBlocks.some((b) => b.id === selectedId) ||
                      culinarySliderBlocks.some((b) => b.id === selectedId) ||
                      studioSliderBlocks.some((b) => b.id === selectedId) ||
                      boxShowcaseBlocks.some((b) => b.id === selectedId) ||
                      boxRevealBlocks.some((b) => b.id === selectedId) ||
                      orbitMenuBlocks.some((b) => b.id === selectedId) ||
                      mixRasaBlocks.some((b) => b.id === selectedId) ||
                      cartBtnBlocks.some((b) => b.id === selectedId) ||
                      showcaseCartBlocks.some((b) => b.id === selectedId) ||
                      universalCartBlocks.some((b) => b.id === selectedId))
                );

              const displayCount = activeCount > 0 ? activeCount : isPosPreview ? 1 : 0;
              const previewUnitPrice =
                sourceBlk?.type === 'fnb_catalog'
                  ? sourceBlk.content.fnbItems?.[0]?.price || '0'
                  : sourceBlk?.type === 'fnb_hero_slider'
                  ? sourceBlk.content.fnbSliderItems?.[0]?.price || '0'
                  : sourceBlk?.type === 'culinary_spin_slider'
                  ? sourceBlk.content.culinarySpinItems?.[0]?.price || '0'
                  : sourceBlk?.type === 'floating_product_studio'
                  ? sourceBlk.content.floatingStudioItems?.[0]?.price || '0'
                  : sourceBlk?.type === 'interactive_box_showcase'
                  ? sourceBlk.content.boxShowcaseItems?.[0]?.price || '0'
                  : sourceBlk?.type === 'product_box_reveal'
                  ? sourceBlk.content.boxRevealItems?.[0]?.price || '0'
                  : sourceBlk?.type === 'orbit_menu_showcase'
                  ? sourceBlk.content.orbitMenuItems?.[0]?.price || '0'
                  : sourceBlk?.type === 'mix_rasa'
                  ? String(
                      (sourceBlk.content.mixRasaFlavors ?? [])
                        .slice(0, sourceBlk.content.mixRasaSliceCount ?? 2)
                        .reduce((s, f) => s + parseMixRasaPrice(f.price), 0)
                    )
                  : sourceBlk?.type === 'slide_mix_rasa'
                  ? String(
                      (sourceBlk.content.slideMixFlavors ?? [])
                        .slice(0, 2)
                        .reduce((s, f) => s + parseMixRasaPrice(f.price), 0)
                    )
                  : sourceBlk?.type === 'cart_button'
                  ? sourceBlk.content.cartProductPrice || '0'
                  : sourceBlk?.type === 'showcase_card'
                  ? sourceBlk.content.cardPrice || '0'
                  : sourceBlk
                  ? String(resolveUniversalCartMeta(sourceBlk, theme)?.price ?? 0)
                  : '0';
              const displayAmount =
                activeCount > 0
                  ? activeAmount
                  : isPosPreview
                  ? fnbPriceSum([{ price: previewUnitPrice, qty: 1 }])
                  : 0;

              if (displayCount <= 0) return null;
              return {
                count: displayCount,
                totalAmount: displayAmount,
                position: canvasFloatingCart.position,
                offsetY: canvasFloatingCart.offsetY,
                bgColor: canvasFloatingCart.bg || theme.accentColor,
                actionLabel: canvasFloatingCart.label,
              };
            })();

            const editorSlug = (projectTitle || 'halaman-anda')
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/^-+|-+$/g, '');
            const editorSubSlug = activeSubPage
              ? (activeSubPage.title || 'halaman')
                  .toLowerCase()
                  .replace(/[^a-z0-9]+/g, '-')
                  .replace(/^-+|-+$/g, '')
              : '';
            const editorDisplayUrl = activeSubPage
              ? `toko.app/${editorSlug || 'beranda'}/${editorSubSlug || 'halaman'}`
              : `toko.app/${editorSlug || 'halaman-anda'}`;

            const isFixedMobileFrame =
              !isWideViewport && (editorCanvasView === 'ios' || editorCanvasView === 'android');
            const activeNativeOs: 'ios' | 'android' =
              editorCanvasView === 'android' ? 'android' : 'ios';

            const firstVisibleCanvasBlock =
              !activeSubPage && !activeConsultView
                ? blocks.find((b) => b.style?.visibility !== 'hidden') ?? null
                : null;
            const editorFirstBlockAbsorbsTopInset = Boolean(
              editorIosOverlayInset > 0 &&
                firstVisibleCanvasBlock &&
                resolvedTopPad <= 6 &&
                (firstVisibleCanvasBlock.style.fullBleed ||
                  firstVisibleCanvasBlock.type === 'hero_profile' ||
                  firstVisibleCanvasBlock.type === 'fnb_hero_slider')
            );

            return (
              <div
                style={
                  isFixedMobileFrame
                    ? {
                        backgroundColor: editorChromeColors.topBg,
                        backgroundImage: `linear-gradient(to bottom, ${editorChromeColors.topBg} 0%, ${editorChromeColors.topBg} 50%, ${editorChromeColors.bottomBg} 50%, ${editorChromeColors.bottomBg} 100%)`,
                        isolation: 'isolate',
                      }
                    : undefined
                }
                className={
                  isWideViewport
                    ? 'flex flex-col'
                    : isFixedMobileFrame
                    ? `relative flex-1 min-h-0 flex flex-col overflow-hidden ${
                        editorCanvasView === 'ios' ? 'rounded-[38px]' : 'rounded-[25px]'
                      }`
                    : 'relative flex-1 min-h-0 flex flex-col overflow-hidden rounded-[28px] bg-white'
                }
              >
                {isFixedMobileFrame && (
                  <PhoneNativeTopChrome
                    os={activeNativeOs}
                    topChromeBg={editorChromeColors.topBg}
                    displayUrl={editorDisplayUrl}
                    androidShowUrlBar={true}
                    overlayMode={editorIosOverlayInset > 0}
                    isScrolledPastHero={editorScrolledPastHero}
                    scrolledBg={theme.canvasBg || '#FFFFFF'}
                  />
                )}
                <div
                  className={
                    !isWideViewport
                      ? 'flex-1 min-h-0 relative overflow-hidden flex flex-col mobile-sim-viewport'
                      : 'flex flex-col'
                  }
                >
                  {isFixedMobileFrame && activeDeviceFlowScreen !== null && project ? (
                    <div className="flex-1 min-h-0 relative overflow-hidden flex flex-col">
                      <PageRuntimeRenderer
                        key={`${projectId || 'editor'}-${activeNativeOs}-${activeDeviceFlowScreen}-${deviceFlowSubPageId ?? 'home'}`}
                        projectId={projectId || 'editor'}
                        project={project}
                        mode="embedded_preview"
                        viewportWidth={frameWidth - 16}
                        viewportHeight={Math.max(540, frameHeight - 16)}
                        topSafeInsetPx={editorIosOverlayInset}
                        mobileTouchScroll={true}
                        initialSubPageId={
                          activeDeviceFlowScreen === 'subpages'
                            ? deviceFlowSubPageId ?? pages[0]?.id ?? null
                            : null
                        }
                        previewFlowScreen={activeDeviceFlowScreen}
                        replaySplashNonce={replaySplashNonce}
                        alwaysShowFloatingPreview={activeDeviceFlowScreen === 'order_popup'}
                        onChromeColorsChange={(colors) => {
                          setEditorChromeColors((prev) =>
                            prev.topBg === colors.topBg && prev.bottomBg === colors.bottomBg
                              ? prev
                              : { topBg: colors.topBg, bottomBg: colors.bottomBg }
                          );
                          setEditorScrolledPastHero(Boolean(colors.scrolledPastHero));
                        }}
                      />
                    </div>
                  ) : (
                  <div
                    ref={canvasRootRef}
                    onScroll={
                      editorIosOverlayInset > 0
                        ? (e) => {
                            const el = e.currentTarget;
                            let threshold = 10;
                            if (editorFirstBlockAbsorbsTopInset && firstVisibleCanvasBlock) {
                              const firstEl = el.querySelector<HTMLElement>(
                                `[data-block-id="${CSS.escape(firstVisibleCanvasBlock.id)}"]`
                              );
                              if (firstEl) {
                                threshold = Math.max(
                                  16,
                                  firstEl.offsetHeight - editorIosOverlayInset - 8
                                );
                              }
                            }
                            const nextPast = el.scrollTop > threshold;
                            setEditorScrolledPastHero((prev) =>
                              prev === nextPast ? prev : nextPast
                            );
                          }
                        : undefined
                    }
                    onPointerMove={(e) => {
                      if (!onCursorMove || !canvasRootRef.current) return;
                      const now = performance.now();
                      if (now - lastCursorEmitRef.current < 35) return;
                      lastCursorEmitRef.current = now;
                      const rect = canvasRootRef.current.getBoundingClientRect();
                      if (rect.width <= 0) return;
                      const xRatio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                      const yPx = Math.max(
                        0,
                        Math.round(
                          (e.clientY - rect.top) / Math.max(0.1, zoom) +
                            (!isWideViewport ? canvasRootRef.current.scrollTop : 0)
                        )
                      );
                      onCursorMove({
                        xRatio,
                        yPx,
                        subPageId: activeSubPageId ?? null,
                      });
                    }}
                    onPointerLeave={() => {
                      setHoveredBlockId(null);
                      onCursorLeave?.();
                    }}
                    onMouseLeave={() => setHoveredBlockId(null)}
                    style={{
                      backgroundColor: theme.canvasBg,
                      color: theme.textColor,
                      fontFamily: resolveCssFontFamily(theme.fontFamily),
                      paddingTop: `${
                        editorFirstBlockAbsorbsTopInset
                          ? resolvedTopPad
                          : resolvedTopPad + editorIosOverlayInset
                      }px`,
                      paddingBottom: showNavbar
                        ? '0px'
                        : advanceOptions.pageViewportLock && !activeConsultView && !activeSubPage
                        ? '12px'
                        : isWideViewport
                        ? '48px'
                        : '32px',
                      ...(!isWideViewport
                        ? {}
                        : {
                            minHeight: `${Math.max(580, frameHeight - 36)}px`,
                          }),
                    }}
                    className={
                      !isWideViewport
                        ? `flex-1 min-h-0 ${
                            advanceOptions.pageViewportLock && !activeConsultView && !activeSubPage
                              ? 'overflow-y-auto'
                              : 'overflow-y-auto'
                          } overflow-x-clip no-scrollbar flex flex-col justify-between relative`
                        : 'flex flex-col justify-between relative'
                    }
                  >
                {(() => {
                  const globalConsult = resolveGlobalConsultCenter({
                    title: projectTitle || '',
                    theme,
                    blocks,
                    pages,
                    bottomNavbar,
                    cartCheckout,
                  });
                  const globalCombined = resolveGlobalCombinedCenter({
                    title: projectTitle || '',
                    theme,
                    blocks,
                    pages,
                    bottomNavbar,
                    cartCheckout,
                  });
                  const activeCheckoutTrack = resolveCheckoutTrack(cartCheckout);
                  const isConsultTrackOnly = activeCheckoutTrack === 'konsultasi_admin';
                  const effectiveShopFloat = isConsultTrackOnly ? null : floatingCartRenderData;
                  const consultFloat = resolveProjectFloatingConsultConfig(
                    blocks,
                    bottomNavbar.items,
                    pages,
                    globalConsult
                  );
                  const hasShopFloat = Boolean(effectiveShopFloat);
                  const hasConsultFloat = Boolean(consultFloat);
                  const useCombinedFloat =
                    activeCheckoutTrack === 'kombinasi' ||
                    globalCombined.mode === 'always' ||
                    (globalCombined.mode !== 'off' && hasShopFloat && hasConsultFloat);

                  return (
                    <>
                      {/* Top-anchored floating bar (hidden while viewing consult/combined subpage) */}
                      {!activeConsultView &&
                        (useCombinedFloat ? (
                          isTopFloatingCartPosition(globalCombined.position) && (
                            <CombinedFloatingCapsule
                              cartCount={floatingCartRenderData?.count ?? 0}
                              cartTotal={floatingCartRenderData?.totalAmount ?? 0}
                              config={globalCombined}
                              positioning="sticky"
                              onOpenCombined={() => setActiveConsultView({ mode: 'combined' })}
                            />
                          )
                        ) : (
                          <>
                            {effectiveShopFloat &&
                              isTopFloatingCartPosition(effectiveShopFloat.position) && (
                                <FnbFloatingCartCapsule
                                  count={effectiveShopFloat.count}
                                  totalAmount={effectiveShopFloat.totalAmount}
                                  position={effectiveShopFloat.position}
                                  offsetY={effectiveShopFloat.offsetY}
                                  bgColor={effectiveShopFloat.bgColor}
                                  actionLabel={effectiveShopFloat.actionLabel}
                                  displayConfig={cartCheckout?.floatingCartDisplay}
                                  onClick={onOpenPreview}
                                />
                              )}
                            {consultFloat && isTopFloatingCartPosition(consultFloat.position) && (
                              <ConsultFloatingCapsule
                                label={consultFloat.label}
                                subtitle={consultFloat.subtitle}
                                actionLabel={consultFloat.actionLabel}
                                bgColor={consultFloat.bgColor}
                                textColor={consultFloat.textColor}
                                position={consultFloat.position}
                                offsetY={consultFloat.offsetY}
                                questionCount={consultFloat.questionCount}
                                positioning="sticky"
                                onClick={() => {
                                  if (consultFloat.block) onSelectBlock(consultFloat.block.id);
                                  setActiveConsultView({
                                    mode: 'consult',
                                    block: consultFloat.block,
                                  });
                                }}
                              />
                            )}
                          </>
                        ))}

                      {/* Sub-page automatic Back Header Bar preview */}
                      {!activeConsultView && activeSubPage && activeSubPage.showBackButton !== false && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="px-4 py-2.5 border-b border-black/10 flex items-center justify-between gap-2 bg-white/80 backdrop-blur-xs shrink-0"
                        >
                          <button
                            type="button"
                            onClick={() => onSelectSubPage?.(null)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#0F172A] text-xs font-bold cursor-pointer"
                          >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            <span>{activeSubPage.backButtonLabel || 'Kembali'}</span>
                          </button>
                          <span className="text-xs font-bold truncate opacity-80">
                            {activeSubPage.title}
                          </span>
                        </div>
                      )}

                      {(() => {
                        const isViewportLock =
                          Boolean(advanceOptions.pageViewportLock) &&
                          !activeConsultView &&
                          !activeSubPage;
                        const hasRootCardStack = blocks.some(
                          (b) =>
                            b.style?.visibility !== 'hidden' &&
                            b.type === 'container' &&
                            b.content.containerLayoutMode === 'card_stack_3d'
                        );
                        return (
                          <div
                            data-viewport-lock={isViewportLock ? '1' : undefined}
                            className={
                              isViewportLock
                                ? `flex-1 min-h-0 flex flex-col${
                                    !hasRootCardStack && blocks.length > 0 ? ' justify-center' : ''
                                  }`
                                : 'flex-1 pb-6'
                            }
                          >
                            {activeConsultView ? (
                              <div
                                onClick={(e) => e.stopPropagation()}
                                className="w-full max-w-[576px] mx-auto px-3.5 pt-2 pb-8"
                              >
                                {activeConsultView.mode === 'combined' ? (
                                  <CombinedFullPageView
                                    cartItems={[]}
                                    combinedConfig={globalCombined}
                                    consultConfig={globalConsult}
                                    cartCheckout={cartCheckout}
                                    fallbackWaNumber={fallbackWaNumber}
                                    businessName={projectTitle}
                                    shopIntro={cartCheckout?.whatsappIntro}
                                    isItemPreview
                                    onBack={() => setActiveConsultView(null)}
                                  />
                                ) : (
                                  <ConsultFullPageView
                                    block={activeConsultView.block}
                                    globalConsult={globalConsult}
                                    fallbackWaNumber={fallbackWaNumber}
                                    businessName={projectTitle}
                                    onBack={() => setActiveConsultView(null)}
                                  />
                                )}
                              </div>
                            ) : blocks.length === 0 ? (
                              <div className="w-full max-w-[576px] mx-auto px-4">
                                <div className="my-16 py-12 px-6 rounded-2xl border-2 border-dashed border-slate-300 text-center space-y-3">
                                  <div className="w-10 h-10 rounded-full bg-[#EFF7F4] text-emerald-600 mx-auto flex items-center justify-center">
                                    <Plus className="w-5 h-5" />
                                  </div>
                                  {isVisible('canvas.empty.title') && (
                                    <div className="text-sm font-semibold">
                                      {label('canvas.empty.title', 'Kanvas Masih Kosong')}
                                    </div>
                                  )}
                                  {isVisible('canvas.empty.desc') && (
                                    <p className="text-xs opacity-70 leading-relaxed">
                                      {label(
                                        'canvas.empty.desc',
                                        'Pilih komponen dari panel Alat atau Blok di sebelah kiri untuk mulai menyusun halaman.'
                                      )}
                                    </p>
                                  )}
                                </div>
                              </div>
                            ) : (
                              <>
                                {blocks.map((block) => {
                                  const node = renderBlockContent(
                                    block,
                                    0,
                                    undefined,
                                    false,
                                    false,
                                    editorFirstBlockAbsorbsTopInset &&
                                      block.id === firstVisibleCanvasBlock?.id
                                      ? editorIosOverlayInset
                                      : 0
                                  );
                                  if (!isViewportLock) return node;
                                  const isStackRoot =
                                    block.type === 'container' &&
                                    block.content.containerLayoutMode === 'card_stack_3d';
                                  return (
                                    <div
                                      key={block.id}
                                      className={
                                        hasRootCardStack && isStackRoot
                                          ? 'my-auto w-full shrink-0'
                                          : 'w-full shrink-0'
                                      }
                                    >
                                      {node}
                                    </div>
                                  );
                                })}
                            {(dragState.draggedId || dragOverRoot) && (
                              <div
                                data-canvas-root-drop="1"
                                onDragOver={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  setDragOverRoot(true);
                                }}
                                onDrop={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  const payload = readUnifiedDragPayload(e.dataTransfer);
                                  clearActiveDragSession();
                                  setDragState({
                                    draggedId: null,
                                    targetId: null,
                                    position: null,
                                    isHorizontal: false,
                                  });
                                  setDragOverRoot(false);
                                  if (payload.existingBlockId) {
                                    if (onMoveBlockToRoot) {
                                      onMoveBlockToRoot(payload.existingBlockId);
                                    } else if (blocks.length > 0) {
                                      const lastId = blocks[blocks.length - 1].id;
                                      if (payload.existingBlockId !== lastId) {
                                        onReorderBlock(payload.existingBlockId, lastId, 'after');
                                      }
                                    }
                                  } else if (payload.newBlockType) {
                                    onDropNewBlock(payload.newBlockType, undefined, 'inside');
                                  } else if (payload.sectionId) {
                                    onDropSection(payload.sectionId);
                                  } else if (payload.itemTemplateId) {
                                    onDropItemTemplate?.(payload.itemTemplateId);
                                  }
                                }}
                                className="mx-4 mt-2 py-2.5 px-3 rounded-xl border-2 border-dashed border-[#00C98A] bg-[#ECFDF6] text-[#065F46] text-[10.5px] font-bold text-center"
                              >
                                Lepas di sini untuk pindah ke Halaman Utama
                              </div>
                            )}
                          </>
                        )}
                      </div>
                        );
                      })()}

                      {/* Bottom-anchored floating bar */}
                      {!activeConsultView &&
                        (useCombinedFloat ? (
                          !isTopFloatingCartPosition(globalCombined.position) && (
                            <CombinedFloatingCapsule
                              cartCount={floatingCartRenderData?.count ?? 0}
                              cartTotal={floatingCartRenderData?.totalAmount ?? 0}
                              config={globalCombined}
                              positioning="sticky"
                              onOpenCombined={() => setActiveConsultView({ mode: 'combined' })}
                            />
                          )
                        ) : (
                          <>
                            {consultFloat &&
                              !isTopFloatingCartPosition(consultFloat.position) && (
                                <ConsultFloatingCapsule
                                  label={consultFloat.label}
                                  subtitle={consultFloat.subtitle}
                                  actionLabel={consultFloat.actionLabel}
                                  bgColor={consultFloat.bgColor}
                                  textColor={consultFloat.textColor}
                                  position={consultFloat.position}
                                  offsetY={consultFloat.offsetY}
                                  questionCount={consultFloat.questionCount}
                                  extraBottomOffset={
                                    Boolean(effectiveShopFloat) &&
                                    !isTopFloatingCartPosition(effectiveShopFloat?.position)
                                      ? 64
                                      : 0
                                  }
                                  positioning="sticky"
                                  onClick={() => {
                                    if (consultFloat.block) onSelectBlock(consultFloat.block.id);
                                    setActiveConsultView({
                                      mode: 'consult',
                                      block: consultFloat.block,
                                    });
                                  }}
                                />
                              )}
                            {effectiveShopFloat &&
                              !isTopFloatingCartPosition(effectiveShopFloat.position) && (
                                <FnbFloatingCartCapsule
                                  count={effectiveShopFloat.count}
                                  totalAmount={effectiveShopFloat.totalAmount}
                                  position={effectiveShopFloat.position}
                                  offsetY={effectiveShopFloat.offsetY}
                                  bgColor={effectiveShopFloat.bgColor}
                                  actionLabel={effectiveShopFloat.actionLabel}
                                  displayConfig={cartCheckout?.floatingCartDisplay}
                                  onClick={onOpenPreview}
                                />
                              )}
                          </>
                        ))}
                    </>
                  );
                })()}

                {showNavbar && (
                  <div
                    style={{ paddingBottom: `${navMetrics.bottomOffset}px` }}
                    className="sticky bottom-0 z-20 shrink-0 pointer-events-none"
                  >
                    {/* Pratinjau Modal Bottom Sheet dari Navbar */}
                    {activeEditorNavItem && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        style={{
                          backgroundColor: theme.cardBg,
                          color: theme.textColor,
                          borderColor: theme.borderColor,
                          marginBottom: `${navMetrics.sheetGapBottom}px`,
                          marginLeft: `${navMetrics.sheetMarginX}px`,
                          marginRight: `${navMetrics.sheetMarginX}px`,
                        }}
                        className={`pointer-events-auto border shadow-2xl overflow-hidden transition-[margin] duration-150 ${
                          navMetrics.sheetGapBottom > 0 || navMetrics.sheetMarginX > 0
                            ? 'rounded-[20px]'
                            : 'rounded-t-[20px] rounded-b-none'
                        }`}
                      >
                        <div
                          className="pt-2 pb-2 px-3.5 border-b flex flex-col items-center gap-1.5"
                          style={{ borderColor: theme.borderColor }}
                        >
                          <div className="w-9 h-1 rounded-full bg-slate-300/80" />
                          <div className="w-full flex items-center justify-between gap-2">
                            <div className="min-w-0 flex items-center gap-1.5">
                              <span className="text-xs font-bold truncate">
                                {activeEditorNavItem.sheetTitle?.trim() || activeEditorNavItem.label}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[9px] font-bold uppercase tracking-wider shrink-0">
                                Bottom Sheet
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenNavSheetId(null);
                                if (navIdWithSelectedChild) {
                                  onOpenNavbarSettings(activeEditorNavItem.id);
                                }
                              }}
                              title="Tutup modal sheet"
                              className="p-1 rounded-full hover:bg-slate-200/60 opacity-75 hover:opacity-100 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <div
                          style={{ padding: `${navMetrics.sheetPadding}px` }}
                          className="max-h-[340px] overflow-y-auto space-y-2"
                        >
                          {activeEditorNavItem.children.length > 0 ? (
                            activeEditorNavItem.children.map((child) =>
                              renderBlockContent(child, 1)
                            )
                          ) : (
                            <div className="py-5 px-3 text-center text-[11px] opacity-65 border border-dashed border-slate-300 rounded-xl">
                              Sheet <strong>{activeEditorNavItem.label}</strong> masih kosong — tambahkan elemen di panel kanan.
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Floating / Pinned Bottom Navbar */}
                    {navMetrics.layoutStyle === 'icon_tiles' ? (
                      <nav
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenNavbarSettings();
                        }}
                        style={{ gap: `${navMetrics.tileGap}px` }}
                        className="pointer-events-none flex items-center justify-center flex-wrap px-2 transition-all"
                      >
                        {enabledNavItems.map((item) => {
                          const isSheetOpen =
                            activeEditorNavItem?.id === item.id && item.action === 'sheet';
                          const isHome = item.action === 'scroll_top' || item.id === 'nav_home';
                          const isItemActive =
                            isSheetOpen ||
                            (!activeEditorNavItem && isHome) ||
                            activeCurvedNavId === item.id;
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
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveCurvedNavId(item.id);
                                onOpenNavbarSettings(item.id);
                                if (item.action === 'scroll_top') {
                                  setOpenNavSheetId(null);
                                  if (activeCanvasCategoryFilter?.tabBlockId === '__bottom_navbar__') {
                                    setActiveCanvasCategoryFilter(null);
                                  }
                                  scrollAreaRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                                } else if (item.action === 'category') {
                                  setOpenNavSheetId(null);
                                  handleNavbarCategorySelectInCanvas(item);
                                } else if (item.action === 'sheet') {
                                  setOpenNavSheetId((prev) =>
                                    prev === item.id ? null : item.id
                                  );
                                } else {
                                  setOpenNavSheetId(null);
                                }
                              }}
                              title={item.label || 'Menu'}
                              aria-label={item.label || 'Menu'}
                              style={{
                                minWidth: `${navMetrics.tileSize}px`,
                                minHeight: `${navMetrics.tileSize}px`,
                                padding: navMetrics.showLabels ? '6px 10px' : '0px',
                                borderRadius: `${navMetrics.borderRadius}px`,
                                backgroundColor: bottomNavbar.barBg,
                                color: isItemActive ? bottomNavbar.accentColor : bottomNavbar.textColor,
                                border: `1px solid ${bottomNavbar.borderColor}`,
                                boxShadow: navMetrics.shadowCss,
                              }}
                              className={`pointer-events-auto flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-transform hover:scale-[1.04] active:scale-95 ${
                                inspectorMode === 'navbar'
                                  ? 'ring-2 ring-emerald-500'
                                  : 'hover:ring-1 hover:ring-emerald-400/70'
                              }`}
                            >
                              <ButtonGlyph
                                icon={displayIcon}
                                iconUrl={displayIconUrl}
                                variant={displayVariant}
                                style={{
                                  width: `${navMetrics.iconSize}px`,
                                  height: `${navMetrics.iconSize}px`,
                                  color: isItemActive
                                    ? bottomNavbar.accentColor
                                    : bottomNavbar.textColor,
                                }}
                                className="shrink-0"
                              />
                              {navMetrics.showLabels && (
                                <span
                                  style={{
                                    fontSize: `${navMetrics.labelSize}px`,
                                    color:
                                      isSheetOpen || isHome
                                        ? bottomNavbar.accentColor
                                        : bottomNavbar.textColor,
                                  }}
                                  className="leading-tight font-semibold truncate max-w-[68px]"
                                >
                                  {item.label || 'Menu'}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </nav>
                    ) : navMetrics.layoutStyle === 'curved_notch' ? (
                      <CurvedNotchNavbar
                        bottomNavbar={bottomNavbar}
                        navMetrics={navMetrics}
                        items={enabledNavItems}
                        activeItemId={
                          (activeCurvedNavId &&
                            enabledNavItems.some((i) => i.id === activeCurvedNavId) &&
                            activeCurvedNavId) ||
                          (bottomNavbar.activeItemId &&
                            enabledNavItems.some((i) => i.id === bottomNavbar.activeItemId) &&
                            bottomNavbar.activeItemId) ||
                          enabledNavItems.find(
                            (i) => i.action === 'scroll_top' || i.id === 'nav_home'
                          )?.id ||
                          enabledNavItems[0].id
                        }
                        widthStyle={`${navMetrics.barWidthPercent}%`}
                        maxWidthStyle="540px"
                        onNavClick={(e) => {
                          e.stopPropagation();
                          onOpenNavbarSettings();
                        }}
                        onItemClick={(item, e) => {
                          e.stopPropagation();
                          setActiveCurvedNavId(item.id);
                          onOpenNavbarSettings(item.id);
                          if (item.action === 'scroll_top') {
                            setOpenNavSheetId(null);
                            if (activeCanvasCategoryFilter?.tabBlockId === '__bottom_navbar__') {
                              setActiveCanvasCategoryFilter(null);
                            }
                            scrollAreaRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                          } else if (item.action === 'category') {
                            setOpenNavSheetId(null);
                            handleNavbarCategorySelectInCanvas(item);
                          } else if (item.action === 'sheet') {
                            setOpenNavSheetId((prev) => (prev === item.id ? null : item.id));
                          } else {
                            setOpenNavSheetId(null);
                          }
                        }}
                      />
                    ) : (
                      <nav
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenNavbarSettings();
                        }}
                        style={{
                          width: `${navMetrics.barWidthPercent}%`,
                          margin: '0 auto',
                          paddingTop: `${navMetrics.barPaddingY}px`,
                          paddingBottom: `${navMetrics.barPaddingY}px`,
                          borderRadius: `${navMetrics.borderRadius}px`,
                          backgroundColor: bottomNavbar.barBg,
                          color: bottomNavbar.textColor,
                          boxShadow: navMetrics.shadowCss,
                          ...(isRoundedOrFloating
                            ? { border: `1px solid ${bottomNavbar.borderColor}` }
                            : { borderTop: `1px solid ${bottomNavbar.borderColor}` }),
                        }}
                        className={`pointer-events-auto px-1.5 transition-all ${
                          inspectorMode === 'navbar'
                            ? 'ring-2 ring-emerald-500 ring-inset'
                            : 'hover:ring-1 hover:ring-emerald-400/70'
                        }`}
                      >
                        <div
                          style={{
                            gridTemplateColumns: `repeat(${enabledNavItems.length}, minmax(0, 1fr))`,
                          }}
                          className="grid items-end gap-0.5 max-w-[540px] mx-auto"
                        >
                          {enabledNavItems.map((item) => {
                            const isCenterHome =
                              bottomNavbar.centerStyle === 'elevated' &&
                              (item.action === 'scroll_top' || item.id === 'nav_home');
                            const isSheetOpen =
                              activeEditorNavItem?.id === item.id && item.action === 'sheet';
                            const isItemActive =
                              isSheetOpen ||
                              isCenterHome ||
                              activeCurvedNavId === item.id;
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

                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveCurvedNavId(item.id);
                                  onOpenNavbarSettings(item.id);
                                  if (item.action === 'scroll_top') {
                                    setOpenNavSheetId(null);
                                    if (activeCanvasCategoryFilter?.tabBlockId === '__bottom_navbar__') {
                                      setActiveCanvasCategoryFilter(null);
                                    }
                                    scrollAreaRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                                  } else if (item.action === 'category') {
                                    setOpenNavSheetId(null);
                                    handleNavbarCategorySelectInCanvas(item);
                                  } else if (item.action === 'sheet') {
                                    setOpenNavSheetId((prev) =>
                                      prev === item.id ? null : item.id
                                    );
                                  } else {
                                    setOpenNavSheetId(null);
                                  }
                                }}
                                title={item.label || 'Menu'}
                                className="flex flex-col items-center justify-end gap-0.5 py-0.5 px-1 rounded-xl cursor-pointer transition-opacity hover:opacity-90 min-w-0"
                              >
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
                                      ...(isItemActive
                                        ? { color: bottomNavbar.accentColor }
                                        : undefined),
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
                                      ...(isSheetOpen || isCenterHome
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
                              </button>
                            );
                          })}
                        </div>
                      </nav>
                    )}
                  </div>
                )}

                {/* Live Remote Collaborator Cursors */}
                {remoteCursors.length > 0 && (() => {
                  const visibleCursors = remoteCursors.filter(
                    (entry) => (entry.cursor.subPageId ?? null) === (activeSubPageId ?? null)
                  );
                  if (visibleCursors.length === 0) return null;
                  return (
                    <div
                      data-collab-cursor-layer="1"
                      className="pointer-events-none absolute inset-0 z-[65] overflow-visible"
                    >
                      {visibleCursors.map((entry) => {
                        const leftPct = Math.max(0, Math.min(100, entry.cursor.xRatio * 100));
                        const topPx = Math.max(0, entry.cursor.yPx);
                        return (
                          <div
                            key={entry.connectionId}
                            data-collab-cursor={entry.userId}
                            style={{
                              left: `${leftPct}%`,
                              top: `${topPx}px`,
                              transition: 'left 65ms linear, top 65ms linear',
                            }}
                            className="absolute will-change-[left,top]"
                          >
                            <svg
                              width="18"
                              height="18"
                              viewBox="0 0 18 18"
                              fill="none"
                              className="drop-shadow-[0_2px_4px_rgba(15,23,42,0.35)] -translate-x-[2px] -translate-y-[2px]"
                            >
                              <path
                                d="M2.5 2L14.8 8.3L9.4 9.9L7.4 15.2L2.5 2Z"
                                fill={entry.color}
                                stroke="#FFFFFF"
                                strokeWidth="1.5"
                                strokeLinejoin="round"
                              />
                            </svg>
                            <div
                              style={{ backgroundColor: entry.color }}
                              className="ml-3 -mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-white text-[10px] font-bold shadow-md border border-white/80 whitespace-nowrap max-w-[140px]"
                            >
                              <span className="truncate">{entry.name}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
                  </div>
                  )}

                  {/* Auto-fading 3px mobile overlay scroll indicator for fixed iOS/Android editor view */}
                </div>

                {isFixedMobileFrame && (
                  <PhoneNativeBottomChrome
                    os={activeNativeOs}
                    bottomChromeBg={editorChromeColors.bottomBg}
                    displayUrl={editorDisplayUrl}
                  />
                )}
              </div>
            );
          })()}
        </div>

        {/* Hover Pill Ringan (di atas objek, berjarak dari outline & shadow) */}
        {!hideSelectionIndicators && hoveredBlockObj && hoveredOverlayRect && hoveredBlockId !== selectedId && (() => {
          const hovActionBadge = getActionBadgeLabel(hoveredBlockObj);
          const hovGap = Math.max(12, Math.round(9 * zoom) + 4);
          const hovTop = Math.max(-16, Math.round(hoveredOverlayRect.top - hovGap));
          const hovLeft = Math.max(
            4,
            Math.min(hoveredOverlayRect.left, Math.max(4, hoveredOverlayRect.stageWidth - 180))
          );
          return (
            <div
              data-canvas-hover-pill="1"
              style={{
                top: `${hovTop}px`,
                left: `${Math.round(hovLeft)}px`,
                transform: 'translateY(-100%)',
              }}
              className="absolute z-40 pointer-events-none flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#0F172A]/88 text-white text-[10px] font-medium shadow-md border border-white/10 backdrop-blur-xs whitespace-nowrap max-w-[260px]"
            >
              <MousePointer2 className="w-2.5 h-2.5 shrink-0 text-[#00C98A]" />
              <span className="truncate">
                {hoveredBlockObj.label.trim() || BLOCK_TYPE_NAMES[hoveredBlockObj.type]}
              </span>
              {hovActionBadge && (
                <span className="px-1 py-px rounded bg-white/15 text-slate-200 text-[9px] font-semibold shrink-0">
                  {hovActionBadge}
                </span>
              )}
            </div>
          );
        })()}

        {/* Unified Floating Bar Terpilih: Informasi (kiri) bersebelahan dengan Copy, Duplikat, Hapus dll (kanan), di atas objek & berjarak dari shadow/outline */}
        {!hideSelectionIndicators && selectedBlockObj && selectedOverlayRect && (() => {
          const selStyle = resolveEffectiveBlockStyle(selectedBlockObj.style, activeBreakpoint);
          const selActionBadge = getActionBadgeLabel(selectedBlockObj);
          const selGap = Math.max(14, Math.round(10 * zoom) + 6);
          const clampedTop = Math.max(-14, Math.round(selectedOverlayRect.top - selGap));
          const maxLeft = selectedOverlayRect.stageWidth - floatingBarWidth - 4;
          const clampedLeft =
            floatingBarWidth + 8 > selectedOverlayRect.stageWidth
              ? Math.round((selectedOverlayRect.stageWidth - floatingBarWidth) / 2)
              : Math.max(4, Math.min(selectedOverlayRect.left, maxLeft));
          const selRemoteEditors = Array.from(
            new Map((remotePeersByBlock[selectedBlockObj.id] ?? []).map((p) => [p.userId, p])).values()
          );
          const selPrimaryRemote = selRemoteEditors[0] ?? null;

          return (
            <div
              ref={floatingBarRef}
              data-selected-block-floating-bar="1"
              onClick={(e) => e.stopPropagation()}
              onDragStart={(e) => e.stopPropagation()}
              style={{
                top: `${clampedTop}px`,
                left: `${Math.round(clampedLeft)}px`,
                transform: 'translateY(-100%)',
              }}
              className="absolute z-50 flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#0F172A]/95 text-white shadow-lg border border-white/12 backdrop-blur-xs whitespace-nowrap"
            >
              {/* Bagian Informasi */}
              <div className="flex items-center gap-1.5 min-w-0">
                <MousePointer2 className="w-3 h-3 shrink-0 text-[#00C98A]" />
                <span className="text-[10.5px] font-semibold truncate max-w-[110px]">
                  {selectedBlockObj.label.trim() || BLOCK_TYPE_NAMES[selectedBlockObj.type]}
                </span>
                {selectedSubLayerLabel && (
                  <span
                    title={`Sub-layer aktif: ${selectedSubLayerLabel}`}
                    className="px-1.5 py-0.5 rounded bg-[#00C98A] text-[#052E20] text-[9px] font-bold shrink-0 max-w-[96px] truncate"
                  >
                    {selectedSubLayerLabel}
                  </span>
                )}
                {selActionBadge && (
                  <span
                    title={`Aksi komponen: ${selActionBadge}`}
                    className="px-1.5 py-0.5 rounded bg-white/12 border border-white/10 text-slate-100 text-[9px] font-semibold shrink-0"
                  >
                    {selActionBadge}
                  </span>
                )}
                {selStyle.locked && (
                  <span
                    title="Lapisan terkunci"
                    className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[9px] font-bold shrink-0"
                  >
                    <Lock className="w-2.5 h-2.5" />
                    <span>Kunci</span>
                  </span>
                )}
                {selPrimaryRemote && (
                  <span
                    style={{ backgroundColor: selPrimaryRemote.color }}
                    className="px-1.5 py-0.5 rounded text-white text-[9px] font-semibold shrink-0"
                  >
                    {selPrimaryRemote.name}
                    {selRemoteEditors.length > 1 ? ` +${selRemoteEditors.length - 1}` : ''}
                  </span>
                )}
              </div>

              <span className="w-px h-3.5 bg-white/20 shrink-0" aria-hidden="true" />

              {/* Bagian Aksi Cepat: Handle Seret, Naik, Turun, Full-Bleed, Copy, Duplikat, Hapus */}
              <div className="flex items-center gap-0.5 shrink-0">
                {!selStyle.locked && (
                  <div
                    draggable
                    onDragStart={(e) => {
                      e.stopPropagation();
                      writeExistingBlockDrag(
                        e.dataTransfer,
                        selectedBlockObj.id,
                        selectedBlockObj.label || BLOCK_TYPE_NAMES[selectedBlockObj.type] || 'Blok'
                      );
                      setDragState({
                        draggedId: selectedBlockObj.id,
                        targetId: null,
                        position: null,
                        isHorizontal: false,
                      });
                    }}
                    onDragEnd={() => {
                      clearActiveDragSession();
                      setDragState({
                        draggedId: null,
                        targetId: null,
                        position: null,
                        isHorizontal: false,
                      });
                      setDragOverRoot(false);
                    }}
                    title="Tahan & seret untuk memindahkan blok terpilih"
                    aria-label="Seret blok terpilih"
                    className="p-1 hover:bg-slate-700 rounded cursor-grab active:cursor-grabbing text-emerald-300"
                  >
                    <GripVertical className="w-3 h-3" />
                  </div>
                )}
                <button
                  type="button"
                  disabled={Boolean(selStyle.locked)}
                  onClick={() => onMoveBlock(selectedBlockObj.id, 'up')}
                  title={label('canvas.floating.up', 'Naikkan')}
                  aria-label={label('canvas.floating.up', 'Naikkan')}
                  className="p-1 hover:bg-slate-700 rounded cursor-pointer disabled:opacity-35 disabled:pointer-events-none"
                >
                  <ArrowUp className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  disabled={Boolean(selStyle.locked)}
                  onClick={() => onMoveBlock(selectedBlockObj.id, 'down')}
                  title={label('canvas.floating.down', 'Turunkan')}
                  aria-label={label('canvas.floating.down', 'Turunkan')}
                  className="p-1 hover:bg-slate-700 rounded cursor-pointer disabled:opacity-35 disabled:pointer-events-none"
                >
                  <ArrowDown className="w-3 h-3" />
                </button>
                {onToggleFullBleed && (
                  <button
                    type="button"
                    onClick={() => onToggleFullBleed(selectedBlockObj.id)}
                    title={
                      selStyle.fullBleed
                        ? 'Kembalikan margin kanan-kiri'
                        : label('canvas.floating.fullBleed', 'Full kanan-kiri')
                    }
                    aria-label={label('canvas.floating.fullBleed', 'Full kanan-kiri')}
                    className={`p-1 rounded cursor-pointer transition-colors ${
                      selStyle.fullBleed ? 'bg-blue-600 text-white' : 'hover:bg-slate-700'
                    }`}
                  >
                    <ArrowLeftRight className="w-3 h-3" />
                  </button>
                )}
                {onCopyBlock && (
                  <button
                    type="button"
                    onClick={() => onCopyBlock(selectedBlockObj.id)}
                    title={label('canvas.floating.copy', 'Salin (Copy)')}
                    aria-label={label('canvas.floating.copy', 'Salin (Copy)')}
                    className="p-1 hover:bg-slate-700 rounded cursor-pointer"
                  >
                    <ClipboardCopy className="w-3 h-3" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onDuplicateBlock(selectedBlockObj.id)}
                  title={label('canvas.floating.duplicate', 'Duplikat')}
                  aria-label={label('canvas.floating.duplicate', 'Duplikat')}
                  className="p-1 hover:bg-slate-700 rounded cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                </button>
                {onSaveAsItemTemplate && (
                  <button
                    type="button"
                    onClick={() => onSaveAsItemTemplate(selectedBlockObj.id)}
                    title="Simpan ke Item Template"
                    aria-label="Simpan ke Item Template"
                    className="p-1 hover:bg-emerald-600 text-emerald-300 hover:text-white rounded cursor-pointer transition-colors"
                  >
                    <BookmarkPlus className="w-3 h-3" />
                  </button>
                )}
                <button
                  type="button"
                  disabled={Boolean(selStyle.locked)}
                  onClick={() => onDeleteBlock(selectedBlockObj.id)}
                  title={
                    selStyle.locked
                      ? 'Lapisan terkunci'
                      : label('canvas.floating.delete', 'Hapus')
                  }
                  aria-label={label('canvas.floating.delete', 'Hapus')}
                  className="p-1 hover:bg-red-600 rounded cursor-pointer disabled:opacity-35 disabled:pointer-events-none"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          );
        })()}

        {/* Drag handle for quick horizontal responsive testing */}
        <div
          onPointerDown={handleStartResizeResponsive}
          title="Tarik kanan/kiri untuk uji lebar responsif"
          className="hidden md:flex items-center justify-center absolute -right-4 top-24 w-3 h-20 rounded-full bg-slate-300/80 hover:bg-emerald-500 transition-colors cursor-ew-resize group"
        >
          <div className="w-0.5 h-8 rounded-full bg-white/90" />
        </div>
        </div>
        )}
      </div>

        {/* Floating Flow Screen Switcher di kiri HP saat mode iOS / Android (tidak ikut scroll, sinkron dengan Mode Flow) */}
        {isFixedEditorPhone && resolvedFlowConfig && (
          <div
            onClick={(e) => e.stopPropagation()}
            data-canvas-device-flow-rail="1"
            aria-label="Layar Flow di iOS & Android"
            className="hidden sm:flex absolute left-3.5 top-3.5 z-30 flex-col gap-1 w-[144px] bg-white/95 backdrop-blur-sm border border-[#DCE5EF] rounded-xl p-1.5 shadow-[0_4px_14px_rgba(15,23,42,0.08)]"
          >
            <div className="flex items-center justify-between px-1.5 py-0.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Alur {editorCanvasView === 'ios' ? 'iOS' : 'Android'}
              </span>
              <button
                type="button"
                onClick={() => {
                  setEditorCanvasView('flow');
                  try {
                    window.localStorage.setItem('editor_canvas_view_mode', 'flow');
                  } catch {
                    // ignore storage errors
                  }
                }}
                title="Buka Peta Flow"
                className="text-[10px] font-semibold text-emerald-600 hover:underline cursor-pointer"
              >
                Peta
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setActiveDeviceFlowScreen(null);
                setDeviceFlowSubPageId(null);
              }}
              className={`w-full px-2 py-1.5 rounded-lg text-left text-[11px] font-semibold transition-colors flex items-center justify-between gap-1 cursor-pointer ${
                activeDeviceFlowScreen === null
                  ? 'bg-[#17243D] text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span className="truncate">Kanvas Edit</span>
              <span className="text-[9px] opacity-75">Edit</span>
            </button>

            <div className="h-px bg-slate-200/80 my-0.5" />

            {(
              [
                resolvedFlowConfig.screens.splash && resolvedFlowConfig.splash.enabled
                  ? { id: 'splash' as FlowScreenId, label: 'Splash Screen', badge: 'Auto' }
                  : null,
                { id: 'home' as FlowScreenId, label: 'Beranda (Live)', badge: 'Live' },
                resolvedFlowConfig.screens.subpages && pages.length > 0
                  ? { id: 'subpages' as FlowScreenId, label: 'Sub-Halaman', badge: `${pages.length}` }
                  : null,
                resolvedFlowConfig.screens.order_popup
                  ? { id: 'order_popup' as FlowScreenId, label: 'Pop-Up Pesanan', badge: 'WA' }
                  : null,
                resolvedFlowConfig.screens.checkout
                  ? { id: 'checkout' as FlowScreenId, label: 'Checkout', badge: 'Cart' }
                  : null,
                resolvedFlowConfig.screens.payment_method
                  ? { id: 'payment_method' as FlowScreenId, label: 'Metode Bayar', badge: 'Pay' }
                  : null,
                resolvedFlowConfig.screens.payment_confirm
                  ? { id: 'payment_confirm' as FlowScreenId, label: 'Bayar & Bukti', badge: 'Safe' }
                  : null,
                resolvedFlowConfig.screens.payment_success
                  ? { id: 'payment_success' as FlowScreenId, label: 'Berhasil', badge: 'OK' }
                  : null,
              ].filter(Boolean) as Array<{ id: FlowScreenId; label: string; badge: string }>
            ).map((item) => {
              const isActive = activeDeviceFlowScreen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveDeviceFlowScreen(item.id);
                    if (item.id === 'subpages') {
                      const targetId = deviceFlowSubPageId ?? activeSubPageId ?? pages[0]?.id ?? null;
                      setDeviceFlowSubPageId(targetId);
                    } else {
                      setDeviceFlowSubPageId(null);
                    }
                    if (item.id === 'splash') {
                      setReplaySplashNonce((n) => n + 1);
                    }
                  }}
                  className={`w-full px-2 py-1.5 rounded-lg text-left text-[11px] font-semibold transition-colors flex items-center justify-between gap-1 cursor-pointer ${
                    isActive
                      ? 'bg-emerald-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span className="truncate flex items-center gap-1">
                    {item.id === 'splash' && <Sparkles className="w-3 h-3 shrink-0" />}
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'splash' && isActive ? (
                    <RotateCcw className="w-3 h-3 shrink-0 opacity-90" />
                  ) : (
                    <span
                      className={`text-[9px] px-1 py-px rounded ${
                        isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Floating Vertical Zoom Control di kanan HP (di dalam kanvas, tidak ikut scroll pada Desain, iOS, Android & Flow) */}
        <div
          ref={zoomMenuRef}
          onClick={(e) => e.stopPropagation()}
          data-canvas-floating-zoom="1"
          className="absolute right-3.5 top-3.5 z-30 flex flex-col items-center"
          role="group"
          aria-label="Zoom Canvas"
        >
          {(() => {
            const zoomPct = Math.round(zoom * 100);
            const sliderFill = Math.max(0, Math.min(100, ((zoomPct - 45) / (250 - 45)) * 100));
            return (
              <>
                <div className="inline-flex flex-col items-center w-11 bg-white/95 backdrop-blur-sm border border-[#DCE5EF] rounded-xl p-1 gap-0.5 shadow-[0_4px_14px_rgba(15,23,42,0.08)]">
                  <button
                    type="button"
                    onClick={() => applyManualZoom(zoom + 0.1)}
                    disabled={zoomPct >= 250}
                    title="Perbesar tampilan kanvas"
                    aria-label="Perbesar"
                    className={`w-8 h-7 inline-flex items-center justify-center rounded-lg transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 ${
                      zoomPct < 250
                        ? 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer'
                        : 'text-slate-300 cursor-not-allowed'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>

                  <span className="w-6 h-px bg-slate-200/80" aria-hidden="true" />

                  <button
                    type="button"
                    data-zoom-menu-trigger="1"
                    aria-expanded={isZoomMenuOpen}
                    onClick={() => setIsZoomMenuOpen((v) => !v)}
                    title={
                      zoomMode === 'auto'
                        ? `Zoom Otomatis mengikuti ukuran browser (${zoomPct}%)`
                        : 'Atur skala zoom kanvas (Auto atau 45% – 250%)'
                    }
                    className={`w-full py-1.5 px-1 inline-flex flex-col items-center justify-center gap-0.5 rounded-lg text-[10.5px] font-semibold tabular-nums transition-all duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 ${
                      isZoomMenuOpen
                        ? 'bg-slate-100 text-slate-900 ring-1 ring-slate-200/80'
                        : 'text-slate-700 hover:bg-slate-100/80 hover:text-slate-900'
                    }`}
                  >
                    {zoomMode === 'auto' && (
                      <span className="text-[9px] font-bold text-emerald-600 leading-none">
                        Auto
                      </span>
                    )}
                    <span className="leading-none">{zoomPct}%</span>
                    <ChevronDown
                      className={`w-3 h-3 text-slate-400 transition-transform duration-150 ${
                        isZoomMenuOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  <span className="w-6 h-px bg-slate-200/80" aria-hidden="true" />

                  <button
                    type="button"
                    onClick={() => applyManualZoom(zoom - 0.1)}
                    disabled={zoomPct <= 45}
                    title="Perkecil tampilan kanvas"
                    aria-label="Perkecil"
                    className={`w-8 h-7 inline-flex items-center justify-center rounded-lg transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 ${
                      zoomPct > 45
                        ? 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer'
                        : 'text-slate-300 cursor-not-allowed'
                    }`}
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                </div>

                {isZoomMenuOpen && (
                  <div
                    data-zoom-popover="1"
                    className="absolute right-full mr-2 top-0 w-60 bg-white border border-slate-200/90 rounded-2xl shadow-[0_12px_32px_rgba(15,23,42,0.12)] p-3 z-40"
                  >
                    <div className="flex items-center justify-between mb-2.5">
                      <span className="text-[11px] font-semibold text-slate-700">Skala Kanvas</span>
                      <button
                        type="button"
                        onClick={() => {
                          setZoomMode('auto');
                          setIsZoomMenuOpen(false);
                        }}
                        className="text-[10.5px] font-semibold text-emerald-600 hover:underline cursor-pointer"
                      >
                        Auto Fit
                      </button>
                    </div>

                    <div className="grid grid-cols-5 gap-1 mb-2.5">
                      <button
                        type="button"
                        aria-pressed={zoomMode === 'auto'}
                        onClick={() => {
                          setZoomMode('auto');
                          setIsZoomMenuOpen(false);
                        }}
                        className={`py-1 rounded-md text-[10.5px] font-semibold transition-colors cursor-pointer ${
                          zoomMode === 'auto'
                            ? 'bg-emerald-600 text-white'
                            : 'bg-[#F8FAFC] text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
                        }`}
                      >
                        Auto
                      </button>
                      {([0.75, 1, 1.25, 1.5] as const).map((z) => {
                        const active = zoomMode === 'manual' && Math.abs(manualZoom - z) < 0.005;
                        return (
                          <button
                            key={z}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              applyManualZoom(z);
                              setIsZoomMenuOpen(false);
                            }}
                            className={`py-1 rounded-md text-[10.5px] font-semibold tabular-nums transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#0F172A] text-white'
                                : 'bg-[#F8FAFC] text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
                            }`}
                          >
                            {Math.round(z * 100)}%
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-[#F1F5F9]">
                      <input
                        type="range"
                        min={45}
                        max={250}
                        step={5}
                        value={zoomPct}
                        aria-label="Slider Zoom Canvas (45% - 250%)"
                        onChange={(e) => {
                          const nextPct = Math.max(45, Math.min(250, Number(e.target.value)));
                          applyManualZoom(nextPct / 100);
                        }}
                        style={{
                          backgroundImage: `linear-gradient(to right, #0F172A 0%, #0F172A ${sliderFill}%, #E2E8F0 ${sliderFill}%, #E2E8F0 100%)`,
                        }}
                        className="flex-1 h-1.5 rounded-full cursor-pointer"
                      />
                      <span className="text-[10.5px] font-mono font-semibold text-[#0F172A] tabular-nums w-9 text-right">
                        {zoomPct}%
                      </span>
                    </div>
                  </div>
                )}
              </>
            );
          })()}
        </div>
      </div>

      {pointerBlockDrag && (
        <div
          style={{
            position: 'fixed',
            left: `${pointerBlockDrag.x + 14}px`,
            top: `${pointerBlockDrag.y + 14}px`,
            zIndex: 9999,
          }}
          className="pointer-events-none inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#17243D] text-white text-[11px] font-bold shadow-xl border border-[#00C98A]/70 whitespace-nowrap max-w-[220px]"
        >
          <span className="w-2 h-2 rounded-full bg-[#00C98A] shrink-0" />
          <span className="truncate">{pointerBlockDrag.label}</span>
        </div>
      )}
    </main>
  );
}
