/**
 * Universal Default Image Fallback (PNG-transparent vs Non-PNG opaque)
 * Automatically replaces missing or broken <img> elements across Editor, Flow,
 * Pusat Pesanan, Preview Simulasi, Live pages, and standalone HTML exports.
 */

// Center Polaroid mountain + sun artwork matching user's reference image.
// Keeps sky-blue scene (#7AB5D6), golden sun (#F5D183), smooth slate-navy twin peaks (#515B71),
// and crisp white rounded polaroid frame with soft shadow.
const CENTER_POLAROID_ART =
  '<defs>' +
  '<filter id="pShadow" x="-15%" y="-12%" width="130%" height="132%">' +
  '<feDropShadow dx="0" dy="5" stdDeviation="5" flood-color="#1E1B18" flood-opacity="0.28"/>' +
  '</filter>' +
  '</defs>' +
  '<g filter="url(#pShadow)">' +
  '<rect x="24" y="16" width="252" height="258" rx="16" fill="#FFFFFF"/>' +
  '</g>' +
  '<rect x="44" y="38" width="212" height="192" fill="#7AB5D6"/>' +
  '<circle cx="204" cy="74" r="21" fill="#F5D183"/>' +
  '<path d="M44 230 C54 214 64 192 78 168 C94 140 105 114 121 114 C138 114 148 138 160 160 C166 171 171 179 177 179 C185 179 198 162 210 152 C218 146 225 148 232 162 C241 180 249 208 256 230 Z" fill="#515B71"/>';

// 1) Non-PNG / Photo mode: full warm caramel-orange background (#DA9658) + center Polaroid card.
const OPAQUE_FALLBACK_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 290" preserveAspectRatio="xMidYMid slice">' +
  '<rect width="300" height="290" fill="#DA9658"/>' +
  CENTER_POLAROID_ART +
  '</svg>';

// 2) PNG / Transparent mode: outer orange background removed (100% transparent), keeping ONLY the center Polaroid card.
const PNG_FALLBACK_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 290" preserveAspectRatio="xMidYMid meet">' +
  CENTER_POLAROID_ART +
  '</svg>';

export const DEFAULT_IMAGE_FALLBACK_OPAQUE_URI = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(
  OPAQUE_FALLBACK_SVG
)}`;

export const DEFAULT_IMAGE_FALLBACK_PNG_URI = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(
  PNG_FALLBACK_SVG
)}`;

const PNG_URL_PATTERN =
  /(?:\.(?:png|svg|gif)(?:$|[?#])|^data:image\/(?:png|svg\+xml|gif)|[?&](?:fm|format|ext)=png(?:$|&))/i;
const OPAQUE_URL_PATTERN = /(?:\.(?:jpe?g|jfif|bmp)(?:$|[?#])|^data:image\/jpe?g)/i;

/**
 * Determines whether a missing/broken image should use the transparent PNG fallback
 * or the framed opaque fallback, based on URL/extension and optional DOM element context.
 */
export function isPngLikeImage(src?: string | null, imgEl?: HTMLImageElement | null): boolean {
  if (imgEl) {
    const explicitMode = (
      imgEl.getAttribute('data-fallback-mode') ||
      imgEl.closest('[data-fallback-mode]')?.getAttribute('data-fallback-mode') ||
      ''
    )
      .trim()
      .toLowerCase();
    if (explicitMode === 'png' || explicitMode === 'transparent') return true;
    if (explicitMode === 'opaque' || explicitMode === 'photo') return false;

    if (
      imgEl.getAttribute('data-png-mode') === 'true' ||
      Boolean(imgEl.closest('.lynk-png-float-wrap, [data-png-mode="true"], [data-popout-product="true"]'))
    ) {
      return true;
    }
  }

  const raw = (src || '').trim();
  if (raw) {
    if (PNG_URL_PATTERN.test(raw)) return true;
    if (OPAQUE_URL_PATTERN.test(raw)) return false;
  }

  if (imgEl) {
    const cls = typeof imgEl.className === 'string' ? imgEl.className : '';
    const inlineFit = (imgEl.style?.objectFit || '').toLowerCase();
    const inlineFilter = (imgEl.style?.filter || '').toLowerCase();
    if (
      inlineFit === 'contain' ||
      /\bobject-contain\b/.test(cls) ||
      /\blynk-png-float-img\b/.test(cls) ||
      /\bdrop-shadow/.test(cls) ||
      inlineFilter.includes('drop-shadow(')
    ) {
      return true;
    }
    if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
      try {
        const cs = window.getComputedStyle(imgEl);
        if (cs.objectFit === 'contain' || (cs.filter && cs.filter.includes('drop-shadow('))) {
          return true;
        }
      } catch {
        // Ignore detached element style errors
      }
    }
  }

  return false;
}

export function getDefaultImageFallbackUri(
  src?: string | null,
  forcePng?: boolean,
  imgEl?: HTMLImageElement | null
): string {
  const usePng = typeof forcePng === 'boolean' ? forcePng : isPngLikeImage(src, imgEl);
  return usePng ? DEFAULT_IMAGE_FALLBACK_PNG_URI : DEFAULT_IMAGE_FALLBACK_OPAQUE_URI;
}

export function applyDefaultImageFallback(imgEl: HTMLImageElement): boolean {
  if (!imgEl || imgEl.getAttribute('data-skip-image-fallback') === 'true') {
    return false;
  }
  const currentAttr = imgEl.getAttribute('src') || '';
  if (
    currentAttr === DEFAULT_IMAGE_FALLBACK_OPAQUE_URI ||
    currentAttr === DEFAULT_IMAGE_FALLBACK_PNG_URI ||
    imgEl.dataset.ideaFallbackApplied === '1'
  ) {
    return false;
  }

  const originalSrc = imgEl.dataset.ideaOrigSrc || currentAttr || imgEl.currentSrc || '';
  imgEl.dataset.ideaOrigSrc = originalSrc;

  const isPng = isPngLikeImage(originalSrc, imgEl);
  const fallbackUri = isPng ? DEFAULT_IMAGE_FALLBACK_PNG_URI : DEFAULT_IMAGE_FALLBACK_OPAQUE_URI;

  imgEl.dataset.ideaFallbackApplied = '1';
  imgEl.dataset.ideaFallbackKind = isPng ? 'png' : 'opaque';
  if (isPng && !imgEl.style.objectFit) {
    imgEl.style.objectFit = 'contain';
  }
  imgEl.src = fallbackUri;
  return true;
}

let globalFallbackInstalled = false;

/**
 * Installs a single capture-phase listener on window that catches every broken <img>
 * across Editor, Flow, Pusat Pesanan, Preview Simulasi, and Live pages, swapping it
 * to the adaptive PNG (transparent) or non-PNG (framed) default image.
 */
export function installGlobalImageFallback(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined' || globalFallbackInstalled) {
    return;
  }
  globalFallbackInstalled = true;

  window.addEventListener(
    'error',
    (event) => {
      const target = event.target;
      if (!(target instanceof HTMLImageElement)) return;
      if (target.getAttribute('data-skip-image-fallback') === 'true') return;
      if (applyDefaultImageFallback(target)) {
        // Prevent legacy React onError handlers from unmounting the clean fallback image
        event.stopImmediatePropagation();
      }
    },
    true
  );

  // Repair any already-broken images in the DOM
  const scanBroken = (root: ParentNode) => {
    const imgs = root.querySelectorAll('img');
    imgs.forEach((img) => {
      if (img.getAttribute('data-skip-image-fallback') === 'true') return;
      if (img.complete && img.naturalWidth === 0 && (img.getAttribute('src') || '').trim() !== '') {
        applyDefaultImageFallback(img);
      }
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => scanBroken(document), { once: true });
  } else {
    scanBroken(document);
  }

  // If React or user updates an <img> src later to a new URL, clear the fallback guard
  if (typeof MutationObserver !== 'undefined') {
    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === 'attributes' && m.attributeName === 'src' && m.target instanceof HTMLImageElement) {
          const img = m.target;
          const nextSrc = img.getAttribute('src') || '';
          if (
            nextSrc !== DEFAULT_IMAGE_FALLBACK_OPAQUE_URI &&
            nextSrc !== DEFAULT_IMAGE_FALLBACK_PNG_URI
          ) {
            delete img.dataset.ideaFallbackApplied;
            delete img.dataset.ideaFallbackKind;
            img.dataset.ideaOrigSrc = nextSrc;
          }
        }
      }
    });
    observer.observe(document.documentElement, {
      subtree: true,
      attributes: true,
      attributeFilter: ['src'],
    });
  }
}

/**
 * Generates self-contained vanilla JS for standalone exported HTML pages so broken images
 * automatically display the same adaptive PNG (transparent) vs non-PNG (framed) default image.
 */
export function buildExportImageFallbackScript(): string {
  const opaqueLiteral = JSON.stringify(DEFAULT_IMAGE_FALLBACK_OPAQUE_URI);
  const pngLiteral = JSON.stringify(DEFAULT_IMAGE_FALLBACK_PNG_URI);
  return `(function initIdeaImageFallback(){
  var OPAQUE_URI = ${opaqueLiteral};
  var PNG_URI = ${pngLiteral};
  var PNG_RE = /(?:\\.(?:png|svg|gif)(?:$|[?#])|^data:image\\/(?:png|svg\\+xml|gif)|[?&](?:fm|format|ext)=png(?:$|&))/i;
  var OPAQUE_RE = /(?:\\.(?:jpe?g|jfif|bmp)(?:$|[?#])|^data:image\\/jpe?g)/i;
  function isPngImg(src, el) {
    if (el) {
      var mode = (el.getAttribute('data-fallback-mode') || '').toLowerCase();
      if (mode === 'png' || mode === 'transparent') return true;
      if (mode === 'opaque' || mode === 'photo') return false;
      if (el.getAttribute('data-png-mode') === 'true' || (el.closest && el.closest('.lynk-png-float-wrap, [data-png-mode="true"], [data-popout-product="true"]'))) return true;
    }
    var raw = String(src || '').trim();
    if (raw) {
      if (PNG_RE.test(raw)) return true;
      if (OPAQUE_RE.test(raw)) return false;
    }
    if (el) {
      var cls = typeof el.className === 'string' ? el.className : '';
      var fit = (el.style && el.style.objectFit || '').toLowerCase();
      var flt = (el.style && el.style.filter || '').toLowerCase();
      if (fit === 'contain' || /\\bobject-contain\\b/.test(cls) || /\\blynk-png-float-img\\b/.test(cls) || /\\bdrop-shadow/.test(cls) || flt.indexOf('drop-shadow(') !== -1) return true;
      try {
        var cs = window.getComputedStyle && window.getComputedStyle(el);
        if (cs && (cs.objectFit === 'contain' || (cs.filter && cs.filter.indexOf('drop-shadow(') !== -1))) return true;
      } catch (e) {}
    }
    return false;
  }
  function applyFallback(el) {
    if (!el || el.tagName !== 'IMG') return;
    if (el.getAttribute('data-skip-image-fallback') === 'true') return;
    var cur = el.getAttribute('src') || '';
    if (cur === OPAQUE_URI || cur === PNG_URI || el.getAttribute('data-idea-fb') === '1') return;
    var orig = el.getAttribute('data-idea-orig-src') || cur || el.currentSrc || '';
    el.setAttribute('data-idea-orig-src', orig);
    var png = isPngImg(orig, el);
    el.setAttribute('data-idea-fb', '1');
    el.setAttribute('data-idea-fb-kind', png ? 'png' : 'opaque');
    if (png && !el.style.objectFit) el.style.objectFit = 'contain';
    el.src = png ? PNG_URI : OPAQUE_URI;
  }
  window.addEventListener('error', function (ev) {
    if (ev && ev.target && ev.target.tagName === 'IMG') applyFallback(ev.target);
  }, true);
  function scan() {
    var list = document.querySelectorAll('img');
    for (var i = 0; i < list.length; i++) {
      var im = list[i];
      if (im.complete && im.naturalWidth === 0 && (im.getAttribute('src') || '').trim() !== '') {
        applyFallback(im);
      }
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', scan, { once: true });
  } else {
    scan();
  }
})();`;
}
