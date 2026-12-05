import type { BlockContent, BlockType, BuilderBlock, PageTheme } from '../types/builder.ts';
import { buildLinearGradientCss } from './gradientHelpers.ts';

const SELF_CARDED_BLOCK_TYPES = new Set<BlockType>([
  'culinary_spin_slider',
  'fnb_hero_slider',
  'floating_product_studio',
  'interactive_box_showcase',
  'product_box_reveal',
  'mix_rasa',
  'slide_mix_rasa',
  'orbit_menu_showcase',
  'showcase_card',
]);

/**
 * Legacy & standard card-component block types commonly placed inside card containers
 * (e.g. via makeDynamicCardContainer or manually built card wrappers prior to Satukan Warna Card).
 */
const LEGACY_CONTAINER_CARD_TYPES = new Set<BlockType>([
  'fnb_catalog',
  'catalog',
  'training_catalog',
  'maps_place',
  'social_feed',
  'social_follower',
  'carousel',
  'form',
  'hero_profile',
]);

const LIGHTWEIGHT_CHROME_SIBLING_TYPES = new Set<BlockType>([
  'text',
  'button',
  'divider',
  'back_button',
  'cart_button',
  'consult_button',
  'category_tabs',
  'menu_icon',
  'social',
]);

export interface ResolvedCardSurface {
  /** Base solid card background color */
  cardBg: string;
  /** Optional full-card background-image (e.g. radial/linear gradient) */
  cardBgImage?: string;
  /** Optional header-specific solid background (e.g. Gaya A top arch color for fnb_hero_slider) */
  headerBg?: string;
  /** Optional header-specific background-image (e.g. Gaya A top arch gradient) */
  headerBgImage?: string;
  /** Auto-contrasting title color for the card header */
  headerTextColor: string;
  /** Auto-contrasting link/more color ("Lihat Semua") for the card header */
  headerLinkColor: string;
  /** Subtle divider line color that contrasts with the body surface */
  dividerColor: string;
  /** True when the header surface requires light text */
  isDarkHeader: boolean;
  /** True when the main card body surface requires light text */
  isDarkBody: boolean;
  /** True when outer container paints the full continuous gradient so inner component should omit its own bg */
  transparentInnerSurface?: boolean;
  /** True when header blends directly into a top colored arch (Gaya A) */
  seamlessTopArch?: boolean;
  /** CSS custom property defaults enabling 60fps real-time swipe morphing on [data-merged-card-root] */
  cssVars?: Record<string, string>;
}

export interface PrimaryMergedCardMatch {
  /** Direct child of the outer container that either IS the primaryChild or wraps it */
  directChild: BuilderBlock;
  /** The primary card block whose surface merges into the outer container */
  primaryChild: BuilderBlock;
  /** Intermediate wrapper block IDs (legacy container/row wrappers) between container and primaryChild */
  wrapperIds: string[];
  /** True when the outer container should use 0 padding so the inner card sits flush edge-to-edge */
  flushInner: boolean;
  /** True when the primaryChild is itself a styled inner container (preserve its internal padding) */
  isInnerContainerCard: boolean;
}

export interface ContainerMergeInfo {
  merged: boolean;
  primaryChild: BuilderBlock | null;
  directChild: BuilderBlock | null;
  wrapperIds: string[];
  flushInner: boolean;
  isInnerContainerCard: boolean;
}

export function isSelfCardedBlockType(type: BlockType): boolean {
  return SELF_CARDED_BLOCK_TYPES.has(type);
}

export function isLegacyContainerCardType(type: BlockType): boolean {
  return LEGACY_CONTAINER_CARD_TYPES.has(type);
}

/**
 * Default ON (true) for all existing and future card blocks unless user explicitly toggles OFF.
 */
export function isInnerCardBgMerged(block: BuilderBlock): boolean {
  return block.content?.mergeInnerCardBg !== false;
}

export function isSectionHeaderHidden(block: BuilderBlock): boolean {
  const hidden = block.content?.hiddenSubLayers ?? [];
  const deleted = block.content?.deletedSubLayers ?? [];
  return hidden.includes('section_header') || deleted.includes('section_header');
}

export function hasBlockSectionHeader(block: BuilderBlock): boolean {
  const c = block.content;
  if (!c?.sectionHeaderEnabled) return false;
  if (isSectionHeaderHidden(block)) return false;
  return Boolean(c.sectionHeaderTitle?.trim() || c.sectionHeaderLinkLabel?.trim());
}

export function getStandardFooterTools(block: BuilderBlock): BuilderBlock[] {
  if (block.type === 'showcase_card') return [];
  return Array.isArray(block.content?.cardFooterBlocks) ? block.content.cardFooterBlocks : [];
}

/**
 * Returns true whenever Judul Bagian and/or Alat Bawah must be framed seamlessly
 * inside a single unified Card container with the block itself.
 */
export function hasUnifiedBlockCardChrome(block: BuilderBlock): boolean {
  if (hasBlockSectionHeader(block)) return true;
  return getStandardFooterTools(block).length > 0;
}

function hasExplicitBlockSurface(block: BuilderBlock): boolean {
  const s = block.style;
  if (!s) return false;
  if (s.backgroundMode === 'gradient' && Boolean(buildLinearGradientCss(s))) return true;
  const bg = (s.backgroundColor ?? '').trim().toLowerCase();
  return Boolean(bg && bg !== 'transparent');
}

function hasStyledContainerCardSurface(block: BuilderBlock): boolean {
  if (block.type !== 'container') return false;
  const layoutMode = block.content?.containerLayoutMode || 'normal';
  if (layoutMode !== 'normal') return false;
  if ((block.children ?? []).length === 0) return false;
  if (hasExplicitBlockSurface(block)) return true;
  const s = block.style;
  return Boolean((s?.borderWidth ?? 0) > 0 || (s?.shadow && s.shadow !== 'none'));
}

/**
 * Detects a card header row inside a container (created by makeSectionHeaderRow or legacy equivalents).
 */
export function isSectionHeaderRowBlock(block: BuilderBlock): boolean {
  if (block.type !== 'row') return false;
  if (block.id.startsWith('hdr') || /^Header\b/i.test(block.label || '')) {
    return true;
  }
  const rowMode = block.content?.rowLayoutMode ?? 'grid';
  if (rowMode === 'horizontal' || hasExplicitBlockSurface(block)) {
    return false;
  }
  const kids = block.children ?? [];
  if (kids.length >= 1 && kids.length <= 2) {
    const first = kids[0];
    const isHeadingText =
      first?.type === 'text' &&
      (first.label === 'Judul Bagian' ||
        first.content?.variant === 'h1' ||
        first.content?.variant === 'h2' ||
        first.content?.fontWeight === 'bold' ||
        first.content?.fontWeight === 'semibold' ||
        Number(first.style?.fontWeightCss || 0) >= 600);
    if (isHeadingText) {
      const second = kids[1];
      if (
        !second ||
        second.type === 'button' ||
        second.type === 'text' ||
        second.type === 'back_button' ||
        second.type === 'menu_icon'
      ) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Detects whether a direct child inside a merged card container is a header element
 * (either a standard/legacy section header row OR a legacy standalone title text block placed above the card).
 */
export function isMergedContainerHeaderChild(
  child: BuilderBlock,
  childIndex: number,
  primaryDirectIndex: number
): boolean {
  if (isSectionHeaderRowBlock(child)) return true;
  if (
    primaryDirectIndex > 0 &&
    childIndex >= 0 &&
    childIndex < primaryDirectIndex &&
    child.type === 'text' &&
    !hasExplicitBlockSurface(child) &&
    (child.style?.borderWidth ?? 0) === 0
  ) {
    return true;
  }
  return false;
}

/**
 * Future-proof detector: inspects any block's content for generic inner card surface fields
 * (e.g. *CardBg, *BgColor, *StageBg, cardGradientFrom, or item arrays with gradientFrom/bgColor).
 */
function extractGenericContentSurface(c: BlockContent, activeItemId?: string): {
  bg?: string;
  gradientFrom?: string;
  gradientTo?: string;
} {
  const record = c as Record<string, unknown>;

  // 1. Check any item array with gradientFrom / gradientTo / bgColor / cardBg
  for (const val of Object.values(record)) {
    if (!Array.isArray(val) || val.length === 0) continue;
    const firstObj = val[0];
    if (!firstObj || typeof firstObj !== 'object') continue;
    const sample = firstObj as Record<string, unknown>;
    if (
      typeof sample.gradientFrom === 'string' ||
      typeof sample.cardBg === 'string' ||
      typeof sample.bgColor === 'string'
    ) {
      const matched =
        (activeItemId
          ? val.find(
              (item) =>
                item &&
                typeof item === 'object' &&
                String((item as Record<string, unknown>).id ?? '') === String(activeItemId)
            )
          : undefined) ?? firstObj;
      const m = matched as Record<string, unknown>;
      const gFrom = typeof m.gradientFrom === 'string' ? m.gradientFrom.trim() : '';
      const gTo = typeof m.gradientTo === 'string' ? m.gradientTo.trim() : '';
      const itemBg =
        (typeof m.cardBg === 'string' ? m.cardBg.trim() : '') ||
        (typeof m.bgColor === 'string' ? m.bgColor.trim() : '');
      if (gFrom || gTo || itemBg) {
        return {
          bg: itemBg || gTo || gFrom,
          gradientFrom: gFrom || undefined,
          gradientTo: gTo || undefined,
        };
      }
    }
  }

  // 2. Check block-level gradient fields
  const gFrom = typeof record.cardGradientFrom === 'string' ? record.cardGradientFrom.trim() : '';
  const gTo = typeof record.cardGradientTo === 'string' ? record.cardGradientTo.trim() : '';
  if (gFrom && gTo) {
    return { bg: gTo, gradientFrom: gFrom, gradientTo: gTo };
  }

  // 3. Check block-level surface color keys (*CardBg, *BgColor, *StageBg, *SurfaceBg)
  for (const [key, val] of Object.entries(record)) {
    if (typeof val !== 'string') continue;
    const trimmed = val.trim();
    if (!trimmed || trimmed === 'transparent') continue;
    if (/(CardBg|BgColor|StageBg|SurfaceBg)$/.test(key) && !/Button|Cart|Badge|Cta|Floating/i.test(key)) {
      return { bg: trimmed };
    }
  }

  return {};
}

export function hasGenericInnerCardSurface(block: BuilderBlock): boolean {
  if (isSelfCardedBlockType(block.type)) return true;
  if (
    block.type === 'container' ||
    block.type === 'row' ||
    block.type === 'text' ||
    block.type === 'button' ||
    block.type === 'divider'
  ) {
    return false;
  }
  const generic = extractGenericContentSurface(block.content ?? {});
  return Boolean(generic.bg || generic.gradientFrom);
}

interface UnwrappedCardCandidate {
  primaryChild: BuilderBlock;
  wrapperIds: string[];
  flushInner: boolean;
  isInnerContainerCard: boolean;
  isStrongCard: boolean;
}

function unwrapLegacyCardCandidate(
  node: BuilderBlock,
  depth = 0
): UnwrappedCardCandidate | null {
  if (hasGenericInnerCardSurface(node)) {
    return {
      primaryChild: node,
      wrapperIds: [],
      flushInner: isSelfCardedBlockType(node.type) || node.type === 'hero_profile',
      isInnerContainerCard: false,
      isStrongCard: true,
    };
  }

  if (LEGACY_CONTAINER_CARD_TYPES.has(node.type)) {
    return {
      primaryChild: node,
      wrapperIds: [],
      flushInner: node.type === 'hero_profile',
      isInnerContainerCard: false,
      isStrongCard: false,
    };
  }

  if (depth < 2 && node.type === 'row') {
    const rowMode = node.content?.rowLayoutMode ?? 'grid';
    const kids = node.children ?? [];
    if (rowMode !== 'horizontal' && kids.length === 1) {
      const inner = unwrapLegacyCardCandidate(kids[0], depth + 1);
      if (inner) {
        return {
          ...inner,
          wrapperIds: [node.id, ...inner.wrapperIds],
        };
      }
    }
    return null;
  }

  if (depth < 2 && node.type === 'container') {
    const layoutMode = node.content?.containerLayoutMode || 'normal';
    const kids = node.children ?? [];
    if (layoutMode !== 'normal' || kids.length === 0) return null;

    // If inner container has its own header row or is already a self-contained merged card
    // (or passthrough wrapper around one), NEVER hijack it as a plain leaf container —
    // otherwise its own Satukan Warna Card (header + surface merge) gets disabled!
    const hasOwnHeader = kids.some((ch) => isSectionHeaderRowBlock(ch));
    if (!hasOwnHeader && kids.length === 1) {
      const inner = unwrapLegacyCardCandidate(kids[0], depth + 1);
      if (inner) {
        return {
          ...inner,
          wrapperIds: [node.id, ...inner.wrapperIds],
        };
      }
    }

    if (
      hasOwnHeader ||
      Boolean(findPrimaryMergedCardMatch(node)) ||
      isMergedCardPassthroughWrapper(node)
    ) {
      return null;
    }

    if (hasStyledContainerCardSurface(node)) {
      return {
        primaryChild: node,
        wrapperIds: [],
        flushInner: true,
        isInnerContainerCard: true,
        isStrongCard: false,
      };
    }
  }

  return null;
}

function findBlockInSubtreeById(root: BuilderBlock, targetId: string): BuilderBlock | null {
  if (root.id === targetId) return root;
  for (const ch of root.children ?? []) {
    const found = findBlockInSubtreeById(ch, targetId);
    if (found) return found;
  }
  return null;
}

/**
 * Finds the single primary card child inside a normal `container`, including:
 * - Direct self-carded blocks (culinary_spin_slider, fnb_hero_slider, floating_product_studio, etc.)
 * - Legacy wrapped cards (container > container/row > card)
 * - Legacy container card blocks (fnb_catalog, catalog, maps_place, social_feed, form, hero_profile, etc.)
 * - Legacy double-card nested containers (container > styled container)
 * Returns null for slider containers, empty containers, or multi-card layout containers.
 */
export function findPrimaryMergedCardMatch(container: BuilderBlock): PrimaryMergedCardMatch | null {
  if (container.type !== 'container') return null;
  const layoutMode = container.content?.containerLayoutMode || 'normal';
  if (layoutMode !== 'normal') return null;
  const children = container.children ?? [];
  if (children.length === 0) return null;

  const nonHeaderChildren = children.filter((ch) => !isSectionHeaderRowBlock(ch));
  const candidates: Array<{ directChild: BuilderBlock; unwrapped: UnwrappedCardCandidate }> = [];

  for (const ch of nonHeaderChildren) {
    const unwrapped = unwrapLegacyCardCandidate(ch, 0);
    if (unwrapped) {
      candidates.push({ directChild: ch, unwrapped });
    }
  }

  if (candidates.length !== 1) return null;

  const chosen = candidates[0];
  if (!chosen.unwrapped.isStrongCard) {
    // Guard against falsely merging a large page-layout container holding unrelated structural blocks
    const otherSiblings = nonHeaderChildren.filter((ch) => ch.id !== chosen.directChild.id);
    const hasHeavySibling = otherSiblings.some(
      (sib) => !LIGHTWEIGHT_CHROME_SIBLING_TYPES.has(sib.type)
    );
    if (hasHeavySibling || otherSiblings.length > 4) {
      return null;
    }
  }

  return {
    directChild: chosen.directChild,
    primaryChild: chosen.unwrapped.primaryChild,
    wrapperIds: chosen.unwrapped.wrapperIds,
    flushInner: chosen.unwrapped.flushInner,
    isInnerContainerCard: chosen.unwrapped.isInnerContainerCard,
  };
}

/**
 * Finds the single primary self-carded (or legacy card) child inside a normal `container`.
 */
export function findPrimaryMergedCardChild(container: BuilderBlock): BuilderBlock | null {
  return findPrimaryMergedCardMatch(container)?.primaryChild ?? null;
}

/**
 * Returns whether a `container` block should merge its primary inner card's surface color
 * into the outer container card (removing double-card padding/framing).
 */
export function isContainerMergingInnerCard(container: BuilderBlock): ContainerMergeInfo {
  const match = findPrimaryMergedCardMatch(container);
  if (!match) {
    return {
      merged: false,
      primaryChild: null,
      directChild: null,
      wrapperIds: [],
      flushInner: false,
      isInnerContainerCard: false,
    };
  }
  const wrappersMerged = match.wrapperIds.every((wId) => {
    const wBlock = findBlockInSubtreeById(match.directChild, wId);
    return wBlock ? isInnerCardBgMerged(wBlock) : true;
  });
  const merged =
    isInnerCardBgMerged(container) &&
    isInnerCardBgMerged(match.primaryChild) &&
    wrappersMerged;
  return {
    merged,
    primaryChild: match.primaryChild,
    directChild: match.directChild,
    wrapperIds: match.wrapperIds,
    flushInner: match.flushInner,
    isInnerContainerCard: match.isInnerContainerCard,
  };
}

/**
 * Returns true when a normal `container` acts as a pure single-child shell around an inner
 * merged card container (e.g., Card Tumpuk 1 wrapping Menu Pilihan Container).
 * Such shells should render flush (0 padding, no double border) so the inner card merges
 * its own header & surface cleanly edge-to-edge.
 */
export function isMergedCardPassthroughWrapper(
  container: BuilderBlock,
  depth = 0
): boolean {
  if (depth > 3 || container.type !== 'container') return false;
  const layoutMode = container.content?.containerLayoutMode || 'normal';
  if (layoutMode !== 'normal') return false;
  if (!isInnerCardBgMerged(container)) return false;
  const children = container.children ?? [];
  if (children.length !== 1) return false;
  const only = children[0];
  if (only.type !== 'container') return false;
  if (isContainerMergingInnerCard(only).merged) return true;
  return isMergedCardPassthroughWrapper(only, depth + 1);
}

/**
 * Unwraps nested passthrough wrapper containers to locate the underlying merged card container.
 */
export function findDeepestMergedCardContainer(
  container: BuilderBlock,
  depth = 0
): BuilderBlock | null {
  if (depth > 3 || container.type !== 'container') return null;
  const layoutMode = container.content?.containerLayoutMode || 'normal';
  if (layoutMode !== 'normal') return null;
  const children = container.children ?? [];
  if (children.length !== 1) return null;
  const only = children[0];
  if (only.type !== 'container') return null;
  if (findPrimaryMergedCardMatch(only)) return only;
  return findDeepestMergedCardContainer(only, depth + 1);
}

/**
 * Returns true if the Inspector should show the "Satukan Warna Card" toggle for this block.
 */
export function supportsMergeInnerCardToggle(block: BuilderBlock): boolean {
  if (isSelfCardedBlockType(block.type)) return true;
  if (hasGenericInnerCardSurface(block)) return true;
  if (hasUnifiedBlockCardChrome(block)) return true;
  if (LEGACY_CONTAINER_CARD_TYPES.has(block.type)) return true;
  if (block.type === 'container' && Boolean(findPrimaryMergedCardMatch(block))) return true;
  if (block.type === 'container' && Boolean(findDeepestMergedCardContainer(block))) return true;
  return false;
}

function parseColorToRgb(color: string): [number, number, number] | null {
  const raw = color.trim();
  const hexMatch = raw.match(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/);
  if (hexMatch) {
    let hex = hexMatch[1];
    if (hex.length === 3) {
      hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    }
    return [
      parseInt(hex.slice(0, 2), 16),
      parseInt(hex.slice(2, 4), 16),
      parseInt(hex.slice(4, 6), 16),
    ];
  }
  const rgbMatch = raw.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgbMatch) {
    return [Number(rgbMatch[1]), Number(rgbMatch[2]), Number(rgbMatch[3])];
  }
  return null;
}

export function getColorLuma(color?: string): number {
  if (!color) return 1;
  const rgb = parseColorToRgb(color);
  if (!rgb) return 1;
  return (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
}

function isDarkHexColor(color: string, threshold = 0.54): boolean {
  const rgb = parseColorToRgb(color);
  if (!rgb) return false;
  const luma = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
  return luma < threshold;
}

/**
 * Resolves the complete unified card surface (background, gradient, Gaya A top arch header,
 * auto-contrasting header text/link/divider colors, and live CSS variables) for any card block.
 */
export function resolveCardSurfaceStyle(
  block: BuilderBlock,
  theme: PageTheme,
  options?: {
    resolvedInlineBg?: string;
    activeItemId?: string;
    fallbackTextColor?: string;
    outerContainer?: BuilderBlock;
  }
): ResolvedCardSurface {
  const c = block.content ?? {};
  const activeItemId = options?.activeItemId;
  const styleBg =
    options?.resolvedInlineBg && options.resolvedInlineBg !== 'transparent'
      ? options.resolvedInlineBg
      : block.style?.backgroundColor && block.style.backgroundColor !== 'transparent'
      ? block.style.backgroundColor
      : '';
  const outerContainer = options?.outerContainer;
  const outerBg =
    outerContainer?.style?.backgroundColor &&
    outerContainer.style.backgroundColor !== 'transparent'
      ? outerContainer.style.backgroundColor
      : '';
  const outerGrad = outerContainer ? buildLinearGradientCss(outerContainer.style) : '';
  const explicitHeaderColor = c.sectionHeaderColor?.trim();
  const defaultDarkText = options?.fallbackTextColor || theme.textColor || '#0F172A';
  const defaultLinkColor = theme.accentColor || '#0284C7';

  const makeSolidResult = (
    bg: string,
    opts?: Partial<ResolvedCardSurface>
  ): ResolvedCardSurface => {
    const isDarkBody = opts?.isDarkBody ?? isDarkHexColor(bg);
    const headerSurface = opts?.headerBg ?? bg;
    const isDarkHeader = opts?.isDarkHeader ?? isDarkHexColor(headerSurface);
    return {
      cardBg: bg,
      cardBgImage: opts?.cardBgImage,
      headerBg: opts?.headerBg,
      headerBgImage: opts?.headerBgImage,
      headerTextColor:
        explicitHeaderColor ||
        opts?.headerTextColor ||
        (isDarkHeader ? '#FFFFFF' : defaultDarkText),
      headerLinkColor:
        opts?.headerLinkColor ||
        (isDarkHeader ? 'rgba(255, 255, 255, 0.92)' : defaultLinkColor),
      dividerColor:
        opts?.dividerColor ||
        (isDarkBody ? 'rgba(255, 255, 255, 0.16)' : 'rgba(15, 23, 42, 0.08)'),
      isDarkHeader,
      isDarkBody,
      transparentInnerSurface: opts?.transparentInnerSurface,
      seamlessTopArch: opts?.seamlessTopArch,
      cssVars: opts?.cssVars,
    };
  };

  switch (block.type) {
    case 'floating_product_studio': {
      const items = c.floatingStudioItems ?? [];
      const activeItem =
        (activeItemId ? items.find((it) => String(it.id) === String(activeItemId)) : undefined) ??
        items[0];
      const from = activeItem?.gradientFrom?.trim() || '#A3A8B2';
      const to = activeItem?.gradientTo?.trim() || '#828894';
      const isVeryLight = getColorLuma(from) > 0.82 && getColorLuma(to) > 0.82;
      const studioText = c.studioTextColor?.trim() || (isVeryLight ? '#0F172A' : '#FFFFFF');
      const isDark = !isVeryLight;
      return makeSolidResult(to, {
        cardBgImage: `radial-gradient(circle at 50% 42%, var(--merged-bg-from, ${from}) 0%, var(--merged-bg-to, ${to}) 78%)`,
        headerTextColor: explicitHeaderColor || studioText,
        headerLinkColor: isDark ? 'rgba(255, 255, 255, 0.90)' : defaultLinkColor,
        isDarkHeader: isDark,
        isDarkBody: isDark,
        transparentInnerSurface: true,
        cssVars: {
          '--merged-bg-from': from,
          '--merged-bg-to': to,
        },
      });
    }

    case 'fnb_hero_slider': {
      // Gaya A: Header merges seamlessly into the active item's top curved arch color
      const items = c.fnbSliderItems ?? [];
      const activeItem =
        (activeItemId ? items.find((it) => String(it.id) === String(activeItemId)) : undefined) ??
        items[0];
      const lowerBg = c.fnbSliderCardBg?.trim() || styleBg || '#FFFFFF';
      const archFrom = activeItem?.gradientFrom?.trim() || '#FF9A7B';
      const archTo = activeItem?.gradientTo?.trim() || '#FFB778';
      const isArchVeryLight = getColorLuma(archFrom) > 0.85;
      const isDarkHeader = !isArchVeryLight;
      return makeSolidResult(lowerBg, {
        headerBg: archFrom,
        headerBgImage: `linear-gradient(180deg, var(--merged-arch-from, ${archFrom}) 0%, var(--merged-arch-from, ${archFrom}) 100%)`,
        headerTextColor: explicitHeaderColor || (isDarkHeader ? '#FFFFFF' : '#0F172A'),
        headerLinkColor: isDarkHeader ? 'rgba(255, 255, 255, 0.92)' : defaultLinkColor,
        isDarkHeader,
        isDarkBody: isDarkHexColor(lowerBg),
        seamlessTopArch: true,
        cssVars: {
          '--merged-arch-from': archFrom,
          '--merged-arch-to': archTo,
        },
      });
    }

    case 'culinary_spin_slider': {
      const gradCss = buildLinearGradientCss(block.style);
      const bg = c.culinaryCardBg?.trim() || styleBg || '#FFFFFF';
      return makeSolidResult(bg, {
        cardBgImage: gradCss || undefined,
        transparentInnerSurface: true,
      });
    }

    case 'product_box_reveal': {
      const gradCss = buildLinearGradientCss(block.style);
      const bg = c.boxRevealBgColor?.trim() || styleBg || '#EFEFEF';
      return makeSolidResult(bg, { cardBgImage: gradCss || undefined });
    }

    case 'interactive_box_showcase': {
      const topBg = c.boxShowcaseBgColor?.trim() || styleBg || '#F4F4F6';
      return makeSolidResult('#FFFFFF', {
        headerBg: topBg,
        isDarkHeader: isDarkHexColor(topBg),
        isDarkBody: false,
      });
    }

    case 'mix_rasa': {
      const gradCss = buildLinearGradientCss(block.style);
      const bg = c.mixRasaBgColor?.trim() || styleBg || '#FFFFFF';
      return makeSolidResult(bg, { cardBgImage: gradCss || undefined });
    }

    case 'slide_mix_rasa': {
      const gradCss = buildLinearGradientCss(block.style);
      const bg = c.slideMixBgColor?.trim() || styleBg || '#FFFFFF';
      return makeSolidResult(bg, { cardBgImage: gradCss || undefined });
    }

    case 'orbit_menu_showcase': {
      const topBg = c.orbitMenuBackdropColor?.trim() || '#FBEAE0';
      const bodyBg = c.orbitMenuSurfaceColor?.trim() || styleBg || '#FFFFFF';
      return makeSolidResult(bodyBg, {
        headerBg: topBg,
        isDarkHeader: isDarkHexColor(topBg),
        isDarkBody: isDarkHexColor(bodyBg),
        seamlessTopArch: true,
      });
    }

    case 'showcase_card': {
      const variant = c.cardVariant ?? 'news_banner';
      if (
        variant === 'quote_banner' ||
        variant === 'badge_tile' ||
        variant === 'store_card' ||
        variant === 'popout_product'
      ) {
        const from =
          c.cardGradientFrom?.trim() || (variant === 'quote_banner' ? '#1E3A8A' : '#F59E0B');
        const to =
          c.cardGradientTo?.trim() || (variant === 'quote_banner' ? '#0F766E' : '#D97706');
        const angle =
          variant === 'quote_banner' ? '135deg' : variant === 'popout_product' ? '160deg' : '180deg';
        const isDark = getColorLuma(from) <= 0.78 || getColorLuma(to) <= 0.78;
        return makeSolidResult(to, {
          cardBgImage: `linear-gradient(${angle}, ${from} 0%, ${to} 100%)`,
          headerTextColor:
            explicitHeaderColor || c.cardTextColor?.trim() || (isDark ? '#FFFFFF' : '#0F172A'),
          headerLinkColor: isDark ? 'rgba(255, 255, 255, 0.90)' : defaultLinkColor,
          isDarkHeader: isDark,
          isDarkBody: isDark,
        });
      }
      const gradCss = buildLinearGradientCss(block.style) || (!styleBg ? outerGrad : '');
      const resolvedBg = styleBg || outerBg || theme.cardBg || '#FFFFFF';
      return makeSolidResult(resolvedBg, {
        cardBgImage: gradCss || undefined,
      });
    }

    case 'fnb_catalog': {
      const fnbBg = c.fnbCardBg?.trim() || '';
      const gradCss = buildLinearGradientCss(block.style) || (!fnbBg && !styleBg ? outerGrad : '');
      const resolvedBg = fnbBg || styleBg || outerBg || theme.cardBg || '#FFFFFF';
      return makeSolidResult(resolvedBg, {
        cardBgImage: gradCss || undefined,
      });
    }

    case 'hero_profile': {
      const isBanner = (c.heroVariant ?? 'compact') === 'banner';
      const barBg = isBanner ? c.heroBarBg?.trim() || '' : '';
      const gradCss = buildLinearGradientCss(block.style) || (!barBg && !styleBg ? outerGrad : '');
      const resolvedBg = barBg || styleBg || outerBg || theme.cardBg || '#FFFFFF';
      return makeSolidResult(resolvedBg, {
        cardBgImage: gradCss || undefined,
      });
    }

    default: {
      // Future-proof generic surface resolution for any legacy or future card block (including nested containers)
      const generic = extractGenericContentSurface(c, activeItemId);
      if (generic.gradientFrom && generic.gradientTo) {
        const isDark =
          getColorLuma(generic.gradientFrom) <= 0.78 || getColorLuma(generic.gradientTo) <= 0.78;
        return makeSolidResult(generic.gradientTo, {
          cardBgImage: `linear-gradient(145deg, ${generic.gradientFrom} 0%, ${generic.gradientTo} 100%)`,
          isDarkHeader: isDark,
          isDarkBody: isDark,
          headerTextColor: explicitHeaderColor || (isDark ? '#FFFFFF' : defaultDarkText),
          headerLinkColor: isDark ? 'rgba(255, 255, 255, 0.90)' : defaultLinkColor,
        });
      }
      const ownGrad = buildLinearGradientCss(block.style);
      const gradCss = ownGrad || (!generic.bg && !styleBg ? outerGrad : '');
      const resolvedBg = generic.bg || styleBg || outerBg || theme.cardBg || '#FFFFFF';
      const gradColorsDark =
        !generic.bg && !styleBg && !ownGrad && outerGrad && outerContainer?.style
          ? isDarkHexColor(outerContainer.style.gradientColor1 || '#FFFFFF') ||
            isDarkHexColor(outerContainer.style.gradientColor2 || '#FFFFFF')
          : ownGrad && block.style
          ? isDarkHexColor(block.style.gradientColor1 || '#FFFFFF') ||
            isDarkHexColor(block.style.gradientColor2 || '#FFFFFF')
          : undefined;
      return makeSolidResult(resolvedBg, {
        cardBgImage: gradCss || undefined,
        ...(typeof gradColorsDark === 'boolean'
          ? { isDarkHeader: gradColorsDark, isDarkBody: gradColorsDark }
          : {}),
      });
    }
  }
}

/**
 * Resolves the exact matching Card background surface color for every block type
 * so Judul Bagian, main card content, and Alat Bawah share one seamless surface.
 * Respects mergeInnerCardBg (default true); when false, keeps outer card background.
 */
export function resolveUnifiedCardSurface(
  block: BuilderBlock,
  theme: PageTheme,
  resolvedInlineBg?: string,
  activeItemId?: string
): string {
  const styleBg =
    resolvedInlineBg && resolvedInlineBg !== 'transparent'
      ? resolvedInlineBg
      : block.style?.backgroundColor && block.style.backgroundColor !== 'transparent'
      ? block.style.backgroundColor
      : '';

  if (!isInnerCardBgMerged(block)) {
    return styleBg || theme.cardBg || '#FFFFFF';
  }

  return resolveCardSurfaceStyle(block, theme, {
    resolvedInlineBg,
    activeItemId,
  }).cardBg;
}

export function resolveUnifiedHeaderTextColor(
  block: BuilderBlock,
  theme: PageTheme,
  fallbackTextColor?: string,
  surfaceBg?: string,
  activeItemId?: string
): string {
  const explicit = block.content?.sectionHeaderColor?.trim();
  if (explicit) return explicit;
  if (isInnerCardBgMerged(block)) {
    return resolveCardSurfaceStyle(block, theme, {
      activeItemId,
      fallbackTextColor,
    }).headerTextColor;
  }
  if (surfaceBg && isDarkHexColor(surfaceBg)) {
    return '#FFFFFF';
  }
  return fallbackTextColor || theme.textColor || '#0F172A';
}

export function resolveUnifiedHeaderLinkColor(
  block: BuilderBlock,
  theme: PageTheme,
  surfaceBg?: string,
  activeItemId?: string
): string {
  if (isInnerCardBgMerged(block)) {
    return resolveCardSurfaceStyle(block, theme, { activeItemId }).headerLinkColor;
  }
  if (surfaceBg && isDarkHexColor(surfaceBg)) {
    return 'rgba(255, 255, 255, 0.90)';
  }
  return theme.accentColor || '#0284C7';
}

export function resolveUnifiedDividerColor(surfaceBg?: string): string {
  return surfaceBg && isDarkHexColor(surfaceBg)
    ? 'rgba(255, 255, 255, 0.16)'
    : 'rgba(15, 23, 42, 0.08)';
}

/**
 * Returns a non-mutating display copy of a container's section header row
 * with zero bottom margin and contrast-safe title/link colors matching the merged card header surface.
 * Preserves all block IDs so canvas selection and editing work identically.
 */
export function applyMergedHeaderContrastToRow(
  rowBlock: BuilderBlock,
  surface: ResolvedCardSurface
): BuilderBlock {
  const needsLightText = surface.isDarkHeader;
  const mappedChildren = (rowBlock.children ?? []).map((ch) => {
    if (ch.type === 'text') {
      const currentTextColor = ch.style?.textColor?.trim() || '';
      const currentIsLight = currentTextColor ? getColorLuma(currentTextColor) > 0.72 : false;
      const shouldOverride = needsLightText ? !currentIsLight : currentIsLight;
      if (!shouldOverride) return ch;
      return {
        ...ch,
        style: {
          ...ch.style,
          textColor: surface.headerTextColor,
          useThemeTextColor: false,
        },
      };
    }
    if (ch.type === 'button') {
      const isTransparentBtn =
        !ch.content?.buttonBg ||
        ch.content.buttonBg === 'transparent' ||
        ch.style?.backgroundColor === 'transparent';
      if (!isTransparentBtn) return ch;
      const currentBtnText = ch.content?.buttonText?.trim() || '';
      const currentIsLight = currentBtnText ? getColorLuma(currentBtnText) > 0.72 : false;
      const shouldOverride = needsLightText ? !currentIsLight : currentIsLight;
      if (!shouldOverride) return ch;
      return {
        ...ch,
        content: {
          ...ch.content,
          buttonText: surface.headerLinkColor,
        },
      };
    }
    if (ch.type === 'back_button') {
      const isTransparentBtn =
        !ch.style?.backgroundColor || ch.style.backgroundColor === 'transparent';
      if (!isTransparentBtn) return ch;
      return {
        ...ch,
        style: {
          ...ch.style,
          textColor: surface.headerTextColor,
          useThemeTextColor: false,
        },
      };
    }
    return ch;
  });

  return {
    ...rowBlock,
    style: {
      ...rowBlock.style,
      marginTop: 0,
      marginBottom: 0,
      padding: 0,
      backgroundColor: 'transparent',
    },
    children: mappedChildren,
  };
}

/**
 * Adapts either a section header row OR a legacy standalone heading text block
 * inside a merged card container to match the header surface contrast.
 */
export function applyMergedHeaderContrastToBlock(
  headerBlock: BuilderBlock,
  surface: ResolvedCardSurface
): BuilderBlock {
  if (headerBlock.type === 'row') {
    return applyMergedHeaderContrastToRow(headerBlock, surface);
  }
  if (headerBlock.type === 'text') {
    const needsLightText = surface.isDarkHeader;
    const currentTextColor = headerBlock.style?.textColor?.trim() || '';
    const currentIsLight = currentTextColor ? getColorLuma(currentTextColor) > 0.72 : false;
    const shouldOverride = needsLightText ? !currentIsLight : currentIsLight;
    return {
      ...headerBlock,
      style: {
        ...headerBlock.style,
        marginTop: 0,
        marginBottom: 0,
        padding: 0,
        backgroundColor: 'transparent',
        ...(shouldOverride
          ? {
              textColor: surface.headerTextColor,
              useThemeTextColor: false,
            }
          : {}),
      },
    };
  }
  return headerBlock;
}
