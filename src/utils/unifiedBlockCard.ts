import type { BlockType, BuilderBlock, PageTheme } from '../types/builder.ts';

const SELF_CARDED_BLOCK_TYPES = new Set<BlockType>([
  'culinary_spin_slider',
  'fnb_hero_slider',
  'floating_product_studio',
  'interactive_box_showcase',
  'product_box_reveal',
  'mix_rasa',
  'slide_mix_rasa',
  'showcase_card',
]);

export function isSelfCardedBlockType(type: BlockType): boolean {
  return SELF_CARDED_BLOCK_TYPES.has(type);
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

/**
 * Resolves the exact matching Card background surface color for every block type
 * so Judul Bagian, main card content, and Alat Bawah share one seamless surface.
 */
export function resolveUnifiedCardSurface(
  block: BuilderBlock,
  theme: PageTheme,
  resolvedInlineBg?: string
): string {
  const c = block.content ?? {};
  const styleBg =
    resolvedInlineBg && resolvedInlineBg !== 'transparent'
      ? resolvedInlineBg
      : block.style?.backgroundColor && block.style.backgroundColor !== 'transparent'
      ? block.style.backgroundColor
      : '';

  switch (block.type) {
    case 'culinary_spin_slider':
      return c.culinaryCardBg?.trim() || styleBg || '#F8FAFC';
    case 'fnb_hero_slider':
      return c.fnbSliderCardBg?.trim() || styleBg || '#FFFFFF';
    case 'floating_product_studio':
      return (
        c.floatingStudioItems?.[0]?.gradientFrom?.trim() ||
        c.floatingStudioItems?.[0]?.gradientTo?.trim() ||
        styleBg ||
        '#7A828E'
      );
    case 'interactive_box_showcase':
      return c.boxShowcaseBgColor?.trim() || styleBg || '#F4F4F6';
    case 'product_box_reveal':
      return c.boxRevealBgColor?.trim() || styleBg || '#EFEFEF';
    case 'mix_rasa':
      return c.mixRasaBgColor?.trim() || styleBg || '#FFFFFF';
    case 'slide_mix_rasa':
      return c.slideMixBgColor?.trim() || styleBg || '#FFFFFF';
    case 'showcase_card':
      if (c.cardVariant === 'membership_ticket' || c.cardVariant === 'activity_post') {
        return theme.cardBg || '#FFFFFF';
      }
      return styleBg || theme.cardBg || '#FFFFFF';
    default:
      return styleBg || theme.cardBg || '#FFFFFF';
  }
}

function isDarkHexColor(color: string): boolean {
  const raw = color.trim();
  const m = raw.match(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/);
  if (!m) return false;
  let hex = m[1];
  if (hex.length === 3) {
    hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
  }
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luma < 0.52;
}

export function resolveUnifiedHeaderTextColor(
  block: BuilderBlock,
  theme: PageTheme,
  fallbackTextColor?: string,
  surfaceBg?: string
): string {
  const explicit = block.content?.sectionHeaderColor?.trim();
  if (explicit) return explicit;
  if (block.type === 'floating_product_studio') {
    return block.content?.studioTextColor?.trim() || '#FFFFFF';
  }
  if (surfaceBg && isDarkHexColor(surfaceBg)) {
    return '#FFFFFF';
  }
  return fallbackTextColor || theme.textColor || '#0F172A';
}

export function resolveUnifiedDividerColor(surfaceBg?: string): string {
  return surfaceBg && isDarkHexColor(surfaceBg)
    ? 'rgba(255, 255, 255, 0.16)'
    : 'rgba(15, 23, 42, 0.08)';
}
