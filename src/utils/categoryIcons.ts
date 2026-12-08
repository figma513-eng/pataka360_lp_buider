import type { CategoryLineIconKey } from '../types/builder';

export interface CategoryIconMeta {
  key: CategoryLineIconKey;
  label: string;
  /** Inner SVG paths/elements for a 24x24 viewBox (stroke="currentColor") */
  svgInner: string;
  defaultEmoji: string;
}

export const CATEGORY_LINE_ICONS: CategoryIconMeta[] = [
  {
    key: 'flame',
    label: 'Hot / Api',
    defaultEmoji: '🔥',
    svgInner:
      '<path d="M12 3.2c.6 2.5-.6 4.2-1.8 5.4-1.5 1.5-2.7 3-2.7 5.2a4.5 4.5 0 0 0 9 0c0-2.6-1.5-4.7-2.6-6.2-.3 1.4-1 2.2-1.9 2.6.2-2.4-.1-4.8 0-7Z"/>',
  },
  {
    key: 'burger',
    label: 'Burger',
    defaultEmoji: '🍔',
    svgInner:
      '<path d="M5 11a7 7 0 0 1 14 0H5Z"/><path d="M4 14h16"/><path d="M5.5 14v1.5a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V14"/><circle cx="9.5" cy="8.2" r=".6" fill="currentColor" stroke="none"/><circle cx="12.5" cy="7.5" r=".6" fill="currentColor" stroke="none"/><circle cx="15" cy="8.8" r=".6" fill="currentColor" stroke="none"/>',
  },
  {
    key: 'pizza',
    label: 'Pizza',
    defaultEmoji: '🍕',
    svgInner:
      '<path d="M12 3 4.5 19.5c4.6 1.8 10.4 1.8 15 0L12 3Z"/><path d="M6 16.5c3.8 1.4 8.2 1.4 12 0"/><circle cx="11.2" cy="11.2" r="1.1"/><circle cx="13.8" cy="14.2" r="1"/>',
  },
  {
    key: 'fries',
    label: 'Snack / Kentang',
    defaultEmoji: '🍟',
    svgInner:
      '<path d="M6.5 10h11l-1.2 9.5a1.5 1.5 0 0 1-1.5 1.3H9.2a1.5 1.5 0 0 1-1.5-1.3L6.5 10Z"/><path d="M8.5 10V5.5M11 10V4.5M13.5 10V5M16 10V6"/><circle cx="12" cy="15.2" r="1.3"/>',
  },
  {
    key: 'drink',
    label: 'Soft Drink',
    defaultEmoji: '🥤',
    svgInner:
      '<path d="M7.5 9h9l-1 10.5a1.5 1.5 0 0 1-1.5 1.3h-4a1.5 1.5 0 0 1-1.5-1.3L7.5 9Z"/><path d="M6.5 9h11l-.7-2.5H7.2L6.5 9Z"/><path d="M12 6.5V3.5l2.5-.8"/><circle cx="12" cy="14.5" r="1.3"/>',
  },
  {
    key: 'coffee',
    label: 'Coffee',
    defaultEmoji: '☕',
    svgInner:
      '<path d="M5.5 11.5h10v4a4 4 0 0 1-4 4h-2a4 4 0 0 1-4-4v-4Z"/><path d="M15.5 12.5h1.8a2.2 2.2 0 0 1 0 4.4h-1.8"/><path d="M8.5 8.5c0-1 .8-1.5.8-2.5M11.5 8.5c0-1 .8-1.5.8-2.5M14.2 8.5c0-1 .8-1.5.8-2.5"/>',
  },
  {
    key: 'ice_cream',
    label: 'Ice Cream',
    defaultEmoji: '🍦',
    svgInner:
      '<path d="M8.5 12.5 12 21l3.5-8.5"/><path d="M8 12.5a4 4 0 1 1 8 0H8Z"/><path d="M9.8 15.5h4.4"/><circle cx="10.8" cy="9.2" r=".6" fill="currentColor" stroke="none"/><circle cx="13.4" cy="10" r=".6" fill="currentColor" stroke="none"/>',
  },
  {
    key: 'donut',
    label: 'Donut',
    defaultEmoji: '🍩',
    svgInner:
      '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.7"/><path d="M5.5 10.5c1.2 1 2.2.2 3.2 1s1.8-.3 3.3-.2 2.2 1 3.3.3 1.8-.7 3-.3"/>',
  },
  {
    key: 'hotdog',
    label: 'Hot Dog',
    defaultEmoji: '🌭',
    svgInner:
      '<rect x="4" y="8.5" width="16" height="7" rx="3.5" transform="rotate(-32 12 12)"/><path d="M7.8 14.6c1-.8 2-.2 2.9-1s1.1-1.9 2.2-2.6 2-.2 3-1"/>',
  },
  {
    key: 'chicken',
    label: 'Chicken',
    defaultEmoji: '🍗',
    svgInner:
      '<path d="M14.5 5.5a4.8 4.8 0 0 1 2.2 8.9l-4.2 2.3a2.5 2.5 0 0 1-3.4-1l-.6-1.1a2.5 2.5 0 0 1 1-3.4l4.1-2.3"/><path d="m8.8 15.6-2.3 2.3a1.5 1.5 0 1 1-2.1-2.1l.4-.4a1.5 1.5 0 1 1 2.1-2.1l.6.6"/>',
  },
  {
    key: 'utensils',
    label: 'Makanan',
    defaultEmoji: '🍽️',
    svgInner:
      '<path d="M7 4v6.5a2 2 0 0 0 4 0V4M9 4v16M16 4v16M16 4a3 3 0 0 1 3 3v4h-3"/>',
  },
  {
    key: 'star',
    label: 'Favorit',
    defaultEmoji: '⭐',
    svgInner:
      '<path d="m12 3.6 2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8L12 3.6Z"/>',
  },
  {
    key: 'bag',
    label: 'Belanja',
    defaultEmoji: '🛍️',
    svgInner:
      '<path d="M6.5 8.5h11l1 11.5h-13l1-11.5Z"/><path d="M9 8.5V7a3 3 0 0 1 6 0v1.5"/>',
  },
  {
    key: 'tag',
    label: 'Promo / Tag',
    defaultEmoji: '🏷️',
    svgInner:
      '<path d="M4.5 11.5V5.5a1 1 0 0 1 1-1h6l8 8-7 7-8-8Z"/><circle cx="8.5" cy="8.5" r="1"/>',
  },
];

export const CATEGORY_QUICK_EMOJIS: string[] = [
  '🍩',
  '🍔',
  '🍦',
  '🍟',
  '🧆',
  '🍕',
  '🌭',
  '🍗',
  '🔥',
  '🥤',
  '☕',
  '🍜',
  '🍰',
  '🍣',
  '🥗',
  '🍱',
];

export function getCategoryLineIconMeta(key?: CategoryLineIconKey): CategoryIconMeta {
  return CATEGORY_LINE_ICONS.find((i) => i.key === key) || CATEGORY_LINE_ICONS[0];
}

export function renderCategoryLineIconSvgHtml(
  key?: CategoryLineIconKey,
  size = 24,
  color = 'currentColor'
): string {
  const meta = getCategoryLineIconMeta(key);
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${meta.svgInner}</svg>`;
}
