import React, { useEffect, useMemo, useState } from 'react';
import { ExternalLink, LayoutGrid } from 'lucide-react';

export type PinterestEmbedKind = 'pin' | 'board' | 'user' | 'link';

export interface ParsedPinterestEmbed {
  kind: PinterestEmbedKind;
  normalizedUrl: string;
  pinId?: string;
  iframeSrc?: string;
  label: string;
}

const RESERVED_TOP_SEGMENTS = new Set([
  'pin',
  'search',
  'ideas',
  'today',
  'settings',
  'business',
  'about',
  'login',
  'logout',
  'password',
  'resource',
  'explore',
  'categories',
  'topics',
  'help',
  'shop',
  'watch',
]);

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Strictly validates and classifies an official Pinterest URL for safe embed rendering.
 * Never passes arbitrary/untrusted domains into an iframe or widget script.
 */
export function parseOfficialPinterestEmbed(rawUrl: string): ParsedPinterestEmbed | null {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  const isPinterestDomain = host === 'pinterest.com' || host.endsWith('.pinterest.com');
  const isPinShortDomain = host === 'pin.it';

  if (!isPinterestDomain && !isPinShortDomain) {
    return null;
  }

  if (isPinShortDomain) {
    return {
      kind: 'link',
      normalizedUrl: parsed.toString(),
      label: 'Tautan singkat pin.it',
    };
  }

  const cleanPath = parsed.pathname.replace(/\/+$/, '');

  // 1. Official Single Pin: https://www.pinterest.com/pin/<numericId>/
  const pinMatch = cleanPath.match(/^\/pin\/(\d{6,25})(?:\/|$)/);
  if (pinMatch) {
    const pinId = pinMatch[1];
    return {
      kind: 'pin',
      pinId,
      normalizedUrl: `https://www.pinterest.com/pin/${pinId}/`,
      iframeSrc: `https://assets.pinterest.com/ext/embed.html?id=${encodeURIComponent(pinId)}`,
      label: `Pin #${pinId}`,
    };
  }

  // 2. Official Board: https://www.pinterest.com/<username>/<board-slug>/
  const segments = cleanPath.split('/').filter(Boolean);
  if (
    segments.length === 2 &&
    !RESERVED_TOP_SEGMENTS.has(segments[0].toLowerCase()) &&
    /^[a-zA-Z0-9._-]{1,64}$/.test(segments[0]) &&
    /^[a-zA-Z0-9._%-]{1,120}$/.test(segments[1])
  ) {
    return {
      kind: 'board',
      normalizedUrl: `https://www.pinterest.com/${segments[0]}/${segments[1]}/`,
      label: `Board ${segments[0]}/${segments[1]}`,
    };
  }

  // 3. Official Profile: https://www.pinterest.com/<username>/
  if (
    segments.length === 1 &&
    !RESERVED_TOP_SEGMENTS.has(segments[0].toLowerCase()) &&
    /^[a-zA-Z0-9._-]{1,64}$/.test(segments[0])
  ) {
    return {
      kind: 'user',
      normalizedUrl: `https://www.pinterest.com/${segments[0]}/`,
      label: `Profil @${segments[0]}`,
    };
  }

  return {
    kind: 'link',
    normalizedUrl: parsed.toString(),
    label: 'Halaman Pinterest',
  };
}

/**
 * Builds an isolated HTML document for Pinterest's official embedBoard / embedUser widget.
 * Running pinit.js strictly inside a sandboxed iframe prevents any third-party script error
 * ("Script error.") from leaking into the host IDEA Design React application.
 */
function buildIsolatedBoardWidgetHtml(
  kind: 'board' | 'user',
  normalizedUrl: string,
  title: string,
  boardWidth: number,
  scaleHeight: number,
  scaleWidth: number
): string {
  const safeUrl = escapeHtmlAttr(normalizedUrl);
  const safeTitle = escapeHtmlAttr(title);
  const pinDo = kind === 'board' ? 'embedBoard' : 'embedUser';

  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="referrer" content="no-referrer" />
  <style>
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: #f8fafc;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      display: flex;
      justify-content: center;
      align-items: flex-start;
      min-height: 100%;
    }
    .wrap {
      padding: 10px;
      width: 100%;
      display: flex;
      justify-content: center;
    }
    .fallback-link {
      display: inline-block;
      padding: 10px 14px;
      border-radius: 10px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #0f766e;
      font-size: 12px;
      font-weight: 600;
      text-decoration: none;
    }
  </style>
  <script>
    window.onerror = function() { return true; };
    window.addEventListener('unhandledrejection', function(e) { e.preventDefault(); });
  </script>
</head>
<body>
  <div class="wrap">
    <a
      class="fallback-link"
      data-pin-do="${pinDo}"
      data-pin-board-width="${boardWidth}"
      data-pin-scale-height="${scaleHeight}"
      data-pin-scale-width="${scaleWidth}"
      href="${safeUrl}"
      target="_blank"
      rel="noopener noreferrer"
    >${safeTitle}</a>
  </div>
  <script async defer src="https://assets.pinterest.com/js/pinit.js"></script>
</body>
</html>`;
}

interface PinterestEmbedCardProps {
  url: string;
  title?: string;
  compact?: boolean;
  boardHeight?: number;
}

/**
 * Renders official Pinterest Pin iframe (`assets.pinterest.com/ext/embed.html`)
 * or isolated sandboxed Board / Profile widget (`pinit.js` inside sandboxed iframe)
 * with clean fallback link and zero script injection into the host React document.
 */
export const PinterestEmbedCard: React.FC<PinterestEmbedCardProps> = ({
  url,
  title,
  compact = false,
  boardHeight = 320,
}) => {
  const parsed = useMemo(() => parseOfficialPinterestEmbed(url), [url]);
  const [iframeLoaded, setIframeLoaded] = useState(false);

  const boardSrcDoc = useMemo(() => {
    if (!parsed || (parsed.kind !== 'board' && parsed.kind !== 'user')) return '';
    return buildIsolatedBoardWidgetHtml(
      parsed.kind,
      parsed.normalizedUrl,
      title || parsed.label,
      compact ? 320 : 540,
      compact ? 240 : boardHeight,
      compact ? 85 : 110
    );
  }, [parsed, title, compact, boardHeight]);

  useEffect(() => {
    setIframeLoaded(false);
  }, [parsed?.iframeSrc, boardSrcDoc]);

  if (!parsed) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-center text-[11px] text-slate-500">
        Tautan bukan domain resmi Pinterest. Gunakan tautan{' '}
        <span className="font-mono text-slate-700">pinterest.com/pin/...</span> atau{' '}
        <span className="font-mono text-slate-700">pinterest.com/user/board/</span>.
      </div>
    );
  }

  // 1. Official Single Pin Iframe Embed
  if (parsed.kind === 'pin' && parsed.iframeSrc) {
    const heightPx = compact ? 340 : 420;
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 overflow-hidden">
        <div
          className="relative w-full flex items-center justify-center bg-white"
          style={{ minHeight: heightPx }}
        >
          {!iframeLoaded && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-[11px] text-slate-500 bg-slate-50/90 pointer-events-none">
              <span>Memuat pratinjau resmi Pinterest…</span>
            </div>
          )}
          <iframe
            src={parsed.iframeSrc}
            title={title || parsed.label}
            width="100%"
            height={heightPx}
            frameBorder={0}
            scrolling="no"
            loading="lazy"
            referrerPolicy="no-referrer"
            sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
            onLoad={() => setIframeLoaded(true)}
            className="w-full max-w-[345px] mx-auto block bg-white"
          />
        </div>
        <div className="px-3 py-2 border-t border-slate-200 bg-white flex items-center justify-between gap-2 text-[11px] text-slate-500">
          <span className="truncate font-mono">{parsed.label}</span>
          <a
            href={parsed.normalizedUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-teal-700 hover:underline whitespace-nowrap shrink-0"
          >
            <span>Buka di Pinterest</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>
    );
  }

  // 2. Official Board / Profile Widget Embed (strictly sandboxed iframe, zero host script injection)
  if ((parsed.kind === 'board' || parsed.kind === 'user') && boardSrcDoc) {
    const frameHeight = (compact ? 240 : boardHeight) + 90;
    return (
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="relative bg-slate-50/70" style={{ minHeight: frameHeight }}>
          {!iframeLoaded && (
            <div className="absolute inset-0 flex items-center justify-center text-[11px] text-slate-500 bg-slate-50/90 pointer-events-none">
              Memuat galeri embed resmi Pinterest…
            </div>
          )}
          <iframe
            srcDoc={boardSrcDoc}
            title={title || parsed.label}
            width="100%"
            height={frameHeight}
            frameBorder={0}
            loading="lazy"
            referrerPolicy="no-referrer"
            sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
            onLoad={() => setIframeLoaded(true)}
            className="w-full block bg-slate-50"
          />
        </div>
        <div className="px-3 py-2 border-t border-slate-200 bg-white flex items-center justify-between gap-2 text-[11px] text-slate-500">
          <span className="truncate">
            {parsed.kind === 'board' ? 'Board Resmi' : 'Profil Resmi'} · {parsed.label}
          </span>
          <a
            href={parsed.normalizedUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-teal-700 hover:underline whitespace-nowrap shrink-0"
          >
            <span>Buka di Pinterest</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>
    );
  }

  // 3. Official short link (pin.it) or search/ideas page
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-start gap-2.5 min-w-0">
        <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0 text-slate-600">
          <LayoutGrid className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div className="text-xs font-semibold text-slate-900 truncate">
            {title || parsed.label}
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
            Untuk pratinjau visual langsung di dalam aplikasi, gunakan tautan penuh Pin (
            <span className="font-mono">pinterest.com/pin/...</span>) atau Board (
            <span className="font-mono">pinterest.com/user/board/</span>).
          </p>
        </div>
      </div>
      <a
        href={parsed.normalizedUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 text-white text-[11px] font-semibold hover:bg-slate-800 whitespace-nowrap shrink-0"
      >
        <span>Buka di Pinterest</span>
        <ExternalLink className="w-3 h-3" />
      </a>
    </div>
  );
};
