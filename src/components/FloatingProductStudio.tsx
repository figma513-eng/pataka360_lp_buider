import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Eye,
  MessageCircle,
  Minus,
  Move,
  Plus,
  RotateCcw,
  ShoppingBag,
} from 'lucide-react';
import {
  BlockContent,
  BlockStyle,
  BuilderBlock,
  FnbHeroSlideItem,
  GlobalCartCheckoutConfig,
  ItemOrderButtonStyle,
  PageTheme,
  SubLayerPosition,
} from '../types/builder';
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
import { OrderButtonIcon } from './OrderButtonIcon';
import {
  UnifiedCardActionBar,
  getCardButtonOverlayPositionClass,
  isOverlayCardButtonPosition,
} from './UnifiedCardActionBar';
import {
  type CardActionItemPayload,
  type ResolvedExtraCardActionSpec,
  type ResolvedUnifiedCardButtons,
  resolveUnifiedCardButtons,
} from '../utils/cardActionResolver';
import {
  LONG_PRESS_DRAG_MS,
  LONG_PRESS_MOVE_TOLERANCE_PX,
  computeSnapPercentage,
  isInteractiveDragTarget,
} from '../utils/dragHelpers';

interface FloatingProductStudioProps {
  blockId: string;
  content: BlockContent;
  blockStyle?: Partial<BlockStyle>;
  theme: PageTheme;
  borderRadius?: number;
  seamlessSurface?: boolean;
  isEditor?: boolean;
  isSelected?: boolean;
  cartCheckout?: GlobalCartCheckoutConfig;
  fallbackWaNumber?: string;
  defaultPrimaryLabel?: string;
  getItemButtonStyle?: (itemId: string) => ItemOrderButtonStyle | undefined;
  cartQtyMap?: Record<string, number>;
  totalCartCount?: number;
  renderExtraBlock?: (blk: BuilderBlock) => React.ReactNode;
  onActiveItemChange?: (itemId: string) => void;
  onAddCart?: (item: FnbHeroSlideItem, variant: string) => void;
  onIncCart?: (item: FnbHeroSlideItem, variant: string) => void;
  onDecCart?: (item: FnbHeroSlideItem, variant: string) => void;
  onOpenCart?: () => void;
  onAdminCtaClick?: (item: FnbHeroSlideItem) => void;
  onSecondaryActionClick?: (
    kind: 'whatsapp' | 'detail' | 'url' | 'direct_wa' | 'order_type',
    item: FnbHeroSlideItem,
    url?: string,
    customMessage?: string
  ) => void;
  onCardPrimaryAction?: (payload: {
    item: CardActionItemPayload;
    buttons: ResolvedUnifiedCardButtons;
  }) => void;
  onCardSecondaryAction?: (payload: {
    item: CardActionItemPayload;
    buttons: ResolvedUnifiedCardButtons;
    extraButton?: ResolvedExtraCardActionSpec;
  }) => void;
  onUpdateSubLayerLayout?: (patch: {
    subLayerLayoutMode?: 'flow' | 'free';
    subLayerOrder?: string[];
    subLayerPositions?: Record<string, SubLayerPosition>;
  }) => void;
}

const DEFAULT_STUDIO_FLOW_ORDER = [
  'studio_swatches',
  'studio_title',
  'studio_price',
  'studio_description',
  'studio_sizes',
  'studio_cta',
  'studio_admin_cta',
  'studio_dots',
] as const;

const STUDIO_SUB_LABELS: Record<string, string> = {
  studio_corner: 'Miniatur Produk',
  studio_swatches: 'Icon Warna Slide',
  studio_title: 'Judul Produk',
  studio_price: 'Harga',
  studio_description: 'Deskripsi',
  studio_sizes: 'Pilihan Ukuran',
  studio_cta: 'Tombol Utama',
  studio_admin_cta: 'Tombol Pendamping',
  studio_dots: 'Titik Slide',
};

const DEFAULT_FREE_POSITIONS: Record<string, { x: number; y: number }> = {
  studio_corner: { x: 86, y: 54 },
  studio_swatches: { x: 50, y: 61 },
  studio_title: { x: 50, y: 69 },
  studio_price: { x: 50, y: 76 },
  studio_description: { x: 50, y: 81 },
  studio_sizes: { x: 50, y: 84 },
  studio_cta: { x: 50, y: 91 },
  studio_admin_cta: { x: 50, y: 95 },
  studio_dots: { x: 50, y: 96 },
};

function wrapIndex(index: number, length: number): number {
  if (length <= 0) return 0;
  return ((index % length) + length) % length;
}

function parseVariantsList(raw?: string): string[] {
  if (!raw?.trim()) return [];
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function parseColorRgb(
  color: string | undefined,
  fallback: [number, number, number]
): [number, number, number] {
  if (!color) return fallback;
  const trimmed = color.trim();
  if (trimmed.startsWith('#')) {
    const hex = trimmed.slice(1);
    if (hex.length === 3) {
      const r = parseInt(hex[0] + hex[0], 16);
      const g = parseInt(hex[1] + hex[1], 16);
      const b = parseInt(hex[2] + hex[2], 16);
      if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) return [r, g, b];
    } else if (hex.length >= 6) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) return [r, g, b];
    }
  }
  const rgbMatch = trimmed.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgbMatch) {
    return [
      Math.min(255, Math.max(0, Number(rgbMatch[1]))),
      Math.min(255, Math.max(0, Number(rgbMatch[2]))),
      Math.min(255, Math.max(0, Number(rgbMatch[3]))),
    ];
  }
  return fallback;
}

function lerpColor(
  colorA: string | undefined,
  colorB: string | undefined,
  t: number,
  fallback: [number, number, number]
): string {
  const clamped = Math.max(0, Math.min(1, t));
  const [r1, g1, b1] = parseColorRgb(colorA, fallback);
  const [r2, g2, b2] = parseColorRgb(colorB, fallback);
  const r = Math.round(r1 + (r2 - r1) * clamped);
  const g = Math.round(g1 + (g2 - g1) * clamped);
  const b = Math.round(b1 + (b2 - b1) * clamped);
  return `rgb(${r}, ${g}, ${b})`;
}

function smoothstep(x: number): number {
  const c = Math.max(0, Math.min(1, x));
  return c * c * (3 - 2 * c);
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

export function FloatingProductStudio({
  blockId,
  content,
  blockStyle,
  theme,
  borderRadius = 24,
  seamlessSurface = false,
  isEditor = false,
  isSelected = false,
  cartCheckout,
  fallbackWaNumber,
  cartQtyMap = {},
  totalCartCount,
  renderExtraBlock,
  onActiveItemChange,
  onAddCart,
  onIncCart,
  onDecCart,
  onOpenCart,
  onAdminCtaClick,
  onSecondaryActionClick,
  onCardPrimaryAction,
  onCardSecondaryAction,
  onUpdateSubLayerLayout,
}: FloatingProductStudioProps) {
  const items = content.floatingStudioItems ?? [];
  const total = items.length;

  const [virtualPos, setVirtualPos] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [selectedVariantByItem, setSelectedVariantByItem] = useState<Record<string, string>>({});
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [preQtyByItem, setPreQtyByItem] = useState<Record<string, number>>({});
  const [stageWidth, setStageWidth] = useState<number>(340);

  // Fix Drag: 350ms Long-Press sub-element drag (Susun Rapi default; Bebas X/Y hanya jika dipilih manual)
  const [draggingSubId, setDraggingSubId] = useState<string | null>(null);
  const [flowDragOverSubId, setFlowDragOverSubId] = useState<string | null>(null);
  const [liveFreeCoord, setLiveFreeCoord] = useState<{ x: number; y: number } | null>(null);
  const [snapGuides, setSnapGuides] = useState<{ x: number | null; y: number | null }>({
    x: null,
    y: null,
  });
  const suppressSubClickUntilRef = useRef<number>(0);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const posRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);
  const dragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    startPos: number;
    lastX: number;
    lastTime: number;
    vx: number;
    dx: number;
    intent: 'h' | 'v' | null;
    moved: boolean;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    startPos: 0,
    lastX: 0,
    lastTime: 0,
    vx: 0,
    dx: 0,
    intent: null,
    moved: false,
  });

  const cancelAnimation = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const setPositionImmediate = useCallback((nextPos: number) => {
    posRef.current = nextPos;
    setVirtualPos(nextPos);
  }, []);

  const animateToPos = useCallback(
    (targetPos: number, durationMs = 460) => {
      cancelAnimation();
      const fromPos = posRef.current;
      const delta = targetPos - fromPos;
      if (Math.abs(delta) < 0.0005) {
        setPositionImmediate(targetPos);
        return;
      }
      const startTime = performance.now();
      const step = (now: number) => {
        const progress = Math.min(1, (now - startTime) / durationMs);
        const nextPos = fromPos + delta * easeOutCubic(progress);
        posRef.current = nextPos;
        setVirtualPos(nextPos);
        if (progress < 1) {
          rafRef.current = window.requestAnimationFrame(step);
        } else {
          rafRef.current = null;
          posRef.current = targetPos;
          setVirtualPos(targetPos);
        }
      };
      rafRef.current = window.requestAnimationFrame(step);
    },
    [cancelAnimation, setPositionImmediate]
  );

  const animateToItemIndex = useCallback(
    (targetItemIdx: number) => {
      if (total <= 1) return;
      const curRounded = Math.round(posRef.current);
      const curWrapped = wrapIndex(curRounded, total);
      let diff = wrapIndex(targetItemIdx, total) - curWrapped;
      if (diff > total / 2) diff -= total;
      if (diff < -total / 2) diff += total;
      animateToPos(curRounded + diff, 480);
    },
    [animateToPos, total]
  );

  useEffect(() => () => cancelAnimation(), [cancelAnimation]);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const measure = () => {
      if (el.clientWidth > 0) setStageWidth(el.clientWidth);
    };
    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  useEffect(() => {
    if (total <= 1 && posRef.current !== 0) {
      cancelAnimation();
      setPositionImmediate(0);
    }
  }, [total, cancelAnimation, setPositionImmediate]);

  useEffect(() => {
    if (!content.studioAutoplay || isDragging || draggingSubId || total <= 1) return;
    const timer = window.setInterval(() => {
      if (dragRef.current.active) return;
      animateToPos(Math.round(posRef.current) + 1, 520);
    }, 3600);
    return () => window.clearInterval(timer);
  }, [content.studioAutoplay, isDragging, draggingSubId, total, animateToPos]);

  const layoutMode: 'flow' | 'free' = content.subLayerLayoutMode === 'free' ? 'free' : 'flow';
  const savedPositions = content.subLayerPositions ?? {};
  const hasAnyFreeOrReordered =
    layoutMode === 'free' ||
    Object.values(savedPositions).some((p) => p?.mode === 'free') ||
    (Array.isArray(content.subLayerOrder) && content.subLayerOrder.length > 0);

  const resolvedFlowOrder = useMemo(() => {
    const base = [...DEFAULT_STUDIO_FLOW_ORDER] as string[];
    const custom = Array.isArray(content.subLayerOrder) ? content.subLayerOrder : [];
    if (custom.length === 0) return base;
    const valid = custom.filter((k) => base.includes(k));
    const missing = base.filter((k) => !valid.includes(k));
    return [...valid, ...missing];
  }, [content.subLayerOrder]);

  const activeItemIdForEffect = items.length > 0 ? items[wrapIndex(Math.round(virtualPos), items.length)]?.id : '';
  useEffect(() => {
    if (activeItemIdForEffect && onActiveItemChange) {
      onActiveItemChange(activeItemIdForEffect);
    }
  }, [activeItemIdForEffect, onActiveItemChange]);

  const liveFloorSlot = Math.floor(virtualPos);
  const liveFrac = virtualPos - liveFloorSlot;
  const liveItemA = items.length > 0 ? items[wrapIndex(liveFloorSlot, items.length)] : undefined;
  const liveItemB = items.length > 0 ? items[wrapIndex(liveFloorSlot + 1, items.length)] : undefined;
  const liveSpotlight = liveItemA
    ? lerpColor(liveItemA.gradientFrom, liveItemB?.gradientFrom, liveFrac, [176, 182, 190])
    : '';
  const liveBackdrop = liveItemA
    ? lerpColor(liveItemA.gradientTo, liveItemB?.gradientTo, liveFrac, [122, 130, 142])
    : '';

  useEffect(() => {
    if (!seamlessSurface || !liveSpotlight || !liveBackdrop) return;
    const mergedRoot = rootRef.current?.closest<HTMLElement>('[data-merged-card-root]');
    if (!mergedRoot) return;
    mergedRoot.style.setProperty('--merged-bg-from', liveSpotlight);
    mergedRoot.style.setProperty('--merged-bg-to', liveBackdrop);
  }, [seamlessSurface, liveSpotlight, liveBackdrop]);

  /**
   * 350ms Long-Press Drag untuk sub-elemen internal:
   * - Susun Rapi (DEFAULT): tahan 350ms lalu seret naik/turun untuk tukar urutan flow (TIDAK otomatis melayang!).
   * - Bebas X/Y (MANUAL): hanya aktif jika user sudah memilih mode Bebas X/Y atau sub-elemen sudah berstatus melayang.
   * - Klik cepat (< 350ms): batal drag -> klik normal / inspektor berjalan mulus.
   */
  const startSubElementLongPressDrag = useCallback(
    (subId: string, e: React.PointerEvent<HTMLElement>) => {
      if (!isEditor || !isSelected || !onUpdateSubLayerLayout) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (isInteractiveDragTarget(e.target)) return;
      const rootEl = rootRef.current;
      if (!rootEl) return;

      const isThisFreeMode =
        layoutMode === 'free' || savedPositions[subId]?.mode === 'free';
      if (!isThisFreeMode && subId === 'studio_corner') {
        // Miniatur sudut tetap di tempatnya saat Susun Rapi; hanya melayang bebas saat user pilih Bebas X/Y
        e.stopPropagation();
        return;
      }

      e.stopPropagation();
      const targetRect = e.currentTarget.getBoundingClientRect();
      const rootRect = rootEl.getBoundingClientRect();
      const startX = e.clientX;
      const startY = e.clientY;
      const offsetX = e.clientX - (targetRect.left + targetRect.width / 2);
      const offsetY = e.clientY - (targetRect.top + targetRect.height / 2);

      let armed = false;
      let latestFreePos: { x: number; y: number } | null = null;
      let latestFlowTargetSubId: string | null = null;

      const holdTimer = window.setTimeout(() => {
        armed = true;
        setDraggingSubId(subId);
        if (isThisFreeMode) {
          const curRoot = rootRef.current?.getBoundingClientRect() ?? rootRect;
          const rawX = ((startX - offsetX - curRoot.left) / Math.max(1, curRoot.width)) * 100;
          const rawY = ((startY - offsetY - curRoot.top) / Math.max(1, curRoot.height)) * 100;
          const snapped = computeSnapPercentage(rawX, rawY);
          latestFreePos = { x: snapped.x, y: snapped.y };
          setLiveFreeCoord(latestFreePos);
          setSnapGuides({ x: snapped.snappedX, y: snapped.snappedY });
        }
      }, LONG_PRESS_DRAG_MS);

      const onMove = (ev: PointerEvent) => {
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        if (!armed) {
          if (Math.hypot(dx, dy) > LONG_PRESS_MOVE_TOLERANCE_PX) {
            window.clearTimeout(holdTimer);
            cleanup();
          }
          return;
        }

        if (isThisFreeMode) {
          const curRoot = rootRef.current?.getBoundingClientRect() ?? rootRect;
          const rawX = ((ev.clientX - offsetX - curRoot.left) / Math.max(1, curRoot.width)) * 100;
          const rawY = ((ev.clientY - offsetY - curRoot.top) / Math.max(1, curRoot.height)) * 100;
          const snapped = computeSnapPercentage(rawX, rawY);
          latestFreePos = { x: snapped.x, y: snapped.y };
          setLiveFreeCoord(latestFreePos);
          setSnapGuides({ x: snapped.snappedX, y: snapped.snappedY });
        } else {
          // Susun Rapi: deteksi sub-elemen flow terdekat di bawah pointer untuk tukar urutan
          const hits = document.elementsFromPoint(ev.clientX, ev.clientY);
          let foundTarget: string | null = null;
          for (const el of hits) {
            const subEl = el.closest<HTMLElement>('[data-studio-flow-sub]');
            if (subEl && rootEl.contains(subEl)) {
              const candidate = subEl.getAttribute('data-studio-flow-sub');
              if (candidate && candidate !== subId) {
                foundTarget = candidate;
                break;
              }
            }
          }
          latestFlowTargetSubId = foundTarget;
          setFlowDragOverSubId(foundTarget);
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
        setDraggingSubId(null);
        setFlowDragOverSubId(null);
        setLiveFreeCoord(null);
        setSnapGuides({ x: null, y: null });

        if (!armed) return;
        suppressSubClickUntilRef.current = Date.now() + 260;

        if (isThisFreeMode && latestFreePos) {
          onUpdateSubLayerLayout({
            subLayerLayoutMode: 'free',
            subLayerPositions: {
              ...savedPositions,
              [subId]: {
                x: latestFreePos.x,
                y: latestFreePos.y,
                mode: 'free',
                zIndex: Math.max(26, savedPositions[subId]?.zIndex ?? 28),
              },
            },
          });
        } else if (!isThisFreeMode && latestFlowTargetSubId) {
          const fromIdx = resolvedFlowOrder.indexOf(subId);
          const toIdx = resolvedFlowOrder.indexOf(latestFlowTargetSubId);
          if (fromIdx !== -1 && toIdx !== -1 && fromIdx !== toIdx) {
            const next = [...resolvedFlowOrder];
            const [moved] = next.splice(fromIdx, 1);
            next.splice(toIdx, 0, moved);
            onUpdateSubLayerLayout({ subLayerOrder: next });
          }
        }
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    },
    [isEditor, isSelected, layoutMode, onUpdateSubLayerLayout, resolvedFlowOrder, savedPositions]
  );

  const moveFlowOrder = useCallback(
    (subId: string, dir: -1 | 1) => {
      if (!onUpdateSubLayerLayout) return;
      const idx = resolvedFlowOrder.indexOf(subId);
      if (idx === -1) return;
      const targetIdx = idx + dir;
      if (targetIdx < 0 || targetIdx >= resolvedFlowOrder.length) return;
      const next = [...resolvedFlowOrder];
      const [item] = next.splice(idx, 1);
      next.splice(targetIdx, 0, item);
      onUpdateSubLayerLayout({ subLayerOrder: next });
    },
    [onUpdateSubLayerLayout, resolvedFlowOrder]
  );

  if (total === 0) {
    return (
      <div className="p-6 text-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 text-xs text-slate-400">
        Studio Produk Melayang masih kosong — tambahkan produk di panel Konten.
      </div>
    );
  }

  const nearestSlot = Math.round(virtualPos);
  const safeIdx = wrapIndex(nearestSlot, total);
  const activeItem = items[safeIdx];
  const nextPreviewItem = items[wrapIndex(nearestSlot + 1, total)];

  const floorSlot = Math.floor(virtualPos);
  const frac = virtualPos - floorSlot;
  const itemA = items[wrapIndex(floorSlot, total)];
  const itemB = items[wrapIndex(floorSlot + 1, total)];

  // Smooth real-time full-bleed studio spotlight RGB color morphing
  const morphedSpotlight = lerpColor(itemA.gradientFrom, itemB.gradientFrom, frac, [176, 182, 190]);
  const morphedBackdrop = lerpColor(itemA.gradientTo, itemB.gradientTo, frac, [122, 130, 142]);

  const hiddenSet = new Set(content.hiddenSubLayers ?? []);
  const cardBtnCfg = content.cardActionButtons;
  const unifiedButtons = resolveUnifiedCardButtons(
    { id: blockId, type: 'floating_product_studio', content },
    theme,
    cartCheckout,
    {
      itemId: activeItem.id,
      fallbackWaPhone: fallbackWaNumber,
    }
  );
  const btnLayout = unifiedButtons.layout;
  const peVis = resolveProductElementsVisibility(content, 'floating_product_studio', {
    hasItemData: {
      comparePrice: Boolean(activeItem.comparePrice),
      stock: Boolean(activeItem.stockText),
      shipping: Boolean(activeItem.shippingText),
      rating: Boolean(activeItem.rating),
      category: Boolean(activeItem.category),
      promoBadge: Boolean(activeItem.promoBadge),
    },
  });
  const peData = resolveProductElementData(activeItem, content, peVis);
  const peTypo = resolveProductTypography(blockStyle, content, theme);

  const showHeader = Boolean(content.studioShowHeader);
  const showCornerPreview = content.studioShowCornerPreview !== false && total > 1;
  const showInfo = peVis.title || peVis.category || peVis.price || peVis.comparePrice;
  const showPrice = peVis.price;
  const showSwatches = content.studioShowSwatches !== false && total > 1;
  const showDescription = peVis.description;
  const showCartButton = peVis.cta && unifiedButtons.primary.enabled;
  const primaryBtnLabel = unifiedButtons.primary.label;
  const secondaryKind = unifiedButtons.secondary.kind;
  const adminCtaEnabled = peVis.cta && unifiedButtons.secondary.enabled;
  const adminCtaLabel = unifiedButtons.secondary.label;
  const adminCtaBg = unifiedButtons.secondary.bgColor;
  const adminCtaText = unifiedButtons.secondary.textColor;
  const showDots = Boolean(content.studioShowDots) && !hiddenSet.has('fps_dots');
  const dotsPos = content.studioDotsPosition ?? 'below';
  const levitate = content.studioLevitateEnabled !== false;
  const groundShadow = content.studioGroundShadow !== false;

  const productSize = Math.max(150, Math.min(310, content.studioProductSize ?? 236));
  const imageZoom = Math.max(60, Math.min(180, content.studioImageZoom ?? 100));
  const cornerSize = Math.max(44, Math.min(92, content.studioCornerSize ?? 64));
  const minHeight = Math.max(320, Math.min(560, content.studioMinHeight ?? 430));
  const textColor = content.studioTextColor || '#FFFFFF';

  const swipeStepPx = Math.max(140, stageWidth * 0.58);

  const activeVariants = parseVariantsList(activeItem.variants);
  const currentVariant = selectedVariantByItem[activeItem.id] || activeVariants[0] || '';
  const activeQty = currentVariant
    ? cartQtyMap[`${activeItem.id}::${currentVariant}`] ?? 0
    : cartQtyMap[`${activeItem.id}::`] ?? cartQtyMap[activeItem.id] ?? 0;
  const computedCartBadge =
    typeof totalCartCount === 'number'
      ? totalCartCount
      : Object.values(cartQtyMap).reduce((sum, n) => sum + (Number(n) || 0), 0);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (total <= 1) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if ((e.target as HTMLElement).closest('button, input, a, [data-sub-draggable="true"]')) return;
    cancelAnimation();
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startPos: posRef.current,
      lastX: e.clientX,
      lastTime: performance.now(),
      vx: 0,
      dx: 0,
      intent: null,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active) return;

    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (d.intent === null) {
      if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return;
      if (Math.abs(dy) > Math.abs(dx) * 1.25) {
        d.intent = 'v';
        d.active = false;
        setIsDragging(false);
        return;
      }
      d.intent = 'h';
      d.moved = true;
      setIsDragging(true);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }

    if (d.intent === 'h') {
      const now = performance.now();
      const dt = Math.max(8, now - d.lastTime);
      d.vx = (e.clientX - d.lastX) / dt;
      d.lastX = e.clientX;
      d.lastTime = now;
      d.dx = dx;
      setPositionImmediate(d.startPos - dx / swipeStepPx);
    }
  };

  const finishDrag = (e?: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active) return;
    const wasH = d.intent === 'h';
    const dx = d.dx;
    const vx = d.vx;
    const startPos = d.startPos;
    const curPos = posRef.current;
    const ptrId = d.pointerId;

    d.active = false;
    d.intent = null;
    d.pointerId = null;
    setIsDragging(false);

    if (e && ptrId !== null) {
      try {
        if (e.currentTarget.hasPointerCapture(ptrId)) {
          e.currentTarget.releasePointerCapture(ptrId);
        }
      } catch {
        // ignore
      }
    }

    if (!wasH) return;

    let targetPos = Math.round(curPos);
    if (Math.abs(curPos - startPos) < 0.5) {
      if (dx <= -30 || vx <= -0.3) targetPos = Math.round(startPos) + 1;
      else if (dx >= 30 || vx >= 0.3) targetPos = Math.round(startPos) - 1;
      else targetPos = Math.round(startPos);
    }

    const dist = Math.abs(targetPos - curPos);
    animateToPos(targetPos, Math.max(240, Math.min(480, Math.round(210 + dist * 280))));
  };

  const slotIndices = total === 1 ? [0] : [nearestSlot - 1, nearestSlot, nearestSlot + 1];
  const isAtRest = !isDragging && Math.abs(virtualPos - nearestSlot) < 0.01;
  const isTransitioningText = total > 1 && frac > 0.002 && frac < 0.998;
  const activeDotBucket =
    total <= 1 ? 0 : safeIdx === 0 ? 0 : safeIdx === total - 1 ? 2 : 1;

  const isFreeSub = (subId: string): boolean => {
    const entry = savedPositions[subId];
    return Boolean(entry?.mode === 'free');
  };

  const getFreeStyle = (subId: string): React.CSSProperties | undefined => {
    if (!isFreeSub(subId)) return undefined;
    const pos =
      draggingSubId === subId && liveFreeCoord
        ? liveFreeCoord
        : savedPositions[subId] ?? DEFAULT_FREE_POSITIONS[subId] ?? { x: 50, y: 75 };
    return {
      position: 'absolute',
      left: `${pos.x}%`,
      top: `${pos.y}%`,
      transform: 'translate(-50%, -50%)',
      zIndex: draggingSubId === subId ? 45 : savedPositions[subId]?.zIndex ?? 30,
      maxWidth: '92%',
    };
  };

  const renderDraggableSubWrapper = (
    subId: string,
    inner: React.ReactNode,
    isInFlowList: boolean
  ) => {
    const free = isFreeSub(subId);
    const canEditSub = Boolean(isEditor && isSelected && onUpdateSubLayerLayout);
    const subLabel = STUDIO_SUB_LABELS[subId] || subId;
    const isThisDragging = draggingSubId === subId;
    const isFlowTarget = !free && flowDragOverSubId === subId && draggingSubId !== subId;

    return (
      <div
        key={subId}
        data-canvas-sublayer={subId}
        data-studio-flow-sub={!free && isInFlowList ? subId : undefined}
        data-sub-draggable={canEditSub ? 'true' : undefined}
        onPointerDown={(e) => {
          if (canEditSub) {
            startSubElementLongPressDrag(subId, e);
          } else {
            e.stopPropagation();
          }
        }}
        onClick={(e) => {
          if (Date.now() < suppressSubClickUntilRef.current) {
            e.preventDefault();
            e.stopPropagation();
            return;
          }
          if (canEditSub) e.stopPropagation();
        }}
        style={free ? getFreeStyle(subId) : undefined}
        className={`group/sub relative ${
          canEditSub
            ? 'cursor-pointer rounded-lg transition-all hover:ring-1 hover:ring-white/80 hover:bg-black/10 px-1 py-0.5'
            : ''
        } ${isThisDragging ? 'ring-2 ring-[#00C98A] bg-black/25 scale-[1.02] cursor-grabbing shadow-md' : ''} ${
          isFlowTarget ? 'border-t-2 border-[#00C98A] pt-1' : ''
        }`}
        title={
          canEditSub
            ? free
              ? `Tahan sebentar & geser bebas X/Y untuk ${subLabel}`
              : `Tahan sebentar & geser naik/turun untuk atur urutan ${subLabel}`
            : undefined
        }
      >
        {canEditSub && (
          <div className="pointer-events-auto opacity-0 group-hover/sub:opacity-100 transition-opacity absolute -top-5 left-1/2 -translate-x-1/2 z-40 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#17243D]/95 text-white text-[9px] font-semibold whitespace-nowrap shadow-md">
            <Move className="w-2.5 h-2.5 text-[#00C98A]" />
            <span>{subLabel}</span>
            {isInFlowList && !free && (
              <>
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    moveFlowOrder(subId, -1);
                  }}
                  aria-label="Naikkan"
                  className="ml-0.5 p-0.5 hover:bg-white/15 rounded cursor-pointer"
                >
                  <ArrowUp className="w-2.5 h-2.5" />
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    moveFlowOrder(subId, 1);
                  }}
                  aria-label="Turunkan"
                  className="p-0.5 hover:bg-white/15 rounded cursor-pointer"
                >
                  <ArrowDown className="w-2.5 h-2.5" />
                </button>
              </>
            )}
          </div>
        )}
        {inner}
      </div>
    );
  };

  const activePayload: CardActionItemPayload = {
    id: activeItem.id,
    title: activeItem.title,
    price: activeItem.price,
    image: activeItem.image,
    variant: currentVariant,
  };

  const handleTriggerPrimary = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (isEditor) return;
    if (onCardPrimaryAction) {
      onCardPrimaryAction({ item: activePayload, buttons: unifiedButtons });
      return;
    }
    onAddCart?.(activeItem, currentVariant);
  };

  const handleTriggerSecondary = (
    e?: React.MouseEvent,
    extraButton?: ResolvedExtraCardActionSpec
  ) => {
    e?.stopPropagation();
    if (isEditor) return;
    if (onCardSecondaryAction) {
      onCardSecondaryAction({ item: activePayload, buttons: unifiedButtons, extraButton });
      return;
    }
    if (onSecondaryActionClick) {
      onSecondaryActionClick(
        secondaryKind,
        activeItem,
        cardBtnCfg?.secondaryUrl,
        cardBtnCfg?.secondaryWhatsappMessage
      );
      return;
    }
    onAdminCtaClick?.(activeItem);
  };

  const renderFlowPiece = (subId: string): React.ReactNode => {
    if (subId === 'studio_swatches') {
      if (!showSwatches) return null;
      return (
        <div className="flex items-center justify-center gap-2">
          {items.map((it, idx) => {
            const isCur = idx === safeIdx;
            return (
              <button
                key={it.id}
                type="button"
                aria-label={it.title}
                title={it.title}
                onClick={(e) => {
                  e.stopPropagation();
                  animateToItemIndex(idx);
                }}
                style={{
                  backgroundImage: `linear-gradient(135deg, ${it.gradientFrom || '#CBD5E1'}, ${it.gradientTo || '#475569'})`,
                  boxShadow: isCur ? '0 0 0 2px #FFFFFF, 0 3px 10px rgba(0,0,0,0.35)' : 'none',
                }}
                className={`w-5 h-5 rounded-full border border-white/60 transition-transform cursor-pointer ${
                  isCur ? 'scale-115' : 'opacity-75 hover:opacity-100'
                }`}
              />
            );
          })}
        </div>
      );
    }

    if (subId === 'studio_title') {
      if (!showInfo || (!peVis.title && !peVis.category)) return null;
      return (
        <div className="relative min-h-[24px]">
          {peVis.category && peData.category && (
            <div
              style={peTypo.category}
              className="text-[10px] font-bold uppercase tracking-widest opacity-80 mb-0.5"
            >
              {peData.category}
            </div>
          )}
          {peVis.title && (isTransitioningText ? (
            <>
              <div
                style={{
                  transform: `translate3d(${(-frac * 42).toFixed(1)}px, 0, 0)`,
                  opacity: Math.max(0, 1 - frac * 1.45),
                  ...peTypo.title,
                }}
                className="text-[18px] font-bold tracking-tight leading-snug"
              >
                {itemA.title}
              </div>
              <div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  inset: 0,
                  transform: `translate3d(${((1 - frac) * 42).toFixed(1)}px, 0, 0)`,
                  opacity: Math.max(0, (frac - 0.12) * 1.35),
                  pointerEvents: 'none',
                  ...peTypo.title,
                }}
                className="text-[18px] font-bold tracking-tight leading-snug"
              >
                {itemB.title}
              </div>
            </>
          ) : (
            <div style={peTypo.title} className="text-[18px] font-bold tracking-tight leading-snug">
              {peData.title || activeItem.title}
            </div>
          ))}
        </div>
      );
    }

    if (subId === 'studio_price') {
      if (!showInfo || (!peVis.price && !peVis.comparePrice)) return null;
      if (!showPrice && !content.productElements?.show?.price && !peVis.comparePrice) return null;
      return (
        <div className="flex flex-wrap items-baseline justify-center gap-1.5">
          {peVis.price && (
            <div style={peTypo.price} className="text-[15px] font-extrabold opacity-95 tabular-nums">
              {peData.price || activeItem.price}
            </div>
          )}
          {peVis.comparePrice && peData.comparePrice && (
            <div style={peTypo.comparePrice} className="text-[12px] font-medium opacity-70 line-through tabular-nums">
              {peData.comparePrice}
            </div>
          )}
        </div>
      );
    }

    if (subId === 'studio_description') {
      if (!peVis.description) return null;
      const descTxt = peData.description || activeItem.description || activeItem.subtitle || '';
      if (!showDescription && !content.productElements?.show?.description) return null;
      if (!descTxt) return null;
      return (
        <div className="space-y-1.5 w-full">
          <p style={peTypo.description} className="text-[11.5px] leading-relaxed opacity-90 px-1">
            {descTxt}
          </p>
          <ProductMetaSupplement
            vis={peVis}
            data={peData}
            typo={peTypo}
            accentColor="#FFFFFF"
            darkSurface
            align={peTypo.align ?? 'center'}
            compact
            skip={{
              category: true,
              promoBadge: true,
              comparePrice: true,
              description: true,
              variants: activeVariants.length > 0,
              wishlist: true,
            }}
            selectedVariant={currentVariant}
            onSelectVariant={(v) =>
              setSelectedVariantByItem((prev) => ({ ...prev, [activeItem.id]: v }))
            }
            quantity={preQtyByItem[activeItem.id] ?? 1}
            onChangeQuantity={(q) =>
              setPreQtyByItem((prev) => ({ ...prev, [activeItem.id]: q }))
            }
          />
        </div>
      );
    }

    if (subId === 'studio_sizes') {
      if (!peVis.variants || activeVariants.length === 0) return null;
      return (
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {activeVariants.map((variant) => {
            const isSel = currentVariant === variant;
            return (
              <button
                key={variant}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedVariantByItem((prev) => ({
                    ...prev,
                    [activeItem.id]: variant,
                  }));
                }}
                style={peTypo.meta}
                className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold transition-all cursor-pointer ${
                  isSel
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'bg-white/20 text-white hover:bg-white/30'
                }`}
              >
                {variant}
              </button>
            );
          })}
        </div>
      );
    }

    if (subId === 'studio_cta') {
      if (!peVis.cta) return null;
      if (isOverlayCardButtonPosition(unifiedButtons.buttonPosition) && !isFreeSub('studio_cta')) {
        return null;
      }
      if (!showCartButton && !(adminCtaEnabled && !isFreeSub('studio_admin_cta'))) return null;
      const shouldIncludeSecondaryHere = !isFreeSub('studio_admin_cta');
      const barButtons: ResolvedUnifiedCardButtons = shouldIncludeSecondaryHere
        ? unifiedButtons
        : {
            ...unifiedButtons,
            secondary: { ...unifiedButtons.secondary, enabled: false },
          };
      return (
        <div
          className={`w-full mx-auto pt-0.5 ${
            barButtons.primary.paddingX !== undefined || barButtons.primary.iconOnly
              ? ''
              : 'max-w-[260px]'
          }`}
        >
          <UnifiedCardActionBar
            buttons={barButtons}
            darkSurface
            isEditor={isEditor}
            activeQty={activeQty}
            onPrimaryClick={() => handleTriggerPrimary()}
            onIncQty={() => {
              if (onIncCart) onIncCart(activeItem, currentVariant);
              else handleTriggerPrimary();
            }}
            onDecQty={() => {
              if (onDecCart) onDecCart(activeItem, currentVariant);
            }}
            onSecondaryClick={() => handleTriggerSecondary()}
            onExtraButtonClick={(btn) => handleTriggerSecondary(undefined, btn)}
          />
        </div>
      );
    }

    if (subId === 'studio_admin_cta') {
      if (!adminCtaEnabled) return null;
      if (!isFreeSub('studio_admin_cta')) {
        return null;
      }
      return (
        <div className="flex items-center justify-center pt-0.5">
          <button
            type="button"
            onClick={handleTriggerSecondary}
            style={{ backgroundColor: adminCtaBg, color: adminCtaText }}
            className="inline-flex items-center justify-center gap-2 px-5 py-2 rounded-full font-bold text-xs shadow-md hover:scale-[1.02] active:scale-[0.98] transition-transform cursor-pointer"
          >
            {unifiedButtons.secondary.icon !== 'none' && (
              <OrderButtonIcon
                icon={unifiedButtons.secondary.icon}
                color={unifiedButtons.secondary.iconColor}
                size={13}
              />
            )}
            <span>{adminCtaLabel}</span>
          </button>
        </div>
      );
    }

    if (subId === 'studio_dots') {
      if (!(showDots && dotsPos === 'below' && total > 1)) return null;
      return (
        <div className="flex items-center justify-center gap-1.5 pt-1">
          {[0, 1, 2].map((d) => {
            const isAct = activeDotBucket === d;
            return (
              <button
                key={d}
                type="button"
                aria-label={`Slide ${d + 1}`}
                onClick={(e) => {
                  e.stopPropagation();
                  const target = d === 0 ? 0 : d === 2 ? total - 1 : Math.floor(total / 2);
                  animateToItemIndex(target);
                }}
                style={{
                  width: isAct ? '18px' : '6px',
                  height: '6px',
                  backgroundColor: isAct ? '#FFFFFF' : 'rgba(255,255,255,0.4)',
                }}
                className="rounded-full transition-all duration-200 cursor-pointer"
              />
            );
          })}
        </div>
      );
    }

    return null;
  };

  const flowSubIds = resolvedFlowOrder.filter((id) => !isFreeSub(id));
  const freeSubIds = resolvedFlowOrder.filter((id) => isFreeSub(id));

  return (
    <div
      ref={rootRef}
      data-floating-product-studio={blockId}
      data-fnb-swipe-zone="true"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onClick={(e) => {
        if (!isEditor && btnLayout === 'card_click') {
          e.stopPropagation();
          handleTriggerPrimary(e);
        }
      }}
      onDragStart={(e) => {
        if (isSelected) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      style={{
        backgroundImage: seamlessSurface
          ? undefined
          : `radial-gradient(circle at 50% 42%, ${morphedSpotlight} 0%, ${morphedBackdrop} 78%)`,
        backgroundColor: seamlessSurface ? 'transparent' : undefined,
        borderRadius: `${Math.max(0, borderRadius)}px`,
        minHeight: peVis.media ? `${minHeight}px` : undefined,
        color: textColor,
        ...peTypo.container,
        touchAction: 'pan-y',
        userSelect: 'none',
        cursor: total <= 1 ? 'default' : isDragging ? 'grabbing' : 'grab',
      }}
      className="relative w-full overflow-hidden flex flex-col justify-between select-none"
    >
      <ProductPromoBadgeOverlay
        vis={peVis}
        data={peData}
        typo={peTypo}
        accentColor={theme.accentColor || '#EF4444'}
        position="top-left"
      />
      <ProductWishlistIconOverlay
        vis={peVis}
        isWishlisted={Boolean(likedIds[activeItem.id])}
        onToggleWishlist={() =>
          setLikedIds((prev) => ({ ...prev, [activeItem.id]: !prev[activeItem.id] }))
        }
        position="top-right"
      />
      <style>{`
        @keyframes fpsLevitate {
          0%, 100% { transform: translate3d(0, 0px, 0); }
          50% { transform: translate3d(0, -8px, 0); }
        }
        @keyframes fpsShadowPulse {
          0%, 100% { transform: translateX(-50%) scaleX(1) scaleY(1); opacity: 0.5; }
          50% { transform: translateX(-50%) scaleX(0.86) scaleY(0.88); opacity: 0.34; }
        }
      `}</style>

      {/* Live Snap Guides saat menggeser elemen Bebas X/Y */}
      {isEditor && draggingSubId && (
        <div className="pointer-events-none absolute inset-0 z-40">
          {snapGuides.x !== null && (
            <div
              style={{ left: `${snapGuides.x}%` }}
              className="absolute top-0 bottom-0 w-px border-l border-dashed border-[#00C98A]"
            />
          )}
          {snapGuides.y !== null && (
            <div
              style={{ top: `${snapGuides.y}%` }}
              className="absolute left-0 right-0 h-px border-t border-dashed border-[#00C98A]"
            />
          )}
          {liveFreeCoord && (
            <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-[#17243D]/90 text-white text-[9.5px] font-mono tabular-nums">
              X {Math.round(liveFreeCoord.x)}% · Y {Math.round(liveFreeCoord.y)}%
            </div>
          )}
        </div>
      )}

      {/* Mini Control Bar (Fix Drag Opsi A): Hanya muncul saat blok dipilih di Canvas */}
      {isEditor && isSelected && onUpdateSubLayerLayout && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          className="absolute top-2 right-2 z-35 inline-flex items-center gap-1 px-1.5 py-1 rounded-lg bg-[#17243D]/90 backdrop-blur-xs text-white text-[9.5px] font-semibold shadow-md border border-white/15"
        >
          <span className="px-1 text-emerald-300">Geser elemen:</span>
          <button
            type="button"
            onClick={() =>
              onUpdateSubLayerLayout({
                subLayerLayoutMode: 'flow',
                subLayerPositions: Object.fromEntries(
                  Object.entries(savedPositions).map(([k, v]) => [k, { ...v, mode: 'flow' }])
                ),
              })
            }
            className={`px-1.5 py-0.5 rounded cursor-pointer transition-colors ${
              layoutMode === 'flow' ? 'bg-[#00C98A] text-[#0B172A]' : 'hover:bg-white/15 text-white/80'
            }`}
          >
            Susun Rapi
          </button>
          <button
            type="button"
            onClick={() => onUpdateSubLayerLayout({ subLayerLayoutMode: 'free' })}
            className={`px-1.5 py-0.5 rounded cursor-pointer transition-colors ${
              layoutMode === 'free' ? 'bg-[#00C98A] text-[#0B172A]' : 'hover:bg-white/15 text-white/80'
            }`}
          >
            Bebas X/Y
          </button>
          {hasAnyFreeOrReordered && (
            <button
              type="button"
              title="Reset posisi semua elemen kartu ke bawaan"
              onClick={() =>
                onUpdateSubLayerLayout({
                  subLayerLayoutMode: 'flow',
                  subLayerOrder: [],
                  subLayerPositions: {},
                })
              }
              className="p-1 rounded hover:bg-white/15 text-amber-300 cursor-pointer"
            >
              <RotateCcw className="w-2.5 h-2.5" />
            </button>
          )}
        </div>
      )}

      {/* Optional Minimal Studio Header */}
      {showHeader && (
        <div className="relative z-20 flex items-center justify-between px-4 pt-3.5 pb-1">
          <div className="text-[11px] font-bold uppercase tracking-widest opacity-85 truncate">
            {content.studioStoreName || 'Studio Edition'}
          </div>
          {(showCartButton || computedCartBadge > 0) && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (onOpenCart && computedCartBadge > 0) {
                  onOpenCart();
                } else if (showCartButton) {
                  handleTriggerPrimary();
                }
              }}
              aria-label="Keranjang"
              className="relative w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-xs flex items-center justify-center transition-all cursor-pointer"
            >
              <OrderButtonIcon
                icon={
                  unifiedButtons.primary.icon === 'none'
                    ? 'shopping-bag'
                    : unifiedButtons.primary.icon
                }
                size={16}
                color={textColor}
              />
              {computedCartBadge > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-white text-slate-900 text-[9.5px] font-extrabold flex items-center justify-center tabular-nums shadow-xs">
                  {computedCartBadge}
                </span>
              )}
            </button>
          )}
        </div>
      )}

      {/* 9-Direction Top/Middle Overlay Action Bar when positioned at top-* or middle-* */}
      {isOverlayCardButtonPosition(unifiedButtons.buttonPosition) &&
        !isFreeSub('studio_cta') &&
        unifiedButtons.hasVisibleButtons && (
          <div
            data-canvas-sublayer="fps_cart"
            className={getCardButtonOverlayPositionClass(unifiedButtons.buttonPosition)}
          >
            <UnifiedCardActionBar
              buttons={unifiedButtons}
              darkSurface
              inline
              isEditor={isEditor}
              activeQty={activeQty}
              onPrimaryClick={() => handleTriggerPrimary()}
              onIncQty={() => {
                if (onIncCart) onIncCart(activeItem, currentVariant);
                else handleTriggerPrimary();
              }}
              onDecQty={() => {
                if (onDecCart) onDecCart(activeItem, currentVariant);
              }}
              onSecondaryClick={() => handleTriggerSecondary()}
              onExtraButtonClick={(btn) => handleTriggerSecondary(undefined, btn)}
            />
          </div>
        )}

      {/* Zona A: Blok Tambahan Global di Atas Visual Produk (Teks, Tombol, Badge, dll.) */}
      {renderExtraBlock &&
        Array.isArray(content.topSlotBlocks) &&
        content.topSlotBlocks.length > 0 && (
          <div
            data-studio-zone="top"
            onPointerDown={(e) => e.stopPropagation()}
            className="relative z-25 px-4 pt-3 pb-1 space-y-1.5"
          >
            {content.topSlotBlocks
              .filter((ch) => !ch.content?.freePosition?.enabled)
              .map((ch) => (
                <div key={ch.id} className="w-full">
                  {renderExtraBlock(ch)}
                </div>
              ))}
          </div>
        )}

      {/* Main Levitating 3D Product Studio Stage */}
      {peVis.media && (
      <div
        style={{
          height: `${Math.round(productSize + 64)}px`,
        }}
        className="relative z-10 w-full flex-1 flex items-center justify-center pt-4"
      >
        {slotIndices.map((slotIdx) => {
          const item = items[wrapIndex(slotIdx, total)];
          const rel = slotIdx - virtualPos;
          const absRel = Math.abs(rel);
          const focus = Math.max(0, 1 - absRel);
          const sFocus = smoothstep(focus);

          const tx = rel > 0 ? rel * stageWidth * 0.44 : rel * stageWidth * 0.62;
          const ty = rel > 0 ? rel * 76 : absRel * 18;
          const baseScale = rel > 0 ? 0.34 + 0.66 * sFocus : 0.72 + 0.28 * sFocus;
          const itemZoom =
            typeof item?.imageZoom === 'number' && Number.isFinite(item.imageZoom)
              ? Math.max(50, Math.min(250, item.imageZoom))
              : imageZoom;
          const effScale = baseScale * (itemZoom / 100);
          const op = Math.max(0, Math.pow(Math.max(0, 1 - absRel * 0.96), 1.15));
          const z = Math.round(20 - Math.min(16, absRel * 10));

          const isMainFocused = slotIdx === nearestSlot && isAtRest;

          return (
            <div
              key={slotIdx}
              onClick={(e) => {
                if (dragRef.current.moved) {
                  dragRef.current.moved = false;
                  e.stopPropagation();
                  return;
                }
                if (!isEditor) e.stopPropagation();
                if (total > 1) {
                  animateToPos(nearestSlot + 1, 480);
                }
              }}
              style={{
                position: 'absolute',
                left: '50%',
                top: '46%',
                width: `${productSize}px`,
                height: `${productSize}px`,
                transform: `translate3d(-50%, -50%, 0) translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${effScale.toFixed(4)})`,
                opacity: op,
                zIndex: z,
                pointerEvents: absRel < 0.45 ? 'auto' : 'none',
                willChange: 'transform, opacity',
                cursor: total > 1 ? 'pointer' : 'default',
              }}
              className="flex items-center justify-center"
            >
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  animation:
                    levitate && isMainFocused ? 'fpsLevitate 3.4s ease-in-out infinite' : 'none',
                }}
                className="flex items-center justify-center"
              >
                {item.image ? (
                  <img
                    src={item.image}
                    alt={item.title}
                    draggable={false}
                    referrerPolicy="no-referrer"
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'contain',
                      filter: 'drop-shadow(0px 10px 18px rgba(0, 0, 0, 0.22))',
                      pointerEvents: 'none',
                    }}
                  />
                ) : (
                  <div className="w-36 h-36 rounded-2xl bg-white/15 border border-dashed border-white/40 flex items-center justify-center text-xs text-white/80">
                    PNG Produk
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {groundShadow && (
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: '50%',
              bottom: '16px',
              width: `${Math.round(productSize * 0.56)}px`,
              height: '14px',
              borderRadius: '9999px',
              backgroundImage:
                'radial-gradient(ellipse at center, rgba(0,0,0,0.48) 0%, rgba(0,0,0,0.18) 55%, rgba(0,0,0,0) 78%)',
              filter: 'blur(4px)',
              transform: 'translateX(-50%)',
              animation:
                levitate && isAtRest ? 'fpsShadowPulse 3.4s ease-in-out infinite' : 'none',
              pointerEvents: 'none',
              zIndex: 4,
            }}
          />
        )}

        {/* Corner Preview Thumbnail (juga bisa digeser bebas X/Y saat dipilih!) */}
        {showCornerPreview && nextPreviewItem && !isFreeSub('studio_corner') && (
          <div
            data-canvas-sublayer="studio_corner"
            data-sub-draggable={isEditor && isSelected ? 'true' : undefined}
            onPointerDown={(e) => {
              if (isEditor && isSelected && onUpdateSubLayerLayout) {
                startSubElementLongPressDrag('studio_corner', e);
              } else {
                e.stopPropagation();
              }
            }}
            style={{
              position: 'absolute',
              right: '14px',
              bottom: '8px',
              width: `${cornerSize}px`,
              height: `${Math.round(cornerSize + 14)}px`,
              zIndex: 25,
            }}
            className="flex flex-col items-center justify-end"
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                animateToPos(nearestSlot + 1, 480);
              }}
              aria-label={`Lihat berikutnya: ${nextPreviewItem.title}`}
              title={`Klik untuk pindah ke ${nextPreviewItem.title}`}
              className="w-full h-full flex flex-col items-center justify-end cursor-pointer transition-transform duration-200 hover:scale-110 active:scale-95"
            >
              <div
                style={{ width: `${cornerSize}px`, height: `${cornerSize}px` }}
                className="flex items-center justify-center"
              >
                {nextPreviewItem.image ? (
                  <img
                    src={nextPreviewItem.image}
                    alt={nextPreviewItem.title}
                    draggable={false}
                    referrerPolicy="no-referrer"
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'contain',
                      filter: 'drop-shadow(0px 6px 10px rgba(0,0,0,0.28))',
                    }}
                  />
                ) : (
                  <div className="w-10 h-10 rounded-xl bg-white/25 border border-white/40" />
                )}
              </div>
              {groundShadow && (
                <span
                  aria-hidden="true"
                  style={{
                    width: `${Math.round(cornerSize * 0.62)}px`,
                    height: '6px',
                    marginTop: '2px',
                    borderRadius: '9999px',
                    backgroundImage:
                      'radial-gradient(ellipse at center, rgba(0,0,0,0.42) 0%, rgba(0,0,0,0) 76%)',
                    filter: 'blur(2px)',
                  }}
                />
              )}
            </button>
          </div>
        )}

        {showDots && dotsPos === 'overlay' && total > 1 && (
          <div className="absolute bottom-2 left-4 z-25 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/25 backdrop-blur-xs">
            {[0, 1, 2].map((d) => {
              const isAct = activeDotBucket === d;
              return (
                <button
                  key={d}
                  type="button"
                  aria-label={`Slide ${d + 1}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    const target = d === 0 ? 0 : d === 2 ? total - 1 : Math.floor(total / 2);
                    animateToItemIndex(target);
                  }}
                  style={{
                    width: isAct ? '18px' : '6px',
                    height: '6px',
                    backgroundColor: isAct ? '#FFFFFF' : 'rgba(255,255,255,0.45)',
                  }}
                  className="rounded-full transition-all duration-200 cursor-pointer"
                />
              );
            })}
          </div>
        )}
      </div>
      )}

      {/* Flow Sub-Elements Footer + Zona B (Bawah Foto Item Aktif, Susun Rapi default) */}
      {(showInfo ||
        showSwatches ||
        showDescription ||
        showCartButton ||
        adminCtaEnabled ||
        peVis.stock ||
        peVis.shipping ||
        peVis.rating ||
        peVis.variants ||
        peVis.quantity ||
        (showDots && dotsPos === 'below') ||
        (Array.isArray(activeItem.extraBlocks) && activeItem.extraBlocks.length > 0)) && (
        <div className="relative z-20 px-5 pb-5 pt-2 text-center space-y-2">
          {/* Zona B: Blok tambahan khusus tepat di bawah foto produk item ini */}
          {renderExtraBlock &&
            Array.isArray(activeItem.extraBlocks) &&
            activeItem.extraBlocks.length > 0 && (
              <div
                data-studio-zone="item"
                onPointerDown={(e) => e.stopPropagation()}
                className="w-full space-y-1.5 pb-1 text-left"
              >
                {activeItem.extraBlocks
                  .filter((ch) => !ch.content?.freePosition?.enabled)
                  .map((ch) => (
                    <div key={ch.id} className="w-full">
                      {renderExtraBlock(ch)}
                    </div>
                  ))}
              </div>
            )}

          {flowSubIds.map((subId) => {
            const piece = renderFlowPiece(subId);
            if (!piece) return null;
            return renderDraggableSubWrapper(subId, piece, true);
          })}

          {isEditor && total > 1 && (
            <div className="pt-0.5 text-[9.5px] opacity-75 font-medium">
              {isSelected
                ? layoutMode === 'free'
                  ? 'Mode Bebas X/Y aktif — tahan sebentar & geser elemen ke mana saja'
                  : 'Susun Rapi — klik untuk pilih, tahan sebentar untuk geser urutan elemen'
                : 'Klik untuk edit di Inspektor, atau tahan sebentar untuk memindahkan blok'}
            </div>
          )}
        </div>
      )}

      {/* Free-Positioned Sub-Elements Layer (Koordinat % X/Y Bebas, sinkron Canvas ↔ Preview ↔ Live) */}
      {showCornerPreview && nextPreviewItem && isFreeSub('studio_corner') &&
        renderDraggableSubWrapper(
          'studio_corner',
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              animateToPos(nearestSlot + 1, 480);
            }}
            style={{ width: `${cornerSize}px`, height: `${cornerSize}px` }}
            className="flex items-center justify-center cursor-pointer"
          >
            {nextPreviewItem.image ? (
              <img
                src={nextPreviewItem.image}
                alt={nextPreviewItem.title}
                draggable={false}
                referrerPolicy="no-referrer"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  filter: 'drop-shadow(0px 6px 10px rgba(0,0,0,0.28))',
                }}
              />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-white/25 border border-white/40" />
            )}
          </button>,
          false
        )}

      {freeSubIds.map((subId) => {
        const piece = renderFlowPiece(subId);
        if (!piece) return null;
        return renderDraggableSubWrapper(subId, piece, false);
      })}
    </div>
  );
}

