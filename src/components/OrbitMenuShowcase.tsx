import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ShoppingBag } from 'lucide-react';
import {
  BlockContent,
  BlockStyle,
  GlobalCartCheckoutConfig,
  ItemOrderButtonStyle,
  OrbitMenuItem,
  PageTheme,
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
import {
  type CardActionItemPayload,
  type ResolvedExtraCardActionSpec,
  type ResolvedUnifiedCardButtons,
  resolveUnifiedCardButtons,
} from '../utils/cardActionResolver';
import {
  UnifiedCardActionBar,
  getCardButtonOverlayPositionClass,
  isOverlayCardButtonPosition,
} from './UnifiedCardActionBar';

interface OrbitMenuShowcaseProps {
  blockId: string;
  content: BlockContent;
  blockStyle?: Partial<BlockStyle>;
  theme: PageTheme;
  borderRadius?: number;
  seamlessSurface?: boolean;
  isEditor?: boolean;
  cartCheckout?: GlobalCartCheckoutConfig;
  fallbackWaNumber?: string;
  getItemButtonStyle?: (itemId: string) => ItemOrderButtonStyle | undefined;
  cartQtyMap?: Record<string, number>;
  onActiveItemChange?: (itemId: string) => void;
  onAddCart?: (item: OrbitMenuItem, variant: string) => void;
  onIncCart?: (item: OrbitMenuItem, variant: string) => void;
  onDecCart?: (item: OrbitMenuItem, variant: string) => void;
  onOpenCart?: () => void;
  onAdminCtaClick?: (item: OrbitMenuItem) => void;
  onCardPrimaryAction?: (payload: {
    item: CardActionItemPayload;
    buttons: ResolvedUnifiedCardButtons;
  }) => void;
  onCardSecondaryAction?: (payload: {
    item: CardActionItemPayload;
    buttons: ResolvedUnifiedCardButtons;
    extraButton?: ResolvedExtraCardActionSpec;
  }) => void;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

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

export function OrbitMenuShowcase({
  blockId,
  content,
  blockStyle,
  theme,
  borderRadius = 24,
  seamlessSurface = false,
  isEditor = false,
  cartCheckout,
  fallbackWaNumber,
  getItemButtonStyle,
  cartQtyMap = {},
  onActiveItemChange,
  onAddCart,
  onIncCart,
  onDecCart,
  onOpenCart,
  onAdminCtaClick,
  onCardPrimaryAction,
  onCardSecondaryAction,
}: OrbitMenuShowcaseProps) {
  const items = content.orbitMenuItems ?? [];
  const total = items.length;

  const [stepIndex, setStepIndex] = useState<number>(0);
  const [stageWidth, setStageWidth] = useState<number>(340);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [selectedVariantByItem, setSelectedVariantByItem] = useState<Record<string, string>>({});
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [preQtyByItem, setPreQtyByItem] = useState<Record<string, number>>({});
  const [brokenImgMap, setBrokenImgMap] = useState<Record<string, boolean>>({});
  const [crossfade, setCrossfade] = useState<{
    prevItem: OrbitMenuItem | null;
    dir: number;
    phase: 'idle' | 'start' | 'anim';
  }>({ prevItem: null, dir: 1, phase: 'idle' });

  const rootRef = useRef<HTMLDivElement | null>(null);
  const prevIndexRef = useRef<number>(0);
  const fadeTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const dragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    intent: 'h' | 'v' | null;
    moved: boolean;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    intent: null,
    moved: false,
  });

  const activeIdx = total > 0 ? wrapIndex(stepIndex, total) : 0;
  const activeItem = items[activeIdx];
  const activeItemId = activeItem?.id ?? '';

  // Measure container width responsively
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const measure = () => {
      const w = el.getBoundingClientRect().width;
      if (w > 40) setStageWidth(w);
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

  // Notify parent canvas of active item changes
  useEffect(() => {
    if (activeItemId && onActiveItemChange) {
      onActiveItemChange(activeItemId);
    }
  }, [activeItemId, onActiveItemChange]);

  // Clean up animation timers on unmount
  useEffect(() => {
    return () => {
      if (fadeTimerRef.current !== null) window.clearTimeout(fadeTimerRef.current);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // Trigger buttery crossfade + gentle rotation when active dish changes
  const triggerHeroTransition = useCallback(
    (fromIdx: number, dir: number) => {
      if (total <= 1) return;
      const prev = items[wrapIndex(fromIdx, total)] ?? null;
      if (!prev) return;
      if (fadeTimerRef.current !== null) window.clearTimeout(fadeTimerRef.current);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      setCrossfade({ prevItem: prev, dir, phase: 'start' });
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = window.requestAnimationFrame(() => {
          setCrossfade((curr) => ({ ...curr, phase: 'anim' }));
        });
      });
      fadeTimerRef.current = window.setTimeout(() => {
        setCrossfade({ prevItem: null, dir: 1, phase: 'idle' });
      }, 540);
    },
    [items, total]
  );

  const rotateBy = useCallback(
    (delta: number) => {
      if (total <= 1 || delta === 0) return;
      const fromIdx = prevIndexRef.current;
      const nextStep = stepIndex + delta;
      prevIndexRef.current = wrapIndex(nextStep, total);
      triggerHeroTransition(fromIdx, delta > 0 ? 1 : -1);
      setStepIndex(nextStep);
    },
    [stepIndex, total, triggerHeroTransition]
  );

  const jumpToItemIndex = useCallback(
    (targetIdx: number) => {
      if (total <= 1) return;
      const currMod = wrapIndex(stepIndex, total);
      if (targetIdx === currMod) return;
      let delta = targetIdx - currMod;
      if (delta > total / 2) delta -= total;
      if (delta < -total / 2) delta += total;
      rotateBy(delta);
    },
    [stepIndex, total, rotateBy]
  );

  // Optional autoplay
  const autoplay = Boolean(content.orbitMenuAutoplay);
  const autoplayMs = Math.round(clamp(content.orbitMenuAutoplaySec ?? 3.5, 1.8, 10) * 1000);
  useEffect(() => {
    if (!autoplay || total <= 1 || isHovered) return;
    const id = window.setInterval(() => {
      rotateBy(1);
    }, autoplayMs);
    return () => window.clearInterval(id);
  }, [autoplay, autoplayMs, total, isHovered, rotateBy]);

  // Tactile horizontal swipe support
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (total <= 1) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, a, input')) return;
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      intent: null,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active || d.pointerId !== e.pointerId) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (d.intent === null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
      d.intent = Math.abs(dx) >= Math.abs(dy) ? 'h' : 'v';
    }
    if (d.intent === 'h' && Math.abs(dx) > 12) {
      d.moved = true;
    }
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active || d.pointerId !== e.pointerId) return;
    const dx = e.clientX - d.startX;
    const wasHorizontal = d.intent === 'h';
    dragRef.current.active = false;
    dragRef.current.pointerId = null;
    if (wasHorizontal && Math.abs(dx) >= 28) {
      rotateBy(dx < 0 ? 1 : -1);
    }
  };

  // Visual configuration
  const backdropColor = content.orbitMenuBackdropColor?.trim() || '#FBEAE0';
  const surfaceColor = content.orbitMenuSurfaceColor?.trim() || '#FFFFFF';
  const trackColor = content.orbitMenuTrackColor?.trim() || '#B8A398';
  const arrowColor = content.orbitMenuArrowColor?.trim() || '#E16B8C';
  const accentColor = content.orbitMenuAccentColor?.trim() || arrowColor || theme.accentColor || '#E16B8C';
  const showTrack = content.orbitMenuShowTrack !== false;
  const peVis = resolveProductElementsVisibility(content, 'orbit_menu_showcase', {
    hasItemData: {
      comparePrice: Boolean(activeItem?.comparePrice),
      stock: Boolean(activeItem?.stockText),
      shipping: Boolean(activeItem?.shippingText),
      rating: Boolean(activeItem?.rating),
      category: Boolean(activeItem?.category || activeItem?.badge),
      promoBadge: Boolean(activeItem?.promoBadge),
    },
  });
  const peData = resolveProductElementData(activeItem, content, peVis);
  const peTypo = resolveProductTypography(blockStyle, content, theme);
  const showInfo = peVis.title || peVis.category;
  const showPrice = peVis.price || peVis.comparePrice;
  const showDescription = peVis.description;
  const hiddenSet = new Set(content.hiddenSubLayers ?? []);

  // Display mode: 'screen_priority' (default) keeps 1-5 items prioritized on the visible upper arc
  // and keeps 6+ items cleanly spaced via virtual slots; 'full_orbit' always spins a 360° ring.
  const displayMode: 'screen_priority' | 'full_orbit' =
    content.orbitMenuDisplayMode === 'full_orbit' ? 'full_orbit' : 'screen_priority';
  const visibleSlotsPref: 'auto' | 3 | 4 | 5 =
    content.orbitMenuVisibleSlots === 3 ||
    content.orbitMenuVisibleSlots === 4 ||
    content.orbitMenuVisibleSlots === 5
      ? content.orbitMenuVisibleSlots
      : 'auto';
  const visibleCap = visibleSlotsPref === 'auto' ? 5 : visibleSlotsPref;
  const isStaticScreenArc = displayMode === 'screen_priority' && total <= visibleCap;

  // Responsive circular orbit geometry matching reference video proportions
  const heroSize = Math.round(
    clamp(content.orbitMenuHeroSize ?? 176, 120, Math.min(230, Math.round(stageWidth * 0.56)))
  );
  const baseThumbSize = Math.round(clamp(content.orbitMenuThumbSize ?? 54, 34, 78));
  const thumbSize =
    isStaticScreenArc && total === 2
      ? Math.min(78, Math.round(baseThumbSize * 1.08))
      : baseThumbSize;
  const orbitRadius = Math.round(clamp(stageWidth * 0.41, 114, 174));
  const topPad =
    isStaticScreenArc && total === 2
      ? Math.max(14, Math.round(thumbSize * 0.28 + 10))
      : Math.round(thumbSize * 0.55 + 20);
  const centerY = topPad + orbitRadius;
  const archEdgeY = Math.round(centerY - Math.max(4, Math.round(heroSize * 0.04)));
  const archSag = Math.round(clamp(heroSize * 0.36, 46, 76));
  const heroCenterY = Math.round(centerY + heroSize * 0.08);
  const stageHeight = Math.round(heroCenterY + heroSize * 0.54 + 12);

  // Compute angles for Static Screen-Priority Arc (all 1..5 items visible above white curve)
  const staticArcAngles = (() => {
    if (total <= 1) return [-90];
    if (total === 2) return [-124, -56];
    if (total === 3) return [-140, -90, -40];
    if (total === 4) return [-150, -110, -70, -30];
    return [-160, -125, -90, -55, -20];
  })();

  // Compute virtual wheel slot count for Continuous 360° Orbit (never overcrowded & never sparse)
  const ringSlots = (() => {
    if (visibleSlotsPref === 3) return 6;
    if (visibleSlotsPref === 4) return 7;
    if (visibleSlotsPref === 5) return 8;
    return total >= 6 && total <= 8 ? total : 8;
  })();
  const stepDeg = ringSlots > 0 ? 360 / ringSlots : 0;
  const wheelAngle = isStaticScreenArc ? 0 : -stepIndex * stepDeg;
  const topSlot = wrapIndex(stepIndex, ringSlots);

  const variantsList = parseVariantsList(activeItem?.variants);
  const selectedVariant =
    (activeItem && selectedVariantByItem[activeItem.id]) || variantsList[0] || '';
  const qtyKey = activeItem
    ? selectedVariant
      ? `${activeItem.id}::${selectedVariant}`
      : activeItem.id
    : '';
  const activeQty = activeItem ? cartQtyMap[qtyKey] ?? cartQtyMap[activeItem.id] ?? 0 : 0;

  const unifiedButtons = resolveUnifiedCardButtons({
    blockType: 'orbit_menu_showcase',
    blockId,
    content,
    cartCheckout,
    theme,
    themeAccent: activeItem?.accentColor || accentColor,
    itemId: activeItem?.id,
    fallbackWaNumber: content.orbitMenuWhatsappNumber || fallbackWaNumber,
    itemStyleOverride: activeItem ? getItemButtonStyle?.(activeItem.id) : undefined,
  });

  const buildPayload = (): CardActionItemPayload | null => {
    if (!activeItem) return null;
    return {
      id: activeItem.id,
      title: activeItem.title || 'Menu Pilihan',
      price: activeItem.price || 'Rp 0',
      image: activeItem.image || '',
      variant: selectedVariant,
      description: activeItem.description || activeItem.category || '',
    };
  };

  const triggerPrimary = () => {
    const payload = buildPayload();
    if (!payload || !activeItem) return;
    if (onCardPrimaryAction) {
      onCardPrimaryAction({ item: payload, buttons: unifiedButtons });
    } else if (onAddCart) {
      onAddCart(activeItem, selectedVariant);
    }
  };

  const triggerSecondary = (extraButton?: ResolvedExtraCardActionSpec) => {
    const payload = buildPayload();
    if (!payload || !activeItem) return;
    if (onCardSecondaryAction) {
      onCardSecondaryAction({ item: payload, buttons: unifiedButtons, extraButton });
    } else if (onAdminCtaClick) {
      onAdminCtaClick(activeItem);
    }
  };

  if (!activeItem) {
    return (
      <div
        className="w-full py-12 px-6 text-center text-xs text-slate-500"
        style={{ backgroundColor: surfaceColor, borderRadius: `${borderRadius}px` }}
      >
        Belum ada item menu. Klik &ldquo;Tambah Menu&rdquo; di Inspector.
      </div>
    );
  }

  const activeImg = (activeItem.image || '').trim();
  const showActiveImg = Boolean(activeImg) && !brokenImgMap[`hero::${activeItem.id}::${activeImg}`];
  const prevItem = crossfade.prevItem;
  const prevImg = (prevItem?.image || '').trim();
  const showPrevImg =
    Boolean(prevItem) && Boolean(prevImg) && !brokenImgMap[`hero::${prevItem?.id}::${prevImg}`];

  const isEnteringStart = crossfade.phase === 'start';
  const heroEnterTransform = isEnteringStart
    ? `scale(0.88) rotate(${crossfade.dir * 16}deg)`
    : 'scale(1) rotate(0deg)';
  const heroEnterOpacity = isEnteringStart ? 0 : 1;

  const prevExitTransform =
    crossfade.phase === 'anim'
      ? `scale(0.9) rotate(${-crossfade.dir * 16}deg)`
      : 'scale(1) rotate(0deg)';
  const prevExitOpacity = crossfade.phase === 'anim' ? 0 : 1;

  const activeItemKey = String(activeItem.id || activeIdx);
  const arrowBtnTop = Math.round(archEdgeY + archSag * 0.52);

  return (
    <div
      ref={rootRef}
      data-orbit-menu-root={blockId}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={(e) => {
        if (!isEditor && unifiedButtons.isCardClickMode) {
          e.stopPropagation();
          triggerPrimary();
        }
      }}
      className="relative w-full overflow-hidden select-none"
      style={{
        backgroundColor: seamlessSurface ? 'transparent' : surfaceColor,
        borderRadius: `${borderRadius}px`,
        fontFamily: theme.fontFamily || 'inherit',
        ...peTypo.container,
        cursor: !isEditor && unifiedButtons.isCardClickMode ? 'pointer' : undefined,
      }}
    >
      <ProductPromoBadgeOverlay
        vis={peVis}
        data={peData}
        typo={peTypo}
        accentColor={activeItem.accentColor || accentColor}
        position="top-left"
      />
      <ProductWishlistIconOverlay
        vis={peVis}
        isWishlisted={Boolean(likedIds[activeItemKey])}
        onToggleWishlist={() =>
          setLikedIds((prev) => ({ ...prev, [activeItemKey]: !prev[activeItemKey] }))
        }
        position="top-right"
      />
      {/* Interactive Circular Orbit Stage */}
      {peVis.media && (
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        className="relative w-full overflow-hidden"
        style={{
          height: `${stageHeight}px`,
          touchAction: 'pan-y',
        }}
      >
        {/* LAYER 1: Pastel Upper Backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0"
          style={{
            height: `${archEdgeY + archSag + 24}px`,
            backgroundColor: backdropColor,
            zIndex: 1,
          }}
        />

        {/* LAYER 2: Dashed Circular Orbit Track + Rotating Orbiting Thumbnails */}
        <div
          data-canvas-sublayer="oms_orbit_ring"
          className="absolute left-1/2"
          style={{
            width: `${orbitRadius * 2}px`,
            height: `${orbitRadius * 2}px`,
            top: `${topPad}px`,
            marginLeft: `${-orbitRadius}px`,
            zIndex: 2,
          }}
        >
          {/* Crisp SVG Dashed Orbit Circle */}
          {showTrack && (
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
              viewBox={`0 0 ${orbitRadius * 2} ${orbitRadius * 2}`}
              style={
                isStaticScreenArc
                  ? {
                      transform: `rotate(${(stepIndex * 14).toFixed(2)}deg)`,
                      transition: 'transform 560ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }
                  : undefined
              }
            >
              <circle
                cx={orbitRadius}
                cy={orbitRadius}
                r={orbitRadius}
                fill="none"
                stroke={trackColor}
                strokeWidth="1.25"
                strokeDasharray="7 8"
                strokeLinecap="round"
                opacity="0.72"
              />
            </svg>
          )}

          {/* Orbiting Thumbnails: Screen-Priority Visible Arc (1-5 items) OR Continuous 360° Virtual Wheel */}
          <div
            className="absolute inset-0"
            style={{
              transform: `rotate(${wheelAngle.toFixed(3)}deg)`,
              transition: isStaticScreenArc
                ? undefined
                : 'transform 620ms cubic-bezier(0.22, 1, 0.36, 1)',
              willChange: 'transform',
            }}
          >
            {isStaticScreenArc
              ? items.map((item, idx) => {
                  const angleDeg = staticArcAngles[idx] ?? -90;
                  const angleRad = (angleDeg * Math.PI) / 180;
                  const x = orbitRadius + orbitRadius * Math.cos(angleRad);
                  const y = orbitRadius + orbitRadius * Math.sin(angleRad);
                  const isSelected = idx === activeIdx;
                  const thumbImg = (item.image || '').trim();
                  const showThumb =
                    Boolean(thumbImg) && !brokenImgMap[`thumb::${item.id}::${thumbImg}`];
                  const itemAccent = item.accentColor || accentColor;

                  return (
                    <button
                      key={item.id || idx}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        jumpToItemIndex(idx);
                      }}
                      aria-label={item.title || `Menu ${idx + 1}`}
                      title={item.title || `Menu ${idx + 1}`}
                      className="absolute flex items-center justify-center rounded-full border-0 bg-transparent p-0 cursor-pointer"
                      style={{
                        width: `${thumbSize}px`,
                        height: `${thumbSize}px`,
                        left: `${x.toFixed(2)}px`,
                        top: `${y.toFixed(2)}px`,
                        marginLeft: `${-Math.round(thumbSize / 2)}px`,
                        marginTop: `${-Math.round(thumbSize / 2)}px`,
                        transform: `scale(${isSelected ? 1.14 : 0.94})`,
                        opacity: isSelected ? 1 : 0.86,
                        boxShadow: isSelected
                          ? `0 0 0 2.5px #FFFFFF, 0 0 0 4.5px ${itemAccent}`
                          : 'none',
                        transition:
                          'transform 420ms cubic-bezier(0.22, 1, 0.36, 1), opacity 320ms ease, box-shadow 320ms ease',
                        willChange: 'transform',
                      }}
                    >
                      {showThumb ? (
                        <img
                          src={thumbImg}
                          alt={item.title || 'Menu'}
                          referrerPolicy="no-referrer"
                          draggable={false}
                          onError={() =>
                            setBrokenImgMap((prev) => ({
                              ...prev,
                              [`thumb::${item.id}::${thumbImg}`]: true,
                            }))
                          }
                          className="w-full h-full object-contain rounded-full pointer-events-none"
                          style={{
                            filter: isSelected
                              ? 'drop-shadow(0 6px 12px rgba(32, 24, 20, 0.24))'
                              : 'drop-shadow(0 3px 6px rgba(32, 24, 20, 0.14))',
                          }}
                        />
                      ) : (
                        <span
                          className="w-full h-full rounded-full flex items-center justify-center text-[10px] font-bold shadow-xs"
                          style={{
                            backgroundColor: '#FFFFFF',
                            color: itemAccent,
                            border: `1.5px solid ${itemAccent}33`,
                          }}
                        >
                          {(item.title || 'M').slice(0, 2).toUpperCase()}
                        </span>
                      )}
                    </button>
                  );
                })
              : Array.from({ length: ringSlots }, (_, slotIdx) => {
                  let slotOffset = slotIdx - topSlot;
                  if (slotOffset > ringSlots / 2) slotOffset -= ringSlots;
                  if (slotOffset <= -ringSlots / 2) slotOffset += ringSlots;
                  const itemIdx = wrapIndex(stepIndex + slotOffset, total);
                  const item = items[itemIdx];
                  if (!item) return null;

                  const angleDeg = -90 + slotIdx * stepDeg;
                  const angleRad = (angleDeg * Math.PI) / 180;
                  const x = orbitRadius + orbitRadius * Math.cos(angleRad);
                  const y = orbitRadius + orbitRadius * Math.sin(angleRad);
                  const isSelected = slotOffset === 0;
                  const thumbImg = (item.image || '').trim();
                  const showThumb =
                    Boolean(thumbImg) && !brokenImgMap[`thumb::${item.id}::${thumbImg}`];

                  return (
                    <button
                      key={`slot-${slotIdx}`}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (slotOffset !== 0) rotateBy(slotOffset);
                      }}
                      aria-label={item.title || `Menu ${itemIdx + 1}`}
                      title={item.title || `Menu ${itemIdx + 1}`}
                      className="absolute flex items-center justify-center rounded-full border-0 bg-transparent p-0 cursor-pointer"
                      style={{
                        width: `${thumbSize}px`,
                        height: `${thumbSize}px`,
                        left: `${x.toFixed(2)}px`,
                        top: `${y.toFixed(2)}px`,
                        marginLeft: `${-Math.round(thumbSize / 2)}px`,
                        marginTop: `${-Math.round(thumbSize / 2)}px`,
                        transform: `rotate(${(-wheelAngle).toFixed(3)}deg) scale(${
                          isSelected ? 1.08 : 0.96
                        })`,
                        transition: 'transform 620ms cubic-bezier(0.22, 1, 0.36, 1)',
                        willChange: 'transform',
                      }}
                    >
                      {showThumb ? (
                        <img
                          src={thumbImg}
                          alt={item.title || 'Menu'}
                          referrerPolicy="no-referrer"
                          draggable={false}
                          onError={() =>
                            setBrokenImgMap((prev) => ({
                              ...prev,
                              [`thumb::${item.id}::${thumbImg}`]: true,
                            }))
                          }
                          className="w-full h-full object-contain rounded-full pointer-events-none"
                          style={{
                            filter: isSelected
                              ? 'drop-shadow(0 6px 10px rgba(32, 24, 20, 0.22))'
                              : 'drop-shadow(0 3px 6px rgba(32, 24, 20, 0.14))',
                          }}
                        />
                      ) : (
                        <span
                          className="w-full h-full rounded-full flex items-center justify-center text-[10px] font-bold shadow-xs"
                          style={{
                            backgroundColor: '#FFFFFF',
                            color: accentColor,
                            border: `1.5px solid ${accentColor}33`,
                          }}
                        >
                          {(item.title || 'M').slice(0, 2).toUpperCase()}
                        </span>
                      )}
                    </button>
                  );
                })}
          </div>
        </div>

        {/* LAYER 3: Curved White Masking Arch (Sits ABOVE lower orbiting plates, BELOW hero dish!) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0"
          style={{
            top: `${archEdgeY}px`,
            zIndex: 6,
          }}
        >
          <svg
            viewBox={`0 0 1000 ${Math.max(120, stageHeight - archEdgeY + 4)}`}
            preserveAspectRatio="none"
            className="block w-full h-full"
          >
            <path
              d={`M 0,0 Q 500,${archSag * 2} 1000,0 L 1000,${Math.max(
                120,
                stageHeight - archEdgeY + 4
              )} L 0,${Math.max(120, stageHeight - archEdgeY + 4)} Z`}
              fill={surfaceColor}
            />
          </svg>
        </div>

        {/* LAYER 4: Hero Center Plate (Overlaps pastel-to-white curved arch cleanly!) */}
        <div
          data-canvas-sublayer={`oms_img_${activeItemKey}`}
          className="pointer-events-none absolute left-1/2 flex items-center justify-center"
          style={{
            width: `${heroSize}px`,
            height: `${heroSize}px`,
            top: `${heroCenterY - Math.round(heroSize / 2)}px`,
            marginLeft: `${-Math.round(heroSize / 2)}px`,
            zIndex: 12,
          }}
        >
          {/* Soft grounded contact shadow beneath hero plate */}
          <div
            aria-hidden="true"
            className="absolute rounded-full pointer-events-none"
            style={{
              inset: '10% 8% -4% 8%',
              background:
                'radial-gradient(ellipse at center, rgba(28, 22, 18, 0.22) 0%, rgba(28, 22, 18, 0.08) 56%, rgba(28, 22, 18, 0) 76%)',
              filter: 'blur(6px)',
            }}
          />

          {/* Exiting previous plate layer (smooth crossfade out) */}
          {showPrevImg && (
            <img
              key={`prev-${prevItem?.id}`}
              src={prevImg}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              draggable={false}
              className="absolute inset-0 w-full h-full object-contain rounded-full pointer-events-none"
              style={{
                opacity: prevExitOpacity,
                transform: prevExitTransform,
                transition:
                  crossfade.phase === 'anim'
                    ? 'opacity 480ms ease, transform 520ms cubic-bezier(0.22, 1, 0.36, 1)'
                    : 'none',
                filter: 'drop-shadow(0 12px 18px rgba(30, 22, 18, 0.18))',
                willChange: 'transform, opacity',
              }}
            />
          )}

          {/* Active Hero Plate */}
          <div
            key={`curr-${activeItemKey}`}
            className="relative w-full h-full flex items-center justify-center"
            style={{
              opacity: heroEnterOpacity,
              transform: heroEnterTransform,
              transition:
                crossfade.phase === 'anim'
                  ? 'opacity 480ms ease, transform 520ms cubic-bezier(0.22, 1, 0.36, 1)'
                  : 'none',
              willChange: 'transform, opacity',
            }}
          >
            {showActiveImg ? (
              <img
                src={activeImg}
                alt={activeItem.title || 'Menu Utama'}
                referrerPolicy="no-referrer"
                draggable={false}
                onError={() =>
                  setBrokenImgMap((prev) => ({
                    ...prev,
                    [`hero::${activeItem.id}::${activeImg}`]: true,
                  }))
                }
                className="w-full h-full object-contain rounded-full pointer-events-none"
                style={{
                  filter: 'drop-shadow(0 14px 20px rgba(30, 22, 18, 0.2))',
                  transform:
                    typeof activeItem.imageZoom === 'number' &&
                    Number.isFinite(activeItem.imageZoom) &&
                    activeItem.imageZoom !== 100
                      ? `scale(${Math.max(50, Math.min(250, activeItem.imageZoom)) / 100})`
                      : undefined,
                  transformOrigin: 'center center',
                  transition: 'transform 160ms ease',
                }}
              />
            ) : (
              <div
                className="w-4/5 h-4/5 rounded-full flex flex-col items-center justify-center gap-1.5 text-center px-3 shadow-inner"
                style={{
                  backgroundColor: '#F8FAFC',
                  border: `2px dashed ${accentColor}44`,
                  color: '#64748B',
                }}
              >
                <ShoppingBag className="w-6 h-6 opacity-60" />
                <span className="text-[11px] font-semibold line-clamp-2">
                  {activeItem.title || 'Upload Foto Menu'}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* LAYER 5: Floating Left & Right Circular Down-Arrow Navigation Buttons */}
        {total > 1 && (
          <>
            <button
              type="button"
              data-canvas-sublayer="oms_nav_arrows"
              onClick={(e) => {
                e.stopPropagation();
                rotateBy(-1);
              }}
              aria-label="Putar menu sebelumnya"
              title="Menu sebelumnya"
              className="absolute left-3.5 w-10 h-10 rounded-full flex items-center justify-center border border-black/[0.04] bg-white transition-transform active:scale-90 hover:scale-105 cursor-pointer"
              style={{
                top: `${arrowBtnTop}px`,
                zIndex: 15,
                color: arrowColor,
                boxShadow: '0 8px 20px rgba(15, 23, 42, 0.1), 0 2px 6px rgba(15, 23, 42, 0.05)',
              }}
            >
              <ArrowDown className="w-[18px] h-[18px]" strokeWidth={2} />
            </button>

            <button
              type="button"
              data-canvas-sublayer="oms_nav_arrows"
              onClick={(e) => {
                e.stopPropagation();
                rotateBy(1);
              }}
              aria-label="Putar menu berikutnya"
              title="Menu berikutnya"
              className="absolute right-3.5 w-10 h-10 rounded-full flex items-center justify-center border border-black/[0.04] bg-white transition-transform active:scale-90 hover:scale-105 cursor-pointer"
              style={{
                top: `${arrowBtnTop}px`,
                zIndex: 15,
                color: arrowColor,
                boxShadow: '0 8px 20px rgba(15, 23, 42, 0.1), 0 2px 6px rgba(15, 23, 42, 0.05)',
              }}
            >
              <ArrowDown className="w-[18px] h-[18px]" strokeWidth={2} />
            </button>
          </>
        )}
      </div>
      )}

      {/* LAYER 6: Standard Card Idea Product Info + Variants + Unified Action Bar */}
      {(showInfo ||
        showPrice ||
        showDescription ||
        peVis.stock ||
        peVis.shipping ||
        peVis.rating ||
        peVis.variants ||
        peVis.quantity ||
        (peVis.cta && (unifiedButtons.primary.enabled || unifiedButtons.secondary.enabled))) && (
        <div
          className="relative px-5 pt-2 pb-5 text-center flex flex-col items-center"
          style={{ backgroundColor: surfaceColor, zIndex: 14 }}
        >
          {!hiddenSet.has(`oms_info_${activeItemKey}`) && (showInfo || showPrice || showDescription) && (
            <div
              data-canvas-sublayer={`oms_info_${activeItemKey}`}
              className="flex flex-col items-center max-w-[270px]"
            >
              {peVis.category && peData.category && (
                <span
                  className="text-[10px] font-bold uppercase tracking-[0.14em] mb-1"
                  style={{ color: accentColor, ...peTypo.category }}
                >
                  {peData.category}
                </span>
              )}
              {peVis.title && (
                <h3
                  style={peTypo.title}
                  className="text-[16.5px] font-bold text-[#1E2430] leading-snug"
                >
                  {peData.title || 'Menu Pilihan'}
                </h3>
              )}
              {(peVis.price || peVis.comparePrice) && (peData.price || peData.comparePrice) && (
                <div className="mt-1 flex flex-wrap items-baseline justify-center gap-1.5">
                  {peVis.price && peData.price && (
                    <div
                      style={peTypo.price}
                      className="text-[16px] font-extrabold text-[#111827] tabular-nums"
                    >
                      {peData.price}
                    </div>
                  )}
                  {peVis.comparePrice && peData.comparePrice && (
                    <span
                      style={peTypo.comparePrice}
                      className="text-[12px] font-medium text-slate-400 line-through tabular-nums"
                    >
                      {peData.comparePrice}
                    </span>
                  )}
                </div>
              )}
              {peVis.description && peData.description && (
                <p
                  style={peTypo.description}
                  className="mt-1.5 text-[12px] text-[#64748B] leading-relaxed line-clamp-2"
                >
                  {peData.description}
                </p>
              )}
            </div>
          )}

          {/* Optional Variant Selector */}
          {peVis.variants && peData.variants.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
              {peData.variants.map((v) => {
                const isSel = selectedVariant === v;
                return (
                  <button
                    key={v}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedVariantByItem((prev) => ({ ...prev, [activeItem.id]: v }));
                    }}
                    className="px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer border"
                    style={{
                      ...peTypo.meta,
                      backgroundColor: isSel ? accentColor : '#F8FAFC',
                      color: isSel ? '#FFFFFF' : '#475569',
                      borderColor: isSel ? accentColor : '#E2E8F0',
                    }}
                  >
                    {v}
                  </button>
                );
              })}
            </div>
          )}

          {/* Universal 14-Element Supplements (Stok, Ongkir, Rating, Jumlah) */}
          <div className="mt-2 w-full max-w-[270px]">
            <ProductMetaSupplement
              vis={peVis}
              data={peData}
              typo={peTypo}
              accentColor={activeItem.accentColor || accentColor}
              align={peTypo.align ?? 'center'}
              compact
              skip={{
                category: true,
                promoBadge: true,
                comparePrice: true,
                description: true,
                variants: true,
                wishlist: true,
              }}
              quantity={preQtyByItem[activeItemKey] ?? 1}
              onChangeQuantity={(next) =>
                setPreQtyByItem((prev) => ({ ...prev, [activeItemKey]: next }))
              }
            />
          </div>

          {/* Unified Card Idea Action Bar (Cart / Order / Consult WA) */}
          {peVis.cta &&
            unifiedButtons.hasVisibleButtons &&
            !isOverlayCardButtonPosition(unifiedButtons.buttonPosition) && (
              <div
                className={`mt-3.5 w-full mx-auto ${
                  unifiedButtons.primary.paddingX !== undefined ? '' : 'max-w-[230px]'
                }`}
              >
                <UnifiedCardActionBar
                  buttons={unifiedButtons}
                  isEditor={isEditor}
                  activeQty={activeQty}
                  onPrimaryClick={triggerPrimary}
                  onIncQty={() => {
                    if (onIncCart) onIncCart(activeItem, selectedVariant);
                    else triggerPrimary();
                  }}
                  onDecQty={() => {
                    if (onDecCart) onDecCart(activeItem, selectedVariant);
                  }}
                  onSecondaryClick={() => triggerSecondary()}
                  onExtraButtonClick={(btn) => triggerSecondary(btn)}
                />
              </div>
            )}
        </div>
      )}
      {peVis.cta &&
        unifiedButtons.hasVisibleButtons &&
        isOverlayCardButtonPosition(unifiedButtons.buttonPosition) && (
          <div
            data-canvas-sublayer="oms_cart"
            className={getCardButtonOverlayPositionClass(unifiedButtons.buttonPosition)}
          >
            <UnifiedCardActionBar
              buttons={unifiedButtons}
              inline
              isEditor={isEditor}
              activeQty={activeQty}
              onPrimaryClick={triggerPrimary}
              onIncQty={() => {
                if (onIncCart) onIncCart(activeItem, selectedVariant);
                else triggerPrimary();
              }}
              onDecQty={() => {
                if (onDecCart) onDecCart(activeItem, selectedVariant);
              }}
              onSecondaryClick={() => triggerSecondary()}
              onExtraButtonClick={(btn) => triggerSecondary(btn)}
            />
          </div>
        )}
    </div>
  );
}
