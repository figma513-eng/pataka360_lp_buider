import type { ButtonIconId, ButtonIconStyle } from '../types/builder.ts';
import { sanitizeExternalUrl } from './urlHelpers.ts';

export type ButtonIconCategory =
  | 'Semua'
  | 'Navigasi'
  | 'Belanja'
  | 'Komunikasi'
  | 'Media'
  | 'Informasi';

export interface ButtonIconMeta {
  id: ButtonIconId;
  label: string;
  /** Outline (stroke-based) SVG inner markup */
  svgInner: string;
  /** Fill / solid (currentColor fill-based with evenodd cutouts) SVG inner markup */
  svgFillInner?: string;
  category?: Exclude<ButtonIconCategory, 'Semua'>;
}

export const BUTTON_ICON_CATEGORIES: ButtonIconCategory[] = [
  'Semua',
  'Navigasi',
  'Belanja',
  'Komunikasi',
  'Media',
  'Informasi',
];

const ICON_CATEGORY_MAP: Partial<Record<ButtonIconId, Exclude<ButtonIconCategory, 'Semua'>>> = {
  // Navigasi
  home: 'Navigasi',
  compass: 'Navigasi',
  search: 'Navigasi',
  grid: 'Navigasi',
  menu: 'Navigasi',
  layers: 'Navigasi',
  bookmark: 'Navigasi',
  'map-pin': 'Navigasi',
  navigation: 'Navigasi',
  globe: 'Navigasi',
  'external-link': 'Navigasi',
  'arrow-left': 'Navigasi',
  'chevron-left': 'Navigasi',
  download: 'Navigasi',
  'plus-circle': 'Navigasi',
  settings: 'Navigasi',
  sliders: 'Navigasi',
  // Belanja
  'shopping-bag': 'Belanja',
  'shopping-cart': 'Belanja',
  store: 'Belanja',
  tag: 'Belanja',
  ticket: 'Belanja',
  percent: 'Belanja',
  gift: 'Belanja',
  'credit-card': 'Belanja',
  wallet: 'Belanja',
  truck: 'Belanja',
  package: 'Belanja',
  briefcase: 'Belanja',
  coffee: 'Belanja',
  utensils: 'Belanja',
  cake: 'Belanja',
  // Komunikasi
  'message-circle': 'Komunikasi',
  'message-square': 'Komunikasi',
  whatsapp: 'Komunikasi',
  phone: 'Komunikasi',
  mail: 'Komunikasi',
  send: 'Komunikasi',
  megaphone: 'Komunikasi',
  headphones: 'Komunikasi',
  users: 'Komunikasi',
  'share-2': 'Komunikasi',
  // Media
  image: 'Media',
  camera: 'Media',
  play: 'Media',
  video: 'Media',
  music: 'Media',
  palette: 'Media',
  wand: 'Media',
  'file-text': 'Media',
  'book-open': 'Media',
  newspaper: 'Media',
  'qr-code': 'Media',
  // Informasi
  star: 'Informasi',
  heart: 'Informasi',
  'thumbs-up': 'Informasi',
  sparkles: 'Informasi',
  flame: 'Informasi',
  zap: 'Informasi',
  rocket: 'Informasi',
  crown: 'Informasi',
  'graduation-cap': 'Informasi',
  award: 'Informasi',
  trophy: 'Informasi',
  calendar: 'Informasi',
  clock: 'Informasi',
  user: 'Informasi',
  'user-circle': 'Informasi',
  'shield-check': 'Informasi',
  'badge-check': 'Informasi',
  'check-circle': 'Informasi',
  bell: 'Informasi',
  info: 'Informasi',
  'help-circle': 'Informasi',
  eye: 'Informasi',
  lock: 'Informasi',
  key: 'Informasi',
  wifi: 'Informasi',
  sun: 'Informasi',
  moon: 'Informasi',
};

export function getButtonIconCategory(id: ButtonIconId): Exclude<ButtonIconCategory, 'Semua'> {
  return ICON_CATEGORY_MAP[id] ?? 'Informasi';
}

export const BUTTON_ICON_LIST: ButtonIconMeta[] = [
  { id: 'none', label: 'Tanpa', svgInner: '', svgFillInner: '' },

  // ===== NAVIGASI =====
  {
    id: 'home',
    label: 'Home',
    svgInner:
      '<path d="M10.17 2.84a3 3 0 0 1 3.66 0l6.65 5.14A3 3 0 0 1 21.65 10.35V17.5a4 4 0 0 1-4 4H6.35a4 4 0 0 1-4-4v-7.15a3 3 0 0 1 1.17-2.37z"/><line x1="9" y1="17.5" x2="15" y2="17.5"/>',
    // Rounded solid modern house with clean horizontal bar cutout (evenodd)
    svgFillInner:
      '<path fill-rule="evenodd" clip-rule="evenodd" d="M10.17 2.54a3 3 0 0 1 3.66 0l6.65 5.14A3.2 3.2 0 0 1 21.75 10.2V17.3a4.7 4.7 0 0 1-4.7 4.7H6.95a4.7 4.7 0 0 1-4.7-4.7v-7.1a3.2 3.2 0 0 1 1.27-2.52zM9.25 16.8a1 1 0 1 0 0 2h5.5a1 1 0 1 0 0-2z"/>',
  },
  {
    id: 'compass',
    label: 'Jelajah',
    svgInner:
      '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
    svgFillInner:
      '<path fill-rule="evenodd" clip-rule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4.24 5.76-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12z"/><circle cx="12" cy="12" r="1.4"/>',
  },
  {
    id: 'search',
    label: 'Cari',
    svgInner:
      '<circle cx="11" cy="11" r="7.5"/><path d="m20.5 20.5-4.3-4.3"/>',
    svgFillInner:
      '<path fill-rule="evenodd" clip-rule="evenodd" d="M10.5 2.5a8 8 0 1 0 4.9 14.32l4.39 4.39a1.25 1.25 0 0 0 1.77-1.77l-4.39-4.39A8 8 0 0 0 10.5 2.5zm0 3.25a4.75 4.75 0 1 0 0 9.5 4.75 4.75 0 0 0 0-9.5z"/>',
  },
  {
    id: 'grid',
    label: 'Menu Grid',
    svgInner:
      '<rect width="7" height="7" x="3" y="3" rx="2"/><rect width="7" height="7" x="14" y="3" rx="2"/><rect width="7" height="7" x="14" y="14" rx="2"/><rect width="7" height="7" x="3" y="14" rx="2"/>',
    svgFillInner:
      '<rect width="8" height="8" x="2.5" y="2.5" rx="2.5"/><rect width="8" height="8" x="13.5" y="2.5" rx="2.5"/><rect width="8" height="8" x="13.5" y="13.5" rx="2.5"/><rect width="8" height="8" x="2.5" y="13.5" rx="2.5"/>',
  },
  {
    id: 'menu',
    label: 'Daftar',
    svgInner:
      '<line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="18" y2="18"/>',
    svgFillInner:
      '<rect x="3" y="4.5" width="18" height="3" rx="1.5"/><rect x="3" y="10.5" width="18" height="3" rx="1.5"/><rect x="3" y="16.5" width="13" height="3" rx="1.5"/>',
  },
  {
    id: 'layers',
    label: 'Lapisan',
    svgInner:
      '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
    svgFillInner:
      '<path d="M12 2 2 7l10 5 10-5-10-5z"/><path d="M2 12.2 12 17.2l10-5-2.1-1.05L12 15.1l-7.9-3.95L2 12.2z"/><path d="M2 16.8 12 21.8l10-5-2.1-1.05L12 19.7l-7.9-3.95L2 16.8z"/>',
  },
  {
    id: 'bookmark',
    label: 'Simpan',
    svgInner:
      '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>',
    svgFillInner:
      '<path d="M17.5 2.5h-11A2.5 2.5 0 0 0 4 5v16a1 1 0 0 0 1.49.87L12 18.2l6.51 3.67A1 1 0 0 0 20 21V5a2.5 2.5 0 0 0-2.5-2.5z"/>',
  },
  {
    id: 'map-pin',
    label: 'Lokasi',
    svgInner:
      '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    svgFillInner:
      '<path fill-rule="evenodd" clip-rule="evenodd" d="M12 2a8.5 8.5 0 0 0-8.5 8.5c0 5.75 6.87 10.78 7.82 11.45a1.18 1.18 0 0 0 1.36 0c.95-.67 7.82-5.7 7.82-11.45A8.5 8.5 0 0 0 12 2zm0 5.25a3.25 3.25 0 1 0 0 6.5 3.25 3.25 0 0 0 0-6.5z"/>',
  },
  {
    id: 'navigation',
    label: 'Rute',
    svgInner: '<polygon points="3 11 22 2 13 21 11 13 3 11"/>',
    svgFillInner:
      '<path d="M21.42 2.58a1.25 1.25 0 0 0-1.36-.27l-17 7.5a1.25 1.25 0 0 0 .14 2.34l6.57 1.88 1.88 6.57a1.25 1.25 0 0 0 1.13.9h.07a1.25 1.25 0 0 0 1.14-.74l7.5-17a1.25 1.25 0 0 0-.07-1.18z"/>',
  },
  {
    id: 'plus-circle',
    label: 'Tambah',
    svgInner:
      '<circle cx="12" cy="12" r="10"/><path d="M8 12h8"/><path d="M12 8v8"/>',
    svgFillInner:
      '<path fill-rule="evenodd" clip-rule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 6a1 1 0 1 0-2 0v3H8a1 1 0 1 0 0 2h3v3a1 1 0 1 0 2 0v-3h3a1 1 0 1 0 0-2h-3V8z"/>',
  },
  {
    id: 'settings',
    label: 'Pengaturan',
    svgInner:
      '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    svgFillInner:
      '<path fill-rule="evenodd" clip-rule="evenodd" d="M10.33 2.25h3.34a1.5 1.5 0 0 1 1.48 1.26l.23 1.38c.46.19.9.45 1.3.76l1.31-.48a1.5 1.5 0 0 1 1.82.66l1.67 2.89a1.5 1.5 0 0 1-.33 1.9l-1.08.9a6.9 6.9 0 0 1 0 1.52l1.08.9a1.5 1.5 0 0 1 .33 1.9l-1.67 2.89a1.5 1.5 0 0 1-1.82.66l-1.31-.48c-.4.31-.84.57-1.3.76l-.23 1.38a1.5 1.5 0 0 1-1.48 1.26h-3.34a1.5 1.5 0 0 1-1.48-1.26l-.23-1.38a6.8 6.8 0 0 1-1.3-.76l-1.31.48a1.5 1.5 0 0 1-1.82-.66L2.52 15.84a1.5 1.5 0 0 1 .33-1.9l1.08-.9a6.9 6.9 0 0 1 0-1.52l-1.08-.9a1.5 1.5 0 0 1-.33-1.9l1.67-2.89a1.5 1.5 0 0 1 1.82-.66l1.31.48c.4-.31.84-.57 1.3-.76l.23-1.38a1.5 1.5 0 0 1 1.48-1.26zM12 8.75a3.25 3.25 0 1 0 0 6.5 3.25 3.25 0 0 0 0-6.5z"/>',
  },
  {
    id: 'sliders',
    label: 'Filter',
    svgInner:
      '<line x1="4" x2="4" y1="21" y2="14"/><line x1="4" x2="4" y1="10" y2="3"/><line x1="12" x2="12" y1="21" y2="12"/><line x1="12" x2="12" y1="8" y2="3"/><line x1="20" x2="20" y1="21" y2="16"/><line x1="20" x2="20" y1="12" y2="3"/><line x1="2" x2="6" y1="14" y2="14"/><line x1="10" x2="14" y1="8" y2="8"/><line x1="18" x2="22" y1="16" y2="16"/>',
    svgFillInner:
      '<path d="M5 3a1 1 0 0 1 1 1v6.17a3 3 0 0 1 0 5.66V20a1 1 0 1 1-2 0v-4.17a3 3 0 0 1 0-5.66V4a1 1 0 0 1 1-1zm7 0a1 1 0 0 1 1 1v2.17a3 3 0 0 1 0 5.66V20a1 1 0 1 1-2 0v-8.17a3 3 0 0 1 0-5.66V4a1 1 0 0 1 1-1zm7 0a1 1 0 0 1 1 1v9.17a3 3 0 0 1 0 5.66V20a1 1 0 1 1-2 0v-1.17a3 3 0 0 1 0-5.66V4a1 1 0 0 1 1-1z"/>',
  },

  // ===== KOMUNIKASI =====
  {
    id: 'message-circle',
    label: 'Chat',
    svgInner: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
    svgFillInner:
      '<path fill-rule="evenodd" clip-rule="evenodd" d="M12 2.5a9.5 9.5 0 0 0-8.24 14.23l-1.45 4.35a.9.9 0 0 0 1.14 1.14l4.35-1.45A9.5 9.5 0 1 0 12 2.5zM8.5 11a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5zm3.5 0a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5zm3.5 0a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5z"/>',
  },
  {
    id: 'message-square',
    label: 'Pesan',
    svgInner:
      '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    svgFillInner:
      '<path fill-rule="evenodd" clip-rule="evenodd" d="M5 2.5h14A2.5 2.5 0 0 1 21.5 5v10a2.5 2.5 0 0 1-2.5 2.5H7.6l-3.7 3.7a.85.85 0 0 1-1.45-.6V5A2.5 2.5 0 0 1 5 2.5zm2.5 5.5a1 1 0 0 0 0 2h9a1 1 0 1 0 0-2h-9zm0 3.75a1 1 0 1 0 0 2h6a1 1 0 1 0 0-2h-6z"/>',
  },
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    svgInner:
      '<path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21"/><path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1"/>',
    svgFillInner:
      '<path fill-rule="evenodd" clip-rule="evenodd" d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.86 9.86 0 0 0 4.74 1.2h.01c5.46 0 9.91-4.45 9.91-9.91A9.92 9.92 0 0 0 12.04 2zm5.67 13.79c-.24.67-1.4 1.29-1.93 1.37-.5.08-1.13.11-1.83-.11-.42-.14-.97-.32-1.66-.62-2.93-1.26-4.84-4.21-4.99-4.41-.14-.2-1.19-1.58-1.19-3.02 0-1.44.75-2.15 1.02-2.44.27-.29.59-.37.78-.37h.57c.18 0 .43-.07.67.51.24.59.83 2.02.9 2.17.07.15.12.32.02.51-.09.2-.14.32-.29.49-.15.17-.31.38-.44.51-.14.15-.3.31-.13.6.17.29.76 1.26 1.63 2.04 1.12 1 2.07 1.31 2.36 1.46.29.15.46.12.63-.07.17-.2.73-.85.93-1.15.2-.29.39-.24.66-.15.27.1 1.71.81 2 .95.29.15.49.22.56.34.07.12.07.7-.17 1.37z"/>',
  },
  {
    id: 'phone',
    label: 'Kontak',
    svgInner:
      '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
    svgFillInner:
      '<path d="M20.48 15.18a12.1 12.1 0 0 1-3.44-.55 1.85 1.85 0 0 0-1.88.43l-1.57 1.57a15.2 15.2 0 0 1-6.22-6.22l1.57-1.57a1.85 1.85 0 0 0 .43-1.88A12.1 12.1 0 0 1 8.82 3.52 1.85 1.85 0 0 0 7 2H4.25A2.25 2.25 0 0 0 2 4.35 19.65 19.65 0 0 0 19.65 22 2.25 2.25 0 0 0 22 19.75V17a1.85 1.85 0 0 0-1.52-1.82z"/>',
  },
  {
    id: 'mail',
    label: 'Email',
    svgInner:
      '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
    svgFillInner:
      '<path d="M20 4H4a2 2 0 0 0-2 2v.4l10 6.25 10-6.25V6a2 2 0 0 0-2-2z"/><path d="M22 8.76 12.74 14.55a1.4 1.4 0 0 1-1.48 0L2 8.76V18a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8.76z"/>',
  },
  {
    id: 'send',
    label: 'Kirim',
    svgInner: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
    svgFillInner:
      '<path d="M21.74 2.26a1.15 1.15 0 0 0-1.22-.24l-18 7a1.15 1.15 0 0 0 .06 2.16l6.79 2.38 2.38 6.79a1.15 1.15 0 0 0 1.07.77h.03a1.15 1.15 0 0 0 1.06-.73l7-18a1.15 1.15 0 0 0-.17-1.13z"/>',
  },
  {
    id: 'megaphone',
    label: 'Pengumuman',
    svgInner:
      '<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
    svgFillInner:
      '<path d="M20.37 4.06A1.2 1.2 0 0 0 19.1 4L4.2 8.95A2.5 2.5 0 0 0 2.5 11.3v1.4a2.5 2.5 0 0 0 1.7 2.35l1.64.55-.46 1.56a3.2 3.2 0 0 0 6.13 1.82l.49-1.66 7.1 2.37a1.2 1.2 0 0 0 1.58-1.14V5.15a1.2 1.2 0 0 0-.31-1.09z"/>',
  },
  {
    id: 'headphones',
    label: 'CS / Support',
    svgInner:
      '<path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"/>',
    svgFillInner:
      '<path d="M12 2a10 10 0 0 0-10 10v6a3 3 0 0 0 3 3h1.5A2.5 2.5 0 0 0 9 18.5v-3A2.5 2.5 0 0 0 6.5 13H4v-1a8 8 0 0 1 16 0v1h-2.5A2.5 2.5 0 0 0 15 15.5v3a2.5 2.5 0 0 0 2.5 2.5H19a3 3 0 0 0 3-3v-6A10 10 0 0 0 12 2z"/>',
  },

  // ===== BELANJA & BISNIS =====
  {
    id: 'shopping-bag',
    label: 'Belanja',
    svgInner:
      '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
    svgFillInner:
      '<path fill-rule="evenodd" clip-rule="evenodd" d="M6.4 2.2A2 2 0 0 1 8 1.5h8a2 2 0 0 1 1.6.7l3 4c.26.35.4.77.4 1.2V19a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7.4c0-.43.14-.85.4-1.2zM5.6 6h12.8l-1.8-2.4H7.4zm2.4 4a1 1 0 0 1 1 1 3 3 0 0 0 6 0 1 1 0 1 1 2 0 5 5 0 0 1-10 0 1 1 0 0 1 1-1z"/>',
  },
  {
    id: 'shopping-cart',
    label: 'Keranjang',
    svgInner:
      '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>',
    svgFillInner:
      '<path d="M2.5 3a1 1 0 0 0 0 2h1.2l2.24 10.45A3 3 0 0 0 8.87 17.8h8.93a3 3 0 0 0 2.93-2.36l1.46-6.6A1.5 1.5 0 0 0 20.73 7H6.18l-.52-2.42A2 2 0 0 0 3.7 3H2.5z"/><circle cx="8.5" cy="20.5" r="1.85"/><circle cx="18.25" cy="20.5" r="1.85"/>',
  },
  {
    id: 'store',
    label: 'Toko',
    svgInner:
      '<path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/><path d="M2 7h20"/><path d="M22 7v3a2 2 0 0 1-2 2a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12a2 2 0 0 1-2-2V7"/>',
    svgFillInner:
      '<path d="M4.5 2.5h15a1.5 1.5 0 0 1 1.38.92l1.45 3.45A3 3 0 0 1 19.55 11a3 3 0 0 1-2.52-1.36A3 3 0 0 1 14.5 11a3 3 0 0 1-2.5-1.36A3 3 0 0 1 9.5 11a3 3 0 0 1-2.53-1.36A3 3 0 0 1 4.45 11a3 3 0 0 1-2.78-4.13l1.45-3.45A1.5 1.5 0 0 1 4.5 2.5z"/><path fill-rule="evenodd" clip-rule="evenodd" d="M4 12.8V19a2.5 2.5 0 0 0 2.5 2.5h11A2.5 2.5 0 0 0 20 19v-6.2a4.4 4.4 0 0 1-3-.9 4.4 4.4 0 0 1-5 0 4.4 4.4 0 0 1-5 0 4.4 4.4 0 0 1-3 .9zm5.5 3.7a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1V20h-5v-3.5z"/>',
  },
  {
    id: 'tag',
    label: 'Promo',
    svgInner:
      '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>',
    svgFillInner:
      '<path fill-rule="evenodd" clip-rule="evenodd" d="M4.5 2A2.5 2.5 0 0 0 2 4.5v6.67a2.5 2.5 0 0 0 .73 1.77l8.56 8.56a2.8 2.8 0 0 0 3.96 0l6.25-6.25a2.8 2.8 0 0 0 0-3.96l-8.56-8.56A2.5 2.5 0 0 0 11.17 2H4.5zm3 4a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z"/>',
  },
  {
    id: 'ticket',
    label: 'Voucher',
    svgInner:
      '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/>',
    svgFillInner:
      '<path fill-rule="evenodd" clip-rule="evenodd" d="M4 4.5A2.5 2.5 0 0 0 1.5 7v2.2a.8.8 0 0 0 .8.8 2 2 0 1 1 0 4 .8.8 0 0 0-.8.8V17A2.5 2.5 0 0 0 4 19.5h16a2.5 2.5 0 0 0 2.5-2.5v-2.2a.8.8 0 0 0-.8-.8 2 2 0 1 1 0-4 .8.8 0 0 0 .8-.8V7A2.5 2.5 0 0 0 20 4.5H4zm9.5 3.5a.9.9 0 0 0-1.8 0v1.3a.9.9 0 1 0 1.8 0V8zm0 3.35a.9.9 0 0 0-1.8 0v1.3a.9.9 0 1 0 1.8 0v-1.3zm0 3.35a.9.9 0 0 0-1.8 0V16a.9.9 0 1 0 1.8 0v-1.3z"/>',
  },
  {
    id: 'percent',
    label: 'Diskon',
    svgInner:
      '<line x1="19" x2="5" y1="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
    svgFillInner:
      '<path fill-rule="evenodd" clip-rule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-3.2 5.2a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6zm6.4 6a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6zm1.5-5.9a1 1 0 0 1 0 1.4l-8 8a1 1 0 1 1-1.4-1.4l8-8a1 1 0 0 1 1.4 0z"/>',
  },
  {
    id: 'gift',
    label: 'Hadiah',
    svgInner:
      '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/>',
    svgFillInner:
      '<path d="M7.5 2.5a3 3 0 0 0-1.95 5.25H4a2 2 0 0 0-2 2v1.75a1 1 0 0 0 1 1h8V8.5h2v4h8a1 1 0 0 0 1-1V9.75a2 2 0 0 0-2-2h-1.55A3 3 0 1 0 12 4.66 3 3 0 0 0 7.5 2.5zm0 2a1 1 0 0 1 .94.67L9.3 7.75H7.5a1 1 0 1 1 0-2zm9 0a1 1 0 1 1 0 2h-1.8l.86-2.58A1 1 0 0 1 16.5 4.5z"/><path d="M4 14v5.5A2.5 2.5 0 0 0 6.5 22H11v-8H4zm9 0v8h4.5a2.5 2.5 0 0 0 2.5-2.5V14h-7z"/>',
  },
  {
    id: 'credit-card',
    label: 'Bayar',
    svgInner:
      '<rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/>',
    svgFillInner:
      '<path d="M2 8a3 3 0 0 1 3-3h14a3 3 0 0 1 3 3v1H2V8z"/><path fill-rule="evenodd" clip-rule="evenodd" d="M2 11v5a3 3 0 0 0 3 3h14a3 3 0 0 0 3-3v-5H2zm4 3.5a1 1 0 0 1 1-1h3.5a1 1 0 1 1 0 2H7a1 1 0 0 1-1-1z"/>',
  },
  {
    id: 'wallet',
    label: 'Dompet',
    svgInner:
      '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    svgFillInner:
      '<path fill-rule="evenodd" clip-rule="evenodd" d="M5.5 3A3.5 3.5 0 0 0 2 6.5v11A3.5 3.5 0 0 0 5.5 21h13a3.5 3.5 0 0 0 3.5-3.5V16h-4a2.5 2.5 0 0 1 0-5h4V9.5A3.5 3.5 0 0 0 18.5 6H5.5a1.5 1.5 0 0 1 0-3h13a1 1 0 1 1 0 2H19a3 3 0 0 0-3-2H5.5zM18 12.5a1 1 0 1 0 0 2h4v-2h-4z"/>',
  },
  {
    id: 'truck',
    label: 'Kurir',
    svgInner:
      '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
    svgFillInner:
      '<path d="M4 4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h.35a3 3 0 0 1 5.3 0H14V6a2 2 0 0 0-2-2H4z"/><path d="M15.5 7.5v10.5h.15a3 3 0 0 1 5.3 0H21a1 1 0 0 0 1-1v-3.5a2 2 0 0 0-.44-1.25l-2.96-3.7A2 2 0 0 0 17.04 7.5H15.5z"/><circle cx="7" cy="18" r="2"/><circle cx="18.3" cy="18" r="2"/>',
  },
  {
    id: 'package',
    label: 'Paket',
    svgInner:
      '<path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
    svgFillInner:
      '<path d="M11.1 2.27a2 2 0 0 1 1.8 0l7.5 4.17L16.3 8.7 7.9 4.04l3.2-1.77z"/><path d="M6.2 4.98 14.6 9.65 12 11.1 3.6 6.44l2.6-1.46z"/><path d="M3 8.15v7.7a2 2 0 0 0 1.03 1.75L11.2 21.6v-9.1L3 8.15z"/><path d="M21 8.15 12.8 12.5v9.1l7.17-4a2 2 0 0 0 1.03-1.75v-7.7z"/>',
  },
  {
    id: 'briefcase',
    label: 'Bisnis',
    svgInner:
      '<rect width="20" height="14" x="2" y="7" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
    svgFillInner:
      '<path d="M9.5 3A2.5 2.5 0 0 0 7 5.5V7h2V5.5a.5.5 0 0 1 .5-.5h5a.5.5 0 0 1 .5.5V7h2V5.5A2.5 2.5 0 0 0 14.5 3h-5z"/><path fill-rule="evenodd" clip-rule="evenodd" d="M4.5 7A2.5 2.5 0 0 0 2 9.5v9A2.5 2.5 0 0 0 4.5 21h15a2.5 2.5 0 0 0 2.5-2.5v-9A2.5 2.5 0 0 0 19.5 7h-15zM10 12.5a1 1 0 0 1 1-1h2a1 1 0 1 1 0 2h-2a1 1 0 0 1-1-1z"/>',
  },
  {
    id: 'coffee',
    label: 'Kopi',
    svgInner:
      '<path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" x2="6" y1="2" y2="4"/><line x1="10" x2="10" y1="2" y2="4"/><line x1="14" x2="14" y1="2" y2="4"/>',
    svgFillInner:
      '<path d="M6 2a1 1 0 0 1 1 1v2a1 1 0 1 1-2 0V3a1 1 0 0 1 1-1zm4 0a1 1 0 0 1 1 1v2a1 1 0 1 1-2 0V3a1 1 0 0 1 1-1zm4 0a1 1 0 0 1 1 1v2a1 1 0 1 1-2 0V3a1 1 0 0 1 1-1z"/><path fill-rule="evenodd" clip-rule="evenodd" d="M3.5 7.5A1.5 1.5 0 0 0 2 9v7.5A5.5 5.5 0 0 0 7.5 22h5a5.5 5.5 0 0 0 5.4-4.5h.6a4.5 4.5 0 0 0 0-9h-.6A1.5 1.5 0 0 0 16.5 7.5h-13zm14.5 3h.5a2.5 2.5 0 0 1 0 5H18v-5z"/>',
  },
  {
    id: 'utensils',
    label: 'Kuliner',
    svgInner:
      '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
    svgFillInner:
      '<path d="M4.25 2a1 1 0 0 0-1 1v5.5a3.75 3.75 0 0 0 2.75 3.61V21a1.25 1.25 0 0 0 2.5 0v-8.89a3.75 3.75 0 0 0 2.75-3.61V3a1 1 0 1 0-2 0v4.5h-1V3a1 1 0 1 0-2 0v4.5h-1V3a1 1 0 0 0-1-1z"/><path d="M19.5 2a5.5 5.5 0 0 0-4.5 5.4v6.1a2 2 0 0 0 2 2h1.5V21a1.25 1.25 0 0 0 2.5 0V3.25A1.25 1.25 0 0 0 19.5 2z"/>',
  },
  {
    id: 'cake',
    label: 'Kue',
    svgInner:
      '<path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8"/><path d="M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1"/><path d="M2 21h20"/><path d="M7 8v3"/><path d="M12 8v3"/><path d="M17 8v3"/><path d="M7 4h.01"/><path d="M12 4h.01"/><path d="M17 4h.01"/>',
    svgFillInner:
      '<path d="M7.5 3.5a1.5 1.5 0 0 1 1.5 1.5c0 .7-.4 1.3-1 1.5V10H6.5V6.5c-.6-.2-1-.8-1-1.5A1.5 1.5 0 0 1 7.5 3.5zm4.5 0A1.5 1.5 0 0 1 13.5 5c0 .7-.4 1.3-1 1.5V10H11V6.5c-.6-.2-1-.8-1-1.5A1.5 1.5 0 0 1 12 3.5zm4.5 0A1.5 1.5 0 0 1 18 5c0 .7-.4 1.3-1 1.5V10h-1.5V6.5c-.6-.2-1-.8-1-1.5a1.5 1.5 0 0 1 1.5-1.5z"/><path fill-rule="evenodd" clip-rule="evenodd" d="M5.5 10.5A2.5 2.5 0 0 0 3 13v6.5H2a1 1 0 1 0 0 2h20a1 1 0 1 0 0-2h-1V13a2.5 2.5 0 0 0-2.5-2.5h-13zM6 15a1 1 0 0 1 1-1h10a1 1 0 1 1 0 2H7a1 1 0 0 1-1-1z"/>',
  },

  // ===== MEDIA =====
  {
    id: 'image',
    label: 'Foto',
    svgInner:
      '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
    svgFillInner:
      '<path fill-rule="evenodd" clip-rule="evenodd" d="M5.5 2.5a3 3 0 0 0-3 3v13a3 3 0 0 0 3 3h13a3 3 0 0 0 3-3v-13a3 3 0 0 0-3-3h-13zm3.25 4.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm10.75 9.2-3.4-3.4a1.8 1.8 0 0 0-2.55 0l-2.05 2.05-1.15-1.15a1.5 1.5 0 0 0-2.12 0L4.5 17.4v1.1a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-2.3z"/>',
  },
  {
    id: 'camera',
    label: 'Kamera',
    svgInner:
      '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
    svgFillInner:
      '<path fill-rule="evenodd" clip-rule="evenodd" d="M9.2 3.5a2 2 0 0 0-1.66.89L6.47 6H4.5A2.5 2.5 0 0 0 2 8.5v9.5A2.5 2.5 0 0 0 4.5 20.5h15a2.5 2.5 0 0 0 2.5-2.5V8.5A2.5 2.5 0 0 0 19.5 6h-1.97l-1.07-1.61a2 2 0 0 0-1.66-.89H9.2zM12 9.5a3.75 3.75 0 1 0 0 7.5 3.75 3.75 0 0 0 0-7.5z"/>',
  },
  {
    id: 'play',
    label: 'Putar',
    svgInner: '<circle cx="12" cy="12" r="10"/><polygon points="10 8 16 12 10 16 10 8"/>',
    svgFillInner:
      '<path fill-rule="evenodd" clip-rule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-1.45 6.32A1 1 0 0 0 9 9.15v5.7a1 1 0 0 0 1.55.83l4.6-2.85a1 1 0 0 0 0-1.66l-4.6-2.85z"/>',
  },
  {
    id: 'video',
    label: 'Video',
    svgInner:
      '<path d="m22 8-6 4 6 4V8Z"/><rect width="14" height="12" x="2" y="6" rx="2" ry="2"/>',
    svgFillInner:
      '<rect x="2" y="5.5" width="14.5" height="13" rx="3"/><path d="M17.5 10.2 21.1 7.6A1.1 1.1 0 0 1 22.8 8.5v7a1.1 1.1 0 0 1-1.7.9l-3.6-2.6v-3.6z"/>',
  },
  {
    id: 'music',
    label: 'Audio',
    svgInner:
      '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    svgFillInner:
      '<path d="M20.36 2.26a1.5 1.5 0 0 0-1.15-.23l-10 2A1.5 1.5 0 0 0 8 5.5v9.12A3.75 3.75 0 1 0 10 18V9.23l9-1.8v5.19A3.75 3.75 0 1 0 21 16V3.5a1.5 1.5 0 0 0-.64-1.24z"/>',
  },
  {
    id: 'palette',
    label: 'Desain',
    svgInner:
      '<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>',
    svgFillInner:
      '<path fill-rule="evenodd" clip-rule="evenodd" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10c1.05 0 1.85-.85 1.85-1.85 0-.48-.19-.92-.49-1.26-.26-.29-.41-.65-.41-1.06 0-.91.74-1.65 1.65-1.65h2.05c2.95 0 5.35-2.4 5.35-5.35C22 6.02 17.52 2 12 2zM6.5 11.5a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6zm2.8-3.8a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6zm4.7 0a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6zm3.5 3.8a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6z"/>',
  },
  {
    id: 'wand',
    label: 'Ajaib',
    svgInner:
      '<path d="m15 4-1 1 4 4 1-1a2.83 2.83 0 0 0-4-4Z"/><path d="m13 6-8.5 8.5a2.12 2.12 0 1 0 3 3L16 9"/><path d="M5 3v4"/><path d="M3 5h4"/><path d="M19 17v4"/><path d="M17 19h4"/>',
    svgFillInner:
      '<path d="M15.17 3.17a3 3 0 0 1 4.24 4.24l-11.1 11.1a3 3 0 0 1-4.24-4.24l11.1-11.1z"/><path d="M5.5 2a.9.9 0 0 1 .9.9v1.2h1.2a.9.9 0 1 1 0 1.8H6.4v1.2a.9.9 0 1 1-1.8 0V5.9H3.4a.9.9 0 1 1 0-1.8h1.2V2.9A.9.9 0 0 1 5.5 2zm13 13a.9.9 0 0 1 .9.9v1.2h1.2a.9.9 0 1 1 0 1.8h-1.2v1.2a.9.9 0 1 1-1.8 0v-1.2h-1.2a.9.9 0 1 1 0-1.8h1.2v-1.2a.9.9 0 0 1 .9-.9z"/>',
  },
  {
    id: 'file-text',
    label: 'Berkas',
    svgInner:
      '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
    svgFillInner:
      '<path fill-rule="evenodd" clip-rule="evenodd" d="M6.5 2A2.5 2.5 0 0 0 4 4.5v15A2.5 2.5 0 0 0 6.5 22h11a2.5 2.5 0 0 0 2.5-2.5V8.3a2 2 0 0 0-.59-1.41l-4.3-4.3A2 2 0 0 0 13.7 2H6.5zm7.5 2.4L17.6 8H15a1 1 0 0 1-1-1V4.4zM8 12a1 1 0 0 1 1-1h6a1 1 0 1 1 0 2H9a1 1 0 0 1-1-1zm0 4a1 1 0 0 1 1-1h6a1 1 0 1 1 0 2H9a1 1 0 0 1-1-1z"/>',
  },
  {
    id: 'book-open',
    label: 'Modul',
    svgInner:
      '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    svgFillInner:
      '<path d="M2 5a2 2 0 0 1 2-2h4.2A4.8 4.8 0 0 1 11.25 4.5v16A3.8 3.8 0 0 0 8.2 19H4a2 2 0 0 1-2-2V5z"/><path d="M12.75 4.5A4.8 4.8 0 0 1 15.8 3H20a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4.2a3.8 3.8 0 0 0-3.05 1.5v-16z"/>',
  },
  {
    id: 'newspaper',
    label: 'Berita',
    svgInner:
      '<path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2"/><path d="M18 14h-8"/><path d="M15 18h-5"/><path d="M10 6h8v4h-8V6Z"/>',
    svgFillInner:
      '<path fill-rule="evenodd" clip-rule="evenodd" d="M7.5 2.5A2.5 2.5 0 0 0 5 5v4H4a2 2 0 0 0-2 2v8a3 3 0 0 0 3 3h14.5A2.5 2.5 0 0 0 22 19.5V5a2.5 2.5 0 0 0-2.5-2.5h-12zM9.5 6.5h8.5v4H9.5v-4zm0 6.5a1 1 0 0 1 1-1h7a1 1 0 1 1 0 2h-7a1 1 0 0 1-1-1zm0 3.75a1 1 0 0 1 1-1h4.5a1 1 0 1 1 0 2h-4.5a1 1 0 0 1-1-1z"/>',
  },
  {
    id: 'qr-code',
    label: 'QR Code',
    svgInner:
      '<rect width="5" height="5" x="3" y="3" rx="1"/><rect width="5" height="5" x="16" y="3" rx="1"/><rect width="5" height="5" x="3" y="16" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3"/><path d="M21 21v.01"/><path d="M12 7v3a2 2 0 0 1-2 2H7"/><path d="M3 12h.01"/><path d="M12 3h.01"/><path d="M12 16v.01"/><path d="M16 12h1"/><path d="M21 12v.01"/><path d="M12 21v-1"/>',
    svgFillInner:
      '<path fill-rule="evenodd" clip-rule="evenodd" d="M3 5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5zm2.5.5v3h3v-3h-3zM13 5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V5zm2.5.5v3h3v-3h-3zM3 15a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4zm2.5.5v3h3v-3h-3z"/><rect x="13" y="13" width="3.2" height="3.2" rx=".8"/><rect x="17.8" y="13" width="3.2" height="3.2" rx=".8"/><rect x="13" y="17.8" width="3.2" height="3.2" rx=".8"/><rect x="17.8" y="17.8" width="3.2" height="3.2" rx=".8"/>',
  },

  // ===== INFORMASI & AKSI =====
  {
    id: 'star',
    label: 'Favorit',
    svgInner:
      '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
    svgFillInner:
      '<path d="M10.87 2.57a1.25 1.25 0 0 1 2.26 0l2.34 4.88 5.36.73a1.25 1.25 0 0 1 .7 2.14l-3.9 3.74.96 5.33a1.25 1.25 0 0 1-1.82 1.32L12 18.15l-4.77 2.56a1.25 1.25 0 0 1-1.82-1.32l.96-5.33-3.9-3.74a1.25 1.25 0 0 1 .7-2.14l5.36-.73 2.34-4.88z"/>',
  },
  {
    id: 'heart',
    label: 'Suka',
    svgInner:
      '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
    svgFillInner:
      '<path d="M12 21.35a1.5 1.5 0 0 1-1.06-.44l-6.73-6.64C2.42 12.52 1.75 10.65 1.75 8.6A5.85 5.85 0 0 1 7.6 2.75c1.73 0 3.28.75 4.4 2.02a5.8 5.8 0 0 1 4.4-2.02A5.85 5.85 0 0 1 22.25 8.6c0 2.05-.67 3.92-2.46 5.67l-6.73 6.64a1.5 1.5 0 0 1-1.06.44z"/>',
  },
  {
    id: 'thumbs-up',
    label: 'Jempol',
    svgInner:
      '<path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2h0a3.13 3.13 0 0 1 3 3.88Z"/>',
    svgFillInner:
      '<path d="M4 10a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2.25V10H4z"/><path d="M8.25 9.8V22h9.25a2.5 2.5 0 0 0 2.4-1.81l2.15-7.4A2.5 2.5 0 0 0 19.65 9.5H14.8l.9-3.66A3.2 3.2 0 0 0 12.6 2a1.2 1.2 0 0 0-1.08.67L8.25 9.8z"/>',
  },
  {
    id: 'sparkles',
    label: 'Unggulan',
    svgInner:
      '<path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/><path d="M5 3v4"/><path d="M19 17v4"/><path d="M3 5h4"/><path d="M17 19h4"/>',
    svgFillInner:
      '<path d="M12 2.2 14.3 9.7 21.8 12l-7.5 2.3L12 21.8l-2.3-7.5L2.2 12l7.5-2.3L12 2.2z"/><path d="M5.2 2.4 6 4.8l2.4.8L6 6.4l-.8 2.4-.8-2.4-2.4-.8 2.4-.8.8-2.4z"/><path d="M18.8 15.2l.8 2.4 2.4.8-2.4.8-.8 2.4-.8-2.4-2.4-.8 2.4-.8.8-2.4z"/>',
  },
  {
    id: 'flame',
    label: 'Trending',
    svgInner:
      '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    svgFillInner:
      '<path fill-rule="evenodd" clip-rule="evenodd" d="M12.35 2.13a.85.85 0 0 0-1.22.58c-.44 2.02-1.82 3.1-3.1 4.18-1.57 1.32-3.28 2.75-3.28 6.11a7.25 7.25 0 0 0 14.5 0c0-3.2-1.62-5.58-3.44-7.39-1.15-1.14-2.42-2.2-3.46-3.48zM12 18.25a2.75 2.75 0 0 1-2.75-2.75c0-1.3.96-2.48 2.15-3.4.35-.27.85-.27 1.2 0 1.19.92 2.15 2.1 2.15 3.4A2.75 2.75 0 0 1 12 18.25z"/>',
  },
  {
    id: 'zap',
    label: 'Kilat',
    svgInner: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    svgFillInner:
      '<path d="M13.68 2.15a1.1 1.1 0 0 0-1.92-.43L3.16 12.1a1.1 1.1 0 0 0 .85 1.8h6.25l-.94 7.95a1.1 1.1 0 0 0 1.94.83l8.58-10.78a1.1 1.1 0 0 0-.86-1.78h-6.24l.94-7.97z"/>',
  },
  {
    id: 'rocket',
    label: 'Roket',
    svgInner:
      '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>',
    svgFillInner:
      '<path fill-rule="evenodd" clip-rule="evenodd" d="M21.45 2.55a1 1 0 0 0-.9-.26C15.5 3.1 11.7 5.75 9.6 8.6L5.5 9.2a2 2 0 0 0-1.56 1.28l-.84 2.1a1 1 0 0 0 .78 1.35l3.08.45 2.66 2.66.45 3.08a1 1 0 0 0 1.35.78l2.1-.84a2 2 0 0 0 1.28-1.56l.6-4.1c2.85-2.1 5.5-5.9 6.31-10.95a1 1 0 0 0-.26-.9zM16 7a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z"/><path d="M4.6 16.6a2.3 2.3 0 0 1 2.8 2.8c-.95 1.2-4.15 1.85-4.65 1.85 0-.5.65-3.7 1.85-4.65z"/>',
  },
  {
    id: 'crown',
    label: 'VIP',
    svgInner:
      '<path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14"/>',
    svgFillInner:
      '<path d="M12 3.2a1.2 1.2 0 0 0-1.08.67L8.1 9.5 3.65 5.45a1.2 1.2 0 0 0-1.98 1.15L3.9 16.5A2 2 0 0 0 5.85 18h12.3a2 2 0 0 0 1.95-1.5l2.23-9.9a1.2 1.2 0 0 0-1.98-1.15L15.9 9.5l-2.82-5.63A1.2 1.2 0 0 0 12 3.2z"/><rect x="4.5" y="19.5" width="15" height="2.2" rx="1.1"/>',
  },
  {
    id: 'graduation-cap',
    label: 'Pelatihan',
    svgInner:
      '<path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>',
    svgFillInner:
      '<path d="M12 3.5 1.75 8.75 12 14l8.25-4.23V16a1 1 0 1 0 2 0V8.75L12 3.5z"/><path d="M5.5 12.6v4.15c0 .7.38 1.35.98 1.72C8.05 19.45 10 20 12 20s3.95-.55 5.52-1.53c.6-.37.98-1.02.98-1.72V12.6L12 15.95 5.5 12.6z"/>',
  },
  {
    id: 'award',
    label: 'Sertifikat',
    svgInner:
      '<path d="m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526"/><circle cx="12" cy="8" r="6"/>',
    svgFillInner:
      '<circle cx="12" cy="8.5" r="6.25"/><path d="M7.95 14.35 6.8 21.1a.8.8 0 0 0 1.26.78L12 19.15l3.94 2.73a.8.8 0 0 0 1.26-.78l-1.15-6.75a7.8 7.8 0 0 1-8.1 0z"/>',
  },
  {
    id: 'trophy',
    label: 'Juara',
    svgInner:
      '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
    svgFillInner:
      '<path d="M6.5 2.5A1.5 1.5 0 0 0 5 4h-.5a3.5 3.5 0 0 0 0 7H6a6.5 6.5 0 0 0 5 5.42V19H8a2 2 0 0 0-2 2v1h12v-1a2 2 0 0 0-2-2h-3v-2.58A6.5 6.5 0 0 0 18 11h1.5a3.5 3.5 0 0 0 0-7H19a1.5 1.5 0 0 0-1.5-1.5h-11zm-2 3.5H5v3h-.5a1.5 1.5 0 1 1 0-3zm14.5 0h.5a1.5 1.5 0 1 1 0 3H19V6z"/>',
  },
  {
    id: 'calendar',
    label: 'Jadwal',
    svgInner:
      '<rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/>',
    svgFillInner:
      '<path d="M7.5 2a1 1 0 0 1 1 1v1h7V3a1 1 0 1 1 2 0v1H19a3 3 0 0 1 3 3v2H2V7a3 3 0 0 1 3-3h1.5V3a1 1 0 0 1 1-1z"/><path fill-rule="evenodd" clip-rule="evenodd" d="M2 11v8a3 3 0 0 0 3 3h14a3 3 0 0 0 3-3v-8H2zm5.5 3a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5zm4.5 0a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5z"/>',
  },
  {
    id: 'clock',
    label: 'Jam',
    svgInner: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    svgFillInner:
      '<path fill-rule="evenodd" clip-rule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 5a1 1 0 1 0-2 0v5a1 1 0 0 0 .55.89l3.5 1.75a1 1 0 1 0 .9-1.78L13 11.38V7z"/>',
  },
  {
    id: 'users',
    label: 'Grup',
    svgInner:
      '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    svgFillInner:
      '<circle cx="9" cy="7.5" r="4"/><path d="M2 19.5A4.5 4.5 0 0 1 6.5 15h5a4.5 4.5 0 0 1 4.5 4.5v1a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-1z"/><circle cx="17" cy="8.5" r="3"/><path d="M17.5 14.2a4.5 4.5 0 0 1 4.5 4.5v1.8a1 1 0 0 1-1 1h-3.2a6.4 6.4 0 0 0-.3-7.3z"/>',
  },
  {
    id: 'user',
    label: 'Profil',
    svgInner:
      '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    svgFillInner:
      '<circle cx="12" cy="7.5" r="4.5"/><path d="M4 19.5A5.5 5.5 0 0 1 9.5 14h5a5.5 5.5 0 0 1 5.5 5.5v.8a1.2 1.2 0 0 1-1.2 1.2H5.2A1.2 1.2 0 0 1 4 20.3v-.8z"/>',
  },
  {
    id: 'user-circle',
    label: 'Akun',
    svgInner:
      '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="10" r="3"/><path d="M7 20.662V19a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1.662"/>',
    svgFillInner:
      '<path fill-rule="evenodd" clip-rule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 4.5a3.25 3.25 0 1 0 0 6.5 3.25 3.25 0 0 0 0-6.5zm-5.6 11.7a7.9 7.9 0 0 0 11.2 0 5.5 5.5 0 0 0-11.2 0z"/>',
  },
  {
    id: 'shield-check',
    label: 'Aman',
    svgInner:
      '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    svgFillInner:
      '<path fill-rule="evenodd" clip-rule="evenodd" d="M12.76 2.28a1.2 1.2 0 0 0-1.52 0C9.5 3.8 7 5 5 5a1.5 1.5 0 0 0-1.5 1.5V13c0 5.3 3.7 7.9 8.15 9.4a1.2 1.2 0 0 0 .7 0C16.8 20.9 20.5 18.3 20.5 13V6.5A1.5 1.5 0 0 0 19 5c-2 0-4.5-1.2-6.24-2.72zm3.45 7.93a1 1 0 0 0-1.42-1.42L11 12.59l-1.79-1.8a1 1 0 1 0-1.42 1.42l2.5 2.5a1 1 0 0 0 1.42 0l4.5-4.5z"/>',
  },
  {
    id: 'badge-check',
    label: 'Verified',
    svgInner:
      '<path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/><path d="m9 12 2 2 4-4"/>',
    svgFillInner:
      '<path fill-rule="evenodd" clip-rule="evenodd" d="M8.63 3.85a4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.78 4.78 4 4 0 0 1-6.74 0 4 4 0 0 1-4.78-4.78 4 4 0 0 1 0-6.74 4 4 0 0 1 4.78-4.78zm7.08 6.86a1 1 0 0 0-1.42-1.42L11 12.59l-1.29-1.3a1 1 0 1 0-1.42 1.42l2 2a1 1 0 0 0 1.42 0l4-4z"/>',
  },
  {
    id: 'check-circle',
    label: 'Selesai',
    svgInner:
      '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    svgFillInner:
      '<path fill-rule="evenodd" clip-rule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4.21 8.21a1 1 0 0 0-1.42-1.42L11 12.59l-1.79-1.8a1 1 0 1 0-1.42 1.42l2.5 2.5a1 1 0 0 0 1.42 0l4.5-4.5z"/>',
  },
  {
    id: 'bell',
    label: 'Notif',
    svgInner:
      '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    svgFillInner:
      '<path d="M12 2a7 7 0 0 0-7 7c0 3.85-.95 5.95-2.08 7.22A1.2 1.2 0 0 0 3.82 18.2h16.36a1.2 1.2 0 0 0 .9-1.98C19.95 14.95 19 12.85 19 9a7 7 0 0 0-7-7z"/><path d="M9.55 19.6a2.6 2.6 0 0 0 4.9 0h-4.9z"/>',
  },
  {
    id: 'info',
    label: 'Info',
    svgInner: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    svgFillInner:
      '<path fill-rule="evenodd" clip-rule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 5a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5zm-1 4.75a1 1 0 1 1 2 0v4.5a1 1 0 1 1-2 0v-4.5z"/>',
  },
  {
    id: 'help-circle',
    label: 'Bantuan',
    svgInner:
      '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
    svgFillInner:
      '<path fill-rule="evenodd" clip-rule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-3.5 7.6a3.5 3.5 0 0 1 6.72 1.4c0 1.48-.94 2.32-1.8 2.86-.3.19-.42.32-.42.54a1 1 0 1 1-2 0c0-1.15.69-1.8 1.35-2.22.58-.37.87-.7.87-1.18a1.5 1.5 0 1 0-2.92-.48 1 1 0 1 1-1.8-.92zM12 15.8a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z"/>',
  },
  {
    id: 'eye',
    label: 'Lihat',
    svgInner:
      '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    svgFillInner:
      '<path fill-rule="evenodd" clip-rule="evenodd" d="M12 4.5C5.2 4.5 1.8 10.7 1.6 11.1a1.9 1.9 0 0 0 0 1.8C1.8 13.3 5.2 19.5 12 19.5s10.2-6.2 10.4-6.6a1.9 1.9 0 0 0 0-1.8C22.2 10.7 18.8 4.5 12 4.5zm0 3.75a3.75 3.75 0 1 0 0 7.5 3.75 3.75 0 0 0 0-7.5z"/><circle cx="12" cy="12" r="1.75"/>',
  },
  {
    id: 'lock',
    label: 'Kunci',
    svgInner:
      '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    svgFillInner:
      '<path fill-rule="evenodd" clip-rule="evenodd" d="M12 2a5.5 5.5 0 0 0-5.5 5.5V10H5.5A2.5 2.5 0 0 0 3 12.5v7A2.5 2.5 0 0 0 5.5 22h13a2.5 2.5 0 0 0 2.5-2.5v-7A2.5 2.5 0 0 0 18.5 10h-1V7.5A5.5 5.5 0 0 0 12 2zm-3.5 8V7.5a3.5 3.5 0 1 1 7 0V10h-7zm3.5 4.25a1.5 1.5 0 0 0-.75 2.8v1.2a.75.75 0 0 0 1.5 0v-1.2a1.5 1.5 0 0 0-.75-2.8z"/>',
  },
  {
    id: 'key',
    label: 'Akses',
    svgInner:
      '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>',
    svgFillInner:
      '<path fill-rule="evenodd" clip-rule="evenodd" d="M21.45 2.55a1.5 1.5 0 0 0-2.12 0l-7.9 7.9a6 6 0 1 0 2.12 2.12l2.2-2.2 1.8 1.8a1.2 1.2 0 0 0 1.7 0l1.9-1.9a1.2 1.2 0 0 0 0-1.7l-1.8-1.8 2.1-2.1a1.5 1.5 0 0 0 0-2.12zM7.8 13.7a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/>',
  },
  {
    id: 'wifi',
    label: 'Online',
    svgInner:
      '<path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" x2="12.01" y1="20" y2="20"/>',
    svgFillInner:
      '<path d="M12 4.5a15.2 15.2 0 0 0-10.74 4.44 1.3 1.3 0 0 0 1.84 1.84 12.6 12.6 0 0 1 17.8 0 1.3 1.3 0 0 0 1.84-1.84A15.2 15.2 0 0 0 12 4.5z"/><path d="M12 9.8a9.8 9.8 0 0 0-6.95 2.88 1.3 1.3 0 0 0 1.84 1.84 7.2 7.2 0 0 1 10.22 0 1.3 1.3 0 0 0 1.84-1.84A9.8 9.8 0 0 0 12 9.8z"/><circle cx="12" cy="18.2" r="2.2"/>',
  },
  {
    id: 'sun',
    label: 'Terang',
    svgInner:
      '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
    svgFillInner:
      '<circle cx="12" cy="12" r="5"/><path d="M12 1.5a1.1 1.1 0 0 1 1.1 1.1v1.8a1.1 1.1 0 1 1-2.2 0V2.6A1.1 1.1 0 0 1 12 1.5zm0 17a1.1 1.1 0 0 1 1.1 1.1v1.8a1.1 1.1 0 1 1-2.2 0v-1.8a1.1 1.1 0 0 1 1.1-1.1zM1.5 12a1.1 1.1 0 0 1 1.1-1.1h1.8a1.1 1.1 0 1 1 0 2.2H2.6A1.1 1.1 0 0 1 1.5 12zm17 0a1.1 1.1 0 0 1 1.1-1.1h1.8a1.1 1.1 0 1 1 0 2.2h-1.8a1.1 1.1 0 0 1-1.1-1.1zM4.6 4.6a1.1 1.1 0 0 1 1.55 0l1.28 1.28a1.1 1.1 0 1 1-1.56 1.56L4.6 6.15a1.1 1.1 0 0 1 0-1.55zm11.97 11.97a1.1 1.1 0 0 1 1.56 0l1.27 1.28a1.1 1.1 0 1 1-1.55 1.55l-1.28-1.27a1.1 1.1 0 0 1 0-1.56zm2.83-11.97a1.1 1.1 0 0 1 0 1.55l-1.27 1.28a1.1 1.1 0 1 1-1.56-1.56l1.28-1.27a1.1 1.1 0 0 1 1.55 0zM7.43 16.57a1.1 1.1 0 0 1 0 1.56L6.15 19.4a1.1 1.1 0 1 1-1.55-1.55l1.27-1.28a1.1 1.1 0 0 1 1.56 0z"/>',
  },
  {
    id: 'moon',
    label: 'Malam',
    svgInner: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    svgFillInner:
      '<path d="M21.05 14.55a1 1 0 0 0-1.18-.24 7.2 7.2 0 0 1-9.18-9.18 1 1 0 0 0-1.16-1.35A9.75 9.75 0 1 0 21.22 15.7a1 1 0 0 0-.17-1.15z"/>',
  },
  {
    id: 'globe',
    label: 'Web',
    svgInner:
      '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
    svgFillInner:
      '<path fill-rule="evenodd" clip-rule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM4.2 11a8 8 0 0 1 5.05-6.4A15.6 15.6 0 0 0 7.6 11H4.2zm5.15 0a13.7 13.7 0 0 1 2.65-6.65A13.7 13.7 0 0 1 14.65 11h-5.3zm7.05 0a15.6 15.6 0 0 0-1.65-6.4A8 8 0 0 1 19.8 11h-3.4zm3.4 2a8 8 0 0 1-5.05 6.4 15.6 15.6 0 0 0 1.65-6.4h3.4zm-5.15 0A13.7 13.7 0 0 1 12 19.65 13.7 13.7 0 0 1 9.35 13h5.3zm-7.05 0a15.6 15.6 0 0 0 1.65 6.4A8 8 0 0 1 4.2 13h3.4z"/>',
  },
  {
    id: 'share-2',
    label: 'Bagikan',
    svgInner:
      '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/>',
    svgFillInner:
      '<path d="M18 2a3.25 3.25 0 0 0-3.16 4l-6 3.5a3.25 3.25 0 1 0 0 5l6 3.5a3.25 3.25 0 1 0 1.01-1.73l-6-3.5c.09-.24.15-.5.15-.77s-.06-.53-.15-.77l6-3.5A3.25 3.25 0 1 0 18 2z"/>',
  },
  {
    id: 'download',
    label: 'Unduh',
    svgInner:
      '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
    svgFillInner:
      '<path d="M12 2.5a1.25 1.25 0 0 1 1.25 1.25v7.9l2.45-2.45a1.2 1.2 0 1 1 1.7 1.7l-4.55 4.55a1.2 1.2 0 0 1-1.7 0L6.6 10.9a1.2 1.2 0 0 1 1.7-1.7l2.45 2.45v-7.9A1.25 1.25 0 0 1 12 2.5z"/><path d="M3 15.5a1.25 1.25 0 0 1 2.5 0v2.75a.75.75 0 0 0 .75.75h11.5a.75.75 0 0 0 .75-.75V15.5a1.25 1.25 0 0 1 2.5 0v2.75A3.25 3.25 0 0 1 17.75 21.5H6.25A3.25 3.25 0 0 1 3 18.25V15.5z"/>',
  },
  {
    id: 'external-link',
    label: 'Tautan',
    svgInner:
      '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    svgFillInner:
      '<path d="M14.5 2.5a1.1 1.1 0 1 0 0 2.2h3.25l-7.53 7.52a1.1 1.1 0 1 0 1.56 1.56l7.52-7.53V9.5a1.1 1.1 0 1 0 2.2 0v-6a1 1 0 0 0-1-1h-6z"/><path d="M5.5 5.5A3 3 0 0 0 2.5 8.5v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V13a1.1 1.1 0 1 0-2.2 0v5.5a.8.8 0 0 1-.8.8h-10a.8.8 0 0 1-.8-.8v-10a.8.8 0 0 1 .8-.8H11a1.1 1.1 0 1 0 0-2.2H5.5z"/>',
  },
  {
    id: 'arrow-left',
    label: 'Kembali',
    svgInner: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
    svgFillInner:
      '<path d="M11.6 4.4a1.35 1.35 0 0 0-1.91 0L3.4 10.7a1.85 1.85 0 0 0 0 2.6l6.29 6.3a1.35 1.35 0 0 0 1.91-1.91l-4.34-4.34H19.5a1.35 1.35 0 1 0 0-2.7H7.26l4.34-4.34a1.35 1.35 0 0 0 0-1.91z"/>',
  },
  {
    id: 'chevron-left',
    label: 'Panah Kiri',
    svgInner: '<path d="m15 18-6-6 6-6"/>',
    svgFillInner:
      '<path d="M15.4 4.6a1.5 1.5 0 0 0-2.12 0L6.94 10.94a1.5 1.5 0 0 0 0 2.12l6.34 6.34a1.5 1.5 0 0 0 2.12-2.12L10.12 12l5.28-5.28a1.5 1.5 0 0 0 0-2.12z"/>',
  },
];

export const BUTTON_ICONS_MAP: Record<ButtonIconId, ButtonIconMeta> = BUTTON_ICON_LIST.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<ButtonIconId, ButtonIconMeta>
);

export function resolveButtonIcon(explicitIcon?: ButtonIconId, label?: string): ButtonIconId {
  if (explicitIcon) return explicitIcon;
  if (label && /whatsapp|wa\b/i.test(label)) {
    return 'whatsapp';
  }
  if (label && /chat|pesan|tanya|konsultasi|admin|cs/i.test(label)) {
    return 'message-circle';
  }
  if (label && /lokasi|maps|alamat|tempat|rute/i.test(label)) {
    return 'map-pin';
  }
  return 'none';
}

export function sanitizeIconUrl(raw?: string): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '';
  if (/^data:image\/(png|jpeg|jpg|gif|webp|svg\+xml);/i.test(trimmed)) {
    return trimmed;
  }
  return sanitizeExternalUrl(trimmed, '');
}

function escapeHtmlAttr(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function renderButtonIconSvgString(
  iconId: ButtonIconId,
  size = 16,
  iconUrl?: string,
  variant: ButtonIconStyle = 'outline'
): string {
  const safeUrl = sanitizeIconUrl(iconUrl);
  if (safeUrl) {
    return `<img src="${escapeHtmlAttr(safeUrl)}" alt="" referrerpolicy="no-referrer" style="width:${size}px; height:${size}px; object-fit:contain; flex-shrink:0; display:block;" />`;
  }
  if (!iconId || iconId === 'none') return '';
  const meta = BUTTON_ICONS_MAP[iconId];
  if (!meta) return '';
  if (variant === 'fill' && meta.svgFillInner) {
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="currentColor" stroke="none" style="flex-shrink: 0;" aria-hidden="true">${meta.svgFillInner}</svg>`;
  }
  if (!meta.svgInner) return '';
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink: 0;" aria-hidden="true">${meta.svgInner}</svg>`;
}
