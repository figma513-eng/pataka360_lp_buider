/**
 * Dynamic Mobile Browser Chrome Synchronizer (iOS Safari + Android Chrome)
 *
 * Syncs <meta name="theme-color">, Apple status bar style, html/body backgrounds,
 * and safe-area CSS custom properties (--chrome-top-bg / --chrome-bottom-bg)
 * to whatever top and bottom colors are active on the current view—including
 * sampling the dominant color of the top edge of a full-bleed hero photo.
 */

interface RgbColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

const photoTopColorCache = new Map<string, string | null>();

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

export function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (v: number) => clampByte(v).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function parseCssColor(raw: string | null | undefined): RgbColor | null {
  if (!raw || typeof raw !== 'string') return null;
  const s = raw.trim().toLowerCase();
  if (!s || s === 'transparent' || s === 'none' || s === 'initial' || s === 'inherit') {
    return null;
  }

  // Hex (#rgb, #rgba, #rrggbb, #rrggbbaa)
  const hexMatch = s.match(/^#([0-9a-f]{3,8})$/i);
  if (hexMatch) {
    const h = hexMatch[1];
    if (h.length === 3 || h.length === 4) {
      const r = parseInt(h[0] + h[0], 16);
      const g = parseInt(h[1] + h[1], 16);
      const b = parseInt(h[2] + h[2], 16);
      const a = h.length === 4 ? parseInt(h[3] + h[3], 16) / 255 : 1;
      return a > 0.05 ? { r, g, b, a } : null;
    }
    if (h.length === 6 || h.length === 8) {
      const r = parseInt(h.slice(0, 2), 16);
      const g = parseInt(h.slice(2, 4), 16);
      const b = parseInt(h.slice(4, 6), 16);
      const a = h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1;
      return a > 0.05 ? { r, g, b, a } : null;
    }
  }

  // rgb(...) / rgba(...)
  const rgbMatch = s.match(
    /rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)/i
  );
  if (rgbMatch) {
    const r = parseFloat(rgbMatch[1]);
    const g = parseFloat(rgbMatch[2]);
    const b = parseFloat(rgbMatch[3]);
    let a = 1;
    if (rgbMatch[4] !== undefined) {
      a = rgbMatch[4].endsWith('%') ? parseFloat(rgbMatch[4]) / 100 : parseFloat(rgbMatch[4]);
    }
    if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b) || !Number.isFinite(a)) {
      return null;
    }
    return a > 0.05 ? { r, g, b, a } : null;
  }

  return null;
}

function extractGradientEdgeColor(bgImage: string | null | undefined, edge: 'top' | 'bottom'): string | null {
  if (!bgImage || !bgImage.includes('gradient(')) return null;
  const matches = bgImage.match(/rgba?\([^)]+\)|#[0-9a-fA-F]{3,8}/g);
  if (!matches || matches.length === 0) return null;
  const candidate = edge === 'top' ? matches[0] : matches[matches.length - 1];
  const parsed = parseCssColor(candidate);
  return parsed ? rgbToHex(parsed.r, parsed.g, parsed.b) : null;
}

function extractBackgroundImageUrl(bgImage: string | null | undefined): string | null {
  if (!bgImage || bgImage === 'none') return null;
  const m = bgImage.match(/url\(\s*["']?([^"')]+)["']?\s*\)/i);
  if (!m || !m[1]) return null;
  const url = m[1].trim();
  if (!url || url.startsWith('data:image/svg')) return null;
  return url;
}

export function isDarkHexColor(hex: string): boolean {
  const rgb = parseCssColor(hex);
  if (!rgb) return false;
  const luminance = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
  return luminance < 0.52;
}

function isElementVisible(el: Element | null): el is HTMLElement {
  if (!(el instanceof HTMLElement)) return false;
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity || '1') <= 0.05) {
    return false;
  }
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

function resolveElementOpaqueColor(el: HTMLElement | null, edge: 'top' | 'bottom' = 'top'): string | null {
  let cur: HTMLElement | null = el;
  let depth = 0;
  while (cur && depth < 6) {
    const cs = window.getComputedStyle(cur);
    const parsedBg = parseCssColor(cs.backgroundColor);
    if (parsedBg && parsedBg.a >= 0.7) {
      return rgbToHex(parsedBg.r, parsedBg.g, parsedBg.b);
    }
    const gradColor = extractGradientEdgeColor(cs.backgroundImage, edge);
    if (gradColor) return gradColor;
    if (parsedBg && parsedBg.a > 0.15) {
      // Blend translucent navbar (e.g. bg-white/95) against white for clean status bar match
      const r = parsedBg.r * parsedBg.a + 255 * (1 - parsedBg.a);
      const g = parsedBg.g * parsedBg.a + 255 * (1 - parsedBg.a);
      const b = parsedBg.b * parsedBg.a + 255 * (1 - parsedBg.a);
      return rgbToHex(r, g, b);
    }
    cur = cur.parentElement;
    depth += 1;
  }
  return null;
}

/**
 * Resolves the topmost rendered background color directly from the first visible block's config
 * (e.g. dark brand_bar header, solid/gradient hero, full-bleed card) before/alongside DOM probing.
 */
export function resolveTopSurfaceHexFromBlockConfig(
  block: {
    type?: string;
    style?: {
      visibility?: string;
      backgroundMode?: string;
      backgroundColor?: string;
      gradientColor1?: string;
      fullBleed?: boolean;
    };
    content?: {
      heroVariant?: string;
      heroBarBg?: string;
      heroBarRole?: string;
    };
  } | null | undefined,
  topPadPx = 0
): string | null {
  if (!block || block.style?.visibility === 'hidden') return null;
  const s = block.style;
  const c = block.content;
  if (block.type === 'hero_profile' && c?.heroVariant === 'brand_bar' && c?.heroBarRole !== 'secondary') {
    if (s?.backgroundMode === 'gradient' && s.gradientColor1) {
      const parsed = parseCssColor(s.gradientColor1);
      if (parsed) return rgbToHex(parsed.r, parsed.g, parsed.b);
    }
    const barBg =
      c.heroBarBg ||
      (s?.backgroundColor && s.backgroundColor !== 'transparent' ? s.backgroundColor : '#000000');
    const parsed = parseCssColor(barBg);
    if (parsed) return rgbToHex(parsed.r, parsed.g, parsed.b);
  }
  if (topPadPx <= 10 || s?.fullBleed) {
    if (s?.backgroundMode === 'gradient' && s.gradientColor1) {
      const parsed = parseCssColor(s.gradientColor1);
      if (parsed) return rgbToHex(parsed.r, parsed.g, parsed.b);
    }
    if (s?.backgroundColor && s.backgroundColor !== 'transparent') {
      const parsed = parseCssColor(s.backgroundColor);
      if (parsed && parsed.a >= 0.65) return rgbToHex(parsed.r, parsed.g, parsed.b);
    }
  }
  return null;
}

/**
 * Deep breadth-first DOM scan inside a scroll container to find the topmost full-width
 * opaque background or gradient touching the top edge (handles deeply nested block wrappers).
 */
export function deepScanTopEdgeColor(
  container: HTMLElement | null,
  maxDepth = 7
): string | null {
  if (!container || typeof window === 'undefined') return null;
  const cRect = container.getBoundingClientRect();
  if (cRect.width <= 0 || cRect.height <= 0) return null;

  const queue: Array<{ el: HTMLElement; depth: number }> = [];
  const firstBlock = container.querySelector<HTMLElement>('[data-block-id]');
  if (firstBlock) {
    queue.push({ el: firstBlock, depth: 0 });
  } else {
    Array.from(container.children).forEach((child) => {
      if (child instanceof HTMLElement) queue.push({ el: child, depth: 0 });
    });
  }

  while (queue.length > 0) {
    const item = queue.shift();
    if (!item) break;
    const { el, depth } = item;
    if (!isElementVisible(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.top - cRect.top > 28 || r.bottom <= cRect.top + 4) continue;
    if (r.width >= cRect.width * 0.55) {
      const cs = window.getComputedStyle(el);
      const parsed = parseCssColor(cs.backgroundColor);
      if (parsed && parsed.a >= 0.7) {
        return rgbToHex(parsed.r, parsed.g, parsed.b);
      }
      const gradColor = extractGradientEdgeColor(cs.backgroundImage, 'top');
      if (gradColor) return gradColor;
    }
    if (depth < maxDepth) {
      for (let i = 0; i < el.children.length; i += 1) {
        const ch = el.children[i];
        if (ch instanceof HTMLElement) {
          queue.push({ el: ch, depth: depth + 1 });
        }
      }
    }
  }
  return null;
}

/**
 * Samples the dominant color from the top ~18% edge strip of a photo.
 * Uses a tiny 24x8 offscreen canvas so computation takes < 1ms.
 * Safely returns null if cross-origin restrictions prevent pixel readback.
 */
export async function sampleTopEdgePhotoColor(src: string): Promise<string | null> {
  if (!src || typeof document === 'undefined') return null;
  if (photoTopColorCache.has(src)) {
    return photoTopColorCache.get(src) ?? null;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';

    let settled = false;
    const finish = (val: string | null) => {
      if (settled) return;
      settled = true;
      photoTopColorCache.set(src, val);
      resolve(val);
    };

    const timer = window.setTimeout(() => finish(null), 2500);

    img.onload = () => {
      window.clearTimeout(timer);
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (!w || !h) {
          finish(null);
          return;
        }
        const canvas = document.createElement('canvas');
        const cw = 24;
        const ch = 8;
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          finish(null);
          return;
        }
        const cropH = Math.max(1, Math.round(h * 0.18));
        ctx.drawImage(img, 0, 0, w, cropH, 0, 0, cw, ch);
        const data = ctx.getImageData(0, 0, cw, ch).data;

        // Quantized color buckets (32-step per channel) to pick true dominant top-edge hue
        const buckets = new Map<string, { count: number; r: number; g: number; b: number }>();
        let sumR = 0;
        let sumG = 0;
        let sumB = 0;
        let validCount = 0;

        for (let i = 0; i < data.length; i += 4) {
          const alpha = data[i + 3];
          if (alpha < 140) continue;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          sumR += r;
          sumG += g;
          sumB += b;
          validCount += 1;

          const key = `${r >> 5},${g >> 5},${b >> 5}`;
          const prev = buckets.get(key);
          if (prev) {
            prev.count += 1;
            prev.r += r;
            prev.g += g;
            prev.b += b;
          } else {
            buckets.set(key, { count: 1, r, g, b });
          }
        }

        if (validCount === 0) {
          finish(null);
          return;
        }

        let topBucket: { count: number; r: number; g: number; b: number } | null = null;
        buckets.forEach((b) => {
          if (!topBucket || b.count > topBucket.count) topBucket = b;
        });

        if (topBucket && (topBucket as { count: number }).count >= validCount * 0.22) {
          const tb = topBucket as { count: number; r: number; g: number; b: number };
          finish(rgbToHex(tb.r / tb.count, tb.g / tb.count, tb.b / tb.count));
        } else {
          finish(rgbToHex(sumR / validCount, sumG / validCount, sumB / validCount));
        }
      } catch {
        // Cross-origin tainted canvas — fall back cleanly
        finish(null);
      }
    };

    img.onerror = () => {
      window.clearTimeout(timer);
      finish(null);
    };

    img.src = src;
  });
}

function upsertMetaTag(name: string, content: string): void {
  if (typeof document === 'undefined') return;
  let meta = document.querySelector(`meta[name="${name}"]`) as HTMLMetaElement | null;
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = name;
    document.head.appendChild(meta);
  }
  if (meta.getAttribute('content') !== content) {
    meta.setAttribute('content', content);
  }
}

export function applyBrowserChromeColors(topHex: string, bottomHex?: string): void {
  if (typeof document === 'undefined') return;
  const cleanTop = parseCssColor(topHex) ? topHex : '#FFFFFF';
  const cleanBottom = bottomHex && parseCssColor(bottomHex) ? bottomHex : cleanTop;
  const scheme = isDarkHexColor(cleanBottom) ? 'dark' : 'light';

  upsertMetaTag('theme-color', cleanTop);
  upsertMetaTag('color-scheme', scheme);
  upsertMetaTag(
    'apple-mobile-web-app-status-bar-style',
    isDarkHexColor(cleanTop) ? 'black-translucent' : 'default'
  );

  const root = document.documentElement;
  root.style.colorScheme = scheme;
  root.style.setProperty('--chrome-top-bg', cleanTop);
  root.style.setProperty('--chrome-bottom-bg', cleanBottom);
  root.style.backgroundColor = cleanTop;
  if (document.body) {
    document.body.style.backgroundColor = cleanBottom;
  }
}

export interface SyncChromeOptions {
  fallbackTop?: string;
  fallbackBottom?: string;
  sampleTopPhoto?: boolean;
}

let syncSequence = 0;

/**
 * Inspects the active visible page's top navbar / hero photo and bottom navbar / surface,
 * then updates mobile browser chrome (status bar + bottom bar + safe-area backgrounds).
 */
export function syncMobileBrowserChrome(options: SyncChromeOptions = {}): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const seq = ++syncSequence;
  const fallbackTop = options.fallbackTop || '#FFFFFF';
  const fallbackBottom = options.fallbackBottom || '#F0F5FA';

  const runDetection = () => {
    if (seq !== syncSequence) return;

    // 1. Detect topmost active chrome surface (explicit [data-chrome-top] -> visible <header>)
    let topColor: string | null = null;
    let topPhotoSrc: string | null = null;

    const explicitTops = Array.from(document.querySelectorAll('[data-chrome-top]')).filter(
      (el) => {
        if (!isElementVisible(el)) return false;
        const rect = el.getBoundingClientRect();
        return rect.top <= 48 && rect.bottom > 4;
      }
    ) as HTMLElement[];

    // Pick highest z-index / closest to top
    explicitTops.sort((a, b) => {
      const zA = parseInt(window.getComputedStyle(a).zIndex || '0', 10) || 0;
      const zB = parseInt(window.getComputedStyle(b).zIndex || '0', 10) || 0;
      if (zB !== zA) return zB - zA;
      return a.getBoundingClientRect().top - b.getBoundingClientRect().top;
    });

    if (explicitTops.length > 0) {
      topColor = resolveElementOpaqueColor(explicitTops[0], 'top');
    }

    if (!topColor) {
      const topHeaders = Array.from(document.querySelectorAll('header')).filter((el) => {
        if (!isElementVisible(el)) return false;
        const rect = el.getBoundingClientRect();
        return rect.top <= 40 && rect.height >= 36 && rect.height <= 120;
      }) as HTMLElement[];
      if (topHeaders.length > 0) {
        topColor = resolveElementOpaqueColor(topHeaders[0], 'top');
      }
    }

    // If requested and no solid navbar sits at top, check if a hero photo touches the top edge
    if (!topColor && options.sampleTopPhoto !== false) {
      const imgs = Array.from(document.querySelectorAll('img')).filter((img) => {
        if (!isElementVisible(img)) return false;
        const rect = img.getBoundingClientRect();
        return rect.top <= 24 && rect.width >= window.innerWidth * 0.6 && rect.height >= 80;
      });
      if (imgs.length > 0 && imgs[0].currentSrc) {
        topPhotoSrc = imgs[0].currentSrc;
      } else {
        const probeEl = document.elementFromPoint(Math.round(window.innerWidth / 2), 16) as HTMLElement | null;
        if (probeEl) {
          const bgImg = extractBackgroundImageUrl(window.getComputedStyle(probeEl).backgroundImage);
          if (bgImg) {
            topPhotoSrc = bgImg;
          } else {
            topColor = resolveElementOpaqueColor(probeEl, 'top');
          }
        }
      }
    }

    // 2. Detect bottommost active chrome surface (explicit [data-chrome-bottom] -> docked bottom nav)
    let bottomColor: string | null = null;
    const explicitBottoms = Array.from(document.querySelectorAll('[data-chrome-bottom]')).filter(
      (el) => {
        if (!isElementVisible(el)) return false;
        const rect = el.getBoundingClientRect();
        return rect.bottom >= window.innerHeight - 28 && rect.height >= 32;
      }
    ) as HTMLElement[];

    explicitBottoms.sort((a, b) => {
      const zA = parseInt(window.getComputedStyle(a).zIndex || '0', 10) || 0;
      const zB = parseInt(window.getComputedStyle(b).zIndex || '0', 10) || 0;
      if (zB !== zA) return zB - zA;
      return b.getBoundingClientRect().bottom - a.getBoundingClientRect().bottom;
    });

    if (explicitBottoms.length > 0) {
      bottomColor = resolveElementOpaqueColor(explicitBottoms[0], 'bottom');
    }

    const immediateTop = topColor || fallbackTop;
    const immediateBottom = bottomColor || fallbackBottom;
    applyBrowserChromeColors(immediateTop, immediateBottom);

    if (topPhotoSrc) {
      void sampleTopEdgePhotoColor(topPhotoSrc).then((sampledHex) => {
        if (seq !== syncSequence || !sampledHex) return;
        applyBrowserChromeColors(sampledHex, immediateBottom);
      });
    }
  };

  window.requestAnimationFrame(() => {
    runDetection();
  });
}
