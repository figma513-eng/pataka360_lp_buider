import { BottomNavbarConfig, BuilderBlock, BuilderSubPage, PageTheme } from '../types/builder';

export interface UsedColorEntry {
  hex: string;
  count: number;
  isNeutral: boolean;
  sources: string[];
  /** First block id using this color (for quick jump to clean up stray colors) */
  sampleBlockId?: string;
  /** Subpage id of sampleBlockId (null = Beranda) */
  sampleSubPageId?: string | null;
}

export interface ProjectColorAudit {
  colors: UsedColorEntry[];
  brandColors: UsedColorEntry[];
  neutralColors: UsedColorEntry[];
  totalCount: number;
  brandCount: number;
  status: 'clean' | 'caution' | 'crowded';
  statusLabel: string;
  statusHint: string;
}

const HEX_COLOR_RE = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const COLOR_KEY_HINT_RE = /(color|bg|background|accent|tint|fill|stroke|border|shadow|badge|dot)/i;

function normalizeHex(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || !HEX_COLOR_RE.test(trimmed)) return null;
  const body = trimmed.slice(1).toUpperCase();
  if (body.length === 3) {
    return `#${body[0]}${body[0]}${body[1]}${body[1]}${body[2]}${body[2]}`;
  }
  if (body.length === 8) {
    const alpha = parseInt(body.slice(6, 8), 16);
    if (alpha < 20) return null;
    return `#${body.slice(0, 6)}`;
  }
  return `#${body}`;
}

/**
 * Classifies pure white, grays, and near-black shades as neutral (UI/canvas/text)
 * vs chromatic brand/accent colors that contribute to visual busyness.
 */
function isNeutralHex(hex: string): boolean {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const lightness = (max + min) / 2;
  // Very low chroma (grays, slate, off-white, charcoal)
  if (delta < 0.085) return true;
  // Near-pure white or near-pure black with tiny tint
  if ((lightness > 0.94 || lightness < 0.09) && delta < 0.16) return true;
  return false;
}

/**
 * Computes perceptual RGB distance so visually identical near-duplicates can still be inspected,
 * while sorting chromatic brand colors by hue for an organized palette strip.
 */
function hexHue(hex: string): number {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  if (d === 0) return 0;
  let h = 0;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}

export function extractProjectColorAudit({
  theme,
  bottomNavbar,
  blocks,
  pages = [],
  activeSubPageId = null,
}: {
  theme: PageTheme;
  bottomNavbar?: BottomNavbarConfig;
  blocks: BuilderBlock[];
  pages?: BuilderSubPage[];
  activeSubPageId?: string | null;
}): ProjectColorAudit {
  const map = new Map<string, UsedColorEntry>();

  const record = (
    raw: unknown,
    sourceLabel: string,
    blockId?: string,
    subPageId?: string | null
  ) => {
    const hex = normalizeHex(raw);
    if (!hex) return;
    const existing = map.get(hex);
    if (existing) {
      existing.count += 1;
      if (sourceLabel && !existing.sources.includes(sourceLabel) && existing.sources.length < 4) {
        existing.sources.push(sourceLabel);
      }
      if (!existing.sampleBlockId && blockId) {
        existing.sampleBlockId = blockId;
        existing.sampleSubPageId = subPageId;
      }
    } else {
      map.set(hex, {
        hex,
        count: 1,
        isNeutral: isNeutralHex(hex),
        sources: sourceLabel ? [sourceLabel] : [],
        sampleBlockId: blockId,
        sampleSubPageId: subPageId,
      });
    }
  };

  // 1. Theme colors
  record(theme.canvasBg, 'Tema · Latar');
  record(theme.cardBg, 'Tema · Kartu');
  record(theme.accentColor, 'Tema · Aksen');
  record(theme.textColor, 'Tema · Teks');
  record(theme.borderColor, 'Tema · Garis');

  // 2. Bottom Navbar colors (only when enabled)
  if (bottomNavbar?.enabled) {
    record(bottomNavbar.barBg, 'Menu Bawah');
    record(bottomNavbar.accentColor, 'Menu Bawah · Aksen');
    record(bottomNavbar.textColor, 'Menu Bawah · Teks');
    record(bottomNavbar.borderColor, 'Menu Bawah · Garis');
  }

  // 3. Recursive scan of blocks (style + content color fields + nested child blocks)
  const visitedBlockIds = new Set<string>();

  const scanObjectColors = (
    obj: unknown,
    sourceLabel: string,
    ownerBlockId: string,
    subPageId: string | null,
    depth = 0
  ) => {
    if (!obj || typeof obj !== 'object' || depth > 4) return;
    if (Array.isArray(obj)) {
      for (const item of obj) {
        if (item && typeof item === 'object') {
          scanObjectColors(item, sourceLabel, ownerBlockId, subPageId, depth + 1);
        }
      }
      return;
    }

    const rec = obj as Record<string, unknown>;
    for (const [key, val] of Object.entries(rec)) {
      if (val == null) continue;
      if (typeof val === 'string') {
        if (val.startsWith('#') && (COLOR_KEY_HINT_RE.test(key) || HEX_COLOR_RE.test(val.trim()))) {
          record(val, sourceLabel, ownerBlockId, subPageId);
        }
      } else if (Array.isArray(val)) {
        // Nested block arrays handled by scanBlock
        if (
          key === 'children' ||
          key === 'topSlotBlocks' ||
          key === 'actionSheetBlocks' ||
          key === 'cardFooterBlocks' ||
          key === 'extraBlocks'
        ) {
          for (const child of val) {
            if (child && typeof child === 'object' && 'type' in child && 'id' in child) {
              scanBlock(child as BuilderBlock, subPageId);
            }
          }
        } else {
          scanObjectColors(val, sourceLabel, ownerBlockId, subPageId, depth + 1);
        }
      } else if (typeof val === 'object') {
        scanObjectColors(val, sourceLabel, ownerBlockId, subPageId, depth + 1);
      }
    }
  };

  const scanBlock = (block: BuilderBlock, subPageId: string | null) => {
    if (!block || !block.id || visitedBlockIds.has(block.id)) return;
    visitedBlockIds.add(block.id);

    const blkLabel = block.label?.trim() || block.type.replace(/_/g, ' ');
    const style = block.style;
    if (style) {
      if (style.backgroundMode === 'gradient') {
        record(style.gradientColor1, blkLabel, block.id, subPageId);
        record(style.gradientColor2, blkLabel, block.id, subPageId);
        if (style.gradientColor3) record(style.gradientColor3, blkLabel, block.id, subPageId);
      } else {
        record(style.backgroundColor, blkLabel, block.id, subPageId);
      }
      record(style.textColor, blkLabel, block.id, subPageId);
      record(style.borderColor, blkLabel, block.id, subPageId);
      if (style.responsive) {
        scanObjectColors(style.responsive, blkLabel, block.id, subPageId, 1);
      }
    }

    if (block.content) {
      scanObjectColors(block.content, blkLabel, block.id, subPageId, 0);
    }

    if (block.children?.length) {
      block.children.forEach((child) => scanBlock(child, subPageId));
    }
  };

  // Scan active canvas blocks
  blocks.forEach((b) => scanBlock(b, activeSubPageId));

  // Scan bottom navbar sheet children
  if (bottomNavbar?.enabled && bottomNavbar.items?.length) {
    bottomNavbar.items.forEach((navItem) => {
      navItem.children?.forEach((child) => scanBlock(child, activeSubPageId));
    });
  }

  // Scan all subpages so palette reflects the entire site
  pages.forEach((pg) => {
    pg.blocks?.forEach((b) => scanBlock(b, pg.id));
  });

  const allEntries = Array.from(map.values());

  const brandColors = allEntries
    .filter((c) => !c.isNeutral)
    .sort((a, b) => b.count - a.count || hexHue(a.hex) - hexHue(b.hex));

  const neutralColors = allEntries
    .filter((c) => c.isNeutral)
    .sort((a, b) => b.count - a.count);

  const colors = [...brandColors, ...neutralColors];
  const brandCount = brandColors.length;

  let status: 'clean' | 'caution' | 'crowded' = 'clean';
  let statusLabel = 'Harmonis';
  let statusHint =
    'Jumlah warna utama terjaga (1–3 warna) sehingga halaman terasa rapi dan nyaman dilihat pengunjung.';

  if (brandCount >= 6) {
    status = 'crowded';
    statusLabel = 'Terlalu Ramai';
    statusHint = `Ada ${brandCount} warna utama berbeda. Sebaiknya samakan ke 2–3 warna inti agar mata pengunjung tidak cepat lelah.`;
  } else if (brandCount >= 4) {
    status = 'caution';
    statusLabel = 'Cukup Banyak';
    statusHint = `Ada ${brandCount} warna utama. Pertimbangkan menyatukan warna yang mirip agar tampilan makin konsisten.`;
  }

  return {
    colors,
    brandColors,
    neutralColors,
    totalCount: colors.length,
    brandCount,
    status,
    statusLabel,
    statusHint,
  };
}
