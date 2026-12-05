import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import type {
  BlockContent,
  CardAnimAlignY,
  CardAnimHeightMode,
  CardAnimIntensity,
  CardAnimSpeed,
  CardAnimTriggerMode,
} from '../types/builder';

export interface AnimatedCardWrapperItem {
  id: string;
  label?: string;
  node: React.ReactNode;
}

interface AnimatedCardWrapper3DProps {
  mode: 'widget_3d_slider' | 'widget_3d_single';
  content: BlockContent;
  accentColor: string;
  items: AnimatedCardWrapperItem[];
  isEditor?: boolean;
  selectedChildId?: string | null;
  emptyNode?: React.ReactNode;
}

export interface ResolvedCardAnim3DMetrics {
  trigger: CardAnimTriggerMode;
  intensity: CardAnimIntensity;
  speed: CardAnimSpeed;
  cardWidthPct: number;
  floatingShadow: boolean;
  sheen: boolean;
  heightMode: CardAnimHeightMode;
  heightPx: number;
  alignY: CardAnimAlignY;
  innerScroll: boolean;
  gap: number;
  speedMs: number;
  showDots: boolean;
  dotsPosition: 'below' | 'overlay';
  showArrows: boolean;
  loop: boolean;
  autoplay: boolean;
  autoplayIntervalMs: number;
  touchSwipe: boolean;
  mouseDrag: boolean;
  rxDeg: number;
  ryDeg: number;
  floatPx: number;
  shadowShiftPx: number;
  durationSec: number;
}

export function resolveCardAnim3DMetrics(
  content: BlockContent,
  mode: 'widget_3d_slider' | 'widget_3d_single'
): ResolvedCardAnim3DMetrics {
  const trigger: CardAnimTriggerMode = content.cardAnimTrigger ?? 'auto_interactive';
  const intensity: CardAnimIntensity = content.cardAnimIntensity ?? 'medium';
  const speed: CardAnimSpeed = content.cardAnimSpeed ?? 'normal';
  const defaultWidth = mode === 'widget_3d_single' ? 58 : 56;
  const cardWidthPct = Math.max(
    40,
    Math.min(96, Number(content.cardAnimCardWidthPct ?? defaultWidth) || defaultWidth)
  );
  const floatingShadow = content.cardAnimFloatingShadow !== false;
  const sheen = content.cardAnimSheen !== false;
  const heightMode: CardAnimHeightMode = content.cardAnimHeightMode ?? 'manual';
  const heightPx = Math.max(200, Math.min(760, Number(content.cardAnimHeightPx ?? 340) || 340));
  const alignY: CardAnimAlignY = content.cardAnimAlignY ?? 'center';
  const innerScroll = content.cardAnimInnerScroll !== false;
  const gap = Math.max(4, Math.min(96, Number(content.sliderGap ?? 54)));
  const speedMs = Math.max(150, Math.min(1200, Number(content.sliderSpeedMs ?? 420) || 420));
  const showDots = content.sliderShowDots !== false;
  const dotsPosition = content.sliderDotsPosition === 'overlay' ? 'overlay' : 'below';
  const showArrows = Boolean(content.sliderShowArrows);
  const loop = Boolean(content.sliderLoop);
  const autoplay = Boolean(content.sliderAutoplay);
  const autoplayIntervalMs = Math.max(
    1500,
    Math.min(15000, Number(content.sliderAutoplayIntervalMs ?? 4000) || 4000)
  );
  const touchSwipe = content.sliderTouchSwipe !== false;
  const mouseDrag = content.sliderMouseDrag !== false;

  const rxDeg = intensity === 'subtle' ? 3 : intensity === 'strong' ? 8 : 5;
  const ryDeg = intensity === 'subtle' ? 6.5 : intensity === 'strong' ? 15 : 11;
  const floatPx = intensity === 'subtle' ? 2.5 : intensity === 'strong' ? 6 : 4;
  const shadowShiftPx = intensity === 'subtle' ? 6 : intensity === 'strong' ? 15 : 10;
  const durationSec = speed === 'slow' ? 7.4 : speed === 'fast' ? 3.4 : 5.2;

  return {
    trigger,
    intensity,
    speed,
    cardWidthPct,
    floatingShadow,
    sheen,
    heightMode,
    heightPx,
    alignY,
    innerScroll,
    gap,
    speedMs,
    showDots,
    dotsPosition,
    showArrows,
    loop,
    autoplay,
    autoplayIntervalMs,
    touchSwipe,
    mouseDrag,
    rxDeg,
    ryDeg,
    floatPx,
    shadowShiftPx,
    durationSec,
  };
}

function isInteractiveElement(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest(
      'button, a, input, textarea, select, option, label, [role="button"], [contenteditable="true"], [data-no-card-swipe="true"]'
    )
  );
}

/**
 * Yields outer horizontal swipe to any nested horizontal scrollable container
 * (such as an inner horizontal slider/carousel/tabs) so nested slides never conflict.
 */
function hasNestedHorizontalScroller(
  target: EventTarget | null,
  boundaryEl: HTMLElement | null
): boolean {
  if (!(target instanceof HTMLElement)) return false;
  let el: HTMLElement | null = target;
  while (el && el !== boundaryEl) {
    if (el.dataset.w3dOuterTrack === 'true') break;
    const style = window.getComputedStyle(el);
    const ox = style.overflowX;
    if ((ox === 'auto' || ox === 'scroll') && el.scrollWidth > el.clientWidth + 4) {
      return true;
    }
    el = el.parentElement;
  }
  return false;
}

export function AnimatedCardWrapper3D({
  mode,
  content,
  items,
  isEditor = false,
  selectedChildId = null,
  emptyNode,
}: AnimatedCardWrapper3DProps) {
  const m = useMemo(() => resolveCardAnim3DMetrics(content, mode), [content, mode]);
  const isSlider = mode === 'widget_3d_slider';
  const [activeIdx, setActiveIdx] = useState(0);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [interactiveTilt, setInteractiveTilt] = useState<{
    idx: number;
    rx: number;
    ry: number;
    sx: number;
    sy: number;
  } | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const gestureRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    startTime: number;
    lockedAxis: 'none' | 'x' | 'y';
    moved: boolean;
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    startTime: 0,
    lockedAxis: 'none',
    moved: false,
  });
  const suppressClickUntilRef = useRef<number>(0);

  useEffect(() => {
    if (items.length === 0) {
      if (activeIdx !== 0) setActiveIdx(0);
    } else if (activeIdx >= items.length) {
      setActiveIdx(items.length - 1);
    }
  }, [items.length, activeIdx]);

  useEffect(() => {
    if (!isEditor || !isSlider || !selectedChildId) return;
    const foundIdx = items.findIndex((it) => it.id === selectedChildId);
    if (foundIdx >= 0 && foundIdx !== activeIdx) {
      setActiveIdx(foundIdx);
    }
  }, [isEditor, isSlider, selectedChildId, items, activeIdx]);

  const goTo = (nextRaw: number) => {
    if (items.length <= 1) return;
    let next = nextRaw;
    if (next < 0) next = m.loop ? items.length - 1 : 0;
    if (next >= items.length) next = m.loop ? 0 : items.length - 1;
    setActiveIdx(next);
  };

  useEffect(() => {
    if (isEditor || !isSlider || !m.autoplay || items.length <= 1 || isDragging) return;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => {
        if (prev + 1 >= items.length) return m.loop ? 0 : 0;
        return prev + 1;
      });
    }, m.autoplayIntervalMs);
    return () => window.clearInterval(timer);
  }, [isEditor, isSlider, m.autoplay, m.autoplayIntervalMs, m.loop, items.length, isDragging]);

  const ambientEnabled = m.trigger === 'auto_interactive' || m.trigger === 'auto_only';
  const interactiveEnabled =
    !isEditor && (m.trigger === 'auto_interactive' || m.trigger === 'interactive_only');

  const cssVars = {
    '--w3d-rx-pos': `${m.rxDeg}deg`,
    '--w3d-rx-neg': `${-Math.round(m.rxDeg * 0.72 * 10) / 10}deg`,
    '--w3d-ry-pos': `${m.ryDeg}deg`,
    '--w3d-ry-neg': `${-m.ryDeg}deg`,
    '--w3d-float-up': `${-m.floatPx}px`,
    '--w3d-float-dn': `${Math.max(1, Math.round(m.floatPx * 0.5))}px`,
    '--w3d-sh-pos': `${m.shadowShiftPx}px`,
    '--w3d-sh-neg': `${-m.shadowShiftPx}px`,
    '--w3d-dur': `${m.durationSec}s`,
  } as React.CSSProperties;

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isEditor || !isSlider || items.length <= 1) return;
    if (e.pointerType === 'mouse' && (!m.mouseDrag || e.button !== 0)) return;
    if (e.pointerType === 'touch' && !m.touchSwipe) return;
    if (isInteractiveElement(e.target)) return;
    if (hasNestedHorizontalScroller(e.target, stageRef.current)) return;

    gestureRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: Date.now(),
      lockedAxis: 'none',
      moved: false,
    };
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    if (!g.active || g.pointerId !== e.pointerId) return;
    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;

    if (g.lockedAxis === 'none') {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      if (Math.abs(dy) > Math.abs(dx) * 1.05) {
        g.lockedAxis = 'y';
        g.active = false;
        setIsDragging(false);
        setDragOffsetPx(0);
        return;
      }
      g.lockedAxis = 'x';
      g.moved = true;
      setIsDragging(true);
      setInteractiveTilt(null);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }

    if (g.lockedAxis === 'x') {
      const atStart = activeIdx === 0 && dx > 0 && !m.loop;
      const atEnd = activeIdx === items.length - 1 && dx < 0 && !m.loop;
      const damped = atStart || atEnd ? dx * 0.28 : dx;
      setDragOffsetPx(damped);
    }
  };

  const finishSwipe = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    if (!g.active || g.pointerId !== e.pointerId) return;
    g.active = false;

    if (g.lockedAxis === 'x' && g.moved) {
      const dx = e.clientX - g.startX;
      const elapsed = Math.max(1, Date.now() - g.startTime);
      const velocity = Math.abs(dx) / elapsed;
      const stageW = stageRef.current?.clientWidth || 340;
      const threshold = Math.max(36, stageW * 0.14);

      if (dx <= -threshold || (dx < -22 && velocity > 0.35)) {
        goTo(activeIdx + 1);
      } else if (dx >= threshold || (dx > 22 && velocity > 0.35)) {
        goTo(activeIdx - 1);
      }
      suppressClickUntilRef.current = Date.now() + 260;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }

    setIsDragging(false);
    setDragOffsetPx(0);
    g.lockedAxis = 'none';
    g.moved = false;
  };

  const handleCardPointerMove = (
    idx: number,
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    if (!interactiveEnabled || isDragging) return;
    if (isSlider && idx !== activeIdx) return;
    if (e.pointerType === 'touch') return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    const maxRy = m.ryDeg * 1.25;
    const maxRx = m.rxDeg * 1.45;
    setInteractiveTilt({
      idx,
      rx: -ny * maxRx * 2,
      ry: nx * maxRy * 2,
      sx: -nx * m.shadowShiftPx * 1.8,
      sy: 20 - ny * 8,
    });
  };

  const handleCardPointerLeave = (idx: number) => {
    setInteractiveTilt((prev) => (prev && prev.idx === idx ? null : prev));
  };

  if (items.length === 0) {
    return (
      <div className="space-y-1.5">
        {isEditor && (
          <div className="flex items-center justify-between text-[10px] font-semibold text-[#059669] bg-[#ECFDF6] border border-[#00C98A]/35 rounded-md px-2 py-0.5 select-none">
            <span className="inline-flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              <span>{isSlider ? 'Slider 3D Melayang' : 'Bingkai 3D Melayang'} (Kosong)</span>
            </span>
          </div>
        )}
        {emptyNode ?? (
          <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-slate-300 rounded-2xl">
            Tarik &amp; lepas blok atau alat apa saja ke sini untuk diberi animasi card 3D
          </div>
        )}
      </div>
    );
  }

  const stageAlignItems =
    m.alignY === 'top' ? 'flex-start' : m.alignY === 'stretch' ? 'stretch' : 'center';
  const stageStyle: React.CSSProperties =
    m.heightMode === 'manual'
      ? {
          minHeight: `${m.heightPx}px`,
          display: 'flex',
          flexDirection: 'column',
          justifyContent:
            m.alignY === 'top' ? 'flex-start' : m.alignY === 'stretch' ? 'stretch' : 'center',
        }
      : {};

  const innerCardMaxHeight =
    m.heightMode === 'manual' && m.innerScroll
      ? Math.max(150, m.heightPx - 56)
      : undefined;

  const renderAnimatedCardShell = (
    node: React.ReactNode,
    idx: number,
    isActive: boolean,
    sideDir: -1 | 0 | 1
  ) => {
    const isTiltedByPointer = Boolean(interactiveTilt && interactiveTilt.idx === idx && isActive);
    const runAmbient = isActive && ambientEnabled && !isTiltedByPointer && !isDragging;

    const sideTransform =
      sideDir === -1
        ? 'perspective(840px) rotateY(7deg) scale(0.92)'
        : sideDir === 1
        ? 'perspective(840px) rotateY(-7deg) scale(0.92)'
        : undefined;

    const pointerTransform =
      isTiltedByPointer && interactiveTilt
        ? `rotateX(${interactiveTilt.rx.toFixed(2)}deg) rotateY(${interactiveTilt.ry.toFixed(2)}deg) translateY(-4px)`
        : undefined;

    const cardBoxShadow = !m.floatingShadow
      ? undefined
      : isTiltedByPointer && interactiveTilt
      ? `${interactiveTilt.sx.toFixed(1)}px ${interactiveTilt.sy.toFixed(1)}px 38px -8px rgba(15, 23, 42, 0.25), 0 8px 18px -6px rgba(15, 23, 42, 0.12)`
      : isActive
      ? '0 22px 38px -8px rgba(15, 23, 42, 0.22), 0 8px 18px -6px rgba(15, 23, 42, 0.10)'
      : '0 10px 24px -10px rgba(15, 23, 42, 0.14)';

    return (
      <div
        className="lynk-w3d-scene relative w-full"
        style={{
          ...cssVars,
          zIndex: isActive ? 5 : 2,
          transition: isDragging
            ? 'none'
            : `transform ${m.speedMs}ms cubic-bezier(0.22, 1, 0.36, 1), opacity ${m.speedMs}ms ease`,
          transform: sideTransform,
          opacity: isActive ? 1 : 0.88,
          cursor: !isActive && isSlider ? 'pointer' : undefined,
        }}
        onClick={(e) => {
          if (Date.now() < suppressClickUntilRef.current) {
            e.preventDefault();
            e.stopPropagation();
            return;
          }
          if (!isActive && isSlider) {
            e.stopPropagation();
            goTo(idx);
          }
        }}
        onPointerMove={(e) => handleCardPointerMove(idx, e)}
        onPointerLeave={() => handleCardPointerLeave(idx)}
      >
        {/* 3D Tilting Card Shell with realistic iOS diffused shadow hugging the card */}
        <div
          className={`relative z-10 w-full ${runAmbient ? 'lynk-w3d-tilt-ambient' : ''}`}
          style={{
            transformStyle: 'preserve-3d',
            transform: pointerTransform,
            transition: isTiltedByPointer
              ? 'transform 110ms ease-out'
              : 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <div
            className={`relative w-full rounded-[26px] ${
              m.floatingShadow && runAmbient ? 'lynk-w3d-shadow-ambient' : ''
            } ${m.innerScroll && innerCardMaxHeight ? 'no-scrollbar' : ''}`}
            style={{
              maxHeight: innerCardMaxHeight ? `${innerCardMaxHeight}px` : undefined,
              overflowY: innerCardMaxHeight ? 'auto' : undefined,
              overflowX: m.sheen && isActive ? 'clip' : undefined,
              boxShadow: cardBoxShadow,
              transition: isTiltedByPointer ? 'box-shadow 120ms ease-out' : 'box-shadow 360ms ease',
              WebkitOverflowScrolling: 'touch',
            }}
          >
            {node}

            {/* Subtle Specular Sheen Overlay (never blocks clicks) */}
            {m.sheen && isActive && (ambientEnabled || isTiltedByPointer) && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-[26px] overflow-hidden z-20"
              >
                <div className="lynk-w3d-sheen-bar" />
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div
      className="relative w-full select-none"
      style={{ overflowX: 'clip', overflowY: 'visible' }}
    >
      {/* Minimal Editor bar to flip slides easily without cluttering the iOS stage */}
      {isEditor && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="mb-1 flex items-center justify-between gap-2 text-[10px] font-semibold text-[#51637D] bg-white/85 border border-[#DCE5EF] rounded-lg px-2 py-0.5 select-none"
        >
          <span className="inline-flex items-center gap-1 truncate">
            <Sparkles className="w-3 h-3 text-[#00A873] shrink-0" />
            <span className="truncate">
              {isSlider
                ? `Slider 3D (${Math.min(activeIdx + 1, items.length)}/${items.length})`
                : `Bingkai 3D (${items.length} isi)`}
            </span>
          </span>
          {isSlider && items.length > 1 && (
            <span className="inline-flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                title="Card sebelumnya"
                onClick={() => goTo(activeIdx - 1)}
                disabled={!m.loop && activeIdx === 0}
                className="w-4 h-4 rounded bg-[#F8FBFE] border border-[#DCE5EF] text-[#17243D] inline-flex items-center justify-center disabled:opacity-35 cursor-pointer"
              >
                <ChevronLeft className="w-3 h-3" />
              </button>
              <button
                type="button"
                title="Card berikutnya"
                onClick={() => goTo(activeIdx + 1)}
                disabled={!m.loop && activeIdx === items.length - 1}
                className="w-4 h-4 rounded bg-[#F8FBFE] border border-[#DCE5EF] text-[#17243D] inline-flex items-center justify-center disabled:opacity-35 cursor-pointer"
              >
                <ChevronRight className="w-3 h-3" />
              </button>
            </span>
          )}
        </div>
      )}

      {/* Stage Viewport */}
      <div
        ref={stageRef}
        data-w3d-outer-track="true"
        onPointerDown={handleStagePointerDown}
        onPointerMove={handleStagePointerMove}
        onPointerUp={finishSwipe}
        onPointerCancel={finishSwipe}
        className="relative w-full py-7"
        style={{
          ...stageStyle,
          touchAction: isSlider ? 'pan-y' : 'auto',
          overflowX: 'clip',
          overflowY: 'visible',
        }}
      >
        {isSlider ? (
          <div
            className="flex flex-row flex-nowrap w-full"
            style={{
              alignItems: stageAlignItems,
              transform: `translate3d(calc(${(100 - m.cardWidthPct) / 2}% - ${
                activeIdx * m.cardWidthPct
              }% - ${activeIdx * m.gap}px + ${dragOffsetPx}px), 0, 0)`,
              transition: isDragging
                ? 'none'
                : `transform ${m.speedMs}ms cubic-bezier(0.22, 1, 0.36, 1)`,
              willChange: 'transform',
            }}
          >
            {items.map((item, idx) => {
              const isActive = idx === activeIdx;
              const sideDir: -1 | 0 | 1 = idx < activeIdx ? -1 : idx > activeIdx ? 1 : 0;
              return (
                <div
                  key={item.id}
                  style={{
                    flex: `0 0 ${m.cardWidthPct}%`,
                    width: `${m.cardWidthPct}%`,
                    marginRight: idx < items.length - 1 ? `${m.gap}px` : undefined,
                    minWidth: 0,
                    display: 'flex',
                    alignItems: stageAlignItems,
                  }}
                >
                  {renderAnimatedCardShell(item.node, idx, isActive, sideDir)}
                </div>
              );
            })}
          </div>
        ) : (
          /* Single Unified 3D Floating Card Frame (wraps all dropped blocks/tools together as ONE 3D card) */
          <div
            className="mx-auto flex flex-col"
            style={{
              width: `${m.cardWidthPct}%`,
              justifyContent:
                m.alignY === 'top' ? 'flex-start' : m.alignY === 'stretch' ? 'stretch' : 'center',
            }}
          >
            {renderAnimatedCardShell(
              <div className="w-full flex flex-col gap-2">
                {items.map((item) => (
                  <React.Fragment key={item.id}>{item.node}</React.Fragment>
                ))}
              </div>,
              0,
              true,
              0
            )}
          </div>
        )}

        {/* Optional Prev / Next Arrows */}
        {isSlider && m.showArrows && items.length > 1 && !isEditor && (
          <>
            <button
              type="button"
              aria-label="Card sebelumnya"
              onClick={(e) => {
                e.stopPropagation();
                goTo(activeIdx - 1);
              }}
              disabled={!m.loop && activeIdx === 0}
              className="absolute left-2 top-1/2 -translate-y-1/2 z-20 w-7 h-7 rounded-full bg-white/90 hover:bg-white border border-slate-200 shadow-md text-slate-800 inline-flex items-center justify-center disabled:opacity-30 transition-opacity cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Card berikutnya"
              onClick={(e) => {
                e.stopPropagation();
                goTo(activeIdx + 1);
              }}
              disabled={!m.loop && activeIdx === items.length - 1}
              className="absolute right-2 top-1/2 -translate-y-1/2 z-20 w-7 h-7 rounded-full bg-white/90 hover:bg-white border border-slate-200 shadow-md text-slate-800 inline-flex items-center justify-center disabled:opacity-30 transition-opacity cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        )}
      </div>

      {/* Crisp iOS Widget Gallery Pagination Dots (• • • •) */}
      {isSlider && m.showDots && items.length > 1 && (
        <div
          onClick={(e) => e.stopPropagation()}
          className={
            m.dotsPosition === 'overlay'
              ? 'absolute bottom-2.5 left-1/2 -translate-x-1/2 z-20 inline-flex items-center justify-center gap-2 px-2.5 py-1 rounded-full bg-slate-950/45 backdrop-blur-xs shadow-sm'
              : 'pb-2 flex items-center justify-center gap-2'
          }
        >
          {items.map((item, idx) => {
            const active = idx === activeIdx;
            return (
              <button
                key={`dot-${item.id}`}
                type="button"
                aria-label={`Card ${idx + 1}`}
                onClick={() => goTo(idx)}
                style={{
                  backgroundColor: active
                    ? m.dotsPosition === 'overlay'
                      ? '#FFFFFF'
                      : '#17243D'
                    : m.dotsPosition === 'overlay'
                    ? 'rgba(255, 255, 255, 0.45)'
                    : '#CBD5E1',
                  width: active ? '7px' : '6px',
                  height: active ? '7px' : '6px',
                }}
                className="rounded-full transition-all duration-200 cursor-pointer"
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
