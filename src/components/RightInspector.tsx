import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Crosshair,
  Layers,
  Palette,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Type,
  X,
} from 'lucide-react';
import {
  AdvanceOptions,
  BlockType,
  BottomNavbarConfig,
  BuilderBlock,
  BuilderSubPage,
  GlobalCartCheckoutConfig,
  PageTheme,
  ViewportBreakpoint,
  WhatsappCenterConfig,
} from '../types/builder';
import { BLOCK_TYPE_NAMES } from '../data/presets';
import { useUiLabel } from '../contexts/UiLabelsContext';
import {
  FONT_CATEGORIES,
  FONT_OPTIONS,
  FontCategory,
  ensureGoogleFontLoaded,
  getFontOption,
} from '../utils/fontHelpers';
import { ExtractedSubLayer } from '../utils/layerStructure';
import { extractProjectColorAudit } from '../utils/projectColorPalette';
import { BlockContentTab } from './inspector/BlockContentTab';
import { BlockDesignTab } from './inspector/BlockDesignTab';
import { BottomNavbarInspector } from './inspector/BottomNavbarInspector';

interface RightInspectorProps {
  selectedBlock: BuilderBlock | null;
  selectedSubLayer?: ExtractedSubLayer | null;
  onClearSubLayer?: () => void;
  onSelectSubLayer?: (blockId: string, subLayerId: string | null) => void;
  allBlocks?: BuilderBlock[];
  pages?: BuilderSubPage[];
  activeSubPageId?: string | null;
  whatsappCenter?: WhatsappCenterConfig;
  cartCheckout?: GlobalCartCheckoutConfig;
  onUpdateCartCheckout?: (
    updater: (prev: GlobalCartCheckoutConfig) => GlobalCartCheckoutConfig
  ) => void;
  canPaste?: boolean;
  onCopyBlock?: (id: string) => void;
  onPasteBlock?: () => void;
  onSelectSubPage?: (pageId: string | null) => void;
  onAddSubPage?: () => string | null;
  onAddChildToActionSheet?: (ownerId: string, type: BlockType) => void;
  onAddChildToCardFooter?: (cardId: string, type: BlockType) => void;
  theme: PageTheme;
  onSelectTheme?: (next: PageTheme) => void;
  advanceOptions: AdvanceOptions;
  selectedParentNavId: string | null;
  selectedParentNavLabel: string | null;
  inspectorMode?: 'block' | 'navbar';
  bottomNavbar?: BottomNavbarConfig;
  activeNavItemId?: string | null;
  activeViewportBreakpoint?: ViewportBreakpoint;
  onChangeViewportBreakpoint?: (bp: ViewportBreakpoint) => void;
  contentFocusNonce?: number;
  onOpenNavbarSettings: (itemId?: string) => void;
  onUpdateBottomNavbar?: (updater: (prev: BottomNavbarConfig) => BottomNavbarConfig) => void;
  onSelectNavItem?: (itemId: string) => void;
  onUpdateAdvanceOptions: (patch: Partial<AdvanceOptions>) => void;
  onUpdateBlock: (id: string, updater: (block: BuilderBlock) => BuilderBlock) => void;
  onDuplicateBlock: (id: string) => void;
  onSaveAsItemTemplate?: (id: string) => void;
  onAddChildToContainer: (containerId: string, type: BlockType) => void;
  onSelectBlock: (id: string | null) => void;
  onOpenWaCheckoutCenter?: (
    tab?: 'produk' | 'wa' | 'checkout' | 'jalur' | 'kapsul' | 'terhubung' | 'catatan_stok'
  ) => void;
}

export function RightInspector({
  selectedBlock,
  selectedSubLayer = null,
  onClearSubLayer,
  onSelectSubLayer,
  allBlocks = [],
  pages = [],
  activeSubPageId = null,
  whatsappCenter,
  cartCheckout,
  onUpdateCartCheckout,
  canPaste = false,
  onCopyBlock,
  onPasteBlock,
  onSelectSubPage,
  onAddSubPage,
  onAddChildToActionSheet,
  onAddChildToCardFooter,
  theme,
  onSelectTheme,
  advanceOptions,
  selectedParentNavId,
  selectedParentNavLabel,
  inspectorMode = 'block',
  bottomNavbar,
  activeNavItemId = null,
  activeViewportBreakpoint = 'mobile',
  onChangeViewportBreakpoint,
  onOpenNavbarSettings,
  onUpdateBottomNavbar,
  onSelectNavItem,
  onUpdateAdvanceOptions,
  onUpdateBlock,
  onDuplicateBlock,
  onSaveAsItemTemplate,
  onAddChildToContainer,
  onSelectBlock,
  onOpenWaCheckoutCenter,
}: RightInspectorProps) {
  const { label, isVisible, showInspectorGuide } = useUiLabel();
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [fontOpen, setFontOpen] = useState(false);
  const [fontQuery, setFontQuery] = useState('');
  const [fontCategory, setFontCategory] = useState<'Semua' | FontCategory>('Semua');
  const [fontTarget, setFontTarget] = useState<'global' | 'block'>('global');
  const topBarRef = useRef<HTMLDivElement>(null);

  const selectedBlockId = selectedBlock?.id ?? null;
  const selectedBlockFont = selectedBlock?.style?.fontFamily;

  useEffect(() => {
    if (!selectedBlockId) {
      setFontTarget('global');
    } else if (selectedBlockFont) {
      setFontTarget('block');
    } else {
      setFontTarget('global');
    }
  }, [selectedBlockId, selectedBlockFont]);

  const effectiveFontTarget: 'global' | 'block' =
    selectedBlock && fontTarget === 'block' ? 'block' : 'global';

  const activeFontRaw =
    effectiveFontTarget === 'block' && selectedBlock?.style?.fontFamily
      ? selectedBlock.style.fontFamily
      : theme.fontFamily;
  const activeFontOpt = useMemo(() => getFontOption(activeFontRaw), [activeFontRaw]);

  const filteredFonts = useMemo(() => {
    const q = fontQuery.trim().toLowerCase();
    return FONT_OPTIONS.filter((opt) => {
      if (fontCategory !== 'Semua' && opt.category !== fontCategory) return false;
      if (!q) return true;
      return (
        opt.label.toLowerCase().includes(q) ||
        opt.category.toLowerCase().includes(q)
      );
    });
  }, [fontQuery, fontCategory]);

  const handleApplyFont = (fontId: string) => {
    ensureGoogleFontLoaded(fontId);
    if (effectiveFontTarget === 'block' && selectedBlock) {
      onUpdateBlock(selectedBlock.id, (b) => ({
        ...b,
        style: {
          ...b.style,
          fontFamily: fontId,
          themeOverrideTokens: {
            ...(b.style.themeOverrideTokens ?? {}),
            fontFamily: true,
          },
        },
      }));
    } else {
      onSelectTheme?.({ ...theme, fontFamily: fontId });
    }
  };

  const handleResetBlockFont = () => {
    if (!selectedBlock) return;
    onUpdateBlock(selectedBlock.id, (b) => {
      const nextOverrides = { ...(b.style.themeOverrideTokens ?? {}) };
      delete nextOverrides.fontFamily;
      return {
        ...b,
        style: {
          ...b.style,
          fontFamily: undefined,
          themeOverrideTokens: nextOverrides,
        },
      };
    });
  };

  const colorAudit = useMemo(
    () =>
      extractProjectColorAudit({
        theme,
        bottomNavbar,
        blocks: allBlocks,
        pages,
        activeSubPageId,
      }),
    [theme, bottomNavbar, allBlocks, pages, activeSubPageId]
  );

  useEffect(() => {
    if (!paletteOpen && !fontOpen) return;
    const onDocDown = (e: MouseEvent) => {
      if (topBarRef.current && !topBarRef.current.contains(e.target as Node)) {
        setPaletteOpen(false);
        setFontOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPaletteOpen(false);
        setFontOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [paletteOpen, fontOpen]);

  const copyPaletteHex = (hex: string) => {
    try {
      navigator.clipboard?.writeText(hex)?.catch(() => {});
    } catch {
      // ignore clipboard restrictions
    }
    setCopiedHex(hex);
    window.setTimeout(() => {
      setCopiedHex((prev) => (prev === hex ? null : prev));
    }, 1400);
  };

  const jumpToColorBlock = (blockId?: string, subPageId?: string | null) => {
    if (!blockId) return;
    if (subPageId !== undefined && subPageId !== activeSubPageId) {
      onSelectSubPage?.(subPageId);
    }
    onSelectBlock(blockId);
    setPaletteOpen(false);
  };

  const quickSwatches = colorAudit.colors.slice(0, 10);

  const harmonyBadgeClasses =
    colorAudit.status === 'crowded'
      ? 'bg-rose-50 text-rose-700 border-rose-200/80'
      : colorAudit.status === 'caution'
      ? 'bg-amber-50 text-amber-700 border-amber-200/80'
      : 'bg-emerald-50 text-emerald-700 border-emerald-200/80';

  const harmonyDotClass =
    colorAudit.status === 'crowded'
      ? 'bg-rose-500'
      : colorAudit.status === 'caution'
      ? 'bg-amber-500'
      : 'bg-emerald-500';

  const blockTypeDisplay = selectedBlock
    ? label(`komponen.type.${selectedBlock.type}`, BLOCK_TYPE_NAMES[selectedBlock.type])
    : '';

  return (
    <aside className="w-72 xl:w-[23%] min-w-[260px] max-w-[340px] bg-white border-l border-[#DCE5EF] flex flex-col shrink-0 h-full overflow-hidden">
      {/* Sticky Top Header (Ringkas Sejajar: Font + Palet Warna, tampil detail saat diklik) */}
      <div className="bg-white shrink-0">
        <div
          ref={topBarRef}
          data-inspector-color-bar="1"
          data-inspector-font-bar="1"
          className="relative h-12 px-2.5 border-b border-[#DCE5EF] flex items-center gap-1.5"
        >
          {/* Trigger 1: Jenis Font */}
          <button
            type="button"
            onClick={() => {
              setFontOpen((v) => !v);
              setPaletteOpen(false);
            }}
            aria-expanded={fontOpen}
            title={`Jenis font (${FONT_OPTIONS.length} pilihan · ${effectiveFontTarget === 'block' ? 'Blok terpilih' : 'Tema global'}): ${activeFontOpt.label}`}
            className={`flex-1 min-w-0 h-9 px-2.5 rounded-xl border flex items-center justify-between gap-1.5 transition-colors cursor-pointer ${
              fontOpen
                ? 'border-[#00A873] bg-emerald-50/50 text-[#0F5132]'
                : 'border-slate-200/80 bg-slate-50/90 hover:bg-slate-100 text-[#17243D]'
            }`}
          >
            <span className="inline-flex items-center gap-1.5 min-w-0">
              <Type className="w-3.5 h-3.5 text-[#00A873] shrink-0" />
              <span
                className="text-[11.5px] font-semibold truncate"
                style={{ fontFamily: activeFontOpt.cssStack }}
              >
                {activeFontOpt.label}
              </span>
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-150 ${
                fontOpen ? 'rotate-180 text-[#00A873]' : ''
              }`}
            />
          </button>

          {/* Trigger 2: Palet Warna */}
          <button
            type="button"
            onClick={() => {
              setPaletteOpen((v) => !v);
              setFontOpen(false);
            }}
            aria-expanded={paletteOpen}
            title={`Palet warna website: ${colorAudit.brandCount} warna utama, ${colorAudit.neutralColors.length} netral (${colorAudit.statusLabel}). Klik untuk rincian.`}
            className={`h-9 px-2.5 rounded-xl border inline-flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer ${
              paletteOpen
                ? 'border-[#00A873] bg-emerald-50/50 text-[#0F5132]'
                : 'border-slate-200/80 bg-slate-50/90 hover:bg-slate-100 text-[#17243D]'
            }`}
          >
            <Palette className="w-3.5 h-3.5 text-[#00A873] shrink-0" />
            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${harmonyDotClass}`} />
            <span className="text-[11px] font-bold tabular-nums whitespace-nowrap">
              {colorAudit.brandCount}
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-150 ${
                paletteOpen ? 'rotate-180 text-[#00A873]' : ''
              }`}
            />
          </button>

          {/* Popover Jenis-Jenis Font (muncul saat diklik) */}
          {fontOpen && (
            <div
              data-inspector-font-popover="1"
              className="absolute right-2 left-2 top-full mt-1 rounded-xl bg-white border border-slate-200 shadow-[0_14px_34px_rgba(15,23,42,0.16)] p-2.5 z-50 space-y-2"
            >
              {/* Header + Target Scope */}
              <div className="flex items-center justify-between gap-2">
                <div className="text-[11.5px] font-bold text-[#17243D] flex items-center gap-1.5">
                  <Type className="w-3.5 h-3.5 text-[#00A873]" />
                  <span>Jenis Font</span>
                  <span className="text-[10px] font-semibold text-slate-400 tabular-nums">
                    ({FONT_OPTIONS.length})
                  </span>
                </div>
                {selectedBlock?.style?.fontFamily && effectiveFontTarget === 'block' && (
                  <button
                    type="button"
                    onClick={handleResetBlockFont}
                    title="Kembalikan font blok ke font tema global"
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[10px] font-semibold text-slate-600 cursor-pointer"
                  >
                    <RotateCcw className="w-2.5 h-2.5" />
                    <span>Ikuti Tema</span>
                  </button>
                )}
              </div>

              {/* Scope Selector jika ada blok terpilih */}
              {selectedBlock && (
                <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-slate-100 border border-slate-200/70">
                  <button
                    type="button"
                    onClick={() => setFontTarget('global')}
                    className={`py-1 rounded-md text-[10.5px] font-bold transition-colors cursor-pointer ${
                      effectiveFontTarget === 'global'
                        ? 'bg-white text-[#17243D] shadow-xs'
                        : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    Tema Global
                  </button>
                  <button
                    type="button"
                    onClick={() => setFontTarget('block')}
                    className={`py-1 rounded-md text-[10.5px] font-bold transition-colors cursor-pointer ${
                      effectiveFontTarget === 'block'
                        ? 'bg-white text-[#00A873] shadow-xs'
                        : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    Blok Ini
                  </button>
                </div>
              )}

              {/* Search Font */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={fontQuery}
                  onChange={(e) => setFontQuery(e.target.value)}
                  placeholder={`Cari ${FONT_OPTIONS.length} jenis font...`}
                  className="w-full h-7 pl-7 pr-7 rounded-lg border border-slate-200 bg-slate-50/70 text-[11px] text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-[#00A873] focus:bg-white"
                />
                {fontQuery && (
                  <button
                    type="button"
                    onClick={() => setFontQuery('')}
                    aria-label="Hapus pencarian font"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded flex items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              {/* Filter Kategori */}
              <div className="flex items-center gap-1 overflow-x-auto pb-0.5 no-scrollbar">
                {(['Semua', ...FONT_CATEGORIES] as const).map((cat) => {
                  const active = fontCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setFontCategory(cat)}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#00A873] text-white border-[#00A873]'
                          : 'bg-slate-50 text-slate-600 border-slate-200/80 hover:bg-slate-100'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>

              {/* Daftar Font dengan Preview Asli */}
              <div className="max-h-[250px] overflow-y-auto space-y-1 pr-0.5">
                {filteredFonts.length === 0 ? (
                  <div className="py-4 text-center text-[11px] text-slate-400">
                    Font tidak ditemukan.
                  </div>
                ) : (
                  filteredFonts.map((opt) => {
                    const isSelected = activeFontOpt.id === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleApplyFont(opt.id)}
                        className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg border text-left transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-emerald-50/90 border-emerald-300 text-[#0F5132]'
                            : 'bg-white border-transparent hover:bg-slate-50 hover:border-slate-200/80 text-[#17243D]'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div
                            className="text-[12.5px] font-semibold leading-tight truncate"
                            style={{ fontFamily: opt.cssStack }}
                          >
                            {opt.label}
                          </div>
                          <div
                            className="text-[10.5px] text-slate-400 truncate mt-0.5"
                            style={{ fontFamily: opt.cssStack }}
                          >
                            Aa Bb Cc · Desain Modern 123
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[9px] font-bold uppercase tracking-wide text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
                            {opt.category}
                          </span>
                          {isSelected && (
                            <Check className="w-3.5 h-3.5 text-[#00A873] shrink-0" strokeWidth={2.75} />
                          )}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Popover Detail Palet Warna Web (muncul saat diklik) */}
          {paletteOpen && (
            <div
              data-inspector-color-popover="1"
              className="absolute right-2 left-2 top-full mt-1 rounded-xl bg-white border border-slate-200 shadow-[0_14px_34px_rgba(15,23,42,0.14)] p-2.5 z-50 space-y-2.5"
            >
              {/* Header + Status Harmoni */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11.5px] font-bold text-[#17243D] flex items-center gap-1.5">
                    <span>Warna Digunakan</span>
                    <span className="text-[10px] font-semibold text-slate-400 tabular-nums">
                      ({colorAudit.totalCount} total)
                    </span>
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[10px] font-bold shrink-0 ${harmonyBadgeClasses}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${harmonyDotClass}`} />
                  <span>{colorAudit.statusLabel}</span>
                </span>
              </div>

              {/* Strip Swatch Cepat (klik langsung salin HEX) */}
              {quickSwatches.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {quickSwatches.map((entry) => {
                    const isCopied = copiedHex === entry.hex;
                    return (
                      <button
                        key={entry.hex}
                        type="button"
                        onClick={() => copyPaletteHex(entry.hex)}
                        title={`${entry.hex} · Dipakai ${entry.count}× (${entry.sources.join(', ')}) — Klik untuk salin`}
                        aria-label={`Salin warna ${entry.hex}`}
                        style={{ backgroundColor: entry.hex }}
                        className="relative w-5 h-5 rounded-md border border-slate-300/90 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.28)] hover:scale-110 active:scale-95 transition-transform shrink-0 cursor-pointer flex items-center justify-center"
                      >
                        {isCopied && (
                          <span className="w-3.5 h-3.5 rounded-full bg-slate-900/80 text-white flex items-center justify-center">
                            <Check className="w-2.5 h-2.5" strokeWidth={3} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              <p className="text-[10.5px] leading-snug text-slate-500 bg-slate-50 border border-slate-100 rounded-lg px-2 py-1.5">
                {colorAudit.statusHint}
              </p>

              {/* Daftar Warna Utama / Aksen */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400 px-0.5">
                  <span>Warna Utama ({colorAudit.brandCount})</span>
                  <span>Rekomendasi 1–3</span>
                </div>
                {colorAudit.brandColors.length === 0 ? (
                  <div className="text-[11px] text-slate-400 px-1 py-1.5">
                    Belum ada warna aksen — halaman memakai warna netral.
                  </div>
                ) : (
                  <div className="max-h-40 overflow-y-auto space-y-1 pr-0.5">
                    {colorAudit.brandColors.map((entry) => (
                      <div
                        key={entry.hex}
                        className="flex items-center gap-2 px-1.5 py-1 rounded-lg hover:bg-slate-50 border border-transparent hover:border-slate-200/70 transition-colors"
                      >
                        <span
                          style={{ backgroundColor: entry.hex }}
                          className="w-5 h-5 rounded-md border border-slate-300/80 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[11px] font-mono font-bold text-[#17243D]">
                              {entry.hex}
                            </span>
                            <span className="text-[10px] font-semibold text-slate-400 tabular-nums">
                              {entry.count}×
                            </span>
                          </div>
                          {entry.sources.length > 0 && (
                            <div className="text-[10px] text-slate-500 truncate">
                              {entry.sources.join(' · ')}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-0.5 shrink-0">
                          {entry.sampleBlockId && (
                            <button
                              type="button"
                              onClick={() =>
                                jumpToColorBlock(entry.sampleBlockId, entry.sampleSubPageId)
                              }
                              title="Pilih komponen yang memakai warna ini"
                              className="p-1 rounded-md text-slate-400 hover:text-[#17243D] hover:bg-slate-200/70 transition-colors cursor-pointer"
                            >
                              <Crosshair className="w-3 h-3" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => copyPaletteHex(entry.hex)}
                            title={`Salin ${entry.hex}`}
                            className="p-1 rounded-md text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 transition-colors cursor-pointer"
                          >
                            {copiedHex === entry.hex ? (
                              <Check className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Warna Netral (Latar, Kartu, Teks, Garis) */}
              {colorAudit.neutralColors.length > 0 && (
                <div className="pt-1.5 border-t border-slate-100 space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-0.5">
                    Netral · Latar &amp; Teks ({colorAudit.neutralColors.length})
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {colorAudit.neutralColors.map((entry) => (
                      <button
                        key={entry.hex}
                        type="button"
                        onClick={() => copyPaletteHex(entry.hex)}
                        title={`${entry.hex} · Dipakai ${entry.count}× (${entry.sources.join(', ')}) — Klik salin`}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border border-slate-200 bg-slate-50/70 hover:bg-slate-100 text-[10px] font-mono text-slate-600 cursor-pointer transition-colors"
                      >
                        <span
                          style={{ backgroundColor: entry.hex }}
                          className="w-3 h-3 rounded-[3px] border border-slate-300 shrink-0"
                        />
                        <span>{copiedHex === entry.hex ? 'Tersalin' : entry.hex}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sub-bar Kontekstual (Kembali ke Navigasi / Navbar / Sub-Layer) hanya tampil saat relevan */}
        {((selectedParentNavId && selectedBlock) ||
          (!selectedBlock && inspectorMode === 'navbar' && bottomNavbar) ||
          (selectedBlock && selectedSubLayer)) && (
          <div className="px-2.5 pb-2 pt-1.5 border-b border-[#DCE5EF] space-y-1.5">
            {selectedParentNavId && selectedBlock && (
              <div className="px-2 py-1 rounded-lg bg-[#ECFDF6] border border-[#00C98A]/40">
                <button
                  type="button"
                  onClick={() => onOpenNavbarSettings(selectedParentNavId)}
                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#17243D] hover:text-[#00A873] cursor-pointer"
                >
                  <ArrowLeft className="w-3 h-3 text-[#00C98A]" />
                  <span>Kembali ke Navigasi ({selectedParentNavLabel || 'Menu'})</span>
                </button>
              </div>
            )}

            {!selectedBlock && inspectorMode === 'navbar' && bottomNavbar && (
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-[#17243D] truncate">
                    {label('komponen.navbar.title', 'Menu Bawah')}
                  </div>
                  <div className="text-[11px] font-medium text-[#00A873] truncate">
                    {bottomNavbar.enabled
                      ? `Aktif · ${bottomNavbar.items.length} Menu`
                      : 'Nonaktif'}
                  </div>
                </div>
              </div>
            )}

            {/* Active Sub-Layer Structure Breadcrumb */}
            {selectedBlock && selectedSubLayer && (
              <div
                data-inspector-sublayer-bar={selectedSubLayer.id}
                className="flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg bg-[#ECFDF6] border border-[#00C98A]/50"
              >
                <div className="flex items-center gap-1 min-w-0 text-[11px]">
                  <Layers className="w-3 h-3 text-[#008F63] shrink-0" />
                  <button
                    type="button"
                    onClick={() => onClearSubLayer?.()}
                    className="text-[#5B708B] hover:text-[#17243D] font-medium truncate max-w-[78px] cursor-pointer"
                    title="Kembali ke seluruh pengaturan komponen induk"
                  >
                    {selectedBlock.label?.trim() || blockTypeDisplay}
                  </button>
                  <ChevronRight className="w-3 h-3 text-[#8FA4BF] shrink-0" />
                  <span className="font-bold text-[#17243D] truncate" title={selectedSubLayer.label}>
                    {selectedSubLayer.label}
                  </span>
                </div>
                {onClearSubLayer && (
                  <button
                    type="button"
                    onClick={onClearSubLayer}
                    className="px-1.5 py-0.5 rounded bg-white border border-[#00C98A]/40 text-[11px] font-bold text-[#008F63] hover:bg-[#17243D] hover:text-white hover:border-[#17243D] transition-colors shrink-0 cursor-pointer"
                  >
                    {label('komponen.sublayer.showAllBtn', 'Semua')}
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Dismissible upload warning banner */}
      {uploadError && selectedBlock && (
        <div className="mx-2.5 mt-2 p-2 rounded-lg bg-red-50 border border-red-200 text-red-700 text-[11px] font-medium flex items-start justify-between gap-2 shrink-0">
          <span>{uploadError}</span>
          <button
            type="button"
            onClick={() => setUploadError(null)}
            className="p-0.5 text-red-500 hover:text-red-700 cursor-pointer shrink-0"
            aria-label="Tutup peringatan"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Inspector Body */}
      {!selectedBlock ? (
        inspectorMode === 'navbar' && bottomNavbar ? (
          <BottomNavbarInspector
            bottomNavbar={bottomNavbar}
            activeNavItemId={activeNavItemId ?? undefined}
            theme={theme}
            blocks={allBlocks ?? []}
            pages={pages ?? []}
            onAddSubPage={onAddSubPage}
            onUpdateBottomNavbar={onUpdateBottomNavbar}
            onSelectNavItem={(id) => {
              onSelectNavItem?.(id);
              onOpenNavbarSettings(id);
            }}
            onSelectBlock={onSelectBlock}
            onAddChildToContainer={onAddChildToContainer}
          />
        ) : (
          <div className="flex-1 flex items-center justify-center p-4 bg-[#F0F5FA]/50">
            {(isVisible('komponen.empty.title') || isVisible('komponen.empty.desc')) && (
              <div className="p-3.5 rounded-xl border border-dashed border-[#DCE5EF] bg-white text-center space-y-1">
                {isVisible('komponen.empty.title') && (
                  <div className="text-xs font-bold text-[#17243D]">
                    {label('komponen.empty.title', 'Belum Ada Komponen Dipilih')}
                  </div>
                )}
                {isVisible('komponen.empty.desc') && (
                  <p className="text-[11px] text-[#51637D] leading-relaxed">
                    {label(
                      'komponen.empty.desc',
                      'Klik komponen pada Kanvas atau pilih dari Tema -> Lapisan di panel kiri untuk mengubah Konten dan Desain.'
                    )}
                  </p>
                )}
              </div>
            )}
          </div>
        )
      ) : (
        <div
          className="flex-1 overflow-y-auto inspector-compact bg-[#F4F7FB]"
          data-inspector-guide={showInspectorGuide ? 'shown' : 'hidden'}
        >
          <BlockContentTab
            selectedBlock={selectedBlock}
            selectedSubLayer={selectedSubLayer}
            onClearSubLayer={onClearSubLayer}
            onSelectSubLayer={onSelectSubLayer}
            allBlocks={allBlocks}
            pages={pages}
            bottomNavbar={bottomNavbar}
            activeSubPageId={activeSubPageId}
            whatsappCenter={whatsappCenter}
            cartCheckout={cartCheckout}
            onUpdateCartCheckout={onUpdateCartCheckout}
            onSelectSubPage={onSelectSubPage}
            onAddSubPage={onAddSubPage}
            onAddChildToActionSheet={onAddChildToActionSheet}
            onAddChildToCardFooter={onAddChildToCardFooter}
            theme={theme}
            advanceOptions={advanceOptions}
            onUpdateAdvanceOptions={onUpdateAdvanceOptions}
            onUpdateBlock={onUpdateBlock}
            onDuplicateBlock={onDuplicateBlock}
            onAddChildToContainer={onAddChildToContainer}
            onSelectBlock={onSelectBlock}
            onSetUploadError={setUploadError}
            onOpenWaCheckoutCenter={onOpenWaCheckoutCenter}
          />

          <div className="px-3 pt-2 pb-1 flex items-center gap-2">
            <div className="h-px flex-1 bg-[#DCE5EF]" />
            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
              <SlidersHorizontal className="w-3 h-3 text-[#00A873]" />
              <span>{label('desain.tab', 'Desain')}</span>
            </span>
            <div className="h-px flex-1 bg-[#DCE5EF]" />
          </div>

          <BlockDesignTab
            selectedBlock={selectedBlock}
            selectedSubLayer={selectedSubLayer}
            onClearSubLayer={onClearSubLayer}
            onSelectSubLayer={onSelectSubLayer}
            allBlocks={allBlocks}
            pages={pages}
            bottomNavbar={bottomNavbar}
            onSelectBlock={onSelectBlock}
            theme={theme}
            advanceOptions={advanceOptions}
            activeViewportBreakpoint={activeViewportBreakpoint}
            onChangeViewportBreakpoint={onChangeViewportBreakpoint}
            onUpdateAdvanceOptions={onUpdateAdvanceOptions}
            onUpdateBlock={onUpdateBlock}
          />
        </div>
      )}
    </aside>
  );
}
