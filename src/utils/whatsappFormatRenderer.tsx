import React from 'react';

export interface WhatsappMessageMetrics {
  charCount: number;
  lineCount: number;
  encodedLength: number;
  status: 'aman' | 'panjang' | 'berisiko';
  statusLabel: string;
}

/**
 * Computes message character count and URL-encoded length safety status for wa.me links.
 * Many mobile browsers / WhatsApp clients truncate wa.me?text=... URLs beyond ~3,500-4,000 encoded chars.
 */
export function analyzeWhatsappMessageMetrics(message: string): WhatsappMessageMetrics {
  const normalized = message || '';
  const charCount = normalized.length;
  const lineCount = normalized ? normalized.split('\n').length : 0;
  const encodedLength = encodeURIComponent(normalized).length;

  if (encodedLength > 3600 || charCount > 2400) {
    return {
      charCount,
      lineCount,
      encodedLength,
      status: 'berisiko',
      statusLabel: 'Terlalu panjang (rawan terpotong di HP)',
    };
  }
  if (encodedLength > 2200 || charCount > 1400) {
    return {
      charCount,
      lineCount,
      encodedLength,
      status: 'panjang',
      statusLabel: 'Cukup panjang — pertimbangkan ringkas',
    };
  }
  return {
    charCount,
    lineCount,
    encodedLength,
    status: 'aman',
    statusLabel: 'Panjang aman untuk WhatsApp',
  };
}

export function formatCurrentWaTime(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

/**
 * Parses a single line of WhatsApp text into safe React nodes supporting:
 * `inline mono`, *bold*, _italic_, ~strikethrough~
 */
function renderWhatsappInline(line: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  // Match inline tokens in order of priority:
  // 1. ```mono``` on same line
  // 2. `inline mono`
  // 3. *bold* (non-space boundaries)
  // 4. _italic_
  // 5. ~strike~
  const tokenRegex =
    /(```[^`]+```|`[^`\n]+`|\*(?=\S)(?:[^*\n]*\S)\*|_(?=\S)(?:[^_\n]*\S)_|~(?=\S)(?:[^~\n]*\S)~)/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let tokenIdx = 0;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(line.slice(lastIndex, match.index));
    }
    const raw = match[0];
    const key = `${keyPrefix}-${tokenIdx++}`;

    if (raw.startsWith('```') && raw.endsWith('```') && raw.length > 6) {
      nodes.push(
        <code
          key={key}
          className="font-mono text-[0.92em] bg-black/[0.06] px-1 py-0.5 rounded-[3px]"
        >
          {raw.slice(3, -3)}
        </code>
      );
    } else if (raw.startsWith('`') && raw.endsWith('`') && raw.length > 2) {
      nodes.push(
        <code
          key={key}
          className="font-mono text-[0.92em] bg-black/[0.06] px-1 py-0.5 rounded-[3px]"
        >
          {raw.slice(1, -1)}
        </code>
      );
    } else if (raw.startsWith('*') && raw.endsWith('*') && raw.length > 2) {
      nodes.push(
        <strong key={key} className="font-bold text-[#0F172A]">
          {renderWhatsappInline(raw.slice(1, -1), `${key}-b`)}
        </strong>
      );
    } else if (raw.startsWith('_') && raw.endsWith('_') && raw.length > 2) {
      nodes.push(
        <em key={key} className="italic">
          {renderWhatsappInline(raw.slice(1, -1), `${key}-i`)}
        </em>
      );
    } else if (raw.startsWith('~') && raw.endsWith('~') && raw.length > 2) {
      nodes.push(
        <del key={key} className="line-through opacity-80">
          {renderWhatsappInline(raw.slice(1, -1), `${key}-s`)}
        </del>
      );
    } else {
      nodes.push(raw);
    }

    lastIndex = match.index + raw.length;
  }

  if (lastIndex < line.length) {
    nodes.push(line.slice(lastIndex));
  }

  return nodes;
}

/**
 * Renders WhatsApp-formatted text safely as React elements (no raw HTML injection).
 * Supports multiline ```monospace``` blocks, *bold*, _italic_, ~strikethrough~, and `mono`.
 */
export function renderWhatsappFormattedText(text: string): React.ReactNode {
  if (!text) return null;

  // Split around multiline ```...``` fenced blocks first
  const segments = text.split(/(```[\s\S]*?```)/g);

  return segments.map((seg, sIdx) => {
    if (seg.startsWith('```') && seg.endsWith('```') && seg.length > 6 && seg.includes('\n')) {
      const inner = seg.slice(3, -3).replace(/^\n|\n$/g, '');
      return (
        <pre
          key={`pre-${sIdx}`}
          className="my-1 px-2 py-1.5 rounded bg-black/[0.05] font-mono text-[0.92em] leading-relaxed whitespace-pre-wrap break-words"
        >
          {inner}
        </pre>
      );
    }

    const lines = seg.split('\n');
    return (
      <React.Fragment key={`seg-${sIdx}`}>
        {lines.map((line, lIdx) => (
          <React.Fragment key={`ln-${sIdx}-${lIdx}`}>
            {lIdx > 0 && '\n'}
            {renderWhatsappInline(line, `${sIdx}-${lIdx}`)}
          </React.Fragment>
        ))}
      </React.Fragment>
    );
  });
}
