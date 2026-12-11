import React, { useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Upload,
  X,
} from 'lucide-react';
import type {
  BlockContent,
  BuilderBlock,
  ProductElementKey,
  ProductElementTypoKey,
  ProductElementTypoOverride,
  ProductElementsConfig,
} from '../../types/builder';
import type { EditableCanvasProduct } from '../../utils/canvasProductEditor';
import {
  ALL_PRODUCT_ELEMENT_KEYS,
  PRODUCT_TYPO_ELEMENT_OPTIONS,
  buildProductElementTogglePatch,
  resolveProductElementsVisibility,
} from '../../utils/productElements';

export interface UnifiedProductDetailElementsEditorProps {
  product: EditableCanvasProduct;
  block: BuilderBlock | null;
  managedCategories: Array<{ name: string }>;
  onPatchProduct: (patch: Partial<EditableCanvasProduct>) => void;
  onPatchBlockContent: (patch: Partial<BlockContent>) => void;
  onTriggerUploadPhoto: () => void;
  onRequestAddCategory: () => void;
  onOpenOrderHubTab?: (
    tab: 'produk' | 'wa' | 'checkout' | 'jalur' | 'kapsul' | 'terhubung' | 'catatan_stok'
  ) => void;
  onSaveToDatabase?: () => Promise<{ ok: boolean; error?: string } | void>;
  isSavingProject?: boolean;
}

interface TypoHeadingPreset {
  id: string;
  label: string;
  shortLabel: string;
  fontSize?: number;
  fontWeightCss?: '400' | '500' | '600' | '700' | '800';
}

const TYPO_HEADING_PRESETS: TypoHeadingPreset[] = [
  { id: 'auto', label: 'Otomatis', shortLabel: 'Auto' },
  { id: 'h1', label: 'H1 · Besar (24px)', shortLabel: 'H1', fontSize: 24, fontWeightCss: '700' },
  { id: 'h2', label: 'H2 · Judul (20px)', shortLabel: 'H2', fontSize: 20, fontWeightCss: '700' },
  { id: 'h3', label: 'H3 · Subjudul (17px)', shortLabel: 'H3', fontSize: 17, fontWeightCss: '600' },
  { id: 'h4', label: 'H4 · Sedang (15px)', shortLabel: 'H4', fontSize: 15, fontWeightCss: '600' },
  { id: 'body', label: 'Body · Normal (13px)', shortLabel: 'Body', fontSize: 13, fontWeightCss: '400' },
  { id: 'small', label: 'Kecil · Label (11px)', shortLabel: 'Kecil', fontSize: 11, fontWeightCss: '500' },
];

function inferPresetId(fontSize?: number): string {
  if (typeof fontSize !== 'number' || !Number.isFinite(fontSize) || fontSize <= 0) return 'auto';
  const exact = TYPO_HEADING_PRESETS.find((p) => p.fontSize === fontSize);
  if (exact) return exact.id;
  if (fontSize >= 22) return 'h1';
  if (fontSize >= 19) return 'h2';
  if (fontSize >= 16) return 'h3';
  if (fontSize >= 14) return 'h4';
  if (fontSize >= 12) return 'body';
  return 'small';
}

function ElementSwitch({
  checked,
  label,
  onToggle,
  size = 'md',
}: {
  checked: boolean;
  label: string;
  onToggle: () => void;
  size?: 'sm' | 'md';
}) {
  const isSm = size === 'sm';
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={`Toggle ${label}`}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      className={`relative inline-flex shrink-0 items-center rounded-full transition-colors cursor-pointer ${
        isSm ? 'h-4 w-7' : 'h-4.5 w-8'
      } ${checked ? 'bg-[#1F8A7F]' : 'bg-[#CBD5E1]'}`}
    >
      <span
        className={`inline-block transform rounded-full bg-white shadow transition-transform ${
          isSm
            ? `h-3 w-3 ${checked ? 'translate-x-3.5' : 'translate-x-0.5'}`
            : `h-3.5 w-3.5 ${checked ? 'translate-x-4' : 'translate-x-0.5'}`
        }`}
      />
    </button>
  );
}

/** Teal mockup range slider: solid #1F8A7F fill + solid teal circular thumb + optional reset button */
function CleanRangeSlider({
  value,
  min,
  max,
  step = 1,
  unit = 'px',
  label,
  defaultValue,
  onReset,
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  label?: string;
  defaultValue?: number;
  onReset?: () => void;
  onChange: (next: number) => void;
}) {
  const clamped = Math.max(min, Math.min(max, Number.isFinite(value) ? value : min));
  const pct = max > min ? ((clamped - min) / (max - min)) * 100 : 0;
  const isModified = defaultValue !== undefined ? clamped !== defaultValue : true;

  return (
    <div className="flex items-center gap-2.5 flex-1 min-w-0">
      {label && (
        <span className="text-[11px] font-semibold text-[#5B708B] shrink-0 whitespace-nowrap">
          {label}
        </span>
      )}
      <div className="relative flex-1 h-5 flex items-center min-w-[72px]">
        <div className="w-full h-1.5 rounded-full bg-[#E5ECEF] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#1F8A7F] transition-[width] duration-75"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-[#1F8A7F] ring-2 ring-white shadow-xs"
          style={{ left: `${pct}%` }}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={clamped}
          aria-label={label || 'Ukuran'}
          onChange={(e) => onChange(Number(e.target.value))}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
      </div>
      <span className="text-[11px] font-bold text-[#17243D] tabular-nums shrink-0 min-w-[36px] text-right">
        {clamped}
        {unit}
      </span>
      {onReset && (
        <button
          type="button"
          title="Reset ke bawaan"
          onClick={onReset}
          disabled={!isModified}
          className={`inline-flex items-center justify-center w-6 h-6 rounded-md border bg-white shrink-0 transition-colors ${
            isModified
              ? 'border-[#DCE5EF] text-[#51637D] hover:text-[#1F8A7F] hover:border-[#1F8A7F] cursor-pointer'
              : 'border-[#E6EEF2] text-[#CBD5E1] cursor-default'
          }`}
        >
          <RotateCcw className="w-3 h-3" />
        </button>
      )}
    </div>
  );
}

/** Clean rounded heading dropdown with teal active state */
function HeadingPresetDropdown({
  activeId,
  onSelect,
}: {
  activeId: string;
  onSelect: (preset: TypoHeadingPreset) => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [open]);

  const current =
    TYPO_HEADING_PRESETS.find((p) => p.id === activeId) ?? TYPO_HEADING_PRESETS[0];

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex items-center justify-between gap-1.5 h-7 min-w-[68px] px-2 rounded-lg border text-[11px] font-semibold transition-all cursor-pointer bg-white ${
          open
            ? 'border-[#1F8A7F] ring-2 ring-[#1F8A7F]/20 text-[#17243D]'
            : 'border-[#DCE5EF] hover:border-[#94A3B8] text-[#17243D]'
        }`}
      >
        <span>{current.shortLabel}</span>
        {open ? (
          <ChevronUp className="w-3 h-3 text-[#64748B]" />
        ) : (
          <ChevronDown className="w-3 h-3 text-[#64748B]" />
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-1 w-40 rounded-xl border border-[#DCE5EF] bg-white shadow-lg py-1 z-40">
          {TYPO_HEADING_PRESETS.map((preset) => {
            const isActive = preset.id === activeId;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  onSelect(preset);
                  setOpen(false);
                }}
                className={`w-full px-2.5 py-1.5 text-left text-[11px] font-medium flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#E6F4F2] text-[#1F8A7F] font-semibold'
                    : 'text-[#334155] hover:bg-[#F8FAFC]'
                }`}
              >
                <span className="truncate">{preset.label}</span>
                {isActive && <Check className="w-3 h-3 text-[#1F8A7F] shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function AlignIconGroup({
  value,
  inherited,
  onChange,
}: {
  value?: 'left' | 'center' | 'right';
  inherited?: 'left' | 'center' | 'right';
  onChange: (next?: 'left' | 'center' | 'right') => void;
}) {
  const options: Array<{
    id: 'left' | 'center' | 'right';
    label: string;
    Icon: typeof AlignLeft;
  }> = [
    { id: 'left', label: 'Rata Kiri', Icon: AlignLeft },
    { id: 'center', label: 'Rata Tengah', Icon: AlignCenter },
    { id: 'right', label: 'Rata Kanan', Icon: AlignRight },
  ];

  return (
    <div
      role="group"
      aria-label="Perataan teks"
      className="inline-flex items-center rounded-lg border border-[#DCE5EF] bg-white p-0.5 shrink-0"
    >
      {options.map(({ id, label, Icon }) => {
        const isExplicit = value === id;
        const isInherited = !value && inherited === id;
        return (
          <button
            key={id}
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={isExplicit || isInherited}
            onClick={() => onChange(isExplicit ? undefined : id)}
            className={`inline-flex items-center justify-center w-6 h-6 rounded-md transition-colors cursor-pointer ${
              isExplicit
                ? 'bg-[#1F8A7F] text-white shadow-2xs'
                : isInherited
                ? 'bg-[#E6F4F2] text-[#1F8A7F]'
                : 'text-[#64748B] hover:text-[#17243D] hover:bg-[#F1F5F9]'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
          </button>
        );
      })}
    </div>
  );
}

const TYPO_COLOR_SWATCHES: string[] = [
  '#0F172A',
  '#334155',
  '#64748B',
  '#FFFFFF',
  '#1F8A7F',
  '#059669',
  '#2563EB',
  '#7C3AED',
  '#DC2626',
  '#EA580C',
  '#D97706',
  '#DB2777',
];

function isValidHexColor(val: string): boolean {
  return /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(val.trim());
}

function ColorPickerBox({
  value,
  onChange,
}: {
  value?: string;
  onChange: (next?: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [hexDraft, setHexDraft] = useState(value ?? '');
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setHexDraft(value ?? '');
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [open]);

  const activeColor = value?.trim() || '';
  const nativePickerValue = isValidHexColor(activeColor)
    ? activeColor.length === 4
      ? `#${activeColor[1]}${activeColor[1]}${activeColor[2]}${activeColor[2]}${activeColor[3]}${activeColor[3]}`
      : activeColor
    : '#1F8A7F';

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        title={activeColor ? `Warna teks (${activeColor})` : 'Pilih warna teks'}
        aria-label="Pilih warna teks"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex items-center justify-center w-7 h-7 p-1 rounded-lg border bg-white transition-all cursor-pointer ${
          open
            ? 'border-[#1F8A7F] ring-2 ring-[#1F8A7F]/20'
            : 'border-[#DCE5EF] hover:border-[#94A3B8]'
        }`}
      >
        <span
          aria-hidden="true"
          className="w-full h-full rounded-[4px] border border-black/15 block"
          style={
            activeColor
              ? { backgroundColor: activeColor }
              : {
                  background:
                    'conic-gradient(from 0deg, #EF4444, #F59E0B, #10B981, #3B82F6, #8B5CF6, #EF4444)',
                }
          }
        />
      </button>

      {open && (
        <div className="absolute right-0 mt-1 w-48 rounded-xl border border-[#DCE5EF] bg-white shadow-lg p-2.5 z-40 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] font-bold text-[#17243D]">Warna Teks</span>
            {activeColor && (
              <button
                type="button"
                onClick={() => {
                  onChange(undefined);
                  setOpen(false);
                }}
                className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#64748B] hover:text-[#1F8A7F] cursor-pointer"
              >
                <RotateCcw className="w-2.5 h-2.5" />
                <span>Auto</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-6 gap-1.5">
            {TYPO_COLOR_SWATCHES.map((hex) => {
              const isSelected = activeColor.toLowerCase() === hex.toLowerCase();
              return (
                <button
                  key={hex}
                  type="button"
                  title={hex}
                  aria-label={`Pilih warna ${hex}`}
                  onClick={() => onChange(hex)}
                  className={`w-6 h-6 rounded-md border transition-transform cursor-pointer ${
                    isSelected
                      ? 'ring-2 ring-[#1F8A7F] ring-offset-1 border-black/20 scale-105'
                      : 'border-black/15 hover:scale-105'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 pt-1 border-t border-[#EEF3F8]">
            <label
              title="Pilih warna kustom"
              className="relative w-7 h-7 rounded-md border border-[#DCE5EF] overflow-hidden shrink-0 cursor-pointer"
              style={{ backgroundColor: nativePickerValue }}
            >
              <input
                type="color"
                value={nativePickerValue}
                aria-label="Pemilih warna kustom"
                onChange={(e) => onChange(e.target.value.toUpperCase())}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
            </label>
            <input
              type="text"
              value={hexDraft}
              onChange={(e) => {
                const raw = e.target.value;
                setHexDraft(raw);
                const trimmed = raw.trim();
                if (!trimmed) {
                  onChange(undefined);
                } else if (isValidHexColor(trimmed)) {
                  onChange(trimmed.toUpperCase());
                }
              }}
              placeholder="#0F172A"
              className="flex-1 min-w-0 h-7 px-2 rounded-md border border-[#DCE5EF] bg-[#F8FBFE] focus:bg-white text-[11px] font-mono text-[#17243D] outline-none focus:border-[#1F8A7F]"
            />
          </div>
        </div>
      )}
    </div>
  );
}

function SectionSaveButton({
  sectionId,
  savingSection,
  savedSection,
  disabled,
  onSave,
}: {
  sectionId: string;
  savingSection: string | null;
  savedSection: string | null;
  disabled?: boolean;
  onSave: (sectionId: string) => void;
}) {
  const isBusy = savingSection === sectionId || Boolean(disabled);
  const isSaved = savedSection === sectionId;

  return (
    <button
      type="button"
      onClick={() => onSave(sectionId)}
      disabled={isBusy}
      className={`w-full h-9 rounded-lg text-[12px] font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed ${
        isSaved
          ? 'bg-[#177A70] text-white'
          : 'bg-[#1F8A7F] hover:bg-[#177A70] text-white shadow-2xs active:scale-[0.99]'
      }`}
    >
      {isBusy ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
      ) : isSaved ? (
        <Check className="w-3.5 h-3.5" />
      ) : (
        <Save className="w-3.5 h-3.5" />
      )}
      <span>{isBusy ? 'Menyimpan...' : isSaved ? 'Tersimpan di Database' : 'Simpan'}</span>
    </button>
  );
}

export function UnifiedProductDetailElementsEditor({
  product,
  block,
  managedCategories,
  onPatchProduct,
  onPatchBlockContent,
  onTriggerUploadPhoto,
  onRequestAddCategory,
  onOpenOrderHubTab,
  onSaveToDatabase,
  isSavingProject = false,
}: UnifiedProductDetailElementsEditorProps) {
  type EditorMiniTab = 'foto' | 'utama' | 'harga' | 'opsi' | 'aksi';
  type UtamaField = 'title' | 'category' | 'description' | 'extraText';
  type HargaField = 'price' | 'comparePrice' | 'promoBadge';
  type OpsiField = 'variants' | 'stock' | 'shipping';
  type AksiField = 'rating' | 'quantity' | 'cta' | 'wishlist';

  const [activeTab, setActiveTab] = useState<EditorMiniTab>(
    product.supportsImage ? 'foto' : 'utama'
  );
  const [selectedUtama, setSelectedUtama] = useState<UtamaField>('title');
  const [selectedHarga, setSelectedHarga] = useState<HargaField>('price');
  const [selectedOpsi, setSelectedOpsi] = useState<OpsiField>(
    product.supportsVariants ? 'variants' : 'stock'
  );
  const [selectedAksi, setSelectedAksi] = useState<AksiField>('rating');
  const [savingSection, setSavingSection] = useState<string | null>(null);
  const [savedSection, setSavedSection] = useState<string | null>(null);

  const effectiveTab: EditorMiniTab =
    !product.supportsImage && activeTab === 'foto' ? 'utama' : activeTab;

  const c = block?.content ?? {};
  const pe: ProductElementsConfig = c.productElements ?? {};
  const vis = block
    ? resolveProductElementsVisibility(c, block.type)
    : {
        media: true,
        title: true,
        category: Boolean(product.category),
        description: true,
        extraText: Boolean(product.extraText),
        price: true,
        comparePrice: Boolean(product.comparePrice || product.originalPrice),
        promoBadge: Boolean(product.badge || product.promoBadge),
        variants: Boolean(product.variants),
        stock: Boolean(product.stockText),
        shipping: Boolean(product.shippingText),
        rating: Boolean(product.rating || product.reviewCountText),
        quantity: false,
        cta: true,
        wishlist: false,
      };

  const totalCount = ALL_PRODUCT_ELEMENT_KEYS.length;
  const activeCount = ALL_PRODUCT_ELEMENT_KEYS.filter((k) => vis[k]).length;
  const itemImageZoom =
    typeof product.imageZoom === 'number' && Number.isFinite(product.imageZoom)
      ? Math.max(50, Math.min(200, Math.round(product.imageZoom)))
      : 100;

  const toggleElement = (key: ProductElementKey) => {
    if (!block) return;
    onPatchBlockContent(buildProductElementTogglePatch(block, key, !vis[key]));
  };

  const patchTypo = (
    typoKey: ProductElementTypoKey,
    patch: Partial<ProductElementTypoOverride>
  ) => {
    if (!block) return;
    const prevTypo = pe.typography ?? {};
    const nextSlot: ProductElementTypoOverride = {
      ...(prevTypo[typoKey] ?? {}),
      ...patch,
    };
    onPatchBlockContent({
      productElements: {
        ...pe,
        connectBlockTypography: pe.connectBlockTypography ?? true,
        typography: {
          ...prevTypo,
          [typoKey]: nextSlot,
        },
      },
    });
  };

  const applyPreset = (mode: 'all' | 'compact' | 'reset') => {
    if (!block) return;
    if (mode === 'reset') {
      onPatchBlockContent({ productElements: undefined });
      return;
    }
    const nextShow: Partial<Record<ProductElementKey, boolean>> = {};
    ALL_PRODUCT_ELEMENT_KEYS.forEach((k) => {
      nextShow[k] =
        mode === 'all'
          ? true
          : k === 'media' || k === 'title' || k === 'price' || k === 'cta';
    });
    const ctaPatch = buildProductElementTogglePatch(block, 'cta', Boolean(nextShow.cta));
    onPatchBlockContent({
      ...ctaPatch,
      productElements: {
        ...pe,
        connectBlockTypography: true,
        show: nextShow,
      },
    });
  };

  const handleSave = async (sectionId: string) => {
    if (!onSaveToDatabase || savingSection || isSavingProject) return;
    setSavingSection(sectionId);
    setSavedSection(null);
    try {
      const res = await onSaveToDatabase();
      if (!res || res.ok) {
        setSavedSection(sectionId);
        window.setTimeout(() => {
          setSavedSection((curr) => (curr === sectionId ? null : curr));
        }, 2200);
      }
    } finally {
      setSavingSection(null);
    }
  };

  const renderTypoControls = (typoKey: ProductElementTypoKey) => {
    if (!block) return null;
    const opt =
      PRODUCT_TYPO_ELEMENT_OPTIONS.find((o) => o.key === typoKey) ??
      PRODUCT_TYPO_ELEMENT_OPTIONS[0];
    const slot = pe.typography?.[typoKey];
    const currentSize =
      typeof slot?.fontSize === 'number' && slot.fontSize > 0
        ? slot.fontSize
        : opt.defaultSize;
    const activePresetId = inferPresetId(slot?.fontSize);

    const inheritedAlign =
      pe.connectBlockTypography !== false ? block.style?.align : undefined;

    return (
      <div className="flex items-center gap-1.5 pt-1 flex-wrap sm:flex-nowrap">
        <CleanRangeSlider
          value={currentSize}
          min={opt.minSize}
          max={opt.maxSize}
          unit="px"
          onChange={(px) => patchTypo(typoKey, { fontSize: px })}
        />
        <AlignIconGroup
          value={slot?.align}
          inherited={inheritedAlign}
          onChange={(align) => patchTypo(typoKey, { align })}
        />
        <ColorPickerBox
          value={slot?.color}
          onChange={(color) => patchTypo(typoKey, { color })}
        />
        <HeadingPresetDropdown
          activeId={activePresetId}
          onSelect={(preset) => {
            if (preset.id === 'auto') {
              patchTypo(typoKey, { fontSize: undefined, fontWeightCss: undefined });
            } else {
              patchTypo(typoKey, {
                fontSize: preset.fontSize,
                fontWeightCss: preset.fontWeightCss,
              });
            }
          }}
        />
      </div>
    );
  };

  const utamaActive = (['title', 'category', 'description', 'extraText'] as ProductElementKey[]).filter(
    (k) => vis[k]
  ).length;
  const hargaActive = (['price', 'comparePrice', 'promoBadge'] as ProductElementKey[]).filter(
    (k) => vis[k]
  ).length;
  const opsiActive = (['variants', 'stock', 'shipping'] as ProductElementKey[]).filter(
    (k) => vis[k]
  ).length;
  const aksiActive = (['rating', 'quantity', 'cta', 'wishlist'] as ProductElementKey[]).filter(
    (k) => vis[k]
  ).length;

  const miniTabs: Array<{
    id: EditorMiniTab;
    label: string;
    active: number;
    total: number;
  }> = [
    ...(product.supportsImage
      ? [{ id: 'foto' as const, label: 'Foto', active: vis.media ? 1 : 0, total: 1 }]
      : []),
    { id: 'utama', label: 'Utama', active: utamaActive, total: 4 },
    { id: 'harga', label: 'Harga', active: hargaActive, total: 3 },
    { id: 'opsi', label: 'Stok', active: opsiActive, total: 3 },
    { id: 'aksi', label: 'Aksi', active: aksiActive, total: 4 },
  ];

  const utamaItems: Array<{ id: UtamaField; shortLabel: string; fullLabel: string; elementKey: ProductElementKey }> = [
    { id: 'title', shortLabel: 'Judul', fullLabel: 'Judul Produk', elementKey: 'title' },
    ...(product.supportsCategory
      ? [{ id: 'category' as const, shortLabel: 'Kategori', fullLabel: 'Kategori', elementKey: 'category' as const }]
      : []),
    ...(product.supportsDescription || product.supportsSubtitle
      ? [{ id: 'description' as const, shortLabel: 'Keterangan', fullLabel: 'Keterangan', elementKey: 'description' as const }]
      : []),
    { id: 'extraText', shortLabel: '+ Teks', fullLabel: '+ Teks', elementKey: 'extraText' },
  ];
  const activeUtama: UtamaField = utamaItems.some((item) => item.id === selectedUtama)
    ? selectedUtama
    : utamaItems[0].id;

  const hargaItems: Array<{ id: HargaField; shortLabel: string; fullLabel: string; elementKey: ProductElementKey }> = [
    { id: 'price', shortLabel: 'Harga', fullLabel: 'Harga Utama', elementKey: 'price' },
    ...(product.supportsOriginalPrice
      ? [{ id: 'comparePrice' as const, shortLabel: 'Coret', fullLabel: 'Harga Coret', elementKey: 'comparePrice' as const }]
      : []),
    ...(product.supportsBadge
      ? [{ id: 'promoBadge' as const, shortLabel: 'Promo', fullLabel: 'Badge Promo', elementKey: 'promoBadge' as const }]
      : []),
  ];
  const activeHarga: HargaField = hargaItems.some((item) => item.id === selectedHarga)
    ? selectedHarga
    : hargaItems[0].id;

  const opsiItems: Array<{ id: OpsiField; shortLabel: string; fullLabel: string; elementKey: ProductElementKey }> = [
    ...(product.supportsVariants
      ? [{ id: 'variants' as const, shortLabel: 'Varian', fullLabel: 'Varian', elementKey: 'variants' as const }]
      : []),
    { id: 'stock', shortLabel: 'Stok', fullLabel: 'Indikator Stok', elementKey: 'stock' },
    { id: 'shipping', shortLabel: 'Kirim', fullLabel: 'Info Pengiriman', elementKey: 'shipping' },
  ];
  const activeOpsi: OpsiField = opsiItems.some((item) => item.id === selectedOpsi)
    ? selectedOpsi
    : opsiItems[0].id;

  const aksiItems: Array<{ id: AksiField; shortLabel: string; fullLabel: string; elementKey: ProductElementKey }> = [
    { id: 'rating', shortLabel: 'Rating', fullLabel: 'Rating & Ulasan', elementKey: 'rating' },
    { id: 'quantity', shortLabel: 'Jumlah', fullLabel: 'Input Jumlah', elementKey: 'quantity' },
    { id: 'cta', shortLabel: 'Tombol', fullLabel: 'Tombol Utama', elementKey: 'cta' },
    { id: 'wishlist', shortLabel: 'Wishlist', fullLabel: 'Tombol Wishlist', elementKey: 'wishlist' },
  ];

  const renderToggleChipGrid = <T extends string>(
    items: Array<{ id: T; shortLabel: string; fullLabel: string; elementKey: ProductElementKey }>,
    selectedId: T,
    onSelect: (id: T) => void
  ) => {
    const gridCols =
      items.length === 1
        ? 'grid-cols-1'
        : items.length === 2
          ? 'grid-cols-2'
          : items.length === 3
            ? 'grid-cols-3'
            : 'grid-cols-2 sm:grid-cols-4';

    return (
      <div className={`grid ${gridCols} gap-1.5`}>
        {items.map((item) => {
          const isOn = vis[item.elementKey];
          const isSelected = selectedId === item.id;
          return (
            <div
              key={item.id}
              role="button"
              tabIndex={0}
              onClick={() => onSelect(item.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect(item.id);
                }
              }}
              className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg border transition-all cursor-pointer min-w-0 select-none ${
                isSelected
                  ? 'border-[#1F8A7F] bg-[#E6F4F2] text-[#0F5C54] ring-1 ring-[#1F8A7F]/25 shadow-2xs'
                  : isOn
                    ? 'border-[#CBE3DF] bg-[#F7FCFB] text-[#17243D] hover:border-[#1F8A7F]/60 hover:bg-[#EEF8F6]'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B] hover:border-[#CBD5E1] hover:bg-white'
              }`}
            >
              {block && (
                <ElementSwitch
                  size="sm"
                  checked={isOn}
                  label={item.fullLabel}
                  onToggle={() => {
                    const willTurnOn = !isOn;
                    toggleElement(item.elementKey);
                    if (willTurnOn) {
                      onSelect(item.id);
                    }
                  }}
                />
              )}
              <span className="text-[10.5px] font-bold truncate">{item.shortLabel}</span>
            </div>
          );
        })}
      </div>
    );
  };

  const renderDisabledHint = (label: string, elementKey: ProductElementKey) => (
    <div className="rounded-lg border border-dashed border-[#DCE5EF] bg-[#F8FBFE] px-2.5 py-2 flex items-center justify-between gap-2">
      <span className="text-[11px] text-[#64748B]">{label} sedang nonaktif.</span>
      {block && (
        <button
          type="button"
          onClick={() => toggleElement(elementKey)}
          className="px-2 py-1 rounded-md bg-[#E6F4F2] hover:bg-[#D2ECE8] text-[#1F8A7F] text-[10.5px] font-bold cursor-pointer shrink-0"
        >
          Aktifkan
        </button>
      )}
    </div>
  );

  return (
    <div className="space-y-2">
      {/* Compact Preset Bar */}
      {block && (
        <div className="flex items-center justify-between gap-1.5 flex-wrap px-0.5">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => applyPreset('all')}
              className="px-2 py-1 rounded-md border border-[#DCE5EF] bg-[#F8FBFE] hover:border-[#1F8A7F] hover:bg-[#E6F4F2] text-[10px] font-semibold text-[#17243D] cursor-pointer"
            >
              Semua ({totalCount})
            </button>
            <button
              type="button"
              onClick={() => applyPreset('compact')}
              className="px-2 py-1 rounded-md border border-[#DCE5EF] bg-[#F8FBFE] hover:border-[#1F8A7F] hover:bg-[#E6F4F2] text-[10px] font-semibold text-[#17243D] cursor-pointer"
            >
              Ringkas (4)
            </button>
            {c.productElements && (
              <button
                type="button"
                onClick={() => applyPreset('reset')}
                title="Reset elemen"
                className="inline-flex items-center gap-1 px-1.5 py-1 rounded-md border border-[#DCE5EF] bg-white hover:bg-[#F8FAFC] text-[10px] font-semibold text-[#51637D] cursor-pointer"
              >
                <RotateCcw className="w-2.5 h-2.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
          <span className="px-2 py-0.5 rounded-full bg-[#E6F4F2] text-[#1F8A7F] text-[10px] font-bold tabular-nums">
            {activeCount}/{totalCount} aktif
          </span>
        </div>
      )}

      {/* Horizontal Mini Tabs */}
      <div
        role="tablist"
        aria-label="Bagian elemen produk"
        className={`grid ${
          miniTabs.length === 5 ? 'grid-cols-5' : 'grid-cols-4'
        } gap-1 p-1 rounded-xl bg-[#EEF5F4] border border-[#D4E4E2]`}
      >
        {miniTabs.map((tab) => {
          const isSelected = effectiveTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center justify-center gap-1 py-1.5 px-1 rounded-lg text-[10.5px] font-bold transition-all cursor-pointer min-w-0 ${
                isSelected
                  ? 'bg-[#1F8A7F] text-white shadow-2xs'
                  : 'text-[#475569] hover:text-[#17243D] hover:bg-white/80'
              }`}
            >
              <span className="truncate">{tab.label}</span>
              <span
                className={`text-[9px] font-semibold tabular-nums shrink-0 ${
                  isSelected
                    ? 'text-[#D5F2EE]'
                    : tab.active > 0
                      ? 'text-[#1F8A7F]'
                      : 'text-[#94A3B8]'
                }`}
              >
                {tab.active}/{tab.total}
              </span>
            </button>
          );
        })}
      </div>

      {/* Single Active Tab Panel (no overflow-hidden so color/heading popovers never clip) */}
      <div className="rounded-xl border border-[#DCE5EF] bg-white p-2.5 space-y-2.5">
        {/* TAB 1: FOTO */}
        {effectiveTab === 'foto' && product.supportsImage && (
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 px-0.5">
              {block && (
                <ElementSwitch
                  size="sm"
                  checked={vis.media}
                  label="Atur Foto"
                  onToggle={() => toggleElement('media')}
                />
              )}
              <span className="text-[11.5px] font-bold text-[#17243D]">Atur Foto</span>
            </div>

            {vis.media ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 rounded-lg border border-[#DCE5EF] bg-[#F8FBFE] overflow-hidden flex items-center justify-center shrink-0">
                    {product.image ? (
                      <img
                        src={product.image}
                        alt={product.title || 'Produk'}
                        style={{
                          transform:
                            itemImageZoom !== 100
                              ? `scale(${itemImageZoom / 100})`
                              : undefined,
                          transformOrigin: 'center center',
                          transition: 'transform 140ms ease',
                        }}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="w-4 h-4 text-[#94A3B8]" />
                    )}
                  </div>
                  <input
                    type="text"
                    value={product.image ?? ''}
                    onChange={(e) => onPatchProduct({ image: e.target.value })}
                    placeholder="Link foto (https://...)"
                    className="flex-1 min-w-0 h-8 px-2.5 rounded-lg border border-[#DCE5EF] bg-[#F8FBFE] focus:bg-white text-[11px] text-[#17243D] outline-none focus:border-[#1F8A7F]"
                  />
                  <button
                    type="button"
                    onClick={onTriggerUploadPhoto}
                    className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-[#DCE5EF] bg-white hover:border-[#1F8A7F] text-[11px] font-semibold text-[#17243D] cursor-pointer shrink-0"
                  >
                    <Upload className="w-3 h-3 text-[#1F8A7F]" />
                    <span>Unggah</span>
                  </button>
                  {product.image && (
                    <button
                      type="button"
                      title="Hapus foto"
                      onClick={() => onPatchProduct({ image: '' })}
                      className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[#DCE5EF] bg-white text-[#8FA4BF] hover:text-red-500 cursor-pointer shrink-0"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                <CleanRangeSlider
                  label="Atur"
                  value={itemImageZoom}
                  min={50}
                  max={200}
                  step={5}
                  unit="%"
                  defaultValue={100}
                  onReset={() => onPatchProduct({ imageZoom: 100 })}
                  onChange={(val) => onPatchProduct({ imageZoom: val })}
                />
              </div>
            ) : (
              renderDisabledHint('Foto produk', 'media')
            )}
          </div>
        )}

        {/* TAB 2: UTAMA */}
        {effectiveTab === 'utama' && (
          <div className="space-y-2">
            {renderToggleChipGrid(utamaItems, activeUtama, setSelectedUtama)}

            {activeUtama === 'title' &&
              (vis.title ? (
                <div className="rounded-lg border border-[#BFE3DF] bg-[#F4FBF9]/70 p-2 space-y-1.5">
                  <span className="block text-[10.5px] font-bold text-[#17243D]">
                    Judul Produk
                  </span>
                  <input
                    type="text"
                    value={product.title}
                    onChange={(e) => onPatchProduct({ title: e.target.value })}
                    placeholder="Nama produk..."
                    className="w-full h-7.5 px-2.5 rounded-lg border border-[#DCE5EF] bg-white text-[11.5px] font-semibold text-[#17243D] outline-none focus:border-[#1F8A7F]"
                  />
                  {renderTypoControls('title')}
                </div>
              ) : (
                renderDisabledHint('Judul Produk', 'title')
              ))}

            {activeUtama === 'category' &&
              product.supportsCategory &&
              (vis.category ? (
                <div className="rounded-lg border border-[#BFE3DF] bg-[#F4FBF9]/70 p-2 space-y-1.5">
                  <span className="block text-[10.5px] font-bold text-[#17243D]">Kategori</span>
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      list={
                        managedCategories.length > 0
                          ? `cat-opts-${product.key}`
                          : undefined
                      }
                      value={product.category ?? ''}
                      onChange={(e) => onPatchProduct({ category: e.target.value })}
                      placeholder="Kategori"
                      className="flex-1 min-w-0 h-7.5 px-2.5 rounded-lg border border-[#DCE5EF] bg-white text-[11px] font-medium text-[#17243D] outline-none focus:border-[#1F8A7F]"
                    />
                    {managedCategories.length > 0 && (
                      <datalist id={`cat-opts-${product.key}`}>
                        {managedCategories.map((cat) => (
                          <option key={cat.name} value={cat.name} />
                        ))}
                      </datalist>
                    )}
                    <button
                      type="button"
                      onClick={onRequestAddCategory}
                      title="Tambah kategori baru"
                      className="inline-flex items-center justify-center w-7.5 h-7.5 rounded-lg border border-[#DCE5EF] bg-white hover:border-[#1F8A7F] text-[#1F8A7F] cursor-pointer shrink-0"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                  {renderTypoControls('category')}
                </div>
              ) : (
                renderDisabledHint('Kategori', 'category')
              ))}

            {activeUtama === 'description' &&
              (product.supportsDescription || product.supportsSubtitle) &&
              (vis.description ? (
                <div className="rounded-lg border border-[#BFE3DF] bg-[#F4FBF9]/70 p-2 space-y-1.5">
                  <span className="block text-[10.5px] font-bold text-[#17243D]">Keterangan</span>
                  {product.supportsSubtitle && (
                    <input
                      type="text"
                      value={product.subtitle ?? ''}
                      onChange={(e) => onPatchProduct({ subtitle: e.target.value })}
                      placeholder="Subjudul singkat..."
                      className="w-full h-7.5 px-2.5 rounded-lg border border-[#DCE5EF] bg-white text-[11px] text-[#17243D] outline-none focus:border-[#1F8A7F]"
                    />
                  )}
                  {product.supportsDescription && (
                    <textarea
                      rows={2}
                      value={product.description ?? ''}
                      onChange={(e) => onPatchProduct({ description: e.target.value })}
                      placeholder="Keterangan singkat produk..."
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#DCE5EF] bg-white text-[11px] text-[#17243D] outline-none focus:border-[#1F8A7F] resize-y"
                    />
                  )}
                  {renderTypoControls('description')}
                </div>
              ) : (
                renderDisabledHint('Keterangan', 'description')
              ))}

            {activeUtama === 'extraText' &&
              (vis.extraText ? (
                <div className="rounded-lg border border-[#BFE3DF] bg-[#F4FBF9]/70 p-2 space-y-1.5">
                  <span className="block text-[10.5px] font-bold text-[#17243D]">+ Teks</span>
                  <textarea
                    rows={2}
                    value={product.extraText ?? ''}
                    onChange={(e) => onPatchProduct({ extraText: e.target.value })}
                    placeholder="Teks tambahan di bawah keterangan..."
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#DCE5EF] bg-white text-[11px] text-[#17243D] outline-none focus:border-[#1F8A7F] resize-y"
                  />
                  {renderTypoControls('extraText')}
                </div>
              ) : (
                renderDisabledHint('+ Teks', 'extraText')
              ))}
          </div>
        )}

        {/* TAB 3: HARGA & PROMO */}
        {effectiveTab === 'harga' && (
          <div className="space-y-2">
            {renderToggleChipGrid(hargaItems, activeHarga, setSelectedHarga)}

            {activeHarga === 'price' &&
              (vis.price ? (
                <div className="rounded-lg border border-[#BFE3DF] bg-[#F4FBF9]/70 p-2 space-y-1.5">
                  <span className="block text-[10.5px] font-bold text-[#17243D]">
                    Harga Utama
                  </span>
                  <input
                    type="text"
                    value={product.price}
                    onChange={(e) => onPatchProduct({ price: e.target.value })}
                    placeholder="Contoh: Rp 35.000"
                    className="w-full h-7.5 px-2.5 rounded-lg border border-[#DCE5EF] bg-white text-[11.5px] font-semibold text-[#17243D] outline-none focus:border-[#1F8A7F]"
                  />
                  {renderTypoControls('price')}
                </div>
              ) : (
                renderDisabledHint('Harga Utama', 'price')
              ))}

            {activeHarga === 'comparePrice' &&
              product.supportsOriginalPrice &&
              (vis.comparePrice ? (
                <div className="rounded-lg border border-[#BFE3DF] bg-[#F4FBF9]/70 p-2 space-y-1.5">
                  <span className="block text-[10.5px] font-bold text-[#17243D]">
                    Harga Coret
                  </span>
                  <input
                    type="text"
                    value={product.comparePrice ?? product.originalPrice ?? ''}
                    onChange={(e) =>
                      onPatchProduct({
                        comparePrice: e.target.value,
                        originalPrice: e.target.value,
                      })
                    }
                    placeholder="Contoh: Rp 55.000"
                    className="w-full h-7.5 px-2.5 rounded-lg border border-[#DCE5EF] bg-white text-[11px] text-[#17243D] outline-none focus:border-[#1F8A7F]"
                  />
                  {renderTypoControls('comparePrice')}
                </div>
              ) : (
                renderDisabledHint('Harga Coret', 'comparePrice')
              ))}

            {activeHarga === 'promoBadge' &&
              product.supportsBadge &&
              (vis.promoBadge ? (
                <div className="rounded-lg border border-[#BFE3DF] bg-[#F4FBF9]/70 p-2 space-y-1.5">
                  <span className="block text-[10.5px] font-bold text-[#17243D]">
                    Badge Promo
                  </span>
                  <input
                    type="text"
                    value={product.badge ?? product.promoBadge ?? ''}
                    onChange={(e) =>
                      onPatchProduct({
                        badge: e.target.value,
                        promoBadge: e.target.value,
                      })
                    }
                    placeholder="Contoh: Terlaris, Diskon 20%"
                    className="w-full h-7.5 px-2.5 rounded-lg border border-[#DCE5EF] bg-white text-[11px] text-[#17243D] outline-none focus:border-[#1F8A7F]"
                  />
                  {renderTypoControls('promoBadge')}
                </div>
              ) : (
                renderDisabledHint('Badge Promo', 'promoBadge')
              ))}
          </div>
        )}

        {/* TAB 4: OPSI & STOK */}
        {effectiveTab === 'opsi' && (
          <div className="space-y-2">
            {renderToggleChipGrid(opsiItems, activeOpsi, setSelectedOpsi)}

            {activeOpsi === 'variants' &&
              product.supportsVariants &&
              (vis.variants ? (
                <div className="rounded-lg border border-[#BFE3DF] bg-[#F4FBF9]/70 p-2 space-y-1.5">
                  <span className="block text-[10.5px] font-bold text-[#17243D]">Varian</span>
                  <input
                    type="text"
                    value={product.variants ?? ''}
                    onChange={(e) => onPatchProduct({ variants: e.target.value })}
                    placeholder="Reguler, Jumbo, Pedas"
                    className="w-full h-7.5 px-2.5 rounded-lg border border-[#DCE5EF] bg-white text-[11px] text-[#17243D] outline-none focus:border-[#1F8A7F]"
                  />
                  {renderTypoControls('meta')}
                </div>
              ) : (
                renderDisabledHint('Varian', 'variants')
              ))}

            {activeOpsi === 'stock' &&
              (vis.stock ? (
                <div className="rounded-lg border border-[#BFE3DF] bg-[#F4FBF9]/70 p-2 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10.5px] font-bold text-[#17243D]">Indikator Stok</span>
                    {onOpenOrderHubTab && (
                      <button
                        type="button"
                        onClick={() => onOpenOrderHubTab('catatan_stok')}
                        className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#1F8A7F] hover:underline cursor-pointer"
                      >
                        <span>Atur Stok</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={product.stockText ?? ''}
                    onChange={(e) => onPatchProduct({ stockText: e.target.value })}
                    placeholder="Tersedia / Sisa 3 / Pre-Order"
                    className="w-full h-7.5 px-2.5 rounded-lg border border-[#DCE5EF] bg-white text-[11px] text-[#17243D] outline-none focus:border-[#1F8A7F]"
                  />
                </div>
              ) : (
                renderDisabledHint('Indikator Stok', 'stock')
              ))}

            {activeOpsi === 'shipping' &&
              (vis.shipping ? (
                <div className="rounded-lg border border-[#BFE3DF] bg-[#F4FBF9]/70 p-2 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10.5px] font-bold text-[#17243D]">Info Pengiriman</span>
                    {onOpenOrderHubTab && (
                      <button
                        type="button"
                        onClick={() => onOpenOrderHubTab('checkout')}
                        className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#1F8A7F] hover:underline cursor-pointer"
                      >
                        <span>Atur Kirim</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={product.shippingText ?? ''}
                    onChange={(e) => onPatchProduct({ shippingText: e.target.value })}
                    placeholder="Gratis Ongkir / Instan"
                    className="w-full h-7.5 px-2.5 rounded-lg border border-[#DCE5EF] bg-white text-[11px] text-[#17243D] outline-none focus:border-[#1F8A7F]"
                  />
                </div>
              ) : (
                renderDisabledHint('Info Pengiriman', 'shipping')
              ))}
          </div>
        )}

        {/* TAB 5: RATING & AKSI */}
        {effectiveTab === 'aksi' && (
          <div className="space-y-2">
            {renderToggleChipGrid(aksiItems, selectedAksi, setSelectedAksi)}

            {selectedAksi === 'rating' &&
              (vis.rating ? (
                <div className="rounded-lg border border-[#BFE3DF] bg-[#F4FBF9]/70 p-2 space-y-1.5">
                  <span className="block text-[10.5px] font-bold text-[#17243D]">
                    Rating &amp; Ulasan
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="text"
                      value={product.rating ?? ''}
                      onChange={(e) => onPatchProduct({ rating: e.target.value })}
                      placeholder="Rating (4.9)"
                      className="w-full h-7.5 px-2.5 rounded-lg border border-[#DCE5EF] bg-white text-[11px] text-[#17243D] outline-none focus:border-[#1F8A7F]"
                    />
                    <input
                      type="text"
                      value={product.reviewCountText ?? ''}
                      onChange={(e) => onPatchProduct({ reviewCountText: e.target.value })}
                      placeholder="120 ulasan"
                      className="w-full h-7.5 px-2.5 rounded-lg border border-[#DCE5EF] bg-white text-[11px] text-[#17243D] outline-none focus:border-[#1F8A7F]"
                    />
                  </div>
                </div>
              ) : (
                renderDisabledHint('Rating & Ulasan', 'rating')
              ))}

            {selectedAksi === 'quantity' &&
              (vis.quantity ? (
                <div className="rounded-lg border border-[#BFE3DF] bg-[#F4FBF9]/70 px-2.5 py-2 text-[11px] text-[#0F5C54] font-medium">
                  Input jumlah (+/-) aktif dan tampil pada kartu produk.
                </div>
              ) : (
                renderDisabledHint('Input Jumlah', 'quantity')
              ))}

            {selectedAksi === 'cta' &&
              (vis.cta ? (
                <div className="rounded-lg border border-[#BFE3DF] bg-[#F4FBF9]/70 px-2.5 py-2 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[#0F5C54] font-medium">
                    Tombol Utama aktif pada kartu produk.
                  </span>
                  {onOpenOrderHubTab && (
                    <button
                      type="button"
                      onClick={() => onOpenOrderHubTab('jalur')}
                      className="inline-flex items-center gap-1 text-[10.5px] font-bold text-[#1F8A7F] hover:underline cursor-pointer shrink-0"
                    >
                      <span>Atur Tombol</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </button>
                  )}
                </div>
              ) : (
                renderDisabledHint('Tombol Utama', 'cta')
              ))}

            {selectedAksi === 'wishlist' &&
              (vis.wishlist ? (
                <div className="rounded-lg border border-[#BFE3DF] bg-[#F4FBF9]/70 px-2.5 py-2 text-[11px] text-[#0F5C54] font-medium">
                  Tombol Wishlist (ikon hati) aktif pada kartu produk.
                </div>
              ) : (
                renderDisabledHint('Tombol Wishlist', 'wishlist')
              ))}
          </div>
        )}

        {/* Single Shared Save Button */}
        {onSaveToDatabase && (
          <div className="pt-2 border-t border-[#EEF3F8]">
            <SectionSaveButton
              sectionId="editor"
              savingSection={savingSection}
              savedSection={savedSection}
              disabled={isSavingProject}
              onSave={(id) => void handleSave(id)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
