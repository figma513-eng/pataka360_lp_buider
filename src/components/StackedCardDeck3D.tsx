import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Layers } from 'lucide-react';
import type {
  BlockContent,
  CardAnimHeightMode,
  CardStackDirection,
  CardStackSwipeMode,
  SlideDotsPosition,
} from '../types/builder';
import { SlideIndicator } from './SlideIndicator';

export interface StackedCardDeckItem {
  id: string;
  label?: string;
  node: React.ReactNode;
}

interface StackedCardDeck3DProps {
  content: BlockContent;
  accentColor?: string;
  items: StackedCardDeckItem[];
  isEditor?: boolean;
  selectedChildId?: string | null;
  emptyNode?: React.ReactNode;
}

export interface ResolvedCardStack3DMetrics {
  peekGapPx: number;
  scaleStep: number;
  scaleStepPct: number;
  visibleCount: number;
  direction: CardStackDirection;
  swipeMode: CardStackSwipeMode;
  cardWidthPct: number;
  heightMode: CardAnimHeightMode;
  cardHeightPx: number;
  innerScroll: boolean;
  speedMs: number;
  floatingShadow: boolean;
  showDots: boolean;
  dotsPosition: SlideDotsPosition;
  showArrows: boolean;
  loop: boolean;
  autoplay: boolean;
  autoplayIntervalMs: number;
  touchSwipe: boolean;
  mouseDrag: boolean;
}

export function resolveCardStack3DMetrics(content: BlockContent): ResolvedCardStack3DMetrics {
  const peekGapPx = Math.max(4, Math.min(64, Number(content.cardStackPeekGap ?? 16) || 16));
  const scaleStepPct = Math.max(3, Math.min(12, Number(content.cardStackScaleStep ?? 6) || 6));
  const visibleCount = Math.max(2, Math.min(5, Math.round(Number(content.cardStackVisibleCount ?? 4) || 4)));
  const direction: CardStackDirection = content.cardStackDirection === 'bottom' ? 'bottom' : 'top';
  const swipeMode: CardStackSwipeMode =
    content.cardStackSwipeMode === 'down_only' || content.cardStackSwipeMode === 'up_only'
      ? content.cardStackSwipeMode
      : 'both';
  const cardWidthPct = Math.max(60, Math.min(100, Number(content.cardAnimCardWidthPct ?? 94) || 94));
  const heightMode: CardAnimHeightMode = content.cardAnimHeightMode === 'manual' ? 'manual' : 'auto';
  const cardHeightPx = Math.max(200, Math.min(760, Number(content.cardAnimHeightPx ?? 380) || 380));
  // Scroll di dalam card selalu nonaktif di Tumpukan Card 3D karena arah slide sudah atas/bawah
  const innerScroll = false;
  const speedMs = Math.max(180, Math.min(900, Number(content.sliderSpeedMs ?? 420) || 420));
  const floatingShadow = content.cardAnimFloatingShadow !== false;
  const showDots = content.sliderShowDots !== false;
  const dotsPosition: SlideDotsPosition = content.sliderDotsPosition ?? 'below';
  const showArrows = content.sliderShowArrows !== false;
  const loop = content.sliderLoop !== false;
  const autoplay = Boolean(content.sliderAutoplay);
  const autoplayIntervalMs = Math.max(
    1500,
    Math.min(15000, Number(content.sliderAutoplayIntervalMs ?? 4200) || 4200)
  );
  const touchSwipe = content.sliderTouchSwipe !== false;
  const mouseDrag = content.sliderMouseDrag !== false;

  return {
    peekGapPx,
    scaleStep: scaleStepPct / 100,
    scaleStepPct,
    visibleCount,
    direction,
    swipeMode,
    cardWidthPct,
    heightMode,
    cardHeightPx,
    innerScroll,
    speedMs,
    floatingShadow,
    showDots,
    dotsPosition,
    showArrows,
    loop,
    autoplay,
    autoplayIntervalMs,
    touchSwipe,
    mouseDrag,
  };
}

/**
 * Perspective-compressed vertical peek offset so deeper cards nestle naturally like iOS depth stacks.
 */
export function computeStackOffsetY(
  depth: number,
  peekGapPx: number,
  direction: CardStackDirection
): number {
  if (depth <= 0) return 0;
  const compression = Math.max(0.74, 1 - Math.max(0, depth - 1) * 0.06);
  const dist = peekGapPx * depth * compression;
  return direction === 'top' ? -dist : dist;
}

function isInteractiveNode(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest(
      'button, a, input, textarea, select, option, label, [role="button"], [contenteditable="true"], [data-no-card-swipe="true"]'
    )
  );
}

export function StackedCardDeck3D({
  content,
  accentColor = '#17243D',
  items,
  isEditor = false,
  selectedChildId = null,
  emptyNode,
}: StackedCardDeck3DProps) {
  const m = useMemo(() => resolveCardStack3DMetrics(content), [content]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [autoHeightPx, setAutoHeightPx] = useState<number | null>(null);

  // Transient circular loop states so departing/entering cards glide off/on the bottom edge
  // cleanly instead of flying across the middle of the deck.
  const [exitingCard, setExitingCard] = useState<{
    idx: number;
    phase: 'exit' | 'reenter';
  } | null>(null);
  const [enteringFromEdgeIdx, setEnteringFromEdgeIdx] = useState<number | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const bodyRefs = useRef<(HTMLDivElement | null)[]>([]);
  const timersRef = useRef<number[]>([]);
  const rafRef = useRef<number[]>([]);
  const gestureRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    startTime: number;
    target: EventTarget | null;
    lockedAxis: 'none' | 'x' | 'y';
    moved: boolean;
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    startTime: 0,
    target: null,
    lockedAxis: 'none',
    moved: false,
  });
  const suppressClickUntilRef = useRef<number>(0);

  const clearAnimTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    rafRef.current.forEach((id) => window.cancelAnimationFrame(id));
    rafRef.current = [];
  };

  useEffect(() => {
    return () => clearAnimTimers();
  }, []);

  useEffect(() => {
    if (items.length === 0) {
      if (activeIdx !== 0) setActiveIdx(0);
    } else if (activeIdx >= items.length) {
      setActiveIdx(items.length - 1);
    }
  }, [items.length, activeIdx]);

  useEffect(() => {
    if (!isEditor || !selectedChildId) return;
    const found = items.findIndex((it) => it.id === selectedChildId);
    if (found >= 0 && found !== activeIdx) {
      clearAnimTimers();
      setExitingCard(null);
      setEnteringFromEdgeIdx(null);
      setActiveIdx(found);
    }
  }, [isEditor, selectedChildId, items, activeIdx]);

  const N = items.length;
  const isCircular = m.loop && N > 1;
  const itemIdsKey = items.map((it) => it.id).join('|');

  useLayoutEffect(() => {
    if (m.heightMode !== 'auto' || N === 0) {
      setAutoHeightPx(null);
      return;
    }
    const measure = () => {
      let maxH = 0;
      for (let i = 0; i < N; i += 1) {
        const el = bodyRefs.current[i];
        if (!el) continue;
        const h = Math.ceil(el.scrollHeight || el.getBoundingClientRect().height || 0);
        if (h > maxH) maxH = h;
      }
      if (maxH > 0) {
        const clamped = Math.max(180, Math.min(1200, maxH));
        setAutoHeightPx((prev) => (prev === clamped ? prev : clamped));
      }
    };

    measure();

    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => measure());
    for (let i = 0; i < N; i += 1) {
      const el = bodyRefs.current[i];
      if (el) ro.observe(el);
    }
    return () => ro.disconnect();
  }, [m.heightMode, m.cardWidthPct, N, itemIdsKey]);

  const transitionTo = (
    nextRaw: number,
    kind: 'forward' | 'backward' | 'drag-backward' | 'jump' = 'jump'
  ) => {
    if (N <= 1) return;
    let target = nextRaw;
    if (m.loop) {
      target = ((nextRaw % N) + N) % N;
    } else {
      target = Math.max(0, Math.min(N - 1, nextRaw));
    }
    if (target === activeIdx) return;

    clearAnimTimers();

    if (isCircular) {
      if (kind === 'forward') {
        const leaving = activeIdx;
        setEnteringFromEdgeIdx(null);
        setExitingCard({ idx: leaving, phase: 'exit' });
        setActiveIdx(target);
        const t1 = window.setTimeout(() => {
          setExitingCard({ idx: leaving, phase: 'reenter' });
          const r1 = window.requestAnimationFrame(() => {
            const r2 = window.requestAnimationFrame(() => {
              setExitingCard(null);
            });
            rafRef.current.push(r2);
          });
          rafRef.current.push(r1);
        }, m.speedMs);
        timersRef.current.push(t1);
        return;
      }

      if (kind === 'backward') {
        // Instantly stage the incoming card just outside the bottom edge (invisible),
        // then animate it smoothly up into the foreground on the next paint frame.
        setExitingCard(null);
        setEnteringFromEdgeIdx(target);
        setActiveIdx(target);
        const r1 = window.requestAnimationFrame(() => {
          const r2 = window.requestAnimationFrame(() => {
            setEnteringFromEdgeIdx(null);
          });
          rafRef.current.push(r2);
        });
        rafRef.current.push(r1);
        return;
      }

      if (kind === 'drag-backward') {
        // Incoming card is already positioned near the bottom from live drag;
        // clearing drag state glides it seamlessly to y = 0.
        setExitingCard(null);
        setEnteringFromEdgeIdx(null);
        setActiveIdx(target);
        return;
      }
    }

    setExitingCard(null);
    setEnteringFromEdgeIdx(null);
    setActiveIdx(target);
  };

  useEffect(() => {
    if (isEditor || !m.autoplay || N <= 1 || isDragging) return;
    const timer = window.setInterval(() => {
      transitionTo(activeIdx + 1, 'forward');
    }, m.autoplayIntervalMs);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEditor, m.autoplay, m.autoplayIntervalMs, m.loop, N, isDragging, activeIdx, m.speedMs]);

  const isTopStack = m.direction === 'top';
  const allowDown = m.swipeMode !== 'up_only';
  const allowUp = m.swipeMode !== 'down_only';
  const allowBackward = m.swipeMode === 'both';
  const forwardSign =
    m.swipeMode === 'down_only' ? 1 : m.swipeMode === 'up_only' ? -1 : isTopStack ? 1 : -1;
  const canGoNext = N > 1 && (m.loop || activeIdx < N - 1);
  const canGoPrev = N > 1 && allowBackward && (m.loop || activeIdx > 0);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isEditor || N <= 1) return;
    if (e.pointerType === 'mouse' && (!m.mouseDrag || e.button !== 0)) return;
    if (e.pointerType === 'touch' && !m.touchSwipe) return;
    if (isInteractiveNode(e.target)) return;

    gestureRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: Date.now(),
      target: e.target,
      lockedAxis: 'none',
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    if (!g.active || g.pointerId !== e.pointerId) return;
    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;

    if (g.lockedAxis === 'none') {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dx) > Math.abs(dy) * 1.05) {
        g.lockedAxis = 'x';
        g.active = false;
        setIsDragging(false);
        setDragY(0);
        return;
      }
      if ((dy > 0 && !allowDown) || (dy < 0 && !allowUp)) {
        g.lockedAxis = 'x';
        g.active = false;
        setIsDragging(false);
        setDragY(0);
        return;
      }
      clearAnimTimers();
      setExitingCard(null);
      setEnteringFromEdgeIdx(null);
      g.lockedAxis = 'y';
      g.moved = true;
      setIsDragging(true);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }

    if (g.lockedAxis === 'y') {
      const signedDy = forwardSign * dy;
      if (!allowBackward && signedDy < 0) {
        setDragY(0);
        return;
      }
      const forwardDir = signedDy > 0;
      const blocked = forwardDir ? !canGoNext : !canGoPrev;
      const clamped = blocked ? dy * 0.22 : Math.max(-240, Math.min(240, dy));
      setDragY(clamped);
    }
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    if (!g.active || g.pointerId !== e.pointerId) return;
    g.active = false;

    if (g.lockedAxis === 'y' && g.moved) {
      const dy = e.clientY - g.startY;
      const signedDy = forwardSign * dy;
      const elapsed = Math.max(1, Date.now() - g.startTime);
      const velocity = Math.abs(dy) / elapsed;
      const threshold = 44;
      const isForwardSwipe = signedDy >= threshold || (signedDy > 20 && velocity > 0.32);
      const isBackwardSwipe =
        allowBackward && (signedDy <= -threshold || (signedDy < -20 && velocity > 0.32));

      setIsDragging(false);
      setDragY(0);

      if (isForwardSwipe && canGoNext) {
        transitionTo(activeIdx + 1, 'forward');
      } else if (isBackwardSwipe && canGoPrev) {
        transitionTo(activeIdx - 1, 'drag-backward');
      }

      suppressClickUntilRef.current = Date.now() + 260;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    } else {
      setIsDragging(false);
      setDragY(0);
    }

    g.lockedAxis = 'none';
    g.moved = false;
  };

  if (N === 0) {
    return (
      <div className="space-y-1.5">
        {isEditor && (
          <div className="flex items-center justify-between text-[10px] font-semibold text-[#059669] bg-[#ECFDF6] border border-[#00C98A]/35 rounded-md px-2 py-0.5 select-none">
            <span className="inline-flex items-center gap-1">
              <Layers className="w-3 h-3" />
              <span>Tumpukan Card 3D (Kosong)</span>
            </span>
          </div>
        )}
        {emptyNode ?? (
          <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-slate-300 rounded-2xl">
            Tarik &amp; lepas beberapa blok atau alat ke sini untuk ditumpuk 3D ke atas/bawah
          </div>
        )}
      </div>
    );
  }

  const behindLayers = Math.min(Math.max(1, N - 1), m.visibleCount);
  const stackHeadroom = Math.ceil(
    Math.abs(computeStackOffsetY(behindLayers, m.peekGapPx, m.direction)) + 3
  );

  // positive dragProgress => dragging toward NEXT card; negative => dragging toward PREV card
  const dragForwardRaw = forwardSign * dragY;
  const dragProgress = isDragging
    ? Math.max(-1, Math.min(1, dragForwardRaw / 150))
    : 0;
  const effectiveHeightPx =
    m.heightMode === 'auto' ? (autoHeightPx ?? m.cardHeightPx) : m.cardHeightPx;
  const exitOffset = effectiveHeightPx + 56;
  const exitSign = forwardSign;
  const prevCircularIdx = (activeIdx - 1 + N) % N;

  return (
    <div className="relative w-full select-none" style={{ overflow: 'hidden' }}>
      {/* Compact Editor Bar for quick Up/Down switching */}
      {isEditor && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="mb-1 flex items-center justify-between gap-2 text-[10px] font-semibold text-[#51637D] bg-white/90 border border-[#DCE5EF] rounded-lg px-2 py-0.5 select-none"
        >
          <span className="inline-flex items-center gap-1 truncate">
            <Layers className="w-3 h-3 text-[#00A873] shrink-0" />
            <span className="truncate">
              Tumpukan 3D ({Math.min(activeIdx + 1, N)}/{N}) · Jarak {m.peekGapPx}px
            </span>
          </span>
          {N > 1 && (
            <span className="inline-flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                title="Naik ke card sebelumnya"
                onClick={() => transitionTo(activeIdx - 1, 'backward')}
                disabled={!canGoPrev}
                className="w-4 h-4 rounded bg-[#F8FBFE] border border-[#DCE5EF] text-[#17243D] inline-flex items-center justify-center disabled:opacity-35 cursor-pointer"
              >
                <ChevronUp className="w-3 h-3" />
              </button>
              <button
                type="button"
                title="Turun ke card berikutnya"
                onClick={() => transitionTo(activeIdx + 1, 'forward')}
                disabled={!canGoNext}
                className="w-4 h-4 rounded bg-[#F8FBFE] border border-[#DCE5EF] text-[#17243D] inline-flex items-center justify-center disabled:opacity-35 cursor-pointer"
              >
                <ChevronDown className="w-3 h-3" />
              </button>
            </span>
          )}
        </div>
      )}

      {/* 3D Vertical Depth Stack Stage */}
      <div
        ref={stageRef}
        data-stack-deck-stage="true"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        className="relative w-full"
        style={{
          paddingTop: isTopStack ? `${stackHeadroom}px` : '4px',
          paddingBottom: isTopStack
            ? m.showDots && m.dotsPosition === 'below'
              ? '10px'
              : '12px'
            : `${stackHeadroom + 4}px`,
          touchAction: m.touchSwipe ? 'pan-x' : 'auto',
          overflow: 'hidden',
        }}
      >
        <div
          className="relative mx-auto"
          style={{
            width: `${m.cardWidthPct}%`,
            height: `${effectiveHeightPx}px`,
            perspective: '1100px',
            transition: m.heightMode === 'auto' ? 'height 220ms ease' : undefined,
          }}
        >
          {items.map((item, idx) => {
            // In circular loop mode, EVERY card behind wraps endlessly (0, 1, ..., N-1)
            const rel = isCircular ? (idx - activeIdx + N) % N : idx - activeIdx;
            const isFront = rel === 0;
            const isExiting = exitingCard !== null && exitingCard.idx === idx;
            const isEnteringEdge = enteringFromEdgeIdx === idx;
            const isPrevIncomingDrag =
              dragProgress < 0 &&
              (isCircular ? idx === prevCircularIdx && !isFront : rel === -1);

            let translateY = 0;
            let scale = 1;
            let opacity = 1;
            let zIndex = 30;
            let pointerEvents: 'auto' | 'none' = 'auto';
            let brightness = 1;
            let disableTransition = isDragging;

            if (isEnteringEdge) {
              // Staged off the bottom edge for 1 frame before gliding up into foreground
              translateY = exitSign * exitOffset;
              scale = 1.02;
              opacity = 0;
              zIndex = 36;
              pointerEvents = 'none';
              disableTransition = true;
            } else if (isExiting && exitingCard?.phase === 'exit') {
              // Departing front card smoothly glides down off the bottom edge
              translateY = exitSign * exitOffset;
              scale = 1.02;
              opacity = 0;
              zIndex = 36;
              pointerEvents = 'none';
            } else if (isExiting && exitingCard?.phase === 'reenter') {
              // Silently teleport behind the stack (still invisible) before fading into the back
              const backDepth = Math.min(rel, m.visibleCount);
              translateY = computeStackOffsetY(backDepth, m.peekGapPx, m.direction);
              scale = Math.max(0.7, 1 - backDepth * m.scaleStep);
              opacity = 0;
              zIndex = Math.max(1, 30 - rel);
              pointerEvents = 'none';
              disableTransition = true;
            } else if (isPrevIncomingDrag) {
              // Live drag UP: pull previous card smoothly up from bottom edge
              const p = -dragProgress;
              translateY = exitSign * (1 - p) * Math.min(exitOffset, effectiveHeightPx * 0.72);
              scale = 1.02 - p * 0.02;
              opacity = Math.min(1, p * 1.45);
              zIndex = 36;
              pointerEvents = 'none';
            } else if (isFront) {
              if (dragProgress > 0) {
                translateY = dragY;
                scale = 1 + dragProgress * 0.015;
                opacity = Math.max(0.25, 1 - dragProgress * 0.45);
                zIndex = 35;
              } else if (dragProgress < 0) {
                const p = -dragProgress;
                translateY = computeStackOffsetY(p, m.peekGapPx, m.direction);
                scale = 1 - p * m.scaleStep;
                opacity = 1 - p * 0.04;
                brightness = 1 - p * 0.04;
                zIndex = 29;
              } else {
                translateY = 0;
                scale = 1;
                opacity = 1;
                zIndex = 30;
              }
            } else if (rel > 0) {
              const effectiveDepth = Math.max(0, rel - dragProgress);
              if (effectiveDepth > m.visibleCount + 0.6) {
                translateY = computeStackOffsetY(m.visibleCount + 1, m.peekGapPx, m.direction);
                scale = Math.max(0.68, 1 - (m.visibleCount + 1) * m.scaleStep);
                opacity = 0;
                zIndex = Math.max(1, 30 - rel);
                pointerEvents = 'none';
              } else {
                translateY = computeStackOffsetY(effectiveDepth, m.peekGapPx, m.direction);
                scale = Math.max(0.7, 1 - effectiveDepth * m.scaleStep);
                opacity = Math.max(0.22, 1 - effectiveDepth * 0.14);
                brightness = Math.max(0.86, 1 - effectiveDepth * 0.035);
                zIndex = Math.max(2, 30 - rel);
                pointerEvents = effectiveDepth <= m.visibleCount ? 'auto' : 'none';
              }
            } else {
              // Non-loop mode: cards already passed (rel < 0) sit hidden outside bottom edge
              translateY = exitSign * exitOffset;
              scale = 1.02;
              opacity = 0;
              zIndex = Math.max(32, 40 + rel);
              pointerEvents = 'none';
            }

            const cardShadow = !m.floatingShadow
              ? undefined
              : isFront
              ? '0 20px 38px -12px rgba(15, 23, 42, 0.24), 0 4px 14px -4px rgba(15, 23, 42, 0.10)'
              : '0 10px 24px -10px rgba(15, 23, 42, 0.18), 0 2px 6px -2px rgba(15, 23, 42, 0.08)';

            return (
              <div
                key={item.id}
                onClick={(e) => {
                  if (Date.now() < suppressClickUntilRef.current) {
                    e.preventDefault();
                    e.stopPropagation();
                    return;
                  }
                  if (rel > 0 && !isExiting) {
                    e.stopPropagation();
                    transitionTo(idx, rel === 1 ? 'forward' : 'jump');
                  }
                }}
                style={{
                  position: 'absolute',
                  inset: 0,
                  transformOrigin: isTopStack ? 'center top' : 'center bottom',
                  transform: `translate3d(0, ${translateY.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`,
                  opacity,
                  filter: brightness < 0.995 ? `brightness(${brightness.toFixed(3)})` : undefined,
                  zIndex,
                  pointerEvents,
                  cursor: rel > 0 ? 'pointer' : undefined,
                  transition: disableTransition
                    ? 'none'
                    : `transform ${m.speedMs}ms cubic-bezier(0.22, 1, 0.36, 1), opacity ${Math.round(
                        m.speedMs * 0.85
                      )}ms ease, filter ${m.speedMs}ms ease`,
                  willChange: 'transform, opacity',
                }}
              >
                <div
                  className="relative w-full h-full rounded-[24px]"
                  style={{
                    boxShadow: cardShadow,
                    overflow: 'hidden',
                  }}
                >
                  <div
                    ref={(el) => {
                      bodyRefs.current[idx] = el;
                    }}
                    className={m.heightMode === 'auto' ? 'w-full' : 'w-full min-h-full'}
                    style={{
                      pointerEvents: isFront ? 'auto' : 'none',
                    }}
                  >
                    {item.node}
                  </div>
                </div>
              </div>
            );
          })}

          {/* Floating Overlay Slide Indicator directly on top of the front card */}
          {m.showDots && m.dotsPosition === 'overlay' && N > 1 && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-[45] flex justify-center"
            >
              <SlideIndicator
                count={N}
                activeIndex={activeIdx}
                onSelect={(idx) => {
                  const diff = isCircular ? (idx - activeIdx + N) % N : idx - activeIdx;
                  if (diff === 1) transitionTo(idx, 'forward');
                  else if (isCircular && diff === N - 1) transitionTo(idx, 'backward');
                  else transitionTo(idx, 'jump');
                }}
                position="overlay"
                config={content.slideIndicator}
                accentColor="#FFFFFF"
                ariaLabel="Indikator tumpukan card 3D"
                itemLabelPrefix="Card"
              />
            </div>
          )}
        </div>

        {/* Optional Floating Up / Down Controls */}
        {m.showArrows && N > 1 && !isEditor && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute right-2 top-1/2 -translate-y-1/2 z-40 flex flex-col gap-1.5"
          >
            {allowUp && (
              <button
                type="button"
                aria-label={
                  m.swipeMode === 'up_only'
                    ? 'Card berikutnya (geser ke atas)'
                    : 'Card sebelumnya (ke atas)'
                }
                onClick={() =>
                  m.swipeMode === 'up_only'
                    ? transitionTo(activeIdx + 1, 'forward')
                    : transitionTo(activeIdx - 1, 'backward')
                }
                disabled={m.swipeMode === 'up_only' ? !canGoNext : !canGoPrev}
                className="w-7 h-7 rounded-full bg-white/92 hover:bg-white border border-slate-200/90 shadow-md text-slate-800 inline-flex items-center justify-center disabled:opacity-30 transition-opacity cursor-pointer"
              >
                <ChevronUp className="w-4 h-4" />
              </button>
            )}
            {allowDown && (
              <button
                type="button"
                aria-label="Card berikutnya (ke bawah)"
                onClick={() => transitionTo(activeIdx + 1, 'forward')}
                disabled={!canGoNext}
                className="w-7 h-7 rounded-full bg-white/92 hover:bg-white border border-slate-200/90 shadow-md text-slate-800 inline-flex items-center justify-center disabled:opacity-30 transition-opacity cursor-pointer"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Below-Card Slide Indicator */}
      {m.showDots && m.dotsPosition !== 'overlay' && N > 1 && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="pb-1.5 flex items-center justify-center"
        >
          <SlideIndicator
            count={N}
            activeIndex={activeIdx}
            onSelect={(idx) => {
              const diff = isCircular ? (idx - activeIdx + N) % N : idx - activeIdx;
              if (diff === 1) transitionTo(idx, 'forward');
              else if (isCircular && diff === N - 1) transitionTo(idx, 'backward');
              else transitionTo(idx, 'jump');
            }}
            position="below"
            config={content.slideIndicator}
            accentColor={accentColor || '#17243D'}
            ariaLabel="Indikator tumpukan card 3D"
            itemLabelPrefix="Card"
          />
        </div>
      )}
    </div>
  );
}
