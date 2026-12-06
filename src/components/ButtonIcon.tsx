import React from 'react';
import { ButtonIconId, ButtonIconStyle } from '../types/builder';
import { BUTTON_ICONS_MAP, sanitizeIconUrl } from '../utils/buttonIcons';

export function ButtonGlyph({
  icon,
  iconUrl,
  variant = 'outline',
  className = 'w-4 h-4 shrink-0',
  strokeWidth = 2,
  style,
}: {
  icon: ButtonIconId;
  iconUrl?: string;
  variant?: ButtonIconStyle;
  className?: string;
  strokeWidth?: number;
  style?: React.CSSProperties;
}) {
  const safeUrl = sanitizeIconUrl(iconUrl);
  if (safeUrl) {
    return (
      <img
        src={safeUrl}
        alt=""
        referrerPolicy="no-referrer"
        style={{ objectFit: 'contain', ...style }}
        className={className}
      />
    );
  }

  if (!icon || icon === 'none') return null;
  const meta = BUTTON_ICONS_MAP[icon];
  if (!meta) return null;

  if (variant === 'fill' && meta.svgFillInner) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        stroke="none"
        className={className}
        style={style}
        aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: meta.svgFillInner }}
      />
    );
  }

  if (!meta.svgInner) return null;

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={style}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: meta.svgInner }}
    />
  );
}
