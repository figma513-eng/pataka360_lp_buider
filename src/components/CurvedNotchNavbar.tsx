import React, { useState } from 'react';
import { BottomNavbarConfig, BottomNavbarItem } from '../types/builder';
import { ResolvedNavbarMetrics } from '../data/presets';
import {
  computeCurvedNotchGeometry,
  getCurvedNavActivePercent,
  shouldShowCurvedNotchTopStroke,
} from '../utils/curvedNavbarGeometry';
import { resolveButtonIcon } from '../utils/buttonIcons';
import { sanitizeExternalUrl } from '../utils/urlHelpers';
import { ButtonGlyph } from './ButtonIcon';

interface CurvedNotchNavbarProps {
  bottomNavbar: BottomNavbarConfig;
  navMetrics: ResolvedNavbarMetrics;
  items: BottomNavbarItem[];
  activeItemId: string;
  widthStyle: string;
  maxWidthStyle?: string;
  /** In live preview, `link` items render as real anchor tags; in editor canvas they stay buttons */
  asLiveLinks?: boolean;
  onNavClick?: (e: React.MouseEvent) => void;
  onItemClick: (item: BottomNavbarItem, e: React.MouseEvent) => void;
}

export const CurvedNotchNavbar: React.FC<CurvedNotchNavbarProps> = ({
  bottomNavbar,
  navMetrics,
  items,
  activeItemId,
  widthStyle,
  maxWidthStyle = '576px',
  asLiveLinks = false,
  onNavClick,
  onItemClick,
}) => {
  const [rippleState, setRippleState] = useState<{ itemId: string; seq: number } | null>(null);

  if (items.length === 0) return null;

  const rawIdx = items.findIndex((it) => it.id === activeItemId);
  const activeIdx = rawIdx >= 0 ? rawIdx : 0;
  const activePct = getCurvedNavActivePercent(activeIdx, items.length);

  const geom = computeCurvedNotchGeometry({
    orbSize: navMetrics.notchOrbSize,
    notchDepth: navMetrics.notchDepth,
    notchGap: navMetrics.notchGap,
    barPaddingY: navMetrics.barPaddingY,
    iconSize: navMetrics.iconSize,
    showLabels: navMetrics.showLabels,
    labelSize: navMetrics.labelSize,
    animStyle: navMetrics.notchAnimStyle,
  });

  const activeCenterY = geom.orbTopOffset + geom.orbSize / 2;
  const inactiveCenterY = navMetrics.showLabels
    ? Math.max(18, Math.round((geom.barHeight - navMetrics.labelSize - 8) / 2))
    : Math.round(geom.barHeight / 2);

  const dropShadowFilter =
    navMetrics.barShadow === 'none'
      ? undefined
      : navMetrics.barShadow === 'sm'
      ? 'drop-shadow(0 -2px 6px rgba(15, 23, 42, 0.07))'
      : navMetrics.barShadow === 'lg'
      ? 'drop-shadow(0 -5px 16px rgba(15, 23, 42, 0.18))'
      : 'drop-shadow(0 -3px 10px rgba(15, 23, 42, 0.11))';

  const orbShadow =
    navMetrics.barShadow === 'none'
      ? '0 2px 6px rgba(15, 23, 42, 0.08)'
      : navMetrics.barShadow === 'sm'
      ? '0 4px 12px rgba(15, 23, 42, 0.10), 0 1px 3px rgba(15, 23, 42, 0.05)'
      : navMetrics.barShadow === 'lg'
      ? '0 10px 24px rgba(15, 23, 42, 0.20), 0 3px 8px rgba(15, 23, 42, 0.08)'
      : '0 6px 18px rgba(15, 23, 42, 0.14), 0 2px 5px rgba(15, 23, 42, 0.06)';

  const showTopStroke = shouldShowCurvedNotchTopStroke(
    bottomNavbar.barBg,
    bottomNavbar.borderColor
  );
  const hasRadius = navMetrics.borderRadius > 0;

  const triggerRipple = (itemId: string) => {
    if (!navMetrics.notchTouchRipple) return;
    setRippleState((prev) => ({ itemId, seq: (prev?.seq ?? 0) + 1 }));
  };

  return (
    <nav
      onClick={onNavClick}
      aria-label="Navigasi Bawah"
      style={{
        width: widthStyle,
        maxWidth: maxWidthStyle,
        height: `${geom.barHeight}px`,
        margin: '0 auto',
        borderRadius: `${navMetrics.borderRadius}px`,
        position: 'relative',
        overflow: 'visible',
      }}
      className="pointer-events-auto select-none"
    >
      {/* Layer 1: Sliding Curved-Notch SVG Bar Backdrop (with unclipped top shadow bleed) */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: hasRadius || navMetrics.bottomOffset > 0 ? 0 : '-2px',
          top: hasRadius ? 0 : `${-geom.shadowPadTop}px`,
          pointerEvents: 'none',
          filter: dropShadowFilter,
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            overflow: 'hidden',
            borderRadius: hasRadius ? `${navMetrics.borderRadius}px` : undefined,
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: hasRadius ? `${-geom.shadowPadTop}px` : 0,
              bottom: 0,
              left: `${activePct}%`,
              width: 0,
              transition: `left ${geom.transitionCss}`,
            }}
          >
            <svg
              width={geom.svgWidth}
              height={geom.svgHeight + 2}
              viewBox={`0 0 ${geom.svgWidth} ${geom.svgHeight}`}
              preserveAspectRatio="none"
              style={{
                position: 'absolute',
                left: `${-geom.cx}px`,
                top: 0,
                width: `${geom.svgWidth}px`,
                height: `${geom.svgHeight + 2}px`,
                display: 'block',
              }}
              aria-hidden="true"
            >
              <path d={geom.fillPath} fill={bottomNavbar.barBg} />
              {showTopStroke && (
                <path
                  d={geom.topStrokePath}
                  fill="none"
                  stroke={bottomNavbar.borderColor}
                  strokeWidth="1"
                  opacity="0.7"
                />
              )}
            </svg>
          </div>
        </div>
      </div>

      {/* Layer 2: Sliding Floating Circle Indicator */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: `${activePct}%`,
          top: `${geom.orbTopOffset}px`,
          width: `${geom.orbSize}px`,
          height: `${geom.orbSize}px`,
          transform: 'translateX(-50%)',
          borderRadius: '9999px',
          backgroundColor: navMetrics.notchOrbColor,
          boxShadow: orbShadow,
          transition: `left ${geom.transitionCss}, top 220ms ease, width 220ms ease, height 220ms ease, background-color 220ms ease`,
          pointerEvents: 'none',
          zIndex: 2,
        }}
      />

      {/* Layer 3: Interactive Menu Items */}
      <div
        style={{
          position: 'relative',
          zIndex: 3,
          height: '100%',
          display: 'grid',
          gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))`,
        }}
      >
        {items.map((item, idx) => {
          const isActive = idx === activeIdx;
          const baseIconId = resolveButtonIcon(item.icon, item.label);
          const passiveIcon = baseIconId === 'none' ? 'info' : baseIconId;
          const hasExplicitActiveIcon = Boolean(item.activeIcon && item.activeIcon !== 'none');
          const displayIcon = isActive && hasExplicitActiveIcon ? item.activeIcon! : passiveIcon;
          const displayIconUrl = isActive
            ? item.activeIconUrl || (hasExplicitActiveIcon ? '' : item.iconUrl)
            : item.iconUrl;
          const displayVariant = isActive
            ? item.activeIconStyle ?? navMetrics.activeIconStyle
            : item.iconStyle ?? navMetrics.inactiveIconStyle;
          const showRipple = rippleState?.itemId === item.id;
          const itemInner = (
            <>
              {showRipple && navMetrics.notchTouchRipple && (
                <span
                  key={rippleState.seq}
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: '50%',
                    top: `${isActive ? activeCenterY : inactiveCenterY}px`,
                    width: `${Math.round(geom.orbSize * 0.92)}px`,
                    height: `${Math.round(geom.orbSize * 0.92)}px`,
                    borderRadius: '9999px',
                    backgroundColor: 'rgba(255, 255, 255, 0.36)',
                    transform: 'translate(-50%, -50%)',
                    pointerEvents: 'none',
                    animation: 'ping 420ms cubic-bezier(0, 0, 0.2, 1) 1 forwards',
                  }}
                />
              )}
              <span
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: `${isActive ? activeCenterY : inactiveCenterY}px`,
                  transform: `translate(-50%, -50%) scale(${isActive ? 1.06 : 1})`,
                  color: isActive ? navMetrics.notchActiveIconColor : bottomNavbar.textColor,
                  transition: `top ${geom.transitionCss}, transform ${geom.transitionCss}, color 220ms ease`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  pointerEvents: 'none',
                }}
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
              {navMetrics.showLabels && (
                <span
                  style={{
                    position: 'absolute',
                    left: '4px',
                    right: '4px',
                    bottom: '4px',
                    fontSize: `${navMetrics.labelSize}px`,
                    color: bottomNavbar.textColor,
                    opacity: isActive ? 1 : 0.85,
                    fontWeight: isActive ? 700 : 600,
                    textAlign: 'center',
                    lineHeight: 1.15,
                    pointerEvents: 'none',
                  }}
                  className="truncate"
                >
                  {item.label || 'Menu'}
                </span>
              )}
            </>
          );

          if (asLiveLinks && item.action === 'link') {
            return (
              <a
                key={item.id}
                href={sanitizeExternalUrl(item.linkUrl, '#')}
                target="_blank"
                rel="noopener noreferrer"
                title={item.label || 'Menu'}
                aria-label={item.label || 'Menu'}
                onClick={(e) => {
                  triggerRipple(item.id);
                  onItemClick(item, e);
                }}
                style={{ position: 'relative', height: '100%', display: 'block', textDecoration: 'none' }}
                className="cursor-pointer outline-none"
              >
                {itemInner}
              </a>
            );
          }

          return (
            <button
              key={item.id}
              type="button"
              title={item.label || 'Menu'}
              aria-label={item.label || 'Menu'}
              aria-current={isActive ? 'page' : undefined}
              onClick={(e) => {
                triggerRipple(item.id);
                onItemClick(item, e);
              }}
              style={{ position: 'relative', height: '100%', width: '100%' }}
              className="border-0 bg-transparent p-0 cursor-pointer outline-none"
            >
              {itemInner}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
