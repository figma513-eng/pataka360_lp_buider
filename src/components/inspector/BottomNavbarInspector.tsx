import React, { useState } from 'react';
import {
  LayoutGrid,
  Palette,
  PanelBottom,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  BlockType,
  BottomNavbarConfig,
  BottomNavbarItem,
  BottomNavbarItemAction,
  BuilderBlock,
  BuilderSubPage,
  MenuIconSheetPosition,
  PageTheme,
  ShadowPreset,
} from '../../types/builder';
import { BLOCK_TYPE_NAMES, createBlock, resolveNavbarMetrics } from '../../data/presets';
import { resolveButtonIcon } from '../../utils/buttonIcons';
import { useUiLabel } from '../../contexts/UiLabelsContext';
import { ButtonGlyph } from '../ButtonIcon';
import { IconPicker } from '../IconPicker';
import { AccordionSection, SliderRow, ToggleSwitch } from './InspectorPrimitives';
import { ColorLibraryPicker } from './ColorLibraryPicker';

interface BottomNavbarInspectorProps {
  bottomNavbar: BottomNavbarConfig;
  activeNavItemId?: string;
  theme: PageTheme;
  blocks: BuilderBlock[];
  pages: BuilderSubPage[];
  onAddSubPage?: () => string | null;
  onUpdateBottomNavbar?: (updater: (prev: BottomNavbarConfig) => BottomNavbarConfig) => void;
  onSelectNavItem?: (id: string) => void;
  onSelectBlock: (id: string | null) => void;
  onAddChildToContainer?: (containerId: string, type: BlockType) => void;
}

const slotLabel = (idx: number): string => {
  if (idx === 0) return 'Menu Kiri 1';
  if (idx === 1) return 'Menu Kiri 2';
  if (idx === 2) return 'Menu Tengah (Home)';
  if (idx === 3) return 'Menu Kanan 1';
  return 'Menu Kanan 2';
};

export const BottomNavbarInspector: React.FC<BottomNavbarInspectorProps> = ({
  bottomNavbar,
  activeNavItemId,
  theme,
  blocks,
  pages,
  onAddSubPage,
  onUpdateBottomNavbar,
  onSelectNavItem,
  onSelectBlock,
  onAddChildToContainer,
}) => {
  const { label, isVisible } = useUiLabel();
  const [openSec, setOpenSec] = useState({
    menu: true,
    model: true,
    size: false,
    sheetGap: false,
    colors: false,
  });
  const [iconStateTab, setIconStateTab] = useState<'passive' | 'active'>('passive');

  const navItems = bottomNavbar.items;
  const navMetrics = resolveNavbarMetrics(bottomNavbar);
  const activeNavItem =
    navItems.find((it) => it.id === activeNavItemId) ?? navItems[0] ?? null;

  const updateNavItem = (itemId: string, patch: Partial<BottomNavbarItem>) => {
    if (!onUpdateBottomNavbar) return;
    onUpdateBottomNavbar((prev) => ({
      ...prev,
      items: prev.items.map((it) => (it.id === itemId ? { ...it, ...patch } : it)),
    }));
  };

  const applyNavSheetTemplate = (
    itemId: string,
    tpl: 'galeri' | 'belanja' | 'kontak' | 'alamat' | 'form'
  ) => {
    let nextTitle = 'Informasi';
    let nextChildren: BuilderBlock[] = [];
    if (tpl === 'galeri') {
      nextTitle = 'Galeri Foto & Karya';
      const blk = createBlock('carousel', theme);
      nextChildren = [{ ...blk, style: { ...blk.style, marginBottom: 0 } }];
    } else if (tpl === 'belanja') {
      nextTitle = 'Belanja & Produk';
      const blk = createBlock('catalog', theme);
      nextChildren = [{ ...blk, style: { ...blk.style, marginBottom: 0 } }];
    } else if (tpl === 'kontak') {
      nextTitle = 'Hubungi Kami';
      const txt = createBlock('text', theme);
      const btn = createBlock('button', theme);
      const soc = createBlock('social', theme);
      nextChildren = [
        {
          ...txt,
          label: 'Info Kontak',
          style: { ...txt.style, align: 'left', marginBottom: 10 },
          content: {
            text: 'Pilih saluran tercepat untuk terhubung langsung dengan tim kami.',
            variant: 'body',
            fontWeight: 'normal',
          },
        },
        {
          ...btn,
          label: 'Tombol WhatsApp',
          style: { ...btn.style, marginBottom: 12 },
          content: {
            label: 'Chat via WhatsApp',
            url: 'https://wa.me/6281234567890',
            buttonBg: '#059669',
            buttonText: '#FFFFFF',
            buttonIcon: 'phone',
          },
        },
        { ...soc, style: { ...soc.style, marginBottom: 0 } },
      ];
    } else if (tpl === 'alamat') {
      nextTitle = 'Alamat & Lokasi Maps';
      const blk = createBlock('maps_place', theme);
      nextChildren = [{ ...blk, style: { ...blk.style, marginBottom: 0 } }];
    } else {
      nextTitle = 'Formulir Pesan';
      const blk = createBlock('form', theme);
      nextChildren = [{ ...blk, style: { ...blk.style, marginBottom: 0 } }];
    }
    updateNavItem(itemId, {
      action: 'sheet',
      sheetTitle: nextTitle,
      children: nextChildren,
    });
  };

  const addChildToNavSheet = (itemId: string, type: BlockType) => {
    if (onAddChildToContainer) {
      onAddChildToContainer(itemId, type);
      return;
    }
    if (!onUpdateBottomNavbar) return;
    const target = navItems.find((i) => i.id === itemId);
    const currentChildren = target?.children ?? [];
    const newBlk = createBlock(type, theme);
    updateNavItem(itemId, {
      action: 'sheet',
      children: [...currentChildren, { ...newBlk, style: { ...newBlk.style, marginBottom: 8 } }],
    });
  };

  return (
    <div className="flex-1 overflow-y-auto p-2.5 space-y-2 bg-[#F4F7FB]">
      {/* Header Status Bar */}
      <div className="p-2.5 rounded-xl border border-[#00C98A]/40 bg-white flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-xs font-bold text-[#17243D] truncate">
            {label('home.field.navbarBawah', 'Navbar Bawah')}
          </div>
          {isVisible('home.desc.navbarBawah') && (
            <div className="text-[11px] text-[#8FA4BF] truncate">
              {label('home.desc.navbarBawah', 'Menu mengambang & Modal Bottom Sheet')}
            </div>
          )}
        </div>
        {onUpdateBottomNavbar && (
          <ToggleSwitch
            checked={bottomNavbar.enabled}
            onChange={(checked) =>
              onUpdateBottomNavbar((prev) => ({ ...prev, enabled: checked }))
            }
            label="Aktifkan Navbar Bawah"
          />
        )}
      </div>

      {/* 1. Editor 5 Menu Navbar */}
      <AccordionSection
        id="nav_items"
        title={label('home.field.menuNavbar', '5 Menu Navbar')}
        icon={<LayoutGrid className="w-3.5 h-3.5" />}
        badge={activeNavItem?.label || `${navItems.length} menu`}
        isOpen={openSec.menu}
        onToggle={() => setOpenSec((s) => ({ ...s, menu: !s.menu }))}
      >
        <div className="space-y-3">
          <div className="grid grid-cols-5 gap-1">
            {navItems.map((it) => {
              const isSelectedNav = activeNavItem?.id === it.id;
              const icId = resolveButtonIcon(it.icon, it.label);
              const passiveGlyph = icId === 'none' ? 'info' : icId;
              const hasExplicitAct = Boolean(it.activeIcon && it.activeIcon !== 'none');
              const glyph = isSelectedNav && hasExplicitAct ? it.activeIcon! : passiveGlyph;
              const glyphUrl = isSelectedNav
                ? it.activeIconUrl || (hasExplicitAct ? '' : it.iconUrl)
                : it.iconUrl;
              const glyphVar = isSelectedNav
                ? it.activeIconStyle ?? navMetrics.activeIconStyle
                : it.iconStyle ?? navMetrics.inactiveIconStyle;
              return (
                <button
                  key={it.id}
                  type="button"
                  onClick={() => onSelectNavItem?.(it.id)}
                  className={`relative flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-lg border text-center transition-all cursor-pointer min-w-0 ${
                    isSelectedNav
                      ? 'bg-[#17243D] text-white border-[#17243D] shadow-xs'
                      : 'bg-[#F0F5FA] text-[#17243D] border-[#DCE5EF] hover:border-[#8FA4BF]'
                  } ${it.enabled === false ? 'opacity-50' : ''}`}
                >
                  <span
                    className={`absolute top-1 right-1 w-1.5 h-1.5 rounded-full ${
                      it.enabled !== false ? 'bg-[#00C98A]' : 'bg-[#8FA4BF]'
                    }`}
                  />
                  <ButtonGlyph
                    icon={glyph}
                    iconUrl={glyphUrl}
                    variant={glyphVar}
                    className="w-3.5 h-3.5 shrink-0"
                  />
                  <span className="text-[10px] font-semibold truncate max-w-full">
                    {it.label || 'Menu'}
                  </span>
                </button>
              );
            })}
          </div>

          {activeNavItem && (() => {
            const activeIdx = navItems.findIndex((i) => i.id === activeNavItem.id);
            const activeIcon = resolveButtonIcon(activeNavItem.icon, activeNavItem.label);
            return (
              <div className="pt-2 border-t border-[#DCE5EF] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-[#17243D]">
                      {activeNavItem.label || 'Menu'}
                    </div>
                    <div className="text-[11px] text-[#8FA4BF]">{slotLabel(activeIdx)}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-medium text-[#51637D]">
                      {activeNavItem.enabled !== false ? 'Aktif' : 'Nonaktif'}
                    </span>
                    <ToggleSwitch
                      checked={activeNavItem.enabled !== false}
                      onChange={(checked) => updateNavItem(activeNavItem.id, { enabled: checked })}
                      label={`Aktifkan menu ${activeNavItem.label}`}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#17243D] mb-1">
                    Label Menu
                  </label>
                  <input
                    type="text"
                    value={activeNavItem.label}
                    onChange={(e) => updateNavItem(activeNavItem.id, { label: e.target.value })}
                    placeholder="Contoh: Galeri"
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white focus:border-[#00C98A] outline-none"
                  />
                </div>

                <div className="p-2.5 rounded-xl bg-[#F0F5FA]/70 border border-[#DCE5EF] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#17243D]">
                      Ikon Menu (Pasif &amp; Aktif)
                    </span>
                    {/* Live Mini Preview Pasif -> Aktif */}
                    {(() => {
                      const passiveIcon = activeIcon === 'none' ? 'info' : activeIcon;
                      const hasExpAct = Boolean(
                        activeNavItem.activeIcon && activeNavItem.activeIcon !== 'none'
                      );
                      const effActIcon = hasExpAct ? activeNavItem.activeIcon! : passiveIcon;
                      const effActUrl =
                        activeNavItem.activeIconUrl ||
                        (hasExpAct ? '' : activeNavItem.iconUrl ?? '');
                      const effPasVar = activeNavItem.iconStyle ?? navMetrics.inactiveIconStyle;
                      const effActVar =
                        activeNavItem.activeIconStyle ?? navMetrics.activeIconStyle;
                      return (
                        <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-white border border-[#DCE5EF]">
                          <span
                            title={`Pasif (${effPasVar})`}
                            className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500"
                          >
                            <ButtonGlyph
                              icon={passiveIcon}
                              iconUrl={activeNavItem.iconUrl}
                              variant={effPasVar}
                              className="w-3.5 h-3.5"
                            />
                          </span>
                          <span className="text-[10px] text-slate-300">→</span>
                          <span
                            title={`Aktif (${effActVar})`}
                            className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#17243D]"
                          >
                            <ButtonGlyph
                              icon={effActIcon}
                              iconUrl={effActUrl}
                              variant={effActVar}
                              className="w-3.5 h-3.5"
                            />
                          </span>
                        </div>
                      );
                    })()}
                  </div>

                  {/* Tab Switcher: Ikon Pasif vs Ikon Aktif */}
                  <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-white border border-[#DCE5EF]">
                    <button
                      type="button"
                      onClick={() => setIconStateTab('passive')}
                      className={`py-1 px-2 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                        iconStateTab === 'passive'
                          ? 'bg-[#17243D] text-white'
                          : 'text-[#51637D] hover:bg-[#F0F5FA]'
                      }`}
                    >
                      Saat Pasif (Normal)
                    </button>
                    <button
                      type="button"
                      onClick={() => setIconStateTab('active')}
                      className={`py-1 px-2 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                        iconStateTab === 'active'
                          ? 'bg-[#00A873] text-white'
                          : 'text-[#51637D] hover:bg-[#F0F5FA]'
                      }`}
                    >
                      Saat Aktif (Dipilih)
                    </button>
                  </div>

                  {/* Gaya Ikon (Ikuti Global / Outline / Fill) */}
                  {(() => {
                    const currentOverride =
                      iconStateTab === 'active'
                        ? activeNavItem.activeIconStyle
                        : activeNavItem.iconStyle;
                    const globalStyle =
                      iconStateTab === 'active'
                        ? navMetrics.activeIconStyle
                        : navMetrics.inactiveIconStyle;
                    const resolvedPickerStyle = currentOverride ?? globalStyle;
                    const hasCustomActive = Boolean(
                      (activeNavItem.activeIcon && activeNavItem.activeIcon !== 'none') ||
                        activeNavItem.activeIconUrl
                    );
                    const pickerIcon =
                      iconStateTab === 'active'
                        ? activeNavItem.activeIcon && activeNavItem.activeIcon !== 'none'
                          ? activeNavItem.activeIcon
                          : activeIcon === 'none'
                          ? 'info'
                          : activeIcon
                        : activeIcon === 'none'
                        ? 'info'
                        : activeIcon;
                    const pickerUrl =
                      iconStateTab === 'active'
                        ? activeNavItem.activeIconUrl ?? ''
                        : activeNavItem.iconUrl ?? '';

                    return (
                      <>
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold text-[#51637D]">
                              Gaya Ikon {iconStateTab === 'active' ? 'Aktif' : 'Pasif'}
                            </span>
                            {iconStateTab === 'active' && hasCustomActive && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateNavItem(activeNavItem.id, {
                                    activeIcon: undefined,
                                    activeIconUrl: '',
                                  })
                                }
                                className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#00A873] hover:underline cursor-pointer"
                              >
                                <RotateCcw className="w-2.5 h-2.5" />
                                <span>Samakan Ikon</span>
                              </button>
                            )}
                          </div>
                          <div className="grid grid-cols-3 gap-1">
                            {(
                              [
                                {
                                  id: 'inherit',
                                  label: `Global (${globalStyle === 'fill' ? 'Fill' : 'Outline'})`,
                                },
                                { id: 'outline', label: 'Outline' },
                                { id: 'fill', label: 'Fill' },
                              ] as const
                            ).map((st) => {
                              const isSel =
                                st.id === 'inherit'
                                  ? currentOverride === undefined
                                  : currentOverride === st.id;
                              return (
                                <button
                                  key={st.id}
                                  type="button"
                                  onClick={() =>
                                    updateNavItem(
                                      activeNavItem.id,
                                      iconStateTab === 'active'
                                        ? {
                                            activeIconStyle:
                                              st.id === 'inherit' ? undefined : st.id,
                                          }
                                        : {
                                            iconStyle: st.id === 'inherit' ? undefined : st.id,
                                          }
                                    )
                                  }
                                  className={`py-1 px-1.5 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer truncate ${
                                    isSel
                                      ? 'bg-[#17243D] text-white border-[#17243D]'
                                      : 'bg-white text-[#51637D] border-[#DCE5EF] hover:border-[#8FA4BF]'
                                  }`}
                                >
                                  {st.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {iconStateTab === 'active' && !hasCustomActive && (
                          <div className="px-2 py-1.5 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-[10.5px] text-[#065F46]">
                            Otomatis memakai ikon yang sama dengan mode pasif dalam gaya{' '}
                            <strong>{resolvedPickerStyle === 'fill' ? 'Fill' : 'Outline'}</strong>.
                            Pilih ikon di bawah jika ingin bentuk berbeda saat aktif.
                          </div>
                        )}

                        <IconPicker
                          selectedIcon={pickerIcon}
                          iconUrl={pickerUrl}
                          iconStyle={resolvedPickerStyle}
                          onChangeIconStyle={(nextStyle) =>
                            updateNavItem(
                              activeNavItem.id,
                              iconStateTab === 'active'
                                ? { activeIconStyle: nextStyle }
                                : { iconStyle: nextStyle }
                            )
                          }
                          allowNone={false}
                          accentVariant="emerald"
                          onSelectIcon={(icon) =>
                            updateNavItem(
                              activeNavItem.id,
                              iconStateTab === 'active'
                                ? { activeIcon: icon }
                                : { icon }
                            )
                          }
                          onChangeIconUrl={(url) =>
                            updateNavItem(
                              activeNavItem.id,
                              iconStateTab === 'active'
                                ? { activeIconUrl: url }
                                : { iconUrl: url }
                            )
                          }
                        />
                      </>
                    );
                  })()}
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#17243D] mb-1">
                    Aksi Saat Diklik
                  </label>
                  <select
                    value={activeNavItem.action}
                    onChange={(e) =>
                      updateNavItem(activeNavItem.id, {
                        action: e.target.value as BottomNavbarItemAction,
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white focus:border-[#00C98A] outline-none"
                  >
                    <option value="sheet">Buka Modal Bottom Sheet</option>
                    <option value="scroll_top">Ke Atas / Beranda (Home)</option>
                    <option value="category">Sebagai Kategori (Filter / Lompat)</option>
                    <option value="page">Buka Halaman (Sub-Halaman IDEA)</option>
                    <option value="cart">Buka Keranjang Pesanan</option>
                    <option value="card">Lompat ke Bagian / Card</option>
                    <option value="link">Buka Tautan / Link WA</option>
                  </select>
                </div>

                {activeNavItem.action === 'category' && (() => {
                  const catMode = activeNavItem.categoryMode === 'jump' ? 'jump' : 'filter';
                  const isShowAll = Boolean(activeNavItem.categoryShowAll);
                  const selectedIds = activeNavItem.categoryTargetIds ?? [];
                  const toggleTargetId = (tid: string) => {
                    const exists = selectedIds.includes(tid);
                    const next = exists
                      ? selectedIds.filter((id) => id !== tid)
                      : [...selectedIds, tid];
                    updateNavItem(activeNavItem.id, { categoryTargetIds: next });
                  };
                  const selectableBlocks = blocks.filter((blk) => blk.type !== 'category_tabs');
                  return (
                    <div className="p-2.5 rounded-xl bg-[#F0F9F6]/80 border border-[#CBEFE2] space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-[#17243D]">
                          Pengaturan Kategori Navbar
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-[#ECFDF5] text-[#059669] text-[10px] font-bold">
                          {isShowAll ? 'Semua' : catMode === 'jump' ? 'Lompat' : 'Filter'}
                        </span>
                      </div>

                      <div>
                        <div className="text-[11px] font-medium text-[#51637D] mb-1">
                          Mode Kategori
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {(
                            [
                              { id: 'filter', label: 'Filter Card / Blok' },
                              { id: 'jump', label: 'Lompat ke Bagian' },
                            ] as const
                          ).map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() =>
                                updateNavItem(activeNavItem.id, { categoryMode: m.id })
                              }
                              className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                                catMode === m.id
                                  ? 'bg-[#17243D] text-white border-[#17243D]'
                                  : 'bg-white text-[#51637D] border-[#DCE5EF] hover:border-[#8FA4BF]'
                              }`}
                            >
                              {m.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <div className="min-w-0">
                          <div className="text-[11px] font-semibold text-[#17243D]">
                            Tampilkan Semua (Reset)
                          </div>
                          <div className="text-[10px] text-[#51637D]">
                            Aktifkan untuk tombol &quot;Semua&quot; agar membuka kembali semua produk
                          </div>
                        </div>
                        <ToggleSwitch
                          checked={isShowAll}
                          onChange={(checked) =>
                            updateNavItem(activeNavItem.id, { categoryShowAll: checked })
                          }
                          label="Tampilkan Semua Kategori"
                        />
                      </div>

                      {!isShowAll && (
                        <>
                          <div>
                            <label className="block text-[11px] font-medium text-[#51637D] mb-1">
                              Kata Kunci Kategori (Opsional)
                            </label>
                            <input
                              type="text"
                              value={activeNavItem.categoryTargetTitle ?? ''}
                              onChange={(e) =>
                                updateNavItem(activeNavItem.id, {
                                  categoryTargetTitle: e.target.value,
                                })
                              }
                              placeholder={`Kosong = ikuti label "${activeNavItem.label || 'Menu'}"`}
                              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white focus:border-[#00C98A] outline-none"
                            />
                          </div>

                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold text-[#17243D]">
                                Pilih Blok / Card Ditampilkan ({selectedIds.length})
                              </span>
                              {selectedIds.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateNavItem(activeNavItem.id, { categoryTargetIds: [] })
                                  }
                                  className="text-[10px] font-semibold text-rose-600 hover:underline cursor-pointer"
                                >
                                  Reset
                                </button>
                              )}
                            </div>
                            <div className="max-h-40 overflow-y-auto rounded-lg border border-[#DCE5EF] bg-white divide-y divide-[#EEF3F8]">
                              {selectableBlocks.length === 0 ? (
                                <div className="px-2.5 py-2 text-[11px] text-[#8FA4BF]">
                                  Belum ada blok di halaman utama.
                                </div>
                              ) : (
                                selectableBlocks.map((blk, idx) => {
                                  const blkChecked = selectedIds.includes(blk.id);
                                  const blkLabel =
                                    blk.label?.trim() || BLOCK_TYPE_NAMES[blk.type] || blk.type;
                                  const subCards: Array<{ id: string; title: string }> = [];
                                  if (blk.type === 'catalog' && Array.isArray(blk.content.catalogItems)) {
                                    blk.content.catalogItems.forEach((ci) => {
                                      if (ci.id) subCards.push({ id: `${blk.id}::${ci.id}`, title: ci.title || 'Produk' });
                                    });
                                  } else if (blk.type === 'fnb_catalog' && Array.isArray(blk.content.fnbItems)) {
                                    blk.content.fnbItems.forEach((fi) => {
                                      if (fi.id) subCards.push({ id: `${blk.id}::${fi.id}`, title: fi.title || 'Menu' });
                                    });
                                  }
                                  return (
                                    <div key={blk.id} className="px-2 py-1.5">
                                      <label className="flex items-center gap-2 cursor-pointer text-[11px] text-[#17243D]">
                                        <input
                                          type="checkbox"
                                          checked={blkChecked}
                                          onChange={() => toggleTargetId(blk.id)}
                                          className="w-3.5 h-3.5 accent-[#00A873] cursor-pointer shrink-0"
                                        />
                                        <span className="font-semibold truncate">
                                          {idx + 1}. {blkLabel}
                                        </span>
                                      </label>
                                      {subCards.length > 0 && (
                                        <div className="mt-1 pl-5 space-y-1">
                                          {subCards.map((sc) => (
                                            <label
                                              key={sc.id}
                                              className="flex items-center gap-1.5 cursor-pointer text-[10.5px] text-[#51637D]"
                                            >
                                              <input
                                                type="checkbox"
                                                checked={selectedIds.includes(sc.id)}
                                                onChange={() => toggleTargetId(sc.id)}
                                                className="w-3 h-3 accent-[#00A873] cursor-pointer shrink-0"
                                              />
                                              <span className="truncate">{sc.title}</span>
                                            </label>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })
                              )}
                            </div>
                            <div className="text-[10px] text-[#51637D] leading-snug">
                              Jika tidak dicentang, sistem otomatis mencocokkan blok/produk berdasarkan kata kunci atau label menu.
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })()}

                {activeNavItem.action === 'page' && (
                  <div className="p-2.5 rounded-xl bg-[#F0F5FA]/60 border border-[#DCE5EF] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-[11px] font-semibold text-[#17243D]">
                        Pilih Halaman Tujuan
                      </label>
                      {onAddSubPage && (
                        <button
                          type="button"
                          onClick={() => {
                            const newPageId = onAddSubPage();
                            if (newPageId) {
                              updateNavItem(activeNavItem.id, { targetPageId: newPageId });
                            }
                          }}
                          className="inline-flex items-center gap-1 text-[10px] font-bold text-[#059669] hover:text-[#047857] cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          Buat Halaman
                        </button>
                      )}
                    </div>
                    <select
                      value={activeNavItem.targetPageId ?? ''}
                      onChange={(e) =>
                        updateNavItem(activeNavItem.id, {
                          targetPageId: e.target.value || undefined,
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white focus:border-[#00C98A] outline-none"
                    >
                      <option value="home">Halaman Utama (Beranda)</option>
                      {pages.map((pg) => (
                        <option key={pg.id} value={pg.id}>
                          {pg.title || 'Sub-Halaman'}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {activeNavItem.action === 'card' && (
                  <div className="p-2.5 rounded-xl bg-[#F0F5FA]/60 border border-[#DCE5EF] space-y-1.5">
                    <label className="block text-[11px] font-semibold text-[#17243D]">
                      Pilih Bagian / Card Tujuan
                    </label>
                    <select
                      value={activeNavItem.targetBlockId ?? ''}
                      onChange={(e) =>
                        updateNavItem(activeNavItem.id, {
                          targetBlockId: e.target.value || undefined,
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white focus:border-[#00C98A] outline-none"
                    >
                      <option value="">-- Pilih Bagian --</option>
                      {blocks.map((blk, idx) => (
                        <option key={blk.id} value={blk.id}>
                          {idx + 1}. {blk.label?.trim() || BLOCK_TYPE_NAMES[blk.type] || blk.type}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {activeNavItem.action === 'cart' && (
                  <div className="p-2.5 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-[11px] text-[#065F46] leading-snug">
                    Menu ini akan langsung membuka halaman <strong>Keranjang Pesanan</strong> saat diklik pengunjung.
                  </div>
                )}

                {activeNavItem.action === 'link' && (
                  <div className="p-2.5 rounded-xl bg-[#F0F5FA]/60 border border-[#DCE5EF] space-y-1.5">
                    <label className="block text-[11px] font-semibold text-[#17243D]">
                      URL Tautan / WhatsApp
                    </label>
                    <input
                      type="url"
                      value={activeNavItem.linkUrl ?? ''}
                      onChange={(e) =>
                        updateNavItem(activeNavItem.id, { linkUrl: e.target.value })
                      }
                      placeholder="https://wa.me/62812... atau https://..."
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white focus:border-[#00C98A] outline-none"
                    />
                  </div>
                )}

                {activeNavItem.action === 'sheet' && (
                  <div className="p-2.5 rounded-xl bg-[#F0F5FA]/60 border border-[#DCE5EF] space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#17243D]">
                        Isi Modal Bottom Sheet
                      </span>
                      <span className="text-[11px] text-[#8FA4BF] tabular-nums">
                        {activeNavItem.children.length} elemen
                      </span>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-[#51637D] mb-1">
                        Judul Modal Sheet
                      </label>
                      <input
                        type="text"
                        value={activeNavItem.sheetTitle}
                        onChange={(e) =>
                          updateNavItem(activeNavItem.id, { sheetTitle: e.target.value })
                        }
                        placeholder={activeNavItem.label}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#DCE5EF] bg-white focus:border-[#00C98A] outline-none"
                      />
                    </div>

                    <div>
                      <div className="text-[11px] font-medium text-[#51637D] mb-1">
                        Arah Buka Sheet
                      </div>
                      <div className="grid grid-cols-4 gap-1">
                        {(
                          [
                            { id: 'bottom', label: 'Bawah' },
                            { id: 'top', label: 'Atas' },
                            { id: 'right', label: 'Kanan' },
                            { id: 'left', label: 'Kiri' },
                          ] as { id: MenuIconSheetPosition; label: string }[]
                        ).map((pos) => {
                          const activePos = (activeNavItem.sheetPosition ?? 'bottom') === pos.id;
                          return (
                            <button
                              key={pos.id}
                              type="button"
                              onClick={() =>
                                updateNavItem(activeNavItem.id, { sheetPosition: pos.id })
                              }
                              className={`py-1 px-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                                activePos
                                  ? 'bg-[#17243D] text-white border-[#17243D]'
                                  : 'bg-white text-[#51637D] border-[#DCE5EF] hover:border-[#8FA4BF]'
                              }`}
                            >
                              {pos.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] font-semibold text-[#51637D] mb-1.5">
                        Isi Cepat Template
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {(
                          [
                            { id: 'galeri', label: 'Galeri Foto' },
                            { id: 'belanja', label: 'Katalog Belanja' },
                            { id: 'kontak', label: 'Kontak & WA' },
                            { id: 'alamat', label: 'Alamat & Maps' },
                            { id: 'form', label: 'Form Isian' },
                          ] as const
                        ).map((tpl) => (
                          <button
                            key={tpl.id}
                            type="button"
                            onClick={() => applyNavSheetTemplate(activeNavItem.id, tpl.id)}
                            className="py-1.5 px-2 rounded-lg bg-white border border-[#DCE5EF] hover:border-[#00C98A] text-[11px] font-medium text-[#17243D] cursor-pointer text-left truncate transition-colors"
                          >
                            {tpl.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] font-semibold text-[#51637D] mb-1.5">
                        Elemen di Dalam Modal
                      </div>
                      {activeNavItem.children.length > 0 ? (
                        <div className="space-y-1.5">
                          {activeNavItem.children.map((child, cIdx) => (
                            <div
                              key={child.id}
                              className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border border-[#DCE5EF] bg-white"
                            >
                              <button
                                type="button"
                                onClick={() => onSelectBlock(child.id)}
                                className="min-w-0 flex-1 text-left cursor-pointer hover:text-[#00A873]"
                              >
                                <div className="text-xs font-semibold text-[#17243D] truncate">
                                  {cIdx + 1}.{' '}
                                  {child.label.trim() ||
                                    label(
                                      `komponen.type.${child.type}`,
                                      BLOCK_TYPE_NAMES[child.type]
                                    )}
                                </div>
                                <div className="text-[11px] text-[#8FA4BF] truncate">
                                  {label(
                                    `komponen.type.${child.type}`,
                                    BLOCK_TYPE_NAMES[child.type]
                                  )}{' '}
                                  · Klik untuk edit
                                </div>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  updateNavItem(activeNavItem.id, {
                                    children: activeNavItem.children.filter(
                                      (ch) => ch.id !== child.id
                                    ),
                                  })
                                }
                                title="Hapus elemen dari modal"
                                className="p-1 rounded hover:bg-red-50 text-[#8FA4BF] hover:text-red-600 cursor-pointer shrink-0"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="py-3 px-2.5 rounded-lg border border-dashed border-[#DCE5EF] bg-white text-center text-[11px] text-[#8FA4BF]">
                          Modal sheet ini masih kosong.
                        </div>
                      )}
                    </div>

                    <div>
                      <div className="text-[11px] font-semibold text-[#51637D] mb-1.5">
                        + Tambah Elemen ke Modal
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {(
                          [
                            { type: 'carousel', label: 'Galeri Foto' },
                            { type: 'catalog', label: 'Katalog Produk' },
                            { type: 'maps_place', label: 'Maps & Ulasan' },
                            { type: 'button', label: 'Tombol CTA' },
                            { type: 'text', label: 'Teks / Info' },
                            { type: 'social', label: 'Ikon Sosmed' },
                            { type: 'image', label: 'Gambar' },
                            { type: 'form', label: 'Form Isian' },
                          ] as { type: BlockType; label: string }[]
                        ).map((opt) => (
                          <button
                            key={opt.type}
                            type="button"
                            onClick={() => addChildToNavSheet(activeNavItem.id, opt.type)}
                            className="flex items-center gap-1 py-1.5 px-2 rounded-lg border border-[#DCE5EF] bg-white hover:border-[#00C98A] text-[11px] font-medium text-[#17243D] cursor-pointer truncate transition-colors"
                          >
                            <Plus className="w-3 h-3 text-[#00C98A] shrink-0" />
                            <span className="truncate">{opt.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      </AccordionSection>

      {/* 2. Model, Posisi & Cekung Cair */}
      {onUpdateBottomNavbar && (
        <AccordionSection
          id="nav_model"
          title="Model & Gaya Navbar"
          icon={<PanelBottom className="w-3.5 h-3.5" />}
          badge={
            navMetrics.layoutStyle === 'curved_notch'
              ? 'Cekung Cair'
              : navMetrics.layoutStyle === 'icon_tiles'
              ? 'Ikon Melayang'
              : 'Bar Standar'
          }
          isOpen={openSec.model}
          onToggle={() => setOpenSec((s) => ({ ...s, model: !s.model }))}
        >
          <div className="space-y-3">
            <div>
              <div className="text-xs font-semibold text-[#17243D] mb-1.5">
                Model Navbar Bawah
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'bar', label: 'Bar Standar' },
                    { id: 'icon_tiles', label: 'Ikon Melayang' },
                    { id: 'curved_notch', label: 'Cekung Cair' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      onUpdateBottomNavbar((prev) =>
                        opt.id === 'icon_tiles'
                          ? {
                              ...prev,
                              layoutStyle: 'icon_tiles',
                              floating: true,
                              showLabels: false,
                              tileSize: prev.tileSize ?? 52,
                              tileGap: prev.tileGap ?? 10,
                              iconSize: Math.max(20, prev.iconSize ?? 22),
                              borderRadius:
                                prev.borderRadius === undefined || prev.borderRadius === 0
                                  ? 18
                                  : prev.borderRadius,
                              bottomOffset:
                                prev.bottomOffset === undefined || prev.bottomOffset === 0
                                  ? 14
                                  : prev.bottomOffset,
                              barShadow: prev.barShadow ?? 'md',
                            }
                          : opt.id === 'curved_notch'
                          ? {
                              ...prev,
                              layoutStyle: 'curved_notch',
                              floating: false,
                              showLabels: false,
                              barBg:
                                prev.layoutStyle === 'curved_notch' ? prev.barBg : '#22B567',
                              textColor:
                                prev.layoutStyle === 'curved_notch' ? prev.textColor : '#FFFFFF',
                              notchOrbColor: prev.notchOrbColor || '#FFFFFF',
                              notchActiveIconColor: prev.notchActiveIconColor || '#475569',
                              notchOrbSize: prev.notchOrbSize ?? 50,
                              notchDepth: prev.notchDepth ?? 38,
                              notchGap: prev.notchGap ?? 7,
                              notchAnimStyle: prev.notchAnimStyle ?? 'smooth',
                              notchTouchRipple: prev.notchTouchRipple !== false,
                              iconSize:
                                prev.layoutStyle === 'curved_notch' ? prev.iconSize ?? 20 : 20,
                              barPaddingY:
                                prev.layoutStyle === 'curved_notch' ? prev.barPaddingY ?? 8 : 8,
                              barWidthPercent: 100,
                              bottomOffset: 0,
                              borderRadius: 0,
                              barShadow: prev.barShadow ?? 'md',
                            }
                          : {
                              ...prev,
                              layoutStyle: 'bar',
                              showLabels: true,
                            }
                      )
                    }
                    className={`py-1.5 px-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                      navMetrics.layoutStyle === opt.id
                        ? 'bg-[#17243D] text-white border-[#17243D]'
                        : 'bg-[#F0F5FA] text-[#51637D] border-[#DCE5EF] hover:bg-[#DCE5EF]/50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#F0F5FA]/60 border border-[#DCE5EF]">
              <div>
                <div className="text-xs font-semibold text-[#17243D]">Tampilkan Teks Label</div>
                <div className="text-[11px] text-[#8FA4BF]">
                  Default nonaktif pada mode Ikon Melayang &amp; Cekung Cair
                </div>
              </div>
              <ToggleSwitch
                checked={navMetrics.showLabels}
                onChange={(checked) =>
                  onUpdateBottomNavbar((prev) => ({ ...prev, showLabels: checked }))
                }
                label="Tampilkan teks di bawah ikon"
              />
            </div>

            {/* Gaya Ikon Global Saat Aktif & Pasif (Outline / Fill) */}
            <div className="p-2.5 rounded-xl bg-[#F0F5FA]/70 border border-[#DCE5EF] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#17243D]">
                  Gaya Ikon Aktif &amp; Pasif
                </span>
                <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white border border-[#DCE5EF]">
                  <ButtonGlyph
                    icon="home"
                    variant={navMetrics.inactiveIconStyle}
                    className="w-3.5 h-3.5 text-slate-400"
                  />
                  <span className="text-[10px] text-slate-300">→</span>
                  <ButtonGlyph
                    icon="home"
                    variant={navMetrics.activeIconStyle}
                    className="w-3.5 h-3.5 text-[#17243D]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="text-[10.5px] font-semibold text-[#51637D] mb-1">
                    Saat Aktif (Dipilih)
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {(
                      [
                        { id: 'outline', label: 'Outline' },
                        { id: 'fill', label: 'Fill' },
                      ] as const
                    ).map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() =>
                          onUpdateBottomNavbar((prev) => ({ ...prev, activeIconStyle: st.id }))
                        }
                        className={`inline-flex items-center justify-center gap-1 py-1 px-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                          navMetrics.activeIconStyle === st.id
                            ? 'bg-[#17243D] text-white border-[#17243D]'
                            : 'bg-white text-[#51637D] border-[#DCE5EF] hover:border-[#8FA4BF]'
                        }`}
                      >
                        <ButtonGlyph icon="home" variant={st.id} className="w-3 h-3 shrink-0" />
                        <span>{st.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[10.5px] font-semibold text-[#51637D] mb-1">
                    Saat Pasif (Normal)
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {(
                      [
                        { id: 'outline', label: 'Outline' },
                        { id: 'fill', label: 'Fill' },
                      ] as const
                    ).map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() =>
                          onUpdateBottomNavbar((prev) => ({ ...prev, inactiveIconStyle: st.id }))
                        }
                        className={`inline-flex items-center justify-center gap-1 py-1 px-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                          navMetrics.inactiveIconStyle === st.id
                            ? 'bg-[#17243D] text-white border-[#17243D]'
                            : 'bg-white text-[#51637D] border-[#DCE5EF] hover:border-[#8FA4BF]'
                        }`}
                      >
                        <ButtonGlyph icon="home" variant={st.id} className="w-3 h-3 shrink-0" />
                        <span>{st.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1 pt-0.5">
                {(
                  [
                    {
                      label: 'Aktif Fill · Pasif Outline',
                      active: 'fill' as const,
                      passive: 'outline' as const,
                    },
                    {
                      label: 'Semua Fill',
                      active: 'fill' as const,
                      passive: 'fill' as const,
                    },
                    {
                      label: 'Semua Outline',
                      active: 'outline' as const,
                      passive: 'outline' as const,
                    },
                    {
                      label: 'Aktif Outline · Pasif Fill',
                      active: 'outline' as const,
                      passive: 'fill' as const,
                    },
                  ] as const
                ).map((preset) => {
                  const isMatch =
                    navMetrics.activeIconStyle === preset.active &&
                    navMetrics.inactiveIconStyle === preset.passive;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        onUpdateBottomNavbar((prev) => ({
                          ...prev,
                          activeIconStyle: preset.active,
                          inactiveIconStyle: preset.passive,
                        }))
                      }
                      className={`py-1 px-2 rounded-md text-[10px] font-semibold border transition-colors cursor-pointer truncate ${
                        isMatch
                          ? 'bg-[#ECFDF6] border-[#00C98A] text-[#065F46]'
                          : 'bg-white border-[#DCE5EF] text-[#51637D] hover:border-[#00C98A]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {(navMetrics.layoutStyle === 'bar' || navMetrics.layoutStyle === 'curved_notch') && (
              <>
                <div>
                  <div className="text-xs font-semibold text-[#17243D] mb-1.5">
                    {label('home.field.posisiNavbar', 'Posisi Navbar')}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: false, label: 'Menempel Bawah' },
                        { id: true, label: 'Mengambang (Floating)' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={String(opt.id)}
                        type="button"
                        onClick={() =>
                          onUpdateBottomNavbar((prev) =>
                            opt.id
                              ? {
                                  ...prev,
                                  floating: true,
                                  barWidthPercent:
                                    prev.barWidthPercent === undefined ||
                                    prev.barWidthPercent === 100
                                      ? 94
                                      : prev.barWidthPercent,
                                  bottomOffset:
                                    prev.bottomOffset === undefined || prev.bottomOffset === 0
                                      ? 12
                                      : prev.bottomOffset,
                                  borderRadius:
                                    prev.borderRadius === undefined || prev.borderRadius === 0
                                      ? 20
                                      : prev.borderRadius,
                                  barShadow: prev.barShadow ?? 'md',
                                }
                              : {
                                  ...prev,
                                  floating: false,
                                  barWidthPercent: 100,
                                  bottomOffset: 0,
                                  borderRadius: 0,
                                }
                          )
                        }
                        className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                          navMetrics.floating === opt.id
                            ? 'bg-[#17243D] text-white border-[#17243D]'
                            : 'bg-[#F0F5FA] text-[#51637D] border-[#DCE5EF] hover:bg-[#DCE5EF]/50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {navMetrics.layoutStyle === 'bar' && (
                  <div>
                    <div className="text-xs font-semibold text-[#17243D] mb-1.5">
                      {label('home.field.gayaTombolTengah', 'Gaya Tombol Tengah (Home)')}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          { id: 'elevated', label: 'Menonjol (Bulat)' },
                          { id: 'inline', label: 'Sejajar Rata' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            onUpdateBottomNavbar((prev) => ({ ...prev, centerStyle: opt.id }))
                          }
                          className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                            bottomNavbar.centerStyle === opt.id
                              ? 'bg-[#17243D] text-white border-[#17243D]'
                              : 'bg-[#F0F5FA] text-[#51637D] border-[#DCE5EF] hover:bg-[#DCE5EF]/50'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {navMetrics.layoutStyle === 'curved_notch' && (
                  <div className="p-2.5 rounded-xl bg-[#ECFDF5]/80 border border-[#A7F3D0] space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#065F46]">
                        Pengaturan Cekung Cair (IDEA)
                      </span>
                      <span className="text-[10px] font-semibold text-[#047857]">
                        Animasi Geser Aktif
                      </span>
                    </div>

                    <div>
                      <div className="text-[11px] font-medium text-[#065F46] mb-1">
                        Preset Warna Cepat
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {(
                          [
                            {
                              id: 'emerald',
                              label: 'Emerald Fresh',
                              barBg: '#22B567',
                              textColor: '#FFFFFF',
                              notchOrbColor: '#FFFFFF',
                              notchActiveIconColor: '#475569',
                              borderColor: 'rgba(255,255,255,0.16)',
                            },
                            {
                              id: 'theme',
                              label: 'Ikuti Tema',
                              barBg: theme.accentColor || '#059669',
                              textColor: '#FFFFFF',
                              notchOrbColor: '#FFFFFF',
                              notchActiveIconColor: theme.accentColor || '#059669',
                              borderColor: 'rgba(255,255,255,0.18)',
                            },
                            {
                              id: 'dark',
                              label: 'Gelap Elegan',
                              barBg: '#17243D',
                              textColor: '#CBD5E1',
                              notchOrbColor: '#FFFFFF',
                              notchActiveIconColor: '#0F172A',
                              borderColor: '#2B3F66',
                            },
                            {
                              id: 'clean_white',
                              label: 'Putih Bersih',
                              barBg: '#FFFFFF',
                              textColor: '#64748B',
                              notchOrbColor: theme.accentColor || '#22B567',
                              notchActiveIconColor: '#FFFFFF',
                              borderColor: '#E2E8F0',
                            },
                          ] as const
                        ).map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() =>
                              onUpdateBottomNavbar((prev) => ({
                                ...prev,
                                barBg: preset.barBg,
                                textColor: preset.textColor,
                                notchOrbColor: preset.notchOrbColor,
                                notchActiveIconColor: preset.notchActiveIconColor,
                                borderColor: preset.borderColor,
                              }))
                            }
                            className="flex items-center gap-1.5 py-1.5 px-2 rounded-lg bg-white border border-[#A7F3D0] hover:border-[#059669] text-[11px] font-semibold text-[#17243D] transition-colors cursor-pointer"
                          >
                            <span
                              style={{ backgroundColor: preset.barBg }}
                              className="w-3.5 h-3.5 rounded-full border border-slate-300 shrink-0 flex items-center justify-center"
                            >
                              <span
                                style={{ backgroundColor: preset.notchOrbColor }}
                                className="w-1.5 h-1.5 rounded-full"
                              />
                            </span>
                            <span className="truncate">{preset.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-[#065F46] mb-1">
                        Menu Aktif Awal
                      </label>
                      <select
                        value={
                          bottomNavbar.activeItemId ||
                          navItems.find(
                            (i) =>
                              i.enabled !== false &&
                              (i.action === 'scroll_top' || i.id === 'nav_home')
                          )?.id ||
                          navItems.find((i) => i.enabled !== false)?.id ||
                          ''
                        }
                        onChange={(e) =>
                          onUpdateBottomNavbar((prev) => ({
                            ...prev,
                            activeItemId: e.target.value || undefined,
                          }))
                        }
                        className="w-full px-2 py-1.5 text-xs font-semibold rounded-lg border border-[#A7F3D0] bg-white text-[#17243D]"
                      >
                        {navItems
                          .filter((i) => i.enabled !== false)
                          .map((it, idx) => (
                            <option key={it.id} value={it.id}>
                              {idx + 1}. {it.label || 'Menu'}
                            </option>
                          ))}
                      </select>
                    </div>

                    <div>
                      <div className="text-[11px] font-medium text-[#065F46] mb-1">
                        Gaya Animasi Geser
                      </div>
                      <div className="grid grid-cols-3 gap-1">
                        {(
                          [
                            { id: 'smooth', label: 'Halus' },
                            { id: 'elastic', label: 'Elastis' },
                            { id: 'snappy', label: 'Cepat' },
                          ] as const
                        ).map((anim) => (
                          <button
                            key={anim.id}
                            type="button"
                            onClick={() =>
                              onUpdateBottomNavbar((prev) => ({
                                ...prev,
                                notchAnimStyle: anim.id,
                              }))
                            }
                            className={`py-1 px-1.5 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                              navMetrics.notchAnimStyle === anim.id
                                ? 'bg-[#065F46] text-white border-[#065F46]'
                                : 'bg-white text-[#065F46] border-[#A7F3D0] hover:bg-[#D1FAE5]'
                            }`}
                          >
                            {anim.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <SliderRow
                      label="Ukuran Lingkaran Aktif"
                      value={`${navMetrics.notchOrbSize}px`}
                      min={40}
                      max={64}
                      current={navMetrics.notchOrbSize}
                      onChange={(val) =>
                        onUpdateBottomNavbar((prev) => ({ ...prev, notchOrbSize: val }))
                      }
                    />
                    <SliderRow
                      label="Kedalaman Cekungan"
                      value={`${navMetrics.notchDepth}px`}
                      min={28}
                      max={48}
                      current={navMetrics.notchDepth}
                      onChange={(val) =>
                        onUpdateBottomNavbar((prev) => ({ ...prev, notchDepth: val }))
                      }
                    />
                    <SliderRow
                      label="Celah Cekungan"
                      value={`${navMetrics.notchGap}px`}
                      min={3}
                      max={12}
                      current={navMetrics.notchGap}
                      onChange={(val) =>
                        onUpdateBottomNavbar((prev) => ({ ...prev, notchGap: val }))
                      }
                    />

                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#A7F3D0]/80">
                      <span className="text-[11px] font-medium text-[#065F46]">
                        Efek Sentuh Lingkaran
                      </span>
                      <ToggleSwitch
                        checked={navMetrics.notchTouchRipple}
                        onChange={(checked) =>
                          onUpdateBottomNavbar((prev) => ({
                            ...prev,
                            notchTouchRipple: checked,
                          }))
                        }
                        label="Efek sentuh saat menu diklik"
                      />
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </AccordionSection>
      )}

      {/* 3. Ukuran, Posisi Naik/Turun & Shadow */}
      {onUpdateBottomNavbar && (
        <AccordionSection
          id="nav_size"
          title={label('home.field.ukuranPosisiShadow', 'Ukuran, Posisi & Shadow')}
          icon={<SlidersHorizontal className="w-3.5 h-3.5" />}
          badge={`${navMetrics.barWidthPercent}%`}
          isOpen={openSec.size}
          onToggle={() => setOpenSec((s) => ({ ...s, size: !s.size }))}
        >
          <div className="space-y-2.5">
            <SliderRow
              label="Ukuran Ikon"
              value={`${navMetrics.iconSize}px`}
              min={12}
              max={32}
              current={navMetrics.iconSize}
              onChange={(val) => onUpdateBottomNavbar((prev) => ({ ...prev, iconSize: val }))}
            />
            {navMetrics.showLabels && (
              <SliderRow
                label="Ukuran Teks"
                value={`${navMetrics.labelSize}px`}
                min={8}
                max={16}
                current={navMetrics.labelSize}
                onChange={(val) => onUpdateBottomNavbar((prev) => ({ ...prev, labelSize: val }))}
              />
            )}
            {navMetrics.layoutStyle === 'icon_tiles' ? (
              <>
                <SliderRow
                  label="Ukuran Kotak Ikon"
                  value={`${navMetrics.tileSize}px`}
                  min={38}
                  max={72}
                  current={navMetrics.tileSize}
                  onChange={(val) => onUpdateBottomNavbar((prev) => ({ ...prev, tileSize: val }))}
                />
                <SliderRow
                  label="Jarak Antar Kotak"
                  value={`${navMetrics.tileGap}px`}
                  min={4}
                  max={24}
                  current={navMetrics.tileGap}
                  onChange={(val) => onUpdateBottomNavbar((prev) => ({ ...prev, tileGap: val }))}
                />
              </>
            ) : (
              <>
                <SliderRow
                  label="Tinggi / Tebal Navbar"
                  value={`${navMetrics.barPaddingY}px`}
                  min={2}
                  max={24}
                  current={navMetrics.barPaddingY}
                  onChange={(val) =>
                    onUpdateBottomNavbar((prev) => ({ ...prev, barPaddingY: val }))
                  }
                />
                <SliderRow
                  label="Lebar Navbar"
                  value={`${navMetrics.barWidthPercent}%`}
                  min={70}
                  max={100}
                  current={navMetrics.barWidthPercent}
                  onChange={(val) =>
                    onUpdateBottomNavbar((prev) => ({ ...prev, barWidthPercent: val }))
                  }
                />
              </>
            )}
            <SliderRow
              label="Naik / Turun dari Bawah"
              value={`${navMetrics.bottomOffset}px`}
              min={0}
              max={48}
              step={2}
              current={navMetrics.bottomOffset}
              onChange={(val) => onUpdateBottomNavbar((prev) => ({ ...prev, bottomOffset: val }))}
            />
            <SliderRow
              label="Sudut Melengkung"
              value={`${navMetrics.borderRadius}px`}
              min={0}
              max={32}
              step={2}
              current={navMetrics.borderRadius}
              onChange={(val) => onUpdateBottomNavbar((prev) => ({ ...prev, borderRadius: val }))}
            />

            <div>
              <div className="text-[11px] font-medium text-[#51637D] mb-1">Bayangan (Shadow)</div>
              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    { id: 'none', label: 'Tanpa' },
                    { id: 'sm', label: 'Halus' },
                    { id: 'md', label: 'Sedang' },
                    { id: 'lg', label: 'Tebal' },
                  ] as { id: ShadowPreset; label: string }[]
                ).map((sh) => (
                  <button
                    key={sh.id}
                    type="button"
                    onClick={() => onUpdateBottomNavbar((prev) => ({ ...prev, barShadow: sh.id }))}
                    className={`py-1 px-1.5 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                      navMetrics.barShadow === sh.id
                        ? 'bg-[#17243D] text-white border-[#17243D]'
                        : 'bg-white text-[#51637D] border-[#DCE5EF] hover:bg-[#F0F5FA]'
                    }`}
                  >
                    {sh.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </AccordionSection>
      )}

      {/* 4. Pengaturan Jarak Panel Bottom Sheet */}
      {onUpdateBottomNavbar && (
        <AccordionSection
          id="nav_sheet_gap"
          title="Jarak Panel Bottom Sheet"
          icon={<Sparkles className="w-3.5 h-3.5" />}
          badge={`${navMetrics.sheetGapBottom}px`}
          isOpen={openSec.sheetGap}
          onToggle={() => setOpenSec((s) => ({ ...s, sheetGap: !s.sheetGap }))}
        >
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-[#51637D]">
                Atur jarak sheet terhadap navbar &amp; tepi layar
              </span>
              <button
                type="button"
                onClick={() =>
                  onUpdateBottomNavbar((prev) => ({
                    ...prev,
                    sheetGapBottom: undefined,
                    sheetMarginX: undefined,
                    sheetPadding: undefined,
                  }))
                }
                className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#00A873] hover:underline cursor-pointer shrink-0"
              >
                <RotateCcw className="w-2.5 h-2.5" />
                <span>Otomatis</span>
              </button>
            </div>
            <SliderRow
              label="Jarak Sheet dari Navbar"
              value={`${navMetrics.sheetGapBottom}px`}
              min={0}
              max={80}
              step={2}
              current={navMetrics.sheetGapBottom}
              onChange={(val) =>
                onUpdateBottomNavbar((prev) => ({ ...prev, sheetGapBottom: val }))
              }
            />
            <SliderRow
              label="Jarak Kanan & Kiri Sheet"
              value={`${navMetrics.sheetMarginX}px`}
              min={0}
              max={32}
              step={2}
              current={navMetrics.sheetMarginX}
              onChange={(val) => onUpdateBottomNavbar((prev) => ({ ...prev, sheetMarginX: val }))}
            />
            <SliderRow
              label="Jarak Dalam (Padding) Sheet"
              value={`${navMetrics.sheetPadding}px`}
              min={8}
              max={28}
              step={2}
              current={navMetrics.sheetPadding}
              onChange={(val) => onUpdateBottomNavbar((prev) => ({ ...prev, sheetPadding: val }))}
            />
          </div>
        </AccordionSection>
      )}

      {/* 5. Warna Navbar */}
      {onUpdateBottomNavbar && (
        <AccordionSection
          id="nav_colors"
          title={label('home.field.warnaNavbar', 'Warna Navbar')}
          icon={<Palette className="w-3.5 h-3.5" />}
          isOpen={openSec.colors}
          onToggle={() => setOpenSec((s) => ({ ...s, colors: !s.colors }))}
        >
          <div className="space-y-2.5">
            <div className="flex items-center justify-end gap-2">
              {navMetrics.layoutStyle === 'icon_tiles' && (
                <button
                  type="button"
                  onClick={() =>
                    onUpdateBottomNavbar((prev) => ({
                      ...prev,
                      barBg: '#222222',
                      textColor: '#FFFFFF',
                      accentColor: '#FFFFFF',
                      borderColor: '#3A3A3A',
                    }))
                  }
                  className="text-[11px] font-semibold text-[#17243D] hover:underline cursor-pointer"
                >
                  Gaya Gelap
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  onUpdateBottomNavbar((prev) => ({
                    ...prev,
                    barBg: theme.cardBg,
                    textColor: theme.textColor,
                    accentColor: theme.accentColor,
                    borderColor: theme.borderColor,
                  }))
                }
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#00A873] hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Samakan Tema</span>
              </button>
            </div>
            <div className="space-y-2">
              {navMetrics.layoutStyle === 'curved_notch'
                ? (
                    [
                      {
                        key: 'barBg',
                        label: 'Latar Bar',
                        val: bottomNavbar.barBg,
                        fallback: '#22B567',
                      },
                      {
                        key: 'textColor',
                        label: 'Ikon Bar (Non-Aktif)',
                        val: bottomNavbar.textColor,
                        fallback: '#FFFFFF',
                      },
                      {
                        key: 'notchOrbColor',
                        label: 'Lingkaran Aktif',
                        val: navMetrics.notchOrbColor,
                        fallback: '#FFFFFF',
                      },
                      {
                        key: 'notchActiveIconColor',
                        label: 'Ikon Aktif',
                        val: navMetrics.notchActiveIconColor,
                        fallback: '#475569',
                      },
                      {
                        key: 'borderColor',
                        label: 'Garis Tepi',
                        val: bottomNavbar.borderColor,
                        fallback: 'rgba(255,255,255,0.16)',
                      },
                    ] as const
                  ).map((cField) => (
                    <ColorLibraryPicker
                      key={cField.key}
                      label={cField.label}
                      compact
                      value={cField.val}
                      fallback={cField.fallback}
                      recommendedColors={[
                        '#22B567',
                        '#FFFFFF',
                        '#475569',
                        '#17243D',
                        theme.accentColor,
                      ]}
                      onChange={(hex) =>
                        onUpdateBottomNavbar((prev) => ({
                          ...prev,
                          [cField.key]: hex,
                        }))
                      }
                    />
                  ))
                : (
                    [
                      { key: 'barBg', label: 'Latar Bar' },
                      { key: 'textColor', label: 'Teks & Ikon' },
                      { key: 'accentColor', label: 'Aksen (Home)' },
                      { key: 'borderColor', label: 'Garis Atas' },
                    ] as const
                  ).map((cField) => (
                    <ColorLibraryPicker
                      key={cField.key}
                      label={cField.label}
                      compact
                      value={bottomNavbar[cField.key]}
                      fallback={theme.accentColor}
                      recommendedColors={[
                        theme.canvasBg,
                        theme.cardBg,
                        theme.textColor,
                        theme.accentColor,
                        theme.borderColor,
                      ]}
                      onChange={(hex) =>
                        onUpdateBottomNavbar((prev) => ({
                          ...prev,
                          [cField.key]: hex,
                        }))
                      }
                    />
                  ))}
            </div>
          </div>
        </AccordionSection>
      )}
    </div>
  );
};
