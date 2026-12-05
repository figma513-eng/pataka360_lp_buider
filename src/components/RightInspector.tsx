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
  Plus,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import {
  AdvanceOptions,
  BlockType,
  BottomNavbarConfig,
  BottomNavbarItemAction,
  BuilderBlock,
  BuilderSubPage,
  GlobalCartCheckoutConfig,
  MenuIconSheetPosition,
  PageTheme,
  ViewportBreakpoint,
  WhatsappCenterConfig,
} from '../types/builder';
import { BLOCK_TYPE_NAMES, createBlock } from '../data/presets';
import { useUiLabel } from '../contexts/UiLabelsContext';
import { ExtractedSubLayer } from '../utils/layerStructure';
import { extractProjectColorAudit } from '../utils/projectColorPalette';
import { BlockContentTab } from './inspector/BlockContentTab';
import { BlockDesignTab } from './inspector/BlockDesignTab';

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
  onOpenWaCheckoutCenter?: (tab?: 'wa' | 'checkout' | 'jalur' | 'kapsul' | 'terhubung') => void;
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
  const paletteBoxRef = useRef<HTMLDivElement>(null);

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
    if (!paletteOpen) return;
    const onDocDown = (e: MouseEvent) => {
      if (paletteBoxRef.current && !paletteBoxRef.current.contains(e.target as Node)) {
        setPaletteOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPaletteOpen(false);
    };
    document.addEventListener('mousedown', onDocDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [paletteOpen]);

  const copyPaletteHex = (hex: string) => {
    try {
      void navigator.clipboard?.writeText(hex);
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

  const visibleInlineSwatches = colorAudit.colors.slice(0, 6);
  const extraSwatchCount = Math.max(0, colorAudit.colors.length - visibleInlineSwatches.length);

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
      {/* Sticky Top Header (Navbar Kanan: Palet Warna Digunakan + Konteks Seleksi) */}
      <div className="border-b border-[#DCE5EF] bg-white shrink-0">
        {/* Baris Utama Navbar Kanan: Ringkasan Warna Web */}
        <div
          ref={paletteBoxRef}
          data-inspector-color-bar="1"
          className="relative h-[52px] px-2.5 flex items-center justify-between gap-2"
        >
          <button
            type="button"
            onClick={() => setPaletteOpen((v) => !v)}
            aria-expanded={paletteOpen}
            title={`Palet warna website: ${colorAudit.brandCount} warna utama, ${colorAudit.neutralColors.length} netral (${colorAudit.statusLabel}). Klik untuk rincian.`}
            className="inline-flex items-center gap-1.5 h-7 px-2 rounded-lg border border-slate-200/80 bg-slate-50/90 hover:bg-slate-100 text-[#17243D] transition-colors shrink-0 cursor-pointer"
          >
            <Palette className="w-3.5 h-3.5 text-[#00A873] shrink-0" />
            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${harmonyDotClass}`} />
            <span className="text-[11px] font-bold tabular-nums whitespace-nowrap">
              {colorAudit.brandCount}
            </span>
          </button>

          {/* Swatches Warna Aktif (klik langsung salin kode HEX) */}
          <div className="flex items-center gap-1 min-w-0 flex-1 justify-end">
            {visibleInlineSwatches.map((entry) => {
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

            {extraSwatchCount > 0 && (
              <button
                type="button"
                onClick={() => setPaletteOpen((v) => !v)}
                title={`Lihat ${extraSwatchCount} warna lainnya`}
                className="h-5 px-1.5 rounded-md bg-slate-100 hover:bg-slate-200 border border-slate-200/80 text-[10px] font-bold text-slate-600 tabular-nums shrink-0 cursor-pointer transition-colors"
              >
                +{extraSwatchCount}
              </button>
            )}

            <button
              type="button"
              onClick={() => setPaletteOpen((v) => !v)}
              aria-label="Detail warna yang digunakan"
              title="Lihat rincian warna & cek kenyamanan tampilan"
              className="w-6 h-6 rounded-md inline-flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0 cursor-pointer"
            >
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-150 ${
                  paletteOpen ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>

          {/* Popover Detail Palet Warna Web */}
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
          <div className="px-2.5 pb-2 pt-1.5 border-t border-slate-100 space-y-1.5">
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
          <div className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-[#F4F7FB]">
            {/* Contextual Bottom Navbar Quick Controls */}
            <div className="p-3 rounded-xl border border-[#00C98A]/40 bg-white space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-[#17243D]">
                    {label('komponen.navbar.quickTitle', 'Editor Cepat Bottom Navbar')}
                  </div>
                  {isVisible('komponen.navbar.quickDesc') && (
                    <div className="text-[11px] text-[#8FA4BF]">
                      {label('komponen.navbar.quickDesc', 'Tersinkron langsung dengan Tema → Bottom')}
                    </div>
                  )}
                </div>
                {onUpdateBottomNavbar ? (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateBottomNavbar((prev) => ({ ...prev, enabled: !prev.enabled }))
                    }
                    className={`px-2 py-0.5 rounded text-[11px] font-bold border transition-colors cursor-pointer ${
                      bottomNavbar.enabled
                        ? 'bg-[#ECFDF6] text-[#008F63] border-[#00C98A]/50'
                        : 'bg-[#F1F5F9] text-[#64748B] border-[#DCE5EF]'
                    }`}
                  >
                    {bottomNavbar.enabled ? 'Aktif' : 'Nonaktif'}
                  </button>
                ) : (
                  <span
                    className={`px-1.5 py-0.5 rounded text-[11px] font-bold ${
                      bottomNavbar.enabled
                        ? 'bg-[#ECFDF6] text-[#008F63]'
                        : 'bg-[#F1F5F9] text-[#64748B]'
                    }`}
                  >
                    {bottomNavbar.enabled ? 'Aktif' : 'Nonaktif'}
                  </span>
                )}
              </div>

              {onUpdateBottomNavbar && (
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { floating: false, label: 'Menempel Bawah' },
                      { floating: true, label: 'Mengambang' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={String(opt.floating)}
                      type="button"
                      onClick={() =>
                        onUpdateBottomNavbar((prev) => ({
                          ...prev,
                          floating: opt.floating,
                          barWidthPercent: opt.floating ? prev.barWidthPercent ?? 94 : 100,
                          bottomOffset: opt.floating ? prev.bottomOffset ?? 12 : 0,
                          borderRadius: opt.floating ? prev.borderRadius ?? 20 : 0,
                        }))
                      }
                      className={`py-1 px-2 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                        Boolean(bottomNavbar.floating) === opt.floating
                          ? 'bg-[#17243D] text-white border-[#17243D]'
                          : 'bg-[#F8FAFC] text-[#51637D] border-[#DCE5EF] hover:border-[#00C98A]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}

              {/* Quick 5-menu switcher */}
              <div className="space-y-1">
                <div className="text-[11px] font-semibold text-[#51637D]">
                  Pilih Menu ({bottomNavbar.items.length})
                </div>
                <div className="grid grid-cols-5 gap-1">
                  {bottomNavbar.items.map((it) => {
                    const isCur = it.id === (activeNavItemId ?? bottomNavbar.items[0]?.id);
                    return (
                      <button
                        key={it.id}
                        type="button"
                        onClick={() => {
                          onSelectNavItem?.(it.id);
                          onOpenNavbarSettings(it.id);
                        }}
                        title={it.label || 'Menu'}
                        className={`py-1 px-1 rounded-md border text-[11px] font-semibold truncate cursor-pointer transition-colors ${
                          isCur
                            ? 'bg-[#17243D] text-white border-[#17243D]'
                            : 'bg-[#F8FAFC] text-[#51637D] border-[#DCE5EF] hover:border-[#00C98A]'
                        } ${it.enabled === false ? 'opacity-50' : ''}`}
                      >
                        {it.label || 'Menu'}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {(() => {
              const activeNav =
                bottomNavbar.items.find((it) => it.id === activeNavItemId) ??
                bottomNavbar.items[0] ??
                null;
              if (!activeNav) return null;
              const children = activeNav.children ?? [];
              const patchActiveNav = (patch: Partial<typeof activeNav>) => {
                if (!onUpdateBottomNavbar) return;
                onUpdateBottomNavbar((prev) => ({
                  ...prev,
                  items: prev.items.map((it) =>
                    it.id === activeNav.id ? { ...it, ...patch } : it
                  ),
                }));
              };
              const addChildToNavSheet = (type: BlockType) => {
                if (!onUpdateBottomNavbar) return;
                const newBlk = createBlock(type, theme);
                patchActiveNav({
                  action: 'sheet',
                  children: [...children, { ...newBlk, style: { ...newBlk.style, marginBottom: 8 } }],
                });
              };
              return (
                <div className="p-3 rounded-xl border border-[#DCE5EF] bg-white space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-[#17243D] truncate">
                        Menu: {activeNav.label || 'Menu Navigasi'}
                      </div>
                      <div className="text-[11px] text-[#8FA4BF]">
                        {activeNav.action === 'sheet'
                          ? `Panel Modal · ${children.length} komponen`
                          : activeNav.action === 'scroll_top'
                          ? 'Aksi: Gulir ke Beranda'
                          : 'Aksi: Tautan Eksternal'}
                      </div>
                    </div>
                    {onUpdateBottomNavbar && (
                      <button
                        type="button"
                        onClick={() => patchActiveNav({ enabled: activeNav.enabled === false })}
                        className={`px-1.5 py-0.5 rounded text-[11px] font-bold border cursor-pointer ${
                          activeNav.enabled !== false
                            ? 'bg-[#ECFDF6] text-[#008F63] border-[#00C98A]/40'
                            : 'bg-[#F1F5F9] text-[#64748B] border-[#DCE5EF]'
                        }`}
                      >
                        {activeNav.enabled !== false ? 'Tampil' : 'Sembunyi'}
                      </button>
                    )}
                  </div>

                  {onUpdateBottomNavbar && (
                    <div className="space-y-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#51637D] mb-0.5">
                          Label Menu
                        </label>
                        <input
                          type="text"
                          value={activeNav.label}
                          onChange={(e) => patchActiveNav({ label: e.target.value })}
                          className="w-full px-2 py-1 text-[11px] rounded-md border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#51637D] mb-0.5">
                          Aksi Saat Diklik
                        </label>
                        <select
                          value={activeNav.action}
                          onChange={(e) =>
                            patchActiveNav({ action: e.target.value as BottomNavbarItemAction })
                          }
                          className="w-full px-2 py-1 text-[11px] rounded-md border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                        >
                          <option value="sheet">Buka Modal Sheet</option>
                          <option value="scroll_top">Ke Atas / Beranda</option>
                          <option value="link">Buka Tautan / WA</option>
                        </select>
                      </div>
                      {activeNav.action === 'link' && (
                        <div>
                          <label className="block text-[11px] font-semibold text-[#51637D] mb-0.5">
                            URL Tautan / WA
                          </label>
                          <input
                            type="url"
                            value={activeNav.linkUrl ?? ''}
                            onChange={(e) => patchActiveNav({ linkUrl: e.target.value })}
                            placeholder="https://wa.me/628..."
                            className="w-full px-2 py-1 text-[11px] rounded-md border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                          />
                        </div>
                      )}
                      {activeNav.action === 'sheet' && (
                        <>
                          <div>
                            <label className="block text-[11px] font-semibold text-[#51637D] mb-0.5">
                              Judul Panel Sheet
                            </label>
                            <input
                              type="text"
                              value={activeNav.sheetTitle}
                              onChange={(e) => patchActiveNav({ sheetTitle: e.target.value })}
                              placeholder={activeNav.label}
                              className="w-full px-2 py-1 text-[11px] rounded-md border border-[#DCE5EF] bg-white outline-none focus:border-[#00C98A]"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-[#51637D] mb-1">
                              Arah Buka Sheet
                            </label>
                            <div className="grid grid-cols-4 gap-1">
                              {(
                                [
                                  { id: 'bottom', label: 'Bawah' },
                                  { id: 'top', label: 'Atas' },
                                  { id: 'right', label: 'Kanan' },
                                  { id: 'left', label: 'Kiri' },
                                ] as Array<{ id: MenuIconSheetPosition; label: string }>
                              ).map((pos) => (
                                <button
                                  key={pos.id}
                                  type="button"
                                  onClick={() => patchActiveNav({ sheetPosition: pos.id })}
                                  className={`py-1 px-1 rounded border text-[11px] font-semibold cursor-pointer ${
                                    (activeNav.sheetPosition ?? 'bottom') === pos.id
                                      ? 'bg-[#17243D] text-white border-[#17243D]'
                                      : 'bg-[#F8FAFC] text-[#51637D] border-[#DCE5EF] hover:border-[#00C98A]'
                                  }`}
                                >
                                  {pos.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  {activeNav.action === 'sheet' && (
                    <div className="space-y-1.5 pt-1 border-t border-[#DCE5EF]">
                      <div className="text-[11px] font-semibold text-[#51637D]">
                        Komponen di Dalam Sheet ({children.length})
                      </div>
                      {children.length > 0 ? (
                        <div className="space-y-1">
                          {children.map((child, idx) => (
                            <div
                              key={child.id}
                              className="flex items-center gap-1 px-2 py-1.5 rounded-lg border border-[#DCE5EF] bg-[#F8FAFC] hover:border-[#00C98A]"
                            >
                              <button
                                type="button"
                                onClick={() => onSelectBlock(child.id)}
                                className="flex-1 min-w-0 flex items-center justify-between gap-1 text-left cursor-pointer"
                              >
                                <span className="text-[11px] font-semibold text-[#17243D] truncate">
                                  {idx + 1}. {child.label || BLOCK_TYPE_NAMES[child.type]}
                                </span>
                                <ChevronRight className="w-3 h-3 text-[#8FA4BF] shrink-0" />
                              </button>
                              {onUpdateBottomNavbar && (
                                <button
                                  type="button"
                                  title="Hapus dari sheet"
                                  onClick={() =>
                                    patchActiveNav({
                                      children: children.filter((c) => c.id !== child.id),
                                    })
                                  }
                                  className="p-0.5 rounded text-[#8FA4BF] hover:text-red-600 hover:bg-red-50 cursor-pointer shrink-0"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[11px] text-[#8FA4BF] leading-relaxed">
                          Sheet masih kosong. Tambahkan komponen cepat di bawah ini.
                        </p>
                      )}
                      {onUpdateBottomNavbar && (
                        <div className="grid grid-cols-2 gap-1 pt-1">
                          {(
                            [
                              { type: 'text', label: 'Teks' },
                              { type: 'button', label: 'Tombol' },
                              { type: 'image', label: 'Gambar' },
                              { type: 'maps_place', label: 'Maps' },
                            ] as Array<{ type: BlockType; label: string }>
                          ).map((quick) => (
                            <button
                              key={quick.type}
                              type="button"
                              onClick={() => addChildToNavSheet(quick.type)}
                              className="inline-flex items-center justify-center gap-1 py-1 px-1.5 rounded-md border border-[#DCE5EF] bg-white hover:border-[#00C98A] hover:bg-[#ECFDF6] text-[11px] font-semibold text-[#17243D] cursor-pointer"
                            >
                              <Plus className="w-2.5 h-2.5 text-[#00A873]" />
                              <span>{quick.label}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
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
