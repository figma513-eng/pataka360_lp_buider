import type { BuilderBlock, BuilderProject } from '../types/builder.ts';
import { MULTI_ITEM_CONTENT_KEYS } from './treeHelpers.ts';

export type FontCategory = 'Sans' | 'Display' | 'Serif' | 'Script' | 'Mono';

export interface FontOption {
  id: string;
  label: string;
  category: FontCategory;
  cssStack: string;
  googleSpec: string;
}

export const FONT_CATEGORIES: FontCategory[] = ['Sans', 'Display', 'Serif', 'Script', 'Mono'];

export const FONT_OPTIONS: FontOption[] = [
  // ===== SANS MODERN =====
  {
    id: 'Plus Jakarta Sans',
    label: 'Plus Jakarta Sans',
    category: 'Sans',
    cssStack: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    googleSpec: 'Plus+Jakarta+Sans:wght@400;500;600;700;800',
  },
  {
    id: 'Inter',
    label: 'Inter',
    category: 'Sans',
    cssStack: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    googleSpec: 'Inter:wght@400;500;600;700;800',
  },
  {
    id: 'DM Sans',
    label: 'DM Sans',
    category: 'Sans',
    cssStack: "'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    googleSpec: 'DM+Sans:wght@400;500;600;700',
  },
  {
    id: 'Manrope',
    label: 'Manrope',
    category: 'Sans',
    cssStack: "'Manrope', -apple-system, BlinkMacSystemFont, sans-serif",
    googleSpec: 'Manrope:wght@400;500;600;700;800',
  },
  {
    id: 'Poppins',
    label: 'Poppins',
    category: 'Sans',
    cssStack: "'Poppins', -apple-system, BlinkMacSystemFont, sans-serif",
    googleSpec: 'Poppins:wght@400;500;600;700;800',
  },
  {
    id: 'Nunito',
    label: 'Nunito',
    category: 'Sans',
    cssStack: "'Nunito', -apple-system, BlinkMacSystemFont, sans-serif",
    googleSpec: 'Nunito:wght@400;600;700;800',
  },
  {
    id: 'Quicksand',
    label: 'Quicksand',
    category: 'Sans',
    cssStack: "'Quicksand', -apple-system, BlinkMacSystemFont, sans-serif",
    googleSpec: 'Quicksand:wght@400;500;600;700',
  },
  {
    id: 'Work Sans',
    label: 'Work Sans',
    category: 'Sans',
    cssStack: "'Work Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    googleSpec: 'Work+Sans:wght@400;500;600;700',
  },
  {
    id: 'Rubik',
    label: 'Rubik',
    category: 'Sans',
    cssStack: "'Rubik', -apple-system, BlinkMacSystemFont, sans-serif",
    googleSpec: 'Rubik:wght@400;500;600;700',
  },
  {
    id: 'Space Grotesk',
    label: 'Space Grotesk',
    category: 'Sans',
    cssStack: "'Space Grotesk', -apple-system, BlinkMacSystemFont, sans-serif",
    googleSpec: 'Space+Grotesk:wght@400;500;600;700',
  },
  {
    id: 'Lexend',
    label: 'Lexend',
    category: 'Sans',
    cssStack: "'Lexend', -apple-system, BlinkMacSystemFont, sans-serif",
    googleSpec: 'Lexend:wght@400;500;600;700',
  },
  {
    id: 'Urbanist',
    label: 'Urbanist',
    category: 'Sans',
    cssStack: "'Urbanist', -apple-system, BlinkMacSystemFont, sans-serif",
    googleSpec: 'Urbanist:wght@400;500;600;700;800',
  },
  {
    id: 'Sora',
    label: 'Sora',
    category: 'Sans',
    cssStack: "'Sora', -apple-system, BlinkMacSystemFont, sans-serif",
    googleSpec: 'Sora:wght@400;500;600;700',
  },
  {
    id: 'Figtree',
    label: 'Figtree',
    category: 'Sans',
    cssStack: "'Figtree', -apple-system, BlinkMacSystemFont, sans-serif",
    googleSpec: 'Figtree:wght@400;500;600;700;800',
  },

  // ===== DISPLAY & BOLD =====
  {
    id: 'Outfit',
    label: 'Outfit',
    category: 'Display',
    cssStack: "'Outfit', -apple-system, BlinkMacSystemFont, sans-serif",
    googleSpec: 'Outfit:wght@400;500;600;700;800',
  },
  {
    id: 'Bricolage Grotesque',
    label: 'Bricolage Grotesque',
    category: 'Display',
    cssStack: "'Bricolage Grotesque', -apple-system, BlinkMacSystemFont, sans-serif",
    googleSpec: 'Bricolage+Grotesque:wght@400;500;600;700;800',
  },
  {
    id: 'Montserrat',
    label: 'Montserrat',
    category: 'Display',
    cssStack: "'Montserrat', -apple-system, BlinkMacSystemFont, sans-serif",
    googleSpec: 'Montserrat:wght@400;500;600;700;800',
  },
  {
    id: 'Oswald',
    label: 'Oswald',
    category: 'Display',
    cssStack: "'Oswald', -apple-system, BlinkMacSystemFont, sans-serif",
    googleSpec: 'Oswald:wght@400;500;600;700',
  },
  {
    id: 'Bebas Neue',
    label: 'Bebas Neue',
    category: 'Display',
    cssStack: "'Bebas Neue', -apple-system, BlinkMacSystemFont, sans-serif",
    googleSpec: 'Bebas+Neue',
  },
  {
    id: 'Anton',
    label: 'Anton',
    category: 'Display',
    cssStack: "'Anton', -apple-system, BlinkMacSystemFont, sans-serif",
    googleSpec: 'Anton',
  },
  {
    id: 'Syne',
    label: 'Syne',
    category: 'Display',
    cssStack: "'Syne', -apple-system, BlinkMacSystemFont, sans-serif",
    googleSpec: 'Syne:wght@500;600;700;800',
  },
  {
    id: 'Righteous',
    label: 'Righteous',
    category: 'Display',
    cssStack: "'Righteous', cursive",
    googleSpec: 'Righteous',
  },
  {
    id: 'Fredoka',
    label: 'Fredoka',
    category: 'Display',
    cssStack: "'Fredoka', -apple-system, BlinkMacSystemFont, sans-serif",
    googleSpec: 'Fredoka:wght@400;500;600;700',
  },
  {
    id: 'Archivo Black',
    label: 'Archivo Black',
    category: 'Display',
    cssStack: "'Archivo Black', -apple-system, BlinkMacSystemFont, sans-serif",
    googleSpec: 'Archivo+Black',
  },

  // ===== SERIF & ELEGAN =====
  {
    id: 'Playfair Display',
    label: 'Playfair Display',
    category: 'Serif',
    cssStack: "'Playfair Display', Georgia, serif",
    googleSpec: 'Playfair+Display:wght@400;600;700;800',
  },
  {
    id: 'Fraunces',
    label: 'Fraunces',
    category: 'Serif',
    cssStack: "'Fraunces', Georgia, serif",
    googleSpec: 'Fraunces:wght@400;600;700;800',
  },
  {
    id: 'Cormorant Garamond',
    label: 'Cormorant Garamond',
    category: 'Serif',
    cssStack: "'Cormorant Garamond', Georgia, serif",
    googleSpec: 'Cormorant+Garamond:wght@400;600;700',
  },
  {
    id: 'Lora',
    label: 'Lora',
    category: 'Serif',
    cssStack: "'Lora', Georgia, serif",
    googleSpec: 'Lora:wght@400;500;600;700',
  },
  {
    id: 'Merriweather',
    label: 'Merriweather',
    category: 'Serif',
    cssStack: "'Merriweather', Georgia, serif",
    googleSpec: 'Merriweather:wght@400;700;900',
  },
  {
    id: 'DM Serif Display',
    label: 'DM Serif Display',
    category: 'Serif',
    cssStack: "'DM Serif Display', Georgia, serif",
    googleSpec: 'DM+Serif+Display',
  },
  {
    id: 'Cinzel',
    label: 'Cinzel',
    category: 'Serif',
    cssStack: "'Cinzel', Georgia, serif",
    googleSpec: 'Cinzel:wght@400;600;700',
  },
  {
    id: 'Libre Baskerville',
    label: 'Libre Baskerville',
    category: 'Serif',
    cssStack: "'Libre Baskerville', Georgia, serif",
    googleSpec: 'Libre+Baskerville:wght@400;700',
  },

  // ===== SCRIPT & TULISAN TANGAN =====
  {
    id: 'Pacifico',
    label: 'Pacifico',
    category: 'Script',
    cssStack: "'Pacifico', cursive",
    googleSpec: 'Pacifico',
  },
  {
    id: 'Caveat',
    label: 'Caveat',
    category: 'Script',
    cssStack: "'Caveat', cursive",
    googleSpec: 'Caveat:wght@500;700',
  },
  {
    id: 'Dancing Script',
    label: 'Dancing Script',
    category: 'Script',
    cssStack: "'Dancing Script', cursive",
    googleSpec: 'Dancing+Script:wght@500;600;700',
  },
  {
    id: 'Great Vibes',
    label: 'Great Vibes',
    category: 'Script',
    cssStack: "'Great Vibes', cursive",
    googleSpec: 'Great+Vibes',
  },
  {
    id: 'Satisfy',
    label: 'Satisfy',
    category: 'Script',
    cssStack: "'Satisfy', cursive",
    googleSpec: 'Satisfy',
  },
  {
    id: 'Sacramento',
    label: 'Sacramento',
    category: 'Script',
    cssStack: "'Sacramento', cursive",
    googleSpec: 'Sacramento',
  },

  // ===== MONO & TECH =====
  {
    id: 'JetBrains Mono',
    label: 'JetBrains Mono',
    category: 'Mono',
    cssStack: "'JetBrains Mono', monospace",
    googleSpec: 'JetBrains+Mono:wght@400;500;700',
  },
  {
    id: 'Space Mono',
    label: 'Space Mono',
    category: 'Mono',
    cssStack: "'Space Mono', monospace",
    googleSpec: 'Space+Mono:wght@400;700',
  },
  {
    id: 'Fira Code',
    label: 'Fira Code',
    category: 'Mono',
    cssStack: "'Fira Code', monospace",
    googleSpec: 'Fira+Code:wght@400;500;700',
  },
  {
    id: 'IBM Plex Mono',
    label: 'IBM Plex Mono',
    category: 'Mono',
    cssStack: "'IBM Plex Mono', monospace",
    googleSpec: 'IBM+Plex+Mono:wght@400;500;600;700',
  },
];

const FONT_MAP = new Map<string, FontOption>(
  FONT_OPTIONS.map((opt) => [opt.id.toLowerCase(), opt])
);

const loadedDynamicFonts = new Set<string>();

export function ensureGoogleFontLoaded(fontId?: string | null): void {
  if (typeof document === 'undefined' || !fontId) return;
  const opt = FONT_MAP.get(fontId.trim().toLowerCase());
  if (!opt || loadedDynamicFonts.has(opt.id)) return;
  loadedDynamicFonts.add(opt.id);
  const existing = document.querySelector(`link[data-idea-font="${opt.id}"]`);
  if (existing) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.setAttribute('data-idea-font', opt.id);
  link.href = `https://fonts.googleapis.com/css2?family=${opt.googleSpec}&display=swap`;
  document.head.appendChild(link);
}

export function sanitizeFontFamily(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed || trimmed === 'inherit' || trimmed === 'default') return undefined;
  const found = FONT_MAP.get(trimmed);
  return found ? found.id : undefined;
}

export function resolveCssFontFamily(raw?: string | null): string | undefined {
  const safe = sanitizeFontFamily(raw);
  if (!safe) return undefined;
  return FONT_MAP.get(safe.toLowerCase())?.cssStack;
}

export function getFontOption(raw?: string | null): FontOption {
  const safe = sanitizeFontFamily(raw);
  if (safe) {
    const found = FONT_MAP.get(safe.toLowerCase());
    if (found) return found;
  }
  return FONT_OPTIONS[0];
}

export function collectProjectFontIds(project: BuilderProject): string[] {
  const set = new Set<string>(['Plus Jakarta Sans']);
  const themeFont = sanitizeFontFamily(project.theme?.fontFamily);
  if (themeFont) set.add(themeFont);

  const scan = (blocks: BuilderBlock[]) => {
    for (const blk of blocks) {
      const f1 = sanitizeFontFamily(blk.style?.fontFamily);
      if (f1) set.add(f1);
      if (
        blk.content?.heroCoverTitleEnabled !== false &&
        blk.content?.heroCoverFontFamily !== '__none__'
      ) {
        const f2 = sanitizeFontFamily(blk.content?.heroCoverFontFamily);
        if (f2) set.add(f2);
      }
      if (Array.isArray(blk.children)) scan(blk.children);
      if (Array.isArray(blk.content?.topSlotBlocks)) scan(blk.content.topSlotBlocks);
      if (Array.isArray(blk.content?.actionSheetBlocks)) scan(blk.content.actionSheetBlocks);
      if (Array.isArray(blk.content?.cardFooterBlocks)) scan(blk.content.cardFooterBlocks);
      const contentRec = blk.content as Record<string, unknown> | undefined;
      if (contentRec) {
        for (const key of MULTI_ITEM_CONTENT_KEYS) {
          const arr = contentRec[key];
          if (!Array.isArray(arr)) continue;
          for (const item of arr as Array<{ extraBlocks?: BuilderBlock[] }>) {
            if (Array.isArray(item?.extraBlocks) && item.extraBlocks.length > 0) {
              scan(item.extraBlocks);
            }
          }
        }
      }
    }
  };
  if (Array.isArray(project.blocks)) scan(project.blocks);
  if (Array.isArray(project.pages)) {
    for (const pg of project.pages) {
      if (Array.isArray(pg.blocks)) scan(pg.blocks);
    }
  }
  if (Array.isArray(project.bottomNavbar?.items)) {
    for (const item of project.bottomNavbar.items) {
      if (Array.isArray(item.children)) scan(item.children);
    }
  }
  return Array.from(set);
}

export function buildGoogleFontsHref(fontIds?: string[]): string {
  const targetIds =
    fontIds && fontIds.length > 0 ? fontIds : FONT_OPTIONS.map((f) => f.id);
  const specs: string[] = [];
  for (const id of targetIds) {
    const opt = FONT_MAP.get(id.toLowerCase());
    if (opt && !specs.includes(opt.googleSpec)) {
      specs.push(opt.googleSpec);
    }
  }
  if (specs.length === 0) {
    specs.push('Plus+Jakarta+Sans:wght@400;600;700');
  }
  return `https://fonts.googleapis.com/css2?${specs.map((s) => `family=${s}`).join('&')}&display=swap`;
}
