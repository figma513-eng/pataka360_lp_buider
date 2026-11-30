import { THEMES } from '../data/presets.ts';
import { GRADIENT_PRESETS, type GradientPreset } from './gradientHelpers.ts';

export interface ColorSwatchItem {
  hex: string;
  name: string;
  category: 'accent' | 'surface' | 'dark' | 'saved';
}

export interface SavedCustomColor {
  id: string;
  hex: string;
  name: string;
  createdAt: number;
}

export interface SavedCustomGradient {
  id: string;
  name: string;
  color1: string;
  color2: string;
  color3?: string;
  angle: number;
  suggestedTextColor: string;
  createdAt: number;
}

interface StoredColorLibrary {
  colors: SavedCustomColor[];
  gradients: SavedCustomGradient[];
}

const STORAGE_KEY = 'lynk_pustaka_warna_v1';
const EVENT_NAME = 'lynk:color-library-updated';

/**
 * Normalizes a hex string (supports #RGB or #RRGGBB, with or without leading #).
 * Returns uppercase `#RRGGBB` or null if invalid.
 */
export function normalizeHexColor(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const clean = trimmed.startsWith('#') ? trimmed.slice(1) : trimmed;
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return `#${clean.toUpperCase()}`;
  }
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    const r = clean[0];
    const g = clean[1];
    const b = clean[2];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return null;
}

/**
 * Returns a safe `#RRGGBB` color string for `<input type="color">`.
 */
export function toSafeHexInput(raw?: string | null, fallback = '#0F172A'): string {
  return normalizeHexColor(raw) ?? normalizeHexColor(fallback) ?? '#0F172A';
}

/**
 * Computes relative luminance (0..1) to suggest readable foreground color.
 */
export function suggestContrastTextColor(hex: string): string {
  const norm = normalizeHexColor(hex);
  if (!norm) return '#FFFFFF';
  const r = parseInt(norm.slice(1, 3), 16) / 255;
  const g = parseInt(norm.slice(3, 5), 16) / 255;
  const b = parseInt(norm.slice(5, 7), 16) / 255;
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.62 ? '#0F172A' : '#FFFFFF';
}

function classifyColorHex(hex: string): 'accent' | 'surface' | 'dark' {
  const norm = normalizeHexColor(hex);
  if (!norm) return 'accent';
  const r = parseInt(norm.slice(1, 3), 16);
  const g = parseInt(norm.slice(3, 5), 16);
  const b = parseInt(norm.slice(5, 7), 16);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const sat = max === 0 ? 0 : (max - min) / max;
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

  if (lum >= 0.87) return 'surface';
  if (lum <= 0.28 && sat <= 0.45) return 'dark';
  if (sat <= 0.14) return lum > 0.55 ? 'surface' : 'dark';
  return 'accent';
}

/**
 * Curated UI & brand colors used across the builder interface and templates.
 */
const CORE_APP_COLORS: { hex: string; name: string }[] = [
  // Brand & UI Utama
  { hex: '#17243D', name: 'Biru Dongker' },
  { hex: '#00C98A', name: 'Hijau Utama' },
  { hex: '#00A873', name: 'Hijau Aksen' },
  { hex: '#059669', name: 'Zamrud' },
  { hex: '#10B981', name: 'Hijau Segar' },
  { hex: '#2563EB', name: 'Biru Cerah' },
  { hex: '#0284C7', name: 'Biru Langit' },
  { hex: '#4F46E5', name: 'Indigo' },
  { hex: '#7C3AED', name: 'Ungu' },
  { hex: '#E11D48', name: 'Merah Mawar' },
  { hex: '#DC2626', name: 'Merah Terang' },
  { hex: '#EA580C', name: 'Oranye Hangat' },
  { hex: '#F97316', name: 'Oranye Cerah' },
  { hex: '#D97706', name: 'Amber Emas' },
  { hex: '#EAB308', name: 'Kuning Emas' },
  { hex: '#0D9488', name: 'Toska' },
  // Netral & Latar
  { hex: '#FFFFFF', name: 'Putih' },
  { hex: '#F8FAFC', name: 'Abu Sangat Muda' },
  { hex: '#F4F7FB', name: 'Latar Lembut' },
  { hex: '#F1F5F9', name: 'Abu Muda' },
  { hex: '#E2E8F0', name: 'Garis Abu' },
  { hex: '#DCE5EF', name: 'Garis Biru Muda' },
  { hex: '#94A3B8', name: 'Abu Sedang' },
  { hex: '#51637D', name: 'Abu Teks' },
  { hex: '#334155', name: 'Abu Tua' },
  { hex: '#1E293B', name: 'Gelap Slate' },
  { hex: '#0F172A', name: 'Hitam Slate' },
  { hex: '#000000', name: 'Hitam Pekat' },
];

let cachedAppSolidColors: ColorSwatchItem[] | null = null;

/**
 * Aggregates every unique solid color defined across THEMES, GRADIENT_PRESETS,
 * and core UI palettes in the application.
 */
export function getAllAppSolidColors(): ColorSwatchItem[] {
  if (cachedAppSolidColors) return cachedAppSolidColors;

  const seen = new Map<string, ColorSwatchItem>();
  const add = (rawHex: string | undefined, name: string) => {
    const hex = normalizeHexColor(rawHex);
    if (!hex || seen.has(hex)) return;
    seen.set(hex, {
      hex,
      name,
      category: classifyColorHex(hex),
    });
  };

  for (const item of CORE_APP_COLORS) {
    add(item.hex, item.name);
  }

  for (const theme of THEMES) {
    add(theme.accentColor, `${theme.name} (Aksen)`);
    add(theme.canvasBg, `${theme.name} (Latar)`);
    add(theme.cardBg, `${theme.name} (Kartu)`);
    add(theme.textColor, `${theme.name} (Teks)`);
    add(theme.borderColor, `${theme.name} (Garis)`);
  }

  for (const gp of GRADIENT_PRESETS) {
    add(gp.color1, `${gp.name} 1`);
    add(gp.color2, `${gp.name} 2`);
    if (gp.color3) add(gp.color3, `${gp.name} 3`);
  }

  cachedAppSolidColors = Array.from(seen.values());
  return cachedAppSolidColors;
}

export function getAllAppGradients(): GradientPreset[] {
  return GRADIENT_PRESETS;
}

function readStorage(): StoredColorLibrary {
  if (typeof window === 'undefined') return { colors: [], gradients: [] };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { colors: [], gradients: [] };
    const parsed = JSON.parse(raw) as Partial<StoredColorLibrary>;
    const colors = Array.isArray(parsed.colors)
      ? parsed.colors.filter(
          (c): c is SavedCustomColor =>
            Boolean(c && typeof c.hex === 'string' && normalizeHexColor(c.hex))
        )
      : [];
    const gradients = Array.isArray(parsed.gradients)
      ? parsed.gradients.filter(
          (g): g is SavedCustomGradient =>
            Boolean(
              g &&
                typeof g.color1 === 'string' &&
                typeof g.color2 === 'string' &&
                normalizeHexColor(g.color1) &&
                normalizeHexColor(g.color2)
            )
        )
      : [];
    return { colors, gradients };
  } catch {
    return { colors: [], gradients: [] };
  }
}

function writeStorage(next: StoredColorLibrary): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(EVENT_NAME));
  } catch {
    // ignore quota errors
  }
}

export function getSavedCustomColors(): SavedCustomColor[] {
  return readStorage().colors;
}

export function getSavedCustomGradients(): SavedCustomGradient[] {
  return readStorage().gradients;
}

export function saveCustomColor(rawHex: string, customName?: string): SavedCustomColor | null {
  const hex = normalizeHexColor(rawHex);
  if (!hex) return null;
  const store = readStorage();
  const existing = store.colors.find((c) => c.hex.toUpperCase() === hex);
  if (existing) return existing;
  const item: SavedCustomColor = {
    id: `clr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    hex,
    name: customName?.trim() || hex,
    createdAt: Date.now(),
  };
  writeStorage({ ...store, colors: [item, ...store.colors].slice(0, 60) });
  return item;
}

export function removeCustomColor(id: string): void {
  const store = readStorage();
  writeStorage({
    ...store,
    colors: store.colors.filter((c) => c.id !== id),
  });
}

export function saveCustomGradient(payload: {
  name?: string;
  color1: string;
  color2: string;
  color3?: string;
  angle?: number;
}): SavedCustomGradient | null {
  const c1 = normalizeHexColor(payload.color1);
  const c2 = normalizeHexColor(payload.color2);
  const c3 = payload.color3 ? normalizeHexColor(payload.color3) ?? undefined : undefined;
  if (!c1 || !c2) return null;
  const angle = Number.isFinite(payload.angle) ? Math.round(payload.angle!) : 135;
  const store = readStorage();
  const duplicate = store.gradients.find(
    (g) => g.color1 === c1 && g.color2 === c2 && (g.color3 ?? '') === (c3 ?? '') && g.angle === angle
  );
  if (duplicate) return duplicate;
  const item: SavedCustomGradient = {
    id: `grd_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name: payload.name?.trim() || `Gradasi ${store.gradients.length + 1}`,
    color1: c1,
    color2: c2,
    color3: c3,
    angle,
    suggestedTextColor: suggestContrastTextColor(c1),
    createdAt: Date.now(),
  };
  writeStorage({ ...store, gradients: [item, ...store.gradients].slice(0, 40) });
  return item;
}

export function removeCustomGradient(id: string): void {
  const store = readStorage();
  writeStorage({
    ...store,
    gradients: store.gradients.filter((g) => g.id !== id),
  });
}

export function subscribeColorLibrary(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => listener();
  window.addEventListener(EVENT_NAME, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(EVENT_NAME, handler);
    window.removeEventListener('storage', handler);
  };
}
